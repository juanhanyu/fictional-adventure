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
 *      - 前廊宽木阶与雪瓷石踏步、3 处柔和 2D 各向同性 FBM 冰融镜面水洼（彻底零条形码路灯切片）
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

  const sampleSnowY =
    built && built.group && built.group.userData && typeof built.group.userData.sampleSnowY === 'function'
      ? built.group.userData.sampleSnowY
      : (wx, wz) => {
          const sz = wz - (-12.3);
          const wallBank = Math.exp(-Math.pow((wz - (-13.6)) / 1.45, 2)) * 0.24;
          const eaveBank = Math.exp(-Math.pow((wz - (-5.95)) / 1.15, 2)) * 0.14;
          const roll = Math.sin(wx * 0.22 + 0.5) * 0.10 + Math.cos(sz * 0.45 + wx * 0.12) * 0.08 + Math.sin(wx * 0.48 - sz * 0.35) * 0.04;
          const pdx = (wx - (-2.40)) / 2.25;
          const pdz = (wz - (-7.25)) / 1.35;
          const puddleDip = Math.exp(-(pdx * pdx + pdz * pdz) * 1.6);
          return -0.28 + (wallBank + eaveBank + roll) * (1.0 - 0.85 * puddleDip) - 0.05 * puddleDip;
        };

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

    // 顶部三层精雕斗拱（大斗 + 瓜子栱 + 散斗 + 承檐枋，告别光面叠方块！）
    const inward = sideSign; // +1 向右（左柱向内），-1 向左（右柱向内）
    const douLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.24, 0.14, 8)), walnutMat);
    douLower.position.set(0, 5.08, 0);
    douLower.rotation.y = Math.PI / 8;
    const gongMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.11, 0.30)), honeyCedarMat);
    gongMid.position.set(inward * 0.18, 5.24, 0);
    const shengGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.085, 0.085, 4));
    [-0.22, 0.18, 0.56].forEach((ox) => {
      const sh = new THREE.Mesh(shengGeo, walnutMat);
      sh.rotation.y = Math.PI * 0.25;
      sh.position.set(inward * ox, 5.33, 0);
      fg.add(sh);
    });
    const gongTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.12, 0.36)), walnutMat);
    gongTop.position.set(inward * 0.36, 5.44, 0);
    const brassEndCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.12, 0.38)), antiqueBrassMat);
    brassEndCap.position.set(inward * 0.96, 5.44, 0);
    fg.add(douLower, gongMid, gongTop, brassEndCap);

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
    const isCompact = postSize < 0.16;
    const lintelH = isCompact ? 0.13 : 0.22;
    const subH = isCompact ? 0.065 : 0.09;
    const quetiScale = Math.min(1, width / 2.6);

    [-1, 1].forEach((side) => {
      // 倒角雪瓷柱础 + 鎏金柱箍 + 深胡桃木方柱
      const base = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(postSize * 0.72, postSize * 0.92, isCompact ? 0.16 : 0.24, 8)),
        porcelainStoneMat
      );
      base.position.set(side * hw, isCompact ? 0.08 : 0.12, 0);
      const collar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(postSize + 0.03, 0.05, postSize + 0.03)),
        antiqueBrassMat
      );
      collar.position.set(side * hw, isCompact ? 0.18 : 0.26, 0);
      const post = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(postSize, height, postSize)),
        walnutMat
      );
      post.position.set(side * hw, isCompact ? height * 0.5 : height * 0.5 + 0.10, 0);
      post.castShadow = true;

      // 柱顶内向木雀替
      const qt = new THREE.Mesh(quetiGeo, honeyCedarMat);
      qt.scale.setScalar(quetiScale);
      qt.position.set(side * (hw - postSize * 0.5), height - 0.06, 0);
      if (side > 0) qt.rotation.y = Math.PI;
      fg.add(base, collar, post, qt);
    });

    // 双道平直东方额枋 + 暗金细线装饰（小门框严格收敛于原生过梁与屋檐之下，杜绝切穿屋檐/招牌/挑臂！）
    const lintelMain = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width + postSize * (isCompact ? 1.15 : 1.4), lintelH, postSize + 0.04)),
      walnutMat
    );
    lintelMain.position.set(0, height + (isCompact ? 0.03 : 0.04), 0);
    const lintelSub = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - postSize * 0.4, subH, postSize * 0.72)),
      honeyCedarMat
    );
    lintelSub.position.set(0, height - (isCompact ? 0.12 : 0.16), 0);
    const goldStrip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width + postSize * (isCompact ? 1.0 : 1.1), 0.024, postSize + 0.06)),
      antiqueBrassMat
    );
    goldStrip.position.set(0, height + (isCompact ? 0.105 : 0.15), 0);
    fg.add(lintelMain, lintelSub, goldStrip);

    group.add(fg);
  }

  // (a) 堂前「霁馆」神龛东方平额大方框（净宽 6.58m，高 5.18m，完全环抱「静水映霜」立轴与「霁馆」金匾，绝零遮挡！）
  addOrientalTimberFrame({ x: 0, y: 0.02, z: -4.64, ry: 0, width: 6.58, height: 5.18, postSize: 0.24 });

  // (b) 4 处东西出口木门廊外贴墙东方额枋框（净宽 2.38m、高 3.24m、紧贴侧墙 x=±16.46，彻底避开原生门柱础/过梁/门扇开启弧线，零穿模！）
  addOrientalTimberFrame({ x: -16.46, y: 0.02, z: 0.9, ry: Math.PI * 0.5, width: 2.38, height: 3.24, postSize: 0.09 });
  addOrientalTimberFrame({ x: -16.46, y: 0.02, z: -1.6, ry: Math.PI * 0.5, width: 2.38, height: 3.24, postSize: 0.09 });
  addOrientalTimberFrame({ x: 16.46, y: 0.02, z: -1.4, ry: -Math.PI * 0.5, width: 2.38, height: 3.24, postSize: 0.09 });
  addOrientalTimberFrame({ x: 16.46, y: 0.02, z: 1.5, ry: -Math.PI * 0.5, width: 2.38, height: 3.24, postSize: 0.09 });

  // 2. 前后廊柱外挑精雕斗拱承托与柱础鎏金箍（严密坐落于柱头外挑净空区，绝不与原生立柱/铁箍/雀替穿插！）
  const pillarXs = [-16.3, -12.6, -9.2, -3.55, 3.55, 8.5, 12.6, 16.3];
  const corbelTransforms = [];
  const ringTransforms = [];

  for (let i = 0; i < pillarXs.length; i++) {
    const px = pillarXs[i];
    // 后廊柱向厅内净空外挑的二级精雕栱臂与散斗（坐落于屋坡与柱帽下方净空 y=4.90/4.80，彻底零穿模！）
    corbelTransforms.push({ x: px, y: 4.90, z: -4.92, sx: 0.36, sy: 0.095, sz: 0.28 });
    corbelTransforms.push({ x: px, y: 4.80, z: -4.96, sx: 0.22, sy: 0.085, sz: 0.22 });
    ringTransforms.push({ x: px, y: 0.38, z: -5.35 });

    // 前廊柱（仅 |px| >= 8.4，向厅内净空外挑至 y=5.32/5.22, z=3.14，严格位于过梁底 5.41 下方，零穿模！）
    if (Math.abs(px) >= 8.4) {
      corbelTransforms.push({ x: px, y: 5.32, z: 3.12, sx: 0.36, sy: 0.095, sz: 0.28 });
      corbelTransforms.push({ x: px, y: 5.22, z: 3.16, sx: 0.22, sy: 0.085, sz: 0.22 });
      ringTransforms.push({ x: px, y: 0.30, z: 3.55 });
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

  const douBlockGeo = new THREE.CylinderGeometry(0.58, 0.44, 1.0, 4);
  douBlockGeo.rotateY(Math.PI * 0.25);
  buildInstanced(douBlockGeo, walnutMat, corbelTransforms, (o, it) => {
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

  // 3. 素雅靛蓝/月白霁馆门帘与前廊迎风垂幔（挂旗 1,2 缩进至前廊柱内侧面 z=3.55 并配锻铁抱柱水平挑杆+斜撑，彻底消除 30cm 悬空！）
  const bannerBracketMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262d38,
    roughness: 0.44,
    metalness: 0.78,
  }));
  const bannerSpecs = [
    // 0: 东侧浴房门楣前方素雅靛蓝门帘（配双短锚杆紧扣 z=-3.35 浴房门楣）
    { x: 10.60, y: 4.54, z: -3.30, ry: 0, style: 'banner', w: 1.56, h: 0.72, p: '#1e3a6d', a: '#e8dec6', emblem: 'none', sw: false, mount: 'lintel' },
    // 1: 左前廊柱 (-9.20, 3.55) 内侧面水平挑杆垂幔（紧贴柱侧零浮空）
    { x: -8.68, y: 4.78, z: 3.55, ry: 0, style: 'banner', w: 0.58, h: 2.02, p: '#e6eff8', a: '#244780', emblem: 'fleur', sw: true, mount: 'pillar', pillarX: -9.20, dir: 1 },
    // 2: 右前廊柱 (+8.50, 3.55) 内侧面水平挑杆垂幔（避开外侧茶亭悬吊招牌，紧贴柱内侧零浮空）
    { x: 7.98, y: 4.78, z: 3.55, ry: 0, style: 'banner', w: 0.58, h: 2.02, p: '#e6eff8', a: '#244780', emblem: 'fleur', sw: true, mount: 'pillar', pillarX: 8.50, dir: -1 },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    if (bs.mount === 'pillar') {
      // 抱柱锻铁箍 + 水平挑杆 + 45° 斜撑 + 末端黄铜球帽（严密锚固于前廊柱身！）
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.08, 0.42)), bannerBracketMat);
      collar.position.set(bs.pillarX, bs.y + 0.04, bs.z);
      const collarLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.07, 0.42)), bannerBracketMat);
      collarLow.position.set(bs.pillarX, bs.y - 0.34, bs.z);
      const armLen = 0.88;
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armLen, 0.042, 0.042)), bannerBracketMat);
      arm.position.set(bs.pillarX + bs.dir * (armLen * 0.5), bs.y + 0.04, bs.z);
      const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.032, 0.032)), bannerBracketMat);
      brace.position.set(bs.pillarX + bs.dir * 0.34, bs.y - 0.14, bs.z);
      brace.rotation.z = bs.dir * 0.78;
      const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 6)), antiqueBrassMat);
      finial.position.set(bs.pillarX + bs.dir * (armLen + 0.02), bs.y + 0.04, bs.z);
      // 双锻铁挂环连接水平挑杆与旗顶杆
      [-bs.w * 0.34, bs.w * 0.34].forEach((rx) => {
        const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.006, 6, 10)), antiqueBrassMat);
        ring.position.set(bs.x + rx, bs.y + 0.02, bs.z);
        group.add(ring);
      });
      group.add(collar, collarLow, arm, brace, finial);
    } else if (bs.mount === 'lintel') {
      [-0.58, 0.58].forEach((rx) => {
        const peg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.036, 0.14)), bannerBracketMat);
        peg.position.set(bs.x + rx, bs.y + 0.01, bs.z - 0.06);
        group.add(peg);
      });
    }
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

  // 2. 3 处庭院柔和 2D 各向同性 FBM 冰融镜面水洼（彻底取代易出条形码路灯切片的旧版薄水镜，严避 4 出口/NPC/练剑木地板）
  function makePuddleRng(seed) {
    let s = (Math.floor(seed) || 1) >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function createIceMeltMirrorPuddle({
    radiusX = 1.48,
    radiusZ = 0.82,
    color = 0x78aedc,
    opacity = 0.52,
    seed = 19,
    y = 0.018,
  } = {}) {
    const g = new THREE.Group();
    const rng = makePuddleRng(seed * 613 + 17);

    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const p3 = rng() * Math.PI * 2;
    const contourPts = [];
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const mod = 1.0
        + 0.17 * Math.cos(2 * a + p1)
        + 0.11 * Math.sin(3 * a + p2)
        + 0.065 * Math.cos(5 * a + p3);
      contourPts.push(new THREE.Vector2(Math.cos(a) * radiusX * mod, Math.sin(a) * radiusZ * mod));
    }

    const shape = new THREE.Shape();
    const lastPt = contourPts[contourPts.length - 1];
    shape.moveTo((lastPt.x + contourPts[0].x) * 0.5, (lastPt.y + contourPts[0].y) * 0.5);
    for (let i = 0; i < contourPts.length; i++) {
      const curr = contourPts[i];
      const next = contourPts[(i + 1) % contourPts.length];
      shape.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
    }
    shape.closePath();

    const puddleGeo = tracker.geo(new THREE.ShapeGeometry(shape, 16));
    puddleGeo.computeBoundingBox();
    const bb = puddleGeo.boundingBox;
    const spanX = Math.max(0.01, bb.max.x - bb.min.x);
    const spanY = Math.max(0.01, bb.max.y - bb.min.y);
    const uvAttr = puddleGeo.attributes.uv;
    const posAttr = puddleGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      uvAttr.setXY(i, (posAttr.getX(i) - bb.min.x) / spanX, (posAttr.getY(i) - bb.min.y) / spanY);
    }
    uvAttr.needsUpdate = true;
    puddleGeo.rotateX(-Math.PI * 0.5);

    const uniforms = {
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uRain: { value: 0 },
      uSun: { value: 0.45 },
      uNight: { value: 0.25 },
      uDusk: { value: 0.65 },
      uSeed: { value: (seed % 97) * 0.37 },
      uTint: { value: new THREE.Color(color) },
      uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uRippleAge: { value: 9.0 },
    };

    const puddleMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uRain;
        uniform float uSun;
        uniform float uNight;
        uniform float uDusk;
        uniform float uSeed;
        uniform vec3 uTint;
        uniform vec2 uRippleCenter;
        uniform float uRippleAge;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbm2d(vec2 p) {
          mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
          float v = 0.0;
          float amp = 0.52;
          for (int i = 0; i < 3; i++) {
            v += amp * vnoise(p);
            p = rot * p * 2.12 + vec2(3.7, 1.9);
            amp *= 0.48;
          }
          return v;
        }

        void main() {
          vec2 cUv = vUv - vec2(0.5);
          float radialD = length(cUv * 2.0);
          // 2D 有机扰动平滑二次羽化岸边（彻底消除硬切圈与 1D 横向条形码）
          float shoreNoise = fbm2d(vUv * 4.8 + uSeed) * 0.22;
          float shoreMask = 1.0 - smoothstep(0.24, 0.96, radialD + shoreNoise - 0.08);
          shoreMask = shoreMask * shoreMask;
          if (shoreMask <= 0.004) discard;

          vec2 wp = vWorldPos.xz;
          float t = uTime * 0.42;
          // 纯 2D 各向同性双层旋转 FBM 细波纹扰动（零 1D 水平路灯切片）
          float nA = fbm2d(wp * 2.15 + vec2(t * 0.34, -t * 0.27) + uSeed);
          float nB = fbm2d(wp * 4.05 + vec2(-t * 0.40, t * 0.31) - uSeed * 1.3);
          float rippleMod = (nA * 0.62 + nB * 0.38) - 0.5;

          // 檐雪轻滴形成极柔 2D 同心微澜 + 主角踏水同心冰涟漪
          float dripPhase = fract(uTime * 0.32 + uSeed * 0.23);
          vec2 dripPos = vec2(0.5 + 0.14 * sin(uSeed * 2.7), 0.5 + 0.12 * cos(uSeed * 3.1));
          float dripDist = length(vUv - dripPos);
          float dripRing = exp(-pow((dripDist - dripPhase * 0.42) * 26.0, 2.0)) * (1.0 - dripPhase) * smoothstep(0.0, 0.12, dripPhase) * 0.20;

          float stepWave = 0.0;
          if (uRippleAge < 1.35) {
            float rd = length(vUv - uRippleCenter);
            float front = uRippleAge * 0.42;
            float ring = exp(-pow((rd - front) * 24.0, 2.0)) * (1.0 - uRippleAge / 1.35);
            stepWave = ring * 0.55;
          }

          // 柔和物理菲涅尔暗镜反射：静谧皇家靛青深水底 -> 掠射角承接雪空与暖廊微韵
          vec3 viewV = normalize(cameraPosition - vWorldPos);
          float fresnel = 0.16 + 0.84 * pow(1.0 - clamp(viewV.y, 0.0, 1.0), 2.8);

          vec3 deepWater = mix(vec3(0.055, 0.105, 0.175), vec3(0.028, 0.060, 0.108), clamp(uNight + uDusk * 0.4, 0.0, 1.0));
          vec3 dayRefl = mix(vec3(0.46, 0.68, 0.88), uTint, 0.38);
          vec3 duskRefl = mix(vec3(0.48, 0.44, 0.62), vec3(0.76, 0.60, 0.46), 0.26);
          vec3 nightRefl = mix(vec3(0.24, 0.42, 0.66), uTint, 0.30);
          vec3 skyRefl = mix(dayRefl, duskRefl, clamp(uDusk * 0.72, 0.0, 1.0));
          skyRefl = mix(skyRefl, nightRefl, clamp(uNight * 0.78, 0.0, 1.0));

          // 柔和 2D 云雪与廊檐柔影团块（完全各向同性，零条形码）
          float skyPatch = smoothstep(0.26, 0.82, fbm2d(wp * 0.92 + vec2(rippleMod * 0.42, rippleMod * 0.34)));
          float warmVeil = smoothstep(0.48, 0.88, fbm2d(wp * 1.45 - vec2(rippleMod * 0.28, -rippleMod * 0.32) + uSeed * 0.5));
          vec3 col = mix(deepWater, skyRefl, clamp(fresnel * (0.40 + skyPatch * 0.46), 0.0, 0.80));
          col += vec3(0.24, 0.17, 0.10) * warmVeil * fresnel * (0.18 + uDusk * 0.34 + uNight * 0.24) * (1.0 - radialD * 0.5);

          // 冰缘极细雪瓷浅霜凝晶（紧贴岸边柔和过渡，绝不形成亮白硬切圈）
          float frostEdge = smoothstep(0.46, 0.88, radialD + shoreNoise - 0.08) * shoreMask;
          col = mix(col, vec3(0.70, 0.82, 0.92), frostEdge * (0.12 - uNight * 0.04));
          col += vec3(0.66, 0.84, 0.97) * (stepWave + dripRing);

          float rainGloss = 1.0 + uRain * 0.18;
          float alpha = clamp(shoreMask * uOpacity * (0.72 + fresnel * 0.28) * rainGloss, 0.0, 0.72);
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }));

    const puddleMesh = new THREE.Mesh(puddleGeo, puddleMat);
    puddleMesh.position.y = y;
    puddleMesh.renderOrder = 2;
    g.add(puddleMesh);

    let lastElapsed = 0;
    function triggerRipple(localX = 0, localZ = 0) {
      uniforms.uRippleCenter.value.set(
        THREE.MathUtils.clamp(0.5 + localX / Math.max(0.5, radiusX * 2), 0.15, 0.85),
        THREE.MathUtils.clamp(0.5 + localZ / Math.max(0.5, radiusZ * 2), 0.15, 0.85)
      );
      uniforms.uRippleAge.value = 0.0;
    }

    function update(elapsed = 0, env = null) {
      const dtStep = Math.max(0, Math.min(0.1, elapsed - lastElapsed));
      lastElapsed = elapsed;
      uniforms.uTime.value = elapsed;
      if (uniforms.uRippleAge.value < 2.0) {
        uniforms.uRippleAge.value += dtStep;
      }
      if (env) {
        uniforms.uRain.value = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
        uniforms.uSun.value = typeof env.sunFactor === 'number' ? env.sunFactor : 0.45;
        uniforms.uNight.value = typeof env.nightFactor === 'number' ? env.nightFactor : 0.25;
        uniforms.uDusk.value = typeof env.duskFactor === 'number' ? env.duskFactor : 0.65;
      }
    }

    g.mesh = puddleMesh;
    g.material = puddleMat;
    g.uniforms = uniforms;
    g.triggerRipple = triggerRipple;
    g.update = update;
    return g;
  }

  const puddleSpecs = [
    // 前院西侧融雪石洼（干燥石庭，仅雨天 rainIntensity >= 0.05 淡入显现，晴天严格隐藏）
    { x: -3.20, baseY: -0.18, z: 4.82, rx: 1.52, rz: 0.84, col: 0x7ab0df, rainOp: 0.54, clearOp: 0.0, rainOnly: true, seed: 19 },
    // 前院东侧融雪石洼（干燥石庭，仅雨天 rainIntensity >= 0.05 淡入显现，晴天严格隐藏）
    { x: 3.48, baseY: -0.18, z: 4.92, rx: 1.46, rz: 0.80, col: 0x82b7e5, rainOp: 0.52, clearOp: 0.0, rainOnly: true, seed: 31 },
    // 后院紧贴蹲踞石水钵 (-3.45, -7.15) 竹笕出水边沿的极小柔边湿润区（动态按 sampleSnowY 贴地零浮空）
    { x: -3.28, baseY: sampleSnowY(-3.28, -7.15), z: -7.15, rx: 0.72, rz: 0.54, col: 0x6ea2d8, rainOp: 0.46, clearOp: 0.12, rainOnly: false, seed: 47 },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const initOp = ps.rainOnly ? 0 : ps.clearOp;
    const puddle = createIceMeltMirrorPuddle({
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: initOp,
      seed: ps.seed,
      y: 0.018,
    });
    puddle.position.set(ps.x, ps.baseY, ps.z);
    puddle.visible = !ps.rainOnly;
    if (puddle.uniforms && puddle.uniforms.uOpacity) {
      puddle.uniforms.uOpacity.value = initOp;
    }
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      rainOp: ps.rainOp,
      clearOp: ps.clearOp,
      rainOnly: ps.rainOnly,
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
  // 神龛台基、地炉、老霁茶桌、劈柴筐、坐垫（与 jikan.js 围炉前移 +0.50m 后坐标 100% 对齐）
  addShadow(0, floorY, -4.52, 7.1, 1.85, 0.42, 'rect');
  addShadow(1.48, floorY, -2.45, 2.25, 2.25, 0.48, 'rect');
  addShadow(3.08, floorY, -2.33, 1.56, 1.15, 0.42, 'rect');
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
  // 既有 4 座庭院石灯笼阴影（后院 2 座与 jikan.js 新坐标 100% 同步贴雪）
  addShadow(-4.15, sampleSnowY(-4.15, -7.75) + 0.012, -7.75, 1.32, 1.32, 0.40, 'oval');
  addShadow(5.65, sampleSnowY(5.65, -8.85) + 0.012, -8.85, 1.36, 1.36, 0.40, 'oval');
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

    // 1. 前景檐角暖灯呼吸（防过曝限幅 <= 1.25）
    eaveGlowMat.emissiveIntensity = Math.min(
      1.25,
      0.66 + dusk * 0.28 + night * 0.36 + flash * 0.22 + Math.sin(elapsed * 2.8) * 0.06
    );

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

    // 4. 庭院水洼天气状态机门控：前院干燥石庭晴天严格隐藏（rainIntensity >= 0.05 淡入），蹲踞石钵边沿晴天压低至 <= 0.12
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.46) : 0;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      if (pe.rainOnly) {
        pe.puddle.visible = isWet;
        if (!isWet) {
          if (pe.puddle.uniforms && pe.puddle.uniforms.uOpacity) {
            pe.puddle.uniforms.uOpacity.value = 0;
          }
          continue;
        }
        pe.puddle.update(elapsed, safeEnv);
        if (pe.puddle.uniforms && pe.puddle.uniforms.uOpacity) {
          pe.puddle.uniforms.uOpacity.value = Math.min(0.60, pe.rainOp * wetBlend);
        }
      } else {
        pe.puddle.visible = true;
        pe.puddle.update(elapsed, safeEnv);
        if (pe.puddle.uniforms && pe.puddle.uniforms.uOpacity) {
          const targetOp = pe.clearOp + (pe.rainOp - pe.clearOp) * wetBlend;
          pe.puddle.uniforms.uOpacity.value = Math.min(0.54, targetOp);
        }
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
