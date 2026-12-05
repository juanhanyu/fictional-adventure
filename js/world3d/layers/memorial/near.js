/**
 * js/world3d/layers/memorial/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 毕业生纪念林（memorial）— 近景框景与中景建筑精修层（Near Layer）
 *
 * 视觉构成（严格零 import，纯 LF，全量 tracker 释放，零新增 PointLight）：
 *   1. 前景电影级框景（严格 z > walkBounds.maxZ + 0.55 = 3.55m，实际布置于 z = 4.65 ~ 5.85）：
 *      - 左右外沿与上沿覆雪银桦曲枝骨架（CatmullRomCurve3 + TubeGeometry + 程序化银桦斑纹贴图），
 *        严守中央行走通道、C 位三姐妹并肩之树、左毕业生石碑与右萤火池木桥 100% 视野通透；
 *      - 配多层手绘镂空覆雪银桦 / 霜枫 / 冰霜花枝叶簇（H.createLayeredFoliageCluster：
 *        birch / mapleRed / frostBloom），色系统一清透银雪白 + 冰青 + 淡金暮光 + 克制霜枫。
 *   2. 中景建筑与石阶解积木化（接入 worldTex.pbrMaps('ashlar' | 'marble') 凹凸与粗糙度贴图）：
 *      - 左右翼低矮白石纪念界墙（带倒角压顶、壁柱鎏金腰环与覆雪枕，完全避开主树与萤火池）；
 *      - 左右后景安全位两座精雕白石纪念拱券（H.createExtrudedGothicArch，不挡主树与远山）；
 *      - 三姐妹树前石坪路缘与木桥西/东桥头雕花白石阶缘。
 *   3. 林间积雪融水反光镜滩（H.createWetPuddleMirror，3 处布置于林径侧翼与石碑旁，
 *      避开主桥、萤火池与地标符阵，支持主角踏水动态涟漪）。
 *   4. 全场树干基座、石碑、路标、8 座石灯、双木长椅、木桥桥墩、古木桩与出口门柱
 *      遍铺 H.createContactShadowDecal 彻底去悬浮。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 安全提取 worldTex.pbrMaps（Node 无 DOM 时优雅降级为 null，绝不向 tracker.tex 登记共享纹理） */
function safeGetPbrMaps(worldTex, kind) {
  if (!worldTex) return null;
  try {
    if (typeof worldTex.pbrMaps === 'function') {
      return worldTex.pbrMaps(kind);
    }
    const bumpMap = worldTex.bumps && worldTex.bumps[kind] ? worldTex.bumps[kind] : null;
    const roughnessMap = worldTex.roughness && worldTex.roughness[kind] ? worldTex.roughness[kind] : null;
    return (bumpMap || roughnessMap) ? { bumpMap, roughnessMap } : null;
  } catch (_) {
    return null;
  }
}

/** 安全获取基础白石墙贴图（无 DOM 时降级为 null） */
function safeGetStoneTex(worldTex, style) {
  if (!worldTex || typeof worldTex.stoneWall !== 'function') return null;
  try {
    return worldTex.stoneWall(style);
  } catch (_) {
    return null;
  }
}

/** 程序化清透银桦树皮斑纹贴图（雪白底色 + 细密水平炭灰皮孔与微裂纹，无 DOM 返回 null） */
function createSilverBirchBarkTexture(THREE, tracker) {
  const w = 256;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 清透银雪白桦底色
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.0, '#d7e1ec');
  bg.addColorStop(0.32, '#edf4fb');
  bg.addColorStop(0.68, '#f4f8fd');
  bg.addColorStop(1.0, '#d3dee9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 确定性伪随机生成银桦水平皮孔与轻度纸状剥皮纹理
  let seed = 41927;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 柔和横向浅蓝灰层纹
  for (let i = 0; i < 42; i++) {
    const y = rng() * h;
    const sh = 4 + rng() * 14;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(182, 198, 218, 0.24)' : 'rgba(255, 255, 255, 0.30)';
    ctx.fillRect(0, y, w, sh);
  }

  // 经典水平炭灰桦树斑纹（lenticels）
  for (let i = 0; i < 165; i++) {
    const lx = rng() * w;
    const ly = rng() * h;
    const lw = 14 + rng() * 52;
    const lh = 1.6 + rng() * 3.8;
    const alpha = 0.36 + rng() * 0.44;
    ctx.fillStyle = `rgba(46, 56, 72, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(lx, ly, lw * 0.5, lh * 0.5, (rng() - 0.5) * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // 少量深色枝节疤眼
  for (let i = 0; i < 9; i++) {
    const kx = 24 + rng() * (w - 48);
    const ky = 28 + rng() * (h - 56);
    const kr = 8 + rng() * 10;
    const kg = ctx.createRadialGradient(kx, ky, 1, kx, ky, kr);
    kg.addColorStop(0, 'rgba(34, 42, 54, 0.78)');
    kg.addColorStop(0.55, 'rgba(64, 76, 92, 0.42)');
    kg.addColorStop(1, 'rgba(64, 76, 92, 0)');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.ellipse(kx, ky, kr * 1.25, kr * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3.2);
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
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
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.55m，所有前景框景严格置于此之前方

  // 安全获取共享 PBR 纹理（ashlar / marble）与银桦树皮贴图
  const ashlarPbr = safeGetPbrMaps(worldTex, 'ashlar');
  const marblePbr = safeGetPbrMaps(worldTex, 'marble');
  const porcelainWallTex = safeGetStoneTex(worldTex, 'porcelain');
  const birchBarkTex = createSilverBirchBarkTexture(THREE, tracker);

  // 统一清透银雪白 + 冰青/皇家蓝 + 淡金材质集
  const sharedMats = {
    birchBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f6fc,
      ...(birchBarkTex ? { map: birchBarkTex } : {}),
      roughness: 0.78,
      metalness: 0.03,
    })),
    birchTwig: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f2,
      ...(birchBarkTex ? { map: birchBarkTex } : {}),
      roughness: 0.80,
      metalness: 0.03,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.66,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.05,
    })),
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eff9,
      ...(porcelainWallTex ? { map: porcelainWallTex } : {}),
      ...(ashlarPbr && ashlarPbr.bumpMap ? { bumpMap: ashlarPbr.bumpMap, bumpScale: 0.028 } : {}),
      ...(ashlarPbr && ashlarPbr.roughnessMap ? { roughnessMap: ashlarPbr.roughnessMap } : {}),
      roughness: 0.74,
      metalness: 0.05,
    })),
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f7fe,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.016 } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.42,
      metalness: 0.08,
    })),
    goldTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.28,
      metalness: 0.84,
    })),
    royalInlay: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.40,
      metalness: 0.14,
    })),
  };

  const foliageClusters = [];
  const gothicArches = [];
  const wetPuddles = [];
  const contactShadows = [];

  const snowPillowGeo = tracker.geo(new THREE.SphereGeometry(1, 10, 8));

  // ==========================================================================
  // 一、电影级前景框景（严格 z >= fgMinZ + 1.1 = 4.65m）
  //     左右外沿与上沿覆雪银桦曲枝骨架 + 多层手绘覆雪银桦 / 克制霜枫 / 霜花枝叶簇
  //     精准避开：中央行走通道、左毕业生石碑、C 位三姐妹并肩之树、右萤火池与木桥！
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'memorial_foreground_birch_frame';
  group.add(fgGroup);

  function addBirchBough(points, radius, mat, { withSnow = true, shadowAtBase = false } = {}) {
    const vecs = [];
    for (let i = 0; i < points.length; i++) {
      vecs.push(new THREE.Vector3(points[i][0], points[i][1], points[i][2]));
    }
    const curve = new THREE.CatmullRomCurve3(vecs);
    const tubeGeo = tracker.geo(new THREE.TubeGeometry(curve, 18, radius, 8, false));
    const mesh = new THREE.Mesh(tubeGeo, mat);
    fgGroup.add(mesh);

    if (withSnow) {
      for (let i = 1; i < points.length; i++) {
        const [px, py, pz] = points[i];
        const cap = new THREE.Mesh(snowPillowGeo, sharedMats.snowCap);
        cap.scale.set(radius * 2.5, radius * 0.65, radius * 1.45);
        cap.position.set(px, py + radius * 0.92, pz);
        fgGroup.add(cap);
      }
    }

    if (shadowAtBase && points.length > 0) {
      const [bx, , bz] = points[0];
      const sh = H.createContactShadowDecal(tracker, {
        w: Math.max(1.35, radius * 7.5),
        d: Math.max(1.35, radius * 7.5),
        opacity: 0.40,
        y: 0.014,
        color: 0x101c34,
        shape: 'oval',
      });
      sh.position.x = bx;
      sh.position.z = bz;
      fgGroup.add(sh);
      contactShadows.push({ decal: sh, baseOp: 0.40 });
    }
  }

  const fgZBase = Math.max(fgMinZ + 1.65, 5.20);
  const fgZHigh = Math.max(fgMinZ + 1.90, 5.45);

  // 1.1 左前主框景：覆雪银桦斜倾树干（立于画面最左外缘 x = -9.65，绝不挡石碑）+ 上探曲枝
  addBirchBough([
    [-9.85, -0.05, fgZBase],
    [-9.55, 2.05, fgZBase + 0.08],
    [-9.25, 4.35, fgZBase + 0.16],
    [-8.95, 6.45, fgZHigh + 0.05],
  ], 0.175, sharedMats.birchBark, { withSnow: false, shadowAtBase: true });
  // 左上沿斜探银桦主曲枝（y >= 6.95 掠过左上角，完全高于石碑并避开三姐妹树冠）
  addBirchBough([
    [-9.10, 5.75, fgZHigh],
    [-7.55, 6.85, fgZHigh + 0.12],
    [-5.95, 7.35, fgZHigh + 0.24],
    [-4.65, 7.50, fgZHigh + 0.30],
  ], 0.072, sharedMats.birchTwig, { withSnow: true });
  // 左侧次级优雅小枝
  addBirchBough([
    [-9.30, 4.55, fgZHigh - 0.05],
    [-8.25, 5.15, fgZHigh + 0.05],
    [-7.35, 5.32, fgZHigh + 0.14],
  ], 0.048, sharedMats.birchTwig, { withSnow: true });

  // 1.2 右前主框景：覆雪银桦斜倾树干（立于画面最右外缘 x = +9.85，100% 避让萤火池与木桥视线）+ 上探曲枝
  addBirchBough([
    [9.95, -0.05, fgZBase + 0.15],
    [9.65, 2.10, fgZBase + 0.20],
    [9.35, 4.45, fgZBase + 0.24],
    [9.05, 6.55, fgZHigh + 0.12],
  ], 0.175, sharedMats.birchBark, { withSnow: false, shadowAtBase: true });
  // 右上沿斜探银桦主曲枝（y >= 7.0 掠过右上角，完整托出木桥与远山天际）
  addBirchBough([
    [9.20, 5.85, fgZHigh + 0.06],
    [7.55, 6.95, fgZHigh + 0.18],
    [5.85, 7.42, fgZHigh + 0.28],
    [4.55, 7.56, fgZHigh + 0.34],
  ], 0.072, sharedMats.birchTwig, { withSnow: true });
  // 右侧次级优雅小枝
  addBirchBough([
    [9.40, 4.70, fgZHigh],
    [8.30, 5.28, fgZHigh + 0.10],
    [7.40, 5.45, fgZHigh + 0.18],
  ], 0.048, sharedMats.birchTwig, { withSnow: true });

  // 1.3 左右外延漫游框景银桦（玩家左右漫游至 camX = ±12 时延续自然林缘框景）
  addBirchBough([
    [-14.85, -0.05, fgZBase + 0.05],
    [-14.45, 2.55, fgZBase + 0.12],
    [-13.85, 5.45, fgZHigh + 0.04],
    [-12.45, 7.15, fgZHigh + 0.18],
  ], 0.155, sharedMats.birchBark, { withSnow: true, shadowAtBase: true });
  addBirchBough([
    [14.75, -0.05, fgZBase + 0.08],
    [14.35, 2.50, fgZBase + 0.14],
    [13.75, 5.40, fgZHigh + 0.06],
    [12.35, 7.10, fgZHigh + 0.20],
  ], 0.155, sharedMats.birchBark, { withSnow: true, shadowAtBase: true });

  // 1.4 前景上沿覆雪银桦 + 克制霜枫 + 霜花枝叶簇（严密依附曲枝骨架，零悬浮）
  const fgCanopySpecs = [
    // 左上角覆雪银桦与霜花垂枝
    { x: -6.75, y: 7.38, z: fgZHigh + 0.16, style: 'birch', variant: 'canopy', w: 3.15, h: 1.95, d: 1.65, layers: 9, seed: 501, color: 0xf2f8ff, sway: 0.048 },
    { x: -5.10, y: 7.52, z: fgZHigh + 0.28, style: 'frostBloom', variant: 'canopy', w: 2.15, h: 1.42, d: 1.25, layers: 7, seed: 509, color: 0xeef8ff, sway: 0.054 },
    { x: -7.65, y: 5.38, z: fgZHigh + 0.10, style: 'mapleRed', variant: 'canopy', w: 1.95, h: 1.32, d: 1.15, layers: 7, seed: 517, color: 0xf7d8de, sway: 0.050 },
    { x: -7.15, y: 7.15, z: fgZHigh + 0.05, style: 'frostBloom', variant: 'vine', w: 1.35, h: 1.85, d: 0.42, layers: 4, seed: 523, color: 0xf2f8ff, sway: 0.058 },
    // 右上角覆雪银桦与霜花垂枝
    { x: 6.75, y: 7.45, z: fgZHigh + 0.20, style: 'birch', variant: 'canopy', w: 3.15, h: 1.95, d: 1.65, layers: 9, seed: 601, color: 0xf2f8ff, sway: 0.048 },
    { x: 5.05, y: 7.58, z: fgZHigh + 0.32, style: 'frostBloom', variant: 'canopy', w: 2.15, h: 1.42, d: 1.25, layers: 7, seed: 607, color: 0xeef8ff, sway: 0.054 },
    { x: 7.75, y: 5.52, z: fgZHigh + 0.14, style: 'mapleRed', variant: 'canopy', w: 1.90, h: 1.28, d: 1.15, layers: 7, seed: 613, color: 0xf7d8de, sway: 0.050 },
    { x: 7.20, y: 7.22, z: fgZHigh + 0.08, style: 'frostBloom', variant: 'vine', w: 1.35, h: 1.80, d: 0.42, layers: 4, seed: 619, color: 0xf2f8ff, sway: 0.058 },
    // 外翼漫游上沿簇
    { x: -12.75, y: 7.10, z: fgZHigh + 0.16, style: 'birch', variant: 'canopy', w: 2.95, h: 1.85, d: 1.55, layers: 8, seed: 631, color: 0xf2f8ff, sway: 0.046 },
    { x: 12.65, y: 7.05, z: fgZHigh + 0.18, style: 'birch', variant: 'canopy', w: 2.95, h: 1.85, d: 1.55, layers: 8, seed: 641, color: 0xf2f8ff, sway: 0.046 },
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
      color: c.color,
      swayAmp: c.sway,
      withShadow: false,
    });
    cluster.position.set(c.x, c.y, c.z);
    fgGroup.add(cluster);
    foliageClusters.push(cluster);
  }

  // 1.5 前景左右外角低矮灌丛（严禁侵入中央 [-5.9, +7.9] 视野带，且最内叶缘仍严格 > walkBounds.maxZ + 0.55）
  const fgBushSpecs = [
    { x: -8.65, z: Math.max(fgMinZ + 1.65, 5.20), style: 'birch', variant: 'bush', w: 2.25, h: 1.50, d: 1.65, layers: 7, seed: 301, color: 0xf0f7ff },
    { x: -6.85, z: Math.max(fgMinZ + 2.15, 5.70), style: 'frostBloom', variant: 'bush', w: 1.72, h: 1.00, d: 1.32, layers: 6, seed: 311, color: 0xeef8ff },
    { x: -12.85, z: Math.max(fgMinZ + 1.75, 5.30), style: 'frostBloom', variant: 'bush', w: 2.18, h: 1.32, d: 1.50, layers: 7, seed: 317, color: 0xeef8ff },
    { x: 8.95, z: Math.max(fgMinZ + 1.95, 5.50), style: 'frostBloom', variant: 'bush', w: 1.74, h: 1.00, d: 1.32, layers: 6, seed: 401, color: 0xeef8ff },
    { x: 10.65, z: Math.max(fgMinZ + 1.70, 5.25), style: 'birch', variant: 'bush', w: 2.22, h: 1.48, d: 1.62, layers: 7, seed: 409, color: 0xf0f7ff },
    { x: 13.15, z: Math.max(fgMinZ + 1.75, 5.30), style: 'mapleRed', variant: 'bush', w: 2.10, h: 1.35, d: 1.50, layers: 7, seed: 419, color: 0xf5d6dc },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const b = fgBushSpecs[i];
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: b.variant,
      style: b.style,
      width: b.w,
      height: b.h,
      depth: b.d,
      layers: b.layers,
      seed: b.seed,
      color: b.color,
      swayAmp: 0.036,
      withShadow: true,
    });
    bush.position.set(b.x, 0, b.z);
    fgGroup.add(bush);
    foliageClusters.push(bush);
  }

  // ==========================================================================
  // 二、中景林间白石界墙、低矮纪念石拱券与石阶路缘解积木化（PBR ashlar / marble）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'memorial_midground_architecture';
  group.add(midGroup);

  /** 构建带倒角压顶、鎏金环饰石墩与轻覆雪枕的低矮白石纪念界墙段 */
  function buildLowMemorialWallSegment(xStart, xEnd, zPos, { pierStep = 3.2 } = {}) {
    const segGroup = new THREE.Group();
    const span = Math.abs(xEnd - xStart);
    const cx = (xStart + xEnd) * 0.5;
    segGroup.position.set(cx, 0, zPos);

    // 墙脚接触阴影
    const wallSh = H.createContactShadowDecal(tracker, {
      w: span + 0.8,
      d: 1.25,
      opacity: 0.36,
      y: 0.011,
      color: 0x101c34,
      shape: 'rect',
    });
    segGroup.add(wallSh);
    contactShadows.push({ decal: wallSh, baseOp: 0.36 });

    // 阶梯石础、砌石墙身、皇家蓝细饰带与大理石倒角压顶
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 0.16, 0.50)), sharedMats.ashlarStone);
    basePlinth.position.y = 0.08;
    basePlinth.receiveShadow = true;

    const wallBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span - 0.06, 0.52, 0.36)), sharedMats.ashlarStone);
    wallBody.position.y = 0.42;
    wallBody.castShadow = true;
    wallBody.receiveShadow = true;

    const inlayBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span - 0.04, 0.045, 0.38)), sharedMats.royalInlay);
    inlayBand.position.y = 0.62;

    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span + 0.14, 0.10, 0.48)), sharedMats.marbleTrim);
    coping.position.y = 0.72;
    coping.castShadow = true;
    coping.receiveShadow = true;

    segGroup.add(basePlinth, wallBody, inlayBand, coping);

    // 沿墙分段雕花白石矮墩与香槟金顶饰
    const pierCount = Math.max(2, Math.round(span / pierStep) + 1);
    const pierGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.96, 0.52));
    const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.10, 0.60));
    const pierRingGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.04, 0.56));
    const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

    for (let i = 0; i < pierCount; i++) {
      const t = pierCount === 1 ? 0.5 : i / (pierCount - 1);
      const px = (t - 0.5) * span;
      const pier = new THREE.Mesh(pierGeo, sharedMats.ashlarStone);
      pier.position.set(px, 0.48, 0);
      pier.castShadow = true;
      const cap = new THREE.Mesh(pierCapGeo, sharedMats.marbleTrim);
      cap.position.set(px, 0.99, 0);
      const ring = new THREE.Mesh(pierRingGeo, sharedMats.goldTrim);
      ring.position.set(px, 0.88, 0);
      const fin = new THREE.Mesh(finialGeo, sharedMats.marbleTrim);
      fin.scale.set(0.85, 1.35, 0.85);
      fin.position.set(px, 1.16, 0);

      // 墩顶与墙檐自然轻雪枕
      const snowBit = new THREE.Mesh(snowPillowGeo, sharedMats.snowCap);
      snowBit.scale.set(0.24, 0.065, 0.22);
      snowBit.position.set(px + (i % 2 === 0 ? 0.06 : -0.06), 1.06, 0.04);

      segGroup.add(pier, cap, ring, fin, snowBit);
    }

    midGroup.add(segGroup);
  }

  // 西翼低矮白石界墙（避开西纪念拱券开口 [-12.6, -10.2] 与主树范围）
  buildLowMemorialWallSegment(-15.8, -12.9, -4.25, { pierStep: 2.9 });
  buildLowMemorialWallSegment(-9.9, -6.5, -4.25, { pierStep: 3.4 });
  // 东翼低矮白石界墙（避开萤火池与东纪念拱券开口 [12.3, 14.5]）
  buildLowMemorialWallSegment(14.8, 16.9, -4.05, { pierStep: 2.1 });

  // 2.2 左右后景安全位两座精雕白石纪念石拱券（H.createExtrudedGothicArch，绝不挡三姐妹主树与远山）
  const archSpecs = [
    { x: -11.4, z: -4.25, ry: 0.06, width: 2.35, height: 3.72, frameWidth: 0.28, depth: 0.42 },
    { x: 13.4,  z: -4.05, ry: -0.08, width: 2.25, height: 3.62, frameWidth: 0.26, depth: 0.40 },
  ];
  for (let i = 0; i < archSpecs.length; i++) {
    const as = archSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: as.width,
      height: as.height,
      frameWidth: as.frameWidth,
      depth: as.depth,
      springRatio: 0.62,
      color: 0xeaf2fc,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(as.x, 0, as.z);
    arch.rotation.y = as.ry;

    // 拱肩轻覆薄雪枕呼应纪念林银雪意境
    for (const side of [-1, 1]) {
      const shoulderSnow = new THREE.Mesh(snowPillowGeo, sharedMats.snowCap);
      shoulderSnow.scale.set(0.36, 0.09, 0.26);
      shoulderSnow.position.set(side * (as.width * 0.42), as.height * 0.78, 0.02);
      shoulderSnow.rotation.z = -side * 0.48;
      arch.add(shoulderSnow);
    }

    midGroup.add(arch);
    gothicArches.push(arch);
  }

  // 2.3 雕花白石路缘石阶（解积木化：三姐妹树前石坪双侧路缘 + 木桥西/东桥头踏步缘石）
  const curbGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 1.36));
  const curbCapGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.05, 1.42));
  const curbBollardGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 8));
  const curbRingGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.015, 6, 12));

  // 三姐妹纪念树石坪左右侧缘石（x = -3.28 / -0.72，z = -1.05）
  for (const cx of [-3.28, -0.72]) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, -1.05);
    const body = new THREE.Mesh(curbGeo, sharedMats.ashlarStone);
    body.position.y = 0.07;
    body.receiveShadow = true;
    const cap = new THREE.Mesh(curbCapGeo, sharedMats.marbleTrim);
    cap.position.y = 0.155;
    const bollard = new THREE.Mesh(curbBollardGeo, sharedMats.marbleTrim);
    bollard.position.set(0, 0.17, 0.66);
    const ring = new THREE.Mesh(curbRingGeo, sharedMats.goldTrim);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, 0.28, 0.66);
    const cSh = H.createContactShadowDecal(tracker, {
      w: 0.62,
      d: 1.72,
      opacity: 0.32,
      y: 0.009,
      color: 0x101c34,
      shape: 'rect',
    });
    cg.add(body, cap, bollard, ring, cSh);
    contactShadows.push({ decal: cSh, baseOp: 0.32 });
    midGroup.add(cg);
  }

  // 木桥西/东桥头雕花白石门槛踏步（x = 3.72 / 10.48，严丝合缝衔接青石径与弧形木桥）
  const bridgeStepGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.08, 2.52));
  const bridgeStepTrimGeo = tracker.geo(new THREE.BoxGeometry(0.60, 0.035, 2.58));
  for (const bx of [3.72, 10.48]) {
    const stepG = new THREE.Group();
    stepG.position.set(bx, 0, 0);
    const slab = new THREE.Mesh(bridgeStepGeo, sharedMats.ashlarStone);
    slab.position.y = 0.04;
    slab.receiveShadow = true;
    const trim = new THREE.Mesh(bridgeStepTrimGeo, sharedMats.marbleTrim);
    trim.position.y = 0.082;
    const stepSh = H.createContactShadowDecal(tracker, {
      w: 0.92,
      d: 2.88,
      opacity: 0.34,
      y: 0.009,
      color: 0x101c34,
      shape: 'rect',
    });
    stepG.add(slab, trim, stepSh);
    contactShadows.push({ decal: stepSh, baseOp: 0.34 });
    midGroup.add(stepG);
  }

  // ==========================================================================
  // 三、林间积雪融水反光镜滩（H.createWetPuddleMirror，3 处，支持主角踏水涟漪）
  //     布置于林径侧翼与石碑旁，彻底避开木桥、萤火池主体与全部地标符阵
  // ==========================================================================
  const puddleSpecs = [
    // ① 西侧毕业生石碑前林径旁融水镜滩
    { x: -7.45, z: 0.72, rx: 1.15, rz: 0.66, ry: 0.24, color: 0x9ec8f2, opacity: 0.68, seed: 109 },
    // ② 中央漫步林径南侧融水镜滩（主角经此步过可触发细腻踏水涟漪）
    { x: 0.65,  z: 1.52, rx: 1.28, rz: 0.72, ry: -0.16, color: 0x9bc4ee, opacity: 0.70, seed: 223 },
    // ③ 东侧木桥外林径旁融水镜滩
    { x: 12.65, z: 1.48, rx: 1.10, rz: 0.62, ry: 0.28, color: 0x98c2ec, opacity: 0.66, seed: 331 },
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
      y: 0.017,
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
  // 四、全场接触阴影遍铺（H.createContactShadowDecal，彻底消除所有地景悬浮感）
  // ==========================================================================
  const shadowColor = 0x101c34;
  const shadowSpecs = [
    // C 位三姐妹并肩之树石台基座 & 黄铜铭牌石座
    { x: -2.0, z: -3.4, w: 5.85, d: 5.85, op: 0.44, y: 0.011, shape: 'oval' },
    { x: -2.0, z: -1.55, w: 1.92, d: 1.15, op: 0.40, y: 0.012, shape: 'rect' },
    // 毕业生青苔石碑 & 古木方向路标 & 青苔古木桩
    { x: -8.7, z: -1.85, w: 1.88, d: 1.10, op: 0.42, y: 0.012, shape: 'rect', ry: 0.16 },
    { x: -10.0, z: -1.75, w: 0.96, d: 0.96, op: 0.36, y: 0.012, shape: 'oval' },
    { x: -6.4, z: -2.55, w: 1.38, d: 1.38, op: 0.38, y: 0.011, shape: 'oval' },
    // 8 座苔藓石灯笼基座
    { x: -14.2, z: -2.0, w: 1.25, d: 1.25, op: 0.38, y: 0.011, shape: 'oval' },
    { x: -11.8, z: 2.1, w: 1.25, d: 1.25, op: 0.38, y: 0.011, shape: 'oval' },
    { x: -6.5, z: -2.45, w: 1.25, d: 1.25, op: 0.38, y: 0.011, shape: 'oval' },
    { x: -6.3, z: 2.25, w: 1.25, d: 1.25, op: 0.38, y: 0.011, shape: 'oval' },
    { x: 2.1, z: -1.65, w: 1.32, d: 1.32, op: 0.40, y: 0.011, shape: 'oval' },
    { x: 2.6, z: 2.2, w: 1.25, d: 1.25, op: 0.38, y: 0.011, shape: 'oval' },
    { x: 11.8, z: -1.8, w: 1.28, d: 1.28, op: 0.38, y: 0.011, shape: 'oval' },
    { x: 14.8, z: 1.8, w: 1.25, d: 1.25, op: 0.38, y: 0.011, shape: 'oval' },
    // 两张基底纪念木长椅
    { x: 0.9, z: -2.25, w: 2.15, d: 1.08, op: 0.36, y: 0.011, shape: 'rect', ry: -0.22 },
    { x: 13.8, z: -1.75, w: 2.15, d: 1.08, op: 0.36, y: 0.011, shape: 'rect', ry: -0.42 },
    // 木桥西/东四隅雕灯桥墩
    { x: 4.05, z: -1.24, w: 0.92, d: 0.92, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 4.05, z: 1.24, w: 0.92, d: 0.92, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 10.15, z: -1.24, w: 0.92, d: 0.92, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 10.15, z: 1.24, w: 0.92, d: 0.92, op: 0.38, y: 0.012, shape: 'oval' },
    // 三座连通出口拱门门柱基座（花坊玻璃拱门 / 训练场石柱旗门 / 图书馆哥特拱门）
    { x: -17.8, z: -2.58, w: 1.02, d: 1.02, op: 0.36, y: 0.011, shape: 'oval' },
    { x: -17.8, z: -0.22, w: 1.02, d: 1.02, op: 0.36, y: 0.011, shape: 'oval' },
    { x: -17.85, z: 0.22, w: 1.22, d: 1.22, op: 0.38, y: 0.011, shape: 'rect' },
    { x: -17.85, z: 2.78, w: 1.22, d: 1.22, op: 0.38, y: 0.011, shape: 'rect' },
    { x: 17.9, z: -1.10, w: 1.48, d: 1.48, op: 0.42, y: 0.011, shape: 'rect' },
    { x: 17.9, z: 1.70, w: 1.48, d: 1.48, op: 0.42, y: 0.011, shape: 'rect' },
    // 平地段中景与侧翼树干基座（z >= -6.2）
    { x: -13.4, z: -5.4, w: 2.4, d: 2.4, op: 0.36, y: 0.011, shape: 'oval' },
    { x: -7.2, z: -4.8, w: 2.2, d: 2.2, op: 0.36, y: 0.011, shape: 'oval' },
    { x: 3.4, z: -5.2, w: 2.3, d: 2.3, op: 0.36, y: 0.011, shape: 'oval' },
    { x: 14.8, z: -5.6, w: 2.5, d: 2.5, op: 0.36, y: 0.011, shape: 'oval' },
    { x: -12.6, z: -2.9, w: 2.0, d: 2.0, op: 0.38, y: 0.011, shape: 'oval' },
    { x: 14.2, z: -2.8, w: 2.0, d: 2.0, op: 0.38, y: 0.011, shape: 'oval' },
    { x: -15.6, z: 3.5, w: 1.9, d: 1.9, op: 0.36, y: 0.011, shape: 'oval' },
    { x: 16.5, z: 3.6, w: 2.0, d: 2.0, op: 0.36, y: 0.011, shape: 'oval' },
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
  // 五、每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.7;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 前景银桦、霜枫与霜花枝叶簇随林风柔和摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(safeElapsed, env);
    }

    // 2. 中景白石纪念拱券更新
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 3. 积雪融水反光镜滩天色反射与主角踏水涟漪
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(safeElapsed, env);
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
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 4. 接触阴影随昼夜亮度自然微调，覆雪微光响应暮霞与闪电
    const shadowScale = 0.74 + 0.22 * sunF + 0.08 * duskF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    sharedMats.snowCap.emissiveIntensity = 0.05 + duskF * 0.03 + flash * 0.42;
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
