(function(global){
'use strict';
/**
 * library.js
 * 阿斯拉魔法大学 · 星穹藏书图书馆（三层通天书海）
 *
 * 场景特色：
 * - 宏阔 68m × 28m × 16.5m 挑高哥特星穹大厅，全封闭室内构图，零边界穿帮
 * - 三层环形通天橡木书墙、雕花回廊栈道、铸铁护栏、铜轨滑动木梯与垂悬阅读铜灯
 * - 巨型深蓝镀金星图穹盖、玫瑰彩窗与高窗、5 道宽阔丁达尔金色光柱及 120 粒暖金悬浮光尘
 * - 28 级真实 3D 铸铁螺旋楼梯（带连续盘旋扶手、镂空踏板与柱臂琥珀灯）直穿高空钟塔口
 * - 6 个精准对齐出口门廊 + 5 处高表现力微交互（含 2 项核心创意机制）
 * - 终章精修增补：左前绿罩台灯阅读长桌北移至静读区边缘、青绿交互光环挪至桌前宽阔星蓝主走道零压盖；
 *   默认出生点 X 右偏 +1.15 避开背后黄铜魔导目录仪白球头顶穿影；略降中央多重体积光束不透明度提升三层书海通透感
 */

const SCENE_META = {
  id: 'library',
  walkBounds: { minX: -22, maxX: 22, minZ: -2.8, maxZ: 3.0 },
  camera: { height: 5.5, dist: 15.8, fov: 38, lookY: 3.0, minX: -16.5, maxX: 16.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '浮空魔导检索书环（召唤6本发光古籍组成半空旋转光环并洒落金粉书页）',
    '靠墙双人据点桌·热茶与便签（读取诺艾儿便利贴，热茶泛起柔和金光与读书灵感环）',
  ],
};

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_library';

  // 动态更新容器与定时器清理集合
  const updaters = [];
  const floorMarkers = [];
  const pendingTimers = new Set();

  function scheduleSfx(fn, delayMs) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      try { fn(); } catch (_) {}
    }, delayMs);
    pendingTimers.add(id);
  }

  // =========================================================================
  // 辅助工具：安全克隆平铺纹理 & CanvasTexture 注册器
  // =========================================================================
  function cloneRepeatTex(baseTex, rx, ry, { srgb = null } = {}) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (srgb === true && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  function safePbr(kind, rx = 1, ry = 1) {
    try {
      const pack = worldTex?.pbrMaps?.(kind);
      const rawNormal = pack?.normalMap ?? worldTex?.normals?.[kind] ?? null;
      const rawBump = pack?.bumpMap ?? worldTex?.bumps?.[kind] ?? null;
      const rawRough = pack?.roughnessMap ?? worldTex?.roughness?.[kind] ?? null;
      const cloneOrUse = (tex) => {
        if (!tex) return null;
        return (rx !== 1 || ry !== 1) ? cloneRepeatTex(tex, rx, ry) : tex;
      };
      return {
        normalMap: cloneOrUse(rawNormal),
        bumpMap: cloneOrUse(rawBump),
        roughnessMap: cloneOrUse(rawRough),
      };
    } catch (_) {
      return { normalMap: null, bumpMap: null, roughnessMap: null };
    }
  }

  function registerCanvasTex(canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
    const tex = new THREE.CanvasTexture(canvas);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if ('SRGBColorSpace' in THREE) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 确定性伪随机数，确保所有星图、书脊、粒子布局优雅统一
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // =========================================================================
  // Pass 2 定制程序化高清 CanvasTexture 套件
  // =========================================================================

  // 1. 星穹天顶镀金星图纹理 (1024×1024)
  function createCelestialDomeTexture() {
    const sz = 1024;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    const cx = sz * 0.5;
    const cy = sz * 0.5;
    const rng = makeRng(202608);

    const bg = g.createRadialGradient(cx, cy, 24, cx, cy, sz * 0.5);
    bg.addColorStop(0, '#172d66');
    bg.addColorStop(0.45, '#0f1c42');
    bg.addColorStop(0.82, '#091029');
    bg.addColorStop(1, '#060a1b');
    g.fillStyle = bg;
    g.fillRect(0, 0, sz, sz);

    // 淡蓝星云雾带
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const dist = 120 + rng() * 240;
      const nx = cx + Math.cos(ang) * dist;
      const ny = cy + Math.sin(ang) * dist;
      const ng = g.createRadialGradient(nx, ny, 8, nx, ny, 140 + rng() * 90);
      ng.addColorStop(0, i % 2 === 0 ? 'rgba(96,165,250,0.16)' : 'rgba(250,204,115,0.11)');
      ng.addColorStop(1, 'rgba(15,23,42,0)');
      g.fillStyle = ng;
      g.beginPath();
      g.arc(nx, ny, 220, 0, Math.PI * 2);
      g.fill();
    }

    // 镀金经纬星轨圈
    const rings = [476, 444, 360, 265, 168, 72];
    rings.forEach((r, idx) => {
      g.strokeStyle = idx < 2 ? 'rgba(244,206,120,0.72)' : 'rgba(235,196,108,0.42)';
      g.lineWidth = idx === 0 ? 6 : idx === 1 ? 3 : 2;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    });

    // 十二宫放射星线与外圈刻度
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      g.strokeStyle = i % 2 === 0 ? 'rgba(245,208,122,0.52)' : 'rgba(186,214,255,0.22)';
      g.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 72, cy + Math.sin(a) * 72);
      g.lineTo(cx + Math.cos(a) * 476, cy + Math.sin(a) * 476);
      g.stroke();
    }

    // 十二星宫纯几何鎏金星徽标（零罗马文字）
    g.fillStyle = '#f8dfa0';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
      const isMajor = i % 3 === 0;
      const rOut = isMajor ? 15 : 10;
      const rIn = rOut * 0.42;
      const pts = isMajor ? 8 : 4;
      g.save();
      g.translate(cx + Math.cos(a) * 460, cy + Math.sin(a) * 460);
      g.rotate(a + Math.PI * 0.5);
      g.beginPath();
      for (let p = 0; p < pts * 2; p++) {
        const rr = p % 2 === 0 ? rOut : rIn;
        const pa = (p / (pts * 2)) * Math.PI * 2 - Math.PI * 0.5;
        if (p === 0) g.moveTo(Math.cos(pa) * rr, Math.sin(pa) * rr);
        else g.lineTo(Math.cos(pa) * rr, Math.sin(pa) * rr);
      }
      g.closePath();
      g.fill();
      g.restore();
    }

    // 绘制多组星座连线（极北冰龙座、风神翼座、阿斯拉星冠座）
    const constellations = [
      [[0.26, 0.30], [0.32, 0.24], [0.40, 0.26], [0.45, 0.34], [0.38, 0.39]],
      [[0.64, 0.25], [0.72, 0.30], [0.76, 0.39], [0.68, 0.43], [0.61, 0.34]],
      [[0.24, 0.66], [0.33, 0.72], [0.42, 0.69], [0.47, 0.76], [0.36, 0.80]],
      [[0.62, 0.65], [0.70, 0.62], [0.78, 0.68], [0.72, 0.76], [0.63, 0.74]],
    ];
    g.strokeStyle = 'rgba(254,240,168,0.65)';
    g.lineWidth = 2;
    constellations.forEach((pts) => {
      g.beginPath();
      pts.forEach(([px, py], idx) => {
        if (idx === 0) g.moveTo(px * sz, py * sz);
        else g.lineTo(px * sz, py * sz);
      });
      g.stroke();
      pts.forEach(([px, py]) => {
        const sx = px * sz;
        const sy = py * sz;
        const sg = g.createRadialGradient(sx, sy, 1, sx, sy, 14);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.4, '#fde68a');
        sg.addColorStop(1, 'rgba(253,230,138,0)');
        g.fillStyle = sg;
        g.beginPath();
        g.arc(sx, sy, 14, 0, Math.PI * 2);
        g.fill();
      });
    });

    // 漫天细碎繁星
    for (let i = 0; i < 420; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * 455;
      const sx = cx + Math.cos(a) * r;
      const sy = cy + Math.sin(a) * r;
      const rad = 0.8 + rng() * 2.6;
      g.fillStyle = rng() > 0.35 ? 'rgba(255,250,224,0.88)' : 'rgba(186,230,253,0.85)';
      g.beginPath();
      g.arc(sx, sy, rad, 0, Math.PI * 2);
      g.fill();
    }

    // 中央八芒阿斯拉北极星
    const sunG = g.createRadialGradient(cx, cy, 4, cx, cy, 74);
    sunG.addColorStop(0, '#fffdf4');
    sunG.addColorStop(0.38, '#fde08a');
    sunG.addColorStop(0.75, 'rgba(96,165,250,0.45)');
    sunG.addColorStop(1, 'rgba(30,58,138,0)');
    g.fillStyle = sunG;
    g.beginPath();
    g.arc(cx, cy, 74, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#fffbeb';
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? 58 : 18;
      if (i === 0) g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();

    return registerCanvasTex(c);
  }

  // 2. 魔导检索星轨法阵纹理 (512×512)
  function createCatalogSigilTexture() {
    const sz = 512;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    const cx = 256;
    const cy = 256;
    g.clearRect(0, 0, sz, sz);

    const glow = g.createRadialGradient(cx, cy, 20, cx, cy, 240);
    glow.addColorStop(0, 'rgba(255,244,200,0.28)');
    glow.addColorStop(0.6, 'rgba(245,200,105,0.16)');
    glow.addColorStop(1, 'rgba(245,200,105,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(cx, cy, 240, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = '#fde68a';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy, 232, 0, Math.PI * 2);
    g.stroke();

    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(cx, cy, 204, 0, Math.PI * 2);
    g.arc(cx, cy, 138, 0, Math.PI * 2);
    g.stroke();

    // 六芒星检索几何骨架
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + k * (Math.PI / 3);
        const x = cx + Math.cos(a) * 204;
        const y = cy + Math.sin(a) * 204;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
      g.strokeStyle = 'rgba(254,243,199,0.78)';
      g.lineWidth = 3;
      g.stroke();
    }

    // 外圈 36 个刻度与星点
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 204 : 216;
      g.strokeStyle = 'rgba(255,236,168,0.85)';
      g.lineWidth = i % 3 === 0 ? 3 : 1.6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * 232, cy + Math.sin(a) * 232);
      g.stroke();
    }

    return registerCanvasTex(c);
  }

  // 3. 诺艾儿鹅黄便利贴纹理 (256×256)
  function createStickyNoteTexture() {
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, sz, sz);
    bg.addColorStop(0, '#fef08a');
    bg.addColorStop(0.75, '#fde047');
    bg.addColorStop(1, '#facc15');
    g.fillStyle = bg;
    g.fillRect(0, 0, sz, sz);

    // 顶部微深胶痕与提瓦特/枫丹风暖棕手写便利贴花体（零汉字/拉丁字）
    g.fillStyle = 'rgba(202,138,4,0.18)';
    g.fillRect(0, 0, sz, 28);
    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 24, 42, sz - 48, 152, {
        size: 14,
        lineHeight: 28,
        lines: 4,
        color: 'rgba(120, 62, 14, 0.80)',
        titleColor: '#92400e',
        accentColor: '#d97706',
        seed: 5101,
        withHeader: true,
        withDivider: false,
        withInitialCrest: false,
        withWaxSeal: false,
      });
    } else {
      g.strokeStyle = 'rgba(133,77,14,0.58)';
      g.lineWidth = 4;
      for (let row = 0; row < 5; row++) {
        const y = 58 + row * 32;
        g.beginPath();
        g.moveTo(26, y);
        g.bezierCurveTo(92, y - 5, 154, y + 6, row === 4 ? 168 : 226, y - 2);
        g.stroke();
      }
    }
    // 右下角纯几何手绘五角小星星涂鸦
    g.fillStyle = '#d97706';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? 15 : 6.2;
      const aa = (i / 10) * Math.PI * 2 - Math.PI * 0.5;
      if (i === 0) g.moveTo(202 + Math.cos(aa) * rr, 212 + Math.sin(aa) * rr);
      else g.lineTo(202 + Math.cos(aa) * rr, 212 + Math.sin(aa) * rr);
    }
    g.closePath();
    g.fill();

    // 卷角高光
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath();
    g.moveTo(sz, sz - 42);
    g.lineTo(sz - 42, sz);
    g.lineTo(sz, sz);
    g.closePath();
    g.fill();

    return registerCanvasTex(c);
  }

  // 4. 《远古风神与古龙考》古籍内页纹理 (512×256，提瓦特/枫丹风异世界花体密写典籍)
  function createGrimoirePageTexture() {
    const w = 512;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0, '#ecd8b0');
    bg.addColorStop(0.47, '#f8edd0');
    bg.addColorStop(0.5, '#bfa374');
    bg.addColorStop(0.53, '#f8edd0');
    bg.addColorStop(1, '#e7d0a4');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 两侧鎏金边框
    g.strokeStyle = '#b4822e';
    g.lineWidth = 3;
    g.strokeRect(14, 14, 226, h - 28);
    g.strokeRect(272, 14, 226, h - 28);

    // 左页：风神翼与古龙星纹插画 + 下方花体图铭
    g.strokeStyle = '#3b2c68';
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(126, 108, 54, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#92400e';
    g.beginPath();
    g.moveTo(76, 122);
    g.quadraticCurveTo(126, 46, 176, 122);
    g.quadraticCurveTo(126, 102, 76, 122);
    g.stroke();
    if (H && typeof H.drawFantasyScript === 'function') {
      H.drawFantasyScript(g, 126, 198, 184, {
        size: 12, color: '#3b2c68', accentColor: '#b4822e', align: 'center', seed: 5201, density: 0.78, withFlourish: true,
      });
    }

    // 右页：提瓦特/枫丹风仿古密写花体文献段落与鎏金首字星徽（零字母）
    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 286, 26, 196, 204, {
        size: 11,
        lineHeight: 19,
        lines: 8,
        color: 'rgba(54, 36, 22, 0.86)',
        titleColor: '#7f1d1d',
        accentColor: '#b4822e',
        seed: 5202,
        withHeader: true,
        withDivider: true,
        withInitialCrest: true,
        crestBg: '#7f1d1d',
        withWaxSeal: false,
      });
    } else {
      g.fillStyle = 'rgba(54,36,22,0.72)';
      for (let i = 0; i < 10; i++) {
        g.fillRect(288, 34 + i * 18, 190 - (i % 3) * 16, 4);
      }
    }

    return registerCanvasTex(c);
  }

  // 6. 纪念林半玻璃花木小门幽光枝影纹理
  function createMemorialGlassTexture() {
    const w = 256;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0f2d3a');
    bg.addColorStop(0.5, '#134e4a');
    bg.addColorStop(1, '#064e3b');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 月雾与林间幽青透光
    const moonG = g.createRadialGradient(132, 130, 8, 132, 130, 118);
    moonG.addColorStop(0, 'rgba(209,250,229,0.9)');
    moonG.addColorStop(0.45, 'rgba(52,211,153,0.4)');
    moonG.addColorStop(1, 'rgba(15,45,58,0)');
    g.fillStyle = moonG;
    g.fillRect(0, 0, w, h);

    // 树枝剪影
    g.strokeStyle = '#06201f';
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(18, h);
    g.quadraticCurveTo(54, 300, 92, 160);
    g.moveTo(238, h);
    g.quadraticCurveTo(205, 290, 166, 190);
    g.moveTo(64, 240);
    g.lineTo(138, 175);
    g.stroke();

    // 萤火光点
    const rng = makeRng(7711);
    for (let i = 0; i < 24; i++) {
      const fx = 28 + rng() * (w - 56);
      const fy = 60 + rng() * (h - 110);
      const fg = g.createRadialGradient(fx, fy, 1, fx, fy, 12);
      fg.addColorStop(0, 'rgba(236,253,245,0.95)');
      fg.addColorStop(1, 'rgba(52,211,153,0)');
      g.fillStyle = fg;
      g.beginPath();
      g.arc(fx, fy, 12, 0, Math.PI * 2);
      g.fill();
    }

    // 铁艺窗棂
    g.strokeStyle = '#1f2937';
    g.lineWidth = 10;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(w * 0.5, 0);
    g.lineTo(w * 0.5, h);
    g.moveTo(0, h * 0.36);
    g.lineTo(w, h * 0.36);
    g.moveTo(0, h * 0.68);
    g.lineTo(w, h * 0.68);
    g.stroke();

    return registerCanvasTex(c);
  }

  // 7. 温润哑光柱础石材微噪点 + 底部接地 AO 纹理 (512×512，消除塑料惨白高光)
  function createWarmPlinthStoneTexture() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 512;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;
    const rng = makeRng(20261206);

    // 纵向由上至下柔和过渡：上沿衔接暖石柱身，下沿自然加深接地脏旧 AO
    const baseGrad = g.createLinearGradient(0, 0, 0, sz);
    baseGrad.addColorStop(0.0, '#bfb3a0');
    baseGrad.addColorStop(0.55, '#b6a893');
    baseGrad.addColorStop(0.84, '#9c8e7a');
    baseGrad.addColorStop(1.0, '#726554');
    g.fillStyle = baseGrad;
    g.fillRect(0, 0, sz, sz);

    // 细腻暖大理石天然纹理脉络
    for (let v = 0; v < 22; v++) {
      g.strokeStyle = v % 3 === 0 ? 'rgba(92, 78, 62, 0.14)' : 'rgba(222, 210, 190, 0.14)';
      g.lineWidth = 1.2 + rng() * 2.8;
      g.beginPath();
      let vx = rng() * sz;
      let vy = rng() * sz;
      g.moveTo(vx, vy);
      for (let s = 0; s < 7; s++) {
        vx += (rng() - 0.35) * 90;
        vy += (rng() - 0.5) * 56;
        g.lineTo(vx, vy);
      }
      g.stroke();
    }

    // 微颗粒天然石材肌理噪点
    for (let i = 0; i < 3200; i++) {
      const nx = rng() * sz;
      const ny = rng() * sz;
      const nr = 0.7 + rng() * 2.1;
      const dark = rng() > 0.45;
      g.fillStyle = dark
        ? `rgba(74, 62, 48, ${0.06 + rng() * 0.10})`
        : `rgba(232, 222, 204, ${0.05 + rng() * 0.08})`;
      g.fillRect(nx, ny, nr, nr);
    }

    const tex = registerCanvasTex(c, { repeat: true, rx: 2, ry: 1 });
    tex.anisotropy = 8;
    return tex;
  }

  // 8. 希尔维亚双靴底缘精准双椭圆 Contact AO 纹理 (256×128，实测对齐 sylvia_silver 左靴 -0.26m 与右靴 +0.28m)
  function createBootContactAoTexture() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, w, h);

    // 柔和步幅中心环境连桥（极轻过渡，避免生硬断点，主体仍是清晰双靴双椭圆）
    g.save();
    g.translate(128, 66);
    g.scale(1.0, 0.44);
    const bridge = g.createRadialGradient(0, 0, 10, 0, 0, 96);
    bridge.addColorStop(0.0, 'rgba(255,255,255,0.34)');
    bridge.addColorStop(0.58, 'rgba(255,255,255,0.16)');
    bridge.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = bridge;
    g.beginPath();
    g.arc(0, 0, 96, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // 左右双靴贴底核心深色双椭圆（对应 1.16m × 0.44m 平面：左靴 cx=-0.26m -> 70.6px，右靴 cx=+0.28m -> 189.8px）
    [
      { bx: 71, by: 64, rx: 52, ry: 30 },
      { bx: 190, by: 64, rx: 52, ry: 30 },
    ].forEach(({ bx, by, rx, ry }) => {
      g.save();
      g.translate(bx, by);
      g.scale(1.0, ry / rx);
      const bootG = g.createRadialGradient(0, 0, 4, 0, 0, rx);
      bootG.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      bootG.addColorStop(0.48, 'rgba(255,255,255,0.94)');
      bootG.addColorStop(0.76, 'rgba(255,255,255,0.46)');
      bootG.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g.fillStyle = bootG;
      g.beginPath();
      g.arc(0, 0, rx, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 9. 外圈柔和环境落地软影纹理 (128×128)
  function createPlayerCastShadowTexture() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, sz, sz);

    const grad = g.createRadialGradient(60, 64, 8, 64, 64, 60);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.84)');
    grad.addColorStop(0.42, 'rgba(255,255,255,0.52)');
    grad.addColorStop(0.76, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, sz, sz);

    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const celestialTex = createCelestialDomeTexture();
  const sigilTex = createCatalogSigilTexture();
  const stickyNoteTex = createStickyNoteTexture();
  const grimoireTex = createGrimoirePageTexture();
  const memorialGlassTex = createMemorialGlassTexture();
  const plinthStoneTex = createWarmPlinthStoneTexture();
  const bootContactAoTex = createBootContactAoTexture();
  const playerCastShadowTex = createPlayerCastShadowTexture();

  // =========================================================================
  // 共享核心材质（全壁挂安全 PBR：清漆胡桃木、雕花橡木、古铜、锻铁、哥特石材）
  // =========================================================================
  const darkWoodTex = cloneRepeatTex(worldTex?.woodPlanks?.('dark')?.map, 14, 7);
  const warmWoodTex = cloneRepeatTex(worldTex?.woodPlanks?.('warm')?.map, 6, 2);
  const stoneWallTex = cloneRepeatTex(worldTex?.stoneWall?.('warm'), 10, 4);
  const darkStoneTex = cloneRepeatTex(worldTex?.stoneWall?.('dark'), 4, 3);
  const mainCarpetTex = cloneRepeatTex(worldTex?.royalCarpet?.('#162447', '#e4c26a'), 8, 1);
  const runnerCarpetTex = cloneRepeatTex(worldTex?.royalCarpet?.('#5e1928', '#e8c776'), 1, 3);

  const floorPbr = safePbr('walnut', 14, 7);
  const oakPbr = safePbr('walnut', 4, 2);
  const carvedWoodPbr = safePbr('walnut', 2, 2);
  const wallPbr = safePbr('ashlar', 10, 4);
  const pillarPbr = safePbr('ashlar', 3, 5);
  const marblePbr = safePbr('marble', 2, 2);
  const ironPbr = safePbr('iron', 2, 2);

  const floorMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: darkWoodTex,
    normalMap: floorPbr.normalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: floorPbr.roughnessMap,
    color: 0xb99878,
    roughness: 0.56,
    metalness: 0.04,
    clearcoat: 0.0,
    clearcoatRoughness: 1.0,
    envMapIntensity: 0.34,
  }));

  const oakMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmWoodTex,
    normalMap: oakPbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: oakPbr.roughnessMap,
    color: 0x7b5236,
    roughness: 0.58,
    metalness: 0.06,
  }));

  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneRepeatTex(worldTex?.woodPlanks?.('dark')?.map, 3, 2),
    normalMap: carvedWoodPbr.normalMap,
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: carvedWoodPbr.roughnessMap,
    color: 0x432919,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const carvedBalusterMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: carvedWoodPbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: carvedWoodPbr.roughnessMap,
    color: 0x6b4328,
    roughness: 0.52,
    metalness: 0.06,
  }));

  const timberRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: carvedWoodPbr.normalMap,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughnessMap: carvedWoodPbr.roughnessMap,
    color: 0x352014,
    roughness: 0.60,
    metalness: 0.06,
  }));

  const wallStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stoneWallTex,
    normalMap: wallPbr.normalMap,
    normalScale: new THREE.Vector2(0.74, 0.74),
    roughnessMap: wallPbr.roughnessMap,
    color: 0xbab0a0,
    roughness: 0.82,
    metalness: 0.05,
  }));

  const pillarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkStoneTex,
    normalMap: pillarPbr.normalMap,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: pillarPbr.roughnessMap,
    color: 0xb8ab98,
    roughness: 0.78,
    metalness: 0.05,
  }));

  // 微哑精磨柱础石材（matte-honed 0.48 + 低镜面反射，与陈年胡桃木地板 0.56 对比清晰，零塑料反光）
  const plinthMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plinthStoneTex || darkStoneTex,
    normalMap: pillarPbr.normalMap || marblePbr.normalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    color: 0xc2b59f,
    roughness: 0.48,
    metalness: 0.03,
    envMapIntensity: 0.38,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.006,
    roughnessMap: ironPbr.roughnessMap,
    color: 0xdcb45c,
    roughness: 0.25,
    metalness: 0.9,
  }));

  // 精工机械浑天仪双色金属材质：拉丝古铜黄铜 (#C8A458) + 冷钴蓝淬火精钢 (#28426B, roughness 0.28) + 大教堂深铅条 (#1E2538)
  const antiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.008,
    roughnessMap: ironPbr.roughnessMap,
    color: 0xc8a458,
    emissive: new THREE.Color(0x5c4218),
    emissiveIntensity: 0.18,
    roughness: 0.27,
    metalness: 0.86,
    envMapIntensity: 1.38,
  }));

  const bluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.007,
    roughnessMap: ironPbr.roughnessMap,
    color: 0x28426b,
    emissive: new THREE.Color(0x132644),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.84,
    envMapIntensity: 1.48,
  }));

  const leadCameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    roughness: 0.56,
    metalness: 0.68,
  }));

  const castIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironPbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: ironPbr.roughnessMap,
    color: 0x222834,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const emeraldLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    bumpMap: carvedWoodPbr.bumpMap,
    bumpScale: 0.008,
    color: 0x143a2c,
    roughness: 0.72,
    metalness: 0.06,
  }));

  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7ecd1,
    roughness: 0.82,
  }));

  // =========================================================================
  // Pass 1 · 宏阔星穹书海大厅外壳（防穿帮全封闭：74m宽 × 32m深 × 16.5m高）
  // =========================================================================
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(74, 32)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // 中央星蓝鎏金主长毯 + 分支导引毯
  const mainCarpet = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(44.5, 3.2)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: mainCarpetTex, roughness: 0.88 }))
  );
  mainCarpet.rotation.x = -Math.PI * 0.5;
  mainCarpet.position.set(0, 0.014, 0.25);
  mainCarpet.receiveShadow = true;
  group.add(mainCarpet);

  // 指向中央索引台、食堂门廊与螺旋梯的红金支毯（全部于 z = -1.36 齐平收口于主蓝毯北缘 -1.35，零叠压）
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({ map: runnerCarpetTex, roughness: 0.86 }));
  const branchRunners = [
    { x: 0.0, zNorth: -4.60, zSouth: -1.36, w: 2.5 },
    { x: -6.8, zNorth: -6.10, zSouth: -1.36, w: 2.2 },
    { x: 16.8, zNorth: -4.20, zSouth: -1.36, w: 2.3 },
  ];
  branchRunners.forEach((br) => {
    const rd = br.zSouth - br.zNorth;
    const rz = (br.zNorth + br.zSouth) * 0.5;
    const rMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(br.w, rd)), runnerMat);
    rMesh.rotation.x = -Math.PI * 0.5;
    rMesh.position.set(br.x, 0.0145, rz);
    rMesh.receiveShadow = true;
    // 主毯与支毯交界处细嵌黄铜门槛条，收口利落不穿模
    const seamBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(br.w + 0.04, 0.014, 0.045)), brassMat);
    seamBar.position.set(br.x, 0.008, -1.355);
    group.add(rMesh, seamBar);
  });

  // 地板边缘黄铜镶嵌导引线（南侧连续；北侧 z = -1.65 在 3 条支毯入口处干净断开，绝不横切支毯）
  const southStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.6, 0.016, 0.06)), brassMat);
  southStrip.position.set(0, 0.009, 1.9);
  group.add(southStrip);

  const northStripSegs = [
    [-22.30, -7.96],
    [-5.64, -1.31],
    [1.31, 15.59],
    [18.01, 22.30],
  ];
  const stripCapGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 10));
  northStripSegs.forEach(([x0, x1]) => {
    const len = x1 - x0;
    const strip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.016, 0.06)), brassMat);
    strip.position.set((x0 + x1) * 0.5, 0.009, -1.65);
    const capL = new THREE.Mesh(stripCapGeo, brassMat);
    capL.position.set(x0, 0.009, -1.65);
    const capR = new THREE.Mesh(stripCapGeo, brassMat);
    capR.position.set(x1, 0.009, -1.65);
    group.add(strip, capL, capR);
  });

  // 后墙、左右端墙与深侧封墙（确保相机推至 ±16.5 及超宽屏绝无穿帮）
  const backWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(74, 17.5)), wallStoneMat);
  backWall.position.set(0, 8.75, -14.2);
  backWall.receiveShadow = true;
  group.add(backWall);

  // 橡木底部护墙板
  const wainscotBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(74, 2.2, 0.26)), darkOakMat);
  wainscotBack.position.set(0, 1.1, -14.08);
  group.add(wainscotBack);

  [-23.6, 23.6].forEach((wx) => {
    const sideWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.6, 17.5, 32)), wallStoneMat);
    sideWall.position.set(wx, 8.75, 0.0);
    sideWall.receiveShadow = true;
    group.add(sideWall);
  });

  // 超宽深蓝天花底板 + 哥特拱顶肋架 + 巨型星穹天窗穹盖
  const ceilingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x101830,
    roughness: 0.72,
    metalness: 0.18,
  }));
  const ceiling = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(74, 34)), ceilingMat);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(0, 16.4, 0);
  group.add(ceiling);

  // 中央巨型深蓝镀金星图穹盖（18m 直径，夜晚与黄昏星座自发光增强！）
  const celestialDomeMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: celestialTex,
    emissiveMap: celestialTex,
    emissive: new THREE.Color(0xbad4ff),
    emissiveIntensity: 0.95,
    roughness: 0.28,
    metalness: 0.22,
    side: THREE.DoubleSide,
  }));
  const celestialDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(9.4, 48)), celestialDomeMat);
  celestialDisc.rotation.x = Math.PI * 0.5;
  celestialDisc.position.set(0, 16.18, -5.6);
  group.add(celestialDisc);

  // 星穹天窗外圈黄铜雕环与内圈星轨环
  const domeRimOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(9.5, 0.28, 12, 48)), brassMat);
  domeRimOuter.rotation.x = Math.PI * 0.5;
  domeRimOuter.position.set(0, 16.08, -5.6);
  const domeRimInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(5.2, 0.14, 10, 36)), brassMat);
  domeRimInner.rotation.x = Math.PI * 0.5;
  domeRimInner.position.set(0, 16.04, -5.6);
  group.add(domeRimOuter, domeRimInner);

  // =========================================================================
  // 哥特巨型簇柱（主芯柱 + 6 根附壁细柱 + 雕花柱环/柱头）与拱顶木/石肋拱（7 跨）
  // =========================================================================
  const pillarXs = [-21.8, -14.8, -7.8, 0, 7.8, 14.8, 21.8];

  // 哥特簇柱多层车削基座与杯状叶饰柱头（LatheGeometry）
  const pierBaseProfile = [
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.84, 0.22),
    new THREE.Vector2(0.76, 0.30),
    new THREE.Vector2(0.74, 0.56),
    new THREE.Vector2(0.64, 0.68),
    new THREE.Vector2(0.60, 0.82),
    new THREE.Vector2(0.54, 0.92),
    new THREE.Vector2(0.46, 1.02),
  ];
  const pierBaseGeo = tracker.geo(new THREE.LatheGeometry(pierBaseProfile, 8));
  pierBaseGeo.rotateY(Math.PI / 8);
  pierBaseGeo.computeBoundingBox();
  const pierCapProfile = [
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.52, 0.10),
    new THREE.Vector2(0.56, 0.22),
    new THREE.Vector2(0.68, 0.44),
    new THREE.Vector2(0.82, 0.62),
    new THREE.Vector2(0.88, 0.72),
    new THREE.Vector2(0.86, 0.84),
  ];
  const pierCapGeo = tracker.geo(new THREE.LatheGeometry(pierCapProfile, 8));
  pierCapGeo.rotateY(Math.PI / 8);
  pierCapGeo.computeBoundingBox();
  const pierAbacusGeo = tracker.geo(new THREE.BoxGeometry(1.66, 0.22, 1.66));
  const pierCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.38, 0.44, 14.8, 12));
  const colonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.115, 0.13, 14.6, 8));
  const annuletStoneGeo = tracker.geo(new THREE.TorusGeometry(0.57, 0.068, 8, 20));
  const annuletBrassGeo = tracker.geo(new THREE.TorusGeometry(0.60, 0.032, 8, 20));
  const vaultBossGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.28, 0.22, 8));
  const bossPetalGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));

  // 横向跨厅哥特尖拱石肋（自后墙簇柱起券跨过星穹顶至前廊，纯 3D 尖拱 TubeGeometry）
  const transverseArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 11.4, -13.05),
    new THREE.Vector3(0, 13.75, -11.4),
    new THREE.Vector3(0, 15.35, -7.8),
    new THREE.Vector3(0, 16.05, -2.6),
    new THREE.Vector3(0, 15.25, 2.5),
    new THREE.Vector3(0, 13.45, 6.2),
  ]);
  const transverseRibGeo = tracker.geo(new THREE.TubeGeometry(transverseArchCurve, 32, 0.26, 8, false));
  const transverseTimberMoldGeo = tracker.geo(new THREE.TubeGeometry(transverseArchCurve, 28, 0.11, 6, false));

  // 博德利式拱肩雕花木牛腿托臂（ExtrudeGeometry 悬臂托撑横向石肋）
  const hammerShape = new THREE.Shape();
  hammerShape.moveTo(0, 0);
  hammerShape.lineTo(1.55, 0);
  hammerShape.lineTo(1.55, 0.26);
  hammerShape.bezierCurveTo(1.05, 0.28, 0.56, 0.65, 0.34, 1.38);
  hammerShape.lineTo(0, 1.38);
  hammerShape.closePath();
  const hammerGeo = tracker.geo(new THREE.ExtrudeGeometry(hammerShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  hammerGeo.translate(0, -1.38, -0.13);

  // 纵向主脊梁（贯通 7 跨高空穹顶）
  const ridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-22.2, 16.06, -2.6),
    new THREE.Vector3(-7.8, 16.06, -2.6),
    new THREE.Vector3(7.8, 16.06, -2.6),
    new THREE.Vector3(22.2, 16.06, -2.6),
  ]);
  const ridgeRibMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(ridgeCurve, 36, 0.18, 8, false)),
    timberRibMat
  );
  group.add(ridgeRibMesh);

  // 附壁细柱围绕主芯柱的 6 方位（突出正面与左右肋位形成鲜明哥特簇柱阴影线）
  const clusterAngles = [-0.25, 0.25, Math.PI * 0.5, -Math.PI * 0.5, Math.PI * 0.22, -Math.PI * 0.22];
  const clusterOffsets = [
    [0.0, 0.44],
    [-0.38, 0.26],
    [0.38, 0.26],
    [-0.46, -0.06],
    [0.46, -0.06],
    [0.0, -0.40],
  ];

  pillarXs.forEach((px, idx) => {
    const pierG = new THREE.Group();
    pierG.name = `library_gothic_pillar_${idx + 1}`;
    pierG.userData = { isLibraryPillar: true, pillarIndex: idx + 1, pillarX: px };
    pierG.position.set(px, 0, -13.2);

    const plinth = new THREE.Mesh(pierBaseGeo, plinthMarbleMat);
    plinth.name = `library_gothic_pillar_plinth_${idx + 1}`;
    plinth.userData = { isLibraryPillarPlinth: true, pillarIndex: idx + 1, pillarX: px };
    const core = new THREE.Mesh(pierCoreGeo, pillarStoneMat);
    core.position.y = 8.4;
    const cap = new THREE.Mesh(pierCapGeo, pillarStoneMat);
    cap.position.y = 15.22;
    const abacus = new THREE.Mesh(pierAbacusGeo, plinthMarbleMat);
    abacus.position.y = 16.05;
    pierG.add(plinth, core, cap, abacus);

    // 6 根簇拥附壁细柱
    for (let c = 0; c < clusterOffsets.length; c++) {
      const [ox, oz] = clusterOffsets[c];
      const shaft = new THREE.Mesh(colonnetteGeo, pillarStoneMat);
      shaft.position.set(ox, 8.35, oz);
      pierG.add(shaft);
    }

    // 三道雕刻石柱环与鎏金箍环（对齐一、二、三层书阁高度）
    [5.0, 9.8, 13.65].forEach((ry) => {
      const sRing = new THREE.Mesh(annuletStoneGeo, plinthMarbleMat);
      sRing.rotation.x = Math.PI * 0.5;
      sRing.position.y = ry;
      const bRing = new THREE.Mesh(annuletBrassGeo, brassMat);
      bRing.rotation.x = Math.PI * 0.5;
      bRing.position.y = ry + 0.08;
      pierG.add(sRing, bRing);
    });

    // 博德利式拱肩雕花木托梁（悬臂承托跨厅石肋）
    const hBracket = new THREE.Mesh(hammerGeo, timberRibMat);
    hBracket.rotation.y = -Math.PI * 0.5;
    hBracket.position.set(0, 12.6, 0.36);
    const hBoss = new THREE.Mesh(bossPetalGeo, brassMat);
    hBoss.position.set(0, 11.4, 1.72);
    hBoss.scale.set(0.65, 0.9, 0.65);
    pierG.add(hBracket, hBoss);

    group.add(pierG);

    // 跨顶哥特尖拱主石肋 + 暗胡桃木镶边子肋 + 拱心花结
    const tRib = new THREE.Mesh(transverseRibGeo, pillarStoneMat);
    tRib.position.set(px, 0, 0);
    const tSubRib = new THREE.Mesh(transverseTimberMoldGeo, timberRibMat);
    tSubRib.position.set(px, -0.22, 0);
    const apexBoss = new THREE.Mesh(vaultBossGeo, brassMat);
    apexBoss.position.set(px, 15.96, -2.6);
    group.add(tRib, tSubRib, apexBoss);

    // 相邻簇柱之间的哥特尖拱墙肋 & 四分交叉木石肋拱（Quadripartite Vaulting）
    if (idx < pillarXs.length - 1) {
      const nextPx = pillarXs[idx + 1];
      const midX = (px + nextPx) * 0.5;
      const halfSpan = Math.abs(nextPx - px) * 0.5;

      // 墙面高空尖拱石肋（取代生硬半圆环）
      const wallPointedCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px, 13.7, -13.42),
        new THREE.Vector3(px + halfSpan * 0.38, 15.18, -13.42),
        new THREE.Vector3(midX, 15.92, -13.42),
        new THREE.Vector3(nextPx - halfSpan * 0.38, 15.18, -13.42),
        new THREE.Vector3(nextPx, 13.7, -13.42),
      ]);
      const wallArch = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(wallPointedCurve, 22, 0.16, 8, false)),
        pillarStoneMat
      );
      const wallKey = new THREE.Mesh(bossPetalGeo, brassMat);
      wallKey.position.set(midX, 15.88, -13.26);
      wallKey.scale.set(0.85, 1.15, 0.55);
      group.add(wallArch, wallKey);

      // 拱顶四分交叉木/石对角肋拱（避开中央星穹圆盖内部，外围两翼与后半跨精致交织）
      const diagCurveA = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px, 11.7, -13.05),
        new THREE.Vector3(px + halfSpan * 0.55, 14.8, -8.5),
        new THREE.Vector3(midX, 16.02, -2.6),
        new THREE.Vector3(nextPx - halfSpan * 0.35, 14.95, 2.2),
        new THREE.Vector3(nextPx, 13.55, 5.8),
      ]);
      const diagCurveB = new THREE.CatmullRomCurve3([
        new THREE.Vector3(nextPx, 11.7, -13.05),
        new THREE.Vector3(nextPx - halfSpan * 0.55, 14.8, -8.5),
        new THREE.Vector3(midX, 16.02, -2.6),
        new THREE.Vector3(px + halfSpan * 0.35, 14.95, 2.2),
        new THREE.Vector3(px, 13.55, 5.8),
      ]);
      const diagRibA = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(diagCurveA, 28, 0.135, 7, false)),
        timberRibMat
      );
      const diagRibB = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(diagCurveB, 28, 0.135, 7, false)),
        timberRibMat
      );
      const bayBoss = new THREE.Mesh(vaultBossGeo, timberRibMat);
      bayBoss.position.set(midX, 15.98, -2.6);
      const bayStar = new THREE.Mesh(bossPetalGeo, brassMat);
      bayStar.position.set(midX, 15.84, -2.6);
      bayStar.scale.set(1.0, 0.45, 1.0);
      group.add(diagRibA, diagRibB, bayBoss, bayStar);
    }
  });

  // =========================================================================
  // 三层环形通天橡木书墙、回廊栈道、车花木栏杆（LatheGeometry）、雕花牛腿与铜轨滑梯
  // =========================================================================

  // 共享高精度建筑木工构件：车花木栏杆柱（LatheGeometry）
  const turnedBalusterProfile = [
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.056, 0.08),
    new THREE.Vector2(0.036, 0.13),
    new THREE.Vector2(0.028, 0.18),
    new THREE.Vector2(0.052, 0.29),
    new THREE.Vector2(0.058, 0.37),
    new THREE.Vector2(0.044, 0.47),
    new THREE.Vector2(0.030, 0.54),
    new THREE.Vector2(0.042, 0.58),
    new THREE.Vector2(0.028, 0.63),
    new THREE.Vector2(0.036, 0.74),
    new THREE.Vector2(0.048, 0.81),
    new THREE.Vector2(0.055, 0.86),
    new THREE.Vector2(0.055, 0.90),
  ];
  const turnedBalusterGeo = tracker.geo(new THREE.LatheGeometry(turnedBalusterProfile, 14));

  // 转角雕花新柱顶饰（橡果/宝瓶铜顶 LatheGeometry）
  const newelFinialProfile = [
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.048, 0.05),
    new THREE.Vector2(0.082, 0.13),
    new THREE.Vector2(0.074, 0.21),
    new THREE.Vector2(0.032, 0.27),
    new THREE.Vector2(0.004, 0.31),
  ];
  const newelFinialGeo = tracker.geo(new THREE.LatheGeometry(newelFinialProfile, 12));
  const newelPostGeo = tracker.geo(new THREE.BoxGeometry(0.19, 1.12, 0.19));
  const newelCapGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.08, 0.24));

  // 博德利式雕花 S-卷草牛腿托架（ExtrudeGeometry）
  const carvedCorbelShape = new THREE.Shape();
  carvedCorbelShape.moveTo(0, 0);
  carvedCorbelShape.lineTo(1.78, 0);
  carvedCorbelShape.lineTo(1.78, -0.14);
  carvedCorbelShape.bezierCurveTo(1.62, -0.16, 1.54, -0.34, 1.32, -0.36);
  carvedCorbelShape.bezierCurveTo(1.06, -0.38, 0.92, -0.58, 0.64, -0.70);
  carvedCorbelShape.bezierCurveTo(0.42, -0.80, 0.34, -0.96, 0.16, -1.04);
  carvedCorbelShape.lineTo(0, -1.04);
  carvedCorbelShape.closePath();
  const carvedCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(carvedCorbelShape, {
    depth: 0.20,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  carvedCorbelGeo.translate(0, 0, -0.10);

  // 倒角古典雕花木扶手截面（沿 X 拉伸用于后廊、沿 Z 拉伸用于侧翼）
  const handrailShape = new THREE.Shape();
  handrailShape.moveTo(-0.085, 0);
  handrailShape.lineTo(0.085, 0);
  handrailShape.lineTo(0.095, 0.045);
  handrailShape.lineTo(0.072, 0.095);
  handrailShape.lineTo(0.045, 0.118);
  handrailShape.lineTo(-0.045, 0.118);
  handrailShape.lineTo(-0.072, 0.095);
  handrailShape.lineTo(-0.095, 0.045);
  handrailShape.closePath();

  const backHandrailGeo = tracker.geo(new THREE.ExtrudeGeometry(handrailShape, {
    depth: 46.8,
    bevelEnabled: false,
    curveSegments: 8,
  }));
  backHandrailGeo.rotateY(Math.PI * 0.5);
  backHandrailGeo.translate(-23.4, 0, 0);

  const sideHandrailGeo = tracker.geo(new THREE.ExtrudeGeometry(handrailShape, {
    depth: 16.2,
    bevelEnabled: false,
    curveSegments: 8,
  }));
  sideHandrailGeo.translate(0, 0, -8.1);

  const corbelRosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.27, 10));
  corbelRosetteGeo.rotateZ(Math.PI * 0.5);
  const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.11, 0.14));

  function buildGalleryTier(yLevel, tierIndex) {
    const tierG = new THREE.Group();
    tierG.position.y = yLevel;

    // 后墙回廊栈道（第 2、3 层探出 2.5m，形成立体书海叠层）
    if (tierIndex > 0) {
      const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(47.2, 0.28, 2.75)), darkOakMat);
      deck.position.set(0, 0, -11.95);
      deck.receiveShadow = true;
      tierG.add(deck);

      // 回廊前缘多层雕花木饰板、齿饰檐口与鎏金嵌条
      const fascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(47.2, 0.36, 0.16)), oakMat);
      fascia.position.set(0, -0.06, -10.56);
      const fasciaLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(47.2, 0.08, 0.22)), darkOakMat);
      fasciaLip.position.set(0, -0.25, -10.54);
      const goldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(47.2, 0.055, 0.19)), brassMat);
      goldTrim.position.set(0, 0.12, -10.56);
      const curbPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(46.8, 0.11, 0.16)), darkOakMat);
      curbPlinth.position.set(0, 0.19, -10.65);
      tierG.add(fascia, fasciaLip, goldTrim, curbPlinth);

      // 回廊前缘木雕齿饰带（InstancedMesh）
      const dentilCount = 92;
      const dentilInst = new THREE.InstancedMesh(dentilGeo, carvedBalusterMat, dentilCount);
      const dDummy = new THREE.Object3D();
      for (let di = 0; di < dentilCount; di++) {
        dDummy.position.set(-22.75 + di * 0.5, -0.14, -10.46);
        dDummy.rotation.set(0, 0, 0);
        dDummy.scale.set(1, 1, 1);
        dDummy.updateMatrix();
        dentilInst.setMatrixAt(di, dDummy.matrix);
      }
      dentilInst.instanceMatrix.needsUpdate = true;
      tierG.add(dentilInst);

      // 雕花卷草牛腿支撑：严格对齐实体哥特石簇柱（严丝合缝锚定于柱身正面 z=-12.78 零悬空），
      // 2F 中央石柱（x=0）已有粗壮石柱与柱环直接托举过梁，C 位 x∈[-3,+3] 保持纯粹清爽零斜板遮挡
      const corbelXs = tierIndex === 1
        ? [-21.8, -14.8, -7.8, 7.8, 14.8, 21.8]
        : [-21.8, -14.8, -7.8, 0.0, 7.8, 14.8, 21.8];
      for (let ci = 0; ci < corbelXs.length; ci++) {
        const cx = corbelXs[ci];
        const corbel = new THREE.Mesh(carvedCorbelGeo, darkOakMat);
        corbel.rotation.y = -Math.PI * 0.5;
        corbel.position.set(cx, -0.14, -12.78);
        const ros = new THREE.Mesh(corbelRosetteGeo, brassMat);
        ros.position.set(cx, -0.44, -11.52);
        tierG.add(corbel, ros);
      }

      // 倒角木质古典扶手 + 顶缘嵌铜线 + 车花木栏杆柱（LatheGeometry InstancedMesh）
      const railTop = new THREE.Mesh(backHandrailGeo, darkOakMat);
      railTop.position.set(0, 1.04, -10.65);
      const railBrassInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(46.8, 0.028, 0.05)), brassMat);
      railBrassInlay.position.set(0, 1.162, -10.65);
      const railLowerBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(46.8, 0.045, 0.10)), oakMat);
      railLowerBar.position.set(0, 0.25, -10.65);
      tierG.add(railTop, railBrassInlay, railLowerBar);

      const balusterCoords = [];
      // 2F 避让中央铭牌 C 位 x∈[-3.0,+3.0]，新柱墩对称分列于 ±3.5m 处，彻底杜绝任何高出扶手的竖条戳出铭牌周边
      const newelXs = tierIndex === 1
        ? [-22.4, -14.8, -7.8, -3.5, 3.5, 7.8, 14.4, 19.3, 22.4]
        : [-22.4, -14.8, -7.8, 0.0, 7.8, 14.4, 19.3, 22.4];
      for (let bx = -22.2; bx <= 22.2; bx += 0.36) {
        // 为螺旋梯让出穿透开口，避开转角新柱
        if (bx > 14.35 && bx < 19.35) continue;
        let nearNewel = false;
        for (let ni = 0; ni < newelXs.length; ni++) {
          if (Math.abs(bx - newelXs[ni]) < 0.22) { nearNewel = true; break; }
        }
        if (nearNewel) continue;
        balusterCoords.push([bx, 0.22, -10.65]);
      }

      // 雕花转角柱墩 + 车削黄铜橡果柱顶饰
      newelXs.forEach((nx) => {
        const post = new THREE.Mesh(newelPostGeo, darkOakMat);
        post.position.set(nx, 0.68, -10.65);
        const cap = new THREE.Mesh(newelCapGeo, oakMat);
        cap.position.set(nx, 1.24, -10.65);
        const finial = new THREE.Mesh(newelFinialGeo, brassMat);
        finial.position.set(nx, 1.28, -10.65);
        tierG.add(post, cap, finial);
      });

      // 左右两侧翼挑空回廊（覆盖 z ∈ [-11, 5]，同步升级为雕花牛腿 + 车花木栏杆）
      [-21.9, 21.9].forEach((sx) => {
        const sDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.5, 0.28, 16.5)), darkOakMat);
        sDeck.position.set(sx, 0, -2.6);
        tierG.add(sDeck);
        const railX = sx < 0 ? sx + 1.18 : sx - 1.18;
        const sFascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.36, 16.4)), oakMat);
        sFascia.position.set(railX + (sx < 0 ? 0.06 : -0.06), -0.06, -2.6);
        const sGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.055, 16.4)), brassMat);
        sGold.position.set(railX + (sx < 0 ? 0.06 : -0.06), 0.12, -2.6);
        const sCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.11, 16.2)), darkOakMat);
        sCurb.position.set(railX, 0.19, -2.6);
        const sRail = new THREE.Mesh(sideHandrailGeo, darkOakMat);
        sRail.position.set(railX, 1.04, -2.6);
        const sBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.028, 16.2)), brassMat);
        sBrass.position.set(railX, 1.162, -2.6);
        tierG.add(sFascia, sGold, sCurb, sRail, sBrass);

        // 侧翼雕花卷草牛腿
        for (let cz = -9.2; cz <= 4.4; cz += 3.4) {
          const sCorb = new THREE.Mesh(carvedCorbelGeo, darkOakMat);
          sCorb.rotation.y = sx < 0 ? 0 : Math.PI;
          sCorb.position.set(sx < 0 ? -23.15 : 23.15, -0.14, cz);
          tierG.add(sCorb);
        }

        // 侧翼新柱墩
        [-10.4, -2.6, 5.2].forEach((nz) => {
          const sp = new THREE.Mesh(newelPostGeo, darkOakMat);
          sp.position.set(railX, 0.68, nz);
          const sc = new THREE.Mesh(newelCapGeo, oakMat);
          sc.position.set(railX, 1.24, nz);
          const sf = new THREE.Mesh(newelFinialGeo, brassMat);
          sf.position.set(railX, 1.28, nz);
          tierG.add(sp, sc, sf);
        });

        for (let bz = -10.0; bz <= 4.8; bz += 0.40) {
          if (Math.abs(bz - (-2.6)) < 0.24) continue;
          balusterCoords.push([railX, 0.22, bz]);
        }
      });

      // 单次 InstancedMesh 批量绘制该层全部车花木栏杆柱
      const balInst = new THREE.InstancedMesh(turnedBalusterGeo, carvedBalusterMat, balusterCoords.length);
      const bDummy = new THREE.Object3D();
      for (let i = 0; i < balusterCoords.length; i++) {
        const [bx, by, bz] = balusterCoords[i];
        bDummy.position.set(bx, by, bz);
        bDummy.rotation.set(0, 0, 0);
        bDummy.scale.set(1, 1, 1);
        bDummy.updateMatrix();
        balInst.setMatrixAt(i, bDummy.matrix);
      }
      balInst.instanceMatrix.needsUpdate = true;
      tierG.add(balInst);
    }

    // 布置后墙密集书架：逐跨精确避让 7 根大理石簇柱柱础与柱头（水平净距 >= 0.25m 零穿模）及各层透景拱窗
    const tierShelfLayouts = [
      // 一层 (tier 0)：避让 x=-6.05 与 x=+17.6 拱廊透窗，全员距全部柱础外沿 >= 0.30m
      [
        { x: -19.52, w: 2.04 },
        { x: -17.08, w: 2.04 },
        { x: -12.52, w: 2.04 },
        { x: -10.08, w: 2.04 },
        { x: -3.20, w: 2.52 },
        { x: 2.92, w: 2.38 },
        { x: 5.54, w: 2.02 },
        { x: 10.08, w: 2.04 },
        { x: 12.52, w: 2.04 },
        { x: 19.80, w: 1.54 },
      ],
      // 二层 (tier 1)：中央 ±3.02 兼容 far.js 无损隐藏开双联拱窗，其余各跨距柱础/拱框均保持充裕建筑呼吸净距
      [
        { x: -19.52, w: 2.04 },
        { x: -17.08, w: 2.04 },
        { x: -12.52, w: 2.04 },
        { x: -10.08, w: 2.04 },
        { x: -5.56, w: 2.00 },
        { x: -3.02, w: 2.52 },
        { x: 3.02, w: 2.52 },
        { x: 5.56, w: 2.00 },
        { x: 10.08, w: 2.04 },
        { x: 12.52, w: 2.04 },
        { x: 17.08, w: 2.04 },
        { x: 19.52, w: 2.04 },
      ],
      // 三层 (tier 2)：精准避开中央玫瑰窗、±4.0 尖拱侧窗与 ±10.3/±17.6 高窗窗台，距簇柱净距 >= 0.26m
      [
        { x: -19.95, w: 1.24 },
        { x: -12.80, w: 1.54 },
        { x: -5.72, w: 1.66 },
        { x: 5.72, w: 1.66 },
        { x: 12.80, w: 1.54 },
        { x: 19.95, w: 1.24 },
      ],
    ];
    const layout = tierShelfLayouts[tierIndex] || tierShelfLayouts[0];
    layout.forEach((slot, bi) => {
      const baySeed = tierIndex * 97 + bi * 13 + 7;
      const sh = createVariedBookshelf(baySeed, {
        width: slot.w,
        height: tierIndex === 2 ? 4.25 : 4.65,
        depth: 0.72,
      });
      sh.userData = Object.assign(sh.userData || {}, {
        isLibraryBookshelf: true,
        shelfZone: 'rear',
        tierIndex,
      });
      sh.position.set(slot.x, tierIndex === 0 ? 0 : 0.14, -13.55);
      tierG.add(sh);
    });

    // 左右侧墙通天书架（避开第 1 层左右出口门廊，且与末端簇柱/拱肩牛腿保持 >= 0.30m 净距）
    const sideZs = tierIndex === 0 ? [-9.65, -6.95, -4.30] : [-9.4, -6.5, -3.6, -0.7, 2.2];
    const sideW = tierIndex === 0 ? 2.32 : 2.50;
    sideZs.forEach((sz, si) => {
      const leftSh = createVariedBookshelf(tierIndex * 61 + si * 17 + 301, { width: sideW, height: 4.5, depth: 0.68 });
      leftSh.userData = Object.assign(leftSh.userData || {}, {
        isLibraryBookshelf: true,
        shelfZone: 'side_left',
        tierIndex,
      });
      leftSh.position.set(-22.9, tierIndex === 0 ? 0 : 0.14, sz);
      leftSh.rotation.y = Math.PI * 0.5;
      tierG.add(leftSh);

      const rightSh = createVariedBookshelf(tierIndex * 61 + si * 19 + 509, { width: sideW, height: 4.5, depth: 0.68 });
      rightSh.userData = Object.assign(rightSh.userData || {}, {
        isLibraryBookshelf: true,
        shelfZone: 'side_right',
        tierIndex,
      });
      rightSh.position.set(22.9, tierIndex === 0 ? 0 : 0.14, sz);
      rightSh.rotation.y = -Math.PI * 0.5;
      tierG.add(rightSh);
    });

    group.add(tierG);
  }

  // 每跨书架差异化助手：微调宽高令内部排布独立 + 提亮暗部胡桃木防黑死 + 按主题色系重染书脊 + 5 类案头典藏小品
  const shelfThemePalettes = [
    [0x244a94, 0x2f5fa8, 0x3e6f94, 0x824c28, 0xa88040, 0x3a526c], // 水冰星象系
    [0x8f2832, 0x702438, 0x246044, 0x88542a, 0xa26e36, 0x523424], // 编年史红绿系
    [0x5c3080, 0x3a3278, 0x264d84, 0x846032, 0x6b3a58, 0x425672], // 秘典紫蓝系
    [0x26624a, 0x3a6e50, 0x864c28, 0x9c6834, 0x644830, 0x2f5478], // 博物森棕系
    [0x863828, 0x9e582e, 0x724c28, 0xad9060, 0x385068, 0x623248], // 古革赭金系
    [0x24528e, 0x8a2c38, 0x9e783a, 0x285a48, 0x6b4024, 0x4a3876], // 皇家藏书混编系
    [0x7a4224, 0x563826, 0x2b5078, 0x947644, 0x2b5e4a, 0x78323e], // 古羊皮档案系
  ];
  const shelfBookendVGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.19, 0.14));
  const shelfBookendBGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.016, 0.14));
  const shelfFlatTomeGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.048, 0.21));
  const shelfTiltTomeGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.34, 0.22));
  const shelfCandleBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.056, 0.045, 10));
  const shelfCandleWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.15, 8));
  const shelfScrollGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 8));
  shelfScrollGeo.rotateZ(Math.PI * 0.5);
  const shelfCurioPedGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.054, 0.055, 10));
  const shelfCurioOrbGeo = tracker.geo(new THREE.SphereGeometry(0.058, 12, 10));
  const shelfCurioRingGeo = tracker.geo(new THREE.TorusGeometry(0.072, 0.008, 6, 16));
  const shelfAccentMats = [
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8e2630, roughness: 0.62 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x264c94, roughness: 0.62 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x246248, roughness: 0.62 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x643280, roughness: 0.62 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8c542c, roughness: 0.62 })),
  ];
  const shelfPorcelainMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbe8f6, roughness: 0.38, metalness: 0.08 }));
  const shelfWaxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xefe3c6, roughness: 0.78 }));
  const shelfColTmp = new THREE.Color();

  function createVariedBookshelf(baySeed, { width = 2.65, height = 4.65, depth = 0.72 } = {}) {
    const rng = makeRng(baySeed * 4099 + 17);
    // 在 ±2.8cm 建筑容差内微调尺寸，触发 createBookshelf 不同排布种子并完美兼容 far.js 检测
    const wVar = width + (((baySeed * 7) % 5) - 2) * 0.014;
    const dVar = depth + (((baySeed * 11) % 5) - 2) * 0.014;
    const sh = H.createBookshelf(tracker, { width: wVar, height, depth: dVar });
    sh.userData = Object.assign(sh.userData || {}, { isLibraryBookshelf: true, baySeed });

    // 1. 柔和提亮胡桃木柜体与深凹背板暗部反照率防止后排书架黑死，并按跨号施加细微木色差异
    // 2. 按学派主题调色板重染书脊 InstancedMesh，彻底消除复印机式重复条纹
    const palette = shelfThemePalettes[baySeed % shelfThemePalettes.length];
    const woodHueShift = ((baySeed % 5) - 2) * 0.008;
    const woodLightShift = (((baySeed * 3) % 5) - 2) * 0.014;
    sh.traverse((obj) => {
      if (!obj) return;
      if (obj.isInstancedMesh && obj.instanceColor && obj.count > 20) {
        for (let i = 0; i < obj.count; i++) {
          const hex = palette[Math.floor(rng() * palette.length)];
          shelfColTmp.setHex(hex).offsetHSL(
            (rng() - 0.5) * 0.035,
            (rng() - 0.5) * 0.07,
            0.035 + (rng() - 0.5) * 0.09
          );
          obj.setColorAt(i, shelfColTmp);
        }
        obj.instanceColor.needsUpdate = true;
      } else if (obj.isMesh && obj.material && obj.material.color) {
        const hex = obj.material.color.getHex();
        if (hex === 0x523320) {
          obj.material.color.setHex(0x6d472e).offsetHSL(woodHueShift, 0.0, woodLightShift);
          obj.material.roughness = 0.66;
          obj.material.needsUpdate = true;
        } else if (hex === 0x2e1c11) {
          obj.material.color.setHex(0x492f1e).offsetHSL(woodHueShift, 0.0, woodLightShift * 0.7);
          obj.material.roughness = 0.80;
          obj.material.needsUpdate = true;
        }
      }
    });

    // 在各层隔板前缘错落点缀黄铜书立、横摞精装典籍、斜靠大部头、黄铜小烛台、星仪青瓷摆件与捆扎羊皮卷
    const plinthH = Math.min(0.22, height * 0.065);
    const crownH = Math.min(0.24, height * 0.07);
    const bayH = (height - crownH * 0.65 - plinthH) / 5;
    const frontZ = dVar * 0.5 - 0.095;
    const innerSpan = Math.max(0.52, wVar - 0.36);

    for (let s = 0; s < 5; s++) {
      if (rng() > 0.68) continue;
      const shelfTopY = plinthH + s * bayH + (s === 0 ? 0.0 : 0.02);
      const px = (rng() - 0.5) * innerSpan * 0.72;
      const kind = (baySeed + s * 3) % 5;

      if (kind === 0) {
        // 一对复古黄铜 L 型书立
        const beV = new THREE.Mesh(shelfBookendVGeo, brassMat);
        beV.position.set(px, shelfTopY + 0.095, frontZ);
        const beB = new THREE.Mesh(shelfBookendBGeo, brassMat);
        beB.position.set(px + 0.045, shelfTopY + 0.008, frontZ);
        sh.add(beV, beB);
      } else if (kind === 1) {
        // 2-3 本横向叠放的精装大开本古籍
        const nStack = 2 + (baySeed + s) % 2;
        for (let k = 0; k < nStack; k++) {
          const ft = new THREE.Mesh(shelfFlatTomeGeo, shelfAccentMats[(baySeed + s + k) % shelfAccentMats.length]);
          ft.position.set(px, shelfTopY + 0.024 + k * 0.049, frontZ - 0.01);
          ft.rotation.y = (k - 0.5) * 0.14;
          sh.add(ft);
        }
      } else if (kind === 2) {
        // 一册微倾古卷 + 捆扎羊皮卷轴
        const tilt = new THREE.Mesh(shelfTiltTomeGeo, shelfAccentMats[(baySeed + s) % shelfAccentMats.length]);
        tilt.position.set(px, shelfTopY + 0.165, frontZ);
        tilt.rotation.z = (s % 2 === 0 ? 1 : -1) * 0.24;
        const scr = new THREE.Mesh(shelfScrollGeo, parchmentMat);
        scr.position.set(px + 0.14, shelfTopY + 0.026, frontZ + 0.01);
        sh.add(tilt, scr);
      } else if (kind === 3) {
        // 错落分布的小巧黄铜书架烛台
        const cBase = new THREE.Mesh(shelfCandleBaseGeo, brassMat);
        cBase.position.set(px, shelfTopY + 0.022, frontZ + 0.01);
        const cWax = new THREE.Mesh(shelfCandleWaxGeo, shelfWaxMat);
        cWax.position.set(px, shelfTopY + 0.115, frontZ + 0.01);
        sh.add(cBase, cWax);
      } else {
        // 迷你黄铜星仪球/青瓷卷轴小品，增强相邻书架陈列差异感
        const cPed = new THREE.Mesh(shelfCurioPedGeo, brassMat);
        cPed.position.set(px, shelfTopY + 0.028, frontZ);
        const cOrb = new THREE.Mesh(shelfCurioOrbGeo, (baySeed + s) % 2 === 0 ? shelfPorcelainMat : brassMat);
        cOrb.position.set(px, shelfTopY + 0.115, frontZ);
        const cRing = new THREE.Mesh(shelfCurioRingGeo, brassMat);
        cRing.position.set(px, shelfTopY + 0.115, frontZ);
        cRing.rotation.set(0.55, 0.4 * s, 0.25);
        sh.add(cPed, cOrb, cRing);
      }
    }

    return sh;
  }

  buildGalleryTier(0, 0);
  buildGalleryTier(4.95, 1);
  buildGalleryTier(9.75, 2);

  // 中后景对称陈列双面书架（营造步入深邃书海的立体巷道层次，独立变体打破重复感）
  [
    [-16.2, -7.8, 0],
    [-16.2, -5.0, 0],
    [11.4, -8.2, 0],
    [-1.6, -9.8, 0],
    [2.6, -9.8, 0],
  ].forEach(([sx, sz, ry], idx) => {
    const sh = createVariedBookshelf(701 + idx * 29, { width: 2.7, height: 4.35, depth: 0.78 });
    sh.position.set(sx, 0, sz);
    sh.rotation.y = ry;
    group.add(sh);
  });

  // =========================================================================
  // 连续黄铜滑轨系统 + 精雕铜轨移动书梯（带滑轮小车、防滑铜边踏板与底部万向脚轮）
  // =========================================================================
  const trackBracketGeo = tracker.geo(new THREE.BoxGeometry(0.07, 0.13, 0.34));
  const trackPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 10));
  trackPlateGeo.rotateX(Math.PI * 0.5);
  const trackEndFinialGeo = tracker.geo(new THREE.SphereGeometry(0.052, 10, 8));

  const brassTrackSegs = [
    { x0: -21.5, x1: -7.9, y: 4.42, z: -13.12 },
    { x0: -4.5, x1: 14.3, y: 4.42, z: -13.12 },
    { x0: -21.5, x1: -4.9, y: 9.38, z: -13.12 },
    { x0: 4.9, x1: 14.3, y: 9.38, z: -13.12 },
  ];
  brassTrackSegs.forEach((seg) => {
    const len = seg.x1 - seg.x0;
    const cx = (seg.x0 + seg.x1) * 0.5;
    const barGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, len, 10));
    barGeo.rotateZ(Math.PI * 0.5);
    const bar = new THREE.Mesh(barGeo, brassMat);
    bar.position.set(cx, seg.y, seg.z);
    const capL = new THREE.Mesh(trackEndFinialGeo, brassMat);
    capL.position.set(seg.x0, seg.y, seg.z);
    const capR = new THREE.Mesh(trackEndFinialGeo, brassMat);
    capR.position.set(seg.x1, seg.y, seg.z);
    group.add(bar, capL, capR);

    for (let bx = seg.x0 + 0.8; bx <= seg.x1 - 0.5; bx += 2.6) {
      const brk = new THREE.Mesh(trackBracketGeo, brassMat);
      brk.position.set(bx, seg.y, seg.z - 0.16);
      const plt = new THREE.Mesh(trackPlateGeo, castIronMat);
      plt.position.set(bx, seg.y, seg.z - 0.31);
      group.add(brk, plt);
    }
  });

  // 共享移动书梯部件几何体（精确反算梯脚 z 与顶钩滑轮高度，令 4 把书梯 0 穿书架且双滑轮精准锁扣黄铜滑轨！）
  const ladderRungGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.042, 0.125));
  const ladderNosingGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.018, 0.026));
  const ladderRodGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.52, 6));
  ladderRodGeo.rotateZ(Math.PI * 0.5);
  const rollerWheelGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.036, 12));
  rollerWheelGeo.rotateZ(Math.PI * 0.5);
  const casterWheelGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.034, 10));
  casterWheelGeo.rotateZ(Math.PI * 0.5);

  const LADDER_TILT = 0.17;
  const LADDER_COS = Math.cos(LADDER_TILT);
  const LADDER_SIN = Math.sin(LADDER_TILT);
  const BRASS_TRACK_Z = -13.12;

  function buildRollingLadder(x, floorY, trackY) {
    const lg = new THREE.Group();
    // 凹槽铜滑轮中心需精准骑于黄铜滑轨顶 (trackY + 0.068, z = BRASS_TRACK_Z)
    const wheelLocalZ = -0.08;
    const targetDy = (trackY + 0.068) - floorY;
    const wheelLocalY = (targetDy - wheelLocalZ * LADDER_SIN) / LADDER_COS;
    const stileH = Math.max(3.8, wheelLocalY - 0.04);

    const stileGeo = tracker.geo(new THREE.BoxGeometry(0.056, stileH, 0.115));
    const rL = new THREE.Mesh(stileGeo, carvedBalusterMat);
    rL.position.set(-0.26, stileH * 0.5, 0);
    const rR = new THREE.Mesh(stileGeo, carvedBalusterMat);
    rR.position.set(0.26, stileH * 0.5, 0);
    lg.add(rL, rR);

    // 13 级符合 1.65m 主角人体工学步距 (~0.30m) 的防滑橡木踏板 + 黄铜包边 + 穿心铜拉杆 + 两侧黄铜攀爬扶手杆
    const rungCount = 13;
    const rungStep = (stileH - 0.56) / (rungCount - 1);
    for (let i = 0; i < rungCount; i++) {
      const ry = 0.34 + i * rungStep;
      const rung = new THREE.Mesh(ladderRungGeo, oakMat);
      rung.position.set(0, ry, 0);
      rung.rotation.x = LADDER_TILT; // 补偿梯身倾角使踏面绝对水平
      const nosing = new THREE.Mesh(ladderNosingGeo, brassMat);
      nosing.position.set(0, ry + 0.015, 0.058);
      nosing.rotation.x = LADDER_TILT;
      lg.add(rung, nosing);
      if (i % 3 === 0) {
        const rod = new THREE.Mesh(ladderRodGeo, brassMat);
        rod.position.set(0, ry - 0.042, 0);
        lg.add(rod);
      }
    }

    // 两侧优雅弯曲黄铜安全扶手杆（提升移动书梯 3A 精工质感）
    const handrailH = stileH * 0.62;
    const handrailGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, handrailH, 8));
    const handrailPostGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 6));
    handrailPostGeo.rotateX(Math.PI * 0.5);
    [-0.275, 0.275].forEach((rx) => {
      const hr = new THREE.Mesh(handrailGeo, brassMat);
      hr.position.set(rx, stileH * 0.44, 0.105);
      const pBot = new THREE.Mesh(handrailPostGeo, brassMat);
      pBot.position.set(rx, stileH * 0.44 - handrailH * 0.46, 0.06);
      const pTop = new THREE.Mesh(handrailPostGeo, brassMat);
      pTop.position.set(rx, stileH * 0.44 + handrailH * 0.46, 0.06);
      lg.add(hr, pBot, pTop);
    });

    // 顶部双联黄铜弯臂挂架（紧贴滑轨顶弧与后沿 -0.112 精准锁扣，绝不碰触后方实心书架 -13.19！）+ 沟槽铜滑轮小车 + 底部万向黄铜脚轮
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, stileH - 0.28, 0.02),
      new THREE.Vector3(0, wheelLocalY + 0.01, 0.02),
      new THREE.Vector3(0, wheelLocalY + 0.09, -0.055),
      new THREE.Vector3(0, wheelLocalY - 0.02, -0.112),
    ]);
    const hookGeo = tracker.geo(new THREE.TubeGeometry(hookCurve, 14, 0.022, 8, false));

    [-0.26, 0.26].forEach((hx) => {
      const hookArm = new THREE.Mesh(hookGeo, brassMat);
      hookArm.position.x = hx;
      const trolleyWheel = new THREE.Mesh(rollerWheelGeo, brassMat);
      trolleyWheel.position.set(hx, wheelLocalY, wheelLocalZ);
      const trolleyAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 6)), castIronMat);
      trolleyAxle.rotation.z = Math.PI * 0.5;
      trolleyAxle.position.set(hx, wheelLocalY, wheelLocalZ);
      // 梯脚黄铜包箍与万向滑轮
      const footShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.16, 0.135)), brassMat);
      footShoe.position.set(hx, 0.08, 0);
      const caster = new THREE.Mesh(casterWheelGeo, castIronMat);
      caster.position.set(hx, 0.02, 0.04);
      lg.add(hookArm, trolleyWheel, trolleyAxle, footShoe, caster);
    });

    // 精确反算梯脚 Z：令旋转后的滑轮世界 Z === BRASS_TRACK_Z (-13.12)，同时梯身全程位于实心书架前缘 (-13.18) 之外！
    const wheelDz = -wheelLocalY * LADDER_SIN + wheelLocalZ * LADDER_COS;
    const baseZ = BRASS_TRACK_Z - wheelDz;
    lg.position.set(x, floorY, baseZ);
    lg.rotation.x = -LADDER_TILT;
    group.add(lg);
  }
  buildRollingLadder(-11.4, 0.0, 4.42);
  // 2 号梯精准对正东侧书架中心 x = 5.45（避免横跨 2.92 与 5.54 书架接缝）
  buildRollingLadder(5.45, 0.0, 4.42);
  // 3 号梯内收至二层左滑轨 [-21.5, -4.9] 有效区间内 (x = -5.6)，彻底杜绝脱轨悬出！
  buildRollingLadder(-5.6, 5.09, 9.38);
  buildRollingLadder(10.6, 5.09, 9.38);

  // 第 2 层回廊下方垂悬的 10 盏暖光黄铜阅读小灯
  const galleryLampMats = [];
  const galleryLampHalos = [];
  const galleryLampXs = [-19.2, -14.8, -10.6, -6.2, -2.0, 2.0, 6.2, 10.6, 19.2, -20.6];
  galleryLampXs.forEach((lx, idx) => {
    const isSide = idx === galleryLampXs.length - 1;
    const lg = new THREE.Group();
    lg.position.set(isSide ? -20.7 : lx, 4.82, isSide ? -2.2 : -10.8);
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6)), brassMat);
    stem.position.y = -0.31;
    const shade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.18, 12, 1, true)), brassMat);
    shade.position.y = -0.62;
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d6a4,
      emissive: new THREE.Color(0xffd89a),
      emissiveIntensity: 0.90,
      roughness: 0.30,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)), bulbMat);
    bulb.position.y = -0.72;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd89a,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.72;
    halo.scale.set(1.26, 1.26, 1);
    lg.add(stem, shade, bulb, halo);
    group.add(lg);
    galleryLampMats.push(bulbMat);
    galleryLampHalos.push(haloMat);
  });

  // =========================================================================
  // 高层玫瑰花窗、哥特星辰彩窗、5 道宽阔金色丁达尔光柱 & 4 盏巨型吊灯
  // =========================================================================
  const roseWin = H.createRoseWindow(tracker, { radius: 2.95, theme: 'stained_rose_cathedral_violet' });
  roseWin.group.position.set(0, 12.1, -13.95);
  // 校准大教堂蓝青紫宝石彩玻自发光区间（0.72–0.92，零 #FFFFFF 过曝）+ #1E2538 放射铅条
  if (roseWin.glassMat) {
    roseWin.glassMat.color.setHex(0xc2d4ff);
    roseWin.glassMat.emissive.setHex(0x7e94ff);
    roseWin.glassMat.emissiveIntensity = 0.82;
    roseWin.glassMat.envMapIntensity = 0.44;
    roseWin.glassMat.roughness = 0.20;
    roseWin.glassMat.metalness = 0.06;
    roseWin.glassMat.needsUpdate = true;
  }
  {
    const roseCameOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.48, 0.020, 6, 56)), leadCameMat);
    roseCameOuter.position.z = -0.018;
    const roseCameMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.016, 6, 44)), leadCameMat);
    roseCameMid.position.z = -0.018;
    const roseCameSpokeGeo = tracker.geo(new THREE.BoxGeometry(0.020, 5.66, 0.014));
    for (let s = 0; s < 6; s++) {
      const sp = new THREE.Mesh(roseCameSpokeGeo, leadCameMat);
      sp.rotation.z = (s / 6) * Math.PI;
      sp.position.z = -0.018;
      roseWin.group.add(sp);
    }
    roseWin.group.add(roseCameOuter, roseCameMid);
  }
  // 柔化彩窗 35° 体积光柱柱侧与底端边缘衰减（羽化无硬筒边，通透不遮三层书海）
  function softenLibShaftFade(shaft) {
    const mat = shaft && shaft.mesh && shaft.mesh.material;
    if (!mat || typeof mat.fragmentShader !== 'string') return shaft;
    let fs = mat.fragmentShader;
    const origBot = 'float botRaw = smoothstep(0.0, 0.38, vUv.y);';
    if (fs.includes(origBot)) {
      fs = fs.replace(origBot, 'float botRaw = smoothstep(0.04, 0.56, vUv.y);').replace(
        'float botFade = botRaw * botRaw * (1.32 - 0.32 * botRaw);',
        'float botFade = pow(botRaw, 1.65);'
      );
    }
    const origEdge = 'smoothstep(0.0, 0.20, ndotv)';
    if (fs.includes(origEdge)) {
      fs = fs.replace(origEdge, 'smoothstep(0.0, 0.32, ndotv)');
    }
    if (fs !== mat.fragmentShader) {
      mat.fragmentShader = fs;
      mat.needsUpdate = true;
    }
    return shaft;
  }

  // 将玫瑰窗 35° 体积柔光柱自玫瑰彩窗物理朝前下方斜射（rx=-0.58, rz=+0.14），顶端紧贴玫瑰窗洞、柔和消散于高层书海上方零硬边
  if (roseWin.shaft && roseWin.shaft.mesh) {
    softenLibShaftFade(roseWin.shaft);
    if (roseWin.shaft.material?.uniforms?.uColor) {
      roseWin.shaft.material.uniforms.uColor.value.setHex(0xb8c8ff);
    }
    if (roseWin.shaft.material?.uniforms?.uReadability) {
      roseWin.shaft.material.uniforms.uReadability.value = 0.68;
    }
    if (roseWin.shaft.material?.uniforms?.uStreakIntensity) {
      roseWin.shaft.material.uniforms.uStreakIntensity.value = 0.72;
    }
    roseWin.shaft.mesh.position.set(0.74, -3.55, 3.05);
    roseWin.shaft.mesh.rotation.set(-0.58, 0, 0.14);
    roseWin.shaft.mesh.scale.set(0.76, 0.68, 0.76);
  }
  group.add(roseWin.group);
  updaters.push((dt, elapsed, env) => {
    const e = env || {};
    roseWin.update(elapsed, env);
    if (roseWin.glassMat) {
      roseWin.glassMat.emissiveIntensity = Math.min(0.92, Math.max(0.72, 0.74 + (e.sunFactor || 0) * 0.12 + (e.duskFactor || 0) * 0.05 + (e.lightningFlash || 0) * 0.05));
    }
    const roseShaftOp = roseWin.shaft?.mesh?.material?.uniforms?.uOpacity;
    if (roseShaftOp && typeof roseShaftOp.value === 'number') {
      roseShaftOp.value = THREE.MathUtils.clamp(
        0.128 + (e.sunFactor || 0) * 0.014 + (e.duskFactor || 0) * 0.012 - (e.nightFactor || 0) * 0.008 + (e.lightningFlash || 0) * 0.016,
        0.12,
        0.16
      );
    }
  });

  const highWinSpecs = [
    { x: -10.3, theme: 'stained_lancet_cathedral_violet', angleZ: 0.16 },
    { x: 10.3, theme: 'stained_lancet_cathedral_violet', angleZ: 0.16 },
    { x: -17.6, theme: 'stained_lancet_cathedral_violet', angleZ: 0.16 },
    { x: 17.6, theme: 'stained_lancet_cathedral_violet', angleZ: 0.16 },
  ];
  const libLancetSaddleGeo = tracker.geo(new THREE.BoxGeometry(2.34, 0.015, 0.012));
  const libLancetVertGeo = tracker.geo(new THREE.BoxGeometry(0.014, 3.68, 0.012));
  highWinSpecs.forEach((ws, idx) => {
    const gw = H.createGothicWindow(tracker, {
      width: 2.4,
      height: 4.5,
      theme: ws.theme,
      shaft: false,
      frameColor: 0xd6cbb8,
    });
    gw.group.position.set(ws.x, 12.1, -13.92);
    if (gw.glassMat) {
      gw.glassMat.color.setHex(0xc0d6ff);
      gw.glassMat.emissive.setHex(idx % 2 === 0 ? 0x729cff : 0x7e94ff);
      gw.glassMat.emissiveIntensity = 0.80;
      gw.glassMat.envMapIntensity = 0.44;
      gw.glassMat.roughness = 0.20;
      gw.glassMat.metalness = 0.06;
      gw.glassMat.needsUpdate = true;
    }
    [-1.56, -0.78, 0.0, 0.78, 1.44].forEach((cy) => {
      const bar = new THREE.Mesh(libLancetSaddleGeo, leadCameMat);
      bar.position.set(0, cy, -0.018);
      gw.group.add(bar);
    });
    [-0.58, 0.58].forEach((cx) => {
      const vBar = new THREE.Mesh(libLancetVertGeo, leadCameMat);
      vBar.position.set(cx, -0.34, -0.018);
      gw.group.add(vBar);
    });
    group.add(gw.group);
    updaters.push((dt, elapsed, env) => {
      const e = env || {};
      gw.update(elapsed, env);
      if (gw.glassMat) {
        gw.glassMat.emissiveIntensity = Math.min(0.90, Math.max(0.72, 0.74 + (e.sunFactor || 0) * 0.11 + (e.duskFactor || 0) * 0.04 + (e.lightningFlash || 0) * 0.05));
      }
    });
  });

  // 6 道 35° 物理对齐彩窗与星穹天窗体积柔光柱（4 扇后壁高彩窗 ±17.6/±10.3 + 2 道星穹天窗斜束，统一 rx=-0.58 向前下倾泻，opacity 0.12–0.16 无硬边）
  const shaftSpecs = [
    { x: -16.52, y: 7.24, z: -9.87, topR: 0.92, botR: 2.15, height: 13.6, rx: -0.58, rz: 0.16, color: 0xb8ccff, tintWeight: 0.34, isWindow: true },
    { x: -9.22, y: 7.24, z: -9.87, topR: 0.92, botR: 2.10, height: 13.6, rx: -0.58, rz: 0.16, color: 0xc2c6ff, tintWeight: 0.34, isWindow: true },
    { x: -4.60, y: 9.84, z: -4.29, topR: 0.88, botR: 1.98, height: 14.4, rx: -0.58, rz: 0.14, color: 0xffe4b2, tintWeight: 0.24, isWindow: false },
    { x: 4.80, y: 9.84, z: -4.29, topR: 0.88, botR: 1.98, height: 14.4, rx: -0.58, rz: 0.14, color: 0xffe4b2, tintWeight: 0.24, isWindow: false },
    { x: 11.38, y: 7.24, z: -9.87, topR: 0.92, botR: 2.10, height: 13.6, rx: -0.58, rz: 0.16, color: 0xc2c6ff, tintWeight: 0.34, isWindow: true },
    { x: 18.68, y: 7.24, z: -9.87, topR: 0.92, botR: 2.15, height: 13.6, rx: -0.58, rz: 0.16, color: 0xb8ccff, tintWeight: 0.34, isWindow: true },
  ];
  const heroShafts = shaftSpecs.map((sp) => {
    const sh = softenLibShaftFade(H.createVolumetricShaft(tracker, {
      topR: sp.topR,
      botR: sp.botR,
      height: sp.height,
      color: sp.color,
      opacity: 0.135,
      readabilityBoost: sp.isWindow ? 0.68 : 0.64,
      streakIntensity: 0.72,
      tintWeight: sp.tintWeight,
    }));
    sh.mesh.position.set(sp.x, sp.y, sp.z);
    sh.mesh.rotation.set(sp.rx, 0, sp.rz);
    group.add(sh.mesh);
    return sh;
  });

  // 4 盏大厅高悬鎏金烛台吊灯
  const chandeliers = [];
  [-13.5, -4.8, 4.8, 12.5].forEach((cx, idx) => {
    const ch = H.createChandelier(tracker, {
      radius: idx === 1 || idx === 2 ? 1.75 : 1.45,
      candles: 10,
      withLight: idx === 1 || idx === 2,
    });
    ch.group.position.set(cx, 11.8, -3.4);
    group.add(ch.group);
    chandeliers.push(ch);
  });

  // 大厅分层暖主光（克制中央主光强度，清晰展现中央簇柱 6 根附壁细柱的石雕明暗层次）
  const hallWarmL = new THREE.PointLight(0xffcb78, 1.85, 25, 1.55);
  hallWarmL.position.set(-11.5, 6.4, -1.8);
  const hallWarmC = new THREE.PointLight(0xffdca0, 1.35, 24, 1.6);
  hallWarmC.position.set(0, 8.2, -2.5);
  const hallWarmR = new THREE.PointLight(0xffcb78, 1.85, 25, 1.55);
  hallWarmR.position.set(13.5, 6.4, -2.2);
  group.add(hallWarmL, hallWarmC, hallWarmR);

  // =========================================================================
  // 通往钟塔的精致铸铁螺旋楼梯（x: 16.8, z: -4.2, 28级盘旋直穿16m穹顶！）
  // =========================================================================
  const spiralGroup = new THREE.Group();
  spiralGroup.position.set(16.8, 0, -4.2);

  // 底部圆石基座与入口双迎宾石阶
  const stairPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.35, 2.52, 0.22, 28)), pillarStoneMat);
  stairPlinth.position.y = 0.11;
  stairPlinth.receiveShadow = true;
  spiralGroup.add(stairPlinth);

  const entryStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.16, 0.95)), pillarStoneMat);
  entryStep.position.set(0, 0.08, 2.25);
  spiralGroup.add(entryStep);

  // 螺旋梯入口左右黄铜球顶门柱
  [-0.95, 0.95].forEach((nx) => {
    const newel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 1.45, 10)), castIronMat);
    newel.position.set(nx, 0.8, 2.15);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 12, 12)), brassMat);
    finial.position.set(nx, 1.58, 2.15);
    spiralGroup.add(newel, finial);
  });

  // 贯穿 17m 中心雕环铸铁主立柱
  const centerPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 16.6, 14)), castIronMat);
  centerPole.position.y = 8.3;
  spiralGroup.add(centerPole);
  for (let ry = 1.6; ry <= 15.2; ry += 2.2) {
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.05, 8, 16)), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = ry;
    spiralGroup.add(collar);
  }

  // 28 级真实 3D 螺旋盘升雕花踏板 + 立柱栏杆 + 连续螺旋曲线黄铜扶手
  // 起始角 -π/2 令第 1 级踏板严丝合缝朝向正前方入口迎宾石阶 (+Z)
  const stepCount = 28;
  const spiralRadius = 2.02;
  const totalHeight = 15.65;
  const totalTurns = 2.35 * Math.PI * 2;
  const startAngle = -Math.PI * 0.5;
  const handrailPoints = [];
  const treadGeo = tracker.geo(new THREE.BoxGeometry(1.88, 0.09, 0.62));
  const treadTrimGeo = tracker.geo(new THREE.BoxGeometry(1.90, 0.04, 0.06));
  const riserGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 1.12, 6));

  for (let i = 0; i < stepCount; i++) {
    const frac = i / (stepCount - 1);
    const ang = startAngle - frac * totalTurns;
    const sy = 0.32 + frac * totalHeight;
    const stepHolder = new THREE.Group();
    stepHolder.position.y = sy;
    stepHolder.rotation.y = ang;

    const tread = new THREE.Mesh(treadGeo, castIronMat);
    tread.position.set(1.06, 0, 0);
    tread.castShadow = true;
    tread.receiveShadow = true;

    const brassEdge = new THREE.Mesh(treadTrimGeo, brassMat);
    brassEdge.position.set(1.06, 0.035, 0.29);

    // 踏板下方支撑装饰肋
    const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.05, 0.08)), castIronMat);
    rib.position.set(1.02, -0.07, 0);

    // 外缘垂直立杆
    const bal = new THREE.Mesh(riserGeo, castIronMat);
    bal.position.set(spiralRadius - 0.08, 0.58, 0);
    stepHolder.add(tread, brassEdge, rib, bal);
    spiralGroup.add(stepHolder);

    // 采集平滑扶手曲线节点（世界局部坐标）
    const hx = Math.cos(-ang) * (spiralRadius - 0.08);
    const hz = Math.sin(-ang) * (spiralRadius - 0.08);
    handrailPoints.push(new THREE.Vector3(hx, sy + 1.14, hz));

    // 每 7 级在中心柱臂挂一盏温暖琥珀螺旋梯灯
    if (i === 4 || i === 11 || i === 18 || i === 24) {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.75, 0.05, 0.05)), castIronMat);
      arm.position.set(0.55, 1.65, 0);
      const orbMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xf0d6a4,
        emissive: new THREE.Color(0xffd89a),
        emissiveIntensity: 0.92,
        roughness: 0.28,
      }));
      const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 10)), orbMat);
      orb.position.set(0.9, 1.52, 0);
      const haloSp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffd89a,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      haloSp.position.set(0.9, 1.52, 0);
      haloSp.scale.set(0.92, 0.92, 1);
      stepHolder.add(arm, orb, haloSp);
    }
  }

  // 真实 3D 螺旋管状黄铜扶手
  const handrailCurve = new THREE.CatmullRomCurve3(handrailPoints);
  const handrailGeo = tracker.geo(new THREE.TubeGeometry(handrailCurve, 96, 0.052, 8, false));
  const handrailMesh = new THREE.Mesh(handrailGeo, brassMat);
  spiralGroup.add(handrailMesh);

  // 穹顶顶部钟塔圆口金环与钟塔透光柱
  const towerOpeningRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.38, 0.2, 12, 32)), brassMat);
  towerOpeningRim.rotation.x = Math.PI * 0.5;
  towerOpeningRim.position.y = 16.0;
  const towerGlowDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(2.26, 28)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffdf9a,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  towerGlowDisc.rotation.x = Math.PI * 0.5;
  towerGlowDisc.position.y = 16.12;
  spiralGroup.add(towerOpeningRim, towerGlowDisc);

  group.add(spiralGroup);

  // =========================================================================
  // 其余 5 个出口的专属精致 3D 建筑门廊
  // =========================================================================

  // A. 左侧三门：1.学院回廊主双开大门 (-23.1, 1.6) / 2.宿舍暖灯木门 (-23.1, -0.4) / 3.水系蓝纹连廊门 (-23.1, -2.1)
  function buildLeftDoorPortal(zPos, { width, height, frameCol, leafCol, style }) {
    const dg = new THREE.Group();
    dg.position.set(-23.22, 0, zPos);
    dg.rotation.y = Math.PI * 0.5;

    const fMat = tracker.mat(new THREE.MeshStandardMaterial({ color: frameCol, roughness: 0.62 }));
    const lMat = tracker.mat(new THREE.MeshStandardMaterial({ color: leafCol, roughness: 0.55 }));

    // 石拱/木拱外框
    const jambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, height, 0.42)), fMat);
    jambL.position.set(-width * 0.5 - 0.1, height * 0.5, 0.08);
    const jambR = jambL.clone();
    jambR.position.x = width * 0.5 + 0.1;
    const archCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.54, 0.16, 10, 20, Math.PI)), fMat);
    archCrown.position.set(0, height - 0.04, 0.08);
    dg.add(jambL, jambR, archCrown);

    // 门扇
    const doorBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height, 0.14)), lMat);
    doorBody.position.set(0, height * 0.5, 0.02);
    dg.add(doorBody);

    if (style === 'cloister') {
      // 双开门中缝、黄铜圆环门把与顶悬阿斯拉图书馆纹章
      const seam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, height - 0.1, 0.17)), castIronMat);
      seam.position.set(0, height * 0.5, 0.04);
      [-0.22, 0.22].forEach((hx) => {
        const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.022, 8, 16)), brassMat);
        ring.position.set(hx, 1.38, 0.14);
        dg.add(ring);
      });
      dg.add(seam);
    } else if (style === 'dorm') {
      // 宿舍暖灯门廊：暖黄磨砂透光窗格 + 铁艺小悬灯
      const warmPane = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(width * 0.64, height * 0.42)),
        tracker.mat(new THREE.MeshStandardMaterial({
          map: worldTex.windowPanes(true),
          emissiveMap: worldTex.windowPanes(true),
          emissive: new THREE.Color(0xffbe68),
          emissiveIntensity: 1.15,
          roughness: 0.25,
        }))
      );
      warmPane.position.set(0, height * 0.64, 0.11);
      // 内收贴近门拱并补锻铁灯罩、灯底铜坠、垂直吊链与门拱水平锚定铁托臂，彻底消除 36cm 浮空！
      const lanternOrb = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.13, 10, 10)),
        tracker.mat(new THREE.MeshStandardMaterial({
          color: 0xf4dca0,
          emissive: new THREE.Color(0xe5a245),
          emissiveIntensity: 0.92,
          roughness: 0.32,
          metalness: 0.05,
        }))
      );
      lanternOrb.position.set(0, height + 0.34, 0.22);
      const lanternHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.10, 8)), castIronMat);
      lanternHood.position.set(0, height + 0.48, 0.22);
      const lanternDrop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.05, 0.08, 8)), brassMat);
      lanternDrop.rotation.x = Math.PI;
      lanternDrop.position.set(0, height + 0.19, 0.22);
      const lanternChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.20, 6)), castIronMat);
      lanternChain.position.set(0, height + 0.59, 0.22);
      const lanternBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.045, 0.18)), castIronMat);
      lanternBracket.position.set(0, height + 0.64, 0.15);
      const lanternRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 12)), brassMat);
      lanternRing.position.set(0, height + 0.53, 0.22);
      dg.add(warmPane, lanternOrb, lanternHood, lanternDrop, lanternChain, lanternBracket, lanternRing);
    } else if (style === 'water') {
      // 水系教学连廊门：大教堂蓝紫彩玻璃窗棂（0.72–0.92 宝石调 + #1E2538 铅条格栅）
      const paneW = width * 0.68;
      const paneH = height * 0.52;
      const waterPane = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(paneW, paneH)),
        tracker.mat(new THREE.MeshStandardMaterial({
          map: worldTex.stainedGlass('stained_lancet_cathedral_violet'),
          emissiveMap: worldTex.stainedGlass('stained_lancet_cathedral_violet'),
          color: 0xc0d6ff,
          emissive: new THREE.Color(0x72a2ff),
          emissiveIntensity: 0.82,
          envMapIntensity: 0.44,
          roughness: 0.20,
        }))
      );
      waterPane.position.set(0, height * 0.6, 0.11);
      dg.add(waterPane);
      [-paneH * 0.25, 0, paneH * 0.25].forEach((dy) => {
        const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(paneW, 0.014, 0.012)), leadCameMat);
        bar.position.set(0, height * 0.6 + dy, 0.122);
        dg.add(bar);
      });
      const vBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, paneH, 0.012)), leadCameMat);
      vBar.position.set(0, height * 0.6, 0.122);
      dg.add(vBar);
    }

    group.add(dg);
  }

  // 西墙 3 门精确拉开净距（z = +1.85 / -0.35 / -2.35，彻底消除三门互穿！）
  buildLeftDoorPortal(1.85, { width: 1.72, height: 3.60, frameCol: 0xd6cbb8, leafCol: 0x4c2d19, style: 'cloister' });
  buildLeftDoorPortal(-0.35, { width: 1.24, height: 3.05, frameCol: 0x5c3c24, leafCol: 0x6b4328, style: 'dorm' });
  buildLeftDoorPortal(-2.35, { width: 1.24, height: 3.05, frameCol: 0xc2d5e8, leafCol: 0x2d4a66, style: 'water' });

  // B. 后侧学院食堂哥特雕花石拱门廊 (x: -6.8, z: -6.4)：
  //    进深精炼收回至 2.20m（彻底告别笨重水泥方盒、彻底脱离 z=-10.8 二层阅读吊灯穿模并拆除西侧多余方框！）
  //    外立面增设胡桃木护墙板 + 哥特盲拱附壁柱与齿饰檐口，最高点仍严格收口于 y = 4.620m < 二层底梁 4.66m！
  const cafeArch = new THREE.Group();
  cafeArch.name = 'library_refectory_portal';
  cafeArch.position.set(-6.8, 0, -6.4);

  // 厚重雕刻石拱门框（抬升 +0.05m 消除柱础穿地 -0.05m）
  const cafeGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 2.48,
    height: 4.14,
    frameWidth: 0.34,
    depth: 0.72,
    springRatio: 0.58,
    color: 0xb8ab98,
    accentColor: 0xdcb45c,
    tracery: false,
    pillarBases: false,
    withShadow: false,
  });
  cafeGothicArch.position.y = 0.05;
  if (cafeGothicArch.stoneMat) {
    cafeGothicArch.stoneMat.roughness = 0.78;
    cafeGothicArch.stoneMat.metalness = 0.04;
    cafeGothicArch.stoneMat.needsUpdate = true;
  }
  cafeArch.add(cafeGothicArch);

  // 实体门廊门槛石阶 + 进深 2.20m 精致石构前庭与多阶雕花檐口（最高点严格收口于 y = 4.620m！）
  const cafeThreshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.64, 0.08, 1.48)), plinthMarbleMat);
  cafeThreshold.position.set(0, 0.04, -0.30);
  cafeThreshold.receiveShadow = true;

  const cafeEntablature = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.68, 0.28, 2.52)), pillarStoneMat);
  cafeEntablature.position.set(0, 4.38, -0.96);
  const cafeCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.86, 0.10, 2.68)), plinthMarbleMat);
  cafeCornice.position.set(0, 4.57, -0.96); // 顶面精确 y = 4.57 + 0.05 = 4.620m
  const cafeCorniceTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.84, 0.048, 2.64)), brassMat);
  cafeCorniceTrim.position.set(0, 4.225, -0.96);
  cafeArch.add(cafeThreshold, cafeEntablature, cafeCornice, cafeCorniceTrim);

  // 檐口正面与左右侧面雕花石齿饰（消除素平盒子感）
  const cafeDentilGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.09, 0.09));
  for (let dx = -1.56; dx <= 1.56; dx += 0.26) {
    const dt = new THREE.Mesh(cafeDentilGeo, plinthMarbleMat);
    dt.position.set(dx, 4.46, 0.32);
    cafeArch.add(dt);
  }
  [-1.84, 1.84].forEach((sx) => {
    for (let dz = -2.08; dz <= 0.16; dz += 0.28) {
      const ds = new THREE.Mesh(cafeDentilGeo, plinthMarbleMat);
      ds.position.set(sx, 4.46, dz);
      cafeArch.add(ds);
    }
  });

  // 精炼 2.20m 进深前庭侧墙与封闭背墙（世界 Z ∈ [-8.62, -6.04]，彻底脱离 z=-10.8 吊灯！）
  const darkCorridorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161218,
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const darkCorridorBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d161b,
    emissive: new THREE.Color(0x3a2414),
    emissiveIntensity: 0.22,
    roughness: 0.92,
  }));
  const cafeVestibuleWallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 4.22, 2.16)), pillarStoneMat);
  cafeVestibuleWallL.position.set(-1.66, 2.11, -1.14);
  const cafeVestibuleWallR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 4.22, 2.16)), pillarStoneMat);
  cafeVestibuleWallR.position.set(1.66, 2.11, -1.14);
  const cafeVestibuleBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.50, 4.22, 0.28)), pillarStoneMat);
  cafeVestibuleBack.position.set(0, 2.11, -2.14);

  // 左右侧墙外立面：胡桃木雕花护墙板裙座 + 双联哥特壁柱 + 凹框镶板与黄铜腰线（与图书馆大厅木石建筑浑然一体！）
  [-1, 1].forEach((side) => {
    const faceX = side * 1.82;
    const wainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 1.18, 2.08)), darkOakMat);
    wainscot.position.set(faceX, 0.59, -1.14);
    const wainscotRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.075, 2.14)), oakMat);
    wainscotRail.position.set(faceX, 1.21, -1.14);
    const wainscotBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.025, 2.14)), brassMat);
    wainscotBrass.position.set(faceX, 1.26, -1.14);
    const upperFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.48, 1.56)), darkOakMat);
    upperFrame.position.set(faceX, 2.66, -1.14);
    const upperInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 2.22, 1.32)), plinthMarbleMat);
    upperInset.position.set(faceX, 2.66, -1.14);
    const sideArchTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.042, 8, 18, Math.PI)), brassMat);
    sideArchTrim.rotation.y = Math.PI * 0.5;
    sideArchTrim.position.set(faceX + side * 0.02, 3.22, -1.14);
    cafeArch.add(wainscot, wainscotRail, wainscotBrass, upperFrame, upperInset, sideArchTrim);

    // 后角附壁石柱（替代笨重方角）
    const rearPil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 4.10, 0.36)), pillarStoneMat);
    rearPil.position.set(side * 1.66, 2.05, -2.12);
    const rearPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.36, 0.46)), plinthMarbleMat);
    rearPlinth.position.set(side * 1.66, 0.18, -2.12);
    const rearCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.16, 0.44)), plinthMarbleMat);
    rearCap.position.set(side * 1.66, 4.16, -2.12);
    cafeArch.add(rearPil, rearPlinth, rearCap);
  });

  // 门洞深处暗廊内壁（匹配 2.20m 紧凑纵深）
  const darkTunnelBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.62, 4.00)), darkCorridorBackMat);
  darkTunnelBack.position.set(0, 2.04, -1.96);
  const darkTunnelSideL = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 4.00)), darkCorridorMat);
  darkTunnelSideL.rotation.y = Math.PI * 0.5;
  darkTunnelSideL.position.set(-1.28, 2.04, -1.16);
  const darkTunnelSideR = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 4.00)), darkCorridorMat);
  darkTunnelSideR.rotation.y = -Math.PI * 0.5;
  darkTunnelSideR.position.set(1.28, 2.04, -1.16);
  const darkTunnelFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.64, 1.85)), darkCorridorMat);
  darkTunnelFloor.rotation.x = -Math.PI * 0.5;
  darkTunnelFloor.position.set(0, 0.045, -1.16);
  cafeArch.add(
    cafeVestibuleWallL, cafeVestibuleWallR, cafeVestibuleBack,
    darkTunnelBack, darkTunnelSideL, darkTunnelSideR, darkTunnelFloor
  );

  // 两侧扶壁石墩与壁挂暖琥珀黄铜壁灯（柔和低光晕零过曝）
  const sconceBracketGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.28, 0.14));
  const sconceBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.09, 0.0),
    new THREE.Vector2(0.075, 0.07),
    new THREE.Vector2(0.048, 0.15),
    new THREE.Vector2(0.024, 0.19),
  ], 14));
  const sconceGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6be78,
    emissive: new THREE.Color(0xffd89a),
    emissiveIntensity: 0.42,
    roughness: 0.54,
    side: THREE.DoubleSide,
  }));
  [-1.56, 1.56].forEach((bx) => {
    const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 4.08, 0.98)), pillarStoneMat);
    buttress.position.set(bx, 2.04, -0.22);
    const bPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.36, 1.10)), plinthMarbleMat);
    bPlinth.position.set(bx, 0.18, -0.22);
    const bCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.16, 1.08)), plinthMarbleMat);
    bCap.position.set(bx, 4.16, -0.22);
    // 门柱正前黄铜壁灯
    const scMount = new THREE.Mesh(sconceBracketGeo, brassMat);
    scMount.position.set(bx * 0.90, 2.26, 0.41);
    const scBell = new THREE.Mesh(sconceBellGeo, sconceGlassMat);
    scBell.position.set(bx * 0.90, 2.30, 0.47);
    const scHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd89a,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    scHalo.position.set(bx * 0.90, 2.36, 0.50);
    scHalo.scale.set(0.62, 0.62, 1);
    cafeArch.add(buttress, bPlinth, bCap, scMount, scBell, scHalo);
  });

  // 内凹厚实双开橡木食堂大门（适配压低后的经典门亭高，退深至 z = -0.44 凸显门洞石构纵深）
  const refDoorZ = -0.44;
  [-0.60, 0.60].forEach((dx) => {
    const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 2.46, 0.14)), darkOakMat);
    leaf.position.set(dx, 1.27, refDoorZ);
    const upperInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.94, 0.165)), oakMat);
    upperInset.position.set(dx, 1.82, refDoorZ + 0.008);
    const lowerInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.86, 0.165)), oakMat);
    lowerInset.position.set(dx, 0.72, refDoorZ + 0.008);
    const handlePlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 12)), brassMat);
    handlePlate.rotation.x = Math.PI * 0.5;
    handlePlate.position.set(dx > 0 ? dx - 0.36 : dx + 0.36, 1.22, refDoorZ + 0.085);
    const pullRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.016, 8, 16)), brassMat);
    pullRing.position.set(dx > 0 ? dx - 0.36 : dx + 0.36, 1.15, refDoorZ + 0.105);
    cafeArch.add(leaf, upperInset, lowerInset, handlePlate, pullRing);

    // 上下两道锻铁门铰链装饰带
    [0.58, 2.02].forEach((hy) => {
      const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.06, 0.03)), castIronMat);
      hinge.position.set(dx + (dx > 0 ? 0.24 : -0.24), hy, refDoorZ + 0.085);
      cafeArch.add(hinge);
    });
  });
  const refCenterAstragal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 2.48, 0.18)), castIronMat);
  refCenterAstragal.position.set(0, 1.28, refDoorZ + 0.015);
  const refTransomBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.12, 0.42)), darkOakMat);
  refTransomBeam.position.set(0, 2.54, refDoorZ + 0.04);
  const refTransomGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.032, 0.45)), brassMat);
  refTransomGold.position.set(0, 2.61, refDoorZ + 0.04);
  cafeArch.add(refCenterAstragal, refTransomBeam, refTransomGold);

  // 门楣上方尖拱暖琥珀铅花透光格窗（精确拟合新内拱轮廓 y=2.60..3.80，柔和暖光不白曝）
  const transomShape = new THREE.Shape();
  transomShape.moveTo(-1.22, 2.60);
  transomShape.quadraticCurveTo(-1.22, 2.60 + 1.20 * 0.62, 0, 3.80);
  transomShape.quadraticCurveTo(1.22, 2.60 + 1.20 * 0.62, 1.22, 2.60);
  transomShape.closePath();
  const transomGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(true),
    emissiveMap: worldTex.windowPanes(true),
    color: 0xdca860,
    emissive: new THREE.Color(0xd99444),
    emissiveIntensity: 0.48,
    roughness: 0.28,
    metalness: 0.06,
  }));
  const transomGlass = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(transomShape, 20)), transomGlassMat);
  transomGlass.position.set(0, 0, refDoorZ - 0.02);
  cafeArch.add(transomGlass);

  // 铅花拱眉窗竖向细分石棂
  [-0.58, 0, 0.58].forEach((mx) => {
    const mh = mx === 0 ? 1.14 : 0.88;
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, mh, 0.10)), darkOakMat);
    mullion.position.set(mx, 2.60 + mh * 0.5, refDoorZ + 0.02);
    cafeArch.add(mullion);
  });

  group.add(cafeArch);

  // C. 右侧纪念林半玻璃花木小门 (x: 23.22, z: 1.4)
  const memDoor = new THREE.Group();
  memDoor.position.set(23.22, 0, 1.4);
  memDoor.rotation.y = -Math.PI * 0.5;
  const gardenGreenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x264b3f, roughness: 0.52, metalness: 0.24 }));
  const mFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 3.3, 0.38)), gardenGreenMat);
  mFrameL.position.set(-0.92, 1.65, 0.06);
  const mFrameR = mFrameL.clone();
  mFrameR.position.x = 0.92;
  const mArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.14, 10, 20, Math.PI)), gardenGreenMat);
  mArch.position.set(0, 3.22, 0.06);
  const mLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 1.18, 0.14)), gardenGreenMat);
  mLower.position.set(0, 0.59, 0.02);
  const mGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: memorialGlassTex,
    emissiveMap: memorialGlassTex,
    emissive: new THREE.Color(0x6ee7b7),
    emissiveIntensity: 1.15,
    roughness: 0.16,
  }));
  const mGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.58, 2.25)), mGlassMat);
  mGlass.position.set(0, 2.32, 0.06);
  // 门外透出的幽绿林光光晕
  const mHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mHalo = new THREE.Sprite(mHaloMat);
  mHalo.position.set(0, 2.2, 0.45);
  mHalo.scale.set(3.2, 3.6, 1);
  // 攀援藤叶小装饰
  const ivyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e6b48, roughness: 0.75 }));
  for (let i = 0; i < 8; i++) {
    const a = (i / 7) * Math.PI;
    const leaf = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.15, 0)), ivyMat);
    leaf.position.set(Math.cos(a) * 1.05, 3.25 + Math.sin(a) * 1.02, 0.18);
    memDoor.add(leaf);
  }
  memDoor.add(mFrameL, mFrameR, mArch, mLower, mGlass, mHalo);
  group.add(memDoor);

  // =========================================================================
  // 博德利式精雕阅览长桌、翡翠绿罩黄铜银行家台灯、3D 弧页摊开典籍与哥特雕花椅
  // =========================================================================
  const bankerLampShades = [];
  const bankerLampBulbs = [];
  const bankerLampLights = [];
  const bankerLampHalos = [];

  // 共享高精度家具几何体：银行家灯车削铜座 & 鹅颈曲臂、车花桌腿、3D 拱页古籍、哥特镂空椅背
  const lampBaseProfile = [
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.18, 0.025),
    new THREE.Vector2(0.155, 0.042),
    new THREE.Vector2(0.135, 0.068),
    new THREE.Vector2(0.088, 0.088),
    new THREE.Vector2(0.054, 0.115),
    new THREE.Vector2(0.036, 0.14),
  ];
  const lampBaseGeo = tracker.geo(new THREE.LatheGeometry(lampBaseProfile, 18));
  const lampNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.13, -0.02),
    new THREE.Vector3(0, 0.34, -0.05),
    new THREE.Vector3(0, 0.48, -0.01),
    new THREE.Vector3(0, 0.51, 0.06),
  ]);
  const lampNeckGeo = tracker.geo(new THREE.TubeGeometry(lampNeckCurve, 16, 0.019, 8, false));
  const lampShadeGeo = tracker.geo(new THREE.CylinderGeometry(0.135, 0.135, 0.36, 18, 1, true, 0, Math.PI));
  const lampInnerShadeGeo = tracker.geo(new THREE.CylinderGeometry(0.128, 0.128, 0.345, 16, 1, true, 0, Math.PI));
  const lampEndCapGeo = tracker.geo(new THREE.CircleGeometry(0.136, 14, 0, Math.PI));
  const opalInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4b682,
    emissive: new THREE.Color(0xffd89a),
    emissiveIntensity: 0.26,
    roughness: 0.56,
    metalness: 0.02,
    side: THREE.BackSide,
  }));

  function createBankerLamp(withPointLight = false) {
    const lg = new THREE.Group();
    lg.userData = { isBankerLamp: true };
    const base = new THREE.Mesh(lampBaseGeo, brassMat);
    const stem = new THREE.Mesh(lampNeckGeo, brassMat);
    const yokeBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.39, 8)), brassMat);
    yokeBar.rotation.z = Math.PI * 0.5;
    yokeBar.position.set(0, 0.47, 0.06);

    // 经典双层深翡翠珐琅玻璃罩（厚重宝石绿光泽，柔和自发光杜绝过曝泛白）
    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x064e3b,
      emissive: new THREE.Color(0x0a6b4e),
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.92,
      clearcoatRoughness: 0.10,
      side: THREE.DoubleSide,
    }));
    const shade = new THREE.Mesh(lampShadeGeo, shadeMat);
    shade.rotation.set(0, 0, Math.PI * 0.5);
    shade.position.set(0, 0.47, 0.06);
    const innerLiner = new THREE.Mesh(lampInnerShadeGeo, opalInnerMat);
    innerLiner.rotation.set(0, 0, Math.PI * 0.5);
    innerLiner.position.set(0, 0.468, 0.06);

    [-0.181, 0.181].forEach((ex) => {
      const cap = new THREE.Mesh(lampEndCapGeo, brassMat);
      cap.position.set(ex, 0.47, 0.06);
      cap.rotation.y = ex > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const knob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10)), brassMat);
      knob.rotation.z = Math.PI * 0.5;
      knob.position.set(ex + (ex > 0 ? 0.015 : -0.015), 0.47, 0.06);
      lg.add(cap, knob);
    });

    // 垂落黄铜珠链拉绳与橡果坠
    const pullChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.20, 6)), brassMat);
    pullChain.position.set(0.055, 0.34, 0.05);
    const pullAcorn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 8, 8)), brassMat);
    pullAcorn.scale.set(0.85, 1.35, 0.85);
    pullAcorn.position.set(0.055, 0.23, 0.05);

    // 柔和暖琥珀磨砂灯泡（受控自发光 <= 0.85，严防 HDR 烧白灯柱与书脊）
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8b86e,
      emissive: new THREE.Color(0xffd89a),
      emissiveIntensity: 0.78,
      roughness: 0.36,
      metalness: 0.04,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 10, 10)), bulbMat);
    bulb.position.set(0, 0.435, 0.06);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: 0xffd89a,
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.39, 0.08);
    halo.scale.set(0.72, 0.64, 1);

    lg.add(base, stem, yokeBar, shade, innerLiner, pullChain, pullAcorn, bulb, halo);
    bankerLampShades.push(shadeMat);
    bankerLampBulbs.push(bulbMat);
    bankerLampHalos.push(haloMat);

    if (withPointLight) {
      // 柔和琥珀暖光 #FFD89A，光源略前移离铜灯柱并降强防近场平方反比烧穿金属高光与邻近书脊
      const pl = new THREE.PointLight(0xffd89a, 0.68, 7.2, 1.25);
      pl.position.set(0, 0.30, 0.22);
      lg.add(pl);
      bankerLampLights.push(pl);
    }
    return lg;
  }

  // 车花阅览桌腿（LatheGeometry）
  const tableLegProfile = [
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.072, 0.07),
    new THREE.Vector2(0.048, 0.14),
    new THREE.Vector2(0.068, 0.28),
    new THREE.Vector2(0.078, 0.39),
    new THREE.Vector2(0.052, 0.54),
    new THREE.Vector2(0.064, 0.68),
    new THREE.Vector2(0.074, 0.78),
  ];
  const tableLegGeo = tracker.geo(new THREE.LatheGeometry(tableLegProfile, 12));

  // 精雕椅前腿（LatheGeometry）与哥特尖拱镂空背板（ExtrudeGeometry）
  const chairLegProfile = [
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.028, 0.10),
    new THREE.Vector2(0.036, 0.22),
    new THREE.Vector2(0.024, 0.33),
    new THREE.Vector2(0.034, 0.42),
    new THREE.Vector2(0.034, 0.45),
  ];
  const chairLegGeo = tracker.geo(new THREE.LatheGeometry(chairLegProfile, 10));

  const gothicSplatShape = new THREE.Shape();
  gothicSplatShape.moveTo(-0.18, 0);
  gothicSplatShape.lineTo(-0.18, 0.44);
  gothicSplatShape.quadraticCurveTo(-0.16, 0.60, 0, 0.65);
  gothicSplatShape.quadraticCurveTo(0.16, 0.60, 0.18, 0.44);
  gothicSplatShape.lineTo(0.18, 0);
  gothicSplatShape.closePath();
  const splatHoleL = new THREE.Path();
  splatHoleL.moveTo(-0.11, 0.10);
  splatHoleL.lineTo(-0.11, 0.38);
  splatHoleL.quadraticCurveTo(-0.07, 0.48, -0.025, 0.38);
  splatHoleL.lineTo(-0.025, 0.10);
  splatHoleL.closePath();
  const splatHoleR = new THREE.Path();
  splatHoleR.moveTo(0.025, 0.10);
  splatHoleR.lineTo(0.025, 0.38);
  splatHoleR.quadraticCurveTo(0.07, 0.48, 0.11, 0.38);
  splatHoleR.lineTo(0.11, 0.10);
  splatHoleR.closePath();
  const splatOculus = new THREE.Path();
  splatOculus.absarc(0, 0.50, 0.048, 0, Math.PI * 2, false);
  gothicSplatShape.holes.push(splatHoleL, splatHoleR, splatOculus);

  const chairSplatGeo = tracker.geo(new THREE.ExtrudeGeometry(gothicSplatShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  chairSplatGeo.translate(0, 0, -0.018);

  // 3D 弧页摊开古籍几何体（左右双拱页真实隆起，告别平面纸片！）
  const openPageGeo = tracker.geo(new THREE.PlaneGeometry(0.50, 0.34, 16, 2));
  openPageGeo.rotateX(-Math.PI * 0.5);
  {
    const pos = openPageGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const u = Math.min(1, Math.abs(x) / 0.25);
      // 书脊中缝凹陷，向左右中段优雅拱起再微收落于封面
      const archY = Math.sin(u * Math.PI) * 0.044 + u * 0.008;
      pos.setY(i, archY);
    }
    pos.needsUpdate = true;
    openPageGeo.computeVertexNormals();
  }
  const openBookMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: grimoireTex,
    roughness: 0.76,
    side: THREE.DoubleSide,
  }));
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.72 }));
  const chairUpholsteryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.84 }));
  const bookCoverColors = [0x7f1d1d, 0x1e3a8a, 0x14532d, 0x581c87];
  const bookCoverMats = bookCoverColors.map((col) => tracker.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.62 })));

  function createOpenArchedTome(coverMatIdx = 0) {
    const bg = new THREE.Group();
    const coverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.018, 0.36)), bookCoverMats[coverMatIdx % bookCoverMats.length]);
    coverL.position.set(-0.135, 0.012, 0);
    coverL.rotation.z = 0.05;
    const coverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.018, 0.36)), bookCoverMats[coverMatIdx % bookCoverMats.length]);
    coverR.position.set(0.135, 0.012, 0);
    coverR.rotation.z = -0.05;
    const pageBlockL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.23, 0.028, 0.33)), parchmentMat);
    pageBlockL.position.set(-0.125, 0.032, 0);
    const pageBlockR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.23, 0.028, 0.33)), parchmentMat);
    pageBlockR.position.set(0.125, 0.032, 0);
    const pages = new THREE.Mesh(openPageGeo, openBookMat);
    pages.position.set(0, 0.044, 0);
    // 垂落书脊酒红丝带书签
    const ribbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.008, 0.24)), ribbonMat);
    ribbon.position.set(0.01, 0.046, 0.14);
    ribbon.rotation.y = 0.14;
    bg.add(coverL, coverR, pageBlockL, pageBlockR, pages, ribbon);
    return bg;
  }

  function createCarvedReadingChair(cushionColor = null) {
    const ch = new THREE.Group();
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.49, 0.055, 0.47)), carvedBalusterMat);
    seat.position.y = 0.48;
    const padMat = cushionColor
      ? tracker.mat(new THREE.MeshStandardMaterial({ color: cushionColor, roughness: 0.82 }))
      : chairUpholsteryMat;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.045, 0.40)), padMat);
    cushion.position.y = 0.52;

    // 哥特尖拱镂空椅背 + 双侧车花背柱 + 黄铜球顶饰
    const splat = new THREE.Mesh(chairSplatGeo, darkOakMat);
    splat.position.set(0, 0.50, -0.205);
    [-0.20, 0.20].forEach((ux) => {
      const upright = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.68, 8)), darkOakMat);
      upright.position.set(ux, 0.83, -0.205);
      const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), brassMat);
      finial.scale.set(0.85, 1.3, 0.85);
      finial.position.set(ux, 1.195, -0.205);
      ch.add(upright, finial);
    });

    // 车花四腿 + 黄铜足套 + 底部 H 形稳定拉撑
    const chairFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.022, 0.055, 8));
    [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([clx, clz]) => {
      const cl = new THREE.Mesh(chairLegGeo, darkOakMat);
      cl.position.set(clx, 0, clz);
      cl.scale.set(1.06, 1.07, 1.06);
      const cf = new THREE.Mesh(chairFerruleGeo, brassMat);
      cf.position.set(clx, 0.028, clz);
      ch.add(cl, cf);
    });
    const stretcherL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6)), darkOakMat);
    stretcherL.rotation.x = Math.PI * 0.5;
    stretcherL.position.set(-0.19, 0.15, 0);
    const stretcherR = stretcherL.clone();
    stretcherR.position.x = 0.19;
    const stretcherC = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.38, 6)), darkOakMat);
    stretcherC.rotation.z = Math.PI * 0.5;
    stretcherC.position.set(0, 0.15, 0);

    ch.add(seat, cushion, splat, stretcherL, stretcherR, stretcherC);
    return ch;
  }

  function buildReadingTable(x, z, { length = 4.2, depth = 1.2, lamps = 2, withLight = false, frontLow = false } = {}) {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    // 协调 1.65m 主角尺度：标准学院长阅览桌 h = 0.86（桌面 0.925），前排低桌 h = 0.82（桌面 0.885）
    const h = frontLow ? 0.82 : 0.86;

    // 多阶倒角橡木桌面 + 围裙框 + 四角黄铜护角 + 细黄铜嵌边
    const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length, 0.075, depth)), darkOakMat);
    top.position.y = h;
    top.castShadow = true;
    top.receiveShadow = true;
    const topBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length + 0.08, 0.036, depth + 0.08)), oakMat);
    topBevel.position.y = h + 0.04;
    const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.24, 0.12, depth - 0.20)), darkOakMat);
    apron.position.y = h - 0.08;
    const apronBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.20, 0.018, depth - 0.16)), brassMat);
    apronBrass.position.y = h - 0.135;
    const brassEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length + 0.09, 0.016, depth + 0.09)), brassMat);
    brassEdge.position.y = h + 0.042;
    tg.add(top, topBevel, apron, apronBrass, brassEdge);

    // 四角雕花黄铜护角
    const tClaspGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.095, 0.11));
    [[-length * 0.5, -depth * 0.5], [length * 0.5, -depth * 0.5], [-length * 0.5, depth * 0.5], [length * 0.5, depth * 0.5]].forEach(([kx, kz]) => {
      const kc = new THREE.Mesh(tClaspGeo, brassMat);
      kc.position.set(kx, h + 0.02, kz);
      tg.add(kc);
    });

    // 桌面深翡翠绿皮革书写垫
    const blotter = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(length - 0.36, 0.016, depth - 0.28)),
      emeraldLeatherMat
    );
    blotter.position.y = h + 0.062;
    tg.add(blotter);

    // 四角车花木桌腿（LatheGeometry 饱满学院比例）与底部 H 型横撑
    const legScaleY = h / 0.78;
    [
      [-length * 0.43, -depth * 0.37],
      [length * 0.43, -depth * 0.37],
      [-length * 0.43, depth * 0.37],
      [length * 0.43, depth * 0.37],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(tableLegGeo, darkOakMat);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1.08, legScaleY, 1.08);
      const footBrass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.082, 0.060, 12)), brassMat);
      footBrass.position.set(lx, 0.030, lz);
      tg.add(leg, footBrass);
    });
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.86, 0.068, 0.085)), darkOakMat);
    stretcher.position.y = 0.20;
    [-length * 0.43, length * 0.43].forEach((sx) => {
      const crossBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.068, depth * 0.76)), darkOakMat);
      crossBar.position.set(sx, 0.20, 0);
      tg.add(crossBar);
    });
    tg.add(stretcher);

    // 翡翠绿罩黄铜银行家台灯（靠后沿中线排布，前侧敞开留给摊开古籍与墨水羽笔零互穿）
    const lampZ = frontLow ? -0.14 : -0.08;
    for (let i = 0; i < lamps; i++) {
      const lx = lamps === 1 ? 0 : (i === 0 ? -length * 0.28 : length * 0.28);
      const lamp = createBankerLamp(withLight && i === 0);
      lamp.position.set(lx, h + 0.064, lampZ);
      tg.add(lamp);
    }

    // 桌面精装典籍叠摞（左右错落排布，严密避开左右银行家台灯与翻开典籍）
    [-length * 0.14, length * 0.42].forEach((bx, bi) => {
      const bz = bi === 0 ? (frontLow ? 0.16 : 0.24) : (frontLow ? 0.18 : -0.22);
      for (let k = 0; k < 3; k++) {
        const bkG = new THREE.Group();
        const bk = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.32, 0.054, 0.24)),
          bookCoverMats[(bi * 2 + k) % bookCoverMats.length]
        );
        const pageEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.29, 0.044, 0.22)), parchmentMat);
        pageEdge.position.x = 0.018;
        const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.056, 0.244)), brassMat);
        goldBand.position.x = -0.152;
        bkG.add(bk, pageEdge, goldBand);
        bkG.position.set(bx, h + 0.095 + k * 0.055, bz);
        bkG.rotation.y = (k - 1) * 0.13;
        tg.add(bkG);
      }
    });

    // 3D 弧页摊开古籍（主摊开典籍 + 若长桌够宽再加 1 册斜放典籍与墨水羽笔，严密零叠压）
    const openTome = createOpenArchedTome(0);
    openTome.position.set(length * 0.08, h + 0.068, frontLow ? 0.12 : 0.14);
    openTome.rotation.y = -0.08;
    tg.add(openTome);

    if (length > 3.5) {
      const openTome2 = createOpenArchedTome(1);
      openTome2.scale.setScalar(0.86);
      openTome2.position.set(-length * 0.39, h + 0.068, 0.32);
      openTome2.rotation.y = 0.24;
      tg.add(openTome2);
    }

    // 黄铜墨水瓶与羽毛笔（外移至前右空位，零穿右台灯灯座）
    const inkZ = frontLow ? 0.25 : 0.28;
    const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 0.055, 10)), brassMat);
    inkwell.position.set(length * 0.20, h + 0.095, inkZ);
    const deskQuill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, 0.26, 6)), parchmentMat);
    deskQuill.position.set(length * 0.21, h + 0.19, inkZ);
    deskQuill.rotation.set(0.18, 0.2, -0.42);
    tg.add(inkwell, deskQuill);

    // 精雕哥特高背阅览椅（中景桌配前后椅，前排低桌只放后侧避免遮挡视角）
    const chairXs = length > 3.6 ? [-1.25, 0, 1.25] : [-0.85, 0.85];
    chairXs.forEach((cx, ci) => {
      const sides = frontLow ? [-depth * 0.72] : [-depth * 0.72, depth * 0.72];
      sides.forEach((cz) => {
        const ch = createCarvedReadingChair();
        ch.position.set(cx, 0, cz);
        ch.rotation.y = (cz < 0 ? 0 : Math.PI) + (ci % 2 === 0 ? 0.05 : -0.05);
        tg.add(ch);
      });
    });

    group.add(tg);
  }

  // 中景两张宏伟阅读长桌（畅通留出食堂拱门通道 x=-6.8）+ 左前复古绿罩台灯互动桌（静读北沿，桌前走道彻底敞开不压交互环）
  buildReadingTable(-12.6, -6.8, { length: 3.9, depth: 1.22, lamps: 2, withLight: true });
  buildReadingTable(4.2, -6.6, { length: 4.3, depth: 1.25, lamps: 2, withLight: true });
  buildReadingTable(-3.6, -2.25, { length: 2.95, depth: 0.88, lamps: 2, withLight: true, frontLow: true });

  // 精工机械浑天仪核心几何构造器：倒角刻度齿环（Notched Degree Ring）+ 倒角镂空啮合齿轮（Beveled Gear）
  function buildNotchedDegreeRingGeo({ outerR = 0.34, innerR = 0.295, depth = 0.022, notches = 24, notchLen = 0.016, bevel = 0.004 } = {}) {
    const sh = new THREE.Shape();
    const step = (Math.PI * 2) / notches;
    const majorEvery = Math.max(1, Math.round(notches / 4));
    for (let i = 0; i < notches; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.28;
      const a2 = a0 + step * 0.36;
      const a3 = a0 + step * 0.64;
      const a4 = a0 + step * 0.72;
      const tipR = outerR + (i % majorEvery === 0 ? notchLen * 1.45 : notchLen);
      const pts = [
        [Math.cos(a0) * outerR, Math.sin(a0) * outerR],
        [Math.cos(a1) * outerR, Math.sin(a1) * outerR],
        [Math.cos(a2) * tipR, Math.sin(a2) * tipR],
        [Math.cos(a3) * tipR, Math.sin(a3) * tipR],
        [Math.cos(a4) * outerR, Math.sin(a4) * outerR],
      ];
      for (let k = 0; k < pts.length; k++) {
        if (i === 0 && k === 0) sh.moveTo(pts[k][0], pts[k][1]);
        else sh.lineTo(pts[k][0], pts[k][1]);
      }
    }
    sh.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, Math.max(0.02, innerR), 0, Math.PI * 2, true);
    sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2,
      curveSegments: 28,
    });
    geo.translate(0, 0, -depth * 0.5);
    return tracker.geo(geo);
  }

  function buildBeveledGearGeo({ pitchR = 0.20, teeth = 18, toothDepth = 0.024, thickness = 0.020, boreR = 0.028, cutouts = 5, bevel = 0.004 } = {}) {
    const sh = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;
    const rRoot = Math.max(boreR + 0.02, pitchR - toothDepth * 0.55);
    const rTip = pitchR + toothDepth * 0.45;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.34;
      const a3 = a0 + step * 0.66;
      const a4 = a0 + step * 0.78;
      const pts = [
        [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
        [Math.cos(a1) * rRoot, Math.sin(a1) * rRoot],
        [Math.cos(a2) * rTip, Math.sin(a2) * rTip],
        [Math.cos(a3) * rTip, Math.sin(a3) * rTip],
        [Math.cos(a4) * rRoot, Math.sin(a4) * rRoot],
      ];
      for (let k = 0; k < pts.length; k++) {
        if (i === 0 && k === 0) sh.moveTo(pts[k][0], pts[k][1]);
        else sh.lineTo(pts[k][0], pts[k][1]);
      }
    }
    sh.closePath();
    if (boreR > 0.006) {
      const bore = new THREE.Path();
      bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
      sh.holes.push(bore);
    }
    if (cutouts >= 3) {
      const midR = (boreR + rRoot) * 0.52;
      const maxHoleR = Math.min((rRoot - boreR) * 0.26, midR * Math.sin(Math.PI / cutouts) * 0.62);
      if (maxHoleR >= 0.012) {
        for (let c = 0; c < cutouts; c++) {
          const ca = (c / cutouts) * Math.PI * 2;
          const ch = new THREE.Path();
          ch.absarc(Math.cos(ca) * midR, Math.sin(ca) * midR, maxHoleR, 0, Math.PI * 2, true);
          sh.holes.push(ch);
        }
      }
    }
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2,
      curveSegments: 16,
    });
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(0, -thickness * 0.5, 0);
    return tracker.geo(geo);
  }

  // 2 座精雕双色拉丝古铜黄铜 (#B8964E) × 深蓝淬火精钢 (#232D3F) 刻度齿环机械浑天仪落地摆件
  const armillaryPedMarbleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.36, 0.06),
    new THREE.Vector2(0.31, 0.11),
    new THREE.Vector2(0.28, 0.18),
    new THREE.Vector2(0.23, 0.22),
  ], 32));
  const armillaryPedWoodGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.23, 0.22),
    new THREE.Vector2(0.22, 0.34),
    new THREE.Vector2(0.155, 0.48),
    new THREE.Vector2(0.145, 0.78),
    new THREE.Vector2(0.19, 0.90),
    new THREE.Vector2(0.24, 1.00),
    new THREE.Vector2(0.27, 1.08),
  ], 32));
  const armillaryCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.18, 0.042),
    new THREE.Vector2(0.10, 0.085),
    new THREE.Vector2(0.068, 0.13),
  ], 24));
  const armillaryCradlePts = [];
  for (let k = 0; k <= 20; k++) {
    const a = -Math.PI * 0.5 + (k / 20) * Math.PI;
    armillaryCradlePts.push(new THREE.Vector3(Math.cos(a) * 0.415, Math.sin(a) * 0.415, 0));
  }
  const armillaryCradleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(armillaryCradlePts), 24, 0.017, 8, false));
  const armillaryScrollGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 1.16, 0),
    new THREE.Vector3(0.22, 1.25, 0),
    new THREE.Vector3(0.37, 1.39, 0),
    new THREE.Vector3(0.415, 1.58, 0),
  ]), 14, 0.014, 8, false));
  const floorHorizonNotchedGeo = buildNotchedDegreeRingGeo({ outerR: 0.415, innerR: 0.372, depth: 0.022, notches: 32, notchLen: 0.016, bevel: 0.004 });
  const floorMeridianBrassGeo = buildNotchedDegreeRingGeo({ outerR: 0.355, innerR: 0.316, depth: 0.020, notches: 28, notchLen: 0.015, bevel: 0.004 });
  const floorEclipticSteelGeo = buildNotchedDegreeRingGeo({ outerR: 0.305, innerR: 0.270, depth: 0.018, notches: 24, notchLen: 0.014, bevel: 0.0035 });
  const floorInnerBrassGeo = buildNotchedDegreeRingGeo({ outerR: 0.252, innerR: 0.224, depth: 0.014, notches: 20, notchLen: 0.011, bevel: 0.003 });
  const floorMasterGearGeo = buildBeveledGearGeo({ pitchR: 0.235, teeth: 22, toothDepth: 0.024, thickness: 0.022, boreR: 0.044, cutouts: 6, bevel: 0.004 });
  const floorPinionGearGeo = buildBeveledGearGeo({ pitchR: 0.098, teeth: 10, toothDepth: 0.022, thickness: 0.024, boreR: 0.022, cutouts: 0, bevel: 0.0035 });
  const hexBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 6));
  const orbitWireGeo = tracker.geo(new THREE.TorusGeometry(0.185, 0.0045, 6, 32));
  const planetoidGeo = tracker.geo(new THREE.SphereGeometry(0.020, 12, 10));
  const coreCageGeo = tracker.geo(new THREE.IcosahedronGeometry(0.125, 0));
  const sapphireCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.62,
    roughness: 0.10,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.86,
  }));
  const sapphireInnerMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbbe5ff }));
  const cageWireMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x28426b,
    emissive: new THREE.Color(0x132644),
    emissiveIntensity: 0.20,
    roughness: 0.29,
    metalness: 0.84,
    envMapIntensity: 1.42,
    wireframe: true,
  }));

  // 2 座落地天球仪摆入宽阔建筑翼廊位（[-7.65, -2.55] 与 [9.35, -5.85]，与全部桌椅台灯书架保持 >= 1.8m 净空）
  const armillarySpheres = [];
  [[-7.65, -2.55], [9.35, -5.85]].forEach(([gx, gz], gi) => {
    const ag = new THREE.Group();
    ag.position.set(gx, 0, gz);

    const mBase = new THREE.Mesh(armillaryPedMarbleGeo, plinthMarbleMat);
    const wBody = new THREE.Mesh(armillaryPedWoodGeo, darkOakMat);
    const collar1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.016, 8, 32)), antiqueBrassMat);
    collar1.rotation.x = Math.PI * 0.5;
    collar1.position.y = 0.23;
    const collar2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.272, 0.02, 8, 32)), bluedSteelMat);
    collar2.rotation.x = Math.PI * 0.5;
    collar2.position.y = 1.08;
    const cup = new THREE.Mesh(armillaryCupGeo, antiqueBrassMat);
    cup.position.y = 1.08;

    // 底座精工倒角啮合齿轮组（古铜镂空主齿盘 + 3 枚淬火蓝钢啮合行星小齿轮 + 蓝钢中轴套 + 6 枚六角铜螺栓）
    const gearDeck = new THREE.Group();
    gearDeck.position.y = 1.115;
    const masterGear = new THREE.Mesh(floorMasterGearGeo, antiqueBrassMat);
    const hubSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.054, 0.14, 16)), bluedSteelMat);
    hubSleeve.position.y = 0.04;
    gearDeck.add(masterGear, hubSleeve);
    const pinions = [];
    for (let p = 0; p < 3; p++) {
      const pa = (p / 3) * Math.PI * 2 + 0.35;
      const dist = 0.235 + 0.098 - 0.008;
      const pinion = new THREE.Mesh(floorPinionGearGeo, p % 2 === 0 ? bluedSteelMat : antiqueBrassMat);
      pinion.position.set(Math.cos(pa) * dist * 0.78, 0.018, Math.sin(pa) * dist * 0.78);
      const pinAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.044, 10)), bluedSteelMat);
      pinAxle.position.copy(pinion.position);
      gearDeck.add(pinion, pinAxle);
      pinions.push(pinion);
    }
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(hexBoltGeo, antiqueBrassMat);
      bolt.position.set(Math.cos(ba) * 0.255, -0.02, Math.sin(ba) * 0.255);
      gearDeck.add(bolt);
    }
    ag.add(gearDeck);

    // 实体拉丝古铜倒角刻度地平圈与 4 根深蓝淬火精钢弧形托臂
    const horizonRing = new THREE.Mesh(floorHorizonNotchedGeo, antiqueBrassMat);
    horizonRing.rotation.x = Math.PI * 0.5;
    horizonRing.position.y = 1.58;
    for (let s = 0; s < 4; s++) {
      const arm = new THREE.Mesh(armillaryScrollGeo, s % 2 === 0 ? bluedSteelMat : antiqueBrassMat);
      arm.rotation.y = (s / 4) * Math.PI * 2;
      ag.add(arm);
    }

    // 深蓝淬火精钢半圆经线托弧与拉丝古铜极轴杆
    const cradleMount = new THREE.Group();
    cradleMount.position.y = 1.58;
    cradleMount.rotation.z = gi === 0 ? 0.24 : -0.24;
    const cradleArc = new THREE.Mesh(armillaryCradleGeo, bluedSteelMat);
    const polarAxis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.88, 10)), antiqueBrassMat);
    const poleFinialTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.085, 10)), antiqueBrassMat);
    poleFinialTop.position.y = 0.46;
    const poleSocketBot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 10, 10)), bluedSteelMat);
    poleSocketBot.position.y = -0.415;
    cradleMount.add(cradleArc, polarAxis, poleFinialTop, poleSocketBot);

    // 双色刻度齿环天球核心（古铜主刻度子午环 + 蓝钢黄道刻度齿环 + 古铜赤道细刻度环 + 蓝钢几何晶笼 + 游星细轨）
    const sphereCore = new THREE.Group();
    const r1 = new THREE.Mesh(floorMeridianBrassGeo, antiqueBrassMat);
    const r2 = new THREE.Mesh(floorEclipticSteelGeo, bluedSteelMat);
    r2.rotation.y = Math.PI * 0.5;
    r2.rotation.x = 0.38;
    const r3 = new THREE.Mesh(floorInnerBrassGeo, antiqueBrassMat);
    r3.rotation.x = Math.PI * 0.5;
    const orbitWire = new THREE.Mesh(orbitWireGeo, antiqueBrassMat);
    orbitWire.rotation.x = Math.PI * 0.44;
    orbitWire.rotation.y = 0.42;
    const planetA = new THREE.Mesh(planetoidGeo, antiqueBrassMat);
    planetA.position.set(0.185, 0, 0);
    const planetB = new THREE.Mesh(planetoidGeo, bluedSteelMat);
    planetB.scale.setScalar(0.76);
    planetB.position.set(-0.13, 0.13, 0);
    orbitWire.add(planetA, planetB);
    const sapphire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.105, 0)), sapphireCoreMat);
    const sapInner = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), sapphireInnerMat);
    const coreCage = new THREE.Mesh(coreCageGeo, cageWireMat);
    sphereCore.add(r1, r2, r3, orbitWire, sapphire, sapInner, coreCage);
    cradleMount.add(sphereCore);

    ag.add(mBase, wBody, collar1, collar2, cup, horizonRing, cradleMount);
    group.add(ag);
    armillarySpheres.push({ core: sphereCore, r2, masterGear, pinions, orbitWire, dir: gi === 0 ? 1 : -1 });
  });
  updaters.push((dt, elapsed) => {
    for (const a of armillarySpheres) {
      a.core.rotation.y = elapsed * 0.34 * a.dir;
      a.r2.rotation.z = Math.sin(elapsed * 0.42) * 0.24;
      a.orbitWire.rotation.z = -elapsed * 0.65 * a.dir;
      a.masterGear.rotation.y = elapsed * 0.28 * a.dir;
      for (let i = 0; i < a.pinions.length; i++) {
        a.pinions[i].rotation.y = -elapsed * 0.28 * (22 / 10) * a.dir;
      }
    }
  });

  // =========================================================================
  // 创意亮点② 场景实体：希尔维亚与诺艾儿的「靠墙双人据点桌」(x: -11.5, z: -2.6)
  // =========================================================================
  const duoGroup = new THREE.Group();
  duoGroup.position.set(-11.5, 0, -2.6);

  // 背后专属暖光转角书架与 1.60m 室内凹槽黄铜百褶丝绸落地阅读灯（彻底替代 2.45m 室外黑铁街灯）
  const cornerShelf = createVariedBookshelf(811, { width: 2.55, height: 3.9, depth: 0.62 });
  cornerShelf.position.set(0, 0, -1.28);

  const cornerParlorLamp = new THREE.Group();
  cornerParlorLamp.position.set(-1.42, 0, -0.62);
  const cpFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.19, 0.20, 0.026, 24)), darkOakMat);
  cpFoot.position.y = 0.013;
  const cpBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.145, 0.045),
    new THREE.Vector2(0.105, 0.085),
    new THREE.Vector2(0.055, 0.135),
    new THREE.Vector2(0.032, 0.18),
  ], 24)), brassMat);
  cpBase.position.y = 0.025;
  const cpShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.021, 0.025, 1.08, 12)), brassMat);
  cpShaft.position.y = 0.72;
  const cpFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.006, 0.96, 6));
  for (let f = 0; f < 6; f++) {
    const fa = (f / 6) * Math.PI * 2;
    const fl = new THREE.Mesh(cpFluteGeo, darkOakMat);
    fl.position.set(Math.cos(fa) * 0.022, 0.70, Math.sin(fa) * 0.022);
    cornerParlorLamp.add(fl);
  }
  const cpKnop = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.046, 0.04),
    new THREE.Vector2(0.050, 0.075),
    new THREE.Vector2(0.034, 0.11),
    new THREE.Vector2(0.024, 0.135),
  ], 18)), brassMat);
  cpKnop.position.y = 0.66;
  const cpShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.214, 0.095),
    new THREE.Vector2(0.17, 0.215),
    new THREE.Vector2(0.112, 0.315),
  ], 32));
  {
    const sp = cpShadeGeo.attributes.position;
    for (let vi = 0; vi < sp.count; vi++) {
      const vx = sp.getX(vi);
      const vz = sp.getZ(vi);
      if (Math.hypot(vx, vz) > 0.01) {
        const pleat = 1.0 + Math.sin(Math.atan2(vz, vx) * 24) * 0.025;
        sp.setX(vi, vx * pleat);
        sp.setZ(vi, vz * pleat);
      }
    }
    sp.needsUpdate = true;
    cpShadeGeo.computeVertexNormals();
  }
  const cpShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3b870,
    emissive: new THREE.Color(0xc27220),
    emissiveIntensity: 0.44,
    roughness: 0.74,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const cpShade = new THREE.Mesh(cpShadeGeo, cpShadeMat);
  cpShade.position.y = 1.19;
  const cpTrimBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.0085, 6, 28)), brassMat);
  cpTrimBot.rotation.x = Math.PI * 0.5;
  cpTrimBot.position.y = 1.19;
  const cpTrimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.0075, 6, 24)), brassMat);
  cpTrimTop.rotation.x = Math.PI * 0.5;
  cpTrimTop.position.y = 1.505;
  const cpFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.095, 12)), brassMat);
  cpFinial.position.y = 1.552; // 顶部精确 1.60m
  const cpHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd89a,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const cpHalo = new THREE.Sprite(cpHaloMat);
  cpHalo.position.y = 1.32;
  cpHalo.scale.set(0.68, 0.64, 1);
  cornerParlorLamp.add(cpFoot, cpBase, cpShaft, cpKnop, cpShade, cpTrimBot, cpTrimTop, cpFinial, cpHalo);
  updaters.push((dt, elapsed, env) => {
    const dusk = env?.duskFactor ?? 0.8;
    const night = env?.nightFactor ?? 0.2;
    const fl = 0.95 + 0.05 * Math.sin(elapsed * 4.2 + 0.9);
    const lv = (0.82 + dusk * 0.22 + night * 0.30) * fl;
    cpShadeMat.emissiveIntensity = Math.min(0.48, 0.34 * lv);
    cpHaloMat.opacity = Math.min(0.18, 0.12 * lv);
  });
  duoGroup.add(cornerShelf, cornerParlorLamp);

  // 圆润胡桃木双人书桌（四角黄铜护角 + 围裙框 + 饱满车花木腿）
  const duoTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.08, 1.12)), oakMat);
  duoTop.position.y = 0.78;
  duoTop.castShadow = true;
  duoTop.receiveShadow = true;
  const duoApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.11, 0.94)), darkOakMat);
  duoApron.position.y = 0.685;
  const duoBrassTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.17, 0.016, 1.14)), brassMat);
  duoBrassTrim.position.y = 0.75;
  duoGroup.add(duoTop, duoApron, duoBrassTrim);
  [[-1.06, -0.55], [1.06, -0.55], [-1.06, 0.55], [1.06, 0.55]].forEach(([kx, kz]) => {
    const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.088, 0.085)), brassMat);
    clasp.position.set(kx, 0.78, kz);
    duoGroup.add(clasp);
  });
  // 淡米色蕾丝桌旗
  const tableRunner = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.75, 0.015, 0.42)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf6eedc, roughness: 0.85 }))
  );
  tableRunner.position.y = 0.825;
  duoGroup.add(tableRunner);

  [[-0.92, -0.44], [0.92, -0.44], [-0.92, 0.44], [0.92, 0.44]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tableLegGeo, darkOakMat);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.84, 1.0, 0.84);
    const sabot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.062, 0.052, 10)), brassMat);
    sabot.position.set(lx, 0.026, lz);
    duoGroup.add(leg, sabot);
  });

  // 两把温馨精雕双人靠背软垫椅（希尔维亚冰蓝坐垫 + 诺艾儿柔粉暖坐垫）
  [
    { x: -0.58, z: 0.66, cushion: 0x60a5fa, rotY: Math.PI + 0.14 },
    { x: 0.58, z: 0.66, cushion: 0xf9a8d4, rotY: Math.PI - 0.14 },
  ].forEach((cs) => {
    const ch = createCarvedReadingChair(cs.cushion);
    ch.position.set(cs.x, 0, cs.z);
    ch.rotation.y = cs.rotY;
    duoGroup.add(ch);
  });

  // 两只白瓷金边红茶杯（写实 14cm 直径茶碟 r=0.070 + 精致细柄茶杯 + 琥珀红茶液面）
  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.12,
    clearcoat: 1.0,
  }));
  const teaLiquidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.35,
    roughness: 0.16,
  }));
  const teaGlowHalos = [];
  const cupCoords = [[-0.48, 0.14], [0.46, 0.16]];
  cupCoords.forEach(([cx, cz]) => {
    const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.070, 0.048, 0.012, 16)), porcelainMat);
    saucer.position.set(cx, 0.831, cz);
    const saucerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.069, 0.0028, 6, 18)), brassMat);
    saucerRim.rotation.x = Math.PI * 0.5;
    saucerRim.position.set(cx, 0.837, cz);
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.032, 0.068, 16)), porcelainMat);
    cup.position.set(cx, 0.870, cz);
    const cupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.0025, 6, 18)), brassMat);
    cupRim.rotation.x = Math.PI * 0.5;
    cupRim.position.set(cx, 0.904, cz);
    const cupHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.020, 0.004, 6, 12, Math.PI)), porcelainMat);
    cupHandle.rotation.z = -Math.PI * 0.5;
    cupHandle.position.set(cx + 0.044, 0.874, cz);
    const tea = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.040, 14)), teaLiquidMat);
    tea.rotation.x = -Math.PI * 0.5;
    tea.position.set(cx, 0.896, cz);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd580,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(cx, 0.92, cz);
    halo.scale.set(0.56, 0.56, 1);
    duoGroup.add(saucer, saucerRim, cup, cupRim, cupHandle, tea, halo);
    teaGlowHalos.push(haloMat);
  });

  // 一小碟黄油曲奇（4 块，匹配写实茶碟尺度）
  const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.078, 0.014, 16)), porcelainMat);
  plate.position.set(0, 0.832, 0.18);
  duoGroup.add(plate);
  const cookieMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd9a15b, roughness: 0.82 }));
  [[-0.036, 0.155], [0.036, 0.155], [0, 0.215], [0.012, 0.180]].forEach(([kx, kz], ki) => {
    const ck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.030, 0.016, 10)), cookieMat);
    ck.position.set(kx, 0.847 + (ki === 3 ? 0.014 : 0), kz);
    duoGroup.add(ck);
  });

  // 叠放整齐的笔记簿与粉蓝丝带 + 鲜亮鹅黄色诺艾儿便利贴
  const noteColors = [0x3b82f6, 0xf472b6, 0xfef3c7];
  noteColors.forEach((nc, ni) => {
    const nb = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.32, 0.048, 0.24)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: nc, roughness: 0.68 }))
    );
    nb.position.set(-0.66, 0.85 + ni * 0.05, -0.22);
    nb.rotation.y = (ni - 1) * 0.08;
    duoGroup.add(nb);
  });

  const stickyNoteMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stickyNoteTex,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.42,
    roughness: 0.45,
    side: THREE.DoubleSide,
  }));
  const stickyNoteMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.26, 0.26)), stickyNoteMat);
  stickyNoteMesh.position.set(-0.22, 0.90, -0.14);
  stickyNoteMesh.rotation.set(-0.62, 0.22, -0.12);
  duoGroup.add(stickyNoteMesh);

  // 一瓶蓝色小风铃草插花 + 桌角小暖灯
  const vase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.045, 0.075, 0.24, 10)),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.72 }))
  );
  vase.position.set(0.74, 0.94, -0.26);
  const flowerBud = new THREE.Mesh(
    tracker.geo(new THREE.IcosahedronGeometry(0.09, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x3b82f6, emissiveIntensity: 0.45 }))
  );
  flowerBud.position.set(0.74, 1.13, -0.26);
  const duoLamp = createBankerLamp(false);
  duoLamp.scale.setScalar(0.82);
  duoLamp.position.set(0.28, 0.82, -0.32);
  duoGroup.add(vase, flowerBud, duoLamp);

  // 热茶袅袅升腾的细腻热气粒子（18 粒）
  const steamParticles = [];
  const steamGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.14));
  for (let i = 0; i < 18; i++) {
    const cupIdx = i % 2;
    const sm = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: 0xfff8e6,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    const mesh = new THREE.Mesh(steamGeo, sm);
    duoGroup.add(mesh);
    steamParticles.push({
      mesh,
      mat: sm,
      baseX: cupCoords[cupIdx][0],
      baseZ: cupCoords[cupIdx][1],
      phase: (i / 18) * Math.PI * 2,
      speed: 0.32 + (i % 4) * 0.06,
    });
  }

  // 治愈金色读书灵感光环（按 [E] 读便利贴时柔美展开！）
  const inspirationGroup = new THREE.Group();
  const inspRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sigilTex,
    color: 0xffdf85,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const inspRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.1, 4.1)), inspRingMat);
  inspRing.rotation.x = -Math.PI * 0.5;
  inspRing.position.y = 0.05;
  inspirationGroup.add(inspRing);

  const inspHaloRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe49e,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const inspFloatingRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.75, 0.025, 8, 42)), inspHaloRingMat);
  inspFloatingRing.rotation.x = Math.PI * 0.5;
  inspFloatingRing.position.y = 1.28;
  inspirationGroup.add(inspFloatingRing);

  const inspOrbs = [];
  for (let i = 0; i < 8; i++) {
    const om = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i % 2 === 0 ? 0xffdf80 : 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(om);
    sp.scale.set(0.42, 0.42, 1);
    inspirationGroup.add(sp);
    inspOrbs.push({ sp, mat: om, idx: i });
  }
  const duoWarmLight = new THREE.PointLight(0xffd89a, 0.92, 6.8, 1.35);
  duoWarmLight.position.set(0, 1.8, 0.2);
  duoGroup.add(inspirationGroup, duoWarmLight);
  group.add(duoGroup);

  // =========================================================================
  // 创意亮点① 场景实体：中央黄铜魔导目录仪 & 「浮空魔导检索书环」
  // =========================================================================
  const catalogGroup = new THREE.Group();
  catalogGroup.position.set(0, 0, -2.85);

  // 32 段车削大理石阶梯台座 + 古典凹槽胡桃木柱身（告别粗糙八角巧克力蛋糕底座）
  const catMarbleBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(1.06, 0.0),
    new THREE.Vector2(1.06, 0.08),
    new THREE.Vector2(0.95, 0.13),
    new THREE.Vector2(0.91, 0.20),
    new THREE.Vector2(0.80, 0.25),
  ], 32)), plinthMarbleMat);
  const catWoodBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.76, 0.25),
    new THREE.Vector2(0.70, 0.36),
    new THREE.Vector2(0.56, 0.56),
    new THREE.Vector2(0.52, 0.86),
    new THREE.Vector2(0.60, 1.02),
    new THREE.Vector2(0.72, 1.14),
    new THREE.Vector2(0.76, 1.20),
  ], 32)), darkOakMat);
  const catBaseCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.78, 0.026, 10, 36)), brassMat);
  catBaseCollar.rotation.x = Math.PI * 0.5;
  catBaseCollar.position.y = 0.26;
  const catTopCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.75, 0.030, 10, 36)), brassMat);
  catTopCollar.rotation.x = Math.PI * 0.5;
  catTopCollar.position.y = 1.20;
  // 8 道环柱精致黄铜垂直嵌肋
  const catRibGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.022, 0.86, 8));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(catRibGeo, brassMat);
    rib.position.set(Math.cos(a) * 0.55, 0.72, Math.sin(a) * 0.55);
    catalogGroup.add(rib);
  }

  // 斜面雕花胡桃木讲经台 + 书档铜条 + 摊开的彩绘烫金馆藏目录大册
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(0, 1.26, 0.20);
  lecternGroup.rotation.x = 0.26;
  const lecternDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.09, 0.78)), oakMat);
  const lecternTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.20, 0.036, 0.82)), brassMat);
  lecternTrim.position.y = -0.02;
  const lecternLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.055, 0.045)), brassMat);
  lecternLip.position.set(0, 0.055, 0.365);
  const catalogLedger = createOpenArchedTome(1);
  catalogLedger.scale.setScalar(1.12);
  catalogLedger.position.set(0, 0.048, 0.04);
  lecternGroup.add(lecternDesk, lecternTrim, lecternLip, catalogLedger);

  // 实体双色拉丝古铜黄铜 (#B8964E) × 深蓝淬火精钢 (#232D3F) 精密齿轮浑天星盘仪（倒角刻度齿环 + 啮合齿轮盘 + 蓝钢晶笼）
  const astrolabeZ = -0.24;
  const astrolabeCenterY = 2.08;
  const astroStem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.14, 0.05),
    new THREE.Vector2(0.072, 0.14),
    new THREE.Vector2(0.056, 0.30),
    new THREE.Vector2(0.088, 0.36),
    new THREE.Vector2(0.052, 0.40),
  ], 24)), antiqueBrassMat);
  astroStem.position.set(0, 1.20, astrolabeZ);

  // 中央目录仪底座机械齿轮盘（24 齿古铜镂空主齿盘 + 3 枚 12 齿深蓝精钢倒角行星齿轮 + 六角紧固螺栓）
  const astroGearDeck = new THREE.Group();
  astroGearDeck.position.set(0, 1.54, astrolabeZ);
  const astroMasterGear = new THREE.Mesh(
    buildBeveledGearGeo({ pitchR: 0.28, teeth: 24, toothDepth: 0.028, thickness: 0.026, boreR: 0.052, cutouts: 6, bevel: 0.0045 }),
    antiqueBrassMat
  );
  const astroGearHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.062, 0.14, 16)), bluedSteelMat);
  astroGearHub.position.y = 0.03;
  astroGearDeck.add(astroMasterGear, astroGearHub);
  const astroPinionGeo = buildBeveledGearGeo({ pitchR: 0.115, teeth: 12, toothDepth: 0.024, thickness: 0.026, boreR: 0.024, cutouts: 0, bevel: 0.004 });
  const astroPinions = [];
  for (let p = 0; p < 3; p++) {
    const pa = (p / 3) * Math.PI * 2 + Math.PI / 6;
    const pin = new THREE.Mesh(astroPinionGeo, p % 2 === 0 ? bluedSteelMat : antiqueBrassMat);
    pin.position.set(Math.cos(pa) * 0.31, 0.02, Math.sin(pa) * 0.31);
    const pinCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.022, 0.048, 10)), bluedSteelMat);
    pinCap.position.copy(pin.position);
    astroGearDeck.add(pin, pinCap);
    astroPinions.push(pin);
  }
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    const bolt = new THREE.Mesh(hexBoltGeo, antiqueBrassMat);
    bolt.position.set(Math.cos(ba) * 0.24, -0.024, Math.sin(ba) * 0.24);
    astroGearDeck.add(bolt);
  }
  catalogGroup.add(astroGearDeck);

  const astroHorizon = new THREE.Mesh(
    buildNotchedDegreeRingGeo({ outerR: 0.505, innerR: 0.455, depth: 0.026, notches: 36, notchLen: 0.019, bevel: 0.0045 }),
    antiqueBrassMat
  );
  astroHorizon.rotation.x = Math.PI * 0.5;
  astroHorizon.position.set(0, astrolabeCenterY, astrolabeZ);

  const astroBracketGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 1.54, 0),
    new THREE.Vector3(0.28, 1.66, 0),
    new THREE.Vector3(0.45, 1.84, 0),
    new THREE.Vector3(0.50, 2.08, 0),
  ]), 16, 0.017, 8, false));
  for (let i = 0; i < 4; i++) {
    const ab = new THREE.Mesh(astroBracketGeo, i % 2 === 0 ? bluedSteelMat : antiqueBrassMat);
    ab.position.set(0, 0, astrolabeZ);
    ab.rotation.y = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    catalogGroup.add(ab);
  }

  const astroCradlePts = [];
  for (let k = 0; k <= 24; k++) {
    const a = -Math.PI * 0.5 + (k / 24) * Math.PI;
    astroCradlePts.push(new THREE.Vector3(Math.cos(a) * 0.50, Math.sin(a) * 0.50, 0));
  }
  const astroCradleGroup = new THREE.Group();
  astroCradleGroup.position.set(0, astrolabeCenterY, astrolabeZ);
  const astroMeridianArc = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(astroCradlePts), 28, 0.021, 8, false)),
    bluedSteelMat
  );
  const astroPolarRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 1.06, 10)), antiqueBrassMat);
  const astroNorthSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.13, 12)), antiqueBrassMat);
  astroNorthSpire.position.y = 0.565;
  const astroSouthBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 12, 12)), bluedSteelMat);
  astroSouthBoss.position.y = -0.50;

  // 双色精密倒角刻度齿环（外环拉丝古铜 #B8964E + 中环深蓝淬火精钢 #232D3F + 内游标古铜环 + 细钢丝游星轨道）
  const astrolabeRing1 = new THREE.Mesh(
    buildNotchedDegreeRingGeo({ outerR: 0.435, innerR: 0.390, depth: 0.024, notches: 32, notchLen: 0.018, bevel: 0.0045 }),
    antiqueBrassMat
  );
  const astrolabeRing2 = new THREE.Mesh(
    buildNotchedDegreeRingGeo({ outerR: 0.352, innerR: 0.312, depth: 0.020, notches: 28, notchLen: 0.015, bevel: 0.004 }),
    bluedSteelMat
  );
  const astrolabeRing3 = new THREE.Mesh(
    buildNotchedDegreeRingGeo({ outerR: 0.274, innerR: 0.244, depth: 0.015, notches: 20, notchLen: 0.012, bevel: 0.003 }),
    antiqueBrassMat
  );
  astrolabeRing3.rotation.x = Math.PI * 0.46;
  const astroOrbitWire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.228, 0.0055, 6, 36)), antiqueBrassMat);
  astroOrbitWire.rotation.x = Math.PI * 0.35;
  const astroPlanet1 = new THREE.Mesh(planetoidGeo, antiqueBrassMat);
  astroPlanet1.scale.setScalar(1.25);
  astroPlanet1.position.set(0.228, 0, 0);
  const astroPlanet2 = new THREE.Mesh(planetoidGeo, bluedSteelMat);
  astroPlanet2.position.set(-0.16, 0.16, 0);
  astroOrbitWire.add(astroPlanet1, astroPlanet2);
  const coreOrbMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.66,
    roughness: 0.10,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.86,
  }));
  const coreOrb = new THREE.Group();
  const coreCrystalOuter = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.165, 0)), coreOrbMat);
  const coreCrystalInner = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), sapphireInnerMat);
  const coreGeoCage = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.185, 0)), cageWireMat);
  coreOrb.add(coreCrystalOuter, coreCrystalInner, coreGeoCage);
  astroCradleGroup.add(astroMeridianArc, astroPolarRod, astroNorthSpire, astroSouthBoss, astrolabeRing1, astrolabeRing2, astrolabeRing3, astroOrbitWire, coreOrb);

  // 地面魔导检索法阵投影（待机极柔淡，触发书环时展开）
  const floorSigilMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sigilTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.09,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const floorSigil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.2, 5.2)), floorSigilMat);
  floorSigil.rotation.x = -Math.PI * 0.5;
  floorSigil.position.y = 0.028;

  catalogGroup.add(catMarbleBase, catWoodBody, catBaseCollar, catTopCollar, lecternGroup, astroStem, astroHorizon, astroCradleGroup, floorSigil);

  // 共享柔和弧曲展翼书页几何体（令所有浮空魔导古籍与禁书展现优雅书页拱弧，彻底告别硬木板！）
  function makeCurvedWingPageGeo(sideSign) {
    const geo = new THREE.PlaneGeometry(0.39, 0.52, 8, 2);
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i); // -0.195..0.195
      const u = sideSign < 0 ? (0.195 - lx) / 0.39 : (lx + 0.195) / 0.39; // 0 at spine -> 1 at outer fore-edge
      const arch = Math.sin(u * Math.PI) * 0.048 + u * 0.012;
      pos.setY(i, arch);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const curvedWingPageL = makeCurvedWingPageGeo(-1);
  const curvedWingPageR = makeCurvedWingPageGeo(1);

  // 构建 3D 弧页展翼发光魔导古籍工厂（用于书环 6 本 + 常驻 4 本 + 禁书展柜）
  function createWingedGrimoire({ coverColor = 0x1e3a8a, glowColor = 0x7dd3fc, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: coverColor,
      roughness: 0.45,
      metalness: 0.22,
    }));
    const spineMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: 0.92,
      roughness: 0.24,
    }));
    const pageMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: grimoireTex,
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: 0.22,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }));

    const spine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.065, 0.56)), spineMat);
    bg.add(spine);

    const leftWing = new THREE.Group();
    const lCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.41, 0.024, 0.56)), coverMat);
    lCover.position.set(-0.215, 0, 0);
    const lBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.37, 0.024, 0.51)), parchmentMat);
    lBlock.position.set(-0.20, 0.022, 0);
    const lPage = new THREE.Mesh(curvedWingPageL, pageMat);
    lPage.position.set(-0.205, 0.035, 0);
    leftWing.add(lCover, lBlock, lPage);

    const rightWing = new THREE.Group();
    const rCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.41, 0.024, 0.56)), coverMat);
    rCover.position.set(0.215, 0, 0);
    const rBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.37, 0.024, 0.51)), parchmentMat);
    rBlock.position.set(0.20, 0.022, 0);
    const rPage = new THREE.Mesh(curvedWingPageR, pageMat);
    rPage.position.set(0.205, 0.035, 0);
    rightWing.add(rCover, rBlock, rPage);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: glowColor,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.15, 1.15, 1);

    bg.add(leftWing, rightWing, halo);
    bg.scale.setScalar(scale);

    return { group: bg, leftWing, rightWing, spineMat, pageMat, haloMat };
  }

  // 浮空魔导检索书环：6 本华丽发光典籍 + 双层半空旋转星轨环 + 36 张发光金粉书页片
  const bookRingContainer = new THREE.Group();
  bookRingContainer.position.set(0, 4.45, 0);

  const ringSigilUpperMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sigilTex,
    color: 0xffdf88,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ringSigilUpper = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.2, 7.2)), ringSigilUpperMat);
  ringSigilUpper.rotation.x = -Math.PI * 0.5;
  bookRingContainer.add(ringSigilUpper);

  const ringTorusMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe49a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ringTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.25, 0.036, 8, 56)), ringTorusMat);
  ringTorus.rotation.x = Math.PI * 0.5;
  bookRingContainer.add(ringTorus);

  const ringBookPalette = [
    { cover: 0x1d4ed8, glow: 0x7dd3fc },
    { cover: 0x7f1d1d, glow: 0xfbbf24 },
    { cover: 0x4c1d95, glow: 0xc4b5fd },
    { cover: 0x065f46, glow: 0x6ee7b7 },
    { cover: 0x92400e, glow: 0xfde68a },
    { cover: 0x1e3a8a, glow: 0x93c5fd },
  ];
  const ringBooks = ringBookPalette.map((pal, i) => {
    const b = createWingedGrimoire({ coverColor: pal.cover, glowColor: pal.glow, scale: 1.18 });
    b.group.visible = false;
    bookRingContainer.add(b.group);
    return { ...b, index: i, angle0: (i / 6) * Math.PI * 2 };
  });

  // 36 张发光金粉书页片（书环启动时优雅盘旋洒落！）
  const fallingPages = [];
  const pageShardGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.32));
  const pageRng = makeRng(662026);
  for (let i = 0; i < 36; i++) {
    const pm = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xfff7cc : i % 3 === 1 ? 0xfde078 : 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const mesh = new THREE.Mesh(pageShardGeo, pm);
    catalogGroup.add(mesh);
    fallingPages.push({
      mesh,
      mat: pm,
      angle: pageRng() * Math.PI * 2,
      radius: 1.2 + pageRng() * 2.8,
      y: 0.6 + pageRng() * 4.8,
      fallSpeed: 0.45 + pageRng() * 0.55,
      swirlSpeed: (pageRng() > 0.5 ? 1 : -1) * (0.65 + pageRng() * 0.9),
      phase: pageRng() * Math.PI * 2,
    });
  }

  const catalogPointLight = new THREE.PointLight(0x93c5fd, 0.65, 12, 1.6);
  catalogPointLight.position.set(0, 4.2, 0.3);
  catalogGroup.add(bookRingContainer, catalogPointLight);
  group.add(catalogGroup);

  // =========================================================================
  // 大厅高空中庭常驻 4 本缓缓漂移的弧页魔导古籍（抬升至 y = 6.2..7.8，彻底避开食堂挂牌与二层垂灯）
  // =========================================================================
  const ambientBooks = [
    { x: -7.4, y: 6.75, z: -2.4, cover: 0x1e3a8a, glow: 0x7dd3fc, phase: 0.4 },
    { x: 4.5, y: 7.42, z: -3.6, cover: 0x581c87, glow: 0xc4b5fd, phase: 1.9 },
    { x: 11.4, y: 6.55, z: -2.2, cover: 0x7c2d12, glow: 0xfde08a, phase: 3.1 },
    { x: 14.2, y: 7.20, z: -2.9, cover: 0x0f766e, glow: 0x6ee7b7, phase: 4.8 },
  ].map((cfg) => {
    const b = createWingedGrimoire({ coverColor: cfg.cover, glowColor: cfg.glow, scale: 0.95 });
    b.group.position.set(cfg.x, cfg.y, cfg.z);
    group.add(b.group);
    return { ...b, ...cfg };
  });

  // =========================================================================
  // 微交互④ 场景实体：禁书区 3A 枫丹博物馆雕花黄铜玻璃展柜《远古风神与古龙考》(x: 7.8, z: -2.8)
  // =========================================================================
  const caseGroup = new THREE.Group();
  caseGroup.position.set(7.8, 0, -2.8);

  // 多阶倒角纹饰深紫黑曜大理石台座（带四角凹槽黄铜附壁小柱 + 哥特鎏金雕花框板 + 雕花斜角檐口）
  const caseMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkStoneTex,
    normalMap: marblePbr.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: marblePbr.roughnessMap,
    color: 0x3f384d,
    roughness: 0.42,
    metalness: 0.08,
  }));
  const casePlinthBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.12, 1.26)), caseMarbleMat);
  casePlinthBot.position.y = 0.06;
  const casePlinthBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.022, 1.28)), brassMat);
  casePlinthBrass.position.y = 0.125;
  const casePlinthMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.10, 1.14)), darkOakMat);
  casePlinthMid.position.y = 0.18;
  const marblePed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.72, 1.00)), caseMarbleMat);
  marblePed.position.y = 0.59;
  const pedPanelF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.48, 1.025)), brassMat);
  pedPanelF.position.y = 0.59;
  const pedPanelInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.38, 1.042)), caseMarbleMat);
  pedPanelInset.position.y = 0.59;
  const pedPanelSide = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.505, 0.46, 0.68)), brassMat);
  pedPanelSide.position.y = 0.59;
  const pedPanelSideIn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.522, 0.36, 0.58)), caseMarbleMat);
  pedPanelSideIn.position.y = 0.59;
  const caseUpperMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.08, 1.16)), darkOakMat);
  caseUpperMolding.position.y = 0.99;
  const pedBrassCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.055, 1.22)), brassMat);
  pedBrassCap.position.y = 1.055;
  caseGroup.add(
    casePlinthBot, casePlinthBrass, casePlinthMid, marblePed,
    pedPanelF, pedPanelInset, pedPanelSide, pedPanelSideIn, caseUpperMolding, pedBrassCap
  );

  // 台座四角车削胡桃木附壁小柱 + 黄铜柱础柱头（彻底破除黑方块感）
  const pedPilGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.72, 12));
  const pedPilCapGeo = tracker.geo(new THREE.CylinderGeometry(0.072, 0.054, 0.06, 12));
  [[-0.73, -0.49], [0.73, -0.49], [-0.73, 0.49], [0.73, 0.49]].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(pedPilGeo, darkOakMat);
    pil.position.set(px, 0.59, pz);
    const pb = new THREE.Mesh(pedPilCapGeo, brassMat);
    pb.position.set(px, 0.25, pz);
    const pt = new THREE.Mesh(pedPilCapGeo, brassMat);
    pt.position.set(px, 0.93, pz);
    caseGroup.add(pil, pb, pt);
  });

  // 清澈博物馆级玻璃罩 + 四角雕花黄铜立柱、上下框条与哥特角花托架
  const glassFrameMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef2ff,
    emissive: new THREE.Color(0x4c1d95),
    emissiveIntensity: 0.06,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  }));
  const glassBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 1.24, 0.96)), glassFrameMat);
  glassBox.position.y = 1.72;
  caseGroup.add(glassBox);

  [[-0.74, -0.49], [0.74, -0.49], [-0.74, 0.49], [0.74, 0.49]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 1.32, 12)), brassMat);
    post.position.set(px, 1.74, pz);
    const pRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.011, 6, 14)), brassMat);
    pRing.rotation.x = Math.PI * 0.5;
    pRing.position.set(px, 1.74, pz);
    const pFin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), brassMat);
    pFin.scale.set(0.78, 1.35, 0.78);
    pFin.position.set(px, 2.49, pz);
    caseGroup.add(post, pRing, pFin);
  });
  // 多阶亭式斜顶黄铜冠盖与紫晶尖顶饰（彻底替换平板盒盖！）
  const caseRoofBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.07, 1.16)), brassMat);
  caseRoofBase.position.y = 2.38;
  const caseRoofTier1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.10, 0.94)), darkOakMat);
  caseRoofTier1.position.y = 2.465;
  const caseRoofTier2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.08, 0.66)), brassMat);
  caseRoofTier2.position.y = 2.555;
  const caseRoofSpire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8b4fe,
    emissive: new THREE.Color(0x7c3aed),
    emissiveIntensity: 0.45,
    roughness: 0.12,
    clearcoat: 1.0,
  })));
  caseRoofSpire.scale.set(0.75, 1.75, 0.75);
  caseRoofSpire.position.y = 2.74;
  // 封印黄铜环严密收束于展柜玻璃内部（r = 0.36 <= 0.38，距玻璃内壁余量 13cm+，绝不刺穿玻璃！）
  const chainLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.015, 10, 36)), brassMat);
  chainLoop.rotation.x = Math.PI * 0.5;
  chainLoop.position.y = 1.105;
  caseGroup.add(caseRoofBase, caseRoofTier1, caseRoofTier2, caseRoofSpire, chainLoop);

  // 深紫天鹅绒枕（带黄铜四角流苏扣）+ 《远古风神与古龙考》清晰可读厚重古卷
  const cushion = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.84, 0.12, 0.56)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4c1d57, roughness: 0.92 }))
  );
  cushion.position.y = 1.16;
  cushion.rotation.x = 0.18;
  const cushionTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.02, 0.58)), brassMat);
  cushionTrim.position.y = 1.14;
  cushionTrim.rotation.x = 0.18;
  caseGroup.add(cushion, cushionTrim);

  const forbiddenBook = createWingedGrimoire({ coverColor: 0x3b1846, glowColor: 0xc084fc, scale: 0.98 });
  forbiddenBook.pageMat.emissiveIntensity = 0.10;
  forbiddenBook.haloMat.opacity = 0.16;
  forbiddenBook.spineMat.emissiveIntensity = 0.65;
  forbiddenBook.group.position.set(0, 1.34, 0);
  forbiddenBook.group.rotation.x = 0.24;
  caseGroup.add(forbiddenBook.group);

  // 展柜内敛紫金符文结界环（严格收缩于 0.86m 罩内，柔光衬托古卷字迹清晰）
  const sealRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sigilTex,
    color: 0xc4b5fd,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sealRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.86, 0.86)), sealRingMat);
  sealRing.rotation.x = -Math.PI * 0.5;
  sealRing.position.y = 1.095;
  const caseLight = new THREE.PointLight(0xd8b4fe, 0.55, 5.5, 1.8);
  caseLight.position.set(0, 1.98, 0.25);
  caseGroup.add(sealRing, caseLight);
  group.add(caseGroup);

  // =========================================================================
  // 微交互③ 场景实体：螺旋梯旁的 3A 车削胡桃木大理石借阅钟与归还登记台 (x: 13.6, z: -2.65)
  // =========================================================================
  const bellDeskGroup = new THREE.Group();
  bellDeskGroup.position.set(13.6, 0, -2.65);

  const bellPodPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.54, 0.60, 0.12, 20)), plinthMarbleMat);
  bellPodPlinth.position.y = 0.06;
  const bellPodProfile = [
    new THREE.Vector2(0.01, 0.12),
    new THREE.Vector2(0.50, 0.12),
    new THREE.Vector2(0.46, 0.22),
    new THREE.Vector2(0.38, 0.38),
    new THREE.Vector2(0.36, 0.72),
    new THREE.Vector2(0.42, 0.86),
    new THREE.Vector2(0.52, 0.96),
    new THREE.Vector2(0.56, 1.00),
  ];
  const deskStand = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellPodProfile, 24)), darkOakMat);
  const deskRibGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 0.64, 8));
  for (let r = 0; r < 8; r++) {
    const ra = (r / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(deskRibGeo, brassMat);
    rib.position.set(Math.cos(ra) * 0.39, 0.55, Math.sin(ra) * 0.39);
    bellDeskGroup.add(rib);
  }
  const deskWaistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.018, 8, 28)), brassMat);
  deskWaistRing.rotation.x = Math.PI * 0.5;
  deskWaistRing.position.y = 0.87;
  const deskCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.64, 0.58, 0.075, 24)), oakMat);
  deskCap.position.y = 1.038;
  const deskCapRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.635, 0.016, 8, 32)), brassMat);
  deskCapRim.rotation.x = Math.PI * 0.5;
  deskCapRim.position.y = 1.072;
  const deskBlotter = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.55, 0.010, 24)), emeraldLeatherMat);
  deskBlotter.position.y = 1.080;

  // 摊开归还登记簿（3D 拱页 + 铜角扣）与黄铜墨水瓶、羽毛笔
  const ledger = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.48, 0.036, 0.34)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: grimoireTex, roughness: 0.78 }))
  );
  ledger.position.set(-0.18, 1.104, 0.08);
  ledger.rotation.y = 0.16;
  const bellInk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.048, 10)), brassMat);
  bellInk.position.set(0.06, 1.108, 0.18);
  const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.020, 0.28, 6)), parchmentMat);
  quill.position.set(0.08, 1.21, 0.18);
  quill.rotation.set(0.2, 0, -0.45);
  bellDeskGroup.add(bellPodPlinth, deskStand, deskWaistRing, deskCap, deskCapRim, deskBlotter, ledger, bellInk, quill);

  // 精致黄铜柜台借阅钟（阶梯乌木座 + 铜共振裙边 + 抛光钟穹 + 顶部按压圆钮）
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.24, 1.086, -0.06);
  const bellBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.135, 0.032, 20)), castIronMat);
  bellBase.position.y = 0.016;
  const bellLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.010, 6, 20)), brassMat);
  bellLip.rotation.x = Math.PI * 0.5;
  bellLip.position.y = 0.034;
  const bellDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.102, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    brassMat
  );
  bellDome.position.y = 0.034;
  const bellStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.034, 10)), brassMat);
  bellStem.position.y = 0.145;
  const bellKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.024, 0.016, 12)), brassMat);
  bellKnob.position.y = 0.168;
  bellPivot.add(bellBase, bellLip, bellDome, bellStem, bellKnob);
  bellDeskGroup.add(bellPivot);

  // 借阅钟声波扩散环
  const bellWaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe484,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bellWave = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.22, 0.34, 36)), bellWaveMat);
  bellWave.rotation.x = -Math.PI * 0.5;
  bellWave.position.set(0.24, 1.24, -0.06);
  bellDeskGroup.add(bellWave);
  group.add(bellDeskGroup);

  // =========================================================================
  // Pass 3 · 120 粒细腻香槟金浮尘微粒（#FFE6B0，粒径严格缩半至 1.0–4.2px 零纯白雪花圆点）
  // =========================================================================
  const dustCount = 120;
  const dustPos = new Float32Array(dustCount * 3);
  const dustPhase = new Float32Array(dustCount);
  const dustSize = new Float32Array(dustCount);
  const dustRng = makeRng(912345);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (dustRng() - 0.5) * 40.0;
    dustPos[i * 3 + 1] = 0.8 + dustRng() * 13.4;
    dustPos[i * 3 + 2] = -10.5 + dustRng() * 12.8;
    dustPhase[i] = dustRng() * Math.PI * 2;
    dustSize[i] = 2.0 + dustRng() * 2.2;
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhase, 1));
  dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSize, 1));

  const dustMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xffe6b0) },
      uOpacity: { value: 0.36 },
      uWind: { value: 0.25 },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uWind;
      varying float vTwinkle;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * (0.28 + uWind * 0.35) + aPhase) * 0.65;
        p.y += sin(uTime * 0.42 + aPhase * 1.7) * 0.45;
        p.z += cos(uTime * 0.25 + aPhase * 1.3) * 0.35;
        vTwinkle = 0.45 + 0.55 * sin(uTime * 1.85 + aPhase * 2.1);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * (10.0 / max(2.5, -mv.z)), 1.0, 4.2);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d);
        if (r > 0.5) discard;
        float core = exp(-r * r * 16.0) * 0.72;
        float halo = smoothstep(0.5, 0.0, r) * 0.32;
        float alpha = (core + halo) * vTwinkle * uOpacity;
        gl_FragColor = vec4(uColor * 0.94, alpha);
      }
    `,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // =========================================================================
  // 全部 6 个出口精准传送门（严格调用 H.buildPortalsFromMeta）
  // =========================================================================
  const positionOverrides = {
    academy_cloister: { x: -20.6, z: 1.6, spawnX: -18.5, spawnZ: 1.6, radius: 1.85, color: 0x60a5fa },
    dorm: { x: -20.6, z: -0.4, spawnX: -18.5, spawnZ: -0.4, radius: 1.75, color: 0xfbbf24 },
    water_class: { x: -20.6, z: -2.1, spawnX: -18.5, spawnZ: -2.1, radius: 1.75, color: 0x38bdf8 },
    cafeteria: { x: -6.8, z: -2.4, spawnX: -6.8, spawnZ: -1.1, radius: 2.1, color: 0xf59e0b },
    clocktower: { x: 16.8, z: -1.8, spawnX: 15.1, spawnZ: -0.6, radius: 2.25, color: 0xeab308 },
    memorial: { x: 20.6, z: 1.4, spawnX: 18.7, spawnZ: 1.4, radius: 2.1, color: 0x34d399 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  // 设置图书馆默认出生点：星穹大厅中前舒展位置（X 微偏 +1.15 避免头顶与背后黄铜目录仪重叠穿影）
  spawns.default = [1.15, 0.75];

  // 希尔维亚双靴双层接地阴影组（实时跟随主角脚底：内核紧贴左右两靴底缘的深色双椭圆 #0e1220 opacity:0.68 + 外圈柔和环境落地软影 opacity:0.28，保持 0 出生点发光圈）
  const CARPET_TOP_Y = 0.014;
  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.name = 'library_player_grounding_shadow';
  playerShadowGroup.position.set(spawns.default[0], 0, spawns.default[1]);

  const playerCastGeo = tracker.geo(new THREE.PlaneGeometry(1.72, 0.92));
  playerCastGeo.rotateX(-Math.PI * 0.5);
  const playerCastMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0c1220,
    alphaMap: playerCastShadowTex || null,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const playerCastShadow = new THREE.Mesh(playerCastGeo, playerCastMat);
  playerCastShadow.name = 'library_player_cast_shadow';
  playerCastShadow.position.set(-0.14, CARPET_TOP_Y + 0.003, -0.06);
  playerCastShadow.rotation.y = Math.atan2(0.45, -0.89);
  playerCastShadow.renderOrder = 5;

  const bootAoGeo = tracker.geo(new THREE.PlaneGeometry(1.16, 0.44));
  bootAoGeo.rotateX(-Math.PI * 0.5);
  const bootAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0e1220,
    alphaMap: bootContactAoTex || null,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const bootContactAo = new THREE.Mesh(bootAoGeo, bootAoMat);
  bootContactAo.name = 'library_player_boot_contact_ao';
  bootContactAo.position.set(0, CARPET_TOP_Y + 0.005, 0.0);
  bootContactAo.renderOrder = 6;

  playerShadowGroup.add(playerCastShadow, bootContactAo);
  group.add(playerShadowGroup);

  function wrapMarkerEntry(mk) {
    const ringMesh = mk.ring || (mk.group && mk.group.children[0] ? mk.group.children[0] : null);
    const gemMesh = mk.gem || (mk.group && mk.group.children[1] ? mk.group.children[1] : null);
    const ringMat = ringMesh && ringMesh.material && ringMesh.material.uniforms ? ringMesh.material : null;
    // 默认出生态完全静默隐藏，仅在主角靠近 (< 1.3m) 时柔和淡入，地毯零常驻杂环
    if (ringMesh) ringMesh.visible = false;
    if (ringMat && ringMat.uniforms && ringMat.uniforms.uOpacity) {
      ringMat.uniforms.uOpacity.value = 0;
    }
    if (gemMesh) gemMesh.visible = false;
    return {
      mk,
      x: mk.group ? mk.group.position.x : 0,
      z: mk.group ? mk.group.position.z : 0,
      ring: ringMesh,
      ringMat,
      gem: gemMesh,
      gemMat: gemMesh && gemMesh.material ? gemMesh.material : null,
    };
  }
  const portalMarkerEntries = markers.map(wrapMarkerEntry);

  // =========================================================================
  // Pass 4 · 5 个惊艳微交互状态机与交互点地标（含 2 项核心创意亮点）
  // =========================================================================

  // 创意① 状态：浮空魔导检索书环
  const catalogThemes = [
    {
      name: '水冰魔导典籍',
      color: 0x7dd3fc,
      speed: 0.72,
      msg: '魔导目录仪亮起清澈冰蓝星轨！6本水冰魔导典籍展翼升空，化作旋转光环洒下漫天金粉书页。',
    },
    {
      name: '远古龙族史诗',
      color: 0xfbbf24,
      speed: 1.18,
      msg: '检索星环加速回旋！《远古龙族史诗》卷轴群齐声翻页，熔金符文在穹顶书海间流转如瀑。',
    },
    {
      name: '阿斯拉星辰历法',
      color: 0xc4b5fd,
      speed: 0.52,
      msg: '检索主题切至《阿斯拉星辰历法》！星紫古籍与高空星穹天顶遥相呼应，金粉书页轻盈盘旋。',
    },
  ];
  let catalogState = {
    active: false,
    themeIdx: -1,
    blend: 0, // 0..1 书环升起与显现平滑过渡
    spinAngle: 0,
  };

  // 创意② 状态：靠墙双人据点桌·热茶与便签
  const noelleNotes = [
    '诺艾儿的鹅黄便利贴：「希尔维亚！我把《实用冰系魔导导论》夹好书签放在老位子啦～红茶刚泡好加了两块方糖，别光顾着看书忘了喝哦！」',
    '诺艾儿的鹅黄便利贴：「安娜导师说下周水系实操课要测共振控制，重点我都抄在粉色丝带那本里啦！曲奇是食堂刚出炉的黄油味★」',
    '诺艾儿的鹅黄便利贴：「今天钟塔上的橘猫又晒着太阳打盹呢～晚上自习完一起去买热可可吧？这个靠墙双人据点永远留给咱们两个人！」',
  ];
  let duoState = {
    noteIdx: 0,
    glowEnergy: 0, // 触发后亮起金色热茶光晕与治愈读书灵感环
    noteHop: 0,
  };

  // 微交互③ 状态：螺旋梯旁借阅钟
  const bellMessages = [
    '「叮——♪」清脆的黄铜借阅钟声回荡在三层书海，半空巡游的悬浮古籍齐齐向你优雅颔首。',
    '「叮铃——♪」钟声激起一圈温暖金色声波，归还登记簿上的羽毛笔仿佛轻轻颤动了一瞬。',
  ];
  let bellState = {
    msgIdx: 0,
    shakeTime: 0,
    waveProgress: 1.0, // 0..1
    bookNod: 0,
  };

  // 微交互④ 状态：禁书区《远古风神与古龙考》
  const dragonLore = [
    '《远古风神与古龙考 · 序章》：「纪元初雪之前，风神以双翼划分四季流岚，极北冰原的古龙则将星辉封入永冻冰晶。」',
    '《远古风神与古龙考 · 卷三》：「凡同时承接清冽水脉与寂静冰心者，皆可在风雪静默处听见远古龙裔的低吟。」',
    '《远古风神与古龙考 · 残页》：「莫惧极北寒渊，风神赐予旅人的并非烈焰，而是一盏永不熄灭的护心微光。」',
  ];
  let caseState = {
    loreIdx: 0,
    inspectTimer: 0,
  };

  // 微交互⑤ 状态：复古绿罩阅读台灯三档调光
  const lampModes = [
    { label: '柔和暖光', mult: 1.0, msg: '轻触黄铜拉链：阅览长桌上的复古绿罩台灯切回【柔和暖光】，书页间漫开悠闲光晕。' },
    { label: '深夜专注强光', mult: 1.42, msg: '「咔嗒」一声：所有翡翠绿玻璃罩银行家台灯进入【深夜专注强光】，暖金光池柔和铺满长桌！' },
    { label: '静谧烛影微光', mult: 0.48, msg: '绿罩台灯调至【静谧烛影微光】，让高空星穹与丁达尔光束成为此刻图书馆的主角。' },
  ];
  let lampModeIdx = 0;

  // 为 5 个交互点创建精致地面星芒地标（H.createFloorMarker，远距自动淡隐悬浮八面体晶标）
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    floorMarkers.push(wrapMarkerEntry(mk));
  }
  addInteractMarker(0.0, -1.4, 0x93c5fd);
  addInteractMarker(-11.5, -1.1, 0xfde047);
  addInteractMarker(13.6, -1.5, 0xfbbf24);
  addInteractMarker(7.8, -1.3, 0xc084fc);
  // 终章精修：青绿交互光环挪至左前长书桌正前方宽阔星蓝主走道（-3.6, -0.65），彻底告别桌底压盖
  addInteractMarker(-3.6, -0.65, 0x34d399);

  const interactables = [
    {
      id: 'library_catalog_ring',
      label: '浮空魔导检索书环',
      prompt: '按 [E] 激活黄铜魔导目录仪 · 召唤浮空检索书环',
      x: 0.0,
      z: -1.4,
      radius: 2.2,
      onInteract(actCtx) {
        catalogState.active = true;
        catalogState.themeIdx = (catalogState.themeIdx + 1) % catalogThemes.length;
        const theme = catalogThemes[catalogState.themeIdx];
        actCtx.playSfx('magic');
        scheduleSfx(() => actCtx.playSfx('chime'), 180);
        actCtx.triggerAtmospherePulse({ color: theme.color, intensity: 6.4, x: 0, y: 4.6, z: -2.6 });
        actCtx.notify(`✦ 魔导检索书环 · ${theme.name}：${theme.msg}`, 4600);
      },
    },
    {
      id: 'library_duo_table',
      label: '靠墙双人据点桌',
      prompt: '按 [E] 阅读诺艾儿留下的便利贴 · 享用热茶',
      x: -11.5,
      z: -1.1,
      radius: 2.15,
      onInteract(actCtx) {
        const text = noelleNotes[duoState.noteIdx % noelleNotes.length];
        duoState.noteIdx++;
        duoState.glowEnergy = 1.0;
        duoState.noteHop = 1.0;
        actCtx.playSfx('paper');
        scheduleSfx(() => actCtx.playSfx('chime'), 160);
        actCtx.triggerAtmospherePulse({ color: 0xffd27d, intensity: 4.4, x: -11.5, y: 1.9, z: -2.4 });
        actCtx.notify(text, 5200);
      },
    },
    {
      id: 'library_borrow_bell',
      label: '黄铜借阅钟',
      prompt: '按 [E] 轻敲螺旋梯旁的黄铜借阅钟',
      x: 13.6,
      z: -1.5,
      radius: 2.1,
      onInteract(actCtx) {
        const msg = bellMessages[bellState.msgIdx % bellMessages.length];
        bellState.msgIdx++;
        bellState.shakeTime = 1.0;
        bellState.waveProgress = 0.0;
        bellState.bookNod = 1.0;
        actCtx.playSfx('bell');
        actCtx.triggerAtmospherePulse({ color: 0xffe082, intensity: 3.4, x: 13.6, y: 1.8, z: -2.5 });
        actCtx.notify(msg, 3800);
      },
    },
    {
      id: 'library_forbidden_case',
      label: '《远古风神与古龙考》',
      prompt: '按 [E] 透过结界翻阅《远古风神与古龙考》',
      x: 7.8,
      z: -1.3,
      radius: 2.15,
      onInteract(actCtx) {
        const excerpt = dragonLore[caseState.loreIdx % dragonLore.length];
        caseState.loreIdx++;
        caseState.inspectTimer = 5.0;
        actCtx.playSfx('crystal');
        scheduleSfx(() => actCtx.playSfx('paper'), 150);
        actCtx.triggerAtmospherePulse({ color: 0xc084fc, intensity: 4.6, x: 7.8, y: 2.0, z: -2.8 });
        actCtx.notify(excerpt, 5000);
      },
    },
    {
      id: 'library_banker_lamp',
      label: '复古绿罩阅读台灯',
      prompt: '按 [E] 切换绿玻璃罩银行家台灯亮度',
      x: -3.6,
      z: -0.65,
      radius: 2.1,
      onInteract(actCtx) {
        lampModeIdx = (lampModeIdx + 1) % lampModes.length;
        const m = lampModes[lampModeIdx];
        actCtx.playSfx('wood');
        actCtx.notify(m.msg, 3400);
      },
    },
  ];

  // =========================================================================
  // 每帧实时动画 & 昼夜/天气全面联动（零 NaN / 零除零保障）
  // =========================================================================
  const tmpColor = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const sunF = env.sunFactor ?? 0.3;
    const duskF = env.duskFactor ?? 1.0;
    const nightF = env.nightFactor ?? 0.25;
    const wind = env.windStrength ?? 0.22;
    const flash = env.lightningFlash ?? 0.0;

    // 1. 希尔维亚双靴双层接地阴影跟随 + 传送门/微交互地标极近距 (< 1.3m) 柔和显隐（默认态彻底零常驻杂环）
    const px = typeof env.playerX === 'number' ? env.playerX : spawns.default[0];
    const pz = typeof env.playerZ === 'number' ? env.playerZ : spawns.default[1];

    const onMainCarpet = Math.abs(px) <= 22.25 && pz >= -1.36 && pz <= 1.86;
    const onRunner =
      (Math.abs(px) <= 1.26 && pz >= -4.60 && pz <= -1.35) ||
      (Math.abs(px - (-6.8)) <= 1.12 && pz >= -6.10 && pz <= -1.35) ||
      (Math.abs(px - 16.8) <= 1.16 && pz >= -4.20 && pz <= -1.35);
    const groundTopY = onMainCarpet ? CARPET_TOP_Y : (onRunner ? 0.0145 : 0.0);
    playerShadowGroup.position.set(px, 0, pz);
    bootContactAo.position.y = groundTopY + 0.005;
    bootAoMat.opacity = Math.min(0.70, Math.max(0.64, 0.68 - Math.max(0, nightF - 0.25) * 0.04));

    let sunX = 22;
    let sunZ = 11;
    if (Array.isArray(env.sunPos) && env.sunPos.length >= 3) {
      sunX = env.sunPos[0];
      sunZ = env.sunPos[2];
    } else if (env.sunPos && typeof env.sunPos.x === 'number') {
      sunX = env.sunPos.x;
      sunZ = env.sunPos.z;
    } else if (nightF > 0.6) {
      sunX = 11;
      sunZ = -15;
    } else if (duskF < 0.4) {
      sunX = -18;
      sunZ = 14;
    }
    const sunHoriz = Math.hypot(sunX, sunZ) || 1;
    const castDirX = -sunX / sunHoriz;
    const castDirZ = -sunZ / sunHoriz;
    const castShift = 0.14 + duskF * 0.04 - nightF * 0.03;
    playerCastShadow.position.set(castDirX * castShift, groundTopY + 0.003, castDirZ * castShift);
    playerCastShadow.rotation.y = Math.atan2(-castDirZ, castDirX);
    playerCastMat.opacity = Math.min(0.32, Math.max(0.24, 0.28 + (duskF - 0.9) * 0.02 - Math.max(0, nightF - 0.25) * 0.04));

    const PROXIMITY_RING_RADIUS = 1.3;
    for (let i = 0; i < portalMarkerEntries.length; i++) {
      const pm = portalMarkerEntries[i];
      pm.mk.update(elapsed);
      const dist = Math.hypot(pm.x - px, pm.z - pz);
      const nearFade = dist < PROXIMITY_RING_RADIUS
        ? Math.max(0, Math.min(1, (PROXIMITY_RING_RADIUS - dist) / 0.55))
        : 0;
      if (pm.ring) pm.ring.visible = nearFade > 0.01;
      if (pm.ringMat && pm.ringMat.uniforms && pm.ringMat.uniforms.uOpacity) {
        pm.ringMat.uniforms.uOpacity.value = nearFade > 0.01 ? pm.ringMat.uniforms.uOpacity.value * nearFade : 0;
      }
      if (pm.gem && pm.gemMat) {
        pm.gem.visible = nearFade > 0.02;
        if (pm.gem.visible) pm.gemMat.opacity *= nearFade;
      }
    }
    for (let i = 0; i < floorMarkers.length; i++) {
      const fm = floorMarkers[i];
      fm.mk.update(elapsed);
      const dist = Math.hypot(fm.x - px, fm.z - pz);
      const nearFade = dist < PROXIMITY_RING_RADIUS
        ? Math.max(0, Math.min(1, (PROXIMITY_RING_RADIUS - dist) / 0.55))
        : 0;
      if (fm.ring) fm.ring.visible = nearFade > 0.01;
      if (fm.ringMat && fm.ringMat.uniforms && fm.ringMat.uniforms.uOpacity) {
        fm.ringMat.uniforms.uOpacity.value = nearFade > 0.01 ? fm.ringMat.uniforms.uOpacity.value * nearFade : 0;
      }
      if (fm.gem && fm.gemMat) {
        fm.gem.visible = nearFade > 0.02;
        if (fm.gem.visible) fm.gemMat.opacity *= nearFade;
      }
    }
    for (const fn of updaters) fn(safeDt, elapsed, env);

    // 2. 吊灯与二层回廊阅读铜灯昼夜响应（严格控幅防过曝）
    const interiorWarmth = 0.68 + duskF * 0.36 + nightF * 0.56;
    for (let i = 0; i < chandeliers.length; i++) {
      chandeliers[i].setBoost(interiorWarmth);
      chandeliers[i].update(elapsed);
    }
    for (let i = 0; i < galleryLampMats.length; i++) {
      const fl = 0.94 + 0.06 * Math.sin(elapsed * 5.8 + i * 1.3);
      galleryLampMats[i].emissiveIntensity = Math.min(1.08, (0.72 + nightF * 0.24 + duskF * 0.14) * fl);
      galleryLampHalos[i].opacity = Math.min(0.28, (0.16 + nightF * 0.09 + duskF * 0.05) * fl);
    }
    hallWarmL.intensity = 1.45 + duskF * 0.45 + nightF * 0.55;
    hallWarmC.intensity = 1.15 + duskF * 0.22 + nightF * 0.18 + flash * 0.9;
    hallWarmR.intensity = 1.45 + duskF * 0.45 + nightF * 0.55;

    // 3. 星穹天顶穹盖 & 6 道 35° 彩窗与天窗体积柔光柱昼夜/雷电联动（严格标定 0.12–0.16 柔和清晰区间）
    celestialDomeMat.emissiveIntensity = Math.min(1.25, 0.65 + nightF * 0.38 + duskF * 0.16 + 0.06 * Math.sin(elapsed * 0.8)) + flash * 0.35;
    celestialDisc.rotation.z = elapsed * 0.012;
    domeRimInner.rotation.z = -elapsed * 0.035;

    const winShaftHex = flash > 0.25
      ? 0xe0f2fe
      : duskF > 0.45
        ? 0xc6bcff
        : nightF > 0.5
          ? 0x8bbaff
          : 0xb8ccff;
    const oculusShaftHex = flash > 0.25
      ? 0xe0f2fe
      : duskF > 0.45
        ? 0xffd28c
        : nightF > 0.5
          ? 0x9ec8ff
          : 0xffe8ba;
    const baseShaftOp = THREE.MathUtils.clamp(
      0.130 + sunF * 0.014 + duskF * 0.014 - nightF * 0.008 + flash * 0.018,
      0.12,
      0.16
    );
    for (let i = 0; i < heroShafts.length; i++) {
      const isOculus = i === 2 || i === 3;
      const op = THREE.MathUtils.clamp(baseShaftOp * (isOculus ? 0.94 : 1.0), 0.12, 0.16);
      heroShafts[i].setState(isOculus ? oculusShaftHex : winShaftHex, op, elapsed + i * 0.7);
    }

    // 4. 120 粒柔和香槟金微尘着色与飘动 (#FFE6B0)
    dustMat.uniforms.uTime.value = elapsed;
    dustMat.uniforms.uWind.value = wind;
    tmpColor.setHex(nightF > 0.55 ? 0xf2d9a6 : 0xffe6b0);
    dustMat.uniforms.uColor.value.lerp(tmpColor, 0.08);
    dustMat.uniforms.uOpacity.value = 0.34 + duskF * 0.08 + nightF * 0.06;

    // 5. 深翡翠珐琅玻璃罩银行家台灯亮度档位联动（严格封顶防烧白灯柱与书脊，全员暖琥珀 #FFD89A）
    const lampMult = lampModes[lampModeIdx].mult;
    const lampBase = (0.70 + duskF * 0.24 + nightF * 0.34) * lampMult;
    for (let i = 0; i < bankerLampShades.length; i++) {
      bankerLampShades[i].emissiveIntensity = Math.min(0.38, Math.max(0.18, 0.26 * lampBase));
    }
    for (let i = 0; i < bankerLampBulbs.length; i++) {
      bankerLampBulbs[i].emissiveIntensity = Math.min(0.95, Math.max(0.45, 0.72 * lampBase));
    }
    for (let i = 0; i < bankerLampHalos.length; i++) {
      bankerLampHalos[i].opacity = Math.min(0.22, 0.12 * lampBase);
    }
    for (let i = 0; i < bankerLampLights.length; i++) {
      bankerLampLights[i].intensity = Math.min(0.95, 0.56 * lampBase);
    }

    // 6. 创意① 更新：双色精工目录仪刻度齿环、啮合倒角齿轮组 & 浮空魔导检索书环 & 36 张金粉书页片
    const astroRate = catalogState.active ? 1.45 : 0.42;
    astrolabeRing1.rotation.y = elapsed * astroRate;
    astrolabeRing1.rotation.x = Math.sin(elapsed * 0.55) * 0.28;
    astrolabeRing2.rotation.y = -elapsed * (catalogState.active ? 1.75 : 0.54);
    astrolabeRing2.rotation.z = Math.cos(elapsed * 0.65) * 0.32;
    astrolabeRing3.rotation.y = elapsed * (catalogState.active ? 2.1 : 0.68);
    astroOrbitWire.rotation.z = -elapsed * (catalogState.active ? 1.85 : 0.62);
    astroMasterGear.rotation.y = elapsed * astroRate * 0.65;
    for (let i = 0; i < astroPinions.length; i++) {
      astroPinions[i].rotation.y = -elapsed * astroRate * 0.65 * (24 / 12);
    }
    coreOrb.rotation.y = elapsed * 0.95;

    const targetBlend = catalogState.active ? 1.0 : 0.0;
    catalogState.blend += (targetBlend - catalogState.blend) * (1 - Math.exp(-safeDt * 3.2));
    const bVal = catalogState.blend;
    const curTheme = catalogThemes[Math.max(0, catalogState.themeIdx)] || catalogThemes[0];

    floorSigil.rotation.z = elapsed * (0.16 + bVal * 0.45);
    floorSigilMat.opacity = 0.09 + bVal * 0.48;
    floorSigilMat.color.setHex(catalogState.active ? curTheme.color : 0xfde68a);

    if (bVal > 0.01) {
      catalogState.spinAngle += safeDt * curTheme.speed;
      ringSigilUpper.rotation.z = -catalogState.spinAngle * 0.75;
      ringSigilUpperMat.opacity = bVal * (0.58 + 0.12 * Math.sin(elapsed * 3.2));
      ringSigilUpperMat.color.setHex(curTheme.color);
      ringTorusMat.opacity = bVal * 0.65;
      ringTorusMat.color.setHex(curTheme.color);
      bookRingContainer.rotation.x = Math.sin(elapsed * 0.55) * 0.08;
      catalogPointLight.color.setHex(curTheme.color);
      catalogPointLight.intensity = 0.65 + bVal * 2.4;

      const rad = 1.0 + bVal * 2.25;
      for (let i = 0; i < ringBooks.length; i++) {
        const rb = ringBooks[i];
        rb.group.visible = true;
        const a = rb.angle0 + catalogState.spinAngle;
        rb.group.position.set(
          Math.cos(a) * rad,
          -1.8 * (1 - bVal) + Math.sin(elapsed * 2.1 + i * 1.1) * 0.28,
          Math.sin(a) * rad
        );
        rb.group.rotation.y = -a + Math.PI * 0.5;
        rb.group.rotation.x = 0.32 + Math.sin(elapsed * 1.7 + i) * 0.08;
        const flap = 0.28 + 0.16 * Math.sin(elapsed * 3.8 + i * 1.2);
        rb.leftWing.rotation.z = -flap;
        rb.rightWing.rotation.z = flap;
        rb.spineMat.emissive.setHex(curTheme.color);
        rb.spineMat.emissiveIntensity = Math.min(1.22, 0.72 + bVal * 0.50);
        rb.haloMat.color.setHex(curTheme.color);
        rb.haloMat.opacity = bVal * 0.48;
      }

      // 36 张发光金粉书页片优雅盘旋洒落
      for (let i = 0; i < fallingPages.length; i++) {
        const fp = fallingPages[i];
        fp.y -= fp.fallSpeed * safeDt;
        fp.angle += fp.swirlSpeed * safeDt;
        if (fp.y < 0.22) {
          fp.y = 4.65 + (i % 5) * 0.24;
        }
        const fadeH = Math.min(1, fp.y / 0.85) * Math.min(1, (5.5 - fp.y) / 0.8);
        fp.mesh.position.set(
          Math.cos(fp.angle) * fp.radius,
          fp.y,
          Math.sin(fp.angle) * fp.radius
        );
        fp.mesh.rotation.set(
          elapsed * 1.8 + fp.phase,
          elapsed * 2.4 + fp.phase * 0.7,
          Math.sin(elapsed * 2.2 + fp.phase) * 0.85
        );
        fp.mat.opacity = Math.max(0, fadeH * bVal * 0.82);
      }
    }

    // 7. 创意② 更新：靠墙双人据点桌热茶微光、热气粒子与治愈读书灵感环
    if (duoState.glowEnergy > 0.18) {
      duoState.glowEnergy = Math.max(0.18, duoState.glowEnergy - safeDt * 0.045);
    }
    duoState.noteHop = Math.max(0, duoState.noteHop - safeDt * 1.8);
    stickyNoteMesh.position.y = 0.90 + Math.sin(duoState.noteHop * Math.PI) * 0.14;
    stickyNoteMat.emissiveIntensity = 0.32 + duoState.glowEnergy * 0.65 + 0.08 * Math.sin(elapsed * 3.0);

    const teaPulse = 0.85 + 0.15 * Math.sin(elapsed * 2.6);
    teaLiquidMat.emissiveIntensity = 0.32 + duoState.glowEnergy * 0.75;
    for (const hm of teaGlowHalos) {
      hm.opacity = (0.2 + duoState.glowEnergy * 0.68) * teaPulse;
    }
    duoWarmLight.intensity = 0.92 + duoState.glowEnergy * 1.25;

    // 细腻热气粒子循环升腾
    for (let i = 0; i < steamParticles.length; i++) {
      const sp = steamParticles[i];
      const cycle = ((elapsed * sp.speed * (1 + duoState.glowEnergy * 0.55) + sp.phase) % 1.0);
      sp.mesh.position.set(
        sp.baseX + Math.sin(elapsed * 1.8 + sp.phase) * 0.07 * cycle,
        0.98 + cycle * 0.88,
        sp.baseZ + Math.cos(elapsed * 1.4 + sp.phase) * 0.05 * cycle
      );
      const sScale = 0.6 + cycle * 1.25;
      sp.mesh.scale.set(sScale, sScale, 1);
      sp.mat.opacity = Math.sin(cycle * Math.PI) * (0.24 + duoState.glowEnergy * 0.32);
      sp.mat.color.setHex(duoState.glowEnergy > 0.35 ? 0xffe8a3 : 0xfff8eb);
    }

    // 治愈金色读书灵感光环平滑展开与星光环绕
    const inspAlpha = Math.max(0, duoState.glowEnergy - 0.12);
    inspRing.rotation.z = elapsed * 0.32;
    inspRingMat.opacity = inspAlpha * (0.55 + 0.12 * Math.sin(elapsed * 2.4));
    inspFloatingRing.position.y = 1.22 + Math.sin(elapsed * 1.5) * 0.08;
    inspHaloRingMat.opacity = inspAlpha * 0.62;
    for (let i = 0; i < inspOrbs.length; i++) {
      const ob = inspOrbs[i];
      const a = elapsed * 0.72 + (i / inspOrbs.length) * Math.PI * 2;
      ob.sp.position.set(
        Math.cos(a) * 1.72,
        1.15 + Math.sin(elapsed * 2.2 + i) * 0.25,
        Math.sin(a) * 1.35
      );
      ob.mat.opacity = inspAlpha * (0.65 + 0.3 * Math.sin(elapsed * 3.6 + i));
    }

    // 8. 常驻 4 本悬浮古籍 + 借阅钟摇晃、声波环与古籍颔首动画
    if (bellState.shakeTime > 0) {
      bellState.shakeTime = Math.max(0, bellState.shakeTime - safeDt * 1.15);
      bellPivot.rotation.z = Math.sin(bellState.shakeTime * 36.0) * 0.28 * bellState.shakeTime;
    } else {
      bellPivot.rotation.z = 0;
    }
    if (bellState.waveProgress < 1.0) {
      bellState.waveProgress = Math.min(1.0, bellState.waveProgress + safeDt * 0.85);
      const wp = bellState.waveProgress;
      const sc = 1.0 + wp * 9.5;
      bellWave.scale.set(sc, sc, 1);
      bellWaveMat.opacity = (1.0 - wp) * 0.78;
    } else {
      bellWaveMat.opacity = 0;
    }
    bellState.bookNod = Math.max(0, bellState.bookNod - safeDt * 0.7);

    for (let i = 0; i < ambientBooks.length; i++) {
      const ab = ambientBooks[i];
      ab.group.position.x = ab.x + Math.sin(elapsed * 0.42 + ab.phase) * 0.62;
      ab.group.position.y = ab.y + Math.sin(elapsed * 0.95 + ab.phase * 1.4) * 0.28;
      ab.group.position.z = ab.z + Math.cos(elapsed * 0.36 + ab.phase) * 0.38;
      // 借阅钟敲响时靠近右侧的悬浮古籍优雅颔首致意
      const nodAngle = bellState.bookNod > 0 ? Math.sin(bellState.bookNod * Math.PI * 2) * 0.42 : 0;
      ab.group.rotation.x = 0.26 + nodAngle;
      ab.group.rotation.y = Math.sin(elapsed * 0.35 + ab.phase) * 0.45;
      const flap = 0.24 + 0.11 * Math.sin(elapsed * 2.2 + ab.phase) + wind * 0.08;
      ab.leftWing.rotation.z = -flap;
      ab.rightWing.rotation.z = flap;
      ab.spineMat.emissiveIntensity = Math.min(1.22, 0.78 + bellState.bookNod * 0.44);
    }

    // 9. 禁书区玻璃展柜《远古风神与古龙考》柔和微光与清晰书页翻动
    caseState.inspectTimer = Math.max(0, caseState.inspectTimer - safeDt);
    const caseBoost = Math.min(1, caseState.inspectTimer * 0.5);
    sealRing.rotation.z = -elapsed * (0.28 + caseBoost * 1.45);
    sealRingMat.opacity = 0.14 + caseBoost * 0.42 + 0.04 * Math.sin(elapsed * 2.8);
    forbiddenBook.group.position.y = 1.38 + caseBoost * 0.24 + Math.sin(elapsed * 2.4) * (0.025 + caseBoost * 0.04);
    const fFlap = 0.14 + caseBoost * (0.24 + 0.12 * Math.sin(elapsed * 6.5));
    forbiddenBook.leftWing.rotation.z = -fFlap;
    forbiddenBook.rightWing.rotation.z = fFlap;
    forbiddenBook.spineMat.emissiveIntensity = Math.min(1.20, 0.62 + caseBoost * 0.58);
    caseLight.intensity = 0.55 + caseBoost * 1.4;

    // 10. 纪念林玻璃小门幽光呼吸
    mGlassMat.emissiveIntensity = Math.min(1.25, 0.82 + nightF * 0.35 + 0.08 * Math.sin(elapsed * 1.9));
    mHaloMat.opacity = 0.32 + nightF * 0.24 + 0.08 * Math.sin(elapsed * 2.1);
  }

  function dispose() {
    for (const tid of pendingTimers) clearTimeout(tid);
    pendingTimers.clear();
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["library"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["library"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/library/far.js
 * 阿斯拉 · 星穹藏书图书馆（library）远景层精修
 *
 * 严格零外部模块引入：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R1 + R7 远景 + 实机纠偏）：
 * 1. 无损透窗开孔与复原（restorers）：
 *    - 后墙精准开孔：三层中央大玫瑰窗 + 玫瑰窗双侧尖拱星穹透窗 + 4 扇高层哥特星辰彩窗 +
 *      二层中央双联星穹中庭大拱窗（可逆隐藏穿模遮挡的二层中央 3 座书架）+ 一层两处无书架拱廊景深窗；
 *    - 既有玫瑰窗、高窗与天顶星穹圆盘无损调整为通透彩绘琉璃，令窗外螺旋书塔星穹全景在 hero/far 机位皆清晰可赏；
 *    - 天花板在星穹天窗正上方无损开圆孔，上方建构 3D 深空星云穹窿与三重反向旋转镀金星轨浑天仪环。
 * 2. 微弧全景画幅 assets/world3d/backdrops/library_far.webp（fallbackType: 'academy'）：
 *    - 全弧严格置于后墙外侧（z_front <= -16.37 < -14.2 - 2.0），中心抬高至 y = 12.8 精准对齐高窗与二层大拱窗视线，绝不沉底；
 *    - 窗外中远景哥特书廊拱影与暖琥珀悬灯晕光，提供左右漫游多层 HD-2D 立体视差。
 * 3. 从星穹天窗与高窗倾泻而下的 6 组暖金×星蓝体积光尘（H.createSunbeamDustMotes）+ 穹顶旋升星辉微尘，零每帧 GC。
 */

const BACK_WALL_Z = -14.2;

// 4 扇三层既有哥特星辰高窗（与 library.js 精确对齐）
const HIGH_GOTHIC_WINDOWS = [
  { x: -17.6, y: 12.1, w: 2.4, h: 4.5, az: 0.22, theme: 'cobalt' },
  { x: -10.3, y: 12.1, w: 2.4, h: 4.5, az: 0.16, theme: 'starry' },
  { x: 10.3, y: 12.1, w: 2.4, h: 4.5, az: -0.16, theme: 'cobalt' },
  { x: 17.6, y: 12.1, w: 2.4, h: 4.5, az: -0.22, theme: 'starry' },
];

// 三层玫瑰窗左右空白墙段增设的一对纤细星穹侧尖拱窗（避开 ±6.1 书架与 ±3.27 玫瑰窗石环）
const FLANK_LANCET_WINDOWS = [
  { x: -4.0, y0: 10.1, springY: 13.55, apexY: 14.35, halfW: 0.54 },
  { x: 4.0, y0: 10.1, springY: 13.55, apexY: 14.35, halfW: 0.54 },
];

// 二层中央双联星穹中庭大拱窗（位于 x=0 主柱与 ±6.1 书架之间，令 hero 镜头直望螺旋书塔与星穹大殿）
const TIER2_GALLERY_ARCHES = [
  { x: -2.4, y0: 5.32, springY: 8.12, apexY: 9.48, halfW: 1.72 },
  { x: 2.4, y0: 5.32, springY: 8.12, apexY: 9.48, halfW: 1.72 },
];

// 一层两处天然无书架区（护墙板 y=2.2 之上、二层楼板 y=4.95 之下）的拱廊远景透窗
const TIER1_VISTA_ARCHES = [
  { x: -6.05, y0: 2.38, springY: 3.92, halfW: 1.04 },
  { x: 17.6, y0: 2.38, springY: 3.92, halfW: 1.04 },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -16.5, maxX: 16.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'library_layer_far';

  // 所有对 built.group 既有网格/材质的改动全部登记于此，dispose() 时 100% 逆序还原
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prev;
    });
  }

  function makeTranslucentTemporarily(mat, targetOpacity) {
    if (!mat) return;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = targetOpacity;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  function remapPlanarUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // =========================================================================
  // 1. 探测 library.js 既有后墙、天花、星穹圆盘、高窗玻璃与二层中央遮挡书架
  // =========================================================================
  const found = {
    backWall: null,
    ceiling: null,
    celestialDisc: null,
    roseDisc: null,
    highWinPanes: [],
    tier2CenterShelves: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    const seenShelves = new Set();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 后墙 PlaneGeometry(74, 17.5) at (0, 8.75, -14.2)
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 74) < 0.2 &&
        Math.abs((p.height || 0) - 17.5) < 0.2 &&
        Math.abs(tmpW.z - BACK_WALL_Z) < 0.2
      ) {
        found.backWall = obj;
        return;
      }

      // 天花板 PlaneGeometry(74, 34) at (0, 16.4, 0)
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 74) < 0.2 &&
        Math.abs((p.height || 0) - 34) < 0.2 &&
        Math.abs(tmpW.y - 16.4) < 0.2
      ) {
        found.ceiling = obj;
        return;
      }

      // 星穹天窗圆盘 CircleGeometry(9.4, 48) at (0, 16.18, -5.6)
      if (
        gType === 'CircleGeometry' &&
        Math.abs((p.radius || 0) - 9.4) < 0.15 &&
        Math.abs(tmpW.y - 16.18) < 0.2
      ) {
        found.celestialDisc = obj;
        return;
      }

      // 中央玫瑰花窗玻璃圆盘 CircleGeometry(2.95, 36) at (0, 12.1, -13.95)
      if (
        gType === 'CircleGeometry' &&
        Math.abs((p.radius || 0) - 2.95) < 0.12 &&
        Math.abs(tmpW.y - 12.1) < 0.25 &&
        Math.abs(tmpW.z - (-13.95)) < 0.3
      ) {
        found.roseDisc = obj;
        return;
      }

      // 4 扇三层哥特彩窗玻璃面 ShapeGeometry（H.createGothicWindow）at (x=±10.3/±17.6, y≈12.1, z≈-13.92)
      if (
        gType === 'ShapeGeometry' &&
        Math.abs(tmpW.y - 12.1) < 0.3 &&
        Math.abs(tmpW.z - (-13.92)) < 0.3 &&
        HIGH_GOTHIC_WINDOWS.some((w) => Math.abs(tmpW.x - w.x) < 0.35)
      ) {
        found.highWinPanes.push(obj);
        return;
      }

      // 二层中央遮挡星穹拱窗透景的书架主体（backPanel 实际位于 z ≈ -13.885，同时校验父级书架组 z ≈ -13.55）
      if (
        gType === 'BoxGeometry' &&
        (p.depth || 1) < 0.12 &&
        Math.abs((p.width || 0) - 2.54) < 0.24 &&
        Math.abs((p.height || 0) - 4.59) < 0.16 &&
        Math.abs(tmpW.z - (-13.885)) < 0.55 &&
        Math.abs(tmpW.y - 7.415) < 0.35 &&
        Math.abs(tmpW.x) < 3.8 &&
        obj.parent &&
        !seenShelves.has(obj.parent)
      ) {
        const parentW = new THREE.Vector3();
        obj.parent.getWorldPosition(parentW);
        if (Math.abs(parentW.z - (-13.55)) < 0.45 && Math.abs(parentW.y - 5.09) < 0.45) {
          seenShelves.add(obj.parent);
          found.tier2CenterShelves.push(obj.parent);
        }
      }
    });
  }

  function safeTex(fn) {
    try { return fn() || null; } catch (_) { return null; }
  }

  // 共享深石窗框内衬、窗外纹理石灰石 PBR、镀金线脚与星穹琉璃材质
  const ashlarNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.ashlar);
  const ashlarBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const ashlarRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const warmStoneMap = safeTex(() => worldTex && typeof worldTex.stoneWall === 'function' && worldTex.stoneWall('warm'));
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  function cloneTiled(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return tex || null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2b6a4,
    bumpMap: ashlarBump,
    bumpScale: 0.028,
    roughnessMap: ashlarRough,
    roughness: 0.74,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));

  const extLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xada291,
    map: cloneTiled(warmStoneMap, 2, 6),
    ...(ashlarNormal
      ? { normalMap: cloneTiled(ashlarNormal, 2, 6), normalScale: new THREE.Vector2(0.55, 0.55) }
      : { bumpMap: cloneTiled(ashlarBump, 2, 6), bumpScale: 0.026 }),
    roughnessMap: cloneTiled(ashlarRough, 2, 6),
    roughness: 0.80,
    metalness: 0.05,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b25c,
    emissive: new THREE.Color(0x5c4218),
    emissiveIntensity: 0.16,
    roughness: 0.27,
    metalness: 0.86,
    envMapIntensity: 1.36,
  }));

  const oculusBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x28426b,
    emissive: new THREE.Color(0x132644),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.84,
    envMapIntensity: 1.48,
  }));

  const starGlassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.16,
    roughness: 0.09,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  }));

  // =========================================================================
  // 2. 后墙无损透窗开孔 + 二层双联星穹中庭大拱窗 + 窗洞深石内衬
  // =========================================================================
  const canOpenTier2 = found.tier2CenterShelves.length > 0;
  if (canOpenTier2) {
    for (let i = 0; i < found.tier2CenterShelves.length; i++) {
      hideTemporarily(found.tier2CenterShelves[i]);
    }
  }

  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallShape = new THREE.Shape();
    wallShape.moveTo(-37, 0);
    wallShape.lineTo(37, 0);
    wallShape.lineTo(37, 17.5);
    wallShape.lineTo(-37, 17.5);
    wallShape.closePath();

    // 2a. 中央大玫瑰窗圆孔（内缩 0.04m 藏于玫瑰窗外环后，零侧视漏缝）
    const roseHole = new THREE.Path();
    roseHole.absarc(0, 12.1, 2.91, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    // 玫瑰窗深石筒壁内衬
    const roseRevealGeo = tracker.geo(new THREE.CylinderGeometry(2.94, 2.94, 0.62, 36, 1, true));
    roseRevealGeo.rotateX(Math.PI * 0.5);
    const roseReveal = new THREE.Mesh(roseRevealGeo, revealStoneMat);
    roseReveal.position.set(0, 12.1, BACK_WALL_Z - 0.16);
    group.add(roseReveal);

    // 2b. 4 扇三层哥特星辰高窗拱形开孔 + 深石内壁 + 双层细棂
    const revDepth = 0.58;
    const revZ = BACK_WALL_Z - 0.15;
    for (let i = 0; i < HIGH_GOTHIC_WINDOWS.length; i++) {
      const ws = HIGH_GOTHIC_WINDOWS[i];
      const hw = ws.w * 0.5 - 0.04;
      const y0 = ws.y - ws.h * 0.5 + 0.04;
      const springY = ws.y + ws.h * 0.5 - 0.06;

      const hole = new THREE.Path();
      hole.moveTo(ws.x - hw, y0);
      hole.lineTo(ws.x - hw, springY);
      hole.absarc(ws.x, springY, hw, Math.PI, 0, true);
      hole.lineTo(ws.x + hw, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      const jambH = springY - y0;
      const jGeo = tracker.geo(new THREE.BoxGeometry(0.1, jambH + 0.08, revDepth));
      const jL = new THREE.Mesh(jGeo, revealStoneMat);
      jL.position.set(ws.x - hw - 0.04, (y0 + springY) * 0.5, revZ);
      const jR = new THREE.Mesh(jGeo, revealStoneMat);
      jR.position.set(ws.x + hw + 0.04, (y0 + springY) * 0.5, revZ);
      const sill = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.24, 0.1, revDepth)),
        revealStoneMat
      );
      sill.position.set(ws.x, y0 - 0.04, revZ);

      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(hw + 0.02, hw + 0.02, revDepth, 18, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(ws.x, springY, revZ);

      // 窗洞深处黄金横楣，增强前后视差层次
      const transom = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2, 0.045, 0.08)),
        brassMat
      );
      transom.position.set(ws.x, y0 + jambH * 0.62, BACK_WALL_Z - 0.22);

      group.add(jL, jR, sill, soffit, transom);
    }

    // 2c. 玫瑰窗双侧纤细尖拱星穹透窗（升级为三联星穹大花窗构图）
    for (let i = 0; i < FLANK_LANCET_WINDOWS.length; i++) {
      const fw = FLANK_LANCET_WINDOWS[i];
      const fRise = fw.apexY - fw.springY;
      const hole = new THREE.Path();
      hole.moveTo(fw.x - fw.halfW, fw.y0);
      hole.lineTo(fw.x - fw.halfW, fw.springY);
      hole.quadraticCurveTo(fw.x - fw.halfW * 0.96, fw.springY + fRise * 0.6, fw.x, fw.apexY);
      hole.quadraticCurveTo(fw.x + fw.halfW * 0.96, fw.springY + fRise * 0.6, fw.x + fw.halfW, fw.springY);
      hole.lineTo(fw.x + fw.halfW, fw.y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 斜角尖拱石框（居中包夹 BACK_WALL_Z 零漏缝）
      const arch = H.createExtrudedGothicArch(tracker, {
        width: fw.halfW * 2.02,
        height: fw.apexY - fw.y0 + 0.24,
        frameWidth: 0.16,
        depth: 0.36,
        springRatio: (fw.springY - fw.y0) / (fw.apexY - fw.y0 + 0.24),
        color: 0xd9cfc0,
        accentColor: 0xe3bd64,
        tracery: true,
        pillarBases: false,
        withShadow: false,
      });
      arch.position.set(fw.x, fw.y0 - 0.04, BACK_WALL_Z + 0.05);
      group.add(arch);

      const paneShape = new THREE.Shape();
      paneShape.moveTo(-fw.halfW, 0);
      paneShape.lineTo(fw.halfW, 0);
      paneShape.lineTo(fw.halfW, fw.springY - fw.y0);
      paneShape.quadraticCurveTo(fw.halfW * 0.96, fw.springY - fw.y0 + fRise * 0.6, 0, fw.apexY - fw.y0);
      paneShape.quadraticCurveTo(-fw.halfW * 0.96, fw.springY - fw.y0 + fRise * 0.6, -fw.halfW, fw.springY - fw.y0);
      paneShape.closePath();
      const paneGeo = tracker.geo(new THREE.ShapeGeometry(paneShape, 18));
      remapPlanarUv(paneGeo, -fw.halfW, fw.halfW * 2, 0, fw.apexY - fw.y0);
      const pane = new THREE.Mesh(paneGeo, starGlassSheenMat);
      pane.position.set(fw.x, fw.y0, BACK_WALL_Z - 0.04);
      group.add(pane);
    }

    // 2d. 二层中央双联星穹中庭大拱窗（让 hero 机位黄金视野直接透望 library_far.webp 螺旋书塔！）
    if (canOpenTier2) {
      for (let i = 0; i < TIER2_GALLERY_ARCHES.length; i++) {
        const ga = TIER2_GALLERY_ARCHES[i];
        const gRise = ga.apexY - ga.springY;
        const hole = new THREE.Path();
        hole.moveTo(ga.x - ga.halfW, ga.y0);
        hole.lineTo(ga.x - ga.halfW, ga.springY);
        hole.quadraticCurveTo(ga.x - ga.halfW * 0.96, ga.springY + gRise * 0.6, ga.x, ga.apexY);
        hole.quadraticCurveTo(ga.x + ga.halfW * 0.96, ga.springY + gRise * 0.6, ga.x + ga.halfW, ga.springY);
        hole.lineTo(ga.x + ga.halfW, ga.y0);
        hole.closePath();
        wallShape.holes.push(hole);

        // 精雕哥特斜角尖拱大窗框与上缘四叶草窗肋（居中包夹 BACK_WALL_Z 零漏缝）
        const archFrame = H.createExtrudedGothicArch(tracker, {
          width: ga.halfW * 2.0,
          height: ga.apexY - ga.y0 + 0.28,
          frameWidth: 0.22,
          depth: 0.46,
          springRatio: (ga.springY - ga.y0) / (ga.apexY - ga.y0 + 0.28),
          color: 0xd9cfc0,
          accentColor: 0xe3bd64,
          tracery: true,
          pillarBases: true,
          withShadow: false,
        });
        archFrame.position.set(ga.x, ga.y0 - 0.06, BACK_WALL_Z + 0.06);
        group.add(archFrame);

        // 窗台厚石压板与黄铜扶栏细杆
        const ledge = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(ga.halfW * 2.24, 0.16, 0.56)),
          revealStoneMat
        );
        ledge.position.set(ga.x, ga.y0 - 0.08, BACK_WALL_Z + 0.06);
        const giltRail = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(ga.halfW * 2.0, 0.045, 0.06)),
          brassMat
        );
        giltRail.position.set(ga.x, ga.y0 + 0.86, BACK_WALL_Z + 0.08);
        const glassShape = new THREE.Shape();
        glassShape.moveTo(-ga.halfW, 0);
        glassShape.lineTo(ga.halfW, 0);
        glassShape.lineTo(ga.halfW, ga.springY - ga.y0);
        glassShape.quadraticCurveTo(ga.halfW * 0.96, ga.springY - ga.y0 + gRise * 0.6, 0, ga.apexY - ga.y0);
        glassShape.quadraticCurveTo(-ga.halfW * 0.96, ga.springY - ga.y0 + gRise * 0.6, -ga.halfW, ga.springY - ga.y0);
        glassShape.closePath();
        const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 20));
        remapPlanarUv(glassGeo, -ga.halfW, ga.halfW * 2, 0, ga.apexY - ga.y0);
        const glass = new THREE.Mesh(glassGeo, starGlassSheenMat);
        glass.position.set(ga.x, ga.y0, BACK_WALL_Z - 0.06);

        // 纤细垂肋不遮视景，只强调阿斯拉星穹落地花窗建筑感
        for (const ox of [-ga.halfW * 0.36, ga.halfW * 0.36]) {
          const mullion = new THREE.Mesh(
            tracker.geo(new THREE.BoxGeometry(0.055, ga.springY - ga.y0 + 0.35, 0.12)),
            revealStoneMat
          );
          mullion.position.set(ga.x + ox, (ga.y0 + ga.springY) * 0.5 + 0.14, BACK_WALL_Z - 0.02);
          group.add(mullion);
        }
        group.add(ledge, giltRail, glass);
      }
    }

    // 2e. 一层两处天然无书架区的低拱景深透窗（y = 2.38..4.95）
    for (let i = 0; i < TIER1_VISTA_ARCHES.length; i++) {
      const va = TIER1_VISTA_ARCHES[i];
      const hole = new THREE.Path();
      hole.moveTo(va.x - va.halfW, va.y0);
      hole.lineTo(va.x - va.halfW, va.springY);
      hole.absarc(va.x, va.springY, va.halfW, Math.PI, 0, true);
      hole.lineTo(va.x + va.halfW, va.y0);
      hole.closePath();
      wallShape.holes.push(hole);

      const archLow = H.createExtrudedGothicArch(tracker, {
        width: va.halfW * 2.02,
        height: va.springY + va.halfW - va.y0 + 0.2,
        frameWidth: 0.16,
        depth: 0.36,
        springRatio: 0.58,
        color: 0xcfc4b2,
        accentColor: 0xdcb45c,
        tracery: false,
        pillarBases: false,
        withShadow: false,
      });
      archLow.position.set(va.x, va.y0 - 0.04, BACK_WALL_Z + 0.05);
      const paneLowShape = new THREE.Shape();
      paneLowShape.moveTo(-va.halfW, 0);
      paneLowShape.lineTo(va.halfW, 0);
      paneLowShape.lineTo(va.halfW, va.springY - va.y0);
      paneLowShape.absarc(0, va.springY - va.y0, va.halfW, 0, Math.PI, false);
      paneLowShape.closePath();
      const paneLowGeo = tracker.geo(new THREE.ShapeGeometry(paneLowShape, 20));
      remapPlanarUv(paneLowGeo, -va.halfW, va.halfW * 2, 0, va.springY + va.halfW - va.y0);
      const paneLow = new THREE.Mesh(paneLowGeo, starGlassSheenMat);
      paneLow.position.set(va.x, va.y0, BACK_WALL_Z - 0.06);
      group.add(archLow, paneLow);
    }

    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 18));
    remapPlanarUv(wallGeo, -37, 74, 0, 17.5);
    // 复用 library.js 原后墙材质（不交 tracker.mat 托管，防止提前销毁基底材质）
    const wallMesh = new THREE.Mesh(wallGeo, found.backWall.material);
    wallMesh.position.set(0, 0, BACK_WALL_Z);
    wallMesh.receiveShadow = true;
    group.add(wallMesh);
  }

  // 2f. 将原玫瑰花窗与 4 扇高窗玻璃无损设为清透琉璃，清晰透出窗外 library_far.webp 星穹书塔
  const translucentGlassMats = [];
  if (found.roseDisc && found.roseDisc.material) {
    makeTranslucentTemporarily(found.roseDisc.material, 0.36);
    translucentGlassMats.push({ mat: found.roseDisc.material, baseOp: 0.36 });
  }
  for (let i = 0; i < found.highWinPanes.length; i++) {
    const mat = found.highWinPanes[i].material;
    if (mat) {
      makeTranslucentTemporarily(mat, 0.62);
      translucentGlassMats.push({ mat, baseOp: 0.62 });
    }
  }

  // =========================================================================
  // 3. 星穹天窗天花无损开圆孔 + 3D 深空星雾穹窿 + 三重旋转黄金星轨浑天仪环
  // =========================================================================
  if (found.ceiling) {
    hideTemporarily(found.ceiling);

    const ceilShape = new THREE.Shape();
    ceilShape.moveTo(-37, -17);
    ceilShape.lineTo(37, -17);
    ceilShape.lineTo(37, 17);
    ceilShape.lineTo(-37, 17);
    ceilShape.closePath();

    // rotateX(+PI/2) 后局部 y=-5.6 精确映射到世界 z=-5.6，与星穹天窗严丝合缝对齐
    const oculusHole = new THREE.Path();
    oculusHole.absarc(0, -5.6, 9.32, 0, Math.PI * 2, true);
    ceilShape.holes.push(oculusHole);

    const ceilGeo = tracker.geo(new THREE.ShapeGeometry(ceilShape, 28));
    const ceilMesh = new THREE.Mesh(ceilGeo, found.ceiling.material);
    ceilMesh.rotation.x = Math.PI * 0.5;
    ceilMesh.position.set(0, 16.4, 0);
    group.add(ceilMesh);
  }

  if (found.celestialDisc && found.celestialDisc.material) {
    makeTranslucentTemporarily(found.celestialDisc.material, 0.44);
  }

  // 穹顶星穹深空球冠（置于 y = 16.25 之上，透过半透星图天窗仰望见浩瀚深空星雾）
  const oculusGroup = new THREE.Group();
  oculusGroup.name = 'library_far_celestial_oculus';
  oculusGroup.position.set(0, 16.3, -5.6);

  const nebulaDomeMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: 0.45 },
      uDusk: { value: 0.7 },
      uFlash: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      void main() {
        vLocal = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      uniform float uDusk;
      uniform float uFlash;
      varying vec3 vLocal;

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
        vec2 uv = vLocal.xz * 2.4;
        float n1 = noise(uv + vec2(uTime * 0.03, -uTime * 0.02));
        float n2 = noise(uv * 2.3 - vec2(uTime * 0.04, uTime * 0.025));
        float neb = smoothstep(0.28, 0.86, n1 * 0.62 + n2 * 0.38);

        vec3 baseCol = mix(vec3(0.05, 0.12, 0.32), vec3(0.02, 0.05, 0.16), uNight);
        vec3 cyanBand = vec3(0.22, 0.52, 0.96) * neb * (0.58 + uNight * 0.35);
        vec3 goldMist = vec3(0.95, 0.76, 0.36) * smoothstep(0.55, 0.95, n2) * (0.28 + uDusk * 0.32);

        // 细密繁星闪烁
        vec2 cell = floor(uv * 22.0);
        vec2 fcell = fract(uv * 22.0) - 0.5;
        float starSeed = hash(cell);
        float star = step(0.955, starSeed) * exp(-dot(fcell, fcell) * 52.0);
        float tw = 0.65 + 0.35 * sin(uTime * 2.6 + starSeed * 62.8);
        vec3 col = baseCol + cyanBand + goldMist + vec3(0.96, 0.98, 1.0) * star * tw * 1.45;
        col += vec3(0.65, 0.82, 1.0) * uFlash * 0.45;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const nebulaDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(9.6, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    nebulaDomeMat
  );
  nebulaDome.position.y = -0.15;
  oculusGroup.add(nebulaDome);

  // 三重立体旋转黄金星轨浑天仪环（低悬于天窗之下 y = 14.35，与远景画幅中浑天仪形成立体呼应）
  const armillaryPivot = new THREE.Group();
  armillaryPivot.position.set(0, -1.75, 0);

  const ringOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(6.8, 0.11, 10, 56)), brassMat);
  ringOuter.rotation.x = Math.PI * 0.5 + 0.16;

  const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.95, 0.085, 10, 48)), oculusBluedSteelMat);
  ringMid.rotation.set(Math.PI * 0.5 - 0.24, 0.3, 0.18);

  const ringInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.15, 0.072, 10, 42)), brassMat);
  ringInner.rotation.set(Math.PI * 0.5 + 0.34, -0.25, -0.22);

  // 星轨环上镶嵌 12 颗微光冰蓝星晶宝石
  const starGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.68,
    roughness: 0.14,
    metalness: 0.20,
  }));
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const gem = new THREE.Mesh(gemGeo, starGemMat);
    gem.position.set(Math.cos(a) * 6.8, Math.sin(a) * 6.8, 0);
    ringOuter.add(gem);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gem = new THREE.Mesh(gemGeo, starGemMat);
    gem.scale.setScalar(0.75);
    gem.position.set(Math.cos(a) * 4.95, Math.sin(a) * 4.95, 0);
    ringMid.add(gem);
  }

  // 中央悬吊冰蓝星晶核与柔和星芒晕光（通透克制不过曝）
  const coreStarMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 0.68,
    roughness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const coreStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.68, 1)), coreStarMat);
  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(2.35, 2.35, 1);

  armillaryPivot.add(ringOuter, ringMid, ringInner, coreStar, coreHalo);
  oculusGroup.add(armillaryPivot);
  group.add(oculusGroup);

  // =========================================================================
  // 4. 全景弧幕 assets/world3d/backdrops/library_far.webp（严格置于后墙外侧）
  //    几何校核：width=86, height=25.5, curveRadius=108 =>
  //    thetaMax = 43/108 = 0.3981 rad => deltaZ = (1 - cos(0.3981))*108 = 8.43m
  //    中心 z = -24.8 => 弧端最前处 z = -16.37 < BACK_WALL_Z - 2.1 (-16.3)，零穿墙！
  //    中心抬高至 y = 12.8（覆盖 y ∈ [0.05, 25.55]），螺旋书塔与星穹大殿精准对齐二/三层大窗！
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/library_far.webp',
    fallbackType: 'academy',
    width: 86,
    height: 25.5,
    curveRadius: 108,
    fog: true,
    opacity: 1.0,
    tint: 0xf4f8ff,
    edgeFade: false,
    emissiveIntensity: 0.58,
    parallax: 0.085,
    segsX: 44,
    segsY: 6,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 12.8, -24.8);
  group.add(backdrop.group);

  // 4b. 窗外中远景景深构件（z = -15.6 ~ -18.8，严格位于后墙与弧幕之间，增加左右漫游立体视差）
  const extVistaGroup = new THREE.Group();
  extVistaGroup.name = 'library_far_exterior_atrium_depth';

  // 窗外左右对称哥特远景书塔石灰石拱柱（外移至 ±8.6，完全让出 TIER1_VISTA_ARCHES[0] x=-6.05 与高层彩窗视景）
  const extPillarXs = [-21.5, -13.8, -8.6, 8.6, 13.8, 21.5];
  const extColGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 16.5, 16));
  const extBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.56, 0.64, 1.15, 12));
  const extCapGeo = tracker.geo(new THREE.CylinderGeometry(0.62, 0.44, 0.72, 12));
  const extRingGeo = tracker.geo(new THREE.TorusGeometry(0.51, 0.06, 8, 20));
  extRingGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < extPillarXs.length; i++) {
    const ex = extPillarXs[i];
    const ez = i === 2 || i === 3 ? -17.8 : -16.8;
    const col = new THREE.Mesh(extColGeo, extLimestoneMat);
    col.position.set(ex, 8.25, ez);
    const colBase = new THREE.Mesh(extBaseGeo, extLimestoneMat);
    colBase.position.set(ex, 0.575, ez);
    const colCap = new THREE.Mesh(extCapGeo, extLimestoneMat);
    colCap.position.set(ex, 15.85, ez);
    const r1 = new THREE.Mesh(extRingGeo, brassMat);
    r1.position.set(ex, 6.4, ez);
    const r2 = new THREE.Mesh(extRingGeo, brassMat);
    r2.position.set(ex, 11.4, ez);
    extVistaGroup.add(col, colBase, colCap, r1, r2);
  }

  // 窗外远景暖琥珀悬灯微光（6 盏，与 library_far.webp 中的螺旋书塔暖灯遥相呼应）
  const extLanternHalos = [];
  const extLanternSpecs = [
    { x: -17.6, y: 12.2, z: -16.5, s: 2.35, col: 0xffd584 },
    { x: -10.3, y: 12.6, z: -17.0, s: 2.45, col: 0xffd584 },
    { x: -3.2, y: 8.6, z: -17.6, s: 2.2, col: 0xffe09a },
    { x: 3.2, y: 8.6, z: -17.6, s: 2.2, col: 0xffe09a },
    { x: 10.3, y: 12.6, z: -17.0, s: 2.45, col: 0xffd584 },
    { x: 17.6, y: 12.2, z: -16.5, s: 2.35, col: 0xffd584 },
  ];
  const extOrbGeo = tracker.geo(new THREE.SphereGeometry(0.14, 8, 8));
  const extOrbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3cc }));

  for (let i = 0; i < extLanternSpecs.length; i++) {
    const ls = extLanternSpecs[i];
    const orb = new THREE.Mesh(extOrbGeo, extOrbMat);
    orb.position.set(ls.x, ls.y, ls.z);
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: ls.col,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.set(ls.x, ls.y, ls.z + 0.15);
    halo.scale.set(ls.s, ls.s, 1);
    extVistaGroup.add(orb, halo);
    extLanternHalos.push({ mat: hMat, phase: i * 1.15 });
  }

  // 窗外柔和星雾空气透视薄层（z = -15.45，衔接室内与 library_far.webp 的大气纵深）
  const starMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x8bb8f8) },
      uOpacity: { value: 0.13 },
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
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float wave = 0.5 + 0.5 * sin(vUv.x * 14.0 + uTime * 0.25) * cos(vUv.y * 8.0 - uTime * 0.18);
        float vertical = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float alpha = vertical * (0.62 + 0.38 * wave) * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const starMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(52, 16.5)),
    starMistMat
  );
  starMistPlane.position.set(0, 8.8, -15.45);
  extVistaGroup.add(starMistPlane);
  group.add(extVistaGroup);

  // =========================================================================
  // 5. R7 暖金 × 星蓝体积光柱微尘群（H.createSunbeamDustMotes）+ 穹顶旋升星尘
  // =========================================================================
  const moteDensity = isSoftware ? 0.68 : 1.0;
  const moteHandles = [];

  // 5a. 从星穹天窗与后壁高彩窗 35° 斜泻入殿的细腻香槟金微尘束（与 35° 体积光柱同向对齐 rx=-0.54）
  const beamConfigs = [
    { x: -4.6, y: 9.2, z: -4.4, w: 3.6, h: 11.2, d: 4.8, rx: -0.54, rz: 0.14, count: 44, size: 5.0, op: 0.30, seed: 401, colors: [0xffe6b0, 0xf6d898, 0xffecbf, 0xe8c882] },
    { x: 4.8, y: 9.2, z: -4.4, w: 3.6, h: 11.2, d: 4.8, rx: -0.54, rz: 0.14, count: 44, size: 5.0, op: 0.30, seed: 419, colors: [0xffe6b0, 0xf6d898, 0xffecbf, 0xe8c882] },
    { x: -9.2, y: 7.4, z: -9.8, w: 3.4, h: 10.0, d: 4.2, rx: -0.56, rz: 0.16, count: 42, size: 4.5, op: 0.28, seed: 433, colors: [0xffe6b0, 0xf2d292, 0xffedb8, 0xe6c680] },
    { x: 11.4, y: 7.4, z: -9.8, w: 3.4, h: 10.0, d: 4.2, rx: -0.56, rz: 0.16, count: 42, size: 4.5, op: 0.28, seed: 467, colors: [0xffe6b0, 0xf2d292, 0xffedb8, 0xe6c680] },
    { x: -16.5, y: 7.4, z: -9.8, w: 3.0, h: 9.2, d: 3.8, rx: -0.56, rz: 0.16, count: 34, size: 4.5, op: 0.26, seed: 503, colors: [0xffe6b0, 0xf4d698, 0xe8c882] },
    { x: 18.7, y: 7.4, z: -9.8, w: 3.0, h: 9.2, d: 3.8, rx: -0.56, rz: 0.16, count: 34, size: 4.5, op: 0.26, seed: 541, colors: [0xffe6b0, 0xf4d698, 0xe8c882] },
    // 窗外星穹远景漂浮星芒微尘（严格置于 z = -17.2，丰富透窗纵深）
    { x: 0.0, y: 10.4, z: -17.2, w: 38.0, h: 10.5, d: 3.6, rx: 0, rz: 0, count: 78, size: 5.5, op: 0.32, seed: 601, colors: [0xffe6b0, 0xf5d799, 0xdbeafe, 0xffecbf], exterior: true },
  ];

  for (let i = 0; i < beamConfigs.length; i++) {
    const bc = beamConfigs[i];
    const mh = H.createSunbeamDustMotes(tracker, {
      count: Math.round(bc.count * moteDensity),
      width: bc.w,
      height: bc.h,
      depth: bc.d,
      colors: bc.colors,
      size: bc.size,
      opacity: bc.op,
      speed: bc.exterior ? 0.2 : 0.28,
      seed: bc.seed,
    });
    mh.group.position.set(bc.x, bc.y, bc.z);
    mh.group.rotation.set(bc.rx, 0, bc.rz);
    group.add(mh.group);
    moteHandles.push({ handle: mh, baseOp: bc.op, exterior: !!bc.exterior });
  }

  // 5b. 穹顶浑天仪周围缓慢螺旋上升的星辉微粒（预分配 TypedArray，零每帧 GC）
  const starCount = Math.round(140 * moteDensity);
  const starPos = new Float32Array(starCount * 3);
  const starAngles = new Float32Array(starCount);
  const starRadii = new Float32Array(starCount);
  const starHeights = new Float32Array(starCount);
  const starSpeeds = new Float32Array(starCount);
  let rngState = 20260603;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < starCount; i++) {
    const a = nextRand() * Math.PI * 2;
    const r = 1.4 + nextRand() * 7.6;
    const h = -4.2 + nextRand() * 5.2;
    starAngles[i] = a;
    starRadii[i] = r;
    starHeights[i] = h;
    starSpeeds[i] = (0.06 + nextRand() * 0.14) * (i % 2 === 0 ? 1 : -1);
    starPos[i * 3] = Math.cos(a) * r;
    starPos[i * 3 + 1] = h;
    starPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const starGeo = tracker.geo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = tracker.mat(new THREE.PointsMaterial({
    map: glowTex,
    color: 0xffe6b0,
    size: 0.11,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starRingPoints = new THREE.Points(starGeo, starMat);
  oculusGroup.add(starRingPoints);

  // =========================================================================
  // 6. 实时帧更新（零每帧 GC，全面响应昼夜/天气/雷电/相机视差）
  // =========================================================================
  const colMistDay = new THREE.Color(0xbce0ff);
  const colMistDusk = new THREE.Color(0xd8b48a);
  const colMistNight = new THREE.Color(0x4c78c8);
  const colStarDay = new THREE.Color(0xffe6b0);
  const colStarNight = new THREE.Color(0xf0d6a0);
  const colBackdropEm = new THREE.Color(0xeef5ff);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor !== undefined ? e.duskFactor : 0.65;
    const night = e.nightFactor || 0;
    const flash = e.lightningFlash || 0;
    const fogD = e.fogDensity || 0;

    // 6a. 全景弧幕相机视差与昼夜色调联动
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -16.5, camMeta.maxX ?? 16.5);
    backdrop.update(elapsed, e, camX);
    if (backdrop.material) {
      backdrop.material.emissive.copy(colBackdropEm);
      backdrop.material.emissiveIntensity =
        0.52 + sun * 0.22 + dusk * 0.2 + night * 0.16 + flash * 0.55;
    }

    // 6b. 穹顶深空星云与三重黄金星轨浑天仪旋转
    nebulaDomeMat.uniforms.uTime.value = elapsed;
    nebulaDomeMat.uniforms.uNight.value = night;
    nebulaDomeMat.uniforms.uDusk.value = dusk;
    nebulaDomeMat.uniforms.uFlash.value = flash;

    ringOuter.rotation.z = elapsed * 0.065;
    ringMid.rotation.z = -elapsed * 0.105;
    ringMid.rotation.y = 0.3 + Math.sin(elapsed * 0.22) * 0.12;
    ringInner.rotation.z = elapsed * 0.155;
    coreStar.rotation.y = elapsed * 0.55;
    coreStar.rotation.x = Math.sin(elapsed * 0.7) * 0.25;
    coreStarMat.emissiveIntensity = Math.min(1.22, 0.78 + night * 0.28 + dusk * 0.10 + 0.06 * Math.sin(elapsed * 2.2));
    starGemMat.emissiveIntensity = Math.min(1.20, 0.72 + night * 0.34 + 0.10 * Math.sin(elapsed * 2.8));
    coreHaloMat.opacity = Math.min(0.46, 0.26 + night * 0.14 + 0.05 * Math.sin(elapsed * 2.0));

    // 6c. 穹顶旋升星尘更新（原地写回 Float32Array，零 GC）
    const pArr = starGeo.attributes.position.array;
    for (let i = 0; i < starCount; i++) {
      starAngles[i] += starSpeeds[i] * safeDt;
      starHeights[i] += 0.22 * safeDt;
      if (starHeights[i] > 1.2) starHeights[i] = -4.2;
      const a = starAngles[i];
      const r = starRadii[i];
      pArr[i * 3] = Math.cos(a) * r;
      pArr[i * 3 + 1] = starHeights[i];
      pArr[i * 3 + 2] = Math.sin(a) * r;
    }
    starGeo.attributes.position.needsUpdate = true;
    tmpCol.copy(colStarDay).lerp(colStarNight, Math.min(1, night * 0.9 + 0.25));
    starMat.color.copy(tmpCol);
    starMat.opacity = Math.min(0.86, 0.44 + night * 0.32 + dusk * 0.12);

    // 6d. 窗外空气透视星雾与暖琥珀悬灯微颤
    tmpCol.copy(colMistDay);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.52);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.78);
    starMistMat.uniforms.uTime.value = elapsed;
    starMistMat.uniforms.uColor.value.copy(tmpCol);
    starMistMat.uniforms.uOpacity.value = 0.1 + fogD * 0.22 + dusk * 0.05 + night * 0.07;

    const extLampLevel = 0.36 + dusk * 0.34 + night * 0.44;
    for (let i = 0; i < extLanternHalos.length; i++) {
      const h = extLanternHalos[i];
      const fl = 0.92 + 0.08 * Math.sin(elapsed * 4.4 + h.phase);
      h.mat.opacity = Math.min(0.82, extLampLevel * fl);
    }

    // 6e. 同步半透彩窗琉璃微调（夜晚更通透清冷，白昼略增彩纹饱和）
    for (let i = 0; i < translucentGlassMats.length; i++) {
      const g = translucentGlassMats[i];
      g.mat.opacity = g.baseOp + sun * 0.06 - night * 0.05;
    }

    // 6f. 6 组体积光柱微尘群更新
    for (let i = 0; i < moteHandles.length; i++) {
      const m = moteHandles[i];
      m.handle.update(safeDt, elapsed, e);
      if (m.handle.material && m.handle.material.uniforms && m.handle.material.uniforms.uOpacity) {
        const mult = m.exterior
          ? (0.76 + night * 0.4 + dusk * 0.22)
          : (0.72 + sun * 0.28 + dusk * 0.32 + night * 0.18);
        m.handle.material.uniforms.uOpacity.value = Math.min(0.92, m.baseOp * mult);
      }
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
 * js/world3d/layers/library/near.js
 * 阿斯拉 · 星穹藏书图书馆（library）近景框景、中景立面解积木化与地坪扎根层
 *
 * 严格零外部模块引入：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R6 垂旗 + 实机纠偏）：
 * 1. R2 电影级前景宽跨胡桃木凹槽壁柱拱框（z = 4.55 > walkBounds.maxZ + 0.5）：
 *    - 5 跨高挑斜角哥特胡桃木拱框（H.createExtrudedGothicArch），中央主跨扩宽至 ±9.80m（净宽 19.08m、高 11.4m），
 *      彻底敞开右翼禁书展柜、推书车与螺旋铁梯视野；
 *    - 4 组精雕凹槽胡桃木壁柱 + 护墙线脚面板 + 无缝大理石阶梯台座 + 深蓝/酒红金边帷幕与贴合丝绸流苏束带。
 * 2. R3 中景书塔立面解积木化：
 *    - 4 扇三层哥特高窗增补斜角尖拱石框与四叶草窗肋，玫瑰窗增补 12 瓣辐射石肋与星芒铜钉；
 *    - 垂挂 8 面阿斯拉学院四系学派长垂挂旗（H.createDrapedFabricBanner），均由锻铁壁托/拱肋抱箍与双黄铜吊链实体悬挂；
 *    - 可逆替换纪念林花木小门上 8 颗粗糙二十面体绿球为高精垂挂常春藤（H.createLayeredFoliageCluster, ivy）。
 * 3. R4 全员接触阴影扎根：
 *    - 为全部书架、螺旋铁梯、阅读长桌与阅览椅、双人据点桌、目录仪、展柜、借阅台、天球仪、巨柱、食堂门廊与前景壁柱精铺接触阴影。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'library_layer_near';

  const restorers = [];
  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -22,
    maxX: 22,
    minZ: -2.8,
    maxZ: 3.0,
  };
  // 严格位于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.5），且在 props(7.11)/near(9.48) 机位前留足纵深
  const frontArchZ = Math.max((walkBounds.maxZ || 3.0) + 1.55, 4.55);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  function safeTex(fn) {
    try { return fn() || null; } catch (_) { return null; }
  }

  const plasterNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.plaster);
  const plasterBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.plaster);
  const plasterRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.plaster);
  const marbleNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.marble);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);
  const walnutNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.walnut);
  const walnutBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.walnut);
  const walnutRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.walnut);
  const ironBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const darkWoodMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('dark').map);

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.32, bumpScale = 0.018) {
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

  function refineArchMaterial(arch, kind = 'plaster') {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    if (kind === 'walnut') {
      if (walnutNormal) {
        sm.normalMap = walnutNormal;
        sm.normalScale = new THREE.Vector2(0.36, 0.36);
        sm.bumpMap = null;
        sm.bumpScale = 0;
      } else {
        sm.normalMap = null;
        sm.bumpMap = walnutBump || null;
        sm.bumpScale = 0.022;
      }
      sm.roughnessMap = walnutRough || null;
      sm.roughness = 0.56;
      sm.metalness = 0.08;
      sm.needsUpdate = true;
      return arch;
    }
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    if (nMap) {
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(isMarble ? 0.26 : 0.32, isMarble ? 0.26 : 0.32);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.016;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.64 : 0.74;
    sm.needsUpdate = true;
    return arch;
  }

  // =========================================================================
  // 共享 PBR 纯净整石、雪瓷大理石与雕花胡桃木材质库（全由 tracker 统一释放）
  // =========================================================================
  const mats = {
    walnutCarved: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52321e,
      map: cloneRepeatMap(darkWoodMap, 2, 4),
      bumpMap: walnutBump,
      bumpScale: 0.026,
      roughnessMap: walnutRough,
      roughness: 0.52,
      metalness: 0.08,
    })),
    walnutDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x382113,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.56,
      metalness: 0.08,
    })),
    carvedStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbeb3a2,
      ...makeStoneSurface('plaster', 1, 4, 0.34, 0.018),
      roughness: 0.78,
      metalness: 0.05,
    })),
    carvedWarmTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb5a996,
      ...makeStoneSurface('plaster', 1, 1, 0.36, 0.020),
      roughness: 0.76,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2b59f,
      normalMap: plasterNormal || marbleNormal || null,
      ...(plasterNormal || marbleNormal ? { normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.45,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4ac54,
      roughness: 0.28,
      metalness: 0.88,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3c679,
      roughness: 0.25,
      metalness: 0.9,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c5b2d,
      roughness: 0.38,
      metalness: 0.84,
    })),
    castIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x202736,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.44,
      metalness: 0.86,
    })),
    silkCordGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc9a353,
      roughness: 0.72,
      metalness: 0.22,
    })),
  };

  const swayingFabrics = [];
  const swayingFoliage = [];

  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101522 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级前景宽跨胡桃木凹槽壁柱拱框（中央主跨扩宽至 ±9.8，彻底敞开右翼禁书展柜/推书车/螺旋梯视野）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'library_near_foreground_pilaster_arcade';
  group.add(fgGroup);

  // 5 跨高挑斜角胡桃木哥特拱框：中央主跨净宽 19.08m（柱心 ±9.80m），拱顶高 11.4m，优雅框边不挡主体
  const frontArchSpecs = [
    { x: -23.4, width: 5.48 },
    { x: -15.1, width: 10.08 },
    { x: 0.0, width: 19.08 },
    { x: 15.1, width: 10.08 },
    { x: 23.4, width: 5.48 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = refineArchMaterial(H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 11.4,
      frameWidth: 0.52,
      depth: 0.62,
      springRatio: 0.68,
      color: 0x563520,
      accentColor: 0xdeb860,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    }), 'walnut');
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景顶部轻巧镂空雕花胡桃木金线眉梁（置于 y = 11.54，不封顶墙，保证仰视星穹穹顶通透）
  const fgTopBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54.0, 0.34, 0.72)),
    mats.walnutCarved
  );
  fgTopBeam.position.set(0, 11.54, frontArchZ);
  const fgGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54.1, 0.075, 0.78)),
    mats.champagneGold
  );
  fgGoldLine.position.set(0, 11.36, frontArchZ);
  fgGroup.add(fgTopBeam, fgGoldLine);

  // 4 组精雕凹槽胡桃木壁柱 + 护墙线脚面板（无缝包裹拱脚入台座，彻底消灭积木假书与穿模黑缝）
  const coupledPierXs = [-20.4, -9.8, 9.8, 20.4];
  const pierSubPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.30, 0.16, 0.90));
  const pierUpperPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.30, 0.80));
  const pierPlinthCollarGeo = tracker.geo(new THREE.BoxGeometry(1.20, 0.055, 0.84));
  const pierDadoBodyGeo = tracker.geo(new THREE.BoxGeometry(1.06, 1.72, 0.74));
  const pierDadoFrameGeo = tracker.geo(new THREE.BoxGeometry(0.84, 1.38, 0.78));
  const pierDadoInsetGeo = tracker.geo(new THREE.BoxGeometry(0.68, 1.22, 0.805));
  const pierDadoRailGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.12, 0.84));
  const pierShaftCoreGeo = tracker.geo(new THREE.BoxGeometry(1.02, 5.28, 0.72));
  const pierFluteColGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.056, 5.18, 10));
  const pierAstragalGeo = tracker.geo(new THREE.BoxGeometry(1.14, 0.08, 0.82));
  const pierCapTier1Geo = tracker.geo(new THREE.BoxGeometry(1.18, 0.16, 0.84));
  const pierCapTier2Geo = tracker.geo(new THREE.BoxGeometry(1.30, 0.22, 0.90));
  const pierGoldFilletGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.055, 0.93));
  const pierRosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16));
  pierRosetteGeo.rotateX(Math.PI * 0.5);
  const cornerStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));

  for (let p = 0; p < coupledPierXs.length; p++) {
    const px = coupledPierXs[p];

    // 阶梯大理石基座无缝严实包裹拱柱底端（零黑缝穿模）
    const subPlinth = new THREE.Mesh(pierSubPlinthGeo, mats.marblePlinth);
    subPlinth.position.set(px, 0.08, frontArchZ);
    const upperPlinth = new THREE.Mesh(pierUpperPlinthGeo, mats.marblePlinth);
    upperPlinth.position.set(px, 0.31, frontArchZ);
    const plinthCollar = new THREE.Mesh(pierPlinthCollarGeo, mats.antiqueGold);
    plinthCollar.position.set(px, 0.48, frontArchZ);

    // 下段雕花胡桃木护墙线脚面板（Wainscoting Dado）
    const dadoBody = new THREE.Mesh(pierDadoBodyGeo, mats.walnutCarved);
    dadoBody.position.set(px, 1.36, frontArchZ);
    const dadoFrame = new THREE.Mesh(pierDadoFrameGeo, mats.antiqueBronze);
    dadoFrame.position.set(px, 1.36, frontArchZ);
    const dadoInset = new THREE.Mesh(pierDadoInsetGeo, mats.walnutDeep);
    dadoInset.position.set(px, 1.36, frontArchZ);
    const dadoRail = new THREE.Mesh(pierDadoRailGeo, mats.walnutCarved);
    dadoRail.position.set(px, 2.24, frontArchZ);

    // 中上段竖向细槽壁柱（4 根半圆柱附壁线脚 × 前后双面）
    const shaftCore = new THREE.Mesh(pierShaftCoreGeo, mats.walnutCarved);
    shaftCore.position.set(px, 4.92, frontArchZ);
    const midBand = new THREE.Mesh(pierAstragalGeo, mats.champagneGold);
    midBand.position.set(px, 4.92, frontArchZ);
    const rosF = new THREE.Mesh(pierRosetteGeo, mats.antiqueGold);
    rosF.position.set(px, 4.92, frontArchZ + 0.41);
    const rosB = new THREE.Mesh(pierRosetteGeo, mats.antiqueGold);
    rosB.position.set(px, 4.92, frontArchZ - 0.41);

    for (const fz of [-0.36, 0.36]) {
      for (const fx of [-0.36, -0.12, 0.12, 0.36]) {
        const flute = new THREE.Mesh(pierFluteColGeo, mats.walnutDeep);
        flute.position.set(px + fx, 4.92, frontArchZ + fz);
        fgGroup.add(flute);
      }
    }

    // 精雕阶梯柱头无缝承托拱券起券线
    const cap1 = new THREE.Mesh(pierCapTier1Geo, mats.walnutDeep);
    cap1.position.set(px, 7.62, frontArchZ);
    const cap2 = new THREE.Mesh(pierCapTier2Geo, mats.walnutCarved);
    cap2.position.set(px, 7.80, frontArchZ);
    const capGold = new THREE.Mesh(pierGoldFilletGeo, mats.champagneGold);
    capGold.position.set(px, 7.93, frontArchZ);

    // 拱肩复古暗金星饰
    const starF = new THREE.Mesh(cornerStarGeo, mats.champagneGold);
    starF.position.set(px, 9.68, frontArchZ + 0.40);
    starF.scale.set(0.82, 1.32, 0.32);
    const starB = new THREE.Mesh(cornerStarGeo, mats.antiqueGold);
    starB.position.set(px, 9.68, frontArchZ - 0.40);
    starB.scale.set(0.82, 1.32, 0.32);

    fgGroup.add(
      subPlinth, upperPlinth, plinthCollar,
      dadoBody, dadoFrame, dadoInset, dadoRail,
      shaftCore, midBand, rosF, rosB,
      cap1, cap2, capGold, starF, starB
    );
  }

  // 前景柔和垂褶天鹅绒帷幕（前移贴实拱柱背面 frontArchZ - 0.39 并配复古黄铜墙托架，彻底消除 11–16cm 浮空！）
  const fgCurtainZ = frontArchZ - 0.39;
  const fgCurtainConfigs = [
    { x: -21.14, pierX: -20.4, primary: '#681a2c', side: 1, phase: 0.3 },
    { x: -19.66, pierX: -20.4, primary: '#15337a', side: -1, phase: 1.0 },
    { x: -10.54, pierX: -9.8, primary: '#681a2c', side: 1, phase: 1.8 },
    { x: -9.04, pierX: -9.8, primary: '#15337a', side: -1, phase: 2.5 },
    { x: 9.04, pierX: 9.8, primary: '#15337a', side: 1, phase: 3.2 },
    { x: 10.54, pierX: 9.8, primary: '#681a2c', side: -1, phase: 3.9 },
    { x: 19.66, pierX: 20.4, primary: '#15337a', side: 1, phase: 4.6 },
    { x: 21.14, pierX: 20.4, primary: '#681a2c', side: -1, phase: 5.3 },
  ];
  const hookRosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.062, 0.05, 12));
  hookRosetteGeo.rotateZ(Math.PI * 0.5);
  const rodWallPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.032, 12));
  rodWallPlateGeo.rotateX(Math.PI * 0.5);
  const rodWallArmGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.11, 8));
  rodWallArmGeo.rotateX(Math.PI * 0.5);
  const rodWallCollarGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.011, 6, 12));
  rodWallCollarGeo.rotateY(Math.PI * 0.5);
  const tasselBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.038, 0.02),
    new THREE.Vector2(0.032, 0.12),
    new THREE.Vector2(0.018, 0.17),
    new THREE.Vector2(0.026, 0.21),
    new THREE.Vector2(0.012, 0.24),
  ], 10));
  const tasselCordGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.92,
      height: 7.22,
      primaryColor: cc.primary,
      accentColor: '#e2be68',
      emblem: 'none',
      pleats: 7,
      foldDepth: 0.11,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.66, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.55);

    // 帘杆两端复古黄铜墙托架（直接锚入前方拱柱/拱框背面 frontArchZ - 0.30，零浮空！）
    const rodY = 3.66 + 7.22 * 0.5 + 0.03;
    [-0.42, 0.42].forEach((bx) => {
      const wArm = new THREE.Mesh(rodWallArmGeo, mats.antiqueGold);
      wArm.position.set(cc.x + bx, rodY, fgCurtainZ + 0.045);
      const wPlate = new THREE.Mesh(rodWallPlateGeo, mats.champagneGold);
      wPlate.position.set(cc.x + bx, rodY, frontArchZ - 0.30);
      const wCollar = new THREE.Mesh(rodWallCollarGeo, mats.champagneGold);
      wCollar.position.set(cc.x + bx, rodY, fgCurtainZ);
      fgGroup.add(wArm, wPlate, wCollar);
    });

    // 贴合束腰的丝绸双股束带：紧绕收腰褶皱并实体锚定于壁柱黄铜挂钩（零悬空呼啦圈）
    const waistY = 2.78;
    const hookX = cc.pierX - cc.side * 0.52;
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hookX, waistY + 0.05, fgCurtainZ + 0.04),
      new THREE.Vector3(cc.x - cc.side * 0.24, waistY - 0.04, fgCurtainZ + 0.14),
      new THREE.Vector3(cc.x, waistY - 0.07, fgCurtainZ + 0.17),
      new THREE.Vector3(cc.x + cc.side * 0.28, waistY - 0.02, fgCurtainZ + 0.11),
      new THREE.Vector3(cc.x + cc.side * 0.22, waistY + 0.02, fgCurtainZ - 0.08),
      new THREE.Vector3(hookX, waistY + 0.04, fgCurtainZ - 0.06),
    ]);
    const silkCord = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(cordCurve, 20, 0.017, 8, false)),
      mats.silkCordGold
    );
    const hookRosette = new THREE.Mesh(hookRosetteGeo, mats.antiqueGold);
    hookRosette.position.set(hookX, waistY + 0.05, fgCurtainZ + 0.02);

    const hangX = cc.x - cc.side * 0.27;
    const cordDrop1 = new THREE.Mesh(tasselCordGeo, mats.silkCordGold);
    cordDrop1.position.set(hangX, waistY - 0.14, fgCurtainZ + 0.13);
    const tassel1 = new THREE.Mesh(tasselBellGeo, mats.silkCordGold);
    tassel1.position.set(hangX, waistY - 0.44, fgCurtainZ + 0.13);
    const cordDrop2 = new THREE.Mesh(tasselCordGeo, mats.silkCordGold);
    cordDrop2.position.set(hangX + cc.side * 0.05, waistY - 0.20, fgCurtainZ + 0.11);
    const tassel2 = new THREE.Mesh(tasselBellGeo, mats.antiqueGold);
    tassel2.scale.setScalar(0.86);
    tassel2.position.set(hangX + cc.side * 0.05, waistY - 0.48, fgCurtainZ + 0.11);

    fgGroup.add(silkCord, hookRosette, cordDrop1, tassel1, cordDrop2, tassel2);
  }

  // 主跨与中跨拱肩高处斜垂金边帷幔（前移贴实拱背 frontArchZ - 0.35 并补双端黄铜壁钉托座，零浮空！）
  const swagBracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 8));
  swagBracketArmGeo.rotateX(Math.PI * 0.5);
  [-15.1, 0.0, 15.1].forEach((bayX, bi) => {
    const halfOff = bi === 1 ? 8.15 : 3.95;
    [-1, 1].forEach((side) => {
      const swagX = bayX + side * halfOff;
      const swagY = 9.18;
      const swagZ = frontArchZ - 0.35;
      const swagRz = side * 0.38;
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.65,
        height: 0.74,
        primaryColor: bi === 1 ? '#15337a' : '#681a2c',
        accentColor: '#e2be68',
        emblem: 'none',
        pleats: 5,
        foldDepth: 0.07,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(swagX, swagY, swagZ);
      swag.rotation.z = swagRz;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.5 + (side > 0 ? 0.6 : 0), 0.28);

      const cosR = Math.cos(swagRz);
      const sinR = Math.sin(swagRz);
      [-0.72, 0.72].forEach((lx) => {
        const ly = 0.28;
        const wx = swagX + lx * cosR - ly * sinR;
        const wy = swagY + lx * sinR + ly * cosR;
        const sArm = new THREE.Mesh(swagBracketArmGeo, mats.antiqueGold);
        sArm.position.set(wx, wy, swagZ + 0.04);
        const sPlate = new THREE.Mesh(rodWallPlateGeo, mats.champagneGold);
        sPlate.position.set(wx, wy, swagZ - 0.01);
        fgGroup.add(sArm, sPlate);
      });
    });
  });

  // =========================================================================
  // 2. R3 中景书塔立面解积木化：高窗尖拱肋 / 玫瑰窗辐射肋
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'library_near_midground_architecture';
  group.add(midGroup);

  // 2a. 4 扇三层哥特高窗增补雕花石窗台与鎏金线脚（已彻底移除与主场景 H.createGothicWindow 重影的冗余双层 wArch！）
  const highWinXs = [-17.6, -10.3, 10.3, 17.6];
  for (let i = 0; i < highWinXs.length; i++) {
    const wx = highWinXs[i];
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.96, 0.14, 0.36)),
      mats.marblePlinth
    );
    sill.position.set(wx, 9.74, -13.68);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.04, 0.04, 0.40)),
      mats.champagneGold
    );
    sillGold.position.set(wx, 9.66, -13.66);
    midGroup.add(sill, sillGold);
  }

  // 2b. 中央大玫瑰窗外环镀金星芒饰圈与 worldTex.roseWindow 清晰对接（已彻底移除与主场景玫瑰窗重影的 12 瓣冗余 spoke 循环！）
  {
    const roseDecor = new THREE.Group();
    roseDecor.position.set(0, 12.1, -13.8);
    const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const stud = new THREE.Mesh(studGeo, mats.champagneGold);
      stud.position.set(Math.cos(a) * 3.16, Math.sin(a) * 3.16, 0.1);
      roseDecor.add(stud);
    }
    const outerGoldRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(3.26, 0.065, 8, 44)),
      mats.antiqueGold
    );
    outerGoldRing.position.z = 0.06;
    roseDecor.add(outerGoldRing);

    const roseTex = safeTex(() => worldTex && typeof worldTex.roseWindow === 'function' && worldTex.roseWindow('stained_rose_cathedral_violet'));
    if (roseTex) {
      const rUd = roseTex.userData || {};
      let baseRoseDisc = null;
      if (built && built.group) {
        built.group.updateMatrixWorld(true);
        const tmpR = new THREE.Vector3();
        built.group.traverse((obj) => {
          if (baseRoseDisc || !obj || !obj.isMesh || !obj.geometry) return;
          if (obj.geometry.type !== 'CircleGeometry') return;
          obj.getWorldPosition(tmpR);
          if (Math.abs(tmpR.x) < 0.4 && Math.abs(tmpR.y - 12.1) < 0.45 && Math.abs(tmpR.z - (-13.95)) < 0.35) {
            baseRoseDisc = obj;
          }
        });
      }
      if (baseRoseDisc && baseRoseDisc.material) {
        const rm = baseRoseDisc.material;
        const prev = {
          map: rm.map,
          emissiveMap: rm.emissiveMap,
          normalMap: rm.normalMap,
          roughnessMap: rm.roughnessMap,
        };
        rm.map = roseTex;
        rm.emissiveMap = rUd.emissiveMap || roseTex;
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
      } else {
        const rosePaneMat = tracker.mat(new THREE.MeshStandardMaterial({
          map: roseTex,
          emissiveMap: rUd.emissiveMap || roseTex,
          ...(rUd.normalMap ? { normalMap: rUd.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
          ...(rUd.roughnessMap ? { roughnessMap: rUd.roughnessMap } : {}),
          color: 0xc2d4ff,
          emissive: new THREE.Color(0x7e94ff),
          emissiveIntensity: 0.84,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
          roughness: 0.20,
          metalness: 0.06,
          side: THREE.DoubleSide,
        }));
        const rosePane = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.92, 48)), rosePaneMat);
        rosePane.position.z = -0.18;
        roseDecor.add(rosePane);
      }
    }

    midGroup.add(roseDecor);
  }

  // 主场景已具备精雕回廊齿饰、车削八角簇柱与完整黄铜滑轨/滚轮书梯，此处不再叠建重复构件
  const pillarXs = [-21.8, -14.8, -7.8, 0, 7.8, 14.8, 21.8];

  // =========================================================================
  // 3. R6 馆藏阿斯拉 GPT 纹章长垂挂旗（8 面绝不重样，严格遵循 2:3 / 1:2 比例零拉伸 + 实体锻铁壁托双铜链）
  // =========================================================================
  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  const bannerSpecs = [
    // 二层回廊外沿 4 面不重样院系长旗：横杆顶缘 topY=9.16 贴近三层底梁（y=9.52），锻铁壁托 + 双铜链实体垂挂
    { x: -14.8, topY: 9.16, z: -10.42, rotY: 0, beamY: 9.52, mountType: 'rearBeam', key: 'banner_asra_water',  w: 1.18, h: 2.36, hem: 'swallowtail', fringe: true,  phase: 0.4 },
    { x: -7.8,  topY: 9.16, z: -10.42, rotY: 0, beamY: 9.52, mountType: 'rearBeam', key: 'banner_asra_grand',  w: 1.40, h: 2.10, hem: 'straight',    fringe: true,  phase: 1.3 },
    { x: 7.8,   topY: 9.16, z: -10.42, rotY: 0, beamY: 9.52, mountType: 'rearBeam', key: 'banner_asra_ice',    w: 1.18, h: 2.36, hem: 'pointed',     fringe: true,  phase: 2.2 },
    { x: 14.8,  topY: 9.16, z: -10.42, rotY: 0, beamY: 9.52, mountType: 'rearBeam', key: 'banner_asra_dorm',   w: 1.18, h: 2.36, hem: 'straight',    fringe: false, phase: 3.1 },
    // 三层回廊外沿 2 面高悬星穹长旗：通过锻铁拱肋抱箍 + 双股黄铜悬链锚定于头顶 ±7.8 哥特主石肋（y ≈ 14.32）
    { x: -7.8,  topY: 13.72, z: -10.42, rotY: 0, beamY: 14.32, mountType: 'vaultRib', key: 'banner_asra_combat', w: 1.14, h: 2.28, hem: 'pointed',     fringe: true,  phase: 3.9 },
    { x: 7.8,   topY: 13.72, z: -10.42, rotY: 0, beamY: 14.32, mountType: 'vaultRib', key: 'banner_asra_water',  w: 1.14, h: 2.28, hem: 'swallowtail', fringe: true,  phase: 4.7 },
    // 左右挑空侧翼回廊各 1 面馆藏徽旗：锻铁侧壁托 + 双铜链锚于三层侧翼底梁（y=9.52）
    { x: -20.52, topY: 9.16, z: -2.6, rotY: Math.PI * 0.5,  beamY: 9.52, mountType: 'sideBeam', key: 'banner_asra_ice',   w: 1.18, h: 2.36, hem: 'pointed',  fringe: true, phase: 1.9 },
    { x: 20.52,  topY: 9.16, z: -2.6, rotY: -Math.PI * 0.5, beamY: 9.52, mountType: 'sideBeam', key: 'banner_asra_grand', w: 1.38, h: 2.08, hem: 'straight', fringe: true, phase: 2.8 },
  ];

  const bannerArmGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.065, 0.34));
  const bannerPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.22, 0.045));
  const bannerCollarGeo = tracker.geo(new THREE.TorusGeometry(0.045, 0.011, 6, 12));
  const vaultClampGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.09, 0.14));
  const vaultSaddleGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.036, 8, 16));
  vaultSaddleGeo.rotateY(Math.PI * 0.5);

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: bs.hem,
          pleats: 3,
          foldDepth: 0.064,
          withRod: true,
          withFringe: bs.fringe,
          withBrackets: false,
          goldColor: 0xdab45c,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#1646a8',
          accentColor: '#e6c46d',
          emblem: 'crest',
          pleats: 3,
          foldDepth: 0.064,
          swallowtail: bs.hem === 'swallowtail',
          tieBack: false,
          fringe: bs.fringe,
          withRod: true,
          anchor: 'top',
        });
    banner.position.set(bs.x, bs.topY, bs.z);
    if (bs.rotY) banner.rotation.y = bs.rotY;
    midGroup.add(banner);
    registerFabric(banner, bs.phase, 0.56);

    // 实体悬挂五金组（随旗帜朝向与宽度精确锚定于顶部横杆与上梁之间）
    const rig = new THREE.Group();
    rig.position.set(bs.x, 0, bs.z);
    if (bs.rotY) rig.rotation.y = bs.rotY;

    const rodY = bs.topY + 0.032;
    const chainLen = Math.max(0.12, bs.beamY - rodY);
    const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, chainLen, 6));
    const linkRingGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.007, 5, 10));
    const hookHalfSpan = Math.min(0.56, bs.w * 0.42);

    for (const ox of [-hookHalfSpan, hookHalfSpan]) {
      const chain = new THREE.Mesh(chainGeo, mats.champagneGold);
      chain.position.set(ox, rodY + chainLen * 0.5, 0);
      const collar = new THREE.Mesh(bannerCollarGeo, mats.antiqueGold);
      collar.rotation.y = Math.PI * 0.5;
      collar.position.set(ox, rodY, 0);
      rig.add(chain, collar);

      const links = Math.max(2, Math.floor(chainLen / 0.14));
      for (let li = 1; li < links; li++) {
        const lr = new THREE.Mesh(linkRingGeo, mats.antiqueGold);
        lr.position.set(ox, rodY + (li / links) * chainLen, 0);
        if (li % 2 === 1) lr.rotation.y = Math.PI * 0.5;
        rig.add(lr);
      }

      if (bs.mountType === 'rearBeam' || bs.mountType === 'sideBeam') {
        const arm = new THREE.Mesh(bannerArmGeo, mats.castIron);
        arm.position.set(ox, bs.beamY, -0.14);
        const plate = new THREE.Mesh(bannerPlateGeo, mats.castIron);
        plate.position.set(ox, bs.beamY + 0.06, -0.29);
        rig.add(arm, plate);
      }
    }

    if (bs.mountType === 'vaultRib') {
      const crossBar = new THREE.Mesh(vaultClampGeo, mats.castIron);
      crossBar.position.set(0, bs.beamY, 0);
      const saddle = new THREE.Mesh(vaultSaddleGeo, mats.castIron);
      saddle.position.set(0, bs.beamY + 0.04, 0);
      rig.add(crossBar, saddle);
    }

    midGroup.add(rig);
  }

  // =========================================================================
  // 3b. 实机纠偏：可逆隐藏纪念林花木小门上 8 颗粗糙二十面体绿球，替换为高精常春藤垂蔓
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type !== 'IcosahedronGeometry') return;
      const p = obj.geometry.parameters || {};
      if (Math.abs((p.radius || 0) - 0.15) > 0.03) return;
      obj.getWorldPosition(tmpW);
      if (tmpW.x > 21.8 && tmpW.y > 3.0 && tmpW.y < 4.5 && tmpW.z > 0.0 && tmpW.z < 2.8) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => {
          obj.visible = prev;
        });
      }
    });
  }

  // 纪念林花木小门拱顶原位高精常春藤垂蔓与微霜花饰（ivy + frostBloom 冬日雪瓷色调）
  const memVineConfigs = [
    { x: 23.02, y: 4.28, z: 0.72, rotY: -Math.PI * 0.5, style: 'ivy', w: 1.15, h: 1.65, seed: 81 },
    { x: 23.02, y: 4.28, z: 2.08, rotY: -Math.PI * 0.5, style: 'ivy', w: 1.15, h: 1.65, seed: 89 },
    { x: 22.98, y: 4.38, z: 1.4, rotY: -Math.PI * 0.5, style: 'frostBloom', w: 1.32, h: 0.85, seed: 97 },
  ];
  for (let i = 0; i < memVineConfigs.length; i++) {
    const vc = memVineConfigs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vc.style,
      width: vc.w,
      height: vc.h,
      depth: 0.34,
      layers: 5,
      color: vc.style === 'ivy' ? 0x5c8a72 : 0xffffff,
      swayAmp: 0.028,
      withShadow: false,
      seed: vc.seed,
    });
    vine.position.set(vc.x, vc.y, vc.z);
    vine.rotation.y = vc.rotY;
    midGroup.add(vine);
    swayingFoliage.push(vine);
  }

  // =========================================================================
  // 4. R4 全员接触阴影扎根（已彻底移除室内泥水坑微镜片与平地楼梯压毯铜杆）
  // =========================================================================

  // 后墙 7 根巨柱底座双层扎根 Contact AO（内层贴合八角柱础高浓度暗影 + 外层柔和落影）
  for (let i = 0; i < pillarXs.length; i++) {
    addContactShadow(pillarXs[i], -13.20, 1.92, 1.92, 0.62, { shape: 'oval', y: 0.009, color: 0x0b0f1c });
    addContactShadow(pillarXs[i], -13.15, 2.55, 2.35, 0.36, { shape: 'rect', y: 0.008, color: 0x101522 });
  }

  // 第 1 层全部后墙通天书架底座（与 library.js 避柱净距布局严格同步）
  const tier0ShelfSpecs = [
    { x: -19.52, w: 2.38 },
    { x: -17.08, w: 2.38 },
    { x: -12.52, w: 2.38 },
    { x: -10.08, w: 2.38 },
    { x: -3.20, w: 2.86 },
    { x: 2.92, w: 2.72 },
    { x: 5.54, w: 2.36 },
    { x: 10.08, w: 2.38 },
    { x: 12.52, w: 2.38 },
    { x: 19.80, w: 1.88 },
  ];
  for (let i = 0; i < tier0ShelfSpecs.length; i++) {
    const ss = tier0ShelfSpecs[i];
    addContactShadow(ss.x, -13.45, ss.w, 1.25, 0.44, { shape: 'rect', y: 0.009 });
  }

  // 第 1 层左右侧墙通天书架底座
  [-9.65, -6.95, -4.30].forEach((sz) => {
    addContactShadow(-22.8, sz, 1.25, 2.68, 0.44, { shape: 'rect', y: 0.009 });
    addContactShadow(22.8, sz, 1.25, 2.68, 0.44, { shape: 'rect', y: 0.009 });
  });

  // 中后景 5 座独立双面书架底座
  [
    [-16.2, -7.8],
    [-16.2, -5.0],
    [11.4, -8.2],
    [-1.6, -9.8],
    [2.6, -9.8],
  ].forEach(([sx, sz]) => {
    addContactShadow(sx, sz, 3.22, 1.38, 0.48, { shape: 'rect', y: 0.009 });
  });

  // 2 架落地滑动书梯底脚阴影
  addContactShadow(-11.4, -12.55, 0.96, 0.72, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(4.6, -12.55, 0.96, 0.72, 0.36, { shape: 'oval', y: 0.009 });

  // 铸铁螺旋楼梯圆石基座与入口迎宾石阶阴影（双层叠加强化厚重扎根感）
  addContactShadow(16.8, -4.2, 5.75, 5.75, 0.48, { shape: 'oval', y: 0.009 });
  addContactShadow(16.8, -4.2, 4.95, 4.95, 0.32, { shape: 'oval', y: 0.011 });
  addContactShadow(16.8, -1.95, 2.32, 1.48, 0.42, { shape: 'rect', y: 0.009 });

  // 3 张既有阅读长桌（主体落影 + 4 根黄铜足套桌腿独立贴地 Contact AO）+ 全部阅览椅接触阴影
  const readingTables = [
    { x: -12.6, z: -6.8, w: 3.9, d: 1.22, chairs: [-1.25, 0, 1.25], bothSides: true },
    { x: 4.2, z: -6.6, w: 4.3, d: 1.25, chairs: [-1.25, 0, 1.25], bothSides: true },
    { x: -3.6, z: -2.25, w: 2.95, d: 0.88, chairs: [-0.85, 0.85], bothSides: false },
  ];
  for (let i = 0; i < readingTables.length; i++) {
    const rt = readingTables[i];
    addContactShadow(rt.x, rt.z, rt.w + 0.56, rt.d + 0.56, 0.44, { shape: 'rect', y: 0.009 });
    const legOffX = rt.w * 0.43;
    const legOffZ = rt.d * 0.37;
    [[-legOffX, -legOffZ], [legOffX, -legOffZ], [-legOffX, legOffZ], [legOffX, legOffZ]].forEach(([ox, oz]) => {
      addContactShadow(rt.x + ox, rt.z + oz, 0.28, 0.28, 0.38, { shape: 'oval', y: 0.010, color: 0x0b0f1c });
    });
    const zSides = rt.bothSides ? [-rt.d * 0.68, rt.d * 0.68] : [-rt.d * 0.68];
    for (let c = 0; c < rt.chairs.length; c++) {
      for (let s = 0; s < zSides.length; s++) {
        addContactShadow(rt.x + rt.chairs[c], rt.z + zSides[s], 0.74, 0.72, 0.36, { shape: 'oval', y: 0.009 });
      }
    }
  }

  // 双人据点桌（-11.5, -2.6，主体落影 + 4 根桌腿独立贴地 Contact AO）+ 背后转角书架 + 室内黄铜落地阅读灯 + 2 把双人椅
  addContactShadow(-11.5, -2.6, 2.68, 1.62, 0.44, { shape: 'rect', y: 0.009 });
  [[-0.92, -0.44], [0.92, -0.44], [-0.92, 0.44], [0.92, 0.44]].forEach(([ox, oz]) => {
    addContactShadow(-11.5 + ox, -2.6 + oz, 0.26, 0.26, 0.38, { shape: 'oval', y: 0.010, color: 0x0b0f1c });
  });
  addContactShadow(-11.5, -3.88, 2.98, 1.12, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-12.92, -3.22, 0.58, 0.58, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(-12.08, -1.94, 0.76, 0.74, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-10.92, -1.94, 0.76, 0.74, 0.38, { shape: 'oval', y: 0.009 });

  // 中央目录仪、禁书展柜、借阅钟登记台、2 座落地天球仪（同步新翼廊位 [-7.65, -2.55] / [9.35, -5.85]）与精炼 2.2m 进深食堂哥特石拱门廊
  addContactShadow(0.0, -2.85, 2.52, 2.52, 0.48, { shape: 'oval', y: 0.009 });
  addContactShadow(7.8, -2.8, 2.24, 1.72, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(13.6, -2.65, 1.52, 1.52, 0.46, { shape: 'oval', y: 0.009 });
  addContactShadow(-7.65, -2.55, 1.05, 1.05, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(9.35, -5.85, 1.05, 1.05, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(-6.8, -6.72, 3.85, 1.75, 0.50, { shape: 'rect', y: 0.009 });
  addContactShadow(-6.8, -7.55, 3.88, 2.56, 0.44, { shape: 'rect', y: 0.008 });

  // 前景 5 跨宽拱廊凹槽壁柱与端柱底座增强接地阴影
  [-26.4, -20.4, -9.8, 9.8, 20.4, 26.4].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.78, 1.38, 0.48, { shape: 'rect', y: 0.009 });
  });

  // 中央主长毯两侧柔和咬地影带（提升星蓝地毯贴地立体厚重感）
  for (let i = 0; i < 8; i++) {
    const segX = -19.6 + i * 5.6;
    addContactShadow(segX, -1.42, 5.9, 0.36, 0.3, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.92, 5.9, 0.36, 0.3, { shape: 'rect', y: 0.007 });
  }

  // 4b. 大教堂蓝紫彩玻玫瑰窗与哥特高窗投地光斑（H.createStainedGlassCaustics · cathedral_violet，elevation: 0.018）
  const stainedCaustics = [];
  if (typeof H.createStainedGlassCaustics === 'function') {
    const causticDefs = [
      { x: 0.0,   z: -0.25, w: 11.4, l: 6.4, skewX: 0.20, opacity: 0.38, winCount: 2, hasRose: true },
      { x: -13.4, z: -0.55, w: 10.2, l: 5.8, skewX: 0.26, opacity: 0.44, winCount: 2, hasRose: false },
      { x: 12.6,  z: -0.55, w: 10.2, l: 5.8, skewX: -0.26, opacity: 0.44, winCount: 2, hasRose: false },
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
      pool.renderOrder = 2;
      group.add(pool);
      stainedCaustics.push(pool);
    }
  }

  // =========================================================================
  // 5. 实时帧更新（零每帧 GC）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;

    const fnCount = swayingFabrics.length;
    if (fnCount > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < fnCount; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    for (let i = 0; i < swayingFoliage.length; i++) {
      swayingFoliage[i].sway(elapsed, 0.35 + rawWind * 0.55);
    }

    for (let i = 0; i < stainedCaustics.length; i++) {
      stainedCaustics[i].update(elapsed, env);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
    swayingFoliage.length = 0;
    stainedCaustics.length = 0;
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
 * js/world3d/layers/library/props.js
 * 阿斯拉 · 星穹藏书图书馆（library）英雄级细致物品景、生活烟火气与原著微交互层
 *
 * 严格零外部模块引入：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R5 + R6 + R7 + R8 + 实机纠偏）：
 * 1. R5 英雄级定制 Lathe/Extrude 细致物品景：
 *    - 琥珀琉璃黄铜阅读台灯组（车削灯座与波纹琥珀琉璃罩、鹅颈铜臂、呼吸暖焰晕光）；
 *    - 悬停星轨地球仪（车削高脚座、Extrude 经线弧托、手绘星穹海图球、三重差速黄金星轨环与冰晶星卫星）；
 *    - 2 辆轮式黄铜橡木借阅推书车（4 只多辐条车轮、弯曲铜推杆、双层书槽、古籍书山与琥珀小提灯）；
 *    - 星穹研读书案（3.55, -2.28）与靠墙据点杂书书山角（-14.35, -2.35），配高低错落古籍书山、安静自习红茶组、
 *      4 幅馆藏星图/历代院长描金油画（H.createOrnateFramePainting）与 4 盏 1.60m 凹槽黄铜百褶丝绸室内落地阅读灯（新增 PointLight <= 2，软渲染为 0）。
 * 2. R6 + 实机纠偏：
 *    - 4 尊常春藤青瓷盆景（H.createLayeredFoliageCluster, ivy/frostBloom 冬日雪瓷色调，零亮粉）；
 *    - 4 处长桌旁与书阶散落羊皮书笺手稿（H.createGroundScatterCluster, papers/letters）；
 *    - 16 张轻盈漂浮旋转的魔导羊皮纸页；
 *    - 可逆隐藏 4 盏吊灯上 40 处硬圆锥烛火替换为柔和滴泪暖焰与双层光晕，可逆隐藏据点花瓶粗糙二十面体蓝球替换为冰蓝风铃花簇。
 * 3. R7 + R8：
 *    - 2 组近景暖金微尘（H.createSunbeamDustMotes）与全员平滑呼吸律动，零每帧 GC；
 *    - 2 处原著轻小说质感 [E] 微交互（避开既有出口与交互点间距 >= 2.86m，均在 walkBounds 内）。
 */

const DUO_MOUNTAIN_NOTES = [
  '在靠墙角落翻开压在最上面的《极北风物志》：书页里夹着干枯的蓝风铃花瓣，旁边是我用浅蓝墨水记的几行冰系凝结手感——比起死背大段咒文，像这样一边晒暖灯一边慢悠悠琢磨，反而顺手得多。',
  '顺手抽出一本封面磨白的《王都点心考》：本来是替诺艾儿找水系共振参考书的，结果不知怎么又混进了三本游记和两本食谱……算了，今天课也结束了，配着温热的红茶再偷看半章吧。',
  '古籍书山底层压着一本薄薄的自习笔记，边角画了只打盹的小雪狐：上次不小心把茶杯冻出了一圈薄冰，顺手试了试降温控流，意外发现用来冰镇夏日果茶刚刚好。',
];

const STELLAR_MANUSCRIPT_NOTES = [
  '琥珀台灯暖烘烘地照着半空慢悠悠打转的羊皮纸：上面是某位前辈抄录的星轨与魔力潮汐对照表，字迹清秀得很，页尾还小小抱怨了一句“午后阳光太暖，抄到第三行就犯困了”——真让人有共鸣啊。',
  '指尖轻轻接住一张滑过星轨地球仪的漂浮手稿：淡蓝墨迹勾勒着水冰双系在静室里的魔力回流轨迹。趁现在没人打扰，把这份思路悄悄记下来，下次实操课就能早早收工回去睡午觉了。',
  '琥珀琉璃灯罩下的星轨铜环滴答转过半圈，几页手稿仿佛察觉到熟悉的冰系魔力，温顺地绕着指尖飘了一圈又落回书案——阿斯拉的旧书堆里，总是藏着这种安静又温柔的小惊喜。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'library_layer_props';

  function safeTex(fn) {
    try { return fn() || null; } catch (_) { return null; }
  }

  const restorers = [];
  const updaters = [];
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());
  const darkWoodTex = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('dark').map);
  const walnutBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.walnut);

  // =========================================================================
  // 程序化高清纹理（严格兼容无 DOM 运行环境，安全降级返回 null）
  // =========================================================================
  function makeCelestialGlobeTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#0c1c46');
    bg.addColorStop(0.5, '#17377a');
    bg.addColorStop(1.0, '#0a1638');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 淡蓝星云海流与复古经纬金线
    g.strokeStyle = 'rgba(236, 198, 108, 0.56)';
    g.lineWidth = 1.6;
    for (let i = 1; i < 6; i++) {
      const y = (i / 6) * h;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const x = (i / 12) * w;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    // 倾斜黄道金带
    g.strokeStyle = 'rgba(253, 224, 138, 0.88)';
    g.lineWidth = 3.2;
    g.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = h * 0.5 + Math.sin((x / w) * Math.PI * 2) * (h * 0.28);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    // 星座连线与繁星
    let s = 4219;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 120; i++) {
      const sx = rnd() * w;
      const sy = 14 + rnd() * (h - 28);
      const r = 0.8 + rnd() * 2.2;
      g.fillStyle = i % 3 === 0 ? '#fef3c7' : '#bae6fd';
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeManuscriptSheetTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 384;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    // 温润做旧羊皮纸底色与纤维肌理（杜绝素白矩形观感）
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0.0, '#dec493');
    bg.addColorStop(0.52, '#cfa972');
    bg.addColorStop(1.0, '#b88e56');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 纸缘轻微岁月泛暗晕染
    const edgeVig = g.createRadialGradient(w * 0.5, h * 0.5, w * 0.26, w * 0.5, h * 0.5, h * 0.62);
    edgeVig.addColorStop(0.0, 'rgba(255, 240, 206, 0.16)');
    edgeVig.addColorStop(0.72, 'rgba(130, 88, 38, 0.08)');
    edgeVig.addColorStop(1.0, 'rgba(84, 52, 22, 0.34)');
    g.fillStyle = edgeVig;
    g.fillRect(0, 0, w, h);

    // 羊皮纸微纤维斑点
    let seed = 88421;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 650; i++) {
      const fx = rnd() * w;
      const fy = rnd() * h;
      g.fillStyle = rnd() > 0.5 ? 'rgba(92, 58, 26, 0.11)' : 'rgba(252, 236, 198, 0.14)';
      g.fillRect(fx, fy, 2 + rnd() * 5, 1.5 + rnd() * 2.5);
    }

    // 双道复古暗棕鎏金手抄边框
    g.strokeStyle = 'rgba(104, 66, 26, 0.78)';
    g.lineWidth = 5;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.strokeStyle = 'rgba(166, 118, 46, 0.58)';
    g.lineWidth = 2;
    g.strokeRect(27, 27, w - 54, h - 54);

    // 顶栏皇家蓝八芒星徽饰框 + 清晰星轨阵图插画（零字母）
    g.fillStyle = '#1b3f8a';
    g.fillRect(42, 46, 62, 62);
    g.strokeStyle = '#d4a64a';
    g.lineWidth = 3;
    g.strokeRect(42, 46, 62, 62);
    g.fillStyle = '#f8e6b8';
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const rr = i % 2 === 0 ? 22 : 8.5;
      const aa = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      if (i === 0) g.moveTo(73 + Math.cos(aa) * rr, 77 + Math.sin(aa) * rr);
      else g.lineTo(73 + Math.cos(aa) * rr, 77 + Math.sin(aa) * rr);
    }
    g.closePath();
    g.fill();

    // 右上星轨魔导阵图（清晰深蓝与暗棕墨线）
    const dcx = 264;
    const dcy = 112;
    g.strokeStyle = 'rgba(26, 62, 138, 0.86)';
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(dcx, dcy, 54, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(dcx, dcy, 36, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.moveTo(dcx, dcy);
      g.lineTo(dcx + Math.cos(a) * 52, dcy + Math.sin(a) * 52);
    }
    g.stroke();

    // 首字星徽旁与正文区：提瓦特/枫丹风异世界魔导花体抄本（零汉字/拉丁字）
    if (H && typeof H.drawFantasyScript === 'function') {
      for (let r = 0; r < 3; r++) {
        H.drawFantasyScript(g, 116, 56 + r * 22, 82, {
          size: r === 0 ? 15 : 12,
          color: r === 0 ? '#1b3f8a' : 'rgba(54, 32, 16, 0.88)',
          accentColor: '#c89e4b',
          align: 'left',
          seed: 5501 + r * 13,
          density: 0.86,
        });
      }
      if (typeof H.drawFantasyGlyphBlock === 'function') {
        H.drawFantasyGlyphBlock(g, 42, 182, w - 84, h - 224, {
          size: 13.5,
          lineHeight: 24,
          lines: 10,
          color: 'rgba(52, 31, 15, 0.88)',
          titleColor: 'rgba(24, 62, 146, 0.90)',
          accentColor: '#c89e4b',
          seed: 5520,
          withHeader: true,
          withDivider: true,
          withInitialCrest: false,
          withWaxSeal: true,
          sealColor: '#1b3f8a',
        });
      }
    } else {
      g.strokeStyle = 'rgba(52, 31, 15, 0.86)';
      g.lineWidth = 4.2;
      for (let row = 0; row < 10; row++) {
        const y = 194 + row * 24;
        g.beginPath();
        g.moveTo(44, y);
        g.lineTo(w - 54 - (row % 3) * 24, y);
        g.stroke();
      }
    }

    // 右下角朱红火漆印章
    g.fillStyle = '#8b1e28';
    g.beginPath();
    g.arc(w - 78, h - 66, 22, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(242, 206, 134, 0.72)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(w - 78, h - 66, 15, 0, Math.PI * 2);
    g.stroke();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makePleatedSilkShadeTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#c99044');
    bg.addColorStop(0.45, '#e8c484');
    bg.addColorStop(0.85, '#dfaf64');
    bg.addColorStop(1.0, '#b57b34');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 细腻垂直百褶丝绸明暗褶痕
    const pleats = 32;
    const pw = w / pleats;
    for (let i = 0; i < pleats; i++) {
      const x = i * pw;
      const pg = g.createLinearGradient(x, 0, x + pw, 0);
      pg.addColorStop(0.0, 'rgba(112, 66, 20, 0.28)');
      pg.addColorStop(0.38, 'rgba(255, 235, 192, 0.24)');
      pg.addColorStop(0.72, 'rgba(180, 118, 46, 0.14)');
      pg.addColorStop(1.0, 'rgba(112, 66, 20, 0.28)');
      g.fillStyle = pg;
      g.fillRect(x, 0, pw + 0.5, h);
    }

    // 上下缘精致暗金滚边丝带
    g.fillStyle = '#926224';
    g.fillRect(0, 0, w, 7);
    g.fillRect(0, h - 8, w, 8);
    g.fillStyle = '#e5be6a';
    g.fillRect(0, 7, w, 3);
    g.fillRect(0, h - 11, w, 3);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeCeladonPotTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, sz);
    bg.addColorStop(0, '#eef5fb');
    bg.addColorStop(0.55, '#d8e6f3');
    bg.addColorStop(1, '#c4d7ea');
    g.fillStyle = bg;
    g.fillRect(0, 0, sz, sz);

    g.fillStyle = '#1b4aa8';
    g.fillRect(0, 18, sz, 9);
    g.fillRect(0, 220, sz, 8);
    g.fillStyle = '#e4c16a';
    g.fillRect(0, 29, sz, 3);
    g.fillRect(0, 215, sz, 3);

    g.strokeStyle = 'rgba(27, 74, 168, 0.55)';
    g.lineWidth = 2;
    for (let x = 16; x < sz; x += 32) {
      g.beginPath();
      g.moveTo(x, 84);
      g.lineTo(x + 12, 124);
      g.lineTo(x, 164);
      g.lineTo(x - 12, 124);
      g.closePath();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const globeTex = makeCelestialGlobeTex();
  const sheetTex = makeManuscriptSheetTex();
  const celadonTex = makeCeladonPotTex();
  const pleatedSilkTex = makePleatedSilkShadeTex();

  // =========================================================================
  // 共享精工材质库（全部纳入 tracker 托管）
  // =========================================================================
  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e301d,
      map: darkWoodTex,
      bumpMap: walnutBump,
      bumpScale: 0.02,
      roughness: 0.54,
      metalness: 0.06,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x382012,
      roughness: 0.52,
      metalness: 0.08,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2bc62,
      roughness: 0.24,
      metalness: 0.9,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc8a458,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.18,
      roughness: 0.27,
      metalness: 0.86,
      envMapIntensity: 1.38,
    })),
    bluedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x28426b,
      emissive: new THREE.Color(0x132644),
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.48,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7d5c2d,
      roughness: 0.36,
      metalness: 0.84,
    })),
    rubberWheel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222630,
      roughness: 0.85,
      metalness: 0.12,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x162f6b,
      roughness: 0.86,
      metalness: 0.04,
    })),
    iceVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b6db8,
      roughness: 0.84,
      metalness: 0.04,
    })),
    globeSphere: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: globeTex,
      emissive: new THREE.Color(0x2563eb),
      emissiveMap: globeTex,
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })),
    starCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.68,
      roughness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.90,
    })),
    celadonPot: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: celadonTex,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    soil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x342419,
      roughness: 0.95,
    })),
    sheet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6d4b2,
      map: sheetTex,
      emissive: new THREE.Color(0xc29e62),
      emissiveIntensity: 0.14,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
  };

  // =========================================================================
  // 英雄组件①：定制 LatheGeometry 琥珀琉璃黄铜阅读台灯组
  // =========================================================================
  const lampBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.118, 0.022),
    new THREE.Vector2(0.088, 0.045),
    new THREE.Vector2(0.042, 0.068),
    new THREE.Vector2(0.026, 0.14),
    new THREE.Vector2(0.044, 0.195),
    new THREE.Vector2(0.024, 0.24),
    new THREE.Vector2(0.022, 0.36),
    new THREE.Vector2(0.036, 0.39),
  ];
  const lampBaseGeo = tracker.geo(new THREE.LatheGeometry(lampBaseProfile, 18));

  const amberShadeProfile = [
    new THREE.Vector2(0.032, 0.175),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.122, 0.112),
    new THREE.Vector2(0.162, 0.048),
    new THREE.Vector2(0.178, 0.0),
  ];
  const amberShadeGeo = tracker.geo(new THREE.LatheGeometry(amberShadeProfile, 20));
  const lampArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.37, 0),
    new THREE.Vector3(0, 0.52, -0.02),
    new THREE.Vector3(0, 0.56, 0.09),
    new THREE.Vector3(0, 0.49, 0.15),
  ]);
  const lampArmGeo = tracker.geo(new THREE.TubeGeometry(lampArmCurve, 14, 0.014, 8, false));

  const amberLamps = [];
  function createAmberBrassDeskLamp({ withLight = false, scale = 1.0, phase = 0 } = {}) {
    const lg = new THREE.Group();
    const base = new THREE.Mesh(lampBaseGeo, mats.brass);
    base.castShadow = true;
    const arm = new THREE.Mesh(lampArmGeo, mats.brass);
    const crown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.046, 0.032, 12)), mats.brass);
    crown.position.set(0, 0.488, 0.15);

    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc9721a,
      emissive: new THREE.Color(0xd9862a),
      emissiveIntensity: 0.40,
      roughness: 0.20,
      metalness: 0.05,
      clearcoat: 0.82,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    }));
    const shade = new THREE.Mesh(amberShadeGeo, shadeMat);
    shade.position.set(0, 0.315, 0.15);

    // 灯罩底沿雕花黄铜细滚边与拉链坠珠
    const shadeTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.178, 0.008, 6, 22)), mats.brass);
    shadeTrim.rotation.x = Math.PI * 0.5;
    shadeTrim.position.set(0, 0.315, 0.15);
    const pullChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6)), mats.brass);
    pullChain.position.set(0.04, 0.29, 0.12);
    const pullBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 8)), mats.brass);
    pullBead.position.set(0.04, 0.228, 0.12);

    const flameMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6b56c,
      emissive: new THREE.Color(0xffd89a),
      emissiveIntensity: 0.70,
      roughness: 0.36,
      metalness: 0.04,
    }));
    const flameCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 10, 10)), flameMat);
    flameCore.position.set(0, 0.395, 0.15);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd89a,
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.36, 0.15);
    halo.scale.set(0.70, 0.64, 1);

    const baseSh = H.createContactShadowDecal(tracker, { w: 0.3, d: 0.3, opacity: 0.36, y: 0.004 });

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(0xffd89a, 0.78, 6.8, 1.3);
      light.position.set(0, 0.36, 0.22);
      lg.add(light);
    }

    lg.add(base, arm, crown, shade, shadeTrim, pullChain, pullBead, flameCore, halo, baseSh);
    if (scale !== 1.0) lg.scale.setScalar(scale);

    const rec = { group: lg, shadeMat, haloMat, light, phase, boost: 0 };
    amberLamps.push(rec);
    return rec;
  }

  // =========================================================================
  // 英雄组件②：定制 Lathe + Extrude 悬停星轨地球仪
  // =========================================================================
  const globeBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.145, 0.028),
    new THREE.Vector2(0.092, 0.056),
    new THREE.Vector2(0.044, 0.095),
    new THREE.Vector2(0.056, 0.145),
    new THREE.Vector2(0.036, 0.195),
    new THREE.Vector2(0.072, 0.228),
    new THREE.Vector2(0.002, 0.238),
  ];
  const globeBaseGeo = tracker.geo(new THREE.LatheGeometry(globeBaseProfile, 18));

  // 半月形 ExtrudeGeometry 黄铜经线托架
  const cradleShape = new THREE.Shape();
  cradleShape.absarc(0, 0, 0.255, -Math.PI * 0.55, Math.PI * 0.55, false);
  cradleShape.absarc(0, 0, 0.228, Math.PI * 0.55, -Math.PI * 0.55, true);
  cradleShape.closePath();
  const cradleGeo = tracker.geo(new THREE.ExtrudeGeometry(cradleShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 24,
  }));
  cradleGeo.translate(0, 0, -0.011);

  function makeNotchedRingGeo({ outerR = 0.245, innerR = 0.218, depth = 0.015, notches = 24, notchLen = 0.011, bevel = 0.003 } = {}) {
    const sh = new THREE.Shape();
    const step = (Math.PI * 2) / notches;
    const majorEvery = Math.max(1, Math.round(notches / 4));
    for (let i = 0; i < notches; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.28;
      const a2 = a0 + step * 0.36;
      const a3 = a0 + step * 0.64;
      const a4 = a0 + step * 0.72;
      const tipR = outerR + (i % majorEvery === 0 ? notchLen * 1.4 : notchLen);
      const pts = [
        [Math.cos(a0) * outerR, Math.sin(a0) * outerR],
        [Math.cos(a1) * outerR, Math.sin(a1) * outerR],
        [Math.cos(a2) * tipR, Math.sin(a2) * tipR],
        [Math.cos(a3) * tipR, Math.sin(a3) * tipR],
        [Math.cos(a4) * outerR, Math.sin(a4) * outerR],
      ];
      for (let k = 0; k < pts.length; k++) {
        if (i === 0 && k === 0) sh.moveTo(pts[k][0], pts[k][1]);
        else sh.lineTo(pts[k][0], pts[k][1]);
      }
    }
    sh.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, Math.max(0.02, innerR), 0, Math.PI * 2, true);
    sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2,
      curveSegments: 26,
    });
    geo.translate(0, 0, -depth * 0.5);
    return tracker.geo(geo);
  }

  function makeBeveledGearGeo({ pitchR = 0.145, teeth = 18, toothDepth = 0.017, thickness = 0.015, boreR = 0.024, cutouts = 5, bevel = 0.003 } = {}) {
    const sh = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;
    const rRoot = Math.max(boreR + 0.014, pitchR - toothDepth * 0.55);
    const rTip = pitchR + toothDepth * 0.45;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.34;
      const a3 = a0 + step * 0.66;
      const a4 = a0 + step * 0.78;
      const pts = [
        [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
        [Math.cos(a1) * rRoot, Math.sin(a1) * rRoot],
        [Math.cos(a2) * rTip, Math.sin(a2) * rTip],
        [Math.cos(a3) * rTip, Math.sin(a3) * rTip],
        [Math.cos(a4) * rRoot, Math.sin(a4) * rRoot],
      ];
      for (let k = 0; k < pts.length; k++) {
        if (i === 0 && k === 0) sh.moveTo(pts[k][0], pts[k][1]);
        else sh.lineTo(pts[k][0], pts[k][1]);
      }
    }
    sh.closePath();
    if (boreR > 0.005) {
      const bore = new THREE.Path();
      bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
      sh.holes.push(bore);
    }
    if (cutouts >= 3) {
      const midR = (boreR + rRoot) * 0.52;
      const maxHoleR = Math.min((rRoot - boreR) * 0.26, midR * Math.sin(Math.PI / cutouts) * 0.62);
      if (maxHoleR >= 0.010) {
        for (let c = 0; c < cutouts; c++) {
          const ca = (c / cutouts) * Math.PI * 2;
          const ch = new THREE.Path();
          ch.absarc(Math.cos(ca) * midR, Math.sin(ca) * midR, maxHoleR, 0, Math.PI * 2, true);
          sh.holes.push(ch);
        }
      }
    }
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2,
      curveSegments: 16,
    });
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(0, -thickness * 0.5, 0);
    return tracker.geo(geo);
  }

  const orreryOuterNotchedGeo = makeNotchedRingGeo({ outerR: 0.258, innerR: 0.232, depth: 0.016, notches: 28, notchLen: 0.012, bevel: 0.0032 });
  const orreryMidNotchedGeo = makeNotchedRingGeo({ outerR: 0.222, innerR: 0.198, depth: 0.014, notches: 24, notchLen: 0.010, bevel: 0.0028 });
  const orreryInnerNotchedGeo = makeNotchedRingGeo({ outerR: 0.192, innerR: 0.174, depth: 0.011, notches: 20, notchLen: 0.0085, bevel: 0.0024 });
  const orreryMasterGearGeo = makeBeveledGearGeo({ pitchR: 0.145, teeth: 20, toothDepth: 0.016, thickness: 0.016, boreR: 0.026, cutouts: 5, bevel: 0.003 });
  const orreryPinionGearGeo = makeBeveledGearGeo({ pitchR: 0.064, teeth: 10, toothDepth: 0.014, thickness: 0.017, boreR: 0.014, cutouts: 0, bevel: 0.0026 });
  const orreryBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.011, 6));
  const orreryCageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x28426b,
    emissive: new THREE.Color(0x132644),
    emissiveIntensity: 0.20,
    roughness: 0.29,
    metalness: 0.84,
    envMapIntensity: 1.42,
    wireframe: true,
  }));

  function createHoveringCelestialGlobe({ scale = 1.0 } = {}) {
    const gg = new THREE.Group();

    const ped = new THREE.Mesh(globeBaseGeo, mats.antiqueBrass);
    ped.castShadow = true;
    const cradle = new THREE.Mesh(cradleGeo, mats.bluedSteel);
    cradle.position.set(0, 0.48, 0);
    cradle.rotation.z = 0.24;

    // 底座精工倒角啮合齿轮组（拉丝古铜 #B8964E 镂空主齿盘 + 3 枚深蓝精钢 #232D3F 啮合小齿轮 + 蓝钢中轴 + 六角铜螺栓）
    const masterGear = new THREE.Mesh(orreryMasterGearGeo, mats.antiqueBrass);
    masterGear.position.y = 0.072;
    const gearCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.09, 14)), mats.bluedSteel);
    gearCollar.position.y = 0.095;
    const pinions = [];
    for (let p = 0; p < 3; p++) {
      const pa = (p / 3) * Math.PI * 2 + 0.4;
      const pin = new THREE.Mesh(orreryPinionGearGeo, p % 2 === 0 ? mats.bluedSteel : mats.antiqueBrass);
      pin.position.set(Math.cos(pa) * 0.165, 0.084, Math.sin(pa) * 0.165);
      const pinHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.012, 0.032, 8)), mats.bluedSteel);
      pinHub.position.copy(pin.position);
      gg.add(pin, pinHub);
      pinions.push(pin);
    }
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(orreryBoltGeo, mats.antiqueBrass);
      bolt.position.set(Math.cos(ba) * 0.145, 0.032, Math.sin(ba) * 0.145);
      gg.add(bolt);
    }
    gg.add(masterGear, gearCollar);

    // 悬停球体与三重双色拉丝古铜 (#B8964E) × 深蓝淬火精钢 (#232D3F) 倒角刻度齿环 + 蓝钢晶笼
    const hoverPivot = new THREE.Group();
    hoverPivot.position.set(0, 0.48, 0);

    const sphere = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.155, 24, 18)), mats.globeSphere);
    const geoCage = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.168, 0)), orreryCageMat);
    const spindleRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.56, 8)), mats.antiqueBrass);
    const rOuter = new THREE.Mesh(orreryOuterNotchedGeo, mats.antiqueBrass);
    const rMid = new THREE.Mesh(orreryMidNotchedGeo, mats.bluedSteel);
    const rInner = new THREE.Mesh(orreryInnerNotchedGeo, mats.antiqueBrass);
    rOuter.rotation.x = 0.65;
    rMid.rotation.set(1.2, 0.4, 0.2);
    rInner.rotation.set(0.3, 1.1, -0.5);

    const sat1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), mats.antiqueBrass);
    sat1.position.set(0.245, 0, 0);
    rOuter.add(sat1);
    const sat2 = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.018, 0)), mats.starCrystal);
    sat2.position.set(0, 0.212, 0);
    rMid.add(sat2);

    hoverPivot.add(sphere, geoCage, spindleRod, rOuter, rMid, rInner);

    // 悬停魔导蓝晶柔光晕
    const auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.set(0, 0.48, 0);
    aura.scale.set(0.86, 0.86, 1);

    const sh = H.createContactShadowDecal(tracker, { w: 0.38, d: 0.38, opacity: 0.38, y: 0.004 });
    gg.add(ped, cradle, hoverPivot, aura, sh);
    if (scale !== 1.0) gg.scale.setScalar(scale);

    return { group: gg, hoverPivot, sphere, rOuter, rMid, rInner, masterGear, pinions, auraMat };
  }

  // =========================================================================
  // 英雄组件③：定制倒角胡桃木书案（ExtrudeGeometry 弧角桌板 + Lathe 车削桌腿）
  // =========================================================================
  const deskLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.05),
    new THREE.Vector2(0.028, 0.1),
    new THREE.Vector2(0.034, 0.28),
    new THREE.Vector2(0.048, 0.34),
    new THREE.Vector2(0.034, 0.4),
    new THREE.Vector2(0.044, 0.66),
    new THREE.Vector2(0.05, 0.72),
  ];
  const deskLegGeo = tracker.geo(new THREE.LatheGeometry(deskLegProfile, 12));
  const legRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.007, 6, 12));
  legRingGeo.rotateX(Math.PI * 0.5);

  function buildRoundedRectShape(w, d, r) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const cr = Math.min(r, hw * 0.45, hd * 0.45);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + cr, -hd);
    sh.lineTo(hw - cr, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + cr);
    sh.lineTo(hw, hd - cr);
    sh.quadraticCurveTo(hw, hd, hw - cr, hd);
    sh.lineTo(-hw + cr, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - cr);
    sh.lineTo(-hw, -hd + cr);
    sh.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
    sh.closePath();
    return sh;
  }

  function createCarvedLibraryDesk({ width = 2.36, depth = 0.9, height = 0.78, velvetMat = mats.royalVelvet } = {}) {
    const dg = new THREE.Group();
    const bevel = 0.016;
    const topThick = 0.048;

    const topGeo = tracker.geo(new THREE.ExtrudeGeometry(buildRoundedRectShape(width, depth, 0.14), {
      depth: topThick,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 14,
    }));
    topGeo.rotateX(Math.PI * 0.5);
    const topMesh = new THREE.Mesh(topGeo, mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    dg.add(topMesh);

    // 桌面内嵌皇家蓝/冰蓝丝绒书写垫与黄铜描边
    const pad = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.36, 0.012, depth - 0.24)),
      velvetMat
    );
    pad.position.y = height + 0.005;
    const padGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.3, 0.008, depth - 0.18)),
      mats.brass
    );
    padGold.position.y = height + 0.002;
    dg.add(padGold, pad);

    // 雕花裙边与两侧黄铜抽屉拉环
    const apron = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.22, 0.11, depth - 0.18)),
      mats.walnutTrim
    );
    apron.position.y = height - topThick - bevel - 0.055;
    dg.add(apron);

    for (const dx of [-width * 0.26, width * 0.26]) {
      const pull = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), mats.brass);
      pull.position.set(dx, height - topThick - bevel - 0.06, depth * 0.5 - 0.08);
      dg.add(pull);
    }

    // 4 根饱满车削胡桃木桌腿 + 黄铜足套 + 底层联撑搁板
    const legTopY = height - topThick - bevel - 0.02;
    const scaleY = legTopY / 0.72;
    const lx = width * 0.5 - 0.18;
    const lz = depth * 0.5 - 0.14;
    const sabotGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.060, 12));
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(deskLegGeo, mats.walnut);
      leg.position.set(x, 0, z);
      leg.scale.set(1.12, scaleY, 1.12);
      leg.castShadow = true;
      const sabot = new THREE.Mesh(sabotGeo, mats.brass);
      sabot.position.set(x, 0.030, z);
      const ring = new THREE.Mesh(legRingGeo, mats.brass);
      ring.position.set(x, 0.34 * scaleY, z);
      ring.scale.setScalar(1.12);
      const legAo = H.createContactShadowDecal(tracker, {
        w: 0.24,
        d: 0.24,
        opacity: 0.38,
        shape: 'oval',
        y: 0.010,
        color: 0x0b0f1c,
      });
      legAo.position.set(x, 0.010, z);
      dg.add(leg, sabot, ring, legAo);
    });

    const lowShelf = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.38, 0.028, depth - 0.32)),
      mats.walnutTrim
    );
    lowShelf.position.y = 0.21;
    dg.add(lowShelf);

    const sh = H.createContactShadowDecal(tracker, {
      w: width + 0.44,
      d: depth + 0.44,
      opacity: 0.46,
      shape: 'rect',
      y: 0.009,
    });
    dg.add(sh);

    return { group: dg, surfaceY: height + 0.012 };
  }

  // =========================================================================
  // 英雄组件④：轮式黄铜橡木借阅推书车（4 只多辐条车轮 + 弯曲推杆 + 双层黄铜护栏书槽）
  // =========================================================================
  const wheelRimGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.018, 8, 18));
  const wheelTireGeo = tracker.geo(new THREE.TorusGeometry(0.132, 0.01, 6, 18));
  const wheelHubGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.036, 10));
  wheelHubGeo.rotateX(Math.PI * 0.5);
  const wheelSpokeGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 6));

  function createBookReturnTrolley({ scale = 1.0, seed = 11, withLantern = true } = {}) {
    const tg = new THREE.Group();

    // 4 只多辐条黄铜包边橡木车轮
    const wheelCoords = [
      [-0.44, -0.26],
      [0.44, -0.26],
      [-0.44, 0.26],
      [0.44, 0.26],
    ];
    for (let i = 0; i < wheelCoords.length; i++) {
      const [wx, wz] = wheelCoords[i];
      const wg = new THREE.Group();
      wg.position.set(wx, 0.14, wz);
      const rim = new THREE.Mesh(wheelRimGeo, mats.brass);
      const tire = new THREE.Mesh(wheelTireGeo, mats.rubberWheel);
      const hub = new THREE.Mesh(wheelHubGeo, mats.bronze);
      wg.add(rim, tire, hub);
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(wheelSpokeGeo, mats.brass);
        sp.rotation.z = (s / 3) * Math.PI;
        wg.add(sp);
      }
      const fork = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.12, 0.048)), mats.bronze);
      fork.position.set(0, 0.09, 0);
      wg.add(fork);
      tg.add(wg);
    }

    // 推车双层胡桃木承板、黄铜侧护栏杆与细栏柱（托护典籍告别平板块感）
    const deckLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.045, 0.58)), mats.walnut);
    deckLow.position.y = 0.26;
    const deckTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.045, 0.58)), mats.walnut);
    deckTop.position.y = 0.72;
    const midDivider = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.18, 0.032)), mats.walnutTrim);
    midDivider.position.set(0, 0.83, 0);
    tg.add(deckLow, deckTop, midDivider);

    // 双层前后黄铜细护栏（稳托上/下层古籍）
    const railBarGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 1.04, 8));
    railBarGeo.rotateZ(Math.PI * 0.5);
    const railPinGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.088, 6));
    [0.36, 0.82].forEach((ry) => {
      [-0.275, 0.275].forEach((rz) => {
        const bar = new THREE.Mesh(railBarGeo, mats.brass);
        bar.position.set(0, ry, rz);
        tg.add(bar);
        [-0.32, 0, 0.32].forEach((px) => {
          const pin = new THREE.Mesh(railPinGeo, mats.brass);
          pin.position.set(px, ry - 0.044, rz);
          tg.add(pin);
        });
      });
    });

    // 四角雕花立柱与前后防护端板
    [[-0.53, -0.26], [0.53, -0.26], [-0.53, 0.26], [0.53, 0.26]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.76, 8)), mats.walnutTrim);
      post.position.set(px, 0.62, pz);
      const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.03, 8, 8)), mats.brass);
      cap.position.set(px, 1.01, pz);
      tg.add(post, cap);
    });
    [-0.54, 0.54].forEach((ex) => {
      const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.54, 0.52)), mats.walnut);
      panel.position.set(ex, 0.54, 0);
      tg.add(panel);
    });

    // 两侧弯曲黄铜推扶手
    for (const side of [-1, 1]) {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.54, 0.82, -0.24),
        new THREE.Vector3(side * 0.68, 0.96, -0.22),
        new THREE.Vector3(side * 0.68, 0.96, 0.22),
        new THREE.Vector3(side * 0.54, 0.82, 0.24),
      ]);
      const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 16, 0.015, 8, false)), mats.brass);
      tg.add(handle);
    }

    // 双层满载古籍书山（H.createDetailedBookstack）
    const topStackL = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: true,
      openLayout: 'beside',
      bookmark: true,
      leaning: 1,
      scale: 0.56,
      seed,
      withShadow: false,
    });
    topStackL.position.set(-0.24, 0.745, 0.04);
    const topStackR = H.createDetailedBookstack(tracker, {
      count: 4,
      openBook: false,
      bookmark: false,
      leaning: 1,
      scale: 0.54,
      seed: seed + 5,
      withShadow: false,
    });
    topStackR.position.set(0.28, 0.745, -0.05);
    const botStack = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: false,
      bookmark: false,
      leaning: 1,
      scale: 0.58,
      seed: seed + 11,
      withShadow: false,
    });
    botStack.position.set(-0.08, 0.285, 0.02);
    tg.add(topStackL, topStackR, botStack);
    updaters.push((dt, elapsed) => topStackL.update(elapsed));

    // 可选车角小巧琥珀琉璃提灯（不新增 PointLight，仅柔和微光）
    if (withLantern) {
      const miniLamp = createAmberBrassDeskLamp({ withLight: false, scale: 0.62, phase: seed * 0.35 });
      miniLamp.group.position.set(0.36, 0.745, 0.14);
      tg.add(miniLamp.group);
    }

    const sh = H.createContactShadowDecal(tracker, {
      w: 1.54,
      d: 0.96,
      opacity: 0.46,
      shape: 'rect',
      y: 0.009,
    });
    tg.add(sh);

    if (scale !== 1.0) tg.scale.setScalar(scale);
    return tg;
  }

  // =========================================================================
  // 1. 英雄场景组 A：「星穹研读书案」(3.55, 0, -2.28)
  //    黄金右前构图位，与左侧绿罩桌 (-3.6, -2.25) 呼应，内含 PointLight #1
  // =========================================================================
  const stellarDesk = createCarvedLibraryDesk({
    width: 2.46,
    depth: 0.96,
    height: 0.86,
    velvetMat: mats.royalVelvet,
  });
  stellarDesk.group.position.set(3.55, 0, -2.28);

  // 左：悬停星轨地球仪
  const heroGlobe = createHoveringCelestialGlobe({ scale: 1.04 });
  heroGlobe.group.position.set(-0.88, stellarDesk.surfaceY, -0.04);
  stellarDesk.group.add(heroGlobe.group);

  // 中：高低错落古籍书山（含翻开古籍、铜书签与斜倚典籍）
  const stellarBooks = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 2,
    scale: 0.60,
    seed: 21,
    withShadow: true,
  });
  stellarBooks.position.set(-0.30, stellarDesk.surfaceY, 0.10);
  stellarDesk.group.add(stellarBooks);

  // 右：定制琥珀琉璃黄铜阅读台灯（PointLight #1，软渲染时自动关闭）
  const stellarLamp = createAmberBrassDeskLamp({
    withLight: !isSoftware,
    scale: 0.96,
    phase: 0.6,
  });
  stellarLamp.group.name = 'library_stellar_orange_desk_lamp';
  stellarLamp.group.userData = { isRightOrangeDeskLamp: true };
  stellarLamp.group.position.set(0.36, stellarDesk.surfaceY, -0.28);
  stellarLamp.group.rotation.y = -0.35;
  stellarDesk.group.add(stellarLamp.group);

  // 右前：安静自习雪瓷银边红茶组（含袅袅热气，按 1.65m 主角比例校正至 0.95，与台灯/书山彻底零叠压）
  const stellarTea = H.createTeaServiceSet(tracker, {
    scale: 0.95,
    includeStand: false,
    cups: 1,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe3be67,
    accentBlue: 0x1658eb,
  });
  stellarTea.position.set(0.94, stellarDesk.surfaceY, 0.16);
  stellarDesk.group.add(stellarTea);

  // 书案互动星蓝柔光晕
  const stellarInteractHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const stellarInteractHalo = new THREE.Sprite(stellarInteractHaloMat);
  stellarInteractHalo.position.set(0, stellarDesk.surfaceY + 0.65, 0.06);
  stellarInteractHalo.scale.set(2.1, 1.7, 1);
  stellarDesk.group.add(stellarInteractHalo);

  group.add(stellarDesk.group);
  updaters.push((dt, elapsed) => {
    stellarBooks.update(elapsed);
    stellarTea.update(elapsed);
  });

  // =========================================================================
  // 2. 英雄场景组 B：「靠墙据点杂书书山角」(-14.35, 0, -2.35)
  //    紧邻希尔维亚与诺艾儿的双人据点桌，营造极有生活气的悠闲阅读角
  // =========================================================================
  const mountainDesk = createCarvedLibraryDesk({
    width: 1.92,
    depth: 0.90,
    height: 0.82,
    velvetMat: mats.iceVelvet,
  });
  mountainDesk.group.position.set(-14.35, 0, -2.35);

  const duoMainStack = H.createDetailedBookstack(tracker, {
    count: 6,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 2,
    scale: 0.52,
    seed: 37,
    withShadow: true,
  });
  duoMainStack.position.set(-0.62, mountainDesk.surfaceY, 0.10);
  mountainDesk.group.add(duoMainStack);

  const duoTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.96,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe3be67,
    accentBlue: 0x1658eb,
  });
  duoTeaSet.position.set(0.52, mountainDesk.surfaceY, 0.08);
  mountainDesk.group.add(duoTeaSet);

  const duoCornerLamp = createAmberBrassDeskLamp({
    withLight: false,
    scale: 0.86,
    phase: 2.1,
  });
  duoCornerLamp.group.position.set(-0.04, mountainDesk.surfaceY, -0.24);
  duoCornerLamp.group.rotation.y = -0.45;
  mountainDesk.group.add(duoCornerLamp.group);

  // 桌角地面落地古籍书山（自带接触阴影，避让左侧落地阅读灯 (-16.05,-2.55) 与桌沿）
  const floorBookStack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.70,
    seed: 53,
    withShadow: true,
  });
  floorBookStack.position.set(-1.26, 0, 0.36);
  mountainDesk.group.add(floorBookStack);

  // 杂书书山互动暖金柔光晕
  const mountainInteractHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf8a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mountainInteractHalo = new THREE.Sprite(mountainInteractHaloMat);
  mountainInteractHalo.position.set(0, mountainDesk.surfaceY + 0.55, 0.06);
  mountainInteractHalo.scale.set(1.9, 1.5, 1);
  mountainDesk.group.add(mountainInteractHalo);

  group.add(mountainDesk.group);
  updaters.push((dt, elapsed) => {
    duoMainStack.update(elapsed);
    duoTeaSet.update(elapsed);
  });

  // =========================================================================
  // 3. 2 辆轮式借阅推书车 + 既有 3 张阅读长桌精雕古籍书山/茶具/琥珀台灯增补
  // =========================================================================
  // 推书车 A：左前黄金特写位（props / hero 机位皆清晰，避开中央通道与出生点，按 1.65m 主角校准高度）
  const trolleyA = createBookReturnTrolley({ scale: 0.88, seed: 14, withLantern: true });
  trolleyA.position.set(-1.85, 0, 2.28);
  trolleyA.rotation.y = 0.28;
  group.add(trolleyA);

  // 推书车 B：右翼禁书展柜与借阅钟台之间
  const trolleyB = createBookReturnTrolley({ scale: 0.86, seed: 29, withLantern: true });
  trolleyB.position.set(10.85, 0, -2.25);
  trolleyB.rotation.y = -0.34;
  group.add(trolleyB);

  // 为既有 3 张阅读长桌增补错落书山、红茶组与琥珀台灯（同步抬升桌高 0.925/0.885 并严密避让既有绿罩台灯与翻开典籍）
  const tableWestBooks = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 1,
    scale: 0.54,
    seed: 61,
    withShadow: true,
  });
  tableWestBooks.position.set(-14.22, 0.925, -7.12);
  group.add(tableWestBooks);

  const tableWestTea = H.createTeaServiceSet(tracker, {
    scale: 0.98,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe3be67,
    accentBlue: 0x1658eb,
  });
  tableWestTea.position.set(-13.08, 0.925, -7.12);
  group.add(tableWestTea);

  const tableEastBooks = H.createDetailedBookstack(tracker, {
    count: 6,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.54,
    seed: 73,
    withShadow: true,
  });
  tableEastBooks.position.set(2.46, 0.925, -6.96);
  group.add(tableEastBooks);

  const tableEastAmber = createAmberBrassDeskLamp({ withLight: false, scale: 0.92, phase: 3.4 });
  tableEastAmber.group.position.set(5.96, 0.925, -6.22);
  group.add(tableEastAmber.group);

  const frontLeftBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.48,
    seed: 83,
    withShadow: true,
  });
  frontLeftBooks.position.set(-4.88, 0.885, -2.44);
  group.add(frontLeftBooks);

  updaters.push((dt, elapsed) => {
    tableWestBooks.update(elapsed);
    tableWestTea.update(elapsed);
    tableEastBooks.update(elapsed);
  });

  // =========================================================================
  // 4. 4 幅馆藏星图与历代院长巴洛克描金油画（H.createOrnateFramePainting）
  //    全部严格挂于 1 层安全空墙（y = 2.65，避开 sideZs=[-9.8,-6.8,-4.1] 书架、两侧门廊与 y=4.95 二层楼板）
  // =========================================================================
  const paintingSpecs = [
    { x: -23.16, y: 2.65, z: 3.52, rotY: Math.PI * 0.5, w: 0.84, h: 1.16, subject: 'starry', seed: 11 },
    { x: 23.16, y: 2.65, z: -0.42, rotY: -Math.PI * 0.5, w: 1.24, h: 1.14, subject: 'alpine', seed: 1 },
    { x: 23.16, y: 2.65, z: 3.45, rotY: -Math.PI * 0.5, w: 1.44, h: 1.20, subject: 'estate', seed: 29 },
    { x: 23.16, y: 2.65, z: -1.94, rotY: -Math.PI * 0.5, w: 1.24, h: 1.58, subject: 'portrait', seed: 33 },
  ];
  const paintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.11,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe0ba60,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  }

  // =========================================================================
  // 5. 4 盏 1.60m 室内凹槽黄铜百褶丝绸落地阅读灯（彻底替代 2.5m 室外黑铁街灯）
  //    仅第 1 盏在非软渲染下启用 PointLight（PointLight #2，总新增严格 <= 2！）
  // =========================================================================
  const parlorBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.182, 0.024),
    new THREE.Vector2(0.152, 0.046),
    new THREE.Vector2(0.118, 0.078),
    new THREE.Vector2(0.068, 0.115),
    new THREE.Vector2(0.042, 0.155),
    new THREE.Vector2(0.032, 0.185),
  ], 24));
  const parlorKnopGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.044, 0.035),
    new THREE.Vector2(0.052, 0.072),
    new THREE.Vector2(0.036, 0.112),
    new THREE.Vector2(0.024, 0.14),
  ], 18));
  const parlorFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.028, 0.022),
    new THREE.Vector2(0.014, 0.062),
    new THREE.Vector2(0.003, 0.095),
  ], 14));
  const parlorShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.218, 0.095),
    new THREE.Vector2(0.175, 0.215),
    new THREE.Vector2(0.115, 0.315),
  ], 32));
  {
    // 为丝绸灯罩叠加柔和垂直百褶起伏，远近皆呈温润织物质感
    const sp = parlorShadeGeo.attributes.position;
    for (let vi = 0; vi < sp.count; vi++) {
      const vx = sp.getX(vi);
      const vz = sp.getZ(vi);
      const r = Math.hypot(vx, vz);
      if (r > 0.01) {
        const ang = Math.atan2(vz, vx);
        const pleat = 1.0 + Math.sin(ang * 24) * 0.026;
        sp.setX(vi, vx * pleat);
        sp.setZ(vi, vz * pleat);
      }
    }
    sp.needsUpdate = true;
    parlorShadeGeo.computeVertexNormals();
  }
  const parlorShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.021, 0.025, 1.08, 12));
  const parlorFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.006, 0.96, 6));
  const parlorTrimBotGeo = tracker.geo(new THREE.TorusGeometry(0.245, 0.0085, 6, 30));
  parlorTrimBotGeo.rotateX(Math.PI * 0.5);
  const parlorTrimTopGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.0075, 6, 24));
  parlorTrimTopGeo.rotateX(Math.PI * 0.5);
  const parlorBulbGeo = tracker.geo(new THREE.SphereGeometry(0.044, 10, 10));

  const parlorLamps = [];
  function createParlorFloorLamp({ withLight = false, phase = 0 } = {}) {
    const pg = new THREE.Group();

    const footDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.205, 0.026, 24)), mats.walnutTrim);
    footDisc.position.y = 0.013;
    const base = new THREE.Mesh(parlorBaseGeo, mats.brass);
    base.position.y = 0.024;
    base.castShadow = true;

    const shaft = new THREE.Mesh(parlorShaftGeo, mats.brass);
    shaft.position.y = 0.72;
    shaft.castShadow = true;

    // 6 根精致竖向凹槽黄铜柱筋
    for (let f = 0; f < 6; f++) {
      const fa = (f / 6) * Math.PI * 2;
      const reed = new THREE.Mesh(parlorFluteGeo, mats.bronze);
      reed.position.set(Math.cos(fa) * 0.022, 0.70, Math.sin(fa) * 0.022);
      pg.add(reed);
    }

    const midKnop = new THREE.Mesh(parlorKnopGeo, mats.brass);
    midKnop.position.y = 0.66;
    const topCalyx = new THREE.Mesh(parlorKnopGeo, mats.brass);
    topCalyx.scale.set(0.82, 0.78, 0.82);
    topCalyx.position.y = 1.15;

    // 暖琥珀百褶丝绸钟形灯罩（低柔光无白曝）
    const shadeMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3b870,
      map: pleatedSilkTex,
      emissive: new THREE.Color(0xc27220),
      emissiveIntensity: 0.44,
      roughness: 0.76,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }));
    const shade = new THREE.Mesh(parlorShadeGeo, shadeMat);
    shade.position.y = 1.19;
    const trimBot = new THREE.Mesh(parlorTrimBotGeo, mats.brass);
    trimBot.position.y = 1.19;
    const trimTop = new THREE.Mesh(parlorTrimTopGeo, mats.brass);
    trimTop.position.y = 1.505;
    const finial = new THREE.Mesh(parlorFinialGeo, mats.brass);
    finial.position.y = 1.505; // 顶部总高精确 1.60m

    // 罩内柔光暖灯珠（克制暖蜜色，绝不透出刺眼 #FFFFFF）
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xefc274,
      emissive: new THREE.Color(0xffd89a),
      emissiveIntensity: 0.48,
      roughness: 0.45,
    }));
    const bulb = new THREE.Mesh(parlorBulbGeo, bulbMat);
    bulb.position.y = 1.32;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd89a,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.31;
    halo.scale.set(0.68, 0.64, 1);

    const sh = H.createContactShadowDecal(tracker, { w: 0.54, d: 0.54, opacity: 0.36, y: 0.009 });

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(0xffd89a, 0.85, 6.2, 1.45);
      light.position.set(0, 1.24, 0);
      pg.add(light);
    }

    pg.add(footDisc, base, shaft, midKnop, topCalyx, shade, trimBot, trimTop, finial, bulb, halo, sh);
    const rec = { group: pg, shadeMat, haloMat, light, phase };
    parlorLamps.push(rec);
    return rec;
  }

  const parlorLampSpecs = [
    { x: -16.05, z: -2.55, withLight: !isSoftware }, // PointLight #2（左移彻底脱离靠墙据点书山与地面书堆）
    { x: 6.12, z: -2.35, withLight: false }, // 同步右移以与右移后的青瓷盆景(5.46,-2.72)及右侧禁书展柜(7.8,-2.8)均保留清晰间距
    { x: -7.85, z: 2.42, withLight: false },
    { x: 9.15, z: 2.42, withLight: false },
  ];
  for (let i = 0; i < parlorLampSpecs.length; i++) {
    const ls = parlorLampSpecs[i];
    const lamp = createParlorFloorLamp({ withLight: ls.withLight, phase: i * 1.35 });
    lamp.group.position.set(ls.x, 0, ls.z);
    group.add(lamp.group);
  }

  // =========================================================================
  // 6. R6 绿植常春藤青瓷盆景（ivy/frostBloom 冬日雪瓷配色，零亮粉）+ 散落羊皮书笺
  // =========================================================================
  const potProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.16, 0.08),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.24, 0.36),
    new THREE.Vector2(0.21, 0.42),
    new THREE.Vector2(0.245, 0.46),
    new THREE.Vector2(0.20, 0.465),
  ];
  const potGeo = tracker.geo(new THREE.LatheGeometry(potProfile, 18));
  const soilGeo = tracker.geo(new THREE.CircleGeometry(0.195, 14));
  soilGeo.rotateX(-Math.PI * 0.5);

  const planterSpecs = [
    { x: 21.75, z: -0.35, scale: 1.0, seed: 101 },
    { x: 21.75, z: 2.52, scale: 1.04, seed: 113 },
    { x: -13.65, z: -4.05, scale: 0.92, seed: 127 }, // 外移脱离落地灯(-16.05)及阅读角桌沿，留出清晰走廊净距
    // 右侧研读圆角桌旁青瓷盆栽向右微移 +0.33m（5.13 -> 5.46），确保左叶彻底脱离深木桌右沿(4.796)并与落地灯(6.12)留出清晰间距
    { x: 5.46, z: -2.72, scale: 0.9, seed: 139 },
  ];
  const ivyPlanters = [];
  for (let i = 0; i < planterSpecs.length; i++) {
    const ps = planterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    const pot = new THREE.Mesh(potGeo, mats.celadonPot);
    pot.castShadow = true;
    const soil = new THREE.Mesh(soilGeo, mats.soil);
    soil.position.y = 0.42;
    const potLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.238, 0.01, 6, 20)), mats.brass);
    potLip.rotation.x = Math.PI * 0.5;
    potLip.position.y = 0.46;

    // 典雅常春藤盆景双层明暗层次：主叶冠微提亮翡翠常春藤绿（0x5c9678）+ 下层垂蔓深祖母绿（0x4d8267）压底
    const ivyBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 0.72,
      height: 0.62,
      depth: 0.72,
      layers: 6,
      color: 0x5c9678,
      swayAmp: 0.022,
      withShadow: false,
      seed: ps.seed,
    });
    ivyBush.position.set(0, 0.4, 0);

    const ivyTrail = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.48,
      height: 0.38,
      depth: 0.22,
      layers: 4,
      color: 0x4d8267,
      swayAmp: 0.025,
      withShadow: false,
      seed: ps.seed + 7,
    });
    ivyTrail.position.set(0, 0.48, 0.20);

    // 逐层强化叶面明暗梯度：受光顶层温润微亮、底叶沉稳压暗，避免一团死黑且杜绝荧光草绿
    let bushLayerIdx = 0;
    ivyBush.traverse((o) => {
      if (o && o.isMesh && o.material) {
        const isUpper = (bushLayerIdx % 2 === 1) || (o.position && o.position.y > 0.22);
        if (typeof o.material.roughness === 'number') {
          o.material.roughness = isUpper ? 0.68 : 0.82;
        }
        if (o.material.emissive && typeof o.material.emissive.setHex === 'function') {
          o.material.emissive.setHex(isUpper ? 0x1e4a32 : 0x102c1e);
          o.material.emissiveIntensity = isUpper ? 0.12 : 0.06;
        }
        o.material.needsUpdate = true;
        bushLayerIdx++;
      }
    });
    ivyTrail.traverse((o) => {
      if (o && o.isMesh && o.material) {
        if (typeof o.material.roughness === 'number') {
          o.material.roughness = 0.80;
        }
        if (o.material.emissive && typeof o.material.emissive.setHex === 'function') {
          o.material.emissive.setHex(0x133424);
          o.material.emissiveIntensity = 0.07;
        }
        o.material.needsUpdate = true;
      }
    });

    const sh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.4, y: 0.009 });
    pg.add(pot, soil, potLip, ivyBush, ivyTrail, sh);
    if (ps.scale !== 1.0) pg.scale.setScalar(ps.scale);
    group.add(pg);
    ivyPlanters.push(ivyBush, ivyTrail);
  }

  // 4 处长桌旁与书阶散落的古旧羊皮手抄书笺（赋予高清暗棕魔导手写贴图 + 微卷弧度，告别素白纸片）
  const scatterSpecs = [
    { x: 1.88, z: -2.18, type: 'papers', w: 0.78, d: 0.48, count: 6, seed: 211, y: 0.015 },
    { x: -12.95, z: -1.85, type: 'letters', w: 0.68, d: 0.38, count: 5, seed: 223, y: 0.015 },
    { x: -2.55, z: 2.15, type: 'papers', w: 0.92, d: 0.42, count: 6, seed: 239, y: 0.015 },
    { x: 14.55, z: -1.65, type: 'letters', w: 0.76, d: 0.56, count: 6, seed: 251, y: 0.015 },
  ];
  const paperScatters = [];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: ss.count,
      width: ss.w,
      depth: ss.d,
      scale: 0.72,
      color: 0x8b1e28,
      y: ss.y,
      seed: ss.seed,
    });
    if (cl && cl.mesh && cl.mesh.material) {
      if (sheetTex) cl.mesh.material.map = sheetTex;
      cl.mesh.material.color.setHex(0xe8d6b4);
      cl.mesh.material.roughness = 0.90;
      cl.mesh.material.needsUpdate = true;
    }
    if (cl && cl.mesh && cl.mesh.geometry && cl.mesh.geometry.attributes && cl.mesh.geometry.attributes.position) {
      const gp = cl.mesh.geometry.attributes.position;
      for (let vi = 0; vi < gp.count; vi++) {
        const vx = gp.getX(vi);
        const vz = gp.getZ(vi);
        const cornerLift = Math.max(0, vx + 0.04) * Math.max(0, vz + 0.05) * 0.85;
        gp.setY(vi, gp.getY(vi) + cornerLift + Math.sin(vx * 11.0) * 0.006);
      }
      gp.needsUpdate = true;
      cl.mesh.geometry.computeVertexNormals();
    }
    cl.position.set(ss.x, 0, ss.z);
    group.add(cl);
    paperScatters.push(cl);
  }

  // =========================================================================
  // 6b. 实机纠偏可逆替换：
  //     (1) 4 盏大厅吊灯上 40 处硬圆锥烛火 → 单批次 InstancedMesh 柔和滴泪暖焰 + 柔光晕
  //     (2) 双人据点桌玻璃花瓶粗糙二十面体蓝球 → 高精冰蓝风铃花簇（frostBloom）
  // =========================================================================
  const candleReplacements = [];
  let candleFlameInst = null;
  const candleDummy = new THREE.Object3D();
  const tearFlameProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.016),
    new THREE.Vector2(0.032, 0.044),
    new THREE.Vector2(0.018, 0.088),
    new THREE.Vector2(0.002, 0.125),
  ];
  const tearFlameGeo = tracker.geo(new THREE.LatheGeometry(tearFlameProfile, 10));
  const tearFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfce6ad }));

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let flameIdx = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // (1) 吊灯硬圆锥烛火 ConeGeometry(0.045, 0.14, 6) at y ≈ 12.13, z ≈ -3.4
      if (
        gType === 'ConeGeometry' &&
        Math.abs((p.radius || 0) - 0.045) < 0.012 &&
        Math.abs((p.height || 0) - 0.14) < 0.02 &&
        tmpW.y > 10.5 &&
        tmpW.y < 13.5
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => {
          obj.visible = prev;
        });

        const hMat = tracker.mat(new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffd89a,
          transparent: true,
          opacity: 0.30,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const hSp = new THREE.Sprite(hMat);
        hSp.position.copy(tmpW);
        hSp.scale.set(0.56, 0.62, 1);
        group.add(hSp);
        candleReplacements.push({
          src: obj,
          halo: hSp,
          haloMat: hMat,
          phase: flameIdx * 0.77,
        });
        flameIdx++;
        return;
      }

      // (2) 双人据点桌玻璃花瓶粗糙二十面体蓝球 IcosahedronGeometry(0.09, 0) at (-10.76, 1.13, -2.86)
      if (
        gType === 'IcosahedronGeometry' &&
        Math.abs((p.radius || 0) - 0.09) < 0.02 &&
        Math.abs(tmpW.x - (-10.76)) < 0.35 &&
        Math.abs(tmpW.y - 1.13) < 0.25 &&
        Math.abs(tmpW.z - (-2.86)) < 0.35
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => {
          obj.visible = prev;
        });

        const bellflowerBouquet = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.34,
          height: 0.3,
          depth: 0.34,
          layers: 5,
          color: 0xdbeafe,
          swayAmp: 0.018,
          withShadow: false,
          seed: 707,
        });
        bellflowerBouquet.position.set(tmpW.x, tmpW.y - 0.08, tmpW.z);
        group.add(bellflowerBouquet);
        ivyPlanters.push(bellflowerBouquet);
      }
    });

    if (candleReplacements.length > 0) {
      candleFlameInst = new THREE.InstancedMesh(tearFlameGeo, tearFlameMat, candleReplacements.length);
      for (let i = 0; i < candleReplacements.length; i++) {
        candleReplacements[i].src.getWorldPosition(tmpW);
        candleDummy.position.set(tmpW.x, tmpW.y - 0.06, tmpW.z);
        candleDummy.rotation.set(0, 0, 0);
        candleDummy.scale.set(1, 1, 1);
        candleDummy.updateMatrix();
        candleFlameInst.setMatrixAt(i, candleDummy.matrix);
      }
      candleFlameInst.instanceMatrix.needsUpdate = true;
      group.add(candleFlameInst);
    }
  }

  // =========================================================================
  // 7. R6 + R7 16 张轻盈漂浮旋转的魔导羊皮纸页 + 2 组柔和香槟金微尘
  // =========================================================================
  // 自然 S 型微卷 + 书角轻翘羊皮纸几何体（8×8 细腻弧度）
  const curvedSheetGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.32, 8, 8));
  {
    const sp = curvedSheetGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      const y = sp.getY(i);
      const dogEar = Math.max(0, x + 0.03) * Math.max(0, y + 0.05) * 1.15;
      sp.setZ(i, Math.sin(x * 10.5) * 0.022 + (y * y) * 0.22 + dogEar);
    }
    sp.needsUpdate = true;
    curvedSheetGeo.computeVertexNormals();
  }

  const floatingSheets = [];
  function addFloatingSheet(cfg) {
    const m = new THREE.Mesh(curvedSheetGeo, mats.sheet);
    m.userData = {
      isFloatingManuscript: true,
      isStellarFloatingSheet: cfg.zone === 'stellar',
    };
    const ang0 = cfg.phase;
    m.position.set(
      cfg.cx + Math.cos(ang0) * cfg.orbitR,
      cfg.baseY + Math.sin(cfg.phase) * cfg.bobAmp,
      cfg.cz + Math.sin(ang0) * cfg.orbitR * 0.72
    );
    group.add(m);
    floatingSheets.push({ mesh: m, ...cfg });
  }

  // 6 张环绕星穹研读书案中央古籍正上方旋升（cx 右移至 3.64 并收紧半径 0.18..0.26、基高 2.04..2.48m，全周期彻底脱离左侧蓝色地球仪 x=2.79 顶环与右侧琥珀灯 x=4.23）
  for (let i = 0; i < 6; i++) {
    addFloatingSheet({
      zone: 'stellar',
      cx: 3.64,
      cz: -2.26,
      baseY: 2.04 + (i % 3) * 0.22,
      orbitR: 0.18 + (i % 2) * 0.08,
      orbitSpeed: (0.44 + i * 0.05) * (i % 2 === 0 ? 1 : -1),
      bobAmp: 0.06 + (i % 3) * 0.02,
      phase: (i / 6) * Math.PI * 2,
    });
  }
  // 4 张环绕据点杂书书山 (-14.58, -2.35) 轻轻起落（同步抬升基高至 1.74..2.00m，彻底脱离抬高后的桌角暖灯）
  for (let i = 0; i < 4; i++) {
    addFloatingSheet({
      zone: 'mountain',
      cx: -14.58,
      cz: -2.35,
      baseY: 1.74 + (i % 2) * 0.26,
      orbitR: 0.30 + (i % 2) * 0.16,
      orbitSpeed: (0.38 + i * 0.07) * (i % 2 === 0 ? 1 : -1),
      bobAmp: 0.09 + (i % 2) * 0.03,
      phase: (i / 4) * Math.PI * 2 + 0.5,
    });
  }
  // 6 张沿大厅左右两翼高空光柱飘逸滑翔（严格清除 C 位禁飞区 x∈[-3.8,+3.8]，全周期零遮挡/零穿模 2F 过梁、栏杆与铭牌）
  const hallSheetAnchors = [
    [-12.6, 6.8, -4.2],
    [-9.6, 5.8, -3.4],
    [-5.8, 6.4, -4.2],
    [6.2, 6.2, -3.8],
    [10.4, 5.8, -3.2],
    [12.4, 6.9, -4.0],
  ];
  for (let i = 0; i < hallSheetAnchors.length; i++) {
    const [hx, hy, hz] = hallSheetAnchors[i];
    addFloatingSheet({
      zone: 'hall',
      cx: hx,
      cz: hz,
      baseY: hy,
      orbitR: 0.65 + (i % 3) * 0.14,
      orbitSpeed: (0.26 + i * 0.035) * (i % 2 === 0 ? 1 : -1),
      bobAmp: 0.20,
      phase: i * 1.15,
    });
  }

  // 2 组近景细腻香槟金浮尘微粒（#FFE6B0，粒径缩半 50% 告别纯白雪花圆点）
  const nearDustMotes = [];
  const moteDensity = isSoftware ? 0.68 : 1.0;
  [
    { x: 3.55, y: 1.75, z: -2.1, w: 2.8, h: 2.4, d: 1.8, count: 36, seed: 811 },
    { x: -14.35, y: 1.65, z: -2.15, w: 2.4, h: 2.2, d: 1.7, count: 30, seed: 829 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteDensity),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xffe6b0, 0xf5d696, 0xffecbf, 0xe6c47e],
      size: 4.5,
      opacity: 0.30,
      speed: 0.24,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    nearDustMotes.push(dm);
  });

  // =========================================================================
  // 8. R8 新增 2 处原著感 [E] 微交互（严控在 walkBounds 内，距既有出口/交互 >= 2.86m）
  // =========================================================================
  const state = {
    mountainIdx: 0,
    mountainPulse: 0,
    stellarIdx: 0,
    stellarPulse: 0,
  };

  const interactDefs = [
    {
      id: 'library_duo_book_mountain',
      label: '翻阅据点旁的古籍书山',
      prompt: '按 [E] 在靠墙据点旁翻阅古籍书山',
      x: -14.35,
      z: -0.85,
      radius: 1.75,
      markerColor: 0xf6c96c,
      onInteract(api) {
        const msg = DUO_MOUNTAIN_NOTES[state.mountainIdx % DUO_MOUNTAIN_NOTES.length];
        state.mountainIdx++;
        state.mountainPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffd98a, intensity: 4.0, x: -14.35, y: 1.45, z: -2.2 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
    {
      id: 'library_stellar_manuscripts',
      label: '端详星穹阅读灯下的漂浮手稿',
      prompt: '按 [E] 驻足端详星穹阅读灯下的漂浮手稿',
      x: 3.55,
      z: -0.78,
      radius: 1.75,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = STELLAR_MANUSCRIPT_NOTES[state.stellarIdx % STELLAR_MANUSCRIPT_NOTES.length];
        state.stellarIdx++;
        state.stellarPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('paper');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: 3.55, y: 1.65, z: -2.15 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.62,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    const ringMesh = mk.ring || mk.group.children[0] || null;
    const gemMesh = mk.gem || mk.group.children[1] || null;
    const ringMat = ringMesh && ringMesh.material && ringMesh.material.uniforms ? ringMesh.material : null;
    // 默认出生态彻底隐藏，仅当主角靠近 < 1.3m 时柔和淡入，地毯零常驻发光圆环
    if (ringMesh) ringMesh.visible = false;
    if (ringMat && ringMat.uniforms && ringMat.uniforms.uOpacity) {
      ringMat.uniforms.uOpacity.value = 0;
    }
    if (gemMesh) gemMesh.visible = false;
    interactMarkers.push({
      mk,
      x: d.x,
      z: d.z,
      ring: ringMesh,
      ringMat,
      gem: gemMesh,
      gemMat: gemMesh && gemMesh.material ? gemMesh.material : null,
    });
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
  // 9. 实时帧更新（零每帧 GC 对象分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.4,
    duskFactor: 0.6,
    nightFactor: 0.2,
    fogDensity: 0,
    windStrength: 0.2,
  };
  const tmpVec = new THREE.Vector3();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const dusk = e.duskFactor !== undefined ? e.duskFactor : 0.6;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.2;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(dusk, 0.38);
    indoorEnv.nightFactor = night;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = wind;

    // 9a. 微交互脉动衰减
    if (state.mountainPulse > 0.001) {
      state.mountainPulse = Math.max(0, state.mountainPulse - safeDt * 0.55);
      const mp = Math.sin(state.mountainPulse * Math.PI);
      mountainInteractHaloMat.opacity = mp * 0.52;
      const ms = 1.65 + (1 - state.mountainPulse) * 0.55;
      mountainInteractHalo.scale.set(ms, ms * 0.82, 1);
      duoCornerLamp.boost = mp * 0.85;
    } else if (mountainInteractHaloMat.opacity > 0) {
      mountainInteractHaloMat.opacity = 0;
      duoCornerLamp.boost = 0;
    }

    if (state.stellarPulse > 0.001) {
      state.stellarPulse = Math.max(0, state.stellarPulse - safeDt * 0.52);
      const sp = Math.sin(state.stellarPulse * Math.PI);
      stellarInteractHaloMat.opacity = sp * 0.54;
      const ss = 1.85 + (1 - state.stellarPulse) * 0.62;
      stellarInteractHalo.scale.set(ss, ss * 0.84, 1);
      stellarLamp.boost = sp * 0.95;
    } else if (stellarInteractHaloMat.opacity > 0) {
      stellarInteractHaloMat.opacity = 0;
      stellarLamp.boost = 0;
    }

    // 9b. 琥珀琉璃台灯与室内百褶丝绸落地阅读灯柔光微颤（严格限幅防烧白，全员暖琥珀 #FFD89A）
    const warmth = 0.76 + dusk * 0.22 + night * 0.30;
    for (let i = 0; i < amberLamps.length; i++) {
      const lm = amberLamps[i];
      const flk = 0.94 + 0.04 * Math.sin(elapsed * 5.6 + lm.phase) + 0.02 * Math.sin(elapsed * 11.3 + lm.phase * 2);
      const lv = (warmth + lm.boost * 0.55) * flk;
      lm.shadeMat.emissiveIntensity = Math.min(0.62, 0.38 * lv);
      lm.haloMat.opacity = Math.min(0.22, 0.13 * lv);
      if (lm.light) {
        lm.light.intensity = Math.min(1.02, 0.64 * lv);
      }
    }
    for (let i = 0; i < parlorLamps.length; i++) {
      const pl = parlorLamps[i];
      const flk = 0.95 + 0.05 * Math.sin(elapsed * 4.4 + pl.phase);
      const lv = warmth * flk;
      pl.shadeMat.emissiveIntensity = Math.min(0.50, 0.34 * lv);
      pl.haloMat.opacity = Math.min(0.18, 0.12 * lv);
      if (pl.light) {
        pl.light.intensity = Math.min(1.05, 0.72 * lv);
      }
    }

    // 9c. 悬停双色刻度齿环浑天仪差速旋转、底座齿轮啮合与悬浮呼吸
    const gBoost = 1.0 + state.stellarPulse * 2.2;
    heroGlobe.hoverPivot.position.y = 0.48 + Math.sin(elapsed * 1.9) * 0.028 + state.stellarPulse * 0.055;
    heroGlobe.sphere.rotation.y += safeDt * 0.35 * gBoost;
    heroGlobe.rOuter.rotation.z += safeDt * 0.42 * gBoost;
    heroGlobe.rMid.rotation.y -= safeDt * 0.58 * gBoost;
    heroGlobe.rInner.rotation.x += safeDt * 0.72 * gBoost;
    if (heroGlobe.masterGear) {
      heroGlobe.masterGear.rotation.y += safeDt * 0.32 * gBoost;
      for (let i = 0; i < heroGlobe.pinions.length; i++) {
        heroGlobe.pinions[i].rotation.y -= safeDt * 0.32 * (20 / 10) * gBoost;
      }
    }
    heroGlobe.auraMat.opacity = Math.min(0.82, 0.28 + night * 0.22 + state.stellarPulse * 0.38 + 0.06 * Math.sin(elapsed * 2.4));

    // 9d. 16 张轻盈漂浮羊皮纸缓慢旋升律动
    for (let i = 0; i < floatingSheets.length; i++) {
      const sh = floatingSheets[i];
      const boost = sh.zone === 'stellar'
        ? state.stellarPulse
        : sh.zone === 'mountain'
          ? state.mountainPulse
          : 0;
      const ang = elapsed * sh.orbitSpeed + sh.phase + boost * 1.4;
      const rad = sh.orbitR + boost * 0.24;
      sh.mesh.position.set(
        sh.cx + Math.cos(ang) * rad,
        sh.baseY + Math.sin(elapsed * 1.35 + sh.phase) * sh.bobAmp + boost * 0.34,
        sh.cz + Math.sin(ang) * rad * 0.72
      );
      sh.mesh.rotation.set(
        sh.zone === 'hall'
          ? (0.42 + Math.sin(elapsed * 1.3 + sh.phase) * 0.16)
          : (0.35 + Math.sin(elapsed * 1.6 + sh.phase) * 0.24),
        sh.zone === 'hall'
          ? (Math.sin(elapsed * 0.55 + sh.phase) * 0.52)
          : (-ang + Math.PI * 0.5),
        Math.cos(elapsed * 1.4 + sh.phase) * 0.18
      );
    }

    // 9e. 吊灯 40 处柔和滴泪烛火实时跟随摆动（单 InstancedMesh 批次，零 GC）
    if (candleFlameInst && candleReplacements.length > 0) {
      const candleBoost = 0.72 + dusk * 0.32 + night * 0.5;
      for (let i = 0; i < candleReplacements.length; i++) {
        const cr = candleReplacements[i];
        cr.src.getWorldPosition(tmpVec);
        const fl = 0.88 + 0.14 * Math.sin(elapsed * 8.4 + cr.phase);
        candleDummy.position.set(tmpVec.x, tmpVec.y - 0.06, tmpVec.z);
        candleDummy.rotation.set(0, 0, 0);
        candleDummy.scale.set(1.0, fl * (0.9 + night * 0.15), 1.0);
        candleDummy.updateMatrix();
        candleFlameInst.setMatrixAt(i, candleDummy.matrix);
        cr.halo.position.copy(tmpVec);
        cr.haloMat.opacity = Math.min(0.48, 0.26 * candleBoost * fl);
      }
      candleFlameInst.instanceMatrix.needsUpdate = true;
    }

    // 9f. 馆藏油画、常春藤盆景、微尘、散落手稿与交互地标更新（仅主角极近距 < 1.3m 时柔和淡入，默认态零杂环）
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.45, indoorEnv);
    }
    for (let i = 0; i < ivyPlanters.length; i++) {
      ivyPlanters[i].sway(elapsed, 0.35 + wind * 0.45);
    }
    for (let i = 0; i < nearDustMotes.length; i++) {
      nearDustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < paperScatters.length; i++) {
      paperScatters[i].update(elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    const px = typeof e.playerX === 'number' ? e.playerX : 1.15;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : 0.75;
    const PROXIMITY_RING_RADIUS = 1.3;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.85);
      const dist = Math.hypot(im.x - px, im.z - pz);
      const nearFade = dist < PROXIMITY_RING_RADIUS
        ? Math.max(0, Math.min(1, (PROXIMITY_RING_RADIUS - dist) / 0.55))
        : 0;
      if (im.ring) im.ring.visible = nearFade > 0.01;
      if (im.ringMat && im.ringMat.uniforms && im.ringMat.uniforms.uOpacity) {
        im.ringMat.uniforms.uOpacity.value = nearFade > 0.01 ? im.ringMat.uniforms.uOpacity.value * nearFade : 0;
      }
      if (im.gem && im.gemMat) {
        im.gem.visible = nearFade > 0.02;
        if (im.gem.visible) im.gemMat.opacity *= nearFade;
      }
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    amberLamps.length = 0;
    parlorLamps.length = 0;
    candleReplacements.length = 0;
    floatingSheets.length = 0;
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
