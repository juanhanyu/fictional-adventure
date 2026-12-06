/**
 * js/world3d/layers/dining/near.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」前景框景、中景建筑精修与全接地阴影层（R2 / R3 / R4）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心职责：
 * 1. R2 前景电影级移轴框景（严格置于 z > walkBounds.maxZ + 0.5，留空中央长餐桌与主通道）：
 *    三跨宏伟斜角哥特宴会拱廊（H.createExtrudedGothicArch）+ 紧贴拱柱鎏金挂架的皇家蓝鎏金丝绒垂幔
 *    （H.createDrapedFabricBanner，无梳齿吊棍，配 Lathe 编织丝穗束腰）；
 * 2. R3 中景宴会厅立面精修：
 *    - 保留 dining.js 单一精致哥特彩窗石套与统一弧拱花园玻璃门，绝不叠套双窗框/双门拱；
 *    - 可逆替换三扇高窗旧圆柱帘与悬空束带环，前移避墙避壁柱并精准对齐腰线束带；
 *    - 正中花园门上方与东西翼墙悬垂高精雪晶鸢尾纹章大挂毯（远离拱顶且绝不与主挂毯碰撞）；
 * 3. R4 地坪礼仪修饰与全场景精准接触阴影（H.createContactShadowDecal）：
 *    - 绯红宴会大地毯四周保留极薄齐平织金压边（移除湿滑反光层、平地压毯杆与方盒卡扣）；
 *    - 覆盖长餐桌及 8 条桌腿、12 把餐椅、百年银器酒柜、2 座鲜花壁龛、8 根壁柱、4 扇门扉与前景拱柱。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_near';

  // 用于 dispose() 时 100% 无损恢复 dining.js 原始低模窗帘圆柱可见性
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  const BACK_Z = -5.1;
  const HALL_W = 31.2;
  const HALL_H = 8.4;
  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15,
    maxX: 15,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.1），且稳落于主地坪 z <= 4.6 之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.55, 4.15);

  // 安全克隆共享 PBR 微浮雕贴图以配置独立平铺倍率，绝不污染全局贴图库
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
  // 共享 PBR 纯净整石与雪瓷大理石微颗粒建筑材质库（全归 tracker 托管）
  // =========================================================================
  const mats = {
    carvedCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xece6da,
      ...makeStoneSurface('plaster', 1.5, 1.5, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.06,
    })),
    carvedStoneTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2dbcf,
      ...makeStoneSurface('plaster', 2, 1, 0.32, 0.018),
      roughness: 0.68,
      metalness: 0.07,
    })),
    carvedStoneFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6dfd2,
      ...makeStoneSurface('plaster', 12, 1, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fc,
      ...makeStoneSurface('marble', 2, 2, 0.24, 0.016),
      roughness: 0.26,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ebf6,
      ...makeStoneSurface('marble', 2, 1, 0.26, 0.018),
      roughness: 0.34,
      metalness: 0.07,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.23,
      metalness: 0.9,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc99c47,
      roughness: 0.32,
      metalness: 0.86,
    })),
    deepMahogany: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b1d17,
      roughness: 0.38,
      metalness: 0.08,
    })),
  };

  // 高精度程序化皇家蓝丝绒织金边窗帘贴图（优雅织金下摆，彻底取代僵硬圆柱梳齿流苏）
  function makeVelvetCurtainTex(primaryHex = '#133a94', accentHex = '#e8c776') {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 256, 0);
    bg.addColorStop(0.0, '#0a2159');
    bg.addColorStop(0.25, primaryHex);
    bg.addColorStop(0.5, '#1d4fc2');
    bg.addColorStop(0.75, primaryHex);
    bg.addColorStop(1.0, '#0a2159');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 512);

    // 柔和锦缎菱格暗纹
    g.strokeStyle = 'rgba(232, 199, 118, 0.11)';
    g.lineWidth = 1.4;
    for (let y = 24; y < 460; y += 36) {
      for (let x = 24; x < 256; x += 36) {
        g.beginPath();
        g.moveTo(x, y - 12); g.lineTo(x + 12, y); g.lineTo(x, y + 12); g.lineTo(x - 12, y);
        g.closePath();
        g.stroke();
      }
    }

    // 侧边织金滚边与底部重工织金云纹下摆
    g.fillStyle = accentHex;
    g.fillRect(6, 0, 6, 512);
    g.fillRect(244, 0, 6, 512);
    g.fillRect(0, 488, 256, 12);
    g.fillStyle = 'rgba(232, 199, 118, 0.78)';
    g.fillRect(0, 476, 256, 4);
    g.fillRect(0, 466, 256, 2);

    // 底部绣金小菱星点缀
    g.fillStyle = '#fef3c7';
    for (let x = 18; x < 248; x += 22) {
      g.beginPath();
      g.moveTo(x, 479); g.lineTo(x + 4, 483); g.lineTo(x, 487); g.lineTo(x - 4, 483);
      g.closePath();
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const velvetCurtainTex = makeVelvetCurtainTex('#133a94', '#e8c776');

  function applyCustomFabricTex(bannerHandle, tex) {
    if (!bannerHandle || !tex || !bannerHandle.clothMesh || !bannerHandle.clothMesh.material) return;
    bannerHandle.clothMesh.material.map = tex;
    bannerHandle.clothMesh.material.needsUpdate = true;
  }

  // 收集全部可动垂坠帷幕/挂毯用于室内暖气流微摆
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(
    x,
    z,
    w,
    d,
    opacity = 0.42,
    { shape = 'oval', y = 0.011, rotY = 0, color = 0x101420 } = {}
  ) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级移轴框景（z = frontArchZ = 4.15 > walkBounds.maxZ + 0.5）
  //    三跨哥特宴会拱廊：中央主跨净宽 11.4m（内缘 ±5.70m），完整留空中央长餐桌、
  //    双水晶吊灯与玫瑰花园正门，hero / near / props / far 四机位零遮挡！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dining_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -11.15, width: 7.82 },
    { x: 0.0, width: 12.4 },
    { x: 11.15, width: 7.82 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = refineArchStone(H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.12,
      frameWidth: 0.52,
      depth: 0.54,
      springRatio: 0.63,
      color: 0xe8e2d6,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    }), 'plaster');
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处增设雪瓷大理石线脚柱身、拱肩实心壁柱、鎏金柱头带、拱肩纹章宝石与顶部托架
  const coupledPierXs = [-6.72, 6.72];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.96, 0.72));
  const seamSpandrelGeo = tracker.geo(new THREE.BoxGeometry(0.84, 2.50, 0.56));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.84));
  const seamGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.07, 0.88));
  const seamCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.44, 0.78));
  const seamGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.21, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 2.48, frontArchZ);
    // 拱肩实心壁柱：前面 4.51 严密承托宝石，背面 3.95 供高悬仪仗吊旗(z=3.86, rotY=PI)托架牢靠插入
    const spandrelPier = new THREE.Mesh(seamSpandrelGeo, mats.marbleRelief);
    spandrelPier.position.set(px, 6.45, frontArchZ + 0.08);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.carvedStoneTrim);
    cap.position.set(px, 5.02, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 5.18, frontArchZ);
    const corbel = new THREE.Mesh(seamCorbelGeo, mats.carvedStoneTrim);
    corbel.position.set(px, 7.86, frontArchZ);
    const gem = new THREE.Mesh(seamGemGeo, mats.champagneGold);
    gem.position.set(px, 7.18, frontArchZ + 0.36);
    gem.scale.set(0.84, 1.32, 0.44);
    fgGroup.add(shaft, spandrelPier, base, cap, goldBand, corbel, gem);
  }

  // 前景顶部连续雕花檐口横梁与鎏金饰带，严密衔接 y = 8.4 藻井天花（高仰角亦无悬浮）
  const fgFrieze = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W - 0.1, 0.42, 0.72)),
    mats.carvedStoneFrieze
  );
  fgFrieze.position.set(0, 8.2, frontArchZ);
  const fgGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W, 0.075, 0.78)),
    mats.champagneGold
  );
  fgGoldLine.position.set(0, 7.98, frontArchZ);
  const fgCrown = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W, 0.14, 0.82)),
    mats.carvedStoneTrim
  );
  fgCrown.position.set(0, 8.38, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgCrown);

  // 前景皇家蓝鎏金丝绒礼仪束腰垂幔（移至拱内净面 z=3.84、面向室内 rotY=PI、收至拱洞净空并补鎏金墙柱杆托，彻底消除切穿前景石拱！）
  const fgCurtainZ = frontArchZ - 0.31; // 3.84m，净避实心前景石拱
  const fgCurtainH = 4.84;
  const fgCurtainCenterY = 2.45; // 顶杆 4.87 < 柱头底 4.90，底缘 0.03（优雅垂地）
  const fgWaistY = fgCurtainCenterY - 0.12 * fgCurtainH; // 严格对齐 createDrapedFabricBanner downT=0.62 束腰位
  const fgCurtainSpecs = [
    { x: -14.60, w: 0.80, side: -1, pierX: -15.06, phase: 0.3 },
    { x: -7.68, w: 0.80, side: 1, pierX: -7.24, phase: 1.1 },
    { x: -5.74, w: 0.80, side: -1, pierX: -6.20, phase: 1.9 },
    { x: 5.74, w: 0.80, side: 1, pierX: 6.20, phase: 2.7 },
    { x: 7.68, w: 0.80, side: -1, pierX: 7.24, phase: 3.5 },
    { x: 14.60, w: 0.80, side: 1, pierX: 15.06, phase: 4.3 },
  ];

  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 20));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 12, 10));
  // 精雕 Lathe 编织宫廷丝穗（多层束节与自然垂瓣，彻底替代粗糙圆锥）
  const tieTasselGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.012),
    new THREE.Vector2(0.048, 0.058),
    new THREE.Vector2(0.036, 0.135),
    new THREE.Vector2(0.024, 0.178),
    new THREE.Vector2(0.038, 0.205),
    new THREE.Vector2(0.034, 0.232),
    new THREE.Vector2(0.014, 0.252),
    new THREE.Vector2(0.002, 0.265),
  ], 14));
  const bracketMountGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 0.055, 14));
  bracketMountGeo.rotateZ(Math.PI * 0.5);
  const bracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.16, 10));
  bracketArmGeo.rotateX(Math.PI * 0.5);
  const swagPinPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.030, 12));
  swagPinPlateGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cc = fgCurtainSpecs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: fgCurtainH,
      primaryColor: '#133a94',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.060,
      tieBack: true,
      fringe: false,
      withRod: false,
      anchor: 'center',
    });
    applyCustomFabricTex(curtain, velvetCurtainTex);
    curtain.position.set(cc.x, fgCurtainCenterY, fgCurtainZ);
    curtain.rotation.y = Math.PI;
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.42);

    // 统一单杆锚定拱柱内壁与石拱背面的鎏金挂杆、精致球形端头与回转托架（彻底告别双杆叠错与突兀悬伸）
    const rodY = fgCurtainCenterY + fgCurtainH * 0.5 + 0.02;
    const mountPlate = new THREE.Mesh(bracketMountGeo, mats.champagneGold);
    mountPlate.position.set(cc.pierX, rodY, fgCurtainZ + 0.02);
    const outerEndX = cc.x - cc.side * (cc.w * 0.5 + 0.04);
    const sideTieLen = Math.abs(cc.pierX - outerEndX);
    const sideTie = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, sideTieLen, 10)), mats.champagneGold);
    sideTie.rotation.z = Math.PI * 0.5;
    sideTie.position.set((cc.pierX + outerEndX) * 0.5, rodY, fgCurtainZ);
    const rodFinial = new THREE.Mesh(tieBossGeo, mats.champagneGold);
    rodFinial.scale.setScalar(0.86);
    rodFinial.position.set(outerEndX, rodY, fgCurtainZ);
    const rearArm = new THREE.Mesh(bracketArmGeo, mats.antiqueBrass);
    rearArm.position.set(cc.pierX, rodY, fgCurtainZ + 0.08);
    fgGroup.add(mountPlate, sideTie, rodFinial, rearArm);

    // 严格对齐束腰高度（fgWaistY）的鎏金绳环与 Lathe 编织丝穗（位于面向室内的 -Z 侧）
    const ring = new THREE.Mesh(tieRingGeo, mats.champagneGold);
    ring.rotation.x = Math.PI * 0.5;
    ring.scale.set(1.06, 0.50, 1.0);
    ring.position.set(cc.x, fgWaistY, fgCurtainZ - 0.04);
    const boss = new THREE.Mesh(tieBossGeo, mats.antiqueBrass);
    boss.position.set(cc.x + cc.side * 0.26, fgWaistY, fgCurtainZ - 0.07);
    const tassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tassel.position.set(cc.x + cc.side * 0.26, fgWaistY - 0.28, fgCurtainZ - 0.07);
    fgGroup.add(ring, boss, tassel);
  }

  // 上缘拱肩斜挂皇家蓝鎏金丝绒垂幔（移至拱内净面 z=3.84，按拱肩斜率反置 rotZ，配挂杆与双端鎏金墙花托座钉牢实心石拱）
  const swagBays = [
    { bayX: -11.15, offX: 2.98, w: 1.48, y: 6.36, slope: 0.52 },
    { bayX: 0.0, offX: 5.06, w: 1.72, y: 6.22, slope: 0.38 },
    { bayX: 11.15, offX: 2.98, w: 1.48, y: 6.36, slope: 0.52 },
  ];
  for (let b = 0; b < swagBays.length; b++) {
    const sb = swagBays[b];
    for (const side of [-1, 1]) {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: sb.w,
        height: 0.72,
        primaryColor: '#133a94',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.045,
        tieBack: false,
        fringe: false,
        withRod: true,
        anchor: 'center',
      });
      applyCustomFabricTex(swag, velvetCurtainTex);
      const sx = sb.bayX + side * sb.offX;
      const rotZ = -side * sb.slope;
      swag.position.set(sx, sb.y, fgCurtainZ);
      swag.rotation.order = 'ZYX';
      swag.rotation.set(0, Math.PI, rotZ);
      fgGroup.add(swag);
      registerFabric(swag, b * 1.7 + (side > 0 ? 0.65 : 0.0), 0.24);

      // 双端鎏金垂幔固定托座（直连实心前景石拱背面 z=3.92）
      const halfSpan = sb.w * 0.40;
      const topH = 0.36;
      [-1, 1].forEach((endS) => {
        const lx = endS * halfSpan;
        const ly = topH;
        const wx = sx + lx * Math.cos(rotZ) - ly * Math.sin(rotZ);
        const wy = sb.y + lx * Math.sin(rotZ) + ly * Math.cos(rotZ);
        const pinArm = new THREE.Mesh(bracketArmGeo, mats.antiqueBrass);
        pinArm.position.set(wx, wy, fgCurtainZ + 0.08);
        const pinPlate = new THREE.Mesh(swagPinPlateGeo, mats.champagneGold);
        pinPlate.position.set(wx, wy, fgCurtainZ + 0.12);
        const pinBoss = new THREE.Mesh(tieBossGeo, mats.champagneGold);
        pinBoss.scale.setScalar(0.68);
        pinBoss.position.set(wx, wy, fgCurtainZ - 0.01);
        fgGroup.add(pinArm, pinPlate, pinBoss);
      });
    }
  }

  // =========================================================================
  // 2. R3 中景宴会厅立面精修（单一彩窗石套与统一花园弧拱 + 前移避墙窗帘 + 高精皇家纹章挂毯）
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'dining_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 保留 dining.js createGothicWindow 单一精致哥特彩窗石套（已移除重复 winArch，消除双框叠模）
  //     可逆隐藏三扇高窗旧圆柱占位帘与悬空旧束带环，改换前移避墙避柱的皇家蓝丝绒长幔
  const highWindowXs = [-8.0, -3.7, 6.9];
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpDrapePos = new THREE.Vector3();
    let hiddenOldDrapes = 0;
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpDrapePos);
      if (tmpDrapePos.z < BACK_Z + 0.24 || tmpDrapePos.z > BACK_Z + 0.88) return;

      // 隐藏旧圆柱窗帘（height 3.8 / 3.4）
      if (gType === 'CylinderGeometry') {
        const h = p.height || 0;
        if (Math.abs(h - 3.8) <= 0.08 || Math.abs(h - 3.4) <= 0.08) {
          hideTemporarily(obj);
          hiddenOldDrapes++;
        }
        return;
      }

      // 隐藏旧悬空金色束带环（TorusGeometry radius=0.20, tube=0.038）
      if (
        gType === 'TorusGeometry' &&
        Math.abs((p.radius || 0) - 0.2) < 0.02 &&
        Math.abs((p.tube || 0) - 0.038) < 0.01 &&
        tmpDrapePos.y > 2.4 &&
        tmpDrapePos.y < 4.6
      ) {
        hideTemporarily(obj);
      }
    });

    if (hiddenOldDrapes > 0) {
      const winDrapeZ = BACK_Z + 0.66; // 前移避开后墙(-4.98)、护墙腰线(-4.78)及彩窗石套与窗台(-4.54)
      const winDrapeH = 7.46;
      const winDrapeCenterY = 3.78; // 顶缘 7.51（严密收于帘盒下），底缘 0.05（优雅垂地）
      const winWaistY = winDrapeCenterY - 0.12 * winDrapeH; // 精确束腰高度 2.885m

      const valanceFrontGeo = tracker.geo(new THREE.BoxGeometry(2.66, 0.2, 0.16));
      const valanceGoldGeo = tracker.geo(new THREE.BoxGeometry(2.70, 0.046, 0.20));
      const valanceReturnGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.2, 0.56));
      const winTieRingGeo = tracker.geo(new THREE.TorusGeometry(0.185, 0.018, 8, 18));

      for (let i = 0; i < highWindowXs.length; i++) {
        const wx = highWindowXs[i];
        // 顶部雕花鎏金帘盒及贴墙侧挡板（总宽 2.66m => 半宽 1.33 < 1.38，彻底避开全部壁柱！）
        const valance = new THREE.Mesh(valanceFrontGeo, mats.carvedStoneTrim);
        valance.position.set(wx, 7.62, winDrapeZ);
        const valGold = new THREE.Mesh(valanceGoldGeo, mats.champagneGold);
        valGold.position.set(wx, 7.51, winDrapeZ + 0.02);
        const retL = new THREE.Mesh(valanceReturnGeo, mats.carvedStoneTrim);
        retL.position.set(wx - 1.28, 7.62, BACK_Z + 0.42);
        const retR = new THREE.Mesh(valanceReturnGeo, mats.carvedStoneTrim);
        retR.position.set(wx + 1.28, 7.62, BACK_Z + 0.42);
        midFacadeGroup.add(valance, valGold, retL, retR);

        for (const side of [-1, 1]) {
          // 宽 0.56m 居中 wx ± 1.06 => 外缘 ±1.34 < 1.38（零穿壁柱 x=5.1/-1.9/-6.0）
          const cx = wx + side * 1.06;
          const wDrape = H.createDrapedFabricBanner(tracker, {
            style: 'curtain',
            width: 0.56,
            height: winDrapeH,
            primaryColor: '#133a94',
            accentColor: '#e8c776',
            emblem: 'none',
            pleats: 4,
            foldDepth: 0.065,
            tieBack: true,
            fringe: false,
            withRod: false,
            anchor: 'center',
          });
          applyCustomFabricTex(wDrape, velvetCurtainTex);
          wDrape.position.set(cx, winDrapeCenterY, winDrapeZ);
          midFacadeGroup.add(wDrape);
          registerFabric(wDrape, i * 1.4 + (side > 0 ? 0.6 : 0.0), 0.16);

          // 严格贴合新窗帘束腰（winWaistY = 2.885m）的鎏金束带环与 Lathe 编织丝穗
          const wRing = new THREE.Mesh(winTieRingGeo, mats.champagneGold);
          wRing.rotation.x = Math.PI * 0.5;
          wRing.scale.set(1.06, 0.44, 1.0);
          wRing.position.set(cx, winWaistY, winDrapeZ + 0.055);
          const wBoss = new THREE.Mesh(tieBossGeo, mats.antiqueBrass);
          wBoss.scale.setScalar(0.84);
          wBoss.position.set(cx + side * 0.21, winWaistY, winDrapeZ + 0.07);
          const wTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
          wTassel.scale.setScalar(0.84);
          wTassel.position.set(cx + side * 0.21, winWaistY - 0.23, winDrapeZ + 0.07);
          midFacadeGroup.add(wRing, wBoss, wTassel);
        }
      }
    }
  }

  // 2b. 正中玫瑰花园弧拱玻璃门由 dining.js 统一构建单一精雕石拱（彻底零叠框）
  // 2c. 8 根后墙壁柱与红木护墙板由 dining.js 真 3D 雕花完整呈现（已删除冗余壁柱肋条与护墙板白色贴片，彻底零 Z-fighting）
  const pilasterXs = [-13.6, -9.9, -6.0, -1.9, 1.9, 5.1, 8.8, 13.6];

  // 2d. 后墙顶檐下连续石雕齿饰（plaster 整石 PBR 微浮雕，InstancedMesh 单批次绘制）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.14, 0.2));
    const xs = [];
    for (let dx = -15.0; dx <= 15.0; dx += 0.54) {
      xs.push(dx);
    }
    const dentils = new THREE.InstancedMesh(dentilGeo, mats.carvedStoneTrim, xs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < xs.length; i++) {
      dummy.position.set(xs[i], HALL_H - 0.48, BACK_Z + 0.26);
      dummy.updateMatrix();
      dentils.setMatrixAt(i, dummy.matrix);
    }
    dentils.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentils);
  }

  // 2e. 维斯特利亚家族官方 GPT 皇家蓝鎏金纹章挂毯与礼仪吊旗（统一 H.createHeraldicBannerMesh：crest_vesteria_master & banner_vesteria_hallway）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'dining_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const heraldicBanners = [];
  const tapestrySpecs = [
    // 正中花园门牌匾上方（x=0, y=6.76, h=1.66 => 底缘 y=5.93，净高出拱顶 1.27m、净高出门牌 0.59m！1:1 搭载主纹章）
    {
      x: 0.0, y: 6.76, z: BACK_Z + 0.27, rotY: 0,
      textureKey: 'crest_vesteria_master', w: 1.72, h: 1.66, hemStyle: 'straight', withFringe: false,
      pleats: 3, fold: 0.045, phase: 0.4, draftScale: 0.24,
    },
    // 西端墙高区（避开起居室/长廊门扉与两幅侧墙油画，长轴挂旗搭载 banner_vesteria_hallway）
    {
      x: -HALL_W * 0.5 + 0.28, y: 6.18, z: -0.15, rotY: Math.PI * 0.5,
      textureKey: 'banner_vesteria_hallway', w: 1.48, h: 2.28, hemStyle: 'straight', withFringe: true,
      pleats: 3, fold: 0.055, phase: 2.4, draftScale: 0.28,
    },
    // 东端墙高区（厨房门上方，1:1 端庄呈现维斯特利亚家族主徽）
    {
      x: HALL_W * 0.5 - 0.28, y: 6.18, z: 0.3, rotY: -Math.PI * 0.5,
      textureKey: 'crest_vesteria_master', w: 1.80, h: 1.86, hemStyle: 'straight', withFringe: false,
      pleats: 3, fold: 0.05, phase: 3.1, draftScale: 0.28,
    },
    // 前景双联拱柱高处维斯特利亚皇家蓝仪仗燕尾吊旗（翻正 rotY: Math.PI 贴靠 z=3.86，托架向 +Z 严密插入拱肩石柱背面 z=3.95）
    {
      x: -6.72, y: 6.24, z: 3.86, rotY: Math.PI,
      textureKey: 'banner_vesteria_hallway', w: 0.72, h: 1.88, hemStyle: 'swallowtail', withFringe: true,
      pleats: 3, fold: 0.045, phase: 3.9, draftScale: 0.42,
    },
    {
      x: 6.72, y: 6.24, z: 3.86, rotY: Math.PI,
      textureKey: 'banner_vesteria_hallway', w: 0.72, h: 1.88, hemStyle: 'swallowtail', withFringe: true,
      pleats: 3, fold: 0.045, phase: 4.6, draftScale: 0.42,
    },
  ];

  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    let tap = null;
    if (typeof H.createHeraldicBannerMesh === 'function') {
      tap = H.createHeraldicBannerMesh(tracker, {
        textureKey: ts.textureKey,
        width: ts.w,
        height: ts.h,
        hemStyle: ts.hemStyle,
        pleats: ts.pleats,
        foldDepth: ts.fold,
        withRod: true,
        withFringe: ts.withFringe,
        withBrackets: true,
        goldColor: 0xe8c776,
        anchor: 'center',
      });
    } else {
      const hTex = typeof worldTex?.heraldryTexture === 'function'
        ? worldTex.heraldryTexture(ts.textureKey)
        : worldTex?.artTexture?.(ts.textureKey);
      tap = H.createDrapedFabricBanner(tracker, {
        style: ts.hemStyle === 'swallowtail' ? 'banner' : 'tapestry',
        width: ts.w,
        height: ts.h,
        primaryColor: '#1658eb',
        accentColor: '#e8c776',
        emblem: 'crystal',
        pleats: ts.pleats,
        foldDepth: ts.fold,
        swallowtail: ts.hemStyle === 'swallowtail',
        tieBack: false,
        fringe: ts.withFringe,
        withRod: true,
        anchor: 'center',
      });
      if (hTex) applyCustomFabricTex(tap, hTex);
    }
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    heraldicBanners.push(tap);
    registerFabric(tap, ts.phase, ts.draftScale);
  }

  // =========================================================================
  // 3. R4 地坪礼仪修饰（极薄齐平织金压边，已移除湿滑镜面叠片、平地压毯杆与方盒卡扣）+ 全覆盖精准接触阴影
  // =========================================================================
  const floorTrimGroup = new THREE.Group();
  floorTrimGroup.name = 'dining_near_floor_refinement';
  group.add(floorTrimGroup);

  // 3a. 绯红宴会大地毯（w=20.6, d=5.9, z=-0.35 => x∈[-10.3,+10.3], z∈[-3.30,+2.60], 顶面 y=0.010m）
  //     保留极薄齐平织金压边（顶面 y=0.012m，低于接触阴影 0.016-0.018m 与主角靴影 0.030m）
  const CARPET_W = 20.6;
  const CARPET_D = 5.9;
  const CARPET_Z = -0.35;
  const carpetEdgeXGeo = tracker.geo(new THREE.BoxGeometry(CARPET_W + 0.04, 0.004, 0.042));
  // 左右织金压边精准夹在南北压边内缘之间（长度 CARPET_D - 0.102），四角零共面重叠 Z-fighting
  const carpetEdgeZGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.004, CARPET_D - 0.102));

  for (const sz of [-1, 1]) {
    const bar = new THREE.Mesh(carpetEdgeXGeo, mats.champagneGold);
    bar.position.set(0, 0.010, CARPET_Z + sz * (CARPET_D * 0.5 - 0.03));
    floorTrimGroup.add(bar);
  }
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(carpetEdgeZGeo, mats.champagneGold);
    bar.position.set(sx * (CARPET_W * 0.5 - 0.03), 0.010, CARPET_Z);
    floorTrimGroup.add(bar);
  }

  // 3c. 全场景精准接触阴影（落于大地毯 y=0.010m 上方的桌椅双层接触 AO，彻底压实长桌腿与 12 把高背餐椅腿在红地毯上的接地感！）
  const TABLE_CX = 0.3;
  const TABLE_CZ = -1.10;
  const TABLE_D = 1.44;

  // 1) 中央大长餐桌整体底部软环境光遮蔽 + 8 根红木鎏金桌腿柔和双层接触 AO（近景清晰贴地、杜绝生硬黑圆斑）
  addContactShadow(TABLE_CX, TABLE_CZ, 13.85, 2.32, 0.40, { shape: 'rect', y: 0.014, color: 0x120912 });
  const legXs = [-5.8, -2.0, 2.0, 5.8];
  const legZs = [-TABLE_D * 0.38, TABLE_D * 0.38];
  for (let ix = 0; ix < legXs.length; ix++) {
    for (let iz = 0; iz < legZs.length; iz++) {
      const wx = TABLE_CX + legXs[ix];
      const wz = TABLE_CZ + legZs[iz];
      addContactShadow(wx, wz, 0.48, 0.48, 0.30, {
        shape: 'oval',
        y: 0.015,
        color: 0x140a14,
      });
      const legCore = addContactShadow(wx, wz, 0.24, 0.24, 0.44, {
        shape: 'oval',
        y: 0.0165,
        color: 0x0f0810,
      });
      legCore.renderOrder = 3;
    }
  }

  // 2) 全部 12 把贵族高背餐椅柔和双层接触阴影（精准同步校准后的椅位与四条车花椅腿世界偏移，柔和羽化无硬圈）
  const headChairXs = [-6.88, 7.48];
  for (let h = 0; h < headChairXs.length; h++) {
    const hcx = headChairXs[h];
    addContactShadow(hcx, TABLE_CZ, 0.96, 0.96, 0.36, { shape: 'rect', y: 0.015, color: 0x120912 });
    // 主椅旋转 ±90° 后 4 条腿世界偏移为 (±0.227, ±0.252)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lx = hcx + sx * 0.227;
        const lz = TABLE_CZ + sz * 0.252;
        addContactShadow(lx, lz, 0.30, 0.30, 0.26, { shape: 'oval', y: 0.0155, color: 0x140a14 });
        const footCore = addContactShadow(lx, lz, 0.19, 0.19, 0.42, { shape: 'oval', y: 0.0165, color: 0x0f0810 });
        footCore.renderOrder = 3;
      }
    }
  }
  const backChairXs = [-5.18, -4.16, -3.14, -2.12, -1.10, 1.46, 2.52, 3.58, 4.64, 5.70];
  const backChairZ = TABLE_CZ - 1.12;
  for (let i = 0; i < backChairXs.length; i++) {
    const bcx = backChairXs[i];
    addContactShadow(bcx, backChairZ, 0.78, 0.78, 0.34, { shape: 'rect', y: 0.015, color: 0x120912 });
    // 宾椅 4 条独立椅腿脚套偏移 (±0.210, ±0.193)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const footCore = addContactShadow(bcx + sx * 0.210, backChairZ + sz * 0.193, 0.22, 0.22, 0.40, {
          shape: 'oval',
          y: 0.0165,
          color: 0x0f0810,
        });
        footCore.renderOrder = 3;
      }
    }
  }

  // 3) 百年红木银器酒柜（x=10.6, z=-4.34）与 2 座鲜花白瓷壁龛
  addContactShadow(10.6, BACK_Z + 0.76, 3.12, 1.16, 0.48, { shape: 'rect', y: 0.012 });
  addContactShadow(-11.6, BACK_Z + 0.52, 1.42, 1.1, 0.44, { shape: 'rect', y: 0.012 });
  addContactShadow(HALL_W * 0.5 - 0.56, -2.4, 1.1, 1.42, 0.44, { shape: 'rect', y: 0.012 });

  // 4) 8 根后墙科林斯壁柱底座接触阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.36, 1.18, 1.04, 0.42, { shape: 'rect', y: 0.012 });
  }

  // 5) 4 扇雕花出口门扉门槛接地软影
  addContactShadow(-HALL_W * 0.5 + 0.42, 1.1, 0.72, 2.35, 0.36, { shape: 'rect', y: 0.012 });
  addContactShadow(-HALL_W * 0.5 + 0.42, -1.4, 0.72, 2.35, 0.36, { shape: 'rect', y: 0.012 });
  addContactShadow(0.0, BACK_Z + 0.35, 3.05, 0.85, 0.36, { shape: 'rect', y: 0.016 });
  addContactShadow(HALL_W * 0.5 - 0.42, 0.3, 0.72, 2.55, 0.36, { shape: 'rect', y: 0.012 });

  // 6) 前景拱廊双联石柱与端柱增强接触阴影
  const fgPierShadowXs = [-15.22, -6.72, 6.72, 15.22];
  for (let i = 0; i < fgPierShadowXs.length; i++) {
    addContactShadow(fgPierShadowXs[i], frontArchZ, 1.88, 1.28, 0.46, { shape: 'rect', y: 0.012 });
  }

  // 7) 绯红大地毯四边落地软影带与后墙踢脚线阴影带（让地毯与建筑墙脚厚重咬合地面）
  for (let i = 0; i < 4; i++) {
    const sx = -7.65 + i * 5.1;
    addContactShadow(sx, CARPET_Z - CARPET_D * 0.5 - 0.14, 5.4, 0.42, 0.3, { shape: 'rect', y: 0.01 });
    addContactShadow(sx, CARPET_Z + CARPET_D * 0.5 + 0.14, 5.4, 0.42, 0.3, { shape: 'rect', y: 0.01 });
    addContactShadow(sx * 1.45, BACK_Z + 0.32, 7.6, 0.38, 0.28, { shape: 'rect', y: 0.01 });
  }
  addContactShadow(-CARPET_W * 0.5 - 0.18, CARPET_Z, 0.48, CARPET_D + 0.3, 0.3, { shape: 'rect', y: 0.01 });
  addContactShadow(CARPET_W * 0.5 + 0.18, CARPET_Z, 0.48, CARPET_D + 0.3, 0.3, { shape: 'rect', y: 0.01 });

  // =========================================================================
  // 4. 实时帧循环（零 GC 室内暖气流丝绒垂幔与挂毯微摆）
  // =========================================================================
  const draftEnv = { windStrength: 0.2 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;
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
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    for (let i = 0; i < heraldicBanners.length; i++) {
      if (heraldicBanners[i] && typeof heraldicBanners[i].dispose === 'function') {
        heraldicBanners[i].dispose();
      }
    }
    heraldicBanners.length = 0;
    swayingFabrics.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
