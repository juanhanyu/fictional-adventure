/**
 * js/world3d/layers/nursery/far.js
 * Step B 远景层专精增强 — 公爵府 · 育婴室（nursery）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 无损探测 nursery.js 窗外旧天幕平面与素盒栏杆（dispose() 100% 复原），保留两扇真实拱窗洞与 3D 雪松庭院
 * 2. 后墙外侧（全弧严格 z < backWallZ - 1.2）挂载微弧全景画幅 nursery_far.webp，精准校核垂直/水平窗洞取景黄金露头
 * 3. 补建两扇大拱窗厚壁雪瓷深石内衬、拱券筒壁、窗外雕花雪瓷花箱（白玫瑰与霜蓝花簇）与中远景雪瓷宝瓶花园露台栏杆
 * 4. 沿双拱窗斜射室内的暖金/淡粉/冰蓝体积光尘（H.createSunbeamDustMotes）+ 窗外漂雪星尘 + 昼夜雾带星辉与窗洞柔晕
 */

const BACK_WALL_Z = -5.2;

// 与 nursery.js 两扇大拱窗（x = ±5.4, 窗台 y = 1.56, 拱心 y = 4.62, 半径 r = 1.80）严格对齐
const ARCHED_WINDOWS = [
  { x: -5.4, sillY: 1.56, springY: 4.62, radius: 1.8, beamAz: -0.16, offsetX: 0.72 },
  { x: 5.4, sillY: 1.56, springY: 4.62, radius: 1.8, beamAz: 0.14, offsetX: -0.64 },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -8.5, maxX: 8.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'nursery_layer_far';

  // dispose() 时 100% 复原对 nursery.js 原网格的任何可见性/材质微调
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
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

  // ---------------------------------------------------------------------------
  // 1. 无损探测 nursery.js 窗外旧天幕平面、素盒矮栏与窗玻片
  // ---------------------------------------------------------------------------
  const found = {
    extBack: null,
    extFence: null,
    windowGlassPanes: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 窗外旧天幕平面：PlaneGeometry(36, 12) 位于 z = -11.4
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 36) < 0.5 &&
        Math.abs((params.height || 0) - 12) < 0.5 &&
        Math.abs(tmpWorld.z - (-11.4)) < 0.6
      ) {
        found.extBack = obj;
        return;
      }

      // 窗外旧素盒低栏：BoxGeometry(32, 0.65, 0.22) 位于 z = -7.2
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 32) < 0.5 &&
        Math.abs((params.height || 0) - 0.65) < 0.08 &&
        Math.abs(tmpWorld.z - (-7.2)) < 0.4
      ) {
        found.extFence = obj;
        return;
      }

      // 两扇大拱窗半透玻璃：ShapeGeometry 位于 z ≈ -5.16, x ≈ ±5.4
      if (
        gType === 'ShapeGeometry' &&
        obj.material &&
        obj.material.transparent &&
        Math.abs(tmpWorld.z - (-5.16)) < 0.25 &&
        Math.abs(Math.abs(tmpWorld.x) - 5.4) < 0.4
      ) {
        found.windowGlassPanes.push(obj);
      }
    });
  }

  // 暂时隐藏旧素色天幕与素盒低栏，使微弧全景油画与精雕宝瓶栏杆完全显露
  hideTemporarily(found.extBack);
  hideTemporarily(found.extFence);

  // 让原窗玻略微更清透，透出窗外雪峰、雪松与暖阳层次
  for (let i = 0; i < found.windowGlassPanes.length; i++) {
    const mat = found.windowGlassPanes[i].material;
    if (!mat) continue;
    const prevOpacity = mat.opacity;
    const prevDepthWrite = mat.depthWrite;
    mat.opacity = Math.min(prevOpacity, 0.17);
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.opacity = prevOpacity;
      mat.depthWrite = prevDepthWrite;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 共享材质（雪瓷石材 PBR 微浮雕 + 香槟鎏金 + 霜白花艺）
  // ---------------------------------------------------------------------------
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  const mats = {
    revealStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f5fc,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 3),
      bumpScale: 0.022,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 3),
      roughness: 0.56,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    revealTrimGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.28,
      metalness: 0.84,
    })),
    extPorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef4fc,
      bumpMap: cloneRepeatMap(marbleBump, 4, 1),
      bumpScale: 0.018,
      roughnessMap: cloneRepeatMap(marbleRough, 4, 1),
      roughness: 0.42,
      metalness: 0.05,
    })),
    extCremeStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5efe6,
      bumpMap: ashlarBump,
      bumpScale: 0.024,
      roughness: 0.62,
      metalness: 0.04,
    })),
    extHedge: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c8478,
      emissive: new THREE.Color(0x28434a),
      emissiveIntensity: 0.14,
      roughness: 0.86,
      flatShading: true,
    })),
    snowRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdfeff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.16,
      roughness: 0.58,
      flatShading: true,
    })),
    paleBlueBloom: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.14,
      roughness: 0.55,
      flatShading: true,
    })),
    lanternOrb: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfff0c2,
    })),
  };

  // ---------------------------------------------------------------------------
  // 2. 双扇大拱窗深石内壁、外沿细棂与窗外雪瓷玫瑰花箱（z = -5.12 .. -5.95）
  // ---------------------------------------------------------------------------
  const flowerBoxClusters = [];
  const roseBudGeo = tracker.geo(new THREE.DodecahedronGeometry(0.085, 0));
  const roseLeafGeo = tracker.geo(new THREE.ConeGeometry(0.05, 0.2, 5));
  const leafSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x89ab9a,
    roughness: 0.72,
    side: THREE.DoubleSide,
  }));

  for (let wi = 0; wi < ARCHED_WINDOWS.length; wi++) {
    const win = ARCHED_WINDOWS[wi];
    const wg = new THREE.Group();
    wg.name = `nursery_far_window_reveal_${wi}`;
    wg.position.set(win.x, 0, 0);

    const openH = win.springY - win.sillY; // 3.06m
    const revealDepth = 0.56;
    const revealZ = BACK_WALL_Z - 0.16; // -5.36，精准承接后墙前/后沿

    // 2a. 左右深窗洞石壁内衬 + 外伸厚石窗台 + 半圆拱券深石筒壁
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.14, openH + 0.08, revealDepth));
    const jL = new THREE.Mesh(jambGeo, mats.revealStone);
    jL.position.set(-win.radius - 0.02, win.sillY + openH * 0.5, revealZ);
    const jR = new THREE.Mesh(jambGeo, mats.revealStone);
    jR.position.set(win.radius + 0.02, win.sillY + openH * 0.5, revealZ);

    const outerSill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.radius * 2 + 0.56, 0.2, revealDepth + 0.2)),
      mats.extCremeStone
    );
    outerSill.position.set(0, win.sillY - 0.04, revealZ - 0.12);

    // 上半圆拱券深石筒壁（rotateX(-PI/2) 使半圆弧顶严格朝向 +Y）
    const soffitGeo = tracker.geo(
      new THREE.CylinderGeometry(win.radius, win.radius, revealDepth, 26, 1, true, -Math.PI * 0.5, Math.PI)
    );
    soffitGeo.rotateX(-Math.PI * 0.5);
    const soffit = new THREE.Mesh(soffitGeo, mats.revealStone);
    soffit.position.set(0, win.springY, revealZ);

    // 外层拱券鎏金细边与外侧花饰细棂（增加窗洞内外双层视差立体感）
    const outerArchRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(win.radius - 0.03, 0.048, 8, 28, Math.PI)),
      mats.revealStone
    );
    outerArchRing.position.set(0, win.springY, BACK_WALL_Z - 0.42);
    const outerGoldTrim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(win.radius - 0.12, 0.02, 8, 28, Math.PI)),
      mats.revealTrimGold
    );
    outerGoldTrim.position.set(0, win.springY, BACK_WALL_Z - 0.40);
    const outerTransom = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.radius * 2 - 0.08, 0.052, 0.07)),
      mats.revealTrimGold
    );
    outerTransom.position.set(0, win.springY, BACK_WALL_Z - 0.40);

    wg.add(jL, jR, outerSill, soffit, outerArchRing, outerGoldTrim, outerTransom);

    // 2b. 窗外雕花雪瓷花箱（位于 z = -5.74，低于窗台面 y = 1.56，花丛恰从窗台外优雅探头）
    const boxGroup = new THREE.Group();
    boxGroup.position.set(0, win.sillY - 0.22, BACK_WALL_Z - 0.54);

    const trough = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.36, 0.34, 0.42)),
      mats.extPorcelain
    );
    const troughRim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.52, 0.065, 0.5)),
      mats.extCremeStone
    );
    troughRim.position.y = 0.18;
    const troughGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.42, 0.03, 0.45)),
      mats.revealTrimGold
    );
    troughGold.position.y = 0.02;
    boxGroup.add(trough, troughRim, troughGold);

    // 两侧窗箱托架
    for (const bx of [-1.18, 0, 1.18]) {
      const corbel = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.14, 0.28, 0.36)),
        mats.extCremeStone
      );
      corbel.position.set(bx, -0.26, 0.06);
      boxGroup.add(corbel);
    }

    // 霜白/淡蓝雅致花簇（严格避开突兀亮玫红，沿窗台外优雅探出头）
    const bloomCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 3.15,
      height: 0.72,
      depth: 0.48,
      layers: 8,
      color: 0xf4f9ff,
      swayAmp: 0.024,
      withShadow: false,
      seed: 131 + wi * 47,
    });
    bloomCluster.position.set(0, 0.18, 0);
    boxGroup.add(bloomCluster);
    flowerBoxClusters.push(bloomCluster);

    // 窗箱两端轻垂的常春藤绿叶簇
    for (const side of [-1, 1]) {
      const ivyCluster = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.65,
        height: 0.85,
        depth: 0.24,
        layers: 4,
        color: 0xdff2e8,
        swayAmp: 0.032,
        withShadow: false,
        seed: 211 + wi * 31 + (side > 0 ? 7 : 0),
      });
      ivyCluster.position.set(side * 1.46, 0.14, -0.14);
      boxGroup.add(ivyCluster);
      flowerBoxClusters.push(ivyCluster);
    }

    // 窗箱表层精雕雪白玫瑰与淡蓝绣球花球点缀
    for (let k = 0; k < 11; k++) {
      const rx = -1.35 + k * 0.27;
      const ry = 0.28 + (k % 3) * 0.065;
      const rz = (k % 2 === 0 ? 0.08 : -0.07);
      const bud = new THREE.Mesh(roseBudGeo, k % 3 === 1 ? mats.paleBlueBloom : mats.snowRose);
      bud.position.set(rx, ry, rz);
      bud.scale.setScalar(0.88 + (k % 3) * 0.14);
      bud.rotation.set(k * 0.4, k * 0.9, k * 0.2);
      boxGroup.add(bud);

      if (k % 2 === 0) {
        const lf = new THREE.Mesh(roseLeafGeo, leafSilverMat);
        lf.position.set(rx + 0.08, ry - 0.06, rz + 0.06);
        lf.rotation.set(0.55, k * 0.7, -0.45);
        lf.scale.set(1.0, 1.0, 0.35);
        boxGroup.add(lf);
      }
    }

    wg.add(boxGroup);
    group.add(wg);
  }

  // ---------------------------------------------------------------------------
  // 3. 窗外微弧全景油画幕布（assets/world3d/backdrops/nursery_far.webp）
  //    几何与构图双重校核：
  //    - width = 56, curveRadius = 78 => thetaMax = 0.359 rad =>
  //      弧端前凸 deltaZ = (1 - cos(0.359)) * 78 = 4.97m；中心放 z = -12.8 =>
  //      弧端最前 z = -7.83 < BACK_WALL_Z - 1.2 (-6.40)，零穿墙零漏边，
  //      且在 x = ±10.8 处 z = -12.05，完整退让 nursery.js 的 8 棵 3D 雪松与樱树（z = -8.4..-9.6）！
  //    - 垂直构图：y = 4.15, height = 15.2（y ∈ [-3.45, +11.75]），
  //      确保在 hero/near/far 机位透过窗台(y=1.56)至拱顶(y=6.44)的视野落在
  //      v ∈ [0.25, 0.81]：完整呈现雪松林海、金色晨曦、雪山峰脊与澄蓝冬空，绝不露底边且黄金露头！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/nursery_far.webp',
    fallbackType: 'manor',
    width: 56,
    height: 15.2,
    curveRadius: 78,
    fog: true,
    opacity: 1.0,
    tint: 0xf8fbff,
    edgeFade: false,
    emissiveIntensity: 0.50,
    parallax: 0.10,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 4.15, -12.8);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 4. 窗外中景：维斯特利亚花园雪瓷宝瓶露台栏杆 + 霜白玫瑰矮篱 + 庭院暖金小灯球（z = -6.9 .. -8.2）
  //    全部构件 y <= 2.35，为漫游提供丰富立体视差的同时，绝不遮挡远景雪峰与树冠！
  // ---------------------------------------------------------------------------
  const extGardenGroup = new THREE.Group();
  extGardenGroup.name = 'nursery_far_exterior_terrace';

  const balZ = -7.18;
  const railPlinth = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(30.4, 0.24, 0.34)),
    mats.extCremeStone
  );
  railPlinth.position.set(0, 0.72, balZ);
  const railHand = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(30.4, 0.13, 0.30)),
    mats.extPorcelain
  );
  railHand.position.set(0, 1.56, balZ);
  const railGold = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(30.2, 0.032, 0.32)),
    mats.revealTrimGold
  );
  railGold.position.set(0, 1.48, balZ);
  extGardenGroup.add(railPlinth, railHand, railGold);

  // 车削雪瓷宝瓶栏柱（InstancedMesh 单批次高效渲染）
  const balProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.056, 0.07),
    new THREE.Vector2(0.040, 0.14),
    new THREE.Vector2(0.082, 0.28),
    new THREE.Vector2(0.076, 0.38),
    new THREE.Vector2(0.042, 0.54),
    new THREE.Vector2(0.058, 0.64),
    new THREE.Vector2(0.066, 0.70),
    new THREE.Vector2(0.002, 0.72),
  ];
  const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 10));
  const balXs = [];
  for (let bx = -13.6; bx <= 13.61; bx += 0.68) {
    if (Math.abs((bx + 10.8) % 3.6) < 0.22) continue;
    balXs.push(bx);
  }
  const balInst = new THREE.InstancedMesh(balGeo, mats.extPorcelain, balXs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < balXs.length; i++) {
    dummy.position.set(balXs[i], 0.82, balZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balInst.setMatrixAt(i, dummy.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  extGardenGroup.add(balInst);

  // 7 座露台雕花石墩：交替置雪瓷花钵与柔暖庭院灯球（零额外 PointLight）
  const extLampHalos = [];
  const pierXs = [-10.8, -7.2, -3.6, 0.0, 3.6, 7.2, 10.8];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.42, 1.12, 0.42));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.10, 0.50));
  const urnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.11, 0.07),
    new THREE.Vector2(0.08, 0.14),
    new THREE.Vector2(0.19, 0.28),
    new THREE.Vector2(0.21, 0.36),
    new THREE.Vector2(0.17, 0.40),
  ], 14));
  const orbGeo = tracker.geo(new THREE.SphereGeometry(0.14, 12, 12));

  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    const pier = new THREE.Mesh(pierGeo, mats.extCremeStone);
    pier.position.set(px, 1.14, balZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.extPorcelain);
    cap.position.set(px, 1.72, balZ);
    extGardenGroup.add(pier, cap);

    if (i % 2 === 1) {
      // 柔和庭院灯球（黄昏/夜晚亮起暖金微光）
      const collar = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.09, 0.12, 0.12, 10)),
        mats.revealTrimGold
      );
      collar.position.set(px, 1.82, balZ);
      const orb = new THREE.Mesh(orbGeo, mats.lanternOrb);
      orb.position.set(px, 2.0, balZ);
      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffe5a3,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(px, 2.0, balZ + 0.05);
      halo.scale.set(1.65, 1.65, 1);
      extLampHalos.push(haloMat);
      extGardenGroup.add(collar, orb, halo);
    } else {
      // 雪瓷雕花庭院花钵 + 白玫瑰花团
      const urn = new THREE.Mesh(urnGeo, mats.extPorcelain);
      urn.position.set(px, 1.77, balZ);
      const topBloom = new THREE.Mesh(
        tracker.geo(new THREE.DodecahedronGeometry(0.19, 1)),
        mats.snowRose
      );
      topBloom.position.set(px, 2.24, balZ);
      topBloom.scale.set(1.15, 0.82, 1.15);
      extGardenGroup.add(urn, topBloom);
    }
  }

  // 露台外缘修剪低矮冬青灌木与雪白冬玫瑰丛（低矮贴地，不遮挡树冠与山峰）
  const hedgeGeo = tracker.geo(new THREE.DodecahedronGeometry(0.62, 1));
  const hedgeSpots = [
    { x: -8.9, z: -7.9, s: 0.92 },
    { x: -5.4, z: -7.85, s: 0.88 },
    { x: -2.1, z: -8.0, s: 0.86 },
    { x: 2.2, z: -8.0, s: 0.88 },
    { x: 5.4, z: -7.85, s: 0.90 },
    { x: 8.8, z: -7.95, s: 0.92 },
  ];
  for (let i = 0; i < hedgeSpots.length; i++) {
    const hs = hedgeSpots[i];
    const hMesh = new THREE.Mesh(hedgeGeo, mats.extHedge);
    hMesh.position.set(hs.x, 0.82, hs.z);
    hMesh.scale.set(1.55 * hs.s, 0.72 * hs.s, 0.85 * hs.s);
    extGardenGroup.add(hMesh);
    for (let r = -1; r <= 1; r++) {
      const fl = new THREE.Mesh(roseBudGeo, r === 0 ? mats.paleBlueBloom : mats.snowRose);
      fl.position.set(hs.x + r * 0.42 * hs.s, 1.24 + (r === 0 ? 0.08 : 0), hs.z + 0.16);
      fl.scale.setScalar(1.35);
      extGardenGroup.add(fl);
    }
  }
  group.add(extGardenGroup);

  // ---------------------------------------------------------------------------
  // 5. 窗外淡雾景深与星夜穹顶叠层（位于 z = -10.45，严格 < BACK_WALL_Z - 1.2）
  //    晨间呈现柔暖蜜金林雾、黄昏染淡桃琥珀、夜晚浮现星点与月晕，闪电实时响应
  // ---------------------------------------------------------------------------
  const extAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xfff1dc) },
      uMistOpacity: { value: 0.18 },
      uNight: { value: 0.0 },
      uFlash: { value: 0.0 },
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
      uniform float uNight;
      uniform float uFlash;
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
        float drift = noise(vec2(vUv.x * 6.0 + uTime * 0.07, vUv.y * 3.2));
        // 底部林间轻雾丝带，中上部清透不遮山峰与晴空
        float lowMist = smoothstep(0.68, 0.08, vUv.y) * (0.62 + 0.38 * drift);
        vec3 col = uMistColor;
        float alpha = lowMist * uMistOpacity;

        // 夜晚于高空叠加细腻星辉与淡月晕
        if (uNight > 0.06) {
          vec2 cell = floor(vUv * vec2(46.0, 24.0));
          float h = hash(cell);
          if (h > 0.955 && vUv.y > 0.42) {
            vec2 f = fract(vUv * vec2(46.0, 24.0)) - 0.5;
            float d = length(f);
            float tw = 0.6 + 0.4 * sin(uTime * 2.8 + h * 75.0);
            float star = smoothstep(0.18, 0.02, d) * tw * uNight;
            col = mix(col, vec3(0.92, 0.96, 1.0), clamp(star * 1.4, 0.0, 1.0));
            alpha = max(alpha, star * 0.85);
          }
          float moonD = length((vUv - vec2(0.66, 0.74)) * vec2(1.75, 1.0));
          float moonGlow = exp(-moonD * moonD * 26.0) * uNight * 0.42;
          col += vec3(0.84, 0.92, 1.0) * moonGlow;
          alpha = max(alpha, moonGlow);
        }

        if (uFlash > 0.01) {
          col += vec3(0.86, 0.94, 1.0) * uFlash * 0.72;
          alpha = min(0.9, alpha + uFlash * 0.24);
        }

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.86));
      }
    `,
  }));
  const extAtmospherePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(40, 12.2)),
    extAtmosphereMat
  );
  extAtmospherePlane.position.set(0, 4.6, -10.45);
  group.add(extAtmospherePlane);

  // ---------------------------------------------------------------------------
  // 6. R7 体积窗光尘（H.createSunbeamDustMotes）+ 窗外漂雪/浮花星尘 + 窗洞柔光晕
  // ---------------------------------------------------------------------------
  const moteHandles = [];
  const densityScale = isSoftware ? 0.68 : 1.0;

  // 6a. 沿左右两扇大拱窗斜射室内的暖金/柔粉/冰蓝体积光尘束
  for (let i = 0; i < ARCHED_WINDOWS.length; i++) {
    const win = ARCHED_WINDOWS[i];
    const colors = i === 0
      ? [0xfff2cc, 0xffe4b8, 0xfce7f3, 0xbae6fd]
      : [0xfff4d4, 0xbae6fd, 0xe0f2fe, 0xfde68a];

    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(58 * densityScale),
      width: 3.85,
      height: 5.2,
      depth: 3.4,
      colors,
      size: 22,
      opacity: 0.68,
      speed: 0.25,
      seed: 419 + i * 53,
    });
    beamMotes.group.position.set(win.x + win.offsetX, 3.15, -2.05);
    beamMotes.group.rotation.set(0.52, 0, win.beamAz);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.68, kind: 'interior' });
  }

  // 6b. 室内中央摇篮与圆毯上空的温柔晨光微尘桥接层
  const centerMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(40 * densityScale),
    width: 6.4,
    height: 3.6,
    depth: 3.6,
    colors: [0xfff5d6, 0xffe8ba, 0xdbeafe, 0xfdf2f8],
    size: 18,
    opacity: 0.48,
    speed: 0.18,
    seed: 613,
  });
  centerMotes.group.position.set(0.2, 2.45, -1.25);
  group.add(centerMotes.group);
  moteHandles.push({ handle: centerMotes, baseOpacity: 0.48, kind: 'interior' });

  // 6c. 窗外远景柔和浮花星尘层（z = -8.15，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(88 * densityScale),
    width: 28,
    height: 8.6,
    depth: 3.2,
    colors: [0xffffff, 0xfff5db, 0xdbeafe, 0xfce7f3],
    size: 24,
    opacity: 0.62,
    speed: 0.19,
    seed: 787,
  });
  extStarMotes.group.position.set(0, 4.7, -8.15);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.62, kind: 'exterior' });

  // 6d. 窗外慢飘轻雪与白花碎尘（Points，z ∈ [-6.55, -10.15]，零每帧 GC）
  const snowCount = Math.round(136 * densityScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let rngState = 27451;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 28.0;
    snowPos[i3 + 1] = 0.8 + nextRand() * 8.8;
    snowPos[i3 + 2] = -6.55 - nextRand() * 3.6;
    snowVel[i3] = -0.18 - nextRand() * 0.24;
    snowVel[i3 + 1] = -0.34 - nextRand() * 0.42;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.06;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfafcff,
    size: 0.30,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // 6e. 双拱窗洞内沿柔光晕精灵（烘托暖阳透入感，零额外 PointLight）
  const windowHalos = [];
  for (let i = 0; i < ARCHED_WINDOWS.length; i++) {
    const win = ARCHED_WINDOWS[i];
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xfff0cc,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(hMat);
    sp.position.set(win.x, 3.85, BACK_WALL_Z + 0.08);
    sp.scale.set(5.4, 5.8, 1);
    group.add(sp);
    windowHalos.push({ mat: hMat, phase: i * 1.9 });
  }

  // ---------------------------------------------------------------------------
  // 7. 零 GC 颜色预分配与实时帧更新 update(dt, elapsed, env)
  // ---------------------------------------------------------------------------
  const colMistDawn = new THREE.Color(0xfff1dc);
  const colMistDusk = new THREE.Color(0xf6b99c);
  const colMistNight = new THREE.Color(0x2d4b86);

  const colSnowDawn = new THREE.Color(0xfffaf2);
  const colSnowDusk = new THREE.Color(0xffdec2);
  const colSnowNight = new THREE.Color(0xcce8ff);

  const colHaloDawn = new THREE.Color(0xfff0cc);
  const colHaloDusk = new THREE.Color(0xffc38e);
  const colHaloNight = new THREE.Color(0x8ec5ff);

  const colBackdropBaseEm = new THREE.Color(0xf8fbff);
  const colBackdropDuskEm = new THREE.Color(0xffd2a6);
  const colBackdropNightEm = new THREE.Color(0x6b92d4);

  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor !== undefined ? e.sunFactor : 0.8;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.22;
    const lightning = e.lightningFlash || 0;

    // 7a. 更新窗外微弧全景油画（视差追踪 + 昼夜温润调色）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -8.5, camMeta.maxX ?? 8.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpCol.copy(colBackdropBaseEm);
      if (dusk > 0.01) tmpCol.lerp(colBackdropDuskEm, dusk * 0.55);
      if (night > 0.01) tmpCol.lerp(colBackdropNightEm, night * 0.65);
      backdrop.material.emissive.copy(tmpCol);
      backdrop.material.emissiveIntensity =
        0.42 + sun * 0.24 + dusk * 0.16 + night * 0.14 + lightning * 0.52;
    }

    // 7b. 窗外花箱花叶柔风微曳
    for (let i = 0; i < flowerBoxClusters.length; i++) {
      flowerBoxClusters[i].update(elapsed + i * 0.55, e);
    }

    // 7c. 窗外淡雾与星夜叠层实时联动
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.78);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.88);
    extAtmosphereMat.uniforms.uTime.value = elapsed;
    extAtmosphereMat.uniforms.uMistColor.value.copy(tmpCol);
    extAtmosphereMat.uniforms.uMistOpacity.value =
      0.16 + fog * 0.30 + dusk * 0.10 + night * 0.10;
    extAtmosphereMat.uniforms.uNight.value = night;
    extAtmosphereMat.uniforms.uFlash.value = lightning;

    // 7d. 窗外露台庭院暖灯呼吸
    const lampLevel = 0.24 + dusk * 0.48 + night * 0.64 + fog * 0.18;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.93 + 0.07 * Math.sin(elapsed * 4.6 + i * 1.7);
      extLampHalos[i].opacity = Math.min(0.86, lampLevel * flk);
    }

    // 7e. 室内外体积光尘更新
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          uOp.value = Math.min(0.92, item.baseOpacity * (0.72 + sun * 0.22 + dusk * 0.28 + night * 0.36));
        } else {
          uOp.value = Math.min(0.92, item.baseOpacity * (0.64 + sun * 0.36 + dusk * 0.28 + night * 0.16));
        }
      }
    }

    // 7f. 窗外轻雪/浮花星尘飘落（零每帧 GC）
    tmpCol.copy(colSnowDawn);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.52);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.72);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.85, 0.44 + sun * 0.12 + dusk * 0.14 + night * 0.22);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.6 + wind * 1.3;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.65 + ph) * 0.06) * safeDt;

      if (y < 0.7) y = 9.5;
      if (x < -14.2) x = 14.2;
      else if (x > 14.2) x = -14.2;
      if (z < -10.2) z = -6.55;
      else if (z > -6.5) z = -10.15;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 7g. 双拱窗洞柔光晕色温与呼吸脉动
    tmpCol.copy(colHaloDawn);
    if (dusk > 0.01) tmpCol.lerp(colHaloDusk, dusk * 0.75);
    if (night > 0.01) tmpCol.lerp(colHaloNight, night * 0.80);
    const haloBase = Math.max(0.08, (0.20 + sun * 0.14 + dusk * 0.14 + night * 0.09 + lightning * 0.34) * (1 - fog * 0.28));
    for (let i = 0; i < windowHalos.length; i++) {
      const wh = windowHalos[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 1.7 + wh.phase);
      wh.mat.color.copy(tmpCol);
      wh.mat.opacity = Math.min(0.72, haloBase * breathe);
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
