/**
 * js/world3d/layers/parlor/far.js
 * 远景与窗外庭院纵深精修层 — 场景 #4「公爵府 · 阳光起居室」(parlor)
 *
 * 严格零 import、纯 LF 行尾约束；仅导出 enhanceFar(THREE, ctx, built)。
 * 核心职责：
 *  1. R1 无损探测 parlor.js 后墙（backL / backR）、窗外平面天空（gardenSky）与中央法式花窗玻璃，
 *     在后墙东西两翼空墙段（X=-13.05 与 X=+13.10）精准开凿对称高大阳光拱窗，并为全部三座窗洞
 *     补建厚重雪瓷深石窗框内壁、拱券筒壁与鎏金法式铁艺窗格（dispose() 100% 无损复原）；
 *  2. R1 在窗外严格 z < BACK_Z - 1.2 (-6.40) 处挂载微弧全景画幅 assets/world3d/backdrops/parlor_far.webp
 *     （经弧度前凸校核：中心 z=-15.6，弧端 z=-10.76，绝不穿墙漏边），补建连续雪瓷露台石栏杆、
 *     修剪玫瑰花篱、雕花石盆景与庭院远灯柱，提供饱满的左右漫游多层 HD-2D 视差；
 *  3. R7 沿中央三扇落地花窗及两翼拱窗斜射入室的暖金+淡冰蓝体积阳光尘柱（H.createSunbeamDustMotes）、
 *     窗外微风花絮光尘粒子与窗格折射柔光晕，全量零每帧 GC，实时响应 dawn/noon/dusk/night/wind/fog/lightning。
 */

const BACK_Z = -5.2;

// 后墙东西翼精准开凿的对称高大阳光拱窗（严格避开壁柱 -14.8/-11.3/11.4/14.8、护墙板 y<=1.58 与顶檐 y>=7.18）
const SIDE_ARCH_WINDOWS = [
  { id: 'west_sun_arch', cx: -13.05, width: 2.30, sillY: 1.66, springY: 4.95, az: 0.16, seed: 411 },
  { id: 'east_sun_arch', cx: 13.10, width: 2.30, sillY: 1.66, springY: 4.95, az: -0.16, seed: 457 },
];

// 中央巨幅三扇法式落地花窗开口几何规格（与 parlor.js 现有 6.5m 开口严格吻合）
const CENTER_WINDOW = {
  cx: 0.0,
  halfW: 3.25,
  sillY: 0.0,
  transomY: 5.18,
  archTopY: 6.42,
};

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -9.0, maxX: 9.0 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'parlor_layer_far';

  // dispose() 时 100% 无损恢复 parlor.js 原始可见性与材质属性
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 1. 无损探测 parlor.js 既有后墙、中央落地窗玻璃与窗外天空平面
  // ---------------------------------------------------------------------------
  const found = {
    backL: null,
    backR: null,
    gardenSky: null,
    frenchGlass: null,
    cherryTreeGroup: null,
    pergolaOrnaments: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;

      // 探测窗外左侧樱花树（treeL，位于 world x ≈ -4.3, z ≈ -10.8），可逆替换为雪白银桦/霜花协调树影
      if (obj.isGroup && !found.cherryTreeGroup) {
        obj.getWorldPosition(tmpWorld);
        if (Math.abs(tmpWorld.x - (-4.3)) < 0.35 && Math.abs(tmpWorld.z - (-10.8)) < 0.45 && obj.children.length >= 2) {
          found.cherryTreeGroup = obj;
        }
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 后墙左右实心墙段：BoxGeometry(12.15, 7.6, 0.34) 位于 x = ±9.325, y = 3.8, z = -5.37
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 12.15) < 0.15 &&
        Math.abs((params.height || 0) - 7.6) < 0.15 &&
        Math.abs(tmpWorld.z - (BACK_Z - 0.17)) < 0.2
      ) {
        if (tmpWorld.x < -5.0 && !found.backL) found.backL = obj;
        else if (tmpWorld.x > 5.0 && !found.backR) found.backR = obj;
        return;
      }

      // 窗外 gardenSky：PlaneGeometry(18, 10.5) 且带有 uSun / uDusk uniform 的 ShaderMaterial
      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uSun &&
        obj.material.uniforms.uDusk &&
        tmpWorld.z < BACK_Z - 5.0
      ) {
        found.gardenSky = obj;
        return;
      }

      // 窗外花廊拱门上的低模球形亮玫红花苞与粗块状十二面体叶（位于 z ≈ -8.1 与 -9.8）
      if (
        tmpWorld.z < -7.5 && tmpWorld.z > -10.4 &&
        Math.abs(tmpWorld.x) < 2.6 && tmpWorld.y > 1.8 &&
        ((gType === 'SphereGeometry' && Math.abs((params.radius || 0) - 0.11) < 0.03) ||
          (gType === 'DodecahedronGeometry' && Math.abs((params.radius || 0) - 0.24) < 0.04))
      ) {
        found.pergolaOrnaments.push(obj);
        return;
      }

      // 中央法式三扇落地花窗玻璃：PlaneGeometry(6.15, 5.1) 位于 z ≈ -5.13
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 6.15) < 0.2 &&
        Math.abs((params.height || 0) - 5.1) < 0.2 &&
        Math.abs(tmpWorld.z - (BACK_Z + 0.07)) < 0.2 &&
        obj.material &&
        obj.material.isMeshPhysicalMaterial
      ) {
        found.frenchGlass = obj;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 共享雪瓷建筑石材、鎏金窗格与通透阳光玻璃材质（全部纳入 tracker 托管）
  // ---------------------------------------------------------------------------
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;

  const mats = {
    revealStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      bumpMap: marbleBump || ashlarBump,
      bumpScale: 0.018,
      roughness: 0.42,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    revealTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfaf7f0,
      roughness: 0.34,
      metalness: 0.07,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.25,
      metalness: 0.88,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4a94f,
      roughness: 0.30,
      metalness: 0.84,
    })),
    sideGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfffef8,
      emissive: new THREE.Color(0xffe7bd),
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })),
    extMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f4fa,
      bumpMap: marbleBump,
      bumpScale: 0.02,
      roughness: 0.48,
      metalness: 0.06,
    })),
    extLawn: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x45854c,
      roughness: 0.9,
      metalness: 0.02,
    })),
    extWhiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffef8,
      emissive: new THREE.Color(0xfff5de),
      emissiveIntensity: 0.14,
      roughness: 0.54,
    })),
    extChampagneRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef0d2,
      emissive: new THREE.Color(0xfde0a6),
      emissiveIntensity: 0.12,
      roughness: 0.56,
    })),
    extIceBlossom: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8efff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.12,
      roughness: 0.56,
    })),
    extLampCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfff0be,
    })),
  };

  // ---------------------------------------------------------------------------
  // 3. 后墙精准开透窗（东西两翼高大阳光拱窗 + 中央巨幅法式花窗深石内壁）
  // ---------------------------------------------------------------------------
  // 3a. 隐藏原平直天空板，透出后方微弧全景画幅 parlor_far.webp
  if (found.gardenSky) {
    hideTemporarily(found.gardenSky);
  }

  // 3b. 适度清透化中央落地花窗玻璃，保持琉璃高光同时让花园全景层次更明朗
  if (found.frenchGlass && found.frenchGlass.material) {
    const fgMat = found.frenchGlass.material;
    const prevOp = fgMat.opacity;
    const prevDW = fgMat.depthWrite;
    fgMat.opacity = 0.14;
    fgMat.depthWrite = false;
    fgMat.needsUpdate = true;
    restorers.push(() => {
      fgMat.opacity = prevOp;
      fgMat.depthWrite = prevDW;
      fgMat.needsUpdate = true;
    });
  }

  // 3c. 为中央 6.5m 巨幅法式落地花窗补建深石窗洞内壁、窗台石沿与弧形拱券筒壁
  {
    const revealDepth = 0.58;
    const revealZ = BACK_Z - 0.17;
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.16, CENTER_WINDOW.transomY + 0.15, revealDepth));
    const jL = new THREE.Mesh(jambGeo, mats.revealStone);
    jL.position.set(-CENTER_WINDOW.halfW - 0.04, (CENTER_WINDOW.transomY + 0.15) * 0.5, revealZ);
    const jR = new THREE.Mesh(jambGeo, mats.revealStone);
    jR.position.set(CENTER_WINDOW.halfW + 0.04, (CENTER_WINDOW.transomY + 0.15) * 0.5, revealZ);

    // 顶部椭圆拱券内衬筒壁（严格与 parlor.js 椭圆拱顶吻合，侧视绝无纸片薄边）
    const soffitGeo = tracker.geo(
      new THREE.CylinderGeometry(CENTER_WINDOW.halfW, CENTER_WINDOW.halfW, revealDepth, 28, 1, true, -Math.PI * 0.5, Math.PI)
    );
    soffitGeo.rotateX(-Math.PI * 0.5);
    const soffit = new THREE.Mesh(soffitGeo, mats.revealStone);
    soffit.scale.set(1.0, 0.39, 1.0);
    soffit.position.set(CENTER_WINDOW.cx, CENTER_WINDOW.transomY, revealZ);

    // 外挑雪瓷门槛石与金边收口
    const threshold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(CENTER_WINDOW.halfW * 2 + 0.5, 0.09, 0.64)),
      mats.revealTrim
    );
    threshold.position.set(0, 0.045, revealZ - 0.06);
    const thresholdGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(CENTER_WINDOW.halfW * 2 + 0.2, 0.025, 0.06)),
      mats.gold
    );
    thresholdGold.position.set(0, 0.095, BACK_Z + 0.06);

    group.add(jL, jR, soffit, threshold, thresholdGold);
  }

  // 3d. 在后墙左右段（backL / backR）开凿两座对称高大阳光拱窗（1:1 保留锦缎壁纸 UV）
  function buildPiercedBackWallSegment(srcMesh, minX, maxX, winSpec) {
    if (!srcMesh) return;
    hideTemporarily(srcMesh);

    const wallW = maxX - minX;
    const wallH = 7.6;
    const halfWinW = winSpec.width * 0.5;
    const r = halfWinW;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(minX, 0);
    wallShape.lineTo(maxX, 0);
    wallShape.lineTo(maxX, wallH);
    wallShape.lineTo(minX, wallH);
    wallShape.closePath();

    // 逆时针挖出标准圆拱窗孔（外缘微缩 0.02m 藏入深窗框内衬之后，零漏缝）
    const hole = new THREE.Path();
    const xL = winSpec.cx - halfWinW + 0.02;
    const xR = winSpec.cx + halfWinW - 0.02;
    const hRad = r - 0.02;
    hole.moveTo(xL, winSpec.sillY);
    hole.lineTo(xL, winSpec.springY);
    hole.absarc(winSpec.cx, winSpec.springY, hRad, Math.PI, 0, true);
    hole.lineTo(xR, winSpec.sillY);
    hole.closePath();
    wallShape.holes.push(hole);

    // 前壁面（复用 parlor.js 原锦缎壁纸材质，绝不交由 tracker.mat 销毁）
    const frontGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 22));
    remapWallUv(frontGeo, minX, wallW, 0, wallH);
    const frontMesh = new THREE.Mesh(frontGeo, srcMesh.material);
    frontMesh.position.set(0, 0, BACK_Z - 0.002);
    frontMesh.receiveShadow = true;

    // 外立面背面墙皮（防止大角度透窗斜视看到单面穿帮）
    const backFaceGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 22));
    backFaceGeo.rotateY(Math.PI);
    const backFaceMesh = new THREE.Mesh(backFaceGeo, mats.revealStone);
    backFaceMesh.position.set(0, 0, BACK_Z - 0.34);

    group.add(frontMesh, backFaceMesh);

    // 深石窗框内壁（左右立壁 + 窗台石板 + 半圆拱券内壁）
    const revDepth = 0.52;
    const revZ = BACK_Z - 0.17;
    const rectH = winSpec.springY - winSpec.sillY;
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.11, rectH + 0.08, revDepth));
    const revL = new THREE.Mesh(jambGeo, mats.revealStone);
    revL.position.set(xL - 0.045, winSpec.sillY + rectH * 0.5, revZ);
    const revR = new THREE.Mesh(jambGeo, mats.revealStone);
    revR.position.set(xR + 0.045, winSpec.sillY + rectH * 0.5, revZ);

    const sillSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(winSpec.width + 0.34, 0.12, revDepth + 0.16)),
      mats.revealTrim
    );
    sillSlab.position.set(winSpec.cx, winSpec.sillY - 0.04, revZ + 0.04);

    const soffitGeo = tracker.geo(
      new THREE.CylinderGeometry(hRad + 0.01, hRad + 0.01, revDepth, 24, 1, true, -Math.PI * 0.5, Math.PI)
    );
    soffitGeo.rotateX(-Math.PI * 0.5);
    const soffit = new THREE.Mesh(soffitGeo, mats.revealStone);
    soffit.position.set(winSpec.cx, winSpec.springY, revZ);

    // 清透阳光拱窗玻璃面（严格裁剪为拱形轮廓）
    const glassShape = new THREE.Shape();
    glassShape.moveTo(-hRad, 0);
    glassShape.lineTo(-hRad, rectH);
    glassShape.absarc(0, rectH, hRad, Math.PI, 0, true);
    glassShape.lineTo(hRad, 0);
    glassShape.closePath();
    const glassMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(glassShape, 20)), mats.sideGlass);
    glassMesh.position.set(winSpec.cx, winSpec.sillY, BACK_Z - 0.14);

    // 精致法式鎏金拱窗格（中竖棂、双横棂、拱顶放射太阳格与拱心花饰）
    const mullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, rectH + hRad, 0.08)), mats.gold);
    mullionV.position.set(winSpec.cx, winSpec.sillY + (rectH + hRad) * 0.5, BACK_Z - 0.12);
    const transomH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(winSpec.width, 0.075, 0.1)), mats.gold);
    transomH.position.set(winSpec.cx, winSpec.springY, BACK_Z - 0.11);
    const midBar1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(winSpec.width, 0.042, 0.07)), mats.brass);
    midBar1.position.set(winSpec.cx, winSpec.sillY + rectH * 0.34, BACK_Z - 0.12);
    const midBar2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(winSpec.width, 0.042, 0.07)), mats.brass);
    midBar2.position.set(winSpec.cx, winSpec.sillY + rectH * 0.68, BACK_Z - 0.12);
    const archRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hRad - 0.02, 0.036, 8, 26, Math.PI)), mats.gold);
    archRim.position.set(winSpec.cx, winSpec.springY, BACK_Z - 0.11);

    group.add(revL, revR, sillSlab, soffit, glassMesh, mullionV, transomH, midBar1, midBar2, archRim);

    // 拱顶扇形太阳辐射细金棂
    const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.032, hRad * 0.92, 0.055));
    for (let s = 1; s <= 3; s++) {
      if (s === 2) continue; // 中竖棂已覆盖 90°
      const ang = (s / 4) * Math.PI;
      const spoke = new THREE.Mesh(spokeGeo, mats.brass);
      spoke.position.set(
        winSpec.cx + Math.cos(ang) * hRad * 0.48,
        winSpec.springY + Math.sin(ang) * hRad * 0.48,
        BACK_Z - 0.12
      );
      spoke.rotation.z = ang - Math.PI * 0.5;
      group.add(spoke);
    }
  }

  buildPiercedBackWallSegment(found.backL, -15.4, -3.25, SIDE_ARCH_WINDOWS[0]);
  buildPiercedBackWallSegment(found.backR, 3.25, 15.4, SIDE_ARCH_WINDOWS[1]);

  // ---------------------------------------------------------------------------
  // 4. 窗外微弧全景画幅 assets/world3d/backdrops/parlor_far.webp
  //    弧度前凸校核：width=62, curveRadius=92 => thetaMax = 31/92 = 0.3370 rad
  //    deltaZ = (1 - cos(0.3370)) * 92 = 5.18m；中心放 z = -15.6 =>
  //    弧端最前处 z = -10.42，严格满足 z < BACK_Z - 1.2 (-6.40)！
  //    构图高度校核：height=23.0, y=4.10（覆盖 y∈[-7.4,+15.6]），将画幅 V∈[0.33,0.68] 的
  //    雪白玫瑰花园、柏树尖顶、远山雪峰与晴蓝云海精准映射至落地窗与两翼拱窗的透视窗口内，明媚壮阔露头！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/parlor_far.webp',
    fallbackType: 'garden',
    width: 62,
    height: 23.0,
    curveRadius: 92,
    fog: true,
    opacity: 1.0,
    tint: 0xfffdf8,
    edgeFade: false,
    emissiveIntensity: 0.58,
    parallax: 0.12,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 4.10, -15.6);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 5. 窗外多层 3D 玫瑰花园景深构件（严格位于 z = -6.5 ~ -13.2，提供左右漫游视差）
  // ---------------------------------------------------------------------------
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'parlor_exterior_garden_parallax';
  group.add(exteriorGroup);

  // 5a. 延伸至全室宽度的窗外雪瓷石砌观景露台与阳光草坪（杜绝两翼拱窗下沿露空）
  const terraceSlab = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.0, 0.22, 2.2)),
    mats.extMarble
  );
  terraceSlab.position.set(0, -0.09, -6.48);

  const extLawnL = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(16, 10.5)), mats.extLawn);
  extLawnL.rotation.x = -Math.PI * 0.5;
  extLawnL.position.set(-16.5, -0.06, -10.8);
  const extLawnR = extLawnL.clone();
  extLawnR.position.x = 16.5;
  exteriorGroup.add(terraceSlab, extLawnL, extLawnR);

  // 5b. 东西翼连续白石露台矮栏杆（与 parlor.js 中央栏杆 X∈[-5.25,+5.25], z=-7.25 无缝衔接）
  const railZ = -7.25;
  const sideRailSpans = [
    { x0: -16.2, x1: -5.25 },
    { x0: 5.25, x1: 16.2 },
  ];
  const balusterPositions = [];
  for (let i = 0; i < sideRailSpans.length; i++) {
    const sp = sideRailSpans[i];
    const len = sp.x1 - sp.x0;
    const midX = (sp.x0 + sp.x1) * 0.5;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.14, 0.24)), mats.extMarble);
    topBar.position.set(midX, 0.92, railZ);
    const baseCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.16, 0.28)), mats.extMarble);
    baseCurb.position.set(midX, 0.08, railZ);
    exteriorGroup.add(topBar, baseCurb);

    for (let bx = sp.x0 + 0.45; bx <= sp.x1 - 0.35; bx += 0.62) {
      balusterPositions.push(bx);
    }
  }

  // 车制白石花瓶栏杆柱（InstancedMesh 高效单批次渲染）
  const balProfile = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.062, 0.12),
    new THREE.Vector2(0.042, 0.24),
    new THREE.Vector2(0.072, 0.44),
    new THREE.Vector2(0.044, 0.66),
    new THREE.Vector2(0.064, 0.78),
  ];
  const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 10));
  const balInst = new THREE.InstancedMesh(balGeo, mats.extMarble, balusterPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < balusterPositions.length; i++) {
    dummy.position.set(balusterPositions[i], 0.14, railZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balInst.setMatrixAt(i, dummy.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  exteriorGroup.add(balInst);

  // 5c. 露台石墩与远景庭院灯柱（零新增 PointLight，仅自发光晶芯与柔和暖光晕精灵）
  const extLampHalos = [];
  const lampPostXs = [-14.2, -11.9, -5.25, 5.25, 11.9, 14.2];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.36, 1.12, 0.36));
  const lampStemGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.068, 1.38, 8));
  const lampOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 1));
  const lampCapGeo = tracker.geo(new THREE.ConeGeometry(0.20, 0.18, 6));

  for (let i = 0; i < lampPostXs.length; i++) {
    const px = lampPostXs[i];
    const pier = new THREE.Mesh(pierGeo, mats.extMarble);
    pier.position.set(px, 0.56, railZ);
    const stem = new THREE.Mesh(lampStemGeo, mats.brass);
    stem.position.set(px, 1.78, railZ);
    const orb = new THREE.Mesh(lampOrbGeo, mats.extLampCore);
    orb.position.set(px, 2.54, railZ);
    const cap = new THREE.Mesh(lampCapGeo, mats.gold);
    cap.position.set(px, 2.74, railZ);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xffe49c,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(px, 2.55, railZ + 0.08);
    halo.scale.set(1.75, 1.75, 1);
    extLampHalos.push(haloMat);
    exteriorGroup.add(pier, stem, orb, cap, halo);
  }

  // 5d. 可逆替换窗外突兀樱花树与花廊低模红球，并用多层绘画感花叶簇与银桦/松柏构建优雅雪白庭院
  const extFoliageClusters = [];
  const extTrees = [];

  // 可逆隐藏 parlor.js 左侧粉红樱花树并在原位替换为明朗柔和的阳光银桦树
  if (found.cherryTreeGroup) {
    hideTemporarily(found.cherryTreeGroup);
    const birchL = H.createStylizedTree(tracker, { style: 'birch', scale: 0.96, seed: 3 });
    birchL.group.position.set(-4.3, -0.05, -10.8);
    exteriorGroup.add(birchL.group);
    extTrees.push(birchL);
  }

  // 可逆隐藏 parlor.js 花廊上的低模亮玫红球与粗十二面体叶，替换为飘逸常春藤+雪白霜花花蔓
  if (found.pergolaOrnaments.length > 0) {
    for (let i = 0; i < found.pergolaOrnaments.length; i++) {
      hideTemporarily(found.pergolaOrnaments[i]);
    }
    [-9.8, -8.1].forEach((az, ai) => {
      for (let k = 0; k < 5; k++) {
        const ang = (0.14 + (k / 4) * 0.72) * Math.PI;
        const px = Math.cos(ang) * 2.16;
        const py = 2.3 + Math.sin(ang) * 2.16;
        const garland = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: k % 2 === 0 ? 'frostBloom' : 'ivy',
          width: 0.92,
          height: 0.68,
          depth: 0.65,
          layers: 5,
          color: k % 2 === 0 ? 0xf7fbff : 0xeef9ee,
          swayAmp: 0.032,
          withShadow: false,
          seed: 311 + ai * 23 + k * 7,
        });
        garland.position.set(px, py - 0.24, az);
        exteriorGroup.add(garland);
        extFoliageClusters.push(garland);
      }
    });
  }

  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.16, 0.18),
    new THREE.Vector2(0.12, 0.34),
    new THREE.Vector2(0.32, 0.58),
    new THREE.Vector2(0.38, 0.78),
    new THREE.Vector2(0.32, 0.82),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 14));
  const roseBloomGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));

  // 中央花廊外侧两尊雪瓷花园大花钵（插满雪白与淡冰蓝霜花绣球簇，呼应 parlor_far.webp 白花花钵）
  [-3.2, 3.2].forEach((ux, ui) => {
    const urn = new THREE.Mesh(urnGeo, mats.extMarble);
    urn.position.set(ux, 0.02, -7.25);
    const urnBouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.96,
      height: 0.76,
      depth: 0.96,
      layers: 6,
      color: 0xf6fbff,
      swayAmp: 0.028,
      withShadow: false,
      seed: 191 + ui * 19,
    });
    urnBouquet.position.set(ux, 0.72, -7.25);
    exteriorGroup.add(urn, urnBouquet);
    extFoliageClusters.push(urnBouquet);

    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + ui * 0.4;
      const bm = new THREE.Mesh(roseBloomGeo, r % 2 === 0 ? mats.extWhiteRose : mats.extChampagneRose);
      bm.position.set(ux + Math.cos(a) * 0.24, 1.12 + (r % 2) * 0.09, -7.25 + Math.sin(a) * 0.24);
      exteriorGroup.add(bm);
    }
  });

  // 东西两翼与中远景雪白/冰蓝/淡香槟花篱（H.createLayeredFoliageCluster）+ 摇曳绘画感远树
  const gardenClusters = [
    { x: -14.8, z: -8.6, s: 1.06, style: 'frostBloom', tree: 'birch', seed: 401 },
    { x: -12.9, z: -9.4, s: 1.14, style: 'ivy', tree: null, seed: 419 },
    { x: -10.8, z: -8.8, s: 0.98, style: 'wisteria', tree: 'snowPine', seed: 433 },
    { x: -7.6, z: -9.2, s: 1.04, style: 'frostBloom', tree: 'oak', seed: 449 },
    { x: 7.8, z: -9.2, s: 1.04, style: 'frostBloom', tree: 'oak', seed: 463 },
    { x: 11.2, z: -8.8, s: 0.98, style: 'wisteria', tree: 'snowPine', seed: 479 },
    { x: 13.2, z: -9.4, s: 1.14, style: 'ivy', tree: null, seed: 491 },
    { x: 15.0, z: -8.6, s: 1.06, style: 'frostBloom', tree: 'birch', seed: 503 },
  ];

  for (let i = 0; i < gardenClusters.length; i++) {
    const gc = gardenClusters[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: gc.style,
      width: 2.15 * gc.s,
      height: 1.38 * gc.s,
      depth: 1.55 * gc.s,
      layers: 6,
      color: gc.style === 'wisteria' ? 0xeef4ff : gc.style === 'ivy' ? 0xecf9ed : 0xf9fcff,
      swayAmp: 0.032,
      withShadow: false,
      seed: gc.seed,
    });
    cluster.position.set(gc.x, 0.0, gc.z);
    exteriorGroup.add(cluster);
    extFoliageClusters.push(cluster);

    for (let r = -1; r <= 1; r++) {
      const bm = new THREE.Mesh(
        roseBloomGeo,
        r === 0 ? mats.extWhiteRose : (i % 2 === 0 ? mats.extIceBlossom : mats.extChampagneRose)
      );
      bm.position.set(gc.x + r * 0.42 * gc.s, 0.92 * gc.s + (r === 0 ? 0.14 : 0), gc.z + 0.34);
      exteriorGroup.add(bm);
    }

    if (gc.tree) {
      const tr = H.createStylizedTree(tracker, {
        style: gc.tree,
        scale: (gc.tree === 'snowPine' ? 0.86 : 0.82) * gc.s,
        seed: gc.seed,
      });
      tr.group.position.set(gc.x + (gc.x < 0 ? -0.45 : 0.45), -0.05, gc.z - 2.15);
      exteriorGroup.add(tr.group);
      extTrees.push(tr);
    }
  }

  // 5e. 窗外阳光薄雾大气光幕（位于 z = -6.65，严格 < BACK_Z - 1.2，随昼夜柔化远景）
  const extAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xfff5de) },
      uMistOpacity: { value: 0.10 },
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
      uniform float uLightning;
      varying vec2 vUv;
      void main() {
        float wave = 0.72 + 0.28 * sin(vUv.x * 16.0 + uTime * 0.28) * cos(vUv.y * 8.0 - uTime * 0.18);
        float vertical = smoothstep(0.96, 0.10, vUv.y);
        vec3 col = uMistColor + vec3(0.84, 0.92, 1.0) * uLightning * 0.65;
        float alpha = clamp(vertical * wave * uMistOpacity + uLightning * 0.20, 0.0, 0.78);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extAtmospherePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(38, 12.5)),
    extAtmosphereMat
  );
  extAtmospherePlane.position.set(0, 4.6, -6.65);
  group.add(extAtmospherePlane);

  // ---------------------------------------------------------------------------
  // 6. R7 体积阳光尘柱（H.createSunbeamDustMotes）、窗外花絮微粒与窗格折射光晕
  // ---------------------------------------------------------------------------
  const moteScale = isSoftware ? 0.68 : 1.0;
  const moteHandles = [];

  // 6a. 沿中央巨幅落地花窗 + 东西两翼拱窗斜射入室的暖金/淡冰蓝体积光尘柱
  const sunbeamSpecs = [
    { x: -1.65, y: 2.65, z: -2.05, w: 2.5, h: 4.8, d: 3.1, count: 46, size: 22, az: 0.18, seed: 601, kind: 'interior' },
    { x: 0.15, y: 2.75, z: -1.95, w: 3.0, h: 5.0, d: 3.3, count: 56, size: 23, az: 0.06, seed: 617, kind: 'interior' },
    { x: 1.85, y: 2.65, z: -2.05, w: 2.5, h: 4.8, d: 3.1, count: 44, size: 21, az: -0.14, seed: 631, kind: 'interior' },
    { x: -12.65, y: 3.05, z: -2.65, w: 2.4, h: 4.3, d: 2.8, count: 38, size: 20, az: 0.20, seed: 653, kind: 'interior' },
    { x: 12.75, y: 3.05, z: -2.65, w: 2.4, h: 4.3, d: 2.8, count: 38, size: 20, az: -0.20, seed: 677, kind: 'interior' },
    // 窗外花园悬浮阳光花絮与微光尘层（z = -9.2，严格在窗外）
    { x: 0.0, y: 3.85, z: -9.2, w: 34.0, h: 7.8, d: 3.8, count: 96, size: 24, az: 0.0, seed: 719, kind: 'exterior' },
  ];

  for (let i = 0; i < sunbeamSpecs.length; i++) {
    const sp = sunbeamSpecs[i];
    const motes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(sp.count * moteScale),
      width: sp.w,
      height: sp.h,
      depth: sp.d,
      colors: sp.kind === 'exterior'
        ? [0xfff8dc, 0xffe6a3, 0xeef6ff, 0xbae6fd]
        : [0xfff2c2, 0xffe396, 0xe0f2fe, 0xbae6fd],
      size: sp.size,
      opacity: sp.kind === 'exterior' ? 0.62 : 0.66,
      speed: sp.kind === 'exterior' ? 0.22 : 0.28,
      seed: sp.seed,
    });
    motes.group.position.set(sp.x, sp.y, sp.z);
    if (sp.kind === 'interior') {
      motes.group.rotation.set(0.42, 0, sp.az);
    }
    group.add(motes.group);
    moteHandles.push({ handle: motes, baseOpacity: sp.kind === 'exterior' ? 0.62 : 0.66, kind: sp.kind });
  }

  // 6b. 窗外柔风玫瑰花絮/阳光浮絮粒子系统（固定 Float32Array 缓冲区，零每帧 GC）
  const pollenCount = Math.round(115 * moteScale);
  const pollenPos = new Float32Array(pollenCount * 3);
  const pollenVel = new Float32Array(pollenCount * 3);
  const pollenPhase = new Float32Array(pollenCount);
  let rngState = 27481;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < pollenCount; i++) {
    const i3 = i * 3;
    pollenPos[i3] = (nextRand() - 0.5) * 34.0;
    pollenPos[i3 + 1] = 0.4 + nextRand() * 7.6;
    pollenPos[i3 + 2] = -6.7 - nextRand() * 4.8;
    pollenVel[i3] = 0.22 + nextRand() * 0.34;
    pollenVel[i3 + 1] = -0.10 + (nextRand() - 0.5) * 0.22;
    pollenVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    pollenPhase[i] = nextRand() * Math.PI * 2;
  }
  const pollenGeo = tracker.geo(new THREE.BufferGeometry());
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  const pollenMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xfff0c6,
    size: 0.28,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pollenPoints = new THREE.Points(pollenGeo, pollenMat);
  group.add(pollenPoints);

  // 6c. 窗格明亮折射光晕精灵（覆盖中央大落地花窗三扇 + 东西两翼拱窗）
  const glowSpecs = [
    { x: -1.95, y: 3.15, z: BACK_Z + 0.08, sx: 3.4, sy: 4.8, phase: 0.2 },
    { x: 0.0, y: 3.55, z: BACK_Z + 0.08, sx: 4.4, sy: 5.4, phase: 1.1 },
    { x: 1.95, y: 3.15, z: BACK_Z + 0.08, sx: 3.4, sy: 4.8, phase: 2.0 },
    { x: -13.05, y: 3.85, z: BACK_Z + 0.08, sx: 3.4, sy: 4.8, phase: 2.9 },
    { x: 13.10, y: 3.85, z: BACK_Z + 0.08, sx: 3.4, sy: 4.8, phase: 3.8 },
  ];
  const windowGlows = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  for (let i = 0; i < glowSpecs.length; i++) {
    const gs = glowSpecs[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffefc8,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(gs.x, gs.y, gs.z);
    sp.scale.set(gs.sx, gs.sy, 1);
    group.add(sp);
    windowGlows.push({ mat: spMat, phase: gs.phase, isCenter: i === 1 });
  }

  // ---------------------------------------------------------------------------
  // 7. 零 GC 颜色预分配与实时昼夜/天气/风速帧更新
  // ---------------------------------------------------------------------------
  const colSunWarm = new THREE.Color(0xfff1c9);
  const colDuskPeach = new THREE.Color(0xffbe86);
  const colNightMoon = new THREE.Color(0x93c5fd);
  const colMistDay = new THREE.Color(0xfff6e2);
  const colMistDusk = new THREE.Color(0xfbbf90);
  const colMistNight = new THREE.Color(0x3a64b0);
  const colPollenDay = new THREE.Color(0xfff0c6);
  const colPollenDusk = new THREE.Color(0xffcfa0);
  const colPollenNight = new THREE.Color(0xbce0ff);
  const colBackdropBaseEm = new THREE.Color(0xfffaf0);
  const colBackdropNightEm = new THREE.Color(0x9fbce8);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.22;
    const fog = e.fogDensity || 0;
    const lightning = e.lightningFlash || 0;

    // 7a. 更新窗外微弧全景画幅（视差跟随 cameraX / playerX，昼夜色温平滑衔接）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -9.0, camMeta.maxX ?? 9.0);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpCol.copy(colBackdropBaseEm);
      if (night > 0.01) tmpCol.lerp(colBackdropNightEm, night * 0.72);
      backdrop.material.emissive.copy(tmpCol);
      backdrop.material.emissiveIntensity =
        0.48 + sun * 0.28 + dusk * 0.20 + night * 0.14 + lightning * 0.65;
    }

    // 7b. 两翼拱窗玻璃折射自发光响应昼夜与闪电
    tmpCol.copy(colSunWarm);
    if (dusk > 0.01) tmpCol.lerp(colDuskPeach, dusk * 0.75);
    if (night > 0.01) tmpCol.lerp(colNightMoon, night * 0.82);
    mats.sideGlass.emissive.copy(tmpCol);
    mats.sideGlass.emissiveIntensity = 0.14 + sun * 0.20 + dusk * 0.24 + night * 0.12 + lightning * 1.15;

    // 7c. 窗外大气光幕与柏树风摆
    tmpCol.copy(colMistDay);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    extAtmosphereMat.uniforms.uTime.value = elapsed;
    extAtmosphereMat.uniforms.uMistColor.value.copy(tmpCol);
    extAtmosphereMat.uniforms.uMistOpacity.value =
      0.08 + fog * 0.30 + dusk * 0.08 + night * 0.09;
    extAtmosphereMat.uniforms.uLightning.value = lightning;

    for (let i = 0; i < extFoliageClusters.length; i++) {
      extFoliageClusters[i].update(elapsed + i * 0.45, e);
    }
    for (let i = 0; i < extTrees.length; i++) {
      extTrees[i].update(elapsed + i * 0.35, e);
    }

    // 7d. 窗外露台庭院暖灯随暮色星夜亮起
    const lampLevel = 0.22 + dusk * 0.52 + night * 0.68 + fog * 0.22;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.93 + 0.07 * Math.sin(elapsed * 5.0 + i * 1.7);
      extLampHalos[i].opacity = Math.min(0.90, lampLevel * flk);
    }

    // 7e. 室内外体积阳光尘柱
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const scaleOp = item.kind === 'exterior'
          ? (0.68 + sun * 0.34 + dusk * 0.28 + night * 0.24)
          : (0.72 + sun * 0.36 + dusk * 0.30 + night * 0.16);
        item.handle.material.uniforms.uOpacity.value = Math.min(0.96, item.baseOpacity * scaleOp);
      }
    }

    // 7f. 窗外阳光花絮微粒更新（零分配原地更新 Float32Array）
    tmpCol.copy(colPollenDay);
    if (dusk > 0.01) tmpCol.lerp(colPollenDusk, dusk * 0.62);
    if (night > 0.01) tmpCol.lerp(colPollenNight, night * 0.78);
    pollenMat.color.copy(tmpCol);
    pollenMat.opacity = Math.min(0.84, 0.42 + sun * 0.28 + dusk * 0.18 + night * 0.14);

    const posAttr = pollenGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.45;
    for (let i = 0; i < pollenCount; i++) {
      const i3 = i * 3;
      const ph = pollenPhase[i];
      let x = arr[i3] + (pollenVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + (pollenVel[i3 + 1] + Math.cos(elapsed * 1.15 + ph) * 0.16) * safeDt;
      let z = arr[i3 + 2] + (pollenVel[i3 + 2] + Math.sin(elapsed * 0.7 + ph) * 0.08) * safeDt;

      if (x > 17.5) x = -17.5;
      else if (x < -17.5) x = 17.5;
      if (y < 0.3) y = 7.9;
      else if (y > 8.1) y = 0.4;
      if (z < -11.8) z = -6.7;
      else if (z > -6.65) z = -11.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 7g. 窗格折射柔光晕呼吸
    tmpCol.copy(colSunWarm);
    if (dusk > 0.01) tmpCol.lerp(colDuskPeach, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colNightMoon, night * 0.80);
    const glowBase = 0.18 + sun * 0.16 + dusk * 0.14 + night * 0.09 + lightning * 0.38;
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const breathe = 0.90 + 0.10 * Math.sin(elapsed * 1.85 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.68, glowBase * (wg.isCenter ? 1.15 : 0.95) * breathe);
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
