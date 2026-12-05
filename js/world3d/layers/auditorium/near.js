/**
 * js/world3d/layers/auditorium/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 皇家星穹大礼堂 (auditorium) — 近景框景与中景建筑精修层（Near Layer）
 *
 * 设计铁律（严格零 import，零新增 PointLight，纯 LF，全资源由 H.createTracker() 回收）：
 *   1. R2 前景电影级框景（z = 5.12 > walkBounds.maxZ = 3.0，中轴 12.2m 视野 100% 通透）：
 *      - 三跨连续皇家哥特雕花石拱廊（H.createExtrudedGothicArch）与双联雪瓷柱头，无缝衔接基底 z=5.2 檐口；
 *      - 垂坠香槟金穗边皇家蓝丝绒帷幕与上拱角束腰垂幔（H.createDrapedFabricBanner），四机位零挡镜。
 *   2. R3 中景主殿柱廊与彩窗解积木化：
 *      - 左右侧墙增补 6 扇高耸哥特彩窗拱肋（H.createExtrudedGothicArch · tracery: true, stainedGlass: true, glassTheme: 'cobalt'）；
 *      - 后壁 6 扇高窗增补立体斜角哥特窗肋（tracery: true, stainedGlass: false 保留远景透视）+ 2 处翼端钴蓝盲彩窗 + 中央圣龛巨型凯旋哥特拱；
 *      - 全场 8 根主石柱、6 根包厢托柱、二层阳台腰带与中央半圆三阶讲台增补 PBR 浮雕柱础、齿饰檐口与金线浮雕收边。
 *   3. R4 地坪大理石镜影与全量接触阴影：
 *      - 红毯两侧点缀克制抛光雪瓷大理石微镜面（H.createWetPuddleMirror，室内零雨涟漪高殿堂光感）与金铜压毯收边；
 *      - 为基底与新增石柱、讲台、讲坛、圣火烛台、花瓶、拉杆座、荣誉讲架、观礼席阶梯与前景拱柱全量铺设 H.createContactShadowDecal。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'auditorium_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -20,
    maxX: 20,
    minZ: -2.8,
    maxZ: 3.0,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 2.1），精准对齐基底 z=5.20 檐口横梁
  const frontArchZ = Math.max((walkBounds.maxZ || 3.0) + 2.12, 5.12);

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
  // 共享雪瓷 / 皇家深蓝 / 香槟星金 PBR 浮雕材质库
  // =========================================================================
  const mats = {
    porcelainRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf2fc,
      ...(ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.03 } : {}),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.56,
      metalness: 0.06,
    })),
    porcelainTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6e3f4,
      ...(ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.036 } : {}),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.52,
      metalness: 0.08,
    })),
    marblePolished: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7ff,
      ...(marbleBump ? { bumpMap: marbleBump, bumpScale: 0.02 } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.24,
      metalness: 0.09,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f7,
      ...(marbleBump ? { bumpMap: marbleBump, bumpScale: 0.024 } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.32,
      metalness: 0.08,
    })),
    royalFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1641a6,
      ...(ashlarBump ? { bumpMap: cloneRepeatMap(ashlarBump, 14, 1), bumpScale: 0.018 } : {}),
      roughness: 0.44,
      metalness: 0.22,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36b,
      roughness: 0.24,
      metalness: 0.88,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f6934,
      roughness: 0.36,
      metalness: 0.82,
    })),
  };

  const gothicArches = [];
  const swayingFabrics = [];
  const marbleMirrors = [];
  const contactShadows = [];

  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.010, rotY = 0, color = 0x0d1629 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // =========================================================================
  // 一、R2 前景电影级框景（z = 5.12，中央 12.2m 主仪典通道 100% 通透）
  //     三跨皇家哥特雕花石拱 + 双联雪瓷壁柱 + 垂坠香槟金穗边皇家蓝丝绒垂幔
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'auditorium_foreground_proscenium';
  group.add(fgGroup);

  // 中央主跨 width=12.2 (净口 ±6.10m，完整让出 hero/near/props/far 四机位视线)，双侧翼跨 width=12.2
  const fgArchSpecs = [
    { x: -13.44, width: 12.2 },
    { x: 0.0,    width: 12.2 },
    { x: 13.44,  width: 12.2 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 10.15,
      frameWidth: 0.62,
      depth: 0.64,
      springRatio: 0.64,
      color: 0xebf3ff,
      accentColor: 0xe6c36b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // 前景双联石柱接缝处精雕雪瓷壁柱、鎏金柱头与菱星拱肩徽饰（x = ±6.72, ±20.16）
  const coupledPierXs = [-20.16, -6.72, 6.72, 20.16];
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.56, 0.34, 0.92));
  const pierShaftGeo = tracker.geo(new THREE.BoxGeometry(0.24, 6.25, 0.82));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.58, 0.28, 0.92));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.64, 0.08, 0.96));
  const pierCrownGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const pBase = new THREE.Mesh(pierBaseGeo, mats.marblePlinth);
    pBase.position.set(px, 0.17, frontArchZ);
    const pShaft = new THREE.Mesh(pierShaftGeo, mats.marblePolished);
    pShaft.position.set(px, 3.42, frontArchZ);
    const pCap = new THREE.Mesh(pierCapGeo, mats.porcelainTrim);
    pCap.position.set(px, 6.52, frontArchZ);
    const pGold = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    pGold.position.set(px, 6.70, frontArchZ);
    const pGem = new THREE.Mesh(pierCrownGemGeo, mats.champagneGold);
    pGem.scale.set(0.85, 1.45, 0.48);
    pGem.position.set(px, 8.65, frontArchZ + 0.42);
    fgGroup.add(pBase, pShaft, pCap, pGold, pGem);
  }

  // 前景拱顶连续皇家蓝金浮雕檐带（与基底 z=5.20 y=10.35 檐口严密扣合）
  const fgBlueBelt = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(44.8, 0.34, 0.78)),
    mats.royalFrieze
  );
  fgBlueBelt.position.set(0, 10.12, frontArchZ);
  const fgGoldLip = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(45.0, 0.08, 0.86)),
    mats.champagneGold
  );
  fgGoldLip.position.set(0, 9.93, frontArchZ);
  fgGroup.add(fgBlueBelt, fgGoldLip);

  // 前景皇家蓝丝绒垂幔（紧贴双联石柱内/外侧，左右收束框景，绝不侵入 ±4.9m 中轴通道）
  const fgCurtainZ = frontArchZ - 0.54; // z = 4.58
  const fgCurtainSpecs = [
    { x: -19.05, w: 1.04, side: -1, phase: 0.3 },
    { x: -7.82,  w: 1.06, side: 1,  phase: 1.1 },
    { x: -5.66,  w: 1.04, side: -1, phase: 1.9 }, // hero 左侧主框景垂幔（内缘 -5.14m）
    { x:  5.66,  w: 1.04, side: 1,  phase: 2.7 }, // hero 右侧主框景垂幔（内缘 +5.14m）
    { x:  7.82,  w: 1.06, side: -1, phase: 3.5 },
    { x:  19.05, w: 1.04, side: 1,  phase: 4.3 },
  ];
  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.30, 0.028, 8, 18));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.28, 8));

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cc = fgCurtainSpecs[i];
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 6.35,
      primaryColor: '#12388f',
      accentColor: '#e6c36b',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.15,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    drape.position.set(cc.x, 3.48, fgCurtainZ);
    fgGroup.add(drape);
    registerFabric(drape, cc.phase, 0.55);

    // 香槟金束腰环与流苏坠饰
    const tieRing = new THREE.Mesh(tieRingGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.24, 0.56, 1.0);
    tieRing.position.set(cc.x, 2.72, fgCurtainZ + 0.04);
    const tassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tassel.position.set(cc.x - cc.side * 0.36, 2.50, fgCurtainZ + 0.08);
    fgGroup.add(tieRing, tassel);
  }

  // 上拱角皇家蓝鎏金穗边斜垂幔（轻柔修饰左上/右上主拱角，绝不挡中央吊灯与高穹顶）
  [-13.44, 0.0, 13.44].forEach((bayX, bi) => {
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.95,
        height: 0.88,
        primaryColor: '#12388f',
        accentColor: '#e6c36b',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.09,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * 4.85, 7.62, frontArchZ - 0.48);
      swag.rotation.z = side * 0.46;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.5 + (side > 0 ? 0.8 : 0.0), 0.32);
    });
  });

  // =========================================================================
  // 二、R3 中景主殿柱廊、哥特彩窗拱肋与仪典台基解积木化
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'auditorium_midground_architecture';
  group.add(midGroup);

  // 2.1 左右侧墙 6 扇高耸钴蓝哥特彩窗拱肋（tracery: true, stainedGlass: true, glassTheme: 'cobalt'）
  //     精确错开西侧双门（z=1.0, z=-1.65）与东侧门（z=0.4），让侧墙从单调灰壁升级为宏伟圣堂彩窗廊！
  const sideWindowSpecs = [
    { x: -21.62, z: -7.1, ry:  Math.PI * 0.5, y: 4.15, w: 2.35, h: 5.75 },
    { x: -21.62, z: -4.1, ry:  Math.PI * 0.5, y: 4.15, w: 2.35, h: 5.75 },
    { x: -21.62, z:  3.1, ry:  Math.PI * 0.5, y: 4.15, w: 2.25, h: 5.55 },
    { x:  21.62, z: -7.1, ry: -Math.PI * 0.5, y: 4.15, w: 2.35, h: 5.75 },
    { x:  21.62, z: -4.1, ry: -Math.PI * 0.5, y: 4.15, w: 2.35, h: 5.75 },
    { x:  21.62, z:  3.1, ry: -Math.PI * 0.5, y: 4.15, w: 2.25, h: 5.55 },
  ];
  for (let i = 0; i < sideWindowSpecs.length; i++) {
    const sw = sideWindowSpecs[i];
    const sArch = H.createExtrudedGothicArch(tracker, {
      width: sw.w,
      height: sw.h,
      frameWidth: 0.24,
      depth: 0.26,
      springRatio: 0.56,
      color: 0xe6effa,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cobalt',
      pillarBases: true,
      withShadow: false,
    });
    sArch.position.set(sw.x, sw.y, sw.z);
    sArch.rotation.y = sw.ry;
    midGroup.add(sArch);
    gothicArches.push(sArch);
  }

  // 2.2 后壁 6 扇高窗增补斜角哥特窗框与四叶草石肋（stainedGlass: false 完美透出 far.js 圣堂星穹远景！）
  const rearWinArchSpecs = [
    { x: -16.8, y: 5.38, w: 2.32, h: 5.52 },
    { x: -11.6, y: 5.28, w: 2.42, h: 5.88 },
    { x: -6.8,  y: 5.32, w: 2.42, h: 5.96 },
    { x:  6.8,  y: 5.32, w: 2.42, h: 5.96 },
    { x:  11.6, y: 5.28, w: 2.42, h: 5.88 },
    { x:  16.8, y: 5.38, w: 2.32, h: 5.52 },
  ];
  for (let i = 0; i < rearWinArchSpecs.length; i++) {
    const rw = rearWinArchSpecs[i];
    const rArch = H.createExtrudedGothicArch(tracker, {
      width: rw.w,
      height: rw.h,
      frameWidth: 0.20,
      depth: 0.24,
      springRatio: 0.55,
      color: 0xe4edf8,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    rArch.position.set(rw.x, rw.y, -10.08);
    midGroup.add(rArch);
    gothicArches.push(rArch);

    // 雕花雪瓷窗台滴水线与鎏金托沿
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w + 0.62, 0.14, 0.36)),
      mats.porcelainTrim
    );
    sill.position.set(rw.x, rw.y - 0.08, -10.06);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w + 0.68, 0.04, 0.39)),
      mats.champagneGold
    );
    sillGold.position.set(rw.x, rw.y - 0.16, -10.05);
    midGroup.add(sill, sillGold);
  }

  // 2.3 后壁左右翼端（管风琴下方空墙段 x=±19.6）增补 2 扇钴蓝彩窗壁龛
  [-19.6, 19.6].forEach((ex) => {
    const endArch = H.createExtrudedGothicArch(tracker, {
      width: 1.95,
      height: 4.35,
      frameWidth: 0.20,
      depth: 0.22,
      springRatio: 0.58,
      color: 0xe2ecf8,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cobalt',
      pillarBases: true,
      withShadow: false,
    });
    endArch.position.set(ex, 0.85, -10.22);
    midGroup.add(endArch);
    gothicArches.push(endArch);
  });

  // 2.4 中央圣龛凯旋巨型哥特尖拱（围绕《七座山》壁画与巨型玫瑰彩窗，彻底赋予圣坛殿堂仪式纵深）
  const apseTriumphalArch = H.createExtrudedGothicArch(tracker, {
    width: 9.45,
    height: 12.65,
    frameWidth: 0.46,
    depth: 0.48,
    springRatio: 0.66,
    color: 0xeef5ff,
    accentColor: 0xe6c36b,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  apseTriumphalArch.position.set(0, 0.84, -9.68);
  midGroup.add(apseTriumphalArch);
  gothicArches.push(apseTriumphalArch);

  // 2.5 全场 8 根后壁哥特大石柱与 6 根包厢托柱：八角雕饰柱础、鎏金双腰环与垂直棱肋解积木化
  const mainPillarXs = [-19.2, -14.2, -9.2, -4.8, 4.8, 9.2, 14.2, 19.2];
  const plinthProfile = [
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.76, 0.16),
    new THREE.Vector2(0.66, 0.30),
    new THREE.Vector2(0.60, 0.56),
    new THREE.Vector2(0.50, 0.78),
  ];
  const carvedPlinthGeo = tracker.geo(new THREE.LatheGeometry(plinthProfile, 8));
  const collarGoldGeo = tracker.geo(new THREE.TorusGeometry(0.52, 0.042, 8, 20));
  const fluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.056, 9.2, 7));

  for (let i = 0; i < mainPillarXs.length; i++) {
    const px = mainPillarXs[i];
    const pl = new THREE.Mesh(carvedPlinthGeo, mats.marblePlinth);
    pl.position.set(px, 0, -9.4);
    pl.rotation.y = Math.PI / 8;

    const g1 = new THREE.Mesh(collarGoldGeo, mats.champagneGold);
    g1.rotation.x = Math.PI * 0.5;
    g1.position.set(px, 0.80, -9.4);

    const g2 = new THREE.Mesh(collarGoldGeo, mats.champagneGold);
    g2.rotation.x = Math.PI * 0.5;
    g2.scale.setScalar(0.92);
    g2.position.set(px, 5.18, -9.4);

    // 柱身前侧 3 道垂直哥特石肋
    for (let r = -1; r <= 1; r++) {
      const ang = r * 0.52;
      const rib = new THREE.Mesh(fluteRibGeo, mats.porcelainRelief);
      rib.position.set(px + Math.sin(ang) * 0.44, 5.45, -9.4 + Math.cos(ang) * 0.44);
      midGroup.add(rib);
    }
    midGroup.add(pl, g1, g2);
  }

  // 二层歌剧包厢 6 根托柱柱础与柱头雕饰 + 阳台金线浮雕腰带与齿饰檐口
  const balColXs = [-17.8, -12.4, -7.0, 7.0, 12.4, 17.8];
  const balPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.42, 0.36, 8));
  const balGoldGeo = tracker.geo(new THREE.TorusGeometry(0.31, 0.032, 8, 16));
  for (let i = 0; i < balColXs.length; i++) {
    const bx = balColXs[i];
    const bp = new THREE.Mesh(balPlinthGeo, mats.marblePlinth);
    bp.position.set(bx, 0.18, -7.55);
    const bgBot = new THREE.Mesh(balGoldGeo, mats.champagneGold);
    bgBot.rotation.x = Math.PI * 0.5;
    bgBot.position.set(bx, 0.38, -7.55);
    const bgTop = new THREE.Mesh(balGoldGeo, mats.champagneGold);
    bgTop.rotation.x = Math.PI * 0.5;
    bgTop.position.set(bx, 4.78, -7.55);
    midGroup.add(bp, bgBot, bgTop);
  }

  // 二层包厢前缘皇家蓝金浮雕腰带 + 哥特齿饰（InstancedMesh）
  [-12.4, 12.4].forEach((bx) => {
    const friezeBlue = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(12.24, 0.18, 0.12)),
      mats.royalFrieze
    );
    friezeBlue.position.set(bx, 5.14, -7.36);
    const friezeGoldLow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(12.30, 0.045, 0.16)),
      mats.champagneGold
    );
    friezeGoldLow.position.set(bx, 5.02, -7.35);
    midGroup.add(friezeBlue, friezeGoldLow);
  });

  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.16));
    const dentilCoords = [];
    [-12.4, 12.4].forEach((bx) => {
      for (let ox = -5.8; ox <= 5.81; ox += 0.58) {
        dentilCoords.push([bx + ox, 4.88, -7.36]);
      }
    });
    for (let dx = -21.0; dx <= 21.01; dx += 0.72) {
      dentilCoords.push([dx, 10.16, -10.12]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.porcelainTrim, dentilCoords.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilCoords.length; i++) {
      const [dx, dy, dz] = dentilCoords[i];
      dummy.position.set(dx, dy, dz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2.6 中央仪典台基石阶收边与雪瓷鎏金仪仗短柱（紧贴半径 3.35m 三级石阶外沿）
  const stageRingSpecs = [
    { r: 3.43, y: 0.03 },
    { r: 3.03, y: 0.30 },
    { r: 2.63, y: 0.58 },
  ];
  for (let i = 0; i < stageRingSpecs.length; i++) {
    const sr = stageRingSpecs[i];
    const blueFillet = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(sr.r, 0.026, 8, 44)),
      mats.royalFrieze
    );
    blueFillet.rotation.x = Math.PI * 0.5;
    blueFillet.position.set(0, sr.y, -4.6);
    midGroup.add(blueFillet);
  }

  // 高台阶梯左右仪典雪瓷短护柱（x = ±3.28, z = -3.02，与讲台阶弧精准呼应，不挡通道）
  const bollardProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.20, 0.14),
    new THREE.Vector2(0.14, 0.24),
    new THREE.Vector2(0.12, 0.76),
    new THREE.Vector2(0.18, 0.86),
    new THREE.Vector2(0.15, 0.94),
    new THREE.Vector2(0.002, 0.98),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 12));
  const bollardFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.10, 0));
  [-3.28, 3.28].forEach((bx) => {
    const bol = new THREE.Mesh(bollardGeo, mats.marblePolished);
    bol.position.set(bx, 0, -3.02);
    bol.castShadow = true;
    const fin = new THREE.Mesh(bollardFinialGeo, mats.champagneGold);
    fin.scale.set(0.82, 1.35, 0.82);
    fin.position.set(bx, 1.08, -3.02);
    midGroup.add(bol, fin);
    addContactShadow(bx, -3.02, 0.82, 0.82, 0.40, { shape: 'oval', y: 0.011 });
  });

  // =========================================================================
  // 三、R4 地坪抛光大理石微镜影、金铜压毯收边与全量接触阴影
  // =========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'auditorium_floor_polish';
  group.add(floorGroup);

  // 3.1 雪瓷大理石地面克制抛光微镜面（高殿堂光感、室内零雨点涟漪、完全避开红毯与交互符印）
  const mirrorSpecs = [
    { x: -3.55, z: 2.55, rx: 1.55, rz: 0.62, ry:  0.04, op: 0.30, seed: 109 },
    { x:  3.55, z: 2.55, rx: 1.55, rz: 0.62, ry: -0.04, op: 0.30, seed: 211 },
    { x: -8.25, z: -2.35, rx: 1.85, rz: 0.58, ry:  0.03, op: 0.28, seed: 307 },
    { x:  8.45, z: -2.35, rx: 1.85, rz: 0.58, ry: -0.03, op: 0.28, seed: 409 },
    { x: -13.6, z: 2.58, rx: 1.75, rz: 0.58, ry: -0.02, op: 0.26, seed: 503 },
    { x:  13.6, z: 2.58, rx: 1.75, rz: 0.58, ry:  0.02, op: 0.26, seed: 607 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const mirror = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: 0xb9d6f4,
      opacity: ms.op,
      seed: ms.seed,
      ripples: false,
      alwaysRipple: false,
      y: 0.011,
    });
    mirror.position.set(ms.x, 0, ms.z);
    mirror.rotation.y = ms.ry;
    floorGroup.add(mirror);
    marbleMirrors.push(mirror);
  }

  // 3.2 皇家仪典红毯两侧金线压边条与低矮黄铜压毯杆（y <= 0.036m，绝不绊脚）
  const hTrimGeo = tracker.geo(new THREE.BoxGeometry(41.6, 0.024, 0.075));
  [-1.54, 1.94].forEach((tz) => {
    const trim = new THREE.Mesh(hTrimGeo, mats.champagneGold);
    trim.position.set(0, 0.014, tz);
    floorGroup.add(trim);
  });
  const vTrimGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.026, 8.2));
  [-2.12, 2.12].forEach((tx) => {
    const vTrim = new THREE.Mesh(vTrimGeo, mats.champagneGold);
    vTrim.position.set(tx, 0.015, -0.8);
    floorGroup.add(vTrim);
  });

  // 沿东西主仪典红毯每 3.6m 布置精致黄铜压毯圆杆与两端橡果尾饰（InstancedMesh）
  {
    const rodXs = [];
    for (let rx = -18.0; rx <= 18.01; rx += 3.6) {
      if (Math.abs(rx) < 2.6) continue; // 让出中央星穹魔纹圆徽与纵向红毯交叉口
      rodXs.push(Number(rx.toFixed(2)));
    }
    const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 3.58, 8));
    rodGeo.rotateX(Math.PI * 0.5);
    const finGeo = tracker.geo(new THREE.SphereGeometry(0.034, 8, 6));
    const rodInst = new THREE.InstancedMesh(rodGeo, mats.champagneGold, rodXs.length);
    const finInst = new THREE.InstancedMesh(finGeo, mats.antiqueBronze, rodXs.length * 2);
    const dummy = new THREE.Object3D();
    let fIdx = 0;
    for (let i = 0; i < rodXs.length; i++) {
      const rx = rodXs[i];
      dummy.position.set(rx, 0.026, 0.2);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rodInst.setMatrixAt(i, dummy.matrix);

      for (const ez of [-1.62, 2.02]) {
        dummy.position.set(rx, 0.028, ez);
        dummy.scale.set(1.0, 0.85, 1.35);
        dummy.updateMatrix();
        finInst.setMatrixAt(fIdx++, dummy.matrix);
      }
    }
    rodInst.instanceMatrix.needsUpdate = true;
    finInst.instanceMatrix.needsUpdate = true;
    floorGroup.add(rodInst, finInst);
  }

  // 3.3 全量接地接触阴影贴片（H.createContactShadowDecal）：覆盖全部基底与新增柱、台、架、席、炉、瓶！
  // (a) 中央三阶半圆讲台基座、台背延伸基座与高台首席讲坛底座（落于 y=0.852 高台顶面）
  addContactShadow(0, -4.6, 7.65, 7.65, 0.46, { shape: 'oval', y: 0.010 });
  addContactShadow(0, -6.3, 8.10, 4.40, 0.42, { shape: 'rect', y: 0.010 });
  addContactShadow(0, -3.55, 1.95, 1.45, 0.40, { shape: 'rect', y: 0.856 });

  // (b) 高台两侧 4 座黄铜圣火烛台 + 2 座基底雪瓷铃兰花瓶
  [[-4.2, -4.4], [-2.75, -3.55], [2.75, -3.55], [4.2, -4.4]].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 1.32, 1.32, 0.44, { shape: 'oval', y: 0.011 });
  });
  [-3.85, 3.85].forEach((vx) => {
    addContactShadow(vx, -2.55, 0.96, 0.96, 0.42, { shape: 'oval', y: 0.011 });
  });

  // (c) 荣誉名录陈列讲架 (6.2, -2.25) 与红绒灯控拉杆座 (-5.6, -0.05)
  addContactShadow(6.2, -2.25, 1.68, 1.38, 0.44, { shape: 'rect', y: 0.011 });
  addContactShadow(-5.6, -0.05, 1.46, 1.46, 0.44, { shape: 'oval', y: 0.011 });

  // (d) 全部 8 根后壁主哥特石柱 + 6 根二层包厢托柱
  for (let i = 0; i < mainPillarXs.length; i++) {
    addContactShadow(mainPillarXs[i], -9.4, 2.05, 2.05, 0.46, { shape: 'oval', y: 0.010 });
  }
  for (let i = 0; i < balColXs.length; i++) {
    addContactShadow(balColXs[i], -7.55, 1.38, 1.38, 0.42, { shape: 'oval', y: 0.010 });
  }

  // (e) 左右千座阶梯式观礼席前缘与内侧咬地接触阴影
  [-10.4, 10.4].forEach((sx) => {
    addContactShadow(sx, -3.52, 11.2, 0.88, 0.42, { shape: 'rect', y: 0.010 });
    const innerEdgeX = sx < 0 ? sx + 5.38 : sx - 5.38;
    addContactShadow(innerEdgeX, -6.05, 0.86, 5.4, 0.36, { shape: 'rect', y: 0.010 });
  });

  // (f) 基底前景双花坛墩 (±13.8, 4.7) 与新增前景双联石柱 (±6.72, ±20.16, z=5.12)
  [-13.8, 13.8].forEach((fx) => {
    addContactShadow(fx, 4.7, 1.48, 1.48, 0.42, { shape: 'rect', y: 0.010 });
  });
  for (let i = 0; i < coupledPierXs.length; i++) {
    addContactShadow(coupledPierXs[i], frontArchZ, 2.15, 1.52, 0.46, { shape: 'rect', y: 0.010 });
  }

  // (g) 东西主仪典红毯两侧连续分段柔影带 & 三座礼堂拱门门槛阴影
  for (let i = 0; i < 6; i++) {
    const segX = -17.0 + i * 6.8;
    addContactShadow(segX, -1.62, 7.1, 0.42, 0.28, { shape: 'rect', y: 0.008 });
    addContactShadow(segX, 2.02, 7.1, 0.42, 0.28, { shape: 'rect', y: 0.008 });
  }
  addContactShadow(-21.2, 1.0, 1.25, 3.2, 0.38, { shape: 'rect', y: 0.009 });
  addContactShadow(-21.2, -1.65, 1.25, 2.8, 0.38, { shape: 'rect', y: 0.009 });
  addContactShadow(21.2, 0.4, 1.25, 3.3, 0.38, { shape: 'rect', y: 0.009 });

  // =========================================================================
  // 零 GC 每帧动态联动 update(dt, elapsed, env) 与资源回收 dispose()
  // =========================================================================
  const indoorMirrorEnv = { duskFactor: 0, nightFactor: 0, rainIntensity: 0 };
  const draftEnv = { windStrength: 0.2 };
  let frameTick = 0;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.4;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0.4;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;

    // 1. 哥特彩窗拱肋（侧墙 & 翼端钴蓝彩窗）昼夜与雷电辉度响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 2. 前景皇家蓝丝绒垂幔室内轻风微拂（软渲染隔帧节流，首帧全量同步）
    const nFab = swayingFabrics.length;
    if (nFab > 0) {
      const baseDraft = 0.14 + wind * 0.32;
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < nFab; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(safeElapsed + item.phase, draftEnv);
      }
    }
    frameTick++;

    // 3. 抛光雪瓷大理石微镜面色温随昼夜融合（强制室内 rainIntensity=0 绝不冒雨滴涟漪）
    indoorMirrorEnv.duskFactor = duskF;
    indoorMirrorEnv.nightFactor = nightF;
    indoorMirrorEnv.rainIntensity = 0;
    for (let i = 0; i < marbleMirrors.length; i++) {
      marbleMirrors[i].update(safeElapsed, indoorMirrorEnv);
    }

    // 4. 接触阴影透明度随殿堂光照微调
    const shScale = 0.82 + 0.18 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shScale);
    }
  }

  function dispose() {
    gothicArches.length = 0;
    swayingFabrics.length = 0;
    marbleMirrors.length = 0;
    contactShadows.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
