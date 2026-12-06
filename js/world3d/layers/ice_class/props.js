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

export function enhanceProps(THREE, ctx, built) {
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
