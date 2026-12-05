/**
 * layers/hallway/near.js — 场景 #3「公爵府 · 祖先画廊长廊」近景框景与中景建筑精修层
 * 职责：
 *  1. 近景拱廊景深框景（z > walkBounds.maxZ + 0.5，留空中央视野）：
 *     五跨连续斜角哥特石拱廊（H.createExtrudedGothicArch）+ 皇家蓝金边天鹅绒垂坠帷幕
 *     （H.createDrapedFabricBanner）+ 上缘拱肩饰带与鎏金束带，构建 HD-2D 移轴立体前景框架。
 *  2. 中景画廊立面与地坪精修：
 *     - 后墙 5 扇彩绘高窗增补斜角哥特窗框与四叶草窗肋，5 处盲拱间增设哥特尖拱盲窗石肋；
 *     - 运用 worldTex.bumps.ashlar / marble PBR 微浮雕材质精修齿饰檐口、护墙大理石浮雕板与壁柱线脚；
 *     - 东西端墙、后墙翼段、中景柱间与近景拱柱垂挂威斯特利亚皇家蓝银霜纹章挂毯（H.createDrapedFabricBanner）；
 *     - 为 11 根壁柱、花园双柱、4 尊骑士铠甲底座、边桌、火盆、长凳、机关立柱及 48 米绯红长毯两侧
 *       补充精准接触阴影贴片（H.createContactShadowDecal）与 23 组低矮金铜压毯杆精雕配件。
 *  3. 严守只增不减、不阻挡主通道/11 出口/5 机关/NPC，所有资源归 H.createTracker() 托管。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -24,
    maxX: 24,
    minZ: -2.6,
    maxZ: 2.8,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5），计入斜角倒角厚度后仍清晰避开 z=3.65 收边沿并落于 z<=5.4 地坪之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.52, 4.32);

  // 安全克隆共享 PBR 纹理以配置独立平铺倍率，绝不污染 worldTex 共享实例
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  // =========================================================================
  // 共享 PBR 微浮雕材质库（全由 tracker 统一释放）
  // =========================================================================
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ebf6,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.64,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0deee,
      bumpMap: ashlarBump,
      bumpScale: 0.038,
      roughnessMap: ashlarRough,
      roughness: 0.58,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9e4f2,
      bumpMap: cloneRepeatMap(ashlarBump, 18, 1),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(ashlarRough, 18, 1),
      roughness: 0.66,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f6fd,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.28,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f4,
      bumpMap: marbleBump,
      bumpScale: 0.026,
      roughnessMap: marbleRough,
      roughness: 0.34,
      metalness: 0.07,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4aa52,
      roughness: 0.28,
      metalness: 0.86,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8a6532,
      roughness: 0.38,
      metalness: 0.82,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.24,
      metalness: 0.9,
    })),
    crestCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93d5fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    })),
  };

  // 收集全部垂坠布料、水镜映带与银叶垂蔓句柄用于零 GC 帧更新
  const swayingFabrics = [];
  const swayingArchVines = [];
  const floorMirrors = [];
  const floorSheenMats = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 便捷接触阴影构建器（兼容 H.createContactShadowDecal 返回 Mesh 或 Group）
  function addContactShadow(x, z, w, d, opacity = 0.4, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101828 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. 近景拱廊景深框景：5 跨斜角哥特石拱框 + 皇家蓝金边天鹅绒垂坠帷幕
  //    默认 hero 视角（camX=0）在 z=4.20 可见 X∈[-6.78, +6.78]，
  //    中央主跨净宽 11.2m（内缘 ±5.60m），完整留空中央长廊、吊灯、NPC 与骑士！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'hallway_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -22.06, width: 5.88 },
    { x: -12.36, width: 11.2 },
    { x: 0.0, width: 11.2 },
    { x: 12.36, width: 11.2 },
    { x: 22.06, width: 5.88 },
  ];

  frontArchSpecs.forEach((spec) => {
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.25,
      frameWidth: 0.56,
      depth: 0.56,
      springRatio: 0.61,
      color: 0xdce6f4,
      accentColor: 0xe6c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 跨间双联石柱接缝处增设雪瓷大理石半圆线脚、鎏金盾徽柱头与支撑托架（深度略超斜角拱倒角，零穿模）
  const coupledPierXs = [-18.54, -6.18, 6.18, 18.54];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 5.02, 0.74));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.86));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.46, 0.26, 0.86));
  const seamGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.52, 0.07, 0.9));
  const seamCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.52, 0.8));
  const seamMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));

  coupledPierXs.forEach((px) => {
    const seamShaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    seamShaft.position.set(px, 2.51, frontArchZ);
    const seamBase = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    seamBase.position.set(px, 0.12, frontArchZ);
    const seamCap = new THREE.Mesh(seamCapGeo, mats.ashlarTrim);
    seamCap.position.set(px, 5.06, frontArchZ);
    const seamGold = new THREE.Mesh(seamGoldBandGeo, mats.champagneGold);
    seamGold.position.set(px, 5.22, frontArchZ);
    const upperCorbel = new THREE.Mesh(seamCorbelGeo, mats.ashlarTrim);
    upperCorbel.position.set(px, 7.92, frontArchZ);
    const spandrelGem = new THREE.Mesh(seamMedallionGeo, mats.champagneGold);
    spandrelGem.position.set(px, 7.36, frontArchZ + 0.39);
    spandrelGem.scale.set(0.85, 1.35, 0.45);
    fgGroup.add(seamShaft, seamBase, seamCap, seamGold, upperCorbel, spandrelGem);
  });

  // 前景顶部连续哥特拱肩檐口横梁，严丝合缝衔接到 y=9.6 穹顶天花（高仰角亦无悬空）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.4, 1.38, 0.72)), mats.ashlarFrieze);
  fgFrieze.position.set(0, 8.91, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.5, 0.08, 0.78)), mats.champagneGold);
  fgGoldFillet.position.set(0, 8.21, frontArchZ);
  const fgCrownCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.6, 0.2, 0.84)), mats.ashlarTrim);
  fgCrownCornice.position.set(0, 9.48, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet, fgCrownCornice);

  // 前景皇家蓝金边天鹅绒垂坠束腰帷幕（贴合拱柱内缘，左右框景并留出完整中央视线）
  const fgCurtainConfigs = [
    { x: -19.52, w: 0.96, side: 1, phase: 0.4 },
    { x: -17.64, w: 1.0, side: -1, phase: 1.1 },
    { x: -7.08, w: 1.0, side: 1, phase: 1.9 },
    { x: -5.42, w: 0.98, side: -1, phase: 2.5 }, // hero 左侧主前景帷幕（内缘 -4.93，完整让出贝蒂 -4.59）
    { x: 5.42, w: 0.98, side: 1, phase: 3.2 },   // hero 右侧主前景帷幕
    { x: 7.08, w: 1.0, side: -1, phase: 3.9 },
    { x: 17.64, w: 1.0, side: 1, phase: 4.6 },
    { x: 19.52, w: 0.96, side: -1, phase: 5.3 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.026, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.24, 8));
  const fgCurtainZ = frontArchZ - 0.52; // z = 3.80，紧贴前景拱内侧且避开石柱倒角（3.965），底边高于 frontCurb(y=0.24)

  fgCurtainConfigs.forEach((cc) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.06,
      primaryColor: '#133e99',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.14,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.86, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.72);

    // 束腰鎏金绳结环与垂穗，强化宫廷天鹅绒帷幕质感
    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.22, 0.58, 1.0);
    tieRing.position.set(cc.x, 2.24, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.34, 2.24, fgCurtainZ + 0.06);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.34, 2.04, fgCurtainZ + 0.06);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  });

  // 上缘拱肩斜挂皇家蓝金边天鹅绒垂幔（点缀三主跨左上/右上景深角，绝不遮挡中央吊灯与高窗）
  [-12.36, 0.0, 12.36].forEach((bayX, bi) => {
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.72,
        height: 0.76,
        primaryColor: '#133e99',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.08,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * 4.58, 6.66, frontArchZ - 0.48);
      swag.rotation.z = side * 0.44;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.6 + (side > 0 ? 0.7 : 0.0), 0.35);
    });
  });

  // =========================================================================
  // 2. 中景后墙立面精修：斜角哥特窗肋 + 盲拱石肋 + PBR ashlar/marble 浮雕线脚
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'hallway_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 5 扇哥特彩绘高窗增补斜角哥特石框与四叶草窗肋（位于 z=-3.14，立体凌驾于彩绘玻璃 z=-3.32 之前）
  const clerestoryWindowFrames = [
    { x: -18.2, y: 5.1, w: 2.36, h: 3.82 },
    { x: -8.6, y: 5.1, w: 2.46, h: 3.82 },
    { x: 1.4, y: 5.6, w: 2.9, h: 3.48 },
    { x: 11.4, y: 5.1, w: 2.46, h: 3.82 },
    { x: 19.6, y: 5.1, w: 2.32, h: 3.82 },
  ];

  clerestoryWindowFrames.forEach((wf) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.19,
      depth: 0.18,
      springRatio: 0.54,
      color: 0xdfe9f6,
      accentColor: 0xe6c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wf.x, wf.y, -3.14);
    midFacadeGroup.add(winArch);

    // 雕花雪瓷窗台滴水线与暗金托条
    const sillTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.62, 0.11, 0.32)),
      mats.ashlarTrim
    );
    sillTrim.position.set(wf.x, wf.y - 0.08, -3.14);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.68, 0.036, 0.35)),
      mats.champagneGold
    );
    sillGold.position.set(wf.x, wf.y - 0.15, -3.13);
    midFacadeGroup.add(sillTrim, sillGold);
  });

  // 2b. 后墙 5 处高墙盲拱间增补浅浮雕哥特尖拱盲窗肋（嵌于 z=-3.33，退让于 z=-3.05 现有挂旗之后）
  const blindBaySpecs = [
    { x: -22.0, w: 3.05, h: 3.82 },
    { x: -13.5, w: 3.35, h: 3.82 },
    { x: -3.6, w: 3.55, h: 3.82 },
    { x: 6.4, w: 3.55, h: 3.82 },
    { x: 15.9, w: 3.05, h: 3.82 },
  ];

  blindBaySpecs.forEach((bb) => {
    const blindArch = H.createExtrudedGothicArch(tracker, {
      width: bb.w,
      height: bb.h,
      frameWidth: 0.17,
      depth: 0.11,
      springRatio: 0.56,
      color: 0xd4e0ef,
      accentColor: 0xdcb86a,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    blindArch.position.set(bb.x, 4.74, -3.33);
    midFacadeGroup.add(blindArch);
  });

  // 2c. 中檐与顶檐下方哥特石雕齿饰（ashlar PBR 微浮雕，InstancedMesh 高效单批次渲染）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.15, 0.18));
    const lowerXs = [];
    for (let dx = -24.8; dx <= 24.8; dx += 0.64) {
      // 避开中央花园拱门拱顶、露台与礼拜堂较高牌匾区域，杜绝穿模
      if (dx > -4.65 && dx < -2.55) continue;
      if (dx > -0.35 && dx < 3.15) continue;
      if (dx > 5.0 && dx < 7.8) continue;
      lowerXs.push(dx);
    }
    const upperXs = [];
    for (let dx = -25.0; dx <= 25.0; dx += 0.62) {
      upperXs.push(dx);
    }

    const totalDentils = lowerXs.length + upperXs.length;
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, totalDentils);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < lowerXs.length; i++) {
      dummy.position.set(lowerXs[i], 4.41, -3.26);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(idx++, dummy.matrix);
    }
    for (let i = 0; i < upperXs.length; i++) {
      dummy.position.set(upperXs[i], 8.92, -3.19);
      dummy.scale.set(1.05, 1.15, 1.15);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(idx++, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentilInst);
  }

  // 2d. 护墙板大理石浮雕框线（worldTex.bumps.marble PBR 微浮雕）与壁柱斜角石肋精修
  const dadoPanelXs = [
    { x: -23.0, w: 1.24 },
    { x: -21.4, w: 1.38 },
    { x: -15.9, w: 1.46 },
    { x: -11.1, w: 1.46 },
    { x: -6.1, w: 1.46 },
    { x: -1.1, w: 1.46 },
    { x: 8.9, w: 1.46 },
    { x: 13.7, w: 1.46 },
    { x: 24.25, w: 1.48 },
  ];
  const dadoPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));

  dadoPanelXs.forEach((dp) => {
    const outerBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dp.w, 1.02, 0.042)),
      mats.marblePlinth
    );
    outerBead.position.set(dp.x, 0.97, -3.352);
    const innerSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dp.w - 0.16, 0.84, 0.052)),
      mats.marbleRelief
    );
    innerSlab.position.set(dp.x, 0.97, -3.346);
    midFacadeGroup.add(outerBead, innerSlab);

    // 四角细金铆钉呼应贵族护墙浮雕工艺
    const hx = (dp.w - 0.24) * 0.5;
    [[-hx, 0.34], [hx, 0.34], [-hx, -0.34], [hx, -0.34]].forEach(([ox, oy]) => {
      const pin = new THREE.Mesh(dadoPinGeo, mats.champagneGold);
      pin.position.set(dp.x + ox, 0.97 + oy, -3.314);
      midFacadeGroup.add(pin);
    });
  });

  // 5 根实心主壁柱增补大理石底座台沿、两侧细哥特石肋与石雕托架
  const fullPilasterXs = [-24.2, -19.8, 3.9, 18.1, 22.8];
  const marbleBaseCollarGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.14, 0.44));
  const fluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 4.18, 8));
  const corbelScrollGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.28, 0.48));

  fullPilasterXs.forEach((px) => {
    const collar = new THREE.Mesh(marbleBaseCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.07, -3.28);
    const ribL = new THREE.Mesh(fluteRibGeo, mats.ashlarRelief);
    ribL.position.set(px - 0.18, 2.52, -3.23);
    const ribR = new THREE.Mesh(fluteRibGeo, mats.ashlarRelief);
    ribR.position.set(px + 0.18, 2.52, -3.23);
    const corbelScroll = new THREE.Mesh(corbelScrollGeo, mats.ashlarTrim);
    corbelScroll.position.set(px, 5.36, -3.24);
    midFacadeGroup.add(collar, ribL, ribR, corbelScroll);
  });

  // 6 处肖像/纹章双柱壁龛增补大理石柱脚与顶部哥特浮雕檐饰（位于画框射灯之上 y=4.44）
  const portraitPierXs = [-15.9, -11.1, -6.1, -1.1, 8.9, 13.7];
  const twinFootGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.28, 0.3));
  const hoodBeamGeo = tracker.geo(new THREE.BoxGeometry(1.96, 0.1, 0.24));
  const hoodGoldGeo = tracker.geo(new THREE.BoxGeometry(1.98, 0.032, 0.26));

  portraitPierXs.forEach((px) => {
    [-0.92, 0.92].forEach((ox) => {
      const foot = new THREE.Mesh(twinFootGeo, mats.marblePlinth);
      foot.position.set(px + ox, 0.14, -3.31);
      midFacadeGroup.add(foot);
    });
    const hood = new THREE.Mesh(hoodBeamGeo, mats.ashlarRelief);
    hood.position.set(px, 4.44, -3.31);
    const hoodGold = new THREE.Mesh(hoodGoldGeo, mats.champagneGold);
    hoodGold.position.set(px, 4.38, -3.29);
    midFacadeGroup.add(hood, hoodGold);
  });

  // 2e. R6 增补：5 根实心主壁柱柱头鎏金纹章壁饰 + 双法式拱门柱肩精致小型银叶霜花垂蔓花环（严避油画、高窗与门牌）
  {
    const crestBackGeo = tracker.geo(new THREE.OctahedronGeometry(0.26, 0));
    const crestRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.026, 8, 18));
    const crestGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
    const laurelArcGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.018, 6, 16, Math.PI * 0.72));

    fullPilasterXs.forEach((px) => {
      const og = new THREE.Group();
      og.position.set(px, 5.66, -2.86);

      const shield = new THREE.Mesh(crestBackGeo, mats.gildedBrass);
      shield.scale.set(0.92, 1.24, 0.26);
      const ring = new THREE.Mesh(crestRingGeo, mats.champagneGold);
      ring.scale.set(0.95, 1.15, 0.5);
      ring.position.z = 0.04;
      const gem = new THREE.Mesh(crestGemGeo, mats.crestCrystal);
      gem.scale.set(0.85, 1.25, 0.55);
      gem.position.z = 0.07;

      const laurelL = new THREE.Mesh(laurelArcGeo, mats.champagneGold);
      laurelL.position.set(-0.04, -0.02, 0.03);
      laurelL.rotation.z = Math.PI * 0.64;
      const laurelR = new THREE.Mesh(laurelArcGeo, mats.champagneGold);
      laurelR.position.set(0.04, -0.02, 0.03);
      laurelR.rotation.z = -Math.PI * 0.36;

      og.add(shield, ring, gem, laurelL, laurelR);
      midFacadeGroup.add(og);
    });

    // 两扇法式拱门（balcony x=-3.6 / garden x=1.4）柱头外肩精致银叶霜花垂蔓（霜白/银叶青，绝不碰相邻油画及高窗）
    const archVineSpecs = [
      { x: -4.88, y: 4.18, z: -3.02, style: 'frostBloom', color: 0xdcf0ff, w: 0.54, h: 0.88, seed: 311 },
      { x: -2.32, y: 4.18, z: -3.02, style: 'ivy', color: 0xc2e2e8, w: 0.54, h: 0.88, seed: 317 },
      { x: -0.22, y: 4.30, z: -2.94, style: 'frostBloom', color: 0xe6f4ff, w: 0.62, h: 1.02, seed: 331 },
      { x: 3.02, y: 4.30, z: -2.94, style: 'ivy', color: 0xc8e6ec, w: 0.62, h: 1.02, seed: 337 },
    ];
    const vineBracketGeo = tracker.geo(new THREE.TorusGeometry(0.12, 0.018, 6, 14, Math.PI));
    const vineRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));

    if (typeof H.createLayeredFoliageCluster === 'function') {
      for (let i = 0; i < archVineSpecs.length; i++) {
        const av = archVineSpecs[i];
        const vine = H.createLayeredFoliageCluster(tracker, {
          variant: 'vine',
          style: av.style,
          width: av.w,
          height: av.h,
          depth: 0.24,
          layers: isSoftware ? 3 : 4,
          color: av.color,
          swayAmp: 0.024,
          withShadow: false,
          seed: av.seed,
        });
        vine.position.set(av.x, av.y, av.z);
        midFacadeGroup.add(vine);
        swayingArchVines.push({ handle: vine, phase: i * 1.35 + 0.5 });

        // 鎏金半环花环扣托
        const brk = new THREE.Mesh(vineBracketGeo, mats.champagneGold);
        brk.position.set(av.x, av.y + 0.02, av.z + 0.04);
        const ros = new THREE.Mesh(vineRosetteGeo, mats.gildedBrass);
        ros.position.set(av.x, av.y + 0.10, av.z + 0.06);
        midFacadeGroup.add(brk, ros);
      }
    }
  }

  // =========================================================================
  // 3. 威斯特利亚皇家蓝银霜纹章挂毯（东西端墙 + 后墙翼段 + 柱间高窗侧 + 近景拱柱）
  // =========================================================================
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'hallway_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 西端墙（育婴室两侧 + 拱顶中央家族盾徽旗）
    { x: -25.34, y: 3.55, z: -2.25, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.46, h: 3.15, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.085, phase: 0.2 },
    { x: -25.34, y: 3.55, z: 2.45, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.46, h: 3.15, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.085, phase: 0.9 },
    { x: -25.34, y: 7.15, z: 0.2, rotY: Math.PI * 0.5, style: 'banner', w: 1.42, h: 2.6, primary: '#1344ba', accent: '#e8c776', emblem: 'crest', pleats: 3, fold: 0.07, phase: 1.5 },

    // 东端墙（地下酒窖两侧避让壁挂火把 + 拱顶中央家族盾徽旗）
    { x: 25.34, y: 3.55, z: -2.05, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.48, h: 3.15, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.085, phase: 2.1 },
    { x: 25.34, y: 3.65, z: 3.02, rotY: -Math.PI * 0.5, style: 'banner', w: 0.88, h: 2.95, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.07, phase: 2.7 },
    { x: 25.34, y: 7.15, z: 1.1, rotY: -Math.PI * 0.5, style: 'banner', w: 1.42, h: 2.6, primary: '#1344ba', accent: '#e8c776', emblem: 'crest', pleats: 3, fold: 0.07, phase: 3.3 },

    // 后墙东西翼空墙段：大幅威斯特利亚银霜纹章挂毯
    { x: -23.0, y: 3.22, z: -3.28, rotY: 0, style: 'tapestry', w: 1.12, h: 2.55, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.075, phase: 0.6 },
    { x: 24.25, y: 3.22, z: -3.28, rotY: 0, style: 'tapestry', w: 1.4, h: 2.68, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.08, phase: 1.3 },

    // 后墙中景柱间（高墙盲拱左右成对垂挂，精准退让现有中心挂旗与壁柱）
    { x: -14.85, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 0.5 },
    { x: -12.35, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 1.2 },
    { x: -4.95, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 1.8 },
    { x: -2.25, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 2.4 },
    { x: 5.05, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 3.1 },
    { x: 7.75, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 3.7 },
    { x: 14.75, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.66, h: 2.04, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 4.3 },
    { x: 17.25, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.66, h: 2.04, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 4.9 },

    // 近景双联石柱高处仪仗吊旗（与柱身齐平不占通道视野，净空避开石柱倒角）
    { x: -18.54, y: 6.32, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.72, h: 1.98, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 0.8 },
    { x: -6.18, y: 6.32, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.72, h: 1.98, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 2.0 },
    { x: 6.18, y: 6.32, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.72, h: 1.98, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 3.4 },
    { x: 18.54, y: 6.32, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.72, h: 1.98, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 4.7 },
  ];

  tapestrySpecs.forEach((ts) => {
    const tap = H.createDrapedFabricBanner(tracker, {
      style: ts.style,
      width: ts.w,
      height: ts.h,
      primaryColor: ts.primary,
      accentColor: ts.accent,
      emblem: ts.emblem,
      pleats: ts.pleats,
      foldDepth: ts.fold,
      swallowtail: ts.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, ts.style === 'tapestry' ? 0.45 : 0.65);
  });

  // =========================================================================
  // 4. 精准接触阴影贴片（H.createContactShadowDecal）：彻底消除室内漂浮感
  // =========================================================================

  // 4a. 全部 11 组后墙壁柱底部接触阴影
  fullPilasterXs.forEach((px) => {
    addContactShadow(px, -3.1, 1.18, 0.96, 0.42, { shape: 'rect', y: 0.009 });
  });
  portraitPierXs.forEach((px) => {
    addContactShadow(px - 0.92, -3.18, 0.56, 0.7, 0.36, { shape: 'rect', y: 0.009 });
    addContactShadow(px + 0.92, -3.18, 0.56, 0.7, 0.36, { shape: 'rect', y: 0.009 });
  });

  // 4b. 中央花园大拱门科林斯双石柱、盆栽银叶蕨与石门阶接触阴影
  addContactShadow(-0.16, -3.16, 1.08, 1.08, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(2.96, -3.16, 1.08, 1.08, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(-0.52, -2.76, 0.9, 0.9, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(3.32, -2.76, 0.9, 0.9, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(1.4, -2.95, 3.96, 1.04, 0.34, { shape: 'rect', y: 0.007 });

  // 4c. 4 尊镀银全身骑士铠甲底座（外层方座软影 + 内层深色咬地核心影）
  const knightSpecs = [
    { x: -23.2, z: -2.35, rotY: 0.32 },
    { x: -4.2, z: 2.38, rotY: Math.PI - 0.25 },
    { x: 4.72, z: 1.62, rotY: -Math.PI * 0.72 },
    { x: 18.1, z: -2.35, rotY: -0.25 },
  ];
  knightSpecs.forEach((kn) => {
    addContactShadow(kn.x, kn.z, 1.56, 1.56, 0.46, { shape: 'rect', y: 0.009, rotY: kn.rotY });
    addContactShadow(kn.x, kn.z, 1.08, 1.08, 0.34, { shape: 'oval', y: 0.011 });
  });

  // 4d. 5 张肖像边桌、6 尊青铜火盆、2 张贵宾天鹅绒长凳与 3 处机关立柱底座接触阴影
  [-21.4, -11.1, -6.1, 8.9, 13.7].forEach((tx) => {
    addContactShadow(tx, -2.92, 1.88, 0.98, 0.4, { shape: 'rect', y: 0.009 });
  });

  [
    { x: -1.1, z: 2.28, s: 1.0 },
    { x: -1.1, z: -2.62, s: 1.06 },
    { x: -15.2, z: -2.62, s: 0.85 },
    { x: -6.9, z: -2.62, s: 0.85 },
    { x: 8.0, z: -2.62, s: 0.85 },
    { x: 14.8, z: -2.62, s: 0.85 },
  ].forEach((br) => {
    addContactShadow(br.x, br.z, 1.38 * br.s, 1.38 * br.s, 0.44, { shape: 'oval', y: 0.009 });
  });

  [-21.0, 14.2].forEach((bx) => {
    addContactShadow(bx, 2.42, 2.58, 1.12, 0.44, { shape: 'rect', y: 0.009 });
  });

  addContactShadow(-10.15, 1.58, 1.02, 1.02, 0.42, { shape: 'oval', y: 0.009, rotY: -0.35 });
  addContactShadow(9.75, 1.65, 1.06, 1.06, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-16.85, 1.72, 1.36, 1.36, 0.42, { shape: 'oval', y: 0.009 });

  // 4e. 近景拱廊双联石柱增强接地阴影 + 前后墙脚与 48 米绯红长毯两侧柔和咬地影带
  [-25.3, -18.54, -6.18, 6.18, 18.54, 25.3].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.86, 1.24, 0.44, { shape: 'rect', y: 0.009 });
  });

  // 绯红长毯（x∈[-24,24], z∈[-1.18,+1.28]）两侧连续分段接触阴影 + 两端流苏落地影
  for (let i = 0; i < 8; i++) {
    const segX = -21.0 + i * 6.0;
    addContactShadow(segX, -1.27, 6.35, 0.42, 0.34, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.37, 6.35, 0.42, 0.34, { shape: 'rect', y: 0.007 });
    // 前景石收边沿内侧与后墙踢脚线阴影带
    addContactShadow(segX, 3.42, 6.6, 0.34, 0.26, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, -3.22, 6.6, 0.36, 0.28, { shape: 'rect', y: 0.007 });
  }
  addContactShadow(-24.22, 0.05, 0.68, 2.76, 0.32, { shape: 'rect', y: 0.007 });
  addContactShadow(24.22, 0.05, 0.68, 2.76, 0.32, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 4f. R6 增补：拱门内侧微水汽镜面反射高光带 + 抛光雪瓷大理石窗光映带
  //     严格避开绯红长毯（z∈[-1.46, +1.56]含压毯杆尾饰），零挡人零穿模
  // =========================================================================
  if (typeof H.createWetPuddleMirror === 'function') {
    const dewSpecs = [
      // 星夜观景露台法式拱门内侧清晨霜露微镜（含湿边与谐波轮廓仍严格 z <= -1.78）
      { x: -3.60, z: -2.36, rx: 0.98, rz: 0.34, color: 0xbddbf8, opacity: 0.44, seed: 31 },
      // 中庭花园大拱门内侧微水汽抛光映带（含湿边与谐波轮廓仍严格 z <= -1.68）
      { x: 1.40, z: -2.24, rx: 1.26, rz: 0.34, color: 0xcbe6fb, opacity: 0.46, seed: 47 },
    ];
    for (let i = 0; i < dewSpecs.length; i++) {
      const ds = dewSpecs[i];
      const puddle = H.createWetPuddleMirror(tracker, {
        radiusX: ds.rx,
        radiusZ: ds.rz,
        color: ds.color,
        opacity: ds.opacity,
        seed: ds.seed,
        ripples: true,
        alwaysRipple: false,
        y: 0.011,
      });
      puddle.position.set(ds.x, 0, ds.z);
      group.add(puddle);
      floorMirrors.push(puddle);
    }
  }

  // 抛光雪瓷大理石窗光斜映高光带（长毯南侧对应双拱门透光落地处 z≈1.90，宽 0.44m，严格 z∈[1.68,2.12] 严避长毯与前方家具）
  {
    let sheenTex = null;
    if (typeof document !== 'undefined' && document.createElement) {
      const sc = document.createElement('canvas');
      sc.width = 256;
      sc.height = 128;
      const sg = sc.getContext('2d');
      sg.clearRect(0, 0, 256, 128);
      const rg = sg.createRadialGradient(128, 64, 10, 128, 64, 122);
      rg.addColorStop(0.0, 'rgba(235, 246, 255, 0.85)');
      rg.addColorStop(0.42, 'rgba(186, 224, 254, 0.42)');
      rg.addColorStop(0.78, 'rgba(255, 240, 200, 0.14)');
      rg.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      sg.fillStyle = rg;
      sg.fillRect(0, 0, 256, 128);
      // 模拟大理石接缝处微光反射断层
      sg.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      sg.lineWidth = 1.5;
      sg.beginPath();
      sg.moveTo(42, 64);
      sg.lineTo(214, 64);
      sg.stroke();
      sheenTex = new THREE.CanvasTexture(sc);
      if ('SRGBColorSpace' in THREE) sheenTex.colorSpace = THREE.SRGBColorSpace;
      sheenTex.needsUpdate = true;
      tracker.tex(sheenTex);
    }
    const sheenGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0));
    sheenGeo.rotateX(-Math.PI * 0.5);
    const sheenSpots = [
      { x: -3.55, z: 1.92, w: 2.20, d: 0.44, baseOp: 0.24 },
      { x: 1.40, z: 1.90, w: 2.68, d: 0.44, baseOp: 0.28 },
    ];
    for (let i = 0; i < sheenSpots.length; i++) {
      const ss = sheenSpots[i];
      const sm = tracker.mat(new THREE.MeshBasicMaterial({
        map: sheenTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: ss.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const mesh = new THREE.Mesh(sheenGeo, sm);
      mesh.position.set(ss.x, 0.012, ss.z);
      mesh.scale.set(ss.w, 1, ss.d);
      mesh.renderOrder = 2;
      group.add(mesh);
      floorSheenMats.push({ mat: sm, baseOp: ss.baseOp, phase: i * 1.4 });
    }
  }

  // =========================================================================
  // 4g. R6 增补：东西端廊口典雅石雕护脚座（贴靠端墙角落 |x|=24.86 > walkBounds 24.0）与精细接触阴影
  // =========================================================================
  {
    const bollardGroup = new THREE.Group();
    bollardGroup.name = 'hallway_near_end_stone_bollards';
    group.add(bollardGroup);

    const bollardProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.21, 0.08),
      new THREE.Vector2(0.165, 0.13),
      new THREE.Vector2(0.135, 0.20),
      new THREE.Vector2(0.125, 0.46),
      new THREE.Vector2(0.155, 0.54),
      new THREE.Vector2(0.185, 0.61),
      new THREE.Vector2(0.145, 0.66),
      new THREE.Vector2(0.095, 0.69),
      new THREE.Vector2(0.002, 0.70),
    ];
    const bollardLatheGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 16));
    const bollardPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.10, 0.46));
    const bollardRingGeo = tracker.geo(new THREE.TorusGeometry(0.142, 0.014, 8, 18));
    bollardRingGeo.rotateX(Math.PI * 0.5);
    const bollardOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 1));

    // 严格置于育婴室拱门(-25.42, z=0.2)与地下酒窖拱门(+25.44, z=1.1)门框外侧墙角，零阻塞
    const bollardCoords = [
      { x: -24.86, z: -1.58 },
      { x: -24.86, z: 1.98 },
      { x: 24.86, z: -0.78 },
      { x: 24.86, z: 2.74 },
    ];
    for (let i = 0; i < bollardCoords.length; i++) {
      const bc = bollardCoords[i];
      const bg = new THREE.Group();
      bg.position.set(bc.x, 0, bc.z);

      const plinth = new THREE.Mesh(bollardPlinthGeo, mats.marblePlinth);
      plinth.position.y = 0.05;
      const body = new THREE.Mesh(bollardLatheGeo, mats.marbleRelief);
      body.position.y = 0.08;
      body.castShadow = true;
      const midRing = new THREE.Mesh(bollardRingGeo, mats.champagneGold);
      midRing.position.y = 0.38;
      const topRing = new THREE.Mesh(bollardRingGeo, mats.gildedBrass);
      topRing.scale.setScalar(1.18);
      topRing.position.y = 0.68;
      const orb = new THREE.Mesh(bollardOrbGeo, mats.crestCrystal);
      orb.position.y = 0.84;

      bg.add(plinth, body, midRing, topRing, orb);
      bollardGroup.add(bg);

      // 双层精细接地阴影（方座软影 + 核心咬地影）
      addContactShadow(bc.x, bc.z, 0.72, 0.72, 0.44, { shape: 'rect', y: 0.009 });
      addContactShadow(bc.x, bc.z, 0.52, 0.52, 0.30, { shape: 'oval', y: 0.011 });
    }
  }

  // =========================================================================
  // 5. 低矮金铜压毯杆精雕配件（23 组压毯站：增补中段/端头压杆 + 全部 U 型地锚卡扣、车制橡果尾饰与鎏金套环）
  //    所有五金最高仅 y <= 0.058m，既呈现殿堂级近景细节又绝不绊脚挡人！
  // =========================================================================
  const carpetRodGroup = new THREE.Group();
  carpetRodGroup.name = 'hallway_near_carpet_brass_rods';
  group.add(carpetRodGroup);

  // 既有压杆位于 rx = -22..+22 步长 4.4（共 11 根）；在中间步长（±2.2 偏移）与两端流苏边增补 12 根压杆
  const newRodXs = [-23.85, -19.8, -15.4, -11.0, -6.6, -2.2, 2.2, 6.6, 11.0, 15.4, 19.8, 23.85];
  const allRodXs = [];
  for (let rx = -22; rx <= 22.01; rx += 4.4) allRodXs.push(Number(rx.toFixed(2)));
  for (let i = 0; i < newRodXs.length; i++) allRodXs.push(newRodXs[i]);

  // 5a. 新增 12 根低矮金铜圆柱压毯杆（InstancedMesh）
  const newBarGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 2.62, 10));
  newBarGeo.rotateX(Math.PI * 0.5);
  const newBarInst = new THREE.InstancedMesh(newBarGeo, mats.gildedBrass, newRodXs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < newRodXs.length; i++) {
    dummy.position.set(newRodXs[i], 0.035, 0.05);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    newBarInst.setMatrixAt(i, dummy.matrix);
  }
  newBarInst.instanceMatrix.needsUpdate = true;
  carpetRodGroup.add(newBarInst);

  // 5b. 全部 23 组压毯杆两端：青铜地锚底板 + 鎏金 U 型卡环 + 车制橡果金铜尾饰 + 锚固铆钉 + 杆身珠环
  const endCount = allRodXs.length * 2;
  const bracketBaseGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.024, 0.13));
  const bracketEyeGeo = tracker.geo(new THREE.TorusGeometry(0.031, 0.01, 8, 14));
  const finialProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.016),
    new THREE.Vector2(0.038, 0.042),
    new THREE.Vector2(0.032, 0.072),
    new THREE.Vector2(0.016, 0.098),
    new THREE.Vector2(0.002, 0.118),
  ];
  const finialGeo = tracker.geo(new THREE.LatheGeometry(finialProfile, 10));
  const boltGeo = tracker.geo(new THREE.CylinderGeometry(0.01, 0.012, 0.012, 6));
  const collarGeo = tracker.geo(new THREE.TorusGeometry(0.027, 0.007, 6, 12));

  const bracketBaseInst = new THREE.InstancedMesh(bracketBaseGeo, mats.antiqueBronze, endCount);
  const bracketEyeInst = new THREE.InstancedMesh(bracketEyeGeo, mats.champagneGold, endCount);
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, endCount);
  const boltInst = new THREE.InstancedMesh(boltGeo, mats.champagneGold, endCount * 2);
  const collarInst = new THREE.InstancedMesh(collarGeo, mats.champagneGold, allRodXs.length * 3);

  let eIdx = 0;
  let bIdx = 0;
  let cIdx = 0;
  const endSides = [
    { zClamp: -1.245, zFinial: -1.305, finRotX: -Math.PI * 0.5 },
    { zClamp: 1.345, zFinial: 1.405, finRotX: Math.PI * 0.5 },
  ];
  const collarZs = [-0.68, 0.05, 0.78];

  for (let i = 0; i < allRodXs.length; i++) {
    const rx = allRodXs[i];
    for (let s = 0; s < endSides.length; s++) {
      const es = endSides[s];
      // 青铜锚座底板
      dummy.position.set(rx, 0.014, es.zClamp);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bracketBaseInst.setMatrixAt(eIdx, dummy.matrix);

      // 鎏金压杆卡环（环绕沿 Z 轴的压毯杆）
      dummy.position.set(rx, 0.036, es.zClamp);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bracketEyeInst.setMatrixAt(eIdx, dummy.matrix);

      // 车制金铜橡果尾饰（朝地毯外侧伸出）
      dummy.position.set(rx, 0.035, es.zFinial);
      dummy.rotation.set(es.finRotX, 0, 0);
      dummy.updateMatrix();
      finialInst.setMatrixAt(eIdx, dummy.matrix);

      // 左右两枚鎏金锚固圆头钉
      dummy.position.set(rx - 0.036, 0.029, es.zClamp);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      boltInst.setMatrixAt(bIdx++, dummy.matrix);

      dummy.position.set(rx + 0.036, 0.029, es.zClamp);
      dummy.updateMatrix();
      boltInst.setMatrixAt(bIdx++, dummy.matrix);

      eIdx++;
    }

    // 压杆身三处珠节鎏金套环
    for (let c = 0; c < collarZs.length; c++) {
      dummy.position.set(rx, 0.035, collarZs[c]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      collarInst.setMatrixAt(cIdx++, dummy.matrix);
    }
  }

  bracketBaseInst.instanceMatrix.needsUpdate = true;
  bracketEyeInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  boltInst.instanceMatrix.needsUpdate = true;
  collarInst.instanceMatrix.needsUpdate = true;
  carpetRodGroup.add(bracketBaseInst, bracketEyeInst, finialInst, boltInst, collarInst);

  // =========================================================================
  // 帧更新：零 GC 室内微风帷幕、纹章挂毯、拱门银叶垂蔓与地坪水镜律动
  // =========================================================================
  const draftEnv = { windStrength: 0.25 };
  const sheenColDawn = new THREE.Color(0xdbeafe);
  const sheenColDusk = new THREE.Color(0xffd7b0);
  const sheenColNight = new THREE.Color(0x7dd3fc);
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
    const baseDraft = 0.16 + rawWind * 0.38;
    const n = swayingFabrics.length;

    // 软渲染环境下隔帧分批更新布料顶点，首帧全量同步确保静帧截图垂褶饱满
    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 拱门柱肩小型银叶霜花垂蔓微摆
    for (let i = 0; i < swayingArchVines.length; i++) {
      const av = swayingArchVines[i];
      av.handle.sway(elapsed + av.phase, 0.45 + rawWind * 0.85);
    }

    // 拱门内侧微水汽镜面 & 抛光大理石窗光映带昼夜同步
    for (let i = 0; i < floorMirrors.length; i++) {
      floorMirrors[i].update(elapsed, env || null);
    }
    if (floorSheenMats.length > 0) {
      const sun = env && env.sunFactor ? env.sunFactor : 0;
      const dusk = env && env.duskFactor ? env.duskFactor : 0;
      const night = env && env.nightFactor ? env.nightFactor : 0;
      for (let i = 0; i < floorSheenMats.length; i++) {
        const item = floorSheenMats[i];
        item.mat.color.copy(sheenColDawn);
        if (dusk > 0.01) item.mat.color.lerp(sheenColDusk, dusk * 0.72);
        if (night > 0.01) item.mat.color.lerp(sheenColNight, night * 0.78);
        const breathe = 0.9 + 0.1 * Math.sin(elapsed * 1.15 + item.phase);
        const lum = 0.72 + sun * 0.38 + dusk * 0.26 + night * 0.12;
        item.mat.opacity = Math.min(0.42, item.baseOp * lum * breathe);
      }
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    swayingArchVines.length = 0;
    floorMirrors.length = 0;
    floorSheenMats.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
