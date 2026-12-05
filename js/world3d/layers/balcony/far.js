/**
 * js/world3d/layers/balcony/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 远景精修层（Far Layer · R1 / R7）
 *
 * 视觉构成（严格零外部模块引入，所有依赖由 (THREE, ctx, built) 注入）：
 *   1. 可逆隐藏原场景远景低模占位网格（粗锥远山、球形低丘、方盒远镇剪影、暗色平海面及高遮挡杂色庭园树），
 *      完整保留流星雨、星尘尾迹、340 点摇曳城镇灯海（及凭栏远眺光波致意）与全部互动；dispose() 100% 复原。
 *   2. 挂载 assets/world3d/backdrops/balcony_far.webp（104×46 微弧星河银月雪峰全景环幕）：
 *      精确对齐宝瓶石栏地平线与三座星藤拱门取景框，同时兼顾 hero / near / far 四机位仰俯视野，
 *      让冰蓝宫殿城邦、连绵雪峰、斜贯银河与满月银辉层次分明地展露于露台栏杆之外。
 *   3. 远景银月光晕与十字星芒、银河高空繁星过渡穹帘、山谷雪雾飘带、双翼低矮覆雪冷杉衔接与星海微粒。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 柔和羽化的山谷雪雾飘带贴图（四边无硬边） */
function createValleyMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.18, 0.56, 0.19, 0.34, 0.36],
    [0.37, 0.48, 0.25, 0.42, 0.54],
    [0.54, 0.52, 0.27, 0.40, 0.52],
    [0.72, 0.49, 0.23, 0.38, 0.44],
    [0.86, 0.58, 0.16, 0.30, 0.30],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(228, 243, 255, ${alpha})`);
    grad.addColorStop(0.52, `rgba(176, 212, 248, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(148, 192, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 银月冰蓝纤细十字星芒与柔光核心贴图 */
function createMoonGlintTexture(THREE, tracker) {
  const sz = 256;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  // 柔和银蓝月华外圈
  const rad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx);
  rad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  rad.addColorStop(0.18, 'rgba(224, 244, 255, 0.58)');
  rad.addColorStop(0.48, 'rgba(147, 197, 253, 0.22)');
  rad.addColorStop(1.0, 'rgba(96, 165, 250, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, sz, sz);

  // 纤细雅致的水平与垂直冰晶星芒线
  const drawRay = (angle, len, width, alpha) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0.0, 'rgba(186, 230, 253, 0)');
    g.addColorStop(0.35, `rgba(219, 234, 254, ${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
    g.addColorStop(0.65, `rgba(219, 234, 254, ${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-len, -width * 0.5, len * 2, width);
    ctx.restore();
  };
  drawRay(0, cx * 0.94, 4.0, 0.65);
  drawRay(Math.PI * 0.5, cy * 0.88, 3.6, 0.58);
  drawRay(Math.PI * 0.25, cx * 0.52, 2.2, 0.30);
  drawRay(-Math.PI * 0.25, cx * 0.52, 2.2, 0.30);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 可逆隐藏 balcony.js 中与高清全景弧幕冲突的低模远景占位网格：
 *  - z <= -50 的 4 座低模锥形远山
 *  - z <= -25 且水平缩放 >= 10 的 3 座球形低丘
 *  - z ∈ [-42, -24] 的方盒/圆锥远镇低模建筑剪影（严格保留 THREE.Points 摇曳城镇灯海）
 *  - z <= -40, y <= -4 的远海平面
 *  - z ∈ [-22.5, -7.2], y <= 3.8 的低层杂色花园树冠墙与平铺底盘（杜绝暖红/粉樱色高树遮挡雪峰与星夜宫殿）
 * 所有隐藏项完整记录原始 visible，于 dispose() 100% 复原，绝不触及流星雨、星尘、风铃、拱门与交互。
 */
function hideLowPolyFarPlaceholders(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const wp = new THREE.Vector3();
  built.group.traverse((obj) => {
    if (!obj || obj === built.group || !obj.visible) return;
    // 严格保留所有点云（340 点城镇灯海、流星尾迹星尘、萤光花粉）
    if (obj.isPoints) return;
    if (!obj.isMesh && !obj.isSprite) return;

    obj.getWorldPosition(wp);
    const geoType = obj.geometry ? obj.geometry.type : '';
    const mat = obj.material;
    const isAdditive = !!(mat && mat.blending === THREE.AdditiveBlending);

    let shouldHide = false;

    // 1. 极远低模圆锥远山占位（z <= -50）
    if (obj.isMesh && geoType === 'ConeGeometry' && wp.z <= -50) {
      shouldHide = true;
    }
    // 2. 低模球形远丘（z <= -25 且大缩放）
    else if (obj.isMesh && geoType === 'SphereGeometry' && wp.z <= -25 && obj.scale && obj.scale.x >= 10) {
      shouldHide = true;
    }
    // 3. 远镇低模方盒/圆锥/方窗剪影（z ∈ [-42, -24]，排除高空流星与加色光效）
    else if (
      obj.isMesh &&
      !isAdditive &&
      wp.z <= -24 &&
      wp.z >= -42 &&
      wp.y <= 5.5 &&
      (geoType === 'BoxGeometry' || geoType === 'ConeGeometry' || geoType === 'PlaneGeometry')
    ) {
      shouldHide = true;
    }
    // 4. 远方低平海面（z <= -40, y <= -4）
    else if (obj.isMesh && wp.z <= -40 && wp.y <= -4 && mat && mat.isShaderMaterial) {
      shouldHide = true;
    }
    // 5. 露台下方杂色高树冠墙与平铺花园底盘（z ∈ [-22.5, -7.2], y <= 3.8），保留高空流星与前景露台
    else if (obj.isMesh && !isAdditive && wp.z <= -7.2 && wp.z >= -22.5 && wp.y <= 3.8) {
      shouldHide = true;
    }
    // 6. 露台下方低层花园石灯外光晕精灵（z ∈ [-20, -8], y <= -2.5）
    else if (obj.isSprite && wp.z <= -8.0 && wp.z >= -20.0 && wp.y <= -2.5) {
      shouldHide = true;
    }

    if (shouldHide) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });

  return hidden;
}

/** 确定性伪随机生成器 */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============================================================================
 * 远景精修层主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_far_layer';

  // 1. 可逆隐藏与全景环幕穿帮/遮挡的低模远景占位网格
  const hiddenPlaceholders = hideLowPolyFarPlaceholders(THREE, built);

  // 2. 挂载星夜观景露台宽幅微弧全景环幕（balcony_far.webp · 104×46）
  //    y = 5.6, z = -56（纵跨 y ∈ [-17.4, +28.6]）：
  //    - 宫殿灯海落于 y ≈ +1.5..+5.5（在 hero / near / far 三视角均清晰跃出 y=1.13 宝瓶石栏之上）
  //    - 北境雪峰落于 y ≈ +8..+13（从三座星藤石拱门中雄伟展现）
  //    - 银河斜带落于 y ≈ +13..+22，银月位于右上 y ≈ +23（兼顾 hero 与 far 广角仰拍）
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/balcony_far.webp',
    fallbackType: 'night',
    width: 104,
    height: 46,
    curveRadius: 68,
    fog: false,
    edgeFade: true,
    opacity: 0.99,
    tint: 0xffffff,
    emissiveIntensity: 0.88,
    parallax: 0.22,
    segsX: 44,
    segsY: 8,
  });
  backdrop.position.set(0, 5.6, -56);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 左右极外翼低矮月光雪杉树梢过渡（仅压稳露台两侧最外缘跌落感，严禁侵入中央宫殿与雪峰视野）
  const flankPines = [];
  const pineSpecs = [
    { x: -24.5, y: -7.1, z: -16.8, w: 6.4, h: 6.2, d: 3.4, seed: 701 },
    { x: -18.8, y: -7.4, z: -18.5, w: 5.6, h: 5.8, d: 3.0, seed: 709 },
    { x: 18.8,  y: -7.4, z: -18.5, w: 5.6, h: 5.8, d: 3.0, seed: 719 },
    { x: 24.5,  y: -7.1, z: -16.8, w: 6.4, h: 6.2, d: 3.4, seed: 733 },
  ];
  for (let i = 0; i < pineSpecs.length; i++) {
    const sp = pineSpecs[i];
    const pine = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: sp.w,
      height: sp.h,
      depth: sp.d,
      layers: isSoftware ? 5 : 7,
      color: 0xc2daf8,
      swayAmp: 0.022,
      withShadow: false,
      seed: sp.seed,
    });
    pine.position.set(sp.x, sp.y, sp.z);
    group.add(pine);
    flankPines.push(pine);
  }

  // 4. 冰月银辉双层光晕（精准对齐弧幕右上银月位置，随视差同步微移）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const moonGlintTex = createMoonGlintTexture(THREE, tracker);
  const moonBaseX = 35.1;
  const moonBaseY = 23.1;
  const moonBaseZ = -44.8;

  let moonOuterAura = null;
  let moonOuterMat = null;
  let moonGlint = null;
  let moonGlintMat = null;

  if (glowTex) {
    moonOuterMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonOuterAura = new THREE.Sprite(moonOuterMat);
    moonOuterAura.position.set(moonBaseX, moonBaseY, moonBaseZ);
    moonOuterAura.scale.set(28, 28, 1);
    moonOuterAura.renderOrder = -4;
    group.add(moonOuterAura);
  }

  if (moonGlintTex) {
    moonGlintMat = tracker.mat(new THREE.SpriteMaterial({
      map: moonGlintTex,
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonGlint = new THREE.Sprite(moonGlintMat);
    moonGlint.position.set(moonBaseX, moonBaseY, moonBaseZ + 0.6);
    moonGlint.scale.set(17, 17, 1);
    moonGlint.renderOrder = -3;
    group.add(moonGlint);
  }

  // 银河中心极柔和冰蓝天光晕（增强银河星云的纵深层次）
  let galaxyAura = null;
  let galaxyAuraMat = null;
  if (glowTex) {
    galaxyAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    galaxyAura = new THREE.Sprite(galaxyAuraMat);
    galaxyAura.position.set(-7.5, 19.5, -49.5);
    galaxyAura.scale.set(42, 22, 1);
    galaxyAura.renderOrder = -5;
    group.add(galaxyAura);
  }

  // 5. 山谷星河轻云雾飘带（衔接露台下方与远方雪谷，随夜风与雾气缓缓流动）
  const mistRibbonTex = createValleyMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];
  if (mistRibbonTex) {
    const ribbonSpecs = [
      { x: -28, y: -4.2, z: -38.5, w: 38, h: 7.8, baseOp: 0.22, speed: 0.24, phase: 0.4 },
      { x: -4,  y: -4.8, z: -41.0, w: 46, h: 8.6, baseOp: 0.24, speed: 0.20, phase: 1.8 },
      { x: 26,  y: -4.1, z: -39.2, w: 40, h: 7.6, baseOp: 0.21, speed: 0.22, phase: 3.1 },
      { x: -18, y: 1.4,  z: -45.5, w: 36, h: 6.4, baseOp: 0.13, speed: -0.18, phase: 4.2 },
      { x: 16,  y: 2.2,  z: -46.2, w: 38, h: 6.6, baseOp: 0.12, speed: -0.16, phase: 5.5 },
      { x: -10, y: 17.8, z: -48.0, w: 44, h: 7.4, baseOp: 0.08, speed: 0.14, phase: 2.4 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: 0xdbeeff,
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

  // 6. 苍穹高空银河繁星点阵（衔接弧幕顶部与真实星穹，确保 far 广角仰拍星海浩瀚自然）
  const starCount = isSoftware ? 96 : 180;
  const starRng = makeRng(20261205);
  const stPos = new Float32Array(starCount * 3);
  const stCol = new Float32Array(starCount * 3);
  const stSize = new Float32Array(starCount);
  const stPhase = new Float32Array(starCount);
  const palette = [
    new THREE.Color(0xf8fbff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0x93c5fd),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xdbeafe),
  ];

  for (let i = 0; i < starCount; i++) {
    const inGalaxyBand = i < starCount * 0.58;
    let sx;
    let sy;
    let sz;
    if (inGalaxyBand) {
      // 沿左上至中右的斜向银河轴排布
      const t = starRng();
      sx = -42 + t * 58 + (starRng() - 0.5) * 14;
      sy = 34 - t * 18 + (starRng() - 0.5) * 8.5;
      sz = -44 - starRng() * 9;
    } else {
      sx = (starRng() - 0.5) * 96;
      sy = 16 + starRng() * 26;
      sz = -42 - starRng() * 11;
    }
    stPos[i * 3] = sx;
    stPos[i * 3 + 1] = sy;
    stPos[i * 3 + 2] = sz;

    const c = palette[Math.floor(starRng() * palette.length)];
    stCol[i * 3] = c.r;
    stCol[i * 3 + 1] = c.g;
    stCol[i * 3 + 2] = c.b;

    stSize[i] = inGalaxyBand ? (10 + starRng() * 14) : (8 + starRng() * 12);
    stPhase[i] = starRng() * Math.PI * 2;
  }

  const starGeo = tracker.geo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(stCol, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(stSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(stPhase, 1));

  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const starMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.92 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.42 + 0.58 * sin(uTime * (1.4 + fract(aPhase) * 1.9) + aPhase * 4.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / max(12.0, -mv.z)), 1.5, 18.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float r = length(uv) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 7.5);
        float crossRay = exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 5.0)
          + exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 5.0);
        float alpha = clamp(core + crossRay * 0.28, 0.0, 1.0) * vTwinkle * uOpacity;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  }));
  const celestialStars = new THREE.Points(starGeo, starMat);
  celestialStars.renderOrder = -3;
  group.add(celestialStars);

  // 7. 远方星海微粒漂浮层（H.createSunbeamDustMotes · 双纵深带）
  const farStarMotesLow = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 48 : 112,
    width: 52,
    height: 16,
    depth: 12,
    colors: [0xf0f9ff, 0xbae6fd, 0x93c5fd, 0xfef3c7],
    size: 22,
    opacity: 0.68,
    speed: 0.22,
    seed: 317,
  });
  farStarMotesLow.position.set(0, 7.8, -28.0);
  if (farStarMotesLow.points) farStarMotesLow.points.renderOrder = -2;
  group.add(farStarMotesLow);

  const farStarMotesHigh = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 84,
    width: 56,
    height: 18,
    depth: 12,
    colors: [0xe0f2fe, 0x93c5fd, 0xf8fbff, 0xfde68a],
    size: 24,
    opacity: 0.62,
    speed: 0.18,
    seed: 449,
  });
  farStarMotesHigh.position.set(0, 19.5, -39.0);
  if (farStarMotesHigh.points) farStarMotesHigh.points.renderOrder = -2;
  group.add(farStarMotesHigh);

  // ==========================================================================
  // 零每帧 GC 动态氛围同步 update(dt, elapsed, env)
  // ==========================================================================
  const bdNightCol = new THREE.Color(0xedf4ff);
  const bdDuskCol = new THREE.Color(0xebd2e4);
  const bdDawnCol = new THREE.Color(0xdfefff);
  const mistNightCol = new THREE.Color(0x9ec2ec);
  const mistDuskCol = new THREE.Color(0xdcb8cc);
  const mistDawnCol = new THREE.Color(0xe4f1ff);
  const auraNightCol = new THREE.Color(0xbae6fd);
  const auraDuskCol = new THREE.Color(0xffe0b2);
  const auraDawnCol = new THREE.Color(0xe0f2fe);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const sunF = e.sunFactor ?? 0;
    const duskF = e.duskFactor ?? 0;
    const nightF = e.nightFactor ?? 1;
    const fog = e.fogDensity ?? 0;
    const wind = e.windStrength ?? 0.25;
    const flash = e.lightningFlash ?? 0;

    const camX = typeof e.cameraX === 'number'
      ? e.cameraX
      : Math.max(-9, Math.min(9, e.playerX || 0));

    // 1. 全景弧幕视差与星夜保真光度调校（保持夜晚星河、银月与雪峰通透明亮）
    backdrop.update(elapsed, e, camX);
    if (backdrop.material) {
      tmpCol.copy(bdNightCol);
      if (duskF > 0.01) tmpCol.lerp(bdDuskCol, duskF * 0.65);
      if (sunF > 0.01) tmpCol.lerp(bdDawnCol, sunF * 0.55);
      if (fog > 0.02) tmpCol.lerp(mistNightCol, Math.min(0.38, fog * 0.38));
      backdrop.material.color.copy(tmpCol);

      const baseLum = 0.72 + nightF * 0.28 + duskF * 0.14 + sunF * 0.12;
      const fogAtten = Math.max(0.55, 1.0 - fog * 0.34);
      backdrop.material.emissiveIntensity = baseLum * fogAtten + flash * 0.42;
    }

    // 2. 银月冰华光晕与银河天光呼吸（随弧幕视差同步偏移）
    const parallaxShift = Math.max(-9.3, Math.min(9.3, camX * 0.22));
    const moonVisibility = Math.max(0.18, nightF * 1.0 + duskF * 0.55 + sunF * 0.18) * Math.max(0.35, 1.0 - fog * 0.55);
    const moonBreath = 0.90 + 0.10 * Math.sin(elapsed * 0.85);

    if (moonOuterAura && moonOuterMat) {
      moonOuterAura.position.x = moonBaseX + parallaxShift;
      tmpCol.copy(auraNightCol);
      if (duskF > 0.01) tmpCol.lerp(auraDuskCol, duskF * 0.45);
      if (sunF > 0.01) tmpCol.lerp(auraDawnCol, sunF * 0.4);
      moonOuterMat.color.copy(tmpCol);
      moonOuterMat.opacity = Math.min(0.56, 0.34 * moonVisibility * moonBreath + flash * 0.22);
      const s = 27.5 + 2.2 * moonBreath;
      moonOuterAura.scale.set(s, s, 1);
    }

    if (moonGlint && moonGlintMat) {
      moonGlint.position.x = moonBaseX + parallaxShift;
      moonGlintMat.opacity = Math.min(0.68, 0.44 * moonVisibility * (0.86 + 0.14 * Math.sin(elapsed * 1.65)));
      const gs = 16.5 + 1.4 * Math.sin(elapsed * 1.1);
      moonGlint.scale.set(gs, gs, 1);
    }

    if (galaxyAura && galaxyAuraMat) {
      galaxyAura.position.x = -7.5 + parallaxShift * 0.85;
      galaxyAuraMat.opacity = Math.min(0.32, (0.04 + nightF * 0.16 + duskF * 0.06) * moonBreath * Math.max(0.35, 1 - fog * 0.5));
    }

    // 3. 山谷轻云雾飘带缓动
    tmpCol.copy(mistNightCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.65);
    if (sunF > 0.01) tmpCol.lerp(mistDawnCol, sunF * 0.72);
    const windMult = 0.75 + wind * 1.5;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(elapsed * 0.13 * windMult + sp.phase) * 4.5 + camX * 0.14;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.21 + sp.phase) * 0.32;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.42, sp.baseOp * (0.85 + fog * 1.45 + nightF * 0.15) + flash * 0.1);
    }

    // 4. 极外翼覆雪冷杉微风拂动
    for (let i = 0; i < flankPines.length; i++) {
      flankPines[i].update(elapsed + i * 0.7, e);
    }

    // 5. 高空繁星穹帘与远方星海微粒
    starMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uOpacity.value = Math.max(0.08, (nightF * 0.96 + duskF * 0.42 + sunF * 0.08) * Math.max(0.28, 1.0 - fog * 0.65));

    farStarMotesLow.update(safeDt, elapsed, e);
    farStarMotesHigh.update(safeDt, elapsed, e);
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
