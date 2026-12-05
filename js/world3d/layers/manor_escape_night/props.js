/**
 * js/world3d/layers/manor_escape_night/props.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 英雄道具小景与原著微交互层（R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与 headless Node 安全退化铁律：
 *   - R5 英雄级核心细致物品景：
 *       1) 仓促逃亡行囊遗迹组（-5.75, -1.68）：倒伏雪松断木、半埋皮质行囊、滑落雪面的威斯特利亚银质斗篷扣、
 *          倾倒微亮黄铜防风提灯（withLight: false，残焰颤动 + 雪面暖晕）、火漆折地图、匆忙捆扎的账簿契据；
 *       2) 风雪界碑与倾斜守夜灯柱（-4.15, 2.18）：定制 ExtrudeGeometry 哥特斜角刻字里程界碑配高清 CanvasTexture
 *          刻铭「威斯特利亚公爵领 · 往北境官道」+ 微倾 H.createCarvedLanternPost({ withLight: false }) 挂冰凌灯柱；
 *       3) 深雪车辙与断辕木轮残痕（2.72, 2.12）：半埋雪堆的铁箍马车木轮碎片、青铜轮毂、折断枯桩与残破挽具。
 *   - R6 次级微细节：焦黑飘灰羊皮纸残片、积雪块、断松枝、冻土碎石与覆雪矮冷杉灌丛。
 *   - R8 3 处克制催泪的原著转折点 [E] 微交互（与全部 3 出口及 4 原交互零重叠）。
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
    color: 0x36241a,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughnessMap: roughWood,
    roughness: 0.88,
  }));

  const charredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x201816,
    bumpMap: bumpWood,
    bumpScale: 0.02,
    roughness: 0.94,
  }));

  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2a19,
    bumpMap: bumpWood,
    bumpScale: 0.012,
    roughness: 0.66,
    metalness: 0.08,
  }));

  const leatherDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b170e,
    roughness: 0.72,
    metalness: 0.06,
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
    color: 0x627189,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.80,
    metalness: 0.08,
  }));

  const snowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ff,
    roughness: 0.56,
    clearcoat: 0.28,
    clearcoatRoughness: 0.42,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f1ff,
    emissive: new THREE.Color(0x1e40af),
    emissiveIntensity: 0.14,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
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
  // 拖曳在雪地上的皮肩带
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.31, 0.32, 0),
    new THREE.Vector3(-0.48, 0.16, 0.18),
    new THREE.Vector3(-0.62, 0.03, 0.34),
    new THREE.Vector3(-0.42, 0.02, 0.56),
  ]);
  const shoulderStrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurve, 14, 0.016, 6, false)), leatherDarkMat);
  const bagSnowPile = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.34, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    snowMat
  );
  bagSnowPile.scale.set(1.25, 0.42, 1.05);
  bagSnowPile.position.set(-0.22, -0.02, -0.06);
  bagGroup.add(bagBody, bagFlap, shoulderStrap, bagSnowPile);
  satchelGroup.add(bagGroup);

  // 3. 滑落雪面的威斯特利亚银质斗篷扣（八角银徽 + 皇家蓝冰晶珐琅芯 + 冷银微闪）
  const claspGroup = new THREE.Group();
  claspGroup.position.set(0.32, 0.042, 0.52);
  claspGroup.rotation.set(0.14, -0.35, 0.08);
  const claspRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.105, 0.022, 8)), silverMat);
  const claspGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), royalEnamelMat);
  claspGem.scale.set(1.0, 0.42, 1.0);
  claspGem.position.y = 0.018;
  const claspPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6)), silverMat);
  claspPin.rotation.z = Math.PI * 0.5;
  claspPin.position.set(0.02, 0.005, 0.04);
  claspGroup.add(claspRim, claspGem, claspPin);
  satchelGroup.add(claspGroup);

  // 4. 倾倒微亮的黄铜防风提灯（零 PointLight！纯自发光残焰 + 地面暖橙微晕）
  const tippedLantern = new THREE.Group();
  tippedLantern.position.set(0.68, 0.14, 0.12);
  tippedLantern.rotation.set(0.24, -0.45, 1.34);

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
   * 【二】R5 英雄景 2：风雪里程界碑与倾斜守夜灯柱（x: -4.15, z: 2.18）
   *   定制 ExtrudeGeometry 哥特尖顶刻字界碑 + 挂冰凌倾斜守夜灯柱（withLight: false）
   * ========================================================================== */
  const milestoneGroup = new THREE.Group();
  milestoneGroup.name = 'northern_milestone_vignette';
  const mileY = sampleGroundY(-4.15, 2.18);
  milestoneGroup.position.set(-4.15, mileY, 2.18);
  milestoneGroup.rotation.y = 0.24;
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

  // 碑顶积雪厚帽 + 细长冰凌挂檐
  const steleSnow = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.36, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    snowMat
  );
  steleSnow.scale.set(1.02, 0.52, 0.88);
  steleSnow.position.set(0, 1.56, 0);
  milestoneGroup.add(steleSnow);

  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.024, 1.0, 5));
  icicleGeo.rotateX(Math.PI);
  for (let i = 0; i < 5; i++) {
    const len = 0.14 + rng() * 0.24;
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    ic.position.set(-0.24 + i * 0.12, 1.46 - len * 0.45, 0.15);
    ic.scale.set(0.8, len, 0.8);
    milestoneGroup.add(ic);
  }

  // 倾斜守夜灯柱（H.createCarvedLanternPost withLight: false + 挂冰凌 + 雪面暖橙反光池）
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

    // 灯罩外沿挂 3 根迷你冰凌
    for (let k = 0; k < 3; k++) {
      const len = 0.14 + k * 0.05;
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      ic.position.set(0.56 + (k - 1) * 0.12, height - 0.28 - len * 0.4, 0.08);
      ic.scale.set(0.75, len, 0.75);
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

  // 主界碑旁微倾守夜灯柱 + 东侧北境官道入口呼应守夜灯柱
  addWatchmanLanternPost(-4.92, 2.34, -0.35, -0.11, 2.55, 'mile');
  addWatchmanLanternPost(16.10, -1.68, -2.55, 0.10, 2.75, 'east');

  /* ==========================================================================
   * 【三】R5 英雄景 3：深雪车辙与断辕木轮残痕（x: 2.72, z: 2.12，正面切入 props/hero 视角）
   * ========================================================================== */
  const debrisGroup = new THREE.Group();
  debrisGroup.name = 'snow_wheel_debris_vignette';
  const debY = sampleGroundY(2.72, 2.12);
  debrisGroup.position.set(2.72, debY, 2.12);
  debrisGroup.rotation.y = -0.32;
  group.add(debrisGroup);

  debrisGroup.add(H.createContactShadowDecal(tracker, { w: 2.45, d: 1.75, opacity: 0.44, y: 0.015 }));

  // 半掩雪堆
  const debSnow = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.95, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.50)),
    snowMat
  );
  debSnow.scale.set(1.28, 0.34, 0.88);
  debSnow.position.set(0.15, -0.02, 0.10);
  debrisGroup.add(debSnow);

  // 崩断的铁箍马车木轮碎片
  const wheelFrag = new THREE.Group();
  wheelFrag.position.set(-0.26, 0.22, -0.08);
  wheelFrag.rotation.set(1.18, 0.24, -0.36);
  const wWoodRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.056, 8, 20, Math.PI * 1.18)), darkBarkMat);
  const wIronTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.595, 0.022, 6, 20, Math.PI * 1.18)), ironMat);
  const wHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.12, 0.22, 10)), ironMat);
  wHub.rotation.x = Math.PI * 0.5;
  const wHubBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.014, 6, 14)), brassMat);
  wheelFrag.add(wWoodRim, wIronTire, wHub, wHubBand);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 1.25;
    const len = k === 5 ? 0.26 : 0.54;
    const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, len, 6)), k === 5 ? charredWoodMat : darkBarkMat);
    spoke.position.set(Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    wheelFrag.add(spoke);
  }
  debrisGroup.add(wheelFrag);

  // 折断马车辕木与雪中枯桩
  const snappedShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.085, 0.095)), charredWoodMat);
  snappedShaft.position.set(0.42, 0.14, -0.18);
  snappedShaft.rotation.set(0.08, 0.52, -0.14);
  const stump = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.22, 0.56, 8)), darkBarkMat);
  stump.position.set(0.76, 0.26, 0.22);
  stump.rotation.z = 0.14;
  const stumpSnow = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.18, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    snowMat
  );
  stumpSnow.position.set(0.72, 0.52, 0.22);
  debrisGroup.add(snappedShaft, stump, stumpSnow);

  /* ==========================================================================
   * 【四】黑冰水洼边沿互动视觉点缀（-0.85, 1.65）+ R6 次级微细节与散落物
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

  // 英雄黑冰水洼边沿的薄霜冰晶碎棱与半冻残信角（强化 props 近景特写细节）
  const rimShardGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.22, 5));
  [
    [-1.42, 0.06, 0.38, 0.28, -0.35],
    [-1.24, 0.05, 0.52, -0.22, 0.42],
    [1.36, 0.05, -0.34, 0.32, 0.24],
  ].forEach(([sx, sy, sz, rx, rz]) => {
    const sh = new THREE.Mesh(rimShardGeo, icicleMat);
    sh.position.set(sx, sy, sz);
    sh.rotation.set(rx, sx * 2.1, rz);
    puddleFxGroup.add(sh);
  });
  const wetScrap = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.24, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: escapeMapTex, color: 0xb8c4d8, roughness: 0.42, side: THREE.DoubleSide }))
  );
  wetScrap.rotation.set(-Math.PI * 0.5, 0.48, 0);
  wetScrap.position.set(-0.92, 0.008, 0.62);
  puddleFxGroup.add(iceBurstRing, iceBurstBlue, wetScrap);
  group.add(puddleFxGroup);

  // R6 散落物集群（焦黑飘灰羊皮纸残片、风吹雪堆块、冻土碎石）
  const scatterSpecs = [
    { x: -5.35, z: -1.15, opts: { type: 'papers', count: 7, radius: 1.25, scale: 0.88, color: 0x7f1d1d, y: 0.028, seed: 501 } },
    { x: 2.65, z: 1.75, opts: { type: 'papers', count: 5, radius: 1.10, scale: 0.82, color: 0x3b2316, y: 0.028, seed: 502 } },
    { x: -0.95, z: 2.25, opts: { type: 'snow', count: 14, width: 6.8, depth: 1.15, scale: 0.82, seed: 503 } },
    { x: -10.5, z: -1.95, opts: { type: 'snow', count: 16, width: 9.5, depth: 1.25, scale: 0.90, seed: 504 } },
    { x: 9.6, z: 2.20, opts: { type: 'snow', count: 16, width: 10.0, depth: 1.25, scale: 0.88, seed: 505 } },
    { x: 0.5, z: -2.15, opts: { type: 'pebbles', count: 24, width: 14.0, depth: 0.72, scale: 0.74, color: 0x52627a, seed: 506 } },
    { x: -3.2, z: 2.55, opts: { type: 'pebbles', count: 22, width: 12.5, depth: 0.65, scale: 0.72, color: 0x4d5d75, seed: 507 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // R6 合批断松枝散落（InstancedMesh，增添暴雪林间狼藉感）
  const twigCount = 26;
  const twigGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.028, 0.68, 5));
  twigGeo.rotateZ(Math.PI * 0.5);
  const twigInst = new THREE.InstancedMesh(twigGeo, darkBarkMat, twigCount);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < twigCount; i++) {
    const tx = -16.5 + rng() * 33.0;
    const tz = (i % 2 === 0) ? (-2.25 + rng() * 0.85) : (1.85 + rng() * 1.10);
    tmpDummy.position.set(tx, sampleGroundY(tx, tz) + 0.025, tz);
    tmpDummy.rotation.set((rng() - 0.5) * 0.15, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    const sc = 0.65 + rng() * 0.9;
    tmpDummy.scale.set(sc, sc, sc);
    tmpDummy.updateMatrix();
    twigInst.setMatrixAt(i, tmpDummy.matrix);
  }
  twigInst.instanceMatrix.needsUpdate = true;
  group.add(twigInst);

  // R6 道具旁低矮覆雪冷杉灌丛点缀
  [
    [-6.65, -2.05, 1.32, 0.82, 701],
    [-4.68, 2.55, 1.24, 0.78, 702],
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

  function addInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    m.group.position.set(x, 0.02, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addInteractMarker(-5.55, -1.05, 0xfbbf24);
  addInteractMarker(-3.95, 1.68, 0x93c5fd);
  addInteractMarker(-0.92, 1.98, 0x7dd3fc);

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
      x: -3.95,
      z: 1.68,
      radius: 1.35,
      onInteract(api) {
        fxState.mileTimer = 4.4;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('step');
          scheduleEvent(0.22, () => api.playSfx('wind'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: -4.15, y: 1.7, z: 2.18 });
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

    // 5. 账簿铜书签微动、覆雪灌丛与散落纸页风拂、交互地标呼吸
    deedBooks.update(elapsed);
    for (let i = 0; i < foliageItems.length; i++) foliageItems[i].update(elapsed, safeEnv);
    for (let i = 0; i < scatterClusters.length; i++) scatterClusters[i].update(elapsed, safeEnv);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed);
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
