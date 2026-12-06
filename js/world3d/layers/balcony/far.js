/**
 * js/world3d/layers/balcony/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 远景精修层（Far Layer · R1 / R7）
 *
 * 视觉构成（严格零外部模块引入，所有依赖由 (THREE, ctx, built) 注入）：
 *   1. 可逆隐藏原场景远景低模占位与非 Cone 纯色远山墙（foothillMesh、z <= -30 的三层 buildAlpineRidgeRange 远山、
 *      旧版粗锥远山/球丘、方盒远镇剪影、暗色平海面及高遮挡杂色庭园树），绝不触及露台石栏、拱门、可走地坪、
 *      流星雨、星尘尾迹、340 点摇曳城镇灯海（及凭栏远眺光波致意）与全部互动；dispose() 100% 复原。
 *   2. 挂载 assets/world3d/backdrops/balcony_far.webp（104×43 微弧星河银月雪峰全景环幕 + 轻柔边缘羽化遮罩）：
 *      精确对齐宝瓶石栏地平线与三座星藤拱门取景框，同步同心下缘大气雾融合幕，完整保留右上满月与银河清澈星辉。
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
 * 极细四周羽化遮罩：仅在左右最外 6%、顶部 7%、底部 5% 轻柔过渡入夜空与谷雾，
 * 完整保留右上角满月（u≈0.86, v≈0.88）与斜贯银河清澈星辉。
 */
function createBalconyVistaAlphaMask(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const lg = ctx.createLinearGradient(0, 0, w * 0.06, 0);
  lg.addColorStop(0, '#000000');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w * 0.06, h);

  const rg = ctx.createLinearGradient(w, 0, w * 0.94, 0);
  rg.addColorStop(0, '#000000');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(w * 0.94, 0, w * 0.06, h);

  const tg = ctx.createLinearGradient(0, 0, 0, h * 0.07);
  tg.addColorStop(0, '#000000');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, w, h * 0.07);

  const bg = ctx.createLinearGradient(0, h, 0, h * 0.95);
  bg.addColorStop(0, '#000000');
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, h * 0.95, w, h * 0.05);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 构建与全景环幕同心弧面，用于下缘大气雾过渡层 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 32, segsY = 4) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构建下缘山谷大气雾融合幕（将露台下方悬崖与远方河谷宫殿平滑融入 scene.fog 雾色） */
function createHorizonFogVeil(THREE, tracker, { width, height, radius }) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, radius, 32, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uFogColor: { value: new THREE.Color(0x21355e) },
      uOpacity: { value: 0.28 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFogColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        float bottomRise = smoothstep(0.0, 0.14, vUv.y);
        float vertical = exp(-pow(max(0.0, vUv.y - 0.12) * 2.55, 1.65)) * bottomRise;
        float alpha = clamp(vertical * sideFade * uOpacity, 0.0, 0.68);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uFogColor, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -6;
  return { mesh, mat };
}

/**
 * 可逆隐藏 balcony.js 中与高清全景弧幕冲突的低模远景占位与非 Cone 纯色远山墙：
 *  - z <= -30 的 foothillMesh（z=-31.2）及三层 buildAlpineRidgeRange 顶点色远山（z=-62.5/-67/-72）
 *  - z <= -50 的旧版低模锥形远山、z <= -25 且水平缩放 >= 10 的球形低丘
 *  - z ∈ [-42, -24] 的方盒/圆锥/平面远镇低模建筑剪影（严格保留 THREE.Points 摇曳城镇灯海）
 *  - z <= -40, y <= -4 的远海平面
 *  - z ∈ [-22.5, -7.2], y <= 3.8 的低层杂色花园树冠墙与平铺底盘（杜绝暖红/粉樱色高树遮挡雪峰与星夜宫殿）
 * 所有隐藏项严格要求 wp.z <= -7.2，绝不触及露台建筑/宝瓶栏杆/三座拱门/可走地坪/流星雨/星尘与交互；
 * 完整记录原始 visible，于 dispose() 100% 复原。
 */
function hideLowPolyFarPlaceholders(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const seen = new Set();
  const wp = new THREE.Vector3();
  built.group.traverse((obj) => {
    if (!obj || obj === built.group || !obj.visible || seen.has(obj)) return;
    // 可逆隐藏与高清皇宫远景脱节的旧版 340 点城镇灯海巨型点云（严格保留流星尾迹星尘与萤光花粉）
    if (obj.isPoints) {
      const isLegacyTownLights =
        obj.name === 'balcony_legacy_town_lights' ||
        !!(obj.material && obj.material.uniforms && 'uWaveTime' in obj.material.uniforms);
      if (isLegacyTownLights) {
        seen.add(obj);
        hidden.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
      return;
    }
    if (!obj.isMesh && !obj.isSprite) return;

    obj.getWorldPosition(wp);
    // 硬性保护带：露台建筑本体、石栏、三座拱门、风铃、望远镜、茶桌与双门均在 z >= -4.2
    if (wp.z > -7.2) return;

    const geoType = obj.geometry ? obj.geometry.type : '';
    const gw = obj.geometry && obj.geometry.parameters ? (obj.geometry.parameters.width || 0) : 0;
    const mat = obj.material;
    const isAdditive = !!(mat && mat.blending === THREE.AdditiveBlending);

    let shouldHide = false;

    // 1. z <= -30 的非 Cone 纯色远山墙（foothillMesh @ z=-31.2 与三层 buildAlpineRidgeRange @ z=-62.5..-72）
    if (
      obj.isMesh &&
      !isAdditive &&
      wp.z <= -30 &&
      (
        (mat && mat.vertexColors) ||
        ((geoType === 'PlaneGeometry' || geoType === 'BufferGeometry') && (gw >= 50 || wp.y <= 0))
      )
    ) {
      shouldHide = true;
    }
    // 1b. 兼容旧版极远低模圆锥远山占位（z <= -50）
    else if (obj.isMesh && !isAdditive && geoType === 'ConeGeometry' && wp.z <= -50) {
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
      seen.add(obj);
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

  // 2. 挂载星夜观景露台宽幅微弧全景环幕（balcony_far.webp · 104×43）
  //    y = 4.2, z = -56（纵跨 y ∈ [-17.3, +25.7]）：
  //    - 河谷城镇与宫殿灯海落于 y ∈ [-7.0, +5.1]（跃出 y=1.16 宝瓶石栏并完美穿过三座星藤石拱门）
  //    - 北境连绵雪峰落于 y ∈ [+6.4, +12.8]（雄伟落于 hero 视窗中上区，上方留足璀璨银河）
  //    - 银河斜带落于 y ∈ [+11.9, +23.6]，右上满月位于 y ≈ +20.5（极细羽化遮罩 100% 保留满月亮度）
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/balcony_far.webp',
    fallbackType: 'night',
    width: 104,
    height: 43,
    curveRadius: 68,
    fog: false,
    edgeFade: false,
    opacity: 0.99,
    tint: 0xffffff,
    emissiveIntensity: 0.76,
    parallax: 0.22,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });
  const vistaMask = createBalconyVistaAlphaMask(THREE, tracker);
  if (backdrop.material) {
    backdrop.material.color.setHex(0x223254);
    if (vistaMask) {
      backdrop.material.alphaMap = vistaMask;
      backdrop.material.transparent = true;
      backdrop.material.needsUpdate = true;
    }
  }
  backdrop.position.set(0, 4.2, -56);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 2.5 同心下缘山谷大气雾融合幕（将露台悬崖与远方河谷宫殿无缝融入 scene.fog 雾色）
  const horizonFogVeil = createHorizonFogVeil(THREE, tracker, {
    width: 98,
    height: 18,
    radius: 62.5,
  });
  horizonFogVeil.mesh.position.set(0, -2.2, -50.5);
  group.add(horizonFogVeil.mesh);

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
  const moonBaseX = 35.5;
  const moonBaseY = 20.54;
  const moonBaseZ = -45.2;

  let moonOuterAura = null;
  let moonOuterMat = null;
  let moonGlint = null;
  let moonGlintMat = null;

  if (glowTex) {
    moonOuterMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonOuterAura = new THREE.Sprite(moonOuterMat);
    moonOuterAura.position.set(moonBaseX, moonBaseY, moonBaseZ);
    moonOuterAura.scale.set(26, 26, 1);
    moonOuterAura.renderOrder = -4;
    group.add(moonOuterAura);
  }

  if (moonGlintTex) {
    moonGlintMat = tracker.mat(new THREE.SpriteMaterial({
      map: moonGlintTex,
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonGlint = new THREE.Sprite(moonGlintMat);
    moonGlint.position.set(moonBaseX, moonBaseY, moonBaseZ + 0.6);
    moonGlint.scale.set(16, 16, 1);
    moonGlint.renderOrder = -3;
    group.add(moonGlint);
  }

  // 注：已移除左上 galaxyAura 叠加精灵与高空 y=17.8 雾带，彻底杜绝左上紫蓝银河死白烧穿。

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
      // 栏杆外侧下方近谷柔和冰蓝星夜薄雾带（z ≈ -4.8..-7.8，拉出石栏与远景雪峰城堡间的 3A 空气透视纵深）
      { x: -9.5, y: -0.78, z: -5.2, w: 22, h: 3.4, baseOp: 0.18, speed: 0.17, phase: 0.9, nearValley: true },
      { x:  1.2, y: -0.96, z: -6.1, w: 28, h: 3.8, baseOp: 0.16, speed: -0.15, phase: 2.3, nearValley: true },
      { x: 10.2, y: -0.74, z: -5.5, w: 22, h: 3.4, baseOp: 0.18, speed: 0.16, phase: 3.8, nearValley: true },
      { x:  0.0, y: -0.35, z: -7.6, w: 36, h: 4.2, baseOp: 0.15, speed: 0.12, phase: 5.1, nearValley: true },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: sp.nearValley ? 0xaad4ff : 0xdbeeff,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = sp.nearValley ? -2 : -4;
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
      uOpacity: { value: 0.48 },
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

  // 7. 远方苍穹微细星海微粒层（严格抬升至纯天空带 y >= 12.8，纤细尺寸 9-12 绝不遮糊远景皇宫原画）
  const farStarMotesLow = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 34 : 68,
    width: 56,
    height: 10,
    depth: 10,
    colors: [0xf0f9ff, 0xbae6fd, 0x93c5fd, 0xfef3c7],
    size: 9.5,
    opacity: 0.12,
    speed: 0.18,
    seed: 317,
  });
  farStarMotesLow.position.set(0, 17.8, -34.0);
  if (farStarMotesLow.points) farStarMotesLow.points.renderOrder = -2;
  group.add(farStarMotesLow);

  const farStarMotesHigh = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 28 : 56,
    width: 60,
    height: 12,
    depth: 10,
    colors: [0xe0f2fe, 0x93c5fd, 0xf8fbff, 0xfde68a],
    size: 11.5,
    opacity: 0.12,
    speed: 0.15,
    seed: 449,
  });
  farStarMotesHigh.position.set(0, 23.5, -40.0);
  if (farStarMotesHigh.points) farStarMotesHigh.points.renderOrder = -2;
  group.add(farStarMotesHigh);

  // ==========================================================================
  // 零每帧 GC 动态氛围同步 update(dt, elapsed, env)
  // ==========================================================================
  const bdNightCol = new THREE.Color(0xedf4ff);
  const bdDuskCol = new THREE.Color(0xebd2e4);
  const bdDawnCol = new THREE.Color(0xdfefff);
  const bdDiffuseNightCol = new THREE.Color(0x223254);
  const bdDiffuseDuskCol = new THREE.Color(0x52404d);
  const bdDiffuseDawnCol = new THREE.Color(0x6c809e);
  const fogNightCol = new THREE.Color(0x21355e);
  const fogDuskCol = new THREE.Color(0xb98284);
  const fogDawnCol = new THREE.Color(0xd8e8f8);
  const mistNightCol = new THREE.Color(0x9ec2ec);
  const mistDuskCol = new THREE.Color(0xdcb8cc);
  const mistDawnCol = new THREE.Color(0xe4f1ff);
  const auraNightCol = new THREE.Color(0xbae6fd);
  const auraDuskCol = new THREE.Color(0xffe0b2);
  const auraDawnCol = new THREE.Color(0xe0f2fe);
  const tmpCol = new THREE.Color();
  const tmpDiffCol = new THREE.Color();
  const tmpFogCol = new THREE.Color();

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

    // 动态同步 world-atmosphere 四时大气雾色
    tmpFogCol.copy(fogNightCol);
    if (duskF > 0.01) tmpFogCol.lerp(fogDuskCol, duskF * 0.72);
    if (sunF > 0.01) tmpFogCol.lerp(fogDawnCol, sunF * 0.80);

    // 1. 全景弧幕视差与星夜保真光度调校（压低漫反射基底防与 emissive 双重叠加顶爆，仅由 emissive 保真还原紫蓝银河）
    backdrop.update(elapsed, null, camX);
    if (backdrop.material) {
      const hazeMix = Math.min(0.44, 0.04 + fog * 0.38);
      tmpDiffCol.copy(bdDiffuseNightCol);
      if (duskF > 0.01) tmpDiffCol.lerp(bdDiffuseDuskCol, duskF * 0.65);
      if (sunF > 0.01) tmpDiffCol.lerp(bdDiffuseDawnCol, sunF * 0.65);
      tmpDiffCol.lerp(tmpFogCol, hazeMix * 0.55);
      backdrop.material.color.copy(tmpDiffCol);

      tmpCol.copy(bdNightCol);
      if (duskF > 0.01) tmpCol.lerp(bdDuskCol, duskF * 0.65);
      if (sunF > 0.01) tmpCol.lerp(bdDawnCol, sunF * 0.55);
      tmpCol.lerp(tmpFogCol, hazeMix);
      backdrop.material.emissive.copy(tmpCol);

      const baseLum = 0.64 + nightF * 0.12 + duskF * 0.12 + sunF * 0.12;
      const fogAtten = Math.max(0.58, 1.0 - fog * 0.30);
      backdrop.material.emissiveIntensity = baseLum * fogAtten + flash * 0.32;
    }

    // 1.5 同心下缘山谷大气雾融合幕
    horizonFogVeil.mat.uniforms.uFogColor.value.copy(tmpFogCol);
    horizonFogVeil.mat.uniforms.uOpacity.value = Math.min(0.62, 0.20 + fog * 0.38);
    horizonFogVeil.mesh.position.x = camX * 0.18;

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
      moonOuterMat.opacity = Math.min(0.40, 0.24 * moonVisibility * moonBreath + flash * 0.18);
      const s = 25.5 + 1.8 * moonBreath;
      moonOuterAura.scale.set(s, s, 1);
    }

    if (moonGlint && moonGlintMat) {
      moonGlint.position.x = moonBaseX + parallaxShift;
      moonGlintMat.opacity = Math.min(0.48, 0.32 * moonVisibility * (0.86 + 0.14 * Math.sin(elapsed * 1.65)));
      const gs = 15.5 + 1.2 * Math.sin(elapsed * 1.1);
      moonGlint.scale.set(gs, gs, 1);
    }

    // 3. 山谷轻云雾飘带缓动
    tmpCol.copy(mistNightCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.65);
    if (sunF > 0.01) tmpCol.lerp(mistDawnCol, sunF * 0.72);
    const windMult = 0.75 + wind * 1.5;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const driftAmp = sp.nearValley ? 1.8 : 4.5;
      const paraScale = sp.nearValley ? 0.04 : 0.14;
      r.mesh.position.x = sp.x + Math.sin(elapsed * 0.13 * windMult + sp.phase) * driftAmp + camX * paraScale;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.21 + sp.phase) * (sp.nearValley ? 0.14 : 0.32);
      r.mat.color.copy(tmpCol);
      if (sp.nearValley) r.mat.color.lerp(auraNightCol, 0.28);
      r.mat.opacity = Math.min(sp.nearValley ? 0.30 : 0.42, sp.baseOp * (0.85 + fog * 1.35 + nightF * 0.15) + flash * 0.08);
    }

    // 4. 极外翼覆雪冷杉微风拂动
    for (let i = 0; i < flankPines.length; i++) {
      flankPines[i].update(elapsed + i * 0.7, e);
    }

    // 5. 高空繁星穹帘与远方星海微粒
    starMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uOpacity.value = Math.max(0.06, (nightF * 0.48 + duskF * 0.24 + sunF * 0.06) * Math.max(0.28, 1.0 - fog * 0.65));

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
