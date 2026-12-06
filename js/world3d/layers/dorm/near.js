/**
 * js/world3d/layers/dorm/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 东区宿舍 312号 (dorm) — 前景框景、中景解积木化与地坪阴影精修层（Near Layer · R2, R3, R4, R7）
 *
 * 严格遵循零 import、纯 LF、只增不减、零新增 PointLight 与统一雪瓷冰白×皇家蓝金×暖琥珀配色军规：
 *   1. R2 前景电影级框景（严格位于 z > walkBounds.maxZ = 2.5，中轴视野 100% 通透）：
 *      - 三跨雕花胡桃木与雪瓷哥特拱框（z = 4.18，中央主跨宽 10.8m 完整让出四机位与主视野）
 *      - 左右褶皱皇家蓝×雪青滚边丝绒垂帘与上沿斜垂帘幔（H.createDrapedFabricBanner，晚风轻摆）
 *      - 左前景雕花橡木书桌角（z = 3.62）与右前景雕花木矮凳折毯（z = 3.58）压稳移轴景深角
 *   2. R3 中景室内建筑解积木化：
 *      - 高大雪景飘窗精雕斜角哥特石拱窗套（H.createExtrudedGothicArch）+ 雕花橡木窗台托架
 *      - 后墙胡桃木嵌线浮雕护墙板、踢脚线倒角线脚、腰线鎏金细条、壁炉齿饰线脚与 7 榀屋架雕花柱头
 *      - 东西端墙 312 号寝室门与东楼梯口增补斜角哥特拱券门套
 *   3. R4 暖木地坪微光泽、雪青鎏金软毯流苏与全物件接触阴影：
 *      - 窗下暖木地板柔润光泽薄层 + 中央软毯雪青鎏金双滚边与实例化流苏穗边 + 床边雪青椭圆形编织小地毯
 *      - 全部床脚、书桌、双书椅、床头柜、皮箱、衣帽架、壁炉、高书架、茶几与前景家具底部铺满 H.createContactShadowDecal
 *   4. R7 室内窗棂斜光暖尘（H.createSunbeamDustMotes），随昼夜色温柔亮呼吸。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dorm_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -12.5,
    maxX: 12.5,
    minZ: -2.2,
    maxZ: 2.5,
  };
  const backZ = -3.7;
  // 所有前景框景严格置于 walkBounds.maxZ + 1.0 以上，绝不干涉走道或基底前景椅桌 (z ≈ 3.15)
  const fgArchZ = Math.max((walkBounds.maxZ || 2.5) + 1.68, 4.18);

  // 安全克隆共享 PBR 纹理（绝不污染 worldTex 缓存原件）
  function cloneRepeat(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const walnutBump = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const walnutRough = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const tapestryBump = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;

  const mats = {
    carvedWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x623f28,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.46,
      metalness: 0.06,
    })),
    carvedWalnutRecess: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x523420,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.52,
      metalness: 0.05,
    })),
    warmOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8e5e3b,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.42,
      metalness: 0.05,
    })),
    oakPanelRepeat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x70482d,
      bumpMap: cloneRepeat(walnutBump, 6, 1),
      bumpScale: 0.020,
      roughnessMap: cloneRepeat(walnutRough, 6, 1),
      roughness: 0.46,
      metalness: 0.05,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eef8,
      bumpMap: ashlarBump,
      bumpScale: 0.020,
      roughnessMap: ashlarRough,
      roughness: 0.60,
      metalness: 0.04,
    })),
    marbleMolding: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf2fa,
      bumpMap: marbleBump,
      bumpScale: 0.014,
      roughnessMap: marbleRough,
      roughness: 0.60,
      metalness: 0.04,
    })),
    warmMarbleDentil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xebe5db,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.44,
      metalness: 0.04,
    })),
    spandrelWallpaper: tracker.mat(new THREE.MeshStandardMaterial({
      map: cloneRepeat(
        worldTex && typeof worldTex.damaskWallpaper === 'function'
          ? worldTex.damaskWallpaper('#e8f0fa', '#c3d5ee')
          : null,
        1,
        1
      ),
      ...(worldTex && worldTex.normals && worldTex.normals.tapestry
        ? {
            normalMap: cloneRepeat(worldTex.normals.tapestry, 1, 1),
            normalScale: new THREE.Vector2(0.42, 0.42),
          }
        : {
            bumpMap: cloneRepeat(tapestryBump, 1, 1),
            bumpScale: 0.014,
          }),
      ...(worldTex && worldTex.roughness && worldTex.roughness.tapestry
        ? { roughnessMap: cloneRepeat(worldTex.roughness.tapestry, 1, 1) }
        : {}),
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.02,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2bd69,
      roughness: 0.28,
      metalness: 0.84,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc99c4a,
      roughness: 0.32,
      metalness: 0.84,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1644a8,
      bumpMap: tapestryBump,
      bumpScale: 0.014,
      roughness: 0.82,
      metalness: 0.04,
    })),
    snowCyanFabric: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa4bddc,
      bumpMap: tapestryBump,
      bumpScale: 0.012,
      roughness: 0.88,
      metalness: 0.02,
    })),
    creamLinen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc4b79e,
      roughness: 0.96,
      metalness: 0.01,
    })),
    woodFloorGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff3de,
      roughnessMap: walnutRough,
      roughness: 0.56,
      metalness: 0.03,
      clearcoat: 0.18,
      clearcoatRoughness: 0.44,
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })),
  };

  const swayingFabrics = [];
  const contactShadows = [];

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x12101a } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // ==========================================================================
  // R2. 前景电影级移轴框景（z = 4.18，大幅外推左右柱与垂幔 >= 1.75m，绝不腰斩左侧床铺与右侧壁炉！）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dorm_near_foreground_frame';
  group.add(fgGroup);

  // 2.1 三跨前景雕花木拱框（中央主跨扩宽至 14.80m，内缘 x = -6.95 ~ +7.85，四柱床与壁炉 100% 完整无遮挡）
  const fgArchSpecs = [
    { x: -9.85, width: 5.05 },
    { x: 0.45,  width: 14.80 },
    { x: 10.35, width: 4.30 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 6.55,
      frameWidth: 0.32,
      depth: 0.38,
      springRatio: 0.68,
      color: 0x6b452c,
      accentColor: 0xe2bd69,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, fgArchZ);
    fgGroup.add(arch);
  }

  // 跨间木柱雕花线脚接缝柱、鎏金柱头与顶沿横额（外推至 -7.15 / +8.05）
  const fgPierXs = [-12.52, -7.15, 8.05, 12.62];
  const pierTrimGeo = tracker.geo(new THREE.BoxGeometry(0.40, 4.6, 0.48));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.18, 0.54));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.055, 0.58));
  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const shaft = new THREE.Mesh(pierTrimGeo, mats.carvedWalnut);
    shaft.position.set(px, 2.3, fgArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.warmOakTrim);
    cap.position.set(px, 4.62, fgArchZ);
    const goldBand = new THREE.Mesh(pierGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.74, fgArchZ);
    fgGroup.add(shaft, cap, goldBand);
  }

  // 上沿雕花横枋与鎏金细边线（y = 6.55..7.05，完美贴合前屋坡而不下探主视野）
  const fgHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(25.8, 0.48, 0.50)), mats.oakPanelRepeat);
  fgHeader.position.set(0.05, 6.76, fgArchZ);
  const fgHeaderGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(25.85, 0.05, 0.54)), mats.champagneGold);
  fgHeaderGold.position.set(0.05, 6.52, fgArchZ);
  fgGroup.add(fgHeader, fgHeaderGold);

  // 2.2 前景左右褶皱皇家蓝×雪青滚边窗幔垂帘（前移贴实拱柱背面并配香槟金墙托架，彻底消除帘杆与垂幔浮空！）
  const fgCurtainZ = fgArchZ - 0.25; // z = 3.93（紧贴拱柱背面 z=3.94..3.96）
  const fgCurtainSpecs = [
    // 主视域最左缘：深皇家蓝主幔 + 内叠雪青薄纱伴帘
    { x: -6.72, w: 0.86, h: 4.92, primary: '#1644a8', accent: '#e2bd69', phase: 0.3, tieDir: -1 },
    { x: -6.38, w: 0.44, h: 4.78, primary: '#b9d6f4', accent: '#e2bd69', phase: 1.1, tieDir: -1, zOff: -0.05 },
    // 主视域最右缘：深皇家蓝主幔 + 内叠雪青薄纱伴帘
    { x: 7.62,  w: 0.86, h: 4.92, primary: '#1644a8', accent: '#e2bd69', phase: 2.0, tieDir: 1 },
    { x: 7.28,  w: 0.44, h: 4.78, primary: '#b9d6f4', accent: '#e2bd69', phase: 2.8, tieDir: 1, zOff: -0.05 },
    // 左右外跨护角垂幔
    { x: -12.04, w: 0.82, h: 4.86, primary: '#1644a8', accent: '#e2bd69', phase: 3.6, tieDir: -1 },
    { x: 12.14,  w: 0.82, h: 4.86, primary: '#1644a8', accent: '#e2bd69', phase: 4.5, tieDir: 1 },
  ];

  const tieLoopGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.018, 8, 16));
  const tasselGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 8));
  const rodBracketPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.048, 0.028, 10));
  rodBracketPlateGeo.rotateX(Math.PI * 0.5);
  const rodBracketRingGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 6, 12));
  rodBracketRingGeo.rotateY(Math.PI * 0.5);

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cs = fgCurtainSpecs[i];
    const cz = fgCurtainZ + (cs.zOff || 0);
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cs.w,
      height: cs.h,
      primaryColor: cs.primary,
      accentColor: cs.accent,
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.11,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    drape.position.set(cs.x, 2.86, cz);
    fgGroup.add(drape);
    swayingFabrics.push({ handle: drape, phase: cs.phase, amp: 0.54 });

    // 帘杆两端香槟金墙托架（实连前景拱背/木柱背面 fgArchZ - 0.18）
    const rodY = 2.86 + cs.h * 0.5 + 0.03;
    const armLen = Math.max(0.06, (fgArchZ - 0.18) - cz);
    const armGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, armLen, 8));
    armGeo.rotateX(Math.PI * 0.5);
    const bracketOff = Math.max(0.16, cs.w * 0.42);
    [-bracketOff, bracketOff].forEach((bx) => {
      const bArm = new THREE.Mesh(armGeo, mats.champagneGold);
      bArm.position.set(cs.x + bx, rodY, cz + armLen * 0.5);
      const bPlate = new THREE.Mesh(rodBracketPlateGeo, mats.champagneGold);
      bPlate.position.set(cs.x + bx, rodY, fgArchZ - 0.19);
      const bRing = new THREE.Mesh(rodBracketRingGeo, mats.champagneGold);
      bRing.position.set(cs.x + bx, rodY, cz);
      fgGroup.add(bArm, bPlate, bRing);
    });

    if (!cs.zOff) {
      const tie = new THREE.Mesh(tieLoopGeo, mats.champagneGold);
      tie.rotation.x = Math.PI * 0.5;
      tie.scale.set(1.12, 0.52, 1.0);
      tie.position.set(cs.x, 2.18, cz + 0.04);
      const tassel = new THREE.Mesh(tasselGeo, mats.champagneGold);
      tassel.position.set(cs.x + cs.tieDir * 0.26, 2.02, cz + 0.06);
      fgGroup.add(tie, tassel);
    }
  }

  // 上沿拱肩雪青/皇家蓝滚边斜垂窗幔（贴实拱背 z = fgArchZ - 0.22 并配双端鎏金壁钉花结托座！）
  const swagPinArmGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 8));
  swagPinArmGeo.rotateX(Math.PI * 0.5);
  [
    { x: -5.78, rz: -0.34, phase: 0.8 },
    { x: 6.68,  rz: 0.34,  phase: 2.4 },
  ].forEach((sw) => {
    const swagZ = fgArchZ - 0.22;
    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.48,
      height: 0.60,
      primaryColor: '#1a4bb8',
      accentColor: '#e2bd69',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.07,
      tieBack: false,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    swag.position.set(sw.x, 5.92, swagZ);
    swag.rotation.z = sw.rz;
    fgGroup.add(swag);
    swayingFabrics.push({ handle: swag, phase: sw.phase, amp: 0.30 });

    const cosR = Math.cos(sw.rz);
    const sinR = Math.sin(sw.rz);
    [-0.64, 0.64].forEach((lx) => {
      const ly = 0.24;
      const wx = sw.x + lx * cosR - ly * sinR;
      const wy = 5.92 + lx * sinR + ly * cosR;
      const pinArm = new THREE.Mesh(swagPinArmGeo, mats.champagneGold);
      pinArm.position.set(wx, wy, swagZ + 0.03);
      const pinCap = new THREE.Mesh(rodBracketPlateGeo, mats.champagneGold);
      pinCap.position.set(wx, wy, swagZ - 0.01);
      fgGroup.add(pinArm, pinCap);
    });
  });

  // ==========================================================================
  // R3. 中景室内建筑解积木化：
  //     哥特斜角拱窗套 + 雕花窗台托架 + 木质嵌线护墙板 + 踢脚线/檐口线脚 + 屋架装饰
  // ==========================================================================
  const archGroup = new THREE.Group();
  archGroup.name = 'dorm_near_midground_architecture';
  group.add(archGroup);

  // 3.1 雪景飘窗斜角雪瓷哥特拱窗套（后移至 z = backZ + 0.04, depth = 0.22 彻底让开深蓝绒帘，隐藏低模黑点拱尖改用雪瓷雕花哥特拱心石！）
  const bayWindowArch = H.createExtrudedGothicArch(tracker, {
    width: 4.24,
    height: 4.62,
    frameWidth: 0.22,
    depth: 0.22,
    springRatio: 0.72,
    color: 0xe6eef8,
    accentColor: 0xe2bd69,
    tracery: false,
    stainedGlass: false,
    pillarBases: false,
    withShadow: false,
  });
  bayWindowArch.position.set(2.6, 0.94, backZ + 0.04);
  bayWindowArch.traverse((obj) => {
    if (!obj || !obj.isMesh) return;
    obj.castShadow = false;
    // 隐藏默认 6 边小柱拱心石与暗反光八面体小黑点，交由下方精雕雪瓷哥特拱心石无缝收束双弧交点
    if (obj.geometry && (obj.geometry.type === 'OctahedronGeometry' || obj.geometry.type === 'CylinderGeometry')) {
      obj.visible = false;
      return;
    }
    // 飘窗石拱材质微提粗糙度并柔化窄倒角法线，彻底消除窄斜面 1px 闪烁白点
    const matsList = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let mi = 0; mi < matsList.length; mi++) {
      const m = matsList[mi];
      if (!m || !m.isMeshStandardMaterial) continue;
      if ((m.metalness || 0) < 0.35) {
        m.roughness = Math.max(m.roughness || 0, m.roughnessMap ? 0.74 : 0.60);
        if (m.normalScale && typeof m.normalScale.set === 'function') {
          m.normalScale.set(0.32, 0.32);
        }
      } else {
        m.roughness = Math.max(m.roughness || 0, 0.48);
        if (typeof m.envMapIntensity === 'number') m.envMapIntensity = Math.min(m.envMapIntensity, 0.95);
      }
      m.needsUpdate = true;
    }
  });
  archGroup.add(bayWindowArch);

  // 直接复用 dorm.js 后墙实际壁纸材质（零色差零反光差异），按后墙米数换算世界 UV 浑然一体！
  let sharedBackWallMat = null;
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.traverse((obj) => {
      if (sharedBackWallMat || !obj || !obj.isMesh || !obj.material) return;
      if (
        obj.geometry &&
        obj.geometry.type === 'BoxGeometry' &&
        Math.abs(obj.position.z - backZ) < 0.05 &&
        obj.position.y > 4.0 &&
        obj.material.map
      ) {
        sharedBackWallMat = obj.material;
      }
    });
  }
  const spandrelMat = sharedBackWallMat || mats.spandrelWallpaper;

  // 单一连通实心拱肩墙饰板（后退至 z = backZ - 0.04, depth = 0.14 -> 前面退到 backZ + 0.03，与石拱前脸 backZ + 0.15 拉开 12cm 净空彻底消灭全弧 Z-fighting 与中缝！）
  const spSpringY = 4.62 * 0.72; // 3.3264 (world y = 4.2664)
  const spMidHalfW = 2.12 + 0.22 * 0.50; // 2.23 (精确嵌于石拱中线，绝不露出玻璃内缘亦绝不透缝)
  const spMidApexY = (4.62 + (4.62 - 0.22 * 1.15)) * 0.5; // 4.4935
  const spMidRise = spMidApexY - spSpringY;
  const spTopY = 4.70; // world y = 5.64 (> 5.55 额墙下沿)
  const spOuterHalfW = 2.38;

  const spandrelUnifiedShape = new THREE.Shape();
  spandrelUnifiedShape.moveTo(-spOuterHalfW, spSpringY - 0.06);
  spandrelUnifiedShape.lineTo(-spOuterHalfW, spTopY);
  spandrelUnifiedShape.lineTo(spOuterHalfW, spTopY);
  spandrelUnifiedShape.lineTo(spOuterHalfW, spSpringY - 0.06);
  spandrelUnifiedShape.lineTo(spMidHalfW, spSpringY - 0.06);
  spandrelUnifiedShape.lineTo(spMidHalfW, spSpringY);
  spandrelUnifiedShape.quadraticCurveTo(spMidHalfW, spSpringY + spMidRise * 0.62, 0, spMidApexY);
  spandrelUnifiedShape.quadraticCurveTo(-spMidHalfW, spSpringY + spMidRise * 0.62, -spMidHalfW, spSpringY);
  spandrelUnifiedShape.lineTo(-spMidHalfW, spSpringY - 0.06);
  spandrelUnifiedShape.closePath();

  const spGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelUnifiedShape, {
    depth: 0.14,
    bevelEnabled: false,
    curveSegments: 28,
  }));
  spGeo.translate(0, 0, -0.07);
  {
    // 严格同步 dorm.js 统一世界米制壁纸瓦片尺度 (WALLPAPER_TILE_M = 1.80m)，确保左墙/拱肩/额墙/右墙菱格 100% 连续零接缝
    const WALLPAPER_TILE_M = 1.80;
    const spPos = spGeo.attributes.position;
    const spUv = spGeo.attributes.uv;
    if (spPos && spUv) {
      for (let i = 0; i < spPos.count; i++) {
        const wx = 2.6 + spPos.getX(i);
        const wy = 0.94 + spPos.getY(i);
        spUv.setXY(i, (wx + 13.4) / WALLPAPER_TILE_M, (wy - 1.55) / WALLPAPER_TILE_M);
      }
      spUv.needsUpdate = true;
    }
  }
  const spMesh = new THREE.Mesh(spGeo, spandrelMat);
  spMesh.position.set(2.6, 0.94, backZ - 0.04);
  spMesh.receiveShadow = false;
  archGroup.add(spMesh);

  // 拱尖雪瓷雕花哥特拱心石（Keystone）：阶梯倒角雪瓷主体 + 冠檐线脚 + 柔和暖金菱花浮雕，自然收束双弧交点零黑点！
  const archKeystoneGroup = new THREE.Group();
  archKeystoneGroup.position.set(2.6, 0.94 + spMidApexY, backZ + 0.04);
  const ksShape = new THREE.Shape();
  ksShape.moveTo(-0.082, -0.175);
  ksShape.lineTo(0.082, -0.175);
  ksShape.lineTo(0.118, 0.02);
  ksShape.lineTo(0.142, 0.185);
  ksShape.lineTo(-0.142, 0.185);
  ksShape.lineTo(-0.118, 0.02);
  ksShape.closePath();
  const ksGeo = tracker.geo(new THREE.ExtrudeGeometry(ksShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
  }));
  ksGeo.translate(0, 0, -0.12);
  const ksBody = new THREE.Mesh(ksGeo, mats.marbleMolding);
  const ksCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.052, 0.30)), mats.marbleMolding);
  ksCap.position.set(0, 0.205, 0.01);
  const ksTablet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.135, 0.22, 0.024)), mats.porcelainStone);
  ksTablet.position.set(0, 0.005, 0.142);
  const ksWarmGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xebd084,
    emissive: 0x5c4618,
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.72,
  }));
  const ksFleuron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.016, 8)), ksWarmGoldMat);
  ksFleuron.rotation.x = Math.PI * 0.5;
  ksFleuron.scale.set(0.88, 1.0, 1.32);
  ksFleuron.position.set(0, 0.008, 0.156);
  const ksCapGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.018, 0.31)), ksWarmGoldMat);
  ksCapGold.position.set(0, 0.172, 0.01);
  archKeystoneGroup.add(ksBody, ksCap, ksTablet, ksFleuron, ksCapGold);
  archGroup.add(archKeystoneGroup);

  // 飘窗雕花橡木窗台沿线脚 + 4 座雕花木托架（前缘严格控制在 z_local <= 0.45，绝不顶撞前移后的深蓝绒帘！）
  const sillMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.92, 0.075, 0.22)), mats.warmOakTrim);
  sillMolding.position.set(2.6, 0.89, backZ + 0.34);
  const sillGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.86, 0.025, 0.22)), mats.champagneGold);
  sillGoldLine.position.set(2.6, 0.84, backZ + 0.345);
  archGroup.add(sillMolding, sillGoldLine);

  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.38, 0.22));
  const corbelBeadGeo = tracker.geo(new THREE.SphereGeometry(0.050, 8, 8));
  [0.62, 1.92, 3.28, 4.58].forEach((cx) => {
    const cb = new THREE.Mesh(corbelGeo, mats.carvedWalnut);
    cb.position.set(cx, 0.68, backZ + 0.32);
    const bead = new THREE.Mesh(corbelBeadGeo, mats.champagneGold);
    bead.position.set(cx, 0.50, backZ + 0.39);
    archGroup.add(cb, bead);
  });

  // 飘窗坐垫下方雪白凹框嵌板（3 格对称护墙凹框）
  [-1.36, 0, 1.36].forEach((ox) => {
    const outerP = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.56, 0.04)), mats.marbleMolding);
    outerP.position.set(2.6 + ox, 0.46, backZ + 0.34);
    const innerP = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.38, 0.05)), mats.porcelainStone);
    innerP.position.set(2.6 + ox, 0.46, backZ + 0.345);
    archGroup.add(outerP, innerP);
  });

  // 3.2 后墙连续统一深胡桃木浮雕嵌线护墙板、鎏金腰线压条与阶梯踢脚线（彻底移除与 dorm.js 贯通托梁打架的错位冠檐断层！）
  const wainscotPanels = [
    // 后墙左段连续节拍深胡桃木嵌线格（避开木柱中心 -12.2 / -8.95 / -4.30）
    { x: -11.30, w: 1.18 },
    { x: -9.85,  w: 1.18 },
    { x: -8.02,  w: 1.18 },
    { x: -6.62,  w: 1.18 },
    { x: -5.22,  w: 1.18 },
    { x: -3.40,  w: 1.18 },
    { x: -2.02,  w: 1.18 },
    { x: -0.64,  w: 1.18 },
    // 后墙右段连续节拍深胡桃木嵌线格
    { x: 5.38,   w: 0.96 },
    { x: 8.97,   w: 0.34 },
    { x: 11.46,  w: 0.88 },
    { x: 12.76,  w: 0.56 },
  ];
  const panelFrameMat = mats.carvedWalnut;
  const panelInnerMat = mats.carvedWalnutRecess;
  for (let i = 0; i < wainscotPanels.length; i++) {
    const wp = wainscotPanels[i];
    const outerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w, 1.06, 0.042)), panelFrameMat);
    outerBox.position.set(wp.x, 0.84, backZ + 0.175);
    const innerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.16, 0.84, 0.050)), panelInnerMat);
    innerBox.position.set(wp.x, 0.84, backZ + 0.179);
    const topBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.08, 0.020, 0.056)), mats.antiqueBrass);
    topBead.position.set(wp.x, 1.32, backZ + 0.182);
    const botBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.08, 0.016, 0.054)), mats.carvedWalnut);
    botBead.position.set(wp.x, 0.36, backZ + 0.182);
    archGroup.add(outerBox, innerBox, topBead, botBead);
  }

  // 后墙连续护墙鎏金细腰线 + 阶梯式踢脚线（顶部冠檐统一归 dorm.js 贯通托梁与金线，零错位零断层！）
  const wallSpans = [
    { cx: -6.5, w: 13.75 },
    { cx: 9.1,  w: 8.55 },
  ];
  for (let i = 0; i < wallSpans.length; i++) {
    const sp = wallSpans[i];
    const goldChair = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.028, 0.44)), mats.champagneGold);
    goldChair.position.set(sp.cx, 1.615, backZ + 0.05);
    const baseCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.055, 0.46)), mats.carvedWalnut);
    baseCap.position.set(sp.cx, 0.18, backZ + 0.06);
    archGroup.add(goldChair, baseCap);
  }

  // 左右侧墙护墙腰线与阶梯踢脚线
  [-13.10, 13.10].forEach((sx) => {
    const sideChair = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.10, 8.6)), mats.carvedWalnut);
    sideChair.position.set(sx, 1.56, 0.4);
    const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.028, 8.6)), mats.champagneGold);
    sideGold.position.set(sx, 1.62, 0.4);
    const sideBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.16, 8.6)), mats.carvedWalnut);
    sideBase.position.set(sx, 0.08, 0.4);
    archGroup.add(sideChair, sideGold, sideBase);
  });

  // 3.3 屋架后墙承重木柱：雕花深胡桃木多阶柱座 + 细金腰线（彻底替换突兀惨白水泥砖脚！）
  const trussPostXs = [-12.2, -8.95, -4.30, 12.2];
  const trussRoofXs = [-12.2, -8.95, -4.30, -1.35, 5.65, 9.10, 12.2];
  const postBaseLowerGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.14, 0.44));
  const postBaseMidGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.11, 0.38));
  const postBaseTrimGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.04, 0.36));
  const postBaseGoldGeo = tracker.geo(new THREE.BoxGeometry(0.39, 0.022, 0.39));
  const postBaseBrassGeo = tracker.geo(new THREE.BoxGeometry(0.43, 0.018, 0.43));
  const postCapGeo = tracker.geo(new THREE.BoxGeometry(0.40, 0.14, 0.40));
  const postGoldGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.036, 0.42));
  const tieBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.08, 0));
  for (let i = 0; i < trussPostXs.length; i++) {
    const tx = trussPostXs[i];
    const pBaseLower = new THREE.Mesh(postBaseLowerGeo, mats.carvedWalnut);
    pBaseLower.position.set(tx, 0.07, backZ + 0.15);
    const pBaseBrass = new THREE.Mesh(postBaseBrassGeo, mats.antiqueBrass);
    pBaseBrass.position.set(tx, 0.142, backZ + 0.15);
    const pBaseMid = new THREE.Mesh(postBaseMidGeo, mats.carvedWalnut);
    pBaseMid.position.set(tx, 0.198, backZ + 0.15);
    const pBaseGold = new THREE.Mesh(postBaseGoldGeo, mats.champagneGold);
    pBaseGold.position.set(tx, 0.256, backZ + 0.15);
    const pBaseTrim = new THREE.Mesh(postBaseTrimGeo, mats.warmOakTrim);
    pBaseTrim.position.set(tx, 0.278, backZ + 0.15);
    const pCap = new THREE.Mesh(postCapGeo, mats.warmOakTrim);
    pCap.position.set(tx, 6.24, backZ + 0.15);
    const pGold = new THREE.Mesh(postGoldGeo, mats.champagneGold);
    pGold.position.set(tx, 6.14, backZ + 0.15);
    const pMidGold = new THREE.Mesh(postGoldGeo, mats.antiqueBrass);
    pMidGold.position.set(tx, 1.56, backZ + 0.15);
    archGroup.add(pBaseLower, pBaseBrass, pBaseMid, pBaseGold, pBaseTrim, pCap, pGold, pMidGold);
  }
  for (let i = 0; i < trussRoofXs.length; i++) {
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.champagneGold);
    tieBoss.position.set(trussRoofXs[i], 6.38, 0.4);
    tieBoss.scale.set(1.15, 0.65, 1.15);
    archGroup.add(tieBoss);
  }

  // 3.4 壁炉架暖象牙石膏齿饰与紧贴台面前沿的纤细鎏金压线（清理原悬空 mantelGoldTrim 青白双层夹层！）
  const mantelDentilGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.068, 0.09));
  const mantelDentilInst = new THREE.InstancedMesh(mantelDentilGeo, mats.warmMarbleDentil, 11);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < 11; i++) {
    tmpDummy.position.set(6.15 + i * 0.25, 2.21, -2.41);
    tmpDummy.rotation.set(0, 0, 0);
    tmpDummy.scale.set(1, 1, 1);
    tmpDummy.updateMatrix();
    mantelDentilInst.setMatrixAt(i, tmpDummy.matrix);
  }
  mantelDentilInst.instanceMatrix.needsUpdate = true;
  const mantelFrontGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.24, 0.022, 0.026)), mats.champagneGold);
  mantelFrontGoldLine.position.set(7.4, 2.36, -2.268);
  archGroup.add(mantelDentilInst, mantelFrontGoldLine);

  // 左侧宿舍主门斜角哥特门券套（外扩内净宽至 2.32m、总高 5.52m，完整包覆 doorFrame）
  const leftDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 2.32,
    height: 5.52,
    frameWidth: 0.22,
    depth: 0.26,
    springRatio: 0.70,
    color: 0xeef5fd,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  leftDoorArch.position.set(-13.02, 0, 0.9);
  leftDoorArch.rotation.y = Math.PI * 0.5;
  archGroup.add(leftDoorArch);

  // ==========================================================================
  // R4. 暖木地坪微光泽、雪青鎏金软毯流苏与全物件接触阴影（H.createContactShadowDecal）
  // ==========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'dorm_near_floor_and_rug';
  group.add(floorGroup);

  // 4.1 飘窗前与壁炉前暖木地板柔润上蜡反光薄层（承接窗光与炉火微辉）
  const windowWoodGlaze = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 3.8)), mats.woodFloorGlaze);
  windowWoodGlaze.rotation.x = -Math.PI * 0.5;
  windowWoodGlaze.position.set(2.6, 0.005, -1.55);
  const hearthWoodGlaze = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 2.8)), mats.woodFloorGlaze);
  hearthWoodGlaze.rotation.x = -Math.PI * 0.5;
  hearthWoodGlaze.position.set(7.4, 0.005, -1.25);
  floorGroup.add(windowWoodGlaze, hearthWoodGlaze);

  // 4.2 中央皇家蓝软毯精修：雪青×香槟金双层织锦滚边 + 实例化细腻流苏穗边
  const rugCx = 0.3;
  const rugCz = 0.35;
  const rugW = 11.4;
  const rugD = 4.4;
  const rugTopY = 0.030;

  // 四边柔和织锦丝线镶边（低对比贴绒，零塑料反光条与零 Z-fighting）
  const borderBarX = tracker.geo(new THREE.BoxGeometry(rugW - 0.16, 0.003, 0.064));
  const borderBarZ = tracker.geo(new THREE.BoxGeometry(0.064, 0.003, rugD - 0.16));
  const innerBarX = tracker.geo(new THREE.BoxGeometry(rugW - 0.56, 0.003, 0.036));
  const innerBarZ = tracker.geo(new THREE.BoxGeometry(0.036, 0.003, rugD - 0.56));

  [-rugD * 0.5 + 0.12, rugD * 0.5 - 0.12].forEach((oz) => {
    const bx = new THREE.Mesh(borderBarX, mats.snowCyanFabric);
    bx.position.set(rugCx, rugTopY - 0.001, rugCz + oz);
    floorGroup.add(bx);
  });
  [-rugW * 0.5 + 0.12, rugW * 0.5 - 0.12].forEach((ox) => {
    const bz = new THREE.Mesh(borderBarZ, mats.snowCyanFabric);
    bz.position.set(rugCx + ox, rugTopY - 0.001, rugCz);
    floorGroup.add(bz);
  });
  [-rugD * 0.5 + 0.30, rugD * 0.5 - 0.30].forEach((oz) => {
    const ix = new THREE.Mesh(innerBarX, mats.champagneGold);
    ix.position.set(rugCx, rugTopY, rugCz + oz);
    floorGroup.add(ix);
  });
  [-rugW * 0.5 + 0.30, rugW * 0.5 - 0.30].forEach((ox) => {
    const iz = new THREE.Mesh(innerBarZ, mats.champagneGold);
    iz.position.set(rugCx + ox, rugTopY, rugCz);
    floorGroup.add(iz);
  });

  // 左右两侧贴地手工暖金米白穗束流苏带（20 束 × repeat 3.5 ≈ 70 束可读穗束，高对比暗缝防 Mipmap 糊成灰白雾边！）
  function createSilkFringeTextures() {
    if (typeof document === 'undefined' || !document.createElement) return { map: null, alphaMap: null };
    const w = 128;
    const h = 512;
    const colC = document.createElement('canvas');
    colC.width = w;
    colC.height = h;
    const cCtx = colC.getContext('2d');
    const alpC = document.createElement('canvas');
    alpC.width = w;
    alpC.height = h;
    const aCtx = alpC.getContext('2d');
    if (!cCtx || !aCtx) return { map: null, alphaMap: null };

    // 暗暖木影衬底（避免双线性插值与 Mipmap 在穗束透明边缘渗出灰白雾）
    cCtx.fillStyle = '#625039';
    cCtx.fillRect(0, 0, w, h);
    aCtx.fillStyle = '#000000';
    aCtx.fillRect(0, 0, w, h);

    // 靠毯边暖金手工锁边结带（u = 0..0.11）
    const hemGrad = cCtx.createLinearGradient(0, 0, 16, 0);
    hemGrad.addColorStop(0.0, '#cbb486');
    hemGrad.addColorStop(0.65, '#dfd0ab');
    hemGrad.addColorStop(1.0, '#8d754e');
    cCtx.fillStyle = hemGrad;
    cCtx.fillRect(0, 0, 15, h);
    aCtx.fillStyle = '#f2f2f2';
    aCtx.fillRect(0, 0, 13, h);

    // 20 束清晰可读暖金米白手工穗束（每束宽 ~11px，束间保留清晰暗缝）
    const strands = 20;
    const slotH = h / strands;
    let seed = 4129;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < strands; i++) {
      const y0 = (i + 0.5) * slotH;
      const len = w * (0.78 + rand() * 0.16);
      const sway = (rand() - 0.5) * 4.4;
      const baseThick = 8.4 + rand() * 1.8;
      const shade = Math.round(218 + (rand() - 0.5) * 20);

      // 束间根部暗槽投影，强化束与束之间的视觉分割
      cCtx.fillStyle = '#4f3f2c';
      cCtx.fillRect(10, y0 - slotH * 0.5, 8, 4.5);

      // 穗束根部圆润编织结节
      cCtx.fillStyle = `rgb(${shade - 18}, ${shade - 28}, ${shade - 48})`;
      cCtx.beginPath();
      cCtx.ellipse(15, y0, 5.2, baseThick * 0.54, 0, 0, Math.PI * 2);
      cCtx.fill();
      aCtx.fillStyle = '#f4f4f4';
      aCtx.beginPath();
      aCtx.ellipse(15, y0, 5.4, baseThick * 0.56, 0, 0, Math.PI * 2);
      aCtx.fill();

      // 外缘极细暗棕投影轮廓（在斜视角下凸显每一束独立轮廓）
      cCtx.strokeStyle = 'rgba(72, 56, 36, 0.85)';
      cCtx.lineWidth = baseThick + 2.4;
      cCtx.lineCap = 'round';
      cCtx.beginPath();
      cCtx.moveTo(14, y0);
      cCtx.quadraticCurveTo(len * 0.52, y0 + sway * 0.55, len, y0 + sway);
      cCtx.stroke();

      // 穗束主色暖金米白渐变
      const cGrad = cCtx.createLinearGradient(12, y0, len, y0);
      cGrad.addColorStop(0.0, `rgb(${shade - 12}, ${shade - 22}, ${shade - 42})`);
      cGrad.addColorStop(0.45, `rgb(${Math.min(250, shade + 18)}, ${Math.min(242, shade + 8)}, ${shade - 14})`);
      cGrad.addColorStop(0.85, `rgb(${Math.min(244, shade + 10)}, ${shade - 2}, ${shade - 24})`);
      cGrad.addColorStop(1.0, `rgb(${shade - 10}, ${shade - 20}, ${shade - 40})`);
      cCtx.strokeStyle = cGrad;
      cCtx.lineWidth = baseThick;
      cCtx.lineCap = 'round';
      cCtx.beginPath();
      cCtx.moveTo(14, y0);
      cCtx.quadraticCurveTo(len * 0.52, y0 + sway * 0.55, len, y0 + sway);
      cCtx.stroke();

      // 束内 2 道柔亮丝缕高光纹理，增强手工捻绳细节
      [-0.24, 0.22].forEach((off, oi) => {
        cCtx.strokeStyle = oi === 0
          ? `rgba(255, 248, 230, 0.65)`
          : `rgba(148, 122, 82, 0.48)`;
        cCtx.lineWidth = 1.8;
        cCtx.beginPath();
        cCtx.moveTo(16, y0 + off * baseThick);
        cCtx.quadraticCurveTo(len * 0.54, y0 + sway * 0.55 + off * baseThick * 0.85, len * 0.94, y0 + sway + off * baseThick * 0.65);
        cCtx.stroke();
      });

      // Alpha：束体清晰扎实，梢端柔和羽化，束间彻底留黑透明
      const aGrad = aCtx.createLinearGradient(12, y0, len, y0);
      aGrad.addColorStop(0.0, '#f8f8f8');
      aGrad.addColorStop(0.72, '#ededed');
      aGrad.addColorStop(0.90, '#888888');
      aGrad.addColorStop(1.0, '#000000');
      aCtx.strokeStyle = aGrad;
      aCtx.lineWidth = baseThick + 0.6;
      aCtx.lineCap = 'round';
      aCtx.beginPath();
      aCtx.moveTo(14, y0);
      aCtx.quadraticCurveTo(len * 0.52, y0 + sway * 0.55, len, y0 + sway);
      aCtx.stroke();
    }

    const colTex = new THREE.CanvasTexture(colC);
    colTex.wrapS = THREE.ClampToEdgeWrapping;
    colTex.wrapT = THREE.RepeatWrapping;
    colTex.repeat.set(1, 3.5);
    colTex.anisotropy = 8;
    colTex.colorSpace = THREE.SRGBColorSpace;
    colTex.needsUpdate = true;

    const alpTex = new THREE.CanvasTexture(alpC);
    alpTex.wrapS = THREE.ClampToEdgeWrapping;
    alpTex.wrapT = THREE.RepeatWrapping;
    alpTex.repeat.set(1, 3.5);
    alpTex.anisotropy = 8;
    alpTex.needsUpdate = true;

    return { map: tracker.tex(colTex), alphaMap: tracker.tex(alpTex) };
  }

  const silkFringeTex = createSilkFringeTextures();
  const silkFringeMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(silkFringeTex.map ? { map: silkFringeTex.map } : {}),
    ...(silkFringeTex.alphaMap ? { alphaMap: silkFringeTex.alphaMap } : {}),
    color: silkFringeTex.map ? 0xfaf2e2 : 0xc4b79e,
    transparent: true,
    opacity: silkFringeTex.alphaMap ? 0.96 : 0.72,
    alphaTest: silkFringeTex.alphaMap ? 0.06 : 0.0,
    roughness: 0.92,
    metalness: 0.01,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const fringeW = 0.15;
  const fringeLen = rugD - 0.08;
  // u = 0 贴毯边（y = 0.019），u = 1 柔和垂落木地板（y = 0.006）
  const fringeStripGeo = tracker.geo(new THREE.PlaneGeometry(fringeW, fringeLen, 4, 1));
  fringeStripGeo.rotateX(-Math.PI * 0.5);
  {
    const fPos = fringeStripGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const lx = fPos.getX(i);
      const t = Math.max(0, Math.min(1, (lx + fringeW * 0.5) / fringeW)); // 0 inner -> 1 outer
      const yDrop = 0.019 * Math.pow(1 - t, 1.45) + 0.006 * (1 - Math.pow(1 - t, 1.45));
      fPos.setY(i, yDrop);
    }
    fPos.needsUpdate = true;
    fringeStripGeo.computeVertexNormals();
  }
  const fringeRight = new THREE.Mesh(fringeStripGeo, silkFringeMat);
  fringeRight.position.set(rugCx + rugW * 0.5 + fringeW * 0.5 - 0.012, 0, rugCz);
  const fringeLeft = new THREE.Mesh(fringeStripGeo, silkFringeMat);
  fringeLeft.rotation.y = Math.PI;
  fringeLeft.position.set(rugCx - rugW * 0.5 - fringeW * 0.5 + 0.012, 0, rugCz);
  floorGroup.add(fringeLeft, fringeRight);

  // 4.3 床畔雪青椭圆形编织软垫小地毯（补全同心麻花编织织锦 Canvas2D 纹理，承接床脚与棉拖鞋，告别纯色塑料圆饼！）
  function createBraidedBedsideRugTexture() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 512;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    const cx = sz * 0.5;
    const cy = sz * 0.5;

    // 柔和雪青编织底盘
    g2d.fillStyle = '#9bb8d8';
    g2d.fillRect(0, 0, sz, sz);

    // 18 道同心麻花编织环带（皇家蓝 / 冰青 / 暖米 / 香槟金交错编织质感）
    const ringColors = [
      '#1e3c82', '#264999', '#1b3574', '#3158ab',
      '#213f88', '#3c67ba', '#1d397c', '#2a4ea2',
      '#c8ab66', '#21408b', '#87aad2', '#a5c1df',
      '#7da2cc', '#c9ae6d', '#9bb9d8', '#759ac6',
      '#b2cae4', '#86a8cf',
    ];
    for (let rIdx = ringColors.length - 1; rIdx >= 0; rIdx--) {
      const rOuter = ((rIdx + 1) / ringColors.length) * (sz * 0.49);
      const rMid = ((rIdx + 0.5) / ringColors.length) * (sz * 0.49);
      g2d.fillStyle = ringColors[rIdx];
      g2d.beginPath();
      g2d.arc(cx, cy, rOuter, 0, Math.PI * 2);
      g2d.fill();

      // 编织针脚斜纹压痕
      const stitches = Math.max(24, Math.floor(rMid * 0.72));
      g2d.strokeStyle = rIdx === 8 || rIdx === 13 ? 'rgba(255, 245, 210, 0.55)' : 'rgba(12, 24, 58, 0.30)';
      g2d.lineWidth = 2.0;
      for (let s = 0; s < stitches; s++) {
        const a0 = (s / stitches) * Math.PI * 2;
        const a1 = a0 + (Math.PI * 2 / stitches) * 0.62;
        g2d.beginPath();
        g2d.moveTo(cx + Math.cos(a0) * (rMid - 5.5), cy + Math.sin(a0) * (rMid - 5.5));
        g2d.lineTo(cx + Math.cos(a1) * (rMid + 5.5), cy + Math.sin(a1) * (rMid + 5.5));
        g2d.stroke();
      }
      g2d.strokeStyle = 'rgba(232, 244, 255, 0.24)';
      g2d.lineWidth = 1.2;
      g2d.beginPath();
      g2d.arc(cx, cy, rOuter - 1.2, 0, Math.PI * 2);
      g2d.stroke();
    }

    // 中心八角淡金雪晶刺绣星芒
    g2d.strokeStyle = 'rgba(235, 206, 130, 0.72)';
    g2d.lineWidth = 2.4;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const len = k % 2 === 0 ? 48 : 30;
      g2d.beginPath();
      g2d.moveTo(cx, cy);
      g2d.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      g2d.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const braidedRugTex = createBraidedBedsideRugTexture();
  const braidedRugTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(braidedRugTex ? { map: braidedRugTex } : {}),
    color: braidedRugTex ? 0xffffff : 0x264896,
    bumpMap: cloneRepeat(tapestryBump, 4, 4),
    bumpScale: 0.020,
    roughness: 0.92,
    metalness: 0.02,
  }));

  const bedsideRugGroup = new THREE.Group();
  bedsideRugGroup.position.set(-7.26, 0.012, -0.50);
  const brOuter = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.20, 0.016, 32)), mats.snowCyanFabric);
  brOuter.scale.set(1.18, 1.0, 0.68);
  brOuter.receiveShadow = true;
  const brWovenTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.17, 36)), braidedRugTopMat);
  brWovenTop.rotation.x = -Math.PI * 0.5;
  brWovenTop.scale.set(1.18, 0.68, 1.0);
  brWovenTop.position.y = 0.010;
  brWovenTop.receiveShadow = true;
  const brGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.011, 6, 36)), mats.champagneGold);
  brGold.rotation.x = Math.PI * 0.5;
  brGold.scale.set(1.18, 0.68, 1.0);
  brGold.position.y = 0.011;
  bedsideRugGroup.add(brOuter, brWovenTop, brGold);
  floorGroup.add(bedsideRugGroup);

  // 4.4 全场所有床脚、书桌、椅子、衣柜/衣帽架、书架、壁炉、皮箱、前景家具接触阴影（与校准后坐标 100% 同步！）
  const shadowSpecs = [
    // 雕花四柱床主体 + 2 根前床柱压地阴影（同步 bedGroup x = -7.42, z = -2.08, bedW = 2.48, bedL = 2.36）
    { x: -7.42, z: -2.08, w: 3.00, d: 2.82, op: 0.46, y: 0.009, shape: 'rect' },
    { x: -8.66, z: -0.90, w: 0.42, d: 0.42, op: 0.42, y: 0.011, shape: 'oval' },
    { x: -6.18, z: -0.90, w: 0.42, d: 0.42, op: 0.42, y: 0.011, shape: 'oval' },
    // 床畔拱盖复古行李皮箱（同步 x = -9.60, z = -2.72）
    { x: -9.60, z: -2.72, w: 1.38, d: 0.82, op: 0.44, y: 0.009, shape: 'rect', rotY: 0.18 },
    // 床头柜（同步 x = -5.06, z = -2.76, 紧凑 0.78×0.58）
    { x: -5.06, z: -2.76, w: 1.08, d: 0.86, op: 0.44, y: 0.009, shape: 'rect' },
    // 双人橡木书桌整底 + 左右抽屉墩加深阴影
    { x: -2.20, z: -2.88, w: 4.00, d: 1.52, op: 0.44, y: 0.009, shape: 'rect' },
    { x: -3.53, z: -2.88, w: 1.00, d: 1.34, op: 0.42, y: 0.010, shape: 'rect' },
    { x: -0.87, z: -2.88, w: 1.00, d: 1.34, op: 0.42, y: 0.010, shape: 'rect' },
    // 两把橡木书椅（同步收拢于双柜墩净空内 x = -2.76 / -1.62）
    { x: -2.76, z: -2.16, w: 0.86, d: 0.84, op: 0.26, y: 0.008, shape: 'oval' },
    { x: -1.62, z: -2.04, w: 0.86, d: 0.84, op: 0.26, y: 0.008, shape: 'oval' },
    // 飘窗底座前缘压地阴影
    { x: 2.60,  z: -3.44, w: 5.15, d: 0.95, op: 0.40, y: 0.009, shape: 'rect' },
    // 衣帽架底座（同步外移至 x = 5.68, z = -2.25，零窗帘/壁炉穿模！）
    { x: 5.68,  z: -2.25, w: 0.86, d: 0.86, op: 0.44, y: 0.010, shape: 'oval' },
    // 雪白雕刻壁炉与炉前护网
    { x: 7.40,  z: -2.88, w: 3.35, d: 1.42, op: 0.46, y: 0.009, shape: 'rect' },
    // 高大橡木书架（同步 dorm.js 外移 +0.08m 至 x = 10.43 与微收宽至 2.30m）
    { x: 10.43, z: -3.12, w: 2.74, d: 1.16, op: 0.46, y: 0.009, shape: 'rect' },
    // 基底前景翼背扶手椅、编织毛线篮、右三足圆边几
    { x: -9.55, z: 3.12,  w: 1.32, d: 1.24, op: 0.44, y: 0.009, shape: 'oval' },
    { x: -8.38, z: 3.22,  w: 0.82, d: 0.82, op: 0.38, y: 0.009, shape: 'oval' },
    { x: 9.55,  z: 3.12,  w: 1.06, d: 1.06, op: 0.42, y: 0.009, shape: 'oval' },
    // 中央软毯外圈柔和贴地阴影 + 床边小地毯贴地阴影
    { x: rugCx, z: rugCz, w: rugW + 0.56, d: rugD + 0.48, op: 0.24, y: 0.006, shape: 'rect' },
    { x: -7.26, z: -0.50, w: 2.95, d: 1.75, op: 0.24, y: 0.007, shape: 'oval' },
  ];
  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    addContactShadow(s.x, s.z, s.w, s.d, s.op, { shape: s.shape, y: s.y, rotY: s.rotY || 0 });
  }
  // 保留的后墙承重柱底阴影（严格同步 trussPostXs）
  for (let i = 0; i < trussPostXs.length; i++) {
    addContactShadow(trussPostXs[i], backZ + 0.22, 0.76, 0.64, 0.32, { shape: 'rect', y: 0.008 });
  }

  // 4.5 希尔维亚单一丝滑高斯羽化深靛蓝贴地接触阴影（纯 RGBA map 零 alphaMap 硬边、零双圆韦恩叠缝，精准贴合双靴投影基线！）
  function createUnifiedSylviaContactShadowTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    const img = g2d.createImageData(sz, sz);
    const data = img.data;
    const half = (sz - 1) * 0.5;
    // 统一横向平滑胶囊-高斯核：暗核横向均匀覆盖希尔维亚左右靴底（x ∈ [-0.36, +0.35]），四周纯高斯 × 二次窗衰减至 0，绝对零硬边零叠缝！
    const coreHalfSpanX = 0.25;
    for (let y = 0; y < sz; y++) {
      const nz = (y - half) / half; // -1..1
      for (let x = 0; x < sz; x++) {
        const nx = (x - half) / half; // -1..1
        const dx = Math.max(0, Math.abs(nx) - coreHalfSpanX) / (1.0 - coreHalfSpanX);
        const dz = nz / 0.96;
        const r = Math.hypot(dx, dz);
        let alpha = 0;
        if (r < 1.0) {
          const wnd = 1.0 - r * r;
          alpha = Math.exp(-2.85 * r * r) * wnd * wnd;
        }
        const idx = (y * sz + x) * 4;
        data[idx] = 10;
        data[idx + 1] = 16;
        data[idx + 2] = 36;
        data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
      }
    }
    g2d.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const unifiedShadowTex = createUnifiedSylviaContactShadowTex();
  const playerShadowRig = new THREE.Group();
  playerShadowRig.name = 'dorm_sylvia_unified_contact_shadow';
  // 依据角色靴底 y ≈ 0.06m 与相机俯角 dy/dz ≈ 0.34，将影心微后移 -0.075m 至双靴落地视投影正下方，彻底消除左靴下亮毯缝隙
  playerShadowRig.position.set(0.6, 0.036, 0.7 - 0.075);
  let playerShadowMat = null;
  if (unifiedShadowTex) {
    playerShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: unifiedShadowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const unifiedGeo = tracker.geo(new THREE.PlaneGeometry(1.44, 0.62));
    unifiedGeo.rotateX(-Math.PI * 0.5);
    const unifiedMesh = new THREE.Mesh(unifiedGeo, playerShadowMat);
    unifiedMesh.renderOrder = 2;
    playerShadowRig.add(unifiedMesh);
  }
  floorGroup.add(playerShadowRig);

  // ==========================================================================
  // R7. 室内飘窗斜光极细微尘（缩小 70%+ 为柔边径向微光点，彻底告别大灰菱形纸屑！）
  // ==========================================================================
  const windowShaftMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 20 : 38,
    width: 4.2,
    height: 3.4,
    depth: 3.4,
    colors: [0xfff2cc, 0xffe09e, 0xd8ecff, 0xa8d4fc],
    size: 5.2,
    opacity: 0.34,
    speed: 0.14,
    seed: 3129,
  });
  windowShaftMotes.position.set(2.45, 2.35, -1.05);
  group.add(windowShaftMotes);

  // 零 GC 动态更新循环
  const cGlazeDay = new THREE.Color(0xfff4df);
  const cGlazeDusk = new THREE.Color(0xffd29d);
  const cGlazeNight = new THREE.Color(0xbcd8ff);
  const tmpGlaze = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 1;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;

    // 1. 前景窗幔垂帘随室内微风优雅轻摆
    const draftStrength = 0.24 + wind * 0.42;
    for (let i = 0; i < swayingFabrics.length; i++) {
      const f = swayingFabrics[i];
      f.handle.sway(t * 0.85 + f.phase, draftStrength * f.amp);
    }

    // 2. 窗下暖木地坪微光泽随昼夜冷暖切换
    tmpGlaze.copy(cGlazeDay);
    if (duskF > 0.01) tmpGlaze.lerp(cGlazeDusk, duskF * 0.72);
    if (nightF > 0.01) tmpGlaze.lerp(cGlazeNight, nightF * 0.65);
    mats.woodFloorGlaze.color.copy(tmpGlaze);
    mats.woodFloorGlaze.opacity = 0.045 + sunF * 0.035 + duskF * 0.03 + nightF * 0.02;

    // 3. 接触阴影强度与希尔维亚双靴贴地柔影同步更新
    const aoScale = 0.86 + sunF * 0.14 + duskF * 0.06;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * aoScale);
    }
    const px = Number.isFinite(env.playerX) ? env.playerX : 0.6;
    const pz = Number.isFinite(env.playerZ) ? env.playerZ : 0.7;
    const onMainRug = Math.abs(px - rugCx) < rugW * 0.5 && Math.abs(pz - rugCz) < rugD * 0.5;
    const onBedsideRug = Math.hypot((px + 7.26) / 1.4, (pz + 0.50) / 0.85) < 1.0;
    playerShadowRig.position.set(px, onMainRug ? 0.036 : (onBedsideRug ? 0.030 : 0.011), pz - 0.075);
    if (playerShadowMat) {
      playerShadowMat.opacity = Math.min(0.72, 0.56 + sunF * 0.10 + duskF * 0.04);
    }

    // 4. 飘窗斜光微尘浮动
    windowShaftMotes.update(safeDt, t, env);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
