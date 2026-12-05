/**
 * js/world3d/layers/cafeteria/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 学院长厅食堂（cafeteria）— 远景暖晴高窗全景层（Far Layer）
 *
 * 设计契约（严格零 import，纯 LF，全资源 tracker 托管与可逆复原）：
 *   1. 可逆开窗改造：无损探测并暂隐基底实心后墙（backWall），以精确开孔的哥特五窗石墙替换
 *      （复用原墙材质并保持 1:1 UV 平铺），配厚石窗洞内衬与外层哥特细棂；同步将 5 扇哥特彩窗
 *      玻璃可逆调为通透半透琉璃，dispose() 100% 复原。
 *   2. 圣阿斯拉暖晴庭院全景弧幕（H.createPaintedBackdropPlane）：
 *      挂载 assets/world3d/backdrops/cafeteria_far.webp（合法 fallbackType: 'academy'），
 *      严格布置于后墙外侧（前缘 z < -9.5，零穿墙零漏边），随昼夜晨晴/暮霞/星夜与雾气平滑调色。
 *   3. 窗外学院雪庭视差层次：外侧石栏廊台、覆雪青松树冠与圣阿斯拉尖塔轮廓，在玩家横移漫游时
 *      透过 5 扇高窗产生清晰的 HD-2D 多层立体视差。
 *   4. 窗外晴空柔雾飘带 + 窗外微光尘 + 5 道沿高窗斜倾入厅的暖金午后尘光（H.createSunbeamDustMotes），
 *      全帧零 GC。
 */

const BACK_WALL_Z = -5.8;
const BACK_WALL_FRONT_Z = -5.45;

// 与 cafeteria.js 后壁 5 扇哥特高窗（y = 6.2, z = -5.36, w = 2.5, h = 5.4）完全对齐
const GOTHIC_WINDOWS = [
  { x: -15.2, y: 6.2, w: 2.5, h: 5.4, theme: 'cobalt', angleZ: 0.14 },
  { x: -7.6, y: 6.2, w: 2.5, h: 5.4, theme: 'crimson', angleZ: 0.17 },
  { x: 0.0, y: 6.2, w: 2.5, h: 5.4, theme: 'crimson', angleZ: 0.20 },
  { x: 7.6, y: 6.2, w: 2.5, h: 5.4, theme: 'cobalt', angleZ: 0.16 },
  { x: 15.2, y: 6.2, w: 2.5, h: 5.4, theme: 'crimson', angleZ: 0.12 },
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 柔和暖晴晴空光雾飘带贴图（四边羽化无硬边，无 DOM 环境安全降级返回 null） */
function createWarmMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.20, 0.54, 0.22, 0.36, 0.42],
    [0.42, 0.48, 0.28, 0.42, 0.56],
    [0.64, 0.52, 0.26, 0.40, 0.50],
    [0.82, 0.56, 0.19, 0.34, 0.38],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [px, py, rx, ry, alpha] = puffs[i];
    ctx.save();
    ctx.translate(px * w, py * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(255, 250, 236, ${alpha})`);
    grad.addColorStop(0.5, `rgba(253, 232, 196, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(253, 232, 196, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 重新映射 ShapeGeometry UV 为 [0, 1] 矩形平铺，保持与原 BoxGeometry 后墙石纹无缝衔接 */
function remapWallUv(geo, minX, width, minY, height) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
  }
  uv.needsUpdate = true;
}

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -14, maxX: 14 };
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cafeteria_layer_far';

  // 所有对基底场景的可逆改动均登记至此，dispose() 100% 复原
  const restorers = [];

  // =========================================================================
  // 一、探测基底后墙与 5 扇哥特彩窗，执行可逆透窗改造（保留彩窗色彩同时透出全景）
  // =========================================================================
  const found = {
    backWall: null,
    gothicPanes: [],
  };

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 定位 cafeteria.js 主后壁：BoxGeometry(46, 13.0, 0.7) at (0, 6.5, -5.8)
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 46) < 0.2 &&
        Math.abs((params.height || 0) - 13.0) < 0.2 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.25
      ) {
        found.backWall = obj;
        return;
      }

      // 定位 5 扇哥特彩窗玻璃面：PlaneGeometry(2.5, 5.4) at y≈6.2, z≈-5.36
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.5) < 0.15 &&
        Math.abs((params.height || 0) - 5.4) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpWorld.y - 6.2) < 0.25 &&
        Math.abs(tmpWorld.z - (-5.36)) < 0.25
      ) {
        found.gothicPanes.push(obj);
      }
    });
  }

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6dccb,
    roughness: 0.66,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2be66,
    roughness: 0.30,
    metalness: 0.84,
  }));
  const outerGlassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfff8eb,
    emissive: new THREE.Color(0xffe0a8),
    emissiveIntensity: 0.10,
    roughness: 0.10,
    metalness: 0.04,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  }));

  // 1a. 可逆替换后壁为 5 扇哥特尖拱开孔石墙 + 深石窗洞内衬 + 外层哥特石棂
  if (found.backWall) {
    const prevVisible = found.backWall.visible;
    found.backWall.visible = false;
    restorers.push(() => {
      found.backWall.visible = prevVisible;
    });

    const wallMinX = -23.0;
    const wallWidth = 46.0;
    const wallMinY = 0.0;
    const wallHeight = 13.0;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    wallShape.lineTo(wallMinX, wallMinY + wallHeight);
    wallShape.closePath();

    const revealDepth = 0.72;
    const revealCenterZ = BACK_WALL_Z;
    const revealThick = 0.09;

    for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
      const ws = GOTHIC_WINDOWS[i];
      // 内缩 0.06m 严密藏于石窗框之后，任何斜角零漏缝
      const x0 = ws.x - ws.w * 0.5 + 0.06;
      const x1 = ws.x + ws.w * 0.5 - 0.06;
      const y0 = ws.y - ws.h * 0.5 + 0.06;
      const ySpring = ws.y + ws.h * 0.24;
      const yApex = ws.y + ws.h * 0.5 - 0.04;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, ySpring);
      hole.quadraticCurveTo(x0, ySpring + (yApex - ySpring) * 0.62, ws.x, yApex);
      hole.quadraticCurveTo(x1, ySpring + (yApex - ySpring) * 0.62, x1, ySpring);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 深窗洞两侧、底部与顶部厚石内壁
      const openW = x1 - x0;
      const sideH = ySpring - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, sideH + 0.12, revealDepth));
      const botGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.18, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.45, y0 + sideH * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.45, y0 + sideH * 0.5, revealCenterZ);
      const botRev = new THREE.Mesh(botGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.45, revealCenterZ);

      // 窗洞深处外层哥特竖棂、双层横档与鎏金窗芯饰条（前后双层窗格视差）
      const fullOpenH = yApex - y0 - 0.22;
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, fullOpenH, 0.075)),
        revealStoneMat
      );
      outerMullion.position.set(ws.x, y0 + fullOpenH * 0.5, BACK_WALL_Z - 0.22);

      const outerTransomA = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.075)),
        revealStoneMat
      );
      outerTransomA.position.set(ws.x, y0 + fullOpenH * 0.36, BACK_WALL_Z - 0.22);

      const outerTransomB = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.075)),
        revealStoneMat
      );
      outerTransomB.position.set(ws.x, ySpring - 0.04, BACK_WALL_Z - 0.22);

      const goldBar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.02, 0.028, 0.085)),
        revealGoldMat
      );
      goldBar.position.set(ws.x, ySpring - 0.04, BACK_WALL_Z - 0.18);

      const outerSheen = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(openW, fullOpenH)),
        outerGlassSheenMat
      );
      outerSheen.position.set(ws.x, y0 + fullOpenH * 0.5, BACK_WALL_Z - 0.26);

      group.add(leftRev, rightRev, botRev, outerMullion, outerTransomA, outerTransomB, goldBar, outerSheen);
    }

    const perforatedGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 14));
    remapWallUv(perforatedGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    // 复用原后壁材质（不交由 tracker.mat 托管，防止提前销毁 cafeteria.js 材质）
    const perforatedWall = new THREE.Mesh(perforatedGeo, found.backWall.material);
    perforatedWall.position.set(0, 0, BACK_WALL_FRONT_Z);
    perforatedWall.receiveShadow = true;
    group.add(perforatedWall);
  }

  // 1b. 将基底 5 扇彩窗玻璃可逆调为通透半透彩璃，让暖晴全景窗外风光跃然入厅
  const translucentPanes = [];
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const mat = found.gothicPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.22;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentPanes.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // =========================================================================
  // 二、圣阿斯拉暖晴高窗全景弧幕（H.createPaintedBackdropPlane）
  //     几何校核：width=78, curveRadius=118 => thetaMax=0.3305 rad =>
  //     前凸 deltaZ = (1 - cos(0.3305)) * 118 = 6.38m；中心 z = -16.4 =>
  //     前缘最前处 z = -10.02 < -6.15 - 1.2 (-7.35)，全幅零穿墙、零漏边。
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/cafeteria_far.webp',
    fallbackType: 'academy',
    width: 78,
    height: 28,
    curveRadius: 118,
    fog: false,
    edgeFade: false,
    opacity: 1.0,
    tint: 0xfffaf0,
    emissiveIntensity: 0.62,
    parallax: 0.14,
    segsX: 40,
    segsY: 6,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 8.2, -16.4);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop.group);

  // =========================================================================
  // 三、窗外圣阿斯拉晴空雪庭视差层次（z ∈ [-8.2, -11.4]，高精度雪松叶簇，零低模锥树）
  // =========================================================================
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'cafeteria_exterior_courtyard_parallax';
  group.add(exteriorGroup);

  const extStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0e9dc,
    emissive: new THREE.Color(0xfff1d6),
    emissiveIntensity: 0.18,
    roughness: 0.60,
    metalness: 0.05,
  }));

  // 窗外回廊低石栏（位于窗台外下方，绝不遮挡高窗全景天际线）
  const parapetRail = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(44, 0.22, 0.34)),
    extStoneMat
  );
  parapetRail.position.set(0, 3.35, -8.35);
  exteriorGroup.add(parapetRail);

  const balusterGeo = tracker.geo(new THREE.CylinderGeometry(0.05, 0.065, 1.05, 8));
  for (let bx = -19.5; bx <= 19.5; bx += 1.25) {
    const bal = new THREE.Mesh(balusterGeo, extStoneMat);
    bal.position.set(bx, 2.75, -8.35);
    exteriorGroup.add(bal);
  }

  // 窗外两翼及柱间高精度覆雪雪松梢（H.createLayeredFoliageCluster snowPine，留空每扇高窗中央赏景视野）
  const exteriorPines = [];
  const courtyardTrees = [
    { x: -18.4, z: -9.8, y: 3.1, w: 3.2, h: 3.6, d: 2.2, seed: 701 },
    { x: -11.4, z: -10.3, y: 3.2, w: 3.4, h: 3.9, d: 2.4, seed: 709 },
    { x: -3.8, z: -10.1, y: 3.0, w: 3.0, h: 3.5, d: 2.2, seed: 719 },
    { x: 3.8, z: -10.2, y: 3.1, w: 3.1, h: 3.6, d: 2.2, seed: 727 },
    { x: 11.4, z: -9.9, y: 3.2, w: 3.4, h: 3.9, d: 2.4, seed: 733 },
    { x: 18.2, z: -10.4, y: 3.1, w: 3.2, h: 3.6, d: 2.2, seed: 743 },
  ];
  for (let i = 0; i < courtyardTrees.length; i++) {
    const t = courtyardTrees[i];
    const pine = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: t.w,
      height: t.h,
      depth: t.d,
      layers: isSoftware ? 5 : 7,
      seed: t.seed,
      color: 0xf4f9ff,
      swayAmp: 0.032,
      withShadow: false,
    });
    pine.position.set(t.x, t.y, t.z);
    exteriorGroup.add(pine);
    exteriorPines.push(pine);
  }

  // =========================================================================
  // 四、窗外晴空柔雾飘带 + 高窗暖阳晕光 + 窗外/窗内暖金斜阳尘光（H.createSunbeamDustMotes）
  // =========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistTex = createWarmMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -15.5, y: 5.6, z: -11.2, w: 22, h: 5.4, baseOp: 0.17, phase: 0.4 },
      { x: 0.0, y: 6.4, z: -11.6, w: 28, h: 6.2, baseOp: 0.19, phase: 1.9 },
      { x: 15.5, y: 5.8, z: -11.2, w: 22, h: 5.4, baseOp: 0.17, phase: 3.4 },
      { x: -7.5, y: 8.8, z: -12.1, w: 24, h: 5.2, baseOp: 0.13, phase: 4.7 },
      { x: 8.2, y: 9.0, z: -12.0, w: 24, h: 5.2, baseOp: 0.13, phase: 5.8 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xfff2da,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -4;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 5 扇哥特高窗柔和透光天穹光晕（Additive Sprite，零新增 PointLight）
  const windowHalos = [];
  if (glowTex) {
    for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
      const ws = GOTHIC_WINDOWS[i];
      const hMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: ws.theme === 'crimson' ? 0xffdf9e : 0xdbeafe,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(hMat);
      sp.position.set(ws.x, ws.y + 0.25, -5.62);
      sp.scale.set(ws.w * 2.1, ws.h * 1.35, 1);
      group.add(sp);
      windowHalos.push({ mat: hMat, theme: ws.theme, phase: i * 1.15 });
    }
  }

  // 体积光尘系统（H.createSunbeamDustMotes）：窗外暖晴光尘 + 5 道沿高窗斜洒入厅的金色尘光
  const moteDensity = isSoftware ? 0.62 : 1.0;
  const moteEntries = [];

  // 4a. 窗外柔光晴空微尘带（z = -9.4，透过高窗闪烁漂浮）
  const exteriorMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(96 * moteDensity),
    width: 40,
    height: 8.5,
    depth: 3.6,
    colors: [0xfff6dc, 0xffe4a0, 0xfef3c7, 0xbae6fd],
    size: 25,
    opacity: 0.66,
    speed: 0.20,
    seed: 517,
  });
  exteriorMotes.group.position.set(0, 6.4, -9.4);
  group.add(exteriorMotes.group);
  moteEntries.push({ handle: exteriorMotes, baseOp: 0.66, kind: 'exterior' });

  // 4b. 5 道沿哥特高窗倾泻至橡木长桌的暖金午后尘光束
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const isCenter = i === 2;
    const beamColors = ws.theme === 'crimson'
      ? [0xffe59e, 0xfff7df, 0xffcc78, 0xfde68a]
      : [0xffe8a8, 0xfff8e6, 0xbae6fd, 0xfef08a];

    const beam = H.createSunbeamDustMotes(tracker, {
      count: Math.round((isCenter ? 62 : 44) * moteDensity),
      width: ws.w * 1.12,
      height: 6.2,
      depth: 3.2,
      colors: beamColors,
      size: isCenter ? 24 : 21,
      opacity: 0.68,
      speed: 0.26,
      seed: 601 + i * 37,
    });
    beam.group.position.set(
      ws.x + Math.sin(ws.angleZ) * 1.9,
      ws.y - 2.35,
      -2.35
    );
    beam.group.rotation.set(0.48, 0, ws.angleZ);
    group.add(beam.group);
    moteEntries.push({ handle: beam, baseOp: 0.68, kind: 'interior' });
  }

  // =========================================================================
  // 五、昼夜 / 天气 / 视差每帧平滑联动（严格零每帧 GC）
  // =========================================================================
  const colMistDawn = new THREE.Color(0xfff4df);
  const colMistDusk = new THREE.Color(0xffc994);
  const colMistNight = new THREE.Color(0x5078c8);

  const colBackdropDawn = new THREE.Color(0xfffaf0);
  const colBackdropDusk = new THREE.Color(0xffd2a4);
  const colBackdropNight = new THREE.Color(0x5272b4);

  const colHaloWarmDawn = new THREE.Color(0xffe8b2);
  const colHaloCoolDawn = new THREE.Color(0xdbeafe);
  const colHaloDusk = new THREE.Color(0xffbd75);
  const colHaloNight = new THREE.Color(0x7dd3fc);

  const colExtEmissiveDawn = new THREE.Color(0xfff1d6);
  const colExtEmissiveDusk = new THREE.Color(0xffbe82);
  const colExtEmissiveNight = new THREE.Color(0x3a5fa8);

  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const sunF = e.sunFactor ?? 0.4;
    const duskF = e.duskFactor ?? 0.6;
    const nightF = e.nightFactor ?? 0.1;
    const fogF = e.fogDensity ?? 0;
    const wind = e.windStrength ?? 0.22;
    const flash = e.lightningFlash ?? 0;

    // 1. 全景暖晴高窗弧幕视差 + 晨晴/黄昏/星夜融合
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -14, camMeta.maxX ?? 14);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpCol.copy(colBackdropDawn);
      if (duskF > 0.01) tmpCol.lerp(colBackdropDusk, duskF * 0.58);
      if (nightF > 0.01) tmpCol.lerp(colBackdropNight, nightF * 0.72);
      if (fogF > 0.02) tmpCol.lerp(colMistDawn, Math.min(0.35, fogF * 0.35));
      backdrop.material.color.copy(tmpCol);
      backdrop.material.emissive.copy(tmpCol);
      backdrop.material.emissiveIntensity =
        (0.46 + sunF * 0.34 + duskF * 0.24 + nightF * 0.16) * (1 - fogF * 0.18) + flash * 0.55;
    }

    // 2. 窗外石栏与覆雪雪松随昼夜和微风同步联动
    tmpCol.copy(colExtEmissiveDawn);
    if (duskF > 0.01) tmpCol.lerp(colExtEmissiveDusk, duskF * 0.65);
    if (nightF > 0.01) tmpCol.lerp(colExtEmissiveNight, nightF * 0.75);
    extStoneMat.emissive.copy(tmpCol);
    extStoneMat.emissiveIntensity = 0.14 + sunF * 0.12 + duskF * 0.12 + nightF * 0.08 + flash * 0.35;
    for (let i = 0; i < exteriorPines.length; i++) {
      exteriorPines[i].update(elapsed, e);
    }

    // 3. 彩窗半透度随昼夜微调（白昼/黄昏清透展现暖晴全景，星夜微增彩璃柔辉）
    const glassOp = 0.20 + duskF * 0.04 + nightF * 0.09;
    for (let i = 0; i < translucentPanes.length; i++) {
      translucentPanes[i].opacity = glassOp;
    }

    // 4. 窗外晴空柔雾飘带缓移与色温联动
    tmpCol.copy(colMistDawn);
    if (duskF > 0.01) tmpCol.lerp(colMistDusk, duskF * 0.65);
    if (nightF > 0.01) tmpCol.lerp(colMistNight, nightF * 0.75);

    const driftSpeed = 0.75 + wind * 1.2;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(elapsed * 0.14 * driftSpeed + sp.phase) * 3.2 + camX * 0.12;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.20 + sp.phase) * 0.28;
      r.mat.color.copy(tmpCol);
      const targetOp = sp.baseOp * (0.85 + sunF * 0.15 + duskF * 0.20 + fogF * 1.25 - nightF * 0.18);
      r.mat.opacity = Math.max(0.05, Math.min(0.36, targetOp + flash * 0.14));
    }

    // 5. 高窗暖光/月辉 Halo 呼吸
    for (let i = 0; i < windowHalos.length; i++) {
      const wh = windowHalos[i];
      tmpCol.copy(wh.theme === 'crimson' ? colHaloWarmDawn : colHaloCoolDawn);
      if (duskF > 0.01) tmpCol.lerp(colHaloDusk, duskF * 0.68);
      if (nightF > 0.01) tmpCol.lerp(colHaloNight, nightF * 0.75);
      wh.mat.color.copy(tmpCol);
      const breath = 0.90 + 0.10 * Math.sin(elapsed * 1.35 + wh.phase);
      wh.mat.opacity = Math.min(
        0.52,
        (0.20 + sunF * 0.14 + duskF * 0.14 + nightF * 0.08 + flash * 0.22) * breath
      );
    }

    // 6. 窗外及 5 道高窗暖金尘光动态飘浮
    for (let i = 0; i < moteEntries.length; i++) {
      const me = moteEntries[i];
      me.handle.update(safeDt, elapsed, e);
      if (me.handle.material && me.handle.material.uniforms && me.handle.material.uniforms.uOpacity) {
        const lumBoost = me.kind === 'exterior'
          ? (0.68 + sunF * 0.30 + duskF * 0.24 + nightF * 0.28)
          : (0.72 + sunF * 0.34 + duskF * 0.30 + nightF * 0.12);
        me.handle.material.uniforms.uOpacity.value = Math.min(0.95, me.baseOp * lumBoost);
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
