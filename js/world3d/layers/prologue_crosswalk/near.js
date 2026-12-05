/**
 * js/world3d/layers/prologue_crosswalk/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 前世记忆 · 槐树教室与雨夜十字路口（prologue_crosswalk）— 近景框景与中景精修层（Near Layer）
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡中央行走通道与四机位（hero/near/props/far）及斑马线/双黄线规范：
 *   1. R2 双幕前景框景（严格 z > walkBounds.maxZ + 0.55，即 z ∈ [4.65, 5.45]）：
 *      - 左侧（x <= -4.75）：苍劲老槐树枝干（CatmullRomCurve3 + TubeGeometry）+ 夏日澄澈绿槐叶冠与垂落奶油白槐花簇；
 *      - 右侧（x >= +5.65）：现代都市暗钢红绿灯悬臂边角与防潮灯罩 + 反光漆黑人行护栏柱（严保斑马线与四机位视野 100% 通透）。
 *   2. R3 中景立面解积木化（接入 worldTex.pbrMaps('walnut'|'plaster'|'cobble')）：
 *      - 左侧教室胡桃木窗框线脚、窗台挑檐托口与可逆替换的立体折褶米白薄纱窗帘（H.createDrapedFabricBanner style:'curtain'）；
 *      - 中央断裂带（x ≈ -1.05）碎墙石膏层次、裸露砖茬与断木护墙板立面；
 *      - 右侧人行道花岗岩路缘压顶、金属防撞柱、铸铁排水格栅与便利店铝合金门柱。
 *   3. R4 路缘与人行道雨后水洼镜滩（H.createWetPuddleMirror，严避黑白斑马线与双黄线，含主角踏水涟漪）+
 *      全场课桌椅、讲台、红绿灯柱、便利店、护栏、邮筒、电线杆与浅蓝轿车底盘/四轮接触阴影（H.createContactShadowDecal）。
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
      color: 0x8f5b46,
      ...pbrCobble,
      bumpScale: 0.026,
      roughness: 0.86,
      metalness: 0.04,
    })),
    fractureEdgeGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.28,
      roughness: 0.35,
      metalness: 0.15,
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
    visorLensCool: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7aa4c8,
      emissive: new THREE.Color(0x64a2d4),
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.15,
    })),
    drainDark: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x05080f,
    })),
  };

  const foliageClusters = [];
  const curtains = [];
  const wetPuddles = [];
  const contactShadows = [];

  // ==========================================================================
  // 一、R2 前景双幕电影级框景（严格 z >= 4.65，严保中轴与四机位视野 100% 通透）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'prologue_crosswalk_foreground_frame';
  group.add(fgGroup);

  const fgZLeft = Math.max(fgMinZ + 1.55, 4.95);
  const fgZRight = Math.max(fgMinZ + 1.35, 4.75);

  // 1.1 左前景：苍劲夏日老槐树枝干（CatmullRomCurve3 + TubeGeometry）与翠绿槐叶/白槐花簇
  function addLocustBough(pts, r) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const geo = tracker.geo(new THREE.TubeGeometry(curve, 18, r, 8, false));
    const mesh = new THREE.Mesh(geo, mats.locustBark);
    fgGroup.add(mesh);
    return mesh;
  }

  // 主上探槐枝（自画面左上外沿舒展至 x = -4.85，严避教室黑板/课桌中心）
  addLocustBough([
    [-11.4, 3.6, fgZLeft + 0.22],
    [-9.2, 5.15, fgZLeft + 0.16],
    [-7.1, 6.02, fgZLeft + 0.08],
    [-5.55, 6.22, fgZLeft + 0.02],
    [-4.75, 6.05, fgZLeft - 0.04],
  ], 0.115);

  // 次级斜垂细槐枝
  addLocustBough([
    [-8.6, 5.25, fgZLeft + 0.12],
    [-7.35, 5.38, fgZLeft + 0.04],
    [-6.25, 5.15, fgZLeft - 0.02],
  ], 0.062);

  // 左侧外沿低枝（压稳左侧边角，绝不挡教室课桌）
  addLocustBough([
    [-11.0, 2.35, fgZLeft + 0.18],
    [-9.45, 3.35, fgZLeft + 0.10],
    [-8.15, 3.72, fgZLeft + 0.04],
  ], 0.075);

  // 左前景夏日绿槐叶冠与奶油白槐花簇（澄澈夏日翠绿 + 奶油白花 + 琥珀暖阳金）
  const fgLocustSpecs = [
    { x: -7.45, y: 6.18, z: fgZLeft + 0.06, variant: 'canopy', style: 'oak', w: 3.45, h: 2.05, d: 1.75, layers: 9, color: 0xcbf4b8, seed: 811, sway: 0.048 },
    { x: -5.45, y: 6.15, z: fgZLeft + 0.02, variant: 'canopy', style: 'oak', w: 2.55, h: 1.55, d: 1.35, layers: 8, color: 0xe8f5b2, seed: 821, sway: 0.056 },
    { x: -6.35, y: 5.25, z: fgZLeft + 0.02, variant: 'canopy', style: 'cherry', w: 1.85, h: 1.25, d: 1.10, layers: 7, color: 0xfffef2, seed: 827, sway: 0.060 },
    { x: -5.15, y: 5.85, z: fgZLeft - 0.02, variant: 'vine', style: 'frostBloom', w: 1.35, h: 1.55, d: 0.42, layers: 4, color: 0xfffdf0, seed: 829, sway: 0.064 },
    { x: -8.35, y: 3.78, z: fgZLeft + 0.04, variant: 'canopy', style: 'oak', w: 2.45, h: 1.55, d: 1.35, layers: 7, color: 0xd6f6be, seed: 839, sway: 0.052 },
    // 左下边角夏日低矮灌丛（x = -9.15，避开 -16.2 霜晶与 -9.6 课桌前景视野）
    { x: -9.15, y: 0.0, z: fgZLeft + 0.12, variant: 'bush', style: 'oak', w: 2.55, h: 1.55, d: 1.65, layers: 7, color: 0xbceaa8, seed: 853, sway: 0.036, shadow: true },
  ];

  for (let i = 0; i < fgLocustSpecs.length; i++) {
    const sp = fgLocustSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: sp.variant,
      style: sp.style,
      width: sp.w,
      height: sp.h,
      depth: sp.d,
      layers: isSoftware ? Math.max(4, sp.layers - 2) : sp.layers,
      color: sp.color,
      seed: sp.seed,
      swayAmp: sp.sway,
      withShadow: !!sp.shadow,
    });
    cl.position.set(sp.x, sp.y, sp.z);
    fgGroup.add(cl);
    foliageClusters.push(cl);
  }

  // 1.2 右前景：现代都市红绿灯金属悬臂杆边角 + 反光人行护栏柱（x >= +5.65，绝不挡斑马线/双黄线/四机位）
  const fgUrbanGroup = new THREE.Group();
  fgGroup.add(fgUrbanGroup);

  // 右上外沿红绿灯悬臂立柱与横臂（立柱位于画面外右侧 x = +9.45，悬臂轻探至 x = +5.70）
  const fgMast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 7.2, 10)), mats.darkSteel);
  fgMast.position.set(9.45, 3.6, fgZRight + 0.25);
  const fgArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, 3.85, 10)), mats.darkSteel);
  fgArm.rotation.z = Math.PI * 0.5;
  fgArm.position.set(7.55, 6.02, fgZRight + 0.25);
  const fgArmCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.115, 0.22, 10)), mats.gunmetal);
  fgArmCollar.rotation.z = Math.PI * 0.5;
  fgArmCollar.position.set(9.28, 6.02, fgZRight + 0.25);
  const fgArmBrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 1.95, 8)), mats.gunmetal);
  fgArmBrace.rotation.z = 0.62;
  fgArmBrace.position.set(8.62, 6.42, fgZRight + 0.25);

  // 悬臂末端侧面灯箱边角与遮雨罩（克制冷白微光，零 PointLight，不抢中景主信号灯）
  const fgHoodGroup = new THREE.Group();
  fgHoodGroup.position.set(6.05, 5.88, fgZRight + 0.14);
  fgHoodGroup.rotation.y = 0.26;
  const fgBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.66, 0.34)), mats.darkSteel);
  const fgVisor = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 10, 1, true, Math.PI * 0.5, Math.PI)),
    mats.darkSteel
  );
  fgVisor.rotation.x = Math.PI * 0.5;
  fgVisor.position.set(0, -0.10, -0.22);
  const fgLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.11, 14)), mats.visorLensCool);
  fgLens.rotation.y = Math.PI;
  fgLens.position.set(0, -0.10, -0.175);
  fgHoodGroup.add(fgBox, fgVisor, fgLens);
  fgUrbanGroup.add(fgMast, fgArm, fgArmCollar, fgArmBrace, fgHoodGroup);

  // 右下外沿现代漆黑反光人行护栏柱段（x = 6.65 ~ 8.35, z = 4.75，避开基底 3.4 & 15.2 警示柱）
  const fgRailXs = [6.65, 8.25];
  for (let i = 0; i < fgRailXs.length; i++) {
    const rx = fgRailXs[i];
    const baseFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 10)), mats.gunmetal);
    baseFlange.position.set(rx, 0.03, fgZRight);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.062, 0.96, 10)), mats.darkSteel);
    post.position.set(rx, 0.51, fgZRight);
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.058, 10, 8)), mats.chromeBand);
    cap.position.set(rx, 0.99, fgZRight);
    const reflectBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.058, 0.09, 10)), mats.reflectorWarm);
    reflectBand.position.set(rx, 0.78, fgZRight);
    fgUrbanGroup.add(baseFlange, post, cap, reflectBand);

    const rSh = H.createContactShadowDecal(tracker, { w: 0.65, d: 0.65, opacity: 0.42, y: 0.011, color: 0x070c16, shape: 'oval' });
    rSh.position.set(rx, 0.011, fgZRight);
    fgUrbanGroup.add(rSh);
    contactShadows.push({ decal: rSh, baseOp: 0.42 });
  }
  // 护栏双横杆（连接 6.65 至 8.25）
  [0.86, 0.48].forEach((ry) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 1.62, 8)), mats.gunmetal);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(7.45, ry, fgZRight);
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
  // 窗帘杆端头圆木饰与铜挂环
  [-4.10, 4.10].forEach((fx) => {
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), mats.brassRing);
    finial.position.set(fx, 5.49, 0.15);
    winMoldGroup.add(finial);
  });
  [-3.65, -3.35, -3.05, 3.05, 3.35, 3.65].forEach((rx) => {
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.007, 6, 12)), mats.brassRing);
    ring.rotation.y = Math.PI * 0.5;
    ring.position.set(rx, 5.49, 0.15);
    winMoldGroup.add(ring);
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

  // 2.2 左半教室窗畔微风轻拂的立体米白薄纱窗帘（H.createDrapedFabricBanner style: 'curtain'）
  const curtainSpecs = [
    { x: -8.24, y: 5.46, z: -4.70, ry: 0.12, phase: 0.0 },
    { x: -1.72, y: 5.46, z: -4.70, ry: -0.12, phase: 1.85 },
  ];
  for (let i = 0; i < curtainSpecs.length; i++) {
    const cs = curtainSpecs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.24,
      height: 3.92,
      primaryColor: '#fbf5e6',
      accentColor: '#d9bc8c',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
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
    curtain.rotation.y = cs.ry;
    midGroup.add(curtain);
    curtains.push({ banner: curtain, phase: cs.phase });
  }

  // 2.3 中央断裂带碎墙立面解积木化（x ≈ -1.05 ~ -0.35, z = -5.05，打破教室后墙与屋檐的生硬直角断口）
  const fractureGroup = new THREE.Group();
  fractureGroup.position.set(-1.02, 0, -5.04);
  midGroup.add(fractureGroup);

  // 锯齿状剥落石膏墙茬与裸露砖石内芯
  const fractureSlabs = [
    { x: 0.14, y: 0.36, z: 0.01, w: 0.36, h: 0.68, d: 0.28, rz: -0.05, mat: mats.agedPlaster },
    { x: 0.32, y: 0.22, z: -0.02, w: 0.24, h: 0.42, d: 0.22, rz: -0.14, mat: mats.fractureBrick },
    { x: 0.22, y: 0.92, z: 0.02, w: 0.44, h: 0.48, d: 0.26, rz: 0.08, mat: mats.agedPlaster },
    { x: 0.12, y: 1.24, z: 0.04, w: 0.32, h: 0.24, d: 0.22, rz: -0.10, mat: mats.fractureBrick },
    { x: 0.18, y: 5.76, z: 0.01, w: 0.46, h: 0.48, d: 0.28, rz: 0.12, mat: mats.agedPlaster },
    { x: 0.38, y: 6.02, z: -0.02, w: 0.32, h: 0.28, d: 0.24, rz: 0.22, mat: mats.fractureBrick },
  ];
  for (let i = 0; i < fractureSlabs.length; i++) {
    const fs = fractureSlabs[i];
    const slab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fs.w, fs.h, fs.d)), fs.mat);
    slab.position.set(fs.x, fs.y, fs.z);
    slab.rotation.z = fs.rz;
    fractureGroup.add(slab);
  }
  // 断裂胡桃木护墙板残片与裸露木龙骨条
  [0.24, 0.56, 0.88, 1.14].forEach((ly, idx) => {
    const lath = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32 + (idx % 2) * 0.16, 0.065, 0.07)), mats.walnutTrim);
    lath.position.set(0.18 + (idx % 2) * 0.08, ly, 0.15);
    lath.rotation.z = (idx % 2 === 0 ? -1 : 1) * 0.06;
    fractureGroup.add(lath);
  });
  // 天花板右断口阶梯碎檐与微光记忆裂纹棱
  for (let i = 0; i < 4; i++) {
    const ceilChip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.34 + i * 0.08, 0.16, 1.35 - i * 0.18)),
      i % 2 === 0 ? mats.agedPlaster : mats.fractureEdgeGlow
    );
    ceilChip.position.set(-0.55 + i * 0.12, 6.24 - i * 0.03, 0.65 + i * 1.45);
    ceilChip.rotation.y = (i - 1.5) * 0.16;
    fractureGroup.add(ceilChip);
  }

  // 2.4 右半段人行道精细化：花岗岩路缘压顶、防撞钢柱、排水格栅与便利店门框立柱（严避斑马线）
  const urbanTrimGroup = new THREE.Group();
  midGroup.add(urbanTrimGroup);

  // 路缘斜角花岗岩压顶条（沿 z = -3.44 贴合原路缘石顶面，赋予粗糙颗粒与湿润反光质感）
  for (let cx = 2.0; cx <= 20.5; cx += 1.6) {
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.038, 0.26)), mats.wetGranite);
    coping.position.set(cx, 0.218, -3.44);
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

  // 人行道缘侧 3 根现代暗钢防撞柱（精准位于护栏衔接节点 x = 5.45, 13.75, 18.20，绝不挡斑马线与控制箱）
  const curbBollardXs = [5.45, 13.75, 18.20];
  for (let i = 0; i < curbBollardXs.length; i++) {
    const bx = curbBollardXs[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.18, -3.55);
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
    bSh.position.set(bx, 0.188, -3.55);
    urbanTrimGroup.add(bSh);
    contactShadows.push({ decal: bSh, baseOp: 0.36 });
  }

  // 24H 便利店门面铝合金立柱与金属门槛踢脚板（增强立面建筑纵深，不遮挡招牌与橱窗）
  [7.04, 10.02, 12.78, 15.76].forEach((sx) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 3.04, 0.18)), mats.gunmetal);
    pil.position.set(sx, 1.70, -5.52);
    urbanTrimGroup.add(pil);
  });
  const storeKickplate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.84, 0.18, 0.12)), mats.darkSteel);
  storeKickplate.position.set(11.4, 0.27, -5.50);
  urbanTrimGroup.add(storeKickplate);

  // ==========================================================================
  // 三、R4 路缘与人行道雨后反光水洼镜滩（H.createWetPuddleMirror）
  //     严守压低至路缘与人行道边缘：100% 保全黑白斑马线（x: 4.4~9.6, z: -3.0~3.3）与双黄线（z=±0.16）
  // ==========================================================================
  const puddleSpecs = [
    // ① 过渡带右缘路边水洼（可行走区内，靠深蓝书包侧，可触发主角踏水涟漪）
    { x: 2.45, z: -2.38, rx: 1.18, rz: 0.58, ry: 0.14, y: 0.013, color: 0x628ec0, opacity: 0.62, seed: 109, walkable: true },
    // ② 斑马线南缘路外反光水洼（严格 z > 3.35，完全不盖白斑马线，承接信号灯微光倒影）
    { x: 6.45, z: 3.62, rx: 1.48, rz: 0.56, ry: -0.07, y: 0.013, color: 0x5c86b8, opacity: 0.60, seed: 217, walkable: false },
    // ③ 便利店门前人行道湿润镜滩（坐落于人行道顶面 y = 0.18，倒映橱窗冷暖微光）
    { x: 12.15, z: -4.32, rx: 1.42, rz: 0.54, ry: 0.05, y: 0.193, color: 0x7099c8, opacity: 0.58, seed: 331, walkable: false },
    // ④ 东侧路缘水洼（可行走区内，避开双黄线 z = ±0.16 与轿车轮胎，可触发踏水涟漪）
    { x: 15.85, z: -2.58, rx: 1.26, rz: 0.54, ry: -0.14, y: 0.013, color: 0x6089bc, opacity: 0.60, seed: 443, walkable: true },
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
      alwaysRipple: true,
      y: ps.y,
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
    // --- 右半段：红绿灯柱与控制箱、便利店门面、自动贩卖机、雨伞、邮筒、电线杆、护栏、前警示柱 ---
    { x: 6.20, z: -3.15, w: 1.15, d: 1.15, op: 0.48, y: 0.010, color: coolAo, shape: 'oval' },
    { x: 6.20, z: -2.50, w: 1.05, d: 0.85, op: 0.46, y: 0.010, color: coolAo, shape: 'rect' },
    { x: 11.40, z: -5.42, w: 9.10, d: 0.95, op: 0.42, y: 0.187, color: coolAo, shape: 'rect' },
    { x: 8.25, z: -5.25, w: 0.62, d: 0.62, op: 0.34, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 16.25, z: -5.65, w: 1.55, d: 1.22, op: 0.44, y: 0.188, color: coolAo, shape: 'rect' },
    { x: 4.15, z: -3.95, w: 0.88, d: 0.88, op: 0.42, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 2.80, z: -4.55, w: 0.95, d: 0.95, op: 0.44, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 17.40, z: -5.10, w: 0.95, d: 0.95, op: 0.44, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 3.55, z: -3.56, w: 3.25, d: 0.48, op: 0.32, y: 0.187, color: coolAo, shape: 'rect' },
    { x: 15.65, z: -3.56, w: 3.25, d: 0.48, op: 0.32, y: 0.187, color: coolAo, shape: 'rect' },
    { x: 3.40, z: 4.15, w: 0.62, d: 0.62, op: 0.42, y: 0.010, color: coolAo, shape: 'oval' },
    { x: 15.20, z: 4.15, w: 0.62, d: 0.62, op: 0.42, y: 0.010, color: coolAo, shape: 'oval' },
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
    w: 5.05,
    d: 2.38,
    opacity: 0.56,
    y: 0.010,
    color: coolAo,
    shape: 'rect',
  });
  carBodyShadow.position.x = 0.38;
  carShadowGroup.add(carBodyShadow);
  contactShadows.push({ decal: carBodyShadow, baseOp: 0.56 });

  const tireOffsets = [
    [-0.95, 0.98],
    [-0.95, -0.98],
    [1.75, 0.98],
    [1.75, -0.98],
  ];
  for (let i = 0; i < tireOffsets.length; i++) {
    const [tx, tz] = tireOffsets[i];
    const tireSh = H.createContactShadowDecal(tracker, {
      w: 0.88,
      d: 0.46,
      opacity: 0.58,
      y: 0.012,
      color: 0x04070d,
      shape: 'oval',
    });
    tireSh.position.set(tx, 0.012, tz);
    carShadowGroup.add(tireSh);
    contactShadows.push({ decal: tireSh, baseOp: 0.58 });
  }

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

    // 1. 左前景老槐叶冠与白槐花簇微风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(t, env);
    }

    // 2. 教室立体米白薄纱窗帘夏日微风拂动
    const curtainStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < curtains.length; i++) {
      const c = curtains[i];
      c.banner.sway(t + c.phase, curtainStrength);
    }

    // 3. 雨后路缘与人行道水洼镜滩反射与主角踏水涟漪
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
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

    // 4. 轿车接触阴影精准跟随基底轿车微移
    if (carGroupRef) {
      carShadowGroup.position.x = carGroupRef.position.x;
    }

    // 5. 右前景悬臂冷光微弱脉动 & 接触阴影自然呼吸
    mats.visorLensCool.emissiveIntensity = 0.24 + nightF * 0.26 + 0.08 * Math.sin(t * 2.4) + flash * 0.45;
    mats.reflectorWarm.emissiveIntensity = 0.30 + nightF * 0.22 + duskF * 0.14;
    mats.fractureEdgeGlow.emissiveIntensity = 0.22 + 0.08 * Math.sin(t * 1.9) + flash * 0.35;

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
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
