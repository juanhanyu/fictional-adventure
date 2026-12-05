/**
 * js/world3d/layers/prologue_crosswalk/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 前世记忆 · 槐树教室与雨夜十字路口（prologue_crosswalk）— 远景精修层（Far Layer）
 *
 * 严格遵循双幕电影分裂架构与零 import 规范：
 *   1. 挂载全景远景弧幕 assets/world3d/backdrops/prologue_crosswalk_far.webp（fallbackType: 'dusk'）
 *      精准对齐地平线与 1080p 视口，让夏日暮光都市天际线与老槐树远景在教室窗外、屋檐上方与街道缝隙壮阔露头，
 *      renderOrder = -10 柔和羽化融入基底双幕分裂天穹（renderOrder = -12），零穿帮零打架。
 *   2. 可逆替换窗外两株古槐与枝梢的 16 枚粗糙低模球体树冠与 6 枚硬圆锥花穗占位（严禁触碰古槐主干与枝干），
 *      在原位重建手绘夏日绿槐树冠与垂坠奶油白槐花簇（H.createLayeredFoliageCluster），dispose() 100% 复原。
 *   3. 严格分域远景光雾与光尘：
 *      - 左翼（x < 0）：夏日夕阳暖橙晚霞柔雾飘带 + 琥珀斜晖微光 + 暖金浮尘与白槐花絮（H.createSunbeamDustMotes）；
 *      - 右翼（x > 2.5）：雨夜都市克制深蓝灰柔雾与远方柔焦青粉霓虹光晕带 + 冷青雨雾微尘（严禁侵入教室）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 柔和远景分域晚霞/雨夜光雾飘带贴图（四边全羽化，零硬边） */
function createDomainMistRibbonTex(THREE, tracker, mode) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const isWarm = mode === 'warm';
  const blobs = isWarm
    ? [
        [0.22, 0.56, 0.24, 0.38, 0.44, 'rgba(255, 206, 138, 0.46)', 'rgba(255, 166, 92, 0.20)'],
        [0.45, 0.48, 0.28, 0.42, 0.56, 'rgba(255, 224, 168, 0.52)', 'rgba(251, 174, 102, 0.22)'],
        [0.68, 0.54, 0.24, 0.36, 0.40, 'rgba(255, 214, 152, 0.40)', 'rgba(244, 158, 96, 0.16)'],
      ]
    : [
        [0.24, 0.54, 0.24, 0.38, 0.38, 'rgba(72, 118, 172, 0.42)', 'rgba(30, 58, 102, 0.18)'],
        [0.48, 0.50, 0.28, 0.40, 0.46, 'rgba(94, 168, 212, 0.40)', 'rgba(38, 72, 122, 0.16)'],
        [0.72, 0.55, 0.24, 0.36, 0.36, 'rgba(196, 114, 162, 0.30)', 'rgba(42, 64, 110, 0.14)'],
      ];

  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, _a, c0, c1] = blobs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
    g.addColorStop(0.0, c0);
    g.addColorStop(0.52, c1);
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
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

/** 右翼远景都市柔焦青/粉微光天际散射带贴图（克制低饱和，杜绝过曝） */
function createDistantNeonBokehTex(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const dots = [
    [0.14, 0.58, 56, 'rgba(56, 189, 248, 0.26)'],
    [0.28, 0.48, 44, 'rgba(125, 211, 252, 0.24)'],
    [0.42, 0.62, 52, 'rgba(236, 72, 153, 0.20)'],
    [0.56, 0.52, 60, 'rgba(56, 189, 248, 0.24)'],
    [0.70, 0.58, 48, 'rgba(244, 114, 182, 0.20)'],
    [0.84, 0.50, 50, 'rgba(147, 197, 253, 0.22)'],
  ];
  for (let i = 0; i < dots.length; i++) {
    const [nx, ny, rad, col] = dots[i];
    const cx = nx * w;
    const cy = ny * h;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    g.addColorStop(0.0, col);
    g.addColorStop(0.55, col.replace(/0\.\d+\)$/, '0.07)'));
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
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

/**
 * 可逆隐藏窗外古槐的粗糙低模球体树冠（IcosahedronGeometry）与硬圆锥花穗（ConeGeometry r≈0.16），
 * 严格保留所有古槐主干/大枝干（CylinderGeometry）及教室/路口全部主体元素，dispose() 100% 复原。
 */
function hideCoarseLocustCanopyPlaceholders(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.updateMatrixWorld(true);
  const wp = new THREE.Vector3();

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry) return;
    const gType = obj.geometry.type;
    const params = obj.geometry.parameters || {};
    obj.getWorldPosition(wp);

    // 仅限定于窗外左半远景树冠区域（z <= -8.0 且 x <= 0.0）
    if (wp.z > -8.0 || wp.x > 0.0) return;

    const isCoarseCrownBlob = gType === 'IcosahedronGeometry';
    const isCoarseBlossomCone =
      gType === 'ConeGeometry' &&
      Math.abs((params.radius || 0) - 0.16) < 0.025 &&
      Math.abs((params.height || 0) - 0.56) < 0.05;

    if (isCoarseCrownBlob || isCoarseBlossomCone) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });

  return hidden;
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'prologue_crosswalk_far_layer';

  // 1. 可逆隐藏窗外古槐粗糙球体树冠与硬圆锥花穗占位（主干/枝干 100% 保留）
  const hiddenPlaceholders = hideCoarseLocustCanopyPlaceholders(THREE, built);

  // 2. 挂载全景远景弧幕（夏日暮光都市天际线与老槐树远景）
  //    放置于 z = -46, curveRadius = 72：弧端仍退居 z <= -26.7（全在都市高楼 z = -21 与远槐 z = -13.2 之后），
  //    且远小于基底分裂天空穹顶半径 96；height = 42, y = 17.8（覆盖 y ∈ [-3.2, +38.8]），
  //    确保 1080p 主镜头与 far 仰拍镜头下，教室窗外、屋檐上方与街道缝隙清晰壮阔露头。
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/prologue_crosswalk_far.webp',
    fallbackType: 'dusk',
    width: 108,
    height: 42,
    curveRadius: 72,
    fog: false,
    edgeFade: true,
    opacity: 0.94,
    tint: 0xf4eee8,
    emissiveIntensity: 0.42,
    parallax: 0.22,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.position.set(0, 17.8, -46.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 在窗外原古槐主干/枝干原位重建高精手绘夏日绿槐树冠与垂坠奶油白槐花簇
  //    严格遵循夏日绿槐暖阳色彩：澄澈翠绿槐叶 + 奶油白槐花 + 琥珀暖阳金边
  const outdoorLocustGroup = new THREE.Group();
  outdoorLocustGroup.name = 'prologue_crosswalk_outdoor_locust_crowns';
  group.add(outdoorLocustGroup);

  const locustClusters = [];
  const outdoorCrownSpecs = [
    // 主古槐树冠（原位 center (-5.6, 5.2, -10.8) 周围，与既有深褐树干与四大主枝自然咬合）
    { x: -5.6, y: 6.75, z: -10.9, variant: 'canopy', style: 'oak', w: 5.2, h: 3.1, d: 3.6, layers: 10, color: 0xccf4bc, seed: 701, sway: 0.042 },
    { x: -7.5, y: 6.05, z: -10.6, variant: 'canopy', style: 'oak', w: 3.8, h: 2.5, d: 2.9, layers: 8, color: 0xdff8c6, seed: 709, sway: 0.048 },
    { x: -3.7, y: 6.25, z: -10.4, variant: 'canopy', style: 'oak', w: 3.9, h: 2.6, d: 2.9, layers: 8, color: 0xeaf4b4, seed: 719, sway: 0.050 },
    { x: -5.3, y: 7.65, z: -11.2, variant: 'canopy', style: 'oak', w: 4.1, h: 2.4, d: 3.0, layers: 8, color: 0xf7e7a4, seed: 727, sway: 0.045 },
    { x: -4.2, y: 4.85, z: -9.55, variant: 'canopy', style: 'oak', w: 2.9, h: 1.9, d: 2.2, layers: 7, color: 0xd8f6be, seed: 733, sway: 0.056 },
    // 主古槐垂坠奶油白槐花簇（温柔点缀在窗外绿荫间，透过玻璃窗清晰可见）
    { x: -6.7, y: 5.45, z: -9.85, variant: 'canopy', style: 'cherry', w: 1.95, h: 1.35, d: 1.35, layers: 6, color: 0xfffef0, seed: 743, sway: 0.058 },
    { x: -4.75, y: 5.15, z: -9.52, variant: 'canopy', style: 'cherry', w: 2.05, h: 1.40, d: 1.35, layers: 6, color: 0xfefce8, seed: 751, sway: 0.060 },
    { x: -3.55, y: 4.78, z: -9.45, variant: 'vine', style: 'frostBloom', w: 1.55, h: 1.65, d: 0.45, layers: 4, color: 0xfffdf2, seed: 757, sway: 0.064 },
    { x: -6.15, y: 5.35, z: -9.65, variant: 'vine', style: 'frostBloom', w: 1.45, h: 1.55, d: 0.45, layers: 4, color: 0xfffef2, seed: 761, sway: 0.062 },
    // 第二株远景陪衬古槐（原位 (-9.6, 5.0, -13.2)）
    { x: -9.6, y: 5.35, z: -13.2, variant: 'canopy', style: 'oak', w: 4.4, h: 2.8, d: 3.1, layers: 8, color: 0xc2ebb6, seed: 769, sway: 0.038 },
    { x: -8.3, y: 4.95, z: -12.8, variant: 'canopy', style: 'oak', w: 3.1, h: 2.1, d: 2.3, layers: 6, color: 0xede6aa, seed: 773, sway: 0.044 },
    { x: -10.5, y: 4.90, z: -12.7, variant: 'canopy', style: 'cherry', w: 1.75, h: 1.25, d: 1.2, layers: 5, color: 0xfffdf0, seed: 787, sway: 0.052 },
    // 窗外侧枝梢叶冠（原位 (-2.2, 5.2, -11.4)）
    { x: -2.25, y: 5.25, z: -11.35, variant: 'canopy', style: 'oak', w: 2.75, h: 1.75, d: 1.9, layers: 6, color: 0xd0f0ba, seed: 797, sway: 0.054 },
  ];

  for (let i = 0; i < outdoorCrownSpecs.length; i++) {
    const sp = outdoorCrownSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: sp.variant,
      style: sp.style,
      width: sp.w,
      height: sp.h,
      depth: sp.d,
      layers: isSoftware ? Math.max(4, sp.layers - 2) : sp.layers,
      color: sp.color,
      seed: sp.seed,
      swayAmp: sp.sway,
      withShadow: false,
    });
    cluster.position.set(sp.x, sp.y, sp.z);
    outdoorLocustGroup.add(cluster);
    locustClusters.push(cluster);
  }

  // 4. 双幕分域远景光雾飘带（左暖橙晚霞 vs 右雨夜深蓝灰 + 远方克制霓虹柔焦）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const warmRibbonTex = createDomainMistRibbonTex(THREE, tracker, 'warm');
  const coolRibbonTex = createDomainMistRibbonTex(THREE, tracker, 'cool');
  const neonBokehTex = createDistantNeonBokehTex(THREE, tracker);

  const warmRibbons = [];
  const coolRibbons = [];

  if (warmRibbonTex) {
    // 严格约束在左翼 x <= -2.0，绝不溢入右侧雨夜
    const warmSpecs = [
      { x: -18.5, y: 7.4, z: -37.5, w: 28, h: 6.4, baseOp: 0.22, speed: 0.28, phase: 0.4 },
      { x: -10.5, y: 11.8, z: -39.5, w: 24, h: 7.2, baseOp: 0.18, speed: 0.22, phase: 2.1 },
      { x: -24.0, y: 14.6, z: -41.0, w: 30, h: 7.6, baseOp: 0.15, speed: -0.18, phase: 3.8 },
    ];
    for (let i = 0; i < warmSpecs.length; i++) {
      const sp = warmSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: warmRibbonTex,
        color: 0xffd5a2,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -6;
      group.add(mesh);
      warmRibbons.push({ mesh, mat, spec: sp });
    }
  }

  if (coolRibbonTex) {
    // 严格约束在右翼 x >= +4.0，绝不侵入左侧教室
    const coolSpecs = [
      { x: 16.5, y: 8.6, z: -36.5, w: 28, h: 6.6, baseOp: 0.20, speed: -0.26, phase: 1.1 },
      { x: 24.5, y: 13.8, z: -39.0, w: 30, h: 7.4, baseOp: 0.16, speed: -0.20, phase: 2.9 },
      { x: 11.5, y: 16.2, z: -40.5, w: 22, h: 6.8, baseOp: 0.13, speed: 0.16, phase: 4.6 },
    ];
    for (let i = 0; i < coolSpecs.length; i++) {
      const sp = coolSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: coolRibbonTex,
        color: 0x8fb5db,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -6;
      group.add(mesh);
      coolRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 右翼远方雨夜柔焦都市霓虹光晕带（克制低透明，不抢景、不泛白）
  let distantNeonMesh = null;
  let distantNeonMat = null;
  if (neonBokehTex) {
    distantNeonMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: neonBokehTex,
      color: 0xc8e4ff,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    distantNeonMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(28, 7.2)), distantNeonMat);
    distantNeonMesh.position.set(17.5, 6.2, -33.5);
    distantNeonMesh.renderOrder = -5;
    group.add(distantNeonMesh);
  }

  // 左翼夕阳落晖暖金光晕（位于窗外槐树远后方，透过窗隙柔和漫射）
  let sunsetAura = null;
  let sunsetAuraMat = null;
  if (glowTex) {
    sunsetAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc06e,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    sunsetAura = new THREE.Sprite(sunsetAuraMat);
    sunsetAura.position.set(-12.5, 11.2, -39.0);
    sunsetAura.scale.set(28, 17, 1);
    sunsetAura.renderOrder = -5;
    group.add(sunsetAura);
  }

  // 5. 双幕分域 H.createSunbeamDustMotes（左暖金浮尘与白槐花絮 / 右冷青雨雾微尘）
  const leftSunMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 44 : 92,
    width: 14.5,
    height: 7.4,
    depth: 7.2,
    colors: [0xffe8a3, 0xffc46b, 0xfffef2, 0xd8f8b8],
    size: 22,
    opacity: 0.66,
    speed: 0.24,
    seed: 317,
  });
  leftSunMotes.position.set(-9.2, 4.3, -7.6);
  if (leftSunMotes.points) leftSunMotes.points.renderOrder = 1;
  group.add(leftSunMotes);

  const rightRainMistMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 36 : 76,
    width: 16.0,
    height: 8.2,
    depth: 8.4,
    colors: [0xbae6fd, 0x7dd3fc, 0x94a3b8, 0xe0f2fe],
    size: 19,
    opacity: 0.42,
    speed: 0.30,
    seed: 541,
  });
  rightRainMistMotes.position.set(11.6, 4.6, -8.2);
  if (rightRainMistMotes.points) rightRainMistMotes.points.renderOrder = 1;
  group.add(rightRainMistMotes);

  // ==========================================================================
  // 预分配每帧复用色板对象（零每帧 GC）
  // ==========================================================================
  const warmDayCol = new THREE.Color(0xffdfa8);
  const warmDuskCol = new THREE.Color(0xffb56c);
  const warmNightCol = new THREE.Color(0xdba068);
  const coolDayCol = new THREE.Color(0x94b8dc);
  const coolNightCol = new THREE.Color(0x5277a8);
  const fogTintCol = new THREE.Color(0xc8d8ea);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const duskF = env.duskFactor ?? 0.25;
    const nightF = env.nightFactor ?? 0.85;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.25;
    const flash = env.lightningFlash ?? 0;

    // 1. 全景远景弧幕视差与昼夜调色（保持双幕暮光基调，不被夜晚过度压黑）
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-12, Math.min(12, env.playerX || 0));
    backdrop.update(t, env, camX);

    if (backdrop.material) {
      // 保留夏日暮光清晰可见度，即使默认 night 时段也呈现温和轮廓与天光层次
      backdrop.material.emissiveIntensity = Math.min(
        0.78,
        0.38 + duskF * 0.18 + (env.sunFactor || 0) * 0.14 + flash * 0.35
      );
      if (fog > 0.02) {
        backdrop.material.color.lerp(fogTintCol, Math.min(0.32, fog * 0.32));
      }
    }

    // 2. 窗外夏日绿槐树冠微风摇曳
    for (let i = 0; i < locustClusters.length; i++) {
      locustClusters[i].update(t, env);
    }

    // 3. 左翼夕阳暖橙晚霞柔雾与斜晖光晕
    tmpCol.copy(warmDayCol);
    if (duskF > 0.01) tmpCol.lerp(warmDuskCol, duskF * 0.72);
    if (nightF > 0.01) tmpCol.lerp(warmNightCol, nightF * 0.35);

    const windBoost = 0.75 + wind * 1.3;
    for (let i = 0; i < warmRibbons.length; i++) {
      const r = warmRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(t * 0.14 * windBoost + sp.phase) * 2.2;
      // 严锁左翼坐标上限，防止飘入右半雨夜
      r.mesh.position.x = Math.min(-4.0, sp.x + drift + camX * 0.12);
      r.mesh.position.y = sp.y + Math.cos(t * 0.22 + sp.phase) * 0.28;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.32, sp.baseOp * (0.88 + duskF * 0.32 + fog * 0.55) + flash * 0.08);
    }

    if (sunsetAura && sunsetAuraMat) {
      const breath = 0.90 + 0.10 * Math.sin(t * 0.85);
      sunsetAuraMat.opacity = Math.min(0.36, (0.20 + duskF * 0.10 + (env.sunFactor || 0) * 0.06) * breath);
      sunsetAura.position.x = Math.min(-6.0, -12.5 + camX * 0.14);
    }

    // 4. 右翼雨夜都市柔雾与远方柔焦霓虹带
    tmpCol.copy(coolDayCol).lerp(coolNightCol, Math.min(1, nightF * 0.85 + duskF * 0.25));
    for (let i = 0; i < coolRibbons.length; i++) {
      const r = coolRibbons[i];
      const sp = r.spec;
      const drift = Math.cos(t * 0.15 * windBoost + sp.phase) * 2.4;
      // 严锁右翼坐标下限，绝不越过断裂带侵入教室
      r.mesh.position.x = Math.max(5.5, sp.x + drift + camX * 0.12);
      r.mesh.position.y = sp.y + Math.sin(t * 0.24 + sp.phase) * 0.24;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.30, sp.baseOp * (0.85 + nightF * 0.25 + fog * 0.85) + flash * 0.14);
    }

    if (distantNeonMesh && distantNeonMat) {
      const neonPulse = 0.92 + 0.08 * Math.sin(t * 2.1);
      distantNeonMesh.position.x = Math.max(11.0, 17.5 + camX * 0.14);
      distantNeonMat.opacity = Math.min(0.36, (0.14 + nightF * 0.16 + duskF * 0.08 + fog * 0.08) * neonPulse + flash * 0.10);
    }

    // 5. 双幕分域浮尘与雨雾微尘
    leftSunMotes.update(safeDt, t, env);
    rightRainMistMotes.update(safeDt, t, env);
  }

  function dispose() {
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      const item = hiddenPlaceholders[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenPlaceholders.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
