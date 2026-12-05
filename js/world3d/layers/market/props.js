/**
 * js/world3d/layers/market/props.js
 * 王都 · 中央魔导材料市场（market）— 英雄级魔导材料市集道具群与原著克制微交互层
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、共享 worldTex 零污染、每帧零 GC、全量 tracker 释放铁律：
 *   1. 英雄道具组 A【魔晶药剂瓶架与黄铜天平秤】（广场东北缘 x: +2.48, z: -2.15）：
 *      - 多层胡桃木药剂陈列架 + 11 支定制 LatheGeometry 琉璃魔晶瓶/细颈烧瓶阵（冰晶蓝/琥珀金/紫罗兰微光试剂）
 *      - 定制精密黄铜天平秤（LatheGeometry 雕花底座立柱 + 平衡横梁 + 细链悬垂双铜盘 + 砝码盒）
 *   2. 英雄道具组 B【异域香料编织筐群】（广场西南缘 x: -2.48, z: +2.22）：
 *      - 5 只定制 LatheGeometry 编织藤筐/敞口麻袋，盛满番红花金、赤椒红、霜薄荷冰蓝、月桂绿、星茴褐香料丘
 *      - 手绘 CanvasTexture 商行价目木插牌 + 试香木勺
 *   3. 英雄道具组 C【羊皮卷轴与炼金典籍摊 + 王都商行展牌】（广场东南缘 x: +3.15, z: +2.38）：
 *      - 胡桃木长摊桌 + 9 卷束金带蜡封羊皮卷轴架 + 摊开手绘魔导旬报羊皮卷（CanvasTexture）
 *      - H.createDetailedBookstack（魔导材料图鉴）+ H.createOrnateFramePainting（王都商行徽章静物画架，withPointLight: false）
 *   4. 4 盏市集车床雕花灯柱（H.createCarvedLanternPost，withLight: false + 暖金地面光晕池）+
 *      3 座街角雪瓷花槽（H.createLayeredFoliageCluster）+ 9 组路面散落细节（H.createGroundScatterCluster）
 *   5. R8 新增 3 处贴合原著王都采买日常的克制轻小说 [E] 微交互（与既有出口/交互/NPC 距离均 >= 2.44m）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 贴图①：手绘编织藤筐斜纹 CanvasTexture */
function createWovenRattanTex(THREE, tracker, baseHex = '#9e7242', darkHex = '#6c4924', lightHex = '#c59963') {
  const c = makeSafeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 10) {
    for (let x = 0; x < 128; x += 16) {
      const shift = ((y / 10) % 2) * 8;
      ctx.fillStyle = lightHex;
      ctx.fillRect((x + shift) % 128, y + 1, 11, 6);
      ctx.fillStyle = darkHex;
      ctx.fillRect((x + shift + 11) % 128, y, 5, 10);
    }
    ctx.fillStyle = 'rgba(40,22,8,0.30)';
    ctx.fillRect(0, y + 8, 128, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图②：手绘商行香料价目木插牌 CanvasTexture */
function createSpicePriceTagTex(THREE, tracker, { name, origin, price, accentHex = '#b45309' }) {
  const c = makeSafeCanvas(256, 160);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 暖杉木底板与淡色羊皮纸贴签
  ctx.fillStyle = '#5c3b23';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#f5ead2';
  ctx.fillRect(10, 10, 236, 140);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 224, 128);

  // 顶部装饰菱点
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(32, 32, 5, 0, Math.PI * 2);
  ctx.arc(224, 32, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2d1c10';
  ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText(name, 128, 58);

  ctx.fillStyle = '#6b5344';
  ctx.font = '15px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText(origin, 128, 96);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 22px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText(price, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图③：摊开的《王都魔导材料旬报》手绘羊皮卷 CanvasTexture */
function createScrollLedgerTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 384, 256);
  bg.addColorStop(0, '#f7eccf');
  bg.addColorStop(0.5, '#f2e2bc');
  bg.addColorStop(1, '#e7d2a3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 256);

  // 皇家蓝细双框
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 360, 232);
  ctx.strokeStyle = '#c9a145';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(20, 20, 344, 216);

  // 左侧八芒冰晶结构素描
  const cx = 92;
  const cy = 128;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 44 : 28;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }

  // 右侧旬报价格与成色栏
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#291a0e';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('王都魔导材料旬报', 162, 54);

  ctx.strokeStyle = 'rgba(139, 98, 57, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(162, 72);
  ctx.lineTo(348, 72);
  ctx.stroke();

  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillStyle = '#3f2c1b';
  const rows = [
    ['三阶冰晶溶露', '12 银'],
    ['导魔银丝（卷）', '8 银'],
    ['北境霜薄荷', '6 银'],
    ['防潮羊皮符纸', '3 银'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 98 + i * 28;
    ctx.textAlign = 'left';
    ctx.fillText(k, 162, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#1e40af';
    ctx.fillText(v, 346, y);
    ctx.fillStyle = '#3f2c1b';
  });

  // 右下红漆商会印章
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(328, 214, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图④：王都商行徽章与材料名录木展牌 CanvasTexture */
function createGuildRegistryPlaqueTex(THREE, tracker) {
  const c = makeSafeCanvas(320, 420);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 皇家深蓝底板 + 羊皮下半栏
  ctx.fillStyle = '#142c66';
  ctx.fillRect(0, 0, 320, 146);
  ctx.fillStyle = '#f4ecda';
  ctx.fillRect(0, 146, 320, 274);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 300, 400);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(18, 18, 284, 120);

  // 顶部商会天平纹章
  const cx = 160;
  const cy = 62;
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx, cy + 24);
  ctx.moveTo(cx - 34, cy - 12);
  ctx.lineTo(cx + 34, cy - 12);
  ctx.moveTo(cx - 18, cy + 24);
  ctx.lineTo(cx + 18, cy + 24);
  ctx.stroke();
  [-30, 30].forEach((ox) => {
    ctx.beginPath();
    ctx.arc(cx + ox, cy + 6, 10, 0, Math.PI);
    ctx.fillStyle = '#fde68a';
    ctx.fill();
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff8dc';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('王都中央商行 · 认证名录', 160, 118);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 18px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('今日大宗魔导材料行市', 160, 178);

  ctx.strokeStyle = 'rgba(22, 88, 235, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(36, 198);
  ctx.lineTo(284, 198);
  ctx.stroke();

  const entries = [
    ['• 极北苍晶原矿', '验收中'],
    ['• 星露炼金瓶装', '现货充足'],
    ['• 南境番红花筐', '晨间新卸'],
    ['• 霜薄荷干叶', '九折特惠'],
    ['• 学院制式卷轴', '凭徽记账'],
  ];
  ctx.font = '15px "Microsoft YaHei", "PingFang SC", serif';
  entries.forEach(([label, stat], i) => {
    const y = 230 + i * 32;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#334155';
    ctx.fillText(label, 34, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = i === 0 ? '#1658eb' : '#92400e';
    ctx.fillText(stat, 286, y);
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'market_props_layer';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸与粗糙度贴图（绝不放入 tracker.tex；无 document 环境下安全回退 null）
  function safeTex(getter) {
    if (typeof document === 'undefined') return null;
    try { return getter() || null; } catch (_) { return null; }
  }
  const woodBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const woodRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.wood);
  const ironBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const darkPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function'
    && cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5));
  const warmPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function'
    && cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5));

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2f1f,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.015,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x825736,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.013,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4bf66,
    roughness: 0.24,
    metalness: 0.90,
  }));

  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x996b3d,
    roughness: 0.34,
    metalness: 0.82,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2636,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.38,
    metalness: 0.85,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.76,
    clearcoatRoughness: 0.14,
  }));

  const royalVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x173c8a,
    roughness: 0.86,
    metalness: 0.04,
  }));

  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf5e6c4,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const waxRedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa61c28,
    roughness: 0.38,
    metalness: 0.08,
  }));

  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb68a5a,
    roughness: 0.88,
  }));

  const glassShellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));

  const rainWetMats = [walnutMat, honeyOakMat];
  const rainBaseRough = [0.72, 0.68];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const elixirVialMats = [];

  /* ==========================================================================
   * 【一】英雄道具组 A：魔晶药剂瓶架与黄铜天平秤（x: +2.48, z: -2.15, ry: -0.18）
   *   位于中央八角星辉地砖东北外缘，面向广场与镜头，hero/near/props 三机位核心焦点！
   * ========================================================================== */
  const apothecaryGroup = new THREE.Group();
  apothecaryGroup.name = 'market_hero_apothecary';
  apothecaryGroup.position.set(2.48, 0, -2.15);
  apothecaryGroup.rotation.y = -0.18;
  group.add(apothecaryGroup);

  apothecaryGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.92, d: 1.18, opacity: 0.46, shape: 'rect' })
  );

  // 1. 胡桃木雕花台柜 + 蜂蜜橡木台面 + 皇家蓝绒布桌垫
  const apoCabinet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.74, 0.68)), walnutMat);
  apoCabinet.position.set(0, 0.37, 0);
  apoCabinet.castShadow = true;
  apoCabinet.receiveShadow = true;
  const apoPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.08, 0.74)), walnutMat);
  apoPlinth.position.set(0, 0.04, 0);
  const apoTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.06, 0.78)), honeyOakMat);
  apoTop.position.set(0, 0.77, 0);
  apoTop.castShadow = true;
  apoTop.receiveShadow = true;
  const apoVelvetPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.016, 0.62)), royalVelvetMat);
  apoVelvetPad.position.set(0, 0.808, 0);
  const apoGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.028, 0.72)), brassMat);
  apoGoldTrim.position.set(0, 0.72, 0);
  apothecaryGroup.add(apoCabinet, apoPlinth, apoTop, apoVelvetPad, apoGoldTrim);

  // 正面双雕花抽屉与黄铜拉环
  [-0.36, 0.36].forEach((dx) => {
    const drawer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.24, 0.04)), honeyOakMat);
    drawer.position.set(dx, 0.54, 0.35);
    const pull = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.008, 6, 12)), brassMat);
    pull.position.set(dx, 0.54, 0.38);
    const panelLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.26, 0.035)), honeyOakMat);
    panelLow.position.set(dx, 0.24, 0.345);
    apothecaryGroup.add(drawer, pull, panelLow);
  });

  // 2. 双层阶梯胡桃木药剂瓶陈列架（右半台面，开放镂空防遮挡背景）
  const rackGroup = new THREE.Group();
  rackGroup.position.set(0.28, 0.815, -0.06);
  const rackShelfLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.032, 0.26)), honeyOakMat);
  rackShelfLow.position.set(0, 0.04, 0.06);
  const rackShelfHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.032, 0.22)), honeyOakMat);
  rackShelfHigh.position.set(0, 0.26, -0.10);
  [-0.41, 0.41].forEach((sx) => {
    const sidePost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, 0.54, 0.38)), walnutMat);
    sidePost.position.set(sx, 0.27, -0.02);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), brassMat);
    finial.position.set(sx, 0.56, -0.02);
    rackGroup.add(sidePost, finial);
  });
  const rackRailLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.82, 6)), brassMat);
  rackRailLow.rotation.z = Math.PI * 0.5;
  rackRailLow.position.set(0, 0.12, 0.18);
  const rackRailHigh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.82, 6)), brassMat);
  rackRailHigh.rotation.z = Math.PI * 0.5;
  rackRailHigh.position.set(0, 0.34, 0.0);
  rackGroup.add(rackShelfLow, rackShelfHigh, rackRailLow, rackRailHigh);
  apothecaryGroup.add(rackGroup);

  // 3. 3 种定制 LatheGeometry 琉璃魔晶瓶/细颈烧瓶阵（11 支发光试剂，零 PointLight）
  const vialProfileTeardrop = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.062, 0.045),
    new THREE.Vector2(0.056, 0.105),
    new THREE.Vector2(0.022, 0.165),
    new THREE.Vector2(0.018, 0.215),
    new THREE.Vector2(0.028, 0.232),
  ];
  const vialProfileFlask = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.068, 0.055),
    new THREE.Vector2(0.048, 0.115),
    new THREE.Vector2(0.017, 0.165),
    new THREE.Vector2(0.017, 0.235),
    new THREE.Vector2(0.026, 0.252),
  ];
  const vialProfileDecanter = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.036, 0.022),
    new THREE.Vector2(0.072, 0.082),
    new THREE.Vector2(0.066, 0.145),
    new THREE.Vector2(0.024, 0.195),
    new THREE.Vector2(0.034, 0.220),
  ];

  const vialGeos = [
    tracker.geo(new THREE.LatheGeometry(vialProfileTeardrop, 14)),
    tracker.geo(new THREE.LatheGeometry(vialProfileFlask, 14)),
    tracker.geo(new THREE.LatheGeometry(vialProfileDecanter, 14)),
  ];

  const potionVialSpecs = [
    // 上排 5 支（冰晶蓝 / 琥珀金 / 紫罗兰交替）
    { x: -0.30, y: 0.276, z: -0.10, shape: 0, col: 0x38bdf8, em: 0x0ea5e9, sc: 0.96 },
    { x: -0.15, y: 0.276, z: -0.10, shape: 1, col: 0xf59e0b, em: 0xd97706, sc: 1.02 },
    { x: 0.00, y: 0.276, z: -0.10, shape: 2, col: 0xa855f7, em: 0x9333ea, sc: 1.08 },
    { x: 0.15, y: 0.276, z: -0.10, shape: 0, col: 0x7dd3fc, em: 0x0284c7, sc: 0.94 },
    { x: 0.30, y: 0.276, z: -0.10, shape: 1, col: 0xfbbf24, em: 0xd97706, sc: 0.98 },
    // 下排 5 支
    { x: -0.31, y: 0.056, z: 0.06, shape: 1, col: 0xc084fc, em: 0x7e22ce, sc: 0.92 },
    { x: -0.16, y: 0.056, z: 0.06, shape: 0, col: 0x38bdf8, em: 0x0284c7, sc: 0.98 },
    { x: -0.01, y: 0.056, z: 0.06, shape: 2, col: 0xf59e0b, em: 0xb45309, sc: 0.95 },
    { x: 0.15, y: 0.056, z: 0.06, shape: 1, col: 0x67e8f9, em: 0x0891b2, sc: 1.00 },
    { x: 0.31, y: 0.056, z: 0.06, shape: 0, col: 0xa855f7, em: 0x7c3aed, sc: 0.92 },
    // 台面右前独立大号冰晶魔导试剂瓶
    { x: 0.36, y: 0.0, z: 0.25, shape: 2, col: 0x7dd3fc, em: 0x0ea5e9, sc: 1.18 },
  ];

  const neckRingGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.005, 6, 12));
  const corkStopGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.014, 0.032, 8));
  const crystalStopGeo = tracker.geo(new THREE.OctahedronGeometry(0.024, 0));

  for (let i = 0; i < potionVialSpecs.length; i++) {
    const vs = potionVialSpecs[i];
    const vg = new THREE.Group();
    vg.position.set(vs.x, vs.y, vs.z);
    vg.scale.setScalar(vs.sc);

    const liquidMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: vs.col,
      emissive: new THREE.Color(vs.em),
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.06,
    }));
    const liquidCore = new THREE.Mesh(vialGeos[vs.shape], liquidMat);
    liquidCore.scale.set(0.84, 0.78, 0.84);
    const outerGlass = new THREE.Mesh(vialGeos[vs.shape], glassShellMat);

    const neckRing = new THREE.Mesh(neckRingGeo, brassMat);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = vs.shape === 1 ? 0.22 : 0.195;

    const stopper = new THREE.Mesh(
      vs.shape === 2 ? crystalStopGeo : corkStopGeo,
      vs.shape === 2 ? liquidMat : corkMat
    );
    stopper.position.y = vs.shape === 1 ? 0.262 : 0.238;

    vg.add(liquidCore, outerGlass, neckRing, stopper);
    rackGroup.add(vg);
    elixirVialMats.push({ mat: liquidMat, phase: i * 0.65 });
  }

  // 4. 定制精密黄铜天平秤（左半台面：LatheGeometry 雕花立柱 + 平衡横梁 + 细链悬垂双铜盘 + 砝码盒）
  const scaleRoot = new THREE.Group();
  scaleRoot.position.set(-0.38, 0.816, 0.06);
  apothecaryGroup.add(scaleRoot);

  const scaleBaseProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.112, 0.022),
    new THREE.Vector2(0.082, 0.044),
    new THREE.Vector2(0.036, 0.072),
    new THREE.Vector2(0.022, 0.125),
    new THREE.Vector2(0.032, 0.175),
    new THREE.Vector2(0.018, 0.255),
    new THREE.Vector2(0.026, 0.345),
    new THREE.Vector2(0.014, 0.435),
    new THREE.Vector2(0.028, 0.468),
    new THREE.Vector2(0.002, 0.505),
  ];
  const scalePedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(scaleBaseProfile, 16)), brassMat);
  scalePedestal.castShadow = true;
  const scaleDialArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.006, 6, 16, Math.PI)), bronzeMat);
  scaleDialArc.position.set(0, 0.39, 0.018);
  scaleRoot.add(scalePedestal, scaleDialArc);

  // 可绕支点微幅摆动的平衡横梁与双铜秤盘
  const scaleBeamPivot = new THREE.Group();
  scaleBeamPivot.position.set(0, 0.438, 0);
  scaleRoot.add(scaleBeamPivot);

  const beamBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.018, 0.018)), brassMat);
  const pointerNeedle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.010, 0.088, 4)), bronzeMat);
  pointerNeedle.rotation.z = Math.PI;
  pointerNeedle.position.set(0, -0.045, 0.012);
  scaleBeamPivot.add(beamBar, pointerNeedle);

  const panProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.055, 0.004),
    new THREE.Vector2(0.088, 0.018),
    new THREE.Vector2(0.094, 0.028),
    new THREE.Vector2(0.084, 0.028),
  ];
  const panGeo = tracker.geo(new THREE.LatheGeometry(panProfile, 16));
  const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.003, 0.21, 5));

  const scalePanGroups = [];
  [-0.21, 0.21].forEach((sideX, idx) => {
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 6, 10)), brassMat);
    hook.position.set(sideX, -0.008, 0);
    scaleBeamPivot.add(hook);

    const panHang = new THREE.Group();
    panHang.position.set(sideX, -0.012, 0);
    // 3 根细斜链连接至秤盘边缘
    for (let c = 0; c < 3; c++) {
      const ang = (c / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(chainGeo, brassMat);
      chain.position.set(Math.cos(ang) * 0.040, -0.102, Math.sin(ang) * 0.040);
      chain.rotation.z = Math.cos(ang) * 0.36;
      chain.rotation.x = -Math.sin(ang) * 0.36;
      panHang.add(chain);
    }
    const panDish = new THREE.Mesh(panGeo, brassMat);
    panDish.position.y = -0.218;
    panHang.add(panDish);

    if (idx === 0) {
      // 左盘放一枚发光冰晶碎矿样本
      const sampleShardMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 0.95,
        roughness: 0.14,
      }));
      const shard = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), sampleShardMat);
      shard.scale.set(0.85, 1.35, 0.85);
      shard.position.set(0, -0.175, 0);
      panHang.add(shard);
      elixirVialMats.push({ mat: sampleShardMat, phase: 9.2 });
    } else {
      // 右盘放两枚标准黄铜砝码
      const wA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.034, 10)), bronzeMat);
      wA.position.set(-0.018, -0.190, 0.01);
      const wB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.024, 10)), brassMat);
      wB.position.set(0.022, -0.195, -0.01);
      panHang.add(wA, wB);
    }

    scaleBeamPivot.add(panHang);
    scalePanGroups.push(panHang);
  });

  // 砝码盒（天平右前方，敞开的胡桃木绒垫小盒内码放 5 枚渐变黄铜砝码）
  const weightBox = new THREE.Group();
  weightBox.position.set(-0.18, 0.816, 0.24);
  weightBox.rotation.y = 0.22;
  const wbBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.048, 0.11)), walnutMat);
  wbBase.position.y = 0.024;
  const wbVelvet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.21, 0.012, 0.085)), royalVelvetMat);
  wbVelvet.position.y = 0.048;
  const wbLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.016, 0.11)), walnutMat);
  wbLid.position.set(0, 0.095, -0.068);
  wbLid.rotation.x = -1.25;
  weightBox.add(wbBase, wbVelvet, wbLid);
  for (let w = 0; w < 5; w++) {
    const r = 0.016 - w * 0.0022;
    const h = 0.032 - w * 0.0038;
    const wt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r * 0.88, r, h, 8)), brassMat);
    wt.position.set(-0.08 + w * 0.04, 0.052 + h * 0.5, 0);
    weightBox.add(wt);
  }
  apothecaryGroup.add(weightBox);

  /* ==========================================================================
   * 【二】英雄道具组 B：异域香料编织筐群（x: -2.48, z: +2.22, ry: +0.24）
   *   5 只定制 LatheGeometry 编织藤筐与敞口麻袋 + 五色香料丘 + 手绘商行价目木插牌
   * ========================================================================== */
  const spiceGroup = new THREE.Group();
  spiceGroup.name = 'market_hero_spices';
  spiceGroup.position.set(-2.48, 0, 2.22);
  spiceGroup.rotation.y = 0.24;
  group.add(spiceGroup);

  spiceGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.38, d: 1.48, opacity: 0.45, shape: 'oval' })
  );

  // 低矮阶梯雪松木垫板（让后排筐微抬形成饱满高低节奏）
  const palletLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.08, 0.92)), walnutMat);
  palletLow.position.set(0, 0.04, 0);
  palletLow.receiveShadow = true;
  const palletStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.14, 0.46)), honeyOakMat);
  palletStep.position.set(0, 0.15, 0.22);
  palletStep.castShadow = true;
  palletStep.receiveShadow = true;
  spiceGroup.add(palletLow, palletStep);

  const rattanTex = createWovenRattanTex(THREE, tracker, '#a47644', '#6d4a23', '#cba06a');
  const burlapTex = createWovenRattanTex(THREE, tracker, '#b99d73', '#8a704c', '#d8c39e');
  const rattanMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: rattanTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: burlapTex,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.01,
    side: THREE.DoubleSide,
  }));

  // 定制 LatheGeometry 编织藤筐轮廓 & 敞口翻边麻袋轮廓
  const basketProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.20, 0.0),
    new THREE.Vector2(0.24, 0.12),
    new THREE.Vector2(0.27, 0.28),
    new THREE.Vector2(0.295, 0.36),
    new THREE.Vector2(0.265, 0.37),
    new THREE.Vector2(0.24, 0.32),
  ];
  const sackProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.25, 0.14),
    new THREE.Vector2(0.24, 0.29),
    new THREE.Vector2(0.28, 0.34),
    new THREE.Vector2(0.27, 0.39),
    new THREE.Vector2(0.23, 0.38),
  ];
  const moundProfile = [
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.20, 0.075),
    new THREE.Vector2(0.12, 0.145),
    new THREE.Vector2(0.04, 0.185),
    new THREE.Vector2(0.001, 0.195),
  ];

  const basketGeo = tracker.geo(new THREE.LatheGeometry(basketProfile, 18));
  const sackGeo = tracker.geo(new THREE.LatheGeometry(sackProfile, 18));
  const moundGeo = tracker.geo(new THREE.LatheGeometry(moundProfile, 16));
  const rimRopeGeo = tracker.geo(new THREE.TorusGeometry(0.275, 0.018, 6, 18));

  const spiceSpecs = [
    {
      x: -0.58, y: 0.08, z: -0.18, isSack: false, sc: 1.04, tiltX: -0.14,
      spiceCol: 0xe69d18, emHex: 0x3a2000,
      tag: { name: '番红花', origin: '南境商队新卸', price: '12 银 / 盎司', accentHex: '#b45309' },
      hasScoop: true,
    },
    {
      x: 0.00, y: 0.08, z: -0.22, isSack: true, sc: 1.00, tiltX: -0.16,
      spiceCol: 0xb91c1c, emHex: 0x2a0505,
      tag: { name: '赤椒粉', origin: '日晒红椒细研', price: '4 银 / 袋', accentHex: '#991b1b' },
      hasScoop: false,
    },
    {
      x: 0.58, y: 0.08, z: -0.16, isSack: false, sc: 1.02, tiltX: -0.12,
      spiceCol: 0x5cc0ec, emHex: 0x0c4a6e,
      tag: { name: '霜薄荷', origin: '北境极寒干叶', price: '6 银 / 盒', accentHex: '#1d4ed8' },
      hasScoop: false,
    },
    {
      x: -0.34, y: 0.22, z: 0.22, isSack: true, sc: 0.96, tiltX: -0.10,
      spiceCol: 0x2f6f3e, emHex: 0x06210c,
      tag: null,
      hasScoop: false,
    },
    {
      x: 0.34, y: 0.22, z: 0.22, isSack: false, sc: 0.96, tiltX: -0.10,
      spiceCol: 0x7c3f1d, emHex: 0x220c02,
      tag: null,
      hasScoop: true,
    },
  ];

  const priceTagPivots = [];
  for (let i = 0; i < spiceSpecs.length; i++) {
    const sp = spiceSpecs[i];
    const bg = new THREE.Group();
    bg.position.set(sp.x, sp.y, sp.z);
    bg.rotation.x = sp.tiltX;
    bg.scale.setScalar(sp.sc);

    const vessel = new THREE.Mesh(sp.isSack ? sackGeo : basketGeo, sp.isSack ? burlapMat : rattanMat);
    vessel.castShadow = true;
    vessel.receiveShadow = true;
    const rimRope = new THREE.Mesh(rimRopeGeo, sp.isSack ? walnutMat : honeyOakMat);
    rimRope.rotation.x = Math.PI * 0.5;
    rimRope.position.y = 0.35;

    const spiceMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: sp.spiceCol,
      emissive: new THREE.Color(sp.emHex),
      emissiveIntensity: sp.spiceCol === 0x5cc0ec ? 0.34 : 0.14,
      roughness: 0.90,
      metalness: 0.02,
    }));
    const mound = new THREE.Mesh(moundGeo, spiceMat);
    mound.position.y = 0.30;
    bg.add(vessel, rimRope, mound);

    // 试香小木勺斜插香料丘
    if (sp.hasScoop) {
      const scoop = new THREE.Group();
      scoop.position.set(0.06, 0.44, 0.04);
      scoop.rotation.set(0.28, 0.35, -0.58);
      const handle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.013, 0.22, 6)), honeyOakMat);
      handle.position.y = 0.08;
      const bowl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 6, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)), honeyOakMat);
      bowl.position.y = -0.02;
      scoop.add(handle, bowl);
      bg.add(scoop);
    }

    // 手绘商行价目木插牌
    if (sp.tag) {
      const tagPivot = new THREE.Group();
      tagPivot.position.set(0, 0.44, 0.14);
      tagPivot.rotation.y = Math.PI; // 面向广场与镜头（南侧筐朝向内侧，双面展示）
      const stake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.24, 0.014)), walnutMat);
      stake.position.y = 0.06;
      const plaqueBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.18, 0.018)), walnutMat);
      plaqueBack.position.y = 0.19;
      const tagTex = createSpicePriceTagTex(THREE, tracker, sp.tag);
      const tagFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: tagTex,
        roughness: 0.62,
        metalness: 0.04,
      }));
      const faceF = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.26, 0.16)), tagFaceMat);
      faceF.position.set(0, 0.19, 0.011);
      const faceB = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.26, 0.16)), tagFaceMat);
      faceB.rotation.y = Math.PI;
      faceB.position.set(0, 0.19, -0.011);
      tagPivot.add(stake, plaqueBack, faceF, faceB);
      bg.add(tagPivot);
      priceTagPivots.push({ pivot: tagPivot, phase: i * 1.3 });
    }

    spiceGroup.add(bg);
  }

  /* ==========================================================================
   * 【三】英雄道具组 C：羊皮卷轴与炼金典籍摊 + 王都商行徽章画架（x: +3.15, z: +2.38）
   *   低矮开放式胡桃木长摊桌（y=0.78，俯瞰视界极佳，零遮挡中景商廊与凯旋拱门）
   * ========================================================================== */
  const scrollTableGroup = new THREE.Group();
  scrollTableGroup.name = 'market_hero_scroll_stall';
  scrollTableGroup.position.set(3.15, 0, 2.38);
  scrollTableGroup.rotation.y = -0.26;
  group.add(scrollTableGroup);

  scrollTableGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.15, d: 1.24, opacity: 0.45, shape: 'rect' })
  );

  // 1. 实木雕花四腿长摊桌 + 皇家蓝金边绒布桌旗
  const stTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.065, 0.84)), honeyOakMat);
  stTop.position.set(0, 0.76, 0);
  stTop.castShadow = true;
  stTop.receiveShadow = true;
  const stApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.10, 0.72)), walnutMat);
  stApron.position.set(0, 0.68, 0);
  const stRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.016, 0.90)), royalVelvetMat);
  stRunner.position.set(0, 0.798, 0);
  const stRunnerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.010, 0.86)), brassMat);
  stRunnerTrim.position.set(0, 0.794, 0);
  scrollTableGroup.add(stTop, stApron, stRunner, stRunnerTrim);

  // 四根车床旋木桌腿与下层横撑置物板
  const tableLegGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 0.74, 8));
  [[-0.76, -0.32], [0.76, -0.32], [-0.76, 0.32], [0.76, 0.32]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tableLegGeo, walnutMat);
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = true;
    const brassFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.048, 0.06, 8)), brassMat);
    brassFoot.position.set(lx, 0.03, lz);
    scrollTableGroup.add(leg, brassFoot);
  });
  const lowerRack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.04, 0.56)), walnutMat);
  lowerRack.position.set(0, 0.22, 0);
  scrollTableGroup.add(lowerRack);

  // 2. 束金带蜡封羊皮卷轴架（9 卷错落堆叠羊皮卷 + 丝带火漆）
  const scrollRack = new THREE.Group();
  scrollRack.position.set(-0.50, 0.795, 0.02);
  const cradleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.036, 0.44)), walnutMat);
  cradleBase.position.y = 0.018;
  [-0.25, 0.25].forEach((cx) => {
    const side = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.20, 0.42)), walnutMat);
    side.position.set(cx, 0.11, 0);
    scrollRack.add(side);
  });
  scrollRack.add(cradleBase);

  const scrollTubeGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, 0.46, 10));
  const scrollBandGeo = tracker.geo(new THREE.CylinderGeometry(0.037, 0.037, 0.045, 10));
  const waxDiscGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10));
  const scrollStackCoords = [
    [-0.14, 0.068, 0.0], [-0.045, 0.068, 0.01], [0.05, 0.068, -0.01], [0.145, 0.068, 0.0],
    [-0.095, 0.132, 0.0], [0.0, 0.132, 0.01], [0.095, 0.132, -0.01],
    [-0.045, 0.194, 0.0], [0.05, 0.194, 0.0],
  ];
  for (let i = 0; i < scrollStackCoords.length; i++) {
    const [sx, sy, sz] = scrollStackCoords[i];
    const scr = new THREE.Mesh(scrollTubeGeo, parchmentMat);
    scr.rotation.x = Math.PI * 0.5;
    scr.position.set(sx, sy, sz);
    const band = new THREE.Mesh(scrollBandGeo, i % 2 === 0 ? brassMat : royalVelvetMat);
    scr.add(band);
    const seal = new THREE.Mesh(waxDiscGeo, i % 3 === 0 ? royalVelvetMat : waxRedMat);
    seal.rotation.z = Math.PI * 0.5;
    seal.position.set(0.036, 0, 0);
    scr.add(seal);
    scrollRack.add(scr);
  }
  scrollTableGroup.add(scrollRack);

  // 3. 摊开的《王都魔导材料旬报》羊皮卷 + 黄铜镇纸 + 墨水瓶鹅毛笔
  const ledgerTex = createScrollLedgerTex(THREE, tracker);
  const ledgerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ledgerTex,
    emissiveMap: ledgerTex,
    emissive: new THREE.Color(0xffe8b0),
    emissiveIntensity: 0.12,
    roughness: 0.74,
  }));
  const openLedger = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.46, 0.32)), ledgerMat);
  openLedger.rotation.x = -Math.PI * 0.5;
  openLedger.position.set(0.06, 0.812, 0.04);
  const ledgerRollL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.33, 8)), parchmentMat);
  ledgerRollL.rotation.x = Math.PI * 0.5;
  ledgerRollL.position.set(-0.17, 0.822, 0.04);
  const ledgerRollR = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.33, 8)), parchmentMat);
  ledgerRollR.rotation.x = Math.PI * 0.5;
  ledgerRollR.position.set(0.29, 0.822, 0.04);
  scrollTableGroup.add(openLedger, ledgerRollL, ledgerRollR);

  // 4. H.createDetailedBookstack（魔导材料图鉴与精装典籍，带动态铜书签）
  const ledgerBookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 29,
    withShadow: true,
  });
  ledgerBookstack.position.set(0.56, 0.80, -0.02);
  ledgerBookstack.rotation.y = -0.35;
  scrollTableGroup.add(ledgerBookstack);

  // 5. 王都商行徽章与材料名录木展架（x: +4.55, z: +2.45，内嵌 H.createOrnateFramePainting + 名录展牌）
  const guildEaselGroup = new THREE.Group();
  guildEaselGroup.name = 'market_guild_easel';
  guildEaselGroup.position.set(4.58, 0, 2.48);
  guildEaselGroup.rotation.y = Math.PI - 0.38;
  group.add(guildEaselGroup);

  guildEaselGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.48, d: 0.92, opacity: 0.42, shape: 'rect' })
  );

  // 双面稳固 A 字胡桃木展架（正反面均可观赏，hero 与广场视角均饱满精美）
  [-0.56, 0.56].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 1.82, 0.075)), walnutMat);
    post.position.set(px, 0.91, 0);
    post.castShadow = true;
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.32)), porcelainMat);
    plinth.position.set(px, 0.07, 0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), brassMat);
    finial.position.set(px, 1.88, 0);
    guildEaselGroup.add(post, plinth, finial);
  });
  const easelBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 1.12, 0.055)), walnutMat);
  easelBack.position.set(0, 1.16, 0);
  const easelLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.06, 0.16)), honeyOakMat);
  easelLedge.position.set(0, 0.58, 0);
  const easelCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.08, 0.18)), walnutMat);
  easelCap.position.set(0, 1.76, 0);
  guildEaselGroup.add(easelBack, easelLedge, easelCap);

  // 正面（朝向广场与步行路线）：H.createOrnateFramePainting 商行典雅静物展画（零 PointLight）
  const guildPainting = H.createOrnateFramePainting(tracker, {
    width: 0.98,
    height: 0.88,
    frameWidth: 0.075,
    subject: 'stilllife',
    seed: 19,
    frameColor: 0xe2be68,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  guildPainting.position.set(0, 1.16, 0.042);
  guildEaselGroup.add(guildPainting);

  // 背面（朝向 hero 镜头方向）：手绘《王都中央商行 · 认证名录》雕花木展牌
  const plaqueTex = createGuildRegistryPlaqueTex(THREE, tracker);
  const plaqueFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 1.04, 0.032)), brassMat);
  plaqueFrame.position.set(0, 1.16, -0.040);
  const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissiveMap: plaqueTex,
    emissive: new THREE.Color(0xffe7aa),
    emissiveIntensity: 0.10,
    roughness: 0.66,
  }));
  const plaquePlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.84, 0.96)), plaqueMat);
  plaquePlane.rotation.y = Math.PI;
  plaquePlane.position.set(0, 1.16, -0.058);
  guildEaselGroup.add(plaqueFrame, plaquePlane);

  /* ==========================================================================
   * 【四】4 盏市集车床雕花灯柱（withLight: false + 暖金地面光晕池）+ 街角雪瓷花槽与东段市集点缀
   * ========================================================================== */

  const carvedLanternSpecs = [
    { x: 1.56, z: -2.42, style: 'curved', height: 2.86, ry: -0.25, tag: 'apothecary' },
    { x: -3.72, z: 2.68, style: 'curved', height: 2.86, ry: 0.42, tag: 'spices' },
    { x: 5.38, z: 2.68, style: 'curved', height: 2.86, ry: Math.PI - 0.35, tag: 'scrolls' },
    { x: -13.95, z: 2.75, style: 'standing', height: 3.15, ry: 0.0, tag: 'west' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.32, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < carvedLanternSpecs.length; i++) {
    const spec = carvedLanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffca6e,
      ironColor: 0x1c2330,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffd07a,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.54 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.54 : 0;
    pool.position.set(spec.x + ox, 0.015, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: i * 1.48, tag: spec.tag });
  }

  // 3 座街角雪瓷镶金花槽（H.createLayeredFoliageCluster flowerbed + vine，全员接触阴影）
  function addPorcelainPlanterTrough(x, z, ry, style, vineStyle, seed) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.rotation.y = ry;

    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.34, 0.44)), porcelainMat);
    base.position.y = 0.17;
    base.castShadow = true;
    base.receiveShadow = true;
    const rim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.055, 0.52)), porcelainMat);
    rim.position.y = 0.36;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.032, 0.47)), brassMat);
    goldBand.position.y = 0.20;
    const soil = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.28, 0.05, 0.36)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f2218, roughness: 0.95 }))
    );
    soil.position.y = 0.34;

    const flowers = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style,
      width: 1.34,
      height: 0.64,
      depth: 0.48,
      layers: 7,
      seed,
      swayAmp: 0.044,
      withShadow: false,
    });
    flowers.position.set(0, 0.35, 0);

    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyle,
      width: 1.12,
      height: 0.46,
      depth: 0.16,
      layers: 4,
      seed: seed + 11,
      swayAmp: 0.052,
      withShadow: false,
    });
    vine.position.set(0, 0.38, -0.24);

    pg.add(
      base,
      rim,
      goldBand,
      soil,
      flowers,
      vine,
      H.createContactShadowDecal(tracker, { w: 1.66, d: 0.72, opacity: 0.40, shape: 'rect' })
    );
    foliageItems.push(flowers, vine);
    group.add(pg);
  }

  addPorcelainPlanterTrough(-5.85, 2.58, 0.08, 'frostBloom', 'wisteria', 81);
  addPorcelainPlanterTrough(8.65, 2.58, -0.06, 'rose', 'ivy', 97);
  addPorcelainPlanterTrough(-15.75, 2.58, 0.05, 'rose', 'wisteria', 113);

  // 东段商道补充生活小景（香料麻袋与绑带卷轴货箱，丰满东行视野）
  const eastCrateVignette = new THREE.Group();
  eastCrateVignette.position.set(15.35, 0, 2.52);
  eastCrateVignette.rotation.y = -0.18;
  const ecBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.44, 0.54)), walnutMat);
  ecBox.position.y = 0.22;
  ecBox.castShadow = true;
  const ecSack = new THREE.Mesh(sackGeo, burlapMat);
  ecSack.position.set(0.62, 0.0, 0.04);
  ecSack.scale.setScalar(0.92);
  const ecSpice = new THREE.Mesh(
    moundGeo,
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe69d18, roughness: 0.90 }))
  );
  ecSpice.position.set(0.62, 0.28, 0.04);
  ecSpice.scale.setScalar(0.92);
  const ecScroll = new THREE.Mesh(scrollTubeGeo, parchmentMat);
  ecScroll.rotation.z = Math.PI * 0.5;
  ecScroll.position.set(0, 0.48, 0);
  eastCrateVignette.add(
    ecBox,
    ecSack,
    ecSpice,
    ecScroll,
    H.createContactShadowDecal(tracker, { w: 1.68, d: 0.88, opacity: 0.40, shape: 'oval' })
  );
  group.add(eastCrateVignette);

  /* ==========================================================================
   * 【五】路面散落细节（H.createGroundScatterCluster：羊皮报价单、鹅卵石、落瓣、秋叶）
   * ========================================================================== */
  const scatterSpecs = [
    // 羊皮报价单与便笺：卷轴摊与商会告示栏干爽石砖旁
    { x: 2.95, z: 1.82, opts: { type: 'papers', count: 6, radius: 1.05, scale: 0.88, color: 0x1658eb, y: 0.024, seed: 501 } },
    { x: 14.35, z: -1.68, opts: { type: 'papers', count: 5, radius: 0.95, scale: 0.84, color: 0x991b1b, y: 0.024, seed: 502 } },
    // 细碎鹅卵石：沿南侧道牙与北侧台基石缝自然过渡
    { x: -8.6, z: 2.94, opts: { type: 'pebbles', count: 26, width: 10.8, depth: 0.46, scale: 0.78, color: 0x707e96, seed: 511 } },
    { x: 0.2, z: 2.96, opts: { type: 'pebbles', count: 22, width: 8.6, depth: 0.42, scale: 0.76, color: 0x6c7a91, seed: 512 } },
    { x: 9.4, z: 2.94, opts: { type: 'pebbles', count: 26, width: 10.8, depth: 0.46, scale: 0.78, color: 0x707e96, seed: 513 } },
    // 落瓣：星辉喷泉边、香料筐与街角花槽周围
    { x: -3.75, z: -1.78, opts: { type: 'petals', count: 22, radius: 1.55, scale: 0.96, seed: 521 } },
    { x: -2.42, z: 1.72, opts: { type: 'petals', count: 20, width: 2.4, depth: 1.2, scale: 0.94, seed: 522 } },
    // 卷边红枫秋叶：东侧红枫树下与南侧长街边缘
    { x: 6.15, z: -2.05, opts: { type: 'leaves', count: 22, radius: 2.15, scale: 0.92, seed: 531 } },
    { x: -0.15, z: 2.52, opts: { type: 'leaves', count: 16, width: 7.8, depth: 0.95, scale: 0.86, seed: 532 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【六】R8 新增 3 处贴合原著王都采买日常的克制轻小说 [E] 微交互
   *   均严格避开既有 4 出口 + 5 交互 + 诺艾尔 NPC + 默认出生点（最近距离 >= 2.44m）
   * ========================================================================== */
  const fxState = {
    apothecaryTimer: 0,
    apothecaryTotal: 4.0,
    apothecaryIdx: 0,

    spiceTimer: 0,
    spiceTotal: 3.8,
    spiceIdx: 0,

    scrollTimer: 0,
    scrollTotal: 4.0,
    scrollIdx: 0,
  };

  const apothecaryLines = [
    '「三阶冰晶溶露，市价十二银币」。瓶壁透出干净的浅蓝色微光，纯度倒还扎实——至少比公爵府外头那几家专宰贵族的药铺实在多了。',
    '黄铜天平的指针晃了两下才停稳。右盘压着半钱重的星砂砝码，左盘那枚碎冰晶在晨光里折射出细碎蓝斑，拿来校对基础魔导具正合手。',
    '木盒里整整齐齐码着五枚铜砝码，边角已被掌柜摸得发亮。做正经生意的摊主通常会在秤盘底下擦得很干净，这家大概可以记进采买清单里。',
    '紫罗兰色的安神剂闻着带一点冷松香。若是装两小瓶带回圣阿斯拉宿舍，夜里看书困了滴在手帕上……算了，还是早点睡觉比较划算。',
  ];

  const spiceLines = [
    '编织藤筐里堆得冒尖的番红花和赤椒在清晨微风里送来一阵辛香。插牌上写着「南境商队昨夜新卸」，字迹歪歪斜斜，倒挺有市井气。',
    '最靠边那筐浅蓝色的干叶标着「北境霜薄荷」。凑近一闻，凉意顺着鼻尖直冲脑门——用来配热红茶或者醒神点心，比学院的苦药水讨喜多了。',
    '木勺斜插在肉桂与星茴之间，掌柜给路过的女仆抓了一小撮试香。……悄悄买半袋霜薄荷和月桂叶寄回威斯特利亚，厨房大概会高兴吧。',
    '麻袋口卷得很仔细，生怕清晨的水汽打湿香料。王都的早市总是这样，还没到正午，半条街便已经飘满各色干草与暖香。',
  ];

  const scrollLines = [
    '摊桌上摊着一份刚盖过火漆的《王都魔导材料旬报》，冰系导魔银丝的价格比上月回落了两成。抄在随身笔记里，往后采购省得被人糊弄。',
    '卷轴架里束着金带的羊皮卷码得齐齐整整，大多是基础法阵抄本与防潮符纸。比起学院藏书馆那些大部头，市集上的实用笔记反而更接地气。',
    '翻开压在最上头的图鉴，扉页夹着一枚细铜书签，页边密密麻麻记着各家工坊的成色评语——前一位翻书的客人，多半也是个精打细算的行家。',
    '旁边的画架挂着王都商行的静物陈列牌，下方手写着今日收货品类。逛完市场顺路去东头圣阿斯拉正门看看，时间应当刚好。',
  ];

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropMarker(2.55, -1.30, 0x7dd3fc);
  addPropMarker(-2.45, 1.55, 0xf59e0b);
  addPropMarker(3.10, 1.55, 0xe5c16b);

  const interactables = [
    {
      id: 'market_potion_scale',
      label: '端详魔晶药剂瓶架与黄铜天平秤',
      prompt: '按 [E] 细看魔晶试剂瓶与黄铜天平秤',
      x: 2.55,
      z: -1.30,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.apothecaryTimer = fxState.apothecaryTotal;
        if (typeof playSfx === 'function') playSfx('crystal');
        scheduleEvent(0.24, () => {
          if (typeof playSfx === 'function') playSfx('chime');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.8, x: 2.48, y: 1.55, z: -2.15 });
        }
        const msg = apothecaryLines[fxState.apothecaryIdx % apothecaryLines.length];
        fxState.apothecaryIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'market_exotic_spices',
      label: '细闻异域香料编织筐',
      prompt: '按 [E] 俯身闻一闻异域香料筐与霜薄荷',
      x: -2.45,
      z: 1.55,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.spiceTimer = fxState.spiceTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        scheduleEvent(0.22, () => {
          if (typeof playSfx === 'function') playSfx('chime');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfbbf24, intensity: 3.4, x: -2.48, y: 1.15, z: 2.22 });
        }
        const msg = spiceLines[fxState.spiceIdx % spiceLines.length];
        fxState.spiceIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'market_scroll_ledger',
      label: '翻阅羊皮卷轴与魔导材料名录',
      prompt: '按 [E] 翻看束带羊皮卷轴与商行材料名录',
      x: 3.10,
      z: 1.55,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.scrollTimer = fxState.scrollTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 3.15, y: 1.45, z: 2.38 });
        }
        const msg = scrollLines[fxState.scrollIdx % scrollLines.length];
        fxState.scrollIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【七】零 GC 每帧动态更新与资源清理
   * ========================================================================== */
  const flutterEnv = {
    windStrength: 0.3,
    rainIntensity: 0,
    duskFactor: 0,
    nightFactor: 0,
    sunFactor: 0,
    fogDensity: 0,
    lightningFlash: 0,
  };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 3 处交互视觉反馈衰减
    let apoBoost = 0;
    if (fxState.apothecaryTimer > 0) {
      fxState.apothecaryTimer = Math.max(0, fxState.apothecaryTimer - safeDt);
      apoBoost = Math.sin((1 - fxState.apothecaryTimer / fxState.apothecaryTotal) * Math.PI);
    }
    let spiceBoost = 0;
    if (fxState.spiceTimer > 0) {
      fxState.spiceTimer = Math.max(0, fxState.spiceTimer - safeDt);
      spiceBoost = Math.sin((1 - fxState.spiceTimer / fxState.spiceTotal) * Math.PI);
    }
    let scrollBoost = 0;
    if (fxState.scrollTimer > 0) {
      fxState.scrollTimer = Math.max(0, fxState.scrollTimer - safeDt);
      scrollBoost = Math.sin((1 - fxState.scrollTimer / fxState.scrollTotal) * Math.PI);
    }

    // 3. 雨天露天木面湿润高光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(rainBaseRough[i], rainBaseRough[i] * 0.46, rain);
    }

    // 4. 黄铜天平秤细腻摇摆（交互时轻快倾斜校平）与 11 支琉璃魔晶瓶呼吸脉动
    const scaleTilt = Math.sin(elapsed * 1.45) * (0.045 + wind * 0.04)
      + Math.sin(elapsed * 6.4) * 0.16 * apoBoost;
    scaleBeamPivot.rotation.z = scaleTilt;
    for (let i = 0; i < scalePanGroups.length; i++) {
      scalePanGroups[i].rotation.z = -scaleTilt;
    }

    const nightWarm = 0.28 + dusk * 0.68 + night * 1.05;
    for (let i = 0; i < elixirVialMats.length; i++) {
      const ev = elixirVialMats[i];
      ev.mat.emissiveIntensity = 0.58 + nightWarm * 0.58 + apoBoost * 1.15
        + 0.16 * Math.sin(elapsed * 2.8 + ev.phase);
    }

    // 5. 香料价目木插牌微风轻晃 & 羊皮卷旬报/商行展牌柔和亮起
    for (let i = 0; i < priceTagPivots.length; i++) {
      const tp = priceTagPivots[i];
      tp.pivot.rotation.z = Math.sin(elapsed * (2.0 + wind * 2.2) + tp.phase) * (0.025 + wind * 0.04)
        + Math.sin(elapsed * 9.0 + tp.phase) * 0.08 * spiceBoost;
    }
    ledgerMat.emissiveIntensity = 0.10 + nightWarm * 0.18 + scrollBoost * 0.55;
    plaqueMat.emissiveIntensity = 0.08 + nightWarm * 0.16 + scrollBoost * 0.45;
    ledgerBookstack.update(elapsed);
    guildPainting.update(elapsed, safeEnv);
    if (guildPainting.lampMat && scrollBoost > 0.02) {
      guildPainting.lampMat.emissiveIntensity += scrollBoost * 1.45;
    }

    // 6. 4 盏车床雕花市集灯柱烛芯呼吸 + 地面暖金光晕池
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'apothecary'
        ? apoBoost
        : cl.tag === 'spices'
          ? spiceBoost
          : cl.tag === 'scrolls'
            ? scrollBoost
            : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.58,
        (0.11 + nightWarm * 0.16 + rain * 0.11 + tagBoost * 0.20) * breath
      );
    }

    // 7. 雪瓷花槽与路面散落细节微风响应（零 GC 复用 flutterEnv）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = (apoBoost > 0.05 || spiceBoost > 0.05 || scrollBoost > 0.05)
      ? Math.max(wind, 0.56)
      : wind;
    flutterEnv.rainIntensity = rain;
    flutterEnv.duskFactor = dusk;
    flutterEnv.nightFactor = night;
    flutterEnv.sunFactor = safeEnv.sunFactor || 0;
    flutterEnv.fogDensity = safeEnv.fogDensity || 0;
    flutterEnv.lightningFlash = safeEnv.lightningFlash || 0;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 8. 地面微交互光符脉动
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    elixirVialMats.length = 0;
    priceTagPivots.length = 0;
    carvedLanterns.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
