/**
 * js/world3d/layers/training_field/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 结界演武训练场 — 远景精修层（Far Layer）
 *
 * 视觉构成（严格零模块导入语句、零新增点光源、全 Canvas 兜底与全 tracker 回收）：
 *   1. 雪峰结界全景环幕（H.createPaintedBackdropPlane · 96×33 弧形环幕）
 *      挂载 assets/world3d/backdrops/training_field_far.webp（fallbackType: 'alpine'），
 *      结合 1080p 英雄视角（height 5.2 / dist 15.6 / fov 37 / lookY 2.3）与远景仰拍精确校准
 *      position.y = 8.2 / z = -54 / curveRadius = 62，使雪峰群岭、远景钟塔与魔导结界在哥特拱廊上方壮阔露头；
 *      同时遍历 built.group 可逆隐藏 nearAlpine/farAlpine（z=-39/-54 无贴图纯色远山）与旧圆锥占位（dispose 100% 复原 prevVisible）。
 *   2. 高空双层结界魔导穹顶星环（冰青 #93c5fd × 淡金 #e5c16b）：
 *      - 主演武结界穹顶星环：缓倾 0.14 rad，360° 完整闪耀于 1080p 英雄视角上空，
 *        配程序化符文星盘环带、12 枚冰晶菱星、8 枚淡金星钻、4 道极细穹顶结界经弧与星芒微粒。
 *      - 高空雪峰苍穹星冠双环：呼应远景雪峰与学院主钟塔尖顶，贯通极细冰青天穹光丝。
 *   3. 飘逸冰青/淡金远景光雾飘带 + 双纵深体积雪晶与淡金魔力尘（H.createSunbeamDustMotes）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化结界星盘符文环带贴图（冰青 + 淡金六角结界印，Node 无 DOM 安全降级返回 null） */
function createBarrierRuneBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下双层纤细冰青/香槟金结界轨道线
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 16); ctx.lineTo(w, 16);
  ctx.moveTo(0, h - 16); ctx.lineTo(w, h - 16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.62)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 24); ctx.lineTo(w, 24);
  ctx.moveTo(0, h - 24); ctx.lineTo(w, h - 24);
  ctx.stroke();

  // 72 等分魔导星盘细刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    const mid = i % 3 === 0;
    const tickH = major ? 16 : mid ? 10 : 5;
    ctx.strokeStyle = major
      ? 'rgba(254, 243, 199, 0.88)'
      : 'rgba(147, 197, 253, 0.64)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 16); ctx.lineTo(x, 16 + tickH);
    ctx.moveTo(x, h - 16); ctx.lineTo(x, h - 16 - tickH);
    ctx.stroke();
  }

  // 12 组圣阿斯拉演武结界六角菱星徽记
  const segCount = 12;
  const segW = w / segCount;
  const cy = h * 0.5;
  for (let i = 0; i < segCount; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 1;

    ctx.strokeStyle = isGold
      ? 'rgba(229, 193, 107, 0.90)'
      : 'rgba(186, 230, 253, 0.94)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
      const rx = cx + Math.cos(a) * 20;
      const ry = cy + Math.sin(a) * 20;
      if (k === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.stroke();

    // 内层冰晶星芒十字
    ctx.strokeStyle = isGold
      ? 'rgba(254, 249, 195, 0.96)'
      : 'rgba(238, 246, 255, 0.96)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy); ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16);
    ctx.stroke();

    // 两侧魔力节点圆环
    const leftX = i * segW + 18;
    const rightX = (i + 1) * segW - 18;
    ctx.fillStyle = isGold
      ? 'rgba(229, 193, 107, 0.78)'
      : 'rgba(147, 197, 253, 0.80)';
    for (const gx of [leftX, rightX]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gx, cy, 7.0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和远景水平光雾飘带贴图（四边羽化无硬边） */
function createMistRibbonTexture(THREE, tracker, warm = false) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const blobs = [
    [0.20, 0.54, 0.22, 0.34, 0.40],
    [0.42, 0.48, 0.28, 0.42, 0.56],
    [0.62, 0.50, 0.26, 0.38, 0.48],
    [0.80, 0.55, 0.20, 0.32, 0.35],
  ];
  const coreRgb = warm ? '254, 243, 206' : '238, 246, 255';
  const midRgb = warm ? '229, 193, 107' : '147, 197, 253';

  for (const [bx, by, rx, ry, alpha] of blobs) {
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(${coreRgb}, ${alpha})`);
    grad.addColorStop(0.52, `rgba(${midRgb}, ${(alpha * 0.46).toFixed(3)})`);
    grad.addColorStop(1.0, `rgba(${midRgb}, 0)`);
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

/**
 * 构建双层逆向旋转结界魔导穹顶星环组件（冰青外环 + 香槟淡金内环 + 可选穹顶结界经弧 + 轨迹光点）
 */
function buildBarrierDomeRingAssembly(THREE, tracker, {
  outerRadius = 15.0,
  innerRadius = 11.8,
  innerOffsetY = 0.88,
  outerTube = 0.072,
  innerTube = 0.056,
  outerStarCount = 12,
  innerGemCount = 8,
  sparkCount = 36,
  withRuneBand = true,
  withDomeRibs = false,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.064,
  innerSpeed = -0.092,
} = {}) {
  const root = new THREE.Group();
  const outerPivot = new THREE.Group();
  const innerPivot = new THREE.Group();
  innerPivot.position.y = innerOffsetY;
  root.add(outerPivot, innerPivot);

  const animatedMats = [];
  const registerMat = (mat, baseOp, isGold = false) => {
    animatedMats.push({ mat, baseOp, isGold });
    return mat;
  };

  // --- 外层冰青结界主环与伴生细环（白昼轻透淡冰金微光，暮夜华丽亮起） ---
  const cyanMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.38, false);

  const cyanFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.28, false);

  const cyanRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 96)),
    cyanMainMat
  );
  cyanRingMain.rotation.x = Math.PI * 0.5;
  cyanRingMain.renderOrder = 1;

  const cyanRingOut = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.64, outerTube * 0.42, 8, 96)),
    cyanFineMat
  );
  cyanRingOut.rotation.x = Math.PI * 0.5;
  cyanRingOut.renderOrder = 1;

  const cyanRingIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.56, outerTube * 0.36, 8, 84)),
    cyanFineMat
  );
  cyanRingIn.rotation.x = Math.PI * 0.5;
  cyanRingIn.renderOrder = 1;

  outerPivot.add(cyanRingMain, cyanRingOut, cyanRingIn);

  // 可选：精致星盘符文透光环带
  if (withRuneBand && runeBandTex) {
    const bandMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.28, false);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 1.38, outerRadius - 1.38, 0.88, 72, 1, true)),
      bandMat
    );
    bandMesh.position.y = innerOffsetY * 0.44;
    bandMesh.renderOrder = 1;
    outerPivot.add(bandMesh);
  }

  // 可选：结界穹顶 4 道纤细弧形光肋（勾勒演武结界半穹顶轮廓，极低不透明度保持天际通透）
  if (withDomeRibs) {
    const ribMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.16, false);
    const ribGeo = tracker.geo(new THREE.TorusGeometry(outerRadius * 0.99, outerTube * 0.38, 6, 48, Math.PI));
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(ribGeo, ribMat);
      rib.rotation.y = (r / 4) * Math.PI;
      rib.scale.set(1, 0.38, 1);
      rib.renderOrder = 0;
      outerPivot.add(rib);
    }
  }

  // 外环菱星冰晶节点
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.25, 0));
  const starWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.54, false);

  const starCyanHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.34, false) : null;

  const outerStars = [];
  for (let i = 0; i < outerStarCount; i++) {
    const angle = (i / outerStarCount) * Math.PI * 2;
    const isCardinal = i % Math.max(1, Math.round(outerStarCount / 4)) === 0;
    const sx = Math.cos(angle) * outerRadius;
    const sz = Math.sin(angle) * outerRadius;

    const star = new THREE.Mesh(starGeo, isCardinal ? starWhiteMat : cyanMainMat);
    const scaleBase = isCardinal ? 1.25 : 0.80;
    star.scale.set(0.72 * scaleBase, 1.82 * scaleBase, 0.72 * scaleBase);
    star.position.set(sx, 0, sz);
    star.renderOrder = 1;
    outerPivot.add(star);
    outerStars.push({ mesh: star, phase: i * 0.79, scaleBase });

    if (starCyanHaloMat) {
      const sp = new THREE.Sprite(starCyanHaloMat);
      sp.position.set(sx, 0, sz);
      const spSize = isCardinal ? 2.75 : 1.70;
      sp.scale.set(spSize, spSize, 1);
      sp.renderOrder = 1;
      outerPivot.add(sp);
    }
  }

  // --- 内层香槟淡金魔导星环（逆向缓转） ---
  const goldMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe5c16b,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, true);

  const goldFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.26, true);

  const goldRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 84)),
    goldMainMat
  );
  goldRingMain.rotation.x = Math.PI * 0.5;
  goldRingMain.renderOrder = 1;

  const goldRingIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius - 0.52, innerTube * 0.42, 8, 72)),
    goldFineMat
  );
  goldRingIn.rotation.x = Math.PI * 0.5;
  goldRingIn.renderOrder = 1;
  innerPivot.add(goldRingMain, goldRingIn);

  // 6 段淡金外弧刻度段
  const arcGeo = tracker.geo(new THREE.TorusGeometry(innerRadius + 0.50, innerTube * 0.44, 8, 18, Math.PI * 0.21));
  for (let a = 0; a < 6; a++) {
    const arc = new THREE.Mesh(arcGeo, goldFineMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (a / 6) * Math.PI * 2;
    arc.renderOrder = 1;
    innerPivot.add(arc);
  }

  // 内环淡金星钻节点
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.30, true) : null;

  for (let i = 0; i < innerGemCount; i++) {
    const angle = (i / innerGemCount) * Math.PI * 2 + Math.PI / innerGemCount;
    const gx = Math.cos(angle) * innerRadius;
    const gz = Math.sin(angle) * innerRadius;

    const gem = new THREE.Mesh(gemGeo, goldMainMat);
    gem.scale.set(0.84, 1.52, 0.84);
    gem.position.set(gx, 0, gz);
    gem.renderOrder = 1;
    innerPivot.add(gem);

    if (goldHaloMat) {
      const sp = new THREE.Sprite(goldHaloMat);
      sp.position.set(gx, 0, gz);
      sp.scale.set(1.85, 1.85, 1);
      sp.renderOrder = 1;
      innerPivot.add(sp);
    }
  }

  // 双轨悬浮星芒微粒点阵
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cIce = new THREE.Color(0x93c5fd);
  const cWhite = new THREE.Color(0xeef6ff);
  const cGold = new THREE.Color(0xe5c16b);
  for (let i = 0; i < sparkCount; i++) {
    const onInner = i % 3 === 0;
    const rad = onInner
      ? innerRadius + ((i % 5) - 2) * 0.24
      : outerRadius + ((i % 7) - 3) * 0.22;
    const ang = (i / sparkCount) * Math.PI * 2 + (onInner ? 0.31 : 0);
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = (onInner ? innerOffsetY : 0) + Math.sin(i * 1.9) * 0.32;
    pPos[i * 3 + 2] = Math.sin(ang) * rad;
    const pick = onInner ? cGold : (i % 2 === 0 ? cIce : cWhite);
    pCol[i * 3] = pick.r;
    pCol[i * 3 + 1] = pick.g;
    pCol[i * 3 + 2] = pick.b;
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const sparkMat = registerMat(tracker.mat(new THREE.PointsMaterial({
    size: 0.62,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.48, false);
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.renderOrder = 1;
  outerPivot.add(sparkPoints);

  function update(elapsed, env = {}) {
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    outerPivot.rotation.y = elapsed * outerSpeed;
    innerPivot.rotation.y = elapsed * innerSpeed;
    root.rotation.z = Math.sin(elapsed * 0.22) * 0.022;

    // 白昼克制为淡雅冰金薄辉（0.34×），黄昏与夜晚优雅点亮（0.76×..1.28×）
    const dayScale = 0.34 + duskF * 0.42 + nightF * 0.94;
    const fogAtten = Math.max(0.42, 1.0 - fog * 0.40);
    const pulse = 0.92 + 0.08 * Math.sin(elapsed * 1.48);
    const lum = Math.min(1.42, dayScale * fogAtten * pulse + flash * 0.55);

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const goldBoost = entry.isGold ? (1.12 + duskF * 0.24 + nightF * 0.14) : 1.0;
      entry.mat.opacity = Math.min(0.92, entry.baseOp * lum * goldBoost);
    }

    for (let i = 0; i < outerStars.length; i++) {
      const s = outerStars[i];
      const tw = 0.88 + 0.18 * Math.sin(elapsed * 2.15 + s.phase);
      s.mesh.rotation.y = elapsed * 0.88 + s.phase;
      s.mesh.scale.set(0.72 * s.scaleBase * tw, 1.82 * s.scaleBase * tw, 0.72 * s.scaleBase * tw);
    }
  }

  return { group: root, update };
}

/**
 * 判断材质是否具备漫反射贴图（用于严格区分带纹理建筑/雪地地面与无贴图纯色远山墙）
 */
function materialHasDiffuseMap(mat) {
  if (!mat) return false;
  if (Array.isArray(mat)) {
    for (let i = 0; i < mat.length; i++) {
      if (mat[i] && mat[i].map) return true;
    }
    return false;
  }
  return Boolean(mat.map);
}

/**
 * 可逆扫描并隐藏 built.group 中挡在 GPT 弧幕前方的纯色/顶点色远山墙与旧锥体占位：
 *   - training_field.js 中的 nearAlpine（z=-39, 136×13.4×22）与 farAlpine（z=-54, 176×26×30）无贴图宽山脊
 *   - 兼容历史低模圆锥占位（世界坐标 z <= -32 的 ConeGeometry）
 * 严格保留 3D 哥特大钟塔（z=-25.5）、辅塔（z=-24.5）、环弧哥特拱廊（z>=-16）、看台、outerGround 地面与交互标的。
 */
function hidePlaceholderFarCones(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  const hiddenSet = new Set();
  const tmpWorldPos = new THREE.Vector3();
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();
  const tmpCenter = new THREE.Vector3();

  if (typeof built.group.updateMatrixWorld === 'function') {
    built.group.updateMatrixWorld(true);
  }
  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || obj.isInstancedMesh || !obj.geometry || hiddenSet.has(obj)) {
      return;
    }
    const gType = obj.geometry.type;
    obj.getWorldPosition(tmpWorldPos);

    const isLegacyCone = gType === 'ConeGeometry' && tmpWorldPos.z <= -32.0;
    let isAlpineWall = false;
    if (
      !isLegacyCone &&
      (gType === 'PlaneGeometry' || gType === 'BufferGeometry') &&
      !materialHasDiffuseMap(obj.material)
    ) {
      if (!obj.geometry.boundingBox && typeof obj.geometry.computeBoundingBox === 'function') {
        obj.geometry.computeBoundingBox();
      }
      if (obj.geometry.boundingBox) {
        tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        tmpBox.getSize(tmpSize);
        tmpBox.getCenter(tmpCenter);
        if (
          tmpCenter.z <= -32.0 &&
          tmpBox.max.z <= -26.0 &&
          tmpSize.x >= 50.0 &&
          tmpSize.y >= 4.0
        ) {
          isAlpineWall = true;
        }
      }
    }

    if (isLegacyCone || isAlpineWall) {
      hiddenSet.add(obj);
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/* ============================================================================
 * 远景精修主入口：enhanceFar(THREE, ctx, built)
 * ============================================================================ */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_far_layer';

  // 1. 可逆扫描远山纯色挡板（nearAlpine / farAlpine）与低模占位（dispose() 100% 复原 prevVisible）
  const hiddenCones = hidePlaceholderFarCones(THREE, built);

  // 2. 挂载雪峰结界全景弧形环幕（96×33，curveRadius 62，y = 8.2 → y ∈ [-8.3, +24.7]）
  //    outerGround 后沿（y ≈ -1.8）稳落于画底柔雾裙带 v ≈ 0.20；
  //    3D 拱廊女儿墙上方（y ≈ 9.3..14.9 → v ≈ 0.53..0.70）清晰展现完整雪峰群岭、远方钟塔与冰蓝魔导尖塔
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/training_field_far.webp',
    fallbackType: 'alpine',
    width: 96,
    height: 33,
    curveRadius: 62,
    fog: false,
    edgeFade: true,
    opacity: 0.99,
    tint: 0xf4f9ff,
    emissiveIntensity: 0.56,
    parallax: 0.24,
    segsX: 40,
    segsY: 6,
  });
  backdrop.position.set(0, 8.2, -54.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 远景雪原过渡裙带（柔和衔接 outerGround 后沿 z=-37 与环幕画底冰雾带 z=-54，杜绝地平线缝隙）
  const horizonSnowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdce8f7,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    fog: true,
  }));
  const horizonSnowSkirt = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(92, 20)),
    horizonSnowMat
  );
  horizonSnowSkirt.rotation.x = -Math.PI * 0.5;
  horizonSnowSkirt.position.set(0, -0.07, -45.5);
  horizonSnowSkirt.renderOrder = -8;
  group.add(horizonSnowSkirt);

  // 3. 飘逸冰青 / 淡金远景光雾飘带与天穹圣晶辉光（克制轻透，让 GPT 雪峰与结界穹顶清朗显影）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const cyanMistTex = createMistRibbonTexture(THREE, tracker, false);
  const goldMistTex = createMistRibbonTexture(THREE, tracker, true);
  const mistRibbons = [];

  const ribbonSpecs = [
    { x: -24, y: 4.2, z: -45.5, w: 34, h: 6.0, baseOp: 0.13, warm: false, phase: 0.4 },
    { x: 0,   y: 4.8, z: -46.8, w: 44, h: 6.8, baseOp: 0.13, warm: false, phase: 1.8 },
    { x: 25,  y: 4.4, z: -45.2, w: 34, h: 6.0, baseOp: 0.12, warm: false, phase: 3.2 },
    { x: -14, y: 9.2, z: -48.0, w: 36, h: 6.0, baseOp: 0.09, warm: true,  phase: 4.4 },
    { x: 16,  y: 9.6, z: -47.6, w: 36, h: 6.0, baseOp: 0.09, warm: true,  phase: 5.6 },
    { x: 0,   y: 13.0, z: -49.2, w: 46, h: 6.6, baseOp: 0.08, warm: false, phase: 2.5 },
  ];

  for (let i = 0; i < ribbonSpecs.length; i++) {
    const sp = ribbonSpecs[i];
    const tex = sp.warm ? goldMistTex : cyanMistTex;
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      ...(tex ? { map: tex } : {}),
      color: sp.warm ? 0xfef3c7 : 0xeef6ff,
      transparent: true,
      opacity: tex ? sp.baseOp : sp.baseOp * 0.38,
      blending: sp.warm ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
    mesh.position.set(sp.x, sp.y, sp.z);
    mesh.renderOrder = -4;
    group.add(mesh);
    mistRibbons.push({ mesh, mat, spec: sp, hasTex: !!tex });
  }

  // 天穹柔和冰青圣晶光晕
  let zenithAura = null;
  let zenithAuraMat = null;
  if (glowTex) {
    zenithAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    zenithAura = new THREE.Sprite(zenithAuraMat);
    zenithAura.position.set(0, 17.5, -48.5);
    zenithAura.scale.set(42, 22, 1);
    zenithAura.renderOrder = -4;
    group.add(zenithAura);
  }

  // 4. 高空双层结界魔导穹顶星环
  const runeBandTex = createBarrierRuneBandTexture(THREE, tracker);

  // 4.1 主演武结界穹顶星环（微前倾 0.14 rad，白昼轻透冰金轮廓，暮夜熠熠生辉）
  const primaryDomeRings = buildBarrierDomeRingAssembly(THREE, tracker, {
    outerRadius: 15.0,
    innerRadius: 11.8,
    innerOffsetY: 0.85,
    outerTube: 0.056,
    innerTube: 0.044,
    outerStarCount: 12,
    innerGemCount: 8,
    sparkCount: isSoftware ? 20 : 36,
    withRuneBand: true,
    withDomeRibs: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.064,
    innerSpeed: -0.094,
  });
  primaryDomeRings.group.position.set(0, 10.6, -36.0);
  primaryDomeRings.group.rotation.x = 0.14;
  group.add(primaryDomeRings.group);

  // 4.2 高空雪峰星冠副环（广角远景聚焦雪峰苍穹结界顶冠）
  const crownRings = buildBarrierDomeRingAssembly(THREE, tracker, {
    outerRadius: 11.2,
    innerRadius: 8.4,
    innerOffsetY: 0.90,
    outerTube: 0.048,
    innerTube: 0.038,
    outerStarCount: 8,
    innerGemCount: 6,
    sparkCount: isSoftware ? 14 : 24,
    withRuneBand: false,
    withDomeRibs: false,
    glowTex,
    outerSpeed: -0.052,
    innerSpeed: 0.084,
  });
  crownRings.group.position.set(0, 21.6, -42.5);
  group.add(crownRings.group);

  // 贯通上下结界星环的极细冰青天穹光丝（白昼极微隐约，夜晚清亮辉映）
  const spireFilamentMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.055,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const spireFilament = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.045, 0.16, 14.5, 10, 1, true)),
    spireFilamentMat
  );
  spireFilament.position.set(0, 18.8, -41.5);
  spireFilament.renderOrder = 1;
  group.add(spireFilament);

  // 5. 高空双纵深体积雪晶与淡金魔力尘（H.createSunbeamDustMotes）
  const farMotesMain = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 56 : 124,
    width: 48,
    height: 15,
    depth: 14,
    colors: [0xeef6ff, 0x93c5fd, 0xbae6fd, 0xfef3c7, 0xe5c16b],
    size: 26,
    opacity: 0.72,
    speed: 0.24,
    seed: 317,
  });
  farMotesMain.position.set(0, 10.2, -28.0);
  if (farMotesMain.points) {
    farMotesMain.points.renderOrder = 2;
  }
  group.add(farMotesMain);

  const farMotesUpper = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 84,
    width: 36,
    height: 14,
    depth: 10,
    colors: [0xeef6ff, 0x93c5fd, 0xe5c16b, 0xbae6fd],
    size: 28,
    opacity: 0.66,
    speed: 0.20,
    seed: 509,
  });
  farMotesUpper.position.set(0, 19.2, -40.5);
  if (farMotesUpper.points) {
    farMotesUpper.points.renderOrder = 2;
  }
  group.add(farMotesUpper);

  // ==========================================================================
  // 预分配临时色值对象，确保 update() 全程零 GC 分配
  // ==========================================================================
  const mistDayCol = new THREE.Color(0xeef6ff);
  const mistDuskCol = new THREE.Color(0xffd7b0);
  const mistNightCol = new THREE.Color(0x5d86d6);
  const goldDayCol = new THREE.Color(0xfef3c7);
  const goldDuskCol = new THREE.Color(0xfde68a);
  const goldNightCol = new THREE.Color(0x93c5fd);
  const auraDayCol = new THREE.Color(0x93c5fd);
  const auraDuskCol = new THREE.Color(0xfde68a);
  const auraNightCol = new THREE.Color(0x60a5fa);
  const snowDayCol = new THREE.Color(0xdce8f7);
  const snowDuskCol = new THREE.Color(0xcfbcd0);
  const snowNightCol = new THREE.Color(0x476294);
  const tmpCol = new THREE.Color();
  const tmpGoldCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.24;
    const flash = env.lightningFlash ?? 0;

    // 1. 全景雪峰环幕视差、昼夜调色与雾气柔融
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-12, Math.min(12, env.playerX || 0));
    backdrop.update(safeElapsed, env, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        tmpCol.copy(mistDayCol);
        if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.60);
        if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.72);
        backdrop.material.color.lerp(tmpCol, Math.min(0.32, fog * 0.32));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity = Math.min(1.10, backdrop.material.emissiveIntensity + flash * 0.35);
      }
    }

    // 远景雪原过渡裙带同步昼夜色温
    tmpCol.copy(snowDayCol);
    if (duskF > 0.01) tmpCol.lerp(snowDuskCol, duskF * 0.65);
    if (nightF > 0.01) tmpCol.lerp(snowNightCol, nightF * 0.78);
    horizonSnowMat.color.copy(tmpCol);

    // 2. 飘逸冰青 / 淡金光雾飘带漂移与色温联动
    tmpCol.copy(mistDayCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.62);
    if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.68);

    tmpGoldCol.copy(goldDayCol);
    if (duskF > 0.01) tmpGoldCol.lerp(goldDuskCol, duskF * 0.55);
    if (nightF > 0.01) tmpGoldCol.lerp(goldNightCol, nightF * 0.58);

    const windBoost = 0.78 + wind * 1.45;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(safeElapsed * 0.14 * windBoost + sp.phase) * 4.4;
      r.mesh.position.x = sp.x + drift + camX * 0.16;
      r.mesh.position.y = sp.y + Math.cos(safeElapsed * 0.22 + sp.phase) * 0.32;
      r.mat.color.copy(sp.warm ? tmpGoldCol : tmpCol);
      const texScale = r.hasTex ? 1.0 : 0.38;
      const mistTarget = sp.baseOp * texScale * (0.86 + fog * 1.45 + duskF * 0.24 + nightF * 0.16);
      r.mat.opacity = Math.min(0.36, mistTarget + flash * 0.12);
    }

    if (zenithAura && zenithAuraMat) {
      tmpCol.copy(auraDayCol);
      if (duskF > 0.01) tmpCol.lerp(auraDuskCol, duskF * 0.65);
      if (nightF > 0.01) tmpCol.lerp(auraNightCol, nightF * 0.55);
      zenithAuraMat.color.copy(tmpCol);
      const breath = 0.88 + 0.12 * Math.sin(safeElapsed * 0.92);
      zenithAuraMat.opacity = Math.min(0.42, (0.15 + duskF * 0.08 + nightF * 0.13 + flash * 0.22) * breath);
      zenithAura.position.x = camX * 0.18;
    }

    // 3. 高空双层结界魔导穹顶星环旋流与呼吸
    primaryDomeRings.group.position.y = 10.6 + Math.sin(safeElapsed * 0.52) * 0.20;
    primaryDomeRings.group.rotation.x = 0.14 + Math.cos(safeElapsed * 0.20) * 0.018;
    crownRings.group.position.y = 21.6 + Math.cos(safeElapsed * 0.46) * 0.26;
    primaryDomeRings.update(safeElapsed, env);
    crownRings.update(safeElapsed, env);

    spireFilamentMat.opacity = Math.min(
      0.34,
      (0.045 + duskF * 0.065 + nightF * 0.17 + flash * 0.20)
        * (0.86 + 0.14 * Math.sin(safeElapsed * 1.85))
        * Math.max(0.40, 1.0 - fog * 0.42)
    );

    // 4. 高空体积雪晶与淡金魔力尘
    farMotesMain.update(safeDt, safeElapsed, env);
    farMotesUpper.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    for (let i = 0; i < hiddenCones.length; i++) {
      try {
        if (hiddenCones[i].obj) hiddenCones[i].obj.visible = hiddenCones[i].prevVisible;
      } catch (_) {}
    }
    hiddenCones.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
