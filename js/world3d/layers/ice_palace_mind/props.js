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
function createMindStarChartTexture(THREE, tracker) {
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

  // 底部古典铭文题签
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 16px "Microsoft YaHei", "PingFang SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('七峰极光星图 · 意识冰宫纪略', cx, 352);

  return registerCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建四座「封存记忆的冰晶琥珀展台」之一
 *   Ⅰ 槐花暖窗微缩（locust）
 *   Ⅱ 公爵府初雪银摇篮微缩（cradle）
 *   Ⅲ 圣阿斯拉蓝金星徽微缩（crest）
 *   Ⅳ 极北霜原冰剑微缩（sword）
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

  // 钟罩顶饰：精致香槟金环座与微缩冰晶水滴钮
  const finialCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.010, 8, 20)), mats.gold);
  finialCollar.rotation.x = Math.PI * 0.5;
  finialCollar.position.y = 0.905;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
  finial.scale.set(0.76, 1.48, 0.76);
  finial.position.y = 0.965;

  hoodGroup.add(clocheDome, finialCollar, finial);
  root.add(hoodGroup);

  // 纤细香槟金星轨细丝环 + 柔和通透 Halo（不遮挡内部记忆微缩）
  const auraRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf3dca0,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auraRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.007, 8, 40)), auraRingMat);
  auraRing.position.y = 1.48;
  auraRing.rotation.set(0.38, 0, 0.16);
  root.add(auraRing);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: spec.auraColor,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 1.48;
  halo.scale.set(1.26, 1.26, 1);
  root.add(halo);

  // ========================================================================
  // 内部定制微缩封存意象（清透放大 1.18x，于顺滑水晶钟罩内璀璨清晰）
  // ========================================================================
  const diorama = new THREE.Group();
  diorama.position.y = 1.45;
  diorama.scale.setScalar(1.18);
  root.add(diorama);

  let coreEmissiveMat = null;

  if (spec.kind === 'locust') {
    // Ⅰ 槐花暖窗微缩：夕阳暖窗框 + 弯曲槐枝 + 乳白槐花串
    const woodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.72 }));
    const sunPaneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }));
    coreEmissiveMat = sunPaneMat;
    const bloomMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: new THREE.Color(0xfde68a),
      emissiveIntensity: 0.35,
      roughness: 0.55,
    }));

    const pane = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.30, 0.025)), sunPaneMat);
    pane.position.set(0, 0.04, -0.05);
    const frameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.34, 0.04)), woodMat);
    frameL.position.set(-0.12, 0.04, -0.05);
    const frameR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.34, 0.04)), woodMat);
    frameR.position.set(0.12, 0.04, -0.05);
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.032, 0.09)), woodMat);
    sill.position.set(0, -0.13, -0.02);
    const mullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.015, 0.30, 0.035)), woodMat);
    mullionV.position.set(0, 0.04, -0.04);
    const mullionH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.015, 0.035)), woodMat);
    mullionH.position.set(0, 0.04, -0.04);
    diorama.add(pane, frameL, frameR, sill, mullionV, mullionH);

    // 探出窗前的曲槐枝与垂落乳白槐花串
    const boughCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, -0.06, 0.04),
      new THREE.Vector3(-0.04, 0.05, 0.08),
      new THREE.Vector3(0.08, 0.12, 0.06),
      new THREE.Vector3(0.16, 0.09, 0.03),
    ]);
    const bough = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(boughCurve, 12, 0.012, 6, false)), woodMat);
    diorama.add(bough);

    const budGeo = tracker.geo(new THREE.SphereGeometry(0.022, 6, 6));
    const budPos = [
      [-0.03, 0.02, 0.10], [-0.02, -0.02, 0.11], [0.07, 0.09, 0.08],
      [0.08, 0.04, 0.09], [0.14, 0.06, 0.05], [0.02, 0.10, 0.09],
    ];
    for (let i = 0; i < budPos.length; i++) {
      const b = new THREE.Mesh(budGeo, bloomMat);
      b.position.set(budPos[i][0], budPos[i][1], budPos[i][2]);
      diorama.add(b);
    }
  } else if (spec.kind === 'cradle') {
    // Ⅱ 公爵府初雪银摇篮微缩：银白摇篮弧架 + 轻纱华盖 + 淡樱象牙枕 + 飘浮初雪微晶
    const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x6488b4),
      emissiveIntensity: 0.18,
      roughness: 0.24,
      metalness: 0.45,
    }));
    const cushionMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      emissive: new THREE.Color(0xf9a8d4),
      emissiveIntensity: 0.55,
      roughness: 0.65,
    }));
    coreEmissiveMat = cushionMat;
    const veilMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff5f8,
      transparent: true,
      opacity: 0.58,
      roughness: 0.35,
      side: THREE.DoubleSide,
    }));

    // 摇篮船身与底弧摇杆
    const basket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.10, 0.15)), silverMat);
    basket.position.y = -0.04;
    const pillow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 10, 8)), cushionMat);
    pillow.scale.set(1.35, 0.45, 0.78);
    pillow.position.y = 0.01;

    const rockerGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.011, 6, 18, Math.PI * 0.75));
    for (const rz of [-0.075, 0.075]) {
      const rk = new THREE.Mesh(rockerGeo, silverMat);
      rk.rotation.z = Math.PI * 1.125;
      rk.position.set(0, -0.02, rz);
      diorama.add(rk);
    }
    const canopyArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.009, 6, 18, Math.PI)), mats.gold);
    canopyArch.position.set(-0.08, 0.04, 0);
    canopyArch.rotation.y = Math.PI * 0.5;
    const veil = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.22, 10, 1, true)), veilMat);
    veil.position.set(-0.08, 0.08, 0);

    // 环绕初雪微晶
    const flakeGeo = tracker.geo(new THREE.OctahedronGeometry(0.018, 0));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fl = new THREE.Mesh(flakeGeo, mats.clearIce);
      fl.position.set(Math.cos(a) * 0.19, 0.05 + (i % 3) * 0.06, Math.sin(a) * 0.19);
      diorama.add(fl);
    }
    diorama.add(basket, pillow, canopyArch, veil);
  } else if (spec.kind === 'crest') {
    // Ⅲ 圣阿斯拉蓝金星徽微缩：皇家蓝双交八芒星 + 淡金天球环 + 冰蓝魔导晶核
    const crestCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.92,
      roughness: 0.08,
      metalness: 0.22,
      clearcoat: 1.0,
    }));
    coreEmissiveMat = crestCoreMat;

    const starA = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), crestCoreMat);
    starA.scale.set(0.88, 1.38, 0.42);
    const starB = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), mats.gold);
    starB.scale.set(1.32, 0.84, 0.36);
    starB.rotation.z = Math.PI * 0.25;

    const outerHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.015, 8, 28)), mats.gold);
    const tiltHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.17, 0.010, 8, 24)), mats.ringCyan);
    tiltHalo.rotation.set(0.7, 0.5, 0);

    const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.026, 0));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const gm = new THREE.Mesh(gemGeo, mats.clearIce);
      gm.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0);
      diorama.add(gm);
    }
    diorama.add(starA, starB, outerHalo, tiltHalo);
  } else {
    // Ⅳ 极北霜原冰剑微缩：微缩雪丘底座 + 竖插晶透冰晶长剑 + 护手金饰
    const bladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.85,
      roughness: 0.05,
      metalness: 0.24,
      clearcoat: 1.0,
    }));
    coreEmissiveMat = bladeMat;

    const mound = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.21, 0.12, 7)), mats.porcelainMarble);
    mound.position.y = -0.18;
    const blade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.34, 4)), bladeMat);
    blade.rotation.x = Math.PI;
    blade.position.y = -0.02;
    const guard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.024, 0.034)), mats.gold);
    guard.position.y = 0.14;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 0.10, 8)), mats.royalBlue);
    grip.position.y = 0.20;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), bladeMat);
    pommel.position.y = 0.265;
    diorama.add(mound, blade, guard, grip, pommel);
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

      // 内部封存意象缓缓旋转与上下微浮
      diorama.rotation.y = elapsed * (0.58 + focusBoost * 1.45) + spec.phase;
      diorama.position.y = 1.45 + Math.sin(elapsed * 1.7 + spec.phase) * 0.036 + focusBoost * 0.05;

      // 外光环与光晕呼应
      auraRing.rotation.z = elapsed * (0.65 + focusBoost * 1.8) + spec.phase;
      auraRing.rotation.y = elapsed * 0.42;
      auraRingMat.opacity = Math.min(0.72, 0.28 + nightF * 0.10 + focusBoost * 0.30 + Math.sin(elapsed * 2.1 + spec.phase) * 0.05);

      amberGlassMat.emissiveIntensity = 0.12 + nightF * 0.08 + focusBoost * 0.38 + flash * 0.22;

      if (coreEmissiveMat) {
        coreEmissiveMat.emissiveIntensity = 0.72 + nightF * 0.22 + focusBoost * 0.85 + Math.sin(elapsed * 2.4 + spec.phase) * 0.10;
      }

      haloMat.opacity = Math.min(0.56, 0.18 + nightF * 0.08 + focusBoost * 0.28);
      const sc = 1.24 + focusBoost * 0.48 + Math.sin(elapsed * 1.9 + spec.phase) * 0.06;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建英雄级物品景 ②：意识星象仪光轨台
 * 精雕雪瓷黄铜台座 + 3 层嵌套 TorusGeometry 刻纹星环缓慢进动 + 中心浮空冰蓝星核 + 细光轨弧线
 */
function buildMindAstrolabeOrrery(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.20,
    d: 2.20,
    opacity: 0.46,
    y: 0.014,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 顺滑 32 段车削雪瓷香槟金多阶台座
  const baseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.74, 0.0),
    new THREE.Vector2(0.72, 0.11),
    new THREE.Vector2(0.58, 0.20),
    new THREE.Vector2(0.60, 0.26),
    new THREE.Vector2(0.38, 0.42),
    new THREE.Vector2(0.28, 0.72),
    new THREE.Vector2(0.34, 0.86),
    new THREE.Vector2(0.52, 1.02),
    new THREE.Vector2(0.56, 1.12),
    new THREE.Vector2(0.002, 1.12),
  ];
  const baseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 32)), mats.porcelainMarble);
  const royalCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.59, 0.61, 0.085, 32)), mats.royalBlue);
  royalCollar.position.y = 0.23;
  const brassPlinthRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.555, 0.024, 12, 36)), mats.gold);
  brassPlinthRing.rotation.x = Math.PI * 0.5;
  brassPlinthRing.position.y = 1.12;
  const centerSocket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.16, 0.12, 20)), mats.gold);
  centerSocket.position.y = 1.14;
  root.add(baseMesh, royalCollar, brassPlinthRing, centerSocket);

  // 固定外层子午线与地平承托双环（r = 1.08，四道弧形支臂全部实心铆接于此，彻底消除悬空断臂！）
  const cradleRadius = 1.08;
  const orreryY = 2.15;
  const cradleHorizonRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(cradleRadius, 0.034, 12, 56)),
    mats.gold
  );
  cradleHorizonRing.rotation.x = Math.PI * 0.5;
  cradleHorizonRing.position.y = orreryY;

  const cradleHorizonInlay = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(cradleRadius - 0.036, 0.014, 8, 56)),
    mats.royalBlue
  );
  cradleHorizonInlay.rotation.x = Math.PI * 0.5;
  cradleHorizonInlay.position.y = orreryY;

  const cradleMeridianRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(cradleRadius, 0.028, 12, 56)),
    mats.gold
  );
  cradleMeridianRing.position.y = orreryY;
  root.add(cradleHorizonRing, cradleHorizonInlay, cradleMeridianRing);

  // 4 道弧形香槟金支架臂：下端锚入雪瓷台座顶缘，上端严丝合缝铆入固定地平承托环 + 鎏金节点球饰
  const jointBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 12, 10));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.48, 1.11, sa * 0.48),
      new THREE.Vector3(ca * 0.84, 1.38, sa * 0.84),
      new THREE.Vector3(ca * 1.06, 1.76, sa * 1.06),
      new THREE.Vector3(ca * cradleRadius, orreryY, sa * cradleRadius),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.024, 10, false)), mats.gold);
    const topJoint = new THREE.Mesh(jointBossGeo, mats.gold);
    topJoint.position.set(ca * cradleRadius, orreryY, sa * cradleRadius);
    const botJoint = new THREE.Mesh(jointBossGeo, mats.gold);
    botJoint.scale.setScalar(0.85);
    botJoint.position.set(ca * 0.48, 1.12, sa * 0.48);
    root.add(arm, topJoint, botJoint);
  }

  // 星象仪悬浮核心装配点（y = 2.15，三层旋转星环严密内嵌于 r = 1.08 外承托摇篮内）
  const orreryCenter = new THREE.Group();
  orreryCenter.position.y = orreryY;
  root.add(orreryCenter);

  // 3 层嵌套刻纹星环（香槟金外环 0.92 + 冰青蓝宝石中环 0.68 + 香槟金内环 0.45）
  const outerRingGroup = new THREE.Group();
  const outerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.028, 10, 48)), mats.gold);
  outerRingGroup.add(outerTorus);
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(studGeo, i % 2 === 0 ? mats.clearIce : mats.gold);
    st.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0);
    outerRingGroup.add(st);
  }

  const midRingGroup = new THREE.Group();
  const midRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.36,
    roughness: 0.14,
    metalness: 0.42,
    clearcoat: 1.0,
  }));
  const midTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.024, 10, 42)), midRingMat);
  midRingGroup.add(midTorus);
  const beadGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 8));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bd = new THREE.Mesh(beadGeo, mats.gold);
    bd.position.set(Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0);
    midRingGroup.add(bd);
  }

  const innerRingGroup = new THREE.Group();
  const innerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.018, 8, 36)), mats.gold);
  const pointerA = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.22, 6)), mats.clearIce);
  pointerA.position.y = 0.34;
  const pointerB = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.22, 6)), mats.clearIce);
  pointerB.rotation.x = Math.PI;
  pointerB.position.y = -0.34;
  innerRingGroup.add(innerTorus, pointerA, pointerB);

  orreryCenter.add(outerRingGroup, midRingGroup, innerRingGroup);

  // 中心浮空冰蓝星核 + 4 枚洁净环绕星尘微珠（彻底移除缠绕乱线 lightTracks！）
  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.85,
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1.0,
  }));
  const starCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), coreMat);
  starCore.scale.set(0.84, 1.32, 0.84);
  orreryCenter.add(starCore);

  const orbiterMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf3dca0 }));
  const orbiterGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));
  const orbiters = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(orbiterGeo, orbiterMat);
    orreryCenter.add(m);
    orbiters.push({ mesh: m, radius: 0.54 + i * 0.11, speed: 0.85 + i * 0.26, phase: i * 1.57, tilt: 0.35 + i * 0.20 });
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(1.48, 1.48, 1);
  orreryCenter.add(coreHalo);

  let resonance = 0;

  return {
    group: root,
    triggerResonance() {
      resonance = 1.0;
    },
    update(dt, elapsed, env) {
      resonance = Math.max(0, resonance - dt * 0.46);
      const nightF = (env && env.nightFactor) || 0.65;
      const flash = (env && env.lightningFlash) || 0;
      const spinMul = 1.0 + resonance * 3.4;

      // 三层星环精密差速进动
      outerRingGroup.rotation.y = elapsed * 0.26 * spinMul;
      outerRingGroup.rotation.x = 0.28 + Math.sin(elapsed * 0.35) * 0.12;

      midRingGroup.rotation.x = 0.62 + elapsed * 0.42 * spinMul;
      midRingGroup.rotation.z = -elapsed * 0.34 * spinMul;

      innerRingGroup.rotation.y = -elapsed * 0.68 * spinMul;
      innerRingGroup.rotation.z = 0.45 + Math.cos(elapsed * 0.55) * 0.24;

      starCore.rotation.y = elapsed * 1.15 * spinMul;
      starCore.position.y = Math.sin(elapsed * 2.1) * 0.042;

      for (let i = 0; i < orbiters.length; i++) {
        const ob = orbiters[i];
        const a = elapsed * ob.speed + ob.phase + resonance * 1.6;
        ob.mesh.position.set(
          Math.cos(a) * ob.radius,
          Math.sin(a) * ob.radius * Math.sin(ob.tilt),
          Math.sin(a) * ob.radius * Math.cos(ob.tilt)
        );
      }

      coreMat.emissiveIntensity = 0.72 + nightF * 0.22 + resonance * 1.15 + flash * 0.45;
      midRingMat.emissiveIntensity = 0.32 + nightF * 0.14 + resonance * 0.65;
      coreHaloMat.opacity = Math.min(0.64, 0.26 + nightF * 0.10 + resonance * 0.28);
      const hSc = 1.44 + resonance * 0.62 + Math.sin(elapsed * 2.0) * 0.08;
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

  // 精雕雪瓷香槟金三脚落地画架
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.046, 2.55, 16));
  const leftLeg = new THREE.Mesh(legGeo, mats.porcelainMarble);
  leftLeg.position.set(-0.56, 1.24, 0.08);
  leftLeg.rotation.set(-0.08, 0, -0.09);

  const rightLeg = new THREE.Mesh(legGeo, mats.porcelainMarble);
  rightLeg.position.set(0.56, 1.24, 0.08);
  rightLeg.rotation.set(-0.08, 0, 0.09);

  const backLeg = new THREE.Mesh(legGeo, mats.porcelainMarble);
  backLeg.position.set(0, 1.20, -0.44);
  backLeg.rotation.x = 0.32;

  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.08, 0.20)), mats.porcelainMarble);
  ledge.position.set(0, 1.05, 0.14);
  const ledgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 0.025, 0.22)), mats.gold);
  ledgeGold.position.set(0, 1.09, 0.14);
  const topCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), mats.gold);
  topCrown.scale.set(0.85, 1.55, 0.85);
  topCrown.position.set(0, 2.62, -0.02);

  root.add(leftLeg, rightLeg, backLeg, ledge, ledgeGold, topCrown);

  // 核心复用：H.createOrnateFramePainting（严设 withPointLight: false）
  const ornateFrame = H.createOrnateFramePainting(tracker, {
    width: 1.56,
    height: 1.24,
    frameWidth: 0.10,
    subject: 'starry',
    seed: 77,
    frameColor: 0xf3dca0,
    withLightBar: true,
    withPointLight: false,
  });
  ornateFrame.position.set(0, 1.72, 0.08);
  ornateFrame.rotation.x = -0.08;

  // 嵌入定制意识星图 CanvasTexture（无 DOM 环境时优雅保留画框基底星空画）
  const chartTex = createMindStarChartTexture(THREE, tracker);
  let chartFaceMat = null;
  if (chartTex) {
    chartFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chartTex,
      emissiveMap: chartTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.24,
      roughness: 0.36,
      metalness: 0.08,
    }));
    const chartPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.26, 0.94)), chartFaceMat);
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

  // 莲座中央悬浮冰晶灯芯 + 纤细香槟金光环 + 柔和克制微光 Halo（峰顶约 1.24m <= 1.35m）
  const crownY = 1.00;
  const crownRig = new THREE.Group();
  crownRig.position.y = crownY;

  const gemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0f9ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.72,
    roughness: 0.06,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));
  const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.115, 0)), gemMat);
  gem.scale.set(0.82, 1.52, 0.82);

  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.009, 8, 28)), mats.gold);
  ring.rotation.x = Math.PI * 0.38;

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.12, 1.12, 1);

  crownRig.add(gem, ring, halo);
  root.add(crownRig);

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor) || 0.65;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.0 + idx * 1.4);
      crownRig.position.y = crownY + Math.sin(elapsed * 2.1 + idx * 1.3) * 0.04;
      gem.rotation.y = elapsed * 0.95 + idx;
      ring.rotation.z = -elapsed * 0.78 + idx;
      ring.rotation.y = elapsed * 0.55;

      gemMat.emissiveIntensity = 0.58 + nightF * 0.24 + duskF * 0.14 + breath * 0.18 + flash * 0.55;
      haloMat.opacity = Math.min(0.46, 0.18 + nightF * 0.12 + breath * 0.08);
      const sc = 1.06 + nightF * 0.14 + breath * 0.10;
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
      color: 0xf3dca0,
      metalness: 0.50,
      roughness: 0.28,
      emissive: new THREE.Color(0x6b5320),
      emissiveIntensity: 0.28,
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
  // 1. R5 英雄级物品景 ①：四段封存记忆的冰晶琥珀展台（错位对称展位，零遮挡 7 枚高悬晶棱）
  // ==========================================================================
  const amberSpecs = [
    {
      kind: 'locust',
      x: -7.4,
      z: -3.55,
      auraColor: 0xfbbf24,
      ringColor: 0xe5c16b,
      phase: 0.0,
      lore: '冰晶琥珀Ⅰ里封着一格旧日窗台：晚风把槐花吹落桌角，阳光温热得像尚未散尽的午后。隔着万年不化的清霜再看，早已不必难过。',
    },
    {
      kind: 'cradle',
      x: -5.2,
      z: -3.25,
      auraColor: 0xf9a8d4,
      ringColor: 0x93c5fd,
      phase: 1.55,
      lore: '冰晶琥珀Ⅱ中停着公爵府初雪那夜的银摇篮。轻纱外落着细雪，屋里却燃着松木炉火——从那一刻起，她便暗暗决定要过得足够安稳。',
    },
    {
      kind: 'crest',
      x: 5.3,
      z: -3.25,
      auraColor: 0x38bdf8,
      ringColor: 0xe5c16b,
      phase: 3.10,
      lore: '冰晶琥珀Ⅲ悬浮着圣阿斯拉的蓝金八芒星徽。冰系静室的冬阳、水系课后的茶香与同窗的笑声，都被规整地收进了澄澈棱面之中。',
    },
    {
      kind: 'sword',
      x: 7.5,
      z: -3.55,
      auraColor: 0x93c5fd,
      ringColor: 0x7dd3fc,
      phase: 4.65,
      lore: '冰晶琥珀Ⅳ凝着一柄斜插在霜雪里的冰晶细剑。并非为了争胜才磨锋，只是想在风雪来临之时，稳稳护住身后想守住的悠闲日常。',
    },
  ];

  const amberPedestals = amberSpecs.map((spec) => {
    const ped = buildMemoryAmberPedestal(THREE, tracker, H, worldTex, mats, spec);
    ped.group.position.set(spec.x, 0, spec.z);
    group.add(ped.group);
    return ped;
  });

  // ==========================================================================
  // 2. R5 英雄级物品景 ②：意识星象仪光轨台（位于右翼开阔展位 x = 10.25, z = -1.95）
  // ==========================================================================
  const astrolabe = buildMindAstrolabeOrrery(THREE, tracker, H, worldTex, mats);
  astrolabe.group.position.set(10.25, 0, -1.95);
  group.add(astrolabe.group);

  // ==========================================================================
  // 3. R5 英雄级物品景 ③：冰廊尽头记忆书卷展台 + 霜镜意识星图画框
  // ==========================================================================
  const scrollLectern = buildGalleryScrollLectern(THREE, tracker, H, worldTex, mats);
  scrollLectern.group.position.set(-14.05, 0, -1.75);
  scrollLectern.group.rotation.y = 0.22;
  group.add(scrollLectern.group);

  const starChartEasel = buildStarChartEasel(THREE, tracker, H, mats);
  starChartEasel.group.position.set(-14.85, 0, -2.60);
  starChartEasel.group.rotation.y = 0.30;
  group.add(starChartEasel.group);

  // ==========================================================================
  // 4. R5 英雄级物品景 ④：4 盏低矮精雕雪瓷冰晶莲灯座（总高 <= 1.24m，彻底清除户外黑铁街灯与视线遮挡）
  // ==========================================================================
  const lotusLanternSpecs = [
    { x: -12.6, z: 2.52 },
    { x: -4.8,  z: 2.58 },
    { x: 4.8,   z: 2.58 },
    { x: 12.6,  z: 2.52 },
  ];
  const lotusLanterns = lotusLanternSpecs.map((spec, idx) => {
    const lp = buildPorcelainLotusLantern(THREE, tracker, H, worldTex, mats, { idx });
    lp.group.position.set(spec.x, 0, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 5. R6 次级微细节：展台周边散落霜瓣 + 微光冰晶碎片（彻底清除全部室内暗紫灌木丛）
  // ==========================================================================
  const scatterSpecs = [
    { type: 'petals', x: -6.3,  z: -2.95, count: 14, radius: 2.0, scale: 0.86, color: 0xcbe9ff, seed: 301, y: 0.020 },
    { type: 'petals', x: 6.4,   z: -2.95, count: 14, radius: 2.0, scale: 0.86, color: 0xcbe9ff, seed: 317, y: 0.020 },
    { type: 'petals', x: 10.2,  z: -1.45, count: 12, radius: 1.7, scale: 0.82, color: 0xdbeafe, seed: 331, y: 0.020 },
    { type: 'petals', x: -13.9, z: -1.35, count: 12, radius: 1.7, scale: 0.82, color: 0xdbeafe, seed: 347, y: 0.020 },
  ];
  const scatters = [];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sp = scatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: sp.type,
      count: sp.count,
      radius: sp.radius,
      scale: sp.scale,
      color: sp.color,
      seed: sp.seed,
      y: sp.y,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 单次 Draw Call 地面散落微光冰晶碎片（InstancedMesh · 48 枚沿展台与莲灯周边闪烁）
  const SHARD_COUNT = isSoftware ? 28 : 48;
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.078, 0));
  const shardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  const shardDummy = new THREE.Object3D();
  const shardCol = new THREE.Color();
  const shardRng = makeRng(60491);
  const shardAnchors = [
    [-7.4, -3.4], [-5.2, -3.1], [5.3, -3.1], [7.5, -3.4],
    [10.25, -1.9], [-14.0, -1.7], [-4.8, 2.50], [4.8, 2.50],
  ];
  const shardPalette = [0xeef6ff, 0x93c5fd, 0xbae6fd, 0xf3dca0];
  for (let i = 0; i < SHARD_COUNT; i++) {
    const anc = shardAnchors[i % shardAnchors.length];
    const a = shardRng() * Math.PI * 2;
    const rad = 0.65 + shardRng() * 1.35;
    const sx = anc[0] + Math.cos(a) * rad;
    const sz = anc[1] + Math.sin(a) * rad * 0.72;
    const sc = 0.50 + shardRng() * 0.88;
    shardDummy.position.set(sx, 0.04 * sc, sz);
    shardDummy.rotation.set(shardRng() * 0.6, shardRng() * Math.PI * 2, (shardRng() - 0.5) * 0.8);
    shardDummy.scale.set(sc * 0.75, sc * 1.45, sc * 0.75);
    shardDummy.updateMatrix();
    shardInst.setMatrixAt(i, shardDummy.matrix);
    shardCol.setHex(shardPalette[i % shardPalette.length]);
    shardInst.setColorAt(i, shardCol);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
  group.add(shardInst);

  // R7 展台与星象仪周边微颤冰尘（H.createSunbeamDustMotes）
  const galleryMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 40 : 84,
    width: 28,
    height: 4.8,
    depth: 5.5,
    colors: [0xeef6ff, 0x93c5fd, 0x7dd3fc, 0xf3dca0],
    size: 15,
    opacity: 0.36,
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
    '指尖轻触淡金外环，微凉的星轨随即偏转半寸——十二岁赴圣阿斯拉，十四岁北行赫兰，原来每一步都在不知不觉间连成了线。',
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

  // 为 3 处新增 [E] 微交互配置统一风格地面光阵（H.createFloorMarker）
  const markerColors = [0x7dd3fc, 0xe5c16b, 0x93c5fd];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.62,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 7. 零 GC 每帧联动 update(dt, elapsed, env) 与完整回收 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const nightF = (env && env.nightFactor) || 0.65;
    const flash = (env && env.lightningFlash) || 0;

    for (let i = 0; i < amberPedestals.length; i++) {
      amberPedestals[i].update(safeDt, safeElapsed, env);
    }
    astrolabe.update(safeDt, safeElapsed, env);
    scrollLectern.update(safeDt, safeElapsed, env);
    starChartEasel.update(safeDt, safeElapsed, env);

    for (let i = 0; i < lotusLanterns.length; i++) {
      lotusLanterns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed);
    }

    shardMat.emissiveIntensity = 0.34 + nightF * 0.16 + Math.sin(safeElapsed * 2.2) * 0.08 + flash * 0.45;
    galleryMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
