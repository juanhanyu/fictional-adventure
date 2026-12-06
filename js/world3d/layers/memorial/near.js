/**
 * js/world3d/layers/memorial/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 毕业生纪念林（memorial）— 近景框景与中景建筑精修层（Near Layer）
 *
 * 视觉构成（严格零 import，纯 LF，全量 tracker 释放，零新增 PointLight）：
 *   1. 前景电影级框景（严格 z > walkBounds.maxZ + 0.55 = 3.55m，实际布置于 z = 5.20 ~ 5.75）：
 *      - 4 棵方案 A 一体板根前景框景银桦（调用 H.createStylizedTree({ style: 'birch' })，
 *        精准保持原框景坐标与高挑树形，严禁遮挡中心双生圣树与右侧林池主视野，同步实时风场与背光 SSS！）；
 *      - 前景左右外角 6 组立体蓝白绣球与林下常绿灌木（调用 H.createFloweringShrub / H.createLayeredFoliageCluster，
 *        保持柔和雪瓷白/冰蓝绣球花团层次与原地接地坐标，彻底消除手写 PlaneGeometry 交叉叶卡！）。
 *   2. 中景哥特雕花白石拱门与矮围墙（彻底告别 U 形泡沫塑料通心粉！）：
 *      - 接入 worldTex.carvedMarble('porcelain') 雪瓷大理石 PBR + 淡金嵌边；
 *      - 两侧哥特石拱券配阶梯柱础、簇柱附壁小柱、雕花柱头、径向 3D 石雕拱券块（Voussoirs）、
 *        凸起拱心石（Keystone）与尖拱滴水檐饰、纤秀窗棂花格（tracery: true）；
 *      - 低矮白石围墙升级为倒角石阶基座 + 凹陷浮雕墙板 + 淡金嵌线 + 雕花瓶形顶饰方墩。
 *   3. 林间积雪融水反光镜滩（3 处，支持主角踏水涟漪）。
 *   4. 全场细腻自然接地 AO 阴影（克制柔和不透明度 0.15~0.22，彻底移除脏黑块状假阴影，
 *      并与调整后的路牌、长椅、石灯坐标 100% 同步）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 安全解析纯净整石雕花雪瓷大理石 PBR 通道（绝不向 tracker.tex 登记共享纹理） */
function safeGetMarblePbr(worldTex) {
  if (!worldTex) return { map: null, normalMap: null, bumpMap: null, roughnessMap: null };
  try {
    const raw = typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble('porcelain') : null;
    if (raw && raw.isTexture) {
      return {
        map: raw,
        normalMap: raw.userData?.normalMap || worldTex.normals?.marble || null,
        bumpMap: raw.userData?.normalMap ? null : (worldTex.bumps?.marble || null),
        roughnessMap: raw.userData?.roughnessMap || worldTex.roughness?.marble || null,
      };
    }
    if (raw && typeof raw === 'object') {
      return {
        map: raw.map || null,
        normalMap: raw.normalMap || raw.map?.userData?.normalMap || worldTex.normals?.marble || null,
        bumpMap: raw.normalMap ? null : (worldTex.bumps?.marble || null),
        roughnessMap: raw.roughnessMap || raw.map?.userData?.roughnessMap || worldTex.roughness?.marble || null,
      };
    }
    const pbr = typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null;
    return {
      map: null,
      normalMap: worldTex.normals?.marble || null,
      bumpMap: pbr?.bumpMap || worldTex.bumps?.marble || null,
      roughnessMap: pbr?.roughnessMap || worldTex.roughness?.marble || null,
    };
  } catch (_) {
    return { map: null, normalMap: null, bumpMap: null, roughnessMap: null };
  }
}

/** 倒角白石方体几何体（解积木化） */
function createBeveledStoneBoxGeo(THREE, tracker, w, h, d, bevel = 0.026) {
  const b = Math.min(bevel, Math.min(w, h, d) * 0.26);
  const iw = Math.max(0.02, w - b * 2);
  const ih = Math.max(0.02, h - b * 2);
  const id = Math.max(0.02, d - b * 2);
  const sh = new THREE.Shape();
  sh.moveTo(-iw * 0.5, -ih * 0.5);
  sh.lineTo(iw * 0.5, -ih * 0.5);
  sh.lineTo(iw * 0.5, ih * 0.5);
  sh.lineTo(-iw * 0.5, ih * 0.5);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.center();
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/* ============================================================================
 * 近景与中景增强主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'memorial_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -18,
    maxX: 18,
    minZ: -2.8,
    maxZ: 3.0,
  };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.55m，前景框景严格置于此之前方

  // 安全获取雪瓷大理石 PBR
  const marblePbr = safeGetMarblePbr(worldTex);

  const sharedMats = {
    carvedStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecf3fb,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
      ...(marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.018 } : {}),
      ...(marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.52,
      metalness: 0.05,
    })),
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6faff,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.38,
      metalness: 0.07,
    })),
    marbleShade: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4e0ef,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.44, 0.44) } : {}),
      roughness: 0.56,
      metalness: 0.05,
    })),
    goldTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3bf68,
      roughness: 0.28,
      metalness: 0.84,
    })),
    royalInlay: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.40,
      metalness: 0.16,
    })),
  };

  const fgTrees = [];
  const fgShrubs = [];
  const gothicArches = [];
  const wetPuddles = [];
  const contactShadows = [];

  // ==========================================================================
  // 一、电影级前景框景（严格 z >= fgMinZ + 1.55 = 5.10m）
  //     4 棵方案 A 一体板根前景框景银桦（H.createStylizedTree）+ 6 组立体蓝白绣球/林下灌木
  //     （H.createFloweringShrub / H.createLayeredFoliageCluster），零手写交叉叶卡！
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'memorial_foreground_birch_frame';
  group.add(fgGroup);

  const fgZBase = Math.max(fgMinZ + 1.65, 5.20);

  // 收紧前景银桦树冠外溢叶卡，彻底消除脱离枝干悬浮于天空的绿色横向碎片
  function tightenNearTreeCanopy(treeGroup, scale) {
    treeGroup.updateMatrixWorld(true);
    const barkPts = [];
    let maxBarkY = 2.5 * scale;
    const tmpV = new THREE.Vector3();
    treeGroup.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh) return;
      const g = obj.geometry;
      if (!g || !g.attributes || !g.attributes.position) return;
      const gType = g.type || '';
      if (gType === 'CircleGeometry' || gType === 'PlaneGeometry') return;
      const pos = g.attributes.position;
      if (pos.count < 24) return;
      const step = Math.max(1, Math.floor(pos.count / 150));
      for (let i = 0; i < pos.count; i += step) {
        tmpV.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
        if (tmpV.y > maxBarkY) maxBarkY = tmpV.y;
        if (tmpV.y > 0.9 * scale) barkPts.push(tmpV.clone());
      }
    });
    if (barkPts.length === 0) return;

    const maxAllowDist = 0.88 * scale;
    const maxAllowY = maxBarkY + 0.36 * scale;
    const mat4 = new THREE.Matrix4();
    const invInst = new THREE.Matrix4();
    const instPos = new THREE.Vector3();
    const instQuat = new THREE.Quaternion();
    const instScale = new THREE.Vector3();
    const worldPos = new THREE.Vector3();
    const dir = new THREE.Vector3();

    treeGroup.traverse((obj) => {
      if (!obj.isInstancedMesh || !obj.count) return;
      invInst.copy(obj.matrixWorld).invert();
      let changed = false;
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, mat4);
        mat4.decompose(instPos, instQuat, instScale);
        worldPos.copy(instPos).applyMatrix4(obj.matrixWorld);

        let bestIdx = 0;
        let bestDistSq = Infinity;
        for (let b = 0; b < barkPts.length; b++) {
          const dSq = worldPos.distanceToSquared(barkPts[b]);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestIdx = b;
          }
        }
        if (Math.sqrt(bestDistSq) > maxAllowDist) {
          dir.subVectors(worldPos, barkPts[bestIdx]).normalize();
          worldPos.copy(barkPts[bestIdx]).addScaledVector(dir, maxAllowDist * 0.90);
          changed = true;
        }
        if (worldPos.y > maxAllowY) {
          worldPos.y = maxAllowY;
          changed = true;
        }
        if (instScale.x > instScale.y * 1.10) {
          instScale.x = instScale.y * 1.10;
          changed = true;
        }
        if (instScale.x > 1.18 * scale) {
          instScale.multiplyScalar((1.18 * scale) / instScale.x);
          changed = true;
        }
        if (changed) {
          instPos.copy(worldPos).applyMatrix4(invInst);
          mat4.compose(instPos, instQuat, instScale);
          obj.setMatrixAt(i, mat4);
        }
      }
      if (changed) obj.instanceMatrix.needsUpdate = true;
    });
  }

  // 1.1 4 棵前景框景银桦（外移至漫游侧翼 x=±15.4 / ±19.2 并收紧树冠，彻底清零 hero 与 far 镜头天空上方无干悬空绿叶碎片！）
  const fgBirchSpecs = [
    { name: 'memorial_fg_birch_left_main',   x: -15.40, z: fgZBase + 0.12, scale: 0.94, ry:  0.32, seed: 11 },
    { name: 'memorial_fg_birch_right_main',  x: 15.40,  z: fgZBase + 0.18, scale: 0.94, ry: -0.38, seed: 21 },
    { name: 'memorial_fg_birch_left_outer',  x: -19.20, z: fgZBase + 0.08, scale: 0.90, ry:  0.45, seed: 31 },
    { name: 'memorial_fg_birch_right_outer', x: 19.20,  z: fgZBase + 0.10, scale: 0.90, ry: -0.48, seed: 32 },
  ];
  for (let i = 0; i < fgBirchSpecs.length; i++) {
    const bs = fgBirchSpecs[i];
    const tree = H.createStylizedTree(tracker, {
      style: 'birch',
      scale: bs.scale,
      seed: bs.seed,
    });
    tightenNearTreeCanopy(tree.group, bs.scale);
    tree.group.name = bs.name;
    tree.group.position.set(bs.x, -0.06, bs.z);
    tree.group.rotation.y = bs.ry;
    fgGroup.add(tree.group);
    fgTrees.push(tree);

    const sh = H.createContactShadowDecal(tracker, {
      w: 2.05 * bs.scale,
      d: 1.85 * bs.scale,
      opacity: 0.30,
      y: 0.012,
      color: 0x101824,
      shape: 'oval',
    });
    sh.position.x = bs.x;
    sh.position.z = bs.z;
    fgGroup.add(sh);
    contactShadows.push({ decal: sh, baseOp: 0.30 });
  }

  // 1.2 前景左右外角 6 组立体蓝白绣球与林下常绿灌木（压低绿叶明度与饱和度 >= 15%，自然融入黄昏林地草坡！）
  const hydrangeaBlossomPalette = [0xdce9f6, 0xbad5ee, 0x80afe2, 0x548ad0];
  const fgBushSpecs = [
    { x: -8.85,  z: Math.max(fgMinZ + 1.70, 5.25), radius: 0.92, height: 0.86, withHydrangeas: true,  seed: 301 },
    { x: -7.15,  z: Math.max(fgMinZ + 2.20, 5.75), radius: 0.72, height: 0.64, withHydrangeas: true,  seed: 311 },
    { x: -12.95, z: Math.max(fgMinZ + 1.80, 5.35), radius: 0.88, height: 0.80, withHydrangeas: true,  seed: 317 },
    { x: 9.15,   z: Math.max(fgMinZ + 2.00, 5.55), radius: 0.74, height: 0.66, withHydrangeas: true,  seed: 401 },
    { x: 10.75,  z: Math.max(fgMinZ + 1.75, 5.30), radius: 0.90, height: 0.84, withHydrangeas: false, seed: 409 },
    { x: 13.15,  z: Math.max(fgMinZ + 1.80, 5.35), radius: 0.86, height: 0.78, withHydrangeas: true,  seed: 419 },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const bs = fgBushSpecs[i];
    const isLarge = bs.radius >= 0.85;
    const bush = bs.withHydrangeas
      ? H.createFloweringShrub(tracker, {
          style: 'ivy',
          width: bs.radius * 1.90,
          height: bs.height * 1.04,
          depth: bs.radius * 1.70,
          layers: isLarge ? 8 : 7,
          seed: bs.seed,
          color: 0x95aa9d,
          blossomColors: hydrangeaBlossomPalette,
          blossomCount: isLarge ? 22 : 16,
          swayAmp: 0.024,
          withShadow: false,
        })
      : H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'ivy',
          width: bs.radius * 1.92,
          height: bs.height * 1.04,
          depth: bs.radius * 1.72,
          layers: 8,
          seed: bs.seed,
          color: 0x8da396,
          swayAmp: 0.024,
          withShadow: false,
        });
    bush.name = bs.withHydrangeas ? `memorial_fg_hydrangea_shrub_${i}` : `memorial_fg_woodland_shrub_${i}`;
    bush.position.set(bs.x, -0.02, bs.z);
    bush.rotation.y = ((bs.seed * 1.37) % (Math.PI * 2));
    fgGroup.add(bush);
    fgShrubs.push(bush);

    const sh = H.createContactShadowDecal(tracker, {
      w: bs.radius * 2.1,
      d: bs.radius * 1.9,
      opacity: 0.20,
      y: 0.009,
      color: 0x1b303a,
      shape: 'oval',
    });
    sh.position.x = bs.x;
    sh.position.z = bs.z;
    fgGroup.add(sh);
    contactShadows.push({ decal: sh, baseOp: 0.20 });
  }

  // ==========================================================================
  // 二、中景精雕哥特石拱门、倒角白石纪念界墙与石阶路缘（彻底告别塑料通心粉积木！）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'memorial_midground_architecture';
  group.add(midGroup);

  // 锐利哥特小方尖塔顶饰共享几何体（倒角方基座 + 四棱锥尖塔 + 鎏金颈环 + 金球顶，彻底告别大蒜头/洋葱头！）
  const obeliskPlinthGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.20, 0.08, 0.20, 0.014);
  const obeliskCollarGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.16, 0.032, 0.16, 0.008);
  const obeliskSpireGeo = tracker.geo(new THREE.ConeGeometry(0.112, 0.34, 4));
  obeliskSpireGeo.rotateY(Math.PI * 0.25);
  const obeliskOrbGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));

  function buildGothicObeliskFinial(sx = 1.0, sy = 1.0, sz = 1.0) {
    const fg = new THREE.Group();
    const plinth = new THREE.Mesh(obeliskPlinthGeo, sharedMats.marbleShade);
    plinth.position.y = 0.04;
    const collar = new THREE.Mesh(obeliskCollarGeo, sharedMats.goldTrim);
    collar.position.y = 0.092;
    const spire = new THREE.Mesh(obeliskSpireGeo, sharedMats.marbleTrim);
    spire.position.y = 0.275;
    spire.castShadow = true;
    const orb = new THREE.Mesh(obeliskOrbGeo, sharedMats.goldTrim);
    orb.position.y = 0.462;
    fg.add(plinth, collar, spire, orb);
    fg.scale.set(sx, sy, sz);
    return fg;
  }

  /** 构建精雕倒角雪瓷白石纪念界墙段（阶梯基座 + 凹陷浮雕墙板 + 淡金嵌边 + 锐利哥特小方尖塔柱顶） */
  function buildLowMemorialWallSegment(xStart, xEnd, zPos, { pierStep = 3.2 } = {}) {
    const segGroup = new THREE.Group();
    const span = Math.abs(xEnd - xStart);
    const cx = (xStart + xEnd) * 0.5;
    segGroup.position.set(cx, 0, zPos);

    const wallSh = H.createContactShadowDecal(tracker, {
      w: span + 0.55,
      d: 0.92,
      opacity: 0.20,
      y: 0.010,
      color: 0x1b303a,
      shape: 'oval',
    });
    segGroup.add(wallSh);
    contactShadows.push({ decal: wallSh, baseOp: 0.20 });

    // 两级倒角石础 + 砌石墙身 + 凹陷石雕壁板 + 淡金饰线 + 倒角大理石压顶
    const basePlinth = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, span + 0.10, 0.16, 0.52, 0.025), sharedMats.marbleShade);
    basePlinth.position.y = 0.08;
    basePlinth.receiveShadow = true;

    const wallBody = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, span - 0.06, 0.52, 0.36, 0.022), sharedMats.carvedStone);
    wallBody.position.y = 0.42;
    wallBody.castShadow = true;
    wallBody.receiveShadow = true;

    const recessPanel = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, Math.max(0.4, span - 0.65), 0.26, 0.40, 0.014), sharedMats.marbleShade);
    recessPanel.position.y = 0.41;

    const goldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span - 0.02, 0.032, 0.40)), sharedMats.goldTrim);
    goldFillet.position.y = 0.635;

    const coping = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, span + 0.16, 0.11, 0.50, 0.024), sharedMats.marbleTrim);
    coping.position.y = 0.725;
    coping.castShadow = true;
    coping.receiveShadow = true;

    segGroup.add(basePlinth, wallBody, recessPanel, goldFillet, coping);

    // 沿墙精雕石墩（阶梯柱础 + 倒角柱身 + 淡金颈环 + 锐利哥特小方尖塔）
    const pierCount = Math.max(2, Math.round(span / pierStep) + 1);
    const pierBaseGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.56, 0.18, 0.60, 0.024);
    const pierGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.46, 0.80, 0.50, 0.024);
    const pierCapGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.58, 0.12, 0.62, 0.022);
    const pierRingGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.036, 0.54));

    for (let i = 0; i < pierCount; i++) {
      const t = pierCount === 1 ? 0.5 : i / (pierCount - 1);
      const px = (t - 0.5) * span;
      const pBase = new THREE.Mesh(pierBaseGeo, sharedMats.marbleShade);
      pBase.position.set(px, 0.09, 0);
      const pier = new THREE.Mesh(pierGeo, sharedMats.carvedStone);
      pier.position.set(px, 0.54, 0);
      pier.castShadow = true;
      const ring = new THREE.Mesh(pierRingGeo, sharedMats.goldTrim);
      ring.position.set(px, 0.90, 0);
      const cap = new THREE.Mesh(pierCapGeo, sharedMats.marbleTrim);
      cap.position.set(px, 1.00, 0);
      const fin = buildGothicObeliskFinial(1.0, 0.95, 1.0);
      fin.position.set(px, 1.06, 0);
      segGroup.add(pBase, pier, ring, cap, fin);
    }

    midGroup.add(segGroup);
  }

  // 西翼白石围墙（同步左拱门西移至 x = -13.0, z = -4.6，东段与祈愿丝带架 -6.35 保持 >= 1.5m 净空！）
  buildLowMemorialWallSegment(-16.8, -14.65, -4.6, { pierStep: 2.1 });
  buildLowMemorialWallSegment(-11.35, -7.85, -4.6, { pierStep: 2.2 });
  // 东翼白石围墙（让位于东迁至 14.15 的刻名碑与 15.35 的右拱门）
  buildLowMemorialWallSegment(16.75, 18.2, -4.05, { pierStep: 1.5 });

  /**
   * 2.2 左右两座真哥特精雕雪瓷石拱门：
   *   - 左拱门西移至 (-13.0, -4.6)，与毕业生石碑 (-8.7, -1.85) 及红枫彻底错开视轴！
   *   - 双层倒角拱券线脚 + 13 块明暗微调径向拱券石块（Voussoirs）+ 拱顶镂空哥特花饰 + 雕花拱心石 + 锐利哥特小方尖塔！
   */
  const archSpecs = [
    { x: -13.0, z: -4.6, ry: 0.14, width: 2.42, height: 3.92, frameWidth: 0.32, depth: 0.46, tracery: false },
    { x: 15.35, z: -4.05, ry: -0.08, width: 2.28, height: 3.72, frameWidth: 0.28, depth: 0.42, tracery: false },
  ];
  const keystoneGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.34, 0.54, 0.62, 0.024);
  const voussoirMats = [sharedMats.marbleTrim, sharedMats.carvedStone, sharedMats.marbleShade];

  for (let i = 0; i < archSpecs.length; i++) {
    const as = archSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: as.width,
      height: as.height,
      frameWidth: as.frameWidth,
      depth: as.depth,
      springRatio: 0.60,
      color: 0xf1f6fd,
      accentColor: 0xe3bf68,
      tracery: Boolean(as.tracery),
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    arch.position.set(as.x, 0, as.z);
    arch.rotation.y = as.ry;

    const innerHalfW = as.width * 0.5;
    const outerHalfW = innerHalfW + as.frameWidth;
    const midHalfW = innerHalfW + as.frameWidth * 0.5;
    const springY = as.height * 0.60;
    const apexY = as.height;
    const outerRise = apexY - springY;
    const innerApexY = apexY - as.frameWidth * 1.15;
    const innerRise = innerApexY - springY;

    // 柔和接地阴影
    const aSh = H.createContactShadowDecal(tracker, {
      w: as.width + 1.25,
      d: 1.20,
      opacity: 0.22,
      y: 0.010,
      color: 0x1b303a,
      shape: 'oval',
    });
    arch.add(aSh);
    contactShadows.push({ decal: aSh, baseOp: 0.22 });

    // 双层倒角外拱券滴水檐线脚（Hood Molding）+ 内圈淡金棱线，雕出深邃哥特石刻折面！
    const hoodInW = outerHalfW - 0.02;
    const hoodOutW = outerHalfW + 0.14;
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-hoodOutW, springY - 0.08);
    hoodShape.quadraticCurveTo(-hoodOutW, springY + (outerRise + 0.14) * 0.62, 0, apexY + 0.16);
    hoodShape.quadraticCurveTo(hoodOutW, springY + (outerRise + 0.14) * 0.62, hoodOutW, springY - 0.08);
    hoodShape.lineTo(hoodInW, springY - 0.08);
    hoodShape.quadraticCurveTo(hoodInW, springY + outerRise * 0.62, 0, apexY - 0.02);
    hoodShape.quadraticCurveTo(-hoodInW, springY + outerRise * 0.62, -hoodInW, springY - 0.08);
    hoodShape.closePath();
    const hoodDepth = as.depth + 0.14;
    const hoodGeo = tracker.geo(new THREE.ExtrudeGeometry(hoodShape, {
      depth: hoodDepth,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.022,
      bevelSegments: 2,
      curveSegments: 20,
    }));
    hoodGeo.translate(0, 0, -hoodDepth * 0.5);
    const hoodMesh = new THREE.Mesh(hoodGeo, sharedMats.marbleTrim);
    hoodMesh.castShadow = true;
    arch.add(hoodMesh);

    // 13 块明暗微调径向倒角拱券石块（Voussoirs：左右各 6 块对称契石 + 拱顶中心雕花拱心石）
    const voussoirGeo = createBeveledStoneBoxGeo(THREE, tracker, as.frameWidth * 1.18, 0.22, as.depth + 0.11, 0.020);
    for (const side of [-1, 1]) {
      const archCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(side * midHalfW, springY + 0.06, 0),
        new THREE.Vector3(side * midHalfW, springY + outerRise * 0.62, 0),
        new THREE.Vector3(0, (apexY + innerApexY) * 0.5, 0)
      );
      const countPerSide = 6;
      for (let v = 0; v < countPerSide; v++) {
        const t = (v + 0.45) / (countPerSide + 0.55);
        const pt = archCurve.getPoint(t);
        const tang = archCurve.getTangent(t);
        // 让石块径向垂直于拱券切线，左右交替明暗呈现真正砌石块感
        const vMat = voussoirMats[(v + (side > 0 ? 1 : 0)) % voussoirMats.length];
        const vMesh = new THREE.Mesh(voussoirGeo, vMat);
        vMesh.position.copy(pt);
        vMesh.rotation.z = Math.atan2(tang.y, tang.x) - Math.PI * 0.5;
        // 偶数石块略厚形成经典哥特交错契石浮雕层次
        const altScale = v % 2 === 0 ? 1.06 : 0.96;
        vMesh.scale.set(altScale, 0.94, v % 2 === 0 ? 1.04 : 0.96);
        vMesh.castShadow = true;
        arch.add(vMesh);
      }
    }

    // 拱顶上部内切真哥特四叶玫瑰花窗（外环上缘与两侧精准内切咬合尖拱内顶，0.06m 粗壮雕花石肋严丝合缝贴拱，下半保持完全通透礼仪门洞！）
    const traceryRibR = 0.060;
    const roseR = Math.min(innerHalfW * 0.45, innerRise * 0.44);
    const roseY = innerApexY - roseR - 0.022;
    const roseOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(roseR, traceryRibR, 10, 28)), sharedMats.marbleTrim);
    roseOuter.position.set(0, roseY, 0);
    roseOuter.castShadow = true;
    const roseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(roseR - 0.048, 0.015, 7, 24)), sharedMats.goldTrim);
    roseGold.position.set(0, roseY, 0);
    const roseBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 0.11, 8)), sharedMats.marbleTrim);
    roseBoss.rotation.x = Math.PI * 0.5;
    roseBoss.position.set(0, roseY, 0);
    const roseBossGold = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 0)), sharedMats.goldTrim);
    roseBossGold.position.set(0, roseY, 0.056);
    arch.add(roseOuter, roseGold, roseBoss, roseBossGold);

    const cuspR = roseR * 0.36;
    const cuspOff = roseR * 0.44;
    const cuspGeo = tracker.geo(new THREE.TorusGeometry(cuspR, traceryRibR * 0.72, 8, 18));
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      const cusp = new THREE.Mesh(cuspGeo, sharedMats.carvedStone);
      cusp.position.set(Math.cos(ca) * cuspOff, roseY + Math.sin(ca) * cuspOff, 0);
      cusp.castShadow = true;
      arch.add(cusp);
    }

    // 粗壮贴拱哥特子拱与承托石肋（精准咬合左右内拱壁与玫瑰外环，彻底告别牙签捕梦网！）
    const innerArchAt = (side, t) => {
      const omt = 1 - t;
      const ix = side * innerHalfW * (1 - t * t);
      const iy = springY + innerRise * (2 * omt * t * 0.62 + t * t);
      return new THREE.Vector3(ix, iy, 0);
    };
    for (const side of [-1, 1]) {
      // 下承托尖拱肋：由起券柱头内壁平滑拱起，稳稳承托玫瑰外环下沿与中心汇合点
      const lowerRibCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * (innerHalfW + 0.04), springY + 0.02, 0),
        new THREE.Vector3(side * innerHalfW * 0.66, springY + innerRise * 0.16, 0),
        new THREE.Vector3(side * roseR * 0.86, roseY - roseR * 0.52, 0),
        new THREE.Vector3(0, roseY - roseR * 0.96, 0),
      ]);
      const lowerRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerRibCurve, 16, traceryRibR, 8, false)), sharedMats.marbleTrim);
      lowerRib.castShadow = true;

      // 侧向拱肩咬合石肋：直连玫瑰环腰部与内尖拱斜壁，填实拱肩结构受力感
      const wallAnchor = innerArchAt(side, 0.58);
      wallAnchor.x += side * 0.03;
      const spandrelRibCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * roseR * 0.96, roseY - roseR * 0.12, 0),
        new THREE.Vector3(side * (roseR * 0.96 + (innerHalfW * 0.82 - roseR * 0.96) * 0.5), roseY - roseR * 0.02, 0),
        wallAnchor,
      ]);
      const spRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spandrelRibCurve, 10, traceryRibR * 0.92, 8, false)), sharedMats.carvedStone);
      spRib.castShadow = true;

      // 拱肩下部竖向小承柱肋（与下承托肋共同围合经典哥特三角透窗）
      const jambAnchor = innerArchAt(side, 0.28);
      jambAnchor.x += side * 0.03;
      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * innerHalfW * 0.68, springY + innerRise * 0.16, 0),
        new THREE.Vector3(side * innerHalfW * 0.86, springY + innerRise * 0.25, 0),
        jambAnchor,
      ]);
      const strutRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strutCurve, 8, traceryRibR * 0.84, 7, false)), sharedMats.carvedStone);
      arch.add(lowerRib, spRib, strutRib);
    }

    // 左右阶梯方石柱础 + 附壁簇柱 + 雕花柱头 + 淡金双腰环 + 锐利哥特小方尖塔肩饰
    const shaftGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.064, springY - 0.32, 10));
    const colBaseGeo = createBeveledStoneBoxGeo(THREE, tracker, as.frameWidth + 0.26, 0.24, as.depth + 0.22, 0.025);
    const colBase2Geo = createBeveledStoneBoxGeo(THREE, tracker, as.frameWidth + 0.14, 0.16, as.depth + 0.14, 0.02);
    const capBlockGeo = createBeveledStoneBoxGeo(THREE, tracker, as.frameWidth + 0.24, 0.16, as.depth + 0.22, 0.022);
    const goldBandGeo = tracker.geo(new THREE.BoxGeometry(as.frameWidth + 0.18, 0.042, as.depth + 0.16));

    for (const side of [-1, 1]) {
      const cx = side * midHalfW;
      const b1 = new THREE.Mesh(colBaseGeo, sharedMats.marbleShade);
      b1.position.set(cx, 0.12, 0);
      const b2 = new THREE.Mesh(colBase2Geo, sharedMats.carvedStone);
      b2.position.set(cx, 0.30, 0);
      const cap = new THREE.Mesh(capBlockGeo, sharedMats.marbleTrim);
      cap.position.set(cx, springY, 0);
      const gBand = new THREE.Mesh(goldBandGeo, sharedMats.goldTrim);
      gBand.position.set(cx, springY - 0.11, 0);
      const gBandLow = new THREE.Mesh(goldBandGeo, sharedMats.goldTrim);
      gBandLow.position.set(cx, 0.40, 0);
      arch.add(b1, b2, cap, gBand, gBandLow);

      // 每侧柱身前后双附壁细柱（簇柱立体层次）
      for (const zOff of [-as.depth * 0.46, as.depth * 0.46]) {
        const shaft = new THREE.Mesh(shaftGeo, sharedMats.marbleTrim);
        shaft.position.set(cx, 0.36 + (springY - 0.32) * 0.5, zOff);
        arch.add(shaft);
      }

      // 柱顶两侧锐利哥特小方尖塔（四棱锥+倒角方基座+鎏金颈环+金球顶，告别圆鼓大蒜头！）
      const pinX = side * (innerHalfW + as.frameWidth * 0.84);
      const pinBase = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.28, 0.42, 0.30, 0.02), sharedMats.carvedStone);
      pinBase.position.set(pinX, springY + 0.28, 0);
      const pinSpire = buildGothicObeliskFinial(1.12, 1.38, 1.12);
      pinSpire.position.set(pinX, springY + 0.49, 0);
      arch.add(pinBase, pinSpire);
    }

    // 凸起雕花拱心石（Keystone）+ 皇家蓝/淡金浮雕徽章 + 锐利哥特拱顶方尖塔
    const keystone = new THREE.Mesh(keystoneGeo, sharedMats.marbleTrim);
    keystone.position.set(0, apexY - 0.01, 0);
    const keyShield = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.20, 0.24, 0.05, 0.012), sharedMats.royalInlay);
    keyShield.position.set(0, apexY + 0.01, as.depth * 0.56);
    const keyEmblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.092, 0)), sharedMats.goldTrim);
    keyEmblem.scale.set(0.85, 1.35, 0.55);
    keyEmblem.position.set(0, apexY + 0.01, as.depth * 0.62);
    const keyCrown = buildGothicObeliskFinial(1.06, 1.24, 1.06);
    keyCrown.position.set(0, apexY + 0.25, 0);
    arch.add(keystone, keyShield, keyEmblem, keyCrown);

    midGroup.add(arch);
    gothicArches.push(arch);
  }

  // 2.3 木桥西/东桥头收窄齐栏白石门槛踏步（已移除与三姐妹碑阶穿模的冗余双路缘桩，踏步宽严格齐平桥栏 2.24m！）
  const bridgeStepGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.38, 0.052, 2.24, 0.012);
  const bridgeStepTrimGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.40, 0.022, 2.28, 0.008);
  for (const bx of [3.92, 10.28]) {
    const stepG = new THREE.Group();
    stepG.position.set(bx, 0, 0);
    const slab = new THREE.Mesh(bridgeStepGeo, sharedMats.marbleShade);
    slab.position.y = 0.026;
    slab.receiveShadow = true;
    const trim = new THREE.Mesh(bridgeStepTrimGeo, sharedMats.carvedStone);
    trim.position.y = 0.054;
    const stepSh = H.createContactShadowDecal(tracker, {
      w: 0.54,
      d: 2.38,
      opacity: 0.16,
      y: 0.009,
      color: 0x1b303a,
      shape: 'oval',
    });
    stepG.add(slab, trim, stepSh);
    contactShadows.push({ decal: stepSh, baseOp: 0.16 });
    midGroup.add(stepG);
  }

  // ==========================================================================
  // 三、雨天积水反光镜滩（仅 rainIntensity >= 0.05 显现，晴天严格 visible=false & opacity=0 且远离青石踏步！）
  // ==========================================================================
  const puddleSpecs = [
    { x: -7.55, z: 1.55, rx: 0.85, rz: 0.48, ry: 0.22, color: 0x8bb9e6, opacity: 0.54, seed: 109 },
    { x: 0.85,  z: 1.95, rx: 0.90, rz: 0.50, ry: -0.16, color: 0x88b6e4, opacity: 0.56, seed: 223 },
    { x: 12.65, z: 2.10, rx: 0.84, rz: 0.48, ry: 0.28, color: 0x85b3e2, opacity: 0.52, seed: 331 },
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
      y: 0.021,
    });
    puddle.name = `memorial_wet_puddle_${i}`;
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    // 默认晴朗天气彻底隐去，杜绝晴天黄昏泥褐水渍！
    puddle.visible = false;
    if (puddle.material) puddle.material.opacity = 0;
    midGroup.add(puddle);
    wetPuddles.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOpacity: ps.opacity,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // ==========================================================================
  // 四、克制柔和的接地 AO 阴影（全面移除脏黑块状假阴影，严格对齐新坐标！）
  // ==========================================================================
  const shadowColor = 0x1b303a;
  const shadowSpecs = [
    // C 位三姐妹并肩之树石台基座 & 铭牌石座（贴合边缘，柔和不发黑）
    { x: -2.0, z: -3.4, w: 5.95, d: 5.95, op: 0.20, y: 0.010, shape: 'oval' },
    { x: -2.0, z: -1.84, w: 1.85, d: 1.12, op: 0.18, y: 0.011, shape: 'oval' },
    // 毕业生雪花石膏石碑 & 精雕石供奉钵 & 3 处苔石界石簇
    { x: -8.7, z: -1.85, w: 1.68, d: 0.96, op: 0.21, y: 0.011, shape: 'oval', ry: 0.16 },
    { x: -4.15, z: 2.30, w: 1.04, d: 1.04, op: 0.19, y: 0.010, shape: 'oval' },
    { x: -5.35, z: -1.65, w: 0.92, d: 0.82, op: 0.17, y: 0.010, shape: 'oval' },
    { x: 4.25, z: -2.85, w: 0.92, d: 0.82, op: 0.17, y: 0.010, shape: 'oval' },
    { x: 13.2, z: -2.45, w: 0.92, d: 0.82, op: 0.17, y: 0.010, shape: 'oval' },
    // 两张基底木长椅（bench1 已移至 2.10, -2.45, ry: -0.16 彻底脱离八角石阶与弯臂铁灯！）
    { x: 2.10, z: -2.45, w: 1.92, d: 0.96, op: 0.19, y: 0.010, shape: 'oval', ry: -0.16 },
    { x: 15.15, z: -1.75, w: 1.92, d: 0.96, op: 0.19, y: 0.010, shape: 'oval', ry: -0.42 },
    // 木桥西/东四隅雕灯桥墩
    { x: 4.05, z: -1.24, w: 0.78, d: 0.78, op: 0.18, y: 0.011, shape: 'oval' },
    { x: 4.05, z: 1.24, w: 0.78, d: 0.78, op: 0.18, y: 0.011, shape: 'oval' },
    { x: 10.15, z: -1.24, w: 0.78, d: 0.78, op: 0.18, y: 0.011, shape: 'oval' },
    { x: 10.15, z: 1.24, w: 0.78, d: 0.78, op: 0.18, y: 0.011, shape: 'oval' },
    // 三座连通出口门柱基座
    { x: -17.8, z: -2.58, w: 0.88, d: 0.88, op: 0.18, y: 0.010, shape: 'oval' },
    { x: -17.8, z: -0.22, w: 0.88, d: 0.88, op: 0.18, y: 0.010, shape: 'oval' },
    { x: -17.85, z: 0.22, w: 1.05, d: 1.05, op: 0.19, y: 0.010, shape: 'oval' },
    { x: -17.85, z: 2.78, w: 1.05, d: 1.05, op: 0.19, y: 0.010, shape: 'oval' },
    { x: 17.9, z: -1.10, w: 1.25, d: 1.25, op: 0.20, y: 0.010, shape: 'oval' },
    { x: 17.9, z: 1.70, w: 1.25, d: 1.25, op: 0.20, y: 0.010, shape: 'oval' },
    // 平地段中景树干基座（与更新后的树干坐标 4.35/-6.35、-18.8/-5.4、20.2/-6.2 100% 同步！）
    { x: -8.5, z: -6.2, w: 2.05, d: 1.95, op: 0.36, y: 0.011, shape: 'oval', color: 0x101824 },
    { x: 4.35, z: -6.35, w: 1.95, d: 1.85, op: 0.38, y: 0.011, shape: 'oval', color: 0x101824 },
    { x: -18.8, z: -5.4, w: 1.68, d: 1.64, op: 0.28, y: 0.010, shape: 'oval', color: 0x101824 },
    { x: 20.2, z: -6.2, w: 1.78, d: 1.74, op: 0.28, y: 0.010, shape: 'oval', color: 0x101824 },
    { x: -15.6, z: 3.5, w: 1.72, d: 1.68, op: 0.26, y: 0.010, shape: 'oval', color: 0x101824 },
    { x: 16.8, z: 3.6, w: 1.76, d: 1.72, op: 0.26, y: 0.010, shape: 'oval', color: 0x101824 },
  ];

  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: s.color || shadowColor,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // 4.2 希尔维亚双层贴地靴底接触阴影（Layer 1 双靴深色核 opacity 0.62 #101524 + Layer 2 顺主光延伸柔和投影 opacity 0.26，在浅紫灰汀步石上扎实咬地！）
  const heroBootCoreMat = (() => {
    const c = makeSafeCanvas(128, 128);
    let tex = null;
    if (c) {
      const ctx2 = c.getContext('2d');
      if (ctx2) {
        ctx2.clearRect(0, 0, 128, 128);
        // 双靴并立紧实接触阴影核 + 中央连影
        const drawBootSpot = (cx, cy, rx, ry) => {
          ctx2.save();
          ctx2.translate(cx, cy);
          ctx2.scale(1, ry / rx);
          const g = ctx2.createRadialGradient(0, 0, 3, 0, 0, rx);
          g.addColorStop(0.0, 'rgba(16, 21, 36, 1.0)');
          g.addColorStop(0.52, 'rgba(16, 21, 36, 0.88)');
          g.addColorStop(0.82, 'rgba(16, 21, 36, 0.36)');
          g.addColorStop(1.0, 'rgba(16, 21, 36, 0.0)');
          ctx2.fillStyle = g;
          ctx2.beginPath();
          ctx2.arc(0, 0, rx, 0, Math.PI * 2);
          ctx2.fill();
          ctx2.restore();
        };
        drawBootSpot(64, 66, 56, 42);
        drawBootSpot(42, 64, 28, 36);
        drawBootSpot(86, 64, 28, 36);
        tex = new THREE.CanvasTexture(c);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        tracker.tex(tex);
      }
    }
    return tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x101524,
      ...(tex ? { map: tex } : {}),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
  })();
  const heroCastShadowMat = (() => {
    const c = makeSafeCanvas(128, 128);
    let tex = null;
    if (c) {
      const ctx2 = c.getContext('2d');
      if (ctx2) {
        ctx2.clearRect(0, 0, 128, 128);
        // 顺光拉长的柔和人物延伸投影
        const g = ctx2.createRadialGradient(54, 64, 6, 64, 64, 60);
        g.addColorStop(0.0, 'rgba(16, 21, 36, 0.96)');
        g.addColorStop(0.42, 'rgba(16, 21, 36, 0.72)');
        g.addColorStop(0.76, 'rgba(16, 21, 36, 0.28)');
        g.addColorStop(1.0, 'rgba(16, 21, 36, 0.0)');
        ctx2.fillStyle = g;
        ctx2.fillRect(0, 0, 128, 128);
        tex = new THREE.CanvasTexture(c);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        tracker.tex(tex);
      }
    }
    return tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x101524,
      ...(tex ? { map: tex } : {}),
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
  })();

  // 默认黄昏主光 [22, 8.5, 11] 的背光投影方向单位向量 (-0.894, -0.447)
  const DEFAULT_SHADOW_DIR_X = -22 / Math.hypot(22, 11);
  const DEFAULT_SHADOW_DIR_Z = -11 / Math.hypot(22, 11);
  const heroBootCoreGeo = tracker.geo(new THREE.PlaneGeometry(0.68, 0.29));
  heroBootCoreGeo.rotateX(-Math.PI * 0.5);
  const heroBootCoreMesh = new THREE.Mesh(heroBootCoreGeo, heroBootCoreMat);
  heroBootCoreMesh.name = 'sylvia_boot_shadow_core';
  heroBootCoreMesh.position.set(-0.6, 0.039, 0.56);
  heroBootCoreMesh.renderOrder = 4;

  const heroCastShadowGeo = tracker.geo(new THREE.PlaneGeometry(1.36, 0.52));
  heroCastShadowGeo.rotateX(-Math.PI * 0.5);
  const heroCastShadowMesh = new THREE.Mesh(heroCastShadowGeo, heroCastShadowMat);
  heroCastShadowMesh.name = 'sylvia_boot_shadow_cast';
  heroCastShadowMesh.position.set(-0.6 + DEFAULT_SHADOW_DIR_X * 0.36, 0.036, 0.56 + DEFAULT_SHADOW_DIR_Z * 0.36);
  heroCastShadowMesh.rotation.y = Math.atan2(-DEFAULT_SHADOW_DIR_Z, DEFAULT_SHADOW_DIR_X);
  heroCastShadowMesh.renderOrder = 3;
  midGroup.add(heroCastShadowMesh, heroBootCoreMesh);

  // ==========================================================================
  // 五、每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.7;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;

    // 1. 前景框景银桦与绣球/林下灌木随微风柔和摇曳并同步太阳背光 SSS
    for (let i = 0; i < fgTrees.length; i++) {
      fgTrees[i].update(safeElapsed, env);
    }
    for (let i = 0; i < fgShrubs.length; i++) {
      if (typeof fgShrubs[i].update === 'function') {
        fgShrubs[i].update(safeElapsed, env);
      }
    }

    // 2. 中景哥特白石拱门更新
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 3. 雨天反光镜滩：晴天 (weather === 'clear' 或 rainIntensity < 0.05) 严格隐藏零泥斑，降雨时渐显并响应主角踏水涟漪
    const weatherStr = String(env?.weather || '').toLowerCase();
    const rain = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
    const wetAlpha = isWet ? Math.min(1, (rain - 0.05) / 0.35) : 0;
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      if (!isWet) {
        wp.puddle.visible = false;
        if (wp.puddle.material) wp.puddle.material.opacity = 0;
        continue;
      }
      wp.puddle.visible = true;
      wp.puddle.update(safeElapsed, env);
      if (wp.puddle.material) wp.puddle.material.opacity = wp.baseOpacity * wetAlpha;
      if (playerMoved && safeElapsed - wp.lastStepTime > 0.34) {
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
    // 顺主光反方向实时更新双层希尔维亚接地阴影位置与朝向
    let sDirX = DEFAULT_SHADOW_DIR_X;
    let sDirZ = DEFAULT_SHADOW_DIR_Z;
    if (env && env.sunDir && (Math.abs(env.sunDir.x) > 0.01 || Math.abs(env.sunDir.z) > 0.01)) {
      const sl = Math.hypot(env.sunDir.x, env.sunDir.z) || 1;
      sDirX = -env.sunDir.x / sl;
      sDirZ = -env.sunDir.z / sl;
    }
    const px = hasPlayer ? env.playerX : -0.6;
    const pz = hasPlayer ? env.playerZ : 0.55;
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }
    heroBootCoreMesh.position.set(px, 0.039, pz + 0.01);
    heroCastShadowMesh.position.set(px + sDirX * 0.36, 0.036, pz + 0.01 + sDirZ * 0.36);
    heroCastShadowMesh.rotation.y = Math.atan2(-sDirZ, sDirX);

    // 4. 细腻接触 AO 阴影随昼夜亮度自然微调 + 强化希尔维亚双层靴底接触阴影（深核 0.62 + 顺光延伸投影 0.26）
    const shadowScale = 0.84 + 0.14 * sunF + 0.06 * duskF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    heroBootCoreMat.opacity = Math.max(0.58, Math.min(0.66, 0.60 + sunF * 0.02 + duskF * 0.02));
    heroCastShadowMat.opacity = Math.max(0.22, Math.min(0.28, 0.24 + sunF * 0.02 + duskF * 0.02));
  }

  function dispose() {
    fgTrees.length = 0;
    fgShrubs.length = 0;
    gothicArches.length = 0;
    wetPuddles.length = 0;
    contactShadows.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
