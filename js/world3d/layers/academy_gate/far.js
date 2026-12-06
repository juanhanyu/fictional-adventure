/**
 * js/world3d/layers/academy_gate/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 学院正门雪庭广场 — 远景精修层（Far Layer）
 *
 * 视觉构成（严格零 import，自包含供 ESM 与 file:// 双轨加载）：
 *   1. 圣阿斯拉学院全景远景（createPaintedBackdropPlane · 100×37 弧形环幕）
 *      精准对齐地平线与雪原底盘，呈现蓝白圣晶主塔群、大钟楼与覆雪远山；
 *      同步可逆隐藏基底 alpineRange 纯色/顶点色远山墙与旧锥形占位（绝不触碰 3D 礼堂/钟塔/东翼/雪原），彻底杜绝遮挡。
 *   2. 学院魔导结界双层星环（冰青 × 淡金）：
 *      - 主塔魔导结界双环（英雄视角与远景仰拍双可见）：纤细发光环轨、程序化星盘符文环带、
 *        12 枚冰晶菱星节点 + 8 枚香槟金符文星点与 36 粒流转星芒微粒，双向缓慢旋流。
 *      - 苍穹星冠远景高环（广角远景聚焦圣晶尖顶）：双层星环与极细光丝贯通天际。
 *   3. 远景光雾与柔亮雪晶微尘：
 *      - 多层半透明远景光雾飘带 + 塔尖天穹柔和光晕（随昼夜晨曦/暮霞/星夜与雾气动态融合）。
 *      - 远景圣晶钟楼与大礼堂斜射体积晨辉光束（3 道 H.createVolumetricShaft 随晨/昼/暮/夜平滑换色）。
 *      - 远空雪星微闪点阵（四芒微光自定义 Shader Points，昼间淡隐、暮夜渐明、雾雨柔衰）。
 *      - 双深度带 H.createSunbeamDustMotes 雪晶/淡金光尘缓慢升腾摇曳。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化高清魔导星盘符文环带贴图（细线条冰青 + 淡金刻度与星印，通透不糊） */
function createArcaneRuneBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下双层纤细冰青/淡金边线
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 18); ctx.lineTo(w, 18);
  ctx.moveTo(0, h - 18); ctx.lineTo(w, h - 18);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.56)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 26); ctx.lineTo(w, 26);
  ctx.moveTo(0, h - 26); ctx.lineTo(w, h - 26);
  ctx.stroke();

  // 72 等分精细星盘刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    const mid = i % 3 === 0;
    const tickH = major ? 16 : mid ? 10 : 6;
    ctx.strokeStyle = major
      ? 'rgba(254, 243, 199, 0.85)'
      : 'rgba(125, 211, 252, 0.62)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 18); ctx.lineTo(x, 18 + tickH);
    ctx.moveTo(x, h - 18); ctx.lineTo(x, h - 18 - tickH);
    ctx.stroke();
  }

  // 12 组圣阿斯拉几何星徽与魔法阵符纹节点
  const segCount = 12;
  const segW = w / segCount;
  const cy = h * 0.5;
  for (let i = 0; i < segCount; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 1;

    // 外细菱框
    ctx.strokeStyle = isGold
      ? 'rgba(253, 230, 138, 0.88)'
      : 'rgba(186, 230, 253, 0.92)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 24);
    ctx.lineTo(cx + 15, cy);
    ctx.lineTo(cx, cy + 24);
    ctx.lineTo(cx - 15, cy);
    ctx.closePath();
    ctx.stroke();

    // 中心星芒十字
    ctx.strokeStyle = isGold
      ? 'rgba(254, 249, 195, 0.95)'
      : 'rgba(224, 242, 254, 0.96)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy); ctx.lineTo(cx + 22, cy);
    ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16);
    ctx.stroke();

    // 节点之间精致细弧与几何点符
    const leftX = i * segW + 10;
    const rightX = (i + 1) * segW - 10;
    ctx.fillStyle = isGold
      ? 'rgba(253, 230, 138, 0.72)'
      : 'rgba(125, 211, 252, 0.76)';
    for (const gx of [leftX + 12, rightX - 12]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gx, cy, 7.5, 0, Math.PI * 2);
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
function createHorizonMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 多团柔和叠加椭圆云雾，营造自然飘渺的远景光带
  const blobs = [
    [0.24, 0.54, 0.22, 0.36, 0.42],
    [0.44, 0.48, 0.28, 0.42, 0.56],
    [0.62, 0.52, 0.26, 0.38, 0.48],
    [0.78, 0.56, 0.20, 0.34, 0.36],
  ];
  for (const [bx, by, rx, ry, alpha] of blobs) {
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(240, 249, 255, ${alpha})`);
    grad.addColorStop(0.5, `rgba(204, 236, 255, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(204, 236, 255, 0)');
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
 * 构建双层逆向旋转的魔导结界星环组件（冰青外环 + 淡金内环 + 菱星符文节点 + 轨迹光点）
 */
function buildArcaneStarRingAssembly(THREE, tracker, {
  outerRadius = 15.0,
  innerRadius = 11.8,
  innerOffsetY = 0.85,
  outerTube = 0.072,
  innerTube = 0.058,
  outerStarCount = 12,
  innerGemCount = 8,
  sparkCount = 36,
  withRuneBand = true,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.072,
  innerSpeed = -0.104,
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

  // --- 外层冰青魔导细环组 ---
  const cyanMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.56, false);

  const cyanFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.42, false);

  const cyanRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 96)),
    cyanMainMat
  );
  cyanRingMain.rotation.x = Math.PI * 0.5;
  cyanRingMain.renderOrder = 1;

  const cyanRingHaloOut = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.62, outerTube * 0.42, 8, 96)),
    cyanFineMat
  );
  cyanRingHaloOut.rotation.x = Math.PI * 0.5;
  cyanRingHaloOut.renderOrder = 1;

  const cyanRingHaloIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.58, outerTube * 0.36, 8, 84)),
    cyanFineMat
  );
  cyanRingHaloIn.rotation.x = Math.PI * 0.5;
  cyanRingHaloIn.renderOrder = 1;

  outerPivot.add(cyanRingMain, cyanRingHaloOut, cyanRingHaloIn);

  // 可选：精致星盘符文透光环带
  if (withRuneBand && runeBandTex) {
    const bandMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.46, false);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 1.45, outerRadius - 1.45, 0.86, 72, 1, true)),
      bandMat
    );
    bandMesh.position.y = innerOffsetY * 0.42;
    bandMesh.renderOrder = 1;
    outerPivot.add(bandMesh);
  }

  // 外环菱星符文光点（冰白主星 + 冰青辅星）
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.26, 0));
  const starWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.86, false);
  const starCyanHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.52, false) : null;

  const outerStars = [];
  for (let i = 0; i < outerStarCount; i++) {
    const angle = (i / outerStarCount) * Math.PI * 2;
    const isCardinal = i % Math.max(1, Math.round(outerStarCount / 4)) === 0;
    const sx = Math.cos(angle) * outerRadius;
    const sz = Math.sin(angle) * outerRadius;

    const star = new THREE.Mesh(starGeo, isCardinal ? starWhiteMat : cyanMainMat);
    const scaleBase = isCardinal ? 1.28 : 0.82;
    star.scale.set(0.72 * scaleBase, 1.85 * scaleBase, 0.72 * scaleBase);
    star.position.set(sx, 0, sz);
    star.renderOrder = 1;
    outerPivot.add(star);
    outerStars.push({ mesh: star, phase: i * 0.77, scaleBase });

    if (starCyanHaloMat) {
      const sp = new THREE.Sprite(starCyanHaloMat);
      sp.position.set(sx, 0, sz);
      const spSize = isCardinal ? 2.85 : 1.75;
      sp.scale.set(spSize, spSize, 1);
      sp.renderOrder = 1;
      outerPivot.add(sp);
    }
  }

  // --- 内层香槟淡金魔导星环组（逆向缓转） ---
  const goldMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.52, true);

  const goldFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf5d07a,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, true);

  const goldRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 84)),
    goldMainMat
  );
  goldRingMain.rotation.x = Math.PI * 0.5;
  goldRingMain.renderOrder = 1;

  const goldRingIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius - 0.55, innerTube * 0.42, 8, 72)),
    goldFineMat
  );
  goldRingIn.rotation.x = Math.PI * 0.5;
  goldRingIn.renderOrder = 1;
  innerPivot.add(goldRingMain, goldRingIn);

  // 6 段精致淡金外弧刻度轨
  const arcGeo = tracker.geo(new THREE.TorusGeometry(innerRadius + 0.52, innerTube * 0.46, 8, 18, Math.PI * 0.21));
  for (let a = 0; a < 6; a++) {
    const arc = new THREE.Mesh(arcGeo, goldFineMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (a / 6) * Math.PI * 2;
    arc.renderOrder = 1;
    innerPivot.add(arc);
  }

  // 内环香槟金符文星钻节点
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.21, 0));
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.48, true) : null;

  for (let i = 0; i < innerGemCount; i++) {
    const angle = (i / innerGemCount) * Math.PI * 2 + Math.PI / innerGemCount;
    const gx = Math.cos(angle) * innerRadius;
    const gz = Math.sin(angle) * innerRadius;

    const gem = new THREE.Mesh(gemGeo, goldMainMat);
    gem.scale.set(0.85, 1.55, 0.85);
    gem.position.set(gx, 0, gz);
    gem.renderOrder = 1;
    innerPivot.add(gem);

    if (goldHaloMat) {
      const sp = new THREE.Sprite(goldHaloMat);
      sp.position.set(gx, 0, gz);
      sp.scale.set(1.9, 1.9, 1);
      sp.renderOrder = 1;
      innerPivot.add(sp);
    }
  }

  // 双轨悬浮星芒符文微粒点阵（Points）
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cIce = new THREE.Color(0xbae6fd);
  const cWhite = new THREE.Color(0xf0f9ff);
  const cGold = new THREE.Color(0xfde68a);
  for (let i = 0; i < sparkCount; i++) {
    const onInner = i % 3 === 0;
    const rad = onInner
      ? innerRadius + ((i % 5) - 2) * 0.24
      : outerRadius + ((i % 7) - 3) * 0.22;
    const ang = (i / sparkCount) * Math.PI * 2 + (onInner ? 0.31 : 0);
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = (onInner ? innerOffsetY : 0) + Math.sin(i * 1.9) * 0.34;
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
    size: 0.72,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.78, false);
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.renderOrder = 1;
  outerPivot.add(sparkPoints);

  function update(elapsed, env = {}) {
    const sunF = env.sunFactor ?? 1;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    // 缓慢优雅的双向星盘旋转 + 细微天球进动呼吸
    outerPivot.rotation.y = elapsed * outerSpeed;
    innerPivot.rotation.y = elapsed * innerSpeed;
    root.rotation.z = Math.sin(elapsed * 0.24) * 0.024;
    root.rotation.x = Math.cos(elapsed * 0.19) * 0.022;

    // 白天清透轻盈、黄昏暖金闪烁、夜晚星霜璀璨
    const dayScale = 0.68 + sunF * 0.06 + duskF * 0.24 + nightF * 0.54;
    const fogAtten = Math.max(0.45, 1.0 - fog * 0.38);
    const pulse = 0.90 + 0.10 * Math.sin(elapsed * 1.45);
    const lum = Math.min(1.38, dayScale * fogAtten * pulse + flash * 0.55);

    for (const entry of animatedMats) {
      const goldBoost = entry.isGold ? (1.0 + duskF * 0.18 + nightF * 0.12) : 1.0;
      entry.mat.opacity = Math.min(0.96, entry.baseOp * lum * goldBoost);
    }

    for (const s of outerStars) {
      const tw = 0.88 + 0.18 * Math.sin(elapsed * 2.2 + s.phase);
      s.mesh.rotation.y = elapsed * 0.9 + s.phase;
      s.mesh.scale.set(0.72 * s.scaleBase * tw, 1.85 * s.scaleBase * tw, 0.72 * s.scaleBase * tw);
    }
  }

  return { group: root, update };
}

/**
 * 判断材质是否具备漫反射贴图（用于严格区分带纹理建筑/雪原地面与无贴图纯色远山墙）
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
 * 可逆隐藏 academy_gate.js 基底中遮挡 GPT 弧幕的纯色远山墙：
 *   - buildAlpineMountainRange 产出的双层无贴图宽幅 BufferGeometry 山脉（世界包围盒 center.z ≈ -43.5 / -55.0，宽 118–142m，高 26–28m，注意其局部 position 为 (0,0,0) 故必须用世界 Box3 判定！）
 *   - 兼容历史低模圆锥占位（世界坐标 z <= -38 的 ConeGeometry）
 * 严格排除大礼堂(z=-25)、主钟塔(z=-26)、东翼教学楼(z=-22.2)与所有雪原地面（有贴图且薄片 height < 0.2m）。
 */
function hidePlaceholderMountainCones(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  if (typeof built.group.updateMatrixWorld === 'function') {
    built.group.updateMatrixWorld(true);
  }
  const hiddenSet = new Set();
  const tmpWorldPos = new THREE.Vector3();
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();
  const tmpCenter = new THREE.Vector3();

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || obj.isInstancedMesh || !obj.geometry || hiddenSet.has(obj)) {
      return;
    }
    const gType = obj.geometry.type;
    obj.getWorldPosition(tmpWorldPos);

    const isLegacyCone = gType === 'ConeGeometry' && tmpWorldPos.z <= -38.0;
    let isAlpineRangeWall = false;
    if (
      !isLegacyCone &&
      (gType === 'BufferGeometry' || gType === 'PlaneGeometry') &&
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
          tmpCenter.z <= -34.0 &&
          tmpBox.max.z <= -28.0 &&
          tmpSize.x >= 50.0 &&
          tmpSize.y >= 6.0
        ) {
          isAlpineRangeWall = true;
        }
      }
    }

    if (isLegacyCone || isAlpineRangeWall) {
      hiddenSet.add(obj);
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/**
 * 构建远空冬日雪星微闪点阵（自定义四芒微光 ShaderMaterial，零每帧对象分配）
 */
function buildDistantSkySnowStars(THREE, tracker, { count = 148, seed = 317 } = {}) {
  const n = Math.max(24, count);
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const positions = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const sizes = new Float32Array(n);
  const phases = new Float32Array(n);
  const palette = [
    new THREE.Color(0xf8fcff),
    new THREE.Color(0xdbeafe),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xe0f2fe),
  ];

  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const u = rnd() * 2 - 1;
    const x = u * 48;
    // 随环幕弧度微微前抱，自然包裹圣晶主塔上空
    const zCurve = Math.min(8.5, (x * x) * 0.0034);
    positions[i3] = x;
    positions[i3 + 1] = 17.5 + Math.pow(rnd(), 0.78) * 22.5;
    positions[i3 + 2] = -52.5 + zCurve + (rnd() - 0.5) * 3.5;

    const pick = palette[Math.floor(rnd() * palette.length)];
    colors[i3] = pick.r;
    colors[i3 + 1] = pick.g;
    colors[i3 + 2] = pick.b;

    sizes[i] = 12 + Math.pow(rnd(), 1.6) * 22;
    phases[i] = rnd() * Math.PI * 2;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.22 },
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
        float w1 = 0.5 + 0.5 * sin(uTime * 1.45 + aPhase * 3.7);
        float w2 = 0.5 + 0.5 * cos(uTime * 2.35 + aPhase * 5.1);
        vTwinkle = 0.34 + 0.66 * (w1 * 0.65 + w2 * 0.35);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(10.0, -mv.z)), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = (gl_PointCoord - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float core = exp(-r * r * 10.0);
        float crossH = exp(-abs(p.y) * 10.5) * exp(-abs(p.x) * 2.8);
        float crossV = exp(-abs(p.x) * 10.5) * exp(-abs(p.y) * 2.8);
        float glint = core * 0.85 + (crossH + crossV) * 0.38;
        float alpha = clamp(glint * vTwinkle * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.renderOrder = -3;
  return { points, mat };
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_gate_far_layer';

  // 1. 隐藏基底纯色远山墙（alpineRange）及低模圆锥占位，完整释放手绘圣阿斯拉远景天际线
  const hiddenCones = hidePlaceholderMountainCones(THREE, built);

  // 2. 挂载圣阿斯拉学院全景远景（100×37 弧形环幕，y = 14.5 → y ∈ [-4.0, +33.0]）
  //    雪原后沿落于 v ≈ 0.10 隐去画底前景灯柱，hero 顶缘（y ≈ 26.4）恰齐 v ≈ 0.82，
  //    使圣晶主塔、两侧雪山群峰与苍穹星环在 3D 门楼/钟塔/大礼堂背后清晰壮阔呈现
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/academy_gate_far.webp',
    fallbackType: 'academy',
    width: 100,
    height: 37,
    curveRadius: 64,
    fog: false,
    edgeFade: true,
    opacity: 0.99,
    tint: 0xdceafb,
    emissiveIntensity: 0.30,
    parallax: 0.24,
    segsX: 40,
    segsY: 6,
  });
  backdrop.position.set(0, 14.5, -54.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 远景光雾（柔和冷蓝衔接光雾飘带 + 压控不透明度 <= 0.10 的柔和晨辉光束 + 远空雪星）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistRibbonTex = createHorizonMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistRibbonTex) {
    const ribbonSpecs = [
      { x: -24, y: 3.8, z: -47.5, w: 34, h: 6.0, baseOp: 0.065, speed: 0.42, phase: 0.3 },
      { x: 0,   y: 4.4, z: -48.2, w: 44, h: 6.4, baseOp: 0.070, speed: 0.34, phase: 1.7 },
      { x: 25,  y: 4.0, z: -47.0, w: 34, h: 6.0, baseOp: 0.062, speed: 0.38, phase: 3.1 },
      { x: -14, y: 9.4, z: -49.5, w: 36, h: 6.0, baseOp: 0.045, speed: -0.26, phase: 4.5 },
      { x: 16,  y: 9.8, z: -49.0, w: 34, h: 6.0, baseOp: 0.045, speed: -0.22, phase: 5.8 },
    ];
    for (const sp of ribbonSpecs) {
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: 0xcce2f8,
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

  // 3.1 远景圣晶钟楼与大礼堂极柔和体积光束（严格压控不透明度 <= 0.10，绝不漂白前景/中景建筑！）
  const farSunbeams = [];
  if (typeof H.createVolumetricShaft === 'function') {
    const beamSpecs = [
      { x: -14.2, y: 21.5, z: -44.2, topR: 1.35, botR: 4.5, height: 26.0, rx: 0.16, rz: -0.30, baseOp: 0.058, phase: 0.4 },
      { x: 1.8,   y: 23.2, z: -45.6, topR: 1.65, botR: 5.2, height: 28.0, rx: 0.14, rz: -0.27, baseOp: 0.068, phase: 1.9 },
      { x: 17.6,  y: 20.8, z: -43.8, topR: 1.30, botR: 4.2, height: 25.0, rx: 0.16, rz: -0.25, baseOp: 0.052, phase: 3.4 },
    ];
    for (const bs of beamSpecs) {
      const shaft = H.createVolumetricShaft(tracker, {
        topR: bs.topR,
        botR: bs.botR,
        height: bs.height,
        color: 0xf4dfb8,
        opacity: bs.baseOp,
        readabilityBoost: 0.55,
      });
      shaft.mesh.position.set(bs.x, bs.y, bs.z);
      shaft.mesh.rotation.set(bs.rx, 0, bs.rz);
      shaft.mesh.renderOrder = -2;
      group.add(shaft.mesh);
      farSunbeams.push({ shaft, spec: bs });
    }
  }

  // 3.2 远空冬日雪星微闪点阵
  const skySnowStars = buildDistantSkySnowStars(THREE, tracker, {
    count: isSoftware ? 68 : 148,
    seed: 317,
  });
  group.add(skySnowStars.points);

  // 主塔群上空轻柔天光光晕（严格压低不透明度防过曝）
  let zenithAura = null;
  let zenithAuraMat = null;
  if (glowTex) {
    zenithAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    zenithAura = new THREE.Sprite(zenithAuraMat);
    zenithAura.position.set(0, 22.8, -49.5);
    zenithAura.scale.set(34, 18, 1);
    zenithAura.renderOrder = -4;
    group.add(zenithAura);
  }

  // 4. 学院魔导结界双层星环（主塔群中高层双环 + 苍穹尖顶星冠双环）
  const runeBandTex = createArcaneRuneBandTexture(THREE, tracker);

  // 4.1 主塔魔导结界双环（在英雄视角与远景仰拍视角均优雅环绕主塔上空）
  const primaryRings = buildArcaneStarRingAssembly(THREE, tracker, {
    outerRadius: 15.0,
    innerRadius: 11.8,
    innerOffsetY: 0.85,
    outerTube: 0.072,
    innerTube: 0.056,
    outerStarCount: 12,
    innerGemCount: 8,
    sparkCount: isSoftware ? 20 : 36,
    withRuneBand: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.068,
    innerSpeed: -0.098,
  });
  primaryRings.group.position.set(0, 16.4, -37.5);
  group.add(primaryRings.group);

  // 4.2 苍穹圣晶尖顶星冠双环（在广角远景中呼应远景手绘主塔尖顶）
  const upperCrownRings = buildArcaneStarRingAssembly(THREE, tracker, {
    outerRadius: 11.0,
    innerRadius: 8.2,
    innerOffsetY: 0.92,
    outerTube: 0.062,
    innerTube: 0.048,
    outerStarCount: 8,
    innerGemCount: 6,
    sparkCount: isSoftware ? 14 : 24,
    withRuneBand: false,
    glowTex,
    outerSpeed: -0.054,
    innerSpeed: 0.086,
  });
  upperCrownRings.group.position.set(0, 26.0, -43.0);
  group.add(upperCrownRings.group);

  // 贯通上下星环的极细圣晶星芒光丝
  const spireBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const spireBeam = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.06, 0.24, 15.5, 10, 1, true)),
    spireBeamMat
  );
  spireBeam.position.set(0, 24.5, -43.0);
  spireBeam.renderOrder = 1;
  group.add(spireBeam);

  // 5. 飘荡的柔亮雪晶微尘（压低密度与透明度防糊化远景塔楼）
  const farMotesMain = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 48 : 96,
    width: 46,
    height: 18,
    depth: 14,
    colors: [0xeaf6ff, 0xbae6fd, 0x7dd3fc, 0xfef3c7],
    size: 20,
    opacity: 0.38,
    speed: 0.24,
    seed: 109,
  });
  farMotesMain.position.set(0, 12.6, -34.0);
  if (farMotesMain.points) {
    farMotesMain.points.renderOrder = 2;
  }
  group.add(farMotesMain);

  const farMotesCrown = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 32 : 68,
    width: 34,
    height: 15,
    depth: 10,
    colors: [0xeaf6ff, 0x7dd3fc, 0xf5dfa2, 0xbae6fd],
    size: 22,
    opacity: 0.34,
    speed: 0.20,
    seed: 211,
  });
  farMotesCrown.position.set(0, 22.4, -42.5);
  if (farMotesCrown.points) {
    farMotesCrown.points.renderOrder = 2;
  }
  group.add(farMotesCrown);

  // ==========================================================================
  // 昼夜 / 天气 / 风力 / 雷电每帧联动 update(dt, elapsed, env) —— 严格零每帧 GC
  // ==========================================================================
  const mistDayCol = new THREE.Color(0xe6f4ff);
  const mistDuskCol = new THREE.Color(0xffd4ad);
  const mistNightCol = new THREE.Color(0x5d86d6);
  const auraDayCol = new THREE.Color(0xbae6fd);
  const auraDuskCol = new THREE.Color(0xffe0a8);
  const auraNightCol = new THREE.Color(0x60a5fa);
  const beamDawnCol = new THREE.Color(0xffe7bc);
  const beamDayCol = new THREE.Color(0xf0f8ff);
  const beamDuskCol = new THREE.Color(0xffb978);
  const beamNightCol = new THREE.Color(0x7cc4ff);
  const tmpCol = new THREE.Color();
  const tmpBeamCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const sunF = env.sunFactor ?? 1;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.22;
    const flash = env.lightningFlash ?? 0;
    const isDawn = env.timeOfDay === 'dawn' ? 1.0 : 0.0;

    // 1. 全景环幕视差 + 昼夜调色 + 雾气自然融合
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-14, Math.min(14, env.playerX || 0));
    backdrop.update(elapsed, env, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        tmpCol.copy(mistDayCol);
        if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.62);
        if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.72);
        backdrop.material.color.lerp(tmpCol, Math.min(0.32, fog * 0.32));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity += flash * 0.48;
      }
    }

    // 2. 远景光雾飘带缓慢漂移与色温联动
    tmpCol.copy(mistDayCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.65);
    if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.68);

    const windBoost = 0.75 + wind * 1.4;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(elapsed * 0.14 * windBoost + sp.phase) * 4.2;
      r.mesh.position.x = sp.x + drift + camX * 0.16;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.22 + sp.phase) * 0.35;
      r.mat.color.copy(tmpCol);
      const mistTarget = sp.baseOp * (0.85 + fog * 1.45 + duskF * 0.22 + nightF * 0.15);
      r.mat.opacity = Math.min(0.32, mistTarget + flash * 0.12);
    }

    if (zenithAura && zenithAuraMat) {
      tmpCol.copy(auraDayCol);
      if (duskF > 0.01) tmpCol.lerp(auraDuskCol, duskF * 0.65);
      if (nightF > 0.01) tmpCol.lerp(auraNightCol, nightF * 0.55);
      zenithAuraMat.color.copy(tmpCol);
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 0.9);
      zenithAuraMat.opacity = Math.min(0.11, (0.045 + duskF * 0.03 + nightF * 0.04 + flash * 0.08) * breath);
      zenithAura.position.x = camX * 0.18;
    }

    // 2.1 远景圣晶钟楼晨辉斜射光束（严格压控不透明度 <= 0.10，淡暖金/冰青柔和衰减！）
    if (farSunbeams.length > 0) {
      tmpBeamCol.copy(beamDayCol);
      if (isDawn > 0.5) tmpBeamCol.lerp(beamDawnCol, 0.80);
      if (duskF > 0.01) tmpBeamCol.lerp(beamDuskCol, Math.min(1, duskF * 0.90));
      if (nightF > 0.01) tmpBeamCol.lerp(beamNightCol, Math.min(1, nightF * 0.95));
      const beamEnvScale = (0.68 + sunF * 0.22 + isDawn * 0.16 + duskF * 0.24 + nightF * 0.08)
        * Math.max(0.45, 1.0 - fog * 0.28);
      for (let i = 0; i < farSunbeams.length; i++) {
        const fb = farSunbeams[i];
        const sway = 0.88 + 0.12 * Math.sin(elapsed * 0.65 + fb.spec.phase);
        const op = Math.min(0.10, fb.spec.baseOp * beamEnvScale * sway + flash * 0.04);
        fb.shaft.mesh.position.x = fb.spec.x + camX * 0.14;
        fb.shaft.mesh.rotation.z = fb.spec.rz + Math.sin(elapsed * 0.22 + fb.spec.phase) * 0.018;
        fb.shaft.setState(tmpBeamCol, op, elapsed);
      }
    }

    // 2.2 远空冬日雪星微闪（昼间冰晶微芒、暮色渐显、星夜璀璨）
    skySnowStars.mat.uniforms.uTime.value = elapsed;
    const starVis = (0.16 + isDawn * 0.10 + duskF * 0.42 + nightF * 0.78)
      * Math.max(0.28, 1.0 - fog * 0.55);
    skySnowStars.mat.uniforms.uOpacity.value = Math.min(0.96, starVis + flash * 0.18);
    skySnowStars.points.position.x = camX * 0.12;

    // 3. 双层学院魔导结界星环 + 苍穹星冠呼吸旋流
    primaryRings.group.position.y = 16.4 + Math.sin(elapsed * 0.55) * 0.22;
    upperCrownRings.group.position.y = 26.0 + Math.cos(elapsed * 0.48) * 0.28;
    primaryRings.update(elapsed, env);
    upperCrownRings.update(elapsed, env);

    spireBeamMat.opacity = Math.min(
      0.42,
      (0.11 + duskF * 0.06 + nightF * 0.14 + flash * 0.2) * (0.85 + 0.15 * Math.sin(elapsed * 1.8)) * Math.max(0.4, 1 - fog * 0.4)
    );

    // 4. 远景雪晶/淡金柔亮微尘飘荡
    farMotesMain.update(dt, elapsed, env);
    farMotesCrown.update(dt, elapsed, env);
  }

  function dispose() {
    for (const item of hiddenCones) {
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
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
