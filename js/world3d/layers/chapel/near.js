/**
 * js/world3d/layers/chapel/near.js
 * 冰蓝彩窗小礼拜堂（chapel）近景框景、中景建筑解积木化与地坪扎根层
 *
 * 严格零外部模块引入约束：仅导出 enhanceNear(THREE, ctx, built)，资源全归 H.createTracker() 托管。
 * 核心层次：
 * 1. R2 前景电影级哥特框景（严格 z = 4.55 > walkBounds.maxZ + 0.5，中央 11.4m 净空确保四机位零遮挡）：
 *    五跨连续斜角哥特尖拱廊 + 皇家蓝银霜刺绣圣仪垂幡/束腰帷幕 + 拱沿冰晶垂饰，吃足移轴景深虚化。
 * 2. R3 中景建筑解积木化与 PBR 浮雕精修（worldTex.bumps.marble / ashlar / walnut）：
 *    四扇高窗斜角尖拱石框与四叶草窗肋 + 圣坛大尖拱框与玫瑰窗石瓣环 + 束柱大理石柱础/柱头 +
 *    高墙齿饰檐口 + 三级雪瓷祭坛石阶镶金压边 + 管风琴胡桃木阁哥特浮雕 + 4 面墙旗可逆立体布艺替换。
 * 3. R4 地坪微镜倒影、圣道毯压毯金铜五金与全场景柱脚/长椅/祭坛/管风琴/烛台接触阴影全覆盖。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_near';

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prev = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prev; });
  }

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16.5,
    maxX: 16.5,
    minZ: -2.2,
    maxZ: 2.8,
  };
  // 严格置于可行走区前缘外侧（z = 4.55 > walkBounds.maxZ + 0.5 = 3.3），与既有前排束柱精确共面
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.75, 4.55);

  // 安全克隆共享 PBR 纹理以配置独立 repeat，绝不污染 worldTex 全局缓存
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const bumps = (worldTex && worldTex.bumps) || {};
  const roughs = (worldTex && worldTex.roughness) || {};

  // =========================================================================
  // 共享 PBR 微浮雕材质库（仅用允许的 marble / ashlar / walnut / iron 键）
  // =========================================================================
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3ecf7,
      bumpMap: bumps.ashlar || null,
      bumpScale: 0.032,
      roughnessMap: roughs.ashlar || null,
      roughness: 0.62,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2e0f0,
      bumpMap: bumps.ashlar || null,
      bumpScale: 0.036,
      roughnessMap: roughs.ashlar || null,
      roughness: 0.56,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f5,
      bumpMap: cloneRepeatMap(bumps.ashlar, 14, 1),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(roughs.ashlar, 14, 1),
      roughness: 0.60,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      bumpMap: bumps.marble || null,
      bumpScale: 0.022,
      roughnessMap: roughs.marble || null,
      roughness: 0.26,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      bumpMap: bumps.marble || null,
      bumpScale: 0.026,
      roughnessMap: roughs.marble || null,
      roughness: 0.34,
      metalness: 0.07,
    })),
    walnutRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2e1d,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.028,
      roughnessMap: roughs.walnut || null,
      roughness: 0.58,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x351f13,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.024,
      roughnessMap: roughs.walnut || null,
      roughness: 0.62,
      metalness: 0.08,
    })),
    royalCeramic: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      roughness: 0.22,
      metalness: 0.14,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xead086,
      roughness: 0.24,
      metalness: 0.88,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4aa52,
      roughness: 0.28,
      metalness: 0.86,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x866332,
      roughness: 0.38,
      metalness: 0.82,
    })),
    iceSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.20,
      metalness: 0.88,
    })),
    crystalPendant: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf4ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.38,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
  };

  // 收集全部布艺句柄用于柔和微风动画
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0f182a } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级哥特框景（z = 4.55，中央净宽 11.4m 确保 hero/near/props/far 零遮挡）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'chapel_near_foreground_framing';
  group.add(fgGroup);

  // 五跨连续斜角哥特尖拱廊：中央主跨（±5.70 净空）+ 左右细长尖拱侧廊 + 外翼大跨（承接既有 ±8.65 / ±14.6 束柱）
  const frontArchSpecs = [
    { x: -11.625, width: 4.65, height: 9.95, frameWidth: 0.44, depth: 0.48, springRatio: 0.64, tracery: false, bases: false, shadow: false },
    { x: -7.26, width: 1.48, height: 9.95, frameWidth: 0.34, depth: 0.46, springRatio: 0.65, tracery: true, bases: true, shadow: true },
    { x: 0.0, width: 11.4, height: 10.1, frameWidth: 0.56, depth: 0.54, springRatio: 0.64, tracery: false, bases: true, shadow: true },
    { x: 7.26, width: 1.48, height: 9.95, frameWidth: 0.34, depth: 0.46, springRatio: 0.65, tracery: true, bases: true, shadow: true },
    { x: 11.625, width: 4.65, height: 9.95, frameWidth: 0.44, depth: 0.48, springRatio: 0.64, tracery: false, bases: false, shadow: false },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: spec.height,
      frameWidth: spec.frameWidth,
      depth: spec.depth,
      springRatio: spec.springRatio,
      color: 0xe0eaf7,
      accentColor: 0xe6c776,
      tracery: spec.tracery,
      pillarBases: spec.bases,
      withShadow: spec.shadow,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景双联主柱接缝（±6.20）补建雪瓷大理石半圆线脚、鎏金盾徽与拱肩冰晶浮雕
  const fgSeamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.22, 6.22, 0.72));
  const fgSeamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.26, 0.84));
  const fgSeamCapGeo = tracker.geo(new THREE.BoxGeometry(1.38, 0.28, 0.84));
  const fgSeamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.075, 0.88));
  const fgBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));

  [-6.20, 6.20].forEach((px) => {
    const shaft = new THREE.Mesh(fgSeamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 3.11, frontArchZ);
    const base = new THREE.Mesh(fgSeamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.13, frontArchZ);
    const cap = new THREE.Mesh(fgSeamCapGeo, mats.ashlarTrim);
    cap.position.set(px, 6.32, frontArchZ);
    const gold = new THREE.Mesh(fgSeamGoldGeo, mats.champagneGold);
    gold.position.set(px, 6.48, frontArchZ);
    const boss = new THREE.Mesh(fgBossGeo, mats.iceSilver);
    boss.scale.set(0.82, 1.35, 0.45);
    boss.position.set(px, 8.75, frontArchZ + 0.34);
    fgGroup.add(shaft, base, cap, gold, boss);
  });

  // 前景连续拱肩檐口横梁（y = 9.95..10.52，严丝合缝衔入拱顶肋拱下方，绝不穿出穹顶天棚）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(30.8, 0.48, 0.64)), mats.ashlarFrieze);
  fgFrieze.position.set(0, 10.22, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.0, 0.075, 0.70)), mats.champagneGold);
  fgGoldLine.position.set(0, 9.96, frontArchZ);
  const fgTopCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.2, 0.16, 0.78)), mats.ashlarTrim);
  fgTopCornice.position.set(0, 10.50, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgTopCornice);

  // 前景皇家蓝银霜刺绣圣仪束腰帷幕（内缘 ±5.01，完整留出 10m 中央圣坛与四机位视野）
  const fgCurtainZ = frontArchZ - 0.46; // 4.09，远大于 walkBounds.maxZ(2.8)
  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.024, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.044, 0.22, 8));

  [
    { x: -5.48, side: -1, phase: 0.5 },
    { x: 5.48, side: 1, phase: 2.1 },
    { x: -9.45, side: -1, phase: 3.4 },
    { x: 9.45, side: 1, phase: 4.8 },
  ].forEach((cc) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.94,
      height: 5.85,
      primaryColor: '#133e99',
      accentColor: '#dceeff',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.16, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.65);

    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.18, 0.56, 1.0);
    tieRing.position.set(cc.x, 2.38, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.32, 2.38, fgCurtainZ + 0.06);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.32, 2.18, fgCurtainZ + 0.06);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  });

  // 前景高柱圣仪垂幡（皇家蓝银霜雪晶/盾徽刺绣，挂于 ±6.20 与 ±8.65 高处，丝毫不遮挡中轴）
  [
    { x: -6.20, y: 7.45, z: frontArchZ - 0.52, emblem: 'crystal', phase: 0.8 },
    { x: 6.20, y: 7.45, z: frontArchZ - 0.52, emblem: 'crystal', phase: 1.9 },
    { x: -8.65, y: 7.35, z: frontArchZ - 0.62, emblem: 'crest', phase: 2.8 },
    { x: 8.65, y: 7.35, z: frontArchZ - 0.62, emblem: 'crest', phase: 4.1 },
  ].forEach((fb) => {
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.72,
      height: 2.15,
      primaryColor: '#1658eb',
      accentColor: '#e2efff',
      emblem: fb.emblem,
      pleats: 3,
      foldDepth: 0.065,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    banner.position.set(fb.x, fb.y, fb.z);
    fgGroup.add(banner);
    registerFabric(banner, fb.phase, 0.58);
  });

  // 前景中央拱券左右上沿悬垂冰晶棱镜吊饰（点缀左上/右上移轴景深角，绝不入中央视野）
  const fgPendants = [];
  const pChainGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 6));
  const pPrismGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const pRingGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.014, 6, 16));
  [
    { x: -4.75, y: 7.65, len: 0.78, phase: 0.3 },
    { x: -3.85, y: 8.32, len: 0.62, phase: 1.4 },
    { x: 3.85, y: 8.32, len: 0.62, phase: 2.6 },
    { x: 4.75, y: 7.65, len: 0.78, phase: 3.8 },
  ].forEach((pd) => {
    const pg = new THREE.Group();
    pg.position.set(pd.x, pd.y, frontArchZ - 0.28);
    const chain = new THREE.Mesh(pChainGeo, mats.iceSilver);
    chain.scale.y = pd.len / 0.72;
    chain.position.y = pd.len * 0.5;
    const ring = new THREE.Mesh(pRingGeo, mats.champagneGold);
    ring.rotation.x = Math.PI * 0.5;
    const prism = new THREE.Mesh(pPrismGeo, mats.crystalPendant);
    prism.scale.set(0.76, 1.95, 0.76);
    prism.position.y = -0.22;
    pg.add(chain, ring, prism);
    fgGroup.add(pg);
    fgPendants.push({ group: pg, phase: pd.phase });
  });

  // =========================================================================
  // 2. R3 中景礼拜堂立面解积木化（斜角哥特拱框 + PBR 浮雕束柱/阶梯/护墙/管风琴阁）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'chapel_near_midground_facade';
  group.add(midGroup);

  // 2a. 四扇后墙哥特彩窗增设精致斜角尖拱石框与四叶草窗肋（z = -5.94，立体包覆彩璃）
  [-11.5, -5.8, 5.8, 11.5].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.74,
      height: 8.48,
      frameWidth: 0.22,
      depth: 0.24,
      springRatio: 0.72,
      color: 0xe2ecf8,
      accentColor: 0xe6c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.38, -5.94);
    midGroup.add(winArch);

    // 雕花雪瓷窗台滴水线与鎏金托条
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.48, 0.14, 0.42)), mats.marblePlinth);
    sill.position.set(wx, 1.32, -5.96);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.56, 0.042, 0.46)), mats.champagneGold);
    sillGold.position.set(wx, 1.24, -5.94);
    midGroup.add(sill, sillGold);
  });

  // 2b. 中央圣坛后墙大尖拱框与玫瑰彩窗外圈十二叶石雕饰环
  const sanctuaryGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 6.52,
    height: 10.12,
    frameWidth: 0.34,
    depth: 0.36,
    springRatio: 0.64,
    color: 0xe6effa,
    accentColor: 0xe8c978,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  sanctuaryGothicArch.position.set(0, 0.66, -5.82);
  midGroup.add(sanctuaryGothicArch);

  const roseCuspGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.048, 8, 16));
  const roseOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.26, 0.085, 10, 40)), mats.ashlarRelief);
  roseOuterRing.position.set(0, 6.95, -5.92);
  midGroup.add(roseOuterRing);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cusp = new THREE.Mesh(roseCuspGeo, mats.ashlarTrim);
    cusp.position.set(Math.cos(a) * 3.12, 6.95 + Math.sin(a) * 3.12, -5.93);
    midGroup.add(cusp);
  }

  // 2c. 后墙东西两端盲拱间增补斜角哥特盲窗石肋（x = ±16.05，打破左右端面空白平板感）
  [-16.05, 16.05].forEach((bx) => {
    const blindArch = H.createExtrudedGothicArch(tracker, {
      width: 1.66,
      height: 6.75,
      frameWidth: 0.18,
      depth: 0.14,
      springRatio: 0.68,
      color: 0xd6e2f1,
      accentColor: 0xdfb968,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    blindArch.position.set(bx, 1.38, -6.22);
    midGroup.add(blindArch);
  });

  // 2d. 高墙石带下沿哥特石雕齿饰（ashlar PBR 浮雕 InstancedMesh，精准避开 5 处彩窗洞口）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentilXs = [];
    for (let dx = -17.4; dx <= 17.41; dx += 0.56) {
      if (Math.abs(dx) < 3.45) continue;
      if (Math.abs(Math.abs(dx) - 5.8) < 1.65) continue;
      if (Math.abs(Math.abs(dx) - 11.5) < 1.65) continue;
      dentilXs.push(dx);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, dentilXs.length);
    const dDummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dDummy.position.set(dentilXs[i], 9.35, -6.12);
      dDummy.updateMatrix();
      dentilInst.setMatrixAt(i, dDummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2e. 全部 10 根哥特束柱（6 后 + 4 前）强化大理石柱础线脚、鎏金柱头箍环与拱肩石托
  const pierCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.76, 0.84, 0.14, 8));
  const pierCapFriezeGeo = tracker.geo(new THREE.CylinderGeometry(0.74, 0.64, 0.16, 8));
  const pierCapGoldGeo = tracker.geo(new THREE.TorusGeometry(0.68, 0.036, 8, 16));
  pierCapGoldGeo.rotateX(Math.PI * 0.5);

  const allPierCoords = [
    [-14.6, -5.55], [-8.65, -5.55], [-3.25, -5.55], [3.25, -5.55], [8.65, -5.55], [14.6, -5.55],
    [-14.6, 4.55], [-8.65, 4.55], [8.65, 4.55], [14.6, 4.55],
  ];
  for (let i = 0; i < allPierCoords.length; i++) {
    const [px, pz] = allPierCoords[i];
    const collar = new THREE.Mesh(pierCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.07, pz);
    const capFrieze = new THREE.Mesh(pierCapFriezeGeo, mats.ashlarRelief);
    capFrieze.position.set(px, 9.72, pz);
    const capRing = new THREE.Mesh(pierCapGoldGeo, mats.champagneGold);
    capRing.position.set(px, 9.58, pz);
    midGroup.add(collar, capFrieze, capRing);
  }

  // 2f. 后墙深胡桃木护墙板 PBR 木雕嵌框（避开中央圣坛基座 x∈[-3.6, +3.6]）
  const dadoPanelXs = [-16.05, -13.0, -10.1, -7.2, -4.5, 4.5, 7.2, 10.1, 13.0, 16.05];
  const dadoOuterGeo = tracker.geo(new THREE.BoxGeometry(1.72, 0.86, 0.048));
  const dadoInnerGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.66, 0.062));
  const dadoStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < dadoPanelXs.length; i++) {
    const dx = dadoPanelXs[i];
    const outer = new THREE.Mesh(dadoOuterGeo, mats.walnutDark);
    outer.position.set(dx, 0.66, -6.16);
    const inner = new THREE.Mesh(dadoInnerGeo, mats.walnutRelief);
    inner.position.set(dx, 0.66, -6.15);
    midGroup.add(outer, inner);
    [-0.62, 0.62].forEach((ox) => {
      const stud = new THREE.Mesh(dadoStudGeo, mats.champagneGold);
      stud.position.set(dx + ox, 0.66, -6.112);
      midGroup.add(stud);
    });
  }

  // 2g. 三级雪瓷祭坛石阶 PBR 大理石镶边、皇家蓝陶瓷嵌带与香槟金转角压条
  const altarStepGroup = new THREE.Group();
  altarStepGroup.position.set(0, 0, -4.25);
  const tierDefs = [
    { w: 6.8, d: 3.1, yTop: 0.22, z: 0.35 },
    { w: 5.8, d: 2.55, yTop: 0.44, z: 0.12 },
    { w: 4.8, d: 2.0, yTop: 0.66, z: -0.10 },
  ];
  for (let i = 0; i < tierDefs.length; i++) {
    const td = tierDefs[i];
    const frontZ = td.z + td.d * 0.5 + 0.014;
    // 抛光雪瓷斜角踏沿与皇家蓝饰带
    const riserMarble = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(td.w + 0.06, 0.17, 0.032)), mats.marbleRelief);
    riserMarble.position.set(0, td.yTop - 0.11, frontZ);
    const blueStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(td.w - 0.18, 0.042, 0.038)), mats.royalCeramic);
    blueStrip.position.set(0, td.yTop - 0.11, frontZ + 0.004);
    altarStepGroup.add(riserMarble, blueStrip);
    // 左右两端香槟金折角护边与侧面收边金条
    for (const side of [-1, 1]) {
      const cornerCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.22, 0.11)), mats.champagneGold);
      cornerCap.position.set(side * (td.w * 0.5 + 0.01), td.yTop - 0.11, frontZ);
      const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.038, td.d + 0.04)), mats.champagneGold);
      sideGold.position.set(side * (td.w * 0.5 + 0.015), td.yTop - 0.015, td.z);
      altarStepGroup.add(cornerCap, sideGold);
    }
  }
  midGroup.add(altarStepGroup);

  // 2h. 黄铜管风琴胡桃木阁哥特浮雕框线、鎏金玫瑰花结与声学顶冠
  const organReliefGroup = new THREE.Group();
  organReliefGroup.position.set(11.5, 0, -4.15);
  organReliefGroup.rotation.y = -0.34;
  const organPanelGeo = tracker.geo(new THREE.BoxGeometry(1.18, 1.95, 0.055));
  const organRosetteGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.022, 6, 14));
  [-1.68, 1.68].forEach((ox) => {
    const pan = new THREE.Mesh(organPanelGeo, mats.walnutRelief);
    pan.position.set(ox, 1.76, 0.855);
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.024, 6, 16, Math.PI)), mats.champagneGold);
    archTrim.position.set(ox, 2.24, 0.89);
    const ros = new THREE.Mesh(organRosetteGeo, mats.gildedBrass);
    ros.position.set(ox, 1.72, 0.89);
    organReliefGroup.add(pan, archTrim, ros);
  });
  const organPediment = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), mats.champagneGold);
  organPediment.scale.set(0.85, 1.65, 0.55);
  organPediment.position.set(0, 10.65, 0.32);
  organReliefGroup.add(organPediment);
  midGroup.add(organReliefGroup);

  // 2i. 可逆升级原场景 4 面平面垂旗（PlaneGeometry(1.22, 3.65) -> 立体褶皱威斯特利亚蓝银圣仪垂旗）
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpP = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpP);
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 1.22) < 0.08 &&
        Math.abs((p.height || 0) - 3.65) < 0.08 &&
        Math.abs(tmpP.z - (-4.94)) < 0.25
      ) {
        hideTemporarily(obj);
      }
    });
  }
  [-14.6, -8.65, 8.65, 14.6].forEach((bx, idx) => {
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 1.22,
      height: 3.62,
      primaryColor: '#1658eb',
      accentColor: idx === 1 || idx === 2 ? '#e2f0ff' : '#e8c776',
      emblem: idx === 1 || idx === 2 ? 'crystal' : 'crest',
      pleats: 4,
      foldDepth: 0.085,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: false, // 沿用 chapel.js 既有鎏金横杆
      anchor: 'center',
    });
    banner.position.set(bx, 5.82, -4.92);
    midGroup.add(banner);
    registerFabric(banner, idx * 1.35 + 0.4, 0.52);
  });

  // =========================================================================
  // 3. R4 大理石中殿镜面微光反射、圣道毯压毯金铜五金与全场景接触阴影扎根
  // =========================================================================
  const mirrorHandles = [];
  // 3a. 克制高雅的雪瓷镜面微光倒影（中央玫瑰圣光反射晕 + 西圣水盆畔微澜 + 东花园门廊露水微光）
  const mirrorSpecs = [
    { x: 0.0, z: 0.42, rx: 2.35, rz: 1.45, color: 0xb8d8fa, opacity: 0.20, ripples: false, seed: 11 },
    { x: -12.2, z: -2.55, rx: 0.78, rz: 0.68, color: 0x93c5fd, opacity: 0.30, ripples: false, seed: 23 },
    { x: 15.35, z: 0.40, rx: 1.15, rz: 0.85, color: 0xaad2f5, opacity: 0.26, ripples: true, seed: 37 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      seed: ms.seed,
      ripples: ms.ripples,
      alwaysRipple: false,
      y: 0.011,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    mirrorHandles.push(m);
  }

  // 3b. 红蓝圣道毯压毯金铜杆、青铜地锚与车制橡果尾饰（总高 <= 0.055m，绝不绊脚挡路）
  const rodGroup = new THREE.Group();
  rodGroup.name = 'chapel_near_carpet_brass_rods';
  group.add(rodGroup);

  const mainRodXs = [-15.2, -13.1, -11.0, -8.9, -6.8, -4.7, -2.6, 0.0, 2.6, 4.7, 6.8, 8.9, 11.0, 13.1, 15.2];
  const altarRodZs = [-3.25, -2.35, -1.45, -0.55];

  const mainBarGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 2.52, 10));
  mainBarGeo.rotateX(Math.PI * 0.5);
  const altarBarGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 3.36, 10));
  altarBarGeo.rotateZ(Math.PI * 0.5);
  const bracketGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.024, 0.12));
  const eyeGeo = tracker.geo(new THREE.TorusGeometry(0.029, 0.009, 6, 12));
  const finialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.015),
    new THREE.Vector2(0.036, 0.038),
    new THREE.Vector2(0.028, 0.068),
    new THREE.Vector2(0.012, 0.095),
    new THREE.Vector2(0.002, 0.112),
  ], 10));

  const mainBarInst = new THREE.InstancedMesh(mainBarGeo, mats.gildedBrass, mainRodXs.length);
  const altarBarInst = new THREE.InstancedMesh(altarBarGeo, mats.gildedBrass, altarRodZs.length);
  const totalEnds = (mainRodXs.length + altarRodZs.length) * 2;
  const bracketInst = new THREE.InstancedMesh(bracketGeo, mats.antiqueBronze, totalEnds);
  const eyeInst = new THREE.InstancedMesh(eyeGeo, mats.champagneGold, totalEnds);
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, totalEnds);

  const dummy = new THREE.Object3D();
  let eIdx = 0;

  for (let i = 0; i < mainRodXs.length; i++) {
    const rx = mainRodXs[i];
    dummy.position.set(rx, 0.033, 0.40);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mainBarInst.setMatrixAt(i, dummy.matrix);

    [-0.84, 1.64].forEach((cz, si) => {
      const sign = si === 0 ? -1 : 1;
      dummy.position.set(rx, 0.013, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bracketInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(rx, 0.034, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      eyeInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(rx, 0.033, cz + sign * 0.055);
      dummy.rotation.set(sign * Math.PI * 0.5, 0, 0);
      dummy.updateMatrix();
      finialInst.setMatrixAt(eIdx, dummy.matrix);
      eIdx++;
    });
  }

  for (let i = 0; i < altarRodZs.length; i++) {
    const rz = altarRodZs[i];
    dummy.position.set(0, 0.036, rz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    altarBarInst.setMatrixAt(i, dummy.matrix);

    [-1.66, 1.66].forEach((cx, si) => {
      const sign = si === 0 ? -1 : 1;
      dummy.position.set(cx, 0.014, rz);
      dummy.rotation.set(0, Math.PI * 0.5, 0);
      dummy.updateMatrix();
      bracketInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(cx, 0.036, rz);
      dummy.rotation.set(0, Math.PI * 0.5, 0);
      dummy.updateMatrix();
      eyeInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(cx + sign * 0.055, 0.036, rz);
      dummy.rotation.set(0, 0, -sign * Math.PI * 0.5);
      dummy.updateMatrix();
      finialInst.setMatrixAt(eIdx, dummy.matrix);
      eIdx++;
    });
  }

  mainBarInst.instanceMatrix.needsUpdate = true;
  altarBarInst.instanceMatrix.needsUpdate = true;
  bracketInst.instanceMatrix.needsUpdate = true;
  eyeInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  rodGroup.add(mainBarInst, altarBarInst, bracketInst, eyeInst, finialInst);

  // 3c. 全场景接触阴影扎根（彻底消除柱脚/长椅/祭坛/管风琴/烛台/圣水盆漂浮感）
  // 全部 10 根前后哥特束柱
  for (let i = 0; i < allPierCoords.length; i++) {
    const [px, pz] = allPierCoords[i];
    addContactShadow(px, pz, 2.05, 2.05, 0.46, { shape: 'oval', y: 0.009 });
  }
  // 前景双联主拱柱与低矮雕花石栏
  [-6.20, 6.20].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.85, 1.25, 0.44, { shape: 'rect', y: 0.009 });
  });
  [-11.6, 11.6].forEach((fx) => {
    addContactShadow(fx, 4.35, 6.05, 0.82, 0.38, { shape: 'rect', y: 0.009 });
  });

  // 4 排核桃木祈祷长椅（外圈柔和接地影 + 侧板咬地深影）
  [
    { x: -6.4, z: -3.55, len: 4.9 },
    { x: -6.4, z: -2.42, len: 4.9 },
    { x: 6.1, z: -3.55, len: 4.5 },
    { x: 6.1, z: -2.42, len: 4.5 },
  ].forEach((pew) => {
    addContactShadow(pew.x, pew.z - 0.06, pew.len + 0.55, 1.32, 0.46, { shape: 'rect', y: 0.009 });
  });

  // 水晶祭坛三级基座、祭坛主台、左右多叉烛台、百烛祈愿架与两侧供瓶
  addContactShadow(0, -3.90, 7.45, 3.65, 0.48, { shape: 'rect', y: 0.008 });
  addContactShadow(0, -4.47, 3.92, 1.72, 0.42, { shape: 'rect', y: 0.668 });
  [-2.18, 2.18].forEach((cx) => {
    addContactShadow(cx, -4.50, 0.78, 0.78, 0.40, { shape: 'oval', y: 0.668 });
  });
  [-1.58, 1.58].forEach((vx) => {
    addContactShadow(vx, -2.93, 2.65, 0.88, 0.42, { shape: 'rect', y: 0.228, rotY: vx < 0 ? 0.18 : -0.18 });
  });
  [-3.85, 3.85].forEach((vx) => {
    addContactShadow(vx, -4.75, 0.96, 0.96, 0.44, { shape: 'oval', y: 0.009 });
  });

  // 巨型黄铜管风琴底座与红绒琴凳（与 -0.34 偏角精确对齐）
  addContactShadow(11.5, -4.15, 6.25, 3.05, 0.48, { shape: 'rect', y: 0.009, rotY: -0.34 });
  addContactShadow(10.83, -2.25, 1.98, 0.88, 0.42, { shape: 'rect', y: 0.009, rotY: -0.34 });

  // 西侧圣水盆与东西双侧哥特门廊柱脚
  addContactShadow(-12.2, -2.55, 1.24, 1.24, 0.45, { shape: 'oval', y: 0.009 });
  [-16.95, 16.95].forEach((dx) => {
    [-1.15, 1.95].forEach((dz) => {
      addContactShadow(dx, dz, 1.28, 0.96, 0.42, { shape: 'rect', y: 0.009 });
    });
  });

  // 主长毯两侧与后墙护墙板踢脚线柔和咬地影带
  for (let i = 0; i < 6; i++) {
    const sx = -13.0 + i * 5.2;
    addContactShadow(sx, -0.84, 5.6, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, 1.64, 5.6, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, -6.12, 5.8, 0.42, 0.30, { shape: 'rect', y: 0.007 });
  }

  // =========================================================================
  // 帧更新（零每帧 GC：室内气流帷幕垂幡轻摆 + 拱沿冰晶吊饰微摇 + 微镜水波）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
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

    for (let i = 0; i < fgPendants.length; i++) {
      const pd = fgPendants[i];
      pd.group.rotation.z = Math.sin(elapsed * 0.95 + pd.phase) * (0.02 + rawWind * 0.03);
      pd.group.rotation.y = elapsed * 0.35 + pd.phase;
    }

    for (let i = 0; i < mirrorHandles.length; i++) {
      mirrorHandles[i].update(elapsed, env);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
