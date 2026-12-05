/**
 * js/world3d/layers/parlor/near.js
 * 前景移轴框景、中景建筑解积木化与地坪反光/接地精修层 — 场景 #4「公爵府 · 阳光起居室」(parlor)
 *
 * 严格零 import、纯 LF 行尾约束；仅导出 enhanceNear(THREE, ctx, built)。
 * 核心职责：
 *  1. R2 前景电影级移轴框景（严格置于 z > walkBounds.maxZ + 0.5，中央主通道与四机位视野 100% 畅通）：
 *     三跨通透雪瓷大理石拱廊框（H.createExtrudedGothicArch）+ 皇家蓝与象牙金边垂坠落地丝绒窗帷
 *     （H.createDrapedFabricBanner）+ 鎏金束腰绳穗与顶部宫廷檐口收口；
 *  2. R3 中景沙龙立面解积木化：
 *     - 为中央巨幅法式落地花窗及东西两翼阳光拱窗增补斜角巴洛克-哥特石框与四叶草窗肋；
 *     - 运用 worldTex.bumps.marble / ashlar（安全 clone() 独立平铺）精修护墙框板、石膏齿饰檐口与凹槽壁柱线脚；
 *     - 在东西侧墙空墙段及前景双联石柱垂挂威斯特利亚皇家蓝香槟金优雅织锦挂毯；
 *  3. R4 阳光窗下抛光雪瓷大理石微光映带（自定义柔光反光 Shader，拒绝铺满变水坑）+
 *     绯红中央花毯前后鎏金压边与双层细流苏 + 全场景柱脚/沙发/茶几/壁炉/扶手椅/书柜/竖琴/留声机全量接触阴影。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'parlor_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14.5,
    maxX: 14.5,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.1），稳落于地坪 z<=5.6 内
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.75, 4.35);
  const BACK_Z = -5.2;
  const ROOM_W = 30.8;
  const ROOM_H = 7.6;
  // 中央花毯顶面位于 y=0.0355，毯上家具接触阴影精确抬至 y=0.040 避免穿插 Z-fighting
  const CARPET_TOP_Y = 0.040;

  // 安全克隆共享 PBR 纹理并设置独立 repeat，绝不污染全局 worldTex 缓存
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
  // 共享雪瓷大理石、灰泥浮雕与香槟金 PBR 材质库（全部由 tracker 托管）
  // =========================================================================
  const mats = {
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7f9fd,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.020,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 2),
      roughness: 0.28,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaeef6,
      bumpMap: cloneRepeatMap(marbleBump, 1.5, 1.5),
      bumpScale: 0.024,
      roughnessMap: cloneRepeatMap(marbleRough, 1.5, 1.5),
      roughness: 0.34,
      metalness: 0.07,
    })),
    ashlarCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5efe4,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 2),
      bumpScale: 0.026,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 2),
      roughness: 0.62,
      metalness: 0.05,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2ece0,
      bumpMap: cloneRepeatMap(ashlarBump, 14, 1),
      bumpScale: 0.028,
      roughnessMap: cloneRepeatMap(ashlarRough, 14, 1),
      roughness: 0.60,
      metalness: 0.05,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.24,
      metalness: 0.90,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6ae54,
      roughness: 0.28,
      metalness: 0.85,
    })),
    royalCord: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1648b8,
      roughness: 0.72,
      metalness: 0.12,
    })),
    iceSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbe0f6,
      roughness: 0.26,
      metalness: 0.72,
    })),
  };

  // 收集全部垂坠布料用于零 GC 柔和室内气流摆动
  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.38, { shape = 'oval', y = 0.009, rotY = 0, color = 0x1a1c28 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级移轴框景（z = 4.35，中央 11.4m 大跨净空完全畅通）
  //    hero / near / props / far 四机位主视线均完全在 X∈[-5.70, +5.70] 内通过，零遮挡！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'parlor_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -10.90, width: 8.48 },
    { x: 0.0, width: 11.40 },
    { x: 10.90, width: 8.48 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 7.12,
      frameWidth: 0.46,
      depth: 0.50,
      springRatio: 0.65,
      color: 0xf4f7fc,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处增补雪瓷大理石半圆线脚、香槟金柱头与雕花托架
  const coupledPierXs = [-6.16, 6.16];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.62, 0.68));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 0.78));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.24, 0.78));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.30, 0.068, 0.82));
  const spandrelGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.19, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 2.31, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.ashlarCream);
    cap.position.set(px, 4.66, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.82, frontArchZ);
    const gem = new THREE.Mesh(spandrelGemGeo, mats.champagneGold);
    gem.position.set(px, 6.45, frontArchZ + 0.34);
    gem.scale.set(0.85, 1.35, 0.42);
    fgGroup.add(shaft, base, cap, goldBand, gem);
  }

  // 东西端头雪瓷收边壁柱与顶部连续宫廷檐口横梁（严丝合缝衔接到 y = 7.6 天花板）
  const endPierGeo = tracker.geo(new THREE.BoxGeometry(0.46, ROOM_H, 0.64));
  [-15.22, 15.22].forEach((ex) => {
    const ep = new THREE.Mesh(endPierGeo, mats.marbleRelief);
    ep.position.set(ex, ROOM_H * 0.5, frontArchZ);
    fgGroup.add(ep);
  });

  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.52, 0.66)), mats.ashlarFrieze);
  fgFrieze.position.set(0, ROOM_H - 0.26, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.072, 0.72)), mats.champagneGold);
  fgGoldFillet.position.set(0, ROOM_H - 0.52, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet);

  // 前景皇家蓝与象牙金边垂坠落地丝绒窗帷（H.createDrapedFabricBanner，位于 z = 3.88）
  const fgCurtainZ = frontArchZ - 0.47;
  const fgCurtainConfigs = [
    { x: -14.56, w: 0.92, side: -1, primary: '#1648b8', accent: '#f2d896', phase: 0.3 },
    { x: -6.96, w: 0.94, side: 1, primary: '#1648b8', accent: '#f2d896', phase: 1.2 },
    { x: -5.36, w: 0.94, side: -1, primary: '#1648b8', accent: '#f2d896', phase: 2.1 },
    { x: 5.36, w: 0.94, side: 1, primary: '#1648b8', accent: '#f2d896', phase: 3.0 },
    { x: 6.96, w: 0.94, side: -1, primary: '#1648b8', accent: '#f2d896', phase: 3.9 },
    { x: 14.56, w: 0.92, side: 1, primary: '#1648b8', accent: '#f2d896', phase: 4.8 },
  ];

  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.025, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 10, 10));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.24, 8));
  const tieCordGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.14, 6));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 4.72,
      primaryColor: cc.primary,
      accentColor: cc.accent,
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.54, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.65);

    // 鎏金束腰绳穗组件（双层金环 + 雕花绳结 + 垂穗流苏）
    const tieRing = new THREE.Mesh(tieRingGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.18, 0.55, 1.0);
    tieRing.position.set(cc.x, 1.98, fgCurtainZ + 0.03);

    const innerCord = new THREE.Mesh(tieCordGeo, mats.royalCord);
    innerCord.position.set(cc.x - cc.side * 0.30, 1.88, fgCurtainZ + 0.06);

    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.30, 1.98, fgCurtainZ + 0.06);

    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.30, 1.72, fgCurtainZ + 0.06);

    fgGroup.add(tieRing, innerCord, tieBoss, tieTassel);
  }

  // 拱肩上缘象牙奶油金边垂幔（柔化主跨顶部四角，高悬于 y=6.05 绝不挡吊灯与落地窗）
  [-10.90, 0.0, 10.90].forEach((bayX, bi) => {
    const offset = bi === 1 ? 4.65 : 3.35;
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: bi === 1 ? 1.56 : 1.32,
        height: 0.66,
        primaryColor: '#f5ebd8',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.075,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * offset, 6.08, frontArchZ - 0.44);
      swag.rotation.z = side * 0.40;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.4 + (side > 0 ? 0.6 : 0.0), 0.32);
    });
  });

  // =========================================================================
  // 2. R3 中景沙龙立面解积木化（斜角拱窗石框 + PBR 护墙浮雕板 + 齿饰檐口 + 织锦挂毯）
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'parlor_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 东西两翼新开阳光拱窗的斜角巴洛克-哥特雪瓷石框与四叶草窗肋（z = -5.06）
  const sideWinFrames = [
    { x: -13.05, y: 1.62, w: 2.34, h: 4.56 },
    { x: 13.10, y: 1.62, w: 2.34, h: 4.56 },
  ];
  for (let i = 0; i < sideWinFrames.length; i++) {
    const wf = sideWinFrames[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.19,
      depth: 0.18,
      springRatio: 0.68,
      color: 0xf4f7fc,
      accentColor: 0xe8c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wf.x, wf.y, BACK_Z + 0.12);
    midFacadeGroup.add(winArch);

    // 雕花雪瓷窗台滴水线、香槟金饰条与双石雕牛腿托架
    const sillTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.66, 0.12, 0.34)),
      mats.marbleRelief
    );
    sillTrim.position.set(wf.x, wf.y - 0.04, BACK_Z + 0.16);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.72, 0.036, 0.37)),
      mats.champagneGold
    );
    sillGold.position.set(wf.x, wf.y - 0.11, BACK_Z + 0.17);
    midFacadeGroup.add(sillTrim, sillGold);

    [-wf.w * 0.44, wf.w * 0.44].forEach((ox) => {
      const corbel = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.18, 0.24, 0.26)),
        mats.marblePlinth
      );
      corbel.position.set(wf.x + ox, wf.y - 0.22, BACK_Z + 0.14);
      midFacadeGroup.add(corbel);
    });
  }

  // 2b. 中央 6.5m 巨幅法式落地花窗冠拱石雕精修（斜角雪瓷拱框外包，退让挂牌与窗帘杆）
  const centerCrownArch = H.createExtrudedGothicArch(tracker, {
    width: 6.46,
    height: 6.42,
    frameWidth: 0.26,
    depth: 0.22,
    springRatio: 0.78,
    color: 0xf6f8fc,
    accentColor: 0xecd084,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  centerCrownArch.position.set(0, 0, BACK_Z + 0.16);
  midFacadeGroup.add(centerCrownArch);

  // 2c. 后墙与东西侧墙石膏齿饰檐口（ashlar/plaster PBR 微浮雕，单批次 InstancedMesh）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.16));
    const dentilCoords = [];
    // 后墙顶檐下沿（避开壁柱中心）
    for (let dx = -14.4; dx <= 14.4; dx += 0.48) {
      dentilCoords.push([dx, ROOM_H - 0.56, BACK_Z + 0.26, 0]);
    }
    // 西侧墙顶檐
    for (let dz = -4.6; dz <= 4.6; dz += 0.52) {
      dentilCoords.push([-ROOM_W * 0.5 + 0.26, ROOM_H - 0.56, dz, Math.PI * 0.5]);
      dentilCoords.push([ROOM_W * 0.5 - 0.26, ROOM_H - 0.56, dz, -Math.PI * 0.5]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarCream, dentilCoords.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilCoords.length; i++) {
      const [x, y, z, ry] = dentilCoords[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentilInst);
  }

  // 2d. 护墙板 PBR 大理石浮雕框板（worldTex.bumps.marble）与四角香槟金玫瑰铆钉
  const dadoPanels = [
    // 后墙空段（精确避开 ownroom -10.4..-8.0、壁炉 -7.3..-3.5、中央花窗 -3.5..+3.5、书柜 5.2..7.4）
    { x: -13.05, z: BACK_Z + 0.125, w: 2.24, rotY: 0 },
    { x: 4.35, z: BACK_Z + 0.125, w: 1.24, rotY: 0 },
    { x: 9.25, z: BACK_Z + 0.125, w: 2.86, rotY: 0 },
    { x: 13.10, z: BACK_Z + 0.125, w: 2.24, rotY: 0 },
    // 西墙空段（避开 nursery z=-1.4 宽1.76 与 hallway z=1.2 宽1.98）
    { x: -ROOM_W * 0.5 + 0.125, z: -3.72, w: 2.15, rotY: Math.PI * 0.5 },
    { x: -ROOM_W * 0.5 + 0.125, z: 3.35, w: 1.68, rotY: Math.PI * 0.5 },
    // 东墙空段（避开 dining z=0.2 宽2.20）
    { x: ROOM_W * 0.5 - 0.125, z: -2.95, w: 2.85, rotY: -Math.PI * 0.5 },
    { x: ROOM_W * 0.5 - 0.125, z: 2.85, w: 2.25, rotY: -Math.PI * 0.5 },
  ];
  const dadoPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.034, 0));

  for (let i = 0; i < dadoPanels.length; i++) {
    const dp = dadoPanels[i];
    const pg = new THREE.Group();
    pg.position.set(dp.x, 0.84, dp.z);
    pg.rotation.y = dp.rotY;

    const outerRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w, 0.96, 0.04)), mats.marblePlinth);
    const innerSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.16, 0.78, 0.052)), mats.marbleRelief);
    const goldInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.24, 0.022, 0.06)), mats.champagneGold);
    goldInlay.position.y = 0.34;
    const goldInlayBot = goldInlay.clone();
    goldInlayBot.position.y = -0.34;
    pg.add(outerRim, innerSlab, goldInlay, goldInlayBot);

    const hx = (dp.w - 0.24) * 0.5;
    [[-hx, 0.30], [hx, 0.30], [-hx, -0.30], [hx, -0.30]].forEach(([ox, oy]) => {
      const pin = new THREE.Mesh(dadoPinGeo, mats.champagneGold);
      pin.position.set(ox, oy, 0.034);
      pg.add(pin);
    });
    midFacadeGroup.add(pg);
  }

  // 2e. 8 根后墙壁柱解积木化精修：大理石阶梯底座、双凹槽石肋与香槟金雕花托饰
  const pilasterXs = [-14.8, -11.3, -7.45, -3.45, 3.45, 7.2, 11.4, 14.8];
  const pilCollarGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.16, 0.46));
  const pilFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 5.42, 8));
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.24, 0.44));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    const collar = new THREE.Mesh(pilCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.08, BACK_Z + 0.20);
    const ribL = new THREE.Mesh(pilFluteGeo, mats.marbleRelief);
    ribL.position.set(px - 0.15, 3.12, BACK_Z + 0.29);
    const ribR = new THREE.Mesh(pilFluteGeo, mats.marbleRelief);
    ribR.position.set(px + 0.15, 3.12, BACK_Z + 0.29);
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.ashlarCream);
    corbel.position.set(px, ROOM_H - 0.78, BACK_Z + 0.22);
    midFacadeGroup.add(collar, ribL, ribR, corbel);
  }

  // 2f. 威斯特利亚皇家蓝香槟金花纹织锦挂毯（H.createDrapedFabricBanner，悬挂于侧墙空段与前景高柱）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'parlor_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 西侧墙空墙段（避开育婴室门与长廊门）
    { x: -ROOM_W * 0.5 + 0.18, y: 3.68, z: -4.22, rotY: Math.PI * 0.5, style: 'banner', w: 0.96, h: 2.65, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 0.4 },
    { x: -ROOM_W * 0.5 + 0.18, y: 3.68, z: 3.18, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.24, h: 2.72, primary: '#1d4ea8', accent: '#f2d896', emblem: 'crest', phase: 1.3 },
    // 东侧墙空墙段（避开宴会厅双开门 z=0.2）
    { x: ROOM_W * 0.5 - 0.18, y: 3.68, z: -3.98, rotY: -Math.PI * 0.5, style: 'banner', w: 0.96, h: 2.65, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 2.2 },
    { x: ROOM_W * 0.5 - 0.18, y: 3.68, z: 3.45, rotY: -Math.PI * 0.5, style: 'banner', w: 0.96, h: 2.65, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 3.1 },
    // 前景双联石柱高位仪仗旗（高悬 y=5.48，与柱身齐平不占视野）
    { x: -6.16, y: 5.56, z: frontArchZ - 0.42, rotY: 0, style: 'banner', w: 0.68, h: 1.72, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 0.9 },
    { x: 6.16, y: 5.56, z: frontArchZ - 0.42, rotY: 0, style: 'banner', w: 0.68, h: 1.72, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 2.6 },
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
      pleats: ts.style === 'tapestry' ? 4 : 3,
      foldDepth: ts.style === 'tapestry' ? 0.075 : 0.06,
      swallowtail: ts.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, 0.42);
  }

  // =========================================================================
  // 3. R4 阳光落地窗抛光大理石微光映带 + 地毯鎏金压边流苏 + 全场景接触阴影
  // =========================================================================

  // 3a. 落地窗前雪瓷大理石迎宾阶的鎏金包边与优雅阳光窗格柔映光带（非水坑，纯抛光石面晴光映影）
  const inlayTrimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.036, 1.38)), mats.champagneGold);
  inlayTrimL.position.set(-3.60, 0.020, BACK_Z + 0.68);
  const inlayTrimR = inlayTrimL.clone();
  inlayTrimR.position.x = 3.60;
  const inlayTrimF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.26, 0.036, 0.06)), mats.champagneGold);
  inlayTrimF.position.set(0, 0.020, BACK_Z + 1.36);
  group.add(inlayTrimL, inlayTrimR, inlayTrimF);

  // 自定义 GLSL 抛光大理石晴光窗格映带（轻盈、克制、随昼夜色温自然流转）
  const sunlitFloorSheenMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xfff1c9) },
      uIntensity: { value: 0.24 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        // 三扇法式窗格的柔和透光投影带
        float paneX = smoothstep(0.02, 0.14, vUv.x) * smoothstep(0.98, 0.86, vUv.x);
        float mullion1 = 1.0 - 0.65 * exp(-pow((vUv.x - 0.333) / 0.022, 2.0));
        float mullion2 = 1.0 - 0.65 * exp(-pow((vUv.x - 0.667) / 0.022, 2.0));
        float barH = 1.0 - 0.45 * exp(-pow((vUv.y - 0.48) / 0.035, 2.0));
        float edgeZ = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.32, vUv.y);
        float shimmer = 0.90 + 0.10 * sin(vUv.x * 18.0 + uTime * 0.65) * cos(vUv.y * 10.0 - uTime * 0.45);
        float alpha = paneX * mullion1 * mullion2 * barH * edgeZ * shimmer * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const marbleSheenGeo = tracker.geo(new THREE.PlaneGeometry(6.75, 1.24));
  marbleSheenGeo.rotateX(-Math.PI * 0.5);
  const marbleSheenMesh = new THREE.Mesh(marbleSheenGeo, sunlitFloorSheenMat);
  marbleSheenMesh.position.set(0.0, 0.036, BACK_Z + 0.72);
  marbleSheenMesh.renderOrder = 2;
  group.add(marbleSheenMesh);

  // 橡木拼花地坪上紧贴窗前大理石阶的微弱斜阳高光带（轻薄透明，仅强化日光纵深感）
  const oakSheenGeo = tracker.geo(new THREE.PlaneGeometry(6.2, 1.45));
  oakSheenGeo.rotateX(-Math.PI * 0.5);
  const oakSheenMesh = new THREE.Mesh(oakSheenGeo, sunlitFloorSheenMat);
  oakSheenMesh.position.set(0.28, 0.014, BACK_Z + 2.02);
  oakSheenMesh.renderOrder = 2;
  group.add(oakSheenMesh);

  // 3b. 中央绯红花毯（X∈[-6.7,+7.1], Z∈[-3.2,+2.5]）前后鎏金压边条、四角雕花铜护角与细密流苏
  const carpetTrimGroup = new THREE.Group();
  carpetTrimGroup.name = 'parlor_near_carpet_trim';
  group.add(carpetTrimGroup);

  const edgeBarGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 13.86, 8));
  edgeBarGeo.rotateZ(Math.PI * 0.5);
  [-3.21, 2.51].forEach((cz) => {
    const bar = new THREE.Mesh(edgeBarGeo, mats.gildedBrass);
    bar.position.set(0.2, 0.034, cz);
    carpetTrimGroup.add(bar);
  });

  // 四角雕刻香槟金地毯护角扣
  const cornerGuardGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.022, 0.26));
  const cornerPinGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.016, 8));
  [
    [-6.66, -3.16],
    [7.06, -3.16],
    [-6.66, 2.46],
    [7.06, 2.46],
  ].forEach(([cx, cz]) => {
    const guard = new THREE.Mesh(cornerGuardGeo, mats.champagneGold);
    guard.position.set(cx, 0.036, cz);
    const pin = new THREE.Mesh(cornerPinGeo, mats.gildedBrass);
    pin.position.set(cx, 0.049, cz);
    carpetTrimGroup.add(guard, pin);
  });

  // 前后边沿细密香槟金流苏（InstancedMesh 零多余 DrawCall，低矮 y=0.015 不绊脚）
  const frontBackFringeGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.016, 0.15));
  const fbFringeXs = [];
  for (let fx = -6.55; fx <= 6.95; fx += 0.26) fbFringeXs.push(fx);
  const fbFringeInst = new THREE.InstancedMesh(frontBackFringeGeo, mats.champagneGold, fbFringeXs.length * 2);
  {
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < fbFringeXs.length; i++) {
      dummy.position.set(fbFringeXs[i], 0.014, -3.28);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fbFringeInst.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(fbFringeXs[i], 0.014, 2.58);
      dummy.updateMatrix();
      fbFringeInst.setMatrixAt(idx++, dummy.matrix);
    }
    fbFringeInst.instanceMatrix.needsUpdate = true;
    carpetTrimGroup.add(fbFringeInst);
  }

  // 通往希尔维亚房间的冰蓝小毯（X=-9.2, Z=-3.55）银边压杆与接地柔影
  const iceBarGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 1.58, 8));
  iceBarGeo.rotateZ(Math.PI * 0.5);
  [-4.85, -2.25].forEach((iz) => {
    const ib = new THREE.Mesh(iceBarGeo, mats.iceSilver);
    ib.position.set(-9.2, 0.025, iz);
    carpetTrimGroup.add(ib);
  });
  addContactShadow(-9.2, -3.55, 1.85, 2.88, 0.26, { shape: 'rect', y: 0.007 });

  // 3c. 全场景柱脚、壁炉、沙发、扶手椅、茶几、书柜、竖琴、留声机、盆景与地毯接触阴影（彻底消除漂浮感）
  // 8 根后墙壁柱与前景拱廊柱脚
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.26, 1.04, 0.82, 0.36, { shape: 'rect', y: 0.009 });
  }
  [-15.22, -6.16, 6.16, 15.22].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.66, 1.16, 0.42, { shape: 'rect', y: 0.009 });
  });

  // 中央法式落地窗左右门柱 + 希尔维亚房间门柱
  addContactShadow(-3.33, BACK_Z + 0.28, 0.88, 0.88, 0.36, { shape: 'rect', y: 0.036 });
  addContactShadow(3.33, BACK_Z + 0.28, 0.88, 0.88, 0.36, { shape: 'rect', y: 0.036 });
  addContactShadow(-10.30, BACK_Z + 0.22, 0.52, 0.62, 0.32, { shape: 'rect', y: 0.009 });
  addContactShadow(-8.10, BACK_Z + 0.22, 0.52, 0.62, 0.32, { shape: 'rect', y: 0.009 });

  // 壁炉、炉台、火钳架、桦木柴火篮与炉前暖垫
  addContactShadow(-5.4, -4.22, 4.25, 1.76, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-3.75, -4.15, 0.72, 0.72, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-7.05, -4.16, 0.82, 0.82, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(-5.4, -2.95, 3.65, 1.98, 0.24, { shape: 'oval', y: CARPET_TOP_Y - 0.001 });

  // 主酒红长沙发、雾蓝扶手椅、脚凳、奶油单人椅与白色蕾丝圆茶几（全部落于绯红花毯上 y=0.040）
  addContactShadow(2.6, -2.62, 3.55, 1.48, 0.46, { shape: 'rect', y: CARPET_TOP_Y });
  addContactShadow(-2.68, -2.78, 1.76, 1.42, 0.44, { shape: 'rect', y: CARPET_TOP_Y, rotY: 0.54 });
  addContactShadow(-1.95, -1.95, 1.02, 1.02, 0.42, { shape: 'oval', y: CARPET_TOP_Y });
  addContactShadow(5.25, -2.65, 1.74, 1.40, 0.44, { shape: 'rect', y: CARPET_TOP_Y, rotY: -0.52 });
  addContactShadow(2.6, -0.35, 3.12, 2.16, 0.44, { shape: 'oval', y: CARPET_TOP_Y });

  // 贵族书架、鎏金踏板竖琴、琴凳、乐谱架、留声机与角落盆景（落于橡木地板 y=0.009）
  addContactShadow(6.3, -4.78, 2.48, 0.98, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(8.8, -3.2, 1.56, 1.48, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(7.72, -2.85, 0.94, 0.94, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(9.82, -2.65, 0.84, 0.84, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(11.4, -3.8, 1.32, 1.32, 0.46, { shape: 'rect', y: 0.009, rotY: -0.58 });
  addContactShadow(-13.8, -4.1, 1.05, 1.05, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(13.9, -4.1, 1.05, 1.05, 0.40, { shape: 'oval', y: 0.009 });

  // 中央花毯四周边缘咬地软影带 + 后墙踢脚线轻影
  addContactShadow(0.2, -3.28, 14.2, 0.46, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(0.2, 2.58, 14.2, 0.46, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(-6.80, -0.35, 0.52, 5.98, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(7.20, -0.35, 0.52, 5.98, 0.28, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 4. 实时帧更新：零 GC 室内微风帷幕与挂毯轻拂 + 落地窗阳光地板映带色温呼吸
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  const colSheenDay = new THREE.Color(0xfff1c9);
  const colSheenDusk = new THREE.Color(0xffbe82);
  const colSheenNight = new THREE.Color(0x9bc5ff);
  const tmpSheenCol = new THREE.Color();
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const flash = e.lightningFlash || 0;

    // 4a. 落地窗前抛光大理石晴光映带随昼夜/闪电渐变
    tmpSheenCol.copy(colSheenDay);
    if (dusk > 0.01) tmpSheenCol.lerp(colSheenDusk, dusk * 0.72);
    if (night > 0.01) tmpSheenCol.lerp(colSheenNight, night * 0.80);
    sunlitFloorSheenMat.uniforms.uTime.value = elapsed;
    sunlitFloorSheenMat.uniforms.uColor.value.copy(tmpSheenCol);
    sunlitFloorSheenMat.uniforms.uIntensity.value = Math.min(
      0.42,
      (0.14 + sun * 0.15 + dusk * 0.14 + night * 0.08 + flash * 0.22) * (1.0 - fog * 0.35)
    );

    // 4b. 前景皇家蓝丝绒帷幕与织锦挂毯柔和气流摆动
    const n = swayingFabrics.length;
    if (n === 0) return;
    const baseDraft = 0.14 + rawWind * 0.36;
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
