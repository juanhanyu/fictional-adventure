/**
 * js/world3d/layers/flowerhouse/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R1 / R7 远景精修层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceFar(THREE, ctx, built)
 * - 全部自建几何/材质/贴图归 H.createTracker() 托管；对 built.group 的可见性调整在 dispose() 100% 复原
 * - 零每帧 GC；无 DOM（Node）环境下安全回退零报错
 *
 * 视觉构成：
 * 1. 无损可逆隐藏基底 6 棵低模夏日外景树占位与翠绿草坪圆盘，释放窗外雪白冬林视野（dispose 100% 复原）；
 * 2. 挂载高清手绘全景弧幕 assets/world3d/backdrops/flowerhouse_far.webp（fallbackType: 'garden'），
 *    全弧严格位于玻璃温室幕墙外侧（z <= -14.4 < -11.5）绝不穿墙，Y 轴精准对齐铁艺幕墙与穹顶，
 *    使 hero 与 far 四机位皆可清晰通透观赏窗外雪白冬林与玻璃花亭远景；
 * 3. 铺设窗外覆雪冬原基座、两翼远景覆雪雪松剪影（留空中央 x∈[-11,11] 主画幅）、多层漂移银雾飘带、
 *    玻璃穹顶外漫射冷白晨光、窗外飘雪微粒与穹顶体积光尘（H.createSunbeamDustMotes）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 程序化窗外冬林银雾水平飘带贴图（四边羽化零硬边，Node 无 DOM 安全返回 null） */
function createWinterMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const blobs = [
    [0.20, 0.56, 0.20, 0.34, 0.36],
    [0.40, 0.48, 0.27, 0.42, 0.52],
    [0.60, 0.52, 0.26, 0.40, 0.48],
    [0.80, 0.56, 0.20, 0.34, 0.34],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, alpha] = blobs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(240, 249, 255, ${alpha})`);
    grad.addColorStop(0.55, `rgba(206, 234, 254, ${(alpha * 0.46).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(206, 234, 254, 0)');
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

/** 窗外覆雪冬原微纹理（冰白雪地柔和阴影起伏） */
function createSnowGroundTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0, '#cfe3f5');
  grad.addColorStop(0.5, '#e7f2fc');
  grad.addColorStop(1, '#f4f9ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  const rng = makeRng(60519);
  for (let i = 0; i < 42; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 16 + rng() * 38;
    const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
    const cool = i % 2 === 0;
    g.addColorStop(0, cool ? 'rgba(186,216,245,0.22)' : 'rgba(255,255,255,0.34)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建窗外远景覆雪雪松（多层霜雪针叶轮盘 + 深松皮树干 + H.createLayeredFoliageCluster snowPine 冠层）
 */
function buildWinterCedar(THREE, tracker, H, { scale = 1.0, seed = 1, mats }) {
  const cg = new THREE.Group();

  const trunk = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.14 * scale, 0.28 * scale, 4.8 * scale, 7)),
    mats.trunk
  );
  trunk.position.y = 2.4 * scale;
  cg.add(trunk);

  // 4 层渐缩深青雪松轮冠 + 顶沿蓬松积雪覆帽（远景轮廓立体柔和，无生硬单一圆锥感）
  const tiers = [
    { y: 3.1, r: 2.15, h: 2.25 },
    { y: 4.8, r: 1.72, h: 2.1 },
    { y: 6.35, r: 1.28, h: 1.9 },
    { y: 7.7, r: 0.78, h: 1.55 },
  ];
  for (let i = 0; i < tiers.length; i++) {
    const tr = tiers[i];
    const pineCone = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(tr.r * scale, tr.h * scale, 9)),
      mats.pineNeedle
    );
    pineCone.position.y = tr.y * scale;
    pineCone.rotation.y = (seed + i) * 0.52;

    const snowCap = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(tr.r * 0.86 * scale, tr.h * 0.48 * scale, 9)),
      mats.snowCap
    );
    snowCap.position.y = (tr.y + tr.h * 0.28) * scale;
    snowCap.rotation.y = (seed + i) * 0.52 + 0.2;
    cg.add(pineCone, snowCap);
  }

  // 外覆柔和 painterly snowPine 叶簇软化剪影边缘
  const crown = H.createLayeredFoliageCluster(tracker, {
    variant: 'canopy',
    style: 'snowPine',
    width: 3.4 * scale,
    height: 4.2 * scale,
    depth: 2.6 * scale,
    layers: 6,
    color: 0xe6f2fc,
    swayAmp: 0.028,
    withShadow: false,
    seed,
  });
  crown.position.set(0, 4.9 * scale, 0.25 * scale);
  cg.add(crown);

  return { group: cg, crown };
}

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'flowerhouse_layer_far';

  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prevVisible;
    });
  }

  // ===========================================================================
  // 1. 可逆隐藏基底中遮挡/破坏冬林氛围的 6 棵夏日占位外景树与深绿草坪圆盘
  //    保留 58m 天穹球幕（供高仰角/边缘无缝衔接天际）与全部温室玻璃穹顶/雨丝着色器
  // ===========================================================================
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (!ch) continue;

      // 基底 6 棵外景夏日树（H.createStylizedTree 根 Group，位于 y = -0.3, z ∈ [-15.8, -14.6]）
      if (
        ch.isGroup &&
        ch.position &&
        ch.position.z <= -14.0 &&
        ch.position.z >= -17.0 &&
        Math.abs(ch.position.y - (-0.3)) < 0.2
      ) {
        hideTemporarily(ch);
        continue;
      }

      // 基底深绿夏日外草坪圆盘（CircleGeometry radius=54，位于 y = -0.06, z = -4.0）
      if (
        ch.isMesh &&
        ch.geometry &&
        ch.geometry.type === 'CircleGeometry' &&
        ch.geometry.parameters &&
        (ch.geometry.parameters.radius || 0) >= 50 &&
        Math.abs(ch.position.y - (-0.06)) < 0.1
      ) {
        hideTemporarily(ch);
      }
    }
  }

  // ===========================================================================
  // 2. 高清手绘远景全景弧幕（assets/world3d/backdrops/flowerhouse_far.webp）
  //    几何校核：width=96, curveRadius=96 => thetaMax = 0.50 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.50)) * 96 = 11.75m；中心置 z = -26.2 =>
  //    最前弧端 z = -14.45 < 温室后幕墙 z = -11.5（余量 2.95m 零穿墙！）
  //    高度校核：height=25, center y=9.4 => y∈[-3.1, 21.9]，
  //    在 hero 视角（z=-26.2 对应视野 y∈[1.0, 11.5]）与 far 仰拍（y∈[1.5, 22]）下，
  //    窗外雪白冬林、远景玻璃圆亭与铁艺玻璃穹顶完整呈现，彻底不被矮墙截断！
  // ===========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/flowerhouse_far.webp',
    fallbackType: 'garden',
    width: 96,
    height: 25,
    curveRadius: 96,
    fog: false,
    opacity: 0.99,
    tint: 0xf7fbff,
    edgeFade: true,
    emissiveIntensity: 0.68,
    parallax: 0.14,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.position.set(0, 9.4, -26.2);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = 1;
  }
  group.add(backdrop);

  // ===========================================================================
  // 3. 窗外覆雪冬原基座与两翼远景雪松林剪影（严格留空中央 x∈[-11, 11] 冬林玻璃亭主画幅）
  // ===========================================================================
  const snowGroundTex = createSnowGroundTexture(THREE, tracker);
  const snowApronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f2fc,
    map: snowGroundTex,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const snowApron = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(108, 36)),
    snowApronMat
  );
  snowApron.rotation.x = -Math.PI * 0.5;
  snowApron.position.set(0, -0.05, -29.8);
  group.add(snowApron);

  // 两翼覆雪雪松材质（冷青松针 + 莹白积雪帽，严守冬日雪瓷配色）
  const cedarMats = {
    trunk: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b4958,
      roughness: 0.9,
      metalness: 0.04,
    })),
    pineNeedle: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2b5064,
      emissive: new THREE.Color(0x163147),
      emissiveIntensity: 0.18,
      roughness: 0.84,
      flatShading: true,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f8ff,
      emissive: new THREE.Color(0xbce0ff),
      emissiveIntensity: 0.14,
      roughness: 0.62,
      flatShading: true,
    })),
  };

  // 8 棵分层次覆雪雪松位于左右玻璃幕墙外侧，构成优雅的左右视差林带
  const cedarSpecs = [
    { x: -24.5, z: -15.6, scale: 1.18, seed: 101 },
    { x: -18.4, z: -16.8, scale: 1.28, seed: 102 },
    { x: -12.6, z: -18.2, scale: 1.12, seed: 103 },
    { x: -15.2, z: -20.6, scale: 1.38, seed: 104 },
    { x: 12.8,  z: -18.4, scale: 1.10, seed: 105 },
    { x: 18.6,  z: -16.6, scale: 1.26, seed: 106 },
    { x: 24.4,  z: -15.5, scale: 1.20, seed: 107 },
    { x: 15.6,  z: -20.8, scale: 1.36, seed: 108 },
  ];
  const winterCedars = [];
  for (let i = 0; i < cedarSpecs.length; i++) {
    const cs = cedarSpecs[i];
    const cedar = buildWinterCedar(THREE, tracker, H, {
      scale: cs.scale,
      seed: cs.seed,
      mats: cedarMats,
    });
    cedar.group.position.set(cs.x, -0.15, cs.z);
    group.add(cedar.group);
    winterCedars.push(cedar);
  }

  // ===========================================================================
  // 4. 窗外冬林银雾层 + 玻璃穹顶外漫射冷白晨光
  // ===========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistRibbonTex = createWinterMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistRibbonTex) {
    const ribbonSpecs = [
      { x: -16.5, y: 2.6, z: -14.2, w: 28, h: 4.8, baseOp: 0.22, speed: 0.34, phase: 0.4 },
      { x: 0.0,   y: 3.1, z: -15.6, w: 34, h: 5.4, baseOp: 0.20, speed: 0.28, phase: 1.9 },
      { x: 17.0,  y: 2.7, z: -14.5, w: 28, h: 4.8, baseOp: 0.22, speed: 0.32, phase: 3.4 },
      { x: -10.0, y: 6.4, z: -19.8, w: 36, h: 6.2, baseOp: 0.14, speed: -0.22, phase: 4.8 },
      { x: 11.0,  y: 6.8, z: -20.2, w: 36, h: 6.2, baseOp: 0.14, speed: -0.20, phase: 5.9 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: 0xe6f4ff,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = 1;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 玻璃穹顶外漫射冷白晨光精灵（斜透玻璃拱顶，塑造清冽通透的冬日温室晨曦光环）
  const domeGlowSprites = [];
  if (glowTex) {
    const glowSpecs = [
      { x: 0.0,   y: 13.6, z: -17.5, sx: 34, sy: 17, baseOp: 0.24, col: 0xe8f6ff, phase: 0.0 },
      { x: -11.5, y: 11.2, z: -15.8, sx: 22, sy: 13, baseOp: 0.18, col: 0xdff2ff, phase: 1.7 },
      { x: 11.5,  y: 11.4, z: -15.8, sx: 22, sy: 13, baseOp: 0.18, col: 0xfff6dc, phase: 3.1 },
    ];
    for (let i = 0; i < glowSpecs.length; i++) {
      const gs = glowSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: gs.col,
        transparent: true,
        opacity: gs.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(gs.x, gs.y, gs.z);
      sp.scale.set(gs.sx, gs.sy, 1);
      sp.renderOrder = 1;
      group.add(sp);
      domeGlowSprites.push({ sprite: sp, mat, spec: gs });
    }
  }

  // ===========================================================================
  // 5. R7 窗外静谧冬林飘雪微粒 + 穿透玻璃穹顶的冷白晨光尘
  // ===========================================================================
  const densityScale = isSoftware ? 0.62 : 1.0;

  // 5a. 窗外玻璃后轻盈飘落的冬雪微粒（z ∈ [-22.5, -13.0]，零每帧 GC）
  const snowCount = Math.round(140 * densityScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  const snowRng = makeRng(91247);
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (snowRng() - 0.5) * 52;
    snowPos[i3 + 1] = 0.6 + snowRng() * 14.5;
    snowPos[i3 + 2] = -13.0 - snowRng() * 9.5;
    snowVel[i3] = -0.18 - snowRng() * 0.24;
    snowVel[i3 + 1] = -0.36 - snowRng() * 0.44;
    snowVel[i3 + 2] = (snowRng() - 0.5) * 0.06;
    snowPhase[i] = snowRng() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xeef8ff,
    size: 0.36,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.renderOrder = 1;
  group.add(snowPoints);

  // 5b. 穹顶高空与窗外冬林柔和晨光光尘（H.createSunbeamDustMotes）
  const exteriorMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(92 * densityScale),
    width: 44,
    height: 11.5,
    depth: 6.5,
    colors: [0xf0f9ff, 0xbae6fd, 0xfff4cc, 0xdbeafe],
    size: 24,
    opacity: 0.64,
    speed: 0.22,
    seed: 613,
  });
  exteriorMotes.position.set(0, 7.6, -16.8);
  if (exteriorMotes.points) exteriorMotes.points.renderOrder = 1;
  group.add(exteriorMotes);

  const upperDomeMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(78 * densityScale),
    width: 30,
    height: 5.8,
    depth: 5.4,
    colors: [0xf4fbff, 0xfff3c4, 0xbae6fd, 0xe0f2fe],
    size: 22,
    opacity: 0.62,
    speed: 0.25,
    seed: 677,
  });
  upperDomeMotes.position.set(0, 8.2, -5.6);
  if (upperDomeMotes.points) upperDomeMotes.points.renderOrder = 3;
  group.add(upperDomeMotes);

  // ===========================================================================
  // 6. 零 GC 预分配调色板与实时帧更新
  // ===========================================================================
  const colMistDawn = new THREE.Color(0xe6f4ff);
  const colMistDusk = new THREE.Color(0xffd7b8);
  const colMistNight = new THREE.Color(0x5b86c9);

  const colGlowDawn = new THREE.Color(0xeaf7ff);
  const colGlowDusk = new THREE.Color(0xffd5a2);
  const colGlowNight = new THREE.Color(0x7cb8f8);

  const colSnowDawn = new THREE.Color(0xeef8ff);
  const colSnowDusk = new THREE.Color(0xffe6cc);
  const colSnowNight = new THREE.Color(0xbce0ff);

  const colApronDawn = new THREE.Color(0xe6f2fc);
  const colApronDusk = new THREE.Color(0xdcc7c8);
  const colApronNight = new THREE.Color(0x637fa8);

  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor ?? 1.0;
    const dusk = e.duskFactor ?? 0.0;
    const night = e.nightFactor ?? 0.0;
    const fog = e.fogDensity ?? 0.0;
    const wind = e.windStrength ?? 0.25;
    const flash = e.lightningFlash ?? 0.0;

    // 6a. 全景弧幕相机视差与昼夜调色（保持玻璃后清晰通透）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      const targetEm = 0.50 + sun * 0.26 + dusk * 0.18 + night * 0.16 + flash * 0.52;
      backdrop.material.emissiveIntensity = targetEm;
      if (fog > 0.02) {
        tmpCol.copy(colMistDawn);
        if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.55);
        if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.65);
        backdrop.material.color.lerp(tmpCol, Math.min(0.32, fog * 0.32));
      }
    }

    // 6b. 覆雪外景基座随昼夜染光
    tmpCol.copy(colApronDawn);
    if (dusk > 0.01) tmpCol.lerp(colApronDusk, dusk * 0.55);
    if (night > 0.01) tmpCol.lerp(colApronNight, night * 0.72);
    snowApronMat.color.copy(tmpCol);

    // 6c. 两翼覆雪雪松随风轻晃
    for (let i = 0; i < winterCedars.length; i++) {
      winterCedars[i].crown.update(elapsed + i * 0.6, e);
    }

    // 6d. 窗外冬林银雾飘带缓慢流动
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.62);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.70);
    const windBoost = 0.72 + wind * 1.3;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(elapsed * 0.14 * windBoost + sp.phase) * 3.4 + camX * 0.12;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.21 + sp.phase) * 0.26;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.42, sp.baseOp * (0.85 + fog * 1.25 + dusk * 0.18 + night * 0.15) + flash * 0.12);
    }

    // 6e. 玻璃穹顶外漫射冷白晨光呼吸
    tmpCol.copy(colGlowDawn);
    if (dusk > 0.01) tmpCol.lerp(colGlowDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colGlowNight, night * 0.72);
    for (let i = 0; i < domeGlowSprites.length; i++) {
      const dg = domeGlowSprites[i];
      const breathe = 0.90 + 0.10 * Math.sin(elapsed * 0.85 + dg.spec.phase);
      dg.mat.color.copy(tmpCol);
      dg.mat.opacity = Math.min(
        0.48,
        dg.spec.baseOp * (0.72 + sun * 0.42 + dusk * 0.25 + night * 0.22) * breathe + flash * 0.22
      );
      dg.sprite.position.x = dg.spec.x + camX * 0.16;
    }

    // 6f. 窗外飘雪微粒循环（零 GC）
    tmpCol.copy(colSnowDawn);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.5);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.55);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.84, 0.46 + sun * 0.14 + dusk * 0.10 + night * 0.18 + fog * 0.16);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.3;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.24) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.6 + ph) * 0.07) * safeDt;
      if (y < 0.4) y = 15.2;
      if (x < -26.0) x = 26.0;
      else if (x > 26.0) x = -26.0;
      if (z < -22.6) z = -13.0;
      else if (z > -12.9) z = -22.5;
      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 6g. 窗外与穹顶体积光尘更新
    exteriorMotes.update(safeDt, elapsed, e);
    upperDomeMotes.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try {
        restorers[i]();
      } catch (_) {}
    }
    restorers.length = 0;
    winterCedars.length = 0;
    mistRibbons.length = 0;
    domeGlowSprites.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
