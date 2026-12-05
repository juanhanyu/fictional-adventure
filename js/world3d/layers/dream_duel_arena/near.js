/**
 * js/world3d/layers/dream_duel_arena/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 秘境 · 梦境虚拟决斗场 — 近景框景与中景建筑精修层（Near Layer）
 *
 * 设计铁律（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放）：
 *   1. 可逆替换粗糙占位：仅精准定位并可逆隐藏 built.group 中 8 枚低模单八面体前景浮晶
 *      （z >= 5.0, |x| >= 7.5, y >= 0.35, r < 16.5），不动宿敌投影台、记忆晶门、3 道星环、
 *      8 根断柱、星轨时流仪及全部出口/交互，原位替换为高精多面切面折光棱晶簇，dispose() 100% 还原。
 *   2. R2 电影级前景框景（严格 z > walkBounds.maxZ + 0.55）：
 *      左右外沿悬浮折光冰晶哥特拱柱（H.createExtrudedGothicArch + 切面折光晶肋与微悬碎晶），
 *      精准贴合 1080p hero 外沿左右 10%，中央决斗台、宿敌投影台与四机位视野 100% 通透。
 *   3. R3 中景雪瓷棱镜竞技台解积木化：
 *      沿擂台后沿与两翼外缘布设精雕雪瓷折角矮护栏墩（LatheGeometry + worldTex.pbrMaps('marble')）、
 *      皇家蓝金镶条与尖拱晶柱翼屏，完整保留擂台中央八芒霜星法阵。
 *   4. R4 两翼星霜水镜倒影（H.createWetPuddleMirror，踏水动态涟漪，错开中央法阵核心）+
 *      全场断柱基座、边饰护墩、记忆晶门脚、出口地标与交互法坛遍铺 H.createContactShadowDecal。
 *   5. 色彩严守：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 香槟淡金 (#e5c16b)。
 */

function safeMarblePbr(worldTex) {
  if (!worldTex || typeof worldTex.pbrMaps !== 'function') return null;
  if (typeof document === 'undefined' || !document.createElement) return null;
  try {
    return worldTex.pbrMaps('marble');
  } catch (_) {
    return null;
  }
}

/**
 * 精准识别 built.group 中 8 枚低模单八面体前景浮晶占位网格（严禁触碰擂台外缘 24 锚点及任何核心装置）
 */
function findForegroundPlaceholderShards(built) {
  const found = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) return found;
  const children = built.group.children;
  for (let i = 0; i < children.length; i++) {
    const obj = children[i];
    if (
      obj &&
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'OctahedronGeometry' &&
      obj.position &&
      obj.position.z >= 5.0 &&
      obj.position.y >= 0.35 &&
      Math.abs(obj.position.x) >= 7.5
    ) {
      const radial = Math.hypot(obj.position.x, obj.position.z);
      if (radial < 16.5) {
        found.push({
          obj,
          prevVisible: obj.visible,
          x: obj.position.x,
          y: obj.position.y,
          z: obj.position.z,
          scaleY: obj.scale ? obj.scale.y : 1.0,
        });
      }
    }
  }
  return found;
}

/** 构建高精切面折光棱晶簇（替代单八面体占位：六角双尖主棱晶 + 伴生斜晶 + 香槟金腰环 + 折光星芒） */
function buildRefractivePrismCluster(THREE, tracker, sharedGeos, mats, glowTex, {
  scale = 1.0,
  phase = 0,
} = {}) {
  const root = new THREE.Group();

  // 主切面六角双尖冰晶 + 内部高亮冰核
  const mainBody = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrism);
  mainBody.scale.setScalar(scale);
  const innerCore = new THREE.Mesh(sharedGeos.hexSpire, mats.iceCore);
  innerCore.scale.set(scale * 0.44, scale * 0.72, scale * 0.44);
  root.add(mainBody, innerCore);

  // 两枚错落斜插伴生切面副晶
  const subA = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subA.scale.set(scale * 0.46, scale * 0.56, scale * 0.46);
  subA.position.set(0.24 * scale, -0.18 * scale, 0.10 * scale);
  subA.rotation.set(0.22, 0.6, -0.44);

  const subB = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subB.scale.set(scale * 0.38, scale * 0.48, scale * 0.38);
  subB.position.set(-0.22 * scale, -0.24 * scale, -0.12 * scale);
  subB.rotation.set(-0.26, -0.7, 0.38);
  root.add(subA, subB);

  // 香槟金斜向浮空细戒环（赋予贵族法器雕塑质感）
  const ring = new THREE.Mesh(sharedGeos.collarRing, mats.gold);
  ring.scale.setScalar(scale);
  ring.rotation.set(Math.PI * 0.38, 0.25, 0.32);
  root.add(ring);

  // 皇家蓝折光细腰饰
  const blueBand = new THREE.Mesh(sharedGeos.blueCollar, mats.royalBlue);
  blueBand.scale.setScalar(scale);
  blueBand.rotation.x = Math.PI * 0.5;
  blueBand.position.y = -0.12 * scale;
  root.add(blueBand);

  let glintMat = null;
  let glintSp = null;
  if (glowTex) {
    glintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    glintSp = new THREE.Sprite(glintMat);
    glintSp.scale.set(1.35 * scale, 1.85 * scale, 1);
    root.add(glintSp);
  }

  return {
    group: root,
    ring,
    glintMat,
    glintSp,
    baseScale: scale,
    phase,
  };
}

/** 构建精雕雪瓷折角矮护栏墩（LatheGeometry 阶梯八角柱础 + 皇家蓝镶带 + 香槟金冠饰 + 切面冰晶顶） */
function buildPorcelainBalustradePier(THREE, tracker, H, sharedGeos, mats) {
  const g = new THREE.Group();

  // 必配接地接触阴影
  g.add(H.createContactShadowDecal(tracker, {
    w: 1.55,
    d: 1.55,
    opacity: 0.44,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const body = new THREE.Mesh(sharedGeos.pierLathe, mats.porcelainMarble);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 皇家蓝镶嵌腰带与双道香槟金收口线
  const blueBelt = new THREE.Mesh(sharedGeos.pierBlueBelt, mats.royalBlue);
  blueBelt.position.y = 0.68;
  const goldLow = new THREE.Mesh(sharedGeos.pierGoldRing, mats.gold);
  goldLow.rotation.x = Math.PI * 0.5;
  goldLow.position.y = 0.28;
  const goldHigh = new THREE.Mesh(sharedGeos.pierGoldRingTop, mats.gold);
  goldHigh.rotation.x = Math.PI * 0.5;
  goldHigh.position.y = 1.10;
  g.add(blueBelt, goldLow, goldHigh);

  // 顶冠悬浮微型切面冰晶与金丝星托
  const capCrystal = new THREE.Mesh(sharedGeos.finialPrism, mats.icePrism);
  capCrystal.position.y = 1.46;
  const capHalo = new THREE.Mesh(sharedGeos.finialHalo, mats.gold);
  capHalo.rotation.x = Math.PI * 0.5;
  capHalo.position.y = 1.42;
  g.add(capCrystal, capHalo);

  return { group: g, capCrystal, capHalo };
}

/** 构建两墩之间低矮精雕雪瓷折角护栏段（高 <= 1.05m，绝不遮挡断柱与远景） */
function buildLowBalustradeSegment(THREE, tracker, mats, startPos, endPos) {
  const dx = endPos.x - startPos.x;
  const dz = endPos.z - startPos.z;
  const len = Math.hypot(dx, dz);
  const g = new THREE.Group();
  g.position.set((startPos.x + endPos.x) * 0.5, 0, (startPos.z + endPos.z) * 0.5);
  g.rotation.y = Math.atan2(-dz, dx);

  const usableLen = Math.max(0.6, len - 0.72);

  // 阶梯雪瓷石槛基底
  const curb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(usableLen, 0.20, 0.34)), mats.porcelainMarble);
  curb.position.y = 0.10;
  curb.receiveShadow = true;

  // 皇家蓝中腰嵌条与香槟金顶缘扶手
  const midBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(usableLen, 0.08, 0.24)), mats.royalBlue);
  midBlue.position.y = 0.24;
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(usableLen, 0.11, 0.28)), mats.porcelainMarble);
  topRail.position.y = 0.90;
  topRail.castShadow = true;
  const goldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(usableLen + 0.04, 0.036, 0.31)), mats.gold);
  goldStrip.position.y = 0.965;
  g.add(curb, midBlue, topRail, goldStrip);

  // 精致镂空冰晶尖拱小立柱（解积木化，透出后方星海）
  const count = Math.max(3, Math.round(usableLen / 0.85));
  const postGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.046, 0.58, 6));
  const diamondGeo = tracker.geo(new THREE.OctahedronGeometry(0.062, 0));
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1)) - 0.5;
    const bx = t * (usableLen - 0.45);
    const post = new THREE.Mesh(postGeo, mats.porcelainMarble);
    post.position.set(bx, 0.56, 0);
    const gem = new THREE.Mesh(diamondGeo, mats.icePrism);
    gem.scale.set(0.75, 1.35, 0.75);
    gem.position.set(bx, 0.56, 0.01);
    g.add(post, gem);
  }

  return g;
}

/* ============================================================================
 * 近景与中景精修主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dream_duel_arena_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15.5,
    maxX: 15.5,
    minZ: -2.9,
    maxZ: 2.9,
  };
  const fgMinZ = walkBounds.maxZ + 0.6; // 3.50m，所有前景框景严格置于此之前

  // 统一高洁色彩体系与 marble PBR 质感（无 DOM 优雅降级纯色材质）
  const marblePbr = safeMarblePbr(worldTex);
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr ? {
        bumpMap: marblePbr.bumpMap,
        bumpScale: 0.016,
        normalMap: marblePbr.normalMap,
        roughnessMap: marblePbr.roughnessMap,
      } : {}),
      roughness: 0.36,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.06,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.34,
      metalness: 0.22,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.14,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a641b),
      emissiveIntensity: 0.14,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.84,
    })),
    icePrismSub: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.48,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    })),
    iceCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // 共享复用几何体（低 draw-call 友好 + 精雕曲面轮廓）
  const sharedGeos = {
    hexSpire: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.78),
      new THREE.Vector2(0.24, -0.26),
      new THREE.Vector2(0.30, 0.14),
      new THREE.Vector2(0.18, 0.56),
      new THREE.Vector2(0.004, 0.96),
    ], 6)),
    collarRing: tracker.geo(new THREE.TorusGeometry(0.42, 0.022, 8, 28)),
    blueCollar: tracker.geo(new THREE.TorusGeometry(0.31, 0.026, 6, 18)),
    pierLathe: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.50, 0.0),
      new THREE.Vector2(0.48, 0.14),
      new THREE.Vector2(0.38, 0.26),
      new THREE.Vector2(0.32, 0.34),
      new THREE.Vector2(0.28, 0.92),
      new THREE.Vector2(0.36, 1.02),
      new THREE.Vector2(0.42, 1.12),
      new THREE.Vector2(0.34, 1.18),
      new THREE.Vector2(0.005, 1.20),
    ], 8)),
    pierBlueBelt: tracker.geo(new THREE.CylinderGeometry(0.305, 0.305, 0.14, 8)),
    pierGoldRing: tracker.geo(new THREE.TorusGeometry(0.39, 0.024, 8, 16)),
    pierGoldRingTop: tracker.geo(new THREE.TorusGeometry(0.41, 0.024, 8, 16)),
    finialPrism: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.003, -0.18),
      new THREE.Vector2(0.11, -0.02),
      new THREE.Vector2(0.08, 0.14),
      new THREE.Vector2(0.003, 0.28),
    ], 6)),
    finialHalo: tracker.geo(new THREE.TorusGeometry(0.18, 0.015, 6, 20)),
  };

  // ==========================================================================
  // 一、可逆替换粗糙前景单八面体占位 -> 高精多面切面折光棱晶簇
  // ==========================================================================
  const hiddenPlaceholders = findForegroundPlaceholderShards(built);
  const replacedPrisms = [];
  const prismGroup = new THREE.Group();
  prismGroup.name = 'dream_duel_arena_upgraded_fg_prisms';
  group.add(prismGroup);

  for (let i = 0; i < hiddenPlaceholders.length; i++) {
    const item = hiddenPlaceholders[i];
    item.obj.visible = false;

    const clusterScale = Math.max(0.48, Math.min(0.92, item.scaleY * 0.44));
    const prism = buildRefractivePrismCluster(THREE, tracker, sharedGeos, mats, glowTex, {
      scale: clusterScale,
      phase: i * 1.15,
    });
    prism.group.position.set(item.x, item.y, item.z);
    prism.group.rotation.set((i % 2 === 0 ? 0.14 : -0.12), i * 0.85, (item.x < 0 ? 0.16 : -0.16));
    prismGroup.add(prism.group);
    replacedPrisms.push({
      prism,
      baseY: item.y,
      phase: i * 1.15,
      spinDir: i % 2 === 0 ? 1 : -1,
    });
  }

  // ==========================================================================
  // 二、R2 电影级前景框景（严格 z > walkBounds.maxZ + 0.55，中心及四机位 100% 留白）
  //     左右外沿悬浮折光冰晶哥特拱柱 + 切面透明折光冰棱 + 微悬碎晶
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dream_duel_arena_foreground_frame';
  group.add(fgGroup);

  const gothicArches = [];
  const fgFloatingShards = [];
  const fgArchZ = Math.max(fgMinZ + 2.35, 5.85);
  const fgArchSpecs = [
    { side: -1, x: -9.25, z: fgArchZ, ry: 0.22 },
    { side: 1,  x: 9.25,  z: fgArchZ, ry: -0.22 },
  ];

  const ribGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.005, -0.95),
    new THREE.Vector2(0.18, -0.32),
    new THREE.Vector2(0.22, 0.28),
    new THREE.Vector2(0.12, 0.76),
    new THREE.Vector2(0.005, 1.18),
  ], 6));
  const microShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: 5.4,
      height: 8.8,
      frameWidth: 0.44,
      depth: 0.56,
      springRatio: 0.62,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, spec.z);
    arch.rotation.y = spec.ry;

    // 强化内侧拱柱折光冰晶雕塑细节（皇家蓝镶箍 + 透明切面折光冰棱 + 香槟金悬坠）
    const innerPierX = -spec.side * (5.4 * 0.5 + 0.44 * 0.5);

    const blueCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.40, 0.22, 8)), mats.royalBlue);
    blueCollar.position.set(innerPierX, 5.26, 0);
    const goldBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.032, 8, 20)), mats.gold);
    goldBelt.rotation.x = Math.PI * 0.5;
    goldBelt.position.set(innerPierX, 5.40, 0);

    // 沿拱肩舒展的透明切面折光冰棱
    const shoulderPrism = new THREE.Mesh(ribGeo, mats.icePrism);
    shoulderPrism.position.set(innerPierX * 0.90, 6.28, 0.24);
    shoulderPrism.rotation.z = spec.side * 0.36;

    const lowerPrism = new THREE.Mesh(ribGeo, mats.icePrismSub);
    lowerPrism.scale.set(0.68, 0.72, 0.68);
    lowerPrism.position.set(innerPierX + spec.side * 0.14, 3.65, 0.28);
    lowerPrism.rotation.z = -spec.side * 0.12;

    const pendantGem = new THREE.Mesh(sharedGeos.finialPrism, mats.gold);
    pendantGem.scale.set(1.15, 1.35, 1.15);
    pendantGem.position.set(innerPierX, 4.92, 0.34);

    // 环绕柱头的 3 枚微悬折光碎晶
    for (let s = 0; s < 3; s++) {
      const sh = new THREE.Mesh(microShardGeo, s === 0 ? mats.iceCore : mats.icePrism);
      const sx = innerPierX + (-spec.side) * (0.28 + s * 0.16);
      const sy = 5.65 + s * 0.68;
      const sz = 0.38 + (s % 2) * 0.16;
      sh.position.set(sx, sy, sz);
      sh.scale.set(0.68, 1.75, 0.68);
      arch.add(sh);
      fgFloatingShards.push({
        mesh: sh,
        baseY: sy,
        phase: i * 2.4 + s * 1.35,
      });
    }

    if (glowTex) {
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(innerPierX * 0.92, 6.18, 0.36);
      sp.scale.set(2.4, 2.8, 1);
      arch.add(sp);
    }

    arch.add(blueCollar, goldBelt, shoulderPrism, lowerPrism, pendantGem);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // ==========================================================================
  // 三、R3 中景雪瓷棱镜竞技台边饰解积木化（后沿与两翼低矮护栏墩 + 记忆晶门双侧翼尖拱屏）
  //     完整保留擂台中央八芒霜星法阵与全部 8 根悬浮断柱、4 处出口通道
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'dream_duel_arena_midground_architecture';
  group.add(midGroup);

  const animatedPiers = [];

  // 3.1 擂台后沿外缘 6 座雪瓷折角矮护栏墩（错开 8 根断柱角度 -166/-142/-116/-98/-82/-64/-38/-14）
  const rearPierAngles = [-154, -129, -107, -73, -51, -26];
  const rearRadius = 16.05;
  const rearPositions = [];

  for (let i = 0; i < rearPierAngles.length; i++) {
    const rad = THREE.MathUtils.degToRad(rearPierAngles[i]);
    const px = Math.cos(rad) * rearRadius;
    const pz = Math.sin(rad) * rearRadius;
    const pier = buildPorcelainBalustradePier(THREE, tracker, H, sharedGeos, mats);
    pier.group.position.set(px, 0, pz);
    pier.group.lookAt(0, 0, 0);
    midGroup.add(pier.group);
    animatedPiers.push({ pier, phase: i * 0.95 });
    rearPositions.push({ x: px, z: pz });
  }

  // 在左右两翼相邻护栏墩之间架设精雕低矮雪瓷镂空护栏（中央 -107° 至 -73° 跨度留空不遮记忆晶门）
  const railPairs = [
    [0, 1],
    [1, 2],
    [3, 4],
    [4, 5],
  ];
  for (let i = 0; i < railPairs.length; i++) {
    const [a, b] = railPairs[i];
    const seg = buildLowBalustradeSegment(THREE, tracker, mats, rearPositions[a], rearPositions[b]);
    midGroup.add(seg);
  }

  // 3.2 前两翼外沿 4 座雪瓷护栏墩（严格位于可行走区外侧 z >= 3.65，稳固前景边沿收口）
  const frontPierSpecs = [
    { x: -12.35, z: 4.55 },
    { x: -14.75, z: 3.75 },
    { x: 12.35,  z: 4.55 },
    { x: 14.75,  z: 3.75 },
  ];
  for (let i = 0; i < frontPierSpecs.length; i++) {
    const fp = frontPierSpecs[i];
    const pier = buildPorcelainBalustradePier(THREE, tracker, H, sharedGeos, mats);
    pier.group.position.set(fp.x, 0, fp.z);
    pier.group.lookAt(0, 0, 0);
    midGroup.add(pier.group);
    animatedPiers.push({ pier, phase: 4.2 + i * 0.8 });
  }
  midGroup.add(buildLowBalustradeSegment(THREE, tracker, mats, frontPierSpecs[0], frontPierSpecs[1]));
  midGroup.add(buildLowBalustradeSegment(THREE, tracker, mats, frontPierSpecs[2], frontPierSpecs[3]));

  // 3.3 记忆晶门双侧翼精雕尖拱晶柱屏（x = ±5.45, z = -6.35，错开记忆晶门冰晶翼与法杖/铭镜台）
  const wingScreenSpecs = [
    { x: -5.45, z: -6.35, ry: 0.24 },
    { x: 5.45,  z: -6.35, ry: -0.24 },
  ];
  for (let i = 0; i < wingScreenSpecs.length; i++) {
    const ws = wingScreenSpecs[i];
    const screen = H.createExtrudedGothicArch(tracker, {
      width: 2.15,
      height: 4.15,
      frameWidth: 0.26,
      depth: 0.34,
      springRatio: 0.60,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    screen.position.set(ws.x, 0, ws.z);
    screen.rotation.y = ws.ry;

    // 尖拱顶部镶嵌小枚折光冰晶尖饰
    const topGem = new THREE.Mesh(sharedGeos.finialPrism, mats.icePrism);
    topGem.position.set(0, 4.38, 0);
    screen.add(topGem);

    midGroup.add(screen);
    gothicArches.push(screen);
  }

  // ==========================================================================
  // 四、R4 两翼星霜水镜倒影（H.createWetPuddleMirror，错开中央八芒霜星法阵核心）
  // ==========================================================================
  const puddleSpecs = [
    // ① 西前星霜水镜（玩家往返中轴与星镜观景栏时轻踏生涟漪）
    { x: -5.45,  z: 1.85, rx: 1.48, rz: 0.90, ry: -0.22, color: 0x8ac6f8, opacity: 0.56, seed: 301 },
    // ② 东前星霜水镜（玩家往返共振中枢与观战茶案时轻踏生涟漪）
    { x: 5.15,   z: 1.75, rx: 1.42, rz: 0.86, ry: 0.25,  color: 0x8ac6f8, opacity: 0.56, seed: 409 },
    // ③ 西中星霜水镜（承接西侧残响星碑与星光残柱门倒影）
    { x: -11.15, z: 0.35, rx: 1.36, rz: 0.84, ry: 0.18,  color: 0x84c2f6, opacity: 0.52, seed: 521 },
    // ④ 东中星霜水镜（承接星轨时流仪与星辉裂隙倒影）
    { x: 11.25,  z: 0.65, rx: 1.38, rz: 0.84, ry: -0.20, color: 0x84c2f6, opacity: 0.52, seed: 631 },
  ];
  const wetPuddles = [];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true,
      y: 0.014,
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

  // ==========================================================================
  // 五、R4 全场基底装置、8 根断柱投影脚、记忆晶门脚与出口地标接触阴影（彻底去悬浮）
  // ==========================================================================
  const shadowColor = 0x0b1630;
  const shadowSpecs = [
    // 记忆晶门台阶、双主柱与两侧冰晶翼（z = -5.5）
    { x: 0.0,   z: -4.05, w: 7.4,  d: 4.1,  op: 0.42, y: 0.009, shape: 'rect' },
    { x: -2.35, z: -5.50, w: 1.95, d: 1.95, op: 0.48, y: 0.011, shape: 'rect' },
    { x: 2.35,  z: -5.50, w: 1.95, d: 1.95, op: 0.48, y: 0.011, shape: 'rect' },
    { x: -3.34, z: -5.25, w: 1.85, d: 1.85, op: 0.38, y: 0.010, shape: 'oval' },
    { x: 3.34,  z: -5.25, w: 1.85, d: 1.85, op: 0.38, y: 0.010, shape: 'oval' },
    // 3 处侧翼出口地标脚（星光残柱门 / 梦境光镜 / 星辉裂隙）
    { x: -14.2, z: -1.45, w: 3.1,  d: 1.65, op: 0.42, y: 0.009, shape: 'rect', ry: Math.PI * 0.42 },
    { x: -14.2, z: 1.55,  w: 1.95, d: 1.95, op: 0.44, y: 0.009, shape: 'oval' },
    { x: 14.2,  z: 0.20,  w: 2.25, d: 1.85, op: 0.36, y: 0.009, shape: 'oval' },
    // 5 处基底核心微交互法坛/晶柱/时流仪/观景栏/星碑基座
    { x: -3.2,  z: 0.90,  w: 2.15, d: 2.15, op: 0.46, y: 0.010, shape: 'oval' },
    { x: 3.4,   z: 0.90,  w: 2.15, d: 2.15, op: 0.46, y: 0.010, shape: 'oval' },
    { x: 9.2,   z: -0.90, w: 2.05, d: 2.05, op: 0.45, y: 0.010, shape: 'oval' },
    { x: -8.6,  z: 1.60,  w: 2.45, d: 1.55, op: 0.40, y: 0.009, shape: 'oval' },
    { x: -9.4,  z: -1.10, w: 1.65, d: 1.35, op: 0.44, y: 0.010, shape: 'rect', ry: 0.35 },
  ];

  // 8 根悬浮断柱水晶碑下方柔和浮空投影接地阴影（r = 16.4）
  const basePillarAngles = [-166, -142, -116, -98, -82, -64, -38, -14];
  for (let i = 0; i < basePillarAngles.length; i++) {
    const rad = THREE.MathUtils.degToRad(basePillarAngles[i]);
    shadowSpecs.push({
      x: Math.cos(rad) * 16.4,
      z: Math.sin(rad) * 16.4,
      w: 2.45,
      d: 2.45,
      op: 0.34,
      y: 0.008,
      shape: 'oval',
    });
  }

  const contactShadows = [];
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
  // 六、每帧动态联动 update(dt, elapsed, env) 与 100% 可逆释放 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeEl = elapsed || 0;
    const sunF = env.sunFactor ?? 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const duskF = env.duskFactor ?? 0;
    const flash = env.lightningFlash ?? 0;

    // 1. 替换后的高精折光棱晶簇缓转、呼吸与折射闪耀
    const prismGlow = 0.56 + nightF * 0.28 + duskF * 0.14 + flash * 1.1;
    mats.icePrism.emissiveIntensity = prismGlow;
    mats.icePrismSub.emissiveIntensity = prismGlow * 0.78;
    mats.porcelainMarble.emissiveIntensity = 0.05 + nightF * 0.04 + flash * 0.22;

    for (let i = 0; i < replacedPrisms.length; i++) {
      const rp = replacedPrisms[i];
      rp.prism.group.position.y = rp.baseY + Math.sin(safeEl * 1.15 + rp.phase) * 0.18;
      rp.prism.group.rotation.y = safeEl * 0.38 * rp.spinDir + rp.phase;
      rp.prism.ring.rotation.z = -safeEl * 0.65 * rp.spinDir + rp.phase;
      if (rp.prism.glintMat && rp.prism.glintSp) {
        const tw = 0.78 + 0.22 * Math.sin(safeEl * 2.6 + rp.phase);
        rp.prism.glintMat.opacity = Math.min(0.72, (0.28 + nightF * 0.16 + flash * 0.25) * tw);
        const sc = rp.prism.baseScale * (1.28 + 0.14 * tw);
        rp.prism.glintSp.scale.set(sc, sc * 1.38, 1);
      }
    }

    // 2. 前景冰晶拱柱与翼屏更新 + 环绕微悬碎晶浮动
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeEl, env);
    }
    for (let i = 0; i < fgFloatingShards.length; i++) {
      const fs = fgFloatingShards[i];
      fs.mesh.position.y = fs.baseY + Math.sin(safeEl * 1.7 + fs.phase) * 0.10;
      fs.mesh.rotation.y = safeEl * 0.95 + fs.phase;
    }

    // 3. 中景护栏墩顶冠微型冰晶微旋
    for (let i = 0; i < animatedPiers.length; i++) {
      const ap = animatedPiers[i];
      ap.pier.capCrystal.rotation.y = safeEl * 0.75 + ap.phase;
      ap.pier.capCrystal.position.y = 1.46 + Math.sin(safeEl * 1.8 + ap.phase) * 0.035;
      ap.pier.capHalo.rotation.z = -safeEl * 0.55 + ap.phase;
    }

    // 4. 星霜水镜倒影与玩家踏水涟漪
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(safeEl, env);
      if (playerMoved && safeEl - wp.lastStepTime > 0.30) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.90) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = safeEl;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 5. 接触阴影随昼夜亮度微调
    const shadowScale = 0.80 + 0.20 * Math.max(sunF, duskF * 0.6);
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
  }

  function dispose() {
    // 100% 可逆还原被隐藏的基底 8 枚低模前景浮晶
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      try {
        if (hiddenPlaceholders[i].obj) {
          hiddenPlaceholders[i].obj.visible = hiddenPlaceholders[i].prevVisible;
        }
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
