(function(global){
'use strict';
/**
 * scenes/beach.js
 * 《转生千金～到了异世界就要悠闲地生活》 Squad 4 旗舰标杆场景
 * 领地海崖 · 海滨别墅与月虹灯塔 (Vesteria Coastal Cliff · Seaside Villa & Moonbow Lighthouse)
 *
 * 五阶段电影级打磨：
 *  1. 精制：无垠镜面月海、层理海蚀悬崖与天然拱门海蚀岩崖群、西/中/东全景海崖长卷与权威出口
 *  2. 再精细化：雪白科林斯海滨别墅露台、温暖浅木白石观贝栈台与白沙贝壳湾、720株金蓝野花草甸与浅橡木栏、右侧黄金位白蓝条纹月虹灯塔、5张自绘专属Canvas纹理
 *  3. 高质量化：雨天石板湿润PBR动态反光、全量昼夜与雷暴响应、自定义GLSL拍岸白沫/压实银白月光海道/银蓝月光轮廓海蚀岩崖/旋转体积光束/月虹海面极光带、6盏PointLight精准控算
 *  4. 创意化：5大高质感微交互（灯塔旋转体积光束3频调频、5枚月虹螺凌空汇入3D星链、崖边凭风唤浪与海鸥俯冲、露台晚宴6风灯级联点亮、双石灯笼祈风花瓣海风）+ 艾丽丝彩蛋
 *  5. 检查：1920×1080 黄金构图精修（开局灯塔与旋转光束壮丽入镜、观贝栈台去黑提暖、海蚀岩崖月光轮廓升级、清退杂乱支架与巨大花瓣）、全资源 tracker 严格托管与释放，node --check 零语法错误
 */

const SCENE_META = {
  id: 'beach',
  leafType: 'crystal',
  walkBounds: { minX: -22.5, maxX: 22.5, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 5.2, dist: 16.2, fov: 40, lookY: 2.9, minX: -16.8, maxX: 16.8 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['海崖灯塔·旋转体积光束调频', '月虹螺贝壳拾遗星链'],
};

/* ============================================================================
 * 确定性伪随机数与专属 Canvas PBR 纹理绘制器（严格仅将自建纹理纳入 tracker）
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

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCustomTex(THREE, tracker, canvas, { rx = 1, ry = 1, repeat = true, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if (srgb && 'SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 1. 海崖青翠草甸肌理（苔藓、草叶纤维与细碎花斑） */
function createCliffGrassTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(80411);

  ctx.fillStyle = '#2d5c37';
  ctx.fillRect(0, 0, sz, sz);

  // 柔和苔藓与海风草斑块
  for (let i = 0; i < 160; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 18 + rng() * 54;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const tone = rng();
    if (tone < 0.45) {
      g.addColorStop(0, 'rgba(66, 134, 72, 0.45)');
    } else if (tone < 0.8) {
      g.addColorStop(0, 'rgba(34, 76, 46, 0.45)');
    } else {
      g.addColorStop(0, 'rgba(98, 136, 78, 0.34)');
    }
    g.addColorStop(1, 'rgba(45, 92, 55, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细密草茎笔触
  for (let i = 0; i < 2400; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const len = 5 + rng() * 11;
    const ang = -Math.PI * 0.5 + (rng() - 0.5) * 0.7;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(94, 164, 90, 0.35)' : 'rgba(24, 58, 34, 0.38)';
    ctx.lineWidth = 1.2 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 点缀细碎金黄与天蓝野花底点
  const dots = ['#fef08a', '#7dd3fc', '#fde047', '#e0f2fe'];
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = dots[Math.floor(rng() * dots.length)];
    ctx.globalAlpha = 0.45 + rng() * 0.4;
    ctx.beginPath();
    ctx.arc(rng() * sz, rng() * sz, 1.5 + rng() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return finalizeCustomTex(THREE, tracker, c, { rx: 6, ry: 3 });
}

/** 2. 细腻淡金白沙贝壳滩肌理（潮汐沙纹与珠母细砂） */
function createShellSandTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(21977);

  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0, '#cfc2ab');
  grad.addColorStop(0.5, '#e6dcc8');
  grad.addColorStop(1, '#ede5d5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 风吹潮汐柔波纹
  for (let y = 0; y < sz; y += 14) {
    ctx.strokeStyle = 'rgba(170, 152, 126, 0.22)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let x = 0; x <= sz; x += 24) {
      const wy = y + Math.sin((x / sz) * Math.PI * 4 + y * 0.05) * 4.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // 细砂颗粒与珍珠贝母反光微粒
  for (let i = 0; i < 3600; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const v = rng();
    ctx.fillStyle = v > 0.85
      ? 'rgba(255, 252, 245, 0.55)'
      : v > 0.4
        ? 'rgba(190, 174, 146, 0.3)'
        : 'rgba(136, 124, 106, 0.24)';
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeCustomTex(THREE, tracker, c, { rx: 3, ry: 2 });
}

/** 3. 玄武岩层理海蚀悬崖纹理（岩层节理、海盐白霜与崖苔） */
function createBasaltCliffTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(55903);

  ctx.fillStyle = '#404856';
  ctx.fillRect(0, 0, sz, sz);

  // 水平层理岩带
  for (let y = 0; y < sz; y += 16) {
    const h = 10 + rng() * 14;
    const tone = 54 + Math.floor((rng() - 0.5) * 28);
    ctx.fillStyle = `rgb(${tone + 4}, ${tone + 8}, ${tone + 18})`;
    ctx.fillRect(0, y, sz, h);
    ctx.fillStyle = 'rgba(15, 20, 30, 0.42)';
    ctx.fillRect(0, y + h - 2, sz, 2.5);
  }

  // 垂直玄武岩柱状裂隙
  for (let i = 0; i < 48; i++) {
    const x = rng() * sz;
    ctx.strokeStyle = 'rgba(18, 24, 34, 0.52)';
    ctx.lineWidth = 1.5 + rng() * 2.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    let cx = x;
    for (let y = 0; y <= sz; y += 32) {
      cx += (rng() - 0.5) * 9;
      ctx.lineTo(cx, y);
    }
    ctx.stroke();
  }

  // 海风盐霜高光与顶部翠苔渗透
  for (let i = 0; i < 900; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    ctx.fillStyle = y < sz * 0.24
      ? 'rgba(72, 118, 76, 0.28)'
      : 'rgba(205, 218, 235, 0.12)';
    ctx.fillRect(x, y, 4 + rng() * 8, 2 + rng() * 4);
  }

  return finalizeCustomTex(THREE, tracker, c, { rx: 5, ry: 2 });
}

/** 4. 经典海崖灯塔白蓝条纹石砌纹理（雪白石灰岩与海皇蓝石材环带） */
function createLighthouseStripeTex(THREE, tracker) {
  const w = 512;
  const h = 512;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = makeRng(77123);

  // 5 条水平环带：白 - 深海蓝 - 白 - 深海蓝 - 白
  const bands = [
    { y0: 0, y1: 112, col: [232, 238, 246] },
    { y0: 112, y1: 214, col: [33, 76, 134] },
    { y0: 214, y1: 316, col: [230, 236, 244] },
    { y0: 316, y1: 416, col: [30, 68, 122] },
    { y0: 416, y1: 512, col: [222, 230, 240] },
  ];

  const rows = 20;
  const rh = h / rows;
  const cols = 10;
  const cw = w / cols;

  for (let r = 0; r < rows; r++) {
    const ry = r * rh;
    const midY = ry + rh * 0.5;
    const band = bands.find((b) => midY >= b.y0 && midY <= b.y1) || bands[0];
    const off = (r % 2) * cw * 0.5;
    for (let k = -1; k <= cols; k++) {
      const jitter = (rng() - 0.5) * 18;
      const rr = Math.min(250, Math.max(16, band.col[0] + jitter));
      const gg = Math.min(250, Math.max(24, band.col[1] + jitter));
      const bb = Math.min(255, Math.max(42, band.col[2] + jitter));
      ctx.fillStyle = `rgb(${rr}, ${gg}, ${bb})`;
      ctx.fillRect(k * cw + off + 1.5, ry + 1.5, cw - 3, rh - 3);
      // 石缝微暗
      ctx.strokeStyle = 'rgba(20, 30, 48, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(k * cw + off + 1, ry + 1, cw - 2, rh - 2);
    }
  }

  // 海盐风化微斑
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(18, 32, 54, 0.09)';
    ctx.fillRect(rng() * w, rng() * h, 3 + rng() * 9, 2 + rng() * 5);
  }

  return finalizeCustomTex(THREE, tracker, c, { rx: 2, ry: 1 });
}

/** 5. 维斯特利亚公爵府冰蓝海浪家徽挂旗纹理 */
function createCrestBannerTex(THREE, tracker) {
  const w = 256;
  const h = 512;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#163c78');
  bg.addColorStop(0.55, '#1e539e');
  bg.addColorStop(1, '#102a56');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 香槟金双线边框
  ctx.strokeStyle = '#ebd082';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // 中央雪瓷六芒星冰晶纹章
  const cx = w * 0.5;
  const cy = h * 0.42;
  ctx.strokeStyle = '#dbeafe';
  ctx.lineWidth = 6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 66, cy + Math.sin(a) * 66);
    ctx.stroke();
  }
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5d67e';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 下方海浪金饰线
  ctx.strokeStyle = '#f5d67e';
  ctx.lineWidth = 4;
  for (let row = 0; row < 2; row++) {
    const baseY = 345 + row * 28;
    ctx.beginPath();
    for (let x = 44; x <= w - 44; x += 8) {
      const y = baseY + Math.sin((x - 44) * 0.12) * 8;
      if (x === 44) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return finalizeCustomTex(THREE, tracker, c, { repeat: false });
}

/* ============================================================================
 * 精雕螺旋月虹螺 3D 构造器（用于沙滩拾遗与半空星链纪念品）
 * ============================================================================ */
function createConchShellMesh(THREE, tracker, { scale = 1.0, tint = 0xfef3c7, emissive = 0x7dd3fc } = {}) {
  const g = new THREE.Group();
  const shellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: tint,
    emissive,
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  }));

  // 逐级收窄的 5 层螺旋贝壳涡旋，立体感细腻
  const whorls = [
    [0.0, 0.0, 0.22, 0.24],
    [0.14, 0.04, 0.16, 0.18],
    [0.25, 0.07, 0.11, 0.14],
    [0.33, 0.09, 0.075, 0.11],
    [0.39, 0.10, 0.045, 0.09],
  ];
  whorls.forEach(([ox, oy, r, len], idx) => {
    const seg = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(r, 12, 10)),
      shellMat
    );
    seg.scale.set(1.25, 0.92, 0.96);
    seg.position.set(ox, oy, 0);
    seg.rotation.z = idx * 0.18;
    g.add(seg);

    // 壳唇金色旋脊环
    if (idx < 3) {
      const ridge = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(r * 0.96, 0.018, 6, 14)),
        shellMat
      );
      ridge.position.set(ox - len * 0.18, oy, 0);
      ridge.rotation.y = Math.PI * 0.5;
      g.add(ridge);
    }
  });

  // 贝壳螺口内腔珠母光泽唇片
  const lip = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.18, 0.3, 10)),
    shellMat
  );
  lip.rotation.z = Math.PI * 0.52;
  lip.position.set(-0.18, -0.02, 0.02);
  g.add(lip);

  g.scale.setScalar(scale);
  return { group: g, mat: shellMat };
}

/* ============================================================================
 * 优雅双翼 3D 海鸥构造器
 * ============================================================================ */
function createSeagull(THREE, tracker, scale = 1.0) {
  const g = new THREE.Group();
  const whiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0x3b5984,
    emissiveIntensity: 0.22,
    roughness: 0.55,
  }));
  const tipMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
  }));

  const body = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.56, 6)), whiteMat);
  body.rotation.x = Math.PI * 0.5;
  g.add(body);

  const wingGeoInner = tracker.geo(new THREE.BoxGeometry(0.46, 0.035, 0.18));
  const wingGeoOuter = tracker.geo(new THREE.BoxGeometry(0.32, 0.028, 0.12));

  const leftPivot = new THREE.Group();
  leftPivot.position.set(-0.06, 0.02, 0);
  const lIn = new THREE.Mesh(wingGeoInner, whiteMat);
  lIn.position.x = -0.22;
  const lOut = new THREE.Mesh(wingGeoOuter, tipMat);
  lOut.position.set(-0.56, -0.02, 0.03);
  lOut.rotation.z = -0.18;
  leftPivot.add(lIn, lOut);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(0.06, 0.02, 0);
  const rIn = new THREE.Mesh(wingGeoInner, whiteMat);
  rIn.position.x = 0.22;
  const rOut = new THREE.Mesh(wingGeoOuter, tipMat);
  rOut.position.set(0.56, -0.02, 0.03);
  rOut.rotation.z = 0.18;
  rightPivot.add(rIn, rOut);

  g.add(leftPivot, rightPivot);
  g.scale.setScalar(scale);
  return { group: g, leftPivot, rightPivot };
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 安全克隆 worldTex 共享贴图以设置独立 repeat（严禁把原始 worldTex 直接加入 tracker.tex）
  const cloneWorldTex = (baseTex, rx = 1, ry = 1) => {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };

  // 动态响应集合
  const rainReactiveMats = []; // 雨天石板/露台粗糙度响应
  const customUpdaters = [];
  const floorMarkers = [];

  // 自绘 5 张高精细专属纹理
  const cliffGrassTex = createCliffGrassTex(THREE, tracker);
  const shellSandTex = createShellSandTex(THREE, tracker);
  const basaltCliffTex = createBasaltCliffTex(THREE, tracker);
  const lighthouseStripeTex = createLighthouseStripeTex(THREE, tracker);
  const crestBannerTex = createCrestBannerTex(THREE, tracker);

  // 共享复用材质（全数经由 tracker.mat 托管）
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(worldTex.stoneWall('porcelain'), 3, 2),
    color: 0xf4f8ff,
    roughness: 0.62,
    metalness: 0.05,
  }));
  const porcelainTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fc,
    roughness: 0.48,
    metalness: 0.08,
  }));
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(worldTex.slateRoof('#1d3f6e'), 4, 2),
    color: 0xbfd8fa,
    roughness: 0.56,
    metalness: 0.14,
  }));
  const basaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: basaltCliffTex,
    color: 0x8ea2be,
    emissive: 0x16243b,
    emissiveIntensity: 0.24,
    roughness: 0.84,
    metalness: 0.08,
  }));
  const weatheredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(worldTex.woodPlanks('warm').map, 2, 1),
    color: 0xcbb69e,
    emissive: 0x2b2117,
    emissiveIntensity: 0.16,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const warmBoardwalkMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(worldTex.woodPlanks('warm').map, 3, 2),
    color: 0xe6cda8,
    emissive: 0x42301b,
    emissiveIntensity: 0.22,
    roughness: 0.68,
    metalness: 0.05,
  }));
  rainReactiveMats.push({ mat: warmBoardwalkMat, dryR: 0.68, wetR: 0.24 });

  // 银蓝月光轮廓边缘光自然海蚀礁岩材质（消除死黑烟囱，凸显层次感与月夜轮廓）
  const moonlitReefMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: basaltCliffTex },
      uTime: { value: 0 },
      uNight: { value: 1.0 },
      uDusk: { value: 0.0 },
      uSun: { value: 0.0 },
      uFlash: { value: 0.0 },
      uRimColor: { value: new THREE.Color(0x93c5fd) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 mv = viewMatrix * wp;
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uNight;
      uniform float uDusk;
      uniform float uSun;
      uniform float uFlash;
      uniform vec3 uRimColor;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewPos);
        vec3 texCol = texture2D(uMap, vUv * vec2(1.4, 1.2)).rgb;

        // 柔和多方向受光：右上后月光主照 + 暖海天漫反射，杜绝发黑死块
        vec3 moonDir = normalize(vec3(0.42, 0.76, -0.48));
        float ndl = max(0.0, dot(N, moonDir));
        float upFace = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
        float wetBand = 1.0 - smoothstep(-3.4, -1.6, vWorldPos.y);
        float strata = 0.88 + 0.12 * sin(vWorldPos.y * 3.8 + vWorldPos.x * 0.45);

        vec3 nightBase = mix(vec3(0.16, 0.23, 0.36), vec3(0.32, 0.44, 0.62), upFace * 0.72 + ndl * 0.48);
        vec3 duskBase = mix(vec3(0.28, 0.24, 0.34), vec3(0.64, 0.46, 0.44), upFace * 0.65 + ndl * 0.5);
        vec3 dayBase = mix(vec3(0.34, 0.41, 0.49), vec3(0.66, 0.72, 0.78), upFace * 0.7 + ndl * 0.5);
        vec3 litBase = nightBase * uNight + duskBase * uDusk + dayBase * uSun;
        litBase = mix(litBase, nightBase, clamp(1.0 - (uNight + uDusk + uSun), 0.0, 1.0));

        vec3 col = mix(texCol * 0.95, texCol * litBase * 2.15, 0.84) * strata;
        // 潮湿礁底加深微带水光
        col *= (1.0 - wetBand * 0.26);

        // 顶部自然银蓝月光轮廓边缘光（Fresnel Rim + 顶面月华高光）
        float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.25);
        float topRim = smoothstep(-2.4, 3.0, vWorldPos.y) * (0.45 + 0.55 * upFace);
        vec3 rimTint = mix(uRimColor, vec3(1.0, 0.84, 0.66), uDusk * 0.75);
        col += rimTint * (fresnel * 0.72 + pow(max(0.0, dot(N, moonDir)), 2.6) * 0.34) * topRim;

        // 远景薄雾轻度融和与闪电提亮
        float distFade = clamp((-vWorldPos.z - 12.0) / 48.0, 0.0, 0.52);
        vec3 fogTint = mix(vec3(0.11, 0.18, 0.33), vec3(0.65, 0.48, 0.5), uDusk * 0.65);
        col = mix(col, fogTint, distFade);
        col += vec3(0.65, 0.78, 1.0) * uFlash * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2332,
    roughness: 0.36,
    metalness: 0.84,
  }));
  const verdigrisMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a6966,
    roughness: 0.42,
    metalness: 0.52,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.28,
    metalness: 0.85,
  }));
  const wetStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(worldTex.wetCobble().map, 4, 2),
    roughnessMap: cloneWorldTex(worldTex.wetCobble().roughnessMap, 4, 2),
    color: 0xdce6f5,
    roughness: 0.72,
    metalness: 0.12,
  }));
  rainReactiveMats.push({ mat: wetStoneMat, dryR: 0.74, wetR: 0.16 });

  const pathSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cedd,
    roughness: 0.78,
    metalness: 0.08,
  }));
  rainReactiveMats.push({ mat: pathSlateMat, dryR: 0.78, wetR: 0.18 });

  /* ==========================================================================
   * 阶段一 · 精制：无垠镜面月海、拍岸白沫 Shader、海蚀悬崖与海蚀拱门礁石群
   * ========================================================================== */

  // 1.1 宏大动态镜面月光大海（铺展在悬崖北侧 z: -4 ~ -70, y: -3.4）
  const water = H.createWaterPlane(tracker, {
    width: 122,
    depth: 66,
    deepColor: 0x051633,
    shallowColor: 0x13427a,
    moonPath: false,
  });
  water.mesh.position.set(0, -3.4, -37.2);
  group.add(water.mesh);

  // 1.1b 压实波光粼粼的银白月光海道（自定义高精碎银波光 Shader，精准衔接明月与海浪）
  const moonRoadMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.92 },
      uColorCore: { value: new THREE.Color(0xf4f9ff) },
      uColorEdge: { value: new THREE.Color(0x93c5fd) },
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
      uniform float uIntensity;
      uniform vec3 uColorCore;
      uniform vec3 uColorEdge;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      void main() {
        // vUv.y: 0 近海 -> 1 远海，月道由远及近自然收束再轻柔散开
        float y = vUv.y;
        float centerShift = sin(y * 14.0 - uTime * 1.1) * 0.018 + (y - 0.5) * 0.14;
        float halfW = mix(0.24, 0.085, smoothstep(0.0, 0.92, y));
        float dx = abs(vUv.x - 0.5 - centerShift) / halfW;

        // 压实核心银白光带 + 细腻横向碎银浪鳞
        float envelope = exp(-dx * dx * 2.65);
        float coreBand = exp(-dx * dx * 8.5);
        float waveA = sin(y * 140.0 - uTime * 3.8 + sin(vUv.x * 26.0 + uTime * 1.4) * 1.6) * 0.5 + 0.5;
        float waveB = sin(y * 230.0 - uTime * 5.2 - vUv.x * 18.0) * 0.5 + 0.5;
        float ripples = pow(waveA * 0.62 + waveB * 0.38, 2.35);

        // 零星跳跃的碎银高光微点
        vec2 cell = floor(vec2(vUv.x * 64.0, y * 130.0 - uTime * 2.6));
        float sp = step(0.86, hash(cell)) * pow(waveA, 1.6) * envelope;

        float fadeY = smoothstep(0.0, 0.14, y) * smoothstep(1.0, 0.86, y);
        vec3 col = mix(uColorEdge, uColorCore, clamp(coreBand * 0.85 + ripples * 0.35, 0.0, 1.0));
        float alpha = (envelope * (0.16 + ripples * 0.68) + coreBand * 0.24 + sp * 0.55) * fadeY * uIntensity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
  }));
  const moonRoadGeo = tracker.geo(new THREE.PlaneGeometry(24, 56, 8, 24));
  moonRoadGeo.rotateX(-Math.PI * 0.5);
  const moonRoadMesh = new THREE.Mesh(moonRoadGeo, moonRoadMat);
  moonRoadMesh.position.set(5.4, -3.28, -36.5);
  group.add(moonRoadMesh);

  // 1.2 海岸线动态拍岸白沫波浪带（自定义 GLSL Shader，呼吸涌动轻拍礁底）
  const foamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.25 },
      uColor: { value: new THREE.Color(0xcceeff) },
      uOpacity: { value: 0.56 },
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
      uniform float uWind;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float speed = 1.25 + uWind * 1.6;
        float surge = sin(vUv.x * 26.0 + uTime * speed) * 0.12 + cos(vUv.x * 13.0 - uTime * 0.9) * 0.09;
        float band1 = exp(-pow((vUv.y - (0.32 + surge)) * 6.5, 2.0));
        float band2 = exp(-pow((vUv.y - (0.68 - surge * 0.8)) * 5.2, 2.0)) * 0.72;
        float lace = 0.62 + 0.38 * sin(vUv.x * 84.0 - uTime * 2.6) * cos(vUv.y * 28.0 + uTime * 1.9);
        float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float alpha = (band1 + band2) * lace * edgeX * uOpacity;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.9));
      }
    `,
  }));
  const coastFoamGeo = tracker.geo(new THREE.PlaneGeometry(58, 7.6, 32, 4));
  coastFoamGeo.rotateX(-Math.PI * 0.5);
  const coastFoam = new THREE.Mesh(coastFoamGeo, foamMat);
  coastFoam.position.set(1.5, -3.26, -8.4);
  group.add(coastFoam);

  // 1.3 远海水平线月虹极光倒影带（灯塔魔导调频后点亮天海辉映！）
  const horizonAuroraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.14 },
      uColA: { value: new THREE.Color(0x38bdf8) },
      uColB: { value: new THREE.Color(0xa78bfa) },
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
      uniform float uIntensity;
      uniform vec3 uColA;
      uniform vec3 uColB;
      varying vec2 vUv;
      void main() {
        float xFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float yFade = exp(-pow((vUv.y - 0.5) * 3.8, 2.0));
        float wave = 0.5 + 0.5 * sin(vUv.x * 22.0 - uTime * 1.4 + sin(vUv.x * 7.0 + uTime * 0.6));
        float shimmer = 0.72 + 0.28 * sin(vUv.x * 64.0 + uTime * 3.2);
        vec3 col = mix(uColA, uColB, 0.35 + 0.45 * sin(vUv.x * 8.0 + uTime * 0.7));
        float alpha = xFade * yFade * wave * shimmer * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const horizonAuroraGeo = tracker.geo(new THREE.PlaneGeometry(92, 11));
  horizonAuroraGeo.rotateX(-Math.PI * 0.5);
  const horizonAurora = new THREE.Mesh(horizonAuroraGeo, horizonAuroraMat);
  horizonAurora.position.set(2, -3.22, -46);
  group.add(horizonAurora);

  // 1.4 远海群岛剪影与巡航孤帆
  const islandMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162442,
    roughness: 0.95,
    metalness: 0.02,
  }));
  const islandSpecs = [
    [-34, -2.5, -56, 15, 5.2, 6],
    [-16, -2.7, -60, 12, 3.8, 5],
    [24, -2.6, -58, 18, 6.0, 7],
    [42, -2.4, -54, 14, 4.6, 6],
  ];
  islandSpecs.forEach(([x, y, z, rx, ry, rz]) => {
    const isl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1, 1, 7)), islandMat);
    isl.scale.set(rx, ry, rz);
    isl.position.set(x, y + ry * 0.2, z);
    group.add(isl);
  });

  // 远航孤帆剪影（带暖黄桅灯缓慢滑过远海）
  const shipGroup = new THREE.Group();
  const hull = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.6, 0.55, 0.85)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a2236, roughness: 0.85 }))
  );
  const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.05, 2.7, 6)), weatheredWoodMat);
  mast.position.y = 1.45;
  const sail = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.5, 2.0)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbe6f6, side: THREE.DoubleSide, roughness: 0.78 }))
  );
  sail.position.set(0.15, 1.55, 0.06);
  const mastLampMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd27d,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mastLamp = new THREE.Sprite(mastLampMat);
  mastLamp.position.set(0, 2.75, 0);
  mastLamp.scale.set(1.25, 1.25, 1);
  shipGroup.add(hull, mast, sail, mastLamp);
  shipGroup.position.set(-14, -3.1, -38);
  group.add(shipGroup);

  // 1.5 自然起伏海蚀岩崖与礁石群（带银蓝月光轮廓边缘光、层次岩岭、天然海蚀穹门与浪花光环）
  const seaStacksGroup = new THREE.Group();
  const reefHaloMats = [];
  const createReefHalo = (x, z, scaleX, scaleZ) => {
    const m = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xcbe9ff,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.75, 1.25, 24)), m);
    ring.rotation.x = -Math.PI * 0.5;
    ring.scale.set(scaleX, scaleZ, 1);
    ring.position.set(x, -3.27, z);
    seaStacksGroup.add(ring);
    reefHaloMats.push({ mat: m, mesh: ring, baseSX: scaleX, baseSZ: scaleZ, phase: x * 0.7 });
  };

  // 有机多面层理海蚀礁岩几何构造器（不规则起伏岩体，彻底告别圆锥/方盒机械感）
  const makeSculptedRockGeo = (rx, ry, rz, seed) => {
    const geo = new THREE.IcosahedronGeometry(1.0, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const strata = 1.0 + 0.14 * Math.sin(y * 7.2 + seed) + 0.11 * Math.cos(x * 4.6 - z * 3.8 + seed * 1.7);
      const ridge = 1.0 + 0.12 * Math.sin((x + z) * 5.2 + seed * 2.3);
      // 底部宽稳入海，顶部微微收束自然成脊
      const taper = y > 0 ? (1.0 - y * 0.28) : (1.0 + Math.abs(y) * 0.22);
      x *= rx * strata * taper;
      y *= ry * (y < 0 ? 0.72 : 1.0) * ridge;
      z *= rz * strata * taper;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return tracker.geo(geo);
  };

  const reefMossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x356b4d,
    emissive: 0x17352c,
    emissiveIntensity: 0.28,
    roughness: 0.88,
    flatShading: true,
  }));

  // (a) 优雅的天然海蚀穹门礁崖（弧形连贯石拱，多块起伏岩脊无缝衔合，无门字方盒与柱顶怪树）
  const archReef = new THREE.Group();
  archReef.position.set(1.6, -3.45, -21.8);
  const archNodes = [
    { x: -3.2, y: 1.5, z: 0.35, rx: 2.35, ry: 2.25, rz: 1.85, s: 1.1 },
    { x: -2.55, y: 3.35, z: 0.1, rx: 1.65, ry: 2.1, rz: 1.45, s: 2.4 },
    { x: -1.35, y: 4.85, z: -0.05, rx: 1.65, ry: 1.25, rz: 1.35, s: 3.7 },
    { x: 0.15, y: 5.35, z: -0.1, rx: 1.95, ry: 1.12, rz: 1.38, s: 4.9 },
    { x: 1.65, y: 4.65, z: -0.18, rx: 1.6, ry: 1.35, rz: 1.35, s: 6.2 },
    { x: 2.75, y: 3.05, z: -0.25, rx: 1.85, ry: 2.25, rz: 1.55, s: 7.5 },
    { x: 3.8, y: 1.35, z: -0.35, rx: 2.65, ry: 2.15, rz: 2.05, s: 8.8 },
    // 两侧低矮伸入海面的斜卧礁尾，形成优美山岭流线
    { x: -5.3, y: 0.65, z: 0.75, rx: 2.15, ry: 1.05, rz: 1.55, s: 9.4 },
    { x: 6.1, y: 0.72, z: -0.65, rx: 2.45, ry: 1.18, rz: 1.75, s: 10.6 },
  ];
  archNodes.forEach((n) => {
    const rock = new THREE.Mesh(makeSculptedRockGeo(n.rx, n.ry, n.rz, n.s), moonlitReefMat);
    rock.position.set(n.x, n.y, n.z);
    archReef.add(rock);
  });
  // 拱脊顺坡低矮苔藓草冠（贴合岩脊绝不突兀）
  [[-1.1, 5.75, 0.0, 1.55, 0.36, 0.95], [0.55, 5.95, -0.1, 1.75, 0.4, 1.05], [2.15, 5.2, -0.15, 1.25, 0.32, 0.85]].forEach(([mx, my, mz, sx, sy, sz], mi) => {
    const cap = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(1, 1)), reefMossMat);
    cap.scale.set(sx, sy, sz);
    cap.position.set(mx, my, mz);
    cap.rotation.y = mi * 1.1;
    archReef.add(cap);
  });
  seaStacksGroup.add(archReef);
  createReefHalo(1.6, -21.8, 6.4, 3.2);

  // (b) 错落起伏的自然海蚀岩崖与礁石群（高低绵延层次，银蓝月光描边，彻底替代黑烟囱）
  const reefClusterSpecs = [
    // 左侧远海低伏层叠海蚀岩岬
    {
      x: -11.4, z: -20.5, haloX: 5.4, haloZ: 3.1,
      parts: [
        [0.0, 1.5, 0.0, 3.1, 2.35, 2.1, 12.1],
        [-2.2, 2.4, -0.35, 2.1, 2.55, 1.65, 13.7],
        [2.4, 0.95, 0.45, 2.25, 1.35, 1.55, 15.2],
        [-4.2, 0.72, 0.25, 1.9, 1.15, 1.4, 16.8],
      ],
      moss: [[-2.1, 4.15, -0.3, 1.3, 0.32, 0.85], [0.2, 3.15, 0.0, 1.5, 0.3, 0.95]],
    },
    // 中左深海月影双峰礁岭
    {
      x: -5.2, z: -29.2, haloX: 4.8, haloZ: 2.6,
      parts: [
        [0.0, 2.1, 0.0, 3.4, 3.05, 2.2, 21.4],
        [2.7, 1.2, 0.3, 2.4, 1.85, 1.75, 22.9],
        [-2.8, 0.85, -0.2, 2.1, 1.35, 1.65, 24.3],
      ],
      moss: [[0.0, 4.35, 0.0, 1.45, 0.34, 0.9]],
    },
    // 右侧灯塔外海低伏伴礁群（衬托灯塔海角，不遮挡灯塔与旋转光束）
    {
      x: 18.8, z: -24.8, haloX: 4.6, haloZ: 2.5,
      parts: [
        [0.0, 1.4, 0.0, 3.0, 2.2, 2.0, 31.2],
        [2.4, 2.0, -0.4, 2.1, 2.45, 1.65, 32.8],
        [-2.5, 0.7, 0.4, 2.0, 1.15, 1.5, 34.1],
      ],
      moss: [[2.3, 3.7, -0.4, 1.25, 0.3, 0.8]],
    },
    // 近海零星卧礁（增加前景-中景海面节奏感）
    {
      x: -3.2, z: -13.6, haloX: 2.8, haloZ: 1.8,
      parts: [
        [0.0, 0.42, 0.0, 1.65, 0.82, 1.2, 41.5],
        [1.25, 0.25, 0.25, 1.05, 0.55, 0.9, 43.1],
      ],
      moss: [],
    },
  ];

  reefClusterSpecs.forEach((rc) => {
    const cg = new THREE.Group();
    cg.position.set(rc.x, -3.45, rc.z);
    rc.parts.forEach(([px, py, pz, rx, ry, rz, sd]) => {
      const mesh = new THREE.Mesh(makeSculptedRockGeo(rx, ry, rz, sd), moonlitReefMat);
      mesh.position.set(px, py, pz);
      cg.add(mesh);
    });
    rc.moss.forEach(([mx, my, mz, sx, sy, sz], mi) => {
      const cap = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(1, 1)), reefMossMat);
      cap.scale.set(sx, sy, sz);
      cap.position.set(mx, my, mz);
      cap.rotation.y = mi * 0.9;
      cg.add(cap);
    });
    seaStacksGroup.add(cg);
    createReefHalo(rc.x, rc.z, rc.haloX, rc.haloZ);
  });

  // (c) 右侧中远景灯塔专属玄武岩海角岬岩（x: 12.4, z: -12.6，拔海而起稳稳托举月虹灯塔）
  const headlandGroup = new THREE.Group();
  headlandGroup.position.set(12.4, -3.45, -12.6);
  const headlandParts = [
    [0.0, 1.35, 0.0, 4.4, 2.55, 4.1, 51.2],
    [-3.1, 0.95, 1.6, 2.75, 1.95, 2.45, 52.8],
    [3.2, 0.85, 0.85, 2.85, 1.85, 2.4, 54.4],
    [0.4, 0.72, -3.1, 3.1, 1.65, 2.2, 56.1],
    [-1.4, 1.65, 2.8, 2.35, 2.15, 2.25, 57.6],
  ];
  headlandParts.forEach(([px, py, pz, rx, ry, rz, sd]) => {
    const rock = new THREE.Mesh(makeSculptedRockGeo(rx, ry, rz, sd), moonlitReefMat);
    rock.position.set(px, py, pz);
    headlandGroup.add(rock);
  });
  seaStacksGroup.add(headlandGroup);
  createReefHalo(12.4, -12.6, 5.8, 5.2);

  group.add(seaStacksGroup);

  // 1.6 悬崖主体地形与绝壁岩体（贯穿全长 x: -25 ~ +26）
  const grassGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cliffGrassTex,
    color: 0xa2cfa4,
    roughness: 0.88,
    metalness: 0.02,
  }));
  // 主可行走草甸悬崖顶面
  const cliffTopGeo = tracker.geo(new THREE.PlaneGeometry(54, 13.5, 28, 8));
  cliffTopGeo.rotateX(-Math.PI * 0.5);
  const posAttr = cliffTopGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    // 中段花海与北缘微起伏，步行主道区域保持平坦顺滑便于角色站立
    const walkZone = Math.abs(vz - 0.2) < 2.2 ? 0 : 1;
    const hill = Math.sin(vx * 0.22) * 0.18 + Math.cos(vz * 0.45) * 0.12;
    const eastRise = vx > 15.5 && vz < -3.2 ? (vx - 15.5) * 0.08 : 0;
    posAttr.setY(i, hill * walkZone * 0.7 + eastRise - 0.04);
  }
  cliffTopGeo.computeVertexNormals();
  const cliffTopMesh = new THREE.Mesh(cliffTopGeo, grassGroundMat);
  cliffTopMesh.position.set(0.5, 0, -0.3);
  cliffTopMesh.receiveShadow = true;
  group.add(cliffTopMesh);

  // 北侧直坠入海的玄武岩峭壁裙体（严格藏于草坪之下 y <= -0.22，杜绝刺穿地表黑方块）
  const cliffBlocks = [
    [-20.5, -2.4, -5.6, 10.5, 4.1, 4.4],
    [-11.5, -2.5, -5.9, 8.8, 4.2, 4.2],
    [-2.5, -2.45, -5.8, 10.6, 4.2, 4.4],
    [6.8, -2.45, -5.8, 9.8, 4.2, 4.4],
    [16.8, -2.35, -6.2, 12.6, 4.2, 5.2],
    [24.2, -2.4, -5.2, 6.8, 4.2, 6.2],
  ];
  cliffBlocks.forEach(([x, y, z, w, h, d], idx) => {
    const block = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), moonlitReefMat);
    block.position.set(x, y, z);
    block.rotation.y = ((idx % 3) - 1) * 0.04;
    block.receiveShadow = true;
    group.add(block);
    // 崖面突出棱岩装饰
    const crag = new THREE.Mesh(makeSculptedRockGeo(2.3, 1.4, 1.2, 60 + idx * 3.1), moonlitReefMat);
    crag.position.set(x + (idx % 2 === 0 ? -1.4 : 1.5), -2.05, z - d * 0.42);
    group.add(crag);
  });

  // 1.7 盘旋海鸥群（7只可扇翼滑翔 3D 海鸥，支持眺望交互触发低飞掠海！）
  const seagulls = [];
  let gullSwoopTimer = 0;
  for (let i = 0; i < 7; i++) {
    const gull = createSeagull(THREE, tracker, 0.78 + (i % 3) * 0.14);
    const orbit = {
      gull,
      cx: -3 + (i % 4) * 5.8,
      cz: -16 - (i % 3) * 4.5,
      rx: 6.2 + (i % 3) * 3.1,
      rz: 3.4 + (i % 2) * 2.2,
      baseY: 5.4 + (i % 4) * 1.65,
      speed: 0.34 + (i % 3) * 0.09,
      phase: (i / 7) * Math.PI * 2,
      flapSpeed: 5.8 + (i % 3) * 1.1,
    };
    group.add(gull.group);
    seagulls.push(orbit);
  }

  /* ==========================================================================
   * 阶段二 · 再精细化（西段）：维斯特利亚雪白海滨别墅露台 & 白沙贝壳湾
   * ========================================================================== */

  // 2.1 雪白石砌海滨别墅主立面与外廊（x: -22.5 ~ -11.4, z: -7.0 ~ -2.8）
  const villaGroup = new THREE.Group();
  villaGroup.position.set(-16.8, 0, -4.9);

  // 石砌台基与主楼墙体
  const villaPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.4, 0.52, 4.8)), porcelainTrimMat);
  villaPlinth.position.set(0, 0.26, 0);
  villaPlinth.receiveShadow = true;
  const villaBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.6, 5.4, 3.8)), porcelainStoneMat);
  villaBody.position.set(0, 3.15, -0.45);
  villaBody.castShadow = true;
  villaBody.receiveShadow = true;
  // 二层檐口雕花线脚
  const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.3, 0.36, 4.65)), porcelainTrimMat);
  cornice.position.set(0, 5.9, 0.05);
  const frieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.9, 0.24, 4.35)), brassMat);
  frieze.position.set(0, 5.65, 0.05);
  villaGroup.add(villaPlinth, villaBody, cornice, frieze);

  // 深海蓝瓦四坡尖顶 + 山花三角楣 + 金色饰尖
  const villaRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(8.2, 3.1, 4)), slateRoofMat);
  villaRoof.rotation.y = Math.PI * 0.25;
  villaRoof.scale.set(1.06, 1.0, 0.56);
  villaRoof.position.set(0, 7.6, -0.15);
  villaRoof.castShadow = true;
  const ridgeCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.4, 0.16, 0.24)), brassMat);
  ridgeCap.position.set(0, 9.12, -0.15);
  [-2.2, 2.2].forEach((fx) => {
    const finial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.72, 6)), brassMat);
    finial.position.set(fx, 9.48, -0.15);
    villaGroup.add(finial);
  });
  // 正面对称古典三角山花楣（ExtrudeGeometry 精确等腰山花 + 金色玫瑰圆徽）
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-2.55, 0);
  pedShape.lineTo(2.55, 0);
  pedShape.lineTo(0, 1.18);
  pedShape.closePath();
  const pediment = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(pedShape, { depth: 0.34, bevelEnabled: false })),
    porcelainTrimMat
  );
  pediment.position.set(0, 6.06, 2.02);
  const pedMedallion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 16)), brassMat);
  pedMedallion.rotation.x = Math.PI * 0.5;
  pedMedallion.position.set(0, 6.46, 2.38);
  villaGroup.add(villaRoof, ridgeCap, pediment, pedMedallion);

  // 5 根雪白雕花外廊立柱（带底座、柱身与科林斯柱头）
  const colXs = [-4.9, -2.45, 0, 2.45, 4.9];
  colXs.forEach((cx) => {
    const cBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.34, 0.62)), porcelainTrimMat);
    cBase.position.set(cx, 0.68, 2.02);
    const cShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.25, 4.65, 12)), porcelainTrimMat);
    cShaft.position.set(cx, 3.15, 2.02);
    cShaft.castShadow = true;
    const cCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.32, 0.66)), porcelainTrimMat);
    cCap.position.set(cx, 5.56, 2.02);
    villaGroup.add(cBase, cShaft, cCap);
  });

  // 4 幅随海风飘荡的轻盈白纱幔
  const villaCurtains = [];
  const curtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    emissive: 0x3b5a8a,
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
    roughness: 0.5,
  }));
  [-3.68, -1.22, 1.22, 3.68].forEach((cx, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(cx, 5.38, 1.98);
    const drape = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.88, 3.85, 2, 6)), curtainMat);
    drape.position.y = -1.92;
    pivot.add(drape);
    villaGroup.add(pivot);
    villaCurtains.push({ pivot, phase: idx * 1.15 });
  });

  // 3 扇法式落地拱窗（温暖室内烛光，响应晚宴点亮交互）
  const villaWindowMats = [];
  const villaWindowHalos = [];
  [-3.3, 0, 3.3].forEach((wx) => {
    const winTex = worldTex.windowPanes(true);
    const wMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: winTex,
      emissiveMap: winTex,
      emissive: new THREE.Color(0xffc970),
      emissiveIntensity: 0.78,
      roughness: 0.18,
    }));
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.72, 3.6)), wMat);
    pane.position.set(wx, 2.7, 1.48);
    // 拱窗白石窗楣与半圆拱头
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.11, 8, 18, Math.PI)), porcelainTrimMat);
    archTrim.position.set(wx, 4.46, 1.5);
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.05, 0.18, 0.34)), porcelainTrimMat);
    sill.position.set(wx, 0.88, 1.56);
    const haloM = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc66e,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloM);
    halo.position.set(wx, 2.75, 1.72);
    halo.scale.set(3.4, 4.2, 1);
    villaGroup.add(pane, archTrim, sill, halo);
    villaWindowMats.push(wMat);
    villaWindowHalos.push(haloM);
  });

  // 别墅两侧悬挂维斯特利亚海浪家徽挂旗
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestBannerTex,
    roughness: 0.65,
    side: THREE.DoubleSide,
  }));
  const villaBanners = [];
  [-5.25, 5.25].forEach((bx, idx) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 6)), brassMat);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(bx, 5.2, 2.18);
    const bp = new THREE.Group();
    bp.position.set(bx, 5.18, 2.18);
    const flag = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.95, 2.1)), bannerMat);
    flag.position.y = -1.08;
    bp.add(flag);
    villaGroup.add(rod, bp);
    villaBanners.push({ pivot: bp, phase: idx * 1.7 });
  });
  group.add(villaGroup);

  // 2.2 白石雕花护栏露台地坪 + 贵族晚宴圆桌 + 6盏锻铁晚宴风灯（可级联点亮！）
  const terraceGroup = new THREE.Group();
  const terraceDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.8, 0.22, 4.2)), wetStoneMat);
  terraceDeck.position.set(-15.5, 0.04, -1.1);
  terraceDeck.receiveShadow = true;
  terraceGroup.add(terraceDeck);

  // 露台石阶（向下连往白沙贝壳湾）
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.14, 2.5)), porcelainTrimMat);
    step.position.set(-10.1 + s * 0.42, 0.06 - s * 0.05, -0.4);
    step.receiveShadow = true;
    terraceGroup.add(step);
  }

  // 白石宝瓶雕花栏杆（露台前缘西半部 & 东侧转角）
  const addBalustrade = (x0, z0, x1, z1, count) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(z1 - z0, x1 - x0);
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.12, 0.2)), porcelainTrimMat);
    rail.position.set((x0 + x1) * 0.5, 0.92, (z0 + z1) * 0.5);
    rail.rotation.y = -ang;
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.14, 0.22)), porcelainTrimMat);
    base.position.set((x0 + x1) * 0.5, 0.2, (z0 + z1) * 0.5);
    base.rotation.y = -ang;
    terraceGroup.add(rail, base);
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      const bx = x0 + (x1 - x0) * f;
      const bz = z0 + (z1 - z0) * f;
      const baluster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.08, 0.66, 8)), porcelainTrimMat);
      baluster.position.set(bx, 0.56, bz);
      terraceGroup.add(baluster);
    }
  };
  addBalustrade(-20.7, 0.9, -16.8, 0.9, 6);
  addBalustrade(-13.4, 0.9, -10.3, 0.9, 5);
  addBalustrade(-20.7, -2.9, -20.7, 0.9, 6);

  // 贵族星夜晚宴圆桌（x: -14.8, z: -1.35）
  const banquetGroup = new THREE.Group();
  banquetGroup.position.set(-14.8, 0.15, -1.35);
  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const tableCloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.28, 0.82, 20)), clothMat);
  tableCloth.position.y = 0.42;
  tableCloth.castShadow = true;
  const tableRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.19, 0.025, 8, 28)), brassMat);
  tableRimGold.rotation.x = Math.PI * 0.5;
  tableRimGold.position.y = 0.82;
  banquetGroup.add(tableCloth, tableRimGold);

  // 银质茶具、双层点心塔与中央三头烛台
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.92,
  }));
  const teapot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 12, 10)), silverMat);
  teapot.position.set(-0.36, 0.96, 0.2);
  const trayLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.04, 14)), silverMat);
  trayLow.position.set(0.38, 0.92, 0.16);
  const trayHigh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.15, 0.04, 14)), silverMat);
  trayHigh.position.set(0.38, 1.14, 0.16);
  const trayStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.04, 0.28, 8)), silverMat);
  trayStem.position.set(0.38, 0.98, 0.16);
  // 中央黄铜三支烛台
  const candStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.08, 0.34, 8)), brassMat);
  candStem.position.set(0, 1.0, -0.05);
  const tableFlames = [];
  [-0.14, 0, 0.14].forEach((cx, ci) => {
    const wax = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.18 + (ci === 1 ? 0.06 : 0), 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }))
    );
    wax.position.set(cx, 1.24, -0.05);
    const flMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe082, transparent: true, opacity: 0.95 }));
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.11, 6)), flMat);
    fl.position.set(cx, 1.38 + (ci === 1 ? 0.04 : 0), -0.05);
    banquetGroup.add(wax, fl);
    tableFlames.push(fl);
  });
  banquetGroup.add(teapot, trayLow, trayHigh, trayStem, candStem);

  // 4 把锻铁高背晚宴椅
  [0.5, 2.1, 3.6, 5.2].forEach((ang) => {
    const ch = new THREE.Group();
    ch.position.set(Math.cos(ang) * 1.56, 0, Math.sin(ang) * 1.56);
    ch.rotation.y = -ang - Math.PI * 0.5;
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12)), clothMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.56, 0.05)), wroughtIronMat);
    back.position.set(0, 0.78, -0.24);
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.18, 0.46, 6)), wroughtIronMat);
    leg.position.y = 0.23;
    ch.add(seat, back, leg);
    banquetGroup.add(ch);
  });
  terraceGroup.add(banquetGroup);

  // 6 盏可级联点亮的锻铁晚宴风灯（不耗额外 PointLight，由 1 盏露台主 PointLight + 自发光 + 光晕驱动）
  const villaLanterns = [];
  const lanternCoords = [
    [-20.4, 1.05, 0.85],
    [-16.9, 1.05, 0.85],
    [-13.4, 1.05, 0.85],
    [-10.4, 1.05, 0.85],
    [-18.8, 3.25, -2.75],
    [-12.6, 3.25, -2.75],
  ];
  lanternCoords.forEach(([lx, ly, lz], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const postCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.16, 0.32)), porcelainTrimMat);
    postCap.position.y = -0.06;
    const frame = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.11, 0.44, 6)), wroughtIronMat);
    frame.position.y = 0.24;
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.2, 6)), wroughtIronMat);
    cap.position.y = 0.54;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(0xffb44c),
      emissiveIntensity: 0.45,
      roughness: 0.15,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.09, 0.34, 6)), glassMat);
    glass.position.y = 0.24;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffb85c,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.26;
    halo.scale.set(2.2, 2.2, 1);
    lg.add(postCap, frame, cap, glass, halo);
    terraceGroup.add(lg);
    villaLanterns.push({
      group: lg,
      glassMat,
      haloMat,
      halo,
      litAmount: 0.25,
      delay: idx * 0.16,
    });
  });

  // [PointLight #1] 露台晚宴中心暖光主灯
  const terraceLight = new THREE.PointLight(0xffbe68, 1.35, 16, 1.65);
  terraceLight.position.set(-14.8, 2.5, -1.25);
  terraceGroup.add(terraceLight);

  // 晚宴暖橘荧光升腾微粒（24 枚）
  const banquetEmberCount = 24;
  const banquetEmberPos = new Float32Array(banquetEmberCount * 3);
  const banquetEmberMeta = [];
  for (let i = 0; i < banquetEmberCount; i++) {
    const a = (i / banquetEmberCount) * Math.PI * 2;
    const r = 0.4 + (i % 5) * 0.62;
    banquetEmberMeta.push({
      bx: -14.8 + Math.cos(a) * r,
      bz: -1.2 + Math.sin(a) * r,
      y: 0.5 + (i % 7) * 0.42,
      speed: 0.32 + (i % 4) * 0.12,
      phase: i * 0.83,
    });
    banquetEmberPos[i * 3] = banquetEmberMeta[i].bx;
    banquetEmberPos[i * 3 + 1] = banquetEmberMeta[i].y;
    banquetEmberPos[i * 3 + 2] = banquetEmberMeta[i].bz;
  }
  const banquetEmberGeo = tracker.geo(new THREE.BufferGeometry());
  banquetEmberGeo.setAttribute('position', new THREE.BufferAttribute(banquetEmberPos, 3));
  const banquetEmberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc870,
    size: 0.36,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const banquetEmbers = new THREE.Points(banquetEmberGeo, banquetEmberMat);
  terraceGroup.add(banquetEmbers);
  group.add(terraceGroup);

  // 2.3 白沙贝壳湾与木质观海礁石阶梯（x: -10.8 ~ -4.4, z: -2.6 ~ 3.2）
  const coveGroup = new THREE.Group();
  const sandMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shellSandTex,
    color: 0xf4ead8,
    roughness: 0.88,
    metalness: 0.04,
  }));
  rainReactiveMats.push({ mat: sandMat, dryR: 0.88, wetR: 0.36 });

  const sandCove = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.1, 4.4, 0.1, 24)), sandMat);
  sandCove.scale.set(1.05, 1, 0.72);
  sandCove.position.set(-7.3, 0.01, 0.45);
  sandCove.receiveShadow = true;
  coveGroup.add(sandCove);

  // 温暖浅木质海滨栈桥 / 白石观贝台（彻底替换黑方块，加入白石雕花底座、浅雪松木板、四隅暖贝微灯与木阶）
  const jettyGroup = new THREE.Group();
  jettyGroup.position.set(-6.8, 0, -1.55);
  const jettyPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.0, 0.16, 2.55)), porcelainTrimMat);
  jettyPlinth.position.set(0, 0.08, 0);
  jettyPlinth.receiveShadow = true;
  const jettyDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.12, 2.3)), warmBoardwalkMat);
  jettyDeck.position.set(0, 0.19, 0);
  jettyDeck.receiveShadow = true;
  jettyGroup.add(jettyPlinth, jettyDeck);

  // 浅木板拼缝饰条，增加精致近景质感
  for (let p = -3; p <= 3; p++) {
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 0.03, 0.26)), warmBoardwalkMat);
    plank.position.set(0, 0.255, p * 0.31);
    plank.receiveShadow = true;
    jettyGroup.add(plank);
  }
  // 四角白石矮柱与柔和暖金贝壳小地灯
  const shellLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffca74,
    emissiveIntensity: 1.55,
    roughness: 0.22,
  }));
  [[-1.32, 1.08], [1.32, 1.08], [-1.32, -1.08], [1.32, -1.08]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.11, 0.56, 8)), porcelainTrimMat);
    post.position.set(px, 0.42, pz);
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 10, 8)), shellLampMat);
    cap.position.set(px, 0.72, pz);
    const sp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd288,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    sp.position.set(px, 0.72, pz);
    sp.scale.set(1.05, 1.05, 1);
    jettyGroup.add(post, cap, sp);
  });
  // 两侧白石轻扶手横木
  [-1.32, 1.32].forEach((px) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.07, 2.16)), porcelainTrimMat);
    rail.position.set(px, 0.58, 0);
    jettyGroup.add(rail);
  });
  // 面向白沙湾的一级白石踏步与面向海崖的浅木观海阶梯
  const frontStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.1, 0.46)), porcelainTrimMat);
  frontStep.position.set(0, 0.07, 1.44);
  frontStep.receiveShadow = true;
  jettyGroup.add(frontStep);
  for (let i = 0; i < 4; i++) {
    const stair = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.12, 0.42)), warmBoardwalkMat);
    stair.position.set(0, 0.08 - i * 0.24, -1.35 - i * 0.46);
    stair.receiveShadow = true;
    jettyGroup.add(stair);
  }
  coveGroup.add(jettyGroup);

  // 沙滩风化鹅卵石、2枚珊瑚色海星、旧浮木与 4 簇低矮柔美滨海草丛（远离沙滩中心，彻底清除突兀三角细矛支架）
  const starfishMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.65 }));
  [[-8.9, 1.3], [-5.4, 1.95]].forEach(([sx, sz], si) => {
    const sf = new THREE.Group();
    sf.position.set(sx, 0.08, sz);
    sf.rotation.y = si * 1.1;
    for (let arm = 0; arm < 5; arm++) {
      const a = (arm / 5) * Math.PI * 2;
      const limb = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.26, 5)), starfishMat);
      limb.rotation.z = -Math.PI * 0.5;
      limb.rotation.y = a;
      limb.position.set(Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11);
      sf.add(limb);
    }
    coveGroup.add(sf);
  });

  const driftwood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.14, 1.75, 7)), warmBoardwalkMat);
  driftwood.rotation.z = Math.PI * 0.48;
  driftwood.rotation.y = 0.42;
  driftwood.position.set(-9.4, 0.12, 1.95);
  coveGroup.add(driftwood);

  // 低矮柔和的滨海海草软叶簇（圆润自然、外移至崖缘与沙湾外侧，绝不形成尖锐细矛三角支架）
  const reedPivots = [];
  const reedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c8f68,
    emissive: 0x1a382b,
    emissiveIntensity: 0.22,
    roughness: 0.8,
  }));
  const plumeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6dec8,
    emissive: 0x3b3830,
    emissiveIntensity: 0.18,
    roughness: 0.72,
  }));
  [[-10.3, 2.35], [-10.1, -2.35], [-4.1, -2.55], [-4.8, 2.75]].forEach(([rx, rz], ri) => {
    const rp = new THREE.Group();
    rp.position.set(rx, 0.02, rz);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + ri * 0.7;
      const tuft = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.24 + (k % 2) * 0.07, 1)), reedMat);
      tuft.scale.set(1.25, 0.62, 1.15);
      tuft.position.set(Math.cos(a) * 0.22, 0.15, Math.sin(a) * 0.18);
      rp.add(tuft);
    }
    const softPlume = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 8, 6)), plumeMat);
    softPlume.scale.set(1.15, 0.78, 1.15);
    softPlume.position.set(0.06, 0.34, 0);
    rp.add(softPlume);
    coveGroup.add(rp);
    reedPivots.push({ group: rp, phase: ri * 1.3 });
  });

  // 2.4 【创意亮点②】月虹螺贝壳拾遗星链（沙滩 5 枚螺旋贝壳 + 半空悬浮星链纪念品）
  const shellPalette = [
    { tint: 0xfef3c7, emissive: 0x38bdf8, name: '潮汐初光螺' },
    { tint: 0xfce7f3, emissive: 0xf472b6, name: '暮霞珠母螺' },
    { tint: 0xe0f2fe, emissive: 0x60a5fa, name: '月影冰蓝螺' },
    { tint: 0xede9fe, emissive: 0xa78bfa, name: '星汐紫虹螺' },
    { tint: 0xffffff, emissive: 0x7dd3fc, name: '维斯特利亚月虹王螺' },
  ];

  // 半空星链展示区中心（位于贝壳湾木栈台旁）
  const starChainCenter = new THREE.Vector3(-6.8, 2.08, 0.45);
  const starChainGroup = new THREE.Group();
  starChainGroup.position.copy(starChainCenter);
  coveGroup.add(starChainGroup);

  // 发光弧形星丝骨架（随收集数量逐步提亮）
  const starWireMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starWireArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.018, 8, 42)), starWireMat);
  starWireArc.rotation.x = Math.PI * 0.18;
  starChainGroup.add(starWireArc);

  // 集齐 5 枚解锁的璀璨珍珠虹环
  const rainbowRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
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
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float ring = exp(-pow((r - 0.72) * 9.5, 2.0)) + exp(-pow((r - 0.46) * 12.0, 2.0)) * 0.55;
        vec3 col = 0.55 + 0.45 * cos(ang * 2.0 + uTime * 2.2 + vec3(0.0, 2.1, 4.2));
        float sparkle = 0.75 + 0.25 * sin(ang * 10.0 - uTime * 4.5);
        gl_FragColor = vec4(col * 1.3, ring * sparkle * uOpacity);
      }
    `,
  }));
  const rainbowRingMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 3.4)), rainbowRingMat);
  starChainGroup.add(rainbowRingMesh);

  // [PointLight #4] 月虹贝壳星链局部虹光（随收集数增强）
  const shellChainLight = new THREE.PointLight(0x93c5fd, 0.25, 8.5, 1.7);
  shellChainLight.position.copy(starChainCenter);
  coveGroup.add(shellChainLight);

  // 沙滩 5 枚实景月虹螺 + 飞行动画状态 + 半空星链镶嵌槽
  const beachShellPositions = [
    new THREE.Vector3(-8.2, 0.14, 1.55),
    new THREE.Vector3(-6.1, 0.14, 2.05),
    new THREE.Vector3(-7.4, 0.14, 0.95),
    new THREE.Vector3(-5.6, 0.14, 0.82),
    new THREE.Vector3(-8.4, 0.14, -0.35),
  ];
  const shellItems = [];
  for (let i = 0; i < 5; i++) {
    const pal = shellPalette[i];
    const conch = createConchShellMesh(THREE, tracker, { scale: 0.78, tint: pal.tint, emissive: pal.emissive });
    conch.group.position.copy(beachShellPositions[i]);
    conch.group.rotation.set(0.15, i * 1.25, 0.1);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: pal.emissive,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(0.82, 0.82, 1);
    conch.group.add(halo);
    coveGroup.add(conch.group);

    // 对应星链上的 5 个轨道挂点
    const ang = (i / 5) * Math.PI * 2 - Math.PI * 0.5;
    const targetLocal = new THREE.Vector3(Math.cos(ang) * 1.12, Math.sin(ang) * 0.85, Math.sin(ang) * 0.36);

    shellItems.push({
      idx: i,
      name: pal.name,
      conch,
      haloMat,
      startPos: beachShellPositions[i].clone(),
      targetLocal,
      state: 'ground', // 'ground' | 'flying' | 'orbit'
      flyT: 0,
    });
  }

  // 月虹螺拾取星尘爆裂粒子（32枚）
  const shellBurstCount = 32;
  const shellBurstPos = new Float32Array(shellBurstCount * 3);
  const shellBurstVel = [];
  let shellBurstLife = 0;
  for (let i = 0; i < shellBurstCount; i++) {
    shellBurstVel.push({ vx: 0, vy: 0, vz: 0 });
    shellBurstPos[i * 3] = starChainCenter.x;
    shellBurstPos[i * 3 + 1] = starChainCenter.y;
    shellBurstPos[i * 3 + 2] = starChainCenter.z;
  }
  const shellBurstGeo = tracker.geo(new THREE.BufferGeometry());
  shellBurstGeo.setAttribute('position', new THREE.BufferAttribute(shellBurstPos, 3));
  const shellBurstMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xe0f2fe,
    size: 0.42,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const shellBurstPoints = new THREE.Points(shellBurstGeo, shellBurstMat);
  coveGroup.add(shellBurstPoints);

  function triggerShellBurst(originVec, hexColor = 0xe0f2fe) {
    shellBurstLife = 1.0;
    shellBurstMat.color.setHex(hexColor);
    const arr = shellBurstGeo.attributes.position.array;
    for (let i = 0; i < shellBurstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.2) * 2.2;
      const spd = 1.2 + Math.random() * 2.4;
      shellBurstVel[i].vx = Math.cos(a) * spd;
      shellBurstVel[i].vy = 0.8 + elev;
      shellBurstVel[i].vz = Math.sin(a) * spd;
      arr[i * 3] = originVec.x;
      arr[i * 3 + 1] = originVec.y;
      arr[i * 3 + 2] = originVec.z;
    }
    shellBurstGeo.attributes.position.needsUpdate = true;
  }

  group.add(coveGroup);

  // 西端通往利维莫尔镇的滨海木牌指路柱（x: -20.5, z: -1.4）
  const signGroup = new THREE.Group();
  signGroup.position.set(-20.4, 0, -1.65);
  const signPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 2.25, 7)), weatheredWoodMat);
  signPost.position.y = 1.12;
  const signBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.32, 0.09)), weatheredWoodMat);
  signBoard.position.set(-0.22, 1.82, 0);
  signBoard.rotation.y = 0.18;
  signGroup.add(signPost, signBoard);
  group.add(signGroup);

  /* ==========================================================================
   * 阶段二 · 再精细化（中段）：金蓝野花草甸小径、风化旧木栏杆与双雕花石灯笼
   * ========================================================================== */

  // 3.1 蜿蜒石板与细沙崖顶小径（x: -10.5 ~ +14.8）
  const pathCenterZ = (x) => 0.25 + Math.sin(x * 0.23) * 0.68;
  const pathGroup = new THREE.Group();
  const rngPath = makeRng(44192);
  for (let i = 0; i < 44; i++) {
    const px = -10.2 + i * 0.58;
    const pz = pathCenterZ(px) + (rngPath() - 0.5) * 0.42;
    const rad = 0.32 + rngPath() * 0.22;
    const slab = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(rad, rad * 1.08, 0.07, 7)),
      pathSlateMat
    );
    slab.scale.set(1.25, 1, 0.88);
    slab.position.set(px, 0.02, pz);
    slab.rotation.y = rngPath() * Math.PI;
    slab.receiveShadow = true;
    pathGroup.add(slab);
  }
  group.add(pathGroup);

  // 3.2 满坡金黄与天蓝野花草甸（720 株，精准避开蜿蜒小径与别墅露台！）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -12,
    maxX: 14,
    minZ: -5.2,
    maxZ: 3.6,
    count: 720,
    grassColor: 0x357a44,
    flowerColors: [0xfef08a, 0xfde047, 0x7dd3fc, 0x93c5fd, 0xffffff],
    excludePath: (x, z) => {
      // 避开蜿蜒崖顶石板小径
      if (Math.abs(z - pathCenterZ(x)) < 1.12) return true;
      // 避开西侧白沙贝壳湾中心与露台
      if (x < -10.0 && z < 1.2) return true;
      if (Math.hypot((x + 7.2) * 0.72, z - 0.5) < 2.65) return true;
      return false;
    },
  });
  group.add(meadow.group);

  // 3.3 悬崖北缘饱经海风的旧木栏杆（13 根微倾木柱 + 双层横木 + 麻绳缠绕）
  const fenceGroup = new THREE.Group();
  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc8b08a, roughness: 0.92 }));
  const fencePts = [];
  const rngFence = makeRng(33018);
  for (let i = 0; i < 13; i++) {
    const fx = -5.2 + i * 1.4;
    const fz = -3.22 + Math.sin(i * 0.65) * 0.22;
    const tiltZ = (rngFence() - 0.5) * 0.14;
    const tiltX = -0.05 + (rngFence() - 0.5) * 0.08;
    const h = 1.06 + (rngFence() - 0.5) * 0.14;
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, h, 7)), weatheredWoodMat);
    post.position.set(fx, h * 0.48, fz);
    post.rotation.set(tiltX, rngFence() * 2, tiltZ);
    post.castShadow = true;
    fenceGroup.add(post);

    // 缠绕木柱的粗麻绳结环
    [0.74, 0.38].forEach((ry) => {
      const rope = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.022, 6, 10)), ropeMat);
      rope.rotation.x = Math.PI * 0.5 + 0.15;
      rope.position.set(fx, ry, fz);
      fenceGroup.add(rope);
    });
    fencePts.push(new THREE.Vector3(fx, h * 0.8, fz));
  }
  for (let i = 0; i < fencePts.length - 1; i++) {
    const a = fencePts[i];
    const b = fencePts[i + 1];
    const len = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const angY = Math.atan2(b.z - a.z, b.x - a.x);
    [0.0, -0.36].forEach((dy) => {
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.08, 0.075, 0.065)), weatheredWoodMat);
      rail.position.set(mid.x, mid.y + dy, mid.z);
      rail.rotation.y = -angY;
      fenceGroup.add(rail);
    });
  }
  group.add(fenceGroup);

  // 3.4 崖边观海木长椅（面向海蚀拱门与无垠大海）
  const cliffBench = H.createWoodenBench(tracker, { scale: 0.94 });
  cliffBench.position.set(3.8, 0.02, -2.05);
  cliffBench.rotation.y = Math.PI; // 面朝大海
  group.add(cliffBench);

  // 3.5 一对暖光雕花石灯笼（[PointLight #2 & #3] 暖金灯火与冰蓝月海惊艳冷暖对比！）
  const stoneLanternW = H.createStoneLantern(tracker, { height: 1.85, color: 0xffd27d, withLight: true });
  stoneLanternW.group.position.set(-1.4, 0.02, -2.65);
  const stoneLanternE = H.createStoneLantern(tracker, { height: 1.85, color: 0xffd27d, withLight: true });
  stoneLanternE.group.position.set(8.6, 0.02, -2.45);
  group.add(stoneLanternW.group, stoneLanternE.group);

  // 祈风石灯笼额外脉动强化光晕
  const lanternPulseHalos = [stoneLanternW.group, stoneLanternE.group].map((lg) => {
    const pm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe08a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(pm);
    sp.position.set(0, 1.52, 0);
    sp.scale.set(4.2, 4.2, 1);
    lg.add(sp);
    return { mat: pm, sprite: sp };
  });

  // 祈风金蓝微光海风星尘旋流粒子（48 枚，纤细轻盈柔和微光，彻底杜绝突兀大粉红花瓣）
  const windPetalCount = 48;
  const windPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.11, 0.11));
  const windPetalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const windPetalInst = new THREE.InstancedMesh(windPetalGeo, windPetalMat, windPetalCount);
  const windPetalData = [];
  const petalDummy = new THREE.Object3D();
  const petalColor = new THREE.Color();
  for (let i = 0; i < windPetalCount; i++) {
    windPetalData.push({
      x: -10 + Math.random() * 24,
      y: 0.45 + Math.random() * 3.4,
      z: -3.6 + Math.random() * 4.0,
      vx: -0.9 - Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      scale: 0.45 + Math.random() * 0.55,
    });
    petalColor.setHex(i % 2 === 0 ? 0xfef08a : 0x7dd3fc);
    windPetalInst.setColorAt(i, petalColor);
  }
  if (windPetalInst.instanceColor) windPetalInst.instanceColor.needsUpdate = true;
  group.add(windPetalInst);

  /* ==========================================================================
   * 阶段二 & 三（东段中远景黄金构图）：巍峨白石月虹灯塔 & 壮丽旋转体积光束
   * ========================================================================== */

  const lighthouseRoot = new THREE.Group();
  // 精准落位于默认开局视角右侧中远景黄金分割处 (x ≈ 12.4, z ≈ -12.6)，灯室与旋转光束壮丽入镜
  lighthouseRoot.position.set(12.4, -1.0, -12.6);
  lighthouseRoot.scale.setScalar(0.56);

  // 4.1 登塔观景石平台与向下深入岬岩的厚实石裙
  const lhSubBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.6, 5.8, 3.2, 12)), porcelainStoneMat);
  lhSubBase.position.set(0, -1.55, 0);
  const lhTerrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.8, 5.4, 0.52, 16)), wetStoneMat);
  lhTerrace.position.set(-0.3, 0.22, 0.6);
  lhTerrace.receiveShadow = true;
  lighthouseRoot.add(lhSubBase, lhTerrace);

  // 低矮海崖石砌矮墙垛口
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 0.18 + (i / 7) * Math.PI * 0.82;
    const merlon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.72, 0.36)), porcelainStoneMat);
    merlon.position.set(-0.3 + Math.cos(a) * 4.55, 0.78, 0.6 - Math.sin(a) * 4.55);
    merlon.rotation.y = a + Math.PI * 0.5;
    lighthouseRoot.add(merlon);
  }

  // 4.1b 从主海崖东端连向灯塔海角的优雅雪白石砌栈桥（形成绝美中远景空间引导线）
  const causewayGroup = new THREE.Group();
  for (let s = 0; s < 5; s++) {
    const t = s / 4;
    const cx = THREE.MathUtils.lerp(13.2, 12.4, t);
    const cz = THREE.MathUtils.lerp(-3.2, -10.2, t);
    const cy = THREE.MathUtils.lerp(-0.08, -0.82, t);
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 3.2, 0.68)), porcelainStoneMat);
    pier.position.set(cx, cy - 1.6, cz);
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.22, 1.85)), porcelainTrimMat);
    deck.position.set(cx, cy, cz);
    const postL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.62, 6)), porcelainTrimMat);
    postL.position.set(cx - 0.84, cy + 0.36, cz);
    const postR = postL.clone();
    postR.position.x = cx + 0.84;
    causewayGroup.add(pier, deck, postL, postR);
  }
  group.add(causewayGroup);

  // 4.2 古老白蓝条纹石砌塔身（总高 y = 19.6）
  // 底部八角石座 (y: 0 ~ 2.5)
  const lhBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.55, 2.95, 2.5, 8)), porcelainStoneMat);
  lhBase.position.y = 1.25;
  lhBase.castShadow = true;
  lhBase.receiveShadow = true;
  const lhBaseCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.68, 2.68, 0.28, 16)), porcelainTrimMat);
  lhBaseCap.position.y = 2.58;
  lighthouseRoot.add(lhBase, lhBaseCap);

  // 灯塔拱门与复古门前悬灯（朝向左前方观景台）
  const doorPivot = new THREE.Group();
  doorPivot.rotation.y = -0.62;
  const doorFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 2.35, 0.55)), porcelainTrimMat);
  doorFrame.position.set(0, 1.35, 2.52);
  const doorWood = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.12, 2.02, 0.16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3554, roughness: 0.72 }))
  );
  doorWood.position.set(0, 1.22, 2.75);
  const doorLampGlass = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.14, 10, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffc864, emissiveIntensity: 2.2 }))
  );
  doorLampGlass.position.set(0, 2.65, 2.92);
  const doorHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcb74,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  doorHalo.position.set(0, 2.65, 2.96);
  doorHalo.scale.set(2.1, 2.1, 1);
  doorPivot.add(doorFrame, doorWood, doorLampGlass, doorHalo);
  lighthouseRoot.add(doorPivot);

  // [PointLight #6] 灯塔底层拱门迎宾暖灯
  const lhDoorLight = new THREE.PointLight(0xffcb78, 2.4, 14, 1.55);
  lhDoorLight.position.set(11.6, 1.5, -10.5);
  group.add(lhDoorLight);

  // 主塔身微收分圆柱（y: 2.6 ~ 14.0），贴自绘白蓝条纹石砌纹理 + 柔和月夜冷白受光自发光确保远景清丽醒目
  const lhShaftMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: lighthouseStripeTex,
    color: 0xffffff,
    emissive: 0x3b5984,
    emissiveIntensity: 0.34,
    roughness: 0.56,
    metalness: 0.08,
  }));
  const lhShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.56, 2.38, 11.4, 24)), lhShaftMat);
  lhShaft.position.y = 8.3;
  lhShaft.castShadow = true;
  lhShaft.receiveShadow = true;
  lighthouseRoot.add(lhShaft);

  // 4 圈外凸石雕腰线饰环
  [4.8, 7.6, 10.4, 13.1].forEach((ry, idx) => {
    const r = 2.26 - idx * 0.21;
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.09, 8, 24)), porcelainTrimMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = ry;
    lighthouseRoot.add(band);
  });

  // 螺旋攀升的 6 扇窄小发光舷窗
  const portholeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  }));
  for (let i = 0; i < 6; i++) {
    const wy = 4.0 + i * 1.68;
    const ang = -0.35 + i * 0.95;
    const r = 2.25 - (i / 6) * 0.62;
    const pw = new THREE.Group();
    pw.position.set(Math.sin(ang) * r, wy, Math.cos(ang) * r);
    pw.rotation.y = ang;
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.72, 0.16)), porcelainTrimMat);
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.28, 0.52)), portholeMat);
    pane.position.z = 0.09;
    pw.add(frame, pane);
    lighthouseRoot.add(pw);
  }

  // 外挑环形石托檐 + 铸铁观景廊台围栏（y: 14.0 ~ 15.0）
  const corbelRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.38, 1.62, 0.68, 20)), porcelainTrimMat);
  corbelRing.position.y = 14.12;
  const galleryDeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.48, 2.42, 0.24, 24)), porcelainTrimMat);
  galleryDeck.position.y = 14.56;
  const topRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.36, 0.05, 8, 28)), wroughtIronMat);
  topRail.rotation.x = Math.PI * 0.5;
  topRail.position.y = 15.46;
  const midRail = topRail.clone();
  midRail.position.y = 15.05;
  lighthouseRoot.add(corbelRing, galleryDeck, topRail, midRail);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.88, 6)), wroughtIronMat);
    post.position.set(Math.cos(a) * 2.36, 15.04, Math.sin(a) * 2.36);
    lighthouseRoot.add(post);
    // 每隔一根立柱下方增设外挑石雕牛腿托架，强化古老石塔轮廓
    if (i % 2 === 0) {
      const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.62, 0.58)), porcelainTrimMat);
      bracket.position.set(Math.cos(a) * 1.92, 14.08, Math.sin(a) * 1.92);
      bracket.rotation.y = -a + Math.PI * 0.5;
      bracket.rotation.x = 0.28;
      lighthouseRoot.add(bracket);
    }
  }

  // 八角玻璃灯室（y: 14.7 ~ 17.3）
  const lanternFloor = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.56, 1.56, 0.45, 8)), verdigrisMat);
  lanternFloor.position.y = 14.9;
  const glassRoomMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.18,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.34,
  }));
  const glassRoom = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.48, 1.48, 2.15, 8, 1, true)), glassRoomMat);
  glassRoom.position.y = 16.12;
  lighthouseRoot.add(lanternFloor, glassRoom);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 2.25, 0.09)), verdigrisMat);
    mullion.position.set(Math.cos(a) * 1.52, 16.12, Math.sin(a) * 1.52);
    lighthouseRoot.add(mullion);
  }

  // 深铜绿弧形灯塔穹顶 + 铜球 + 避雷针（顶端达到 y = 19.65）
  const domeRoof = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1.62, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)), verdigrisMat);
  domeRoof.position.y = 17.16;
  const domeVent = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 12, 10)), brassMat);
  domeVent.position.y = 18.88;
  const spireRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.055, 0.9, 6)), brassMat);
  spireRod.position.y = 19.35;
  const beaconTipMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde047,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const beaconTip = new THREE.Sprite(beaconTipMat);
  beaconTip.position.y = 19.82;
  beaconTip.scale.set(0.95, 0.95, 1);
  lighthouseRoot.add(domeRoof, domeVent, spireRod, beaconTip);

  // 4.3 【创意亮点①】灯室菲涅尔魔晶透镜核 + 34 米双向旋转体积光束 Shader + 魔导调频星环
  const beaconRotor = new THREE.Group();
  beaconRotor.position.y = 16.08;
  // 初始朝向直接斜掠月光海面与野花悬崖，入场第一帧即呈现震撼体积光束！
  beaconRotor.rotation.y = -Math.PI * 0.58;
  lighthouseRoot.add(beaconRotor);

  // 多面菲涅尔棱镜核心
  const lensCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffe0a3),
    emissiveIntensity: 3.4,
    roughness: 0.06,
    metalness: 0.15,
  }));
  const lensCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.62, 1)), lensCoreMat);
  lensCore.scale.set(1, 1.38, 1);
  const lensRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.065, 8, 20)), brassMat);
  lensRingA.rotation.x = Math.PI * 0.5;
  const lensRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.045, 8, 20)), lensCoreMat);
  beaconRotor.add(lensCore, lensRingA, lensRingB);

  // 调频激活时绽放的外围魔导星环（双层悬浮光环）
  const prismRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismRingOuter = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(2.15, 2.45, 36)), prismRingMat);
  prismRingOuter.rotation.x = Math.PI * 0.5;
  const prismRingInner = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.72, 1.86, 36)), prismRingMat);
  prismRingInner.rotation.x = Math.PI * 0.35;
  beaconRotor.add(prismRingOuter, prismRingInner);

  // 灯室中心柔和爆发光晕
  const beaconHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffe2a8,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const beaconHalo = new THREE.Sprite(beaconHaloMat);
  beaconHalo.scale.set(5.4, 5.4, 1);
  beaconRotor.add(beaconHalo);

  // [PointLight #5] 灯塔魔导核心主灯
  const beaconLight = new THREE.PointLight(0xffdf9e, 4.2, 34, 1.45);
  beaconLight.position.set(0, 0, 0);
  beaconRotor.add(beaconLight);

  // 创建双向 34 米旋转体积光锥（自定义 GLSL Fresnel + 微尘丝缕 + 双频极光混色 Shader）
  function createLighthouseBeam(length, nearR, farR) {
    const geo = tracker.geo(new THREE.CylinderGeometry(nearR, farR, length, 24, 1, true));
    // 将圆柱沿 +Z 方向平铺，近端位于原点 (0,0,0)
    geo.translate(0, -length * 0.5, 0);
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColA: { value: new THREE.Color(0xffe1a0) },
        uColB: { value: new THREE.Color(0xfff5d6) },
        uOpacity: { value: 0.32 },
        uAuroraMix: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColA;
        uniform vec3 uColB;
        uniform float uOpacity;
        uniform float uAuroraMix;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vec3 V = normalize(vViewPos);
          float fresnel = pow(abs(dot(normalize(vNormalV), V)), 1.55);
          // vUv.y = 1 在灯室近端，0 在 34 米远端
          float distFade = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
          float coreHot = pow(vUv.y, 2.2) * 0.55;
          float rays = 0.72 + 0.28 * sin(vUv.x * 37.699 + uTime * 1.1) * cos(vUv.y * 16.0 - uTime * 1.8);
          float dust = 0.82 + 0.18 * sin(vUv.y * 28.0 - uTime * 2.4 + vUv.x * 18.84);
          float ribbon = 0.5 + 0.5 * sin(vUv.x * 12.566 + vUv.y * 10.0 - uTime * 2.6);
          vec3 col = mix(uColA, uColB, ribbon * (0.35 + uAuroraMix * 0.65));
          float alpha = fresnel * (distFade + coreHot) * rays * dust * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
        }
      `,
    }));
    return { mesh: new THREE.Mesh(geo, mat), mat };
  }

  // 主光束（局部56m ≈ 世界31m，微微俯倾横扫夜海月道与海蚀岩崖）+ 对向副光束（局部46m ≈ 世界26m，平扫远海星穹）
  const mainBeam = createLighthouseBeam(56.0, 0.78, 6.8);
  mainBeam.mesh.rotation.x = 0.22; // 向下微倾扫过海面与礁崖
  const secondaryBeam = createLighthouseBeam(46.0, 0.68, 5.6);
  secondaryBeam.mesh.rotation.y = Math.PI;
  secondaryBeam.mesh.rotation.x = 0.06;
  beaconRotor.add(mainBeam.mesh, secondaryBeam.mesh);

  // 灯塔调频魔导底座石碑（位于观塔连桥入口交互点 x: 13.4, z: -0.95）
  const prismPedestal = new THREE.Group();
  prismPedestal.position.set(13.4, 0.02, -0.95);
  const pedStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.44, 1.05, 8)), porcelainStoneMat);
  pedStone.position.y = 0.52;
  const pedCrystal = H.createCrystalCluster(tracker, { scale: 0.46, color: 0x7dd3fc, emissive: 0x0284c7 });
  pedCrystal.group.position.y = 1.02;
  prismPedestal.add(pedStone, pedCrystal.group);
  group.add(prismPedestal);

  group.add(lighthouseRoot);

  /* ==========================================================================
   * 阶段二 · 前景纵深取景框（左/右海风斜树、前景风化礁石与近景花丛）
   * ========================================================================== */
  const fgTreeL = H.createStylizedTree(tracker, { style: 'mapleBlue', scale: 1.08, seed: 5 });
  fgTreeL.group.position.set(-19.8, -0.1, 4.4);
  fgTreeL.group.rotation.z = -0.12; // 海风向陆地吹斜
  const fgTreeR = H.createStylizedTree(tracker, { style: 'oak', scale: 0.96, seed: 17 });
  fgTreeR.group.position.set(20.6, -0.1, 4.2);
  fgTreeR.group.rotation.z = -0.16;
  const midBackTree = H.createStylizedTree(tracker, { style: 'mapleBlue', scale: 0.82, seed: 29 });
  midBackTree.group.position.set(-22.2, 0, -2.5);
  group.add(fgTreeL.group, fgTreeR.group, midBackTree.group);
  customUpdaters.push((dt, elapsed, env) => {
    fgTreeL.update(elapsed, env);
    fgTreeR.update(elapsed, env);
    midBackTree.update(elapsed, env);
  });

  // 前景左右风化海礁剪影
  [[-15.2, 0.25, 4.3, 1.3, 0.7, 0.9], [14.2, 0.2, 4.5, 1.4, 0.8, 1.0], [21.8, 0.4, 1.2, 1.6, 1.1, 1.2]].forEach(([x, y, z, sx, sy, sz]) => {
    const rock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.95, 0)), basaltMat);
    rock.scale.set(sx, sy, sz);
    rock.position.set(x, y, z);
    group.add(rock);
  });

  /* ==========================================================================
   * 权威出口构建（buildPortalsFromMeta · 100% 匹配 meta.connections）
   * ========================================================================== */
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      town: { x: -21.2, z: 0.6, spawnX: -19.0, spawnZ: 0.6, color: 0x60a5fa },
    },
    SCENE_META.walkBounds
  );
  // 设置场景默认出生点：中段黄金观景位，左侧观贝栈台、中景银白月道与海蚀岩崖、右侧月虹灯塔与旋转光束全景同框
  spawns.default = [-1.6, 0.7];
  portalMarkers.forEach((m) => floorMarkers.push(m));

  /* ==========================================================================
   * 阶段四 · 创意化：5 大高质感微交互状态与地面提示符
   * ========================================================================== */
  // 交互①：灯塔调频模式（0 = 暖琥珀海航光 | 1 = 冰蓝月虹极光频 | 2 = 双色星辰谐振频）
  const LIGHTHOUSE_MODES = [
    {
      label: '暖琥珀海航光',
      colA: 0xffe09c,
      colB: 0xbae6fd,
      secColA: 0xffd27d,
      secColB: 0xe0f2fe,
      lightCol: 0xffdf9e,
      pulseCol: 0xffcb74,
      auroraMix: 0.25,
      auroraHorizon: 0.22,
      speed: 0.34,
      beamOp: 0.48,
      haloScale: 6.2,
      ringOp: 0.18,
      msg: '灯塔棱镜回归「暖琥珀海航光」，温暖的航标长柱稳稳拂过辽阔月海，为夜航渔船指引归途。',
    },
    {
      label: '冰蓝月虹极光频',
      colA: 0x38bdf8,
      colB: 0xc4b5fd,
      secColA: 0x7dd3fc,
      secColB: 0xe0f2fe,
      lightCol: 0x7dd3fc,
      pulseCol: 0x38bdf8,
      auroraMix: 1.0,
      auroraHorizon: 0.68,
      speed: 0.92,
      beamOp: 0.48,
      haloScale: 7.4,
      ringOp: 0.72,
      msg: '魔导棱镜共振成功！旋转体积光束瞬间化作「冰蓝月虹极光频」，天海尽头亮起横贯海平线的冰蓝月虹倒影！',
    },
    {
      label: '双色星辰谐振频',
      colA: 0x60a5fa,
      colB: 0xfde047,
      secColA: 0xf472b6,
      secColB: 0x7dd3fc,
      lightCol: 0xbae6fd,
      pulseCol: 0xa78bfa,
      auroraMix: 0.85,
      auroraHorizon: 0.82,
      speed: 1.18,
      beamOp: 0.52,
      haloScale: 8.1,
      ringOp: 0.92,
      msg: '菲涅尔透镜进入「双色星辰谐振频」——冰蓝月虹与香槟星芒交错旋转，整片东境海崖仿佛置身星辰之海！',
    },
  ];
  let lighthouseModeIdx = 0;
  let lighthouseBoost = 0;

  // 交互②：月虹螺拾遗星链状态（0 ~ 5 枚）
  let collectedShells = 0;
  let rainbowRingPulse = 0;

  // 交互③：崖边眺望海蚀柱状态
  let overlookCount = 0;
  const rippleQueue = []; // { atElapsed, u, v }

  // 交互④：露台晚宴 6 风灯级联点亮状态
  let villaBanquetLit = false;
  let villaCascadeClock = 0;

  // 交互⑤：双石灯笼祈风花瓣海风状态
  let prayerWindBoost = 0;

  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    mk.group.position.set(x, 0.02, z);
    group.add(mk.group);
    floorMarkers.push(mk);
    return mk;
  }

  addInteractMarker(13.4, -0.6, 0x38bdf8);
  addInteractMarker(-6.8, 1.5, 0xf9a8d4);
  addInteractMarker(2.2, -1.9, 0x7dd3fc);
  addInteractMarker(-14.8, -1.1, 0xfbbf24);
  addInteractMarker(8.6, -1.5, 0xfde68a);

  let currentElapsedRef = 0;

  const interactables = [
    {
      id: 'lighthouse_prism',
      label: '调频海崖灯塔魔导棱镜',
      prompt: '按 [E] 调频灯塔旋转体积光束',
      x: 13.4,
      z: -0.6,
      radius: 2.35,
      onInteract() {
        lighthouseModeIdx = (lighthouseModeIdx + 1) % LIGHTHOUSE_MODES.length;
        lighthouseBoost = 1.0;
        const m = LIGHTHOUSE_MODES[lighthouseModeIdx];
        playSfx('crystal');
        playSfx('magic');
        triggerAtmospherePulse({ color: m.pulseCol, intensity: 7.5, x: 12.4, y: 8.5, z: -10 });
        water.triggerRipple(0.66, 0.44);
        notify(`✦ 灯塔棱镜调频 · 【${m.label}】——${m.msg}`, 4600);
      },
    },
    {
      id: 'moonbow_shells',
      label: '拾取白沙湾月虹螺',
      prompt: '按 [E] 拾取散发虹彩的月虹螺',
      x: -6.8,
      z: 1.5,
      radius: 2.35,
      onInteract() {
        if (collectedShells < 5) {
          const item = shellItems[collectedShells];
          item.state = 'flying';
          item.flyT = 0;
          collectedShells += 1;
          const pal = shellPalette[item.idx];
          playSfx('chime');
          if (collectedShells === 5) {
            playSfx('magic');
            rainbowRingPulse = 1.0;
          }
          triggerShellBurst(item.startPos, pal.emissive);
          triggerAtmospherePulse({
            color: pal.emissive,
            intensity: collectedShells === 5 ? 7.2 : 4.6,
            x: -6.8,
            y: 2.4,
            z: 0.6,
          });
          const lines = [
            `拾得第 1/5 枚「${item.name}」！微凉的螺壳凌空浮起，在星丝间缀下第一缕海潮微光。`,
            `拾得第 2/5 枚「${item.name}」！海浪曾把它轻推到脚边，如今它化作星链上的霞色珠辉。`,
            `拾得第 3/5 枚「${item.name}」！凑近聆听，螺壳深处仍留着维斯特利亚海岸悠长的潮汐声。`,
            `拾得第 4/5 枚「${item.name}」！四枚月虹螺彼此呼应，淡紫星链在白沙湾上空轻柔旋转。`,
            `✦ 集齐全部 5/5 枚「${item.name}」！五枚月虹螺连成璀璨的「月虹贝壳星链」，珍珠虹环在海风中盛放——这是只属于《海与贝壳》之夜的珍贵纪念。`,
          ];
          notify(lines[collectedShells - 1], collectedShells === 5 ? 5200 : 4000);
        } else {
          rainbowRingPulse = 1.0;
          playSfx('chime');
          playSfx('crystal');
          triggerShellBurst(starChainCenter, 0x93c5fd);
          triggerAtmospherePulse({ color: 0xa78bfa, intensity: 5.8, x: -6.8, y: 2.5, z: 0.5 });
          notify('轻触半空旋转的「月虹贝壳星链」，五枚月虹螺齐声清鸣，折射出如梦似幻的珍珠虹环。', 4000);
        }
      },
    },
    {
      id: 'cliff_overlook',
      label: '倚栏远眺海蚀柱与月海',
      prompt: '按 [E] 倚靠旧木栏眺望海蚀柱与月海',
      x: 2.2,
      z: -1.9,
      radius: 2.2,
      onInteract() {
        overlookCount += 1;
        gullSwoopTimer = 4.6;
        playSfx('wind');
        playSfx('water');
        // 连续调度 3 圈远海发光浪花涟漪
        water.triggerRipple(0.52, 0.28);
        rippleQueue.push(
          { at: currentElapsedRef + 0.45, u: 0.44, v: 0.38 },
          { at: currentElapsedRef + 0.95, u: 0.60, v: 0.34 }
        );
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.5, x: 3.4, y: 2.5, z: -8.0 });
        const monologues = [
          '咸润的海风拂起银发，三圈月光浪花在海蚀石拱门下荡开，海鸥振翅掠过波光银道——真想一直这样悠闲地看下去。',
          '潮声一波叠着一波轻拍玄武岩礁底，远方的孤帆与灯塔长光交错，连前世累积的疲惫都随夜潮散去了。',
          '草甸上的金黄与天蓝野花随海风伏低又扬起。原来不用追赶任何人，光是站在这片海崖吹风就足够幸福。',
        ];
        notify(monologues[(overlookCount - 1) % monologues.length], 4400);
      },
    },
    {
      id: 'villa_lanterns',
      label: '点亮海滨别墅露台晚宴风灯',
      prompt: '按 [E] 点亮 / 调暖露台晚宴风灯',
      x: -14.8,
      z: -1.1,
      radius: 2.35,
      onInteract() {
        villaBanquetLit = !villaBanquetLit;
        villaCascadeClock = 0;
        playSfx('fire');
        playSfx('chime');
        triggerAtmospherePulse({
          color: villaBanquetLit ? 0xffb347 : 0x93c5fd,
          intensity: villaBanquetLit ? 6.2 : 3.2,
          x: -14.8,
          y: 3.2,
          z: -1.4,
        });
        notify(
          villaBanquetLit
            ? '六盏锻铁风灯沿白石露台依次点亮！暖橘烛火与法式落地窗辉光交织，海滨露台化作星夜红茶晚宴。'
            : '轻手将露台风灯调为柔和微光，把星河与银色月海的静谧还给海滨别墅外廊。',
          4200
        );
      },
    },
    {
      id: 'stone_lanterns_prayer',
      label: '海崖双石灯笼祈风',
      prompt: '按 [E] 轻抚雕花石灯笼·祈愿花海微风',
      x: 8.6,
      z: -1.5,
      radius: 2.25,
      onInteract() {
        prayerWindBoost = 1.0;
        playSfx('chime');
        playSfx('wind');
        triggerAtmospherePulse({ color: 0xffe082, intensity: 6.4, x: 3.6, y: 2.6, z: -2.4 });
        notify('轻抚雕花石灯笼拂去海雾，东西两盏暖灯同步绽放温润金芒，满载金蓝荧光花瓣的柔和海风拂过整片草甸！', 4300);
      },
    },
  ];

  /* ==========================================================================
   * 可选 NPC 彩蛋：艾丽丝在白石露台旁眺望月海
   * ========================================================================== */
  const npcs = [
    {
      spriteId: 'alice',
      name: '艾丽丝',
      x: -12.2,
      z: 0.4,
      height: 2.35,
      facing: 1,
      greeting: '海风把烦心事都吹散了呢。姐姐，今晚的月光在海面上铺得好长，一起去灯塔下面走走吗？',
    },
  ];

  /* ==========================================================================
   * 实时动态帧更新 update(dt, elapsed, env)
   * ========================================================================== */
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpSecA = new THREE.Color();
  const tmpSecB = new THREE.Color();
  const tmpLightC = new THREE.Color();
  const UP_AXIS = new THREE.Vector3(0, 1, 0);
  const tmpShellTarget = new THREE.Vector3();
  const boostWindEnv = { windStrength: 0.25 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(dt, 0.08);
    currentElapsedRef = elapsed;

    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const rain = env.rainIntensity || 0;
    const fog = env.fogDensity || 0;
    const wind = env.windStrength || 0.25;
    const flash = env.lightningFlash || 0;

    // 1. 无垠大海、银白月光海道、月光轮廓海蚀岩崖与拍岸白沫 Shader 更新
    water.update(elapsed, env);
    moonRoadMat.uniforms.uTime.value = elapsed;
    moonRoadMat.uniforms.uIntensity.value = Math.max(0.28, (0.32 + nightF * 0.72 + duskF * 0.46) * (1.0 - fog * 0.48));
    moonRoadMat.uniforms.uColorCore.value.setHex(duskF > 0.45 ? 0xffe4bc : sunF > 0.5 ? 0xfff8e6 : 0xf4f9ff);
    moonRoadMat.uniforms.uColorEdge.value.setHex(duskF > 0.45 ? 0xfca5a5 : sunF > 0.5 ? 0xbae6fd : 0x93c5fd);

    moonlitReefMat.uniforms.uTime.value = elapsed;
    moonlitReefMat.uniforms.uNight.value = nightF;
    moonlitReefMat.uniforms.uDusk.value = duskF;
    moonlitReefMat.uniforms.uSun.value = sunF;
    moonlitReefMat.uniforms.uFlash.value = flash;

    for (let i = rippleQueue.length - 1; i >= 0; i--) {
      if (elapsed >= rippleQueue[i].at) {
        water.triggerRipple(rippleQueue[i].u, rippleQueue[i].v);
        rippleQueue.splice(i, 1);
      }
    }
    foamMat.uniforms.uTime.value = elapsed;
    foamMat.uniforms.uWind.value = wind + rain * 0.45;
    foamMat.uniforms.uOpacity.value = 0.44 + sunF * 0.14 + nightF * 0.16 + wind * 0.16 + flash * 0.35;
    foamMat.uniforms.uColor.value.setHex(duskF > 0.45 ? 0xffdfc4 : sunF > 0.5 ? 0xf0f9ff : 0xcceeff);

    // 礁石拍岸白环呼吸
    for (const rh of reefHaloMats) {
      const pulse = 1.0 + Math.sin(elapsed * 2.1 + rh.phase) * 0.12;
      rh.mesh.scale.set(rh.baseSX * pulse, rh.baseSZ * pulse, 1);
      rh.mat.opacity = (0.24 + 0.14 * Math.sin(elapsed * 2.1 + rh.phase)) * (0.8 + wind * 0.4 + sunF * 0.15);
    }

    // 远航孤帆缓慢巡航与轻微颠簸
    shipGroup.position.x = ((elapsed * 0.45 + 24) % 72) - 36;
    shipGroup.position.y = -3.12 + Math.sin(elapsed * 1.9) * 0.08;
    shipGroup.rotation.z = Math.sin(elapsed * 1.5) * 0.06;
    mastLampMat.opacity = 0.32 + nightF * 0.56 + duskF * 0.38;

    // 2. 雨天 PBR 湿润反光响应
    for (const entry of rainReactiveMats) {
      entry.mat.roughness = THREE.MathUtils.lerp(entry.dryR, entry.wetR, Math.min(1, rain * 1.2));
    }

    // 3. 野花草甸、海岸蒲苇、别墅纱幔与纹章旗迎海风飘拂（自大海 -Z 吹向露台 +Z，绝不穿墙）
    if (prayerWindBoost > 0.01) {
      boostWindEnv.windStrength = Math.min(1.4, wind + prayerWindBoost * 0.9);
      meadow.update(elapsed, boostWindEnv);
    } else {
      meadow.update(elapsed, env);
    }
    for (const r of reedPivots) {
      const sway = (0.06 + wind * 0.14 + prayerWindBoost * 0.15) * Math.sin(elapsed * 2.4 + r.phase);
      r.group.rotation.z = sway;
    }
    for (const c of villaCurtains) {
      c.pivot.rotation.x = -(0.1 + Math.abs(Math.sin(elapsed * (1.5 + wind * 1.8) + c.phase)) * (0.08 + wind * 0.16));
      c.pivot.rotation.z = Math.cos(elapsed * 1.3 + c.phase) * 0.05;
    }
    for (const b of villaBanners) {
      b.pivot.rotation.x = -(0.08 + Math.abs(Math.sin(elapsed * (1.8 + wind * 2.0) + b.phase)) * (0.09 + wind * 0.17));
    }

    // 4. 盘旋海鸥群（含眺望交互触发的掠海俯冲演出）
    if (gullSwoopTimer > 0) gullSwoopTimer = Math.max(0, gullSwoopTimer - safeDt);
    const swoopFactor = Math.sin(Math.min(1, gullSwoopTimer / 4.6) * Math.PI);
    for (const o of seagulls) {
      const ang = elapsed * (o.speed + swoopFactor * 0.55) + o.phase;
      const gx = o.cx + Math.cos(ang) * o.rx;
      const gz = o.cz + Math.sin(ang) * o.rz + swoopFactor * 4.2;
      const gy = o.baseY - swoopFactor * 3.1 + Math.sin(elapsed * 1.7 + o.phase) * 0.55;
      o.gull.group.position.set(gx, gy, gz);
      // 朝向运动切线方向
      const dx = -Math.sin(ang) * o.rx;
      const dz = Math.cos(ang) * o.rz;
      o.gull.group.rotation.y = Math.atan2(dx, dz);
      o.gull.group.rotation.z = -0.22 - swoopFactor * 0.2;
      const flap = Math.sin(elapsed * (o.flapSpeed + swoopFactor * 4.5) + o.phase * 2.0) * 0.52;
      o.gull.leftPivot.rotation.z = flap;
      o.gull.rightPivot.rotation.z = -flap;
    }

    // 5. 灯塔旋转体积光束 & 魔导棱镜 3 频调频演出
    const mode = LIGHTHOUSE_MODES[lighthouseModeIdx];
    lighthouseBoost = Math.max(0, lighthouseBoost - safeDt * 0.85);
    const smoothK = 1 - Math.exp(-safeDt * 3.6);

    beaconRotor.rotation.y += safeDt * (mode.speed + lighthouseBoost * 1.2);
    lensCore.rotation.y -= safeDt * 1.6;
    lensRingB.rotation.x = elapsed * 1.4;
    lensRingB.rotation.y = elapsed * 0.9;
    prismRingOuter.rotation.z = elapsed * 0.75;
    prismRingInner.rotation.z = -elapsed * 1.25;

    tmpColA.setHex(mode.colA);
    tmpColB.setHex(mode.colB);
    tmpSecA.setHex(mode.secColA);
    tmpSecB.setHex(mode.secColB);
    tmpLightC.setHex(mode.lightCol);

    mainBeam.mat.uniforms.uTime.value = elapsed;
    mainBeam.mat.uniforms.uColA.value.lerp(tmpColA, smoothK);
    mainBeam.mat.uniforms.uColB.value.lerp(tmpColB, smoothK);
    mainBeam.mat.uniforms.uAuroraMix.value += (mode.auroraMix - mainBeam.mat.uniforms.uAuroraMix.value) * smoothK;

    secondaryBeam.mat.uniforms.uTime.value = elapsed;
    secondaryBeam.mat.uniforms.uColA.value.lerp(tmpSecA, smoothK);
    secondaryBeam.mat.uniforms.uColB.value.lerp(tmpSecB, smoothK);
    secondaryBeam.mat.uniforms.uAuroraMix.value += (mode.auroraMix - secondaryBeam.mat.uniforms.uAuroraMix.value) * smoothK;

    // 昼夜与大雾对体积光束穿透度的影响：夜晚与海雾中光柱尤为壮观
    const envBeamMult = 0.55 + duskF * 0.45 + nightF * 0.78 + fog * 0.32 + lighthouseBoost * 0.45;
    mainBeam.mat.uniforms.uOpacity.value = mode.beamOp * envBeamMult;
    secondaryBeam.mat.uniforms.uOpacity.value = mode.beamOp * 0.85 * envBeamMult;

    lensCoreMat.emissive.lerp(tmpLightC, smoothK);
    lensCoreMat.emissiveIntensity = (2.6 + nightF * 1.2 + lighthouseBoost * 2.2);
    beaconLight.color.lerp(tmpLightC, smoothK);
    beaconLight.intensity = (2.4 + nightF * 2.2 + duskF * 1.2 + lighthouseBoost * 4.5 + flash * 1.5);
    beaconHaloMat.color.lerp(tmpLightC, smoothK);
    const targetHaloSc = (mode.haloScale + lighthouseBoost * 2.2) * (0.94 + 0.06 * Math.sin(elapsed * 4.2));
    beaconHalo.scale.set(targetHaloSc, targetHaloSc, 1);
    beaconHaloMat.opacity = Math.min(0.98, (0.55 + nightF * 0.38 + lighthouseBoost * 0.3));

    prismRingMat.color.lerp(tmpColA, smoothK);
    prismRingMat.opacity += ((mode.ringOp + lighthouseBoost * 0.4) - prismRingMat.opacity) * smoothK;
    pedCrystal.mat.emissive.lerp(tmpColA, smoothK);
    pedCrystal.mat.emissiveIntensity = 0.55 + mode.auroraMix * 0.65 + lighthouseBoost * 1.4;
    beaconTipMat.opacity = 0.45 + 0.45 * Math.sin(elapsed * 3.0);

    // 远海水平线月虹极光倒影带联动
    horizonAuroraMat.uniforms.uTime.value = elapsed;
    horizonAuroraMat.uniforms.uColA.value.lerp(tmpColA, smoothK);
    horizonAuroraMat.uniforms.uColB.value.lerp(tmpColB, smoothK);
    const targetHorizonInt = mode.auroraHorizon * (0.35 + nightF * 0.78 + duskF * 0.35) + lighthouseBoost * 0.32;
    horizonAuroraMat.uniforms.uIntensity.value += (targetHorizonInt - horizonAuroraMat.uniforms.uIntensity.value) * smoothK;

    lhDoorLight.intensity = (0.7 + duskF * 1.1 + nightF * 1.5) * (0.95 + 0.05 * Math.sin(elapsed * 6.1));

    // 6. 【创意亮点②】月虹螺飞行入链动画、半空星链旋转与珍珠虹环绽放
    starChainGroup.rotation.y = elapsed * 0.55;
    starChainGroup.position.y = starChainCenter.y + Math.sin(elapsed * 1.8) * 0.1;
    const targetWireOp = collectedShells > 0 ? (0.28 + collectedShells * 0.12) : 0.06;
    starWireMat.opacity += (targetWireOp - starWireMat.opacity) * smoothK;
    shellChainLight.intensity += ((0.2 + collectedShells * 0.46 + rainbowRingPulse * 2.4) - shellChainLight.intensity) * smoothK;

    if (rainbowRingPulse > 0) rainbowRingPulse = Math.max(0, rainbowRingPulse - safeDt * 0.35);
    rainbowRingMat.uniforms.uTime.value = elapsed;
    const targetRingOp = collectedShells >= 5 ? (0.48 + rainbowRingPulse * 0.52) : rainbowRingPulse * 0.45;
    rainbowRingMat.uniforms.uOpacity.value += (targetRingOp - rainbowRingMat.uniforms.uOpacity.value) * smoothK;
    rainbowRingMesh.rotation.z = -elapsed * 0.35;

    for (const s of shellItems) {
      if (s.state === 'ground') {
        s.conch.group.position.y = s.startPos.y + Math.sin(elapsed * 2.5 + s.idx) * 0.03;
        s.haloMat.opacity = 0.32 + 0.25 * Math.sin(elapsed * 3.2 + s.idx);
      } else if (s.state === 'flying') {
        s.flyT = Math.min(1, s.flyT + safeDt * 0.92);
        const ease = 1 - Math.pow(1 - s.flyT, 3);
        tmpShellTarget.copy(s.targetLocal).applyAxisAngle(UP_AXIS, starChainGroup.rotation.y).add(starChainGroup.position);
        s.conch.group.position.lerpVectors(s.startPos, tmpShellTarget, ease);
        // 螺旋抛物抬升弧线
        s.conch.group.position.y += Math.sin(ease * Math.PI) * 1.35;
        s.conch.group.rotation.y += safeDt * 5.2;
        s.haloMat.opacity = 0.85;
        if (s.flyT >= 1) {
          s.state = 'orbit';
          coveGroup.remove(s.conch.group);
          starChainGroup.add(s.conch.group);
          s.conch.group.position.copy(s.targetLocal);
          s.conch.group.scale.setScalar(0.92);
          triggerShellBurst(tmpShellTarget, shellPalette[s.idx].emissive);
        }
      } else if (s.state === 'orbit') {
        s.conch.group.rotation.y = elapsed * 1.2 + s.idx;
        s.conch.group.rotation.x = Math.sin(elapsed * 1.9 + s.idx) * 0.25;
        s.haloMat.opacity = 0.55 + 0.3 * Math.sin(elapsed * 3.8 + s.idx);
      }
    }

    // 月虹螺星尘爆裂粒子更新
    if (shellBurstLife > 0) {
      shellBurstLife = Math.max(0, shellBurstLife - safeDt * 0.88);
      shellBurstMat.opacity = shellBurstLife * 0.92;
      const arr = shellBurstGeo.attributes.position.array;
      for (let i = 0; i < shellBurstCount; i++) {
        arr[i * 3] += shellBurstVel[i].vx * safeDt;
        arr[i * 3 + 1] += shellBurstVel[i].vy * safeDt;
        arr[i * 3 + 2] += shellBurstVel[i].vz * safeDt;
        shellBurstVel[i].vy -= safeDt * 1.35;
      }
      shellBurstGeo.attributes.position.needsUpdate = true;
    } else {
      shellBurstMat.opacity = 0;
    }

    // 7. 露台晚宴 6 盏风灯级联点亮 & 别墅落地窗烛光呼应
    villaCascadeClock += safeDt;
    const baseVillaLevel = 0.22 + duskF * 0.45 + nightF * 0.52;
    let avgLantern = 0;
    for (const ln of villaLanterns) {
      const target = villaBanquetLit
        ? (villaCascadeClock >= ln.delay ? 1.55 : baseVillaLevel)
        : baseVillaLevel * 0.72;
      ln.litAmount += (target - ln.litAmount) * (1 - Math.exp(-safeDt * 4.5));
      const flk = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + ln.delay * 9.0);
      ln.glassMat.emissiveIntensity = ln.litAmount * 2.1 * flk;
      ln.haloMat.opacity = Math.min(0.95, ln.litAmount * 0.52 * flk);
      const hs = 1.65 + ln.litAmount * 0.95;
      ln.halo.scale.set(hs, hs, 1);
      avgLantern += ln.litAmount;
    }
    avgLantern /= villaLanterns.length;
    terraceLight.intensity = (0.7 + avgLantern * 2.45) * (0.94 + 0.06 * Math.sin(elapsed * 8.4));

    const winLevel = 0.55 + avgLantern * 0.85 + duskF * 0.25 + nightF * 0.35;
    for (let i = 0; i < villaWindowMats.length; i++) {
      villaWindowMats[i].emissiveIntensity = winLevel;
      villaWindowHalos[i].opacity = Math.min(0.72, 0.16 + avgLantern * 0.34);
    }
    tableFlames.forEach((f, idx) => {
      const sc = (villaBanquetLit ? 1.35 : 0.75) * (0.88 + 0.22 * Math.sin(elapsed * 11 + idx * 1.9));
      f.scale.set(1, sc, 1);
    });

    // 晚宴暖橘荧光微粒袅袅升腾
    const emberTargetOp = villaBanquetLit ? 0.78 : 0.12;
    banquetEmberMat.opacity += (emberTargetOp - banquetEmberMat.opacity) * smoothK;
    const eArr = banquetEmberGeo.attributes.position.array;
    for (let i = 0; i < banquetEmberCount; i++) {
      const m = banquetEmberMeta[i];
      m.y += safeDt * m.speed * (villaBanquetLit ? 1.45 : 0.55);
      if (m.y > 3.8) m.y = 0.55;
      eArr[i * 3] = m.bx + Math.sin(elapsed * 1.4 + m.phase) * 0.22;
      eArr[i * 3 + 1] = m.y;
      eArr[i * 3 + 2] = m.bz + Math.cos(elapsed * 1.2 + m.phase) * 0.22;
    }
    banquetEmberGeo.attributes.position.needsUpdate = true;

    // 8. 崖边双石灯笼更新与祈风金蓝荧光花瓣海风旋流
    stoneLanternW.update(elapsed, env);
    stoneLanternE.update(elapsed, env);
    if (prayerWindBoost > 0) prayerWindBoost = Math.max(0, prayerWindBoost - safeDt * 0.22);
    for (const lp of lanternPulseHalos) {
      lp.mat.opacity = prayerWindBoost * 0.82 * (0.9 + 0.1 * Math.sin(elapsed * 10));
      const sc = 3.2 + prayerWindBoost * 2.6;
      lp.sprite.scale.set(sc, sc, 1);
    }

    const petalOp = Math.min(0.95, 0.26 + nightF * 0.28 + prayerWindBoost * 0.65);
    windPetalMat.opacity = petalOp;
    const petalSpd = 0.65 + wind * 1.6 + prayerWindBoost * 3.4;
    for (let i = 0; i < windPetalCount; i++) {
      const p = windPetalData[i];
      p.x += p.vx * petalSpd * safeDt;
      p.y += Math.sin(elapsed * 2.2 + p.phase) * safeDt * (0.45 + prayerWindBoost * 1.1);
      p.z += Math.cos(elapsed * 1.5 + p.phase) * safeDt * 0.38;
      if (p.x < -12) {
        p.x = 15 + Math.random() * 4;
        p.y = 0.45 + Math.random() * 3.2;
        p.z = -3.6 + Math.random() * 4.0;
      }
      petalDummy.position.set(p.x, Math.max(0.25, p.y), p.z);
      petalDummy.rotation.set(elapsed * 1.7 + p.phase, elapsed * 2.3 + p.phase, elapsed * 1.2);
      petalDummy.scale.setScalar(p.scale * (0.85 + prayerWindBoost * 0.55));
      petalDummy.updateMatrix();
      windPetalInst.setMatrixAt(i, petalDummy.matrix);
    }
    windPetalInst.instanceMatrix.needsUpdate = true;

    // 9. 树木与地面交互/传送提示符更新
    for (const fn of customUpdaters) fn(safeDt, elapsed, env);
    for (const mk of floorMarkers) mk.update(elapsed);
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["beach"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
