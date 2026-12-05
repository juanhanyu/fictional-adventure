/**
 * js/world3d/layers/nursery/near.js
 * Step B 近景框景与中景建筑精修层 — 公爵府 · 育婴室（nursery）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. R2 前景电影级移轴框景（严格 z = 4.25 > walkBounds.maxZ + 0.5）：
 *    三跨柔和雪瓷描金拱廊（中央主跨净宽 10.4m，完整让出中央视野与双大拱窗）、
 *    淡蓝奶白鎏金垂坠纱帘（H.createDrapedFabricBanner）+ 上缘皇家蓝星月拱肩饰带；
 * 2. R3 中景建筑解积木化：
 *    双扇大拱窗斜角石雕窗套 + 皇家蓝星月拱顶徽饰、三跨浅浮雕盲拱线脚、
 *    基于安全 clone() PBR 贴图（ashlar/marble/wood）的齿饰檐口、护墙大理石浮雕板、
 *    壁柱凹槽细肋与威斯特利亚星月/银晶挂毯；
 * 3. R4 地坪修边与全接地接触阴影：
 *    拼花橡木描金地坪镶边、双门铜门槛、三块绒毯滚边修整与窗前柔和木地板采光映泽，
 *    以及全屋所有既有家具、壁柱、拱柱、墙根与绒毯的精准分层接触阴影（H.createContactShadowDecal）。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'nursery_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14,
    maxX: 14,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于 walkBounds.maxZ + 0.5 之外，对齐天花纵肋 z=4.4 内侧，并完全落在地板前沿 z=7.1 之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.65, 4.25);

  // 安全克隆共享 PBR 凹凸/粗糙度贴图，独立设 repeat，绝不污染 worldTex 共享实例
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const woodBump = (worldTex && worldTex.bumps && (worldTex.bumps.walnut || worldTex.bumps.plaster)) || null;
  const woodRough = (worldTex && worldTex.roughness && (worldTex.roughness.walnut || worldTex.roughness.plaster)) || null;
  const plasterBump = (worldTex && worldTex.bumps && worldTex.bumps.plaster) || ashlarBump;
  const plasterRough = (worldTex && worldTex.roughness && worldTex.roughness.plaster) || ashlarRough;

  // =========================================================================
  // 共享 PBR 微浮雕材质库（雪瓷奶白 + 皇家星月蓝 + 香槟鎏金 + 淡橡木）
  // =========================================================================
  const mats = {
    porcelainRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fc,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 3),
      bumpScale: 0.022,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 3),
      roughness: 0.52,
      metalness: 0.05,
    })),
    porcelainFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f6fc,
      bumpMap: cloneRepeatMap(ashlarBump, 12, 1),
      bumpScale: 0.024,
      roughnessMap: cloneRepeatMap(ashlarRough, 12, 1),
      roughness: 0.56,
      metalness: 0.05,
    })),
    creamTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7efe2,
      bumpMap: plasterBump,
      bumpScale: 0.020,
      roughnessMap: plasterRough,
      roughness: 0.54,
      metalness: 0.04,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      bumpMap: marbleBump,
      bumpScale: 0.018,
      roughnessMap: marbleRough,
      roughness: 0.28,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eef9,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.34,
      metalness: 0.06,
    })),
    oakBorder: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8be98,
      bumpMap: cloneRepeatMap(woodBump, 10, 1),
      bumpScale: 0.018,
      roughnessMap: cloneRepeatMap(woodRough, 10, 1),
      roughness: 0.48,
      metalness: 0.05,
    })),
    royalCelestial: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2455c4,
      roughness: 0.54,
      metalness: 0.12,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.26,
      metalness: 0.86,
    })),
    softGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2dca0,
      roughness: 0.34,
      metalness: 0.74,
    })),
    pearlBoss: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfdfeff,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.9,
    })),
  };

  // 收集全部垂坠帘幔与挂毯，驱动柔和室内微风动画
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  // 接触阴影快捷放置器（兼容不同地坪与三块绒毯高度，杜绝沉没或 Z-fighting）
  function addContactShadow(x, z, w, d, opacity = 0.34, { shape = 'oval', y = 0.008, rotY = 0, color = 0x162033 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级移轴框景（z = frontArchZ = 4.25）
  //    中央主跨净宽 10.4m（x ∈ [-5.2, +5.2]），保证 hero / near / props / far 四机位
  //    与后墙双扇大拱窗（x = ±5.4）100% 视野通透，同时在画面左右边缘织出梦幻移轴框景！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'nursery_near_foreground_proscenium';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -9.96, width: 7.64, frameWidth: 0.46 },
    { x: 0.0, width: 10.4, frameWidth: 0.50 },
    { x: 9.96, width: 7.64, frameWidth: 0.46 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const sp = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 7.18,
      frameWidth: sp.frameWidth,
      depth: 0.44,
      springRatio: 0.64,
      color: 0xf4f7fc,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 跨间双联石柱与墙角柱精雕线脚 + 皇家蓝星月柱头徽章（呼应 nursery_far.webp 蓝金星月纹）
  const fgPierXs = [-14.01, -5.69, 5.69, 14.01];
  const pierFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.072, 4.46, 10));
  const pierPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 0.68));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.22, 0.22, 0.70));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.06, 0.74));
  const medDiscGeo = tracker.geo(new THREE.CylinderGeometry(0.20, 0.20, 0.05, 20));
  medDiscGeo.rotateX(Math.PI * 0.5);
  const medStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const isCoupled = Math.abs(px) < 10;
    const scaleX = isCoupled ? 1.0 : 0.68;

    const plinth = new THREE.Mesh(pierPlinthGeo, mats.marblePlinth);
    plinth.position.set(px, 0.12, frontArchZ);
    plinth.scale.x = scaleX;

    const cap = new THREE.Mesh(pierCapGeo, mats.creamTrim);
    cap.position.set(px, 4.62, frontArchZ);
    cap.scale.x = scaleX;

    const goldBand = new THREE.Mesh(pierGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.76, frontArchZ);
    goldBand.scale.x = scaleX;

    const fluteL = new THREE.Mesh(pierFluteGeo, mats.marbleRelief);
    fluteL.position.set(px - 0.18 * scaleX, 2.42, frontArchZ + 0.24);
    const fluteR = new THREE.Mesh(pierFluteGeo, mats.marbleRelief);
    fluteR.position.set(px + 0.18 * scaleX, 2.42, frontArchZ + 0.24);

    // 拱肩处皇家蓝鎏金星徽圆牌
    const medDisc = new THREE.Mesh(medDiscGeo, mats.royalCelestial);
    medDisc.position.set(px, 6.42, frontArchZ + 0.25);
    const medRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.21, 0.022, 8, 22)),
      mats.champagneGold
    );
    medRing.position.set(px, 6.42, frontArchZ + 0.27);
    const medStar = new THREE.Mesh(medStarGeo, mats.champagneGold);
    medStar.position.set(px, 6.42, frontArchZ + 0.30);
    medStar.scale.set(0.85, 1.2, 0.45);

    fgGroup.add(plinth, cap, goldBand, fluteL, fluteR, medDisc, medRing, medStar);
  }

  // 前景顶部连续雪瓷拱肩饰带与皇家蓝星月檐口（无缝衔接 y = 7.62 天花，far 仰拍绝无悬空断层）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(29.2, 0.48, 0.56)), mats.porcelainFrieze);
  fgFrieze.position.set(0, 7.38, frontArchZ);
  const fgBlueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(29.1, 0.18, 0.59)), mats.royalCelestial);
  fgBlueBand.position.set(0, 7.38, frontArchZ);
  const fgGoldLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(29.3, 0.055, 0.62)), mats.champagneGold);
  fgGoldLow.position.set(0, 7.16, frontArchZ);
  const fgGoldHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(29.3, 0.06, 0.64)), mats.champagneGold);
  fgGoldHigh.position.set(0, 7.58, frontArchZ);
  fgGroup.add(fgFrieze, fgBlueBand, fgGoldLow, fgGoldHigh);

  // 檐口蓝带上的 15 颗香槟金星饰钉（InstancedMesh）
  {
    const starStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));
    const studCount = 15;
    const studInst = new THREE.InstancedMesh(starStudGeo, mats.champagneGold, studCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < studCount; i++) {
      const sx = -12.6 + i * 1.8;
      dummy.position.set(sx, 7.38, frontArchZ + 0.31);
      dummy.scale.set(0.9, 1.15, 0.45);
      dummy.updateMatrix();
      studInst.setMatrixAt(i, dummy.matrix);
    }
    studInst.instanceMatrix.needsUpdate = true;
    fgGroup.add(studInst);
  }

  // 前景淡蓝奶白鎏金纱帘垂幔（紧贴前景拱柱内侧 z = frontArchZ - 0.36 = 3.89，绝不挡通道与双窗）
  const fgCurtainZ = frontArchZ - 0.36;
  const fgCurtainConfigs = [
    { x: -13.32, w: 0.86, side: -1, col: '#c8def7', phase: 0.3 },
    { x: -6.38, w: 0.88, side: 1, col: '#d5e6fa', phase: 1.1 },
    { x: -4.96, w: 0.88, side: -1, col: '#c8def7', phase: 1.8 }, // hero 左侧框景主纱帘（内缘 -4.52）
    { x: 4.96, w: 0.88, side: 1, col: '#c8def7', phase: 2.5 },   // hero 右侧框景主纱帘（内缘 +4.52）
    { x: 6.38, w: 0.88, side: -1, col: '#d5e6fa', phase: 3.3 },
    { x: 13.32, w: 0.86, side: 1, col: '#c8def7', phase: 4.1 },
  ];
  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 18));
  const tiePearlGeo = tracker.geo(new THREE.SphereGeometry(0.048, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.04, 0.21, 8));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 4.86,
      primaryColor: cc.col,
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.12,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.74, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.58);

    // 奶白珍珠鎏金束带环与小垂穗
    const ring = new THREE.Mesh(tieRingGeo, mats.champagneGold);
    ring.rotation.x = Math.PI * 0.5;
    ring.scale.set(1.18, 0.56, 1.0);
    ring.position.set(cc.x, 2.15, fgCurtainZ + 0.03);
    const pearl = new THREE.Mesh(tiePearlGeo, mats.pearlBoss);
    pearl.position.set(cc.x - cc.side * 0.28, 2.15, fgCurtainZ + 0.06);
    const tassel = new THREE.Mesh(tieTasselGeo, mats.softGold);
    tassel.position.set(cc.x - cc.side * 0.28, 1.98, fgCurtainZ + 0.06);
    fgGroup.add(ring, pearl, tassel);
  }

  // 上缘拱肩皇家蓝描金斜垂帷幔（轻点三跨拱角，不侵入中央视野）
  const fgSwagBays = [
    { bayX: -9.96, offX: 3.12 },
    { bayX: 0.0, offX: 4.35 },
    { bayX: 9.96, offX: 3.12 },
  ];
  for (let bi = 0; bi < fgSwagBays.length; bi++) {
    const sb = fgSwagBays[bi];
    for (const side of [-1, 1]) {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.48,
        height: 0.66,
        primaryColor: '#1f4fb8',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.07,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(sb.bayX + side * sb.offX, 6.22, frontArchZ - 0.34);
      swag.rotation.z = side * 0.42;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.4 + (side > 0 ? 0.6 : 0), 0.28);
    }
  }

  // =========================================================================
  // 2. R3 中景建筑解积木化：精雕窗套、星月拱徽、浅浮雕盲拱、齿饰檐口、护墙板与壁柱精修
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'nursery_near_midground_architecture';
  group.add(midGroup);

  // 2a. 两扇大拱窗斜角精雕窗套（H.createExtrudedGothicArch）+ 皇家蓝新月六芒星拱徽
  const windowXs = [-5.4, 5.4];
  const crescentGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.032, 8, 20, Math.PI * 1.38));
  const archStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));

  for (let i = 0; i < windowXs.length; i++) {
    const wx = windowXs[i];
    const winFrame = H.createExtrudedGothicArch(tracker, {
      width: 3.74,
      height: 5.06,
      frameWidth: 0.16,
      depth: 0.14,
      springRatio: 0.61,
      color: 0xf6f9fe,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    winFrame.position.set(wx, 1.56, -4.94);
    midGroup.add(winFrame);

    // 窗顶雪瓷蓝金星月小拱牌（位于 y = 6.72，紧贴顶角冠线下方）
    const crestBack = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 22)),
      mats.royalCelestial
    );
    crestBack.rotation.x = Math.PI * 0.5;
    crestBack.position.set(wx, 6.72, -4.90);
    const crestRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.33, 0.024, 8, 24)),
      mats.champagneGold
    );
    crestRing.position.set(wx, 6.72, -4.87);
    const crescent = new THREE.Mesh(crescentGeo, mats.champagneGold);
    crescent.position.set(wx - 0.05, 6.72, -4.85);
    crescent.rotation.z = 0.72;
    const star = new THREE.Mesh(archStarGeo, mats.softGold);
    star.position.set(wx + 0.09, 6.74, -4.84);
    star.scale.set(0.85, 1.15, 0.45);
    midGroup.add(crestBack, crestRing, crescent, star);

    // 窗台下方雕花托台线脚与香槟金细条
    const sillCorbelL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.24)), mats.creamTrim);
    sillCorbelL.position.set(wx - 1.65, 1.38, -4.88);
    const sillCorbelR = sillCorbelL.clone();
    sillCorbelR.position.x = wx + 1.65;
    const sillApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.86, 0.08, 0.18)), mats.marbleRelief);
    sillApron.position.set(wx, 1.48, -4.87);
    midGroup.add(sillCorbelL, sillCorbelR, sillApron);
  }

  // 2b. 后墙三跨实墙段浅浮雕盲拱石肋（打破纯平面壁纸，深度轻薄 0.07m 不与挂画/花环穿模）
  const blindArchSpecs = [
    { x: -10.8, w: 4.85, h: 5.15 },
    { x: 0.0, w: 5.45, h: 5.25 },
    { x: 10.8, w: 4.85, h: 5.15 },
  ];
  for (let i = 0; i < blindArchSpecs.length; i++) {
    const ba = blindArchSpecs[i];
    const blindArch = H.createExtrudedGothicArch(tracker, {
      width: ba.w,
      height: ba.h,
      frameWidth: 0.14,
      depth: 0.07,
      springRatio: 0.62,
      color: 0xf1f5fc,
      accentColor: 0xe6c882,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    blindArch.position.set(ba.x, 1.56, -4.99);
    midGroup.add(blindArch);
  }

  // 2c. 顶檐下方雪瓷石雕齿饰（InstancedMesh 单批次覆盖后墙与左右侧墙）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.12, 0.14));
    const coords = [];
    for (let dx = -14.1; dx <= 14.11; dx += 0.56) {
      coords.push([dx, 6.99, -4.84, 0]);
    }
    for (let dz = -4.3; dz <= 6.2; dz += 0.62) {
      coords.push([-14.48, 6.99, dz, Math.PI * 0.5]);
      coords.push([14.48, 6.99, dz, Math.PI * 0.5]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.creamTrim, coords.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < coords.length; i++) {
      const [x, y, z, ry] = coords[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2d. 护墙板大理石浮雕框线（PBR marble bump）与香槟金四角饰钉（精准落在可见护墙段）
  const dadoSlots = [
    { x: -13.1, w: 1.24 },
    { x: -8.65, w: 1.32 },
    { x: -5.4, w: 2.75 },
    { x: -1.65, w: 1.48 },
    { x: 1.65, w: 1.48 },
    { x: 5.4, w: 2.75 },
    { x: 8.45, w: 1.12 },
    { x: 13.1, w: 1.24 },
  ];
  const pinGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < dadoSlots.length; i++) {
    const ds = dadoSlots[i];
    const outer = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ds.w, 0.96, 0.038)),
      mats.marblePlinth
    );
    outer.position.set(ds.x, 0.84, -4.922);
    const inner = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ds.w - 0.14, 0.80, 0.048)),
      mats.marbleRelief
    );
    inner.position.set(ds.x, 0.84, -4.916);
    midGroup.add(outer, inner);

    const hx = (ds.w - 0.22) * 0.5;
    for (const [ox, oy] of [[-hx, 0.32], [hx, 0.32], [-hx, -0.32], [hx, -0.32]]) {
      const pin = new THREE.Mesh(pinGeo, mats.champagneGold);
      pin.position.set(ds.x + ox, 0.84 + oy, -4.888);
      midGroup.add(pin);
    }
  }

  // 2e. 6 根后墙雪瓷壁柱精修：凹槽大理石双细肋、阶梯底座台沿与雕花托架
  const pilasterXs = [-14.2, -7.55, -3.25, 3.25, 7.55, 14.2];
  const pilCollarGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.16, 0.44));
  const pilFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.042, 5.12, 8));
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.24, 0.44));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    const collar = new THREE.Mesh(pilCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.08, -4.90);
    const fluteL = new THREE.Mesh(pilFluteGeo, mats.marbleRelief);
    fluteL.position.set(px - 0.13, 4.18, -4.83);
    const fluteR = new THREE.Mesh(pilFluteGeo, mats.marbleRelief);
    fluteR.position.set(px + 0.13, 4.18, -4.83);
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.creamTrim);
    corbel.position.set(px, 6.84, -4.86);
    midGroup.add(collar, fluteL, fluteR, corbel);
  }

  // 2f. 威斯特利亚童趣星月/银莲挂毯与仪仗小旗（所有槽位均与 props.js 油画完全错开零重叠）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'nursery_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 后墙最西/最东对称银晶纹章挂毯
    { x: -13.0, y: 3.65, z: -4.86, rotY: 0, style: 'tapestry', w: 1.06, h: 2.38, primary: '#2563eb', accent: '#e8c776', emblem: 'crystal', pleats: 4, fold: 0.065, phase: 0.4 },
    { x: 13.0, y: 3.65, z: -4.86, rotY: 0, style: 'tapestry', w: 1.06, h: 2.38, primary: '#2563eb', accent: '#e8c776', emblem: 'crystal', pleats: 4, fold: 0.065, phase: 1.2 },
    // 左侧衣柜圆镜上方（y = 5.25，完整让出圆镜顶 y = 3.4）蓝金家纹小旗
    { x: -10.8, y: 5.25, z: -4.86, rotY: 0, style: 'banner', w: 1.14, h: 1.56, primary: '#1e4fc2', accent: '#e8c776', emblem: 'crest', pleats: 3, fold: 0.055, phase: 1.9 },
    // 中央摇篮后墙左侧浅云蓝描金守护挂旗（x = -2.22，避开椭圆挂画 -0.2 与壁灯 -3.25，与右侧 props 星空挂画形成温柔对称）
    { x: -2.22, y: 4.35, z: -4.86, rotY: 0, style: 'banner', w: 0.68, h: 1.90, primary: '#60a5fa', accent: '#f3dca2', emblem: 'crystal', pleats: 3, fold: 0.052, phase: 2.6 },
    // 东西两侧墙南半段（z = +2.85，完美避开门扉 z ∈ [-1.1, +1.9] 与北侧 props 挂画 z = -2.95）
    { x: -14.50, y: 3.62, z: 2.85, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.24, h: 2.48, primary: '#2563eb', accent: '#e8c776', emblem: 'crystal', pleats: 4, fold: 0.07, phase: 3.1 },
    { x: 14.50, y: 3.62, z: 2.85, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.24, h: 2.48, primary: '#2563eb', accent: '#e8c776', emblem: 'crystal', pleats: 4, fold: 0.07, phase: 3.9 },
    // 前景双联石柱高处仪仗星月小挂旗（与石柱同宽不侵占通廊视野）
    { x: -5.69, y: 5.56, z: frontArchZ - 0.34, rotY: 0, style: 'banner', w: 0.56, h: 1.44, primary: '#1d4ed8', accent: '#e8c776', emblem: 'crystal', pleats: 3, fold: 0.048, phase: 0.9 },
    { x: 5.69, y: 5.56, z: frontArchZ - 0.34, rotY: 0, style: 'banner', w: 0.56, h: 1.44, primary: '#1d4ed8', accent: '#e8c776', emblem: 'crystal', pleats: 3, fold: 0.048, phase: 2.2 },
  ];

  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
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
    registerFabric(tap, ts.phase, ts.style === 'tapestry' ? 0.38 : 0.55);
  }

  // =========================================================================
  // 3. R4 地坪修边（淡橡木描金拼花边框、铜门槛、绒毯滚边、窗前光映）与全量接触阴影
  // =========================================================================
  const floorTrimGroup = new THREE.Group();
  floorTrimGroup.name = 'nursery_near_floor_trim';
  group.add(floorTrimGroup);

  // 3a. 淡橡木拼花环厅边带与细香槟金镶嵌线（y = 0.005 贴地无凸起绊脚）
  const borderLongOak = tracker.geo(new THREE.BoxGeometry(28.4, 0.008, 0.24));
  const borderLongGold = tracker.geo(new THREE.BoxGeometry(28.4, 0.010, 0.036));
  for (const bz of [-4.52, 3.56]) {
    const oak = new THREE.Mesh(borderLongOak, mats.oakBorder);
    oak.position.set(0, 0.004, bz);
    oak.receiveShadow = true;
    const gold = new THREE.Mesh(borderLongGold, mats.softGold);
    gold.position.set(0, 0.005, bz);
    floorTrimGroup.add(oak, gold);
  }
  const borderSideOak = tracker.geo(new THREE.BoxGeometry(0.24, 0.008, 8.32));
  const borderSideGold = tracker.geo(new THREE.BoxGeometry(0.036, 0.010, 8.32));
  for (const bx of [-14.08, 14.08]) {
    const oak = new THREE.Mesh(borderSideOak, mats.oakBorder);
    oak.position.set(bx, 0.004, -0.48);
    oak.receiveShadow = true;
    const gold = new THREE.Mesh(borderSideGold, mats.softGold);
    gold.position.set(bx, 0.005, -0.48);
    floorTrimGroup.add(oak, gold);
  }

  // 东西双门香槟铜雕花门槛板
  const threshGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.018, 2.74));
  for (const tx of [-14.34, 14.34]) {
    const th = new THREE.Mesh(threshGeo, mats.champagneGold);
    th.position.set(tx, 0.009, 0.4);
    floorTrimGroup.add(th);
  }

  // 3b. 三块绒毯精修滚边：中央星云圆毯香槟金编织滚边圈 + 左侧粉绒椭圆金边 + 右侧游戏垫四角软穗
  const mainRugPiping = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(4.305, 0.018, 8, 64)),
    mats.softGold
  );
  mainRugPiping.rotation.x = Math.PI * 0.5;
  mainRugPiping.position.set(0.6, 0.022, -0.75);
  floorTrimGroup.add(mainRugPiping);

  const leftRugPiping = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.19, 0.014, 8, 48)),
    mats.softGold
  );
  leftRugPiping.rotation.x = Math.PI * 0.5;
  leftRugPiping.scale.set(1.25, 0.88, 1);
  leftRugPiping.position.set(-6.9, 0.018, -2.55);
  floorTrimGroup.add(leftRugPiping);

  const tasselCornerGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  for (const [cx, cz] of [[5.88, -3.97], [10.52, -3.97], [5.88, -0.73], [10.52, -0.73]]) {
    const ts = new THREE.Mesh(tasselCornerGeo, mats.softGold);
    ts.scale.set(1.0, 0.55, 1.0);
    ts.position.set(cx, 0.024, cz);
    floorTrimGroup.add(ts);
  }

  // 3c. 两扇大拱窗前柔和的抛光淡橡木暖阳地面映泽（极淡清漆反光，烘托阳光洒地质感）
  const sheenMats = [];
  for (const wx of [-5.0, 5.0]) {
    const sm = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff6e2,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const patch = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.35, 32)), sm);
    patch.rotation.x = -Math.PI * 0.5;
    patch.scale.set(1.2, 0.82, 1);
    patch.position.set(wx, 0.006, -1.65);
    floorTrimGroup.add(patch);
    sheenMats.push(sm);
  }

  // 3d. 全量既有家具、壁柱、拱柱与绒毯精准接触阴影（分层 Y 值杜绝被绒毯吞没）
  // 中央星云圆毯上表面 y = 0.036 => 接触阴影置于 y = 0.042
  addContactShadow(-1.6, -3.0, 2.58, 1.88, 0.36, { shape: 'rect', y: 0.042 });     // 蕾丝纱帐摇篮四柱外影
  addContactShadow(-1.6, -3.0, 1.98, 1.32, 0.28, { shape: 'oval', y: 0.043 });     // 摇篮双弧滑轨核心咬地影
  addContactShadow(-3.2, -2.65, 0.94, 0.94, 0.36, { shape: 'oval', y: 0.042 });    // 藤编小玩具篮
  addContactShadow(0.9, -2.6, 1.44, 1.44, 0.36, { shape: 'oval', y: 0.042 });      // 黄铜星月音乐盒圆几
  addContactShadow(3.6, -1.8, 2.18, 2.18, 0.34, { shape: 'oval', y: 0.042 });      // 魔力实验绒面软坐垫
  addContactShadow(4.36, -2.38, 0.58, 0.58, 0.34, { shape: 'oval', y: 0.042 });    // 青瓷试水碗

  // 左侧粉绒椭圆毯上表面 y = 0.026 => 接触阴影置于 y = 0.032
  addContactShadow(-7.72, -2.68, 1.48, 1.56, 0.36, { shape: 'oval', y: 0.032, rotY: 0.42 }); // 索菲亚哺乳摇椅
  addContactShadow(-6.32, -2.85, 1.66, 1.66, 0.38, { shape: 'oval', y: 0.032 });             // 手札圆茶几

  // 右侧游戏垫上表面 y = 0.032 => 接触阴影置于 y = 0.038
  addContactShadow(7.05, -2.25, 1.18, 1.18, 0.36, { shape: 'oval', y: 0.038 });    // 毛绒大白兔
  addContactShadow(8.55, -2.45, 2.12, 1.48, 0.38, { shape: 'rect', y: 0.038 });    // 彩色字母积木矮桌

  // 裸橡木地板家具（y = 0.008）
  addContactShadow(5.55, -3.25, 1.40, 0.64, 0.36, { shape: 'oval', y: 0.009, rotY: -0.35 }); // 既有小木马
  addContactShadow(10.6, -4.45, 3.76, 1.24, 0.42, { shape: 'rect', y: 0.009 });              // 绘本童话矮柜
  addContactShadow(-10.8, -4.45, 3.04, 1.20, 0.42, { shape: 'rect', y: 0.009 });             // 左侧婴儿衣柜

  // 三块绒毯与地板交界处的柔和托底微影（y = 0.006）
  addContactShadow(0.6, -0.75, 9.15, 9.15, 0.16, { shape: 'oval', y: 0.006 });
  addContactShadow(-6.9, -2.55, 5.75, 4.18, 0.18, { shape: 'oval', y: 0.006 });
  addContactShadow(8.2, -2.35, 5.05, 3.65, 0.18, { shape: 'rect', y: 0.006 });

  // 全部 6 根后墙壁柱、东西门柱与前景拱廊双联柱落地阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], -4.82, 0.96, 0.78, 0.34, { shape: 'rect', y: 0.008 });
  }
  for (let i = 0; i < fgPierXs.length; i++) {
    addContactShadow(fgPierXs[i], frontArchZ, 1.62, 1.08, 0.38, { shape: 'rect', y: 0.008 });
  }
  for (const dx of [-14.25, 14.25]) {
    addContactShadow(dx, 0.4, 0.85, 3.15, 0.30, { shape: 'rect', y: 0.008 });
  }
  // 后墙踢脚线沿线分段轻柔 AO 影带
  for (let i = 0; i < 5; i++) {
    const sx = -11.4 + i * 5.7;
    addContactShadow(sx, -4.78, 5.95, 0.44, 0.22, { shape: 'rect', y: 0.007 });
  }

  // =========================================================================
  // 帧更新：零 GC 室内暖风帘幔律动 + 窗前木地板采光光泽随昼夜渐变
  // =========================================================================
  const draftEnv = { windStrength: 0.2 };
  const colSheenDawn = new THREE.Color(0xfff6e2);
  const colSheenDusk = new THREE.Color(0xffd2a8);
  const colSheenNight = new THREE.Color(0xbcd8ff);
  const tmpCol = new THREE.Color();
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;
    const n = swayingFabrics.length;

    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 窗前木地板采光映泽色温与透明度响应昼夜
    const sun = e.sunFactor !== undefined ? e.sunFactor : 0.8;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    tmpCol.copy(colSheenDawn);
    if (dusk > 0.01) tmpCol.lerp(colSheenDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colSheenNight, night * 0.80);
    const sheenOp = 0.05 + sun * 0.08 + dusk * 0.06 + night * 0.03;
    for (let i = 0; i < sheenMats.length; i++) {
      sheenMats[i].color.copy(tmpCol);
      sheenMats[i].opacity = sheenOp;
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
