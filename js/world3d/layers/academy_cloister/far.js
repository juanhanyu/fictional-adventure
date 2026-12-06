/**
 * js/world3d/layers/academy_cloister/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 哥特教学回廊 (academy_cloister) — 远景窗外雪庭与圣晶钟塔精修层（Far Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceFar(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R1 + R7 远景闭环）：
 *   1. 可逆隐藏基底遮挡视线的粗糙远景背板（farCloisterWall）与灰块矮墙（farRail），
 *      并将后壁东西段两扇哥特高窗（x = ±13.0）无损开洞 + 彩璃半透化，于 dispose() 中 100% 还原。
 *   2. 挂载阿斯拉雪庭钟塔高清弧形全景幕（H.createPaintedBackdropPlane · academy_cloister_far.webp），
 *      精准对准回廊两扇真透景落地拱窗（x = ±3.95）、两扇高窗（x = ±13.0）及西端拱门视域，
 *      随相机视差、晨昏星夜、雪雾与雷电实时调色融合。
 *   3. 原位精修中庭远景景深：雪瓷哥特雕花石栏（替代粗糙 farRail）、覆雪矮冬青/雪瓷花钵、
 *      多层柔边雪庭光雾飘带与圣晶钟塔高空微闪星辉光晕。
 *   4. 窗外雪庭飘雪微尘与斜切入廊的体积光尘（H.createSunbeamDustMotes），零每帧 GC。
 */

const BACK_WALL_Z = -4.05;

// 与 academy_cloister.js 两扇高处哥特花窗严格对齐（抬升至 y = 6.02 彻底避开课程钟顶檐 y <= 4.18 与公告栏 y <= 3.53）
const HIGH_WINDOWS = [
  { x: -13.0, y: 6.02, w: 1.78, h: 1.90, side: -1 },
  { x: 13.0, y: 6.02, w: 1.78, h: 1.90, side: 1 },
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
    snowGround: null,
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

      if (gType === 'PlaneGeometry' && Math.abs((p.width || 0) - 82) < 1.0 && tmpW.z < -4.2) {
        found.snowGround = obj;
        return;
      }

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

  // 可逆隐藏遮挡全景画幅的远墙、粗块矮墙与窗外纯灰雪板（dispose() 100% 复原）
  hideReversibly(found.farCloisterWall);
  hideReversibly(found.farRail);
  hideReversibly(found.snowGround);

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
    mat.opacity = 0.72;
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
  // 2. 阿斯拉雪庭手绘高清远景全景幕（academy_cloister_far.webp · 100% 释放原画魅力！）
  //    精密射线相位对齐：
  //    - 原画右侧哥特蓝顶大钟塔 (u≈0.805) 精准对准右落地窗上大格黄金中轴 (X≈9.22)！
  //    - 原画左侧雪庭蓝顶哥特连廊与雪松林 (u≈0.23..0.30) 正对左落地窗 C 位！
  //    - 原画中景前景石柱 (u≈0.54) 严密藏于中央水系教室后壁实墙背后 (X≈+0.21)，零重影！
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
  backdrop.position.set(-1.15, 1.05, -24.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // ==========================================================================
  // 3. 英雄级 3D 窗外雪庭多级雪瓷喷泉 + 涌动冰晶水柱（精准锚定 hero 相机穿过右窗无柱遮挡中下开窗区！）
  //    3D 射线几何锁定（hero 相机 [0, 4.8, 14.8125] -> 右窗中挺右侧净开窗 X∈[4.01,4.84], Y∈[1.36,3.16]）：
  //    - 在 z = -12.2 焦段，无遮挡下大格视域为 X∈[5.77, 6.96], Y∈[-0.12, 2.44]；
  //    - 喷泉中心 (6.36, -0.10, -12.2)，scale=1.06，大池外径 0.54m (X∈[5.82,6.90])，水柱顶 y≈2.38 (<2.44)，
  //      完整落入无遮挡右窗开口内且不被前柱、后柱、窗中挺、窗台花瓶或雪松遮挡！
  // ==========================================================================
  const farFoliage = [];
  const farTrees = [];
  const fountainAnim = {
    plumeGroup: null,
    sprayCrown: null,
    ripples: [],
    waterStreamMat: null,
    plumeOuterMat: null,
    glowSpriteMat: null,
  };

  {
    const applyFountainAO = (geo, opts = {}) => {
      if (H && typeof H.applyVerticalCavityAO === 'function' && geo) {
        H.applyVerticalCavityAO(geo, {
          shadowColor: 0x526b94,
          maxDarken: 0.34,
          ...opts,
        });
      }
      return geo;
    };

    const carvedRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble('porcelain') : null;
    const fMarbleTex = carvedRaw && typeof carvedRaw.clone === 'function' ? tracker.tex(carvedRaw.clone()) : null;
    if (fMarbleTex) {
      fMarbleTex.wrapS = THREE.RepeatWrapping;
      fMarbleTex.wrapT = THREE.RepeatWrapping;
      fMarbleTex.repeat.set(1, 1);
      fMarbleTex.needsUpdate = true;
    }

    const fStoneAO = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f6ff,
      ...(fMarbleTex ? { map: fMarbleTex } : {}),
      roughness: 0.44,
      metalness: 0.05,
      vertexColors: true,
      fog: false,
    }));
    const fTrimAO = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6e4f6,
      ...(fMarbleTex ? { map: fMarbleTex } : {}),
      roughness: 0.50,
      metalness: 0.06,
      vertexColors: true,
      fog: false,
    }));
    const fSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4faff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.14,
      roughness: 0.66,
      metalness: 0.02,
      fog: false,
    }));
    const fRoyalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b4fb8,
      roughness: 0.34,
      metalness: 0.20,
      fog: false,
    }));
    const fGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdab35c,
      roughness: 0.28,
      metalness: 0.88,
      fog: false,
    }));
    const fWaterPoolMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x4cc4f8,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.34,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.90,
      fog: false,
    }));
    const fWaterStreamMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd8f5ff,
      emissive: new THREE.Color(0x56c8ff),
      emissiveIntensity: 0.42,
      roughness: 0.10,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
      fog: false,
    }));
    const fPlumeCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4fcff,
      emissive: new THREE.Color(0xa5e6ff),
      emissiveIntensity: 0.48,
      roughness: 0.14,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
      fog: false,
    }));
    const fIcicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdaf4ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.30,
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
      fog: false,
    }));
    fountainAnim.waterStreamMat = fWaterStreamMat;
    fountainAnim.plumeOuterMat = fPlumeCoreMat;

    const fountain = new THREE.Group();
    fountain.name = 'academy_cloister_courtyard_fountain';
    fountain.position.set(6.36, -0.10, -12.2);
    fountain.scale.setScalar(1.06);

    // 3.1 雪庭八角过渡雪坪基台（柔和接地，与背景雪庭无缝衔接）
    const courtPad = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.CylinderGeometry(0.64, 0.74, 0.08, 8)), {
        bottomBand: 0.45, bottomStrength: 0.22,
      }),
      fSnowMat
    );
    courtPad.rotation.y = Math.PI / 8;
    courtPad.position.y = 0.02;
    fountain.add(courtPad);

    // 3.2 底层八角雪瓷大水池（外径 0.50m，确保完全处于无遮挡右窗开口内且两侧留白透气）
    const poolFoot = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.CylinderGeometry(0.49, 0.51, 0.10, 8)), {
        bottomBand: 0.42, bottomStrength: 0.28,
      }),
      fTrimAO
    );
    poolFoot.rotation.y = Math.PI / 8;
    poolFoot.position.y = 0.09;

    const poolWall = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.CylinderGeometry(0.46, 0.47, 0.28, 8)), {
        bottomBand: 0.25, bottomStrength: 0.24, topBand: 0.20, topStrength: 0.18,
      }),
      fStoneAO
    );
    poolWall.rotation.y = Math.PI / 8;
    poolWall.position.y = 0.26;

    const poolBlueBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.472, 0.472, 0.055, 8)), fRoyalBlueMat);
    poolBlueBelt.rotation.y = Math.PI / 8;
    poolBlueBelt.position.y = 0.25;

    const poolCoping = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.TorusGeometry(0.45, 0.052, 8, 8)), {
        bottomBand: 0.40, bottomStrength: 0.24, downwardStrength: 0.26,
      }),
      fStoneAO
    );
    poolCoping.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    poolCoping.position.y = 0.41;

    const poolSnowRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.455, 0.026, 6, 8)), fSnowMat);
    poolSnowRim.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    poolSnowRim.position.y = 0.452;

    const poolWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.415, 24)), fWaterPoolMat);
    poolWater.rotation.x = -Math.PI * 0.5;
    poolWater.position.y = 0.375;

    fountain.add(poolFoot, poolWall, poolBlueBelt, poolCoping, poolSnowRim, poolWater);

    // 池壁八角鎏金星徽饰钉
    const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const st = new THREE.Mesh(studGeo, fGoldMat);
      st.scale.set(0.9, 1.2, 0.45);
      st.position.set(Math.cos(a) * 0.445, 0.25, Math.sin(a) * 0.445);
      st.rotation.y = -a + Math.PI * 0.5;
      fountain.add(st);
    }

    // 双道动态扩散冰蓝水波涟漪环
    for (let r = 0; r < 2; r++) {
      const rMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0xc2f0ff,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const rMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.11, 0.16, 24)), rMat);
      rMesh.rotation.x = -Math.PI * 0.5;
      rMesh.position.y = 0.384 + r * 0.004;
      fountain.add(rMesh);
      fountainAnim.ripples.push({ mesh: rMesh, mat: rMat, phase: r * 0.5 });
    }

    // 3.3 中央雕刻水柱 + 中层大莲瓣石盆 + 上层小石盆 + 鎏金喷水花蕾
    const lowerPed = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 0.35),
        new THREE.Vector2(0.18, 0.35),
        new THREE.Vector2(0.15, 0.44),
        new THREE.Vector2(0.10, 0.58),
        new THREE.Vector2(0.125, 0.72),
        new THREE.Vector2(0.095, 0.86),
        new THREE.Vector2(0.16, 0.94),
      ], 16)), { bottomBand: 0.28, bottomStrength: 0.24 }),
      fStoneAO
    );

    const midBasin = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 0.90),
        new THREE.Vector2(0.16, 0.92),
        new THREE.Vector2(0.31, 0.99),
        new THREE.Vector2(0.37, 1.07),
        new THREE.Vector2(0.35, 1.11),
        new THREE.Vector2(0.28, 1.05),
      ], 20)), { bottomBand: 0.36, bottomStrength: 0.26, downwardStrength: 0.28 }),
      fStoneAO
    );
    const midBasinRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.355, 0.018, 8, 24)), fGoldMat);
    midBasinRim.rotation.x = Math.PI * 0.5;
    midBasinRim.position.y = 1.09;
    const midBasinWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.325, 20)), fWaterPoolMat);
    midBasinWater.rotation.x = -Math.PI * 0.5;
    midBasinWater.position.y = 1.06;

    // 上层雕花石柱与精致小石盆
    const upperPed = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 1.04),
        new THREE.Vector2(0.105, 1.04),
        new THREE.Vector2(0.072, 1.20),
        new THREE.Vector2(0.088, 1.36),
        new THREE.Vector2(0.068, 1.48),
      ], 14)), { bottomBand: 0.28, bottomStrength: 0.22 }),
      fStoneAO
    );
    const topBasin = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 1.44),
        new THREE.Vector2(0.10, 1.46),
        new THREE.Vector2(0.195, 1.52),
        new THREE.Vector2(0.225, 1.58),
        new THREE.Vector2(0.205, 1.60),
      ], 16)), { bottomBand: 0.36, bottomStrength: 0.24, downwardStrength: 0.24 }),
      fStoneAO
    );
    const topBasinRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.014, 8, 20)), fGoldMat);
    topBasinRim.rotation.x = Math.PI * 0.5;
    topBasinRim.position.y = 1.59;
    const topBasinWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.195, 16)), fWaterPoolMat);
    topBasinWater.rotation.x = -Math.PI * 0.5;
    topBasinWater.position.y = 1.57;

    // 顶部鎏金冰星出水花蕾
    const spoutFinial = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 1.55),
        new THREE.Vector2(0.068, 1.57),
        new THREE.Vector2(0.052, 1.67),
        new THREE.Vector2(0.026, 1.75),
        new THREE.Vector2(0.004, 1.78),
      ], 12)),
      fGoldMat
    );
    fountain.add(lowerPed, midBasin, midBasinRim, midBasinWater, upperPed, topBasin, topBasinRim, topBasinWater, spoutFinial);

    // 盆沿晶莹冬日小冰凌（点缀中层石盆下沿）
    const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.016, 0.11, 6));
    icicleGeo.rotateX(Math.PI);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const ic = new THREE.Mesh(icicleGeo, fIcicleMat);
      ic.position.set(Math.cos(a) * 0.34, 1.00, Math.sin(a) * 0.34);
      ic.scale.set(1.0, 0.8 + (k % 3) * 0.22, 1.0);
      fountain.add(ic);
    }

    // 3.4 涌动冰晶水柱（总高严控至局部 y = 2.34 => 世界 y = 2.18 < 横棂投影 2.33，完整无遮挡！）
    const plumeGroup = new THREE.Group();
    plumeGroup.position.set(0, 1.74, 0);
    const plumeCore = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.030, 0.02),
        new THREE.Vector2(0.044, 0.20),
        new THREE.Vector2(0.056, 0.42),
        new THREE.Vector2(0.038, 0.56),
        new THREE.Vector2(0.004, 0.60),
      ], 14)),
      fPlumeCoreMat
    );
    const plumeSheath = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 0.02),
        new THREE.Vector2(0.046, 0.06),
        new THREE.Vector2(0.068, 0.24),
        new THREE.Vector2(0.088, 0.44),
        new THREE.Vector2(0.052, 0.56),
        new THREE.Vector2(0.004, 0.59),
      ], 14)),
      fWaterStreamMat
    );
    plumeGroup.add(plumeCore, plumeSheath);

    // 顶部 6 道优雅外绽喷水花弧（从水柱顶绽开落回上层小石盆）
    const sprayCrown = new THREE.Group();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const sprayCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.015, 0.46, sa * 0.015),
        new THREE.Vector3(ca * 0.11, 0.55, sa * 0.11),
        new THREE.Vector3(ca * 0.17, 0.28, sa * 0.17),
        new THREE.Vector3(ca * 0.175, -0.16, sa * 0.175),
      ]);
      sprayCrown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sprayCurve, 12, 0.013, 6, false)), fWaterStreamMat));
    }
    plumeGroup.add(sprayCrown);
    fountain.add(plumeGroup);
    fountainAnim.plumeGroup = plumeGroup;
    fountainAnim.sprayCrown = sprayCrown;

    // 3.5 双层 16 道抛物线弧落叠水水帘（上盆->中盆、中盆->大水池，轮廓澄明立体！）
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const upperFall = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.20, 1.57, sa * 0.20),
        new THREE.Vector3(ca * 0.27, 1.38, sa * 0.27),
        new THREE.Vector3(ca * 0.30, 1.06, sa * 0.30),
      ]);
      fountain.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperFall, 10, 0.013, 6, false)), fWaterStreamMat));

      const a2 = a + Math.PI / 8;
      const ca2 = Math.cos(a2), sa2 = Math.sin(a2);
      const lowerFall = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca2 * 0.34, 1.07, sa2 * 0.34),
        new THREE.Vector3(ca2 * 0.39, 0.78, sa2 * 0.39),
        new THREE.Vector3(ca2 * 0.38, 0.38, sa2 * 0.38),
      ]);
      fountain.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerFall, 12, 0.015, 6, false)), fWaterStreamMat));
    }

    // 3.6 喷泉水柱温和冰蓝微光精灵（克制不烧白）
    const fGlowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
    if (fGlowTex) {
      const fGlowMat = tracker.mat(new THREE.SpriteMaterial({
        map: fGlowTex,
        color: 0x9be6ff,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const fGlow = new THREE.Sprite(fGlowMat);
      fGlow.position.set(0, 1.88, 0);
      fGlow.scale.set(1.15, 1.45, 1);
      fountain.add(fGlow);
      fountainAnim.glowSpriteMat = fGlowMat;
    }

    group.add(fountain);

    // 3.7 两侧退让的覆雪松树（严格让开喷泉视线锥 X∈[5.90, 7.25]，从两侧烘托雪庭纵深而不挡喷泉！）
    if (typeof H.createStylizedTree === 'function') {
      const flankPineSpecs = [
        { x: 4.45, y: -0.18, z: -16.4, scale: 0.96, seed: 701 },
        { x: 9.25, y: -0.18, z: -15.8, scale: 1.04, seed: 719 },
      ];
      for (let i = 0; i < flankPineSpecs.length; i++) {
        const fp = flankPineSpecs[i];
        const tr = H.createStylizedTree(tracker, { style: 'snowPine', scale: fp.scale, seed: fp.seed });
        tr.group.position.set(fp.x, fp.y, fp.z);
        group.add(tr.group);
        farTrees.push(tr);
      }
    }
  }

  // ==========================================================================
  // 4. 雪庭远雾飘带（退至喷泉后方 z=-19..21 彻底不蒙白喷泉！）+ 圣晶钟塔微闪星辉
  // ==========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistTex = createSnowMistRibbonTex(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -16.5, y: 4.1, z: -16.5, w: 22, h: 4.2, baseOp: 0.08, phase: 0.4 },
      { x: -3.2,  y: 4.6, z: -18.5, w: 22, h: 4.0, baseOp: 0.07, phase: 1.9 },
      { x: 11.2,  y: 5.4, z: -20.2, w: 20, h: 3.6, baseOp: 0.045, phase: 3.3 },
      { x: 5.2,   y: 7.4, z: -20.8, w: 24, h: 4.4, baseOp: 0.055, phase: 4.8 },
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

  // 手绘主钟塔尖顶与表盘极柔圣光微辉（与校准后的 backdrop 钟塔 X=9.22 精确同步！）
  const spireAuraGroup = new THREE.Group();
  const SPIRE_BASE_X = 9.22;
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

  // 两扇真透景落地拱窗与两扇高窗外侧柔和天光溢出精灵（大幅降低右窗白雾遮蔽以凸显清晰 3D 雪庭喷泉！）
  const windowLightSprites = [];
  if (glowTex) {
    const winGlowSpecs = [
      { x: -3.95, y: 4.5, z: -4.45, sx: 4.6, sy: 7.0, baseOp: 0.16, phase: 0.5 },
      { x: 3.95,  y: 4.8, z: -4.45, sx: 4.2, sy: 6.4, baseOp: 0.08, phase: 2.1 },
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
    tallMotes.position.set(tw.x + 0.45, 3.25, -2.05);
    tallMotes.rotation.set(-0.58, 0, 0.18);
    group.add(tallMotes);
    moteHandles.push(tallMotes);
  }

  // 5c. 两扇高处哥特彩窗向廊内 35° 斜洒的细腻冰蓝微尘（与彩窗体积柔光柱同向对齐）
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
    highMotes.position.set(hw.x + 0.48, 4.35, -1.95);
    highMotes.rotation.set(-0.58, 0, 0.18);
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

    // 2. 窗外雪庭多级喷泉冰晶水柱脉动、水波涟漪与退让覆雪松树微风摇曳
    for (let i = 0; i < farFoliage.length; i++) {
      farFoliage[i].update(t, e);
    }
    for (let i = 0; i < farTrees.length; i++) {
      farTrees[i].update(t, e);
    }
    if (fountainAnim.plumeGroup) {
      const jetWave = 0.94 + 0.08 * Math.sin(t * 4.2) + 0.04 * Math.sin(t * 7.6);
      fountainAnim.plumeGroup.scale.set(0.96 + 0.05 * Math.cos(t * 3.8), jetWave, 0.96 + 0.05 * Math.cos(t * 3.8));
      fountainAnim.plumeGroup.rotation.y = t * 0.45;
    }
    if (fountainAnim.sprayCrown) {
      fountainAnim.sprayCrown.rotation.y = -t * 0.65;
    }
    for (let i = 0; i < fountainAnim.ripples.length; i++) {
      const rp = fountainAnim.ripples[i];
      const cyc = (t * 0.48 + rp.phase) % 1.0;
      rp.mesh.scale.setScalar(0.55 + cyc * 1.95);
      rp.mat.opacity = (1.0 - cyc) * (0.44 + nightF * 0.22);
    }
    if (fountainAnim.waterStreamMat) {
      fountainAnim.waterStreamMat.emissiveIntensity = 0.36 + duskF * 0.14 + nightF * 0.28 + Math.sin(t * 5.0) * 0.06;
    }
    if (fountainAnim.plumeOuterMat) {
      fountainAnim.plumeOuterMat.emissiveIntensity = 0.42 + duskF * 0.12 + nightF * 0.26 + Math.cos(t * 4.5) * 0.06;
    }
    if (fountainAnim.glowSpriteMat) {
      fountainAnim.glowSpriteMat.opacity = Math.min(0.42, (0.18 + duskF * 0.08 + nightF * 0.16) * (0.92 + 0.08 * Math.sin(t * 2.8)));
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
