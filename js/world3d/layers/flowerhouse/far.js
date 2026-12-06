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
 * 1. 无损可逆隐藏基底 6 棵低模夏日外景树占位与翠绿草坪圆盘，彻底清空窗外低模占位（dispose 100% 复原）；
 * 2. 挂载纯室外冬日公爵府雪松花园全景弧幕 assets/world3d/backdrops/garden_far.webp（fallbackType: 'garden'），
 *    精准下沉高度与拓宽弧幅，使温室后窗只呈现纯室外覆雪冬林、远方公爵府雪顶尖塔与清蓝冬晴天空，
 *    彻底消灭窗外双层室内玻璃花房鬼影，同时严控自发光保持零死白曝光；
 * 3. 铺设低明度冷蓝雪原基座、极轻薄两翼地平线银雾带、柔美窗外飘雪微粒与克制晶莹的穹顶晨光尘。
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

/** 程序化窗外冬林薄银雾水平飘带贴图（四边羽化零硬边，柔和冷青低亮度不糊白） */
function createWinterMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const blobs = [
    [0.20, 0.56, 0.20, 0.34, 0.26],
    [0.42, 0.50, 0.26, 0.38, 0.34],
    [0.62, 0.52, 0.25, 0.38, 0.32],
    [0.82, 0.56, 0.18, 0.32, 0.24],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, alpha] = blobs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(212, 232, 248, ${alpha})`);
    grad.addColorStop(0.55, `rgba(176, 208, 238, ${(alpha * 0.45).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(176, 208, 238, 0)');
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

/** 窗外覆雪冬原柔和微纹理（清冷浅蓝雪地起伏，避免过曝反白） */
function createSnowGroundTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0, '#b5cfe6');
  grad.addColorStop(0.5, '#cde0f2');
  grad.addColorStop(1, '#dcebf7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  const rng = makeRng(60519);
  for (let i = 0; i < 36; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 16 + rng() * 38;
    const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
    const cool = i % 2 === 0;
    g.addColorStop(0, cool ? 'rgba(148,184,222,0.22)' : 'rgba(236,246,255,0.24)');
    g.addColorStop(1, 'rgba(220,236,252,0)');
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

/** 柔和雪花圆点贴图（NormalBlending 使用，零死白爆点） */
function createSoftSnowflakeTex(THREE, tracker) {
  const sz = 64;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  g.addColorStop(0.0, 'rgba(238,248,255,0.92)');
  g.addColorStop(0.42, 'rgba(208,232,252,0.52)');
  g.addColorStop(1.0, 'rgba(186,218,248,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 窗外冬日大气透视柔雾幕（柔和虚化远景画窗格防重影，聚焦覆雪冬松与冰蓝晴空） */
function createWinterAerialHazeTexture(THREE, tracker) {
  const w = 256;
  const h = 256;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const vGrad = ctx.createLinearGradient(0, h, 0, 0);
  vGrad.addColorStop(0.00, 'rgba(202, 224, 244, 0.42)');
  vGrad.addColorStop(0.28, 'rgba(196, 220, 244, 0.28)');
  vGrad.addColorStop(0.62, 'rgba(184, 214, 242, 0.14)');
  vGrad.addColorStop(0.88, 'rgba(176, 208, 240, 0.04)');
  vGrad.addColorStop(1.00, 'rgba(176, 208, 240, 0.00)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // 左右边沿柔和羽化，杜绝垂直截断硬边
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0.00, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.14, 'rgba(255,255,255,1)');
  hGrad.addColorStop(0.86, 'rgba(255,255,255,1)');
  hGrad.addColorStop(1.00, 'rgba(255,255,255,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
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
  //    保留 58m 天穹球幕与全部温室玻璃穹顶/雨丝着色器；dispose() 100% 复原
  // ===========================================================================
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (!ch) continue;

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
  // 2. 纯室外冬日公爵府雪松花园全景弧幕（assets/world3d/backdrops/garden_far.webp）
  //    拓宽弧幅（width = 116, height = 36, curveRadius = 110）并下沉至 y = 3.2，
  //    将画面两侧前景廊柱/拱门与底部花圃藏出温室玻璃窗外，使后窗精准呈现纯室外覆雪雪松冬林、
  //    远景雪顶庄园尖塔与清蓝冬晴天空，彻底消灭双层室内花房重影！
  // ===========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 116,
    height: 36,
    curveRadius: 110,
    fog: true,
    opacity: 0.99,
    tint: 0xd0e6fa,
    edgeFade: true,
    emissiveIntensity: 0.16,
    parallax: 0.09,
    segsX: 48,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.position.set(0, 3.2, -28.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = 1;
  }
  group.add(backdrop);

  // 柔和冬日低地平线大气透视薄雾幕（温和衔接窗台底沿与室外覆雪冬林，保持晴空与雪松层次通透）
  const aerialHazeTex = createWinterAerialHazeTexture(THREE, tracker);
  let aerialHazeMat = null;
  if (aerialHazeTex) {
    aerialHazeMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: aerialHazeTex,
      color: 0xcce4f8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      fog: false,
    }));
    const aerialHazePlane = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(86, 15.0)),
      aerialHazeMat
    );
    aerialHazePlane.position.set(0, 6.2, -20.5);
    aerialHazePlane.renderOrder = 1;
    group.add(aerialHazePlane);
  }

  // ===========================================================================
  // 3. 窗外覆雪冬原基座（无任何原始圆锥树，与远景弧幕无缝衔接）
  // ===========================================================================
  const snowGroundTex = createSnowGroundTexture(THREE, tracker);
  const snowApronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc6dcf0,
    map: snowGroundTex,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const snowApron = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(114, 38)),
    snowApronMat
  );
  snowApron.rotation.x = -Math.PI * 0.5;
  snowApron.position.set(0, -0.05, -29.8);
  group.add(snowApron);

  // ===========================================================================
  // 4. 窗外低地平线轻薄银雾层 + 极克制左上方斜射晨曦微光（杜绝中央穹顶死白！）
  // ===========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistRibbonTex = createWinterMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistRibbonTex) {
    // 仅在窗外低矮地平线与左右远翼铺设极轻薄柔雾，彻底让出中央雪松远景画幅
    const ribbonSpecs = [
      { x: -16.5, y: 1.9, z: -15.2, w: 26, h: 3.6, baseOp: 0.08, speed: 0.30, phase: 0.4 },
      { x: 0.0,   y: 1.6, z: -17.8, w: 30, h: 3.0, baseOp: 0.06, speed: 0.24, phase: 1.9 },
      { x: 17.0,  y: 1.9, z: -15.4, w: 26, h: 3.6, baseOp: 0.08, speed: 0.28, phase: 3.4 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: 0xc4ddf4,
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

  // 压控 75% 的斜向清晨微光氛围精灵（偏左上晨光来向，完全避开中央穹顶核爆区）
  const domeGlowSprites = [];
  if (glowTex) {
    const glowSpecs = [
      { x: -12.5, y: 12.0, z: -16.8, sx: 18, sy: 10, baseOp: 0.055, col: 0xffecc8, phase: 0.8 },
      { x:  12.5, y: 11.4, z: -17.2, sx: 16, sy: 9,  baseOp: 0.042, col: 0xb8dcfa, phase: 2.7 },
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
  // 5. R7 窗外静谧冬林飘雪微粒 + 柔和克制的穹顶微光尘
  // ===========================================================================
  const densityScale = isSoftware ? 0.60 : 1.0;

  // 5a. 窗外玻璃后轻盈飘落的冬雪微粒（NormalBlending，清透自然绝不叠白块）
  const snowCount = Math.round(120 * densityScale);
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
    snowVel[i3 + 1] = -0.34 - snowRng() * 0.40;
    snowVel[i3 + 2] = (snowRng() - 0.5) * 0.06;
    snowPhase[i] = snowRng() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const softSnowTex = createSoftSnowflakeTex(THREE, tracker) || glowTex;
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    ...(softSnowTex ? { map: softSnowTex } : {}),
    color: 0xe2f2ff,
    size: 0.14,
    transparent: true,
    opacity: 0.34,
    blending: THREE.NormalBlending,
    depthWrite: false,
    fog: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.renderOrder = 1;
  group.add(snowPoints);

  // 5b. 穹顶高空与窗外冬林细碎轻盈光尘（精致微尘颗粒，告别大块雪球感）
  const exteriorMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(58 * densityScale),
    width: 44,
    height: 10.5,
    depth: 6.5,
    colors: [0xdcf0ff, 0x9bd4fa, 0xf6e6be, 0xcbe4fc],
    size: 8.0,
    opacity: 0.24,
    speed: 0.20,
    seed: 613,
  });
  exteriorMotes.position.set(0, 7.2, -16.8);
  if (exteriorMotes.points) exteriorMotes.points.renderOrder = 1;
  group.add(exteriorMotes);

  const upperDomeMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(46 * densityScale),
    width: 28,
    height: 5.4,
    depth: 5.0,
    colors: [0xe6f4ff, 0xf8e7b8, 0xa8dafc, 0xd4ecfe],
    size: 7.5,
    opacity: 0.19,
    speed: 0.22,
    seed: 677,
  });
  upperDomeMotes.position.set(0, 8.0, -5.6);
  if (upperDomeMotes.points) upperDomeMotes.points.renderOrder = 3;
  group.add(upperDomeMotes);

  // ===========================================================================
  // 6. 零 GC 预分配调色板与实时帧更新
  // ===========================================================================
  const colMistDawn = new THREE.Color(0xc4ddf4);
  const colMistDusk = new THREE.Color(0xebc0a4);
  const colMistNight = new THREE.Color(0x4c74b4);

  const colGlowDawn = new THREE.Color(0xd8ecff);
  const colGlowDusk = new THREE.Color(0xf8c896);
  const colGlowNight = new THREE.Color(0x6ba4e8);

  const colSnowDawn = new THREE.Color(0xe2f2ff);
  const colSnowDusk = new THREE.Color(0xf6dbc2);
  const colSnowNight = new THREE.Color(0xa6cef5);

  const colApronDawn = new THREE.Color(0xc6dcf0);
  const colApronDusk = new THREE.Color(0xcab4b8);
  const colApronNight = new THREE.Color(0x526e98);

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

    // 6a. 全景弧幕相机视差与克制昼夜亮度（彻底扑灭中央穹顶过曝死白）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      const targetEm = 0.13 + sun * 0.07 + dusk * 0.09 + night * 0.12 + flash * 0.20;
      backdrop.material.emissiveIntensity = targetEm;
      if (fog > 0.02) {
        tmpCol.copy(colMistDawn);
        if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.55);
        if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.65);
        backdrop.material.color.lerp(tmpCol, Math.min(0.24, fog * 0.24));
      }
    }

    // 6b. 覆雪外景基座与冬日大气透视轻雾幕随昼夜染光
    tmpCol.copy(colApronDawn);
    if (dusk > 0.01) tmpCol.lerp(colApronDusk, dusk * 0.55);
    if (night > 0.01) tmpCol.lerp(colApronNight, night * 0.72);
    snowApronMat.color.copy(tmpCol);

    if (aerialHazeMat) {
      tmpCol.copy(colMistDawn);
      if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.58);
      if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.72);
      aerialHazeMat.color.copy(tmpCol);
      aerialHazeMat.opacity = Math.min(0.56, 0.30 + fog * 0.24 + dusk * 0.05 - night * 0.06);
    }

    // 6c. 窗外低地平线轻薄银雾飘带缓慢流动
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.62);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.70);
    const windBoost = 0.72 + wind * 1.25;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(elapsed * 0.14 * windBoost + sp.phase) * 3.0 + camX * 0.12;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.20 + sp.phase) * 0.20;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.16, sp.baseOp * (0.82 + fog * 0.95 + dusk * 0.16 + night * 0.14) + flash * 0.06);
    }

    // 6d. 穹顶外克制晨光呼吸（严控上限 <= 0.11）
    tmpCol.copy(colGlowDawn);
    if (dusk > 0.01) tmpCol.lerp(colGlowDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colGlowNight, night * 0.72);
    for (let i = 0; i < domeGlowSprites.length; i++) {
      const dg = domeGlowSprites[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 0.85 + dg.spec.phase);
      dg.mat.color.copy(tmpCol);
      dg.mat.opacity = Math.min(
        0.11,
        dg.spec.baseOp * (0.76 + sun * 0.30 + dusk * 0.22 + night * 0.18) * breathe + flash * 0.08
      );
      dg.sprite.position.x = dg.spec.x + camX * 0.16;
    }

    // 6e. 窗外飘雪微粒循环（零 GC）
    tmpCol.copy(colSnowDawn);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.5);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.55);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.52, 0.30 + sun * 0.08 + dusk * 0.06 + night * 0.12 + fog * 0.10);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.25;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.6 + ph) * 0.06) * safeDt;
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

    // 6f. 窗外与穹顶轻盈光尘更新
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
