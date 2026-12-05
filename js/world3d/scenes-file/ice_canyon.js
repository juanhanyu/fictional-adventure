(function(global){
'use strict';
/**
 * scenes/ice_canyon.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景模块
 * 赫兰防线 · 冰封峡谷（极北前线大峡谷 · 史诗边关舞台）
 *
 * 五阶段打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查
 * - 千仞刀削蓝白冰川断崖 + 纵深冰隙峡涧 + 悬链铁桥栈道
 * - 赫兰深蓝星芒战旗（GLSL 暴风波动）+ 冰棱拒马阵 + 瞭望哨塔 + 铸铁烽火盆
 * - 高空流动翡翠冰蓝极光天幕（多层 GLSL Curtain Shader）
 * - 创意亮点 ①：前线烽火台点火报警（4.6m 冲天火柱 + 漫天火星雨 + 冰火双色光潮映崖）
 * - 创意亮点 ②：极光霜墙协防演练（9 根透明蓝冰晶壁垒破雪擎天 + 符文霜幕与极光共振）
 */

const SCENE_META = {
  id: 'ice_canyon',
  walkBounds: { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 },
  camera: { height: 5.5, dist: 15.8, fov: 38, lookY: 2.5, minX: -12.0, maxX: 12.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '前线烽火台点火报警 · 冰火双色光潮映照千仞冰崖',
    '极光霜墙协防演练 · 九柱魔导冰壁破雪拔地而起',
  ],
};

/* ============================================================================
 * 工具函数：确定性伪随机与自定义程序化 Canvas 纹理构建器
 * ============================================================================ */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 极北冻土碎冰与踏雪车辙战道纹理（漫反射 + 粗糙度） */
function createFrozenRoadTextures(THREE, tracker) {
  const sz = 512;
  const diffC = makeCanvas(sz, sz);
  const dCtx = diffC.getContext('2d');
  const roughC = makeCanvas(sz, sz);
  const rCtx = roughC.getContext('2d');
  const rng = makeRng(90421);

  // 冻土冰青底色
  dCtx.fillStyle = '#8fa6bd';
  dCtx.fillRect(0, 0, sz, sz);
  rCtx.fillStyle = '#c2c2c2';
  rCtx.fillRect(0, 0, sz, sz);

  // 风积雪斑块与裸露暗蓝黑冰斑
  for (let i = 0; i < 240; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const rx = 18 + rng() * 58;
    const ry = 10 + rng() * 26;
    const isSnow = rng() > 0.36;
    dCtx.fillStyle = isSnow
      ? `rgba(232,244,255,${0.25 + rng() * 0.42})`
      : `rgba(54,78,108,${0.22 + rng() * 0.34})`;
    dCtx.beginPath();
    dCtx.ellipse(x, y, rx, ry, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
    dCtx.fill();

    // 暗蓝黑冰区域光滑反光，积雪区域粗糙
    rCtx.fillStyle = isSnow ? 'rgba(228,228,228,0.62)' : 'rgba(42,42,42,0.72)';
    rCtx.beginPath();
    rCtx.ellipse(x, y, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
    rCtx.fill();
  }

  // 补给车辙与行军踏雪压痕（沿 X 方向延展）
  const ruts = [sz * 0.28, sz * 0.42, sz * 0.62, sz * 0.74];
  for (const ry of ruts) {
    dCtx.strokeStyle = 'rgba(46,64,88,0.34)';
    dCtx.lineWidth = 10;
    dCtx.beginPath();
    for (let x = 0; x <= sz; x += 32) {
      const yy = ry + Math.sin(x * 0.025 + ry) * 5;
      if (x === 0) dCtx.moveTo(x, yy);
      else dCtx.lineTo(x, yy);
    }
    dCtx.stroke();
    dCtx.strokeStyle = 'rgba(240,248,255,0.28)';
    dCtx.lineWidth = 3;
    dCtx.stroke();
  }

  // 锐利蓝冰裂隙网络
  for (let i = 0; i < 42; i++) {
    let cx = rng() * sz;
    let cy = rng() * sz;
    dCtx.strokeStyle = rng() > 0.4 ? 'rgba(186,230,253,0.52)' : 'rgba(26,56,92,0.55)';
    dCtx.lineWidth = 1.2 + rng() * 1.8;
    dCtx.beginPath();
    dCtx.moveTo(cx, cy);
    const segs = 3 + Math.floor(rng() * 4);
    for (let k = 0; k < segs; k++) {
      cx += (rng() - 0.5) * 68;
      cy += (rng() - 0.5) * 48;
      dCtx.lineTo(cx, cy);
    }
    dCtx.stroke();
  }

  // 细碎碎冰砾与雪粒噪点
  for (let i = 0; i < 900; i++) {
    dCtx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.36)' : 'rgba(38,56,78,0.22)';
    dCtx.fillRect(rng() * sz, rng() * sz, 2 + rng() * 3, 2 + rng() * 3);
  }

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 2.4);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(roughC));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 2.4);

  return { map, roughnessMap };
}

/** 刀削蓝白冰川断崖地质纹理 */
function createGlacierCliffTexture(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(7331);

  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0.0, '#eef7ff');
  grad.addColorStop(0.24, '#bae6fd');
  grad.addColorStop(0.55, '#3b82b8');
  grad.addColorStop(0.84, '#1b4776');
  grad.addColorStop(1.0, '#0f2847');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 斜向刀削冰层断层与岩面折光
  for (let i = 0; i < 65; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const w = 36 + rng() * 110;
    const h = 14 + rng() * 44;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.35 + (rng() - 0.5) * 0.45);
    ctx.fillStyle = rng() > 0.45
      ? `rgba(224,244,255,${0.14 + rng() * 0.25})`
      : `rgba(12,35,66,${0.18 + rng() * 0.26})`;
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.restore();
  }

  // 冰川纵横锋利冰裂缝
  for (let i = 0; i < 55; i++) {
    let x = rng() * sz;
    let y = rng() * sz;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(240,249,255,0.45)' : 'rgba(8,26,52,0.5)';
    ctx.lineWidth = 1.4 + rng() * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rng() - 0.5) * 60;
      y += 22 + rng() * 45;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 赫兰守军深蓝银星战旗 Canvas 纹理 */
function createHulanBannerTexture(THREE, tracker) {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = makeRng(44109);

  // 赫兰深邃军蓝渐变底布
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0c234d');
  bg.addColorStop(0.5, '#173b7a');
  bg.addColorStop(1, '#091936');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 织布肌理与雪霜渍
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(186,230,253,0.06)' : 'rgba(6,12,28,0.12)';
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 2 + rng() * 3);
  }

  // 银白霜线双边框
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 68);
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, w - 52, h - 92);

  // 中央赫兰八芒冰星军徽
  const cx = w * 0.5;
  const cy = h * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 74);
  glow.addColorStop(0, 'rgba(224,242,254,0.42)');
  glow.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2f1ff';
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? (i % 4 === 0 ? 64 : 44) : 16;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 徽章内环与长枪十字纹
  ctx.strokeStyle = '#0f2757';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 下方冰棱军衔折线纹
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 5;
  for (let k = 0; k < 2; k++) {
    const yy = h * 0.66 + k * 28;
    ctx.beginPath();
    ctx.moveTo(42, yy);
    ctx.lineTo(w * 0.5, yy + 22);
    ctx.lineTo(w - 42, yy);
    ctx.stroke();
  }

  // 旗尾风霜磨损微白边
  const frost = ctx.createLinearGradient(0, h - 90, 0, h);
  frost.addColorStop(0, 'rgba(224,242,254,0)');
  frost.addColorStop(1, 'rgba(224,242,254,0.34)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, h - 90, w, 90);

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 艾诺的冰蓝雪花刺绣素白手帕纹理 */
function createHandkerchiefTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f5f9ff';
  ctx.fillRect(0, 0, sz, sz);

  // 精致冰蓝蕾丝滚边
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, sz - 28, sz - 28);
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, sz - 52, sz - 52);
  ctx.setLineDash([]);

  // 中央六角雪花刺绣
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x2 = cx + Math.cos(a) * 64;
    const y2 = cy + Math.sin(a) * 64;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // 枝晶分叉
    for (const frac of [0.46, 0.72]) {
      const bx = cx + Math.cos(a) * 64 * frac;
      const by = cy + Math.sin(a) * 64 * frac;
      for (const sgn of [-1, 1]) {
        const ba = a + sgn * 0.58;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ba) * 18, by + Math.sin(ba) * 18);
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 极光霜墙地面魔导符文阵纹理 */
function createFrostRuneTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  ctx.clearRect(0, 0, sz, sz);

  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 122);
  g.addColorStop(0, 'rgba(186,230,253,0.45)');
  g.addColorStop(0.55, 'rgba(56,189,248,0.22)');
  g.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  // 六芒冰阵双三角
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 3;
  for (let rot = 0; rot < 2; rot++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rot * (Math.PI / 3) - Math.PI * 0.5;
      const px = cx + Math.cos(a) * 82;
      const py = cy + Math.sin(a) * 82;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 构造刀削多棱冰川崖峰几何体 */
function createFacetedCliffGeo(THREE, tracker, radiusTop, radiusBot, height, seed) {
  const geo = tracker.geo(new THREE.CylinderGeometry(radiusTop, radiusBot, height, 7, 5));
  const pos = geo.attributes.position;
  const rng = makeRng(seed);
  const shearX = (rng() - 0.5) * 0.28;
  const shearZ = (rng() - 0.5) * 0.16;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const yn = (y + height * 0.5) / height; // 0..1
    const angle = Math.atan2(z, x);
    // 刀削斜切棱面与阶梯裂隙
    const ridge = 1.0 + 0.22 * Math.sin(angle * 3.0 + seed) + 0.14 * Math.cos(angle * 5.0 - yn * 4.2);
    const step = 1.0 - yn * 0.22 + Math.sin(yn * Math.PI * 3.0 + seed) * 0.06;
    x = x * ridge * step + yn * height * shearX;
    z = z * ridge * step * 0.78 + yn * height * shearZ;
    // 崖顶斜劈尖峰
    if (yn > 0.88) {
      y += Math.sin(angle * 2.0 + seed) * height * 0.08;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ============================================================================
 * 场景主体构建入口 buildScene(THREE, ctx)
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { H, worldTex, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(20261205);

  // 预分配复用对象（杜绝 update 逐帧 GC）
  const dummy = new THREE.Object3D();
  const tmpColorA = new THREE.Color();
  const tmpColorB = new THREE.Color();

  // 核心共享程序化纹理与基础材质
  const roadTex = createFrozenRoadTextures(THREE, tracker);
  const cliffTex = createGlacierCliffTexture(THREE, tracker);
  const bannerTex = createHulanBannerTexture(THREE, tracker);
  const hankyTex = createHandkerchiefTexture(THREE, tracker);
  const runeTex = createFrostRuneTexture(THREE, tracker);

  const snowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f2ff,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const roadMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: roadTex.map,
    roughnessMap: roadTex.roughnessMap,
    color: 0xdbeafe,
    roughness: 0.72,
    metalness: 0.08,
  }));
  const cliffIceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cliffTex,
    color: 0xbce3ff,
    emissive: new THREE.Color(0x0c345c),
    emissiveIntensity: 0.22,
    roughness: 0.34,
    metalness: 0.14,
    flatShading: true,
  }));
  const farPeakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b638f,
    emissive: new THREE.Color(0x0d2140),
    emissiveIntensity: 0.25,
    roughness: 0.82,
    flatShading: true,
  }));
  const timberDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.woodPlanks('dark').map,
    color: 0x5c4637,
    roughness: 0.84,
  }));
  const timberSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.woodPlanks('warm').map,
    color: 0x8f7d72,
    roughness: 0.78,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x202938,
    roughness: 0.42,
    metalness: 0.82,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8894a,
    roughness: 0.32,
    metalness: 0.86,
  }));
  const stoneFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.stoneWall('dark'),
    color: 0x9eb4cc,
    roughness: 0.8,
    metalness: 0.08,
  }));
  const sharpIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9be2ff,
    emissive: 0x075985,
    emissiveIntensity: 0.38,
    roughness: 0.1,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  }));

  /* ==========================================================================
   * 阶段 1 · 精制：冻土战道、冰隙峡涧、悬链铁桥与三层千仞冰川断崖
   * ========================================================================== */

  // 1.1 左右两段主舞台冻土碎冰战道（中间 x = -2.6..3.4 留出险峻深邃的冰隙峡涧！）
  const leftRoad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.4, 1.4, 10.6)), roadMat);
  leftRoad.position.set(-14.8, -0.7, -0.4);
  leftRoad.receiveShadow = true;
  const rightRoad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(23.6, 1.4, 10.6)), roadMat);
  rightRoad.position.set(15.2, -0.7, -0.4);
  rightRoad.receiveShadow = true;
  group.add(leftRoad, rightRoad);

  // 战道后方覆雪高坡与峡谷底盘（z = -5.6..-16）
  const backSnowShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 1.6, 12)), snowMat);
  backSnowShelf.position.set(0, -0.55, -10.8);
  backSnowShelf.receiveShadow = true;
  group.add(backSnowShelf);

  // 1.2 中央深邃冰隙峡涧（x = -2.6..3.4, 深挖寒渊 + 自定义 GLSL 冰隙地脉寒流）
  const chasmWallGeo = tracker.geo(new THREE.BoxGeometry(1.8, 7.2, 11.4));
  const chasmWallL = new THREE.Mesh(chasmWallGeo, cliffIceMat);
  chasmWallL.position.set(-3.1, -3.7, -0.4);
  chasmWallL.rotation.z = 0.08;
  const chasmWallR = new THREE.Mesh(chasmWallGeo, cliffIceMat);
  chasmWallR.position.set(3.9, -3.7, -0.4);
  chasmWallR.rotation.z = -0.08;
  group.add(chasmWallL, chasmWallR);

  // 冰隙崖壁垂挂锋利冰锥
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.16, 1.35, 5));
  for (let i = 0; i < 16; i++) {
    const side = i < 8 ? -2.45 : 3.25;
    const zPos = -3.8 + (i % 8) * 1.05;
    const ic = new THREE.Mesh(icicleGeo, sharpIceMat);
    ic.position.set(side + (rng() - 0.5) * 0.25, -0.75 - rng() * 0.45, zPos);
    ic.rotation.x = Math.PI;
    ic.scale.set(0.7 + rng() * 0.7, 0.7 + rng() * 1.1, 0.7 + rng() * 0.7);
    group.add(ic);
  }

  // 冰隙底部寒流微光 Shader 平面
  const chasmMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        float flow = sin(vUv.y * 14.0 - uTime * 1.1) * cos(vUv.x * 8.0 + uTime * 0.6);
        float vein = exp(-abs(vUv.x - 0.5 + flow * 0.14) * 12.0);
        vec3 deep = vec3(0.03, 0.10, 0.22);
        vec3 cyan = vec3(0.18, 0.68, 0.96);
        vec3 col = mix(deep, cyan, vein * (0.48 + 0.52 * uPulse));
        float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        gl_FragColor = vec4(col, 0.88 * edgeFade);
      }
    `,
  }));
  const chasmFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.2, 13.5)), chasmMat);
  chasmFloor.rotation.x = -Math.PI * 0.5;
  chasmFloor.position.set(0.4, -5.2, -0.6);
  group.add(chasmFloor);

  // 1.3 悬空铁链防线栈道桥（横跨冰隙 x = -2.8..3.6，北侧敞开迎向风崖天阶，南侧极低绝不挡镜）
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0.4, 0.0, 0.15);
  group.add(bridgeGroup);

  const bridgeDeckGroup = new THREE.Group();
  bridgeGroup.add(bridgeDeckGroup);

  // 两根厚重纵向主承重木梁
  const beamGeo = tracker.geo(new THREE.BoxGeometry(6.8, 0.26, 0.34));
  for (const bz of [-2.05, 2.05]) {
    const beam = new THREE.Mesh(beamGeo, timberDarkMat);
    beam.position.set(0, -0.18, bz);
    beam.castShadow = true;
    bridgeDeckGroup.add(beam);
  }

  // 15 块覆雪厚木桥板（错落微倾手工感，高度贴近 y = 0）
  const plankGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.12, 4.7));
  const snowPatchGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.04, 1.1));
  for (let i = 0; i < 15; i++) {
    const px = -3.22 + i * 0.46;
    const sag = -Math.sin(((i + 0.5) / 15) * Math.PI) * 0.07;
    const plank = new THREE.Mesh(plankGeo, i % 3 === 0 ? timberSnowMat : timberDarkMat);
    plank.position.set(px, -0.05 + sag, 0);
    plank.rotation.y = (rng() - 0.5) * 0.025;
    plank.receiveShadow = true;
    plank.castShadow = true;
    bridgeDeckGroup.add(plank);

    if (i % 2 === 0) {
      const sp = new THREE.Mesh(snowPatchGeo, snowMat);
      sp.position.set(px, 0.02 + sag, (i % 4 === 0 ? -1.65 : 1.65));
      bridgeDeckGroup.add(sp);
    }
  }

  // 桥头 6 座覆雪石木桥墩与锻铁链柱（北侧留出中央风崖天阶敞口，南侧柱高仅 0.88m 绝不挡镜！）
  const bridgeChains = [];
  const postPositions = [
    [-3.35, -2.35, 1.55],
    [-1.75, -2.35, 1.48],
    [1.35, -2.35, 1.48],
    [3.35, -2.35, 1.55],
    [-3.35, 2.35, 0.88],
    [3.35, 2.35, 0.88],
  ];
  for (const [px, pz, ph] of postPositions) {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 1.3, 0.72)), stoneFrostMat);
    pier.position.set(px, -0.52, pz);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, ph, 0.28)), timberDarkMat);
    post.position.set(px, ph * 0.5, pz);
    post.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.12, 0.36)), ironMat);
    cap.position.set(px, ph + 0.05, pz);
    const snowCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.07, 0.32)), snowMat);
    snowCap.position.set(px, ph + 0.14, pz);
    bridgeGroup.add(pier, post, cap, snowCap);
  }

  // 两侧悬链线（Catenary）垂吊铁链（北侧分左右两段让出风崖阶口，南侧完整低垂遇风摇摆）
  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.032, 6, 10));
  const chainRows = [
    { x0: -3.3, x1: -1.75, z: -2.35, topY: 1.32, sag: 0.28, segs: 6 },
    { x0: 1.35, x1: 3.3, z: -2.35, topY: 1.32, sag: 0.32, segs: 7 },
    { x0: -3.3, x1: 3.3, z: 2.35, topY: 0.78, sag: 0.34, segs: 14 },
  ];
  chainRows.forEach((row, ri) => {
    const chainG = new THREE.Group();
    chainG.position.set(0, row.topY, row.z);
    for (let i = 0; i <= row.segs; i++) {
      const t = i / row.segs;
      const x = row.x0 + t * (row.x1 - row.x0);
      const dy = -Math.sin(t * Math.PI) * row.sag;
      const link = new THREE.Mesh(chainLinkGeo, ironMat);
      link.position.set(x, dy, 0);
      link.rotation.y = (i % 2) * (Math.PI * 0.45);
      chainG.add(link);
    }
    bridgeGroup.add(chainG);
    bridgeChains.push({ group: chainG, baseY: row.topY, phase: ri * 1.4 });
  });

  // 1.4 千仞刀削蓝白冰川断崖（中景 15~26m + 远景群山褶皱 22~34m）
  const cliffSpecs = [
    // 左侧断崖群
    [-21.5, 19.5, -8.5, 2.2, 5.2, 101],
    [-16.2, 23.0, -10.8, 2.5, 6.2, 102],
    [-11.0, 17.8, -11.4, 2.0, 4.8, 103],
    [-6.6, 21.5, -12.6, 2.1, 5.1, 104],
    // 中央风崖左右护峰（留出 x = -3.2..3.6 的雄伟风崖天阶豁口！）
    [-4.3, 25.5, -15.5, 1.9, 4.9, 105],
    [4.8, 26.8, -15.2, 2.0, 5.2, 106],
    // 右侧断崖群与幽深冰谷夹峙双崖
    [9.4, 20.5, -11.8, 2.1, 5.0, 107],
    [14.2, 24.0, -10.5, 2.4, 5.8, 108],
    [19.8, 22.0, -8.2, 2.3, 5.4, 109],
    [22.6, 18.0, -3.5, 1.8, 4.4, 110],
    [-22.8, 17.5, -3.6, 1.8, 4.3, 111],
  ];
  const cliffAvalancheOrigins = [];
  cliffSpecs.forEach(([cx, ch, cz, rt, rb, seed]) => {
    const geo = createFacetedCliffGeo(THREE, tracker, rt, rb, ch, seed);
    const mesh = new THREE.Mesh(geo, cliffIceMat);
    mesh.position.set(cx, ch * 0.45 - 0.8, cz);
    mesh.receiveShadow = true;
    group.add(mesh);

    // 冰川崖顶覆雪冠与崖底积雪堆
    const cap = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(rt * 1.06, ch * 0.14, 7)),
      snowMat
    );
    cap.position.set(cx, ch * 0.94 - 0.8, cz);
    group.add(cap);

    const drift = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(rb * 0.62, 10, 8)),
      snowMat
    );
    drift.scale.set(1.35, 0.36, 0.9);
    drift.position.set(cx, 0.0, cz + rb * 0.58);
    group.add(drift);

    if (Math.abs(cx) < 19) {
      cliffAvalancheOrigins.push({ x: cx, y: ch * 0.86, z: cz + 1.8 });
    }
  });

  // 远景群山褶皱剪影（z = -24..-35）
  const farPeakSpecs = [
    [-32, 28, -28, 11],
    [-22, 33, -31, 13],
    [-11, 29, -29, 12],
    [0, 35, -34, 14],
    [12, 31, -30, 12],
    [23, 34, -32, 13],
    [33, 27, -27, 11],
  ];
  farPeakSpecs.forEach(([fx, fh, fz, fr], idx) => {
    const geo = createFacetedCliffGeo(THREE, tracker, fr * 0.16, fr, fh, 500 + idx);
    const m = new THREE.Mesh(geo, farPeakMat);
    m.position.set(fx, fh * 0.42 - 2.0, fz);
    group.add(m);
  });

  // 前景极低矮景框雪堆与冰砾（严格控制 y < 0.72，零遮挡视线！）
  const fgDriftGeo = tracker.geo(new THREE.SphereGeometry(1.1, 10, 8));
  const fgDrifts = [
    [-16.5, 3.6, 1.8, 0.42],
    [-11.2, 3.9, 1.4, 0.34],
    [-6.2, 3.7, 1.3, 0.36],
    [6.4, 3.8, 1.5, 0.38],
    [12.0, 3.7, 1.6, 0.40],
    [16.8, 3.5, 1.7, 0.44],
  ];
  for (const [dx, dz, sx, sy] of fgDrifts) {
    const d = new THREE.Mesh(fgDriftGeo, snowMat);
    d.scale.set(sx, sy, 0.75);
    d.position.set(dx, -0.05, dz);
    group.add(d);
  }

  /* ==========================================================================
   * 三大权威出口建筑地标（与 positionOverrides 精准呼应）
   * ========================================================================== */

  // 左出口地标：北风堡防线木石哨卡与温暖防风铁灯笼（x = -17.6, z = 0.6）
  const leftGate = new THREE.Group();
  leftGate.position.set(-18.0, 0, -0.4);
  const gatePillarGeo = tracker.geo(new THREE.BoxGeometry(0.62, 4.4, 0.62));
  const lp1 = new THREE.Mesh(gatePillarGeo, timberDarkMat);
  lp1.position.set(0, 2.2, -1.6);
  const lp2 = new THREE.Mesh(gatePillarGeo, timberDarkMat);
  lp2.position.set(0, 2.2, 1.85);
  const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.48, 4.4)), timberDarkMat);
  lintel.position.set(0, 4.35, 0.12);
  const lintelSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.16, 4.5)), snowMat);
  lintelSnow.position.set(0, 4.64, 0.12);
  // 石阶退路
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.65, 0.22, 3.0)), stoneFrostMat);
    step.position.set(-0.55 - s * 0.55, 0.1 + s * 0.16, 0.2);
    leftGate.add(step);
  }
  leftGate.add(lp1, lp2, lintel, lintelSnow);
  group.add(leftGate);

  // 左侧哨卡暖光灯笼（呼应北风堡炉火酒馆）
  const leftLamp = H.createWroughtIronLamp(tracker, {
    height: 3.4,
    doubleHead: false,
    color: 0xffb36c,
    withLight: true,
  });
  leftLamp.group.position.set(-16.2, 0, -2.1);
  leftLamp.setForcedOn(true);
  group.add(leftLamp.group);

  // 中央后方出口地标：攀越风崖·覆雪冰石天阶 + 风神翼纹双石碑（x = 0.2, z = -2.0 起始）
  const windStairGroup = new THREE.Group();
  windStairGroup.position.set(0.2, 0, -2.5);
  for (let i = 0; i < 16; i++) {
    const w = 3.5 - i * 0.08;
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.42, 0.72)), stoneFrostMat);
    step.position.set(Math.sin(i * 0.18) * 0.25, 0.2 + i * 0.56, -i * 0.68);
    step.receiveShadow = true;
    const snowEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.92, 0.08, 0.34)), snowMat);
    snowEdge.position.set(step.position.x, step.position.y + 0.24, step.position.z - 0.12);
    windStairGroup.add(step, snowEdge);
  }
  // 阶口双风神符文石碑
  const steleRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.5,
  }));
  for (const sx of [-2.15, 2.15]) {
    const stele = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 3.2, 0.46)), stoneFrostMat);
    stele.position.set(sx, 1.6, -0.35);
    stele.castShadow = true;
    const runeStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.0, 0.06)), steleRuneMat);
    runeStrip.position.set(sx, 1.7, -0.1);
    windStairGroup.add(stele, runeStrip);
  }
  // 风崖上升疾风旋涡环（动效引导视觉通往云巅风暴眼）
  const windVortexRings = [];
  for (let i = 0; i < 3; i++) {
    const vMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34 - i * 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const vRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.6 + i * 0.65, 0.045, 8, 28, Math.PI * 1.45)), vMat);
    vRing.rotation.x = Math.PI * 0.48;
    vRing.position.set(0, 4.2 + i * 2.2, -5.5 - i * 2.1);
    windStairGroup.add(vRing);
    windVortexRings.push(vRing);
  }
  group.add(windStairGroup);

  // 右侧出口地标：深入群山褶皱·前往安魂之地（冰谷山口 + 半开覆霜铁锁栅栏门 x = 17.8, z = 0.2）
  const rightGate = new THREE.Group();
  rightGate.position.set(18.1, 0, -0.1);
  // 两侧厚重铁闸石墩与半开铁栅门扇
  for (const gz of [-1.95, 1.95]) {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 3.8, 0.95)), stoneFrostMat);
    pier.position.set(0, 1.9, gz);
    pier.castShadow = true;
    const iceCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.45, 1.1, 5)), sharpIceMat);
    iceCrown.position.set(0, 4.3, gz);
    rightGate.add(pier, iceCrown);
  }
  // 半掩铁锁栅栏门（两侧微开形成幽深通道）
  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();
    leaf.position.set(0, 0, side * 1.65);
    leaf.rotation.y = side * 0.55;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.12, 1.45)), ironMat);
    topBar.position.set(0, 2.85, -side * 0.72);
    const botBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.12, 1.45)), ironMat);
    botBar.position.set(0, 0.45, -side * 0.72);
    leaf.add(topBar, botBar);
    for (let b = 0; b < 5; b++) {
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.9, 6)), ironMat);
      bar.position.set(0, 1.65, -side * (0.2 + b * 0.28));
      leaf.add(bar);
    }
    rightGate.add(leaf);
  }
  // 山口深处幽紫蓝寒雾光源
  const requiemGlow = new THREE.PointLight(0x6366f1, 1.8, 12, 1.8);
  requiemGlow.position.set(1.6, 2.0, 0);
  rightGate.add(requiemGlow);
  group.add(rightGate);

  /* ==========================================================================
   * 阶段 2 · 再精细化：赫兰守军工事（瞭望塔、拒马冰刺阵、补给箱、冰晶簇、战旗、烽火盆）
   * ========================================================================== */

  // 2.1 赫兰原木瞭望哨塔残架（x = -13.2, z = -4.2，呼应艾诺守卫哨位）
  const watchtower = new THREE.Group();
  watchtower.position.set(-13.2, 0, -4.4);
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 7.2, 7));
  const legOffsets = [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, timberDarkMat);
    leg.position.set(lx, 3.6, lz);
    leg.rotation.z = lx > 0 ? 0.04 : -0.04;
    leg.castShadow = true;
    watchtower.add(leg);
  }
  // 斜撑与瞭望平台
  const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.85, 0.24, 2.85)), timberSnowMat);
  deck.position.y = 5.0;
  const railGeo = tracker.geo(new THREE.BoxGeometry(2.85, 0.14, 0.14));
  for (const rz of [-1.32, 1.32]) {
    const r = new THREE.Mesh(railGeo, timberDarkMat);
    r.position.set(0, 5.85, rz);
    watchtower.add(r);
  }
  // 倾斜覆雪木顶（略显战损斜倾感）
  const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.45, 1.55, 4)), timberDarkMat);
  roof.rotation.y = Math.PI * 0.25;
  roof.rotation.z = 0.08;
  roof.position.set(0.08, 7.65, 0);
  const roofSnow = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.38, 0.55, 4)), snowMat);
  roofSnow.rotation.y = Math.PI * 0.25;
  roofSnow.rotation.z = 0.08;
  roofSnow.position.set(0.05, 8.1, 0);
  // 哨塔悬灯
  const towerLanternMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd27d }));
  const towerLantern = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), towerLanternMat);
  towerLantern.position.set(1.25, 4.5, 1.2);
  watchtower.add(deck, roof, roofSnow, towerLantern);
  group.add(watchtower);

  // 2.2 锐利冰棱木栅拒马阵（原木尖桩 + 锋利冻结冰刺）
  const stakeGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.11, 2.3, 6));
  const iceSpikeGeo = tracker.geo(new THREE.ConeGeometry(0.11, 0.95, 5));
  function createChevalDeFrise(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const crossBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 2.4, 7)), timberDarkMat);
    crossBeam.rotation.z = Math.PI * 0.5;
    crossBeam.position.y = 0.78;
    g.add(crossBeam);
    for (let i = -1; i <= 1; i++) {
      for (const tilt of [-0.62, 0.62]) {
        const stake = new THREE.Mesh(stakeGeo, timberDarkMat);
        stake.position.set(i * 0.75, 0.85, 0);
        stake.rotation.x = tilt;
        stake.castShadow = true;
        g.add(stake);
      }
      // 冻覆在拒马尖端的锋利蓝冰刺
      const iceSpike = new THREE.Mesh(iceSpikeGeo, sharpIceMat);
      iceSpike.position.set(i * 0.75, 1.52, 0.44);
      iceSpike.rotation.x = 0.55;
      g.add(iceSpike);
    }
    return g;
  }
  const barrierCoords = [
    [-14.6, -2.9, 0.12],
    [-10.4, -3.1, -0.08],
    [3.4, -3.1, 0.06],
    [9.8, -3.0, -0.14],
    [13.8, -2.9, 0.18],
  ];
  for (const [bx, bz, ry] of barrierCoords) {
    group.add(createChevalDeFrise(bx, bz, ry));
  }

  // 2.3 防风雪石垒掩体、军需箭矢木箱与长枪圆盾架
  const wallConfigs = [
    { x: -12.6, z: -2.4, w: 3.1, rotY: 0.08 },
    { x: 12.9, z: -2.45, w: 2.8, rotY: -0.1 },
  ];
  const shieldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x163872,
    roughness: 0.42,
    metalness: 0.48,
  }));
  for (const wc of wallConfigs) {
    const wg = new THREE.Group();
    wg.position.set(wc.x, 0, wc.z);
    wg.rotation.y = wc.rotY;
    const baseWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wc.w, 1.05, 0.56)), stoneFrostMat);
    baseWall.position.y = 0.52;
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;
    wg.add(baseWall);
    // 垛口石块与顶覆厚雪
    for (let m = -1; m <= 1; m++) {
      const merlon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.34, 0.58)), stoneFrostMat);
      merlon.position.set(m * (wc.w * 0.32), 1.2, 0);
      const mSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.1, 0.6)), snowMat);
      mSnow.position.set(m * (wc.w * 0.32), 1.41, 0);
      wg.add(merlon, mSnow);
    }
    // 倚靠在石墙前的赫兰深蓝锻铁圆盾
    const shield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 16)), shieldMat);
    shield.rotation.x = Math.PI * 0.44;
    shield.position.set(wc.w * 0.25, 0.46, 0.36);
    const boss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 8)), bronzeMat);
    boss.position.set(wc.w * 0.25, 0.48, 0.42);
    wg.add(shield, boss);
    group.add(wg);
  }

  const crateGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.76, 0.76));
  const crateSpecs = [
    [-10.2, 0.38, -2.1, 0.2],
    [-9.3, 0.38, -2.2, -0.15],
    [-9.7, 1.12, -2.15, 0.08],
    [9.6, 0.38, -2.1, -0.22],
    [10.4, 0.38, -2.0, 0.1],
  ];
  for (const [cx, cy, cz, ry] of crateSpecs) {
    const cr = new THREE.Mesh(crateGeo, timberSnowMat);
    cr.position.set(cx, cy, cz);
    cr.rotation.y = ry;
    cr.castShadow = true;
    const capSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.08, 0.72)), snowMat);
    capSnow.position.set(cx, cy + 0.41, cz);
    capSnow.rotation.y = ry;
    group.add(cr, capSnow);
  }
  // 箭筒与立枪
  const spearShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.03, 2.55, 6));
  const spearHeadGeo = tracker.geo(new THREE.ConeGeometry(0.065, 0.32, 4));
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Group();
    sp.position.set(-10.55 + i * 0.22, 0, -2.35);
    sp.rotation.z = (i - 1.5) * 0.08;
    const shaft = new THREE.Mesh(spearShaftGeo, timberDarkMat);
    shaft.position.y = 1.25;
    const head = new THREE.Mesh(spearHeadGeo, ironMat);
    head.position.y = 2.62;
    sp.add(shaft, head);
    group.add(sp);
  }

  // 2.4 多组巍峨发光天然蓝冰晶簇（调用 H.createCrystalCluster，支持冰火双色映照！）
  const crystalClusters = [];
  const crystalSpecs = [
    [-15.2, -4.6, 1.65, 0x7dd3fc, 0x0284c7],
    [-8.6, -4.2, 1.45, 0x93c5fd, 0x0369a1],
    [-4.9, -3.5, 1.25, 0xbae6fd, 0x0ea5e9],
    [4.4, -3.7, 1.35, 0x7dd3fc, 0x0284c7],
    [12.6, -4.3, 1.75, 0x67e8f9, 0x0369a1],
    [16.0, -3.2, 1.55, 0x93c5fd, 0x1d4ed8],
    [-13.8, 2.65, 0.62, 0xbae6fd, 0x0284c7],
    [14.2, 2.55, 0.68, 0x7dd3fc, 0x0369a1],
  ];
  for (const [x, z, sc, col, emi] of crystalSpecs) {
    const cl = H.createCrystalCluster(tracker, { scale: sc, color: col, emissive: emi });
    cl.group.position.set(x, -0.05, z);
    cl.group.rotation.y = rng() * Math.PI * 2;
    group.add(cl.group);
    crystalClusters.push(cl);
  }

  // 2.5 赫兰守军四面深蓝战旗（自定义 GLSL 暴风波动 Shader，随风与号角剧烈猎动！）
  const bannerShaderMats = [];
  const bannerSpecs = [
    [-14.8, -3.2, 0.1],
    [-5.0, -3.4, -0.15],
    [5.3, -3.4, 0.12],
    [14.4, -3.2, -0.12],
  ];
  const bannerGeo = tracker.geo(new THREE.PlaneGeometry(1.42, 2.75, 14, 18));
  // 将旗面枢轴移至左侧旗杆边缘（x = 0..1.42）
  bannerGeo.translate(0.71, 0, 0);

  bannerSpecs.forEach(([bx, bz, rotY], idx) => {
    const poleG = new THREE.Group();
    poleG.position.set(bx, 0, bz);
    poleG.rotation.y = rotY;

    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.095, 6.2, 8)), ironMat);
    pole.position.y = 3.1;
    pole.castShadow = true;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), bronzeMat);
    finial.scale.set(0.7, 1.5, 0.7);
    finial.position.y = 6.38;
    const crossBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.4, 6)), ironMat);
    crossBar.rotation.z = Math.PI * 0.5;
    crossBar.position.set(0.18, 5.75, 0);
    poleG.add(pole, finial, crossBar);

    const bMat = tracker.mat(new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: bannerTex },
        uTime: { value: 0 },
        uWind: { value: 1.0 },
        uPhase: { value: idx * 1.73 },
        uFireGlow: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWind;
        uniform float uPhase;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 p = position;
          float dist = clamp(p.x / 1.42, 0.0, 1.0);
          float amp = dist * dist * (0.14 + uWind * 0.24);
          float w1 = sin(dist * 7.5 - uTime * (4.8 + uWind * 4.2) + uPhase + uv.y * 2.4);
          float w2 = cos(dist * 13.0 - uTime * (7.2 + uWind * 5.0) + uPhase * 1.6);
          float dispZ = (w1 * 0.72 + w2 * 0.28) * amp;
          float dispY = sin(dist * 5.0 - uTime * 3.8 + uPhase) * dist * 0.08 * uWind;
          p.z += dispZ;
          p.y += dispY;
          vWave = w1 * dist;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uFireGlow;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          // 底部燕尾切口镂空剪裁
          float notch = abs(vUv.x - 0.5) * 0.26;
          if (vUv.y < 0.14 - notch) discard;
          float shade = 0.84 + vWave * 0.24;
          vec3 col = tex.rgb * shade;
          col += vec3(1.0, 0.42, 0.14) * uFireGlow * (0.28 + max(0.0, vWave) * 0.25);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }));
    const cloth = new THREE.Mesh(bannerGeo, bMat);
    cloth.position.set(0.04, 4.32, 0);
    poleG.add(cloth);
    group.add(poleG);
    bannerShaderMats.push(bMat);
  });

  /* ==========================================================================
   * 阶段 3 · 高质量化：高空极光天幕 GLSL Shader + 铸铁烽火双盆 + 冰火双色光潮
   * ========================================================================== */

  // 3.1 高空翠绿-冰蓝-淡紫流动极光天幕（3 层弧形幕帘，y: 12..25, z: -19..-27）
  const auroraMats = [];
  const auroraSpecs = [
    { y: 17.5, z: -20.5, w: 66, h: 12.5, c1: 0x34d399, c2: 0x38bdf8, c3: 0xa78bfa, phase: 0.0, op: 0.74 },
    { y: 20.0, z: -24.5, w: 74, h: 13.5, c1: 0x2dd4bf, c2: 0x60a5fa, c3: 0xc084fc, phase: 2.3, op: 0.58 },
    { y: 15.6, z: -17.5, w: 54, h: 9.5, c1: 0x6ee7b7, c2: 0x7dd3fc, c3: 0x818cf8, phase: 4.5, op: 0.46 },
  ];
  auroraSpecs.forEach((sp) => {
    const aGeo = tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h, 64, 8));
    // 弯曲成柔和拱形天幕
    const pos = aGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const curveZ = -(px * px) * 0.0045;
      pos.setZ(i, curveZ);
    }
    const aMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: sp.phase },
        uOpacity: { value: sp.op },
        uResonance: { value: 0.0 },
        uFlash: { value: 0.0 },
        uCol1: { value: new THREE.Color(sp.c1) },
        uCol2: { value: new THREE.Color(sp.c2) },
        uCol3: { value: new THREE.Color(sp.c3) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(p.x * 0.14 + uTime * 0.42 + uPhase) * 1.85
                     + cos(p.x * 0.27 - uTime * 0.28 + uPhase * 1.7) * 0.95;
          p.z += wave;
          p.y += sin(p.x * 0.09 + uTime * 0.25 + uPhase) * 0.85;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uOpacity;
        uniform float uResonance;
        uniform float uFlash;
        uniform vec3 uCol1;
        uniform vec3 uCol2;
        uniform vec3 uCol3;
        varying vec2 vUv;
        void main() {
          float x = vUv.x;
          float y = vUv.y;
          // 竖向极光幕帘光柱条纹
          float r1 = 0.5 + 0.5 * sin(x * 34.0 + uTime * 0.72 + uPhase + sin(x * 9.0 - uTime * 0.35) * 2.2);
          float r2 = 0.5 + 0.5 * cos(x * 58.0 - uTime * 1.05 + uPhase * 1.9);
          float rays = pow(r1 * 0.68 + r2 * 0.32, 1.85);
          // 底部亮锐、顶部丝绸状淡出
          float vMask = smoothstep(0.0, 0.22, y) * smoothstep(1.0, 0.28, y);
          float hMask = smoothstep(0.0, 0.14, x) * smoothstep(1.0, 0.86, x);
          vec3 col = mix(uCol1, uCol2, smoothstep(0.1, 0.58, y));
          col = mix(col, uCol3, smoothstep(0.55, 0.96, y));
          col += vec3(0.28, 0.72, 1.0) * uResonance * 0.55;
          float alpha = rays * vMask * hMask * uOpacity * (1.0 + uResonance * 0.58 + uFlash * 0.5);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    }));
    const mesh = new THREE.Mesh(aGeo, aMat);
    mesh.position.set(0, sp.y, sp.z);
    group.add(mesh);
    auroraMats.push({ mat: aMat, baseOp: sp.op });
  });

  // 3.2 两座高耸铸铁守军烽火铁盆（创意亮点 ① 核心装置：x = -6.8 & x = 7.4, z = -2.5）
  const beacons = [];
  const beaconPositions = [
    { x: -6.8, z: -2.45 },
    { x: 7.4, z: -2.45 },
  ];

  function createBeaconFlameShader() {
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSurge: { value: 0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uSurge;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float h = uv.y;
          float sway = sin(uTime * 8.5 + h * 7.0) * (0.12 + uSurge * 0.24) * h;
          float pulse = 1.0 + sin(uTime * 12.0 - h * 5.0) * 0.09;
          p.x = p.x * pulse + sway;
          p.z = p.z * pulse + cos(uTime * 7.2 + h * 6.0) * 0.08 * h;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSurge;
        varying vec2 vUv;
        void main() {
          float y = vUv.y;
          float cx = abs(vUv.x - 0.5) * 2.0;
          float n = 0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 6.5 - y * 12.0)
                  * cos(y * 10.0 - uTime * 9.0);
          float width = mix(0.85, 0.14, pow(y, 0.72));
          float shape = smoothstep(width, width * 0.25, cx + (n - 0.5) * 0.28);
          float vFade = smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.32, y);
          vec3 outerC = vec3(1.0, 0.28, 0.04);
          vec3 midC = vec3(1.0, 0.62, 0.14);
          vec3 coreC = vec3(1.0, 0.96, 0.74);
          vec3 col = mix(outerC, midC, smoothstep(0.15, 0.55, shape));
          col = mix(col, coreC, smoothstep(0.62, 0.95, shape * (1.0 - y * 0.45)));
          float alpha = shape * vFade * (0.82 + uSurge * 0.25);
          gl_FragColor = vec4(col * (1.15 + uSurge * 0.55), alpha);
        }
      `,
    }));
  }

  beaconPositions.forEach((bp, idx) => {
    const bg = new THREE.Group();
    bg.position.set(bp.x, 0, bp.z);

    // 夯实冻石基座
    const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 1.25, 0.52, 8)), stoneFrostMat);
    plinth.position.y = 0.26;
    plinth.receiveShadow = true;
    bg.add(plinth);

    // 三脚厚重铸铁腿与加固环
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.12, 2.35, 7)), ironMat);
      leg.position.set(Math.cos(a) * 0.52, 1.25, Math.sin(a) * 0.52);
      leg.rotation.z = Math.cos(a) * 0.22;
      leg.rotation.x = -Math.sin(a) * 0.22;
      leg.castShadow = true;
      bg.add(leg);
    }
    const ringBrace = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.06, 8, 16)), ironMat);
    ringBrace.rotation.x = Math.PI * 0.5;
    ringBrace.position.y = 1.45;
    bg.add(ringBrace);

    // 宽口铸铁烽火盆 + 灼红炭堆
    const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.96, 0.58, 0.72, 12)), ironMat);
    bowl.position.y = 2.32;
    bowl.castShadow = true;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.98, 0.08, 8, 18)), ironMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 2.66;
    const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b1208,
      emissive: 0xff5a1f,
      emissiveIntensity: 2.2,
      roughness: 0.75,
    }));
    const coals = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.76, 10, 8)), coalMat);
    coals.scale.set(1.0, 0.42, 1.0);
    coals.position.y = 2.55;
    bg.add(bowl, rim, coals);

    // 左侧烽火台旁放置火油铁桶与长柄引火炬
    if (idx === 0) {
      const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.85, 10)), ironMat);
      barrel.position.set(-1.35, 0.42, 0.55);
      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.03, 6, 12)), bronzeMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(-1.35, 0.55, 0.55);
      bg.add(barrel, band);
    }

    // 交叉火焰 Shader 膜 + 冲天热浪体积光柱
    const flameMat = createBeaconFlameShader();
    const flameGroup = new THREE.Group();
    flameGroup.position.set(0, 2.58, 0);
    const fPlaneGeo = tracker.geo(new THREE.PlaneGeometry(1.7, 2.0, 8, 12));
    fPlaneGeo.translate(0, 1.0, 0);
    for (let k = 0; k < 3; k++) {
      const fm = new THREE.Mesh(fPlaneGeo, flameMat);
      fm.rotation.y = (k / 3) * Math.PI;
      flameGroup.add(fm);
    }
    bg.add(flameGroup);

    const heatShaft = H.createVolumetricShaft(tracker, {
      topR: 1.9,
      botR: 0.78,
      height: 11.5,
      color: 0xff7b29,
      opacity: 0.12,
    });
    heatShaft.mesh.position.set(0, 8.2, 0);
    bg.add(heatShaft.mesh);

    // 光晕精灵 + 主烽火点光源 + 映射冰川断崖的「冰火双色补光」
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xff8a30,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 3.4, 0);
    halo.scale.set(4.5, 4.5, 1);
    bg.add(halo);

    const light = new THREE.PointLight(0xff7824, 4.2, 24, 1.5);
    light.position.set(0, 3.8, 0.8);
    bg.add(light);

    const cliffFireLight = new THREE.PointLight(0xff5e1a, 1.4, 34, 1.35);
    cliffFireLight.position.set(bp.x < 0 ? -3.0 : 3.2, 8.5, -5.5);
    bg.add(cliffFireLight);

    group.add(bg);
    beacons.push({
      group: bg,
      pos: bp,
      flameGroup,
      flameMat,
      coalMat,
      heatShaft,
      halo,
      haloMat,
      light,
      cliffFireLight,
    });
  });

  // 3.3 烽火漫天火星雨粒子系统（180 颗上升炽热火星，报警时喷薄漫卷全谷）
  const sparkCount = 180;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparkMeta = [];
  for (let i = 0; i < sparkCount; i++) {
    const bIdx = i % 2;
    const bp = beaconPositions[bIdx];
    const metaItem = {
      bIdx,
      x: bp.x + (rng() - 0.5) * 1.1,
      y: 2.7 + rng() * 6.0,
      z: bp.z + (rng() - 0.5) * 1.1,
      vy: 1.4 + rng() * 2.8,
      vx: (rng() - 0.5) * 0.9,
      phase: rng() * Math.PI * 2,
    };
    sparkMeta.push(metaItem);
    sparkPositions[i * 3] = metaItem.x;
    sparkPositions[i * 3 + 1] = metaItem.y;
    sparkPositions[i * 3 + 2] = metaItem.z;
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('ember'),
    color: 0xffb347,
    size: 0.42,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  group.add(sparkPoints);

  /* ==========================================================================
   * 阶段 4 · 创意化：极光霜墙九柱冰壁 + 艾诺雪花手帕标桩 + 古铜战角与声波雪崩
   * ========================================================================== */

  // 4.1 创意亮点 ②：魔导晶桩与 9 根破雪擎天透明蓝冰晶壁垒（x = 1.6..9.6, z = -1.9）
  const iceWallGroup = new THREE.Group();
  group.add(iceWallGroup);

  // 魔导核心晶桩控制台（位于 x = 4.8, z = -1.35，玩家在 x = 4.8, z = -0.5 触发）
  const pylonBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.56, 0.55, 6)), stoneFrostMat);
  pylonBase.position.set(4.8, 0.27, -1.35);
  const pylonCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.95,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const pylonCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.38, 0)), pylonCrystalMat);
  pylonCrystal.scale.set(0.75, 1.9, 0.75);
  pylonCrystal.position.set(4.8, 1.38, -1.35);
  const pylonRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.56, 0.04, 8, 24)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72 }))
  );
  pylonRing.position.set(4.8, 1.38, -1.35);
  pylonRing.rotation.x = Math.PI * 0.42;
  iceWallGroup.add(pylonBase, pylonCrystal, pylonRing);

  // 地面魔导符文阵投影面
  const runeFloorMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: runeTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const runeFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 3.2)), runeFloorMat);
  runeFloor.rotation.x = -Math.PI * 0.5;
  runeFloor.position.set(5.4, 0.04, -1.7);
  iceWallGroup.add(runeFloor);

  // 9 根晶莹透明蓝冰晶壁垒（初始隐藏于雪下，触发后波浪式破土擎天！）
  const iceWallMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa5f3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
    flatShading: true,
  }));
  const iceWallPillars = [];
  const pillarGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.54, 4.6, 6));
  pillarGeo.translate(0, 2.3, 0);
  for (let i = 0; i < 9; i++) {
    const frac = i / 8; // 0..1
    const px = 1.7 + frac * 7.6;
    const pz = -2.02 - Math.sin(frac * Math.PI) * 0.45;
    const targetH = 0.72 + Math.sin(frac * Math.PI) * 0.48 + (i % 2 === 0 ? 0.14 : -0.06);
    const pillar = new THREE.Mesh(pillarGeo, iceWallMat);
    pillar.position.set(px, -4.6, pz);
    pillar.rotation.set((rng() - 0.5) * 0.14, rng() * Math.PI, (frac - 0.5) * 0.16);
    pillar.scale.set(0.88 + (i % 3) * 0.12, targetH, 0.82);
    pillar.visible = false;
    iceWallGroup.add(pillar);

    // 底部破雪冰棱碎冠
    const collar = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.74, 0.82, 6)), sharpIceMat);
    collar.position.set(px, -0.8, pz + 0.15);
    collar.visible = false;
    iceWallGroup.add(collar);

    iceWallPillars.push({
      mesh: pillar,
      collar,
      targetY: -0.25,
      hiddenY: -5.2,
      delay: Math.abs(i - 4) * 0.085,
      progress: 0,
    });
  }

  // 贯穿九柱冰壁的流光极光符文冰幕 Shader
  const frostCurtainMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpen: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpen;
      varying vec2 vUv;
      void main() {
        if (uOpen < 0.01) discard;
        float scan = 0.5 + 0.5 * sin(vUv.y * 22.0 - uTime * 3.8 + sin(vUv.x * 16.0) * 1.4);
        float hex = 0.5 + 0.5 * cos(vUv.x * 42.0 + vUv.y * 18.0 - uTime * 2.1);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x)
                   * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        vec3 col = mix(vec3(0.18, 0.76, 0.98), vec3(0.55, 0.96, 0.88), scan * 0.65);
        float alpha = edge * (0.28 + scan * 0.34 + hex * 0.18) * uOpen * 0.78;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const frostCurtain = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.9, 3.6)), frostCurtainMat);
  frostCurtain.position.set(5.5, 1.85, -2.18);
  frostCurtain.visible = false;
  iceWallGroup.add(frostCurtain);

  const iceWallLight = new THREE.PointLight(0x38bdf8, 0, 18, 1.5);
  iceWallLight.position.set(5.4, 2.8, -0.8);
  iceWallGroup.add(iceWallLight);

  // 4.2 微交互 ③：雪中艾诺的雪花手帕与巡逻标记（位于西岸冻岩桥头角台 x = -2.75, z = 1.48，低矮不挡镜头）
  const hankyGroup = new THREE.Group();
  hankyGroup.position.set(-2.75, 0, 1.48);
  // 覆雪冰岩基石
  const hankyRock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.46, 0)), stoneFrostMat);
  hankyRock.scale.set(1.25, 0.62, 1.05);
  hankyRock.position.set(-0.2, 0.18, 0.05);
  // 巡逻木标桩 + 刻痕银光条
  const stakePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.075, 1.25, 6)), timberDarkMat);
  stakePost.position.set(0.14, 0.56, 0);
  stakePost.rotation.z = -0.14;
  const notchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.45,
  }));
  const notch = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.05, 0.12)), notchMat);
  notch.position.set(0.18, 0.85, 0);
  // 系在桩上的雪花素白手帕（高细分小布面，随风柔飘）
  const hankyGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.46, 6, 6));
  hankyGeo.translate(0.23, -0.16, 0);
  const hankyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: hankyTex,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.18,
    side: THREE.DoubleSide,
    roughness: 0.6,
  }));
  const hankyMesh = new THREE.Mesh(hankyGeo, hankyMat);
  hankyMesh.position.set(0.22, 1.02, 0.02);
  hankyMesh.rotation.y = 0.28;
  // 检视时绽放的柔和冰晶微光环 + 24 颗环绕升腾雪花微尘（InstancedMesh 复用 dummy）
  const hankyHaloMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const hankyHalo = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.82, 24)), hankyHaloMat);
  hankyHalo.rotation.x = -Math.PI * 0.5;
  hankyHalo.position.set(0.12, 0.08, 0);

  const hankyMoteCount = 24;
  const hankyMoteMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hankyMotes = new THREE.InstancedMesh(
    tracker.geo(new THREE.OctahedronGeometry(0.055, 0)),
    hankyMoteMat,
    hankyMoteCount
  );
  hankyMotes.visible = false;
  hankyGroup.add(hankyRock, stakePost, notch, hankyMesh, hankyHalo, hankyMotes);
  group.add(hankyGroup);

  // 贴地极北吹雪粉尘飘带系统（90 颗沿冻土战道低空横扫的雪雾粒子）
  const driftCount = 90;
  const driftPos = new Float32Array(driftCount * 3);
  const driftData = [];
  for (let i = 0; i < driftCount; i++) {
    const it = {
      x: (rng() - 0.5) * 42,
      y: 0.12 + rng() * 1.15,
      z: -3.2 + rng() * 6.0,
      spd: 4.5 + rng() * 5.2,
      phase: rng() * Math.PI * 2,
    };
    driftData.push(it);
    driftPos[i * 3] = it.x;
    driftPos[i * 3 + 1] = it.y;
    driftPos[i * 3 + 2] = it.z;
  }
  const driftGeo = tracker.geo(new THREE.BufferGeometry());
  driftGeo.setAttribute('position', new THREE.BufferAttribute(driftPos, 3));
  const driftMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xdbeafe,
    size: 0.52,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));
  const driftPoints = new THREE.Points(driftGeo, driftMat);
  group.add(driftPoints);

  // 4.3 微交互 ④：赫兰守军东侧冰崖古铜战角架 + 声波冲击光环 + 崖顶震落雪崩粉雪
  const hornStand = new THREE.Group();
  hornStand.position.set(11.4, 0, -2.05);
  // 原木号角叉架
  const hPostL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 2.15, 7)), timberDarkMat);
  hPostL.position.set(-0.55, 1.05, 0);
  const hPostR = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 2.15, 7)), timberDarkMat);
  hPostR.position.set(0.55, 1.05, 0);
  const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.14, 0.16)), timberDarkMat);
  hBar.position.set(0, 2.02, 0);
  hornStand.add(hPostL, hPostR, hBar);

  // 弯曲古铜冰纹守军战角（多节渐扩圆台组成牛角/巨号弧形）
  const hornPivot = new THREE.Group();
  hornPivot.position.set(0, 1.56, 0.14);
  const hornSegs = [
    [-0.48, 0.12, 0.04, 0.06, 0.34, 1.35],
    [-0.18, 0.04, 0.06, 0.10, 0.38, 1.52],
    [0.18, 0.02, 0.10, 0.16, 0.42, 1.65],
    [0.54, 0.10, 0.16, 0.28, 0.46, 1.85],
  ];
  for (const [hx, hy, r1, r2, hl, rz] of hornSegs) {
    const seg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r2, r1, hl, 10)), bronzeMat);
    seg.position.set(hx, hy, 0);
    seg.rotation.z = rz;
    hornPivot.add(seg);
  }
  const hornIceBand = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.18, 0.032, 8, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.1 }))
  );
  hornIceBand.position.set(0.36, 0.06, 0);
  hornIceBand.rotation.y = Math.PI * 0.5;
  hornPivot.add(hornIceBand);
  hornStand.add(hornPivot);
  group.add(hornStand);

  // 号角扩散的 3 道青白色声波冲击光环
  const sonicWaves = [];
  for (let i = 0; i < 3; i++) {
    const wMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xcffafe,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const wMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.65, 0.92, 32)), wMat);
    wMesh.position.set(11.4, 1.85, -1.6);
    wMesh.visible = false;
    group.add(wMesh);
    sonicWaves.push({ mesh: wMesh, mat: wMat, age: -1, delay: i * 0.28 });
  }

  // 崖顶震落雪崩粉雪粒子系统（160 颗细碎雪瀑，平时隐匿，吹号或强风暴时倾泻而下）
  const avalCount = 160;
  const avalPos = new Float32Array(avalCount * 3);
  const avalData = [];
  for (let i = 0; i < avalCount; i++) {
    const orig = cliffAvalancheOrigins[i % cliffAvalancheOrigins.length] || { x: 0, y: 16, z: -10 };
    const item = {
      ox: orig.x + (rng() - 0.5) * 4.5,
      oy: orig.y + (rng() - 0.5) * 2.5,
      oz: orig.z + (rng() - 0.5) * 2.0,
      x: orig.x,
      y: -20,
      z: orig.z,
      vx: (rng() - 0.5) * 2.2,
      vy: -(4.2 + rng() * 5.8),
      vz: 0.6 + rng() * 2.4,
      life: 0,
      maxLife: 2.2 + rng() * 1.8,
    };
    avalData.push(item);
    avalPos[i * 3] = item.x;
    avalPos[i * 3 + 1] = item.y;
    avalPos[i * 3 + 2] = item.z;
  }
  const avalGeo = tracker.geo(new THREE.BufferGeometry());
  avalGeo.setAttribute('position', new THREE.BufferAttribute(avalPos, 3));
  const avalMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xf0f9ff,
    size: 0.78,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  }));
  const avalPoints = new THREE.Points(avalGeo, avalMat);
  group.add(avalPoints);

  /* ==========================================================================
   * 出口锚点（严格调用 H.buildPortalsFromMeta）与 4 个微交互地面光环
   * ========================================================================== */
  const portalOverrides = {
    northwind_tavern: { x: -17.2, z: 0.6, spawnX: -15.2, spawnZ: 0.8, radius: 2.25, color: 0xffb36c },
    wind_god_altar: { x: 0.2, z: -2.0, spawnX: 0.2, spawnZ: -0.3, radius: 2.2, color: 0x38bdf8 },
    requiem_basin: { x: 17.2, z: 0.2, spawnX: 15.2, spawnZ: 0.5, radius: 2.25, color: 0x818cf8 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  // 默认出生点置于栈道西侧视野极佳处，一眼尽览冰隙铁桥、烽火、极光与艾诺！
  spawns.default = [-8.6, 0.9];

  // 互动运行时状态变量
  let beaconAlertLevel = 0; // 0 = 常规守军警戒火，1.0 = 点火报警狂燃高潮
  let beaconSurgeTimer = 0;
  let beaconTriggerCount = 0;

  let iceWallActive = false;
  let iceWallOpen = 0; // 0..1 平滑展开进度

  let hankyInspectGlow = 0;
  let hornEchoTimer = 0;
  let avalancheActive = 0;

  // 触发崖顶雪崩粉雪下落辅助函数
  function triggerAvalancheBurst() {
    avalancheActive = 1.0;
    for (let i = 0; i < avalCount; i++) {
      const d = avalData[i];
      d.x = d.ox;
      d.y = d.oy;
      d.z = d.oz;
      d.life = d.maxLife * (0.65 + rng() * 0.45);
    }
  }

  // 4 个微交互定义（全部坐标严格位于 walkBounds 内，脚下设地面光环）
  const interactMarkers = [];
  const interactSpecs = [
    {
      id: 'ignite_war_beacons',
      label: '前线烽火台点火报警',
      prompt: '按 [E] 倾倒火油 · 点燃前线双烽火台',
      x: -6.8,
      z: -0.8,
      radius: 2.35,
      color: 0xff7a2f,
      onInteract(actCtx) {
        beaconTriggerCount++;
        beaconAlertLevel = 1.0;
        beaconSurgeTimer = 18.0;
        actCtx.playSfx('fire');
        actCtx.playSfx('thunder');
        actCtx.triggerAtmospherePulse({ color: 0xff6b2b, intensity: 8.0, x: -6.8, y: 5.2, z: -1.6 });
        if (beaconTriggerCount === 1) {
          actCtx.notify(
            '火油倾入铸铁盆的刹那，两道四米高的炽金火柱轰然冲破暴雪！千仞蓝白冰川在冰与火的交替光潮中骤然苏醒——「赫兰防线，全员戒备！」',
            4600
          );
        } else {
          actCtx.notify(
            '再添一桶滚烫火油，双烽火台烈焰翻腾着直卷极光天幕，漫天火星雨化作温暖屏障驱散极北刺骨寒意！',
            4200
          );
        }
      },
    },
    {
      id: 'raise_aurora_icewall',
      label: '极光霜墙协防演练',
      prompt: '按 [E] 注入冰系魔力 · 展开/收拢极光霜墙',
      x: 4.8,
      z: -0.5,
      radius: 2.35,
      color: 0x38bdf8,
      onInteract(actCtx) {
        iceWallActive = !iceWallActive;
        if (iceWallActive) {
          actCtx.playSfx('crystal');
          actCtx.playSfx('magic');
          actCtx.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 7.0, x: 4.8, y: 3.6, z: -1.6 });
          actCtx.notify(
            '希尔维亚指尖冰光轻点晶桩——伴随清冽晶鸣，九根透明蓝冰晶壁垒破雪擎天而起，流光霜幕与高空极光同频共振！',
            4600
          );
        } else {
          actCtx.playSfx('crystal');
          actCtx.playSfx('wind');
          actCtx.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.2, x: 4.8, y: 2.4, z: -1.6 });
          actCtx.notify(
            '冰系魔力轻缓收回，九柱极光霜墙化作漫天银蓝晶雾沉回冻土之下，魔导晶桩重归静谧待命。',
            3800
          );
        }
      },
    },
    {
      id: 'inspect_aino_handkerchief',
      label: '检视雪中艾诺的雪花手帕与巡逻标记',
      prompt: '按 [E] 俯身检视雪中雪花手帕与巡逻标记',
      x: -1.8,
      z: 1.2,
      radius: 2.05,
      color: 0xbae6fd,
      onInteract(actCtx) {
        hankyInspectGlow = 1.0;
        actCtx.playSfx('chime');
        actCtx.playSfx('paper');
        actCtx.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.4, x: -1.8, y: 1.4, z: 1.2 });
        actCtx.notify(
          '标桩上系着一块绣着细密冰蓝雪花的素白手帕，木身刻着赫兰巡逻安全暗记——艾诺早已默默顶着暴雪在前方替你探明险路。',
          4600
        );
      },
    },
    {
      id: 'blow_hulan_horn',
      label: '吹响赫兰守军号角',
      prompt: '按 [E] 举起古铜冰纹战角 · 吹响赫兰号角',
      x: 11.4,
      z: -0.9,
      radius: 2.25,
      color: 0x67e8f9,
      onInteract(actCtx) {
        hornEchoTimer = 4.6;
        for (const sw of sonicWaves) {
          sw.age = -sw.delay;
          sw.mesh.visible = true;
        }
        triggerAvalancheBurst();
        actCtx.playSfx('organ');
        actCtx.playSfx('wind');
        actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.4, x: 11.4, y: 3.2, z: -1.5 });
        actCtx.notify(
          '苍凉浑厚的战角长鸣刺破极北风雪，三道青白声波回荡千仞冰崖！崖顶积雪扑簌震落如银瀑倾泻，四面赫兰战旗在疾风中猎猎狂舞！',
          4600
        );
      },
    },
  ];

  const interactables = interactSpecs.map((spec) => {
    const mk = H.createFloorMarker(tracker, { color: spec.color, radius: 0.65, isPortal: false });
    mk.group.position.set(spec.x, 0, spec.z);
    group.add(mk.group);
    interactMarkers.push(mk);
    return {
      id: spec.id,
      label: spec.label,
      prompt: spec.prompt,
      x: spec.x,
      z: spec.z,
      radius: spec.radius,
      onInteract: spec.onInteract,
    };
  });

  // NPC 艾诺前线彩蛋（位置严格落在 walkBounds 内，紧邻西侧哨塔安全哨位）
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺',
      x: -11.6,
      z: -0.6,
      height: 2.38,
      facing: 1,
      greeting: '风雪越来越急了，希尔维亚。别离烽火太远——前面的冰谷和风崖，可不是闹着玩的。',
    },
  ];

  /* ==========================================================================
   * 实时动态主循环 update(dt, elapsed, env)（零每帧垃圾分配 + 极值 dt 防护）
   * ========================================================================== */
  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.05);
    const wind = env.windStrength !== undefined ? env.windStrength : 0.85;
    const night = env.nightFactor || 0;
    const dusk = env.duskFactor || 0;
    const flash = env.lightningFlash || 0;

    // 1. 出口与微交互地面光环旋转脉动
    for (let i = 0; i < markers.length; i++) markers[i].update(elapsed);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed + i * 0.7);
    leftLamp.update(elapsed, env);

    // 2. 号角回声与暴风增益
    if (hornEchoTimer > 0) {
      hornEchoTimer = Math.max(0, hornEchoTimer - safeDt);
    }
    const hornGust = hornEchoTimer > 0 ? Math.sin(Math.min(1, hornEchoTimer / 4.6) * Math.PI) * 1.35 : 0;
    const effectiveWind = wind + hornGust;

    // 3. 悬空铁链吊桥随暴风与号角微微摇荡
    const bridgeSway = Math.sin(elapsed * (1.7 + effectiveWind * 1.1)) * (0.012 + effectiveWind * 0.022);
    bridgeDeckGroup.rotation.x = bridgeSway;
    bridgeDeckGroup.position.y = Math.sin(elapsed * 2.2) * (0.015 + effectiveWind * 0.018);
    for (let i = 0; i < bridgeChains.length; i++) {
      const bc = bridgeChains[i];
      bc.group.rotation.x = Math.sin(elapsed * (2.4 + effectiveWind * 1.5) + bc.phase) * (0.055 + effectiveWind * 0.09);
    }

    // 4. 冰隙地脉寒流 & 风崖疾风旋涡环
    chasmMat.uniforms.uTime.value = elapsed;
    chasmMat.uniforms.uPulse.value = Math.min(1.0, iceWallOpen * 0.85 + flash * 0.9 + 0.2);
    for (let i = 0; i < windVortexRings.length; i++) {
      const vr = windVortexRings[i];
      vr.rotation.z = elapsed * (1.2 + i * 0.45 + effectiveWind * 0.8);
      vr.position.y = 4.0 + i * 2.1 + Math.sin(elapsed * 1.6 + i) * 0.35;
    }
    steleRuneMat.emissiveIntensity = 1.1 + 0.55 * Math.sin(elapsed * 2.6) + flash * 1.4;
    requiemGlow.intensity = 1.5 + 0.5 * Math.sin(elapsed * 1.9) + night * 0.8;

    // 5. 创意亮点 ①：双烽火台烈焰报警与「冰火双色光潮」映照冰川断崖
    if (beaconSurgeTimer > 0) {
      beaconSurgeTimer = Math.max(0, beaconSurgeTimer - safeDt);
      if (beaconSurgeTimer <= 0) {
        // 渐回高警戒巡燃余晖（仍保持比初始略旺）
        beaconAlertLevel = 0.25;
      }
    }
    const targetSurge = beaconSurgeTimer > 0 ? 1.0 : beaconAlertLevel;
    // 平滑插值至当前火势（利用 beacons[0].flameMat.uniforms.uSurge 缓存状态）
    const curSurge = beacons[0].flameMat.uniforms.uSurge.value;
    const nextSurge = curSurge + (targetSurge - curSurge) * (1 - Math.exp(-safeDt * 4.5));

    // 冰川断崖材质在冰冷极光蓝与炽烈烽火橙之间呈现动态「冰火双色光潮」
    const fireTide = nextSurge * (0.55 + 0.45 * Math.sin(elapsed * 4.2));
    tmpColorA.setHex(0x0d3a68); // 寒冰冷青底辉
    tmpColorB.setHex(0xc2410c); // 烽火炽橙映崖
    cliffIceMat.emissive.copy(tmpColorA).lerp(tmpColorB, fireTide * 0.72);
    cliffIceMat.emissiveIntensity = 0.22 + night * 0.14 + nextSurge * 0.34 + flash * 0.55;

    for (let i = 0; i < beacons.length; i++) {
      const b = beacons[i];
      const flk = 0.88 + 0.18 * Math.sin(elapsed * 11.4 + i * 2.3) + 0.08 * Math.cos(elapsed * 19.2 + i);
      b.flameMat.uniforms.uTime.value = elapsed + i * 1.7;
      b.flameMat.uniforms.uSurge.value = nextSurge;
      const scaleY = (0.82 + nextSurge * 1.65) * flk;
      const scaleXZ = 0.86 + nextSurge * 0.62;
      b.flameGroup.scale.set(scaleXZ, scaleY, scaleXZ);
      b.coalMat.emissiveIntensity = (2.0 + nextSurge * 3.4) * flk;
      b.haloMat.opacity = Math.min(0.96, (0.52 + nextSurge * 0.42) * flk);
      const hScale = 3.8 + nextSurge * 4.2;
      b.halo.scale.set(hScale, hScale * (1.0 + nextSurge * 0.25), 1);
      b.heatShaft.setState(
        nextSurge > 0.4 ? 0xff7b29 : 0xffa04d,
        (0.08 + nextSurge * 0.28) * flk,
        elapsed
      );
      b.light.intensity = (3.8 + nextSurge * 7.8) * flk;
      b.cliffFireLight.intensity = (1.1 + nextSurge * 8.6 * (0.72 + 0.28 * Math.sin(elapsed * 5.2 + i * Math.PI))) * flk;
    }

    // 天然蓝冰晶簇随冰火光潮折射变辉
    for (let i = 0; i < crystalClusters.length; i++) {
      const cl = crystalClusters[i];
      const shimmer = 0.55 + 0.22 * Math.sin(elapsed * 2.1 + i * 0.9) + iceWallOpen * 0.45;
      tmpColorA.setHex(0x0284c7);
      tmpColorB.setHex(0xf97316);
      cl.mat.emissive.copy(tmpColorA).lerp(tmpColorB, nextSurge * (i % 2 === 0 ? 0.45 : 0.22));
      cl.mat.emissiveIntensity = shimmer + nextSurge * 0.35 + flash * 0.6;
    }

    // 烽火漫天火星雨更新
    const spArr = sparkGeo.attributes.position.array;
    const sparkSpeedMul = 1.0 + nextSurge * 1.9;
    sparkMat.size = 0.36 + nextSurge * 0.34;
    sparkMat.opacity = Math.min(1.0, 0.58 + nextSurge * 0.42);
    for (let i = 0; i < sparkCount; i++) {
      const m = sparkMeta[i];
      m.y += m.vy * sparkSpeedMul * safeDt;
      m.x += (m.vx - effectiveWind * (1.2 + nextSurge * 2.2) + Math.sin(elapsed * 3.5 + m.phase) * 0.8) * safeDt;
      m.z += Math.cos(elapsed * 2.8 + m.phase) * 0.45 * safeDt;
      const maxY = 7.2 + nextSurge * 9.5;
      if (m.y > maxY || m.x < -20 || m.x > 20) {
        const bp = beaconPositions[m.bIdx];
        m.x = bp.x + (Math.sin(elapsed * 7.1 + i) * 0.55);
        m.y = 2.65 + (i % 5) * 0.14;
        m.z = bp.z + (Math.cos(elapsed * 6.3 + i) * 0.55);
      }
      spArr[i * 3] = m.x;
      spArr[i * 3 + 1] = m.y;
      spArr[i * 3 + 2] = m.z;
    }
    sparkGeo.attributes.position.needsUpdate = true;

    // 6. 赫兰四面深蓝战旗暴风猎动
    for (let i = 0; i < bannerShaderMats.length; i++) {
      const bm = bannerShaderMats[i];
      bm.uniforms.uTime.value = elapsed;
      bm.uniforms.uWind.value = 0.55 + effectiveWind * 1.25;
      bm.uniforms.uFireGlow.value = nextSurge * 0.85;
    }

    // 7. 创意亮点 ②：九柱透明蓝冰晶壁垒与流光极光霜墙平滑破雪升降
    const targetWall = iceWallActive ? 1.0 : 0.0;
    iceWallOpen += (targetWall - iceWallOpen) * (1 - Math.exp(-safeDt * 3.8));
    if (Math.abs(targetWall - iceWallOpen) < 0.002) iceWallOpen = targetWall;

    pylonCrystal.rotation.y = elapsed * (1.2 + iceWallOpen * 2.4);
    pylonCrystal.position.y = 1.38 + Math.sin(elapsed * 2.8) * 0.1 + iceWallOpen * 0.25;
    pylonRing.rotation.z = elapsed * (1.6 + iceWallOpen * 3.0);
    pylonCrystalMat.emissiveIntensity = 0.85 + iceWallOpen * 1.85 + Math.sin(elapsed * 4.0) * 0.22;
    runeFloorMat.opacity = 0.14 + iceWallOpen * 0.62 + Math.sin(elapsed * 3.2) * 0.05;
    iceWallLight.intensity = iceWallOpen * (5.2 + Math.sin(elapsed * 4.5) * 0.6);

    for (let i = 0; i < iceWallPillars.length; i++) {
      const p = iceWallPillars[i];
      const goal = iceWallActive ? 1.0 : 0.0;
      const rate = iceWallActive ? 5.2 : 4.2;
      // 错峰波浪延迟
      const delayedGoal = iceWallActive
        ? Math.max(0, Math.min(1, (iceWallOpen - p.delay * 0.55) / Math.max(0.25, 1.0 - p.delay * 0.55)))
        : goal;
      p.progress += (delayedGoal - p.progress) * (1 - Math.exp(-safeDt * rate));
      const vis = p.progress > 0.015;
      p.mesh.visible = vis;
      p.collar.visible = vis;
      if (vis) {
        // 破土轻弹过冲效果
        const ease = 1 - Math.pow(1 - p.progress, 3);
        p.mesh.position.y = p.hiddenY + (p.targetY - p.hiddenY) * ease;
        p.collar.position.y = -0.65 + ease * 0.92;
        p.collar.scale.setScalar(0.4 + ease * 0.72);
      }
    }
    frostCurtain.visible = iceWallOpen > 0.03;
    frostCurtainMat.uniforms.uTime.value = elapsed;
    frostCurtainMat.uniforms.uOpen.value = iceWallOpen;

    // 8. 高空流动极光天幕（随昼夜、风暴闪电与极光霜墙共鸣脉动）
    const auroraTimeBoost = 0.42 + dusk * 0.48 + night * 0.65;
    for (let i = 0; i < auroraMats.length; i++) {
      const a = auroraMats[i];
      a.mat.uniforms.uTime.value = elapsed;
      a.mat.uniforms.uOpacity.value = a.baseOp * auroraTimeBoost;
      a.mat.uniforms.uResonance.value = iceWallOpen;
      a.mat.uniforms.uFlash.value = flash;
    }

    // 9. 微交互 ③：雪中艾诺雪花手帕迎风轻颤、检视柔光与 24 颗升腾雪花微尘
    hankyMesh.rotation.z = Math.sin(elapsed * (3.6 + effectiveWind * 2.5)) * (0.14 + effectiveWind * 0.14);
    hankyMesh.rotation.x = Math.cos(elapsed * 2.9) * 0.1;
    if (hankyInspectGlow > 0.005) {
      hankyInspectGlow = Math.max(0, hankyInspectGlow - safeDt * 0.24);
    }
    hankyMat.emissiveIntensity = 0.16 + hankyInspectGlow * 1.15;
    notchMat.emissiveIntensity = 0.42 + hankyInspectGlow * 1.6;
    hankyHaloMat.opacity = hankyInspectGlow * 0.68;
    hankyHalo.scale.setScalar(1.0 + (1.0 - hankyInspectGlow) * 0.65);
    hankyHalo.rotation.z = elapsed * 1.8;

    hankyMotes.visible = hankyInspectGlow > 0.02;
    if (hankyMotes.visible) {
      hankyMoteMat.opacity = hankyInspectGlow * 0.9;
      for (let i = 0; i < hankyMoteCount; i++) {
        const ang = (i / hankyMoteCount) * Math.PI * 2 + elapsed * (1.5 + (i % 3) * 0.35);
        const rad = 0.28 + (1.0 - hankyInspectGlow) * 0.65 + (i % 4) * 0.12;
        const hY = 0.35 + ((1.0 - hankyInspectGlow) * 1.75 + (i % 5) * 0.28) % 2.1;
        dummy.position.set(0.15 + Math.cos(ang) * rad, hY, Math.sin(ang) * rad);
        dummy.rotation.set(elapsed * 2.2 + i, elapsed * 1.7 + i, 0);
        dummy.scale.setScalar(0.55 + hankyInspectGlow * 0.75);
        dummy.updateMatrix();
        hankyMotes.setMatrixAt(i, dummy.matrix);
      }
      hankyMotes.instanceMatrix.needsUpdate = true;
    }

    // 贴地极北吹雪飘带粒子更新
    const dArr = driftGeo.attributes.position.array;
    const driftMul = 0.45 + effectiveWind * 1.25;
    driftMat.opacity = Math.min(0.62, 0.18 + effectiveWind * 0.26);
    for (let i = 0; i < driftCount; i++) {
      const dr = driftData[i];
      dr.x -= dr.spd * driftMul * safeDt;
      dr.y = 0.16 + Math.abs(Math.sin(elapsed * 2.1 + dr.phase)) * 0.85;
      if (dr.x < -21) dr.x = 21;
      dArr[i * 3] = dr.x;
      dArr[i * 3 + 1] = dr.y;
      dArr[i * 3 + 2] = dr.z + Math.sin(elapsed * 1.4 + dr.phase) * 0.35;
    }
    driftGeo.attributes.position.needsUpdate = true;

    // 10. 微交互 ④：古铜战角震颤、三道青白声波光环扩张与崖顶雪崩粉雪下落
    if (hornEchoTimer > 0) {
      const vib = Math.sin(elapsed * 38.0) * 0.045 * Math.min(1, hornEchoTimer / 2.0);
      hornPivot.rotation.z = vib;
    } else {
      hornPivot.rotation.z = Math.sin(elapsed * 1.5) * 0.015;
    }
    for (let i = 0; i < sonicWaves.length; i++) {
      const sw = sonicWaves[i];
      if (!sw.mesh.visible) continue;
      sw.age += safeDt;
      if (sw.age < 0) {
        sw.mat.opacity = 0;
        continue;
      }
      const dur = 1.65;
      const t = sw.age / dur;
      if (t >= 1.0) {
        sw.mesh.visible = false;
        sw.mat.opacity = 0;
      } else {
        const sc = 0.6 + t * 9.5;
        sw.mesh.scale.setScalar(sc);
        sw.mat.opacity = (1.0 - t) * (1.0 - t) * 0.78;
      }
    }

    // 崖顶震落雪崩粉雪更新
    if (avalancheActive > 0.01) {
      let alive = 0;
      const aArr = avalGeo.attributes.position.array;
      for (let i = 0; i < avalCount; i++) {
        const d = avalData[i];
        if (d.life > 0) {
          d.life -= safeDt;
          d.x += (d.vx - effectiveWind * 2.6) * safeDt;
          d.y += d.vy * safeDt;
          d.z += d.vz * safeDt;
          if (d.y < 0.05) d.life = 0;
          else alive++;
        } else {
          d.y = -25;
        }
        aArr[i * 3] = d.x;
        aArr[i * 3 + 1] = d.y;
        aArr[i * 3 + 2] = d.z;
      }
      avalGeo.attributes.position.needsUpdate = true;
      avalancheActive = alive > 0 ? Math.min(1.0, avalancheActive) : Math.max(0, avalancheActive - safeDt * 1.6);
      avalMat.opacity = Math.min(0.88, (alive / avalCount) * 1.45);
    } else {
      avalMat.opacity = 0;
    }
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["ice_canyon"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
