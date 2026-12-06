/**
 * js/world3d/layers/auditorium/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 皇家星穹大礼堂 (auditorium) — 远景精修层（Far Layer）
 *
 * 设计铁律（严格零 import，自包含供 ESM 与 file:// 双轨加载）：
 *   1. R1 远景蓝金星象仪大穹顶深景：
 *      - 可逆开孔改造基底平封后壁与低矮平顶，保留《七座山》巨幅壁画、7 道白石肋拱与 6 扇高窗/玫瑰彩窗；
 *        将彩窗玻璃可逆升级为半透宝石琉璃，透出后殿深邃圣堂全景（dispose() 100% 无损复原）。
 *      - 使用 H.createPaintedBackdropPlane 挂载 assets/world3d/backdrops/auditorium_far.webp
 *        （配置 world-textures.js 合法星穹预设 fallbackType: 'night'，离线与实机皆零报错）。
 *      - 构筑升穹式蓝金星图穹顶苍穹罩与两侧高墙封边，四机位任意角度零穿帮、零黑边。
 *      - 叠构双组多层 3D 蓝金星象仪天球环轨（后殿圣龛巨型黄道星象仪 + 中殿穹顶星冠天球仪），
 *        含逆向旋转黄道金环、程序化星图符文透光带、十二星宿菱晶、极星辉核与星穹微光星海。
 *   2. R7 体积星穹光尘与动态呼吸：
 *      - 沿 6 扇哥特彩窗与中央巨型玫瑰彩窗斜泻入殿的蓝金圣光光尘（H.createSunbeamDustMotes），
 *        全昼夜（dawn/noon/dusk/night）、雾气、风力与雷闪零 GC 顺滑联动。
 *   3. 零新增 PointLight，全部资源归 H.createTracker() 闭环回收。
 */

const BACK_WALL_Z = -11.0;

// 与 scenes/auditorium.js 完全对齐的 6 扇哥特彩窗坐标规格
const REAR_GOTHIC_WINDOWS = [
  { x: -16.8, y: 7.38, w: 2.10, h: 3.44, theme: 'frost',  az: 0.24 },
  { x: -11.6, y: 7.42, w: 2.20, h: 3.54, theme: 'starry', az: 0.16 },
  { x: -6.9,  y: 7.42, w: 2.20, h: 3.54, theme: 'cobalt', az: 0.08 },
  { x:  6.9,  y: 7.42, w: 2.20, h: 3.54, theme: 'cobalt', az: -0.08 },
  { x:  11.6, y: 7.42, w: 2.20, h: 3.54, theme: 'starry', az: -0.16 },
  { x:  16.8, y: 7.38, w: 2.10, h: 3.44, theme: 'frost',  az: -0.24 },
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(THREE, tracker, canvas, { repeatX = 1, repeatY = 1, wrapRepeat = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (wrapRepeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 程序化星图符文透光带贴图（1024×128，深蓝星穹刻线 × 香槟星金黄道十二宫符文）
 */
function createZodiacRuneBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  // 柔和深钴蓝发光底带
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, 'rgba(14, 38, 102, 0.0)');
  bg.addColorStop(0.22, 'rgba(22, 88, 235, 0.22)');
  bg.addColorStop(0.5, 'rgba(56, 189, 248, 0.28)');
  bg.addColorStop(0.78, 'rgba(22, 88, 235, 0.22)');
  bg.addColorStop(1.0, 'rgba(14, 38, 102, 0.0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 上下双层香槟金星轨细线
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.88)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 18); ctx.lineTo(w, 18);
  ctx.moveTo(0, h - 18); ctx.lineTo(w, h - 18);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 27); ctx.lineTo(w, 27);
  ctx.moveTo(0, h - 27); ctx.lineTo(w, h - 27);
  ctx.stroke();

  // 72 等分天球黄经刻度线
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    const mid = i % 3 === 0;
    const tickH = major ? 18 : mid ? 11 : 6;
    ctx.strokeStyle = major
      ? 'rgba(254, 243, 199, 0.92)'
      : 'rgba(147, 197, 253, 0.68)';
    ctx.lineWidth = major ? 2.0 : 1.0;
    ctx.beginPath();
    ctx.moveTo(x, 18); ctx.lineTo(x, 18 + tickH);
    ctx.moveTo(x, h - 18); ctx.lineTo(x, h - 18 - tickH);
    ctx.stroke();
  }

  // 12 组星宿菱星与纯几何星芒刻度（零罗马文字）
  const segW = w / 12;
  const cy = h * 0.5;

  for (let i = 0; i < 12; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 0;

    // 菱形星宿框
    ctx.strokeStyle = isGold ? 'rgba(253, 230, 138, 0.92)' : 'rgba(186, 230, 253, 0.92)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 23);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx, cy + 23);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
    ctx.stroke();

    // 中心纯几何星芒符号（零罗马数字）
    ctx.fillStyle = isGold ? 'rgba(254, 249, 195, 0.95)' : 'rgba(224, 242, 254, 0.95)';
    const pts = i % 3 === 0 ? 8 : 4;
    ctx.beginPath();
    for (let p = 0; p < pts * 2; p++) {
      const r = p % 2 === 0 ? 11 : 4.2;
      const a = (p / (pts * 2)) * Math.PI * 2 - Math.PI * 0.5;
      if (p === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    // 两侧星轨圆环点符
    for (const dx of [-segW * 0.34, segW * 0.34]) {
      ctx.fillStyle = 'rgba(253, 230, 138, 0.78)';
      ctx.beginPath();
      ctx.arc(cx + dx, cy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx + dx, cy, 7.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return finalizeTexture(THREE, tracker, canvas, { repeatX: 2, repeatY: 1, wrapRepeat: true });
}

/**
 * 程序化皇家星穹大拱顶彩绘纹理（1024×512，深蓝星海 + 金线天球经纬 + 星座连线）
 */
function createStarDomeVaultTexture(THREE, tracker) {
  const w = 1024;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#071230');
  bg.addColorStop(0.45, '#0e2256');
  bg.addColorStop(0.78, '#173780');
  bg.addColorStop(1.0, '#0a183d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 柔和星云蓝紫微晕
  const nebCenters = [
    [w * 0.25, h * 0.42, 260, 'rgba(56, 189, 248, 0.16)'],
    [w * 0.52, h * 0.38, 320, 'rgba(96, 165, 250, 0.22)'],
    [w * 0.78, h * 0.48, 250, 'rgba(129, 140, 248, 0.15)'],
  ];
  for (let i = 0; i < nebCenters.length; i++) {
    const [nx, ny, nr, col] = nebCenters[i];
    const g = ctx.createRadialGradient(nx, ny, 12, nx, ny, nr);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(7, 18, 48, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 天球金线经纬拱网
  ctx.strokeStyle = 'rgba(229, 193, 107, 0.24)';
  ctx.lineWidth = 1.6;
  for (let i = 1; i < 12; i++) {
    const x = (i / 12) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let j = 1; j < 6; j++) {
    const y = (j / 6) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // 3 组鎏金同心星盘罗盘纹章
  const compassXs = [w * 0.2, w * 0.5, w * 0.8];
  for (let i = 0; i < compassXs.length; i++) {
    const cx = compassXs[i];
    const cy = h * 0.5;
    const rMax = i === 1 ? 150 : 108;
    ctx.strokeStyle = 'rgba(245, 208, 122, 0.38)';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.arc(cx, cy, rMax, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.arc(cx, cy, rMax * 0.68, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // 八芒星罗盘线
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * rMax, cy + Math.sin(a) * rMax);
      ctx.stroke();
    }
  }

  // 确定性璀璨星海与淡金星座连线
  let seed = 40719;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const starPts = [];
  for (let i = 0; i < 320; i++) {
    const sx = rnd() * w;
    const sy = rnd() * h;
    const sr = 0.7 + rnd() * 2.2;
    const alpha = 0.35 + rnd() * 0.65;
    const warm = rnd() > 0.68;
    ctx.fillStyle = warm
      ? `rgba(254, 240, 199, ${alpha.toFixed(2)})`
      : `rgba(219, 234, 254, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    if (sr > 2.25 && starPts.length < 36) {
      starPts.push([sx, sy]);
    }
  }

  // 优雅星座几何连线
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.26)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i + 1 < starPts.length; i += 2) {
    const a = starPts[i];
    const b = starPts[i + 1];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 210) {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
  }

  return finalizeTexture(THREE, tracker, canvas, { repeatX: 1, repeatY: 1, wrapRepeat: false });
}

/**
 * 程序化玫瑰彩窗深钴蓝星云柔光背衬贴图（512×512）：
 * 彻底隔绝后景 auditorium_far.webp 花窗重影，同时衬托前景蓝宝石玫瑰窗深邃通透的圣堂星辉。
 */
function createRoseNebulaBackingTexture(THREE, tracker) {
  const size = 512;
  const canvas = makeSafeCanvas(size, size);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rad = size * 0.5;

  const grad = ctx.createRadialGradient(cx, cy, rad * 0.05, cx, cy, rad);
  grad.addColorStop(0.0, '#1c3b8e');
  grad.addColorStop(0.38, '#132466');
  grad.addColorStop(0.76, '#0b1442');
  grad.addColorStop(1.0, '#060c28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // 柔和宝石蓝 #2D63E0 × 冰青 #4FD4FA × 紫晶 #8A5CE8 星云背衬（严控明度，绝不发白过曝）
  const puffs = [
    [cx - 62, cy - 48, 150, 'rgba(79, 212, 250, 0.14)'],
    [cx + 70, cy + 36, 165, 'rgba(138, 92, 232, 0.15)'],
    [cx, cy - 10, 128, 'rgba(45, 99, 224, 0.15)'],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [px, py, pr, col] = puffs[i];
    const g = ctx.createRadialGradient(px, py, 8, px, py, pr);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(6, 12, 40, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  let s = 31991;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * (rad * 0.88);
    const sx = cx + Math.cos(a) * d;
    const sy = cy + Math.sin(a) * d;
    const sr = 0.7 + rnd() * 1.4;
    const op = 0.20 + rnd() * 0.38;
    ctx.fillStyle = rnd() > 0.72
      ? `rgba(253, 230, 138, ${op.toFixed(2)})`
      : `rgba(186, 230, 253, ${op.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(THREE, tracker, canvas, { repeatX: 1, repeatY: 1, wrapRepeat: false });
}

/**
 * 构建多层 3D 蓝金星象仪天球环轨组件
 * 含：三层逆向旋转黄道/赤道/子午金环、程序化星图符文透光带、十二星宿菱晶与极星核心
 */
function buildAstrolabeSphereAssembly(THREE, tracker, {
  outerRadius = 7.6,
  midRadius = 6.0,
  innerRadius = 4.3,
  outerTube = 0.088,
  midTube = 0.068,
  innerTube = 0.056,
  constellationCount = 12,
  sparkCount = 48,
  withRuneBand = true,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.075,
  midSpeed = -0.108,
  innerSpeed = 0.142,
  withPolarCore = true,
} = {}) {
  const root = new THREE.Group();
  const outerPivot = new THREE.Group();
  const midPivot = new THREE.Group();
  const innerPivot = new THREE.Group();
  midPivot.rotation.x = 0.34;
  midPivot.rotation.z = -0.22;
  innerPivot.rotation.x = -0.46;
  innerPivot.rotation.z = 0.38;
  root.add(outerPivot, midPivot, innerPivot);

  const animatedMats = [];
  const registerMat = (mat, baseOp, isGold = false) => {
    animatedMats.push({ mat, baseOp, isGold });
    return mat;
  };

  // --- 外层香槟星金黄道大环（金属实体金环 + 发光细轨双层质感） ---
  const goldSolidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe9c873,
    emissive: new THREE.Color(0xc28a2e),
    emissiveIntensity: 0.48,
    roughness: 0.24,
    metalness: 0.88,
  }));
  const goldGlowMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf5cc72,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.34, true);
  const cyanGlowMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.32, false);
  const iceWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, false);

  // 外环主体与双辅细光轨
  const outerMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 96)),
    goldSolidMat
  );
  outerMain.rotation.x = Math.PI * 0.5;

  const outerRimOut = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.38, outerTube * 0.36, 8, 96)),
    goldGlowMat
  );
  outerRimOut.rotation.x = Math.PI * 0.5;

  const outerRimIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.36, outerTube * 0.32, 8, 84)),
    cyanGlowMat
  );
  outerRimIn.rotation.x = Math.PI * 0.5;
  outerPivot.add(outerMain, outerRimOut, outerRimIn);

  // 4 道纤细星象仪径向金丝刻度桥（连接内外轨道）
  const spokeLen = Math.max(0.4, outerRadius - midRadius);
  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, spokeLen, 6));
  for (let s = 0; s < 4; s++) {
    const a = (s / 4) * Math.PI * 2;
    const rMid = (outerRadius + midRadius) * 0.5;
    const spoke = new THREE.Mesh(spokeGeo, goldSolidMat);
    spoke.position.set(Math.cos(a) * rMid, 0, Math.sin(a) * rMid);
    spoke.rotation.z = Math.PI * 0.5;
    spoke.rotation.y = -a;
    outerPivot.add(spoke);
  }

  // 可选：程序化十二星宿符文透光环带
  if (withRuneBand && runeBandTex) {
    const bandMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xf6d88b,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.36, true);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 0.68, outerRadius - 0.68, 0.92, 72, 1, true)),
      bandMat
    );
    outerPivot.add(bandMesh);
  }

  // 十二星宿菱晶节点（冰蓝与香槟金交替，轻柔克制星晕精灵，杜绝叠加烧白！）
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const cyanHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.18, false) : null;
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf5c869,
    transparent: true,
    opacity: 0.17,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.17, true) : null;
  const coreHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf6cf78,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })) : null;

  const starNodes = [];
  for (let i = 0; i < constellationCount; i++) {
    const ang = (i / constellationCount) * Math.PI * 2;
    const isCardinal = i % Math.max(1, Math.round(constellationCount / 4)) === 0;
    const isGold = i % 2 === 0;
    const sx = Math.cos(ang) * outerRadius;
    const sz = Math.sin(ang) * outerRadius;

    const crystal = new THREE.Mesh(
      starGeo,
      isCardinal ? iceWhiteMat : (isGold ? goldGlowMat : cyanGlowMat)
    );
    const baseSc = isCardinal ? 1.04 : 0.78;
    crystal.scale.set(0.68 * baseSc, 1.35 * baseSc, 0.68 * baseSc);
    crystal.position.set(sx, 0, sz);
    outerPivot.add(crystal);
    starNodes.push({ mesh: crystal, phase: i * 0.73, baseSc });

    const hMat = isGold ? goldHaloMat : cyanHaloMat;
    if (hMat) {
      const sp = new THREE.Sprite(hMat);
      sp.position.set(sx, 0, sz);
      const szHalo = isCardinal ? 1.45 : 0.95;
      sp.scale.set(szHalo, szHalo, 1);
      outerPivot.add(sp);
    }
  }

  // --- 中层倾斜逆转冰蓝×香槟金赤道环 ---
  const midRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(midRadius, midTube, 10, 84)),
    goldSolidMat
  );
  midRing.rotation.x = Math.PI * 0.5;
  const midHalo = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(midRadius + 0.24, midTube * 0.42, 8, 72)),
    cyanGlowMat
  );
  midHalo.rotation.x = Math.PI * 0.5;
  midPivot.add(midRing, midHalo);

  // 6 段中层弧形刻度游标
  const arcGeo = tracker.geo(new THREE.TorusGeometry(midRadius - 0.34, midTube * 0.45, 8, 16, Math.PI * 0.2));
  for (let a = 0; a < 6; a++) {
    const arc = new THREE.Mesh(arcGeo, goldGlowMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (a / 6) * Math.PI * 2;
    midPivot.add(arc);
  }

  // --- 内层高速自转星穹子午环 ---
  const innerRingA = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 64)),
    goldGlowMat
  );
  const innerRingB = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius * 0.86, innerTube * 0.65, 8, 56)),
    cyanGlowMat
  );
  innerRingB.rotation.y = Math.PI * 0.5;
  innerPivot.add(innerRingA, innerRingB);

  // 可选：中央极星八芒晶核
  let polarCore = null;
  if (withPolarCore) {
    polarCore = new THREE.Group();
    const coreGem = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.42, 0)),
      iceWhiteMat
    );
    coreGem.scale.set(0.76, 1.75, 0.76);
    const coreRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.92, 0.032, 8, 32)),
      goldGlowMat
    );
    polarCore.add(coreGem, coreRing);
    if (coreHaloMat) {
      const coreHalo = new THREE.Sprite(coreHaloMat);
      coreHalo.scale.set(2.1, 2.1, 1);
      polarCore.add(coreHalo);
    }
    root.add(polarCore);
  }

  // 环轨伴生星芒微粒点阵
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cGold = new THREE.Color(0xfde68a);
  const cIce = new THREE.Color(0x93c5fd);
  const cWhite = new THREE.Color(0xf0f9ff);
  for (let i = 0; i < sparkCount; i++) {
    const layer = i % 3;
    const rad = layer === 0
      ? outerRadius + ((i % 5) - 2) * 0.22
      : layer === 1
        ? midRadius + ((i % 5) - 2) * 0.20
        : innerRadius + ((i % 3) - 1) * 0.24;
    const ang = (i / sparkCount) * Math.PI * 2 + layer * 0.45;
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = Math.sin(i * 1.73) * 0.42;
    pPos[i * 3 + 2] = Math.sin(ang) * rad;
    const pick = layer === 0 ? cGold : (layer === 1 ? cIce : cWhite);
    pCol[i * 3] = pick.r;
    pCol[i * 3 + 1] = pick.g;
    pCol[i * 3 + 2] = pick.b;
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const sparkMat = registerMat(tracker.mat(new THREE.PointsMaterial({
    size: 0.38,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.44, false);
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  outerPivot.add(sparkPoints);

  function update(elapsed, env = {}) {
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const sunF = env.sunFactor ?? 0;
    const flash = env.lightningFlash ?? 0;

    // 逆向星象进动旋转（零每帧分配）
    outerPivot.rotation.y = elapsed * outerSpeed;
    midPivot.rotation.y = elapsed * midSpeed;
    midPivot.rotation.x = 0.34 + Math.sin(elapsed * 0.22) * 0.06;
    innerPivot.rotation.y = elapsed * innerSpeed;
    innerPivot.rotation.z = 0.38 + elapsed * innerSpeed * 0.45;

    if (polarCore) {
      polarCore.rotation.y = -elapsed * 0.38;
      polarCore.rotation.z = Math.sin(elapsed * 0.42) * 0.14;
    }

    const timeLum = 0.78 + sunF * 0.06 + duskF * 0.14 + nightF * 0.24;
    const pulse = 0.92 + 0.08 * Math.sin(elapsed * 1.45);
    const lum = Math.min(1.18, timeLum * pulse + flash * 0.28);

    goldSolidMat.emissiveIntensity = 0.36 * lum + duskF * 0.12 + nightF * 0.16;
    if (coreHaloMat) {
      coreHaloMat.opacity = Math.min(0.18, 0.14 * lum * (1.0 + duskF * 0.10));
    }

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const boost = entry.isGold ? (1.0 + duskF * 0.12) : (1.0 + nightF * 0.14);
      entry.mat.opacity = Math.min(0.62, entry.baseOp * lum * boost);
    }

    for (let i = 0; i < starNodes.length; i++) {
      const s = starNodes[i];
      const tw = 0.88 + 0.16 * Math.sin(elapsed * 2.1 + s.phase);
      s.mesh.rotation.y = elapsed * 0.85 + s.phase;
      s.mesh.scale.set(0.68 * s.baseSc * tw, 1.35 * s.baseSc * tw, 0.68 * s.baseSc * tw);
    }
  }

  return { group: root, update };
}

/**
 * 探测并可逆改造基底 auditorium.js 的实心后墙、圣龛背板、平封顶板与彩窗玻璃，
 * 释放深邃蓝金星穹大穹顶纵深，并在 dispose() 时 100% 复原。
 */
function openAuditorySanctuaryVista(THREE, tracker, built, group) {
  const restorers = [];
  const translucentPanes = [];

  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return { restorers, translucentPanes };
  }

  built.group.updateMatrixWorld(true);
  const tmpWorld = new THREE.Vector3();

  let backWall = null;
  let apseBack = null;
  let roofCurve = null;
  let topCap = null;
  const rearWindowPanes = [];
  let roseDisc = null;

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry) return;
    const gType = obj.geometry.type;
    const p = obj.geometry.parameters || {};
    const nm = obj.name || '';
    obj.getWorldPosition(tmpWorld);

    if (
      nm === 'auditorium_back_wall' ||
      (
        gType === 'BoxGeometry' &&
        Math.abs((p.width || 0) - 49) < 0.5 &&
        Math.abs((p.height || 0) - 15.6) < 0.5 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.4
      )
    ) {
      backWall = obj;
      return;
    }

    if (
      nm === 'auditorium_apse_back' ||
      (
        gType === 'BoxGeometry' &&
        Math.abs((p.width || 0) - 10.6) < 0.5 &&
        Math.abs((p.height || 0) - 13.8) < 0.5 &&
        Math.abs(tmpWorld.z - (-10.55)) < 0.4
      )
    ) {
      apseBack = obj;
      return;
    }

    if (
      nm === 'auditorium_roof_curve' ||
      (
        gType === 'CylinderGeometry' &&
        Math.abs((p.radiusTop || 0) - 12.2) < 0.5 &&
        Math.abs((p.height || 0) - 48.0) < 1.0 &&
        Math.abs(tmpWorld.y - 10.6) < 0.6
      )
    ) {
      roofCurve = obj;
      return;
    }

    if (
      nm === 'auditorium_top_cap' ||
      (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 50) < 0.5 &&
        Math.abs((p.height || 0) - 25) < 0.5 &&
        Math.abs(tmpWorld.y - 14.8) < 0.6
      )
    ) {
      topCap = obj;
      return;
    }

    if (
      (gType === 'PlaneGeometry' || gType === 'ShapeGeometry') &&
      obj.material &&
      obj.material.isMeshStandardMaterial &&
      obj.material.emissiveMap &&
      tmpWorld.y > 5.0 &&
      Math.abs(tmpWorld.z - (-10.35)) < 0.4
    ) {
      rearWindowPanes.push(obj);
      return;
    }

    if (
      nm === 'auditorium_rose_disc' ||
      (
        gType === 'CircleGeometry' &&
        Math.abs((p.radius || 0) - 2.65) < 0.45 &&
        Math.abs(tmpWorld.y - 10.35) < 0.65 &&
        Math.abs(tmpWorld.z - (-10.18)) < 0.35
      )
    ) {
      roseDisc = obj;
    }
  });

  function hideReversibly(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function makePaneTranslucent(mesh, targetOpacity, maxOpacity = 0.86) {
    if (!mesh || !mesh.material) return;
    const mat = mesh.material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = targetOpacity;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentPanes.push({ mat, baseOpacity: targetOpacity, maxOpacity });
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // 可逆隐藏平封穹顶顶盖，改由下方高挑升穹式蓝金星图穹顶无缝承接
  hideReversibly(roofCurve);
  hideReversibly(topCap);

  // 可逆改造实心后墙为「高雅雪瓷哥特尖拱通透石廊」：
  //   - 仅保留下方雪瓷护墙基座（y <= 4.35）与优雅细石柱间拱肩，上部大规模哥特尖拱镂空！
  //   - 中央圣龛（x ∈ [-4.95, +4.95]）于《七座山》壁画顶沿 y = 6.38 以上 100% 彻底敞开，
  //     完整释放后方绝美 auditorium_far.webp 的八芒星大玫瑰窗与黄金星穹拱顶纵深！
  if (backWall) {
    hideReversibly(backWall);

    const wallMinX = -24.5;
    const wallW = 49.0;
    const wallMinY = -0.2;
    const wallTopY = 10.90;
    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallTopY);
    // 中央大圣龛高处（x ∈ [-5.0, +5.0]）全部通透下切至 y = 4.35，彻底释放玫瑰窗与星穹纵深
    wallShape.lineTo(5.05, wallTopY);
    wallShape.lineTo(5.05, 4.35);
    wallShape.lineTo(-5.05, 4.35);
    wallShape.lineTo(-5.05, wallTopY);
    wallShape.lineTo(wallMinX, wallTopY);
    wallShape.closePath();

    // 左右两翼上层 6 跨哥特彩窗开洞严格收紧贴合窗洞外径（比石窗外框小 >=0.25m、完全藏于窗框背后，彻底消灭“白色大耳朵”与粉紫缝！）
    const galleryArchBays = [
      { x: -16.8, w: 2.16, botY: 5.66, springY: 8.50, apexY: 9.84 },
      { x: -11.6, w: 2.26, botY: 5.65, springY: 8.56, apexY: 9.96 },
      { x: -6.9,  w: 2.26, botY: 5.65, springY: 8.56, apexY: 9.96 },
      { x:  6.9,  w: 2.26, botY: 5.65, springY: 8.56, apexY: 9.96 },
      { x:  11.6, w: 2.26, botY: 5.65, springY: 8.56, apexY: 9.96 },
      { x:  16.8, w: 2.16, botY: 5.66, springY: 8.50, apexY: 9.84 },
    ];

    const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce4f0,
      roughness: 0.72,
      metalness: 0.05,
    }));
    const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36b,
      roughness: 0.26,
      metalness: 0.88,
    }));
    const wainscotRoyalMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1641a6,
      roughness: 0.50,
      metalness: 0.20,
    }));

    for (let i = 0; i < galleryArchBays.length; i++) {
      const bay = galleryArchBays[i];
      const hw = bay.w * 0.5;
      const hole = new THREE.Path();
      hole.moveTo(bay.x - hw, bay.botY);
      hole.lineTo(bay.x - hw, bay.springY);
      hole.quadraticCurveTo(bay.x - hw, bay.springY + (bay.apexY - bay.springY) * 0.65, bay.x, bay.apexY);
      hole.quadraticCurveTo(bay.x + hw, bay.springY + (bay.apexY - bay.springY) * 0.65, bay.x + hw, bay.springY);
      hole.lineTo(bay.x + hw, bay.botY);
      hole.closePath();
      wallShape.holes.push(hole);

      // （已删除原鼓出窗框外侧的 archRib 白管，由基底 createGothicWindow 实体石窗框完整包边！）

      // 观礼席后方 y=0..4.95 素面墙面增补雪瓷哥特盲拱壁柱与精雕尖拱券饰（彻底告别光秃素墙！）
      const blindHw = Math.min(1.42, hw * 0.84);
      const blindBotY = 1.62;
      const blindSpringY = 3.72;
      const blindApexY = 4.68;
      const blindPts = [
        new THREE.Vector3(bay.x - blindHw, blindBotY, -10.46),
        new THREE.Vector3(bay.x - blindHw, blindSpringY, -10.46),
        new THREE.Vector3(bay.x - blindHw * 0.58, blindSpringY + (blindApexY - blindSpringY) * 0.68, -10.46),
        new THREE.Vector3(bay.x, blindApexY, -10.46),
        new THREE.Vector3(bay.x + blindHw * 0.58, blindSpringY + (blindApexY - blindSpringY) * 0.68, -10.46),
        new THREE.Vector3(bay.x + blindHw, blindSpringY, -10.46),
        new THREE.Vector3(bay.x + blindHw, blindBotY, -10.46),
      ];
      const blindRib = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(blindPts), 22, 0.085, 8, false)),
        revealStoneMat
      );
      const blindGoldInner = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(blindPts.map((pt) => new THREE.Vector3(
          bay.x + (pt.x - bay.x) * 0.90,
          blindBotY + (pt.y - blindBotY) * 0.94,
          -10.44
        ))), 18, 0.024, 6, false)),
        revealGoldMat
      );
      const blindBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), revealGoldMat);
      blindBoss.scale.set(0.95, 1.35, 0.45);
      blindBoss.position.set(bay.x, 4.18, -10.43);
      group.add(blindRib, blindGoldInner, blindBoss);

      // 盲拱两侧雪瓷壁柱小半柱与鎏金柱头
      const pilasterGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.11, 2.25, 10));
      const pilCapGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.12, 0.24));
      [-blindHw, blindHw].forEach((ox) => {
        const pil = new THREE.Mesh(pilasterGeo, revealStoneMat);
        pil.position.set(bay.x + ox, 2.74, -10.45);
        const cap = new THREE.Mesh(pilCapGeo, revealGoldMat);
        cap.position.set(bay.x + ox, 3.84, -10.44);
        group.add(pil, cap);
      });
    }

    // 观礼席后方左右两翼连续皇家蓝金护墙腰线 + 包厢底沿雪瓷压顶线条（y = 0..4.95，严密承接包厢底板）
    const wingBandGeo = tracker.geo(new THREE.BoxGeometry(16.6, 0.34, 0.14));
    const wingGoldLineGeo = tracker.geo(new THREE.BoxGeometry(16.7, 0.055, 0.18));
    const wingSoffitTrimGeo = tracker.geo(new THREE.BoxGeometry(16.7, 0.14, 0.22));
    [-13.45, 13.45].forEach((wx) => {
      const royalBelt = new THREE.Mesh(wingBandGeo, wainscotRoyalMat);
      royalBelt.position.set(wx, 3.36, -10.48);
      const goldUp = new THREE.Mesh(wingGoldLineGeo, revealGoldMat);
      goldUp.position.set(wx, 3.55, -10.46);
      const goldDn = new THREE.Mesh(wingGoldLineGeo, revealGoldMat);
      goldDn.position.set(wx, 3.17, -10.46);
      const soffitMould = new THREE.Mesh(wingSoffitTrimGeo, revealStoneMat);
      soffitMould.position.set(wx, 4.88, -10.44);
      const soffitGold = new THREE.Mesh(wingGoldLineGeo, revealGoldMat);
      soffitGold.position.set(wx, 4.78, -10.42);
      group.add(royalBelt, goldUp, goldDn, soffitMould, soffitGold);
    });

    const perfGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 18));
    const pos = perfGeo.attributes.position;
    const uv = perfGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - wallMinX) / wallW, (pos.getY(i) - wallMinY) / 15.6);
    }
    uv.needsUpdate = true;

    const perfWall = new THREE.Mesh(perfGeo, backWall.material);
    perfWall.position.set(0, 0, -10.58);
    perfWall.receiveShadow = true;
    group.add(perfWall);
  }

  // 圣龛背板严格贴合《七座山》壁画后背（y ∈ [1.32 .. 6.38]），壁画上方 100% 彻底敞开呈现玫瑰窗与星穹拱顶纵深！
  if (apseBack) {
    hideReversibly(apseBack);
    const apseLower = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(10.2, 5.06, 0.44)),
      apseBack.material
    );
    apseLower.position.set(0, 3.85, -10.35);
    group.add(apseLower);
  }

  // 宝石蓝紫大教堂高窗保持饱满宝石琉璃饱和度（0.88），中央玫瑰彩窗提至 0.94 并配深靛紫星云背衬，彻底隔离重影且零冲淡！
  for (let i = 0; i < rearWindowPanes.length; i++) {
    makePaneTranslucent(rearWindowPanes[i], 0.88, 0.94);
  }
  if (roseDisc) {
    makePaneTranslucent(roseDisc, 0.94, 0.97);
  }

  // 中央玫瑰彩窗背面薄层深靛蓝星云柔光背衬（严密藏于玫瑰石框 R=2.70 内，0 溢出，彻底杜绝双玫瑰窗重影套娃！）
  const roseNebulaTex = createRoseNebulaBackingTexture(THREE, tracker);
  const roseBackingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: roseNebulaTex ? 0xbcd0f4 : 0x10205c,
    ...(roseNebulaTex ? { map: roseNebulaTex, emissiveMap: roseNebulaTex } : {}),
    emissive: new THREE.Color(0x2d63e0),
    emissiveIntensity: 0.20,
    roughness: 0.86,
    metalness: 0.04,
    side: THREE.FrontSide,
    depthWrite: true,
  }));
  const roseBackingDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(2.70, 56)),
    roseBackingMat
  );
  roseBackingDisc.name = 'auditorium_rose_nebula_backing';
  roseBackingDisc.position.set(0, 10.45, -10.36);
  group.add(roseBackingDisc);

  return { restorers, translucentPanes };
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'auditorium_far_layer';
  const camMeta = (sceneMeta && sceneMeta.camera) || { minX: -13.5, maxX: 13.5 };

  // 1. 可逆改造后墙为高雅哥特尖拱通透石廊，解放皇家星穹大穹顶深邃纵深
  const { restorers, translucentPanes } = openAuditorySanctuaryVista(THREE, tracker, built, group);

  // 2. 挂载皇家星穹大礼堂弧形全景画幅（auditorium_far.webp）
  //    黄金投影校核：width=60, height=22, y=9.8 (底 y=-1.2, 顶 y=20.8), z=-24.5, curveRadius=50
  //    => 弧端 z = -15.3 < -11.0 零穿墙；八芒星玫瑰窗中心精准落于 y≈10.6，黄金星穹穹顶落于 y=14.6..20.8 完整可见！
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/auditorium_far.webp',
    fallbackType: 'night',
    width: 60,
    height: 22.0,
    curveRadius: 50,
    fog: false,
    edgeFade: false,
    opacity: 0.99,
    tint: 0xecf3ff,
    emissiveIntensity: 0.48,
    parallax: 0.14,
    segsX: 44,
    segsY: 6,
    depthWrite: true,
  });
  backdrop.position.set(0, 9.8, -24.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 高挑升穹式皇家蓝金星图穹顶天幕（覆盖前中殿顶部 z∈[-11.2, +11.6]，后缘高扬至 y=20.2 敞开衔接 auditorium_far.webp 星穹大穹顶，绝不遮挡！）
  const vaultTex = createStarDomeVaultTexture(THREE, tracker);
  const starVaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    ...(vaultTex ? { map: vaultTex, emissiveMap: vaultTex } : { color: 0x102354 }),
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.44,
    roughness: 0.70,
    metalness: 0.18,
    side: THREE.DoubleSide,
  }));

  const vaultSegX = 28;
  const vaultSegZ = 14;
  const vaultLenZ = 22.8;
  const vaultGeo = tracker.geo(new THREE.PlaneGeometry(46.8, vaultLenZ, vaultSegX, vaultSegZ));
  vaultGeo.rotateX(Math.PI * 0.5);
  const vPos = vaultGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const vx = vPos.getX(i); // -23.4 .. +23.4
    const vz = vPos.getZ(i); // -11.4 .. +11.4
    const worldZ = vz + 0.2; // -11.2 .. +11.6（在后墙处优雅上扬敞开，绝不挡后方黄金星穹大穹顶！）
    const zNorm = THREE.MathUtils.clamp((11.6 - worldZ) / vaultLenZ, 0.0, 1.0);
    const xNorm = THREE.MathUtils.clamp(Math.abs(vx) / 23.4, 0.0, 1.0);
    const spineY = 14.2 + Math.pow(zNorm, 0.88) * 6.0 + Math.sin(zNorm * Math.PI) * 1.1;
    const archDrop = (1.0 - Math.cos(xNorm * Math.PI * 0.5)) * (2.6 + zNorm * 1.6);
    vPos.setXYZ(i, vx, spineY - archDrop, worldZ);
  }
  vPos.needsUpdate = true;
  vaultGeo.computeVertexNormals();
  vaultGeo.computeBoundingBox();
  vaultGeo.computeBoundingSphere();
  const starVaultMesh = new THREE.Mesh(vaultGeo, starVaultMat);
  starVaultMesh.renderOrder = -8;
  group.add(starVaultMesh);

  // 左右侧墙高处皇家星蓝封边（衔接原侧墙顶 y=15.4 至升穹拱顶，杜绝侧移露空）
  const spandrelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162d66,
    roughness: 0.78,
    metalness: 0.12,
    side: THREE.DoubleSide,
  }));
  const spandrelGeo = tracker.geo(new THREE.PlaneGeometry(36.0, 10.5));
  [-22.35, 22.35].forEach((sx) => {
    const sp = new THREE.Mesh(spandrelGeo, spandrelMat);
    sp.position.set(sx, 18.8, -6.0);
    sp.rotation.y = sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(sp);
  });

  // 4. 双组宏伟 3D 蓝金星象仪天球环轨（后殿高穹星象仪 + 中殿穹顶星冠天球仪，避开中央玫瑰窗视线！）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const runeBandTex = createZodiacRuneBandTexture(THREE, tracker);

  // 4.1 后殿高穹巨型蓝金星象仪（严格置于凯旋石拱后方深度 z=-18.0、y=15.8，最前缘 z=-11.8 < -10.58，绝不切穿石拱冠！）
  const apseAstrolabe = buildAstrolabeSphereAssembly(THREE, tracker, {
    outerRadius: 6.2,
    midRadius: 4.9,
    innerRadius: 3.4,
    outerTube: 0.078,
    midTube: 0.060,
    innerTube: 0.048,
    constellationCount: 12,
    sparkCount: isSoftware ? 28 : 54,
    withRuneBand: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.068,
    midSpeed: -0.096,
    innerSpeed: 0.135,
    withPolarCore: true,
  });
  apseAstrolabe.group.position.set(0, 15.8, -18.0);
  apseAstrolabe.group.rotation.x = 0.16;
  group.add(apseAstrolabe.group);

  // 4.2 中殿天顶星冠天球仪（高抬至穹顶高处 y=16.8、z=-5.2，彻底让出凯旋拱顶净空，零金环/白菱晶/符文带切穿拱冠！）
  const naveAstrolabe = buildAstrolabeSphereAssembly(THREE, tracker, {
    outerRadius: 4.2,
    midRadius: 3.2,
    innerRadius: 2.2,
    outerTube: 0.058,
    midTube: 0.046,
    innerTube: 0.036,
    constellationCount: 8,
    sparkCount: isSoftware ? 18 : 34,
    withRuneBand: true,
    runeBandTex,
    glowTex,
    outerSpeed: -0.058,
    midSpeed: 0.088,
    innerSpeed: -0.122,
    withPolarCore: true,
  });
  naveAstrolabe.group.position.set(0, 16.8, -5.2);
  naveAstrolabe.group.rotation.x = 0.08;
  group.add(naveAstrolabe.group);

  // 贯通穹顶极星与圣龛的纤细星穹圣光轴丝（严格置于石拱后方，克制柔辉，绝不过曝）
  const zenithAxisMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.07,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const zenithAxis = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.05, 0.28, 12.5, 12, 1, true)),
    zenithAxisMat
  );
  zenithAxis.position.set(0, 17.8, -18.2);
  group.add(zenithAxis);

  // 5. 深景星穹微光星海点阵（z = -11.5 ~ -22.5，烘托深邃宇宙星河纵深）
  const starSeaCount = isSoftware ? 72 : 150;
  const seaPos = new Float32Array(starSeaCount * 3);
  const seaCol = new Float32Array(starSeaCount * 3);
  const cGoldSea = new THREE.Color(0xfde68a);
  const cIceSea = new THREE.Color(0xbae6fd);
  const cRoyalSea = new THREE.Color(0x93c5fd);
  let seaSeed = 77317;
  const seaRnd = () => {
    seaSeed = (seaSeed * 16807) % 2147483647;
    return (seaSeed - 1) / 2147483646;
  };
  for (let i = 0; i < starSeaCount; i++) {
    seaPos[i * 3] = (seaRnd() - 0.5) * 44.0;
    seaPos[i * 3 + 1] = 6.2 + seaRnd() * 15.8;
    seaPos[i * 3 + 2] = -11.6 - seaRnd() * 10.6;
    const pick = seaRnd() > 0.62 ? cGoldSea : (seaRnd() > 0.45 ? cIceSea : cRoyalSea);
    seaCol[i * 3] = pick.r;
    seaCol[i * 3 + 1] = pick.g;
    seaCol[i * 3 + 2] = pick.b;
  }
  const starSeaGeo = tracker.geo(new THREE.BufferGeometry());
  starSeaGeo.setAttribute('position', new THREE.BufferAttribute(seaPos, 3));
  starSeaGeo.setAttribute('color', new THREE.BufferAttribute(seaCol, 3));
  const starSeaMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.42,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const starSeaPoints = new THREE.Points(starSeaGeo, starSeaMat);
  group.add(starSeaPoints);

  // 6. R7 礼堂高窗与巨型玫瑰窗倾泻的蓝紫罗兰×香槟金星穹圣光微尘（H.createSunbeamDustMotes）
  const moteDensity = isSoftware ? 0.58 : 1.0;
  const sunbeamMotes = [];

  for (let i = 0; i < REAR_GOTHIC_WINDOWS.length; i++) {
    const ws = REAR_GOTHIC_WINDOWS[i];
    const colors = ws.theme === 'starry'
      ? [0xc98af8, 0xf7d78c, 0x4fd4fa, 0x8a5ce8]
      : ws.theme === 'frost'
        ? [0x4fd4fa, 0xc98af8, 0x2d63e0, 0xf7d78c]
        : [0x8a5ce8, 0x2d63e0, 0xf7d78c, 0x4fd4fa];

    const bm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(34 * moteDensity),
      width: ws.w * 1.15,
      height: 6.4,
      depth: 3.4,
      colors,
      size: 16,
      opacity: 0.42,
      speed: 0.24,
      seed: 401 + i * 31,
    });
    bm.position.set(ws.x + 1.05, ws.y - 2.45, -7.65);
    bm.rotation.set(-0.56, 0, 0.22);
    group.add(bm);
    sunbeamMotes.push(bm);
  }

  // 中央巨型蓝紫玫瑰彩窗 35° 斜泻向主讲台与穹顶的星穹圣光光尘柱（细腻宝石蓝×冰青×紫晶×淡金微尘，零白雾过曝！）
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(78 * moteDensity),
    width: 6.0,
    height: 8.4,
    depth: 5.6,
    colors: [0x2d63e0, 0x4fd4fa, 0x8a5ce8, 0xc98af8, 0xf7d78c],
    size: 18,
    opacity: 0.42,
    speed: 0.22,
    seed: 701,
  });
  roseMotes.position.set(1.25, 6.2, -6.6);
  roseMotes.rotation.set(-0.58, 0, 0.20);
  group.add(roseMotes);
  sunbeamMotes.push(roseMotes);

  // 圣龛深处高空蓝金极光柔晕精灵（严格控制 opacity <= 0.10，呈现清透冰蓝色阶！）
  let apseAura = null;
  let apseAuraMat = null;
  if (glowTex) {
    apseAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7ab8ff,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    apseAura = new THREE.Sprite(apseAuraMat);
    apseAura.position.set(0, 12.4, -18.5);
    apseAura.scale.set(20, 12, 1);
    apseAura.renderOrder = -3;
    group.add(apseAura);
  }

  // ==========================================================================
  // 零 GC 每帧昼夜/天气/闪电/视差联动 update(dt, elapsed, env)
  // ==========================================================================
  const colAuraDawn = new THREE.Color(0xbae6fd);
  const colAuraDusk = new THREE.Color(0xffdfa8);
  const colAuraNight = new THREE.Color(0x60a5fa);
  const colVaultDay = new THREE.Color(0x60a5fa);
  const colVaultDusk = new THREE.Color(0x818cf8);
  const colVaultNight = new THREE.Color(0x3b82f6);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const sunF = env.sunFactor ?? 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    // 1. 弧形全景大殿视差与色温同步
    const rawCamX = typeof env.cameraX === 'number' ? env.cameraX : (env.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -14, camMeta.maxX ?? 14);
    backdrop.update(safeElapsed, env, camX);

    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.46 + sunF * 0.08 + duskF * 0.08 + nightF * 0.10 + flash * 0.20;
    }

    // 2. 升穹蓝金星图拱顶辉度响应
    tmpCol.copy(colVaultDay);
    if (duskF > 0.01) tmpCol.lerp(colVaultDusk, duskF * 0.55);
    if (nightF > 0.01) tmpCol.lerp(colVaultNight, nightF * 0.72);
    starVaultMat.emissive.copy(tmpCol);
    starVaultMat.emissiveIntensity =
      0.34 + sunF * 0.06 + duskF * 0.14 + nightF * 0.20 + flash * 0.28;

    // 3. 半透彩窗按各自基准透光度轻柔联动（保留高窗宝石饱和度与玫瑰窗 0.90–0.94 稳定隔离重影）
    const glassDelta = duskF * 0.04 + nightF * 0.04;
    for (let i = 0; i < translucentPanes.length; i++) {
      const tp = translucentPanes[i];
      tp.mat.opacity = Math.min(tp.maxOpacity || 0.86, tp.baseOpacity + glassDelta);
    }

    // 4. 双组 3D 蓝金星象仪天球环轨优雅进动与呼吸（始终严格居于石拱后方/上方净空）
    apseAstrolabe.group.position.y = 15.8 + Math.sin(safeElapsed * 0.48) * 0.16;
    naveAstrolabe.group.position.y = 16.8 + Math.cos(safeElapsed * 0.56) * 0.12;
    apseAstrolabe.update(safeElapsed, env);
    naveAstrolabe.update(safeElapsed, env);

    zenithAxisMat.opacity = Math.min(
      0.11,
      (0.06 + duskF * 0.02 + nightF * 0.03 + flash * 0.05) * (0.86 + 0.14 * Math.sin(safeElapsed * 1.5))
    );

    // 5. 深景星海缓慢漂移微颤
    starSeaPoints.rotation.y = Math.sin(safeElapsed * 0.08) * 0.025;
    starSeaMat.opacity = Math.min(
      0.72,
      (0.46 + duskF * 0.12 + nightF * 0.18 + flash * 0.18) * Math.max(0.5, 1.0 - fog * 0.35)
    );

    if (apseAura && apseAuraMat) {
      tmpCol.copy(colAuraDawn);
      if (duskF > 0.01) tmpCol.lerp(colAuraDusk, duskF * 0.52);
      if (nightF > 0.01) tmpCol.lerp(colAuraNight, nightF * 0.65);
      apseAuraMat.color.copy(tmpCol);
      apseAuraMat.opacity = Math.min(
        0.10,
        (0.065 + duskF * 0.02 + nightF * 0.025 + flash * 0.04) * (0.9 + 0.1 * Math.sin(safeElapsed * 0.95))
      );
      apseAura.position.x = camX * 0.14;
    }

    // 6. 高窗与玫瑰窗体积星穹光尘更新
    for (let i = 0; i < sunbeamMotes.length; i++) {
      sunbeamMotes[i].update(safeDt, safeElapsed, env);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    translucentPanes.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
