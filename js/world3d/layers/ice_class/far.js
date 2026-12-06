/**
 * js/world3d/layers/ice_class/far.js
 * Squad S6 远景层专精增强 — 阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 后墙 4 扇哥特霜花高窗与中央玫瑰花窗无损实景透窗开孔 + 厚石窗洞内衬 + 分段腰线（dispose 100% 复原）
 * 2. 后墙外侧（全弧严格 z <= -16.1 < -11.6 - 1.5）微弧雪峰全景画幅 ice_class_far.webp（fallbackType: 'academy'）
 * 3. 窗外 3D 视差建筑与极寒远景：雪檐冰棱、远方扶壁、雪松剪影、自定义 GLSL 冰峰雾带/极光辉光、窗外漂雪与星尘
 * 4. 室内 4 扇高窗与中央玫瑰花窗斜洒的冰白×浅青×淡金体积光尘（H.createSunbeamDustMotes）与窗沿霜辉呼吸
 */

const BACK_WALL_Z = -11.6;

// 与 scenes/ice_class.js 中 4 扇哥特霜窗完全对齐的精确参数
const FROST_WINDOWS = [
  { x: -15.5, y: 4.95, w: 2.55, h: 6.1, az: 0.14 },
  { x: -9.5, y: 4.95, w: 2.55, h: 6.1, az: 0.14 },
  { x: 9.5, y: 4.95, w: 2.55, h: 6.1, az: -0.14 },
  { x: 15.5, y: 4.95, w: 2.55, h: 6.1, az: -0.14 },
];

const ROSE_WINDOW = { x: 0.0, y: 6.48, radius: 1.26 };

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
  group.name = 'ice_class_layer_far';

  // dispose() 时 100% 无损恢复 scenes/ice_class.js 原始可见性与材质状态
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // ---------------------------------------------------------------------------
  // 1. 探测 scenes/ice_class.js 既有后墙、腰线、4 扇霜窗、玫瑰花窗与窗霜层
  // ---------------------------------------------------------------------------
  const found = {
    backWall: null,
    dadoRail: null,
    gothicPanes: [],
    frostOverlays: [],
    roseDisc: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 后墙主平面：PlaneGeometry(52, 11.6) at (0, 5.4, -11.6)
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 52) < 0.25 &&
        Math.abs((params.height || 0) - 11.6) < 0.25 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.25
      ) {
        found.backWall = obj;
        return;
      }

      // 后墙横贯腰线：BoxGeometry(52, 0.14, 0.22) at (0, 2.35, -11.48)
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 52) < 0.25 &&
        Math.abs((params.height || 0) - 0.14) < 0.04 &&
        Math.abs(tmpWorld.y - 2.35) < 0.12 &&
        Math.abs(tmpWorld.z - (-11.48)) < 0.2
      ) {
        found.dadoRail = obj;
        return;
      }

      // 4 扇窗面六角冰花透明覆层：PlaneGeometry(2.5, 6.02) at z = -11.33（仅只读感知深霜态）
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.5) < 0.08 &&
        Math.abs((params.height || 0) - 6.02) < 0.08 &&
        Math.abs(tmpWorld.z - (-11.33)) < 0.25 &&
        obj.material
      ) {
        found.frostOverlays.push(obj);
        return;
      }

      // 4 扇哥特霜窗彩色玻璃主体：createGothicWindow 使用 ShapeGeometry 嵌于 (wx, 4.95, -11.465)
      if (
        (gType === 'ShapeGeometry' ||
          (gType === 'PlaneGeometry' &&
            Math.abs((params.width || 0) - 2.55) < 0.08 &&
            Math.abs((params.height || 0) - 6.1) < 0.08)) &&
        Math.abs(tmpWorld.z - (-11.465)) < 0.35 &&
        Math.abs(tmpWorld.y - 4.95) < 0.65 &&
        FROST_WINDOWS.some((w) => Math.abs(tmpWorld.x - w.x) < 0.55) &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        (obj.material.userData?.isIceClassGothicGlass || obj.material.map || obj.material.emissiveMap)
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      // 中央哥特玫瑰花窗玻璃盘：CircleGeometry(1.26*0.99) at (0, 6.48, -11.40)
      if (
        gType === 'CircleGeometry' &&
        Math.abs((params.radius || 0) - ROSE_WINDOW.radius) < 0.22 &&
        Math.abs(tmpWorld.x) < 0.3 &&
        Math.abs(tmpWorld.y - ROSE_WINDOW.y) < 0.35 &&
        Math.abs(tmpWorld.z - (-11.40)) < 0.30 &&
        obj.material
      ) {
        found.roseDisc = obj;
      }
    });
  }
  group.userData.farProbeMatched = {
    backWall: !!found.backWall,
    dadoRail: !!found.dadoRail,
    gothicPanes: found.gothicPanes.length,
    frostOverlays: found.frostOverlays.length,
    roseDisc: !!found.roseDisc,
  };

  // 共享深石窗洞内衬、雪瓷外檐与凝霜琉璃材质（无 DOM 环境下安全降级为 null）
  const safeTex = (fn) => { try { return fn(); } catch (_) { return null; } };
  const ashlarBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const ashlarRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e6f5,
    bumpMap: ashlarBump,
    bumpScale: 0.024,
    roughnessMap: ashlarRough,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.22,
    metalness: 0.86,
  }));
  const exteriorIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf4ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.78,
  }));

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 无损重建开孔后墙：精准切出 4 扇尖拱霜窗 + 1 扇中央圆形玫瑰花窗，1:1 保留原雪瓷石墙 UV
  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallMinX = -26.0;
    const wallW = 52.0;
    const wallMinY = -0.4;
    const wallH = 11.6;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY + wallH);
    wallShape.lineTo(wallMinX, wallMinY + wallH);
    wallShape.closePath();

    const revealDepth = 0.56;
    const revealZ = BACK_WALL_Z - 0.26;
    const revThick = 0.09;

    for (let i = 0; i < FROST_WINDOWS.length; i++) {
      const ws = FROST_WINDOWS[i];
      // 与 createGothicWindow(2.55, 6.1) @ y=4.95（bottomY=1.90, springY=7.085, apexY=9.074）严格毫米级同心内缩，零角缝
      const halfOpenW = 1.25;
      const x0 = ws.x - halfOpenW;
      const x1 = ws.x + halfOpenW;
      const yBot = 1.92;
      const ySpring = 7.085;
      const yApex = 9.05;
      const ctrlY = ySpring + (yApex - ySpring) * 0.62;

      // 尖拱哥特窗洞开孔（直立窗身 + 尖拱顶，完整透出雪峰蓝天且零肩缝）
      const winHole = new THREE.Path();
      winHole.moveTo(x0, yBot);
      winHole.lineTo(x0, ySpring);
      winHole.quadraticCurveTo(x0, ctrlY, ws.x, yApex);
      winHole.quadraticCurveTo(x1, ctrlY, x1, ySpring);
      winHole.lineTo(x1, yBot);
      winHole.closePath();
      wallShape.holes.push(winHole);

      // 厚石窗洞四壁内衬与尖拱内套（消除单面薄纸片穿帮）
      const jambH = ySpring - yBot;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revThick, jambH + 0.06, revealDepth));
      const sillGeo = tracker.geo(new THREE.BoxGeometry(halfOpenW * 2 + 0.18, revThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revThick * 0.45, (yBot + ySpring) * 0.5, revealZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revThick * 0.45, (yBot + ySpring) * 0.5, revealZ);
      const botRev = new THREE.Mesh(sillGeo, revealStoneMat);
      botRev.position.set(ws.x, yBot - revThick * 0.45, revealZ);

      // 尖拱石砌内券衬圈（ExtrudeGeometry 沿 Z 向延展 0.56m）
      const archRingShape = new THREE.Shape();
      const outW = halfOpenW + revThick;
      const outApex = yApex + revThick;
      const outCtrlY = ySpring + (outApex - ySpring) * 0.62;
      archRingShape.moveTo(-outW, ySpring);
      archRingShape.quadraticCurveTo(-outW, outCtrlY, 0, outApex);
      archRingShape.quadraticCurveTo(outW, outCtrlY, outW, ySpring);
      archRingShape.lineTo(halfOpenW, ySpring);
      archRingShape.quadraticCurveTo(halfOpenW, ctrlY, 0, yApex);
      archRingShape.quadraticCurveTo(-halfOpenW, ctrlY, -halfOpenW, ySpring);
      archRingShape.closePath();
      const soffitGeo = tracker.geo(new THREE.ExtrudeGeometry(archRingShape, {
        depth: revealDepth,
        bevelEnabled: false,
        curveSegments: 16,
      }));
      soffitGeo.translate(0, 0, -revealDepth * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(ws.x, 0, revealZ);

      // 深窗洞外侧冰银细横楣（仅于起拱线 ySpring 轻衬建筑纵深，不横切中央雪峰景框）
      const outerH2 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(halfOpenW * 2, 0.036, 0.06)),
        revealSilverMat
      );
      outerH2.position.set(ws.x, ySpring, BACK_WALL_Z - 0.36);

      group.add(leftRev, rightRev, botRev, soffit, outerH2);
    }

    // 中央哥特玫瑰花窗圆形透光开孔与深石圆筒内衬
    const roseHoleR = ROSE_WINDOW.radius - 0.05;
    const roseHole = new THREE.Path();
    roseHole.absarc(ROSE_WINDOW.x, ROSE_WINDOW.y, roseHoleR, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    const roseBarrelGeo = tracker.geo(
      new THREE.CylinderGeometry(roseHoleR, roseHoleR, revealDepth, 32, 1, true)
    );
    roseBarrelGeo.rotateX(Math.PI * 0.5);
    const roseBarrel = new THREE.Mesh(roseBarrelGeo, revealStoneMat);
    roseBarrel.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, revealZ);
    group.add(roseBarrel);

    const piercedWallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 18));
    remapWallUv(piercedWallGeo, wallMinX, wallW, wallMinY, wallH);
    // 复用 scenes/ice_class.js 原墙体材质（严禁交由 tracker.mat 销毁）
    const piercedWall = new THREE.Mesh(piercedWallGeo, found.backWall.material);
    piercedWall.position.set(0, 0, BACK_WALL_Z);
    piercedWall.receiveShadow = true;
    group.add(piercedWall);
  }

  // 1b. 将横穿 4 扇高窗下沿的 dadoRail(y=2.35) 拆分为 5 段避窗实心石腰线，彻底消除穿窗横梁瑕疵
  if (found.dadoRail) {
    hideTemporarily(found.dadoRail);
    const dadoSpans = [
      { x0: -26.0, x1: -16.84 },
      { x0: -14.16, x1: -10.84 },
      { x0: -8.16, x1: 8.16 },
      { x0: 10.84, x1: 14.16 },
      { x0: 16.84, x1: 26.0 },
    ];
    for (let i = 0; i < dadoSpans.length; i++) {
      const sp = dadoSpans[i];
      const seg = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(sp.x1 - sp.x0, 0.14, 0.22)),
        found.dadoRail.material
      );
      seg.position.set((sp.x0 + sp.x1) * 0.5, 2.35, -11.48);
      group.add(seg);
    }
  }

  // 1c. 彩绘边框 + 澄澈半透中窗透景贴图：保留外缘精致冰蓝彩璃边饰，中央双尖拱窗心极通透映出 ice_class_far.webp 雪峰全景
  function makeLancetBorderAlphaTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');

    // 外围哥特尖拱彩璃画框默认高不透明度（清晰保留圣礼拜堂级钴蓝金边纹饰）
    g.fillStyle = '#e8e8e8';
    g.fillRect(0, 0, w, h);

    // 挖空左右双尖拱清晰观景窗心（仅留约 13% 清冷霜蓝滤光，100% 透见窗外雪峰与冬空！）
    g.fillStyle = '#222222';
    const panes = [
      [34, 120],
      [136, 222],
    ];
    for (let p = 0; p < panes.length; p++) {
      const x0 = panes[p][0];
      const x1 = panes[p][1];
      const xm = (x0 + x1) * 0.5;
      g.beginPath();
      g.moveTo(x0, 456);
      g.lineTo(x0, 168);
      g.quadraticCurveTo(x0, 122, xm, 96);
      g.quadraticCurveTo(x1, 122, x1, 168);
      g.lineTo(x1, 456);
      g.closePath();
      g.fill();
    }

    // 拱顶中央三叶玫瑰透光眼（轻透雪山高空）
    g.beginPath();
    g.arc(w * 0.5, 58, 26, 0, Math.PI * 2);
    g.fillStyle = '#505050';
    g.fill();

    // 窗心极细菱形铅条暗影（保留古典学院琉璃工艺感而不遮挡雪峰轮廓）
    g.strokeStyle = 'rgba(130, 130, 130, 0.55)';
    g.lineWidth = 1.4;
    for (let y = 160; y <= 440; y += 56) {
      g.beginPath();
      g.moveTo(34, y);
      g.lineTo(120, y);
      g.moveTo(136, y);
      g.lineTo(222, y);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const lancetAlphaTex = makeLancetBorderAlphaTex();
  const translucentGlassMats = [];
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const mat = found.gothicPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      alphaMap: mat.alphaMap,
      depthWrite: mat.depthWrite,
      emissiveIntensity: mat.emissiveIntensity,
    };
    mat.transparent = true;
    mat.alphaMap = lancetAlphaTex;
    mat.opacity = lancetAlphaTex ? 0.92 : 0.22;
    mat.depthWrite = false;
    mat.emissiveIntensity = Math.min(0.90, Math.max(0.72, prev.emissiveIntensity || 0.80));
    mat.needsUpdate = true;
    translucentGlassMats.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.alphaMap = prev.alphaMap;
      mat.depthWrite = prev.depthWrite;
      mat.emissiveIntensity = prev.emissiveIntensity;
      mat.needsUpdate = true;
    });
  }

  let roseGlassMat = null;
  if (found.roseDisc && found.roseDisc.material) {
    const mat = found.roseDisc.material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
      emissiveIntensity: mat.emissiveIntensity,
    };
    mat.transparent = true;
    mat.opacity = 0.58;
    mat.depthWrite = false;
    mat.emissiveIntensity = Math.min(0.92, Math.max(0.72, prev.emissiveIntensity || 0.82));
    mat.needsUpdate = true;
    roseGlassMat = mat;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.emissiveIntensity = prev.emissiveIntensity;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外微弧雪峰全景画幅（assets/world3d/backdrops/ice_class_far.webp）
  //    几何校核：width=84, curveRadius=118 => 弧端最前处 z = -16.10m < BACK_WALL_Z - 1.5 (-13.10m)
  //    高度 24.5m、中心 y = 7.65，精准使雪峰主峰落入 4 扇高窗与中央玫瑰花窗透景视线中央，且严格控亮防泛白过曝
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/ice_class_far.webp',
    fallbackType: 'academy',
    width: 84,
    height: 24.5,
    curveRadius: 118,
    fog: true,
    opacity: 1.0,
    tint: 0xecf6ff,
    edgeFade: false,
    emissiveIntensity: 0.42,
    parallax: 0.11,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 7.65, -23.5);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 3. 窗外 3D 立体视差景深：雪覆外窗檐冰棱、哥特外扶壁与低矮覆雪冷杉叶簇
  //    严格布置于 z ∈ [-12.6, -19.0]，高度压低至 y <= 2.55 绝不遮挡纯白雪峰与蓝天
  // ---------------------------------------------------------------------------
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'ice_class_exterior_alpine_far';
  group.add(exteriorGroup);

  const extStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9e6f5,
    bumpMap: ashlarBump,
    bumpScale: 0.025,
    roughness: 0.62,
    metalness: 0.05,
  }));
  const extSnowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.18,
    roughness: 0.68,
    metalness: 0.02,
  }));

  // 3a. 窗外连续雪覆石檐廊与剔透冰棱（z = -12.65 ~ -13.2，左右漫游产生强烈窗景视差）
  const extLedge = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(44.0, 0.34, 1.35)),
    extStoneMat
  );
  extLedge.position.set(0, 1.58, -12.85);
  const extLedgeSnow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(43.6, 0.14, 1.24)),
    extSnowCapMat
  );
  extLedgeSnow.position.set(0, 1.79, -12.88);
  exteriorGroup.add(extLedge, extLedgeSnow);

  // 窗间外侧哥特扶壁柱（置于窗间实墙后方 x = ±12.5, ±18.6，绝不遮挡窗洞视线）
  const buttressGeo = tracker.geo(new THREE.BoxGeometry(0.95, 10.6, 1.65));
  const buttressCapGeo = tracker.geo(new THREE.ConeGeometry(0.74, 1.45, 4));
  [-18.6, -12.5, 12.5, 18.6].forEach((bx) => {
    const bt = new THREE.Mesh(buttressGeo, extStoneMat);
    bt.position.set(bx, 5.2, -13.15);
    const cap = new THREE.Mesh(buttressCapGeo, extSnowCapMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.position.set(bx, 11.2, -13.15);
    exteriorGroup.add(bt, cap);
  });

  // 4 扇高窗外上檐垂挂细长晶莹冰棱（精确贴合窗外石拱顶 ySpring=7.085, yApex=9.05）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.52, 6));
  icicleGeo.rotateX(Math.PI);
  for (let i = 0; i < FROST_WINDOWS.length; i++) {
    const ws = FROST_WINDOWS[i];
    const icicleOffsets = [-0.92, -0.58, -0.22, 0.24, 0.62, 0.94];
    const ySpring = 7.085;
    const yApex = 9.05;
    const ctrlY = ySpring + (yApex - ySpring) * 0.62;
    for (let k = 0; k < icicleOffsets.length; k++) {
      const ox = icicleOffsets[k];
      const u = Math.min(0.98, Math.abs(ox) / 1.25);
      const t = Math.sqrt(Math.max(0, 1 - u));
      const oneMinusT = 1 - t;
      const archY = oneMinusT * oneMinusT * ySpring + 2 * oneMinusT * t * ctrlY + t * t * yApex;
      const lenScale = 0.64 + ((i * 5 + k * 3) % 5) * 0.16;
      const icicle = new THREE.Mesh(icicleGeo, exteriorIceMat);
      icicle.position.set(ws.x + ox, archY - 0.16 * lenScale, -12.18);
      icicle.scale.set(0.82, lenScale, 0.82);
      exteriorGroup.add(icicle);
    }
  }

  // 3b. 窗外低矮覆雪冷杉叶簇（采用高精 H.createLayeredFoliageCluster snowPine，零硬圆锥树！）
  //     严格控制梢顶于 y <= 2.55，轻衬窗底雪檐而不遮挡远景纯白雪峰与蓝天
  const extPineFoliage = [];
  const pineSpots = [
    { x: -17.6, z: -15.6, s: 0.92, seed: 21 },
    { x: -13.9, z: -16.2, s: 0.85, seed: 33 },
    { x: -11.2, z: -15.8, s: 0.88, seed: 47 },
    { x: -7.8, z: -16.1, s: 0.84, seed: 59 },
    { x: 7.9, z: -16.0, s: 0.84, seed: 71 },
    { x: 11.1, z: -15.8, s: 0.88, seed: 83 },
    { x: 14.0, z: -16.2, s: 0.86, seed: 95 },
    { x: 17.8, z: -15.6, s: 0.92, seed: 109 },
  ];
  for (let i = 0; i < pineSpots.length; i++) {
    const ps = pineSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: 2.35 * ps.s,
      height: 1.72 * ps.s,
      depth: 1.85 * ps.s,
      layers: isSoftware ? 5 : 7,
      color: 0xeaf5ff,
      swayAmp: 0.032,
      withShadow: false,
      seed: ps.seed,
    });
    cluster.position.set(ps.x, 0.88, ps.z);
    exteriorGroup.add(cluster);
    extPineFoliage.push(cluster);
  }

  // 3c. 窗外纯白雪峰冰雾飘带与高空极寒冷辉过渡光幕（z = -14.8，克制通透不遮雪峰，零每帧 GC）
  const glacialMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xdcf2ff) },
      uAuroraColor: { value: new THREE.Color(0x7dd3fc) },
      uMistOpacity: { value: 0.13 },
      uAuroraStrength: { value: 0.12 },
      uFrostBoost: { value: 0.0 },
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
      uniform vec3 uAuroraColor;
      uniform float uMistOpacity;
      uniform float uAuroraStrength;
      uniform float uFrostBoost;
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
        // 下半段：沿雪峰山谷舒缓流淌的乳白冰雾飘带
        float n1 = noise(vec2(vUv.x * 5.2 + uTime * 0.075, vUv.y * 3.1));
        float n2 = noise(vec2(vUv.x * 10.4 - uTime * 0.05 + 2.3, vUv.y * 5.5));
        float ribbon = smoothstep(0.24, 0.82, n1 * 0.66 + n2 * 0.34);
        float valleyBand = smoothstep(0.68, 0.08, vUv.y) * smoothstep(0.0, 0.16, vUv.y);
        float mistAlpha = ribbon * valleyBand * (uMistOpacity + uFrostBoost * 0.16);

        // 上半段：极寒冷辉与淡青雪空丝带（夜晚与深霜态自然流光）
        float curtain = sin(vUv.x * 11.0 + uTime * 0.24 + sin(vUv.y * 4.2 - uTime * 0.16));
        float auroraBand = smoothstep(0.45, 0.88, vUv.y) * (0.48 + 0.52 * curtain);
        float auroraAlpha = max(0.0, auroraBand) * (uAuroraStrength + uFrostBoost * 0.24);

        vec3 col = mix(uMistColor, uAuroraColor, clamp(auroraAlpha / max(0.001, mistAlpha + auroraAlpha), 0.0, 1.0));
        float alpha = clamp(mistAlpha + auroraAlpha, 0.0, 0.72);

        if (uLightning > 0.01) {
          col += vec3(0.86, 0.94, 1.0) * uLightning * 0.62;
          alpha = min(0.88, alpha + uLightning * 0.2);
        }

        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const glacialMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(58, 15.0)),
    glacialMistMat
  );
  glacialMistPlane.position.set(0, 6.2, -14.8);
  group.add(glacialMistPlane);

  // ---------------------------------------------------------------------------
  // 4. R7 体积光尘与窗外漂雪星尘：窗外微雪 + 窗外冰星尘 + 室内斜洒冰花微尘
  // ---------------------------------------------------------------------------
  const moteHandles = [];
  const moteScale = isSoftware ? 0.65 : 1.0;

  // 4a. 沿 4 扇澄蓝霜窗斜射静室的轻盈微尘束（克制通透，不糊窗景）
  for (let i = 0; i < FROST_WINDOWS.length; i++) {
    const ws = FROST_WINDOWS[i];
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(36 * moteScale),
      width: ws.w * 1.12,
      height: 5.8,
      depth: 3.6,
      colors: [0xf4faff, 0xbae6fd, 0x7dd3fc, 0xfff3cb],
      size: 16,
      opacity: 0.36,
      speed: 0.22,
      seed: 409 + i * 37,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.45,
      ws.y - 1.35,
      -8.25
    );
    beamMotes.group.rotation.set(0.42, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.36, kind: 'interior' });
  }

  // 4b. 中央哥特玫瑰花窗斜洒的冰青淡金微尘束
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(38 * moteScale),
    width: 2.8,
    height: 5.2,
    depth: 3.8,
    colors: [0xf8fcff, 0xbae6fd, 0x93c5fd, 0xfff1c6],
    size: 17,
    opacity: 0.34,
    speed: 0.20,
    seed: 613,
  });
  roseMotes.group.position.set(0, 4.55, -7.85);
  roseMotes.group.rotation.set(0.44, 0, -0.04);
  group.add(roseMotes.group);
  moteHandles.push({ handle: roseMotes, baseOpacity: 0.34, kind: 'interior' });

  // 4c. 窗外远景极寒冰星尘（z = -15.8，映衬雪峰冰空与玫瑰花窗透景）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(115 * moteScale),
    width: 46,
    height: 11.4,
    depth: 3.8,
    colors: [0xf8fcff, 0xbae6fd, 0x7dd3fc, 0xe0e7ff],
    size: 25,
    opacity: 0.68,
    speed: 0.18,
    seed: 827,
  });
  extStarMotes.group.position.set(0, 6.4, -15.8);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.68, kind: 'exterior' });

  // 4d. 窗外飘雪粒子池（z ∈ [-13.6, -18.6]，零每帧分配）
  const snowCount = Math.round(160 * moteScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let rngState = 61209;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 46;
    snowPos[i3 + 1] = 0.6 + nextRand() * 11.6;
    snowPos[i3 + 2] = -13.6 - nextRand() * 5.0;
    snowVel[i3] = -0.24 - nextRand() * 0.28;
    snowVel[i3 + 1] = -0.38 - nextRand() * 0.48;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: glowTex,
    color: 0xeef8ff,
    size: 0.34,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // 4e. 4 扇高窗与玫瑰花窗极克制清冷辉晕（严格 opacity <= 0.08，彻底杜绝 #FFFFFF 死白过曝）
  const winGlowSprites = [];
  for (let i = 0; i < FROST_WINDOWS.length; i++) {
    const ws = FROST_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x9bd6ff,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y + 0.2, -11.45);
    sp.scale.set(ws.w * 1.65, ws.h * 1.05, 1);
    group.add(sp);
    winGlowSprites.push({ mat: spMat, phase: i * 1.45, baseOp: 0.05 });
  }
  {
    const roseSpMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x9bd6ff,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const roseSp = new THREE.Sprite(roseSpMat);
    roseSp.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, -11.46);
    roseSp.scale.set(ROSE_WINDOW.radius * 2.4, ROSE_WINDOW.radius * 2.4, 1);
    group.add(roseSp);
    winGlowSprites.push({ mat: roseSpMat, phase: 2.8, baseOp: 0.05 });
  }

  // ---------------------------------------------------------------------------
  // 5. 预分配零 GC 颜色缓存与帧更新（昼夜×天气×深霜态平滑联动）
  // ---------------------------------------------------------------------------
  const colMistDawn = new THREE.Color(0xe0f3ff);
  const colMistDusk = new THREE.Color(0xf6d8cf);
  const colMistNight = new THREE.Color(0x4b74b8);

  const colAuroraDawn = new THREE.Color(0x93d8ff);
  const colAuroraDusk = new THREE.Color(0xc4b5fd);
  const colAuroraNight = new THREE.Color(0x67e8f9);

  const colSnowIce = new THREE.Color(0xf0f9ff);
  const colSnowDusk = new THREE.Color(0xffe5d0);
  const colSnowNight = new THREE.Color(0xa5d8ff);

  const colWinDawn = new THREE.Color(0xdcf3ff);
  const colWinDusk = new THREE.Color(0xffdfc2);
  const colWinNight = new THREE.Color(0x7dd3fc);

  const colBackdropEmDawn = new THREE.Color(0xeaf5ff);
  const colBackdropEmDusk = new THREE.Color(0xffdfc8);
  const colBackdropEmNight = new THREE.Color(0x88b4f0);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function sampleDeepFrostMix() {
    if (found.frostOverlays.length > 0 && found.frostOverlays[0].material) {
      const op = found.frostOverlays[0].material.opacity || 0.26;
      return THREE.MathUtils.clamp((op - 0.30) / 0.26, 0, 1);
    }
    return 0;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;
    const frostMix = sampleDeepFrostMix();

    // 5a. 更新窗外雪峰弧幕（相机 X 视差 + 克制自然色调，雪峰明暗清晰零死白过曝）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -9.5, camMeta.maxX ?? 9.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpColA.copy(colBackdropEmDawn);
      if (dusk > 0.01) tmpColA.lerp(colBackdropEmDusk, dusk * 0.52);
      if (night > 0.01) tmpColA.lerp(colBackdropEmNight, night * 0.72);
      backdrop.material.emissive.copy(tmpColA);
      backdrop.material.emissiveIntensity = Math.min(
        0.64,
        0.40 + sun * 0.14 + dusk * 0.08 + night * 0.12 + frostMix * 0.06 + lightning * 0.28
      );
    }

    // 5b. 同步高窗彩框半透琉璃微调（alphaMap 保留精致外缘彩窗边框 + 窗心清透赏雪峰）
    const targetPaneOp = lancetAlphaTex
      ? Math.min(0.98, 0.90 + frostMix * 0.06 + night * 0.02)
      : (0.20 + frostMix * 0.12 + night * 0.04);
    for (let i = 0; i < translucentGlassMats.length; i++) {
      translucentGlassMats[i].opacity = targetPaneOp;
    }
    if (roseGlassMat) {
      roseGlassMat.opacity = Math.min(0.72, 0.56 + frostMix * 0.10 + night * 0.04);
    }

    // 5c. 窗外冰雾飘带与高空极寒冷辉 Shader
    tmpColA.copy(colMistDawn);
    if (dusk > 0.01) tmpColA.lerp(colMistDusk, dusk * 0.58);
    if (night > 0.01) tmpColA.lerp(colMistNight, night * 0.8);

    tmpColB.copy(colAuroraDawn);
    if (dusk > 0.01) tmpColB.lerp(colAuroraDusk, dusk * 0.62);
    if (night > 0.01) tmpColB.lerp(colAuroraNight, night * 0.78);

    glacialMistMat.uniforms.uTime.value = elapsed;
    glacialMistMat.uniforms.uMistColor.value.copy(tmpColA);
    glacialMistMat.uniforms.uAuroraColor.value.copy(tmpColB);
    glacialMistMat.uniforms.uMistOpacity.value = 0.11 + fog * 0.26 + dusk * 0.05 + night * 0.07;
    glacialMistMat.uniforms.uAuroraStrength.value = 0.09 + night * 0.24 + dusk * 0.11;
    glacialMistMat.uniforms.uFrostBoost.value = frostMix;
    glacialMistMat.uniforms.uLightning.value = lightning;

    // 窗外覆雪冷杉叶簇随山风轻拂
    for (let i = 0; i < extPineFoliage.length; i++) {
      extPineFoliage[i].update(elapsed + i * 0.6, e);
    }

    // 5d. 窗外冰棱随深霜态微增寒晶折射辉光
    exteriorIceMat.emissiveIntensity = 0.20 + frostMix * 0.42 + night * 0.22 + lightning * 0.5;

    // 5e. 室内外体积光尘群
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          const extScale = 0.72 + night * 0.44 + dusk * 0.22 + sun * 0.16 + frostMix * 0.24;
          uOp.value = Math.min(0.95, item.baseOpacity * extScale);
        } else {
          uOp.value = Math.min(0.95, uOp.value * (1.0 + frostMix * 0.25));
        }
      }
    }

    // 5f. 窗外飘雪星尘更新（零 GC）
    tmpColA.copy(colSnowIce);
    if (dusk > 0.01) tmpColA.lerp(colSnowDusk, dusk * 0.42);
    if (night > 0.01) tmpColA.lerp(colSnowNight, night * 0.55);
    snowMat.color.copy(tmpColA);
    snowMat.opacity = Math.min(0.9, 0.52 + night * 0.2 + fog * 0.16 + frostMix * 0.16);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.3;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.26) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.65 + ph) * 0.08) * safeDt;

      if (y < 0.4) y = 12.1;
      else if (y > 12.3) y = 0.5;
      if (x < -23.5) x = 23.5;
      else if (x > 23.5) x = -23.5;
      if (z < -18.7) z = -13.6;
      else if (z > -13.55) z = -18.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5g. 窗沿霜辉精灵极克制微呼吸（严格锁定 opacity <= 0.08，绝不泛白过曝）
    tmpColA.copy(colWinDawn);
    if (dusk > 0.01) tmpColA.lerp(colWinDusk, dusk * 0.65);
    if (night > 0.01) tmpColA.lerp(colWinNight, night * 0.72);
    const glowBoost = 0.85 + sun * 0.18 + dusk * 0.15 + night * 0.15 + frostMix * 0.2 + lightning * 0.25;
    for (let i = 0; i < winGlowSprites.length; i++) {
      const wg = winGlowSprites[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 1.9 + wg.phase);
      wg.mat.color.copy(tmpColA);
      wg.mat.opacity = Math.min(0.08, wg.baseOp * glowBoost * breathe);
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
