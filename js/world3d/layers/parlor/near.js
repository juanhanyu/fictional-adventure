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
 *     - 运用 worldTex.normals/bumps/roughness 的 marble / plaster 整石微颗粒（安全 clone() 独立平铺）精修护墙框板、石膏齿饰檐口与凹槽壁柱线脚；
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
  const ROOM_D = 10.8;
  const ROOM_H = 7.6;
  // 中央花毯顶面位于 y=0.011，毯上家具与角色接触阴影精确落于 y=0.015 避免穿插与 Z-fighting
  const CARPET_TOP_Y = 0.015;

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

  const plasterNormal = worldTex && worldTex.normals ? worldTex.normals.plaster : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const plasterRough = worldTex && worldTex.roughness ? worldTex.roughness.plaster : null;
  const marbleNormal = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.30, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const baseN = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const baseB = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const baseR = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const tiled = rx !== 1 || ry !== 1;
    const nMap = baseN ? (tiled ? cloneRepeatMap(baseN, rx, ry) : baseN) : null;
    const bMap = !nMap && baseB ? (tiled ? cloneRepeatMap(baseB, rx, ry) : baseB) : null;
    const rMap = baseR ? (tiled ? cloneRepeatMap(baseR, rx, ry) : baseR) : null;
    const out = {};
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (bMap) {
      out.bumpMap = bMap;
      out.bumpScale = bumpScale;
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  function refineArchStone(arch, kind = 'plaster') {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    if (nMap) {
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(isMarble ? 0.24 : 0.30, isMarble ? 0.24 : 0.30);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.016;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.62 : 0.72;
    sm.needsUpdate = true;
    return arch;
  }

  // =========================================================================
  // 共享雪瓷大理石、灰泥浮雕与香槟金 PBR 材质库（全部由 tracker 托管）
  // =========================================================================
  const mats = {
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7f9fd,
      ...makeStoneSurface('marble', 2, 2, 0.24, 0.016),
      roughness: 0.28,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaeef6,
      ...makeStoneSurface('marble', 1.5, 1.5, 0.26, 0.018),
      roughness: 0.34,
      metalness: 0.07,
    })),
    plasterCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5efe4,
      ...makeStoneSurface('plaster', 1.5, 1.5, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.05,
    })),
    plasterFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2ece0,
      ...makeStoneSurface('plaster', 12, 1, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.05,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.24,
      metalness: 0.90,
    })),
    sculptGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4da90,
      emissive: 0x3b2a0c,
      emissiveIntensity: 0.14,
      roughness: 0.38,
      metalness: 0.54,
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
  // 1. R2 前景电影级移轴框景（z = 4.35，中央大跨净空拓宽至 13.40m！）
  //    外移并收窄左右前景深蓝帷幕，彻底释放左右视野——左上「希尔维亚的房间」门牌、
  //    右上王室织锦挂毯与鎏金竖琴 100% 完整露面零腰斩，并为丝绒垂褶增添自然织物高光！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'parlor_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -11.30, width: 7.48 },
    { x: 0.0, width: 13.40 },
    { x: 11.30, width: 7.48 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = refineArchStone(H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 7.12,
      frameWidth: 0.44,
      depth: 0.48,
      springRatio: 0.65,
      color: 0xf4f7fc,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    }), 'marble');
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处增补雪瓷大理石半圆线脚、拱肩实心壁柱、香槟金柱头与雕花托架（外移至 ±7.16）
  const coupledPierXs = [-7.16, 7.16];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.62, 0.66));
  const seamSpandrelGeo = tracker.geo(new THREE.BoxGeometry(0.66, 2.28, 0.64));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.14, 0.24, 0.76));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.20, 0.24, 0.76));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.068, 0.80));
  const spandrelMedallionGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.20, 0.055, 22));
  spandrelMedallionGeo.rotateX(Math.PI * 0.5);
  const spandrelBossGeo = tracker.geo(new THREE.SphereGeometry(0.105, 16, 12));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 2.31, frontArchZ);
    const spandrelPier = new THREE.Mesh(seamSpandrelGeo, mats.marbleRelief);
    spandrelPier.position.set(px, 5.96, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.plasterCream);
    cap.position.set(px, 4.66, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.82, frontArchZ);
    const medallion = new THREE.Mesh(spandrelMedallionGeo, mats.sculptGold);
    medallion.position.set(px, 6.45, frontArchZ + 0.32);
    const boss = new THREE.Mesh(spandrelBossGeo, mats.sculptGold);
    boss.position.set(px, 6.45, frontArchZ + 0.35);
    boss.scale.set(1.0, 1.0, 0.45);
    fgGroup.add(shaft, spandrelPier, base, cap, goldBand, medallion, boss);
  }

  // 东西端头雪瓷收边壁柱与顶部连续宫廷檐口横梁（严丝合缝衔接到 y = 7.6 天花板）
  const endPierGeo = tracker.geo(new THREE.BoxGeometry(0.46, ROOM_H, 0.64));
  [-15.22, 15.22].forEach((ex) => {
    const ep = new THREE.Mesh(endPierGeo, mats.marbleRelief);
    ep.position.set(ex, ROOM_H * 0.5, frontArchZ);
    fgGroup.add(ep);
  });

  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.52, 0.66)), mats.plasterFrieze);
  fgFrieze.position.set(0, ROOM_H - 0.26, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.072, 0.72)), mats.champagneGold);
  fgGoldFillet.position.set(0, ROOM_H - 0.52, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet);

  // 为前景丝绒帷幕升级带自然织物高光（sheen）的 MeshPhysicalMaterial，凸显褶皱立体光泽
  function upgradeVelvetDrapeSheen(bannerHandle, sheenHex = 0x6fa8ff) {
    if (!bannerHandle || !bannerHandle.clothMesh || !bannerHandle.clothMesh.material) return;
    const oldMat = bannerHandle.clothMesh.material;
    const physMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      map: oldMat.map || null,
      bumpMap: oldMat.bumpMap || null,
      bumpScale: oldMat.bumpScale || 0.016,
      roughnessMap: oldMat.roughnessMap || null,
      roughness: 0.64,
      metalness: 0.08,
      sheen: 0.78,
      sheenRoughness: 0.44,
      sheenColor: new THREE.Color(sheenHex),
      side: THREE.DoubleSide,
    }));
    bannerHandle.clothMesh.material = physMat;
  }

  // 前景皇家蓝与象牙金边垂坠落地丝绒窗帷（移至拱柱内净面 z=3.95 并面向室内 rotY=PI，配鎏金墙托杆座彻底消除切穿石拱/双联柱！）
  const fgCurtainZ = frontArchZ - 0.40; // 3.95m，彻底净避石拱与双联石柱背面(>=4.02m)
  const fgCurtainH = 4.64;
  const fgCurtainCenterY = 2.48; // 顶杆 y=4.80，底缘 y=0.16
  const fgCurtainConfigs = [
    { x: -14.68, w: 0.72, side: -1, anchorX: -15.02, primary: '#1849b8', accent: '#f2d896', phase: 0.3 },
    { x: -7.84, w: 0.66, side: 1, anchorX: -7.52, primary: '#1849b8', accent: '#f2d896', phase: 1.2 },
    { x: -6.82, w: 0.56, side: -1, anchorX: -7.04, primary: '#1849b8', accent: '#f2d896', phase: 2.1 },
    { x: 6.82, w: 0.56, side: 1, anchorX: 7.04, primary: '#1849b8', accent: '#f2d896', phase: 3.0 },
    { x: 7.84, w: 0.66, side: -1, anchorX: 7.52, primary: '#1849b8', accent: '#f2d896', phase: 3.9 },
    { x: 14.68, w: 0.72, side: 1, anchorX: 15.02, primary: '#1849b8', accent: '#f2d896', phase: 4.8 },
  ];

  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.19, 0.020, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.042, 10, 10));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.20, 8));
  const tieCordGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.015, 0.13, 6));
  const fgRodArmGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.14, 8));
  fgRodArmGeo.rotateX(Math.PI * 0.5);
  const fgRodPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.054, 0.026, 12));
  fgRodPlateGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: fgCurtainH,
      primaryColor: cc.primary,
      accentColor: cc.accent,
      emblem: 'none',
      pleats: 6,
      foldDepth: 0.060,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    upgradeVelvetDrapeSheen(curtain, 0x6fa8ff);
    curtain.position.set(cc.x, fgCurtainCenterY, fgCurtainZ);
    curtain.rotation.y = Math.PI;
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.60);

    // 锚固于拱柱背面的鎏金罗马杆托架与墙花底盘（z=3.95 直连石柱背面 z=4.08）
    const rodY = fgCurtainCenterY + fgCurtainH * 0.5 + 0.02;
    const rodArm = new THREE.Mesh(fgRodArmGeo, mats.sculptGold);
    rodArm.position.set(cc.anchorX, rodY, fgCurtainZ + 0.07);
    const rodPlate = new THREE.Mesh(fgRodPlateGeo, mats.champagneGold);
    rodPlate.position.set(cc.anchorX, rodY, fgCurtainZ + 0.12);
    const rodSpan = Math.abs(cc.x - cc.anchorX) + cc.w * 0.46;
    const rodBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, rodSpan, 8)), mats.sculptGold);
    rodBar.rotation.z = Math.PI * 0.5;
    rodBar.position.set((cc.anchorX + (cc.x - cc.side * cc.w * 0.46)) * 0.5, rodY, fgCurtainZ + 0.01);
    fgGroup.add(rodArm, rodPlate, rodBar);

    // 鎏金束腰绳穗组件（位于面向室内的 -Z 侧，按帷幕宽度自适应收束）
    const tieOffX = cc.w * 0.32;
    const tieRing = new THREE.Mesh(tieRingGeo, mats.sculptGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(cc.w / 0.68, 0.52, 1.0);
    tieRing.position.set(cc.x, 1.92, fgCurtainZ - 0.03);

    const innerCord = new THREE.Mesh(tieCordGeo, mats.royalCord);
    innerCord.position.set(cc.x - cc.side * tieOffX, 1.82, fgCurtainZ - 0.06);

    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * tieOffX, 1.92, fgCurtainZ - 0.06);

    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.sculptGold);
    tieTassel.position.set(cc.x - cc.side * tieOffX, 1.66, fgCurtainZ - 0.06);

    fgGroup.add(tieRing, innerCord, tieBoss, tieTassel);
  }

  // 拱肩上缘象牙奶油金边垂幔（移至内净面 z=3.95、反斜角贴合拱肩曲率，并配双端鎏金墙花托座钉牢石拱零悬空）
  [-11.30, 0.0, 11.30].forEach((bayX, bi) => {
    const offset = bi === 1 ? 5.78 : 2.95;
    const swagW = bi === 1 ? 1.44 : 1.18;
    const swagY = bi === 1 ? 5.46 : 5.64;
    const swagSlope = bi === 1 ? 0.32 : 0.46;
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: swagW,
        height: 0.62,
        primaryColor: '#f5ebd8',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.048,
        tieBack: false,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
      upgradeVelvetDrapeSheen(swag, 0xfff8e7);
      const sx = bayX + side * offset;
      const rotZ = -side * swagSlope;
      swag.position.set(sx, swagY, fgCurtainZ);
      swag.rotation.order = 'ZYX';
      swag.rotation.set(0, Math.PI, rotZ);
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.4 + (side > 0 ? 0.6 : 0.0), 0.30);

      // 双端鎏金垂幔固定销座（直连实心石拱背面 z=4.08）
      const halfSpan = swagW * 0.40;
      const topH = 0.31;
      [-1, 1].forEach((endS) => {
        const lx = endS * halfSpan;
        const ly = topH;
        const wx = sx + lx * Math.cos(rotZ) - ly * Math.sin(rotZ);
        const wy = swagY + lx * Math.sin(rotZ) + ly * Math.cos(rotZ);
        const pinArm = new THREE.Mesh(fgRodArmGeo, mats.sculptGold);
        pinArm.position.set(wx, wy, fgCurtainZ + 0.07);
        const pinPlate = new THREE.Mesh(fgRodPlateGeo, mats.champagneGold);
        pinPlate.position.set(wx, wy, fgCurtainZ + 0.12);
        const pinBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
        pinBoss.scale.setScalar(0.75);
        pinBoss.position.set(wx, wy, fgCurtainZ - 0.01);
        fgGroup.add(pinArm, pinPlate, pinBoss);
      });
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
    const winArch = refineArchStone(H.createExtrudedGothicArch(tracker, {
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
    }), 'plaster');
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

  // 2b. 中央椭圆大拱窗由 parlor.js 实心锦缎拱肩墙板与 fwArch 统一收口，移除原哥特尖拱 centerCrownArch 彻底消灭双拱月牙灰缝

  // 2c. 连续雪瓷石膏线脚下收边（替代零散方牙齿块，与 parlor.js 连续曲面檐口融为一体）
  {
    const backBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W - 0.4, 0.055, 0.09)), mats.plasterCream);
    backBead.position.set(0, ROOM_H - 0.515, BACK_Z + 0.06);
    const sideBeadGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.055, ROOM_D - 0.4));
    const westBead = new THREE.Mesh(sideBeadGeo, mats.plasterCream);
    westBead.position.set(-ROOM_W * 0.5 + 0.06, ROOM_H - 0.515, 0.2);
    const eastBead = new THREE.Mesh(sideBeadGeo, mats.plasterCream);
    eastBead.position.set(ROOM_W * 0.5 - 0.06, ROOM_H - 0.515, 0.2);
    midFacadeGroup.add(backBead, westBead, eastBead);
  }

  // 2d. 护墙板 PBR 大理石浮雕框板（worldTex.bumps.marble）与四角香槟金玫瑰铆钉
  const dadoPanels = [
    // 后墙空段（精确避开 ownroom -10.4..-8.0、壁炉 -7.3..-3.5、中央花窗 -3.5..+3.5、书柜 5.4..7.4）
    { x: -13.05, z: BACK_Z + 0.125, w: 2.24, rotY: 0 },
    { x: 4.46, z: BACK_Z + 0.125, w: 1.24, rotY: 0 },
    { x: 9.30, z: BACK_Z + 0.125, w: 2.86, rotY: 0 },
    { x: 13.10, z: BACK_Z + 0.125, w: 2.24, rotY: 0 },
    // 西墙空段（避开 nursery z=-1.4 宽1.76 与 hallway z=1.2 宽1.98）
    { x: -ROOM_W * 0.5 + 0.125, z: -3.72, w: 2.15, rotY: Math.PI * 0.5 },
    { x: -ROOM_W * 0.5 + 0.125, z: 3.35, w: 1.68, rotY: Math.PI * 0.5 },
    // 东墙空段（避开 dining z=0.2 宽2.20）
    { x: ROOM_W * 0.5 - 0.125, z: -2.95, w: 2.85, rotY: -Math.PI * 0.5 },
    { x: ROOM_W * 0.5 - 0.125, z: 2.85, w: 2.25, rotY: -Math.PI * 0.5 },
  ];
  const dadoPinGeo = tracker.geo(new THREE.SphereGeometry(0.026, 12, 8));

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
      const pin = new THREE.Mesh(dadoPinGeo, mats.sculptGold);
      pin.scale.set(1.0, 1.0, 0.48);
      pin.position.set(ox, oy, 0.032);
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
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.plasterCream);
    corbel.position.set(px, ROOM_H - 0.78, BACK_Z + 0.22);
    midFacadeGroup.add(collar, ribL, ribR, corbel);
  }

  // 2f. 维斯特利亚皇家蓝银莲剑徽动漫丝绸挂毯与前景仪仗垂旗（H.createHeraldicBannerMesh + banner_vesteria_hallway）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'parlor_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 西侧墙空墙段（避开育婴室门与长廊门）
    { x: -ROOM_W * 0.5 + 0.18, y: 3.68, z: -4.22, rotY: Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 0.96, h: 2.30, pleats: 3, fold: 0.055, phase: 0.4 },
    { x: -ROOM_W * 0.5 + 0.18, y: 3.68, z: 3.18, rotY: Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 1.18, h: 2.52, pleats: 4, fold: 0.065, phase: 1.3 },
    // 东侧墙空墙段（避开宴会厅双开门 z=0.2）
    { x: ROOM_W * 0.5 - 0.18, y: 3.68, z: -3.98, rotY: -Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 0.96, h: 2.30, pleats: 3, fold: 0.055, phase: 2.2 },
    { x: ROOM_W * 0.5 - 0.18, y: 3.68, z: 3.45, rotY: -Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 0.96, h: 2.30, pleats: 3, fold: 0.055, phase: 3.1 },
    // 前景双联石柱高位仪仗旗（翻正 rotY: Math.PI 使挂架向 +Z 严密插入拱肩石柱背面 z=4.03，零浮空）
    { x: -7.16, y: 5.66, z: frontArchZ - 0.44, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.66, h: 1.52, pleats: 3, fold: 0.042, phase: 0.9 },
    { x: 7.16, y: 5.66, z: frontArchZ - 0.44, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.66, h: 1.52, pleats: 3, fold: 0.042, phase: 2.6 },
  ];

  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    const tap = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: ts.textureKey,
          width: ts.w,
          height: ts.h,
          hemStyle: 'straight',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          withRod: true,
          withFringe: false,
          withBrackets: true,
          goldColor: 0xe2c375,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: ts.w,
          height: ts.h,
          primaryColor: '#1648b8',
          accentColor: '#f2d896',
          emblem: 'crystal',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          swallowtail: false,
          tieBack: false,
          fringe: false,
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

  // 3a. 落地窗前雪瓷大理石迎宾阶的鎏金包边与优雅阳光窗格柔映光带（精确匹配 0.011 厚度零穿模）
  const inlayTrimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.014, 1.38)), mats.champagneGold);
  inlayTrimL.position.set(-3.60, 0.008, BACK_Z + 0.68);
  const inlayTrimR = inlayTrimL.clone();
  inlayTrimR.position.x = 3.60;
  const inlayTrimF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.26, 0.014, 0.055)), mats.champagneGold);
  inlayTrimF.position.set(0, 0.008, BACK_Z + 1.36);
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
      uIntensity: { value: 0.20 },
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
  const marbleSheenGeo = tracker.geo(new THREE.PlaneGeometry(6.75, 1.22));
  marbleSheenGeo.rotateX(-Math.PI * 0.5);
  const marbleSheenMesh = new THREE.Mesh(marbleSheenGeo, sunlitFloorSheenMat);
  marbleSheenMesh.position.set(0.0, 0.014, BACK_Z + 0.72);
  marbleSheenMesh.renderOrder = 2;
  group.add(marbleSheenMesh);

  // 橡木拼花地坪上紧贴窗前大理石阶的微弱斜阳高光带（严格停于花毯边缘 z=-3.22 之前，零重叠！）
  const oakSheenGeo = tracker.geo(new THREE.PlaneGeometry(6.1, 0.62));
  oakSheenGeo.rotateX(-Math.PI * 0.5);
  const oakSheenMesh = new THREE.Mesh(oakSheenGeo, sunlitFloorSheenMat);
  oakSheenMesh.position.set(0.18, 0.009, BACK_Z + 1.66);
  oakSheenMesh.renderOrder = 2;
  group.add(oakSheenMesh);

  // 3b. 中央绯红花毯（X∈[-6.7,+7.1], Z∈[-3.2,+2.5], 顶面 y=0.011）前后鎏金压边条、四角雕花铜护角与细密流苏
  const carpetTrimGroup = new THREE.Group();
  carpetTrimGroup.name = 'parlor_near_carpet_trim';
  group.add(carpetTrimGroup);

  const edgeBarGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 13.86, 8));
  edgeBarGeo.rotateZ(Math.PI * 0.5);
  [-3.21, 2.51].forEach((cz) => {
    const bar = new THREE.Mesh(edgeBarGeo, mats.gildedBrass);
    bar.position.set(0.2, 0.012, cz);
    carpetTrimGroup.add(bar);
  });

  // 四角雕刻香槟金地毯护角扣
  const cornerGuardGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.013, 0.24));
  const cornerPinGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.018, 0.010, 8));
  [
    [-6.66, -3.16],
    [7.06, -3.16],
    [-6.66, 2.46],
    [7.06, 2.46],
  ].forEach(([cx, cz]) => {
    const guard = new THREE.Mesh(cornerGuardGeo, mats.champagneGold);
    guard.position.set(cx, 0.013, cz);
    const pin = new THREE.Mesh(cornerPinGeo, mats.gildedBrass);
    pin.position.set(cx, 0.020, cz);
    carpetTrimGroup.add(guard, pin);
  });

  // 前后边沿细密香槟金流苏（InstancedMesh 零多余 DrawCall，贴地 y=0.006）
  const frontBackFringeGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.009, 0.15));
  const fbFringeXs = [];
  for (let fx = -6.55; fx <= 6.95; fx += 0.26) fbFringeXs.push(fx);
  const fbFringeInst = new THREE.InstancedMesh(frontBackFringeGeo, mats.champagneGold, fbFringeXs.length * 2);
  {
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < fbFringeXs.length; i++) {
      dummy.position.set(fbFringeXs[i], 0.006, -3.28);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fbFringeInst.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(fbFringeXs[i], 0.006, 2.58);
      dummy.updateMatrix();
      fbFringeInst.setMatrixAt(idx++, dummy.matrix);
    }
    fbFringeInst.instanceMatrix.needsUpdate = true;
    carpetTrimGroup.add(fbFringeInst);
  }

  // 通往希尔维亚房间的淡冰蓝滚金织毯（X=-9.2, Z=-3.55）前后香槟金压杆、四角铜扣与接地柔影
  const iceBarGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 1.58, 10));
  iceBarGeo.rotateZ(Math.PI * 0.5);
  const iceCapGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 8));
  [-4.85, -2.25].forEach((iz) => {
    const ib = new THREE.Mesh(iceBarGeo, mats.sculptGold);
    ib.position.set(-9.2, 0.012, iz);
    carpetTrimGroup.add(ib);
    [-0.79, 0.79].forEach((ox) => {
      const cap = new THREE.Mesh(iceCapGeo, mats.gildedBrass);
      cap.position.set(-9.2 + ox, 0.012, iz);
      carpetTrimGroup.add(cap);
    });
  });
  addContactShadow(-9.2, -3.55, 1.85, 2.88, 0.26, { shape: 'rect', y: 0.007 });

  // 3c. 全场景柱脚、壁炉、沙发、扶手椅、茶几、书柜、竖琴、留声机、盆景、铭牌架与角色双层接触阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.26, 1.04, 0.82, 0.36, { shape: 'rect', y: 0.009 });
  }
  [-15.22, -7.16, 7.16, 15.22].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.62, 1.14, 0.42, { shape: 'rect', y: 0.009 });
  });

  // 中央法式落地窗左右门柱、花园门侧立式铭牌架 + 希尔维亚房间门柱
  addContactShadow(-3.33, BACK_Z + 0.28, 0.88, 0.88, 0.36, { shape: 'rect', y: 0.014 });
  addContactShadow(3.33, BACK_Z + 0.28, 0.88, 0.88, 0.36, { shape: 'rect', y: 0.014 });
  addContactShadow(-1.52, BACK_Z + 0.56, 0.50, 0.50, 0.36, { shape: 'oval', y: 0.014 });
  addContactShadow(-10.30, BACK_Z + 0.22, 0.52, 0.62, 0.32, { shape: 'rect', y: 0.009 });
  addContactShadow(-8.10, BACK_Z + 0.22, 0.52, 0.62, 0.32, { shape: 'rect', y: 0.009 });

  // 壁炉、炉台、火钳架与古典弧形奥布松壁炉毯（同步收紧炉前毯接触影至 z <= -3.22 零侵中央毯）
  addContactShadow(-5.4, -4.22, 4.05, 1.65, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-3.75, -4.15, 0.68, 0.68, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-5.4, -3.58, 2.96, 0.72, 0.22, { shape: 'oval', y: 0.011 });

  // 主酒红长沙发、雾蓝扶手椅、雕花脚凳、奶油单人椅与白色蕾丝圆茶几（全部稳落于花毯 y=0.015）
  addContactShadow(2.6, -2.62, 3.55, 1.48, 0.46, { shape: 'rect', y: CARPET_TOP_Y });
  addContactShadow(-2.68, -2.78, 1.76, 1.42, 0.44, { shape: 'rect', y: CARPET_TOP_Y, rotY: 0.54 });
  addContactShadow(-1.95, -1.95, 0.96, 0.96, 0.42, { shape: 'oval', y: CARPET_TOP_Y });
  addContactShadow(5.25, -2.65, 1.74, 1.40, 0.44, { shape: 'rect', y: CARPET_TOP_Y, rotY: -0.52 });
  addContactShadow(2.6, -0.35, 3.12, 2.16, 0.44, { shape: 'oval', y: CARPET_TOP_Y });

  // 温润胡桃木书架（同步收宽左移至 x=5.92, z=-4.60）、hero视野鎏金踏板竖琴、古典琴凳、乐谱架、留声机与角落盆景
  addContactShadow(5.92, -4.60, 1.88, 0.88, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(7.85, -2.65, 1.56, 1.48, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(6.72, -2.02, 0.92, 0.72, 0.40, { shape: 'oval', y: CARPET_TOP_Y });
  addContactShadow(8.68, -2.35, 0.80, 0.80, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(11.4, -3.8, 1.32, 1.32, 0.46, { shape: 'rect', y: 0.009, rotY: -0.58 });
  addContactShadow(-13.8, -4.1, 1.05, 1.05, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(13.9, -4.1, 1.05, 1.05, 0.40, { shape: 'oval', y: 0.009 });

  // 中央花毯四周边缘咬地软影带
  addContactShadow(0.2, -3.28, 14.2, 0.46, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(0.2, 2.58, 14.2, 0.46, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(-6.80, -0.35, 0.52, 5.98, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(7.20, -0.35, 0.52, 5.98, 0.28, { shape: 'rect', y: 0.007 });

  // 3d. 强化双层贴地角色接触阴影（右侧白裙小妹爱丽丝 + 动态跟随希尔维亚，彻底告别悬浮感！）
  // 爱丽丝 (X = 5.4, Z = -0.2)：外层柔散半影 + 内层紧实鞋底 AO
  addContactShadow(5.4, -0.2, 1.42, 0.74, 0.36, { shape: 'oval', y: CARPET_TOP_Y + 0.001, color: 0x161d34 });
  addContactShadow(5.4, -0.2, 0.86, 0.40, 0.62, { shape: 'oval', y: CARPET_TOP_Y + 0.003, color: 0x0a1020 });

  // 希尔维亚动态双层贴地接触阴影（初始化于出生点 [-0.35, 0.85]，每帧零 GC 同步 playerX / playerZ）
  const sylviaPenumbra = addContactShadow(-0.35, 0.85, 1.48, 0.78, 0.34, { shape: 'oval', y: CARPET_TOP_Y + 0.001, color: 0x161d34 });
  const sylviaCoreShadow = addContactShadow(-0.35, 0.85, 0.90, 0.42, 0.58, { shape: 'oval', y: CARPET_TOP_Y + 0.003, color: 0x0a1020 });

  // =========================================================================
  // 4. 实时帧更新：零 GC 室内微风帷幕与挂毯轻拂 + 落地窗阳光地板映带色温呼吸 + 主角脚底双层阴影跟随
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

    // 4a. 落地窗前抛光大理石晴光映带随昼夜/闪电渐变 + 希尔维亚双层脚底接触阴影实时贴合
    if (typeof e.playerX === 'number' && typeof e.playerZ === 'number') {
      const onCarpet = e.playerX >= -6.7 && e.playerX <= 7.1 && e.playerZ >= -3.2 && e.playerZ <= 2.5;
      const baseY = onCarpet ? CARPET_TOP_Y : 0.011;
      sylviaPenumbra.position.set(e.playerX, baseY + 0.001, e.playerZ);
      sylviaCoreShadow.position.set(e.playerX, baseY + 0.003, e.playerZ);
    }
    tmpSheenCol.copy(colSheenDay);
    if (dusk > 0.01) tmpSheenCol.lerp(colSheenDusk, dusk * 0.72);
    if (night > 0.01) tmpSheenCol.lerp(colSheenNight, night * 0.80);
    sunlitFloorSheenMat.uniforms.uTime.value = elapsed;
    sunlitFloorSheenMat.uniforms.uColor.value.copy(tmpSheenCol);
    sunlitFloorSheenMat.uniforms.uIntensity.value = Math.min(
      0.34,
      (0.11 + sun * 0.12 + dusk * 0.12 + night * 0.07 + flash * 0.18) * (1.0 - fog * 0.35)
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
