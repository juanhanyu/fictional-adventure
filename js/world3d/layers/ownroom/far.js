/**
 * js/world3d/layers/ownroom/far.js
 * 公爵府 · 希尔维亚的房间（ownroom）远景层精修
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心打磨：
 * - R1 实景透窗与远景深度：
 *   1. 无损探测 ownroom.js 左右观景窗后的旧遮光箱、纯色天空背板与低模圆锥松，记录 restorers 于 dispose() 100% 复原；
 *   2. 补建深石雕花窗洞内壁、外窗台与双层哥特窗肋，赋予多角度真立体窗洞纵深；
 *   3. 在 z < BACK_Z - 1.2 精准挂载微弧全景画幅 assets/world3d/backdrops/ownroom_far.webp，
 *      经投影校准使左花窗正对覆雪回廊与雪松玫瑰园、右飘窗正对白玫瑰花拱与雪峰公爵城堡，零穿墙零漏边；
 *   4. 窗外 z ∈ [-6.55, -8.95] 增建雪瓷小阳台栏杆、冰玫瑰藤蔓花艺、多层柔和雪松景深与冷雾大气薄层。
 * - R7 体积光尘与动态呼吸（零每帧 GC）：
 *   沿两扇观景窗斜洒室内的冰蓝/晨金体积光尘（H.createSunbeamDustMotes）、窗外轻雪与星芒微粒、
 *   窗框折射柔晕及穹顶散射天光，实时响应 dawn/dusk/night/wind/lightning 并与窗帘开合联动。
 */

const BACK_WALL_Z = -5.2;

// 与 ownroom.js 左右两扇实墙窗洞完全一致的精确几何规格
const SCENIC_WINDOWS = [
  { id: 'left_lancet', x: -3.8, width: 2.65, height: 4.35, baseY: 1.5, shaftAngleZ: -0.22 },
  { id: 'right_bay', x: 8.8, width: 3.25, height: 4.75, baseY: 1.2, shaftAngleZ: -0.26 },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -8.5, maxX: 8.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ownroom_layer_far';

  // dispose() 时 100% 恢复 ownroom.js 既有网格可见性与材质状态
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // ===========================================================================
  // 1. R1 无损探测 ownroom.js 后墙窗洞旧透视箱并实景开透窗（100% 可逆）
  // ===========================================================================
  const found = {
    oldSkyPlanes: [],
    oldDarkBoxes: [],
    oldBoxCones: [],
    windowPanes: [],
    curtainPanels: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 1a. 探测旧窗外透视箱内的天空 Shader 背板（z ≈ -8.6）
      if (
        gType === 'PlaneGeometry' &&
        tmpWorld.z < -7.4 &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uTop &&
        obj.material.uniforms.uHor
      ) {
        found.oldSkyPlanes.push(obj);
        return;
      }

      // 1b. 探测旧透视箱四面暗色遮光箱壁（color = 0x0f172a, z < -5.5）
      if (
        gType === 'BoxGeometry' &&
        tmpWorld.z < -5.5 &&
        obj.material &&
        obj.material.isMeshBasicMaterial &&
        obj.material.color &&
        obj.material.color.getHex() === 0x0f172a
      ) {
        found.oldDarkBoxes.push(obj);
        return;
      }

      // 1c. 探测旧透视箱内低模圆锥雪松（z < -6.8）
      if (gType === 'ConeGeometry' && tmpWorld.z < -6.8) {
        found.oldBoxCones.push(obj);
        return;
      }

      // 1d. 探测两扇窗内玻璃薄膜（微调通透度让 ownroom_far.webp 全景画幅清晰剔透，dispose 复原）
      if (
        gType === 'PlaneGeometry' &&
        Math.abs(tmpWorld.z - (BACK_WALL_Z - 0.22)) < 0.25 &&
        obj.material &&
        obj.material.isMeshPhysicalMaterial &&
        Math.abs((params.height || 0) - 4.35) < 0.55
      ) {
        found.windowPanes.push(obj);
        return;
      }

      // 1e. 轻采样右侧飘窗丝绒窗帘父节点，用于室内光尘随窗帘开合柔和响应
      if (
        obj.parent &&
        obj.parent.isGroup &&
        typeof obj.parent.name === 'string' &&
        obj.parent.name.indexOf('bay_curtain_panel_') === 0 &&
        found.curtainPanels.indexOf(obj.parent) === -1
      ) {
        found.curtainPanels.push(obj.parent);
      }
    });
  }

  for (let i = 0; i < found.oldSkyPlanes.length; i++) hideTemporarily(found.oldSkyPlanes[i]);
  for (let i = 0; i < found.oldDarkBoxes.length; i++) hideTemporarily(found.oldDarkBoxes[i]);
  for (let i = 0; i < found.oldBoxCones.length; i++) hideTemporarily(found.oldBoxCones[i]);

  for (let i = 0; i < found.windowPanes.length; i++) {
    const mat = found.windowPanes[i].material;
    const prevOpacity = mat.opacity;
    const prevDepthWrite = mat.depthWrite;
    mat.opacity = 0.06;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.opacity = prevOpacity;
      mat.depthWrite = prevDepthWrite;
      mat.needsUpdate = true;
    });
  }

  // ===========================================================================
  // 2. 深石窗框内壁、雕花外窗台与后景哥特细棂（赋予双层立体窗洞视差）
  // ===========================================================================
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6effb,
    bumpMap: cloneRepeatMap(ashlarBump, 2, 3),
    bumpScale: 0.024,
    roughnessMap: cloneRepeatMap(ashlarRough, 2, 3),
    roughness: 0.56,
    metalness: 0.06,
  }));
  const extPorcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f6fe,
    bumpMap: cloneRepeatMap(marbleBump, 4, 2),
    bumpScale: 0.018,
    roughnessMap: cloneRepeatMap(marbleRough, 4, 2),
    roughness: 0.34,
    metalness: 0.08,
  }));
  const goldBeadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.26,
    metalness: 0.88,
  }));
  const silverTraceryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe7f6,
    roughness: 0.22,
    metalness: 0.86,
  }));
  const snowDriftMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.12,
    roughness: 0.44,
    clearcoat: 0.45,
  }));

  for (let i = 0; i < SCENIC_WINDOWS.length; i++) {
    const win = SCENIC_WINDOWS[i];
    const midY = win.baseY + win.height * 0.5;
    const revDepth = 0.66;
    const revZ = BACK_WALL_Z - 0.36; // [-5.23 .. -5.89]

    // 深石砌窗洞左右内壁与顶底过梁
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.14, win.height + 0.16, revDepth));
    const leftRev = new THREE.Mesh(jambGeo, revealStoneMat);
    leftRev.position.set(win.x - win.width * 0.5 - 0.05, midY, revZ);
    const rightRev = new THREE.Mesh(jambGeo, revealStoneMat);
    rightRev.position.set(win.x + win.width * 0.5 + 0.05, midY, revZ);

    const headGeo = tracker.geo(new THREE.BoxGeometry(win.width + 0.26, 0.16, revDepth));
    const topRev = new THREE.Mesh(headGeo, revealStoneMat);
    topRev.position.set(win.x, win.baseY + win.height + 0.06, revZ);
    const botRev = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.width + 0.38, 0.18, revDepth + 0.18)),
      extPorcelainMat
    );
    botRev.position.set(win.x, win.baseY - 0.07, revZ - 0.06);

    // 窗台外沿积雪软垫条（呼应窗外冬日庄园雪景）
    const sillSnow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.width + 0.16, 0.07, 0.26)),
      snowDriftMat
    );
    sillSnow.position.set(win.x, win.baseY + 0.04, BACK_WALL_Z - 0.62);

    // 外层雪银哥特拱肩细格（置于 z = -5.66 形成清晰双层窗棂视差，绝不遮挡中心景致）
    const outerArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(win.width * 0.48, 0.055, 8, 24, Math.PI)),
      silverTraceryMat
    );
    outerArch.scale.set(1.0, 0.44, 0.7);
    outerArch.position.set(win.x, win.baseY + win.height - 0.36, BACK_WALL_Z - 0.64);

    const outerGoldLine = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.width - 0.08, 0.032, 0.045)),
      goldBeadMat
    );
    outerGoldLine.position.set(win.x, win.baseY + win.height * 0.78, BACK_WALL_Z - 0.64);

    group.add(leftRev, rightRev, topRev, botRev, sillSnow, outerArch, outerGoldLine);
  }

  // ===========================================================================
  // 3. 窗外微弧全景画幅 ownroom_far.webp（精准曲率与投影校准：零穿墙、零漏边）
  //    几何校核：width=46, curveRadius=82 => thetaMax=0.2805 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.2805)) * 82 = 3.21m；
  //    中心放置于 (9.48, 3.45, -12.8) =>
  //    弧端最前处 z = -9.59 < BACK_WALL_Z - 1.2 (-6.40)，留足 3.19m 立体阳台纵深。
  //    视角投影校核（hero camX=0）：
  //    - 左花窗（x=-3.8）投射至 u ∈ [0.14, 0.22], v ∈ [0.24, 0.74]（覆雪回廊、雪松与白玫瑰园）
  //    - 右飘窗（x=+8.8）投射至 u ∈ [0.51, 0.61], v ∈ [0.22, 0.74]（白玫瑰花拱、雪峰与公爵城堡尖顶）
  //    - 最极端机位（camX=±8.5）左右投影区间 [-10.32, +17.63] 完整落于弧幕 [-13.17, +32.13] 内
  // ===========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/ownroom_far.webp',
    fallbackType: 'alpine',
    width: 46,
    height: 12.4,
    curveRadius: 82,
    fog: false,
    opacity: 1.0,
    tint: 0xf8fbff,
    edgeFade: false,
    emissiveIntensity: 0.62,
    parallax: 0.075,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(9.48, 3.45, -12.8);
  group.add(backdrop.group);

  // ===========================================================================
  // 4. 窗外雪瓷私人小阳台栏杆、冰玫瑰藤蔓与中远景雪松景深层（z ∈ [-6.55, -8.9]）
  //    严格 z < BACK_WALL_Z - 1.2 (-6.40)，高度精心退让窗洞中心视线，只框边不挡城！
  // ===========================================================================
  const balconyGroup = new THREE.Group();
  balconyGroup.name = 'ownroom_exterior_balcony_far';
  group.add(balconyGroup);

  const balconyY = 1.02; // 略低于右飘窗底沿(1.20)与左窗底沿(1.50)，栏杆扶手露出优雅雪瓷线条
  const balconyRailZ = -6.78;

  // 4a. 贯通左右两窗的雪瓷石砌小阳台甲板与扶手栏杆
  const deckMesh = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.6, 0.22, 1.32)),
    extPorcelainMat
  );
  deckMesh.position.set(2.5, balconyY - 0.12, -6.48);

  const railBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.2, 0.14, 0.2)),
    extPorcelainMat
  );
  railBase.position.set(2.5, balconyY + 0.06, balconyRailZ);

  const railTop = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.4, 0.11, 0.22)),
    extPorcelainMat
  );
  railTop.position.set(2.5, balconyY + 0.78, balconyRailZ);

  const railSnowCap = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.2, 0.055, 0.18)),
    snowDriftMat
  );
  railSnowCap.position.set(2.5, balconyY + 0.855, balconyRailZ);

  const railGoldFillet = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.3, 0.028, 0.24)),
    goldBeadMat
  );
  railGoldFillet.position.set(2.5, balconyY + 0.71, balconyRailZ);

  balconyGroup.add(deckMesh, railBase, railTop, railSnowCap, railGoldFillet);

  // LatheGeometry 车削雪瓷花瓶式栏杆立柱（InstancedMesh 高效合批）
  const balusterProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.054, 0.0),
    new THREE.Vector2(0.048, 0.07),
    new THREE.Vector2(0.032, 0.14),
    new THREE.Vector2(0.058, 0.26),
    new THREE.Vector2(0.052, 0.36),
    new THREE.Vector2(0.028, 0.48),
    new THREE.Vector2(0.046, 0.58),
    new THREE.Vector2(0.052, 0.64),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterProfile, 10));
  const balusterXs = [];
  for (let bx = -7.2; bx <= 12.2; bx += 0.46) {
    balusterXs.push(bx);
  }
  const balusterInst = new THREE.InstancedMesh(balusterGeo, extPorcelainMat, balusterXs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < balusterXs.length; i++) {
    dummy.position.set(balusterXs[i], balconyY + 0.12, balconyRailZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balusterInst.setMatrixAt(i, dummy.matrix);
  }
  balusterInst.instanceMatrix.needsUpdate = true;
  balconyGroup.add(balusterInst);

  // 阳台主石柱、鎏金雪莲柱头与窗外暖微庭院琉璃灯球（零 PointLight，纯自发光+柔晕）
  const extLampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffecc2 }));
  const extLampHalos = [];
  const pierXs = [-5.45, -2.15, 6.85, 10.75];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.96, 0.32));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.4, 0.1, 0.4));
  const lampOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 1));
  const lampFinialGeo = tracker.geo(new THREE.ConeGeometry(0.12, 0.14, 6));

  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    const pier = new THREE.Mesh(pierGeo, extPorcelainMat);
    pier.position.set(px, balconyY + 0.46, balconyRailZ);
    const cap = new THREE.Mesh(pierCapGeo, extPorcelainMat);
    cap.position.set(px, balconyY + 0.96, balconyRailZ);
    const orb = new THREE.Mesh(lampOrbGeo, extLampCoreMat);
    orb.position.set(px, balconyY + 1.14, balconyRailZ);
    const roof = new THREE.Mesh(lampFinialGeo, goldBeadMat);
    roof.position.set(px, balconyY + 1.29, balconyRailZ);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe4a8,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(px, balconyY + 1.15, balconyRailZ + 0.05);
    halo.scale.set(1.35, 1.35, 1);
    extLampHalos.push(haloMat);
    balconyGroup.add(pier, cap, orb, roof, halo);
  }

  // 4b. 窗外冰玫瑰垂藤（退贴 z=-5.55 紧贴后墙外表面 -5.52 零悬空）与雪白冰莲石花箱阳台花簇（配雕石骑栏花箱托承零悬挑）
  const swayingFoliage = [];

  const vineSpecs = [
    { x: -5.22, y: 5.75, z: -5.55, w: 0.86, h: 2.25, style: 'wisteria', color: 0xe6f2ff, seed: 21 },
    { x: -2.38, y: 5.78, z: -5.55, w: 0.84, h: 2.05, style: 'ivy', color: 0xd9eef8, seed: 27 },
    { x: 7.04, y: 5.88, z: -5.55, w: 0.92, h: 2.35, style: 'wisteria', color: 0xe8f3ff, seed: 33 },
    { x: 10.56, y: 5.88, z: -5.55, w: 0.92, h: 2.25, style: 'ivy', color: 0xd9eef8, seed: 39 },
  ];
  for (let i = 0; i < vineSpecs.length; i++) {
    const vs = vineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vs.style,
      width: vs.w,
      height: vs.h,
      depth: 0.28,
      layers: 4,
      color: vs.color,
      swayAmp: 0.036,
      withShadow: false,
      seed: vs.seed,
    });
    vine.position.set(vs.x, vs.y, vs.z);
    balconyGroup.add(vine);
    swayingFoliage.push(vine);
  }

  // 阳台扶手侧翼雕石花箱与冰玫瑰花簇（缩深匹配栏杆并加石花箱托承，严格避让 pierXs 石柱！）
  const frostRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfcfdff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.14,
    roughness: 0.46,
    side: THREE.DoubleSide,
  }));
  const planterSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x352a24,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const frostBudPetalGeo = tracker.geo(new THREE.SphereGeometry(0.052, 10, 8, 0, Math.PI * 1.4, 0.25, Math.PI * 0.65));
  const stonePlanterBodyGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.24, 0.28));
  const stonePlanterRimGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.055, 0.32));
  const stonePlanterGoldGeo = tracker.geo(new THREE.BoxGeometry(0.71, 0.022, 0.33));
  const stonePlanterSoilGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.04, 0.22));
  const stonePlanterFootGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.12, 0.26));

  const planterXs = [-4.82, -2.78, 7.48, 10.12];
  for (let i = 0; i < planterXs.length; i++) {
    const px = planterXs[i];
    // 骑坐于阳台栏杆扶手顶面的雪瓷雕石花箱（底部双托座紧扣栏杆，零悬挑！）
    const pBody = new THREE.Mesh(stonePlanterBodyGeo, extPorcelainMat);
    pBody.position.set(px, balconyY + 0.90, balconyRailZ);
    const pRim = new THREE.Mesh(stonePlanterRimGeo, extPorcelainMat);
    pRim.position.set(px, balconyY + 1.03, balconyRailZ);
    const pGold = new THREE.Mesh(stonePlanterGoldGeo, goldBeadMat);
    pGold.position.set(px, balconyY + 0.99, balconyRailZ);
    const pSoil = new THREE.Mesh(stonePlanterSoilGeo, planterSoilMat);
    pSoil.position.set(px, balconyY + 1.01, balconyRailZ);
    balconyGroup.add(pBody, pRim, pGold, pSoil);
    for (const fx of [-0.22, 0.22]) {
      const pFoot = new THREE.Mesh(stonePlanterFootGeo, extPorcelainMat);
      pFoot.position.set(px + fx, balconyY + 0.74, balconyRailZ);
      balconyGroup.add(pFoot);
    }

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.62,
      height: 0.44,
      depth: 0.26,
      layers: 5,
      color: 0xeef7ff,
      swayAmp: 0.024,
      withShadow: false,
      seed: 61 + i * 13,
    });
    bloom.position.set(px, balconyY + 1.02, balconyRailZ);
    balconyGroup.add(bloom);
    swayingFoliage.push(bloom);

    for (let r = -1; r <= 1; r++) {
      const roseG = new THREE.Group();
      roseG.position.set(px + r * 0.16, balconyY + 1.18 + (r === 0 ? 0.06 : 0), balconyRailZ + 0.04);
      for (let p = 0; p < 5; p++) {
        const pt = new THREE.Mesh(frostBudPetalGeo, frostRoseMat);
        pt.rotation.set(0.32, (p / 5) * Math.PI * 2, 0.2);
        roseG.add(pt);
      }
      balconyGroup.add(roseG);
    }
  }

  // 4c. 阳台外侧中远景多层覆雪松冠（替换原粗糙圆锥树，放于窗洞外翼 z=-8.3~-8.9，创造左右移动视差）
  const snowPineCanopies = [
    { x: -6.35, y: 3.15, z: -8.35, w: 2.55, h: 4.1, seed: 81 },
    { x: -1.45, y: 2.95, z: -8.65, w: 2.35, h: 3.8, seed: 87 },
    { x: 5.95, y: 3.25, z: -8.55, w: 2.6, h: 4.2, seed: 93 },
    { x: 11.75, y: 3.35, z: -8.35, w: 2.75, h: 4.35, seed: 99 },
  ];
  for (let i = 0; i < snowPineCanopies.length; i++) {
    const sp = snowPineCanopies[i];
    const pine = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: sp.w,
      height: sp.h,
      depth: 1.8,
      layers: 6,
      color: 0xe8f3ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: sp.seed,
    });
    pine.position.set(sp.x, sp.y, sp.z);
    balconyGroup.add(pine);
    swayingFoliage.push(pine);
  }

  // ===========================================================================
  // 5. 窗外冷雾薄层 Shader（z = -6.58，严格 < BACK_WALL_Z - 1.2）
  //    衔接真实雪瓷阳台与远景雪峰画幅，随昼夜柔化为晨蓝 / 暮紫金 / 霜夜蓝
  // ===========================================================================
  const extMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xc2e2ff) },
      uMistOpacity: { value: 0.05 },
      uLightning: { value: 0.0 },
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
      uniform vec3 uMistColor;
      uniform float uMistOpacity;
      uniform float uLightning;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float drift = noise(vec2(vUv.x * 5.5 + uTime * 0.075, vUv.y * 3.0));
        float band = smoothstep(0.92, 0.14, vUv.y) * smoothstep(0.02, 0.24, vUv.y) * (0.62 + 0.38 * drift);
        vec3 col = uMistColor + vec3(0.84, 0.93, 1.0) * uLightning * 0.58;
        float alpha = clamp(band * uMistOpacity + uLightning * 0.18, 0.0, 0.82);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(34, 9.8)),
    extMistMat
  );
  extMistPlane.position.set(2.5, 4.1, -6.58);
  group.add(extMistPlane);

  // ===========================================================================
  // 6. R7 沿窗斜洒体积光尘（H.createSunbeamDustMotes）+ 窗外飘雪星芒 + 窗框折射柔晕
  // ===========================================================================
  const moteHandles = [];
  const densityScale = isSoftware ? 0.65 : 1.0;

  // 6a. 沿左右两扇观景窗斜射入室的细腻微尘光点（体量缩小 65%，轻柔微晕绝不喧宾夺主）
  for (let i = 0; i < SCENIC_WINDOWS.length; i++) {
    const win = SCENIC_WINDOWS[i];
    const midY = win.baseY + win.height * 0.5;
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 1 ? 40 : 32) * densityScale),
      width: win.width * 0.96,
      height: 4.4,
      depth: 2.4,
      colors: i === 0
        ? [0xbae6fd, 0xe0f2fe, 0xfff3cf, 0x7dd3fc]
        : [0xffe9b0, 0xfff8e6, 0xbae6fd, 0x93c5fd],
      size: i === 1 ? 8 : 7,
      opacity: 0.34,
      speed: 0.22,
      seed: 401 + i * 43,
    });
    beamMotes.group.position.set(
      win.x + Math.sin(win.shaftAngleZ) * 1.25,
      midY - 0.85,
      BACK_WALL_Z + 2.05
    );
    beamMotes.group.rotation.set(0.46, 0, win.shaftAngleZ);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.34, kind: 'interior' });
  }

  // 6b. 窗外远景柔和微星光尘层（z = -8.4，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(62 * densityScale),
    width: 24,
    height: 7.4,
    depth: 2.6,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff6d6, 0xc7d2fe],
    size: 10,
    opacity: 0.36,
    speed: 0.16,
    seed: 719,
  });
  extStarMotes.group.position.set(2.5, 4.15, -8.45);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.36, kind: 'exterior' });

  // 6c. 窗外柔和细雪微粒（z ∈ [-6.55, -9.2]，覆盖双窗外侧纵深）
  const snowCount = Math.round(115 * densityScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let rngState = 27491;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = -8.5 + nextRand() * 23.0;
    snowPos[i3 + 1] = 0.8 + nextRand() * 6.8;
    snowPos[i3 + 2] = -6.55 - nextRand() * 2.65;
    snowVel[i3] = -0.22 - nextRand() * 0.24;
    snowVel[i3 + 1] = -0.38 - nextRand() * 0.44;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xeaf5ff,
    size: 0.13,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const extSnowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(extSnowPoints);

  // 6d. 两扇观景窗洞克制柔光晕（严格低不透明度，绝不融化哥特四叶草窗肋！）
  const windowGlows = [];
  for (let i = 0; i < SCENIC_WINDOWS.length; i++) {
    const win = SCENIC_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i === 0 ? 0xbae6fd : 0xffe4b8,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(win.x, win.baseY + win.height * 0.52, BACK_WALL_Z - 0.14);
    sp.scale.set(win.width * 1.55, win.height * 1.15, 1);
    group.add(sp);
    windowGlows.push({ mat: spMat, phase: i * 1.9, isBay: i === 1 });
  }

  // ===========================================================================
  // 7. 零 GC 预分配色彩 scratch 与实时昼夜/天气/窗帘联动更新
  // ===========================================================================
  const colMistDawn = new THREE.Color(0xc4e2ff);
  const colMistDusk = new THREE.Color(0xc8a4d4);
  const colMistNight = new THREE.Color(0x3b65b2);

  const colSnowDawn = new THREE.Color(0xeef7ff);
  const colSnowDusk = new THREE.Color(0xffe6cc);
  const colSnowNight = new THREE.Color(0xc7e6ff);

  const colGlowDawn = new THREE.Color(0xe6f4ff);
  const colGlowDusk = new THREE.Color(0xffcfa0);
  const colGlowNight = new THREE.Color(0x7dd3fc);

  const tmpCol = new THREE.Color();

  function sampleCurtainOpenFraction() {
    if (found.curtainPanels.length > 0) {
      // ownroom.js 中 curtain.scale.x = 1.01 - openFrac * 0.72
      const sx = found.curtainPanels[0].scale.x;
      return THREE.MathUtils.clamp((1.01 - sx) / 0.72, 0.12, 1.0);
    }
    return 0.85;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.24;
    const lightning = e.lightningFlash || 0;
    const openFrac = sampleCurtainOpenFraction();

    // 7a. 微弧全景画幅视差与昼夜调光
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -8.5, camMeta.maxX ?? 8.5);
    backdrop.update(elapsed, e, camX);
    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.58 + sun * 0.22 + dusk * 0.20 + night * 0.14 + lightning * 0.45;
    }

    // 7b. 窗外清透冷雾薄层 Shader（保持低不透明度以清晰呈现 ownroom_far.webp 远景庭院）
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.55);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.78);
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uMistColor.value.copy(tmpCol);
    extMistMat.uniforms.uMistOpacity.value =
      0.04 + (e.fogDensity || 0) * 0.12 + dusk * 0.03 + night * 0.04;
    extMistMat.uniforms.uLightning.value = lightning;

    // 7c. 阳台外侧庭院小灯呼吸
    const lampLevel = 0.28 + dusk * 0.45 + night * 0.62;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.0 + i * 1.7);
      extLampHalos[i].opacity = Math.min(0.86, lampLevel * flk);
    }

    // 7d. 窗外冰玫瑰藤蔓与雪松微风摇曳
    for (let i = 0; i < swayingFoliage.length; i++) {
      swayingFoliage[i].update(elapsed + i * 0.45, e);
    }

    // 7e. 室内外柔和微光尘群（室内光尘随窗帘开合丝滑明暗）
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          uOp.value = Math.min(0.55, item.baseOpacity * (0.68 + night * 0.36 + dusk * 0.20 + sun * 0.14));
        } else {
          uOp.value = Math.min(0.45, item.baseOpacity * (0.28 + openFrac * 0.72));
        }
      }
    }

    // 7f. 窗外轻雪与星芒粒子飘落
    tmpCol.copy(colSnowDawn);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.46);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.55);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.62, 0.38 + night * 0.14 + dusk * 0.10 + lightning * 0.18);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.62 + wind * 1.3;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.26) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.65 + ph) * 0.06) * safeDt;

      if (y < 0.75) y = 7.6;
      if (x < -8.6) x = 14.5;
      else if (x > 14.6) x = -8.5;
      if (z < -9.25) z = -6.55;
      else if (z > -6.52) z = -9.2;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 7g. 窗框折射柔晕克制呼吸（不融化四叶草窗肋）
    tmpCol.copy(colGlowDawn);
    if (dusk > 0.01) tmpCol.lerp(colGlowDusk, dusk * 0.74);
    if (night > 0.01) tmpCol.lerp(colGlowNight, night * 0.78);
    const glowBase = (0.06 + sun * 0.04 + dusk * 0.04 + night * 0.03 + lightning * 0.12) * (0.3 + openFrac * 0.7);
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const pulse = 0.91 + 0.09 * Math.sin(elapsed * 2.0 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.12, glowBase * pulse);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
