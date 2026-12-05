(function(global){
'use strict';
/**
 * nursery.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景 #1：公爵府 · 育婴室
 * 区域：维斯特利亚公爵府 · 生活西翼（雪瓷柔白 + 奶油香槟金 + 柔粉云蓝）
 *
 * 5 阶段打磨：精制 · 再精细化 · 高质量化 · 创意化 · 检查
 */

const SCENE_META = {
  id: 'nursery',
  walkBounds: { minX: -14, maxX: 14, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.5, dist: 13.6, fov: 36, lookY: 2.0, minX: -8.5, maxX: 8.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '黄铜星月音乐盒3D星轨旋转与音符光粒',
    '魔力初感·半空漂浮七彩水珠折射光斑',
  ],
};

/* ============================================================================
 * 程序化精细 Canvas 纹理生成器（全部由 tracker.tex 托管，零外部依赖）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function registerCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 1. 中央超大星云金月圆形绒毯纹理 */
function createNebulaRugTexture(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  // 柔软奶油象牙与云蓝星云径向底色
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 246);
  bg.addColorStop(0, '#eef5ff');
  bg.addColorStop(0.38, '#d9e8fb');
  bg.addColorStop(0.7, '#ece6f6');
  bg.addColorStop(0.88, '#f8efe2');
  bg.addColorStop(1, '#e8d5b7');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  // 星云柔雾光晕斑块
  const clouds = [
    [195, 190, 95, 'rgba(147,197,253,0.34)'],
    [325, 220, 88, 'rgba(249,168,212,0.26)'],
    [250, 315, 100, 'rgba(196,181,253,0.28)'],
    [265, 170, 74, 'rgba(253,230,138,0.24)'],
  ];
  for (const [x, y, r, col] of clouds) {
    const cg = ctx.createRadialGradient(x, y, 4, x, y, r);
    cg.addColorStop(0, col);
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 外圈蕾丝荷叶金纹圆环
  ctx.strokeStyle = '#d9b566';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#f5e4bc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 214, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const x = cx + Math.cos(a) * 223;
    const y = cy + Math.sin(a) * 223;
    ctx.fillStyle = i % 2 === 0 ? '#e6c373' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, i % 2 === 0 ? 4.2 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 星轨椭圆虚线与中央弯月
  ctx.save();
  ctx.strokeStyle = 'rgba(216,177,92,0.72)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, 152, 118, 0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, 146, 108, -0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 中央香槟金弯月
  ctx.save();
  ctx.fillStyle = '#e5be63';
  ctx.beginPath();
  ctx.arc(cx - 10, cy, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5effd';
  ctx.beginPath();
  ctx.arc(cx + 12, cy - 10, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 散落烫金四角星与圆点星尘
  const drawStar4 = (sx, sy, r, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.quadraticCurveTo(sx + r * 0.22, sy - r * 0.22, sx + r, sy);
    ctx.quadraticCurveTo(sx + r * 0.22, sy + r * 0.22, sx, sy + r);
    ctx.quadraticCurveTo(sx - r * 0.22, sy + r * 0.22, sx - r, sy);
    ctx.quadraticCurveTo(sx - r * 0.22, sy - r * 0.22, sx, sy - r);
    ctx.closePath();
    ctx.fill();
  };
  const stars = [
    [cx + 42, cy - 28, 18, '#f6d375'],
    [cx - 95, cy - 68, 14, '#f3ca6b'],
    [cx + 112, cy + 56, 15, '#e8be60'],
    [cx - 88, cy + 92, 12, '#ffffff'],
    [cx + 84, cy - 104, 11, '#ffffff'],
    [cx - 20, cy + 132, 13, '#f6d375'],
  ];
  for (const [sx, sy, r, col] of stars) drawStar4(sx, sy, r, col);

  return registerCanvasTex(THREE, tracker, c);
}

/** 2. 烫金门牌木匾纹理 */
function createPlaqueTexture(THREE, tracker, title, sub, accentHex) {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 160);
  g.addColorStop(0, '#fdfbf6');
  g.addColorStop(1, '#ede3cf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = '#d4af57';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 472, 120);

  ctx.fillStyle = '#3b2e23';
  ctx.font = 'bold 42px Georgia, "Microsoft YaHei", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 68);

  ctx.fillStyle = '#8b6f47';
  ctx.font = '22px Georgia, serif';
  ctx.fillText(sub, 256, 116);

  return registerCanvasTex(THREE, tracker, c);
}

/** 3. 索菲亚夫人的育儿手札摊开书页纹理 */
function createJournalPageTexture(THREE, tracker) {
  const c = makeCanvas(512, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fcf6e8';
  ctx.fillRect(0, 0, 512, 320);

  // 中缝折痕阴影
  const fold = ctx.createLinearGradient(236, 0, 276, 0);
  fold.addColorStop(0, 'rgba(130,100,60,0)');
  fold.addColorStop(0.5, 'rgba(110,80,45,0.28)');
  fold.addColorStop(1, 'rgba(130,100,60,0)');
  ctx.fillStyle = fold;
  ctx.fillRect(236, 0, 40, 320);

  // 烫金内边框
  ctx.strokeStyle = '#d8b464';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, 224, 288);
  ctx.strokeRect(272, 16, 224, 288);

  // 左页手写横线与温馨标题
  ctx.fillStyle = '#6f5236';
  ctx.font = 'italic bold 20px Georgia, serif';
  ctx.fillText('Sylvia · Diary', 46, 56);
  ctx.strokeStyle = 'rgba(120,90,62,0.38)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 84 + i * 22;
    ctx.beginPath();
    ctx.moveTo(34, y);
    ctx.lineTo(222 - (i % 3) * 18, y);
    ctx.stroke();
  }

  // 右页淡彩插画：弯月、小水珠与三颗星
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(384, 134, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(373, 123, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d9b566';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(384, 134, 52, 0.2, Math.PI * 1.65);
  ctx.stroke();

  ctx.fillStyle = '#7c5d3f';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(298, 206 + i * 18, 172 - (i % 2) * 28, 3);
  }
  return registerCanvasTex(THREE, tracker, c);
}

/** 4. 家族温馨星月蔷薇挂画纹理 */
function createFamilyCrestPaintingTexture(THREE, tracker) {
  const c = makeCanvas(384, 480);
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, 480);
  bg.addColorStop(0, '#dbeafe');
  bg.addColorStop(0.55, '#eff6ff');
  bg.addColorStop(1, '#fce7f3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 480);

  // 柔和花环背景
  ctx.strokeStyle = '#d8b462';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(192, 240, 146, 186, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 新月摇篮剪影
  ctx.fillStyle = '#f3d281';
  ctx.beginPath();
  ctx.arc(192, 232, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eaf2fe';
  ctx.beginPath();
  ctx.arc(218, 214, 62, 0, Math.PI * 2);
  ctx.fill();

  // 三颗守护星（贝蒂 · 爱丽丝 · 希尔维亚）
  const starPts = [
    [138, 134, 16, '#fbbf24'],
    [248, 128, 14, '#f472b6'],
    [194, 336, 19, '#60a5fa'],
  ];
  for (const [x, y, r, col] of starPts) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.35, y - r * 0.35);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + r * 0.35, y + r * 0.35);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.35, y + r * 0.35);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - r * 0.35, y - r * 0.35);
    ctx.closePath();
    ctx.fill();
  }

  // 底部花枝
  ctx.strokeStyle = '#86efac';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(192, 248, 118, Math.PI * 0.25, Math.PI * 0.75);
  ctx.stroke();

  return registerCanvasTex(THREE, tracker, c);
}

/** 5. 彩色字母童趣积木贴图 */
function createToyBlockTexture(THREE, tracker, letter, bgHex, borderHex) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 112, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 68);
  return registerCanvasTex(THREE, tracker, c);
}

/** 6. 金色音符/星芒精灵贴图（用于音乐盒螺旋升腾光粒） */
function createNoteSpriteTexture(THREE, tracker) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  const glow = ctx.createRadialGradient(64, 64, 4, 64, 64, 58);
  glow.addColorStop(0, 'rgba(255,250,210,0.95)');
  glow.addColorStop(0.45, 'rgba(253,224,130,0.45)');
  glow.addColorStop(1, 'rgba(253,224,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);

  // 八分音符剪影
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.ellipse(50, 86, 15, 11, -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(61, 30, 7, 56);
  ctx.beginPath();
  ctx.moveTo(64, 30);
  ctx.quadraticCurveTo(96, 36, 94, 60);
  ctx.quadraticCurveTo(82, 47, 64, 47);
  ctx.closePath();
  ctx.fill();

  return registerCanvasTex(THREE, tracker, c);
}

/** 7. 柔和爱心星点贴图（用于大白兔开心粒子与风铃星尘） */
function createHeartStarTexture(THREE, tracker) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 58);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(253,210,230,0.62)');
  g.addColorStop(1, 'rgba(253,210,230,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#fff5fa';
  ctx.beginPath();
  ctx.moveTo(64, 22);
  ctx.quadraticCurveTo(72, 56, 106, 64);
  ctx.quadraticCurveTo(72, 72, 64, 106);
  ctx.quadraticCurveTo(56, 72, 22, 64);
  ctx.quadraticCurveTo(56, 56, 64, 22);
  ctx.closePath();
  ctx.fill();
  return registerCanvasTex(THREE, tracker, c);
}

/* ============================================================================
 * 主场景构建器
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const animatedMarkers = [];
  const wallLights = [];

  // 通用材质调色板（维斯特利亚公爵府 · 生活西翼统一视觉语言）
  const matPorcelain = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f7fc,
    roughness: 0.42,
    metalness: 0.05,
  }));
  const matCream = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8f1e5,
    roughness: 0.56,
    metalness: 0.04,
  }));
  const matGold = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.82,
  }));
  const matSoftGold = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca2,
    roughness: 0.36,
    metalness: 0.68,
  }));
  const matPaleOak = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcc5a4,
    roughness: 0.58,
    metalness: 0.04,
  }));
  const matCloudBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb9d6f6,
    roughness: 0.64,
    metalness: 0.04,
  }));
  const matBlushPink = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6d5e0,
    roughness: 0.72,
    metalness: 0.02,
  }));
  const matVelvetBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x99bce8,
    roughness: 0.78,
    metalness: 0.03,
  }));
  const matBrass = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd7ab4c,
    roughness: 0.24,
    metalness: 0.88,
  }));

  // ==========================================================================
  // 阶段 1（精制）：封闭完整建筑空间、地板、星云圆毯、锦缎墙体、藻井天花板
  // ==========================================================================

  // 1.1 淡橡木拼花地板（克隆共享纹理安全设 repeat）
  const floorTex = worldTex.woodPlanks('pale').map.clone();
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(9, 4.5);
  floorTex.needsUpdate = true;
  tracker.tex(floorTex);

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfaf2e6,
    map: floorTex,
    roughness: 0.46,
    metalness: 0.05,
  }));
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(31.6, 12.6)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.8);
  floor.receiveShadow = true;
  group.add(floor);

  // 1.2 中央超大柔软星云圆形地毯 + 48 簇立体流苏边
  const rugTex = createNebulaRugTexture(THREE, tracker);
  const rugMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: rugTex,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const rugDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.25, 4.3, 0.036, 48)), rugMat);
  rugDisc.position.set(0.6, 0.018, -0.75);
  rugDisc.receiveShadow = true;
  group.add(rugDisc);

  const fringeGeo = tracker.geo(new THREE.BoxGeometry(0.06, 0.014, 0.24));
  const fringeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5e5c4, roughness: 0.9 }));
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const f = new THREE.Mesh(fringeGeo, fringeMat);
    f.position.set(0.6 + Math.cos(a) * 4.38, 0.012, -0.75 + Math.sin(a) * 4.38);
    f.rotation.y = -a + Math.PI * 0.5;
    group.add(f);
  }

  // 两侧功能区辅毯（左：粉金椭圆绒毯；右：奶油菱格游戏垫）
  const leftRug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.15, 2.2, 0.026, 32)), matBlushPink);
  leftRug.scale.set(1.25, 1, 0.88);
  leftRug.position.set(-6.9, 0.013, -2.55);
  leftRug.receiveShadow = true;
  group.add(leftRug);

  const rightMatPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.5, 0.032, 3.1)), matCream);
  rightMatPad.position.set(8.2, 0.016, -2.35);
  rightMatPad.receiveShadow = true;
  const rightMatTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.64, 0.02, 3.24)), matCloudBlue);
  rightMatTrim.position.set(8.2, 0.01, -2.35);
  group.add(rightMatPad, rightMatTrim);

  // 1.3 淡云蓝雪瓷锦缎壁纸墙体（精准为 x=-5.4 与 x=+5.4 两扇大拱窗留出真实窗洞）
  const damaskBase = worldTex.damaskWallpaper('#edf3fb', '#cfdcf0');
  const makeWallMat = (rx, ry) => {
    const t = damaskBase.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    tracker.tex(t);
    return tracker.mat(new THREE.MeshStandardMaterial({
      map: t,
      roughness: 0.7,
      metalness: 0.03,
    }));
  };

  const wallH = 7.4;
  const wallZ = -5.2;
  // 后墙三段实墙 + 窗上过梁 + 窗下壁段（窗台精准落在护墙板描金腰线 y=1.56 处）
  const backSegs = [
    { x: -11.1, w: 7.6, y: wallH * 0.5, h: wallH, rx: 3.2, ry: 2.8 },
    { x: 0, w: 7.2, y: wallH * 0.5, h: wallH, rx: 3.0, ry: 2.8 },
    { x: 11.1, w: 7.6, y: wallH * 0.5, h: wallH, rx: 3.2, ry: 2.8 },
    // 左窗上下
    { x: -5.4, w: 3.6, y: 0.78, h: 1.56, rx: 1.5, ry: 0.6 },
    { x: -5.4, w: 3.6, y: 6.96, h: 0.88, rx: 1.5, ry: 0.35 },
    // 右窗上下
    { x: 5.4, w: 3.6, y: 0.78, h: 1.56, rx: 1.5, ry: 0.6 },
    { x: 5.4, w: 3.6, y: 6.96, h: 0.88, rx: 1.5, ry: 0.35 },
  ];
  for (const s of backSegs) {
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(s.w, s.h, 0.36)), makeWallMat(s.rx, s.ry));
    m.position.set(s.x, s.y, wallZ);
    m.receiveShadow = true;
    group.add(m);
  }

  // 拱窗上方左右两肩真实弧形挖空封板（ShapeGeometry，彻底消除圆拱外角方洞漏光）
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-1.82, 0);
  spandrelShape.lineTo(-1.82, 1.92);
  spandrelShape.lineTo(1.82, 1.92);
  spandrelShape.lineTo(1.82, 0);
  spandrelShape.absarc(0, 0, 1.82, 0, Math.PI, false);
  spandrelShape.closePath();
  const spandrelGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShape, { depth: 0.36, bevelEnabled: false }));
  spandrelGeo.translate(0, 0, -0.18);
  const spandrelMat = makeWallMat(1.5, 0.8);
  for (const wx of [-5.4, 5.4]) {
    const spMesh = new THREE.Mesh(spandrelGeo, spandrelMat);
    spMesh.position.set(wx, 4.62, wallZ);
    group.add(spMesh);
  }

  // 左右侧墙（完全封闭，深度覆盖 z = -5.4 到 z = 6.8）
  const sideWallMat = makeWallMat(4.8, 2.8);
  const leftWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, wallH, 12.6)), sideWallMat);
  leftWall.position.set(-14.85, wallH * 0.5, 0.9);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, wallH, 12.6)), sideWallMat);
  rightWall.position.set(14.85, wallH * 0.5, 0.9);
  rightWall.receiveShadow = true;
  group.add(leftWall, rightWall);

  // 1.4 象牙白护墙板（Wainscoting）、踢脚线、描金腰线、镀金顶角冠线与壁柱
  const addWainscotStrip = (x, z, len, rotY) => {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 1.52, 0.08)), matPorcelain);
    panel.position.y = 0.76;
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.22, 0.14)), matCream);
    base.position.y = 0.11;
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.11, 0.15)), matPorcelain);
    rail.position.y = 1.56;
    const goldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.036, 0.165)), matGold);
    goldTrim.position.y = 1.50;
    g.add(panel, base, rail, goldTrim);

    // 凸起雕花护墙板框格
    const segCount = Math.max(2, Math.round(len / 1.55));
    const sw = len / segCount;
    const frameGeo = tracker.geo(new THREE.BoxGeometry(sw * 0.74, 0.92, 0.04));
    for (let i = 0; i < segCount; i++) {
      const fx = -len * 0.5 + (i + 0.5) * sw;
      const fr = new THREE.Mesh(frameGeo, matCream);
      fr.position.set(fx, 0.84, 0.045);
      g.add(fr);
    }

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    group.add(g);
  };

  // 后墙连续护墙板 + 东西侧墙分段护墙板（精准避开 z=0.4 处的西门与东门，杜绝穿插）
  addWainscotStrip(0, -4.98, 29.4, 0);
  addWainscotStrip(-14.6, -3.14, 4.12, Math.PI * 0.5);
  addWainscotStrip(-14.6, 4.44, 5.12, Math.PI * 0.5);
  addWainscotStrip(14.6, -3.14, 4.12, -Math.PI * 0.5);
  addWainscotStrip(14.6, 4.44, 5.12, -Math.PI * 0.5);

  // 镀金顶角冠线（三面环绕）
  const addCrown = (x, z, len, rotY) => {
    const cg = new THREE.Group();
    const c1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.28, 0.28)), matPorcelain);
    c1.position.y = 7.36;
    const c2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.08, 0.34)), matGold);
    c2.position.y = 7.21;
    const c3 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.12, 0.22)), matCream);
    c3.position.y = 7.09;
    cg.add(c1, c2, c3);
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    group.add(cg);
  };
  addCrown(0, -4.98, 29.6, 0);
  addCrown(-14.6, 0.9, 12.4, Math.PI * 0.5);
  addCrown(14.6, 0.9, 12.4, -Math.PI * 0.5);

  // 后墙雪瓷凹槽壁柱（装饰在窗旁与角落）
  const pilasterXs = [-14.2, -7.55, -3.25, 3.25, 7.55, 14.2];
  const pilGeo = tracker.geo(new THREE.BoxGeometry(0.44, 7.2, 0.26));
  const capGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.24, 0.38));
  for (const px of pilasterXs) {
    const pil = new THREE.Mesh(pilGeo, matPorcelain);
    pil.position.set(px, 3.6, -4.96);
    const cap = new THREE.Mesh(capGeo, matGold);
    cap.position.set(px, 7.08, -4.93);
    const foot = new THREE.Mesh(capGeo, matCream);
    foot.position.set(px, 0.14, -4.93);
    group.add(pil, cap, foot);
  }

  // 1.5 弧形雪瓷藻井天花板与镀金拱肋
  const ceilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7f9fd,
    roughness: 0.62,
    metalness: 0.04,
  }));
  const ceilMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(31.2, 13.4)), ceilMat);
  ceilMesh.rotation.x = Math.PI * 0.5;
  ceilMesh.position.set(0, 7.62, 0.8);
  group.add(ceilMesh);

  // 横向弧形拱肋与藻井格框
  const ribGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.26, 12.6));
  const ribGoldGeo = tracker.geo(new THREE.BoxGeometry(0.1, 0.05, 12.6));
  for (const rx of [-10.8, -5.4, 0, 5.4, 10.8]) {
    const rib = new THREE.Mesh(ribGeo, matPorcelain);
    rib.position.set(rx, 7.5, 0.8);
    const rg = new THREE.Mesh(ribGoldGeo, matGold);
    rg.position.set(rx, 7.36, 0.8);
    group.add(rib, rg);
  }
  const longRibGeo = tracker.geo(new THREE.BoxGeometry(29.8, 0.22, 0.28));
  for (const rz of [-3.4, 0.6, 4.4]) {
    const lr = new THREE.Mesh(longRibGeo, matPorcelain);
    lr.position.set(0, 7.52, rz);
    group.add(lr);
  }

  // 中央天花板浮雕蔷薇盘 + 主枝形吊灯 + 两侧辅吊灯
  const rosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.05, 1.25, 0.12, 24)), matPorcelain);
  rosette.position.set(0, 7.55, -0.8);
  const rosetteRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.05, 10, 28)), matGold);
  rosetteRim.rotation.x = Math.PI * 0.5;
  rosetteRim.position.set(0, 7.49, -0.8);
  group.add(rosette, rosetteRim);

  const mainChandelier = H.createChandelier(tracker, { radius: 1.28, candles: 8, withLight: true });
  mainChandelier.group.position.set(0, 5.42, -0.8);
  group.add(mainChandelier.group);

  const sideChandeliers = [-8.6, 8.6].map((cx) => {
    const ch = H.createChandelier(tracker, { radius: 0.76, candles: 5, withLight: false });
    ch.group.position.set(cx, 5.72, -0.6);
    group.add(ch.group);
    return ch;
  });

  // ==========================================================================
  // 1.6 双扇暖阳大拱窗 + 窗外维斯特利亚花园雪松晨光景箱 + 体积晨光束
  // ==========================================================================

  // 窗外景箱实时昼夜动态天幕 Shader
  const extSkyMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTopCol: { value: new THREE.Color(0x6aa8ec) },
      uMidCol: { value: new THREE.Color(0xcde6fb) },
      uHorCol: { value: new THREE.Color(0xfff1dc) },
      uNight: { value: 0.0 },
      uFlash: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopCol;
      uniform vec3 uMidCol;
      uniform vec3 uHorCol;
      uniform float uNight;
      uniform float uFlash;
      uniform float uTime;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      void main() {
        vec3 col = mix(uHorCol, uMidCol, smoothstep(0.05, 0.52, vUv.y));
        col = mix(col, uTopCol, smoothstep(0.45, 0.96, vUv.y));
        // 柔和飘移云带
        float cloud = sin(vUv.x * 9.0 + uTime * 0.16) * cos(vUv.y * 12.0 - uTime * 0.08);
        col += vec3(0.95, 0.92, 0.88) * smoothstep(0.42, 0.88, cloud) * (1.0 - uNight * 0.72) * 0.14;
        // 夜晚繁星与月晕
        if (uNight > 0.08) {
          vec2 cell = floor(vUv * vec2(44.0, 26.0));
          float h = hash(cell);
          if (h > 0.955 && vUv.y > 0.35) {
            vec2 f = fract(vUv * vec2(44.0, 26.0)) - 0.5;
            float d = length(f);
            float tw = 0.65 + 0.35 * sin(uTime * 3.0 + h * 90.0);
            col += vec3(0.92, 0.96, 1.0) * smoothstep(0.18, 0.02, d) * tw * uNight;
          }
          float moonD = length((vUv - vec2(0.74, 0.72)) * vec2(1.6, 1.0));
          col += vec3(0.88, 0.94, 1.0) * exp(-moonD * moonD * 22.0) * uNight * 0.55;
        }
        col += vec3(0.78, 0.88, 1.0) * uFlash * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));

  const extBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36, 12)), extSkyMat);
  extBack.position.set(0, 4.6, -11.4);
  group.add(extBack);

  // 窗外花园草坡、白石低栏与摇曳雪松
  const extMeadowMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7cb57e, roughness: 0.9 }));
  const extMeadow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36, 7.6)), extMeadowMat);
  extMeadow.rotation.x = -Math.PI * 0.5;
  extMeadow.position.set(0, 0.6, -8.2);
  group.add(extMeadow);

  const extFence = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32, 0.65, 0.22)), matPorcelain);
  extFence.position.set(0, 1.0, -7.2);
  group.add(extFence);

  const extTrees = [];
  const treeSpecs = [
    [-10.4, -9.0, 'snowPine', 0.82, 7],
    [-7.1, -8.4, 'snowPine', 0.85, 1],
    [-4.3, -9.2, 'cherry', 0.72, 2],
    [-1.4, -9.5, 'snowPine', 0.78, 3],
    [3.8, -9.1, 'cherry', 0.74, 4],
    [6.6, -8.5, 'snowPine', 0.86, 5],
    [8.4, -9.6, 'birch', 0.7, 6],
    [10.8, -8.8, 'snowPine', 0.8, 8],
  ];
  for (const [tx, tz, style, sc, seed] of treeSpecs) {
    const tr = H.createStylizedTree(tracker, { style, scale: sc, seed });
    tr.group.position.set(tx, 0.55, tz);
    group.add(tr.group);
    extTrees.push(tr);
  }

  // 双扇大拱窗框、窗棂、飘纱帘幔、窗台盆花与体积光柱
  const shafts = [];
  const curtainSheers = [];
  const windowGlassMats = [];

  const sheerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const drapeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8effa,
    roughness: 0.78,
    metalness: 0.02,
  }));

  for (const wx of [-5.4, 5.4]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 3.74, -5.06);

    // 淡透玻窗玻璃（矩形窗身 + 上半圆拱玻片，严丝合缝）
    const wGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f3ff,
      emissive: 0xffe8bd,
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.06,
      transparent: true,
      opacity: 0.22,
    }));
    windowGlassMats.push(wGlassMat);
    const paneShape = new THREE.Shape();
    paneShape.moveTo(-1.76, -2.18);
    paneShape.lineTo(1.76, -2.18);
    paneShape.lineTo(1.76, 0.88);
    paneShape.absarc(0, 0.88, 1.76, 0, Math.PI, false);
    paneShape.closePath();
    const pane = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(paneShape, 24)), wGlassMat);
    pane.position.z = -0.1;
    wg.add(pane);

    // 雕花雪瓷拱窗左右边框、厚窗台、半圆石拱与拱顶锁石（拱心 y=0.88 => 世界 y=4.62 对齐墙体拱洞）
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, 3.16, 0.42));
    const jL = new THREE.Mesh(jambGeo, matPorcelain);
    jL.position.set(-1.82, -0.64, 0.05);
    const jR = new THREE.Mesh(jambGeo, matPorcelain);
    jR.position.set(1.82, -0.64, 0.05);
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.18, 0.2, 0.58)), matPorcelain);
    sill.position.set(0, -2.14, 0.16);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.06, 0.045, 0.6)), matGold);
    sillGold.position.set(0, -2.02, 0.17);
    const archTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.82, 0.17, 10, 28, Math.PI)), matPorcelain);
    archTop.position.set(0, 0.88, 0.08);
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.66, 0.04, 8, 28, Math.PI)), matGold);
    archTrim.position.set(0, 0.88, 0.16);
    const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.36, 0.26)), matGold);
    keystone.position.set(0, 2.72, 0.14);
    wg.add(jL, jR, sill, sillGold, archTop, archTrim, keystone);

    // 窗棂格条（竖条 + 双横条 + 拱内放射扇形细棂）
    const vMull = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 4.78, 0.12)), matPorcelain);
    vMull.position.y = 0.22;
    const hMull1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.56, 0.07, 0.12)), matPorcelain);
    hMull1.position.y = -0.68;
    const hMull2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.56, 0.07, 0.12)), matPorcelain);
    hMull2.position.y = 0.88;
    wg.add(vMull, hMull1, hMull2);
    for (const ang of [Math.PI * 0.25, Math.PI * 0.75]) {
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.05, 0.1)), matPorcelain);
      spoke.position.set(Math.cos(ang) * 0.87, 0.88 + Math.sin(ang) * 0.87, 0);
      spoke.rotation.z = ang;
      wg.add(spoke);
    }

    // 镀金窗帘杆与左右垂褶纱幔 + 香槟金束带
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 4.5, 10)), matGold);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(0, 2.38, 0.32);
    wg.add(rod);
    for (const sx of [-2.3, 2.3]) {
      const fin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 10, 10)), matGold);
      fin.position.set(sx, 2.38, 0.32);
      wg.add(fin);
    }

    for (const side of [-1, 1]) {
      // 主布帘（上宽下弧形束起）
      const drapeTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.14, 2.35, 10)), drapeMat);
      drapeTop.position.set(side * 1.72, 1.18, 0.28);
      drapeTop.rotation.z = side * 0.09;
      const drapeBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.36, 2.35, 10)), drapeMat);
      drapeBot.position.set(side * 1.82, -1.06, 0.28);
      drapeBot.rotation.z = -side * 0.06;
      const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.036, 8, 16)), matGold);
      tie.rotation.x = Math.PI * 0.5;
      tie.position.set(side * 1.82, 0.02, 0.29);
      wg.add(drapeTop, drapeBot, tie);

      // 飘动半透白蕾丝窗纱
      const sheer = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.12, 4.2, 6, 10)), sheerMat);
      sheer.position.set(side * 1.16, 0.08, 0.18);
      wg.add(sheer);
      curtainSheers.push({ mesh: sheer, side, phase: wx * 0.7 + side });
    }

    // 窗台陶瓷花盆与柔粉/云蓝绣球花簇
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.16, 0.26, 12)), matCream);
    pot.position.set(wx < 0 ? 1.15 : -1.15, -1.94, 0.22);
    const leafCol = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6ca97b, roughness: 0.75 }));
    const foliage = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.26, 1)), leafCol);
    foliage.position.set(pot.position.x, -1.7, 0.22);
    const flowerMat = wx < 0 ? matBlushPink : matCloudBlue;
    for (let k = 0; k < 4; k++) {
      const fl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.1, 8, 8)), flowerMat);
      fl.position.set(
        pot.position.x + Math.cos(k * 1.6) * 0.14,
        -1.56 + (k % 2) * 0.07,
        0.22 + Math.sin(k * 1.6) * 0.12
      );
      wg.add(fl);
    }
    wg.add(pot, foliage);

    // 体积丁达尔暖阳斜光束（由两扇大拱窗斜射室内）
    const shaft = H.createVolumetricShaft(tracker, {
      topR: 1.18,
      botR: 2.75,
      height: 11.2,
      color: 0xfff0cc,
      opacity: 0.22,
    });
    shaft.mesh.position.set(wx < 0 ? 0.85 : -0.65, -1.35, 3.35);
    shaft.mesh.rotation.set(0.56, 0, wx < 0 ? -0.18 : 0.14);
    wg.add(shaft.mesh);
    shafts.push(shaft);

    group.add(wg);
  }

  // ==========================================================================
  // 1.7 严格对齐出口的 3D 雕花门扉、拱框与门牌（parlor / hallway）
  // ==========================================================================

  // 西侧出口（x = -14.58, z = 0.4）：奶油金暖廊圆拱门（通往起居室）
  const buildWestPortalDoor = () => {
    const dg = new THREE.Group();
    dg.position.set(-14.56, 0, 0.4);
    dg.rotation.y = Math.PI * 0.5;

    // 拱门柱与圆拱冠
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.32, 3.65, 0.34));
    const jL = new THREE.Mesh(jambGeo, matCream);
    jL.position.set(-1.32, 1.82, 0.05);
    const jR = new THREE.Mesh(jambGeo, matCream);
    jR.position.set(1.32, 1.82, 0.05);
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.32, 0.18, 10, 24, Math.PI)), matCream);
    arch.position.set(0, 3.62, 0.06);
    const archGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.16, 0.045, 8, 24, Math.PI)), matGold);
    archGold.position.set(0, 3.62, 0.14);
    const crest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), matGold);
    crest.position.set(0, 4.96, 0.14);

    // 门缝琥珀暖光背板（隐约映出起居室壁炉茶香）
    const warmGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd792 }));
    const backGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.36, 4.75)), warmGlowMat);
    backGlow.position.set(0, 2.38, -0.06);

    // 奶油白镶金双开木门（略微虚掩透光）
    const leafGeo = tracker.geo(new THREE.BoxGeometry(1.14, 3.62, 0.1));
    const insetGeo = tracker.geo(new THREE.BoxGeometry(0.76, 1.32, 0.04));
    const handleGeo = tracker.geo(new THREE.TorusGeometry(0.08, 0.022, 8, 14));
    for (const side of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(side * 1.18, 1.82, 0.04);
      leaf.rotation.y = side * 0.14;
      const body = new THREE.Mesh(leafGeo, matCream);
      body.position.x = -side * 0.56;
      const topIn = new THREE.Mesh(insetGeo, matSoftGold);
      topIn.position.set(-side * 0.56, 0.86, 0.05);
      const botIn = new THREE.Mesh(insetGeo, matSoftGold);
      botIn.position.set(-side * 0.56, -0.78, 0.05);
      const handle = new THREE.Mesh(handleGeo, matBrass);
      handle.position.set(-side * 0.16, -0.08, 0.09);
      leaf.add(body, topIn, botIn, handle);
      dg.add(leaf);
    }

    // 门顶烫金门牌
    const plaqueTex = createPlaqueTexture(THREE, tracker, '起居室 · 暖廊', 'TO SUNLIT PARLOR', '#e8c776');
    const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.42 }));
    const plaque = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.64, 0.08)), plaqueMat);
    plaque.position.set(0, 5.45, 0.14);

    dg.add(jL, jR, arch, archGold, crest, backGlow, plaque);
    group.add(dg);
  };
  buildWestPortalDoor();

  // 东侧出口（x = +14.58, z = 0.4）：雪瓷镀金双开贵族门（通往公爵府长廊）
  const buildEastPortalDoor = () => {
    const dg = new THREE.Group();
    dg.position.set(14.56, 0, 0.4);
    dg.rotation.y = -Math.PI * 0.5;

    // 雪瓷罗马立柱框 + 三角镀金贵族门楣
    const colGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.18, 4.1, 12));
    const cL = new THREE.Mesh(colGeo, matPorcelain);
    cL.position.set(-1.38, 2.05, 0.12);
    const cR = new THREE.Mesh(colGeo, matPorcelain);
    cR.position.set(1.38, 2.05, 0.12);
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.36, 0.28, 0.42)), matPorcelain);
    lintel.position.set(0, 4.18, 0.12);
    // 左右对称的古典欧式三角门楣（ExtrudeGeometry）+ 鎏金内三角家纹徽章
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-1.68, 0);
    pedShape.lineTo(1.68, 0);
    pedShape.lineTo(0, 0.78);
    pedShape.closePath();
    const pedGeo = tracker.geo(new THREE.ExtrudeGeometry(pedShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 2,
    }));
    pedGeo.translate(0, 0, -0.15);
    const pediment = new THREE.Mesh(pedGeo, matPorcelain);
    pediment.position.set(0, 4.32, 0.12);

    const innerTriShape = new THREE.Shape();
    innerTriShape.moveTo(-1.12, 0);
    innerTriShape.lineTo(1.12, 0);
    innerTriShape.lineTo(0, 0.48);
    innerTriShape.closePath();
    const innerTri = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(innerTriShape)), matGold);
    innerTri.position.set(0, 4.4, 0.31);
    const crestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), matCloudBlue);
    crestGem.position.set(0, 4.58, 0.34);

    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.06, 0.46)), matGold);
    trim.position.set(0, 4.05, 0.13);

    // 门缝长廊清蓝金光
    const coolGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbde0ff }));
    const backGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.42, 4.0)), coolGlowMat);
    backGlow.position.set(0, 2.0, -0.06);

    // 双开雪瓷镀金门扇
    const leafGeo = tracker.geo(new THREE.BoxGeometry(1.18, 3.96, 0.11));
    const trimPanelGeo = tracker.geo(new THREE.BoxGeometry(0.82, 1.48, 0.04));
    for (const side of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(side * 1.2, 1.98, 0.04);
      leaf.rotation.y = side * 0.1;
      const body = new THREE.Mesh(leafGeo, matPorcelain);
      body.position.x = -side * 0.58;
      const pTop = new THREE.Mesh(trimPanelGeo, matCloudBlue);
      pTop.position.set(-side * 0.58, 0.94, 0.055);
      const pBot = new THREE.Mesh(trimPanelGeo, matCloudBlue);
      pBot.position.set(-side * 0.58, -0.84, 0.055);
      const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 10, 10)), matGold);
      knob.position.set(-side * 0.16, -0.05, 0.1);
      leaf.add(body, pTop, pBot, knob);
      dg.add(leaf);
    }

    // 门顶雪瓷烫金门牌
    const plaqueTex = createPlaqueTexture(THREE, tracker, '公爵府 · 长廊', 'TO GRAND HALLWAY', '#93c5fd');
    const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 }));
    const plaque = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.64, 0.08)), plaqueMat);
    plaque.position.set(0, 5.45, 0.14);

    dg.add(cL, cR, lintel, pediment, innerTri, crestGem, trim, backGlow, plaque);
    group.add(dg);
  };
  buildEastPortalDoor();

  // ==========================================================================
  // 阶段 2（精制+再精细化）：五大核心主景家具与高密度次级装饰
  // ==========================================================================

  // 2.1 中央高挑雪瓷蕾丝纱帐摇篮（x: -1.6, z: -3.0）
  const cradleRoot = new THREE.Group();
  cradleRoot.position.set(-1.6, 0, -3.0);
  group.add(cradleRoot);

  // 固定四柱鎏金纱帐框架 + 弧形圆顶冠
  const postGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.068, 3.65, 10));
  const postCoords = [[-1.08, -0.76], [1.08, -0.76], [-1.08, 0.76], [1.08, 0.76]];
  for (const [px, pz] of postCoords) {
    const post = new THREE.Mesh(postGeo, matPorcelain);
    post.position.set(px, 1.82, pz);
    const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.066, 0.018, 6, 12)), matGold);
    ringMid.rotation.x = Math.PI * 0.5;
    ringMid.position.set(px, 1.9, pz);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 10, 10)), matGold);
    finial.position.set(px, 3.7, pz);
    cradleRoot.add(post, ringMid, finial);
  }
  // 顶冠金环与拱顶支架
  const canopyRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.18, 0.055, 10, 32)), matGold);
  canopyRing.rotation.x = Math.PI * 0.5;
  canopyRing.position.set(0, 3.65, 0);
  const canopyDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(1.16, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.44)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.72, transparent: true, opacity: 0.84, side: THREE.DoubleSide }))
  );
  canopyDome.position.set(0, 3.55, 0);
  const crownOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 12, 12)), matGold);
  crownOrb.position.set(0, 4.74, 0);
  cradleRoot.add(canopyRing, canopyDome, crownOrb);

  // 自定义蕾丝薄纱波动飘拂 GLSL Shader（随摇篮摆动与微风轻扬）
  const laceVeilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSway: { value: 0.16 },
      uTint: { value: new THREE.Color(0xf8fbff) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSway;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float hang = 1.0 - uv.y;
        float wave = sin(uv.y * 5.2 - uTime * 2.1 + p.x * 2.4) * 0.12 * hang * (0.5 + uSway * 2.4);
        p.z += wave;
        p.x += cos(uv.y * 3.8 + uTime * 1.6) * 0.05 * hang * (0.5 + uSway * 1.8);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint;
      varying vec2 vUv;
      void main() {
        float lacePattern = 0.78 + 0.22 * sin(vUv.x * 48.0) * sin(vUv.y * 64.0);
        float scallop = smoothstep(0.0, 0.12, vUv.y);
        float edgeGlow = pow(abs(vUv.x - 0.5) * 2.0, 2.2) * 0.35;
        float hemTrim = smoothstep(0.09, 0.05, abs(vUv.y - 0.06)) * 0.45;
        float alpha = (0.34 * lacePattern + edgeGlow + hemTrim) * scallop;
        vec3 col = mix(uTint, vec3(1.0, 0.96, 0.86), hemTrim);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.78));
      }
    `,
  }));

  // 6 片环绕摇篮的垂褶雪瓷蕾丝纱幔（前方略拉开以便看见摇篮内景）
  const veilAngles = [-2.55, -1.9, -1.25, 1.25, 1.9, 2.55];
  const veilGeo = tracker.geo(new THREE.PlaneGeometry(0.95, 3.15, 8, 16));
  for (const ang of veilAngles) {
    const veil = new THREE.Mesh(veilGeo, laceVeilMat);
    veil.position.set(Math.sin(ang) * 1.15, 2.04, Math.cos(ang) * 0.94);
    veil.rotation.y = ang;
    cradleRoot.add(veil);
  }

  // 可物理摇摆的摇篮床身（cradlePivot 围绕地面弧轨接触点枢轴优雅摆动）
  const cradlePivot = new THREE.Group();
  cradlePivot.position.set(0, 0.04, 0);
  cradleRoot.add(cradlePivot);

  // 底部双弧形摇摆滑轨（QuadraticBezierCurve3 精准贴地不穿模）
  const rockerCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.98, 0.34, 0),
    new THREE.Vector3(0, -0.30, 0),
    new THREE.Vector3(0.98, 0.34, 0)
  );
  const rockerGeo = tracker.geo(new THREE.TubeGeometry(rockerCurve, 24, 0.046, 8, false));
  const strutGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.42, 8));
  for (const rz of [-0.58, 0.58]) {
    const rocker = new THREE.Mesh(rockerGeo, matPaleOak);
    rocker.position.set(0, 0.0, rz);
    cradlePivot.add(rocker);
    for (const sx of [-0.62, 0.62]) {
      const strut = new THREE.Mesh(strutGeo, matPorcelain);
      strut.position.set(sx, 0.4, rz);
      cradlePivot.add(strut);
    }
  }

  // 雪瓷雕花摇篮床箱 + 精致护栏条 + 柔粉云蓝丝绒小床品
  const cradleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.28, 1.16)), matPorcelain);
  cradleBase.position.y = 0.72;
  cradleBase.castShadow = true;
  const cradleTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.06, 1.22)), matGold);
  cradleTrim.position.y = 0.88;
  const mattress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.2, 1.0)), matCream);
  mattress.position.y = 0.94;
  const blanket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.14, 0.98)), matBlushPink);
  blanket.position.set(0.22, 1.06, 0);
  const blanketFold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.16, 1.0)), matCloudBlue);
  blanketFold.position.set(-0.36, 1.07, 0);
  const pillow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.15, 0.66)), matPorcelain);
  pillow.position.set(-0.62, 1.09, 0);
  pillow.rotation.z = -0.14;
  cradlePivot.add(cradleBase, cradleTrim, mattress, blanket, blanketFold, pillow);

  // 雕花前后床头板、精准半圆弧顶（ExtrudeGeometry）与 14 根雪瓷立栏
  const hbArchShape = new THREE.Shape();
  hbArchShape.absarc(0, 0, 0.59, 0, Math.PI, false);
  hbArchShape.closePath();
  const hbArchGeo = tracker.geo(new THREE.ExtrudeGeometry(hbArchShape, { depth: 0.1, bevelEnabled: false }));
  hbArchGeo.translate(0, 0, -0.05);
  hbArchGeo.rotateY(Math.PI * 0.5);
  for (const hx of [-0.94, 0.94]) {
    const hb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.74, 1.18)), matPorcelain);
    hb.position.set(hx, 1.16, 0);
    const hArch = new THREE.Mesh(hbArchGeo, matPorcelain);
    hArch.position.set(hx, 1.53, 0);
    const badge = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), matGold);
    badge.position.set(hx + (hx < 0 ? -0.07 : 0.07), 1.72, 0);
    cradlePivot.add(hb, hArch, badge);
  }
  const railBarGeo = tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6));
  for (const sz of [-0.56, 0.56]) {
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.065, 0.065)), matPorcelain);
    topRail.position.set(0, 1.48, sz);
    cradlePivot.add(topRail);
    for (let k = -3; k <= 3; k++) {
      const bar = new THREE.Mesh(railBarGeo, matPorcelain);
      bar.position.set(k * 0.24, 1.16, sz);
      cradlePivot.add(bar);
    }
  }

  // 摇篮顶悬「星月风铃（mobileGroup）」：镀金十字吊臂 + 弯月 + 六芒星 + 4 枚银铃
  const mobileGroup = new THREE.Group();
  mobileGroup.position.set(0, 3.45, 0);
  cradleRoot.add(mobileGroup);

  const mobileCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 6)), matGold);
  mobileCord.position.y = -0.26;
  const arm1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.025, 0.025)), matGold);
  arm1.position.y = -0.52;
  const arm2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.025, 0.025, 0.96)), matGold);
  arm2.position.y = -0.52;
  mobileGroup.add(mobileCord, arm1, arm2);

  // 中央弯月饰件
  const moonCharm = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.036, 8, 18, Math.PI * 1.32)), matGold);
  moonCharm.position.set(0, -0.78, 0);
  moonCharm.rotation.z = 0.6;
  mobileGroup.add(moonCharm);

  const charmColors = [0xfef08a, 0x93c5fd, 0xfbcfe8, 0xe0f2fe];
  const bellGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.11, 8));
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 0));
  const stringGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 4));
  const mobileCharms = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ox = Math.cos(a) * 0.44;
    const oz = Math.sin(a) * 0.44;
    const st = new THREE.Mesh(stringGeo, matSoftGold);
    st.position.set(ox, -0.73, oz);
    const charmMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: charmColors[i],
      emissive: charmColors[i],
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.55,
    }));
    const star = new THREE.Mesh(starGeo, charmMat);
    star.position.set(ox, -0.96, oz);
    const bell = new THREE.Mesh(bellGeo, matGold);
    bell.position.set(ox, -1.11, oz);
    mobileGroup.add(st, star, bell);
    mobileCharms.push(star);
  }

  // 摇篮柔和奶白守护补光
  const cradleLight = new THREE.PointLight(0xfff1d6, 1.35, 8.5, 1.7);
  cradleLight.position.set(-1.6, 2.55, -2.5);
  group.add(cradleLight);

  // 摇篮正后方墙壁：镀金椭圆家族温馨挂画 + 柔和星月三角小彩旗
  const paintingTex = createFamilyCrestPaintingTexture(THREE, tracker);
  const paintFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.085, 10, 32)), matGold);
  paintFrame.scale.set(0.86, 1.08, 1);
  paintFrame.position.set(-0.2, 4.35, -4.96);
  const paintCanvas = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.88, 32)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: paintingTex, roughness: 0.48 }))
  );
  paintCanvas.scale.set(0.86, 1.08, 1);
  paintCanvas.position.set(-0.2, 4.35, -4.98);
  group.add(paintFrame, paintCanvas);

  // 挂画上方柔粉/云蓝/香槟金童趣星月小彩旗花环（Bunting Garland）
  const garlandCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-3.1, 5.75, -4.92),
    new THREE.Vector3(0.0, 5.15, -4.92),
    new THREE.Vector3(3.1, 5.75, -4.92)
  );
  const garlandCord = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(garlandCurve, 24, 0.014, 6, false)),
    matGold
  );
  group.add(garlandCord);
  const pennantGeo = tracker.geo(new THREE.ConeGeometry(0.16, 0.32, 3));
  const pennantMats = [matBlushPink, matCloudBlue, matSoftGold, matPorcelain];
  for (let i = 1; i <= 11; i++) {
    const t = i / 12;
    const pt = garlandCurve.getPoint(t);
    const flag = new THREE.Mesh(pennantGeo, pennantMats[i % pennantMats.length]);
    flag.position.set(pt.x, pt.y - 0.16, pt.z + 0.02);
    flag.rotation.x = Math.PI;
    flag.scale.set(1.0, 1.0, 0.18);
    group.add(flag);
  }

  // 摇篮旁藤编小玩具篮（毛线球 + 银摇铃）
  const basketMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcfa978, roughness: 0.85 }));
  const basket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.28, 0.42, 14)), basketMat);
  basket.position.set(-3.2, 0.21, -2.65);
  const yarnPink = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 10)), matBlushPink);
  yarnPink.position.set(-3.12, 0.46, -2.62);
  const yarnBlue = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.12, 10, 10)), matCloudBlue);
  yarnBlue.position.set(-3.3, 0.44, -2.72);
  group.add(basket, yarnPink, yarnBlue);

  // ==========================================================================
  // 2.2 黄铜星月音乐盒圆几（x: 0.9, z: -2.6）【创意亮点① 3D 核心模型】
  // ==========================================================================
  const musicTableGroup = new THREE.Group();
  musicTableGroup.position.set(0.9, 0, -2.6);
  group.add(musicTableGroup);

  // 奶油三足雕花圆几 + 蕾丝圆桌布
  const mTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.58, 0.07, 24)), matPorcelain);
  mTop.position.y = 0.86;
  mTop.castShadow = true;
  const mGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.61, 0.022, 8, 28)), matGold);
  mGoldRim.rotation.x = Math.PI * 0.5;
  mGoldRim.position.y = 0.86;
  const mDoily = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.5, 0.5, 0.012, 24)), matCream);
  mDoily.position.y = 0.902;
  const mPed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.13, 0.82, 12)), matPorcelain);
  mPed.position.y = 0.42;
  musicTableGroup.add(mTop, mGoldRim, mDoily, mPed);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.09, 0.44)), matPorcelain);
    leg.position.set(Math.sin(a) * 0.24, 0.08, Math.cos(a) * 0.24);
    leg.rotation.y = a;
    musicTableGroup.add(leg);
  }

  // 黄铜星月音乐盒本体
  const musicBoxRoot = new THREE.Group();
  musicBoxRoot.position.set(0, 0.91, 0);
  musicTableGroup.add(musicBoxRoot);

  const mbWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6e472d, roughness: 0.42, metalness: 0.15 }));
  const mbBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.3, 0.34, 0.18, 8)), mbWoodMat);
  mbBase.position.y = 0.09;
  const mbBrassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.024, 8, 20)), matBrass);
  mbBrassRing.rotation.x = Math.PI * 0.5;
  mbBrassRing.position.y = 0.175;
  musicBoxRoot.add(mbBase, mbBrassRing);

  // 音乐盒发条金匙（运转时自转）
  const windKeyGroup = new THREE.Group();
  windKeyGroup.position.set(0.34, 0.09, 0);
  const wkStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8)), matBrass);
  wkStem.rotation.z = Math.PI * 0.5;
  const wkLoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 12)), matBrass);
  wkLoop1.position.set(0.08, 0.036, 0);
  const wkLoop2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 12)), matBrass);
  wkLoop2.position.set(0.08, -0.036, 0);
  windKeyGroup.add(wkStem, wkLoop1, wkLoop2);
  musicBoxRoot.add(windKeyGroup);

  // 音乐盒内部魔导发光核
  const mbCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  }));
  const mbCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 20)), mbCoreMat);
  mbCore.position.y = 0.185;
  musicBoxRoot.add(mbCore);

  // 音乐盒顶层 3D 星月微型天体仪（3 层倾斜黄铜星轨 + 太阳金核 + 弯月 + 星体）
  const orreryRoot = new THREE.Group();
  orreryRoot.position.set(0, 0.48, 0);
  musicBoxRoot.add(orreryRoot);

  const orreryStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.032, 0.3, 8)), matBrass);
  orreryStem.position.y = -0.15;
  const sunCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 14, 14)), mbCoreMat);
  orreryRoot.add(orreryStem, sunCore);

  const orbitRing1 = new THREE.Group();
  const r1Mesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.012, 8, 28)), matBrass);
  r1Mesh.rotation.x = Math.PI * 0.5;
  const planet1 = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.034, 10, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.7, roughness: 0.2 }))
  );
  planet1.position.set(0.18, 0, 0);
  orbitRing1.add(r1Mesh, planet1);
  orbitRing1.rotation.z = 0.28;

  const orbitRing2 = new THREE.Group();
  const r2Mesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.011, 8, 30)), matGold);
  r2Mesh.rotation.x = Math.PI * 0.5;
  const miniMoon = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.013, 8, 16, Math.PI * 1.35)), matGold);
  miniMoon.position.set(-0.27, 0.02, 0);
  const miniStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.035, 0)), mbCoreMat);
  miniStar.position.set(0.27, 0.01, 0);
  orbitRing2.add(r2Mesh, miniMoon, miniStar);
  orbitRing2.rotation.z = -0.35;

  const orbitRing3 = new THREE.Group();
  const r3Mesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.01, 8, 32)), matSoftGold);
  r3Mesh.rotation.x = Math.PI * 0.5;
  const pearlStar = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)), matBlushPink);
  pearlStar.position.set(0, 0, 0.35);
  orbitRing3.add(r3Mesh, pearlStar);
  orbitRing3.rotation.x = 0.42;

  orreryRoot.add(orbitRing1, orbitRing2, orbitRing3);

  const musicBoxLight = new THREE.PointLight(0xffd275, 0.65, 7.5, 1.8);
  musicBoxLight.position.set(0.9, 1.55, -2.4);
  group.add(musicBoxLight);

  // ==========================================================================
  // 2.3 魔力初感实验悬浮区（x: 3.6, z: -1.8）【创意亮点② 七彩水珠与焦散光斑】
  // ==========================================================================
  const magicZone = new THREE.Group();
  magicZone.position.set(3.6, 0, -1.8);
  group.add(magicZone);

  // 冰蓝滚金边软坐垫 + 青瓷试水碗
  const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.88, 0.96, 0.14, 28)), matVelvetBlue);
  cushion.position.y = 0.07;
  cushion.receiveShadow = true;
  const cushionPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.024, 8, 28)), matGold);
  cushionPiping.rotation.x = Math.PI * 0.5;
  cushionPiping.position.y = 0.135;
  const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.15, 0.14, 16)), matPorcelain);
  bowl.position.set(0.76, 0.07, -0.58);
  const bowlWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.21, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93d5ff, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.08 }))
  );
  bowlWater.rotation.x = -Math.PI * 0.5;
  bowlWater.position.set(0.76, 0.13, -0.58);
  magicZone.add(cushion, cushionPiping, bowl, bowlWater);

  // 地面自定义 GLSL 七彩虹光焦散光斑投影贴花
  const causticMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0.32 },
      uPrism: { value: 0.25 },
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
      uniform float uPower;
      uniform float uPrism;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float ripple = sin(r * 18.0 - uTime * 3.4 + sin(a * 6.0 + uTime * 1.4) * 1.3);
        float net = smoothstep(0.2, 0.92, ripple) * smoothstep(1.0, 0.15, r);
        float ring = exp(-pow((r - 0.62) * 8.5, 2.0)) * (0.65 + 0.35 * sin(a * 8.0 - uTime * 2.6));
        // 七彩棱镜色散光谱
        vec3 cyan = vec3(0.45, 0.85, 1.0);
        vec3 rainbow = 0.55 + 0.45 * cos(a * 2.0 + r * 5.0 - uTime * 1.8 + vec3(0.0, 2.094, 4.188));
        vec3 col = mix(cyan, rainbow, clamp(uPrism, 0.0, 1.0));
        float alpha = (net * 0.48 + ring * 0.65) * uPower * smoothstep(1.0, 0.72, r);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  }));
  const causticDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 3.8)), causticMat);
  causticDisc.rotation.x = -Math.PI * 0.5;
  causticDisc.position.y = 0.045;
  magicZone.add(causticDisc);

  // 半空悬浮七彩水珠折射光球集群
  const dropletCluster = new THREE.Group();
  dropletCluster.position.set(0, 1.45, 0);
  magicZone.add(dropletCluster);

  const mainDropMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    emissive: 0x60c8ff,
    emissiveIntensity: 0.48,
    roughness: 0.04,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.82,
  }));
  const mainDrop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 24, 24)), mainDropMat);
  const mainDropHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mainDropHalo = new THREE.Sprite(mainDropHaloMat);
  mainDropHalo.scale.set(1.45, 1.45, 1);
  dropletCluster.add(mainDrop, mainDropHalo);

  // 内环 6 颗透明晶珠 + 外环 8 颗七彩棱镜水珠 + 双层折射星环
  const innerDropRing = new THREE.Group();
  const outerDropRing = new THREE.Group();
  const dropGeoSmall = tracker.geo(new THREE.SphereGeometry(0.085, 14, 14));
  const dropGeoPrism = tracker.geo(new THREE.OctahedronGeometry(0.082, 1));
  const rainbowHexes = [0x93c5fd, 0x67e8f9, 0xa5b4fc, 0xf9a8d4, 0xfde68a, 0x6ee7b7, 0x7dd3fc, 0xc4b5fd];

  const innerDrops = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dm = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe8f8ff,
      emissive: rainbowHexes[i],
      emissiveIntensity: 0.55,
      roughness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    }));
    const d = new THREE.Mesh(dropGeoSmall, dm);
    d.position.set(Math.cos(a) * 0.56, Math.sin(a * 2) * 0.08, Math.sin(a) * 0.56);
    innerDropRing.add(d);
    innerDrops.push(d);
  }
  const innerArcMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93e2ff,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const innerArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.012, 8, 36)), innerArcMat);
  innerArc.rotation.x = Math.PI * 0.5;
  innerDropRing.add(innerArc);

  const outerDrops = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dm = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: rainbowHexes[i % rainbowHexes.length],
      emissiveIntensity: 0.72,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    }));
    const d = new THREE.Mesh(dropGeoPrism, dm);
    d.position.set(Math.cos(a) * 0.96, Math.cos(a * 3) * 0.14, Math.sin(a) * 0.96);
    outerDropRing.add(d);
    outerDrops.push(d);
  }
  const outerArcMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf5d0fe,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const outerArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.014, 8, 42)), outerArcMat);
  outerArc.rotation.x = Math.PI * 0.5;
  outerDropRing.add(outerArc);

  innerDropRing.rotation.z = 0.22;
  outerDropRing.rotation.z = -0.3;
  dropletCluster.add(innerDropRing, outerDropRing);

  const magicDropLight = new THREE.PointLight(0x7dd3fc, 0.95, 9.5, 1.6);
  magicDropLight.position.set(3.6, 1.9, -1.5);
  group.add(magicDropLight);

  // ==========================================================================
  // 2.4 窗边索菲亚夫人的育儿手札角（x: -6.8, z: -2.8）
  // ==========================================================================
  const sophiaCorner = new THREE.Group();
  sophiaCorner.position.set(-6.8, 0, -2.8);
  group.add(sophiaCorner);

  // 奶油色弧背哺乳摇椅（会随交互与微风温柔前后摇摆）
  const chairPivot = new THREE.Group();
  chairPivot.position.set(-0.92, 0.02, 0.12);
  chairPivot.rotation.y = 0.42;
  sophiaCorner.add(chairPivot);

  const skidCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0.24, -0.58),
    new THREE.Vector3(0, -0.18, 0),
    new THREE.Vector3(0, 0.24, 0.58)
  );
  const skidGeo = tracker.geo(new THREE.TubeGeometry(skidCurve, 20, 0.036, 8, false));
  for (const rx of [-0.42, 0.42]) {
    const sk = new THREE.Mesh(skidGeo, matPaleOak);
    sk.position.set(rx, 0.0, 0);
    chairPivot.add(sk);
    const legF = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.032, 0.48, 8)), matPaleOak);
    legF.position.set(rx, 0.34, 0.34);
    const legB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.032, 0.48, 8)), matPaleOak);
    legB.position.set(rx, 0.34, -0.34);
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.08, 0.72)), matCream);
    arm.position.set(rx, 0.94, 0.02);
    const armPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.03, 0.36, 8)), matPaleOak);
    armPost.position.set(rx, 0.74, 0.32);
    chairPivot.add(legF, legB, arm, armPost);
  }
  const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.18, 0.82)), matCream);
  seat.position.set(0, 0.60, 0.02);
  seat.castShadow = true;
  const backRest = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.9, 1.05, 0.16)), matCream);
  backRest.position.set(0, 1.18, -0.36);
  backRest.rotation.x = -0.16;
  const backArchShape = new THREE.Shape();
  backArchShape.absarc(0, 0, 0.45, 0, Math.PI, false);
  backArchShape.closePath();
  const backArchGeo = tracker.geo(new THREE.ExtrudeGeometry(backArchShape, { depth: 0.16, bevelEnabled: false }));
  backArchGeo.translate(0, 0, -0.08);
  const backTop = new THREE.Mesh(backArchGeo, matCream);
  backTop.rotation.x = -0.16;
  backTop.position.set(0, 1.68, -0.44);
  const chairPillow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.32, 0.14)), matCloudBlue);
  chairPillow.position.set(0.08, 0.84, -0.2);
  chairPillow.rotation.set(-0.2, 0.1, 0.08);
  const drapeShawl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.52, 0.48)), matBlushPink);
  drapeShawl.position.set(-0.46, 0.78, 0.06);
  chairPivot.add(seat, backRest, backTop, chairPillow, drapeShawl);

  // 雕花圆茶几 + 烫金育儿手札（带活页翻页动画！）+ 鹅毛笔 + 温奶瓷壶 + 柔暖小台灯
  const teaTable = new THREE.Group();
  teaTable.position.set(0.48, 0, -0.05);
  sophiaCorner.add(teaTable);

  const ttTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.74, 0.7, 0.08, 24)), matPorcelain);
  ttTop.position.y = 0.84;
  ttTop.castShadow = true;
  const ttPed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.16, 0.8, 12)), matPorcelain);
  ttPed.position.y = 0.42;
  const ttFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.08, 16)), matCream);
  ttFoot.position.y = 0.04;
  const ttGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.73, 0.022, 8, 28)), matGold);
  ttGold.rotation.x = Math.PI * 0.5;
  ttGold.position.y = 0.84;
  teaTable.add(ttTop, ttPed, ttFoot, ttGold);

  // 摊开的烫金育儿手札
  const journalGroup = new THREE.Group();
  journalGroup.position.set(-0.1, 0.9, 0.14);
  journalGroup.rotation.y = 0.25;
  teaTable.add(journalGroup);

  const jCoverMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c3f4c, roughness: 0.58, metalness: 0.15 }));
  const jCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.026, 0.42)), jCoverMat);
  const jPageTex = createJournalPageTexture(THREE, tracker);
  const jPageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: jPageTex,
    emissive: 0xffe4ad,
    emissiveIntensity: 0.12,
    roughness: 0.72,
  }));
  const jPages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.03, 0.38)), jPageMat);
  jPages.position.y = 0.02;
  // 动态翻转书页活叶（以书脊为枢轴）
  const turningLeafPivot = new THREE.Group();
  turningLeafPivot.position.set(0, 0.04, 0);
  const turningLeaf = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.27, 0.36)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef8eb, emissive: 0xffdf99, emissiveIntensity: 0.15, side: THREE.DoubleSide }))
  );
  turningLeaf.rotation.x = -Math.PI * 0.5;
  turningLeaf.position.x = 0.135;
  turningLeafPivot.add(turningLeaf);
  journalGroup.add(jCover, jPages, turningLeafPivot);

  // 墨水瓶与雪白鹅毛笔
  const inkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.22, metalness: 0.3 }));
  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 0.09, 10)), inkMat);
  inkBottle.position.set(0.32, 0.93, 0.22);
  const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.34, 6)), matPorcelain);
  quill.position.set(0.35, 1.07, 0.2);
  quill.rotation.z = -0.38;
  teaTable.add(inkBottle, quill);

  // 温奶白瓷壶 + 银托盘 + 瓷杯
  const tray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.24, 0.02, 20)), matSoftGold);
  tray.position.set(0.26, 0.89, -0.22);
  const teapot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 14, 14)), matPorcelain);
  teapot.scale.set(1, 1.15, 1);
  teapot.position.set(0.2, 1.02, -0.24);
  const potLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 8)), matGold);
  potLid.position.set(0.2, 1.18, -0.24);
  const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.04, 0.08, 12)), matPorcelain);
  cup.position.set(0.38, 0.94, -0.15);
  teaTable.add(tray, teapot, potLid, cup);

  // 柔暖床头小台灯（黄昏夜晚增亮）
  const lampShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3dc,
    emissive: 0xffcf82,
    emissiveIntensity: 0.85,
    roughness: 0.45,
  }));
  const lampBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.07, 0.11, 0.26, 12)), matGold);
  lampBase.position.set(-0.36, 1.01, -0.34);
  const lampShade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.21, 0.24, 14, 1, true)), lampShadeMat);
  lampShade.position.set(-0.36, 1.24, -0.34);
  teaTable.add(lampBase, lampShade);

  const sophiaLampLight = new THREE.PointLight(0xffcb7d, 1.3, 8.5, 1.7);
  sophiaLampLight.position.set(-6.68, 1.45, -3.15);
  group.add(sophiaLampLight);

  // ==========================================================================
  // 2.5 右侧儿童探索角：毛绒大白兔 + 彩色字母积木矮桌 + 绘本童话矮柜 + 摇摇木马
  // ==========================================================================

  // ① 毛绒大白兔玩偶（x: 7.05, z: -2.25）
  const rabbitGroup = new THREE.Group();
  rabbitGroup.position.set(7.05, 0.03, -2.25);
  rabbitGroup.rotation.y = -0.36;
  group.add(rabbitGroup);

  const plushMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: 0.92 }));
  const earInnerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7bfd1, roughness: 0.85 }));
  const eyeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a1e2b, roughness: 0.12, metalness: 0.2 }));
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7cb9f5, roughness: 0.52 }));

  const rBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.42, 18, 16)), plushMat);
  rBody.scale.set(1.0, 1.18, 0.92);
  rBody.position.y = 0.46;
  rBody.castShadow = true;
  const rBelly = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 14, 12)), matCream);
  rBelly.position.set(0, 0.44, 0.26);
  const rTail = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 12, 12)), plushMat);
  rTail.position.set(0, 0.28, -0.38);

  const rHeadGroup = new THREE.Group();
  rHeadGroup.position.set(0, 1.04, 0.04);
  const rHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 18, 16)), plushMat);
  rHead.scale.set(1.06, 0.96, 0.96);
  const rNose = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.045, 10, 10)), earInnerMat);
  rNose.position.set(0, -0.02, 0.31);
  rHeadGroup.add(rHead, rNose);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 10, 10)), eyeMat);
    eye.position.set(sx * 0.13, 0.06, 0.27);
    const blush = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 8)), earInnerMat);
    blush.scale.set(1.2, 0.6, 0.4);
    blush.position.set(sx * 0.19, -0.04, 0.24);
    const arm = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 12, 12)), plushMat);
    arm.scale.set(0.85, 1.35, 0.85);
    arm.position.set(sx * 0.36, 0.56, 0.16);
    arm.rotation.z = sx * 0.42;
    const foot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 12, 12)), plushMat);
    foot.scale.set(0.95, 0.65, 1.35);
    foot.position.set(sx * 0.24, 0.12, 0.32);
    const pawPad = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 10, 10)), earInnerMat);
    pawPad.scale.set(0.9, 0.6, 0.3);
    pawPad.position.set(sx * 0.24, 0.12, 0.5);
    rHeadGroup.add(eye, blush);
    rabbitGroup.add(arm, foot, pawPad);
  }

  // 一对可独立摇摆的长兔耳
  const rabbitEars = [];
  for (const sx of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(sx * 0.14, 0.26, -0.02);
    earPivot.rotation.z = -sx * 0.14;
    const earOuter = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.085, 0.44, 6, 12)), plushMat);
    earOuter.scale.set(1.0, 1.0, 0.55);
    earOuter.position.y = 0.26;
    const earInner = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.052, 0.34, 6, 10)), earInnerMat);
    earInner.scale.set(1.0, 1.0, 0.32);
    earInner.position.set(0, 0.25, 0.035);
    earPivot.add(earOuter, earInner);
    rHeadGroup.add(earPivot);
    rabbitEars.push({ pivot: earPivot, side: sx, baseZ: -sx * 0.14 });
  }

  // 颈间冰蓝丝带蝴蝶结
  const bowCenter = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 10, 10)), ribbonMat);
  bowCenter.position.set(0, 0.78, 0.28);
  const bowL = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.18, 6)), ribbonMat);
  bowL.rotation.z = -Math.PI * 0.5;
  bowL.position.set(-0.11, 0.78, 0.28);
  const bowR = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.18, 6)), ribbonMat);
  bowR.rotation.z = Math.PI * 0.5;
  bowR.position.set(0.11, 0.78, 0.28);
  rabbitGroup.add(rBody, rBelly, rTail, rHeadGroup, bowCenter, bowL, bowR);

  // ② 木质彩色积木矮桌 + 字母积木塔（x: 8.55, z: -2.45）
  const playTableGroup = new THREE.Group();
  playTableGroup.position.set(8.55, 0, -2.45);
  group.add(playTableGroup);

  const ptTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.09, 1.12)), matPaleOak);
  ptTop.position.y = 0.56;
  ptTop.castShadow = true;
  ptTop.receiveShadow = true;
  playTableGroup.add(ptTop);
  for (const [lx, lz] of [[-0.74, -0.44], [0.74, -0.44], [-0.74, 0.44], [0.74, 0.44]]) {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.036, 0.54, 8)), matPaleOak);
    leg.position.set(lx, 0.27, lz);
    playTableGroup.add(leg);
  }

  // 彩色字母积木塔（S-Y-L-V-I-A）+ 屋顶三角积木（点击兔子时会童趣颤动）
  const blockTowerGroup = new THREE.Group();
  blockTowerGroup.position.set(0, 0.605, 0);
  playTableGroup.add(blockTowerGroup);

  const blockDefs = [
    ['S', '#f4a2b8', '#ffffff', -0.26, 0.11, -0.04, 0.06],
    ['Y', '#93c5fd', '#ffffff', 0.0, 0.11, 0.02, -0.05],
    ['L', '#fde68a', '#ffffff', 0.26, 0.11, -0.03, 0.08],
    ['V', '#a7f3d0', '#ffffff', -0.13, 0.33, 0.0, -0.04],
    ['I', '#ddd6fe', '#ffffff', 0.13, 0.33, 0.01, 0.05],
    ['A', '#fbcfe8', '#ffffff', 0.0, 0.55, 0.0, 0.02],
    // 桌边散落积木
    ['★', '#fcd34d', '#ffffff', -0.58, 0.11, 0.26, 0.45],
    ['☾', '#7dd3fc', '#ffffff', 0.56, 0.11, 0.22, -0.35],
  ];
  const blockGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.22, 0.22));
  const towerBlocks = [];
  for (const [ch, bg, bd, bx, by, bz, ry] of blockDefs) {
    const bTex = createToyBlockTexture(THREE, tracker, ch, bg, bd);
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.62 }));
    const b = new THREE.Mesh(blockGeo, bMat);
    b.position.set(bx, by, bz);
    b.rotation.y = ry;
    b.castShadow = true;
    blockTowerGroup.add(b);
    towerBlocks.push({ mesh: b, baseY: by, baseRy: ry });
  }
  const roofBlock = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.18, 0.22, 4)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 }))
  );
  roofBlock.position.set(0, 0.77, 0);
  roofBlock.rotation.y = Math.PI * 0.25;
  blockTowerGroup.add(roofBlock);
  towerBlocks.push({ mesh: roofBlock, baseY: 0.77, baseRy: Math.PI * 0.25 });

  // ③ 精致小木马摆件（x: 5.55, z: -3.25，精准贴地双弧滑轨）
  const ponyGroup = new THREE.Group();
  ponyGroup.position.set(5.55, 0.02, -3.25);
  ponyGroup.rotation.y = -0.35;
  const ponySkidCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.56, 0.22, 0),
    new THREE.Vector3(0, -0.18, 0),
    new THREE.Vector3(0.56, 0.22, 0)
  );
  const ponySkidGeo = tracker.geo(new THREE.TubeGeometry(ponySkidCurve, 18, 0.028, 6, false));
  for (const pz of [-0.14, 0.14]) {
    const skid = new THREE.Mesh(ponySkidGeo, matPaleOak);
    skid.position.set(0, 0, pz);
    ponyGroup.add(skid);
  }
  const ponyLegGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.42, 6));
  for (const [lx, lz] of [[-0.22, -0.12], [-0.22, 0.12], [0.22, -0.12], [0.22, 0.12]]) {
    const leg = new THREE.Mesh(ponyLegGeo, matPorcelain);
    leg.position.set(lx, 0.3, lz);
    ponyGroup.add(leg);
  }
  const ponyBody = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.16, 0.42, 6, 12)), matPorcelain);
  ponyBody.rotation.z = Math.PI * 0.5;
  ponyBody.position.set(0, 0.54, 0);
  const ponyNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 0.34, 10)), matPorcelain);
  ponyNeck.position.set(-0.26, 0.74, 0);
  ponyNeck.rotation.z = 0.32;
  const ponyHead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 0.12)), matPorcelain);
  ponyHead.position.set(-0.38, 0.88, 0);
  ponyHead.rotation.z = 0.25;
  const ponySaddle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.06, 0.28)), matCloudBlue);
  ponySaddle.position.set(0.02, 0.69, 0);
  ponyGroup.add(ponyBody, ponyNeck, ponyHead, ponySaddle);
  group.add(ponyGroup);

  // ④ 绘本童话矮柜与精装插画书列（x: 10.6, z: -4.45）
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(10.6, 0, -4.45);
  group.add(shelfGroup);

  const cabBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 2.25, 0.78)), matPorcelain);
  cabBody.position.y = 1.125;
  cabBody.castShadow = true;
  const cabTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.42, 0.14, 0.9)), matCream);
  cabTop.position.y = 2.28;
  const cabGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.3, 0.04, 0.84)), matGold);
  cabGold.position.y = 2.18;
  const booksFacadeMat = tracker.mat(new THREE.MeshStandardMaterial({ map: worldTex.bookshelfFacade(), roughness: 0.65 }));
  const booksFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.86, 1.85)), booksFacadeMat);
  booksFront.position.set(0, 1.12, 0.4);
  shelfGroup.add(cabBody, cabTop, cabGold, booksFront);

  // 矮柜顶部摆件：瓷花瓶满天星 + 小镀金沙漏 + 童话精装立书 + 陶瓷小羊
  const vase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.16, 0.42, 12)), matCloudBlue);
  vase.position.set(-1.12, 2.55, 0);
  const bouquet = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.24, 1)), matPorcelain);
  bouquet.position.set(-1.12, 2.9, 0);
  const hourTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.16, 10)), matGold);
  hourTop.rotation.x = Math.PI;
  hourTop.position.set(-0.35, 2.56, 0.08);
  const hourBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.16, 10)), matGold);
  hourBot.position.set(-0.35, 2.43, 0.08);
  const standBook = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.32, 0.42, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.55 }))
  );
  standBook.position.set(0.45, 2.56, -0.05);
  standBook.rotation.x = -0.14;
  const sheepBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 12, 12)), matCream);
  sheepBody.position.set(1.08, 2.48, 0.06);
  const sheepHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 10, 10)), matPaleOak);
  sheepHead.position.set(0.92, 2.54, 0.12);
  shelfGroup.add(vase, bouquet, hourTop, hourBot, standBook, sheepBody, sheepHead);

  // ⑤ 左侧壁角立式雪瓷花瓶与绘本柜对称平衡（x: -10.9, z: -4.45）
  const chestGroup = new THREE.Group();
  chestGroup.position.set(-10.8, 0, -4.45);
  const chestBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.5, 1.65, 0.78)), matPorcelain);
  chestBody.position.y = 0.825;
  const chestTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 0.12, 0.88)), matCream);
  chestTop.position.y = 1.7;
  chestGroup.add(chestBody, chestTop);
  for (let dr = 0; dr < 3; dr++) {
    const face = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.4, 0.06)), matCream);
    face.position.set(0, 0.34 + dr * 0.48, 0.4);
    const knobL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.04, 8, 8)), matGold);
    knobL.position.set(-0.55, 0.34 + dr * 0.48, 0.45);
    const knobR = knobL.clone();
    knobR.position.x = 0.55;
    chestGroup.add(face, knobL, knobR);
  }
  // 叠放的婴儿叠被与绒毛小熊
  const foldTowel1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.16, 0.54)), matBlushPink);
  foldTowel1.position.set(-0.52, 1.84, 0);
  const foldTowel2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.14, 0.48)), matCloudBlue);
  foldTowel2.position.set(-0.5, 1.99, 0.02);
  const mirrorFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.06, 10, 26)), matGold);
  mirrorFrame.position.set(0.38, 2.72, -0.25);
  const mirrorGlass = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.58, 24)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6f1ff, roughness: 0.08, metalness: 0.78 }))
  );
  mirrorGlass.position.set(0.38, 2.72, -0.27);
  chestGroup.add(foldTowel1, foldTowel2, mirrorFrame, mirrorGlass);
  group.add(chestGroup);

  // ⑥ 4 盏鎏金水晶壁灯（壁柱之上，带实时昼夜亮度联动）
  const sconceXs = [-11.8, -3.25, 3.25, 11.8];
  for (const sx of sconceXs) {
    const sg = new THREE.Group();
    sg.position.set(sx, 3.85, -4.82);
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 10)), matGold);
    plate.rotation.x = Math.PI * 0.5;
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.32, 8)), matGold);
    arm.rotation.x = Math.PI * 0.42;
    arm.position.set(0, -0.05, 0.16);
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff9e2,
      emissive: 0xffcf77,
      emissiveIntensity: 1.4,
      roughness: 0.18,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)), bulbMat);
    bulb.position.set(0, 0.1, 0.28);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd584,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.1, 0.3);
    halo.scale.set(1.35, 1.35, 1);
    sg.add(plate, arm, bulb, halo);
    group.add(sg);
    wallLights.push({ bulbMat, haloMat, phase: sx * 0.6 });
  }

  // ==========================================================================
  // 阶段 3（高质量化）：4 套实时高频粒子系统
  // ==========================================================================

  // 3.1 暖阳窗光浮尘粒子（84 粒，在两扇拱窗光柱内漂浮）
  const dustCount = 84;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeeds = [];
  for (let i = 0; i < dustCount; i++) {
    const winX = i % 2 === 0 ? -5.0 : 5.0;
    const bx = winX + (Math.random() - 0.5) * 4.4;
    const by = 0.5 + Math.random() * 4.8;
    const bz = -3.8 + Math.random() * 5.2;
    dustPos[i * 3] = bx;
    dustPos[i * 3 + 1] = by;
    dustPos[i * 3 + 2] = bz;
    dustSeeds.push({ bx, by, bz, sp: 0.35 + Math.random() * 0.65, ph: Math.random() * Math.PI * 2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff3cf,
    size: 0.22,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3.2 音乐盒螺旋金色音符与星辉粒子群（36 枚精灵，启动八音盒时螺旋升腾）
  const noteTex = createNoteSpriteTexture(THREE, tracker);
  const noteCount = 36;
  const noteSprites = [];
  for (let i = 0; i < noteCount; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: noteTex,
      color: i % 3 === 0 ? 0xfde68a : i % 3 === 1 ? 0xfff5d6 : 0xbae6fd,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.scale.setScalar(0.22 + (i % 4) * 0.045);
    group.add(sp);
    noteSprites.push({
      sp,
      mat: sm,
      phase: (i / noteCount) * Math.PI * 2,
      life: i / noteCount,
      radius: 0.35 + (i % 5) * 0.14,
      speed: 0.24 + (i % 4) * 0.045,
    });
  }

  // 3.3 魔力水珠虹彩水雾与晶屑粒子群（56 粒）
  const mistCount = 56;
  const mistPos = new Float32Array(mistCount * 3);
  const mistCols = new Float32Array(mistCount * 3);
  const mistSeeds = [];
  const tmpColor = new THREE.Color();
  for (let i = 0; i < mistCount; i++) {
    const ang = (i / mistCount) * Math.PI * 2;
    const rad = 0.28 + Math.random() * 1.12;
    const h = 0.2 + Math.random() * 2.1;
    mistPos[i * 3] = Math.cos(ang) * rad;
    mistPos[i * 3 + 1] = h;
    mistPos[i * 3 + 2] = Math.sin(ang) * rad;
    tmpColor.setHex(rainbowHexes[i % rainbowHexes.length]);
    mistCols[i * 3] = tmpColor.r;
    mistCols[i * 3 + 1] = tmpColor.g;
    mistCols[i * 3 + 2] = tmpColor.b;
    mistSeeds.push({ ang, rad, h, sp: 0.6 + Math.random() * 1.1, ph: Math.random() * Math.PI * 2 });
  }
  const mistGeo = tracker.geo(new THREE.BufferGeometry());
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  mistGeo.setAttribute('color', new THREE.BufferAttribute(mistCols, 3));
  const mistMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    size: 0.24,
    vertexColors: true,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const magicMistPoints = new THREE.Points(mistGeo, mistMat);
  magicZone.add(magicMistPoints);

  // 3.4 温奶瓷壶袅袅升腾的柔和奶香蒸汽精灵（12 枚）
  const steamSprites = [];
  for (let i = 0; i < 12; i++) {
    const stm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xfff8ee,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(stm);
    sp.scale.setScalar(0.18 + (i % 3) * 0.05);
    teaTable.add(sp);
    steamSprites.push({
      sp,
      mat: stm,
      life: i / 12,
      ox: i % 2 === 0 ? 0.2 : 0.38,
      oz: i % 2 === 0 ? -0.24 : -0.15,
      phase: i * 1.1,
    });
  }

  // 3.5 交互爆发星尘/爱心粒子池（44 枚，供摇篮风铃、手札与大白兔共享爆发）
  const heartTex = createHeartStarTexture(THREE, tracker);
  const burstPool = [];
  for (let i = 0; i < 44; i++) {
    const bm = tracker.mat(new THREE.SpriteMaterial({
      map: heartTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(bm);
    sp.visible = false;
    group.add(sp);
    burstPool.push({ sp, mat: bm, vx: 0, vy: 0, vz: 0, age: 10, maxAge: 1, baseScale: 0.26 });
  }

  let burstCursor = 0;
  function spawnBurst(x, y, z, count, colors, { speed = 1.4, upward = 1.6, scale = 0.28, life = 1.5 } = {}) {
    for (let i = 0; i < count; i++) {
      const p = burstPool[burstCursor % burstPool.length];
      burstCursor++;
      const a = Math.random() * Math.PI * 2;
      const rSpd = (0.35 + Math.random() * 0.85) * speed;
      p.sp.position.set(x + (Math.random() - 0.5) * 0.45, y + (Math.random() - 0.5) * 0.25, z + (Math.random() - 0.5) * 0.45);
      p.vx = Math.cos(a) * rSpd;
      p.vy = upward * (0.55 + Math.random() * 0.75);
      p.vz = Math.sin(a) * rSpd;
      p.age = 0;
      p.maxAge = life * (0.75 + Math.random() * 0.5);
      p.baseScale = scale * (0.75 + Math.random() * 0.6);
      p.mat.color.setHex(colors[i % colors.length]);
      p.mat.opacity = 1;
      p.sp.visible = true;
    }
  }

  // ==========================================================================
  // 阶段 4（创意化）：出口传送门 + 5 个深度 3D 状态驱动微交互 + 彩蛋 NPC
  // ==========================================================================

  // 4.1 严格按基准注册出口
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      parlor: { x: -12.8, z: 0.4, spawnX: -10.8, spawnZ: 0.6, radius: 1.9, color: 0xfde68a },
      hallway: { x: 12.8, z: 0.4, spawnX: 10.8, spawnZ: 0.6, radius: 1.9, color: 0x93c5fd },
    },
    SCENE_META.walkBounds
  );
  spawns.default = [0.0, 0.85];
  animatedMarkers.push(...portalMarkers);

  // 4.2 五大微交互状态变量
  const state = {
    musicPlaying: true,
    musicEnergy: 0.85,
    waterStage: 1, // 0: 微澜, 1: 晶珠成形, 2: 七彩折射星环
    waterSmooth: 1.0,
    cradleAngle: 0,
    cradleVel: 0.08,
    mobileSpinVel: 0.45,
    chairAngle: 0,
    chairVel: 0,
    journalPageIdx: 0,
    pageTurnProg: 1.0,
    journalGlow: 0,
    rabbitHopTime: 99,
    blockShake: 0,
  };

  const journalEntries = [
    '《索菲亚夫人的育儿手札 · 其一》：「今晨窗纱透进蜜金晨光，怀里的希尔维亚不哭不闹，只睁着那双像极了冬日晴空的澄蓝眼睛，好奇地打量床顶的星月风铃。」',
    '《索菲亚夫人的育儿手札 · 其二》：「贝蒂踮着脚把最喜欢的干花书签放在摇篮边，爱丽丝则抱着大白兔小声许愿——愿小妹妹永远不必背负沉重，平安长大。」',
    '《索菲亚夫人的育儿手札 · 其三》：「午后喂完温奶时，茶碗上竟然浮起了几颗亮晶晶的小水珠。小希尔维亚咯咯笑着伸出指尖去碰，那抹虹光映得整个育婴室像梦一样。」',
    '《索菲亚夫人的育儿手札 · 其四》：「公爵大人总说北境风雪漫长，但我只盼这间有暖阳、八音盒与柔软纱帐的小屋，能成为三个女儿一生回望时最温暖的港湾。」',
  ];

  // 为 5 个微交互放置金色交互光环
  const interDefs = [
    {
      id: 'music_box',
      label: '旋转黄铜星月音乐盒',
      prompt: '按 [E] 拨动黄铜星月音乐盒',
      x: 0.9,
      z: -1.2,
      radius: 1.95,
      onInteract(api) {
        state.musicPlaying = !state.musicPlaying;
        api.playSfx(state.musicPlaying ? 'chime' : 'wood');
        if (state.musicPlaying) {
          api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.8, x: 0.9, y: 2.0, z: -2.4 });
          spawnBurst(0.9, 1.5, -2.6, 14, [0xfde68a, 0xfff5c0, 0xbae6fd], { speed: 1.2, upward: 2.1, scale: 0.28, life: 1.7 });
          api.notify('拧紧黄铜发条，三层星月天体仪悠然旋起，澄澈的摇篮曲随金色音符光粒螺旋飘散。', 3800);
        } else {
          api.notify('轻轻按停黄铜发条，星月轨道缓缓定格，育婴室重归暖阳静谧。', 3000);
        }
      },
    },
    {
      id: 'water_drop_magic',
      label: '魔力初感·漂浮小水珠实验',
      prompt: '按 [E] 凝聚半空漂浮小水珠',
      x: 3.6,
      z: -0.5,
      radius: 2.05,
      onInteract(api) {
        state.waterStage = (state.waterStage + 1) % 3;
        if (state.waterStage === 1) {
          api.playSfx('water');
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.2, x: 3.6, y: 1.8, z: -1.8 });
          spawnBurst(3.6, 1.5, -1.8, 16, [0x93c5fd, 0xbae6fd, 0xe0f2fe], { speed: 1.3, upward: 1.5, scale: 0.25, life: 1.4 });
          api.notify('【凝聚阶段 II · 晶珠成形】水系魔力轻盈汇聚，六颗剔透小水珠悬空公转，地面泛起澄蓝波光！', 3800);
        } else if (state.waterStage === 2) {
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0x67e8f9, intensity: 6.2, x: 3.6, y: 2.1, z: -1.8 });
          spawnBurst(3.6, 1.65, -1.8, 22, rainbowHexes, { speed: 1.7, upward: 1.9, scale: 0.32, life: 1.8 });
          api.notify('【凝聚阶段 III · 七彩折射星环】双层棱镜水珠全数绽放！窗光穿透晶珠，在星云地毯上投出绚烂旋转的七彩虹光焦散！', 4400);
        } else {
          api.playSfx('water');
          spawnBurst(3.6, 1.45, -1.8, 12, [0xbae6fd, 0xffffff], { speed: 1.0, upward: 1.1, scale: 0.22, life: 1.2 });
          api.notify('【凝聚阶段 I · 静谧微澜】散去多余魔力，只留一滴澄净水珠在半空温柔呼吸。', 3200);
        }
      },
    },
    {
      id: 'cradle_chime',
      label: '轻摇蕾丝纱帐摇篮与星月风铃',
      prompt: '按 [E] 轻摇纱帐摇篮与星月风铃',
      x: -1.6,
      z: -1.3,
      radius: 2.05,
      onInteract(api) {
        const dir = state.cradleAngle >= 0 ? -1 : 1;
        state.cradleVel += dir * 0.62;
        state.mobileSpinVel = Math.min(5.2, state.mobileSpinVel + 2.8);
        api.playSfx('bell');
        api.playSfx('wind');
        api.triggerAtmospherePulse({ color: 0xfff1d0, intensity: 3.6, x: -1.6, y: 2.6, z: -2.8 });
        spawnBurst(-1.6, 2.55, -3.0, 16, [0xfef08a, 0xe0f2fe, 0xfbcfe8, 0xffffff], { speed: 1.1, upward: -0.35, scale: 0.26, life: 1.7 });
        api.notify('轻轻推动雪瓷摇篮，蕾丝纱帐如云浪轻拂，顶悬星月风铃叮当回旋，抖落一蓬细碎银金星尘。', 3800);
      },
    },
    {
      id: 'sophia_journal',
      label: '翻阅索菲亚夫人的育儿手札',
      prompt: '按 [E] 翻阅索菲亚夫人的育儿手札',
      x: -6.8,
      z: -1.2,
      radius: 2.05,
      onInteract(api) {
        const msg = journalEntries[state.journalPageIdx % journalEntries.length];
        state.journalPageIdx++;
        state.pageTurnProg = 0;
        state.journalGlow = 1.0;
        state.chairVel += 0.42;
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0xffd79e, intensity: 3.8, x: -6.6, y: 1.7, z: -2.6 });
        spawnBurst(-6.4, 1.25, -2.7, 12, [0xfde68a, 0xfff5db, 0xfbcfe8], { speed: 0.9, upward: 1.4, scale: 0.22, life: 1.4 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'plush_rabbit',
      label: '轻拍毛绒大白兔与彩色积木',
      prompt: '按 [E] 轻拍毛绒大白兔与积木塔',
      x: 7.4,
      z: -0.9,
      radius: 2.05,
      onInteract(api) {
        state.rabbitHopTime = 0;
        state.blockShake = 1.0;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xfbcfe8, intensity: 3.8, x: 7.4, y: 1.7, z: -2.2 });
        spawnBurst(7.05, 1.55, -2.25, 16, [0xf9a8d4, 0xfde68a, 0xffffff, 0x93c5fd], { speed: 1.2, upward: 2.0, scale: 0.3, life: 1.6 });
        api.notify('软绵绵的大白兔开心地晃起长耳朵蹦了蹦，旁边的彩色字母积木塔也跟着叮咚轻颤起来！', 3800);
      },
    },
  ];

  const interactables = interDefs.map((def) => {
    const mk = H.createFloorMarker(tracker, { color: 0xfde68a, radius: 0.62, isPortal: false });
    mk.group.position.set(def.x, 0, def.z);
    group.add(mk.group);
    animatedMarkers.push(mk);
    return def;
  });

  // 温馨彩蛋 NPC：幼年爱丽丝在右侧探索角陪伴（不遮挡出口与交互点）
  const npcs = [
    {
      spriteId: 'alice',
      name: '幼年爱丽丝',
      x: 9.6,
      z: 0.85,
      facing: -1,
      height: 1.98,
      greeting: '小希尔维亚今天也在盯着半空中亮晶晶的小水珠发呆吗？姐姐刚给你温好了蜂蜜牛奶，慢慢玩哦。',
    },
  ];

  // ==========================================================================
  // 实时主循环 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================

  const skyDawnTop = new THREE.Color(0x5b9ce6);
  const skyDawnMid = new THREE.Color(0xc8e4fc);
  const skyDawnHor = new THREE.Color(0xfff1dc);
  const skyDuskTop = new THREE.Color(0x3a3269);
  const skyDuskMid = new THREE.Color(0xc96b75);
  const skyDuskHor = new THREE.Color(0xffbe7d);
  const skyNightTop = new THREE.Color(0x09132c);
  const skyNightMid = new THREE.Color(0x162952);
  const skyNightHor = new THREE.Color(0x28406f);
  const workTop = new THREE.Color();
  const workMid = new THREE.Color();
  const workHor = new THREE.Color();

  function update(dt, elapsed, env) {
    const clampDt = Math.min(dt, 0.08);
    const sun = env.sunFactor ?? 1;
    const dusk = env.duskFactor ?? 0;
    const night = env.nightFactor ?? 0;
    const flash = env.lightningFlash ?? 0;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.25;

    // 1. 传送门与交互点地面光环旋转浮沉
    for (const m of animatedMarkers) m.update(elapsed);

    // 2. 窗外花园天幕、摇曳雪松与室内体积晨光束昼夜天气联动
    workTop.copy(skyDawnTop).lerp(skyDuskTop, dusk * 0.85).lerp(skyNightTop, night * 0.92);
    workMid.copy(skyDawnMid).lerp(skyDuskMid, dusk * 0.85).lerp(skyNightMid, night * 0.92);
    workHor.copy(skyDawnHor).lerp(skyDuskHor, dusk * 0.85).lerp(skyNightHor, night * 0.92);
    if (fog > 0.05) {
      const fogTint = night > 0.5 ? 0x3b4d70 : 0xdde7f3;
      workMid.lerp(tmpColor.setHex(fogTint), fog * 0.45);
      workHor.lerp(tmpColor.setHex(fogTint), fog * 0.55);
    }
    extSkyMat.uniforms.uTopCol.value.copy(workTop);
    extSkyMat.uniforms.uMidCol.value.copy(workMid);
    extSkyMat.uniforms.uHorCol.value.copy(workHor);
    extSkyMat.uniforms.uNight.value = night;
    extSkyMat.uniforms.uFlash.value = flash;
    extSkyMat.uniforms.uTime.value = elapsed;

    for (const tr of extTrees) tr.update(elapsed, env);

    const shaftColor = dusk > 0.42 ? 0xffbe82 : night > 0.5 ? 0x89c4ff : 0xfff1cc;
    const shaftOp = Math.max(0.05, (0.14 + sun * 0.14 + dusk * 0.15 + night * 0.07 + flash * 0.28) * (1 - fog * 0.35));
    for (const sh of shafts) sh.setState(shaftColor, shaftOp, elapsed);

    for (const gm of windowGlassMats) {
      gm.emissive.setHex(dusk > 0.42 ? 0xffb370 : night > 0.5 ? 0x7cb9ff : 0xffeec9);
      gm.emissiveIntensity = 0.14 + sun * 0.16 + dusk * 0.2 + flash * 1.4;
    }

    // 窗纱随风柔和飘拂
    for (const cs of curtainSheers) {
      cs.mesh.rotation.y = Math.sin(elapsed * (1.3 + wind * 2.1) + cs.phase) * (0.04 + wind * 0.12) * cs.side;
      cs.mesh.position.z = 0.18 + Math.sin(elapsed * 1.7 + cs.phase) * (0.02 + wind * 0.05);
    }

    // 3. 吊灯、壁灯与床头台灯昼夜暖光联动
    const lampBoost = 0.72 + dusk * 0.45 + night * 0.72 + fog * 0.2;
    mainChandelier.setBoost(lampBoost);
    mainChandelier.update(elapsed);
    for (const sc of sideChandeliers) {
      sc.setBoost(lampBoost * 0.9);
      sc.update(elapsed);
    }
    for (const wl of wallLights) {
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 7.4 + wl.phase);
      wl.bulbMat.emissiveIntensity = (0.8 + dusk * 0.8 + night * 1.15) * fl;
      wl.haloMat.opacity = Math.min(0.85, (0.28 + dusk * 0.28 + night * 0.4) * fl);
    }
    lampShadeMat.emissiveIntensity = 0.65 + dusk * 0.65 + night * 1.0 + state.journalGlow * 0.5;
    sophiaLampLight.intensity = 0.95 + dusk * 0.85 + night * 1.2 + state.journalGlow * 0.8;

    // 4. 摇篮阻尼谐振摇晃 + 蕾丝薄纱波动 + 星月风铃旋转
    const cradleAccel = -6.2 * state.cradleAngle - 1.35 * state.cradleVel + Math.sin(elapsed * 1.1) * 0.04;
    state.cradleVel += cradleAccel * clampDt;
    state.cradleAngle += state.cradleVel * clampDt;
    cradlePivot.rotation.z = state.cradleAngle;

    state.mobileSpinVel += (0.35 + wind * 0.45 - state.mobileSpinVel) * (1 - Math.exp(-clampDt * 0.9));
    mobileGroup.rotation.y += state.mobileSpinVel * clampDt;
    mobileGroup.rotation.z = Math.sin(elapsed * 2.2) * (0.025 + Math.abs(state.cradleAngle) * 0.5);
    for (let i = 0; i < mobileCharms.length; i++) {
      mobileCharms[i].rotation.y = elapsed * (1.5 + i * 0.35);
    }
    laceVeilMat.uniforms.uTime.value = elapsed;
    laceVeilMat.uniforms.uSway.value = 0.14 + wind * 0.38 + Math.abs(state.cradleVel) * 1.4;
    cradleLight.intensity = 1.05 + night * 0.55 + Math.abs(state.cradleVel) * 0.8;

    // 5. 【创意亮点①】黄铜星月音乐盒 3D 星轨运转 + 螺旋升腾金色音符粒子
    const targetMusic = state.musicPlaying ? 1.0 : 0.0;
    state.musicEnergy += (targetMusic - state.musicEnergy) * (1 - Math.exp(-clampDt * 2.8));
    if (state.musicEnergy > 0.005) {
      orbitRing1.rotation.y += clampDt * 1.45 * state.musicEnergy;
      orbitRing2.rotation.y -= clampDt * 0.92 * state.musicEnergy;
      orbitRing3.rotation.y += clampDt * 0.58 * state.musicEnergy;
      orreryRoot.position.y = 0.48 + Math.sin(elapsed * 2.4) * 0.025 * state.musicEnergy;
      windKeyGroup.rotation.x -= clampDt * 1.8 * state.musicEnergy;
    }
    mbCoreMat.emissiveIntensity = 0.28 + state.musicEnergy * (1.15 + 0.25 * Math.sin(elapsed * 4.2));
    musicBoxLight.intensity = 0.25 + state.musicEnergy * (1.45 + 0.25 * Math.sin(elapsed * 4.2));

    for (const ns of noteSprites) {
      ns.life = (ns.life + clampDt * ns.speed * (0.25 + state.musicEnergy * 1.15)) % 1.0;
      const h = ns.life * 2.45;
      const a = ns.phase + ns.life * Math.PI * 3.2;
      const rad = ns.radius * (0.65 + ns.life * 0.95);
      ns.sp.position.set(0.9 + Math.cos(a) * rad, 1.32 + h, -2.6 + Math.sin(a) * rad);
      const fade = Math.sin(ns.life * Math.PI);
      ns.mat.opacity = fade * state.musicEnergy * 0.88;
    }

    // 6. 【创意亮点②】魔力初感·漂浮七彩水珠集群与焦散光斑投影
    state.waterSmooth += (state.waterStage - state.waterSmooth) * (1 - Math.exp(-clampDt * 3.4));
    const ws = state.waterSmooth; // 0 .. 2
    const stage1K = THREE.MathUtils.clamp(ws, 0, 1);
    const stage2K = THREE.MathUtils.clamp(ws - 1, 0, 1);

    dropletCluster.position.y = 1.28 + ws * 0.24 + Math.sin(elapsed * 2.1) * 0.09;
    const dropScale = 0.72 + stage1K * 0.28 + stage2K * 0.24;
    mainDrop.scale.setScalar(dropScale * (1 + 0.05 * Math.sin(elapsed * 4.0)));
    mainDrop.rotation.y = elapsed * 0.9;
    mainDropMat.emissiveIntensity = 0.35 + ws * 0.55;
    mainDropHaloMat.opacity = 0.32 + ws * 0.32;
    mainDropHalo.scale.setScalar(1.0 + ws * 0.55);

    innerDropRing.scale.setScalar(Math.max(0.01, stage1K));
    innerDropRing.visible = stage1K > 0.04;
    innerDropRing.rotation.y = elapsed * (0.95 + stage2K * 0.65);
    innerArcMat.opacity = stage1K * 0.46;

    outerDropRing.scale.setScalar(Math.max(0.01, stage2K));
    outerDropRing.visible = stage2K > 0.04;
    outerDropRing.rotation.y = -elapsed * 0.78;
    outerDropRing.rotation.x = Math.sin(elapsed * 0.85) * 0.25;
    outerArcMat.opacity = stage2K * 0.52;

    causticMat.uniforms.uTime.value = elapsed;
    causticMat.uniforms.uPower.value = 0.2 + stage1K * 0.38 + stage2K * 0.52;
    causticMat.uniforms.uPrism.value = 0.15 + stage1K * 0.3 + stage2K * 0.55;
    magicDropLight.intensity = 0.45 + stage1K * 1.15 + stage2K * 1.55;
    magicDropLight.color.setHSL(0.56 + stage2K * 0.14 * Math.sin(elapsed * 1.4), 0.88, 0.72);

    // 魔力水雾晶屑粒子公转上升
    const mArr = mistGeo.attributes.position.array;
    const mSpd = 0.45 + ws * 0.85;
    for (let i = 0; i < mistCount; i++) {
      const s = mistSeeds[i];
      const a = s.ang + elapsed * s.sp * mSpd * 0.55;
      const r = s.rad * (0.52 + ws * 0.36);
      const y = ((s.h + elapsed * 0.32 * mSpd) % 2.4) + 0.18;
      mArr[i * 3] = Math.cos(a) * r;
      mArr[i * 3 + 1] = y;
      mArr[i * 3 + 2] = Math.sin(a) * r;
    }
    mistGeo.attributes.position.needsUpdate = true;
    mistMat.opacity = 0.24 + ws * 0.34;

    // 7. 索菲亚夫人育儿手札翻页与哺乳摇椅轻晃
    const chairAccel = -4.5 * state.chairAngle - 1.2 * state.chairVel + Math.sin(elapsed * 0.9) * 0.03;
    state.chairVel += chairAccel * clampDt;
    state.chairAngle += state.chairVel * clampDt;
    chairPivot.rotation.x = state.chairAngle;

    if (state.pageTurnProg < 1.0) {
      state.pageTurnProg = Math.min(1.0, state.pageTurnProg + clampDt * 1.85);
      const ease = state.pageTurnProg < 0.5
        ? 2 * state.pageTurnProg * state.pageTurnProg
        : 1 - Math.pow(-2 * state.pageTurnProg + 2, 2) / 2;
      turningLeafPivot.rotation.z = ease * Math.PI;
    } else {
      turningLeafPivot.rotation.z = 0.04 + Math.sin(elapsed * 1.8) * 0.025;
    }
    state.journalGlow = Math.max(0, state.journalGlow - clampDt * 0.85);
    jPageMat.emissiveIntensity = 0.12 + state.journalGlow * 0.65;

    // 8. 毛绒大白兔开心弹跳、长耳摇晃与积木塔童趣微颤
    if (state.rabbitHopTime < 1.2) {
      state.rabbitHopTime += clampDt;
      const t = state.rabbitHopTime;
      const hop = Math.abs(Math.sin(t * Math.PI * 2.5)) * Math.exp(-t * 2.0) * 0.42;
      rabbitGroup.position.y = 0.03 + hop;
      rHeadGroup.rotation.z = Math.sin(t * 14) * Math.exp(-t * 1.8) * 0.2;
      for (const e of rabbitEars) {
        e.pivot.rotation.z = e.baseZ + Math.sin(t * 18 + e.side) * Math.exp(-t * 1.6) * 0.34;
      }
    } else {
      rabbitGroup.position.y = 0.03;
      rHeadGroup.rotation.z = Math.sin(elapsed * 1.2) * 0.035;
      for (const e of rabbitEars) {
        e.pivot.rotation.z = e.baseZ + Math.sin(elapsed * 1.8 + e.side) * 0.04;
      }
    }
    if (state.blockShake > 0.01) {
      state.blockShake = Math.max(0, state.blockShake - clampDt * 1.35);
      for (let i = 0; i < towerBlocks.length; i++) {
        const tb = towerBlocks[i];
        tb.mesh.position.y = tb.baseY + Math.abs(Math.sin(elapsed * 22 + i * 0.9)) * state.blockShake * 0.045;
        tb.mesh.rotation.y = tb.baseRy + Math.sin(elapsed * 19 + i) * state.blockShake * 0.12;
      }
    }
    // 小木马极柔和的微风轻摆
    ponyGroup.rotation.z = Math.sin(elapsed * 1.45) * 0.035;

    // 9. 暖阳尘埃粒子浮沉与色温联动
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const ds = dustSeeds[i];
      dArr[i * 3] = ds.bx + Math.sin(elapsed * ds.sp + ds.ph) * 0.35;
      dArr[i * 3 + 1] = ds.by + Math.cos(elapsed * ds.sp * 0.8 + ds.ph) * 0.28;
      dArr[i * 3 + 2] = ds.bz + Math.sin(elapsed * ds.sp * 0.6 - ds.ph) * 0.25;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.color.setHex(dusk > 0.42 ? 0xffcfa0 : night > 0.5 ? 0xb8dcff : 0xfff5d6);
    dustMat.opacity = 0.38 + sun * 0.32 + dusk * 0.22;

    // 10. 温奶白瓷壶暖雾蒸汽袅袅升腾
    for (const st of steamSprites) {
      st.life = (st.life + clampDt * 0.34) % 1.0;
      const y = 1.16 + st.life * 0.72;
      const driftX = Math.sin(elapsed * 1.6 + st.phase) * 0.05 * st.life;
      const driftZ = Math.cos(elapsed * 1.3 + st.phase) * 0.04 * st.life;
      st.sp.position.set(st.ox + driftX, y, st.oz + driftZ);
      st.sp.scale.setScalar(0.16 + st.life * 0.24);
      st.mat.opacity = Math.sin(st.life * Math.PI) * 0.28;
    }

    // 11. 交互爆发粒子池更新
    for (const p of burstPool) {
      if (!p.sp.visible) continue;
      p.age += clampDt;
      if (p.age >= p.maxAge) {
        p.sp.visible = false;
        continue;
      }
      const k = p.age / p.maxAge;
      p.sp.position.x += p.vx * clampDt;
      p.sp.position.y += p.vy * clampDt;
      p.sp.position.z += p.vz * clampDt;
      p.vy -= 0.75 * clampDt;
      p.vx *= 0.985;
      p.vz *= 0.985;
      p.mat.opacity = Math.sin(k * Math.PI);
      p.sp.scale.setScalar(p.baseScale * (0.7 + k * 0.6));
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
global.__WORLD3D_SCENES__["nursery"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
