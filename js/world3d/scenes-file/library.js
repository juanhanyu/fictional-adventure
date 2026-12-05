(function(global){
'use strict';
/**
 * library.js
 * 圣阿斯拉魔法大学 · 星穹藏书图书馆（三层通天书海）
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

    // 十二星宫罗马数字与符文装饰
    const zodiac = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    g.fillStyle = '#f8dfa0';
    g.font = 'bold 26px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
      g.save();
      g.translate(cx + Math.cos(a) * 460, cy + Math.sin(a) * 460);
      g.rotate(a + Math.PI * 0.5);
      g.fillText(zodiac[i], 0, 0);
      g.restore();
    }

    // 绘制多组星座连线（极北冰龙座、风神翼座、圣阿斯拉星冠座）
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

    // 中央八芒圣阿斯拉北极星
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

    // 顶部微深胶痕与手绘线条
    g.fillStyle = 'rgba(202,138,4,0.18)';
    g.fillRect(0, 0, sz, 28);
    g.strokeStyle = 'rgba(133,77,14,0.58)';
    g.lineWidth = 4;
    for (let row = 0; row < 5; row++) {
      const y = 58 + row * 32;
      g.beginPath();
      g.moveTo(26, y);
      g.bezierCurveTo(92, y - 5, 154, y + 6, row === 4 ? 168 : 226, y - 2);
      g.stroke();
    }
    // 右下角可爱小星星涂鸦
    g.fillStyle = '#d97706';
    g.font = 'bold 34px Georgia, serif';
    g.fillText('★', 194, 224);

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

  // 4. 《远古风神与古龙考》古籍内页纹理 (512×256)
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

    // 左页：风神翼与古龙星纹插画
    g.strokeStyle = '#3b2c68';
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(126, 114, 54, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#92400e';
    g.beginPath();
    g.moveTo(76, 128);
    g.quadraticCurveTo(126, 52, 176, 128);
    g.quadraticCurveTo(126, 108, 76, 128);
    g.stroke();

    // 右页：仿古密写文献段落与首字纹饰
    g.fillStyle = '#7f1d1d';
    g.fillRect(288, 30, 34, 34);
    g.fillStyle = '#fef3c7';
    g.font = 'bold 22px Georgia, serif';
    g.fillText('A', 297, 55);

    g.fillStyle = 'rgba(54,36,22,0.72)';
    for (let i = 0; i < 11; i++) {
      const lx = i < 3 ? 332 : 288;
      const lw = i < 3 ? 148 : 192 - (i % 3) * 14;
      g.fillRect(lx, 34 + i * 17, lw, 4);
    }

    return registerCanvasTex(c);
  }

  // 5. 门楣徽章与挂牌纹理 (学院图书馆徽章 / 食堂暖铜牌)
  function createPlaqueTexture(mode = 'library') {
    const w = 512;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (mode === 'cafeteria') {
      const bg = g.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#5c3416');
      bg.addColorStop(0.5, '#8a5223');
      bg.addColorStop(1, '#47250e');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#f4cf7a';
      g.lineWidth = 10;
      g.strokeRect(12, 12, w - 24, h - 24);
      g.fillStyle = '#fff5d6';
      g.font = 'bold 42px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('REFECTORY', w * 0.5, 112);
      g.fillStyle = '#fcd34d';
      g.font = 'bold 34px sans-serif';
      g.fillText('✦ 学院食堂 ✦', w * 0.5, 178);
    } else {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#172554');
      bg.addColorStop(1, '#0f172a');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#e8c468';
      g.lineWidth = 12;
      g.strokeRect(10, 10, w - 20, h - 20);
      g.strokeStyle = '#93c5fd';
      g.lineWidth = 3;
      g.strokeRect(26, 26, w - 52, h - 52);
      g.fillStyle = '#fef3c7';
      g.font = 'bold 38px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('BIBLIOTHECA ASRA', w * 0.5, 106);
      g.fillStyle = '#93c5fd';
      g.font = 'bold 30px sans-serif';
      g.fillText('✦ 圣阿斯拉星穹图书馆 ✦', w * 0.5, 172);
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

  const celestialTex = createCelestialDomeTexture();
  const sigilTex = createCatalogSigilTexture();
  const stickyNoteTex = createStickyNoteTexture();
  const grimoireTex = createGrimoirePageTexture();
  const libraryPlaqueTex = createPlaqueTexture('library');
  const cafeteriaPlaqueTex = createPlaqueTexture('cafeteria');
  const memorialGlassTex = createMemorialGlassTexture();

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
    roughness: 0.42,
    metalness: 0.06,
    clearcoat: 0.52,
    clearcoatRoughness: 0.26,
  }));

  const oakMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmWoodTex,
    normalMap: oakPbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: oakPbr.roughnessMap,
    color: 0x7b5236,
    roughness: 0.58,
    metalness: 0.07,
  }));

  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneRepeatTex(worldTex?.woodPlanks?.('dark')?.map, 3, 2),
    normalMap: carvedWoodPbr.normalMap,
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: carvedWoodPbr.roughnessMap,
    color: 0x432919,
    roughness: 0.56,
    metalness: 0.08,
  }));

  const carvedBalusterMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: carvedWoodPbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: carvedWoodPbr.roughnessMap,
    color: 0x6b4328,
    roughness: 0.48,
    metalness: 0.08,
  }));

  const timberRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: carvedWoodPbr.normalMap,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughnessMap: carvedWoodPbr.roughnessMap,
    color: 0x352014,
    roughness: 0.62,
    metalness: 0.08,
  }));

  const wallStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stoneWallTex,
    normalMap: wallPbr.normalMap,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: wallPbr.roughnessMap,
    color: 0xc9beae,
    roughness: 0.78,
    metalness: 0.05,
  }));

  const pillarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkStoneTex,
    normalMap: pillarPbr.normalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: pillarPbr.roughnessMap,
    color: 0xd9cfc0,
    roughness: 0.64,
    metalness: 0.08,
  }));

  const plinthMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: marblePbr.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: marblePbr.roughnessMap,
    color: 0xe3dcd0,
    roughness: 0.36,
    metalness: 0.08,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.006,
    roughnessMap: ironPbr.roughnessMap,
    color: 0xdcb45c,
    roughness: 0.25,
    metalness: 0.9,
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

  // 指向中央索引台与食堂拱门的红金支毯
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({ map: runnerCarpetTex, roughness: 0.86 }));
  [
    [0.0, -2.5, 2.5, 5.2],
    [-6.8, -3.1, 2.2, 4.4],
    [16.8, -2.4, 2.3, 4.2],
  ].forEach(([rx, rz, rw, rd]) => {
    const rMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(rw, rd)), runnerMat);
    rMesh.rotation.x = -Math.PI * 0.5;
    rMesh.position.set(rx, 0.017, rz);
    rMesh.receiveShadow = true;
    group.add(rMesh);
  });

  // 地板边缘黄铜镶嵌导引线
  [-1.65, 1.9].forEach((lz) => {
    const strip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.6, 0.018, 0.06)), brassMat);
    strip.position.set(0, 0.01, lz);
    group.add(strip);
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
    pierG.position.set(px, 0, -13.2);

    const plinth = new THREE.Mesh(pierBaseGeo, plinthMarbleMat);
    plinth.rotation.y = Math.PI / 8;
    const core = new THREE.Mesh(pierCoreGeo, pillarStoneMat);
    core.position.y = 8.4;
    const cap = new THREE.Mesh(pierCapGeo, pillarStoneMat);
    cap.position.y = 15.22;
    cap.rotation.y = Math.PI / 8;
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

      // 雕花卷草牛腿支撑（ExtrudeGeometry + 侧面黄铜玫瑰花钉）
      for (let cx = -21; cx <= 21; cx += 3.5) {
        const corbel = new THREE.Mesh(carvedCorbelGeo, darkOakMat);
        corbel.rotation.y = -Math.PI * 0.5;
        corbel.position.set(cx, -0.14, -12.68);
        const ros = new THREE.Mesh(corbelRosetteGeo, brassMat);
        ros.position.set(cx, -0.44, -11.42);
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
      const newelXs = [-22.4, -14.8, -7.8, 0.0, 7.8, 14.4, 19.3, 22.4];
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

    // 布置后墙密集书架（留出第 1 层的食堂通道口与螺旋梯位置，第 3 层留出中央玫瑰窗与高窗空位）
    const shelfPositions = [
      -20.4, -17.6, -13.1, -10.3, -6.1, -3.3, 0.0, 3.3, 6.1, 10.3, 13.1, 17.6, 20.4,
    ];
    shelfPositions.forEach((bx) => {
      if (tierIndex === 0 && (Math.abs(bx - (-6.1)) < 1.2 || Math.abs(bx - 17.6) < 1.8)) return;
      if (tierIndex === 2 && (Math.abs(bx) < 3.6 || Math.abs(bx - (-10.3)) < 1.3 || Math.abs(bx - 10.3) < 1.3 || Math.abs(bx - (-17.6)) < 1.3 || Math.abs(bx - 17.6) < 1.3)) return;
      const sh = H.createBookshelf(tracker, {
        width: 2.65,
        height: tierIndex === 2 ? 4.25 : 4.65,
        depth: 0.72,
      });
      sh.position.set(bx, tierIndex === 0 ? 0 : 0.14, -13.55);
      tierG.add(sh);
    });

    // 左右侧墙通天书架（避开第 1 层的 4 扇左右出口门廊）
    const sideZs = tierIndex === 0 ? [-9.8, -6.8, -4.1] : [-9.4, -6.5, -3.6, -0.7, 2.2];
    sideZs.forEach((sz) => {
      const leftSh = H.createBookshelf(tracker, { width: 2.65, height: 4.5, depth: 0.68 });
      leftSh.position.set(-22.9, tierIndex === 0 ? 0 : 0.14, sz);
      leftSh.rotation.y = Math.PI * 0.5;
      tierG.add(leftSh);

      const rightSh = H.createBookshelf(tracker, { width: 2.65, height: 4.5, depth: 0.68 });
      rightSh.position.set(22.9, tierIndex === 0 ? 0 : 0.14, sz);
      rightSh.rotation.y = -Math.PI * 0.5;
      tierG.add(rightSh);
    });

    group.add(tierG);
  }

  buildGalleryTier(0, 0);
  buildGalleryTier(4.95, 1);
  buildGalleryTier(9.75, 2);

  // 中后景对称陈列双面书架（营造步入深邃书海的立体巷道层次）
  [
    [-16.2, -7.8, 0],
    [-16.2, -5.0, 0],
    [11.4, -8.2, 0],
    [-1.6, -9.8, 0],
    [2.6, -9.8, 0],
  ].forEach(([sx, sz, ry]) => {
    const sh = H.createBookshelf(tracker, { width: 2.7, height: 4.35, depth: 0.78 });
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

  // 共享移动书梯部件几何体
  const ladderStileGeo = tracker.geo(new THREE.BoxGeometry(0.056, 4.52, 0.115));
  const ladderRungGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.042, 0.125));
  const ladderNosingGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.018, 0.026));
  const ladderRodGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.52, 6));
  ladderRodGeo.rotateZ(Math.PI * 0.5);
  const ladderHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 4.18, 0.02),
    new THREE.Vector3(0, 4.46, 0.02),
    new THREE.Vector3(0, 4.56, -0.06),
    new THREE.Vector3(0, 4.44, -0.16),
  ]);
  const ladderHookGeo = tracker.geo(new THREE.TubeGeometry(ladderHookCurve, 14, 0.022, 8, false));
  const rollerWheelGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.036, 12));
  rollerWheelGeo.rotateZ(Math.PI * 0.5);
  const casterWheelGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.034, 10));
  casterWheelGeo.rotateZ(Math.PI * 0.5);

  function buildRollingLadder(x, y, z) {
    const lg = new THREE.Group();
    const rL = new THREE.Mesh(ladderStileGeo, carvedBalusterMat);
    rL.position.set(-0.26, 2.26, 0);
    const rR = new THREE.Mesh(ladderStileGeo, carvedBalusterMat);
    rR.position.set(0.26, 2.26, 0);
    lg.add(rL, rR);

    // 11 级宽阔雕花防滑橡木踏板 + 黄铜包边 + 踏板下穿心铜拉杆
    for (let i = 0; i < 11; i++) {
      const ry = 0.36 + i * 0.36;
      const rung = new THREE.Mesh(ladderRungGeo, oakMat);
      rung.position.set(0, ry, 0);
      rung.rotation.x = 0.17; // 补偿梯身倾角使踏面绝对水平
      const nosing = new THREE.Mesh(ladderNosingGeo, brassMat);
      nosing.position.set(0, ry + 0.015, 0.058);
      nosing.rotation.x = 0.17;
      lg.add(rung, nosing);
      if (i % 2 === 0) {
        const rod = new THREE.Mesh(ladderRodGeo, brassMat);
        rod.position.set(0, ry - 0.042, 0);
        lg.add(rod);
      }
    }

    // 顶部双联黄铜弯臂挂架 + 沟槽铜滑轮小车 + 底部万向黄铜脚轮
    [-0.26, 0.26].forEach((hx) => {
      const hookArm = new THREE.Mesh(ladderHookGeo, brassMat);
      hookArm.position.x = hx;
      const trolleyWheel = new THREE.Mesh(rollerWheelGeo, brassMat);
      trolleyWheel.position.set(hx, 4.46, -0.08);
      const trolleyAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 6)), castIronMat);
      trolleyAxle.rotation.z = Math.PI * 0.5;
      trolleyAxle.position.set(hx, 4.46, -0.08);
      // 梯脚黄铜包箍与万向滑轮
      const footShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.16, 0.135)), brassMat);
      footShoe.position.set(hx, 0.08, 0);
      const caster = new THREE.Mesh(casterWheelGeo, castIronMat);
      caster.position.set(hx, 0.02, 0.04);
      lg.add(hookArm, trolleyWheel, trolleyAxle, footShoe, caster);
    });

    lg.position.set(x, y, z);
    lg.rotation.x = -0.17;
    group.add(lg);
  }
  buildRollingLadder(-11.4, 0, -12.85);
  buildRollingLadder(4.6, 0, -12.85);
  buildRollingLadder(-4.8, 5.1, -12.85);
  buildRollingLadder(10.6, 5.1, -12.85);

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
      color: 0xfff7dc,
      emissive: new THREE.Color(0xffbe60),
      emissiveIntensity: 1.8,
      roughness: 0.18,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)), bulbMat);
    bulb.position.y = -0.72;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf78,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.72;
    halo.scale.set(1.75, 1.75, 1);
    lg.add(stem, shade, bulb, halo);
    group.add(lg);
    galleryLampMats.push(bulbMat);
    galleryLampHalos.push(haloMat);
  });

  // =========================================================================
  // 高层玫瑰花窗、哥特星辰彩窗、5 道宽阔金色丁达尔光柱 & 4 盏巨型吊灯
  // =========================================================================
  const roseWin = H.createRoseWindow(tracker, { radius: 2.95, theme: 'gold' });
  roseWin.group.position.set(0, 12.1, -13.95);
  group.add(roseWin.group);
  updaters.push((dt, elapsed, env) => roseWin.update(elapsed, env));

  const highWinSpecs = [
    { x: -10.3, theme: 'starry', angleZ: 0.18 },
    { x: 10.3, theme: 'cobalt', angleZ: -0.18 },
    { x: -17.6, theme: 'cobalt', angleZ: 0.22 },
    { x: 17.6, theme: 'starry', angleZ: -0.22 },
  ];
  highWinSpecs.forEach((ws) => {
    const gw = H.createGothicWindow(tracker, {
      width: 2.4,
      height: 4.5,
      theme: ws.theme,
      shaft: false,
      frameColor: 0xd6cbb8,
    });
    gw.group.position.set(ws.x, 12.1, -13.92);
    group.add(gw.group);
    updaters.push((dt, elapsed, env) => gw.update(elapsed, env));
  });

  // 5 道从星穹天窗与高层玫瑰窗倾斜泻下的宽阔金色体积光柱
  const shaftSpecs = [
    { x: -13.6, y: 8.2, z: -4.2, topR: 0.95, botR: 3.1, height: 17.5, rx: 0.34, rz: 0.18 },
    { x: -6.4, y: 8.4, z: -3.5, topR: 1.05, botR: 3.3, height: 17.8, rx: 0.30, rz: 0.12 },
    { x: 0.0, y: 8.5, z: -2.8, topR: 1.45, botR: 4.1, height: 18.0, rx: 0.28, rz: -0.04 },
    { x: 6.8, y: 8.4, z: -3.6, topR: 1.05, botR: 3.2, height: 17.6, rx: 0.32, rz: -0.14 },
    { x: 13.8, y: 8.2, z: -4.4, topR: 0.95, botR: 2.95, height: 17.4, rx: 0.34, rz: -0.20 },
  ];
  const heroShafts = shaftSpecs.map((sp) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: sp.topR,
      botR: sp.botR,
      height: sp.height,
      color: 0xffdf9e,
      opacity: 0.16,
    });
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

  // 大厅分层暖主光（补足宏阔室内层次）
  const hallWarmL = new THREE.PointLight(0xffcb78, 3.2, 26, 1.5);
  hallWarmL.position.set(-11.5, 6.4, -1.8);
  const hallWarmC = new THREE.PointLight(0xffe1a8, 3.6, 28, 1.45);
  hallWarmC.position.set(0, 8.2, -2.5);
  const hallWarmR = new THREE.PointLight(0xffcb78, 3.2, 26, 1.5);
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
        color: 0xfff8dc,
        emissive: new THREE.Color(0xffc364),
        emissiveIntensity: 2.0,
        roughness: 0.16,
      }));
      const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 10)), orbMat);
      orb.position.set(0.9, 1.52, 0);
      const haloSp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffcf78,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      haloSp.position.set(0.9, 1.52, 0);
      haloSp.scale.set(1.85, 1.85, 1);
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
      // 双开门中缝、黄铜圆环门把与顶悬圣阿斯拉图书馆纹章
      const seam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, height - 0.1, 0.17)), castIronMat);
      seam.position.set(0, height * 0.5, 0.04);
      [-0.22, 0.22].forEach((hx) => {
        const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.022, 8, 16)), brassMat);
        ring.position.set(hx, 1.38, 0.14);
        dg.add(ring);
      });
      const plaque = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(1.72, 0.78)),
        tracker.mat(new THREE.MeshStandardMaterial({ map: libraryPlaqueTex, roughness: 0.35, metalness: 0.28 }))
      );
      plaque.position.set(0, height + 0.92, 0.22);
      dg.add(seam, plaque);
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
      const lanternOrb = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.14, 10, 10)),
        tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe49e }))
      );
      lanternOrb.position.set(0, height + 0.45, 0.42);
      dg.add(warmPane, lanternOrb);
    } else if (style === 'water') {
      // 水系教学连廊门：冰蓝水纹彩玻璃窗棂
      const waterPane = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(width * 0.68, height * 0.52)),
        tracker.mat(new THREE.MeshStandardMaterial({
          map: worldTex.stainedGlass('frost'),
          emissiveMap: worldTex.stainedGlass('frost'),
          emissive: new THREE.Color(0x7dd3fc),
          emissiveIntensity: 1.35,
          roughness: 0.18,
        }))
      );
      waterPane.position.set(0, height * 0.6, 0.11);
      dg.add(waterPane);
    }

    group.add(dg);
  }

  buildLeftDoorPortal(1.6, { width: 1.85, height: 3.65, frameCol: 0xd6cbb8, leafCol: 0x4c2d19, style: 'cloister' });
  buildLeftDoorPortal(-0.4, { width: 1.35, height: 3.05, frameCol: 0x5c3c24, leafCol: 0x6b4328, style: 'dorm' });
  buildLeftDoorPortal(-2.1, { width: 1.32, height: 3.05, frameCol: 0xc2d5e8, leafCol: 0x2d4a66, style: 'water' });

  // B. 后侧食堂拱门 (x: -6.8, z: -4.8，延伸拱廊与暖铜挂牌)
  const cafeArch = new THREE.Group();
  cafeArch.position.set(-6.8, 0, -5.2);
  const cPillarGeo = tracker.geo(new THREE.BoxGeometry(0.55, 3.6, 0.9));
  const cPL = new THREE.Mesh(cPillarGeo, pillarStoneMat);
  cPL.position.set(-1.35, 1.8, 0);
  const cPR = cPL.clone();
  cPR.position.x = 1.35;
  const cTopArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.28, 10, 24, Math.PI)), pillarStoneMat);
  cTopArch.position.set(0, 3.5, 0);
  // 门洞内食堂暖光背板
  const cafeGlow = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.3, 3.85)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffc67c,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  cafeGlow.position.set(0, 2.0, -0.35);
  // 门楣悬挂优雅暖铜挂牌
  const cafePlaque = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.15, 0.92, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: cafeteriaPlaqueTex,
      roughness: 0.34,
      metalness: 0.45,
    }))
  );
  cafePlaque.position.set(0, 4.18, 0.35);
  [-0.78, 0.78].forEach((cx) => {
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6)), brassMat);
    chain.position.set(cx, 4.78, 0.35);
    cafeArch.add(chain);
  });
  cafeArch.add(cPL, cPR, cTopArch, cafeGlow, cafePlaque);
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
  const opalInnerMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc, side: THREE.BackSide }));

  function createBankerLamp(withPointLight = false) {
    const lg = new THREE.Group();
    const base = new THREE.Mesh(lampBaseGeo, brassMat);
    const stem = new THREE.Mesh(lampNeckGeo, brassMat);
    const yokeBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.39, 8)), brassMat);
    yokeBar.rotation.z = Math.PI * 0.5;
    yokeBar.position.set(0, 0.47, 0.06);

    // 经典双层翡翠绿玻璃罩（外层通透翡翠琉璃 + 内层乳白柔光反射罩 + 两侧黄铜封盖与旋钮）
    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x0d885c,
      emissive: new THREE.Color(0x14b878),
      emissiveIntensity: 1.15,
      roughness: 0.10,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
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

    const bulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff0b3 }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 8, 8)), bulbMat);
    bulb.position.set(0, 0.41, 0.06);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: 0xffd782,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.36, 0.06);
    halo.scale.set(1.5, 1.35, 1);

    lg.add(base, stem, yokeBar, shade, innerLiner, pullChain, pullAcorn, bulb, halo);
    bankerLampShades.push(shadeMat);
    bankerLampBulbs.push(bulbMat);
    bankerLampHalos.push(haloMat);

    if (withPointLight) {
      const pl = new THREE.PointLight(0xffcb74, 2.2, 8.5, 1.7);
      pl.position.set(0, 0.32, 0.08);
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
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.055, 0.46)), carvedBalusterMat);
    seat.position.y = 0.45;
    const padMat = cushionColor
      ? tracker.mat(new THREE.MeshStandardMaterial({ color: cushionColor, roughness: 0.82 }))
      : chairUpholsteryMat;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.41, 0.045, 0.39)), padMat);
    cushion.position.y = 0.49;

    // 哥特尖拱镂空椅背 + 双侧车花背柱 + 黄铜球顶饰
    const splat = new THREE.Mesh(chairSplatGeo, darkOakMat);
    splat.position.set(0, 0.47, -0.205);
    [-0.20, 0.20].forEach((ux) => {
      const upright = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.68, 8)), darkOakMat);
      upright.position.set(ux, 0.80, -0.205);
      const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), brassMat);
      finial.scale.set(0.85, 1.3, 0.85);
      finial.position.set(ux, 1.165, -0.205);
      ch.add(upright, finial);
    });

    // 车花四腿 + 底部 H 形稳定拉撑
    [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([clx, clz]) => {
      const cl = new THREE.Mesh(chairLegGeo, darkOakMat);
      cl.position.set(clx, 0, clz);
      ch.add(cl);
    });
    const stretcherL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6)), darkOakMat);
    stretcherL.rotation.x = Math.PI * 0.5;
    stretcherL.position.set(-0.19, 0.14, 0);
    const stretcherR = stretcherL.clone();
    stretcherR.position.x = 0.19;
    const stretcherC = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.38, 6)), darkOakMat);
    stretcherC.rotation.z = Math.PI * 0.5;
    stretcherC.position.set(0, 0.14, 0);

    ch.add(seat, cushion, splat, stretcherL, stretcherR, stretcherC);
    return ch;
  }

  function buildReadingTable(x, z, { length = 4.2, depth = 1.2, lamps = 2, withLight = false, frontLow = false } = {}) {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    const h = frontLow ? 0.74 : 0.82;

    // 多阶倒角橡木桌面 + 围裙框 + 细黄铜嵌边
    const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length, 0.075, depth)), darkOakMat);
    top.position.y = h;
    top.castShadow = true;
    top.receiveShadow = true;
    const topBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length + 0.08, 0.036, depth + 0.08)), oakMat);
    topBevel.position.y = h + 0.04;
    const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.24, 0.11, depth - 0.20)), darkOakMat);
    apron.position.y = h - 0.075;
    const brassEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length + 0.09, 0.016, depth + 0.09)), brassMat);
    brassEdge.position.y = h + 0.042;
    tg.add(top, topBevel, apron, brassEdge);

    // 桌面深翡翠绿皮革书写垫
    const blotter = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(length - 0.36, 0.016, depth - 0.28)),
      emeraldLeatherMat
    );
    blotter.position.y = h + 0.062;
    tg.add(blotter);

    // 四角车花木桌腿（LatheGeometry）与底部 H 型横撑 + 中心铜花柱饰
    const legScaleY = h / 0.78;
    [
      [-length * 0.43, -depth * 0.37],
      [length * 0.43, -depth * 0.37],
      [-length * 0.43, depth * 0.37],
      [length * 0.43, depth * 0.37],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(tableLegGeo, darkOakMat);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      const footBrass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.076, 0.055, 10)), brassMat);
      footBrass.position.set(lx, 0.028, lz);
      tg.add(leg, footBrass);
    });
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.86, 0.068, 0.085)), darkOakMat);
    stretcher.position.y = 0.20;
    [-length * 0.43, length * 0.43].forEach((sx) => {
      const crossBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.068, depth * 0.76)), darkOakMat);
      crossBar.position.set(sx, 0.20, 0);
      tg.add(crossBar);
    });
    const centerFinial = new THREE.Mesh(newelFinialGeo, brassMat);
    centerFinial.scale.setScalar(0.75);
    centerFinial.position.set(0, 0.23, 0);
    tg.add(stretcher, centerFinial);

    // 翡翠绿罩黄铜银行家台灯
    for (let i = 0; i < lamps; i++) {
      const lx = lamps === 1 ? 0 : (i === 0 ? -length * 0.28 : length * 0.28);
      const lamp = createBankerLamp(withLight && i === 0);
      lamp.position.set(lx, h + 0.064, 0);
      tg.add(lamp);
    }

    // 桌面精装典籍叠摞（带金脊压条与黄铜书立）+ 黄铜墨水瓶羽毛笔
    [-length * 0.14, length * 0.37].forEach((bx, bi) => {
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
        bkG.position.set(bx, h + 0.095 + k * 0.055, (bi === 0 ? 0.14 : -0.15));
        bkG.rotation.y = (k - 1) * 0.13;
        tg.add(bkG);
      }
    });

    // 3D 弧页摊开古籍（主摊开典籍 + 若长桌够宽再加 1 册斜放典籍与墨水羽笔）
    const openTome = createOpenArchedTome(0);
    openTome.position.set(length * 0.08, h + 0.068, 0.09);
    openTome.rotation.y = -0.08;
    tg.add(openTome);

    if (length > 3.5) {
      const openTome2 = createOpenArchedTome(1);
      openTome2.scale.setScalar(0.86);
      openTome2.position.set(-length * 0.34, h + 0.068, 0.18);
      openTome2.rotation.y = 0.24;
      tg.add(openTome2);
    }

    // 黄铜墨水瓶与羽毛笔
    const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 0.055, 10)), brassMat);
    inkwell.position.set(length * 0.20, h + 0.095, 0.18);
    const deskQuill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, 0.26, 6)), parchmentMat);
    deskQuill.position.set(length * 0.21, h + 0.19, 0.18);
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

  // 2 座古典黄铜天球仪落地摆件（点缀中后景通道两侧，缓慢自转）
  const armillarySpheres = [];
  [[-3.6, -4.2], [4.6, -3.9]].forEach(([gx, gz], gi) => {
    const ag = new THREE.Group();
    ag.position.set(gx, 0, gz);
    const stand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.34, 1.05, 10)), darkOakMat);
    stand.position.y = 0.525;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.28, 0.08, 12)), brassMat);
    cap.position.y = 1.08;
    const sphereCore = new THREE.Group();
    sphereCore.position.y = 1.56;
    const r1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.018, 8, 28)), brassMat);
    const r2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.016, 8, 28)), brassMat);
    r2.rotation.y = Math.PI * 0.5;
    const r3 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.014, 8, 24)), brassMat);
    r3.rotation.x = Math.PI * 0.5;
    const globe = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.11, 12, 12)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35, metalness: 0.4 }))
    );
    sphereCore.add(r1, r2, r3, globe);
    ag.add(stand, cap, sphereCore);
    group.add(ag);
    armillarySpheres.push({ core: sphereCore, dir: gi === 0 ? 1 : -1 });
  });
  updaters.push((dt, elapsed) => {
    for (const a of armillarySpheres) {
      a.core.rotation.y = elapsed * 0.32 * a.dir;
      a.core.rotation.z = Math.sin(elapsed * 0.45) * 0.22;
    }
  });

  // =========================================================================
  // 创意亮点② 场景实体：希尔维亚与诺艾儿的「靠墙双人据点桌」(x: -11.5, z: -2.6)
  // =========================================================================
  const duoGroup = new THREE.Group();
  duoGroup.position.set(-11.5, 0, -2.6);

  // 背后专属暖光转角书架与温馨落地书房铜灯
  const cornerShelf = H.createBookshelf(tracker, { width: 2.55, height: 3.9, depth: 0.62 });
  cornerShelf.position.set(0, 0, -1.28);
  const cornerLamp = H.createWroughtIronLamp(tracker, {
    height: 2.45,
    doubleHead: false,
    color: 0xffd07a,
    withLight: false,
  });
  cornerLamp.group.position.set(-1.42, 0, -0.62);
  cornerLamp.setForcedOn(true);
  updaters.push((dt, elapsed, env) => cornerLamp.update(elapsed, env));
  duoGroup.add(cornerShelf, cornerLamp.group);

  // 圆润胡桃木双人书桌（配车花木腿）
  const duoTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.08, 1.12)), oakMat);
  duoTop.position.y = 0.78;
  duoTop.castShadow = true;
  duoTop.receiveShadow = true;
  duoGroup.add(duoTop);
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
    leg.scale.set(0.72, 1.0, 0.72);
    duoGroup.add(leg);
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

  // 两只白瓷金边红茶杯 + 琥珀红茶液面 + 柔和金光晕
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
    const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.09, 0.02, 14)), porcelainMat);
    saucer.position.set(cx, 0.835, cz);
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.058, 0.11, 14)), porcelainMat);
    cup.position.set(cx, 0.895, cz);
    const tea = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.072, 12)), teaLiquidMat);
    tea.rotation.x = -Math.PI * 0.5;
    tea.position.set(cx, 0.945, cz);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd580,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(cx, 0.96, cz);
    halo.scale.set(0.85, 0.85, 1);
    duoGroup.add(saucer, cup, tea, halo);
    teaGlowHalos.push(haloMat);
  });

  // 一小碟黄油曲奇（4 块）
  const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.12, 0.02, 14)), porcelainMat);
  plate.position.set(0, 0.835, 0.18);
  duoGroup.add(plate);
  const cookieMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd9a15b, roughness: 0.82 }));
  [[-0.05, 0.15], [0.05, 0.15], [0, 0.23], [0.02, 0.18]].forEach(([kx, kz], ki) => {
    const ck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.044, 0.022, 10)), cookieMat);
    ck.position.set(kx, 0.855 + (ki === 3 ? 0.02 : 0), kz);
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
  const duoWarmLight = new THREE.PointLight(0xffcb74, 1.4, 7.5, 1.6);
  duoWarmLight.position.set(0, 1.8, 0.2);
  duoGroup.add(inspirationGroup, duoWarmLight);
  group.add(duoGroup);

  // =========================================================================
  // 创意亮点① 场景实体：中央黄铜魔导目录仪 & 「浮空魔导检索书环」
  // =========================================================================
  const catalogGroup = new THREE.Group();
  catalogGroup.position.set(0, 0, -2.85);

  // 八角红木镶铜索引台
  const pedBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 1.15, 0.26, 8)), darkOakMat);
  pedBase.position.y = 0.13;
  const pedBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.58, 0.72, 1.02, 8)), darkOakMat);
  pedBody.position.y = 0.74;
  const pedTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.045, 8, 24)), brassMat);
  pedTrim.rotation.x = Math.PI * 0.5;
  pedTrim.position.y = 1.24;
  const lecternDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.12, 0.78)), oakMat);
  lecternDesk.position.set(0, 1.32, 0.08);
  lecternDesk.rotation.x = 0.24;

  // 黄铜旋转星盘仪与魔导核心水晶球
  const astrolabeRing1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.024, 8, 32)), brassMat);
  astrolabeRing1.position.set(0, 1.98, 0);
  const astrolabeRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.02, 8, 28)), brassMat);
  astrolabeRing2.position.set(0, 1.98, 0);
  const coreOrbMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 1.1,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const coreOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 1)), coreOrbMat);
  coreOrb.position.set(0, 1.98, 0);

  // 地面魔导检索法阵投影
  const floorSigilMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sigilTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const floorSigil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 5.6)), floorSigilMat);
  floorSigil.rotation.x = -Math.PI * 0.5;
  floorSigil.position.y = 0.032;

  catalogGroup.add(pedBase, pedBody, pedTrim, lecternDesk, astrolabeRing1, astrolabeRing2, coreOrb, floorSigil);

  // 构建 3D 展翼发光魔导古籍工厂（用于书环 6 本 + 常驻 4 本）
  function createWingedGrimoire({ coverColor = 0x1e3a8a, glowColor = 0x7dd3fc, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: coverColor,
      roughness: 0.45,
      metalness: 0.25,
    }));
    const spineMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }));
    const pageMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: grimoireTex,
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: 0.28,
      roughness: 0.65,
      side: THREE.DoubleSide,
    }));

    const spine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.07, 0.56)), spineMat);
    bg.add(spine);

    const leftWing = new THREE.Group();
    const lCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.032, 0.56)), coverMat);
    lCover.position.set(-0.22, 0, 0);
    const lPage = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.39, 0.042, 0.52)), pageMat);
    lPage.position.set(-0.21, 0.036, 0);
    leftWing.add(lCover, lPage);

    const rightWing = new THREE.Group();
    const rCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.032, 0.56)), coverMat);
    rCover.position.set(0.22, 0, 0);
    const rPage = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.39, 0.042, 0.52)), pageMat);
    rPage.position.set(0.21, 0.036, 0);
    rightWing.add(rCover, rPage);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: glowColor,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.25, 1.25, 1);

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

  const catalogPointLight = new THREE.PointLight(0x93c5fd, 1.2, 14, 1.5);
  catalogPointLight.position.set(0, 4.2, 0.3);
  catalogGroup.add(bookRingContainer, catalogPointLight);
  group.add(catalogGroup);

  // =========================================================================
  // 大厅半空常驻 4 本缓缓漂移的魔导索引古籍（敲借阅钟会一起轻轻颔首！）
  // =========================================================================
  const ambientBooks = [
    { x: -7.6, y: 4.1, z: -2.2, cover: 0x1e3a8a, glow: 0x7dd3fc, phase: 0.4 },
    { x: 4.5, y: 4.5, z: -3.4, cover: 0x581c87, glow: 0xc4b5fd, phase: 1.9 },
    { x: 11.6, y: 3.7, z: -2.1, cover: 0x7c2d12, glow: 0xfde08a, phase: 3.1 },
    { x: 14.4, y: 4.3, z: -2.8, cover: 0x0f766e, glow: 0x6ee7b7, phase: 4.8 },
  ].map((cfg) => {
    const b = createWingedGrimoire({ coverColor: cfg.cover, glowColor: cfg.glow, scale: 0.95 });
    b.group.position.set(cfg.x, cfg.y, cfg.z);
    group.add(b.group);
    return { ...b, ...cfg };
  });

  // =========================================================================
  // 微交互④ 场景实体：禁书区黄铜玻璃展柜《远古风神与古龙考》(x: 7.8, z: -2.8)
  // =========================================================================
  const caseGroup = new THREE.Group();
  caseGroup.position.set(7.8, 0, -2.8);

  const marblePed = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.62, 1.08, 1.12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d2438, roughness: 0.36, metalness: 0.18 }))
  );
  marblePed.position.y = 0.54;
  const pedBrassCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.7, 0.08, 1.2)), brassMat);
  pedBrassCap.position.y = 1.1;
  caseGroup.add(marblePed, pedBrassCap);

  // 展柜四角黄铜立柱、锁链纹横梁与清漆玻璃罩
  const glassFrameMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8b4fe,
    emissive: new THREE.Color(0x6b21a8),
    emissiveIntensity: 0.24,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.28,
  }));
  const glassBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 1.24, 0.98)), glassFrameMat);
  glassBox.position.y = 1.76;
  caseGroup.add(glassBox);

  [[-0.75, -0.5], [0.75, -0.5], [-0.75, 0.5], [0.75, 0.5]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 1.32, 8)), brassMat);
    post.position.set(px, 1.78, pz);
    caseGroup.add(post);
  });
  const caseRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.1, 1.16)), brassMat);
  caseRoof.position.y = 2.42;
  // 锁链装饰环
  const chainLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.022, 6, 28)), brassMat);
  chainLoop.rotation.x = Math.PI * 0.5;
  chainLoop.position.y = 1.32;
  caseGroup.add(caseRoof, chainLoop);

  // 深紫天鹅绒枕 + 《远古风神与古龙考》厚重鎏金古卷
  const cushion = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.86, 0.14, 0.6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4c1d57, roughness: 0.92 }))
  );
  cushion.position.y = 1.21;
  cushion.rotation.x = 0.18;
  caseGroup.add(cushion);

  const forbiddenBook = createWingedGrimoire({ coverColor: 0x3b1846, glowColor: 0xc084fc, scale: 1.08 });
  forbiddenBook.group.position.set(0, 1.38, 0);
  forbiddenBook.group.rotation.x = 0.24;
  caseGroup.add(forbiddenBook.group);

  // 展柜守护紫金符文结界环
  const sealRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sigilTex,
    color: 0xd8b4fe,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sealRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.35, 2.35)), sealRingMat);
  sealRing.rotation.x = -Math.PI * 0.5;
  sealRing.position.y = 1.16;
  const caseLight = new THREE.PointLight(0xc084fc, 1.1, 6.5, 1.8);
  caseLight.position.set(0, 2.0, 0.3);
  caseGroup.add(sealRing, caseLight);
  group.add(caseGroup);

  // =========================================================================
  // 微交互③ 场景实体：螺旋梯旁的黄铜借阅钟与归还登记台 (x: 13.6, z: -2.65)
  // =========================================================================
  const bellDeskGroup = new THREE.Group();
  bellDeskGroup.position.set(13.6, 0, -2.65);

  const deskStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.56, 1.02, 10)), darkOakMat);
  deskStand.position.y = 0.51;
  const deskCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.56, 0.1, 14)), oakMat);
  deskCap.position.y = 1.04;
  // 摊开归还登记簿与羽毛笔
  const ledger = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.52, 0.04, 0.36)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: grimoireTex, roughness: 0.78 }))
  );
  ledger.position.set(-0.18, 1.11, 0.08);
  ledger.rotation.y = 0.16;
  const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.03, 0.36, 5)), parchmentMat);
  quill.position.set(0.06, 1.24, 0.14);
  quill.rotation.set(0.2, 0, -0.45);
  bellDeskGroup.add(deskStand, deskCap, ledger, quill);

  // 黄铜借阅钟（会摆动摇晃并激起金色声波环！）
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.24, 1.09, -0.06);
  const bellBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 16)), castIronMat);
  const bellDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.13, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    brassMat
  );
  bellDome.position.y = 0.03;
  const bellKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.022, 0.06, 10)), brassMat);
  bellKnob.position.y = 0.17;
  bellPivot.add(bellBase, bellDome, bellKnob);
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
  bellWave.position.set(0.24, 1.22, -0.06);
  bellDeskGroup.add(bellWave);
  group.add(bellDeskGroup);

  // =========================================================================
  // Pass 3 · 120 粒暖金色悬浮光尘（自定义 GLSL ShaderMaterial Points）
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
    dustSize[i] = 16.0 + dustRng() * 24.0;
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
      uColor: { value: new THREE.Color(0xffe19c) },
      uOpacity: { value: 0.82 },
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
        gl_PointSize = clamp(aSize * (16.0 / max(2.0, -mv.z)), 2.0, 26.0);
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
        float core = exp(-r * r * 16.0);
        float halo = smoothstep(0.5, 0.0, r) * 0.45;
        float alpha = (core + halo) * vTwinkle * uOpacity;
        gl_FragColor = vec4(uColor * (1.1 + core * 0.5), alpha);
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
  // 设置图书馆默认出生点：星穹大厅中前舒展位置（X 微偏 +1.15 避免头顶与背后黄铜目录仪白球重叠穿影）
  spawns.default = [1.15, 0.75];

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
      name: '圣阿斯拉星辰历法',
      color: 0xc4b5fd,
      speed: 0.52,
      msg: '检索主题切至《圣阿斯拉星辰历法》！星紫古籍与高空星穹天顶遥相呼应，金粉书页轻盈盘旋。',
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
    { label: '深夜专注强光', mult: 1.65, msg: '「咔嗒」一声：所有翡翠绿玻璃罩银行家台灯进入【深夜专注强光】，暖金光池瞬间铺满长桌！' },
    { label: '静谧烛影微光', mult: 0.48, msg: '绿罩台灯调至【静谧烛影微光】，让高空星穹与丁达尔光束成为此刻图书馆的主角。' },
  ];
  let lampModeIdx = 0;

  // 为 5 个交互点创建精致地面星芒地标（H.createFloorMarker）
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    floorMarkers.push(mk);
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

    // 1. 传送门与微交互地面标记动画
    for (const m of markers) m.update(elapsed);
    for (const fm of floorMarkers) fm.update(elapsed);
    for (const fn of updaters) fn(safeDt, elapsed, env);

    // 2. 吊灯与二层回廊阅读铜灯昼夜响应
    const interiorWarmth = 0.68 + duskF * 0.42 + nightF * 0.65;
    for (let i = 0; i < chandeliers.length; i++) {
      chandeliers[i].setBoost(interiorWarmth);
      chandeliers[i].update(elapsed);
    }
    for (let i = 0; i < galleryLampMats.length; i++) {
      const fl = 0.94 + 0.06 * Math.sin(elapsed * 5.8 + i * 1.3);
      galleryLampMats[i].emissiveIntensity = (1.05 + nightF * 0.95 + duskF * 0.55) * fl;
      galleryLampHalos[i].opacity = Math.min(0.88, (0.36 + nightF * 0.34 + duskF * 0.22) * fl);
    }
    hallWarmL.intensity = 2.4 + duskF * 1.1 + nightF * 1.4;
    hallWarmC.intensity = 2.7 + duskF * 1.0 + nightF * 1.2 + flash * 2.2;
    hallWarmR.intensity = 2.4 + duskF * 1.1 + nightF * 1.4;

    // 3. 星穹天顶穹盖 & 5 道丁达尔金色光柱昼夜/雷电联动
    celestialDomeMat.emissiveIntensity = 0.72 + nightF * 1.05 + duskF * 0.45 + 0.12 * Math.sin(elapsed * 0.8) + flash * 0.8;
    celestialDisc.rotation.z = elapsed * 0.012;
    domeRimInner.rotation.z = -elapsed * 0.035;

    const shaftHex = flash > 0.25
      ? 0xe0f2fe
      : duskF > 0.45
        ? 0xffcf7e
        : nightF > 0.5
          ? 0x93c5fd
          : 0xfff0c8;
    // 终章精修：略降中央多重叠加体积光束不透明度（约降 25%–32%），令背景三层通天书海更通透立体
    const shaftOp = (0.13 + sunF * 0.11 + duskF * 0.15 + nightF * 0.09 + flash * 0.24) * 0.75;
    for (let i = 0; i < heroShafts.length; i++) {
      const centerAtten = i === 2 ? 0.98 : (i === 1 || i === 3 ? 0.88 : 0.92);
      heroShafts[i].setState(shaftHex, shaftOp * centerAtten, elapsed + i * 0.7);
    }

    // 4. 120 粒暖金悬浮光尘着色与飘动
    dustMat.uniforms.uTime.value = elapsed;
    dustMat.uniforms.uWind.value = wind;
    tmpColor.setHex(nightF > 0.55 ? 0xdbeafe : duskF > 0.45 ? 0xffe092 : 0xfff4d0);
    dustMat.uniforms.uColor.value.lerp(tmpColor, 0.08);
    dustMat.uniforms.uOpacity.value = 0.68 + duskF * 0.22 + nightF * 0.14;

    // 5. 绿玻璃罩银行家台灯亮度档位联动
    const lampMult = lampModes[lampModeIdx].mult;
    const lampBase = (0.72 + duskF * 0.35 + nightF * 0.55) * lampMult;
    for (let i = 0; i < bankerLampShades.length; i++) {
      bankerLampShades[i].emissiveIntensity = 0.92 * lampBase;
    }
    for (let i = 0; i < bankerLampHalos.length; i++) {
      bankerLampHalos[i].opacity = Math.min(0.95, 0.42 * lampBase);
    }
    for (let i = 0; i < bankerLampLights.length; i++) {
      bankerLampLights[i].intensity = 1.9 * lampBase;
    }

    // 6. 创意① 更新：黄铜目录仪 & 浮空魔导检索书环 & 36 张金粉书页片
    astrolabeRing1.rotation.y = elapsed * (catalogState.active ? 1.45 : 0.42);
    astrolabeRing1.rotation.x = Math.sin(elapsed * 0.7) * 0.45;
    astrolabeRing2.rotation.z = -elapsed * (catalogState.active ? 1.8 : 0.58);
    coreOrb.rotation.y = elapsed * 1.1;
    coreOrb.position.y = 1.98 + Math.sin(elapsed * 2.2) * 0.06;

    const targetBlend = catalogState.active ? 1.0 : 0.0;
    catalogState.blend += (targetBlend - catalogState.blend) * (1 - Math.exp(-safeDt * 3.2));
    const bVal = catalogState.blend;
    const curTheme = catalogThemes[Math.max(0, catalogState.themeIdx)] || catalogThemes[0];

    floorSigil.rotation.z = elapsed * (0.16 + bVal * 0.45);
    floorSigilMat.opacity = 0.2 + bVal * 0.46;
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
      catalogPointLight.intensity = 1.2 + bVal * 3.4;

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
        rb.spineMat.emissiveIntensity = 1.2 + bVal * 1.3;
        rb.haloMat.color.setHex(curTheme.color);
        rb.haloMat.opacity = bVal * 0.62;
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
    stickyNoteMat.emissiveIntensity = 0.35 + duoState.glowEnergy * 0.85 + 0.12 * Math.sin(elapsed * 3.0);

    const teaPulse = 0.85 + 0.15 * Math.sin(elapsed * 2.6);
    teaLiquidMat.emissiveIntensity = 0.32 + duoState.glowEnergy * 1.45;
    for (const hm of teaGlowHalos) {
      hm.opacity = (0.2 + duoState.glowEnergy * 0.68) * teaPulse;
    }
    duoWarmLight.intensity = 1.4 + duoState.glowEnergy * 2.4;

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
      ab.spineMat.emissiveIntensity = 1.1 + bellState.bookNod * 1.4;
    }

    // 9. 禁书区玻璃展柜《远古风神与古龙考》悬浮翻页与紫金结界微光
    caseState.inspectTimer = Math.max(0, caseState.inspectTimer - safeDt);
    const caseBoost = Math.min(1, caseState.inspectTimer * 0.5);
    sealRing.rotation.z = -elapsed * (0.28 + caseBoost * 1.45);
    sealRingMat.opacity = 0.28 + caseBoost * 0.54 + 0.08 * Math.sin(elapsed * 2.8);
    forbiddenBook.group.position.y = 1.38 + caseBoost * 0.28 + Math.sin(elapsed * 2.4) * (0.03 + caseBoost * 0.05);
    const fFlap = 0.16 + caseBoost * (0.26 + 0.14 * Math.sin(elapsed * 6.5));
    forbiddenBook.leftWing.rotation.z = -fFlap;
    forbiddenBook.rightWing.rotation.z = fFlap;
    forbiddenBook.spineMat.emissiveIntensity = 1.0 + caseBoost * 1.6;
    caseLight.intensity = 1.05 + caseBoost * 2.1;

    // 10. 纪念林玻璃小门幽光呼吸
    mGlassMat.emissiveIntensity = 0.92 + nightF * 0.65 + 0.15 * Math.sin(elapsed * 1.9);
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
 * 圣阿斯拉 · 星穹藏书图书馆（library）远景层精修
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

      // 4 扇三层哥特彩窗玻璃面 PlaneGeometry(2.4, 4.5) at y=12.1, z=-13.92
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 2.4) < 0.12 &&
        Math.abs((p.height || 0) - 4.5) < 0.15 &&
        Math.abs(tmpW.y - 12.1) < 0.25 &&
        Math.abs(tmpW.z - (-13.92)) < 0.3
      ) {
        found.highWinPanes.push(obj);
        return;
      }

      // 二层中央 3 座挡住星穹拱窗透景（且中间一座与 x=0 巨柱相交）的书架主体
      if (
        gType === 'BoxGeometry' &&
        Math.abs((p.width || 0) - 2.65) < 0.08 &&
        Math.abs((p.height || 0) - 4.65) < 0.08 &&
        Math.abs(tmpW.z - (-13.55)) < 0.2 &&
        Math.abs(tmpW.y - 7.415) < 0.3 &&
        Math.abs(tmpW.x) < 3.6 &&
        obj.parent &&
        !seenShelves.has(obj.parent)
      ) {
        seenShelves.add(obj.parent);
        found.tier2CenterShelves.push(obj.parent);
      }
    });
  }

  function safeTex(fn) {
    try { return fn() || null; } catch (_) { return null; }
  }

  // 共享深石窗框内衬、镀金线脚与星穹琉璃材质
  const ashlarBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const ashlarRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd1c7b8,
    bumpMap: ashlarBump,
    bumpScale: 0.028,
    roughnessMap: ashlarRough,
    roughness: 0.66,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));

  const deepStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4866,
    roughness: 0.72,
    metalness: 0.12,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3bd64,
    roughness: 0.24,
    metalness: 0.9,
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

      const pane = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(fw.halfW * 1.98, fw.apexY - fw.y0)),
        starGlassSheenMat
      );
      pane.position.set(fw.x, (fw.y0 + fw.apexY) * 0.5, BACK_WALL_Z - 0.04);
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
        const glass = new THREE.Mesh(
          tracker.geo(new THREE.PlaneGeometry(ga.halfW * 1.98, ga.apexY - ga.y0)),
          starGlassSheenMat
        );
        glass.position.set(ga.x, (ga.y0 + ga.apexY) * 0.5, BACK_WALL_Z - 0.06);

        // 纤细垂肋不遮视景，只强调圣阿斯拉星穹落地花窗建筑感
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
      const paneLow = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(va.halfW * 2.0, va.springY + va.halfW - va.y0)),
        starGlassSheenMat
      );
      paneLow.position.set(va.x, va.y0 + (va.springY + va.halfW - va.y0) * 0.5, BACK_WALL_Z - 0.06);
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
      makeTranslucentTemporarily(mat, 0.34);
      translucentGlassMats.push({ mat, baseOp: 0.34 });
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

  const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.95, 0.085, 10, 48)), brassMat);
  ringMid.rotation.set(Math.PI * 0.5 - 0.24, 0.3, 0.18);

  const ringInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.15, 0.072, 10, 42)), brassMat);
  ringInner.rotation.set(Math.PI * 0.5 + 0.34, -0.25, -0.22);

  // 星轨环上镶嵌 12 颗微光冰蓝星晶宝石
  const starGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 1.5,
    roughness: 0.12,
    metalness: 0.25,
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

  // 中央悬吊冰蓝星晶核与柔和星芒晕光
  const coreStarMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 1.45,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const coreStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.68, 1)), coreStarMat);
  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(4.8, 4.8, 1);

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

  // 窗外左右对称哥特远景书塔拱柱剪影（刻意退让中央玫瑰窗与双联大拱窗核心视野）
  const extPillarXs = [-21.5, -13.8, -6.2, 6.2, 13.8, 21.5];
  const extColGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.5, 16.5, 8));
  const extRingGeo = tracker.geo(new THREE.TorusGeometry(0.54, 0.07, 6, 14));
  extRingGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < extPillarXs.length; i++) {
    const ex = extPillarXs[i];
    const ez = i === 2 || i === 3 ? -17.8 : -16.8;
    const col = new THREE.Mesh(extColGeo, deepStoneMat);
    col.position.set(ex, 8.25, ez);
    const r1 = new THREE.Mesh(extRingGeo, brassMat);
    r1.position.set(ex, 6.4, ez);
    const r2 = new THREE.Mesh(extRingGeo, brassMat);
    r2.position.set(ex, 11.4, ez);
    extVistaGroup.add(col, r1, r2);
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

  // 5a. 从星穹天窗与玫瑰窗倾泻而下的中央主光尘束 + 两侧高窗光尘束
  const beamConfigs = [
    { x: 0.0, y: 9.2, z: -5.4, w: 7.4, h: 11.5, d: 6.2, rx: 0.2, rz: -0.03, count: 84, size: 24, op: 0.64, seed: 401, colors: [0xffe49e, 0xfff7dc, 0x93c5fd, 0xbae6fd] },
    { x: -10.0, y: 8.6, z: -6.8, w: 3.6, h: 10.2, d: 4.4, rx: 0.28, rz: 0.16, count: 52, size: 21, op: 0.58, seed: 433, colors: [0x93c5fd, 0xe0f2fe, 0xffe49e, 0xc7d2fe] },
    { x: 10.0, y: 8.6, z: -6.8, w: 3.6, h: 10.2, d: 4.4, rx: 0.28, rz: -0.16, count: 52, size: 21, op: 0.58, seed: 467, colors: [0xffe49e, 0x93c5fd, 0xbae6fd, 0xfff5d6] },
    { x: -16.8, y: 8.4, z: -7.4, w: 3.2, h: 9.4, d: 4.0, rx: 0.3, rz: 0.2, count: 42, size: 20, op: 0.52, seed: 503, colors: [0xbae6fd, 0xffe8a8, 0x93c5fd] },
    { x: 16.8, y: 8.4, z: -7.4, w: 3.2, h: 9.4, d: 4.0, rx: 0.3, rz: -0.2, count: 42, size: 20, op: 0.52, seed: 541, colors: [0xffe8a8, 0xbae6fd, 0xc4b5fd] },
    // 窗外星穹远景漂浮星芒微尘（严格置于 z = -17.2，丰富透窗纵深）
    { x: 0.0, y: 10.4, z: -17.2, w: 38.0, h: 10.5, d: 3.6, rx: 0, rz: 0, count: 96, size: 25, op: 0.62, seed: 601, colors: [0xbae6fd, 0x93c5fd, 0xffe69e, 0xe0f2fe], exterior: true },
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
    color: 0xdbeafe,
    size: 0.42,
    transparent: true,
    opacity: 0.58,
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
  const colStarDay = new THREE.Color(0xfff1c4);
  const colStarNight = new THREE.Color(0xbae6fd);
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
    coreStarMat.emissiveIntensity = 1.15 + night * 0.95 + dusk * 0.35 + 0.2 * Math.sin(elapsed * 2.2);
    starGemMat.emissiveIntensity = 1.1 + night * 0.9 + 0.25 * Math.sin(elapsed * 2.8);
    coreHaloMat.opacity = Math.min(0.88, 0.42 + night * 0.32 + 0.08 * Math.sin(elapsed * 2.0));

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
 * 圣阿斯拉 · 星穹藏书图书馆（library）近景框景、中景立面解积木化与地坪扎根层
 *
 * 严格零外部模块引入：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R6 垂旗 + 实机纠偏）：
 * 1. R2 电影级前景雕花胡桃木书架拱框（z = 4.55 > walkBounds.maxZ + 0.5）：
 *    - 5 跨高挑斜角哥特胡桃木拱框（H.createExtrudedGothicArch），中央主跨净宽 12.2m、高 10.6m，
 *      顶部镂空不封死，确保 hero / near / props / far 四机位中央通道与星穹视野 100% 通透；
 *    - 4 组双联书架拱柱内嵌 6 层胡桃木隔层与烫金古籍书脊剪影 + 复古暗金八芒星角饰 + 深蓝/酒红金边帷幕。
 * 2. R3 中景书塔立面解积木化：
 *    - 4 扇三层哥特高窗增补斜角尖拱石框与四叶草窗肋，玫瑰窗增补 12 瓣辐射石肋与星芒铜钉；
 *    - 二、三层挑出回廊增设胡桃木齿饰檐口、跨间拱眉木雕、铸铁护栏菱形金饰与 7 根巨柱 PBR marble/ashlar 线脚；
 *    - 沿一、二层通天书墙增设连续黄铜滑轨圆管、墙托支架与 3 架滑动书梯铸铁滚轮盒；
 *    - 垂挂 8 面圣阿斯拉学院四系学派长垂挂旗（H.createDrapedFabricBanner）；
 *    - 可逆替换纪念林花木小门上 8 颗粗糙二十面体绿球为高精垂挂常春藤（H.createLayeredFoliageCluster, ivy）。
 * 3. R4 地坪微镜与全员接触阴影扎根：
 *    - 5 处克制低透明星穹反光抛光微镜片（H.createWetPuddleMirror）+ 中央主毯 11 组精雕金铜压毯杆；
 *    - 为全部书架、螺旋铁梯、阅读长桌与阅览椅、双人据点桌、目录仪、展柜、借阅台、天球仪、巨柱与前景拱柱精铺接触阴影。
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

  const ashlarBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const ashlarRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);
  const walnutBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.walnut);
  const walnutRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.walnut);
  const ironBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const darkWoodMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('dark').map);

  // =========================================================================
  // 共享 PBR 微浮雕材质库（全由 tracker 统一释放）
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
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9cfc0,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.68,
      metalness: 0.06,
    })),
    ashlarWarmTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcdc1ae,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.62,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6e0d5,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.3,
      metalness: 0.08,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9b156,
      roughness: 0.27,
      metalness: 0.88,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xebd084,
      roughness: 0.23,
      metalness: 0.9,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x805e2e,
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
    bookSpineInst: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.64,
      metalness: 0.14,
    })),
  };

  const swayingFabrics = [];
  const swayingFoliage = [];
  const floorMirrors = [];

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
  // 1. R2 电影级前景雕花胡桃木书架拱框（z = 4.55，留空中央通道与四机位视野）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'library_near_foreground_bookcase_arcade';
  group.add(fgGroup);

  // 5 跨高挑斜角胡桃木哥特拱框：中央主跨宽 12.2m（内缘 ±6.10m），拱顶高 10.6m，不遮挡 hero/near/props/far
  const frontArchSpecs = [
    { x: -22.44, width: 5.4 },
    { x: -12.92, width: 11.4 },
    { x: 0.0, width: 12.2 },
    { x: 12.92, width: 11.4 },
    { x: 22.44, width: 5.4 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 10.6,
      frameWidth: 0.56,
      depth: 0.62,
      springRatio: 0.64,
      color: 0x5c3a23,
      accentColor: 0xe3bd64,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景顶部轻巧镂空雕花胡桃木金线眉梁（置于 y = 10.72，不封顶墙，保证 far 仰视星穹穹顶通透）
  const fgTopBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(51.6, 0.34, 0.72)),
    mats.walnutCarved
  );
  fgTopBeam.position.set(0, 10.74, frontArchZ);
  const fgGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(51.7, 0.075, 0.78)),
    mats.champagneGold
  );
  fgGoldLine.position.set(0, 10.56, frontArchZ);
  fgGroup.add(fgTopBeam, fgGoldLine);

  // 4 组双联书架柱体：嵌入式胡桃木书架隔层剪影 + 烫金古籍书脊（InstancedMesh）+ 复古暗金角饰
  const coupledPierXs = [-19.18, -6.66, 6.66, 19.18];
  const pierPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.44, 0.92));
  const pierBackingGeo = tracker.geo(new THREE.BoxGeometry(1.18, 6.18, 0.76));
  const pierSideStileGeo = tracker.geo(new THREE.BoxGeometry(0.14, 6.24, 0.84));
  const pierShelfGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.065, 0.84));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.46, 0.28, 0.92));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.5, 0.07, 0.96));
  const cornerStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const scrollBracketGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.56, 0.86));

  // 为 4 组双联书架柱的 6 层隔板收集烫金古籍书脊实例（每柱 6 层 × 7 册 = 42 册，共 168 册单次渲染）
  const shelfYs = [0.76, 1.66, 2.56, 3.46, 4.36, 5.26];
  const booksPerShelf = 7;
  const totalFgBooks = coupledPierXs.length * shelfYs.length * booksPerShelf;
  const fgBookGeo = tracker.geo(new THREE.BoxGeometry(0.1, 0.62, 0.24));
  const fgBookInst = new THREE.InstancedMesh(fgBookGeo, mats.bookSpineInst, totalFgBooks);
  const fgBookPalette = [0x1c3a7a, 0x6b1b2b, 0x1b4b38, 0x4b286b, 0x6c3d1e, 0x264463, 0x80351c];
  const dummy = new THREE.Object3D();
  const instCol = new THREE.Color();
  let bIdx = 0;

  for (let p = 0; p < coupledPierXs.length; p++) {
    const px = coupledPierXs[p];

    const plinth = new THREE.Mesh(pierPlinthGeo, mats.marblePlinth);
    plinth.position.set(px, 0.22, frontArchZ);
    const backing = new THREE.Mesh(pierBackingGeo, mats.walnutDeep);
    backing.position.set(px, 3.53, frontArchZ);
    const stileL = new THREE.Mesh(pierSideStileGeo, mats.walnutCarved);
    stileL.position.set(px - 0.54, 3.56, frontArchZ);
    const stileR = new THREE.Mesh(pierSideStileGeo, mats.walnutCarved);
    stileR.position.set(px + 0.54, 3.56, frontArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.walnutCarved);
    cap.position.set(px, 6.76, frontArchZ);
    const goldBand = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 6.92, frontArchZ);
    const upperCorbel = new THREE.Mesh(scrollBracketGeo, mats.walnutCarved);
    upperCorbel.position.set(px, 10.16, frontArchZ);

    // 前后双面拱肩复古暗金八芒星角饰
    const starF = new THREE.Mesh(cornerStarGeo, mats.champagneGold);
    starF.position.set(px, 8.92, frontArchZ + 0.42);
    starF.scale.set(0.85, 1.38, 0.35);
    const starB = new THREE.Mesh(cornerStarGeo, mats.antiqueGold);
    starB.position.set(px, 8.92, frontArchZ - 0.42);
    starB.scale.set(0.85, 1.38, 0.35);

    fgGroup.add(plinth, backing, stileL, stileR, cap, goldBand, upperCorbel, starF, starB);

    for (let s = 0; s < shelfYs.length; s++) {
      const sy = shelfYs[s];
      const board = new THREE.Mesh(pierShelfGeo, mats.walnutCarved);
      board.position.set(px, sy, frontArchZ);
      fgGroup.add(board);

      for (let k = 0; k < booksPerShelf; k++) {
        const seedVal = (p * 43 + s * 17 + k * 7) % 13;
        const bx = px - 0.39 + k * 0.13;
        const hScale = 0.72 + (seedVal % 5) * 0.095;
        const tilt = k === booksPerShelf - 1 && (s + p) % 2 === 0 ? -0.18 : 0;
        dummy.position.set(bx, sy + 0.035 + 0.31 * hScale, frontArchZ + 0.28);
        dummy.rotation.set(0, 0, tilt);
        dummy.scale.set(0.86 + (seedVal % 3) * 0.12, hScale, 1.0);
        dummy.updateMatrix();
        fgBookInst.setMatrixAt(bIdx, dummy.matrix);
        instCol.setHex(fgBookPalette[(p + s * 2 + k) % fgBookPalette.length]);
        fgBookInst.setColorAt(bIdx, instCol);
        bIdx++;
      }
    }
  }
  fgBookInst.instanceMatrix.needsUpdate = true;
  if (fgBookInst.instanceColor) fgBookInst.instanceColor.needsUpdate = true;
  fgGroup.add(fgBookInst);

  // 前景垂坠深皇家蓝 / 复古酒红金边天鹅绒帷幕（贴于拱柱内侧，留出中央 10.7m 纯净通道）
  const fgCurtainZ = frontArchZ - 0.52; // z = 4.03，紧靠书架拱柱内缘不穿模
  const fgCurtainConfigs = [
    { x: -19.96, primary: '#681a2c', side: 1, phase: 0.3 },
    { x: -18.4, primary: '#15337a', side: -1, phase: 1.0 },
    { x: -7.46, primary: '#681a2c', side: 1, phase: 1.8 },
    { x: -5.82, primary: '#15337a', side: -1, phase: 2.5 }, // hero 左主前景帷幕（内缘 -5.35）
    { x: 5.82, primary: '#15337a', side: 1, phase: 3.2 },   // hero 右主前景帷幕（内缘 +5.35）
    { x: 7.46, primary: '#681a2c', side: -1, phase: 3.9 },
    { x: 18.4, primary: '#15337a', side: 1, phase: 4.6 },
    { x: 19.96, primary: '#681a2c', side: -1, phase: 5.3 },
  ];
  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.025, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.046, 0.24, 8));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.94,
      height: 6.18,
      primaryColor: cc.primary,
      accentColor: '#e6c46d',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.14,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.55, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.65);

    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.2, 0.58, 1.0);
    tieRing.position.set(cc.x, 2.56, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.antiqueGold);
    tieBoss.position.set(cc.x - cc.side * 0.34, 2.56, fgCurtainZ + 0.06);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.34, 2.36, fgCurtainZ + 0.06);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // 主跨与中跨拱肩高处斜垂金边帷幔（点缀上角，绝不挡中央视野与高窗）
  [-12.92, 0.0, 12.92].forEach((bayX, bi) => {
    const halfOff = bi === 1 ? 4.86 : 4.52;
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.72,
        height: 0.78,
        primaryColor: bi === 1 ? '#15337a' : '#681a2c',
        accentColor: '#e6c46d',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.08,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * halfOff, 8.42, frontArchZ - 0.48);
      swag.rotation.z = side * 0.42;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.5 + (side > 0 ? 0.6 : 0), 0.32);
    });
  });

  // =========================================================================
  // 2. R3 中景书塔立面解积木化：高窗尖拱肋 / 玫瑰窗辐射肋 / 回廊齿饰 / 滚轮书梯滑轨 / 束柱线脚
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'library_near_midground_architecture';
  group.add(midGroup);

  // 2a. 4 扇三层哥特高窗增补真 3D 斜角尖拱石框、四叶草窗肋与雕花石窗台
  const highWinXs = [-17.6, -10.3, 10.3, 17.6];
  for (let i = 0; i < highWinXs.length; i++) {
    const wx = highWinXs[i];
    const wArch = H.createExtrudedGothicArch(tracker, {
      width: 2.38,
      height: 5.48,
      frameWidth: 0.2,
      depth: 0.22,
      springRatio: 0.76,
      color: 0xd9cfc0,
      accentColor: 0xe3bd64,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    wArch.position.set(wx, 9.84, -13.74);
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.15, 0.14, 0.44)),
      mats.marblePlinth
    );
    sill.position.set(wx, 9.74, -13.72);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.22, 0.04, 0.48)),
      mats.champagneGold
    );
    sillGold.position.set(wx, 9.66, -13.7);
    midGroup.add(wArch, sill, sillGold);
  }

  // 2b. 中央大玫瑰窗增补 12 瓣辐射哥特石雕饰肋与镀金星芒外冠
  {
    const roseDecor = new THREE.Group();
    roseDecor.position.set(0, 12.1, -13.8);
    const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.08, 2.86, 0.16));
    const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, mats.ashlarWarmTrim);
      spoke.position.set(Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0);
      spoke.rotation.z = a - Math.PI * 0.5;
      const stud = new THREE.Mesh(studGeo, mats.champagneGold);
      stud.position.set(Math.cos(a) * 3.12, Math.sin(a) * 3.12, 0.1);
      roseDecor.add(spoke, stud);
    }
    const innerGoldRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(1.12, 0.06, 8, 32)),
      mats.champagneGold
    );
    innerGoldRing.position.z = 0.08;
    const outerGoldRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(3.26, 0.07, 8, 44)),
      mats.antiqueGold
    );
    outerGoldRing.position.z = 0.06;
    roseDecor.add(innerGoldRing, outerGoldRing);
    midGroup.add(roseDecor);
  }

  // 2c. 二、三层挑出回廊解积木化：InstancedMesh 雕花木齿饰檐口 + 护栏菱形金铁花节点 + 跨间木拱眉饰
  {
    const tierYs = [4.95, 9.75];
    const dentilCoords = [];
    const diamondCoords = [];

    for (let t = 0; t < tierYs.length; t++) {
      const ty = tierYs[t];
      for (let dx = -22.8; dx <= 22.8; dx += 0.56) {
        if (dx > 14.5 && dx < 19.2) continue; // 避让螺旋铁梯穿透开口
        dentilCoords.push([dx, ty - 0.25, -10.52]);
      }
      for (let bx = -22.4; bx <= 22.4; bx += 1.56) {
        if (bx > 14.4 && bx < 19.3) continue;
        diamondCoords.push([bx, ty + 0.56, -10.64]);
      }
      // 跨间哥特胡桃木雕花拱眉（连接 7 根后墙巨柱的 6 跨回廊底部，消灭直条楼板生硬感）
      const spans = [
        [-18.3, 6.4],
        [-11.3, 6.4],
        [-3.9, 7.1],
        [3.9, 7.1],
        [11.3, 6.4],
      ];
      for (let s = 0; s < spans.length; s++) {
        const [mx, sw] = spans[s];
        const brow = new THREE.Mesh(
          tracker.geo(new THREE.TorusGeometry(sw * 0.48, 0.095, 8, 20, Math.PI)),
          mats.walnutCarved
        );
        brow.position.set(mx, ty - 0.92, -10.68);
        brow.scale.set(1.0, 0.26, 1.0);
        const browGold = new THREE.Mesh(
          tracker.geo(new THREE.TorusGeometry(sw * 0.48, 0.032, 6, 20, Math.PI)),
          mats.antiqueGold
        );
        browGold.position.set(mx, ty - 0.88, -10.6);
        browGold.scale.set(1.0, 0.26, 1.0);
        midGroup.add(brow, browGold);
      }
    }

    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.18));
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.walnutCarved, dentilCoords.length);
    for (let i = 0; i < dentilCoords.length; i++) {
      const [x, y, z] = dentilCoords[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;

    const diaGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
    const diaInst = new THREE.InstancedMesh(diaGeo, mats.antiqueGold, diamondCoords.length);
    for (let i = 0; i < diamondCoords.length; i++) {
      const [x, y, z] = diamondCoords[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.85, 1.25, 0.35);
      dummy.updateMatrix();
      diaInst.setMatrixAt(i, dummy.matrix);
    }
    diaInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst, diaInst);
  }

  // 2d. 7 根后墙巨型束柱 PBR marble 底座台沿、两侧垂直石肋与雕花托座牛腿
  const pillarXs = [-21.8, -14.8, -7.8, 0, 7.8, 14.8, 21.8];
  const pPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.56, 0.24, 1.56));
  const pRibGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.1, 15.2, 8));
  const pShieldGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const pCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.42, 0.92));

  for (let i = 0; i < pillarXs.length; i++) {
    const px = pillarXs[i];
    const plinth = new THREE.Mesh(pPlinthGeo, mats.marblePlinth);
    plinth.position.set(px, 0.12, -13.2);
    const ribL = new THREE.Mesh(pRibGeo, mats.ashlarStone);
    ribL.position.set(px - 0.42, 8.1, -12.88);
    const ribR = new THREE.Mesh(pRibGeo, mats.ashlarStone);
    ribR.position.set(px + 0.42, 8.1, -12.88);
    const corb1 = new THREE.Mesh(pCorbelGeo, mats.ashlarWarmTrim);
    corb1.position.set(px, 4.72, -12.82);
    const corb2 = new THREE.Mesh(pCorbelGeo, mats.ashlarWarmTrim);
    corb2.position.set(px, 9.52, -12.82);
    const shield = new THREE.Mesh(pShieldGeo, mats.champagneGold);
    shield.position.set(px, 5.05, -12.56);
    shield.scale.set(0.82, 1.32, 0.35);
    midGroup.add(plinth, ribL, ribR, corb1, corb2, shield);
  }

  // 2e. 3 架滑动书梯的连续黄铜滑轨圆管、墙托支架与铸铁滚轮盒细节
  {
    const railSegs = [
      // 一层连续黄铜滑轨（避开食堂口 x=-6.1 区间与螺旋梯 x=17.6 区间）
      { x0: -21.6, x1: -7.6, y: 4.42 },
      { x0: -4.8, x1: 14.5, y: 4.42 },
      // 二层连续黄铜滑轨（避开二层中央双联大拱窗 x∈[-4.6, 4.6] 与螺旋梯口）
      { x0: -21.6, x1: -4.8, y: 9.38 },
      { x0: 4.8, x1: 14.5, y: 9.38 },
    ];
    const bracketGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.14, 0.42));
    for (let i = 0; i < railSegs.length; i++) {
      const seg = railSegs[i];
      const len = seg.x1 - seg.x0;
      const cx = (seg.x0 + seg.x1) * 0.5;
      const barGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, len, 10));
      barGeo.rotateZ(Math.PI * 0.5);
      const bar = new THREE.Mesh(barGeo, mats.champagneGold);
      bar.position.set(cx, seg.y, -13.06);
      midGroup.add(bar);

      for (let bx = seg.x0 + 0.6; bx <= seg.x1 - 0.5; bx += 2.6) {
        const br = new THREE.Mesh(bracketGeo, mats.castIron);
        br.position.set(bx, seg.y, -13.26);
        midGroup.add(br);
      }
    }

    // 3 架书梯顶部铸铁双滑轮盒与底脚防滑滚轮组（对齐 library.js 845–847 行）
    const ladderSpecs = [
      { x: -11.4, y: 0, z: -12.85 },
      { x: 4.6, y: 0, z: -12.85 },
      { x: -4.8, y: 5.1, z: -12.85 },
    ];
    const rollerBoxGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.16, 0.16));
    const wheelGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12));
    wheelGeo.rotateZ(Math.PI * 0.5);
    const footPadGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.056, 0.07, 10));

    for (let i = 0; i < ladderSpecs.length; i++) {
      const ls = ladderSpecs[i];
      for (const ox of [-0.24, 0.24]) {
        const rBox = new THREE.Mesh(rollerBoxGeo, mats.castIron);
        rBox.position.set(ls.x + ox, ls.y + 4.35, ls.z - 0.24);
        const rWheel = new THREE.Mesh(wheelGeo, mats.champagneGold);
        rWheel.position.set(ls.x + ox, ls.y + 4.4, ls.z - 0.24);
        const fPad = new THREE.Mesh(footPadGeo, mats.antiqueBronze);
        fPad.position.set(ls.x + ox, ls.y + 0.04, ls.z + 0.36);
        midGroup.add(rBox, rWheel, fPad);
      }
    }
  }

  // =========================================================================
  // 3. R6 馆藏学派长垂挂旗（8 面，圣阿斯拉四系学派冬日雪瓷典雅配色，零突兀亮粉）
  // =========================================================================
  const bannerSpecs = [
    // 二层回廊外沿 4 面学派长旗（对称错落于柱侧，避开吊灯与大拱窗）
    { x: -14.8, y: 7.45, z: -10.42, rotY: 0, primary: '#1646a8', accent: '#e6c46d', emblem: 'crystal', phase: 0.4 },
    { x: -7.8, y: 7.45, z: -10.42, rotY: 0, primary: '#6e1c2e', accent: '#e6c46d', emblem: 'crest', phase: 1.3 },
    { x: 7.8, y: 7.45, z: -10.42, rotY: 0, primary: '#2b216b', accent: '#d8eeff', emblem: 'star', phase: 2.2 },
    { x: 14.8, y: 7.45, z: -10.42, rotY: 0, primary: '#1a5240', accent: '#e6c46d', emblem: 'crest', phase: 3.1 },
    // 三层回廊外沿 2 面中央星穹长旗（护卫玫瑰窗两翼）
    { x: -7.8, y: 12.25, z: -10.42, rotY: 0, primary: '#1646a8', accent: '#d8eeff', emblem: 'star', phase: 3.9 },
    { x: 7.8, y: 12.25, z: -10.42, rotY: 0, primary: '#1646a8', accent: '#d8eeff', emblem: 'star', phase: 4.7 },
    // 左右挑空侧翼回廊各 1 面馆藏徽旗
    { x: -20.52, y: 7.45, z: -2.6, rotY: Math.PI * 0.5, primary: '#2b216b', accent: '#e6c46d', emblem: 'crystal', phase: 1.9 },
    { x: 20.52, y: 7.45, z: -2.6, rotY: -Math.PI * 0.5, primary: '#6e1c2e', accent: '#e6c46d', emblem: 'crest', phase: 2.8 },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.92,
      height: 2.88,
      primaryColor: bs.primary,
      accentColor: bs.accent,
      emblem: bs.emblem,
      pleats: 3,
      foldDepth: 0.07,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) banner.rotation.y = bs.rotY;
    midGroup.add(banner);
    registerFabric(banner, bs.phase, 0.58);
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
  // 4. R4 地坪星穹反光微镜片 + 中央星蓝主毯金铜压条 + 全员接触阴影扎根
  // =========================================================================

  // 4a. 5 处克制低透明抛光星穹反光微镜片（位于主地毯 z∈[-1.35, 1.85] 外侧的打蜡橡木地坪）
  const mirrorSpecs = [
    { x: -9.2, z: -1.98, rx: 1.65, rz: 0.58, color: 0x89b3e4, opacity: 0.24, seed: 12 },
    { x: -1.55, z: 2.42, rx: 1.85, rz: 0.62, color: 0x99bce8, opacity: 0.26, seed: 27 },
    { x: 2.35, z: 2.38, rx: 1.95, rz: 0.64, color: 0xc8b58a, opacity: 0.25, seed: 41 },
    { x: 9.75, z: -1.96, rx: 1.58, rz: 0.56, color: 0x8db6e6, opacity: 0.24, seed: 59 },
    { x: 6.4, z: 2.45, rx: 1.62, rz: 0.56, color: 0x94b8e4, opacity: 0.22, seed: 73 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const mirror = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      ripples: false,
      alwaysRipple: false,
      y: 0.0105,
      seed: ms.seed,
    });
    mirror.position.set(ms.x, 0, ms.z);
    group.add(mirror);
    floorMirrors.push(mirror);
  }

  // 4b. 中央星蓝主地毯（x∈[-22.25, 22.25], z=0.25, 宽 3.2m）11 组精雕低矮金铜压毯杆与车制橡果尾饰
  {
    const rodGroup = new THREE.Group();
    rodGroup.name = 'library_near_carpet_brass_rods';
    const rodXs = [-21.0, -16.8, -12.6, -8.4, -4.2, 0.0, 4.2, 8.4, 12.6, 16.8, 21.0];
    const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 3.36, 10));
    rodGeo.rotateX(Math.PI * 0.5);
    const rodInst = new THREE.InstancedMesh(rodGeo, mats.antiqueGold, rodXs.length);

    const clampBaseGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.024, 0.13));
    const clampEyeGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.009, 6, 12));
    const finialProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.026, 0.015),
      new THREE.Vector2(0.036, 0.04),
      new THREE.Vector2(0.028, 0.068),
      new THREE.Vector2(0.014, 0.094),
      new THREE.Vector2(0.002, 0.11),
    ];
    const finialGeo = tracker.geo(new THREE.LatheGeometry(finialProfile, 10));

    const clampBaseInst = new THREE.InstancedMesh(clampBaseGeo, mats.antiqueBronze, rodXs.length * 2);
    const clampEyeInst = new THREE.InstancedMesh(clampEyeGeo, mats.champagneGold, rodXs.length * 2);
    const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, rodXs.length * 2);

    const ends = [
      { zClamp: -1.42, zFin: -1.48, rotX: -Math.PI * 0.5 },
      { zClamp: 1.92, zFin: 1.98, rotX: Math.PI * 0.5 },
    ];
    let eIdx = 0;
    for (let i = 0; i < rodXs.length; i++) {
      const rx = rodXs[i];
      dummy.position.set(rx, 0.032, 0.25);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rodInst.setMatrixAt(i, dummy.matrix);

      for (let s = 0; s < ends.length; s++) {
        const es = ends[s];
        dummy.position.set(rx, 0.013, es.zClamp);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        clampBaseInst.setMatrixAt(eIdx, dummy.matrix);

        dummy.position.set(rx, 0.033, es.zClamp);
        dummy.updateMatrix();
        clampEyeInst.setMatrixAt(eIdx, dummy.matrix);

        dummy.position.set(rx, 0.032, es.zFin);
        dummy.rotation.set(es.rotX, 0, 0);
        dummy.updateMatrix();
        finialInst.setMatrixAt(eIdx, dummy.matrix);
        eIdx++;
      }
    }
    rodInst.instanceMatrix.needsUpdate = true;
    clampBaseInst.instanceMatrix.needsUpdate = true;
    clampEyeInst.instanceMatrix.needsUpdate = true;
    finialInst.instanceMatrix.needsUpdate = true;
    rodGroup.add(rodInst, clampBaseInst, clampEyeInst, finialInst);
    group.add(rodGroup);
  }

  // 4c. 全员接触阴影贴片（彻底消灭所有书架、桌椅、铁梯、立柱与地毯悬浮感）
  // 后墙 7 根巨柱底座
  for (let i = 0; i < pillarXs.length; i++) {
    addContactShadow(pillarXs[i], -13.15, 2.05, 1.85, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 第 1 层全部后墙通天书架底座
  const tier0ShelfXs = [-20.4, -17.6, -13.1, -10.3, -3.3, 0.0, 3.3, 6.1, 10.3, 13.1, 20.4];
  for (let i = 0; i < tier0ShelfXs.length; i++) {
    addContactShadow(tier0ShelfXs[i], -13.45, 3.05, 1.25, 0.44, { shape: 'rect', y: 0.009 });
  }

  // 第 1 层左右侧墙通天书架底座
  [-9.8, -6.8, -4.1].forEach((sz) => {
    addContactShadow(-22.8, sz, 1.25, 3.05, 0.44, { shape: 'rect', y: 0.009 });
    addContactShadow(22.8, sz, 1.25, 3.05, 0.44, { shape: 'rect', y: 0.009 });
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

  // 3 张既有阅读长桌 + 全部阅览椅接触阴影
  const readingTables = [
    { x: -12.6, z: -6.8, w: 3.9, d: 1.22, chairs: [-1.25, 0, 1.25], bothSides: true },
    { x: 4.2, z: -6.6, w: 4.3, d: 1.25, chairs: [-1.25, 0, 1.25], bothSides: true },
    { x: -3.6, z: -2.25, w: 2.95, d: 0.88, chairs: [-0.85, 0.85], bothSides: false },
  ];
  for (let i = 0; i < readingTables.length; i++) {
    const rt = readingTables[i];
    addContactShadow(rt.x, rt.z, rt.w + 0.56, rt.d + 0.56, 0.48, { shape: 'rect', y: 0.009 });
    const zSides = rt.bothSides ? [-rt.d * 0.68, rt.d * 0.68] : [-rt.d * 0.68];
    for (let c = 0; c < rt.chairs.length; c++) {
      for (let s = 0; s < zSides.length; s++) {
        addContactShadow(rt.x + rt.chairs[c], rt.z + zSides[s], 0.74, 0.72, 0.36, { shape: 'oval', y: 0.009 });
      }
    }
  }

  // 双人据点桌（-11.5, -2.6）+ 背后转角书架 + 落地铜灯 + 2 把双人椅
  addContactShadow(-11.5, -2.6, 2.68, 1.62, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(-11.5, -3.88, 2.98, 1.12, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-12.92, -3.22, 0.88, 0.88, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-12.08, -1.94, 0.76, 0.74, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-10.92, -1.94, 0.76, 0.74, 0.38, { shape: 'oval', y: 0.009 });

  // 中央目录仪、禁书展柜、借阅钟登记台、2 座落地天球仪与食堂拱门双柱
  addContactShadow(0.0, -2.85, 2.72, 2.72, 0.48, { shape: 'oval', y: 0.009 });
  addContactShadow(7.8, -2.8, 2.18, 1.68, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(13.6, -2.65, 1.52, 1.52, 0.46, { shape: 'oval', y: 0.009 });
  addContactShadow(-3.6, -4.2, 1.05, 1.05, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(4.6, -3.9, 1.05, 1.05, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(-8.15, -5.2, 1.18, 1.46, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-5.45, -5.2, 1.18, 1.46, 0.44, { shape: 'rect', y: 0.009 });

  // 前景 5 跨拱廊双联书架柱与端柱底座增强接地阴影
  [-25.4, -19.18, -6.66, 6.66, 19.18, 25.4].forEach((px) => {
    addContactShadow(px, frontArchZ, 2.02, 1.48, 0.48, { shape: 'rect', y: 0.009 });
  });

  // 中央主长毯两侧柔和咬地影带（提升星蓝地毯贴地立体厚重感）
  for (let i = 0; i < 8; i++) {
    const segX = -19.6 + i * 5.6;
    addContactShadow(segX, -1.42, 5.9, 0.36, 0.3, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.92, 5.9, 0.36, 0.3, { shape: 'rect', y: 0.007 });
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

    for (let i = 0; i < floorMirrors.length; i++) {
      floorMirrors[i].update(elapsed, env);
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
    floorMirrors.length = 0;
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
 * 圣阿斯拉 · 星穹藏书图书馆（library）英雄级细致物品景、生活烟火气与原著微交互层
 *
 * 严格零外部模块引入：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R5 + R6 + R7 + R8 + 实机纠偏）：
 * 1. R5 英雄级定制 Lathe/Extrude 细致物品景：
 *    - 琥珀琉璃黄铜阅读台灯组（车削灯座与波纹琥珀琉璃罩、鹅颈铜臂、呼吸暖焰晕光）；
 *    - 悬停星轨地球仪（车削高脚座、Extrude 经线弧托、手绘星穹海图球、三重差速黄金星轨环与冰晶星卫星）；
 *    - 2 辆轮式黄铜橡木借阅推书车（4 只多辐条车轮、弯曲铜推杆、双层书槽、古籍书山与琥珀小提灯）；
 *    - 星穹研读书案（3.55, -2.28）与靠墙据点杂书书山角（-14.35, -2.35），配高低错落古籍书山、安静自习红茶组、
 *      4 幅馆藏星图/历代院长描金油画（H.createOrnateFramePainting）与 4 盏复古黄铜落地灯柱（新增 PointLight <= 2，软渲染为 0）。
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
  '琥珀琉璃灯罩下的星轨铜环滴答转过半圈，几页手稿仿佛察觉到熟悉的冰系魔力，温顺地绕着指尖飘了一圈又落回书案——圣阿斯拉的旧书堆里，总是藏着这种安静又温柔的小惊喜。',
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
    const w = 192;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#fbf3dc');
    bg.addColorStop(0.7, '#f2e2bc');
    bg.addColorStop(1, '#e5ce9f');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    g.strokeStyle = 'rgba(180, 130, 52, 0.55)';
    g.lineWidth = 3;
    g.strokeRect(10, 10, w - 20, h - 20);

    // 冰晶星轨魔力草图圆环
    g.strokeStyle = 'rgba(30, 78, 168, 0.68)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(w * 0.5, 74, 34, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.moveTo(w * 0.5, 74);
      g.lineTo(w * 0.5 + Math.cos(a) * 32, 74 + Math.sin(a) * 32);
    }
    g.stroke();

    // 淡褐与皇家蓝手写笔迹行
    for (let row = 0; row < 8; row++) {
      const y = 128 + row * 13;
      g.fillStyle = row === 0 || row === 5 ? 'rgba(22, 88, 235, 0.65)' : 'rgba(72, 48, 28, 0.62)';
      g.fillRect(24, y, 128 - (row % 3) * 18, 3);
    }

    const tex = new THREE.CanvasTexture(c);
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

  // =========================================================================
  // 共享精工材质库（全部纳入 tracker 托管）
  // =========================================================================
  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e301d,
      map: darkWoodTex,
      bumpMap: walnutBump,
      bumpScale: 0.02,
      roughness: 0.45,
      metalness: 0.08,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x382012,
      roughness: 0.4,
      metalness: 0.1,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2bc62,
      roughness: 0.24,
      metalness: 0.9,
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
      emissiveIntensity: 1.4,
      roughness: 0.08,
      clearcoat: 1.0,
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
      color: 0xfff8e6,
      map: sheetTex,
      emissive: new THREE.Color(0xffe7aa),
      emissiveIntensity: 0.18,
      roughness: 0.78,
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
      color: 0xd97706,
      emissive: new THREE.Color(0xffaa33),
      emissiveIntensity: 1.25,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.88,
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

    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff4c8 }));
    const flameCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 10, 10)), flameMat);
    flameCore.position.set(0, 0.385, 0.15);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffcb6b,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.36, 0.15);
    halo.scale.set(1.28, 1.15, 1);

    const baseSh = H.createContactShadowDecal(tracker, { w: 0.3, d: 0.3, opacity: 0.36, y: 0.004 });

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(0xffc86b, 1.85, 7.5, 1.7);
      light.position.set(0, 0.34, 0.18);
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

  function createHoveringCelestialGlobe({ scale = 1.0 } = {}) {
    const gg = new THREE.Group();

    const ped = new THREE.Mesh(globeBaseGeo, mats.brass);
    ped.castShadow = true;
    const cradle = new THREE.Mesh(cradleGeo, mats.brass);
    cradle.position.set(0, 0.48, 0);
    cradle.rotation.z = 0.24;

    // 悬停球体与三重独立差速黄金星轨环
    const hoverPivot = new THREE.Group();
    hoverPivot.position.set(0, 0.48, 0);

    const sphere = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.165, 24, 18)), mats.globeSphere);
    const rOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.01, 8, 36)), mats.brass);
    const rMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.0085, 8, 32)), mats.brass);
    const rInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.186, 0.007, 6, 28)), mats.brass);
    rOuter.rotation.x = 0.65;
    rMid.rotation.set(1.2, 0.4, 0.2);
    rInner.rotation.set(0.3, 1.1, -0.5);

    const sat1 = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), mats.starCrystal);
    sat1.position.set(0.245, 0, 0);
    rOuter.add(sat1);
    const sat2 = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.018, 0)), mats.starCrystal);
    sat2.position.set(0, 0.212, 0);
    rMid.add(sat2);

    hoverPivot.add(sphere, rOuter, rMid, rInner);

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

    return { group: gg, hoverPivot, sphere, rOuter, rMid, rInner, auraMat };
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

    // 4 根车削胡桃木桌腿与底层联撑搁板
    const legTopY = height - topThick - bevel - 0.02;
    const scaleY = legTopY / 0.72;
    const lx = width * 0.5 - 0.18;
    const lz = depth * 0.5 - 0.14;
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(deskLegGeo, mats.walnut);
      leg.position.set(x, 0, z);
      leg.scale.set(1, scaleY, 1);
      leg.castShadow = true;
      const ring = new THREE.Mesh(legRingGeo, mats.brass);
      ring.position.set(x, 0.34 * scaleY, z);
      dg.add(leg, ring);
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
  // 英雄组件④：轮式黄铜橡木借阅推书车（4 只多辐条车轮 + 弯曲推杆 + 双层书槽）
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

    // 推车双层胡桃木承板、侧围栏与黄铜推扶手
    const deckLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.045, 0.58)), mats.walnut);
    deckLow.position.y = 0.26;
    const deckTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.045, 0.58)), mats.walnut);
    deckTop.position.y = 0.72;
    const midDivider = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.18, 0.032)), mats.walnutTrim);
    midDivider.position.set(0, 0.83, 0);
    tg.add(deckLow, deckTop, midDivider);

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
    width: 2.38,
    depth: 0.92,
    height: 0.78,
    velvetMat: mats.royalVelvet,
  });
  stellarDesk.group.position.set(3.55, 0, -2.28);

  // 左：悬停星轨地球仪
  const heroGlobe = createHoveringCelestialGlobe({ scale: 1.06 });
  heroGlobe.group.position.set(-0.76, stellarDesk.surfaceY, -0.04);
  stellarDesk.group.add(heroGlobe.group);

  // 中：高低错落古籍书山（含翻开古籍、铜书签与斜倚典籍）
  const stellarBooks = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 2,
    scale: 0.64,
    seed: 21,
    withShadow: true,
  });
  stellarBooks.position.set(-0.14, stellarDesk.surfaceY, 0.05);
  stellarDesk.group.add(stellarBooks);

  // 右：定制琥珀琉璃黄铜阅读台灯（PointLight #1，软渲染时自动关闭）
  const stellarLamp = createAmberBrassDeskLamp({
    withLight: !isSoftware,
    scale: 1.08,
    phase: 0.6,
  });
  stellarLamp.group.position.set(0.68, stellarDesk.surfaceY, -0.14);
  stellarLamp.group.rotation.y = -0.35;
  stellarDesk.group.add(stellarLamp.group);

  // 右前：安静自习雪瓷银边红茶组（含袅袅热气）
  const stellarTea = H.createTeaServiceSet(tracker, {
    scale: 0.56,
    includeStand: false,
    cups: 1,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe3be67,
    accentBlue: 0x1658eb,
  });
  stellarTea.position.set(0.86, stellarDesk.surfaceY, 0.16);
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
    width: 1.58,
    depth: 0.82,
    height: 0.68,
    velvetMat: mats.iceVelvet,
  });
  mountainDesk.group.position.set(-14.35, 0, -2.35);

  const duoMainStack = H.createDetailedBookstack(tracker, {
    count: 6,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 2,
    scale: 0.66,
    seed: 37,
    withShadow: true,
  });
  duoMainStack.position.set(-0.28, mountainDesk.surfaceY, 0.04);
  mountainDesk.group.add(duoMainStack);

  const duoTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.56,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe3be67,
    accentBlue: 0x1658eb,
  });
  duoTeaSet.position.set(0.38, mountainDesk.surfaceY, 0.08);
  mountainDesk.group.add(duoTeaSet);

  const duoCornerLamp = createAmberBrassDeskLamp({
    withLight: false,
    scale: 0.92,
    phase: 2.1,
  });
  duoCornerLamp.group.position.set(0.54, mountainDesk.surfaceY, -0.2);
  duoCornerLamp.group.rotation.y = -0.45;
  mountainDesk.group.add(duoCornerLamp.group);

  // 桌角地面落地古籍书山（自带接触阴影，与桌面书山形成高低错落）
  const floorBookStack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.84,
    seed: 53,
    withShadow: true,
  });
  floorBookStack.position.set(-0.98, 0, 0.16);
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
  // 推书车 A：左前黄金特写位（props / hero 机位皆清晰，避开中央通道与出生点）
  const trolleyA = createBookReturnTrolley({ scale: 1.0, seed: 14, withLantern: true });
  trolleyA.position.set(-1.85, 0, 2.28);
  trolleyA.rotation.y = 0.28;
  group.add(trolleyA);

  // 推书车 B：右翼禁书展柜与借阅钟台之间
  const trolleyB = createBookReturnTrolley({ scale: 0.96, seed: 29, withLantern: true });
  trolleyB.position.set(10.85, 0, -2.25);
  trolleyB.rotation.y = -0.34;
  group.add(trolleyB);

  // 为既有 3 张阅读长桌增补错落书山、红茶组与琥珀台灯（严密避让既有灯具与书堆）
  const tableWestBooks = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 1,
    scale: 0.64,
    seed: 61,
    withShadow: true,
  });
  tableWestBooks.position.set(-14.15, 0.87, -6.65);
  group.add(tableWestBooks);

  const tableWestTea = H.createTeaServiceSet(tracker, {
    scale: 0.54,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe3be67,
    accentBlue: 0x1658eb,
  });
  tableWestTea.position.set(-11.08, 0.87, -6.96);
  group.add(tableWestTea);

  const tableEastBooks = H.createDetailedBookstack(tracker, {
    count: 6,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.66,
    seed: 73,
    withShadow: true,
  });
  tableEastBooks.position.set(2.48, 0.87, -6.48);
  group.add(tableEastBooks);

  const tableEastAmber = createAmberBrassDeskLamp({ withLight: false, scale: 0.92, phase: 3.4 });
  tableEastAmber.group.position.set(5.96, 0.87, -6.78);
  group.add(tableEastAmber.group);

  const frontLeftBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.56,
    seed: 83,
    withShadow: true,
  });
  frontLeftBooks.position.set(-4.72, 0.79, -2.18);
  group.add(frontLeftBooks);

  updaters.push((dt, elapsed) => {
    tableWestBooks.update(elapsed);
    tableWestTea.update(elapsed);
    tableEastBooks.update(elapsed);
  });

  // =========================================================================
  // 4. 4 幅馆藏星图与历代院长巴洛克描金油画（H.createOrnateFramePainting）
  // =========================================================================
  const paintingSpecs = [
    { x: -23.16, y: 5.35, z: 0.45, rotY: Math.PI * 0.5, w: 1.72, h: 1.36, subject: 'starry', seed: 11 },
    { x: -23.16, y: 5.35, z: -2.1, rotY: Math.PI * 0.5, w: 1.56, h: 1.32, subject: 'alpine', seed: 19 },
    { x: 23.16, y: 5.45, z: 1.4, rotY: -Math.PI * 0.5, w: 1.76, h: 1.38, subject: 'estate', seed: 27 },
    { x: 23.16, y: 2.65, z: -1.65, rotY: -Math.PI * 0.5, w: 1.32, h: 1.66, subject: 'portrait', seed: 33 },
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
  // 5. 4 盏复古雕花黄铜阅读落地灯柱（H.createCarvedLanternPost）
  //    仅第 1 盏在非软渲染下启用 PointLight（PointLight #2，总新增严格 <= 2！）
  // =========================================================================
  const lanternSpecs = [
    { x: -15.55, z: -2.45, h: 2.52, withLight: !isSoftware }, // PointLight #2
    { x: 5.22, z: -2.35, h: 2.52, withLight: false },
    { x: -7.85, z: 2.42, h: 2.46, withLight: false },
    { x: 9.15, z: 2.42, h: 2.46, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.h,
      style: 'standing',
      color: 0xffcf78,
      ironColor: 0x3b2c1d,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.94,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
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
    { x: -13.15, z: -3.55, scale: 0.92, seed: 127 },
    { x: 4.82, z: -2.72, scale: 0.9, seed: 139 },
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

    const ivyBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 0.72,
      height: 0.62,
      depth: 0.72,
      layers: 6,
      swayAmp: 0.022,
      withShadow: false,
      seed: ps.seed,
    });
    ivyBush.position.set(0, 0.4, 0);

    const ivyTrail = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.48,
      height: 0.52,
      depth: 0.22,
      layers: 4,
      swayAmp: 0.025,
      withShadow: false,
      seed: ps.seed + 7,
    });
    ivyTrail.position.set(0, 0.46, 0.21);

    const sh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.4, y: 0.009 });
    pg.add(pot, soil, potLip, ivyBush, ivyTrail, sh);
    if (ps.scale !== 1.0) pg.scale.setScalar(ps.scale);
    group.add(pg);
    ivyPlanters.push(ivyBush, ivyTrail);
  }

  // 4 处长桌旁与书阶散落的羊皮书笺与手稿（H.createGroundScatterCluster）
  const scatterSpecs = [
    { x: 3.45, z: -1.62, type: 'papers', w: 1.5, d: 0.72, count: 10, seed: 211, y: 0.015 },
    { x: -14.25, z: -1.52, type: 'letters', w: 1.45, d: 0.76, count: 9, seed: 223, y: 0.015 },
    { x: -1.68, z: 2.02, type: 'papers', w: 1.25, d: 0.68, count: 8, seed: 239, y: 0.021 },
    { x: 15.15, z: -2.55, type: 'letters', w: 1.35, d: 0.92, count: 8, seed: 251, y: 0.015 },
  ];
  const paperScatters = [];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: ss.count,
      width: ss.w,
      depth: ss.d,
      scale: 0.78,
      color: 0x1658eb,
      y: ss.y,
      seed: ss.seed,
    });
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
  const tearFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff6d2 }));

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
          color: 0xffd27a,
          transparent: true,
          opacity: 0.48,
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
  // 7. R6 + R7 16 张轻盈漂浮旋转的魔导羊皮纸页 + 2 组近景暖金微尘
  // =========================================================================
  // 微弧卷曲羊皮纸几何体
  const curvedSheetGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.32, 4, 4));
  {
    const sp = curvedSheetGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      const y = sp.getY(i);
      sp.setZ(i, Math.sin(x * 9.5) * 0.018 + (y * y) * 0.14);
    }
    sp.needsUpdate = true;
    curvedSheetGeo.computeVertexNormals();
  }

  const floatingSheets = [];
  function addFloatingSheet(cfg) {
    const m = new THREE.Mesh(curvedSheetGeo, mats.sheet);
    m.position.set(cfg.cx, cfg.baseY, cfg.cz);
    group.add(m);
    floatingSheets.push({ mesh: m, ...cfg });
  }

  // 6 张环绕星穹研读书案 (3.55, -2.28) 缓慢旋升
  for (let i = 0; i < 6; i++) {
    addFloatingSheet({
      zone: 'stellar',
      cx: 3.55,
      cz: -2.28,
      baseY: 1.24 + (i % 3) * 0.34,
      orbitR: 0.42 + (i % 2) * 0.28,
      orbitSpeed: (0.46 + i * 0.06) * (i % 2 === 0 ? 1 : -1),
      bobAmp: 0.14 + (i % 3) * 0.04,
      phase: (i / 6) * Math.PI * 2,
    });
  }
  // 4 张环绕据点杂书书山 (-14.35, -2.35) 轻轻起落
  for (let i = 0; i < 4; i++) {
    addFloatingSheet({
      zone: 'mountain',
      cx: -14.35,
      cz: -2.35,
      baseY: 1.12 + (i % 2) * 0.32,
      orbitR: 0.36 + (i % 2) * 0.22,
      orbitSpeed: (0.38 + i * 0.07) * (i % 2 === 0 ? 1 : -1),
      bobAmp: 0.12 + (i % 2) * 0.04,
      phase: (i / 4) * Math.PI * 2 + 0.5,
    });
  }
  // 6 张沿大厅高空光柱飘逸滑翔
  const hallSheetAnchors = [
    [-9.2, 4.2, -3.4],
    [-4.1, 4.9, -4.2],
    [0.8, 5.6, -4.6],
    [5.8, 4.4, -3.8],
    [10.4, 4.8, -3.2],
    [-1.4, 3.6, -1.4],
  ];
  for (let i = 0; i < hallSheetAnchors.length; i++) {
    const [hx, hy, hz] = hallSheetAnchors[i];
    addFloatingSheet({
      zone: 'hall',
      cx: hx,
      cz: hz,
      baseY: hy,
      orbitR: 0.85 + (i % 3) * 0.25,
      orbitSpeed: (0.28 + i * 0.04) * (i % 2 === 0 ? 1 : -1),
      bobAmp: 0.26,
      phase: i * 1.15,
    });
  }

  // 2 组近景暖金星辉微尘（星穹研读书案 & 据点杂书书山）
  const nearDustMotes = [];
  const moteDensity = isSoftware ? 0.68 : 1.0;
  [
    { x: 3.55, y: 1.75, z: -2.1, w: 2.8, h: 2.4, d: 1.8, count: 44, seed: 811 },
    { x: -14.35, y: 1.65, z: -2.15, w: 2.4, h: 2.2, d: 1.7, count: 36, seed: 829 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteDensity),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xffe59c, 0xfff7dc, 0x93c5fd, 0xbae6fd],
      size: 18,
      opacity: 0.66,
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

    // 9b. 琥珀琉璃黄铜台灯暖焰呼吸微颤
    const warmth = 0.78 + dusk * 0.32 + night * 0.48;
    for (let i = 0; i < amberLamps.length; i++) {
      const lm = amberLamps[i];
      const flk = 0.93 + 0.05 * Math.sin(elapsed * 5.6 + lm.phase) + 0.02 * Math.sin(elapsed * 11.3 + lm.phase * 2);
      const lv = (warmth + lm.boost) * flk;
      lm.shadeMat.emissiveIntensity = 1.05 * lv;
      lm.haloMat.opacity = Math.min(0.88, 0.48 * lv);
      if (lm.light) {
        lm.light.intensity = 1.65 * lv;
      }
    }

    // 9c. 悬停星轨地球仪差速旋转与悬浮呼吸
    const gBoost = 1.0 + state.stellarPulse * 2.2;
    heroGlobe.hoverPivot.position.y = 0.48 + Math.sin(elapsed * 1.9) * 0.028 + state.stellarPulse * 0.055;
    heroGlobe.sphere.rotation.y += safeDt * 0.35 * gBoost;
    heroGlobe.rOuter.rotation.z += safeDt * 0.42 * gBoost;
    heroGlobe.rMid.rotation.y -= safeDt * 0.58 * gBoost;
    heroGlobe.rInner.rotation.x += safeDt * 0.72 * gBoost;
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
        0.35 + Math.sin(elapsed * 1.6 + sh.phase) * 0.28,
        -ang + Math.PI * 0.5,
        Math.cos(elapsed * 1.4 + sh.phase) * 0.24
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
        cr.haloMat.opacity = Math.min(0.76, 0.38 * candleBoost * fl);
      }
      candleFlameInst.instanceMatrix.needsUpdate = true;
    }

    // 9f. 馆藏油画、落地灯柱、常春藤盆景、微尘、散落手稿与交互地标更新
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.45, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.65, indoorEnv);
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
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.85);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    amberLamps.length = 0;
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
