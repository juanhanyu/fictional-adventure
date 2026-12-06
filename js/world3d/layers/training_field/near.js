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
    fgArch.position.set(spec.x, 0.0, spec.z);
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

  // 2.2 外翼引擎级 3D 体积雪松与霜花灌木簇（H.createSculptedBush / H.createLayeredFoliageCluster，彻底废除低模塑料几何体）
  // 严格分布于左右外翼石沿外侧（远离前景拱框柱脚 |x|=13.42, z=5.85，零穿刺、零遮挡中轴！）
  const fgBushSpecs = [
    { x: -15.4, y: 0.0,   z: 4.15, style: 'snowPine',   w: 1.78, h: 0.96, d: 1.46, layers: 9, scale: 1.02, seed: 701, sway: 0.032 },
    { x: -16.8, y: 0.0,   z: 3.35, style: 'snowPine',   w: 1.56, h: 0.86, d: 1.32, layers: 8, scale: 0.92, seed: 709, sway: 0.030 },
    { x: -7.55, y: 0.02,  z: 4.35, style: 'frostBloom', w: 1.32, h: 0.74, d: 1.10, layers: 8, scale: 0.88, seed: 719, sway: 0.036 },
    { x: 15.4,  y: 0.0,   z: 4.15, style: 'snowPine',   w: 1.78, h: 0.96, d: 1.46, layers: 9, scale: 1.02, seed: 809, sway: 0.032 },
    { x: 16.8,  y: 0.0,   z: 3.35, style: 'snowPine',   w: 1.56, h: 0.86, d: 1.32, layers: 8, scale: 0.92, seed: 821, sway: 0.030 },
    { x: 10.95, y: 0.02,  z: 4.35, style: 'frostBloom', w: 1.42, h: 0.78, d: 1.18, layers: 8, scale: 0.88, seed: 827, sway: 0.036 },
  ];
  const useSculptedBush = typeof H.createSculptedBush === 'function';
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const b = fgBushSpecs[i];
    const bush = useSculptedBush
      ? H.createSculptedBush(tracker, {
          style: b.style,
          shape: 'mound',
          width: b.w,
          height: b.h,
          depth: b.d,
          layers: b.layers,
          scale: b.scale,
          seed: b.seed,
          color: b.style === 'frostBloom' ? 0xeef6ff : 0xffffff,
          swayAmp: b.sway,
          withShadow: true,
        })
      : H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: b.style,
          width: b.w,
          height: b.h,
          depth: b.d,
          layers: b.layers,
          scale: b.scale,
          seed: b.seed,
          color: b.style === 'frostBloom' ? 0xeef6ff : 0xffffff,
          swayAmp: b.sway,
          withShadow: true,
        });
    bush.position.set(b.x, b.y, b.z);
    fgGroup.add(bush);
    foliageClusters.push(bush);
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

  // 2.3 外翼高悬覆雪松枝（起点深锚入左右前景实心拱柱外侧石壁 |x|=13.44, y=5.35, z=5.56，彻底离开空拱洞零悬空！）
  const fgZHigh = Math.max(fgMinZ + 2.01, 5.56);
  addPineBough([
    [-13.44, 5.35, fgZHigh],
    [-12.65, 6.15, fgZHigh + 0.10],
    [-11.85, 6.68, fgZHigh + 0.20],
  ], 0.072);
  addPineBough([
    [13.44, 5.35, fgZHigh],
    [12.65, 6.20, fgZHigh + 0.10],
    [11.85, 6.72, fgZHigh + 0.20],
  ], 0.072);

  const fgCanopySpecs = [
    { x: -12.35, y: 6.55, z: fgZHigh + 0.14, style: 'snowPine', variant: 'canopy', w: 2.45, h: 1.45, d: 1.35, layers: 7, seed: 907, sway: 0.042 },
    { x: 12.35,  y: 6.60, z: fgZHigh + 0.14, style: 'snowPine', variant: 'canopy', w: 2.45, h: 1.45, d: 1.35, layers: 7, seed: 941, sway: 0.042 },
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
  // 4.1 3 处雨雪湿态冰水镜滩（仅雨天 rainIntensity >= 0.05 淡入显现，晴朗操场默认 visible = false 彻底杜绝油斑）
  const puddleSpecs = [
    { x: -12.45, z: 2.35, rx: 1.36, rz: 0.84, ry: 0.22,  color: 0x9ec8f4, opacity: 0.66, seed: 401 },
    { x: -7.65,  z: 2.35, rx: 1.24, rz: 0.76, ry: -0.18, color: 0x93c5fd, opacity: 0.68, seed: 503 },
    { x: 12.25,  z: 1.75, rx: 1.38, rz: 0.84, ry: 0.28,  color: 0x99c6f2, opacity: 0.66, seed: 607 },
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
    let dampRimMat = null;
    for (let c = 0; c < puddle.children.length; c++) {
      const ch = puddle.children[c];
      if (ch && ch.isMesh && ch.material && ch.material !== puddle.material && ch.position && ch.position.y < 0.036) {
        dampRimMat = ch.material;
        dampRimMat.opacity = 0;
        break;
      }
    }
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    puddle.visible = false;
    if (puddle.material) puddle.material.opacity = 0;
    midGroup.add(puddle);
    wetPuddles.push({
      puddle,
      dampRimMat,
      baseOp: ps.opacity,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // 4.2 全场接触阴影（100% 精准同步 training_field.js 真实 8 柱、4 跨后退弧形看台、后移风轨、3 座骑士甲人桩、长椅与欧式灯柱）
  const shadowColor = 0x101c34;
  const shadowSpecs = [
    // 8 座真实魔导结界方尖碑石柱基座（与 scenes/training_field.js 零跨路缘石、零穿看台新坐标 100% 同步）
    { x: -12.0,  z: -3.60, w: 2.65, d: 2.65, op: 0.44, y: 0.026,  shape: 'oval' },
    { x: -5.55,  z: -7.12, w: 2.65, d: 2.65, op: 0.44, y: 0.012,  shape: 'oval' },
    { x:  5.55,  z: -7.12, w: 2.65, d: 2.65, op: 0.44, y: 0.012,  shape: 'oval' },
    { x:  12.0,  z: -3.60, w: 2.65, d: 2.65, op: 0.44, y: 0.026,  shape: 'oval' },
    { x: -17.10, z: -7.75, w: 2.75, d: 2.75, op: 0.42, y: 0.012,  shape: 'oval' },
    { x:  17.10, z: -7.75, w: 2.75, d: 2.75, op: 0.42, y: 0.012,  shape: 'oval' },
    { x: -12.88, z:  3.80, w: 2.55, d: 2.55, op: 0.42, y: 0.026,  shape: 'oval' },
    { x:  12.88, z:  3.80, w: 2.55, d: 2.55, op: 0.42, y: 0.026,  shape: 'oval' },
    // 中央演武晶碑三层石基与雕花护碑灯墩
    { x: 0.0,   z: -5.2,  w: 6.10, d: 6.10, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: -2.45, z: -4.40, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'oval' },
    { x: 2.45,  z: -4.40, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'oval' },
    // 4 跨后退弧形古典石砌看台基座接触阴影（同步 scenes/training_field.js 新中心与收紧 3.0m 进深）
    { x: -13.52, z: -8.62, w: 5.05, d: 3.65, op: 0.38, y: 0.012,  shape: 'rect', ry:  0.42 },
    { x:  -8.54, z: -10.88, w: 5.35, d: 3.65, op: 0.38, y: 0.012, shape: 'rect', ry:  0.18 },
    { x:   8.54, z: -10.88, w: 5.35, d: 3.65, op: 0.38, y: 0.012, shape: 'rect', ry: -0.18 },
    { x:  13.52, z: -8.62, w: 5.05, d: 3.65, op: 0.38, y: 0.012,  shape: 'rect', ry: -0.42 },
    // 东侧后置魔导风轨 5 根加重底座立柱（u=0/0.25/0.50/0.64/1.0，左右双靶底座接触影统一补足）+ 风向标 + 黄铜校准拉杆台
    { x: 4.82,  z: -2.27, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 7.08,  z: -3.08, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 9.34,  z: -3.42, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 10.61, z: -3.31, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 13.86, z: -2.27, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 13.90, z: -0.60, w: 0.96, d: 0.96, op: 0.40, y: 0.028, shape: 'oval' },
    { x: 9.60,  z: 3.46,  w: 1.56, d: 1.32, op: 0.44, y: 0.028, shape: 'rect' },
    // 3 座解耦错落皇家骑士演武甲人桩底座（彻底远离护碑灯石座与后缘路缘石！）
    { x:  6.20, z: -4.48, w: 1.56, d: 1.56, op: 0.44, y: 0.028, shape: 'oval' },
    { x:  8.85, z: -4.55, w: 1.56, d: 1.56, op: 0.44, y: 0.028, shape: 'oval' },
    { x: 10.45, z: -4.55, w: 1.56, d: 1.56, op: 0.44, y: 0.028, shape: 'oval' },
    // 西侧冰水桶、艾诺记录板与东侧观战长椅（与 scenes/training_field.js 精确同步）
    { x: -13.35, z: -0.35, w: 1.48, d: 1.48, op: 0.44, y: 0.026, shape: 'oval' },
    { x: -8.8,   z: -2.45, w: 2.75, d: 1.15, op: 0.44, y: 0.026, shape: 'rect', ry: 0.22 },
    { x: 4.75,   z: 3.95,  w: 2.45, d: 1.15, op: 0.40, y: 0.026, shape: 'rect', ry: Math.PI - 0.12 },
    // 7 根高大校旗石座、4 盏欧式路灯与 4 座欧式学院石柱风灯（同步抬平后的 outerGround y=0.00）
    { x: -16.6, z: -5.9,   w: 1.22, d: 1.22, op: 0.40, y: 0.012, shape: 'oval' },
    { x: -4.2,  z: -8.9,   w: 1.22, d: 1.22, op: 0.40, y: 0.012, shape: 'oval' },
    { x: 4.2,   z: -8.9,   w: 1.22, d: 1.22, op: 0.40, y: 0.012, shape: 'oval' },
    { x: 16.6,  z: -5.9,   w: 1.22, d: 1.22, op: 0.40, y: 0.012, shape: 'oval' },
    { x: -11.4, z: -14.55, w: 1.22, d: 1.22, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 0.0,   z: -16.65, w: 1.28, d: 1.28, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 11.4,  z: -14.55, w: 1.22, d: 1.22, op: 0.36, y: 0.012, shape: 'oval' },
    { x: -14.8, z: 4.6,    w: 1.35, d: 1.35, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 14.8,  z: 4.6,    w: 1.35, d: 1.35, op: 0.38, y: 0.012, shape: 'oval' },
    { x: -15.6, z: -3.95,  w: 1.35, d: 1.35, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 15.6,  z: -3.95,  w: 1.35, d: 1.35, op: 0.38, y: 0.012, shape: 'oval' },
    { x: -3.85, z: -7.25,  w: 1.15, d: 1.15, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 3.85,  z: -7.25,  w: 1.15, d: 1.15, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 16.6,  z: -1.85,  w: 1.15, d: 1.15, op: 0.38, y: 0.016, shape: 'oval' },
    { x: 16.6,  z: 2.25,   w: 1.15, d: 1.15, op: 0.38, y: 0.016, shape: 'oval' },
    // 6 座界沿角墩、4 座前景雪护墩与 3 处出口门柱
    { x: -14.2, z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: 14.2,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: -14.2, z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: 14.2,  z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: -3.35, z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: 3.35,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: -11.5, z: 5.05,  w: 1.18, d: 1.18, op: 0.40, y: 0.012, shape: 'rect' },
    { x: -7.2,  z: 5.05,  w: 1.18, d: 1.18, op: 0.40, y: 0.012, shape: 'rect' },
    { x: 7.2,   z: 5.05,  w: 1.18, d: 1.18, op: 0.40, y: 0.012, shape: 'rect' },
    { x: 11.5,  z: 5.05,  w: 1.18, d: 1.18, op: 0.40, y: 0.012, shape: 'rect' },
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

    // 1. 外翼雪松枝簇与体积雪灌木随风轻曳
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

    // 4. 雨天湿态冰水镜滩门控（晴天与干雪天严格 visible = false，仅雨天 rainIntensity >= 0.05 平滑淡入 + 主角踏水涟漪）
    const rain = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
    const weatherStr = String(env.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && weatherStr !== 'snow' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.46) : 0;

    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.visible = isWet;
      if (!isWet) {
        if (wp.puddle.material) wp.puddle.material.opacity = 0;
        if (wp.dampRimMat) wp.dampRimMat.opacity = 0;
        continue;
      }
      wp.puddle.update(safeElapsed, env);
      if (wp.puddle.material) {
        wp.puddle.material.opacity = Math.min(0.68, wp.baseOp * wetBlend);
      }
      if (wp.dampRimMat) {
        wp.dampRimMat.opacity *= wetBlend;
      }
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
    sharedMats.snowCap.emissiveIntensity = Math.min(0.45, 0.05 + flash * 0.32);
    sharedMats.iceAccent.emissiveIntensity = Math.min(1.10, 0.22 + nightF * 0.42 + flash * 0.38);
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
