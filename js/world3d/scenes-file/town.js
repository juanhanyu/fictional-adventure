(function(global){
'use strict';
/**
 * town.js — 利维莫尔镇 · 哥特滨水主街（Squad 4 旗舰标杆场景）
 *
 * 严格遵循五阶段只增不减打磨标准：
 *   1. 精制：横跨 x: -24 ~ +24 的六层纵深全景滨水长街、双水带运河护岸、三大主题景区与 4 处权威出口
 *   2. 再精细化：半木构魔导商铺群、紫色波浪棚布与透明橱窗陈列、哥特礼拜堂扶壁与玫瑰窗、
 *               深木/白石双拱桥、氧化铜绿穹顶喷泉凉亭、18.8m 发光四面钟楼、自绘 4 套高清 CanvasTexture
 *   3. 高质量化：雨天湿滑石砖动态粗糙度 + 高光薄积水镜面、晨昏夜/雷电/风力全动态联动、
 *               喷泉魔导水幕自定义 GLSL Shader、严格控制 PointLight <= 7 保证 60fps 丝滑
 *   4. 创意化：5 个高质感微交互 + 2 项核心创意亮点（钟楼整点报时与喷泉光舞 / 三姐妹微服甜点魔导铺）
 *             + 全街 9 盏铸铁路灯多米诺波浪点灯 + 运河抛币水波星芒 + 广场长椅红蓝枫叶旋涡 + 贝阿特丽丝 NPC
 *   5. 检查：零共享纹理误销毁、零定时器泄漏、tracker 完整释放、node --check 零语法错误
 */

const SCENE_META = {
  id: 'town',
  walkBounds: { minX: -24, maxX: 24, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 5.2, dist: 15.2, fov: 37, lookY: 2.3, minX: -18.5, maxX: 18.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['钟楼整点报时与喷泉光舞', '三姐妹微服甜点魔导铺'],
};

/* ============================================================================
 * 自绘高精细专属 CanvasTexture 工厂（均交由 tracker.tex() 管理释放）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 1. 《月堇甜点与魔导铺》哥特烫金雕花双面招牌 */
function createPatisserieSignTex(THREE, tracker) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  // 暮紫丝绒渐变底板
  const bg = ctx.createLinearGradient(0, 0, 512, 256);
  bg.addColorStop(0, '#2e1065');
  bg.addColorStop(0.5, '#4c1d95');
  bg.addColorStop(1, '#312e81');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // 暗纹星点
  ctx.fillStyle = 'rgba(253, 230, 138, 0.25)';
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 137) % 480) + 16;
    const sy = ((i * 89) % 220) + 18;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3) + 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 双重鎏金雕花边框
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.strokeStyle = '#c4b5fd';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 24, 464, 208);

  // 四角星花徽饰
  const corners = [[32, 32], [480, 32], [32, 224], [480, 224]];
  ctx.fillStyle = '#fde68a';
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // 左侧魔导星瓶小徽记
  ctx.save();
  ctx.translate(78, 128);
  ctx.fillStyle = '#a855f7';
  ctx.beginPath();
  ctx.arc(0, 14, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0abfc';
  ctx.beginPath();
  ctx.arc(-6, 10, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(-7, -24, 14, 18);
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 14, 25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 右侧蒙布朗甜点小徽记
  ctx.save();
  ctx.translate(434, 128);
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(-24, 24);
  ctx.quadraticCurveTo(0, -34, 24, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.5;
  for (let y = -4; y <= 18; y += 7) {
    ctx.beginPath();
    ctx.moveTo(-18 + Math.abs(y) * 0.25, y);
    ctx.lineTo(18 - Math.abs(y) * 0.25, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, -14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 中央中文店名 + 英文副标
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 42px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('月堇甜点魔导铺', 256, 104);

  ctx.fillStyle = '#ddd6fe';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('✦ Violet Patisserie & Arcana ✦', 256, 162);

  ctx.strokeStyle = 'rgba(245, 208, 122, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(132, 134);
  ctx.lineTo(380, 134);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 2. 紫色波浪条纹遮阳棚布贴图 */
function createAwningStripeTex(THREE, tracker) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const stripes = 12;
  const sw = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#5b21b6' : '#f3e8ff';
    ctx.fillRect(i * sw, 0, sw, 256);
    // 细微织布竖纹
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(91,33,182,0.08)';
    ctx.fillRect(i * sw + 4, 0, 5, 256);
  }
  // 下摆烫金花边带
  ctx.fillStyle = '#e8c468';
  ctx.fillRect(0, 224, 512, 14);
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(0, 238, 512, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 滨水广场中央八角雪瓷蓝金星盘地徽贴图 */
function createPlazaCompassTex(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 外圈石雕圆盘
  const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, 244);
  bg.addColorStop(0, 'rgba(219, 234, 254, 0.72)');
  bg.addColorStop(0.55, 'rgba(30, 58, 138, 0.42)');
  bg.addColorStop(0.92, 'rgba(148, 163, 184, 0.65)');
  bg.addColorStop(1, 'rgba(148, 163, 184, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 242, 0, Math.PI * 2);
  ctx.fill();

  // 双环鎏金线
  ctx.strokeStyle = 'rgba(245, 208, 122, 0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 222, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 186, 0, Math.PI * 2);
  ctx.stroke();

  // 八芒星罗盘纹章
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 196 : 142;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 243, 199, 0.85)' : 'rgba(147, 197, 253, 0.75)';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(18, -24);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 64, 175, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(-18, -24);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 中心雪瓷冰晶徽心
  ctx.fillStyle = '#eff6ff';
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 5;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4. 远行官道石拱门廊匾额贴图 */
function createRoadGatePlaqueTex(THREE, tracker) {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 120);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 38px "Microsoft YaHei", Georgia, serif';
  ctx.fillText('✦ 利维莫尔北门 · 远行官道 ✦', 256, 66);
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('LIVEMORE ARCHWAY  ·  TO THE NORTHERN ROAD', 256, 114);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 克隆共享纹理以设定独立 repeat，绝不把 worldTex 原缓存直接塞进 tracker.tex()
  function cloneTex(srcTex, rx = 1, ry = 1) {
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 时清空，杜绝泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 公用 PBR 材质库
  const cobbleBase = worldTex.wetCobble();
  const plazaCobbleMap = cloneTex(cobbleBase.map, 16, 2.2);
  const plazaCobbleRough = cloneTex(cobbleBase.roughnessMap, 16, 2.2);
  const plazaFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e2f0,
    map: plazaCobbleMap,
    roughnessMap: plazaCobbleRough,
    roughness: 0.62,
    metalness: 0.14,
  }));

  const porcelainStoneMap = cloneTex(worldTex.stoneWall('porcelain'), 3.2, 2.6);
  const chapelStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6edf7,
    map: porcelainStoneMap,
    roughness: 0.68,
    metalness: 0.06,
  }));

  const quayStoneMap = cloneTex(worldTex.stoneWall('dark'), 14, 1.0);
  const quayStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa6ba,
    map: quayStoneMap,
    roughness: 0.78,
    metalness: 0.08,
  }));

  const warmStoneMap = cloneTex(worldTex.stoneWall('warm'), 2.2, 1.4);
  const warmStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2d8c8,
    map: warmStoneMap,
    roughness: 0.74,
    metalness: 0.05,
  }));

  const whiteMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f5fb,
    roughness: 0.42,
    metalness: 0.08,
  }));

  const slateRoofMap = cloneTex(worldTex.slateRoof('#243b67'), 3.2, 2.0);
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b5990,
    map: slateRoofMap,
    roughness: 0.56,
    metalness: 0.14,
  }));

  const patinaCopperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f7a68,
    roughness: 0.44,
    metalness: 0.46,
  }));

  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2619,
    map: cloneTex(worldTex.woodPlanks('dark').map, 2, 2),
    roughness: 0.76,
    metalness: 0.04,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2532,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const brassGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4bf66,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const warmWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(true),
    emissiveMap: worldTex.windowPanes(true),
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.9,
    roughness: 0.18,
  }));

  const coolWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(false),
    emissiveMap: worldTex.windowPanes(false),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.75,
    roughness: 0.16,
  }));

  const halfTimberA = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTex(worldTex.halfTimberWall('#efe5d0', '#3a271c'), 1.8, 1.5),
    roughness: 0.76,
  }));

  const halfTimberB = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTex(worldTex.halfTimberWall('#f3e8d2', '#422c1e'), 1.6, 1.4),
    roughness: 0.78,
  }));

  const clockStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe4f0,
    map: cloneTex(worldTex.stoneWall('porcelain'), 1.6, 4.2),
    roughness: 0.66,
    metalness: 0.07,
  }));

  /* ==========================================================================
   * 【一】底层滨水运河、湿滑石砖广场、高光薄积水层与护岸石堤
   * ========================================================================== */

  // 1. 运河水渠主水面（贯穿南北双水带，倒映暮色与灯火）
  const water = H.createWaterPlane(tracker, {
    width: 68,
    depth: 22,
    deepColor: 0x0c2240,
    shallowColor: 0x1d4ed8,
    moonPath: true,
  });
  water.mesh.position.set(0, -0.52, -1.6);
  group.add(water.mesh);

  // 远景深色河床基底防止缝隙露白
  const canalBed = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(88, 60)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0a172c, roughness: 0.96 }))
  );
  canalBed.rotation.x = -Math.PI * 0.5;
  canalBed.position.set(0, -0.95, -14);
  group.add(canalBed);

  // 2. 湿滑哥特石砖主街道长堤（宽 54m，z: -2.95 ~ +3.35，y = 0）
  const mainDeck = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54, 0.72, 6.3)),
    plazaFloorMat
  );
  mainDeck.position.set(0, -0.36, 0.2);
  mainDeck.receiveShadow = true;
  group.add(mainDeck);

  // 南北两侧雕花石砌护岸压顶与路缘石台阶
  const curbGeo = tracker.geo(new THREE.BoxGeometry(54, 0.16, 0.34));
  const northCurb = new THREE.Mesh(curbGeo, whiteMarbleMat);
  northCurb.position.set(0, 0.04, -2.92);
  northCurb.receiveShadow = true;
  const southCurb = new THREE.Mesh(curbGeo, whiteMarbleMat);
  southCurb.position.set(0, 0.04, 3.32);
  southCurb.receiveShadow = true;
  group.add(northCurb, southCurb);

  // 石堤护岸立面 + 河岸系船黄铜圆环 + 水拱洞装饰
  const quayWallNorth = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54, 0.9, 0.26)),
    quayStoneMat
  );
  quayWallNorth.position.set(0, -0.46, -3.02);
  const quayWallSouth = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54, 0.9, 0.26)),
    quayStoneMat
  );
  quayWallSouth.position.set(0, -0.46, 3.42);
  group.add(quayWallNorth, quayWallSouth);

  // 北岸建筑台地（承载西段商铺、中段礼拜堂与东段喷泉钟楼）
  const westBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16.5, 0.92, 10.2)), quayStoneMat);
  westBank.position.set(-18.8, -0.38, -10.8);
  westBank.receiveShadow = true;
  const centerBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.2, 0.92, 11.4)), quayStoneMat);
  centerBank.position.set(0, -0.38, -11.4);
  centerBank.receiveShadow = true;
  const eastBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.8, 0.92, 11.4)), quayStoneMat);
  eastBank.position.set(17.6, -0.38, -10.4);
  eastBank.receiveShadow = true;
  group.add(westBank, centerBank, eastBank);

  // 运河岸边系船黄铜圆环
  const mooringRingGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.024, 8, 16));
  const mooringBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 8));
  [-19, -13, -5.5, 5.5, 13.5, 20].forEach((mx) => {
    const mBase = new THREE.Mesh(mooringBaseGeo, ironMat);
    mBase.rotation.x = Math.PI * 0.5;
    mBase.position.set(mx, -0.18, 3.56);
    const mRing = new THREE.Mesh(mooringRingGeo, brassGoldMat);
    mRing.position.set(mx, -0.26, 3.6);
    group.add(mBase, mRing);
  });

  // 3. 广场中央八角雪瓷蓝金星盘地徽
  const compassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createPlazaCompassTex(THREE, tracker),
    transparent: true,
    opacity: 0.92,
    roughness: 0.42,
    metalness: 0.25,
    depthWrite: false,
  }));
  const compassDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.65, 36)), compassMat);
  compassDisc.rotation.x = -Math.PI * 0.5;
  compassDisc.position.set(0, 0.015, 0.15);
  group.add(compassDisc);

  // 4. 路面 7 处高光薄积水镜面洼（MeshPhysicalMaterial clearcoat: 1.0，随雨势显露如镜！）
  const puddleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x8fb5e8,
    roughness: 0.04,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  }));
  const puddleSpecs = [
    [-16.4, 0.65, 2.3, 1.15, 0.2],
    [-10.2, 0.25, 1.8, 0.95, -0.15],
    [-4.4, 0.85, 2.4, 1.25, 0.12],
    [1.8, -0.75, 2.0, 1.05, -0.22],
    [6.6, 0.55, 2.5, 1.18, 0.18],
    [13.4, 0.9, 2.2, 1.1, -0.1],
    [18.8, -0.3, 1.9, 0.95, 0.25],
  ];
  puddleSpecs.forEach(([px, pz, sx, sz, rot]) => {
    const pMesh = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1, 24)), puddleMat);
    pMesh.rotation.x = -Math.PI * 0.5;
    pMesh.rotation.z = rot;
    pMesh.scale.set(sx, sz, 1);
    pMesh.position.set(px, 0.018, pz);
    group.add(pMesh);
  });

  // 5. 西侧水渠随波轻晃的木质贡多拉小艇
  const boatGroup = new THREE.Group();
  boatGroup.position.set(-12.2, -0.44, -4.4);
  const hull = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.6, 0.36, 0.92)), darkOakMat);
  hull.scale.set(1, 0.9, 0.92);
  const prowL = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.46, 0.85, 4)), darkOakMat);
  prowL.rotation.z = Math.PI * 0.5;
  prowL.rotation.x = Math.PI * 0.25;
  prowL.position.set(-1.68, 0.06, 0);
  const prowR = prowL.clone();
  prowR.rotation.z = -Math.PI * 0.5;
  prowR.position.set(1.68, 0.06, 0);
  const boatSeat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.08, 0.84)), warmStoneMat);
  boatSeat.position.set(0, 0.14, 0);
  const boatLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffc864,
    emissiveIntensity: 1.8,
  }));
  const boatLantern = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), boatLanternMat);
  boatLantern.position.set(1.38, 0.42, 0);
  boatGroup.add(hull, prowL, prowR, boatSeat, boatLantern);
  group.add(boatGroup);

  /* ==========================================================================
   * 【二】西段（x: -24 ~ -9）· 半木构魔导商铺街、深木拱桥与红蓝枫林
   * ========================================================================== */

  // 1. 西段横跨运河的深木拱桥（视觉主景 + 桥头雕花灯柱）
  const timberBridge = H.createArchedBridge(tracker, {
    length: 7.4,
    width: 3.1,
    archHeight: 0.95,
    style: 'timber',
  });
  timberBridge.position.set(-8.6, -0.35, -4.45);
  timberBridge.rotation.y = 0.22;
  group.add(timberBridge);

  // 桥畔观景木栏挑台（衔接投币微交互点 x: -8.6, z: 1.2）
  const westPierGroup = new THREE.Group();
  westPierGroup.position.set(-8.6, 0, 3.25);
  for (let i = -2; i <= 2; i++) {
    const p = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.96, 0.16)), darkOakMat);
    p.position.set(i * 0.95, 0.48, 0);
    westPierGroup.add(p);
  }
  const westRailTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 0.1, 0.18)), darkOakMat);
  westRailTop.position.set(0, 0.94, 0);
  const westRailMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.0, 0.06, 0.1)), ironMat);
  westRailMid.position.set(0, 0.54, 0);
  westPierGroup.add(westRailTop, westRailMid);
  group.add(westPierGroup);

  // 2. 核心商铺：《月堇甜点与魔导铺》（紫色波浪棚布 + 发光魔药橱窗 + 旋转蛋糕座 + 烟囱青烟）
  const shopGroup = new THREE.Group();
  shopGroup.position.set(-14.6, 0.06, -6.9);
  group.add(shopGroup);

  // 底层石基 + 二层半木构主体 + 阁楼三角形山墙
  const shopBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.8, 3.2, 4.6)), warmStoneMat);
  shopBase.position.y = 1.6;
  shopBase.castShadow = true;
  shopBase.receiveShadow = true;
  const shopUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 3.1, 5.0)), halfTimberA);
  shopUpper.position.y = 4.7;
  shopUpper.castShadow = true;
  shopGroup.add(shopBase, shopUpper);

  // 梁托雕花木撑
  [-2.8, -1.0, 1.0, 2.8].forEach((bx) => {
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.48, 0.42)), darkOakMat);
    corbel.position.set(bx, 3.05, 2.38);
    corbel.rotation.x = 0.35;
    shopGroup.add(corbel);
  });

  // 陡峭深蓝瓦片双坡屋顶
  const roofL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.8, 0.24, 4.2)), slateRoofMat);
  roofL.position.set(0, 7.65, 1.25);
  roofL.rotation.x = 0.72;
  roofL.castShadow = true;
  const roofR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.8, 0.24, 4.2)), slateRoofMat);
  roofR.position.set(0, 7.65, -1.25);
  roofR.rotation.x = -0.72;
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.9, 0.24, 0.28)), darkOakMat);
  ridgeBeam.position.set(0, 9.02, 0);
  shopGroup.add(roofL, roofR, ridgeBeam);

  // 阁楼老虎窗 + 二层暖光窗框格
  const dormer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.6, 1.45, 1.3)), halfTimberA);
  dormer.position.set(0, 7.45, 1.82);
  const dormerRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.26, 0.95, 4)), slateRoofMat);
  dormerRoof.rotation.y = Math.PI * 0.25;
  dormerRoof.position.set(0, 8.62, 1.82);
  const dormerWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.92, 0.96)), warmWindowMat);
  dormerWin.position.set(0, 7.45, 2.49);
  shopGroup.add(dormer, dormerRoof, dormerWin);

  [-2.05, 0, 2.05].forEach((wx) => {
    const win = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.12, 1.38)), warmWindowMat);
    win.position.set(wx, 4.78, 2.52);
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.3, 0.14, 0.22)), darkOakMat);
    frame.position.set(wx, 4.06, 2.58);
    // 窗台小花槽
    const box = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 0.28)), darkOakMat);
    box.position.set(wx, 3.92, 2.66);
    const bloom = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.06, 0.18, 0.2)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: wx === 0 ? 0xa855f7 : 0xec4899, roughness: 0.72 }))
    );
    bloom.position.set(wx, 4.1, 2.66);
    shopGroup.add(win, frame, box, bloom);
  });

  // 砖砌烟囱 + 袅袅青烟粒子
  const chimney = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 2.8, 0.86)), warmStoneMat);
  chimney.position.set(-2.3, 9.1, -0.5);
  const chimneyRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.2, 1.02)), darkOakMat);
  chimneyRim.position.set(-2.3, 10.52, -0.5);
  shopGroup.add(chimney, chimneyRim);

  const smokePuffs = [];
  const smokeMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xdbe7f8,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  }));
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(smokeMat);
    sp.position.set(-16.9, 10.8 + i * 0.55, -7.4);
    sp.scale.set(0.75 + i * 0.18, 0.75 + i * 0.18, 1);
    group.add(sp);
    smokePuffs.push({ sp, phase: i / 8 });
  }

  // 标志性紫色波浪遮阳棚布 + 锯齿垂帘 + 锻铁斜撑
  const awningMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createAwningStripeTex(THREE, tracker),
    roughness: 0.65,
    side: THREE.DoubleSide,
  }));
  const awningMain = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.6, 2.15)), awningMat);
  awningMain.position.set(0, 3.05, 3.22);
  awningMain.rotation.x = -Math.PI * 0.34;
  shopGroup.add(awningMain);

  // 波浪形紫色垂帘
  const scallopMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.62, side: THREE.DoubleSide }));
  for (let i = 0; i < 11; i++) {
    const sc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.3, 12, Math.PI, Math.PI)), scallopMat);
    sc.position.set(-3.0 + i * 0.6, 2.55, 4.18);
    shopGroup.add(sc);
  }
  [-3.15, 3.15].forEach((sx) => {
    const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 2.25, 6)), ironMat);
    strut.position.set(sx, 2.38, 3.28);
    strut.rotation.x = 0.92;
    shopGroup.add(strut);
  });

  // 悬吊式雕花招牌《月堇甜点魔导铺》（微风轻摆，单张贴图复用 map/emissiveMap 省显存）
  const patisserieSignTex = createPatisserieSignTex(THREE, tracker);
  const signBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 1.45)), ironMat);
  signBracket.position.set(3.55, 3.62, 2.8);
  shopGroup.add(signBracket);
  const signBoardPivot = new THREE.Group();
  signBoardPivot.position.set(3.55, 3.58, 3.35);
  const signBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.15, 1.08, 0.09)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: patisserieSignTex,
      emissiveMap: patisserieSignTex,
      emissive: new THREE.Color(0xd8b4fe),
      emissiveIntensity: 0.32,
      roughness: 0.42,
    }))
  );
  signBoard.position.y = -0.62;
  signBoardPivot.add(signBoard);
  shopGroup.add(signBoardPivot);

  // 商铺透明玻璃大橱窗 & 内部陈列（8 瓶发光药水 + 旋转栗子蒙布朗塔 + 魔法书卷）
  const showcaseBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(4.4, 2.25, 0.14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x261738, roughness: 0.72 }))
  );
  showcaseBack.position.set(-0.6, 1.32, 2.26);
  const showcaseTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.35, 0.72, 0.86)), darkOakMat);
  showcaseTable.position.set(-0.6, 0.45, 2.66);
  const showcaseShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 0.1, 0.55)), darkOakMat);
  showcaseShelf.position.set(-0.6, 1.46, 2.52);
  const glassFront = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(4.45, 2.25)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe9d5ff,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.24,
    }))
  );
  glassFront.position.set(-0.6, 1.32, 3.12);
  shopGroup.add(showcaseBack, showcaseTable, showcaseShelf, glassFront);

  // 橱窗内 8 瓶可波浪爆发发光的魔导药水瓶
  const potionSpecs = [
    { x: -2.25, y: 1.66, z: 2.58, col: 0xf43f5e, r: 0.13, h: 0.32 }, // 绯红草莓露
    { x: -1.82, y: 1.68, z: 2.55, col: 0x38bdf8, r: 0.11, h: 0.36 }, // 冰蓝薄荷露
    { x: -1.38, y: 1.65, z: 2.58, col: 0xc084fc, r: 0.14, h: 0.3 },  // 月堇魔导液
    { x: -0.92, y: 1.67, z: 2.56, col: 0xfbbf24, r: 0.12, h: 0.34 }, // 琥珀蜂蜜露
    { x: -0.42, y: 1.66, z: 2.57, col: 0x34d399, r: 0.13, h: 0.31 }, // 翡翠草木露
    { x: 0.08, y: 1.68, z: 2.55, col: 0x60a5fa, r: 0.11, h: 0.36 },  // 星辉霜晶瓶
    { x: 0.55, y: 1.65, z: 2.58, col: 0xe879f9, r: 0.14, h: 0.29 },  // 紫罗兰糖浆
    { x: 1.02, y: 1.67, z: 2.56, col: 0xfb923c, r: 0.12, h: 0.34 },  // 焦糖布丁精粹
  ];
  const potionItems = [];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.9 }));
  potionSpecs.forEach((ps, idx) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(ps.x, ps.y, ps.z);
    const pMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: ps.col,
      emissive: new THREE.Color(ps.col),
      emissiveIntensity: 0.72,
      roughness: 0.12,
      metalness: 0.15,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(ps.r, 12, 10)), pMat);
    const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ps.r * 0.36, ps.r * 0.45, ps.h * 0.52, 8)), pMat);
    neck.position.y = ps.r + ps.h * 0.18;
    const cork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ps.r * 0.3, ps.r * 0.26, 0.08, 6)), corkMat);
    cork.position.y = ps.r + ps.h * 0.46;
    pGroup.add(bulb, neck, cork);
    shopGroup.add(pGroup);
    potionItems.push({ group: pGroup, mat: pMat, baseY: ps.y, idx });
  });

  // 旋转甜点展示台（三层栗子蒙布朗 & 焦糖布丁塔）
  const cakeTurntable = new THREE.Group();
  cakeTurntable.position.set(-1.35, 0.85, 2.75);
  const standDisk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.32, 0.1, 16)), brassGoldMat);
  const tier1 = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.22, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 }))
  );
  tier1.position.y = 0.16;
  const tier2 = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.27, 0.2, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.48 }))
  );
  tier2.position.y = 0.36;
  const montBlancTop = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.16, 0.24, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.25, roughness: 0.45 }))
  );
  montBlancTop.position.y = 0.56;
  cakeTurntable.add(standDisk, tier1, tier2, montBlancTop);
  shopGroup.add(cakeTurntable);

  // 橱窗右侧堆叠魔法书卷与冰蓝薄荷星糖罐
  const bookColors = [0x4c1d95, 0x1e3a8a, 0x9f1239];
  bookColors.forEach((bc, bi) => {
    const bk = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.54 - bi * 0.04, 0.11, 0.38)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: bc, roughness: 0.65 }))
    );
    bk.position.set(0.42, 0.87 + bi * 0.11, 2.74);
    bk.rotation.y = (bi - 1) * 0.18;
    shopGroup.add(bk);
  });
  const mintJar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      transparent: true,
      opacity: 0.86,
    }))
  );
  mintJar.position.set(1.06, 0.99, 2.76);
  const mintLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 12)), brassGoldMat);
  mintLid.position.set(1.06, 1.18, 2.76);
  shopGroup.add(mintJar, mintLid);

  // 店外露天法式茶歇圆桌 + 焦糖布丁盘 + 锻铁双椅
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(-16.8, 0, -2.15);
  const tableLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.14, 0.78, 8)), ironMat);
  tableLeg.position.y = 0.39;
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.54, 0.52, 0.06, 18)), whiteMarbleMat);
  tableTop.position.y = 0.8;
  const puddingBase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.16, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.28, roughness: 0.32 }))
  );
  puddingBase.position.set(0.05, 0.91, 0.02);
  const caramelCap = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.145, 0.14, 0.04, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.18 }))
  );
  caramelCap.position.set(0.05, 1.0, 0.02);
  cafeGroup.add(tableLeg, tableTop, puddingBase, caramelCap);
  [-0.78, 0.78].forEach((cx) => {
    const cSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 12)), ironMat);
    cSeat.position.set(cx, 0.46, 0.08);
    const cLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.08, 0.46, 6)), ironMat);
    cLeg.position.set(cx, 0.23, 0.08);
    const cBack = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.028, 6, 14)), ironMat);
    cBack.position.set(cx + (cx < 0 ? -0.22 : 0.22), 0.74, 0.08);
    cBack.rotation.y = Math.PI * 0.5;
    cafeGroup.add(cSeat, cLeg, cBack);
  });
  group.add(cafeGroup);

  // 橱窗上方垂挂 11 颗弧形小灯串
  const fairyBulbs = [];
  for (let i = 0; i < 11; i++) {
    const frac = i / 10;
    const fx = -2.8 + frac * 5.6;
    const fy = 2.48 - Math.sin(frac * Math.PI) * 0.34;
    const colHex = i % 2 === 0 ? 0xfde68a : 0xd8b4fe;
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(colHex),
      emissiveIntensity: 1.5,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 8, 8)), bMat);
    bulb.position.set(fx, fy, 4.06);
    shopGroup.add(bulb);
    fairyBulbs.push({ mat: bMat, idx: i });
  }

  // 商铺门廊（右侧）+ 门旁暖紫魔导点光源（PointLight #1）
  const shopDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 2.24, 0.18)), darkOakMat);
  shopDoor.position.set(2.35, 1.12, 2.34);
  shopGroup.add(shopDoor);
  const shopLight = new THREE.PointLight(0xd8b4fe, 2.2, 13, 1.6);
  shopLight.position.set(-0.4, 2.35, 3.85);
  shopGroup.add(shopLight);

  // 3. 商铺前魔导气泡 & 糖星爆发粒子（用于创意亮点②）
  const bubbleCount = 28;
  const bubbleGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 1));
  const bubbleMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bubbleInst = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
  const bubblePalette = [0xf472b6, 0xc084fc, 0x7dd3fc, 0xfde68a, 0xe879f9];
  const bubbleData = [];
  const tmpCol = new THREE.Color();
  for (let i = 0; i < bubbleCount; i++) {
    tmpCol.setHex(bubblePalette[i % bubblePalette.length]);
    bubbleInst.setColorAt(i, tmpCol);
    bubbleData.push({
      ox: (Math.random() - 0.5) * 4.2,
      oz: (Math.random() - 0.5) * 1.4,
      speed: 0.7 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      scale: 0.6 + Math.random() * 0.9,
    });
  }
  if (bubbleInst.instanceColor) bubbleInst.instanceColor.needsUpdate = true;
  bubbleInst.position.set(-15.0, 1.3, -3.6);
  bubbleInst.visible = false;
  group.add(bubbleInst);

  // 4. 西段相邻两座错落半木构建筑（书屋花艺阁 + 钟表修理小塔楼）
  function addHalfTimberHouse(hx, hz, w, h1, h2, d, wallMat, hasTower = false) {
    const hg = new THREE.Group();
    hg.position.set(hx, 0.06, hz);
    const b1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h1, d)), warmStoneMat);
    b1.position.y = h1 * 0.5;
    const b2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.36, h2, d + 0.32)), wallMat);
    b2.position.y = h1 + h2 * 0.5;
    b2.castShadow = true;
    hg.add(b1, b2);

    if (hasTower) {
      const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(w * 0.78, 3.6, 4)), slateRoofMat);
      spire.rotation.y = Math.PI * 0.25;
      spire.position.y = h1 + h2 + 1.8;
      hg.add(spire);
    } else {
      const r1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.8, 0.22, d * 0.86)), slateRoofMat);
      r1.position.set(0, h1 + h2 + 1.15, d * 0.26);
      r1.rotation.x = 0.74;
      const r2 = r1.clone();
      r2.position.z = -d * 0.26;
      r2.rotation.x = -0.74;
      hg.add(r1, r2);
    }

    // 暖光窗棂
    const cols = w > 4.5 ? [-1.35, 1.35] : [0];
    cols.forEach((cx) => {
      const wTop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.95, 1.2)), warmWindowMat);
      wTop.position.set(cx, h1 + h2 * 0.52, (d + 0.32) * 0.5 + 0.02);
      const wBot = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.95, 1.15)), coolWindowMat);
      wBot.position.set(cx, h1 * 0.55, d * 0.5 + 0.02);
      hg.add(wTop, wBot);
    });
    group.add(hg);
  }
  addHalfTimberHouse(-21.4, -7.8, 5.2, 2.8, 3.3, 4.4, halfTimberB, false);
  addHalfTimberHouse(-10.1, -8.8, 3.4, 3.1, 3.8, 3.8, halfTimberB, true);

  // 街边道具：商铺门前橡木桶群 & 蓝金纹章挂旗
  [-18.2, -17.6, -11.9].forEach((bx, bi) => {
    const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.24, 0.72, 10)), darkOakMat);
    barrel.position.set(bx, 0.36, -2.28 + (bi % 2) * 0.24);
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.02, 6, 12)), ironMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(bx, 0.48, -2.28 + (bi % 2) * 0.24);
    group.add(barrel, hoop);
  });

  /* ==========================================================================
   * 【三】中段（x: -8 ~ +8）· 哥特礼拜堂宏伟外墙、彩窗玫瑰窗与北境官道城门拱廊
   * ========================================================================== */

  const chapelGroup = new THREE.Group();
  chapelGroup.position.set(0, 0.06, -9.2);
  group.add(chapelGroup);

  // 礼拜堂主墙体 + 阶梯式哥特扶壁（4 根）+ 双侧哥特尖塔
  const chapelWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.2, 11.4, 4.8)), chapelStoneMat);
  chapelWall.position.y = 5.7;
  chapelWall.castShadow = true;
  chapelWall.receiveShadow = true;
  chapelGroup.add(chapelWall);

  // 中央三角山墙 + 鎏金星辉十字顶饰
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-7.1, 0);
  gableShape.lineTo(7.1, 0);
  gableShape.lineTo(0, 4.6);
  gableShape.closePath();
  const gableGeo = tracker.geo(new THREE.ExtrudeGeometry(gableShape, { depth: 4.9, bevelEnabled: false }));
  gableGeo.translate(0, 0, -2.45);
  const gable = new THREE.Mesh(gableGeo, chapelStoneMat);
  gable.position.y = 11.3;
  chapelGroup.add(gable);

  // 礼拜堂石板双坡屋顶
  const cRoofL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.6, 0.3, 5.4)), slateRoofMat);
  cRoofL.position.set(-3.6, 13.7, 0);
  cRoofL.rotation.z = 0.58;
  const cRoofR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.6, 0.3, 5.4)), slateRoofMat);
  cRoofR.position.set(3.6, 13.7, 0);
  cRoofR.rotation.z = -0.58;
  chapelGroup.add(cRoofL, cRoofR);

  // 山墙顶鎏金星辉十字
  const crossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 1.85, 0.18)), brassGoldMat);
  crossV.position.set(0, 16.5, 2.38);
  const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.05, 0.16, 0.16)), brassGoldMat);
  crossH.position.set(0, 16.82, 2.38);
  chapelGroup.add(crossV, crossH);

  // 4 根厚重哥特扶壁 + 雕花尖顶小尖塔（Pinnacles）
  [-6.8, -3.2, 3.2, 6.8].forEach((fx, fi) => {
    const isOuter = fi === 0 || fi === 3;
    const h = isOuter ? 12.8 : 11.8;
    const buttress = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(isOuter ? 1.15 : 0.72, h, isOuter ? 1.35 : 0.92)),
      whiteMarbleMat
    );
    buttress.position.set(fx, h * 0.5, 2.45);
    buttress.castShadow = true;
    const pin = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(isOuter ? 0.74 : 0.48, isOuter ? 3.2 : 2.1, 4)),
      slateRoofMat
    );
    pin.rotation.y = Math.PI * 0.25;
    pin.position.set(fx, h + (isOuter ? 1.6 : 1.05), 2.45);
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), brassGoldMat);
    finial.position.set(fx, h + (isOuter ? 3.32 : 2.2), 2.45);
    chapelGroup.add(buttress, pin, finial);
  });

  // 礼拜堂正中高层巨型哥特玫瑰窗（Cobalt + 丁达尔斜射光束）
  const roseWin = H.createRoseWindow(tracker, { radius: 2.2, theme: 'cobalt' });
  roseWin.group.position.set(0, 9.25, 2.46);
  chapelGroup.add(roseWin.group);

  // 礼拜堂左右对称 4 扇蓝金哥特尖拱彩窗（cobalt + frost）
  const gothicWindows = [];
  [
    { x: -5.0, y: 6.4, w: 1.65, h: 4.5, theme: 'cobalt', shaft: true },
    { x: 5.0, y: 6.4, w: 1.65, h: 4.5, theme: 'cobalt', shaft: true },
    { x: -5.0, y: 2.35, w: 1.45, h: 2.7, theme: 'frost', shaft: false },
    { x: 5.0, y: 2.35, w: 1.45, h: 2.7, theme: 'frost', shaft: false },
  ].forEach((ws) => {
    const gw = H.createGothicWindow(tracker, {
      width: ws.w,
      height: ws.h,
      theme: ws.theme,
      shaft: ws.shaft,
      shaftAngleX: 0.44,
      shaftAngleZ: ws.x < 0 ? 0.16 : -0.16,
    });
    gw.group.position.set(ws.x, ws.y, 2.46);
    chapelGroup.add(gw.group);
    gothicWindows.push(gw);
  });

  // 礼拜堂宏伟双开橡木圣门 + 哥特拱框 + 石阶
  const chapelPortalArch = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.72, 0.28, 10, 22, Math.PI)),
    whiteMarbleMat
  );
  chapelPortalArch.position.set(0, 3.2, 2.58);
  const chapelDoorL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 3.3, 0.2)), darkOakMat);
  chapelDoorL.position.set(-0.74, 1.65, 2.44);
  const chapelDoorR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 3.3, 0.2)), darkOakMat);
  chapelDoorR.position.set(0.74, 1.65, 2.44);
  const chapelStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.34, 1.5)), whiteMarbleMat);
  chapelStep.position.set(0, 0.17, 2.9);
  chapelGroup.add(chapelPortalArch, chapelDoorL, chapelDoorR, chapelStep);

  // 礼拜堂彩窗圣光氛围灯（PointLight #2）
  const chapelLight = new THREE.PointLight(0x93c5fd, 2.4, 16, 1.5);
  chapelLight.position.set(0, 6.2, 4.4);
  chapelGroup.add(chapelLight);

  // 通往远行官道的石拱门廊（置于 z = -3.45，正对 road 出口 x: 0.0, z: -2.0！）
  const roadGateGroup = new THREE.Group();
  roadGateGroup.position.set(0, 0, -3.35);
  group.add(roadGateGroup);
  [-1.92, 1.92].forEach((px) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 4.1, 1.15)), whiteMarbleMat);
    pier.position.set(px, 2.05, 0);
    pier.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.28, 1.38)), chapelStoneMat);
    cap.position.set(px, 4.18, 0);
    roadGateGroup.add(pier, cap);
  });
  const gateArch = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.88, 0.34, 10, 24, Math.PI)),
    whiteMarbleMat
  );
  gateArch.position.set(0, 3.45, 0);
  const gateHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 1.05, 1.12)), chapelStoneMat);
  gateHeader.position.set(0, 4.95, 0);
  const gatePlaqueTex = createRoadGatePlaqueTex(THREE, tracker);
  const gatePlaque = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.5, 1.02)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: gatePlaqueTex,
      emissiveMap: gatePlaqueTex,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0.26,
      roughness: 0.45,
    }))
  );
  gatePlaque.position.set(0, 4.96, 0.58);
  // 石拱门廊正中垂挂铁艺暖灯
  const gateLanternChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6)), ironMat);
  gateLanternChain.position.set(0, 4.1, 0);
  const gateLanternCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.0,
  }));
  const gateLanternCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), gateLanternCoreMat);
  gateLanternCore.position.set(0, 3.62, 0);
  roadGateGroup.add(gateArch, gateHeader, gatePlaque, gateLanternChain, gateLanternCore);

  // 维斯特利亚蓝金纹章挂旗（沿礼拜堂与石拱门廊两侧微风摇曳）
  const bannerPivots = [];
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.25,
    roughness: 0.65,
    side: THREE.DoubleSide,
  }));
  [-3.8, 3.8].forEach((bx, bi) => {
    const piv = new THREE.Group();
    piv.position.set(bx, 5.2, -6.5);
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.76, 2.15)), bannerMat);
    cloth.position.y = -1.08;
    const goldTrim = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.14, 2.12)), brassGoldMat);
    goldTrim.position.set(0, -1.08, 0.02);
    piv.add(cloth, goldTrim);
    group.add(piv);
    bannerPivots.push({ piv, seed: bi * 1.7 });
  });

  /* ==========================================================================
   * 【四】东段（x: +9 ~ +24）· 白石拱桥、绿顶穹顶喷泉凉亭与 18.8m 发光四面钟楼
   * ========================================================================== */

  // 1. 精致白色石拱桥（跨过东侧运河直通喷泉凉亭与钟楼）
  const stoneBridge = H.createArchedBridge(tracker, {
    length: 7.6,
    width: 3.0,
    archHeight: 1.05,
    style: 'stone',
  });
  stoneBridge.position.set(9.6, -0.35, -4.35);
  stoneBridge.rotation.y = -0.2;
  group.add(stoneBridge);

  // 石拱桥桥头精雕白石桥墩与石灯笼
  const stoneLanterns = [];
  [
    [-11.8, -2.55],
    [-5.4, -2.55],
    [6.4, -2.55],
    [12.6, -2.55],
    [22.4, -2.1],
  ].forEach(([lx, lz]) => {
    const sl = H.createStoneLantern(tracker, { height: 1.65, color: 0xffd27d, withLight: false });
    sl.group.position.set(lx, 0, lz);
    group.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 2. 绿顶雕花穹顶喷泉凉亭（x: +15.2, z: -5.8）
  const pavilionGroup = new THREE.Group();
  pavilionGroup.position.set(15.2, 0.05, -5.8);
  group.add(pavilionGroup);

  // 三层八角白石基座台阶
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(3.35 - s * 0.28, 3.5 - s * 0.28, 0.22, 8)),
      whiteMarbleMat
    );
    step.position.y = 0.11 + s * 0.22;
    step.receiveShadow = true;
    pavilionGroup.add(step);
  }

  // 六根白石雕花立柱 + 柱础 + 柱头 + 侧背锻铁雕花栏板
  const colRadius = 2.48;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(ang) * colRadius;
    const cz = Math.sin(ang) * colRadius;
    const colBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.26, 0.46)), whiteMarbleMat);
    colBase.position.set(cx, 0.78, cz);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.2, 3.9, 10)), whiteMarbleMat);
    shaft.position.set(cx, 2.82, cz);
    shaft.castShadow = true;
    const capital = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.3, 0.18, 0.34, 8)), whiteMarbleMat);
    capital.position.set(cx, 4.86, cz);
    pavilionGroup.add(colBase, shaft, capital);

    // 在背面和两侧柱间加装典雅白石低矮弧形栏板（保留正面通透视角）
    if (i !== 0 && i !== 1) {
      const nextAng = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
      const mx = (cx + Math.cos(nextAng) * colRadius) * 0.5;
      const mz = (cz + Math.sin(nextAng) * colRadius) * 0.5;
      const bal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.62, 0.16)), whiteMarbleMat);
      bal.position.set(mx, 1.0, mz);
      bal.rotation.y = -((ang + nextAng) * 0.5) + Math.PI * 0.5;
      pavilionGroup.add(bal);
    }
  }

  // 雕花环梁檐口 + 氧化铜绿（#2f7a68）八角穹顶 + 8 条鎏金肋线 + 旋转镀金风向标
  const eaveRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.96, 2.74, 0.48, 8)), whiteMarbleMat);
  eaveRing.position.y = 5.24;
  const domeLower = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(2.76, 8, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)),
    patinaCopperMat
  );
  domeLower.position.y = 5.42;
  domeLower.scale.set(1, 0.88, 1);
  domeLower.castShadow = true;
  const cupola = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.62, 0.72, 8)), whiteMarbleMat);
  cupola.position.y = 7.98;
  const cupolaCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.68, 0.88, 8)), patinaCopperMat);
  cupolaCap.position.y = 8.76;
  pavilionGroup.add(eaveRing, domeLower, cupola, cupolaCap);

  // 穹顶 8 条鎏金装饰肋条
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.76, 0.045, 6, 16, Math.PI * 0.46)), brassGoldMat);
    rib.position.y = 5.42;
    rib.rotation.y = ang;
    pavilionGroup.add(rib);
  }

  // 随风旋转的镀金风向标
  const weatherVane = new THREE.Group();
  weatherVane.position.y = 9.25;
  const vaneStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.04, 0.82, 6)), brassGoldMat);
  vaneStem.position.y = 0.4;
  const vaneArrow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.05, 0.06, 0.06)), brassGoldMat);
  vaneArrow.position.y = 0.68;
  const vaneTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.28, 6)), brassGoldMat);
  vaneTip.rotation.z = -Math.PI * 0.5;
  vaneTip.position.set(0.62, 0.68, 0);
  weatherVane.add(vaneStem, vaneArrow, vaneTip);
  pavilionGroup.add(weatherVane);

  // 亭内三层雕花白石喷泉池 + 清澈波动水面
  const basinWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.58, 1.46, 0.62, 8)), whiteMarbleMat);
  basinWall.position.y = 0.96;
  const basinWaterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.48,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88,
  }));
  const basinWater = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.42, 1.42, 0.08, 16)), basinWaterMat);
  basinWater.position.y = 1.24;
  const fStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.28, 2.05, 10)), whiteMarbleMat);
  fStem.position.y = 2.02;
  const fBowl1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 0.42, 0.26, 12)), whiteMarbleMat);
  fBowl1.position.y = 1.88;
  const fBowl2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.24, 0.22, 12)), whiteMarbleMat);
  fBowl2.position.y = 2.68;
  const fNozzle = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.1,
  })));
  fNozzle.position.y = 3.18;
  pavilionGroup.add(basinWall, basinWater, fStem, fBowl1, fBowl2, fNozzle);

  // 喷泉银蓝魔导水幕自定义 GLSL Shader（平时轻柔低吟，整点报时爆发旋转星幕！）
  const veilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0.22 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xe0f2fe) },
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
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float spiral = sin(vUv.x * 37.699 + vUv.y * 14.0 - uTime * (2.6 + uBoost * 5.2));
        float ribbons = smoothstep(-0.2, 0.85, spiral);
        float sparkles = pow(max(0.0, sin(vUv.x * 62.83 + uTime * 3.5) * cos(vUv.y * 28.0 - uTime * 4.2)), 4.0);
        float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        vec3 col = mix(uColorA, uColorB, ribbons * 0.7 + sparkles * 0.8);
        float alpha = (0.14 + ribbons * 0.42 + sparkles * 0.55) * vFade * uBoost;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  }));
  const fountainVeil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.48, 3.85, 24, 1, true)), veilMat);
  fountainVeil.position.y = 3.1;
  pavilionGroup.add(fountainVeil);

  // 喷泉 3D 抛物线喷涌水柱粒子（64 颗晶莹水珠 InstancedMesh）
  const dropCount = 64;
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.075, 6, 6));
  const dropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdbf4ff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  const dropSpecs = [];
  for (let i = 0; i < dropCount; i++) {
    dropSpecs.push({
      arm: i % 8,
      phase: (i / dropCount) + Math.random() * 0.12,
      spread: 0.82 + (i % 4) * 0.16,
    });
  }
  pavilionGroup.add(dropInst);

  // 喷泉升腾魔导星环（报时演出用 3 道发光星环）
  const fountainRings = [];
  for (let r = 0; r < 3; r++) {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: r === 1 ? 0xfef08a : 0x7dd3fc,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.35 + r * 0.35, 0.045, 8, 32)), rMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 1.4;
    pavilionGroup.add(ring);
    fountainRings.push({ mesh: ring, mat: rMat, offset: r * 0.33 });
  }

  // 喷泉凉亭银蓝点光源（PointLight #3）
  const fountainLight = new THREE.PointLight(0x7dd3fc, 2.1, 14, 1.6);
  fountainLight.position.set(0, 3.0, 0.5);
  pavilionGroup.add(fountainLight);

  // 3. 高耸发光四面钟楼（x: +19.8, z: -8.6，高达 y = 18.8！）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(19.8, 0.05, -8.6);
  group.add(clockGroup);

  // 阶梯塔基 + 主石塔身 + 转角石垛与水平腰线
  const towerPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 2.2, 5.1)), quayStoneMat);
  towerPlinth.position.y = 1.1;
  const towerBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.2, 11.4, 4.2)), clockStoneMat);
  towerBody.position.y = 7.7;
  towerBody.castShadow = true;
  towerBody.receiveShadow = true;
  clockGroup.add(towerPlinth, towerBody);

  // 水平腰线装饰线脚
  [2.3, 6.2, 9.2, 13.45].forEach((ly) => {
    const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.65, 0.28, 4.65)), whiteMarbleMat);
    ledge.position.y = ly;
    clockGroup.add(ledge);
  });
  // 转角扶壁柱
  [[-2.05, -2.05], [2.05, -2.05], [-2.05, 2.05], [2.05, 2.05]].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 11.5, 0.48)), whiteMarbleMat);
    corner.position.set(cx, 7.8, cz);
    clockGroup.add(corner);
  });

  // 塔身中段细长彩窗
  const towerWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.1, 2.6)), coolWindowMat);
  towerWin.position.set(0, 4.6, 2.13);
  clockGroup.add(towerWin);

  // 四面巨型发光钟盘（y = 11.35）+ 立体黄铜时针/分针
  const clockDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.clockFace(),
    emissiveMap: worldTex.clockFace(),
    emissive: new THREE.Color(0xffe9a8),
    emissiveIntensity: 1.05,
    roughness: 0.22,
  }));
  const dialGeo = tracker.geo(new THREE.CircleGeometry(1.58, 32));
  const dialRimGeo = tracker.geo(new THREE.TorusGeometry(1.62, 0.12, 10, 32));

  const handPivots = [];
  const faceDirs = [
    { pos: [0, 11.35, 2.15], ry: 0, hasHands: true },
    { pos: [-2.15, 11.35, 0], ry: -Math.PI * 0.5, hasHands: true },
    { pos: [2.15, 11.35, 0], ry: Math.PI * 0.5, hasHands: false },
    { pos: [0, 11.35, -2.15], ry: Math.PI, hasHands: false },
  ];
  faceDirs.forEach((fd) => {
    const fg = new THREE.Group();
    fg.position.set(...fd.pos);
    fg.rotation.y = fd.ry;
    const dial = new THREE.Mesh(dialGeo, clockDialMat);
    const rim = new THREE.Mesh(dialRimGeo, brassGoldMat);
    fg.add(dial, rim);
    if (fd.hasHands) {
      const hrPiv = new THREE.Group();
      hrPiv.position.z = 0.06;
      const hrHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.92, 0.05)), ironMat);
      hrHand.position.y = 0.38;
      hrPiv.add(hrHand);

      const minPiv = new THREE.Group();
      minPiv.position.z = 0.09;
      const minHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 1.32, 0.05)), brassGoldMat);
      minHand.position.y = 0.56;
      minPiv.add(minHand);

      const pin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.1, 8, 8)), brassGoldMat);
      pin.position.z = 0.12;
      fg.add(hrPiv, minPiv, pin);
      handPivots.push({ hrPiv, minPiv });
    }
    clockGroup.add(fg);
  });

  // 钟盘辉光光晕 Sprite
  const clockHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffe090,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clockHalo = new THREE.Sprite(clockHaloMat);
  clockHalo.position.set(0, 11.35, 2.45);
  clockHalo.scale.set(6.2, 6.2, 1);
  clockGroup.add(clockHalo);

  // 开放式尖拱钟室（y = 13.55 ~ 15.65）+ 可摆动锻铜大钟 + 声波光环
  [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]].forEach(([px, pz]) => {
    const bPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 2.25, 0.42)), whiteMarbleMat);
    bPillar.position.set(px, 14.65, pz);
    clockGroup.add(bPillar);
  });
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 15.4, 0);
  const bellBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.72, 1.05, 14)), brassGoldMat);
  bellBody.position.y = -0.62;
  const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 8, 8)), ironMat);
  bellClapper.position.y = -1.16;
  bellPivot.add(bellBody, bellClapper);
  clockGroup.add(bellPivot);

  // 声波扩散光环（每次敲钟从钟室向外膨胀）
  const chimeWaves = [];
  for (let w = 0; w < 3; w++) {
    const wMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const wMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.75, 1.02, 32)), wMat);
    wMesh.position.set(0, 14.6, 0.8);
    clockGroup.add(wMesh);
    chimeWaves.push({ mesh: wMesh, mat: wMat, age: 99 });
  }
  let nextWaveIdx = 0;
  function emitChimeWave() {
    const cw = chimeWaves[nextWaveIdx % chimeWaves.length];
    nextWaveIdx++;
    cw.age = 0;
  }

  // 钟楼深蓝石板八角尖顶（y = 15.7 ~ 18.8）+ 四角哥特小尖塔 + 月轮鎏金针尖
  const towerSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.55, 3.65, 8)), slateRoofMat);
  towerSpire.position.y = 17.55;
  towerSpire.castShadow = true;
  [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85]].forEach(([px, pz]) => {
    const miniSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 1.65, 4)), slateRoofMat);
    miniSpire.rotation.y = Math.PI * 0.25;
    miniSpire.position.set(px, 16.4, pz);
    const miniTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), brassGoldMat);
    miniTip.position.set(px, 17.32, pz);
    clockGroup.add(miniSpire, miniTip);
  });
  const spireRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.08, 1.25, 6)), brassGoldMat);
  spireRod.position.y = 19.65;
  const spireOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), brassGoldMat);
  spireOrb.position.y = 20.25;
  clockGroup.add(towerSpire, spireRod, spireOrb);

  // 钟楼钟盘暖金点光源（PointLight #4）
  const clockLight = new THREE.PointLight(0xffd984, 2.3, 18, 1.5);
  clockLight.position.set(0, 11.4, 3.6);
  clockGroup.add(clockLight);

  /* ==========================================================================
   * 【五】全街 9 盏铸铁双头路灯、木长椅、花坛与红蓝璀璨枫树群
   * ========================================================================== */

  // 全街 9 盏铸铁双头路灯（严格仅 3 盏启用 PointLight，总 PointLight = 4 + 3 = 7！）
  const lampSpecs = [
    { x: -21.2, z: -2.65, light: false },
    { x: -16.2, z: 2.85, light: true },   // PointLight #5
    { x: -10.5, z: -2.65, light: false },
    { x: -4.6, z: 2.85, light: true },    // PointLight #6
    { x: 4.6, z: -2.65, light: false },
    { x: 7.2, z: 2.65, light: true },     // PointLight #7（桥头波浪点灯交互主灯！）
    { x: 11.8, z: -2.65, light: false },
    { x: 17.5, z: 2.85, light: false },
    { x: 21.8, z: -2.65, light: false },
  ];
  const streetLamps = [];
  lampSpecs.forEach((ls) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 4.3,
      doubleHead: true,
      color: 0xffcf7d,
      withLight: ls.light,
    });
    lamp.group.position.set(ls.x, 0, ls.z);
    group.add(lamp.group);

    // 每盏灯配一个波浪点灯爆发光环
    const burstMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const burstRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.72, 24)), burstMat);
    burstRing.position.set(ls.x, 4.42, ls.z);
    group.add(burstRing);

    streetLamps.push({ lamp, x: ls.x, z: ls.z, burstRing, burstMat, burstAge: 99 });
  });

  // 广场公园木长椅（4 座）
  [
    { x: -2.6, z: 1.95, ry: Math.PI },     // 长椅落座赏景微交互点
    { x: 3.1, z: 1.95, ry: Math.PI },
    { x: -17.6, z: 2.1, ry: Math.PI },
    { x: 14.2, z: 2.15, ry: Math.PI },
  ].forEach((bs) => {
    const bench = H.createWoodenBench(tracker, { scale: 1.04 });
    bench.position.set(bs.x, 0, bs.z);
    bench.rotation.y = bs.ry;
    group.add(bench);
  });

  // 广场石雕花坛（带双色花丛）
  const flowerColors = [0xef4444, 0x60a5fa, 0xc084fc, 0xfef08a];
  [-6.2, 6.0, 12.8, -19.2].forEach((fx, fi) => {
    const planter = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.56, 0.46, 8)), whiteMarbleMat);
    planter.position.set(fx, 0.23, -2.35);
    const bush = new THREE.Mesh(
      tracker.geo(new THREE.IcosahedronGeometry(0.56, 1)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85, flatShading: true }))
    );
    bush.position.set(fx, 0.62, -2.35);
    bush.scale.set(1.1, 0.72, 1.1);
    const blossom = new THREE.Mesh(
      tracker.geo(new THREE.IcosahedronGeometry(0.28, 0)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: flowerColors[fi % flowerColors.length],
        emissive: flowerColors[fi % flowerColors.length],
        emissiveIntensity: 0.18,
        roughness: 0.65,
        flatShading: true,
      }))
    );
    blossom.position.set(fx, 0.88, -2.35);
    group.add(planter, bush, blossom);
  });

  // 红蓝交错的璀璨枫树群（中远景 + 前景视差探枝）
  const trees = [];
  const treeSpecs = [
    // 西段红蓝枫林
    { x: -23.0, z: -5.4, style: 'mapleRed', scale: 1.28, seed: 1 },
    { x: -18.6, z: -5.2, style: 'mapleBlue', scale: 1.12, seed: 2 },
    { x: -11.4, z: -6.2, style: 'mapleRed', scale: 1.05, seed: 3 },
    { x: -7.0, z: -5.6, style: 'mapleBlue', scale: 1.24, seed: 4 },
    // 中段礼拜堂两侧呼应
    { x: -6.4, z: -10.8, style: 'mapleRed', scale: 1.35, seed: 5 },
    { x: 6.8, z: -5.8, style: 'mapleRed', scale: 1.18, seed: 6 },
    { x: 7.4, z: -11.2, style: 'mapleBlue', scale: 1.32, seed: 7 },
    // 东段桥畔与钟楼旁
    { x: 12.2, z: -7.8, style: 'mapleBlue', scale: 1.08, seed: 8 },
    { x: 17.6, z: -4.2, style: 'mapleRed', scale: 0.96, seed: 9 },
    { x: 23.2, z: -6.2, style: 'mapleBlue', scale: 1.26, seed: 10 },
    { x: 24.4, z: -10.5, style: 'mapleRed', scale: 1.3, seed: 11 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    tr.group.position.set(ts.x, 0, ts.z);
    group.add(tr.group);
    trees.push(tr);
  });

  /* ==========================================================================
   * 【六】远景天际线（层峦、旋转木帆风车、远方小镇剪影）与前景视差护栏枫枝
   * ========================================================================== */

  // 1. 远景连绵剪影山峦（z: -32 ~ -44）
  const mountainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263554,
    roughness: 0.95,
    flatShading: true,
  }));
  const farHillMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c2844,
    roughness: 0.96,
    flatShading: true,
  }));
  [
    [-34, -36, 22, 14, farHillMat],
    [-16, -34, 18, 12, mountainMat],
    [4, -38, 25, 16, farHillMat],
    [24, -35, 20, 13, mountainMat],
    [42, -37, 22, 15, farHillMat],
  ].forEach(([mx, mz, mr, mh, mat]) => {
    const hill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(mr, mh, 6)), mat);
    hill.position.set(mx, mh * 0.42 - 1.0, mz);
    hill.scale.set(1.5, 1, 0.72);
    group.add(hill);
  });

  // 2. 远方两座缓慢旋转的欧式木帆风车（风车叶片随 windStrength 动态变速！）
  const windmillSails = [];
  function buildDistantWindmill(wx, wy, wz, sc) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.scale.setScalar(sc);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.15, 1.85, 6.2, 8)), mountainMat);
    body.position.y = 3.1;
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.38, 1.65, 8)), farHillMat);
    cap.position.y = 6.9;
    const winDot = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.46, 0.62)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd27d }))
    );
    winDot.position.set(0, 3.6, 1.48);
    wg.add(body, cap, winDot);

    const sailHub = new THREE.Group();
    sailHub.position.set(0, 5.65, 1.42);
    const sailMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbe4f0, roughness: 0.85, side: THREE.DoubleSide }));
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i / 4) * Math.PI * 2;
      const spar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 4.4, 0.12)), darkOakMat);
      spar.position.y = 2.2;
      const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.92, 3.55)), sailMat);
      cloth.position.set(0.48, 2.45, 0.04);
      arm.add(spar, cloth);
      sailHub.add(arm);
    }
    wg.add(sailHub);
    group.add(wg);
    windmillSails.push({ hub: sailHub, speed: 0.48 + (wx > 0 ? 0.12 : 0) });
  }
  buildDistantWindmill(-19.5, 2.6, -27.5, 1.25);
  buildDistantWindmill(24.8, 3.2, -31.0, 1.15);

  // 3. 远方小镇哥特尖顶与暖光窗点剪影（z: -21 ~ -26）
  const distantGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffcf78, transparent: true, opacity: 0.85 }));
  const silhouetteHouses = [
    [-26, -22, 4.2, 6.2],
    [-14, -23.5, 4.6, 7.6],
    [-7.5, -24.5, 3.6, 8.8],
    [8.2, -23.5, 4.4, 7.4],
    [14.5, -24.0, 3.8, 9.2],
    [28.5, -22.5, 4.5, 6.8],
  ];
  silhouetteHouses.forEach(([sx, sz, sw, sh], idx) => {
    const b = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw, sh, 3.2)), mountainMat);
    b.position.set(sx, sh * 0.5 - 0.4, sz);
    const sp = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(sw * 0.62, 3.4, 4)), farHillMat);
    sp.rotation.y = Math.PI * 0.25;
    sp.position.set(sx, sh + 1.25, sz);
    group.add(b, sp);
    // 远方点点暖灯窗火
    for (let k = 0; k < 2; k++) {
      const dot = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.45, 0.62)), distantGlowMat);
      dot.position.set(sx + (k - 0.5) * 1.15, sh * 0.55 + (idx % 2) * 0.6, sz + 1.64);
      group.add(dot);
    }
  });

  // 4. 前景视差水岸石墩铁链护栏 + 低矮花簇 + 斜探入画的红蓝枫枝剪影（z: +3.5 ~ +5.4）
  const bollardGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.22, 0.72, 8));
  const bollardTopGeo = tracker.geo(new THREE.SphereGeometry(0.18, 8, 8));
  const chainMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.8 }));
  const bollardXs = [-22, -18, -14, -5.2, -1.6, 1.8, 5.4, 10.6, 14.8, 19.2, 22.8];
  bollardXs.forEach((bx, bi) => {
    const post = new THREE.Mesh(bollardGeo, whiteMarbleMat);
    post.position.set(bx, 0.36, 3.42);
    const orb = new THREE.Mesh(bollardTopGeo, whiteMarbleMat);
    orb.position.set(bx, 0.78, 3.42);
    group.add(post, orb);
    if (bi < bollardXs.length - 1) {
      const nx = bollardXs[bi + 1];
      const dist = nx - bx;
      if (dist <= 4.6) {
        const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, dist, 6)), chainMat);
        bar.rotation.z = Math.PI * 0.5;
        bar.position.set((bx + nx) * 0.5, 0.56, 3.42);
        group.add(bar);
      }
    }
  });

  // 前景两侧斜探入画的红蓝枫枝剪影（增强 HD-2D 景深视差）
  const fgBranches = [];
  [
    { x: -20.5, y: 1.8, z: 5.2, col: 0xdc2626, rz: -0.32, sc: 1.05 },
    { x: -12.6, y: 1.4, z: 5.6, col: 0x6366f1, rz: 0.28, sc: 0.88 },
    { x: 13.8, y: 1.5, z: 5.5, col: 0xef4444, rz: -0.26, sc: 0.92 },
    { x: 21.2, y: 1.9, z: 5.1, col: 0x93c5fd, rz: 0.34, sc: 1.08 },
  ].forEach((fb, fi) => {
    const fg = new THREE.Group();
    fg.position.set(fb.x, fb.y, fb.z);
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({ color: fb.col, roughness: 0.78, flatShading: true }));
    for (let k = 0; k < 3; k++) {
      const cl = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry((0.75 - k * 0.14) * fb.sc, 1)), bMat);
      cl.position.set((k - 1) * 0.65, (k % 2) * 0.35, 0);
      cl.scale.set(1.25, 0.72, 0.85);
      fg.add(cl);
    }
    fg.rotation.z = fb.rz;
    group.add(fg);
    fgBranches.push({ fg, baseRz: fb.rz, seed: fi * 2.3 });
  });

  /* ==========================================================================
   * 【七】额外微交互 3D 演出道具：长椅红蓝枫叶旋涡 + 运河抛币动画 + 好运星芒
   * ========================================================================== */

  // 1. 长椅落座红蓝枫叶微风旋涡（36 片交错红蓝枫叶 InstancedMesh）
  const vortexCount = 36;
  const vortexGeo = tracker.geo(new THREE.PlaneGeometry(0.36, 0.36));
  const vortexMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('maple'),
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const vortexInst = new THREE.InstancedMesh(vortexGeo, vortexMat, vortexCount);
  const vortexData = [];
  for (let i = 0; i < vortexCount; i++) {
    tmpCol.setHex(i % 2 === 0 ? 0xf87171 : 0x93c5fd);
    vortexInst.setColorAt(i, tmpCol);
    vortexData.push({
      ang: (i / vortexCount) * Math.PI * 2,
      rad: 0.9 + (i % 5) * 0.42,
      yOff: (i / vortexCount) * 3.2,
      spd: 1.8 + (i % 4) * 0.45,
    });
  }
  if (vortexInst.instanceColor) vortexInst.instanceColor.needsUpdate = true;
  vortexInst.position.set(-2.6, 0.25, 1.5);
  vortexInst.visible = false;
  group.add(vortexInst);

  // 2. 运河抛币银币 + 水面升腾金色好运星芒
  const coinMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfde68a,
      emissiveIntensity: 1.2,
      roughness: 0.14,
      metalness: 0.92,
    }))
  );
  coinMesh.visible = false;
  group.add(coinMesh);

  const wishStarCount = 18;
  const wishStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.09, 0));
  const wishStarMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wishStarInst = new THREE.InstancedMesh(wishStarGeo, wishStarMat, wishStarCount);
  wishStarInst.position.set(-8.6, -0.32, -4.15);
  wishStarInst.visible = false;
  group.add(wishStarInst);

  /* ==========================================================================
   * 【八】权威出口（buildPortalsFromMeta）与 5 大高质感微交互 + NPC
   * ========================================================================== */

  const positionOverrides = {
    garden: { x: -22.8, z: -0.6, spawnX: -20.6, spawnZ: 0.4, color: 0x60a5fa },
    graveyard_manor: { x: -22.2, z: 1.8, spawnX: -19.8, spawnZ: 1.5, color: 0xa78bfa },
    road: { x: 0.0, z: -2.0, spawnX: 0.0, spawnZ: -0.4, color: 0xfbbf24 },
    beach: { x: 22.8, z: 0.6, spawnX: 20.6, spawnZ: 0.6, color: 0x38bdf8 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 0.8];

  // 演出状态变量
  const fxState = {
    clockChimeTimer: 0,
    clockChimeTotal: 6.5,
    hourOffset: 0,
    chimeDialogIdx: 0,

    shopTimer: 0,
    shopTotal: 5.2,
    shopDialogIdx: 0,

    benchTimer: 0,
    benchTotal: 5.0,
    benchDialogIdx: 0,

    lampsWaveForced: false,

    coinTimer: -1,
    wishGlowTimer: 0,
    wishDialogIdx: 0,
  };

  const chimeDialogues = [
    '铛——！钟楼铜铃穿透暮雨鸣响，黄铜指针飞转一整圈，绿顶凉亭霎时化作冲天银蓝星幕与旋转水舞！',
    '整点钟声沿着运河水波荡向远方风车，喷泉的魔导星环托起漫天水雾，连红蓝枫叶也随节拍打旋。',
    '「听说在整点钟声与喷泉光舞交汇的瞬间抬头望去，利维莫尔镇会悄悄记下你心底最悠闲的愿望。」',
  ];

  const patisserieDialogues = [
    '橱窗里八瓶魔导药剂接连亮起霓虹星光！微服出行的爱丽丝端着优雅笑意，目光却一秒也没离开三层栗子蒙布朗。',
    '「希尔维亚！焦糖布丁刚出炉还冒着热气呢——嘘，多打包两盒藏进披风里，绝对不能被女仆长发现！」',
    '糖霜展示台轻快旋起，一串紫金气泡飘出檐下；你挑中一罐清凉的冰蓝薄荷星糖，唇齿间满是雪瓷般的甜香。',
    '店主朝你们眨了眨眼，悄悄多塞了三枚星辰曲奇：「三位气质非凡的小小姐，今日的秘密茶点，本店替您保密。」',
  ];

  const benchDialogues = [
    '你在礼拜堂前的木长椅稍作小憩，一阵温软晚风卷起红蓝双色枫叶在身畔打旋，运河倒映着一整街柔光。',
    '「难得不用应付贵族茶会的客套话，只听水声、钟声和细雨敲打石板……异世界的悠闲时光，就该如此。」',
    '彩窗的丁达尔斜光轻轻落在肩头，远方风车慢悠悠地转着，连呼吸也变得像热红茶般舒缓安宁。',
  ];

  const wishDialogues = [
    '银币划出银亮弧线坠入运河，水心绽开一圈发光涟漪，金色星芒袅袅升起——「愿公爵府灯火长明，岁岁平安。」',
    '叮咚一声清响落进桥下碧水，好运星辉随波轻漾——「愿三姐妹无论走多远，都能随时并肩回来吃焦糖布丁。」',
    '水面泛起澄澈微光与星尘，你笑着收起指尖：「今天的愿望很简单：愿明天的天气也适合晒太阳和散步。」',
  ];

  // 为 5 个微交互创建美观的地面提示符 FloorMarker
  const interactMarkers = [];
  function addInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }

  addInteractMarker(15.5, 0.2, 0x93c5fd);
  addInteractMarker(-14.2, -1.4, 0xc084fc);
  addInteractMarker(-2.6, 1.5, 0xf87171);
  addInteractMarker(7.2, 1.6, 0xfbbf24);
  addInteractMarker(-8.6, 1.2, 0x38bdf8);

  const interactables = [
    // 【创意亮点①】钟楼整点报时与喷泉光舞
    {
      id: 'clocktower_chime',
      label: '敲响钟楼大钟 · 触发整点报时与喷泉光舞',
      prompt: '按 [E] 敲响钟楼大钟 · 触发喷泉光舞',
      x: 15.5,
      z: 0.2,
      radius: 2.5,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.clockChimeTimer = fxState.clockChimeTotal;
        fxState.hourOffset += Math.PI / 6;
        playSfx('bell');
        emitChimeWave();
        water.triggerRipple(0.75, 0.5);
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 7.5, x: 16, y: 10, z: -4 });

        scheduleEvent(0.45, () => {
          playSfx('water');
          playSfx('crystal');
        });
        scheduleEvent(0.85, () => {
          playSfx('bell');
          emitChimeWave();
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 6.0, x: 19.8, y: 13.5, z: -6.5 });
        });
        scheduleEvent(1.75, () => {
          playSfx('bell');
          emitChimeWave();
          water.triggerRipple(0.75, 0.5);
        });

        const msg = chimeDialogues[fxState.chimeDialogIdx % chimeDialogues.length];
        fxState.chimeDialogIdx++;
        notify(msg, 4600);
      },
    },

    // 【创意亮点②】三姐妹微服甜点/魔导铺
    {
      id: 'violet_patisserie',
      label: '逛《月堇甜点与魔导铺》橱窗',
      prompt: '按 [E] 逛《月堇甜点魔导铺》点亮橱窗药剂',
      x: -14.2,
      z: -1.4,
      radius: 2.4,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.shopTimer = fxState.shopTotal;
        playSfx('magic');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xd8b4fe, intensity: 6.2, x: -14.5, y: 3.2, z: -3.6 });

        const msg = patisserieDialogues[fxState.shopDialogIdx % patisserieDialogues.length];
        fxState.shopDialogIdx++;
        notify(msg, 4800);
      },
    },

    // 3. 广场长椅落座赏景
    {
      id: 'plaza_bench_rest',
      label: '在礼拜堂前长椅小憩赏景',
      prompt: '按 [E] 落座广场长椅 · 赏红蓝枫叶雨',
      x: -2.6,
      z: 1.5,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.benchTimer = fxState.benchTotal;
        playSfx('wind');
        water.triggerRipple(0.46, 0.42);
        triggerAtmospherePulse({ color: 0xfda4af, intensity: 4.5, x: -2.6, y: 2.5, z: 1.0 });

        const msg = benchDialogues[fxState.benchDialogIdx % benchDialogues.length];
        fxState.benchDialogIdx++;
        notify(msg, 4400);
      },
    },

    // 4. 敲击滨水石桥路灯·全街波浪点灯
    {
      id: 'bridge_lamp_wave',
      label: '轻叩桥头铸铁路灯 · 全街多米诺波浪点灯',
      prompt: '按 [E] 敲击桥头路灯 · 触发全街波浪点灯',
      x: 7.2,
      z: 1.6,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.lampsWaveForced = !fxState.lampsWaveForced;
        const targetOn = fxState.lampsWaveForced;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xffd27d, intensity: 6.5, x: 7.2, y: 4.2, z: 1.6 });

        // 按距离桥头 x = 7.2 的远近多米诺依次点亮并绽放暖金光环
        streetLamps.forEach((sl) => {
          const delay = Math.abs(sl.x - 7.2) * 0.042;
          scheduleEvent(delay, () => {
            sl.lamp.setForcedOn(targetOn);
            sl.burstAge = 0;
          });
        });
        scheduleEvent(0.32, () => playSfx('crystal'));
        scheduleEvent(0.68, () => playSfx('chime'));

        notify(
          targetOn
            ? '清脆的敲击声沿灯柱传开——全街九盏铸铁双头路灯如多米诺金潮般逐次盛放，湿滑石砖映出一条星光长河！'
            : '你轻叩灯柱收束魔导辉光，全街路灯如潮汐般依次转入随昼夜晴雨呼吸的自然柔光模式。',
          4400
        );
      },
    },

    // 5. 运河深木拱桥投币许愿
    {
      id: 'canal_coin_wish',
      label: '倚栏向运河深木拱桥下抛下许愿银币',
      prompt: '按 [E] 向运河桥下抛下许愿银币',
      x: -8.6,
      z: 1.2,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.coinTimer = 0;
        playSfx('crystal');
        scheduleEvent(0.48, () => {
          playSfx('water');
          water.triggerRipple(0.32, 0.45);
          fxState.wishGlowTimer = 3.8;
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 5.2, x: -8.6, y: 1.8, z: -3.8 });
        });

        const msg = wishDialogues[fxState.wishDialogIdx % wishDialogues.length];
        fxState.wishDialogIdx++;
        notify(msg, 4400);
      },
    },
  ];

  // NPC 彩蛋：贝阿特丽丝
  const npcs = [
    {
      spriteId: 'beatrice',
      name: '贝阿特丽丝',
      x: -11.2,
      z: 0.8,
      height: 2.38,
      facing: 1,
      greeting: '希尔维亚！嘘——我悄悄把女仆长甩掉了，这家紫色棚布铺子的新出炉焦糖布丁超绝，快陪我去看看！',
    },
  ];

  /* ==========================================================================
   * 【九】每帧动态渲染更新循环 update(dt, elapsed, env)
   * ========================================================================== */

  const dummy = new THREE.Object3D();

  function update(dt, elapsed, env) {
    const rain = env.rainIntensity || 0;
    const wind = env.windStrength || 0.3;
    const dusk = env.duskFactor || 0;
    const night = env.nightFactor || 0;
    const lightning = env.lightningFlash || 0;
    const nightWarmth = 0.35 + dusk * 0.65 + night * 1.1;

    // 1. 执行安全定时事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= dt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 雨天湿滑石砖动态粗糙度 + 高光薄积水响应
    plazaFloorMat.roughness = THREE.MathUtils.lerp(0.66, 0.16, rain);
    plazaFloorMat.metalness = THREE.MathUtils.lerp(0.1, 0.32, rain);
    puddleMat.opacity = 0.1 + rain * 0.52;

    // 3. 运河水面 + 贡多拉小艇轻晃
    water.update(elapsed, env);
    boatGroup.position.y = -0.44 + Math.sin(elapsed * 1.8) * 0.045;
    boatGroup.rotation.z = Math.sin(elapsed * 1.35) * 0.04;
    boatGroup.rotation.x = Math.cos(elapsed * 1.1) * 0.025;
    boatLanternMat.emissiveIntensity = 0.8 + nightWarmth * 1.3;

    // 4. 礼拜堂彩窗、玫瑰窗与暖窗联动昼夜雷电
    roseWin.update(elapsed, env);
    for (const gw of gothicWindows) gw.update(elapsed, env);
    warmWindowMat.emissiveIntensity = 0.35 + dusk * 0.8 + night * 1.35 + lightning * 0.5;
    coolWindowMat.emissiveIntensity = 0.4 + dusk * 0.45 + night * 0.85 + lightning * 0.9;
    chapelLight.intensity = 1.2 + dusk * 1.1 + night * 1.6 + lightning * 2.5 + (fxState.benchTimer > 0 ? 1.0 : 0);
    gateLanternCoreMat.emissiveIntensity = 1.0 + nightWarmth * 1.2;
    distantGlowMat.opacity = THREE.MathUtils.clamp(0.18 + dusk * 0.52 + night * 0.78, 0.15, 0.96);

    // 5. 全街路灯、石灯笼、路灯多米诺爆发光环
    for (const sl of streetLamps) {
      sl.lamp.update(elapsed, env);
      if (sl.burstAge < 1.1) {
        sl.burstAge += dt;
        const p = sl.burstAge / 1.1;
        const sc = 0.8 + p * 3.6;
        sl.burstRing.scale.set(sc, sc, 1);
        sl.burstMat.opacity = (1 - p) * 0.85;
      } else {
        sl.burstMat.opacity = 0;
      }
    }
    for (const st of stoneLanterns) st.update(elapsed, env);

    // 6. 枫树群、前景枫枝、招牌、挂旗、烟囱青烟与远景风车响应风力
    for (const tr of trees) tr.update(elapsed, env);
    for (const fb of fgBranches) {
      fb.fg.rotation.z = fb.baseRz + Math.sin(elapsed * (1.5 + wind * 2.1) + fb.seed) * (0.025 + wind * 0.05);
    }
    for (const bp of bannerPivots) {
      bp.piv.rotation.x = Math.sin(elapsed * (2.2 + wind * 3.0) + bp.seed) * (0.08 + wind * 0.16);
    }
    signBoardPivot.rotation.x = Math.sin(elapsed * (1.6 + wind * 2.4)) * (0.04 + wind * 0.08);
    weatherVane.rotation.y = Math.sin(elapsed * 0.55) * 0.65 + wind * 0.8;

    for (const wm of windmillSails) {
      wm.hub.rotation.z -= dt * (wm.speed + wind * 1.35);
    }

    for (const sp of smokePuffs) {
      const cyc = (sp.phase + elapsed * (0.16 + wind * 0.12)) % 1.0;
      sp.sp.position.set(
        -16.9 - cyc * (1.2 + wind * 2.4) + Math.sin(elapsed * 1.4 + sp.phase * 6) * 0.18,
        10.7 + cyc * 3.8,
        -7.4 + Math.cos(elapsed * 1.1 + sp.phase * 5) * 0.2
      );
      const sc = 0.65 + cyc * 1.65;
      sp.sp.scale.set(sc, sc, 1);
    }

    // 7. 【创意亮点①】钟楼整点报时与喷泉光舞 3D 实时演出
    let chimeBoost = 0;
    if (fxState.clockChimeTimer > 0) {
      fxState.clockChimeTimer = Math.max(0, fxState.clockChimeTimer - dt);
      const tNorm = 1 - fxState.clockChimeTimer / fxState.clockChimeTotal;
      chimeBoost = Math.sin(tNorm * Math.PI);
    }

    // 钟楼指针：平时优雅慢走，整点报时疾速旋转 2 整圈
    const chimeSpin = fxState.clockChimeTimer > 0
      ? (1 - fxState.clockChimeTimer / fxState.clockChimeTotal) * Math.PI * 4
      : 0;
    for (const hp of handPivots) {
      hp.minPiv.rotation.z = -(elapsed * 0.12 + chimeSpin);
      hp.hrPiv.rotation.z = -(elapsed * 0.01 + fxState.hourOffset + chimeSpin / 12);
    }
    clockDialMat.emissiveIntensity = 0.72 + nightWarmth * 0.65 + chimeBoost * 1.65;
    clockHaloMat.opacity = Math.min(0.95, 0.3 + nightWarmth * 0.28 + chimeBoost * 0.52);
    const haloScale = 5.8 + chimeBoost * 3.4;
    clockHalo.scale.set(haloScale, haloScale, 1);
    clockLight.intensity = 1.6 + nightWarmth * 1.3 + chimeBoost * 3.8;

    // 塔顶锻铜大钟摆荡 + 声波扩散环
    const bellAmp = 0.04 + chimeBoost * 0.52;
    bellPivot.rotation.z = Math.sin(elapsed * (chimeBoost > 0.05 ? 9.2 : 1.5)) * bellAmp;
    for (const cw of chimeWaves) {
      if (cw.age < 1.6) {
        cw.age += dt;
        const p = cw.age / 1.6;
        const sc = 1.0 + p * 6.8;
        cw.mesh.scale.set(sc, sc, 1);
        cw.mat.opacity = (1 - p) * 0.85;
      } else {
        cw.mat.opacity = 0;
      }
    }

    // 喷泉水柱粒子（64 颗抛物线弧线，报时期间 2.4 倍冲天旋转光舞！）
    const jetHeight = 1.65 + chimeBoost * 2.45;
    const swirlSpeed = 0.35 + chimeBoost * 3.2;
    for (let i = 0; i < dropCount; i++) {
      const ds = dropSpecs[i];
      const t = (ds.phase + elapsed * (0.62 + chimeBoost * 0.58)) % 1.0;
      const ang = (ds.arm / 8) * Math.PI * 2 + elapsed * swirlSpeed + t * chimeBoost * 1.8;
      const rad = 0.12 + t * 1.15 * ds.spread;
      const y = 3.1 + Math.sin(t * Math.PI) * jetHeight - t * t * 1.85;
      dummy.position.set(Math.cos(ang) * rad, Math.max(1.25, y), Math.sin(ang) * rad);
      const sc = (0.7 + Math.sin(t * Math.PI) * 0.65) * (1 + chimeBoost * 0.55);
      dummy.scale.setScalar(sc);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      dropInst.setMatrixAt(i, dummy.matrix);
    }
    dropInst.instanceMatrix.needsUpdate = true;

    // 喷泉银蓝魔导水幕 GLSL + 升腾星环
    veilMat.uniforms.uTime.value = elapsed;
    veilMat.uniforms.uBoost.value = 0.16 + night * 0.12 + chimeBoost * 0.92;
    fountainLight.intensity = 1.5 + nightWarmth * 0.95 + chimeBoost * 4.2;
    basinWaterMat.emissiveIntensity = 0.42 + chimeBoost * 1.35;

    for (const fr of fountainRings) {
      if (chimeBoost > 0.02) {
        const p = (elapsed * 0.55 + fr.offset) % 1.0;
        fr.mesh.position.y = 1.45 + p * 4.2;
        const sc = 0.85 + p * 0.75;
        fr.mesh.scale.set(sc, sc, 1);
        fr.mat.opacity = Math.sin(p * Math.PI) * chimeBoost * 0.9;
      } else {
        fr.mat.opacity = 0;
      }
    }

    // 8. 【创意亮点②】三姐妹微服甜点魔导铺橱窗波浪发光 + 魔法气泡
    let shopBoost = 0;
    if (fxState.shopTimer > 0) {
      fxState.shopTimer = Math.max(0, fxState.shopTimer - dt);
      shopBoost = Math.sin((1 - fxState.shopTimer / fxState.shopTotal) * Math.PI);
    }
    cakeTurntable.rotation.y += dt * (0.45 + shopBoost * 3.4);
    shopLight.intensity = 1.4 + nightWarmth * 1.05 + shopBoost * 3.2;

    for (const pt of potionItems) {
      const wave = shopBoost > 0.02
        ? Math.max(0, Math.sin(elapsed * 7.5 - pt.idx * 0.75)) * shopBoost
        : 0;
      pt.mat.emissiveIntensity = 0.55 + nightWarmth * 0.45 + wave * 3.4;
      pt.group.position.y = pt.baseY + wave * 0.18;
      pt.group.rotation.y = elapsed * (0.4 + wave * 3.2);
    }
    for (const fb of fairyBulbs) {
      const shimmer = 0.7 + 0.3 * Math.sin(elapsed * 4.2 + fb.idx * 0.8);
      const wave = shopBoost * (0.5 + 0.5 * Math.sin(elapsed * 10 - fb.idx * 0.65));
      fb.mat.emissiveIntensity = (0.75 + nightWarmth * 1.0) * shimmer + wave * 2.8;
    }

    bubbleInst.visible = shopBoost > 0.02;
    if (bubbleInst.visible) {
      bubbleMat.opacity = shopBoost * 0.88;
      const prog = 1 - fxState.shopTimer / fxState.shopTotal;
      for (let i = 0; i < bubbleCount; i++) {
        const bd = bubbleData[i];
        const rise = (prog * bd.speed * 2.2 + bd.phase * 0.12) % 1.0;
        dummy.position.set(
          bd.ox + Math.sin(elapsed * 2.4 + bd.phase) * 0.36,
          rise * 3.9,
          bd.oz + Math.cos(elapsed * 2.0 + bd.phase) * 0.32
        );
        dummy.rotation.set(elapsed * 1.8 + bd.phase, elapsed * 2.2, 0);
        dummy.scale.setScalar(bd.scale * Math.sin(rise * Math.PI));
        dummy.updateMatrix();
        bubbleInst.setMatrixAt(i, dummy.matrix);
      }
      bubbleInst.instanceMatrix.needsUpdate = true;
    }

    // 9. 长椅落座赏景 · 红蓝枫叶微风旋涡演出
    if (fxState.benchTimer > 0) {
      fxState.benchTimer = Math.max(0, fxState.benchTimer - dt);
      const bPow = Math.sin((1 - fxState.benchTimer / fxState.benchTotal) * Math.PI);
      vortexInst.visible = true;
      vortexMat.opacity = bPow * 0.92;
      for (let i = 0; i < vortexCount; i++) {
        const vd = vortexData[i];
        const a = vd.ang + elapsed * vd.spd;
        const y = (vd.yOff + elapsed * 0.75) % 3.4;
        const r = vd.rad * (0.72 + 0.32 * Math.sin(y * 1.1));
        dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        dummy.rotation.set(elapsed * 2.4 + i, elapsed * 3.1, Math.sin(elapsed * 2 + i));
        dummy.scale.setScalar(0.85 + 0.35 * Math.sin(elapsed * 3 + i));
        dummy.updateMatrix();
        vortexInst.setMatrixAt(i, dummy.matrix);
      }
      vortexInst.instanceMatrix.needsUpdate = true;
    } else {
      vortexInst.visible = false;
    }

    // 10. 运河抛币动画 + 好运星芒升腾（银币优雅抛向北侧深木拱桥下宽阔运河水心）
    if (fxState.coinTimer >= 0) {
      fxState.coinTimer += dt;
      const p = fxState.coinTimer / 0.5;
      if (p <= 1.0) {
        coinMesh.visible = true;
        coinMesh.position.set(
          -8.6,
          1.25 + Math.sin(p * Math.PI) * 2.15 - p * 1.7,
          0.95 - p * 5.1
        );
        coinMesh.rotation.x = elapsed * 18;
        coinMesh.rotation.z = elapsed * 9;
      } else {
        coinMesh.visible = false;
        fxState.coinTimer = -1;
      }
    }

    if (fxState.wishGlowTimer > 0) {
      fxState.wishGlowTimer = Math.max(0, fxState.wishGlowTimer - dt);
      const wPow = Math.sin((1 - fxState.wishGlowTimer / 3.8) * Math.PI);
      wishStarInst.visible = true;
      wishStarMat.opacity = wPow * 0.92;
      for (let i = 0; i < wishStarCount; i++) {
        const p = ((1 - fxState.wishGlowTimer / 3.8) * 1.4 + i / wishStarCount) % 1.0;
        const a = i * 1.35 + elapsed * 2.4;
        const r = 0.25 + p * 0.95;
        dummy.position.set(Math.cos(a) * r, p * 3.2, Math.sin(a) * r);
        dummy.rotation.set(elapsed * 3, elapsed * 4 + i, 0);
        dummy.scale.setScalar(Math.sin(p * Math.PI) * 1.15);
        dummy.updateMatrix();
        wishStarInst.setMatrixAt(i, dummy.matrix);
      }
      wishStarInst.instanceMatrix.needsUpdate = true;
    } else {
      wishStarInst.visible = false;
    }

    // 11. 更新出口与微交互地面提示符
    for (const pm of portalMarkers) pm.update(elapsed);
    for (const im of interactMarkers) im.update(elapsed);
  }

  function dispose() {
    scheduledEvents.length = 0;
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
global.__WORLD3D_SCENES__["town"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
