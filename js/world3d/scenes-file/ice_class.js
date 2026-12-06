(function(global){
'use strict';
/**
 * ice_class.js
 * 阿斯拉 · 冰系八座静室（原著经典「只有八个座位的小教室」）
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

function buildScene(THREE, ctx) {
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
    rg.fillStyle = '#e8e8e8';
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

        // 粗糙度：微哑精磨雪瓷石砖（0.41–0.49），勾缝保持哑光 0.91，零塑料镜面反光
        const rv = checker ? 104 : 126;
        rg.fillStyle = `rgb(${rv},${rv},${rv})`;
        rg.fillRect(x + 3, y + 3, step - 6, step - 6);
      }
    }
    // 柔和霜息润度微差（保持在 0.36–0.48 温润石材区间，杜绝死白塑料斑）
    for (let i = 0; i < 8; i++) {
      const fx = rng() * sz;
      const fy = rng() * sz;
      const fr = 24 + rng() * 44;
      const fg = rg.createRadialGradient(fx, fy, 2, fx, fy, fr);
      fg.addColorStop(0, 'rgba(92,92,92,0.45)');
      fg.addColorStop(1, 'rgba(130,130,130,0)');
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

    // 提瓦特/枫丹风纯矢量冰系魔导粉笔花体公式（零汉字/拉丁字）
    if (H && typeof H.drawFantasyScript === 'function') {
      H.drawFantasyScript(g, 705, 84, 420, {
        size: 26, color: '#e6f5ff', accentColor: '#7dd3fc', align: 'center', seed: 4101, density: 0.80, withFlourish: true, glowColor: '#38bdf8',
      });
      H.drawFantasyScript(g, 705, 130, 400, {
        size: 18, color: 'rgba(218, 244, 255, 0.94)', accentColor: '#bae6fd', align: 'center', seed: 4102, density: 0.82,
      });
      H.drawFantasyScript(g, 520, 412, 390, {
        size: 16, color: 'rgba(186, 230, 253, 0.92)', accentColor: '#e0f2fe', align: 'left', seed: 4103, density: 0.86,
      });
      H.drawFantasyScript(g, 520, 450, 360, {
        size: 15, color: 'rgba(186, 230, 253, 0.86)', accentColor: '#fde68a', align: 'left', seed: 4104, density: 0.80,
      });
    }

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

  // 5. 测温水晶柱精密黄铜刻度面板纹理（纯几何精密刻度与冰晶菱钻标，零数字文字）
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

    const majorCount = 7;
    for (let i = 0; i < majorCount; i++) {
      const y = 62 + i * 64;
      const isCold = i >= 4;
      const isZero = i === 1;
      g.strokeStyle = isCold ? '#0284c7' : '#1e293b';
      g.lineWidth = isZero ? 4 : 3;
      g.beginPath();
      g.moveTo(34, y);
      g.lineTo(isZero ? 96 : 80, y);
      g.stroke();

      // 右侧纯几何菱钻 / 刻度点标（零阿拉伯数字）
      g.fillStyle = isCold ? '#0369a1' : (isZero ? '#c89e4b' : '#1e293b');
      const dx = w - 56;
      const dr = isZero ? 10 : (isCold ? 7.5 : 6);
      g.beginPath();
      g.moveTo(dx, y - dr);
      g.lineTo(dx + dr * 0.8, y);
      g.lineTo(dx, y + dr);
      g.lineTo(dx - dr * 0.8, y);
      g.closePath();
      g.fill();

      if (i < majorCount - 1) {
        g.strokeStyle = 'rgba(51, 65, 85, 0.55)';
        g.lineWidth = 1.6;
        for (let sub = 1; sub <= 3; sub++) {
          const sy = y + sub * 16;
          g.beginPath();
          g.moveTo(34, sy);
          g.lineTo(sub === 2 ? 64 : 54, sy);
          g.stroke();
        }
      }
    }

    return registerCanvasTex(c, { repeat: false, srgb: true });
  }

  // 6. 艾诺学姐极简批注纸条纹理（提瓦特/枫丹风清峻异世界花体批注）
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

    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 28, 66, w - 56, h - 96, {
        size: 13,
        lineHeight: 28,
        lines: 6,
        color: '#1e293b',
        titleColor: '#0369a1',
        accentColor: '#38bdf8',
        seed: 4201,
        withHeader: true,
        withDivider: true,
        withInitialCrest: false,
        withWaxSeal: true,
        sealColor: '#1d4ed8',
      });
    } else {
      g.strokeStyle = '#1e293b';
      g.lineWidth = 3.2;
      [[34, 82, 185], [34, 114, 152], [34, 156, 208], [34, 188, 174]].forEach(([x0, y0, x1]) => {
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y0 - 3);
        g.stroke();
      });
    }

    return registerCanvasTex(c, { repeat: false, srgb: true });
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

    // 粗糙度：微哑精磨雪瓷石面（0.42），镶嵌金线与蓝石带克制润泽
    rg.fillStyle = 'rgb(108,108,108)';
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

      rg.fillStyle = 'rgb(78,78,78)';
      rg.fillRect(0, topY, w, 5);
      rg.fillRect(0, topY + 23, w, 4);
      rg.fillStyle = 'rgb(112,112,112)';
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
    roughness: floorTexSet.roughnessMap ? 1.0 : 0.44,
    metalness: 0.05,
    clearcoat: 0.0,
    clearcoatRoughness: 1.0,
    envMapIntensity: 0.38,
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
    roughness: 0.54,
    metalness: 0.05,
  }));

  // 大教堂彩窗专用锐利深铅条材质（#1E2538）
  const leadCameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    roughness: 0.56,
    metalness: 0.68,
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
    roughness: walkwayInlayTexSet.roughnessMap ? 1.0 : 0.42,
    metalness: 0.06,
    clearcoat: 0.0,
    clearcoatRoughness: 1.0,
    envMapIntensity: 0.40,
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

    // 龛内陈列阿斯拉冰系珍藏静物（旋转晶球仪 / 永冻晶簇标本瓶）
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

  // 2 座后墙外翼对称壁龛（严避壁柱 ±18.5 与画框 ±21.2）+ 4 座左右侧墙壁龛（精准挪入空壁湾 z = -12.0 / +0.6，彻底消灭与侧墙束柱 83–94cm 互穿！）
  buildRecessedGothicNiche(-23.4, 2.6, -11.54, 0, 0);
  buildRecessedGothicNiche(23.4, 2.6, -11.54, 0, 1);
  buildRecessedGothicNiche(-25.72, 2.6, -12.0, Math.PI * 0.5, 1);
  buildRecessedGothicNiche(-25.72, 2.6, 0.6, Math.PI * 0.5, 0);
  buildRecessedGothicNiche(25.72, 2.6, -12.0, -Math.PI * 0.5, 0);
  buildRecessedGothicNiche(25.72, 2.6, 0.6, -Math.PI * 0.5, 1);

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
  const iceLancetSaddleGeo = tracker.geo(new THREE.BoxGeometry(2.50, 0.016, 0.012));
  const iceLancetVertGeo = tracker.geo(new THREE.BoxGeometry(0.014, 5.06, 0.012));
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
      win.glassMat.color.setHex(0xc2daff);
      win.glassMat.emissive.setHex(idx % 2 === 0 ? 0x6ea2ff : 0x7c94ff);
      win.glassMat.emissiveIntensity = 0.80;
      win.glassMat.envMapIntensity = 0.44;
      win.glassMat.roughness = 0.20;
      win.glassMat.metalness = 0.06;
      win.glassMat.userData.isIceClassGothicGlass = true;
      win.glassMat.needsUpdate = true;
    }
    [-2.20, -1.24, -0.28, 0.68, 1.64].forEach((cy) => {
      const bar = new THREE.Mesh(iceLancetSaddleGeo, leadCameMat);
      bar.position.set(0, cy, -0.018);
      win.group.add(bar);
    });
    [-0.62, 0.62].forEach((cx) => {
      const vBar = new THREE.Mesh(iceLancetVertGeo, leadCameMat);
      vBar.position.set(cx, -0.44, -0.018);
      win.group.add(vBar);
    });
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
        win.glassMat.emissiveIntensity = Math.min(0.90, Math.max(0.72, 0.74 + sun * 0.11 + dusk * 0.04 + night * 0.03));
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

  // 后墙中央哥特蓝紫玫瑰花窗（精准定位于 y = 6.48, r = 1.26：蓝青紫宝石自发光 0.72–0.92 + #1E2538 放射铅条）
  const centerRose = H.createRoseWindow(tracker, { radius: 1.26, theme: 'stained_rose_cathedral_violet' });
  centerRose.group.position.set(0, 6.48, -11.35);
  if (centerRose.glassMat) {
    centerRose.glassMat.color.setHex(0xc2d4ff);
    centerRose.glassMat.emissive.setHex(0x7a96ff);
    centerRose.glassMat.emissiveIntensity = 0.82;
    centerRose.glassMat.envMapIntensity = 0.44;
    centerRose.glassMat.roughness = 0.20;
    centerRose.glassMat.metalness = 0.06;
    centerRose.glassMat.needsUpdate = true;
  }
  {
    const roseCameOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.06, 0.012, 6, 44)), leadCameMat);
    roseCameOuter.position.z = -0.018;
    const roseCameMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.010, 6, 36)), leadCameMat);
    roseCameMid.position.z = -0.018;
    const roseCameSpokeGeo = tracker.geo(new THREE.BoxGeometry(0.013, 2.38, 0.010));
    for (let s = 0; s < 6; s++) {
      const sp = new THREE.Mesh(roseCameSpokeGeo, leadCameMat);
      sp.rotation.z = (s / 6) * Math.PI;
      sp.position.z = -0.018;
      centerRose.group.add(sp);
    }
    centerRose.group.add(roseCameOuter, roseCameMid);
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
      centerRose.glassMat.emissiveIntensity = Math.min(0.92, Math.max(0.72, 0.75 + sun * 0.12 + dusk * 0.04 + night * 0.03));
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

  // 4 幅阿斯拉冰系与总院 GPT 纹章挂旗（H.createHeraldicBannerMesh · banner_asra_ice + banner_asra_grand，不重样、严守 1:2 / 2:3 比例、零压下方油画！）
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

  // 左右两侧墙藏书壁龛（基座底部原生严密贴地 y = 0）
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
  const seatBookColors = [0x1e3a8a, 0x1e40af, 0x334155, 0x0f4c81, 0x312e81, 0x164e63, 0x475569, 0x1d4ed8];

  // 车旋宝瓶形贵族桌腿与椅腿（LatheGeometry 饱满学院比例，适配 0.86m 桌面高与 1.65m 主角尺度）
  const deskLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.020, 0.0),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.028, 0.17),
    new THREE.Vector2(0.048, 0.39),
    new THREE.Vector2(0.036, 0.60),
    new THREE.Vector2(0.052, 0.76),
    new THREE.Vector2(0.048, 0.84),
  ], 12));
  const chairLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.016, 0.0),
    new THREE.Vector2(0.030, 0.045),
    new THREE.Vector2(0.022, 0.19),
    new THREE.Vector2(0.035, 0.34),
    new THREE.Vector2(0.030, 0.50),
  ], 10));
  const legFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.028, 0.080, 10));
  const chairFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.022, 0.058, 10));
  const deskCornerClaspGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.088, 0.095));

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

    // 1. 深胡桃木雕花贵族单人书桌（桌面高 y = 0.86m 协调 1.65m 主角尺度，四角黄铜护角 + 霜银镶边 + 唯一统一深蓝皮革写字垫）
    const deskTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.075, 0.88)), walnutMat);
    deskTop.name = `ice_class_desk_top_${idx}`;
    deskTop.position.set(0, 0.86, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    const deskUnderLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.026, 0.80)), walnutMat);
    deskUnderLip.position.set(0, 0.812, 0);
    const deskBlotter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.008, 0.54)), deskBlotterMat);
    deskBlotter.position.set(-0.08, 0.9015, 0.01);
    deskBlotter.receiveShadow = true;
    unit.add(deskTop, deskUnderLip, deskBlotter);
    // 写字垫四角精致黄铜压角 + 桌角包铜护角
    [[-0.58, -0.24], [0.42, -0.24], [-0.58, 0.26], [0.42, 0.26]].forEach(([bx, bz]) => {
      const bc = new THREE.Mesh(blotterCornerGeo, brassMat);
      bc.position.set(bx, 0.902, bz);
      unit.add(bc);
    });
    [[-0.78, -0.42], [0.78, -0.42], [-0.78, 0.42], [0.78, 0.42]].forEach(([kx, kz]) => {
      const kc = new THREE.Mesh(deskCornerClaspGeo, brassMat);
      kc.position.set(kx, 0.856, kz);
      unit.add(kc);
    });

    // 桌沿冰银镶嵌边条
    const deskTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.024, 0.90)), silverMat);
    deskTrim.position.set(0, 0.822, 0);
    unit.add(deskTrim);

    // 桌下抽屉箱、立体嵌框与黄铜圆环拉手（严格朝南 +Z 面向落座学生）
    const drawer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.18, 0.68)), walnutMat);
    drawer.position.set(0, 0.725, 0);
    const drawerMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.12, 0.03)), silverMat);
    drawerMold.position.set(0, 0.725, 0.34);
    const handle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.01, 6, 14)), brassMat);
    handle.name = `ice_class_desk_handle_${idx}`;
    handle.position.set(0, 0.725, 0.365);
    unit.add(drawer, drawerMold, handle);

    // 四根车旋宝瓶桌腿 + 黄铜足套 + 底部稳固横档（横档位于北侧 -Z 为学生膝部留足净空）
    [[-0.68, -0.34], [0.68, -0.34], [-0.68, 0.34], [0.68, 0.34]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(deskLegGeo, walnutMat);
      leg.position.set(lx, 0, lz);
      leg.castShadow = true;
      const ferrule = new THREE.Mesh(legFerruleGeo, brassMat);
      ferrule.position.set(lx, 0.040, lz);
      unit.add(leg, ferrule);
    });
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 1.32, 8)), walnutMat);
    stretcher.rotation.z = Math.PI * 0.5;
    stretcher.position.set(0, 0.19, -0.24);
    unit.add(stretcher);

    // 3. 精雕弧形木背椅（座高 0.50m 配套 0.86m 书桌，四足黄铜靴套）
    const chair = new THREE.Group();
    chair.name = `ice_class_student_chair_${idx}`;
    chair.position.set(seat.chairDx, 0, seat.chairDz);
    chair.rotation.y = Math.PI + THREE.MathUtils.degToRad(seat.chairYawDeg);

    const cSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.30, 0.055, 16)), walnutMat);
    cSeat.scale.set(1.04, 1.0, 0.92);
    cSeat.position.y = 0.50;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), seatCushionMat);
    cushion.scale.set(1.0, 0.24, 0.9);
    cushion.position.y = 0.525;
    const seatBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.011, 6, 20)), brassMat);
    seatBrassRim.rotation.x = Math.PI * 0.5;
    seatBrassRim.scale.set(1.03, 0.92, 1.0);
    seatBrassRim.position.y = 0.528;

    // 精雕弧形拱背（局部 -Z 经 180° 旋转后稳居南侧 +Z 并向南微倾，符合人体工学弧面）
    const backRig = new THREE.Group();
    backRig.name = `ice_class_chair_back_${idx}`;
    backRig.position.set(0, 0.52, -0.23);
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
    armL.position.y = 0.02;
    const armR = new THREE.Mesh(chairArmGeoR, walnutMat);
    armR.position.y = 0.02;
    chair.add(cSeat, cushion, seatBrassRim, backRig, armL, armR);

    [[-0.23, -0.20], [0.23, -0.20], [-0.23, 0.20], [0.23, 0.20]].forEach(([cx, cz]) => {
      const cleg = new THREE.Mesh(chairLegGeo, walnutMat);
      cleg.position.set(cx, 0, cz);
      cleg.castShadow = true;
      const cFer = new THREE.Mesh(chairFerruleGeo, brassMat);
      cFer.position.set(cx, 0.029, cz);
      chair.add(cleg, cFer);
    });
    unit.add(chair);

    // 每张书桌独一无二的桌面静物细节
    const bookMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: seatBookColors[idx % seatBookColors.length],
      roughness: 0.65,
    }));
    const ty = 0.906; // 严密坐落于 0.86m 书桌写字垫顶面之上，与 layers/ice_class/props.js 100% 同步！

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
      saucer.position.set(0.42, ty + 0.01, -0.08);
      const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.04, 0.075, 12)), pageMat);
      cup.position.set(0.42, ty + 0.052, -0.08);
      const iceLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 10)), iceClearMat);
      iceLid.position.set(0.42, ty + 0.088, -0.08);
      const book = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.05, 0.26)), bookMat);
      book.position.set(-0.14, ty + 0.025, -0.02);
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
  // PASS 1 & 2 霍尔老师的哥特胡桃木×雪瓷雕花讲坛 (x: -4.60, z: -9.85，北移至黑板前方左侧讲学区，正面向南面对 8 位学生！)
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
  lecternGroup.add(lecReliefFrame, lecReliefPanel);

  // 左右两侧精雕雪瓷浮雕侧板 + 四角车削胡桃木附壁柱与鎏金牛腿托（彻底告别生硬四棱台块体）
  [-1, 1].forEach((side) => {
    const sideInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.56, 0.36)), wainscotFieldMat);
    sideInset.position.set(side * 0.48, 0.66, 0);
    sideInset.rotation.z = side * 0.08;
    const lecScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.016, 6, 14, Math.PI)), brassMat);
    lecScroll.position.set(side * 0.54, 1.07, 0);
    lecScroll.rotation.z = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    lecternGroup.add(sideInset, lecScroll);
  });
  const lecColGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.036, 0.80, 10));
  const lecCapGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.032, 0.048, 10));
  [[-0.44, -0.25], [0.44, -0.25], [-0.44, 0.25], [0.44, 0.25]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(lecColGeo, walnutMat);
    col.position.set(px, 0.66, pz);
    const cb = new THREE.Mesh(lecCapGeo, brassMat);
    cb.position.set(px, 0.27, pz);
    const ct = new THREE.Mesh(lecCapGeo, brassMat);
    ct.position.set(px, 1.06, pz);
    lecternGroup.add(col, cb, ct);
  });

  // 倾斜胡桃木倒角诵读台面 + 四角黄铜护角 + 黄铜护书档条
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
  const lecClaspGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.082, 0.075));
  [[-0.64, -0.34], [0.64, -0.34], [-0.64, 0.42], [0.64, 0.42]].forEach(([cx, cz]) => {
    const cl = new THREE.Mesh(lecClaspGeo, brassMat);
    cl.position.set(cx, 1.22 - (cz - 0.04) * 0.178, cz);
    cl.rotation.x = 0.18;
    lecternGroup.add(cl);
  });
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

  // 艾诺学姐留下的极简批注纸条（交互④时轻扬悬浮并泛起魔纹蓝光）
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
  wJambL.position.set(-1.02, 1.8, 0);
  const wJambR = wJambL.clone();
  wJambR.position.x = 1.02;
  const wLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.28, 0.32, 0.4)), trimStoneMat);
  wLintel.position.set(0, 3.66, 0);
  const wDoorPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.82, 3.44, 0.14)), walnutMat);
  wDoorPanel.position.set(0, 1.72, -0.04);
  const wTrimBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 3.16, 0.18)), waterFrameMat);
  wTrimBorder.position.set(0, 1.72, -0.02);
  const wInnerWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 2.98, 0.20)), walnutMat);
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
  waterDoorGroup.add(wJambL, wJambR, wLintel, wDoorPanel, wTrimBorder, wInnerWood, wGlass, wKnobL, wKnobR);
  group.add(waterDoorGroup);

  // B. 左后侧「哥特石拱回廊门」（通往 academy_cloister，微北移至 z = -1.52，与侧廊石墙留足净距零穿模）
  const cloisterDoorGroup = new THREE.Group();
  cloisterDoorGroup.position.set(-15.5, 0, -1.52);
  cloisterDoorGroup.rotation.y = Math.PI * 0.5;
  const cPilL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 3.7, 0.44)), trimStoneMat);
  cPilL.position.set(-1.08, 1.85, 0);
  const cPilR = cPilL.clone();
  cPilR.position.x = 1.08;
  const cArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.08, 0.20, 10, 22, Math.PI)), trimStoneMat);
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
  cloisterDoorGroup.add(cPilL, cPilR, cArch, cVoid);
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
  flowerDoorGroup.add(fPilL, fPilR, fArch, fGlass, fMidMullion, flowerDoorGlow);
  group.add(flowerDoorGroup);

  // 左右半开放哥特侧廊屏风石墙（精确收口于三座侧门之间，零穿插门框与前景拱廊）
  const sideButtressL1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 1.32)), trimStoneMat);
  sideButtressL1.position.set(-15.65, 2.6, -3.54);
  const sideButtressL2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 0.24)), trimStoneMat);
  sideButtressL2.position.set(-15.65, 2.6, -0.09);
  const sideButtressL3 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 1.02)), trimStoneMat);
  sideButtressL3.position.set(-15.65, 2.6, 2.88);
  const sideCorniceL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.36, 7.6)), trimStoneMat);
  sideCorniceL.position.set(-15.65, 5.22, -0.4);

  const sideButtressR1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 2.16)), trimStoneMat);
  sideButtressR1.position.set(15.65, 2.6, -2.02);
  const sideButtressR2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 5.2, 1.48)), trimStoneMat);
  sideButtressR2.position.set(15.65, 2.6, 2.48);
  const sideCorniceR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.36, 6.8)), trimStoneMat);
  sideCorniceR.position.set(15.65, 5.22, 0.0);
  group.add(
    sideButtressL1, sideButtressL2, sideButtressL3, sideCorniceL,
    sideButtressR1, sideButtressR2, sideCorniceR
  );

  // =========================================================================
  // 墙角冰晶簇（原生岩基坐地 y=0，内收避让窗下冰霜地垫）与天花冰晶吊灯
  // =========================================================================
  const cornerCrystals = [];
  const crystalSpecs = [
    [-13.85, 0, -10.05, 1.12],
    [13.85, 0, -10.05, 1.18],
    [-14.65, 0, 2.35, 0.65],
    [14.65, 0, 2.25, 0.72],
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
  // PASS 4 创意亮点①：寒冰棱镜·七彩霜光折射仪（前移至 x: 1.92, z: -2.42，彻底脱离右前课桌椅呼吸间距 >= 1.2m，基座左缘 x=1.36 > 蓝地毯 1.25！）
  // =========================================================================
  const prismRig = new THREE.Group();
  prismRig.name = 'ice_class_prism_rig';
  prismRig.position.set(1.92, 0, -2.42);

  // 车旋雪瓷大理石×深青石贵族光学基柱（精致收束 r=0.56，四向黄铜卷涡托架）
  const pPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.56, 0.16, 12)), deepSlateMat);
  pPlinth.name = 'ice_class_prism_base';
  pPlinth.position.y = 0.08;
  const pColumnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.16),
    new THREE.Vector2(0.40, 0.16),
    new THREE.Vector2(0.33, 0.26),
    new THREE.Vector2(0.21, 0.44),
    new THREE.Vector2(0.18, 0.72),
    new THREE.Vector2(0.26, 0.88),
    new THREE.Vector2(0.33, 0.96),
    new THREE.Vector2(0.29, 1.00),
  ], 20));
  const pColumn = new THREE.Mesh(pColumnGeo, trimStoneMat);
  pColumn.castShadow = true;
  const pBrassRingBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.40, 0.020, 8, 28)), brassMat);
  pBrassRingBase.rotation.x = Math.PI * 0.5;
  pBrassRingBase.position.y = 0.18;
  const pBrassWaist = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.016, 8, 24)), brassMat);
  pBrassWaist.rotation.x = Math.PI * 0.5;
  pBrassWaist.position.y = 0.58;
  const pBrassCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.024, 8, 24)), brassMat);
  pBrassCollar.rotation.x = Math.PI * 0.5;
  pBrassCollar.position.y = 0.98;
  const pSpindle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.062, 0.14, 12)), brassMat);
  pSpindle.position.y = 1.05;
  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * Math.PI * 2 + Math.PI * 0.25;
    const pScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.014, 6, 14, Math.PI)), brassMat);
    pScroll.position.set(Math.cos(sa) * 0.24, 0.84, Math.sin(sa) * 0.24);
    pScroll.rotation.y = -sa;
    pScroll.rotation.z = -Math.PI * 0.5;
    prismRig.add(pScroll);
  }
  prismRig.add(pPlinth, pColumn, pBrassRingBase, pBrassWaist, pBrassCollar, pSpindle);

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

  // 5 道冰蓝与七彩光谱折射光柱（全员正仰角 elev >= +0.08 且收束长度 <= 9.2m，彻底消灭光柱向下刺穿地板 -1.32m！）
  const spectrumFanGroup = new THREE.Group();
  spectrumFanGroup.position.set(0, 1.56, 0);
  const beamConfigs = [
    { az: -1.14, elev: 0.08, len: 8.6, colA: 0x38bdf8, colB: 0x818cf8, shift: 0.0 },
    { az: -0.56, elev: 0.22, len: 8.4, colA: 0x67e8f9, colB: 0xc084fc, shift: 1.2 },
    { az: 0.0,   elev: 0.38, len: 8.2, colA: 0xe0f2fe, colB: 0x60a5fa, shift: 2.4 },
    { az: 0.56,  elev: 0.22, len: 8.4, colA: 0x5eead4, colB: 0x7dd3fc, shift: 3.6 },
    { az: 1.14,  elev: 0.08, len: 8.6, colA: 0x93c5fd, colB: 0xf0abfc, shift: 4.8 },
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
  // PASS 2 & 3 右侧窗畔 3.4m 高精密黄铜与冰晶「测温水晶柱」（x: 10.6, z: -3.0，枫丹仪器级双铜立柱 + 抱箍法兰联结结构）
  // =========================================================================
  const thermoGroup = new THREE.Group();
  thermoGroup.position.set(10.6, 0, -3.0);

  // 三阶深青石×雪瓷大理石×黄铜雕花底座
  const tStep1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.64, 0.16, 12)), deepSlateMat);
  tStep1.position.y = 0.08;
  const tStepMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 12)), trimStoneMat);
  tStepMid.position.y = 0.23;
  const tStep2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.22, 12)), brassMat);
  tStep2.position.y = 0.41;
  const tBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.022, 8, 28)), brassMat);
  tBaseRing.rotation.x = Math.PI * 0.5;
  tBaseRing.position.y = 0.165;
  const tWaistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.020, 8, 24)), silverMat);
  tWaistRing.rotation.x = Math.PI * 0.5;
  tWaistRing.position.y = 0.51;
  thermoGroup.add(tStep1, tStepMid, tStep2, tBaseRing, tWaistRing);

  // 背后精密刻度黄铜面板 + 精雕双侧铜立柱与三道联结抱箍（彻底消除背板悬离感）
  const scaleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: thermoScaleTex,
    roughness: 0.35,
    metalness: 0.45,
  }));
  const scaleFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 2.48, 0.06)), walnutMat);
  scaleFrame.position.set(0, 1.74, -0.22);
  const scaleBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 2.38, 0.04)), scaleMat);
  scaleBoard.position.set(0, 1.74, -0.185);
  thermoGroup.add(scaleFrame, scaleBoard);

  // 左右对称细车削黄铜支撑柱（连接底座与顶冠，严密挟持刻度背板）
  [-0.275, 0.275].forEach((sx) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 2.54, 10)), brassMat);
    rod.position.set(sx, 1.75, -0.16);
    const rodCapB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.06, 10)), brassMat);
    rodCapB.position.set(sx, 0.53, -0.16);
    const rodCapT = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.030, 0.07, 10)), brassMat);
    rodCapT.position.set(sx, 3.01, -0.16);
    thermoGroup.add(rod, rodCapB, rodCapT);
  });

  // 高透玻璃外管与三道带后伸联结臂的黄铜法兰抱箍
  const glassTubeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef9ff,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.42,
  }));
  const glassTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.175, 0.175, 2.48, 18)), glassTubeMat);
  glassTube.position.y = 1.74;
  thermoGroup.add(glassTube);

  [0.64, 1.74, 2.84].forEach((ry) => {
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.195, 0.026, 8, 22)), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = ry;
    const bridgeBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.036, 0.20)), brassMat);
    bridgeBar.position.set(0, ry, -0.14);
    thermoGroup.add(collar, bridgeBar);
  });

  // 内部动态液柱（随交互变冷骤降并转为深邃幽蓝）
  const mercuryGeo = tracker.geo(new THREE.CylinderGeometry(0.102, 0.102, 1.0, 14));
  mercuryGeo.translate(0, 0.5, 0);
  const mercuryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.88,
    roughness: 0.12,
  }));
  const mercuryColumn = new THREE.Mesh(mercuryGeo, mercuryMat);
  mercuryColumn.position.y = 0.54;
  mercuryColumn.scale.y = 1.48; // 标准低温高度
  thermoGroup.add(mercuryColumn);

  // 顶部星环霜冠（双层黄铜穹冠 + 霜银星环 + 多面寒晶顶针，总高 3.45m）
  const tCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.21, 0.16, 16)), brassMat);
  tCap.position.y = 3.04;
  const tCrownRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.018, 8, 24)), silverMat);
  tCrownRing.rotation.x = Math.PI * 0.5;
  tCrownRing.position.y = 3.12;
  const tFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), iceClearMat);
  tFinial.scale.set(0.75, 1.65, 0.75);
  tFinial.position.y = 3.32;
  const thermoLight = new THREE.PointLight(0x38bdf8, 1.35, 9.5, 1.6);
  thermoLight.position.set(0, 2.1, 0.45);
  thermoGroup.add(tCap, tCrownRing, tFinial, thermoLight);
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

    // 微交互④ 艾诺学姐极简批注纸条
    noteIdx: 0,
    noteLift: 0,

    // 微交互⑤ 希尔维亚的霜花坐席
    sylviaAura: 0,
  };

  const ainoNotes = [
    '艾诺学姐的霜晶批注（一）：「温度先于形态。水无定势，冰有根基——霍尔老师懒得写上黑板，我替你记在纸角。」',
    '艾诺学姐的霜晶批注（二）：「别急着去造一座漂亮的塔。先听见地板下零点三度的回音。」',
    '艾诺学姐的霜晶批注（三）：「八个座位已经足够清静了。魔力越安静，冰墙的接缝才越听话。」',
  ];

  const interMarkers = [];
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interMarkers.push({ mk, x, z });
  }

  addInteractMarker(1.92, -1.25, 0x67e8f9);
  addInteractMarker(5.4, -1.1, 0x38bdf8);
  addInteractMarker(10.2, -1.6, 0x93c5fd);
  addInteractMarker(-4.60, -2.05, 0xfde68a);
  addInteractMarker(-8.6, -1.2, 0xbae6fd);

  const interactables = [
    {
      id: 'ice_prism_refract',
      label: '寒冰棱镜·七彩霜光折射仪',
      prompt: '按 [E] 转动寒冰棱镜分光仪',
      x: 1.92,
      z: -1.25,
      radius: 1.65,
      onInteract(actCtx) {
        state.prismBoost = 1.0;
        state.prismActiveTimer = 8.5;
        actCtx.playSfx('crystal');
        actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.4, x: 1.92, y: 1.9, z: -2.42 });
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
      label: '艾诺学姐留下的极简批注纸条',
      prompt: '按 [E] 阅读霍尔讲台边艾诺学姐的批注纸条',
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

  // NPC 彩蛋：艾诺学姐（六年级冰系前辈，课前早到在黑板前温习冰晶构型，顺便等随时想下班的霍尔老师）
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺',
      x: -6.00,
      z: -9.70,
      facing: 1,
      height: 2.42,
      greeting: '霍尔老师大概又在走廊外慢悠悠翻闲书。趁开课前，把注意力放回空气里最细微的那一度温差上——作为六年级学姐，你的冰晶够稳，再压实一分就行。',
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

    // 6. 微交互④：艾诺学姐批注纸条轻扬与冰蓝魔纹闪光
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["ice_class"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["ice_class"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/ice_class/far.js
 * Squad S6 远景层专精增强 — 阿斯拉 · 冰系八座静室（ice_class）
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

const ROSE_WINDOW = { x: 0.0, y: 6.48, radius: 1.26 };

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

      // 4 扇哥特霜窗彩色玻璃主体：createGothicWindow 使用 ShapeGeometry 嵌于 (wx, 4.95, -11.465)
      if (
        (gType === 'ShapeGeometry' ||
          (gType === 'PlaneGeometry' &&
            Math.abs((params.width || 0) - 2.55) < 0.08 &&
            Math.abs((params.height || 0) - 6.1) < 0.08)) &&
        Math.abs(tmpWorld.z - (-11.465)) < 0.35 &&
        Math.abs(tmpWorld.y - 4.95) < 0.65 &&
        FROST_WINDOWS.some((w) => Math.abs(tmpWorld.x - w.x) < 0.55) &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        (obj.material.userData?.isIceClassGothicGlass || obj.material.map || obj.material.emissiveMap)
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      // 中央哥特玫瑰花窗玻璃盘：CircleGeometry(1.26*0.99) at (0, 6.48, -11.40)
      if (
        gType === 'CircleGeometry' &&
        Math.abs((params.radius || 0) - ROSE_WINDOW.radius) < 0.22 &&
        Math.abs(tmpWorld.x) < 0.3 &&
        Math.abs(tmpWorld.y - ROSE_WINDOW.y) < 0.35 &&
        Math.abs(tmpWorld.z - (-11.40)) < 0.30 &&
        obj.material
      ) {
        found.roseDisc = obj;
      }
    });
  }
  group.userData.farProbeMatched = {
    backWall: !!found.backWall,
    dadoRail: !!found.dadoRail,
    gothicPanes: found.gothicPanes.length,
    frostOverlays: found.frostOverlays.length,
    roseDisc: !!found.roseDisc,
  };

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
      // 与 createGothicWindow(2.55, 6.1) @ y=4.95（bottomY=1.90, springY=7.085, apexY=9.074）严格毫米级同心内缩，零角缝
      const halfOpenW = 1.25;
      const x0 = ws.x - halfOpenW;
      const x1 = ws.x + halfOpenW;
      const yBot = 1.92;
      const ySpring = 7.085;
      const yApex = 9.05;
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

      // 深窗洞外侧冰银细横楣（仅于起拱线 ySpring 轻衬建筑纵深，不横切中央雪峰景框）
      const outerH2 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(halfOpenW * 2, 0.036, 0.06)),
        revealSilverMat
      );
      outerH2.position.set(ws.x, ySpring, BACK_WALL_Z - 0.36);

      group.add(leftRev, rightRev, botRev, soffit, outerH2);
    }

    // 中央哥特玫瑰花窗圆形透光开孔与深石圆筒内衬
    const roseHoleR = ROSE_WINDOW.radius - 0.05;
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

  // 1c. 彩绘边框 + 澄澈半透中窗透景贴图：保留外缘精致冰蓝彩璃边饰，中央双尖拱窗心极通透映出 ice_class_far.webp 雪峰全景
  function makeLancetBorderAlphaTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');

    // 外围哥特尖拱彩璃画框默认高不透明度（清晰保留圣礼拜堂级钴蓝金边纹饰）
    g.fillStyle = '#e8e8e8';
    g.fillRect(0, 0, w, h);

    // 挖空左右双尖拱清晰观景窗心（仅留约 13% 清冷霜蓝滤光，100% 透见窗外雪峰与冬空！）
    g.fillStyle = '#222222';
    const panes = [
      [34, 120],
      [136, 222],
    ];
    for (let p = 0; p < panes.length; p++) {
      const x0 = panes[p][0];
      const x1 = panes[p][1];
      const xm = (x0 + x1) * 0.5;
      g.beginPath();
      g.moveTo(x0, 456);
      g.lineTo(x0, 168);
      g.quadraticCurveTo(x0, 122, xm, 96);
      g.quadraticCurveTo(x1, 122, x1, 168);
      g.lineTo(x1, 456);
      g.closePath();
      g.fill();
    }

    // 拱顶中央三叶玫瑰透光眼（轻透雪山高空）
    g.beginPath();
    g.arc(w * 0.5, 58, 26, 0, Math.PI * 2);
    g.fillStyle = '#505050';
    g.fill();

    // 窗心极细菱形铅条暗影（保留古典学院琉璃工艺感而不遮挡雪峰轮廓）
    g.strokeStyle = 'rgba(130, 130, 130, 0.55)';
    g.lineWidth = 1.4;
    for (let y = 160; y <= 440; y += 56) {
      g.beginPath();
      g.moveTo(34, y);
      g.lineTo(120, y);
      g.moveTo(136, y);
      g.lineTo(222, y);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const lancetAlphaTex = makeLancetBorderAlphaTex();
  const translucentGlassMats = [];
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const mat = found.gothicPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      alphaMap: mat.alphaMap,
      depthWrite: mat.depthWrite,
      emissiveIntensity: mat.emissiveIntensity,
    };
    mat.transparent = true;
    mat.alphaMap = lancetAlphaTex;
    mat.opacity = lancetAlphaTex ? 0.92 : 0.22;
    mat.depthWrite = false;
    mat.emissiveIntensity = Math.min(0.90, Math.max(0.72, prev.emissiveIntensity || 0.80));
    mat.needsUpdate = true;
    translucentGlassMats.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.alphaMap = prev.alphaMap;
      mat.depthWrite = prev.depthWrite;
      mat.emissiveIntensity = prev.emissiveIntensity;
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
      emissiveIntensity: mat.emissiveIntensity,
    };
    mat.transparent = true;
    mat.opacity = 0.58;
    mat.depthWrite = false;
    mat.emissiveIntensity = Math.min(0.92, Math.max(0.72, prev.emissiveIntensity || 0.82));
    mat.needsUpdate = true;
    roseGlassMat = mat;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.emissiveIntensity = prev.emissiveIntensity;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外微弧雪峰全景画幅（assets/world3d/backdrops/ice_class_far.webp）
  //    几何校核：width=84, curveRadius=118 => 弧端最前处 z = -16.10m < BACK_WALL_Z - 1.5 (-13.10m)
  //    高度 24.5m、中心 y = 7.65，精准使雪峰主峰落入 4 扇高窗与中央玫瑰花窗透景视线中央，且严格控亮防泛白过曝
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/ice_class_far.webp',
    fallbackType: 'academy',
    width: 84,
    height: 24.5,
    curveRadius: 118,
    fog: true,
    opacity: 1.0,
    tint: 0xecf6ff,
    edgeFade: false,
    emissiveIntensity: 0.42,
    parallax: 0.11,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 7.65, -23.5);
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

  // 4 扇高窗外上檐垂挂细长晶莹冰棱（精确贴合窗外石拱顶 ySpring=7.085, yApex=9.05）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.52, 6));
  icicleGeo.rotateX(Math.PI);
  for (let i = 0; i < FROST_WINDOWS.length; i++) {
    const ws = FROST_WINDOWS[i];
    const icicleOffsets = [-0.92, -0.58, -0.22, 0.24, 0.62, 0.94];
    const ySpring = 7.085;
    const yApex = 9.05;
    const ctrlY = ySpring + (yApex - ySpring) * 0.62;
    for (let k = 0; k < icicleOffsets.length; k++) {
      const ox = icicleOffsets[k];
      const u = Math.min(0.98, Math.abs(ox) / 1.25);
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

  // 4a. 沿 4 扇澄蓝霜窗斜射静室的轻盈微尘束（克制通透，不糊窗景）
  for (let i = 0; i < FROST_WINDOWS.length; i++) {
    const ws = FROST_WINDOWS[i];
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(36 * moteScale),
      width: ws.w * 1.12,
      height: 5.8,
      depth: 3.6,
      colors: [0xf4faff, 0xbae6fd, 0x7dd3fc, 0xfff3cb],
      size: 16,
      opacity: 0.36,
      speed: 0.22,
      seed: 409 + i * 37,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.45,
      ws.y - 1.35,
      -8.25
    );
    beamMotes.group.rotation.set(0.42, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.36, kind: 'interior' });
  }

  // 4b. 中央哥特玫瑰花窗斜洒的冰青淡金微尘束
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(38 * moteScale),
    width: 2.8,
    height: 5.2,
    depth: 3.8,
    colors: [0xf8fcff, 0xbae6fd, 0x93c5fd, 0xfff1c6],
    size: 17,
    opacity: 0.34,
    speed: 0.20,
    seed: 613,
  });
  roseMotes.group.position.set(0, 4.55, -7.85);
  roseMotes.group.rotation.set(0.44, 0, -0.04);
  group.add(roseMotes.group);
  moteHandles.push({ handle: roseMotes, baseOpacity: 0.34, kind: 'interior' });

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

  // 4e. 4 扇高窗与玫瑰花窗极克制清冷辉晕（严格 opacity <= 0.08，彻底杜绝 #FFFFFF 死白过曝）
  const winGlowSprites = [];
  for (let i = 0; i < FROST_WINDOWS.length; i++) {
    const ws = FROST_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x9bd6ff,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y + 0.2, -11.45);
    sp.scale.set(ws.w * 1.65, ws.h * 1.05, 1);
    group.add(sp);
    winGlowSprites.push({ mat: spMat, phase: i * 1.45, baseOp: 0.05 });
  }
  {
    const roseSpMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x9bd6ff,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const roseSp = new THREE.Sprite(roseSpMat);
    roseSp.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, -11.46);
    roseSp.scale.set(ROSE_WINDOW.radius * 2.4, ROSE_WINDOW.radius * 2.4, 1);
    group.add(roseSp);
    winGlowSprites.push({ mat: roseSpMat, phase: 2.8, baseOp: 0.05 });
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
      const op = found.frostOverlays[0].material.opacity || 0.26;
      return THREE.MathUtils.clamp((op - 0.30) / 0.26, 0, 1);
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

    // 5a. 更新窗外雪峰弧幕（相机 X 视差 + 克制自然色调，雪峰明暗清晰零死白过曝）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -9.5, camMeta.maxX ?? 9.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpColA.copy(colBackdropEmDawn);
      if (dusk > 0.01) tmpColA.lerp(colBackdropEmDusk, dusk * 0.52);
      if (night > 0.01) tmpColA.lerp(colBackdropEmNight, night * 0.72);
      backdrop.material.emissive.copy(tmpColA);
      backdrop.material.emissiveIntensity = Math.min(
        0.64,
        0.40 + sun * 0.14 + dusk * 0.08 + night * 0.12 + frostMix * 0.06 + lightning * 0.28
      );
    }

    // 5b. 同步高窗彩框半透琉璃微调（alphaMap 保留精致外缘彩窗边框 + 窗心清透赏雪峰）
    const targetPaneOp = lancetAlphaTex
      ? Math.min(0.98, 0.90 + frostMix * 0.06 + night * 0.02)
      : (0.20 + frostMix * 0.12 + night * 0.04);
    for (let i = 0; i < translucentGlassMats.length; i++) {
      translucentGlassMats[i].opacity = targetPaneOp;
    }
    if (roseGlassMat) {
      roseGlassMat.opacity = Math.min(0.72, 0.56 + frostMix * 0.10 + night * 0.04);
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

    // 5g. 窗沿霜辉精灵极克制微呼吸（严格锁定 opacity <= 0.08，绝不泛白过曝）
    tmpColA.copy(colWinDawn);
    if (dusk > 0.01) tmpColA.lerp(colWinDusk, dusk * 0.65);
    if (night > 0.01) tmpColA.lerp(colWinNight, night * 0.72);
    const glowBoost = 0.85 + sun * 0.18 + dusk * 0.15 + night * 0.15 + frostMix * 0.2 + lightning * 0.25;
    for (let i = 0; i < winGlowSprites.length; i++) {
      const wg = winGlowSprites[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 1.9 + wg.phase);
      wg.mat.color.copy(tmpColA);
      wg.mat.opacity = Math.min(0.08, wg.baseOp * glowBoost * breathe);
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
 * Squad S6 近景框景、中景建筑精修与接触阴影层 — 阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 中央玫瑰花窗 PBR 贴图通道可逆同步（完整保留 createRoseWindow 原生 12 辐细石肋与 3 同心石环，零重复窗棂叠压），dispose() 100% 复原。
 * 2. R2 电影级前景雪瓷哥特石拱框景（z = 4.10 > walkBounds.maxZ + 0.5）：
 *    五跨连续斜角雪瓷哥特石拱（中央主跨净宽 10.4m，完整留空 hero/near/props/far 四机位视野）。
 * 3. R3 中景静室立面精修：4 扇高窗银霜窗台嵌条、顶檐哥特石雕齿饰、魔导黑板雕花顶冠、
 *    侧廊屏风线脚与阿斯拉纹章挂旗（与 scenes/ice_class.js 护墙/壁柱/讲台/吊灯/玫瑰花窗零冲突）。
 * 4. R4 全员静谧接触阴影扎根（八座研习台与座椅、霍尔讲台、寒晶棱镜、西翼共鸣门龛、测温柱、壁柱与霜晶底座全覆盖）。
 */

const WIN_XS = [-15.5, -9.5, 9.5, 15.5];
const PILASTER_XS = [-18.5, -12.6, -6.4, 6.4, 12.6, 18.5];
const SEAT_COORDS = [
  { x: -7.2, z: -5.25, chairDx:  0.08, chairDz: 0.74, chairYawDeg:  11.5 },
  { x: -3.2, z: -5.25, chairDx: -0.04, chairDz: 0.64, chairYawDeg:  -6.5 },
  { x:  3.2, z: -5.25, chairDx:  0.03, chairDz: 0.70, chairYawDeg:   8.0 },
  { x:  7.2, z: -5.25, chairDx: -0.06, chairDz: 0.66, chairYawDeg: -10.5 },
  { x: -7.2, z: -8.05, chairDx:  0.05, chairDz: 0.68, chairYawDeg:   5.5 },
  { x: -3.2, z: -8.05, chairDx: -0.03, chairDz: 0.72, chairYawDeg:  -8.5 },
  { x:  3.2, z: -8.05, chairDx:  0.04, chairDz: 0.63, chairYawDeg:   4.5 },
  { x:  7.2, z: -8.05, chairDx: -0.05, chairDz: 0.71, chairYawDeg:  -9.5 },
];

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_class_layer_near';

  // dispose() 时 100% 无损恢复对 built.group 所做的任何材质通道改动
  const restorers = [];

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
  const plasterNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.plaster);
  const plasterBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.plaster);
  const plasterRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.plaster);
  const marbleNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.marble);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.30, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const baseN = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const baseB = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const baseR = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const tiled = rx !== 1 || ry !== 1;
    const nMap = baseN ? (tiled ? cloneRepeatMap(baseN, rx, ry) : baseN) : null;
    const bMap = !nMap && baseB ? (tiled ? cloneRepeatMap(baseB, rx, ry) : baseB) : null;
    const rMap = baseR ? (tiled ? cloneRepeatMap(baseR, rx, ry) : baseR) : null;
    const out = {};
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (bMap) {
      out.bumpMap = bMap;
      out.bumpScale = bumpScale;
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  function refineArchStone(arch, kind = 'plaster') {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    if (nMap) {
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(isMarble ? 0.24 : 0.30, isMarble ? 0.24 : 0.30);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.016;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.62 : 0.72;
    sm.needsUpdate = true;
    return arch;
  }

  // =========================================================================
  // 共享雪瓷整石与冰银 PBR 材质库（全部由 tracker 统一释放）
  // =========================================================================
  const mats = {
    carvedStoneTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd5e3f3,
      ...makeStoneSurface('plaster', 1, 1, 0.32, 0.018),
      roughness: 0.68,
      metalness: 0.08,
    })),
    carvedStoneFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f6,
      ...makeStoneSurface('plaster', 14, 1, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      ...makeStoneSurface('marble', 1, 1, 0.26, 0.016),
      roughness: 0.24,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f6,
      ...makeStoneSurface('marble', 1, 1, 0.28, 0.018),
      roughness: 0.3,
      metalness: 0.08,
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
    crystalPrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xcff2ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.24,
      roughness: 0.05,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.82,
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
  // 0. 定位中央玫瑰花窗玻璃盘（对接 worldTex.roseWindow 完整 PBR 通道，dispose 100% 还原）
  // =========================================================================
  let baseRoseDisc = null;
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (baseRoseDisc || !obj || !obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type !== 'CircleGeometry') return;
      obj.getWorldPosition(tmpWorld);

      // 定位中央玫瑰花窗玻璃盘（CircleGeometry at x≈0, y≈6.48, z≈-11.40）
      if (
        Math.abs(tmpWorld.x) < 0.35 &&
        Math.abs(tmpWorld.y - 6.48) < 0.45 &&
        Math.abs(tmpWorld.z - (-11.40)) < 0.35
      ) {
        baseRoseDisc = obj;
      }
    });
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
    const arch = refineArchStone(H.createExtrudedGothicArch(tracker, {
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
    }), 'plaster');
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 双联石柱接缝处雪瓷大理石线脚、银霜柱头、实心拱肩石壁、拱肩冰星饰徽与无缝穹顶檐口
  const coupledPierXs = [-16.38, -5.46, 5.46, 16.38];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 6.0, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.26, 0.84));
  const seamSilverBandGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.065, 0.88));
  const spandrelStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));
  // 贴合外双联拱交界曲线的实心雪瓷拱肩实体（严守拱洞净宽零侵入，稳固承托拱肩冰星与前景仪仗旗托臂）
  const outerSpandrelShapeR = new THREE.Shape();
  outerSpandrelShapeR.moveTo(-0.24, 6.08);
  outerSpandrelShapeR.quadraticCurveTo(-0.46, 7.85, -2.10, 9.04);
  outerSpandrelShapeR.lineTo(1.05, 9.04);
  outerSpandrelShapeR.quadraticCurveTo(0.24, 7.85, 0.16, 6.08);
  outerSpandrelShapeR.closePath();
  const outerSpandrelGeoR = tracker.geo(new THREE.ExtrudeGeometry(outerSpandrelShapeR, {
    depth: 0.52,
    bevelEnabled: false,
    curveSegments: 14,
  }));
  outerSpandrelGeoR.translate(0, 0, -0.26);
  const outerSpandrelShapeL = new THREE.Shape();
  outerSpandrelShapeL.moveTo(-0.16, 6.08);
  outerSpandrelShapeL.quadraticCurveTo(-0.24, 7.85, -1.05, 9.04);
  outerSpandrelShapeL.lineTo(2.10, 9.04);
  outerSpandrelShapeL.quadraticCurveTo(0.46, 7.85, 0.24, 6.08);
  outerSpandrelShapeL.closePath();
  const outerSpandrelGeoL = tracker.geo(new THREE.ExtrudeGeometry(outerSpandrelShapeL, {
    depth: 0.52,
    bevelEnabled: false,
    curveSegments: 14,
  }));
  outerSpandrelGeoL.translate(0, 0, -0.26);

  coupledPierXs.forEach((px) => {
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 3.0, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.carvedStoneTrim);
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
    if (Math.abs(px) > 10.0) {
      const spandrelWall = new THREE.Mesh(px > 0 ? outerSpandrelGeoR : outerSpandrelGeoL, mats.carvedStoneTrim);
      spandrelWall.position.set(px, 0, frontArchZ);
      fgGroup.add(spandrelWall);
    }
  });

  // 前景顶部连续雪瓷拱肩檐口横带（严丝合缝衔接 z = 4.10 处的 y = 9.37 穹顶弧面；彻底移除穿模石柱的粗糙前景冰晶桶）
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.2, 0.34, 0.76)), mats.carvedStoneFrieze);
  fgCornice.position.set(0, 9.22, frontArchZ);
  const fgSilverFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.4, 0.065, 0.82)), mats.brushedSilver);
  fgSilverFillet.position.set(0, 9.04, frontArchZ);
  fgGroup.add(fgCornice, fgSilverFillet);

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

  // 前景侧跨冰蓝银边垂坠窄帷幕（严格位于中央拱柱外侧 |x| >= 6.08，贴靠拱背 frontArchZ - 0.32 并补霜银悬臂锚入双联石柱零浮空！）
  const fgCurtainConfigs = [
    { x: -17.05, pierX: -16.38, w: 0.88, phase: 0.5 },
    { x:  -6.12, pierX:  -5.46, w: 0.88, phase: 1.7 },
    { x:   6.12, pierX:   5.46, w: 0.88, phase: 2.9 },
    { x:  17.05, pierX:  16.38, w: 0.88, phase: 4.1 },
  ];
  const fgCurtainZ = frontArchZ - 0.32;
  const curtainRodY = 3.05 + 5.2 * 0.5 + 0.03; // 5.68
  const curtainPlateGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.38, 0.06));
  const curtainPegGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.052, 0.16));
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

    // 锚入相邻实心双联石柱背面的霜银壁锚板 + 水平悬挑梁 + 斜撑（确保帘杆 100% 物理承重零浮空）
    const outDir = cc.x < cc.pierX ? -1 : 1;
    const anchorX = cc.pierX + outDir * 0.12;
    const outerX = cc.x + outDir * (cc.w * 0.44);
    const beamLen = Math.abs(outerX - anchorX) + 0.10;
    const beamMidX = (anchorX + outerX) * 0.5;
    const wallPlate = new THREE.Mesh(curtainPlateGeo, mats.brushedSilver);
    wallPlate.position.set(anchorX, curtainRodY + 0.10, frontArchZ - 0.25);
    const depthPeg = new THREE.Mesh(curtainPegGeo, mats.brushedSilver);
    depthPeg.position.set(anchorX, curtainRodY, frontArchZ - 0.27);
    const cantiBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(beamLen, 0.052, 0.068)), mats.brushedSilver);
    cantiBeam.position.set(beamMidX, curtainRodY + 0.045, fgCurtainZ);
    const braceDx = (cc.x - anchorX) * 0.72;
    const braceDy = 0.28;
    const braceLen = Math.hypot(braceDx, braceDy);
    const cantiBrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, braceLen, 6)), mats.brushedSilver);
    cantiBrace.position.set(anchorX + braceDx * 0.5, curtainRodY + 0.045 + braceDy * 0.5, fgCurtainZ + 0.03);
    cantiBrace.rotation.z = Math.atan2(braceDx, braceDy);
    fgGroup.add(wallPlate, depthPeg, cantiBeam, cantiBrace);
  });

  // =========================================================================
  // 2. R3 中景静室立面解积木化：哥特尖拱霜窗肋、玫瑰花窗石辐、护墙浮雕、壁柱与讲台雕花
  // =========================================================================
  const facadeGroup = new THREE.Group();
  facadeGroup.name = 'ice_class_near_midground_facade';
  group.add(facadeGroup);

  // 2a. 4 扇哥特霜花高窗统一窗台线脚精修（严格保留 createGothicWindow 原生一体雕花石窗框与卷草托脚，
  //     仅于斜坡窗台前沿镶嵌一条纤细拉丝霜银饰条；彻底移除重复窗框、叠压托板与室内图钉冰棱）
  const sillTrimGeo = tracker.geo(new THREE.BoxGeometry(3.26, 0.026, 0.055));
  WIN_XS.forEach((wx) => {
    const sillSilver = new THREE.Mesh(sillTrimGeo, mats.brushedSilver);
    sillSilver.position.set(wx, 1.855, -11.03);
    facadeGroup.add(sillSilver);
  });

  // 2b. 中央哥特玫瑰花窗 PBR 通道对接（完全保留 createRoseWindow 原生 12 辐细石肋与 3 同心石环，杜绝双套窗棂重叠 Z-fighting）
  const roseWinTex = safeTex(() => worldTex && typeof worldTex.roseWindow === 'function' && worldTex.roseWindow('stained_rose_cathedral_violet'));
  if (roseWinTex) {
    const rUd = roseWinTex.userData || {};
    if (baseRoseDisc && baseRoseDisc.material) {
      const rm = baseRoseDisc.material;
      const prev = {
        map: rm.map,
        emissiveMap: rm.emissiveMap,
        normalMap: rm.normalMap,
        roughnessMap: rm.roughnessMap,
      };
      rm.map = roseWinTex;
      rm.emissiveMap = rUd.emissiveMap || roseWinTex;
      if (rUd.normalMap) rm.normalMap = rUd.normalMap;
      if (rUd.roughnessMap) rm.roughnessMap = rUd.roughnessMap;
      rm.needsUpdate = true;
      restorers.push(() => {
        rm.map = prev.map;
        rm.emissiveMap = prev.emissiveMap;
        rm.normalMap = prev.normalMap;
        rm.roughnessMap = prev.roughnessMap;
        rm.needsUpdate = true;
      });
    }
  }

  // 2c. 后墙顶檐下方连续哥特石雕齿饰（InstancedMesh 单批次高效渲染；护墙与壁柱已统一归口至 scenes/ice_class.js 零跨层冲突）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.2));
    const dentilXs = [];
    for (let dx = -24.8; dx <= 24.8; dx += 0.62) dentilXs.push(dx);
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.carvedStoneTrim, dentilXs.length);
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

  // 2d. 魔导黑板（x = 0, y = 3.16, h = 3.08, z = -11.32）雕花顶冠檐饰与四角霜银徽钉
  const boardCrown = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.72, 0.14, 0.26)),
    mats.walnutTrim
  );
  boardCrown.position.set(0, 4.76, -11.28);
  const boardSilverTrim = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.76, 0.036, 0.28)),
    mats.brushedSilver
  );
  boardSilverTrim.position.set(0, 4.68, -11.26);
  const boardCenterCrest = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.12, 0)),
    mats.crystalPrism
  );
  boardCenterCrest.scale.set(1.2, 0.78, 0.42);
  boardCenterCrest.position.set(0, 4.87, -11.22);
  facadeGroup.add(boardCrown, boardSilverTrim, boardCenterCrest);

  const boardStudGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.036, 8));
  boardStudGeo.rotateX(Math.PI * 0.5);
  [[-3.58, 4.58], [3.58, 4.58], [-3.58, 1.74], [3.58, 1.74]].forEach(([bx, by]) => {
    const st = new THREE.Mesh(boardStudGeo, mats.brushedSilver);
    st.position.set(bx, by, -11.22);
    facadeGroup.add(st);
  });

  // 2f. 左右侧廊屏风石墙（x = ±15.65）雪瓷护墙线条与基座托条（同步新侧墙宽度，零穿插侧门框与顶檐！）
  const sideButtressTrims = [
    { x: -15.4, z: -3.54, d: 1.24 },
    { x: -15.4, z: 2.88, d: 0.94 },
    { x: 15.4, z: -2.02, d: 2.02 },
    { x: 15.4, z: 2.48, d: 1.38 },
  ];
  sideButtressTrims.forEach((sb) => {
    const sideDir = sb.x < 0 ? 1 : -1;
    const panel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.06, 2.2, sb.d - 0.24)),
      mats.marbleRelief
    );
    panel.position.set(sb.x + sideDir * 0.01, 1.45, sb.z);
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.18, 0.22, sb.d)),
      mats.marblePlinth
    );
    plinth.position.set(sb.x + sideDir * 0.04, 0.11, sb.z);
    const capTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.20, 0.08, sb.d)),
      mats.brushedSilver
    );
    capTrim.position.set(sb.x + sideDir * 0.04, 4.96, sb.z);
    facadeGroup.add(panel, plinth, capTrim);
  });

  // =========================================================================
  // 3. R6 阿斯拉冰系与总院 GPT 纹章挂旗（H.createHeraldicBannerMesh · banner_asra_ice + banner_asra_grand）
  //    后墙 4 幅已由 scenes/ice_class.js 原位生成，此处补充侧廊实墙与前景外跨高处仪仗旗（严格 1:2 / 2:3 零拉伸！）
  // =========================================================================
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'ice_class_near_frost_banners';
  group.add(tapestryGroup);

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  const bannerSpecs = [
    // 左右侧廊实墙挂旗（西侧收束至 w=0.76, h=1.52 并北移至 z=-3.68，彻底脱离左回廊石拱门零穿模！）
    { x: -15.26, y: 3.42, z: -3.68, rotY: Math.PI * 0.5,  key: 'banner_asra_ice',   w: 0.76, h: 1.52, hem: 'pointed',  pleats: 4, fold: 0.056, phase: 0.9, draft: 0.36 },
    { x:  15.26, y: 3.42, z: -2.02, rotY: -Math.PI * 0.5, key: 'banner_asra_grand', w: 1.24, h: 1.86, hem: 'straight', pleats: 4, fold: 0.064, phase: 2.1, draft: 0.36 },
    // 前景外双联石柱高处仪仗冰霜与总院旗（rotY = Math.PI 翻正托臂指向 +Z 拱背，z = frontArchZ - 0.38 牢锚入拱背 frontArchZ - 0.26 深 2cm）
    { x: -16.38, y: 6.38, z: frontArchZ - 0.38, rotY: Math.PI, key: 'banner_asra_grand', w: 0.96, h: 1.44, hem: 'straight', pleats: 3, fold: 0.056, phase: 1.1, draft: 0.55 },
    { x:  16.38, y: 6.38, z: frontArchZ - 0.38, rotY: Math.PI, key: 'banner_asra_ice',   w: 0.80, h: 1.60, hem: 'pointed',  pleats: 3, fold: 0.056, phase: 3.2, draft: 0.55 },
  ];

  bannerSpecs.forEach((bs) => {
    const b = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: bs.hem,
          pleats: bs.pleats,
          foldDepth: bs.fold,
          withRod: true,
          withFringe: true,
          withBrackets: true,
          goldColor: 0xcfe2f5,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#1a4999',
          accentColor: '#d8efff',
          emblem: 'crystal',
          pleats: bs.pleats,
          foldDepth: bs.fold,
          swallowtail: bs.hem === 'swallowtail',
          tieBack: false,
          fringe: true,
          withRod: true,
          anchor: 'center',
        });
    b.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) b.rotation.y = bs.rotY;
    tapestryGroup.add(b);
    registerFabric(b, bs.phase, bs.draft);
  });

  // =========================================================================
  // 4. R4 全员接触阴影扎根（H.createContactShadowDecal；已彻底移除室内地坪水洼镜面与平地楼梯压条！）
  // =========================================================================
  // ① 八座雪瓷研习台与八张南侧配套座椅（主桌软影 + 180° 修正后南侧椅位精准咬地影）
  SEAT_COORDS.forEach((seat) => {
    addContactShadow(seat.x, seat.z, 1.92, 1.18, 0.44, { shape: 'rect', y: 0.008 });
    addContactShadow(
      seat.x + seat.chairDx,
      seat.z + seat.chairDz,
      0.86,
      0.86,
      0.40,
      { shape: 'oval', y: 0.009, rotY: THREE.MathUtils.degToRad(seat.chairYawDeg) }
    );
  });

  // ② 霍尔老师哥特胡桃木×雪瓷讲台（与 scenes 同步北移至黑板前左侧讲学区 -4.60, -9.85）
  addContactShadow(-4.60, -9.85, 2.04, 1.56, 0.46, { shape: 'rect', y: 0.008 });
  addContactShadow(-4.60, -9.85, 1.44, 0.98, 0.30, { shape: 'rect', y: 0.01 });

  // ③ 寒冰棱镜仪 (1.92, -2.42，彻底脱离右前课桌椅与蓝地毯边界)、西翼共鸣门龛 (-11.2, -3.25)、右侧测温水晶柱 (10.6, -3.0)
  addContactShadow(1.92, -2.42, 1.38, 1.38, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(1.92, -2.42, 1.18, 1.18, 0.34, { shape: 'oval', y: 0.0095 });
  addContactShadow(-11.2, -3.25, 3.05, 1.05, 0.42, { shape: 'rect', y: 0.009, rotY: 0.26 });
  addContactShadow(10.6, -3.0, 1.72, 1.72, 0.44, { shape: 'oval', y: 0.009 });

  // ④ 6 根后墙壁柱与后墙根 / 窗下墙脚柔和连续影带
  PILASTER_XS.forEach((px) => {
    addContactShadow(px, -11.08, 1.44, 1.18, 0.44, { shape: 'rect', y: 0.008 });
  });
  for (let i = 0; i < 7; i++) {
    const segX = -19.5 + i * 6.5;
    addContactShadow(segX, -11.24, 6.8, 0.62, 0.3, { shape: 'rect', y: 0.007 });
  }

  // ⑤ 6 处墙角霜晶簇底座接触阴影（同步内收坐标，避让窗下冰霜地垫）
  [
    [-13.85, -10.05, 1.80],
    [13.85, -10.05, 1.85],
    [-14.65, 2.35, 1.24],
    [14.65, 2.25, 1.32],
    [-19.8, -9.8, 2.15],
    [19.8, -9.8, 2.15],
  ].forEach(([cx, cz, sz]) => {
    addContactShadow(cx, cz, sz, sz, 0.42, { shape: 'oval', y: 0.008 });
  });

  // ⑥ 左右两侧书架、4 处侧门与扶壁墙根、前景石柱与长毯两侧细微咬地影
  addContactShadow(-23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, 1.2, 0.92, 2.50, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, -1.52, 0.92, 2.50, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(15.25, 0.4, 0.92, 2.75, 0.36, { shape: 'rect', y: 0.008 });
  [-21.4, -16.38, -5.46, 5.46, 16.38, 21.4].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.76, 1.24, 0.44, { shape: 'rect', y: 0.008 });
  });

  // 中轴纵蓝长毯左右两侧柔和咬地影带（横向改齐平镶蓝金石线走道饰带，绝不再横穿中轴蓝毯叠压阴影）
  addContactShadow(-1.29, -4.575, 0.22, 12.3, 0.22, { shape: 'rect', y: 0.007 });
  addContactShadow(1.29, -4.575, 0.22, 12.3, 0.22, { shape: 'rect', y: 0.007 });

  // 4b. 哥特彩窗与中央玫瑰圆窗投地蓝紫光斑（H.createStainedGlassCaustics · cathedral_violet，elevation: 0.018）
  const stainedCaustics = [];
  if (typeof H.createStainedGlassCaustics === 'function') {
    const causticDefs = [
      { x: -11.8, z: -3.2, w: 9.2, l: 6.8, skewX: 0.24, opacity: 0.48, winCount: 2, hasRose: false },
      { x: 0.0,   z: -1.6, w: 8.6, l: 6.2, skewX: 0.16, opacity: 0.52, winCount: 2, hasRose: true },
      { x: 11.8,  z: -3.2, w: 9.2, l: 6.8, skewX: -0.24, opacity: 0.48, winCount: 2, hasRose: false },
    ];
    for (let i = 0; i < causticDefs.length; i++) {
      const cd = causticDefs[i];
      const pool = H.createStainedGlassCaustics(tracker, {
        palette: 'cathedral_violet',
        width: cd.w,
        length: cd.l,
        skewX: cd.skewX,
        opacity: cd.opacity,
        windowCount: cd.winCount,
        hasRoseCenter: cd.hasRose,
        elevation: 0.018,
      });
      pool.position.set(cd.x, 0, cd.z);
      group.add(pool);
      stainedCaustics.push(pool);
    }
  }

  // =========================================================================
  // 4c. 主角希尔维亚与 NPC 艾诺学姐双靴双层接地阴影系统（消除 2D 纸片飘浮感）
  //     ① 紧贴双靴底面的高浓度椭圆接触暗影（#0E1A3A, alpha 0.62–0.70, y = surfaceY + 0.004, depthWrite: false）
  //     ② 与课桌腿/棱镜基座阴影方向严格一致的柔和人物定向投射影（动态跟随 sunPos 与玩家行走位置）
  // =========================================================================
  function isOnBlueCarpet(x, z) {
    return Math.abs(x) <= 1.25 && z >= -10.7 && z <= 1.55;
  }

  function getFloorSurfaceY(x, z) {
    if (isOnBlueCarpet(x, z)) return 0.012; // 中轴深蓝长毯
    if (Math.abs(x) > 1.25 && Math.abs(x) <= 13.25 && z >= -0.575 && z <= 1.275) return 0.004; // 横向镶蓝金石线走道饰带
    return 0.0; // 雪瓷石砖地面
  }

  function makeBootContactAlphaTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 64);

    // 柔和椭圆核心接触暗影（中心高浓度 1.0，在双靴着地宽度内紧实包裹，外缘平滑羽化）
    g.save();
    g.translate(64, 32);
    g.scale(1.0, 0.52);
    const rg = g.createRadialGradient(0, 0, 4, 0, 0, 58);
    rg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    rg.addColorStop(0.38, 'rgba(255,255,255,0.88)');
    rg.addColorStop(0.66, 'rgba(255,255,255,0.38)');
    rg.addColorStop(0.88, 'rgba(255,255,255,0.08)');
    rg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(0, 0, 58, 0, Math.PI * 2);
    g.fill();

    // 左右双靴底印微微加深锚定感
    [-16, 16].forEach((bx) => {
      const bg = g.createRadialGradient(bx, 0, 1, bx, 0, 18);
      bg.addColorStop(0.0, 'rgba(255,255,255,0.45)');
      bg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g.fillStyle = bg;
      g.beginPath();
      g.arc(bx, 0, 18, 0, Math.PI * 2);
      g.fill();
    });
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeDirectionalFigureShadowTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 128);

    // 沿 +X 轴方向投射的柔和站立剪影投射影（x=36 为脚底锚点，x=232 为柔和拉长肩顶羽化尾端）
    const bodyGrad = g.createRadialGradient(108, 64, 12, 124, 64, 114);
    bodyGrad.addColorStop(0.0, 'rgba(255,255,255,0.86)');
    bodyGrad.addColorStop(0.42, 'rgba(255,255,255,0.56)');
    bodyGrad.addColorStop(0.75, 'rgba(255,255,255,0.18)');
    bodyGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.save();
    g.translate(128, 64);
    g.scale(1.0, 0.44);
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.arc(0, 0, 114, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // 脚踝根部加浓衔接点（让定向影自然从靴底长出，绝不断裂）
    const ankleGrad = g.createRadialGradient(54, 64, 4, 54, 64, 42);
    ankleGrad.addColorStop(0.0, 'rgba(255,255,255,0.55)');
    ankleGrad.addColorStop(0.6, 'rgba(255,255,255,0.22)');
    ankleGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = ankleGrad;
    g.beginPath();
    g.ellipse(54, 64, 42, 26, 0, 0, Math.PI * 2);
    g.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const bootContactTex = makeBootContactAlphaTex();
  const dirCastTex = makeDirectionalFigureShadowTex();
  const charContactGeo = tracker.geo(new THREE.PlaneGeometry(1.06, 0.48));
  charContactGeo.rotateX(-Math.PI * 0.5);
  const charHaloGeo = tracker.geo(new THREE.PlaneGeometry(1.42, 0.72));
  charHaloGeo.rotateX(-Math.PI * 0.5);
  const charCastGeo = tracker.geo(new THREE.PlaneGeometry(2.15, 0.86));
  charCastGeo.rotateX(-Math.PI * 0.5);

  const charShadowRigs = [];
  const charAoDawnCol = new THREE.Color(0x0e1a3a);
  const charAoDuskCol = new THREE.Color(0x1b1538);
  const charAoNightCol = new THREE.Color(0x081028);
  const charCastDawnCol = new THREE.Color(0x13254f);
  const charCastDuskCol = new THREE.Color(0x281c46);
  const charCastNightCol = new THREE.Color(0x0a1533);
  const tmpCharAoCol = new THREE.Color();
  const tmpCharCastCol = new THREE.Color();

  function createCharacterGroundShadowRig(name, { initX = 0, initZ = 0, height = 2.45, followPlayer = false } = {}) {
    const hScale = Math.max(0.75, Math.min(1.25, (height || 2.45) / 2.45));
    const rig = new THREE.Group();
    rig.name = name;

    // Layer 1a: 紧贴双靴底面的高浓度椭圆接触暗影（雪瓷地砖 alpha 0.68；希尔维亚深蓝地毯中心微增 +12% 至 ~0.80 稳钉地毯）
    const initOnCarpet = followPlayer && isOnBlueCarpet(initX, initZ);
    const contactMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0e1a3a,
      map: bootContactTex,
      transparent: true,
      opacity: initOnCarpet ? 0.80 : 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    const contactMesh = new THREE.Mesh(charContactGeo, contactMat);
    contactMesh.scale.set(hScale, 1, hScale);
    contactMesh.renderOrder = 5;

    // Layer 1b: 柔和脚周环境光遮蔽过渡圈（自然衔接接触影与地面）
    const haloMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0e1a3a,
      map: bootContactTex,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const haloMesh = new THREE.Mesh(charHaloGeo, haloMat);
    haloMesh.scale.set(hScale, 1, hScale);
    haloMesh.renderOrder = 4;

    // Layer 2: 方向与课桌腿/棱镜基座投影完全一致的柔和人物定向投射影
    const castMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x13254f,
      map: dirCastTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const castMesh = new THREE.Mesh(charCastGeo, castMat);
    castMesh.renderOrder = 4;

    rig.add(castMesh, haloMesh, contactMesh);
    group.add(rig);

    const entry = {
      rig,
      contactMesh,
      haloMesh,
      castMesh,
      contactMat,
      haloMat,
      castMat,
      hScale,
      followPlayer,
      fixedX: initX,
      fixedZ: initZ,
    };

    // 初始化首帧位置与默认晨光投射方向（sunPos = [-18, 20, 14] -> 投射至 +X, -Z）
    const surfY = getFloorSurfaceY(initX, initZ);
    rig.position.set(initX, 0, initZ);
    contactMesh.position.set(0, surfY + 0.004, 0);
    haloMesh.position.set(0, surfY + 0.0034, 0);
    const dLen = Math.hypot(18, 14);
    const dx = 18 / dLen;
    const dz = -14 / dLen;
    castMesh.position.set(dx * 0.72 * hScale, surfY + 0.003, dz * 0.72 * hScale);
    castMesh.rotation.y = Math.atan2(-dz, dx);
    castMesh.scale.set(hScale, 1, hScale);

    charShadowRigs.push(entry);
    return entry;
  }

  // 主角希尔维亚（随玩家移动实时紧跟双靴，出生点 [0, 0.9] 稳贴蓝地毯）
  createCharacterGroundShadowRig('ice_class_sylvia_ground_shadow', {
    initX: 0,
    initZ: 0.9,
    height: 2.45,
    followPlayer: true,
  });

  // NPC 艾诺学姐（自动同步 built.npcs 坐标 [-6.00, -9.70]，稳钉黑板前左侧讲学区雪瓷地砖）
  const sceneNpcs = (built && Array.isArray(built.npcs) && built.npcs.length > 0)
    ? built.npcs
    : [{ name: '艾诺', x: -6.00, z: -9.70, height: 2.42 }];
  for (let i = 0; i < sceneNpcs.length; i++) {
    const nd = sceneNpcs[i];
    createCharacterGroundShadowRig(`ice_class_npc_ground_shadow_${i}`, {
      initX: typeof nd.x === 'number' ? nd.x : -6.00,
      initZ: typeof nd.z === 'number' ? nd.z : -9.70,
      height: nd.height || 2.42,
      followPlayer: false,
    });
  }

  // =========================================================================
  // 5. 零 GC 帧更新：挂毯极轻呼吸、彩窗光斑、双角色接地影同步与前景冰棱柔光
  // =========================================================================
  const draftEnv = { windStrength: 0.18 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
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

    // 5b. 晶饰材质微辉呼吸 & 哥特彩窗蓝紫光斑呼吸
    const crysBase = 0.20 + night * 0.20 + dusk * 0.06;
    mats.crystalPrism.emissiveIntensity = crysBase + 0.04 * Math.sin(elapsed * 1.65);

    for (let i = 0; i < stainedCaustics.length; i++) {
      stainedCaustics[i].update(elapsed, e);
    }

    // 5c. 同步主角希尔维亚与 NPC 艾诺学姐双靴接触影 + 定向投射影（与主光阴影方向严格一致，零 GC）
    if (charShadowRigs.length > 0) {
      let sx = -18;
      let sy = 20;
      let sz = 14;
      const sp = e.sunPos;
      if (Array.isArray(sp) && sp.length >= 3) {
        sx = sp[0]; sy = sp[1]; sz = sp[2];
      } else if (sp && typeof sp.x === 'number') {
        sx = sp.x; sy = sp.y; sz = sp.z;
      } else if (night > 0.6) {
        sx = 11; sy = 21; sz = -15;
      } else if (dusk > 0.45) {
        sx = 22; sy = 8.5; sz = 11;
      }
      const horiz = Math.hypot(sx, sz);
      const dirX = horiz > 1e-3 ? -sx / horiz : 0.789;
      const dirZ = horiz > 1e-3 ? -sz / horiz : -0.614;
      const castYaw = Math.atan2(-dirZ, dirX);
      const elevStretch = THREE.MathUtils.clamp(horiz / Math.max(sy, 7.5), 0.72, 1.48);
      const lenFactor = (0.86 + (elevStretch - 0.72) * 0.42) * (1.0 - night * 0.16);

      tmpCharAoCol.copy(charAoDawnCol).lerp(charAoDuskCol, dusk * 0.75).lerp(charAoNightCol, night * 0.80);
      tmpCharCastCol.copy(charCastDawnCol).lerp(charCastDuskCol, dusk * 0.75).lerp(charCastNightCol, night * 0.80);
      const contactAlpha = THREE.MathUtils.clamp(0.68 - night * 0.05 - fog * 0.04, 0.62, 0.70);
      const castAlpha = THREE.MathUtils.clamp((0.42 - night * 0.12 - fog * 0.08), 0.22, 0.48);

      const pX = typeof e.playerX === 'number' ? e.playerX : 0;
      const pZ = typeof e.playerZ === 'number' ? e.playerZ : 0.9;

      for (let i = 0; i < charShadowRigs.length; i++) {
        const cr = charShadowRigs[i];
        const cx = cr.followPlayer ? pX : cr.fixedX;
        const cz = cr.followPlayer ? pZ : cr.fixedZ;
        const surfY = getFloorSurfaceY(cx, cz);
        const onBlueCarpet = cr.followPlayer && isOnBlueCarpet(cx, cz);
        const rigContactAlpha = onBlueCarpet
          ? THREE.MathUtils.clamp(contactAlpha + 0.12, 0.72, 0.82)
          : contactAlpha;

        cr.rig.position.set(cx, 0, cz);
        cr.contactMesh.position.set(dirX * 0.03, surfY + 0.004, dirZ * 0.03);
        cr.haloMesh.position.set(dirX * 0.05, surfY + 0.0034, dirZ * 0.05);
        cr.castMesh.position.set(
          dirX * 0.68 * lenFactor * cr.hScale,
          surfY + 0.003,
          dirZ * 0.68 * lenFactor * cr.hScale
        );
        cr.castMesh.rotation.y = castYaw;
        cr.castMesh.scale.set(lenFactor * cr.hScale, 1, cr.hScale);

        cr.contactMat.color.copy(tmpCharAoCol);
        cr.contactMat.opacity = rigContactAlpha;
        cr.haloMat.color.copy(tmpCharAoCol);
        cr.haloMat.opacity = rigContactAlpha * 0.44;
        cr.castMat.color.copy(tmpCharCastCol);
        cr.castMat.opacity = castAlpha;
      }
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
    stainedCaustics.length = 0;
    charShadowRigs.length = 0;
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
 * Squad S6 细致物品景与原著微交互层 — 阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. R5 英雄级精雕器物组（LatheGeometry + ExtrudeGeometry）：
 *    - 东前「凝霜玻璃棱镜仪与寒晶研习器皿台」（高脚凝霜玻璃烧杯/分馏瓶、实体铜叉托六棱折射仪、银质冰针卡尺、冰系讲义）
 *    - 西前「雪瓷暖茶与北极铃兰冰膜台」（雪瓷暖手热红茶与点心碟 + 3D 北极铃兰水晶瓶花艺与薄冰膜 + 暖羊皮纸霜晶批注）
 *    - 霍尔老师讲台「寒晶教鞭银托座」与全部 8 座研习台桌面器物精修（零叠压书垫与重复铭牌）
 *    - 4 幅描金冰原百合与星穹学院典藏画框（H.createOrnateFramePainting）
 * 2. R6 差异化墙角与非对称窗台陈设：高挑雪瓷落地柱座+冰晶莲灯、雪瓷落地花瓶配立体冷杉冬枝、星霜测纬仪架、窗台铃兰标本瓶与测温晶管架
 * 3. R7 冰白×浅青×淡金体积光尘与零 GC 动态呼吸（折射棱镜实体耳轴自转、冰膜微辉、茶气袅袅）
 * 4. R8 2 处原著感 [E] 微交互（带近距淡显 H.createFloorMarker，对称避开步道且距既有出口/交互 >= 2.5m）
 */

const GLASSWARE_NOTES = [
  '凝霜分馏瓶壁上挂着一层极细的冰雾，刻度停在零下两度。整个阿斯拉只有八张座位的冰系教室里，连玻璃器皿相碰的声音都轻得像落雪。',
  '银质冰针卡尺旁叠着几页工整的晶格草图，第八席的边角记着一行小字：「凝冰时莫急，先听空气安静下来。」——字迹端正，却带着几分北境人特有的克制。',
  '六棱寒晶折射台在指尖轻触后缓缓转过半圈，窗外雪峰的日光折成一缕淡青色光斑，正好落在雪瓷桌沿的银线上。',
];

const BELLFLOWER_NOTES = [
  '雪瓷花盆里的北极铃兰罩着一层极薄的冰膜，左下角略微薄了一分，却安稳地护住了整株花。盆沿下压着艾诺学姐留的一页霜晶批注，只简短写着：「三小时，够稳。」',
  '旁边的雪瓷红茶杯还留着温热茶气，茶碟边搁着两枚淡奶油饼干。霍尔老师一向不善言辞，却总记得在冷清的冰系教室里，给早到的学生留一壶暖手的热茶。',
  '翻到批注背面，有一行极淡的铅笔注记：「赫兰湖封冻前的声音与寻常冰面不同，莫只看结晶，要听纹路里的余韵。」——语气淡得像在报天气，字里行间却全是细心。',
];

const SEAT_SPECS = [
  { x: -7.2, z: -5.25, roman: 'I', kind: 'sylvia' },
  { x: -3.2, z: -5.25, roman: 'II', kind: 'beaker_books' },
  { x: 3.2, z: -5.25, roman: 'III', kind: 'lens_openbook' },
  { x: 7.2, z: -5.25, roman: 'IV', kind: 'caliper_books' },
  { x: -7.2, z: -8.05, roman: 'V', kind: 'tea_flask' },
  { x: -3.2, z: -8.05, roman: 'VI', kind: 'openbook_beaker' },
  { x: 3.2, z: -8.05, roman: 'VII', kind: 'books_caliper' },
  { x: 7.2, z: -8.05, roman: 'VIII', kind: 'eighth_seat' },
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
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 淡雅冰裂雪瓷大理石桌面纹理 + 配套粗糙度贴图（打破纯白塑料桌面感，呈现抛光釉面与冰裂细脉粗糙度层次）
  function makePorcelainMarbleTabletopTex() {
    if (typeof document === 'undefined' || !document.createElement) return { map: null, roughnessMap: null };
    const sz = 512;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    const rc = document.createElement('canvas');
    rc.width = sz;
    rc.height = sz;
    const rg = rc.getContext('2d');

    let rngState = 39017;
    const nextRand = () => {
      rngState = (rngState * 1664525 + 1013904223) >>> 0;
      return rngState / 4294967296;
    };

    // 温润雪瓷冷白底釉渐变
    const bg = g.createLinearGradient(0, 0, sz, sz);
    bg.addColorStop(0.0, '#eff6fd');
    bg.addColorStop(0.42, '#f8fbff');
    bg.addColorStop(0.75, '#e8f1fb');
    bg.addColorStop(1.0, '#e0ebf8');
    g.fillStyle = bg;
    g.fillRect(0, 0, sz, sz);

    // 粗糙度基础：高抛光瓷面（低粗糙值 ~48）
    rg.fillStyle = 'rgb(48,48,48)';
    rg.fillRect(0, 0, sz, sz);

    // 柔和云母淡青大理石晕斑
    for (let i = 0; i < 14; i++) {
      const cx = nextRand() * sz;
      const cy = nextRand() * sz;
      const rad = 55 + nextRand() * 110;
      const cg = g.createRadialGradient(cx, cy, 4, cx, cy, rad);
      const isCool = i % 3 !== 0;
      cg.addColorStop(0, isCool ? 'rgba(176, 206, 236, 0.24)' : 'rgba(222, 206, 172, 0.12)');
      cg.addColorStop(1, 'rgba(235, 244, 255, 0)');
      g.fillStyle = cg;
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();

      const rgg = rg.createRadialGradient(cx, cy, 4, cx, cy, rad);
      rgg.addColorStop(0, 'rgba(92,92,92,0.55)');
      rgg.addColorStop(1, 'rgba(48,48,48,0)');
      rg.fillStyle = rgg;
      rg.beginPath();
      rg.arc(cx, cy, rad, 0, Math.PI * 2);
      rg.fill();
    }

    // 舒展淡雅冰蓝×银灰大理石主脉络与分支冰裂釉纹
    for (let v = 0; v < 16; v++) {
      const x0 = nextRand() * sz;
      const y0 = nextRand() * sz;
      const ang = (nextRand() - 0.5) * 1.4 + (v % 2 === 0 ? 0.42 : -0.35);
      const len = 140 + nextRand() * 240;
      const x1 = x0 + Math.cos(ang) * len;
      const y1 = y0 + Math.sin(ang) * len;
      const mx1 = (x0 + x1) * 0.35 + (nextRand() - 0.5) * 90;
      const my1 = (y0 + y1) * 0.35 + (nextRand() - 0.5) * 90;
      const mx2 = (x0 + x1) * 0.7 + (nextRand() - 0.5) * 90;
      const my2 = (y0 + y1) * 0.7 + (nextRand() - 0.5) * 90;

      const isGoldVein = v % 5 === 0;
      g.strokeStyle = isGoldVein ? 'rgba(206, 182, 122, 0.28)' : 'rgba(116, 162, 214, 0.30)';
      g.lineWidth = isGoldVein ? 1.2 : (1.1 + nextRand() * 1.8);
      g.beginPath();
      g.moveTo(x0, y0);
      g.bezierCurveTo(mx1, my1, mx2, my2, x1, y1);
      g.stroke();

      // 粗糙度微哑光纹路（冰裂微凹感）
      rg.strokeStyle = 'rgba(148,148,148,0.72)';
      rg.lineWidth = 2.4;
      rg.beginPath();
      rg.moveTo(x0, y0);
      rg.bezierCurveTo(mx1, my1, mx2, my2, x1, y1);
      rg.stroke();

      // 细腻雪瓷冰裂分支细丝
      const bx = (mx1 + mx2) * 0.5;
      const by = (my1 + my2) * 0.5;
      g.strokeStyle = 'rgba(138, 186, 232, 0.22)';
      g.lineWidth = 0.85;
      g.beginPath();
      g.moveTo(bx, by);
      g.quadraticCurveTo(bx + (nextRand() - 0.5) * 55, by + (nextRand() - 0.5) * 55, bx + (nextRand() - 0.5) * 95, by + (nextRand() - 0.5) * 95);
      g.stroke();
    }

    // 细腻开片冰裂几何细网（典雅宋瓷冰裂纹神韵）
    g.strokeStyle = 'rgba(155, 198, 236, 0.16)';
    g.lineWidth = 0.75;
    rg.strokeStyle = 'rgba(128,128,128,0.45)';
    rg.lineWidth = 1.1;
    for (let k = 0; k < 28; k++) {
      const px = nextRand() * sz;
      const py = nextRand() * sz;
      const a0 = nextRand() * Math.PI * 2;
      const seg1 = 22 + nextRand() * 38;
      const seg2 = 18 + nextRand() * 34;
      const p1x = px + Math.cos(a0) * seg1;
      const p1y = py + Math.sin(a0) * seg1;
      const a1 = a0 + (nextRand() - 0.5) * 1.1;
      const p2x = p1x + Math.cos(a1) * seg2;
      const p2y = p1y + Math.sin(a1) * seg2;
      g.beginPath(); g.moveTo(px, py); g.lineTo(p1x, p1y); g.lineTo(p2x, p2y); g.stroke();
      rg.beginPath(); rg.moveTo(px, py); rg.lineTo(p1x, p1y); rg.lineTo(p2x, p2y); rg.stroke();
    }

    const mapTex = new THREE.CanvasTexture(c);
    mapTex.wrapS = THREE.RepeatWrapping;
    mapTex.wrapT = THREE.RepeatWrapping;
    mapTex.repeat.set(1.25, 1.25);
    if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = 8;
    mapTex.needsUpdate = true;

    const roughTex = new THREE.CanvasTexture(rc);
    roughTex.wrapS = THREE.RepeatWrapping;
    roughTex.wrapT = THREE.RepeatWrapping;
    roughTex.repeat.set(1.25, 1.25);
    roughTex.anisotropy = 8;
    roughTex.needsUpdate = true;

    return {
      map: tracker.tex(mapTex),
      roughnessMap: tracker.tex(roughTex),
    };
  }

  // 北极铃兰细长弧形银青叶脉纹理
  function makeSilverCyanLeafTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 256, 0, 0);
    bg.addColorStop(0.0, '#4d7f92');
    bg.addColorStop(0.45, '#7bb1c6');
    bg.addColorStop(0.82, '#b6dfee');
    bg.addColorStop(1.0, '#e6f6ff');
    g.fillStyle = bg;
    g.fillRect(0, 0, 128, 256);

    // 清晰银白中脉与对称弧形侧脉
    g.strokeStyle = 'rgba(236, 250, 255, 0.85)';
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(64, 252);
    g.lineTo(64, 8);
    g.stroke();

    g.strokeStyle = 'rgba(215, 242, 255, 0.52)';
    g.lineWidth = 1.6;
    for (let y = 232; y >= 32; y -= 22) {
      g.beginPath();
      g.moveTo(64, y);
      g.quadraticCurveTo(36, y - 10, 14, y - 24);
      g.moveTo(64, y);
      g.quadraticCurveTo(92, y - 10, 114, y - 24);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeAinoSlipTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 256, 192);
    bg.addColorStop(0.0, '#f7eed9');
    bg.addColorStop(0.55, '#f0e2c4');
    bg.addColorStop(1.0, '#e5d2ae');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 192);

    // 深墨褐手绘双细框与四角墨花装饰
    g.strokeStyle = '#5c4228';
    g.lineWidth = 3;
    g.strokeRect(10, 10, 236, 172);
    g.strokeStyle = 'rgba(92, 66, 40, 0.45)';
    g.lineWidth = 1.2;
    g.strokeRect(16, 16, 224, 160);

    // 提瓦特/枫丹风深棕细墨批注花体（零汉字/拉丁字）
    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 28, 34, 200, 132, {
        size: 13,
        lineHeight: 26,
        lines: 3,
        color: '#3b2a1a',
        titleColor: '#261a10',
        accentColor: '#1e4278',
        seed: 4309,
        withHeader: true,
        withDivider: true,
        withInitialCrest: false,
        withWaxSeal: true,
        sealColor: '#1e4278',
      });
    } else {
      g.strokeStyle = '#3b2a1a';
      g.lineWidth = 2;
      for (let y = 76; y <= 144; y += 22) {
        g.beginPath();
        g.moveTo(34, y);
        g.lineTo(208 - (y % 40), y);
        g.stroke();
      }
      g.fillStyle = '#1e4278';
      g.beginPath();
      g.arc(216, 152, 8, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 共享精工 PBR 材质库（全部纳入 tracker 托管，严禁使用无保护透射通道）
  // =========================================================================
  const darkWoodMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('dark').map);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);
  const marbleTableTexSet = makePorcelainMarbleTabletopTex();
  const silverLeafTex = makeSilverCyanLeafTex();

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
    deepSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e3252,
      roughness: 0.48,
      metalness: 0.16,
    })),
    snowPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
    })),
    porcelainTabletop: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf9fcff,
      map: marbleTableTexSet.map,
      bumpMap: marbleBump,
      bumpScale: 0.010,
      roughnessMap: marbleTableTexSet.roughnessMap || marbleRough,
      roughness: 0.30,
      metalness: 0.05,
      clearcoat: 0.84,
      clearcoatRoughness: 0.14,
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
      opacity: 0.52,
    })),
    crystalVaseGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff5ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.10,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide,
    })),
    vaseWater: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9bdcff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.12,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })),
    chilledLiquid: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.58,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.84,
    })),
    prismCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd6f4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.34,
      roughness: 0.04,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.88,
    })),
    lotusPetalCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xcbeeff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.24,
      roughness: 0.07,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    })),
    lotusCoreCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff4d6,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.56,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    })),
    iceDome: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd8f3ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.16,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    })),
    ainoSlip: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeAinoSlipTex(),
      color: 0xfbf2dd,
      emissive: new THREE.Color(0x9a7b4f),
      emissiveIntensity: 0.0,
      roughness: 0.86,
      metalness: 0.02,
    })),
    bellflowerPetal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc4ebff,
      emissive: new THREE.Color(0x5ec6f8),
      emissiveIntensity: 0.20,
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 0.86,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    })),
    bellflowerStamen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6db88,
      emissive: new THREE.Color(0xe8bc54),
      emissiveIntensity: 0.30,
      roughness: 0.34,
      metalness: 0.35,
    })),
    bellflowerStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c919e,
      roughness: 0.54,
      metalness: 0.06,
    })),
    frostLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      map: silverLeafTex,
      color: 0xe6f7ff,
      roughness: 0.42,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })),
    firTwigBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b382c,
      roughness: 0.78,
      metalness: 0.04,
    })),
    firNeedleDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2d5e6b,
      roughness: 0.62,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    firNeedleFrost: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9ac8db,
      roughness: 0.48,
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

    // 嵌入式抛光冰裂雪瓷大理石台面（带细腻青蓝云脉、冰裂纹理与抛光/微哑光粗糙度层次）
    const inlayMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonShape(hw - 0.055, depth - 0.055), 0.012, 0.004),
      mats.porcelainTabletop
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

    // 4 根车旋胡桃木桌腿 + 冰银箍环 + 银霜靴套 + 底层搁板（饱满协调比例）
    const legTopY = height - topThick - bevel - 0.018;
    const legScaleY = legTopY / 0.74;
    const sabotGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.058, 12));
    [
      [-hw + 0.34, -depth * 0.3],
      [hw - 0.34, -depth * 0.3],
      [-hw + 0.34, depth * 0.3],
      [hw - 0.34, depth * 0.3],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1.12, legScaleY, 1.12);
      leg.castShadow = true;
      const sabot = new THREE.Mesh(sabotGeo, mats.silver);
      sabot.position.set(lx, 0.029, lz);
      const c1 = new THREE.Mesh(collarGeo, mats.silver);
      c1.position.set(lx, 0.065 * legScaleY, lz);
      c1.scale.setScalar(1.12);
      const c2 = new THREE.Mesh(collarGeo, mats.silver);
      c2.position.set(lx, 0.64 * legScaleY, lz);
      c2.scale.setScalar(1.12);
      cg.add(leg, sabot, c1, c2);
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

    // 优雅弯曲冷凝玻璃导管（高分段 centripetal TubeGeometry，呈现圆滑澄澈玻璃曲管）
    const coilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.025, 0.285, 0),
      new THREE.Vector3(0.072, 0.316, 0.010),
      new THREE.Vector3(0.125, 0.314, 0.024),
      new THREE.Vector3(0.168, 0.266, 0.036),
      new THREE.Vector3(0.190, 0.172, 0.040),
    ], false, 'centripetal');
    const coilTube = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(coilCurve, 48, 0.0085, 14, false)),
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

  // 构建精雕「六棱冰花折射台」（ExtrudeGeometry 六角倒角底座 + 实体黄铜叉臂耳轴托架 + 多面寒晶棱镜，零悬浮环零白线框）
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
    rg.add(vernierRing);

    // 实体旋转黄铜中轴与双曲臂托叉（物理支撑 gimbalRing 左右耳轴，严丝合缝零悬浮环！）
    const gimbalFork = new THREE.Group();
    const spindle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.022, 0.042, 10)), mats.brass);
    spindle.position.y = 0.072;
    gimbalFork.add(spindle);

    [-1, 1].forEach((side) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.078, 0),
        new THREE.Vector3(side * 0.088, 0.088, 0),
        new THREE.Vector3(side * 0.136, 0.142, 0),
        new THREE.Vector3(side * 0.136, 0.21, 0),
      ]);
      const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.0072, 8, false)), mats.brass);
      const pinMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 8)), mats.silver);
      pinMesh.rotation.z = Math.PI * 0.5;
      pinMesh.position.set(side * 0.128, 0.21, 0);
      gimbalFork.add(armMesh, pinMesh);
    });

    const gimbalRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.122, 0.007, 8, 28)), mats.brass);
    gimbalRing.position.y = 0.21;
    // 上下银轴钉将六角棱镜物理固定在黄铜环内
    [-0.108, 0.108].forEach((py) => {
      const vPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.026, 6)), mats.silver);
      vPin.position.y = py;
      gimbalRing.add(vPin);
    });
    gimbalFork.add(gimbalRing);
    rg.add(gimbalFork);

    // 精雕六角多面体折射棱镜（剥离生硬白色线框 EdgesGeometry，呈现纯粹通透物理清漆切面）
    const floatingCrystal = new THREE.Group();
    floatingCrystal.position.y = 0.21;
    const cShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 0.13, 6));
    const cTipGeo = tracker.geo(new THREE.ConeGeometry(0.04, 0.052, 6));
    const cShaft = new THREE.Mesh(cShaftGeo, mats.prismCrystal);
    const cTop = new THREE.Mesh(cTipGeo, mats.prismCrystal);
    cTop.position.y = 0.091;
    const cBot = new THREE.Mesh(cTipGeo, mats.prismCrystal);
    cBot.rotation.x = Math.PI;
    cBot.position.y = -0.091;
    const cCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.043, 0.0038, 6, 12)), mats.silver);
    cCollar.rotation.x = Math.PI * 0.5;
    floatingCrystal.add(cShaft, cTop, cBot, cCollar);
    rg.add(floatingCrystal);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.21;
    halo.scale.set(0.36, 0.36, 1);
    rg.add(halo);

    rg.add(H.createContactShadowDecal(tracker, { w: 0.34, d: 0.34, opacity: 0.32, y: 0.003 }));

    if (scale !== 1.0) rg.scale.setScalar(scale);
    return { group: rg, floatingCrystal, gimbalFork, gimbalRing, haloMat };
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

  // =========================================================================
  // 精工 3D 植物与陈设几何构建器（彻底取代低模球团假盆栽，零透射通道）
  // =========================================================================
  function buildArchedLeafGeo(len = 0.24, maxW = 0.036, archOut = 0.085, droopTip = 0.035) {
    const segs = 7;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const w = Math.sin(Math.pow(t, 0.72) * Math.PI) * maxW * (1.0 - 0.14 * t);
      const y = len * t - droopTip * t * t * t;
      const z = archOut * Math.pow(t, 1.55);
      const crease = w * 0.18;
      // 左缘、中脉、右缘（形成微折立体叶面，绝非纸片平片）
      positions.push(-w, y, z + crease, 0, y, z, w, y, z + crease);
      uvs.push(0.0, t, 0.5, t, 1.0, t);
      if (i < segs) {
        const b = i * 3;
        const n = (i + 1) * 3;
        indices.push(b, b + 1, n, b + 1, n + 1, n, b + 1, b + 2, n + 1, b + 2, n + 2, n + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  function buildCuppedPetalGeo(len = 0.056, maxW = 0.022, cupOut = 0.018, tipFlare = 0.014) {
    const segs = 5;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const w = Math.sin(Math.pow(t, 0.65) * Math.PI) * maxW;
      // 钟形下垂曲线：顶部收拢为花萼，中段向外鼓出，花瓣尖端优雅微翻
      const y = -len * t;
      const rMid = cupOut * Math.sin(t * Math.PI * 0.85) + tipFlare * t * t;
      const edgeBack = w * 0.24;
      positions.push(-w, y, rMid - edgeBack, 0, y, rMid, w, y, rMid - edgeBack);
      uvs.push(0.0, t, 0.5, t, 1.0, t);
      if (i < segs) {
        const b = i * 3;
        const n = (i + 1) * 3;
        indices.push(b, n, b + 1, b + 1, n, n + 1, b + 1, n + 1, b + 2, b + 2, n + 1, n + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const bellLeafGeoLong = buildArchedLeafGeo(0.27, 0.032, 0.105, 0.045);
  const bellLeafGeoShort = buildArchedLeafGeo(0.19, 0.026, 0.075, 0.025);
  const bellPetalGeo = buildCuppedPetalGeo(0.054, 0.020, 0.019, 0.014);
  const lotusPetalOuterGeo = buildArchedLeafGeo(0.32, 0.095, 0.155, 0.045);
  const lotusPetalInnerGeo = buildArchedLeafGeo(0.25, 0.070, 0.078, 0.012);
  const firFrondGeo = buildArchedLeafGeo(0.19, 0.048, 0.055, 0.018);

  const bellCalyxGeo = tracker.geo(new THREE.ConeGeometry(0.013, 0.018, 5));
  const bellFilamentGeo = tracker.geo(new THREE.CylinderGeometry(0.0014, 0.0014, 0.038, 5));
  const bellAntherGeo = tracker.geo(new THREE.SphereGeometry(0.0042, 6, 6));
  const bellBudGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.011, 0.010),
    new THREE.Vector2(0.013, 0.022),
    new THREE.Vector2(0.006, 0.036),
    new THREE.Vector2(0.001, 0.042),
  ], 8));

  // 单朵 3D 半透明冰蓝五瓣钟形北极铃兰 + 淡金花蕊
  function createBellflowerBlossom(scale = 1.0) {
    const bg = new THREE.Group();
    const calyx = new THREE.Mesh(bellCalyxGeo, mats.bellflowerStem);
    calyx.position.y = 0.004;
    bg.add(calyx);

    // 5 瓣独立雕琢弧形钟瓣（72° 均布形成精致五瓣钟形花冠）
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(bellPetalGeo, mats.bellflowerPetal);
      petal.rotation.y = a;
      petal.position.set(Math.sin(a) * 0.004, 0.0, Math.cos(a) * 0.004);
      bg.add(petal);
    }

    // 4 根淡金花蕊丝 + 淡金花药点缀钟心
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2 + 0.35;
      const fil = new THREE.Mesh(bellFilamentGeo, mats.bellflowerStamen);
      fil.position.set(Math.cos(a) * 0.0055, -0.021, Math.sin(a) * 0.0055);
      fil.rotation.set(Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14);
      const anther = new THREE.Mesh(bellAntherGeo, mats.bellflowerStamen);
      anther.position.set(Math.cos(a) * 0.0075, -0.041, Math.sin(a) * 0.0075);
      bg.add(fil, anther);
    }

    if (scale !== 1.0) bg.scale.setScalar(scale);
    return bg;
  }

  // 水晶细颈花瓶 Lathe 轮廓（零透射通道，通透清漆玻璃质感）
  const crystalVaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.092, 0.018),
    new THREE.Vector2(0.056, 0.036),
    new THREE.Vector2(0.098, 0.095),
    new THREE.Vector2(0.112, 0.148),
    new THREE.Vector2(0.086, 0.195),
    new THREE.Vector2(0.046, 0.228),
    new THREE.Vector2(0.044, 0.268),
    new THREE.Vector2(0.064, 0.292),
    new THREE.Vector2(0.056, 0.295),
    new THREE.Vector2(0.038, 0.265),
  ], 24));
  const crystalWaterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.028),
    new THREE.Vector2(0.084, 0.088),
    new THREE.Vector2(0.098, 0.142),
    new THREE.Vector2(0.074, 0.182),
    new THREE.Vector2(0.002, 0.183),
  ], 18));

  // A. 前景左下椭圆桌英雄花艺：「3D 北极铃兰水晶瓶花艺」（细长弧形银青叶脉 + 多朵冰蓝五瓣钟形花冠 + 淡金花蕊 + 通透水晶花瓶）
  function createArcticBellflowerCrystalVase({ scale = 1.0, withFrostVeil = true } = {}) {
    const vg = new THREE.Group();
    vg.name = 'ice_class_arctic_bellflower_vase';

    // 1. 精雕香槟金底座环 + 通透水晶瓶体 + 瓶内清冽水柱 + 银金颈箍
    const baseFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.098, 0.014, 24)), mats.brass);
    baseFoot.position.y = 0.007;
    const vaseBody = new THREE.Mesh(crystalVaseGeo, mats.crystalVaseGlass);
    vaseBody.renderOrder = 3;
    const waterMesh = new THREE.Mesh(crystalWaterGeo, mats.vaseWater);
    waterMesh.renderOrder = 2;
    const neckCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.0055, 8, 22)), mats.brass);
    neckCollar.rotation.x = Math.PI * 0.5;
    neckCollar.position.y = 0.242;
    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.061, 0.0038, 8, 24)), mats.silver);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.292;
    vg.add(baseFoot, waterMesh, vaseBody, neckCollar, lipRing);

    // 2. 9 枚舒展细长弧形银青叶脉（自瓶口自然散射，彻底杜绝球团感）
    const floraGroup = new THREE.Group();
    floraGroup.position.set(0, 0.265, 0);
    const leafSpecs = [
      { a: 0.15, tilt: 0.34, long: true, sc: 1.08 },
      { a: 0.92, tilt: 0.44, long: false, sc: 0.96 },
      { a: 1.68, tilt: 0.30, long: true, sc: 1.02 },
      { a: 2.38, tilt: 0.48, long: false, sc: 0.92 },
      { a: 3.10, tilt: 0.36, long: true, sc: 1.05 },
      { a: 3.85, tilt: 0.42, long: false, sc: 0.98 },
      { a: 4.62, tilt: 0.28, long: true, sc: 1.00 },
      { a: 5.38, tilt: 0.46, long: false, sc: 0.94 },
      { a: 5.95, tilt: 0.22, long: true, sc: 0.88 },
    ];
    for (let i = 0; i < leafSpecs.length; i++) {
      const ls = leafSpecs[i];
      const leafPivot = new THREE.Group();
      leafPivot.rotation.y = ls.a;
      const leaf = new THREE.Mesh(ls.long ? bellLeafGeoLong : bellLeafGeoShort, mats.frostLeaf);
      leaf.rotation.x = ls.tilt;
      leaf.scale.setScalar(ls.sc);
      leafPivot.add(leaf);
      floraGroup.add(leafPivot);
    }

    // 3. 6 支自然舒展弧形花梗（底部探入水晶水瓶内，上部悬垂 8 朵五瓣钟形冰蓝北极铃兰 + 4 枚花苞）
    const stemSpecs = [
      { az: 0.35, reach: 0.16, peakY: 0.26, endY: 0.21, blossoms: [[0.58, 1.04], [0.88, 0.92]], bud: true },
      { az: 1.48, reach: 0.18, peakY: 0.29, endY: 0.23, blossoms: [[0.62, 1.08], [0.92, 0.86]], bud: false },
      { az: 2.55, reach: 0.15, peakY: 0.23, endY: 0.18, blossoms: [[0.78, 0.96]], bud: true },
      { az: 3.62, reach: 0.17, peakY: 0.27, endY: 0.21, blossoms: [[0.65, 1.02], [0.94, 0.88]], bud: false },
      { az: 4.78, reach: 0.14, peakY: 0.21, endY: 0.17, blossoms: [[0.82, 0.94]], bud: true },
      { az: 5.65, reach: 0.12, peakY: 0.31, endY: 0.27, blossoms: [[0.72, 0.98]], bud: true },
    ];
    for (let i = 0; i < stemSpecs.length; i++) {
      const ss = stemSpecs[i];
      const ca = Math.cos(ss.az);
      const sa = Math.sin(ss.az);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-ca * 0.015, -0.20, -sa * 0.015), // 浸于水晶瓶水中
        new THREE.Vector3(ca * 0.008, 0.02, sa * 0.008),
        new THREE.Vector3(ca * ss.reach * 0.45, ss.peakY * 0.82, sa * ss.reach * 0.45),
        new THREE.Vector3(ca * ss.reach * 0.84, ss.peakY, sa * ss.reach * 0.84),
        new THREE.Vector3(ca * ss.reach, ss.endY, sa * ss.reach),
      ]);
      const stemMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(curve, 18, 0.0042, 6, false)),
        mats.bellflowerStem
      );
      floraGroup.add(stemMesh);

      for (let b = 0; b < ss.blossoms.length; b++) {
        const [tPos, bScale] = ss.blossoms[b];
        const pt = curve.getPointAt(tPos);
        const blossom = createBellflowerBlossom(bScale);
        blossom.position.copy(pt);
        // 微微向外俯垂，展示五瓣钟口与淡金花蕊
        blossom.rotation.set(sa * 0.28, ss.az, -ca * 0.28);
        floraGroup.add(blossom);
      }

      if (ss.bud) {
        const tip = curve.getPointAt(1.0);
        const bud = new THREE.Mesh(bellBudGeo, mats.bellflowerPetal);
        bud.position.copy(tip);
        bud.rotation.set(Math.PI + sa * 0.32, ss.az, -ca * 0.32);
        floraGroup.add(bud);
      }
    }
    vg.add(floraGroup);

    // 4. 呼应原著「三小时极薄冰膜」的澄澈香槟金底环与极轻薄冰晶微光罩（低不透明度 0.14，完全不糊内部花艺）
    let domeMesh = null;
    if (withFrostVeil) {
      const veilBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.0055, 8, 32)), mats.brass);
      veilBaseRing.rotation.x = Math.PI * 0.5;
      veilBaseRing.position.y = 0.006;
      const veilGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.19, 0.01),
        new THREE.Vector2(0.20, 0.38),
        new THREE.Vector2(0.185, 0.49),
        new THREE.Vector2(0.125, 0.565),
        new THREE.Vector2(0.042, 0.602),
        new THREE.Vector2(0.002, 0.610),
      ], 24));
      domeMesh = new THREE.Mesh(veilGeo, mats.iceDome);
      domeMesh.renderOrder = 4;
      const veilFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.018, 0)), mats.prismCrystal);
      veilFinial.scale.set(0.85, 1.35, 0.85);
      veilFinial.position.y = 0.622;
      vg.add(veilBaseRing, domeMesh, veilFinial);
    }

    vg.add(H.createContactShadowDecal(tracker, { w: 0.44, d: 0.44, opacity: 0.38, y: 0.004 }));

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      floraGroup.rotation.z = Math.sin(elapsed * 1.15) * 0.012;
      floraGroup.rotation.x = Math.cos(elapsed * 0.92) * 0.009;
    });
    return { group: vg, domeMesh };
  }

  // B. 右后墙角差异化英雄陈设：「高挑雪瓷雕花落地柱座 + 冰晶莲灯」（严禁与前景桌复制粘贴！）
  function createSnowPorcelainPedestalLotusLamp() {
    const lg = new THREE.Group();
    lg.name = 'ice_class_corner_lotus_pedestal';

    // 1. 八角深靛蓝基阶 + 雪瓷阿提卡双层圆环柱脚 + 香槟金滚边
    const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.16, 8)), mats.deepSlate);
    plinth.position.y = 0.08;
    plinth.rotation.y = Math.PI / 8;
    plinth.castShadow = true;
    const baseMoldGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0.16),
      new THREE.Vector2(0.34, 0.16),
      new THREE.Vector2(0.35, 0.21),
      new THREE.Vector2(0.28, 0.27),
      new THREE.Vector2(0.23, 0.32),
    ], 24));
    const baseMold = new THREE.Mesh(baseMoldGeo, mats.snowPorcelain);
    const goldBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.345, 0.012, 8, 28)), mats.brass);
    goldBaseRing.rotation.x = Math.PI * 0.5;
    goldBaseRing.position.y = 0.172;
    const goldNeckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.010, 8, 24)), mats.brass);
    goldNeckRing.rotation.x = Math.PI * 0.5;
    goldNeckRing.position.y = 0.315;
    lg.add(plinth, baseMold, goldBaseRing, goldNeckRing);

    // 2. 高挑雪瓷雕花凹槽柱身（y = 0.32 .. 1.24）+ 8 道银金柱棱 + 雕花柱头
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.185, 0.215, 0.92, 20)), mats.snowPorcelain);
    shaft.position.y = 0.78;
    shaft.castShadow = true;
    lg.add(shaft);
    const fluteGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.88, 6));
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(fluteGeo, f % 2 === 0 ? mats.silver : mats.brass);
      rib.position.set(Math.cos(a) * 0.198, 0.78, Math.sin(a) * 0.198);
      lg.add(rib);
    }

    const capGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.185, 1.24),
      new THREE.Vector2(0.25, 1.30),
      new THREE.Vector2(0.32, 1.36),
      new THREE.Vector2(0.30, 1.40),
      new THREE.Vector2(0.22, 1.41),
    ], 24));
    const capMesh = new THREE.Mesh(capGeo, mats.snowPorcelain);
    const capGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.315, 0.012, 8, 28)), mats.brass);
    capGoldRing.rotation.x = Math.PI * 0.5;
    capGoldRing.position.y = 1.375;
    lg.add(capMesh, capGoldRing);

    // 3. 顶冠「双层 12 瓣冰晶莲灯」（外层 6 瓣舒展莲瓣 + 内层 6 瓣合抱冰瓣 + 暖金冰蓝晶心 + 旋转香槟金星环）
    const lotusGroup = new THREE.Group();
    lotusGroup.position.set(0, 1.42, 0);
    const chaliceBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.11, 0.075, 16)), mats.brass);
    chaliceBase.position.y = 0.038;
    lotusGroup.add(chaliceBase);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const outerPivot = new THREE.Group();
      outerPivot.rotation.y = a;
      const outerPetal = new THREE.Mesh(lotusPetalOuterGeo, mats.lotusPetalCrystal);
      outerPetal.position.set(0, 0.055, 0.08);
      outerPetal.rotation.x = 0.56;
      outerPivot.add(outerPetal);
      lotusGroup.add(outerPivot);

      const innerPivot = new THREE.Group();
      innerPivot.rotation.y = a + Math.PI / 6;
      const innerPetal = new THREE.Mesh(lotusPetalInnerGeo, mats.lotusPetalCrystal);
      innerPetal.position.set(0, 0.075, 0.048);
      innerPetal.rotation.x = 0.22;
      innerPivot.add(innerPetal);
      lotusGroup.add(innerPivot);
    }

    const coreCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), mats.lotusCoreCrystal);
    coreCrystal.scale.set(0.85, 1.55, 0.85);
    coreCrystal.position.y = 0.25;
    const meridianRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.0085, 8, 32)), mats.brass);
    meridianRing.position.y = 0.26;
    meridianRing.rotation.z = 0.35;
    const lotusHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lotusHalo = new THREE.Sprite(lotusHaloMat);
    lotusHalo.position.y = 0.26;
    lotusHalo.scale.set(0.86, 0.86, 1);
    lotusGroup.add(coreCrystal, meridianRing, lotusHalo);
    lg.add(lotusGroup);

    lg.add(H.createContactShadowDecal(tracker, { w: 1.12, d: 1.12, opacity: 0.44, y: 0.008 }));

    updaters.push((dt, elapsed, env) => {
      const nf = (env && env.nightFactor) || 0;
      coreCrystal.rotation.y = elapsed * 0.55;
      meridianRing.rotation.y = -elapsed * 0.42;
      lotusHaloMat.opacity = Math.min(0.36, 0.18 + nf * 0.10 + Math.sin(elapsed * 2.0) * 0.03);
    });
    return lg;
  }

  // C. 立式雪瓷花瓶配舒展立体冷杉冬枝（高挑青花雪瓷落地瓶 + 多叉立体冷杉枝 + 霜覆针叶扇簇，零球团菜花！）
  const floorAmphoraGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.20, 0.05),
    new THREE.Vector2(0.15, 0.14),
    new THREE.Vector2(0.25, 0.34),
    new THREE.Vector2(0.27, 0.48),
    new THREE.Vector2(0.21, 0.62),
    new THREE.Vector2(0.12, 0.72),
    new THREE.Vector2(0.16, 0.82),
    new THREE.Vector2(0.14, 0.83),
    new THREE.Vector2(0.10, 0.71),
  ], 24));
  const winterConeGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.055, 7));

  function createPorcelainVaseWinterFirBranches({ scale = 1.0, seed = 19 } = {}) {
    const fg = new THREE.Group();
    fg.name = `ice_class_fir_amphora_${seed}`;

    const baseStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 0.08, 12)), mats.walnutTrim);
    baseStand.position.y = 0.04;
    const amphora = new THREE.Mesh(floorAmphoraGeo, mats.porcelainPot);
    amphora.position.y = 0.08;
    amphora.castShadow = true;
    const amphoraCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.009, 8, 22)), mats.brass);
    amphoraCollar.rotation.x = Math.PI * 0.5;
    amphoraCollar.position.y = 0.80;
    const amphoraLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.152, 0.008, 8, 24)), mats.brass);
    amphoraLip.rotation.x = Math.PI * 0.5;
    amphoraLip.position.y = 0.90;
    fg.add(baseStand, amphora, amphoraCollar, amphoraLip);

    // 5 支错落舒展的 3D 木质冷杉冬枝 + 羽状霜覆针叶小扇
    const branchGroup = new THREE.Group();
    branchGroup.position.set(0, 0.84, 0);
    const branchSpecs = [
      { az: 0.2 + seed * 0.11, spread: 0.44, height: 0.96, bend: 0.14 },
      { az: 1.55 + seed * 0.11, spread: 0.36, height: 0.78, bend: -0.10 },
      { az: 2.85 + seed * 0.11, spread: 0.48, height: 0.86, bend: 0.12 },
      { az: 4.15 + seed * 0.11, spread: 0.34, height: 0.68, bend: -0.08 },
      { az: 5.35 + seed * 0.11, spread: 0.22, height: 1.04, bend: 0.06 },
    ];

    for (let i = 0; i < branchSpecs.length; i++) {
      const bs = branchSpecs[i];
      const ca = Math.cos(bs.az);
      const sa = Math.sin(bs.az);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.08, 0),
        new THREE.Vector3(ca * bs.spread * 0.25, bs.height * 0.35, sa * bs.spread * 0.25),
        new THREE.Vector3(ca * bs.spread * 0.68 - sa * bs.bend, bs.height * 0.72, sa * bs.spread * 0.68 + ca * bs.bend),
        new THREE.Vector3(ca * bs.spread, bs.height, sa * bs.spread),
      ]);
      const bough = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(curve, 16, 0.011, 6, false)),
        mats.firTwigBark
      );
      bough.castShadow = true;
      branchGroup.add(bough);

      // 沿枝干分层斜展冷杉霜针扇叶（绝非球块！）
      const nodeTs = [0.42, 0.62, 0.80, 0.95];
      for (let n = 0; n < nodeTs.length; n++) {
        const pt = curve.getPointAt(nodeTs[n]);
        const spraySc = 1.05 - n * 0.16;
        for (let f = 0; f < 3; f++) {
          const fa = bs.az + (f - 1) * 0.85 + n * 0.4;
          const frondPivot = new THREE.Group();
          frondPivot.position.copy(pt);
          frondPivot.rotation.y = fa;
          const frond = new THREE.Mesh(firFrondGeo, f === 1 ? mats.firNeedleFrost : mats.firNeedleDark);
          frond.rotation.x = 0.72 + (f === 1 ? -0.18 : 0.12);
          frond.scale.setScalar(spraySc);
          frondPivot.add(frond);
          branchGroup.add(frondPivot);
        }
        if (n === 1) {
          const cone = new THREE.Mesh(winterConeGeo, mats.walnut);
          cone.position.set(pt.x, pt.y - 0.025, pt.z);
          cone.rotation.z = 0.22;
          branchGroup.add(cone);
        }
      }
    }
    fg.add(branchGroup);
    fg.add(H.createContactShadowDecal(tracker, { w: 0.86, d: 0.86, opacity: 0.40, y: 0.008 }));

    if (scale !== 1.0) fg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      branchGroup.rotation.z = Math.sin(elapsed * 0.95 + seed) * 0.010;
    });
    return fg;
  }

  // D. 左侧墙隅差异化陈设：「胡桃木与霜银立式星霜测纬仪架」（呼应西翼棱镜共鸣门龛）
  function createFrostAstrolabeFloorStand() {
    const sg = new THREE.Group();
    sg.name = 'ice_class_corner_astrolabe_stand';
    const footDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.10, 8)), mats.deepSlate);
    footDisc.position.y = 0.05;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.068, 1.18, 12)), mats.walnut);
    pole.position.y = 0.68;
    pole.castShadow = true;
    const collarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.065, 0.012, 8, 20)), mats.brass);
    collarA.rotation.x = Math.PI * 0.5;
    collarA.position.y = 0.14;
    const collarB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.011, 8, 20)), mats.brass);
    collarB.rotation.x = Math.PI * 0.5;
    collarB.position.y = 1.24;

    const ringOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.014, 8, 32)), mats.brass);
    ringOuter.position.y = 1.56;
    const ringInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.011, 8, 28)), mats.silver);
    ringInner.position.y = 1.56;
    ringInner.rotation.y = Math.PI * 0.35;
    const plumb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), mats.prismCrystal);
    plumb.scale.set(0.75, 1.45, 0.75);
    plumb.position.y = 1.56;

    sg.add(footDisc, pole, collarA, collarB, ringOuter, ringInner, plumb);
    sg.add(H.createContactShadowDecal(tracker, { w: 0.88, d: 0.88, opacity: 0.40, y: 0.008 }));
    updaters.push((dt, elapsed) => {
      ringInner.rotation.y = elapsed * 0.48;
      plumb.rotation.y = -elapsed * 0.72;
    });
    return sg;
  }

  // E. 左侧内窗台专属：「北极铃兰玻璃标本瓶 + 霜蓝笔记册」（打破左右窗台镜像复制）
  function createWindowsillBellflowerSpecimenJar() {
    const jg = new THREE.Group();
    jg.name = 'ice_class_sill_bellflower_specimen';
    const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.125, 0.032, 16)), mats.walnutTrim);
    base.position.y = 0.016;
    const jar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.105, 0.34, 18)), mats.crystalVaseGlass);
    jar.position.y = 0.20;
    jar.renderOrder = 3;
    const lid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.112, 0.112, 0.035, 18)), mats.brass);
    lid.position.y = 0.385;
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), mats.silver);
    knob.position.y = 0.415;

    // 标本瓶内悬立单支精雕北极铃兰与两枚银青弧叶
    const innerStemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.035, 0),
      new THREE.Vector3(0.014, 0.15, 0.006),
      new THREE.Vector3(0.032, 0.27, 0.010),
      new THREE.Vector3(0.048, 0.25, 0.014),
    ]);
    const innerStem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerStemCurve, 14, 0.004, 6, false)), mats.bellflowerStem);
    const innerFlower = createBellflowerBlossom(1.15);
    innerFlower.position.set(0.045, 0.25, 0.014);
    innerFlower.rotation.z = -0.26;
    const leafA = new THREE.Mesh(bellLeafGeoShort, mats.frostLeaf);
    leafA.position.set(-0.006, 0.04, 0);
    leafA.rotation.set(0.18, 2.4, 0.14);
    leafA.scale.setScalar(0.85);
    const leafB = new THREE.Mesh(bellLeafGeoShort, mats.frostLeaf);
    leafB.position.set(0.008, 0.04, 0);
    leafB.rotation.set(0.22, -0.7, -0.10);
    leafB.scale.setScalar(0.76);

    jg.add(base, jar, lid, knob, innerStem, innerFlower, leafA, leafB);
    jg.add(H.createContactShadowDecal(tracker, { w: 0.32, d: 0.32, opacity: 0.34, y: 0.004 }));
    return jg;
  }

  // F. 右侧内窗台专属：「黄铜测温晶管架 + 寒晶标本研究组」（与左侧铃兰标本瓶形成非对称学院叙事）
  function createWindowsillThermalTubeRack() {
    const tg = new THREE.Group();
    tg.name = 'ice_class_sill_thermal_tube_rack';
    const baseBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.028, 0.14)), mats.walnutTrim);
    baseBar.position.y = 0.014;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.018, 0.10)), mats.brass);
    topBar.position.y = 0.22;
    [-0.18, 0.18].forEach((px) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.011, 0.23, 8)), mats.brass);
      post.position.set(px, 0.125, 0);
      tg.add(post);
    });
    const tubeSpecs = [
      { x: -0.10, liqH: 0.22, col: 0x7dd3fc },
      { x: 0.0,   liqH: 0.16, col: 0x38bdf8 },
      { x: 0.10,  liqH: 0.11, col: 0x2563eb },
    ];
    for (let i = 0; i < tubeSpecs.length; i++) {
      const ts = tubeSpecs[i];
      const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 12)), mats.crystalVaseGlass);
      tube.position.set(ts.x, 0.195, 0);
      tube.renderOrder = 3;
      const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.018, 12)), mats.silver);
      cap.position.set(ts.x, 0.37, 0);
      const liqMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: ts.col,
        emissive: ts.col,
        emissiveIntensity: 0.45,
        roughness: 0.16,
      }));
      const liq = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, ts.liqH, 10)), liqMat);
      liq.position.set(ts.x, 0.032 + ts.liqH * 0.5, 0);
      tg.add(tube, cap, liq);
    }
    tg.add(baseBar, topBar);
    tg.add(H.createContactShadowDecal(tracker, { w: 0.48, d: 0.24, opacity: 0.34, y: 0.004 }));
    return tg;
  }

  // =========================================================================
  // 1. R5 英雄级前景东/西双研习边台（严格左右对称 x = ±3.15, z = 3.00，桌面后沿 2.656 > walkBounds.maxZ = 2.6 彻底退出行走区！）
  // =========================================================================

  // 1A. 东前英雄器物台：「凝霜玻璃棱镜仪与寒晶研习器皿台」 at (3.15, 0, 3.00)，抬高至 0.86m 协调 1.65m 主角尺度
  const glasswareBench = createPorcelainStudyConsole({ width: 1.92, depth: 0.70, height: 0.86 });
  glasswareBench.group.name = 'ice_class_glassware_bench';
  glasswareBench.group.position.set(3.15, 0, 3.00);

  const heroGlassware = createFrostedGlasswareSet(1.05);
  heroGlassware.name = 'ice_class_bench_glassware';
  heroGlassware.position.set(-0.56, glasswareBench.surfaceY, 0.00);
  glasswareBench.group.add(heroGlassware);

  const heroRefractometer = createHexRefractometerStage(1.12);
  heroRefractometer.group.name = 'ice_class_bench_refractometer';
  heroRefractometer.group.position.set(-0.10, glasswareBench.surfaceY, 0.02);
  glasswareBench.group.add(heroRefractometer.group);

  const heroCaliper = createSilverIceCaliper(0.90);
  heroCaliper.name = 'ice_class_bench_caliper_tray';
  heroCaliper.position.set(0.23, glasswareBench.surfaceY, -0.01);
  heroCaliper.rotation.y = Math.PI * 0.5 - 0.08;
  glasswareBench.group.add(heroCaliper);

  const heroStudyBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.41,
    seed: 8,
    withShadow: true,
  });
  heroStudyBooks.name = 'ice_class_bench_study_books';
  heroStudyBooks.position.set(0.49, glasswareBench.surfaceY, -0.02);
  heroStudyBooks.rotation.y = -0.06;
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

  // 1B. 西前静谧茶叙与北极铃兰台：「雪瓷暖茶与北极铃兰冰膜台」 at (-3.15, 0, 3.00)，高 0.86m，茶具升至 0.98 真实尺度
  const bellflowerBench = createPorcelainStudyConsole({ width: 1.98, depth: 0.72, height: 0.86 });
  bellflowerBench.group.position.set(-3.15, 0, 3.00);

  // 左侧：暖手雪瓷红茶与点心碟（升至 0.98 真实写实茶具比例）
  const benchTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.98,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e6f6,
    accentBlue: 0x1658eb,
  });
  benchTeaSet.position.set(-0.42, bellflowerBench.surfaceY, 0.02);
  bellflowerBench.group.add(benchTeaSet);

  // 中右：精致 3D 立体北极铃兰水晶瓶花艺（适度右移至 x=0.38 留足与 0.98 茶具的优雅间距）
  const heroBellflower = createArcticBellflowerCrystalVase({ scale: 1.04, withFrostVeil: true });
  heroBellflower.group.position.set(0.38, bellflowerBench.surfaceY, -0.02);
  bellflowerBench.group.add(heroBellflower.group);

  // 花盆旁压着的艾诺学姐极简霜晶批注笺与小银镇纸
  const ainoSlipMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.24, 0.19)),
    mats.ainoSlip
  );
  ainoSlipMesh.rotation.set(-Math.PI * 0.5, 0, 0.22);
  ainoSlipMesh.position.set(0.76, bellflowerBench.surfaceY + 0.004, 0.1);
  const slipWeight = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.032, 0)),
    mats.prismCrystal
  );
  slipWeight.position.set(0.81, bellflowerBench.surfaceY + 0.028, 0.04);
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
  bellPulseSprite.position.set(0.38, bellflowerBench.surfaceY + 0.44, -0.02);
  bellPulseSprite.scale.set(1.25, 1.15, 1);
  bellflowerBench.group.add(bellPulseSprite);

  group.add(bellflowerBench.group);
  updaters.push((dt, elapsed) => {
    benchTeaSet.update(elapsed);
  });

  // =========================================================================
  // 2. 霍尔老师讲台（x = -4.60, z = -9.85）寒晶教鞭银托座（精确贴合黑板前左侧讲台斜面上沿）
  // =========================================================================
  const pointerStand = new THREE.Group();
  pointerStand.name = 'ice_class_lectern_pointer_stand';
  pointerStand.position.set(-4.60, 1.314, -10.15);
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
  // 3. 八座研习台桌面精修器物（topY = 0.906 严密同步 0.86m 新书桌高度，miniTeaSets 升至 0.85 写实尺度，全员零叠压！）
  // =========================================================================
  const miniTeaSets = [];
  const deskBookstacks = [];

  SEAT_SPECS.forEach((seat) => {
    const dg = new THREE.Group();
    dg.position.set(seat.x, 0, seat.z);
    const topY = 0.906;

    if (seat.kind === 'sylvia') {
      // 第一席（希尔维亚）：右前空角加设 0.85 写实比例雪瓷暖手红茶杯碟（严避摊开书本与霜花镇纸）
      const tea = H.createTeaServiceSet(tracker, {
        scale: 0.85,
        includeStand: false,
        cups: 1,
        laceDoily: true,
        withSteam: true,
        porcelainColor: 0xf7fbff,
        goldColor: 0xd8e6f6,
        accentBlue: 0x1658eb,
      });
      tea.position.set(0.56, topY, 0.18);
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
      bs.position.set(-0.54, topY, -0.14);
      dg.add(bs);
      deskBookstacks.push(bs);

      const bk = new THREE.Mesh(beakerGeo, mats.frostedGlass);
      bk.scale.setScalar(0.68);
      bk.position.set(0.54, topY, -0.14);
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
      bs.position.set(-0.54, topY, -0.14);
      dg.add(bs);
      deskBookstacks.push(bs);

      const fl = new THREE.Mesh(flaskGeo, mats.frostedGlass);
      fl.scale.setScalar(0.62);
      fl.position.set(0.54, topY, -0.14);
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
      bs.position.set(-0.54, topY, -0.14);
      dg.add(bs);
      deskBookstacks.push(bs);

      const cal = createSilverIceCaliper(0.76);
      cal.position.set(0.06, topY, 0.22);
      cal.rotation.y = -0.15;
      dg.add(cal);
    } else if (seat.kind === 'tea_flask') {
      const tea = H.createTeaServiceSet(tracker, {
        scale: 0.85,
        includeStand: false,
        cups: 1,
        laceDoily: true,
        withSteam: true,
        porcelainColor: 0xf7fbff,
        goldColor: 0xd8e6f6,
        accentBlue: 0x1658eb,
      });
      tea.position.set(0.54, topY, -0.22);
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
      bs.position.set(-0.54, topY, -0.16);
      dg.add(bs);
      deskBookstacks.push(bs);

      const bk = new THREE.Mesh(beakerGeo, mats.frostedGlass);
      bk.scale.setScalar(0.72);
      bk.position.set(0.52, topY, -0.14);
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
      bs.position.set(-0.54, topY, -0.16);
      dg.add(bs);
      deskBookstacks.push(bs);

      const cal = createSilverIceCaliper(0.72);
      cal.position.set(0.18, topY, 0.24);
      cal.rotation.y = 0.2;
      dg.add(cal);
    } else {
      // 第八席（x = 7.2, z = -8.05）：整套袖珍凝霜分馏器与冰系讲义（与 scenes 第八席 3 道具留足安全间距）
      const miniGlass = createFrostedGlasswareSet(0.68);
      miniGlass.position.set(0.52, topY, -0.16);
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
      bs.position.set(-0.54, topY, -0.16);
      dg.add(bs);
      deskBookstacks.push(bs);
    }

    group.add(dg);
  });

  // =========================================================================
  // 4. 4 幅描金冰原与星穹学院典藏画框（内侧双画收束至 x=±4.68, w=1.18，彻底避让 ±6.40 后墙壁柱零穿模！）
  // =========================================================================
  const paintingSpecs = [
    { x: -4.68, y: 3.36, z: -11.42, w: 1.18, h: 1.46, subject: 'lily',     seed: 1 }, // 冰晶月华雪百合×冰湖典藏画
    { x:  4.68, y: 3.36, z: -11.42, w: 1.18, h: 1.46, subject: 'starry',   seed: 1 }, // 星穹星象学院典藏图
    { x: -21.2, y: 3.36, z: -11.42, w: 1.46, h: 1.52, subject: 'tapestry', seed: 1 }, // 阿斯拉皇家蓝金百合星徽
    { x:  21.2, y: 3.36, z: -11.42, w: 1.46, h: 1.52, subject: 'seascape', seed: 1 }, // 月夜北境幽蓝灯塔星海
  ];
  const wallPaintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.10,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xdcc488,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    group.add(p);
    wallPaintings.push(p);
  }

  // =========================================================================
  // 5. R6 差异化墙角与非对称窗台英雄陈设（彻底根除所有灰白球团低模盆栽，绝无复制粘贴！）
  // =========================================================================
  // 右后墙角（10.8, 0, -10.35）：高挑雪瓷雕花落地柱座 + 双层 12 瓣冰晶莲灯
  const rightBackLotusStand = createSnowPorcelainPedestalLotusLamp();
  rightBackLotusStand.position.set(10.8, 0, -10.35);
  group.add(rightBackLotusStand);

  // 左后墙角（-10.8, 0, -10.35）与右中侧（14.35, 0, -2.45）：立式青花雪瓷花瓶配舒展立体冷杉冬枝（错落枝形）
  const leftBackFirVase = createPorcelainVaseWinterFirBranches({ scale: 1.02, seed: 19 });
  leftBackFirVase.position.set(-10.8, 0, -10.35);
  group.add(leftBackFirVase);

  const rightSideFirVase = createPorcelainVaseWinterFirBranches({ scale: 0.90, seed: 47 });
  rightSideFirVase.position.set(14.35, 0, -2.45);
  rightSideFirVase.rotation.y = -0.85;
  group.add(rightSideFirVase);

  // 左中侧（-14.35, 0, -3.55）：胡桃木与霜银立式星霜测纬仪架（呼应西翼棱镜共鸣门）
  const leftSideAstrolabe = createFrostAstrolabeFloorStand();
  leftSideAstrolabe.position.set(-14.35, 0, -3.55);
  leftSideAstrolabe.rotation.y = 0.42;
  group.add(leftSideAstrolabe);

  // 非对称内侧双窗台（前移至 z = -11.00 稳落内凸石窗台面，彻底脱离后窗琉璃窗框零穿模！）
  const leftSillSpecimen = createWindowsillBellflowerSpecimenJar();
  leftSillSpecimen.position.set(-9.5 + 0.42, 1.90, -11.00);
  group.add(leftSillSpecimen);

  const leftSillBooks = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: false,
    bookmark: true,
    leaning: 0,
    scale: 0.36,
    seed: 73,
    withShadow: true,
  });
  leftSillBooks.position.set(-9.5 - 0.54, 1.90, -11.00);
  leftSillBooks.rotation.y = 0.24;
  group.add(leftSillBooks);
  deskBookstacks.push(leftSillBooks);

  const rightSillThermoRack = createWindowsillThermalTubeRack();
  rightSillThermoRack.position.set(9.5 - 0.44, 1.90, -11.00);
  rightSillThermoRack.rotation.y = -0.14;
  group.add(rightSillThermoRack);

  const rightSillQuartzBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.032, 8)), mats.brass);
  rightSillQuartzBase.position.set(9.5 + 0.58, 1.916, -11.00);
  const rightSillQuartz = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.105, 0)), mats.prismCrystal);
  rightSillQuartz.scale.set(0.75, 1.48, 0.75);
  rightSillQuartz.position.set(9.5 + 0.58, 2.04, -11.00);
  rightSillQuartz.rotation.y = 0.45;
  group.add(rightSillQuartzBase, rightSillQuartz);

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

  // =========================================================================
  // 6. R7 前景双器物台悬浮冰花微尘（H.createSunbeamDustMotes，对称对齐 x = ±3.15）
  // =========================================================================
  const localMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  [
    { x: 3.15, y: 1.72, z: 2.74, seed: 311 },
    { x: -3.15, y: 1.72, z: 2.74, seed: 337 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(28 * moteDensity),
      width: 2.2,
      height: 2.0,
      depth: 1.5,
      colors: [0xf8fcff, 0xbae6fd, 0x7dd3fc, 0xfff3cb],
      size: 16,
      opacity: 0.44,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    localMotes.push(dm);
  });

  // =========================================================================
  // 7. R8 2 处对称原著感 [E] 微交互（带近距淡显 H.createFloorMarker，远离自动隐匿悬浮菱晶）
  //    校核：对称落于 (±3.15, 2.05)，严格在 walkBounds [-15..15, -2.4..2.6] 内，距十字步道与出生点均 >= 3.35m！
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
      x: 3.15,
      z: 2.05,
      radius: 1.55,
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
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: 3.15, y: 1.35, z: 2.88 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'arctic_bellflower_notes',
      label: '细读北极铃兰旁的霜晶批注',
      prompt: '按 [E] 端详北极铃兰冰膜与艾诺学姐批注',
      x: -3.15,
      z: 2.05,
      radius: 1.55,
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
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.0, x: -3.15, y: 1.35, z: 2.88 });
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
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z });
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
  // 8. 零 GC 实时帧更新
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

    // 寒晶折射台实体铜叉托架与六角棱镜联动自转（铜叉与圆环耳轴始终严丝合缝物理相连）
    const prismSpin = 0.52 + state.glasswarePulse * 3.2;
    state.prismAngle += prismSpin * safeDt;
    heroRefractometer.floatingCrystal.rotation.y = state.prismAngle;
    heroRefractometer.gimbalFork.rotation.y = -state.prismAngle * 0.42;
    heroRefractometer.gimbalRing.rotation.x = Math.sin(elapsed * 0.85) * 0.22;
    heroRefractometer.haloMat.opacity =
      Math.min(0.62, 0.16 + nightF * 0.14 + state.glasswarePulse * 0.36 + Math.sin(elapsed * 2.6) * 0.03);

    if (state.glasswarePulse > 0.001) {
      state.glasswarePulse = Math.max(0, state.glasswarePulse - safeDt * 0.45);
      const p = Math.sin(state.glasswarePulse * Math.PI);
      glasswarePulseMat.opacity = p * 0.42;
      const sc = 1.2 + (1.0 - state.glasswarePulse) * 0.42;
      glasswarePulseSprite.scale.set(sc, sc * 0.82, 1);
      mats.chilledLiquid.emissiveIntensity = Math.min(1.40, 0.62 + p * 0.72);
    } else if (glasswarePulseMat.opacity > 0) {
      glasswarePulseMat.opacity = 0;
      mats.chilledLiquid.emissiveIntensity = 0.62;
    }

    // 北极铃兰薄冰膜、五瓣花冠与暖羊皮纸批注笺微光脉动
    if (state.bellflowerPulse > 0.001) {
      state.bellflowerPulse = Math.max(0, state.bellflowerPulse - safeDt * 0.45);
      const p = Math.sin(state.bellflowerPulse * Math.PI);
      bellPulseMat.opacity = p * 0.38;
      mats.iceDome.emissiveIntensity = 0.16 + p * 0.62;
      mats.iceDome.opacity = 0.14 + p * 0.16;
      mats.bellflowerPetal.emissiveIntensity = 0.20 + p * 0.32;
      mats.ainoSlip.emissiveIntensity = p * 0.32;
    } else if (bellPulseMat.opacity > 0) {
      bellPulseMat.opacity = 0;
      mats.iceDome.emissiveIntensity = 0.16;
      mats.iceDome.opacity = 0.14;
      mats.bellflowerPetal.emissiveIntensity = 0.20;
      mats.ainoSlip.emissiveIntensity = 0.0;
    }

    for (let i = 0; i < wallPaintings.length; i++) {
      wallPaintings[i].update(elapsed + i * 0.5, indoorEnv);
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

    // 近距淡显 [E] 地面星环与悬浮菱晶（远离时完全隐匿悬浮菱晶，杜绝地坪干扰）
    const pX = typeof e.playerX === 'number' ? e.playerX : 0;
    const pZ = typeof e.playerZ === 'number' ? e.playerZ : 0.9;
    for (let i = 0; i < interactMarkers.length; i++) {
      const item = interactMarkers[i];
      item.mk.update(elapsed + i * 0.95);
      const dist = Math.hypot(pX - item.x, pZ - item.z);
      const prox = THREE.MathUtils.clamp(1.0 - (dist - 1.45) / 1.05, 0.0, 1.0);
      const ringMesh = item.mk.group && item.mk.group.children && item.mk.group.children[0];
      const gemMesh = item.mk.group && item.mk.group.children && item.mk.group.children[1];
      if (ringMesh && ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value *= (0.10 + 0.90 * prox);
      }
      if (gemMesh) {
        gemMesh.visible = prox > 0.04;
        if (gemMesh.material) gemMesh.material.opacity *= prox;
      }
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
