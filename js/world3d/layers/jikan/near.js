/**
 * js/world3d/layers/jikan/near.js
 * 澄岚镇 · 霁馆剑道庭院（jikan）前景框景与中景木构精修层（R2 / R3 / R4 / R7 / R9 / R10）
 *
 * 严格零 import、零新增 PointLight、不遮挡中央练剑视野及 hero/near/props/far 四机位：
 *   1. R2 电影级前景框景（严格 z > walkBounds.maxZ + 0.6）：
 *      - 左右深胡桃木回廊立柱、雪瓷八角石础、斗拱挑檐角与飞檐雪脊（x = ±5.55 & ±14.2）
 *      - 上角横斜探入的寒梅暗香虬曲花枝（TubeGeometry + H.createLayeredFoliageCluster cherry/rose/frostBloom）
 *   2. R3 中景剑馆木构立面解积木化：
 *      - 堂前神龛与 4 处门廊斜角木石拱框（H.createExtrudedGothicArch + walnut/ashlar PBR 凹凸与粗糙度）
 *      - 前后廊柱雕花斗托、石础鎏金箍与后檐细密木格栅栏间（InstancedMesh）
 *      - 素雅靛蓝/月白霁馆门帘与剑道垂幔（H.createDrapedFabricBanner，随院风轻荡）
 *   3. R4 缘侧木阶、雪庭薄水倒影镜面与全场景接触光影扎根：
 *      - 前廊宽木阶与雪瓷石踏步、3 处融雪清冽水洼倒影镜面（H.createWetPuddleMirror）
 *      - 全部既有柱础、神龛、剑架、乌木剑枕、护具架、地炉、茶桌、水缸、浴桶、鞋台与石灯笼接触阴影
 *   4. R7 穿廊斜射清雪暖金体积光尘（H.createSunbeamDustMotes，零每帧 GC）
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'jikan_layer_near';

  const walkBounds = (meta && meta.walkBounds) || { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 };
  const fgMinZ = walkBounds.maxZ + 0.6; // 3.40

  // 共享 PBR 凹凸与粗糙度贴图（严禁传入 tracker.tex）
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughWalnut = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;

  function cloneTexRepeat(srcTex, rx, ry) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('dark').map, 1.5, 2.5)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('warm').map, 3.0, 1.0)
    : null;

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6e4d36,
    emissive: new THREE.Color(0x1a1009),
    emissiveIntensity: 0.15,
    map: darkPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.018,
    roughnessMap: roughWalnut,
    roughness: 0.62,
    metalness: 0.04,
  }));

  const honeyCedarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29463,
    map: warmPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.012,
    roughnessMap: roughWalnut,
    roughness: 0.56,
    metalness: 0.03,
  }));

  const bluestoneMap = worldTex && typeof worldTex.stoneWall === 'function'
    ? cloneTexRepeat(worldTex.stoneWall('dark'), 1.8, 0.8)
    : null;

  const bluestoneCheekMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(bluestoneMap ? { map: bluestoneMap } : {}),
    color: 0x8e9cae,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.05,
  }));

  const bluestoneTreadMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(bluestoneMap ? { map: bluestoneMap } : {}),
    color: 0xa4b2c4,
    bumpMap: bumpAshlar,
    bumpScale: 0.020,
    roughnessMap: roughAshlar,
    roughness: 0.72,
    metalness: 0.04,
  }));

  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3ecf7,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.05,
  }));

  const slateTileMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263348,
    bumpMap: bumpAshlar,
    bumpScale: 0.016,
    roughness: 0.72,
    metalness: 0.14,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xedf5ff,
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.28,
    clearcoatRoughness: 0.45,
  }));

  const antiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4ac58,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const plumBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x735240,
    emissive: new THREE.Color(0x1c120d),
    emissiveIntensity: 0.14,
    bumpMap: bumpWalnut,
    bumpScale: 0.024,
    roughness: 0.92,
    metalness: 0.02,
  }));

  const eaveGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(0xffbe62),
    emissiveIntensity: 1.25,
    roughness: 0.24,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];

  /* ==========================================================================
   * 【一】R2 电影级 HD-2D 前景框景（严格位于 z >= fgMinZ + 1.6，中央视锥 100% 留空）
   * ========================================================================== */

  // 1. 深胡桃木回廊角柱 + 雪瓷八角石础 + 斗拱挑檐飞檐角
  function addForegroundCloisterCorner({ x, z, sideSign, rotY, withLanternAccent = true }) {
    const fg = new THREE.Group();
    fg.position.set(x, -0.18, z); // 锚定 frontStoneApron (y = -0.18) 零悬浮
    fg.rotation.y = rotY;

    // 雪瓷八角柱础（下探入石面，杜绝悬空）
    const plinthLow = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.28, 8)),
      porcelainStoneMat
    );
    plinthLow.position.y = 0.10;
    plinthLow.receiveShadow = true;

    const plinthTop = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.40, 0.18, 8)),
      porcelainStoneMat
    );
    plinthTop.position.y = 0.32;

    const brassCollar = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16)),
      antiqueBrassMat
    );
    brassCollar.rotation.x = Math.PI * 0.5;
    brassCollar.position.y = 0.44;

    // 精雕倒角胡桃木主立柱（8 棱倒角柱身，告别生硬方柱与左下角截断扶手红棍）
    const shaft = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.20, 0.22, 5.45, 8)),
      walnutMat
    );
    shaft.position.y = 3.12;
    shaft.rotation.y = Math.PI / 8;
    shaft.castShadow = true;
    fg.add(plinthLow, plinthTop, brassCollar, shaft);

    // 顶部三层叠涩斗拱（Dougong）+ 向内侧微探的古建飞檐角（抬高至 y >= 5.08，释放中央大匾净空）
    const inward = sideSign; // +1 向右（左柱向内），-1 向左（右柱向内）
    const douSpecs = [
      [0, 5.08, 0, 0.54, 0.14, 0.54],
      [inward * 0.18, 5.26, 0, 0.84, 0.13, 0.46],
      [inward * 0.36, 5.44, 0, 1.14, 0.13, 0.42],
    ];
    for (let i = 0; i < douSpecs.length; i++) {
      const [dx, dy, dz, dw, dh, dd] = douSpecs[i];
      const blk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dw, dh, dd)), walnutMat);
      blk.position.set(dx, dy, dz);
      fg.add(blk);
    }

    // 飞檐挑角与檐顶薄雪
    const eaveSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.14, 1.08)), slateTileMat);
    eaveSlope.position.set(inward * 0.36, 5.68, 0.04);
    eaveSlope.rotation.z = inward * 0.16;
    eaveSlope.rotation.x = 0.20;

    const eaveSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.54, 0.07, 0.92)), snowCapMat);
    eaveSnow.position.set(inward * 0.36, 5.78, 0.04);
    eaveSnow.rotation.z = inward * 0.16;
    eaveSnow.rotation.x = 0.20;

    const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 0.07, 0.10)), antiqueBrassMat);
    eaveRidge.position.set(inward * 0.36, 5.82, -0.32);
    eaveRidge.rotation.z = inward * 0.16;
    fg.add(eaveSlope, eaveSnow, eaveRidge);

    // 檐角悬垂暖琥珀小宫灯挂饰（零 PointLight，克制柔和）
    if (withLanternAccent) {
      const lx = inward * 0.92;
      const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 6)), antiqueBrassMat);
      cord.position.set(lx, 5.32, 0.18);
      const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.13, 0.06, 6)), walnutMat);
      cap.position.set(lx, 5.08, 0.18);
      const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.10, 0.26, 6)), eaveGlowMat);
      body.position.set(lx, 4.92, 0.18);
      const bot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.07, 0.05, 6)), walnutMat);
      bot.position.set(lx, 4.76, 0.18);
      fg.add(cord, cap, body, bot);
    }

    // 柱础脚底接触阴影（贴合 frontStoneApron y = 0.012 局部高度）
    const sh = H.createContactShadowDecal(tracker, { w: 1.55, d: 1.55, opacity: 0.44, y: 0.012 });
    fg.add(sh);

    group.add(fg);
  }

  // 主画面左右对称前景廊角（外扩至 x = ±6.35, z = fgMinZ + 2.35，彻底清除左下角横棍并保留电影景深）
  addForegroundCloisterCorner({ x: -6.35, z: fgMinZ + 2.35, sideSign: 1, rotY: 0.30, withLanternAccent: true });
  addForegroundCloisterCorner({ x: 6.35, z: fgMinZ + 2.35, sideSign: -1, rotY: -0.30, withLanternAccent: true });

  // 东西两端漫游收边廊角（向两侧走近门廊时延续电影级景深画框）
  addForegroundCloisterCorner({ x: -14.4, z: fgMinZ + 1.85, sideSign: 1, rotY: 0.26, withLanternAccent: false });
  addForegroundCloisterCorner({ x: 14.4, z: fgMinZ + 1.85, sideSign: -1, rotY: -0.26, withLanternAccent: false });

  // 2. 横斜探入画面极上角的寒梅暗香花枝（TubeGeometry 虬曲梅枝 + H.createLayeredFoliageCluster）
  function addPlumBoughCorner({ rootX, rootY, rootZ, dirSign, reach = 2.35, seedBase = 100 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, 0.20),
      new THREE.Vector3(dirSign * reach * 0.35, 0.06, 0.04),
      new THREE.Vector3(dirSign * reach * 0.72, -0.26, -0.14),
      new THREE.Vector3(dirSign * reach, -0.42, -0.26),
    ]);
    const mainTwig = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.068, 7, false)),
      plumBarkMat
    );
    pivot.add(mainTwig);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.32, 0.04, 0.03),
      new THREE.Vector3(dirSign * reach * 0.60, -0.44, -0.26),
      new THREE.Vector3(dirSign * reach * 0.82, -0.66, -0.38),
    ]);
    const subTwig = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.038, 6, false)),
      plumBarkMat
    );
    pivot.add(subTwig);

    // 绯红寒梅主花簇（全线走 worldTex.foliageCluster('cherry') 吉卜力 80 叶粉樱图，告别平面噪点碎片）
    const bloomMain = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'cherry',
      width: 2.05,
      height: 1.28,
      depth: 1.10,
      layers: 8,
      color: 0xfff0f5,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    bloomMain.position.set(dirSign * reach * 0.80, -0.22, -0.18);
    pivot.add(bloomMain);
    foliageAnimators.push(bloomMain);

    const bloomAccent = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'cherry',
      width: 1.58,
      height: 1.02,
      depth: 0.92,
      layers: 6,
      color: 0xf7b8ca,
      swayAmp: 0.058,
      seed: seedBase + 2,
      withShadow: false,
    });
    bloomAccent.position.set(dirSign * reach * 0.48, -0.44, -0.28);
    pivot.add(bloomAccent);
    foliageAnimators.push(bloomAccent);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.61, dirSign });
  }

  // 主画面左上与右上寒梅斜枝（高悬角框，绝不压迫中央大匾与 props 视锥）
  addPlumBoughCorner({ rootX: -6.95, rootY: 6.12, rootZ: fgMinZ + 2.95, dirSign: 1, reach: 2.25, seedBase: 111 });
  addPlumBoughCorner({ rootX: 6.95, rootY: 6.12, rootZ: fgMinZ + 2.95, dirSign: -1, reach: 2.25, seedBase: 222 });
  // 东西两侧漫游角寒梅枝
  addPlumBoughCorner({ rootX: -15.6, rootY: 5.82, rootZ: fgMinZ + 2.25, dirSign: 1, reach: 2.05, seedBase: 333 });
  addPlumBoughCorner({ rootX: 15.6, rootY: 5.82, rootZ: fgMinZ + 2.25, dirSign: -1, reach: 2.05, seedBase: 444 });

  /* ==========================================================================
   * 【二】R3 中景剑馆东方木构平额枋雀替框（彻底移除欧式哥特尖拱）与垂幔门帘
   * ========================================================================== */

  // 雕花云纹木雀替几何体（东方木构梁柱交角经典构件）
  const quetiShape = new THREE.Shape();
  quetiShape.moveTo(0, 0);
  quetiShape.lineTo(0.66, 0);
  quetiShape.lineTo(0.66, -0.10);
  quetiShape.quadraticCurveTo(0.32, -0.15, 0.14, -0.52);
  quetiShape.lineTo(0, -0.52);
  quetiShape.closePath();
  const quetiGeo = tracker.geo(new THREE.ExtrudeGeometry(quetiShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 1,
  }));
  quetiGeo.translate(0, 0, -0.05);

  function addOrientalTimberFrame({ x, y, z, ry = 0, width, height, postSize = 0.22 }) {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    fg.rotation.y = ry;

    const hw = width * 0.5;
    [-1, 1].forEach((side) => {
      // 倒角雪瓷柱础 + 鎏金柱箍 + 深胡桃木方柱
      const base = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(postSize * 0.72, postSize * 0.92, 0.24, 8)),
        porcelainStoneMat
      );
      base.position.set(side * hw, 0.12, 0);
      const collar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(postSize + 0.04, 0.06, postSize + 0.04)),
        antiqueBrassMat
      );
      collar.position.set(side * hw, 0.26, 0);
      const post = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(postSize, height, postSize)),
        walnutMat
      );
      post.position.set(side * hw, height * 0.5 + 0.10, 0);
      post.castShadow = true;

      // 柱顶内向木雀替
      const qt = new THREE.Mesh(quetiGeo, honeyCedarMat);
      qt.position.set(side * (hw - postSize * 0.5), height - 0.06, 0);
      if (side > 0) qt.rotation.y = Math.PI;
      fg.add(base, collar, post, qt);
    });

    // 双道平直东方额枋 + 暗金细线装饰（高悬于主匾上方留足呼吸空间）
    const lintelMain = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width + postSize * 1.4, 0.22, postSize + 0.06)),
      walnutMat
    );
    lintelMain.position.set(0, height + 0.04, 0);
    const lintelSub = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - postSize * 0.4, 0.09, postSize * 0.72)),
      honeyCedarMat
    );
    lintelSub.position.set(0, height - 0.16, 0);
    const goldStrip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width + postSize * 1.1, 0.028, postSize + 0.08)),
      antiqueBrassMat
    );
    goldStrip.position.set(0, height + 0.15, 0);
    fg.add(lintelMain, lintelSub, goldStrip);

    group.add(fg);
  }

  // (a) 堂前「霁馆」神龛东方平额大方框（净宽 6.58m，高 5.18m，完全环抱「静水映霜」立轴与「霁馆」金匾，绝零遮挡！）
  addOrientalTimberFrame({ x: 0, y: 0.02, z: -4.64, ry: 0, width: 6.58, height: 5.18, postSize: 0.24 });

  // (b) 4 处东西出口木门廊东方木构门框
  addOrientalTimberFrame({ x: -16.12, y: 0.02, z: 0.9, ry: Math.PI * 0.5, width: 2.20, height: 3.46, postSize: 0.18 });
  addOrientalTimberFrame({ x: -16.12, y: 0.02, z: -1.6, ry: Math.PI * 0.5, width: 2.20, height: 3.46, postSize: 0.18 });
  addOrientalTimberFrame({ x: 16.12, y: 0.02, z: -1.4, ry: -Math.PI * 0.5, width: 2.20, height: 3.46, postSize: 0.18 });
  addOrientalTimberFrame({ x: 16.12, y: 0.02, z: 1.5, ry: -Math.PI * 0.5, width: 2.20, height: 3.46, postSize: 0.18 });

  // 2. 前后廊柱雕花斗托、石础鎏金箍与后檐细密木格栅栏间（InstancedMesh 高效合批）
  const pillarXs = [-16.3, -12.6, -9.2, -3.55, 3.55, 8.5, 12.6, 16.3];
  const corbelTransforms = [];
  const ringTransforms = [];

  for (let i = 0; i < pillarXs.length; i++) {
    const px = pillarXs[i];
    // 后廊柱斗托与柱础鎏金箍
    corbelTransforms.push({ x: px, y: 5.20, z: -5.35, sx: 0.92, sy: 0.20, sz: 0.52 });
    corbelTransforms.push({ x: px, y: 4.98, z: -5.35, sx: 0.62, sy: 0.16, sz: 0.48 });
    ringTransforms.push({ x: px, y: 0.28, z: -5.35 });

    // 前廊柱（仅 |px| >= 8.4，随前檐同步抬高对齐至 y = 5.95）
    if (Math.abs(px) >= 8.4) {
      corbelTransforms.push({ x: px, y: 5.98, z: 3.55, sx: 0.92, sy: 0.20, sz: 0.52 });
      corbelTransforms.push({ x: px, y: 5.76, z: 3.55, sx: 0.62, sy: 0.16, sz: 0.48 });
      ringTransforms.push({ x: px, y: 0.20, z: 3.55 });
    }
  }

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

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), walnutMat, corbelTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.TorusGeometry(0.245, 0.018, 7, 16), antiqueBrassMat, ringTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.x = Math.PI * 0.5;
  });

  // 后檐贯通栏间细密竖向木格栅（x ∈ [-15.8, +15.8], y = 4.98, z = -5.20，增添传统剑馆韵律）
  const mullionList = [];
  for (let mx = -15.6; mx <= 15.6; mx += 0.52) {
    // 避开中央神龛「霁馆」匾额区域 |x| < 3.45
    if (Math.abs(mx) < 3.50) continue;
    mullionList.push({ x: mx, y: 4.98, z: -5.20 });
  }
  buildInstanced(new THREE.BoxGeometry(0.042, 0.68, 0.06), honeyCedarMat, mullionList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 素雅靛蓝/月白霁馆门帘与前廊迎风垂幔（移除穿托架的 x=-9.20 西帘与撞壁灯的 x=±3.55 神龛垂幔，留足木构呼吸空间！）
  const bannerSpecs = [
    // 东侧浴房门楣前方素雅靛蓝门帘（挂于 z=-3.30 净空于浴房门楣 -3.35，轻盈点缀浴房竹帘檐口）
    { x: 10.60, y: 4.54, z: -3.30, ry: 0, style: 'banner', w: 1.56, h: 0.72, p: '#1e3a6d', a: '#e8dec6', emblem: 'none', sw: false },
    // 前廊左右外柱素雅月白/靛蓝迎风垂幔（外缘点景，中央全畅通）
    { x: -8.92, y: 4.78, z: 3.22, ry: 0.14, style: 'banner', w: 0.64, h: 2.05, p: '#e6eff8', a: '#244780', emblem: 'fleur', sw: true },
    { x: 8.22, y: 4.78, z: 3.22, ry: -0.14, style: 'banner', w: 0.64, h: 2.05, p: '#e6eff8', a: '#244780', emblem: 'fleur', sw: true },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: bs.style,
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: bs.sw,
      fringe: bs.sw,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.05 });
  }

  /* ==========================================================================
   * 【三】R4 缘侧木阶、3 处清冽融雪薄水倒影洼与全场景接触光影扎根
   * ========================================================================== */

  // 1. 缘侧中庭宽木阶（衔接 frontVeranda z=3.72 至 frontStoneApron y=-0.18，青石纹理倒角石颊与切角石踏步）
  const stairGroup = new THREE.Group();
  stairGroup.position.set(0, -0.18, 4.18);
  const tread1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.65, 0.11, 0.44)), honeyCedarMat);
  tread1.position.set(0, 0.14, -0.12);
  tread1.receiveShadow = true;

  // 倒角青石下踏步
  const tread2Shape = new THREE.Shape();
  tread2Shape.moveTo(-0.23, 0);
  tread2Shape.lineTo(0.23, 0);
  tread2Shape.lineTo(0.23, 0.085);
  tread2Shape.lineTo(0.20, 0.105);
  tread2Shape.lineTo(-0.20, 0.105);
  tread2Shape.lineTo(-0.23, 0.085);
  tread2Shape.closePath();
  const tread2Geo = tracker.geo(new THREE.ExtrudeGeometry(tread2Shape, {
    depth: 4.86,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  tread2Geo.translate(0, 0, -2.43);
  tread2Geo.rotateY(Math.PI * 0.5);
  const tread2 = new THREE.Mesh(tread2Geo, bluestoneTreadMat);
  tread2.position.set(0, 0.0, 0.24);
  tread2.receiveShadow = true;

  // 倒角青石双侧石颊（优雅斜坡阶梯廓形 + 青石凹凸纹理收边，告别纯白直角砖！）
  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(-0.46, 0);
  cheekShape.lineTo(0.46, 0);
  cheekShape.lineTo(0.46, 0.11);
  cheekShape.lineTo(0.14, 0.13);
  cheekShape.lineTo(-0.04, 0.215);
  cheekShape.lineTo(-0.42, 0.225);
  cheekShape.lineTo(-0.46, 0.195);
  cheekShape.closePath();
  const cheekGeo = tracker.geo(new THREE.ExtrudeGeometry(cheekShape, {
    depth: 0.21,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  cheekGeo.translate(0, 0, -0.105);
  cheekGeo.rotateY(-Math.PI * 0.5);
  [-2.39, 2.39].forEach((sx) => {
    const cheek = new THREE.Mesh(cheekGeo, bluestoneCheekMat);
    cheek.position.set(sx, 0.0, 0.06);
    cheek.receiveShadow = true;
    stairGroup.add(cheek);
  });
  stairGroup.add(
    tread1,
    tread2,
    H.createContactShadowDecal(tracker, { w: 5.4, d: 1.25, opacity: 0.42, y: 0.012, shape: 'rect' })
  );
  group.add(stairGroup);

  // 2. 3 处清冽融雪薄水倒影洼（H.createWetPuddleMirror，严避 4 出口/NPC/练剑核心木地板）
  const puddleSpecs = [
    // 前院西侧融雪石洼（映射暖木廊檐与雪空）
    { x: -3.20, baseY: -0.18, z: 4.82, rx: 1.52, rz: 0.84, col: 0x89bce8, op: 0.74, seed: 19 },
    // 前院东侧融雪石洼（映射缘侧茶盘与蓝雪天空）
    { x: 3.48, baseY: -0.18, z: 4.92, rx: 1.46, rz: 0.80, col: 0x91c2ed, op: 0.72, seed: 31 },
    // 后院雪梅蹲踞水钵周边薄水镜（映射红梅与冷蓝月空）
    { x: -2.40, baseY: -0.22, z: -7.25, rx: 1.62, rz: 0.90, col: 0x7aaee4, op: 0.78, seed: 47 },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.op,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true, // 檐雪融水滴落形成轻柔微涟漪
      y: 0.018,
    });
    puddle.position.set(ps.x, ps.baseY, ps.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.op,
      lastStepRipple: -10,
    });
  }

  // 3. 全场景既有木柱、神龛、剑架、地炉、茶桌、水缸、浴桶与石灯笼接触阴影扎根（零悬浮！）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y,
      shape,
      color: 0x101726,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const floorY = 0.010;
  // 前后廊柱底座阴影
  for (let i = 0; i < pillarXs.length; i++) {
    const px = pillarXs[i];
    addShadow(px, floorY, -5.35, 1.05, 1.05, 0.42, 'oval');
    if (Math.abs(px) >= 8.4) {
      addShadow(px, 0.014, 3.55, 1.08, 1.08, 0.42, 'oval');
    }
  }
  // 神龛台基、地炉、老霁茶桌、劈柴筐、坐垫（与 jikan.js R3 坐标 100% 对齐）
  addShadow(0, floorY, -4.52, 7.1, 1.85, 0.42, 'rect');
  addShadow(1.48, floorY, -2.95, 2.25, 2.25, 0.48, 'rect');
  addShadow(3.08, floorY, -2.83, 1.56, 1.15, 0.42, 'rect');
  addShadow(-1.65, floorY, -3.45, 1.12, 1.12, 0.40, 'oval');
  // 左侧演武区：竹剑架、乌木剑枕、护具架、草靶、前廊木屐台
  addShadow(-6.20, floorY, -3.65, 2.85, 1.12, 0.44, 'rect');
  addShadow(-8.60, floorY, -3.45, 2.15, 1.08, 0.44, 'rect');
  addShadow(-12.50, floorY, -3.65, 1.32, 0.96, 0.42, 'rect');
  addShadow(-13.55, floorY, -3.40, 0.78, 0.78, 0.38, 'oval');
  addShadow(-12.40, 0.014, 2.45, 1.78, 0.88, 0.40, 'rect');
  // 右侧水缸与浴房隔间
  addShadow(7.90, floorY, -3.55, 1.24, 1.24, 0.44, 'oval');
  addShadow(10.60, floorY, -4.35, 4.45, 2.25, 0.42, 'rect');
  // 既有 4 座庭院石灯笼阴影
  addShadow(-5.0, -0.205, -7.80, 1.35, 1.35, 0.40, 'oval');
  addShadow(7.2, -0.205, -9.20, 1.40, 1.40, 0.40, 'oval');
  addShadow(-12.4, -0.165, 4.35, 1.32, 1.32, 0.40, 'oval');
  addShadow(11.2, -0.165, 4.15, 1.32, 1.32, 0.40, 'oval');

  /* ==========================================================================
   * 【四】R7 穿廊斜射清雪微光尘（H.createSunbeamDustMotes，零每帧 GC）
   * ========================================================================== */
  const dustSpecs = [
    {
      x: -5.8, y: 2.55, z: -1.75, rz: 0.22,
      opts: { count: 54, width: 5.2, height: 4.4, depth: 3.8, colors: [0xbae6fd, 0xe0f2fe, 0xffe8b0], size: 20, opacity: 0.62, speed: 0.26, seed: 701 },
    },
    {
      x: 0.8, y: 2.45, z: -1.35, rz: 0.14,
      opts: { count: 64, width: 5.8, height: 4.6, depth: 4.0, colors: [0xffe7a8, 0xfff5db, 0xbae6fd, 0x93c5fd], size: 21, opacity: 0.64, speed: 0.28, seed: 702 },
    },
    {
      x: 6.4, y: 2.55, z: -1.55, rz: 0.18,
      opts: { count: 48, width: 4.8, height: 4.2, depth: 3.6, colors: [0xbae6fd, 0xa7f3d0, 0xffe9b0], size: 19, opacity: 0.58, speed: 0.25, seed: 703 },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态帧循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const flash = safeEnv.lightningFlash || 0;

    // 1. 前景檐角暖灯呼吸
    eaveGlowMat.emissiveIntensity =
      0.72 + dusk * 0.78 + night * 1.15 + flash * 0.65 + Math.sin(elapsed * 2.8) * 0.10;

    // 2. 前景寒梅花枝轻颤
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.2 + wind * 1.3) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.85 + bs.seed) * boughAmp * 0.45;
    }

    // 3. 霁馆门帘与剑道垂幔随风拂动
    const bannerStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 3 处融雪薄水倒影洼更新与踏水微涟漪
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
        pe.puddle.material.opacity = Math.min(0.90, pe.baseOp * (0.78 + rain * 0.28));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.45) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.6, lz * 0.6);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 穿廊清雪体积光尘更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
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
