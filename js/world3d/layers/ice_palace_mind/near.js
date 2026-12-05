/**
 * js/world3d/layers/ice_palace_mind/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 意识空间 · 冰晶宫殿 (ice_palace_mind) — 近景框景与中景建筑精修层（Near Layer）
 *
 * 设计铁律：
 *   1. 严格零 import 语句，所有 Three.js / Helper / 贴图能力由 (THREE, ctx, built) 注入
 *   2. 严守保护原场景 7 枚记忆晶棱、12 柱廊、宝座、竖琴、日晷、前世棱镜、5 座晶门交互/出口；
 *      仅可逆隐藏基底 4 处静态低模前景晶锥占位（fgSpots，z ∈ [4.5, 6.0], y ≈ -0.1）并原地升级为
 *      精雕雪瓷冰晶尖拱与切面冰晶簇，dispose() 100% 恢复 prevVisible
 *   3. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青极光 (#93c5fd) · 淡金 (#e5c16b) 晶莹冰瓷色域
 *   4. 前景框景严格位于 z > walkBounds.maxZ + 0.55（即 z >= 3.35），100% 留空中央冰晶主步道与四机位视野
 *   5. 零新增 THREE.PointLight、零每帧 GC、全量 tracker.dispose()
 */

/**
 * 可逆隐藏基底 4 处静态粗糙前景冰锥占位群（ice_palace_mind.js `fgSpots`：y = -0.1, z = 4.8..5.5, |x| >= 8.0），
 * 严禁触及任何七座山、极光幕、记忆晶棱、12 柱廊、宝座、竖琴、日晷、前世棱镜或 5 座晶门。
 */
function hideRoughForegroundPlaceholders(built) {
  const hidden = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) {
    return hidden;
  }
  const children = built.group.children;
  for (let i = 0; i < children.length; i++) {
    const obj = children[i];
    if (
      obj &&
      obj.isGroup &&
      obj.position &&
      obj.position.z >= 4.5 &&
      obj.position.z <= 6.0 &&
      Math.abs(obj.position.y + 0.1) < 0.05 &&
      Math.abs(obj.position.x) >= 8.0
    ) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  }
  return hidden;
}

/**
 * 构建精雕切面冰晶簇（替代粗糙前景占位，含雪瓷底环与透明折光晶棱）
 */
function buildSculptedFrostCluster(THREE, tracker, mats, { scale = 1.0, seed = 1 } = {}) {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.46 * scale, 0.58 * scale, 0.12 * scale, 8)),
    mats.porcelainMarble
  );
  plinth.position.y = 0.06 * scale;
  const trim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.48 * scale, 0.018 * scale, 8, 8)),
    mats.gold
  );
  trim.rotation.x = Math.PI * 0.5;
  trim.rotation.z = Math.PI / 8;
  trim.position.y = 0.12 * scale;
  g.add(plinth, trim);

  const spireSpecs = [
    [0.0, 0.72, 0.0, 0.20, 1.38, 0.04, 0.03],
    [-0.24, 0.50, 0.12, 0.14, 0.96, 0.12, 0.24],
    [0.25, 0.46, -0.08, 0.13, 0.90, -0.10, -0.22],
    [-0.12, 0.36, -0.22, 0.11, 0.70, -0.24, 0.14],
    [0.14, 0.34, 0.22, 0.10, 0.66, 0.22, -0.16],
  ];
  for (let i = 0; i < spireSpecs.length; i++) {
    const [ox, oy, oz, r, h, rx, rz] = spireSpecs[i];
    const crystal = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(r * scale, h * scale, 6)),
      i === 0 ? mats.clearIce : mats.frostIce
    );
    crystal.position.set(ox * scale, (oy + 0.06) * scale, oz * scale);
    crystal.rotation.set(rx, seed * 0.7 + i * 0.9, rz);
    g.add(crystal);
  }

  return g;
}

/**
 * 构建前景上角悬浮「半弧淡金/冰青星环 + 晶透折光冰棱挂饰」
 */
function buildForegroundArcRingWing(THREE, tracker, mats, glowTex, { side = -1 } = {}) {
  const g = new THREE.Group();

  // 半弧淡金悬浮星环与内层冰青细弧
  const goldArc = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.35, 0.030, 8, 42, Math.PI * 0.62)),
    mats.ringGold
  );
  goldArc.rotation.z = side < 0 ? -Math.PI * 0.12 : Math.PI * 0.50;
  goldArc.rotation.x = 0.22;

  const cyanArc = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.92, 0.022, 8, 36, Math.PI * 0.52)),
    mats.ringCyan
  );
  cyanArc.rotation.z = side < 0 ? -Math.PI * 0.06 : Math.PI * 0.54;
  cyanArc.rotation.x = -0.16;

  g.add(goldArc, cyanArc);

  // 沿半弧悬点缀的 5 枚星钻光点 + 晶透折光垂挂冰棱
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.065, 0.78, 6));
  const pendGems = [];

  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const baseAng = side < 0
      ? (-0.10 + t * 0.58) * Math.PI
      : (1.10 - t * 0.58) * Math.PI;
    const r = i % 2 === 0 ? 2.35 : 1.92;
    const px = Math.cos(baseAng) * r;
    const py = Math.sin(baseAng) * r;
    const pz = Math.sin(t * Math.PI) * 0.22;

    const gem = new THREE.Mesh(gemGeo, i % 2 === 0 ? mats.ringGold : mats.ringCyan);
    gem.scale.set(0.75, 1.55, 0.75);
    gem.position.set(px, py, pz);
    g.add(gem);
    pendGems.push({ mesh: gem, baseY: py, phase: i * 1.1 + (side < 0 ? 0 : 2.1) });

    if (glowTex && i % 2 === 0) {
      const sp = new THREE.Sprite(mats.haloIce);
      sp.position.set(px, py, pz);
      sp.scale.set(1.15, 1.15, 1);
      g.add(sp);
    }

    // 悬垂折光冰棱
    const ic = new THREE.Mesh(icicleGeo, mats.clearIce);
    const lenS = 0.65 + (i % 3) * 0.26;
    ic.scale.set(0.88, lenS, 0.88);
    ic.rotation.x = Math.PI;
    ic.position.set(px, py - 0.42 * lenS - 0.10, pz);
    g.add(ic);
  }

  return { group: g, goldArc, cyanArc, pendGems };
}

/**
 * 构建后排柱间低矮雪瓷冰纹雕花栏杆（采用 marble PBR + LatheGeometry 栏柱）
 */
function buildPorcelainBalustrade(THREE, tracker, mats, { width = 4.6, posts = 7 } = {}) {
  const g = new THREE.Group();

  const bottomRail = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width, 0.16, 0.34)),
    mats.porcelainMarble
  );
  bottomRail.position.y = 0.08;

  const topRail = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.12, 0.12, 0.36)),
    mats.porcelainMarble
  );
  topRail.position.y = 1.06;

  const royalStrip = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.036, 0.38)),
    mats.royalBlue
  );
  royalStrip.position.y = 0.97;

  const goldEdge = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.024, 0.38)),
    mats.gold
  );
  goldEdge.position.y = 1.13;

  g.add(bottomRail, topRail, royalStrip, goldEdge);

  // 车削雪瓷葫芦柱栏杆
  const balProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.056, 0.12),
    new THREE.Vector2(0.082, 0.34),
    new THREE.Vector2(0.046, 0.62),
    new THREE.Vector2(0.068, 0.78),
    new THREE.Vector2(0.054, 0.84),
    new THREE.Vector2(0.002, 0.84),
  ];
  const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 10));
  for (let i = 0; i < posts; i++) {
    const u = posts === 1 ? 0 : (i / (posts - 1)) - 0.5;
    const bal = new THREE.Mesh(balGeo, mats.porcelainMarble);
    bal.position.set(u * (width - 0.65), 0.16, 0);
    g.add(bal);
  }

  return g;
}

/* ============================================================================
 * 近景与中景精修层主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_palace_mind_near_layer';

  // 可逆隐藏 4 处粗糙前景低模占位晶锥（dispose 时 100% 还原）
  const hiddenPlaceholders = hideRoughForegroundPlaceholders(built);

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -18,
    maxX: 18,
    minZ: -2.8,
    maxZ: 2.8,
  };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.35m，所有前景框景严格布置于 z > fgMinZ

  // 获取雪瓷大理石 PBR 质感贴图（安全兜底）
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 统一雪瓷冰白 (#eef6ff) + 皇家蓝 (#1658eb) + 冰青极光 (#93c5fd) + 淡金 (#e5c16b) 材质库
  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.022 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.34,
      metalness: 0.08,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.06,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.30,
      metalness: 0.22,
      emissive: new THREE.Color(0x1e40af),
      emissiveIntensity: 0.18,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.12,
    })),
    silverBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbe3ff,
      roughness: 0.26,
      metalness: 0.78,
    })),
    clearIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.32,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.84,
      flatShading: true,
    })),
    frostIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.24,
      roughness: 0.10,
      metalness: 0.14,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
      flatShading: true,
    })),
    ringGold: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe5c16b,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
    ringCyan: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
    haloIce: tracker.mat(new THREE.SpriteMaterial({
      ...(glowTex ? { map: glowTex } : {}),
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  const gothicArches = [];
  const drapedBanners = [];
  const wetPuddles = [];
  const contactShadows = [];
  const fgArcWings = [];

  // ==========================================================================
  // 一、R2 前景电影级框景（严格 z > walkBounds.maxZ + 0.55，中央主步道 100% 留空）
  //     左右寒晶雪瓷尖拱柱角 + 半弧淡金/冰青悬浮星环 + 晶透折光冰棱挂饰 + 精雕冰晶簇
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'ice_palace_foreground_frame';
  group.add(fgGroup);

  const fgZMain = Math.max(fgMinZ + 2.50, 5.85);
  const fgArchSpecs = [
    { side: -1, x: -10.35, z: fgZMain, ry: 0.20 },
    { side: 1,  x: 10.75,  z: fgZMain, ry: -0.20 },
  ];

  const hangingIcicleGeo = tracker.geo(new THREE.ConeGeometry(0.085, 0.96, 6));
  const dropGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 0));

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const fgArch = H.createExtrudedGothicArch(tracker, {
      width: 4.8,
      height: 9.2,
      frameWidth: 0.44,
      depth: 0.58,
      springRatio: 0.64,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    fgArch.position.set(spec.x, 0, spec.z);
    fgArch.rotation.y = spec.ry;

    // 尖拱内柱肩增设雪瓷冰晶棱冠与垂落折光冰棱饰
    const innerPierX = -spec.side * (4.8 * 0.5 + 0.44 * 0.5);
    const iceCrown = new THREE.Mesh(dropGemGeo, mats.clearIce);
    iceCrown.scale.set(1.05, 1.85, 1.05);
    iceCrown.position.set(innerPierX, 5.95, 0.32);

    const royalBand = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.14, 8)),
      mats.royalBlue
    );
    royalBand.position.set(innerPierX, 5.56, 0);

    fgArch.add(iceCrown, royalBand);

    // 沿内拱肩下挂 4 枚高低错落折光冰棱挂饰（严格位于上角外缘，不侵入中央视野）
    for (let k = 0; k < 4; k++) {
      const frac = k / 3;
      const ix = innerPierX + spec.side * (0.35 + frac * 1.35);
      const iy = 6.25 + frac * 1.45;
      const ic = new THREE.Mesh(hangingIcicleGeo, k % 2 === 0 ? mats.clearIce : mats.frostIce);
      const ls = 0.72 + ((k + 1) % 3) * 0.24;
      ic.scale.set(0.88, ls, 0.88);
      ic.rotation.x = Math.PI;
      ic.position.set(ix, iy - 0.45 * ls, 0.16);
      fgArch.add(ic);
    }

    // 上角悬浮半弧淡金/冰青星环翼（紧贴左右顶角，中央天空 100% 留空）
    const arcWing = buildForegroundArcRingWing(THREE, tracker, mats, glowTex, { side: spec.side });
    arcWing.group.position.set(innerPierX - spec.side * 0.15, 6.25, -0.18);
    fgArch.add(arcWing.group);
    fgArcWings.push({ wing: arcWing, side: spec.side });

    fgGroup.add(fgArch);
    gothicArches.push(fgArch);
  }

  // 替代粗糙前景占位的 4 组精雕雪瓷折光冰晶簇（严格 z > fgMinZ）
  const fgCrystalSpecs = [
    { x: -16.2, z: Math.max(fgMinZ + 1.55, 4.90), scale: 1.25, seed: 11 },
    { x: -8.85, z: Math.max(fgMinZ + 2.10, 5.45), scale: 0.88, seed: 23 },
    { x: 9.35,  z: Math.max(fgMinZ + 2.05, 5.40), scale: 0.90, seed: 37 },
    { x: 16.4,  z: Math.max(fgMinZ + 1.50, 4.85), scale: 1.28, seed: 53 },
  ];
  for (let i = 0; i < fgCrystalSpecs.length; i++) {
    const cs = fgCrystalSpecs[i];
    const cluster = buildSculptedFrostCluster(THREE, tracker, mats, { scale: cs.scale, seed: cs.seed });
    cluster.position.set(cs.x, 0, cs.z);
    cluster.rotation.y = i * 0.95;
    fgGroup.add(cluster);
  }

  // ==========================================================================
  // 二、R3 中景冰晶柱廊侧翼解积木化（marble PBR 雕花拱肋 + 透光冰晶花窗屏 + 垂落星纱长幔）
  //     严禁侵入 7 枚记忆晶棱空隙 (z=-7.6..-9.0, y=5.3..7.1) 或遮挡任何晶门
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'ice_palace_midground_colonnade';
  group.add(midGroup);

  // 2.1 后排四跨透光冰晶花窗屏（z = -13.05，位于 7 枚记忆晶棱后方；中央宝座开间 x ∈ [-4.8, 5.2] 100% 留空）
  const backScreenSpecs = [
    { x: -14.7, z: -13.05, w: 4.5, h: 6.4 },
    { x: -8.0,  z: -13.05, w: 4.2, h: 6.0 },
    { x: 8.4,   z: -13.05, w: 4.2, h: 6.0 },
    { x: 15.0,  z: -13.05, w: 4.5, h: 6.4 },
  ];
  for (let i = 0; i < backScreenSpecs.length; i++) {
    const bs = backScreenSpecs[i];
    const screenArch = H.createExtrudedGothicArch(tracker, {
      width: bs.w,
      height: bs.h,
      frameWidth: 0.30,
      depth: 0.38,
      springRatio: 0.58,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cobalt',
      pillarBases: true,
      withShadow: false,
    });
    screenArch.position.set(bs.x, 0, bs.z);
    midGroup.add(screenArch);
    gothicArches.push(screenArch);

    // 底部增设雪瓷大理石雕花栏杆，与冰晶花窗屏形成多层立体层次
    const bal = buildPorcelainBalustrade(THREE, tracker, mats, { width: bs.w + 0.1, posts: 7 });
    bal.position.set(bs.x, 0, bs.z + 0.24);
    midGroup.add(bal);
  }

  // 左右外翼斜角哥特雪瓷拱屏（优雅收束柱廊东西外沿，彻底远离 5 座连通晶门）
  const flankWingSpecs = [
    { x: -20.2, z: -9.0, ry: 0.68 },
    { x: 20.6,  z: -9.0, ry: -0.68 },
  ];
  for (let i = 0; i < flankWingSpecs.length; i++) {
    const fw = flankWingSpecs[i];
    const wingArch = H.createExtrudedGothicArch(tracker, {
      width: 3.8,
      height: 7.4,
      frameWidth: 0.34,
      depth: 0.42,
      springRatio: 0.62,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cobalt',
      pillarBases: true,
      withShadow: false,
    });
    wingArch.position.set(fw.x, 0, fw.z);
    wingArch.rotation.y = fw.ry;
    midGroup.add(wingArch);
    gothicArches.push(wingArch);
  }

  // 2.2 前排 6 根哥特冰柱精雕雪瓷 PBR 基座套环 + 柱顶托臂 + 垂落冰丝星纱长幔（H.createDrapedFabricBanner）
  //     每面长幔宽度 0.72m，紧贴柱身正前方，零侵入 7 枚记忆晶棱空隙！
  const frontPillars = [
    { x: -15.6, z: -5.6, h: 11.8, r: 0.62, primary: '#1658eb', accent: '#e5c16b', emblem: 'crystal', phase: 0.0 },
    { x: -9.6,  z: -5.6, h: 12.6, r: 0.65, primary: '#2563eb', accent: '#e5c16b', emblem: 'star',    phase: 1.1 },
    { x: -4.2,  z: -5.8, h: 13.4, r: 0.68, primary: '#1658eb', accent: '#e5c16b', emblem: 'crystal', phase: 2.2 },
    { x: 4.6,   z: -5.8, h: 13.4, r: 0.68, primary: '#1658eb', accent: '#e5c16b', emblem: 'crystal', phase: 3.3 },
    { x: 10.0,  z: -5.6, h: 12.6, r: 0.65, primary: '#2563eb', accent: '#e5c16b', emblem: 'star',    phase: 4.4 },
    { x: 16.0,  z: -5.6, h: 11.8, r: 0.62, primary: '#1658eb', accent: '#e5c16b', emblem: 'crystal', phase: 5.5 },
  ];

  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.10, 0.56));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.50, 6));
  const corbelRingGeo = tracker.geo(new THREE.CylinderGeometry(0.92, 0.76, 0.24, 8));

  for (let i = 0; i < frontPillars.length; i++) {
    const fp = frontPillars[i];

    // 雪瓷大理石 PBR 柱脚加强台座与皇家蓝/淡金镶嵌线脚（解积木化细节）
    const collarBase = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(fp.r * 1.92, fp.r * 2.12, 0.20, 8)),
      mats.porcelainMarble
    );
    collarBase.position.set(fp.x, 0.10, fp.z);

    const blueInlay = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(fp.r * 1.72, fp.r * 1.78, 0.09, 8)),
      mats.royalBlue
    );
    blueInlay.position.set(fp.x, 0.36, fp.z);

    const goldRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(fp.r * 1.36, 0.028, 8, 16)),
      mats.gold
    );
    goldRing.rotation.x = Math.PI * 0.5;
    goldRing.position.set(fp.x, 0.78, fp.z);

    const capitalCorbel = new THREE.Mesh(corbelRingGeo, mats.porcelainMarble);
    capitalCorbel.position.set(fp.x, fp.h - 0.12, fp.z);

    midGroup.add(collarBase, blueInlay, goldRing, capitalCorbel);

    // 柱前垂落冰丝星纱长幔（挂于 y = 8.85，底摆落于 y ≈ 5.75，正对柱体不遮任何晶棱）
    const bannerMount = new THREE.Group();
    bannerMount.position.set(fp.x, 8.85, fp.z + fp.r + 0.26);

    const arm = new THREE.Mesh(bracketArmGeo, mats.silverBracket);
    arm.position.set(0, 0.03, -0.26);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.silverBracket);
    brace.position.set(0, -0.16, -0.26);
    brace.rotation.x = 0.72;
    bannerMount.add(arm, brace);

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.72,
      height: 3.10,
      primaryColor: fp.primary,
      accentColor: fp.accent,
      emblem: fp.emblem,
      pleats: 4,
      foldDepth: 0.064,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    bannerMount.add(banner);
    midGroup.add(bannerMount);
    drapedBanners.push({ banner, phase: fp.phase });
  }

  // 2.3 雪瓷主步道沿线精雕雪瓷大理石矮柱墩（避开全部交互点、灯柱与出口）
  const curbPierCoords = [
    [-14.8, 2.24], [-8.8, 2.24], [-2.2, 2.24], [2.6, 2.24], [9.0, 2.24], [14.4, 2.24],
    [-11.4, -1.52], [-4.8, -1.52], [4.2, -1.52], [11.4, -1.52],
  ];
  const curbBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.34, 8));
  const curbCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.09, 0));
  const curbTrimGeo = tracker.geo(new THREE.TorusGeometry(0.15, 0.014, 6, 12));

  for (let i = 0; i < curbPierCoords.length; i++) {
    const [cx, cz] = curbPierCoords[i];
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const body = new THREE.Mesh(curbBodyGeo, mats.porcelainMarble);
    body.position.y = 0.17;
    const trim = new THREE.Mesh(curbTrimGeo, mats.gold);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = 0.33;
    const cap = new THREE.Mesh(curbCapGeo, mats.clearIce);
    cap.scale.set(0.85, 1.35, 0.85);
    cap.position.y = 0.44;
    cg.add(body, trim, cap);
    midGroup.add(cg);
  }

  // ==========================================================================
  // 三、R4 玄冰湖步道两翼静谧水镜倒影（H.createWetPuddleMirror，带踏冰晶涟漪）
  // ==========================================================================
  const puddleSpecs = [
    // 步道南翼沿线（玩家贴边行走即触发冰晶涟漪）
    { x: -11.0, z: 1.92, rx: 1.34, rz: 0.74, ry: 0.16, color: 0x93c5fd, opacity: 0.66, seed: 109 },
    { x: -5.4,  z: 2.02, rx: 1.42, rz: 0.78, ry: -0.14, color: 0x9bd2ff, opacity: 0.68, seed: 223 },
    { x: -1.5,  z: 2.28, rx: 1.28, rz: 0.72, ry: 0.22, color: 0xa5d8ff, opacity: 0.64, seed: 331 },
    { x: 2.1,   z: 2.28, rx: 1.28, rz: 0.72, ry: -0.20, color: 0xa5d8ff, opacity: 0.64, seed: 439 },
    { x: 5.8,   z: 2.02, rx: 1.42, rz: 0.78, ry: 0.18, color: 0x9bd2ff, opacity: 0.68, seed: 547 },
    { x: 11.4,  z: 1.92, rx: 1.34, rz: 0.74, ry: -0.15, color: 0x93c5fd, opacity: 0.66, seed: 653 },
    // 步道北翼静谧镜滩（倒映冰晶柱廊与极光）
    { x: -8.2,  z: -2.02, rx: 1.46, rz: 0.76, ry: 0.12, color: 0x8ec5fc, opacity: 0.65, seed: 761 },
    { x: 8.5,   z: -2.02, rx: 1.46, rz: 0.76, ry: -0.12, color: 0x8ec5fc, opacity: 0.65, seed: 877 },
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
      y: 0.018,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    if (puddle.mesh) {
      puddle.mesh.renderOrder = 3;
    }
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

  // ==========================================================================
  // 四、R4 全场结构接触阴影（H.createContactShadowDecal，renderOrder = 3 彻底去悬浮）
  //     覆盖 12 柱廊脚、宝座台、观测台、竖琴、日晷、前世棱镜、5 座晶门、6 低灯与前景拱脚
  // ==========================================================================
  const shadowCol = 0x0a1a38;
  const shadowSpecs = [
    // 前排 6 根哥特冰柱脚
    { x: -15.6, z: -5.6, w: 3.10, d: 3.10, op: 0.44, y: 0.012, shape: 'oval' },
    { x: -9.6,  z: -5.6, w: 3.25, d: 3.25, op: 0.44, y: 0.012, shape: 'oval' },
    { x: -4.2,  z: -5.8, w: 3.40, d: 3.40, op: 0.46, y: 0.012, shape: 'oval' },
    { x: 4.6,   z: -5.8, w: 3.40, d: 3.40, op: 0.46, y: 0.012, shape: 'oval' },
    { x: 10.0,  z: -5.6, w: 3.25, d: 3.25, op: 0.44, y: 0.012, shape: 'oval' },
    { x: 16.0,  z: -5.6, w: 3.10, d: 3.10, op: 0.44, y: 0.012, shape: 'oval' },
    // 后排 6 根哥特冰柱脚
    { x: -18.2, z: -12.8, w: 2.90, d: 2.90, op: 0.40, y: 0.012, shape: 'oval' },
    { x: -11.2, z: -12.8, w: 3.00, d: 3.00, op: 0.40, y: 0.012, shape: 'oval' },
    { x: -4.8,  z: -13.0, w: 3.15, d: 3.15, op: 0.42, y: 0.012, shape: 'oval' },
    { x: 5.2,   z: -13.0, w: 3.15, d: 3.15, op: 0.42, y: 0.012, shape: 'oval' },
    { x: 11.6,  z: -12.8, w: 3.00, d: 3.00, op: 0.40, y: 0.012, shape: 'oval' },
    { x: 18.4,  z: -12.8, w: 2.90, d: 2.90, op: 0.40, y: 0.012, shape: 'oval' },
    // 中央冰晶宝座台、记忆观测台、时停日晷、冰凌竖琴、前世观景石座、前世棱镜圣龛
    { x: 0.2,   z: -3.15, w: 6.30, d: 6.30, op: 0.46, y: 0.014, shape: 'oval' },
    { x: -3.5,  z: -0.55, w: 1.90, d: 1.90, op: 0.40, y: 0.020, shape: 'oval' },
    { x: -9.8,  z: -0.50, w: 2.15, d: 2.15, op: 0.42, y: 0.020, shape: 'oval' },
    { x: 6.8,   z: -0.40, w: 2.25, d: 2.25, op: 0.42, y: 0.020, shape: 'oval' },
    { x: 12.6,  z: -1.55, w: 1.55, d: 1.55, op: 0.40, y: 0.014, shape: 'oval' },
    { x: 17.5,  z: -2.40, w: 4.85, d: 4.85, op: 0.46, y: 0.014, shape: 'oval' },
    // 5 座连通晶门基座（左 3 冰镜门 + 右梦境星门 + 最右前世棱镜入口）
    { x: -17.85, z: -2.0, w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: -17.85, z: 0.0,  w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: -17.85, z: 2.0,  w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: 16.55,  z: 1.95, w: 2.65, d: 2.65, op: 0.40, y: 0.020, shape: 'oval' },
    { x: 17.20,  z: -1.4, w: 2.10, d: 2.10, op: 0.34, y: 0.020, shape: 'oval' },
    // 步道北缘 6 盏基底低矮冰晶灯柱脚
    { x: -13.0, z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: -6.6,  z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: -1.8,  z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 2.4,   z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 8.6,   z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 13.8,  z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    // 前景双尖拱柱脚与 4 组精雕前景冰晶簇
    { x: -7.78,  z: 5.34, w: 1.85, d: 1.85, op: 0.42, y: 0.012, shape: 'rect', ry: 0.20 },
    { x: -12.92, z: 6.36, w: 1.85, d: 1.85, op: 0.40, y: 0.012, shape: 'rect', ry: 0.20 },
    { x: 8.18,   z: 5.34, w: 1.85, d: 1.85, op: 0.42, y: 0.012, shape: 'rect', ry: -0.20 },
    { x: 13.32,  z: 6.36, w: 1.85, d: 1.85, op: 0.40, y: 0.012, shape: 'rect', ry: -0.20 },
    { x: -16.2,  z: 4.90, w: 2.10, d: 2.10, op: 0.38, y: 0.012, shape: 'oval' },
    { x: -8.85,  z: 5.45, w: 1.55, d: 1.55, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 9.35,   z: 5.40, w: 1.55, d: 1.55, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 16.4,   z: 4.85, w: 2.15, d: 2.15, op: 0.38, y: 0.012, shape: 'oval' },
    // 后排 4 座冰晶花窗屏底部压影
    { x: -14.7, z: -13.05, w: 5.4, d: 1.45, op: 0.34, y: 0.012, shape: 'rect' },
    { x: -8.0,  z: -13.05, w: 5.1, d: 1.45, op: 0.34, y: 0.012, shape: 'rect' },
    { x: 8.4,   z: -13.05, w: 5.1, d: 1.45, op: 0.34, y: 0.012, shape: 'rect' },
    { x: 15.0,  z: -13.05, w: 5.4, d: 1.45, op: 0.34, y: 0.012, shape: 'rect' },
  ];

  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: shadowCol,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    decal.renderOrder = 3;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // 五、零 GC 每帧动态联动 update(dt, elapsed, env) 与完整还原 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.24;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.35;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0.65;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 哥特冰晶尖拱与透光花窗屏随昼夜及闪电微光响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 2. 前景半弧淡金/冰青悬浮星环轻盈呼吸与星钻微旋
    for (let i = 0; i < fgArcWings.length; i++) {
      const item = fgArcWings[i];
      const dir = item.side;
      item.wing.goldArc.rotation.y = Math.sin(safeElapsed * 0.42 + dir) * 0.08;
      item.wing.cyanArc.rotation.y = -Math.cos(safeElapsed * 0.52 + dir) * 0.10;
      const gems = item.wing.pendGems;
      for (let gIdx = 0; gIdx < gems.length; gIdx++) {
        const gm = gems[gIdx];
        gm.mesh.rotation.y = safeElapsed * 1.15 + gm.phase;
        gm.mesh.position.y = gm.baseY + Math.sin(safeElapsed * 1.65 + gm.phase) * 0.045;
      }
    }

    mats.ringGold.opacity = Math.min(0.94, 0.62 + nightF * 0.18 + Math.sin(safeElapsed * 1.6) * 0.08 + flash * 0.25);
    mats.ringCyan.opacity = Math.min(0.94, 0.58 + nightF * 0.20 + Math.cos(safeElapsed * 1.8) * 0.08 + flash * 0.28);
    mats.clearIce.emissiveIntensity = 0.26 + nightF * 0.16 + flash * 0.55;
    mats.porcelainMarble.emissiveIntensity = 0.05 + nightF * 0.05 + flash * 0.22;

    // 3. 柱廊垂落冰丝星纱长幔随微风错相缓摆
    const bannerAmp = 0.36 + wind * 1.25;
    for (let i = 0; i < drapedBanners.length; i++) {
      const b = drapedBanners[i];
      b.banner.sway(safeElapsed + b.phase, bannerAmp);
    }

    // 4. 玄冰湖两翼水镜倒影与主角踩冰晶涟漪触发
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
        if (normSq < 0.92) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = safeElapsed;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 5. 接触阴影随昼夜亮度自然微调
    const shadowScale = 0.80 + 0.20 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
  }

  function dispose() {
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      const item = hiddenPlaceholders[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenPlaceholders.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
