/**
 * js/world3d/layers/chenglan_town/near.js
 * 澄岚镇 · 草叶船溪街（chenglan_town）— 前景框景、中景建筑解积木化与湿石水镜层（R2 + R3 + R4 + R7）
 *
 * 严格遵循零 import、只增不减、零新增 PointLight、不挡四机位中心视锥、热循环零 GC 铁律：
 *   - R2 电影级前景框景（z > walkBounds.maxZ + 0.6 = 3.4）：
 *     * 左右青石雕花小桥拱角与水岸石栏柱（H.createExtrudedGothicArch + 扎入水底 y = -1.15 石墩）
 *     * 北溪岸低矮木石栏杆与南岸外侧石桩（InstancedMesh 合批，留空中央木桥与放船石埠）
 *     * 左右上方斜探入镜的手绘青柳丝枝与秋枫垂藤（TubeGeometry + H.createLayeredFoliageCluster canopy/vine）
 *   - R3 中景溪街立面与湿石木桥解积木化：
 *     * 公会/杂货铺/霁馆斜角青石木雕门窗拱框（H.createExtrudedGothicArch + worldTex.bumps/roughness PBR）
 *     * 檐下樟木雕花檐托（InstancedMesh）+ 木桥水下石墩/桥腹雕木拱肋/湿润青石防滑踏阶刻边
 *     * 屋檐与桥头蓝染布幔、暖金町市招幌与节庆垂旗（H.createDrapedFabricBanner）
 *     * 水际湿石浸润带 + 可逆替换原场景 28 块低模十二面体岸石青苔为柔和有机青苔带
 *   - R4 4 处高反光有机溪雾水渍/湿石倒影洼（H.createWetPuddleMirror，y = 0.026 严避 Z-fighting 与出口通行线）
 *     + 全场景所有柱脚/桥墩/灯柱/摊架/古井/花箱接触阴影贴花（y = 0.020 高于 mainStreet 顶面 0.010）
 *   - R7 4 道暮色暖金水汽丁达尔微光尘（H.createSunbeamDustMotes）与风摆呼吸动画
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_town_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -20, maxX: 20, minZ: -2.5, maxZ: 2.8 };
  const fgEdgeZ = walkBounds.maxZ + 0.64; // 3.44（紧贴北溪岸压顶石外缘，严格位于可行走区外）

  // 共享 PBR 凹凸与粗糙度贴图（严禁放入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughWalnut = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const roughCobble = (worldTex && worldTex.roughness && worldTex.roughness.cobble) || null;

  // 温润江南西幻色系材质（青瓦暖石、老樟温棕、湿润溪石）
  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaeb6be,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.72,
    metalness: 0.06,
  }));

  const wetStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x62737c,
    bumpMap: bumpCobble || bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughCobble || roughAshlar,
    roughness: 0.28,
    metalness: 0.14,
  }));

  const camphorTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4a2f1e,
    bumpMap: bumpWalnut,
    bumpScale: 0.022,
    roughnessMap: roughWalnut,
    roughness: 0.74,
    metalness: 0.04,
  }));

  const warmCedarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x764f33,
    bumpMap: bumpWalnut,
    bumpScale: 0.018,
    roughnessMap: roughWalnut,
    roughness: 0.72,
    metalness: 0.04,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb464,
    roughness: 0.30,
    metalness: 0.84,
  }));

  const willowBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b291d,
    bumpMap: bumpWalnut,
    bumpScale: 0.026,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const mossBeltMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a6442,
    bumpMap: bumpCobble || bumpAshlar,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.02,
  }));

  const sconceWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffefd2,
    emissive: new THREE.Color(0xffb858),
    emissiveIntensity: 1.05,
    roughness: 0.28,
  }));

  // 可逆掩隐原场景 28 块低模粗糙十二面体青苔（mossInst: detail=0 DodecahedronGeometry），交由精细水际苔带与柔和苔枕替换
  const maskedCrudeObjects = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const obj = ch[i];
      if (
        obj &&
        obj.isInstancedMesh &&
        obj.count === 28 &&
        obj.geometry &&
        obj.geometry.type === 'DodecahedronGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.detail === 0
      ) {
        maskedCrudeObjects.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const archAnimators = [];

  const tmpObj = new THREE.Object3D();
  function buildInstanced(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  /* ==========================================================================
   * 【R2】电影级 HD-2D 前景框景（严格位于 z > walkBounds.maxZ + 0.6，留空中央木桥与四机位视锥）
   * ========================================================================== */

  // 1. 左右前景青石雕花小桥拱角与水岸墩台（扎入水面 y = -0.42 以下直抵河床 -1.15，绝不悬空）
  function addWaterfrontArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.35,
      height = 5.75,
      frameWidth = 0.36,
      depth = 0.48,
      hasLantern = true,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.06, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.56,
      color: 0xc8c0b4,
      accentColor: 0xdcb464,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 实心青石水下墩台 + 湿石水际浸润腰线 + 压顶踏步石（下探至 y = -1.15 穿入清溪河床）
    const spanW = width + frameWidth * 2 + 0.52;
    const pierLower = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.14, 0.78, depth + 0.62)),
      wetStoneMat
    );
    pierLower.position.set(0, -0.76, 0);
    pierLower.receiveShadow = true;

    const pierUpper = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.42, depth + 0.50)),
      bluestoneMat
    );
    pierUpper.position.set(0, -0.20, 0);
    pierUpper.receiveShadow = true;

    const pierCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.16, 0.14, depth + 0.64)),
      bluestoneMat
    );
    pierCap.position.set(0, 0.04, 0);
    pierCap.receiveShadow = true;
    wing.add(pierLower, pierUpper, pierCap);

    // 拱角底部低矮樟木水岸栏杆（高度 0.76m，增加前景层次虚化）
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.06, 0.08, 0.11)), camphorTimberMat);
    topBar.position.set(0, 0.78, 0);
    const botBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.06, 0.06, 0.09)), camphorTimberMat);
    botBar.position.set(0, 0.24, 0);
    wing.add(topBar, botBar);

    const balusterGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.54, 0.065));
    for (let i = 0; i < 5; i++) {
      const bx = -width * 0.38 + (i / 4) * width * 0.76;
      const b = new THREE.Mesh(balusterGeo, warmCedarMat);
      b.position.set(bx, 0.51, 0);
      wing.add(b);
    }

    // 内侧柱身暖杏挂灯饰件（零 PointLight，温柔散景）
    if (hasLantern) {
      const innerSign = x < 0 ? 1 : -1;
      const jambX = innerSign * (width * 0.5 + frameWidth * 0.5);
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.055, 0.055)), camphorTimberMat);
      arm.position.set(jambX - innerSign * 0.26, 2.68, depth * 0.34);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.14, 4)), camphorTimberMat);
      hood.rotation.y = Math.PI * 0.25;
      hood.position.set(jambX - innerSign * 0.40, 2.58, depth * 0.34);
      const core = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.09, 0.24, 8)), sconceWarmMat);
      core.position.set(jambX - innerSign * 0.40, 2.40, depth * 0.34);
      wing.add(arm, hood, core);
    }

    group.add(wing);
    return wing;
  }

  // 主画面外翼前景石拱（x = ±7.45, z = 6.95：在 hero 极左右缘勾勒画框，彻底留空 near/props/far 中央视锥与垂柳）
  addWaterfrontArchWing(-7.35, 6.95, 0.52, { width: 2.35, height: 5.75, frameWidth: 0.36, depth: 0.48 });
  addWaterfrontArchWing(7.55, 6.95, -0.52, { width: 2.35, height: 5.75, frameWidth: 0.36, depth: 0.48 });

  // 街区东西远端对称前景水岸拱框（漫游至镇口牌坊或北林/霁馆端时延续水乡画框感）
  addWaterfrontArchWing(-21.2, 6.65, 0.48, { width: 2.20, height: 5.50, frameWidth: 0.34, depth: 0.44, hasLantern: false });
  addWaterfrontArchWing(21.4, 6.65, -0.48, { width: 2.20, height: 5.50, frameWidth: 0.34, depth: 0.44, hasLantern: false });

  // 拱柱脚缘低矮水岸绣球/鸢尾灌丛（高度 <= 0.92m，柔化前景石墩底角）
  [
    { x: -6.68, z: 6.18, style: 'frostBloom', seed: 711 },
    { x: 6.88, z: 6.18, style: 'rose', seed: 712 },
  ].forEach((fb) => {
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fb.style,
      width: 1.38,
      height: 0.88,
      depth: 1.05,
      layers: 6,
      swayAmp: 0.04,
      seed: fb.seed,
      withShadow: false,
    });
    bush.position.set(fb.x, -0.10, fb.z);
    group.add(bush);
    foliageAnimators.push(bush);
  });

  // 2. 北溪岸低矮木石栏杆 + 南岸外侧石桩（InstancedMesh 高效合批，严避中央木桥、放船石埠、草叶船泊岸与垂柳）
  const northRailBays = [
    [-18.6, -15.1],
    [-13.3, -8.3],
    [-6.4, -2.55],
    [5.85, 7.65],
    [9.25, 13.9],
    [15.6, 17.8],
  ];

  const railBeamList = [];
  const railPostList = [];
  const railSpindleList = [];
  const stoneBollardList = [];

  const railBaseY = 0.19; // 北岸压顶石 capL / capR 顶面 y = 0.12 + 0.07 = 0.19
  for (let b = 0; b < northRailBays.length; b++) {
    const [x0, x1] = northRailBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 顶扶手 + 下横枨（总高仅至 y = 0.82m，低矮通透绝不遮挡清溪与浮舟）
    railBeamList.push({ x: mid, y: railBaseY + 0.58, z: fgEdgeZ, sx: len, sy: 0.075, sz: 0.105 });
    railBeamList.push({ x: mid, y: railBaseY + 0.18, z: fgEdgeZ, sx: len, sy: 0.055, sz: 0.08 });

    // 两端青石栏桩（自带柱头方冠）
    stoneBollardList.push({ x: x0, y: railBaseY + 0.36, z: fgEdgeZ });
    stoneBollardList.push({ x: x1, y: railBaseY + 0.36, z: fgEdgeZ });

    const count = Math.max(4, Math.round(len / 0.48));
    const step = (len - 0.32) / Math.max(1, count - 1);
    for (let i = 0; i < count; i++) {
      const px = x0 + 0.16 + i * step;
      railSpindleList.push({ x: px, y: railBaseY + 0.38, z: fgEdgeZ });
    }
  }

  // 南岸外侧低矮石栏桩点缀（严避中央 [-8.2, +8.4]，只在外翼吃前景景深）
  [-16.5, -13.5, -10.5, -8.5, 8.7, 10.7, 13.7, 16.7].forEach((sx) => {
    stoneBollardList.push({ x: sx, y: 0.42, z: 9.48 });
    railPostList.push({ x: sx, y: 0.78, z: 9.48 });
  });

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), camphorTimberMat, railBeamList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.BoxGeometry(0.18, 0.72, 0.18), bluestoneMat, stoneBollardList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.CylinderGeometry(0.026, 0.030, 0.42, 6), warmCedarMat, railSpindleList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.BoxGeometry(0.24, 0.08, 0.24), bluestoneMat, railPostList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 上方左右角柔垂入镜的手绘青柳丝枝与秋枫垂藤（TubeGeometry + H.createLayeredFoliageCluster）
  //    根部位于 z = 10.45, y = 7.25, |x| = 7.45，轻探入 hero 左右上角，100% 避开 near/props/far 主视野
  function addOverhangingWillowMapleCorner({
    rootX,
    rootY,
    rootZ,
    dirSign,
    canopyStyleA,
    canopyStyleB,
    vineStyleA,
    vineStyleB,
    seedBase,
    reach = 3.15,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0.22),
      new THREE.Vector3(dirSign * reach * 0.36, 0.10, 0.02),
      new THREE.Vector3(dirSign * reach * 0.72, -0.24, -0.18),
      new THREE.Vector3(dirSign * reach, -0.46, -0.32),
    ]);
    pivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.085, 7, false)), willowBarkMat));

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.34, 0.06, 0.0),
      new THREE.Vector3(dirSign * reach * 0.64, -0.56, -0.34),
      new THREE.Vector3(dirSign * reach * 0.88, -0.86, -0.48),
    ]);
    pivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.05, 6, false)), willowBarkMat));

    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleA,
      width: 2.75,
      height: 1.78,
      depth: 1.55,
      layers: 8,
      color: canopyStyleA === 'birch' ? 0xe4f7d8 : 0xffebd6,
      swayAmp: 0.062,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.82, -0.22, -0.22);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleB,
      width: 2.10,
      height: 1.42,
      depth: 1.32,
      layers: 7,
      color: canopyStyleB === 'mapleRed' ? 0xffe2ce : 0xdcf4d2,
      swayAmp: 0.068,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.48, -0.62, -0.40);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    // 轻盈垂柳藤丝（柔垂画幅上角，随暮风摇曳）
    const vineA = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleA,
      width: 1.52,
      height: 2.25,
      depth: 0.48,
      layers: 6,
      color: 0xdcf6d4,
      swayAmp: 0.078,
      seed: seedBase + 3,
      withShadow: false,
    });
    vineA.position.set(dirSign * reach * 0.90, -0.20, -0.32);
    pivot.add(vineA);
    foliageAnimators.push(vineA);

    const vineB = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleB,
      width: 1.24,
      height: 1.92,
      depth: 0.40,
      layers: 5,
      color: 0xe6f2d8,
      swayAmp: 0.072,
      seed: seedBase + 4,
      withShadow: false,
    });
    vineB.position.set(dirSign * reach * 0.56, -0.58, -0.46);
    pivot.add(vineB);
    foliageAnimators.push(vineB);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.71, dirSign });
  }

  // 主画面左上/右上青柳枫枝垂藤框景
  addOverhangingWillowMapleCorner({
    rootX: -7.45,
    rootY: 7.25,
    rootZ: 10.45,
    dirSign: 1,
    canopyStyleA: 'birch',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 811,
    reach: 3.15,
  });
  addOverhangingWillowMapleCorner({
    rootX: 7.55,
    rootY: 7.25,
    rootZ: 10.45,
    dirSign: -1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'birch',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 911,
    reach: 3.15,
  });

  // 街区东西端远翼垂柳入镜角
  addOverhangingWillowMapleCorner({
    rootX: -22.6,
    rootY: 6.85,
    rootZ: 9.65,
    dirSign: 1,
    canopyStyleA: 'birch',
    canopyStyleB: 'oak',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 1011,
    reach: 2.85,
  });
  addOverhangingWillowMapleCorner({
    rootX: 22.8,
    rootY: 6.85,
    rootZ: 9.65,
    dirSign: -1,
    canopyStyleA: 'oak',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 1111,
    reach: 2.85,
  });

  /* ==========================================================================
   * 【R3】中景溪街立面、木桥桥腹与湿石阶解积木化
   * ========================================================================== */

  // 1. 公会入口、杂货铺门窗与霁馆巷口精雕斜角石拱门窗框（严避所有既有牌匾文字！）
  const facadeArches = [
    // (a) 澄岚冒险者公会正门雕石券门（精准收于公会双斧匾额 y = 3.85 下沿，绝不遮字）
    {
      x: -2.6, y: 0.14, z: -3.82, ry: 0,
      opts: { width: 2.58, height: 3.10, frameWidth: 0.24, depth: 0.34, springRatio: 0.62, tracery: false, pillarBases: true, withShadow: false, color: 0xcabca8, accentColor: 0xdcb464 },
    },
    // (b) 公会一层左右暖窗石拱套
    {
      x: -5.4, y: 1.06, z: -3.84, ry: 0,
      opts: { width: 1.38, height: 1.62, frameWidth: 0.14, depth: 0.22, springRatio: 0.60, tracery: false, pillarBases: false, color: 0xd0c4b2, accentColor: 0xdcb464 },
    },
    {
      x: 0.2, y: 1.06, z: -3.84, ry: 0,
      opts: { width: 1.38, height: 1.62, frameWidth: 0.14, depth: 0.22, springRatio: 0.60, tracery: false, pillarBases: false, color: 0xd0c4b2, accentColor: 0xdcb464 },
    },
    // (c) 公会二层三扇暖窗精雕木石拱套
    {
      x: -5.4, y: 4.40, z: -3.66, ry: 0,
      opts: { width: 1.46, height: 1.72, frameWidth: 0.14, depth: 0.20, springRatio: 0.58, tracery: false, pillarBases: false, color: 0xd6cab8, accentColor: 0xdcb464 },
    },
    {
      x: -2.6, y: 4.40, z: -3.66, ry: 0,
      opts: { width: 1.46, height: 1.72, frameWidth: 0.14, depth: 0.20, springRatio: 0.58, tracery: false, pillarBases: false, color: 0xd6cab8, accentColor: 0xdcb464 },
    },
    {
      x: 0.2, y: 4.40, z: -3.66, ry: 0,
      opts: { width: 1.46, height: 1.72, frameWidth: 0.14, depth: 0.20, springRatio: 0.58, tracery: false, pillarBases: false, color: 0xd6cab8, accentColor: 0xdcb464 },
    },
    // (d) 澄岚杂货铺正门与二层双暖窗精雕拱套
    {
      x: -10.8, y: 0.02, z: -3.76, ry: 0,
      opts: { width: 1.58, height: 2.46, frameWidth: 0.16, depth: 0.24, springRatio: 0.62, tracery: false, pillarBases: true, color: 0xc2b6a4, accentColor: 0xdcb464 },
    },
    {
      x: -12.6, y: 2.94, z: -3.66, ry: 0,
      opts: { width: 1.24, height: 1.50, frameWidth: 0.13, depth: 0.18, springRatio: 0.58, tracery: false, pillarBases: false, color: 0xd2c6b4, accentColor: 0xdcb464 },
    },
    {
      x: -9.0, y: 2.94, z: -3.66, ry: 0,
      opts: { width: 1.24, height: 1.50, frameWidth: 0.13, depth: 0.18, springRatio: 0.58, tracery: false, pillarBases: false, color: 0xd2c6b4, accentColor: 0xdcb464 },
    },
    // (e) 霁馆木栅竹巷门楼石木券门（精准收于「霁馆」竹韵木匾 y = 3.15 下沿）
    {
      x: 14.8, y: 0.02, z: -4.58, ry: 0,
      opts: { width: 2.34, height: 2.74, frameWidth: 0.20, depth: 0.28, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xc6beb2, accentColor: 0x93c5fd },
    },
    // (f) 澄岚木拱桥东西双侧桥腹精雕石木拱肋（彻底消除桥底空薄积木感）
    {
      x: -1.46, y: -0.62, z: 6.25, ry: Math.PI * 0.5,
      opts: { width: 5.55, height: 1.48, frameWidth: 0.24, depth: 0.22, springRatio: 0.36, tracery: false, pillarBases: false, color: 0x9da8b0, accentColor: 0xdcb464 },
    },
    {
      x: 1.46, y: -0.62, z: 6.25, ry: Math.PI * 0.5,
      opts: { width: 5.55, height: 1.48, frameWidth: 0.24, depth: 0.22, springRatio: 0.36, tracery: false, pillarBases: false, color: 0x9da8b0, accentColor: 0xdcb464 },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
    if (typeof archObj.update === 'function') archAnimators.push(archObj);
  }

  // 2. 溪街两岸屋檐雕花樟木檐托（InstancedMesh 批处理，强化传统木构建筑咬合细节）
  const corbelCoords = [
    // 杂货铺门廊柱顶檐托
    [-13.6, 2.52, -2.35], [-11.7, 2.52, -2.35], [-9.9, 2.52, -2.35], [-8.0, 2.52, -2.35],
    // 公会二楼悬挑檐托
    [-6.6, 6.45, -3.65], [-4.6, 6.45, -3.65], [-2.6, 6.45, -3.65], [-0.6, 6.45, -3.65], [1.4, 6.45, -3.65],
    // 霁馆门楼挑檐托
    [13.45, 3.38, -4.45], [16.15, 3.38, -4.45],
    // 肉饼摊木柱顶托
    [2.35, 2.98, -3.35], [6.05, 2.98, -3.35],
  ];
  buildInstanced(new THREE.BoxGeometry(0.18, 0.34, 0.42), camphorTimberMat, corbelCoords, (o, c) => {
    o.position.set(c[0], c[1], c[2]);
    o.rotation.x = 0.32;
  });

  // 3. 木拱桥水下青石桥墩台 + 湿润青石防滑踏阶刻边（InstancedMesh 顺桥拱曲线铺设）
  const bridgeAbutGeo = tracker.geo(new THREE.BoxGeometry(3.38, 0.96, 1.05));
  const bridgeAbutCapGeo = tracker.geo(new THREE.BoxGeometry(3.54, 0.14, 1.18));
  [2.95, 9.55].forEach((bz) => {
    const body = new THREE.Mesh(bridgeAbutGeo, wetStoneMat);
    body.position.set(0, -0.58, bz);
    body.receiveShadow = true;
    const cap = new THREE.Mesh(bridgeAbutCapGeo, bluestoneMat);
    cap.position.set(0, -0.05, bz);
    cap.receiveShadow = true;
    group.add(body, cap);
  });

  // 桥面 14 条湿石防滑防磨刻边踏条（精准贴合木桥弧线 y = -0.06 + sin(t*PI)*1.05）
  const bridgeTreads = [];
  for (let i = 0; i < 14; i++) {
    const t = 0.08 + (i / 13) * 0.84;
    const tz = 6.25 + (t - 0.5) * 7.15;
    const ty = -0.06 + Math.sin(t * Math.PI) * 1.05 + 0.055;
    const slope = Math.cos(t * Math.PI) * (1.05 * Math.PI / 7.15);
    bridgeTreads.push({ x: 0, y: ty, z: tz, rx: -Math.atan(slope) });
  }
  buildInstanced(new THREE.BoxGeometry(2.58, 0.04, 0.14), wetStoneMat, bridgeTreads, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.x = it.rx;
  });

  // 放船青石埠踏步防滑刻边与水际浸湿石面
  for (let s = 0; s < 3; s++) {
    const nosing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.045, 0.12)), wetStoneMat);
    nosing.position.set(2.55, 0.075 - s * 0.20, 3.38 + s * 0.42);
    group.add(nosing);
  }

  // 4. 水际湿石浸润带与柔润青苔护坡（沿南北溪岸驳墙水面线铺设，彻底替代原低模十二面体苔块）
  const waterLineStrips = [
    // 北岸西段与东段湿石浸润带（避开木桥与放船石埠开口）
    { x: -20.0, y: -0.26, z: 3.41, w: 36.2, h: 0.34, mat: wetStoneMat },
    { x: 20.9,  y: -0.26, z: 3.41, w: 34.2, h: 0.34, mat: wetStoneMat },
    { x: -20.0, y: -0.35, z: 3.43, w: 35.8, h: 0.16, mat: mossBeltMat },
    { x: 20.9,  y: -0.35, z: 3.43, w: 33.8, h: 0.16, mat: mossBeltMat },
    // 南岸驳墙湿石浸润带与水苔线
    { x: 0,     y: -0.26, z: 9.19, w: 77.6, h: 0.34, mat: wetStoneMat },
    { x: 0,     y: -0.36, z: 9.17, w: 77.2, h: 0.16, mat: mossBeltMat },
  ];
  for (let i = 0; i < waterLineStrips.length; i++) {
    const ws = waterLineStrips[i];
    const strip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ws.w, ws.h, 0.06)), ws.mat);
    strip.position.set(ws.x, ws.y, ws.z);
    group.add(strip);
  }

  // 5. 屋檐与桥头蓝染布幔、暖金町市招幌与节庆旗饰（H.createDrapedFabricBanner，严避所有牌匾）
  const bannerConfigs = [
    // 镇口木石界牌坊双侧蓝染迎风幌
    { x: -19.22, y: 4.55, z: -1.55, ry: Math.PI * 0.5, w: 0.68, h: 1.92, p: '#20446e', a: '#e8c272', emblem: 'fleur', fringe: true },
    { x: -19.22, y: 4.55, z: 2.05,  ry: Math.PI * 0.5, w: 0.68, h: 1.92, p: '#20446e', a: '#e8c272', emblem: 'fleur', fringe: true },
    // 澄岚杂货铺外檐双侧蓝染布幌
    { x: -13.78, y: 4.48, z: -3.54, ry: 0, w: 0.66, h: 1.88, p: '#1f4368', a: '#f2e4c4', emblem: 'fleur', fringe: true },
    { x: -7.82,  y: 4.48, z: -3.54, ry: 0, w: 0.66, h: 1.88, p: '#1f4368', a: '#f2e4c4', emblem: 'fleur', fringe: true },
    // 澄岚冒险者公会双翼暖金琥珀徽旗（避开中央公会大匾）
    { x: -6.48,  y: 5.55, z: -3.55, ry: 0, w: 0.82, h: 2.38, p: '#b06422', a: '#fde68a', emblem: 'crest', fringe: true },
    { x: 1.28,   y: 5.55, z: -3.55, ry: 0, w: 0.82, h: 2.38, p: '#b06422', a: '#fde68a', emblem: 'crest', fringe: true },
    // 霁馆竹院门楼双侧靛青素雅垂幔
    { x: 12.45,  y: 3.12, z: -4.40, ry: 0, w: 0.64, h: 1.72, p: '#234a66', a: '#cfe8f8', emblem: 'crystal', fringe: true },
    { x: 17.15,  y: 3.12, z: -4.40, ry: 0, w: 0.64, h: 1.72, p: '#234a66', a: '#cfe8f8', emblem: 'crystal', fringe: true },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bc.w,
      height: bc.h,
      primaryColor: bc.p,
      accentColor: bc.a,
      emblem: bc.emblem,
      swallowtail: true,
      fringe: bc.fringe,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.92 });
  }

  // 桥头东西外缘独立樟木节庆招幌旗杆（坐落北岸压顶外侧，绝不阻挡木桥、灯笼与放船石埠）
  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 3.65, 8));
  const poleBaseGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.24, 0.28));
  const poleFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.08, 0));
  [
    { x: -2.42, z: 3.04, p: '#b4532a', a: '#fde68a', emblem: 'fleur' },
    { x: 4.02,  z: 3.04, p: '#1f4d6d', a: '#f6d88a', emblem: 'crystal' },
  ].forEach((bp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(bp.x, 0.12, bp.z);
    const pole = new THREE.Mesh(poleGeo, camphorTimberMat);
    pole.position.y = 1.82;
    const base = new THREE.Mesh(poleBaseGeo, bluestoneMat);
    base.position.y = 0.12;
    const tip = new THREE.Mesh(poleFinialGeo, brassMat);
    tip.position.y = 3.70;
    pg.add(pole, base, tip);

    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.60,
      height: 1.65,
      primaryColor: bp.p,
      accentColor: bp.a,
      emblem: bp.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(0, 3.38, 0.12);
    pg.add(b);
    group.add(pg);
    bannerAnimators.push({ banner: b, phase: 9.2 + idx * 1.4 });
  });

  /* ==========================================================================
   * 【R4】湿石街面有机倒影洼（H.createWetPuddleMirror）与全场景接触阴影扎根
   *  注：mainStreet 顶面精确为 y = +0.010！因此水洼统一抬至 y = 0.026，接触阴影统一抬至 y = 0.020，零穿模零 Z-fighting！
   * ========================================================================== */

  // 1. 4 处高反光有机溪雾湿石倒影洼（严避全部 5 处出口、木桥中心线与全部交互符印）
  const puddleConfigs = [
    { x: -4.85, z: -0.45, rx: 1.52, rz: 0.84, col: 0x86b2bf, baseOp: 0.72, seed: 31 },
    { x: 2.35,  z: 0.42,  rx: 1.48, rz: 0.80, col: 0x90b8c0, baseOp: 0.74, seed: 47 },
    { x: -11.45, z: 0.68, rx: 1.62, rz: 0.86, col: 0x82acb8, baseOp: 0.68, seed: 63 },
    { x: 11.85, z: 0.55,  rx: 1.56, rz: 0.84, col: 0x88b4be, baseOp: 0.70, seed: 79 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.026, // 严格高于 mainStreet 顶面 0.010（dampRim 位于 0.023）
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. 全场景柱脚、灯柱、屋檐立柱、摊位木架、古井、古樟、桥头柱与长椅接触阴影贴花
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x121922,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const streetShY = 0.020; // mainStreet 顶面 y = 0.010 之上
  const groundShY = -0.036; // baseGround 草坡顶面 y = -0.05 之上

  // 镇口牌坊双石墩
  addShadow(-19.4, streetShY, -1.85, 1.35, 1.35, 0.44, 'rect');
  addShadow(-19.4, streetShY, 2.35, 1.35, 1.35, 0.44, 'rect');
  // 澄岚杂货铺 4 根门廊立柱与货箱篮筐
  [-13.6, -11.7, -9.9, -8.0].forEach((px) => addShadow(px, streetShY, -2.35, 0.72, 0.72, 0.36, 'oval'));
  addShadow(-12.5, streetShY, -3.02, 2.1, 1.05, 0.38, 'rect');
  addShadow(-9.2, streetShY, -3.02, 2.1, 1.05, 0.38, 'rect');
  // 樟木老井圆石基座
  addShadow(-7.0, groundShY, -3.6, 3.65, 3.65, 0.44, 'oval');
  // 冒险者公会门廊石阶、委托栏与橡木酒桶
  addShadow(-2.6, groundShY, -3.55, 3.85, 1.75, 0.42, 'rect');
  addShadow(0.25, streetShY, -3.12, 1.85, 0.85, 0.38, 'rect');
  addShadow(-5.75, groundShY, -5.6, 1.85, 1.15, 0.40, 'oval');
  addShadow(-14.2, groundShY, -3.9, 1.05, 1.05, 0.36, 'oval');
  // 热气肉饼摊 4 木柱与石砖烤炉案台
  addShadow(4.2, groundShY, -4.15, 4.35, 2.45, 0.44, 'rect');
  // 古樟树石环广场
  addShadow(9.8, groundShY, -4.6, 4.95, 4.95, 0.44, 'oval');
  // 霁馆门楼双柱与院墙脚
  addShadow(13.45, groundShY, -4.6, 0.95, 0.95, 0.40, 'rect');
  addShadow(16.15, groundShY, -4.6, 0.95, 0.95, 0.40, 'rect');
  // 北林闸口双门柱
  addShadow(20.4, streetShY, -1.6, 1.05, 1.05, 0.40, 'oval');
  addShadow(20.4, streetShY, 0.7, 1.05, 1.05, 0.40, 'oval');
  // 桥头 4 盏和纸灯笼柱（北岸在主街上，南岸在南堤上）
  addShadow(-1.6, streetShY, 2.75, 1.05, 1.05, 0.42, 'rect');
  addShadow(1.6, streetShY, 2.75, 1.05, 1.05, 0.42, 'rect');
  addShadow(-1.6, 0.11, 9.45, 1.05, 1.05, 0.38, 'rect');
  addShadow(1.6, 0.11, 9.45, 1.05, 1.05, 0.38, 'rect');
  // 既有 3 盏铁艺路灯 + 2 盏萤尾羊小径石灯笼
  [[-15.2, -2.9], [-5.2, -3.1], [7.2, -3.1]].forEach(([lx, lz]) => addShadow(lx, streetShY, lz, 0.96, 0.96, 0.38, 'oval'));
  [[17.2, 2.55], [19.4, 2.85]].forEach(([lx, lz]) => addShadow(lx, streetShY, lz, 1.02, 1.02, 0.38, 'oval'));
  // 既有 2 座长木凳 + 晾晒木架 + 4 组街边花箱
  addShadow(9.8, streetShY, -2.6, 2.35, 1.10, 0.38, 'rect');
  addShadow(-14.6, streetShY, 2.35, 2.25, 1.06, 0.38, 'rect');
  addShadow(-10.2, streetShY, 2.55, 2.35, 0.88, 0.36, 'rect');
  [[-12.6, -2.9], [-0.4, -3.1], [6.2, -3.05], [12.8, -3.1]].forEach(([fx, fz]) => {
    addShadow(fx, streetShY, fz, 1.48, 0.80, 0.38, 'rect');
  });

  /* ==========================================================================
   * 【R7】暮色斜穿桥巷与清溪水面的暖金水汽光尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 清溪木桥与放流草叶船水面暖金水汽微尘
    {
      x: 0.4, y: 3.10, z: 4.45, rz: -0.22,
      opts: { count: 82, width: 9.8, height: 5.4, depth: 5.2, colors: [0xffe0a3, 0xffca78, 0xfff5dc, 0xaee8cc], size: 21, opacity: 0.64, speed: 0.30, seed: 821 },
    },
    // 公会与肉饼摊溪街斜照暮色暖尘
    {
      x: 2.2, y: 2.95, z: -1.65, rz: -0.26,
      opts: { count: 64, width: 8.6, height: 4.8, depth: 4.0, colors: [0xffe4aa, 0xffc876, 0xfff7e4, 0xd4efe0], size: 20, opacity: 0.60, speed: 0.28, seed: 822 },
    },
    // 镇东古樟广场穿叶暖阳微尘
    {
      x: 9.6, y: 3.35, z: -2.10, rz: -0.24,
      opts: { count: 56, width: 7.2, height: 5.0, depth: 4.2, colors: [0xffe29c, 0xfff4d6, 0xb8ebd0, 0xffcb7a], size: 20, opacity: 0.58, speed: 0.26, seed: 823 },
    },
    // 镇西杂货铺与老井水雾光尘
    {
      x: -9.8, y: 2.85, z: -1.45, rz: -0.20,
      opts: { count: 52, width: 7.6, height: 4.6, depth: 3.8, colors: [0xffe3ab, 0xfff4dc, 0xb4e4d6, 0xffc87c], size: 19, opacity: 0.56, speed: 0.26, seed: 824 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 实时动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景水岸拱角挂灯暖杏微颤
    sconceWarmMat.emissiveIntensity = 0.55 + dusk * 0.62 + night * 0.95 + lightning * 0.65
      + Math.sin(elapsed * 2.6) * 0.08;

    // 2. 前景垂柳/枫枝与灌丛随风柔和摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.014 + wind * 0.030;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.12 + wind * 1.32) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.82 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 蓝染布幔与节庆招幌随风摆动
    const bannerStrength = 0.42 + wind * 1.45;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处湿石倒影水洼：联动雨势与主角踏水波纹
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.90, pe.baseOp * (0.64 + rain * 0.48));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 暮色水汽微光尘与拱框更新
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
    for (let i = 0; i < archAnimators.length; i++) {
      archAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedCrudeObjects.length; i++) {
      try {
        maskedCrudeObjects[i].obj.visible = maskedCrudeObjects[i].prevVisible;
      } catch (_) {}
    }
    maskedCrudeObjects.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    archAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
