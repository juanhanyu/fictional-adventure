/**
 * js/world3d/layers/beach/near.js
 * 领地海崖 · 海滨别墅与月虹灯塔（beach）— R2/R3/R4/R6/R7 前景框景、中景立面与潮池镜滩层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、全资源 tracker 托管规范：
 *   1. 清剿低模塑料绿球（可逆隐藏 scenes/beach.js 白沙湾 4 处低模二十面体绿球+米色球丛，
 *      并在原位替换为细腻多层 H.createLayeredFoliageCluster 滨海野花/冰花灌丛，dispose 完整还原）
 *   2. R2 电影级前景框景（z > walkBounds.maxZ = 2.8，严格留空中央步道与 hero/near/props/far 4 机位）：
 *      - 左右上角海风弯曲古松枝桠与垂花藤（TubeGeometry + snowPine/oak/frostBloom/ivy + 风摆）
 *      - 前景左右底角层理海蚀礁石与白石观海低栏柱（严格退守中央视野外缘，零遮挡灯塔与主道）
 *   3. R3 中景海滨别墅露台与灯塔连桥解积木化：
 *      - 别墅外廊 4 跨斜角哥特石拱券 + 3 扇法式落地窗凹拱石框 + 灯塔石栈桥头白石拱门
 *        （H.createExtrudedGothicArch + worldTex.bumps.ashlar / roughness PBR 凹凸肌理）
 *      - 海风轻扬的雪瓷白半透露台帷幔与皇家蓝威斯特利亚纹章旗（H.createDrapedFabricBanner）
 *   4. R4 5 处高反光潮汐镜面水洼（H.createWetPuddleMirror，联动雨风与主角踏水涟漪）+
 *      全员接触阴影贴花（H.createContactShadowDecal 覆盖柱脚/石阶/晚宴桌椅/栈台/长椅/灯柱/栏柱/礁石）
 *   5. R7 海雾月光微尘与滨海星萤（H.createSunbeamDustMotes，冰青/月白/淡金柔和渐变）
 */

function createSculptedCoastalRockGeo(THREE, tracker, rx, ry, rz, seed) {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const strata = 1.0 + 0.13 * Math.sin(y * 7.4 + seed) + 0.09 * Math.cos(x * 4.2 - z * 3.9 + seed * 1.6);
    const flatTop = y > 0.35 ? (0.35 + (y - 0.35) * 0.42) : y;
    const baseFlare = y < 0 ? (1.0 + Math.abs(y) * 0.24) : (1.0 - y * 0.18);
    x *= rx * strata * baseFlare;
    y = flatTop * ry * (y < 0 ? 0.52 : 1.0);
    z *= rz * strata * baseFlare;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'beach_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -22.5,
    maxX: 22.5,
    minZ: -2.4,
    maxZ: 2.8,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.72; // 3.52（严守步行南界之外）

  // 共享 PBR 凹凸与粗糙度贴图（严禁把 worldTex 共享贴图塞入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;

  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xecf3fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.06,
  }));

  const coastalReefMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5d6e87,
    emissive: 0x16243d,
    emissiveIntensity: 0.24,
    bumpMap: bumpAshlar,
    bumpScale: 0.036,
    roughnessMap: roughAshlar,
    roughness: 0.82,
    metalness: 0.08,
  }));

  const seaPineBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a2c22,
    bumpMap: bumpWood,
    bumpScale: 0.028,
    roughnessMap: roughWood,
    roughness: 0.88,
    metalness: 0.03,
  }));

  const goldAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c46e,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2636,
    bumpMap: bumpIron,
    bumpScale: 0.015,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const seaGlowJewelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.25,
    roughness: 0.14,
    metalness: 0.18,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const rainReactiveMats = [
    { mat: whiteStoneMat, dryR: 0.62, wetR: 0.22 },
    { mat: coastalReefMat, dryR: 0.82, wetR: 0.30 },
  ];

  /* ==========================================================================
   * 【〇】清剿低模塑料绿球（全局审图铁律）：
   *    精确匹配并可逆隐藏 scenes/beach.js 白沙湾边缘 4 处低模二十面体绿球+球体蒲苇丛
   *    ([-10.3, 2.35], [-10.1, -2.35], [-4.1, -2.55], [-4.8, 2.75])，
   *    在原位换装细腻多层 H.createLayeredFoliageCluster 滨海野花/常春藤灌丛。
   * ========================================================================== */
  const maskedGreenBlobs = [];
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.traverse((obj) => {
      if (
        obj &&
        obj.isGroup &&
        obj.children &&
        obj.children.length === 5 &&
        obj.position &&
        obj.position.y > 0.005 &&
        obj.position.y < 0.06
      ) {
        const c0 = obj.children[0];
        const c4 = obj.children[4];
        const firstIsGreenIco =
          c0 &&
          c0.isMesh &&
          c0.geometry &&
          c0.geometry.type === 'IcosahedronGeometry' &&
          c0.material &&
          c0.material.color &&
          c0.material.color.getHex() === 0x5c8f68;
        const lastIsPlumeSphere =
          c4 &&
          c4.isMesh &&
          c4.geometry &&
          c4.geometry.type === 'SphereGeometry' &&
          c4.material &&
          c4.material.color &&
          c4.material.color.getHex() === 0xe6dec8;
        if (firstIsGreenIco && lastIsPlumeSphere) {
          maskedGreenBlobs.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      }
    });
  }

  // 在原 4 处坐标换装细腻手绘多层滨海冰花/蔷薇/常春藤灌丛 + 接触阴影（精确贴合白沙湾 y=0.06 与崖草 y=0.02 标高）
  const replacedCoveClumps = [
    { x: -10.3, y: 0.062, z: 2.35, styleA: 'frostBloom', styleB: 'ivy', w: 1.38, h: 0.92, seed: 811 },
    { x: -10.1, y: 0.018, z: -2.35, styleA: 'ivy', styleB: 'frostBloom', w: 1.32, h: 0.88, seed: 812 },
    { x: -4.1, y: 0.018, z: -2.55, styleA: 'frostBloom', styleB: 'rose', w: 1.28, h: 0.86, seed: 813 },
    { x: -4.8, y: 0.062, z: 2.75, styleA: 'rose', styleB: 'frostBloom', w: 1.36, h: 0.90, seed: 814 },
  ];
  for (let i = 0; i < replacedCoveClumps.length; i++) {
    const rc = replacedCoveClumps[i];
    const bushMain = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: rc.styleA,
      width: rc.w,
      height: rc.h,
      depth: rc.w * 0.85,
      layers: 7,
      swayAmp: 0.048,
      seed: rc.seed,
      withShadow: true,
    });
    bushMain.position.set(rc.x, rc.y, rc.z);
    group.add(bushMain);
    foliageAnimators.push(bushMain);

    const bushAccent = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: rc.styleB,
      width: rc.w * 0.78,
      height: rc.h * 0.72,
      depth: rc.w * 0.70,
      layers: 5,
      swayAmp: 0.052,
      seed: rc.seed + 29,
      withShadow: false,
    });
    bushAccent.position.set(rc.x + (i % 2 === 0 ? 0.28 : -0.26), rc.y, rc.z + 0.14);
    group.add(bushAccent);
    foliageAnimators.push(bushAccent);
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z >= fgEdgeZ = 3.52，严格留空中央视野与 4 机位）
   * ========================================================================== */

  // 1. 左右上角探入画面的海风弯曲古松枝桠与垂花藤
  //    右侧锚点刻意让开月虹灯塔投影区间（x_proj ≈ +3.7），完整守护灯塔旋转光束与穹顶！
  function addCoastalPineBough({
    rootX,
    rootY,
    rootZ,
    dirSign, // +1 从左向右探入 | -1 从右向左探入
    canopyStyleA,
    canopyStyleB,
    vineStyleA,
    vineStyleB,
    seedBase,
    reach = 3.0,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 饱经海风吹弯的沧桑古松主干斜枝（TubeGeometry）
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.52, 0.30),
      new THREE.Vector3(dirSign * reach * 0.35, 0.16, 0.08),
      new THREE.Vector3(dirSign * reach * 0.70, -0.26, -0.18),
      new THREE.Vector3(dirSign * reach, -0.42, -0.36),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 16, 0.105, 7, false)),
      seaPineBarkMat
    );
    pivot.add(mainBranch);

    // 下探副枝（模拟海崖悬松枝节）
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.30, 0.12, 0.06),
      new THREE.Vector3(dirSign * reach * 0.58, -0.56, -0.32),
      new THREE.Vector3(dirSign * reach * 0.84, -0.84, -0.48),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 12, 0.060, 6, false)),
      seaPineBarkMat
    );
    pivot.add(subBranch);

    // 上扬梢枝
    const twigCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.58, -0.14, -0.12),
      new THREE.Vector3(dirSign * reach * 0.82, 0.10, -0.24),
      new THREE.Vector3(dirSign * reach * 1.04, 0.02, -0.34),
    ]);
    const twigBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(twigCurve, 10, 0.036, 6, false)),
      seaPineBarkMat
    );
    pivot.add(twigBranch);

    // 主层古松/苍翠叶冠（snowPine / oak）
    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleA,
      width: 2.75,
      height: 1.65,
      depth: 1.55,
      layers: 9,
      swayAmp: 0.055,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.78, -0.18, -0.22);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    // 次层交错叶簇（营造海风压低的层次针叶轮廓）
    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleB,
      width: 2.15,
      height: 1.38,
      depth: 1.32,
      layers: 7,
      swayAmp: 0.060,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.44, -0.62, -0.40);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    // 垂落海崖冰花藤与常春藤（vine）
    const vineA = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleA,
      width: 1.42,
      height: 2.05,
      depth: 0.46,
      layers: 6,
      swayAmp: 0.072,
      seed: seedBase + 3,
      withShadow: false,
    });
    vineA.position.set(dirSign * reach * 0.86, -0.26, -0.34);
    pivot.add(vineA);
    foliageAnimators.push(vineA);

    const vineB = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleB,
      width: 1.15,
      height: 1.78,
      depth: 0.38,
      layers: 5,
      swayAmp: 0.068,
      seed: seedBase + 4,
      withShadow: false,
    });
    vineB.position.set(dirSign * reach * 0.50, -0.64, -0.46);
    pivot.add(vineB);
    foliageAnimators.push(vineB);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.61, dirSign });
  }

  // 主画面左上角与右上角海风古松探枝（精准收束于极外上角，hero/near/props/far 四机位均零遮挡中央与灯塔）
  addCoastalPineBough({
    rootX: -11.2,
    rootY: 7.75,
    rootZ: fgEdgeZ + 3.05,
    dirSign: 1,
    canopyStyleA: 'snowPine',
    canopyStyleB: 'oak',
    vineStyleA: 'frostBloom',
    vineStyleB: 'ivy',
    seedBase: 111,
    reach: 3.05,
  });
  addCoastalPineBough({
    rootX: 8.65,
    rootY: 7.95,
    rootZ: fgEdgeZ + 3.08,
    dirSign: -1,
    canopyStyleA: 'snowPine',
    canopyStyleB: 'oak',
    vineStyleA: 'ivy',
    vineStyleB: 'frostBloom',
    seedBase: 211,
    reach: 2.55,
  });

  // 漫游至西侧海滨别墅与东侧灯塔远端时的呼应海松探枝
  addCoastalPineBough({
    rootX: -24.4,
    rootY: 7.55,
    rootZ: fgEdgeZ + 2.45,
    dirSign: 1,
    canopyStyleA: 'oak',
    canopyStyleB: 'snowPine',
    vineStyleA: 'wisteria',
    vineStyleB: 'ivy',
    seedBase: 311,
    reach: 2.65,
  });
  addCoastalPineBough({
    rootX: 24.4,
    rootY: 7.55,
    rootZ: fgEdgeZ + 2.45,
    dirSign: -1,
    canopyStyleA: 'snowPine',
    canopyStyleB: 'oak',
    vineStyleA: 'frostBloom',
    vineStyleB: 'ivy',
    seedBase: 411,
    reach: 2.65,
  });

  // 2. 前景左右底角海蚀礁石群与白石观海低栏柱（严格退守左右底角，高度 <= 0.85m，彻底留空中央视野）
  const fgRockSpecs = [
    { x: -10.25, y: 0.10, z: fgEdgeZ + 0.96, rx: 1.38, ry: 0.72, rz: 1.02, s: 11.4, bush: 'frostBloom' },
    { x: -8.55, y: 0.04, z: fgEdgeZ + 0.72, rx: 0.92, ry: 0.48, rz: 0.76, s: 14.8, bush: null },
    { x: 7.85, y: 0.06, z: fgEdgeZ + 0.82, rx: 1.08, ry: 0.56, rz: 0.84, s: 21.6, bush: 'rose' },
    { x: 16.85, y: 0.12, z: fgEdgeZ + 0.94, rx: 1.44, ry: 0.74, rz: 1.04, s: 26.2, bush: 'frostBloom' },
  ];
  for (let i = 0; i < fgRockSpecs.length; i++) {
    const rk = fgRockSpecs[i];
    const rockMesh = new THREE.Mesh(
      createSculptedCoastalRockGeo(THREE, tracker, rk.rx, rk.ry, rk.rz, rk.s),
      coastalReefMat
    );
    rockMesh.position.set(rk.x, rk.y, rk.z);
    rockMesh.receiveShadow = true;
    group.add(rockMesh);

    const sh = H.createContactShadowDecal(tracker, {
      w: rk.rx * 2.35,
      d: rk.rz * 2.35,
      opacity: 0.42,
      y: 0.012,
    });
    sh.position.set(rk.x, 0.012, rk.z);
    group.add(sh);

    if (rk.bush) {
      const crevice = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: rk.bush,
        width: 1.24,
        height: 0.78,
        depth: 0.96,
        layers: 6,
        swayAmp: 0.042,
        seed: 510 + i * 19,
        withShadow: false,
      });
      crevice.position.set(rk.x + (rk.x < 0 ? 0.65 : -0.65), -0.02, rk.z - 0.18);
      group.add(crevice);
      foliageAnimators.push(crevice);
    }
  }

  // 前景南侧两翼白石观海低栏柱与绳索护栏段（中央 [-10.8, +7.2] 彻底敞开供野花坡与 4 机位通透取景）
  const lowParapetSegments = [
    [-17.4, -10.8],
    [7.4, 12.6],
    [15.8, 19.6],
  ];
  const bollardProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.18, 0.10),
    new THREE.Vector2(0.125, 0.18),
    new THREE.Vector2(0.14, 0.36),
    new THREE.Vector2(0.105, 0.62),
    new THREE.Vector2(0.145, 0.72),
    new THREE.Vector2(0.135, 0.80),
    new THREE.Vector2(0.075, 0.88),
    new THREE.Vector2(0.002, 0.92),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 12));
  const bollardCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const curbGeo = tracker.geo(new THREE.BoxGeometry(1, 0.14, 0.24));
  const railBarGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 1, 8));
  railBarGeo.rotateZ(Math.PI * 0.5);

  const bollardCoords = [];
  const curbSpecs = [];
  const railZ = fgEdgeZ + 0.08; // 3.60

  for (let s = 0; s < lowParapetSegments.length; s++) {
    const [x0, x1] = lowParapetSegments[s];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;
    curbSpecs.push({ x: mid, len });
    const count = Math.max(3, Math.round(len / 1.85) + 1);
    for (let k = 0; k < count; k++) {
      const bx = x0 + (k / (count - 1)) * len;
      bollardCoords.push(bx);
    }
  }

  const tmpObj = new THREE.Object3D();
  const bollardInst = new THREE.InstancedMesh(bollardGeo, whiteStoneMat, bollardCoords.length);
  const capInst = new THREE.InstancedMesh(bollardCapGeo, goldAccentMat, bollardCoords.length);
  for (let i = 0; i < bollardCoords.length; i++) {
    const bx = bollardCoords[i];
    tmpObj.position.set(bx, 0, railZ);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    bollardInst.setMatrixAt(i, tmpObj.matrix);

    tmpObj.position.set(bx, 0.96, railZ);
    tmpObj.updateMatrix();
    capInst.setMatrixAt(i, tmpObj.matrix);

    const bsh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.36, y: 0.011 });
    bsh.position.set(bx, 0.011, railZ);
    group.add(bsh);
  }
  bollardInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  group.add(bollardInst, capInst);

  for (let i = 0; i < curbSpecs.length; i++) {
    const cs = curbSpecs[i];
    const curb = new THREE.Mesh(curbGeo, whiteStoneMat);
    curb.scale.set(cs.len + 0.25, 1, 1);
    curb.position.set(cs.x, 0.07, railZ);
    curb.receiveShadow = true;

    const topRail = new THREE.Mesh(railBarGeo, goldAccentMat);
    topRail.scale.set(cs.len, 1, 1);
    topRail.position.set(cs.x, 0.72, railZ);
    group.add(curb, topRail);
  }

  /* ==========================================================================
   * 【二】R3 中景海滨别墅露台、观海拱窗与灯塔石桥拱门解积木化
   * ========================================================================== */

  // 1. 别墅外廊 4 跨斜角尖拱石券（衔接 5 根科林斯白柱，坐标精确匹配 scenes/beach.js villaGroup @ (-16.8, 0, -4.9)）
  const villaPorticoBays = [-20.475, -18.025, -15.575, -13.125];
  for (let i = 0; i < villaPorticoBays.length; i++) {
    const arch = H.createExtrudedGothicArch(tracker, {
      width: 1.90,
      height: 4.90,
      frameWidth: 0.24,
      depth: 0.36,
      springRatio: 0.78,
      color: 0xf1f6fd,
      accentColor: 0xe8c776,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    arch.position.set(villaPorticoBays[i], 0.52, -2.88);
    group.add(arch);
  }

  // 2. 别墅 3 扇法式落地拱窗外重精雕斜角石窗框（外包既有窗洞 x = -20.1, -16.8, -13.5, z = -3.42）
  const villaWindowXs = [-20.1, -16.8, -13.5];
  for (let i = 0; i < villaWindowXs.length; i++) {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 1.78,
      height: 4.44,
      frameWidth: 0.18,
      depth: 0.26,
      springRatio: 0.72,
      color: 0xf5f9ff,
      accentColor: 0xe8c776,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    winArch.position.set(villaWindowXs[i], 0.90, -3.32);
    group.add(winArch);
  }

  // 3. 灯塔雪白石栈桥入口观海哥特白石拱门（跨立于 causewayGroup 起点 (13.2, -0.04, -3.15)，零挡路零重叠）
  const causewayArchGroup = new THREE.Group();
  causewayArchGroup.position.set(13.2, -0.04, -3.15);
  const causewayArch = H.createExtrudedGothicArch(tracker, {
    width: 2.34,
    height: 4.18,
    frameWidth: 0.28,
    depth: 0.38,
    springRatio: 0.64,
    color: 0xedf4fc,
    accentColor: 0xe8c776,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: true,
  });
  causewayArchGroup.add(causewayArch);

  // 拱顶星盘指南冠饰与冰晶自发光宝珠（零 PointLight）
  const compassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.025, 8, 22)), goldAccentMat);
  compassRing.position.set(0, 4.46, 0);
  const compassGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), seaGlowJewelMat);
  compassGem.position.set(0, 4.46, 0);
  const compassSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.34, 6)), goldAccentMat);
  compassSpire.position.set(0, 4.86, 0);
  causewayArchGroup.add(compassRing, compassGem, compassSpire);
  group.add(causewayArchGroup);

  // 4. 海风轻扬的雪瓷白半透露台帷幔与皇家蓝威斯特利亚领地纹章旗（H.createDrapedFabricBanner）
  //    (a) 别墅外廊 4 幅雪瓷半透束腰海风帷幔
  const curtainXs = [-21.25, -19.55, -14.05, -12.35];
  for (let i = 0; i < curtainXs.length; i++) {
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.88,
      height: 4.42,
      primaryColor: '#eef6ff',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.12,
      swallowtail: false,
      tieBack: true,
      fringe: false,
      withRod: true,
      anchor: 'top',
    });
    if (drape.clothMesh && drape.clothMesh.material) {
      drape.clothMesh.material.transparent = true;
      drape.clothMesh.material.opacity = 0.82;
    }
    drape.position.set(curtainXs[i], 5.36, -2.68);
    group.add(drape);
    bannerAnimators.push({ banner: drape, phase: i * 1.15, mult: 1.12 });
  }

  //    (b) 灯塔石桥拱门双侧皇家蓝冰晶纹章燕尾垂旗
  const archBannerSpecs = [
    { x: 11.72, y: 3.64, z: -2.92, ry: -0.10, emblem: 'crystal' },
    { x: 14.68, y: 3.64, z: -2.92, ry: 0.10, emblem: 'crystal' },
  ];
  for (let i = 0; i < archBannerSpecs.length; i++) {
    const ab = archBannerSpecs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.66,
      height: 2.04,
      primaryColor: '#1658eb',
      accentColor: '#e8c776',
      emblem: ab.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(ab.x, ab.y, ab.z);
    b.rotation.y = ab.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: 4.2 + i * 1.35, mult: 1.0 });
  }

  //    (c) 露台石阶北端 & 东海崖观景段两根独立雕花白石旗柱 + 迎海风纹章旗
  const standardPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.052, 3.85, 8));
  const standardBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 8));
  const standardFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));
  const coastalStandards = [
    { x: -10.55, z: -2.65, primary: '#1658eb', accent: '#e8c776', emblem: 'crest' },
    { x: 16.25, z: -2.15, primary: '#1e40af', accent: '#f3d27a', emblem: 'fleur' },
  ];
  for (let i = 0; i < coastalStandards.length; i++) {
    const cs = coastalStandards[i];
    const sg = new THREE.Group();
    sg.position.set(cs.x, 0, cs.z);
    const base = new THREE.Mesh(standardBaseGeo, whiteStoneMat);
    base.position.y = 0.17;
    const pole = new THREE.Mesh(standardPoleGeo, forgedIronMat);
    pole.position.y = 1.98;
    const finial = new THREE.Mesh(standardFinialGeo, goldAccentMat);
    finial.position.y = 3.98;
    sg.add(base, pole, finial);

    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.68,
      height: 1.92,
      primaryColor: cs.primary,
      accentColor: cs.accent,
      emblem: cs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(0, 3.66, 0.12);
    sg.add(b);
    sg.add(H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.38, y: 0.011 }));
    group.add(sg);
    bannerAnimators.push({ banner: b, phase: 7.4 + i * 1.6, mult: 1.18 });
  }

  /* ==========================================================================
   * 【三】R4 5 处高反光潮汐镜面水洼（H.createWetPuddleMirror）+ 全员接触阴影去悬浮
   * ========================================================================== */

  // 1. 5 处潮池 / 露台雨光镜面水洼（精准匹配局部地表标高，绝无 Z-fighting）
  const puddleConfigs = [
    // 白沙湾西侧潮池（sandCove 顶面 y = 0.06）
    { x: -8.55, y: 0.068, z: 0.85, rx: 1.66, rz: 1.02, col: 0x8cc9f5, baseOp: 0.74, alwaysRipple: true, seed: 31 },
    // 白沙湾东侧浅潮池（紧邻潮石标本与月光漂流瓶）
    { x: -5.25, y: 0.068, z: 0.55, rx: 1.36, rz: 0.84, col: 0x98cdf8, baseOp: 0.72, alwaysRipple: true, seed: 47 },
    // 海滨别墅白石露台微湿镜面（terraceDeck 顶面 y = 0.15）
    { x: -17.85, y: 0.162, z: -0.55, rx: 1.48, rz: 0.90, col: 0xa6cef5, baseOp: 0.68, alwaysRipple: false, seed: 63 },
    // 崖顶石板小径中央潮露镜洼（主道旁，呼应月光与主角踏水涟漪）
    { x: 0.65, y: 0.022, z: 0.88, rx: 1.58, rz: 0.92, col: 0x92c5f4, baseOp: 0.68, alwaysRipple: false, seed: 79 },
    // 东段灯塔观景步道湿润洼地（倒映旋转灯塔长光）
    { x: 10.55, y: 0.022, z: -0.75, rx: 1.56, rz: 0.94, col: 0x88c4f4, baseOp: 0.70, alwaysRipple: false, seed: 97 },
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
      alwaysRipple: pc.alwaysRipple,
      y: pc.y,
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
      alwaysRipple: pc.alwaysRipple,
      lastStepRipple: -10,
    });
  }

  // 2. 全员扎根接触阴影贴花（H.createContactShadowDecal）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0d1728,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // (a) 别墅 5 根外廊立柱柱础阴影（台基顶面 y = 0.52）
  const villaColXs = [-21.7, -19.25, -16.8, -14.35, -11.9];
  for (let i = 0; i < villaColXs.length; i++) {
    addShadow(villaColXs[i], 0.532, -2.88, 1.15, 1.15, 0.42, 'rect');
  }

  // (b) 别墅石砌露台边缘、石阶与星夜晚宴圆桌 + 4 把晚宴椅（露台顶面 y = 0.15）
  addShadow(-15.5, 0.012, 1.05, 11.4, 1.10, 0.36, 'rect'); // 露台前缘
  addShadow(-9.68, 0.012, -0.40, 1.85, 2.85, 0.38, 'rect'); // 露台石阶
  addShadow(-14.8, 0.160, -1.35, 3.05, 3.05, 0.44, 'oval'); // 晚宴圆桌
  const banquetChairAngles = [0.5, 2.1, 3.6, 5.2];
  for (let i = 0; i < banquetChairAngles.length; i++) {
    const a = banquetChairAngles[i];
    addShadow(-14.8 + Math.cos(a) * 1.56, 0.160, -1.35 + Math.sin(a) * 1.56, 0.88, 0.88, 0.36, 'oval');
  }

  // (c) 观贝白石浅木栈台、石踏步、旧浮木与西端滨海指路木牌
  addShadow(-6.8, 0.014, -1.55, 3.55, 3.05, 0.42, 'rect');
  addShadow(-6.8, 0.068, -0.11, 2.25, 0.78, 0.36, 'rect');
  addShadow(-9.4, 0.068, 1.95, 1.95, 0.62, 0.36, 'oval');
  addShadow(-20.4, 0.012, -1.65, 0.82, 0.82, 0.38, 'oval');

  // (d) 崖边观海木长椅、东西双雕花石灯笼、灯塔调频水晶石碑
  addShadow(3.8, 0.012, -2.05, 2.35, 1.12, 0.42, 'rect');
  addShadow(-1.4, 0.012, -2.65, 1.38, 1.38, 0.42, 'oval');
  addShadow(8.6, 0.012, -2.45, 1.38, 1.38, 0.42, 'oval');
  addShadow(13.4, 0.012, -0.95, 1.32, 1.32, 0.42, 'oval');

  // (e) 悬崖北缘 13 根风化旧木栏柱脚接触阴影
  for (let i = 0; i < 13; i++) {
    const fx = -5.2 + i * 1.4;
    const fz = -3.22 + Math.sin(i * 0.65) * 0.22;
    addShadow(fx, 0.012, fz, 0.56, 0.56, 0.34, 'oval');
  }

  // (f) 既有前景风化海礁与斜风海树底部接触阴影
  const existingFgGrounds = [
    [-19.8, 4.4, 2.6, 2.4, 0.38],
    [20.6, 4.2, 2.4, 2.2, 0.38],
    [-22.2, -2.5, 2.1, 2.0, 0.38],
    [-15.2, 4.3, 2.8, 2.1, 0.40],
    [14.2, 4.5, 3.0, 2.2, 0.40],
    [21.8, 1.2, 3.2, 2.5, 0.40],
  ];
  for (let i = 0; i < existingFgGrounds.length; i++) {
    const [gx, gz, gw, gd, op] = existingFgGrounds[i];
    addShadow(gx, 0.012, gz, gw, gd, op, 'oval');
  }

  /* ==========================================================================
   * 【四】R7 海雾月光微尘与滨海星萤粒子（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 中央花海与崖顶海风月光微尘
    {
      x: 0.8, y: 2.75, z: -1.15, rz: -0.14,
      opts: {
        count: 84,
        width: 11.5,
        height: 4.8,
        depth: 5.2,
        colors: [0x7dd3fc, 0xf0f9ff, 0xffe9a8, 0xbae6fd],
        size: 21,
        opacity: 0.72,
        speed: 0.34,
        seed: 701,
      },
    },
    // 白沙贝壳湾潮池星萤
    {
      x: -7.1, y: 2.15, z: 0.25, rz: -0.10,
      opts: {
        count: 64,
        width: 7.4,
        height: 4.2,
        depth: 4.8,
        colors: [0x93c5fd, 0xe0f2fe, 0xfde68a, 0xc4b5fd],
        size: 20,
        opacity: 0.68,
        speed: 0.30,
        seed: 702,
      },
    },
    // 海滨别墅露台暖冷光尘交融带
    {
      x: -14.8, y: 2.95, z: -1.55, rz: 0.12,
      opts: {
        count: 56,
        width: 7.8,
        height: 4.6,
        depth: 4.2,
        colors: [0xffe4a8, 0xfff8e6, 0xbae6fd, 0x7dd3fc],
        size: 19,
        opacity: 0.64,
        speed: 0.28,
        seed: 703,
      },
    },
    // 东段灯塔石桥与月虹海雾微尘
    {
      x: 12.8, y: 3.10, z: -2.10, rz: -0.18,
      opts: {
        count: 68,
        width: 8.2,
        height: 5.2,
        depth: 4.6,
        colors: [0x7dd3fc, 0xffe9a8, 0xf0f9ff, 0x93c5fd],
        size: 22,
        opacity: 0.74,
        speed: 0.36,
        seed: 704,
      },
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
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 0.85;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 拱门星盘冰晶微芒与雨天石材湿润 PBR 响应
    seaGlowJewelMat.emissiveIntensity = 0.72 + dusk * 0.55 + night * 0.95 + lightning * 1.1
      + Math.sin(elapsed * 2.6) * 0.18;
    compassGem.rotation.y = elapsed * 0.65;

    const wetT = Math.min(1, rain * 1.15);
    for (let i = 0; i < rainReactiveMats.length; i++) {
      const rm = rainReactiveMats[i];
      rm.mat.roughness = THREE.MathUtils.lerp(rm.dryR, rm.wetR, wetT);
    }

    // 2. 前景海松枝桠、垂花藤与替换后的滨海灌丛随海风摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.016 + wind * 0.036;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.22 + wind * 1.45) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.88 + bs.seed) * boughAmp * 0.45;
    }

    // 3. 别墅半透露台帷幔与领地皇家蓝纹章旗随海风轻拂
    const baseBannerStrength = 0.52 + wind * 1.65;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, baseBannerStrength * ba.mult);
    }

    // 4. 5 处潮汐水镜与露台湿石镜面：联动雨风波动 + 主角踏水微涟漪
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
        const tideBonus = pe.alwaysRipple ? 0.14 : 0;
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.68 + tideBonus + rain * 0.42));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 海雾月光微尘与滨海星萤粒子漂浮
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedGreenBlobs.length; i++) {
      try {
        maskedGreenBlobs[i].obj.visible = maskedGreenBlobs[i].prevVisible;
      } catch (_) {}
    }
    maskedGreenBlobs.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
