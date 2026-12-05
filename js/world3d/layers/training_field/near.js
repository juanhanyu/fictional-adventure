/**
 * js/world3d/layers/training_field/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 结界演武训练场 — 近景框景、中景立面解积木化与水镜/接触阴影层（Near Layer）
 *
 * 设计铁律：
 *   1. 绝对零模块导入语句、绝对零新增点光源、零每帧 GC 对象分配
 *   2. 严守雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#93c5fd) · 香槟金 (#e5c16b) 统一学院色系
 *   3. 前景框景严格布置于 z > walkBounds.maxZ + 0.55（实布 z = 5.35..6.05，左右外沿 |x| >= 5.75m），
 *      绝不遮挡中央行走通道与 hero / near / props / far 四机位视野，绝不干扰基底霜阵与风系移动靶
 *   4. 全场 PBR ashlar/marble 凹凸质感解积木化 + 3 处融雪反光冰水镜滩（含主角踏水涟漪）+ 全场接触阴影扎根
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -18,
    maxX: 18,
    minZ: -2.8,
    maxZ: 3.0,
  };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.55m，前景框景严格布于前界沿之外（5.35..6.05m）

  // --------------------------------------------------------------------------
  // PBR 石材与学院统一材质（worldTex.pbrMaps('ashlar' | 'marble') 凹凸/粗糙度增强）
  // --------------------------------------------------------------------------
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const ashlarPbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('ashlar')) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const stoneWallTex = worldTex && typeof worldTex.stoneWall === 'function' ? safeTex(() => worldTex.stoneWall('porcelain')) : null;

  const sharedMats = {
    marblePorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(stoneWallTex ? { map: stoneWallTex } : {}),
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.022 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.42,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0ddec,
      ...(ashlarPbr && ashlarPbr.bumpMap ? { bumpMap: ashlarPbr.bumpMap, bumpScale: 0.032 } : {}),
      ...(ashlarPbr && ashlarPbr.normalMap ? { normalMap: ashlarPbr.normalMap } : {}),
      ...(ashlarPbr && ashlarPbr.roughnessMap ? { roughnessMap: ashlarPbr.roughnessMap } : {}),
      roughness: 0.64,
      metalness: 0.08,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.18,
    })),
    iceAccent: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1e60d5),
      emissiveIntensity: 0.26,
      roughness: 0.24,
      metalness: 0.14,
    })),
    goldTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a641c),
      emissiveIntensity: 0.06,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.84,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.64,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.05,
    })),
    pineBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3a2d26,
      roughness: 0.90,
      metalness: 0.03,
    })),
  };

  const foliageClusters = [];
  const gothicArches = [];
  const drapedBanners = [];
  const wetPuddles = [];
  const contactShadows = [];

  // ==========================================================================
  // R2：电影级前景框景（z >= 5.35 > walkBounds.maxZ + 0.55，留空中央通道与四机位）
  //     左右对称雕花结界石柱檐角 + 猎猎蓝金战旗 + 覆雪矮松柏/寒霜花簇
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'training_field_foreground_frame';
  group.add(fgGroup);

  const fgZArch = Math.max(fgMinZ + 2.30, 5.85);
  const snowRidgeGeo = tracker.geo(new THREE.SphereGeometry(1, 10, 8));
  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));

  // 2.1 左右对称前景雕花结界石柱檐角（内柱边 |x| ≈ 5.75m，轻吻 1080p 英雄视角极外缘，零侵入中轴与 near/props）
  const fgArchSpecs = [
    { side: -1, x: -8.92, z: fgZArch, ry: 0.22 },
    { side: 1,  x: 8.92,  z: fgZArch, ry: -0.22 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const fgArch = H.createExtrudedGothicArch(tracker, {
      width: 5.6,
      height: 8.9,
      frameWidth: 0.44,
      depth: 0.58,
      springRatio: 0.62,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    fgArch.position.set(spec.x, -0.04, spec.z);
    fgArch.rotation.y = spec.ry;

    // 内侧石柱檐枕覆雪、皇家蓝饰条与香槟金垂饰
    const innerPierX = -spec.side * (5.6 * 0.5 + 0.44 * 0.5);
    const snowPillow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    snowPillow.scale.set(0.45, 0.14, 0.40);
    snowPillow.position.set(innerPierX, 5.56, 0.04);

    const shoulderSnow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    shoulderSnow.scale.set(0.54, 0.14, 0.34);
    shoulderSnow.position.set(innerPierX * 0.84, 7.18, 0.02);
    shoulderSnow.rotation.z = spec.side * 0.40;

    const blueCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.16, 0.64)), sharedMats.royalBlue);
    blueCollar.position.set(innerPierX, 5.36, 0);

    const goldDrop = new THREE.Mesh(finialGeo, sharedMats.goldTrim);
    goldDrop.scale.set(0.75, 1.45, 0.75);
    goldDrop.position.set(innerPierX, 5.14, 0.34);

    fgArch.add(snowPillow, shoulderSnow, blueCollar, goldDrop);
    fgGroup.add(fgArch);
    gothicArches.push(fgArch);
  }

  // 2.2 前景左右底部覆雪矮松柏与冰霜花簇（压稳底角纵深，严格外扩避开中轴与四机位）
  const fgBushSpecs = [
    { x: -6.45, z: Math.max(fgMinZ + 2.05, 5.60), style: 'snowPine',   variant: 'bush', w: 2.55, h: 1.75, d: 1.75, layers: 8, seed: 701 },
    { x: -8.65, z: Math.max(fgMinZ + 1.85, 5.40), style: 'snowPine',   variant: 'bush', w: 2.95, h: 2.15, d: 1.95, layers: 8, seed: 709 },
    { x: -5.85, z: Math.max(fgMinZ + 2.55, 6.10), style: 'frostBloom', variant: 'bush', w: 1.65, h: 1.05, d: 1.30, layers: 6, seed: 719, color: 0xeef6ff },
    { x: -13.6, z: Math.max(fgMinZ + 1.95, 5.50), style: 'snowPine',   variant: 'bush', w: 2.85, h: 2.05, d: 1.95, layers: 7, seed: 727 },
    { x: 6.45,  z: Math.max(fgMinZ + 2.05, 5.60), style: 'snowPine',   variant: 'bush', w: 2.55, h: 1.75, d: 1.75, layers: 8, seed: 809 },
    { x: 8.65,  z: Math.max(fgMinZ + 1.85, 5.40), style: 'snowPine',   variant: 'bush', w: 2.95, h: 2.15, d: 1.95, layers: 8, seed: 821 },
    { x: 5.85,  z: Math.max(fgMinZ + 2.55, 6.10), style: 'frostBloom', variant: 'bush', w: 1.65, h: 1.05, d: 1.30, layers: 6, seed: 827, color: 0xeef6ff },
    { x: 13.6,  z: Math.max(fgMinZ + 1.95, 5.50), style: 'snowPine',   variant: 'bush', w: 2.85, h: 2.05, d: 1.95, layers: 7, seed: 839 },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const b = fgBushSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: b.variant,
      style: b.style,
      width: b.w,
      height: b.h,
      depth: b.d,
      layers: b.layers,
      seed: b.seed,
      color: b.color ?? 0xffffff,
      swayAmp: 0.036,
      withShadow: true,
    });
    cluster.position.set(b.x, -0.05, b.z);
    fgGroup.add(cluster);
    foliageClusters.push(cluster);
  }

  // 2.3 前景上沿左右覆雪松枝与冰霜垂枝（全系冷调雪松 + 冰青霜花，杜绝杂色，且高悬 y >= 6.45m 不挡人物与天际）
  function addPineBough(points, radiusStart) {
    const curve = new THREE.CatmullRomCurve3(points.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    const boughGeo = tracker.geo(new THREE.TubeGeometry(curve, 14, radiusStart, 7, false));
    const boughMesh = new THREE.Mesh(boughGeo, sharedMats.pineBark);
    fgGroup.add(boughMesh);

    for (let i = 1; i < points.length; i++) {
      const [px, py, pz] = points[i];
      const frostBit = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
      frostBit.scale.set(0.24, 0.065, 0.14);
      frostBit.position.set(px, py + radiusStart + 0.03, pz);
      fgGroup.add(frostBit);
    }
  }

  const fgZHigh = Math.max(fgMinZ + 2.15, 5.70);
  addPineBough([
    [-8.4, 6.2, fgZHigh - 0.12],
    [-6.9, 7.1, fgZHigh + 0.04],
    [-5.6, 7.55, fgZHigh + 0.16],
  ], 0.072);
  addPineBough([
    [8.4, 6.3, fgZHigh - 0.12],
    [6.95, 7.18, fgZHigh + 0.04],
    [5.65, 7.62, fgZHigh + 0.16],
  ], 0.072);

  const fgCanopySpecs = [
    { x: -6.25, y: 7.45, z: fgZHigh,       style: 'snowPine',   variant: 'canopy', w: 3.15, h: 1.85, d: 1.65, layers: 8, seed: 907, sway: 0.046 },
    { x: -5.45, y: 7.42, z: fgZHigh + 0.18, style: 'frostBloom', variant: 'canopy', w: 1.95, h: 1.25, d: 1.15, layers: 6, seed: 919, color: 0xeef6ff, sway: 0.052 },
    { x: -6.55, y: 7.05, z: fgZHigh - 0.12, style: 'frostBloom', variant: 'vine',   w: 1.30, h: 1.75, d: 0.42, layers: 4, seed: 929, color: 0xeef6ff, sway: 0.056 },
    { x: 6.25,  y: 7.52, z: fgZHigh,       style: 'snowPine',   variant: 'canopy', w: 3.15, h: 1.85, d: 1.65, layers: 8, seed: 941, sway: 0.046 },
    { x: 5.45,  y: 7.50, z: fgZHigh + 0.18, style: 'frostBloom', variant: 'canopy', w: 1.95, h: 1.25, d: 1.15, layers: 6, seed: 953, color: 0xeef6ff, sway: 0.052 },
    { x: 6.55,  y: 7.12, z: fgZHigh - 0.12, style: 'frostBloom', variant: 'vine',   w: 1.30, h: 1.75, d: 0.42, layers: 4, seed: 967, color: 0xeef6ff, sway: 0.056 },
  ];
  for (let i = 0; i < fgCanopySpecs.length; i++) {
    const c = fgCanopySpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: c.variant,
      style: c.style,
      width: c.w,
      height: c.h,
      depth: c.d,
      layers: c.layers,
      seed: c.seed,
      color: c.color ?? 0xffffff,
      swayAmp: c.sway,
      withShadow: false,
    });
    cluster.position.set(c.x, c.y, c.z);
    fgGroup.add(cluster);
    foliageClusters.push(cluster);
  }

  // 2.4 猎猎蓝金演武战旗（前景石柱内侧 + 中景后侧围墙错位对称悬旗，绝不重叠基底 4 面 GLSL 校旗）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 0.54));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 6));

  const bannerSpecs = [
    // 前景对称蓝金演武战旗（牢固锚接于前景石柱内面）
    { x: -5.92, y: 5.58, z: fgZArch - 0.42, ry: 0.22,  width: 0.78, height: 2.35, emblem: 'crystal', phase: 0.4, bracketZ: -0.25 },
    { x: 5.92,  y: 5.58, z: fgZArch - 0.42, ry: -0.22, width: 0.78, height: 2.35, emblem: 'crystal', phase: 2.1, bracketZ: -0.25 },
    // 中景看台与后壁对称圣阿斯拉演武仪旗
    { x: -12.0, y: 4.15, z: -13.95, ry: 0.04,  width: 0.76, height: 2.20, emblem: 'crest',   phase: 1.2, bracketZ: -0.28 },
    { x: -4.0,  y: 4.15, z: -13.95, ry: 0.04,  width: 0.76, height: 2.20, emblem: 'crystal', phase: 3.4, bracketZ: -0.28 },
    { x: 4.0,   y: 4.15, z: -13.95, ry: -0.04, width: 0.76, height: 2.20, emblem: 'crystal', phase: 0.9, bracketZ: -0.28 },
    { x: 12.0,  y: 4.15, z: -13.95, ry: -0.04, width: 0.76, height: 2.20, emblem: 'crest',   phase: 2.8, bracketZ: -0.28 },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    mount.rotation.y = bs.ry;

    const arm = new THREE.Mesh(bracketArmGeo, sharedMats.ironBracket);
    arm.position.set(0, 0.03, bs.bracketZ);
    const brace = new THREE.Mesh(bracketBraceGeo, sharedMats.ironBracket);
    brace.position.set(0, -0.14, bs.bracketZ * 0.92);
    brace.rotation.x = 0.72;
    mount.add(arm, brace);

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.width,
      height: bs.height,
      primaryColor: '#1658eb',
      accentColor: '#e5c16b',
      emblem: bs.emblem,
      pleats: 3,
      foldDepth: 0.072,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    mount.add(banner);
    group.add(mount);
    drapedBanners.push({ banner, phase: bs.phase });
  }

  // ==========================================================================
  // R3：中景阶梯看台、6 座霜晶结界界柱、后拱廊壁、三向出口与石坪边界解积木化
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'training_field_midground_architecture';
  group.add(midGroup);

  // 3.1 6 座霜晶演武界柱精修（PBR 大理石阶梯柱础环 + 四面皇家蓝/淡金凹槽嵌线 + 雕花柱头托檐）
  const pillarCoords = [
    { x: -12.0, z: -3.6, h: 5.5 },
    { x: -5.5,  z: -5.4, h: 6.1 },
    { x: 5.5,   z: -5.4, h: 6.1 },
    { x: 12.0,  z: -3.6, h: 5.5 },
    { x: -9.4,  z: -7.6, h: 6.7 },
    { x: 9.4,   z: -7.6, h: 6.7 },
  ];

  // LatheGeometry 倒角八棱雪瓷柱础环（复用单一几何体降 draw-call 负担）
  const plinthProfile = [
    new THREE.Vector2(0.86, 0.0),
    new THREE.Vector2(1.16, 0.0),
    new THREE.Vector2(1.14, 0.10),
    new THREE.Vector2(1.04, 0.16),
    new THREE.Vector2(1.00, 0.34),
    new THREE.Vector2(0.88, 0.44),
    new THREE.Vector2(0.82, 0.48),
  ];
  const plinthCollarGeo = tracker.geo(new THREE.LatheGeometry(plinthProfile, 8));
  const inlayRibGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.54, 0.06));
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.36, 0.24));
  const capitalRimGeo = tracker.geo(new THREE.BoxGeometry(1.66, 0.11, 1.66));
  const blueBandGeo = tracker.geo(new THREE.BoxGeometry(1.58, 0.07, 1.58));
  const goldCollarGeo = tracker.geo(new THREE.TorusGeometry(0.58, 0.032, 8, 24));

  for (let i = 0; i < pillarCoords.length; i++) {
    const pc = pillarCoords[i];
    const pg = new THREE.Group();
    const baseY = pc.z < -5.7 ? -0.04 : 0.02;
    pg.position.set(pc.x, baseY, pc.z);

    // 倒角大理石雕花柱础
    const collar = new THREE.Mesh(plinthCollarGeo, sharedMats.marblePorcelain);
    collar.rotation.y = Math.PI / 8;
    collar.receiveShadow = true;
    collar.castShadow = true;
    pg.add(collar);

    // 四向皇家蓝凹槽饰板 + 香槟金铆饰
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const rib = new THREE.Mesh(inlayRibGeo, sharedMats.royalBlue);
      rib.position.set(Math.cos(a) * 0.80, 0.62, Math.sin(a) * 0.80);
      rib.rotation.y = -a + Math.PI * 0.5;
      pg.add(rib);

      // 柱头四向雕花牛腿托檐
      const corbel = new THREE.Mesh(corbelGeo, sharedMats.ashlarTrim);
      corbel.position.set(Math.cos(a) * 0.66, pc.h - 0.14 - baseY, Math.sin(a) * 0.66);
      corbel.rotation.y = -a + Math.PI * 0.5;
      pg.add(corbel);
    }

    // 柱腰金环与柱头雪瓷叠檐压顶
    const midGold = new THREE.Mesh(goldCollarGeo, sharedMats.goldTrim);
    midGold.rotation.x = Math.PI * 0.5;
    midGold.position.y = 1.24 - baseY;

    const blueBand = new THREE.Mesh(blueBandGeo, sharedMats.royalBlue);
    blueBand.position.y = pc.h - 0.02 - baseY;

    const capRim = new THREE.Mesh(capitalRimGeo, sharedMats.marblePorcelain);
    capRim.position.y = pc.h + 0.12 - baseY;
    capRim.receiveShadow = true;

    pg.add(midGold, blueBand, capRim);
    midGroup.add(pg);
  }

  // 3.2 左右石砌阶梯观礼看台解积木化（斜角雪瓷护壁叠柱、皇家蓝盾纹腰线、石阶端柱鎏金顶饰）
  const grandstandSpecs = [
    { x: -10.8, z: -8.8, ry: 0.16 },
    { x: 10.8,  z: -8.8, ry: -0.16 },
  ];
  const gsCornerPilGeo = tracker.geo(new THREE.BoxGeometry(0.56, 2.75, 0.56));
  const gsCornerCapGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.16, 0.72));
  const gsFasciaGeo = tracker.geo(new THREE.BoxGeometry(8.56, 0.14, 0.10));
  const gsBlueStripGeo = tracker.geo(new THREE.BoxGeometry(8.46, 0.09, 0.08));
  const gsMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));

  for (let i = 0; i < grandstandSpecs.length; i++) {
    const gs = grandstandSpecs[i];
    const gg = new THREE.Group();
    gg.position.set(gs.x, -0.04, gs.z);
    gg.rotation.y = gs.ry;

    // 两侧阶梯护壁两端增设倒角雪瓷壁柱与鎏金柱顶
    const sideXs = [-4.38, 4.38];
    const sideZs = [0.56, -3.35];
    for (let xi = 0; xi < sideXs.length; xi++) {
      for (let zi = 0; zi < sideZs.length; zi++) {
        const pil = new THREE.Mesh(gsCornerPilGeo, sharedMats.marblePorcelain);
        pil.position.set(sideXs[xi], 1.38, sideZs[zi]);
        pil.castShadow = true;
        pil.receiveShadow = true;
        const cap = new THREE.Mesh(gsCornerCapGeo, sharedMats.ashlarTrim);
        cap.position.set(sideXs[xi], 2.82, sideZs[zi]);
        const orb = new THREE.Mesh(finialGeo, sharedMats.goldTrim);
        orb.position.set(sideXs[xi], 3.04, sideZs[zi]);
        gg.add(pil, cap, orb);
      }
    }

    // 前排石阶立面凹槽石饰带 + 皇家蓝嵌条 + 5 枚淡金菱徽
    const fascia = new THREE.Mesh(gsFasciaGeo, sharedMats.marblePorcelain);
    fascia.position.set(0, 0.56, 0.50);
    const blueStrip = new THREE.Mesh(gsBlueStripGeo, sharedMats.royalBlue);
    blueStrip.position.set(0, 0.34, 0.50);
    gg.add(fascia, blueStrip);

    for (let m = -2; m <= 2; m++) {
      const med = new THREE.Mesh(gsMedallionGeo, sharedMats.goldTrim);
      med.scale.set(0.95, 0.95, 0.36);
      med.position.set(m * 1.65, 0.34, 0.55);
      gg.add(med);
    }

    midGroup.add(gg);
  }

  // 3.3 演武白砂场石坪边界解积木化（PBR 斜角压顶石 + 凹槽蓝金嵌线 + 6 座角墩倒角顶冠）
  function addBeveledCurbRun(x, z, w, d) {
    const run = new THREE.Group();
    run.position.set(x, 0.25, z);
    const coping = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(w + 0.08, 0.075, d + 0.12)),
      sharedMats.marblePorcelain
    );
    coping.receiveShadow = true;
    coping.castShadow = true;

    const groove = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(w + 0.02, 0.035, d + 0.04)),
      sharedMats.royalBlue
    );
    groove.position.y = -0.055;
    run.add(coping, groove);
    midGroup.add(run);
  }
  // 后界沿左右两段（让出中央晶碑大道 x ∈ [-3.0, 3.0]）
  addBeveledCurbRun(-8.6, -5.85, 11.1, 0.48);
  addBeveledCurbRun(8.6,  -5.85, 11.1, 0.48);
  // 前界沿与左右界沿
  addBeveledCurbRun(0,     5.05, 28.2, 0.48);
  addBeveledCurbRun(-14.2, -4.1, 0.48, 3.5);
  addBeveledCurbRun(-14.2, 3.85, 0.48, 2.4);
  addBeveledCurbRun(14.2,  -3.5, 0.48, 4.6);
  addBeveledCurbRun(14.2,  3.3,  0.48, 3.5);

  // 6 座角墩增补雪瓷叠沿与香槟金边圈
  const cornerPostCoords = [
    [-14.2, -5.85], [14.2, -5.85], [-14.2, 5.05], [14.2, 5.05],
    [-3.0, -5.85],  [3.0, -5.85],
  ];
  const postMoldingGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.10, 0.88));
  const postGoldGeo = tracker.geo(new THREE.BoxGeometry(0.78, 0.045, 0.78));
  for (let i = 0; i < cornerPostCoords.length; i++) {
    const [px, pz] = cornerPostCoords[i];
    const mold = new THREE.Mesh(postMoldingGeo, sharedMats.marblePorcelain);
    mold.position.set(px, 0.82, pz);
    const gBand = new THREE.Mesh(postGoldGeo, sharedMats.goldTrim);
    gBand.position.set(px, 0.72, pz);
    midGroup.add(mold, gBand);
  }

  // 3.4 三向出口建筑哥特石券精修（紧贴既有宿舍/食堂/纪念林石门外圈，完全不挡出口通道）
  const exitArchSpecs = [
    { x: -18.02, y: -0.02, z: -1.4, ry: Math.PI * 0.5,  w: 2.38, h: 4.55 },
    { x: -18.02, y: -0.02, z: 1.5,  ry: Math.PI * 0.5,  w: 2.38, h: 4.25 },
    { x: 18.08,  y: -0.02, z: 0.2,  ry: -Math.PI * 0.5, w: 2.78, h: 4.82 },
  ];
  for (let i = 0; i < exitArchSpecs.length; i++) {
    const ea = exitArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: ea.w,
      height: ea.h,
      frameWidth: 0.28,
      depth: 0.36,
      springRatio: 0.66,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    arch.position.set(ea.x, ea.y, ea.z);
    arch.rotation.y = ea.ry;
    midGroup.add(arch);
    gothicArches.push(arch);
  }

  // 3.5 后方围墙 6 跨斜角哥特窗券石框（透出既有冰霜彩窗光影，彻底消除平直方墙感）
  const backWallArchXs = [-14.0, -10.0, -6.0, 6.0, 10.0, 14.0];
  for (let i = 0; i < backWallArchXs.length; i++) {
    const wallArch = H.createExtrudedGothicArch(tracker, {
      width: 2.45,
      height: 3.35,
      frameWidth: 0.26,
      depth: 0.34,
      springRatio: 0.58,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    wallArch.position.set(backWallArchXs[i], 0.42, -14.28);
    midGroup.add(wallArch);
    gothicArches.push(wallArch);
  }

  // ==========================================================================
  // R4：地坪雪融反光冰水镜滩（3 处安全外缘位 + 主角踏水涟漪）与全场接触阴影扎根
  // ==========================================================================
  // 4.1 3 处雪融冰水镜滩（布于演武场外缘安全行走区，避开中央六芒星霜阵与全部交互符印）
  const puddleSpecs = [
    { x: -12.45, z: 2.35, rx: 1.36, rz: 0.84, ry: 0.22,  color: 0x9ec8f4, opacity: 0.72, seed: 401 },
    { x: -7.40,  z: 2.50, rx: 1.30, rz: 0.80, ry: -0.18, color: 0x93c5fd, opacity: 0.74, seed: 503 },
    { x: 12.25,  z: 1.85, rx: 1.40, rz: 0.86, ry: 0.28,  color: 0x99c6f2, opacity: 0.72, seed: 607 },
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
      y: 0.036,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    midGroup.add(puddle);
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

  // 4.2 全场石柱、晶碑、看台转角、风轨靶架、木人偶、长椅与路灯接触阴影（精准匹配砂场 y=0.026 / 石道 y=0.016 / 外雪地 y=-0.044）
  const shadowColor = 0x101c34;
  const shadowSpecs = [
    // 6 座霜晶结界石柱基座
    { x: -12.0, z: -3.6, w: 2.75, d: 2.75, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: -5.5,  z: -5.4, w: 2.75, d: 2.75, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: 5.5,   z: -5.4, w: 2.75, d: 2.75, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: 12.0,  z: -3.6, w: 2.75, d: 2.75, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: -9.4,  z: -7.6, w: 2.85, d: 2.85, op: 0.44, y: -0.044, shape: 'oval' },
    { x: 9.4,   z: -7.6, w: 2.85, d: 2.85, op: 0.44, y: -0.044, shape: 'oval' },
    // 中央演武晶碑三层石基与护碑双墩
    { x: 0.0,   z: -5.2, w: 6.10, d: 6.10, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: -2.2,  z: -4.4, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'rect' },
    { x: 2.2,   z: -4.4, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'rect' },
    // 左右观礼阶梯看台前缘与侧壁转角压地阴影
    { x: -10.8, z: -8.35, w: 9.40, d: 1.50, op: 0.42, y: -0.044, shape: 'rect', ry: 0.16 },
    { x: 10.8,  z: -8.35, w: 9.40, d: 1.50, op: 0.42, y: -0.044, shape: 'rect', ry: -0.16 },
    { x: -15.1, z: -9.85, w: 1.40, d: 4.50, op: 0.36, y: -0.044, shape: 'rect', ry: 0.16 },
    { x: -6.5,  z: -9.85, w: 1.40, d: 4.50, op: 0.36, y: -0.044, shape: 'rect', ry: 0.16 },
    { x: 6.5,   z: -9.85, w: 1.40, d: 4.50, op: 0.36, y: -0.044, shape: 'rect', ry: -0.16 },
    { x: 15.1,  z: -9.85, w: 1.40, d: 4.50, op: 0.36, y: -0.044, shape: 'rect', ry: -0.16 },
    // 东侧魔导风轨 4 根立柱 + 风向标 + 黄铜校准拉杆台
    { x: 5.20,  z: -1.95, w: 0.96, d: 0.96, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 7.97,  z: -2.94, w: 0.96, d: 0.96, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 10.83, z: -2.94, w: 0.96, d: 0.96, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 13.60, z: -1.95, w: 0.96, d: 0.96, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 13.90, z: -0.60, w: 0.92, d: 0.92, op: 0.38, y: 0.026, shape: 'oval' },
    { x: 9.20,  z: 0.40,  w: 1.56, d: 1.32, op: 0.44, y: 0.026, shape: 'rect' },
    // 3 座炼金训练木人偶底座
    { x: 6.4,   z: -4.1,  w: 1.62, d: 1.62, op: 0.42, y: 0.026, shape: 'oval' },
    { x: 9.8,   z: -4.3,  w: 1.62, d: 1.62, op: 0.42, y: 0.026, shape: 'oval' },
    { x: 13.1,  z: -3.9,  w: 1.62, d: 1.62, op: 0.42, y: 0.026, shape: 'oval' },
    // 西侧原有兵器架、冰水桶、艾诺记录板与 2 张原有观战长椅
    { x: -12.2,  z: -1.6,  w: 2.75, d: 1.05, op: 0.42, y: 0.026, shape: 'rect', ry: 0.35 },
    { x: -13.35, z: -0.35, w: 1.48, d: 1.48, op: 0.44, y: 0.026, shape: 'oval' },
    { x: -8.8,   z: -2.45, w: 2.75, d: 1.15, op: 0.44, y: 0.026, shape: 'rect', ry: 0.22 },
    { x: -10.8,  z: -4.6,  w: 2.45, d: 1.15, op: 0.40, y: 0.026, shape: 'rect', ry: 0.14 },
    { x: 3.4,    z: -4.6,  w: 2.45, d: 1.15, op: 0.40, y: 0.026, shape: 'rect', ry: -0.12 },
    // 4 根高大校旗石座、4 盏路灯与 4 座石灯笼
    { x: -15.4, z: -7.8, w: 1.25, d: 1.25, op: 0.40, y: -0.044, shape: 'oval' },
    { x: -3.8,  z: -8.6, w: 1.25, d: 1.25, op: 0.40, y: -0.044, shape: 'oval' },
    { x: 3.8,   z: -8.6, w: 1.25, d: 1.25, op: 0.40, y: -0.044, shape: 'oval' },
    { x: 15.4,  z: -7.8, w: 1.25, d: 1.25, op: 0.40, y: -0.044, shape: 'oval' },
    { x: -14.8, z: 4.6,  w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 14.8,  z: 4.6,  w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: -15.6, z: -4.2, w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 15.6,  z: -4.2, w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: -3.6,  z: -5.8, w: 1.15, d: 1.15, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 3.6,   z: -5.8, w: 1.15, d: 1.15, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 16.8,  z: -1.6, w: 1.15, d: 1.15, op: 0.38, y: 0.016,  shape: 'oval' },
    { x: 16.8,  z: 2.0,  w: 1.15, d: 1.15, op: 0.38, y: 0.016,  shape: 'oval' },
    // 6 座界沿角墩、4 座前景雪护墩与 3 处出口门柱
    { x: -14.2, z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: 14.2,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: -14.2, z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: 14.2,  z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: -3.0,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: 3.0,   z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: -11.5, z: 5.25,  w: 1.05, d: 1.05, op: 0.36, y: -0.044, shape: 'oval' },
    { x: -7.2,  z: 5.25,  w: 1.05, d: 1.05, op: 0.36, y: -0.044, shape: 'oval' },
    { x: 7.2,   z: 5.25,  w: 1.05, d: 1.05, op: 0.36, y: -0.044, shape: 'oval' },
    { x: 11.5,  z: 5.25,  w: 1.05, d: 1.05, op: 0.36, y: -0.044, shape: 'oval' },
    { x: -18.4, z: -2.55, w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: -18.4, z: -0.25, w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: -18.4, z: 0.35,  w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: -18.4, z: 2.65,  w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: 18.5,  z: -1.15, w: 1.45, d: 1.45, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: 18.5,  z: 1.55,  w: 1.45, d: 1.45, op: 0.40, y: 0.016,  shape: 'rect' },
  ];

  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: shadowColor,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // R7：每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.28;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 1.0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 前景雪松与冰霜枝簇随风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(safeElapsed, env);
    }

    // 2. 哥特拱券石框昼夜/闪电响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 3. 皇家蓝金演武战旗随风错相摆动
    const bannerStrength = 0.44 + wind * 1.55;
    for (let i = 0; i < drapedBanners.length; i++) {
      const item = drapedBanners[i];
      item.banner.sway(safeElapsed + item.phase, bannerStrength);
    }

    // 4. 融雪反光冰水镜滩 + 主角踏水涟漪
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(safeElapsed, env);
      if (playerMoved && safeElapsed - wp.lastStepTime > 0.32) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.88) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = safeElapsed;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 5. 接触阴影昼夜响应与覆雪/冰晶饰面微光
    const shadowScale = 0.76 + 0.24 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    sharedMats.snowCap.emissiveIntensity = 0.05 + flash * 0.44;
    sharedMats.iceAccent.emissiveIntensity = 0.22 + nightF * 0.42 + flash * 0.65;
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
