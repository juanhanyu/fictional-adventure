/**
 * js/world3d/layers/dining/far.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」远景层精修增强（R1 / R7）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 无损探测 dining.js 后墙左右墙段、三扇公爵府极简菱格高窗玻璃及门外平片天幕，精准开透窗并在 dispose() 100% 复原；
 * 2. 补建厚重雪瓷石砌深窗洞内衬、外层哥特石棂与花园门深石过梁内壁，彻底消除单面穿帮；
 * 3. 窗外全弧严格位于 z < BACK_Z - 1.2 (-6.3) 处挂载微弧全景画幅 assets/world3d/backdrops/garden_far.webp，
 *    搭配延伸雪瓷观景露台栏杆、庭院暖金石灯柱、暮色玫瑰绿篱与 GLSL 大气薄雾层，塑造真实户外庭院景深；
 * 4. 沿三扇宴会高窗与玫瑰花园玻璃门斜射入厅的雪瓷冰蓝香槟金体积光尘（H.createSunbeamDustMotes）、窗外轻盈星尘与微雪，
 *    实时响应 dawn / noon / dusk / night / wind / lightning，全程零每帧 GC。
 */

const BACK_WALL_Z = -5.1;

// 与 dining.js 三扇公爵府极简菱格铅条高窗精确对齐（pane: w=2.25, h=5.35, center y=4.45, z=-4.92）
const DINING_WINDOWS = [
  { x: -8.0, y: 4.45, w: 2.25, h: 5.35, theme: 'manor_ice', az: 0.24, side: 'left' },
  { x: -3.7, y: 4.45, w: 2.25, h: 5.35, theme: 'manor_champagne', az: 0.16, side: 'left' },
  { x: 6.9, y: 4.45, w: 2.25, h: 5.35, theme: 'manor_porcelain', az: -0.2, side: 'right' },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -9.5, maxX: 9.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_far';

  // 用于 dispose() 时 100% 无损恢复 dining.js 原始可见性与材质属性
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // =========================================================================
  // 1. 无损探测 dining.js 后墙墙段、三扇高窗玻璃与原门外平片天幕
  // =========================================================================
  const found = {
    leftWall: null,
    rightWall: null,
    gothicPanes: [],
    gardenSkyPlane: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 后墙左右主墙体：BoxGeometry(14.35, 8.4, 0.24)，位于 x = ±8.425, y = 4.2, z = -5.1
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 14.35) < 0.15 &&
        Math.abs((params.height || 0) - 8.4) < 0.15 &&
        Math.abs((params.depth || 0) - 0.24) < 0.08 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.15
      ) {
        if (tmpWorld.x < -1.0) found.leftWall = obj;
        else if (tmpWorld.x > 1.0) found.rightWall = obj;
        return;
      }

      // 三扇公爵府极简菱格高窗玻璃面：createGothicWindow 使用 ShapeGeometry（亦兼容 PlaneGeometry 与命名标签），位于各窗位 y ≈ 4.45, z ≈ -4.965
      const matchesDiningWinPos = DINING_WINDOWS.some(
        (ws) => Math.abs(tmpWorld.x - ws.x) < 0.25 && Math.abs(tmpWorld.y - ws.y) < 0.45
      );
      if (
        obj.name === 'dining_gothic_window_pane' ||
        ((gType === 'ShapeGeometry' || gType === 'PlaneGeometry') &&
          matchesDiningWinPos &&
          obj.material &&
          (obj.material.isMeshStandardMaterial || obj.material.isMeshPhysicalMaterial) &&
          (obj.material.emissiveMap || obj.material.map || obj.material.side === THREE.DoubleSide) &&
          Math.abs(tmpWorld.z - (BACK_WALL_Z + 0.14)) < 0.28)
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      // 门外原有单色渐变天幕平片（PlaneGeometry(8.4, 6.2), z = -8.7），会遮挡右半扇中窗与全景画幅
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 8.4) < 0.2 &&
        Math.abs((params.height || 0) - 6.2) < 0.2 &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uTopCol &&
        obj.material.uniforms.uHorCol
      ) {
        found.gardenSkyPlane = obj;
      }
    });
  }

  // 共享深石窗框内壁与鎏金窗棂材质
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e0d4,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null,
    bumpScale: 0.024,
    roughnessMap: worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null,
    roughness: 0.58,
    metalness: 0.06,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.26,
    metalness: 0.86,
  }));
  const revealDarkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8c3ba,
    roughness: 0.68,
    metalness: 0.06,
  }));

  // 1a. 为后墙左段（开 2 扇高窗：-8.0, -3.7）与右段（开 1 扇高窗：+6.9）无损开孔并保留原锦缎壁纸 UV
  const wallCutDefs = [
    {
      mesh: found.leftWall,
      minX: -15.6,
      width: 14.35,
      windows: DINING_WINDOWS.filter((w) => w.side === 'left'),
    },
    {
      mesh: found.rightWall,
      minX: 1.25,
      width: 14.35,
      windows: DINING_WINDOWS.filter((w) => w.side === 'right'),
    },
  ];

  const revealDepth = 0.56;
  const revealCenterZ = BACK_WALL_Z - 0.14;
  const revealThick = 0.095;

  for (let wIdx = 0; wIdx < wallCutDefs.length; wIdx++) {
    const def = wallCutDefs[wIdx];
    if (!def.mesh) continue;
    hideTemporarily(def.mesh);

    const wallShape = new THREE.Shape();
    wallShape.moveTo(def.minX, 0);
    wallShape.lineTo(def.minX + def.width, 0);
    wallShape.lineTo(def.minX + def.width, 8.4);
    wallShape.lineTo(def.minX, 8.4);
    wallShape.closePath();

    for (let i = 0; i < def.windows.length; i++) {
      const ws = def.windows[i];
      // 孔洞四周精准内缩 0.035m，严密隐藏于窗框石套内侧，任意侧视角度零漏缝
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035; // 1.81m，严格高于护墙腰线(1.775m)
      const y1 = ws.y + ws.h * 0.5 - 0.035; // 7.09m，严格低于顶角檐口与窗帘挂杆(7.55m)

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 补建厚重深石窗洞四壁内衬（消除墙面纸片感）
      const openW = x1 - x0;
      const openH = y1 - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, openH + 0.12, revealDepth));
      const horizGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.18, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.44, (y0 + y1) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.44, (y0 + y1) * 0.5, revealCenterZ);
      const topRev = new THREE.Mesh(horizGeo, revealStoneMat);
      topRev.position.set(ws.x, y1 + revealThick * 0.44, revealCenterZ);
      const botRev = new THREE.Mesh(horizGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.44, revealCenterZ);

      // 窗洞外侧石砌垂棂、鎏金横楣与外部石雕窗台滴水沿（前后双层窗格视差）
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, openH, 0.08)),
        revealStoneMat
      );
      outerMullion.position.set(ws.x, (y0 + y1) * 0.5, BACK_WALL_Z - 0.34);

      const outerTransomHigh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.06, 0.08)),
        revealStoneMat
      );
      outerTransomHigh.position.set(ws.x, y0 + openH * 0.68, BACK_WALL_Z - 0.34);

      const outerTransomMid = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.05, 0.075)),
        revealStoneMat
      );
      outerTransomMid.position.set(ws.x, y0 + openH * 0.34, BACK_WALL_Z - 0.34);

      const goldBarHigh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.02, 0.026, 0.095)),
        revealGoldMat
      );
      goldBarHigh.position.set(ws.x, y0 + openH * 0.68, BACK_WALL_Z - 0.31);

      const outerSill = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.48, 0.16, 0.34)),
        revealDarkStoneMat
      );
      outerSill.position.set(ws.x, y0 - 0.1, BACK_WALL_Z - 0.42);

      group.add(
        leftRev,
        rightRev,
        topRev,
        botRev,
        outerMullion,
        outerTransomHigh,
        outerTransomMid,
        goldBarHigh,
        outerSill
      );
    }

    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 12));
    remapWallUv(wallGeo, def.minX, def.width, 0, 8.4);
    // 复用 dining.js 原锦缎壁纸材质（绝不加入 tracker.mat，避免 dispose 销毁主场景材质）
    const cutWallMesh = new THREE.Mesh(wallGeo, def.mesh.material);
    cutWallMesh.position.set(0, 0, BACK_WALL_Z + 0.12);
    cutWallMesh.receiveShadow = true;
    group.add(cutWallMesh);
  }

  // 后墙背侧外立面石砌遮光衬板（严格使用原孔洞形状 + BackSide，零镜像、杜绝斜向穿帮）
  const backShellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262c3d,
    roughness: 0.9,
    side: THREE.BackSide,
  }));
  for (let wIdx = 0; wIdx < wallCutDefs.length; wIdx++) {
    const def = wallCutDefs[wIdx];
    if (!def.mesh) continue;
    const bs = new THREE.Shape();
    bs.moveTo(def.minX, 0);
    bs.lineTo(def.minX + def.width, 0);
    bs.lineTo(def.minX + def.width, 8.4);
    bs.lineTo(def.minX, 8.4);
    bs.closePath();
    for (let i = 0; i < def.windows.length; i++) {
      const ws = def.windows[i];
      const hole = new THREE.Path();
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035;
      const y1 = ws.y + ws.h * 0.5 - 0.035;
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      bs.holes.push(hole);
    }
    const bsGeo = tracker.geo(new THREE.ShapeGeometry(bs, 8));
    const bsMesh = new THREE.Mesh(bsGeo, backShellMat);
    bsMesh.position.set(0, 0, BACK_WALL_Z - 0.22);
    group.add(bsMesh);
  }

  // 为正中玫瑰花园半圆拱玻璃双开门（springY=3.18, innerR=1.18, outerR=1.43）增补严格贴合半圆拱的深石门洞内衬
  // 彻底移除凸出于石拱外弧顶部的直角矩形横梁与高位竖条，内衬外径严格收敛至 1.30m < 石拱外径 1.43m 且退居壁纸墙面后方
  {
    const springY = 3.18;
    const innerR = 1.18;
    const revealOuterR = 1.30;
    const jambThick = revealOuterR - innerR; // 0.12m
    const jambDepth = 0.50; // z ∈ [-5.54, -5.04]，咬合石拱背面(-5.076)且严格退居壁纸表面(-4.982)后 5.8cm
    const jambZ = BACK_WALL_Z - 0.19; // -5.29

    const doorSideGeo = tracker.geo(new THREE.BoxGeometry(jambThick, springY, jambDepth));
    const dLeft = new THREE.Mesh(doorSideGeo, revealStoneMat);
    dLeft.name = 'dining_garden_arch_reveal_left';
    dLeft.position.set(-(innerR + jambThick * 0.5), springY * 0.5, jambZ);
    const dRight = new THREE.Mesh(doorSideGeo, revealStoneMat);
    dRight.name = 'dining_garden_arch_reveal_right';
    dRight.position.set(innerR + jambThick * 0.5, springY * 0.5, jambZ);

    const archRevealShape = new THREE.Shape();
    archRevealShape.moveTo(-revealOuterR, springY);
    archRevealShape.absarc(0, springY, revealOuterR, Math.PI, 0, true);
    archRevealShape.lineTo(innerR, springY);
    archRevealShape.absarc(0, springY, innerR, 0, Math.PI, false);
    archRevealShape.closePath();
    const dArchHeadGeo = tracker.geo(new THREE.ExtrudeGeometry(archRevealShape, {
      depth: jambDepth,
      bevelEnabled: false,
      curveSegments: 32,
    }));
    const dArchHead = new THREE.Mesh(dArchHeadGeo, revealStoneMat);
    dArchHead.name = 'dining_garden_arch_reveal_top';
    dArchHead.position.set(0, 0, jambZ - jambDepth * 0.5);

    const dThreshold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.64, 0.08, 0.72)),
      revealStoneMat
    );
    dThreshold.name = 'dining_garden_arch_threshold';
    dThreshold.position.set(0, 0.04, BACK_WALL_Z - 0.18);
    group.add(dLeft, dRight, dArchHead, dThreshold);
  }

  // 1b. 对三扇公爵府极简菱格高窗玻璃设置可逆半透（transparent: true, opacity: 0.48, depthWrite: false），
  //     透出窗外 garden_far.webp 玫瑰庭院全景与雪瓷观景露台，dispose() 100% 复原；同时暂隐原门外单色平片天幕
  const seenGlassMats = new Set();
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const pane = found.gothicPanes[i];
    const mat = pane && pane.material;
    if (!mat || seenGlassMats.has(mat)) continue;
    seenGlassMats.add(mat);
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.48;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }
  if (found.gardenSkyPlane) {
    hideTemporarily(found.gardenSkyPlane);
  }

  // 1c. 门外雪瓷露台两侧层次常春藤与玫瑰园绿篱框景（彻底移除粗绿管拱与多面体白球，框出开阔户外庭院视廊）
  const exteriorFoliageClusters = [];
  if (built && built.group) {
    const tmpBloomPos = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type !== 'DodecahedronGeometry') return;
      const r = (obj.geometry.parameters && obj.geometry.parameters.radius) || 0;
      if (Math.abs(r - 0.14) > 0.015) return;
      obj.getWorldPosition(tmpBloomPos);
      if (tmpBloomPos.z < BACK_WALL_Z - 1.2) {
        hideTemporarily(obj);
      }
    });
  }

  const vineTrellisMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262d3a,
    roughness: 0.52,
    metalness: 0.78,
  }));
  const trellisFrameGeo = tracker.geo(new THREE.BoxGeometry(0.84, 2.20, 0.036));
  const trellisPinGeo = tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.16));

  for (const side of [-1, 1]) {
    // 室外垂壁常春藤回退贴实后墙外立面（bsMesh z=-5.32 / 门洞外衬 z=-5.54），配锻铁攀爬架彻底消除 1.82m 悬空！
    const vx = side * 1.62;
    const trellis = new THREE.Mesh(trellisFrameGeo, vineTrellisMat);
    trellis.position.set(vx, 2.65, BACK_WALL_Z - 0.28);
    group.add(trellis);
    [-0.85, 0.85].forEach((dy) => {
      const pin = new THREE.Mesh(trellisPinGeo, vineTrellisMat);
      pin.position.set(vx, 2.65 + dy, BACK_WALL_Z - 0.22);
      group.add(pin);
    });

    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.88,
      height: 2.30,
      depth: 0.28,
      layers: isSoftware ? 4 : 5,
      color: 0xd8efe2,
      swayAmp: 0.026,
      withShadow: false,
      seed: side < 0 ? 71 : 83,
    });
    vine.position.set(vx, 2.65, BACK_WALL_Z - 0.40);
    group.add(vine);
    exteriorFoliageClusters.push(vine);

    const terraceHedge = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 1.55,
      height: 1.18,
      depth: 0.95,
      layers: isSoftware ? 4 : 6,
      color: 0xcbe8d6,
      swayAmp: 0.022,
      withShadow: false,
      seed: side < 0 ? 97 : 107,
    });
    terraceHedge.position.set(side * 2.15, 0.08, BACK_WALL_Z - 2.65);
    group.add(terraceHedge);
    exteriorFoliageClusters.push(terraceHedge);
  }

  // =========================================================================
  // 2. 窗外微弧全景画幅 garden_far.webp（真实户外玫瑰庭院远景，全弧严格 z < BACK_Z - 1.2 = -6.3）
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 48,
    height: 13.8,
    curveRadius: 86,
    fog: true,
    opacity: 1.0,
    tint: 0xf8fbff,
    edgeFade: false,
    emissiveIntensity: 0.42,
    parallax: 0.1,
    segsX: 38,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 5.15, -13.6);
  group.add(backdrop.group);

  // =========================================================================
  // 3. 窗外中远景立体视差层次：延伸雪瓷观景露台、暖金庭院灯柱、手绘层次灌木与霜松剪影
  //    全部构件严格布置于 z ∈ [-9.6, -6.5]（严格 < BACK_Z - 1.2 = -6.3），
  //    且高度控制在 y <= 3.15 以内，让三扇高窗中上段无遮挡尽览远山古堡与暮色宫廷！
  // =========================================================================
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'dining_exterior_terrace_far';
  group.add(exteriorGroup);

  const extMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6edf8,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.marble : null,
    bumpScale: 0.018,
    roughness: 0.46,
    metalness: 0.08,
  }));
  const extGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be67,
    roughness: 0.3,
    metalness: 0.85,
  }));
  const extLampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 0.92,
    roughness: 0.24,
  }));
  const extIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222836,
    roughness: 0.44,
    metalness: 0.82,
  }));

  // 3a. 左右延伸雪瓷观景露台石板与石雕护栏（无缝衔接 dining.js 既有中央 extRail x∈[-2.8,+2.8], z=-7.4）
  const wingSpans = [
    { x0: -12.6, x1: -2.8 },
    { x0: 2.8, x1: 11.8 },
  ];
  const balusterProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.044, 0.14),
    new THREE.Vector2(0.068, 0.36),
    new THREE.Vector2(0.042, 0.64),
    new THREE.Vector2(0.058, 0.78),
    new THREE.Vector2(0.002, 0.8),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterProfile, 8));

  for (let s = 0; s < wingSpans.length; s++) {
    const sp = wingSpans[s];
    const spanW = sp.x1 - sp.x0;
    const midX = (sp.x0 + sp.x1) * 0.5;

    const deck = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.22, 2.2)),
      extMarbleMat
    );
    deck.position.set(midX, -0.08, -6.65);

    const railCoping = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.1, 0.14, 0.24)),
      extMarbleMat
    );
    railCoping.position.set(midX, 0.96, -7.42);

    const railPlinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.1, 0.16, 0.26)),
      extMarbleMat
    );
    railPlinth.position.set(midX, 0.1, -7.42);

    exteriorGroup.add(deck, railCoping, railPlinth);

    for (let bx = sp.x0 + 0.45; bx <= sp.x1 - 0.35; bx += 0.62) {
      const bal = new THREE.Mesh(balusterGeo, extMarbleMat);
      bal.position.set(bx, 0.14, -7.42);
      exteriorGroup.add(bal);
    }
  }

  // 3b. 露台石雕灯柱与暖金宫廷玻璃灯笼（零 PointLight，由自发光与柔辉精灵表达夜色灯火）
  const extLampHalos = [];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.38, 1.18, 0.38));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.1, 0.46));
  const lanternPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.048, 0.68, 8));
  const lanternCageGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.11, 0.36, 6));
  const lanternRoofGeo = tracker.geo(new THREE.ConeGeometry(0.22, 0.2, 6));
  const lanternFinialGeo = tracker.geo(new THREE.SphereGeometry(0.04, 8, 8));

  const terraceLampXs = [-10.2, -6.4, -2.85, 2.85, 5.4, 8.8];
  for (let i = 0; i < terraceLampXs.length; i++) {
    const lx = terraceLampXs[i];
    const lg = new THREE.Group();
    lg.position.set(lx, 0, -7.42);

    const pier = new THREE.Mesh(pierGeo, extMarbleMat);
    pier.position.y = 0.59;
    const cap = new THREE.Mesh(pierCapGeo, extMarbleMat);
    cap.position.y = 1.22;
    const pole = new THREE.Mesh(lanternPoleGeo, extIronMat);
    pole.position.y = 1.58;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.07, 0.015, 6, 12)), extGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.88;
    const cage = new THREE.Mesh(lanternCageGeo, extLampGlassMat);
    cage.position.y = 2.08;
    const roof = new THREE.Mesh(lanternRoofGeo, extIronMat);
    roof.position.y = 2.34;
    const fin = new THREE.Mesh(lanternFinialGeo, extGoldMat);
    fin.position.y = 2.47;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd27a,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 2.1, 0.08);
    halo.scale.set(0.85, 0.85, 1);
    extLampHalos.push({ mat: haloMat, sprite: halo, phase: i * 1.45 });

    lg.add(pier, cap, pole, collar, cage, roof, fin, halo);
    exteriorGroup.add(lg);
  }

  // 3c. 窗外庭院手绘多叶层霜松与银叶霜花灌木（H.createLayeredFoliageCluster，彻底消除球体/纸锥感，高 <= 3.1m）
  const gardenSpots = [
    { x: -9.5, z: -8.6, w: 2.2, h: 1.9, style: 'snowPine', seed: 101 },
    { x: -6.8, z: -8.9, w: 1.9, h: 1.35, style: 'frostBloom', seed: 113 },
    { x: -4.4, z: -8.7, w: 2.1, h: 1.85, style: 'snowPine', seed: 127 },
    { x: -1.9, z: -9.1, w: 1.8, h: 1.25, style: 'frostBloom', seed: 139 },
    { x: 1.9, z: -9.1, w: 1.8, h: 1.25, style: 'frostBloom', seed: 151 },
    { x: 4.5, z: -8.7, w: 2.1, h: 1.85, style: 'snowPine', seed: 163 },
    { x: 7.4, z: -8.9, w: 1.9, h: 1.4, style: 'frostBloom', seed: 179 },
    { x: 9.8, z: -8.6, w: 2.2, h: 1.95, style: 'snowPine', seed: 191 },
  ];
  for (let i = 0; i < gardenSpots.length; i++) {
    const sp = gardenSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: sp.style,
      width: sp.w,
      height: sp.h,
      depth: 1.45,
      layers: isSoftware ? 5 : 7,
      color: sp.style === 'frostBloom' ? 0xe8f3ff : 0xd0e3ef,
      swayAmp: 0.036,
      withShadow: false,
      seed: sp.seed,
    });
    cluster.position.set(sp.x, 0.08, sp.z);
    exteriorGroup.add(cluster);
    exteriorFoliageClusters.push(cluster);
  }

  // 3d. 窗外暮金/深蓝柔雾大气过渡幕（z = -6.45，严格 < BACK_Z - 1.2）
  const extAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uLowCol: { value: new THREE.Color(0xffbe7c) },
      uHighCol: { value: new THREE.Color(0x2d4a8a) },
      uOpacity: { value: 0.16 },
      uLightning: { value: 0.0 },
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
      uniform vec3 uLowCol;
      uniform vec3 uHighCol;
      uniform float uOpacity;
      uniform float uLightning;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float drift = noise(vec2(vUv.x * 5.2 + uTime * 0.07, vUv.y * 3.1));
        vec3 col = mix(uLowCol, uHighCol, smoothstep(0.12, 0.85, vUv.y));
        float band = smoothstep(0.98, 0.08, vUv.y) * (0.62 + 0.38 * drift);
        float alpha = band * uOpacity;
        if (uLightning > 0.01) {
          col += vec3(0.84, 0.92, 1.0) * uLightning * 0.65;
          alpha = min(0.88, alpha + uLightning * 0.24);
        }
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extAtmosphereMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(34, 12.2)),
    extAtmosphereMat
  );
  extAtmosphereMesh.position.set(0, 4.9, -6.45);
  group.add(extAtmosphereMesh);

  // =========================================================================
  // 4. R7 沿宴会高窗斜射入厅的体积光尘（H.createSunbeamDustMotes）+ 窗外星尘微雪 + 窗框折射柔辉
  // =========================================================================
  const moteHandles = [];
  const densityScale = isSoftware ? 0.66 : 1.0;

  // 4a. 三扇公爵府极简菱格高窗斜射入厅的雪瓷白/冰晶蓝/香槟金体积光尘束
  for (let i = 0; i < DINING_WINDOWS.length; i++) {
    const ws = DINING_WINDOWS[i];
    const palette = ws.theme === 'manor_champagne'
      ? [0xf8fbff, 0xf3dfad, 0xd8eeff, 0xffeec4]
      : ws.theme === 'manor_porcelain'
        ? [0xf4f9ff, 0xc7e6ff, 0xf1dca8, 0xa8d5ff]
        : [0xeff7ff, 0xbae6fd, 0xf5e2b5, 0xdbeafe];

    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(34 * densityScale),
      width: ws.w * 0.95,
      height: 4.8,
      depth: 2.8,
      colors: palette,
      size: 13,
      opacity: 0.32,
      speed: 0.24,
      seed: 411 + i * 37,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.65,
      ws.y - 1.45,
      -2.35
    );
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.32, kind: 'interior' });
  }

  // 4b. 正中玫瑰花园玻璃门斜洒入厅的雪瓷冰蓝与香槟金柔润光尘
  const gardenDoorMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(28 * densityScale),
    width: 2.2,
    height: 3.4,
    depth: 2.4,
    colors: [0xf4f9ff, 0xbae6fd, 0xf3dfad, 0xfff8e6],
    size: 12,
    opacity: 0.28,
    speed: 0.20,
    seed: 619,
  });
  gardenDoorMotes.group.position.set(0, 2.15, -2.75);
  gardenDoorMotes.group.rotation.set(0.32, 0, 0);
  group.add(gardenDoorMotes.group);
  moteHandles.push({ handle: gardenDoorMotes, baseOpacity: 0.28, kind: 'interior' });

  // 4c. 窗外庭院星芒流光层（H.createSunbeamDustMotes，位于 z = -8.4，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(64 * densityScale),
    width: 28,
    height: 8.6,
    depth: 3.2,
    colors: [0xffe7a3, 0xbae6fd, 0xfff5d6, 0x93c5fd],
    size: 16,
    opacity: 0.38,
    speed: 0.18,
    seed: 827,
  });
  extStarMotes.group.position.set(0, 4.8, -8.4);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.38, kind: 'exterior' });

  // 4d. 窗外轻盈漂浮雪尘/花萤（池化 TypedArray，零每帧 GC，z ∈ [-6.6, -9.6]）
  const driftCount = Math.round(110 * densityScale);
  const driftPos = new Float32Array(driftCount * 3);
  const driftVel = new Float32Array(driftCount * 3);
  const driftPhase = new Float32Array(driftCount);
  let rngState = 27481;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < driftCount; i++) {
    const i3 = i * 3;
    driftPos[i3] = (nextRand() - 0.5) * 28;
    driftPos[i3 + 1] = 0.25 + nextRand() * 9.2;
    driftPos[i3 + 2] = -6.6 - nextRand() * 3.0;
    driftVel[i3] = -0.18 - nextRand() * 0.24;
    driftVel[i3 + 1] = -0.34 - nextRand() * 0.42;
    driftVel[i3 + 2] = (nextRand() - 0.5) * 0.06;
    driftPhase[i] = nextRand() * Math.PI * 2;
  }
  const driftGeo = tracker.geo(new THREE.BufferGeometry());
  driftGeo.setAttribute('position', new THREE.BufferAttribute(driftPos, 3));
  const driftMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff0d4,
    size: 0.22,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const driftPoints = new THREE.Points(driftGeo, driftMat);
  group.add(driftPoints);

  // =========================================================================
  // 5. 零 GC 预分配颜色 Scratch 与实时昼夜天气响应
  // =========================================================================
  const colMistLowDay = new THREE.Color(0xfff1dc);
  const colMistLowDusk = new THREE.Color(0xffb878);
  const colMistLowNight = new THREE.Color(0x2c4b85);

  const colMistHighDay = new THREE.Color(0x93c5fd);
  const colMistHighDusk = new THREE.Color(0x4b4a8c);
  const colMistHighNight = new THREE.Color(0x13224a);

  const colDriftDay = new THREE.Color(0xfff7e2);
  const colDriftDusk = new THREE.Color(0xffd9a0);
  const colDriftNight = new THREE.Color(0xcde8ff);

  const colWinDay = new THREE.Color(0xfff4d8);
  const colWinDusk = new THREE.Color(0xffc98e);
  const colWinNight = new THREE.Color(0x8bc5ff);

  const colBackdropEmissiveDay = new THREE.Color(0xfff6e5);
  const colBackdropEmissiveDusk = new THREE.Color(0xffd6a5);
  const colBackdropEmissiveNight = new THREE.Color(0x88b2f8);

  const tmpLow = new THREE.Color();
  const tmpHigh = new THREE.Color();
  const tmpWin = new THREE.Color();
  const tmpEm = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新微弧全景画幅视差与昼夜/闪电自发光氛围
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -9.5, camMeta.maxX ?? 9.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpEm.copy(colBackdropEmissiveDay);
      if (dusk > 0.01) tmpEm.lerp(colBackdropEmissiveDusk, dusk * 0.78);
      if (night > 0.01) tmpEm.lerp(colBackdropEmissiveNight, night * 0.85);
      backdrop.material.emissive.copy(tmpEm);
      backdrop.material.emissiveIntensity =
        0.36 + sun * 0.2 + dusk * 0.16 + night * 0.12 + lightning * 0.42;
    }

    // 5c. 窗外暮金/深蓝柔雾薄幕
    tmpLow.copy(colMistLowDay);
    tmpHigh.copy(colMistHighDay);
    if (dusk > 0.01) {
      tmpLow.lerp(colMistLowDusk, dusk * 0.82);
      tmpHigh.lerp(colMistHighDusk, dusk * 0.76);
    }
    if (night > 0.01) {
      tmpLow.lerp(colMistLowNight, night * 0.88);
      tmpHigh.lerp(colMistHighNight, night * 0.9);
    }
    extAtmosphereMat.uniforms.uTime.value = elapsed;
    extAtmosphereMat.uniforms.uLowCol.value.copy(tmpLow);
    extAtmosphereMat.uniforms.uHighCol.value.copy(tmpHigh);
    extAtmosphereMat.uniforms.uOpacity.value =
      0.09 + (e.fogDensity || 0) * 0.2 + dusk * 0.07 + night * 0.08;
    extAtmosphereMat.uniforms.uLightning.value = lightning;

    // 5d. 窗外露台暖金灯柱随夜色亮起并柔和微颤（严控自发光 <= 1.15 防过曝烧白）
    const lampLevel = 0.34 + dusk * 0.42 + night * 0.58;
    extLampGlassMat.emissiveIntensity = Math.min(1.12, 0.58 + lampLevel * 0.52);
    for (let i = 0; i < extLampHalos.length; i++) {
      const lh = extLampHalos[i];
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.4 + lh.phase);
      lh.mat.opacity = Math.min(0.24, lampLevel * 0.22 * flk);
      const sc = 0.78 + 0.12 * flk + night * 0.1;
      lh.sprite.scale.set(sc, sc, 1);
    }

    // 5e. 室内外体积光尘束更新
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          const extMult = 0.68 + dusk * 0.34 + night * 0.46 + sun * 0.14;
          uOp.value = Math.min(0.94, item.baseOpacity * extMult);
        } else {
          const intMult = 0.72 + sun * 0.28 + dusk * 0.36 + night * 0.18 + lightning * 0.32;
          uOp.value = Math.min(0.95, item.baseOpacity * intMult);
        }
      }
    }

    // 5f. 窗外轻盈漂浮雪尘/星芒更新（零每帧分配）
    tmpLow.copy(colDriftDay);
    if (dusk > 0.01) tmpLow.lerp(colDriftDusk, dusk * 0.68);
    if (night > 0.01) tmpLow.lerp(colDriftNight, night * 0.8);
    driftMat.color.copy(tmpLow);
    driftMat.opacity = Math.min(0.86, 0.44 + dusk * 0.22 + night * 0.28);

    const posAttr = driftGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.25;
    for (let i = 0; i < driftCount; i++) {
      const i3 = i * 3;
      const ph = driftPhase[i];
      let x = arr[i3] + (driftVel[i3] * gust + Math.sin(elapsed * 0.88 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + driftVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (driftVel[i3 + 2] + Math.cos(elapsed * 0.62 + ph) * 0.06) * safeDt;

      if (y < 0.15) y = 9.45;
      else if (y > 9.6) y = 0.2;
      if (x < -14.2) x = 14.2;
      else if (x > 14.2) x = -14.2;
      if (z < -9.7) z = -6.6;
      else if (z > -6.55) z = -9.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5g. 窗外常春藤蔓与霜松霜花灌木随风微摆
    for (let i = 0; i < exteriorFoliageClusters.length; i++) {
      exteriorFoliageClusters[i].update(elapsed + i * 0.55, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
