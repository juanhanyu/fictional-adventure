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

export const SCENE_META = {
  id: 'library',
  walkBounds: { minX: -22, maxX: 22, minZ: -2.8, maxZ: 3.0 },
  camera: { height: 5.5, dist: 15.8, fov: 38, lookY: 3.0, minX: -16.5, maxX: 16.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '浮空魔导检索书环（召唤6本发光古籍组成半空旋转光环并洒落金粉书页）',
    '靠墙双人据点桌·热茶与便签（读取诺艾儿便利贴，热茶泛起柔和金光与读书灵感环）',
  ],
};

export function buildScene(THREE, ctx) {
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
