/**
 * ice_class.js
 * 圣阿斯拉 · 冰系八座静室（原著经典「只有八个座位的小教室」）
 *
 * 5 阶段打磨：
 * - Pass 1 精制：雪瓷冰蓝挑高静室格局、恰好 8 张对称深胡桃木书桌座椅、4 处精准出口门廊与寒冰讲坛
 * - Pass 2 再精细化：自绘雪瓷霜花石砖/六角蕨类窗霜/魔导黑板板书/测温刻度/批注纸条纹理与 8 席差异化桌面静物
 * - Pass 3 高质量化：MeshPhysicalMaterial 冰晶清漆透射质感、GLSL 极光深渊共鸣门/贴地寒雾薄纱与昼夜天气联动
 * - Pass 4 创意化：①寒冰棱镜·七彩霜光折射仪（5 道光谱折射光柱 + 48 片 3D 星形雪晶）②温度感知·生根之冰微缩冰墙（霜阵蔓延 + 9 根冰晶柱破土锁合 + 化雪消散）
 * - Pass 5 检查：零泄漏资源追踪、零 NaN 动画状态机、node --check 语法校验
 */

export const SCENE_META = {
  id: 'ice_class',
  walkBounds: { minX: -15, maxX: 15, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.2, fov: 36, lookY: 2.15, minX: -9.5, maxX: 9.5 },
  inspectCameras: {
    props: {
      pos: [1.45, 5.10, 10.1],
      look: [-0.45, 1.05, -1.35],
      fov: 35,
    },
  },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '寒冰棱镜·七彩霜光折射仪（旋转多面体棱镜投射5道冰蓝彩虹光柱与微雪）',
    '温度感知·生根之冰微缩冰墙（地板瞬间生根破土升起3D冰晶护盾墙并化雪消散）',
  ],
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const updaters = [];

  function registerCanvasTex(canvas, { repeat = false, rx = 1, ry = 1, srgb = true, anisotropy = 8 } = {}) {
    if (!canvas) return null;
    const tex = tracker.tex(new THREE.CanvasTexture(canvas));
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (srgb && 'SRGBColorSpace' in THREE) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.anisotropy = Math.max(8, anisotropy);
    tex.needsUpdate = true;
    return tex;
  }

  function cloneRepeatTex(baseTex, rx, ry) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = tracker.tex(baseTex.clone());
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return t;
  }

  // PBR 通道安全可选链提取器（防缓存污染、无 DOM 安全降级、零报错）
  function safePbrProps(kind, rx = 1, ry = 1, opts = {}) {
    const out = {};
    try {
      const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
      const rawBump = maps?.bumpMap ?? worldTex?.bumps?.[kind] ?? null;
      const rawRough = maps?.roughnessMap ?? worldTex?.roughness?.[kind] ?? null;
      const rawNormal = maps?.normalMap ?? worldTex?.normals?.[kind] ?? null;
      const prep = (tex) => {
        if (!tex) return null;
        if (rx === 1 && ry === 1) return tex;
        return cloneRepeatTex(tex, rx, ry) || tex;
      };
      if (opts.useNormal && rawNormal) {
        out.normalMap = prep(rawNormal);
        const ns = opts.normalScale ?? 0.55;
        out.normalScale = new THREE.Vector2(ns, ns);
      } else if (rawBump) {
        out.bumpMap = prep(rawBump);
        out.bumpScale = opts.bumpScale ?? 0.026;
      }
      if (opts.useRoughness !== false && rawRough) {
        out.roughnessMap = prep(rawRough);
      }
    } catch (_) {}
    return out;
  }

  // =========================================================================
  // PASS 2 定制程序化高清 Canvas 纹理（雪瓷地砖、窗棂冰花、黑板法阵、刻度、便签、星雪）
  // =========================================================================

  // 1. 雪瓷石砖拼接纹理（含细腻银蓝勾缝与四角冰霜花纹 + 独立粗糙度贴图）
  function buildSnowPorcelainFloorTex() {
    const sz = 512;
    const c = makeCanvas(sz, sz);
    const g = c && c.getContext ? c.getContext('2d') : null;
    const rc = makeCanvas(sz, sz);
    const rg = rc && rc.getContext ? rc.getContext('2d') : null;
    if (!c || !g || !rc || !rg) return { map: null, roughnessMap: null };
    const rng = mulberry32(80419);

    g.fillStyle = '#c9d9eb';
    g.fillRect(0, 0, sz, sz);
    rg.fillStyle = '#929292';
    rg.fillRect(0, 0, sz, sz);

    const grid = 4;
    const step = sz / grid;
    for (let r = 0; r < grid; r++) {
      for (let k = 0; k < grid; k++) {
        const x = k * step;
        const y = r * step;
        const checker = (r + k) % 2 === 0;
        const tone = checker ? 236 : 225;
        const jitter = Math.floor((rng() - 0.5) * 10);
        const grad = g.createLinearGradient(x, y, x + step, y + step);
        grad.addColorStop(0, `rgb(${tone + jitter - 4},${tone + jitter + 2},${Math.min(255, tone + jitter + 12)})`);
        grad.addColorStop(1, `rgb(${tone + jitter - 12},${tone + jitter - 4},${Math.min(255, tone + jitter + 8)})`);
        g.fillStyle = grad;
        g.fillRect(x + 2, y + 2, step - 4, step - 4);

        // 大理石轻霜纹理脉络
        g.strokeStyle = 'rgba(148, 197, 238, 0.22)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x + 12 + rng() * 20, y + 10);
        g.bezierCurveTo(
          x + step * 0.4, y + step * (0.25 + rng() * 0.4),
          x + step * 0.65, y + step * (0.35 + rng() * 0.4),
          x + step - 12, y + step - 14
        );
        g.stroke();

        // 瓷砖内框冰蓝细线与角饰雪星
        g.strokeStyle = 'rgba(125, 180, 226, 0.32)';
        g.lineWidth = 1.2;
        g.strokeRect(x + 9, y + 9, step - 18, step - 18);

        // 角饰菱形霜纹
        g.fillStyle = 'rgba(186, 230, 253, 0.55)';
        const cs = 6;
        g.beginPath();
        g.moveTo(x + step * 0.5, y + 5);
        g.lineTo(x + step * 0.5 + cs, y + 5 + cs);
        g.lineTo(x + step * 0.5, y + 5 + cs * 2);
        g.lineTo(x + step * 0.5 - cs, y + 5 + cs);
        g.closePath();
        g.fill();

        // 粗糙度：石砖面抛光清凉，接缝偏粗，局部微带冰霜镜光
        const rv = checker ? 62 : 84;
        rg.fillStyle = `rgb(${rv},${rv},${rv})`;
        rg.fillRect(x + 3, y + 3, step - 6, step - 6);
      }
    }
    // 淡淡霜斑反光贴片
    for (let i = 0; i < 8; i++) {
      const fx = rng() * sz;
      const fy = rng() * sz;
      const fr = 24 + rng() * 44;
      const fg = rg.createRadialGradient(fx, fy, 2, fx, fy, fr);
      fg.addColorStop(0, 'rgba(26,26,26,0.75)');
      fg.addColorStop(1, 'rgba(140,140,140,0)');
      rg.fillStyle = fg;
      rg.beginPath();
      rg.arc(fx, fy, fr, 0, Math.PI * 2);
      rg.fill();
    }

    return {
      map: registerCanvasTex(c, { repeat: true, rx: 14, ry: 6, srgb: true }),
      roughnessMap: registerCanvasTex(rc, { repeat: true, rx: 14, ry: 6, srgb: false }),
    };
  }

  // 2. 淡雪瓷灰白浮雕石墙纹理（带竖向护墙镶板与银灰浮雕线）
  function buildPorcelainWallTex() {
    const w = 512;
    const h = 512;
    const c = makeCanvas(w, h);
    const g = c && c.getContext ? c.getContext('2d') : null;
    if (!c || !g) return null;
    const rng = mulberry32(41902);

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#dde9f6');
    bg.addColorStop(0.55, '#e9f2fb');
    bg.addColorStop(1, '#cddcec');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 柔和灰石块肌理
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const cw = w / cols;
      const off = (r % 2) * (cw * 0.5);
      for (let k = -1; k <= cols; k++) {
        const d = Math.floor((rng() - 0.5) * 12);
        g.fillStyle = `rgba(${228 + d},${237 + d},${248 + d},0.48)`;
        g.fillRect(k * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        g.strokeStyle = 'rgba(155, 182, 210, 0.36)';
        g.lineWidth = 1.5;
        g.strokeRect(k * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }

    // 下段精致雪瓷浮雕护墙饰框
    g.fillStyle = 'rgba(195, 215, 236, 0.42)';
    g.fillRect(0, h * 0.68, w, h * 0.32);
    g.strokeStyle = 'rgba(130, 165, 205, 0.6)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, h * 0.68);
    g.lineTo(w, h * 0.68);
    g.stroke();

    for (let i = 0; i < 4; i++) {
      const px = i * 128 + 16;
      const py = h * 0.72;
      g.strokeStyle = 'rgba(255,255,255,0.68)';
      g.lineWidth = 2;
      g.strokeRect(px, py, 96, h * 0.22);
      g.strokeStyle = 'rgba(138, 174, 212, 0.5)';
      g.strokeRect(px + 6, py + 6, 84, h * 0.22 - 12);
    }

    return registerCanvasTex(c, { repeat: true, rx: 7, ry: 1.3, srgb: true });
  }

  // 3. 窗棂精美六角蕨类冰花透明贴图（实时随温度与昼夜变化可见度）
  function buildWindowFrostTex() {
    const w = 512;
    const h = 1024;
    const c = makeCanvas(w, h);
    const g = c && c.getContext ? c.getContext('2d') : null;
    if (!c || !g) return null;
    const rng = mulberry32(93177);
    g.clearRect(0, 0, w, h);

    // 底部与四角清透霜雾渐变（保留中央窗格澄澈，清晰透出窗外雪峰全景）
    const botGrad = g.createLinearGradient(0, h, 0, h * 0.74);
    botGrad.addColorStop(0, 'rgba(224, 244, 255, 0.62)');
    botGrad.addColorStop(0.45, 'rgba(190, 232, 255, 0.28)');
    botGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    g.fillStyle = botGrad;
    g.fillRect(0, h * 0.72, w, h * 0.28);

    const edgeGradL = g.createLinearGradient(0, 0, w * 0.20, 0);
    edgeGradL.addColorStop(0, 'rgba(218, 242, 255, 0.46)');
    edgeGradL.addColorStop(1, 'rgba(218, 242, 255, 0)');
    g.fillStyle = edgeGradL;
    g.fillRect(0, 0, w * 0.20, h);

    const edgeGradR = g.createLinearGradient(w, 0, w * 0.80, 0);
    edgeGradR.addColorStop(0, 'rgba(218, 242, 255, 0.46)');
    edgeGradR.addColorStop(1, 'rgba(218, 242, 255, 0)');
    g.fillStyle = edgeGradR;
    g.fillRect(w * 0.80, 0, w * 0.20, h);

    // 递归绘制蕨类冰花枝蔓
    function drawFrostFern(x, y, len, angle, depth) {
      if (depth <= 0 || len < 6) return;
      const nx = x + Math.cos(angle) * len;
      const ny = y + Math.sin(angle) * len;
      g.strokeStyle = depth > 2 ? 'rgba(245, 252, 255, 0.85)' : 'rgba(190, 234, 255, 0.65)';
      g.lineWidth = Math.max(1, depth * 1.15);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.stroke();

      const branches = 2;
      for (let i = 1; i <= branches; i++) {
        const t = i / (branches + 0.3);
        const bx = x + (nx - x) * t;
        const by = y + (ny - y) * t;
        drawFrostFern(bx, by, len * 0.54, angle + 0.58 + (rng() - 0.5) * 0.14, depth - 1);
        drawFrostFern(bx, by, len * 0.54, angle - 0.58 + (rng() - 0.5) * 0.14, depth - 1);
      }
      drawFrostFern(nx, ny, len * 0.68, angle + (rng() - 0.5) * 0.18, depth - 1);
    }

    // 下沿与左右窗框生出细密霜蕨
    for (let i = 0; i < 11; i++) {
      const sx = 28 + (i / 10) * (w - 56);
      drawFrostFern(sx, h - 6, 78 + rng() * 58, -Math.PI * 0.5 + (rng() - 0.5) * 0.42, 4);
    }
    for (let i = 0; i < 6; i++) {
      const sy = 150 + i * 145;
      drawFrostFern(8, sy, 52 + rng() * 34, -0.35 + rng() * 0.6, 3);
      drawFrostFern(w - 8, sy, 52 + rng() * 34, Math.PI + 0.35 - rng() * 0.6, 3);
    }

    // 精致六角冰花星芒点缀
    function drawHexCrystal(cx, cy, rad) {
      g.save();
      g.translate(cx, cy);
      g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      g.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const ex = Math.cos(a) * rad;
        const ey = Math.sin(a) * rad;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(ex, ey);
        g.stroke();
        // 分叉晶针
        const mx = ex * 0.62;
        const my = ey * 0.62;
        for (const s of [-1, 1]) {
          const ba = a + s * 0.65;
          g.beginPath();
          g.moveTo(mx, my);
          g.lineTo(mx + Math.cos(ba) * rad * 0.34, my + Math.sin(ba) * rad * 0.34);
          g.stroke();
        }
      }
      g.restore();
    }

    const starCoords = [
      [110, 820, 32], [260, 760, 38], [395, 835, 30],
      [92, 540, 24], [418, 520, 26], [150, 210, 22], [362, 235, 24],
    ];
    starCoords.forEach(([sx, sy, sr]) => drawHexCrystal(sx, sy, sr));

    return registerCanvasTex(c, { repeat: false, srgb: true });
  }

  // 4. 后墙「温度感知·生根之冰」魔导板书黑板纹理（2048x1024 超清 + anisotropy 16，斜视副标题依旧锐利清晰）
  function buildChalkboardTex() {
    const w = 1024;
    const h = 512;
    const scale = 2.0;
    const c = makeCanvas(Math.round(w * scale), Math.round(h * scale));
    const g = c && c.getContext ? c.getContext('2d') : null;
    if (!c || !g) return null;
    g.scale(scale, scale);

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#132234');
    bg.addColorStop(1, '#0d1928');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 淡灰粉笔擦痕
    g.fillStyle = 'rgba(186, 230, 253, 0.045)';
    for (let i = 0; i < 24; i++) {
      g.fillRect((i * 47) % w, (i * 89) % h, 140, 28);
    }

    // 左侧：六角冰晶晶格与生根法阵几何图解
    const cx = 245;
    const cy = 260;
    g.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(cx, cy, 138, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = 'rgba(125, 211, 252, 0.6)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(cx, cy, 108, 0, Math.PI * 2);
    g.stroke();

    // 六芒晶格
    for (let rot = 0; rot < 2; rot++) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI * 0.5 + rot * (Math.PI / 3);
        const px = cx + Math.cos(a) * 106;
        const py = cy + Math.sin(a) * 106;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }
    // 根系脉络线
    g.strokeStyle = 'rgba(224, 242, 254, 0.8)';
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(cx + i * 16, cy + 138);
      g.lineTo(cx + i * 28, cy + 178);
      g.stroke();
    }

    // 中右侧：温度梯度曲线与原著核心箴言板书
    g.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(465, 360);
    g.lineTo(930, 360);
    g.moveTo(485, 135);
    g.lineTo(485, 380);
    g.stroke();

    // 降温相变曲线
    g.strokeStyle = '#7dd3fc';
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(490, 178);
    g.bezierCurveTo(600, 185, 650, 290, 745, 290);
    g.lineTo(910, 338);
    g.stroke();

    // 相变虚线
    g.setLineDash([7, 6]);
    g.strokeStyle = 'rgba(248, 250, 252, 0.52)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(485, 290);
    g.lineTo(915, 290);
    g.stroke();
    g.setLineDash([]);

    g.fillStyle = '#e6f5ff';
    g.font = 'bold 34px "Microsoft YaHei", serif';
    g.fillText('温度感知 · 生根之冰', 475, 88);
    g.fillStyle = 'rgba(218, 244, 255, 0.96)';
    g.font = 'bold 25px "Microsoft YaHei", serif';
    g.fillText('温度先于形态  ·  0.0°C 晶核锚定', 495, 132);
    g.fillStyle = 'rgba(186, 230, 253, 0.94)';
    g.font = 'bold 21px Georgia, serif';
    g.fillText('ΔT = -0.3°C  →  Root Lattice Lock', 525, 418);
    g.fillText('VIII SEATS · SAINT ASRA FROST STUDY', 525, 456);

    // 外缘木框内边
    g.strokeStyle = 'rgba(203, 213, 225, 0.25)';
    g.lineWidth = 6;
    g.strokeRect(10, 10, w - 20, h - 20);

    const tex = registerCanvasTex(c, { repeat: false, srgb: true, anisotropy: 16 });
    if (tex) {
      tex.anisotropy = 16;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
    }
    return tex;
  }

  // 5. 测温水晶柱精密黄铜刻度面板纹理
  function buildThermometerScaleTex() {
    const w = 192;
    const h = 512;
    const c = makeCanvas(w, h);
    const g = c && c.getContext ? c.getContext('2d') : null;
    if (!c || !g) return null;

    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#9a7b3f');
    grad.addColorStop(0.5, '#d8be7d');
    grad.addColorStop(1, '#8c6d35');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // 内嵌象牙冷白刻度条
    g.fillStyle = '#edf5fc';
    g.fillRect(28, 24, w - 56, h - 48);
    g.strokeStyle = '#334155';
    g.lineWidth = 3;
    g.strokeRect(28, 24, w - 56, h - 48);

    const marks = ['+5°', '0°', '-5°', '-10°', '-15°', '-20°', '-25°'];
    g.fillStyle = '#0f172a';
    g.font = 'bold 21px Georgia, serif';
    g.textAlign = 'right';
    g.textBaseline = 'middle';

    for (let i = 0; i < marks.length; i++) {
      const y = 62 + i * 64;
      g.strokeStyle = i >= 4 ? '#0284c7' : '#1e293b';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(34, y);
      g.lineTo(74, y);
      g.stroke();
      g.fillStyle = i >= 4 ? '#0369a1' : '#0f172a';
      g.fillText(marks[i], w - 36, y);

      if (i < marks.length - 1) {
        g.strokeStyle = 'rgba(51, 65, 85, 0.55)';
        g.lineWidth = 1.6;
        for (let sub = 1; sub <= 3; sub++) {
          const sy = y + sub * 16;
          g.beginPath();
          g.moveTo(34, sy);
          g.lineTo(56, sy);
          g.stroke();
        }
      }
    }

    return registerCanvasTex(c, { repeat: false, srgb: true });
  }

  // 6. 艾诺极简批注纸条纹理
  function buildAinoNoteTex() {
    const w = 256;
    const h = 320;
    const c = makeCanvas(w, h);
    const g = c && c.getContext ? c.getContext('2d') : null;
    if (!c || !g) return null;

    g.fillStyle = '#f5f8fc';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#94a3b8';
    g.lineWidth = 4;
    g.strokeRect(10, 10, w - 20, h - 20);

    // 冰蓝小菱形落款印
    g.fillStyle = '#0284c7';
    g.beginPath();
    g.moveTo(w - 38, 30);
    g.lineTo(w - 26, 42);
    g.lineTo(w - 38, 54);
    g.lineTo(w - 50, 42);
    g.closePath();
    g.fill();

    // 凌厉极简手写线条
    g.strokeStyle = '#1e293b';
    g.lineWidth = 3.2;
    const lines = [
      [34, 82, 185], [34, 114, 152], [34, 156, 208],
      [34, 188, 174], [34, 226, 138], [130, 272, 218],
    ];
    lines.forEach(([x0, y0, x1]) => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y0 - 3);
      g.stroke();
    });

    return registerCanvasTex(c, { repeat: false, srgb: true });
  }

  // 7. 圣阿斯拉冰魔法教室通用 GPT 透明 RGBA 浮雕门牌构造器（H.createHeraldicPlaqueMesh，零框套框 + 同剪影柔影 + 锐利描边金/冰银字）
  const ICE_PLAQUE_LAYOUTS = {
    plaque_asra_ice:     { titleY: 0.475, subY: 0.615, singleY: 0.515, maxW: 0.68, titlePx: 68, subPx: 27 },
    plaque_asra_water:   { titleY: 0.535, subY: 0.675, singleY: 0.580, maxW: 0.66, titlePx: 70, subPx: 28 },
    plaque_asra_alchemy: { titleY: 0.498, subY: 0.625, singleY: 0.540, maxW: 0.66, titlePx: 68, subPx: 27 },
  };

  function buildIceReliefPlaque({
    textureKey = 'plaque_asra_ice',
    width = 1.76,
    height = 0.88,
    title = '冰魔法教室',
    subtitle = 'SCHOLA GLACIEI · ST. ASRA',
    titleColor = '#eef8ff',
    subtitleColor = '#bae6fd',
  } = {}) {
    if (!H || typeof H.createHeraldicPlaqueMesh !== 'function') {
      return new THREE.Group();
    }
    const plaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey,
      width,
      height,
      depth: 0.046,
      title: '',
      subtitle: '',
      labelPlate: false,
      frameStyle: textureKey === 'plaque_asra_ice' ? 'stone' : 'gold',
      mounting: 'wall',
    });
    for (let i = 0; i < plaque.children.length; i++) {
      const ch = plaque.children[i];
      if (ch !== plaque.plateMesh && ch !== plaque.textMesh) {
        ch.visible = false;
      }
    }
    if (plaque.plateMesh) {
      const safeW = Math.max(0.32, Number(width) || 1.76);
      const safeH = Math.max(0.22, Number(height) || 0.88);
      const fw = Math.min(safeW, safeH) * 0.095;
      const innerW = Math.max(0.10, safeW * 0.5 - fw) * 2.02;
      const innerH = Math.max(0.08, safeH * 0.5 - fw) * 2.02;
      plaque.plateMesh.scale.set(width / innerW, height / innerH, 1);
      plaque.plateMesh.position.z = 0.022;
      const pm = plaque.plateMesh.material;
      if (pm) {
        pm.transparent = true;
        pm.alphaTest = 0.16;
        pm.depthWrite = true;
        pm.roughness = 0.40;
        pm.metalness = 0.16;
        pm.emissive = new THREE.Color(0x2563eb);
        if (pm.map) {
          pm.emissiveMap = pm.map;
          pm.map.anisotropy = Math.max(pm.map.anisotropy || 1, 12);
          pm.map.needsUpdate = true;
        }
        pm.emissiveIntensity = 0.13;
        pm.needsUpdate = true;
        if (pm.map) {
          const shadowMat = tracker.mat(new THREE.MeshBasicMaterial({
            map: pm.map,
            color: 0x000000,
            transparent: true,
            opacity: 0.24,
            alphaTest: 0.16,
            depthWrite: false,
          }));
          const shadowMesh = new THREE.Mesh(plaque.plateMesh.geometry, shadowMat);
          shadowMesh.scale.copy(plaque.plateMesh.scale);
          shadowMesh.position.set(0.016, -0.020, 0.006);
          shadowMesh.renderOrder = 1;
          plaque.add(shadowMesh);
        }
      }
    }
    if ((title || subtitle) && typeof document !== 'undefined' && document.createElement) {
      const tc = document.createElement('canvas');
      tc.width = 1024;
      tc.height = 512;
      const ctx = tc.getContext && tc.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, 1024, 512);
        const layout = ICE_PLAQUE_LAYOUTS[textureKey] || ICE_PLAQUE_LAYOUTS.plaque_asra_ice;
        const cx = 512;
        const maxTextW = 1024 * layout.maxW;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        if (title) {
          const ty = 512 * (subtitle ? layout.titleY : layout.singleY);
          ctx.font = `700 ${layout.titlePx}px "Noto Serif SC", "Songti SC", "Microsoft YaHei", serif`;
          ctx.save();
          ctx.shadowColor = 'rgba(3, 8, 22, 0.95)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 3;
          ctx.lineWidth = 6.0;
          ctx.strokeStyle = 'rgba(4, 10, 28, 0.94)';
          ctx.strokeText(title, cx, ty, maxTextW);
          ctx.fillStyle = titleColor;
          ctx.fillText(title, cx, ty, maxTextW);
          ctx.restore();
        }
        if (subtitle) {
          const sy = 512 * layout.subY;
          ctx.font = `700 ${layout.subPx}px "Cinzel", "Georgia", serif`;
          ctx.save();
          ctx.shadowColor = 'rgba(3, 8, 22, 0.92)';
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 2;
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(4, 10, 28, 0.88)';
          ctx.strokeText(subtitle, cx, sy, maxTextW * 0.92);
          ctx.fillStyle = subtitleColor;
          ctx.fillText(subtitle, cx, sy, maxTextW * 0.92);
          ctx.restore();
        }
        const textTex = registerCanvasTex(tc, { repeat: false, srgb: true, anisotropy: 12 });
        textTex.wrapS = THREE.ClampToEdgeWrapping;
        textTex.wrapT = THREE.ClampToEdgeWrapping;
        textTex.anisotropy = 12;
        const textMat = tracker.mat(new THREE.MeshBasicMaterial({
          map: textTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }));
        const overlay = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height)), textMat);
        overlay.position.z = 0.036;
        overlay.renderOrder = 4;
        plaque.add(overlay);
      }
    }
    return plaque;
  }

  // 8. 澄澈星形冰晶微雪纹理（用于棱镜折射微雪 & 冰墙化雪粒子）
  function buildStarSnowTex() {
    const sz = 128;
    const c = makeCanvas(sz, sz);
    const g = c && c.getContext ? c.getContext('2d') : null;
    if (!c || !g) return null;
    const cx = 64;
    const cy = 64;
    g.clearRect(0, 0, sz, sz);

    const glow = g.createRadialGradient(cx, cy, 2, cx, cy, 58);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.32, 'rgba(196,238,255,0.75)');
    glow.addColorStop(0.7, 'rgba(125,211,252,0.2)');
    glow.addColorStop(1, 'rgba(125,211,252,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(cx, cy, 58, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = '#ffffff';
    g.lineWidth = 3.5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ex = cx + Math.cos(a) * 44;
      const ey = cy + Math.sin(a) * 44;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(ex, ey);
      g.stroke();

      const mx = cx + Math.cos(a) * 26;
      const my = cy + Math.sin(a) * 26;
      for (const s of [-1, 1]) {
        const ba = a + s * 0.62;
        g.beginPath();
        g.moveTo(mx, my);
        g.lineTo(mx + Math.cos(ba) * 14, my + Math.sin(ba) * 14);
        g.stroke();
      }
    }
    return registerCanvasTex(c, { repeat: false, srgb: true });
  }

  // 9. 八席静思台迷你霜银冰徽纹章贴图（直连 GPT plaque_asra_ice，彻底告别 Canvas2D 席位牌）
  const iceSeatPlaqueTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('plaque_asra_ice')
    : null;

  // 10. 嵌入地砖齐平黄铜蓝宝霜纹罗盘阵盘纹理（直径 <= 2.6m，典雅嵌花零凸起井盖感）
  function buildFrostCompassMedallionTex() {
    const sz = 512;
    const c = makeCanvas(sz, sz);
    const g = c && c.getContext ? c.getContext('2d') : null;
    if (!c || !g) return null;
    const cx = sz * 0.5;
    const cy = sz * 0.5;

    // 抛光雪瓷底盘
    const bg = g.createRadialGradient(cx, cy, 14, cx, cy, sz * 0.5);
    bg.addColorStop(0.0, '#f3f8ff');
    bg.addColorStop(0.58, '#e3eef9');
    bg.addColorStop(0.86, '#cfdff0');
    bg.addColorStop(1.0, '#b9cde2');
    g.fillStyle = bg;
    g.fillRect(0, 0, sz, sz);

    // 深蓝宝外嵌环带
    g.strokeStyle = '#1d4c8c';
    g.lineWidth = 22;
    g.beginPath();
    g.arc(cx, cy, 224, 0, Math.PI * 2);
    g.stroke();

    // 双道精致黄铜刻线与刻度
    g.strokeStyle = '#c8a75c';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy, 236, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, 212, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, 148, 0, Math.PI * 2);
    g.stroke();

    // 32 道精密罗盘铜刻度
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const r0 = i % 4 === 0 ? 196 : 204;
      const r1 = 212;
      g.strokeStyle = i % 4 === 0 ? '#e8cf86' : 'rgba(232, 207, 134, 0.72)';
      g.lineWidth = i % 4 === 0 ? 3.2 : 1.6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.stroke();
    }

    // 八芒黄铜×蓝宝石霜花罗盘主星
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
      const isMajor = i % 2 === 0;
      const tipR = isMajor ? 186 : 138;
      const sideR = isMajor ? 34 : 24;
      const aL = a - 0.24;
      const aR = a + 0.24;

      // 左半星翼（皇家蓝宝）
      g.fillStyle = isMajor ? '#1c529c' : '#3a78bd';
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(aL) * sideR, cy + Math.sin(aL) * sideR);
      g.lineTo(cx + Math.cos(a) * tipR, cy + Math.sin(a) * tipR);
      g.closePath();
      g.fill();

      // 右半星翼（精工黄铜）
      g.fillStyle = isMajor ? '#d7b56a' : '#b7974f';
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(aR) * sideR, cy + Math.sin(aR) * sideR);
      g.lineTo(cx + Math.cos(a) * tipR, cy + Math.sin(a) * tipR);
      g.closePath();
      g.fill();
    }

    // 中心蓝宝嵌花圆心
    g.fillStyle = '#153b73';
    g.beginPath();
    g.arc(cx, cy, 28, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#e5ca80';
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#8fd4ff';
    g.beginPath();
    g.arc(cx, cy, 11, 0, Math.PI * 2);
    g.fill();

    return registerCanvasTex(c, { repeat: false, srgb: true });
  }

  // 11. 横向雪瓷大理石镶蓝金石线走道饰带纹理（齐平融入地砖，与中轴纵蓝毯严格截断对接零硬叠压）
  function buildWalkwayStoneInlayTex() {
    const w = 512;
    const h = 256;
    const c = makeCanvas(w, h);
    const g = c && c.getContext ? c.getContext('2d') : null;
    const rc = makeCanvas(w, h);
    const rg = rc && rc.getContext ? rc.getContext('2d') : null;
    if (!c || !g || !rc || !rg) return { map: null, roughnessMap: null };

    // 温润抛光雪瓷大理石底色（自然融入主雪瓷石砖地面）
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#dce8f6');
    bg.addColorStop(0.18, '#eaf2fc');
    bg.addColorStop(0.50, '#f1f7ff');
    bg.addColorStop(0.82, '#eaf2fc');
    bg.addColorStop(1.0, '#dce8f6');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 粗糙度：抛光石面偏滑，镶嵌金线微亮
    rg.fillStyle = 'rgb(74,74,74)';
    rg.fillRect(0, 0, w, h);

    // 柔和青灰大理石天然云脉
    g.strokeStyle = 'rgba(148, 188, 226, 0.22)';
    g.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const y0 = 56 + i * 28;
      g.beginPath();
      g.moveTo(0, y0);
      g.bezierCurveTo(w * 0.33, y0 + (i % 2 === 0 ? 12 : -12), w * 0.67, y0 + (i % 2 === 0 ? -10 : 10), w, y0);
      g.stroke();
    }

    // 上下双道皇家青金石蓝镶边带 + 两侧香槟金嵌丝线脚
    const drawEdgeBand = (topY) => {
      // 外侧香槟金细丝
      g.fillStyle = '#d4b468';
      g.fillRect(0, topY, w, 5);
      // 皇家青金石蓝镶石主带
      g.fillStyle = '#1c447c';
      g.fillRect(0, topY + 6, w, 16);
      // 蓝带内嵌冰银细点虚线
      g.fillStyle = 'rgba(186, 230, 253, 0.55)';
      for (let x = 12; x < w; x += 32) {
        g.fillRect(x, topY + 13, 14, 2);
      }
      // 内侧香槟金细丝
      g.fillStyle = '#d4b468';
      g.fillRect(0, topY + 23, w, 4);

      rg.fillStyle = 'rgb(36,36,36)';
      rg.fillRect(0, topY, w, 5);
      rg.fillRect(0, topY + 23, w, 4);
      rg.fillStyle = 'rgb(62,62,62)';
      rg.fillRect(0, topY + 6, w, 16);
    };
    drawEdgeBand(12);
    drawEdgeBand(h - 39);

    // 中央优雅菱形蓝金石嵌花纹
    const midY = h * 0.5;
    g.strokeStyle = 'rgba(212, 180, 104, 0.52)';
    g.lineWidth = 2.0;
    g.beginPath();
    g.moveTo(0, midY);
    g.lineTo(w, midY);
    g.stroke();

    for (let x = 64; x < w; x += 128) {
      g.fillStyle = 'rgba(28, 68, 124, 0.72)';
      g.beginPath();
      g.moveTo(x, midY - 14);
      g.lineTo(x + 22, midY);
      g.lineTo(x, midY + 14);
      g.lineTo(x - 22, midY);
      g.closePath();
      g.fill();
      g.strokeStyle = '#d6b56c';
      g.lineWidth = 2.2;
      g.stroke();

      g.fillStyle = '#bae6fd';
      g.beginPath();
      g.arc(x, midY, 4.2, 0, Math.PI * 2);
      g.fill();
    }

    return {
      map: registerCanvasTex(c, { repeat: true, rx: 4, ry: 1, srgb: true, anisotropy: 12 }),
      roughnessMap: registerCanvasTex(rc, { repeat: true, rx: 4, ry: 1, srgb: false, anisotropy: 12 }),
    };
  }

  const floorTexSet = buildSnowPorcelainFloorTex();
  const walkwayInlayTexSet = buildWalkwayStoneInlayTex();
  const wallPorcelainTex = buildPorcelainWallTex();
  const frostWindowTex = buildWindowFrostTex();
  const chalkboardTex = buildChalkboardTex();
  const thermoScaleTex = buildThermometerScaleTex();
  const ainoNoteTex = buildAinoNoteTex();
  const starSnowTex = buildStarSnowTex();

  // =========================================================================
  // PASS 1 & 3 共享 PBR 材质库（全墙地/石木/冰晶挂载安全可选链 PBR 通道）
  // =========================================================================
  const floorMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: floorTexSet.map,
    roughnessMap: floorTexSet.roughnessMap,
    ...safePbrProps('marble', 14, 6, { useNormal: true, normalScale: 0.42, useRoughness: false }),
    color: 0xf4f9ff,
    roughness: 0.34,
    metalness: 0.06,
    clearcoat: 0.48,
    clearcoatRoughness: 0.24,
  }));

  const wallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wallPorcelainTex,
    ...safePbrProps('ashlar', 7, 1.5, { bumpScale: 0.03 }),
    color: 0xf1f7ff,
    roughness: 0.62,
    metalness: 0.05,
  }));

  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('marble', 2.5, 2.5, { bumpScale: 0.024 }),
    color: 0xdce8f6,
    roughness: 0.46,
    metalness: 0.08,
  }));

  const deepSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('ashlar', 2, 2, { bumpScale: 0.03 }),
    color: 0x33475e,
    roughness: 0.56,
    metalness: 0.16,
  }));

  const frostCompassTex = buildFrostCompassMedallionTex();

  // 统一雪瓷白石护墙凹槽芯板材质（彻底替代过饱和婴儿蓝釉面箱）
  const wainscotFieldMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('marble', 1.4, 1.4, { bumpScale: 0.014 }),
    color: 0xe6eff9,
    roughness: 0.44,
    metalness: 0.05,
  }));
  const wainscotRailMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('marble', 2.0, 1.0, { bumpScale: 0.018 }),
    color: 0xd4e2f2,
    roughness: 0.42,
    metalness: 0.08,
  }));

  const nicheBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('ashlar', 1.5, 2, { bumpScale: 0.032 }),
    color: 0x203552,
    roughness: 0.72,
    metalness: 0.12,
  }));

  const walnutTex = cloneRepeatTex(worldTex?.woodPlanks?.('dark')?.map, 2, 1);
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: walnutTex,
    ...safePbrProps('walnut', 2, 1, { bumpScale: 0.026 }),
    color: 0x5c3c28,
    roughness: 0.48,
    metalness: 0.06,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('iron', 2, 2, { bumpScale: 0.012 }),
    color: 0xd6b56c,
    roughness: 0.24,
    metalness: 0.88,
  }));

  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('iron', 2, 2, { bumpScale: 0.01 }),
    color: 0xdbeafe,
    roughness: 0.18,
    metalness: 0.9,
  }));

  const iceClearMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2ecff,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.32,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.84,
  }));

  // =========================================================================
  // PASS 1 主建筑格局：雪瓷地面、完整四壁、挑高 10.8m 哥特冰蓝肋拱穹顶
  // =========================================================================
  const ROOM_W = 52;     // x ∈ [-26, 26]，彻底覆盖宽屏边界零穿帮
  const ROOM_D = 20;     // z ∈ [-14, 6]
  const ROOM_H = 10.8;   // 挑高 10.8m

  // 1. 雪瓷石砖地面
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, -4);
  floor.receiveShadow = true;
  group.add(floor);

  // 中央迎宾中轴皇家蓝织纹长毯（连续延伸至 z = +1.55 稳妥承托主角出生点，严禁与横向织毯叠压）
  const runnerTex = cloneRepeatTex(worldTex?.royalCarpet?.('#1c4273', '#bae6fd'), 1, 4);
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: runnerTex,
    roughness: 0.82,
    metalness: 0.05,
  }));
  const aisleCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.5, 12.25)), runnerMat);
  aisleCarpet.name = 'ice_class_aisle_carpet';
  aisleCarpet.rotation.x = -Math.PI * 0.5;
  aisleCarpet.position.set(0, 0.012, -4.575);
  aisleCarpet.receiveShadow = true;
  group.add(aisleCarpet);

  // 中轴长毯南北端精致香槟金压边条
  const carpetEndBarGeo = tracker.geo(new THREE.BoxGeometry(2.52, 0.008, 0.032));
  [-10.70, 1.55].forEach((cz) => {
    const endBar = new THREE.Mesh(carpetEndBarGeo, brassMat);
    endBar.position.set(0, 0.009, cz);
    group.add(endBar);
  });

  // 左右翼横向大理石镶蓝金石线走道饰带（严格截断于中轴纵蓝毯双边 x = ±1.25 之外，齐平融入雪瓷地砖零互压硬叠）
  const walkwayInlayMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: walkwayInlayTexSet.map,
    roughnessMap: walkwayInlayTexSet.roughnessMap,
    ...safePbrProps('marble', 4, 1, { useNormal: true, normalScale: 0.28, useRoughness: false }),
    color: 0xf6faff,
    roughness: 0.30,
    metalness: 0.10,
    clearcoat: 0.52,
    clearcoatRoughness: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const walkwayBandGeo = tracker.geo(new THREE.PlaneGeometry(12.0, 1.85));
  const walkwayJoinBarGeo = tracker.geo(new THREE.BoxGeometry(0.028, 0.005, 1.85));
  [
    { name: 'ice_class_walkway_inlay_left', x: -7.25, barX: -1.264 },
    { name: 'ice_class_walkway_inlay_right', x: 7.25, barX: 1.264 },
  ].forEach((side) => {
    const band = new THREE.Mesh(walkwayBandGeo, walkwayInlayMat);
    band.name = side.name;
    band.rotation.x = -Math.PI * 0.5;
    band.position.set(side.x, 0.004, 0.35);
    band.receiveShadow = true;
    const joinBar = new THREE.Mesh(walkwayJoinBarGeo, brassMat);
    joinBar.position.set(side.barX, 0.005, 0.35);
    group.add(band, joinBar);
  });

  // 2. 后墙、左右侧墙（覆盖 x = ±25.8 杜绝任何宽屏穿帮）
  const backWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_W, ROOM_H + 0.8)), wallMat);
  backWall.position.set(0, ROOM_H * 0.5, -11.6);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_D, ROOM_H + 0.8)), wallMat);
  leftWall.rotation.y = Math.PI * 0.5;
  leftWall.position.set(-25.8, ROOM_H * 0.5, -4);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_D, ROOM_H + 0.8)), wallMat);
  rightWall.rotation.y = -Math.PI * 0.5;
  rightWall.position.set(25.8, ROOM_H * 0.5, -4);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // 踢脚线与腰线浮雕装饰带
  const baseboardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.42, 0.24)), deepSlateMat);
  baseboardBack.position.set(0, 0.21, -11.48);
  const corniceBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.36, 0.42)), trimStoneMat);
  corniceBack.position.set(0, ROOM_H - 0.18, -11.42);
  const dadoRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.14, 0.22)), trimStoneMat);
  dadoRail.position.set(0, 2.35, -11.48);
  group.add(baseboardBack, corniceBack, dadoRail);

  // 3. 挑高哥特冰蓝肋拱穹顶 + 八角静室 8 道立体哥特石肋拱汇交顶心水晶星盘
  const vaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('plaster', 8, 3, { bumpScale: 0.02 }),
    color: 0xcbe2f8,
    roughness: 0.56,
    metalness: 0.08,
    side: THREE.BackSide,
  }));
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(9.6, 9.6, ROOM_W, 28, 1, true, 0, Math.PI));
  const vault = new THREE.Mesh(vaultGeo, vaultMat);
  vault.rotation.z = Math.PI * 0.5;
  vault.position.set(0, 6.4, -3.0);
  vault.scale.set(0.46, 1.0, 1.0); // 拱顶高至 y = 6.4 + 4.42 = 10.82m
  group.add(vault);

  // 6 组对称哥特整石簇柱（厚实核心柱体 + 深嵌 50% 附壁细柱零竖缝 + 车旋深靛蓝石础 + 雪瓷白×香槟金双层柱脚圆环线脚 + 承拱柱头）+ 横向哥特拱肋
  const ribXs = [-18.5, -12.6, -6.4, 6.4, 12.6, 18.5];
  const pillarGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.40, 7.46, 16));
  const colonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.115, 0.122, 7.36, 12));
  const pierPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.68, 0.24),
    new THREE.Vector2(0.62, 0.36),
    new THREE.Vector2(0.58, 0.52),
    new THREE.Vector2(0.54, 0.54),
  ], 8));
  // 雪瓷白古典阿提卡双层柱脚圆环线脚（严密包裹全部 5 支附壁凹槽细柱 r_max=0.47m，杜绝柱底与深蓝柱础锯齿裸插）
  const pierAtticBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.52),
    new THREE.Vector2(0.575, 0.52),
    new THREE.Vector2(0.590, 0.565),
    new THREE.Vector2(0.555, 0.61),
    new THREE.Vector2(0.520, 0.645),
    new THREE.Vector2(0.548, 0.685),
    new THREE.Vector2(0.530, 0.72),
    new THREE.Vector2(0.490, 0.745),
    new THREE.Vector2(0.430, 0.755),
  ], 32));
  const pierBaseGoldLowerGeo = tracker.geo(new THREE.TorusGeometry(0.578, 0.018, 10, 32));
  const pierBaseGoldUpperGeo = tracker.geo(new THREE.TorusGeometry(0.532, 0.015, 10, 32));
  const colonnetteFootGeo = tracker.geo(new THREE.TorusGeometry(0.126, 0.016, 8, 16));
  const pierCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.40, 0.0),
    new THREE.Vector2(0.50, 0.18),
    new THREE.Vector2(0.62, 0.42),
    new THREE.Vector2(0.56, 0.54),
  ], 8));
  const shaftRingGeo = tracker.geo(new THREE.TorusGeometry(0.455, 0.036, 10, 24));
  const capAbacusGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.18, 1.12));
  const springBlockGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.24, 0.92));
  const ribArchGeo = tracker.geo(new THREE.TorusGeometry(9.52, 0.16, 10, 32, Math.PI));

  function buildClusteredGothicPier(px, pz, rotY = 0) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.rotation.y = rotY;
    const mainShaft = new THREE.Mesh(pillarGeo, trimStoneMat);
    mainShaft.position.y = 4.35;
    mainShaft.castShadow = true;
    const plinth = new THREE.Mesh(pierPlinthGeo, deepSlateMat);
    plinth.rotation.y = Math.PI / 8;
    const atticBase = new THREE.Mesh(pierAtticBaseGeo, trimStoneMat);
    const goldLower = new THREE.Mesh(pierBaseGoldLowerGeo, brassMat);
    goldLower.rotation.x = Math.PI * 0.5;
    goldLower.position.y = 0.548;
    const goldUpper = new THREE.Mesh(pierBaseGoldUpperGeo, brassMat);
    goldUpper.rotation.x = Math.PI * 0.5;
    goldUpper.position.y = 0.712;
    const cap = new THREE.Mesh(pierCapGeo, trimStoneMat);
    cap.position.y = 8.05;
    cap.rotation.y = Math.PI / 8;
    const abacus = new THREE.Mesh(capAbacusGeo, trimStoneMat);
    abacus.position.y = 8.64;
    const springBlock = new THREE.Mesh(springBlockGeo, trimStoneMat);
    springBlock.position.y = 8.82;
    pg.add(mainShaft, plinth, atticBase, goldLower, goldUpper, cap, abacus, springBlock);

    // 附壁哥特细柱深嵌主柱核心 50%+（柱脚收束于阿提卡线脚 y=0.68 之上，并配独立香槟金束脚小环）
    [[0.264, 0.222], [-0.264, 0.222], [0, 0.345], [0.345, 0.0], [-0.345, 0.0]].forEach(([ox, oz]) => {
      const sub = new THREE.Mesh(colonnetteGeo, trimStoneMat);
      sub.position.set(ox, 4.36, oz);
      const subFoot = new THREE.Mesh(colonnetteFootGeo, trimStoneMat);
      subFoot.rotation.x = Math.PI * 0.5;
      subFoot.position.set(ox, 0.742, oz);
      pg.add(sub, subFoot);
    });
    // 腰线与柱头冰银束柱环（严密环抱整体簇柱）
    [2.35, 5.25, 7.98].forEach((ry) => {
      const ring = new THREE.Mesh(shaftRingGeo, silverMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = ry;
      pg.add(ring);
    });
    return pg;
  }

  ribXs.forEach((rx) => {
    group.add(buildClusteredGothicPier(rx, -11.24, 0));

    const arch = new THREE.Mesh(ribArchGeo, trimStoneMat);
    arch.rotation.y = Math.PI * 0.5;
    arch.position.set(rx, 6.4, -3.0);
    arch.scale.set(1.0, 0.455, 1.0);
    group.add(arch);

    const boss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), silverMat);
    boss.position.set(rx, 10.64, -3.0);
    group.add(boss);
  });

  // 左右翼墙对称哥特簇柱
  [-9.8, -2.2].forEach((sz) => {
    group.add(buildClusteredGothicPier(-25.35, sz, Math.PI * 0.5));
    group.add(buildClusteredGothicPier(25.35, sz, -Math.PI * 0.5));
  });

  // === 静室穹顶高位结构石肋拱（严格锚固于真实后墙壁柱 z=-11.24 与前景拱柱 z=4.10，全线抬高至 y >= 8.85 绝不遮挡玫瑰花窗与挂旗） ===
  const vaultApexZ = -3.55;
  const vaultApexY = 10.56;
  const octGroup = new THREE.Group();
  const octBossStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));

  // 四道主交叉肋拱：真实起脚于后墙中央双壁柱 (±6.4, 8.85, -11.24) 与前景主跨双石柱 (±5.46, 9.04, 4.10)
  const structuralRibAnchors = [
    new THREE.Vector3(-6.4, 8.85, -11.24),
    new THREE.Vector3(6.4, 8.85, -11.24),
    new THREE.Vector3(5.46, 9.04, 4.10),
    new THREE.Vector3(-5.46, 9.04, 4.10),
  ];
  const lierneRingPts = [];

  for (let k = 0; k < structuralRibAnchors.length; k++) {
    const p0 = structuralRibAnchors[k];
    const dirX = p0.x;
    const dirZ = p0.z - vaultApexZ;
    const p1 = new THREE.Vector3(dirX * 0.68, 9.72, vaultApexZ + dirZ * 0.68);
    const p2 = new THREE.Vector3(dirX * 0.34, 10.30, vaultApexZ + dirZ * 0.34);
    const p3 = new THREE.Vector3(dirX * 0.14, vaultApexY, vaultApexZ + dirZ * 0.14);
    lierneRingPts.push(p2);

    const ribCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const stoneRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 22, 0.15, 8, false)), trimStoneMat);
    octGroup.add(stoneRib);

    const silverCurve = new THREE.CatmullRomCurve3([
      p0.clone().add(new THREE.Vector3(0, -0.12, 0)),
      p1.clone().add(new THREE.Vector3(0, -0.12, 0)),
      p2.clone().add(new THREE.Vector3(0, -0.11, 0)),
      p3.clone().add(new THREE.Vector3(0, -0.10, 0)),
    ]);
    const silverRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(silverCurve, 18, 0.042, 6, false)), silverMat);
    octGroup.add(silverRib);

    [0.42, 0.74].forEach((t) => {
      const bp = ribCurve.getPointAt(t);
      const stud = new THREE.Mesh(octBossStudGeo, silverMat);
      stud.position.set(bp.x, bp.y - 0.10, bp.z);
      octGroup.add(stud);
    });
  }

  // 外侧两道辅枝肋（Tiercerons）：真实锚固于后墙外柱 (±12.6, 8.85, -11.24) 汇入主脊梁 (±6.4, 10.58, -3.0)
  [-1, 1].forEach((side) => {
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 12.6, 8.85, -11.24),
      new THREE.Vector3(side * 10.4, 9.68, -8.35),
      new THREE.Vector3(side * 8.2, 10.28, -5.55),
      new THREE.Vector3(side * 6.4, 10.58, -3.0),
    ]);
    octGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tCurve, 18, 0.12, 8, false)), trimStoneMat));
  });

  // 穹顶高位连心银星环肋（严格位于 y >= 10.28 顶穹处，零低空横管）
  for (let k = 0; k < lierneRingPts.length; k++) {
    const m0 = lierneRingPts[k];
    const m1 = lierneRingPts[(k + 1) % lierneRingPts.length];
    const lierneMid = m0.clone().lerp(m1, 0.5);
    lierneMid.y += 0.14;
    const lierneCurve = new THREE.CatmullRomCurve3([m0, lierneMid, m1]);
    octGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lierneCurve, 12, 0.062, 6, false)), silverMat));
  }

  // 顶心水晶星盘（Zenith Crystal Astrolabe Boss，严密嵌接主肋汇交顶心 y = 10.48）
  const zenithAstrolabe = new THREE.Group();
  zenithAstrolabe.position.set(0, vaultApexY - 0.08, vaultApexZ);

  const zPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.42, 1.24, 0.22, 8)), trimStoneMat);
  zPlate.position.y = 0.15;
  const zRimBrass = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.056, 10, 32)), brassMat);
  zRimBrass.rotation.x = Math.PI * 0.5;
  zRimBrass.position.y = 0.02;
  zenithAstrolabe.add(zPlate, zRimBrass);

  const zenithOuterRing = new THREE.Group();
  const zRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.24, 0.04, 10, 36)), brassMat);
  zRingA.rotation.x = Math.PI * 0.5;
  zenithOuterRing.add(zRingA);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.058, 0.54, 6)), iceClearMat);
    ray.position.set(Math.cos(a) * 0.84, -0.06, Math.sin(a) * 0.84);
    ray.rotation.z = -Math.PI * 0.5;
    ray.rotation.y = -a;
    zenithOuterRing.add(ray);
  }

  const zenithInnerRing = new THREE.Group();
  const zRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.84, 0.032, 8, 32)), silverMat);
  zRingB.rotation.x = Math.PI * 0.36;
  const zRingC = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.025, 8, 28)), brassMat);
  zRingC.rotation.z = Math.PI * 0.36;
  zenithInnerRing.add(zRingB, zRingC);

  const zenithCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.42,
    roughness: 0.04,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const zenithCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.36, 0)), zenithCoreMat);
  zenithCore.scale.set(0.82, 1.45, 0.82);
  zenithCore.position.y = -0.30;

  const zenithHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const zenithHalo = new THREE.Sprite(zenithHaloMat);
  zenithHalo.position.y = -0.30;
  zenithHalo.scale.set(2.4, 2.4, 1);

  zenithAstrolabe.add(zenithOuterRing, zenithInnerRing, zenithCore, zenithHalo);
  octGroup.add(zenithAstrolabe);
  group.add(octGroup);

  // === 统一雪瓷大理石雕花护墙板（严格对齐壁柱开间与窗台下方，零蓝釉柜体冲突、零穿壁柱） ===
  const wainscotStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));

  function addPorcelainWainscotBay(x, y, z, w, h, rotY = 0) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    // 外框石材线脚框 + 温和凹进雪瓷芯板 + 顶部/底部精工压条 + 四角微银钉
    const outerFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, 0.065)), wainscotRailMat);
    const innerField = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.24, h - 0.22, 0.042)), wainscotFieldMat);
    innerField.position.z = 0.022;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.06, 0.055, 0.095)), trimStoneMat);
    topRail.position.set(0, h * 0.5 + 0.015, 0.018);
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.06, 0.055, 0.095)), trimStoneMat);
    botRail.position.set(0, -h * 0.5 - 0.015, 0.018);
    const silverBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.18, 0.02, 0.068)), silverMat);
    silverBead.position.set(0, h * 0.5 - 0.08, 0.024);
    wg.add(outerFrame, innerField, topRail, botRail, silverBead);

    const sx = (w - 0.36) * 0.5;
    const sy = (h - 0.34) * 0.5;
    if (sx > 0.12 && sy > 0.12) {
      [[-sx, sy], [sx, sy], [-sx, -sy], [sx, -sy]].forEach(([ox, oy]) => {
        const st = new THREE.Mesh(wainscotStudGeo, silverMat);
        st.position.set(ox, oy, 0.048);
        wg.add(st);
      });
    }
    group.add(wg);
  }

  // 后墙各开间精准护墙板（严避壁柱 ±18.5, ±12.6, ±6.4、四扇窗台 y=1.85 与黑板 y=1.62）
  const backWainscotBays = [
    // 外左翼（壁柱 -18.5 左侧）
    { x: -23.6, y: 1.32, w: 2.35, h: 1.56 },
    { x: -20.9, y: 1.32, w: 2.35, h: 1.56 },
    // 四扇高窗正下方低矮窗裙板（严格置于窗台托脚之下 y ∈ [0.46, 1.52]）
    { x: -15.5, y: 0.98, w: 3.10, h: 0.96 },
    { x: -9.5, y: 0.98, w: 3.10, h: 0.96 },
    { x: 9.5, y: 0.98, w: 3.10, h: 0.96 },
    { x: 15.5, y: 0.98, w: 3.10, h: 0.96 },
    // 中央开间黑板左右护墙板与黑板下三联裙板
    { x: -4.95, y: 1.32, w: 1.56, h: 1.56 },
    { x: -2.4, y: 0.96, w: 2.15, h: 0.92 },
    { x: 0.0, y: 0.96, w: 2.15, h: 0.92 },
    { x: 2.4, y: 0.96, w: 2.15, h: 0.92 },
    { x: 4.95, y: 1.32, w: 1.56, h: 1.56 },
    // 外右翼（壁柱 +18.5 右侧）
    { x: 20.9, y: 1.32, w: 2.35, h: 1.56 },
    { x: 23.6, y: 1.32, w: 2.35, h: 1.56 },
  ];
  backWainscotBays.forEach((b) => addPorcelainWainscotBay(b.x, b.y, -11.54, b.w, b.h, 0));

  // 左右侧墙统一雪瓷护墙板（严避侧墙壁柱 z = -9.8, -2.2）
  [-11.8, -7.2, -4.6, 0.4, 2.8].forEach((wz) => {
    addPorcelainWainscotBay(-25.72, 1.32, wz, 2.05, 1.56, Math.PI * 0.5);
    addPorcelainWainscotBay(25.72, 1.32, wz, 2.05, 1.56, -Math.PI * 0.5);
  });

  // === 周墙 6 座立体凹进哥特尖拱壁龛（2 座后墙外翼实墙 + 4 座左右侧墙对称夹持藏书架） ===
  const nicheArchShape = new THREE.Shape();
  nicheArchShape.moveTo(-0.88, 0);
  nicheArchShape.lineTo(-0.88, 1.92);
  nicheArchShape.quadraticCurveTo(-0.88, 2.64, 0, 3.12);
  nicheArchShape.quadraticCurveTo(0.88, 2.64, 0.88, 1.92);
  nicheArchShape.lineTo(0.88, 0);
  nicheArchShape.lineTo(0.64, 0);
  nicheArchShape.lineTo(0.64, 1.88);
  nicheArchShape.quadraticCurveTo(0.64, 2.42, 0, 2.82);
  nicheArchShape.quadraticCurveTo(-0.64, 2.42, -0.64, 1.88);
  nicheArchShape.lineTo(-0.64, 0);
  nicheArchShape.closePath();

  const nicheFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(nicheArchShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 18,
  }));
  const nicheCavityShape = new THREE.Shape();
  nicheCavityShape.moveTo(-0.66, 0);
  nicheCavityShape.lineTo(-0.66, 1.88);
  nicheCavityShape.quadraticCurveTo(-0.66, 2.44, 0, 2.84);
  nicheCavityShape.quadraticCurveTo(0.66, 2.44, 0.66, 1.88);
  nicheCavityShape.lineTo(0.66, 0);
  nicheCavityShape.closePath();
  const nicheCavityGeo = tracker.geo(new THREE.ShapeGeometry(nicheCavityShape, 16));
  const nicheSillGeo = tracker.geo(new THREE.BoxGeometry(1.92, 0.16, 0.44));
  const nichePedGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.14, 0.34, 8));

  const nicheRelicOrbs = [];
  function buildRecessedGothicNiche(x, y, z, rotY, relicKind = 0) {
    const ng = new THREE.Group();
    ng.position.set(x, y, z);
    ng.rotation.y = rotY;

    const frame = new THREE.Mesh(nicheFrameGeo, trimStoneMat);
    const cavity = new THREE.Mesh(nicheCavityGeo, nicheBackMat);
    cavity.position.z = 0.04;
    const sill = new THREE.Mesh(nicheSillGeo, trimStoneMat);
    sill.position.set(0, -0.06, 0.22);
    const ped = new THREE.Mesh(nichePedGeo, deepSlateMat);
    ped.position.set(0, 0.2, 0.22);
    const crownGem = new THREE.Mesh(octBossStudGeo, silverMat);
    crownGem.position.set(0, 2.98, 0.38);
    ng.add(frame, cavity, sill, ped, crownGem);

    // 龛内陈列圣阿斯拉冰系珍藏静物（旋转晶球仪 / 永冻晶簇标本瓶）
    const relicGroup = new THREE.Group();
    relicGroup.position.set(0, 0.88, 0.22);
    if (relicKind % 2 === 0) {
      const rRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.022, 8, 20)), brassMat);
      const rCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.2, 0)), iceClearMat);
      relicGroup.add(rRing, rCore);
    } else {
      const jar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.24, 0.68, 12)), iceClearMat);
      const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12)), silverMat);
      cap.position.y = 0.36;
      const innerCrys = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), zenithCoreMat);
      innerCrys.scale.set(0.7, 1.7, 0.7);
      relicGroup.add(jar, cap, innerCrys);
    }
    ng.add(relicGroup);
    nicheRelicOrbs.push(relicGroup);
    group.add(ng);
  }

  // 2 座后墙外翼对称壁龛（严避壁柱 ±18.5 与画框 ±21.2）+ 4 座左右侧墙壁龛
  buildRecessedGothicNiche(-23.4, 2.6, -11.54, 0, 0);
  buildRecessedGothicNiche(23.4, 2.6, -11.54, 0, 1);
  buildRecessedGothicNiche(-25.72, 2.6, -9.2, Math.PI * 0.5, 1);
  buildRecessedGothicNiche(-25.72, 2.6, -2.6, Math.PI * 0.5, 0);
  buildRecessedGothicNiche(25.72, 2.6, -9.2, -Math.PI * 0.5, 0);
  buildRecessedGothicNiche(25.72, 2.6, -2.6, -Math.PI * 0.5, 1);

  // 纵向主脊梁与两侧辅脊梁
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W - 2, 0.22, 0.24)), silverMat);
  ridgeBeam.position.set(0, 10.70, -3.0);
  const subRidgeBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W - 2, 0.14, 0.16)), trimStoneMat);
  subRidgeBack.position.set(0, 9.75, -8.4);
  const subRidgeFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W - 2, 0.14, 0.16)), trimStoneMat);
  subRidgeFront.position.set(0, 9.75, 2.4);
  group.add(ridgeBeam, subRidgeBack, subRidgeFront);

  // 左右外侧纵深前景装饰壁柱（x = ±21.4，绝不遮挡视口中央，增强电影构图层次）
  [-21.4, 21.4].forEach((px) => {
    const fgPil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, ROOM_H, 1.15)), trimStoneMat);
    fgPil.position.set(px, ROOM_H * 0.5, 4.4);
    group.add(fgPil);
  });

  // =========================================================================
  // PASS 2 后墙 4 扇冰花哥特长窗 + 中央玫瑰花窗 + 魔导板书黑板
  // =========================================================================
  const frostWindowMats = [];
  const winXs = [-15.5, -9.5, 9.5, 15.5];
  winXs.forEach((wx, idx) => {
    const win = H.createGothicWindow(tracker, {
      width: 2.55,
      height: 6.1,
      theme: 'stained_lancet_cathedral_violet',
      shaft: true,
      shaftAngleX: 0.44,
      shaftAngleZ: idx < 2 ? 0.14 : -0.14,
      frameColor: 0xdbeafe,
    });
    win.group.position.set(wx, 4.95, -11.42);
    if (win.glassMat) {
      win.glassMat.emissiveIntensity = 0.24;
      win.glassMat.userData.isIceClassGothicGlass = true;
    }
    group.add(win.group);
    updaters.push((dt, elapsed, env) => {
      const e = env || {};
      const sun = e.sunFactor || 0;
      const dusk = e.duskFactor || 0;
      const night = e.nightFactor || 0;
      if (win.shaft && typeof win.shaft.setState === 'function') {
        const shaftCol = dusk > 0.35 ? 0xf6cf9e : night > 0.35 ? 0x7cb6ff : 0xa5d8ff;
        const shaftOp = Math.min(0.10, 0.068 + sun * 0.018 + dusk * 0.012);
        win.shaft.setState(shaftCol, shaftOp, elapsed);
      }
      win.update(elapsed, env);
      if (win.glassMat) {
        win.glassMat.emissiveIntensity = Math.min(0.32, 0.20 + sun * 0.06 + dusk * 0.03 + night * 0.04);
      }
    });

    // 窗面纤细六角蕨类冰花角饰层（低发光 <= 0.25，清透保留中央窗景雪峰绝不过曝）
    const frostMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: frostWindowTex,
      emissiveMap: frostWindowTex,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      roughness: 0.18,
    }));
    const frostPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.5, 6.02)), frostMat);
    frostPane.position.set(wx, 4.95, -11.33);
    group.add(frostPane);
    frostWindowMats.push(frostMat);

    // 窗台差异化陈列（打破四窗完全镜像复制：仅外翼双窗保留错落晶簇，内侧双窗留由 props.js 布置铃兰标本瓶与测温晶管架）
    if (idx === 0 || idx === 3) {
      const sillCluster = H.createCrystalCluster(tracker, {
        scale: idx === 0 ? 0.28 : 0.34,
        color: 0xbae6fd,
        emissive: 0x0284c7,
      });
      sillCluster.group.position.set(wx + (idx === 0 ? -0.74 : 0.68), 1.90, -11.16);
      sillCluster.group.rotation.y = idx === 0 ? 0.35 : -0.82;
      group.add(sillCluster.group);
    }
  });

  // 后墙中央哥特蓝紫玫瑰花窗（精准定位于 y = 6.48, r = 1.26：完整入镜零顶边裁切、优雅坐落于黑板冠饰之上）
  const centerRose = H.createRoseWindow(tracker, { radius: 1.26, theme: 'stained_rose_cathedral_violet' });
  centerRose.group.position.set(0, 6.48, -11.35);
  if (centerRose.glassMat) {
    centerRose.glassMat.emissiveIntensity = 0.28;
  }
  group.add(centerRose.group);
  updaters.push((dt, elapsed, env) => {
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    if (centerRose.shaft && typeof centerRose.shaft.setState === 'function') {
      const rCol = dusk > 0.35 ? 0xf2c996 : night > 0.35 ? 0x7cb2ff : 0x9bd2ff;
      centerRose.shaft.setState(rCol, Math.min(0.07, 0.045 + sun * 0.015), elapsed);
    }
    centerRose.update(elapsed, env);
    if (centerRose.glassMat) {
      centerRose.glassMat.emissiveIntensity = Math.min(0.38, 0.24 + sun * 0.07 + dusk * 0.04 + night * 0.05);
    }
  });

  // 玫瑰窗左右对称清晰雪瓷×香槟金八角霜星纹章浮雕（替代原孤立单侧模糊蓝铭牌，构图庄重平衡）
  const medallionStoneGeo = tracker.geo(new THREE.CylinderGeometry(0.56, 0.60, 0.085, 8));
  medallionStoneGeo.rotateX(Math.PI * 0.5);
  const medallionEnamelGeo = tracker.geo(new THREE.CylinderGeometry(0.43, 0.43, 0.04, 24));
  medallionEnamelGeo.rotateX(Math.PI * 0.5);
  const medallionGoldOuterGeo = tracker.geo(new THREE.TorusGeometry(0.47, 0.024, 10, 32));
  const medallionGoldInnerGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.014, 8, 28));
  const medallionRayMajorGeo = tracker.geo(new THREE.ConeGeometry(0.056, 0.31, 4));
  const medallionRayMinorGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.21, 4));
  const medallionStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const medallionEnamelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x163975,
    roughness: 0.26,
    metalness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  }));
  [-2.82, 2.82].forEach((mx, mIdx) => {
    const mg = new THREE.Group();
    mg.name = mIdx === 0 ? 'ice_class_spandrel_crest_left' : 'ice_class_spandrel_crest_right';
    mg.position.set(mx, 6.24, -11.42);
    const stoneBack = new THREE.Mesh(medallionStoneGeo, trimStoneMat);
    stoneBack.rotation.z = Math.PI / 8;
    const enamelDisc = new THREE.Mesh(medallionEnamelGeo, medallionEnamelMat);
    enamelDisc.position.z = 0.032;
    const goldOuter = new THREE.Mesh(medallionGoldOuterGeo, brassMat);
    goldOuter.position.z = 0.055;
    const goldInner = new THREE.Mesh(medallionGoldInnerGeo, brassMat);
    goldInner.position.z = 0.056;
    const centerGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), iceClearMat);
    centerGem.scale.set(1.0, 1.0, 0.48);
    centerGem.position.z = 0.072;
    mg.add(stoneBack, enamelDisc, goldOuter, goldInner, centerGem);
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      const isMajor = r % 2 === 0;
      const ray = new THREE.Mesh(isMajor ? medallionRayMajorGeo : medallionRayMinorGeo, isMajor ? silverMat : brassMat);
      const dist = isMajor ? 0.175 : 0.135;
      ray.position.set(Math.cos(a) * dist, Math.sin(a) * dist, 0.062);
      ray.rotation.z = a - Math.PI * 0.5;
      ray.scale.set(1.0, 1.0, 0.45);
      mg.add(ray);
      if (isMajor) {
        const stud = new THREE.Mesh(medallionStudGeo, brassMat);
        stud.position.set(Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0.068);
        mg.add(stud);
      }
    }
    group.add(mg);
  });

  // 后墙正中央「温度感知·生根之冰」魔导黑板（宽 7.4m × 高 3.08m，完整清晰可读于希尔维亚头顶之上）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 3.16, -11.32);
  const boardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.42, 3.08, 0.16)), walnutMat);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chalkboardTex,
    roughness: 0.78,
    metalness: 0.05,
    emissive: new THREE.Color(0x38bdf8),
    emissiveMap: chalkboardTex,
    emissiveIntensity: 0.16,
  }));
  const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.05, 2.78)), boardFaceMat);
  boardFace.position.z = 0.09;
  const chalkTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.32, 0.11, 0.26)), walnutMat);
  chalkTray.position.set(0, -1.56, 0.12);
  boardGroup.add(boardFrame, boardFace, chalkTray);
  // 黑板槽上的冰蓝粉笔与板擦
  [-1.8, -1.5, 1.4].forEach((cx, i) => {
    const chalk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: i === 1 ? 0x7dd3fc : 0xf8fafc, roughness: 0.9 }))
    );
    chalk.rotation.z = Math.PI * 0.5;
    chalk.position.set(cx, -1.49, 0.18);
    boardGroup.add(chalk);
  });
  group.add(boardGroup);

  // 4 幅圣阿斯拉冰系与总院 GPT 纹章挂旗（H.createHeraldicBannerMesh · banner_asra_ice + banner_asra_grand，不重样、严守 1:2 / 2:3 比例、零压下方油画！）
  const banners = [];
  const backBannerSpecs = [
    { x: -21.2, key: 'banner_asra_grand', w: 1.32, h: 1.98, hem: 'straight', phase: 0.3 },
    { x: -5.0,  key: 'banner_asra_ice',   w: 1.12, h: 2.24, hem: 'pointed',  phase: 1.4 },
    { x: 5.0,   key: 'banner_asra_grand', w: 1.32, h: 1.98, hem: 'straight', phase: 2.5 },
    { x: 21.2,  key: 'banner_asra_ice',   w: 1.12, h: 2.24, hem: 'pointed',  phase: 3.6 },
  ];
  backBannerSpecs.forEach((bs) => {
    const banner = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: bs.hem,
          pleats: 3,
          foldDepth: 0.068,
          withRod: true,
          withFringe: true,
          withBrackets: true,
          goldColor: 0xcfe2f5,
          anchor: 'top',
        })
      : new THREE.Group();
    // 后墙平面位于 z = -11.60，旗面退贴至 z = -11.48 使 14cm 托臂锚入后墙 2cm 零浮空，褶皱零穿墙
    banner.position.set(bs.x, 7.25, -11.48);
    group.add(banner);
    banners.push({ banner, phase: bs.phase });
  });

  // 左右两侧墙藏书壁龛（充实视野边界）
  [-23.2, 23.2].forEach((sx, sIdx) => {
    const shelf = H.createBookshelf(tracker, { width: 2.8, height: 4.5, depth: 0.65 });
    shelf.position.set(sx, 0, -6.2);
    shelf.rotation.y = sIdx === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(shelf);
  });

  // =========================================================================
  // PASS 1 & 2 原著核心灵魂：恰好 8 张贵族学院静思席（精雕弧形木背椅朝北 + 冰蓝晶石铭台）！
  // 前排 z = -5.25, 后排 z = -8.05; x = -7.2, -3.2, 3.2, 7.2（严格 8 张，清晰可数）
  // =========================================================================
  const seatCushionMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('tapestry', 2, 2, { bumpScale: 0.018 }),
    color: 0x245086,
    roughness: 0.78,
  }));
  const deskBlotterMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('tapestry', 1.5, 1, { bumpScale: 0.012 }),
    color: 0x163868,
    roughness: 0.74,
  }));
  const pageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82 }));
  const inkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.16, metalness: 0.25 }));
  const glassBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.75,
  }));

  let sylviaRibbonMesh = null;
  let sylviaSeatLight = null;
  const seatPlaqueMats = [];
  const seatBookColors = [0x1e3a8a, 0x1e40af, 0x334155, 0x0f4c81, 0x312e81, 0x164e63, 0x475569, 0x1d4ed8];

  // 车旋宝瓶形贵族桌腿与椅腿（LatheGeometry 精致轮廓，零 NaN）
  const deskLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.036, 0.04),
    new THREE.Vector2(0.025, 0.16),
    new THREE.Vector2(0.044, 0.36),
    new THREE.Vector2(0.032, 0.56),
    new THREE.Vector2(0.048, 0.70),
    new THREE.Vector2(0.044, 0.78),
  ], 10));
  const chairLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.014, 0.0),
    new THREE.Vector2(0.026, 0.04),
    new THREE.Vector2(0.020, 0.18),
    new THREE.Vector2(0.032, 0.32),
    new THREE.Vector2(0.028, 0.48),
  ], 10));
  const legFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.024, 0.075, 8));

  // 精雕弧形木背椅：ExtrudeGeometry 哥特拱形外弧背框 + 镂空拱心 + 弧弯扶手
  const chairBackShape = new THREE.Shape();
  chairBackShape.moveTo(-0.27, 0);
  chairBackShape.quadraticCurveTo(-0.30, 0.34, -0.25, 0.62);
  chairBackShape.quadraticCurveTo(0, 0.76, 0.25, 0.62);
  chairBackShape.quadraticCurveTo(0.30, 0.34, 0.27, 0);
  chairBackShape.lineTo(0.20, 0);
  chairBackShape.quadraticCurveTo(0.22, 0.32, 0.18, 0.55);
  chairBackShape.quadraticCurveTo(0, 0.65, -0.18, 0.55);
  chairBackShape.quadraticCurveTo(-0.22, 0.32, -0.20, 0);
  chairBackShape.closePath();

  const chairBackArchGeo = tracker.geo(new THREE.ExtrudeGeometry(chairBackShape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  chairBackArchGeo.translate(0, 0, -0.026);

  // 弧形背板中央冰星雕花竖棂与弯曲扶手曲线
  const splatGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.54, 0.032));
  const splatSideGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.54, 8));
  const armCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.76, -0.23),
    new THREE.Vector3(-0.29, 0.72, -0.04),
    new THREE.Vector3(-0.27, 0.67, 0.16),
    new THREE.Vector3(-0.25, 0.50, 0.18),
  ]);
  const armCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.76, -0.23),
    new THREE.Vector3(0.29, 0.72, -0.04),
    new THREE.Vector3(0.27, 0.67, 0.16),
    new THREE.Vector3(0.25, 0.50, 0.18),
  ]);
  const chairArmGeoL = tracker.geo(new THREE.TubeGeometry(armCurveL, 14, 0.022, 8, false));
  const chairArmGeoR = tracker.geo(new THREE.TubeGeometry(armCurveR, 14, 0.022, 8, false));

  // 低矮精工霜银席位牌共享几何（2:1 严格匹配 GPT plaque_asra_ice 镂空纹章）
  const plaqueBaseGeo = tracker.geo(new THREE.BoxGeometry(0.205, 0.012, 0.068));
  const plaqueWedgeGeo = tracker.geo(new THREE.BoxGeometry(0.188, 0.088, 0.014));
  const plaqueFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.184, 0.092));
  const blotterCornerGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.01, 0.055));

  const seatCoords = [
    // 前排（近镜头侧，略向北退至 z = -5.25 留足与讲坛/棱镜呼吸间距）4 座：木椅位于课桌南侧 (+Z) 且朝向北侧 (-Z) 黑板
    { x: -7.2, z: -5.25, prop: 'sylvia',        chairDx:  0.08, chairDz: 0.74, chairYawDeg:  11.5 },
    { x: -3.2, z: -5.25, prop: 'ink_tome',      chairDx: -0.04, chairDz: 0.64, chairYawDeg:  -6.5 },
    { x:  3.2, z: -5.25, prop: 'bracer_scroll', chairDx:  0.03, chairDz: 0.70, chairYawDeg:   8.0 },
    { x:  7.2, z: -5.25, prop: 'vials_frost',   chairDx: -0.06, chairDz: 0.66, chairYawDeg: -10.5 },
    // 后排（近黑板侧，z = -8.05，与前排保持 2.80m 宽敞过道）4 座
    { x: -7.2, z: -8.05, prop: 'stack_watch',   chairDx:  0.05, chairDz: 0.68, chairYawDeg:   5.5 },
    { x: -3.2, z: -8.05, prop: 'specimen_box',  chairDx: -0.03, chairDz: 0.72, chairYawDeg:  -8.5 },
    { x:  3.2, z: -8.05, prop: 'frosted_tea',   chairDx:  0.04, chairDz: 0.63, chairYawDeg:   4.5 },
    { x:  7.2, z: -8.05, prop: 'compass_prism', chairDx: -0.05, chairDz: 0.71, chairYawDeg:  -9.5 },
  ];

  seatCoords.forEach((seat, idx) => {
    const unit = new THREE.Group();
    unit.name = `ice_class_desk_unit_${idx}`;
    unit.position.set(seat.x, 0, seat.z);

    // 1. 深胡桃木雕花贵族单人书桌（唯一统一深蓝皮革写字垫，严密置于书本/卷轴下方零叠压）
    const deskTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.075, 0.86)), walnutMat);
    deskTop.name = `ice_class_desk_top_${idx}`;
    deskTop.position.set(0, 0.80, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    const deskBlotter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.008, 0.54)), deskBlotterMat);
    deskBlotter.position.set(-0.08, 0.8415, 0.01);
    deskBlotter.receiveShadow = true;
    unit.add(deskTop, deskBlotter);
    // 写字垫四角精致黄铜压角
    [[-0.58, -0.24], [0.42, -0.24], [-0.58, 0.26], [0.42, 0.26]].forEach(([bx, bz]) => {
      const bc = new THREE.Mesh(blotterCornerGeo, brassMat);
      bc.position.set(bx, 0.842, bz);
      unit.add(bc);
    });

    // 桌沿冰银镶嵌边条与四角霜银护角
    const deskTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.024, 0.88)), silverMat);
    deskTrim.position.set(0, 0.76, 0);
    unit.add(deskTrim);

    // 桌下抽屉箱、立体嵌框与黄铜圆环拉手（严格朝南 +Z 面向落座学生）
    const drawer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.17, 0.68)), walnutMat);
    drawer.position.set(0, 0.675, 0);
    const drawerMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.11, 0.03)), silverMat);
    drawerMold.position.set(0, 0.675, 0.34);
    const handle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.01, 6, 14)), brassMat);
    handle.name = `ice_class_desk_handle_${idx}`;
    handle.position.set(0, 0.675, 0.365);
    unit.add(drawer, drawerMold, handle);

    // 四根车旋宝瓶桌腿 + 黄铜足套 + 底部稳固横档（横档位于北侧 -Z 为学生膝部留足净空）
    [[-0.68, -0.34], [0.68, -0.34], [-0.68, 0.34], [0.68, 0.34]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(deskLegGeo, walnutMat);
      leg.position.set(lx, 0, lz);
      leg.castShadow = true;
      const ferrule = new THREE.Mesh(legFerruleGeo, brassMat);
      ferrule.position.set(lx, 0.038, lz);
      unit.add(leg, ferrule);
    });
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 1.32, 8)), walnutMat);
    stretcher.rotation.z = Math.PI * 0.5;
    stretcher.position.set(0, 0.18, -0.24);
    unit.add(stretcher);

    // 2. 低矮霜银浮雕席位牌（GPT plaque_asra_ice 2:1 RGBA 镂空，希尔维亚首座温润鎏金微染）
    const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: idx === 0 ? 0xfff3d4 : 0xf0f8ff,
      map: iceSeatPlaqueTex,
      transparent: true,
      alphaTest: 0.14,
      roughness: 0.36,
      metalness: 0.22,
    }));
    seatPlaqueMats.push(plaqueMat);

    const plaqueStand = new THREE.Group();
    plaqueStand.position.set(0.56, 0.838, 0.28);
    plaqueStand.rotation.y = -0.16;
    const pBase = new THREE.Mesh(plaqueBaseGeo, walnutMat);
    pBase.position.y = 0.006;
    const pFrame = new THREE.Mesh(plaqueWedgeGeo, idx === 0 ? brassMat : silverMat);
    pFrame.position.set(0, 0.046, -0.006);
    pFrame.rotation.x = -0.42;
    const pFace = new THREE.Mesh(plaqueFaceGeo, plaqueMat);
    pFace.position.set(0, 0.050, 0.004);
    pFace.rotation.x = -0.42;
    plaqueStand.add(pBase, pFrame, pFace);
    unit.add(plaqueStand);

    // 3. 精雕弧形木背椅（180° 修正：置于课桌南侧 +Z / 镜头侧，椅背朝南、学生落座后正对北侧 -Z 黑板与讲坛，每席自然拉出深度与偏转角各异）
    const chair = new THREE.Group();
    chair.name = `ice_class_student_chair_${idx}`;
    chair.position.set(seat.chairDx, 0, seat.chairDz);
    chair.rotation.y = Math.PI + THREE.MathUtils.degToRad(seat.chairYawDeg);

    const cSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.30, 0.055, 16)), walnutMat);
    cSeat.scale.set(1.04, 1.0, 0.92);
    cSeat.position.y = 0.48;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), seatCushionMat);
    cushion.scale.set(1.0, 0.24, 0.9);
    cushion.position.y = 0.505;
    const seatBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.011, 6, 20)), brassMat);
    seatBrassRim.rotation.x = Math.PI * 0.5;
    seatBrassRim.scale.set(1.03, 0.92, 1.0);
    seatBrassRim.position.y = 0.508;

    // 精雕弧形拱背（局部 -Z 经 180° 旋转后稳居南侧 +Z 并向南微倾，符合人体工学弧面）
    const backRig = new THREE.Group();
    backRig.name = `ice_class_chair_back_${idx}`;
    backRig.position.set(0, 0.50, -0.23);
    backRig.rotation.x = -0.11;
    const backArch = new THREE.Mesh(chairBackArchGeo, walnutMat);
    backArch.castShadow = true;
    const centerSplat = new THREE.Mesh(splatGeo, walnutMat);
    centerSplat.position.set(0, 0.32, 0);
    const splatL = new THREE.Mesh(splatSideGeo, walnutMat);
    splatL.position.set(-0.12, 0.31, 0);
    const splatR = new THREE.Mesh(splatSideGeo, walnutMat);
    splatR.position.set(0.12, 0.31, 0);
    const crestMedal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), silverMat);
    crestMedal.position.set(0, 0.64, 0.025);
    backRig.add(backArch, centerSplat, splatL, splatR, crestMedal);

    // 两侧优雅弯曲木扶手
    const armL = new THREE.Mesh(chairArmGeoL, walnutMat);
    const armR = new THREE.Mesh(chairArmGeoR, walnutMat);
    chair.add(cSeat, cushion, seatBrassRim, backRig, armL, armR);

    [[-0.23, -0.20], [0.23, -0.20], [-0.23, 0.20], [0.23, 0.20]].forEach(([cx, cz]) => {
      const cleg = new THREE.Mesh(chairLegGeo, walnutMat);
      cleg.position.set(cx, 0, cz);
      cleg.castShadow = true;
      chair.add(cleg);
    });
    unit.add(chair);

    // 每张书桌独一无二的桌面静物细节
    const bookMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: seatBookColors[idx % seatBookColors.length],
      roughness: 0.65,
    }));
    const ty = 0.846; // 严密坐落于统一写字垫顶面之上，零叠压闪烁

    if (seat.prop === 'sylvia') {
      // 希尔维亚的坐席：摊开的魔导笔记 + 精致冰蓝缎带书签 + 霜花镇纸
      const leftPage = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.022, 0.34)), pageMat);
      leftPage.position.set(-0.22, ty + 0.015, 0.04);
      leftPage.rotation.z = 0.06;
      const rightPage = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.022, 0.34)), pageMat);
      rightPage.position.set(0.06, ty + 0.015, 0.04);
      rightPage.rotation.z = -0.06;
      const cover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.015, 0.38)), bookMat);
      cover.position.set(-0.08, ty + 0.008, 0.04);
      unit.add(cover, leftPage, rightPage);

      // 希尔维亚的冰蓝缎带书签（避开右斜半拉出的座椅，垂落于左前桌沿微晃）
      const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        roughness: 0.28,
        side: THREE.DoubleSide,
      }));
      const ribbonTop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.055, 0.34)), ribbonMat);
      ribbonTop.rotation.x = -Math.PI * 0.5;
      ribbonTop.position.set(-0.18, ty + 0.032, 0.21);
      const ribbonTail = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.055, 0.26)), ribbonMat);
      ribbonTail.position.set(-0.18, ty - 0.11, 0.438);
      ribbonTail.rotation.x = -0.14;
      unit.add(ribbonTop, ribbonTail);
      sylviaRibbonMesh = ribbonTail;

      // 霜花水晶镇纸与微光点光源
      const weight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.07, 0)), iceClearMat);
      weight.position.set(0.42, ty + 0.06, -0.08);
      unit.add(weight);

      sylviaSeatLight = new THREE.PointLight(0x7dd3fc, 0.35, 4.2, 1.8);
      sylviaSeatLight.position.set(0, 1.35, 0.1);
      unit.add(sylviaSeatLight);
    } else if (seat.prop === 'ink_tome') {
      const tome = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.065, 0.28)), bookMat);
      tome.position.set(-0.18, ty + 0.035, 0.02);
      tome.rotation.y = 0.14;
      const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.05, 0.095, 8)), inkMat);
      inkBottle.position.set(0.34, ty + 0.05, -0.1);
      const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, 0.26, 5)), pageMat);
      quill.position.set(0.37, ty + 0.14, -0.1);
      quill.rotation.z = -0.35;
      unit.add(tome, inkBottle, quill);
    } else if (seat.prop === 'bracer_scroll') {
      const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.42, 10)), pageMat);
      scroll.rotation.z = Math.PI * 0.5;
      scroll.rotation.y = 0.28;
      scroll.position.set(-0.22, ty + 0.038, 0.04);
      // 冰蓝魔导护腕
      const bracer = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.072, 0.062, 0.14, 12, 1, true)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.32, metalness: 0.42, side: THREE.DoubleSide }))
      );
      bracer.rotation.z = Math.PI * 0.5;
      bracer.position.set(0.30, ty + 0.072, -0.02);
      const bracerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.01, 6, 14)), brassMat);
      bracerRing.rotation.y = Math.PI * 0.5;
      bracerRing.position.set(0.30, ty + 0.072, -0.02);
      unit.add(scroll, bracer, bracerRing);
    } else if (seat.prop === 'vials_frost') {
      const rack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.03, 0.12)), brassMat);
      rack.position.set(0.24, ty + 0.015, -0.06);
      unit.add(rack);
      [-0.07, 0.07].forEach((vx) => {
        const vial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 8)), glassBottleMat);
        vial.position.set(0.24 + vx, ty + 0.105, -0.06);
        const liq = new THREE.Mesh(
          tracker.geo(new THREE.CylinderGeometry(0.021, 0.021, 0.10, 8)),
          tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.65 }))
        );
        liq.position.set(0.24 + vx, ty + 0.07, -0.06);
        unit.add(vial, liq);
      });
      const miniFrost = H.createCrystalCluster(tracker, { scale: 0.16, color: 0xbae6fd, emissive: 0x38bdf8 });
      miniFrost.group.position.set(-0.28, ty, 0.05);
      unit.add(miniFrost.group);
    } else if (seat.prop === 'stack_watch') {
      const b1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.055, 0.25)), bookMat);
      b1.position.set(-0.18, ty + 0.028, 0);
      const b2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.045, 0.22)), pageMat);
      b2.position.set(-0.16, ty + 0.078, 0.01);
      b2.rotation.y = -0.22;
      const watch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 14)), brassMat);
      watch.position.set(0.32, ty + 0.012, 0.08);
      unit.add(b1, b2, watch);
    } else if (seat.prop === 'specimen_box') {
      const box = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.09, 0.22)), walnutMat);
      box.position.set(0.18, ty + 0.045, -0.04);
      const shard = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.065, 0)), iceClearMat);
      shard.scale.set(0.7, 1.5, 0.7);
      shard.position.set(0.18, ty + 0.13, -0.04);
      const pad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.02, 0.34)), pageMat);
      pad.position.set(-0.26, ty + 0.012, 0.04);
      unit.add(box, shard, pad);
    } else if (seat.prop === 'frosted_tea') {
      const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.06, 0.015, 12)), pageMat);
      saucer.position.set(0.36, ty + 0.01, -0.04);
      const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.04, 0.075, 12)), pageMat);
      cup.position.set(0.36, ty + 0.052, -0.04);
      const iceLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 10)), iceClearMat);
      iceLid.position.set(0.36, ty + 0.088, -0.04);
      const book = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.05, 0.28)), bookMat);
      book.position.set(-0.15, ty + 0.025, 0.04);
      unit.add(saucer, cup, iceLid, book);
    } else {
      const note = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.024, 0.24)), pageMat);
      note.position.set(-0.26, ty + 0.014, 0.08);
      const stone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), iceClearMat);
      stone.position.set(0.24, ty + 0.075, -0.06);
      const comp1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6)), brassMat);
      comp1.rotation.z = Math.PI * 0.48;
      comp1.rotation.y = 0.35;
      comp1.position.set(0.10, ty + 0.015, 0.19);
      unit.add(note, stone, comp1);
    }

    group.add(unit);
  });

  // =========================================================================
  // PASS 1 & 2 艾诺导师的哥特胡桃木×雪瓷雕花讲坛 (x: -4.60, z: -9.85，北移至黑板前方左侧讲学区，正面向南面对 8 位学生！)
  // =========================================================================
  const lecternGroup = new THREE.Group();
  lecternGroup.name = 'ice_class_lectern';
  lecternGroup.position.set(-4.60, 0, -9.85);

  // 两级切角雪瓷大理石讲台基座 + 细银阶沿线脚
  const lecDaisShape = new THREE.Shape();
  const dw = 0.82, dd = 0.58, dCut = 0.12;
  lecDaisShape.moveTo(-dw + dCut, -dd);
  lecDaisShape.lineTo(dw - dCut, -dd);
  lecDaisShape.lineTo(dw, -dd + dCut);
  lecDaisShape.lineTo(dw, dd - dCut);
  lecDaisShape.lineTo(dw - dCut, dd);
  lecDaisShape.lineTo(-dw + dCut, dd);
  lecDaisShape.lineTo(-dw, dd - dCut);
  lecDaisShape.lineTo(-dw, -dd + dCut);
  lecDaisShape.closePath();
  const lecDaisGeo = tracker.geo(new THREE.ExtrudeGeometry(lecDaisShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  lecDaisGeo.rotateX(Math.PI * 0.5);
  const lecStep = new THREE.Mesh(lecDaisGeo, trimStoneMat);
  lecStep.position.y = 0.138;
  lecStep.receiveShadow = true;
  const lecStepBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.04, 1.06)), deepSlateMat);
  lecStepBase.position.y = 0.02;
  lecternGroup.add(lecStepBase, lecStep);

  // 收腰锥形胡桃木×雪瓷哥特主讲台体（底座收束 -> 中段优雅锥台 -> 顶部外展承托书桌，零塑料条码柱）
  const lecPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.12, 0.68)), walnutMat);
  lecPlinth.position.y = 0.21;
  const lecBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.54, 0.64, 0.78, 4));
  lecBodyGeo.rotateY(Math.PI * 0.25);
  lecBodyGeo.scale(1.18, 1.0, 0.74);
  const lecCore = new THREE.Mesh(lecBodyGeo, walnutMat);
  lecCore.position.y = 0.66;
  lecCore.castShadow = true;
  lecCore.receiveShadow = true;
  const lecNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.075, 0.58)), walnutMat);
  lecNeck.position.y = 1.08;
  const lecCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.09, 0.70)), trimStoneMat);
  lecCrown.position.y = 1.15;
  const lecCrownSilver = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.022, 0.72)), silverMat);
  lecCrownSilver.position.y = 1.105;
  lecternGroup.add(lecPlinth, lecCore, lecNeck, lecCrown, lecCrownSilver);

  // 讲台正面：精雕哥特尖拱雪瓷浮雕镶板 + 嵌入式霜银蓝宝星徽（无粗糙外挂六角螺母环）
  const lecReliefFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.68, 0.045)), walnutMat);
  lecReliefFrame.position.set(0, 0.66, 0.295);
  lecReliefFrame.rotation.x = -0.06;
  const lecArchReliefShape = new THREE.Shape();
  lecArchReliefShape.moveTo(-0.31, -0.28);
  lecArchReliefShape.lineTo(0.31, -0.28);
  lecArchReliefShape.lineTo(0.31, 0.08);
  lecArchReliefShape.quadraticCurveTo(0.31, 0.24, 0, 0.30);
  lecArchReliefShape.quadraticCurveTo(-0.31, 0.24, -0.31, 0.08);
  lecArchReliefShape.closePath();
  const lecReliefGeo = tracker.geo(new THREE.ExtrudeGeometry(lecArchReliefShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const lecReliefPanel = new THREE.Mesh(lecReliefGeo, wainscotFieldMat);
  lecReliefPanel.position.set(0, 0.66, 0.315);
  lecReliefPanel.rotation.x = -0.06;

  // 讲台正面嵌入式 GPT 霜银冰晶浮雕牌（plaque_asra_ice 2:1 零拉伸，正对开局视锥）
  const lecternIcePlaque = buildIceReliefPlaque({
    width: 0.72,
    height: 0.36,
    title: '生根之冰',
    subtitle: 'AINO · ST. ASRA',
  });
  lecternIcePlaque.name = 'ice_class_lectern_plaque';
  lecternIcePlaque.position.set(0, 0.72, 0.348);
  lecternIcePlaque.rotation.x = -0.06;
  lecternGroup.add(lecReliefFrame, lecReliefPanel, lecternIcePlaque);

  // 左右两侧精雕雪瓷浮雕侧板与四角贴身胡桃木棱饰
  [-1, 1].forEach((side) => {
    const sideInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.56, 0.36)), wainscotFieldMat);
    sideInset.position.set(side * 0.48, 0.66, 0);
    sideInset.rotation.z = side * 0.08;
    lecternGroup.add(sideInset);
  });

  // 倾斜胡桃木倒角诵读台面与黄铜护书档条
  const lecTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.075, 0.84)), walnutMat);
  lecTop.position.set(0, 1.22, 0.04);
  lecTop.rotation.x = 0.18;
  lecTop.castShadow = true;
  lecTop.receiveShadow = true;
  const lecTopInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.012, 0.68)), deskBlotterMat);
  lecTopInlay.position.set(0, 1.26, 0.04);
  lecTopInlay.rotation.x = 0.18;
  const lecLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.042, 0.038)), brassMat);
  lecLip.position.set(0, 1.185, 0.44);
  lecternGroup.add(lecTop, lecTopInlay, lecLip);

  // 讲坛上的霜银镇尺与车旋束腰双球水晶沙漏
  const ruler = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.02, 0.042)), silverMat);
  ruler.position.set(0.38, 1.28, 0.08);
  ruler.rotation.x = 0.18;
  const hgGroup = new THREE.Group();
  hgGroup.position.set(-0.46, 1.275, -0.08);
  const hgBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.062, 0.018, 14)), brassMat);
  hgBase.position.y = 0.009;
  const hgBulbGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.018),
    new THREE.Vector2(0.042, 0.025),
    new THREE.Vector2(0.046, 0.062),
    new THREE.Vector2(0.010, 0.105),
    new THREE.Vector2(0.046, 0.148),
    new THREE.Vector2(0.042, 0.185),
    new THREE.Vector2(0.002, 0.192),
  ], 14));
  const hgGlass = new THREE.Mesh(hgBulbGeo, glassBottleMat);
  const hgCap = hgBase.clone();
  hgCap.position.y = 0.20;
  hgGroup.add(hgBase, hgGlass, hgCap);
  for (let p = 0; p < 3; p++) {
    const a = (p / 3) * Math.PI * 2;
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.19, 6)), brassMat);
    rod.position.set(Math.cos(a) * 0.048, 0.105, Math.sin(a) * 0.048);
    hgGroup.add(rod);
  }
  lecternGroup.add(ruler, hgGroup);

  // 艾诺留下的极简批注纸条（交互④时轻扬悬浮并泛起魔纹蓝光）
  const ainoNoteMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ainoNoteTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.06,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  const noteStack = new THREE.Group();
  noteStack.position.set(-0.02, 1.286, 0.06);
  const noteUnder = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.34, 0.42)), ainoNoteMat);
  noteUnder.rotation.set(-Math.PI * 0.5 + 0.18, 0, -0.08);
  const noteTop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.34, 0.42)), ainoNoteMat);
  noteTop.position.set(0.03, 0.012, 0.01);
  noteTop.rotation.set(-Math.PI * 0.5 + 0.18, 0, 0.07);
  noteStack.add(noteUnder, noteTop);
  lecternGroup.add(noteStack);
  group.add(lecternGroup);

  // =========================================================================
  // PASS 1 & 3 出口衔接与 4 处精准建筑门廊（严格对齐 meta.connections）
  // 1. water_class (left: -13.8, 1.2)
  // 2. academy_cloister (left: -13.8, -1.4)
  // 3. ice_palace_mind (center: 0.0, -2.0)
  // 4. flowerhouse (right: 13.8, 0.4)
  // =========================================================================

  // A. 左前侧「水系教室连门」（水蓝镶边木质双扇门，x = -15.4, z = 1.2 承接 portal -13.8, 1.2）
  const waterDoorGroup = new THREE.Group();
  waterDoorGroup.position.set(-15.5, 0, 1.2);
  waterDoorGroup.rotation.y = Math.PI * 0.5;
  const waterFrameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x0284c7,
    emissiveIntensity: 0.28,
    roughness: 0.36,
    metalness: 0.25,
  }));
  const wJambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.6, 0.34)), trimStoneMat);
  wJambL.position.set(-1.05, 1.8, 0);
  const wJambR = wJambL.clone();
  wJambR.position.x = 1.05;
  const wLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.32, 0.4)), trimStoneMat);
  wLintel.position.set(0, 3.66, 0);
  const wDoorPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 3.44, 0.14)), walnutMat);
  wDoorPanel.position.set(0, 1.72, -0.04);
  const wTrimBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 3.16, 0.18)), waterFrameMat);
  wTrimBorder.position.set(0, 1.72, -0.02);
  const wInnerWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 2.98, 0.20)), walnutMat);
  wInnerWood.position.set(0, 1.72, -0.01);
  // 水波琉璃门窗嵌光
  const wGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.62,
    roughness: 0.14,
  }));
  const wGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.95, 1.15)), wGlassMat);
  wGlass.position.set(0, 2.38, 0.105);
  const wKnobL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 8)), brassMat);
  wKnobL.position.set(-0.14, 1.52, 0.14);
  const wKnobR = wKnobL.clone();
  wKnobR.position.x = 0.14;
  const waterDoorPlaque = buildIceReliefPlaque({
    textureKey: 'plaque_asra_water',
    width: 1.56,
    height: 0.78,
    title: '水魔法教室',
    subtitle: 'SCHOLA AQUAE · ST. ASRA',
    titleColor: '#fff4cf',
    subtitleColor: '#bae6fd',
  });
  waterDoorPlaque.name = 'ice_class_water_door_plaque';
  waterDoorPlaque.position.set(0, 4.30, 0.18);
  waterDoorGroup.add(wJambL, wJambR, wLintel, wDoorPanel, wTrimBorder, wInnerWood, wGlass, wKnobL, wKnobR, waterDoorPlaque);
  group.add(waterDoorGroup);

  // B. 左后侧「哥特石拱回廊门」（通往 academy_cloister，x = -15.5, z = -1.4）
  const cloisterDoorGroup = new THREE.Group();
  cloisterDoorGroup.position.set(-15.5, 0, -1.4);
  cloisterDoorGroup.rotation.y = Math.PI * 0.5;
  const cPilL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 3.7, 0.44)), trimStoneMat);
  cPilL.position.set(-1.12, 1.85, 0);
  const cPilR = cPilL.clone();
  cPilR.position.x = 1.12;
  const cArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.22, 10, 22, Math.PI)), trimStoneMat);
  cArch.position.set(0, 3.55, 0);
  const cVoidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.52,
    roughness: 0.3,
  }));
  const cVoid = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.98, 4.25)), cVoidMat);
  cVoid.position.set(0, 2.12, -0.1);
  // 门楣铁艺弧栅（底横档与中横档锚入石柱/拱腹，5 根竖杆按半圆拱腹半径 R_in = 1.12 - 0.22 = 0.90 精确延长入拱腹 5cm 零悬空）
  const cGrateBaseBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.16, 0.044, 0.048)), silverMat);
  cGrateBaseBar.position.set(0, 3.55, 0.04);
  const cGrateMidBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.032, 0.038)), silverMat);
  cGrateMidBar.position.set(0, 3.92, 0.04);
  cloisterDoorGroup.add(cGrateBaseBar, cGrateMidBar);
  for (let i = -2; i <= 2; i++) {
    const bx = i * 0.34;
    const yBot = 3.55;
    const yTop = 3.55 + Math.sqrt(Math.max(0.04, 0.90 * 0.90 - bx * bx)) + 0.05;
    const barH = yTop - yBot;
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, barH, 6)), silverMat);
    bar.position.set(bx, yBot + barH * 0.5, 0.04);
    cloisterDoorGroup.add(bar);
  }
  const cloisterIcePlaque = buildIceReliefPlaque({
    width: 1.64,
    height: 0.82,
    title: '冰魔法教室',
    subtitle: 'SCHOLA GLACIEI',
  });
  cloisterIcePlaque.name = 'ice_class_cloister_door_plaque';
  cloisterIcePlaque.position.set(0, 5.10, 0.14);
  cloisterDoorGroup.add(cPilL, cPilR, cArch, cVoid, cloisterIcePlaque);
  group.add(cloisterDoorGroup);

  // C. 西翼专用「寒冰棱镜共鸣门龛」（移离中轴 x = 0 至 x = -11.2, z = -3.25，彻底释放中央黑板与希尔维亚剪影，严密对齐传送门 x = -11.0, z = -2.1）
  const mindGateGroup = new THREE.Group();
  mindGateGroup.position.set(-11.2, 0, -3.25);
  mindGateGroup.rotation.y = 0.26;

  // 雕花雪瓷拱门基台 + 尖拱冰银镜框
  const gatePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.76, 0.16, 0.72)), trimStoneMat);
  gatePlinth.position.y = 0.08;
  mindGateGroup.add(gatePlinth);

  const archRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.18, 0.10, 12, 36, Math.PI)), trimStoneMat);
  archRing.position.set(0, 2.18, 0);
  const archBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.30, 0.036, 8, 36, Math.PI)), silverMat);
  archBrassRim.position.set(0, 2.18, 0);
  mindGateGroup.add(archRing, archBrassRim);

  [-1.18, 1.18].forEach((gx) => {
    const gBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.23, 0.34, 8)), deepSlateMat);
    gBase.position.set(gx, 0.31, 0);
    const gCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.11, 1.84, 10)), trimStoneMat);
    gCol.position.set(gx, 1.32, 0);
    const gSilver = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.018, 6, 16)), silverMat);
    gSilver.rotation.x = Math.PI * 0.5;
    gSilver.position.set(gx, 2.14, 0);
    const gCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), iceClearMat);
    gCrown.position.set(gx, 2.30, 0);
    mindGateGroup.add(gBase, gCol, gSilver, gCrown);
  });

  // 顶冠六芒星霜徽
  const gateTopStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), iceClearMat);
  gateTopStar.scale.set(0.7, 1.45, 0.7);
  gateTopStar.position.set(0, 3.62, 0);
  mindGateGroup.add(gateTopStar);

  // 极光深渊共鸣门 Shader 光幕（温润通透极光冰蓝深渊涡流）
  const auroraPortalMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0 },
      uNight: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      uniform float uNight;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float inArch = p.y > 0.0 ? length(vec2(p.x, p.y)) : abs(p.x);
        float mask = 1.0 - smoothstep(0.86, 0.99, inArch);
        float edgeRim = smoothstep(0.68, 0.94, inArch) * mask;
        float w1 = sin(p.x * 5.0 + uTime * 1.15 + sin(p.y * 4.0 - uTime * 0.7));
        float w2 = cos(p.y * 7.0 - uTime * 1.4 + p.x * 3.0);
        float aurora = 0.5 + 0.5 * sin((w1 + w2) * 1.8);
        vec3 deepBlue = vec3(0.05, 0.25, 0.62);
        vec3 cyanIce = vec3(0.45, 0.88, 1.0);
        vec3 auroraViolet = vec3(0.62, 0.55, 1.0);
        vec3 col = mix(deepBlue, cyanIce, aurora * 0.72 + edgeRim * 0.5);
        col = mix(col, auroraViolet, 0.26 * (0.5 + 0.5 * sin(uTime * 0.9 + p.y * 5.0)));
        float centerVeil = (0.14 + 0.12 * aurora + uNight * 0.08 + uBoost * 0.20);
        float alpha = clamp((centerVeil + edgeRim * (0.58 + uBoost * 0.30)) * mask, 0.0, 0.82);
        gl_FragColor = vec4(col * (0.95 + uBoost * 0.55), alpha);
      }
    `,
  }));
  const auroraVeil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.32, 3.24)), auroraPortalMat);
  auroraVeil.position.set(0, 1.78, -0.02);
  mindGateGroup.add(auroraVeil);
  group.add(mindGateGroup);

  // D. 右侧「白漆玻璃雕花花坊侧门」（通往 flowerhouse，x = 15.5, z = 0.4）
  const flowerDoorGroup = new THREE.Group();
  flowerDoorGroup.position.set(15.5, 0, 0.4);
  flowerDoorGroup.rotation.y = -Math.PI * 0.5;
  const whitePaintMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.36,
    metalness: 0.08,
  }));
  const fPilL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.8, 0.32)), whitePaintMat);
  fPilL.position.set(-1.12, 1.9, 0);
  const fPilR = fPilL.clone();
  fPilR.position.x = 1.12;
  const fArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.15, 10, 24, Math.PI)), whitePaintMat);
  fArch.position.set(0, 3.72, 0);
  const fGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcfce7,
    emissive: 0x86efac,
    emissiveIntensity: 0.55,
    roughness: 0.18,
  }));
  const fGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.04, 3.72)), fGlassMat);
  fGlass.position.set(0, 1.88, -0.04);
  // 白漆玻璃法式网格雕花框
  for (let r = 0; r < 4; r++) {
    const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.06, 0.1)), whitePaintMat);
    hBar.position.set(0, 0.65 + r * 0.9, 0.03);
    flowerDoorGroup.add(hBar);
  }
  const fMidMullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 3.75, 0.12)), whitePaintMat);
  fMidMullion.position.set(0, 1.88, 0.03);
  const flowerDoorGlow = new THREE.PointLight(0xbbf7d0, 1.1, 8.5, 1.6);
  flowerDoorGlow.position.set(0, 2.1, 0.9);
  const flowerDoorPlaque = buildIceReliefPlaque({
    textureKey: 'plaque_asra_alchemy',
    width: 1.60,
    height: 0.80,
    title: '学院花坊',
    subtitle: 'ACADEMY FLOWERHOUSE',
    titleColor: '#fff4cf',
    subtitleColor: '#d8eeff',
  });
  flowerDoorPlaque.name = 'ice_class_flower_door_plaque';
  flowerDoorPlaque.position.set(0, 5.46, 0.18);
  flowerDoorGroup.add(fPilL, fPilR, fArch, fGlass, fMidMullion, flowerDoorGlow, flowerDoorPlaque);
  group.add(flowerDoorGroup);

  // 左右半开放哥特侧廊屏风石墙（稳固承托左两门与右花坊门，防止门廊孤立浮空）
  const sideButtressL1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 1.4)), trimStoneMat);
  sideButtressL1.position.set(-15.65, 2.6, -3.35);
  const sideButtressL2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 0.42)), trimStoneMat);
  sideButtressL2.position.set(-15.65, 2.6, -0.08);
  const sideButtressL3 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 1.15)), trimStoneMat);
  sideButtressL3.position.set(-15.65, 2.6, 2.95);
  const sideCorniceL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.36, 7.6)), trimStoneMat);
  sideCorniceL.position.set(-15.65, 5.22, -0.2);

  const sideButtressR1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 2.2)), trimStoneMat);
  sideButtressR1.position.set(15.65, 2.6, -1.95);
  const sideButtressR2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 1.55)), trimStoneMat);
  sideButtressR2.position.set(15.65, 2.6, 2.45);
  const sideCorniceR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.36, 6.8)), trimStoneMat);
  sideCorniceR.position.set(15.65, 5.22, 0.1);
  group.add(
    sideButtressL1, sideButtressL2, sideButtressL3, sideCorniceL,
    sideButtressR1, sideButtressR2, sideCorniceR
  );

  // =========================================================================
  // 墙角冰晶簇（四角对称雕琢）与天花冰晶吊灯
  // =========================================================================
  const cornerCrystals = [];
  const crystalSpecs = [
    [-14.6, 0, -10.2, 1.15],
    [14.6, 0, -10.2, 1.2],
    [-14.8, 0, 2.35, 0.65],
    [14.8, 0, 2.25, 0.72],
    [-19.8, 0, -9.8, 1.35],
    [19.8, 0, -9.8, 1.35],
  ];
  crystalSpecs.forEach(([cx, cy, cz, sc]) => {
    const cl = H.createCrystalCluster(tracker, { scale: sc, color: 0x93e2ff, emissive: 0x0284c7 });
    cl.group.position.set(cx, cy, cz);
    group.add(cl.group);
    cornerCrystals.push(cl);
  });

  // 天花左右双吊灯（银白冰蓝清冷烛光）
  const chandeliers = [];
  const dropPinGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6));
  const dropEyeGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.006, 6, 12));
  [-7.2, 7.2].forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 1.28, candles: 8, withLight: true });
    ch.group.position.set(cx, 7.15, -4.4);
    // 挂上冰晶吊坠环（严格对齐主灯环半径 R = 1.28 并补银色垂针与挂环扣牢接灯环底沿，零偏离悬空）
    const ringR = 1.28;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = Math.cos(a) * ringR;
      const pz = Math.sin(a) * ringR;
      const eyelet = new THREE.Mesh(dropEyeGeo, silverMat);
      eyelet.position.set(px, -0.042, pz);
      eyelet.rotation.y = -a;
      const pin = new THREE.Mesh(dropPinGeo, silverMat);
      pin.position.set(px, -0.085, pz);
      const drop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), iceClearMat);
      drop.scale.set(0.65, 1.65, 0.65);
      drop.position.set(px, -0.28, pz);
      ch.group.add(eyelet, pin, drop);
    }
    group.add(ch.group);
    chandeliers.push(ch);
  });

  // 走廊及窗间优雅壁灯（4 盏精工锻银鹅颈雕花磨砂琉璃灯罩壁灯，彻底告别乒乓球圆灯）
  const wallLampHalos = [];
  const sconceBackShape = new THREE.Shape();
  sconceBackShape.moveTo(0, 0.30);
  sconceBackShape.quadraticCurveTo(0.11, 0.12, 0.09, 0);
  sconceBackShape.quadraticCurveTo(0.11, -0.14, 0, -0.32);
  sconceBackShape.quadraticCurveTo(-0.11, -0.14, -0.09, 0);
  sconceBackShape.quadraticCurveTo(-0.11, 0.12, 0, 0.30);
  sconceBackShape.closePath();
  const sconcePlateGeo = tracker.geo(new THREE.ExtrudeGeometry(sconceBackShape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  const sconceArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.06, 0.03),
    new THREE.Vector3(0, -0.14, 0.18),
    new THREE.Vector3(0, -0.05, 0.34),
    new THREE.Vector3(0, 0.08, 0.36),
  ]);
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceArmCurve, 16, 0.016, 8, false));
  const sconceScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22, 0.03),
    new THREE.Vector3(0, -0.22, 0.17),
    new THREE.Vector3(0, -0.11, 0.24),
  ]);
  const sconceScrollGeo = tracker.geo(new THREE.TubeGeometry(sconceScrollCurve, 12, 0.011, 6, false));
  const sconceCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.032, 0.018),
    new THREE.Vector2(0.082, 0.048),
    new THREE.Vector2(0.095, 0.068),
    new THREE.Vector2(0.072, 0.072),
  ], 14));
  const sconceShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.115, 0.085),
    new THREE.Vector2(0.122, 0.195),
    new THREE.Vector2(0.092, 0.295),
    new THREE.Vector2(0.062, 0.34),
  ], 16));
  const sconceCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.078, 0.0),
    new THREE.Vector2(0.052, 0.038),
    new THREE.Vector2(0.018, 0.075),
    new THREE.Vector2(0.002, 0.105),
  ], 12));
  const sconceRibGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 6));
  const sconceShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0xffe7b8),
    emissiveIntensity: 0.42,
    roughness: 0.26,
    metalness: 0.04,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  }));

  [-12.6, -6.4, 6.4, 12.6].forEach((lx) => {
    const sc = new THREE.Group();
    sc.position.set(lx, 4.35, -10.80);

    const backPlate = new THREE.Mesh(sconcePlateGeo, silverMat);
    const arm = new THREE.Mesh(sconceArmGeo, silverMat);
    const scroll = new THREE.Mesh(sconceScrollGeo, silverMat);
    const cup = new THREE.Mesh(sconceCupGeo, silverMat);
    cup.position.set(0, 0.06, 0.36);

    const shade = new THREE.Mesh(sconceShadeGeo, sconceShadeMat);
    shade.position.set(0, 0.125, 0.36);
    const cap = new THREE.Mesh(sconceCapGeo, silverMat);
    cap.position.set(0, 0.46, 0.36);

    // 4 根精致银质灯笼肋条包裹磨砂琉璃罩
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(sconceRibGeo, silverMat);
      rib.position.set(Math.cos(a) * 0.115, 0.295, 0.36 + Math.sin(a) * 0.115);
      sc.add(rib);
    }

    const orbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff6dc,
      emissive: 0xffdf9e,
      emissiveIntensity: 1.05,
      roughness: 0.14,
    }));
    const innerBulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 10, 10)), orbMat);
    innerBulb.scale.set(0.85, 1.35, 0.85);
    innerBulb.position.set(0, 0.26, 0.36);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: 0xffecc2,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.28, 0.36);
    halo.scale.set(0.96, 0.96, 1);

    sc.add(backPlate, arm, scroll, cup, shade, cap, innerBulb, halo);
    group.add(sc);
    wallLampHalos.push({ orbMat, haloMat });
  });

  // 室内冷清主补光（确保室内昼夜都通透分层）
  const iceKeyFill = new THREE.PointLight(0xdbeafe, 1.85, 26, 1.35);
  iceKeyFill.position.set(0, 7.6, -2.5);
  const prismPointLight = new THREE.PointLight(0x7dd3fc, 0.95, 14, 1.5);
  prismPointLight.position.set(2.05, 1.95, -3.15);
  const iceWallLight = new THREE.PointLight(0x38bdf8, 0.0, 14, 1.5);
  iceWallLight.position.set(5.4, 1.8, -2.6);
  group.add(iceKeyFill, prismPointLight, iceWallLight);

  // =========================================================================
  // PASS 4 创意亮点①：寒冰棱镜·七彩霜光折射仪（右移至 x: 2.05, z: -3.25，基座 r=0.66m 左缘 x=1.39m > 蓝地毯右缘 1.25m，100% 稳落冰白地砖！）
  // =========================================================================
  const prismRig = new THREE.Group();
  prismRig.name = 'ice_class_prism_rig';
  prismRig.position.set(2.05, 0, -3.25);

  // 车旋雪瓷大理石×深青石贵族光学基柱（y = 0 .. 1.00m）
  const pPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.66, 0.18, 12)), deepSlateMat);
  pPlinth.name = 'ice_class_prism_base';
  pPlinth.position.y = 0.09;
  const pColumnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.18),
    new THREE.Vector2(0.46, 0.18),
    new THREE.Vector2(0.38, 0.28),
    new THREE.Vector2(0.24, 0.44),
    new THREE.Vector2(0.20, 0.72),
    new THREE.Vector2(0.28, 0.88),
    new THREE.Vector2(0.36, 0.96),
    new THREE.Vector2(0.32, 1.00),
  ], 16));
  const pColumn = new THREE.Mesh(pColumnGeo, trimStoneMat);
  pColumn.castShadow = true;
  const pBrassRingBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.024, 8, 28)), brassMat);
  pBrassRingBase.rotation.x = Math.PI * 0.5;
  pBrassRingBase.position.y = 0.20;
  const pBrassCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.026, 8, 24)), brassMat);
  pBrassCollar.rotation.x = Math.PI * 0.5;
  pBrassCollar.position.y = 0.98;
  const pSpindle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.068, 0.14, 12)), brassMat);
  pSpindle.position.y = 1.05;
  prismRig.add(pPlinth, pColumn, pBrassRingBase, pBrassCollar, pSpindle);

  // 实体机械连臂黄铜星盘托叉（由中心铜轴物理分叉弧举至 y = 1.56 左右耳轴，严丝合缝零悬空环）
  const prismAstrolabeYoke = new THREE.Group();
  [-1, 1].forEach((side) => {
    const forkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.06, 0),
      new THREE.Vector3(side * 0.28, 1.09, 0),
      new THREE.Vector3(side * 0.47, 1.28, 0),
      new THREE.Vector3(side * 0.51, 1.56, 0),
    ]);
    const forkArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(forkCurve, 18, 0.022, 8, false)), brassMat);
    const trunnion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10)), brassMat);
    trunnion.rotation.z = Math.PI * 0.5;
    trunnion.position.set(side * 0.50, 1.56, 0);
    const finialKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 10, 8)), silverMat);
    finialKnob.position.set(side * 0.55, 1.56, 0);
    prismAstrolabeYoke.add(forkArm, trunnion, finialKnob);
  });

  // 外环物理铰接在左右耳轴之间（radius = 0.48 -> 顶部 y = 2.04m，远低于黑板底沿视线！）
  const outerRingGroup = new THREE.Group();
  outerRingGroup.position.y = 1.56;
  const outerTrack = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.022, 10, 40)), brassMat);
  outerRingGroup.add(outerTrack);
  // 顶底双银轴钉物理连接内银环
  [-0.42, 0.42].forEach((py) => {
    const pin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8)), silverMat);
    pin.position.y = py;
    outerRingGroup.add(pin);
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 8)), silverMat);
    bead.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0);
    outerRingGroup.add(bead);
  }

  const innerRingGroup = new THREE.Group();
  const innerTrack = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.016, 8, 36)), silverMat);
  innerTrack.rotation.y = Math.PI * 0.5;
  innerRingGroup.add(innerTrack);
  outerRingGroup.add(innerRingGroup);

  prismAstrolabeYoke.add(outerRingGroup);
  prismRig.add(prismAstrolabeYoke);

  // 中央精雕多面复合晶簇（无粗糙八面体、无白线框 EdgesGeometry：主六棱双锥晶体 + 6 支斜切伴生冰晶簇 + 切面蓝宝晶核）
  const prismCoreGroup = new THREE.Group();
  prismCoreGroup.position.y = 1.56;
  const prismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcff2ff,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.36,
    roughness: 0.04,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.88,
  }));
  const prismCoreAccentMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x8fd8ff,
    emissive: 0x2563eb,
    emissiveIntensity: 0.48,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));

  // 实体细铜底座小晶托将晶簇稳固锚接在内环底端
  const crystalMountCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.04, 0.09, 8)), brassMat);
  crystalMountCup.position.y = -0.26;
  const crystalStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.14, 8)), brassMat);
  crystalStem.position.y = -0.31;
  prismCoreGroup.add(crystalMountCup, crystalStem);

  // 主体高切面六角双锥冰晶柱
  const mainShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.11, 0.28, 6)), prismMat);
  const mainTipTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.095, 0.17, 6)), prismMat);
  mainTipTop.position.y = 0.225;
  const mainTipBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.13, 6)), prismMat);
  mainTipBot.rotation.x = Math.PI;
  mainTipBot.position.y = -0.205;
  const innerHeart = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.09, 0)), prismCoreAccentMat);
  innerHeart.scale.set(0.82, 1.45, 0.82);
  prismCoreGroup.add(mainShaft, mainTipTop, mainTipBot, innerHeart);

  // 6 支围绕主晶错落生长的伴生斜切六棱冰晶簇（形成华丽多面体雕琢轮廓）
  const satShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.048, 0.18, 6));
  const satTipGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.09, 6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const hScale = i % 2 === 0 ? 1.05 : 0.78;
    const tilt = i % 2 === 0 ? 0.32 : 0.48;
    const spire = new THREE.Group();
    spire.position.set(Math.cos(a) * 0.095, -0.10 + (i % 2) * 0.03, Math.sin(a) * 0.095);
    spire.rotation.set(Math.sin(a) * tilt, a, -Math.cos(a) * tilt);
    spire.scale.set(1.0, hScale, 1.0);
    const sShaft = new THREE.Mesh(satShaftGeo, i % 2 === 0 ? prismMat : prismCoreAccentMat);
    sShaft.position.y = 0.09;
    const sTip = new THREE.Mesh(satTipGeo, i % 2 === 0 ? prismMat : prismCoreAccentMat);
    sTip.position.y = 0.225;
    spire.add(sShaft, sTip);
    prismCoreGroup.add(spire);
  }

  const prismFlareMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismFlare = new THREE.Sprite(prismFlareMat);
  prismFlare.scale.set(1.08, 1.08, 1);
  prismCoreGroup.add(prismFlare);
  prismRig.add(prismCoreGroup);

  // 5 块地板七彩霜光折射光斑（随 5 道折射光柱在雪瓷地板上同步流转闪耀）
  const causticSpotGeo = tracker.geo(new THREE.PlaneGeometry(2.8, 2.8));
  const causticSpots = [];
  const spotColors = [0x38bdf8, 0xc084fc, 0x67e8f9, 0x5eead4, 0xf0abfc];
  for (let i = 0; i < 5; i++) {
    const sMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: spotColors[i],
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sMesh = new THREE.Mesh(causticSpotGeo, sMat);
    sMesh.rotation.x = -Math.PI * 0.5;
    sMesh.position.set((i - 2) * 3.8, 0.035, 0.6);
    group.add(sMesh);
    causticSpots.push({ mesh: sMesh, mat: sMat, baseAng: (i - 2) * 0.56 });
  }

  // 5 道冰蓝与七彩光谱折射光柱（自定义 Additive ShaderMaterial 扇阵！）
  const spectrumFanGroup = new THREE.Group();
  spectrumFanGroup.position.set(0, 1.56, 0);
  const beamConfigs = [
    { az: -1.18, elev: -0.14, len: 12.6, colA: 0x38bdf8, colB: 0x818cf8, shift: 0.0 },
    { az: -0.58, elev: 0.16, len: 11.4, colA: 0x67e8f9, colB: 0xc084fc, shift: 1.2 },
    { az: 0.0, elev: 0.42, len: 10.6, colA: 0xe0f2fe, colB: 0x60a5fa, shift: 2.4 },
    { az: 0.58, elev: 0.16, len: 11.4, colA: 0x5eead4, colB: 0x7dd3fc, shift: 3.6 },
    { az: 1.18, elev: -0.14, len: 12.6, colA: 0x93c5fd, colB: 0xf0abfc, shift: 4.8 },
  ];
  const prismBeams = [];
  beamConfigs.forEach((cfg) => {
    const bGeo = tracker.geo(new THREE.CylinderGeometry(0.08, 0.88, cfg.len, 16, 1, true));
    bGeo.translate(0, cfg.len * 0.5, 0);
    const bMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.14 },
        uColA: { value: new THREE.Color(cfg.colA) },
        uColB: { value: new THREE.Color(cfg.colB) },
        uShift: { value: cfg.shift },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewV;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uColA;
        uniform vec3 uColB;
        uniform float uShift;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewV;
        void main() {
          float fresnel = pow(abs(dot(normalize(vNormalV), normalize(vViewV))), 1.45);
          float lenFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
          // 七彩霜光色散条纹沿光柱流淌
          float band = 0.5 + 0.5 * sin(vUv.x * 18.85 + vUv.y * 8.0 - uTime * 2.4 + uShift);
          vec3 rainbow = vec3(
            0.62 + 0.38 * sin(uTime * 1.6 + vUv.y * 6.0 + uShift),
            0.84 + 0.16 * sin(uTime * 1.6 + vUv.y * 6.0 + uShift + 2.1),
            0.96 + 0.04 * sin(uTime * 1.6 + vUv.y * 6.0 + uShift + 4.2)
          );
          vec3 col = mix(mix(uColA, uColB, band), rainbow, 0.38);
          float shimmer = 0.78 + 0.22 * sin(vUv.y * 28.0 - uTime * 5.2 + uShift);
          float alpha = fresnel * lenFade * shimmer * uIntensity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const pivot = new THREE.Group();
    pivot.rotation.set(Math.PI * 0.5 - cfg.elev, cfg.az, 0);
    const beamMesh = new THREE.Mesh(bGeo, bMat);
    pivot.add(beamMesh);
    spectrumFanGroup.add(pivot);
    prismBeams.push({ pivot, mat: bMat, baseAz: cfg.az, baseElev: cfg.elev });
  });
  prismRig.add(spectrumFanGroup);
  group.add(prismRig);

  // 棱镜专属：48 片 3D 星形微雪晶粒子（激活折射仪时倾泻旋转飘落）
  const SNOW_COUNT = 48;
  const prismSnowGroup = new THREE.Group();
  const prismSnowGeo = tracker.geo(new THREE.PlaneGeometry(0.32, 0.32));
  const prismSnowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: starSnowTex,
    color: 0xe0f6ff,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const prismSnowFlakes = [];
  const snowRng = mulberry32(20261);
  for (let i = 0; i < SNOW_COUNT; i++) {
    const mesh = new THREE.Mesh(prismSnowGeo, prismSnowMat);
    const data = {
      mesh,
      x: (snowRng() - 0.5) * 24,
      y: 0.6 + snowRng() * 8.6,
      z: -8.5 + snowRng() * 10.5,
      vy: 0.45 + snowRng() * 0.65,
      swayAmp: 0.35 + snowRng() * 0.65,
      swayFreq: 0.7 + snowRng() * 1.1,
      phase: snowRng() * Math.PI * 2,
      scale: 0.55 + snowRng() * 0.95,
    };
    mesh.position.set(data.x, data.y, data.z);
    mesh.scale.setScalar(data.scale);
    prismSnowGroup.add(mesh);
    prismSnowFlakes.push(data);
  }
  group.add(prismSnowGroup);

  // =========================================================================
  // PASS 4 创意亮点②：温度感知·生根之冰微缩冰墙（齐平嵌花黄铜蓝宝霜纹罗盘阵盘 x: 5.4, z: -2.65，交互点 x: 5.4, z: -1.1）
  // =========================================================================
  const iceWallRig = new THREE.Group();
  iceWallRig.position.set(5.4, 0, -2.65);

  // 齐平嵌入式黄铜×蓝宝石霜纹罗盘地徽（h = 0.012m <= 0.014m，直径 2.52m <= 2.6m，彻底替代凸起灰石井盖）
  const medallionBezel = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.25, 1.26, 0.012, 48)),
    brassMat
  );
  medallionBezel.position.y = 0.006;
  medallionBezel.receiveShadow = true;

  const medallionFaceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: frostCompassTex,
    roughness: 0.24,
    metalness: 0.18,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const medallionFace = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.21, 48)), medallionFaceMat);
  medallionFace.rotation.x = -Math.PI * 0.5;
  medallionFace.position.y = 0.013;
  medallionFace.receiveShadow = true;

  const medallionInnerRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.75, 0.79, 48)), brassMat);
  medallionInnerRing.rotation.x = -Math.PI * 0.5;
  medallionInnerRing.position.y = 0.0136;
  iceWallRig.add(medallionBezel, medallionFace, medallionInnerRing);

  // 自定义 GLSL 地板发光霜阵（演练时由罗盘中心极速向外生根蔓延）
  const frostSigilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSpread: { value: 0.22 },
      uAlpha: { value: 0.18 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpread;
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float spreadMask = smoothstep(uSpread, uSpread - 0.16, r);
        float outerRing = smoothstep(0.045, 0.0, abs(r - uSpread * 0.92));
        float innerRing = smoothstep(0.032, 0.0, abs(r - uSpread * 0.56));
        float hex = smoothstep(0.055, 0.0, abs(cos(a * 3.0 + uTime * 0.7) * 0.25 + r - uSpread * 0.74));
        float spokes = pow(abs(cos(a * 6.0 - uTime * 0.4)), 14.0) * spreadMask;
        float pattern = clamp(outerRing * 1.15 + innerRing * 0.85 + hex * 0.7 + spokes * 0.65, 0.0, 1.0);
        vec3 col = mix(vec3(0.22, 0.74, 0.98), vec3(0.90, 0.98, 1.0), outerRing + spokes * 0.5);
        gl_FragColor = vec4(col, pattern * uAlpha);
      }
    `,
  }));
  const frostSigilMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.54, 2.54)), frostSigilMat);
  frostSigilMesh.rotation.x = -Math.PI * 0.5;
  frostSigilMesh.position.y = 0.017;
  iceWallRig.add(frostSigilMesh);

  // 9 根多棱晶莹 3D 冰晶柱（弧形排布于齐平霜纹罗盘内，每根底部含斜插地板的「生根冰棘簇」，破土锁合成护盾墙！）
  const iceWallShardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.48,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.88,
  }));
  const rootSpurGeo = tracker.geo(new THREE.ConeGeometry(0.08, 0.48, 5));
  const iceWallShards = [];
  const SHARD_COUNT = 9;
  for (let i = 0; i < SHARD_COUNT; i++) {
    const t = (i / (SHARD_COUNT - 1)) * 2 - 1; // -1 .. +1
    const arcAng = t * 1.08;
    const rad = 1.04;
    const px = Math.sin(arcAng) * rad;
    const pz = -Math.cos(arcAng) * rad + 0.58;
    const distFromCenter = Math.abs(t);
    const fullHeight = 2.52 - distFromCenter * 0.84 + (i % 2 === 0 ? 0.16 : -0.05);
    const radius = 0.20 - distFromCenter * 0.042;

    const shardGroup = new THREE.Group();
    shardGroup.position.set(px, 0.014, pz);
    shardGroup.rotation.set(0.14 - distFromCenter * 0.08, -arcAng * 0.55, -t * 0.12);

    const shaftH = fullHeight * 0.72;
    const tipH = fullHeight * 0.28;
    const shaft = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(radius * 0.82, radius * 1.08, shaftH, 6)),
      iceWallShardMat
    );
    shaft.position.y = shaftH * 0.5;
    const tip = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(radius * 0.82, tipH, 6)),
      iceWallShardMat
    );
    tip.position.y = shaftH + tipH * 0.5;

    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const ra = (rIdx / 3) * Math.PI * 2 + i * 0.5;
      const spur = new THREE.Mesh(rootSpurGeo, iceWallShardMat);
      spur.position.set(Math.cos(ra) * radius * 0.92, 0.16, Math.sin(ra) * radius * 0.92);
      spur.rotation.set(Math.sin(ra) * 0.65, 0, -Math.cos(ra) * 0.65);
      shardGroup.add(spur);
    }

    shardGroup.add(shaft, tip);
    shardGroup.scale.set(0.001, 0.001, 0.001);
    shardGroup.visible = false;
    iceWallRig.add(shardGroup);

    iceWallShards.push({
      group: shardGroup,
      delay: distFromCenter * 0.42,
      originX: px,
      originZ: pz,
      fullHeight,
    });
  }

  // 护盾墙锁合弧形冰膜（自定义 GLSL 冰裂纹折射幕，9 柱就位后瞬间合拢点亮！）
  const shieldWebMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float archCut = 1.0 - smoothstep(0.55, 0.98, abs(vUv.x - 0.5) * 1.9 + vUv.y * 0.35);
        float vein1 = abs(sin((vUv.x * 14.0 + vUv.y * 7.0) + uTime * 1.2));
        float vein2 = abs(cos((vUv.x * 9.0 - vUv.y * 12.0) - uTime * 0.9));
        float lattice = smoothstep(0.14, 0.0, vein1 * vein2);
        float rim = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        vec3 col = mix(vec3(0.28, 0.78, 1.0), vec3(0.92, 0.99, 1.0), lattice);
        float alpha = (0.28 + lattice * 0.72) * rim * archCut * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const shieldWebGeo = tracker.geo(new THREE.CylinderGeometry(1.04, 1.08, 2.02, 24, 1, true, Math.PI - 1.04, 2.08));
  const shieldWebMesh = new THREE.Mesh(shieldWebGeo, shieldWebMat);
  shieldWebMesh.position.set(0, 1.04, 0.58);
  shieldWebMesh.visible = false;
  iceWallRig.add(shieldWebMesh);

  // 冰墙消散化雪的 64 枚晶莹碎雪粒子池
  const MELT_COUNT = 64;
  const meltGeo = tracker.geo(new THREE.PlaneGeometry(0.22, 0.22));
  const meltMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: starSnowTex,
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const meltParticles = [];
  const meltRng = mulberry32(55213);
  for (let i = 0; i < MELT_COUNT; i++) {
    const m = new THREE.Mesh(meltGeo, meltMat);
    m.visible = false;
    iceWallRig.add(m);
    const parentShard = iceWallShards[i % SHARD_COUNT];
    meltParticles.push({
      mesh: m,
      baseX: parentShard.originX + (meltRng() - 0.5) * 0.5,
      baseY: 0.4 + meltRng() * parentShard.fullHeight * 0.92,
      baseZ: parentShard.originZ + (meltRng() - 0.5) * 0.5,
      vx: (meltRng() - 0.5) * 0.65,
      vy: -(0.35 + meltRng() * 0.6),
      vz: (meltRng() - 0.5) * 0.55,
      phase: meltRng() * Math.PI * 2,
      sc: 0.55 + meltRng() * 0.85,
    });
  }
  group.add(iceWallRig);

  // =========================================================================
  // PASS 2 & 3 右侧窗畔 3.4m 高精密黄铜与冰晶「测温水晶柱」（x: 10.6, z: -3.0）
  // =========================================================================
  const thermoGroup = new THREE.Group();
  thermoGroup.position.set(10.6, 0, -3.0);

  // 三阶深青石与黄铜雕花底座
  const tStep1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.66, 0.22, 8)), deepSlateMat);
  tStep1.position.y = 0.11;
  const tStep2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.28, 8)), brassMat);
  tStep2.position.y = 0.36;
  thermoGroup.add(tStep1, tStep2);

  // 背后精密刻度黄铜面板
  const scaleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: thermoScaleTex,
    roughness: 0.35,
    metalness: 0.45,
  }));
  const scaleBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 2.38, 0.08)), scaleMat);
  scaleBoard.position.set(0, 1.72, -0.22);
  thermoGroup.add(scaleBoard);

  // 高透玻璃外管与三道黄铜束环
  const glassTubeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef9ff,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.42,
  }));
  const glassTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 2.48, 16)), glassTubeMat);
  glassTube.position.y = 1.74;
  thermoGroup.add(glassTube);

  [0.62, 1.74, 2.86].forEach((ry) => {
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.028, 8, 20)), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = ry;
    thermoGroup.add(collar);
  });

  // 内部动态液柱（随交互变冷骤降并转为深邃幽蓝）
  const mercuryGeo = tracker.geo(new THREE.CylinderGeometry(0.105, 0.105, 1.0, 12));
  mercuryGeo.translate(0, 0.5, 0);
  const mercuryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.92,
    roughness: 0.12,
  }));
  const mercuryColumn = new THREE.Mesh(mercuryGeo, mercuryMat);
  mercuryColumn.position.y = 0.54;
  mercuryColumn.scale.y = 1.48; // 标准低温高度
  thermoGroup.add(mercuryColumn);

  // 顶部星环霜冠（总高 3.4m）
  const tCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.18, 12)), brassMat);
  tCap.position.y = 3.04;
  const tFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), iceClearMat);
  tFinial.scale.set(0.8, 1.55, 0.8);
  tFinial.position.y = 3.28;
  const thermoLight = new THREE.PointLight(0x38bdf8, 1.35, 9.5, 1.6);
  thermoLight.position.set(0, 2.1, 0.45);
  thermoGroup.add(tCap, tFinial, thermoLight);
  group.add(thermoGroup);

  // 地板流动冷白寒雾薄纱（自定义 GLSL，测温柱切换深霜态时优雅升腾流淌）
  const floorMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.08 },
      uColor: { value: new THREE.Color(0xdcf2ff) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.x * 16.0 + uTime * 0.55) * cos(vUv.y * 10.0 - uTime * 0.42);
        float w2 = sin((vUv.x * 9.0 - vUv.y * 12.0) + uTime * 0.72);
        float mist = smoothstep(-0.2, 0.85, (w1 + w2) * 0.5 + 0.35);
        float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
                   * smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        gl_FragColor = vec4(uColor, mist * edge * uOpacity);
      }
    `,
  }));
  const floorMistPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34, 15.5)), floorMistMat);
  floorMistPlane.rotation.x = -Math.PI * 0.5;
  floorMistPlane.position.set(0, 0.08, -3.5);
  group.add(floorMistPlane);

  // 希尔维亚坐席专属：思绪光粒（交互⑤唤醒后自坐席桌面上空螺旋升起）
  const MEMORY_SPARK_COUNT = 18;
  const memSparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: starSnowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const memSparkGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.24));
  const memSparks = [];
  for (let i = 0; i < MEMORY_SPARK_COUNT; i++) {
    const sp = new THREE.Mesh(memSparkGeo, memSparkMat);
    sp.position.set(-7.2, 1.1, -5.25);
    group.add(sp);
    memSparks.push({
      mesh: sp,
      ang: (i / MEMORY_SPARK_COUNT) * Math.PI * 2,
      rad: 0.25 + (i % 5) * 0.14,
      offset: i / MEMORY_SPARK_COUNT,
    });
  }

  // =========================================================================
  // 传送门构建（严格调用 H.buildPortalsFromMeta，精准对齐全部 4 个出口）
  // =========================================================================
  const positionOverrides = {
    water_class: { x: -13.8, z: 1.2, spawnX: -12.1, spawnZ: 1.2, color: 0x38bdf8, radius: 1.25 },
    academy_cloister: { x: -13.8, z: -1.4, spawnX: -12.1, spawnZ: -1.3, color: 0x93c5fd, radius: 1.25 },
    ice_palace_mind: { x: -11.0, z: -2.1, spawnX: -10.2, spawnZ: -0.6, color: 0x67e8f9, radius: 1.45 },
    flowerhouse: { x: 13.8, z: 0.4, spawnX: 12.1, spawnZ: 0.4, color: 0x86efac, radius: 2.1 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 0.9];

  // =========================================================================
  // 交互状态机与 5 处微交互地标（近距淡显，远离自动隐匿悬浮菱晶保持雪瓷地坪洁净）
  // =========================================================================
  const state = {
    // 创意① 寒冰棱镜折射仪
    prismBoost: 0,       // 0..1 旋转加速与七彩光柱爆发强度
    prismAngle: 0,
    prismActiveTimer: 0, // >0 期间全室星雪飘落与七彩折射全开

    // 创意② 生根之冰微缩冰墙
    iceWallActive: false,
    iceWallTime: 0,      // 0..9.0s 完整周期（蔓延 -> 生根破土锁合 -> 化雪消散）
    iceWallDuration: 9.0,
    iceWallEruptSfxPending: false,

    // 微交互③ 测温水晶柱
    deepFrostMode: false,
    frostLevel: 0,       // 平滑插值 0 (标准低温 -4°C) -> 1 (零下深霜态 -18°C)

    // 微交互④ 艾诺极简批注纸条
    noteIdx: 0,
    noteLift: 0,

    // 微交互⑤ 希尔维亚的霜花坐席
    sylviaAura: 0,
  };

  const ainoNotes = [
    '艾诺批注（一）：「温度先于形态。水无定势，冰有根基。」',
    '艾诺批注（二）：「别急着去造一座漂亮的塔。先听见地板下零点三度的回音。」',
    '艾诺批注（三）：「八个座位已经足够多了。魔力越安静，冰墙的接缝才越听话。」',
  ];

  const interMarkers = [];
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interMarkers.push({ mk, x, z });
  }

  addInteractMarker(2.05, -1.35, 0x67e8f9);
  addInteractMarker(5.4, -1.1, 0x38bdf8);
  addInteractMarker(10.2, -1.6, 0x93c5fd);
  addInteractMarker(-4.60, -2.05, 0xfde68a);
  addInteractMarker(-8.6, -1.2, 0xbae6fd);

  const interactables = [
    {
      id: 'ice_prism_refract',
      label: '寒冰棱镜·七彩霜光折射仪',
      prompt: '按 [E] 转动寒冰棱镜分光仪',
      x: 2.05,
      z: -1.35,
      radius: 1.65,
      onInteract(actCtx) {
        state.prismBoost = 1.0;
        state.prismActiveTimer = 8.5;
        actCtx.playSfx('crystal');
        actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.4, x: 2.05, y: 1.9, z: -3.1 });
        actCtx.notify('✦ 寒冰棱镜优雅旋转，五道七彩霜光折射柱划破静室，晶莹星雪随光柱缓缓飘落！', 4200);
      },
    },
    {
      id: 'rooting_ice_wall',
      label: '温度感知·生根之冰微缩冰墙',
      prompt: '按 [E] 演示「温度感知·生根之冰」',
      x: 5.4,
      z: -1.1,
      radius: 2.0,
      onInteract(actCtx) {
        state.iceWallActive = true;
        state.iceWallTime = 0.001;
        state.iceWallEruptSfxPending = true;
        actCtx.playSfx('magic');
        actCtx.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.8, x: 5.4, y: 1.9, z: -2.4 });
        actCtx.notify('❄ 霜纹法阵瞬间蔓延！九根多棱冰晶柱破土生根、锁合成弧形冰晶护盾墙！', 4200);
      },
    },
    {
      id: 'frost_thermometer',
      label: '墙畔寒冰测温水晶柱',
      prompt: '按 [E] 轻触寒冰测温水晶柱',
      x: 10.2,
      z: -1.6,
      radius: 2.0,
      onInteract(actCtx) {
        state.deepFrostMode = !state.deepFrostMode;
        actCtx.playSfx('chime');
        actCtx.triggerAtmospherePulse({
          color: state.deepFrostMode ? 0x2563eb : 0xbae6fd,
          intensity: 4.5,
          x: 10.4,
          y: 2.4,
          z: -2.8,
        });
        if (state.deepFrostMode) {
          actCtx.notify('❄ 液柱骤降至 -18°C 深霜演练态！四面窗棂冰花瞬间加厚发亮，地板腾起流动冷雾。', 4200);
        } else {
          actCtx.notify('✦ 测温水晶柱回稳至 -4°C 标准静室低温，窗霜与地雾归于清浅澄澈。', 3600);
        }
      },
    },
    {
      id: 'aino_notes',
      label: '艾诺留下的极简批注纸条',
      prompt: '按 [E] 阅读讲台边艾诺的批注纸条',
      x: -4.60,
      z: -2.05,
      radius: 1.85,
      onInteract(actCtx) {
        const msg = ainoNotes[state.noteIdx % ainoNotes.length];
        state.noteIdx++;
        state.noteLift = 1.0;
        actCtx.playSfx('paper');
        if (typeof actCtx.triggerAtmospherePulse === 'function') {
          actCtx.triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.4, x: -4.60, y: 1.55, z: -9.85 });
        }
        actCtx.notify(msg, 4600);
      },
    },
    {
      id: 'sylvia_seat_memory',
      label: '希尔维亚的霜花坐席',
      prompt: '按 [E] 触碰窗边留有银蓝书签的坐席',
      x: -8.6,
      z: -1.2,
      radius: 1.5,
      onInteract(actCtx) {
        state.sylviaAura = 1.0;
        actCtx.playSfx('chime');
        actCtx.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 3.6, x: -7.2, y: 1.8, z: -5.25 });
        actCtx.notify('✧ 冰蓝缎带书签轻轻摇曳，思绪化作银蓝星粒自静室第一席缓缓升起。', 4000);
      },
    },
  ];

  // NPC 彩蛋：艾诺导师（北移至黑板前方左侧讲学区，立于讲台左侧面向 8 位学生授课）
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺',
      x: -6.00,
      z: -9.70,
      facing: 1,
      height: 2.42,
      greeting: '八个座位已经足够多了。把注意力放回空气里最细微的那一度温差上。',
    },
  ];

  // =========================================================================
  // 预分配临时颜色对象（避免 update 每帧分配 GC）
  // =========================================================================
  const tmpColorA = new THREE.Color();
  const colShallowIce = new THREE.Color(0x38bdf8);
  const colDeepFrost = new THREE.Color(0x1d4ed8);
  const colDawnLight = new THREE.Color(0xe6f4ff);
  const colDuskLight = new THREE.Color(0xffd6b0);
  const colNightLight = new THREE.Color(0x8ec5ff);

  // =========================================================================
  // 实时帧更新：昼夜三态、天气联动、两大创意动画与全员 helper 更新
  // =========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const sunF = env.sunFactor ?? 0.8;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fogF = env.fogDensity ?? 0;
    const windF = env.windStrength ?? 0.25;
    const flashF = env.lightningFlash ?? 0;

    // 1. 更新传送门与微交互地面光阵标记（近距优雅淡显，远离自动隐匿悬浮菱晶）
    const pX = typeof env.playerX === 'number' ? env.playerX : 0;
    const pZ = typeof env.playerZ === 'number' ? env.playerZ : 0.9;
    function applyProximityFade(mk, mx, mz, isPortal) {
      mk.update(elapsed);
      const dist = Math.hypot(pX - mx, pZ - mz);
      const nearD = isPortal ? 2.2 : 1.45;
      const fadeSpan = isPortal ? 2.2 : 1.05;
      const prox = THREE.MathUtils.clamp(1.0 - (dist - nearD) / fadeSpan, 0.0, 1.0);
      const ringMesh = mk.group && mk.group.children && mk.group.children[0];
      const gemMesh = mk.group && mk.group.children && mk.group.children[1];
      if (ringMesh && ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value *= (isPortal ? (0.18 + 0.82 * prox) : (0.10 + 0.90 * prox));
      }
      if (gemMesh) {
        gemMesh.visible = prox > 0.04;
        if (gemMesh.material) gemMesh.material.opacity *= prox;
      }
    }
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      const pos = m && m.group ? m.group.position : null;
      applyProximityFade(m, pos ? pos.x : 0, pos ? pos.z : 0, true);
    }
    for (let i = 0; i < interMarkers.length; i++) {
      const item = interMarkers[i];
      applyProximityFade(item.mk, item.x, item.z, false);
    }
    for (const fn of updaters) fn(safeDt, elapsed, env);

    // 2. 天花双吊灯与壁灯随昼夜平滑响应
    const lampLevel = 0.65 + duskF * 0.45 + nightF * 0.72;
    for (const ch of chandeliers) {
      ch.setBoost(lampLevel);
      ch.update(elapsed);
    }
    for (let i = 0; i < wallLampHalos.length; i++) {
      const fl = 0.95 + 0.05 * Math.sin(elapsed * 5.2 + i * 1.4);
      wallLampHalos[i].orbMat.emissiveIntensity = Math.min(1.40, (0.85 + nightF * 0.45 + duskF * 0.25) * fl);
      wallLampHalos[i].haloMat.opacity = Math.min(0.42, (0.18 + nightF * 0.16 + duskF * 0.08) * fl);
    }

    // 室内冷清主补光随昼夜冷暖微调
    tmpColorA.copy(colDawnLight);
    if (duskF > 0.05) tmpColorA.lerp(colDuskLight, duskF * 0.55);
    if (nightF > 0.05) tmpColorA.lerp(colNightLight, nightF * 0.78);
    iceKeyFill.color.copy(tmpColorA);
    iceKeyFill.intensity = 1.45 + sunF * 0.58 + duskF * 0.35 + nightF * 0.25 + flashF * 1.2;

    // GPT 纹章挂旗随微风舒缓摆动
    const bannerWind = 0.40 + windF * 0.95;
    for (const b of banners) {
      if (b.banner && typeof b.banner.sway === 'function') {
        b.banner.sway(elapsed + b.phase, bannerWind);
      }
    }

    // 3. 微交互③：测温水晶柱液柱下降、窗棂冰花加厚、地板寒雾薄纱
    const targetFrost = state.deepFrostMode ? 1.0 : 0.0;
    state.frostLevel += (targetFrost - state.frostLevel) * Math.min(1, safeDt * 3.4);

    // 液柱高度（标准 -4°C 时 1.48m，深霜 -18°C 时骤降至 0.64m）与发光色彩联动
    const liqScale = 1.48 - state.frostLevel * 0.84 + Math.sin(elapsed * 2.2) * 0.015;
    mercuryColumn.scale.y = Math.max(0.25, liqScale);
    mercuryMat.color.copy(colShallowIce).lerp(colDeepFrost, state.frostLevel);
    mercuryMat.emissive.copy(mercuryMat.color);
    mercuryMat.emissiveIntensity = Math.min(1.45, 0.85 + state.frostLevel * 0.42 + nightF * 0.16);
    thermoLight.color.copy(mercuryMat.color);
    thermoLight.intensity = 1.0 + state.frostLevel * 1.3 + nightF * 0.35;
    tFinial.rotation.y = elapsed * (0.65 + state.frostLevel * 1.2);

    // 窗棂六角蕨类冰花随深霜态、雾气与昼夜联动可见度（发光严格 <= 0.25 绝不泛白过曝）
    const windowFrostOp = Math.min(0.62, 0.26 + state.frostLevel * 0.30 + fogF * 0.08 + nightF * 0.06);
    const windowFrostEm = Math.min(0.25, 0.10 + state.frostLevel * 0.11 + sunF * 0.02 + nightF * 0.03 + flashF * 0.06);
    for (const fm of frostWindowMats) {
      fm.opacity = windowFrostOp;
      fm.emissiveIntensity = windowFrostEm;
    }

    // 墙角冰晶簇呼吸发光
    for (let i = 0; i < cornerCrystals.length; i++) {
      cornerCrystals[i].mat.emissiveIntensity =
        0.34 + state.frostLevel * 0.45 + nightF * 0.26 + Math.sin(elapsed * 2.0 + i) * 0.06;
    }

    // 地板流动冷白寒雾薄纱
    floorMistMat.uniforms.uTime.value = elapsed * (0.9 + state.frostLevel * 0.7);
    const wallMistBoost = state.iceWallActive ? 0.12 : 0.0;
    floorMistMat.uniforms.uOpacity.value = 0.05 + state.frostLevel * 0.32 + fogF * 0.12 + wallMistBoost;

    // 4. 创意亮点①：寒冰棱镜·七彩霜光折射仪 + 5 道光谱光柱 + 48 片星形微雪
    if (state.prismActiveTimer > 0) {
      state.prismActiveTimer = Math.max(0, state.prismActiveTimer - safeDt);
      const targetBoost = state.prismActiveTimer > 1.2 ? 1.0 : state.prismActiveTimer / 1.2;
      state.prismBoost += (targetBoost - state.prismBoost) * Math.min(1, safeDt * 4.5);
    } else {
      state.prismBoost = Math.max(0, state.prismBoost - safeDt * 0.65);
    }

    const spinSpeed = 0.42 + state.prismBoost * 3.1;
    state.prismAngle += spinSpeed * safeDt;
    prismCoreGroup.rotation.y = state.prismAngle;
    prismCoreGroup.position.y = 1.56 + Math.sin(elapsed * 2.0) * (0.015 + state.prismBoost * 0.02);
    // 物理铰接转轴联动：托叉随底座铜轴自转，外环绕左右耳轴俯仰，内环绕顶底轴钉自旋
    prismAstrolabeYoke.rotation.y = state.prismAngle * 0.28;
    outerRingGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.22 + state.prismBoost * 0.32;
    innerRingGroup.rotation.y = -state.prismAngle * 0.72;

    prismMat.emissiveIntensity = Math.min(1.45, 0.34 + state.prismBoost * 0.92 + nightF * 0.18);
    prismFlareMat.opacity = Math.min(0.68, 0.16 + state.prismBoost * 0.48 + nightF * 0.08);
    const flareSc = 1.04 + state.prismBoost * 1.15 + Math.sin(elapsed * 4.2) * 0.08;
    prismFlare.scale.set(flareSc, flareSc, 1);
    prismPointLight.intensity = 0.85 + state.prismBoost * 3.2 + nightF * 0.35;
    auroraPortalMat.uniforms.uTime.value = elapsed;
    auroraPortalMat.uniforms.uBoost.value = state.prismBoost;
    auroraPortalMat.uniforms.uNight.value = nightF;
    gateTopStar.rotation.y = -elapsed * 0.9;

    // 顶心水晶星盘双环旋转 + 壁龛珍藏缓慢旋转
    zenithOuterRing.rotation.y = elapsed * (0.24 + state.prismBoost * 0.95);
    zenithInnerRing.rotation.y = -elapsed * (0.42 + state.prismBoost * 1.35);
    zenithInnerRing.rotation.x = Math.sin(elapsed * 0.55) * 0.22;
    zenithCore.rotation.y = -elapsed * (0.65 + state.prismBoost * 1.6);
    zenithCoreMat.emissiveIntensity = Math.min(1.45, 0.38 + state.prismBoost * 0.65 + state.frostLevel * 0.24 + nightF * 0.16);
    zenithHaloMat.opacity = Math.min(0.55, 0.20 + state.prismBoost * 0.30 + state.frostLevel * 0.12);
    for (let i = 0; i < nicheRelicOrbs.length; i++) {
      nicheRelicOrbs[i].rotation.y = elapsed * 0.52 + i * 1.1;
    }

    // 5 道七彩霜光光柱展开与优雅扫掠 + 地板 5 块同步流转七彩霜光光斑
    const fanSweep = Math.sin(state.prismAngle * 0.45) * (0.12 + state.prismBoost * 0.48);
    spectrumFanGroup.rotation.y = fanSweep;
    const beamOp = 0.06 + sunF * 0.04 + state.prismBoost * 0.52;
    for (let i = 0; i < prismBeams.length; i++) {
      const b = prismBeams[i];
      b.mat.uniforms.uTime.value = elapsed;
      b.mat.uniforms.uIntensity.value = beamOp;
      const curAz = b.baseAz + Math.sin(elapsed * 1.1 + i * 0.8) * (0.05 + state.prismBoost * 0.14);
      b.pivot.rotation.y = curAz;

      const sp = causticSpots[i];
      const spotAng = sp.baseAng + fanSweep * 0.85 + Math.sin(elapsed * 1.1 + i * 0.8) * 0.12;
      const spotDist = 4.6 + (i % 2) * 1.9;
      sp.mesh.position.set(2.05 + Math.sin(spotAng) * spotDist * 1.25, 0.035, -2.2 + Math.cos(spotAng) * spotDist * 0.62);
      sp.mat.opacity = 0.05 + sunF * 0.04 + state.prismBoost * 0.46;
      const spSc = 0.82 + state.prismBoost * 0.52 + Math.sin(elapsed * 2.5 + i) * 0.08;
      sp.mesh.scale.setScalar(spSc);
    }

    // 48 片 3D 星形雪晶在棱镜折射下缓缓飘落自转
    const snowActiveAlpha = 0.16 + state.prismBoost * 0.74 + state.frostLevel * 0.16;
    prismSnowMat.opacity = Math.min(0.95, snowActiveAlpha);
    const fallMult = 0.55 + state.prismBoost * 1.35;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const f = prismSnowFlakes[i];
      f.y -= f.vy * fallMult * safeDt;
      if (f.y < 0.22) {
        f.y = 8.4 + (i % 7) * 0.32;
        f.x = ((i * 7.31) % 24) - 12;
      }
      f.mesh.position.set(
        f.x + Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp,
        f.y,
        f.z + Math.cos(elapsed * f.swayFreq * 0.7 + f.phase) * 0.25
      );
      f.mesh.rotation.set(
        elapsed * 0.9 + f.phase,
        elapsed * 1.4 + f.phase,
        elapsed * 1.1
      );
      const pulseSc = f.scale * (0.78 + state.prismBoost * 0.45);
      f.mesh.scale.setScalar(pulseSc);
    }

    // 5. 创意亮点②：温度感知·生根之冰微缩冰墙四阶段状态机
    frostSigilMat.uniforms.uTime.value = elapsed;
    shieldWebMat.uniforms.uTime.value = elapsed;
    if (state.iceWallActive) {
      state.iceWallTime += safeDt;
      const t = state.iceWallTime;

      // 帧同步破土清脆冰晶音效（零 setTimeout 泄漏）
      if (state.iceWallEruptSfxPending && t >= 0.36) {
        state.iceWallEruptSfxPending = false;
        if (typeof ctx.playSfx === 'function') ctx.playSfx('crystal');
      }

      if (t < 0.75) {
        // 阶段 1：发光霜阵从地板中心极速蔓延
        const p = Math.min(1, t / 0.65);
        frostSigilMat.uniforms.uSpread.value = 0.2 + p * 0.80;
        frostSigilMat.uniforms.uAlpha.value = 0.25 + p * 0.75;
        iceWallLight.intensity = p * 3.4;
      } else if (t < 6.2) {
        // 阶段 2：护盾墙维持呼吸脉动
        frostSigilMat.uniforms.uSpread.value = 1.0;
        frostSigilMat.uniforms.uAlpha.value = 0.82 + 0.14 * Math.sin(elapsed * 5.0);
        iceWallLight.intensity = 3.2 + 0.55 * Math.sin(elapsed * 4.2);
      } else if (t < state.iceWallDuration) {
        // 阶段 3：化雪消散
        const mp = Math.min(1, (t - 6.2) / (state.iceWallDuration - 6.2));
        frostSigilMat.uniforms.uSpread.value = 1.0 - mp * 0.78;
        frostSigilMat.uniforms.uAlpha.value = Math.max(0.22, (1.0 - mp) * 0.9);
        iceWallLight.intensity = (1.0 - mp) * 3.0;
      } else {
        state.iceWallActive = false;
        state.iceWallTime = 0;
        state.iceWallEruptSfxPending = false;
        iceWallLight.intensity = 0;
      }

      // 弧形护盾冰裂纹锁合幕（在冰柱齐升后瞬间锁合闪亮，化雪前消退）
      if (t >= 0.72 && t < 6.45) {
        shieldWebMesh.visible = true;
        const lockIn = Math.min(1, (t - 0.72) / 0.45);
        const lockOut = t > 5.85 ? Math.max(0, 1 - (t - 5.85) / 0.6) : 1.0;
        shieldWebMat.uniforms.uOpacity.value = lockIn * lockOut * (0.58 + 0.14 * Math.sin(elapsed * 4.6));
      } else {
        shieldWebMesh.visible = false;
        shieldWebMat.uniforms.uOpacity.value = 0;
      }

      // 9 根多棱 3D 冰晶柱破土生根、锁合维持与融雪收缩
      for (let i = 0; i < SHARD_COUNT; i++) {
        const sh = iceWallShards[i];
        const riseT = (t - (0.36 + sh.delay)) / 0.48;
        if (t < 6.2) {
          if (riseT <= 0) {
            sh.group.visible = false;
          } else {
            sh.group.visible = true;
            const u = Math.min(1, riseT);
            // EaseOutBack 破土锁合弹性过冲曲线
            const c1 = 1.70158;
            const c3 = c1 + 1;
            const ease = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
            const yScale = Math.max(0.01, ease);
            const xzScale = Math.min(1.0, 0.35 + u * 0.65);
            sh.group.scale.set(xzScale, yScale, xzScale);
          }
        } else {
          const meltStart = 6.2 + (0.42 - sh.delay) * 0.75; // 外缘先化，中央后融
          const mu = Math.min(1, Math.max(0, (t - meltStart) / 1.65));
          if (mu >= 1) {
            sh.group.visible = false;
          } else {
            sh.group.visible = true;
            const rem = 1.0 - mu;
            sh.group.scale.set(rem, Math.pow(rem, 1.35), rem);
          }
        }
      }

      // 化雪碎雪粒子迸发并缓缓沉降消散
      if (t >= 6.1 && t < state.iceWallDuration) {
        const mt = t - 6.1;
        const fade = Math.sin(Math.min(1, mt / 2.7) * Math.PI);
        meltMat.opacity = Math.max(0, fade * 0.92);
        for (let i = 0; i < MELT_COUNT; i++) {
          const mp = meltParticles[i];
          mp.mesh.visible = true;
          const py = Math.max(0.06, mp.baseY + mp.vy * mt * 0.95);
          mp.mesh.position.set(
            mp.baseX + mp.vx * mt + Math.sin(elapsed * 3.0 + mp.phase) * 0.16,
            py,
            mp.baseZ + mp.vz * mt + Math.cos(elapsed * 2.6 + mp.phase) * 0.14
          );
          mp.mesh.rotation.set(elapsed * 2.2 + mp.phase, elapsed * 1.8, mp.phase);
          mp.mesh.scale.setScalar(mp.sc * (0.45 + 0.55 * fade));
        }
      } else {
        meltMat.opacity = 0;
        for (let i = 0; i < MELT_COUNT; i++) meltParticles[i].mesh.visible = false;
      }
    } else {
      // 待机态：阵盘保留极淡静谧霜纹呼吸
      frostSigilMat.uniforms.uSpread.value = 0.24 + Math.sin(elapsed * 1.3) * 0.03;
      frostSigilMat.uniforms.uAlpha.value = 0.18 + state.frostLevel * 0.14;
      iceWallLight.intensity = 0;
      meltMat.opacity = 0;
      shieldWebMesh.visible = false;
      shieldWebMat.uniforms.uOpacity.value = 0;
      for (let i = 0; i < SHARD_COUNT; i++) iceWallShards[i].group.visible = false;
      for (let i = 0; i < MELT_COUNT; i++) meltParticles[i].mesh.visible = false;
    }

    // 6. 微交互④：艾诺批注纸条轻扬与冰蓝魔纹闪光
    if (state.noteLift > 0.001) {
      state.noteLift = Math.max(0, state.noteLift - safeDt * 0.52);
      const liftCurve = Math.sin(state.noteLift * Math.PI);
      noteTop.position.y = 0.012 + liftCurve * 0.26;
      noteTop.rotation.x = -Math.PI * 0.5 + 0.18 - liftCurve * 0.36;
      ainoNoteMat.emissiveIntensity = Math.min(1.40, 0.08 + liftCurve * 1.22);
    } else {
      noteTop.position.y = 0.012;
      noteTop.rotation.x = -Math.PI * 0.5 + 0.18;
      ainoNoteMat.emissiveIntensity = 0.06;
    }

    // 7. 微交互⑤：希尔维亚的冰蓝缎带书签轻晃与思绪光粒
    if (sylviaRibbonMesh) {
      sylviaRibbonMesh.rotation.x = -0.14 + Math.sin(elapsed * 2.1) * (0.05 + state.sylviaAura * 0.16);
      sylviaRibbonMesh.rotation.z = Math.cos(elapsed * 1.6) * (0.04 + state.sylviaAura * 0.12);
    }
    if (state.sylviaAura > 0.001) {
      state.sylviaAura = Math.max(0, state.sylviaAura - safeDt * 0.28);
      const aFade = Math.sin(state.sylviaAura * Math.PI);
      memSparkMat.opacity = aFade * 0.88;
      if (sylviaSeatLight) sylviaSeatLight.intensity = 0.35 + aFade * 2.1;
      for (let i = 0; i < MEMORY_SPARK_COUNT; i++) {
        const sp = memSparks[i];
        const rise = ((1.0 - state.sylviaAura) * 2.2 + sp.offset) % 1.0;
        const ang = sp.ang + elapsed * 1.6;
        sp.mesh.visible = true;
        sp.mesh.position.set(
          -7.2 + Math.cos(ang) * sp.rad,
          0.95 + rise * 2.15,
          -5.25 + Math.sin(ang) * sp.rad
        );
        sp.mesh.rotation.z = elapsed * 2.0 + i;
      }
    } else {
      memSparkMat.opacity = 0;
      if (sylviaSeatLight) sylviaSeatLight.intensity = 0.35;
      for (let i = 0; i < MEMORY_SPARK_COUNT; i++) memSparks[i].mesh.visible = false;
    }
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}
