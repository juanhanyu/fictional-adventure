/**
 * js/world3d/layers/garden/props.js
 * 公爵府 · 雪瓷玫瑰花园（garden）— 英雄级细致物品景与原著轻小说微交互层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC、无 DOM 安全退化铁律：
 *   1. 英雄道具景 A · 三姐妹午后红茶案（x=2.15, z=2.28）：
 *      - 定制 LatheGeometry 巴洛克铸铁花腿雪瓷圆桌 + 手绘雪瓷六瓣霜花蕾丝桌布贴图
 *      - H.createTeaServiceSet（3 只雪瓷茶杯、三层点心架、单调递增时钟袅袅热气）
 *      - 3 把巴洛克白漆锻铁软垫花园茶椅 + 配套雪瓷边几 & H.createDetailedBookstack（植物图鉴与手写茶会笔记）
 *   2. 英雄道具景 B · 花园写生画架组（x=-1.55, z=2.36）：
 *      - 定制胡桃木三脚写生画架 + H.createOrnateFramePainting 雕金外框 + 手绘《雪瓷玫瑰园未完成水彩》CanvasTexture
 *      - 写生矮木凳 + 手绘 8 色木调色盘 + 3 只玻璃颜料瓶、细头水彩画笔与雪瓷洗笔水杯
 *   3. 英雄道具景 C · 喷泉侧边园艺器物、水面漂浮花瓣、东侧霜玫瑰花钵与 4 盏车床花灯：
 *      - 定制 LatheGeometry 锻铜长嘴莲蓬浇花壶 + 釉面雪瓷蓝金花盆 + 园艺工具箱（修枝剪、麻绳、素陶盆）
 *      - 喷泉池面 28 片缓缓绕流旋转的雪白/绯红漂浮玫瑰花瓣（InstancedMesh）
 *      - 4 盏 H.createCarvedLanternPost({ withLight: false }) + 地面暖琥珀反光晕贴花
 *   4. 次级微细节（H.createLayeredFoliageCluster 霜白/酒红花丛 + H.createGroundScatterCluster 落瓣、晨霜雪粒、碎石、速写稿纸）
 *   5. 3 处克制典雅西幻轻小说质感 [E] 微交互（与 garden.js 4 交互、6 出口、NPC 爱丽丝零重叠）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 1. 定制手绘雪瓷绣花蕾丝桌布 CanvasTexture（含维斯特利亚六瓣霜花暗纹与淡金细绣边） */
function createLaceTableclothTex(THREE, tracker) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 象牙雪瓷蕾丝亚麻底色
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, sz * 0.52);
  bg.addColorStop(0.0, '#fbfdff');
  bg.addColorStop(0.68, '#f0f5fc');
  bg.addColorStop(1.0, '#dfe9f6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 细腻经纬织纹
  ctx.strokeStyle = 'rgba(148, 178, 214, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i < sz; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i, sz);
    ctx.moveTo(0, i); ctx.lineTo(sz, i);
    ctx.stroke();
  }

  // 同心淡金与冰蓝刺绣花环
  ctx.strokeStyle = 'rgba(216, 178, 92, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(cx, cy, 216, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = 'rgba(37, 99, 235, 0.34)';
  ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.arc(cx, cy, 198, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.stroke();

  // 24 瓣欧式扇贝蕾丝边饰
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const bx = cx + Math.cos(a) * 230;
    const by = cy + Math.sin(a) * 230;
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 中央六瓣冰晶雪莲刺绣暗纹
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.28)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(18, -58, 0, -104);
    ctx.quadraticCurveTo(-18, -58, 0, -18);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 2. 定制手绘《未完成的雪瓷玫瑰园水彩》CanvasTexture（用于花园写生画架） */
function createGardenWatercolorTex(THREE, tracker) {
  const w = 512;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润冷压水彩纸底色
  ctx.fillStyle = '#f8f4ea';
  ctx.fillRect(0, 0, w, h);

  // 1. 清晨水彩天光与淡蓝/暖金晕染（右上保留少量水彩纸留白）
  const sky = ctx.createLinearGradient(0, 0, w, h * 0.56);
  sky.addColorStop(0.0, 'rgba(125, 185, 245, 0.72)');
  sky.addColorStop(0.45, 'rgba(186, 224, 255, 0.58)');
  sky.addColorStop(0.82, 'rgba(255, 234, 190, 0.45)');
  sky.addColorStop(1.0, 'rgba(248, 244, 234, 0.12)');
  ctx.fillStyle = sky;
  ctx.fillRect(16, 16, w - 32, h * 0.52);

  // 左侧淡金朝阳水彩晕斑
  const sun = ctx.createRadialGradient(108, 108, 6, 108, 108, 92);
  sun.addColorStop(0, 'rgba(255, 244, 198, 0.92)');
  sun.addColorStop(0.5, 'rgba(255, 219, 152, 0.40)');
  sun.addColorStop(1, 'rgba(255, 219, 152, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath(); ctx.arc(108, 108, 92, 0, Math.PI * 2); ctx.fill();

  // 2. 远景覆雪山峦与巴洛克皇家蓝尖顶庄园轮廓
  ctx.fillStyle = 'rgba(142, 178, 224, 0.52)';
  ctx.beginPath();
  ctx.moveTo(16, 198);
  ctx.quadraticCurveTo(118, 128, 224, 172);
  ctx.quadraticCurveTo(335, 118, 496, 168);
  ctx.lineTo(496, 212);
  ctx.lineTo(16, 212);
  ctx.closePath();
  ctx.fill();

  // 皇家蓝尖顶与雪瓷庄园剪影
  ctx.fillStyle = 'rgba(235, 242, 252, 0.88)';
  ctx.fillRect(284, 128, 146, 66);
  ctx.fillStyle = 'rgba(30, 68, 156, 0.78)';
  const spires = [[304, 128, 18, 42], [356, 124, 26, 66], [408, 128, 18, 44]];
  spires.forEach(([sx, sy, sw, sh]) => {
    ctx.beginPath();
    ctx.moveTo(sx - sw, sy);
    ctx.lineTo(sx, sy - sh);
    ctx.lineTo(sx + sw, sy);
    ctx.closePath();
    ctx.fill();
  });

  // 3. 中景绿意草坪与三层雪瓷喷泉水彩主体
  const lawn = ctx.createLinearGradient(0, 200, 0, h - 16);
  lawn.addColorStop(0, 'rgba(98, 154, 116, 0.56)');
  lawn.addColorStop(0.65, 'rgba(134, 182, 142, 0.34)');
  lawn.addColorStop(1, 'rgba(248, 244, 234, 0.05)');
  ctx.fillStyle = lawn;
  ctx.fillRect(16, 198, w - 32, h - 214);

  // 喷泉水池与三层雪瓷水盘
  ctx.fillStyle = 'rgba(104, 178, 240, 0.65)';
  ctx.beginPath(); ctx.ellipse(252, 266, 98, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(214, 228, 246, 0.92)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(252, 266, 102, 28, 0, 0, Math.PI * 2); ctx.stroke();

  ctx.fillStyle = 'rgba(242, 247, 255, 0.92)';
  ctx.fillRect(244, 182, 16, 84);
  ctx.beginPath(); ctx.ellipse(252, 236, 44, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(252, 206, 28, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(252, 184, 16, 5, 0, 0, Math.PI * 2); ctx.fill();

  // 喷泉抛物线水丝（冰蓝水彩轻笔）
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
  ctx.lineWidth = 2.2;
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.moveTo(252, 182);
    ctx.quadraticCurveTo(252 + s * 32, 164, 252 + s * 42, 234);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(252 + s * 36, 236);
    ctx.quadraticCurveTo(252 + s * 68, 224, 252 + s * 82, 266);
    ctx.stroke();
  });

  // 4. 左右前景雪白与酒红玫瑰水彩点染
  const roseDots = [
    [68, 286, 16, 'rgba(190, 24, 60, 0.62)'],
    [96, 274, 13, 'rgba(252, 250, 255, 0.85)'],
    [118, 298, 14, 'rgba(212, 56, 92, 0.56)'],
    [76, 314, 12, 'rgba(248, 252, 255, 0.82)'],
    [146, 316, 11, 'rgba(147, 197, 253, 0.64)'],
  ];
  roseDots.forEach(([rx, ry, rr, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
  });

  // 5. 右下角故意留白 + 细腻铅笔起稿线（表现「尚未画完的花园写生」）
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(356, 312); ctx.quadraticCurveTo(408, 246, 464, 312);
  ctx.moveTo(372, 312); ctx.quadraticCurveTo(412, 266, 452, 312);
  ctx.stroke();
  ctx.setLineDash([]);

  // 纸缘轻微水彩测试色标
  ctx.fillStyle = 'rgba(22, 88, 235, 0.35)';
  ctx.fillRect(436, 344, 18, 10);
  ctx.fillStyle = 'rgba(190, 24, 60, 0.38)';
  ctx.fillRect(458, 344, 18, 10);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 手绘椭圆胡桃木调色盘 CanvasTexture（8 色颜料与调色晕染） */
function createWatercolorPaletteTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, sz, sz);
  grad.addColorStop(0, '#9a6b43');
  grad.addColorStop(0.5, '#7e5331');
  grad.addColorStop(1, '#613c20');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 柔和木纹
  ctx.strokeStyle = 'rgba(42, 22, 10, 0.20)';
  ctx.lineWidth = 2;
  for (let y = 10; y < sz; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(sz * 0.5, y + Math.sin(y * 0.1) * 8, sz, y);
    ctx.stroke();
  }

  // 8 块环状水彩颜料色块
  const paints = ['#1e40af', '#60a5fa', '#f8fafc', '#be123c', '#fda4af', '#e8c776', '#2e6f40', '#8b5e3c'];
  for (let i = 0; i < paints.length; i++) {
    const a = -0.35 + (i / (paints.length - 1)) * Math.PI * 1.45;
    const px = 128 + Math.cos(a) * 82;
    const py = 128 + Math.sin(a) * 76;
    ctx.fillStyle = paints[i];
    ctx.beginPath();
    ctx.ellipse(px, py, 16, 12, a, 0, Math.PI * 2);
    ctx.fill();
  }

  // 中央冰蓝淡彩调色晕痕
  const mix = ctx.createRadialGradient(132, 134, 4, 132, 134, 42);
  mix.addColorStop(0, 'rgba(186, 230, 253, 0.62)');
  mix.addColorStop(0.65, 'rgba(147, 197, 253, 0.25)');
  mix.addColorStop(1, 'rgba(147, 197, 253, 0)');
  ctx.fillStyle = mix;
  ctx.beginPath(); ctx.arc(132, 134, 42, 0, Math.PI * 2); ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 公爵府雪瓷玫瑰花园核心道具与微交互增强入口
 */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {}, interactables: [] };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'garden_props_layer';
  const rng = makeSeededRng(20260711);

  // 主石板步道顶面 y = 0.04（BoxGeometry(47.2, 0.12, 4.9) @ y=-0.02）
  const PATH_Y = 0.04;
  // 喷泉星芒圆台顶面 y = 0.055（CylinderGeometry(..., 0.09) @ y=0.01）
  const PLAZA_Y = 0.055;

  // 安全延迟事件队列（由 update 驱动，dispose 清空）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁将 worldTex 共享贴图塞进 tracker.tex；安全兜底兼容无 DOM 冷启动）
  function safeGetTex(fn) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const woodBump = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const woodRough = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.wood);
  const ironBump = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const ashlarBump = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.80,
    clearcoatRoughness: 0.14,
  }));

  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    bumpMap: ashlarBump,
    bumpScale: 0.016,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const whiteIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fb,
    bumpMap: ironBump,
    bumpScale: 0.010,
    roughness: 0.36,
    metalness: 0.42,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2534,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.38,
    metalness: 0.85,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c472,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9844b,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x523523,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.70,
    metalness: 0.05,
  }));

  const honeyWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x865d3b,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const terracottaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb4694a,
    roughness: 0.82,
    metalness: 0.04,
  }));

  const royalBlueVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.74,
    metalness: 0.06,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainWetMats = [walnutMat, honeyWoodMat, whiteStoneMat];
  const baseRoughness = [0.70, 0.68, 0.56];

  /* ==========================================================================
   * 【一】英雄道具景 1 · 三姐妹午后红茶案（x = 2.15, z = 2.28，主步道南缘偏东，hero 与 props 机位同框黄金展位）
   * ========================================================================== */
  const teaAreaGroup = new THREE.Group();
  teaAreaGroup.name = 'garden_sisters_tea_area';
  group.add(teaAreaGroup);

  const laceTex = createLaceTableclothTex(THREE, tracker);
  const laceClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: laceTex,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));

  // 1. 定制 LatheGeometry 巴洛克铸铁花腿雪瓷圆桌
  const teaTable = new THREE.Group();
  teaTable.position.set(2.15, PATH_Y, 2.28);

  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.25, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.105, 0.40),
    new THREE.Vector2(0.058, 0.56),
    new THREE.Vector2(0.088, 0.67),
    new THREE.Vector2(0.16, 0.74),
    new THREE.Vector2(0.002, 0.75),
  ];
  const pedestalMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedestalProfile, 16)), whiteIronMat);
  pedestalMesh.castShadow = true;

  // 三爪巴洛克铸铁卷草脚撑
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const footCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.08),
      new THREE.Vector3(Math.cos(a) * 0.26, 0.10, Math.sin(a) * 0.26),
      new THREE.Vector3(Math.cos(a) * 0.38, 0.025, Math.sin(a) * 0.38),
    ]);
    teaTable.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 10, 0.024, 6, false)), whiteIronMat));
  }

  // 雪瓷大理石圆桌面 + 香槟金雕边
  const tabletop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.59, 0.052, 28)), porcelainMat);
  tabletop.position.y = 0.76;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;

  const tableGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.618, 0.014, 8, 32)), goldMat);
  tableGoldRim.rotation.x = Math.PI * 0.5;
  tableGoldRim.position.y = 0.768;

  // 覆盖桌面的雪白蕾丝圆桌布 + 波浪垂坠褶边裙
  const clothTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.61, 28)), laceClothMat);
  clothTop.rotation.x = -Math.PI * 0.5;
  clothTop.position.y = 0.790;

  const skirtGeo = tracker.geo(new THREE.CylinderGeometry(0.615, 0.655, 0.22, 32, 4, true));
  const skPos = skirtGeo.attributes.position;
  for (let i = 0; i < skPos.count; i++) {
    const sx = skPos.getX(i);
    const sy = skPos.getY(i);
    const sz = skPos.getZ(i);
    const ang = Math.atan2(sz, sx);
    const drop = Math.max(0, (0.11 - sy) / 0.22);
    const wave = 1.0 + Math.sin(ang * 12.0) * 0.032 * drop;
    skPos.setX(i, sx * wave);
    skPos.setZ(i, sz * wave);
  }
  skPos.needsUpdate = true;
  skirtGeo.computeVertexNormals();
  const clothSkirt = new THREE.Mesh(skirtGeo, laceClothMat);
  clothSkirt.position.y = 0.682;

  teaTable.add(
    pedestalMesh,
    tabletop,
    tableGoldRim,
    clothTop,
    clothSkirt,
    H.createContactShadowDecal(tracker, { w: 1.65, d: 1.65, opacity: 0.44, y: 0.008 })
  );
  teaAreaGroup.add(teaTable);

  // 2. 三姐妹雪瓷下午茶具组（H.createTeaServiceSet：3 只茶杯 + 三层点心架 + 热气）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 1.02,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fbff,
    goldColor: 0xe6c472,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(2.15, PATH_Y + 0.794, 2.28);
  teaService.rotation.y = 0.28;
  teaAreaGroup.add(teaService);

  // 3. 三把巴洛克白漆铸铁花园茶椅（配皇家蓝天鹅绒软垫与接触阴影，错落围在西/东/南三侧）
  function buildBaroqueGardenChair(x, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, PATH_Y, z);
    cg.rotation.y = ry;

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.019, 0.44, 8));
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, whiteIronMat);
      leg.position.set(lx, 0.22, lz);
      cg.add(leg);
    });
    const seatRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.23, 0.038, 18)), whiteIronMat);
    seatRing.position.y = 0.45;
    seatRing.castShadow = true;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.215, 0.225, 0.042, 18)), royalBlueVelvetMat);
    cushion.position.y = 0.486;
    const cushionPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.008, 6, 18)), goldMat);
    cushionPiping.rotation.x = Math.PI * 0.5;
    cushionPiping.position.y = 0.502;

    const backOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.016, 8, 20)), whiteIronMat);
    backOuter.position.set(0, 0.76, -0.21);
    const backScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.011, 6, 16)), goldMat);
    backScroll.position.set(0, 0.76, -0.21);
    [-0.17, 0.17].forEach((sx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.36, 6)), whiteIronMat);
      post.position.set(sx, 0.62, -0.21);
      cg.add(post);
    });

    cg.add(
      seatRing,
      cushion,
      cushionPiping,
      backOuter,
      backScroll,
      H.createContactShadowDecal(tracker, { w: 0.74, d: 0.74, opacity: 0.38, y: 0.008 })
    );
    return cg;
  }
  teaAreaGroup.add(buildBaroqueGardenChair(1.36, 2.20, 1.38));   // 西侧椅（贝阿特丽丝位）
  teaAreaGroup.add(buildBaroqueGardenChair(2.88, 2.16, -1.28));  // 东侧椅（希尔维亚位）
  teaAreaGroup.add(buildBaroqueGardenChair(2.04, 2.98, Math.PI + 0.12)); // 南侧椅（爱丽丝位）

  // 4. 配套雪瓷雕花小边几 + 花园植物图鉴与手写茶会笔记（H.createDetailedBookstack）
  const sideTable = new THREE.Group();
  sideTable.position.set(3.48, PATH_Y, 2.58);
  const stStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.14, 0.54, 12)), whiteStoneMat);
  stStem.position.y = 0.27;
  const stTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.54)), porcelainMat);
  stTop.position.y = 0.55;
  stTop.receiveShadow = true;
  const stTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.022, 0.56)), goldMat);
  stTrim.position.y = 0.535;
  sideTable.add(
    stStem,
    stTop,
    stTrim,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.78, opacity: 0.40, y: 0.008, shape: 'rect' })
  );
  teaAreaGroup.add(sideTable);

  const floraBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 29,
    withShadow: true,
  });
  floraBooks.position.set(3.36, PATH_Y + 0.576, 2.58);
  floraBooks.rotation.y = -0.32;
  teaAreaGroup.add(floraBooks);

  /* ==========================================================================
   * 【二】英雄道具景 2 · 花园写生画架组（x = -1.55, z = 2.36，面向喷泉与庄园远景）
   * ========================================================================== */
  const easelAreaGroup = new THREE.Group();
  easelAreaGroup.name = 'garden_easel_area';
  group.add(easelAreaGroup);

  const easelGroup = new THREE.Group();
  easelGroup.position.set(-1.55, PATH_Y, 2.36);
  easelGroup.rotation.y = 0.34;

  // 定制胡桃木三脚画架（双前斜腿 + 后撑腿 + 托画横梁 + 黄铜卡扣）
  const frontLegGeo = tracker.geo(new THREE.BoxGeometry(0.052, 1.76, 0.048));
  [-0.36, 0.36].forEach((lx) => {
    const leg = new THREE.Mesh(frontLegGeo, walnutMat);
    leg.position.set(lx * 0.72, 0.85, 0.08);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    leg.rotation.x = -0.13;
    leg.castShadow = true;
    easelGroup.add(leg);
  });
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 1.72, 0.048)), walnutMat);
  backLeg.position.set(0, 0.82, -0.34);
  backLeg.rotation.x = 0.32;
  backLeg.castShadow = true;

  const midMast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 1.48, 0.044)), honeyWoodMat);
  midMast.position.set(0, 1.06, -0.02);
  midMast.rotation.x = -0.13;

  const shelfBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.055, 0.11)), honeyWoodMat);
  shelfBar.position.set(0, 0.88, 0.14);
  shelfBar.rotation.x = -0.13;
  const shelfTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.018, 0.02)), goldMat);
  shelfTrim.position.set(0, 0.905, 0.19);
  const topClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.06, 0.09)), goldMat);
  topClamp.position.set(0, 1.74, -0.04);

  easelGroup.add(
    backLeg,
    midMast,
    shelfBar,
    shelfTrim,
    topClamp,
    H.createContactShadowDecal(tracker, { w: 1.42, d: 1.24, opacity: 0.42, y: 0.008 })
  );

  // H.createOrnateFramePainting 雕金外框 + 贴合未完成《雪瓷玫瑰园水彩》定制画布
  const easelPainting = H.createOrnateFramePainting(tracker, {
    width: 1.06,
    height: 0.80,
    frameWidth: 0.062,
    subject: 'estate',
    seed: 19,
    frameColor: 0xe2be68,
    withLightBar: false,
    withPointLight: false,
    scale: 1.0,
  });
  easelPainting.position.set(0, 1.32, 0.06);
  easelPainting.rotation.x = -0.13;

  const watercolorTex = createGardenWatercolorTex(THREE, tracker);
  if (watercolorTex) {
    const wcCanvas = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.86, 0.60)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: watercolorTex,
        roughness: 0.78,
        metalness: 0.02,
      }))
    );
    wcCanvas.position.set(0, 0, 0.042);
    easelPainting.add(wcCanvas);
  }
  easelGroup.add(easelPainting);
  easelAreaGroup.add(easelGroup);

  // 画架旁写生矮木凳 + 手绘调色盘 + 3 只玻璃颜料瓶 + 水彩画笔 + 洗笔水杯
  const paintStool = new THREE.Group();
  paintStool.position.set(-0.78, PATH_Y, 2.48);
  paintStool.rotation.y = -0.22;

  const stoolTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.27, 0.045, 16)), honeyWoodMat);
  stoolTop.position.y = 0.46;
  stoolTop.castShadow = true;
  stoolTop.receiveShadow = true;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.46, 8)), walnutMat);
    leg.position.set(Math.cos(a) * 0.16, 0.23, Math.sin(a) * 0.16);
    leg.rotation.z = Math.cos(a) * 0.10;
    leg.rotation.x = -Math.sin(a) * 0.10;
    paintStool.add(leg);
  }

  // 椭圆手绘木调色盘
  const paletteTex = createWatercolorPaletteTex(THREE, tracker);
  const paletteMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 20)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: paletteTex, color: 0xffffff, roughness: 0.58 }))
  );
  paletteMesh.scale.set(1.22, 1, 0.88);
  paletteMesh.position.set(-0.06, 0.492, 0.04);
  paletteMesh.rotation.y = 0.45;
  paintStool.add(paletteMesh);

  // 3 只玻璃颜料瓶（普鲁士蓝、茜红、淡金）
  const glassBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff, roughness: 0.10, metalness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.52,
  }));
  const pigmentSpecs = [
    { x: 0.12, z: -0.08, col: 0x1e40af },
    { x: 0.17, z: -0.01, col: 0xbe123c },
    { x: 0.11, z: 0.07,  col: 0xdcb45c },
  ];
  const bottleGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.072, 10));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.012, 0.022, 8));
  const inkGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.020, 0.042, 10));
  pigmentSpecs.forEach((ps) => {
    const outer = new THREE.Mesh(bottleGeo, glassBottleMat);
    outer.position.set(ps.x, 0.518, ps.z);
    const ink = new THREE.Mesh(inkGeo, tracker.mat(new THREE.MeshStandardMaterial({ color: ps.col, roughness: 0.35 })));
    ink.position.set(ps.x, 0.506, ps.z);
    const cork = new THREE.Mesh(corkGeo, honeyWoodMat);
    cork.position.set(ps.x, 0.562, ps.z);
    paintStool.add(ink, outer, cork);
  });

  // 雪瓷洗笔水杯 + 2 支斜插水彩细笔
  const rinseCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.038, 0.095, 14)), porcelainMat);
  rinseCup.position.set(-0.11, 0.530, -0.11);
  const rinseWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.042, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.14 }))
  );
  rinseWater.rotation.x = -Math.PI * 0.5;
  rinseWater.position.set(-0.11, 0.568, -0.11);
  [-0.012, 0.014].forEach((bx, bi) => {
    const brush = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.24, 6)), walnutMat);
    brush.position.set(-0.11 + bx, 0.59, -0.11 + (bi === 0 ? 0.01 : -0.01));
    brush.rotation.z = bi === 0 ? 0.28 : -0.22;
    paintStool.add(brush);
  });

  paintStool.add(
    stoolTop,
    rinseCup,
    rinseWater,
    H.createContactShadowDecal(tracker, { w: 0.78, d: 0.78, opacity: 0.40, y: 0.008 })
  );
  easelAreaGroup.add(paintStool);

  /* ==========================================================================
   * 【三】英雄道具景 3 · 定制锻铜长嘴浇花壶、雪瓷花盆、喷泉漂浮花瓣与 4 盏车床花灯
   * ========================================================================== */

  /** 定制 LatheGeometry 欧式锻铜长嘴莲蓬浇花壶 */
  function buildCopperWateringCan(x, y, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.y = ry;

    const canProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.155, 0.0),
      new THREE.Vector2(0.172, 0.07),
      new THREE.Vector2(0.152, 0.22),
      new THREE.Vector2(0.128, 0.32),
      new THREE.Vector2(0.138, 0.34),
      new THREE.Vector2(0.115, 0.34),
    ];
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(canProfile, 18)), copperMat);
    body.castShadow = true;

    const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.008, 6, 20)), goldMat);
    goldRing.rotation.x = Math.PI * 0.5;
    goldRing.position.y = 0.26;

    // 修长 S 弯长颈壶嘴 + 莲蓬洒水头
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.07, 0),
      new THREE.Vector3(0.28, 0.14, 0),
      new THREE.Vector3(0.42, 0.28, 0),
      new THREE.Vector3(0.49, 0.35, 0),
    ]);
    const spout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 14, 0.017, 8, false)), copperMat);
    const roseHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.065, 12)), goldMat);
    roseHead.position.set(0.515, 0.375, 0);
    roseHead.rotation.z = 2.38;

    // 上弧提手 + 后把手
    const topHandleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, 0.32, 0),
      new THREE.Vector3(0.0, 0.48, 0),
      new THREE.Vector3(-0.14, 0.36, 0),
      new THREE.Vector3(-0.22, 0.18, 0),
      new THREE.Vector3(-0.15, 0.08, 0),
    ]);
    const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topHandleCurve, 18, 0.012, 8, false)), copperMat);

    cg.add(
      body,
      goldRing,
      spout,
      roseHead,
      handle,
      H.createContactShadowDecal(tracker, { w: 0.62, d: 0.48, opacity: 0.38, y: 0.008 })
    );
    return cg;
  }

  /** 定制 LatheGeometry 釉面雪瓷蓝金雕花盆（盛开霜白/酒红玫瑰，杜绝荧光亮粉） */
  function buildPorcelainRosePlanter(x, y, z, { style = 'frostBloom', tint = 0xf4f9ff, scale = 1.0, seed = 61 } = {}) {
    const ug = new THREE.Group();
    ug.position.set(x, y, z);

    const urnProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.18, 0.0),
      new THREE.Vector2(0.14, 0.08),
      new THREE.Vector2(0.11, 0.18),
      new THREE.Vector2(0.24, 0.34),
      new THREE.Vector2(0.26, 0.48),
      new THREE.Vector2(0.30, 0.54),
      new THREE.Vector2(0.27, 0.56),
    ];
    const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 18)), porcelainMat);
    urn.castShadow = true;

    const blueBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.252, 0.014, 6, 20)), royalBlueVelvetMat);
    blueBand.rotation.x = Math.PI * 0.5;
    blueBand.position.y = 0.42;

    const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.292, 0.011, 6, 20)), goldMat);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.545;

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style,
      width: 0.72,
      height: 0.56,
      depth: 0.72,
      layers: 6,
      color: tint,
      seed,
      swayAmp: 0.045,
      withShadow: false,
    });
    bloom.position.y = 0.50;

    ug.add(
      urn,
      blueBand,
      goldRim,
      bloom,
      H.createContactShadowDecal(tracker, { w: 0.74, d: 0.74, opacity: 0.40, y: 0.008 })
    );
    if (scale !== 1.0) ug.scale.setScalar(scale);
    foliageItems.push(bloom);
    return ug;
  }

  // A. 喷泉东南边缘石坪园艺器物组（紧邻星芒圆台 x=2.35, z=-2.28，在 props & hero 机位均清晰可见）
  group.add(buildCopperWateringCan(2.12, PLAZA_Y, -2.06, -0.78));
  group.add(buildPorcelainRosePlanter(2.58, PATH_Y, -2.36, { style: 'frostBloom', tint: 0xf4f9ff, scale: 0.96, seed: 61 }));

  // 喷泉侧园艺小木箱（含修枝剪、麻绳卷与素陶花盆）
  const gardenCrate = new THREE.Group();
  gardenCrate.position.set(1.88, PATH_Y, -2.42);
  gardenCrate.rotation.y = 0.36;
  const crateMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.26, 0.38)), walnutMat);
  crateMesh.position.y = 0.13;
  crateMesh.castShadow = true;
  const pot1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.06, 0.14, 12)), terracottaMat);
  pot1.position.set(-0.14, 0.32, 0.02);
  const pot2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.055, 0.12, 12)), terracottaMat);
  pot2.position.set(0.06, 0.31, -0.04);
  pot2.rotation.z = 0.85;
  // 锻铁修枝剪（交叉剪刃 + 铜铆钉）
  [-0.28, 0.28].forEach((ang) => {
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.012, 0.028)), forgedIronMat);
    blade.position.set(0.16, 0.27, 0.08);
    blade.rotation.y = ang;
    gardenCrate.add(blade);
  });
  gardenCrate.add(
    crateMesh,
    pot1,
    pot2,
    H.createContactShadowDecal(tracker, { w: 0.78, d: 0.58, opacity: 0.38, y: 0.008, shape: 'rect' })
  );
  group.add(gardenCrate);

  // 茶案与画架旁各添一只釉面雪瓷花盆点缀层次
  group.add(buildPorcelainRosePlanter(4.62, PATH_Y, 2.52, { style: 'rose', tint: 0xdcb8c0, scale: 0.92, seed: 73 }));
  group.add(buildPorcelainRosePlanter(-2.34, PATH_Y, 2.54, { style: 'frostBloom', tint: 0xf2f8ff, scale: 0.92, seed: 83 }));

  // B. 东侧霜玫瑰白石花钵园艺角（x = 12.35, z = 2.38，供微交互 3 聚焦呼应）
  const eastRoseCorner = new THREE.Group();
  eastRoseCorner.name = 'garden_east_frost_rose_corner';
  group.add(eastRoseCorner);

  const frostUrnPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.42, 0.76)), whiteStoneMat);
  frostUrnPedestal.position.set(12.35, PATH_Y + 0.21, 2.38);
  frostUrnPedestal.castShadow = true;
  frostUrnPedestal.receiveShadow = true;
  const frostUrnCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.07, 0.84)), porcelainMat);
  frostUrnCap.position.set(12.35, PATH_Y + 0.45, 2.38);
  const frostUrnShadow = H.createContactShadowDecal(tracker, { w: 1.18, d: 1.18, opacity: 0.42, y: PATH_Y + 0.008, shape: 'rect' });
  frostUrnShadow.position.set(12.35, PATH_Y + 0.008, 2.38);
  eastRoseCorner.add(frostUrnPedestal, frostUrnCap, frostUrnShadow);

  const heroFrostUrn = buildPorcelainRosePlanter(12.35, PATH_Y + 0.48, 2.38, {
    style: 'frostBloom',
    tint: 0xf6fbff,
    scale: 1.24,
    seed: 97,
  });
  eastRoseCorner.add(heroFrostUrn);
  eastRoseCorner.add(buildCopperWateringCan(11.68, PATH_Y, 2.46, 0.65));

  // C. 白石喷泉池面 28 片缓缓绕流旋转的漂浮雪白/绯红花瓣（InstancedMesh，零每帧 GC）
  const floatPetalCount = 28;
  const floatPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.16, 0.14, 2, 2));
  floatPetalGeo.rotateX(-Math.PI * 0.5);
  const fpPos = floatPetalGeo.attributes.position;
  for (let i = 0; i < fpPos.count; i++) {
    const fx = fpPos.getX(i);
    fpPos.setY(i, fx * fx * 1.1);
  }
  fpPos.needsUpdate = true;
  floatPetalGeo.computeVertexNormals();

  const petalSpriteTex = safeGetTex(() => worldTex && typeof worldTex.leafSprite === 'function' && worldTex.leafSprite('petal'));
  const floatPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: petalSpriteTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.48,
    side: THREE.DoubleSide,
  }));
  const floatPetalInst = new THREE.InstancedMesh(floatPetalGeo, floatPetalMat, floatPetalCount);
  const floatPetalData = [];
  const fpColors = [0xf8fbff, 0xfff1f2, 0xe11d48, 0xdbeafe, 0xfda4af];
  const initCol = new THREE.Color();
  for (let i = 0; i < floatPetalCount; i++) {
    const rad = 1.48 + rng() * 1.32;
    const ang = (i / floatPetalCount) * Math.PI * 2 + rng() * 0.35;
    floatPetalData.push({
      rad,
      ang,
      speed: (0.14 + rng() * 0.14) * (i % 3 === 0 ? -0.75 : 1.0),
      bobPhase: rng() * Math.PI * 2,
      sc: 0.85 + rng() * 0.55,
      spin: rng() * Math.PI * 2,
    });
    initCol.setHex(fpColors[i % fpColors.length]);
    floatPetalInst.setColorAt(i, initCol);
  }
  if (floatPetalInst.instanceColor) floatPetalInst.instanceColor.needsUpdate = true;
  floatPetalInst.position.set(0, 0.678, -4.2);
  group.add(floatPetalInst);

  // D. 4 盏车床雕花铸铁花灯（H.createCarvedLanternPost withLight: false，零新增 PointLight！）
  const glowDiscTex = safeGetTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());
  const lanternSpecs = [
    { x: 4.18,  z: 2.66,  style: 'curved',   height: 2.75, ry: Math.PI * 0.80, tag: 'tea' },
    { x: -2.96, z: 2.64,  style: 'curved',   height: 2.75, ry: 0.22,           tag: 'easel' },
    { x: 5.55,  z: -2.38, style: 'standing', height: 3.12, ry: 0.0,            tag: 'plaza' },
    { x: 13.38, z: 2.56,  style: 'curved',   height: 2.75, ry: Math.PI * 0.84, tag: 'rose' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.36, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffcf78,
      ironColor: 0x1c2433,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(spec.x, PATH_Y, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffd282,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.58 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.58 : 0;
    pool.position.set(spec.x + ox, PATH_Y + 0.012, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.55, tag: spec.tag });
  });

  /* ==========================================================================
   * 【四】R6 地面自然散落微细节（H.createGroundScatterCluster）
   * 散落白/红玫瑰花瓣、晨霜微雪粒、路缘碎石与画架旁风吹水彩速写页
   * ========================================================================== */
  const scatterSpecs = [
    // 白/绯红玫瑰落瓣：散落在茶案、画架、喷泉南缘与东侧霜玫瑰角
    { x: 2.25,  z: 1.82,  opts: { type: 'petals', count: 24, width: 3.0, depth: 1.5, scale: 1.0, y: PATH_Y + 0.010, seed: 101 } },
    { x: -1.48, z: 1.90,  opts: { type: 'petals', count: 20, radius: 1.65, scale: 0.96, y: PATH_Y + 0.010, seed: 107 } },
    { x: 0.15,  z: -0.75, opts: { type: 'petals', count: 22, width: 4.8, depth: 1.5, scale: 0.98, y: PLAZA_Y + 0.010, seed: 113 } },
    { x: 12.25, z: 1.88,  opts: { type: 'petals', count: 20, radius: 1.85, scale: 0.98, y: PATH_Y + 0.010, seed: 127 } },
    // 晨霜雪粒点缀花坛与草坪阴凉缘
    { x: 6.2,   z: 3.95,  opts: { type: 'snow', count: 14, width: 6.5, depth: 0.9, scale: 0.34, color: 0xf4f9ff, seed: 201 } },
    { x: -9.8,  z: 3.72,  opts: { type: 'snow', count: 14, width: 6.2, depth: 0.85, scale: 0.34, color: 0xf4f9ff, seed: 209 } },
    // 沿南北雪瓷路缘石缝隙的小碎鹅卵石
    { x: -11.5, z: 2.86,  opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.42, scale: 0.72, color: 0x8b9ab0, seed: 301 } },
    { x: 9.8,   z: 2.86,  opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.42, scale: 0.72, color: 0x8b9ab0, seed: 307 } },
    // 画架旁被晨风吹落的 4 张水彩速写稿纸（普鲁士蓝封纹）
    { x: -1.04, z: 1.88,  opts: { type: 'papers', count: 4, radius: 0.72, scale: 0.86, color: 0x1658eb, y: PATH_Y + 0.012, seed: 401 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【五】R8 3 处原著西幻轻小说质感 [E] 微交互（与 garden.js 既有交互/出口/NPC 全零重叠）
   *   1. garden_sisters_tea_table @ (2.15, 1.48)  r=1.60
   *   2. garden_watercolor_easel  @ (-1.55, 1.56) r=1.55
   *   3. garden_frost_rose_urn    @ (12.35, 1.45) r=1.70
   * ========================================================================== */
  const fxState = {
    teaBurstTimer: 0,
    teaBurstTotal: 4.4,
    teaDialogIdx: 0,

    easelBurstTimer: 0,
    easelBurstTotal: 4.2,
    easelDialogIdx: 0,

    roseBurstTimer: 0,
    roseBurstTotal: 4.0,
    roseDialogIdx: 0,
  };

  const teaTableLines = [
    '三只描金雪瓷杯里还留着温热的红茶，靠西那只照例放了两块方糖，大概是贝阿特丽丝方才来过。三层架最下层的莓果挞少了一角，不用猜也知道是谁顺手拿走的。',
    '蕾丝桌布边角压着一册翻开的《维斯特利亚庭院植物图鉴》，铜书签停在「白霜玫瑰」那一页。旁边的空白处记着几行细字：晨霜未融前剪枝，花瓣能多留三日清香。',
    '茶壶嘴轻轻吐出一缕白汽，混着庭院里湿润的玫瑰与松针气息。趁父亲和姐姐们还没忙完公文，先在这里慢悠悠喝完这一壶吧。',
  ];

  const easelLines = [
    '水彩纸上的雪瓷喷泉已经染出晨光，右下角的玫瑰拱廊却只落了几笔淡铅笔线。调色盘边缘的普鲁士蓝还带着微潮，画笔安静地浸在泛蓝的洗笔水里。',
    '翻开落在画架脚边的一张速写草纸，背面多了一幅歪歪扭扭的小人简笔画——银色长发配着一柄比人还高的木剑，落款处画了朵笨拙的小风铃草，一看就是爱丽丝的手笔。',
    '抬头比对了一眼前方的喷泉与远方覆雪的蓝顶尖塔。晨雾散得比预想中快，若是再不落笔，这抹刚好落在水柱上的淡金色就该溜走了。',
  ];

  const frostRoseLines = [
    '高脚雪瓷花钵里的霜玫瑰开得正静，最外圈雪白花瓣上还凝着细碎晨露，内蕊却透出一点沉静的酒红。旁边的锻铜长嘴浇花壶柄仍留着微凉的水珠。',
    '指尖轻拂过一片带着薄霜的花叶，冷意顺着纹路化开，在晨光里折出极淡的冰蓝微光。威斯特利亚的冬天向来漫长，唯独这几株被魔力温养过的玫瑰四季不谢。',
    '铜浇花壶嘴上挂着半片白花瓣，像是早起打理花园的老园丁特意留下的小装饰。往东再走几步便是练武场与府门，这里的清静刚好适合出门前喘一口气。',
  ];

  function addPropMarker(x, z, color) {
    const fm = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    fm.group.position.set(x, PATH_Y + 0.004, z);
    group.add(fm.group);
    interactMarkers.push(fm);
  }
  addPropMarker(2.15, 1.48, 0xfde68a);
  addPropMarker(-1.55, 1.56, 0x7dd3fc);
  addPropMarker(12.35, 1.45, 0xe0f2fe);

  const interactables = [
    {
      id: 'garden_sisters_tea_table',
      label: '三姐妹午后茶案',
      prompt: '按 [E] 驻足茶案 · 端详三姐妹的午后红茶与植物笔记',
      x: 2.15,
      z: 1.48,
      radius: 1.60,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaBurstTimer = fxState.teaBurstTotal;
        playSfx('chime');
        scheduleEvent(0.28, () => playSfx('paper'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 2.15, y: 1.55, z: 2.28 });
        const msg = teaTableLines[fxState.teaDialogIdx % teaTableLines.length];
        fxState.teaDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'garden_watercolor_easel',
      label: '花园水彩画架',
      prompt: '按 [E] 凑近画架 · 端详未完成的雪瓷玫瑰园水彩',
      x: -1.55,
      z: 1.56,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.easelBurstTimer = fxState.easelBurstTotal;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: -1.55, y: 1.65, z: 2.36 });
        const msg = easelLines[fxState.easelDialogIdx % easelLines.length];
        fxState.easelDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'garden_frost_rose_urn',
      label: '白石花钵与霜玫瑰',
      prompt: '按 [E] 轻拂霜玫瑰 · 察看白石花钵与铜浇花壶',
      x: 12.35,
      z: 1.45,
      radius: 1.70,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.roseBurstTimer = fxState.roseBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.26, () => playSfx('water'));
        triggerAtmospherePulse({ color: 0xbaf2ff, intensity: 3.5, x: 12.35, y: 1.45, z: 2.38 });
        const msg = frostRoseLines[fxState.roseDialogIdx % frostRoseLines.length];
        fxState.roseDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【六】零每帧 GC 动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  const tmpDummy = new THREE.Object3D();
  const reusableFlutterEnv = { windStrength: 0.3 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互氛围脉冲衰减
    let teaBoost = 0;
    if (fxState.teaBurstTimer > 0) {
      fxState.teaBurstTimer = Math.max(0, fxState.teaBurstTimer - safeDt);
      teaBoost = Math.sin((1 - fxState.teaBurstTimer / fxState.teaBurstTotal) * Math.PI);
    }
    let easelBoost = 0;
    if (fxState.easelBurstTimer > 0) {
      fxState.easelBurstTimer = Math.max(0, fxState.easelBurstTimer - safeDt);
      easelBoost = Math.sin((1 - fxState.easelBurstTimer / fxState.easelBurstTotal) * Math.PI);
    }
    let roseBoost = 0;
    if (fxState.roseBurstTimer > 0) {
      fxState.roseBurstTimer = Math.max(0, fxState.roseBurstTimer - safeDt);
      roseBoost = Math.sin((1 - fxState.roseBurstTimer / fxState.roseBurstTotal) * Math.PI);
    }

    // 3. 雨天露天木面/石面湿润高光微调
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.48, rain);
    }

    // 4. 4 盏车床雕花花灯烛芯微颤与地面暖琥珀光晕呼吸
    const warmLv = 0.26 + dusk * 0.70 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'tea' ? teaBoost
        : cl.tag === 'easel' ? easelBoost
          : cl.tag === 'rose' ? roseBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.89 + 0.11 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.54,
        (0.09 + warmLv * 0.16 + rain * 0.10 + tagBoost * 0.20) * breath
      );
    }

    // 5. 茶具袅袅热气（单调递增时钟防倒流）& 植物图鉴铜书签微动
    steamClock += safeDt * (1.0 + teaBoost * 0.95);
    teaService.update(steamClock);
    floraBooks.update(elapsed);

    // 6. 喷泉池面 28 片漂浮白/绯红玫瑰花瓣缓缓绕旋起伏
    for (let i = 0; i < floatPetalCount; i++) {
      const pd = floatPetalData[i];
      const a = pd.ang + elapsed * pd.speed;
      const px = Math.cos(a) * pd.rad;
      const pz = Math.sin(a) * pd.rad;
      const py = Math.sin(elapsed * 1.9 + pd.bobPhase) * 0.012;
      tmpDummy.position.set(px, py, pz);
      tmpDummy.rotation.set(
        Math.sin(elapsed * 1.4 + pd.bobPhase) * 0.08,
        pd.spin + elapsed * 0.35,
        Math.cos(elapsed * 1.3 + pd.bobPhase) * 0.08
      );
      tmpDummy.scale.setScalar(pd.sc);
      tmpDummy.updateMatrix();
      floatPetalInst.setMatrixAt(i, tmpDummy.matrix);
    }
    floatPetalInst.instanceMatrix.needsUpdate = true;

    // 7. 花盆叶簇与地面落瓣/速写稿纸随风轻颤（复用对象零 GC）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    reusableFlutterEnv.windStrength = (teaBoost > 0.05 || easelBoost > 0.05 || roseBoost > 0.05)
      ? Math.max(wind, 0.56)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, reusableFlutterEnv);
    }

    // 8. 地面微交互光环提示符
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
