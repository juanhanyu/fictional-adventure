/**
 * js/world3d/layers/cafeteria/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 学院长厅食堂（cafeteria）— 前景电影框景、中景橡木梁柱解积木化与地坪阴影层（Near Layer）
 *
 * 设计契约（严格零 import，纯 LF，只增不减，全资源 tracker 托管）：
 *   1. R2 前景电影级框景（z = 5.95 > walkBounds.maxZ = 2.8，避让 z<=5.37 前景长凳，严守中央通道 100% 通透）：
 *      - 三跨温暖雕花橡木哥特拱架（H.createExtrudedGothicArch 暖橡木 + 香槟金饰线）与上沿连贯橡木檐梁；
 *      - 对称悬挂圣阿斯拉皇家蓝金院旗（H.createDrapedFabricBanner），仅勾勒画面左右上缘，绝不遮挡主餐桌与主角。
 *   2. R3 中景橡木梁柱与高窗解积木化：
 *      - 对齐后壁 5 扇哥特高窗增补斜角哥特窗框与四叶草窗肋（H.createExtrudedGothicArch tracery:true）；
 *      - 后壁护墙深橡木雕花嵌板（worldTex.bumps.walnut PBR 微浮雕）、6 根雪瓷石柱的斜角壁肋与曲面橡木斜托木；
 *      - 三盏主吊灯顶部增设雕花黄铜天棚锚饰花盘与吊链套环，彻底消除大平面墙/方柱积木感。
 *   3. R4 地坪石砖拼花压边、微光清渍镜面（H.createWetPuddleMirror）与全场全物件接触阴影（H.createContactShadowDecal）：
 *      - 中央过道拼花石砖压边与取餐口地面精致嵌饰；
 *      - 水壶取水角与东门微光清渍镜面（细腻自然，支持主角踩踏涟漪）；
 *      - 全场 4 座长餐桌、8 条长凳、布丁圣地吧台、咖喱灶台、黑板立牌、壁炉、柴火篮、6 根石柱、书柜与前景拱柱全量铺设接触阴影。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cafeteria_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -20,
    maxX: 20,
    minZ: -2.6,
    maxZ: 2.8,
  };
  // 前景长桌长凳最前缘达 z = 5.37，拱架严格置于 z = 5.95（同时远大于 walkBounds.maxZ = 2.8）
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 3.15, 5.95);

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
  const warmWoodBase = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm').map : null;
  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark').map : null;

  // =========================================================================
  // 共享 PBR 微浮雕材质池（暖橡木 × 雪瓷白石 × 香槟金黄铜）
  // =========================================================================
  const mats = {
    carvedOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c4f2e,
      map: cloneRepeatMap(warmWoodBase, 2, 2),
      bumpMap: walnutBump,
      bumpScale: 0.028,
      roughnessMap: walnutRough,
      roughness: 0.56,
      metalness: 0.06,
    })),
    darkWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x563520,
      map: cloneRepeatMap(darkWoodBase, 2, 2),
      bumpMap: walnutBump,
      bumpScale: 0.032,
      roughnessMap: walnutRough,
      roughness: 0.62,
      metalness: 0.06,
    })),
    honeyOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9b683e,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughness: 0.48,
      metalness: 0.06,
    })),
    porcelainAshlar: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xede7dc,
      bumpMap: ashlarBump,
      bumpScale: 0.030,
      roughnessMap: ashlarRough,
      roughness: 0.58,
      metalness: 0.05,
    })),
    marbleTile: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.34,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })),
    slateInlay: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x264b8c,
      roughness: 0.42,
      metalness: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36c,
      roughness: 0.25,
      metalness: 0.88,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc99c47,
      roughness: 0.32,
      metalness: 0.86,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x252832,
      roughness: 0.42,
      metalness: 0.82,
    })),
  };

  const swayingBanners = [];
  function registerBanner(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingBanners.push({ handle, phase, draftScale });
    }
  }

  const contactShadows = [];
  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'rect', y = 0.010, rotY = 0, color = 0x1b1410 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // =========================================================================
  // 一、R2 前景电影级框景（z = 5.95，温暖雕花橡木哥特拱架 + 圣阿斯拉皇家蓝金院旗）
  //     主镜头在 z = 5.95 可见 X∈[-5.34, +5.34]，中央拱跨净宽 10.2m（内缘 ±5.10m），
  //     仅优雅包框画面最外侧 4.5% 与顶角，中央通行、主角与所有长桌 100% 通透！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'cafeteria_near_foreground_frame';
  group.add(fgGroup);

  const fgBaySpecs = [
    { x: -11.4, width: 10.88 },
    { x: 0.0, width: 10.20 },
    { x: 11.4, width: 10.88 },
  ];

  for (let i = 0; i < fgBaySpecs.length; i++) {
    const sp = fgBaySpecs[i];
    const oakArch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 8.45,
      frameWidth: 0.56,
      depth: 0.54,
      springRatio: 0.62,
      color: 0x7b4e2d,
      accentColor: 0xe6c36c,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    oakArch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(oakArch);
  }

  // 双联拱柱接缝雕花橡木柱身、石脚、香槟金束腰与拱肩菱饰
  const fgPierXs = [-17.12, -5.53, 5.53, 17.12];
  const pierShaftGeo = tracker.geo(new THREE.BoxGeometry(0.24, 5.25, 0.70));
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.28, 0.84));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.86));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.065, 0.90));
  const pierBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const shaft = new THREE.Mesh(pierShaftGeo, mats.carvedOak);
    shaft.position.set(px, 2.62, frontArchZ);
    const base = new THREE.Mesh(pierBaseGeo, mats.porcelainAshlar);
    base.position.set(px, 0.14, frontArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.darkWalnut);
    cap.position.set(px, 5.24, frontArchZ);
    const goldBand = new THREE.Mesh(pierGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 5.40, frontArchZ);
    const boss = new THREE.Mesh(pierBossGeo, mats.champagneGold);
    boss.scale.set(0.85, 1.38, 0.45);
    boss.position.set(px, 7.45, frontArchZ + 0.36);
    fgGroup.add(shaft, base, cap, goldBand, boss);
  }

  // 上沿连贯雕花橡木檐口横梁，衔接屋顶挑高木构架
  const fgBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.0, 0.95, 0.68)), mats.darkWalnut);
  fgBeam.position.set(0, 8.92, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.2, 0.07, 0.74)), mats.champagneGold);
  fgGoldLine.position.set(0, 8.44, frontArchZ);
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.20, 0.82)), mats.honeyOakTrim);
  fgCornice.position.set(0, 9.42, frontArchZ);
  fgGroup.add(fgBeam, fgGoldLine, fgCornice);

  // 前景圣阿斯拉皇家蓝金院旗（H.createDrapedFabricBanner，悬挂于拱柱内上缘，底沿 y>=4.0 绝不遮挡餐桌与通道）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.075, 0.48));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 6));
  const fgBannerSpecs = [
    { x: -4.74, y: 6.18, z: frontArchZ - 0.38, ry: 0.14, w: 0.72, h: 2.08, emblem: 'crystal', phase: 0.3 },
    { x: 4.74, y: 6.18, z: frontArchZ - 0.38, ry: -0.14, w: 0.72, h: 2.08, emblem: 'crystal', phase: 1.7 },
    { x: -6.32, y: 6.22, z: frontArchZ - 0.38, ry: -0.10, w: 0.72, h: 2.05, emblem: 'crest', phase: 2.8 },
    { x: 6.32, y: 6.22, z: frontArchZ - 0.38, ry: 0.10, w: 0.72, h: 2.05, emblem: 'crest', phase: 4.1 },
    { x: -16.25, y: 6.20, z: frontArchZ - 0.38, ry: 0.12, w: 0.74, h: 2.10, emblem: 'crystal', phase: 1.1 },
    { x: 16.25, y: 6.20, z: frontArchZ - 0.38, ry: -0.12, w: 0.74, h: 2.10, emblem: 'crystal', phase: 3.5 },
  ];

  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    mount.rotation.y = bs.ry;

    const arm = new THREE.Mesh(bracketArmGeo, mats.wroughtIron);
    arm.position.set(0, 0.03, 0.22);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.antiqueBrass);
    brace.position.set(0, -0.12, 0.20);
    brace.rotation.x = -0.72;
    mount.add(arm, brace);

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: '#1658eb',
      accentColor: '#e6c36c',
      emblem: bs.emblem,
      pleats: 3,
      foldDepth: 0.068,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    mount.add(banner);
    fgGroup.add(mount);
    registerBanner(banner, bs.phase, 0.72);
  }

  // =========================================================================
  // 二、R3 中景橡木梁柱与 5 扇哥特高窗解积木化
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'cafeteria_near_midground_architecture';
  group.add(midGroup);

  // 2a. 后壁 5 扇高窗斜角哥特窗框 + 四叶草尖拱窗肋（H.createExtrudedGothicArch）
  const windowXs = [-15.2, -7.6, 0.0, 7.6, 15.2];
  const sillTrimGeo = tracker.geo(new THREE.BoxGeometry(3.25, 0.14, 0.44));
  const sillGoldGeo = tracker.geo(new THREE.BoxGeometry(3.32, 0.038, 0.48));
  const sillCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.34));

  for (let i = 0; i < windowXs.length; i++) {
    const wx = windowXs[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.52,
      height: 5.58,
      frameWidth: 0.22,
      depth: 0.24,
      springRatio: 0.62,
      color: 0xece3d4,
      accentColor: 0xe2bc62,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 3.44, -5.18);
    midGroup.add(winArch);

    // 雕花石窗台、鎏金滴水线与双石雕托架
    const sill = new THREE.Mesh(sillTrimGeo, mats.porcelainAshlar);
    sill.position.set(wx, 3.40, -5.12);
    const sillGold = new THREE.Mesh(sillGoldGeo, mats.champagneGold);
    sillGold.position.set(wx, 3.31, -5.10);
    const corbelL = new THREE.Mesh(sillCorbelGeo, mats.porcelainAshlar);
    corbelL.position.set(wx - 1.24, 3.16, -5.18);
    const corbelR = new THREE.Mesh(sillCorbelGeo, mats.porcelainAshlar);
    corbelR.position.set(wx + 1.24, 3.16, -5.18);
    midGroup.add(sill, sillGold, corbelL, corbelR);
  }

  // 2b. 6 根后壁雪瓷立柱精雕解积木化：壁柱线脚、倒角石础、拱形橡木支撑斜托木与檐口齿饰
  const pilasterXs = [-19.0, -11.4, -3.8, 3.8, 11.4, 19.0];
  const fluteGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.062, 8.72, 8));
  const plinthCollarGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.16, 1.08));
  const capGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.08, 1.08));

  // 曲面拱形橡木支撑斜托木（TubeGeometry 柔和承托悬臂梁，告别生硬斜方盒！）
  const kneeBackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 6.45, -4.84),
    new THREE.Vector3(0, 7.65, -4.52),
    new THREE.Vector3(0, 8.75, -3.72),
    new THREE.Vector3(0, 9.55, -2.55),
  ]);
  const kneeBackGeo = tracker.geo(new THREE.TubeGeometry(kneeBackCurve, 18, 0.135, 8, false));

  const kneeFrontCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 6.45, 5.82),
    new THREE.Vector3(0, 7.65, 5.45),
    new THREE.Vector3(0, 8.75, 4.60),
    new THREE.Vector3(0, 9.55, 3.45),
  ]);
  const kneeFrontGeo = tracker.geo(new THREE.TubeGeometry(kneeFrontCurve, 18, 0.135, 8, false));

  const spandrelRingGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.032, 8, 20));
  spandrelRingGeo.rotateY(Math.PI * 0.5);

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    const fluteL = new THREE.Mesh(fluteGeo, mats.porcelainAshlar);
    fluteL.position.set(px - 0.34, 4.92, -4.86);
    const fluteR = new THREE.Mesh(fluteGeo, mats.porcelainAshlar);
    fluteR.position.set(px + 0.34, 4.92, -4.86);
    const collar = new THREE.Mesh(plinthCollarGeo, mats.porcelainAshlar);
    collar.position.set(px, 0.58, -5.14);
    const capGold = new THREE.Mesh(capGoldBandGeo, mats.champagneGold);
    capGold.position.set(px, 9.64, -5.12);

    const kneeBack = new THREE.Mesh(kneeBackGeo, mats.carvedOak);
    kneeBack.position.x = px;
    const kneeFront = new THREE.Mesh(kneeFrontGeo, mats.carvedOak);
    kneeFront.position.x = px;

    // 托木拱肩镂空金环装饰
    const ringBack = new THREE.Mesh(spandrelRingGeo, mats.antiqueBrass);
    ringBack.position.set(px, 8.95, -4.25);

    midGroup.add(fluteL, fluteR, collar, capGold, kneeBack, kneeFront, ringBack);
  }

  // 2c. 后壁护墙雕花橡木嵌板（walnut PBR 微浮雕，精准避开图书馆拱门[-12.5,-6.5]与壁炉[12.0,15.6]）
  const wainscotPanelXs = [
    -17.2, -15.2, -13.2,
    -5.4, -2.2, -0.4, 1.4, 2.8,
    5.4, 7.6, 9.6,
    17.2,
  ];
  const wOuterGeo = tracker.geo(new THREE.BoxGeometry(1.38, 1.72, 0.055));
  const wInnerGeo = tracker.geo(new THREE.BoxGeometry(1.14, 1.46, 0.072));
  const wArchMoldGeo = tracker.geo(new THREE.TorusGeometry(0.46, 0.024, 8, 18, Math.PI));
  const wStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));

  for (let i = 0; i < wainscotPanelXs.length; i++) {
    const wx = wainscotPanelXs[i];
    const outer = new THREE.Mesh(wOuterGeo, mats.darkWalnut);
    outer.position.set(wx, 1.38, -5.23);
    const inner = new THREE.Mesh(wInnerGeo, mats.carvedOak);
    inner.position.set(wx, 1.38, -5.22);
    const topArch = new THREE.Mesh(wArchMoldGeo, mats.honeyOakTrim);
    topArch.position.set(wx, 1.62, -5.18);
    const studL = new THREE.Mesh(wStudGeo, mats.champagneGold);
    studL.position.set(wx - 0.52, 2.04, -5.18);
    const studR = new THREE.Mesh(wStudGeo, mats.champagneGold);
    studR.position.set(wx + 0.52, 2.04, -5.18);
    midGroup.add(outer, inner, topArch, studL, studR);
  }

  // 2d. 顶檐哥特石雕齿饰（单批次 InstancedMesh）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentilXs = [];
    for (let dx = -20.4; dx <= 20.4; dx += 0.68) {
      dentilXs.push(dx);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.porcelainAshlar, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 9.36, -5.06);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2e. 三盏主吊灯（x = -10.5, 0.0, 10.5, z = -0.35）顶部雕花黄铜天棚锚饰花盘与吊链套环
  const anchorPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.48, 0.56, 0.12, 16));
  const anchorRingGeo = tracker.geo(new THREE.TorusGeometry(0.36, 0.036, 8, 22));
  anchorRingGeo.rotateX(Math.PI * 0.5);
  const chainCollarGeo = tracker.geo(new THREE.TorusGeometry(0.085, 0.022, 8, 14));
  chainCollarGeo.rotateX(Math.PI * 0.5);

  const chandelierXs = [-10.5, 0.0, 10.5];
  for (let i = 0; i < chandelierXs.length; i++) {
    const cx = chandelierXs[i];
    const plate = new THREE.Mesh(anchorPlateGeo, mats.antiqueBrass);
    plate.position.set(cx, 11.45, -0.35);
    const ring = new THREE.Mesh(anchorRingGeo, mats.champagneGold);
    ring.position.set(cx, 11.38, -0.35);
    const collarTop = new THREE.Mesh(chainCollarGeo, mats.champagneGold);
    collarTop.position.set(cx, 10.75, -0.35);
    const collarMid = new THREE.Mesh(chainCollarGeo, mats.champagneGold);
    collarMid.position.set(cx, 9.25, -0.35);
    const collarBot = new THREE.Mesh(chainCollarGeo, mats.champagneGold);
    collarBot.position.set(cx, 7.65, -0.35);
    midGroup.add(plate, ring, collarTop, collarMid, collarBot);
  }

  // =========================================================================
  // 三、R4 地坪石砖拼花压边、水壶区微光清渍镜面与全场全物件接触阴影
  // =========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'cafeteria_near_floor_and_shadows';
  group.add(floorGroup);

  // 3a. 通道石砖拼花菱形压边与取餐口前缘拼花边线（单批次 InstancedMesh）
  {
    const diamondGeo = tracker.geo(new THREE.PlaneGeometry(0.34, 0.34));
    diamondGeo.rotateX(-Math.PI * 0.5);
    const goldDotGeo = tracker.geo(new THREE.PlaneGeometry(0.11, 0.11));
    goldDotGeo.rotateX(-Math.PI * 0.5);

    const tilePositions = [];
    for (let tx = -18.0; tx <= 18.01; tx += 1.5) {
      tilePositions.push([tx, -1.36]);
      tilePositions.push([tx, 1.46]);
    }
    const tileInst = new THREE.InstancedMesh(diamondGeo, mats.slateInlay, tilePositions.length);
    const dotInst = new THREE.InstancedMesh(goldDotGeo, mats.champagneGold, tilePositions.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tilePositions.length; i++) {
      const [px, pz] = tilePositions[i];
      dummy.position.set(px, 0.011, pz);
      dummy.rotation.set(0, Math.PI * 0.25, 0);
      dummy.updateMatrix();
      tileInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(px, 0.013, pz);
      dummy.updateMatrix();
      dotInst.setMatrixAt(i, dummy.matrix);
    }
    tileInst.instanceMatrix.needsUpdate = true;
    dotInst.instanceMatrix.needsUpdate = true;
    floorGroup.add(tileInst, dotInst);

    // 取餐区（布丁吧台 -> 甜点茶台 -> 咖喱灶台）前缘暖石拼花地坪条
    const counterApron = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(13.2, 0.92)),
      mats.marbleTile
    );
    counterApron.rotation.x = -Math.PI * 0.5;
    counterApron.position.set(2.3, 0.010, -2.28);
    counterApron.receiveShadow = true;
    floorGroup.add(counterApron);
  }

  // 3b. 水壶取水角 & 东门入口微光清渍镜面（H.createWetPuddleMirror，细腻克制不抢戏）
  const wetPuddles = [];
  const puddleSpecs = [
    // 取餐台饮水壶区微光水渍镜面（倒映暖灯与吊灯微辉）
    { x: 3.88, z: -2.14, rx: 0.62, rz: 0.40, ry: 0.22, color: 0xbcd4ec, opacity: 0.40, seed: 51 },
    // 东门通往雪庭训练场石阶前的些微融雪鞋印水镜
    { x: 17.65, z: 0.52, rx: 0.82, rz: 0.48, ry: -0.18, color: 0xa4c8ec, opacity: 0.46, seed: 83 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.015,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    floorGroup.add(puddle);
    wetPuddles.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // 3c. 全场全物件精确接触阴影（H.createContactShadowDecal）：彻底消除一切悬浮感！
  // 1) 6 根后壁雪瓷立柱底脚阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], -5.06, 1.56, 1.32, 0.44, { shape: 'rect', y: 0.009 });
  }
  // 2) 后墙护墙脚连续柔和 AO 影带
  for (let sx = -18; sx <= 18; sx += 6) {
    addContactShadow(sx, -5.08, 6.4, 0.58, 0.28, { shape: 'rect', y: 0.007 });
  }
  // 3) 图书馆拱门两侧书柜与四座拱门门脚阴影
  addContactShadow(-11.55, -4.90, 1.88, 0.92, 0.44, { shape: 'rect', y: 0.010 });
  addContactShadow(-7.55, -4.90, 1.88, 0.92, 0.44, { shape: 'rect', y: 0.010 });
  addContactShadow(-20.65, 0.85, 1.05, 2.75, 0.36, { shape: 'rect', y: 0.009 });
  addContactShadow(-20.65, -1.60, 1.05, 2.45, 0.36, { shape: 'rect', y: 0.009 });
  addContactShadow(20.65, 0.40, 1.15, 2.95, 0.36, { shape: 'rect', y: 0.009 });

  // 4) 美食地标：黑板立牌、布丁圣地吧台、巴依异国咖喱灶台、大壁炉与木柴篮
  addContactShadow(-6.2, -3.48, 2.42, 1.18, 0.44, { shape: 'rect', y: 0.010 });
  addContactShadow(-1.6, -3.20, 5.15, 2.08, 0.46, { shape: 'rect', y: 0.011 });
  addContactShadow(6.2, -3.20, 4.82, 2.06, 0.46, { shape: 'rect', y: 0.011 });
  addContactShadow(13.8, -3.52, 3.85, 1.56, 0.46, { shape: 'rect', y: 0.011 });
  addContactShadow(15.85, -3.35, 1.15, 1.15, 0.42, { shape: 'oval', y: 0.011 });

  // 5) 基底全部 4 张橡木长餐桌 + 全部 8 条配套橡木长凳逐一精确接触阴影
  const baseTables = [
    { x: -14.2, z: -3.25, len: 4.4, depth: 1.22 },
    { x: 9.8, z: -0.95, len: 2.65, depth: 1.05 },
    { x: -8.8, z: 4.35, len: 5.2, depth: 1.24 },
    { x: 7.8, z: 4.35, len: 5.2, depth: 1.24 },
  ];
  for (let i = 0; i < baseTables.length; i++) {
    const t = baseTables[i];
    // 长桌主体脚下厚重落地阴影
    addContactShadow(t.x, t.z, t.len + 0.55, t.depth + 0.46, 0.44, { shape: 'rect', y: 0.010 });
    // 前后两条配套长凳各自独立咬地阴影
    const benchOff = t.depth * 0.68;
    addContactShadow(t.x, t.z - benchOff, t.len + 0.16, 0.66, 0.36, { shape: 'rect', y: 0.009 });
    addContactShadow(t.x, t.z + benchOff, t.len + 0.16, 0.66, 0.36, { shape: 'rect', y: 0.009 });
  }

  // 6) 前景拱架 4 组橡木双联石墩基座接触阴影
  for (let i = 0; i < fgPierXs.length; i++) {
    addContactShadow(fgPierXs[i], frontArchZ, 1.92, 1.38, 0.44, { shape: 'rect', y: 0.010 });
  }

  // =========================================================================
  // 四、每帧动态联动 update(dt, elapsed, env) 与资源释放 dispose()（零 GC）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const sunF = typeof e.sunFactor === 'number' ? e.sunFactor : 0.4;
    const duskF = typeof e.duskFactor === 'number' ? e.duskFactor : 0.6;

    // 1. 前景皇家蓝金院旗随长厅暖气流舒缓摇曳
    const baseDraft = 0.18 + rawWind * 0.42;
    const bn = swayingBanners.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < bn; i += stride) {
      const item = swayingBanners[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }
    frameTick++;

    // 2. 水壶区与东门微光清渍镜面天光倒影与脚步轻涟漪
    const hasPlayer = typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(e.playerX - lastPlayerX, e.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(elapsed, e);
      if (playerMoved && elapsed - wp.lastStepTime > 0.36) {
        const dx = e.playerX - wp.x;
        const dz = e.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        if ((lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz) < 0.90) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = elapsed;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = e.playerX;
      lastPlayerZ = e.playerZ;
    }

    // 3. 接触阴影浓度随昼夜室内暖度微调
    const shadowScale = 0.80 + 0.14 * sunF + 0.08 * duskF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(Math.min(0.56, cs.baseOp * shadowScale));
    }
  }

  function dispose() {
    swayingBanners.length = 0;
    wetPuddles.length = 0;
    contactShadows.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
