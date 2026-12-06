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
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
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
  const fgMinZ = walkBounds.maxZ + 0.6;

  // 共享精细 PBR 材质（冷灰褐古木枝干、压控白昼不过曝雪瓷石材、哑光覆雪、香槟金）
  const barkRaw = worldTex && typeof worldTex.bark === 'function' ? worldTex.bark('ancient') : null;
  const barkMap = barkRaw && barkRaw.isTexture ? barkRaw : (barkRaw && barkRaw.map ? barkRaw.map : null);
  const sharedMats = {
    weatheredBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6e6055,
      ...(barkMap ? { map: barkMap } : {}),
      roughness: 0.88,
      metalness: 0.03,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      roughness: 0.80,
      metalness: 0.01,
      emissive: new THREE.Color(0xbcd6f4),
      emissiveIntensity: 0.0,
    })),
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4e1f0,
      roughness: 0.56,
      metalness: 0.03,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.0,
    })),
    stoneShadow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b93b5,
      roughness: 0.78,
      metalness: 0.04,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1652d6,
      roughness: 0.46,
      metalness: 0.14,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1f2838,
      roughness: 0.42,
      metalness: 0.82,
    })),
    goldPin: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d284,
      roughness: 0.28,
      metalness: 0.72,
      emissive: new THREE.Color(0x6b4c14),
      emissiveIntensity: 0.12,
    })),
    pineDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2c564f,
      roughness: 0.86,
      metalness: 0.02,
    })),
    pineMid: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x457870,
      roughness: 0.84,
      metalness: 0.02,
    })),
    pineFrost: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2d8ec,
      roughness: 0.78,
      metalness: 0.02,
    })),
  };

  // 隐藏 H.createExtrudedGothicArch 顶心孤立黄菱形（杜绝孤立黄菱形穿帮！）
  function stripIsolatedOctaGems(obj) {
    if (!obj || typeof obj.traverse !== 'function') return;
    obj.traverse((child) => {
      if (child && child.isMesh && child.geometry && child.geometry.type === 'OctahedronGeometry') {
        child.visible = false;
      }
    });
  }

  /** 立体蓬松双翼微弯雪松针叶/寒霜花簇几何（零纸片 X 交叉、零橡胶球 DodecahedronGeometry！） */
  function buildCuppedTwinSprigGeo() {
    const buildVane = (rotY, rotX, sx, sy) => {
      const p = new THREE.PlaneGeometry(sx, sy, 2, 2);
      const pos = p.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        pos.setZ(i, (0.24 - (x * x + y * y)) * 0.16);
      }
      if (rotX) p.rotateX(rotX);
      if (rotY) p.rotateY(rotY);
      p.computeVertexNormals();
      return p;
    };
    const a = buildVane(0, 0.08, 1.0, 1.0);
    const b = buildVane(1.04, 0.34, 0.94, 0.92);
    const posA = a.attributes.position.array;
    const posB = b.attributes.position.array;
    const normA = a.attributes.normal.array;
    const normB = b.attributes.normal.array;
    const uvA = a.attributes.uv.array;
    const uvB = b.attributes.uv.array;
    const idxA = a.index.array;
    const idxB = b.index.array;
    const vertA = posA.length / 3;

    const mergedPos = new Float32Array(posA.length + posB.length);
    mergedPos.set(posA, 0);
    mergedPos.set(posB, posA.length);
    const mergedNorm = new Float32Array(normA.length + normB.length);
    mergedNorm.set(normA, 0);
    mergedNorm.set(normB, normA.length);
    const mergedUv = new Float32Array(uvA.length + uvB.length);
    mergedUv.set(uvA, 0);
    mergedUv.set(uvB, uvA.length);
    const mergedIdx = new Uint16Array(idxA.length + idxB.length);
    mergedIdx.set(idxA, 0);
    for (let i = 0; i < idxB.length; i++) mergedIdx[idxA.length + i] = idxB[i] + vertA;

    a.dispose();
    b.dispose();

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
    geo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
    return tracker.geo(geo);
  }

  const twinSprigGeo = buildCuppedTwinSprigGeo();
  const hiddenCoreGeo = tracker.geo(new THREE.SphereGeometry(1, 8, 6));
  const hiddenCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d3f35,
    roughness: 0.94,
    metalness: 0.01,
  }));

  const pineSprigTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('snowPine')
    : null;
  const frostSprigTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('frostBloom')
    : null;

  const shrubPineDeepMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x2c564f }),
    color: 0x9abdb2,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const shrubPineMidMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x457870 }),
    color: 0xd0e8e0,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.80,
    metalness: 0.02,
  }));
  const shrubPineFrostTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0xc2d8ec }),
    color: 0xf2f8ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
    metalness: 0.02,
  }));
  const shrubFrostBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(frostSprigTex ? { map: frostSprigTex } : { color: 0xbfe2fc }),
    color: 0xe6f4ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
    metalness: 0.02,
  }));

  const softShrubs = [];

  /** 高密度多层霜松针叶 + 寒霜花簇灌木构建器（微缩隐藏深绿内芯 <=0.30×，零橡胶球、零棉花糖白球！） */
  function buildSculptedSnowCedarShrub({ width = 2.0, height = 1.4, depth = 1.5, seed = 1, withShadow = true } = {}) {
    const g = new THREE.Group();
    let s = (seed * 937 + 19) >>> 0;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    if (withShadow) {
      const sh = H.createContactShadowDecal(tracker, {
        w: width * 1.05,
        d: depth * 1.05,
        opacity: 0.38,
        y: 0.018,
        color: 0x101c34,
        shape: 'oval',
      });
      g.add(sh);
      contactShadows.push({ decal: sh, baseOp: 0.38 });
    }

    // 底部真实木质灌丛主干
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.095, height * 0.42, 7)), sharedMats.weatheredBark);
    stem.position.y = height * 0.21;
    g.add(stem);

    // 隐藏式深松绿微缩核心（严格 <= 0.30× 灌木尺度，仅用于托底消空洞，绝不外露成球！）
    const crown = new THREE.Group();
    const core = new THREE.Mesh(hiddenCoreGeo, hiddenCoreMat);
    core.position.set(0, height * 0.34, 0);
    core.scale.set(width * 0.26, height * 0.24, depth * 0.26);
    crown.add(core);

    // 3 层高密度霜松针叶簇（下层深松绿外扩裙摆 -> 中层饱满松针穹冠 -> 顶梢薄霜针叶簇）
    const tiers = [
      { count: 10, yFrac: 0.30, radFrac: 0.36, sizeFrac: 0.56, pitch: 0.32, mat: shrubPineDeepMat },
      { count: 9, yFrac: 0.56, radFrac: 0.26, sizeFrac: 0.50, pitch: 0.22, mat: shrubPineMidMat },
      { count: 6, yFrac: 0.80, radFrac: 0.13, sizeFrac: 0.42, pitch: 0.10, mat: shrubPineFrostTopMat },
    ];
    const baseDim = Math.max(width, depth);
    for (const tier of tiers) {
      for (let i = 0; i < tier.count; i++) {
        const a = (i / tier.count) * Math.PI * 2 + rnd() * 0.48 + tier.yFrac * 2.7;
        const r = tier.radFrac * (0.52 + rnd() * 0.58);
        const sprig = new THREE.Mesh(twinSprigGeo, tier.mat);
        sprig.position.set(
          Math.cos(a) * width * r,
          height * (tier.yFrac + (rnd() - 0.5) * 0.11),
          Math.sin(a) * depth * r
        );
        const sc = baseDim * tier.sizeFrac * (0.82 + rnd() * 0.34);
        sprig.scale.set(sc, sc * (0.74 + rnd() * 0.22), sc * 0.88);
        sprig.rotation.set(
          (rnd() - 0.5) * 0.42 + tier.pitch * Math.sin(a),
          a + (rnd() - 0.5) * 0.8,
          (rnd() - 0.5) * 0.36 - tier.pitch * Math.cos(a)
        );
        sprig.castShadow = true;
        sprig.receiveShadow = true;
        crown.add(sprig);
      }
    }

    // 点缀少量通透冰蓝寒霜花簇于中上层外梢
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2 + seed * 0.61 + rnd() * 0.5;
      const bloom = new THREE.Mesh(twinSprigGeo, shrubFrostBloomMat);
      bloom.position.set(
        Math.cos(a) * width * (0.20 + rnd() * 0.14),
        height * (0.58 + rnd() * 0.24),
        Math.sin(a) * depth * (0.20 + rnd() * 0.14)
      );
      const bSc = baseDim * (0.30 + rnd() * 0.12);
      bloom.scale.set(bSc, bSc * 0.88, bSc * 0.88);
      bloom.rotation.set((rnd() - 0.5) * 0.45, a + 0.4, (rnd() - 0.5) * 0.4);
      crown.add(bloom);
    }

    g.add(crown);
    softShrubs.push({ group: crown, phase: seed * 0.83 });
    return g;
  }

  const gothicArches = [];
  const wetPuddles = [];
  const puddleShimmers = [];
  const contactShadows = [];
  const courtyardMotes = [];

  // ==========================================================================
  // 一、雪庭前景框景（外退至 x = ±12.60 彻底消除左右 20px 惨白切边与金矛戳屏！）
  //     精雕带柱础/凹槽/倒角哥特石柱 + 立体雪松灌木（已彻底移除画外无枝悬空蓝花探枝与边缘挂旗）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'academy_gate_foreground_frame';
  group.add(fgGroup);

  // 1.1 前景左右精雕哥特石柱檐角（外退至 x = ±12.6，彻底杜绝默认视野边缘 20px 惨白切边！）
  const fgArchSpecs = [
    { side: -1, x: -12.6, z: Math.max(fgMinZ + 1.85, 5.85), ry: 0.20 },
    { side: 1, x: 12.6, z: Math.max(fgMinZ + 1.85, 5.85), ry: -0.20 },
  ];

  for (const spec of fgArchSpecs) {
    const fgArch = H.createExtrudedGothicArch(tracker, {
      width: 5.6,
      height: 9.0,
      frameWidth: 0.46,
      depth: 0.62,
      springRatio: 0.62,
      color: 0xd4e1f0,
      accentColor: 0xf0d284,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    stripIsolatedOctaGems(fgArch);
    fgArch.position.set(spec.x, 0, spec.z);
    fgArch.rotation.y = spec.ry;

    // 精雕内侧柱身阶梯石柱础、竖向双凹槽与倒角冠檐（彻底告别光面大白方块！）
    const innerPierX = -spec.side * (5.6 * 0.5 + 0.46 * 0.5);
    const pierPlinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.28, 0.94)), sharedMats.stoneShadow);
    pierPlinthA.position.set(innerPierX, 0.14, 0);
    const pierPlinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.24, 0.82)), sharedMats.porcelain);
    pierPlinthB.position.set(innerPierX, 0.40, 0);
    const pierPlinthGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.05, 0.86)), sharedMats.goldPin);
    pierPlinthGold.position.set(innerPierX, 0.54, 0);
    // 柱面双条垂直雕花凹槽（增加博物馆级石刻明暗起伏）
    [-0.12, 0.12].forEach((fx) => {
      const flute = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 4.45, 0.05)), sharedMats.stoneShadow);
      flute.position.set(innerPierX + fx, 2.95, 0.32);
      fgArch.add(flute);
    });
    // 柱肩挑出雕花倒角线脚檐口
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.18, 0.86)), sharedMats.porcelain);
    pierCap.position.set(innerPierX, 5.56, 0);
    const pierCapGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.05, 0.90)), sharedMats.goldPin);
    pierCapGold.position.set(innerPierX, 5.44, 0);

    // 内柱肩纤细锻铁卷草托架（零孤立黄菱形、零悬空 UFO 雪盘、零锯齿冰凌！）
    const scrollDir = -spec.side;
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(innerPierX - scrollDir * 0.12, 4.45, 0.22),
      new THREE.Vector3(innerPierX - scrollDir * 0.44, 4.92, 0.24),
      new THREE.Vector3(innerPierX - scrollDir * 0.58, 5.36, 0.22),
      new THREE.Vector3(innerPierX - scrollDir * 0.28, 5.52, 0.20),
    ]);
    const scrollMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.022, 6, false)),
      sharedMats.ironBracket
    );
    const scrollRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.14, 0.016, 6, 16)),
      sharedMats.goldPin
    );
    scrollRing.position.set(innerPierX - scrollDir * 0.36, 5.18, 0.23);

    fgArch.add(pierPlinthA, pierPlinthB, pierPlinthGold, pierCap, pierCapGold, scrollMesh, scrollRing);
    fgGroup.add(fgArch);
    gothicArches.push(fgArch);
  }

  // 1.1b 前景雪瓷栏柱间精雕学院星穹铁艺护栏（删除粗糙方雪条与细锯齿冰凌！）
  function buildStarryBalustradeSpan(xStart, xEnd, zPos) {
    const spanGroup = new THREE.Group();
    const len = xEnd - xStart;
    const midX = (xStart + xEnd) * 0.5;
    spanGroup.position.set(midX, 0, zPos);

    const railShadow = H.createContactShadowDecal(tracker, {
      w: len + 0.25,
      d: 0.62,
      opacity: 0.28,
      y: 0.018,
      color: 0x101c34,
      shape: 'rect',
    });
    spanGroup.add(railShadow);
    contactShadows.push({ decal: railShadow, baseOp: 0.28 });

    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.065, 0.08)), sharedMats.ironBracket);
    topBar.position.y = 0.96;
    const topGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len - 0.06, 0.022, 0.05)), sharedMats.goldPin);
    topGold.position.y = 1.00;
    const midBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.042, 0.055)), sharedMats.ironBracket);
    midBar.position.y = 0.78;
    const botBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.055, 0.065)), sharedMats.ironBracket);
    botBar.position.y = 0.28;
    spanGroup.add(topBar, topGold, midBar, botBar);

    const barCount = Math.max(8, Math.round(len / 0.36));
    const balGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.68, 8));
    const ringGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 6, 14));
    for (let i = 1; i < barCount; i++) {
      const bx = -len * 0.5 + (i / barCount) * len;
      const bar = new THREE.Mesh(balGeo, sharedMats.ironBracket);
      bar.position.set(bx, 0.62, 0);
      spanGroup.add(bar);
      if (i % 2 === 0) {
        const ring = new THREE.Mesh(ringGeo, sharedMats.goldPin);
        ring.position.set(bx, 0.87, 0);
        spanGroup.add(ring);
      }
    }

    // 栏杆正中精雕星穹圆徽
    const emblemRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.020, 8, 22)), sharedMats.goldPin);
    emblemRing.position.set(0, 0.55, 0);
    const emblemInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.014, 6, 18)), sharedMats.ironBracket);
    emblemInner.position.set(0, 0.55, 0);
    spanGroup.add(emblemRing, emblemInner);

    fgGroup.add(spanGroup);
  }
  buildStarryBalustradeSpan(-12.56, -7.04, 4.25);
  buildStarryBalustradeSpan(7.04, 12.56, 4.25);

  // 1.2 前景左右底部立体柔软雪松小灌木（彻底替代交叉硬纸板 X 十字！）
  const fgShrubSpecs = [
    { x: -8.35, z: Math.max(fgMinZ + 1.15, 5.15), w: 2.35, h: 1.65, d: 1.65, seed: 301 },
    { x: -10.5, z: Math.max(fgMinZ + 0.85, 4.85), w: 2.65, h: 1.85, d: 1.75, seed: 307 },
    { x: -14.6, z: Math.max(fgMinZ + 1.15, 5.15), w: 2.75, h: 1.95, d: 1.85, seed: 317 },
    { x: 8.35, z: Math.max(fgMinZ + 1.15, 5.15), w: 2.35, h: 1.65, d: 1.65, seed: 401 },
    { x: 10.5, z: Math.max(fgMinZ + 0.85, 4.85), w: 2.65, h: 1.85, d: 1.75, seed: 409 },
    { x: 14.6, z: Math.max(fgMinZ + 1.15, 5.15), w: 2.75, h: 1.95, d: 1.85, seed: 431 },
  ];
  for (const sb of fgShrubSpecs) {
    const shrub = buildSculptedSnowCedarShrub({ width: sb.w, height: sb.h, depth: sb.d, seed: sb.seed, withShadow: true });
    shrub.position.set(sb.x, 0, sb.z);
    fgGroup.add(shrub);
  }

  // 1.3 已移除画外高悬探枝 fgBranches（中景蓝樱树与远景雪山钟塔已构成自然通透天际画框，杜绝左上角无枝悬浮蓝花团）

  // ==========================================================================
  // 二、中景学院正门精修（保留通透雪松庭院铁栅栏纵深：彻底取消铁栅栏后方红紫马赛克彩窗与细锯齿冰凌！）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'academy_gate_midground_polish';
  group.add(midGroup);

  // 2.1.1 主校门斜角雪瓷哥特重门石拱券（隐去孤立黄菱形，贴合门楼石墩）
  const mainGateArch = H.createExtrudedGothicArch(tracker, {
    width: 5.66,
    height: 8.15,
    frameWidth: 0.42,
    depth: 0.52,
    springRatio: 0.64,
    color: 0xd4e1f0,
    accentColor: 0xf0d284,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  stripIsolatedOctaGems(mainGateArch);
  mainGateArch.position.set(0, 0.42, -7.12);
  midGroup.add(mainGateArch);
  gothicArches.push(mainGateArch);

  // 2.1.3 东侧学院连廊入口外圈斜角哥特石拱券
  const cloisterGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 2.68,
    height: 6.22,
    frameWidth: 0.32,
    depth: 0.44,
    springRatio: 0.66,
    color: 0xd4e1f0,
    accentColor: 0xf0d284,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: true,
  });
  stripIsolatedOctaGems(cloisterGothicArch);
  cloisterGothicArch.position.set(19.12, 0, 0.2);
  cloisterGothicArch.rotation.y = -Math.PI * 0.5;
  midGroup.add(cloisterGothicArch);
  gothicArches.push(cloisterGothicArch);

  // 院墙外翼脚下低矮立体雪松灌丛（0 交叉硬纸板 X 十字！）
  const wallBaseShrubSpecs = [
    { x: -11.4, z: -6.92, w: 1.75, h: 1.05, d: 1.05, seed: 701 },
    { x: 11.4, z: -6.92, w: 1.75, h: 1.05, d: 1.05, seed: 709 },
    { x: -16.1, z: -6.82, w: 1.55, h: 0.92, d: 0.98, seed: 719 },
    { x: 16.1, z: -6.82, w: 1.55, h: 0.92, d: 0.98, seed: 727 },
  ];
  for (const wf of wallBaseShrubSpecs) {
    const cl = buildSculptedSnowCedarShrub({ width: wf.w, height: wf.h, depth: wf.d, seed: wf.seed, withShadow: true });
    cl.position.set(wf.x, 0, wf.z);
    midGroup.add(cl);
  }

  // 2.1.5 石阶两侧低矮雪瓷护边墩与鎏金链饰（圆润旋体柱头替代孤立黄菱形，删除碎雪球）
  const bollardFootGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.14, 0.36));
  const bollardShaftGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.56, 0.24));
  const bollardBlueGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.10, 0.26));
  const bollardCapGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.08, 0.30));
  const bollardFinialGeo = tracker.geo(new THREE.SphereGeometry(0.072, 16, 12));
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
        opacity: 0.36,
        y: 0.018,
        color: 0x101c34,
        shape: 'rect',
      });
      bg.add(bShadow);
      contactShadows.push({ decal: bShadow, baseOp: 0.36 });

      const foot = new THREE.Mesh(bollardFootGeo, sharedMats.stoneShadow);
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
      const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.016, 8, 16)), sharedMats.goldPin);
      goldRing.rotation.x = Math.PI * 0.5;
      goldRing.position.y = bh - 0.05;
      const finial = new THREE.Mesh(bollardFinialGeo, sharedMats.goldPin);
      finial.scale.set(0.95, 1.15, 0.95);
      finial.position.y = bh + 0.04;
      bg.add(foot, shaft, blueRing, cap, goldRing, finial);

      midGroup.add(bg);
      chainAnchors.push(new THREE.Vector3(bx, bh - 0.16, bz));
    }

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

  // 2.2 已移除屏幕边缘前景挂旗 bannerSpecs（x = ±8.68，消除左右边缘金色挂旗矛头戳屏穿帮）

  // 2.3 仅在雨天显形的地面融雪镜滩（晴朗天气下严格隐藏 visible = false，彻底消灭晴天奶白肥皂水糊斑！）
  const puddleSpecs = [
    { x: 6.95, z: -4.15, rx: 1.25, rz: 0.80, ry: 0.22, color: 0x7baae0, opacity: 0.56, seed: 107 },
    { x: -4.35, z: 0.35, rx: 1.28, rz: 0.82, ry: -0.18, color: 0x78a8de, opacity: 0.58, seed: 211 },
    { x: 4.45, z: 0.85, rx: 1.18, rz: 0.74, ry: 0.31, color: 0x79a6dc, opacity: 0.54, seed: 319 },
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
      y: 0.017,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    puddle.visible = false;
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

  // 2.3b 中近景极轻柔雪晶微尘带（低调通透不糊建筑）
  if (typeof H.createSunbeamDustMotes === 'function') {
    const midGateMotes = H.createSunbeamDustMotes(tracker, {
      count: isSoftware ? 28 : 52,
      width: 14.4,
      height: 5.8,
      depth: 5.0,
      colors: [0xeef6ff, 0xbae6fd, 0x93c5fd, 0xfef3c7],
      size: 16,
      opacity: 0.30,
      speed: 0.22,
      seed: 701,
    });
    midGateMotes.position.set(0, 3.25, -3.75);
    if (midGateMotes.points) midGateMotes.points.renderOrder = 3;
    midGroup.add(midGateMotes);
    courtyardMotes.push(midGateMotes);
  }

  // 2.4 全场门柱、雕像基座、石阶转角与设施接地阴影（精准同步喷泉 -5.65 / 报到碑 5.65 / 火炬 ±8.15..±16.0 / 外轴路灯！）
  const shadowColor = 0x101c34;
  const shadowSpecs = [
    // 主校门 4 座大理石塔墩基座
    { x: -3.65, z: -7.6, w: 3.15, d: 3.15, op: 0.44, y: 0.018, shape: 'rect' },
    { x: 3.65, z: -7.6, w: 3.15, d: 3.15, op: 0.44, y: 0.018, shape: 'rect' },
    { x: -8.6, z: -7.6, w: 2.7, d: 2.7, op: 0.42, y: 0.018, shape: 'rect' },
    { x: 8.6, z: -7.6, w: 2.7, d: 2.7, op: 0.42, y: 0.018, shape: 'rect' },
    // 门楼前左右迎宾狮鹫石像基座（z = -5.65）
    { x: -3.65, z: -5.65, w: 2.85, d: 2.95, op: 0.45, y: 0.019, shape: 'rect' },
    { x: 3.65, z: -5.65, w: 2.85, d: 2.95, op: 0.45, y: 0.019, shape: 'rect' },
    // 正门三层仪典石阶转角与前缘压地阴影
    { x: -4.15, z: -5.22, w: 1.65, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: 4.15, z: -5.22, w: 1.65, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: 0, z: -5.08, w: 8.9, d: 0.72, op: 0.28, y: 0.019, shape: 'rect' },
    // 两侧雪瓷院墙基础压角阴影
    { x: -6.2, z: -7.45, w: 3.9, d: 1.25, op: 0.34, y: 0.018, shape: 'rect' },
    { x: 6.2, z: -7.45, w: 3.9, d: 1.25, op: 0.34, y: 0.018, shape: 'rect' },
    { x: -13.7, z: -7.45, w: 9.3, d: 1.25, op: 0.32, y: 0.018, shape: 'rect' },
    { x: 13.7, z: -7.45, w: 9.3, d: 1.25, op: 0.32, y: 0.018, shape: 'rect' },
    // 喷泉 (-5.65, -3.35)、报到碑 (5.65, -3.35)、古典读经台 (9.6, -3.35) 与录取红榜亭 (-10.4, -3.35)
    { x: -5.65, z: -3.35, w: 4.95, d: 4.95, op: 0.40, y: 0.019, shape: 'oval' },
    { x: 5.65, z: -3.35, w: 3.25, d: 3.25, op: 0.42, y: 0.019, shape: 'oval' },
    { x: 9.6, z: -3.35, w: 1.35, d: 1.35, op: 0.38, y: 0.019, shape: 'oval' },
    { x: -10.4, z: -3.35, w: 3.25, d: 1.35, op: 0.40, y: 0.019, shape: 'rect', ry: 0.18 },
    // 4 座对称魔导火炬立柱基座（已移除遮挡告示亭屋顶的 ±12.2 中排火炬）
    { x: -8.15, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.018, shape: 'oval' },
    { x: 8.15, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.018, shape: 'oval' },
    { x: -16.0, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.018, shape: 'oval' },
    { x: 16.0, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.018, shape: 'oval' },
    // 东连廊拱门门柱与西牌坊木柱
    { x: 19.6, z: -1.55, w: 1.55, d: 1.55, op: 0.40, y: 0.018, shape: 'rect' },
    { x: 19.6, z: 1.95, w: 1.55, d: 1.55, op: 0.40, y: 0.018, shape: 'rect' },
    { x: -19.8, z: -2.55, w: 0.95, d: 0.95, op: 0.36, y: 0.018, shape: 'oval' },
    { x: -19.8, z: -1.05, w: 0.95, d: 0.95, op: 0.36, y: 0.018, shape: 'oval' },
    // 前景雪瓷栏柱、雕花长椅与 4 座外轴双头铸铁路灯底座
    { x: -12.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: -6.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: 6.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: 12.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: -13.4, z: 2.25, w: 2.35, d: 1.15, op: 0.36, y: 0.018, shape: 'rect', ry: Math.PI + 0.18 },
    { x: 13.4, z: 2.25, w: 2.35, d: 1.15, op: 0.36, y: 0.018, shape: 'rect', ry: Math.PI - 0.18 },
    { x: -11.6, z: 3.55, w: 1.25, d: 1.25, op: 0.38, y: 0.018, shape: 'oval' },
    { x: 11.6, z: 3.55, w: 1.25, d: 1.25, op: 0.38, y: 0.018, shape: 'oval' },
    { x: -16.8, z: -2.4, w: 1.25, d: 1.25, op: 0.36, y: 0.018, shape: 'oval' },
    { x: 17.0, z: -3.0, w: 1.25, d: 1.25, op: 0.36, y: 0.018, shape: 'oval' },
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

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.28;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 1.0;
    const rain = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 立体灌木微风摇曳
    const swayAmp = 0.016 + wind * 0.032;
    for (let i = 0; i < softShrubs.length; i++) {
      const sh = softShrubs[i];
      sh.group.rotation.z = Math.sin(elapsed * 1.6 + sh.phase) * swayAmp * 0.65;
    }

    // 2. 哥特石拱更新
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(elapsed, env);
    }

    // 4. 仅在雨天显现融雪镜滩（晴天 100% 隐藏杜绝肥皂水斑块！）
    const showPuddles = rain >= 0.08;
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.visible = showPuddles;
      if (!showPuddles) continue;
      wp.puddle.update(elapsed, env);
      if (playerMoved && elapsed - wp.lastStepTime > 0.34) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.88) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = elapsed;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }
    void puddleShimmers;

    // 5. 中近景微尘带更新
    for (let i = 0; i < courtyardMotes.length; i++) {
      courtyardMotes[i].update(safeDt, elapsed, env);
    }

    // 6. 接触阴影与雷电微响应
    const shadowScale = 0.76 + 0.24 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    sharedMats.snowCap.emissiveIntensity = flash * 0.35;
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
