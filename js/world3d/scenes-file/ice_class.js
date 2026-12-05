(function(global){
'use strict';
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

const SCENE_META = {
  id: 'ice_class',
  walkBounds: { minX: -15, maxX: 15, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.2, fov: 36, lookY: 2.15, minX: -9.5, maxX: 9.5 },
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
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const updaters = [];

  function registerCanvasTex(canvas, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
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
    tex.anisotropy = 4;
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
    const g = c.getContext('2d');
    const rc = makeCanvas(sz, sz);
    const rg = rc.getContext('2d');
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
    const g = c.getContext('2d');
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
    const g = c.getContext('2d');
    const rng = mulberry32(93177);
    g.clearRect(0, 0, w, h);

    // 底部与四角霜雾渐变
    const botGrad = g.createLinearGradient(0, h, 0, h * 0.52);
    botGrad.addColorStop(0, 'rgba(232, 248, 255, 0.92)');
    botGrad.addColorStop(0.35, 'rgba(196, 236, 255, 0.56)');
    botGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    g.fillStyle = botGrad;
    g.fillRect(0, h * 0.5, w, h * 0.5);

    const edgeGradL = g.createLinearGradient(0, 0, w * 0.36, 0);
    edgeGradL.addColorStop(0, 'rgba(224, 245, 255, 0.72)');
    edgeGradL.addColorStop(1, 'rgba(224, 245, 255, 0)');
    g.fillStyle = edgeGradL;
    g.fillRect(0, 0, w * 0.36, h);

    const edgeGradR = g.createLinearGradient(w, 0, w * 0.64, 0);
    edgeGradR.addColorStop(0, 'rgba(224, 245, 255, 0.72)');
    edgeGradR.addColorStop(1, 'rgba(224, 245, 255, 0)');
    g.fillStyle = edgeGradR;
    g.fillRect(w * 0.64, 0, w * 0.36, h);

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

  // 4. 后墙「温度感知·生根之冰」魔导板书黑板纹理
  function buildChalkboardTex() {
    const w = 1024;
    const h = 512;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');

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

    g.fillStyle = '#e0f2fe';
    g.font = 'bold 34px "Microsoft YaHei", serif';
    g.fillText('温度感知 · 生根之冰', 475, 88);
    g.fillStyle = 'rgba(186, 230, 253, 0.9)';
    g.font = '24px "Microsoft YaHei", serif';
    g.fillText('温度先于形态  ·  0.0°C 晶核锚定', 495, 132);
    g.fillStyle = 'rgba(147, 197, 253, 0.85)';
    g.font = '20px Georgia, serif';
    g.fillText('ΔT = -0.3°C  →  Root Lattice Lock', 525, 418);
    g.fillText('VIII SEATS · SAINT ASRA FROST STUDY', 525, 456);

    // 外缘木框内边
    g.strokeStyle = 'rgba(203, 213, 225, 0.25)';
    g.lineWidth = 6;
    g.strokeRect(10, 10, w - 20, h - 20);

    return registerCanvasTex(c, { repeat: false, srgb: true });
  }

  // 5. 测温水晶柱精密黄铜刻度面板纹理
  function buildThermometerScaleTex() {
    const w = 192;
    const h = 512;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');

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
    const g = c.getContext('2d');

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

  // 7. 圣阿斯拉冰系纹章挂旗纹理
  function buildFrostBannerTex() {
    const w = 256;
    const h = 512;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');

    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1e3a68');
    grad.addColorStop(0.55, '#1d4f8a');
    grad.addColorStop(1, '#152d54');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    g.strokeStyle = '#bae6fd';
    g.lineWidth = 8;
    g.strokeRect(14, 14, w - 28, h - 42);
    g.strokeStyle = '#e2c275';
    g.lineWidth = 3;
    g.strokeRect(24, 24, w - 48, h - 62);

    // 中央八芒霜星徽章
    const cx = w * 0.5;
    const cy = h * 0.44;
    g.strokeStyle = '#e0f2fe';
    g.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 74 : 46;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.stroke();
    }
    g.fillStyle = '#7dd3fc';
    g.beginPath();
    g.arc(cx, cy, 16, 0, Math.PI * 2);
    g.fill();

    return registerCanvasTex(c, { repeat: false, srgb: true });
  }

  // 8. 澄澈星形冰晶微雪纹理（用于棱镜折射微雪 & 冰墙化雪粒子）
  function buildStarSnowTex() {
    const sz = 128;
    const c = makeCanvas(sz, sz);
    const g = c.getContext('2d');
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

  // 9. 八席专属冰蓝晶石铭台程序化铭牌纹理（罗马席号 I ~ VIII，第 I 席镌刻希尔维亚霜星徽）
  const ROMAN_SEATS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  function buildSeatPlaqueTex(seatIdx) {
    const w = 256;
    const h = 128;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f2c59');
    bg.addColorStop(0.5, '#174886');
    bg.addColorStop(1, '#0b2248');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 冰晶折光斜纹
    g.fillStyle = 'rgba(186, 230, 253, 0.14)';
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(108, 0); g.lineTo(42, h); g.lineTo(0, h);
    g.closePath();
    g.fill();

    // 双层冰银与淡金镶框
    g.strokeStyle = seatIdx === 0 ? '#f3d078' : '#93c5fd';
    g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.strokeStyle = '#e0f2fe';
    g.lineWidth = 2;
    g.strokeRect(16, 16, w - 32, h - 32);

    // 两侧菱形霜花小标
    [36, w - 36].forEach((cx) => {
      g.fillStyle = '#bae6fd';
      g.beginPath();
      g.moveTo(cx, 54); g.lineTo(cx + 8, 64); g.lineTo(cx, 74); g.lineTo(cx - 8, 64);
      g.closePath();
      g.fill();
    });

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#f0f9ff';
    g.font = 'bold 42px Georgia, serif';
    g.fillText(ROMAN_SEATS[seatIdx] || 'I', w * 0.5, seatIdx === 0 ? 52 : 58);

    g.fillStyle = seatIdx === 0 ? '#fde68a' : '#bae6fd';
    g.font = 'bold 16px Georgia, serif';
    g.fillText(seatIdx === 0 ? '✦ SYLVIA · SEAT I ✦' : `FROST STUDY · NO.${seatIdx + 1}`, w * 0.5, 96);

    return registerCanvasTex(c, { repeat: false, srgb: true });
  }

  const floorTexSet = buildSnowPorcelainFloorTex();
  const wallPorcelainTex = buildPorcelainWallTex();
  const frostWindowTex = buildWindowFrostTex();
  const chalkboardTex = buildChalkboardTex();
  const thermoScaleTex = buildThermometerScaleTex();
  const ainoNoteTex = buildAinoNoteTex();
  const bannerTex = buildFrostBannerTex();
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

  // 立体冰蓝釉瓷护墙镶板与壁龛深腔材质
  const icePanelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...safePbrProps('marble', 1.6, 1.6, { bumpScale: 0.018 }),
    color: 0x7cb8e8,
    emissive: 0x0c4a8a,
    emissiveIntensity: 0.16,
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.68,
    clearcoatRoughness: 0.2,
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

  // 中央迎宾与中轴冰蓝织纹长毯（衬托步行带与讲台轴线）
  const runnerTex = cloneRepeatTex(worldTex.royalCarpet('#1c4273', '#bae6fd'), 1, 4);
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: runnerTex,
    roughness: 0.82,
    metalness: 0.05,
  }));
  const aisleCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.5, 11.4)), runnerMat);
  aisleCarpet.rotation.x = -Math.PI * 0.5;
  aisleCarpet.position.set(0, 0.012, -5.0);
  aisleCarpet.receiveShadow = true;
  group.add(aisleCarpet);

  const walkStripTex = cloneRepeatTex(worldTex.royalCarpet('#20487a', '#93c5fd'), 5, 1);
  const walkStripMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: walkStripTex,
    roughness: 0.84,
    metalness: 0.04,
  }));
  const walkStrip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(26.5, 1.85)), walkStripMat);
  walkStrip.rotation.x = -Math.PI * 0.5;
  walkStrip.position.set(0, 0.01, 0.35);
  walkStrip.receiveShadow = true;
  group.add(walkStrip);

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

  // 6 组对称哥特簇柱（主石柱 + 4 束附壁细柱 + 车旋石础 + 霜银束环 + 雕花柱头）+ 横向哥特拱肋
  const ribXs = [-18.5, -12.6, -6.4, 6.4, 12.6, 18.5];
  const pillarGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.33, 7.25, 12));
  const colonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.11, 7.15, 8));
  const pierPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.56, 0.22),
    new THREE.Vector2(0.46, 0.38),
    new THREE.Vector2(0.36, 0.54),
  ], 8));
  const pierCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.42, 0.16),
    new THREE.Vector2(0.56, 0.38),
    new THREE.Vector2(0.50, 0.48),
  ], 8));
  const shaftRingGeo = tracker.geo(new THREE.TorusGeometry(0.36, 0.036, 8, 18));
  const capAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.16, 0.96));
  const ribArchGeo = tracker.geo(new THREE.TorusGeometry(9.52, 0.16, 10, 32, Math.PI));

  function buildClusteredGothicPier(px, pz, rotY = 0) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.rotation.y = rotY;
    const mainShaft = new THREE.Mesh(pillarGeo, trimStoneMat);
    mainShaft.position.y = 4.05;
    mainShaft.castShadow = true;
    const plinth = new THREE.Mesh(pierPlinthGeo, deepSlateMat);
    plinth.rotation.y = Math.PI / 8;
    const cap = new THREE.Mesh(pierCapGeo, trimStoneMat);
    cap.position.y = 7.42;
    cap.rotation.y = Math.PI / 8;
    const abacus = new THREE.Mesh(capAbacusGeo, trimStoneMat);
    abacus.position.y = 7.94;
    pg.add(mainShaft, plinth, cap, abacus);

    // 四束附壁哥特细柱（Clustered Colonnettes）
    [[0.29, 0.14], [-0.29, 0.14], [0, 0.32], [0, -0.26]].forEach(([ox, oz]) => {
      const sub = new THREE.Mesh(colonnetteGeo, trimStoneMat);
      sub.position.set(ox, 4.0, oz);
      pg.add(sub);
    });
    // 腰线与柱头冰银束柱环
    [2.35, 5.15, 7.36].forEach((ry) => {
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

  // === 八角静室穹顶核心：8 道立体哥特石肋拱汇交顶心水晶星盘 ===
  const octVaultCenterZ = -5.2;
  const octRx = 11.1;
  const octRz = 6.05; // z ∈ [-11.25, +0.85]，严密落于后墙与上空之间零穿模
  const octSpringY = 6.82;
  const octApexY = 10.52;
  const octGroup = new THREE.Group();
  octGroup.position.set(0, 0, octVaultCenterZ);

  const octFootCorbelGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.14, 0.54, 8));
  const octBossStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 0));
  const octCornerPts = [];
  const octMidPts = [];

  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * (Math.PI / 4);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const p0 = new THREE.Vector3(ca * octRx, octSpringY, sa * octRz);
    const p1 = new THREE.Vector3(ca * octRx * 0.72, 8.78, sa * octRz * 0.72);
    const p2 = new THREE.Vector3(ca * octRx * 0.36, 10.12, sa * octRz * 0.36);
    const p3 = new THREE.Vector3(ca * 0.86, octApexY, sa * 0.86);
    octCornerPts.push(p0);
    octMidPts.push(p2);

    // 主立体哥特石肋 + 下缘冰银细筋双层结构
    const ribCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const stoneRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 22, 0.155, 8, false)), trimStoneMat);
    octGroup.add(stoneRib);

    const silverCurve = new THREE.CatmullRomCurve3([
      p0.clone().add(new THREE.Vector3(0, -0.14, 0)),
      p1.clone().add(new THREE.Vector3(0, -0.14, 0)),
      p2.clone().add(new THREE.Vector3(0, -0.13, 0)),
      p3.clone().add(new THREE.Vector3(0, -0.12, 0)),
    ]);
    const silverRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(silverCurve, 20, 0.048, 6, false)), silverMat);
    octGroup.add(silverRib);

    // 拱脚雪瓷雕花托架与沿肋雕花石花结
    const corb = new THREE.Mesh(octFootCorbelGeo, trimStoneMat);
    corb.position.set(p0.x, p0.y - 0.18, p0.z);
    octGroup.add(corb);

    [0.34, 0.68].forEach((t) => {
      const bp = ribCurve.getPointAt(t);
      const stud = new THREE.Mesh(octBossStudGeo, silverMat);
      stud.position.set(bp.x, bp.y - 0.12, bp.z);
      octGroup.add(stud);
    });
  }

  // 八角穹顶外圈拱檐环梁 + 中层八角星形连心枝肋（Lierne Ribs）
  for (let k = 0; k < 8; k++) {
    const a0 = octCornerPts[k];
    const a1 = octCornerPts[(k + 1) % 8];
    const midEdge = a0.clone().lerp(a1, 0.5);
    midEdge.y += 0.34;
    const edgeCurve = new THREE.CatmullRomCurve3([a0, midEdge, a1]);
    octGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(edgeCurve, 12, 0.11, 8, false)), trimStoneMat));

    const m0 = octMidPts[k];
    const m1 = octMidPts[(k + 1) % 8];
    const lierneMid = m0.clone().lerp(m1, 0.5);
    lierneMid.y += 0.16;
    const lierneCurve = new THREE.CatmullRomCurve3([m0, lierneMid, m1]);
    octGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lierneCurve, 10, 0.068, 6, false)), silverMat));
  }

  // 顶心巨型水晶星盘（Zenith Crystal Astrolabe Boss）
  const zenithAstrolabe = new THREE.Group();
  zenithAstrolabe.position.set(0, octApexY - 0.08, 0);

  const zPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.52, 1.32, 0.24, 8)), trimStoneMat);
  zPlate.position.y = 0.16;
  const zRimBrass = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.48, 0.062, 10, 32)), brassMat);
  zRimBrass.rotation.x = Math.PI * 0.5;
  zRimBrass.position.y = 0.02;
  zenithAstrolabe.add(zPlate, zRimBrass);

  // 顶心星盘双层旋转黄道与冰银仪环
  const zenithOuterRing = new THREE.Group();
  const zRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.36, 0.044, 10, 36)), brassMat);
  zRingA.rotation.x = Math.PI * 0.5;
  zenithOuterRing.add(zRingA);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.065, 0.62, 6)), iceClearMat);
    ray.position.set(Math.cos(a) * 0.92, -0.08, Math.sin(a) * 0.92);
    ray.rotation.z = -Math.PI * 0.5;
    ray.rotation.y = -a;
    zenithOuterRing.add(ray);
  }

  const zenithInnerRing = new THREE.Group();
  const zRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.036, 8, 32)), silverMat);
  zRingB.rotation.x = Math.PI * 0.36;
  const zRingC = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.028, 8, 28)), brassMat);
  zRingC.rotation.z = Math.PI * 0.36;
  zenithInnerRing.add(zRingB, zRingC);

  // 悬垂中央的高透切割八面水晶星核
  const zenithCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.72,
    roughness: 0.04,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const zenithCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), zenithCoreMat);
  zenithCore.scale.set(0.82, 1.55, 0.82);
  zenithCore.position.y = -0.34;

  const zenithHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const zenithHalo = new THREE.Sprite(zenithHaloMat);
  zenithHalo.position.y = -0.34;
  zenithHalo.scale.set(3.2, 3.2, 1);

  zenithAstrolabe.add(zenithOuterRing, zenithInnerRing, zenithCore, zenithHalo);
  octGroup.add(zenithAstrolabe);
  group.add(octGroup);

  // === 周墙立体冰蓝镶板护墙板（后墙实墙段 + 左右侧墙，严密避开黑板与窗洞） ===
  const wainscotOuterGeo = tracker.geo(new THREE.BoxGeometry(2.05, 1.62, 0.12));
  const wainscotIceGeo = tracker.geo(new THREE.BoxGeometry(1.72, 1.28, 0.08));
  const wainscotSilverGeo = tracker.geo(new THREE.BoxGeometry(1.82, 1.38, 0.06));
  const wainscotStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));

  function addIceWainscotPanel(x, y, z, rotY = 0, scaleY = 1.0) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    wg.scale.set(1, scaleY, 1);
    const frame = new THREE.Mesh(wainscotOuterGeo, trimStoneMat);
    const trim = new THREE.Mesh(wainscotSilverGeo, silverMat);
    trim.position.z = 0.042;
    const panel = new THREE.Mesh(wainscotIceGeo, icePanelMat);
    panel.position.z = 0.056;
    const stud = new THREE.Mesh(wainscotStudGeo, silverMat);
    stud.position.z = 0.105;
    wg.add(frame, trim, panel, stud);
    group.add(wg);
  }

  // 后墙左右两翼高护墙板 + 中央黑板下方矮护墙板
  [-23.0, -20.5, -16.0, -13.6, -10.0, -7.6, -5.0, 5.0, 7.6, 10.0, 13.6, 16.0, 20.5, 23.0].forEach((wx) => {
    addIceWainscotPanel(wx, 1.34, -11.46, 0, 1.0);
  });
  [-2.6, 0.0, 2.6].forEach((wx) => {
    addIceWainscotPanel(wx, 0.96, -11.46, 0, 0.56);
  });
  // 左右侧墙立体冰蓝镶板护墙板
  [-11.4, -8.8, -6.2, -3.6, -1.0, 1.6].forEach((wz) => {
    addIceWainscotPanel(-25.62, 1.34, wz, Math.PI * 0.5, 1.0);
    addIceWainscotPanel(25.62, 1.34, wz, -Math.PI * 0.5, 1.0);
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

  // 2 座后墙外翼对称壁龛 + 4 座左右侧墙壁龛
  buildRecessedGothicNiche(-19.2, 2.6, -11.54, 0, 0);
  buildRecessedGothicNiche(19.2, 2.6, -11.54, 0, 1);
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
      theme: 'frost',
      shaft: true,
      shaftAngleX: 0.44,
      shaftAngleZ: idx < 2 ? 0.14 : -0.14,
      frameColor: 0xdbeafe,
    });
    win.group.position.set(wx, 4.95, -11.42);
    group.add(win.group);
    updaters.push((dt, elapsed, env) => win.update(elapsed, env));

    // 窗面精美六角蕨类冰花霜纹透明叠加层（紧贴窗格内侧，实时随低温与天气加厚发亮）
    const frostMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: frostWindowTex,
      emissiveMap: frostWindowTex,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      roughness: 0.14,
    }));
    const frostPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.5, 6.02)), frostMat);
    frostPane.position.set(wx, 4.95, -11.33);
    group.add(frostPane);
    frostWindowMats.push(frostMat);

    // 窗台小冰晶盆景与霜银烛托
    const sillCluster = H.createCrystalCluster(tracker, { scale: 0.34, color: 0xbae6fd, emissive: 0x0284c7 });
    sillCluster.group.position.set(wx + (idx % 2 === 0 ? -0.78 : 0.78), 1.92, -11.0);
    group.add(sillCluster.group);
  });

  // 后墙中央高处哥特冰蓝玫瑰花窗
  const centerRose = H.createRoseWindow(tracker, { radius: 1.95, theme: 'cobalt' });
  centerRose.group.position.set(0, 7.65, -11.35);
  group.add(centerRose.group);
  updaters.push((dt, elapsed, env) => centerRose.update(elapsed, env));

  // 后墙正中央「温度感知·生根之冰」魔导黑板（宽 7.4m，优雅镶嵌胡桃木框与霜银角饰）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 3.4, -11.32);
  const boardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.6, 3.5, 0.16)), walnutMat);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chalkboardTex,
    roughness: 0.78,
    metalness: 0.05,
    emissive: new THREE.Color(0x38bdf8),
    emissiveMap: chalkboardTex,
    emissiveIntensity: 0.18,
  }));
  const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.2, 3.15)), boardFaceMat);
  boardFace.position.z = 0.09;
  const chalkTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.5, 0.12, 0.28)), walnutMat);
  chalkTray.position.set(0, -1.78, 0.12);
  boardGroup.add(boardFrame, boardFace, chalkTray);
  // 黑板槽上的冰蓝粉笔与板擦
  [-1.8, -1.5, 1.4].forEach((cx, i) => {
    const chalk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: i === 1 ? 0x7dd3fc : 0xf8fafc, roughness: 0.9 }))
    );
    chalk.rotation.z = Math.PI * 0.5;
    chalk.position.set(cx, -1.7, 0.18);
    boardGroup.add(chalk);
  });
  group.add(boardGroup);

  // 4 幅圣阿斯拉冰系纹章挂旗（精准居于黑板与壁柱之间，随微风极轻微摆动）
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.72,
    side: THREE.DoubleSide,
  }));
  const banners = [];
  [-21.2, -5.0, 5.0, 21.2].forEach((bx, idx) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 7.25, -11.12);
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 1.38, 8)), brassMat);
    rod.rotation.z = Math.PI * 0.5;
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.12, 2.55)), bannerMat);
    cloth.position.y = -1.28;
    bg.add(rod, cloth);
    group.add(bg);
    banners.push({ cloth, phase: idx * 1.35 });
  });

  // 左右两侧墙藏书壁龛（充实视野边界）
  [-23.2, 23.2].forEach((sx, sIdx) => {
    const shelf = H.createBookshelf(tracker, { width: 2.8, height: 4.5, depth: 0.65 });
    shelf.position.set(sx, 0, -6.2);
    shelf.rotation.y = sIdx === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(shelf);
  });

  // =========================================================================
  // PASS 1 & 2 原著核心灵魂：恰好 8 张贵族学院静思席（精雕弧形木背椅 + 冰蓝晶石铭台）！
  // 前排 z = -4.6, 后排 z = -7.4; x = -7.2, -3.2, 3.2, 7.2（严格 8 张，清晰可数）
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

  // 冰蓝晶石铭台共享几何（深青石基座 + 黄铜爪框 + 倾斜铭牌板 + 顶饰晶棱）
  const plaqueBaseGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.045, 0.16));
  const plaqueFrameGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.18, 0.036));
  const plaqueFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.30, 0.145));
  const plaqueGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));

  const seatCoords = [
    // 前排 4 座
    { x: -7.2, z: -4.6, prop: 'sylvia' },
    { x: -3.2, z: -4.6, prop: 'ink_tome' },
    { x: 3.2, z: -4.6, prop: 'bracer_scroll' },
    { x: 7.2, z: -4.6, prop: 'vials_frost' },
    // 后排 4 座
    { x: -7.2, z: -7.4, prop: 'stack_watch' },
    { x: -3.2, z: -7.4, prop: 'specimen_box' },
    { x: 3.2, z: -7.4, prop: 'frosted_tea' },
    { x: 7.2, z: -7.4, prop: 'compass_prism' },
  ];

  seatCoords.forEach((seat, idx) => {
    const unit = new THREE.Group();
    unit.position.set(seat.x, 0, seat.z);

    // 1. 深胡桃木雕花贵族单人书桌（倒角双层台面 + 皇家蓝写字皮垫 + 冰银镶边 + 车旋宝瓶桌腿）
    const deskTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.075, 0.86)), walnutMat);
    deskTop.position.set(0, 0.80, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    const deskBlotter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.012, 0.56)), deskBlotterMat);
    deskBlotter.position.set(-0.08, 0.842, 0.02);
    deskBlotter.receiveShadow = true;
    unit.add(deskTop, deskBlotter);

    // 桌沿冰银镶嵌边条与四角霜银护角
    const deskTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.024, 0.88)), silverMat);
    deskTrim.position.set(0, 0.76, 0);
    unit.add(deskTrim);

    // 桌下抽屉箱、立体嵌框与黄铜圆环拉手
    const drawer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.17, 0.68)), walnutMat);
    drawer.position.set(0, 0.675, 0);
    const drawerMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.11, 0.03)), silverMat);
    drawerMold.position.set(0, 0.675, 0.34);
    const handle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.01, 6, 14)), brassMat);
    handle.position.set(0, 0.675, 0.365);
    unit.add(drawer, drawerMold, handle);

    // 四根车旋宝瓶桌腿 + 黄铜足套 + 底部稳固横档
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
    stretcher.position.set(0, 0.18, 0.14);
    unit.add(stretcher);

    // 2. 贵族学院专属「冰蓝晶石铭台」（每张静思席右前角独立铭刻 I ~ VIII）
    const plaqueTex = buildSeatPlaqueTex(idx);
    const plaqueMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      map: plaqueTex,
      emissiveMap: plaqueTex,
      emissive: new THREE.Color(idx === 0 ? 0xbae6fd : 0x38bdf8),
      emissiveIntensity: idx === 0 ? 0.55 : 0.36,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 0.92,
    }));
    seatPlaqueMats.push(plaqueMat);

    const plaqueStand = new THREE.Group();
    plaqueStand.position.set(0.56, 0.84, 0.28);
    plaqueStand.rotation.y = -0.18;
    const pBase = new THREE.Mesh(plaqueBaseGeo, deepSlateMat);
    pBase.position.y = 0.022;
    const pFrame = new THREE.Mesh(plaqueFrameGeo, brassMat);
    pFrame.position.set(0, 0.115, -0.01);
    pFrame.rotation.x = -0.34;
    const pFace = new THREE.Mesh(plaqueFaceGeo, plaqueMat);
    pFace.position.set(0, 0.122, 0.011);
    pFace.rotation.x = -0.34;
    const pCrystal = new THREE.Mesh(plaqueGemGeo, iceClearMat);
    pCrystal.position.set(0, 0.225, -0.045);
    plaqueStand.add(pBase, pFrame, pFace, pCrystal);
    unit.add(plaqueStand);

    // 3. 精雕弧形木背椅（面向讲台放置于桌后 z = -0.60，弧形拱背 + 镂空背棂 + 弯曲扶手 + 鼓面天鹅绒软垫）
    const chair = new THREE.Group();
    chair.position.set(0, 0, -0.60);
    chair.rotation.y = ((idx % 3) - 1) * 0.07;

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

    // 精雕弧形拱背（微微后倾 0.11 rad，符合人体工学弧面）
    const backRig = new THREE.Group();
    backRig.position.set(0, 0.50, -0.23);
    backRig.rotation.x = -0.11;
    const backArch = new THREE.Mesh(chairBackArchGeo, walnutMat);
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
      chair.add(cleg);
    });
    unit.add(chair);

    // 每张书桌独一无二的桌面静物细节
    const bookMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: seatBookColors[idx % seatBookColors.length],
      roughness: 0.65,
    }));
    const ty = 0.84; // 桌面顶面高度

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

      // 希尔维亚的冰蓝缎带书签（垂落于桌前微晃）
      const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        roughness: 0.28,
        side: THREE.DoubleSide,
      }));
      const ribbonTop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.055, 0.34)), ribbonMat);
      ribbonTop.rotation.x = -Math.PI * 0.5;
      ribbonTop.position.set(-0.04, ty + 0.032, 0.18);
      const ribbonTail = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.055, 0.26)), ribbonMat);
      ribbonTail.position.set(-0.04, ty - 0.11, 0.43);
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
      note.position.set(-0.18, ty + 0.014, 0.04);
      const stone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), iceClearMat);
      stone.position.set(0.28, ty + 0.075, -0.02);
      const comp1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6)), brassMat);
      comp1.rotation.z = Math.PI * 0.48;
      comp1.rotation.y = 0.35;
      comp1.position.set(0.06, ty + 0.015, 0.14);
      unit.add(note, stone, comp1);
    }

    group.add(unit);
  });

  // =========================================================================
  // PASS 1 & 2 艾诺导师的冷峻寒冰讲坛 (x: -3.8, z: -3.2) + 极简批注纸条
  // =========================================================================
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(-3.8, 0, -3.2);

  // 两级深青石底座 + 半透明切割冰晶嵌柱
  const lecStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.16, 1.24)), deepSlateMat);
  lecStep.position.y = 0.08;
  const lecCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 1.02, 0.72)), deepSlateMat);
  lecCore.position.y = 0.66;
  lecCore.castShadow = true;
  lecternGroup.add(lecStep, lecCore);

  // 镶嵌在讲坛正面的三根多棱切割冰柱
  [-0.36, 0, 0.36].forEach((ix, i) => {
    const ic = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.10, i === 1 ? 0.94 : 0.76, 6)), iceClearMat);
    ic.position.set(ix, 0.66, 0.38);
    lecternGroup.add(ic);
  });

  // 倾斜台面与霜银栏条
  const lecTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.09, 0.88)), walnutMat);
  lecTop.position.set(0, 1.22, 0.04);
  lecTop.rotation.x = 0.18;
  const lecLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.40, 0.05, 0.05)), silverMat);
  lecLip.position.set(0, 1.19, 0.45);
  lecternGroup.add(lecTop, lecLip);

  // 讲坛上的霜银镇尺与水晶沙漏
  const ruler = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.022, 0.045)), silverMat);
  ruler.position.set(0.38, 1.28, 0.08);
  ruler.rotation.x = 0.18;
  const hgBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10)), brassMat);
  hgBase.position.set(-0.46, 1.29, -0.08);
  const hgGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8)), glassBottleMat);
  hgGlass.position.set(-0.46, 1.38, -0.08);
  const hgCap = hgBase.clone();
  hgCap.position.y = 1.48;
  lecternGroup.add(ruler, hgBase, hgGlass, hgCap);

  // 艾诺留下的极简批注纸条（交互④时轻扬悬浮并泛起魔纹蓝光）
  const ainoNoteMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ainoNoteTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.06,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  const noteStack = new THREE.Group();
  noteStack.position.set(-0.02, 1.29, 0.06);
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
    emissiveIntensity: 1.15,
    roughness: 0.12,
  }));
  const wGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.95, 1.15)), wGlassMat);
  wGlass.position.set(0, 2.38, 0.105);
  const wKnobL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 8)), brassMat);
  wKnobL.position.set(-0.14, 1.52, 0.14);
  const wKnobR = wKnobL.clone();
  wKnobR.position.x = 0.14;
  waterDoorGroup.add(wJambL, wJambR, wLintel, wDoorPanel, wTrimBorder, wInnerWood, wGlass, wKnobL, wKnobR);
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
    emissiveIntensity: 0.85,
    roughness: 0.3,
  }));
  const cVoid = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.98, 4.25)), cVoidMat);
  cVoid.position.set(0, 2.12, -0.1);
  // 门楣铁艺弧栅
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6)), silverMat);
    bar.position.set(i * 0.34, 3.85, 0.04);
    cloisterDoorGroup.add(bar);
  }
  cloisterDoorGroup.add(cPilL, cPilR, cArch, cVoid);
  group.add(cloisterDoorGroup);

  // C. 中央讲台正后方「寒冰棱镜共鸣门」（霜纹圆拱环抱 + 自定义 GLSL 极光深渊光幕，衔接 x: 0.0, z: -2.0）
  // 轻盈镂空霜晶圆拱立于 z = -2.42，透出极光冰蓝深渊感，同时半透明通透设计保留后排 8 张座位的清晰观感！
  const mindGateGroup = new THREE.Group();
  mindGateGroup.position.set(0, 0, -2.55);

  const archRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.92, 0.13, 12, 36, Math.PI)), iceClearMat);
  archRing.position.set(0, 2.45, 0);
  const archBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.08, 0.045, 8, 36, Math.PI)), silverMat);
  archBrassRim.position.set(0, 2.45, 0);
  mindGateGroup.add(archRing, archBrassRim);

  [-1.92, 1.92].forEach((gx) => {
    const gBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.30, 0.42, 6)), deepSlateMat);
    gBase.position.set(gx, 0.21, 0);
    const gCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 2.25, 6)), iceClearMat);
    gCol.position.set(gx, 1.48, 0);
    const gCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), silverMat);
    gCrown.position.set(gx, 2.66, 0);
    mindGateGroup.add(gBase, gCol, gCrown);
  });

  // 顶冠六芒星霜徽
  const gateTopStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), iceClearMat);
  gateTopStar.scale.set(0.7, 1.5, 0.7);
  gateTopStar.position.set(0, 4.55, 0);
  mindGateGroup.add(gateTopStar);

  // 极光深渊共鸣门 Shader 光幕（透出如梦似幻的极光冰蓝深渊涡流）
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
        // 拱门剪裁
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
        col = mix(col, auroraViolet, 0.28 * (0.5 + 0.5 * sin(uTime * 0.9 + p.y * 5.0)));
        // 中心深渊柔透，让背景八座教室若隐若现
        float centerVeil = (0.16 + 0.14 * aurora + uNight * 0.10 + uBoost * 0.24);
        float alpha = clamp((centerVeil + edgeRim * (0.68 + uBoost * 0.35)) * mask, 0.0, 0.92);
        gl_FragColor = vec4(col * (1.05 + uBoost * 0.7), alpha);
      }
    `,
  }));
  const auroraVeil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.75, 4.35)), auroraPortalMat);
  auroraVeil.position.set(0, 2.22, -0.02);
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
    emissiveIntensity: 0.85,
    roughness: 0.16,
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
  const flowerDoorGlow = new THREE.PointLight(0xbbf7d0, 1.35, 8.5, 1.6);
  flowerDoorGlow.position.set(0, 2.1, 0.9);
  flowerDoorGroup.add(fPilL, fPilR, fArch, fGlass, fMidMullion, flowerDoorGlow);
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
  [-7.2, 7.2].forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 1.28, candles: 8, withLight: true });
    ch.group.position.set(cx, 7.15, -4.4);
    // 挂上冰晶吊坠环
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const drop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), iceClearMat);
      drop.scale.set(0.65, 1.65, 0.65);
      drop.position.set(Math.cos(a) * 1.18, -0.26, Math.sin(a) * 1.18);
      ch.group.add(drop);
    }
    group.add(ch.group);
    chandeliers.push(ch);
  });

  // 走廊及窗间优雅壁灯（4 盏冰银雕花壁灯）
  const wallLampHalos = [];
  [-12.6, -6.4, 6.4, 12.6].forEach((lx) => {
    const sc = new THREE.Group();
    sc.position.set(lx, 4.35, -10.82);
    const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.42, 0.32)), silverMat);
    const orbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x7dd3fc,
      emissiveIntensity: 1.8,
      roughness: 0.1,
    }));
    const orb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 1)), orbMat);
    orb.position.set(0, 0.14, 0.22);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.14, 0.22);
    halo.scale.set(1.65, 1.65, 1);
    sc.add(bracket, orb, halo);
    group.add(sc);
    wallLampHalos.push({ orbMat, haloMat });
  });

  // 室内冷清主补光（确保室内昼夜都通透分层）
  const iceKeyFill = new THREE.PointLight(0xdbeafe, 2.2, 26, 1.35);
  iceKeyFill.position.set(0, 7.6, -2.5);
  const prismPointLight = new THREE.PointLight(0x7dd3fc, 1.4, 16, 1.5);
  prismPointLight.position.set(0, 2.45, -3.1);
  const iceWallLight = new THREE.PointLight(0x38bdf8, 0.0, 14, 1.5);
  iceWallLight.position.set(5.4, 1.8, -2.6);
  group.add(iceKeyFill, prismPointLight, iceWallLight);

  // =========================================================================
  // PASS 4 创意亮点①：寒冰棱镜·七彩霜光折射仪（x: 0.0, z: -3.2，交互点 x: 0.0, z: -1.1）
  // =========================================================================
  const prismRig = new THREE.Group();
  prismRig.position.set(0.0, 0, -3.2);

  // 八角雪瓷底座与黄铜三足星环架
  const pPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.92, 0.24, 8)), deepSlateMat);
  pPlinth.position.y = 0.12;
  const pPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.72, 0.08, 8)), trimStoneMat);
  pPlate.position.y = 0.28;
  const pBrassRingBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.032, 8, 28)), brassMat);
  pBrassRingBase.rotation.x = Math.PI * 0.5;
  pBrassRingBase.position.y = 0.34;
  prismRig.add(pPlinth, pPlate, pBrassRingBase);

  // 精致黄铜三足弧臂
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI * 0.16;
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.052, 1.24, 8)), brassMat);
    leg.position.set(Math.cos(a) * 0.44, 0.86, Math.sin(a) * 0.44);
    leg.rotation.z = Math.cos(a) * 0.24;
    leg.rotation.x = -Math.sin(a) * 0.24;
    prismRig.add(leg);
  }
  const pCradle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.045, 10, 24)), brassMat);
  pCradle.rotation.x = Math.PI * 0.5;
  pCradle.position.y = 1.44;
  prismRig.add(pCradle);

  // 双层反向旋转黄铜星轨环
  const outerRingGroup = new THREE.Group();
  outerRingGroup.position.y = 2.38;
  const outerTrack = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.028, 10, 42)), brassMat);
  outerRingGroup.add(outerTrack);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bead = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.065, 0)), iceClearMat);
    bead.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0);
    outerRingGroup.add(bead);
  }
  const innerRingGroup = new THREE.Group();
  innerRingGroup.position.y = 2.38;
  const innerTrack = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.74, 0.022, 8, 36)), silverMat);
  innerTrack.rotation.x = Math.PI * 0.35;
  innerRingGroup.add(innerTrack);
  prismRig.add(outerRingGroup, innerRingGroup);

  // 中央巨型多面体寒冰棱镜（高透物理清漆折射 + 内部七彩核 + 发光晶棱线）
  const prismCoreGroup = new THREE.Group();
  prismCoreGroup.position.y = 2.38;
  const prismGeo = tracker.geo(new THREE.OctahedronGeometry(0.56, 0));
  prismGeo.scale(0.84, 1.48, 0.84);
  const prismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.04,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.86,
  }));
  const prismBody = new THREE.Mesh(prismGeo, prismMat);

  const innerHeartMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.92,
  }));
  const innerHeart = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), innerHeartMat);
  innerHeart.scale.set(0.8, 1.45, 0.8);

  const edgeGeo = tracker.geo(new THREE.EdgesGeometry(prismGeo));
  const edgeMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
  }));
  const prismEdges = new THREE.LineSegments(edgeGeo, edgeMat);
  const prismFlareMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismFlare = new THREE.Sprite(prismFlareMat);
  prismFlare.scale.set(2.2, 2.2, 1);
  prismCoreGroup.add(prismBody, innerHeart, prismEdges, prismFlare);
  prismRig.add(prismCoreGroup);

  // 5 块地板七彩霜光折射光斑（随 5 道折射光柱在雪瓷地板上同步流转闪耀）
  const causticSpotGeo = tracker.geo(new THREE.PlaneGeometry(2.8, 2.8));
  const causticSpots = [];
  const spotColors = [0x38bdf8, 0xc084fc, 0x67e8f9, 0x5eead4, 0xf0abfc];
  for (let i = 0; i < 5; i++) {
    const sMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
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
  spectrumFanGroup.position.set(0, 2.38, 0);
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
  // PASS 4 创意亮点②：温度感知·生根之冰微缩冰墙（演练阵盘 x: 5.4, z: -2.65，交互点 x: 5.4, z: -1.1）
  // =========================================================================
  const iceWallRig = new THREE.Group();
  iceWallRig.position.set(5.4, 0, -2.65);

  // 嵌入式八角雪瓷石演练底座（与前排书桌留出充裕空间）
  const arenaRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.96, 2.08, 0.07, 8)), deepSlateMat);
  arenaRing.position.y = 0.035;
  const arenaInner = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.78, 1.78, 0.08, 8)), trimStoneMat);
  arenaInner.position.y = 0.042;
  iceWallRig.add(arenaRing, arenaInner);

  // 自定义 GLSL 地板发光霜阵（演练时由中心极速向外生根蔓延）
  const frostSigilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSpread: { value: 0.22 },
      uAlpha: { value: 0.22 },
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
  const frostSigilMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.0, 4.0)), frostSigilMat);
  frostSigilMesh.rotation.x = -Math.PI * 0.5;
  frostSigilMesh.position.y = 0.092;
  iceWallRig.add(frostSigilMesh);

  // 9 根多棱晶莹 3D 冰晶柱（弧形排布，每根底部含斜插地板的「生根冰棘簇」，破土锁合成护盾墙！）
  const iceWallShardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.58,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.88,
  }));
  const rootSpurGeo = tracker.geo(new THREE.ConeGeometry(0.09, 0.56, 5));
  const iceWallShards = [];
  const SHARD_COUNT = 9;
  for (let i = 0; i < SHARD_COUNT; i++) {
    const t = (i / (SHARD_COUNT - 1)) * 2 - 1; // -1 .. +1
    const arcAng = t * 1.12;
    const rad = 1.42;
    const px = Math.sin(arcAng) * rad;
    const pz = -Math.cos(arcAng) * rad + 0.85;
    const distFromCenter = Math.abs(t);
    const fullHeight = 2.68 - distFromCenter * 0.92 + (i % 2 === 0 ? 0.18 : -0.06);
    const radius = 0.24 - distFromCenter * 0.052;

    const shardGroup = new THREE.Group();
    shardGroup.position.set(px, 0.08, pz);
    shardGroup.rotation.set(0.14 - distFromCenter * 0.08, -arcAng * 0.55, -t * 0.12);

    // 六角棱柱 + 尖锥晶冠组成主冰柱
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

    // 底部 3 枚斜刺地面的「生根冰棘」，强化破土扎根意象
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const ra = (rIdx / 3) * Math.PI * 2 + i * 0.5;
      const spur = new THREE.Mesh(rootSpurGeo, iceWallShardMat);
      spur.position.set(Math.cos(ra) * radius * 0.95, 0.18, Math.sin(ra) * radius * 0.95);
      spur.rotation.set(Math.sin(ra) * 0.65, 0, -Math.cos(ra) * 0.65);
      shardGroup.add(spur);
    }

    // 柱身冰棱线框，强化晶体切面锐度
    const shardEdge = new THREE.LineSegments(
      tracker.geo(new THREE.EdgesGeometry(shaft.geometry)),
      tracker.mat(new THREE.LineBasicMaterial({ color: 0xe0f6ff, transparent: true, opacity: 0.72 }))
    );
    shardEdge.position.y = shaftH * 0.5;

    shardGroup.add(shaft, tip, shardEdge);
    shardGroup.scale.set(0.001, 0.001, 0.001);
    shardGroup.visible = false;
    iceWallRig.add(shardGroup);

    iceWallShards.push({
      group: shardGroup,
      delay: distFromCenter * 0.42, // 中央最先生根破土，向两侧涟漪锁合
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
  const shieldWebGeo = tracker.geo(new THREE.CylinderGeometry(1.42, 1.48, 2.15, 24, 1, true, Math.PI - 1.08, 2.16));
  const shieldWebMesh = new THREE.Mesh(shieldWebGeo, shieldWebMat);
  shieldWebMesh.position.set(0, 1.15, 0.85);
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
    emissiveIntensity: 1.45,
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
    sp.position.set(-7.2, 1.1, -4.6);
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
    water_class: { x: -13.8, z: 1.2, spawnX: -12.1, spawnZ: 1.2, color: 0x38bdf8, radius: 2.0 },
    academy_cloister: { x: -13.8, z: -1.4, spawnX: -12.1, spawnZ: -1.3, color: 0x93c5fd, radius: 2.0 },
    ice_palace_mind: { x: 0.0, z: -2.0, spawnX: 0.0, spawnZ: 0.2, color: 0x67e8f9, radius: 1.35 },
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
  // 交互状态机与 5 处微交互地标（每处均配置 H.createFloorMarker）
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
    const mk = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interMarkers.push(mk);
  }

  addInteractMarker(0.0, -1.1, 0x67e8f9);
  addInteractMarker(5.4, -1.1, 0x38bdf8);
  addInteractMarker(10.2, -1.6, 0x93c5fd);
  addInteractMarker(-5.2, -1.4, 0xfde68a);
  addInteractMarker(-8.6, -1.2, 0xbae6fd);

  const interactables = [
    {
      id: 'ice_prism_refract',
      label: '寒冰棱镜·七彩霜光折射仪',
      prompt: '按 [E] 转动寒冰棱镜分光仪',
      x: 0.0,
      z: -1.1,
      radius: 1.4,
      onInteract(actCtx) {
        state.prismBoost = 1.0;
        state.prismActiveTimer = 8.5;
        actCtx.playSfx('crystal');
        actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.4, x: 0, y: 2.8, z: -2.4 });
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
      x: -5.2,
      z: -1.4,
      radius: 1.6,
      onInteract(actCtx) {
        const msg = ainoNotes[state.noteIdx % ainoNotes.length];
        state.noteIdx++;
        state.noteLift = 1.0;
        actCtx.playSfx('paper');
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
        actCtx.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 3.6, x: -7.2, y: 1.8, z: -4.2 });
        actCtx.notify('✧ 冰蓝缎带书签轻轻摇曳，思绪化作银蓝星粒自静室第一席缓缓升起。', 4000);
      },
    },
  ];

  // NPC 彩蛋：艾诺导师
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺',
      x: -7.0,
      z: -2.0,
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

    // 1. 更新传送门与微交互地面光阵标记
    for (const m of markers) m.update(elapsed);
    for (const m of interMarkers) m.update(elapsed);
    for (const fn of updaters) fn(safeDt, elapsed, env);

    // 2. 天花双吊灯与壁灯随昼夜平滑响应
    const lampLevel = 0.65 + duskF * 0.45 + nightF * 0.72;
    for (const ch of chandeliers) {
      ch.setBoost(lampLevel);
      ch.update(elapsed);
    }
    for (let i = 0; i < wallLampHalos.length; i++) {
      const fl = 0.94 + 0.06 * Math.sin(elapsed * 5.6 + i * 1.4);
      wallLampHalos[i].orbMat.emissiveIntensity = (1.1 + nightF * 1.2 + duskF * 0.5) * fl;
      wallLampHalos[i].haloMat.opacity = Math.min(0.85, (0.32 + nightF * 0.42 + duskF * 0.2) * fl);
    }

    // 室内冷清主补光随昼夜冷暖微调
    tmpColorA.copy(colDawnLight);
    if (duskF > 0.05) tmpColorA.lerp(colDuskLight, duskF * 0.55);
    if (nightF > 0.05) tmpColorA.lerp(colNightLight, nightF * 0.78);
    iceKeyFill.color.copy(tmpColorA);
    iceKeyFill.intensity = 1.65 + sunF * 0.85 + duskF * 0.45 + nightF * 0.25 + flashF * 1.6;

    // 挂旗随微风轻拂
    for (const b of banners) {
      b.cloth.rotation.x = Math.sin(elapsed * (1.2 + windF * 1.6) + b.phase) * (0.025 + windF * 0.04);
    }

    // 3. 微交互③：测温水晶柱液柱下降、窗棂冰花加厚、地板寒雾薄纱
    const targetFrost = state.deepFrostMode ? 1.0 : 0.0;
    state.frostLevel += (targetFrost - state.frostLevel) * Math.min(1, safeDt * 3.4);

    // 液柱高度（标准 -4°C 时 1.48m，深霜 -18°C 时骤降至 0.64m）与发光色彩联动
    const liqScale = 1.48 - state.frostLevel * 0.84 + Math.sin(elapsed * 2.2) * 0.015;
    mercuryColumn.scale.y = Math.max(0.25, liqScale);
    mercuryMat.color.copy(colShallowIce).lerp(colDeepFrost, state.frostLevel);
    mercuryMat.emissive.copy(mercuryMat.color);
    mercuryMat.emissiveIntensity = 1.25 + state.frostLevel * 1.15 + nightF * 0.35;
    thermoLight.color.copy(mercuryMat.color);
    thermoLight.intensity = 1.1 + state.frostLevel * 1.45 + nightF * 0.4;
    tFinial.rotation.y = elapsed * (0.65 + state.frostLevel * 1.2);

    // 窗棂六角蕨类冰花随深霜态、雾气与昼夜联动可见度
    const windowFrostOp = Math.min(0.96, 0.48 + state.frostLevel * 0.44 + fogF * 0.16 + nightF * 0.12);
    const windowFrostEm = 0.36 + state.frostLevel * 0.92 + sunF * 0.28 + nightF * 0.38 + flashF * 1.4;
    for (const fm of frostWindowMats) {
      fm.opacity = windowFrostOp;
      fm.emissiveIntensity = windowFrostEm;
    }

    // 墙角冰晶簇呼吸发光
    for (let i = 0; i < cornerCrystals.length; i++) {
      cornerCrystals[i].mat.emissiveIntensity =
        0.42 + state.frostLevel * 0.58 + nightF * 0.32 + Math.sin(elapsed * 2.0 + i) * 0.08;
    }

    // 地板流动冷白寒雾薄纱
    floorMistMat.uniforms.uTime.value = elapsed * (0.9 + state.frostLevel * 0.7);
    const wallMistBoost = state.iceWallActive ? 0.12 : 0.0;
    floorMistMat.uniforms.uOpacity.value = 0.06 + state.frostLevel * 0.34 + fogF * 0.14 + wallMistBoost;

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
    prismCoreGroup.position.y = 2.38 + Math.sin(elapsed * 2.1) * (0.08 + state.prismBoost * 0.06);
    outerRingGroup.rotation.y = state.prismAngle * 0.65;
    outerRingGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.24 + state.prismBoost * 0.35;
    innerRingGroup.rotation.y = -state.prismAngle * 0.95;
    innerRingGroup.rotation.z = Math.cos(elapsed * 0.9) * 0.35;

    prismMat.emissiveIntensity = 0.48 + state.prismBoost * 1.45 + nightF * 0.22;
    prismFlareMat.opacity = 0.28 + state.prismBoost * 0.65 + nightF * 0.14;
    const flareSc = 1.9 + state.prismBoost * 1.85 + Math.sin(elapsed * 4.2) * 0.16;
    prismFlare.scale.set(flareSc, flareSc, 1);
    prismPointLight.intensity = 1.25 + state.prismBoost * 3.8 + nightF * 0.45;
    auroraPortalMat.uniforms.uTime.value = elapsed;
    auroraPortalMat.uniforms.uBoost.value = state.prismBoost;
    auroraPortalMat.uniforms.uNight.value = nightF;
    gateTopStar.rotation.y = -elapsed * 0.9;

    // 顶心水晶星盘双环旋转 + 8 席冰蓝晶石铭台与壁龛珍藏同步脉动
    zenithOuterRing.rotation.y = elapsed * (0.24 + state.prismBoost * 0.95);
    zenithInnerRing.rotation.y = -elapsed * (0.42 + state.prismBoost * 1.35);
    zenithInnerRing.rotation.x = Math.sin(elapsed * 0.55) * 0.22;
    zenithCore.rotation.y = -elapsed * (0.65 + state.prismBoost * 1.6);
    zenithCoreMat.emissiveIntensity = 0.58 + state.prismBoost * 1.2 + state.frostLevel * 0.45 + nightF * 0.25;
    zenithHaloMat.opacity = Math.min(0.88, 0.36 + state.prismBoost * 0.45 + state.frostLevel * 0.16);
    for (let i = 0; i < nicheRelicOrbs.length; i++) {
      nicheRelicOrbs[i].rotation.y = elapsed * 0.52 + i * 1.1;
    }
    for (let i = 0; i < seatPlaqueMats.length; i++) {
      const baseEm = i === 0 ? 0.55 + state.sylviaAura * 0.95 : 0.34;
      seatPlaqueMats[i].emissiveIntensity = baseEm + state.prismBoost * 0.55 + state.frostLevel * 0.32 + Math.sin(elapsed * 2.0 + i * 0.7) * 0.06;
    }

    // 5 道七彩霜光光柱展开与优雅扫掠 + 地板 5 块同步流转七彩霜光光斑
    const fanSweep = Math.sin(state.prismAngle * 0.45) * (0.12 + state.prismBoost * 0.48);
    spectrumFanGroup.rotation.y = fanSweep;
    const beamOp = 0.08 + sunF * 0.06 + state.prismBoost * 0.56;
    for (let i = 0; i < prismBeams.length; i++) {
      const b = prismBeams[i];
      b.mat.uniforms.uTime.value = elapsed;
      b.mat.uniforms.uIntensity.value = beamOp;
      const curAz = b.baseAz + Math.sin(elapsed * 1.1 + i * 0.8) * (0.05 + state.prismBoost * 0.14);
      b.pivot.rotation.y = curAz;

      const sp = causticSpots[i];
      const spotAng = sp.baseAng + fanSweep * 0.85 + Math.sin(elapsed * 1.1 + i * 0.8) * 0.12;
      const spotDist = 4.6 + (i % 2) * 1.9;
      sp.mesh.position.set(Math.sin(spotAng) * spotDist * 1.45, 0.035, -2.2 + Math.cos(spotAng) * spotDist * 0.62);
      sp.mat.opacity = 0.07 + sunF * 0.06 + state.prismBoost * 0.48;
      const spSc = 0.85 + state.prismBoost * 0.55 + Math.sin(elapsed * 2.5 + i) * 0.08;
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
      ainoNoteMat.emissiveIntensity = 0.08 + liftCurve * 1.35;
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
          -4.6 + Math.sin(ang) * sp.rad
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["ice_class"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["ice_class"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/ice_class/far.js
 * Squad S6 远景层专精增强 — 圣阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 后墙 4 扇哥特霜花高窗与中央玫瑰花窗无损实景透窗开孔 + 厚石窗洞内衬 + 分段腰线（dispose 100% 复原）
 * 2. 后墙外侧（全弧严格 z <= -16.1 < -11.6 - 1.5）微弧雪峰全景画幅 ice_class_far.webp（fallbackType: 'academy'）
 * 3. 窗外 3D 视差建筑与极寒远景：雪檐冰棱、远方扶壁、雪松剪影、自定义 GLSL 冰峰雾带/极光辉光、窗外漂雪与星尘
 * 4. 室内 4 扇高窗与中央玫瑰花窗斜洒的冰白×浅青×淡金体积光尘（H.createSunbeamDustMotes）与窗沿霜辉呼吸
 */

const BACK_WALL_Z = -11.6;

// 与 scenes/ice_class.js 中 4 扇哥特霜窗完全对齐的精确参数
const FROST_WINDOWS = [
  { x: -15.5, y: 4.95, w: 2.55, h: 6.1, az: 0.14 },
  { x: -9.5, y: 4.95, w: 2.55, h: 6.1, az: 0.14 },
  { x: 9.5, y: 4.95, w: 2.55, h: 6.1, az: -0.14 },
  { x: 15.5, y: 4.95, w: 2.55, h: 6.1, az: -0.14 },
];

const ROSE_WINDOW = { x: 0.0, y: 7.65, radius: 1.95 };

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -9.5, maxX: 9.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_class_layer_far';

  // dispose() 时 100% 无损恢复 scenes/ice_class.js 原始可见性与材质状态
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // ---------------------------------------------------------------------------
  // 1. 探测 scenes/ice_class.js 既有后墙、腰线、4 扇霜窗、玫瑰花窗与窗霜层
  // ---------------------------------------------------------------------------
  const found = {
    backWall: null,
    dadoRail: null,
    gothicPanes: [],
    frostOverlays: [],
    roseDisc: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 后墙主平面：PlaneGeometry(52, 11.6) at (0, 5.4, -11.6)
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 52) < 0.25 &&
        Math.abs((params.height || 0) - 11.6) < 0.25 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.25
      ) {
        found.backWall = obj;
        return;
      }

      // 后墙横贯腰线：BoxGeometry(52, 0.14, 0.22) at (0, 2.35, -11.48)
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 52) < 0.25 &&
        Math.abs((params.height || 0) - 0.14) < 0.04 &&
        Math.abs(tmpWorld.y - 2.35) < 0.12 &&
        Math.abs(tmpWorld.z - (-11.48)) < 0.2
      ) {
        found.dadoRail = obj;
        return;
      }

      // 4 扇哥特霜窗彩色玻璃主体：PlaneGeometry(2.55, 6.1) at z = -11.42
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.55) < 0.08 &&
        Math.abs((params.height || 0) - 6.1) < 0.08 &&
        Math.abs(tmpWorld.z - (-11.42)) < 0.25 &&
        obj.material &&
        obj.material.isMeshStandardMaterial
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      // 4 扇窗面六角冰花透明覆层：PlaneGeometry(2.5, 6.02) at z = -11.33（仅只读感知深霜态）
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.5) < 0.08 &&
        Math.abs((params.height || 0) - 6.02) < 0.08 &&
        Math.abs(tmpWorld.z - (-11.33)) < 0.25 &&
        obj.material
      ) {
        found.frostOverlays.push(obj);
        return;
      }

      // 中央哥特玫瑰花窗玻璃盘：CircleGeometry(1.95) at (0, 7.65, -11.35)
      if (
        gType === 'CircleGeometry' &&
        Math.abs((params.radius || 0) - ROSE_WINDOW.radius) < 0.12 &&
        Math.abs(tmpWorld.x) < 0.3 &&
        Math.abs(tmpWorld.y - ROSE_WINDOW.y) < 0.25 &&
        Math.abs(tmpWorld.z - (-11.35)) < 0.25 &&
        obj.material
      ) {
        found.roseDisc = obj;
      }
    });
  }

  // 共享深石窗洞内衬、雪瓷外檐与凝霜琉璃材质（无 DOM 环境下安全降级为 null）
  const safeTex = (fn) => { try { return fn(); } catch (_) { return null; } };
  const ashlarBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const ashlarRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e6f5,
    bumpMap: ashlarBump,
    bumpScale: 0.024,
    roughnessMap: ashlarRough,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.22,
    metalness: 0.86,
  }));
  const exteriorIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf4ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.78,
  }));

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 无损重建开孔后墙：精准切出 4 扇尖拱霜窗 + 1 扇中央圆形玫瑰花窗，1:1 保留原雪瓷石墙 UV
  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallMinX = -26.0;
    const wallW = 52.0;
    const wallMinY = -0.4;
    const wallH = 11.6;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY + wallH);
    wallShape.lineTo(wallMinX, wallMinY + wallH);
    wallShape.closePath();

    const revealDepth = 0.56;
    const revealZ = BACK_WALL_Z - 0.26;
    const revThick = 0.09;

    for (let i = 0; i < FROST_WINDOWS.length; i++) {
      const ws = FROST_WINDOWS[i];
      // 与 near.js 中斜角哥特尖拱窗框（y=1.90, h=7.45, springRatio=0.78）严格同心内缩 0.03m，零角缝零穿帮
      const halfOpenW = 1.23;
      const x0 = ws.x - halfOpenW;
      const x1 = ws.x + halfOpenW;
      const yBot = 1.95;
      const ySpring = 7.71;
      const yApex = 9.08;
      const ctrlY = ySpring + (yApex - ySpring) * 0.62;

      // 尖拱哥特窗洞开孔（直立窗身 + 尖拱顶，完整透出雪峰蓝天且零肩缝）
      const winHole = new THREE.Path();
      winHole.moveTo(x0, yBot);
      winHole.lineTo(x0, ySpring);
      winHole.quadraticCurveTo(x0, ctrlY, ws.x, yApex);
      winHole.quadraticCurveTo(x1, ctrlY, x1, ySpring);
      winHole.lineTo(x1, yBot);
      winHole.closePath();
      wallShape.holes.push(winHole);

      // 厚石窗洞四壁内衬与尖拱内套（消除单面薄纸片穿帮）
      const jambH = ySpring - yBot;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revThick, jambH + 0.06, revealDepth));
      const sillGeo = tracker.geo(new THREE.BoxGeometry(halfOpenW * 2 + 0.18, revThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revThick * 0.45, (yBot + ySpring) * 0.5, revealZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revThick * 0.45, (yBot + ySpring) * 0.5, revealZ);
      const botRev = new THREE.Mesh(sillGeo, revealStoneMat);
      botRev.position.set(ws.x, yBot - revThick * 0.45, revealZ);

      // 尖拱石砌内券衬圈（ExtrudeGeometry 沿 Z 向延展 0.56m）
      const archRingShape = new THREE.Shape();
      const outW = halfOpenW + revThick;
      const outApex = yApex + revThick;
      const outCtrlY = ySpring + (outApex - ySpring) * 0.62;
      archRingShape.moveTo(-outW, ySpring);
      archRingShape.quadraticCurveTo(-outW, outCtrlY, 0, outApex);
      archRingShape.quadraticCurveTo(outW, outCtrlY, outW, ySpring);
      archRingShape.lineTo(halfOpenW, ySpring);
      archRingShape.quadraticCurveTo(halfOpenW, ctrlY, 0, yApex);
      archRingShape.quadraticCurveTo(-halfOpenW, ctrlY, -halfOpenW, ySpring);
      archRingShape.closePath();
      const soffitGeo = tracker.geo(new THREE.ExtrudeGeometry(archRingShape, {
        depth: revealDepth,
        bevelEnabled: false,
        curveSegments: 16,
      }));
      soffitGeo.translate(0, 0, -revealDepth * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(ws.x, 0, revealZ);

      // 深窗洞外侧冰银细窗格（赋予前后双层真实建筑视差）
      const outerV = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.055, yApex - yBot, 0.07)),
        revealStoneMat
      );
      outerV.position.set(ws.x, (yBot + yApex) * 0.5, BACK_WALL_Z - 0.36);

      const outerH1 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(halfOpenW * 2, 0.05, 0.07)),
        revealStoneMat
      );
      outerH1.position.set(ws.x, yBot + jambH * 0.48, BACK_WALL_Z - 0.36);

      const outerH2 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(halfOpenW * 2, 0.04, 0.08)),
        revealSilverMat
      );
      outerH2.position.set(ws.x, ySpring - 0.02, BACK_WALL_Z - 0.33);

      group.add(leftRev, rightRev, botRev, soffit, outerV, outerH1, outerH2);
    }

    // 中央哥特玫瑰花窗圆形透光开孔与深石圆筒内衬
    const roseHoleR = ROSE_WINDOW.radius - 0.07; // 1.88m
    const roseHole = new THREE.Path();
    roseHole.absarc(ROSE_WINDOW.x, ROSE_WINDOW.y, roseHoleR, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    const roseBarrelGeo = tracker.geo(
      new THREE.CylinderGeometry(roseHoleR, roseHoleR, revealDepth, 32, 1, true)
    );
    roseBarrelGeo.rotateX(Math.PI * 0.5);
    const roseBarrel = new THREE.Mesh(roseBarrelGeo, revealStoneMat);
    roseBarrel.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, revealZ);
    group.add(roseBarrel);

    const piercedWallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 18));
    remapWallUv(piercedWallGeo, wallMinX, wallW, wallMinY, wallH);
    // 复用 scenes/ice_class.js 原墙体材质（严禁交由 tracker.mat 销毁）
    const piercedWall = new THREE.Mesh(piercedWallGeo, found.backWall.material);
    piercedWall.position.set(0, 0, BACK_WALL_Z);
    piercedWall.receiveShadow = true;
    group.add(piercedWall);
  }

  // 1b. 将横穿 4 扇高窗下沿的 dadoRail(y=2.35) 拆分为 5 段避窗实心石腰线，彻底消除穿窗横梁瑕疵
  if (found.dadoRail) {
    hideTemporarily(found.dadoRail);
    const dadoSpans = [
      { x0: -26.0, x1: -16.84 },
      { x0: -14.16, x1: -10.84 },
      { x0: -8.16, x1: 8.16 },
      { x0: 10.84, x1: 14.16 },
      { x0: 16.84, x1: 26.0 },
    ];
    for (let i = 0; i < dadoSpans.length; i++) {
      const sp = dadoSpans[i];
      const seg = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(sp.x1 - sp.x0, 0.14, 0.22)),
        found.dadoRail.material
      );
      seg.position.set((sp.x0 + sp.x1) * 0.5, 2.35, -11.48);
      group.add(seg);
    }
  }

  // 1c. 将 4 扇霜窗与玫瑰花窗玻璃调整为半透凝霜琉璃，留存冰蓝彩璃光韵并清透映出窗外雪峰全景
  const translucentGlassMats = [];
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const mat = found.gothicPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.18;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentGlassMats.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  let roseGlassMat = null;
  if (found.roseDisc && found.roseDisc.material) {
    const mat = found.roseDisc.material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.36;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    roseGlassMat = mat;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外微弧雪峰全景画幅（assets/world3d/backdrops/ice_class_far.webp）
  //    几何校核：width=84, curveRadius=118 => thetaMax = 42/118 = 0.3559 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.3559)) * 118 = 7.40m；中心放 z = -23.5 =>
  //    弧端最前处 z = -16.10m < BACK_WALL_Z - 1.5 (-13.10m)，零穿墙、零漏边。
  //    高度 25.5m 抬高中心至 y = 8.45（覆盖 y∈[-4.30, +21.20]），精准对齐
  //    hero / far 镜头透过高窗与玫瑰花窗望出的视线区间，雪峰古堡与冰空清晰可赏、不沉底！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/ice_class_far.webp',
    fallbackType: 'academy',
    width: 84,
    height: 25.5,
    curveRadius: 118,
    fog: true,
    opacity: 1.0,
    tint: 0xf6fbff,
    edgeFade: false,
    emissiveIntensity: 0.68,
    parallax: 0.11,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 8.45, -23.5);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 3. 窗外 3D 立体视差景深：雪覆外窗檐冰棱、哥特外扶壁与低矮覆雪冷杉叶簇
  //    严格布置于 z ∈ [-12.6, -19.0]，高度压低至 y <= 2.55 绝不遮挡纯白雪峰与蓝天
  // ---------------------------------------------------------------------------
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'ice_class_exterior_alpine_far';
  group.add(exteriorGroup);

  const extStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9e6f5,
    bumpMap: ashlarBump,
    bumpScale: 0.025,
    roughness: 0.62,
    metalness: 0.05,
  }));
  const extSnowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.18,
    roughness: 0.68,
    metalness: 0.02,
  }));

  // 3a. 窗外连续雪覆石檐廊与剔透冰棱（z = -12.65 ~ -13.2，左右漫游产生强烈窗景视差）
  const extLedge = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(44.0, 0.34, 1.35)),
    extStoneMat
  );
  extLedge.position.set(0, 1.58, -12.85);
  const extLedgeSnow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(43.6, 0.14, 1.24)),
    extSnowCapMat
  );
  extLedgeSnow.position.set(0, 1.79, -12.88);
  exteriorGroup.add(extLedge, extLedgeSnow);

  // 窗间外侧哥特扶壁柱（置于窗间实墙后方 x = ±12.5, ±18.6，绝不遮挡窗洞视线）
  const buttressGeo = tracker.geo(new THREE.BoxGeometry(0.95, 10.6, 1.65));
  const buttressCapGeo = tracker.geo(new THREE.ConeGeometry(0.74, 1.45, 4));
  [-18.6, -12.5, 12.5, 18.6].forEach((bx) => {
    const bt = new THREE.Mesh(buttressGeo, extStoneMat);
    bt.position.set(bx, 5.2, -13.15);
    const cap = new THREE.Mesh(buttressCapGeo, extSnowCapMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.position.set(bx, 11.2, -13.15);
    exteriorGroup.add(bt, cap);
  });

  // 4 扇高窗外上檐垂挂细长晶莹冰棱（从窗内仰望极具极寒冬日静室氛围）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.52, 6));
  icicleGeo.rotateX(Math.PI);
  for (let i = 0; i < FROST_WINDOWS.length; i++) {
    const ws = FROST_WINDOWS[i];
    const icicleOffsets = [-0.92, -0.58, -0.22, 0.24, 0.62, 0.94];
    const ySpring = 7.71;
    const yApex = 9.08;
    const ctrlY = ySpring + (yApex - ySpring) * 0.62;
    for (let k = 0; k < icicleOffsets.length; k++) {
      const ox = icicleOffsets[k];
      const u = Math.min(0.98, Math.abs(ox) / 1.23);
      const t = Math.sqrt(Math.max(0, 1 - u));
      const oneMinusT = 1 - t;
      const archY = oneMinusT * oneMinusT * ySpring + 2 * oneMinusT * t * ctrlY + t * t * yApex;
      const lenScale = 0.64 + ((i * 5 + k * 3) % 5) * 0.16;
      const icicle = new THREE.Mesh(icicleGeo, exteriorIceMat);
      icicle.position.set(ws.x + ox, archY - 0.16 * lenScale, -12.18);
      icicle.scale.set(0.82, lenScale, 0.82);
      exteriorGroup.add(icicle);
    }
  }

  // 3b. 窗外低矮覆雪冷杉叶簇（采用高精 H.createLayeredFoliageCluster snowPine，零硬圆锥树！）
  //     严格控制梢顶于 y <= 2.55，轻衬窗底雪檐而不遮挡远景纯白雪峰与蓝天
  const extPineFoliage = [];
  const pineSpots = [
    { x: -17.6, z: -15.6, s: 0.92, seed: 21 },
    { x: -13.9, z: -16.2, s: 0.85, seed: 33 },
    { x: -11.2, z: -15.8, s: 0.88, seed: 47 },
    { x: -7.8, z: -16.1, s: 0.84, seed: 59 },
    { x: 7.9, z: -16.0, s: 0.84, seed: 71 },
    { x: 11.1, z: -15.8, s: 0.88, seed: 83 },
    { x: 14.0, z: -16.2, s: 0.86, seed: 95 },
    { x: 17.8, z: -15.6, s: 0.92, seed: 109 },
  ];
  for (let i = 0; i < pineSpots.length; i++) {
    const ps = pineSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: 2.35 * ps.s,
      height: 1.72 * ps.s,
      depth: 1.85 * ps.s,
      layers: isSoftware ? 5 : 7,
      color: 0xeaf5ff,
      swayAmp: 0.032,
      withShadow: false,
      seed: ps.seed,
    });
    cluster.position.set(ps.x, 0.88, ps.z);
    exteriorGroup.add(cluster);
    extPineFoliage.push(cluster);
  }

  // 3c. 窗外纯白雪峰冰雾飘带与高空极寒冷辉过渡光幕（z = -14.8，克制通透不遮雪峰，零每帧 GC）
  const glacialMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xdcf2ff) },
      uAuroraColor: { value: new THREE.Color(0x7dd3fc) },
      uMistOpacity: { value: 0.13 },
      uAuroraStrength: { value: 0.12 },
      uFrostBoost: { value: 0.0 },
      uLightning: { value: 0.0 },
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
      uniform vec3 uMistColor;
      uniform vec3 uAuroraColor;
      uniform float uMistOpacity;
      uniform float uAuroraStrength;
      uniform float uFrostBoost;
      uniform float uLightning;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        // 下半段：沿雪峰山谷舒缓流淌的乳白冰雾飘带
        float n1 = noise(vec2(vUv.x * 5.2 + uTime * 0.075, vUv.y * 3.1));
        float n2 = noise(vec2(vUv.x * 10.4 - uTime * 0.05 + 2.3, vUv.y * 5.5));
        float ribbon = smoothstep(0.24, 0.82, n1 * 0.66 + n2 * 0.34);
        float valleyBand = smoothstep(0.68, 0.08, vUv.y) * smoothstep(0.0, 0.16, vUv.y);
        float mistAlpha = ribbon * valleyBand * (uMistOpacity + uFrostBoost * 0.16);

        // 上半段：极寒冷辉与淡青雪空丝带（夜晚与深霜态自然流光）
        float curtain = sin(vUv.x * 11.0 + uTime * 0.24 + sin(vUv.y * 4.2 - uTime * 0.16));
        float auroraBand = smoothstep(0.45, 0.88, vUv.y) * (0.48 + 0.52 * curtain);
        float auroraAlpha = max(0.0, auroraBand) * (uAuroraStrength + uFrostBoost * 0.24);

        vec3 col = mix(uMistColor, uAuroraColor, clamp(auroraAlpha / max(0.001, mistAlpha + auroraAlpha), 0.0, 1.0));
        float alpha = clamp(mistAlpha + auroraAlpha, 0.0, 0.72);

        if (uLightning > 0.01) {
          col += vec3(0.86, 0.94, 1.0) * uLightning * 0.62;
          alpha = min(0.88, alpha + uLightning * 0.2);
        }

        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const glacialMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(58, 15.0)),
    glacialMistMat
  );
  glacialMistPlane.position.set(0, 6.2, -14.8);
  group.add(glacialMistPlane);

  // ---------------------------------------------------------------------------
  // 4. R7 体积光尘与窗外漂雪星尘：窗外微雪 + 窗外冰星尘 + 室内斜洒冰花微尘
  // ---------------------------------------------------------------------------
  const moteHandles = [];
  const moteScale = isSoftware ? 0.65 : 1.0;

  // 4a. 沿 4 扇澄蓝霜窗斜射静室的冰白×浅青×淡金体积光尘束
  for (let i = 0; i < FROST_WINDOWS.length; i++) {
    const ws = FROST_WINDOWS[i];
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(44 * moteScale),
      width: ws.w * 1.18,
      height: 6.2,
      depth: 3.8,
      colors: [0xf4faff, 0xbae6fd, 0x7dd3fc, 0xfff3cb],
      size: 21,
      opacity: 0.64,
      speed: 0.24,
      seed: 409 + i * 37,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.45,
      ws.y - 1.35,
      -8.25
    );
    beamMotes.group.rotation.set(0.42, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.64, kind: 'interior' });
  }

  // 4b. 中央哥特玫瑰花窗斜洒至寒晶棱镜上空的冰青淡金微尘束
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(52 * moteScale),
    width: 3.6,
    height: 6.4,
    depth: 4.2,
    colors: [0xf8fcff, 0xbae6fd, 0x93c5fd, 0xfff1c6],
    size: 23,
    opacity: 0.66,
    speed: 0.22,
    seed: 613,
  });
  roseMotes.group.position.set(0, 5.15, -7.85);
  roseMotes.group.rotation.set(0.46, 0, -0.06);
  group.add(roseMotes.group);
  moteHandles.push({ handle: roseMotes, baseOpacity: 0.66, kind: 'interior' });

  // 4c. 窗外远景极寒冰星尘（z = -15.8，映衬雪峰冰空与玫瑰花窗透景）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(115 * moteScale),
    width: 46,
    height: 11.4,
    depth: 3.8,
    colors: [0xf8fcff, 0xbae6fd, 0x7dd3fc, 0xe0e7ff],
    size: 25,
    opacity: 0.68,
    speed: 0.18,
    seed: 827,
  });
  extStarMotes.group.position.set(0, 6.4, -15.8);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.68, kind: 'exterior' });

  // 4d. 窗外飘雪粒子池（z ∈ [-13.6, -18.6]，零每帧分配）
  const snowCount = Math.round(160 * moteScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let rngState = 61209;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 46;
    snowPos[i3 + 1] = 0.6 + nextRand() * 11.6;
    snowPos[i3 + 2] = -13.6 - nextRand() * 5.0;
    snowVel[i3] = -0.24 - nextRand() * 0.28;
    snowVel[i3 + 1] = -0.38 - nextRand() * 0.48;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: glowTex,
    color: 0xeef8ff,
    size: 0.34,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // 4e. 4 扇高窗与玫瑰花窗内沿清冽霜辉晕光精灵（柔和衔接室内外明暗过渡）
  const winGlowSprites = [];
  for (let i = 0; i < FROST_WINDOWS.length; i++) {
    const ws = FROST_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xcbeeff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y + 0.35, -11.45);
    sp.scale.set(ws.w * 2.15, ws.h * 1.25, 1);
    group.add(sp);
    winGlowSprites.push({ mat: spMat, phase: i * 1.45, baseOp: 0.24 });
  }
  {
    const roseSpMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const roseSp = new THREE.Sprite(roseSpMat);
    roseSp.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, -11.46);
    roseSp.scale.set(ROSE_WINDOW.radius * 3.4, ROSE_WINDOW.radius * 3.4, 1);
    group.add(roseSp);
    winGlowSprites.push({ mat: roseSpMat, phase: 2.8, baseOp: 0.26 });
  }

  // ---------------------------------------------------------------------------
  // 5. 预分配零 GC 颜色缓存与帧更新（昼夜×天气×深霜态平滑联动）
  // ---------------------------------------------------------------------------
  const colMistDawn = new THREE.Color(0xe0f3ff);
  const colMistDusk = new THREE.Color(0xf6d8cf);
  const colMistNight = new THREE.Color(0x4b74b8);

  const colAuroraDawn = new THREE.Color(0x93d8ff);
  const colAuroraDusk = new THREE.Color(0xc4b5fd);
  const colAuroraNight = new THREE.Color(0x67e8f9);

  const colSnowIce = new THREE.Color(0xf0f9ff);
  const colSnowDusk = new THREE.Color(0xffe5d0);
  const colSnowNight = new THREE.Color(0xa5d8ff);

  const colWinDawn = new THREE.Color(0xdcf3ff);
  const colWinDusk = new THREE.Color(0xffdfc2);
  const colWinNight = new THREE.Color(0x7dd3fc);

  const colBackdropEmDawn = new THREE.Color(0xeaf5ff);
  const colBackdropEmDusk = new THREE.Color(0xffdfc8);
  const colBackdropEmNight = new THREE.Color(0x88b4f0);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function sampleDeepFrostMix() {
    if (found.frostOverlays.length > 0 && found.frostOverlays[0].material) {
      const op = found.frostOverlays[0].material.opacity || 0.48;
      return THREE.MathUtils.clamp((op - 0.56) / 0.34, 0, 1);
    }
    return 0;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;
    const frostMix = sampleDeepFrostMix();

    // 5a. 更新窗外雪峰弧幕（相机 X 视差 + 昼夜极寒冷辉色调融合）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -9.5, camMeta.maxX ?? 9.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpColA.copy(colBackdropEmDawn);
      if (dusk > 0.01) tmpColA.lerp(colBackdropEmDusk, dusk * 0.52);
      if (night > 0.01) tmpColA.lerp(colBackdropEmNight, night * 0.72);
      backdrop.material.emissive.copy(tmpColA);
      backdrop.material.emissiveIntensity =
        0.62 + sun * 0.24 + dusk * 0.14 + night * 0.20 + frostMix * 0.14 + lightning * 0.52;
    }

    // 5b. 同步高窗半透琉璃微调（深霜演练态微微加厚晶蓝透射感，平常极通透清晰赏雪峰）
    const targetPaneOp = 0.17 + frostMix * 0.14 + night * 0.04;
    for (let i = 0; i < translucentGlassMats.length; i++) {
      translucentGlassMats[i].opacity = targetPaneOp;
    }
    if (roseGlassMat) {
      roseGlassMat.opacity = 0.34 + frostMix * 0.12 + night * 0.06;
    }

    // 5c. 窗外冰雾飘带与高空极寒冷辉 Shader
    tmpColA.copy(colMistDawn);
    if (dusk > 0.01) tmpColA.lerp(colMistDusk, dusk * 0.58);
    if (night > 0.01) tmpColA.lerp(colMistNight, night * 0.8);

    tmpColB.copy(colAuroraDawn);
    if (dusk > 0.01) tmpColB.lerp(colAuroraDusk, dusk * 0.62);
    if (night > 0.01) tmpColB.lerp(colAuroraNight, night * 0.78);

    glacialMistMat.uniforms.uTime.value = elapsed;
    glacialMistMat.uniforms.uMistColor.value.copy(tmpColA);
    glacialMistMat.uniforms.uAuroraColor.value.copy(tmpColB);
    glacialMistMat.uniforms.uMistOpacity.value = 0.11 + fog * 0.26 + dusk * 0.05 + night * 0.07;
    glacialMistMat.uniforms.uAuroraStrength.value = 0.09 + night * 0.24 + dusk * 0.11;
    glacialMistMat.uniforms.uFrostBoost.value = frostMix;
    glacialMistMat.uniforms.uLightning.value = lightning;

    // 窗外覆雪冷杉叶簇随山风轻拂
    for (let i = 0; i < extPineFoliage.length; i++) {
      extPineFoliage[i].update(elapsed + i * 0.6, e);
    }

    // 5d. 窗外冰棱随深霜态微增寒晶折射辉光
    exteriorIceMat.emissiveIntensity = 0.20 + frostMix * 0.42 + night * 0.22 + lightning * 0.5;

    // 5e. 室内外体积光尘群
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          const extScale = 0.72 + night * 0.44 + dusk * 0.22 + sun * 0.16 + frostMix * 0.24;
          uOp.value = Math.min(0.95, item.baseOpacity * extScale);
        } else {
          uOp.value = Math.min(0.95, uOp.value * (1.0 + frostMix * 0.25));
        }
      }
    }

    // 5f. 窗外飘雪星尘更新（零 GC）
    tmpColA.copy(colSnowIce);
    if (dusk > 0.01) tmpColA.lerp(colSnowDusk, dusk * 0.42);
    if (night > 0.01) tmpColA.lerp(colSnowNight, night * 0.55);
    snowMat.color.copy(tmpColA);
    snowMat.opacity = Math.min(0.9, 0.52 + night * 0.2 + fog * 0.16 + frostMix * 0.16);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.3;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.26) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.65 + ph) * 0.08) * safeDt;

      if (y < 0.4) y = 12.1;
      else if (y > 12.3) y = 0.5;
      if (x < -23.5) x = 23.5;
      else if (x > 23.5) x = -23.5;
      if (z < -18.7) z = -13.6;
      else if (z > -13.55) z = -18.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5g. 窗沿霜辉精灵轻柔呼吸
    tmpColA.copy(colWinDawn);
    if (dusk > 0.01) tmpColA.lerp(colWinDusk, dusk * 0.65);
    if (night > 0.01) tmpColA.lerp(colWinNight, night * 0.72);
    const glowBoost = 0.85 + sun * 0.35 + dusk * 0.28 + night * 0.22 + frostMix * 0.42 + lightning * 0.85;
    for (let i = 0; i < winGlowSprites.length; i++) {
      const wg = winGlowSprites[i];
      const breathe = 0.9 + 0.1 * Math.sin(elapsed * 1.9 + wg.phase);
      wg.mat.color.copy(tmpColA);
      wg.mat.opacity = Math.min(0.68, wg.baseOp * glowBoost * breathe);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * js/world3d/layers/ice_class/near.js
 * Squad S6 近景框景、中景建筑精修与接触阴影层 — 圣阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 可逆精修替换：将 scenes/ice_class.js 中 16 枚硬圆锥吊灯烛焰替换为车制泪滴冰金晶焰+柔光晕，
 *    将 4 幅单面硬纸片挂旗替换为 3D 垂褶圣阿斯拉纹章旗（H.createDrapedFabricBanner），
 *    并隐藏高窗原粗直棂与圆环以免与斜角哥特窗肋穿模（dispose() 100% 复原）。
 * 2. R2 电影级前景冰晶棱柱与雪瓷石拱框景（z = 4.10 > walkBounds.maxZ + 0.5）：
 *    五跨连续斜角雪瓷哥特石拱（中央主跨净宽 10.4m，完整留空 hero/near/props/far 四机位视野）
 *    + 多面体凝霜冰棱柱群与银线框角，营造通透 HD-2D 移轴前景虚化。
 * 3. R3 中景静室立面解积木化：4 扇高窗斜角哥特窗框与四叶草窗肋、窗台滴水冰棱、中央玫瑰花窗石辐、
 *    PBR ashlar/marble 凹凸粗糙度护墙浮雕板与壁柱线脚、艾诺讲台雪瓷镶银雕花台沿。
 * 4. R4 清冽薄冰霜镜面（H.createWetPuddleMirror）、地毯银铜压条与全员静谧接触阴影扎根
 *    （八座研习台与座椅、艾诺讲台、寒晶棱镜、冰墙阵盘、测温柱、壁柱、窗根与霜晶底座全覆盖）。
 */

const BACK_WALL_Z = -11.6;
const WIN_XS = [-15.5, -9.5, 9.5, 15.5];
const PILASTER_XS = [-18.5, -12.6, -6.4, 6.4, 12.6, 18.5];
const SEAT_COORDS = [
  { x: -7.2, z: -4.6 },
  { x: -3.2, z: -4.6 },
  { x: 3.2, z: -4.6 },
  { x: 7.2, z: -4.6 },
  { x: -7.2, z: -7.4 },
  { x: -3.2, z: -7.4 },
  { x: 3.2, z: -7.4 },
  { x: 7.2, z: -7.4 },
];

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_class_layer_near';

  // dispose() 时 100% 无损恢复对 built.group 所做的任何可见性或挂载改动
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15,
    maxX: 15,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.10），同时完美契合穹顶拱高（y = 9.37m）
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.5, 4.1);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const safeTex = (fn) => { try { return fn(); } catch (_) { return null; } };
  const ashlarBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const ashlarRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  // =========================================================================
  // 共享雪瓷与冰银 PBR 材质库（全部由 tracker 统一释放）
  // =========================================================================
  const mats = {
    ashlarPorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      bumpMap: ashlarBump,
      bumpScale: 0.03,
      roughnessMap: ashlarRough,
      roughness: 0.6,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd5e3f3,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.54,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f6,
      bumpMap: cloneRepeatMap(ashlarBump, 16, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 16, 1),
      roughness: 0.62,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.24,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f6,
      bumpMap: marbleBump,
      bumpScale: 0.026,
      roughnessMap: marbleRough,
      roughness: 0.3,
      metalness: 0.08,
    })),
    frostSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a3f57,
      bumpMap: ashlarBump,
      bumpScale: 0.02,
      roughness: 0.5,
      metalness: 0.16,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1f,
      roughness: 0.44,
      metalness: 0.08,
    })),
    brushedSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2eeff,
      roughness: 0.18,
      metalness: 0.9,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ca82,
      roughness: 0.26,
      metalness: 0.88,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b6a52,
      roughness: 0.36,
      metalness: 0.82,
    })),
    crystalPrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xcff2ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.26,
      roughness: 0.05,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.82,
    })),
    crystalEdge: tracker.mat(new THREE.LineBasicMaterial({
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.72,
    })),
    icicleMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.18,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.76,
    })),
  };

  // 垂褶布料句柄（用于零 GC 轻风呼吸微摆）
  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 便捷接触阴影构建器
  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.008, rotY = 0, color = 0x101c2e } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 0. 可逆精修替换：消除既有吊灯硬圆锥烛焰、单面纸片挂旗与粗直窗棂（dispose 100% 还原）
  // =========================================================================
  const chandelierFlames = [];
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.025),
    new THREE.Vector2(0.036, 0.065),
    new THREE.Vector2(0.02, 0.115),
    new THREE.Vector2(0.006, 0.155),
    new THREE.Vector2(0.002, 0.172),
  ], 10));
  const teardropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff4cf,
    transparent: true,
    opacity: 0.94,
  }));
  const teardropCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f6ff,
    transparent: true,
    opacity: 0.85,
  }));

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const coneFlamesToUpgrade = [];
    const flatBannerParents = new Set();
    const crudeWindowPieces = [];

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // a) 吊灯硬圆锥火焰：ConeGeometry(0.045, 0.14, 6) 位于 y ≈ 7.48, z ≈ -4.4
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.radius || 0) - 0.045) < 0.01 &&
        Math.abs((params.height || 0) - 0.14) < 0.02 &&
        tmpWorld.y > 6.5 &&
        tmpWorld.y < 8.5
      ) {
        coneFlamesToUpgrade.push(obj);
        return;
      }

      // b) 后墙 4 幅单面硬纸片挂旗：PlaneGeometry(1.12, 2.55) at z ≈ -11.12
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 1.12) < 0.06 &&
        Math.abs((params.height || 0) - 2.55) < 0.08 &&
        Math.abs(tmpWorld.z - (-11.12)) < 0.25 &&
        obj.parent &&
        obj.parent !== built.group
      ) {
        flatBannerParents.add(obj.parent);
        return;
      }

      // c) 高窗内部原粗直立中棂 BoxGeometry(0.08, 6.1, 0.14) 与粗圆环 TorusGeometry(1.326, 0.16)
      if (
        Math.abs(tmpWorld.z - (-11.35)) < 0.3 &&
        tmpWorld.y > 3.5 &&
        tmpWorld.y < 9.0
      ) {
        if (
          gType === 'BoxGeometry' &&
          Math.abs((params.width || 0) - 0.08) < 0.02 &&
          Math.abs((params.height || 0) - 6.1) < 0.1
        ) {
          crudeWindowPieces.push(obj);
        } else if (
          gType === 'TorusGeometry' &&
          Math.abs((params.radius || 0) - 1.326) < 0.08 &&
          Math.abs((params.tube || 0) - 0.16) < 0.04
        ) {
          crudeWindowPieces.push(obj);
        }
      }
    });

    // 替换 16 枚硬圆锥烛焰为车制柔光冰金泪滴焰 + 光晕精灵（挂载于原吊灯父节点以跟随优雅微晃，dispose 完整卸载）
    for (let i = 0; i < coneFlamesToUpgrade.length; i++) {
      const cone = coneFlamesToUpgrade[i];
      hideTemporarily(cone);
      const parent = cone.parent;
      if (!parent) continue;

      const wrap = new THREE.Group();
      wrap.position.set(cone.position.x, cone.position.y - 0.06, cone.position.z);

      const outerFlame = new THREE.Mesh(teardropGeo, teardropMat);
      const innerCore = new THREE.Mesh(teardropGeo, teardropCoreMat);
      innerCore.scale.set(0.55, 0.52, 0.55);
      innerCore.position.y = 0.015;

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe9b6,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.08;
      halo.scale.set(0.52, 0.52, 1);

      const frostAuraMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const frostAura = new THREE.Sprite(frostAuraMat);
      frostAura.position.y = 0.08;
      frostAura.scale.set(0.86, 0.86, 1);

      wrap.add(outerFlame, innerCore, halo, frostAura);
      parent.add(wrap);
      restorers.push(() => { parent.remove(wrap); });
      chandelierFlames.push({ outerFlame, halo, haloMat, frostAuraMat, phase: i * 0.92 });
    }

    // 隐藏 4 幅单面纸片挂旗并在原位替换为 3D 垂褶圣阿斯拉纹章旗
    flatBannerParents.forEach((bp) => hideTemporarily(bp));

    // 隐藏将被斜角哥特窗框优雅替代的粗中棂与粗圆环
    for (let i = 0; i < crudeWindowPieces.length; i++) {
      hideTemporarily(crudeWindowPieces[i]);
    }
  }

  // =========================================================================
  // 1. R2 电影级前景冰晶棱柱与雪瓷石拱框景（z = frontArchZ = 4.10 > walkBounds.maxZ + 0.5）
  //    中央主跨净宽 10.4m（x ∈ [-5.20, +5.20]），精准留空中央通道与 hero/near/props/far 四机位视野，
  //    左右拱柱与凝霜冰棱柱群恰好落在 hero 画面外缘 8% 形成柔焦晶莹前景画框！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'ice_class_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -18.8, width: 4.16, fw: 0.48 },
    { x: -10.92, width: 10.4, fw: 0.52 },
    { x: 0.0, width: 10.4, fw: 0.52 },
    { x: 10.92, width: 10.4, fw: 0.52 },
    { x: 18.8, width: 4.16, fw: 0.48 },
  ];

  frontArchSpecs.forEach((spec) => {
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 9.15,
      frameWidth: spec.fw,
      depth: 0.52,
      springRatio: 0.66,
      color: 0xe6f0fa,
      accentColor: 0xd8ecff,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 双联石柱接缝处雪瓷大理石线脚、银霜柱头、拱肩冰星饰徽与无缝穹顶檐口
  const coupledPierXs = [-16.38, -5.46, 5.46, 16.38];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 6.0, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.26, 0.84));
  const seamSilverBandGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.065, 0.88));
  const spandrelStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));

  coupledPierXs.forEach((px) => {
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 3.0, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.ashlarTrim);
    cap.position.set(px, 6.04, frontArchZ);
    const silverBand = new THREE.Mesh(seamSilverBandGeo, mats.brushedSilver);
    silverBand.position.set(px, 6.2, frontArchZ);
    const star = new THREE.Mesh(spandrelStarGeo, mats.crystalPrism);
    star.position.set(px, 8.28, frontArchZ + 0.36);
    star.scale.set(0.88, 1.42, 0.46);
    const starRim = new THREE.Mesh(spandrelStarGeo, mats.brushedSilver);
    starRim.position.set(px, 8.28, frontArchZ + 0.3);
    starRim.scale.set(1.12, 1.65, 0.25);
    fgGroup.add(shaft, base, cap, silverBand, star, starRim);
  });

  // 前景顶部连续雪瓷拱肩檐口横带（严丝合缝衔接 z = 4.10 处的 y = 9.37 穹顶弧面）
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.2, 0.34, 0.76)), mats.ashlarFrieze);
  fgCornice.position.set(0, 9.22, frontArchZ);
  const fgSilverFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.4, 0.065, 0.82)), mats.brushedSilver);
  fgSilverFillet.position.set(0, 9.04, frontArchZ);
  fgGroup.add(fgCornice, fgSilverFillet);

  // 前景多面体凝霜冰晶棱柱簇 + 银线角框（精准落于中央与翼跨柱脚，绝不侵占 |x| < 4.78 中央通道）
  const fgCrystalClusters = [];
  const fgPrismPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.52, 0.38, 8));
  const fgPrismRimGeo = tracker.geo(new THREE.TorusGeometry(0.43, 0.022, 8, 20));
  fgPrismRimGeo.rotateX(Math.PI * 0.5);

  function buildForegroundCrystalSpireGroup(inwardDir) {
    const cg = new THREE.Group();
    const plinth = new THREE.Mesh(fgPrismPlinthGeo, mats.marblePlinth);
    plinth.position.y = 0.19;
    const rim = new THREE.Mesh(fgPrismRimGeo, mats.brushedSilver);
    rim.position.y = 0.38;
    cg.add(plinth, rim);

    // 5 根错落有致的六角斜切冰晶棱柱（带锐利晶棱 EdgesGeometry 高光）
    const spireDefs = [
      { ox: 0.0, oz: 0.0, r: 0.15, h: 1.72, rx: 0.06, rz: -inwardDir * 0.09 },
      { ox: inwardDir * 0.19, oz: 0.08, r: 0.11, h: 1.24, rx: 0.14, rz: -inwardDir * 0.24 },
      { ox: -inwardDir * 0.15, oz: 0.14, r: 0.10, h: 1.08, rx: 0.18, rz: inwardDir * 0.14 },
      { ox: inwardDir * 0.14, oz: -0.14, r: 0.095, h: 0.96, rx: -0.14, rz: -inwardDir * 0.18 },
      { ox: inwardDir * 0.28, oz: 0.02, r: 0.075, h: 0.72, rx: 0.08, rz: -inwardDir * 0.36 },
    ];
    for (let i = 0; i < spireDefs.length; i++) {
      const sd = spireDefs[i];
      const sub = new THREE.Group();
      sub.position.set(sd.ox, 0.36, sd.oz);
      sub.rotation.set(sd.rx, i * 0.55, sd.rz);

      const shaftH = sd.h * 0.74;
      const tipH = sd.h * 0.26;
      const shaftGeo = tracker.geo(new THREE.CylinderGeometry(sd.r * 0.72, sd.r * 1.06, shaftH, 6));
      const tipGeo = tracker.geo(new THREE.ConeGeometry(sd.r * 0.72, tipH, 6));
      const shaft = new THREE.Mesh(shaftGeo, mats.crystalPrism);
      shaft.position.y = shaftH * 0.5;
      const tip = new THREE.Mesh(tipGeo, mats.crystalPrism);
      tip.position.y = shaftH + tipH * 0.5;

      const edges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(shaftGeo)), mats.crystalEdge);
      edges.position.y = shaftH * 0.5;

      sub.add(shaft, tip, edges);
      cg.add(sub);
    }

    // 棱柱群柔和冷蓝晕光精灵
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(inwardDir * 0.08, 1.18, 0.08);
    halo.scale.set(1.65, 2.25, 1);
    cg.add(halo);
    fgCrystalClusters.push({ group: cg, haloMat, phase: inwardDir * 1.3 });

    return cg;
  }

  [
    { x: -5.14, dir: 1 },
    { x: 5.14, dir: -1 },
    { x: -16.06, dir: 1 },
    { x: 16.06, dir: -1 },
  ].forEach((cs) => {
    const spireCluster = buildForegroundCrystalSpireGroup(cs.dir);
    spireCluster.position.set(cs.x, 0, frontArchZ - 0.14);
    fgGroup.add(spireCluster);
    addContactShadow(cs.x, frontArchZ - 0.14, 1.28, 1.28, 0.42, { shape: 'oval', y: 0.008 });
  });

  // 前景拱肩上缘银线框角与悬垂六角冰晶吊坠（丰富中央拱门左右上角晶莹框景）
  const dropGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  dropGeo.scale(0.62, 1.85, 0.62);
  [-1, 1].forEach((side) => {
    const cornerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 5.06, 5.95, frontArchZ - 0.28),
      new THREE.Vector3(side * 4.76, 6.45, frontArchZ - 0.26),
      new THREE.Vector3(side * 4.18, 7.12, frontArchZ - 0.26),
      new THREE.Vector3(side * 3.25, 7.75, frontArchZ - 0.28),
    ]);
    const silverArc = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(cornerCurve, 18, 0.022, 8, false)),
      mats.brushedSilver
    );
    fgGroup.add(silverArc);

    [
      [side * 4.78, 6.18, 0.85],
      [side * 4.46, 6.62, 1.05],
      [side * 4.02, 7.04, 0.92],
    ].forEach(([dx, dy, sc]) => {
      const drop = new THREE.Mesh(dropGeo, mats.crystalPrism);
      drop.position.set(dx, dy, frontArchZ - 0.26);
      drop.scale.setScalar(sc);
      fgGroup.add(drop);
    });
  });

  // 前景侧跨冰蓝银边垂坠窄帷幕（严格位于中央拱柱外侧 |x| >= 6.08，绝不侵占中央视野）
  const fgCurtainConfigs = [
    { x: -17.05, w: 0.88, phase: 0.5 },
    { x: -6.12, w: 0.88, phase: 1.7 },
    { x: 6.12, w: 0.88, phase: 2.9 },
    { x: 17.05, w: 0.88, phase: 4.1 },
  ];
  const fgCurtainZ = frontArchZ - 0.48;
  fgCurtainConfigs.forEach((cc) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.2,
      primaryColor: '#1a4594',
      accentColor: '#d8efff',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.12,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.05, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.55);
  });

  // =========================================================================
  // 2. R3 中景静室立面解积木化：哥特尖拱霜窗肋、玫瑰花窗石辐、护墙浮雕、壁柱与讲台雕花
  // =========================================================================
  const facadeGroup = new THREE.Group();
  facadeGroup.name = 'ice_class_near_midground_facade';
  group.add(facadeGroup);

  // 2a. 4 扇哥特霜花高窗增补斜角哥特尖拱窗框、四叶草石肋与冰晶滴水窗台
  const sillIcicleGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.22, 5));
  sillIcicleGeo.rotateX(Math.PI);

  WIN_XS.forEach((wx, wIdx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.52,
      height: 7.45,
      frameWidth: 0.22,
      depth: 0.22,
      springRatio: 0.78,
      color: 0xe6f0fa,
      accentColor: 0xd8ecff,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.9, -11.22);
    facadeGroup.add(winArch);

    // 多阶雕花雪瓷窗台托檐与银霜滴水线
    const sillUpper = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.32, 0.12, 0.52)),
      mats.marbleRelief
    );
    sillUpper.position.set(wx, 1.88, -11.2);
    const sillLower = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.16, 0.1, 0.42)),
      mats.ashlarTrim
    );
    sillLower.position.set(wx, 1.77, -11.24);
    const sillSilver = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.36, 0.032, 0.55)),
      mats.brushedSilver
    );
    sillSilver.position.set(wx, 1.95, -11.19);
    facadeGroup.add(sillUpper, sillLower, sillSilver);

    // 窗台下沿细密晶莹冰晶滴水线（7 枚错落微冰棱）
    for (let k = -3; k <= 3; k++) {
      const ic = new THREE.Mesh(sillIcicleGeo, mats.icicleMat);
      const lenSc = 0.62 + ((wIdx * 3 + Math.abs(k) * 2) % 4) * 0.22;
      ic.position.set(wx + k * 0.42, 1.72 - 0.09 * lenSc, -11.02);
      ic.scale.set(0.85, lenSc, 0.85);
      facadeGroup.add(ic);
    }
  });

  // 2b. 中央哥特冰蓝玫瑰花窗（x = 0, y = 7.65, z = -11.22）立体石环与 12 道冰银花窗辐肋
  const roseStoneGroup = new THREE.Group();
  roseStoneGroup.position.set(0, 7.65, -11.2);
  const roseOuterRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.04, 0.18, 12, 40)),
    mats.ashlarPorcelain
  );
  const roseInnerRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.12, 0.065, 10, 32)),
    mats.marbleRelief
  );
  const roseSilverFillet = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.94, 0.032, 8, 40)),
    mats.brushedSilver
  );
  roseSilverFillet.position.z = 0.1;
  const roseCenterBoss = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.24, 0)),
    mats.crystalPrism
  );
  roseCenterBoss.scale.set(1.0, 1.0, 0.55);
  roseCenterBoss.position.z = 0.06;
  roseStoneGroup.add(roseOuterRing, roseInnerRing, roseSilverFillet, roseCenterBoss);

  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 1.88, 6));
  const foilGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.026, 6, 14));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sp = new THREE.Mesh(spokeGeo, mats.ashlarTrim);
    sp.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0.02);
    sp.rotation.z = a + Math.PI * 0.5;
    roseStoneGroup.add(sp);
    if (i % 2 === 0) {
      const foil = new THREE.Mesh(foilGeo, mats.brushedSilver);
      foil.position.set(Math.cos(a) * 1.54, Math.sin(a) * 1.54, 0.04);
      roseStoneGroup.add(foil);
    }
  }
  facadeGroup.add(roseStoneGroup);

  // 2c. 后墙 PBR marble/ashlar 护墙浮雕镶板、6 根壁柱精修线脚与上檐哥特石雕齿饰
  const dadoPanels = [
    { x: -21.2, w: 3.1, y: 1.24, h: 1.54 },
    { x: -15.5, w: 2.8, y: 1.04, h: 1.12 },
    { x: -12.6, w: 1.9, y: 1.24, h: 1.54 },
    { x: -9.5, w: 2.8, y: 1.04, h: 1.12 },
    { x: -5.0, w: 1.85, y: 1.24, h: 1.54 },
    { x: 5.0, w: 1.85, y: 1.24, h: 1.54 },
    { x: 9.5, w: 2.8, y: 1.04, h: 1.12 },
    { x: 12.6, w: 1.9, y: 1.24, h: 1.54 },
    { x: 15.5, w: 2.8, y: 1.04, h: 1.12 },
    { x: 21.2, w: 3.1, y: 1.24, h: 1.54 },
  ];
  const dadoStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));

  dadoPanels.forEach((dp) => {
    const outer = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dp.w, dp.h, 0.055)),
      mats.marblePlinth
    );
    outer.position.set(dp.x, dp.y, -11.55);
    const inner = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dp.w - 0.22, dp.h - 0.22, 0.072)),
      mats.marbleRelief
    );
    inner.position.set(dp.x, dp.y, -11.54);
    facadeGroup.add(outer, inner);

    const hx = (dp.w - 0.34) * 0.5;
    const hy = (dp.h - 0.34) * 0.5;
    [[-hx, hy], [hx, hy], [-hx, -hy], [hx, -hy]].forEach(([ox, oy]) => {
      const stud = new THREE.Mesh(dadoStudGeo, mats.brushedSilver);
      stud.position.set(dp.x + ox, dp.y + oy, -11.495);
      facadeGroup.add(stud);
    });
  });

  // 6 根后墙壁柱增补八角大理石柱脚台沿、两侧凹槽细石肋、冰银束环与石雕托架
  const pilBaseGeo = tracker.geo(new THREE.BoxGeometry(1.06, 0.16, 1.04));
  const pilRibGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.06, 7.1, 8));
  const pilSilverRingGeo = tracker.geo(new THREE.TorusGeometry(0.36, 0.026, 8, 16));
  pilSilverRingGeo.rotateX(Math.PI * 0.5);
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.36, 0.98));

  PILASTER_XS.forEach((px) => {
    const baseCollar = new THREE.Mesh(pilBaseGeo, mats.marblePlinth);
    baseCollar.position.set(px, 0.08, -11.18);
    const ribL = new THREE.Mesh(pilRibGeo, mats.ashlarPorcelain);
    ribL.position.set(px - 0.26, 3.85, -11.08);
    const ribR = new THREE.Mesh(pilRibGeo, mats.ashlarPorcelain);
    ribR.position.set(px + 0.26, 3.85, -11.08);
    const midRing = new THREE.Mesh(pilSilverRingGeo, mats.brushedSilver);
    midRing.position.set(px, 2.38, -11.24);
    const topRing = new THREE.Mesh(pilSilverRingGeo, mats.brushedSilver);
    topRing.position.set(px, 7.42, -11.24);
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.ashlarTrim);
    corbel.position.set(px, 7.82, -11.18);
    facadeGroup.add(baseCollar, ribL, ribR, midRing, topRing, corbel);
  });

  // 后墙顶檐下方连续哥特石雕齿饰（InstancedMesh 单批次高效渲染）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.2));
    const dentilXs = [];
    for (let dx = -24.8; dx <= 24.8; dx += 0.62) dentilXs.push(dx);
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 10.36, -11.28);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    const upperSilverLine = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(50.8, 0.045, 0.44)),
      mats.brushedSilver
    );
    upperSilverLine.position.set(0, 10.46, -11.34);
    facadeGroup.add(dentilInst, upperSilverLine);
  }

  // 2d. 魔导黑板（x = 0, y = 3.4, z = -11.32）雕花顶冠檐饰与四角霜银徽钉
  const boardCrown = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.92, 0.16, 0.28)),
    mats.walnutTrim
  );
  boardCrown.position.set(0, 5.22, -11.28);
  const boardSilverTrim = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.96, 0.04, 0.3)),
    mats.brushedSilver
  );
  boardSilverTrim.position.set(0, 5.14, -11.26);
  const boardCenterCrest = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.16, 0)),
    mats.crystalPrism
  );
  boardCenterCrest.scale.set(1.2, 0.85, 0.45);
  boardCenterCrest.position.set(0, 5.36, -11.22);
  facadeGroup.add(boardCrown, boardSilverTrim, boardCenterCrest);

  const boardStudGeo = tracker.geo(new THREE.CylinderGeometry(0.06, 0.068, 0.04, 8));
  boardStudGeo.rotateX(Math.PI * 0.5);
  [[-3.68, 5.02], [3.68, 5.02], [-3.68, 1.78], [3.68, 1.78]].forEach(([bx, by]) => {
    const st = new THREE.Mesh(boardStudGeo, mats.brushedSilver);
    st.position.set(bx, by, -11.22);
    facadeGroup.add(st);
  });

  // 2e. 艾诺讲台（x = -3.8, z = -3.2）雪瓷镶银雕花台沿与棱柱饰边精修
  const lecUpgrade = new THREE.Group();
  lecUpgrade.position.set(-3.8, 0, -3.2);

  // 两级雪瓷台阶包边与银霜压沿
  const lecStepTrim = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.78, 0.045, 1.3)),
    mats.marbleRelief
  );
  lecStepTrim.position.y = 0.162;
  const lecStepSilver = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.8, 0.02, 1.32)),
    mats.brushedSilver
  );
  lecStepSilver.position.y = 0.185;
  // 讲台正面雪瓷雕花框与四角银霜细柱
  const lecApronSlab = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.24, 0.12, 0.78)),
    mats.marblePlinth
  );
  lecApronSlab.position.y = 0.24;
  const lecUpperCollar = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.28, 0.1, 0.8)),
    mats.marbleRelief
  );
  lecUpperCollar.position.y = 1.12;
  const lecUpperSilver = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.3, 0.025, 0.82)),
    mats.brushedSilver
  );
  lecUpperSilver.position.y = 1.17;
  // 讲台正面中央六角冰晶纹章浮雕饰盘
  const lecCrestRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 8, 6)),
    mats.brushedSilver
  );
  lecCrestRing.position.set(0, 0.98, 0.44);
  const lecCrestGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.075, 0)),
    mats.crystalPrism
  );
  lecCrestGem.scale.set(0.9, 1.25, 0.45);
  lecCrestGem.position.set(0, 0.98, 0.45);
  lecUpgrade.add(lecStepTrim, lecStepSilver, lecApronSlab, lecUpperCollar, lecUpperSilver, lecCrestRing, lecCrestGem);

  // 讲台四角竖向雪瓷镶银细角柱
  const lecCornerGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.92, 8));
  [[-0.58, -0.35], [0.58, -0.35], [-0.58, 0.35], [0.58, 0.35]].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(lecCornerGeo, mats.marbleRelief);
    col.position.set(cx, 0.68, cz);
    lecUpgrade.add(col);
  });
  facadeGroup.add(lecUpgrade);

  // 2f. 左右侧廊屏风石墙（x = ±15.65）雪瓷护墙线条与基座托条（消除硬方块侧墙感）
  const sideButtressTrims = [
    { x: -15.4, z: -3.35, d: 1.34 },
    { x: -15.4, z: 2.95, d: 1.08 },
    { x: 15.4, z: -1.95, d: 2.08 },
    { x: 15.4, z: 2.45, d: 1.46 },
  ];
  sideButtressTrims.forEach((sb) => {
    const sideDir = sb.x < 0 ? 1 : -1;
    const panel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.06, 2.2, sb.d - 0.24)),
      mats.marbleRelief
    );
    panel.position.set(sb.x + sideDir * 0.01, 1.45, sb.z);
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.18, 0.22, sb.d + 0.06)),
      mats.marblePlinth
    );
    plinth.position.set(sb.x + sideDir * 0.04, 0.11, sb.z);
    const capTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.22, 0.08, sb.d + 0.12)),
      mats.brushedSilver
    );
    capTrim.position.set(sb.x + sideDir * 0.04, 5.06, sb.z);
    facadeGroup.add(panel, plinth, capTrim);
  });

  // =========================================================================
  // 3. R6 圣阿斯拉冰蓝银霜纹章挂毯与垂褶锦旗（H.createDrapedFabricBanner, emblem: 'crystal'）
  //    ① 原位高精替换后墙 4 幅单面挂旗；② 补充东西侧廊实体石墙与前景外跨高处仪仗旗
  // =========================================================================
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'ice_class_near_frost_banners';
  group.add(tapestryGroup);

  const bannerSpecs = [
    // 后墙 4 幅高精替代挂旗（与原位 [-21.2, -5.0, 5.0, 21.2] 完全对齐）
    { x: -21.2, y: 6.02, z: -11.08, rotY: 0, style: 'banner', w: 1.24, h: 2.66, pleats: 3, fold: 0.075, phase: 0.3 },
    { x: -5.0, y: 6.02, z: -11.08, rotY: 0, style: 'banner', w: 1.22, h: 2.62, pleats: 3, fold: 0.075, phase: 1.4 },
    { x: 5.0, y: 6.02, z: -11.08, rotY: 0, style: 'banner', w: 1.22, h: 2.62, pleats: 3, fold: 0.075, phase: 2.5 },
    { x: 21.2, y: 6.02, z: -11.08, rotY: 0, style: 'banner', w: 1.24, h: 2.66, pleats: 3, fold: 0.075, phase: 3.6 },
    // 左右侧廊实墙挂毯（面向教室中央，完美避让左右 3 处侧门）
    { x: -15.26, y: 3.42, z: -3.35, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.06, h: 2.48, pleats: 4, fold: 0.065, phase: 0.9 },
    { x: 15.26, y: 3.42, z: -1.95, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.32, h: 2.58, pleats: 4, fold: 0.07, phase: 2.1 },
    // 前景外双联石柱高处仪仗冰霜旗
    { x: -16.38, y: 6.38, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.74, h: 2.02, pleats: 3, fold: 0.058, phase: 1.1 },
    { x: 16.38, y: 6.38, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.74, h: 2.02, pleats: 3, fold: 0.058, phase: 3.2 },
  ];

  bannerSpecs.forEach((bs) => {
    const b = H.createDrapedFabricBanner(tracker, {
      style: bs.style,
      width: bs.w,
      height: bs.h,
      primaryColor: '#1a4999',
      accentColor: '#d8efff',
      emblem: 'crystal',
      pleats: bs.pleats,
      foldDepth: bs.fold,
      swallowtail: bs.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    b.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) b.rotation.y = bs.rotY;
    tapestryGroup.add(b);
    registerFabric(b, bs.phase, bs.style === 'tapestry' ? 0.36 : 0.55);
  });

  // =========================================================================
  // 4. R4 清冽薄冰霜镜面（H.createWetPuddleMirror）+ 地毯银铜压条 + 全员接触阴影扎根
  // =========================================================================
  const frostMirrors = [];
  const mirrorSpecs = [
    // 四扇高窗落光区的薄霜冰镜反光面（严避长毯与座位腿）
    { x: -9.5, z: -9.35, rx: 1.65, rz: 1.05, op: 0.34, seed: 11 },
    { x: 9.5, z: -9.35, rx: 1.65, rz: 1.05, op: 0.34, seed: 23 },
    { x: -11.4, z: -5.8, rx: 1.45, rz: 0.95, op: 0.32, seed: 37 },
    { x: 11.4, z: -5.8, rx: 1.45, rz: 0.95, op: 0.32, seed: 49 },
    // 测温水晶柱四周的极寒凝霜镜面
    { x: 10.6, z: -3.0, rx: 1.55, rz: 1.25, op: 0.38, seed: 61 },
    // 前排步道外缘雪瓷砖上的细微霜华镜面（props / hero 镜头可赏柔和冷青倒影）
    { x: -6.1, z: 1.98, rx: 1.42, rz: 0.62, op: 0.3, seed: 73 },
    { x: 6.1, z: 1.98, rx: 1.42, rz: 0.62, op: 0.3, seed: 89 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: 0xbce6ff,
      opacity: ms.op,
      seed: ms.seed,
      ripples: false,
      alwaysRipple: false,
      y: 0.011,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    frostMirrors.push(m);
  }

  // 4b. 步行带长毯（z = 0.35, w = 26.5, d = 1.85）与中轴毯（x = 0, w = 2.5, d = 11.4）低矮银铜压条
  const rodGroup = new THREE.Group();
  rodGroup.name = 'ice_class_near_carpet_trim_rods';
  group.add(rodGroup);

  const walkRodXs = [-13.1, -9.6, -6.2, -2.8, 2.8, 6.2, 9.6, 13.1];
  const walkBarGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.94, 8));
  walkBarGeo.rotateX(Math.PI * 0.5);
  const walkBarInst = new THREE.InstancedMesh(walkBarGeo, mats.brushedSilver, walkRodXs.length);

  const finialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.024, 0.014),
    new THREE.Vector2(0.032, 0.036),
    new THREE.Vector2(0.016, 0.072),
    new THREE.Vector2(0.002, 0.092),
  ], 8));
  const clampGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.02, 0.1));

  const aisleRodZs = [-10.55, -8.2, -5.8, -1.65];
  const aisleBarGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.58, 8));
  aisleBarGeo.rotateZ(Math.PI * 0.5);
  const aisleBarInst = new THREE.InstancedMesh(aisleBarGeo, mats.brushedSilver, aisleRodZs.length);

  const totalEnds = (walkRodXs.length + aisleRodZs.length) * 2;
  const clampInst = new THREE.InstancedMesh(clampGeo, mats.antiqueBronze, totalEnds);
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, totalEnds);

  const dummy = new THREE.Object3D();
  let endIdx = 0;

  for (let i = 0; i < walkRodXs.length; i++) {
    const rx = walkRodXs[i];
    dummy.position.set(rx, 0.028, 0.35);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    walkBarInst.setMatrixAt(i, dummy.matrix);

    [-1, 1].forEach((side) => {
      const cz = 0.35 + side * 0.96;
      dummy.position.set(rx, 0.014, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      clampInst.setMatrixAt(endIdx, dummy.matrix);

      dummy.position.set(rx, 0.028, cz + side * 0.04);
      dummy.rotation.set(side * Math.PI * 0.5, 0, 0);
      dummy.updateMatrix();
      finialInst.setMatrixAt(endIdx, dummy.matrix);
      endIdx++;
    });
  }

  for (let i = 0; i < aisleRodZs.length; i++) {
    const rz = aisleRodZs[i];
    dummy.position.set(0, 0.029, rz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    aisleBarInst.setMatrixAt(i, dummy.matrix);

    [-1, 1].forEach((side) => {
      const cx = side * 1.28;
      dummy.position.set(cx, 0.014, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      clampInst.setMatrixAt(endIdx, dummy.matrix);

      dummy.position.set(cx + side * 0.04, 0.029, rz);
      dummy.rotation.set(0, 0, -side * Math.PI * 0.5);
      dummy.updateMatrix();
      finialInst.setMatrixAt(endIdx, dummy.matrix);
      endIdx++;
    });
  }

  walkBarInst.instanceMatrix.needsUpdate = true;
  aisleBarInst.instanceMatrix.needsUpdate = true;
  clampInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  rodGroup.add(walkBarInst, aisleBarInst, clampInst, finialInst);

  // 4c. 全员接触阴影扎根（H.createContactShadowDecal）：彻底消除一切悬浮感！
  // ① 八座雪瓷研习台与八张配套座椅（主桌软影 + 座椅咬地影）
  SEAT_COORDS.forEach((seat) => {
    addContactShadow(seat.x, seat.z, 1.92, 1.18, 0.44, { shape: 'rect', y: 0.008 });
    addContactShadow(seat.x, seat.z - 0.58, 0.88, 0.88, 0.38, { shape: 'oval', y: 0.009 });
  });

  // ② 艾诺导师寒冰讲台（外层台阶软影 + 核心咬地影）
  addContactShadow(-3.8, -3.2, 2.22, 1.7, 0.48, { shape: 'rect', y: 0.008 });
  addContactShadow(-3.8, -3.2, 1.56, 1.08, 0.32, { shape: 'rect', y: 0.01 });

  // ③ 中央寒冰棱镜仪、共鸣门双柱、生根之冰演练阵盘、右侧测温水晶柱
  addContactShadow(0.0, -3.2, 2.32, 2.32, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(-1.92, -2.55, 0.96, 0.96, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(1.92, -2.55, 0.96, 0.96, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(5.4, -2.65, 4.58, 4.58, 0.34, { shape: 'oval', y: 0.007 });
  addContactShadow(10.6, -3.0, 1.72, 1.72, 0.44, { shape: 'oval', y: 0.009 });

  // ④ 6 根后墙壁柱与后墙根 / 窗下墙脚柔和连续影带
  PILASTER_XS.forEach((px) => {
    addContactShadow(px, -11.08, 1.44, 1.18, 0.44, { shape: 'rect', y: 0.008 });
  });
  for (let i = 0; i < 7; i++) {
    const segX = -19.5 + i * 6.5;
    addContactShadow(segX, -11.24, 6.8, 0.62, 0.3, { shape: 'rect', y: 0.007 });
  }

  // ⑤ 6 处墙角霜晶簇底座接触阴影
  [
    [-14.6, -10.2, 1.85],
    [14.6, -10.2, 1.9],
    [-14.8, 2.35, 1.28],
    [14.8, 2.25, 1.36],
    [-19.8, -9.8, 2.15],
    [19.8, -9.8, 2.15],
  ].forEach(([cx, cz, sz]) => {
    addContactShadow(cx, cz, sz, sz, 0.42, { shape: 'oval', y: 0.008 });
  });

  // ⑥ 左右两侧书架、4 处侧门与扶壁墙根、前景石柱与长毯两侧细微咬地影
  addContactShadow(-23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, 1.2, 0.92, 2.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, -1.4, 0.92, 2.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(15.25, 0.4, 0.92, 2.75, 0.36, { shape: 'rect', y: 0.008 });
  [-21.4, -16.38, -5.46, 5.46, 16.38, 21.4].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.76, 1.24, 0.44, { shape: 'rect', y: 0.008 });
  });

  // 步行带长毯两侧柔和咬地影带
  for (let i = 0; i < 4; i++) {
    const sx = -9.9 + i * 6.6;
    addContactShadow(sx, -0.62, 6.8, 0.32, 0.24, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, 1.32, 6.8, 0.32, 0.24, { shape: 'rect', y: 0.007 });
  }

  // =========================================================================
  // 5. 零 GC 帧更新：挂毯极轻呼吸、吊灯晶焰微颤、冰镜昼夜色调与前景冰棱柔光
  // =========================================================================
  const draftEnv = { windStrength: 0.18 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;

    // 5a. 垂褶布料轻柔呼吸（软渲染下隔帧交替更新顶点）
    const fn = swayingFabrics.length;
    if (fn > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < fn; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 5b. 吊灯车制泪滴冰金晶焰呼吸微颤
    const lampLevel = 0.72 + dusk * 0.36 + night * 0.52;
    for (let i = 0; i < chandelierFlames.length; i++) {
      const fl = chandelierFlames[i];
      const pulse = 0.9 + 0.12 * Math.sin(elapsed * 7.6 + fl.phase) + 0.04 * Math.cos(elapsed * 13.2 + fl.phase);
      fl.outerFlame.scale.set(0.95 + 0.06 * Math.cos(elapsed * 6.4 + fl.phase), pulse * lampLevel, 0.95 + 0.06 * Math.sin(elapsed * 5.8 + fl.phase));
      fl.haloMat.opacity = Math.min(0.88, 0.44 * lampLevel * pulse);
      const hs = 0.48 + 0.08 * pulse;
      fl.halo.scale.set(hs, hs, 1);
      fl.frostAuraMat.opacity = Math.min(0.45, (0.18 + night * 0.16) * pulse);
    }

    // 5c. 前景冰棱柱群柔和冷蓝折射呼吸
    const crysBase = 0.22 + night * 0.22 + dusk * 0.08;
    mats.crystalPrism.emissiveIntensity = crysBase + 0.05 * Math.sin(elapsed * 1.65);
    for (let i = 0; i < fgCrystalClusters.length; i++) {
      const fc = fgCrystalClusters[i];
      fc.haloMat.opacity = Math.min(0.55, (0.2 + night * 0.18) * (0.9 + 0.1 * Math.sin(elapsed * 1.9 + fc.phase)));
    }

    // 5d. 地坪薄冰霜镜随昼夜平滑调整冰青反光色温
    for (let i = 0; i < frostMirrors.length; i++) {
      frostMirrors[i].update(elapsed, e);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
    chandelierFlames.length = 0;
    fgCrystalClusters.length = 0;
    frostMirrors.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/ice_class/props.js
 * Squad S6 细致物品景与原著微交互层 — 圣阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. R5 英雄级精雕器物组（LatheGeometry + ExtrudeGeometry）：
 *    - 东前「凝霜玻璃棱镜仪与寒晶研习器皿台」（高脚凝霜玻璃烧杯/分馏瓶、六棱冰花折射台、银质冰针卡尺、冰系讲义）
 *    - 西前「雪瓷暖茶与北极铃兰冰膜台」（雪瓷暖手热红茶与点心碟 + 覆薄冰膜的北极铃兰花盆 + 霜晶批注）
 *    - 艾诺讲台「寒晶教鞭银托座」与全部 8 座雪瓷研习台桌面精修（雪瓷书垫、罗马席号铜牌、典籍/器皿/暖茶）
 *    - 4 幅描金冰峰星穹画框（H.createOrnateFramePainting）与 4 盏银白冰焰立灯（新增 PointLight 严格 <= 2，isSoftware 为 0）
 * 2. R6 次级微细节与冬日雪瓷烟火气：窗隅冰莲花盆（frostBloom 严禁亮粉）、窗下微散晶雪与研习落页（snow/papers）
 * 3. R7 冰白×浅青×淡金体积光尘与零 GC 动态呼吸（折射棱镜悬浮自转、冰膜微辉、茶气袅袅）
 * 4. R8 2 处原著感 [E] 微交互（带 H.createFloorMarker，坐标严格在 walkBounds 内且距既有出口/交互 >= 1.8m）
 */

const GLASSWARE_NOTES = [
  '凝霜分馏瓶壁上挂着一层极细的冰雾，刻度停在零下两度。整个圣阿斯拉只有八张座位的冰系教室里，连玻璃器皿相碰的声音都轻得像落雪。',
  '银质冰针卡尺旁叠着几页工整的晶格草图，第八席的边角记着一行小字：「凝冰时莫急，先听空气安静下来。」——字迹端正，却带着几分北境人特有的克制。',
  '六棱寒晶折射台在指尖轻触后缓缓转过半圈，窗外雪峰的日光折成一缕淡青色光斑，正好落在雪瓷桌沿的银线上。',
];

const BELLFLOWER_NOTES = [
  '雪瓷花盆里的北极铃兰罩着一层极薄的冰膜，左下角略微薄了一分，却安稳地护住了整株花。盆沿下压着艾诺留的一页霜晶批注，只简短写着：「三小时，够稳。」',
  '旁边的雪瓷红茶杯还留着温热茶气，茶碟边搁着两枚淡奶油饼干。艾诺一向不善言辞，却总记得在冷清的冰系教室里，给早到的学生留一壶暖手的热茶。',
  '翻到批注背面，有一行极淡的铅笔注记：「赫兰湖封冻前的声音与寻常冰面不同，莫只看结晶，要听纹路里的余韵。」——语气淡得像在报天气，字里行间却全是细心。',
];

const SEAT_SPECS = [
  { x: -7.2, z: -4.6, roman: 'I', kind: 'sylvia' },
  { x: -3.2, z: -4.6, roman: 'II', kind: 'beaker_books' },
  { x: 3.2, z: -4.6, roman: 'III', kind: 'lens_openbook' },
  { x: 7.2, z: -4.6, roman: 'IV', kind: 'caliper_books' },
  { x: -7.2, z: -7.4, roman: 'V', kind: 'tea_flask' },
  { x: -3.2, z: -7.4, roman: 'VI', kind: 'openbook_beaker' },
  { x: 3.2, z: -7.4, roman: 'VII', kind: 'books_caliper' },
  { x: 7.2, z: -7.4, roman: 'VIII', kind: 'eighth_seat' },
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_class_layer_props';

  const updaters = [];
  const safeTex = (fn) => { try { return fn(); } catch (_) { return null; } };
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  // =========================================================================
  // 无 DOM 安全 Canvas 纹理构建器（Node 冒烟自动安全降级返回 null）
  // =========================================================================
  function makePorcelainFrostPotTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f8fbff');
    bg.addColorStop(0.5, '#edf5fd');
    bg.addColorStop(1.0, '#d8e7f6');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 冰蓝青花细边带
    g.fillStyle = '#1b4f9c';
    g.fillRect(0, 14, 256, 8);
    g.fillRect(0, 224, 256, 8);
    g.fillStyle = '#93c5fd';
    g.fillRect(0, 24, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 六角霜花缠枝冰晶纹
    g.strokeStyle = '#2563c2';
    g.lineWidth = 2.0;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 128;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const ex = cx + Math.cos(a) * 22;
        const ey = cy + Math.sin(a) * 22;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(ex, ey);
        g.stroke();
      }
      g.beginPath();
      g.arc(cx, cy, 7, 0, Math.PI * 2);
      g.fillStyle = '#f8fbff';
      g.fill();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeSeatPlaqueTex(roman) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#162742';
    g.fillRect(0, 0, 128, 64);
    g.strokeStyle = '#cbe4ff';
    g.lineWidth = 4;
    g.strokeRect(4, 4, 120, 56);
    g.fillStyle = '#f0f8ff';
    g.font = 'bold 28px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(roman, 64, 33);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeAinoSlipTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const g = c.getContext('2d');
    g.fillStyle = '#f4f8fd';
    g.fillRect(0, 0, 256, 192);
    g.strokeStyle = '#93c5fd';
    g.lineWidth = 3;
    g.strokeRect(10, 10, 236, 172);
    g.fillStyle = '#1e3a5f';
    g.font = 'bold 22px "Microsoft YaHei", serif';
    g.fillText('三小时，够稳。', 34, 68);
    g.strokeStyle = '#64748b';
    g.lineWidth = 2;
    for (let y = 104; y <= 148; y += 22) {
      g.beginPath();
      g.moveTo(34, y);
      g.lineTo(208 - (y % 40), y);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 共享精工 PBR 材质库（全部纳入 tracker 托管）
  // =========================================================================
  const darkWoodMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('dark').map);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4f3222,
      map: darkWoodMap || null,
      roughness: 0.44,
      metalness: 0.06,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3a2316,
      roughness: 0.38,
      metalness: 0.08,
    })),
    snowPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    })),
    porcelainPot: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makePorcelainFrostPotTex(),
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2eeff,
      roughness: 0.16,
      metalness: 0.92,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb96b,
      roughness: 0.26,
      metalness: 0.88,
    })),
    velvetTray: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x163464,
      roughness: 0.86,
      metalness: 0.04,
    })),
    frostedGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.14,
      roughness: 0.09,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.54,
    })),
    chilledLiquid: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.84,
    })),
    prismCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd6f4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.45,
      roughness: 0.04,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.86,
    })),
    prismEdge: tracker.mat(new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.82,
    })),
    iceDome: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd8f3ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.22,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    })),
    ainoSlip: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeAinoSlipTex(),
      color: 0xf6faff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.05,
      roughness: 0.72,
    })),
    bellflowerPetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef8ff,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.04,
    })),
    frostLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa5cde6,
      roughness: 0.56,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })),
  };

  // =========================================================================
  // 精工共用几何体（LatheGeometry + ExtrudeGeometry 招牌器物库）
  // =========================================================================
  const legGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.04, 0.045),
    new THREE.Vector2(0.026, 0.09),
    new THREE.Vector2(0.034, 0.26),
    new THREE.Vector2(0.044, 0.3),
    new THREE.Vector2(0.03, 0.35),
    new THREE.Vector2(0.038, 0.58),
    new THREE.Vector2(0.05, 0.66),
    new THREE.Vector2(0.044, 0.74),
  ], 12));
  const collarGeo = tracker.geo(new THREE.TorusGeometry(0.045, 0.006, 6, 14));
  collarGeo.rotateX(Math.PI * 0.5);

  // 高脚凝霜玻璃烧杯 Lathe 轮廓
  const beakerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.058, 0.014),
    new THREE.Vector2(0.018, 0.032),
    new THREE.Vector2(0.016, 0.082),
    new THREE.Vector2(0.058, 0.115),
    new THREE.Vector2(0.068, 0.185),
    new THREE.Vector2(0.064, 0.258),
    new THREE.Vector2(0.072, 0.275),
    new THREE.Vector2(0.062, 0.276),
    new THREE.Vector2(0.056, 0.19),
  ], 22));
  const beakerLiqGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.118),
    new THREE.Vector2(0.05, 0.125),
    new THREE.Vector2(0.056, 0.195),
    new THREE.Vector2(0.002, 0.196),
  ], 16));

  // 冰晶分馏长颈烧瓶 Lathe 轮廓
  const flaskGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.054, 0.0),
    new THREE.Vector2(0.095, 0.055),
    new THREE.Vector2(0.105, 0.115),
    new THREE.Vector2(0.082, 0.175),
    new THREE.Vector2(0.032, 0.215),
    new THREE.Vector2(0.028, 0.325),
    new THREE.Vector2(0.042, 0.345),
    new THREE.Vector2(0.034, 0.348),
    new THREE.Vector2(0.022, 0.31),
  ], 24));
  const flaskLiqGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.012),
    new THREE.Vector2(0.084, 0.055),
    new THREE.Vector2(0.092, 0.115),
    new THREE.Vector2(0.068, 0.148),
    new THREE.Vector2(0.002, 0.149),
  ], 18));

  // 雪瓷冰莲花盆 Lathe 轮廓
  const planterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.18, 0.045),
    new THREE.Vector2(0.24, 0.19),
    new THREE.Vector2(0.25, 0.31),
    new THREE.Vector2(0.275, 0.355),
    new THREE.Vector2(0.25, 0.368),
    new THREE.Vector2(0.215, 0.315),
  ], 20));

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.014) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 22,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  // 构建精雕双弧雪瓷镶嵌研习边台（ExtrudeGeometry 倒角台面 + Lathe 桌腿 + 接触阴影）
  function createPorcelainStudyConsole({ width = 1.92, depth = 0.68, height = 0.80 } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.042;

    function makeSalonShape(wHalf, dVal) {
      const sh = new THREE.Shape();
      const r = dVal * 0.5;
      const straight = Math.max(0.06, wHalf - r);
      sh.moveTo(-straight, -r);
      sh.lineTo(straight, -r);
      sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
      sh.lineTo(-straight, r);
      sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
      sh.closePath();
      return sh;
    }

    const topMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonShape(hw, depth), topThick, bevel),
      mats.walnut
    );
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    cg.add(topMesh);

    // 嵌入式抛光雪瓷石台面
    const inlayMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonShape(hw - 0.055, depth - 0.055), 0.012, 0.004),
      mats.snowPorcelain
    );
    inlayMesh.position.y = height - 0.002;
    inlayMesh.receiveShadow = true;
    cg.add(inlayMesh);

    // 雕花胡桃木裙边与银霜菱形铆钉
    const apron = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonShape(hw - 0.06, depth - 0.06), 0.095, 0.008),
      mats.walnutTrim
    );
    apron.position.y = height - topThick - bevel - 0.006;
    cg.add(apron);

    const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
    [-1, 1].forEach((side) => {
      [-0.46, 0, 0.46].forEach((ox) => {
        const st = new THREE.Mesh(studGeo, mats.silver);
        st.position.set(ox, height - 0.11, side * (depth * 0.5 - 0.018));
        cg.add(st);
      });
    });

    // 4 根车旋胡桃木桌腿 + 冰银箍环 + 底层搁板
    const legTopY = height - topThick - bevel - 0.018;
    const legScaleY = legTopY / 0.74;
    [
      [-hw + 0.34, -depth * 0.3],
      [hw - 0.34, -depth * 0.3],
      [-hw + 0.34, depth * 0.3],
      [hw - 0.34, depth * 0.3],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const c1 = new THREE.Mesh(collarGeo, mats.silver);
      c1.position.set(lx, 0.055 * legScaleY, lz);
      const c2 = new THREE.Mesh(collarGeo, mats.silver);
      c2.position.set(lx, 0.64 * legScaleY, lz);
      cg.add(leg, c1, c2);
    });

    const shelf = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonShape(hw - 0.16, depth - 0.16), 0.022, 0.006),
      mats.walnutTrim
    );
    shelf.position.y = 0.22;
    cg.add(shelf);

    // 严密落地接触阴影
    cg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.32,
      d: depth + 0.32,
      opacity: 0.45,
      y: 0.008,
    }));

    return { group: cg, surfaceY: height + 0.002 };
  }

  // 构建精雕「凝霜玻璃分馏瓶与高脚烧杯组」
  function createFrostedGlasswareSet(scale = 1.0) {
    const gg = new THREE.Group();

    // 1. 左侧冰晶分馏长颈瓶 + 曲颈冷凝管
    const flaskGroup = new THREE.Group();
    flaskGroup.position.set(-0.08, 0, -0.02);
    const flaskBody = new THREE.Mesh(flaskGeo, mats.frostedGlass);
    const flaskLiq = new THREE.Mesh(flaskLiqGeo, mats.chilledLiquid);
    const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.005, 6, 16)), mats.silver);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = 0.295;
    const stopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.034, 0)), mats.prismCrystal);
    stopper.scale.set(0.8, 1.35, 0.8);
    stopper.position.y = 0.365;

    // 优雅弯曲冷凝玻璃导管（TubeGeometry）
    const coilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.025, 0.285, 0),
      new THREE.Vector3(0.11, 0.32, 0.02),
      new THREE.Vector3(0.17, 0.26, 0.04),
      new THREE.Vector3(0.19, 0.17, 0.04),
    ]);
    const coilTube = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(coilCurve, 18, 0.0085, 8, false)),
      mats.frostedGlass
    );
    flaskGroup.add(flaskBody, flaskLiq, neckRing, stopper, coilTube);
    gg.add(flaskGroup);

    // 2. 右侧高脚凝霜玻璃烧杯（承接冷凝液滴）
    const beakerGroup = new THREE.Group();
    beakerGroup.position.set(0.12, 0, 0.03);
    const beakerBody = new THREE.Mesh(beakerGeo, mats.frostedGlass);
    const beakerLiq = new THREE.Mesh(beakerLiqGeo, mats.chilledLiquid);
    const rimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.004, 6, 18)), mats.silver);
    rimRing.rotation.x = Math.PI * 0.5;
    rimRing.position.y = 0.272;
    beakerGroup.add(beakerBody, beakerLiq, rimRing);
    gg.add(beakerGroup);

    // 桌面微接触阴影
    gg.add(H.createContactShadowDecal(tracker, { w: 0.44, d: 0.28, opacity: 0.3, y: 0.003 }));

    if (scale !== 1.0) gg.scale.setScalar(scale);
    return gg;
  }

  // 构建精雕「六棱冰花折射台」（ExtrudeGeometry 六角倒角底座 + 银游标环 + 悬浮自转六角寒晶棱镜）
  function createHexRefractometerStage(scale = 1.0) {
    const rg = new THREE.Group();

    const hexShape = new THREE.Shape();
    const hexR = 0.145;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const hx = Math.cos(a) * hexR;
      const hy = Math.sin(a) * hexR;
      if (i === 0) hexShape.moveTo(hx, hy);
      else hexShape.lineTo(hx, hy);
    }
    hexShape.closePath();

    const baseGeo = buildExtrudedPlanGeo(hexShape, 0.032, 0.008);
    const baseMesh = new THREE.Mesh(baseGeo, mats.snowPorcelain);
    baseMesh.position.y = 0.044;
    rg.add(baseMesh);

    // 三枚调平黄铜足钉与银霜游标度盘环
    const footGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.018, 8));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const ft = new THREE.Mesh(footGeo, mats.brass);
      ft.position.set(Math.cos(a) * 0.11, 0.009, Math.sin(a) * 0.11);
      rg.add(ft);
    }

    const vernierRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.008, 8, 24)), mats.silver);
    vernierRing.rotation.x = Math.PI * 0.5;
    vernierRing.position.y = 0.06;
    const gimbalRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.007, 8, 28)), mats.brass);
    gimbalRing.position.y = 0.21;
    rg.add(vernierRing, gimbalRing);

    // 悬浮自转六角多面体折射棱镜
    const floatingCrystal = new THREE.Group();
    floatingCrystal.position.y = 0.21;
    const cShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 6));
    const cTipGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.055, 6));
    const cShaft = new THREE.Mesh(cShaftGeo, mats.prismCrystal);
    const cTop = new THREE.Mesh(cTipGeo, mats.prismCrystal);
    cTop.position.y = 0.0975;
    const cBot = new THREE.Mesh(cTipGeo, mats.prismCrystal);
    cBot.rotation.x = Math.PI;
    cBot.position.y = -0.0975;
    const cEdges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(cShaftGeo)), mats.prismEdge);
    floatingCrystal.add(cShaft, cTop, cBot, cEdges);
    rg.add(floatingCrystal);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.21;
    halo.scale.set(0.46, 0.46, 1);
    rg.add(halo);

    rg.add(H.createContactShadowDecal(tracker, { w: 0.34, d: 0.34, opacity: 0.32, y: 0.003 }));

    if (scale !== 1.0) rg.scale.setScalar(scale);
    return { group: rg, floatingCrystal, gimbalRing, haloMat };
  }

  // 构建精雕「银质冰针卡尺」（置于深蓝天鹅绒托盘上）
  function createSilverIceCaliper(scale = 1.0) {
    const cg = new THREE.Group();

    const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.016, 0.14)), mats.velvetTray);
    tray.position.y = 0.008;
    const trayRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.335, 0.012, 0.155)), mats.silver);
    trayRim.position.y = 0.006;
    cg.add(trayRim, tray);

    // 游标主尺身 + 固定爪 + 滑动卡爪 + 双冰针探尖（ExtrudeGeometry 轮廓）
    const beamShape = new THREE.Shape();
    beamShape.moveTo(-0.13, -0.008);
    beamShape.lineTo(0.13, -0.008);
    beamShape.lineTo(0.13, 0.008);
    beamShape.lineTo(-0.10, 0.008);
    beamShape.lineTo(-0.115, 0.048);
    beamShape.lineTo(-0.13, 0.044);
    beamShape.closePath();
    const beamGeo = buildExtrudedPlanGeo(beamShape, 0.006, 0.0015);
    const beam = new THREE.Mesh(beamGeo, mats.silver);
    beam.position.set(0, 0.022, -0.012);
    cg.add(beam);

    // 滑动游标卡爪
    const jawShape = new THREE.Shape();
    jawShape.moveTo(-0.016, -0.012);
    jawShape.lineTo(0.016, -0.012);
    jawShape.lineTo(0.016, 0.012);
    jawShape.lineTo(0.002, 0.012);
    jawShape.lineTo(-0.006, 0.048);
    jawShape.lineTo(-0.016, 0.044);
    jawShape.closePath();
    const jawGeo = buildExtrudedPlanGeo(jawShape, 0.008, 0.0015);
    const jaw = new THREE.Mesh(jawGeo, mats.brass);
    jaw.position.set(-0.02, 0.023, -0.012);
    cg.add(jaw);

    // 并列两枚细银冰针
    const needleGeo = tracker.geo(new THREE.CylinderGeometry(0.0018, 0.0045, 0.18, 6));
    needleGeo.rotateZ(Math.PI * 0.5);
    [-0.036, -0.052].forEach((nz) => {
      const needle = new THREE.Mesh(needleGeo, mats.silver);
      needle.position.set(0.02, 0.021, nz);
      cg.add(needle);
    });

    if (scale !== 1.0) cg.scale.setScalar(scale);
    return cg;
  }

  // 构建「冬日冰莲花盆」（LatheGeometry 冰花青花雪瓷盆 + frostBloom 严格冬日白冰青配色）
  function createFrostBloomPlanter({ scale = 1.0, seed = 17, withIceDome = false } = {}) {
    const pg = new THREE.Group();
    const pot = new THREE.Mesh(planterGeo, mats.porcelainPot);
    pot.castShadow = true;
    pg.add(pot);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.262, 0.009, 8, 24)), mats.silver);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.36;
    pg.add(lipRing);

    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.62,
      height: 0.46,
      depth: 0.62,
      layers: isSoftware ? 5 : 7,
      color: 0xeef7ff,
      swayAmp: 0.02,
      withShadow: false,
      seed,
    });
    foliage.position.set(0, 0.32, 0);
    pg.add(foliage);

    // 细雕淡冰白北极铃兰花苞与霜叶点缀（严守雪瓷冰白配色，绝无亮粉）
    const bloomCrown = new THREE.Group();
    bloomCrown.position.set(0, 0.36, 0);
    const bellGeo = tracker.geo(new THREE.ConeGeometry(0.034, 0.072, 6));
    const leafGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.2, 5));
    const bellPts = [
      [0.0, 0.22, 0.0],
      [-0.1, 0.17, 0.07],
      [0.11, 0.18, 0.06],
      [-0.08, 0.15, -0.09],
      [0.09, 0.16, -0.08],
      [0.01, 0.13, 0.12],
    ];
    for (let i = 0; i < bellPts.length; i++) {
      const [bx, by, bz] = bellPts[i];
      const bell = new THREE.Mesh(bellGeo, mats.bellflowerPetal);
      bell.position.set(bx, by, bz);
      bell.rotation.set(Math.PI + 0.18, i * 1.1, (i % 2 === 0 ? 1 : -1) * 0.22);
      bloomCrown.add(bell);
    }
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(leafGeo, mats.frostLeaf);
      lf.position.set(Math.cos(a) * 0.15, 0.08, Math.sin(a) * 0.15);
      lf.rotation.set(Math.sin(a) * 0.78, a, -Math.cos(a) * 0.78);
      lf.scale.set(1.0, 1.0, 0.35);
      bloomCrown.add(lf);
    }
    pg.add(bloomCrown);

    let domeMesh = null;
    if (withIceDome) {
      // 呼应原著「希尔维亚为北极铃兰覆上三小时薄冰膜」名场面
      const domeGeo = tracker.geo(
        new THREE.SphereGeometry(0.31, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54)
      );
      domeMesh = new THREE.Mesh(domeGeo, mats.iceDome);
      domeMesh.position.y = 0.34;
      const domeRim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.308, 0.008, 6, 28)),
        mats.prismCrystal
      );
      domeRim.rotation.x = Math.PI * 0.5;
      domeRim.position.y = 0.35;
      pg.add(domeMesh, domeRim);
    }

    pg.add(H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.38, y: 0.006 }));

    if (scale !== 1.0) pg.scale.setScalar(scale);
    updaters.push((dt, elapsed, env) => {
      foliage.update(elapsed + seed * 0.3, env);
      bloomCrown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.015;
    });
    return { group: pg, domeMesh };
  }

  // =========================================================================
  // 1. R5 英雄级前景东/西双研习边台（精准落于 hero & props 镜头黄金区，零挡步道）
  // =========================================================================

  // 1A. 东前英雄器物台：「凝霜玻璃棱镜仪与寒晶研习器皿台」 at (2.15, 0, 2.72)
  const glasswareBench = createPorcelainStudyConsole({ width: 1.96, depth: 0.68, height: 0.80 });
  glasswareBench.group.position.set(2.15, 0, 2.72);

  const heroGlassware = createFrostedGlasswareSet(1.18);
  heroGlassware.position.set(-0.56, glasswareBench.surfaceY, -0.02);
  glasswareBench.group.add(heroGlassware);

  const heroRefractometer = createHexRefractometerStage(1.24);
  heroRefractometer.group.position.set(0.02, glasswareBench.surfaceY, 0.02);
  glasswareBench.group.add(heroRefractometer.group);

  const heroCaliper = createSilverIceCaliper(1.1);
  heroCaliper.position.set(0.04, glasswareBench.surfaceY, -0.22);
  heroCaliper.rotation.y = 0.14;
  glasswareBench.group.add(heroCaliper);

  const heroStudyBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.5,
    seed: 8,
    withShadow: true,
  });
  heroStudyBooks.position.set(0.56, glasswareBench.surfaceY, 0.02);
  heroStudyBooks.rotation.y = -0.18;
  glasswareBench.group.add(heroStudyBooks);

  // 交互触发时的冰青折射光晕精灵
  const glasswarePulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const glasswarePulseSprite = new THREE.Sprite(glasswarePulseMat);
  glasswarePulseSprite.position.set(-0.18, glasswareBench.surfaceY + 0.34, 0.02);
  glasswarePulseSprite.scale.set(1.45, 1.15, 1);
  glasswareBench.group.add(glasswarePulseSprite);

  group.add(glasswareBench.group);
  updaters.push((dt, elapsed) => {
    heroStudyBooks.update(elapsed);
  });

  // 1B. 西前静谧茶叙与北极铃兰台：「雪瓷暖茶与北极铃兰冰膜台」 at (-2.45, 0, 2.72)
  const bellflowerBench = createPorcelainStudyConsole({ width: 1.92, depth: 0.68, height: 0.80 });
  bellflowerBench.group.position.set(-2.45, 0, 2.72);

  // 左侧：暖手雪瓷红茶与点心碟（H.createTeaServiceSet）
  const benchTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.58,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e6f6,
    accentBlue: 0x1658eb,
  });
  benchTeaSet.position.set(-0.46, bellflowerBench.surfaceY, 0.02);
  bellflowerBench.group.add(benchTeaSet);

  // 中右：覆极薄冰膜的北极铃兰花盆（直接呼应原著冰系教室照顾北极铃兰桥段）
  const heroBellflower = createFrostBloomPlanter({ scale: 0.82, seed: 42, withIceDome: true });
  heroBellflower.group.position.set(0.32, bellflowerBench.surfaceY, -0.04);
  bellflowerBench.group.add(heroBellflower.group);

  // 花盆旁压着的艾诺极简霜晶批注笺与小银镇纸
  const ainoSlipMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.26, 0.2)),
    mats.ainoSlip
  );
  ainoSlipMesh.rotation.set(-Math.PI * 0.5, 0, 0.22);
  ainoSlipMesh.position.set(0.72, bellflowerBench.surfaceY + 0.004, 0.1);
  const slipWeight = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.032, 0)),
    mats.prismCrystal
  );
  slipWeight.position.set(0.78, bellflowerBench.surfaceY + 0.028, 0.04);
  bellflowerBench.group.add(ainoSlipMesh, slipWeight);

  const bellPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bellPulseSprite = new THREE.Sprite(bellPulseMat);
  bellPulseSprite.position.set(0.32, bellflowerBench.surfaceY + 0.44, -0.02);
  bellPulseSprite.scale.set(1.25, 1.15, 1);
  bellflowerBench.group.add(bellPulseSprite);

  group.add(bellflowerBench.group);
  updaters.push((dt, elapsed) => {
    benchTeaSet.update(elapsed);
  });

  // =========================================================================
  // 2. 艾诺讲台（x = -3.8, z = -3.2）寒晶教鞭银托座与雪瓷霜砚
  // =========================================================================
  const pointerStand = new THREE.Group();
  pointerStand.position.set(-3.8, 1.326, -3.52);
  pointerStand.rotation.x = 0.18;

  const cradleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.036, 0),
    new THREE.Vector2(0.028, 0.025),
    new THREE.Vector2(0.016, 0.068),
    new THREE.Vector2(0.026, 0.095),
    new THREE.Vector2(0.008, 0.115),
  ], 10));
  [-0.24, 0.24].forEach((cx) => {
    const cr = new THREE.Mesh(cradleGeo, mats.silver);
    cr.position.set(cx, 0, 0);
    pointerStand.add(cr);
  });

  // 寒晶教鞭本体（六棱冰晶细杆 + 冰银握柄 + 尖锥冰晶头）
  const pointerShaft = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.01, 0.015, 0.74, 6)),
    mats.prismCrystal
  );
  pointerShaft.rotation.z = Math.PI * 0.5;
  pointerShaft.position.set(0, 0.118, 0);
  const pointerGrip = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.018, 0.016, 0.14, 8)),
    mats.silver
  );
  pointerGrip.rotation.z = Math.PI * 0.5;
  pointerGrip.position.set(-0.32, 0.118, 0);
  const pointerTip = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.012, 0.09, 6)),
    mats.prismCrystal
  );
  pointerTip.rotation.z = -Math.PI * 0.5;
  pointerTip.position.set(0.415, 0.118, 0);
  pointerStand.add(pointerShaft, pointerGrip, pointerTip);
  group.add(pointerStand);

  // =========================================================================
  // 3. 八座雪瓷研习台全员精修（雪瓷嵌入书垫 + 罗马席号铜牌 + 差异化讲义/器皿/暖茶）
  // =========================================================================
  const blotterGeo = tracker.geo(new THREE.BoxGeometry(1.38, 0.008, 0.68));
  const blotterRimGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.005, 0.72));
  const plaqueBackGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.08, 0.016));
  const plaqueFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.145, 0.068));

  const miniTeaSets = [];
  const deskBookstacks = [];

  SEAT_SPECS.forEach((seat, idx) => {
    const dg = new THREE.Group();
    dg.position.set(seat.x, 0, seat.z);
    const ty = 0.844;

    // 雪瓷抛光研习书垫与银线压框（赋予八张胡桃木课桌雪瓷研习台质感）
    const blotterRim = new THREE.Mesh(blotterRimGeo, mats.silver);
    blotterRim.position.set(0, ty - 0.001, 0);
    const blotter = new THREE.Mesh(blotterGeo, mats.snowPorcelain);
    blotter.position.set(0, ty + 0.002, 0);
    blotter.receiveShadow = true;
    dg.add(blotterRim, blotter);

    // 书桌前檐罗马席号牌（I .. VIII）
    const plBack = new THREE.Mesh(plaqueBackGeo, mats.silver);
    plBack.position.set(0.56, 0.76, 0.432);
    const plFace = new THREE.Mesh(
      plaqueFaceGeo,
      tracker.mat(new THREE.MeshStandardMaterial({
        map: makeSeatPlaqueTex(seat.roman),
        roughness: 0.35,
        metalness: 0.25,
      }))
    );
    plFace.position.set(0.56, 0.76, 0.442);
    dg.add(plBack, plFace);

    const topY = ty + 0.007;

    if (seat.kind === 'sylvia') {
      // 第一席（希尔维亚）：右侧加设雪瓷暖手红茶杯碟与袖珍凝霜试瓶
      const tea = H.createTeaServiceSet(tracker, {
        scale: 0.34,
        includeStand: false,
        cups: 1,
        laceDoily: true,
        withSteam: true,
        porcelainColor: 0xf7fbff,
        goldColor: 0xd8e6f6,
        accentBlue: 0x1658eb,
      });
      tea.position.set(0.48, topY, 0.16);
      dg.add(tea);
      miniTeaSets.push(tea);
    } else if (seat.kind === 'beaker_books') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: false,
        bookmark: false,
        leaning: 0,
        scale: 0.4,
        seed: 12,
        withShadow: true,
      });
      bs.position.set(-0.52, topY, -0.14);
      dg.add(bs);
      deskBookstacks.push(bs);

      const bk = new THREE.Mesh(beakerGeo, mats.frostedGlass);
      bk.scale.setScalar(0.68);
      bk.position.set(0.54, topY, 0.14);
      dg.add(bk);
    } else if (seat.kind === 'lens_openbook') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 2,
        openBook: true,
        openLayout: 'top',
        bookmark: true,
        leaning: 0,
        scale: 0.38,
        seed: 21,
        withShadow: true,
      });
      bs.position.set(-0.5, topY, -0.12);
      dg.add(bs);
      deskBookstacks.push(bs);

      const fl = new THREE.Mesh(flaskGeo, mats.frostedGlass);
      fl.scale.setScalar(0.62);
      fl.position.set(0.56, topY, 0.12);
      dg.add(fl);
    } else if (seat.kind === 'caliper_books') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: false,
        bookmark: false,
        leaning: 0,
        scale: 0.42,
        seed: 34,
        withShadow: true,
      });
      bs.position.set(-0.52, topY, -0.1);
      dg.add(bs);
      deskBookstacks.push(bs);

      const cal = createSilverIceCaliper(0.76);
      cal.position.set(0.08, topY, 0.22);
      cal.rotation.y = -0.15;
      dg.add(cal);
    } else if (seat.kind === 'tea_flask') {
      const tea = H.createTeaServiceSet(tracker, {
        scale: 0.34,
        includeStand: false,
        cups: 1,
        laceDoily: true,
        withSteam: true,
        porcelainColor: 0xf7fbff,
        goldColor: 0xd8e6f6,
        accentBlue: 0x1658eb,
      });
      tea.position.set(0.46, topY, -0.1);
      dg.add(tea);
      miniTeaSets.push(tea);

      const fl = new THREE.Mesh(flaskGeo, mats.frostedGlass);
      fl.scale.setScalar(0.58);
      fl.position.set(-0.56, topY, -0.16);
      dg.add(fl);
    } else if (seat.kind === 'openbook_beaker') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: true,
        openLayout: 'top',
        bookmark: true,
        leaning: 0,
        scale: 0.38,
        seed: 45,
        withShadow: true,
      });
      bs.position.set(-0.52, topY, -0.14);
      dg.add(bs);
      deskBookstacks.push(bs);

      const bk = new THREE.Mesh(beakerGeo, mats.frostedGlass);
      bk.scale.setScalar(0.72);
      bk.position.set(0.54, topY, 0.14);
      dg.add(bk);
    } else if (seat.kind === 'books_caliper') {
      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: false,
        bookmark: false,
        leaning: 0,
        scale: 0.4,
        seed: 57,
        withShadow: true,
      });
      bs.position.set(-0.52, topY, -0.12);
      dg.add(bs);
      deskBookstacks.push(bs);

      const cal = createSilverIceCaliper(0.72);
      cal.position.set(0.05, topY, 0.22);
      cal.rotation.y = 0.2;
      dg.add(cal);
    } else {
      // 第八席（x = 7.2, z = -7.4）：整套袖珍凝霜分馏器、冰系讲义与雪瓷红茶
      const miniGlass = createFrostedGlasswareSet(0.68);
      miniGlass.position.set(0.48, topY, -0.1);
      dg.add(miniGlass);

      const bs = H.createDetailedBookstack(tracker, {
        count: 3,
        openBook: true,
        openLayout: 'top',
        bookmark: true,
        leaning: 0,
        scale: 0.38,
        seed: 68,
        withShadow: true,
      });
      bs.position.set(-0.5, topY, -0.12);
      dg.add(bs);
      deskBookstacks.push(bs);
    }

    group.add(dg);
  });

  // =========================================================================
  // 4. 4 幅描金冰峰与冰晶谱系画框（H.createOrnateFramePainting，withPointLight: false）
  //    精准落于后墙挂旗下方（y=4.70 以下）与腰线上方（y=2.35 以上）空墙段
  // =========================================================================
  const paintingSpecs = [
    { x: -5.0, y: 3.36, z: -11.42, w: 1.38, h: 1.48, subject: 'alpine', seed: 12 },
    { x: 5.0, y: 3.36, z: -11.42, w: 1.38, h: 1.48, subject: 'starry', seed: 24 },
    { x: -21.2, y: 3.36, z: -11.42, w: 1.46, h: 1.54, subject: 'estate', seed: 18 },
    { x: 21.2, y: 3.36, z: -11.42, w: 1.46, h: 1.54, subject: 'stilllife', seed: 31 },
  ];
  const wallPaintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.11,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xdec484,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    group.add(p);
    wallPaintings.push(p);
  }

  // =========================================================================
  // 5. 4 盏银白冰焰立灯（H.createCarvedLanternPost）
  //    严格控光：仅中央左右 2 盏在非软渲染模式下启用 PointLight（总计 <= 2，isSoftware 为 0）
  // =========================================================================
  const lanternSpecs = [
    { x: -11.4, z: 2.52, height: 2.34, withLight: false },
    { x: -4.45, z: 2.52, height: 2.4, withLight: !isSoftware },
    { x: 4.45, z: 2.52, height: 2.4, withLight: !isSoftware },
    { x: 11.4, z: 2.52, height: 2.34, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'standing',
      color: 0xbae6fd,
      ironColor: 0x627796,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.9,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 6. R6 次级微细节：窗隅与窗台冰莲花盆（frostBloom 严禁亮粉）+ 地面微雪与落页笔记
  // =========================================================================
  const cornerPlanterSpecs = [
    { x: -10.8, y: 0, z: -10.35, scale: 1.05, seed: 19 },
    { x: 10.8, y: 0, z: -10.35, scale: 1.05, seed: 29 },
    { x: -14.35, y: 0, z: -3.55, scale: 0.96, seed: 39 },
    { x: 14.35, y: 0, z: -2.45, scale: 0.96, seed: 49 },
    // 窗台上严丝合缝的袖珍冰莲（呼应窗台北极铃兰）
    { x: -9.5, y: 1.96, z: -11.02, scale: 0.56, seed: 61 },
  ];
  cornerPlanterSpecs.forEach((cp) => {
    const p = createFrostBloomPlanter({ scale: cp.scale, seed: cp.seed, withIceDome: false });
    p.group.position.set(cp.x, cp.y, cp.z);
    group.add(p.group);
  });

  // 地面微散晶莹雪粒（沿高窗墙脚与冷角落微缀，绝不铺满通道或长毯）
  const scatterClusters = [];
  const snowScatterSpecs = [
    { x: -15.5, z: -10.65, w: 2.6, d: 0.9, count: 14, scale: 0.24, seed: 101 },
    { x: -9.5, z: -10.65, w: 2.6, d: 0.9, count: 14, scale: 0.24, seed: 113 },
    { x: 9.5, z: -10.65, w: 2.6, d: 0.9, count: 14, scale: 0.24, seed: 127 },
    { x: 15.5, z: -10.65, w: 2.6, d: 0.9, count: 14, scale: 0.24, seed: 139 },
  ];
  for (let i = 0; i < snowScatterSpecs.length; i++) {
    const ss = snowScatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'snow',
      count: ss.count,
      width: ss.w,
      depth: ss.d,
      scale: ss.scale,
      color: 0xf2f9ff,
      y: 0.008,
      seed: ss.seed,
    });
    sc.position.set(ss.x, 0, ss.z);
    group.add(sc);
    scatterClusters.push(sc);
  }

  // 散落于器物台边、艾诺讲台旁与东翼课桌间的少许研习笔记落页（冰蓝封蜡）
  const paperScatterSpecs = [
    { x: 1.22, z: 2.04, w: 0.95, d: 0.65, count: 4, scale: 0.68, seed: 211 },
    { x: -4.55, z: -2.18, w: 1.15, d: 0.72, count: 4, scale: 0.68, seed: 223 },
    { x: 8.2, z: -5.85, w: 1.25, d: 1.1, count: 5, scale: 0.66, seed: 239 },
  ];
  for (let i = 0; i < paperScatterSpecs.length; i++) {
    const ps = paperScatterSpecs[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: ps.scale,
      color: 0x1d4ed8,
      y: 0.012,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    scatterClusters.push(pc);
  }

  // =========================================================================
  // 7. R7 前景双器物台悬浮冰花微尘（H.createSunbeamDustMotes）
  // =========================================================================
  const localMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  [
    { x: 2.15, y: 1.75, z: 2.38, seed: 311 },
    { x: -2.45, y: 1.75, z: 2.38, seed: 337 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(30 * moteDensity),
      width: 2.4,
      height: 2.2,
      depth: 1.6,
      colors: [0xf8fcff, 0xbae6fd, 0x7dd3fc, 0xfff3cb],
      size: 18,
      opacity: 0.56,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    localMotes.push(dm);
  });

  // =========================================================================
  // 8. R8 新增 2 处原著感 [E] 微交互（带 H.createFloorMarker，间距 >= 1.8m）
  //    校核：既有交互点 (0,-1.1) (5.4,-1.1) (10.2,-1.6) (-5.2,-1.4) (-8.6,-1.2)
  //          既有出口 (-13.8,1.2) (-13.8,-1.4) (0,-2.0) (13.8,0.4)
  //    新增点① (2.15, 1.65) 与新增点② (-2.45, 1.65) 距全部既有坐标均 >= 3.49m，
  //    且距出生点 (0, 0.9) >= 2.28m，严格位于 walkBounds [-15..15, -2.4..2.6] 内！
  // =========================================================================
  const state = {
    glasswareIdx: 0,
    glasswarePulse: 0,
    bellflowerIdx: 0,
    bellflowerPulse: 0,
    prismAngle: 0,
  };

  const interactDefs = [
    {
      id: 'frost_glassware_bench',
      label: '检视雪瓷研习台与凝霜器皿',
      prompt: '按 [E] 检视凝霜玻璃棱镜仪与研习器皿',
      x: 2.15,
      z: 1.65,
      radius: 1.45,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = GLASSWARE_NOTES[state.glasswareIdx % GLASSWARE_NOTES.length];
        state.glasswareIdx++;
        state.glasswarePulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: 2.15, y: 1.35, z: 2.58 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'arctic_bellflower_notes',
      label: '细读北极铃兰旁的霜晶批注',
      prompt: '按 [E] 端详北极铃兰冰膜与艾诺批注',
      x: -2.45,
      z: 1.65,
      radius: 1.45,
      markerColor: 0xbae6fd,
      onInteract(api) {
        const msg = BELLFLOWER_NOTES[state.bellflowerIdx % BELLFLOWER_NOTES.length];
        state.bellflowerIdx++;
        state.bellflowerPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.0, x: -2.45, y: 1.35, z: 2.58 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // =========================================================================
  // 9. 零 GC 实时帧更新
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.7,
    duskFactor: 0.28,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.16,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const nightF = e.nightFactor || 0;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.28);
    indoorEnv.nightFactor = nightF;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.16;

    // 寒晶折射台六角棱镜悬浮自转 + 交互加速脉动
    const prismSpin = 0.52 + state.glasswarePulse * 3.2;
    state.prismAngle += prismSpin * safeDt;
    heroRefractometer.floatingCrystal.rotation.y = state.prismAngle;
    heroRefractometer.floatingCrystal.position.y =
      0.21 + Math.sin(elapsed * 2.15) * (0.012 + state.glasswarePulse * 0.012);
    heroRefractometer.gimbalRing.rotation.y = -state.prismAngle * 0.45;
    heroRefractometer.gimbalRing.rotation.z = Math.sin(elapsed * 0.85) * 0.22;
    heroRefractometer.haloMat.opacity =
      Math.min(0.82, 0.26 + nightF * 0.18 + state.glasswarePulse * 0.44 + Math.sin(elapsed * 2.6) * 0.04);

    if (state.glasswarePulse > 0.001) {
      state.glasswarePulse = Math.max(0, state.glasswarePulse - safeDt * 0.45);
      const p = Math.sin(state.glasswarePulse * Math.PI);
      glasswarePulseMat.opacity = p * 0.46;
      const sc = 1.2 + (1.0 - state.glasswarePulse) * 0.42;
      glasswarePulseSprite.scale.set(sc, sc * 0.82, 1);
      mats.chilledLiquid.emissiveIntensity = 0.62 + p * 0.85;
    } else if (glasswarePulseMat.opacity > 0) {
      glasswarePulseMat.opacity = 0;
      mats.chilledLiquid.emissiveIntensity = 0.62;
    }

    // 北极铃兰薄冰膜与批注笺微光脉动
    if (state.bellflowerPulse > 0.001) {
      state.bellflowerPulse = Math.max(0, state.bellflowerPulse - safeDt * 0.45);
      const p = Math.sin(state.bellflowerPulse * Math.PI);
      bellPulseMat.opacity = p * 0.44;
      mats.iceDome.emissiveIntensity = 0.22 + p * 0.85;
      mats.iceDome.opacity = 0.28 + p * 0.18;
      mats.ainoSlip.emissiveIntensity = 0.05 + p * 0.55;
    } else if (bellPulseMat.opacity > 0) {
      bellPulseMat.opacity = 0;
      mats.iceDome.emissiveIntensity = 0.22;
      mats.iceDome.opacity = 0.28;
      mats.ainoSlip.emissiveIntensity = 0.05;
    }

    for (let i = 0; i < wallPaintings.length; i++) {
      wallPaintings[i].update(elapsed + i * 0.5, indoorEnv);
    }

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.68, indoorEnv);
    }

    for (let i = 0; i < miniTeaSets.length; i++) {
      miniTeaSets[i].update(elapsed + i * 0.9);
    }

    for (let i = 0; i < deskBookstacks.length; i++) {
      deskBookstacks[i].update(elapsed + i * 0.7);
    }

    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }

    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }

    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.95);
    }
  }

  function dispose() {
    updaters.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
