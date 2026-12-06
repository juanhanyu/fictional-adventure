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
 * 构建精雕切面冰晶簇（替代粗糙前景占位，含顺滑车削雪瓷底环与通透折光晶棱）
 */
function buildSculptedFrostCluster(THREE, tracker, mats, { scale = 1.0, seed = 1 } = {}) {
  const g = new THREE.Group();

  const plinthProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.52 * scale, 0.0),
    new THREE.Vector2(0.49 * scale, 0.05 * scale),
    new THREE.Vector2(0.42 * scale, 0.10 * scale),
    new THREE.Vector2(0.38 * scale, 0.13 * scale),
    new THREE.Vector2(0.002, 0.13 * scale),
  ];
  const plinth = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(plinthProfile, 24)),
    mats.porcelainMarble
  );
  const trim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.43 * scale, 0.016 * scale, 8, 28)),
    mats.gold
  );
  trim.rotation.x = Math.PI * 0.5;
  trim.position.y = 0.11 * scale;
  g.add(plinth, trim);

  const spireSpecs = [
    [0.0, 0.56, 0.0, 0.16, 1.08, 0.04, 0.03],
    [-0.20, 0.40, 0.10, 0.11, 0.78, 0.12, 0.22],
    [0.21, 0.38, -0.07, 0.11, 0.72, -0.10, -0.20],
    [-0.10, 0.30, -0.18, 0.09, 0.56, -0.22, 0.14],
    [0.12, 0.28, 0.18, 0.085, 0.52, 0.20, -0.14],
  ];
  for (let i = 0; i < spireSpecs.length; i++) {
    const [ox, oy, oz, r, h, rx, rz] = spireSpecs[i];
    const crystal = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(r * scale, h * scale, 6)),
      i === 0 ? mats.clearIce : mats.frostIce
    );
    crystal.position.set(ox * scale, (oy + 0.08) * scale, oz * scale);
    crystal.rotation.set(rx, seed * 0.7 + i * 0.9, rz);
    g.add(crystal);
  }

  return g;
}

/**
 * 构建后排柱间精致低矮雪瓷雕花栏杆（顺滑 18 边车削雪瓷栏柱 + 香槟金嵌边，绝不遮挡远景）
 */
function buildPorcelainBalustrade(THREE, tracker, mats, { width = 4.6, posts = 7 } = {}) {
  const g = new THREE.Group();

  const bottomRail = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width, 0.14, 0.28)),
    mats.porcelainMarble
  );
  bottomRail.position.y = 0.07;

  const topRail = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.10, 0.10, 0.30)),
    mats.porcelainMarble
  );
  topRail.position.y = 0.84;

  const royalStrip = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.030, 0.32)),
    mats.royalBlue
  );
  royalStrip.position.y = 0.77;

  const goldEdge = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.022, 0.32)),
    mats.gold
  );
  goldEdge.position.y = 0.90;

  g.add(bottomRail, topRail, royalStrip, goldEdge);

  // 两端精雕收口雪瓷方端柱（含柱脚、皇家蓝束腰、香槟金盖帽与冰晶顶珠，彻底终结栏杆裸头悬浮感）
  const endPierGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.94, 0.34));
  const endPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.14, 0.38));
  const endBlueGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.07, 0.36));
  const endCapGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.06, 0.38));
  const endGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  for (const sgn of [-1, 1]) {
    const ex = sgn * (width * 0.5 - 0.10);
    const pier = new THREE.Mesh(endPierGeo, mats.porcelainMarble);
    pier.position.set(ex, 0.47, 0);
    const plinth = new THREE.Mesh(endPlinthGeo, mats.porcelainMarble);
    plinth.position.set(ex, 0.07, 0);
    const blueBand = new THREE.Mesh(endBlueGeo, mats.royalBlue);
    blueBand.position.set(ex, 0.77, 0);
    const cap = new THREE.Mesh(endCapGeo, mats.gold);
    cap.position.set(ex, 0.96, 0);
    const gem = new THREE.Mesh(endGemGeo, mats.clearIce);
    gem.scale.set(0.82, 1.45, 0.82);
    gem.position.set(ex, 1.07, 0);
    g.add(pier, plinth, blueBand, cap, gem);
  }

  // 顺滑车削雪瓷葫芦柱栏杆
  const balProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.048, 0.10),
    new THREE.Vector2(0.070, 0.28),
    new THREE.Vector2(0.038, 0.48),
    new THREE.Vector2(0.058, 0.60),
    new THREE.Vector2(0.046, 0.66),
    new THREE.Vector2(0.002, 0.66),
  ];
  const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 18));
  for (let i = 0; i < posts; i++) {
    const u = posts === 1 ? 0 : (i / (posts - 1)) - 0.5;
    const bal = new THREE.Mesh(balGeo, mats.porcelainMarble);
    bal.position.set(u * (width - 0.88), 0.14, 0);
    g.add(bal);
  }

  return g;
}

/** 将哥特拱框内高金属度偏暗金饰统一升级为清透香槟金材质 */
function upgradeArchGoldAccents(archGroup, goldMat) {
  if (!archGroup || typeof archGroup.traverse !== 'function') return;
  archGroup.traverse((child) => {
    if (child && child.isMesh && child.material && child.material.metalness >= 0.75) {
      child.material = goldMat;
    }
  });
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

  // 统一雪瓷冰白 (#eef6ff) + 皇家蓝 (#1658eb) + 冰青极光 (#93c5fd) + 香槟金 (#f3dca0) 材质库
  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.020 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.40, 0.40) } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.30,
      metalness: 0.08,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.05,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.30,
      metalness: 0.22,
      emissive: new THREE.Color(0x1e40af),
      emissiveIntensity: 0.18,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6df9b,
      metalness: 0.74,
      roughness: 0.22,
      emissive: new THREE.Color(0x6b501a),
      emissiveIntensity: 0.22,
      envMapIntensity: 0.96,
    })),
    clearIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.22,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.80,
      flatShading: true,
    })),
    frostIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.18,
      roughness: 0.10,
      metalness: 0.14,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
      flatShading: true,
    })),
  };

  const gothicArches = [];
  const drapedBanners = [];
  const contactShadows = [];

  // ==========================================================================
  // 一、前景远角精雕冰晶簇（严格 z > fgMinZ 且完全撤除压迫顶角的白冰锥尖拱框）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'ice_palace_foreground_frame';
  group.add(fgGroup);

  // 替代粗糙前景占位的 4 组精雕雪瓷折光冰晶簇（严格 z > fgMinZ，清朗留白顶角）
  const fgCrystalSpecs = [
    { x: -16.2, z: Math.max(fgMinZ + 1.55, 4.90), scale: 1.10, seed: 11 },
    { x: -10.8, z: Math.max(fgMinZ + 2.15, 5.50), scale: 0.76, seed: 23 },
    { x: 11.2,  z: Math.max(fgMinZ + 2.10, 5.45), scale: 0.78, seed: 37 },
    { x: 16.4,  z: Math.max(fgMinZ + 1.50, 4.85), scale: 1.12, seed: 53 },
  ];
  for (let i = 0; i < fgCrystalSpecs.length; i++) {
    const cs = fgCrystalSpecs[i];
    const cluster = buildSculptedFrostCluster(THREE, tracker, mats, { scale: cs.scale, seed: cs.seed });
    cluster.position.set(cs.x, 0, cs.z);
    cluster.rotation.y = i * 0.95;
    fgGroup.add(cluster);
  }

  // ==========================================================================
  // 二、中景冰晶柱廊通透开敞雪瓷尖拱框架 + 低矮雪瓷栏杆 + 垂落皇家蓝金星纱长幔
  //     彻底移除遮挡七座山与极光全景的不透明彩窗墙，仅保留通透开敞雪瓷哥特拱框
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'ice_palace_midground_colonnade';
  group.add(midGroup);

  // 2.1 后排四跨精雕雪瓷雕花低矮栏杆（彻底删除互插冰柱 63cm 的冗余半高光板白拱 openArch，精准缩宽避开全部冰柱 subPlinth，两端配精雕收口端柱！）
  const backBalustradeSpecs = [
    { x: -14.7, z: -12.90, w: 4.20, posts: 7 },
    { x: -8.0,  z: -12.90, w: 3.55, posts: 6 },
    { x: 8.4,   z: -12.90, w: 3.55, posts: 6 },
    { x: 15.0,  z: -12.90, w: 4.20, posts: 7 },
  ];
  for (let i = 0; i < backBalustradeSpecs.length; i++) {
    const bs = backBalustradeSpecs[i];
    const bal = buildPorcelainBalustrade(THREE, tracker, mats, { width: bs.w, posts: bs.posts });
    bal.position.set(bs.x, 0, bs.z);
    midGroup.add(bal);
  }

  // 左右外翼通透开敞斜角雪瓷拱框（无遮挡彩窗）
  const flankWingSpecs = [
    { x: -20.2, z: -9.0, ry: 0.68 },
    { x: 20.6,  z: -9.0, ry: -0.68 },
  ];
  for (let i = 0; i < flankWingSpecs.length; i++) {
    const fw = flankWingSpecs[i];
    const wingArch = H.createExtrudedGothicArch(tracker, {
      width: 3.9,
      height: 7.2,
      frameWidth: 0.26,
      depth: 0.32,
      springRatio: 0.62,
      color: 0xeef6ff,
      accentColor: 0xf3dca0,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    upgradeArchGoldAccents(wingArch, mats.gold);
    wingArch.position.set(fw.x, 0, fw.z);
    wingArch.rotation.y = fw.ry;
    midGroup.add(wingArch);
    gothicArches.push(wingArch);
  }

  // 2.2 前排 6 根哥特冰柱垂落 GPT 二次元动漫长旗（banner_asra_ice / banner_asra_grand 1:2 黄金比例零拉伸！）
  //     彻底删除与 scenes 柱础穿模的重叠八角基座；长旗精准悬于 y = 6.96（严格避开 y=7.38 midCorbel 托座）
  //     并前探至 z = fp.z + fp.r * 1.56 彻底远离柱身束环与附晶柱，严留 >= 0.50m 吊灯净空！
  const frontPillars = [
    { x: -15.6, z: -5.6, h: 11.8, r: 0.62, key: 'banner_asra_ice',   phase: 0.0 },
    { x: -9.6,  z: -5.6, h: 12.6, r: 0.65, key: 'banner_asra_grand', phase: 1.1 },
    { x: -4.2,  z: -5.8, h: 13.4, r: 0.68, key: 'banner_asra_ice',   phase: 2.2 },
    { x: 4.6,   z: -5.8, h: 13.4, r: 0.68, key: 'banner_asra_ice',   phase: 3.3 },
    { x: 10.0,  z: -5.6, h: 12.6, r: 0.65, key: 'banner_asra_grand', phase: 4.4 },
    { x: 16.0,  z: -5.6, h: 11.8, r: 0.62, key: 'banner_asra_ice',   phase: 5.5 },
  ];

  const bracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.68, 12));
  bracketArmGeo.rotateX(Math.PI * 0.5);
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 10));
  const bracketCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';

  for (let i = 0; i < frontPillars.length; i++) {
    const fp = frontPillars[i];

    // 紧抱柱身的锻造香槟金抱箍环 + 皇家蓝釉环（坐落于柱身 y = 6.68，让挂旗支架拥有真实建筑力学锚固，彻底告别裸杆乱插透明冰柱！）
    const collarWrap = new THREE.Group();
    collarWrap.position.set(fp.x, 6.68, fp.z);
    const wrapRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fp.r * 1.14, 0.036, 10, 32)), mats.gold);
    wrapRingTop.rotation.x = Math.PI * 0.5;
    wrapRingTop.position.y = 0.08;
    const wrapRingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fp.r * 1.14, 0.036, 10, 32)), mats.gold);
    wrapRingBot.rotation.x = Math.PI * 0.5;
    wrapRingBot.position.y = -0.18;
    const wrapBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(fp.r * 1.12, fp.r * 1.12, 0.24, 24, 1, true)), mats.royalBlue);
    wrapBand.position.y = -0.05;
    collarWrap.add(wrapRingTop, wrapRingBot, wrapBand);
    midGroup.add(collarWrap);

    const bannerMount = new THREE.Group();
    bannerMount.position.set(fp.x, 6.68, fp.z + fp.r * 1.72);

    const armLen = fp.r * 0.62 + 0.14;
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.034, armLen, 12)), mats.gold);
    arm.rotation.x = Math.PI * 0.5;
    arm.position.set(0, 0.04, -armLen * 0.5);
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.18, -armLen + 0.02),
      new THREE.Vector3(0, -0.14, -armLen * 0.48),
      new THREE.Vector3(0, 0.03, -0.06),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 14, 0.018, 8, false)), mats.gold);
    const finialCap = new THREE.Mesh(bracketCapGeo, mats.gold);
    finialCap.position.set(0, 0.04, 0.05);
    bannerMount.add(arm, brace, finialCap);

    const banner = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: fp.key,
          width: 0.92,
          height: 1.84,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.052,
          withRod: true,
          withFringe: false,
          withBrackets: false,
          goldColor: 0xe6c87a,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: 0.92,
          height: 1.84,
          primaryColor: '#1658eb',
          accentColor: '#f3dca0',
          emblem: 'crystal',
          pleats: 4,
          foldDepth: 0.058,
          swallowtail: false,
          fringe: true,
          withRod: true,
          anchor: 'top',
        });
    if (banner.clothMat && banner.artTex) {
      banner.clothMat.emissiveMap = banner.artTex;
      banner.clothMat.emissive = new THREE.Color(0x93c5fd);
      banner.clothMat.emissiveIntensity = 0.12;
    }
    bannerMount.add(banner);
    midGroup.add(bannerMount);
    drapedBanners.push({ banner, phase: fp.phase });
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
    // 中央冰晶宝座台、记忆观测台、时停日晷(x=-8.2)、冰凌竖琴、前世观景石座、前世棱镜圣龛（落于圆台 y=0.021 内者抬高至 0.025）
    { x: 0.2,   z: -3.15, w: 6.30, d: 6.30, op: 0.44, y: 0.025, shape: 'oval' },
    { x: -3.5,  z: -0.55, w: 1.75, d: 1.75, op: 0.38, y: 0.025, shape: 'oval' },
    { x: -8.2,  z: -0.50, w: 2.05, d: 2.05, op: 0.40, y: 0.020, shape: 'oval' },
    { x: 6.8,   z: -0.40, w: 2.15, d: 2.15, op: 0.40, y: 0.020, shape: 'oval' },
    { x: 12.6,  z: -1.55, w: 1.45, d: 1.45, op: 0.38, y: 0.014, shape: 'oval' },
    { x: 17.5,  z: -2.40, w: 4.85, d: 4.85, op: 0.44, y: 0.014, shape: 'oval' },
    // 5 座连通晶门基座（左 3 冰镜门 + 右梦境星门 + 最右前世棱镜入口）
    { x: -17.85, z: -2.0, w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: -17.85, z: 0.0,  w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: -17.85, z: 2.0,  w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: 16.55,  z: 1.95, w: 2.65, d: 2.65, op: 0.40, y: 0.020, shape: 'oval' },
    { x: 17.20,  z: -1.4, w: 2.10, d: 2.10, op: 0.34, y: 0.020, shape: 'oval' },
    // 步道北缘 6 盏雪瓷冰莲灯座脚（与主场景新对称坐标 [-12.6, -6.2, -3.65, 4.05, 6.6, 13.0] @ z=-2.38 精准对齐，全部避让宝座圆台边缘！）
    { x: -12.6, z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: -6.2,  z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: -3.65, z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: 4.05,  z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: 6.6,   z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: 13.0,  z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    // 4 组精雕前景远角冰晶簇压影
    { x: -16.2,  z: 4.90, w: 1.85, d: 1.85, op: 0.34, y: 0.012, shape: 'oval' },
    { x: -10.8,  z: 5.50, w: 1.35, d: 1.35, op: 0.32, y: 0.012, shape: 'oval' },
    { x: 11.2,   z: 5.45, w: 1.35, d: 1.35, op: 0.32, y: 0.012, shape: 'oval' },
    { x: 16.4,   z: 4.85, w: 1.90, d: 1.90, op: 0.34, y: 0.012, shape: 'oval' },
    // 后排 4 段精雕雪瓷雕花栏杆压影（同步避让后排冰柱 subPlinth）
    { x: -14.7, z: -12.90, w: 4.45, d: 0.72, op: 0.28, y: 0.012, shape: 'rect' },
    { x: -8.0,  z: -12.90, w: 3.80, d: 0.72, op: 0.28, y: 0.012, shape: 'rect' },
    { x: 8.4,   z: -12.90, w: 3.80, d: 0.72, op: 0.28, y: 0.012, shape: 'rect' },
    { x: 15.0,  z: -12.90, w: 4.45, d: 0.72, op: 0.28, y: 0.012, shape: 'rect' },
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
  // 四、零 GC 每帧动态联动 update(dt, elapsed, env) 与完整还原 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.24;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.35;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0.65;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 开敞哥特冰晶尖拱框架随昼夜微光响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    mats.clearIce.emissiveIntensity = 0.18 + nightF * 0.10 + flash * 0.30;
    mats.porcelainMarble.emissiveIntensity = 0.04 + nightF * 0.04 + flash * 0.14;

    // 2. 柱廊垂落冰丝星纱长幔随微风错相缓摆
    const bannerAmp = 0.34 + wind * 1.15;
    for (let i = 0; i < drapedBanners.length; i++) {
      const b = drapedBanners[i];
      b.banner.sway(safeElapsed + b.phase, bannerAmp);
    }

    // 3. 接触阴影随昼夜亮度自然微调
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
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
