/**
 * js/world3d/layers/ice_palace_mind/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 意识空间 · 冰晶宫殿 (ice_palace_mind) — 英雄级物品景与微交互层（Props Layer）
 *
 * 设计铁律：
 *   1. 严格零 import 语句，所有 Three.js / Helper / 贴图能力由 (THREE, ctx, built) 注入
 *   2. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青极光 (#93c5fd) · 香槟金 (#f3dca0) 晶莹色域
 *      （仅四座封存记忆琥珀内部微缩意象含克制的暖琥珀/初樱记忆点色）
 *   3. 全器物必配 H.createContactShadowDecal（renderOrder = 3）彻底去悬浮
 *   4. 严禁新增任何 THREE.PointLight（所有 H.createOrnateFramePainting 设 withPointLight: false），
 *      零每帧 GC，Canvas 无 DOM 安全兜底
 *   5. 3 处原著感 [E] 微交互严格落位于 walkBounds（x ∈ [-18,18], z ∈ [-2.8,2.8]）内，
 *      与全部 5 座晶门出口及 5 处基底交互点保持 >= 2.39m 安全间距，均配 H.createFloorMarker
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function registerCanvasTex(THREE, tracker, canvas) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 确定性伪随机数（确保地面碎晶散落 100% 稳定优雅） */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 程序化绘制：意识空间「七峰星穹与记忆星图」高精画布纹理（嵌入霜镜鎏金画框）
 */
function createMindStarChartTexture(THREE, tracker, H) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 深皇家蓝极夜天穹底衬
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#09183e');
  bg.addColorStop(0.50, '#102b6e');
  bg.addColorStop(0.84, '#1b499c');
  bg.addColorStop(1, '#2d68bf');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 外双层淡金与冰青细框
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // 淡雅极光飘带
  const aurGrad = ctx.createRadialGradient(w * 0.5, h * 0.34, 14, w * 0.5, h * 0.34, 230);
  aurGrad.addColorStop(0, 'rgba(147, 197, 253, 0.34)');
  aurGrad.addColorStop(0.55, 'rgba(22, 88, 235, 0.14)');
  aurGrad.addColorStop(1, 'rgba(9, 24, 62, 0)');
  ctx.fillStyle = aurGrad;
  ctx.fillRect(20, 20, w - 40, h - 40);

  // 中央星象仪同心细环与方位十字
  const cx = w * 0.5;
  const cy = h * 0.44;
  const radii = [126, 98, 66, 32];
  for (let i = 0; i < radii.length; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(229, 193, 107, 0.78)' : 'rgba(147, 197, 253, 0.72)';
    ctx.lineWidth = i === 0 ? 2.0 : 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, radii[i], 0, Math.PI * 2);
    ctx.stroke();
  }

  // 倾斜黄道双椭圆轨
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(238, 246, 255, 0.56)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 150, 48, -0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(229, 193, 107, 0.62)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 144, 42, 0.32, 0, Math.PI * 2);
  ctx.stroke();

  // 中央雪瓷八芒冰星
  ctx.fillStyle = '#eef6ff';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 24 : 9;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 7 枚记忆晶棱星座节点连线
  const nodes = [
    [76, 176], [134, 128], [198, 96], [256, 74], [314, 96], [378, 128], [436, 176],
  ];
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < nodes.length; i++) {
    const [nx, ny] = nodes[i];
    if (i === 0) ctx.moveTo(nx, ny);
    else ctx.lineTo(nx, ny);
  }
  ctx.stroke();

  for (let i = 0; i < nodes.length; i++) {
    const [nx, ny] = nodes[i];
    ctx.fillStyle = i === 3 ? '#fef3c7' : '#eef6ff';
    ctx.beginPath();
    ctx.arc(nx, ny, i === 3 ? 5.2 : 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e5c16b';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(nx, ny, i === 3 ? 9.5 : 7.0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 下缘雪瓷七座山剪影与倒影水线
  const ridge = [
    [22, 330], [70, 286], [110, 314], [156, 266], [200, 304],
    [256, 232], [312, 304], [356, 266], [402, 314], [442, 286], [490, 330],
  ];
  ctx.fillStyle = 'rgba(238, 246, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(22, 330);
  for (let i = 1; i < ridge.length; i++) ctx.lineTo(ridge[i][0], ridge[i][1]);
  ctx.lineTo(490, 330);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 散落细星
  for (let i = 0; i < 48; i++) {
    const sx = 26 + ((i * 89) % (w - 52));
    const sy = 26 + ((i * 53) % 240);
    ctx.fillStyle = i % 4 === 0 ? 'rgba(229, 193, 107, 0.85)' : 'rgba(238, 246, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 1.9 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 底部《原神》枫丹风香槟金异世界花体星图题签（零文字）
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 352, 340, {
      size: 16,
      color: '#fef3c7',
      accentColor: '#7dd3fc',
      align: 'center',
      seed: 5601,
      density: 0.78,
      withFlourish: true,
      glowColor: 'rgba(125, 211, 252, 0.45)',
    });
  } else {
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 146, 352);
    ctx.lineTo(cx + 146, 352);
    ctx.stroke();
  }

  return registerCanvasTex(THREE, tracker, canvas);
}

/** 冰蓝→雪白渐变切面水晶灯芯几何（防过曝死白，保留晶莹冰面层次） */
function createPropsGradientGemGeo(THREE, tracker, radius = 0.11, scaleY = 1.48, bottomHex = 0x3eb8f2, topHex = 0xeaf7ff) {
  const raw = new THREE.OctahedronGeometry(radius, 0);
  raw.scale(0.82, scaleY, 0.82);
  const nonIdx = raw.index ? raw.toNonIndexed() : raw;
  if (nonIdx !== raw) raw.dispose();
  const pos = nonIdx.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cBot = new THREE.Color(bottomHex);
  const cMid = new THREE.Color(0x9ce2ff);
  const cTop = new THREE.Color(topHex);
  const tmp = new THREE.Color();
  const halfH = Math.max(0.01, radius * scaleY);
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) + halfH) / (2 * halfH), 0, 1);
    if (t < 0.5) tmp.copy(cBot).lerp(cMid, t * 2);
    else tmp.copy(cMid).lerp(cTop, (t - 0.5) * 2);
    cols[i * 3] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
  }
  nonIdx.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  nonIdx.computeVertexNormals();
  return tracker.geo(nonIdx);
}

/**
 * 构建四座「封存记忆的冰晶礼器展台」之一（全部升级为精致微缩冰晶礼器 + 香槟金托座，彻底告别土黄方框与灰白疙瘩！）
 *   Ⅰ 冰封怀表配香槟金托座（locust · 前世光阴槐纹怀表）
 *   Ⅱ 冰晶雪莲圣盏配香槟金托座（cradle · 初雪维斯特利亚冰莲）
 *   Ⅲ 微缩星辉皇冠配香槟金丝绒托座（crest · 阿斯拉星冠）
 *   Ⅳ 霜原冰晶圣剑微缩礼器配香槟金剑座（sword · 极北霜原圣剑）
 */
function buildMemoryAmberPedestal(THREE, tracker, H, worldTex, mats, spec) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3，避免被玄冰湖盖住）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.40,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 修长顺滑 28 段车削雪瓷展台（去矮胖桶状、无硬切面）
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.41, 0.08),
    new THREE.Vector2(0.32, 0.16),
    new THREE.Vector2(0.34, 0.22),
    new THREE.Vector2(0.20, 0.34),
    new THREE.Vector2(0.15, 0.64),
    new THREE.Vector2(0.18, 0.80),
    new THREE.Vector2(0.15, 0.88),
    new THREE.Vector2(0.30, 1.00),
    new THREE.Vector2(0.39, 1.06),
    new THREE.Vector2(0.38, 1.12),
    new THREE.Vector2(0.002, 1.12),
  ];
  const pedMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 28)), mats.porcelainMarble);
  root.add(pedMesh);

  // 皇家蓝镶嵌腰带 + 香槟金双环饰线
  const royalBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.355, 0.065, 28)), mats.royalBlue);
  royalBand.position.y = 0.19;
  const goldRingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.345, 0.015, 10, 32)), mats.gold);
  goldRingBot.rotation.x = Math.PI * 0.5;
  goldRingBot.position.y = 0.23;
  const goldRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.012, 8, 28)), mats.gold);
  goldRingMid.rotation.x = Math.PI * 0.5;
  goldRingMid.position.y = 0.80;
  const goldRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.385, 0.018, 10, 32)), mats.gold);
  goldRingTop.rotation.x = Math.PI * 0.5;
  goldRingTop.position.y = 1.12;
  root.add(royalBand, goldRingBot, goldRingMid, goldRingTop);

  // 顺滑晶透博物水晶钟形罩（LatheGeometry 28 段圆润玻璃钟罩，零白色鸟笼线框！）
  const hoodGroup = new THREE.Group();
  hoodGroup.position.y = 1.12;

  const amberGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff,
    emissive: new THREE.Color(spec.auraColor),
    emissiveIntensity: 0.14,
    roughness: 0.04,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }));

  const clocheProfile = [
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.34, 0.54),
    new THREE.Vector2(0.33, 0.64),
    new THREE.Vector2(0.30, 0.72),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.15, 0.86),
    new THREE.Vector2(0.06, 0.895),
    new THREE.Vector2(0.002, 0.905),
  ];
  const clocheDome = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(clocheProfile, 28)), amberGlassMat);

  // 钟罩底香槟金密封环座 + 顶饰冰晶水滴钮
  const clocheSeatRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.342, 0.015, 10, 32)), mats.gold);
  clocheSeatRing.rotation.x = Math.PI * 0.5;
  clocheSeatRing.position.y = 0.012;
  const finialCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.011, 8, 20)), mats.gold);
  finialCollar.rotation.x = Math.PI * 0.5;
  finialCollar.position.y = 0.905;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
  finial.scale.set(0.76, 1.48, 0.76);
  finial.position.y = 0.965;

  hoodGroup.add(clocheDome, clocheSeatRing, finialCollar, finial);
  root.add(hoodGroup);

  // 纤细香槟金星轨细丝环 + 柔和克制 Halo（严格防过曝）
  const auraRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xd8b66e,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auraRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.007, 8, 40)), auraRingMat);
  auraRing.position.y = 1.48;
  auraRing.rotation.set(0.32, 0, 0.14);
  root.add(auraRing);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: spec.auraColor,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 1.48;
  halo.scale.set(1.16, 1.16, 1);
  root.add(halo);

  // ========================================================================
  // 内部定制微缩冰晶礼器 + 香槟金托座（稳落于展台顶面 y = 1.12，零土黄方框、零灰白低模疙瘩！）
  // ========================================================================
  const diorama = new THREE.Group();
  diorama.position.y = 1.12;
  root.add(diorama);

  // 共用精致香槟金礼器小托座（紧贴台面 y = 0..0.11）
  const cradleProf = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.18, 0.025),
    new THREE.Vector2(0.11, 0.055),
    new THREE.Vector2(0.095, 0.085),
    new THREE.Vector2(0.155, 0.115),
    new THREE.Vector2(0.145, 0.128),
    new THREE.Vector2(0.002, 0.128),
  ];
  const cradleBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cradleProf, 24)), mats.gold);
  const cradleVelvetPad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.132, 0.140, 0.022, 24)), mats.royalBlue);
  cradleVelvetPad.position.y = 0.132;
  diorama.add(cradleBase, cradleVelvetPad);

  let coreEmissiveMat = null;
  const sapphireRelicMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    emissive: new THREE.Color(0x1e40af),
    emissiveIntensity: 0.34,
    roughness: 0.08,
    metalness: 0.20,
    clearcoat: 1.0,
    flatShading: true,
  }));

  if (spec.kind === 'locust') {
    // Ⅰ 冰封怀表配香槟金托座（微缩巴洛克冰封星轨怀表 + 香槟金弧形支架 + 皇家蓝表盘与指针）
    const dialMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x102a68,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.44,
      roughness: 0.22,
      metalness: 0.28,
    }));
    coreEmissiveMat = dialMat;

    // 香槟金双爪托架支撑怀表微微后仰呈现表盘
    for (const sx of [-0.09, 0.09]) {
      const armC = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sx * 0.7, 0.13, 0.02),
        new THREE.Vector3(sx * 1.15, 0.20, 0.04),
        new THREE.Vector3(sx, 0.28, 0.02)
      );
      diorama.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armC, 10, 0.011, 8, false)), mats.gold));
    }
    const watchGroup = new THREE.Group();
    watchGroup.position.set(0, 0.34, 0.01);
    watchGroup.rotation.x = -0.22;

    const watchCase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.056, 28)), mats.gold);
    watchCase.rotation.x = Math.PI * 0.5;
    const watchBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.016, 10, 32)), mats.gold);
    watchBezel.position.z = 0.028;
    const watchDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.145, 28)), dialMat);
    watchDial.position.z = 0.030;
    const watchCrystal = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.148, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.34)),
      mats.clearIce
    );
    watchCrystal.rotation.x = Math.PI * 0.5;
    watchCrystal.position.z = -0.022;
    // 时针、分针与 12 枚刻度金珠
    const handH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.088, 0.008)), mats.gold);
    handH.position.set(0.022, 0.032, 0.038);
    handH.rotation.z = -0.55;
    const handM = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.009, 0.118, 0.008)), mats.gold);
    handM.position.set(-0.032, 0.038, 0.040);
    handM.rotation.z = 0.72;
    const centerPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 8)), mats.gold);
    centerPin.position.z = 0.042;
    const tickGeo = tracker.geo(new THREE.SphereGeometry(0.007, 6, 6));
    for (let t = 0; t < 12; t++) {
      const a = (t / 12) * Math.PI * 2;
      const tk = new THREE.Mesh(tickGeo, mats.gold);
      tk.position.set(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.035);
      watchGroup.add(tk);
    }
    // 顶部怀表表冠颈与提环
    const crownNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.052, 12)), mats.gold);
    crownNeck.position.y = 0.19;
    const bowRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.009, 8, 20)), mats.gold);
    bowRing.position.y = 0.245;
    const frostSealRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.008, 8, 28)), mats.clearIce);
    frostSealRing.rotation.set(0.35, 0.45, 0);
    watchGroup.add(watchCase, watchBezel, watchDial, watchCrystal, handH, handM, centerPin, crownNeck, bowRing, frostSealRing);
    diorama.add(watchGroup);
  } else if (spec.kind === 'cradle') {
    // Ⅱ 冰晶雪莲配香槟金托座（双层 12 瓣精雕曲冰莲瓣 + 金蕊冰心，彻底替代灰白疙瘩！）
    const lotusCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdceeff,
      emissive: new THREE.Color(0x60c2f8),
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      flatShading: true,
    }));
    coreEmissiveMat = lotusCoreMat;

    const chaliceStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.048, 0.14, 16)), mats.gold);
    chaliceStem.position.y = 0.19;
    const chaliceCup = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.015, 8, 24)), mats.gold);
    chaliceCup.rotation.x = Math.PI * 0.5;
    chaliceCup.position.y = 0.255;
    diorama.add(chaliceStem, chaliceCup);

    const pShape = new THREE.Shape();
    pShape.moveTo(0, 0);
    pShape.bezierCurveTo(0.068, 0.045, 0.078, 0.145, 0, 0.225);
    pShape.bezierCurveTo(-0.078, 0.145, -0.068, 0.045, 0, 0);
    const outerPetalGeo = tracker.geo(new THREE.ExtrudeGeometry(pShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 10,
    }));
    outerPetalGeo.translate(0, 0, -0.007);

    const lotusGroup = new THREE.Group();
    lotusGroup.position.y = 0.26;
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const hOut = new THREE.Group();
      hOut.rotation.y = a;
      const po = new THREE.Mesh(outerPetalGeo, mats.clearIce);
      po.position.set(0, 0, 0.068);
      po.rotation.x = 0.62;
      hOut.add(po);
      lotusGroup.add(hOut);

      const hIn = new THREE.Group();
      hIn.rotation.y = a + Math.PI / 6;
      const pi = new THREE.Mesh(outerPetalGeo, lotusCoreMat);
      pi.scale.set(0.76, 0.84, 0.85);
      pi.position.set(0, 0.02, 0.046);
      pi.rotation.x = 0.30;
      hIn.add(pi);
      lotusGroup.add(hIn);
    }
    const heartGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), sapphireRelicMat);
    heartGem.scale.set(0.86, 1.38, 0.86);
    heartGem.position.y = 0.125;
    const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 8));
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const st = new THREE.Mesh(stamenGeo, mats.gold);
      st.position.set(Math.cos(a) * 0.065, 0.145, Math.sin(a) * 0.065);
      lotusGroup.add(st);
    }
    lotusGroup.add(heartGem);
    diorama.add(lotusGroup);
  } else if (spec.kind === 'crest') {
    // Ⅲ 微缩星辉皇冠配香槟金丝绒托座（实体倒角厚金微缩王冠 + 皇家蓝绒冠心 + 冰晶顶星）
    const crestCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7fe2ff,
      emissive: new THREE.Color(0x4c75f5),
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.16,
      clearcoat: 1.0,
      flatShading: true,
    }));
    coreEmissiveMat = crestCoreMat;

    const cushion = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.145, 20, 14)), mats.royalBlue);
    cushion.scale.set(1.0, 0.56, 1.0);
    cushion.position.y = 0.19;
    const cushionGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.011, 8, 28)), mats.gold);
    cushionGoldPiping.rotation.x = Math.PI * 0.5;
    cushionGoldPiping.position.y = 0.19;

    const crownGroup = new THREE.Group();
    crownGroup.position.y = 0.24;
    const bandProf = [
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.132, 0.0),
      new THREE.Vector2(0.152, 0.095),
      new THREE.Vector2(0.134, 0.105),
      new THREE.Vector2(0.110, 0.0),
    ];
    const band = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bandProf, 24)), mats.gold);
    const rimBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.011, 8, 24)), mats.gold);
    rimBot.rotation.x = Math.PI * 0.5;
    rimBot.position.y = 0.008;
    const rimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.146, 0.010, 8, 24)), mats.gold);
    rimTop.rotation.x = Math.PI * 0.5;
    rimTop.position.y = 0.098;
    crownGroup.add(band, rimBot, rimTop);

    const peakGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.125, 4));
    const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const pk = new THREE.Mesh(peakGeo, mats.gold);
      pk.position.set(Math.cos(a) * 0.140, 0.145, Math.sin(a) * 0.140);
      pk.rotation.y = -a;
      const gm = new THREE.Mesh(gemGeo, k % 2 === 0 ? sapphireRelicMat : crestCoreMat);
      gm.position.set(Math.cos(a) * 0.144, 0.052, Math.sin(a) * 0.144);
      crownGroup.add(pk, gm);
    }
    for (let a = 0; a < 4; a++) {
      const ang = (a / 4) * Math.PI * 2;
      const arc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.cos(ang) * 0.140, 0.10, Math.sin(ang) * 0.140),
        new THREE.Vector3(Math.cos(ang) * 0.120, 0.24, Math.sin(ang) * 0.120),
        new THREE.Vector3(0, 0.25, 0)
      );
      crownGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(arc, 12, 0.010, 6, false)), mats.gold));
    }
    const topStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), crestCoreMat);
    topStar.scale.set(0.80, 1.48, 0.80);
    topStar.position.y = 0.31;
    crownGroup.add(topStar);
    diorama.add(cushion, cushionGoldPiping, crownGroup);
  } else {
    // Ⅳ 霜原冰晶圣剑微缩礼器配香槟金剑座（立体菱脊冰刃 + 巴洛克卷翼金护手 + 蓝宝石剑首）
    const bladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdceeff,
      emissive: new THREE.Color(0x7fe2ff),
      emissiveIntensity: 0.60,
      roughness: 0.06,
      metalness: 0.20,
      clearcoat: 1.0,
      flatShading: true,
    }));
    coreEmissiveMat = bladeMat;

    const iceAnvil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.135, 0.09, 8)), mats.clearIce);
    iceAnvil.position.y = 0.175;
    const anvilCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.012, 8, 20)), mats.gold);
    anvilCollar.rotation.x = Math.PI * 0.5;
    anvilCollar.position.y = 0.215;

    const blade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.36, 4)), bladeMat);
    blade.scale.set(1.25, 1.0, 0.45);
    blade.rotation.x = Math.PI;
    blade.position.y = 0.36;
    const guardArc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.145, 0.565, 0),
      new THREE.Vector3(0, 0.520, 0),
      new THREE.Vector3(0.145, 0.565, 0)
    );
    const guard = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardArc, 16, 0.015, 8, false)), mats.gold);
    const guardCenter = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), sapphireRelicMat);
    guardCenter.position.set(0, 0.535, 0.012);
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.019, 0.115, 10)), mats.royalBlue);
    grip.position.y = 0.605;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.gold);
    pommel.scale.set(0.88, 1.32, 0.88);
    pommel.position.y = 0.682;
    diorama.add(iceAnvil, anvilCollar, blade, guard, guardCenter, grip, pommel);
  }

  let focusBoost = 0;

  return {
    group: root,
    spec,
    triggerFocus() {
      focusBoost = 1.0;
    },
    update(dt, elapsed, env) {
      focusBoost = Math.max(0, focusBoost - dt * 0.52);
      const nightF = (env && env.nightFactor) || 0.65;
      const flash = (env && env.lightningFlash) || 0;

      // 礼器于香槟金托座上端庄缓旋（底部紧贴展台顶面 y = 1.12 绝不悬空穿模！）
      diorama.rotation.y = elapsed * (0.48 + focusBoost * 1.25) + spec.phase;

      // 外光环与光晕呼应
      auraRing.rotation.z = elapsed * (0.58 + focusBoost * 1.6) + spec.phase;
      auraRing.rotation.y = elapsed * 0.38;
      auraRingMat.opacity = Math.min(0.58, 0.24 + nightF * 0.08 + focusBoost * 0.24 + Math.sin(elapsed * 2.1 + spec.phase) * 0.04);

      amberGlassMat.emissiveIntensity = 0.10 + nightF * 0.06 + focusBoost * 0.28 + flash * 0.18;

      if (coreEmissiveMat) {
        coreEmissiveMat.emissiveIntensity = Math.min(
          0.80,
          0.46 + nightF * 0.12 + focusBoost * 0.24 + Math.sin(elapsed * 2.2 + spec.phase) * 0.05
        );
      }

      haloMat.opacity = Math.min(0.36, 0.14 + nightF * 0.06 + focusBoost * 0.18);
      const sc = 1.14 + focusBoost * 0.36 + Math.sin(elapsed * 1.9 + spec.phase) * 0.05;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 精密钟表级渐开线风格倒角正齿轮几何体（ExtrudeGeometry 真倒角 + 中心轴孔 + 镂空辐条，严格零 import）
 */
function createBeveledSpurGearGeo(THREE, tracker, {
  teeth = 18,
  pitchR = 0.22,
  toothDepth = 0.032,
  boreR = 0.032,
  depth = 0.024,
  bevelSize = 0.004,
  bevelThickness = 0.004,
  spokes = 0,
} = {}) {
  const rootR = Math.max(boreR + 0.025, pitchR - toothDepth * 0.56);
  const tipR = pitchR + toothDepth * 0.44;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.52;
    const a4 = a0 + step * 0.66;
    const x0 = Math.cos(a0) * rootR;
    const y0 = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const bore = new THREE.Path();
  bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  if (spokes >= 3 && rootR > boreR + 0.075) {
    const holeInner = boreR + 0.028;
    const holeOuter = rootR - 0.028;
    const spokeSpan = (Math.PI * 2) / spokes;
    const padAng = 0.17;
    for (let s = 0; s < spokes; s++) {
      const sa0 = s * spokeSpan + padAng;
      const sa1 = (s + 1) * spokeSpan - padAng;
      if (sa1 <= sa0 + 0.08) continue;
      const cut = new THREE.Path();
      cut.moveTo(Math.cos(sa0) * holeInner, Math.sin(sa0) * holeInner);
      cut.absarc(0, 0, holeInner, sa0, sa1, false);
      cut.lineTo(Math.cos(sa1) * holeOuter, Math.sin(sa1) * holeOuter);
      cut.absarc(0, 0, holeOuter, sa1, sa0, true);
      cut.closePath();
      shape.holes.push(cut);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, -depth * 0.5, 0);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/**
 * 精密双色倒角齿槽常平环几何体（外缘均匀径向刻度齿 + 内圆镂空 + ExtrudeGeometry 真倒角，XY 平面居中）
 */
function createBeveledNotchedRingGeo(THREE, tracker, {
  innerR = 0.78,
  outerR = 0.85,
  depth = 0.038,
  notchCount = 32,
  notchH = 0.024,
  bevelSize = 0.004,
  bevelThickness = 0.004,
} = {}) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / notchCount;
  const tipR = outerR + notchH;

  for (let i = 0; i < notchCount; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.24;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.66;
    const x0 = Math.cos(a0) * outerR;
    const y0 = Math.sin(a0) * outerR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a4) * outerR, Math.sin(a4) * outerR);
  }
  shape.closePath();

  const innerHole = new THREE.Path();
  innerHole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(innerHole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/**
 * 构建英雄级物品景 ②：精密机械意识星象仪浑天仪
 * 精雕雪瓷底座 + 倒角黄铜/烤蓝钢双色啮合齿轮底盘（主齿轮+3卫星齿轮+副传动小齿轮）
 * + 3 层嵌套倒角齿槽双色常平环 + 烤蓝钢测地线晶核笼 + 细光轨弧线（全量 castShadow/receiveShadow，零 import / 零 transmission）
 */
function buildMindAstrolabeOrrery(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3，保持非投影）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.26,
    d: 2.26,
    opacity: 0.48,
    y: 0.014,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  shadow.userData.skipOrreryShadow = true;
  root.add(shadow);

  // 钟表级黄铜 / 古铜金 / 烤蓝钢双色 PBR 金属材质组（严格零 transmission）
  const ironNorm = (worldTex && worldTex.normals && worldTex.normals.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const brushedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c878,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    metalness: 0.86,
    roughness: 0.28,
    emissive: new THREE.Color(0x4a3512),
    emissiveIntensity: 0.14,
    envMapIntensity: 1.05,
  }));
  const burnishedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29b4a,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    metalness: 0.84,
    roughness: 0.34,
    emissive: new THREE.Color(0x3a260c),
    emissiveIntensity: 0.12,
    envMapIntensity: 0.96,
  }));
  const bluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263b5e,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    metalness: 0.88,
    roughness: 0.25,
    emissive: new THREE.Color(0x0d1c3a),
    emissiveIntensity: 0.16,
    envMapIntensity: 1.12,
  }));
  const bluedSteelDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2842,
    metalness: 0.82,
    roughness: 0.36,
    emissive: new THREE.Color(0x091326),
    emissiveIntensity: 0.12,
    envMapIntensity: 0.94,
  }));

  // 1. 顺滑 32 段车削雪瓷皇家蓝多阶台座（y = 0..1.12m）
  const baseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.74, 0.11),
    new THREE.Vector2(0.60, 0.20),
    new THREE.Vector2(0.62, 0.26),
    new THREE.Vector2(0.40, 0.42),
    new THREE.Vector2(0.30, 0.72),
    new THREE.Vector2(0.36, 0.86),
    new THREE.Vector2(0.55, 1.02),
    new THREE.Vector2(0.59, 1.12),
    new THREE.Vector2(0.002, 1.12),
  ];
  const baseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 32)), mats.porcelainMarble);
  const royalCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.605, 0.625, 0.085, 32)), mats.royalBlue);
  royalCollar.position.y = 0.23;
  const bluedRetainingRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.575, 0.028, 12, 48)), bluedSteelMat);
  bluedRetainingRim.rotation.x = Math.PI * 0.5;
  bluedRetainingRim.position.y = 1.125;
  const gearDeckPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.545, 0.565, 0.042, 40)), brushedBrassMat);
  gearDeckPlate.position.y = 1.142;
  const gearDeckWell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.475, 0.475, 0.016, 40)), bluedSteelDarkMat);
  gearDeckWell.position.y = 1.164;
  root.add(baseMesh, royalCollar, bluedRetainingRim, gearDeckPlate, gearDeckWell);

  // 12 枚周向六角黄铜紧固螺栓（严密锁合机械齿轮盘外缘）
  const hexBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, 0.020, 6));
  const hexWasherGeo = tracker.geo(new THREE.CylinderGeometry(0.023, 0.023, 0.008, 12));
  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const bx = Math.cos(ba) * 0.515;
    const bz = Math.sin(ba) * 0.515;
    const washer = new THREE.Mesh(hexWasherGeo, bluedSteelMat);
    washer.position.set(bx, 1.167, bz);
    const bolt = new THREE.Mesh(hexBoltGeo, burnishedBrassMat);
    bolt.position.set(bx, 1.176, bz);
    bolt.rotation.y = ba;
    root.add(washer, bolt);
  }

  // 2. 精密啮合倒角正齿轮传动底盘（y = 1.175..1.255m，节圆严格相切 R_bull 0.220 + R_sat 0.130 = 0.350）
  const gearDeckY = 1.188;
  const BULL_TEETH = 22;
  const SAT_TEETH = 13;
  const BULL_PITCH = 0.220;
  const SAT_PITCH = 0.130;
  const SAT_DIST = BULL_PITCH + SAT_PITCH; // 0.350m，外齿顶 0.350+0.145=0.495 < 0.545 盘缘零溢出

  const bullGear = new THREE.Mesh(
    createBeveledSpurGearGeo(THREE, tracker, {
      teeth: BULL_TEETH,
      pitchR: BULL_PITCH,
      toothDepth: 0.030,
      boreR: 0.056,
      depth: 0.028,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      spokes: 6,
    }),
    brushedBrassMat
  );
  bullGear.position.y = gearDeckY;
  root.add(bullGear);

  // 同轴上层 16 齿副皇冠齿轮（y = 1.226m）与烤蓝钢 10 齿驱动小齿轮严格啮合
  const CROWN_TEETH = 16;
  const PINION_TEETH = 10;
  const CROWN_PITCH = 0.148;
  const PINION_PITCH = 0.092;
  const PINION_DIST = CROWN_PITCH + PINION_PITCH; // 0.240m

  const crownGear = new THREE.Mesh(
    createBeveledSpurGearGeo(THREE, tracker, {
      teeth: CROWN_TEETH,
      pitchR: CROWN_PITCH,
      toothDepth: 0.024,
      boreR: 0.048,
      depth: 0.022,
      bevelSize: 0.0035,
      bevelThickness: 0.0035,
      spokes: 5,
    }),
    burnishedBrassMat
  );
  crownGear.position.y = gearDeckY + 0.036;
  root.add(crownGear);

  const drivePinion = new THREE.Mesh(
    createBeveledSpurGearGeo(THREE, tracker, {
      teeth: PINION_TEETH,
      pitchR: PINION_PITCH,
      toothDepth: 0.022,
      boreR: 0.022,
      depth: 0.024,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      spokes: 0,
    }),
    bluedSteelMat
  );
  const pinionAng = Math.PI * 0.5; // 正前偏侧，避开 45°/135°/225°/315° 支架臂与 30°/150°/270° 卫星轮
  drivePinion.position.set(Math.cos(pinionAng) * PINION_DIST, gearDeckY + 0.036, Math.sin(pinionAng) * PINION_DIST);
  const pinionPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 0.092, 12)), bluedSteelDarkMat);
  pinionPost.position.set(drivePinion.position.x, gearDeckY + 0.018, drivePinion.position.z);
  const pinionCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 12)), brushedBrassMat);
  pinionCap.position.set(drivePinion.position.x, gearDeckY + 0.056, drivePinion.position.z);
  root.add(drivePinion, pinionPost, pinionCap);

  // 3 枚对称啮合的 13 齿卫星正齿轮（错开 4 根弧臂位于 30° / 150° / 270°，黄铜与烤蓝钢双色交错）
  const satGearGeo = createBeveledSpurGearGeo(THREE, tracker, {
    teeth: SAT_TEETH,
    pitchR: SAT_PITCH,
    toothDepth: 0.028,
    boreR: 0.024,
    depth: 0.026,
    bevelSize: 0.0035,
    bevelThickness: 0.0035,
    spokes: 4,
  });
  const satAxleGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.056, 12));
  const satCapGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 0.012, 12));
  const satAngles = [Math.PI / 6, (5 * Math.PI) / 6, (3 * Math.PI) / 2];
  const satGears = [];
  for (let s = 0; s < satAngles.length; s++) {
    const sa = satAngles[s];
    const sx = Math.cos(sa) * SAT_DIST;
    const sz = Math.sin(sa) * SAT_DIST;
    const gMesh = new THREE.Mesh(satGearGeo, s === 1 ? bluedSteelMat : burnishedBrassMat);
    gMesh.position.set(sx, gearDeckY, sz);
    const axle = new THREE.Mesh(satAxleGeo, bluedSteelDarkMat);
    axle.position.set(sx, gearDeckY + 0.004, sz);
    const cap = new THREE.Mesh(satCapGeo, s === 1 ? brushedBrassMat : bluedSteelMat);
    cap.position.set(sx, gearDeckY + 0.024, sz);
    root.add(gMesh, axle, cap);
    satGears.push({ mesh: gMesh, angle: sa, phase: Math.PI / SAT_TEETH + sa * (1 + BULL_TEETH / SAT_TEETH) });
  }

  // 中心烤蓝钢主轴塔座（直承浑天仪外环南极支座）
  const centerTurret = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.088, 0.145, 20)), bluedSteelMat);
  centerTurret.position.y = 1.235;
  const centerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.014, 10, 24)), brushedBrassMat);
  centerCollar.rotation.x = Math.PI * 0.5;
  centerCollar.position.y = 1.285;
  root.add(centerTurret, centerCollar);

  // 3. 固定外层双色子午环与地平承托环 + 烤蓝钢 U 形摇篮弯臂（orreryY = 2.40, cradleRadius = 1.02 => 底缘 1.335m > 齿轮台 1.24m，零穿座！）
  const cradleRadius = 1.02;
  const orreryY = 2.40;
  const southStanchion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.050, 0.16, 16)), brushedBrassMat);
  southStanchion.position.y = 1.33;
  const southPoleBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.068, 16)), bluedSteelMat);
  southPoleBoss.position.y = orreryY - cradleRadius;
  root.add(southStanchion, southPoleBoss);

  // 标志性烤蓝钢弧形 U 型摇篮托臂（呼应参考浑天仪中心弧形深蓝钢托臂轮廓）
  const yokeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.26, 0.02),
    new THREE.Vector3(0, 1.38, 0.36),
    new THREE.Vector3(0, 1.66, 0.78),
    new THREE.Vector3(0, 2.04, 1.01),
    new THREE.Vector3(0, orreryY, cradleRadius),
  ]);
  const cradleYoke = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(yokeCurve, 22, 0.028, 12, false)), bluedSteelMat);
  const yokeBrassClasp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 12, 10)), brushedBrassMat);
  yokeBrassClasp.position.set(0, orreryY, cradleRadius);
  root.add(cradleYoke, yokeBrassClasp);

  // 固定外地平环（倒角黄铜刻度带 + 内嵌烤蓝钢微阶环）
  const cradleHorizonRing = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: cradleRadius - 0.045,
      outerR: cradleRadius + 0.015,
      depth: 0.036,
      notchCount: 44,
      notchH: 0.022,
      bevelSize: 0.004,
      bevelThickness: 0.004,
    }),
    brushedBrassMat
  );
  cradleHorizonRing.rotation.x = Math.PI * 0.5;
  cradleHorizonRing.position.y = orreryY;

  const cradleHorizonInlay = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(cradleRadius - 0.046, 0.014, 10, 56)),
    bluedSteelMat
  );
  cradleHorizonInlay.rotation.x = Math.PI * 0.5;
  cradleHorizonInlay.position.y = orreryY;

  // 固定外子午环（烤蓝钢倒角齿槽外环 + 黄铜度标铆钉）
  const cradleMeridianRing = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: cradleRadius - 0.040,
      outerR: cradleRadius + 0.012,
      depth: 0.034,
      notchCount: 40,
      notchH: 0.020,
      bevelSize: 0.004,
      bevelThickness: 0.004,
    }),
    bluedSteelMat
  );
  cradleMeridianRing.position.y = orreryY;
  root.add(cradleHorizonRing, cradleHorizonInlay, cradleMeridianRing);

  // 4 道双色弧形支架臂（45°/135°/225°/315°，下锚入齿轮盘外圈、上铆入固定地平环，黄铜与烤蓝钢卡箍交错）
  const jointBossGeo = tracker.geo(new THREE.SphereGeometry(0.048, 12, 10));
  const armCollarGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.010, 8, 18));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.515, 1.15, sa * 0.515),
      new THREE.Vector3(ca * 0.84, 1.52, sa * 0.84),
      new THREE.Vector3(ca * 1.00, 1.98, sa * 1.00),
      new THREE.Vector3(ca * cradleRadius, orreryY, sa * cradleRadius),
    ]);
    const arm = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.022, 10, false)),
      i % 2 === 0 ? brushedBrassMat : bluedSteelMat
    );
    const topJoint = new THREE.Mesh(jointBossGeo, i % 2 === 0 ? bluedSteelMat : brushedBrassMat);
    topJoint.position.set(ca * cradleRadius, orreryY, sa * cradleRadius);
    const botJoint = new THREE.Mesh(jointBossGeo, bluedSteelMat);
    botJoint.scale.setScalar(0.84);
    botJoint.position.set(ca * 0.515, 1.155, sa * 0.515);
    const midCollar = new THREE.Mesh(armCollarGeo, brushedBrassMat);
    midCollar.position.set(ca * 0.84, 1.52, sa * 0.84);
    midCollar.lookAt(ca * 1.00, 1.98, sa * 1.00);
    root.add(arm, topJoint, botJoint, midCollar);
  }

  // 4. 浑天仪核心装配点（y = 2.40）：南北极贯穿轴 + 3 层嵌套倒角双色齿槽常平环（零浮环、零穿座！）
  const orreryCenter = new THREE.Group();
  orreryCenter.position.y = orreryY;
  root.add(orreryCenter);

  const polarAxisTilt = new THREE.Group();
  polarAxisTilt.rotation.z = 0.36;
  const polarShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, cradleRadius * 2.04, 12)), brushedBrassMat);
  const northPoleCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.072, 16)), bluedSteelMat);
  northPoleCollar.position.y = cradleRadius - 0.015;
  const northPoleFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.062, 0)), brushedBrassMat);
  northPoleFinial.scale.set(0.82, 1.52, 0.82);
  northPoleFinial.position.y = cradleRadius + 0.075;
  const southPoleCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.072, 16)), bluedSteelMat);
  southPoleCollar.position.y = -cradleRadius + 0.015;
  polarAxisTilt.add(polarShaft, northPoleCollar, northPoleFinial, southPoleCollar);
  orreryCenter.add(polarAxisTilt);

  const rivetBossGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.056, 12));
  const pinCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.040, 12));

  // 第 1 层：倒角拉丝黄铜齿槽外环（r = 0.84，36 齿）+ 内嵌烤蓝钢细衬环 + 赤道双耳轴铆接中环
  const outerRingGroup = new THREE.Group();
  const outerBand = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: 0.785,
      outerR: 0.855,
      depth: 0.042,
      notchCount: 36,
      notchH: 0.026,
      bevelSize: 0.004,
      bevelThickness: 0.004,
    }),
    brushedBrassMat
  );
  const outerInnerLiner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.782, 0.011, 8, 52)), bluedSteelMat);
  const outerHubN = new THREE.Mesh(rivetBossGeo, bluedSteelMat);
  outerHubN.position.y = 0.82;
  const outerHubS = new THREE.Mesh(rivetBossGeo, bluedSteelMat);
  outerHubS.position.y = -0.82;
  // 外环→中环（r = 0.82 -> 0.62）烤蓝钢赤道双枢轴与黄铜套环
  const pinOM_L = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10)), bluedSteelMat);
  pinOM_L.rotation.z = Math.PI * 0.5;
  pinOM_L.position.x = -0.71;
  const pinOM_R = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10)), bluedSteelMat);
  pinOM_R.rotation.z = Math.PI * 0.5;
  pinOM_R.position.x = 0.71;
  const rivetOM_L = new THREE.Mesh(pinCollarGeo, brushedBrassMat);
  rivetOM_L.rotation.z = Math.PI * 0.5;
  rivetOM_L.position.x = -0.82;
  const rivetOM_R = new THREE.Mesh(pinCollarGeo, brushedBrassMat);
  rivetOM_R.rotation.z = Math.PI * 0.5;
  rivetOM_R.position.x = 0.82;
  outerRingGroup.add(outerBand, outerInnerLiner, outerHubN, outerHubS, pinOM_L, pinOM_R, rivetOM_L, rivetOM_R);
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(studGeo, i % 2 === 0 ? mats.clearIce : bluedSteelMat);
    st.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.024);
    outerRingGroup.add(st);
  }

  // 第 2 层：倒角烤蓝钢齿槽中环（r = 0.62，28 齿）+ 冰青微辉刻纹内环 + Y 轴黄铜双枢轴铆接内环
  const midRingGroup = new THREE.Group();
  const midRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7fe2ff,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.34,
    roughness: 0.16,
    metalness: 0.44,
    transmission: 0,
    clearcoat: 0.92,
  }));
  const midBand = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: 0.572,
      outerR: 0.635,
      depth: 0.038,
      notchCount: 28,
      notchH: 0.022,
      bevelSize: 0.0038,
      bevelThickness: 0.0038,
    }),
    bluedSteelMat
  );
  const midGlowLiner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.568, 0.011, 8, 44)), midRingMat);
  const midRivetL = new THREE.Mesh(pinCollarGeo, brushedBrassMat);
  midRivetL.rotation.z = Math.PI * 0.5;
  midRivetL.position.x = -0.605;
  const midRivetR = new THREE.Mesh(pinCollarGeo, brushedBrassMat);
  midRivetR.rotation.z = Math.PI * 0.5;
  midRivetR.position.x = 0.605;
  // 中环→内环（r = 0.60 -> 0.41）黄铜 Y 轴双枢轴与烤蓝钢套环
  const pinMI_T = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10)), brushedBrassMat);
  pinMI_T.position.y = 0.50;
  const pinMI_B = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10)), brushedBrassMat);
  pinMI_B.position.y = -0.50;
  midRingGroup.add(midBand, midGlowLiner, midRivetL, midRivetR, pinMI_T, pinMI_B);
  const beadGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.044, 8));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bd = new THREE.Mesh(beadGeo, brushedBrassMat);
    bd.rotation.x = Math.PI * 0.5;
    bd.position.set(Math.cos(a) * 0.604, Math.sin(a) * 0.604, 0);
    midRingGroup.add(bd);
  }

  // 第 3 层：倒角拉丝黄铜齿槽内环（r = 0.41，20 齿）+ 烤蓝钢内圈细线 + 对置精工指针
  const innerRingGroup = new THREE.Group();
  const innerBand = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: 0.372,
      outerR: 0.422,
      depth: 0.032,
      notchCount: 20,
      notchH: 0.018,
      bevelSize: 0.0032,
      bevelThickness: 0.0032,
    }),
    brushedBrassMat
  );
  const innerSteelLiner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.369, 0.009, 8, 36)), bluedSteelMat);
  const innerRivetT = new THREE.Mesh(pinCollarGeo, bluedSteelMat);
  innerRivetT.scale.setScalar(0.84);
  innerRivetT.position.y = 0.398;
  const innerRivetB = new THREE.Mesh(pinCollarGeo, bluedSteelMat);
  innerRivetB.scale.setScalar(0.84);
  innerRivetB.position.y = -0.398;
  const pointerA = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, 0.145, 8)), brushedBrassMat);
  pointerA.position.y = 0.295;
  const pointerB = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, 0.145, 8)), brushedBrassMat);
  pointerB.rotation.x = Math.PI;
  pointerB.position.y = -0.295;
  innerRingGroup.add(innerBand, innerSteelLiner, innerRivetT, innerRivetB, pointerA, pointerB);

  // 真常平架父子层级串联：polarAxisTilt -> outerRingGroup -> midRingGroup -> innerRingGroup
  midRingGroup.add(innerRingGroup);
  outerRingGroup.add(midRingGroup);
  polarAxisTilt.add(outerRingGroup);

  // 5. 中心暖冰双韵星核 + 实体烤蓝钢二十面体测地线晶笼（30 根实心金属棱杆 + 12 枚节点珠，零线框锯齿、真投阴影）
  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ff,
    emissive: new THREE.Color(0x52c4f8),
    emissiveIntensity: 0.64,
    roughness: 0.12,
    metalness: 0.12,
    transmission: 0,
    clearcoat: 0.90,
  }));
  const starCoreGroup = new THREE.Group();
  const starCore = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.158, 1)), coreMat);
  starCoreGroup.add(starCore);

  // 构建实体二十面体烤蓝钢晶笼（黄金比例 12 顶点与 30 条等长边）
  const phi = (1 + Math.sqrt(5)) * 0.5;
  const cageR = 0.192;
  const rawVerts = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ].map(([vx, vy, vz]) => new THREE.Vector3(vx, vy, vz).normalize().multiplyScalar(cageR));
  const cageNodeGeo = tracker.geo(new THREE.SphereGeometry(0.011, 8, 6));
  const cageEdgeBaseLen = rawVerts[0].distanceTo(rawVerts[1]);
  const cageStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.0052, 0.0052, cageEdgeBaseLen, 6));
  const upVec = new THREE.Vector3(0, 1, 0);
  const edgeMid = new THREE.Vector3();
  const edgeDir = new THREE.Vector3();
  const edgeQuat = new THREE.Quaternion();
  for (let i = 0; i < rawVerts.length; i++) {
    const nMesh = new THREE.Mesh(cageNodeGeo, brushedBrassMat);
    nMesh.position.copy(rawVerts[i]);
    starCoreGroup.add(nMesh);
    for (let j = i + 1; j < rawVerts.length; j++) {
      const d = rawVerts[i].distanceTo(rawVerts[j]);
      if (Math.abs(d - cageEdgeBaseLen) < 0.025) {
        edgeMid.addVectors(rawVerts[i], rawVerts[j]).multiplyScalar(0.5);
        edgeDir.subVectors(rawVerts[j], rawVerts[i]).normalize();
        edgeQuat.setFromUnitVectors(upVec, edgeDir);
        const strut = new THREE.Mesh(cageStrutGeo, bluedSteelDarkMat);
        strut.position.copy(edgeMid);
        strut.quaternion.copy(edgeQuat);
        starCoreGroup.add(strut);
      }
    }
  }
  polarAxisTilt.add(starCoreGroup);

  // 纤细黄铜微星轨线 + 4 枚环绕星尘黄铜/冰晶小星体
  const wireTrackA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.50, 0.0055, 6, 52)), brushedBrassMat);
  wireTrackA.rotation.set(Math.PI * 0.5 - 0.35, 0, 0);
  const wireTrackB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.0055, 6, 56)), burnishedBrassMat);
  wireTrackB.rotation.set(Math.PI * 0.5 - 0.72, 0.25, 0);
  orreryCenter.add(wireTrackA, wireTrackB);

  const orbiterGeo = tracker.geo(new THREE.SphereGeometry(0.028, 10, 10));
  const orbiters = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(orbiterGeo, i % 2 === 0 ? brushedBrassMat : bluedSteelMat);
    orreryCenter.add(m);
    orbiters.push({ mesh: m, radius: 0.50 + i * 0.095, speed: 0.85 + i * 0.26, phase: i * 1.57, tilt: 0.35 + i * 0.20 });
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x7fe2ff,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(1.24, 1.24, 1);
  coreHalo.userData.skipOrreryShadow = true;
  orreryCenter.add(coreHalo);

  // 全量结构部件统一开启 castShadow / receiveShadow（排除贴地接触影与发光精灵）
  root.traverse((obj) => {
    if (obj && obj.isMesh && !obj.userData.skipOrreryShadow) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  root.userData.astrolabeCheck = {
    pedestalTopY: 1.24,
    meridianBottomY: orreryY - cradleRadius - 0.036,
    hasPolarAxis: true,
    hasGimbalRivets: true,
    hasMeshingGearBase: true,
    hasNotchedDualToneGimbals: true,
  };

  let resonance = 0;
  let gearClock = 0;

  return {
    group: root,
    triggerResonance() {
      resonance = 1.0;
    },
    update(dt, elapsed, env) {
      resonance = Math.max(0, resonance - dt * 0.46);
      const nightF = (env && env.nightFactor) || 0.65;
      const flash = (env && env.lightningFlash) || 0;
      const spinMul = 1.0 + resonance * 3.2;
      gearClock += dt * 0.42 * spinMul;

      // 底座 5 枚正齿轮严格按齿比反向啮合联动（零每帧分配）
      bullGear.rotation.y = gearClock;
      crownGear.rotation.y = -gearClock * 0.65;
      drivePinion.rotation.y = gearClock * 0.65 * (CROWN_TEETH / PINION_TEETH) + Math.PI / PINION_TEETH;
      for (let s = 0; s < satGears.length; s++) {
        const sg = satGears[s];
        sg.mesh.rotation.y = -gearClock * (BULL_TEETH / SAT_TEETH) + sg.phase;
      }

      // 三层倒角齿槽常平架沿各自物理铆钉枢轴精密差速进动（每枚铆钉与极轴 100% 实心啮合！）
      outerRingGroup.rotation.y = elapsed * 0.30 * spinMul;
      midRingGroup.rotation.x = 0.42 + elapsed * 0.44 * spinMul;
      innerRingGroup.rotation.y = -elapsed * 0.66 * spinMul;

      starCoreGroup.rotation.y = elapsed * 0.92 * spinMul;
      starCoreGroup.rotation.x = Math.sin(elapsed * 0.55) * 0.18;
      starCoreGroup.position.y = Math.sin(elapsed * 2.1) * 0.026;

      for (let i = 0; i < orbiters.length; i++) {
        const ob = orbiters[i];
        const a = elapsed * ob.speed + ob.phase + resonance * 1.6;
        ob.mesh.position.set(
          Math.cos(a) * ob.radius,
          Math.sin(a) * ob.radius * Math.sin(ob.tilt),
          Math.sin(a) * ob.radius * Math.cos(ob.tilt)
        );
      }

      coreMat.emissiveIntensity = Math.min(
        0.78,
        0.52 + nightF * 0.12 + resonance * 0.22 + flash * 0.14
      );
      midRingMat.emissiveIntensity = Math.min(0.68, 0.28 + nightF * 0.12 + resonance * 0.32);
      coreHaloMat.opacity = Math.min(0.38, 0.18 + nightF * 0.08 + resonance * 0.16);
      const hSc = 1.22 + resonance * 0.40 + Math.sin(elapsed * 2.0) * 0.05;
      coreHalo.scale.set(hSc, hSc, 1);
    },
  };
}

/**
 * 构建英雄级物品景 ③A：冰廊雪瓷记忆书卷展台（H.createDetailedBookstack + 悬光雪瓷铭卷）
 */
function buildGalleryScrollLectern(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.72,
    d: 1.48,
    opacity: 0.44,
    y: 0.014,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 精雕雪瓷阅读台座
  const colProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.44, 0.10),
    new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.20, 0.42),
    new THREE.Vector2(0.18, 0.78),
    new THREE.Vector2(0.30, 0.92),
    new THREE.Vector2(0.002, 0.92),
  ];
  const colMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(colProfile, 28)), mats.porcelainMarble);
  const deskSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.08, 0.78)), mats.porcelainMarble);
  deskSlab.position.set(0, 0.96, 0);
  const deskTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.028, 0.82)), mats.gold);
  deskTrim.position.set(0, 0.92, 0);
  const deskBlueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.036, 0.74)), mats.royalBlue);
  deskBlueBand.position.set(0, 0.99, 0);
  root.add(colMesh, deskSlab, deskTrim, deskBlueBand);

  // 核心复用：H.createDetailedBookstack（摊开手稿与精装书堆）
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.86,
    seed: 42,
    withShadow: false,
  });
  bookstack.position.set(-0.22, 1.005, 0.02);
  bookstack.rotation.y = 0.14;
  root.add(bookstack);

  // 右侧放置一卷系着皇家蓝火漆印的雪瓷铭卷（交互时轻柔浮光）
  const scrollRig = new THREE.Group();
  scrollRig.position.set(0.34, 1.045, 0.06);
  scrollRig.rotation.y = -0.32;

  const vellumMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.14,
    roughness: 0.52,
  }));
  const scrollBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.34, 12)), vellumMat);
  scrollBody.rotation.z = Math.PI * 0.5;
  const scrollBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.041, 0.041, 0.038, 12)), mats.royalBlue);
  scrollBand.rotation.z = Math.PI * 0.5;
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 10)), mats.gold);
  waxSeal.position.set(0, 0.042, 0.012);
  scrollRig.add(scrollBody, scrollBand, waxSeal);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const scrollGlowMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const scrollGlow = new THREE.Sprite(scrollGlowMat);
  scrollGlow.position.set(0, 0.12, 0);
  scrollGlow.scale.set(0.68, 0.68, 1);
  scrollRig.add(scrollGlow);
  root.add(scrollRig);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.6;
    },
    update(dt, elapsed, env) {
      bookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.6) * Math.PI) : 0;
      const nightF = (env && env.nightFactor) || 0.65;

      scrollRig.position.y = 1.045 + lift * 0.18 + Math.sin(elapsed * 2.6) * (0.008 + lift * 0.02);
      scrollRig.rotation.x = lift * 0.22;
      vellumMat.emissiveIntensity = 0.12 + nightF * 0.12 + lift * 0.62;
      scrollGlowMat.opacity = Math.min(0.88, 0.22 + nightF * 0.14 + lift * 0.52);
      const gSc = 0.64 + lift * 0.55;
      scrollGlow.scale.set(gSc, gSc, 1);
    },
  };
}

/**
 * 构建英雄级物品景 ③B：霜镜画框落地画架（H.createOrnateFramePainting 嵌入意识星图 CanvasTexture）
 */
function buildStarChartEasel(THREE, tracker, H, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.55,
    opacity: 0.44,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'rect',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 精雕雪瓷香槟金三脚落地画架（严格校准对标 1.65m 希尔维亚：顶铰 2.02m、画心平视高 1.38m，加装横撑与防滑金链！）
  const easelApex = new THREE.Vector3(0, 2.02, -0.05);
  const leftFootPos = new THREE.Vector3(-0.52, 0.02, 0.13);
  const rightFootPos = new THREE.Vector3(0.52, 0.02, 0.13);
  const backFootPos = new THREE.Vector3(0, 0.02, -0.68);
  const easelUp = new THREE.Vector3(0, 1, 0);
  const footShoeGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.052, 0.044, 16));

  function buildEaselLeg(footPos, topPos) {
    const dir = new THREE.Vector3().subVectors(topPos, footPos);
    const len = dir.length();
    const leg = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.030, 0.040, len, 16)),
      mats.porcelainMarble
    );
    leg.position.copy(footPos).addScaledVector(dir, 0.5);
    leg.quaternion.setFromUnitVectors(easelUp, dir.clone().normalize());
    const shoe = new THREE.Mesh(footShoeGeo, mats.gold);
    shoe.position.set(footPos.x, 0.022, footPos.z);
    root.add(shoe);
    return leg;
  }

  const leftLeg = buildEaselLeg(leftFootPos, easelApex);
  const rightLeg = buildEaselLeg(rightFootPos, easelApex);
  const backLeg = buildEaselLeg(backFootPos, easelApex);

  const crossBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.84, 12)), mats.gold);
  crossBar.rotation.z = Math.PI * 0.5;
  crossBar.position.set(0, 0.42, 0.095);
  const rearStay = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 10)), mats.gold);
  rearStay.rotation.x = Math.PI * 0.5;
  rearStay.position.set(0, 0.42, -0.22);

  const topHinge = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.058, 16, 12)), mats.gold);
  topHinge.position.copy(easelApex);
  const topHingeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.054, 0.012, 8, 20)), mats.gold);
  topHingeRing.rotation.x = Math.PI * 0.5;
  topHingeRing.position.set(easelApex.x, easelApex.y - 0.028, easelApex.z);

  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.068, 0.16)), mats.porcelainMarble);
  ledge.position.set(0, 0.88, 0.11);
  const ledgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.022, 0.18)), mats.gold);
  ledgeGold.position.set(0, 0.916, 0.11);
  const topCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), mats.gold);
  topCrown.scale.set(0.85, 1.50, 0.85);
  topCrown.position.set(easelApex.x, easelApex.y + 0.15, easelApex.z);

  root.add(leftLeg, rightLeg, backLeg, crossBar, rearStay, topHinge, topHingeRing, ledge, ledgeGold, topCrown);

  // 核心复用：H.createOrnateFramePainting（1.18m × 0.94m 贵族画框，中心 1.38m 平视尺幅，严设 withPointLight: false）
  const ornateFrame = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 0.94,
    frameWidth: 0.085,
    subject: 'starry',
    seed: 77,
    frameColor: 0xf3dca0,
    withLightBar: true,
    withPointLight: false,
  });
  ornateFrame.position.set(0, 1.39, 0.065);
  ornateFrame.rotation.x = -0.08;
  if (ornateFrame.lampMat) {
    ornateFrame.lampMat.emissiveIntensity = Math.min(1.45, ornateFrame.lampMat.emissiveIntensity);
  }

  // 嵌入定制意识星图 CanvasTexture（无 DOM 环境时优雅保留画框基底星空画）
  const chartTex = createMindStarChartTexture(THREE, tracker, H);
  let chartFaceMat = null;
  if (chartTex) {
    chartFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chartTex,
      emissiveMap: chartTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.24,
      roughness: 0.36,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const chartPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.96, 0.72)), chartFaceMat);
    chartPlane.position.z = 0.036;
    ornateFrame.add(chartPlane);
  }
  root.add(ornateFrame);

  let inspectGlow = 0;

  return {
    group: root,
    triggerInspect() {
      inspectGlow = 1.0;
    },
    update(dt, elapsed, env) {
      ornateFrame.update(elapsed, env);
      if (ornateFrame.lampMat) {
        ornateFrame.lampMat.emissiveIntensity = Math.min(1.45, ornateFrame.lampMat.emissiveIntensity);
      }
      inspectGlow = Math.max(0, inspectGlow - dt * 0.55);
      const nightF = (env && env.nightFactor) || 0.65;
      if (chartFaceMat) {
        chartFaceMat.emissiveIntensity = 0.22 + nightF * 0.24 + inspectGlow * 0.68;
      }
    },
  };
}

/**
 * 构建英雄级物品景 ④：低矮精雕雪瓷冰晶莲灯座（总高 <= 1.24m，纯雪瓷 + 香槟金 + 晶透莲瓣，零黑铁户外路灯！）
 */
function buildPorcelainLotusLantern(THREE, tracker, H, worldTex, mats, { idx = 0 } = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.02,
    d: 1.02,
    opacity: 0.34,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 顺滑 24 段车削雪瓷花萼灯座（总高 0.74m）
  const standProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.27, 0.06),
    new THREE.Vector2(0.21, 0.12),
    new THREE.Vector2(0.22, 0.17),
    new THREE.Vector2(0.13, 0.28),
    new THREE.Vector2(0.105, 0.48),
    new THREE.Vector2(0.135, 0.60),
    new THREE.Vector2(0.22, 0.70),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.002, 0.74),
  ];
  const standMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(standProfile, 24)), mats.porcelainMarble);
  const royalBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.222, 0.232, 0.048, 24)), mats.royalBlue);
  royalBand.position.y = 0.145;
  const goldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.013, 8, 28)), mats.gold);
  goldBot.rotation.x = Math.PI * 0.5;
  goldBot.position.y = 0.175;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.015, 8, 28)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.position.y = 0.74;
  root.add(standMesh, royalBand, goldBot, goldRim);

  // 6 片优雅舒展的晶透冰莲花瓣（承托中央悬浮珠光冰钻灯芯）
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.095, 0.07, 0.11, 0.22, 0, 0.34);
  petalShape.bezierCurveTo(-0.11, 0.22, -0.095, 0.07, 0, 0);
  const petalGeo = tracker.geo(new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  petalGeo.translate(0, 0, -0.011);

  const lotusPetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f5ff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.position.y = 0.74;
    holder.rotation.y = a;
    const petal = new THREE.Mesh(petalGeo, lotusPetalMat);
    petal.position.set(0, 0, 0.15);
    petal.rotation.x = 0.42;
    holder.add(petal);
    root.add(holder);
  }

  // 莲座中央冰蓝→雪白渐变切面水晶灯芯（emissiveIntensity <= 0.78 防死白）+ 扩径水平香槟金环（r=0.40m > 花瓣外包络 0.306m + 0.08m 零切瓣！）
  const crownY = 0.98;
  const crownRig = new THREE.Group();
  crownRig.position.y = crownY;

  const gemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    emissive: new THREE.Color(0x4fc3f7),
    emissiveIntensity: 0.68,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }));
  const gem = new THREE.Mesh(createPropsGradientGemGeo(THREE, tracker, 0.108, 1.48, 0x3eb8f2, 0xeaf7ff), gemMat);

  const petalOuterEnvR = 0.15 + 0.34 * Math.sin(0.42) + 0.018; // ~0.306m
  const outerHaloRingR = 0.40; // >= petalOuterEnvR + 0.08m，绝不横切冰晶花瓣！
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(outerHaloRingR, 0.011, 8, 36)), mats.gold);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = -0.05;

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x7fe2ff,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.04, 1.04, 1);

  crownRig.add(gem, ring, halo);
  root.add(crownRig);
  root.userData.lotusLanternCheck = {
    petalOuterEnvR,
    ringRadius: outerHaloRingR,
    clearance: outerHaloRingR - petalOuterEnvR,
    maxEmissive: 0.78,
  };

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor) || 0.65;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.0 + idx * 1.4);
      crownRig.position.y = crownY + Math.sin(elapsed * 2.1 + idx * 1.3) * 0.032;
      gem.rotation.y = elapsed * 0.95 + idx;
      ring.rotation.x = Math.PI * 0.5 + Math.sin(elapsed * 1.1 + idx) * 0.08;
      ring.rotation.y = elapsed * 0.55;

      gemMat.emissiveIntensity = Math.min(
        0.78,
        0.54 + nightF * 0.12 + duskF * 0.06 + breath * 0.08 + flash * 0.16
      );
      haloMat.opacity = Math.min(0.32, 0.14 + nightF * 0.08 + breath * 0.06);
      const sc = 0.98 + nightF * 0.10 + breath * 0.08;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/* ============================================================================
 * 物品景与微交互层主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_palace_mind_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享雪瓷大理石 PBR + 皇家蓝 + 冰青极光 + 清透香槟金材质库
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null;

  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.018 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.28,
      metalness: 0.08,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.05,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.30,
      metalness: 0.22,
      emissive: new THREE.Color(0x1e40af),
      emissiveIntensity: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6df9b,
      metalness: 0.74,
      roughness: 0.22,
      emissive: new THREE.Color(0x6b501a),
      emissiveIntensity: 0.22,
      envMapIntensity: 0.96,
    })),
    clearIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.30,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    ringCyan: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // ==========================================================================
  // 1. R5 英雄级物品景 ①：四座封存记忆的冰晶礼器展台（均匀铺展于 z = -3.95，与北缘莲灯 z = -2.38 净距 >= 1.57m，彻底零穿模零拥挤！）
  // ==========================================================================
  const amberSpecs = [
    {
      kind: 'locust',
      x: -8.55,
      z: -3.95,
      auraColor: 0xd8b66e,
      ringColor: 0xd8b66e,
      phase: 0.0,
      lore: '冰晶钟罩Ⅰ里停驻着一枚微缩冰封怀表，表盖刻着旧日窗台的槐叶纹样。隔着万年不化的清霜再看，光阴早已温柔静止。',
    },
    {
      kind: 'cradle',
      x: -5.65,
      z: -3.95,
      auraColor: 0xdceeff,
      ringColor: 0x7fe2ff,
      phase: 1.55,
      lore: '冰晶钟罩Ⅱ中盛放着一朵双层冰晶雪莲，恰如公爵府初雪那夜窗台凝结的澄澈霜花——从那一刻起，她便决定要安稳自在地活下去。',
    },
    {
      kind: 'crest',
      x: 6.05,
      z: -3.95,
      auraColor: 0x4c75f5,
      ringColor: 0xd8b66e,
      phase: 3.10,
      lore: '冰晶钟罩Ⅲ的丝绒金座上陈列着微缩星辉皇冠。阿斯拉冰系静室的冬阳、水系课后的茶香与同窗笑声，皆凝于星钻冠峰之间。',
    },
    {
      kind: 'sword',
      x: 8.95,
      z: -3.95,
      auraColor: 0x7fe2ff,
      ringColor: 0x7fe2ff,
      phase: 4.65,
      lore: '冰晶钟罩Ⅳ凝着一柄斜倚香槟金剑座的霜原冰晶圣剑。并非为了争胜才磨锋，只是想在风雪来临之时，稳稳护住珍视的悠闲日常。',
    },
  ];

  const amberPedestals = amberSpecs.map((spec) => {
    const ped = buildMemoryAmberPedestal(THREE, tracker, H, worldTex, mats, spec);
    ped.group.position.set(spec.x, 0, spec.z);
    group.add(ped.group);
    return ped;
  });

  // ==========================================================================
  // 2. R5 英雄级物品景 ②：意识星象仪浑天仪（位于右翼开阔展位 x = 10.25, z = -1.95，南北极贯穿金轴+常平架铆钉）
  // ==========================================================================
  const astrolabe = buildMindAstrolabeOrrery(THREE, tracker, H, worldTex, mats);
  astrolabe.group.position.set(10.25, 0, -1.95);
  group.add(astrolabe.group);

  // ==========================================================================
  // 3. R5 英雄级物品景 ③：冰廊尽头记忆书卷展台 + 霜镜意识星图画框（间距拉开至 2.22m，清爽从容零拥挤！）
  // ==========================================================================
  const scrollLectern = buildGalleryScrollLectern(THREE, tracker, H, worldTex, mats);
  scrollLectern.group.position.set(-13.65, 0, -1.65);
  scrollLectern.group.rotation.y = 0.22;
  group.add(scrollLectern.group);

  const starChartEasel = buildStarChartEasel(THREE, tracker, H, mats);
  starChartEasel.group.position.set(-15.25, 0, -3.20);
  starChartEasel.group.rotation.y = 0.30;
  group.add(starChartEasel.group);

  // ==========================================================================
  // 4. R5 英雄级物品景 ④：4 盏低矮精雕雪瓷冰晶莲灯座（移至前景通道外侧南缘对称排布 z = 3.12，彻底腾空左右过道中轴！）
  // ==========================================================================
  const lotusLanternSpecs = [
    { x: -13.2, z: 3.12 },
    { x: -6.4,  z: 3.12 },
    { x: 6.8,   z: 3.12 },
    { x: 13.6,  z: 3.12 },
  ];
  const lotusLanterns = lotusLanternSpecs.map((spec, idx) => {
    const lp = buildPorcelainLotusLantern(THREE, tracker, H, worldTex, mats, { idx });
    lp.group.name = `ice_palace_south_lotus_${idx}`;
    lp.group.position.set(spec.x, 0, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 5. R7 展台与星象仪周边微颤冰尘（已彻底清理全部地面散落无阴影纯白菱形碎屑“白米粒”与碎瓣！）
  // ==========================================================================
  const galleryMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 40 : 84,
    width: 28,
    height: 4.8,
    depth: 5.5,
    colors: [0xdceeff, 0x7fe2ff, 0x93c5fd, 0xd8b66e],
    size: 15,
    opacity: 0.32,
    speed: 0.24,
    seed: 911,
  });
  galleryMotes.position.set(0, 2.5, -1.8);
  group.add(galleryMotes);

  // ==========================================================================
  // 6. R8 原著感 3 处 [E] 微交互（静谧澄澈的西幻轻小说意识独白，严格避让 >= 2.39m）
  // ==========================================================================
  const astrolabeLore = [
    '三层星环在无声的殿堂里彼此错开又重逢。现实里的四季走得很快，唯有意识深处这一方冰宫，肯把每一寸光阴都替她放慢些。',
    '指尖轻触淡金外环，微凉的星轨随即偏转半寸——十二岁赴阿斯拉，十四岁北行赫兰，原来每一步都在不知不觉间连成了线。',
    '中心那枚冰蓝星核安静地悬着，既不急于照亮远方，也不催促脚步；冷静下来细想，她真正想要的，从来不过是安稳自在地活着。',
  ];

  const scrollLore = [
    '雪瓷台上的铭卷并未写满宏大誓言，只以极细的银蓝墨迹记着琐碎日常：某年庭院初开的月季、图书室午后的一盏红茶，以及窗台落霜的日期。',
    '旁边霜镜画框里描着七座山峰与七枚记忆星点。抬头便是归返寝室、书库与学院教室的三面冰镜，只要推开，便能回到仍在继续的日子里。',
    '轻拂卷首淡金火漆，纸页泛起一层清冽微光。把珍视的人与事好好记在心里，走回现世时，步子也会更从容几分。',
  ];

  let amberCursor = 0;
  let astrolabeCursor = 0;
  let scrollCursor = 0;

  const interactables = [
    {
      id: 'memory_amber_gallery',
      label: '四段封存记忆的冰晶琥珀展台',
      prompt: '按 [E] 凝视四段封存记忆的冰晶琥珀（Ⅰ→Ⅳ）',
      x: -6.40,
      z: -1.35,
      radius: 2.05,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;

        const target = amberPedestals[amberCursor % amberPedestals.length];
        amberCursor += 1;

        for (let i = 0; i < amberPedestals.length; i++) {
          if (amberPedestals[i] === target) {
            amberPedestals[i].triggerFocus();
          }
        }
        sfx('crystal');
        pulse({
          color: target.spec.auraColor,
          intensity: 4.8,
          x: target.spec.x,
          y: 1.7,
          z: target.spec.z,
        });
        msg(target.spec.lore, 5200);
      },
    },
    {
      id: 'mind_astrolabe_orrery',
      label: '意识星象仪·时光光轨',
      prompt: '按 [E] 轻触意识星象仪 · 观察时光光轨',
      x: 10.25,
      z: -0.35,
      radius: 1.95,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;

        astrolabe.triggerResonance();
        sfx('chime');
        pulse({
          color: 0x93c5fd,
          intensity: 4.6,
          x: 10.25,
          y: 2.15,
          z: -1.95,
        });
        msg(astrolabeLore[astrolabeCursor % astrolabeLore.length], 5000);
        astrolabeCursor += 1;
      },
    },
    {
      id: 'ice_gallery_scrolls',
      label: '冰廊尽头的雪瓷铭卷',
      prompt: '按 [E] 翻阅冰廊尽头的雪瓷铭卷与星图',
      x: -13.35,
      z: -0.15,
      radius: 1.90,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;

        scrollLectern.triggerInspect();
        starChartEasel.triggerInspect();
        sfx('paper');
        pulse({
          color: 0x93c5fd,
          intensity: 4.2,
          x: -14.05,
          y: 1.45,
          z: -1.85,
        });
        msg(scrollLore[scrollCursor % scrollLore.length], 5000);
        scrollCursor += 1;
      },
    },
  ];

  // 为 3 处新增 [E] 微交互配置极近渐显地面标记（默认 100% 隐藏 visible=false, uOpacity=0，确保 visibleFloorMarkersAtSpawn === 0！）
  const markerColors = [0x7fe2ff, 0xd8b66e, 0x8a84e8];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.60,
      isPortal: false,
      opacity: 0.22,
    });
    let ringMat = null;
    mk.group.userData.isFloorMarker = true;
    mk.group.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry && obj.geometry.type === 'OctahedronGeometry') {
        obj.visible = false;
      } else if (obj.material && obj.material.uniforms && obj.material.uniforms.uOpacity) {
        ringMat = obj.material;
        ringMat.uniforms.uOpacity.value = 0;
        obj.visible = false;
      }
    });
    if (mk.ring) mk.ring.visible = false;
    if (mk.gem) mk.gem.visible = false;
    mk.group.position.set(item.x, 0, item.z);
    mk.group.visible = false;
    group.add(mk.group);
    return { mk, ringMat, x: item.x, z: item.z, baseOpacity: 0.22 };
  });

  // ==========================================================================
  // 7. 零 GC 每帧联动 update(dt, elapsed, env) 与完整回收 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const px = typeof env.playerX === 'number' ? env.playerX : 0.2;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 1.35;

    for (let i = 0; i < amberPedestals.length; i++) {
      amberPedestals[i].update(safeDt, safeElapsed, env);
    }
    astrolabe.update(safeDt, safeElapsed, env);
    scrollLectern.update(safeDt, safeElapsed, env);
    starChartEasel.update(safeDt, safeElapsed, env);

    for (let i = 0; i < lotusLanterns.length; i++) {
      lotusLanterns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const dist = Math.hypot(px - entry.x, pz - entry.z);
      if (dist < 1.25) {
        const prox = Math.max(0, Math.min(1, (1.25 - dist) / 0.80));
        const fade = prox * prox * (3 - 2 * prox);
        entry.mk.group.visible = true;
        if (entry.mk.ring) entry.mk.ring.visible = true;
        entry.mk.update(safeElapsed);
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = entry.baseOpacity * fade;
      } else {
        if (entry.mk.group.visible) entry.mk.group.visible = false;
        if (entry.mk.ring && entry.mk.ring.visible) entry.mk.ring.visible = false;
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = 0;
      }
    }

    galleryMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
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
