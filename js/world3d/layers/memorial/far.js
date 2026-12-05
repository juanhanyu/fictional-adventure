/**
 * js/world3d/layers/memorial/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 毕业生纪念林（memorial）— 远景精修层（Far Layer）
 *
 * 视觉构成（严格零 import，纯 LF，全量 tracker 释放，零新增 PointLight）：
 *   1. 可逆隐藏基底 2 片远景暗色剪影挡板（z <= -18 且 width >= 70 的 PlaneGeometry），
 *      绝不触碰 C 位三姐妹并肩之树、中景白桦/红枫、木桥、萤火池或任何出口与交互；
 *      dispose() 时 100% 还原原 visible 状态。
 *   2. 挂载圣阿斯拉毕业生纪念林全景弧幕（H.createPaintedBackdropPlane，
 *      url: 'assets/world3d/backdrops/memorial_far.webp', fallbackType: 'forest'），
 *      以 110×36、曲率半径 65 的同心弧幕精准对齐林径地平线（y = 11.4, z = -47），
 *      令银雪林海与暮光远山在 3D 树冠上方与林隙间壮阔露头。
 *   3. 远林银蓝/暮金柔雾飘带 + 高空微光云纱 + 暮光树冠天光晕（无 PointLight），
 *      统一清透银雪白 + 冰青 + 淡金暮光色温，随昼夜、风力、雾气与闪电柔和呼吸。
 *   4. 双纵深带 H.createSunbeamDustMotes 飘落光瓣与微萤花粉尘，零每帧 GC。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 柔和远林水平雾霭飘带贴图（四边羽化无硬边，Node 无 DOM 时返回 null） */
function createGroveMistRibbonTexture(THREE, tracker, seedOffset = 0) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const blobs = [
    [0.19, 0.56, 0.20, 0.34, 0.36],
    [0.39, 0.49, 0.27, 0.42, 0.52],
    [0.58, 0.52, 0.28, 0.40, 0.50],
    [0.79, 0.55, 0.21, 0.34, 0.34],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, alpha] = blobs[i];
    const shiftX = Math.sin(seedOffset * 1.7 + i * 2.1) * 0.03;
    const shiftY = Math.cos(seedOffset * 1.3 + i * 1.5) * 0.04;
    ctx.save();
    ctx.translate((bx + shiftX) * w, (by + shiftY) * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(240, 248, 255, ${alpha})`);
    grad.addColorStop(0.52, `rgba(202, 230, 252, ${(alpha * 0.46).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(202, 230, 252, 0)');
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

/** 高空柔和暮光微云飘纱贴图（四边羽化，点缀远山天际线） */
function createTwilightCloudVeilTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const wisps = [
    [0.26, 0.52, 0.25, 0.26, 0.40],
    [0.50, 0.46, 0.34, 0.32, 0.54],
    [0.74, 0.54, 0.24, 0.25, 0.38],
  ];
  for (const [cx, cy, rx, ry, op] of wisps) {
    ctx.save();
    ctx.translate(cx * w, cy * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, -0.15, 0.04, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(255, 245, 230, ${op})`);
    g.addColorStop(0.45, `rgba(224, 239, 255, ${(op * 0.5).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(224, 239, 255, 0)');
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

/**
 * 精准可逆隐藏 memorial.js 基底中 2 片远景平直暗色剪影挡板（farForest1 / farForest2）：
 *   - 仅匹配 PlaneGeometry 且 z <= -18 且 width >= 70；
 *   - 绝不触碰任何 3D 树木、三姐妹并肩之树、地面、林间暮雾带、木桥或萤火池。
 */
function hideDistantCutoutPlanes(built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.traverse((obj) => {
    if (
      obj &&
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'PlaneGeometry' &&
      obj.geometry.parameters &&
      obj.geometry.parameters.width >= 70 &&
      obj.position &&
      obj.position.z <= -18
    ) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/** 安全获取共享柔光圆盘贴图（兼容无 DOM 冒烟环境） */
function safeGetGlowDisc(worldTex) {
  if (!worldTex || typeof worldTex.glowDisc !== 'function') return null;
  try {
    return worldTex.glowDisc();
  } catch (_) {
    return null;
  }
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
  group.name = 'memorial_far_layer';

  // 1. 可逆隐藏基底 2 片平直远林剪影挡板，释放高清银雪林海远山视野
  const hiddenPlanes = hideDistantCutoutPlanes(built);

  // 2. 挂载毕业生纪念林全景弧幕（110×36，曲率半径 65，底缘隐于林坡之下，银雪远山在树冠上方与林隙壮阔露头）
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/memorial_far.webp',
    fallbackType: 'forest',
    width: 110,
    height: 36,
    curveRadius: 65,
    fog: false,
    edgeFade: true,
    opacity: 0.98,
    tint: 0xf4f8ff,
    emissiveIntensity: 0.48,
    parallax: 0.18,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.position.set(0, 11.4, -47);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 林海柔雾飘带与高空暮云（分层衔接 3D 树林与远山全景，绝不遮挡铭牌与主树）
  const glowTex = safeGetGlowDisc(worldTex);
  const mistTexA = createGroveMistRibbonTexture(THREE, tracker, 1);
  const mistTexB = createGroveMistRibbonTexture(THREE, tracker, 2);
  const cloudVeilTex = createTwilightCloudVeilTexture(THREE, tracker);

  const mistRibbons = [];
  if (mistTexA) {
    const ribbonSpecs = [
      // 远山山麓低谷银雾带（承接地形后坡与全景弧幕地平线）
      { x: -24, y: 4.1, z: -34.5, w: 38, h: 6.4, baseOp: 0.15, speed: 0.28, amp: 3.4, phase: 0.4, tex: mistTexA, parallax: 0.14 },
      { x: 1,   y: 4.5, z: -36.0, w: 46, h: 6.8, baseOp: 0.14, speed: 0.24, amp: 3.8, phase: 1.9, tex: mistTexB || mistTexA, parallax: 0.15 },
      { x: 25,  y: 4.2, z: -34.0, w: 38, h: 6.4, baseOp: 0.15, speed: 0.26, amp: 3.4, phase: 3.4, tex: mistTexA, parallax: 0.14 },
      // 树冠后缘半空薄霭（透过白桦与红枫林隙轻轻流动）
      { x: -13, y: 7.4, z: -26.5, w: 32, h: 5.4, baseOp: 0.10, speed: -0.20, amp: 2.8, phase: 4.8, tex: mistTexB || mistTexA, parallax: 0.10 },
      { x: 14,  y: 7.6, z: -26.0, w: 34, h: 5.4, baseOp: 0.10, speed: -0.18, amp: 3.0, phase: 5.9, tex: mistTexA, parallax: 0.10 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: sp.tex,
        color: 0xe6f2ff,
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

  // 高空暮光微云飘纱（衬托银雪远山巅与苍穹过渡）
  const cloudBands = [];
  if (cloudVeilTex) {
    const cloudSpecs = [
      { x: -18, y: 17.8, z: -43.5, w: 42, h: 7.5, baseOp: 0.14, speed: 0.16, amp: 4.8, phase: 0.7 },
      { x: 16,  y: 19.2, z: -44.2, w: 46, h: 8.0, baseOp: 0.13, speed: -0.14, amp: 5.2, phase: 2.9 },
    ];
    for (let i = 0; i < cloudSpecs.length; i++) {
      const cs = cloudSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: cloudVeilTex,
        color: 0xfef0dc,
        transparent: true,
        opacity: cs.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(cs.w, cs.h)), mat);
      mesh.position.set(cs.x, cs.y, cs.z);
      mesh.renderOrder = -6;
      group.add(mesh);
      cloudBands.push({ mesh, mat, spec: cs });
    }
  }

  // 4. 暮光树冠天光晕（位于树冠林隙上空，无 PointLight，强化暮光透林通透感）
  const skyAuras = [];
  if (glowTex) {
    const auraSpecs = [
      { x: -2.2, y: 13.8, z: -41.5, sx: 36, sy: 18, baseOp: 0.16, warm: 0.72, phase: 0.4 },
      { x: 8.6,  y: 12.6, z: -40.8, sx: 28, sy: 15, baseOp: 0.14, warm: 0.85, phase: 1.8 },
      { x: -13.4, y: 12.4, z: -41.0, sx: 26, sy: 14, baseOp: 0.12, warm: 0.45, phase: 3.2 },
    ];
    for (let i = 0; i < auraSpecs.length; i++) {
      const as = auraSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe0b8,
        transparent: true,
        opacity: as.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(as.x, as.y, as.z);
      sp.scale.set(as.sx, as.sy, 1);
      sp.renderOrder = -4;
      group.add(sp);
      skyAuras.push({ sprite: sp, mat, spec: as });
    }
  }

  // 5. 飘落光瓣与微萤花粉尘（H.createSunbeamDustMotes · 林隙中远带 + 树冠暮光高带）
  const groveDustMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 52 : 112,
    width: 44,
    height: 10.5,
    depth: 9,
    colors: [0xf4f9ff, 0xbae6fd, 0xfde68a, 0xffdfb4, 0xfce7f3],
    size: 24,
    opacity: 0.68,
    speed: 0.24,
    seed: 709,
  });
  groveDustMotes.position.set(0, 5.8, -14.5);
  if (groveDustMotes.points) {
    groveDustMotes.points.renderOrder = 2;
  }
  group.add(groveDustMotes);

  const canopyTwilightMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 84,
    width: 54,
    height: 12.5,
    depth: 10,
    colors: [0xf0f9ff, 0x93c5fd, 0xfde68a, 0xffd5a6],
    size: 26,
    opacity: 0.62,
    speed: 0.19,
    seed: 733,
  });
  canopyTwilightMotes.position.set(0, 11.8, -26.5);
  if (canopyTwilightMotes.points) {
    canopyTwilightMotes.points.renderOrder = 2;
  }
  group.add(canopyTwilightMotes);

  // ==========================================================================
  // 每帧动态联动 update(dt, elapsed, env) — 零临时对象 GC 分配
  // ==========================================================================
  const mistDayCol = new THREE.Color(0xe6f2ff);
  const mistDuskCol = new THREE.Color(0xf6cfb8);
  const mistNightCol = new THREE.Color(0x5b7fb8);

  const cloudDayCol = new THREE.Color(0xf4f9ff);
  const cloudDuskCol = new THREE.Color(0xffd7b2);
  const cloudNightCol = new THREE.Color(0x6e8ec4);

  const auraCoolCol = new THREE.Color(0xbae6fd);
  const auraWarmCol = new THREE.Color(0xffdfa8);
  const auraNightCol = new THREE.Color(0x6da0e8);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const fog = typeof env.fogDensity === 'number' ? env.fogDensity : 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.25;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 全景弧幕视差与昼夜/雾气/雷电融合
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-12, Math.min(12, env.playerX || 0));
    backdrop.update(safeElapsed, env, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        tmpColA.copy(mistDayCol);
        if (duskF > 0.01) tmpColA.lerp(mistDuskCol, duskF * 0.62);
        if (nightF > 0.01) tmpColA.lerp(mistNightCol, nightF * 0.68);
        backdrop.material.color.lerp(tmpColA, Math.min(0.38, fog * 0.38));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity += flash * 0.45;
      }
    }

    // 2. 林海柔雾飘带缓慢漂移与色温联动
    tmpColA.copy(mistDayCol);
    if (duskF > 0.01) tmpColA.lerp(mistDuskCol, duskF * 0.64);
    if (nightF > 0.01) tmpColA.lerp(mistNightCol, nightF * 0.70);

    const windBoost = 0.75 + wind * 1.35;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(safeElapsed * sp.speed * windBoost + sp.phase) * sp.amp;
      r.mesh.position.x = sp.x + drift + camX * sp.parallax;
      r.mesh.position.y = sp.y + Math.cos(safeElapsed * 0.24 + sp.phase) * 0.28;
      r.mat.color.copy(tmpColA);
      const targetOp = sp.baseOp * (0.82 + fog * 1.45 + duskF * 0.18 + nightF * 0.14);
      r.mat.opacity = Math.min(0.34, targetOp + flash * 0.10);
    }

    // 3. 高空暮云缓行
    tmpColB.copy(cloudDayCol);
    if (duskF > 0.01) tmpColB.lerp(cloudDuskCol, duskF * 0.72);
    if (nightF > 0.01) tmpColB.lerp(cloudNightCol, nightF * 0.68);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      const cs = cb.spec;
      cb.mesh.position.x = cs.x + Math.sin(safeElapsed * cs.speed * windBoost + cs.phase) * cs.amp + camX * 0.16;
      cb.mat.color.copy(tmpColB);
      cb.mat.opacity = Math.min(0.28, cs.baseOp * (0.85 + duskF * 0.25 - nightF * 0.22) + flash * 0.12);
    }

    // 4. 暮光树冠天光晕柔和呼吸
    for (let i = 0; i < skyAuras.length; i++) {
      const a = skyAuras[i];
      const as = a.spec;
      tmpColA.copy(auraCoolCol).lerp(auraWarmCol, as.warm * (0.42 + duskF * 0.58));
      if (nightF > 0.01) tmpColA.lerp(auraNightCol, nightF * 0.72);
      a.mat.color.copy(tmpColA);
      const breath = 0.88 + 0.12 * Math.sin(safeElapsed * 0.85 + as.phase);
      const envGain = 0.78 + duskF * 0.34 + nightF * 0.16;
      a.mat.opacity = Math.min(0.34, (as.baseOp * envGain + flash * 0.18) * breath);
      a.sprite.position.x = as.x + camX * 0.16;
    }

    // 5. 飘落光瓣与微萤花粉尘更新
    groveDustMotes.update(safeDt, safeElapsed, env);
    canopyTwilightMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    for (let i = 0; i < hiddenPlanes.length; i++) {
      try {
        if (hiddenPlanes[i].obj) {
          hiddenPlanes[i].obj.visible = hiddenPlanes[i].prevVisible;
        }
      } catch (_) {}
    }
    hiddenPlanes.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
