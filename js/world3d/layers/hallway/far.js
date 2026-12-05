/**
 * js/world3d/layers/hallway/far.js
 * Step B 远景层专精增强 — 公爵府 · 祖先画廊长廊（hallway）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 后墙 5 扇哥特高窗与露台/中庭双法式拱门实景透窗开孔 + 深石窗框内壁（dispose 完整复原）
 * 2. 长廊后墙外侧（全弧严格 z < backWallZ - 1.2）微弧全景画幅 hallway_far.webp + 窗外露台雪瓷栏杆与冷雾远景层次
 * 3. 沿 5 扇哥特高窗及双拱门斜射入廊的多层冰蓝/暖金体积光尘（H.createSunbeamDustMotes）+ 窗外漂雪/星尘微光 + 深廊余光
 * 4. 实时响应昼夜（dawn/dusk/night）、闪电、风速、相机视差及 hallway.js「火夜记忆回响」双形态无缝切换
 */

const BACK_WALL_Z = -3.56;

// 与 hallway.js 中 5 扇哥特彩绘高窗完全对齐的精确规格
const GOTHIC_WINDOWS = [
  { x: -18.2, y: 6.7, w: 2.4, h: 3.2, theme: 'frost', az: 0.18 },
  { x: -8.6, y: 6.7, w: 2.5, h: 3.2, theme: 'cobalt', az: 0.12 },
  { x: 1.4, y: 7.15, w: 2.95, h: 3.1, theme: 'cobalt', az: 0.0 },
  { x: 11.4, y: 6.7, w: 2.5, h: 3.2, theme: 'crimson', az: -0.14 },
  { x: 19.6, y: 6.7, w: 2.35, h: 3.2, theme: 'frost', az: -0.2 },
];

// 与 hallway.js 中露台法式门(-3.6)与中庭花园大拱门(1.4)严格内缩防漏缝的拱门净口规格
const LOWER_ARCH_OPENINGS = [
  { id: 'balcony', cx: -3.6, halfW: 1.02, springY: 3.25, radius: 1.02, clipTopY: 4.32 },
  { id: 'garden', cx: 1.4, halfW: 1.3, springY: 3.55, radius: 1.3, clipTopY: 4.45 },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx;
  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -17.5, maxX: 17.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_far';

  // 用于 dispose() 时 100% 无损恢复 hallway.js 原始可见性与材质属性
  const restorers = [];

  // ---------------------------------------------------------------------------
  // 1. 探测 hallway.js 既有后墙、高窗玻璃与双拱门景深面，执行无损实景透窗改造
  // ---------------------------------------------------------------------------
  const found = {
    backClerestory: null,
    backDamask: null,
    backWainscot: null,
    baseboard: null,
    chairRail: null,
    chairGold: null,
    gothicPanes: [],
    vistaPlanes: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (gType === 'BoxGeometry' && Math.abs((params.width || 0) - 53.4) < 0.15) {
        const h = params.height || 0;
        if (Math.abs(h - 5.1) < 0.08 && Math.abs(tmpWorld.y - 7.15) < 0.1) {
          found.backClerestory = obj;
        } else if (Math.abs(h - 2.95) < 0.08 && Math.abs(tmpWorld.y - 3.125) < 0.1) {
          found.backDamask = obj;
        } else if (Math.abs(h - 1.65) < 0.08 && Math.abs(tmpWorld.y - 0.825) < 0.1) {
          found.backWainscot = obj;
        } else if (Math.abs(h - 0.32) < 0.04 && Math.abs(tmpWorld.y - 0.16) < 0.06) {
          found.baseboard = obj;
        } else if (Math.abs(h - 0.16) < 0.04 && Math.abs(tmpWorld.y - 1.68) < 0.06) {
          found.chairRail = obj;
        } else if (Math.abs(h - 0.045) < 0.02 && Math.abs(tmpWorld.y - 1.77) < 0.06) {
          found.chairGold = obj;
        }
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        tmpWorld.y > 5.0 &&
        Math.abs(tmpWorld.z - (-3.32)) < 0.25
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uFireMix
      ) {
        found.vistaPlanes.push(obj);
      }
    });
  }

  // 共享深石窗框内壁与冷调建筑石材材质（由 tracker 托管）
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4dfee,
    roughness: 0.58,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealTrimGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be67,
    roughness: 0.3,
    metalness: 0.84,
  }));
  const archGlassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.12,
    roughness: 0.1,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  }));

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

  // 1a. 高窗层后墙精准开孔（保留原石墙材质与 1:1 无缝 UV 平铺，5 扇高窗全开透窗）
  if (found.backClerestory) {
    hideTemporarily(found.backClerestory);

    const wallMinX = -26.7;
    const wallWidth = 53.4;
    const wallMinY = 4.6;
    const wallHeight = 5.1;

    const clereShape = new THREE.Shape();
    clereShape.moveTo(wallMinX, wallMinY);
    clereShape.lineTo(wallMinX + wallWidth, wallMinY);
    clereShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    clereShape.lineTo(wallMinX, wallMinY + wallHeight);
    clereShape.closePath();

    const revealDepth = 0.48;
    const revealCenterZ = BACK_WALL_Z - 0.04;
    const revealThick = 0.08;

    for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
      const ws = GOTHIC_WINDOWS[i];
      // 内缩 0.035m 确保孔洞边缘完全藏于哥特石框后，零侧视漏缝
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035;
      const y1 = ws.y + ws.h * 0.5 - 0.03;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      clereShape.holes.push(hole);

      // 四周厚重石砌深窗洞内衬（避免从侧角看出单面纸片感）
      const openW = x1 - x0;
      const openH = y1 - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, openH + 0.08, revealDepth));
      const topGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.16, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const topRev = new THREE.Mesh(topGeo, revealStoneMat);
      topRev.position.set(ws.x, y1 + revealThick * 0.45, revealCenterZ);
      const botRev = new THREE.Mesh(topGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.45, revealCenterZ);

      // 窗洞深处哥特尖拱石格细棂（增加前后窗格双层视差层次）
      const outerBarV = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.055, openH, 0.07)),
        revealStoneMat
      );
      outerBarV.position.set(ws.x, (y0 + y1) * 0.5, BACK_WALL_Z - 0.22);
      const outerBarH = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.07)),
        revealStoneMat
      );
      outerBarH.position.set(ws.x, y0 + openH * 0.56, BACK_WALL_Z - 0.22);
      const goldTransom = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.04, 0.028, 0.08)),
        revealTrimGoldMat
      );
      goldTransom.position.set(ws.x, y0 + openH * 0.56, BACK_WALL_Z - 0.19);

      group.add(leftRev, rightRev, topRev, botRev, outerBarV, outerBarH, goldTransom);
    }

    const clereGeo = tracker.geo(new THREE.ShapeGeometry(clereShape, 12));
    remapWallUv(clereGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    // 复用原墙体材质（不交由 tracker.mat 托管，防止提前销毁 hallway.js 材质）
    const clereMesh = new THREE.Mesh(clereGeo, found.backClerestory.material);
    clereMesh.position.set(0, 0, -3.39);
    group.add(clereMesh);
  }

  // 1b. 将 5 扇哥特彩绘高窗玻璃改为半透琉璃质感，既留存钴蓝/霜白彩窗韵味又清晰透出窗外雪山玫瑰园全景
  const translucentGlassMats = [];
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const mat = found.gothicPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.34;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentGlassMats.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // 1c. 低层露台法式门(-3.6)与中庭花园大拱门(1.4)同步开拱透视外景，消除原护墙板腰线横穿玻璃门瑕疵
  const canOpenLowerArches = !!(found.backDamask && found.backWainscot);
  if (canOpenLowerArches) {
    hideTemporarily(found.backWainscot);
    hideTemporarily(found.backDamask);
    hideTemporarily(found.baseboard);
    hideTemporarily(found.chairRail);
    hideTemporarily(found.chairGold);

    for (let i = 0; i < found.vistaPlanes.length; i++) {
      hideTemporarily(found.vistaPlanes[i]);
    }

    // 下层护墙板 / 踢脚线 / 护墙压条 / 金边条分为 3 段实心箱体（避开 [-4.62,-2.58] 与 [0.10,2.70]）
    const lowerSpans = [
      { x0: -26.7, x1: -4.62 },
      { x0: -2.58, x1: 0.1 },
      { x0: 2.7, x1: 26.7 },
    ];
    const barDefs = [
      { src: found.backWainscot, h: 1.65, d: 0.36, y: 0.825, z: -3.55, recvShadow: true },
      { src: found.baseboard, h: 0.32, d: 0.44, y: 0.16, z: -3.5, recvShadow: false },
      { src: found.chairRail, h: 0.16, d: 0.46, y: 1.68, z: -3.48, recvShadow: false },
      { src: found.chairGold, h: 0.045, d: 0.48, y: 1.77, z: -3.47, recvShadow: false },
    ];
    for (let b = 0; b < barDefs.length; b++) {
      const def = barDefs[b];
      if (!def.src) continue;
      for (let s = 0; s < lowerSpans.length; s++) {
        const sp = lowerSpans[s];
        const segW = sp.x1 - sp.x0;
        const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, def.h, def.d)), def.src.material);
        m.position.set((sp.x0 + sp.x1) * 0.5, def.y, def.z);
        if (def.recvShadow) m.receiveShadow = true;
        group.add(m);
      }
    }

    // 中层锦缎墙面（y: 1.65 -> 4.60）单轮廓精确绕开露台与花园双拱门
    const bal = LOWER_ARCH_OPENINGS[0];
    const gar = LOWER_ARCH_OPENINGS[1];
    const garClipAng = Math.asin((gar.clipTopY - gar.springY) / gar.radius);
    const garTopDx = gar.radius * Math.cos(garClipAng);

    const damaskShape = new THREE.Shape();
    damaskShape.moveTo(-26.7, 1.65);
    damaskShape.lineTo(bal.cx - bal.halfW, 1.65);
    damaskShape.lineTo(bal.cx - bal.halfW, bal.springY);
    damaskShape.absarc(bal.cx, bal.springY, bal.radius, Math.PI, 0, true);
    damaskShape.lineTo(bal.cx + bal.halfW, 1.65);
    damaskShape.lineTo(gar.cx - gar.halfW, 1.65);
    damaskShape.lineTo(gar.cx - gar.halfW, gar.springY);
    damaskShape.absarc(gar.cx, gar.springY, gar.radius, Math.PI, Math.PI - garClipAng, true);
    damaskShape.lineTo(gar.cx + garTopDx, gar.clipTopY);
    damaskShape.absarc(gar.cx, gar.springY, gar.radius, garClipAng, 0, true);
    damaskShape.lineTo(gar.cx + gar.halfW, 1.65);
    damaskShape.lineTo(26.7, 1.65);
    damaskShape.lineTo(26.7, 4.6);
    damaskShape.lineTo(-26.7, 4.6);
    damaskShape.closePath();

    const damaskGeo = tracker.geo(new THREE.ShapeGeometry(damaskShape, 20));
    remapWallUv(damaskGeo, -26.7, 53.4, 1.65, 2.95);
    const damaskMesh = new THREE.Mesh(damaskGeo, found.backDamask.material);
    damaskMesh.position.set(0, 0, -3.41);
    damaskMesh.receiveShadow = true;
    group.add(damaskMesh);

    // 为两座拱门补建深石拱券内衬与轻透冷白琉璃反光薄层
    const archDepth = 0.48;
    const archZ = BACK_WALL_Z - 0.04;
    for (let i = 0; i < LOWER_ARCH_OPENINGS.length; i++) {
      const op = LOWER_ARCH_OPENINGS[i];
      const jambGeo = tracker.geo(new THREE.BoxGeometry(0.1, op.springY, archDepth));
      const jL = new THREE.Mesh(jambGeo, revealStoneMat);
      jL.position.set(op.cx - op.halfW - 0.04, op.springY * 0.5, archZ);
      const jR = new THREE.Mesh(jambGeo, revealStoneMat);
      jR.position.set(op.cx + op.halfW + 0.04, op.springY * 0.5, archZ);

      // 上半圆拱券筒壁（rotateX(-PI/2) 使弧顶严格朝向 +Y，沿 Z 轴覆盖厚墙）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(op.radius, op.radius, archDepth, 20, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(op.cx, op.springY, archZ);

      // 拱门内极轻清透冰白玻璃薄膜，让法式铁艺窗格更有玻璃质感且丝毫不挡后方 3D 远景
      const glassPane = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(op.halfW * 2.0, op.clipTopY - 0.08)),
        archGlassSheenMat
      );
      glassPane.position.set(op.cx, (op.clipTopY + 0.08) * 0.5, -3.38);

      group.add(jL, jR, soffit, glassPane);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外远景全景画幅（严格布置于 z < backWallZ - 1.2，微弧包裹全长廊零缝隙）
  // ---------------------------------------------------------------------------
  // 几何校核：width=74, curveRadius=122 => thetaMax=0.3033 rad =>
  // 弧端前凸 deltaZ = (1 - cos(0.3033)) * 122 = 5.56m；中心放 z = -11.4 =>
  // 弧端最前处 z = -5.84 < BACK_WALL_Z - 1.2 (-4.76)，全幅零穿墙、零漏边。
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/hallway_far.webp',
    fallbackType: 'manor',
    width: 74,
    height: 18.5,
    curveRadius: 122,
    fog: true,
    opacity: 1.0,
    tint: 0xf4f8ff,
    edgeFade: false,
    emissiveIntensity: 0.52,
    parallax: 0.11,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  // R9 构图校核：height=18.5, y=5.15 => y∈[-4.10,+14.40]，确保 5 扇哥特高窗黄金露头雪山主峰与暮蓝云霞，双拱门透出庭院花阶与远山湖畔
  backdrop.group.position.set(0, 5.15, -11.4);
  group.add(backdrop.group);

  // 2b. 窗外中远景景深构件：雪瓷观景露台栏杆与霜雪玫瑰园暗影轮廓（z = -5.8 ~ -8.4，严格 < -4.76）
  // 赋予左右漫游时清晰的多层 HD-2D 真实立体视差，且高度严格低于高窗底沿（y <= 3.6），绝不遮挡高窗山谷全景
  const exteriorGardenGroup = new THREE.Group();
  exteriorGardenGroup.name = 'hallway_exterior_terrace_far';

  const extMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f6,
    roughness: 0.55,
    metalness: 0.06,
  }));
  const extLampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe8a3,
  }));

  // 窗外雪瓷石砌露台基座与栏杆（位于露台与中庭拱门外侧 z = -5.65，严格满足 maxZ <= -4.80 < BACK_WALL_Z - 1.2）
  const terraceFloor = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(24.0, 0.24, 1.7)),
    extMarbleMat
  );
  terraceFloor.position.set(-1.0, -0.06, -5.65);
  const railTop = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(23.6, 0.12, 0.2)),
    extMarbleMat
  );
  railTop.position.set(-1.0, 1.06, -6.1);
  const railBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(23.6, 0.18, 0.24)),
    extMarbleMat
  );
  railBase.position.set(-1.0, 0.16, -6.1);
  exteriorGardenGroup.add(terraceFloor, railTop, railBase);

  const balusterGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.058, 0.82, 7));
  for (let bx = -11.4; bx <= 9.6; bx += 0.68) {
    const balMesh = new THREE.Mesh(balusterGeo, extMarbleMat);
    balMesh.position.set(bx, 0.62, -6.1);
    exteriorGardenGroup.add(balMesh);
  }

  // 露台石柱与柔和暖金庭院灯球（营造窗外冷蓝雪景中的暖金远灯点缀）
  const extLampHalos = [];
  const postXs = [-7.8, -4.9, -2.3, -0.2, 3.0, 6.2];
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.32, 1.24, 0.32));
  const lampOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 1));
  for (let i = 0; i < postXs.length; i++) {
    const px = postXs[i];
    const post = new THREE.Mesh(postGeo, extMarbleMat);
    post.position.set(px, 0.66, -6.1);
    const orb = new THREE.Mesh(lampOrbGeo, extLampCoreMat);
    orb.position.set(px, 1.42, -6.1);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffdf94,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(px, 1.44, -6.05);
    halo.scale.set(1.75, 1.75, 1);
    extLampHalos.push(haloMat);
    exteriorGardenGroup.add(post, orb, halo);
  }

  // 露台外侧高精霜雪银叶庭院与雪松剪影（z = -6.8 ~ -8.4，严避双拱门中央视野让远山雪峰黄金露头）
  const swayingExteriorBoughs = [];
  const gardenSpots = [
    { x: -6.4, z: -7.5, s: 1.02, tree: true, style: 'frostBloom' },
    { x: -3.6, z: -7.9, s: 0.78, tree: false, style: 'frostBloom' },
    { x: -0.9, z: -7.6, s: 0.96, tree: true, style: 'ivy' },
    { x: 1.4, z: -8.1, s: 0.82, tree: false, style: 'frostBloom' },
    { x: 4.3, z: -7.5, s: 1.05, tree: true, style: 'frostBloom' },
    { x: 7.4, z: -7.8, s: 0.95, tree: true, style: 'ivy' },
  ];
  if (typeof H.createLayeredFoliageCluster === 'function') {
    for (let i = 0; i < gardenSpots.length; i++) {
      const sp = gardenSpots[i];
      const bush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: sp.style,
        width: 1.85 * sp.s,
        height: 1.15 * sp.s,
        depth: 1.35 * sp.s,
        layers: isSoftware ? 4 : 6,
        color: sp.style === 'ivy' ? 0xc2e2e8 : 0xeaf4ff,
        swayAmp: 0.028,
        withShadow: false,
        seed: 751 + i * 19,
      });
      bush.position.set(sp.x, 0.08, sp.z);
      exteriorGardenGroup.add(bush);
      swayingExteriorBoughs.push({ handle: bush, phase: i * 0.95, scale: 0.62 });

      // 两侧远端雪松（仅置于拱门外侧，高度 <= 3.15 绝不遮挡上层高窗与中央远山主峰）
      if (sp.tree) {
        const pine = H.createLayeredFoliageCluster(tracker, {
          variant: 'canopy',
          style: 'snowPine',
          width: 1.55 * sp.s,
          height: 2.55 * sp.s,
          depth: 1.45 * sp.s,
          layers: isSoftware ? 5 : 7,
          color: 0xdcebf8,
          swayAmp: 0.024,
          withShadow: false,
          seed: 797 + i * 23,
        });
        pine.position.set(sp.x + 0.45, 1.38 * sp.s, sp.z - 0.65);
        exteriorGardenGroup.add(pine);
        swayingExteriorBoughs.push({ handle: pine, phase: i * 1.25 + 0.5, scale: 0.55 });
      }
    }

    // R7 增补：窗外露台随风轻摆的银叶霜花垂蔓与栏边低丛（霜白/银叶/紫藤冰蓝配调，严格位于 z = -5.42 ~ -6.38）
    const extBoughSpecs = [
      { x: -4.95, y: 3.68, z: -5.46, variant: 'vine', style: 'wisteria', w: 1.05, h: 2.05, d: 0.38, layers: 5, color: 0xdceeff, swayAmp: 0.048, seed: 811 },
      { x: -2.25, y: 3.62, z: -5.52, variant: 'vine', style: 'frostBloom', w: 1.02, h: 1.98, d: 0.38, layers: 5, color: 0xe6f2ff, swayAmp: 0.046, seed: 823 },
      { x: -0.15, y: 3.82, z: -5.44, variant: 'vine', style: 'frostBloom', w: 1.12, h: 2.18, d: 0.40, layers: 5, color: 0xeaf4ff, swayAmp: 0.05, seed: 839 },
      { x: 2.95, y: 3.82, z: -5.44, variant: 'vine', style: 'ivy', w: 1.12, h: 2.15, d: 0.40, layers: 5, color: 0xc8e4ec, swayAmp: 0.05, seed: 853 },
      { x: -4.55, y: 0.72, z: -6.32, variant: 'flowerbed', style: 'frostBloom', w: 1.25, h: 0.85, d: 0.85, layers: 5, color: 0xe8f4ff, swayAmp: 0.034, seed: 863 },
      { x: 0.35, y: 0.74, z: -6.36, variant: 'flowerbed', style: 'frostBloom', w: 1.32, h: 0.88, d: 0.88, layers: 5, color: 0xf0f8ff, swayAmp: 0.036, seed: 877 },
      { x: 2.55, y: 0.74, z: -6.36, variant: 'flowerbed', style: 'wisteria', w: 1.28, h: 0.86, d: 0.86, layers: 5, color: 0xdfe9ff, swayAmp: 0.036, seed: 887 },
    ];
    for (let i = 0; i < extBoughSpecs.length; i++) {
      const bs = extBoughSpecs[i];
      const cluster = H.createLayeredFoliageCluster(tracker, {
        variant: bs.variant,
        style: bs.style,
        width: bs.w,
        height: bs.h,
        depth: bs.d,
        layers: isSoftware ? Math.max(3, bs.layers - 1) : bs.layers,
        color: bs.color,
        swayAmp: bs.swayAmp,
        withShadow: false,
        seed: bs.seed,
      });
      cluster.position.set(bs.x, bs.y, bs.z);
      exteriorGardenGroup.add(cluster);
      swayingExteriorBoughs.push({
        handle: cluster,
        phase: i * 1.13 + 0.4,
        scale: bs.variant === 'vine' ? 1.0 : 0.72,
      });
    }
  }
  group.add(exteriorGardenGroup);

  // 2c. 窗外暮蓝薄雾 / 火夜烈焰远景过渡光幕（位于 z = -5.15，严格 < backWallZ - 1.2）
  // 日常呈现清透冰蓝远景大气薄雾，切换「火夜记忆回响」时丝滑涌现摇曳猩红火海，取代生硬切换
  const exteriorAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x93c5fd) },
      uMistOpacity: { value: 0.14 },
      uFireMix: { value: 0.0 },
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
      uniform vec3 uMistColor;
      uniform float uMistOpacity;
      uniform float uFireMix;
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
        // 窗外清冷大气薄雾波纹（底部与高窗中段微润）
        float drift = noise(vec2(vUv.x * 5.0 + uTime * 0.08, vUv.y * 2.8));
        float mistBand = smoothstep(0.95, 0.12, vUv.y) * (0.65 + 0.35 * drift);
        vec3 col = uMistColor;
        float alpha = mistBand * uMistOpacity;

        // 火夜回响烈焰火幕叠加（平滑过渡，零跳变）
        if (uFireMix > 0.005) {
          float n1 = noise(vec2(vUv.x * 11.0, vUv.y * 5.0 - uTime * 1.55));
          float n2 = noise(vec2(vUv.x * 21.0 + 3.7, vUv.y * 9.0 - uTime * 2.65));
          float flame = n1 * 0.64 + n2 * 0.36;
          float hFade = smoothstep(1.02, 0.08, vUv.y);
          vec3 fireCol = mix(
            vec3(0.45, 0.06, 0.04),
            vec3(0.98, 0.28, 0.06),
            clamp(flame * hFade * 1.55, 0.0, 1.0)
          );
          fireCol += vec3(1.0, 0.72, 0.22) * smoothstep(0.56, 0.9, flame * hFade);
          col = mix(col, fireCol, uFireMix);
          alpha = mix(alpha, clamp(0.32 + flame * hFade * 0.66, 0.0, 0.92), uFireMix);
        }

        if (uLightning > 0.01) {
          col += vec3(0.82, 0.92, 1.0) * uLightning * 0.65;
          alpha = min(0.95, alpha + uLightning * 0.22);
        }

        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const exteriorAtmospherePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(54, 14.5)),
    exteriorAtmosphereMat
  );
  exteriorAtmospherePlane.position.set(0, 5.2, -5.15);
  group.add(exteriorAtmospherePlane);

  // ---------------------------------------------------------------------------
  // 3. 远景体积窗光尘（H.createSunbeamDustMotes）、窗外漂雪星尘与深廊余光
  // ---------------------------------------------------------------------------
  const moteHandles = [];
  const moteDensityScale = isSoftware ? 0.68 : 1.0;

  // 3a. 沿 5 扇哥特高窗斜射走廊的多层冰蓝/暖金体积光尘束
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const colors = ws.theme === 'crimson'
      ? [0xffdf99, 0xfff5db, 0xffc794, 0xbae6fd]
      : ws.theme === 'frost'
        ? [0xbae6fd, 0xe0f2fe, 0xffe9a8, 0x7dd3fc]
        : [0xffe9a8, 0xfff8e6, 0x93c5fd, 0xbae6fd];

    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 2 ? 56 : 42) * moteDensityScale),
      width: ws.w * 1.15,
      height: 5.4,
      depth: 2.8,
      colors,
      size: i === 2 ? 23 : 20,
      opacity: 0.66,
      speed: 0.28,
      seed: 301 + i * 29,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.55,
      ws.y - 2.15,
      -1.2
    );
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.66, kind: 'interior' });
  }

  // 3b. 露台与中庭双法式拱门向廊内斜洒的冰白/淡金柔光光尘
  const lowerBeamSpecs = [
    { x: -3.6, y: 2.35, z: -1.55, w: 2.4, h: 3.6, colors: [0xbae6fd, 0xe0f2fe, 0xfff6dc], seed: 511 },
    { x: 1.4, y: 2.45, z: -1.45, w: 3.1, h: 4.0, colors: [0xffe9a8, 0xe0f2fe, 0x7dd3fc, 0xfff8e6], seed: 547 },
  ];
  for (let i = 0; i < lowerBeamSpecs.length; i++) {
    const lb = lowerBeamSpecs[i];
    const lm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(38 * moteDensityScale),
      width: lb.w,
      height: lb.h,
      depth: 2.6,
      colors: lb.colors,
      size: 19,
      opacity: 0.56,
      speed: 0.24,
      seed: lb.seed,
    });
    lm.group.position.set(lb.x, lb.y, lb.z);
    lm.group.rotation.set(0.32, 0, 0);
    group.add(lm.group);
    moteHandles.push({ handle: lm, baseOpacity: 0.56, kind: 'interior' });
  }

  // 3c. 窗外远景柔和星尘微光层（H.createSunbeamDustMotes 布置于 z = -7.8，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(110 * moteDensityScale),
    width: 46,
    height: 10.2,
    depth: 3.4,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff4cc, 0xc7d2fe],
    size: 26,
    opacity: 0.68,
    speed: 0.19,
    seed: 709,
  });
  extStarMotes.group.position.set(0, 5.6, -7.8);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.68, kind: 'exterior' });

  // 3d. 窗外远景柔和漂雪微粒系统（在 z = -5.5 ~ -9.6 之间轻盈飘落，火夜自动暖化为火星辉光）
  const snowCount = Math.round(170 * moteDensityScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let seed = 14821;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 48;
    snowPos[i3 + 1] = 0.2 + nextRand() * 11.2;
    snowPos[i3 + 2] = -5.5 - nextRand() * 4.1;
    snowVel[i3] = -0.22 - nextRand() * 0.28;
    snowVel[i3 + 1] = -0.42 - nextRand() * 0.52;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xe6f4ff,
    size: 0.34,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // 3e. 高窗内口冷暖折射晕光与东西深廊纵深余光精灵（强化室内暖金与窗外冰蓝反差）
  const windowGlowSprites = [];
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: ws.theme === 'crimson' ? 0xffd59e : 0xbae6fd,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y, -3.48);
    sp.scale.set(ws.w * 2.15, ws.h * 1.45, 1);
    group.add(sp);
    windowGlowSprites.push({ mat: spMat, sprite: sp, theme: ws.theme, phase: i * 1.3 });
  }

  // 3f. R7 增补：5 扇哥特高窗冷暖双层体积光纱幕（在 dawn/noon/dusk/night/火夜回响 5 态下柔缓呼吸，增强光柱层次纵深）
  const volumeShaftCurtains = [];
  const shaftCurtainGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0, 1, 1));
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const curtainMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorCore: { value: new THREE.Color(0xfff3d6) },
        uColorEdge: { value: new THREE.Color(0x93c5fd) },
        uOpacity: { value: 0.12 },
        uPhase: { value: i * 1.37 + 0.5 },
        uFireMix: { value: 0.0 },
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
        uniform vec3 uColorCore;
        uniform vec3 uColorEdge;
        uniform float uOpacity;
        uniform float uPhase;
        uniform float uFireMix;
        varying vec2 vUv;
        void main() {
          // 横向柔羽化 + 细密光柱丝缕微动
          float xDist = abs(vUv.x - 0.5) * 2.0;
          float hFade = smoothstep(1.0, 0.08, xDist);
          float vTop = smoothstep(1.0, 0.84, vUv.y);
          float vBot = smoothstep(0.0, 0.52, vUv.y);
          float rib1 = 0.72 + 0.28 * sin(vUv.x * 18.8 + uTime * 0.42 + uPhase);
          float rib2 = 0.78 + 0.22 * sin(vUv.x * 31.4 - uTime * 0.65 + uPhase * 1.7);
          float breath = 0.86 + 0.14 * sin(uTime * 1.15 + uPhase + vUv.y * 2.2);
          float fireRipple = mix(1.0, 0.82 + 0.34 * sin(uTime * 6.8 - vUv.y * 8.0 + uPhase), uFireMix);
          vec3 col = mix(uColorEdge, uColorCore, smoothstep(0.95, 0.15, xDist) * (0.45 + 0.55 * vUv.y));
          float alpha = hFade * vTop * vBot * rib1 * rib2 * breath * fireRipple * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const shaftMesh = new THREE.Mesh(shaftCurtainGeo, curtainMat);
    shaftMesh.scale.set(ws.w * 1.28, 6.45, 1);
    shaftMesh.position.set(ws.x + Math.sin(ws.az) * 1.35, ws.y - 2.32, -1.65);
    shaftMesh.rotation.set(0.49, 0, ws.az);
    shaftMesh.renderOrder = 3;
    group.add(shaftMesh);
    volumeShaftCurtains.push({ mat: curtainMat, theme: ws.theme, phase: i * 1.37 + 0.5 });
  }

  // 东西两端深廊高空漫反射余光（提升 54m 长廊纵深空气透视感）
  const corridorEndGlows = [];
  const endSpecs = [
    { x: -23.6, y: 6.2, z: -0.6, sx: 8.5, sy: 6.2, col: 0xffe4ad },
    { x: 23.6, y: 6.2, z: -0.6, sx: 8.5, sy: 6.2, col: 0xffe4ad },
    { x: 1.4, y: 3.1, z: -4.85, sx: 5.2, sy: 5.4, col: 0x93c5fd },
    { x: -3.6, y: 2.9, z: -4.85, sx: 4.2, sy: 4.8, col: 0x93c5fd },
  ];
  for (let i = 0; i < endSpecs.length; i++) {
    const es = endSpecs[i];
    const m = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: es.col,
      transparent: true,
      opacity: i < 2 ? 0.2 : 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(m);
    sp.position.set(es.x, es.y, es.z);
    sp.scale.set(es.sx, es.sy, 1);
    group.add(sp);
    corridorEndGlows.push({ mat: m, isDoorBackglow: i >= 2, phase: i * 1.7 });
  }

  // ---------------------------------------------------------------------------
  // 4. 零 GC 预分配颜色 scratch 与实时帧更新
  // ---------------------------------------------------------------------------
  const colSnowIce = new THREE.Color(0xe6f4ff);
  const colSnowDusk = new THREE.Color(0xffe1c4);
  const colSnowFire = new THREE.Color(0xff7838);

  const colMistDawn = new THREE.Color(0xbce0ff);
  const colMistDusk = new THREE.Color(0x9f8bd6);
  const colMistNight = new THREE.Color(0x3b68b8);

  const colBackdropBaseEmissive = new THREE.Color(0xe8f1ff);
  const colBackdropFireTint = new THREE.Color(0xff7a45);
  const colBackdropFireEmissive = new THREE.Color(0xff4218);

  const colWinDawn = new THREE.Color(0xdbeafe);
  const colWinDusk = new THREE.Color(0xffcfa0);
  const colWinNight = new THREE.Color(0x7dd3fc);
  const colWinFire = new THREE.Color(0xff5222);

  const colCorridorWarm = new THREE.Color(0xffe4ad);
  const colCorridorFire = new THREE.Color(0xff5c28);

  const colShaftDawnCore = new THREE.Color(0xfff1cc);
  const colShaftDawnEdge = new THREE.Color(0x93c5fd);
  const colShaftNoonCore = new THREE.Color(0xfffcf2);
  const colShaftNoonEdge = new THREE.Color(0xdbeafe);
  const colShaftDuskCore = new THREE.Color(0xffbd7a);
  const colShaftDuskEdge = new THREE.Color(0xf9a8d4);
  const colShaftNightCore = new THREE.Color(0xbce0ff);
  const colShaftNightEdge = new THREE.Color(0x3b82f6);
  const colShaftNightCrimson = new THREE.Color(0xc084fc);
  const colShaftFireCore = new THREE.Color(0xff7e38);
  const colShaftFireEdge = new THREE.Color(0xdc2626);

  const tmpCol = new THREE.Color();
  const tmpColCore = new THREE.Color();
  const tmpColEdge = new THREE.Color();

  function sampleFireNightMix() {
    if (found.vistaPlanes.length > 0) {
      const u = found.vistaPlanes[0].material && found.vistaPlanes[0].material.uniforms;
      if (u && u.uFireMix) return THREE.MathUtils.clamp(u.uFireMix.value, 0, 1);
    }
    if (translucentGlassMats.length > 0) {
      const b = translucentGlassMats[0].emissive.b;
      return THREE.MathUtils.clamp((1 - b) / (1 - 20 / 255), 0, 1);
    }
    return 0;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;
    const fm = sampleFireNightMix();

    // 4a. 更新窗外微弧全景画幅（精准跟随玩家/镜头 X 视差 + 昼夜/火夜色调融合）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -17.5, camMeta.maxX ?? 17.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      const baseEm = 0.44 + sun * 0.24 + dusk * 0.18 + night * 0.14 + lightning * 0.55;
      if (fm > 0.01) {
        const flicker = 0.88 + 0.12 * Math.sin(elapsed * 9.2);
        backdrop.material.color.lerp(colBackdropFireTint, fm * 0.72);
        backdrop.material.emissive.copy(colBackdropBaseEmissive).lerp(colBackdropFireEmissive, fm);
        backdrop.material.emissiveIntensity = baseEm * (1 - fm * 0.45) + 0.92 * flicker * fm;
      } else {
        backdrop.material.emissive.copy(colBackdropBaseEmissive);
        backdrop.material.emissiveIntensity = baseEm;
      }
    }

    // 4b. 同步高窗半透彩璃透明度（日常通透赏景，火夜微增浓郁猩红琉璃火光）
    const targetGlassOp = 0.34 + fm * 0.26;
    for (let i = 0; i < translucentGlassMats.length; i++) {
      translucentGlassMats[i].opacity = targetGlassOp;
    }

    // 4c. 窗外远景薄雾 / 火夜烈焰过渡层
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    exteriorAtmosphereMat.uniforms.uTime.value = elapsed;
    exteriorAtmosphereMat.uniforms.uMistColor.value.copy(tmpCol);
    exteriorAtmosphereMat.uniforms.uMistOpacity.value =
      0.12 + (e.fogDensity || 0) * 0.26 + dusk * 0.08 + night * 0.09;
    exteriorAtmosphereMat.uniforms.uFireMix.value = fm;
    exteriorAtmosphereMat.uniforms.uLightning.value = lightning;

    // 4d. 窗外露台庭院暖灯微颤
    const lampLevel = 0.32 + dusk * 0.46 + night * 0.58 + fm * 0.24;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.2 + i * 1.9);
      extLampHalos[i].opacity = Math.min(0.88, lampLevel * flk);
    }

    // 4d-2. R7 窗外露台银叶霜玫瑰枝影随风微摆（零每帧 GC）
    if (swayingExteriorBoughs.length > 0) {
      const boughStrength = 0.55 + wind * 1.35 + fm * 0.45;
      for (let i = 0; i < swayingExteriorBoughs.length; i++) {
        const b = swayingExteriorBoughs[i];
        b.handle.sway(elapsed + b.phase, boughStrength * b.scale);
      }
    }

    // 4e. 室内外体积光尘群（H.createSunbeamDustMotes）
    const noonWeight = THREE.MathUtils.clamp((sun - 0.55) * 2.2, 0, 1) * (1 - dusk) * (1 - night);
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          const extScale = (0.72 + night * 0.45 + dusk * 0.28 + sun * 0.14) * (1 - fm * 0.35);
          uOp.value = Math.min(0.95, item.baseOpacity * extScale);
        } else {
          const intBreath = 0.92 + 0.08 * Math.sin(elapsed * 1.2 + i * 0.9);
          uOp.value = Math.min(0.95, uOp.value * (1.0 + noonWeight * 0.12) * intBreath * (1 - fm * 0.22));
        }
      }
    }

    // 4e-2. R7 高窗冷暖双层呼吸体积光纱（dawn / noon / dusk / night / 火夜 5 态纵深融合）
    if (volumeShaftCurtains.length > 0) {
      tmpColCore.copy(colShaftDawnCore);
      tmpColEdge.copy(colShaftDawnEdge);
      if (noonWeight > 0.01) {
        tmpColCore.lerp(colShaftNoonCore, noonWeight * 0.85);
        tmpColEdge.lerp(colShaftNoonEdge, noonWeight * 0.78);
      }
      if (dusk > 0.01) {
        tmpColCore.lerp(colShaftDuskCore, dusk * 0.88);
        tmpColEdge.lerp(colShaftDuskEdge, dusk * 0.65);
      }
      if (night > 0.01) {
        tmpColCore.lerp(colShaftNightCore, night * 0.9);
        tmpColEdge.lerp(colShaftNightEdge, night * 0.9);
      }
      if (fm > 0.01) {
        tmpColCore.lerp(colShaftFireCore, fm);
        tmpColEdge.lerp(colShaftFireEdge, fm);
      }
      const baseShaftOp = (0.095 + sun * 0.055 + noonWeight * 0.025 + dusk * 0.068 + night * 0.042 + lightning * 0.14)
        * (1 - fm * 0.35) + fm * 0.175;
      for (let i = 0; i < volumeShaftCurtains.length; i++) {
        const sc = volumeShaftCurtains[i];
        const u = sc.mat.uniforms;
        u.uTime.value = elapsed;
        u.uFireMix.value = fm;
        u.uColorCore.value.copy(tmpColCore);
        u.uColorEdge.value.copy(tmpColEdge);
        if (sc.theme === 'crimson' && night > 0.2 && fm < 0.4) {
          u.uColorEdge.value.lerp(colShaftNightCrimson, night * 0.65);
        }
        const localPulse = 0.88 + 0.12 * Math.sin(elapsed * 0.95 + sc.phase);
        u.uOpacity.value = Math.min(0.32, baseShaftOp * localPulse);
      }
    }

    // 4f. 窗外远景漂雪（火夜时转为上升/横掠暖橙微尘）
    tmpCol.copy(colSnowIce);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.42);
    if (fm > 0.01) tmpCol.lerp(colSnowFire, fm * 0.88);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.88, (0.48 + night * 0.22 + dusk * 0.14 + fm * 0.22));

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.35;
    const dirY = fm > 0.5 ? -1.15 : 1.0; // 火夜热流微升，平常轻雪飘落
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.95 + ph) * 0.28) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * dirY * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.65 + ph) * 0.08) * safeDt;

      if (y < 0.1) y = 11.4;
      else if (y > 11.5) y = 0.2;
      if (x < -24.5) x = 24.5;
      else if (x > 24.5) x = -24.5;
      if (z < -9.7) z = -5.5;
      else if (z > -5.45) z = -9.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 4g. 窗洞内沿折射晕光 & 东西深廊余光呼吸动画
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.78);
    if (fm > 0.01) tmpCol.lerp(colWinFire, fm);
    const winGlowBase = 0.22 + sun * 0.12 + dusk * 0.14 + night * 0.1 + fm * 0.24 + lightning * 0.35;
    for (let i = 0; i < windowGlowSprites.length; i++) {
      const wg = windowGlowSprites[i];
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 2.1 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.75, winGlowBase * pulse);
    }

    for (let i = 0; i < corridorEndGlows.length; i++) {
      const cg = corridorEndGlows[i];
      const breathe = 0.88 + 0.12 * Math.sin(elapsed * 1.45 + cg.phase);
      if (cg.isDoorBackglow) {
        cg.mat.color.copy(tmpCol);
        cg.mat.opacity = Math.min(0.65, (0.2 + sun * 0.1 + dusk * 0.12 + night * 0.08 + fm * 0.22) * breathe);
      } else {
        cg.mat.color.copy(colCorridorWarm).lerp(colCorridorFire, fm * 0.85);
        cg.mat.opacity = Math.min(0.45, (0.17 + dusk * 0.08 + night * 0.11 + fm * 0.14) * breathe);
      }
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
