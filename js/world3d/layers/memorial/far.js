/**
 * js/world3d/layers/memorial/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 毕业生纪念林（memorial）— 远景精修层（Far Layer）
 *
 * 视觉构成（严格零 import，纯 LF，全量 tracker 释放，零新增 PointLight）：
 *   1. 可逆隐藏基底遗留的远景纯平剪影挡板（farForest1 / farForest2 等），
 *      绝不触碰 C 位三姐妹并肩之树、中景白桦/红枫、木桥、萤火池或任何出口与交互；
 *      dispose() 时 100% 还原原 visible 状态。
 *   2. 挂载圣阿斯拉毕业生纪念林全景弧幕（H.createPaintedBackdropPlane，
 *      url: 'assets/world3d/backdrops/memorial_far.webp', fallbackType: 'forest'），
 *      以 112×34、曲率半径 72 精准贴合地平线（y = 7.8, z = -46，fog: false）：
 *      粉林雪谷透林而出，暮光雪山群峰在树冠上方璀璨完整展开，彻底告别折纸山与直尺截断。
 *   3. 统一昼夜与大雾色温：黄昏清透淡紫/冰青空气透视，夜晚严格统一纯净雪瓷冰蓝/银青月雾
 *      （严禁混入黄昏红褐土雾 0xc88a7d），克制高空薄云与柔光晕（消除右上角僵硬白条）。
 *   4. 双纵深带 H.createSunbeamDustMotes 精巧细微星芒光尘（瘦身至 8–9px，暖香槟金 + 冰青微光）。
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
    [0.20, 0.56, 0.21, 0.34, 0.32],
    [0.40, 0.50, 0.26, 0.40, 0.46],
    [0.60, 0.52, 0.27, 0.38, 0.44],
    [0.80, 0.55, 0.20, 0.32, 0.30],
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
    grad.addColorStop(0.55, `rgba(202, 228, 252, ${(alpha * 0.42).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(202, 228, 252, 0)');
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

/** 地平线柔和空气透视薄雾贴图（仅贴合远草坡与雪谷交界，绝不遮挡雪山主峰与右上天际） */
function createHorizonAtmosphereVeilTexture(THREE, tracker) {
  const w = 512;
  const h = 160;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 垂直大气渐变：下沿柔透衔接霜青灌木与远草坡 -> 中下丰润柔紫乳白山岚彻底抹平前绿后雪切线 -> 上沿迅速全透明露出清晰雪峰
  const vg = ctx.createLinearGradient(0, h, 0, 0);
  vg.addColorStop(0.0, 'rgba(226, 220, 238, 0.0)');
  vg.addColorStop(0.14, 'rgba(234, 224, 244, 0.84)');
  vg.addColorStop(0.36, 'rgba(238, 228, 248, 0.90)');
  vg.addColorStop(0.58, 'rgba(230, 224, 248, 0.46)');
  vg.addColorStop(0.80, 'rgba(222, 224, 248, 0.12)');
  vg.addColorStop(1.0, 'rgba(220, 224, 248, 0.0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  // 左右边缘柔和羽化，杜绝任何水平切边
  ctx.globalCompositeOperation = 'destination-in';
  const hg = ctx.createLinearGradient(0, 0, w, 0);
  hg.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  hg.addColorStop(0.16, 'rgba(255, 255, 255, 1)');
  hg.addColorStop(0.84, 'rgba(255, 255, 255, 1)');
  hg.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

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
 * 精准可逆隐藏 memorial.js 基底中遗留遮挡远景的纯平剪影挡板（farForest1 / farForest2 等）
 */
function hideDistantCutoutPlanes(built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry || obj.geometry.type !== 'PlaneGeometry') {
      return;
    }
    const params = obj.geometry.parameters || {};
    const isTaggedCutout = !!(obj.userData && obj.userData.isDistantCutout);
    const isVerticalDistantWall =
      params.width >= 30 &&
      params.height >= 8 &&
      Math.abs(obj.rotation ? obj.rotation.x : 0) < 0.6 &&
      obj.position &&
      obj.position.z <= -12;
    if (isTaggedCutout || isVerticalDistantWall) {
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

  // 1. 可逆隐藏基底遗留的 2 片平直远林剪影挡板，释放高清暮光雪山粉林全景画视野
  const hiddenPlanes = hideDistantCutoutPlanes(built);

  // 2. 挂载毕业生纪念林全景弧幕（assets/world3d/backdrops/memorial_far.webp）
  //    尺寸 112×34、曲率半径 72、中心 y=7.8, z=-46，fog: false 杜绝黄昏红褐雾糊染雪山！
  //    投影对齐：雪谷粉林落于 y=0.3~7.8m 透过林干清晰呈现，暮光雪峰落于 y=7.8~16.6m 完整入画
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/memorial_far.webp',
    fallbackType: 'forest',
    width: 112,
    height: 34,
    curveRadius: 72,
    fog: false,
    edgeFade: true,
    opacity: 1.0,
    tint: 0xf8faff,
    emissiveIntensity: 0.68,
    parallax: 0.14,
    segsX: 52,
    segsY: 8,
    depthWrite: false,
  });
  backdrop.position.set(0, 7.8, -46.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  if (backdrop.material) {
    backdrop.material.fog = false;
  }
  group.add(backdrop);

  // 3. 轻薄地平线空气透视薄雾 + 贴地远林柔雾飘带（衔接延展起伏草坡与雪谷画卷，绝不挡峰、绝无右上僵硬白条）
  const glowTex = safeGetGlowDisc(worldTex);
  const horizonVeilTex = createHorizonAtmosphereVeilTexture(THREE, tracker);
  const mistTexA = createGroveMistRibbonTexture(THREE, tracker, 1);
  const mistTexB = createGroveMistRibbonTexture(THREE, tracker, 2);

  const horizonVeils = [];
  if (horizonVeilTex) {
    const veilSpecs = [
      // 前层贴地柔雾幕（z = -17.8，紧贴中远景霜青低灌与草坡过渡带，抹平前绿后雪硬切！）
      { y: 1.48, z: -17.8, w: 96, h: 4.5, baseOp: 0.62, maxOp: 0.76, parallax: 0.11, order: -6 },
      // 后层远谷轻岚幕（z = -24.2，丝滑承接全景雪谷底缘，上沿低于雪峰主体！）
      { y: 2.02, z: -24.2, w: 110, h: 5.8, baseOp: 0.56, maxOp: 0.72, parallax: 0.14, order: -7 },
    ];
    for (let i = 0; i < veilSpecs.length; i++) {
      const vs = veilSpecs[i];
      const hvMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: horizonVeilTex,
        color: 0xe6d4e8,
        transparent: true,
        opacity: vs.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const hvMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(vs.w, vs.h)), hvMat);
      hvMesh.position.set(0, vs.y, vs.z);
      hvMesh.renderOrder = vs.order;
      group.add(hvMesh);
      horizonVeils.push({ mesh: hvMesh, mat: hvMat, spec: vs });
    }
  }

  const mistRibbons = [];
  if (mistTexA) {
    const ribbonSpecs = [
      // 贴合 z = -15.5..-23.5, y = 0.95..2.35 的双层柔雾飘带，丝滑消融远草坡与全景雪谷接缝，绝不遮挡雪峰
      { x: -24, y: 1.38, z: -22.5, w: 42, h: 3.8, baseOp: 0.27, speed: 0.20, amp: 2.8, phase: 0.4, tex: mistTexA, parallax: 0.12 },
      { x: 0,   y: 1.55, z: -23.5, w: 58, h: 4.1, baseOp: 0.30, speed: 0.18, amp: 3.2, phase: 1.9, tex: mistTexB || mistTexA, parallax: 0.13 },
      { x: 24,  y: 1.42, z: -22.2, w: 42, h: 3.8, baseOp: 0.27, speed: 0.21, amp: 2.8, phase: 3.4, tex: mistTexA, parallax: 0.12 },
      // 近远交界贴地柔紫乳白轻岚（覆盖 z = -15.6..-19.2, y = 1.05..2.05，柔化中景灌木脚与远雪谷过渡）
      { x: -13, y: 1.55, z: -16.8, w: 34, h: 3.1, baseOp: 0.22, speed: -0.16, amp: 2.2, phase: 4.8, tex: mistTexB || mistTexA, parallax: 0.08 },
      { x: 0,   y: 1.25, z: -15.8, w: 36, h: 2.8, baseOp: 0.24, speed: 0.14,  amp: 2.0, phase: 2.7, tex: mistTexA, parallax: 0.07 },
      { x: 13,  y: 1.60, z: -16.6, w: 34, h: 3.1, baseOp: 0.22, speed: -0.15, amp: 2.4, phase: 5.9, tex: mistTexA, parallax: 0.08 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: sp.tex,
        color: 0xe6d4e8,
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

  // 4. 克制的远方暮光落日微晕（仅呼应 memorial_far.webp 左侧暖金落日，夜晚彻底归零，杜绝右上角僵硬白条）
  const skyAuras = [];
  if (glowTex) {
    const auraSpecs = [
      { x: -17.5, y: 9.2, z: -42.0, sx: 26, sy: 12, baseOp: 0.085, phase: 0.4 },
      { x: -6.0,  y: 9.8, z: -42.5, sx: 22, sy: 10, baseOp: 0.055, phase: 2.1 },
    ];
    for (let i = 0; i < auraSpecs.length; i++) {
      const as = auraSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe4be,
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

  // 5. 精致细微林隙星芒光尘（瘦身至 8–9px，收敛为优雅暖香槟金 + 冰青雪白微光，无巨型荧光圆饼）
  const groveDustMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 78,
    width: 44,
    height: 9.5,
    depth: 9,
    colors: [0xf4f9ff, 0xbae6fd, 0xf6df9c, 0xffe8ba],
    size: 8.5,
    opacity: 0.40,
    speed: 0.22,
    seed: 709,
  });
  groveDustMotes.position.set(0, 5.6, -15.5);
  if (groveDustMotes.points) {
    groveDustMotes.points.renderOrder = 2;
  }
  group.add(groveDustMotes);

  const canopyTwilightMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 28 : 58,
    width: 52,
    height: 11.0,
    depth: 10,
    colors: [0xf2f9ff, 0xa8dcff, 0xf5dc96],
    size: 9.5,
    opacity: 0.34,
    speed: 0.17,
    seed: 733,
  });
  canopyTwilightMotes.position.set(0, 11.2, -26.5);
  if (canopyTwilightMotes.points) {
    canopyTwilightMotes.points.renderOrder = 2;
  }
  group.add(canopyTwilightMotes);

  // ==========================================================================
  // 每帧动态联动 update(dt, elapsed, env) — 严控零 GC 分配 + 昼夜大雾纯正色温
  // ==========================================================================
  const backdropDayCol = new THREE.Color(0xf6faff);
  const backdropDuskCol = new THREE.Color(0xfbf2ff);
  const backdropNightCol = new THREE.Color(0x7ca2dc);

  const backdropDayEm = new THREE.Color(0xf4f9ff);
  const backdropDuskEm = new THREE.Color(0xf7efff);
  const backdropNightEm = new THREE.Color(0x6e98d6);

  // 严禁混入黄昏红褐土雾 0xc88a7d！统一纯净雪瓷冰蓝 / 柔紫乳白暮岚 0xe6d4e8 / 银青夜雾（精准衔接 memorial_far.webp 雪谷）
  const mistDayCol = new THREE.Color(0xe0eefb);
  const mistDuskCol = new THREE.Color(0xe6d4e8);
  const mistNightCol = new THREE.Color(0x6688c2);

  const auraDuskCol = new THREE.Color(0xffe0b2);
  const auraMoonCol = new THREE.Color(0x78a8ec);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.4;
    const fog = typeof env.fogDensity === 'number' ? env.fogDensity : 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.25;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 区分纯净夜晚（nightF 高且 duskF 低）与黄昏（duskF 高时 world-atmosphere 含 0.25 nightFactor）
    const pureNight = Math.max(0, Math.min(1, (nightF - duskF * 0.30) / 0.70));

    // 1. 全景弧幕视差与清透昼夜/大雾色调融合（100% 展示 memorial_far.webp 暮光雪山粉林）
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-12, Math.min(12, env.playerX || 0));
    backdrop.update(safeElapsed, env, camX);

    if (backdrop.material) {
      tmpColA.copy(backdropDayCol);
      if (duskF > 0.01) tmpColA.lerp(backdropDuskCol, duskF * 0.85);
      if (pureNight > 0.01) tmpColA.lerp(backdropNightCol, pureNight * 0.92);

      tmpColB.copy(backdropDayEm);
      if (duskF > 0.01) tmpColB.lerp(backdropDuskEm, duskF * 0.85);
      if (pureNight > 0.01) tmpColB.lerp(backdropNightEm, pureNight * 0.95);

      if (fog > 0.02) {
        const fogBlendCol = pureNight > 0.35 ? mistNightCol : (duskF > 0.35 ? mistDuskCol : mistDayCol);
        tmpColA.lerp(fogBlendCol, Math.min(0.28, fog * 0.28));
      }
      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColB);
      const baseEm = 0.62 + sunF * 0.14 + duskF * 0.14 - pureNight * 0.22;
      backdrop.material.emissiveIntensity = Math.max(0.36, baseEm) + flash * 0.42;
    }

    // 2. 地平线空气透视薄雾 + 远林柔雾飘带（纯净银青夜雾 / 柔紫乳白暮岚 0xe6d4e8，彻底杜绝红褐土雾）
    tmpColA.copy(mistDayCol);
    if (duskF > 0.01) tmpColA.lerp(mistDuskCol, Math.min(1.0, duskF * 0.94));
    if (pureNight > 0.01) tmpColA.lerp(mistNightCol, pureNight * 0.94);

    for (let i = 0; i < horizonVeils.length; i++) {
      const hv = horizonVeils[i];
      hv.mesh.position.x = camX * hv.spec.parallax;
      hv.mat.color.copy(tmpColA);
      const hvOp = hv.spec.baseOp * (0.88 + fog * 0.85 + duskF * 0.14 + pureNight * 0.08);
      hv.mat.opacity = Math.min(hv.spec.maxOp, hvOp + flash * 0.07);
    }

    const windBoost = 0.75 + wind * 1.25;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(safeElapsed * sp.speed * windBoost + sp.phase) * sp.amp;
      r.mesh.position.x = sp.x + drift + camX * sp.parallax;
      r.mesh.position.y = sp.y + Math.cos(safeElapsed * 0.24 + sp.phase) * 0.16;
      r.mat.color.copy(tmpColA);
      const targetOp = sp.baseOp * (0.86 + fog * 0.95 + duskF * 0.16 + pureNight * 0.10);
      r.mat.opacity = Math.min(0.44, targetOp + flash * 0.08);
    }

    // 3. 克制的左侧落日微光晕（夜晚切换极淡银蓝月晖并大幅收敛，杜绝天际白斑）
    for (let i = 0; i < skyAuras.length; i++) {
      const a = skyAuras[i];
      const as = a.spec;
      tmpColA.copy(auraDuskCol);
      if (pureNight > 0.01) tmpColA.lerp(auraMoonCol, pureNight);
      a.mat.color.copy(tmpColA);
      const breath = 0.90 + 0.10 * Math.sin(safeElapsed * 0.8 + as.phase);
      const duskGain = 0.35 + duskF * 0.75;
      const nightAtten = 1.0 - pureNight * 0.72;
      a.mat.opacity = Math.min(0.16, (as.baseOp * duskGain * nightAtten + flash * 0.12) * breath);
      a.sprite.position.x = as.x + camX * 0.14;
    }

    // 4. 细微星芒光尘更新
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
