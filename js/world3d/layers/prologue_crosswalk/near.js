/**
 * js/world3d/layers/prologue_crosswalk/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 前世记忆 · 槐树教室与雨夜十字路口（prologue_crosswalk）— 近景框景与中景精修层（Near Layer）
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡中央行走通道与四机位（hero/near/props/far）及斑马线/双黄线规范：
 *   1. R2 前景克制框景（严保教室 17:28 挂钟、斑马线与主红绿灯 100% 通透无遮挡，仅在右缘安全边角保留现代暗钢护栏段）。
 *   2. R3 中景立面解积木化（接入 worldTex.pbrMaps('walnut'|'plaster'|'cobble')）：
 *      - 左侧教室胡桃木窗框线脚、窗台挑檐托口、与铜挂环严丝合缝的立体米白薄纱窗帘及布艺束带与黄铜挂钩；
 *      - 中央断裂带（x ≈ -1.02）锯齿倒角撕裂饰边与微光裂隙檐缘；
 *      - 右侧人行道花岗岩路缘压顶（斑马线低坡段严格避让）、防撞钢柱、排水格栅与齐平 z = -5.42 的便利店门框立柱。
 *   3. R4 深夜雨后深靛霓虹倒影水洼（专属暗夜 Shader：深靛沥青底 + 超柔羽化边 + 青/粉/红绿霓虹水波倒影，含主角踏水涟漪）+
 *      全场课桌椅、讲台、红绿灯柱、便利店、护栏、邮筒、电线杆与流线轿车底盘/四轮接触阴影（H.createContactShadowDecal）。
 */

/** 安全获取程序化 PBR 凹凸/粗糙度贴图组（无 DOM 或旧库环境下自动降级） */
function safePbr(worldTex, kind) {
  if (!worldTex || typeof worldTex.pbrMaps !== 'function') return {};
  try {
    const maps = worldTex.pbrMaps(kind) || {};
    const out = {};
    if (maps.bumpMap) out.bumpMap = maps.bumpMap;
    if (maps.roughnessMap) out.roughnessMap = maps.roughnessMap;
    return out;
  } catch (_) {
    return {};
  }
}

/**
 * 可逆隐藏基底教室窗畔的 2 片平直单面窗帘（PlaneGeometry 1.15×3.9 at z≈-4.74），
 * 以便用高精立体折褶米白薄纱窗帘（H.createDrapedFabricBanner）无重影替换，dispose() 100% 复原。
 */
function hideBaseFlatCurtains(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') return hidden;
  built.group.updateMatrixWorld(true);
  const wp = new THREE.Vector3();

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry || obj.geometry.type !== 'PlaneGeometry') return;
    const p = obj.geometry.parameters || {};
    if (Math.abs((p.width || 0) - 1.15) < 0.03 && Math.abs((p.height || 0) - 3.9) < 0.05) {
      obj.getWorldPosition(wp);
      if (wp.z < -4.2 && wp.x < 0) {
        hidden.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  });
  return hidden;
}

/** 只读定位基底静止浅蓝轿车 Group（用于让轮底接触阴影精准随黄/红灯微移贴合，零改动原节点） */
function findCarGroupReadOnly(built) {
  if (!built || !built.group || typeof built.group.traverse !== 'function') return null;
  let found = null;
  built.group.traverse((obj) => {
    if (found || !obj || !obj.isGroup || !obj.position) return;
    if (
      Math.abs(obj.position.x - 11.45) < 0.9 &&
      Math.abs(obj.position.z - (-1.55)) < 0.15 &&
      Math.abs(obj.rotation.y - 0.08) < 0.04 &&
      obj.children &&
      obj.children.length >= 18
    ) {
      found = obj;
    }
  });
  return found;
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'prologue_crosswalk_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -18,
    maxX: 18,
    minZ: -2.8,
    maxZ: 2.8,
  };
  const fgMinZ = walkBounds.maxZ + 0.60; // >= 3.40m，所有前景框景严格置于此前方

  // 可逆隐藏基底平直窗帘，并只读引用轿车 Group 以精准联动轮底阴影
  const hiddenCurtains = hideBaseFlatCurtains(THREE, built);
  const carGroupRef = findCarGroupReadOnly(built);

  // PBR 凹凸与粗糙度贴图组
  const pbrWalnut = safePbr(worldTex, 'walnut');
  const pbrPlaster = safePbr(worldTex, 'plaster');
  const pbrCobble = safePbr(worldTex, 'cobble');

  // 共享精修材质（全交 tracker 管理）
  const mats = {
    locustBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3a281d,
      ...pbrWalnut,
      bumpScale: 0.028,
      roughness: 0.90,
      metalness: 0.03,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x734b2e,
      ...pbrWalnut,
      bumpScale: 0.018,
      roughness: 0.56,
      metalness: 0.05,
    })),
    warmCedar: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x996a42,
      ...pbrWalnut,
      bumpScale: 0.014,
      roughness: 0.62,
      metalness: 0.04,
    })),
    agedPlaster: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xede0cc,
      ...pbrPlaster,
      bumpScale: 0.024,
      roughness: 0.88,
      metalness: 0.02,
    })),
    fractureBrick: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c4838,
      ...pbrCobble,
      bumpScale: 0.032,
      roughness: 0.88,
      metalness: 0.04,
    })),
    fractureConcrete: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      ...pbrCobble,
      bumpScale: 0.030,
      roughness: 0.90,
      metalness: 0.05,
    })),
    rebarIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2e2a29,
      roughness: 0.62,
      metalness: 0.78,
    })),
    fractureEdgeGlow: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x5ca8ff,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.44,
      roughness: 0.16,
      metalness: 0.20,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.84,
    })),
    brassRing: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4b06a,
      roughness: 0.30,
      metalness: 0.84,
    })),
    wetGranite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x556275,
      ...pbrCobble,
      bumpScale: 0.022,
      roughness: 0.42,
      metalness: 0.10,
    })),
    darkSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x18202c,
      roughness: 0.34,
      metalness: 0.84,
    })),
    gunmetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2b3648,
      roughness: 0.38,
      metalness: 0.78,
    })),
    chromeBand: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f0,
      roughness: 0.20,
      metalness: 0.90,
    })),
    reflectorWarm: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4c67a,
      emissive: new THREE.Color(0xe5a24a),
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.35,
    })),
    tiebackLinen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6d4b2,
      roughness: 0.78,
      metalness: 0.04,
    })),
    drainDark: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x05080f,
    })),
  };

  const curtains = [];
  const wetPuddles = [];
  const contactShadows = [];

  // ==========================================================================
  // 一、R2 前景克制框景（严格清除室内侵入枝叶与遮挡主红绿灯的前景灯罩，仅在右缘安全边角保留现代护栏）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'prologue_crosswalk_foreground_frame';
  group.add(fgGroup);

  const fgZRight = Math.max(fgMinZ + 1.25, 4.65);

  // 右下安全边角现代漆黑反光人行护栏段（严格位于斑马线东侧外缘 x ∈ [12.35, 13.95]，绝不切割斑马线与红绿灯视野）
  const fgUrbanGroup = new THREE.Group();
  fgGroup.add(fgUrbanGroup);

  const fgRailXs = [12.35, 13.95];
  for (let i = 0; i < fgRailXs.length; i++) {
    const rx = fgRailXs[i];
    const baseFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.12, 0.055, 10)), mats.gunmetal);
    baseFlange.position.set(rx, 0.028, fgZRight);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.88, 10)), mats.darkSteel);
    post.position.set(rx, 0.47, fgZRight);
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.054, 10, 8)), mats.chromeBand);
    cap.position.set(rx, 0.91, fgZRight);
    const reflectBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.08, 10)), mats.reflectorWarm);
    reflectBand.position.set(rx, 0.72, fgZRight);
    fgUrbanGroup.add(baseFlange, post, cap, reflectBand);

    const rSh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.40, y: 0.011, color: 0x070c16, shape: 'oval' });
    rSh.position.set(rx, 0.011, fgZRight);
    fgUrbanGroup.add(rSh);
    contactShadows.push({ decal: rSh, baseOp: 0.40 });
  }
  [0.80, 0.44].forEach((ry) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 1.60, 8)), mats.gunmetal);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(13.15, ry, fgZRight);
    fgUrbanGroup.add(bar);
  });

  // ==========================================================================
  // 二、R3 中景立面解积木化（教室窗框木线、折褶薄纱窗帘、断裂带碎墙、人行道缘石/防撞柱/排水格栅）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'prologue_crosswalk_midground_polish';
  group.add(midGroup);

  // 2.1 左半教室窗框胡桃木线脚、窗台挑檐托木与窗帘挂杆（x: -8.9 ~ -1.0, z ≈ -4.90）
  const winMoldGroup = new THREE.Group();
  winMoldGroup.position.set(-4.95, 0, -4.86);
  midGroup.add(winMoldGroup);

  // 窗台胡桃木倒角厚挑檐与底托线脚
  const sillNose = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.12, 0.075, 0.16)), mats.walnutTrim);
  sillNose.position.set(0, 1.355, 0.20);
  const sillApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.96, 0.11, 0.08)), mats.warmCedar);
  sillApron.position.set(0, 1.24, 0.06);
  // 窗台底 5 枚木托牙
  for (let b = -3.4; b <= 3.41; b += 1.7) {
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.14, 0.14)), mats.walnutTrim);
    corbel.position.set(b, 1.21, 0.12);
    winMoldGroup.add(corbel);
  }
  // 左右竖向木贴脸窗框柱与顶冠线脚
  [-3.94, 3.92].forEach((wx) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 4.38, 0.12)), mats.walnutTrim);
    jamb.position.set(wx, 3.46, 0.03);
    const bead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 4.32, 0.15)), mats.warmCedar);
    bead.position.set(wx + (wx < 0 ? 0.06 : -0.06), 3.46, 0.05);
    winMoldGroup.add(jamb, bead);
  });
  const headCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.24, 0.14, 0.18)), mats.walnutTrim);
  headCornice.position.set(0, 5.62, 0.05);
  const curtainRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 8.15, 10)), mats.walnutTrim);
  curtainRail.rotation.z = Math.PI * 0.5;
  curtainRail.position.set(0, 5.49, 0.15);
  // 窗帘杆端头圆木饰、挂杆托架与精准对齐每幅窗帘波峰的铜挂环 + 挂钩
  [-4.10, 4.10].forEach((fx) => {
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), mats.brassRing);
    finial.position.set(fx, 5.49, 0.15);
    const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.05, 0.16)), mats.brassRing);
    bracket.position.set(fx * 0.94, 5.49, 0.08);
    winMoldGroup.add(finial, bracket);
  });
  const ringXs = [-3.85, -3.60, -3.35, -3.10, -2.85, 2.75, 3.00, 3.25, 3.50, 3.75];
  const ringGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.007, 6, 12));
  const clipGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.038, 6));
  ringXs.forEach((rx) => {
    const ring = new THREE.Mesh(ringGeo, mats.brassRing);
    ring.rotation.y = Math.PI * 0.5;
    ring.position.set(rx, 5.49, 0.15);
    const clip = new THREE.Mesh(clipGeo, mats.brassRing);
    clip.position.set(rx, 5.448, 0.15);
    winMoldGroup.add(ring, clip);
  });
  winMoldGroup.add(sillNose, sillApron, headCornice, curtainRail);

  // 教室实墙竖向木饰柱线与墙顶石膏阴角线（破除大平面墙体积木感）
  [-18.22, -14.66, -9.00].forEach((px) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 6.18, 0.10)), mats.warmCedar);
    pil.position.set(px, 3.09, -4.88);
    midGroup.add(pil);
  });
  const ceilingCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.5, 0.14, 0.16)), mats.agedPlaster);
  ceilingCrown.position.set(-9.8, 6.12, -4.88);
  midGroup.add(ceilingCrown);

  // 2.2 左半教室窗畔立体米白薄纱窗帘（零偏航精准挂合铜环 + 立体布艺束带与窗框黄铜挂钩）
  const curtainSpecs = [
    { x: -8.30, y: 5.445, z: -4.71, jambX: -8.84, dir: -1, phase: 0.0 },
    { x: -1.70, y: 5.445, z: -4.71, jambX: -1.08, dir: 1, phase: 1.85 },
  ];
  for (let i = 0; i < curtainSpecs.length; i++) {
    const cs = curtainSpecs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.16,
      height: 3.92,
      primaryColor: '#fbf5e6',
      accentColor: '#d9bc8c',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.11,
      swallowtail: false,
      tieBack: true,
      fringe: false,
      withRod: false,
      anchor: 'top',
    });
    if (curtain.clothMesh && curtain.clothMesh.material) {
      curtain.clothMesh.material.transparent = true;
      curtain.clothMesh.material.opacity = 0.84;
      curtain.clothMesh.material.emissive = new THREE.Color(0xffd699);
      curtain.clothMesh.material.emissiveIntensity = 0.14;
      curtain.clothMesh.material.roughness = 0.82;
    }
    curtain.position.set(cs.x, cs.y, cs.z);
    midGroup.add(curtain);
    curtains.push({ banner: curtain, phase: cs.phase });

    // 真实束腰布艺绑带（在 downT=0.62 束腰处 y ≈ 3.015 紧裹纱帘并牵向窗框柱黄铜挂钩）
    const waistY = cs.y - 3.92 * 0.62;
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cs.jambX, waistY + 0.04, -4.81),
      new THREE.Vector3(cs.x + cs.dir * 0.30, waistY - 0.02, -4.56),
      new THREE.Vector3(cs.x, waistY - 0.05, -4.53),
      new THREE.Vector3(cs.x - cs.dir * 0.34, waistY - 0.01, -4.64),
      new THREE.Vector3(cs.jambX, waistY + 0.01, -4.80),
    ]);
    const tieStrap = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(strapCurve, 20, 0.022, 8, false)),
      mats.tiebackLinen
    );
    // 窗框木柱上的黄铜束带挂钩底座与圆钮
    const hookBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.024, 10)), mats.brassRing);
    hookBase.rotation.x = Math.PI * 0.5;
    hookBase.position.set(cs.jambX, waistY + 0.025, -4.81);
    const hookStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.012, 0.085, 8)), mats.brassRing);
    hookStem.rotation.x = Math.PI * 0.5;
    hookStem.position.set(cs.jambX, waistY + 0.025, -4.77);
    const hookKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), mats.brassRing);
    hookKnob.position.set(cs.jambX, waistY + 0.035, -4.725);
    midGroup.add(tieStrap, hookBase, hookStem, hookKnob);
  }

  // 2.3 P0-3 & P1-2 外科重铸：立体厚实教室断墙截面（真实墙厚混凝土/裸砖芯 + 断裂木龙骨/护墙板茬 + 弯曲裸露钢筋 + 微弱冰蓝空间晶体包边，彻底废除扁平白色锯齿纸条与杂乱灰折板！）
  const fractureGroup = new THREE.Group();
  fractureGroup.name = 'prologue_volumetric_wall_fracture';
  fractureGroup.position.set(-1.00, 0, -5.05);
  midGroup.add(fractureGroup);

  function createJaggedTearMesh(points2D, depth, mat, bevelThickness = 0.010, bevelSize = 0.008) {
    const sh = new THREE.Shape();
    sh.moveTo(points2D[0][0], points2D[0][1]);
    for (let i = 1; i < points2D.length; i++) sh.lineTo(points2D[i][0], points2D[i][1]);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness,
      bevelSize,
      bevelSegments: 2,
    }));
    geo.translate(0, 0, -depth * 0.5);
    return new THREE.Mesh(geo, mat);
  }

  // 1) 窗下矮墙立体断面（外皮残缺灰泥 + 内缩 0.26m 厚粗糙混凝土/红砖裸芯，层次分明绝不共面闪烁）
  const lowerCoreBrick = createJaggedTearMesh([
    [-0.02, 0.01], [0.22, 0.01], [0.16, 0.28], [0.27, 0.56], [0.18, 0.86],
    [0.24, 1.12], [0.12, 1.33], [-0.02, 1.33],
  ], 0.255, mats.fractureConcrete, 0.010, 0.008);
  const lowerBrickLayer = createJaggedTearMesh([
    [0.04, 0.14], [0.20, 0.18], [0.14, 0.44], [0.25, 0.62], [0.16, 0.92], [0.06, 0.88],
  ], 0.272, mats.fractureBrick, 0.006, 0.005);
  // 2) 窗上楣墙立体断面（实体混凝土断茬 + 裸露红砖芯）
  const upperCoreConcrete = createJaggedTearMesh([
    [-0.02, 5.535], [0.17, 5.535], [0.11, 5.76], [0.22, 5.98], [0.14, 6.23], [-0.02, 6.23],
  ], 0.255, mats.fractureConcrete, 0.010, 0.008);
  const upperBrickPatch = createJaggedTearMesh([
    [0.02, 5.62], [0.15, 5.66], [0.19, 5.96], [0.08, 6.14], [0.02, 6.08],
  ], 0.270, mats.fractureBrick, 0.006, 0.005);
  fractureGroup.add(lowerCoreBrick, lowerBrickLayer, upperCoreConcrete, upperBrickPatch);

  // 3) 从断墙中伸出的断裂木龙骨/护墙板茬与弯曲暗钢裸露钢筋
  const brokenWoodStubs = [
    { x: 0.14, y: 0.22, z: 0.14, len: 0.26, h: 0.055, d: 0.04, rz: 0.09 },
    { x: 0.16, y: 0.66, z: 0.14, len: 0.30, h: 0.065, d: 0.042, rz: -0.07 },
    { x: 0.12, y: 1.24, z: 0.15, len: 0.24, h: 0.075, d: 0.055, rz: 0.05 },
    { x: 0.13, y: 5.64, z: 0.08, len: 0.24, h: 0.060, d: 0.048, rz: -0.08 },
    { x: 0.11, y: 6.06, z: 0.10, len: 0.22, h: 0.055, d: 0.045, rz: 0.06 },
  ];
  brokenWoodStubs.forEach((ws, idx) => {
    const stub = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ws.len, ws.h, ws.d)),
      idx % 2 === 0 ? mats.walnutTrim : mats.warmCedar
    );
    stub.position.set(ws.x, ws.y, ws.z);
    stub.rotation.z = ws.rz;
    fractureGroup.add(stub);
  });

  const rebarSpecs = [
    { x: 0.24, y: 0.44, z: 0.02, len: 0.32, rz: -0.18, ry: 0.12 },
    { x: 0.26, y: 0.98, z: -0.04, len: 0.36, rz: 0.14, ry: -0.15 },
    { x: 0.22, y: 5.78, z: 0.02, len: 0.30, rz: -0.12, ry: 0.10 },
    { x: 0.20, y: 6.14, z: -0.03, len: 0.26, rz: 0.16, ry: -0.08 },
  ];
  rebarSpecs.forEach((rb) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, rb.len, 6)), mats.rebarIron);
    rod.rotation.set(0, rb.ry, Math.PI * 0.5 + rb.rz);
    rod.position.set(rb.x, rb.y, rb.z);
    fractureGroup.add(rod);
  });

  // 4) 沿断墙粗糙边缘攀附的微弱冰蓝空间晶体包边（精致小棱晶簇，绝无扁平大白纸条！）
  const rimShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  rimShardGeo.scale(0.42, 1.55, 0.38);
  const wallCrystalCoords = [
    [0.21, 0.24, 0.11, 0.45, 0.85], [0.27, 0.54, 0.06, -0.35, 1.05], [0.19, 0.82, 0.10, 0.30, 0.90],
    [0.24, 1.08, -0.04, -0.40, 0.95], [0.16, 1.32, 0.09, 0.25, 0.82],
    [0.18, 5.58, 0.10, -0.32, 0.92], [0.23, 5.92, 0.05, 0.38, 1.02], [0.16, 6.20, 0.08, -0.22, 0.88],
  ];
  wallCrystalCoords.forEach(([cx, cy, cz, rz, sc]) => {
    const cr = new THREE.Mesh(rimShardGeo, mats.fractureEdgeGlow);
    cr.position.set(cx, cy, cz);
    cr.rotation.set(0.18, cx * 3.1, rz);
    cr.scale.setScalar(sc);
    fractureGroup.add(cr);
  });

  // 5) P1-2 修整教室顶板右侧断面（紧贴对齐 ceilingSlab 右缘 x = -1.05，清爽实厚混凝土断口 + 断裂木过梁与短钢筋，彻底清除杂乱灰折板！）
  const ceilCapGroup = new THREE.Group();
  ceilCapGroup.position.set(-0.05, 6.25, 3.65); // 对应世界 (-1.05, 6.25, -1.40)
  const ceilBreakEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.21, 7.52)), mats.fractureConcrete);
  ceilBreakEdge.position.set(0.03, 0.0, 0.0);
  ceilCapGroup.add(ceilBreakEdge);
  [-2.8, -1.1, 0.6, 2.3].forEach((jz, idx) => {
    const joistStub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20 + (idx % 2) * 0.08, 0.11, 0.14)), mats.walnutTrim);
    joistStub.position.set(0.10, -0.10, jz);
    joistStub.rotation.z = idx % 2 === 0 ? 0.05 : -0.06;
    const roofRebar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.26, 6)), mats.rebarIron);
    roofRebar.rotation.z = Math.PI * 0.5 + (idx % 2 === 0 ? -0.10 : 0.08);
    roofRebar.position.set(0.14, 0.02, jz + 0.35);
    const roofCrystal = new THREE.Mesh(rimShardGeo, mats.fractureEdgeGlow);
    roofCrystal.position.set(0.09, -0.02, jz - 0.25);
    roofCrystal.rotation.set(0.3, idx * 1.1, -0.65);
    roofCrystal.scale.setScalar(0.76);
    ceilCapGroup.add(joistStub, roofRebar, roofCrystal);
  });
  fractureGroup.add(ceilCapGroup);

  // 2.4 右半段人行道精细化：花岗岩路缘压顶（斑马线低坡段严格避让零悬空）、防撞柱、排水格栅与便利店门框立柱
  const urbanTrimGroup = new THREE.Group();
  midGroup.add(urbanTrimGroup);

  // 路缘花岗岩压顶条（严格跳过斑马线全宽无障碍低坡段 x ∈ [4.8, 9.95]，零悬空滑板砖！）
  for (let cx = 2.0; cx <= 21.4; cx += 1.54) {
    if (cx + 0.74 > 4.75 && cx - 0.74 < 9.95) continue;
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.028, 0.18)), mats.wetGranite);
    coping.position.set(cx, 0.214, -3.42);
    urbanTrimGroup.add(coping);
  }

  // 3 处道路边缘铸铁雨水排水格栅（全部避开斑马线 x ∈ [4.4, 9.6]！）
  const drainXs = [2.65, 10.75, 16.45];
  const drainFrameGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.022, 0.40));
  const drainWellGeo = tracker.geo(new THREE.PlaneGeometry(0.66, 0.30));
  drainWellGeo.rotateX(-Math.PI * 0.5);
  const drainBarGeo = tracker.geo(new THREE.BoxGeometry(0.028, 0.026, 0.32));

  for (let i = 0; i < drainXs.length; i++) {
    const dg = new THREE.Group();
    dg.position.set(drainXs[i], 0.008, -3.12);
    const frame = new THREE.Mesh(drainFrameGeo, mats.gunmetal);
    const well = new THREE.Mesh(drainWellGeo, mats.drainDark);
    well.position.y = 0.012;
    dg.add(frame, well);
    for (let b = -3; b <= 3; b++) {
      const bar = new THREE.Mesh(drainBarGeo, mats.darkSteel);
      bar.position.set(b * 0.09, 0.014, 0);
      dg.add(bar);
    }
    urbanTrimGroup.add(dg);
  }

  // 人行道缘侧 3 根现代暗钢防撞柱（与全部护栏端柱 2.10/4.86/13.80/17.94 保持 >= 0.45m 净距且退至 z = -3.62 避开缘石压顶与斑马线低坡）
  const curbBollardXs = [1.65, 13.35, 18.40];
  for (let i = 0; i < curbBollardXs.length; i++) {
    const bx = curbBollardXs[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.18, -3.62);
    const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.10, 0.07, 10)), mats.gunmetal);
    collar.position.y = 0.035;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.068, 0.78, 10)), mats.darkSteel);
    shaft.position.y = 0.42;
    const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.066, 0.066, 0.065, 10)), mats.chromeBand);
    band.position.y = 0.68;
    const dome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.062, 10, 8)), mats.darkSteel);
    dome.position.y = 0.81;
    bg.add(collar, shaft, band, dome);
    urbanTrimGroup.add(bg);

    const bSh = H.createContactShadowDecal(tracker, { w: 0.44, d: 0.44, opacity: 0.36, y: 0.188, color: 0x070c16, shape: 'oval' });
    bSh.position.set(bx, 0.188, -3.62);
    urbanTrimGroup.add(bSh);
    contactShadows.push({ decal: bSh, baseOp: 0.36 });
  }

  // 24H 便利店门面左右橱窗踢脚板（彻底让出中央自动玻璃门通道，不再堵门！）与外包装饰壁柱（严离铝合金竖梃 7.34/10.36/12.44/15.46，零穿模零共面）
  [8.88, 13.92].forEach((kx) => {
    const storeKickplate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.14, 0.05)), mats.darkSteel);
    storeKickplate.position.set(kx, 0.25, -5.365);
    urbanTrimGroup.add(storeKickplate);
  });
  [7.16, 10.26, 12.54, 15.64].forEach((sx) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 2.80, 0.08)), mats.gunmetal);
    pil.position.set(sx, 1.72, -5.345);
    urbanTrimGroup.add(pil);
  });

  // ==========================================================================
  // 三、R4 深夜雨后深靛霓虹倒影水洼（专属暗夜 Shader：深靛湿沥青底 + 极柔羽化边缘 + 细长青/粉/红绿霓虹水波倒影，零白昼蓝天白云！）
  // ==========================================================================
  function createMidnightNeonPuddle({ radiusX, radiusZ, y, seed, neonTintA, neonTintB, sigTint, opacity }) {
    const g = new THREE.Group();
    const geo = tracker.geo(new THREE.PlaneGeometry(radiusX * 2.4, radiusZ * 2.4));
    geo.rotateX(-Math.PI * 0.5);

    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: seed * 0.137 },
        uOpacity: { value: opacity },
        uNight: { value: 0.88 },
        uFlash: { value: 0.0 },
        uNeonA: { value: new THREE.Color(neonTintA) },
        uNeonB: { value: new THREE.Color(neonTintB) },
        uSigCol: { value: new THREE.Color(sigTint) },
        uStepPos: { value: new THREE.Vector2(0, 0) },
        uStepTime: { value: -20.0 },
        uRadii: { value: new THREE.Vector2(radiusX, radiusZ) },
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
        uniform float uSeed;
        uniform float uOpacity;
        uniform float uNight;
        uniform float uFlash;
        uniform vec3 uNeonA;
        uniform vec3 uNeonB;
        uniform vec3 uSigCol;
        uniform vec2 uStepPos;
        uniform float uStepTime;
        uniform vec2 uRadii;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        void main() {
          vec2 p = (vUv - 0.5) * 2.4;
          float ang = atan(p.y, p.x);
          // 有机不规则水洼轮廓（多谐波扰动，零硬切椭圆边）
          float shapeMod = 1.0
            + 0.14 * sin(ang * 2.0 + uSeed * 3.1)
            + 0.09 * cos(ang * 3.0 - uSeed * 5.7)
            + 0.05 * sin(ang * 5.0 + uSeed * 1.9);
          float r = length(p) / shapeMod;

          // 超柔羽化透明外缘，自然融进深色湿沥青
          float edgeMask = 1.0 - smoothstep(0.28, 1.02, r);
          if (edgeMask <= 0.002) discard;

          // 极细微的雨滴水面涟漪扰动
          float waveA = sin(p.y * 18.0 + uTime * 2.4 + sin(p.x * 9.0 + uSeed)) * 0.5 + 0.5;
          float waveB = cos(p.y * 27.0 - uTime * 3.1 + p.x * 11.0) * 0.5 + 0.5;
          float rippleWarp = (waveA - 0.5) * 0.10 + (waveB - 0.5) * 0.06;

          // 深夜镜面深靛黑底色（绝不反射白昼晴空白云）
          vec3 baseCol = vec3(0.018, 0.028, 0.054) * (0.85 + 0.25 * (1.0 - r));

          // 纵向拉长的柔和霓虹/信号灯湿润倒影光柱
          float streakA = exp(-pow((p.x + 0.28 + rippleWarp) / 0.24, 2.0)) * (0.48 + 0.52 * waveA);
          float streakB = exp(-pow((p.x - 0.34 - rippleWarp) / 0.22, 2.0)) * (0.46 + 0.54 * waveB);
          float streakSig = exp(-pow((p.x - 0.02 + rippleWarp * 1.3) / 0.28, 2.0)) * (0.42 + 0.58 * sin(p.y * 14.0 + uTime * 2.0) * 0.5 + 0.25);
          float vFade = 1.0 - smoothstep(0.15, 0.92, abs(p.y));

          float nightBoost = 0.45 + 0.45 * uNight;
          vec3 col = baseCol;
          col += uNeonA * streakA * vFade * 0.22 * nightBoost;
          col += uNeonB * streakB * vFade * 0.18 * nightBoost;
          col += uSigCol * streakSig * vFade * 0.14 * nightBoost;

          // 极克制稀疏雨点微圈
          vec2 cell = floor((p + uSeed) * 2.4);
          vec2 loc = fract((p + uSeed) * 2.4) - 0.5;
          float rnd = hash21(cell);
          float ph = fract(uTime * (0.50 + rnd * 0.40) + rnd * 6.28);
          float dr = length(loc - (vec2(hash21(cell + 7.1), hash21(cell + 13.7)) - 0.5) * 0.45);
          float rainRing = smoothstep(0.032, 0.0, abs(dr - ph * 0.34)) * (1.0 - ph) * step(0.62, rnd);
          col += vec3(0.24, 0.42, 0.62) * rainRing * 0.16;

          // 主角踏水涟漪（若有触发）
          float sdt = uTime - uStepTime;
          if (sdt > 0.0 && sdt < 2.2) {
            vec2 spNorm = uStepPos / max(uRadii, vec2(0.1));
            float sd = length(p - spNorm);
            float sr = sdt * 0.85;
            float sRing = smoothstep(0.08, 0.0, abs(sd - sr)) * (1.0 - sdt / 2.2);
            col += vec3(0.42, 0.76, 0.96) * sRing * 0.55;
          }

          col += vec3(0.24, 0.36, 0.52) * uFlash * 0.38;
          float alpha = edgeMask * edgeMask * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
        }
      `,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    mesh.renderOrder = 1;
    g.add(mesh);

    g.update = (elapsed, env = {}) => {
      mat.uniforms.uTime.value = elapsed || 0;
      mat.uniforms.uNight.value = typeof env.nightFactor === 'number' ? env.nightFactor : 0.88;
      mat.uniforms.uFlash.value = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0.0;
    };
    g.triggerRipple = (lx, lz) => {
      mat.uniforms.uStepPos.value.set(lx, lz);
      mat.uniforms.uStepTime.value = mat.uniforms.uTime.value;
    };
    return g;
  }

  // P0-2 外科清除：移除原书包旁突兀青绿油渍水洼（x=2.45, z=-2.38），仅保留斑马线南缘、便利店前与东侧克制深靛雨洼
  const puddleSpecs = [
    // ① 斑马线南缘路外暗夜水洼（严格 z > 3.35，克制冷蓝暗夜微倒影）
    { x: 6.45, z: 3.65, rx: 1.38, rz: 0.50, ry: -0.07, y: 0.011, neonTintA: 0x0ea5e9, neonTintB: 0x1e40af, sigTint: 0x38bdf8, opacity: 0.46, seed: 217, walkable: false },
    // ② 便利店门前人行道湿润暗镜滩（坐落于人行道顶面 y = 0.18，柔和倒映青/粉霓虹丝）
    { x: 12.15, z: -4.32, rx: 1.36, rz: 0.48, ry: 0.05, y: 0.190, neonTintA: 0x06b6d4, neonTintB: 0xec4899, sigTint: 0x93c5fd, opacity: 0.44, seed: 331, walkable: false },
    // ③ 东侧路缘水洼（可行走区内，避开双黄线与轿车轮胎）
    { x: 15.85, z: -2.58, rx: 1.18, rz: 0.48, ry: -0.14, y: 0.011, neonTintA: 0xec4899, neonTintB: 0x0ea5e9, sigTint: 0x60a5fa, opacity: 0.44, seed: 443, walkable: true },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = createMidnightNeonPuddle({
      radiusX: ps.rx,
      radiusZ: ps.rz,
      y: ps.y,
      seed: ps.seed,
      neonTintA: ps.neonTintA,
      neonTintB: ps.neonTintB,
      sigTint: ps.sigTint,
      opacity: ps.opacity,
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
      walkable: ps.walkable,
      lastStepTime: -10,
    });
  }

  // ==========================================================================
  // 四、R4 全场环境光遮蔽接触阴影（H.createContactShadowDecal）彻底去悬浮
  // ==========================================================================
  const warmAo = 0x261a10; // 左半夕阳教室暖褐阴影
  const coolAo = 0x070c16; // 右半雨夜都市冷靛阴影

  const staticShadowSpecs = [
    // --- 左半段：教室 3 组课桌与座椅、讲台、扫帚、墙根、冰晶裂隙 ---
    { x: -9.60, z: -1.45, w: 1.48, d: 0.96, op: 0.36, y: 0.009, color: warmAo, shape: 'rect' },
    { x: -9.54, z: -0.90, w: 0.78, d: 0.72, op: 0.30, y: 0.009, color: warmAo, shape: 'oval', ry: 0.16 },
    { x: -6.20, z: -2.55, w: 1.46, d: 0.94, op: 0.35, y: 0.009, color: warmAo, shape: 'rect' },
    { x: -6.16, z: -2.01, w: 0.76, d: 0.70, op: 0.28, y: 0.009, color: warmAo, shape: 'oval', ry: -0.12 },
    { x: -12.70, z: -2.55, w: 1.46, d: 0.94, op: 0.35, y: 0.009, color: warmAo, shape: 'rect' },
    { x: -12.66, z: -2.01, w: 0.76, d: 0.70, op: 0.28, y: 0.009, color: warmAo, shape: 'oval', ry: 0.08 },
    // 讲台与靠墙值日扫帚
    { x: -15.20, z: -3.70, w: 1.48, d: 1.02, op: 0.40, y: 0.009, color: warmAo, shape: 'rect' },
    { x: -14.22, z: -4.58, w: 0.56, d: 0.42, op: 0.30, y: 0.009, color: warmAo, shape: 'oval' },
    // 教室后墙踢脚线沿线柔和压地阴影
    { x: -13.60, z: -4.76, w: 9.8, d: 0.62, op: 0.24, y: 0.008, color: warmAo, shape: 'rect' },
    { x: -4.95, z: -4.76, w: 7.9, d: 0.62, op: 0.22, y: 0.008, color: warmAo, shape: 'rect' },
    // 左侧冰晶裂隙双晶簇与左前角霜晶
    { x: -17.65, z: -1.05, w: 1.45, d: 1.45, op: 0.36, y: 0.010, color: 0x0b2038, shape: 'oval' },
    { x: -17.35, z: 1.18, w: 1.25, d: 1.25, op: 0.34, y: 0.010, color: 0x0b2038, shape: 'oval' },
    { x: -16.20, z: 4.35, w: 1.10, d: 1.10, op: 0.32, y: 0.010, color: 0x0b2038, shape: 'oval' },
    // --- 右半段：人行道红绿灯柱与控制箱、便利店门面、伞架、自动贩卖机、邮筒、电线杆、护栏、前缘警示柱 ---
    { x: 5.80, z: -4.10, w: 1.10, d: 1.10, op: 0.46, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 4.96, z: -4.14, w: 1.05, d: 0.82, op: 0.44, y: 0.188, color: coolAo, shape: 'rect' },
    { x: 11.40, z: -5.36, w: 9.00, d: 0.90, op: 0.40, y: 0.187, color: coolAo, shape: 'rect' },
    { x: 9.52, z: -5.18, w: 0.68, d: 0.48, op: 0.36, y: 0.188, color: coolAo, shape: 'rect' },
    { x: 16.46, z: -5.82, w: 1.48, d: 1.12, op: 0.44, y: 0.188, color: coolAo, shape: 'rect' },
    { x: 3.25, z: -4.85, w: 0.88, d: 0.88, op: 0.42, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 1.25, z: -4.65, w: 0.95, d: 0.95, op: 0.44, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 17.52, z: -5.12, w: 0.95, d: 0.95, op: 0.44, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 3.48, z: -3.56, w: 3.25, d: 0.48, op: 0.32, y: 0.187, color: coolAo, shape: 'rect' },
    { x: 15.85, z: -3.56, w: 4.50, d: 0.48, op: 0.32, y: 0.187, color: coolAo, shape: 'rect' },
    { x: 2.65, z: 4.35, w: 0.92, d: 0.72, op: 0.28, y: 0.010, color: coolAo, shape: 'oval' },
    { x: 14.85, z: 4.35, w: 0.92, d: 0.72, op: 0.28, y: 0.010, color: coolAo, shape: 'oval' },
  ];

  for (let i = 0; i < staticShadowSpecs.length; i++) {
    const s = staticShadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: s.color,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // 浅蓝静止轿车专属底盘 + 4 轮胎接触阴影组（每帧只读跟随 carGroupRef.position.x 精准贴地）
  const carShadowGroup = new THREE.Group();
  carShadowGroup.position.set(11.45, 0, -1.55);
  carShadowGroup.rotation.y = 0.08;
  midGroup.add(carShadowGroup);

  const carBodyShadow = H.createContactShadowDecal(tracker, {
    w: 4.90,
    d: 2.26,
    opacity: 0.56,
    y: 0.010,
    color: coolAo,
    shape: 'rect',
  });
  carBodyShadow.position.x = 0.26;
  carShadowGroup.add(carBodyShadow);
  contactShadows.push({ decal: carBodyShadow, baseOp: 0.56 });

  const tireOffsets = [
    [-1.00, 0.88],
    [-1.00, -0.88],
    [1.55, 0.88],
    [1.55, -0.88],
  ];
  for (let i = 0; i < tireOffsets.length; i++) {
    const [tx, tz] = tireOffsets[i];
    const tireSh = H.createContactShadowDecal(tracker, {
      w: 0.84,
      d: 0.42,
      opacity: 0.58,
      y: 0.012,
      color: 0x04070d,
      shape: 'oval',
    });
    tireSh.position.set(tx, 0.012, tz);
    carShadowGroup.add(tireSh);
    contactShadows.push({ decal: tireSh, baseOp: 0.58 });
  }

  // P0-3 外科精修：希尔维亚双靴正下方双椭圆深色柔和接触 AO 阴影（紧贴地面 y = groundY + 0.008, depthWrite: false, 核心不透明度 0.62，彻底钉实接地感！）
  const sylviaBootShadowGroup = new THREE.Group();
  sylviaBootShadowGroup.name = 'sylvia_dual_boot_contact_shadow';
  const defaultSpawn = (built && built.spawns && Array.isArray(built.spawns.default))
    ? built.spawns.default
    : [0.35, 0.95];
  sylviaBootShadowGroup.position.set(defaultSpawn[0], 0.0, defaultSpawn[1]);
  midGroup.add(sylviaBootShadowGroup);

  function createBootAoTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;
    const rad = g.createRadialGradient(64, 64, 4, 64, 64, 60);
    rad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    rad.addColorStop(0.42, 'rgba(255, 255, 255, 0.78)');
    rad.addColorStop(0.74, 'rgba(255, 255, 255, 0.26)');
    rad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const bootAoAlphaTex = createBootAoTex();

  const bootCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x040710,
    alphaMap: bootAoAlphaTex,
    transparent: true,
    opacity: 0.62, // 精准落在核心不透明度 0.58 ~ 0.65 区间
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const bootStanceBridgeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x050914,
    alphaMap: bootAoAlphaTex,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));

  const bootOvalGeo = tracker.geo(new THREE.PlaneGeometry(0.40, 0.24));
  bootOvalGeo.rotateX(-Math.PI * 0.5);
  const leftBootShadow = new THREE.Mesh(bootOvalGeo, bootCoreMat);
  leftBootShadow.name = 'sylvia_left_boot_contact_ao';
  leftBootShadow.position.set(-0.18, 0.008, 0.02);
  leftBootShadow.renderOrder = 5;

  const rightBootShadow = new THREE.Mesh(bootOvalGeo, bootCoreMat);
  rightBootShadow.name = 'sylvia_right_boot_contact_ao';
  rightBootShadow.position.set(0.18, 0.008, -0.01);
  rightBootShadow.renderOrder = 5;

  const stanceBridgeGeo = tracker.geo(new THREE.PlaneGeometry(0.96, 0.44));
  stanceBridgeGeo.rotateX(-Math.PI * 0.5);
  const stanceBridgeShadow = new THREE.Mesh(stanceBridgeGeo, bootStanceBridgeMat);
  stanceBridgeShadow.name = 'sylvia_stance_contact_ao';
  stanceBridgeShadow.position.set(0.0, 0.007, 0.005);
  stanceBridgeShadow.renderOrder = 4;

  sylviaBootShadowGroup.add(stanceBridgeShadow, leftBootShadow, rightBootShadow);

  // ==========================================================================
  // 五、R7 每帧动画联动（零每帧 GC）与 dispose() 完整释放/复原
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const t = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.26;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.35;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0.25;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0.85;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 教室立体米白薄纱窗帘夏日微风拂动
    const curtainStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < curtains.length; i++) {
      const c = curtains[i];
      c.banner.sway(t + c.phase, curtainStrength);
    }

    // 2. 雨后路缘与人行道暗夜霓虹水洼倒影、主角踏水涟漪与双靴接触 AO 阴影实时贴地追踪
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    if (hasPlayer) {
      sylviaBootShadowGroup.position.set(env.playerX, 0.0, env.playerZ);
    }
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(t, env);
      if (wp.walkable && playerMoved && t - wp.lastStepTime > 0.32) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.92) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = t;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 3. 轿车接触阴影精准跟随基底轿车微移
    if (carGroupRef) {
      carShadowGroup.position.x = carGroupRef.position.x;
    }

    // 4. 反光条微弱脉动 & 接触阴影自然呼吸
    mats.reflectorWarm.emissiveIntensity = 0.28 + nightF * 0.20 + duskF * 0.12;
    mats.fractureEdgeGlow.emissiveIntensity = Math.min(0.68, 0.38 + 0.08 * Math.sin(t * 1.9) + flash * 0.20);
    bootCoreMat.opacity = 0.62;

    const shadowScale = 0.84 + 0.16 * Math.max(sunF, duskF);
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
  }

  function dispose() {
    for (let i = 0; i < hiddenCurtains.length; i++) {
      const item = hiddenCurtains[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenCurtains.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
