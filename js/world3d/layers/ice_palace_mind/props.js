/**
 * js/world3d/layers/ice_palace_mind/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 意识空间 · 冰晶宫殿 (ice_palace_mind) — 英雄级物品景与微交互层（Props Layer）
 *
 * 设计铁律：
 *   1. 严格零 import 语句，所有 Three.js / Helper / 贴图能力由 (THREE, ctx, built) 注入
 *   2. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青极光 (#93c5fd) · 淡金 (#e5c16b) 晶莹色域
 *      （仅四座封存记忆琥珀内部微缩意象含克制的暖琥珀/初樱记忆点色）
 *   3. 全器物必配 H.createContactShadowDecal（renderOrder = 3）彻底去悬浮
 *   4. 严禁新增任何 THREE.PointLight（所有 H.createCarvedLanternPost 设 withLight: false，
 *      所有 H.createOrnateFramePainting 设 withPointLight: false），零每帧 GC，Canvas 无 DOM 安全兜底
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
    w: 1.62,
    d: 1.62,
    opacity: 0.44,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 精雕 LatheGeometry 雪瓷冰座
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.54, 0.0),
    new THREE.Vector2(0.52, 0.10),
    new THREE.Vector2(0.42, 0.18),
    new THREE.Vector2(0.44, 0.24),
    new THREE.Vector2(0.28, 0.36),
    new THREE.Vector2(0.22, 0.62),
    new THREE.Vector2(0.26, 0.78),
    new THREE.Vector2(0.21, 0.86),
    new THREE.Vector2(0.38, 1.00),
    new THREE.Vector2(0.48, 1.06),
    new THREE.Vector2(0.46, 1.14),
    new THREE.Vector2(0.002, 1.14),
  ];
  const pedMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 16)), mats.porcelainMarble);
  root.add(pedMesh);

  // 皇家蓝镶嵌腰带 + 淡金双环饰线
  const royalBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.46, 0.075, 16)), mats.royalBlue);
  royalBand.position.y = 0.20;
  const goldRingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.43, 0.018, 8, 24)), mats.gold);
  goldRingBot.rotation.x = Math.PI * 0.5;
  goldRingBot.position.y = 0.25;
  const goldRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.47, 0.020, 8, 24)), mats.gold);
  goldRingTop.rotation.x = Math.PI * 0.5;
  goldRingTop.position.y = 1.14;
  root.add(royalBand, goldRingBot, goldRingTop);

  // 透明多棱冰晶琥珀罩（六棱冰晶玻璃壳 + 发光棱线 + 顶部星尖）
  const hoodGroup = new THREE.Group();
  hoodGroup.position.y = 1.14;

  const amberGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(spec.auraColor),
    emissiveIntensity: 0.24,
    roughness: 0.05,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.34,
    flatShading: true,
    depthWrite: false,
  }));

  const hoodBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.34, 0.40, 0.66, 6));
  const hoodBody = new THREE.Mesh(hoodBodyGeo, amberGlassMat);
  hoodBody.position.y = 0.33;

  const hoodCapGeo = tracker.geo(new THREE.ConeGeometry(0.34, 0.26, 6));
  const hoodCap = new THREE.Mesh(hoodCapGeo, amberGlassMat);
  hoodCap.position.y = 0.79;

  const edgeMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hoodBodyEdges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(hoodBodyGeo)), edgeMat);
  hoodBodyEdges.position.y = 0.33;
  const hoodCapEdges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(hoodCapGeo)), edgeMat);
  hoodCapEdges.position.y = 0.79;

  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.gold);
  finial.scale.set(0.8, 1.45, 0.8);
  finial.position.y = 0.96;

  hoodGroup.add(hoodBody, hoodCap, hoodBodyEdges, hoodCapEdges, finial);
  root.add(hoodGroup);

  // 外环绕微光光环 + 柔光 Halo
  const auraRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: spec.ringColor,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auraRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.52, 0.015, 8, 32)), auraRingMat);
  auraRing.position.y = 1.50;
  auraRing.rotation.set(0.38, 0, 0.16);
  root.add(auraRing);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: spec.auraColor,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 1.50;
  halo.scale.set(1.68, 1.68, 1);
  root.add(halo);

  // ========================================================================
  // 内部定制微缩封存意象（仅此琥珀内核含克制记忆点色，缓慢旋转呼吸）
  // ========================================================================
  const diorama = new THREE.Group();
  diorama.position.y = 1.46;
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
      roughness: 0.20,
      metalness: 0.72,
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
      diorama.position.y = 1.46 + Math.sin(elapsed * 1.7 + spec.phase) * 0.042 + focusBoost * 0.055;

      // 外光环与光晕呼应
      auraRing.rotation.z = elapsed * (0.65 + focusBoost * 1.8) + spec.phase;
      auraRing.rotation.y = elapsed * 0.42;
      auraRingMat.opacity = Math.min(0.96, 0.46 + nightF * 0.16 + focusBoost * 0.44 + Math.sin(elapsed * 2.1 + spec.phase) * 0.08);

      amberGlassMat.emissiveIntensity = 0.20 + nightF * 0.12 + focusBoost * 0.62 + flash * 0.45;
      edgeMat.opacity = Math.min(0.95, 0.52 + focusBoost * 0.38);

      if (coreEmissiveMat) {
        coreEmissiveMat.emissiveIntensity = 0.68 + nightF * 0.22 + focusBoost * 0.95 + Math.sin(elapsed * 2.4 + spec.phase) * 0.12;
      }

      haloMat.opacity = Math.min(0.92, 0.34 + nightF * 0.14 + focusBoost * 0.48);
      const sc = 1.62 + focusBoost * 0.68 + Math.sin(elapsed * 1.9 + spec.phase) * 0.08;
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

  // 精雕雪瓷黄铜多阶台座
  const baseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.74, 0.12),
    new THREE.Vector2(0.60, 0.22),
    new THREE.Vector2(0.62, 0.28),
    new THREE.Vector2(0.40, 0.44),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.38, 0.86),
    new THREE.Vector2(0.56, 1.02),
    new THREE.Vector2(0.60, 1.12),
    new THREE.Vector2(0.002, 1.12),
  ];
  const baseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 18)), mats.porcelainMarble);
  const royalCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.61, 0.63, 0.09, 18)), mats.royalBlue);
  royalCollar.position.y = 0.24;
  const brassPlinthRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.59, 0.026, 10, 32)), mats.gold);
  brassPlinthRing.rotation.x = Math.PI * 0.5;
  brassPlinthRing.position.y = 1.12;
  root.add(baseMesh, royalCollar, brassPlinthRing);

  // 4 道承托星象仪的弧形黄铜支架臂
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.46, 1.10, Math.sin(a) * 0.46),
      new THREE.Vector3(Math.cos(a) * 0.58, 1.38, Math.sin(a) * 0.58),
      new THREE.Vector3(Math.cos(a) * 0.42, 1.66, Math.sin(a) * 0.42),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.022, 6, false)), mats.gold);
    root.add(arm);
  }

  // 星象仪悬浮核心装配点（y = 2.15）
  const orreryCenter = new THREE.Group();
  orreryCenter.position.y = 2.15;
  root.add(orreryCenter);

  // 3 层嵌套刻纹星环（淡金外环 + 冰青中环 + 雪瓷淡金内环）
  const outerRingGroup = new THREE.Group();
  const outerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.032, 10, 48)), mats.gold);
  outerRingGroup.add(outerTorus);
  // 外环 8 枚刻纹方位星钉
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(studGeo, i % 2 === 0 ? mats.clearIce : mats.gold);
    st.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0);
    outerRingGroup.add(st);
  }

  const midRingGroup = new THREE.Group();
  const midRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.52,
    clearcoat: 1.0,
  }));
  const midTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.026, 10, 42)), midRingMat);
  midRingGroup.add(midTorus);
  // 中环 12 枚微小冰蓝星刻度珠
  const beadGeo = tracker.geo(new THREE.SphereGeometry(0.024, 6, 6));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bd = new THREE.Mesh(beadGeo, mats.gold);
    bd.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0);
    midRingGroup.add(bd);
  }

  const innerRingGroup = new THREE.Group();
  const innerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.020, 8, 36)), mats.gold);
  const pointerA = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.24, 4)), mats.clearIce);
  pointerA.position.y = 0.36;
  const pointerB = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.24, 4)), mats.clearIce);
  pointerB.rotation.x = Math.PI;
  pointerB.position.y = -0.36;
  innerRingGroup.add(innerTorus, pointerA, pointerB);

  orreryCenter.add(outerRingGroup, midRingGroup, innerRingGroup);

  // 中心浮空冰蓝星核 + 细光轨弧线 + 绕轨星珠
  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 1.15,
    roughness: 0.06,
    metalness: 0.16,
    clearcoat: 1.0,
  }));
  const starCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), coreMat);
  starCore.scale.set(0.86, 1.32, 0.86);
  orreryCenter.add(starCore);

  const trackMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const trackSpecs = [
    [1.14, 0.011, 0.52, 0.28, 0.0],
    [1.24, 0.009, -0.46, 0.62, 0.45],
    [0.86, 0.010, 0.95, -0.32, 0.18],
  ];
  const lightTracks = [];
  for (let i = 0; i < trackSpecs.length; i++) {
    const [rad, tube, rx, ry, rz] = trackSpecs[i];
    const tr = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad, tube, 6, 48, Math.PI * 1.45)), trackMat);
    tr.rotation.set(rx, ry, rz);
    orreryCenter.add(tr);
    lightTracks.push(tr);
  }

  // 4 枚沿光轨环绕的星尘微珠
  const orbiterMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xeef6ff }));
  const orbiterGeo = tracker.geo(new THREE.SphereGeometry(0.032, 6, 6));
  const orbiters = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(orbiterGeo, orbiterMat);
    orreryCenter.add(m);
    orbiters.push({ mesh: m, radius: 0.64 + i * 0.16, speed: 0.85 + i * 0.28, phase: i * 1.57, tilt: 0.35 + i * 0.22 });
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(2.25, 2.25, 1);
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
      starCore.position.y = Math.sin(elapsed * 2.1) * 0.045;

      for (let i = 0; i < lightTracks.length; i++) {
        lightTracks[i].rotation.z += dt * (0.28 + i * 0.12) * spinMul;
      }

      for (let i = 0; i < orbiters.length; i++) {
        const ob = orbiters[i];
        const a = elapsed * ob.speed + ob.phase + resonance * 1.6;
        ob.mesh.position.set(
          Math.cos(a) * ob.radius,
          Math.sin(a) * ob.radius * Math.sin(ob.tilt),
          Math.sin(a) * ob.radius * Math.cos(ob.tilt)
        );
      }

      coreMat.emissiveIntensity = 0.95 + nightF * 0.30 + resonance * 1.45 + flash * 0.7;
      midRingMat.emissiveIntensity = 0.38 + nightF * 0.18 + resonance * 0.78;
      trackMat.opacity = Math.min(0.95, 0.44 + nightF * 0.16 + resonance * 0.46);
      coreHaloMat.opacity = Math.min(0.94, 0.48 + nightF * 0.16 + resonance * 0.42);
      const hSc = 2.15 + resonance * 0.95 + Math.sin(elapsed * 2.0) * 0.12;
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
  const colMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(colProfile, 14)), mats.porcelainMarble);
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

  // 精雕雪瓷淡金三脚落地画架
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.046, 2.55, 8));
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
    frameColor: 0xe5c16b,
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
 * 构建英雄级物品景 ④：冰晶宫廷雕花灯柱（H.createCarvedLanternPost, withLight: false）
 */
function buildPalaceCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.45, idx = 0 } = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.56,
    opacity: 0.42,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 八角雪瓷石础 + 皇家蓝镶边 + 淡金圈线
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.44, 0.24, 8)), mats.porcelainMarble);
  plinth.position.y = 0.12;
  const blueRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.065, 8)), mats.royalBlue);
  blueRim.position.y = 0.16;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.020, 8, 8)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.rotation.z = Math.PI / 8;
  goldRim.position.y = 0.24;
  root.add(plinth, blueRim, goldRim);

  // 核心复用：H.createCarvedLanternPost（严禁新增 PointLight -> withLight: false）
  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x93c5fd,
    ironColor: 0x26467e,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  lantern.position.y = 0.24;
  root.add(lantern);

  // 顶部悬浮雪瓷冰晶冠饰与淡金细环 + Additive 柔光 Halo
  const crownY = 0.24 + height + 1.06;
  const crownRig = new THREE.Group();
  crownRig.position.y = crownY;

  const gemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.92,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.135, 0)), gemMat);
  gem.scale.set(0.84, 1.50, 0.84);
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.013, 8, 24)), mats.gold);
  ring.rotation.x = Math.PI * 0.36;

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.52, 1.52, 1);

  crownRig.add(gem, ring, halo);
  root.add(crownRig);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);
      const nightF = (env && env.nightFactor) || 0.65;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.0 + idx * 1.4);
      crownRig.position.y = crownY + Math.sin(elapsed * 2.1 + idx * 1.3) * 0.055;
      gem.rotation.y = elapsed * 0.95 + idx;
      ring.rotation.z = -elapsed * 0.78 + idx;
      ring.rotation.y = elapsed * 0.55;

      gemMat.emissiveIntensity = 0.72 + nightF * 0.42 + duskF * 0.22 + breath * 0.28 + flash * 1.1;
      haloMat.opacity = Math.min(0.88, 0.32 + nightF * 0.24 + breath * 0.14);
      const sc = 1.42 + nightF * 0.26 + breath * 0.16;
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

  // 共享雪瓷大理石 PBR + 皇家蓝 + 冰青极光 + 淡金材质库
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null;

  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.020 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.30,
      metalness: 0.08,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.06,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.30,
      metalness: 0.22,
      emissive: new THREE.Color(0x1e40af),
      emissiveIntensity: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.12,
    })),
    clearIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.38,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
    ringCyan: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.72,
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
  // 4. R5 英雄级物品景 ④：4 盏对称冰晶宫廷雕花灯柱（withLight: false，零新增点光源）
  // ==========================================================================
  const palaceLanternSpecs = [
    { x: -11.8, z: 2.68, height: 3.40 },
    { x: -5.8,  z: 2.68, height: 3.55 },
    { x: 6.2,   z: 2.68, height: 3.55 },
    { x: 12.2,  z: 2.68, height: 3.40 },
  ];
  const palaceLanterns = palaceLanternSpecs.map((spec, idx) => {
    const lp = buildPalaceCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: spec.height,
      idx,
    });
    lp.group.position.set(spec.x, 0, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 5. R6 次级微细节：晶化霜花丛（frostBloom）+ 地面散落霜瓣与微光冰晶碎片
  // ==========================================================================
  const frostBloomSpecs = [
    { x: -15.1, z: 2.58, w: 1.55, h: 0.92, d: 1.20, layers: 7, seed: 101 },
    { x: -8.4,  z: 2.66, w: 1.65, h: 0.96, d: 1.25, layers: 7, seed: 113 },
    { x: -2.9,  z: 2.68, w: 1.45, h: 0.84, d: 1.12, layers: 6, seed: 127 },
    { x: 3.3,   z: 2.68, w: 1.45, h: 0.84, d: 1.12, layers: 6, seed: 139 },
    { x: 8.8,   z: 2.66, w: 1.65, h: 0.96, d: 1.25, layers: 7, seed: 151 },
    { x: 14.1,  z: 2.64, w: 1.55, h: 0.90, d: 1.20, layers: 7, seed: 163 },
    { x: -11.6, z: -2.95, w: 1.60, h: 0.92, d: 1.22, layers: 6, seed: 179 },
    { x: 14.3,  z: -2.85, w: 1.55, h: 0.90, d: 1.18, layers: 6, seed: 191 },
  ];

  const frostBlooms = [];
  for (let i = 0; i < frostBloomSpecs.length; i++) {
    const fb = frostBloomSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: fb.w,
      height: fb.h,
      depth: fb.d,
      layers: fb.layers,
      seed: fb.seed,
      color: 0xeef6ff,
      swayAmp: 0.032,
      withShadow: false,
    });
    cluster.position.set(fb.x, 0, fb.z);
    group.add(cluster);
    frostBlooms.push(cluster);

    const sh = H.createContactShadowDecal(tracker, {
      w: fb.w * 1.05,
      d: fb.d * 1.05,
      opacity: 0.34,
      y: 0.011,
      color: 0x0a1a38,
      shape: 'oval',
    });
    sh.position.set(fb.x, 0.011, fb.z);
    sh.renderOrder = 3;
    group.add(sh);
  }

  // 地面散落晶莹霜瓣与浅雪堆（H.createGroundScatterCluster）
  const scatterSpecs = [
    { type: 'petals', x: -6.3,  z: -2.95, count: 16, radius: 2.2, scale: 0.92, color: 0xcbe9ff, seed: 301, y: 0.020 },
    { type: 'petals', x: 6.4,   z: -2.95, count: 16, radius: 2.2, scale: 0.92, color: 0xcbe9ff, seed: 317, y: 0.020 },
    { type: 'petals', x: 10.2,  z: -1.45, count: 14, radius: 1.8, scale: 0.88, color: 0xdbeafe, seed: 331, y: 0.020 },
    { type: 'petals', x: -13.9, z: -1.35, count: 14, radius: 1.8, scale: 0.88, color: 0xdbeafe, seed: 347, y: 0.020 },
    { type: 'snow',   x: -11.8, z: 2.55,  count: 10, radius: 1.4, scale: 0.62, color: 0xeef6ff, seed: 401, y: 0.004 },
    { type: 'snow',   x: 12.2,  z: 2.55,  count: 10, radius: 1.4, scale: 0.62, color: 0xeef6ff, seed: 419, y: 0.004 },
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

  // 单次 Draw Call 地面散落微光冰晶碎片（InstancedMesh · 48 枚沿步道外缘与展台周边闪烁）
  const SHARD_COUNT = isSoftware ? 28 : 48;
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const shardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  const shardDummy = new THREE.Object3D();
  const shardCol = new THREE.Color();
  const shardRng = makeRng(60491);
  const shardAnchors = [
    [-7.4, -3.4], [-5.2, -3.1], [5.3, -3.1], [7.5, -3.4],
    [10.25, -1.9], [-14.0, -1.7], [-5.8, 2.55], [6.2, 2.55],
  ];
  const shardPalette = [0xeef6ff, 0x93c5fd, 0xbae6fd, 0xe5c16b];
  for (let i = 0; i < SHARD_COUNT; i++) {
    const anc = shardAnchors[i % shardAnchors.length];
    const a = shardRng() * Math.PI * 2;
    const rad = 0.65 + shardRng() * 1.35;
    const sx = anc[0] + Math.cos(a) * rad;
    const sz = anc[1] + Math.sin(a) * rad * 0.72;
    const sc = 0.52 + shardRng() * 0.92;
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
    colors: [0xeef6ff, 0x93c5fd, 0x7dd3fc, 0xe5c16b],
    size: 18,
    opacity: 0.62,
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

    for (let i = 0; i < palaceLanterns.length; i++) {
      palaceLanterns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < frostBlooms.length; i++) {
      frostBlooms[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed);
    }

    shardMat.emissiveIntensity = 0.44 + nightF * 0.24 + Math.sin(safeElapsed * 2.2) * 0.12 + flash * 0.85;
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
