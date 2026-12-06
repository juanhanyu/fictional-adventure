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
  const { H, worldTex, texLib, sceneMeta } = ctx || {};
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
  // 纯净整石 carvedMarble / marble PBR 材质（彻底移除 stoneWall 砖缝与 ashlar 凹凸）
  // --------------------------------------------------------------------------
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? safeTex(() => worldTex.carvedMarble()) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const marbleLib = texLib && texLib.marble ? texLib.marble : null;
  const carvedMarbleMap = (carvedMarbleRaw && (carvedMarbleRaw.isTexture ? carvedMarbleRaw : carvedMarbleRaw.map))
    || (marbleLib && marbleLib.map) || null;
  const marbleNormal = (carvedMarbleRaw && (carvedMarbleRaw.normalMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.normalMap)))
    || (marblePbr && marblePbr.normalMap) || (marbleLib && marbleLib.normalMap) || null;
  const marbleBump = (carvedMarbleRaw && (carvedMarbleRaw.bumpMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.bumpMap)))
    || (marblePbr && marblePbr.bumpMap) || null;
  const marbleRough = (carvedMarbleRaw && (carvedMarbleRaw.roughnessMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.roughnessMap)))
    || (marblePbr && marblePbr.roughnessMap) || (marbleLib && marbleLib.roughnessMap) || null;

  function applyCarvedMarbleToArch(archGroup) {
    if (!archGroup || typeof archGroup.traverse !== 'function') return archGroup;
    archGroup.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      const mat = obj.material;
      if (mat.transparent || mat.metalness >= 0.5) return;
      if (carvedMarbleMap && !mat.map) mat.map = carvedMarbleMap;
      if (marbleNormal) {
        mat.normalMap = marbleNormal;
        if (mat.normalScale && typeof mat.normalScale.set === 'function') mat.normalScale.set(0.36, 0.36);
        mat.bumpMap = null;
      } else if (marbleBump) {
        mat.bumpMap = marbleBump;
        mat.bumpScale = 0.018;
      }
      if (marbleRough) mat.roughnessMap = marbleRough;
      mat.roughness = 0.44;
      mat.needsUpdate = true;
    });
    return archGroup;
  }

  const sharedMats = {
    marblePorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.36, 0.36) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.018 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.40,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e4f2,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.42, 0.42) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.020 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.48,
      metalness: 0.07,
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
  // R2：电影级远翼前景框景（|x| >= 13.4m，彻底避让 spawnX = -3.2 英雄主视野，
  //     让艾诺、比试记录板、武器架与演武场全景 100% 畅通无遮挡；零横杆穿石、零柱刺灌木）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'training_field_foreground_frame';
  group.add(fgGroup);

  const fgZArch = Math.max(fgMinZ + 2.30, 5.85);
  const snowRidgeGeo = tracker.geo(new THREE.SphereGeometry(1, 10, 8));
  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.05));
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.065, 0.38));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.36, 6));

  // 2.1 左右外翼雕花结界拱框（中心 |x| = 15.2m，内柱 |x| = 13.42m >= 12.2m，完全处于英雄视锥外侧）
  const fgArchSpecs = [
    { side: -1, x: -15.2, z: fgZArch, ry: 0.16 },
    { side: 1,  x: 15.2,  z: fgZArch, ry: -0.16 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const archW = 3.2;
    const archFrameW = 0.36;
    const archDepth = 0.48;
    const fgArch = H.createExtrudedGothicArch(tracker, {
      width: archW,
      height: 7.4,
      frameWidth: archFrameW,
      depth: archDepth,
      springRatio: 0.64,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    applyCarvedMarbleToArch(fgArch);
    fgArch.position.set(spec.x, -0.04, spec.z);
    fgArch.rotation.y = spec.ry;

    // 内侧石柱檐枕覆雪与香槟金垂饰（尺寸严格收束于石柱正面，零穿插）
    const innerPierX = -spec.side * (archW * 0.5 + archFrameW * 0.5);
    const snowPillow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    snowPillow.scale.set(0.36, 0.11, 0.32);
    snowPillow.position.set(innerPierX, 4.78, 0.02);

    const shoulderSnow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    shoulderSnow.scale.set(0.42, 0.11, 0.28);
    shoulderSnow.position.set(innerPierX * 0.82, 6.08, 0.02);
    shoulderSnow.rotation.z = spec.side * 0.36;

    const goldDrop = new THREE.Mesh(finialGeo, sharedMats.goldTrim);
    goldDrop.scale.set(0.68, 1.32, 0.68);
    goldDrop.position.set(innerPierX, 4.46, archDepth * 0.5 + 0.06);

    // 外挂锻铁托架（背板平贴石柱 +Z 外立面，横杆平行于石面悬垂，绝对零横杆刺穿石柱！）
    const fgBannerMount = new THREE.Group();
    const faceZ = archDepth * 0.5;
    fgBannerMount.position.set(innerPierX, 4.32, faceZ + 0.36);

    const backPlate = new THREE.Mesh(bracketPlateGeo, sharedMats.ironBracket);
    backPlate.position.set(0, -0.06, -0.34);
    const arm = new THREE.Mesh(bracketArmGeo, sharedMats.ironBracket);
    arm.position.set(0, 0.03, -0.17);
    const brace = new THREE.Mesh(bracketBraceGeo, sharedMats.ironBracket);
    brace.position.set(0, -0.12, -0.22);
    brace.rotation.x = 0.78;
    fgBannerMount.add(backPlate, arm, brace);

    const isLeftFg = i === 0;
    const fgBanner = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: isLeftFg ? 'banner_asra_combat' : 'banner_asra_grand',
          width: isLeftFg ? 0.82 : 1.00,
          height: isLeftFg ? 1.64 : 1.50,
          hemStyle: isLeftFg ? 'pointed' : 'straight',
          pleats: 3,
          foldDepth: 0.060,
          withRod: true,
          withFringe: true,
          withBrackets: false,
          goldColor: 0xdcb65e,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: 0.68,
          height: 2.05,
          primaryColor: '#1658eb',
          accentColor: '#e5c16b',
          emblem: 'crystal',
          pleats: 3,
          foldDepth: 0.062,
          swallowtail: true,
          fringe: true,
          withRod: true,
          anchor: 'top',
        });
    fgBannerMount.add(fgBanner);
    drapedBanners.push({ banner: fgBanner, phase: isLeftFg ? 0.4 : 2.1 });

    fgArch.add(snowPillow, shoulderSnow, goldDrop, fgBannerMount);
    fgGroup.add(fgArch);
    gothicArches.push(fgArch);
  }

  // 2.2 外翼低矮立体雪覆常青灌木簇（后撤至 z <= 4.35 且全立体多瓣造型，彻底杜绝近裁面直立平面卡片缝与石柱穿刺！）
  const shrubPineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b635e,
    roughness: 0.88,
    metalness: 0.02,
    flatShading: true,
  }));
  const shrubFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c8588,
    roughness: 0.84,
    metalness: 0.03,
    flatShading: true,
  }));
  const shrubLobeGeo = tracker.geo(new THREE.IcosahedronGeometry(0.42, 1));
  const shrubSnowGeo = tracker.geo(new THREE.SphereGeometry(0.36, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const shrubTufts = [];

  function buildSculptedSnowShrub(x, z, scale = 1.0, seed = 1) {
    const sg = new THREE.Group();
    sg.position.set(x, -0.04, z);

    const lobes = [
      { ox: 0.0,   oy: 0.30, oz: 0.0,   sx: 1.28, sy: 0.86, sz: 1.16, frost: false },
      { ox: -0.44, oy: 0.24, oz: 0.14,  sx: 0.96, sy: 0.72, sz: 0.92, frost: true  },
      { ox: 0.42,  oy: 0.25, oz: -0.10, sx: 1.02, sy: 0.74, sz: 0.94, frost: false },
      { ox: 0.10,  oy: 0.22, oz: 0.36,  sx: 0.88, sy: 0.64, sz: 0.84, frost: true  },
      { ox: -0.16, oy: 0.46, oz: -0.06, sx: 0.82, sy: 0.70, sz: 0.80, frost: false },
    ];
    for (let k = 0; k < lobes.length; k++) {
      const lb = lobes[k];
      const ang = seed * 1.13 + k * 1.37;
      const m = new THREE.Mesh(shrubLobeGeo, lb.frost ? shrubFrostMat : shrubPineMat);
      m.position.set(lb.ox * scale, lb.oy * scale, lb.oz * scale);
      m.scale.set(lb.sx * scale, lb.sy * scale, lb.sz * scale);
      m.rotation.set(Math.sin(ang) * 0.25, ang, Math.cos(ang) * 0.22);
      m.castShadow = true;
      m.receiveShadow = true;
      sg.add(m);

      // 蓬松顶雪帽自然贴合灌木球冠
      if (k < 4) {
        const cap = new THREE.Mesh(shrubSnowGeo, sharedMats.snowCap);
        cap.position.set(lb.ox * scale, (lb.oy + 0.18 * lb.sy) * scale, lb.oz * scale);
        cap.scale.set(lb.sx * 0.94 * scale, lb.sy * 0.48 * scale, lb.sz * 0.90 * scale);
        cap.rotation.y = ang * 0.6;
        cap.receiveShadow = true;
        sg.add(cap);
      }
    }

    const sh = H.createContactShadowDecal(tracker, {
      w: 1.95 * scale,
      d: 1.65 * scale,
      opacity: 0.36,
      y: 0.015,
      color: 0x101c34,
      shape: 'oval',
    });
    sg.add(sh);
    fgGroup.add(sg);
    shrubTufts.push({ group: sg, phase: seed * 0.77 });
  }

  // 严格退至 z <= 4.35 且分布于左右外翼石沿外侧（远离前景拱框柱脚 |x|=13.42, z=5.85，零穿刺！）
  const fgBushSpecs = [
    { x: -15.4, z: 4.15, scale: 1.06, seed: 701 },
    { x: -16.8, z: 3.35, scale: 0.92, seed: 709 },
    { x: -12.4, z: 4.32, scale: 0.84, seed: 719 },
    { x: 15.4,  z: 4.15, scale: 1.06, seed: 809 },
    { x: 16.8,  z: 3.35, scale: 0.92, seed: 821 },
    { x: 12.6,  z: 4.32, scale: 0.84, seed: 827 },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const b = fgBushSpecs[i];
    buildSculptedSnowShrub(b.x, b.z, b.scale, b.seed);
  }

  // 2.3 外翼高悬覆雪松枝（外移至 |x| >= 12.2m 依托外翼拱框，彻底让出英雄机位中轴与天空视野）
  function addPineBough(points, radiusStart) {
    const curve = new THREE.CatmullRomCurve3(points.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    const boughGeo = tracker.geo(new THREE.TubeGeometry(curve, 14, radiusStart, 7, false));
    const boughMesh = new THREE.Mesh(boughGeo, sharedMats.pineBark);
    fgGroup.add(boughMesh);

    for (let i = 1; i < points.length; i++) {
      const [px, py, pz] = points[i];
      const frostBit = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
      frostBit.scale.set(0.22, 0.06, 0.13);
      frostBit.position.set(px, py + radiusStart + 0.025, pz);
      fgGroup.add(frostBit);
    }
  }

  const fgZHigh = Math.max(fgMinZ + 2.15, 5.70);
  addPineBough([
    [-15.0, 5.9, fgZHigh - 0.10],
    [-13.6, 6.65, fgZHigh + 0.04],
    [-12.4, 7.05, fgZHigh + 0.14],
  ], 0.068);
  addPineBough([
    [15.0, 5.95, fgZHigh - 0.10],
    [13.6, 6.70, fgZHigh + 0.04],
    [12.4, 7.10, fgZHigh + 0.14],
  ], 0.068);

  const fgCanopySpecs = [
    { x: -13.1, y: 6.95, z: fgZHigh, style: 'snowPine',   variant: 'canopy', w: 2.65, h: 1.55, d: 1.45, layers: 7, seed: 907, sway: 0.042 },
    { x: 13.1,  y: 7.00, z: fgZHigh, style: 'snowPine',   variant: 'canopy', w: 2.65, h: 1.55, d: 1.45, layers: 7, seed: 941, sway: 0.042 },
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

  // ==========================================================================
  // R3：与 training_field.js 精确同步的环弧哥特拱廊仪旗
  //     （已彻底清除所有过时方柱托盘、直条看台梁与平直假后拱，100% 锚接真实 12 跨弧形拱廊簇柱！）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'training_field_midground_architecture';
  group.add(midGroup);

  const arcadeBays = 12;
  const arcadeSpanRad = Math.PI * 0.62;
  const arcCenterZ = 6.2;
  const arcRadiusX = 25.4;
  const arcRadiusZ = 21.4;
  const rearBannerPiers = [
    { idx: 2,  key: 'banner_asra_grand',  w: 1.02, h: 1.54, hem: 'straight', phase: 1.2 },
    { idx: 4,  key: 'banner_asra_combat', w: 0.86, h: 1.72, hem: 'pointed',  phase: 3.4 },
    { idx: 8,  key: 'banner_asra_grand',  w: 1.02, h: 1.54, hem: 'straight', phase: 0.9 },
    { idx: 10, key: 'banner_asra_combat', w: 0.86, h: 1.72, hem: 'pointed',  phase: 2.8 },
  ];

  const useRearHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < rearBannerPiers.length; i++) {
    const spec = rearBannerPiers[i];
    const frac = spec.idx / arcadeBays;
    const ang = -Math.PI * 0.5 + (frac - 0.5) * arcadeSpanRad;
    const pierX = Math.cos(ang) * arcRadiusX;
    const pierZ = arcCenterZ + Math.sin(ang) * arcRadiusZ;
    const pierRotY = -(ang + Math.PI * 0.5);

    const pierMount = new THREE.Group();
    pierMount.position.set(pierX, 4.62, pierZ);
    pierMount.rotation.y = pierRotY;

    // 簇柱朝向演武场内侧的 +Z 立面半径 0.405m，锻铁背板紧贴石面，挂臂前伸 0.44m 垂挂仪旗
    const plate = new THREE.Mesh(bracketPlateGeo, sharedMats.ironBracket);
    plate.position.set(0, -0.06, 0.42);
    const arm = new THREE.Mesh(bracketArmGeo, sharedMats.ironBracket);
    arm.position.set(0, 0.03, 0.61);
    const brace = new THREE.Mesh(bracketBraceGeo, sharedMats.ironBracket);
    brace.position.set(0, -0.12, 0.55);
    brace.rotation.x = 0.78;

    const banner = useRearHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: spec.key,
          width: spec.w,
          height: spec.h,
          hemStyle: spec.hem,
          pleats: 3,
          foldDepth: 0.062,
          withRod: true,
          withFringe: true,
          withBrackets: false,
          goldColor: 0xdcb65e,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: 0.72,
          height: 2.12,
          primaryColor: '#1658eb',
          accentColor: '#e5c16b',
          emblem: 'crest',
          pleats: 3,
          foldDepth: 0.064,
          swallowtail: true,
          fringe: true,
          withRod: true,
          anchor: 'top',
        });
    banner.position.set(0, 0, 0.80);

    pierMount.add(plate, arm, brace, banner);
    midGroup.add(pierMount);
    drapedBanners.push({ banner, phase: spec.phase });
  }

  // ==========================================================================
  // R4：地坪雪融反光冰水镜滩（3 处安全外缘位 + 主角踏水涟漪）与全场精确同步接触阴影
  // ==========================================================================
  // 4.1 3 处雪融冰水镜滩（布于演武场外缘安全行走区，避开中央六芒星霜阵、茶歇长椅与全部交互符印）
  const puddleSpecs = [
    { x: -12.45, z: 2.35, rx: 1.36, rz: 0.84, ry: 0.22,  color: 0x9ec8f4, opacity: 0.72, seed: 401 },
    { x: -7.65,  z: 2.35, rx: 1.24, rz: 0.76, ry: -0.18, color: 0x93c5fd, opacity: 0.74, seed: 503 },
    { x: 12.25,  z: 1.75, rx: 1.38, rz: 0.84, ry: 0.28,  color: 0x99c6f2, opacity: 0.72, seed: 607 },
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

  // 4.2 全场接触阴影（100% 精准同步 training_field.js 真实 8 柱、4 跨弧形看台、后移风轨、错落木人偶、长椅与欧式灯柱）
  const shadowColor = 0x101c34;
  const shadowSpecs = [
    // 8 座真实魔导结界方尖碑石柱基座
    { x: -12.0, z: -3.6,  w: 2.65, d: 2.65, op: 0.44, y: 0.026,  shape: 'oval' },
    { x: -5.5,  z: -5.4,  w: 2.65, d: 2.65, op: 0.44, y: 0.026,  shape: 'oval' },
    { x: 5.5,   z: -5.4,  w: 2.65, d: 2.65, op: 0.44, y: 0.026,  shape: 'oval' },
    { x: 12.0,  z: -3.6,  w: 2.65, d: 2.65, op: 0.44, y: 0.026,  shape: 'oval' },
    { x: -10.2, z: -7.2,  w: 2.75, d: 2.75, op: 0.42, y: -0.044, shape: 'oval' },
    { x: 10.2,  z: -7.2,  w: 2.75, d: 2.75, op: 0.42, y: -0.044, shape: 'oval' },
    { x: -13.6, z: 4.75,  w: 2.55, d: 2.55, op: 0.42, y: 0.026,  shape: 'oval' },
    { x: 13.6,  z: 4.75,  w: 2.55, d: 2.55, op: 0.42, y: 0.026,  shape: 'oval' },
    // 中央演武晶碑三层石基与雕花护碑灯墩
    { x: 0.0,   z: -5.2,  w: 6.10, d: 6.10, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: -2.45, z: -4.40, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'oval' },
    { x: 2.45,  z: -4.40, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'oval' },
    // 4 跨真实弧形古典石砌看台基座接触阴影
    { x: -13.6, z: -8.65, w: 5.55, d: 4.45, op: 0.38, y: -0.044, shape: 'rect', ry: 0.38 },
    { x: -8.6,  z: -10.45, w: 5.55, d: 4.45, op: 0.38, y: -0.044, shape: 'rect', ry: 0.16 },
    { x: 8.6,   z: -10.45, w: 5.55, d: 4.45, op: 0.38, y: -0.044, shape: 'rect', ry: -0.16 },
    { x: 13.6,  z: -8.65, w: 5.55, d: 4.45, op: 0.38, y: -0.044, shape: 'rect', ry: -0.38 },
    // 东侧后置魔导风轨 4 根立柱（z - 0.32）+ 风向标 + 黄铜校准拉杆台
    { x: 5.20,  z: -2.27, w: 0.94, d: 0.94, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 7.97,  z: -3.26, w: 0.94, d: 0.94, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 10.83, z: -3.26, w: 0.94, d: 0.94, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 13.60, z: -2.27, w: 0.94, d: 0.94, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 13.90, z: -0.60, w: 0.92, d: 0.92, op: 0.38, y: 0.026, shape: 'oval' },
    { x: 9.20,  z: 0.40,  w: 1.56, d: 1.32, op: 0.44, y: 0.026, shape: 'rect' },
    // 3 座后错位炼金训练木人偶底座
    { x: 6.75,  z: -4.35, w: 1.58, d: 1.58, op: 0.42, y: 0.026, shape: 'oval' },
    { x: 10.15, z: -4.75, w: 1.58, d: 1.58, op: 0.42, y: 0.026, shape: 'oval' },
    { x: 13.15, z: -4.95, w: 1.58, d: 1.58, op: 0.42, y: 0.026, shape: 'oval' },
    // 西侧冰水桶、艾诺记录板与 2 张间距舒展的观战长椅（已删除重复旧兵器架阴影）
    { x: -13.35, z: -0.35, w: 1.48, d: 1.48, op: 0.44, y: 0.026, shape: 'oval' },
    { x: -8.8,   z: -2.45, w: 2.75, d: 1.15, op: 0.44, y: 0.026, shape: 'rect', ry: 0.22 },
    { x: -10.1,  z: -4.75, w: 2.45, d: 1.15, op: 0.40, y: 0.026, shape: 'rect', ry: 0.14 },
    { x: 11.6,   z: 3.85,  w: 2.45, d: 1.15, op: 0.40, y: 0.026, shape: 'rect', ry: Math.PI - 0.16 },
    // 7 根高大校旗石座、4 盏欧式路灯与 4 座欧式学院石柱风灯
    { x: -16.6, z: -5.9,   w: 1.22, d: 1.22, op: 0.40, y: -0.044, shape: 'oval' },
    { x: -4.2,  z: -8.9,   w: 1.22, d: 1.22, op: 0.40, y: -0.044, shape: 'oval' },
    { x: 4.2,   z: -8.9,   w: 1.22, d: 1.22, op: 0.40, y: -0.044, shape: 'oval' },
    { x: 16.6,  z: -5.9,   w: 1.22, d: 1.22, op: 0.40, y: -0.044, shape: 'oval' },
    { x: -11.4, z: -14.55, w: 1.22, d: 1.22, op: 0.36, y: -0.044, shape: 'oval' },
    { x: 0.0,   z: -16.65, w: 1.28, d: 1.28, op: 0.36, y: -0.044, shape: 'oval' },
    { x: 11.4,  z: -14.55, w: 1.22, d: 1.22, op: 0.36, y: -0.044, shape: 'oval' },
    { x: -14.8, z: 4.6,    w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 14.8,  z: 4.6,    w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: -15.6, z: -4.2,   w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 15.6,  z: -4.2,   w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: -3.85, z: -7.25,  w: 1.15, d: 1.15, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 3.85,  z: -7.25,  w: 1.15, d: 1.15, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 16.6,  z: -1.85,  w: 1.15, d: 1.15, op: 0.38, y: 0.016,  shape: 'oval' },
    { x: 16.6,  z: 2.25,   w: 1.15, d: 1.15, op: 0.38, y: 0.016,  shape: 'oval' },
    // 6 座界沿角墩、4 座前景雪护墩与 3 处出口门柱
    { x: -14.2, z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: 14.2,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: -14.2, z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: 14.2,  z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: -3.35, z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: 3.35,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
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

    // 1. 外翼雪松枝簇与立体雪灌木随风轻曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(safeElapsed, env);
    }
    const shrubSway = 0.012 + wind * 0.024;
    for (let i = 0; i < shrubTufts.length; i++) {
      const st = shrubTufts[i];
      st.group.rotation.z = Math.sin(safeElapsed * 1.45 + st.phase) * shrubSway;
      st.group.rotation.x = Math.cos(safeElapsed * 1.12 + st.phase) * shrubSway * 0.55;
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
