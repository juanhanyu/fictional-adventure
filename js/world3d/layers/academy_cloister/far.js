/**
 * js/world3d/layers/academy_cloister/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 哥特教学回廊 (academy_cloister) — 远景窗外雪庭与圣晶钟塔精修层（Far Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceFar(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R1 + R7 远景闭环）：
 *   1. 可逆隐藏基底遮挡视线的粗糙远景背板（farCloisterWall）与灰块矮墙（farRail），
 *      并将后壁东西段两扇哥特高窗（x = ±13.0）无损开洞 + 彩璃半透化，于 dispose() 中 100% 还原。
 *   2. 挂载圣阿斯拉雪庭钟塔高清弧形全景幕（H.createPaintedBackdropPlane · academy_cloister_far.webp），
 *      精准对准回廊两扇真透景落地拱窗（x = ±3.95）、两扇高窗（x = ±13.0）及西端拱门视域，
 *      随相机视差、晨昏星夜、雪雾与雷电实时调色融合。
 *   3. 原位精修中庭远景景深：雪瓷哥特雕花石栏（替代粗糙 farRail）、覆雪矮冬青/雪瓷花钵、
 *      多层柔边雪庭光雾飘带与圣晶钟塔高空微闪星辉光晕。
 *   4. 窗外雪庭飘雪微尘与斜切入廊的体积光尘（H.createSunbeamDustMotes），零每帧 GC。
 */

const BACK_WALL_Z = -4.05;

// 与 academy_cloister.js 两扇高处哥特花窗严格对齐（避开课程钟顶檐 y <= 5.19 与公告栏 y <= 3.5）
const HIGH_WINDOWS = [
  { x: -13.0, y: 5.75, w: 1.82, h: 2.12, side: -1 },
  { x: 13.0, y: 5.75, w: 1.82, h: 2.12, side: 1 },
];

// 与 academy_cloister.js 两扇真透景落地中庭拱窗对齐
const TALL_WINDOWS = [
  { x: -3.95, y: 4.15, w: 2.1, h: 5.8 },
  { x: 3.95, y: 4.15, w: 2.1, h: 5.8 },
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 生成柔和四边羽化的雪庭远景光雾飘带贴图（无 DOM 环境安全降级返回 null） */
function createSnowMistRibbonTex(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.20, 0.56, 0.22, 0.36, 0.40],
    [0.42, 0.48, 0.28, 0.42, 0.54],
    [0.62, 0.52, 0.26, 0.38, 0.48],
    [0.80, 0.56, 0.20, 0.34, 0.36],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(240, 249, 255, ${alpha})`);
    g.addColorStop(0.52, `rgba(202, 232, 255, ${(alpha * 0.48).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(202, 232, 255, 0)');
    ctx.fillStyle = g;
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

/** 按原墙体宽高重映射开洞 ShapeGeometry 的 UV，确保石砌纹理 1:1 严丝合缝 */
function remapSegmentUv(geo, x0, segW, y0, segH) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - x0) / segW, (pos.getY(i) - y0) / segH);
  }
  uv.needsUpdate = true;
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -18, maxX: 18 };
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_cloister_far_layer';

  // 所有对基底场景的可逆修改统一登记于 restorers，于 dispose() 100% 复原
  const restorers = [];
  function hideReversibly(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      try { obj.visible = prevVisible; } catch (_) {}
    });
  }

  // ==========================================================================
  // 1. 探测并可逆隐藏基底远景遮挡件（farCloisterWall / farRail）+ 高窗透景开洞
  // ==========================================================================
  const found = {
    farCloisterWall: null,
    farRail: null,
    westBackWall: null,
    eastBackWall: null,
    highWindowPanes: [],
  };

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      if (gType === 'BoxGeometry') {
        // 1a. 遮挡中庭与钟塔视线的粗糙远墙（68 × 7.2 × 0.8 @ z = -22.5）
        if (
          Math.abs((p.width || 0) - 68) < 0.5 &&
          Math.abs((p.height || 0) - 7.2) < 0.3 &&
          tmpW.z < -20
        ) {
          found.farCloisterWall = obj;
          return;
        }
        // 1b. 落地窗外生硬灰盒矮墙（58 × 1.1 × 0.4 @ z = -8.5）
        if (
          Math.abs((p.width || 0) - 58) < 0.5 &&
          Math.abs((p.height || 0) - 1.1) < 0.15 &&
          Math.abs(tmpW.z - (-8.5)) < 0.6
        ) {
          found.farRail = obj;
          return;
        }
        // 1c. 后壁东西两段实心墙（width=23.8, height=8.6, depth=0.52 @ z = -4.05）
        if (
          Math.abs((p.width || 0) - 23.8) < 0.2 &&
          Math.abs((p.height || 0) - 8.6) < 0.2 &&
          Math.abs(tmpW.z - BACK_WALL_Z) < 0.25
        ) {
          if (tmpW.x < -10) found.westBackWall = obj;
          else if (tmpW.x > 10) found.eastBackWall = obj;
          return;
        }
      }

      // 1d. 后壁两扇高处哥特花窗的彩绘玻璃面（PlaneGeometry 1.9 × 2.2 @ x=±13, y=5.75, z=-3.7）
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 1.9) < 0.12 &&
        Math.abs((p.height || 0) - 2.2) < 0.12 &&
        Math.abs(tmpW.y - 5.75) < 0.25 &&
        Math.abs(tmpW.z - (-3.7)) < 0.25 &&
        obj.material &&
        obj.material.isMeshStandardMaterial
      ) {
        found.highWindowPanes.push(obj);
      }
    });
  }

  // 可逆隐藏遮挡全景画幅的远墙与粗块矮墙
  hideReversibly(found.farCloisterWall);
  hideReversibly(found.farRail);

  // 高窗内壁深石窗套与雪瓷材质（统一由 tracker 释放）
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce7f5,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5c16b,
    roughness: 0.28,
    metalness: 0.84,
  }));

  // 1e. 将后壁东西两段在 x = ±13.0 高窗处无损开洞，让远景雪庭钟塔与蓝白尖顶同步透窗而出
  function pierceWallSegment(origWall, x0, x1, winCfg) {
    if (!origWall) return;
    hideReversibly(origWall);

    const segW = x1 - x0;
    const wallH = 8.6;
    const shape = new THREE.Shape();
    shape.moveTo(x0, 0);
    shape.lineTo(x1, 0);
    shape.lineTo(x1, wallH);
    shape.lineTo(x0, wallH);
    shape.closePath();

    const hx0 = winCfg.x - winCfg.w * 0.5;
    const hx1 = winCfg.x + winCfg.w * 0.5;
    const hy0 = winCfg.y - winCfg.h * 0.5;
    const hy1 = winCfg.y + winCfg.h * 0.5;

    const hole = new THREE.Path();
    hole.moveTo(hx0, hy0);
    hole.lineTo(hx0, hy1);
    hole.lineTo(hx1, hy1);
    hole.lineTo(hx1, hy0);
    hole.closePath();
    shape.holes.push(hole);

    // 前面石墙板（与原 0.52m 墙厚齐平）+ 深窗洞四壁内衬
    const frontGeo = tracker.geo(new THREE.ShapeGeometry(shape, 8));
    remapSegmentUv(frontGeo, x0, segW, 0, wallH);
    // 复用原墙材质，不交 tracker.mat 管理以免误释放基底材质
    const frontMesh = new THREE.Mesh(frontGeo, origWall.material);
    frontMesh.position.z = BACK_WALL_Z + 0.26;
    frontMesh.receiveShadow = true;

    const revDepth = 0.54;
    const revThick = 0.08;
    const sideGeo = tracker.geo(new THREE.BoxGeometry(revThick, winCfg.h + 0.08, revDepth));
    const topGeo = tracker.geo(new THREE.BoxGeometry(winCfg.w + 0.16, revThick, revDepth));

    const revL = new THREE.Mesh(sideGeo, revealStoneMat);
    revL.position.set(hx0 - revThick * 0.45, winCfg.y, BACK_WALL_Z);
    const revR = new THREE.Mesh(sideGeo, revealStoneMat);
    revR.position.set(hx1 + revThick * 0.45, winCfg.y, BACK_WALL_Z);
    const revT = new THREE.Mesh(topGeo, revealStoneMat);
    revT.position.set(winCfg.x, hy1 + revThick * 0.45, BACK_WALL_Z);
    const revB = new THREE.Mesh(topGeo, revealStoneMat);
    revB.position.set(winCfg.x, hy0 - revThick * 0.45, BACK_WALL_Z);

    // 窗洞深处纤细哥特石格与金线横梁（增添内外双层窗框立体视差）
    const outerV = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.055, winCfg.h, 0.065)),
      revealStoneMat
    );
    outerV.position.set(winCfg.x, winCfg.y, BACK_WALL_Z - 0.18);
    const outerH = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(winCfg.w, 0.055, 0.065)),
      revealStoneMat
    );
    outerH.position.set(winCfg.x, winCfg.y + 0.14, BACK_WALL_Z - 0.18);
    const goldBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(winCfg.w + 0.04, 0.026, 0.075)),
      revealGoldMat
    );
    goldBar.position.set(winCfg.x, winCfg.y + 0.14, BACK_WALL_Z - 0.15);

    group.add(frontMesh, revL, revR, revT, revB, outerV, outerH, goldBar);
  }

  pierceWallSegment(found.westBackWall, -28.8, -5.0, HIGH_WINDOWS[0]);
  pierceWallSegment(found.eastBackWall, 5.0, 28.8, HIGH_WINDOWS[1]);

  // 1f. 将两扇高处哥特彩窗玻璃改为清透琉璃（保留冰蓝/钴蓝花纹，同时清晰透出窗外雪庭与圣晶钟塔）
  for (let i = 0; i < found.highWindowPanes.length; i++) {
    const mat = found.highWindowPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.36;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      try {
        mat.transparent = prev.transparent;
        mat.opacity = prev.opacity;
        mat.depthWrite = prev.depthWrite;
        mat.needsUpdate = true;
      } catch (_) {}
    });
  }

  // ==========================================================================
  // 2. 圣阿斯拉雪庭手绘高清远景全景幕（academy_cloister_far.webp · 100% 释放原画魅力！）
  //    精密射线相位对齐：
  //    - 原画右侧哥特蓝顶大钟塔 (u≈0.805) + 雪瓷喷泉 (u≈0.77) 正对右落地窗 C 位！
  //    - 原画左侧雪庭蓝顶哥特连廊与雪松林 (u≈0.25..0.38) 正对左落地窗 C 位！
  //    - 原画中景前景石柱 (u≈0.54) 严密藏于中央水系教室后壁实墙背后，零重影！
  //    - 后方加挂广角延展幕保障东西高窗与端拱门无边穿帮。
  // ==========================================================================
  const wideBackdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/academy_cloister_far.webp',
    fallbackType: 'academy',
    width: 96,
    height: 28,
    curveRadius: 96,
    fog: false,
    edgeFade: true,
    opacity: 0.96,
    tint: 0xeaf4ff,
    emissiveIntensity: 0.44,
    parallax: 0.08,
    segsX: 32,
    segsY: 4,
  });
  wideBackdrop.position.set(0.0, 4.4, -27.4);
  if (wideBackdrop.mesh) {
    wideBackdrop.mesh.renderOrder = -12;
  }
  group.add(wideBackdrop);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/academy_cloister_far.webp',
    fallbackType: 'academy',
    width: 34.0,
    height: 17.6,
    curveRadius: 120,
    fog: false,
    edgeFade: true,
    opacity: 0.99,
    tint: 0xffffff,
    emissiveIntensity: 0.56,
    parallax: 0.10,
    segsX: 36,
    segsY: 6,
  });
  backdrop.position.set(-1.95, 1.05, -24.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // ==========================================================================
  // 3. 近中庭低矮雪瓷四叶镂空石栏与雪坡景深（拆除遮挡原画 90% 的粗糙 3D 乐高钟塔、翼楼与挡窗树！）
  // ==========================================================================
  const courtyardRefine = new THREE.Group();
  courtyardRefine.name = 'academy_cloister_far_courtyard_rail';
  group.add(courtyardRefine);

  const applyFarAO = (geo, opts = {}) => {
    if (H && typeof H.applyVerticalCavityAO === 'function' && geo) {
      H.applyVerticalCavityAO(geo, { shadowColor: 0x586f96, maxDarken: 0.30, ...opts });
    }
    return geo;
  };

  const extStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8f0fa,
    roughness: 0.56,
    metalness: 0.05,
  }));
  const extStoneMatAO = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8f0fa,
    roughness: 0.58,
    metalness: 0.05,
    vertexColors: true,
  }));
  const extTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8ec,
    roughness: 0.60,
    metalness: 0.06,
  }));
  const extTrimMatAO = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcddaf0,
    roughness: 0.62,
    metalness: 0.06,
    vertexColors: true,
  }));
  const extSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    roughness: 0.68,
    metalness: 0.02,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.06,
  }));
  const extRoyalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a46a8,
    roughness: 0.40,
    metalness: 0.18,
  }));
  const extRoofSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.36,
    metalness: 0.22,
  }));
  const extWindowGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: new THREE.Color(0xffd27a),
    emissiveIntensity: 0.52,
    roughness: 0.30,
  }));
  const extGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b15a,
    roughness: 0.34,
    metalness: 0.90,
    envMapIntensity: 1.32,
  }));

  // 3a. 优雅雪瓷真·镂空哥特四叶中庭石栏（z = -8.5，替换原粗糙灰盒与救生圈圆环）
  const railZ = -8.5;
  const railBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(54, 0.22, 0.42)), extTrimMat);
  railBase.position.set(0, 0.09, railZ);
  const railCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(54, 0.14, 0.46)), extStoneMat);
  railCoping.position.set(0, 1.04, railZ);
  const railSnowCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.065, 0.32)), extSnowMat);
  railSnowCap.position.set(0, 1.14, railZ + 0.02);
  courtyardRefine.add(railBase, railCoping, railSnowCap);

  // 真镂空哥特四叶石栏格（Shape + Hole ExtrudeGeometry + InstancedMesh 批渲染）
  const farPanelShape = new THREE.Shape();
  farPanelShape.moveTo(-0.34, -0.36);
  farPanelShape.lineTo(0.34, -0.36);
  farPanelShape.lineTo(0.34, 0.36);
  farPanelShape.lineTo(-0.34, 0.36);
  farPanelShape.closePath();
  const farHole = new THREE.Path();
  for (let k = 0; k < 4; k++) {
    const ba = (k / 4) * Math.PI * 2;
    const cx = Math.cos(ba) * 0.105;
    const cy = Math.sin(ba) * 0.105;
    for (let s = 0; s <= 8; s++) {
      const a = ba - Math.PI * 0.60 + (s / 8) * Math.PI * 1.20;
      const px = cx + Math.cos(a) * 0.115;
      const py = cy + Math.sin(a) * 0.115;
      if (k === 0 && s === 0) farHole.moveTo(px, py);
      else farHole.lineTo(px, py);
    }
    const ma = ba + Math.PI * 0.25;
    farHole.lineTo(Math.cos(ma) * 0.11, Math.sin(ma) * 0.11);
  }
  farHole.closePath();
  farPanelShape.holes.push(farHole);
  const farPiercedGeo = applyFarAO(tracker.geo(new THREE.ExtrudeGeometry(farPanelShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 10,
  })), { bottomBand: 0.24, bottomStrength: 0.24, topBand: 0.18, topStrength: 0.14, downwardStrength: 0.24 });
  farPiercedGeo.translate(0, 0, -0.08);

  const farPanelXs = [];
  for (let x = -25.2; x <= 25.21; x += 0.84) farPanelXs.push(x);
  const farPanelInst = new THREE.InstancedMesh(farPiercedGeo, extStoneMatAO, farPanelXs.length);
  const balColGeo = applyFarAO(tracker.geo(new THREE.CylinderGeometry(0.044, 0.056, 0.76, 8)), {
    bottomBand: 0.24, bottomStrength: 0.22, topBand: 0.24, topStrength: 0.20,
  });
  const balColInst = new THREE.InstancedMesh(balColGeo, extTrimMatAO, farPanelXs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < farPanelXs.length; i++) {
    const bx = farPanelXs[i];
    dummy.position.set(bx, 0.58, railZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    farPanelInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(bx + 0.42, 0.58, railZ);
    dummy.updateMatrix();
    balColInst.setMatrixAt(i, dummy.matrix);
  }
  farPanelInst.instanceMatrix.needsUpdate = true;
  balColInst.instanceMatrix.needsUpdate = true;
  courtyardRefine.add(farPanelInst, balColInst);

  // 中庭栏杆主石墩 + 实体落地石花台（注入 H.applyVerticalCavityAO 反塑料凹槽层次！）
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.18, 0.09),
    new THREE.Vector2(0.12, 0.19),
    new THREE.Vector2(0.26, 0.35),
    new THREE.Vector2(0.32, 0.49),
    new THREE.Vector2(0.28, 0.55),
    new THREE.Vector2(0.22, 0.47),
  ];
  const urnGeo = applyFarAO(tracker.geo(new THREE.LatheGeometry(urnProfile, 16)), {
    bottomBand: 0.28, bottomStrength: 0.24, downwardStrength: 0.26,
  });
  const pierFootGeo = applyFarAO(tracker.geo(new THREE.BoxGeometry(0.84, 0.24, 0.84)), { bottomBand: 0.40, bottomStrength: 0.24 });
  const pierGeo = applyFarAO(tracker.geo(new THREE.BoxGeometry(0.68, 1.06, 0.68)), { bottomBand: 0.22, bottomStrength: 0.22, topBand: 0.18, topStrength: 0.16 });
  const pierInsetGeo = applyFarAO(tracker.geo(new THREE.BoxGeometry(0.50, 0.68, 0.71)), { bottomBand: 0.24, bottomStrength: 0.20, topBand: 0.24, topStrength: 0.20 });
  const pierCorbelGeo = applyFarAO(tracker.geo(new THREE.BoxGeometry(0.16, 0.34, 0.78)), { bottomBand: 0.36, bottomStrength: 0.22, downwardStrength: 0.24 });
  const pierCapGeo = applyFarAO(tracker.geo(new THREE.BoxGeometry(0.78, 0.15, 0.78)), { bottomBand: 0.40, bottomStrength: 0.24, downwardStrength: 0.26 });
  const pierBlueGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.11, 0.72));
  const farFoliage = [];

  const courtyardPierXs = [-21.0, -13.0, -7.1, 7.1, 13.0, 21.0];
  for (let i = 0; i < courtyardPierXs.length; i++) {
    const px = courtyardPierXs[i];
    const foot = new THREE.Mesh(pierFootGeo, extTrimMatAO);
    foot.position.set(px, 0.08, railZ);
    const pier = new THREE.Mesh(pierGeo, extStoneMatAO);
    pier.position.set(px, 0.70, railZ);
    const inset = new THREE.Mesh(pierInsetGeo, extTrimMatAO);
    inset.position.set(px, 0.68, railZ);
    const blueBand = new THREE.Mesh(pierBlueGeo, extRoyalBlueMat);
    blueBand.position.set(px, 1.04, railZ);
    const cap = new THREE.Mesh(pierCapGeo, extTrimMatAO);
    cap.position.set(px, 1.28, railZ);
    const corbelL = new THREE.Mesh(pierCorbelGeo, extTrimMatAO);
    corbelL.position.set(px - 0.31, 1.04, railZ);
    const corbelR = new THREE.Mesh(pierCorbelGeo, extTrimMatAO);
    corbelR.position.set(px + 0.31, 1.04, railZ);
    courtyardRefine.add(foot, pier, inset, blueBand, cap, corbelL, corbelR);

    if (Math.abs(px) < 15) {
      const urn = new THREE.Mesh(urnGeo, extStoneMatAO);
      urn.position.set(px, 1.35, railZ);
      const urnCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 6, 16)), extRoyalBlueMat);
      urnCollar.rotation.x = Math.PI * 0.5;
      urnCollar.position.set(px, 1.38, railZ);
      courtyardRefine.add(urn, urnCollar);

      const sprig = H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: i % 2 === 0 ? 'snowPine' : 'oak',
        width: 0.62,
        height: 0.38,
        depth: 0.52,
        layers: 5,
        color: 0xdff2ec,
        swayAmp: 0.028,
        withShadow: false,
        seed: 701 + i * 19,
      });
      sprig.position.set(px, 1.74, railZ);
      courtyardRefine.add(sprig);
      farFoliage.push(sprig);
    }
  }

  // （已彻底拆除遮挡绝美手绘原画的粗糙 3D bellTower、farWing、fountain 与贴片管状树，
  //   透过清透水晶窗 100% 释放 academy_cloister_far.webp 中的手绘哥特钟塔、中庭喷泉与雪松连廊！）

  // 窗外雪庭柔雪矮坡与自然雪堆（z = -9.6..-12.8，增强透窗地面纵深过渡）
  const courtyardSnowScatter = H.createGroundScatterCluster(tracker, {
    type: 'snow',
    count: isSoftware ? 18 : 30,
    width: 44,
    depth: 5.5,
    scale: 1.45,
    color: 0xf2f8ff,
    seed: 911,
  });
  courtyardSnowScatter.position.set(0, -0.06, -11.4);
  courtyardRefine.add(courtyardSnowScatter);

  // ==========================================================================
  // 4. 雪庭远雾飘带 + 圣晶钟塔微闪圣晶光晕与天穹星辉（R1 & R7）
  // ==========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistTex = createSnowMistRibbonTex(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -16.5, y: 2.8, z: -13.2, w: 22, h: 4.8, baseOp: 0.16, phase: 0.4 },
      { x: -3.2,  y: 3.1, z: -14.0, w: 26, h: 5.4, baseOp: 0.18, phase: 1.9 },
      { x: 10.5,  y: 3.4, z: -13.6, w: 24, h: 5.2, baseOp: 0.17, phase: 3.3 },
      { x: 4.5,   y: 6.4, z: -15.4, w: 30, h: 5.8, baseOp: 0.12, phase: 4.8 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xe6f4ff,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -5;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 手绘主钟塔尖顶与表盘极柔圣光微辉（零生硬 3D 环圈，轻柔烘托原画哥特钟塔！）
  const spireAuraGroup = new THREE.Group();
  const SPIRE_BASE_X = 8.42;
  spireAuraGroup.position.set(SPIRE_BASE_X, 8.65, -23.6);
  group.add(spireAuraGroup);

  let spireHaloMat = null;
  let spireHalo = null;
  let spireClockGlowMat = null;
  let spireClockGlow = null;

  if (glowTex) {
    spireHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xd8f0ff,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    spireHalo = new THREE.Sprite(spireHaloMat);
    spireHalo.scale.set(6.4, 6.4, 1);
    spireHalo.renderOrder = -3;
    spireAuraGroup.add(spireHalo);

    spireClockGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe6a8,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    spireClockGlow = new THREE.Sprite(spireClockGlowMat);
    spireClockGlow.position.set(0.0, -3.72, 0.1);
    spireClockGlow.scale.set(3.2, 3.2, 1);
    spireClockGlow.renderOrder = -3;
    spireAuraGroup.add(spireClockGlow);
  }

  // 两扇真透景落地拱窗与两扇高窗外侧柔和天光溢出精灵
  const windowLightSprites = [];
  if (glowTex) {
    const winGlowSpecs = [
      { x: -3.95, y: 4.4, z: -4.45, sx: 4.8, sy: 7.4, baseOp: 0.24, phase: 0.5 },
      { x: 3.95,  y: 4.4, z: -4.45, sx: 4.8, sy: 7.4, baseOp: 0.24, phase: 2.1 },
      { x: -13.0, y: 5.8, z: -4.35, sx: 3.6, sy: 3.8, baseOp: 0.20, phase: 3.6 },
      { x: 13.0,  y: 5.8, z: -4.35, sx: 3.6, sy: 3.8, baseOp: 0.20, phase: 4.9 },
    ];
    for (let i = 0; i < winGlowSpecs.length; i++) {
      const wg = winGlowSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: wg.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(wg.x, wg.y, wg.z);
      sp.scale.set(wg.sx, wg.sy, 1);
      group.add(sp);
      windowLightSprites.push({ mat, spec: wg });
    }
  }

  // ==========================================================================
  // 5. 窗外飘雪/雪晶微尘 & 透窗冰金光尘（H.createSunbeamDustMotes · R1 & R7）
  // ==========================================================================
  const moteDensity = isSoftware ? 0.58 : 1.0;
  const moteHandles = [];

  // 5a. 窗外雪庭广域飘雪与柔和冰蓝微光雪尘（大幅缩小 60%，告别大块杂尘）
  const exteriorSnowMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(112 * moteDensity),
    width: 48,
    height: 11.5,
    depth: 5.2,
    colors: [0xe0f2fe, 0xbae6fd, 0x7dd3fc, 0xf0f9ff],
    size: 10,
    opacity: 0.44,
    speed: 0.22,
    seed: 313,
  });
  exteriorSnowMotes.position.set(0, 5.6, -9.8);
  if (exteriorSnowMotes.points) exteriorSnowMotes.points.renderOrder = -2;
  group.add(exteriorSnowMotes);
  moteHandles.push(exteriorSnowMotes);

  // 5b. 透过两扇真透景落地拱窗斜洒入廊的柔和冰蓝微光雪尘
  for (let i = 0; i < TALL_WINDOWS.length; i++) {
    const tw = TALL_WINDOWS[i];
    const tallMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(42 * moteDensity),
      width: 2.6,
      height: 5.4,
      depth: 3.2,
      colors: [0xbae6fd, 0xe0f2fe, 0x7dd3fc, 0xfff8e6],
      size: 9,
      opacity: 0.36,
      speed: 0.24,
      seed: 419 + i * 37,
    });
    tallMotes.position.set(tw.x + 0.18, 3.6, -2.45);
    tallMotes.rotation.set(0.32, 0, 0.14);
    group.add(tallMotes);
    moteHandles.push(tallMotes);
  }

  // 5c. 两扇高处哥特彩窗向廊内洒落的细腻冰蓝微尘
  for (let i = 0; i < HIGH_WINDOWS.length; i++) {
    const hw = HIGH_WINDOWS[i];
    const highMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(28 * moteDensity),
      width: 2.3,
      height: 3.6,
      depth: 2.4,
      colors: [0xbae6fd, 0xe0f2fe, 0x7dd3fc, 0x93c5fd],
      size: 8,
      opacity: 0.32,
      speed: 0.22,
      seed: 571 + i * 41,
    });
    highMotes.position.set(hw.x, 4.65, -2.15);
    highMotes.rotation.set(0.38, 0, hw.side * -0.10);
    group.add(highMotes);
    moteHandles.push(highMotes);
  }

  // ==========================================================================
  // 6. 每帧昼夜/天气/风力/视差动态联动（严格零每帧 GC）
  // ==========================================================================
  const mistDayCol = new THREE.Color(0xe6f4ff);
  const mistDuskCol = new THREE.Color(0xffd2a8);
  const mistNightCol = new THREE.Color(0x4b74c2);
  const winDayCol = new THREE.Color(0xdbeafe);
  const winDuskCol = new THREE.Color(0xffcfa0);
  const winNightCol = new THREE.Color(0x7dd3fc);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const e = env || {};
    const sunF = e.sunFactor ?? 1.0;
    const duskF = e.duskFactor ?? 0.0;
    const nightF = e.nightFactor ?? 0.0;
    const fog = e.fogDensity ?? 0.0;
    const wind = e.windStrength ?? 0.25;
    const flash = e.lightningFlash ?? 0.0;

    // 1. 全景雪庭钟塔弧幕与广角延展幕视差 + 昼夜/雾/闪电融合
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -18, camMeta.maxX ?? 18);
    wideBackdrop.update(t, e, camX);
    backdrop.update(t, e, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        tmpCol.copy(mistDayCol);
        if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.6);
        if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.7);
        backdrop.material.color.lerp(tmpCol, Math.min(0.32, fog * 0.36));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity += flash * 0.45;
      }
    }

    // 2. 中庭栏杆雪松/霜花花钵微风摇曳
    for (let i = 0; i < farFoliage.length; i++) {
      farFoliage[i].update(t, e);
    }

    // 3. 远景雪庭雾带缓慢漂移与色温联动
    tmpCol.copy(mistDayCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.68);
    if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.74);

    const windBoost = 0.72 + wind * 1.45;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(t * 0.16 * windBoost + sp.phase) * 3.4 + camX * 0.12;
      r.mesh.position.y = sp.y + Math.cos(t * 0.24 + sp.phase) * 0.28;
      r.mat.color.copy(tmpCol);
      const targetOp = sp.baseOp * (0.72 + fog * 1.3 + duskF * 0.24 + nightF * 0.18);
      r.mat.opacity = Math.min(0.34, targetOp + flash * 0.14);
    }

    // 4. 手绘钟塔尖顶晨曦与表盘暖金微辉呼吸（随主画幕视差同步微移，零偏飘）
    const bdShiftX = backdrop.mesh ? backdrop.mesh.position.x : 0;
    spireAuraGroup.position.x = SPIRE_BASE_X + bdShiftX;
    spireAuraGroup.position.y = 8.65 + Math.sin(t * 0.65) * 0.08;

    const beaconBoost = 0.55 + duskF * 0.42 + nightF * 0.72;
    const beaconPulse = 0.90 + 0.10 * Math.sin(t * 1.7);
    const fogMask = Math.max(0.45, 1.0 - fog * 0.35);
    if (spireHaloMat && spireHalo) {
      spireHaloMat.opacity = Math.min(0.48, 0.18 * beaconBoost * beaconPulse * fogMask + flash * 0.20);
      const hs = 6.2 + Math.sin(t * 1.1) * 0.40;
      spireHalo.scale.set(hs, hs, 1);
    }
    if (spireClockGlowMat) {
      spireClockGlowMat.opacity = Math.min(0.52, (0.10 + duskF * 0.28 + nightF * 0.42) * beaconPulse);
    }

    // 5. 透窗天光晕染精灵昼夜色温切换
    tmpCol.copy(winDayCol);
    if (duskF > 0.01) tmpCol.lerp(winDuskCol, duskF * 0.72);
    if (nightF > 0.01) tmpCol.lerp(winNightCol, nightF * 0.65);
    for (let i = 0; i < windowLightSprites.length; i++) {
      const item = windowLightSprites[i];
      const br = 0.90 + 0.10 * Math.sin(t * 1.2 + item.spec.phase);
      item.mat.color.copy(tmpCol);
      item.mat.opacity = Math.min(
        0.52,
        item.spec.baseOp * (0.55 + sunF * 0.55 + duskF * 0.45 + nightF * 0.28) * fogMask * br + flash * 0.25
      );
    }

    // 6. 窗外飘雪/冰晶与透窗体积微尘更新
    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].update(safeDt, t, e);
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
