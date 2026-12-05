/**
 * js/world3d/layers/capital_belltower/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 王都 · 旧钟楼与雨夜暗巷（capital_belltower）— 前景雨帘框景、中景立面精修与高反光雨洼层
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡步行区与 hero/near/props/far 四机位、全量 tracker 释放铁律：
 *   1. 清剿低模绿球：精确特征可逆隐藏原场景墙面/钟楼 110 枚 Icosahedron 扁平绿色藤球，
 *      原位换装多层手绘暗湿常春藤垂蔓（H.createLayeredFoliageCluster），dispose() 完整还原；
 *   2. R2 电影级前景雨帘石拱框景（z >= walkBounds.maxZ + 2.4，严守视野外侧边缘）：
 *      - 左右对称潮湿暗青石哥特雨拱翼（H.createExtrudedGothicArch）+ 斜挑铸铁滴水檐槽
 *      - 动态下落的前景檐下雨帘细水丝/水滴（InstancedMesh 144 缕轻盈垂直循环落雨，吃进移轴景深）
 *      - 攀附潮湿拱角的暗湿常春藤垂蔓与暖琥珀铁艺壁灯（零 PointLight）
 *   3. R3 中景旧钟楼与暗巷砖墙解积木化：
 *      - H.createExtrudedGothicArch 强化钟楼拱门/冰霜彩窗、过街尖拱洞与两侧维多利亚门窗
 *      - 湿青石扶壁石肋（PBR bumps.ashlar / roughness.ashlar 动态压低粗糙度表现雨水包浆）
 *      - 6 面雨湿沉重的旧城区深靛暗金旗帘（H.createDrapedFabricBanner）
 *   4. R4 高反光雨水积洼与全员接触阴影：
 *      - 6 处有机高反光雨水积洼（H.createWetPuddleMirror，alwaysRipple: true + 踏水波纹 + 煤气灯暖金水面微晕，
 *        精确错开原场景 5 处水洼坐标与高度，零重叠、零 Z-fighting）
 *      - 全面铺设墙根、扶壁、钟楼台基、书报亭、木箱、雨水桶、围栏、黑猫与路灯脚接触阴影贴花
 *   5. R7 雾气煤气灯体积光晕罩与 5 处冷银雨雾/暖琥珀气灯光尘（H.createSunbeamDustMotes）
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'capital_belltower_near_layer';

  const rng = makeSeededRng(20261206);
  const walkBounds = (meta && meta.walkBounds) || { minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.6 };
  const fgEdgeZ = walkBounds.maxZ + 2.65; // 5.25（远离步行区与南栏杆，严守移轴前景虚化带）

  // 共享 PBR 凹凸与粗糙度贴图引用（绝不传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 新建材质（全部由 tracker.mat 统一释放）
  const wetBluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x434f64,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.42,
    metalness: 0.12,
  }));

  const darkTrimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x526078,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.38,
    metalness: 0.14,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161c26,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.34,
    metalness: 0.86,
  }));

  const tarnishedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8964e,
    roughness: 0.34,
    metalness: 0.84,
  }));

  const fgSconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: new THREE.Color(0xffb852),
    emissiveIntensity: 1.75,
    roughness: 0.16,
  }));

  // 需随雨势动态调节雨水包浆粗糙度的石材列表
  const wetStoneEntries = [
    { mat: wetBluestoneMat, dryRough: 0.68, wetRough: 0.24 },
    { mat: darkTrimStoneMat, dryRough: 0.64, wetRough: 0.22 },
  ];

  const foliageAnimators = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const fgHaloMats = [];
  const fogConeEntries = [];

  /* ==========================================================================
   * 【零】清剿低模绿球：可逆掩隐原场景墙面与钟楼的 110 枚 Icosahedron 扁平绿球藤蔓，
   *       原位替换为通透柔和的多层手绘暗湿常春藤垂蔓（H.createLayeredFoliageCluster）
   * ========================================================================== */
  const maskedLowPolyIvy = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isInstancedMesh &&
        obj.geometry &&
        obj.geometry.type === 'IcosahedronGeometry' &&
        obj.material &&
        obj.material.color &&
        typeof obj.material.color.getHex === 'function' &&
        obj.material.color.getHex() === 0x163829
      ) {
        maskedLowPolyIvy.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  // 原位换装细腻暗湿常春藤垂蔓（4 号老宅石墙 + 旧钟楼左右扶壁 + 巷角檐壁）
  const wallIvyConfigs = [
    { x: 2.05, y: 6.15, z: -3.70, w: 1.55, h: 3.10, d: 0.34, layers: 6, seed: 301 },
    { x: 3.55, y: 5.55, z: -3.70, w: 1.75, h: 2.45, d: 0.34, layers: 6, seed: 302 },
    { x: 5.55, y: 6.75, z: -3.70, w: 1.65, h: 3.35, d: 0.36, layers: 6, seed: 303 },
    { x: 7.18, y: 7.85, z: -3.38, w: 1.32, h: 3.60, d: 0.38, layers: 6, seed: 304 },
    { x: 7.22, y: 4.35, z: -3.38, w: 1.24, h: 3.15, d: 0.36, layers: 5, seed: 305 },
    { x: 12.42, y: 7.65, z: -3.38, w: 1.32, h: 3.55, d: 0.38, layers: 6, seed: 306 },
    { x: 12.38, y: 4.15, z: -3.38, w: 1.22, h: 2.95, d: 0.36, layers: 5, seed: 307 },
    { x: -6.45, y: 5.65, z: -3.72, w: 1.38, h: 2.85, d: 0.34, layers: 5, seed: 308 },
    { x: -13.35, y: 6.10, z: -3.72, w: 1.42, h: 3.05, d: 0.34, layers: 5, seed: 309 },
  ];
  for (let i = 0; i < wallIvyConfigs.length; i++) {
    const ic = wallIvyConfigs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: ic.w,
      height: ic.h,
      depth: ic.d,
      layers: ic.layers,
      color: 0x6f967d,
      swayAmp: 0.036,
      seed: ic.seed,
      withShadow: false,
    });
    vine.position.set(ic.x, ic.y, ic.z);
    group.add(vine);
    foliageAnimators.push(vine);
  }

  /* ==========================================================================
   * 【一】R2 电影级前景雨帘石拱与滴水檐槽框景（z >= 5.0，严禁遮挡中央暗巷与 4 机位）
   * ========================================================================== */

  // 收集前缀滴水檐槽的世界空间锚点，用于精确定位动态下落的檐下雨帘水丝
  const rainEaveZones = [];

  function addForegroundRainArchWing({
    x,
    z,
    rotY,
    width = 2.1,
    height = 6.2,
    frameWidth = 0.36,
    depth = 0.48,
    hasSconce = true,
    seedBase = 100,
  }) {
    const innerSign = x < 0 ? 1 : -1;
    const wing = new THREE.Group();
    wing.position.set(x, -0.10, z);
    wing.rotation.y = rotY;

    // 1. 潮湿暗青石哥特尖拱边翼（H.createExtrudedGothicArch）
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.60,
      color: 0x455168,
      accentColor: 0xb8964e,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    if (arch.stoneMat) {
      wetStoneEntries.push({ mat: arch.stoneMat, dryRough: 0.72, wetRough: 0.25 });
    }
    wing.add(arch);

    // 实心湿青石底座墩台（深扎路面之下消除任何悬空缝）
    const spanW = width + frameWidth * 2 + 0.45;
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.56, depth + 0.42)),
      wetBluestoneMat
    );
    plinth.position.set(0, -0.18, 0);
    plinth.receiveShadow = true;
    wing.add(plinth);

    // 2. 斜挑铸铁滴水檐槽（Trough + 弧形锻铁撑托 + 滴水嘴）
    const eaveLen = width + frameWidth * 2 + 1.05;
    const eaveY = height - 0.36;
    const eaveGroup = new THREE.Group();
    eaveGroup.position.set(innerSign * 0.36, eaveY, -0.18);
    eaveGroup.rotation.z = -innerSign * 0.09; // 轻微向巷内倾斜导水

    const roofSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen, 0.10, 0.86)),
      forgedIronMat
    );
    roofSlab.rotation.x = 0.28;
    roofSlab.position.set(0, 0.16, 0.08);
    eaveGroup.add(roofSlab);

    // U 型铸铁滴水槽与铆钉压边
    const troughBack = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen + 0.12, 0.15, 0.045)),
      forgedIronMat
    );
    troughBack.position.set(0, 0.0, -0.26);
    const troughBottom = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen + 0.12, 0.045, 0.22)),
      forgedIronMat
    );
    troughBottom.position.set(0, -0.06, -0.34);
    const troughFront = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen + 0.12, 0.12, 0.04)),
      forgedIronMat
    );
    troughFront.position.set(0, -0.01, -0.44);
    const brassBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen + 0.14, 0.032, 0.048)),
      tarnishedBrassMat
    );
    brassBead.position.set(0, 0.055, -0.445);
    eaveGroup.add(troughBack, troughBottom, troughFront, brassBead);

    // 向内探出的铸铁滴水檐嘴（Spout）
    const spout = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.052, 0.068, 0.56, 8)),
      forgedIronMat
    );
    spout.rotation.z = innerSign * (Math.PI * 0.5 - 0.14);
    spout.position.set(innerSign * (eaveLen * 0.5 + 0.18), -0.04, -0.34);
    eaveGroup.add(spout);

    // 三道锻铁斜撑牛腿托架
    for (let b = -1; b <= 1; b++) {
      const bx = b * (eaveLen * 0.32);
      const brace = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, 0.52, 0.07)),
        forgedIronMat
      );
      brace.position.set(bx, -0.24, -0.18);
      brace.rotation.x = 0.62;
      eaveGroup.add(brace);
    }
    wing.add(eaveGroup);

    // 3. 攀附潮湿拱肩与滴水檐角的深绿常春藤（H.createLayeredFoliageCluster ivy）
    const ivyShoulder = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.48,
      height: 2.45,
      depth: 0.44,
      layers: 6,
      color: 0x628b72,
      swayAmp: 0.055,
      seed: seedBase + 1,
      withShadow: false,
    });
    ivyShoulder.position.set(innerSign * (width * 0.36 + frameWidth * 0.5), height - 0.65, -0.34);
    wing.add(ivyShoulder);
    foliageAnimators.push(ivyShoulder);

    const ivyLower = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.05,
      height: 1.75,
      depth: 0.36,
      layers: 5,
      color: 0x587d68,
      swayAmp: 0.048,
      seed: seedBase + 2,
      withShadow: false,
    });
    ivyLower.position.set(-innerSign * (width * 0.32), height * 0.62, -0.26);
    wing.add(ivyLower);
    foliageAnimators.push(ivyLower);

    // 4. 内侧柱身精致锻铁暖琥珀壁灯（零 PointLight，营造电影景深暖色散景）
    if (hasSconce) {
      const jambX = innerSign * (width * 0.5 + frameWidth * 0.5);
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.32, 0.05, 0.05)),
        forgedIronMat
      );
      arm.position.set(jambX - innerSign * 0.28, 3.08, -depth * 0.32);
      const hood = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.16, 0.18, 6)),
        forgedIronMat
      );
      hood.position.set(jambX - innerSign * 0.42, 3.26, -depth * 0.32);
      const lampCore = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.11, 0.08, 0.26, 6)),
        fgSconceGlowMat
      );
      lampCore.position.set(jambX - innerSign * 0.42, 3.04, -depth * 0.32);

      const hMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffb852,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(hMat);
      halo.position.set(jambX - innerSign * 0.42, 3.04, -depth * 0.36);
      halo.scale.set(2.3, 2.3, 1);
      wing.add(arm, hood, lampCore, halo);
      fgHaloMats.push(hMat);
    }

    group.add(wing);

    // 登记此拱翼滴水檐沿对应的世界坐标雨帘带
    rainEaveZones.push({
      cx: x + innerSign * 0.55,
      cz: z - 0.45,
      spanX: 1.95,
      spanZ: 1.15,
      topY: height - 0.45,
    });
    return wing;
  }

  // 主画面左右对称前景哥特雨拱翼（hero/far 两侧优雅框景，near/props 零遮挡）
  addForegroundRainArchWing({
    x: -6.85,
    z: fgEdgeZ,
    rotY: 0.50,
    width: 2.1,
    height: 6.2,
    frameWidth: 0.36,
    depth: 0.48,
    hasSconce: true,
    seedBase: 110,
  });
  addForegroundRainArchWing({
    x: 6.85,
    z: fgEdgeZ,
    rotY: -0.50,
    width: 2.1,
    height: 6.2,
    frameWidth: 0.36,
    depth: 0.48,
    hasSconce: true,
    seedBase: 120,
  });

  // 街区东西两端收边前景雨拱翼（横移探索至街尾仍延续雨帘哥特框景）
  addForegroundRainArchWing({
    x: -19.1,
    z: fgEdgeZ - 0.25,
    rotY: 0.48,
    width: 2.0,
    height: 5.9,
    frameWidth: 0.34,
    depth: 0.44,
    hasSconce: false,
    seedBase: 130,
  });
  addForegroundRainArchWing({
    x: 19.1,
    z: fgEdgeZ - 0.25,
    rotY: -0.48,
    width: 2.0,
    height: 5.9,
    frameWidth: 0.34,
    depth: 0.44,
    hasSconce: false,
    seedBase: 140,
  });

  // 2. 动态下落的前景檐下雨帘细水丝 / 水滴（InstancedMesh 144 缕垂直循环落雨，吃进移轴景深）
  const rainCurtainCount = 144;
  const rainThreadGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.011, 0.52, 4));
  const rainThreadMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xcbe4ff,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const rainCurtainInst = new THREE.InstancedMesh(rainThreadGeo, rainThreadMat, rainCurtainCount);
  rainCurtainInst.frustumCulled = false;

  const rainThreads = [];
  for (let i = 0; i < rainCurtainCount; i++) {
    // 104 缕密集挂在 4 处前景哥特雨拱滴水檐槽下；40 缕轻盈垂于左右高檐余缘营造移轴电影感
    const isOuterHigh = i >= 104;
    let rx, rz, maxY;
    if (!isOuterHigh) {
      const zone = rainEaveZones[i % rainEaveZones.length];
      rx = zone.cx + (rng() - 0.5) * zone.spanX;
      rz = zone.cz + (rng() - 0.5) * zone.spanZ;
      maxY = zone.topY + (rng() - 0.5) * 0.35;
    } else {
      const side = (i % 2 === 0) ? -1 : 1;
      rx = side * (4.8 + rng() * 10.5);
      rz = fgEdgeZ - 0.75 + (rng() - 0.5) * 0.9;
      maxY = 5.6 + rng() * 1.4;
    }
    rainThreads.push({
      x: rx,
      y: rng() * maxY,
      z: rz,
      maxY,
      vy: 4.8 + rng() * 4.2,
      lenScale: 0.65 + rng() * 0.95,
      thickScale: 0.75 + rng() * 0.65,
      phase: rng() * Math.PI * 2,
    });
  }
  group.add(rainCurtainInst);

  /* ==========================================================================
   * 【二】R3 中景旧钟楼与暗巷砖墙解积木化（斜角哥特尖拱、扶壁石肋、滴水檐与深靛暗金旗帘）
   * ========================================================================== */

  // 1. 哥特斜角尖拱大门与窗套（全部精确对齐立面 z，零遮挡既有门牌/拉索/爬梯）
  const facadeArches = [
    // (a) 旧钟楼底层主门深邃哥特尖拱门套（外宽 3.20 → 左缘 x = 8.20，精准避开 x = 8.08 的暗铃拉索）
    {
      x: 9.8, y: 0.02, z: -3.44, ry: 0,
      opts: { width: 2.60, height: 4.68, frameWidth: 0.30, depth: 0.44, springRatio: 0.58, tracery: false, pillarBases: true, withShadow: false, color: 0x4b5870, accentColor: 0xb8964e },
    },
    // (b) 旧钟楼中段冰霜彩窗外重斜角哥特石拱框（外包既有 btGothicWin）
    {
      x: 9.8, y: 7.42, z: -3.80, ry: 0,
      opts: { width: 2.02, height: 4.55, frameWidth: 0.24, depth: 0.34, springRatio: 0.64, tracery: false, pillarBases: true, withShadow: false, color: 0x4e5c75, accentColor: 0xc2a058 },
    },
    // (c) 3 号跨街过街楼哥特尖拱洞门套（拱顶 y = 5.02 精准收于星辰祭搪瓷牌 y = 5.42 下缘）
    {
      x: -2.0, y: 0.0, z: -3.44, ry: 0,
      opts: { width: 3.24, height: 5.02, frameWidth: 0.32, depth: 0.42, springRatio: 0.62, tracery: false, pillarBases: true, withShadow: false, color: 0x49566e, accentColor: 0xb8964e },
    },
    // (d) 3 号过街楼二层中窗花饰哥特尖拱套
    {
      x: -2.0, y: 6.08, z: -3.46, ry: 0,
      opts: { width: 1.24, height: 1.92, frameWidth: 0.14, depth: 0.20, springRatio: 0.62, tracery: true, pillarBases: false, color: 0x526078, accentColor: 0xb8964e },
    },
    // (e) 1 号老宅底层尖拱木门套 + 二层中窗花饰尖拱
    {
      x: -16.8, y: 0.12, z: -3.72, ry: 0,
      opts: { width: 1.56, height: 2.86, frameWidth: 0.18, depth: 0.26, springRatio: 0.64, tracery: false, pillarBases: true, color: 0x49566e, accentColor: 0xb2904c },
    },
    {
      x: -16.8, y: 4.62, z: -3.75, ry: 0,
      opts: { width: 1.12, height: 1.82, frameWidth: 0.14, depth: 0.18, springRatio: 0.60, tracery: true, pillarBases: false, color: 0x526078, accentColor: 0xb2904c },
    },
    // (f) 2 号老宅二层铁艺阳台上方中窗哥特尖拱
    {
      x: -10.0, y: 4.02, z: -3.76, ry: 0,
      opts: { width: 1.18, height: 1.92, frameWidth: 0.14, depth: 0.20, springRatio: 0.60, tracery: true, pillarBases: false, color: 0x505e76, accentColor: 0xb2904c },
    },
    // (g) 4 号老宅底层尖拱木门套（精准避开西侧旧信箱/砖洞 x = 2.8）
    {
      x: 4.1, y: 0.12, z: -3.72, ry: 0,
      opts: { width: 1.54, height: 2.86, frameWidth: 0.18, depth: 0.26, springRatio: 0.64, tracery: false, pillarBases: true, color: 0x48556c, accentColor: 0xb2904c },
    },
    // (h) 5 号老宅东跨二层窗哥特尖拱（避开 x = 15.2~17.4 的铜质排水管与消防铁梯）
    {
      x: 18.6, y: 4.10, z: -3.66, ry: 0,
      opts: { width: 1.15, height: 1.82, frameWidth: 0.14, depth: 0.20, springRatio: 0.60, tracery: true, pillarBases: false, color: 0x505e76, accentColor: 0xb2904c },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    if (archObj.stoneMat) {
      wetStoneEntries.push({ mat: archObj.stoneMat, dryRough: 0.72, wetRough: 0.26 });
    }
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 2. 暗巷立面阶梯式湿青石扶壁石肋与铸铁滴水腰檐（破除方盒建筑硬角，体现维多利亚石砌立体感）
  const pilasterSpecs = [
    { x: -13.45, z: -3.68, h: 11.2, w: 0.56, d: 0.44 },
    { x: -6.55, z: -3.68, h: 12.2, w: 0.58, d: 0.46 },
    { x: -5.60, z: -3.42, h: 12.6, w: 0.62, d: 0.52 },
    { x: 1.62, z: -3.42, h: 11.6, w: 0.60, d: 0.50 },
    { x: 6.58, z: -3.66, h: 11.4, w: 0.56, d: 0.44 },
    { x: 7.04, z: -3.38, h: 13.4, w: 0.72, d: 0.64 },
    { x: 12.56, z: -3.38, h: 13.4, w: 0.72, d: 0.64 },
    { x: 12.96, z: -3.62, h: 12.4, w: 0.58, d: 0.46 },
  ];
  const capGeo = tracker.geo(new THREE.ConeGeometry(0.46, 0.76, 4));
  const dripBandGeo = tracker.geo(new THREE.BoxGeometry(1.0, 0.14, 0.22));

  for (let i = 0; i < pilasterSpecs.length; i++) {
    const ps = pilasterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    // 底层宽石基 + 主立柱 + 中段斜收线脚 + 哥特四棱尖帽
    const base = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w + 0.18, 3.2, ps.d + 0.16)),
      wetBluestoneMat
    );
    base.position.y = 1.6;
    base.receiveShadow = true;

    const shaft = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w, ps.h - 3.2, ps.d)),
      darkTrimStoneMat
    );
    shaft.position.y = 3.2 + (ps.h - 3.2) * 0.5;
    shaft.castShadow = true;

    const belt = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w + 0.22, 0.22, ps.d + 0.22)),
      darkTrimStoneMat
    );
    belt.position.y = 3.25;

    const cap = new THREE.Mesh(capGeo, wetBluestoneMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.scale.set(ps.w * 1.1, 1.0, ps.d * 1.1);
    cap.position.y = ps.h + 0.36;

    pg.add(base, shaft, belt, cap);
    group.add(pg);
  }

  // 沿街商宅底层出挑锻铁斜檐滴水条（强化雨夜水平明暗高光边缘）
  [
    { x: -16.8, z: -3.62, len: 5.8, y: 3.42 },
    { x: 4.1, z: -3.62, len: 4.6, y: 3.42 },
    { x: 16.4, z: -3.52, len: 6.4, y: 3.45 },
  ].forEach((eave) => {
    const strip = new THREE.Mesh(dripBandGeo, forgedIronMat);
    strip.position.set(eave.x, eave.y, eave.z);
    strip.scale.set(eave.len, 1, 1);
    strip.rotation.x = 0.24;
    group.add(strip);
  });

  // 3. 悬垂雨湿沉重的旧城区深靛暗金旗帘（H.createDrapedFabricBanner）
  const bannerConfigs = [
    // 3 号过街楼拱洞两侧石墩（深靛蓝 + 暗金市政盾徽）
    { x: -4.55, y: 4.62, z: -3.32, ry: 0, w: 0.72, h: 2.18, p: '#18274c', a: '#bfa054', emblem: 'crest', fringe: true },
    { x: 0.55, y: 4.62, z: -3.32, ry: 0, w: 0.72, h: 2.18, p: '#18274c', a: '#bfa054', emblem: 'crest', fringe: true },
    // 旧钟楼高段扶壁左右深蓝冰晶长旗（呼应十三响霜蓝主题）
    { x: 7.42, y: 11.55, z: -3.32, ry: 0, w: 0.84, h: 2.95, p: '#162954', a: '#c6a75e', emblem: 'crystal', fringe: true },
    { x: 12.18, y: 11.55, z: -3.32, ry: 0, w: 0.84, h: 2.95, p: '#162954', a: '#c6a75e', emblem: 'crystal', fringe: true },
    // 西段 2 号宅角与东段 5 号宅角旧城区深靛鸢尾挂旗
    { x: -13.15, y: 6.15, z: -3.64, ry: 0, w: 0.70, h: 2.15, p: '#1d2d52', a: '#b89850', emblem: 'fleur', fringe: false },
    { x: 19.22, y: 6.20, z: -3.54, ry: 0, w: 0.70, h: 2.15, p: '#1d2d52', a: '#b89850', emblem: 'fleur', fringe: false },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bc.w,
      height: bc.h,
      primaryColor: bc.p,
      accentColor: bc.a,
      emblem: bc.emblem,
      swallowtail: true,
      fringe: bc.fringe,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 1.15 });
  }

  /* ==========================================================================
   * 【三】R4 6 处高反光有机雨水积洼（严避原场景 5 处水洼，零重叠/零 Z-fighting）+ 全员接触阴影
   * ========================================================================== */

  const puddleConfigs = [
    // 精确落于既有 5 处水洼 (-15.4, -5.2[英雄暗语], 0.6, 7.4, 13.8) 的空白青石段之间
    { x: -11.4, z: 0.95, rx: 1.62, rz: 0.86, col: 0x5c80b6, warmCol: 0xffbe5c, baseOp: 0.78, seed: 109 },
    { x: -2.15, z: -0.58, rx: 1.54, rz: 0.80, col: 0x6788be, warmCol: 0xf4a8c0, baseOp: 0.80, seed: 211 },
    { x: 3.35, z: -0.35, rx: 1.58, rz: 0.82, col: 0x5d82b8, warmCol: 0xffc060, baseOp: 0.78, seed: 317 },
    { x: 10.45, z: -0.15, rx: 1.70, rz: 0.84, col: 0x6290cc, warmCol: 0x93c5fd, baseOp: 0.80, seed: 421 },
    { x: -8.45, z: 1.55, rx: 1.36, rz: 0.70, col: 0x597cb0, warmCol: 0xffbe5c, baseOp: 0.74, seed: 523 },
    { x: 16.65, z: 0.25, rx: 1.48, rz: 0.76, col: 0x5d84ba, warmCol: 0xffc062, baseOp: 0.76, seed: 631 },
  ];

  const reflDiscGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  reflDiscGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: true,
      y: 0.015, // 严格错开既有水洼的 y=0.024，且高于路面与阴影贴花 0.009，零 Z-fighting
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);

    // 水面暖琥珀煤气灯/钟楼蓝金柔光倒影薄晕片
    const reflMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: pc.warmCol,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const reflMesh = new THREE.Mesh(reflDiscGeo, reflMat);
    reflMesh.scale.set(pc.rx * 0.86, 1, pc.rz * 0.74);
    reflMesh.position.set(pc.x, 0.018, pc.z);
    group.add(reflMesh);

    puddleEntries.push({
      puddle,
      reflMat,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      phase: i * 1.37,
      lastStepRipple: -10,
    });
  }

  // 全员深沉接触阴影贴花（H.createContactShadowDecal，彻底消除雨巷所有建筑与道具悬浮感）
  function addShadow(x, z, w, d, opacity = 0.46, shape = 'oval', y = 0.009) {
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y,
      shape,
      color: 0x060a14,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 北侧建筑墙根与扶壁底座接触阴影
  addShadow(-16.8, -3.55, 6.8, 1.45, 0.48, 'rect'); // 1 号老宅墙根
  addShadow(-10.0, -3.55, 7.0, 1.45, 0.46, 'rect'); // 2 号老宅墙根
  addShadow(-4.65, -3.32, 2.55, 1.55, 0.50, 'rect'); // 3 号过街楼左墩
  addShadow(0.65, -3.32, 2.55, 1.55, 0.50, 'rect');  // 3 号过街楼右墩
  addShadow(4.1, -3.55, 5.5, 1.45, 0.48, 'rect');    // 4 号老宅墙根
  addShadow(9.8, -3.18, 6.2, 2.15, 0.54, 'rect');    // 旧钟楼塔基与门阶
  addShadow(16.4, -3.48, 7.4, 1.50, 0.48, 'rect');   // 5 号老宅墙根

  // 街景固定物件接触阴影：书报亭、避雨长椅、黑伞、旧信箱、排水管、防撞柱
  addShadow(-11.6, -2.95, 4.15, 2.10, 0.52, 'rect'); // 暮钟旧书报亭
  addShadow(-8.6, -2.55, 2.35, 1.08, 0.44, 'rect');  // 避雨木长椅
  addShadow(-9.72, -2.42, 0.85, 0.85, 0.36, 'oval'); // 斜靠长柄黑伞
  addShadow(2.18, -3.27, 0.96, 0.96, 0.46, 'oval');  // 维多利亚暗红铸铁信箱
  addShadow(-3.78, -3.18, 0.62, 0.62, 0.42, 'oval'); // 过街拱洞左防撞柱
  addShadow(-0.22, -3.18, 0.62, 0.62, 0.42, 'oval'); // 过街拱洞右防撞柱
  addShadow(15.2, -3.38, 1.15, 0.95, 0.44, 'oval');  // 东侧排水铜管底弯

  // 既有 6 盏铁艺瓦斯路灯底座接触阴影
  [
    [-18.2, -2.60], [-13.0, -2.60], [-5.2, -2.55],
    [2.6, -2.55], [8.0, -2.65], [15.8, -2.55],
  ].forEach(([lx, lz]) => addShadow(lx, lz, 1.08, 1.08, 0.46, 'oval'));

  // 东西两端街口门墩接触阴影
  addShadow(-19.8, -2.9, 1.48, 1.48, 0.48, 'rect');
  addShadow(-19.8, 2.9, 1.48, 1.48, 0.48, 'rect');
  addShadow(19.7, -2.6, 1.38, 1.38, 0.48, 'rect');
  addShadow(19.7, 2.6, 1.38, 1.38, 0.48, 'rect');

  // 南侧前景围栏、3 只橡木雨桶、黑猫石阶与前景哥特雨拱接触阴影
  [-16.2, -11.4, -3.2, 11.2, 16.4].forEach((fx) => addShadow(fx, 3.85, 3.75, 0.92, 0.46, 'rect'));
  [[-14.2, 3.55], [4.2, 3.55], [14.0, 3.60]].forEach(([bx, bz]) => addShadow(bx, bz, 1.18, 1.18, 0.48, 'oval'));
  addShadow(5.45, 3.32, 0.88, 0.88, 0.42, 'oval', 0.168); // 黑猫坐于南路缘石顶面 y = 0.16

  /* ==========================================================================
   * 【四】R7 雾气煤气灯体积光晕锥与雨夜悬浮细水雾尘（零新增 PointLight）
   * ========================================================================== */

  // 1. 6 盏既有瓦斯路灯下方柔和体积雾光锥（薄透叠加，雨雾越浓光锥越氤氲）
  const fogConeGeo = tracker.geo(new THREE.ConeGeometry(1.75, 3.9, 18, 1, true));
  const gasLampLightSites = [
    { x: -18.2, z: -2.60, h: 4.10 },
    { x: -13.0, z: -2.60, h: 4.35 },
    { x: -5.2, z: -2.55, h: 4.45 },
    { x: 2.6, z: -2.55, h: 4.35 },
    { x: 8.0, z: -2.65, h: 4.45 },
    { x: 15.8, z: -2.55, h: 4.35 },
  ];
  for (let i = 0; i < gasLampLightSites.length; i++) {
    const ls = gasLampLightSites[i];
    const cMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffc670,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const cone = new THREE.Mesh(fogConeGeo, cMat);
    cone.position.set(ls.x, ls.h - 1.98, ls.z + 0.16);
    group.add(cone);
    fogConeEntries.push({ mat: cMat, phase: i * 1.42 });
  }

  // 2. 5 处冷银雨雾 + 暖琥珀气灯光尘（H.createSunbeamDustMotes）
  const dustConfigs = [
    // 西段书报亭与瓦斯路灯暖冷交织雾尘
    {
      x: -12.4, y: 2.55, z: -1.15, rz: -0.10,
      opts: { count: 64, width: 7.2, height: 4.6, depth: 3.8, colors: [0xffcc70, 0xffe8b0, 0x93c5fd, 0xcbe8ff], size: 19, opacity: 0.62, speed: 0.26, seed: 701 },
    },
    // 中央过街拱洞与核心雨洼雾气细尘
    {
      x: -3.2, y: 2.75, z: -0.85, rz: -0.08,
      opts: { count: 82, width: 8.4, height: 5.0, depth: 4.2, colors: [0xcbe8ff, 0x93c5fd, 0xffcc74, 0xf8b4d9], size: 20, opacity: 0.66, speed: 0.28, seed: 702 },
    },
    // 暗巷中东段信箱与告示栏煤气灯光尘
    {
      x: 3.6, y: 2.65, z: -1.05, rz: -0.06,
      opts: { count: 68, width: 7.4, height: 4.8, depth: 3.8, colors: [0xffcc70, 0xffe4a8, 0xbae6fd, 0x93c5fd], size: 19, opacity: 0.62, speed: 0.25, seed: 703 },
    },
    // 旧钟楼下蓝银霜辉与雨雾悬浮尘
    {
      x: 9.8, y: 4.45, z: -1.65, rz: 0.10,
      opts: { count: 84, width: 7.8, height: 6.4, depth: 4.4, colors: [0x93c5fd, 0xcbe8ff, 0x7dd3fc, 0xffe5a8], size: 21, opacity: 0.68, speed: 0.30, seed: 704 },
    },
    // 东段排水管与学院门墩雨雾微尘
    {
      x: 16.2, y: 2.75, z: -0.95, rz: 0.08,
      opts: { count: 58, width: 6.6, height: 4.8, depth: 3.6, colors: [0xcbe8ff, 0x93c5fd, 0xffca6e], size: 18, opacity: 0.60, speed: 0.28, seed: 705 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) — 零 GC 分配
   * ========================================================================== */
  const tmpObj = new THREE.Object3D();
  const cRainNormal = new THREE.Color(0xcbe4ff);
  const cRainFlash = new THREE.Color(0xf0f9ff);
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.10);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.38;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0.42;
    const fog = typeof safeEnv.fogDensity === 'number' ? safeEnv.fogDensity : 0.25;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 湿青石与哥特石拱 PBR 雨水包浆粗糙度联动
    const wetMix = Math.min(1, 0.40 + rain * 0.60);
    for (let i = 0; i < wetStoneEntries.length; i++) {
      const ws = wetStoneEntries[i];
      ws.mat.roughness = THREE.MathUtils.lerp(ws.dryRough, ws.wetRough, wetMix);
    }

    // 2. 前景暖琥珀壁灯与雾气光锥呼吸
    const nightBoost = 0.36 + dusk * 0.68 + night * 1.12 + fog * 0.36;
    fgSconceGlowMat.emissiveIntensity = nightBoost * 1.45 + lightning * 0.75 + Math.sin(elapsed * 3.1) * 0.14;
    for (let i = 0; i < fgHaloMats.length; i++) {
      fgHaloMats[i].opacity = Math.min(0.84, (0.28 + fog * 0.28) * nightBoost * (0.92 + 0.08 * Math.sin(elapsed * 4.2 + i * 1.7)));
    }
    for (let i = 0; i < fogConeEntries.length; i++) {
      const fc = fogConeEntries[i];
      const pulse = 0.90 + 0.10 * Math.sin(elapsed * 2.8 + fc.phase);
      fc.mat.opacity = Math.min(0.18, (0.042 + fog * 0.068 + rain * 0.025) * nightBoost * pulse);
    }

    // 3. 动态下落的前景檐下雨帘细水丝（吃进移轴景深，雨停时转为细碎檐滴）
    const activeRain = Math.max(0.28, rain);
    const windSlant = -0.04 - wind * 0.11;
    rainThreadMat.opacity = Math.min(0.76, 0.26 + activeRain * 0.42 + lightning * 0.24);
    rainThreadMat.color.copy(cRainNormal);
    if (lightning > 0.01) rainThreadMat.color.lerp(cRainFlash, lightning * 0.75);

    const speedMult = 0.72 + activeRain * 0.85;
    for (let i = 0; i < rainCurtainCount; i++) {
      const rt = rainThreads[i];
      rt.y -= rt.vy * speedMult * safeDt;
      if (rt.y < 0.06) {
        rt.y = rt.maxY;
      }
      const swayX = Math.sin(elapsed * 1.6 + rt.phase) * 0.03 * (1 + wind);
      tmpObj.position.set(rt.x + swayX, rt.y, rt.z);
      tmpObj.rotation.set(0, 0, windSlant);
      tmpObj.scale.set(rt.thickScale, rt.lenScale * (0.82 + activeRain * 0.45), rt.thickScale);
      tmpObj.updateMatrix();
      rainCurtainInst.setMatrixAt(i, tmpObj.matrix);
    }
    rainCurtainInst.instanceMatrix.needsUpdate = true;

    // 4. 暗湿常春藤垂蔓与旧城区沉重旗帘随夜风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const heavyBannerStrength = 0.34 + wind * 1.15; // 雨湿布料摆幅更沉稳
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, heavyBannerStrength);
    }

    // 5. 6 处高反光有机雨水积洼：联动雨滴涟漪 + 暖金水面倒影微颤 + 主角踏水涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.74 + rain * 0.36));
      }
      const shimmer = 0.84 + 0.16 * Math.sin(elapsed * 3.8 + pe.phase);
      pe.reflMat.opacity = Math.min(0.46, (0.14 + rain * 0.14 + night * 0.10 + dusk * 0.06) * shimmer);

      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 冷银雨雾与暖琥珀气灯光尘更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }

    // 7. 哥特石拱动态联动
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedLowPolyIvy.length; i++) {
      try {
        maskedLowPolyIvy[i].obj.visible = maskedLowPolyIvy[i].prevVisible;
      } catch (_) {}
    }
    maskedLowPolyIvy.length = 0;
    wetStoneEntries.length = 0;
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    fgHaloMats.length = 0;
    fogConeEntries.length = 0;
    rainThreads.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
