/**
 * js/world3d/layers/water_class/near.js
 * Squad S6 近景框景与中景建筑精修层 — 圣阿斯拉 · 水系魔导教室（water_class）
 *
 * 严格零 import 约束：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R6）：
 * 1. R2 电影级前景水雾石拱框景（frontArchZ = 4.68 > walkBounds.maxZ + 0.5）：
 *    - 三跨连续斜角哥特石拱廊（H.createExtrudedGothicArch），中央净跨 10.6m 严密留空中央通行
 *      与 hero/near/props/far 四机位核心视野，双联石柱与冬日冰藤/银紫藤垂落（严禁亮粉）
 *      及海蓝金边束腰帷幕吃足 HD-2D 移轴虚化景深。
 * 2. R3 中景阶梯讲堂立面解积木化：
 *    - 6 扇哥特高窗覆建真斜角尖拱石框与四叶草窗肋、雕花 PBR 大理石窗台与石托架；
 *    - 8 根建筑壁柱增补大理石台脚、竖向细哥特石肋、水纹金环柱头与顶檐齿饰（plaster/marble 整石微颗粒 PBR）；
 *    - 阶梯讲台前沿增建青铜水纹矮护栏、大理石踏步收边与导水渠矮护墙浮雕板；
 *    - 墙面空段与廊柱悬挂圣阿斯拉水系海蓝银纹垂旗（H.createDrapedFabricBanner）。
 * 3. R4 地坪水镜与全员接触阴影扎根：
 *    - 3 处有机轮廓高光清漆水系法阵镜面水洼（H.createWetPuddleMirror，持续微涟漪）；
 *    - 全场柱脚、讲台水池、控制台、音叉台、诺艾儿课桌、图书馆门柱/书柜、导水渠、
 *      三层阶梯课桌与前景拱柱下方精确铺设 H.createContactShadowDecal，彻底消除悬浮感。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'water_class_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16,
    maxX: 16,
    minZ: -2.4,
    maxZ: 2.25,
  };
  // 严格位于 walkBounds.maxZ + 0.5 之外，并稳落于 mainFloor (z <= 9.0) 之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.25) + 1.88, 4.68);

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

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.32, bumpScale = 0.018) {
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
      sm.normalScale = new THREE.Vector2(isMarble ? 0.26 : 0.32, isMarble ? 0.26 : 0.32);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.016;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.64 : 0.74;
    sm.needsUpdate = true;
    return arch;
  }

  // =========================================================================
  // 共享 PBR 纯净整石与雪瓷大理石微颗粒材质库（全部纳入 tracker 管理）
  // =========================================================================
  const mats = {
    carvedStoneRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3edf9,
      ...makeStoneSurface('plaster', 1, 1, 0.32, 0.018),
      roughness: 0.72,
      metalness: 0.06,
    })),
    carvedStoneTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd1dfef,
      ...makeStoneSurface('plaster', 1, 1, 0.34, 0.020),
      roughness: 0.68,
      metalness: 0.08,
    })),
    carvedStoneFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f4,
      ...makeStoneSurface('plaster', 12, 1, 0.30, 0.018),
      roughness: 0.74,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      ...makeStoneSurface('marble', 1, 1, 0.26, 0.016),
      roughness: 0.26,
      metalness: 0.07,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce7f5,
      ...makeStoneSurface('marble', 1, 1, 0.28, 0.018),
      roughness: 0.34,
      metalness: 0.08,
    })),
    lapisInlay: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x164482,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.16,
      roughness: 0.22,
      metalness: 0.18,
      clearcoat: 0.78,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xead086,
      roughness: 0.24,
      metalness: 0.9,
    })),
    carvedBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9c7b46,
      roughness: 0.34,
      metalness: 0.84,
    })),
    walnutRail: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3c24,
      roughness: 0.56,
      metalness: 0.06,
      envMapIntensity: 0.35,
    })),
    walnutRailDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x412817,
      roughness: 0.60,
      metalness: 0.06,
      envMapIntensity: 0.32,
    })),
    aquaCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbbe8ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.42,
      roughness: 0.1,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
  };

  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  const swayingVines = [];
  function registerVine(handle, phase) {
    if (handle && typeof handle.update === 'function') {
      swayingVines.push({ handle, phase });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.4, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0f1a2d } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级前景水雾石拱框景（frontArchZ = 4.68）
  //    三跨净宽各 10.6m，双联石柱中心落于 x = ±5.82 与 ±17.46：
  //    - hero 机位（camX=0）在 z=4.68 可见半宽 ±5.72m，±5.82 石柱与垂藤紧贴左右画框外沿；
  //    - near / props 机位视锥在 z=4.68 落于 x ∈ [-1.7, +2.8]，与石柱保持 3m+ 充裕净空！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'water_class_near_fg_arcade';
  group.add(fgGroup);

  const frontArchSpans = [
    { x: -11.64, width: 10.6 },
    { x: 0.0, width: 10.6 },
    { x: 11.64, width: 10.6 },
  ];

  for (let i = 0; i < frontArchSpans.length; i++) {
    const sp = frontArchSpans[i];
    const arch = refineArchStone(H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 8.65,
      frameWidth: 0.52,
      depth: 0.54,
      springRatio: 0.62,
      color: 0xe3edf9,
      accentColor: 0xe6c87a,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    }), 'plaster');
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联拱柱接缝精雕：雕花水纹石柱底座、青金石水纹腰带、香槟金柱头、实心拱肩石壁与晶蓝拱肩嵌石
  const coupledPierXs = [-17.46, -5.82, 5.82, 17.46];
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.34, 0.88));
  const pierPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.52, 0.78));
  const pierLapisBandGeo = tracker.geo(new THREE.BoxGeometry(1.3, 0.14, 0.82));
  const pierFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 4.78, 10));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.28, 0.86));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.52, 0.075, 0.92));
  const pierGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  // 紧贴双联拱外弧曲线的实心雪瓷拱肩实体（严守拱洞净宽零侵占，稳固承托拱肩嵌石与前景吊旗托臂！）
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-0.44, 5.45);
  spandrelShape.quadraticCurveTo(-0.56, 7.25, -2.55, 8.65);
  spandrelShape.lineTo(2.55, 8.65);
  spandrelShape.quadraticCurveTo(0.56, 7.25, 0.44, 5.45);
  spandrelShape.closePath();
  const spandrelWallGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShape, {
    depth: 0.54,
    bevelEnabled: false,
    curveSegments: 16,
  }));
  spandrelWallGeo.translate(0, 0, -0.27);

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const base = new THREE.Mesh(pierBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.17, frontArchZ);
    const plinth = new THREE.Mesh(pierPlinthGeo, mats.marbleRelief);
    plinth.position.set(px, 0.58, frontArchZ);
    const lapisBand = new THREE.Mesh(pierLapisBandGeo, mats.lapisInlay);
    lapisBand.position.set(px, 0.72, frontArchZ);

    const fluteL = new THREE.Mesh(pierFluteGeo, mats.marbleRelief);
    fluteL.position.set(px - 0.16, 3.16, frontArchZ - 0.28);
    const fluteR = new THREE.Mesh(pierFluteGeo, mats.marbleRelief);
    fluteR.position.set(px + 0.16, 3.16, frontArchZ - 0.28);

    const cap = new THREE.Mesh(pierCapGeo, mats.carvedStoneTrim);
    cap.position.set(px, 5.42, frontArchZ);
    const goldBand = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 5.58, frontArchZ);
    const crystalGem = new THREE.Mesh(pierGemGeo, mats.aquaCrystal);
    crystalGem.scale.set(0.8, 1.45, 0.45);
    crystalGem.position.set(px, 7.62, frontArchZ + 0.36);

    fgGroup.add(base, plinth, lapisBand, fluteL, fluteR, cap, goldBand, crystalGem);
    if (Math.abs(px) < 10.0) {
      const spandrelWall = new THREE.Mesh(spandrelWallGeo, mats.carvedStoneTrim);
      spandrelWall.position.set(px, 0, frontArchZ);
      fgGroup.add(spandrelWall);
    }
  }

  // 前景顶部连续哥特拱肩檐口横梁，稳固衔接琉璃穹顶前缘
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.8, 1.05, 0.72)), mats.carvedStoneFrieze);
  fgFrieze.position.set(0, 9.16, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.9, 0.075, 0.78)), mats.champagneGold);
  fgGoldLine.position.set(0, 8.63, frontArchZ);
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.0, 0.2, 0.86)), mats.carvedStoneTrim);
  fgCornice.position.set(0, 9.68, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgCornice);

  // 前景拱柱内侧海蓝金边丝绒束腰帷幕（宽度严控 0.76m，内缘 ±4.84；去悬挑长杆改雕花雪瓷窗幔盒，束腰紧贴折褶）
  const fgCurtains = [
    { x: -16.88, side: -1, phase: 0.4 },
    { x: -6.42, side: 1, phase: 1.2 },
    { x: -5.22, side: -1, phase: 2.0 },
    { x: 5.22, side: 1, phase: 2.8 },
    { x: 6.42, side: -1, phase: 3.6 },
    { x: 16.88, side: 1, phase: 4.4 },
  ];
  const pelmetBoxGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.16, 0.28));
  const pelmetGoldGeo = tracker.geo(new THREE.BoxGeometry(0.90, 0.032, 0.30));
  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.242, 0.017, 8, 20));
  const tieKnotGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 8));
  const tieCordGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.095, 6));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.17, 10));
  const fgCurtainZ = frontArchZ - 0.46;

  for (let i = 0; i < fgCurtains.length; i++) {
    const fc = fgCurtains[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.76,
      height: 5.1,
      primaryColor: '#124aa8',
      accentColor: '#e6c87a',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.12,
      tieBack: true,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    curtain.position.set(fc.x, 2.88, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, fc.phase, 0.65);

    // 锚入拱柱侧壁的雪瓷金边窗幔盒（取代悬空长枪杆）
    const pelmet = new THREE.Mesh(pelmetBoxGeo, mats.marbleRelief);
    pelmet.position.set(fc.x + fc.side * 0.06, 5.44, fgCurtainZ + 0.08);
    const pelmetTrim = new THREE.Mesh(pelmetGoldGeo, mats.champagneGold);
    pelmetTrim.position.set(fc.x + fc.side * 0.06, 5.36, fgCurtainZ + 0.08);

    // 紧贴丝绒束腰折褶的编金束带 + 结珠 + 垂绳 + 流苏（零悬空分离）
    const waistY = 2.268;
    const waistZ = fgCurtainZ + 0.055;
    const tie = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.02, 0.42, 1.0);
    tie.position.set(fc.x, waistY, waistZ);

    const knotX = fc.x - fc.side * 0.244;
    const knot = new THREE.Mesh(tieKnotGeo, mats.champagneGold);
    knot.position.set(knotX, waistY, waistZ);
    const cord = new THREE.Mesh(tieCordGeo, mats.champagneGold);
    cord.position.set(knotX, waistY - 0.06, waistZ);
    const tassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tassel.position.set(knotX, waistY - 0.18, waistZ);

    fgGroup.add(pelmet, pelmetTrim, tie, knot, cord, tassel);
  }

  // R2 左右上沿垂落冬日藤蔓（严守冬日雪瓷配色：ivy / wisteria 冷调冰绿与霜白蓝紫，严禁亮粉！）
  const fgVineSpecs = [
    { x: -5.18, y: 7.45, z: frontArchZ - 0.24, w: 1.25, h: 1.95, style: 'ivy', col: 0xcbe8e2, seed: 11, phase: 0.3 },
    { x: -4.42, y: 7.82, z: frontArchZ - 0.2, w: 1.05, h: 1.55, style: 'wisteria', col: 0xdceaff, seed: 19, phase: 1.1 },
    { x: 4.42, y: 7.82, z: frontArchZ - 0.2, w: 1.05, h: 1.55, style: 'wisteria', col: 0xdceaff, seed: 29, phase: 2.1 },
    { x: 5.18, y: 7.45, z: frontArchZ - 0.24, w: 1.25, h: 1.95, style: 'ivy', col: 0xcbe8e2, seed: 37, phase: 3.0 },
    { x: -7.15, y: 7.6, z: frontArchZ - 0.22, w: 1.2, h: 1.85, style: 'ivy', col: 0xcbe8e2, seed: 47, phase: 3.9 },
    { x: 7.15, y: 7.6, z: frontArchZ - 0.22, w: 1.2, h: 1.85, style: 'ivy', col: 0xcbe8e2, seed: 59, phase: 4.7 },
    { x: -16.65, y: 7.45, z: frontArchZ - 0.22, w: 1.3, h: 1.95, style: 'wisteria', col: 0xdceaff, seed: 71, phase: 5.2 },
    { x: 16.65, y: 7.45, z: frontArchZ - 0.22, w: 1.3, h: 1.95, style: 'wisteria', col: 0xdceaff, seed: 83, phase: 5.9 },
  ];
  for (let i = 0; i < fgVineSpecs.length; i++) {
    const vs = fgVineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vs.style,
      width: vs.w,
      height: vs.h,
      depth: 0.42,
      layers: isSoftware ? 4 : 5,
      color: vs.col,
      swayAmp: 0.042,
      withShadow: false,
      seed: vs.seed,
    });
    vine.position.set(vs.x, vs.y, vs.z);
    fgGroup.add(vine);
    registerVine(vine, vs.phase);
  }

  // 前景石柱脚轻柔水雾晕精灵（呼应水系魔导教室的清润雾气层次）
  const fgMistSprites = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  [-5.82, 5.82].forEach((mx, idx) => {
    const mMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbbe8ff,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mMat);
    sp.position.set(mx, 0.72, frontArchZ - 0.18);
    sp.scale.set(2.8, 1.55, 1);
    fgGroup.add(sp);
    fgMistSprites.push({ mat: mMat, sprite: sp, baseX: mx, phase: idx * 2.4 });
  });

  // =========================================================================
  // 2. R3 中景阶梯讲堂立面解积木化：哥特尖拱窗肋、壁柱线脚、檐口齿饰、阶梯青铜护栏
  // =========================================================================
  const facadeGroup = new THREE.Group();
  facadeGroup.name = 'water_class_near_mid_facade';
  group.add(facadeGroup);

  // 2a. 6 扇后墙高窗坐标索引（窗框与窗台已由 H.createGothicWindow 单一精工完成，绝不重复叠框）
  const backWindowXs = [-21.2, -13.2, -8.4, 8.4, 13.2, 21.2];

  // 2b. 后墙顶檐下方哥特石雕齿饰（InstancedMesh 高效单批次渲染，严密避开 6 扇高窗拱顶与中央玫瑰拱）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentilXs = [];
    for (let dx = -25.4; dx <= 25.41; dx += 0.64) {
      if (Math.abs(dx) < 5.75) continue; // 避开中央玫瑰尖拱
      let hitsWindow = false;
      for (let w = 0; w < backWindowXs.length; w++) {
        if (Math.abs(dx - backWindowXs[w]) < 1.62) {
          hitsWindow = true;
          break;
        }
      }
      if (!hitsWindow) dentilXs.push(dx);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.carvedStoneTrim, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 8.43, -10.22);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    facadeGroup.add(dentilInst);
  }

  // 2c. 黑板两侧雪瓷雕花附柱（柱身直落至 y = 1.58 后墙雪瓷腰线雕花石托架，彻底消除半空悬浮柱）
  const bbRibGeo = tracker.geo(new THREE.CylinderGeometry(0.082, 0.096, 5.16, 12));
  const bbCapGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.20, 0.30));
  const bbPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.18, 0.34));
  const bbCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.32, 0.28));
  const bbRingGeo = tracker.geo(new THREE.TorusGeometry(0.105, 0.018, 6, 16));
  [-4.66, 4.66].forEach((bx) => {
    const col = new THREE.Mesh(bbRibGeo, mats.marbleRelief);
    col.position.set(bx, 4.24, -10.30);
    const capT = new THREE.Mesh(bbCapGeo, mats.carvedStoneTrim);
    capT.position.set(bx, 6.84, -10.30);
    const capB = new THREE.Mesh(bbPlinthGeo, mats.marblePlinth);
    capB.position.set(bx, 1.67, -10.30);
    const corbel = new THREE.Mesh(bbCorbelGeo, mats.carvedStoneTrim);
    corbel.position.set(bx, 1.44, -10.34);
    const gRingT = new THREE.Mesh(bbRingGeo, mats.champagneGold);
    gRingT.rotation.x = Math.PI * 0.5;
    gRingT.position.set(bx, 6.68, -10.30);
    const gRingB = new THREE.Mesh(bbRingGeo, mats.champagneGold);
    gRingB.rotation.x = Math.PI * 0.5;
    gRingB.position.set(bx, 1.80, -10.30);
    facadeGroup.add(col, capT, capB, corbel, gRingT, gRingB);
  });

  // 2d. 全部 8 根雪瓷主壁柱增补大理石台脚线脚、腰饰环与石雕托架（移除冗余竹笼肋与 y=4.55 切穿壁灯金环）
  const allPilasters = [
    { x: -16.4, z: -10.2, rotY: 0 },
    { x: -5.4, z: -10.2, rotY: 0 },
    { x: 5.4, z: -10.2, rotY: 0 },
    { x: 16.4, z: -10.2, rotY: 0 },
    { x: -17.2, z: -4.4, rotY: Math.PI * 0.5 },
    { x: 17.2, z: -4.4, rotY: -Math.PI * 0.5 },
    { x: -17.2, z: 2.8, rotY: Math.PI * 0.5 },
    { x: 17.2, z: 2.8, rotY: -Math.PI * 0.5 },
  ];
  const pilCollarGeo = tracker.geo(new THREE.BoxGeometry(1.22, 0.18, 1.22));
  const pilBandGeo = tracker.geo(new THREE.TorusGeometry(0.41, 0.036, 8, 20));
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.34, 0.72));

  for (let i = 0; i < allPilasters.length; i++) {
    const p = allPilasters[i];
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, p.z);
    pg.rotation.y = p.rotY;

    const collar = new THREE.Mesh(pilCollarGeo, mats.marblePlinth);
    collar.position.y = 0.09;
    const upperCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.1, 1.12)), mats.carvedStoneTrim);
    upperCollar.position.y = 0.68;

    const lapisRing = new THREE.Mesh(pilBandGeo, mats.lapisInlay);
    lapisRing.rotation.x = Math.PI * 0.5;
    lapisRing.position.y = 1.44;

    const corbel = new THREE.Mesh(pilCorbelGeo, mats.carvedStoneTrim);
    corbel.position.set(0, 8.92, 0.06);

    pg.add(collar, upperCollar, lapisRing, corbel);
    facadeGroup.add(pg);
  }

  // 2e. 左右对称八字阶梯前沿：典雅胡桃木框 + 黄铜水波圆环学院护栏（右侧补齐于阶梯与星穹图书馆拱门右缘之间，100% 保持拱门畅通）
  const newelWoodGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.84, 0.11));
  const newelCapGeo = tracker.geo(new THREE.BoxGeometry(0.145, 0.055, 0.145));
  const newelFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.064, 0));
  const railSpindleGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.56, 7));
  const railBrassRingGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.015, 7, 18));
  const railBrassInnerGeo = tracker.geo(new THREE.TorusGeometry(0.055, 0.010, 6, 14));

  function buildWoodBrassRingBalustrade(x0, z0, x1, z1, nameTag) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.3) return;
    const midX = (x0 + x1) * 0.5;
    const midZ = (z0 + z1) * 0.5;
    const rotY = Math.atan2(-dz, dx);

    const rg = new THREE.Group();
    rg.name = nameTag;
    rg.position.set(midX, 0, midZ);
    rg.rotation.y = rotY;

    // 底部胡桃木踢脚托梁 + 顶扶手厚木框 + 香槟金顶压条
    const botBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.10, 0.11)), mats.walnutRailDark);
    botBeam.position.set(0, 0.09, 0);
    const midLowerBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.045, 0.085)), mats.walnutRail);
    midLowerBar.position.set(0, 0.18, 0);
    const topWoodRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.06, 0.072, 0.125)), mats.walnutRail);
    topWoodRail.position.set(0, 0.80, 0);
    const topGoldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.04, 0.020, 0.088)), mats.champagneGold);
    topGoldStrip.position.set(0, 0.844, 0);
    rg.add(botBeam, midLowerBar, topWoodRail, topGoldStrip);

    // 端头与中段胡桃木方立柱 + 鎏金晶尖顶饰
    const halfL = len * 0.5;
    const postXs = len > 3.2 ? [-halfL, 0, halfL] : [-halfL, halfL];
    for (let k = 0; k < postXs.length; k++) {
      const px = postXs[k];
      const post = new THREE.Mesh(newelWoodGeo, mats.walnutRailDark);
      post.position.set(px, 0.42, 0);
      const cap = new THREE.Mesh(newelCapGeo, mats.walnutRail);
      cap.position.set(px, 0.855, 0);
      const fin = new THREE.Mesh(newelFinialGeo, mats.champagneGold);
      fin.scale.set(0.85, 1.32, 0.85);
      fin.position.set(px, 0.945, 0);
      rg.add(post, cap, fin);
    }

    // 栏框内对称排布黄铜水波同心圆环 + 竖棂
    const slotSpacing = 0.46;
    const slots = Math.max(2, Math.floor((len - 0.36) / slotSpacing));
    for (let i = 0; i < slots; i++) {
      const u = (i + 0.5) / slots;
      const sx = -halfL + 0.18 + u * (len - 0.36);
      if (len > 3.2 && Math.abs(sx) < 0.20) continue;
      const spindle = new THREE.Mesh(railSpindleGeo, mats.carvedBronze);
      spindle.position.set(sx, 0.48, 0);
      const outerRing = new THREE.Mesh(railBrassRingGeo, mats.champagneGold);
      outerRing.position.set(sx, 0.49, 0);
      const innerRing = new THREE.Mesh(railBrassInnerGeo, mats.champagneGold);
      innerRing.position.set(sx, 0.49, 0);
      rg.add(spindle, outerRing, innerRing);
    }

    // 护栏底部接触阴影
    rg.add(H.createContactShadowDecal(tracker, { w: len + 0.24, d: 0.42, opacity: 0.34, y: 0.008, shape: 'rect' }));
    facadeGroup.add(rg);
  }

  // 左翼对称木框黄铜圆环护栏（左翼八字阶梯内前斜缘 + 西侧走道护栏，严格远离左前画架与诺艾儿桌）
  buildWoodBrassRingBalustrade(-6.58, -6.22, -9.64, -3.40, 'water_class_balustrade_left_main');
  buildWoodBrassRingBalustrade(-11.45, -3.52, -15.10, -3.52, 'water_class_balustrade_left_wing');

  // 右翼对称木框黄铜圆环护栏（右拱缘起点退至 (9.32,-3.72)，与星穹图书馆拱门及明渠矮护墙双侧留足净距零穿模）
  buildWoodBrassRingBalustrade(9.46, -6.38, 12.60, -3.72, 'water_class_balustrade_right_main');
  buildWoodBrassRingBalustrade(9.32, -3.72, 9.46, -6.38, 'water_class_balustrade_right_arch_edge');

  // 右侧下沉明渠后方矮护墙立面大理石水纹浮雕框与青铜玫瑰钉（严格避让 x=11.25 / 14.05 两座狮首吐水口与图书馆拱门）
  const parapetPanelXs = [9.98, 12.65, 15.32];
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.06, 0.032, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < parapetPanelXs.length; i++) {
    const px = parapetPanelXs[i];
    const pFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.64, 0.045)), mats.marblePlinth);
    pFrame.position.set(px, 0.60, -3.285);
    const pSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.48, 0.056)), mats.marbleRelief);
    pSlab.position.set(px, 0.60, -3.278);
    const pRos = new THREE.Mesh(rosetteGeo, mats.champagneGold);
    pRos.position.set(px, 0.60, -3.246);
    facadeGroup.add(pFrame, pSlab, pRos);
  }

  // =========================================================================
  // 3. R6 圣阿斯拉水系与校徽 GPT 纹章挂旗（H.createHeraldicBannerMesh · banner_asra_water + banner_asra_grand）
  //    严格遵循 1:2 / 2:3 原始比例零拉伸，全员避让高窗、壁柱与壁灯（零穿模净距 >= 0.25m）
  // =========================================================================
  const bannerGroup = new THREE.Group();
  bannerGroup.name = 'water_class_near_banners';
  group.add(bannerGroup);

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  const bannerSpecs = [
    // 后墙外侧空段（x=±18.75 远离 ±16.40 壁柱）+ 后墙内侧挂旗精确收束至 w=0.64, h=1.28, x=±6.28 彻底脱离大窗框与主柱
    { x: -18.75, y: 5.55, z: -10.48, rotY: 0, key: 'banner_asra_water', w: 1.08, h: 2.16, hem: 'swallowtail', pleats: 3, fold: 0.060, phase: 0.4, draft: 0.62 },
    { x:  -6.28, y: 5.65, z: -10.48, rotY: 0, key: 'banner_asra_water', w: 0.64, h: 1.28, hem: 'swallowtail', pleats: 3, fold: 0.048, phase: 1.4, draft: 0.62 },
    { x:   6.28, y: 5.65, z: -10.48, rotY: 0, key: 'banner_asra_grand', w: 0.64, h: 1.28, hem: 'straight',    pleats: 3, fold: 0.048, phase: 2.4, draft: 0.62 },
    { x:  18.75, y: 5.55, z: -10.48, rotY: 0, key: 'banner_asra_grand', w: 1.28, h: 1.92, hem: 'straight',    pleats: 3, fold: 0.060, phase: 3.4, draft: 0.62 },
    // 左右侧墙中后段空石壁（z = -7.2, x = ±16.58，彻底脱离 z=-4.4 束柱 13.5cm 穿插）
    { x: -16.58, y: 5.05, z: -7.2, rotY: Math.PI * 0.5,  key: 'banner_asra_grand', w: 1.28, h: 1.92, hem: 'straight',    pleats: 4, fold: 0.064, phase: 0.9, draft: 0.45 },
    { x:  16.58, y: 5.05, z: -7.2, rotY: -Math.PI * 0.5, key: 'banner_asra_water', w: 1.08, h: 2.16, hem: 'swallowtail', pleats: 4, fold: 0.064, phase: 2.9, draft: 0.45 },
    // 前景双联石柱高处学院水系与总院纹章吊旗（rotY = Math.PI 翻正托臂指向 +Z 拱背，z = frontArchZ - 0.39 牢锚入拱背）
    { x: -5.82, y: 6.65, z: frontArchZ - 0.39, rotY: Math.PI, key: 'banner_asra_water', w: 0.76, h: 1.52, hem: 'swallowtail', pleats: 3, fold: 0.054, phase: 1.8, draft: 0.62 },
    { x:  5.82, y: 6.65, z: frontArchZ - 0.39, rotY: Math.PI, key: 'banner_asra_grand', w: 0.88, h: 1.32, hem: 'straight',    pleats: 3, fold: 0.054, phase: 3.8, draft: 0.62 },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const bn = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: bs.hem,
          pleats: bs.pleats,
          foldDepth: bs.fold,
          withRod: true,
          withFringe: true,
          withBrackets: true,
          goldColor: 0xdab45c,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#1658eb',
          accentColor: '#d8f2ff',
          emblem: 'crystal',
          pleats: bs.pleats,
          foldDepth: bs.fold,
          swallowtail: bs.hem === 'swallowtail',
          tieBack: false,
          fringe: true,
          withRod: true,
          anchor: 'center',
        });
    bn.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) bn.rotation.y = bs.rotY;
    bannerGroup.add(bn);
    registerFabric(bn, bs.phase, bs.draft);
  }

  // =========================================================================
  // 4. R4 导水渠石沿微湿水镜（默认晴天严格隐藏防走道漏水油膜，仅雨湿态轻显）与黄铜水系法阵地环镶边
  // =========================================================================
  const puddles = [];
  const puddleSpecs = [
    // 东侧导水渠双狮首石沿外缘：默认晴天 visible = false，仅雨天湿态 rainIntensity >= 0.05 柔弱淡入
    { x: 11.8, z: -2.30, rx: 0.86, rz: 0.24, color: 0x86ccf7, opacity: 0.24, y: 0.008, seed: 37 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const pd = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: ps.y,
    });
    let dampRimMat = null;
    for (let c = 0; c < pd.children.length; c++) {
      const ch = pd.children[c];
      if (ch && ch.isMesh && ch.material && ch.material !== pd.material && ch.position && ch.position.y < ps.y) {
        dampRimMat = ch.material;
        dampRimMat.opacity = 0;
        break;
      }
    }
    pd.position.set(ps.x, 0, ps.z);
    pd.visible = false;
    if (pd.material) pd.material.opacity = 0;
    group.add(pd);
    puddles.push({ puddle: pd, dampRimMat, baseOp: ps.opacity });
  }

  // （中央演示水池外环已由 water_class.js 升级为真正下沉式雪瓷大理石 + 香槟金镶边 3A 环形明渠，彻底移除旧 floorCompassRing 防重影）

  // =========================================================================
  // 5. R4 全员精确接触阴影扎根（H.createContactShadowDecal）— 彻底告别任何悬浮感
  // =========================================================================

  // 5a. 全部 8 根结构雪瓷壁柱底座接触阴影
  for (let i = 0; i < allPilasters.length; i++) {
    const p = allPilasters[i];
    addContactShadow(p.x, p.z, 1.66, 1.66, 0.44, { shape: 'rect', y: 0.009 });
  }

  // 5b. 中央下沉环形明渠与演示池台基、黑板法阵控制台、安娜音叉台、诺艾儿课桌
  addContactShadow(0.0, -3.65, 4.72, 4.72, 0.46, { shape: 'oval', y: 0.008 });
  addContactShadow(-3.2, -2.98, 1.46, 1.46, 0.48, { shape: 'oval', y: 0.009 });
  addContactShadow(3.4, -2.96, 1.38, 1.38, 0.46, { shape: 'oval', y: 0.009 });
  addContactShadow(-10.15, -2.72, 2.28, 1.38, 0.44, { shape: 'rect', y: 0.009, rotY: 0.14 });

  // 5c. 星穹图书馆通廊哥特拱柱与台阶接触阴影（同步 x = 7.25）
  addContactShadow(7.25 - 1.42, -3.25, 0.96, 1.15, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(7.25 + 1.42, -3.25, 0.96, 1.15, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(7.25, -3.02, 2.96, 1.05, 0.34, { shape: 'rect', y: 0.007 });

  // 5d. 右侧前景下沉明渠与矮护墙、两侧木门门槛（z=0.30）及右侧寒霜冰晶簇（16.05, -1.68 / 1.76）
  addContactShadow(12.75, -2.84, 7.35, 1.42, 0.40, { shape: 'rect', y: 0.008 });
  addContactShadow(-16.55, 0.30, 1.15, 3.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(16.55, 0.30, 1.15, 3.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(16.05, -1.68, 1.04, 1.04, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(16.05, 1.76, 1.04, 1.04, 0.42, { shape: 'oval', y: 0.009 });

  // 5e. （左右两翼八字阶梯看台、全部 12 张课桌与 24 把立体靠背椅已在 water_class.js 内部精准内嵌本地接触阴影，零错位！）

  // 5f. 前景拱廊双联石柱加强接触阴影
  for (let i = 0; i < coupledPierXs.length; i++) {
    addContactShadow(coupledPierXs[i], frontArchZ, 1.92, 1.32, 0.44, { shape: 'rect', y: 0.009 });
  }

  // 5g. 彻底移除主角默认出生位正后方的中央放射轮盘投地光斑（hasRose: true）；仅在左右远侧窗前保留极淡克制蓝紫彩窗微影（opacity <= 0.09），彻底消除干燥木地板油腻泛白反光
  const stainedCaustics = [];
  if (typeof H.createStainedGlassCaustics === 'function') {
    const causticDefs = [
      { x: -12.6, z: -1.65, w: 5.4, l: 2.8, skewX: 0.18, opacity: 0.085, winCount: 2, hasRose: false },
      { x: 12.6,  z: -1.65, w: 5.4, l: 2.8, skewX: -0.18, opacity: 0.085, winCount: 2, hasRose: false },
    ];
    for (let i = 0; i < causticDefs.length; i++) {
      const cd = causticDefs[i];
      const pool = H.createStainedGlassCaustics(tracker, {
        palette: 'cathedral_violet',
        width: cd.w,
        length: cd.l,
        skewX: cd.skewX,
        opacity: cd.opacity,
        windowCount: cd.winCount,
        hasRoseCenter: false,
        elevation: 0.015,
      });
      pool.position.set(cd.x, 0, cd.z);
      group.add(pool);
      stainedCaustics.push(pool);
    }
  }

  // =========================================================================
  // 帧更新：零 GC 布料微摆、前景冰藤轻摇、水镜涟漪、彩窗光斑与水雾呼吸
  // =========================================================================
  const draftEnv = { windStrength: 0.25 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const t = typeof elapsed === 'number' ? elapsed : 0;
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const baseDraft = 0.16 + rawWind * 0.36;

    // 软渲染分帧更新垂幔顶点，首帧全量同步确保静帧截图垂褶舒展
    const nFab = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < nFab; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(t + item.phase, draftEnv);
    }

    for (let i = 0; i < swayingVines.length; i++) {
      const v = swayingVines[i];
      v.handle.update(t + v.phase, e);
    }

    const rain = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;
    const weatherStr = String(e.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.46) : 0;

    for (let i = 0; i < puddles.length; i++) {
      const pe = puddles[i];
      pe.puddle.visible = isWet;
      if (isWet) {
        pe.puddle.update(t + i * 0.65, e);
        if (pe.puddle.material) {
          pe.puddle.material.opacity = Math.min(0.24, pe.baseOp * wetBlend);
        }
        if (pe.dampRimMat) {
          pe.dampRimMat.opacity *= wetBlend;
        }
      } else {
        if (pe.puddle.material) pe.puddle.material.opacity = 0;
        if (pe.dampRimMat) pe.dampRimMat.opacity = 0;
      }
    }

    for (let i = 0; i < stainedCaustics.length; i++) {
      stainedCaustics[i].update(t, e);
    }

    const mistLv = 0.13 + (e.fogDensity || 0) * 0.14 + (e.nightFactor || 0) * 0.06;
    for (let i = 0; i < fgMistSprites.length; i++) {
      const ms = fgMistSprites[i];
      ms.mat.opacity = mistLv * (0.86 + 0.14 * Math.sin(t * 1.15 + ms.phase));
      ms.sprite.position.x = ms.baseX + Math.sin(t * 0.45 + ms.phase) * 0.16;
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    swayingVines.length = 0;
    puddles.length = 0;
    stainedCaustics.length = 0;
    fgMistSprites.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
