/**
 * js/world3d/layers/dorm/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 东区宿舍 312号 (dorm) — 前景框景、中景解积木化与地坪阴影精修层（Near Layer · R2, R3, R4, R7）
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
      color: 0x4b2f1d,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.56,
      metalness: 0.06,
    })),
    warmOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x764c2e,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.50,
      metalness: 0.05,
    })),
    oakPanelRepeat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3a24,
      bumpMap: cloneRepeat(walnutBump, 6, 1),
      bumpScale: 0.020,
      roughnessMap: cloneRepeat(walnutRough, 6, 1),
      roughness: 0.54,
      metalness: 0.05,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef5fd,
      bumpMap: ashlarBump,
      bumpScale: 0.024,
      roughnessMap: ashlarRough,
      roughness: 0.52,
      metalness: 0.06,
    })),
    marbleMolding: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f8fe,
      bumpMap: marbleBump,
      bumpScale: 0.018,
      roughnessMap: marbleRough,
      roughness: 0.30,
      metalness: 0.06,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.26,
      metalness: 0.86,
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
      roughness: 0.80,
      metalness: 0.04,
    })),
    snowCyanFabric: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeeff,
      bumpMap: tapestryBump,
      bumpScale: 0.010,
      roughness: 0.76,
      metalness: 0.03,
    })),
    creamLinen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7f2e6,
      roughness: 0.84,
      metalness: 0.02,
    })),
    woodFloorGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff3de,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.12,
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
  // R2. 前景电影级移轴框景（z = 3.58 ~ 4.18，中轴视野 100% 通透）
  //     三跨雕花胡桃木哥特拱框 + 雪青/皇家蓝滚边褶皱垂帘 + 左右前景书桌角与矮凳
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dorm_near_foreground_frame';
  group.add(fgGroup);

  // 2.1 三跨前景雕花木拱框（中央主跨宽 10.8m，内缘 x = -4.90 ~ +5.90，hero/near/props/far 四机位零遮挡）
  const fgArchSpecs = [
    { x: -8.90, width: 6.48 },
    { x: 0.50,  width: 10.80 },
    { x: 9.40,  width: 5.72 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 6.55,
      frameWidth: 0.34,
      depth: 0.40,
      springRatio: 0.68,
      color: 0x5c3a24,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, fgArchZ);
    fgGroup.add(arch);
  }

  // 跨间木柱雕花线脚接缝柱、鎏金柱头与顶沿横额（严密衔接宿舍前坡顶梁）
  const fgPierXs = [-12.48, -5.26, 6.26, 12.60];
  const pierTrimGeo = tracker.geo(new THREE.BoxGeometry(0.42, 4.6, 0.52));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.18, 0.58));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.055, 0.62));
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

  // 2.2 前景左右褶皱皇家蓝×雪青滚边窗幔垂帘（H.createDrapedFabricBanner）
  //     紧贴木拱柱内侧，形成优雅窥入温馨宿舍的画框，绝不进入中央 x ∈ [-4.1, +5.1] 主视域
  const fgCurtainZ = fgArchZ - 0.36; // z = 3.82
  const fgCurtainSpecs = [
    // 主视域左侧：深皇家蓝主幔 + 内叠雪青薄纱伴帘
    { x: -4.76, w: 0.92, h: 4.92, primary: '#1644a8', accent: '#e5c16b', phase: 0.3, tieDir: -1 },
    { x: -4.34, w: 0.48, h: 4.78, primary: '#cde6ff', accent: '#e5c16b', phase: 1.1, tieDir: -1, zOff: -0.08 },
    // 主视域右侧：深皇家蓝主幔 + 内叠雪青薄纱伴帘
    { x: 5.76,  w: 0.92, h: 4.92, primary: '#1644a8', accent: '#e5c16b', phase: 2.0, tieDir: 1 },
    { x: 5.34,  w: 0.48, h: 4.78, primary: '#cde6ff', accent: '#e5c16b', phase: 2.8, tieDir: 1, zOff: -0.08 },
    // 左右外跨护角垂幔（左右漫游至床区与壁炉区时同步提供柔美框景）
    { x: -11.98, w: 0.86, h: 4.86, primary: '#1644a8', accent: '#e5c16b', phase: 3.6, tieDir: -1 },
    { x: 12.08,  w: 0.86, h: 4.86, primary: '#1644a8', accent: '#e5c16b', phase: 4.5, tieDir: 1 },
  ];

  const tieLoopGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.020, 8, 16));
  const tasselGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.19, 8));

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
    swayingFabrics.push({ handle: drape, phase: cs.phase, amp: 0.58 });

    // 主丝绒垂帘加装香槟金束腰环与流苏穗
    if (!cs.zOff) {
      const tie = new THREE.Mesh(tieLoopGeo, mats.champagneGold);
      tie.rotation.x = Math.PI * 0.5;
      tie.scale.set(1.15, 0.54, 1.0);
      tie.position.set(cs.x, 2.18, cz + 0.04);
      const tassel = new THREE.Mesh(tasselGeo, mats.champagneGold);
      tassel.position.set(cs.x + cs.tieDir * 0.28, 2.02, cz + 0.06);
      fgGroup.add(tie, tassel);
    }
  }

  // 上沿拱肩雪青/皇家蓝滚边斜垂窗幔（仅轻触画面左上/右上高角 y ≈ 5.82，绝不压低天顶视线）
  [
    { x: -3.72, rz: -0.34, phase: 0.8 },
    { x: 4.72,  rz: 0.34,  phase: 2.4 },
  ].forEach((sw) => {
    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.56,
      height: 0.64,
      primaryColor: '#1a4bb8',
      accentColor: '#e5c16b',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.07,
      tieBack: false,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    swag.position.set(sw.x, 5.88, fgArchZ - 0.34);
    swag.rotation.z = sw.rz;
    fgGroup.add(swag);
    swayingFabrics.push({ handle: swag, phase: sw.phase, amp: 0.32 });
  });

  // 2.3 左前景雕花橡木书桌角（x = -4.38, z = 3.62 > walkBounds.maxZ = 2.5）
  //     仅露出优雅的一角进入 hero 画面左下景深区，赋予真实少女书斋的近景层次
  const fgDeskCorner = new THREE.Group();
  fgDeskCorner.position.set(-4.38, 0, 3.62);
  fgDeskCorner.rotation.y = 0.36;
  const fgTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.07, 0.72)), mats.warmOakTrim);
  fgTop.position.y = 0.76;
  const fgApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.14, 0.60)), mats.carvedWalnut);
  fgApron.position.y = 0.66;
  const fgRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.022, 0.74)), mats.champagneGold);
  fgRim.position.y = 0.725;
  const fgLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.032, 0.10),
    new THREE.Vector2(0.024, 0.42),
    new THREE.Vector2(0.044, 0.56),
    new THREE.Vector2(0.036, 0.72),
  ];
  const fgLegGeo = tracker.geo(new THREE.LatheGeometry(fgLegProfile, 10));
  [[-0.46, -0.26], [0.46, -0.26], [-0.46, 0.26], [0.46, 0.26]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(fgLegGeo, mats.carvedWalnut);
    leg.position.set(lx, 0, lz);
    fgDeskCorner.add(leg);
  });
  // 桌角精致小物：合拢的深蓝皮面笔记夹 + 鎏金书立 + 折起的雪青丝巾
  const fgFolio = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.038, 0.24)), mats.royalVelvet);
  fgFolio.position.set(0.18, 0.815, -0.06);
  fgFolio.rotation.y = -0.28;
  const fgFolioClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.042, 0.045)), mats.champagneGold);
  fgFolioClasp.position.set(0.32, 0.816, -0.02);
  fgFolioClasp.rotation.y = -0.28;
  const fgBrassBookend = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.19, 0.16)), mats.antiqueBrass);
  fgBrassBookend.position.set(-0.22, 0.89, 0.04);
  const fgCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.024, 0.28)), mats.snowCyanFabric);
  fgCloth.position.set(-0.26, 0.808, -0.10);
  fgCloth.rotation.y = 0.24;
  fgDeskCorner.add(fgTop, fgApron, fgRim, fgFolio, fgFolioClasp, fgBrassBookend, fgCloth);
  fgGroup.add(fgDeskCorner);

  // 2.4 右前景雕花矮圆凳与雪青针织搭巾（x = 5.36, z = 3.58 > walkBounds.maxZ = 2.5）
  const fgStool = new THREE.Group();
  fgStool.position.set(5.36, 0, 3.58);
  const stSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.36, 0.12, 16)), mats.royalVelvet);
  stSeat.position.y = 0.44;
  const stTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.018, 8, 22)), mats.champagneGold);
  stTrim.rotation.x = Math.PI * 0.5;
  stTrim.position.y = 0.39;
  const stWoodRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.37, 0.34, 0.07, 16)), mats.carvedWalnut);
  stWoodRim.position.y = 0.35;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const sLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.018, 0.36, 8)), mats.carvedWalnut);
    sLeg.position.set(Math.cos(a) * 0.24, 0.17, Math.sin(a) * 0.24);
    sLeg.rotation.z = -Math.cos(a) * 0.12;
    sLeg.rotation.x = Math.sin(a) * 0.12;
    fgStool.add(sLeg);
  }
  const stShawl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.075, 0.32)), mats.snowCyanFabric);
  stShawl.position.set(-0.04, 0.535, 0.02);
  stShawl.rotation.y = 0.42;
  fgStool.add(stSeat, stTrim, stWoodRim, stShawl);
  fgGroup.add(fgStool);

  // ==========================================================================
  // R3. 中景室内建筑解积木化：
  //     哥特斜角拱窗套 + 雕花窗台托架 + 木质嵌线护墙板 + 踢脚线/檐口线脚 + 屋架装饰
  // ==========================================================================
  const archGroup = new THREE.Group();
  archGroup.name = 'dorm_near_midground_architecture';
  group.add(archGroup);

  // 3.1 雪景飘窗斜角雪瓷哥特拱窗套（精准对齐 dorm.js x=2.6, y=0.92..5.55 开口，tracery=false 绝不挡窗外全景！）
  const bayWindowArch = H.createExtrudedGothicArch(tracker, {
    width: 4.24,
    height: 4.74,
    frameWidth: 0.24,
    depth: 0.28,
    springRatio: 0.72,
    color: 0xf1f6fd,
    accentColor: 0xe5c16b,
    tracery: false,
    stainedGlass: false,
    pillarBases: false,
    withShadow: false,
  });
  bayWindowArch.position.set(2.6, 0.94, backZ + 0.16);
  archGroup.add(bayWindowArch);

  // 飘窗雕花橡木窗台沿线脚 + 4 座雕花木托架（彻底消除窗台箱体方正感）
  const sillMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.92, 0.075, 0.22)), mats.warmOakTrim);
  sillMolding.position.set(2.6, 0.89, backZ + 0.34);
  const sillGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.86, 0.025, 0.24)), mats.champagneGold);
  sillGoldLine.position.set(2.6, 0.84, backZ + 0.35);
  archGroup.add(sillMolding, sillGoldLine);

  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.38, 0.24));
  const corbelBeadGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 8));
  [0.62, 1.92, 3.28, 4.58].forEach((cx) => {
    const cb = new THREE.Mesh(corbelGeo, mats.carvedWalnut);
    cb.position.set(cx, 0.68, backZ + 0.33);
    const bead = new THREE.Mesh(corbelBeadGeo, mats.champagneGold);
    bead.position.set(cx, 0.50, backZ + 0.42);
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

  // 3.2 后墙木质嵌线浮雕护墙板、鎏金腰线压条、阶梯踢脚线与墙顶冠檐线脚
  const wainscotPanels = [
    // 后墙左段（避开床头、床头柜、书桌后方视线死角，在全部外露区铺展细腻木框）
    { x: -11.4, w: 1.35 },
    { x: -9.8,  w: 1.35 },
    { x: -4.72, w: 0.78 },
    { x: -0.18, w: 0.62 },
    // 后墙右段（飘窗与壁炉之间、壁炉与书架之间、书架右侧）
    { x: 5.42,  w: 0.92 },
    { x: 12.18, w: 1.05 },
  ];
  const panelFrameMat = mats.carvedWalnut;
  const panelInnerMat = mats.warmOakTrim;
  for (let i = 0; i < wainscotPanels.length; i++) {
    const wp = wainscotPanels[i];
    const outerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w, 1.06, 0.045)), panelFrameMat);
    outerBox.position.set(wp.x, 0.84, backZ + 0.18);
    const innerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.18, 0.84, 0.055)), panelInnerMat);
    innerBox.position.set(wp.x, 0.84, backZ + 0.185);
    const goldInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.12, 0.022, 0.062)), mats.champagneGold);
    goldInlay.position.set(wp.x, 1.32, backZ + 0.188);
    archGroup.add(outerBox, innerBox, goldInlay);
  }

  // 后墙连续护墙鎏金细腰线 + 阶梯式踢脚线 + 墙顶哥特齿饰檐口线脚
  const wallSpans = [
    { cx: -6.5, w: 13.75 },
    { cx: 9.1,  w: 8.55 },
  ];
  for (let i = 0; i < wallSpans.length; i++) {
    const sp = wallSpans[i];
    const goldChair = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.032, 0.44)), mats.champagneGold);
    goldChair.position.set(sp.cx, 1.62, backZ + 0.05);
    const baseCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.055, 0.46)), mats.warmOakTrim);
    baseCap.position.set(sp.cx, 0.18, backZ + 0.06);
    const crownMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.16, 0.44)), mats.carvedWalnut);
    crownMolding.position.set(sp.cx, 6.24, backZ + 0.06);
    const crownGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.032, 0.46)), mats.champagneGold);
    crownGold.position.set(sp.cx, 6.14, backZ + 0.07);
    archGroup.add(goldChair, baseCap, crownMolding, crownGold);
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

  // 3.3 七榀屋架后墙承重木柱增设雕花石柱座、鎏金柱头环与黄铜桁架铆钉
  const trussXs = [-12.2, -8.2, -4.1, 0.0, 4.9, 8.8, 12.2];
  const postBaseGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.28, 0.46));
  const postCapGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.16, 0.44));
  const postGoldGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.042, 0.46));
  const tieBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  for (let i = 0; i < trussXs.length; i++) {
    const tx = trussXs[i];
    const pBase = new THREE.Mesh(postBaseGeo, mats.porcelainStone);
    pBase.position.set(tx, 0.14, backZ + 0.15);
    const pCap = new THREE.Mesh(postCapGeo, mats.warmOakTrim);
    pCap.position.set(tx, 6.24, backZ + 0.15);
    const pGold = new THREE.Mesh(postGoldGeo, mats.champagneGold);
    pGold.position.set(tx, 6.14, backZ + 0.15);
    const pMidGold = new THREE.Mesh(postGoldGeo, mats.antiqueBrass);
    pMidGold.position.set(tx, 1.56, backZ + 0.15);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.champagneGold);
    tieBoss.position.set(tx, 6.38, 0.4);
    tieBoss.scale.set(1.2, 0.7, 1.2);
    archGroup.add(pBase, pCap, pGold, pMidGold, tieBoss);
  }

  // 3.4 壁炉架雕花大理石齿饰线脚与左侧 312 门框斜角哥特拱券强化
  const mantelDentilGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.08, 0.12));
  const mantelDentilInst = new THREE.InstancedMesh(mantelDentilGeo, mats.marbleMolding, 11);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < 11; i++) {
    tmpDummy.position.set(6.15 + i * 0.25, 2.26, -2.47);
    tmpDummy.rotation.set(0, 0, 0);
    tmpDummy.scale.set(1, 1, 1);
    tmpDummy.updateMatrix();
    mantelDentilInst.setMatrixAt(i, tmpDummy.matrix);
  }
  mantelDentilInst.instanceMatrix.needsUpdate = true;
  const mantelGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.16, 0.036, 0.98)), mats.champagneGold);
  mantelGoldTrim.position.set(7.4, 2.48, -2.95);
  archGroup.add(mantelDentilInst, mantelGoldTrim);

  // 左侧 312 号宿舍主门斜角哥特门券套（x = -12.96, z = 0.9）
  const leftDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 1.88,
    height: 3.85,
    frameWidth: 0.20,
    depth: 0.22,
    springRatio: 0.74,
    color: 0xeef5fd,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  leftDoorArch.position.set(-12.96, 0, 0.9);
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

  // 四边雪青与鎏金双叠丝线镶边（严密贴合原软毯顶部 y = 0.027 之上 0.003m，零 Z-fighting）
  const borderBarX = tracker.geo(new THREE.BoxGeometry(rugW - 0.16, 0.006, 0.075));
  const borderBarZ = tracker.geo(new THREE.BoxGeometry(0.075, 0.006, rugD - 0.16));
  const innerBarX = tracker.geo(new THREE.BoxGeometry(rugW - 0.56, 0.006, 0.042));
  const innerBarZ = tracker.geo(new THREE.BoxGeometry(0.042, 0.006, rugD - 0.56));

  [-rugD * 0.5 + 0.12, rugD * 0.5 - 0.12].forEach((oz) => {
    const bx = new THREE.Mesh(borderBarX, mats.snowCyanFabric);
    bx.position.set(rugCx, rugTopY, rugCz + oz);
    floorGroup.add(bx);
  });
  [-rugW * 0.5 + 0.12, rugW * 0.5 - 0.12].forEach((ox) => {
    const bz = new THREE.Mesh(borderBarZ, mats.snowCyanFabric);
    bz.position.set(rugCx + ox, rugTopY, rugCz);
    floorGroup.add(bz);
  });
  [-rugD * 0.5 + 0.30, rugD * 0.5 - 0.30].forEach((oz) => {
    const ix = new THREE.Mesh(innerBarX, mats.champagneGold);
    ix.position.set(rugCx, rugTopY + 0.001, rugCz + oz);
    floorGroup.add(ix);
  });
  [-rugW * 0.5 + 0.30, rugW * 0.5 - 0.30].forEach((ox) => {
    const iz = new THREE.Mesh(innerBarZ, mats.champagneGold);
    iz.position.set(rugCx + ox, rugTopY + 0.001, rugCz);
    floorGroup.add(iz);
  });

  // 左右两侧各 36 束独立立体流苏绒穗（单 Draw Call InstancedMesh）
  const tasselPerSide = 36;
  const fringeStrandGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.014, 0.20, 5));
  fringeStrandGeo.rotateZ(Math.PI * 0.5);
  const fringeInst = new THREE.InstancedMesh(fringeStrandGeo, mats.creamLinen, tasselPerSide * 2);
  let fIdx = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < tasselPerSide; i++) {
      const u = (i + 0.5) / tasselPerSide;
      const fz = rugCz - rugD * 0.48 + u * (rugD * 0.96);
      const fx = rugCx + side * (rugW * 0.5 + 0.11);
      tmpDummy.position.set(fx, 0.011, fz);
      tmpDummy.rotation.set(0, ((i % 3) - 1) * 0.07, 0);
      tmpDummy.scale.set(1, 0.72, 1);
      tmpDummy.updateMatrix();
      fringeInst.setMatrixAt(fIdx++, tmpDummy.matrix);
    }
  }
  fringeInst.instanceMatrix.needsUpdate = true;
  floorGroup.add(fringeInst);

  // 4.3 床畔雪青椭圆形编织软垫小地毯（承接床脚与棉拖鞋，提升宿舍治愈生活感）
  const bedsideRugGroup = new THREE.Group();
  bedsideRugGroup.position.set(-7.15, 0.012, -0.78);
  const brOuter = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.20, 0.018, 28)), mats.snowCyanFabric);
  brOuter.scale.set(1.18, 1.0, 0.68);
  brOuter.receiveShadow = true;
  const brInner = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.96, 0.96, 0.021, 28)), mats.royalVelvet);
  brInner.scale.set(1.18, 1.0, 0.68);
  const brGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.98, 0.014, 6, 36)), mats.champagneGold);
  brGold.rotation.x = Math.PI * 0.5;
  brGold.scale.set(1.18, 0.68, 1.0);
  brGold.position.y = 0.012;
  bedsideRugGroup.add(brOuter, brInner, brGold);
  floorGroup.add(bedsideRugGroup);

  // 4.4 全场所有床脚、书桌、椅子、衣柜/衣帽架、书架、壁炉、皮箱、前景家具接触阴影
  const shadowSpecs = [
    // 雕花四柱床主体 + 4 根床柱压地阴影
    { x: -7.30, z: -2.38, w: 3.18, d: 2.94, op: 0.46, y: 0.009, shape: 'rect' },
    { x: -8.62, z: -1.16, w: 0.46, d: 0.46, op: 0.42, y: 0.011, shape: 'oval' },
    { x: -5.98, z: -1.16, w: 0.46, d: 0.46, op: 0.42, y: 0.011, shape: 'oval' },
    // 床畔复古行李皮箱
    { x: -9.65, z: -2.75, w: 1.76, d: 0.96, op: 0.44, y: 0.009, shape: 'rect', rotY: 0.25 },
    // 床头柜（梦境沙漏座）
    { x: -5.25, z: -2.72, w: 1.42, d: 1.14, op: 0.44, y: 0.009, shape: 'rect' },
    // 双人橡木书桌整底 + 左右抽屉墩加深阴影
    { x: -2.20, z: -2.88, w: 4.02, d: 1.56, op: 0.44, y: 0.009, shape: 'rect' },
    { x: -3.52, z: -2.88, w: 1.04, d: 1.38, op: 0.42, y: 0.010, shape: 'rect' },
    { x: -0.88, z: -2.88, w: 1.04, d: 1.38, op: 0.42, y: 0.010, shape: 'rect' },
    // 两把橡木书椅
    { x: -2.92, z: -2.20, w: 1.04, d: 1.02, op: 0.40, y: 0.010, shape: 'oval' },
    { x: -1.36, z: -2.16, w: 1.04, d: 1.02, op: 0.40, y: 0.010, shape: 'oval' },
    // 飘窗底座前缘压地阴影
    { x: 2.60,  z: -3.44, w: 5.15, d: 0.95, op: 0.40, y: 0.009, shape: 'rect' },
    // 衣帽架底座
    { x: 5.45,  z: -2.85, w: 1.12, d: 1.12, op: 0.44, y: 0.010, shape: 'oval' },
    // 雪白雕刻壁炉与炉前护网
    { x: 7.40,  z: -2.88, w: 3.35, d: 1.42, op: 0.46, y: 0.009, shape: 'rect' },
    // 高大橡木书架
    { x: 10.35, z: -3.12, w: 2.84, d: 1.16, op: 0.46, y: 0.009, shape: 'rect' },
    // 基底前景扶手椅、毛线篮、右圆边几
    { x: -9.60, z: 3.15,  w: 1.62, d: 1.52, op: 0.44, y: 0.009, shape: 'oval' },
    { x: -8.35, z: 3.25,  w: 0.88, d: 0.88, op: 0.38, y: 0.009, shape: 'oval' },
    { x: 9.55,  z: 3.12,  w: 1.18, d: 1.18, op: 0.42, y: 0.009, shape: 'oval' },
    // 本层新增左前景书桌角与右前景雕花矮凳
    { x: -4.38, z: 3.62,  w: 1.46, d: 1.02, op: 0.42, y: 0.009, shape: 'rect', rotY: 0.36 },
    { x: 5.36,  z: 3.58,  w: 1.06, d: 1.06, op: 0.40, y: 0.009, shape: 'oval' },
    // 中央软毯外圈柔和贴地阴影 + 床边小地毯贴地阴影
    { x: rugCx, z: rugCz, w: rugW + 0.56, d: rugD + 0.48, op: 0.24, y: 0.006, shape: 'rect' },
    { x: -7.15, z: -0.78, w: 2.95, d: 1.75, op: 0.24, y: 0.007, shape: 'oval' },
  ];
  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    addContactShadow(s.x, s.z, s.w, s.d, s.op, { shape: s.shape, y: s.y, rotY: s.rotY || 0 });
  }
  // 7 根后墙承重柱底阴影
  for (let i = 0; i < trussXs.length; i++) {
    addContactShadow(trussXs[i], backZ + 0.22, 0.86, 0.72, 0.34, { shape: 'rect', y: 0.008 });
  }

  // ==========================================================================
  // R7. 室内飘窗斜光暖金与冰蓝微尘（H.createSunbeamDustMotes）
  // ==========================================================================
  const windowShaftMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 78,
    width: 4.6,
    height: 3.6,
    depth: 3.8,
    colors: [0xfff2cc, 0xffe09e, 0xe0f2fe, 0xbae6fd],
    size: 18,
    opacity: 0.56,
    speed: 0.18,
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
    mats.woodFloorGlaze.opacity = 0.09 + sunF * 0.06 + duskF * 0.05 + nightF * 0.04;

    // 3. 接触阴影强度随室内亮度自然微调
    const aoScale = 0.86 + sunF * 0.14 + duskF * 0.06;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * aoScale);
    }

    // 4. 飘窗斜光暖尘浮动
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
