/**
 * js/world3d/layers/dream_duel_arena/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 秘境 · 梦境虚拟决斗场 — 远景精修层（Far Layer）
 *
 * 视觉构成（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放）：
 *   1. 星海冰棱幻境天穹全景弧幕（H.createPaintedBackdropPlane · 124×50 宽弧环幕）：
 *      加载 assets/world3d/backdrops/dream_duel_arena_far.webp（fallbackType: 'night'），
 *      以 72m 弧半径环绕星雪浮空擂台外穹（z = -58.5，严守与三道星轨光环 >= 7m 净距），
 *      精准校准 Y=17.0（覆盖 [-8.0, +42.0]），在 1080p 英雄视角上方及八根悬浮断柱缝隙
 *      壮阔清晰露头，同时在 far 仰拍广角中与星云云海、记忆晶门形成深邃层次。
 *   2. 外穹双层星海棱晶星环（中高层主穹双环 + 苍穹星冠高环）：
 *      雪瓷冰白 (#eef6ff) × 冰青 (#7dd3fc) × 皇家蓝 (#1658eb) × 香槟淡金 (#e5c16b)，
 *      配程序化高清星霜符文环带、切面棱晶星点与流转微粒，双向缓缓进动。
 *   3. 外域星雾极光飘带与远方冰棱浮空尖碑剪影：
 *      多层羽化星雾带柔和衔接全景天穹与基底银河云海，绝不遮挡中央记忆晶门与宿敌投影台。
 *   4. 双纵深星海冰晶尘（H.createSunbeamDustMotes）：
 *      全昼夜/天气/闪电响应，预分配临时 Color 对象杜绝每帧 GC。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化高清星海棱晶符文环带贴图（冰青 + 香槟淡金 + 皇家蓝刻度，无 DOM 自动降级 null） */
function createStarfrostGlyphBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下双层冰青与香槟金星轨细线
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 16); ctx.lineTo(w, 16);
  ctx.moveTo(0, h - 16); ctx.lineTo(w, h - 16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.62)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 26); ctx.lineTo(w, 26);
  ctx.moveTo(0, h - 26); ctx.lineTo(w, h - 26);
  ctx.stroke();

  // 中央淡皇家蓝星纱底纹带
  const bandGrad = ctx.createLinearGradient(0, 28, 0, h - 28);
  bandGrad.addColorStop(0.0, 'rgba(22, 88, 235, 0.0)');
  bandGrad.addColorStop(0.5, 'rgba(22, 88, 235, 0.22)');
  bandGrad.addColorStop(1.0, 'rgba(22, 88, 235, 0.0)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, 28, w, h - 56);

  // 72 等分精细浑天星盘刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const isMajor = i % 6 === 0;
    const isMid = i % 3 === 0;
    const tickH = isMajor ? 18 : isMid ? 11 : 6;
    ctx.strokeStyle = isMajor
      ? 'rgba(229, 193, 107, 0.90)'
      : 'rgba(186, 230, 253, 0.62)';
    ctx.lineWidth = isMajor ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x, 16); ctx.lineTo(x, 16 + tickH);
    ctx.moveTo(x, h - 16); ctx.lineTo(x, h - 16 - tickH);
    ctx.stroke();
  }

  // 12 组八芒霜星与冰棱菱徽节点
  const segCount = 12;
  const segW = w / segCount;
  const cy = h * 0.5;
  for (let i = 0; i < segCount; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 1;

    ctx.strokeStyle = isGold
      ? 'rgba(229, 193, 107, 0.88)'
      : 'rgba(238, 246, 255, 0.92)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx + 14, cy);
    ctx.lineTo(cx, cy + 26);
    ctx.lineTo(cx - 14, cy);
    ctx.closePath();
    ctx.stroke();

    // 十字星芒与斜棱丝
    ctx.strokeStyle = isGold
      ? 'rgba(254, 243, 199, 0.94)'
      : 'rgba(125, 211, 252, 0.94)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy); ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 18); ctx.lineTo(cx, cy + 18);
    ctx.moveTo(cx - 10, cy - 10); ctx.lineTo(cx + 10, cy + 10);
    ctx.moveTo(cx + 10, cy - 10); ctx.lineTo(cx - 10, cy + 10);
    ctx.stroke();

    // 两侧伴生细星圆印
    const leftX = i * segW + 18;
    const rightX = (i + 1) * segW - 18;
    ctx.fillStyle = isGold
      ? 'rgba(229, 193, 107, 0.78)'
      : 'rgba(125, 211, 252, 0.80)';
    for (const gx of [leftX, rightX]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(238, 246, 255, 0.44)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(gx, cy, 7.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 程序化高清柔和月海满月贴图（512×512，自然月海纹理 + 临边昏暗，严格无 #FFFFFF 死白像素） */
function createLunarMareTexture(THREE, tracker) {
  const s = 512;
  const canvas = makeSafeCanvas(s, s);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, s, s);

  const cx = s * 0.5;
  const cy = s * 0.5;
  const rad = s * 0.45;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.clip();

  // 温润银蓝象牙底面 + 物理临边昏暗（Limb Darkening，峰值严格低于死白）
  const baseGrad = ctx.createRadialGradient(cx - rad * 0.14, cy - rad * 0.14, rad * 0.05, cx, cy, rad);
  baseGrad.addColorStop(0.0, '#dce8f5');
  baseGrad.addColorStop(0.55, '#ccdcf0');
  baseGrad.addColorStop(0.84, '#b3c8e2');
  baseGrad.addColorStop(0.96, '#8ea9cc');
  baseGrad.addColorStop(1.0, '#7391b8');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, s, s);

  // 多片柔和月海暗斑（Maria：蓝灰冷玉质感，清晰不脏）
  const maria = [
    { x: -0.22, y: -0.18, rx: 0.28, ry: 0.22, rot: -0.35, a: 0.34 },
    { x: 0.16,  y: -0.14, rx: 0.22, ry: 0.19, rot: 0.25,  a: 0.30 },
    { x: 0.24,  y: 0.08,  rx: 0.18, ry: 0.16, rot: 0.48,  a: 0.28 },
    { x: -0.06, y: 0.06,  rx: 0.24, ry: 0.18, rot: -0.18, a: 0.24 },
    { x: -0.26, y: 0.18,  rx: 0.17, ry: 0.14, rot: 0.32,  a: 0.26 },
    { x: 0.04,  y: -0.32, rx: 0.20, ry: 0.11, rot: 0.10,  a: 0.22 },
  ];
  for (let i = 0; i < maria.length; i++) {
    const m = maria[i];
    ctx.save();
    ctx.translate(cx + m.x * rad, cy + m.y * rad);
    ctx.rotate(m.rot);
    ctx.scale(m.rx * rad, m.ry * rad);
    const mg = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1.0);
    mg.addColorStop(0.0, `rgba(116, 142, 178, ${m.a})`);
    mg.addColorStop(0.62, `rgba(130, 156, 192, ${(m.a * 0.58).toFixed(3)})`);
    mg.addColorStop(1.0, 'rgba(130, 156, 192, 0.0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 细腻环形山浅微影与亮缘（增添望远镜级月面细节）
  let sd = 4219;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  for (let i = 0; i < 24; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 0.80 * rad;
    const cr = (0.025 + rnd() * 0.055) * rad;
    const kx = cx + Math.cos(a) * d;
    const ky = cy + Math.sin(a) * d;
    ctx.fillStyle = 'rgba(104, 130, 168, 0.14)';
    ctx.beginPath();
    ctx.arc(kx + cr * 0.16, ky + cr * 0.14, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(222, 236, 250, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(kx, ky, cr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 边缘极柔羽化抗锯齿
  const rimFade = ctx.createRadialGradient(cx, cy, rad * 0.90, cx, cy, rad * 1.01);
  rimFade.addColorStop(0.0, 'rgba(180, 212, 244, 0.0)');
  rimFade.addColorStop(0.7, 'rgba(156, 198, 242, 0.18)');
  rimFade.addColorStop(1.0, 'rgba(156, 198, 242, 0.0)');
  ctx.fillStyle = rimFade;
  ctx.beginPath();
  ctx.arc(cx, cy, rad * 1.01, 0, Math.PI * 2);
  ctx.fill();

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

/** 柔和流光星雾带贴图（四边极柔羽化，绝不产生方框硬边） */
function createStarMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.20, 0.54, 0.20, 0.34, 0.42, '125, 211, 252'],
    [0.38, 0.46, 0.26, 0.40, 0.56, '238, 246, 255'],
    [0.54, 0.52, 0.28, 0.38, 0.52, '96, 165, 250'],
    [0.70, 0.48, 0.24, 0.36, 0.46, '125, 211, 252'],
    [0.82, 0.56, 0.18, 0.30, 0.36, '229, 193, 107'],
  ];
  for (const [bx, by, rx, ry, alpha, rgb] of puffs) {
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(0.48, `rgba(${rgb}, ${(alpha * 0.42).toFixed(3)})`);
    g.addColorStop(1.0, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 纤细星光流丝与微星点
  const streakGrad = ctx.createLinearGradient(w * 0.08, 0, w * 0.92, 0);
  streakGrad.addColorStop(0.0, 'rgba(238, 246, 255, 0)');
  streakGrad.addColorStop(0.32, 'rgba(186, 230, 253, 0.34)');
  streakGrad.addColorStop(0.55, 'rgba(229, 193, 107, 0.28)');
  streakGrad.addColorStop(0.75, 'rgba(125, 211, 252, 0.26)');
  streakGrad.addColorStop(1.0, 'rgba(238, 246, 255, 0)');
  ctx.strokeStyle = streakGrad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h * 0.52);
  ctx.bezierCurveTo(w * 0.34, h * 0.34, w * 0.66, h * 0.68, w * 0.92, h * 0.48);
  ctx.stroke();

  for (let i = 0; i < 28; i++) {
    const sx = w * (0.12 + ((i * 37) % 76) * 0.01);
    const sy = h * (0.28 + ((i * 23) % 44) * 0.01);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 243, 199, 0.72)' : 'rgba(238, 246, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 2.0 : 1.1, 0, Math.PI * 2);
    ctx.fill();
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

/** 构建外穹双层星海棱晶星环（雪瓷冰青外环 + 香槟淡金内环 + 切面棱晶节点 + 流转微粒） */
function buildOuterStarPrismRings(THREE, tracker, {
  outerRadius = 23.5,
  innerRadius = 18.2,
  innerOffsetY = 1.1,
  outerTube = 0.085,
  innerTube = 0.064,
  outerPrismCount = 16,
  innerGemCount = 10,
  sparkCount = 48,
  withRuneBand = true,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.056,
  innerSpeed = -0.084,
  tiltX = 0.30,
  tiltZ = 0.06,
} = {}) {
  const root = new THREE.Group();
  root.rotation.set(tiltX, 0, tiltZ);

  const outerPivot = new THREE.Group();
  const innerPivot = new THREE.Group();
  innerPivot.position.y = innerOffsetY;
  root.add(outerPivot, innerPivot);

  const animatedMats = [];
  const registerMat = (mat, baseOp, isGold = false) => {
    animatedMats.push({ mat, baseOp, isGold });
    return mat;
  };

  // --- 外层冰青/雪瓷主环轨 ---
  const cyanMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.56, false);

  const iceWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.42, false);

  const royalBlueHaloMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.34, false);

  const outerMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 108)),
    cyanMainMat
  );
  outerMain.rotation.x = Math.PI * 0.5;
  outerMain.renderOrder = -2;

  const outerRimUp = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.78, outerTube * 0.44, 8, 96)),
    iceWhiteMat
  );
  outerRimUp.rotation.x = Math.PI * 0.5;
  outerRimUp.position.y = 0.22;
  outerRimUp.renderOrder = -2;

  const outerRimLow = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.72, outerTube * 0.48, 8, 96)),
    royalBlueHaloMat
  );
  outerRimLow.rotation.x = Math.PI * 0.5;
  outerRimLow.position.y = -0.18;
  outerRimLow.renderOrder = -2;

  outerPivot.add(outerMain, outerRimUp, outerRimLow);

  // 星霜符文透光环带
  if (withRuneBand && runeBandTex) {
    const bandMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.44, false);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 1.9, outerRadius - 1.9, 1.05, 84, 1, true)),
      bandMat
    );
    bandMesh.position.y = innerOffsetY * 0.45;
    bandMesh.renderOrder = -2;
    outerPivot.add(bandMesh);
  }

  // 外环切面棱晶星点
  const prismGeo = tracker.geo(new THREE.OctahedronGeometry(0.34, 0));
  const prismWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.84,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.84, false);
  const prismHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.46, false) : null;

  const outerPrisms = [];
  for (let i = 0; i < outerPrismCount; i++) {
    const a = (i / outerPrismCount) * Math.PI * 2;
    const isCardinal = i % Math.max(1, Math.round(outerPrismCount / 4)) === 0;
    const px = Math.cos(a) * outerRadius;
    const pz = Math.sin(a) * outerRadius;

    const m = new THREE.Mesh(prismGeo, isCardinal ? prismWhiteMat : cyanMainMat);
    const sb = isCardinal ? 1.35 : 0.84;
    m.scale.set(0.68 * sb, 2.05 * sb, 0.68 * sb);
    m.position.set(px, 0, pz);
    m.renderOrder = -2;
    outerPivot.add(m);
    outerPrisms.push({ mesh: m, phase: i * 0.83, sb });

    if (prismHaloMat && (isCardinal || i % 2 === 0)) {
      const sp = new THREE.Sprite(prismHaloMat);
      sp.position.set(px, 0, pz);
      const sz = isCardinal ? 3.4 : 2.1;
      sp.scale.set(sz, sz, 1);
      sp.renderOrder = -2;
      outerPivot.add(sp);
    }
  }

  // --- 内层香槟淡金星环 ---
  const goldMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe5c16b,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.54, true);

  const goldSoftMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, true);

  const innerMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 96)),
    goldMainMat
  );
  innerMain.rotation.x = Math.PI * 0.5;
  innerMain.renderOrder = -2;

  const innerFine = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius - 0.68, innerTube * 0.42, 8, 84)),
    goldSoftMat
  );
  innerFine.rotation.x = Math.PI * 0.5;
  innerFine.renderOrder = -2;
  innerPivot.add(innerMain, innerFine);

  // 8 段香槟金弧形游标轨
  const arcGeo = tracker.geo(new THREE.TorusGeometry(innerRadius + 0.66, innerTube * 0.48, 8, 20, Math.PI * 0.16));
  for (let k = 0; k < 8; k++) {
    const arc = new THREE.Mesh(arcGeo, goldSoftMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (k / 8) * Math.PI * 2;
    arc.renderOrder = -2;
    innerPivot.add(arc);
  }

  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xe5c16b,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.44, true) : null;

  for (let i = 0; i < innerGemCount; i++) {
    const a = (i / innerGemCount) * Math.PI * 2 + Math.PI / innerGemCount;
    const gx = Math.cos(a) * innerRadius;
    const gz = Math.sin(a) * innerRadius;
    const gem = new THREE.Mesh(gemGeo, goldMainMat);
    gem.scale.set(0.82, 1.65, 0.82);
    gem.position.set(gx, 0, gz);
    gem.renderOrder = -2;
    innerPivot.add(gem);

    if (goldHaloMat) {
      const sp = new THREE.Sprite(goldHaloMat);
      sp.position.set(gx, 0, gz);
      sp.scale.set(2.2, 2.2, 1);
      sp.renderOrder = -2;
      innerPivot.add(sp);
    }
  }

  // 双轨伴生星尘微粒
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cIce = new THREE.Color(0x7dd3fc);
  const cWhite = new THREE.Color(0xeef6ff);
  const cGold = new THREE.Color(0xe5c16b);
  for (let i = 0; i < sparkCount; i++) {
    const onInner = i % 3 === 0;
    const rad = onInner
      ? innerRadius + ((i % 5) - 2) * 0.34
      : outerRadius + ((i % 7) - 3) * 0.32;
    const ang = (i / sparkCount) * Math.PI * 2 + (onInner ? 0.37 : 0);
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = (onInner ? innerOffsetY : 0) + Math.sin(i * 2.1) * 0.46;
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
    size: 0.85,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.76,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.76, false);
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.renderOrder = -2;
  outerPivot.add(sparks);

  function update(elapsed, env = {}) {
    const sunF = env.sunFactor ?? 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 1;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    outerPivot.rotation.y = elapsed * outerSpeed;
    innerPivot.rotation.y = elapsed * innerSpeed;
    root.rotation.x = tiltX + Math.cos(elapsed * 0.17) * 0.024;
    root.rotation.z = tiltZ + Math.sin(elapsed * 0.21) * 0.022;

    // 夜晚星海最璀璨、黄昏香槟金微暖、清晨清透澄明
    const timeGain = 0.74 + sunF * 0.10 + duskF * 0.24 + nightF * 0.36;
    const fogAtten = Math.max(0.48, 1.0 - fog * 0.34);
    const pulse = 0.91 + 0.09 * Math.sin(elapsed * 1.35);
    const lum = Math.min(1.36, timeGain * fogAtten * pulse + flash * 0.52);

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const goldBoost = entry.isGold ? (1.0 + duskF * 0.20 + nightF * 0.14) : 1.0;
      entry.mat.opacity = Math.min(0.95, entry.baseOp * lum * goldBoost);
    }

    for (let i = 0; i < outerPrisms.length; i++) {
      const p = outerPrisms[i];
      const tw = 0.88 + 0.16 * Math.sin(elapsed * 2.0 + p.phase);
      p.mesh.rotation.y = elapsed * 0.85 + p.phase;
      p.mesh.scale.set(0.68 * p.sb * tw, 2.05 * p.sb * tw, 0.68 * p.sb * tw);
    }
  }

  return { group: root, update };
}

/** 构建远域浮空冰棱尖碑剪影（严格位于左右远穹外沿，不侵入中央记忆晶门视野） */
function buildDistantIceMonoliths(THREE, tracker, glowTex) {
  const root = new THREE.Group();
  const monoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dbdf2,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    fog: false,
  }));
  const edgeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const haloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })) : null;

  // 六角双尖切面冰棱轮廓（LatheGeometry 6 边形，棱面利落无粗糙圆锥感）
  const profile = [
    new THREE.Vector2(0.01, -4.6),
    new THREE.Vector2(0.75, -1.6),
    new THREE.Vector2(1.05, 0.4),
    new THREE.Vector2(0.72, 2.8),
    new THREE.Vector2(0.01, 5.2),
  ];
  const prismGeo = tracker.geo(new THREE.LatheGeometry(profile, 6));
  const ringGeo = tracker.geo(new THREE.TorusGeometry(1.55, 0.045, 6, 24));

  const specs = [
    { x: -34.0, y: 12.0, z: -44.5, sc: 1.25, rz: 0.14, phase: 0.4 },
    { x: -24.5, y: 17.5, z: -48.0, sc: 0.92, rz: -0.10, phase: 1.7 },
    { x: -39.5, y: 6.5,  z: -41.0, sc: 0.85, rz: 0.20, phase: 2.8 },
    { x: 34.0,  y: 12.6, z: -44.5, sc: 1.22, rz: -0.14, phase: 1.1 },
    { x: 24.5,  y: 18.0, z: -48.0, sc: 0.94, rz: 0.11, phase: 2.3 },
    { x: 39.5,  y: 6.8,  z: -41.0, sc: 0.88, rz: -0.19, phase: 3.6 },
  ];

  const items = specs.map((sp) => {
    const g = new THREE.Group();
    g.position.set(sp.x, sp.y, sp.z);
    g.rotation.z = sp.rz;
    g.scale.setScalar(sp.sc);

    const body = new THREE.Mesh(prismGeo, monoMat);
    body.renderOrder = -6;
    const ring = new THREE.Mesh(ringGeo, edgeMat);
    ring.rotation.x = Math.PI * 0.44;
    ring.position.y = 0.6;
    ring.renderOrder = -6;
    g.add(body, ring);

    if (haloMat) {
      const hSp = new THREE.Sprite(haloMat);
      hSp.scale.set(6.5, 9.5, 1);
      hSp.renderOrder = -6;
      g.add(hSp);
    }

    root.add(g);
    return { g, ring, sp };
  });

  return {
    group: root,
    monoMat,
    edgeMat,
    haloMat,
    items,
  };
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
  group.name = 'dream_duel_arena_far_layer';

  // 1. 挂载星海冰棱幻境天穹全景弧幕（124×50 弧半径 72，Y=17.0, Z=-58.5）
  //    严守与三道星轨光环 >= 7m 净距，并在 1080p hero 视角上方与八柱缝隙清晰壮阔露头
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/dream_duel_arena_far.webp',
    fallbackType: 'night',
    width: 124,
    height: 50,
    curveRadius: 72,
    fog: false,
    edgeFade: true,
    opacity: 0.96,
    tint: 0xdceeff,
    emissiveIntensity: 0.66,
    parallax: 0.22,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });
  backdrop.position.set(0, 17.0, -58.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  group.add(backdrop);

  // 1b. 专属控曝月海满月（emissiveIntensity <= 0.84 <= 0.88，彻底消除 #FFFFFF 死白，呈现柔和月晕与清晰月海）
  //     并可逆隐藏引擎全局过曝 moonMesh，在 dispose() 时 100% 还原
  let capturedAtmosMoon = null;
  function captureOverexposedAtmosphereMoon() {
    if (capturedAtmosMoon) return;
    let root = (built && built.group) || group;
    while (root && root.parent) root = root.parent;
    if (!root || !Array.isArray(root.children)) return;
    for (let i = 0; i < root.children.length; i++) {
      const obj = root.children[i];
      if (
        obj &&
        obj.isMesh &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uPhaseOffset &&
        obj.material.uniforms.uColor
      ) {
        capturedAtmosMoon = { mesh: obj, prevVisible: obj.visible };
        obj.visible = false;
        break;
      }
    }
  }
  captureOverexposedAtmosphereMoon();

  const glowTex = worldTex?.glowDisc?.() || null;
  const lunarTex = createLunarMareTexture(THREE, tracker);
  const dreamMoonGroup = new THREE.Group();
  dreamMoonGroup.name = 'dream_duel_arena_lunar_moon';
  dreamMoonGroup.position.set(13.0, 24.4, -55.0);

  const dreamMoonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6e6f6,
    ...(lunarTex ? { map: lunarTex, emissiveMap: lunarTex } : {}),
    emissive: new THREE.Color(0xc2daf4),
    emissiveIntensity: 0.78,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    fog: false,
  }));
  const dreamMoonDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.85, 48)), dreamMoonMat);
  dreamMoonDisc.name = 'dream_duel_arena_moon_disc';
  dreamMoonDisc.renderOrder = -9;
  dreamMoonGroup.add(dreamMoonDisc);

  let moonHaloMat = null;
  if (glowTex) {
    moonHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x8ec8f8,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const moonHalo = new THREE.Sprite(moonHaloMat);
    moonHalo.name = 'dream_duel_arena_moon_halo';
    moonHalo.scale.set(18.5, 18.5, 1);
    moonHalo.renderOrder = -10;
    dreamMoonGroup.add(moonHalo);
  }
  group.add(dreamMoonGroup);

  // 2. 外域星雾流光飘带与天穹中央柔和圣晶星辉（零 PointLight）
  const mistTex = createStarMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -30, y: 7.2,  z: -48.5, w: 42, h: 8.6, baseOp: 0.13, speed: 0.30, phase: 0.4, tint: 0x7dd3fc },
      { x: 0,   y: 12.8, z: -51.5, w: 54, h: 9.8, baseOp: 0.12, speed: 0.24, phase: 1.8, tint: 0xeef6ff },
      { x: 30,  y: 7.6,  z: -48.0, w: 42, h: 8.4, baseOp: 0.13, speed: -0.28, phase: 3.1, tint: 0x7dd3fc },
      { x: -16, y: 19.6, z: -52.5, w: 46, h: 9.2, baseOp: 0.10, speed: -0.22, phase: 4.3, tint: 0x93c5fd },
      { x: 18,  y: 20.4, z: -52.0, w: 46, h: 9.0, baseOp: 0.10, speed: 0.20, phase: 5.4, tint: 0xe5c16b },
      { x: 0,   y: 26.8, z: -53.5, w: 58, h: 10.5, baseOp: 0.09, speed: -0.18, phase: 2.5, tint: 0xbae6fd },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: sp.tint,
        transparent: true,
        opacity: sp.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -7;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp, baseColor: new THREE.Color(sp.tint) });
    }
  }

  let zenithHalo = null;
  let zenithHaloMat = null;
  if (glowTex) {
    zenithHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    zenithHalo = new THREE.Sprite(zenithHaloMat);
    zenithHalo.position.set(0, 23.0, -51.5);
    zenithHalo.scale.set(44, 24, 1);
    zenithHalo.renderOrder = -8;
    group.add(zenithHalo);
  }

  // 3. 远域浮空冰棱尖碑剪影（仅点缀左右深空，绝不遮挡记忆晶门）
  const monoliths = buildDistantIceMonoliths(THREE, tracker, glowTex);
  group.add(monoliths.group);

  // 4. 外穹双层星海棱晶星环（主穹双环 + 苍穹星冠高环）
  const runeBandTex = createStarfrostGlyphBandTexture(THREE, tracker);

  const primaryDomeRings = buildOuterStarPrismRings(THREE, tracker, {
    outerRadius: 20.8,
    innerRadius: 15.8,
    innerOffsetY: 1.15,
    outerTube: 0.080,
    innerTube: 0.058,
    outerPrismCount: 16,
    innerGemCount: 10,
    sparkCount: isSoftware ? 24 : 48,
    withRuneBand: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.052,
    innerSpeed: -0.078,
    tiltX: 0.16,
    tiltZ: 0.04,
  });
  primaryDomeRings.group.position.set(0, 24.6, -46.8);
  group.add(primaryDomeRings.group);

  const zenithCrownRings = buildOuterStarPrismRings(THREE, tracker, {
    outerRadius: 14.2,
    innerRadius: 10.4,
    innerOffsetY: 0.95,
    outerTube: 0.066,
    innerTube: 0.048,
    outerPrismCount: 10,
    innerGemCount: 8,
    sparkCount: isSoftware ? 16 : 30,
    withRuneBand: false,
    glowTex,
    outerSpeed: -0.046,
    innerSpeed: 0.074,
    tiltX: 0.14,
    tiltZ: -0.05,
  });
  zenithCrownRings.group.position.set(0, 31.6, -49.2);
  group.add(zenithCrownRings.group);

  // 贯通上下星冠的纤细星霜光丝（严格偏高位于记忆晶门王冠正上方深空）
  const axisBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const axisBeam = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.08, 0.30, 18.0, 10, 1, true)),
    axisBeamMat
  );
  axisBeam.position.set(0, 26.5, -47.0);
  axisBeam.renderOrder = -3;
  group.add(axisBeam);

  // 5. 星海冰晶尘（H.createSunbeamDustMotes · 双纵深层）
  const starMotesMid = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 64 : 140,
    width: 52,
    height: 20,
    depth: 16,
    colors: [0xeef6ff, 0x7dd3fc, 0xbae6fd, 0xe5c16b, 0x93c5fd],
    size: 26,
    opacity: 0.72,
    speed: 0.26,
    seed: 709,
  });
  starMotesMid.position.set(0, 13.5, -33.5);
  if (starMotesMid.points) starMotesMid.points.renderOrder = -1;
  group.add(starMotesMid);

  const starMotesHigh = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 44 : 96,
    width: 44,
    height: 18,
    depth: 14,
    colors: [0xeef6ff, 0x7dd3fc, 0xe5c16b, 0x60a5fa],
    size: 28,
    opacity: 0.68,
    speed: 0.22,
    seed: 919,
  });
  starMotesHigh.position.set(0, 24.5, -43.5);
  if (starMotesHigh.points) starMotesHigh.points.renderOrder = -1;
  group.add(starMotesHigh);

  // ==========================================================================
  // 预分配每帧临时色值（零每帧 GC）与昼夜/天气/闪电动态响应
  // ==========================================================================
  const colDawn = new THREE.Color(0xeef6ff);
  const colDusk = new THREE.Color(0xf6d4be);
  const colNight = new THREE.Color(0xc4dfff);
  const colFogTint = new THREE.Color(0x9bc4ec);
  const colMistDusk = new THREE.Color(0xf7d0a6);
  const colMistNight = new THREE.Color(0x88c4ff);
  const colHaloDawn = new THREE.Color(0xbae6fd);
  const colHaloDusk = new THREE.Color(0xf5d49e);
  const colHaloNight = new THREE.Color(0x60a5fa);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeEl = elapsed || 0;
    const sunF = env.sunFactor ?? 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.25;
    const flash = env.lightningFlash ?? 0;

    // 1. 全景弧幕视差 + 梦境夜穹控曝亮度校准 + 满月同步（emissiveIntensity 严格 <= 0.84 <= 0.88）
    captureOverexposedAtmosphereMoon();
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-9.5, Math.min(9.5, env.playerX || 0));
    backdrop.update(safeEl, env, camX);

    if (backdrop.material) {
      tmpCol.copy(colNight);
      if (sunF > 0.01) tmpCol.lerp(colDawn, Math.min(1, sunF));
      if (duskF > 0.01) tmpCol.lerp(colDusk, Math.min(1, duskF * 0.72));
      if (fog > 0.02) tmpCol.lerp(colFogTint, Math.min(0.36, fog * 0.36));
      backdrop.material.color.copy(tmpCol);
      backdrop.material.emissive.copy(tmpCol);
      const baseEm = 0.62 + sunF * 0.08 + duskF * 0.08 + nightF * 0.08;
      backdrop.material.emissiveIntensity = Math.min(0.86, baseEm * (1.0 - fog * 0.16) + flash * 0.16);
    }

    // 专属控曝月海满月随相机水平微移、昼夜显隐与柔和月晕呼吸
    dreamMoonGroup.position.x = camX * 0.85 + 13.0;
    const moonVis = Math.max(0.14, nightF * 0.94 + duskF * 0.48 + sunF * 0.16) * (1.0 - fog * 0.58);
    dreamMoonMat.opacity = Math.min(0.95, moonVis);
    dreamMoonMat.emissiveIntensity = Math.min(0.84, 0.74 + nightF * 0.06 + flash * 0.04);
    if (moonHaloMat) {
      moonHaloMat.opacity = Math.min(0.28, (0.18 + nightF * 0.06 + duskF * 0.03) * (1.0 - fog * 0.5) * (0.94 + 0.06 * Math.sin(safeEl * 0.9)));
    }

    // 2. 流光星雾飘带漂移与色温联动
    const windGain = 0.8 + wind * 1.25;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(safeEl * 0.13 * windGain + sp.phase) * 4.5;
      r.mesh.position.x = sp.x + drift + camX * 0.15;
      r.mesh.position.y = sp.y + Math.cos(safeEl * 0.20 + sp.phase) * 0.42;

      tmpCol.copy(r.baseColor);
      if (duskF > 0.01) tmpCol.lerp(colMistDusk, duskF * 0.48);
      if (nightF > 0.01) tmpCol.lerp(colMistNight, nightF * 0.22);
      r.mat.color.copy(tmpCol);

      const targetOp = sp.baseOp * (0.86 + nightF * 0.28 + duskF * 0.18 + fog * 0.85);
      r.mat.opacity = Math.min(0.28, targetOp + flash * 0.10);
    }

    if (zenithHalo && zenithHaloMat) {
      tmpCol.copy(colHaloNight);
      if (sunF > 0.01) tmpCol.lerp(colHaloDawn, sunF * 0.75);
      if (duskF > 0.01) tmpCol.lerp(colHaloDusk, duskF * 0.65);
      zenithHaloMat.color.copy(tmpCol);
      const breath = 0.88 + 0.12 * Math.sin(safeEl * 0.85);
      zenithHaloMat.opacity = Math.min(0.36, (0.14 + nightF * 0.08 + duskF * 0.06 + flash * 0.18) * breath);
      zenithHalo.position.x = camX * 0.18;
    }

    // 3. 远域浮空冰棱尖碑微悬浮与微光
    monoliths.monoMat.opacity = Math.min(0.48, (0.28 + nightF * 0.10 + sunF * 0.06) * Math.max(0.45, 1.0 - fog * 0.4));
    monoliths.edgeMat.opacity = Math.min(0.68, 0.36 + nightF * 0.16 + flash * 0.25);
    if (monoliths.haloMat) {
      monoliths.haloMat.opacity = Math.min(0.42, 0.18 + nightF * 0.10 + flash * 0.16);
    }
    for (let i = 0; i < monoliths.items.length; i++) {
      const it = monoliths.items[i];
      it.g.position.y = it.sp.y + Math.sin(safeEl * 0.52 + it.sp.phase) * 0.48;
      it.g.rotation.y = safeEl * 0.12 * (i % 2 === 0 ? 1 : -1) + it.sp.phase;
      it.ring.rotation.z = safeEl * 0.35 + it.sp.phase;
    }

    // 4. 外穹双层星海棱晶星环旋流进动（高于拱门顶冠冕净空）
    primaryDomeRings.group.position.y = 24.6 + Math.sin(safeEl * 0.48) * 0.26;
    zenithCrownRings.group.position.y = 31.6 + Math.cos(safeEl * 0.42) * 0.30;
    primaryDomeRings.update(safeEl, env);
    zenithCrownRings.update(safeEl, env);

    axisBeamMat.opacity = Math.min(
      0.34,
      (0.10 + nightF * 0.08 + duskF * 0.04 + flash * 0.18) * (0.86 + 0.14 * Math.sin(safeEl * 1.6)) * Math.max(0.45, 1.0 - fog * 0.35)
    );

    // 5. 星海冰晶尘流光
    starMotesMid.update(safeDt, safeEl, env);
    starMotesHigh.update(safeDt, safeEl, env);
  }

  function dispose() {
    // 100% 可逆还原被接管隐藏的全局过曝月亮
    if (capturedAtmosMoon && capturedAtmosMoon.mesh) {
      try {
        capturedAtmosMoon.mesh.visible = capturedAtmosMoon.prevVisible;
      } catch (_) {}
      capturedAtmosMoon = null;
    }
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
