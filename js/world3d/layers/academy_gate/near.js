/**
 * layers/academy_gate/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 学院正门雪庭广场 — 近景框景与中景建筑精修插件层（Step B）
 *
 * 设计铁律：
 *   1. 严禁任何 import 语句，全部能力由 (THREE, ctx, built) 注入
 *   2. 严守只增不减、绝不改动原场景已有元素、绝不阻挡可行走区 (walkBounds) 与 5 处出口/交互
 *   3. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#93c5fd) · 香槟金 (#e5c16b) · 冬日寒霜银叶视觉语言
 *   4. 所有资源经 H.createTracker() 闭环回收，零 WebGL 泄漏，每帧零对象分配
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, sceneMeta, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_gate_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -20,
    maxX: 20,
    minZ: -2.8,
    maxZ: 3.4,
  };
  const fgMinZ = walkBounds.maxZ + 0.6; // 4.0m，所有前景框景严格布置于此之前方区域

  // 共享轻量辅助材质（冬日寒枝、挂旗托臂、石檐覆雪、晶莹冰棱、雪瓷石墩、鎏金链饰）
  const sharedMats = {
    frostBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x353c4a,
      roughness: 0.88,
      metalness: 0.05,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.70,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.05,
    })),
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.36,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.03,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.16,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1d2638,
      roughness: 0.38,
      metalness: 0.84,
    })),
    goldPin: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a6420),
      emissiveIntensity: 0.06,
    })),
    icicle: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff5ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.84,
    })),
  };

  const foliageClusters = [];
  const gothicArches = [];
  const drapedBanners = [];
  const wetPuddles = [];
  const puddleShimmers = [];
  const contactShadows = [];
  const courtyardMotes = [];

  // 共享冰棱与星饰几何体（零冗余分配）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(1, 1, 6));
  icicleGeo.rotateX(Math.PI); // 尖端自然朝下垂挂
  const starAccentGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  function addIcicleRow(parent, {
    startX = -0.6,
    endX = 0.6,
    y = 0,
    z = 0,
    count = 6,
    minLen = 0.22,
    maxLen = 0.56,
    radius = 0.032,
    seed = 1,
  }) {
    const n = Math.max(2, count);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const px = startX + (endX - startX) * t;
      const hash = Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1;
      const archBias = 0.68 + 0.32 * Math.sin(t * Math.PI);
      const len = (minLen + (maxLen - minLen) * hash) * archBias;
      const rad = radius * (0.72 + hash * 0.55);
      const ic = new THREE.Mesh(icicleGeo, sharedMats.icicle);
      ic.scale.set(rad, len, rad);
      ic.position.set(px, y - len * 0.5, z + (hash - 0.5) * 0.03);
      ic.rotation.y = hash * Math.PI;
      parent.add(ic);
    }
  }

  // ==========================================================================
  // 一、雪庭前景框景（z > walkBounds.maxZ + 0.6，中心视野 100% 通透）
  //     左右对称雕花哥特石柱檐角 + 覆雪常青松柏灌丛 + 上沿垂探寒梅枝簇
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'academy_gate_foreground_frame';
  group.add(fgGroup);

  // 1.1 前景左右雕花哥特石柱檐角（局部框架：紧贴 16:9 主镜头左右外缘，绝不侵入中轴与远景天空）
  const fgArchSpecs = [
    { side: -1, x: -10.15, z: Math.max(fgMinZ + 1.85, 5.85), ry: 0.22 },
    { side: 1, x: 10.15, z: Math.max(fgMinZ + 1.85, 5.85), ry: -0.22 },
  ];
  const snowRidgeGeo = tracker.geo(new THREE.SphereGeometry(1, 10, 8));
  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));

  for (const spec of fgArchSpecs) {
    const fgArch = H.createExtrudedGothicArch(tracker, {
      width: 5.6,
      height: 9.0,
      frameWidth: 0.46,
      depth: 0.62,
      springRatio: 0.62,
      color: 0xecf4ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    fgArch.position.set(spec.x, 0, spec.z);
    fgArch.rotation.y = spec.ry;

    // 石柱内侧挑檐雪枕、香槟金小尖饰、星穹锻铁涡卷托架与垂挂冰棱
    const innerPierX = -spec.side * (5.6 * 0.5 + 0.46 * 0.5);
    const snowPillow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    snowPillow.scale.set(0.46, 0.14, 0.42);
    snowPillow.position.set(innerPierX, 5.62, 0.04);
    const shoulderSnow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    shoulderSnow.scale.set(0.55, 0.15, 0.36);
    shoulderSnow.position.set(innerPierX * 0.84, 7.25, 0.02);
    shoulderSnow.rotation.z = spec.side * 0.42;
    const goldDrop = new THREE.Mesh(finialGeo, sharedMats.goldPin);
    goldDrop.scale.set(0.75, 1.45, 0.75);
    goldDrop.position.set(innerPierX, 5.36, 0.34);

    // 学院星穹锻铁花饰托架（内侧柱肩优雅卷弧 + 淡金星徽）
    const inwardDir = spec.side; // 左柱(+1朝向内), 右柱(-1朝向内) -> innerPierX 已朝内侧
    const scrollDir = -spec.side; // 由内柱身向门洞内挑出
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(innerPierX - scrollDir * 0.12, 4.45, 0.22),
      new THREE.Vector3(innerPierX - scrollDir * 0.44, 4.92, 0.24),
      new THREE.Vector3(innerPierX - scrollDir * 0.58, 5.38, 0.22),
      new THREE.Vector3(innerPierX - scrollDir * 0.28, 5.56, 0.20),
    ]);
    const scrollMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.024, 6, false)),
      sharedMats.ironBracket
    );
    const scrollRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.15, 0.018, 6, 16)),
      sharedMats.goldPin
    );
    scrollRing.position.set(innerPierX - scrollDir * 0.36, 5.18, 0.23);
    const scrollStar = new THREE.Mesh(starAccentGeo, sharedMats.goldPin);
    scrollStar.scale.set(0.55, 0.95, 0.35);
    scrollStar.position.set(innerPierX - scrollDir * 0.36, 5.18, 0.24);
    fgArch.add(snowPillow, shoulderSnow, goldDrop, scrollMesh, scrollRing, scrollStar);

    // 前景石柱内檐晶莹冰棱垂挂
    addIcicleRow(fgArch, {
      startX: innerPierX - 0.32,
      endX: innerPierX + 0.32,
      y: 5.54,
      z: 0.28,
      count: 6,
      minLen: 0.24,
      maxLen: 0.58,
      radius: 0.032,
      seed: spec.side < 0 ? 19 : 29,
    });
    void inwardDir;

    fgGroup.add(fgArch);
    gothicArches.push(fgArch);
  }

  // 1.1b 前景雪瓷栏柱间精雕学院星穹铁艺护栏（x ∈ [-12.56..-7.04] 与 [+7.04..+12.56], z = 4.25）
  function buildStarryBalustradeSpan(xStart, xEnd, zPos, seed) {
    const spanGroup = new THREE.Group();
    const len = xEnd - xStart;
    const midX = (xStart + xEnd) * 0.5;
    spanGroup.position.set(midX, 0, zPos);

    const railShadow = H.createContactShadowDecal(tracker, {
      w: len + 0.25,
      d: 0.62,
      opacity: 0.28,
      y: 0.010,
      color: 0x101c34,
      shape: 'rect',
    });
    spanGroup.add(railShadow);
    contactShadows.push({ decal: railShadow, baseOp: 0.28 });

    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.065, 0.075)), sharedMats.ironBracket);
    topBar.position.y = 0.96;
    const midBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.042, 0.055)), sharedMats.ironBracket);
    midBar.position.y = 0.78;
    const botBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.055, 0.065)), sharedMats.ironBracket);
    botBar.position.y = 0.28;
    // 顶部细长覆雪霜脊
    const topSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len - 0.12, 0.045, 0.095)), sharedMats.snowCap);
    topSnow.position.y = 1.01;
    spanGroup.add(topBar, midBar, botBar, topSnow);

    const barCount = Math.max(8, Math.round(len / 0.36));
    const balGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.68, 6));
    const ringGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 6, 12));
    for (let i = 1; i < barCount; i++) {
      const bx = -len * 0.5 + (i / barCount) * len;
      const bar = new THREE.Mesh(balGeo, sharedMats.ironBracket);
      bar.position.set(bx, 0.62, 0);
      spanGroup.add(bar);

      // 每隔 2 根嵌一枚鎏金小星环与上栏圈花饰
      if (i % 2 === 0) {
        const ring = new THREE.Mesh(ringGeo, sharedMats.goldPin);
        ring.position.set(bx, 0.87, 0);
        spanGroup.add(ring);
      }
    }

    // 栏杆正中圣阿斯拉星穹锻铁花饰圆徽
    const emblemRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.020, 8, 20)), sharedMats.goldPin);
    emblemRing.position.set(0, 0.55, 0);
    const emblemInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.014, 6, 16)), sharedMats.ironBracket);
    emblemInner.position.set(0, 0.55, 0);
    const emblemStar = new THREE.Mesh(starAccentGeo, sharedMats.goldPin);
    emblemStar.scale.set(0.85, 0.85, 0.35);
    emblemStar.position.set(0, 0.55, 0);
    spanGroup.add(emblemRing, emblemInner, emblemStar);

    // 栏杆下缘零星细巧冰棱
    addIcicleRow(spanGroup, {
      startX: -len * 0.44,
      endX: len * 0.44,
      y: 0.92,
      z: 0.04,
      count: 10,
      minLen: 0.12,
      maxLen: 0.26,
      radius: 0.016,
      seed,
    });

    fgGroup.add(spanGroup);
  }
  buildStarryBalustradeSpan(-12.56, -7.04, 4.25, 41);
  buildStarryBalustradeSpan(7.04, 12.56, 4.25, 53);

  // 1.2 前景左右底部覆雪常青松柏与寒霜花灌丛（z = 4.75 ~ 5.85，压稳画面底角纵深）
  const fgBushSpecs = [
    // 左侧松柏群与冰霜低丛
    { x: -7.45, z: Math.max(fgMinZ + 1.15, 5.15), style: 'snowPine', variant: 'bush', w: 2.85, h: 2.05, d: 2.0, layers: 8, seed: 301 },
    { x: -9.55, z: Math.max(fgMinZ + 0.75, 4.75), style: 'snowPine', variant: 'bush', w: 3.1, h: 2.35, d: 2.15, layers: 8, seed: 307 },
    { x: -6.35, z: Math.max(fgMinZ + 1.85, 5.85), style: 'frostBloom', variant: 'bush', w: 1.85, h: 1.2, d: 1.45, layers: 6, seed: 311, color: 0xeef7ff },
    { x: -14.2, z: Math.max(fgMinZ + 1.15, 5.15), style: 'snowPine', variant: 'bush', w: 3.05, h: 2.15, d: 2.1, layers: 7, seed: 317 },
    // 右侧对称松柏群与冰霜低丛
    { x: 7.45, z: Math.max(fgMinZ + 1.15, 5.15), style: 'snowPine', variant: 'bush', w: 2.85, h: 2.05, d: 2.0, layers: 8, seed: 401 },
    { x: 9.55, z: Math.max(fgMinZ + 0.75, 4.75), style: 'snowPine', variant: 'bush', w: 3.1, h: 2.35, d: 2.15, layers: 8, seed: 409 },
    { x: 6.35, z: Math.max(fgMinZ + 1.85, 5.85), style: 'frostBloom', variant: 'bush', w: 1.85, h: 1.2, d: 1.45, layers: 6, seed: 419, color: 0xeef7ff },
    { x: 14.2, z: Math.max(fgMinZ + 1.15, 5.15), style: 'snowPine', variant: 'bush', w: 3.05, h: 2.15, d: 2.1, layers: 7, seed: 431 },
  ];
  for (const b of fgBushSpecs) {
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
    cluster.position.set(b.x, 0, b.z);
    fgGroup.add(cluster);
    foliageClusters.push(cluster);
  }

  // 1.3 前景上沿与侧上方覆雪松枝 + 冬日寒霜冰花枝簇（配实木覆霜曲枝骨架，杜绝悬空与亮粉违和）
  function addFrostBough(points, radiusStart) {
    const curve = new THREE.CatmullRomCurve3(points.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    const boughGeo = tracker.geo(new THREE.TubeGeometry(curve, 16, radiusStart, 7, false));
    const boughMesh = new THREE.Mesh(boughGeo, sharedMats.frostBark);
    fgGroup.add(boughMesh);

    // 曲枝背脊微覆薄雪点缀
    for (let i = 1; i < points.length; i++) {
      const [px, py, pz] = points[i];
      const frostBit = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
      frostBit.scale.set(0.24, 0.065, 0.14);
      frostBit.position.set(px, py + radiusStart + 0.03, pz);
      fgGroup.add(frostBit);
    }
  }

  const fgZHigh = Math.max(fgMinZ + 1.65, 5.65);
  // 左侧上探覆雪松枝与寒霜花侧枝
  addFrostBough([
    [-9.4, 5.8, fgZHigh - 0.15],
    [-7.6, 7.1, fgZHigh + 0.02],
    [-6.1, 7.65, fgZHigh + 0.14],
    [-4.85, 7.82, fgZHigh + 0.22],
  ], 0.075);
  addFrostBough([
    [-8.6, 4.9, fgZHigh - 0.18],
    [-7.4, 5.55, fgZHigh - 0.06],
    [-6.35, 5.72, fgZHigh + 0.04],
  ], 0.055);
  // 右侧上探覆雪松枝与寒霜花侧枝（错落高度形成冬日清雅框景）
  addFrostBough([
    [9.4, 6.0, fgZHigh - 0.15],
    [7.65, 7.25, fgZHigh + 0.02],
    [6.15, 7.75, fgZHigh + 0.14],
    [4.95, 7.92, fgZHigh + 0.22],
  ], 0.075);
  addFrostBough([
    [8.6, 5.1, fgZHigh - 0.18],
    [7.45, 5.72, fgZHigh - 0.06],
    [6.4, 5.9, fgZHigh + 0.04],
  ], 0.055);

  const fgCanopySpecs = [
    // 左上角覆雪常青松针 + 雪白冰蓝寒霜花簇 + 垂落霜枝（彻底去除亮粉，与雪庭冰蓝一体）
    { x: -6.45, y: 7.7, z: fgZHigh, style: 'snowPine', variant: 'canopy', w: 3.35, h: 2.05, d: 1.85, layers: 9, seed: 503, color: 0xf4faff, sway: 0.048 },
    { x: -5.15, y: 7.78, z: fgZHigh + 0.2, style: 'frostBloom', variant: 'canopy', w: 2.35, h: 1.5, d: 1.35, layers: 8, seed: 509, color: 0xf2f8ff, sway: 0.056 },
    { x: -6.65, y: 5.68, z: fgZHigh - 0.02, style: 'frostBloom', variant: 'canopy', w: 2.05, h: 1.4, d: 1.25, layers: 7, seed: 521, color: 0xdbeafe, sway: 0.050 },
    { x: -6.85, y: 7.35, z: fgZHigh - 0.15, style: 'frostBloom', variant: 'vine', w: 1.45, h: 2.05, d: 0.45, layers: 4, seed: 523, color: 0xbae6fd, sway: 0.058 },
    // 右上角覆雪常青松针 + 雪白冰蓝寒霜花簇 + 垂落霜枝
    { x: 6.5, y: 7.8, z: fgZHigh, style: 'snowPine', variant: 'canopy', w: 3.35, h: 2.05, d: 1.85, layers: 9, seed: 601, color: 0xf4faff, sway: 0.048 },
    { x: 5.2, y: 7.88, z: fgZHigh + 0.2, style: 'frostBloom', variant: 'canopy', w: 2.35, h: 1.5, d: 1.35, layers: 8, seed: 607, color: 0xf2f8ff, sway: 0.056 },
    { x: 6.7, y: 5.85, z: fgZHigh - 0.02, style: 'frostBloom', variant: 'canopy', w: 2.0, h: 1.35, d: 1.25, layers: 7, seed: 613, color: 0xdbeafe, sway: 0.050 },
    { x: 6.85, y: 7.45, z: fgZHigh - 0.15, style: 'frostBloom', variant: 'vine', w: 1.45, h: 2.0, d: 0.45, layers: 4, seed: 619, color: 0xbae6fd, sway: 0.058 },
  ];
  for (const c of fgCanopySpecs) {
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
  // 二、中景学院正门与雪瓷石坪精修
  //     2.1 斜角哥特圣晶拱券（主校门重门券 + 四跨侧翼圣晶花窗拱廊 + 东连廊门券）
  //     2.2 圣阿斯拉皇家蓝+金纹褶皱长旗（寒风错相缓摆）
  //     2.3 石阶下雪庭融雪冰水镜滩（含主角踩水动态涟漪）
  //     2.4 全场门柱、雕像基座、石阶转角与设施环境光遮蔽接触阴影
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'academy_gate_midground_polish';
  group.add(midGroup);

  // 2.1.1 主校门斜角雪瓷哥特圣晶重门拱券（严丝合缝嵌于内主双塔 x=±3.65 间，顶拱石恰好承托校徽圆盘底部）
  const mainGateArch = H.createExtrudedGothicArch(tracker, {
    width: 5.66,
    height: 8.15,
    frameWidth: 0.42,
    depth: 0.52,
    springRatio: 0.64,
    color: 0xebf4ff,
    accentColor: 0xe5c16b,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  mainGateArch.position.set(0, 0.42, -7.12);
  midGroup.add(mainGateArch);
  gothicArches.push(mainGateArch);

  // 2.1.2 侧翼院墙四座斜角哥特圣晶花窗拱券（紧贴锻铁围栏后方 z = -7.92，形成精致双层透景）
  const wingArchSpecs = [
    // 内侧翼（主塔 x=±3.65 与副塔 x=±8.60 之间）
    { x: -6.21, y: 1.24, z: -7.92, width: 2.75, height: 4.15, frameWidth: 0.30, depth: 0.42 },
    { x: 6.21, y: 1.24, z: -7.92, width: 2.75, height: 4.15, frameWidth: 0.30, depth: 0.42 },
    // 外侧翼（副塔 x=±8.60 外侧围墙中段）
    { x: -13.65, y: 1.24, z: -7.92, width: 3.1, height: 3.85, frameWidth: 0.28, depth: 0.40 },
    { x: 13.65, y: 1.24, z: -7.92, width: 3.1, height: 3.85, frameWidth: 0.28, depth: 0.40 },
  ];
  for (const wa of wingArchSpecs) {
    const arch = H.createExtrudedGothicArch(tracker, {
      width: wa.width,
      height: wa.height,
      frameWidth: wa.frameWidth,
      depth: wa.depth,
      springRatio: 0.58,
      color: 0xeaf2fc,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cobalt',
      pillarBases: true,
      withShadow: false,
    });
    arch.position.set(wa.x, wa.y, wa.z);
    midGroup.add(arch);
    gothicArches.push(arch);
  }

  // 2.1.3 东侧学院连廊入口（academy_cloister 出口外圈）增补精致斜角哥特门券
  const cloisterGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 2.68,
    height: 6.22,
    frameWidth: 0.32,
    depth: 0.44,
    springRatio: 0.66,
    color: 0xebf4ff,
    accentColor: 0xe5c16b,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: true,
  });
  cloisterGothicArch.position.set(19.12, 0, 0.2);
  cloisterGothicArch.rotation.y = -Math.PI * 0.5;
  midGroup.add(cloisterGothicArch);
  gothicArches.push(cloisterGothicArch);

  // 2.1.4 中景主门双塔/副塔雕花石檐霜饰与晶莹冰棱垂挂 + 侧翼院墙底部覆雪冬绿丛
  for (const side of [-1, 1]) {
    // 内主双塔（x = ±3.65, z = -7.6）前檐霜饰与冰棱
    const mainCorniceSnow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.04, 0.11, 0.26)),
      sharedMats.snowCap
    );
    mainCorniceSnow.position.set(side * 3.65, 7.22, -6.68);
    midGroup.add(mainCorniceSnow);
    addIcicleRow(midGroup, {
      startX: side * 3.65 - 0.84,
      endX: side * 3.65 + 0.84,
      y: 6.74,
      z: -6.60,
      count: 9,
      minLen: 0.24,
      maxLen: 0.56,
      radius: 0.030,
      seed: side < 0 ? 71 : 83,
    });

    // 外副双塔（x = ±8.6, z = -7.6）檐口霜饰与冰棱
    const sideCorniceSnow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.68, 0.09, 0.22)),
      sharedMats.snowCap
    );
    sideCorniceSnow.position.set(side * 8.6, 5.50, -6.82);
    midGroup.add(sideCorniceSnow);
    addIcicleRow(midGroup, {
      startX: side * 8.6 - 0.68,
      endX: side * 8.6 + 0.68,
      y: 5.06,
      z: -6.78,
      count: 7,
      minLen: 0.20,
      maxLen: 0.44,
      radius: 0.026,
      seed: side < 0 ? 97 : 109,
    });
  }
  // 主校门铁艺横梁下缘精致垂冰（避让中轴校徽视线，清晰点缀近景特写）
  addIcicleRow(midGroup, {
    startX: -2.35,
    endX: 2.35,
    y: 6.38,
    z: -7.40,
    count: 14,
    minLen: 0.18,
    maxLen: 0.42,
    radius: 0.024,
    seed: 127,
  });
  // 侧翼哥特花窗拱券窗台霜雪条与垂冰
  for (let wi = 0; wi < wingArchSpecs.length; wi++) {
    const wa = wingArchSpecs[wi];
    const sillSnow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wa.width + 0.36, 0.08, 0.24)),
      sharedMats.snowCap
    );
    sillSnow.position.set(wa.x, wa.y + 0.04, wa.z + 0.24);
    midGroup.add(sillSnow);
    addIcicleRow(midGroup, {
      startX: wa.x - wa.width * 0.42,
      endX: wa.x + wa.width * 0.42,
      y: wa.y + wa.height * 0.58 - 0.08,
      z: wa.z + 0.25,
      count: 6,
      minLen: 0.14,
      maxLen: 0.32,
      radius: 0.020,
      seed: 140 + wi * 11,
    });
  }

  // 院墙外翼脚下零星低矮覆雪松柏/寒霜花丛（消除墙基生硬切线，完全位于 z <= -6.8）
  const wallBaseFoliageSpecs = [
    { x: -11.4, z: -6.92, style: 'snowPine', w: 1.9, h: 1.25, d: 1.15, seed: 701 },
    { x: 11.4, z: -6.92, style: 'snowPine', w: 1.9, h: 1.25, d: 1.15, seed: 709 },
    { x: -16.1, z: -6.82, style: 'frostBloom', w: 1.65, h: 1.0, d: 1.05, seed: 719, color: 0xeef7ff },
    { x: 16.1, z: -6.82, style: 'frostBloom', w: 1.65, h: 1.0, d: 1.05, seed: 727, color: 0xeef7ff },
  ];
  for (const wf of wallBaseFoliageSpecs) {
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: wf.style,
      width: wf.w,
      height: wf.h,
      depth: wf.d,
      layers: 6,
      seed: wf.seed,
      color: wf.color ?? 0xf4faff,
      swayAmp: 0.028,
      withShadow: true,
    });
    cl.position.set(wf.x, 0, wf.z);
    midGroup.add(cl);
    foliageClusters.push(cl);
  }

  // 2.1.5 石阶两侧低矮雪瓷护边墩与鎏金链饰（沿仪典中轴外缘优雅导引，零碰撞狮鹫座/喷泉/报到碑/walkBounds）
  const bollardFootGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.14, 0.36));
  const bollardShaftGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.56, 0.24));
  const bollardBlueGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.11, 0.26));
  const bollardCapGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.08, 0.30));
  const bollardFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const chainBeadGeo = tracker.geo(new THREE.SphereGeometry(0.022, 6, 6));

  const bollardZs = [-4.86, -3.82, -2.88];
  const bollardXs = [2.46, 2.54, 2.54];
  const bollardHeights = [0.90, 0.84, 0.82];

  for (const side of [-1, 1]) {
    const chainAnchors = [];
    for (let bi = 0; bi < bollardZs.length; bi++) {
      const bx = side * bollardXs[bi];
      const bz = bollardZs[bi];
      const bh = bollardHeights[bi];
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);

      const bShadow = H.createContactShadowDecal(tracker, {
        w: 0.78,
        d: 0.78,
        opacity: 0.38,
        y: 0.011,
        color: 0x101c34,
        shape: 'rect',
      });
      bg.add(bShadow);
      contactShadows.push({ decal: bShadow, baseOp: 0.38 });

      const foot = new THREE.Mesh(bollardFootGeo, sharedMats.porcelain);
      foot.position.y = 0.07;
      foot.receiveShadow = true;
      const shaft = new THREE.Mesh(bollardShaftGeo, sharedMats.porcelain);
      shaft.scale.y = (bh - 0.28) / 0.56;
      shaft.position.y = 0.14 + (bh - 0.28) * 0.5;
      shaft.castShadow = true;
      const blueRing = new THREE.Mesh(bollardBlueGeo, sharedMats.royalBlue);
      blueRing.position.y = bh * 0.56;
      const cap = new THREE.Mesh(bollardCapGeo, sharedMats.porcelain);
      cap.position.y = bh - 0.10;
      const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.016, 6, 14)), sharedMats.goldPin);
      goldRing.rotation.x = Math.PI * 0.5;
      goldRing.position.y = bh - 0.05;
      const finial = new THREE.Mesh(bollardFinialGeo, sharedMats.goldPin);
      finial.scale.set(0.85, 1.32, 0.85);
      finial.position.y = bh + 0.04;
      const topFrost = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
      topFrost.scale.set(0.13, 0.04, 0.13);
      topFrost.position.set(side * 0.04, bh - 0.04, 0.03);
      bg.add(foot, shaft, blueRing, cap, goldRing, finial, topFrost);

      midGroup.add(bg);
      chainAnchors.push(new THREE.Vector3(bx, bh - 0.16, bz));
    }

    // 悬垂鎏金链饰（优雅悬链线 + 金属链节珠点）
    for (let ci = 0; ci < chainAnchors.length - 1; ci++) {
      const a = chainAnchors[ci];
      const b = chainAnchors[ci + 1];
      const midPt = new THREE.Vector3(
        (a.x + b.x) * 0.5,
        Math.min(a.y, b.y) - 0.22,
        (a.z + b.z) * 0.5
      );
      const q1 = new THREE.Vector3().lerpVectors(a, midPt, 0.52);
      q1.y -= 0.03;
      const q2 = new THREE.Vector3().lerpVectors(midPt, b, 0.48);
      q2.y -= 0.03;
      const chainCurve = new THREE.CatmullRomCurve3([a, q1, midPt, q2, b]);
      const chainMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(chainCurve, 14, 0.014, 6, false)),
        sharedMats.goldPin
      );
      midGroup.add(chainMesh);

      for (let k = 1; k <= 5; k++) {
        const pt = chainCurve.getPoint(k / 6);
        const bead = new THREE.Mesh(chainBeadGeo, sharedMats.goldPin);
        bead.position.copy(pt);
        midGroup.add(bead);
      }
    }

    // 石阶两翼阶梯雪瓷低矮护边条（严密避开狮鹫基座 x >= 2.69 与红蓝长毯 x <= 1.35）
    const cheek0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.24, 0.62)), sharedMats.porcelain);
    cheek0.position.set(side * 2.50, 0.28, -5.56);
    const cheek0Gold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.25, 0.04, 0.65)), sharedMats.goldPin);
    cheek0Gold.position.set(side * 2.50, 0.41, -5.56);
    const cheek1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.24, 0.58)), sharedMats.porcelain);
    cheek1.position.set(side * 2.50, 0.42, -6.20);
    const cheek1Gold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.25, 0.04, 0.61)), sharedMats.goldPin);
    cheek1Gold.position.set(side * 2.50, 0.55, -6.20);
    midGroup.add(cheek0, cheek0Gold, cheek1, cheek1Gold);
  }

  // 2.2 飘扬的圣阿斯拉皇家蓝+金纹褶皱长旗（H.createDrapedFabricBanner，与原扁平挂旗错位排布）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 0.56));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.46, 6));

  const bannerSpecs = [
    // 主门内侧迎宾斜角长旗（悬于内主双塔前内转角石墩，面向仪典中轴迎客）
    { x: -2.68, y: 5.65, z: -6.68, ry: 0.48, width: 0.78, height: 2.55, emblem: 'crystal', phase: 0.0, bracketZ: -0.28 },
    { x: 2.68, y: 5.65, z: -6.68, ry: -0.48, width: 0.78, height: 2.55, emblem: 'crystal', phase: 1.4, bracketZ: -0.28 },
    // 两侧外翼圣晶拱廊护旗（稳固锚接于外翼哥特拱券石柱，与 6 座火炬立柱错位）
    { x: -11.82, y: 3.92, z: -7.42, ry: 0.04, width: 0.72, height: 2.15, emblem: 'crest', phase: 2.2, bracketZ: -0.28 },
    { x: -15.48, y: 3.92, z: -7.42, ry: 0.04, width: 0.72, height: 2.15, emblem: 'crest', phase: 3.6, bracketZ: -0.28 },
    { x: 11.82, y: 3.92, z: -7.42, ry: -0.04, width: 0.72, height: 2.15, emblem: 'crest', phase: 0.8, bracketZ: -0.28 },
    { x: 15.48, y: 3.92, z: -7.42, ry: -0.04, width: 0.72, height: 2.15, emblem: 'crest', phase: 2.9, bracketZ: -0.28 },
    // 前景石柱正面仪典飘旗（牢牢挂于前景哥特石柱内侧柱面，呼应中景皇家蓝金视觉语言）
    { x: -7.12, y: 6.08, z: Math.max(fgMinZ + 1.52, 5.52), ry: 0.22, width: 0.82, height: 2.35, emblem: 'crystal', phase: 1.9, bracketZ: -0.26 },
    { x: 7.12, y: 6.08, z: Math.max(fgMinZ + 1.52, 5.52), ry: -0.22, width: 0.82, height: 2.35, emblem: 'crystal', phase: 4.1, bracketZ: -0.26 },
  ];

  for (const bs of bannerSpecs) {
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    mount.rotation.y = bs.ry;

    // 精致铸铁斜撑托臂，将横杆与后方石壁稳固连接
    const arm = new THREE.Mesh(bracketArmGeo, sharedMats.ironBracket);
    arm.position.set(0, 0.03, bs.bracketZ);
    const brace = new THREE.Mesh(bracketBraceGeo, sharedMats.ironBracket);
    brace.position.set(0, -0.14, bs.bracketZ * 0.95);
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
    midGroup.add(mount);
    drapedBanners.push({ banner, phase: bs.phase });
  }

  // 2.3 石阶下雪庭融雪冰水镜滩（3 处错落点缀，避开所有地砖罗盘/红毯/交互符印）
  const puddleSpecs = [
    // ① 东侧石阶与雪堆交界融雪镜滩（紧邻校门石阶东翼与雪堆脚下）
    { x: 6.95, z: -4.15, rx: 1.32, rz: 0.84, ry: 0.22, color: 0x9ec8f4, opacity: 0.72, seed: 107 },
    // ② 西雪庭喷泉前融雪镜滩（承接喷泉微雾，倒映雪瓷柱与晨空）
    { x: -4.35, z: 0.35, rx: 1.38, rz: 0.88, ry: -0.18, color: 0x99c6f2, opacity: 0.74, seed: 211 },
    // ③ 东雪庭前坪融雪镜滩（与西滩形成对角光影平衡）
    { x: 4.45, z: 0.85, rx: 1.24, rz: 0.78, ry: 0.31, color: 0x9ac5f0, opacity: 0.70, seed: 319 },
  ];
  for (const ps of puddleSpecs) {
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.016,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    midGroup.add(puddle);

    // 水镜涟漪微光反射增强层（Additive 天光倒影波纹 + 踩水扩散星芒，零每帧 GC）
    const shimmerGeo = tracker.geo(new THREE.CircleGeometry(1.0, 32));
    shimmerGeo.rotateX(-Math.PI * 0.5);
    const shimmerMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      uniforms: {
        uTime: { value: 0 },
        uTint: { value: new THREE.Color(0xdbeafe) },
        uIntensity: { value: 0.34 },
        uRain: { value: 0 },
        uSplash: { value: 0 },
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
        uniform vec3 uTint;
        uniform float uIntensity;
        uniform float uRain;
        uniform float uSplash;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float edgeMask = smoothstep(0.98, 0.32, r);
          float streak = sin(p.x * 16.0 + uTime * 1.65) * cos(p.y * 12.0 - uTime * 1.25);
          float glint = smoothstep(0.45, 0.98, streak * 0.5 + 0.5);
          float ambientRing = smoothstep(0.07, 0.0, abs(fract(r * 2.8 - uTime * 0.36) - 0.5)) * (0.22 + uRain * 0.55 + uSplash * 0.85);
          float alpha = edgeMask * (glint * 0.32 + ambientRing * 0.42 + 0.08) * uIntensity;
          gl_FragColor = vec4(uTint, clamp(alpha, 0.0, 0.65));
        }
      `,
    }));
    const shimmerMesh = new THREE.Mesh(shimmerGeo, shimmerMat);
    shimmerMesh.scale.set(ps.rx * 0.88, 1, ps.rz * 0.88);
    shimmerMesh.position.set(ps.x, 0.020, ps.z);
    shimmerMesh.rotation.y = ps.ry;
    shimmerMesh.renderOrder = 3;
    midGroup.add(shimmerMesh);
    puddleShimmers.push({ mat: shimmerMat, splash: 0 });

    wetPuddles.push({
      puddle,
      shimmerIdx: puddleShimmers.length - 1,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // 2.3b 贯穿主校门雪庭的中近景柔亮雪晶/淡金微尘带（H.createSunbeamDustMotes）
  if (typeof H.createSunbeamDustMotes === 'function') {
    const midGateMotes = H.createSunbeamDustMotes(tracker, {
      count: isSoftware ? 42 : 84,
      width: 14.8,
      height: 6.2,
      depth: 5.4,
      colors: [0xf8fcff, 0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xfef3c7],
      size: 20,
      opacity: 0.60,
      speed: 0.24,
      seed: 701,
    });
    midGateMotes.position.set(0, 3.25, -3.75);
    if (midGateMotes.points) midGateMotes.points.renderOrder = 3;
    midGroup.add(midGateMotes);
    courtyardMotes.push(midGateMotes);

    const forePlazaMotes = H.createSunbeamDustMotes(tracker, {
      count: isSoftware ? 32 : 64,
      width: 12.4,
      height: 4.5,
      depth: 4.4,
      colors: [0xf2f8ff, 0xbae6fd, 0x7dd3fc, 0xfde68a],
      size: 18,
      opacity: 0.50,
      speed: 0.20,
      seed: 733,
    });
    forePlazaMotes.position.set(0, 2.35, 1.55);
    if (forePlazaMotes.points) forePlazaMotes.points.renderOrder = 3;
    midGroup.add(forePlazaMotes);
    courtyardMotes.push(forePlazaMotes);
  }

  // 2.4 全场门柱、雕像基座、石阶转角与广场设施接触阴影（H.createContactShadowDecal）
  const shadowColor = 0x101c34;
  const shadowSpecs = [
    // 主校门 4 座大理石塔墩基座
    { x: -3.65, z: -7.6, w: 3.15, d: 3.15, op: 0.44, y: 0.011, shape: 'rect' },
    { x: 3.65, z: -7.6, w: 3.15, d: 3.15, op: 0.44, y: 0.011, shape: 'rect' },
    { x: -8.6, z: -7.6, w: 2.7, d: 2.7, op: 0.42, y: 0.011, shape: 'rect' },
    { x: 8.6, z: -7.6, w: 2.7, d: 2.7, op: 0.42, y: 0.011, shape: 'rect' },
    // 门楼前左右迎宾狮鹫石像基座（z = -5.65）
    { x: -3.65, z: -5.65, w: 2.85, d: 2.95, op: 0.45, y: 0.012, shape: 'rect' },
    { x: 3.65, z: -5.65, w: 2.85, d: 2.95, op: 0.45, y: 0.012, shape: 'rect' },
    // 正门三层仪典石阶转角与前缘压地阴影
    { x: -4.15, z: -5.22, w: 1.65, d: 1.05, op: 0.36, y: 0.011, shape: 'rect' },
    { x: 4.15, z: -5.22, w: 1.65, d: 1.05, op: 0.36, y: 0.011, shape: 'rect' },
    { x: 0, z: -5.08, w: 8.9, d: 0.72, op: 0.28, y: 0.046, shape: 'rect' },
    { x: -3.98, z: -5.86, w: 1.2, d: 0.65, op: 0.28, y: 0.168, shape: 'rect' },
    { x: 3.98, z: -5.86, w: 1.2, d: 0.65, op: 0.28, y: 0.168, shape: 'rect' },
    { x: -3.78, z: -6.48, w: 1.1, d: 0.58, op: 0.26, y: 0.308, shape: 'rect' },
    { x: 3.78, z: -6.48, w: 1.1, d: 0.58, op: 0.26, y: 0.308, shape: 'rect' },
    // 两侧雪瓷院墙基础压角阴影
    { x: -6.2, z: -7.45, w: 3.9, d: 1.25, op: 0.34, y: 0.010, shape: 'rect' },
    { x: 6.2, z: -7.45, w: 3.9, d: 1.25, op: 0.34, y: 0.010, shape: 'rect' },
    { x: -13.7, z: -7.45, w: 9.3, d: 1.25, op: 0.32, y: 0.010, shape: 'rect' },
    { x: 13.7, z: -7.45, w: 9.3, d: 1.25, op: 0.32, y: 0.010, shape: 'rect' },
    // 喷泉、报到碑、狮鹫铭牌与录取红榜亭基座
    { x: -4.8, z: -3.9, w: 4.85, d: 4.85, op: 0.38, y: 0.029, shape: 'oval' },
    { x: 4.8, z: -3.45, w: 3.25, d: 3.25, op: 0.42, y: 0.012, shape: 'oval' },
    { x: 9.6, z: -3.35, w: 1.65, d: 1.65, op: 0.38, y: 0.011, shape: 'oval' },
    { x: -10.4, z: -3.35, w: 3.25, d: 1.25, op: 0.38, y: 0.011, shape: 'rect', ry: 0.18 },
    // 6 座对称魔导火炬立柱基座
    { x: -5.4, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.011, shape: 'oval' },
    { x: 5.4, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.011, shape: 'oval' },
    { x: -10.2, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.011, shape: 'oval' },
    { x: 10.2, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.011, shape: 'oval' },
    { x: -14.8, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.011, shape: 'oval' },
    { x: 14.8, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.011, shape: 'oval' },
    // 东连廊拱门门柱与西牌坊木柱
    { x: 19.6, z: -1.55, w: 1.55, d: 1.55, op: 0.40, y: 0.011, shape: 'rect' },
    { x: 19.6, z: 1.95, w: 1.55, d: 1.55, op: 0.40, y: 0.011, shape: 'rect' },
    { x: -19.8, z: -2.55, w: 0.95, d: 0.95, op: 0.36, y: 0.011, shape: 'oval' },
    { x: -19.8, z: -1.05, w: 0.95, d: 0.95, op: 0.36, y: 0.011, shape: 'oval' },
    // 前景雪瓷栏柱、雕花长椅与 6 座铸铁路灯底座
    { x: -12.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.011, shape: 'rect' },
    { x: -6.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.011, shape: 'rect' },
    { x: 6.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.011, shape: 'rect' },
    { x: 12.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.011, shape: 'rect' },
    { x: -13.4, z: 2.25, w: 2.35, d: 1.15, op: 0.34, y: 0.011, shape: 'rect', ry: Math.PI + 0.18 },
    { x: 13.4, z: 2.25, w: 2.35, d: 1.15, op: 0.34, y: 0.011, shape: 'rect', ry: Math.PI - 0.18 },
    { x: -6.05, z: 2.85, w: 1.15, d: 1.15, op: 0.34, y: 0.011, shape: 'oval' },
    { x: 6.05, z: 2.85, w: 1.15, d: 1.15, op: 0.34, y: 0.011, shape: 'oval' },
    { x: -13.6, z: -2.2, w: 1.15, d: 1.15, op: 0.34, y: 0.011, shape: 'oval' },
    { x: 13.6, z: -2.2, w: 1.15, d: 1.15, op: 0.34, y: 0.011, shape: 'oval' },
    { x: -15.2, z: 2.6, w: 1.1, d: 1.1, op: 0.32, y: 0.011, shape: 'oval' },
    { x: 15.8, z: -3.2, w: 1.1, d: 1.1, op: 0.32, y: 0.011, shape: 'oval' },
  ];

  for (const s of shadowSpecs) {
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
  // 三、每帧动态联动 update(dt, elapsed, env) 与资源回收 dispose() —— 零每帧 GC
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;
  const shimmerDayCol = new THREE.Color(0xe0f2fe);
  const shimmerDuskCol = new THREE.Color(0xffd2a0);
  const shimmerNightCol = new THREE.Color(0x93c5fd);
  const tmpShimmerCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.28;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 1.0;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const rain = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 前景松柏与寒霜花枝簇随寒风柔和摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(elapsed, env);
    }

    // 2. 侧翼圣晶哥特拱券花窗昼夜与雷电光晕响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(elapsed, env);
    }

    // 3. 圣阿斯拉皇家蓝金褶皱长旗寒风错相缓摆
    const bannerStrength = 0.42 + wind * 1.45;
    for (let i = 0; i < drapedBanners.length; i++) {
      const item = drapedBanners[i];
      item.banner.sway(elapsed + item.phase, bannerStrength);
    }

    // 4. 融雪冰水镜滩天色反射、微光涟漪增幅与主角踏水涟漪
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    tmpShimmerCol.copy(shimmerDayCol);
    if (duskF > 0.01) tmpShimmerCol.lerp(shimmerDuskCol, duskF * 0.72);
    if (nightF > 0.01) tmpShimmerCol.lerp(shimmerNightCol, nightF * 0.65);
    const shimmerInt = Math.min(0.75, 0.26 + sunF * 0.14 + duskF * 0.16 + nightF * 0.18 + flash * 0.35);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(elapsed, env);
      const sh = puddleShimmers[wp.shimmerIdx];
      if (playerMoved && elapsed - wp.lastStepTime > 0.34) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.88) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = elapsed;
          if (sh) sh.splash = 1.0;
        }
      }
      if (sh) {
        sh.splash = Math.max(0, sh.splash - safeDt * 1.35);
        sh.mat.uniforms.uTime.value = elapsed;
        sh.mat.uniforms.uTint.value.copy(tmpShimmerCol);
        sh.mat.uniforms.uIntensity.value = shimmerInt;
        sh.mat.uniforms.uRain.value = rain;
        sh.mat.uniforms.uSplash.value = sh.splash;
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 5. 中近景雪晶微尘带缓慢升腾呼吸
    for (let i = 0; i < courtyardMotes.length; i++) {
      courtyardMotes[i].update(safeDt, elapsed, env);
    }

    // 6. 接触阴影、冰棱微芒与覆雪反光随昼夜雷电响应
    const shadowScale = 0.76 + 0.24 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    sharedMats.snowCap.emissiveIntensity = 0.05 + flash * 0.45;
    sharedMats.icicle.emissiveIntensity = 0.16 + sunF * 0.14 + nightF * 0.28 + flash * 1.4;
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
