/**
 * js/world3d/layers/road/near.js
 * 北境旅途 · 冻土官道与雪松驿站（road）— 前景框景、建筑解积木化、冰洼与接触光影层
 *
 * 严格遵循零 import、只增不减、不遮挡 walkBounds 中央视野与 hero/near/props/far 四机位、零新增 PointLight 铁律：
 *   1. R2 电影级 HD-2D 前景框景（z > walkBounds.maxZ + 0.6 = 3.40）：
 *      - 左侧苍劲寒风枯松斜枝与积雪松针冠簇（TubeGeometry 扭曲枯枝 + H.createLayeredFoliageCluster snowPine/frostBloom）+ 风化雪帽古石里程碑框景墩
 *      - 右侧驿站南缘粗石路界护桩与拴马横木栏（InstancedMesh 合批）+ 右上角斜探霜枝与雪松冠簇
 *      - 东西漫游远端续接枯松框景，始终留空中央 [-5.4, +5.4] 视锥
 *   2. R3 中景主建筑解积木化：
 *      - 雪松驿站茶棚：双跨斜角木石尖拱（H.createExtrudedGothicArch）、后墙凹嵌暖窗石框、木构斜撑檐托与夯实台基线脚、北境深蓝纹章布旗与粗呢暖帘（H.createDrapedFabricBanner）
 *      - 澄岚谷道牌坊：斜角青石拱券、柱础线脚、檐下斜撑与翠金谷道垂旗（严避「澄岚谷道」匾额）
 *      - 北境雪松哨门与西端王都石界柱：斜角石拱与迎风深蓝驿旗
 *   3. R4 冻土马车辙融雪冰洼（4 处 H.createWetPuddleMirror，带主角踏水涟漪）+ 全场景柱基/驿站/牌坊/里程碑/路灯/手推车接触阴影贴花（H.createContactShadowDecal）
 *   4. R7 林隙斜射冷暖体积风雪光尘（H.createSunbeamDustMotes）与迎风摇曳动画（零每帧 GC）
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'road_near_layer';

  const walkBounds =
    (sceneMeta && sceneMeta.walkBounds) ||
    (meta && meta.walkBounds) ||
    { minX: -24, maxX: 24, minZ: -2.4, maxZ: 2.8 };
  const fgEdgeZ = walkBounds.maxZ + 0.72; // 3.52（严守 walkBounds.maxZ + 0.6 外侧）

  // 共用 PBR 凹凸/粗糙度贴图（严禁将 worldTex 共享贴图加入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && (worldTex.bumps.walnut || worldTex.bumps.wood)) || null;
  const roughWood = (worldTex && worldTex.roughness && (worldTex.roughness.walnut || worldTex.roughness.wood)) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;

  const coldStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaab9cc,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const frostPorcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9e6f4,
    bumpMap: bumpAshlar,
    bumpScale: 0.020,
    roughnessMap: roughAshlar,
    roughness: 0.68,
    metalness: 0.05,
  }));

  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2a20,
    bumpMap: bumpWood,
    bumpScale: 0.030,
    roughnessMap: roughWood,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const timberTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x523724,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughnessMap: roughWood,
    roughness: 0.80,
    metalness: 0.04,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f6fe,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2633,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const fgLanternGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    emissive: new THREE.Color(0xffbd59),
    emissiveIntensity: 0.95,
    roughness: 0.16,
  }));

  // 动画集合
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];

  /* ==========================================================================
   * 【R2】电影级 HD-2D 前景框景（z: 3.52 ~ 6.95，严避中央视锥 [-5.4, +5.4]）
   * ========================================================================== */

  // 1. 左侧主景 & 远端枯松斜枝冠簇 + 右上角斜探霜枝（供移轴景深吃足前景虚化）
  function addFrostPineOverhang({
    rootX,
    rootY,
    rootZ,
    dirSign,
    reach = 3.25,
    withTrunk = false,
    seedBase = 101,
  }) {
    const holder = new THREE.Group();
    holder.position.set(rootX, 0, rootZ);

    // 左侧前景配苍劲扭曲老雪松主干落地
    if (withTrunk) {
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.25, 0.18),
        new THREE.Vector3(-dirSign * 0.22, rootY * 0.34, 0.10),
        new THREE.Vector3(dirSign * 0.12, rootY * 0.68, -0.02),
        new THREE.Vector3(dirSign * 0.35, rootY + 0.35, -0.08),
      ]);
      const trunk = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(trunkCurve, 14, 0.24, 8, false)),
        darkBarkMat
      );
      holder.add(trunk);

      // 树根雪枕与暗角接触影
      const rootSnow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.68, 12, 8)), snowCapMat);
      rootSnow.scale.set(1.35, 0.36, 1.05);
      rootSnow.position.set(0, 0.08, 0.14);
      holder.add(rootSnow);
    }

    const pivot = new THREE.Group();
    pivot.position.set(0, rootY, 0);

    // 主斜枝（扭曲寒风老松枝）
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.32, 0.16),
      new THREE.Vector3(dirSign * reach * 0.36, 0.04, 0.02),
      new THREE.Vector3(dirSign * reach * 0.72, -0.28, -0.14),
      new THREE.Vector3(dirSign * reach, -0.48, -0.28),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.095, 7, false)),
      darkBarkMat
    );
    // 枯枝上沿覆雪积脊
    const snowRidgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.10, 0.30, 0.12),
      new THREE.Vector3(dirSign * reach * 0.42, 0.07, 0.01),
      new THREE.Vector3(dirSign * reach * 0.76, -0.22, -0.14),
    ]);
    const snowRidge = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(snowRidgeCurve, 10, 0.048, 6, false)),
      snowCapMat
    );
    pivot.add(mainBranch, snowRidge);

    // 次级枯松斜杈
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.32, 0.06, 0.04),
      new THREE.Vector3(dirSign * reach * 0.62, -0.62, -0.26),
      new THREE.Vector3(dirSign * reach * 0.88, -0.96, -0.42),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.052, 6, false)),
      darkBarkMat
    );
    pivot.add(subBranch);

    // 积雪松针冠簇（H.createLayeredFoliageCluster snowPine）
    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.85,
      height: 1.75,
      depth: 1.65,
      layers: 8,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.78, -0.24, -0.18);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.10,
      height: 1.38,
      depth: 1.32,
      layers: 6,
      swayAmp: 0.058,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.44, -0.64, -0.34);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    // 垂落冰霜藤蔓（frostBloom + ivy，柔和框住画面上角）
    const vineA = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'frostBloom',
      width: 1.42,
      height: 1.98,
      depth: 0.42,
      layers: 5,
      swayAmp: 0.068,
      seed: seedBase + 3,
      withShadow: false,
    });
    vineA.position.set(dirSign * reach * 0.86, -0.22, -0.24);
    pivot.add(vineA);
    foliageAnimators.push(vineA);

    holder.add(pivot);
    group.add(holder);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上枯松落地框景 + 右上霜枝斜探入镜（中心视锥 [-5.4, +5.4] 完全清空且严避顶部 UI 条）
  addFrostPineOverhang({
    rootX: -8.85,
    rootY: 6.45,
    rootZ: fgEdgeZ + 2.65, // 6.17
    dirSign: 1,
    reach: 3.05,
    withTrunk: true,
    seedBase: 801,
  });
  addFrostPineOverhang({
    rootX: 9.05,
    rootY: 6.60,
    rootZ: fgEdgeZ + 2.75, // 6.27
    dirSign: -1,
    reach: 2.95,
    withTrunk: false,
    seedBase: 811,
  });

  // 东西远端漫游续接枯松框景
  addFrostPineOverhang({
    rootX: -24.8,
    rootY: 5.85,
    rootZ: fgEdgeZ + 2.15,
    dirSign: 1,
    reach: 2.95,
    withTrunk: true,
    seedBase: 821,
  });
  addFrostPineOverhang({
    rootX: 24.8,
    rootY: 5.95,
    rootZ: fgEdgeZ + 2.15,
    dirSign: -1,
    reach: 2.95,
    withTrunk: true,
    seedBase: 831,
  });

  // 2. 左侧前景风化雪帽古石里程碑框景墩（x = -6.55, z = 5.05，稳踞左下角吃景深虚化）
  function buildForegroundMilestonePier(x, z, rotY, withLanternNiche = true) {
    const pg = new THREE.Group();
    pg.position.set(x, -0.05, z);
    pg.rotation.y = rotY;

    const plinthProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.72, 0.0),
      new THREE.Vector2(0.68, 0.24),
      new THREE.Vector2(0.56, 0.42),
      new THREE.Vector2(0.46, 0.56),
      new THREE.Vector2(0.42, 1.56),
      new THREE.Vector2(0.52, 1.72),
      new THREE.Vector2(0.48, 1.88),
      new THREE.Vector2(0.002, 2.02),
    ];
    const shaft = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plinthProfile, 8)), coldStoneMat);
    shaft.rotation.y = Math.PI / 8;
    pg.add(shaft);

    // 碑顶厚实雪帽
    const capSnow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.50, 12, 8)), snowCapMat);
    capSnow.scale.set(1.06, 0.46, 1.06);
    capSnow.position.y = 1.98;
    pg.add(capSnow);

    // 锻铁铭牌箍环与暖琥珀风灯小龛（零 PointLight，纯自发光点亮底角冷暖对比）
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.025, 6, 16)), ironMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 1.48;
    pg.add(band);

    if (withLanternNiche) {
      const hook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.045, 0.045)), ironMat);
      hook.position.set(0.44, 1.48, 0.06);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.14, 6)), ironMat);
      hood.position.set(0.56, 1.40, 0.06);
      const lanternCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.075, 0.22, 6)), fgLanternGlowMat);
      lanternCore.position.set(0.56, 1.24, 0.06);
      pg.add(hook, hood, lanternCore);
    }

    // 碑脚低矮耐寒霜花灌丛（柔化石墩底缘）
    const baseBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 1.28,
      height: 0.78,
      depth: 0.96,
      layers: 6,
      swayAmp: 0.04,
      seed: Math.round(Math.abs(x) * 19),
      withShadow: false,
    });
    baseBush.position.set(x < 0 ? -0.52 : 0.52, 0.02, -0.25);
    pg.add(baseBush);
    foliageAnimators.push(baseBush);

    group.add(pg);
  }

  // P1-4 外移前景古石里程碑框景墩至外翼栏口缺口（x = -9.0 / +9.5，彻底消除左缘半切悬浮石墩！）
  buildForegroundMilestonePier(-9.00, fgEdgeZ + 1.03, 0.30, true);
  buildForegroundMilestonePier(9.50, fgEdgeZ + 1.03, -0.34, true);

  // 3. 南缘唯一粗糙石砌路界护桩与拴马横木栏（严格收于外翼 |x| > 5.8 且严避远端矮石墙，零 2cm 双重穿模）
  const railSpans = [
    [-12.7, -9.4],
    [-8.6, -6.0],
    [6.2, 9.2],
    [9.8, 12.1],
  ];
  const stonePierList = [];
  const timberPostList = [];
  const timberRailList = [];
  const ironStrapList = [];
  const snowStripList = [];

  const guardZ = fgEdgeZ + 0.38; // 3.90
  for (let s = 0; s < railSpans.length; s++) {
    const [x0, x1] = railSpans[s];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 每段两端粗石界墩 + 中间拴马木桩
    stonePierList.push({ x: x0, y: 0.44, z: guardZ });
    stonePierList.push({ x: x1, y: 0.44, z: guardZ });

    const innerPosts = Math.max(1, Math.floor(len / 2.2) - 1);
    for (let k = 1; k <= innerPosts; k++) {
      const px = x0 + (len * k) / (innerPosts + 1);
      timberPostList.push({ x: px, y: 0.48, z: guardZ });
      ironStrapList.push({ x: px, y: 0.72, z: guardZ });
    }

    // 上下双道粗糙拴马横木 + 顶面薄雪条
    timberRailList.push({ x: mid, y: 0.74, z: guardZ, len: len - 0.24 });
    timberRailList.push({ x: mid, y: 0.40, z: guardZ, len: len - 0.24 });
    snowStripList.push({ x: mid, y: 0.80, z: guardZ, len: len - 0.32 });
  }

  const tmpObj = new THREE.Object3D();
  function addInstancedBatch(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i], i);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  addInstancedBatch(new THREE.CylinderGeometry(0.20, 0.27, 0.92, 7), coldStoneMat, stonePierList, (o, it, i) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.y = i * 0.65;
  });
  addInstancedBatch(new THREE.CylinderGeometry(0.075, 0.095, 0.96, 7), timberTrimMat, timberPostList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(new THREE.BoxGeometry(1, 0.09, 0.11), timberTrimMat, timberRailList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.len, 1, 1);
  });
  addInstancedBatch(new THREE.BoxGeometry(0.18, 0.11, 0.13), ironMat, ironStrapList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(new THREE.BoxGeometry(1, 0.055, 0.10), snowCapMat, snowStripList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.len, 1, 1);
  });

  /* ==========================================================================
   * 【R3】中景主建筑细部补强（严禁与 road.js 茶棚前柱斜撑 / 澄岚牌坊 / 北境哨门石拱 / 西界柱重影穿模）
   * ========================================================================== */

  // 仅保留茶棚后墙暖窗外围凹嵌石木拱窗套（同步茶棚 x=6.90, z=-4.90 后窗中心 5.60, 2.15, -6.82，零穿模）
  const facadeArches = [
    {
      x: 5.60, y: 1.52, z: -6.85, ry: 0,
      opts: { width: 1.68, height: 1.30, frameWidth: 0.12, depth: 0.14, springRatio: 0.68, tracery: false, pillarBases: false, color: 0xcbd7e6, accentColor: 0xdcb45c },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const arch = H.createExtrudedGothicArch(tracker, fa.opts);
    arch.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) arch.rotation.y = fa.ry;
    group.add(arch);
  }

  // 驿站后墙暖窗窗台石条 + 屋脊两端黄铜脊刹（精准落在茶棚新屋脊端头 x=2.68/11.12, y=5.08, z=-4.90）
  const windowSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.08, 0.24)), frostPorcelainStoneMat);
  windowSill.position.set(5.60, 1.52, -6.80);
  group.add(windowSill);

  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  [2.68, 11.12].forEach((fx) => {
    const fin = new THREE.Mesh(finialGeo, brassMat);
    fin.scale.set(0.75, 1.55, 0.75);
    fin.position.set(fx, 5.08, -4.90);
    group.add(fin);
  });

  // 2. 驿站霁馆鹤梅方旗 + 避风粗呢暖帘 + 澄岚牌坊与哨门迎风澄岚织锦长旗（H.createHeraldicBannerMesh，零拉伸）
  const bannerSpecs = [
    // 雪松驿站左右前柱外侧霁馆鹤梅纹章方旗（同步茶棚 x=6.90, z=-4.90，严避正中木招牌）
    { x: 3.44, y: 3.38, z: -2.72, ry: 0.08,  style: 'heraldic', key: 'crest_jikan_teahouse', w: 0.86, h: 0.88, fringe: true },
    { x: 10.36, y: 3.38, z: -2.72, ry: -0.08, style: 'heraldic', key: 'crest_jikan_teahouse', w: 0.86, h: 0.88, fringe: true },
    // 驿站棚内右侧避风粗呢暖帘（褐红粗呢+淡金系带，增添旅途暖意）
    { x: 9.88, y: 3.36, z: -3.65, ry: -Math.PI * 0.42, style: 'curtain', w: 1.32, h: 2.82, p: '#6b3226', a: '#ddb66d', emblem: 'none', swallowtail: false, fringe: true },
    // 澄岚谷道牌坊双侧澄岚水镇织锦长旗（同步牌坊收拢双柱 -3.35/+0.35，零拉伸）
    { x: -3.76, y: 3.88, z: -4.68, ry: 0.12,  style: 'heraldic', key: 'banner_chenglan_town', w: 0.84, h: 1.68, fringe: false },
    { x: 0.76,  y: 3.88, z: -4.68, ry: -0.12, style: 'heraldic', key: 'banner_chenglan_town', w: 0.84, h: 1.68, fringe: false },
    // 北境哨门迎风双风暴苍蓝银翼卫戍长旗（P0-2 对齐 northGate z=+0.1 南北石墩外侧 z=-2.68/+2.88，严避拱洞通路！）
    { x: 23.86, y: 4.18, z: -2.68, ry: -Math.PI * 0.5, style: 'heraldic', key: 'banner_wind_altar', w: 0.90, h: 1.80, fringe: false },
    { x: 23.86, y: 4.18, z: 2.88,  ry: -Math.PI * 0.5, style: 'heraldic', key: 'banner_wind_altar', w: 0.90, h: 1.80, fringe: false },
  ];

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const b = (bs.style === 'heraldic' && useHeraldicBanner)
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.055,
          withRod: true,
          withFringe: bs.fringe,
          withBrackets: true,
          goldColor: 0xe5c16b,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: bs.style === 'curtain' ? 'curtain' : 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: bs.p || '#164296',
          accentColor: bs.a || '#e5c16b',
          emblem: bs.emblem || 'none',
          swallowtail: !!bs.swallowtail,
          tieBack: bs.style === 'curtain',
          fringe: bs.fringe,
          withRod: true,
          anchor: 'top',
        });
    b.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) b.rotation.y = bs.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 1.05 });
  }

  /* ==========================================================================
   * 【R4】极寒冻土哑光霜雪压痕斑块（严禁油腻湿黑水洼与肥皂泡涟漪！）+ 全场景接触阴影贴花
   * ========================================================================== */

  // 1. 4 处柔和羽化冻霜薄雪车辙压痕斑块（哑光 roughness >= 0.78，零 RingGeometry 雨滴白圈、零黑边湿反光）
  function createFrostPatchTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const cx = c.getContext('2d');
    if (!cx) return null;
    cx.clearRect(0, 0, 256, 128);
    const g = cx.createRadialGradient(128, 64, 10, 128, 64, 118);
    g.addColorStop(0.0, 'rgba(226, 239, 252, 0.52)');
    g.addColorStop(0.45, 'rgba(206, 224, 244, 0.32)');
    g.addColorStop(0.78, 'rgba(186, 208, 234, 0.10)');
    g.addColorStop(1.0, 'rgba(186, 208, 234, 0.0)');
    cx.save();
    cx.translate(128, 64);
    cx.scale(1.0, 0.52);
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(0, 0, 118, 0, Math.PI * 2);
    cx.fill();
    cx.restore();
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const frostPatchTex = createFrostPatchTex();
  const frostPatchMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: frostPatchTex,
    color: 0xdceafb,
    transparent: true,
    opacity: 0.42,
    roughness: 0.84,
    metalness: 0.02,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  const frostPatchConfigs = [
    { x: -11.35, z: 1.42, rx: 1.85, rz: 0.68 },
    { x: -3.85,  z: 1.46, rx: 1.95, rz: 0.70 },
    { x: 4.55,   z: -0.96, rx: 1.95, rz: 0.68 },
    { x: 15.85,  z: 1.42, rx: 1.90, rz: 0.70 },
  ];
  for (let i = 0; i < frostPatchConfigs.length; i++) {
    const fc = frostPatchConfigs[i];
    const patchGeo = tracker.geo(new THREE.PlaneGeometry(fc.rx * 2.0, fc.rz * 2.0));
    patchGeo.rotateX(-Math.PI * 0.5);
    const patchMesh = new THREE.Mesh(patchGeo, frostPatchMat);
    patchMesh.position.set(fc.x, 0.015, fc.z);
    patchMesh.renderOrder = 2;
    group.add(patchMesh);
  }

  // 2. 全场景建筑立柱、里程碑、拴马桩、茶棚桌凳、手推车、路灯与界柱接触阴影（y = 0.012 / 0.352）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0f1a2d,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const roadY = 0.012;
  const plinthTopY = 0.352;

  // 驿站茶棚室内炭炉/茶桌/双长凳接触影（同步茶棚 x=6.90, z=-4.90）
  addShadow(8.75, plinthTopY, -5.45, 1.95, 1.75, 0.44, 'rect'); // 炭炉
  addShadow(5.55, plinthTopY, -4.38, 2.25, 1.32, 0.38, 'rect'); // 茶桌
  addShadow(5.45, plinthTopY, -5.68, 1.95, 0.86, 0.36, 'rect'); // 内凳
  addShadow(5.50, plinthTopY, -3.28, 1.90, 0.84, 0.36, 'rect'); // 前凳

  // 拴马桩 + 东移柴火垛 + 储水桶 + 劈柴墩（同步雪坡高程 y=0.152，杜绝沉入雪面下不可见）
  const snowShoulderY = 0.152;
  addShadow(12.15, roadY, -3.15, 2.95, 1.55, 0.42, 'rect');
  addShadow(12.35, snowShoulderY, -5.45, 2.15, 1.45, 0.40, 'rect');
  addShadow(13.40, snowShoulderY, -5.20, 0.96, 0.96, 0.38, 'oval');
  addShadow(11.40, snowShoulderY, -5.03, 0.78, 0.78, 0.36, 'oval');

  // 东移旅人木手推车 + 「眷寒渔」大雪堆基部
  addShadow(15.10, roadY, -3.85, 2.45, 1.65, 0.42, 'oval');
  addShadow(-14.2, 0.011, -2.85, 5.4, 3.6, 0.24, 'oval');

  // 澄岚谷道牌坊双柱（收拢至 -3.35/+0.35）+ 北境哨门南北双石墩 + 西端界碑与石柱
  addShadow(-3.35, roadY, -4.8, 1.30, 1.30, 0.44, 'rect');
  addShadow(0.35, roadY, -4.8, 1.30, 1.30, 0.44, 'rect');
  addShadow(24.8, roadY, -2.68, 2.10, 1.65, 0.40, 'rect');
  addShadow(24.8, roadY, 2.88, 2.10, 1.65, 0.40, 'rect');
  addShadow(-24.2, roadY, 2.2, 1.15, 1.15, 0.38, 'oval');
  addShadow(-24.4, roadY, -0.95, 1.08, 1.08, 0.40, 'rect');
  addShadow(-24.4, roadY, 0.85, 1.08, 1.08, 0.40, 'rect');
  addShadow(-20.2, roadY, -3.5, 1.05, 0.85, 0.38, 'rect');
  addShadow(-24.1, roadY, -2.85, 0.86, 0.86, 0.34, 'oval');

  // 迁移后 3 盏铁艺风灯 + 5 座古旧石灯笼底座（与 road.js 校准后坐标 1:1 对齐，彻底清除穿模）
  [[13.55, -2.75], [-11.25, -2.95], [21.8, -2.85]].forEach(([lx, lz]) => {
    addShadow(lx, roadY, lz, 1.12, 1.12, 0.38, 'oval');
  });
  [[-21.8, -2.9], [-17.65, -2.85], [14.35, 3.08], [19.4, -2.85], [-16.5, 3.08]].forEach(([lx, lz]) => {
    addShadow(lx, roadY, lz, 1.05, 1.05, 0.38, 'oval');
  });

  // 前景外翼左右里程碑框景墩
  addShadow(-9.00, roadY, fgEdgeZ + 1.03, 1.72, 1.72, 0.42, 'oval');
  addShadow(9.50, roadY, fgEdgeZ + 1.03, 1.72, 1.72, 0.42, 'oval');

  /* ==========================================================================
   * 【R7】林隙斜射冷暖交错体积风雪光尘（H.createSunbeamDustMotes）
   *       + 轻量化 GPU 白桦金叶 / 红枫飘叶与冰晶微光层（0 每帧 GC、0 PointLight）
   * ========================================================================== */
  const dustSpecs = [
    // 中央分岔口与澄岚牌坊斜光风雪微尘
    {
      x: -1.2, y: 3.45, z: -2.6, rz: -0.22,
      opts: { count: 78, width: 8.6, height: 5.8, depth: 4.8, colors: [0xe0f2fe, 0xbae6fd, 0xffe8a8, 0xfff8e6], size: 20, opacity: 0.68, speed: 0.34, seed: 841 },
    },
    // 驿站茶棚暖光与林隙冷光交汇微尘
    {
      x: 6.8, y: 3.25, z: -2.9, rz: -0.24,
      opts: { count: 72, width: 8.4, height: 5.4, depth: 4.6, colors: [0xffe4a8, 0xffd180, 0xbae6fd, 0xe0f2fe], size: 20, opacity: 0.70, speed: 0.32, seed: 842 },
    },
    // 西侧里程碑与白桦雪堆寒光微尘
    {
      x: -11.8, y: 3.35, z: -2.8, rz: -0.25,
      opts: { count: 56, width: 7.4, height: 5.2, depth: 4.2, colors: [0xbae6fd, 0x93c5fd, 0xe0f2fe, 0xfff6dd], size: 19, opacity: 0.64, speed: 0.36, seed: 843 },
    },
    // 东侧北境哨门风雪光尘
    {
      x: 18.2, y: 3.30, z: -2.6, rz: -0.26,
      opts: { count: 54, width: 7.2, height: 5.2, depth: 4.2, colors: [0x93c5fd, 0xe0f2fe, 0xffe9b0], size: 19, opacity: 0.64, speed: 0.38, seed: 844 },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    if (ds.rz) dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  // 轻量化 GPU 飘叶与寒霜冰晶微光（72 粒：白桦浅金叶、秋红枫叶、霜青微光各三分之一）
  const leafCount = 72;
  const leafPos = new Float32Array(leafCount * 3);
  const leafCol = new Float32Array(leafCount * 3);
  const leafSeed = new Float32Array(leafCount * 3);
  const leafPalette = [
    [0.92, 0.76, 0.34], // 白桦浅金叶
    [0.84, 0.34, 0.22], // 秋枫丹红叶
    [0.95, 0.56, 0.24], // 琥珀暖橙叶
    [0.72, 0.90, 0.98], // 霜青冰晶微光
  ];
  let lSeed = 40917;
  const lRand = () => {
    lSeed = (lSeed * 1664525 + 1013904223) >>> 0;
    return lSeed / 4294967296;
  };
  for (let i = 0; i < leafCount; i++) {
    leafPos[i * 3] = -21.0 + lRand() * 43.0;
    leafPos[i * 3 + 1] = 0.55 + lRand() * 5.6;
    leafPos[i * 3 + 2] = -7.2 + lRand() * 9.8;
    const isGlint = i % 3 === 2;
    const pal = isGlint ? leafPalette[3] : leafPalette[i % 3];
    leafCol[i * 3] = pal[0];
    leafCol[i * 3 + 1] = pal[1];
    leafCol[i * 3 + 2] = pal[2];
    leafSeed[i * 3] = lRand() * 6.2831;          // 相位
    leafSeed[i * 3 + 1] = 0.24 + lRand() * 0.42; // 飘落速率
    leafSeed[i * 3 + 2] = isGlint ? 0.0 : 1.0;   // 0=微光星点, 1=叶形薄片
  }
  const driftLeafGeo = tracker.geo(new THREE.BufferGeometry());
  driftLeafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
  driftLeafGeo.setAttribute('aColor', new THREE.BufferAttribute(leafCol, 3));
  driftLeafGeo.setAttribute('aSeed', new THREE.BufferAttribute(leafSeed, 3));
  const driftLeafMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.36 },
      uOpacity: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uWind;
      varying vec3 vColor;
      varying float vKind;
      varying float vSpin;
      varying float vAlpha;
      void main() {
        float ph = aSeed.x;
        float spd = aSeed.y;
        vKind = aSeed.z;
        vec3 p = position;
        float spanH = 5.8;
        if (vKind > 0.5) {
          float fall = mod(uTime * (0.38 + spd * 0.45) + ph, spanH);
          p.y = 6.25 - fall;
          p.x += sin(uTime * (0.85 + spd) + ph) * (0.75 + uWind * 0.85) + mod(uTime * (0.45 + uWind * 0.65) + ph * 3.1, 14.0) - 7.0;
          p.z += cos(uTime * (0.72 + spd * 0.8) + ph * 1.3) * 0.45;
          vSpin = uTime * (1.8 + spd * 2.1) + ph;
          vAlpha = smoothstep(0.25, 0.95, p.y) * smoothstep(6.25, 5.15, p.y) * 0.82;
        } else {
          p.x += sin(uTime * 0.55 + ph) * 0.52;
          p.y += sin(uTime * 0.82 + ph * 1.7) * 0.34;
          p.z += cos(uTime * 0.48 + ph * 1.1) * 0.38;
          vSpin = 0.0;
          vAlpha = (0.45 + 0.55 * sin(uTime * 2.4 + ph * 2.0)) * 0.68;
        }
        vColor = aColor;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float basePt = vKind > 0.5 ? 11.5 : 8.5;
        gl_PointSize = clamp(basePt * (14.0 / max(-mvPosition.z, 2.0)), 2.5, 16.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vKind;
      varying float vSpin;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float alpha = 0.0;
        if (vKind > 0.5) {
          float cs = cos(vSpin);
          float sn = sin(vSpin);
          vec2 ruv = vec2(uv.x * cs - uv.y * sn, uv.x * sn + uv.y * cs);
          float leafMask = length(vec2(ruv.x * 1.45, ruv.y * 2.45 + abs(ruv.x) * 0.55));
          alpha = smoothstep(0.52, 0.24, leafMask);
        } else {
          float d = length(uv);
          alpha = exp(-d * d * 18.0);
        }
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(vColor, alpha * vAlpha * uOpacity);
      }
    `,
  }));
  const driftLeafPoints = new THREE.Points(driftLeafGeo, driftLeafMat);
  driftLeafPoints.name = 'road_drifting_leaves_and_frost';
  driftLeafPoints.frustumCulled = false;
  driftLeafPoints.renderOrder = 4;
  group.add(driftLeafPoints);

  /* ==========================================================================
   * 动态更新循环 update(dt, elapsed, env) 与 100% 释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.36;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景石墩小灯暖光呼吸（零 PointLight，严控 emissiveIntensity <= 1.35 防过曝）
    fgLanternGlowMat.emissiveIntensity = Math.min(
      1.30,
      0.72 + dusk * 0.25 + night * 0.35 + lightning * 0.20 + Math.sin(elapsed * 3.1) * 0.08
    );

    // 2. 前景枯松斜枝、松针冠簇与垂藤随风摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.015 + wind * 0.036;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.2 + wind * 1.45) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.88 + bs.seed) * boughAmp * 0.45;
    }

    // 3. 驿站深蓝纹章旗、避风粗呢帘与牌坊/哨门旗帜随风鼓动
    const bannerStrength = 0.48 + wind * 1.65;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 冻霜薄雪车辙压痕斑块昼夜与雨天联动（晴天哑光霜雪，降雨时渐隐以让位于雨天动态水洼）
    const rainFade = rain >= 0.05 ? Math.max(0.28, 1.0 - rain * 0.72) : 1.0;
    frostPatchMat.opacity = Math.max(0.12, (0.40 - night * 0.14 - dusk * 0.06) * rainFade);

    // 5. 林隙斜射风雪体积微尘粒子与飘叶冰晶微光动态更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    driftLeafMat.uniforms.uTime.value = elapsed;
    driftLeafMat.uniforms.uWind.value = wind;
    driftLeafMat.uniforms.uOpacity.value = Math.max(0.45, 0.76 - night * 0.14);
  }

  function dispose() {
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
