/**
 * js/world3d/layers/manor_escape_night/props.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 英雄道具小景与原著微交互层（R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与 headless Node 安全退化铁律：
 *   - R5 英雄级核心细致物品景：
 *       1) 仓促逃亡行囊遗迹组（-5.75, -1.68）：倒伏雪松断木、半埋马鞍棕缝线皮行囊、威斯特利亚银质斗篷扣、
 *          倾倒微亮黄铜防风提灯（withLight: false，残焰颤动 + 雪面暖晕）、火漆折地图、匆忙捆扎的账簿契据；
 *       2) 风雪界碑与倾斜守夜灯柱（-11.80, -2.18）：退让至北侧雪径边缘（彻底清出主角正面视线），
 *          定制 ExtrudeGeometry 哥特斜角刻字里程界碑 + 贴檐垂雪帽 + 微倾 H.createCarvedLanternPost；
 *       3) 深雪车辙与断辕木轮残痕（2.72, 2.12）：高抬清晰辨识的铁箍马车断轮、劈裂板根树桩与残破辕木。
 *   - R6 次级微细节：焦黑飘灰羊皮纸残片、哑光风蚀贴地雪脊、断松枝、冻土碎石与覆雪矮冷杉灌丛。
 *   - R8 3 处克制催泪的原著转折点 [E] 微交互（近距离渐显霜环、待机零黄环零浮菱，与出口/原交互零重叠）。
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

function sampleGroundY(wx, wz) {
  let y = 0;
  if (wz < -2.65) {
    const d = -2.65 - wz;
    const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
    y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
    if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
  } else if (wz > 3.25) {
    y += Math.min(1.4, (wz - 3.25) * 0.22);
  }
  if (wx < -19.6) {
    y += Math.min(3.8, (-19.6 - wx) * 0.42);
  }
  const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
  y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
  return y;
}

/**
 * 绘制高清风化刻字里程界碑贴图：「威斯特利亚公爵领 · 往北境官道」
 */
function createMilestoneInscriptionTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(7741);

  // 风化花岗青灰石面底色
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0.0, '#6e7c94');
  bg.addColorStop(0.45, '#59677e');
  bg.addColorStop(1.0, '#3e4a5e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 石材风化斑驳颗粒与裂纹
  for (let i = 0; i < 650; i++) {
    const px = rng() * 384;
    const py = rng() * 512;
    const sz = 1.5 + rng() * 4.5;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(218,232,250,0.08)' : 'rgba(18,24,38,0.12)';
    ctx.fillRect(px, py, sz, sz);
  }

  // 凿刻石框线
  ctx.strokeStyle = 'rgba(22, 30, 46, 0.72)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 22, 344, 468);
  ctx.strokeStyle = 'rgba(214, 232, 255, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 30, 328, 452);

  // 顶部威斯特利亚八芒冰晶纹章浮雕
  const cx = 192;
  const cy = 104;
  ctx.strokeStyle = '#dbeafe';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 48 : 28;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();

  // 石刻阴影 + 雪霜嵌字：「威斯特利亚公爵领」「往北境官道」
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  function drawChiseledText(text, x, y, font) {
    ctx.font = font;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillText(text, x - 2, y - 2);
    ctx.fillStyle = '#e8f3ff';
    ctx.fillText(text, x, y);
  }

  drawChiseledText('威斯特利亚公爵领', 192, 198, 'bold 31px "Microsoft YaHei", "PingFang SC", Georgia, serif');

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(54, 234);
  ctx.lineTo(330, 234);
  ctx.stroke();

  drawChiseledText('往北境官道', 192, 286, 'bold 34px "Microsoft YaHei", "PingFang SC", Georgia, serif');
  drawChiseledText('NORTHERN HIGHWAY →', 192, 336, 'bold 17px Georgia, serif');

  // 指向东侧官道的深凿石箭标
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(86, 392);
  ctx.lineTo(286, 392);
  ctx.moveTo(246, 366);
  ctx.lineTo(290, 392);
  ctx.lineTo(246, 418);
  ctx.stroke();

  drawChiseledText('距澄岚驿 · 十二里', 192, 446, '18px "Microsoft YaHei", "PingFang SC", serif');

  // 顶部积雪挂霜覆盖与石缝雪痕
  const frostTop = ctx.createLinearGradient(0, 0, 0, 74);
  frostTop.addColorStop(0.0, 'rgba(236, 246, 255, 0.86)');
  frostTop.addColorStop(0.55, 'rgba(220, 238, 255, 0.34)');
  frostTop.addColorStop(1.0, 'rgba(220, 238, 255, 0.0)');
  ctx.fillStyle = frostTop;
  ctx.fillRect(0, 0, 384, 74);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制散开一角的火漆折地图贴图（公爵府、西林引水渠与北境官道炭笔急圈路线）
 */
function createEscapeMapTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 旧羊皮纸折痕基底
  const bg = ctx.createLinearGradient(0, 0, 384, 256);
  bg.addColorStop(0.0, '#efe3c6');
  bg.addColorStop(0.5, '#e2d1ae');
  bg.addColorStop(1.0, '#cab58d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 256);

  // 纸边火燎焦黑痕
  const charGrad = ctx.createRadialGradient(34, 28, 4, 34, 28, 72);
  charGrad.addColorStop(0.0, 'rgba(24, 14, 10, 0.82)');
  charGrad.addColorStop(0.55, 'rgba(92, 42, 18, 0.35)');
  charGrad.addColorStop(1.0, 'rgba(92, 42, 18, 0)');
  ctx.fillStyle = charGrad;
  ctx.fillRect(0, 0, 120, 110);

  // 十字折痕阴影
  ctx.strokeStyle = 'rgba(84, 62, 38, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(192, 0); ctx.lineTo(192, 256);
  ctx.moveTo(0, 128); ctx.lineTo(384, 128);
  ctx.stroke();

  // 手绘等高线、河谷与北境官道路线
  ctx.strokeStyle = 'rgba(66, 52, 36, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 178);
  ctx.bezierCurveTo(118, 160, 176, 112, 246, 108);
  ctx.bezierCurveTo(290, 104, 326, 78, 356, 58);
  ctx.stroke();

  // 炭笔匆忙画出的双圈与逃亡虚线
  ctx.strokeStyle = '#8b1e24';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(74, 168);
  ctx.quadraticCurveTo(190, 144, 322, 74);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(322, 74, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(322, 74, 16, 0, Math.PI * 2);
  ctx.stroke();

  // 右下角裂开的绯红威斯特利亚火漆印
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(324, 206, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 180, 0.52)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(324, 206, 15, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制可读性极佳的做旧马鞍棕缝线皮革纹理（P1-4）
 */
function createSaddleLeatherTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(4109);

  const bg = ctx.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0.0, '#9a603a');
  bg.addColorStop(0.5, '#834e2c');
  bg.addColorStop(1.0, '#6b3e22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // 皮革细微颗粒与折痕擦亮痕迹
  for (let i = 0; i < 420; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const sz = 1.2 + rng() * 3.2;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(205,152,104,0.12)' : 'rgba(42,20,10,0.14)';
    ctx.fillRect(x, y, sz, sz);
  }
  // 边缘旧化磨亮浅棕高光
  ctx.strokeStyle = 'rgba(210,162,112,0.36)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  // 精细米白马鞍双道锁边车线（Saddle Stitching）
  ctx.strokeStyle = 'rgba(244,228,198,0.82)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(16, 16, 224, 224);
  ctx.strokeRect(24, 24, 208, 208);
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建贴地柔和风蚀哑光雪脊几何（四周平滑压入地面，零光滑肥皂蛋）
 */
function createWindDriftSnowGeo(THREE, width, depth, height, seed = 1.0, worldX = null, worldZ = null) {
  const geo = new THREE.PlaneGeometry(width, depth, 20, 10);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const baseGroundY = (worldX !== null && worldZ !== null) ? sampleGroundY(worldX, worldZ) : 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / hw;
    const nz = z / hd;
    const r2 = nx * nx + nz * nz;
    const wave = 1.0 + 0.16 * Math.sin(nx * 3.2 + seed) + 0.10 * Math.cos(nz * 2.8 - seed * 1.3);
    const env = Math.max(0, 1.0 - r2 / (wave * wave));
    const ridge = Math.pow(env, 1.7) * height * (0.82 + 0.18 * Math.sin(nx * 5.2 + seed * 2.1));
    const terrainDelta = (worldX !== null && worldZ !== null)
      ? (sampleGroundY(worldX + x, worldZ + z) - baseGroundY)
      : 0;
    pos.setY(i, terrainDelta - 0.022 + ridge);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建贴合哥特尖顶界碑轮廓的外垂 sculpted 雪帽（彻底取代圆面包球）
 */
function createFittedGothicSteleSnowCapGeo(THREE) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.37, 0.90);
  shape.quadraticCurveTo(-0.31, 1.21, 0, 1.38);
  shape.quadraticCurveTo(0.31, 1.21, 0.37, 0.90);
  shape.lineTo(0.31, 0.87);
  shape.quadraticCurveTo(0.24, 1.12, 0, 1.26);
  shape.quadraticCurveTo(-0.24, 1.12, -0.31, 0.87);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0.34, -0.16);
  return geo;
}

/**
 * 构建带板根扩张与锯齿劈裂茬口的自然断树桩（彻底消除圆柱+圆球蘑菇造型）
 */
function createSplitTreeStumpGeo(THREE, seed = 7.3) {
  const rSegs = 16;
  const hSegs = 8;
  const ringVerts = rSegs + 1;
  const positions = new Float32Array(((hSegs + 1) * ringVerts + 1) * 3);
  const uvs = new Float32Array(((hSegs + 1) * ringVerts + 1) * 2);
  const indices = [];

  for (let i = 0; i <= hSegs; i++) {
    const t = i / hSegs;
    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      // 底部 4 条强壮伸展板根（buttress root flare）
      const rootWave = 0.5 + 0.5 * Math.cos(theta * 4.0 + seed);
      const flare = Math.pow(1.0 - t, 2.4) * (0.09 + 0.16 * Math.pow(rootWave, 1.6));
      const baseR = 0.175 - t * 0.028 + flare + Math.sin(theta * 7.0 + seed) * 0.008;
      // 顶部参差锯齿劈裂高度（一侧劈高、一侧斜裂低凹）
      const splitH = 0.42 + 0.17 * Math.sin(theta + 0.6) + 0.065 * Math.cos(theta * 3.0 - seed) + 0.035 * Math.sin(theta * 5.0);
      const y = -0.06 + t * splitH;
      const vi = i * ringVerts + j;
      positions[vi * 3] = Math.cos(theta) * baseR;
      positions[vi * 3 + 1] = y;
      positions[vi * 3 + 2] = Math.sin(theta) * baseR;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t;
    }
  }
  for (let i = 0; i < hSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  // 凹陷劈裂心材顶面
  const centerIdx = (hSegs + 1) * ringVerts;
  positions[centerIdx * 3] = 0;
  positions[centerIdx * 3 + 1] = 0.34;
  positions[centerIdx * 3 + 2] = 0;
  uvs[centerIdx * 2] = 0.5;
  uvs[centerIdx * 2 + 1] = 0.5;
  const topStart = hSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(topStart + j, centerIdx, topStart + j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_props_layer';
  const rng = makeSeededRng(20261255);

  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 精制材质库
  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c4232,
    bumpMap: bumpWood,
    bumpScale: 0.026,
    roughnessMap: roughWood,
    roughness: 0.86,
  }));

  const splinterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b744f,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.80,
  }));

  const charredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a1f1c,
    bumpMap: bumpWood,
    bumpScale: 0.02,
    roughness: 0.92,
  }));

  // P1-4：可读马鞍棕做旧缝线皮革材质（彻底告别漆黑难辨行囊）
  const saddleLeatherTex = createSaddleLeatherTex(THREE, tracker);
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: saddleLeatherTex ? 0xffffff : 0x8e5734,
    ...(saddleLeatherTex ? { map: saddleLeatherTex } : {}),
    bumpMap: bumpWood,
    bumpScale: 0.010,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const leatherDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5e371f,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const silverMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6effa,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.24,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 1.0,
  }));

  const royalEnamelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 1.0,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4a652,
    bumpMap: bumpIron,
    bumpScale: 0.010,
    roughness: 0.30,
    metalness: 0.88,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.40,
    metalness: 0.84,
  }));

  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x71819a,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.07,
  }));

  // P0-5：纯粹哑光自然风雪材质（roughness 0.88，clearcoat = 0，彻底消灭肥皂塑料感）
  const snowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3effc,
    roughness: 0.88,
    metalness: 0.02,
  }));

  // P1-2：晶莹纤细半透明冰凌材质
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe2f5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.10,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const watchLanterns = [];

  /* ==========================================================================
   * 【一】R5 英雄景 1：仓促逃亡行囊遗迹组（x: -5.75, z: -1.68）
   *   倒伏雪松旁半埋雪中的皮质行囊、威斯特利亚银质斗篷扣、倾倒微亮黄铜防风提灯(withLight: false)、
   *   散开一角的火漆折地图、匆忙捆扎的账簿契据（H.createDetailedBookstack）
   * ========================================================================== */
  const satchelGroup = new THREE.Group();
  satchelGroup.name = 'escape_satchel_vignette';
  const satchelY = sampleGroundY(-5.75, -1.68);
  satchelGroup.position.set(-5.75, satchelY, -1.68);
  group.add(satchelGroup);

  satchelGroup.add(H.createContactShadowDecal(tracker, { w: 2.85, d: 2.05, opacity: 0.46, y: 0.016 }));

  // 1. 倒伏雪松残干（斜卧在遗迹后缘，带断茬与顶雪层）
  const logGroup = new THREE.Group();
  logGroup.position.set(-0.22, 0.20, -0.36);
  logGroup.rotation.set(0.06, 0.26, Math.PI * 0.48);
  const logBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 2.35, 9)), darkBarkMat);
  logBody.castShadow = true;
  const logSnow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.19, 2.05, 7, 1, false, -0.9, 1.8)), snowMat);
  logSnow.position.set(-0.06, 0, 0.03);
  logGroup.add(logBody, logSnow);
  satchelGroup.add(logGroup);

  // 2. 半埋积雪的皮质逃亡行囊（ExtrudeGeometry 圆角皮袋 + 敞开皮盖 + 黄铜搭扣 + 垂落背带）
  const bagGroup = new THREE.Group();
  bagGroup.position.set(-0.28, 0.04, 0.14);
  bagGroup.rotation.set(0.12, 0.42, -0.18);

  const bagShape = new THREE.Shape();
  bagShape.moveTo(-0.28, 0);
  bagShape.lineTo(0.28, 0);
  bagShape.quadraticCurveTo(0.34, 0.02, 0.33, 0.12);
  bagShape.lineTo(0.30, 0.34);
  bagShape.quadraticCurveTo(0.28, 0.42, 0.20, 0.43);
  bagShape.lineTo(-0.20, 0.43);
  bagShape.quadraticCurveTo(-0.28, 0.42, -0.30, 0.34);
  bagShape.lineTo(-0.33, 0.12);
  bagShape.quadraticCurveTo(-0.34, 0.02, -0.28, 0);
  const bagGeo = tracker.geo(new THREE.ExtrudeGeometry(bagShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  }));
  bagGeo.translate(0, 0, -0.12);
  const bagBody = new THREE.Mesh(bagGeo, leatherMat);
  bagBody.castShadow = true;

  // 敞开半掀的皮质翻盖与双道皮扣带
  const bagFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.032, 0.30)), leatherDarkMat);
  bagFlap.position.set(0, 0.44, 0.08);
  bagFlap.rotation.x = 0.52;
  for (const sx of [-0.16, 0.16]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.32, 0.022)), leatherDarkMat);
    strap.position.set(sx, 0.22, 0.145);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), brassMat);
    buckle.position.set(sx, 0.18, 0.16);
    bagGroup.add(strap, buckle);
  }
  // P1-4：贴地铺展于雪面的皮肩带（挂在未倾斜的 satchelGroup 地面坐标系中，100% 紧贴雪面零悬浮！）
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, 0.30, 0.04),
    new THREE.Vector3(-0.70, 0.12, 0.18),
    new THREE.Vector3(-0.80, 0.022, 0.36),
    new THREE.Vector3(-0.62, 0.018, 0.58),
    new THREE.Vector3(-0.38, 0.018, 0.62),
  ]);
  const shoulderStrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurve, 18, 0.017, 6, false)), leatherDarkMat);
  const bagSnowPile = new THREE.Mesh(
    tracker.geo(createWindDriftSnowGeo(THREE, 0.96, 0.72, 0.14, 11.4)),
    snowMat
  );
  bagSnowPile.position.set(-0.48, 0.01, -0.02);
  bagGroup.add(bagBody, bagFlap);
  satchelGroup.add(bagGroup, shoulderStrap, bagSnowPile);

  // 3. 滑落雪面的威斯特利亚银质斗篷扣（八角银徽 + 平滑蛋面蓝宝石珐琅芯 + 冷银微闪）
  const claspGroup = new THREE.Group();
  claspGroup.position.set(0.32, 0.042, 0.52);
  claspGroup.rotation.set(0.14, -0.35, 0.08);
  const claspRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.105, 0.022, 8)), silverMat);
  const claspGem = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 14, 10)), royalEnamelMat);
  claspGem.scale.set(1.0, 0.36, 1.0);
  claspGem.position.y = 0.014;
  const claspPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6)), silverMat);
  claspPin.rotation.z = Math.PI * 0.5;
  claspPin.position.set(0.02, 0.005, 0.04);
  claspGroup.add(claspRim, claspGem, claspPin);
  satchelGroup.add(claspGroup);

  // 4. 倾倒微亮的黄铜防风提灯（稳落雪地、远离所有灯柱，零 PointLight 纯自发光残焰 + 地面暖晕）
  const tippedLantern = new THREE.Group();
  tippedLantern.position.set(0.84, 0.115, 0.22);
  tippedLantern.rotation.set(0.18, -0.52, 1.44);

  const tlBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.12, 0),
    new THREE.Vector2(0.13, 0.04),
    new THREE.Vector2(0.095, 0.08),
  ], 8)), brassMat);
  const tlGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffeacc,
    emissive: new THREE.Color(0xff9a2e),
    emissiveIntensity: 1.55,
    roughness: 0.14,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.78,
  }));
  const tlGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.088, 0.26, 6)), tlGlassMat);
  tlGlass.position.y = 0.20;
  const tlHood = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.10, 0.07),
    new THREE.Vector2(0.035, 0.15),
    new THREE.Vector2(0.002, 0.18),
  ], 6)), brassMat);
  tlHood.position.y = 0.33;
  const tlFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0.92 }));
  const tlFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.095, 6)), tlFlameMat);
  tlFlame.position.y = 0.19;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.28, 5)), ironMat);
    rib.position.set(Math.cos(a) * 0.10, 0.20, Math.sin(a) * 0.10);
    tippedLantern.add(rib);
  }
  tippedLantern.add(tlBase, tlGlass, tlHood, tlFlame);
  satchelGroup.add(tippedLantern);

  // 倒地提灯雪面暖橙晕（零光源，供 Bloom 渲染）
  let tippedGlowMat = null;
  if (glowTex) {
    tippedGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffa43b,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowPlane = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.15, 22)), tippedGlowMat);
    glowPlane.rotation.x = -Math.PI * 0.5;
    glowPlane.position.set(0.54, 0.022, 0.24);
    satchelGroup.add(glowPlane);
  }

  // 5. 散开一角的火漆折地图（带轻微风掀弧度）
  const escapeMapTex = createEscapeMapTex(THREE, tracker);
  const mapGeo = tracker.geo(new THREE.PlaneGeometry(0.62, 0.44, 8, 6));
  mapGeo.rotateX(-Math.PI * 0.5);
  const mPos = mapGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const mx = mPos.getX(i);
    const mz = mPos.getZ(i);
    mPos.setY(i, 0.015 + Math.max(0, mx * 0.12) + Math.abs(mz) * 0.05);
  }
  mPos.needsUpdate = true;
  mapGeo.computeVertexNormals();
  const mapMesh = new THREE.Mesh(mapGeo, tracker.mat(new THREE.MeshStandardMaterial({
    map: escapeMapTex,
    roughness: 0.86,
    side: THREE.DoubleSide,
  })));
  mapMesh.position.set(-0.02, 0.022, 0.56);
  mapMesh.rotation.y = 0.28;
  satchelGroup.add(mapMesh);

  // 6. 匆忙捆扎的账簿契据（H.createDetailedBookstack）
  const deedBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 29,
    withShadow: true,
  });
  deedBooks.position.set(0.32, 0.015, -0.08);
  deedBooks.rotation.y = -0.38;
  satchelGroup.add(deedBooks);

  /* ==========================================================================
   * 【二】R5 英雄景 2：风雪里程界碑与倾斜守夜灯柱（P0-1：迁移至北侧雪径 (-11.80, -2.18)）
   *   彻底退让出希尔维亚正面视线通道 x ∈ [-6.5, -1.5], z > 0.8，同步 [E] 交互与守夜灯柱！
   * ========================================================================== */
  const milestoneGroup = new THREE.Group();
  milestoneGroup.name = 'northern_milestone_vignette';
  const MILE_X = -11.80;
  const MILE_Z = -2.18;
  const mileY = sampleGroundY(MILE_X, MILE_Z);
  milestoneGroup.position.set(MILE_X, mileY, MILE_Z);
  milestoneGroup.rotation.y = 0.22;
  group.add(milestoneGroup);

  milestoneGroup.add(H.createContactShadowDecal(tracker, { w: 1.55, d: 1.25, opacity: 0.46, y: 0.014, shape: 'rect' }));

  // 阶梯风化基座
  const steleBase1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.22, 0.62)), stoneMat);
  steleBase1.position.y = 0.11;
  const steleBase2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.16, 0.48)), stoneMat);
  steleBase2.position.y = 0.29;
  milestoneGroup.add(steleBase1, steleBase2);

  // 定制 ExtrudeGeometry 哥特尖顶风化界碑石身
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.34, 0);
  steleShape.lineTo(0.34, 0);
  steleShape.lineTo(0.32, 0.92);
  steleShape.quadraticCurveTo(0.28, 1.18, 0, 1.32);
  steleShape.quadraticCurveTo(-0.28, 1.18, -0.32, 0.92);
  steleShape.closePath();

  const steleGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  steleGeo.translate(0, 0.34, -0.12);
  const steleBody = new THREE.Mesh(steleGeo, stoneMat);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  milestoneGroup.add(steleBody);

  // 高清 CanvasTexture 石刻铭文面（「威斯特利亚公爵领 · 往北境官道」）
  const mileTex = createMilestoneInscriptionTex(THREE, tracker);
  const milePlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mileTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.014,
    roughness: 0.74,
    metalness: 0.05,
  }));
  const mileFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.84)), milePlateMat);
  mileFront.position.set(0, 0.88, 0.156);
  const mileBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.84)), milePlateMat);
  mileBack.position.set(0, 0.88, -0.156);
  mileBack.rotation.y = Math.PI;
  milestoneGroup.add(mileFront, mileBack);

  // P0-5：贴合哥特尖顶轮廓的外垂哑光风雪帽（彻底取代圆面包球）+ 纤细晶透冰凌
  const steleSnow = new THREE.Mesh(tracker.geo(createFittedGothicSteleSnowCapGeo(THREE)), snowMat);
  milestoneGroup.add(steleSnow);

  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.013, 1.0, 6));
  icicleGeo.rotateX(Math.PI);
  for (let i = 0; i < 5; i++) {
    const len = 0.12 + rng() * 0.18;
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    const ix = -0.22 + i * 0.11;
    const archY = 1.56 - Math.abs(ix) * 0.65;
    ic.position.set(ix, archY - len * 0.45, 0.15);
    ic.scale.set(0.75, len, 0.75);
    milestoneGroup.add(ic);
  }

  // 倾斜守夜灯柱（H.createCarvedLanternPost withLight: false + 纤细挂冰凌 + 雪面暖橙反光池）
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  function addWatchmanLanternPost(x, z, ry, tiltZ, height = 2.55, tag = 'mile') {
    const gy = sampleGroundY(x, z);
    const post = H.createCarvedLanternPost(tracker, {
      height,
      style: 'curved',
      color: 0xffb347,
      ironColor: 0x1b2230,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(x, gy, z);
    post.rotation.set(0.04, ry, tiltZ);

    // 灯罩外沿挂 3 根纤细迷你冰凌
    for (let k = 0; k < 3; k++) {
      const len = 0.12 + k * 0.04;
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      ic.position.set(0.56 + (k - 1) * 0.12, height - 0.28 - len * 0.4, 0.08);
      ic.scale.set(0.70, len, 0.70);
      post.add(ic);
    }
    group.add(post);

    let poolMat = null;
    if (glowTex) {
      poolMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xffb454,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const pool = new THREE.Mesh(poolGeo, poolMat);
      pool.position.set(x + Math.cos(ry) * 0.52, gy + 0.018, z - Math.sin(ry) * 0.52);
      group.add(pool);
    }
    watchLanterns.push({ post, poolMat, baseTiltZ: tiltZ, phase: x * 0.37, tag });
  }

  // P0-1：主界碑旁北侧守夜灯柱 (-12.65, -2.32) + 东侧北境官道入口呼应守夜灯柱 (16.10, -1.68)
  addWatchmanLanternPost(-12.65, -2.32, -0.25, -0.09, 2.55, 'mile');
  addWatchmanLanternPost(16.10, -1.68, -2.55, 0.10, 2.75, 'east');

  /* ==========================================================================
   * 【三】R5 英雄景 3：深雪车辙与断辕木轮残痕（x: 2.72, z: 2.12，P0-5 高抬断轮 + 劈裂板根树桩）
   * ========================================================================== */
  const debrisGroup = new THREE.Group();
  debrisGroup.name = 'snow_wheel_debris_vignette';
  const debY = sampleGroundY(2.72, 2.12);
  debrisGroup.position.set(2.72, debY, 2.12);
  debrisGroup.rotation.y = -0.32;
  group.add(debrisGroup);

  debrisGroup.add(H.createContactShadowDecal(tracker, { w: 2.45, d: 1.75, opacity: 0.44, y: 0.015 }));

  // 退居车轮后方的低矮哑光风雪堆（绝不淹没木轮辐条与铁箍）
  const debSnow = new THREE.Mesh(
    tracker.geo(createWindDriftSnowGeo(THREE, 2.15, 1.35, 0.15, 22.8)),
    snowMat
  );
  debSnow.position.set(0.18, 0.005, 0.26);
  debrisGroup.add(debSnow);

  // P0-5：清晰抬出雪面并斜倚雪脊的崩断铁箍马车木轮（辐条、木辋、铁箍与崩裂茬口一目了然）
  const wheelFrag = new THREE.Group();
  wheelFrag.position.set(-0.24, 0.44, -0.06);
  wheelFrag.rotation.set(0.36, 0.34, -0.22);
  const wWoodRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.056, 10, 24, Math.PI * 1.34)), darkBarkMat);
  const wIronTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.602, 0.022, 8, 24, Math.PI * 1.34)), ironMat);
  const wHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.125, 0.24, 12)), ironMat);
  wHub.rotation.x = Math.PI * 0.5;
  const wHubBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.016, 6, 16)), brassMat);
  const wHubCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, 0.28, 10)), brassMat);
  wHubCap.rotation.x = Math.PI * 0.5;
  wheelFrag.add(wWoodRim, wIronTire, wHub, wHubBand, wHubCap);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 1.52;
    const isSnapped = k === 5 || k === 6;
    const len = isSnapped ? (k === 5 ? 0.34 : 0.24) : 0.54;
    const spoke = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.020, 0.028, len, 7)),
      isSnapped ? splinterWoodMat : darkBarkMat
    );
    spoke.position.set(Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    wheelFrag.add(spoke);
  }
  debrisGroup.add(wheelFrag);

  // 折断马车辕木与 P0-5 锯齿劈裂板根树桩（带暴露木芯与贴凹薄雪，零圆柱+圆球蘑菇）
  const snappedShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.085, 0.095)), charredWoodMat);
  snappedShaft.position.set(0.36, 0.14, -0.20);
  snappedShaft.rotation.set(0.08, 0.52, -0.14);

  const stumpGroup = new THREE.Group();
  stumpGroup.position.set(0.84, 0.0, 0.20);
  const stumpOuter = new THREE.Mesh(tracker.geo(createSplitTreeStumpGeo(THREE, 7.3)), darkBarkMat);
  stumpOuter.castShadow = true;
  stumpOuter.receiveShadow = true;
  // 劈裂豁口内露出的浅棕心材尖木茬
  for (let sp = 0; sp < 3; sp++) {
    const sh = 0.16 + sp * 0.06;
    const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, sh, 5)), splinterWoodMat);
    shard.position.set(-0.04 + sp * 0.055, 0.38 + sh * 0.38, (sp - 1) * 0.04);
    shard.rotation.set((sp - 1) * 0.14, sp * 1.2, (sp - 1) * 0.22);
    stumpGroup.add(shard);
  }
  // 贴合树桩凹面的哑光薄积雪（绝非圆球）
  const stumpSnow = new THREE.Mesh(tracker.geo(createWindDriftSnowGeo(THREE, 0.32, 0.26, 0.065, 9.1)), snowMat);
  stumpSnow.position.set(-0.02, 0.39, 0.02);
  stumpSnow.rotation.z = 0.24;
  stumpGroup.add(stumpOuter, stumpSnow);
  debrisGroup.add(snappedShaft, stumpGroup);

  /* ==========================================================================
   * 【四】黑冰水洼边沿互动视觉点缀（-0.85, 1.65）+ R6 次级微细节（零肥皂蛋零鲨鱼鳍）
   * ========================================================================== */
  const puddleFxGroup = new THREE.Group();
  puddleFxGroup.position.set(-0.85, 0.032, 1.65);
  const iceBurstRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffb454,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceBurstRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.68, 0.86, 28)), iceBurstRingMat);
  iceBurstRing.rotation.x = -Math.PI * 0.5;
  const iceBurstBlueMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceBurstBlue = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.42, 0.54, 24)), iceBurstBlueMat);
  iceBurstBlue.rotation.x = -Math.PI * 0.5;

  // P0-5：平贴水洼冰岸的薄霜结冰冰膜片（彻底删除凸起鲨鱼鳍圆锥）
  const rimePatchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.32,
    metalness: 0.04,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));
  [
    [-1.46, 0.005, 0.36, 0.32, 0.16, 0.42],
    [-1.18, 0.005, 0.56, 0.26, 0.14, -0.35],
    [1.38, 0.005, -0.32, 0.30, 0.15, 0.65],
  ].forEach(([sx, sy, sz, rx, rz, ry]) => {
    const patch = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1, 14)), rimePatchMat);
    patch.rotation.set(-Math.PI * 0.5, 0, ry);
    patch.scale.set(rx, rz, 1);
    patch.position.set(sx, sy, sz);
    puddleFxGroup.add(patch);
  });
  const wetScrap = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.24, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: escapeMapTex, color: 0xb8c4d8, roughness: 0.42, side: THREE.DoubleSide }))
  );
  wetScrap.rotation.set(-Math.PI * 0.5, 0.48, 0);
  wetScrap.position.set(-0.92, 0.008, 0.62);
  puddleFxGroup.add(iceBurstRing, iceBurstBlue, wetScrap);
  group.add(puddleFxGroup);

  // P0-5：R6 散落物集群（仅保留羊皮纸与冻土碎石，100% 删除全部 glossy type:'snow' 肥皂蛋！）
  const scatterSpecs = [
    { x: -5.35, z: -1.15, opts: { type: 'papers', count: 7, radius: 1.25, scale: 0.88, color: 0x7f1d1d, y: 0.028, seed: 501 } },
    { x: 2.65, z: 1.75, opts: { type: 'papers', count: 5, radius: 1.10, scale: 0.82, color: 0x3b2316, y: 0.028, seed: 502 } },
    { x: 0.5, z: -2.15, opts: { type: 'pebbles', count: 22, width: 13.0, depth: 0.68, scale: 0.72, color: 0x52627a, seed: 506 } },
    { x: 8.8, z: 2.62, opts: { type: 'pebbles', count: 16, width: 8.5, depth: 0.55, scale: 0.68, color: 0x4d5d75, seed: 507 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // P0-5：贴合地形的低矮哑光风蚀雪脊（完全避开全部 4 处黑冰水洼与希尔维亚正面视线）
  const snowDriftRidges = [
    { x: -10.8, z: -2.55, w: 6.2, d: 1.55, h: 0.16, ry: 0.06, seed: 601 },
    { x: -14.2, z: 2.85, w: 5.4, d: 1.45, h: 0.15, ry: -0.05, seed: 602 },
    { x: 9.8, z: 2.65, w: 7.4, d: 1.55, h: 0.16, ry: 0.04, seed: 603 },
    { x: 14.6, z: -2.45, w: 6.4, d: 1.50, h: 0.15, ry: -0.06, seed: 604 },
  ];
  for (let i = 0; i < snowDriftRidges.length; i++) {
    const dr = snowDriftRidges[i];
    const drift = new THREE.Mesh(
      tracker.geo(createWindDriftSnowGeo(THREE, dr.w, dr.d, dr.h, dr.seed, dr.x, dr.z)),
      snowMat
    );
    drift.position.set(dr.x, sampleGroundY(dr.x, dr.z), dr.z);
    drift.rotation.y = dr.ry;
    drift.receiveShadow = true;
    group.add(drift);
  }

  // R6 合批断松枝散落（严格避开希尔维亚正面通道 x ∈ [-6.6, -1.4], z > 0.8）
  const twigCount = 24;
  const twigGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.028, 0.68, 5));
  twigGeo.rotateZ(Math.PI * 0.5);
  const twigInst = new THREE.InstancedMesh(twigGeo, darkBarkMat, twigCount);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < twigCount; i++) {
    let tx = -16.5 + rng() * 33.0;
    const tz = (i % 2 === 0) ? (-2.25 + rng() * 0.75) : (2.15 + rng() * 0.85);
    if (tz > 0.8 && tx > -6.8 && tx < -1.2) {
      tx = tx < -4.0 ? -8.5 - rng() * 4.5 : 4.2 + rng() * 6.5;
    }
    tmpDummy.position.set(tx, sampleGroundY(tx, tz) + 0.022, tz);
    tmpDummy.rotation.set((rng() - 0.5) * 0.15, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    const sc = 0.65 + rng() * 0.85;
    tmpDummy.scale.set(sc, sc, sc);
    tmpDummy.updateMatrix();
    twigInst.setMatrixAt(i, tmpDummy.matrix);
  }
  twigInst.instanceMatrix.needsUpdate = true;
  group.add(twigInst);

  // R6 道具旁低矮覆雪冷杉灌丛点缀（原 [-4.68, 2.55] 移至北侧新界碑旁 [-11.05, -2.42]）
  [
    [-6.65, -2.05, 1.32, 0.82, 701],
    [-11.05, -2.42, 1.24, 0.78, 702],
    [3.55, 2.45, 1.28, 0.80, 703],
  ].forEach(([bx, bz, bw, bh, sd]) => {
    const b = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: bw,
      height: bh,
      depth: bw * 0.8,
      layers: 5,
      swayAmp: 0.05,
      seed: sd,
      withShadow: true,
    });
    b.position.set(bx, sampleGroundY(bx, bz) - 0.04, bz);
    group.add(b);
    foliageItems.push(b);
  });

  /* ==========================================================================
   * 【五】R8 3 处克制催泪的原著转折点 [E] 微交互（与既有出口/交互严格零重叠）
   *   1. escape_satchel_clasp       @ (-5.55, -1.05) r=1.45
   *   2. northern_milestone_stele   @ (-3.95,  1.68) r=1.35
   *   3. black_ice_fire_reflection  @ (-0.92,  1.98) r=1.32
   * ========================================================================== */
  const fxState = {
    satchelTimer: 0,
    satchelIdx: 0,
    mileTimer: 0,
    mileIdx: 0,
    iceTimer: 0,
    iceIdx: 0,
  };

  const satchelLines = [
    '半埋在积雪里的皮行囊没来得及系紧，敞开的夹层滚出几册捆得匆忙的领地契据。旁边落着一枚磨亮的威斯特利亚银扣，扣背还沾着一点没来得及擦净的炉灰。',
    '倒在雪里的黄铜风灯只剩一点将熄未熄的灯芯。大概是有人匆忙换马时绊到了树根，连捡起斗篷扣的半息工夫都没敢耽搁。',
    '折开一角的羊皮地图上，通往北境官道的驿站被炭笔急急圈了两道。火漆压得歪斜，却把每一处能避开大路追骑的岔口都标了出来。',
  ];

  const milestoneLines = [
    '指尖扫去石槽里的冻雪，「威斯特利亚公爵领 · 往北境官道」的刻字在远火微光里显出轮廓。往常坐马车出远门时，这块界碑总是在打盹间一晃而过。',
    '碑顶结了一排细长冰凌，在夜风里被远处火光映得发红。跨过这条界线，身后便不再是能安心喝茶看书的领地，而是一路向北的漫长冬途。',
    '倾斜的铁艺灯柱在暴雪里咯吱作响，灯罩结着薄霜却仍稳稳亮着微光。希尔维亚把领口拢紧了些：「至少风雪还没把北上的路彻底封死。」',
  ];

  const blackIceLines = [
    '车辙碾出的浅洼结了半层薄黑冰，冰下残水里同时映着两片天——左侧是吞没公爵府西翼的赤红火云，右侧却悬着一轮冷得发白的圆月。',
    '一枚飘落的余烬坠在黑冰边缘，「嗤」地化开一小圈水汽便熄了。冰面微微颤动，把火光与雪影揉成细碎的橘蓝波纹。',
    '水洼映出她被冷风吹乱的银发。希尔维亚站起身，没有再多看那片摇晃的红光：「等走过这个冬天，总会有重新安稳下来的一天。」',
  ];

  // P1-4：隐藏所有悬浮 Octahedron 菱形宝石并近距离淡入地面环（待机零黄色调试光环！）
  function addInteractMarker(x, z, color, fadeOuter = 1.92, fadeInner = 1.05, maxOpacity = 0.24) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false, opacity: 0 });
    m.group.position.set(x, 0.02, z);
    let ringMesh = null;
    m.group.traverse((ch) => {
      if (!ch || !ch.isMesh) return;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
      } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ringMesh = ch;
        ch.material.uniforms.uOpacity.value = 0;
        ch.visible = false;
      }
    });
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMesh, mx: x, mz: z, fadeOuter, fadeInner, maxOpacity });
  }
  // escape_satchel_clasp 距初始点(-4.2, 0.8)约 2.29m，设定 fadeOuter = 1.92 确保待机 100% 隐藏零黄环
  addInteractMarker(-5.55, -1.05, 0xfbbf24, 1.92, 1.05, 0.24);
  addInteractMarker(-11.75, -1.55, 0x93c5fd, 2.25, 1.20, 0.24);
  addInteractMarker(-0.92, 1.98, 0x7dd3fc, 2.20, 1.15, 0.24);

  const interactables = [
    {
      id: 'escape_satchel_clasp',
      label: '雪中遗落的银扣与皮行囊',
      prompt: '按 [E] 拾看雪中银质斗篷扣与散落行囊',
      x: -5.55,
      z: -1.05,
      radius: 1.45,
      onInteract(api) {
        fxState.satchelTimer = 4.2;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          scheduleEvent(0.24, () => api.playSfx('chime'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffb454, intensity: 4.0, x: -5.75, y: 1.3, z: -1.68 });
        }
        const msg = satchelLines[fxState.satchelIdx % satchelLines.length];
        fxState.satchelIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
    {
      id: 'northern_milestone_stele',
      label: '映着远火的北境里程界碑',
      prompt: '按 [E] 拂去界碑积雪 · 辨认刻铭与路标',
      x: -11.75,
      z: -1.55,
      radius: 1.45,
      onInteract(api) {
        fxState.mileTimer = 4.4;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('step');
          scheduleEvent(0.22, () => api.playSfx('wind'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: MILE_X, y: 1.7, z: MILE_Z });
        }
        const msg = milestoneLines[fxState.mileIdx % milestoneLines.length];
        fxState.mileIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
    {
      id: 'black_ice_fire_reflection',
      label: '半冻黑冰水洼中的火光倒影',
      prompt: '按 [E] 俯看半冻黑冰水洼 · 映照火光与月影',
      x: -0.92,
      z: 1.98,
      radius: 1.32,
      onInteract(api) {
        fxState.iceTimer = 3.8;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          scheduleEvent(0.20, () => api.playSfx('fire'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xff8c38, intensity: 4.2, x: -0.85, y: 0.9, z: 1.65 });
        }
        const msg = blackIceLines[fxState.iceIdx % blackIceLines.length];
        fxState.iceIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧实时动画与资源回收（零每帧 GC）
   * ========================================================================== */
  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = Math.max(0.25, typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72);
    const night = THREE.MathUtils.clamp(safeEnv.nightFactor ?? 0.85, 0, 1);
    const dusk = THREE.MathUtils.clamp(safeEnv.duskFactor || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 1. 驱动延迟音效事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互视觉脉冲衰减
    let satchelBoost = 0;
    if (fxState.satchelTimer > 0) {
      fxState.satchelTimer = Math.max(0, fxState.satchelTimer - safeDt);
      satchelBoost = Math.sin((1 - fxState.satchelTimer / 4.2) * Math.PI);
    }
    let mileBoost = 0;
    if (fxState.mileTimer > 0) {
      fxState.mileTimer = Math.max(0, fxState.mileTimer - safeDt);
      mileBoost = Math.sin((1 - fxState.mileTimer / 4.4) * Math.PI);
    }
    if (fxState.iceTimer > 0) {
      fxState.iceTimer = Math.max(0, fxState.iceTimer - safeDt);
      const p = 1 - fxState.iceTimer / 3.8;
      const envFade = Math.sin(p * Math.PI);
      iceBurstRingMat.opacity = envFade * 0.62;
      iceBurstRing.scale.setScalar(0.65 + p * 1.15);
      iceBurstBlueMat.opacity = envFade * 0.56;
      iceBurstBlue.scale.setScalar(0.55 + p * 1.35);
    } else {
      iceBurstRingMat.opacity = 0;
      iceBurstBlueMat.opacity = 0;
    }

    // 3. 倒地黄铜风灯残焰颤动 + 威斯特利亚银扣微闪
    const wickJitter = 0.76 + 0.16 * Math.sin(elapsed * 12.6) + 0.08 * Math.cos(elapsed * 21.3);
    const warmBase = 0.55 + night * 0.55 + dusk * 0.25 + satchelBoost * 0.85;
    tlGlassMat.emissiveIntensity = 1.25 * warmBase * wickJitter;
    tlFlame.scale.set(0.9 + 0.16 * Math.sin(elapsed * 15.0), (0.78 + 0.34 * wickJitter) * (1 + satchelBoost * 0.45), 0.9);
    tlFlameMat.opacity = Math.min(0.98, 0.82 * wickJitter + satchelBoost * 0.2);
    if (tippedGlowMat) {
      tippedGlowMat.opacity = Math.min(0.72, (0.28 + night * 0.16 + satchelBoost * 0.26) * wickJitter);
    }
    silverMat.emissiveIntensity = 0.22 + 0.14 * Math.sin(elapsed * 2.9) + satchelBoost * 0.75;
    royalEnamelMat.emissiveIntensity = 0.40 + 0.18 * Math.cos(elapsed * 2.4) + satchelBoost * 0.85;

    // 4. 倾斜守夜灯柱随暴雪微晃 + 暖晕呼吸
    for (let i = 0; i < watchLanterns.length; i++) {
      const wl = watchLanterns[i];
      const boost = wl.tag === 'mile' ? mileBoost : 0;
      wl.post.setForcedOn(boost > 0.12);
      wl.post.update(elapsed, safeEnv);
      wl.post.rotation.z = wl.baseTiltZ + Math.sin(elapsed * (2.2 + wind * 1.8) + wl.phase) * (0.012 + wind * 0.016);
      if (wl.poolMat) {
        const br = 0.86 + 0.14 * Math.sin(elapsed * 5.8 + wl.phase);
        wl.poolMat.opacity = Math.min(0.62, (0.22 + night * 0.18 + dusk * 0.10 + boost * 0.24) * br);
      }
    }

    // 5. 账簿铜书签微动、覆雪灌丛与散落纸页风拂、交互地标近距离渐显（待机零黄环）
    deedBooks.update(elapsed);
    for (let i = 0; i < foliageItems.length; i++) foliageItems[i].update(elapsed, safeEnv);
    for (let i = 0; i < scatterClusters.length; i++) scatterClusters[i].update(elapsed, safeEnv);
    const pX = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -4.2;
    const pZ = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.8;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(pX - im.mx, pZ - im.mz);
      if (dist >= im.fadeOuter) {
        if (im.ringMesh) {
          im.ringMesh.visible = false;
          im.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        im.marker.update(elapsed);
        const fade = THREE.MathUtils.smoothstep(im.fadeOuter - dist, 0, im.fadeOuter - im.fadeInner);
        if (im.ringMesh) {
          im.ringMesh.visible = fade > 0.01;
          im.ringMesh.material.uniforms.uOpacity.value = im.maxOpacity * fade;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    watchLanterns.length = 0;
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
