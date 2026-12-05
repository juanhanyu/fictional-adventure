/**
 * js/world3d/layers/study/near.js
 * 三层精修 · 近景框景与中景建筑精修层（R2 + R3 + R4 + R7）— 公爵府 · 三千册图书室（study）
 *
 * 核心层次：
 * 1. R2 前景电影级框景（严格 z = 4.25 > walkBounds.maxZ + 0.5，中央 11m 净空确保 4 机位零遮挡）：
 *    三跨橡木与雕花石材哥特拱廊（H.createExtrudedGothicArch）+ 深皇家蓝金流苏丝绒帷幕
 *    （H.createDrapedFabricBanner）+ 顶部雕花檐口横梁，吃足 HD-2D 移轴景深虚化。
 * 2. R3 中景建筑立面解积木化（仅用合法 PBR 键 walnut / ashlar / marble）：
 *    - 为双哥特彩绘花窗与中央纹章挂毯神龛加装斜角哥特窗肋/尖拱（H.createExtrudedGothicArch）；
 *    - 精修二楼木回廊雕花护栏面板、曲线牛腿托架、穹顶拱梁托饰与书架顶冠线脚；
 *    - 为西侧石壁炉增建雪瓷大理石哥特壁炉拱框、齿饰线脚与黄铜护火栏；
 *    - 为东西两侧实体出口门廊补充斜角哥特拱套。
 * 3. R4 地坪与扎根接触光影：
 *    - 长毯黄铜压毯杆、书案/中央地毯铜压角与星盘圆毯外缘黄铜刻度嵌环；
 *    - 为全部书架、立柱、书案、天球仪、阅览台、壁炉、盆栽、烛台、书堆与前景拱柱铺设 H.createContactShadowDecal。
 * 4. 零新增 PointLight、零每帧 GC、全量 tracker 托管释放。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'study_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16.0,
    maxX: 16.0,
    minZ: -2.2,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5），稳坐于 z<=8.05 地板之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.65, 4.25);

  // 安全克隆共享 PBR 贴图，绝不污染 worldTex 共享缓存
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  // ===========================================================================
  // 共享 PBR 微浮雕材质库（全由 tracker 统一托管释放）
  // ===========================================================================
  const mats = {
    carvedWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      bumpMap: walnutBump,
      bumpScale: 0.028,
      roughnessMap: walnutRough,
      roughness: 0.54,
      metalness: 0.07,
    })),
    warmWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x56341f,
      bumpMap: walnutBump,
      bumpScale: 0.024,
      roughnessMap: walnutRough,
      roughness: 0.5,
      metalness: 0.07,
    })),
    friezeWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x341e12,
      bumpMap: cloneRepeatMap(walnutBump, 14, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(walnutRough, 14, 1),
      roughness: 0.58,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4dfee,
      bumpMap: ashlarBump,
      bumpScale: 0.034,
      roughnessMap: ashlarRough,
      roughness: 0.58,
      metalness: 0.07,
    })),
    snowMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf3fb,
      bumpMap: marbleBump,
      bumpScale: 0.024,
      roughnessMap: marbleRough,
      roughness: 0.3,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f2,
      bumpMap: marbleBump,
      bumpScale: 0.028,
      roughnessMap: marbleRough,
      roughness: 0.38,
      metalness: 0.06,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb45c,
      roughness: 0.26,
      metalness: 0.88,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f6934,
      roughness: 0.36,
      metalness: 0.84,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedd288,
      roughness: 0.22,
      metalness: 0.9,
    })),
  };

  // 垂坠织物动画队列
  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 接触阴影快捷放置器
  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101828 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // ===========================================================================
  // 1. R2 前景电影级框景：三跨哥特图书室门廊拱框 + 深皇家蓝金流苏丝绒帷幕
  //    中央主跨净宽 11.0m（内缘 ±5.50m），完整留空中央阅览台、双彩窗、公爵书案与天球仪！
  //    左右拱柱落于 ±6.02m、帷幕紧贴 ±5.16m，四机位（hero/near/props/far）零遮挡！
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'study_near_foreground_portal';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -11.47, width: 9.86 },
    { x: 0.0, width: 11.0 },
    { x: 11.47, width: 9.86 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.55,
      frameWidth: 0.52,
      depth: 0.54,
      springRatio: 0.62,
      color: 0x4b2e1c,
      accentColor: 0xe5c16b,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联拱柱接缝处精雕胡桃木线脚、雪瓷大理石柱础与鎏金星纹柱头
  const coupledPierXs = [-6.02, 6.02];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.22, 5.2, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.38, 0.28, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.26, 0.84));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.07, 0.88));
  const seamCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.21, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.carvedWalnut);
    shaft.position.set(px, 2.62, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.14, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.warmWalnut);
    cap.position.set(px, 5.32, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 5.48, frontArchZ);
    const crest = new THREE.Mesh(seamCrestGeo, mats.champagneGold);
    crest.position.set(px, 7.62, frontArchZ + 0.36);
    crest.scale.set(0.85, 1.35, 0.45);
    fgGroup.add(shaft, base, cap, goldBand, crest);
  }

  // 前景顶部连续雕花橡木檐口横梁，严丝合缝衔接到 y=10.1 穹顶天花
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.8, 1.32, 0.68)), mats.friezeWalnut);
  fgFrieze.position.set(0, 9.21, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.9, 0.075, 0.74)), mats.champagneGold);
  fgGoldFillet.position.set(0, 8.54, frontArchZ);
  const fgCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.22, 0.8)), mats.carvedWalnut);
  fgCrown.position.set(0, 9.96, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet, fgCrown);

  // 前景深皇家蓝金流苏丝绒垂坠帷幕（z = frontArchZ - 0.52 = 3.73，紧贴拱柱内缘）
  const fgCurtainZ = frontArchZ - 0.52;
  const fgCurtains = [
    { x: -15.96, w: 0.92, side: -1, phase: 0.4 },
    { x: -6.86, w: 0.92, side: 1, phase: 1.2 },
    { x: -5.18, w: 0.9, side: -1, phase: 2.1 }, // 主景左侧框景帷幕（内缘 -4.73）
    { x: 5.18, w: 0.9, side: 1, phase: 3.0 },   // 主景右侧框景帷幕（内缘 +4.73）
    { x: 6.86, w: 0.92, side: -1, phase: 3.8 },
    { x: 15.96, w: 0.92, side: 1, phase: 4.6 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.024, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.044, 0.24, 8));

  for (let i = 0; i < fgCurtains.length; i++) {
    const cc = fgCurtains[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.26,
      primaryColor: '#122f78',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.14,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.94, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.68);

    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.18, 0.56, 1.0);
    tieRing.position.set(cc.x, 2.28, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.31, 2.28, fgCurtainZ + 0.06);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.31, 2.08, fgCurtainZ + 0.06);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // 主跨上沿左右拱角斜挂丝绒金流苏垂幔（仅饰左上/右上景深角，绝不挡高窗与吊灯）
  [-1, 1].forEach((side, si) => {
    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.65,
      height: 0.72,
      primaryColor: '#122f78',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.08,
      tieBack: false,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    swag.position.set(side * 4.46, 6.95, frontArchZ - 0.48);
    swag.rotation.z = side * 0.44;
    fgGroup.add(swag);
    registerFabric(swag, si * 1.9 + 0.6, 0.32);
  });

  // ===========================================================================
  // 2. R3 中景建筑立面解积木化：哥特窗肋、书阁尖拱、回廊雕花、壁炉雪瓷线脚
  // ===========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'study_near_midground_architecture';
  group.add(midGroup);

  // 2a. 双哥特彩绘花窗（x = ±5.35）加装立体斜角哥特窗肋与四叶草尖拱（z = -4.96，避让回廊栈桥 -4.54）
  [-5.35, 5.35].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.44,
      height: 7.72,
      frameWidth: 0.21,
      depth: 0.2,
      springRatio: 0.74,
      color: 0xdce6f4,
      accentColor: 0xe5c16b,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.58, -4.96);
    midGroup.add(winArch);

    // 雕花雪瓷窗台滴水线与金色托条
    const sillTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.04, 0.12, 0.36)), mats.ashlarTrim);
    sillTrim.position.set(wx, 1.54, -4.94);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.08, 0.036, 0.39)), mats.champagneGold);
    sillGold.position.set(wx, 1.46, -4.93);
    midGroup.add(sillTrim, sillGold);
  });

  // 2b. 中央维斯特利亚纹章挂毯神龛加装雕花橡木尖拱龛框（x = 0, y = 0.35..4.55, z = -5.12）
  const shrineArch = H.createExtrudedGothicArch(tracker, {
    width: 1.54,
    height: 4.24,
    frameWidth: 0.15,
    depth: 0.18,
    springRatio: 0.72,
    color: 0x3b2214,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  shrineArch.position.set(0, 0.34, -5.12);
  midGroup.add(shrineArch);

  // 2c. 书墙上下层 15 组橡木书阁顶冠雕花线脚 + 鎏金藏书区铭牌（彻底打破方块书架边缘）
  const lowerShelfXs = [-14.75, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];
  const upperShelfXs = [-14.75, -11.55, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];
  const crownGeo = tracker.geo(new THREE.BoxGeometry(2.96, 0.14, 0.88));
  const crownGoldGeo = tracker.geo(new THREE.BoxGeometry(2.98, 0.038, 0.92));
  const shelfPlinthGeo = tracker.geo(new THREE.BoxGeometry(2.94, 0.14, 0.86));
  const shelfPlaqueGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.11, 0.04));

  for (let i = 0; i < lowerShelfXs.length; i++) {
    const sx = lowerShelfXs[i];
    const crown = new THREE.Mesh(crownGeo, mats.carvedWalnut);
    crown.position.set(sx, 4.44, -4.98);
    const gold = new THREE.Mesh(crownGoldGeo, mats.gildedBrass);
    gold.position.set(sx, 4.37, -4.97);
    const plinth = new THREE.Mesh(shelfPlinthGeo, mats.carvedWalnut);
    plinth.position.set(sx, 0.07, -4.98);
    const plaque = new THREE.Mesh(shelfPlaqueGeo, mats.champagneGold);
    plaque.position.set(sx, 4.44, -4.53);
    midGroup.add(crown, gold, plinth, plaque);
  }
  for (let i = 0; i < upperShelfXs.length; i++) {
    const sx = upperShelfXs[i];
    const crown = new THREE.Mesh(crownGeo, mats.carvedWalnut);
    crown.position.set(sx, 9.18, -4.98);
    const gold = new THREE.Mesh(crownGoldGeo, mats.gildedBrass);
    gold.position.set(sx, 9.1, -4.97);
    const plaque = new THREE.Mesh(shelfPlaqueGeo, mats.champagneGold);
    plaque.position.set(sx, 9.18, -4.53);
    midGroup.add(crown, gold, plaque);
  }

  // 2d. 二楼橡木回廊雕花精修：曲线卷草承托牛腿（ExtrudeGeometry）+ 护栏鎏金花饰 + 壁柱雪瓷柱础
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0, 0);
  corbelShape.lineTo(0.82, 0);
  corbelShape.lineTo(0.82, -0.14);
  corbelShape.quadraticCurveTo(0.42, -0.22, 0.24, -0.58);
  corbelShape.quadraticCurveTo(0.14, -0.78, 0, -0.86);
  corbelShape.closePath();
  const scrollCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  // 将 2D +X 朝向 +Z（从后墙向前探出托住二楼回廊）
  scrollCorbelGeo.rotateY(-Math.PI * 0.5);
  scrollCorbelGeo.translate(0.08, 0, 0);

  const pilasterXs = [-16.3, -13.15, -9.95, -6.78, -3.9, -0.82, 0.82, 3.9, 6.78, 9.95, 13.15, 16.3];
  const pilBaseGeo = tracker.geo(new THREE.BoxGeometry(0.5, 0.26, 0.58));
  const pilFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 4.2, 8));
  const railRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    // 雕花曲线承托牛腿（替换生硬斜块视觉）
    const scroll = new THREE.Mesh(scrollCorbelGeo, mats.warmWalnut);
    scroll.position.set(px, 4.48, -4.64);
    // 壁柱底层雪瓷大理石柱础 + 双道竖向半圆木肋
    const pBase = new THREE.Mesh(pilBaseGeo, mats.marblePlinth);
    pBase.position.set(px, 0.13, -4.74);
    const ribL = new THREE.Mesh(pilFluteGeo, mats.warmWalnut);
    ribL.position.set(px - 0.11, 2.38, -4.56);
    const ribR = new THREE.Mesh(pilFluteGeo, mats.warmWalnut);
    ribR.position.set(px + 0.11, 2.38, -4.56);
    // 二楼栏杆立柱鎏金菱徽
    const ros = new THREE.Mesh(railRosetteGeo, mats.champagneGold);
    ros.position.set(px, 5.2, -3.45);
    ros.scale.set(0.85, 1.25, 0.45);
    midGroup.add(scroll, pBase, ribL, ribR, ros);
  }

  // 二楼回廊檐口下沿连续木雕齿饰（InstancedMesh 高性能微浮雕，避开双花窗前栈桥）
  {
    const dentilXs = [];
    for (let dx = -16.1; dx <= 16.1; dx += 0.52) {
      if (Math.abs(Math.abs(dx) - 5.35) < 1.55) continue;
      dentilXs.push(dx);
    }
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.13, 0.15));
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.warmWalnut, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 4.42, -3.54);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 穹顶 7 道承重横梁与上檐过渡处补建曲弧雕花拱托（消除直角生硬交接）
  const beamXs = [-14.4, -9.6, -4.8, 0.0, 4.8, 9.6, 14.4];
  const archBracketGeo = tracker.geo(new THREE.TorusGeometry(0.75, 0.09, 8, 16, Math.PI * 0.5));
  for (let i = 0; i < beamXs.length; i++) {
    const bx = beamXs[i];
    const bBack = new THREE.Mesh(archBracketGeo, mats.carvedWalnut);
    bBack.rotation.y = Math.PI * 0.5;
    bBack.rotation.z = Math.PI;
    bBack.position.set(bx, 9.55, -4.95);
    const bGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.06, 0.24)), mats.champagneGold);
    bGold.position.set(bx, 9.44, -4.1);
    midGroup.add(bBack, bGold);
  }

  // 2e. 西侧雕花雪瓷石壁炉（x = -11.55, z = -4.82）雪瓷大理石线脚与黄铜护火栏精修
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(-11.55, 0, -4.82);
  midGroup.add(hearthGroup);

  // 炉口斜角雪瓷哥特拱套
  const hearthArch = H.createExtrudedGothicArch(tracker, {
    width: 1.56,
    height: 1.98,
    frameWidth: 0.22,
    depth: 0.24,
    springRatio: 0.62,
    color: 0xf1f5fc,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  hearthArch.position.set(0, 0.04, 0.42);
  hearthGroup.add(hearthArch);

  // 雪瓷大理石炉台底板 + 炉楣分层雕花线脚 + 金线镶边
  const hearthSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.15, 0.08, 1.38)), mats.snowMarble);
  hearthSlab.position.set(0, 0.04, 0.28);
  hearthSlab.receiveShadow = true;
  const mantelMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.08, 0.14, 1.06)), mats.snowMarble);
  mantelMold.position.set(0, 2.24, 0.06);
  const mantelGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.12, 0.036, 1.1)), mats.champagneGold);
  mantelGold.position.set(0, 2.33, 0.07);
  hearthGroup.add(hearthSlab, mantelMold, mantelGold);

  // 炉楣下齿饰雪瓷雕块
  for (let dx = -1.26; dx <= 1.27; dx += 0.28) {
    const dent = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.1, 0.12)), mats.ashlarTrim);
    dent.position.set(dx, 2.02, 0.52);
    hearthGroup.add(dent);
  }

  // 精致低矮黄铜护火围栏（优雅曲线栏杆与球顶柱）
  const fenderBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.25, 10)), mats.gildedBrass);
  fenderBar.rotation.z = Math.PI * 0.5;
  fenderBar.position.set(0, 0.26, 0.78);
  const fenderLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.04, 0.06)), mats.antiqueBronze);
  fenderLow.position.set(0, 0.1, 0.78);
  hearthGroup.add(fenderBar, fenderLow);
  [-1.12, -0.56, 0.0, 0.56, 1.12].forEach((fx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.24, 8)), mats.gildedBrass);
    post.position.set(fx, 0.2, 0.78);
    const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.04, 8, 8)), mats.champagneGold);
    orb.position.set(fx, 0.34, 0.78);
    hearthGroup.add(post, orb);
  });

  // 2f. 东西两侧实体出口门廊补充斜角哥特拱套（提升东西端墙立体建筑感）
  const westDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 3.16,
    height: 6.15,
    frameWidth: 0.28,
    depth: 0.32,
    springRatio: 0.76,
    color: 0x3b2214,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  westDoorArch.position.set(-16.72, 0, 0.4);
  westDoorArch.rotation.y = Math.PI * 0.5;
  midGroup.add(westDoorArch);

  const eastDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 3.22,
    height: 6.35,
    frameWidth: 0.28,
    depth: 0.32,
    springRatio: 0.76,
    color: 0xe3ebf6,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  eastDoorArch.position.set(16.72, 0, 0.4);
  eastDoorArch.rotation.y = -Math.PI * 0.5;
  midGroup.add(eastDoorArch);

  // ===========================================================================
  // 3. R4 地坪修边：长毯黄铜压杆、地毯铜压角与星盘圆毯外缘铜环
  // ===========================================================================
  const trimGroup = new THREE.Group();
  trimGroup.name = 'study_near_floor_brass_trim';
  group.add(trimGroup);

  // 3a. 横向通行皇家长毯（x∈[-14.5,+14.5], z∈[-0.375,+1.475]）低矮黄铜压毯杆（y <= 0.042m，绝不绊脚）
  const rodXs = [-14.25, -10.8, -7.2, -3.6, 3.6, 7.2, 10.8, 14.25];
  const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.94, 10));
  rodGeo.rotateX(Math.PI * 0.5);
  const rodInst = new THREE.InstancedMesh(rodGeo, mats.gildedBrass, rodXs.length);
  const clampGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.022, 0.1));
  const clampInst = new THREE.InstancedMesh(clampGeo, mats.antiqueBronze, rodXs.length * 2);
  const finialGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, rodXs.length * 2);
  const dummy = new THREE.Object3D();

  let endIdx = 0;
  for (let i = 0; i < rodXs.length; i++) {
    const rx = rodXs[i];
    dummy.position.set(rx, 0.028, 0.55);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rodInst.setMatrixAt(i, dummy.matrix);

    [-0.41, 1.51].forEach((ez) => {
      dummy.position.set(rx, 0.014, ez);
      dummy.updateMatrix();
      clampInst.setMatrixAt(endIdx, dummy.matrix);

      dummy.position.set(rx, 0.028, ez + (ez < 0.5 ? -0.05 : 0.05));
      dummy.updateMatrix();
      finialInst.setMatrixAt(endIdx, dummy.matrix);
      endIdx++;
    });
  }
  rodInst.instanceMatrix.needsUpdate = true;
  clampInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  trimGroup.add(rodInst, clampInst, finialInst);

  // 3b. 公爵书案地毯与中央阅览台毯四角鎏金铜压角
  const cornerPlateGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.014, 0.26));
  const rectCarpets = [
    { cx: -6.4, cz: -2.05, hw: 2.74, hd: 2.09 },
    { cx: 0.0, cz: -1.5, hw: 2.14, hd: 2.24 },
  ];
  for (let c = 0; c < rectCarpets.length; c++) {
    const rc = rectCarpets[c];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const cp = new THREE.Mesh(cornerPlateGeo, mats.gildedBrass);
      cp.position.set(rc.cx + sx * rc.hw, 0.022, rc.cz + sz * rc.hd);
      trimGroup.add(cp);
    });
  }

  // 3c. 天球仪星盘圆毯外缘低矮黄铜星环修边（r = 2.55, y = 0.02）
  const armRugRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.55, 0.022, 8, 56)), mats.gildedBrass);
  armRugRim.rotation.x = Math.PI * 0.5;
  armRugRim.position.set(6.2, 0.022, -2.25);
  trimGroup.add(armRugRim);

  // ===========================================================================
  // 4. R4 全面接触阴影贴片（H.createContactShadowDecal）：彻底消除全部悬浮感
  // ===========================================================================

  // 4a. 全部 7 组下层橡木书架 + 双花窗矮柜 + 12 根后墙壁柱
  for (let i = 0; i < lowerShelfXs.length; i++) {
    addContactShadow(lowerShelfXs[i], -4.64, 3.12, 1.18, 0.44, { shape: 'rect', y: 0.009 });
  }
  [-5.35, 5.35].forEach((wx) => {
    addContactShadow(wx, -4.66, 2.95, 1.12, 0.4, { shape: 'rect', y: 0.009 });
  });
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], -4.52, 0.86, 0.92, 0.42, { shape: 'rect', y: 0.01 });
  }

  // 4b. 核心家具：中央霜纹阅览台、公爵书案、高背扶手椅、黄铜天球仪、西侧壁炉与原有茶几
  addContactShadow(0.0, -2.85, 3.65, 3.65, 0.46, { shape: 'oval', y: 0.019 });
  addContactShadow(-6.4, -2.65, 3.85, 1.92, 0.48, { shape: 'rect', y: 0.02 });
  addContactShadow(-6.4, -3.55, 1.38, 1.28, 0.44, { shape: 'oval', y: 0.02 });
  addContactShadow(6.2, -2.65, 2.42, 2.42, 0.48, { shape: 'oval', y: 0.021 });
  addContactShadow(-11.55, -4.48, 3.45, 1.62, 0.48, { shape: 'rect', y: 0.01 });
  addContactShadow(-11.55, -2.75, 1.18, 1.18, 0.44, { shape: 'oval', y: 0.01 });

  // 4c. 原有 4 盆落地绿植、8 堆精装书摞、2 座落地多头烛台、2 张前景木凳与东西门阶
  [
    [-15.3, -3.5, 1.25],
    [-9.9, -3.75, 1.08],
    [9.9, -3.75, 1.08],
    [15.2, -3.5, 1.25],
  ].forEach(([px, pz, sz]) => {
    addContactShadow(px, pz, sz, sz, 0.44, { shape: 'oval', y: 0.01 });
  });

  [
    [-13.6, -2.9], [-8.6, -3.4], [-3.7, -3.45], [3.8, -3.45],
    [8.8, -3.1], [12.4, -3.2], [-12.2, 3.85], [12.2, 3.85],
  ].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 0.88, 0.82, 0.42, { shape: 'oval', y: 0.01 });
  });

  [[-13.4, -2.5], [11.6, -2.65]].forEach(([cx, cz]) => {
    addContactShadow(cx, cz, 0.96, 0.96, 0.44, { shape: 'oval', y: 0.01 });
  });

  [-10.94, 10.94].forEach((fx) => {
    addContactShadow(fx, 4.15, 1.85, 0.95, 0.42, { shape: 'rect', y: 0.01, rotY: fx < 0 ? 2.8 : -2.8 });
  });

  addContactShadow(-16.45, 0.4, 1.25, 3.55, 0.4, { shape: 'rect', y: 0.01 });
  addContactShadow(16.45, 0.4, 1.25, 3.55, 0.4, { shape: 'rect', y: 0.01 });

  // 4d. 前景拱柱接触阴影 + 长毯两侧与后墙踢脚线柔和咬地影带
  [-16.92, -6.02, 6.02, 16.92].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.82, 1.22, 0.46, { shape: 'rect', y: 0.009 });
  });

  for (let i = 0; i < 5; i++) {
    const segX = -11.6 + i * 5.8;
    addContactShadow(segX, -0.45, 6.1, 0.38, 0.3, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.55, 6.1, 0.38, 0.3, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, -5.18, 6.4, 0.42, 0.28, { shape: 'rect', y: 0.007 });
  }

  // ===========================================================================
  // 5. 零 GC 实时帧更新：室内气流轻拂前景丝绒帷幕与垂幔
  // ===========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;
    const n = swayingFabrics.length;
    if (n === 0) return;

    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }
    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
