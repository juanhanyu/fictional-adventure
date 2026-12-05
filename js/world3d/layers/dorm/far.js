/**
 * js/world3d/layers/dorm/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 东区宿舍 312号 (dorm) — 远景精修层（Far Layer · R1 & R7）
 *
 * 严格遵循零 import、纯 LF、只增不减、零新增 PointLight 与可逆隐藏/复原军规：
 *   1. 可逆隐藏 dorm.js 窗外低模远景盒占位（粗糙方块钟塔/低模平面天空与雪地/远排松树），
 *      保留近窗 3D 飘雪与近排覆雪松林立体视差，并于 dispose() 完整恢复原始可见性。
 *   2. 挂载高精手绘圣阿斯拉东翼暮雪全景弧幕（assets/world3d/backdrops/dorm_far.webp，
 *      fallbackType: 'academy'），16:9 无拉伸精确覆盖飘窗全部视域（含四机位与左右漫游）。
 *   3. 完整联动四档昼夜色温（晨雪 / 晴午 / 暮霞 / 月夜星霜）与雾气/雷电瞬闪，
 *      在弧幕前方叠加东翼钟楼与主殿暖窗柔光晕、天穹星霜月晕及远景缓流霜雾飘带。
 *   4. 双纵深窗外细雪星尘微粒带（H.createSunbeamDustMotes），营造静谧治愈的冬夜呼吸感。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 窗外远景柔和霜雾飘带程序化贴图（四边羽化无硬边，无 DOM 自动降级） */
function createFrostMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const puffs = [
    [0.20, 0.56, 0.22, 0.34, 0.34],
    [0.42, 0.50, 0.28, 0.40, 0.48],
    [0.64, 0.54, 0.25, 0.36, 0.42],
    [0.82, 0.58, 0.18, 0.30, 0.30],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(232, 244, 255, ${alpha})`);
    g.addColorStop(0.52, `rgba(186, 218, 252, ${(alpha * 0.46).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(186, 218, 252, 0)');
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

/** 细腻四角星芒光晕贴图（用于窗外东翼钟楼暖窗与夜空微星，无 DOM 自动降级） */
function createSoftStarHaloTexture(THREE, tracker) {
  const sz = 128;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, sz, sz);
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  const rad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 58);
  rad.addColorStop(0.0, 'rgba(255, 250, 232, 0.96)');
  rad.addColorStop(0.24, 'rgba(255, 224, 158, 0.54)');
  rad.addColorStop(0.58, 'rgba(255, 198, 118, 0.16)');
  rad.addColorStop(1.0, 'rgba(255, 198, 118, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, sz, sz);

  // 纤细十字柔星芒
  const rayH = ctx.createLinearGradient(8, cy, sz - 8, cy);
  rayH.addColorStop(0.0, 'rgba(255, 248, 220, 0)');
  rayH.addColorStop(0.5, 'rgba(255, 248, 220, 0.42)');
  rayH.addColorStop(1.0, 'rgba(255, 248, 220, 0)');
  ctx.fillStyle = rayH;
  ctx.fillRect(8, cy - 1.5, sz - 16, 3);

  const rayV = ctx.createLinearGradient(cx, 8, cx, sz - 8);
  rayV.addColorStop(0.0, 'rgba(255, 248, 220, 0)');
  rayV.addColorStop(0.5, 'rgba(255, 248, 220, 0.42)');
  rayV.addColorStop(1.0, 'rgba(255, 248, 220, 0)');
  ctx.fillStyle = rayV;
  ctx.fillRect(cx - 1.5, 8, 3, sz - 16);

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
 * 可逆隐藏 dorm.js 窗外低模占位景（z <= -9.5 的天空板、雪地板、方块钟塔与教学楼剪影、低模外景松树），
 * 完整保留窗外 3D 实时斜飘雪花（InstancedMesh），确保手绘全景 dorm_far.webp 透过高窗清晰无阻呈现。
 */
function hideBaseOutdoorPlaceholders(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.updateMatrixWorld(true);
  const worldPos = new THREE.Vector3();

  built.group.traverse((obj) => {
    if (!obj || obj === built.group) return;
    // 跳过 InstancedMesh（保留 dorm.js 窗外 92 枚 3D 飘雪粒子）
    if (obj.isInstancedMesh) return;
    if (!obj.isMesh && !obj.isSprite) return;

    obj.getWorldPosition(worldPos);
    // 严格仅针对后墙外低模外景占位网格（房间后墙在 z=-3.7，窗玻璃在 z=-4.28，所有室内家具均在 z > -4.3）
    if (worldPos.z > -9.5) return;

    hidden.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
  });

  return hidden;
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dorm_layer_far';

  // 1. 可逆隐藏基底窗外低模远景占位（dispose 时 100% 恢复）
  const hiddenPlaceholders = hideBaseOutdoorPlaceholders(THREE, built);

  // 2. 挂载高精手绘圣阿斯拉东翼暮雪全景弧幕（dorm_far.webp · 16:9 无拉伸）
  //    几何校核：width=22.4, height=12.6, curveRadius=36 => thetaMax=0.311 rad,
  //    弧端前凸 deltaZ = (1 - cos(0.311))*36 = 1.73m；中心置于 (3.6, 3.35, -15.6) =>
  //    全弧严格位于 z ∈ [-15.6, -13.87]，比后墙 (z=-3.7) 远 10m+，
  //    且横向 X∈[-7.4, +14.6]、纵向 Y∈[-2.95, +9.65]，四机位与左右全幅漫游零漏边。
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/dorm_far.webp',
    fallbackType: 'academy',
    width: 22.4,
    height: 12.6,
    curveRadius: 36,
    fog: false,
    edgeFade: false,
    opacity: 1.0,
    tint: 0xf4f8ff,
    emissiveIntensity: 0.56,
    parallax: 0.13,
    segsX: 36,
    segsY: 6,
    depthWrite: true,
  });
  backdrop.position.set(3.6, 3.35, -15.6);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  group.add(backdrop);

  // 3. 窗外东翼钟楼与主殿暖窗柔光晕 + 暮雪新月天光光晕（严格零新增 PointLight）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const starHaloTex = createSoftStarHaloTexture(THREE, tracker) || glowTex;
  const windowGlows = [];

  if (starHaloTex) {
    // 坐标精准对齐 dorm_far.webp 画面中的东翼钟塔拱灯、长廊暖窗与远景圣阿斯拉主殿玫瑰窗
    const warmWindowSpecs = [
      // 左侧东翼哥特钟塔塔楼暖灯（u≈0.17, v≈0.71）
      { x: -3.55, y: 5.95, z: -13.9, size: 2.35, color: 0xffd27a, baseOp: 0.42, phase: 0.4, speed: 1.65 },
      // 左侧东翼雪顶阁楼暖窗群（u≈0.26~0.38）
      { x: -1.45, y: 2.65, z: -14.1, size: 1.85, color: 0xffc86e, baseOp: 0.34, phase: 1.3, speed: 1.9 },
      { x: 0.45,  y: 2.35, z: -14.2, size: 1.75, color: 0xffcf78, baseOp: 0.32, phase: 2.1, speed: 1.75 },
      { x: 1.65,  y: 1.85, z: -14.3, size: 1.55, color: 0xffc468, baseOp: 0.28, phase: 3.0, speed: 2.1 },
      // 中央圣阿斯拉主礼堂金色高拱花窗（u≈0.53, v≈0.55）
      { x: 4.25,  y: 3.95, z: -14.35, size: 2.55, color: 0xffe098, baseOp: 0.46, phase: 0.9, speed: 1.35 },
      { x: 4.25,  y: 4.85, z: -14.32, size: 1.65, color: 0xfff0c2, baseOp: 0.30, phase: 2.6, speed: 2.0 },
      // 中右远景副钟塔与拱廊暖灯（u≈0.68~0.80）
      { x: 7.45,  y: 3.10, z: -14.15, size: 1.60, color: 0xffd584, baseOp: 0.30, phase: 3.8, speed: 1.8 },
      { x: 9.85,  y: 2.60, z: -13.95, size: 1.50, color: 0xffcf78, baseOp: 0.28, phase: 4.5, speed: 1.55 },
    ];
    for (let i = 0; i < warmWindowSpecs.length; i++) {
      const ws = warmWindowSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: starHaloTex,
        color: ws.color,
        transparent: true,
        opacity: ws.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(ws.x, ws.y, ws.z);
      sp.scale.set(ws.size, ws.size, 1);
      sp.renderOrder = -6;
      group.add(sp);
      windowGlows.push({ sprite: sp, mat, spec: ws });
    }
  }

  // 右上新月清辉与天穹暮雪光晕
  let moonHalo = null;
  let moonHaloMat = null;
  let skySheen = null;
  let skySheenMat = null;
  if (glowTex) {
    moonHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonHalo = new THREE.Sprite(moonHaloMat);
    moonHalo.position.set(11.6, 8.05, -13.85);
    moonHalo.scale.set(4.8, 4.8, 1);
    moonHalo.renderOrder = -7;
    group.add(moonHalo);

    skySheenMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    skySheen = new THREE.Sprite(skySheenMat);
    skySheen.position.set(3.8, 5.4, -14.2);
    skySheen.scale.set(16.0, 7.6, 1);
    skySheen.renderOrder = -8;
    group.add(skySheen);
  }

  // 4. 窗外学院雪谷缓流霜雾飘带（营造中远景层次感与空气透视）
  const mistTex = createFrostMistRibbonTexture(THREE, tracker);
  const mistBands = [];
  if (mistTex) {
    const mistSpecs = [
      { x: 1.8, y: 0.45, z: -12.4, w: 12.6, h: 3.1, baseOp: 0.16, speed: 0.28, phase: 0.5 },
      { x: 5.2, y: 1.05, z: -13.1, w: 14.2, h: 3.4, baseOp: 0.14, speed: -0.22, phase: 2.3 },
      { x: 3.1, y: 2.25, z: -13.5, w: 11.4, h: 2.6, baseOp: 0.09, speed: 0.18, phase: 4.1 },
    ];
    for (let i = 0; i < mistSpecs.length; i++) {
      const sp = mistSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -5;
      group.add(mesh);
      mistBands.push({ mesh, mat, spec: sp });
    }
  }

  // 5. R1 & R7：窗外双纵深缓飘细雪与星尘微粒（H.createSunbeamDustMotes）
  //    严守位于窗玻璃 (z = -4.28) 外侧 z ∈ [-5.2, -12.2]，永不穿模入室
  const outerSnowMotesNear = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 44 : 92,
    width: 7.4,
    height: 5.8,
    depth: 3.4,
    colors: [0xf8fbff, 0xe0f2fe, 0xbae6fd, 0xfef3c7],
    size: 20,
    opacity: 0.78,
    speed: -0.26, // 轻微缓缓沉降的冬雪质感
    seed: 3121,
  });
  outerSnowMotesNear.position.set(2.6, 3.35, -7.2);
  if (outerSnowMotesNear.points) {
    outerSnowMotesNear.points.renderOrder = -3;
  }
  group.add(outerSnowMotesNear);

  const outerStarDustFar = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 32 : 68,
    width: 11.8,
    height: 6.6,
    depth: 3.2,
    colors: [0xe0f2fe, 0x93c5fd, 0xfde68a, 0xffffff],
    size: 24,
    opacity: 0.62,
    speed: 0.14, // 远景雪雾中轻微升腾的星霜浮尘
    seed: 3127,
  });
  outerStarDustFar.position.set(3.2, 3.65, -11.0);
  if (outerStarDustFar.points) {
    outerStarDustFar.points.renderOrder = -4;
  }
  group.add(outerStarDustFar);

  // ==========================================================================
  // 零每帧 GC：预分配昼夜四档（晨雪/晴午/暮霞/月夜星霜）调色缓冲
  // ==========================================================================
  const cDawnTint = new THREE.Color(0xeaf3ff);
  const cNoonTint = new THREE.Color(0xffffff);
  const cDuskTint = new THREE.Color(0xffd7ba);
  const cNightTint = new THREE.Color(0xcbdcff);

  const cDawnEmissive = new THREE.Color(0xd8e8ff);
  const cNoonEmissive = new THREE.Color(0xf4f9ff);
  const cDuskEmissive = new THREE.Color(0xffc99e);
  const cNightEmissive = new THREE.Color(0x9cb8f0);

  const cMistDay = new THREE.Color(0xe6f2ff);
  const cMistDusk = new THREE.Color(0xf8cfb4);
  const cMistNight = new THREE.Color(0x6e90cc);
  const cSheenDawn = new THREE.Color(0xbae6fd);
  const cSheenDusk = new THREE.Color(0xffc796);
  const cSheenNight = new THREE.Color(0x60a5fa);

  const tmpTint = new THREE.Color();
  const tmpEmissive = new THREE.Color();
  const tmpMist = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 1;
    const fogD = typeof env.fogDensity === 'number' ? env.fogDensity : 0;
    const windS = typeof env.windStrength === 'number' ? env.windStrength : 0.25;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;
    const isDawn = env.timeOfDay === 'dawn' || env.timeKey === 'dawn';

    // 相机水平视差源（安全兼容无 cameraX 的场景帧）
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-7.5, Math.min(7.5, env.playerX || 0));

    // 1. 远景全景弧幕视差与四档昼夜（晨雪/晴午/暮霞/月夜星霜）色温精准融合
    backdrop.update(t, env, camX);
    if (backdrop.material) {
      if (isDawn) {
        tmpTint.copy(cDawnTint);
        tmpEmissive.copy(cDawnEmissive);
      } else if (sunF >= duskF && sunF >= nightF) {
        tmpTint.copy(cNoonTint);
        tmpEmissive.copy(cNoonEmissive);
      } else if (duskF >= nightF) {
        tmpTint.copy(cDuskTint);
        tmpEmissive.copy(cDuskEmissive);
      } else {
        tmpTint.copy(cNightTint);
        tmpEmissive.copy(cNightEmissive);
      }
      if (duskF > 0.01 && !isDawn) {
        tmpTint.lerp(cDuskTint, Math.min(1, duskF * 0.55));
        tmpEmissive.lerp(cDuskEmissive, Math.min(1, duskF * 0.55));
      }
      if (fogD > 0.02) {
        tmpMist.copy(cMistDay);
        if (duskF > 0.01) tmpMist.lerp(cMistDusk, duskF * 0.6);
        if (nightF > 0.01) tmpMist.lerp(cMistNight, nightF * 0.72);
        tmpTint.lerp(tmpMist, Math.min(0.45, fogD * 0.42));
      }
      backdrop.material.color.copy(tmpTint);
      backdrop.material.emissive.copy(tmpEmissive);

      // 确保暮夜时段窗外依然明晰可赏，晴午清透通亮，雷电瞬闪映照窗景
      const baseLum = isDawn
        ? 0.72
        : (0.58 + sunF * 0.28 + duskF * 0.16 + nightF * 0.14);
      backdrop.material.emissiveIntensity = baseLum + flash * 0.65;
    }

    // 与弧幕同频的水平视差偏移（让暖窗光晕紧锁在手绘塔楼窗户之上）
    const backdropShiftX = backdrop.mesh ? backdrop.mesh.position.x : 0;

    // 2. 东翼钟楼与主殿暖窗柔光晕动态呼吸（暮夜温暖点亮，正午柔和收敛）
    const warmWindowPower = Math.max(0.18, 0.22 + duskF * 0.65 + nightF * 0.88 + (isDawn ? 0.42 : 0))
      * Math.max(0.42, 1.0 - fogD * 0.45);
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const sp = wg.spec;
      const flicker = 0.88 + 0.12 * Math.sin(t * sp.speed + sp.phase);
      wg.sprite.position.x = sp.x + backdropShiftX * 0.94;
      wg.mat.opacity = Math.min(0.86, sp.baseOp * warmWindowPower * flicker + flash * 0.12);
      const sc = sp.size * (0.94 + 0.08 * flicker);
      wg.sprite.scale.set(sc, sc, 1);
    }

    if (moonHalo && moonHaloMat) {
      moonHalo.position.x = 11.6 + backdropShiftX * 0.92;
      const moonVis = Math.max(0.05, nightF * 0.95 + duskF * 0.35 + (isDawn ? 0.25 : 0)) * (1 - fogD * 0.65);
      moonHaloMat.opacity = Math.min(0.62, 0.38 * moonVis * (0.92 + 0.08 * Math.sin(t * 0.9)));
    }

    if (skySheen && skySheenMat) {
      tmpMist.copy(cSheenDawn);
      if (duskF > 0.01) tmpMist.lerp(cSheenDusk, duskF * 0.72);
      if (nightF > 0.01) tmpMist.lerp(cSheenNight, nightF * 0.68);
      skySheenMat.color.copy(tmpMist);
      skySheen.position.x = 3.8 + backdropShiftX * 0.75;
      skySheenMat.opacity = Math.min(0.38, (0.12 + duskF * 0.08 + nightF * 0.10 + flash * 0.22) * (0.9 + 0.1 * Math.sin(t * 0.7)));
    }

    // 3. 窗外学院雪谷缓流霜雾飘带
    tmpMist.copy(cMistDay);
    if (duskF > 0.01) tmpMist.lerp(cMistDusk, duskF * 0.62);
    if (nightF > 0.01) tmpMist.lerp(cMistNight, nightF * 0.70);
    const windBoost = 0.75 + windS * 1.4;
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      const sp = mb.spec;
      mb.mesh.position.x = sp.x + Math.sin(t * 0.18 * windBoost + sp.phase) * 1.45 + camX * 0.09;
      mb.mesh.position.y = sp.y + Math.cos(t * 0.24 + sp.phase) * 0.12;
      mb.mat.color.copy(tmpMist);
      mb.mat.opacity = Math.min(0.36, sp.baseOp * (0.85 + fogD * 1.55 + nightF * 0.18) + flash * 0.08);
    }

    // 4. 窗外双纵深缓飘细雪与星霜微尘
    outerSnowMotesNear.update(safeDt, t, env);
    outerStarDustFar.update(safeDt, t, env);
  }

  function dispose() {
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      const item = hiddenPlaceholders[i];
      try {
        if (item && item.obj) item.obj.visible = item.prevVisible;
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
