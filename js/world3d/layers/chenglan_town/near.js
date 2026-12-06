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

  // 安全纹理克隆工具（仅注册至 tracker，绝不修改或误销毁 worldTex 共享贴图）
  function cloneNearTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }
  function scaleBoxUvsNear(geo, sx, sy, sz, tileU = 1.6, tileV = 1.2) {
    const uv = geo.attributes.uv;
    const norm = geo.attributes.normal;
    if (!uv || !norm) return geo;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (ny > 0.5) uv.setXY(i, u * (sx / tileU), v * (sz / tileV));
      else if (nx > 0.5) uv.setXY(i, u * (sz / tileU), v * (sy / tileV));
      else uv.setXY(i, u * (sx / tileU), v * (sy / tileV));
    }
    uv.needsUpdate = true;
    return geo;
  }

  // 共享 PBR 凹凸、法线与粗糙度贴图（严禁直接将原共享贴图放入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const normAshlar = (worldTex && worldTex.normals && worldTex.normals.ashlar) || null;
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughWalnut = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const roughCobble = (worldTex && worldTex.roughness && worldTex.roughness.cobble) || null;
  const normCobble = (worldTex && worldTex.normals && worldTex.normals.cobble) || null;

  const porcelainStoneMap = worldTex && typeof worldTex.stoneWall === 'function' ? cloneNearTex(worldTex.stoneWall('porcelain'), 1, 1) : null;
  const warmStoneMap = worldTex && typeof worldTex.stoneWall === 'function' ? cloneNearTex(worldTex.stoneWall('warm'), 1, 1) : null;
  const darkStoneMap = worldTex && typeof worldTex.stoneWall === 'function' ? cloneNearTex(worldTex.stoneWall('dark'), 1, 1) : null;
  const ashlarNorm1 = cloneNearTex(normAshlar, 1, 1);
  const ashlarRough1 = cloneNearTex(roughAshlar, 1, 1);
  const cobbleNorm1 = cloneNearTex(normCobble || normAshlar, 1, 1);
  const cobbleRough1 = cloneNearTex(roughCobble || roughAshlar, 1, 1);

  // P1-4：温润江南西幻灰岩/湿石驳岸全通道 PBR 材质（哑光粗粒干石 0.76–0.94 vs 湿石驳岸 0.48–0.68，彻底告别纯色灰塑料！）
  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cbd4,
    ...(porcelainStoneMap ? { map: porcelainStoneMap } : {}),
    ...(ashlarNorm1 ? { normalMap: ashlarNorm1, normalScale: new THREE.Vector2(0.94, 0.94) } : { bumpMap: bumpAshlar, bumpScale: 0.030 }),
    roughnessMap: ashlarRough1 || roughAshlar,
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const wetStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa7b3bc,
    ...(darkStoneMap ? { map: darkStoneMap } : {}),
    ...(ashlarNorm1 ? { normalMap: ashlarNorm1, normalScale: new THREE.Vector2(1.04, 1.04) } : { bumpMap: bumpCobble || bumpAshlar, bumpScale: 0.036 }),
    roughnessMap: cobbleRough1 || roughCobble || roughAshlar,
    roughness: 0.68,
    metalness: 0.05,
    envMapIntensity: 0.34,
  }));

  // 挂接 3A 物理毛细湿岸着色器至木桥墩石基、墩帽与下水石阶刻边（高处护栏柱础 y>=0.19 自动保持干爽）
  if (typeof H.applyWetShoreShader === 'function') {
    const nearWetOpts = {
      waterY: -0.42,
      above: 0.42,
      below: 0.28,
      darken: 0.46,
      wetRoughness: 0.16,
      mossColor: 0x26443d,
      mossStrength: 0.22,
      noiseAmp: 0.085,
      noiseFreq: 0.72,
    };
    H.applyWetShoreShader(wetStoneMat, Object.assign({ cacheTag: 'chenglan_near_pier' }, nearWetOpts));
    H.applyWetShoreShader(bluestoneMat, Object.assign({ cacheTag: 'chenglan_near_cap' }, nearWetOpts));
  }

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

  const warmLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xddd1be,
    ...(warmStoneMap ? { map: warmStoneMap } : {}),
    ...(ashlarNorm1 ? { normalMap: ashlarNorm1, normalScale: new THREE.Vector2(0.92, 0.92) } : { bumpMap: bumpAshlar, bumpScale: 0.030 }),
    roughnessMap: ashlarRough1 || roughAshlar,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const deepStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2b5a2,
    ...(warmStoneMap ? { map: warmStoneMap } : {}),
    ...(ashlarNorm1 ? { normalMap: ashlarNorm1, normalScale: new THREE.Vector2(0.98, 0.98) } : { bumpMap: bumpAshlar, bumpScale: 0.034 }),
    roughnessMap: ashlarRough1 || roughAshlar,
    roughness: 0.96,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const mortarShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x221f1b,
    roughness: 0.98,
    metalness: 0.01,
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
   * 【R2】统一滨水驳岸矮木栏杆（严禁前景白石半拱门挡船、严禁四套资产叠穿！）
   *   - 唯一干净的樟木矮护栏精准坐落北岸倒角花岗石压顶中线（z = 3.14, y = 0.19），
   *     总高仅 0.74m（扶手顶 y = 0.90），通透露出清溪、泊岸帆船与漂流草叶小船！
   *   - 南岸保持整洁条石压顶 + 自然垂柳水草，零阻挡前景视野的石墩或孤立石拱！
   * ========================================================================== */
  const railZ = 3.14; // 精准居中于北岸花岗石压顶 capL / capR 中线
  const railBaseY = 0.19; // 北岸压顶石顶面高程
  const northRailBays = [
    [-18.5, -15.35],
    [-13.05, -8.35],
    [-6.35, -2.75],
    [4.25, 7.40],
    [9.50, 13.65],
    [15.85, 17.8],
  ];

  const railBeamList = [];
  const railPostList = [];
  const railCollarList = [];
  const railSpindleList = [];

  for (let b = 0; b < northRailBays.length; b++) {
    const [x0, x1] = northRailBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 倒角樟木顶扶手 + 细下横枨（通透低矮，完整露出水面与浮舟）
    railBeamList.push({ x: mid, y: railBaseY + 0.67, z: railZ, sx: len + 0.12, sy: 0.072, sz: 0.115 });
    railBeamList.push({ x: mid, y: railBaseY + 0.16, z: railZ, sx: len, sy: 0.048, sz: 0.072 });

    // 均匀分节樟木立柱 + 矮青石柱础（每 2.4m 一柱，清爽利落）
    const spans = Math.max(1, Math.round(len / 2.45));
    for (let s = 0; s <= spans; s++) {
      const px = x0 + (s / spans) * len;
      railPostList.push({ x: px, y: railBaseY + 0.36, z: railZ });
      railCollarList.push({ x: px, y: railBaseY + 0.06, z: railZ });
    }

    // 细雅竖木棂条（严密咬合在上下横枨之间，绝不刺穿顶扶手！）
    const count = Math.max(4, Math.round(len / 0.42));
    const step = (len - 0.28) / Math.max(1, count - 1);
    for (let i = 0; i < count; i++) {
      const px = x0 + 0.14 + i * step;
      railSpindleList.push({ x: px, y: railBaseY + 0.415, z: railZ });
    }
  }

  // Ultra-3A 精雕北岸护栏：斜面倒角石柱础 + 雕花木柱帽 + 香槟鎏金黄铜顶珠（全走 InstancedMesh 零额外 DrawCall！）
  const railPlinthGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.118, 0.045),
    new THREE.Vector2(0.102, 0.078),
    new THREE.Vector2(0.088, 0.135),
    new THREE.Vector2(0.002, 0.145),
  ], 8);
  railPlinthGeo.rotateY(Math.PI / 8);
  const railCapGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.096, 0.025),
    new THREE.Vector2(0.072, 0.055),
    new THREE.Vector2(0.002, 0.068),
  ], 8);
  railCapGeo.rotateY(Math.PI / 8);
  const railFinialGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.024, 0.018),
    new THREE.Vector2(0.040, 0.044),
    new THREE.Vector2(0.034, 0.068),
    new THREE.Vector2(0.002, 0.088),
  ], 10);

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), camphorTimberMat, railBeamList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.BoxGeometry(0.12, 0.72, 0.12), camphorTimberMat, railPostList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(railPlinthGeo, bluestoneMat, railCollarList, (o, it) => {
    o.position.set(it.x, it.y - 0.06, it.z);
  });
  buildInstanced(railCapGeo, camphorTimberMat, railPostList, (o, it) => {
    o.position.set(it.x, it.y + 0.36, it.z);
  });
  buildInstanced(railFinialGeo, brassMat, railPostList, (o, it) => {
    o.position.set(it.x, it.y + 0.425, it.z);
  });
  buildInstanced(new THREE.BoxGeometry(0.042, 0.46, 0.042), warmCedarMat, railSpindleList, (o, it) => {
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
    vineScaleY = 1.0,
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
      color: canopyStyleA === 'birch' ? 0xe4f7d8 : (canopyStyleA === 'mapleRed' ? 0xffa088 : 0xffebd6),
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
      color: canopyStyleB === 'mapleRed' ? 0xff9a82 : 0xdcf4d2,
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
      height: 2.25 * vineScaleY,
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
      height: 1.92 * vineScaleY,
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

  // 主画面左上角轻柔垂枝框景（经 FOV 35.5° 与 39° 双视锥校准：绯红秋枫 + 冰紫垂藤于左上角自然垂露，根部严格藏于视锥外绝不露断根、不遮挡中央公会/木桥/主角！）
  addOverhangingWillowMapleCorner({
    rootX: -6.55,
    rootY: 5.95,
    rootZ: 7.45,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'birch',
    vineStyleA: 'wisteria',
    vineStyleB: 'ivy',
    seedBase: 811,
    reach: 3.55,
    vineScaleY: 0.58,
  });
  addOverhangingWillowMapleCorner({
    rootX: 7.95,
    rootY: 6.95,
    rootZ: 6.25,
    dirSign: -1,
    canopyStyleA: 'wisteria',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 911,
    reach: 2.38,
  });

  // 街区东西端远翼垂柳入镜角
  addOverhangingWillowMapleCorner({
    rootX: -23.4,
    rootY: 7.45,
    rootZ: 9.85,
    dirSign: 1,
    canopyStyleA: 'birch',
    canopyStyleB: 'oak',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 1011,
    reach: 2.45,
  });
  addOverhangingWillowMapleCorner({
    rootX: 23.6,
    rootY: 7.45,
    rootZ: 9.85,
    dirSign: -1,
    canopyStyleA: 'oak',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 1111,
    reach: 2.45,
  });

  /* ==========================================================================
   * 【R3】中景溪街立面、木桥桥腹与湿石阶解积木化
   * ========================================================================== */

  // 1. 杂货铺门窗与霁馆巷口精雕斜角石拱门窗框（公会门窗改由下方单一楔形拱石分段承接，100% 消灭拱窗双层套娃！）
  const facadeArches = [
    // (a) 澄岚杂货铺底层三连精雕石拱套（拱顶严格收于 y <= 2.62，彻底避让二楼窗台 y=2.98、托木与百叶窗，零穿模！）
    {
      x: -10.80, y: 0.02, z: -3.76, ry: 0,
      opts: { width: 1.48, height: 2.46, frameWidth: 0.14, depth: 0.22, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xc2b6a4, accentColor: 0xdcb464 },
    },
    {
      x: -12.65, y: 0.02, z: -3.76, ry: 0,
      opts: { width: 1.38, height: 2.60, frameWidth: 0.14, depth: 0.20, springRatio: 0.78, tracery: false, pillarBases: false, color: 0xd2c6b4, accentColor: 0xdcb464 },
    },
    {
      x: -8.95, y: 0.02, z: -3.76, ry: 0,
      opts: { width: 1.38, height: 2.60, frameWidth: 0.14, depth: 0.20, springRatio: 0.78, tracery: false, pillarBases: false, color: 0xd2c6b4, accentColor: 0xdcb464 },
    },
    // (e) 霁馆木栅竹巷门楼石木券门（精准收于「霁馆」竹韵木匾 y = 3.15 下沿）
    {
      x: 14.8, y: 0.02, z: -4.58, ry: 0,
      opts: { width: 2.34, height: 2.74, frameWidth: 0.20, depth: 0.28, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xc6beb2, accentColor: 0x93c5fd },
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

  // 1b. 为公会主石拱门与二楼三扇拱窗加装真实 3D 楔形拱石分段（Voussoirs + 梯形拱心石 + 深灰石缝）
  function addSegmentedArchVoussoirs(cx, baseY, cz, innerHalfW, springY, apexY, count = 11, stoneDepth = 0.28, blockThick = 0.24) {
    const vg = new THREE.Group();
    vg.position.set(cx, baseY, cz);
    const midIdx = Math.floor(count / 2);
    const rise = Math.max(0.35, apexY - springY);
    const radX = innerHalfW + blockThick * 0.56;
    const radY = rise + blockThick * 0.30;

    // 拱门两侧垂直块石门柱分段（交替长短块石）
    const jambRows = Math.max(3, Math.floor((springY - 0.16) / 0.34));
    const rowH = (springY - 0.16) / jambRows;
    for (const side of [-1, 1]) {
      for (let r = 0; r < jambRows; r++) {
        const bw = r % 2 === 0 ? blockThick * 1.18 : blockThick * 0.96;
        const jStone = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(bw, rowH - 0.022, stoneDepth)),
          r % 2 === 0 ? warmLimestoneMat : deepStoneMat
        );
        jStone.position.set(side * (innerHalfW + bw * 0.5), 0.16 + (r + 0.5) * rowH, 0.04);
        jStone.castShadow = true;
        jStone.receiveShadow = true;
        vg.add(jStone);
      }
    }

    // 放射状楔形拱石分段（带微错层厚薄与突出拱心石 Keystone）
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const ang = Math.PI * (1.0 - t); // 左(PI) -> 顶(PI/2) -> 右(0)
      const px = Math.cos(ang) * radX;
      const py = springY + Math.sin(ang) * radY;
      const isKey = i === midIdx;

      const vW = (Math.PI * radX / count) * (isKey ? 1.14 : 0.88);
      const vH = isKey ? blockThick * 1.34 : blockThick * (i % 2 === 0 ? 1.06 : 0.94);
      const vD = isKey ? stoneDepth + 0.09 : stoneDepth + (i % 2 === 0 ? 0.035 : 0.01);

      // 真实梯形楔块截面
      const topW = vW * (isKey ? 0.64 : 0.58);
      const botW = vW * 0.42;
      const wShape = new THREE.Shape();
      wShape.moveTo(-botW, -vH * 0.5);
      wShape.lineTo(botW, -vH * 0.5);
      wShape.lineTo(topW, vH * 0.5);
      wShape.lineTo(-topW, vH * 0.5);
      wShape.closePath();
      const wGeo = tracker.geo(new THREE.ExtrudeGeometry(wShape, {
        depth: vD,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 2,
      }));
      wGeo.translate(0, 0, -vD * 0.5);

      const vMesh = new THREE.Mesh(wGeo, isKey ? warmLimestoneMat : (i % 2 === 0 ? warmLimestoneMat : deepStoneMat));
      vMesh.position.set(px, py + (isKey ? 0.03 : 0), isKey ? 0.075 : 0.045);
      vMesh.rotation.z = ang - Math.PI * 0.5;
      vMesh.castShadow = true;
      vMesh.receiveShadow = true;
      vg.add(vMesh);

      // 拱石间暗影砂浆刻缝
      if (i < count - 1) {
        const sAng = Math.PI * (1.0 - (i + 1) / count);
        const seam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, blockThick * 0.92, stoneDepth + 0.02)), mortarShadowMat);
        seam.position.set(Math.cos(sAng) * radX, springY + Math.sin(sAng) * radY, 0.035);
        seam.rotation.z = sAng - Math.PI * 0.5;
        vg.add(seam);
      }
    }

    group.add(vg);
  }

  // 公会主石拱门单一平滑 13 块楔形拱石分段 + 拱心石（严密贴合圆拱木门，拱顶止于 y=3.14 彻底让开招牌底沿 y=3.29）
  addSegmentedArchVoussoirs(-2.6, 0.22, -3.82, 1.13, 1.70, 2.66, 13, 0.32, 0.22);
  // 公会一楼左右拱窗各配单一 9 块楔形拱石分段（零双层套娃）
  [-5.4, 0.2].forEach((wx) => {
    addSegmentedArchVoussoirs(wx, 1.18, -3.86, 0.63, 0.83, 1.40, 9, 0.22, 0.16);
  });
  // 公会二楼三扇拱窗（上移至 y=5.42）各配单一 9 块精致楔形拱石分段（零双层套娃，零触碰招牌顶檐）
  [-5.4, -2.6, 0.2].forEach((wx) => {
    addSegmentedArchVoussoirs(wx, 4.72, -3.66, 0.67, 0.87, 1.46, 9, 0.20, 0.15);
  });

  // 2. 溪街两岸屋檐雕花樟木檐托（InstancedMesh 批处理，移除旧肉饼摊独立檐托避免冲突）
  const corbelCoords = [
    // 杂货铺门廊柱顶檐托
    [-13.6, 2.52, -2.35], [-11.7, 2.52, -2.35], [-9.9, 2.52, -2.35], [-8.0, 2.52, -2.35],
    // 公会二楼悬挑檐托
    [-6.6, 6.45, -3.65], [-4.6, 6.45, -3.65], [-2.6, 6.45, -3.65], [-0.6, 6.45, -3.65], [1.4, 6.45, -3.65],
    // 霁馆门楼挑檐托
    [13.45, 3.38, -4.45], [16.15, 3.38, -4.45],
  ];
  buildInstanced(new THREE.BoxGeometry(0.18, 0.34, 0.42), camphorTimberMat, corbelCoords, (o, c) => {
    o.position.set(c[0], c[1], c[2]);
    o.rotation.x = 0.32;
  });

  // 3. 木拱桥水下青石桥墩台 + 放船灰岩埠踏步防滑刻边（全部挂世界米制 PBR UV）
  const bridgeAbutGeo = scaleBoxUvsNear(tracker.geo(new THREE.BoxGeometry(3.38, 0.96, 1.05)), 3.38, 0.96, 1.05, 1.6, 1.0);
  const bridgeAbutCapGeo = scaleBoxUvsNear(tracker.geo(new THREE.BoxGeometry(3.54, 0.14, 1.18)), 3.54, 0.14, 1.18, 1.6, 1.0);
  [2.95, 9.55].forEach((bz) => {
    const body = new THREE.Mesh(bridgeAbutGeo, wetStoneMat);
    body.position.set(0, -0.58, bz);
    body.receiveShadow = true;
    const cap = new THREE.Mesh(bridgeAbutCapGeo, bluestoneMat);
    cap.position.set(0, -0.05, bz);
    cap.receiveShadow = true;
    group.add(body, cap);
  });

  // 放船青石埠踏步防滑刻边与水际浸湿石面（世界米制 UV）
  const nosingGeo = scaleBoxUvsNear(tracker.geo(new THREE.BoxGeometry(2.24, 0.045, 0.12)), 2.24, 0.045, 0.12, 1.2, 0.6);
  for (let s = 0; s < 3; s++) {
    const nosing = new THREE.Mesh(nosingGeo, wetStoneMat);
    nosing.position.set(2.55, 0.075 - s * 0.20, 3.38 + s * 0.42);
    nosing.receiveShadow = true;
    group.add(nosing);
  }

  // 4. （已彻底移除水线笔直 BoxGeometry 拼接的直尺湿石条与绿苔条 waterLineStrips，改由 H.applyWetShoreShader 呈现自然有机破边湿岸与水膜反光）

  // 5. 屋檐与桥头蓝染布幔、暖金町市招幌与节庆旗饰（激活 GPT 定制 1:2 澄岚镇旗，严配纵横比零竖向拉伸！）
  function resolveNearArtTex(key) {
    if (key && worldTex) {
      const t = typeof worldTex.heraldryTexture === 'function'
        ? worldTex.heraldryTexture(key)
        : (typeof worldTex.artTexture === 'function' ? worldTex.artTexture(key) : null);
      if (t && t.userData && t.userData.url) return t;
    }
    return null;
  }

  const bannerConfigs = [
    // 镇口木石界牌坊主梁外翼双侧迎风幌（锚固于 gateBeamMain 东面 x=-19.21, y=4.75，彻底错开双立柱 z=-1.85/+2.35 与壁灯 0–1！）
    { x: -19.09, y: 4.73, z: -2.46, ry: Math.PI * 0.5, w: 0.52, h: 1.24, p: '#20446e', a: '#e8c272', emblem: 'fleur', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    { x: -19.09, y: 4.73, z:  2.96, ry: Math.PI * 0.5, w: 0.52, h: 1.24, p: '#20446e', a: '#e8c272', emblem: 'fleur', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    // 澄岚杂货铺二层窗间实墙双侧迎风幌（锚固于 grUpper 正面 z=-3.70，零离墙缝、零越墙角、零切百叶窗！）
    { x: -11.20, y: 4.48, z: -3.60, ry: 0, w: 0.50, h: 1.12, p: '#1f4368', a: '#f2e4c4', emblem: 'fleur', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    { x: -10.40, y: 4.48, z: -3.60, ry: 0, w: 0.50, h: 1.12, p: '#1f4368', a: '#f2e4c4', emblem: 'fleur', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    // 澄岚冒险者公会二楼窗间实木立柱竖旗（H.createHeraldicBannerMesh 挂载 banner_chenglan_town，锚固于立柱 z=-3.57，左右距拱石净空 >= 0.21m！）
    { x: -4.00,  y: 6.24, z: -3.44, ry: 0, w: 0.52, h: 1.08, p: '#9e2a2b', a: '#f5d27a', emblem: 'crest', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    { x: -1.20,  y: 6.24, z: -3.44, ry: 0, w: 0.52, h: 1.08, p: '#9e2a2b', a: '#f5d27a', emblem: 'crest', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    // 霁馆竹院门楼两侧院墙实段靛青素雅垂幔（降落锚固于院墙顶横梁 y=1.84, z=-4.49 下沿，零悬空、零切瓦顶与花窗！）
    { x: 12.74,  y: 1.78, z: -4.36, ry: 0, w: 0.48, h: 1.04, p: '#234a66', a: '#cfe8f8', emblem: 'crystal', fringe: true, compactRod: true },
    { x: 16.66,  y: 1.78, z: -4.36, ry: 0, w: 0.48, h: 1.04, p: '#234a66', a: '#cfe8f8', emblem: 'crystal', fringe: true, compactRod: true },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    let b;
    const customArtTex = resolveNearArtTex(bc.artKey);
    if (bc.useHeraldicMesh && typeof H.createHeraldicBannerMesh === 'function') {
      b = H.createHeraldicBannerMesh(tracker, {
        textureKey: bc.artKey,
        width: bc.w,
        height: bc.h,
        hemStyle: 'swallowtail',
        pleats: 2,
        foldDepth: bc.compactRod ? 0.028 : 0.036,
        withRod: !bc.compactRod,
        withFringe: bc.fringe !== false,
        withBrackets: !bc.compactRod,
        anchor: 'top',
      });
    } else {
      b = H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width: bc.w,
        height: bc.h,
        primaryColor: bc.p,
        accentColor: bc.a,
        emblem: bc.emblem,
        swallowtail: true,
        fringe: bc.fringe,
        withRod: !bc.compactRod,
        anchor: 'top',
      });
      if (customArtTex) {
        b.traverse((obj) => {
          if (obj.isMesh && obj.material && obj.material.map && obj.material.side === THREE.DoubleSide) {
            obj.material.map = customArtTex;
            obj.material.needsUpdate = true;
          }
        });
      }
    }
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    if (bc.compactRod) {
      // 紧凑雕花黄铜壁挂杆（总宽 0.66m，左右距拱石净空 >= 0.21m，零穿模）
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, bc.w + 0.14, 10)), brassMat);
      rod.rotation.z = Math.PI * 0.5;
      rod.position.set(0, 0.02, 0);
      const bkt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.08, 0.22)), camphorTimberMat);
      bkt.position.set(0, 0.02, -0.10);
      const knobGeo = tracker.geo(new THREE.SphereGeometry(0.036, 8, 8));
      const kL = new THREE.Mesh(knobGeo, brassMat);
      kL.position.set(-(bc.w * 0.5 + 0.08), 0.02, 0);
      const kR = new THREE.Mesh(knobGeo, brassMat);
      kR.position.set(bc.w * 0.5 + 0.08, 0.02, 0);
      b.add(rod, bkt, kL, kR);
    }
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【R4】湿石街面有机倒影洼（H.createWetPuddleMirror）与全场景接触阴影扎根
   *  注：mainStreet 顶面精确为 y = +0.010！因此水洼统一抬至 y = 0.026，接触阴影统一抬至 y = 0.020，零穿模零 Z-fighting！
   * ========================================================================== */

  // 1. 5 处雨雾驱动湿青石与码头广场倒影洼（晴天彻底隐退，雨雾天自然浮现水光；严避全部出口、出生点、木桥中心线与交互符印）
  const puddleConfigs = [
    { x: -4.85,  z: -0.45, rx: 0.96, rz: 0.50, col: 0x1b2b3c, baseOp: 0.70, seed: 31 },
    { x:  2.35,  z:  0.42, rx: 0.92, rz: 0.48, col: 0x1b2b3c, baseOp: 0.72, seed: 47 },
    { x: -1.65,  z:  1.85, rx: 0.78, rz: 0.40, col: 0x1b2b3c, baseOp: 0.68, seed: 55 },
    { x: -11.45, z:  0.68, rx: 1.04, rz: 0.55, col: 0x1b2b3c, baseOp: 0.66, seed: 63 },
    { x:  11.85, z:  0.55, rx: 0.98, rz: 0.52, col: 0x1b2b3c, baseOp: 0.68, seed: 79 },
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
    puddle.name = `chenglan_rain_puddle_${i}`;
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
    if (puddle.material) puddle.material.opacity = 0;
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
  // 樟木老井圆石基座（同步 Ultra-3A 净空迁位至 -5.85, -2.55）
  addShadow(-5.85, streetShY, -2.55, 3.65, 3.65, 0.34, 'oval');
  // 冒险者公会门廊石阶与橡木酒桶（同步迁至镇西商屋前与杂货铺西侧净空位）
  addShadow(-2.6, groundShY, -3.55, 3.85, 1.75, 0.42, 'rect');
  addShadow(-17.075, groundShY, -4.25, 1.85, 1.10, 0.40, 'oval');
  addShadow(-14.85, groundShY, -4.18, 1.05, 1.05, 0.36, 'oval');
  // 肉饼烤炉铺石砌基座台贴地柔和接触阴影（托住摊体与附建烤炉零浮空）
  addShadow(4.86, groundShY, -4.45, 5.25, 2.85, 0.36, 'rect');
  // 古樟树八角石砌花台（外移至 z=-5.15，清爽不侵街）
  addShadow(9.8, groundShY, -5.15, 3.75, 3.75, 0.44, 'oval');
  // 中左码头金叶白桦树池 (-7.35, 2.34) 与中右码头冰紫树池 (8.42, 2.34) 贴地柔和接触阴影
  addShadow(-7.35, streetShY, 2.34, 1.38, 1.38, 0.38, 'oval');
  addShadow(8.42,  streetShY, 2.34, 1.38, 1.38, 0.38, 'oval');
  // 霁馆门楼双柱与院墙脚
  addShadow(13.45, groundShY, -4.6, 0.95, 0.95, 0.40, 'rect');
  addShadow(16.15, groundShY, -4.6, 0.95, 0.95, 0.40, 'rect');
  // 北林闸口双门柱
  addShadow(20.4, streetShY, -1.6, 1.05, 1.05, 0.40, 'oval');
  addShadow(20.4, streetShY, 0.7, 1.05, 1.05, 0.40, 'oval');
  // 桥头 4 盏外扩低矮铁艺纺锤纸灯笼柱（全部对齐 ±2.15, 3.05 / 9.35，右上灯与左灯严齐 y = 0.205 对称等高！）
  addShadow(-2.15, 0.205, 3.05, 0.86, 0.86, 0.38, 'rect');
  addShadow(2.15, 0.205, 3.05, 0.86, 0.86, 0.38, 'rect');
  addShadow(-2.15, 0.205, 9.35, 0.86, 0.86, 0.36, 'rect');
  addShadow(2.15, 0.205, 9.35, 0.86, 0.86, 0.36, 'rect');
  // 沿街 3 盏铁艺路灯（同步两侧路灯南移至 z = -2.72 脱离北路缘石）+ 2 盏萤尾羊小径石灯笼
  [[-14.6, -2.72], [-3.95, -2.05], [12.6, -2.72]].forEach(([lx, lz]) => {
    addShadow(lx, streetShY, lz, 0.92, 0.92, 0.38, 'oval');
  });
  [[17.35, 2.18], [18.65, 0.95]].forEach(([lx, lz]) => addShadow(lx, streetShY, lz, 1.02, 1.02, 0.38, 'oval'));
  // 2 座长木凳 + 晾晒木架 + 2 组净空街边花箱（同步南移至 [0.75, -2.84] 与 [14.25, -2.84] 彻底脱离北路缘石！）
  addShadow(4.75, streetShY, 1.52, 2.30, 1.08, 0.38, 'rect');
  addShadow(-16.1, streetShY, 2.12, 2.25, 1.06, 0.38, 'rect');
  addShadow(-11.20, streetShY, 2.55, 2.35, 0.88, 0.36, 'rect');
  [[0.75, -2.84], [14.25, -2.84]].forEach(([fx, fz]) => {
    addShadow(fx, streetShY, fz, 1.44, 0.78, 0.38, 'rect');
  });

  // 3. 主角希尔维亚双靴贴地清晰柔和椭圆接触阴影（R9 P2-2：前移 +0.06m 朝向靴尖并微压实双靴核不透明度至 0.54，右靴前掌彻底咬实干燥石板！）
  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.name = 'sylvia_boot_contact_shadow_group';
  playerShadowGroup.position.set(-0.2, 0, 0.8); // 初始精准对齐默认出生点 [-0.2, 0.8]
  const bootShadowTex = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g2 = c.getContext('2d');
    if (!g2) return null;
    g2.clearRect(0, 0, 128, 128);
    // 柔和广域身躯椭圆底影
    g2.save();
    g2.translate(64, 64);
    g2.scale(1.0, 0.62);
    const bodyG = g2.createRadialGradient(0, 0, 6, 0, 0, 58);
    bodyG.addColorStop(0.0, 'rgba(255,255,255,0.86)');
    bodyG.addColorStop(0.45, 'rgba(255,255,255,0.54)');
    bodyG.addColorStop(0.78, 'rgba(255,255,255,0.16)');
    bodyG.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g2.fillStyle = bodyG;
    g2.beginPath();
    g2.arc(0, 0, 58, 0, Math.PI * 2);
    g2.fill();
    g2.restore();
    // 双靴落地扎实锚影（左右靴跟与前掌偏心深核，右靴前掌加压咬实干燥石板）
    [
      { bx: 48, by: 68, r: 23, peak: 1.0 },
      { bx: 80, by: 70, r: 24, peak: 1.0 },
      { bx: 82, by: 76, r: 16, peak: 0.96 },
    ].forEach(({ bx, by, r, peak }) => {
      g2.save();
      g2.translate(bx, by);
      g2.scale(1.0, 0.66);
      const bG = g2.createRadialGradient(0, 0, 2, 0, 0, r);
      bG.addColorStop(0.0, `rgba(255,255,255,${peak})`);
      bG.addColorStop(0.58, 'rgba(255,255,255,0.62)');
      bG.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g2.fillStyle = bG;
      g2.beginPath();
      g2.arc(0, 0, r, 0, Math.PI * 2);
      g2.fill();
      g2.restore();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const playerShadowGeo = tracker.geo(new THREE.PlaneGeometry(1.18, 0.66));
  playerShadowGeo.rotateX(-Math.PI * 0.5);
  const playerShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x181a24,
    ...(bootShadowTex ? { alphaMap: bootShadowTex } : {}),
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const playerBootShadow = new THREE.Mesh(playerShadowGeo, playerShadowMat);
  playerBootShadow.name = 'sylvia_boot_contact_shadow';
  playerBootShadow.position.set(0, 0.018, 0.06); // groundY (0.010) + 0.008，前移 +0.06m 朝向靴尖咬实前掌
  playerBootShadow.renderOrder = 6;
  playerShadowGroup.add(playerBootShadow);
  group.add(playerShadowGroup);

  /* ==========================================================================
   * 【R7】暮色柔边暖金萤火微光点（H.createSunbeamDustMotes，柔和圆润绝非硬棱菱形）
   * ========================================================================== */
  const dustConfigs = [
    // 清溪木桥与草叶船水面暖金低透明微尘柔晕（size 7-9，告别死白硬点）
    {
      x: 0.4, y: 2.60, z: 4.55, rz: -0.16,
      opts: { count: 56, width: 10.6, height: 4.4, depth: 5.0, colors: [0xf4c474, 0xe8a852, 0xf2d28c, 0x9ed4b4], size: 9, opacity: 0.32, speed: 0.22, seed: 821 },
    },
    // 公会与肉饼摊溪街斜照暮色暖金微光
    {
      x: 2.0, y: 2.75, z: -1.65, rz: -0.20,
      opts: { count: 42, width: 8.8, height: 4.2, depth: 3.6, colors: [0xf2c278, 0xe6a650, 0xf0ce8a, 0xa8d4b8], size: 8, opacity: 0.28, speed: 0.20, seed: 822 },
    },
    // 镇东古樟广场穿叶暖金微光
    {
      x: 9.6, y: 3.15, z: -2.20, rz: -0.18,
      opts: { count: 38, width: 7.0, height: 4.4, depth: 3.8, colors: [0xf4c676, 0xe8ad58, 0x9ed4b8, 0xedc882], size: 8, opacity: 0.30, speed: 0.20, seed: 823 },
    },
    // 镇西杂货铺与老井柔暖微光
    {
      x: -9.8, y: 2.65, z: -1.45, rz: -0.16,
      opts: { count: 34, width: 7.4, height: 4.0, depth: 3.4, colors: [0xf2c074, 0xe6a452, 0x9ecdb8, 0xedc682], size: 7, opacity: 0.28, speed: 0.20, seed: 824 },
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

    // 1. 主角双靴接地柔和接触阴影实时跟随（R9 P2-2：前移 +0.06m 且核中心不透明度微增至 0.54，#181a24, renderOrder = 6）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    if (px !== null && pz !== null) {
      playerShadowGroup.position.set(px, 0, pz);
    }
    const shScale = 1.0 - night * 0.10;
    playerShadowMat.opacity = THREE.MathUtils.clamp(0.54 + dusk * 0.02 - night * 0.04, 0.48, 0.58);
    playerBootShadow.scale.set(shScale, 1, shScale);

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
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const isClearWeather = weatherStr === 'clear' || rain <= 0.02;
    const puddleWet = isClearWeather ? 0 : Math.max(0, Math.min(1, rain * 1.15));
    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = !isClearWeather && puddleWet > 0.02;
      if (pe.puddle.visible) {
        pe.puddle.update(elapsed, safeEnv);
      }
      if (pe.puddle.material) {
        pe.puddle.material.opacity = pe.puddle.visible ? Math.min(0.72, pe.baseOp * puddleWet) : 0;
      }
      if (pe.puddle.visible && playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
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
