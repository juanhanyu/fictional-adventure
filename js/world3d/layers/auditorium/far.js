/**
 * js/world3d/layers/auditorium/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 皇家星穹大礼堂 (auditorium) — 远景精修层（Far Layer）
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
  { x: -16.8, y: 8.1, w: 2.3, h: 5.4, theme: 'frost',  az: 0.24 },
  { x: -11.6, y: 8.2, w: 2.4, h: 5.8, theme: 'starry', az: 0.16 },
  { x: -6.8,  y: 8.3, w: 2.4, h: 5.9, theme: 'cobalt', az: 0.08 },
  { x:  6.8,  y: 8.3, w: 2.4, h: 5.9, theme: 'cobalt', az: -0.08 },
  { x:  11.6, y: 8.2, w: 2.4, h: 5.8, theme: 'starry', az: -0.16 },
  { x:  16.8, y: 8.1, w: 2.3, h: 5.4, theme: 'frost',  az: -0.24 },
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

  // 12 组星宿菱星与圣阿斯拉罗马数字刻度
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const segW = w / 12;
  const cy = h * 0.5;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 18px Georgia, serif';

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

    // 中心罗马星宫序数
    ctx.fillStyle = isGold ? 'rgba(254, 249, 195, 0.95)' : 'rgba(224, 242, 254, 0.95)';
    ctx.fillText(romans[i], cx, cy + 1);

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
    color: 0xfde68a,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.62, true);
  const cyanGlowMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.56, false);
  const iceWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.84,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.84, false);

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
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.54,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.54, true);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 0.68, outerRadius - 0.68, 0.92, 72, 1, true)),
      bandMat
    );
    outerPivot.add(bandMesh);
  }

  // 十二星宿菱晶节点（冰蓝与香槟金交替，带发光星晕精灵）
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const cyanHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.56, false) : null;
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.54, true) : null;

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
    const baseSc = isCardinal ? 1.32 : 0.86;
    crystal.scale.set(0.72 * baseSc, 1.85 * baseSc, 0.72 * baseSc);
    crystal.position.set(sx, 0, sz);
    outerPivot.add(crystal);
    starNodes.push({ mesh: crystal, phase: i * 0.73, baseSc });

    const hMat = isGold ? goldHaloMat : cyanHaloMat;
    if (hMat) {
      const sp = new THREE.Sprite(hMat);
      sp.position.set(sx, 0, sz);
      const szHalo = isCardinal ? 2.6 : 1.65;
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
    if (goldHaloMat) {
      const coreHalo = new THREE.Sprite(goldHaloMat);
      coreHalo.scale.set(4.8, 4.8, 1);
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
    size: 0.56,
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

    const timeLum = 0.76 + sunF * 0.08 + duskF * 0.22 + nightF * 0.38;
    const pulse = 0.92 + 0.08 * Math.sin(elapsed * 1.45);
    const lum = Math.min(1.42, timeLum * pulse + flash * 0.55);

    goldSolidMat.emissiveIntensity = 0.44 * lum + duskF * 0.18 + nightF * 0.24;

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const boost = entry.isGold ? (1.0 + duskF * 0.16) : (1.0 + nightF * 0.18);
      entry.mat.opacity = Math.min(0.95, entry.baseOp * lum * boost);
    }

    for (let i = 0; i < starNodes.length; i++) {
      const s = starNodes[i];
      const tw = 0.88 + 0.16 * Math.sin(elapsed * 2.1 + s.phase);
      s.mesh.rotation.y = elapsed * 0.85 + s.phase;
      s.mesh.scale.set(0.72 * s.baseSc * tw, 1.85 * s.baseSc * tw, 0.72 * s.baseSc * tw);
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
    obj.getWorldPosition(tmpWorld);

    if (
      gType === 'BoxGeometry' &&
      Math.abs((p.width || 0) - 49) < 0.5 &&
      Math.abs((p.height || 0) - 15.6) < 0.5 &&
      Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.4
    ) {
      backWall = obj;
      return;
    }

    if (
      gType === 'BoxGeometry' &&
      Math.abs((p.width || 0) - 10.6) < 0.5 &&
      Math.abs((p.height || 0) - 13.8) < 0.5 &&
      Math.abs(tmpWorld.z - (-10.55)) < 0.4
    ) {
      apseBack = obj;
      return;
    }

    if (
      gType === 'CylinderGeometry' &&
      Math.abs((p.radiusTop || 0) - 12.2) < 0.5 &&
      Math.abs((p.height || 0) - 48.0) < 1.0 &&
      Math.abs(tmpWorld.y - 10.6) < 0.6
    ) {
      roofCurve = obj;
      return;
    }

    if (
      gType === 'PlaneGeometry' &&
      Math.abs((p.width || 0) - 50) < 0.5 &&
      Math.abs((p.height || 0) - 25) < 0.5 &&
      Math.abs(tmpWorld.y - 14.8) < 0.6
    ) {
      topCap = obj;
      return;
    }

    if (
      gType === 'PlaneGeometry' &&
      obj.material &&
      obj.material.isMeshStandardMaterial &&
      obj.material.emissiveMap &&
      tmpWorld.y > 5.0 &&
      Math.abs(tmpWorld.z - (-10.35)) < 0.3
    ) {
      rearWindowPanes.push(obj);
      return;
    }

    if (
      gType === 'CircleGeometry' &&
      Math.abs((p.radius || 0) - 2.8) < 0.3 &&
      Math.abs(tmpWorld.y - 10.2) < 0.5 &&
      Math.abs(tmpWorld.z - (-10.18)) < 0.3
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

  function makePaneTranslucent(mesh, targetOpacity) {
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
    translucentPanes.push({ mat, baseOpacity: targetOpacity });
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // 可逆隐藏平封穹顶顶盖，改由下方升穹式蓝金星图穹顶无缝承接
  hideReversibly(roofCurve);
  hideReversibly(topCap);

  // 可逆开孔改造后墙：保留下层实心护壁与《七座山》圣龛背壁，镂空 6 扇高窗与中央玫瑰彩窗上方星穹圣龛拱洞
  if (backWall) {
    hideReversibly(backWall);

    const wallMinX = -24.5;
    const wallW = 49.0;
    const wallMinY = -0.2;
    const wallTopY = 10.75; // 与 z=-10.45 哥特檐口横梁精准对齐，檐口上方豁然敞开至蓝金星穹大穹顶！
    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallTopY);
    // 中央圣龛高处（x ∈ [-4.8, +4.8]）下切至壁画顶沿 y = 7.52，完整解放巨型玫瑰彩窗与后方星象仪大穹顶
    wallShape.lineTo(4.82, wallTopY);
    wallShape.lineTo(4.82, 7.52);
    wallShape.lineTo(-4.82, 7.52);
    wallShape.lineTo(-4.82, wallTopY);
    wallShape.lineTo(wallMinX, wallTopY);
    wallShape.closePath();

    // 6 扇哥特彩窗精准镂空窗洞 + 厚实深石窗框内壁
    const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0ddef,
      roughness: 0.6,
      metalness: 0.08,
    }));
    const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2bc62,
      roughness: 0.28,
      metalness: 0.86,
    }));

    for (let i = 0; i < REAR_GOTHIC_WINDOWS.length; i++) {
      const ws = REAR_GOTHIC_WINDOWS[i];
      const x0 = ws.x - ws.w * 0.5 + 0.05;
      const x1 = ws.x + ws.w * 0.5 - 0.05;
      const y0 = ws.y - ws.h * 0.5 + 0.05;
      const y1 = Math.min(wallTopY - 0.08, ws.y + ws.h * 0.5 - 0.05);

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      const ow = x1 - x0;
      const oh = y1 - y0;
      const revDepth = 0.72;
      const revZ = BACK_WALL_Z + 0.1;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(0.12, oh + 0.12, revDepth));
      const topGeo = tracker.geo(new THREE.BoxGeometry(ow + 0.24, 0.12, revDepth));

      const rL = new THREE.Mesh(sideGeo, revealStoneMat);
      rL.position.set(x0 - 0.05, (y0 + y1) * 0.5, revZ);
      const rR = new THREE.Mesh(sideGeo, revealStoneMat);
      rR.position.set(x1 + 0.05, (y0 + y1) * 0.5, revZ);
      const rT = new THREE.Mesh(topGeo, revealStoneMat);
      rT.position.set(ws.x, y1 + 0.05, revZ);
      const rB = new THREE.Mesh(topGeo, revealStoneMat);
      rB.position.set(ws.x, y0 - 0.05, revZ);
      const rGold = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(ow + 0.16, 0.04, 0.1)),
        revealGoldMat
      );
      rGold.position.set(ws.x, y0 + oh * 0.56, BACK_WALL_Z - 0.16);
      group.add(rL, rR, rT, rB, rGold);
    }

    const perfGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 12));
    // 归一化 UV 以无缝复用 backWall 原石墙贴图
    const pos = perfGeo.attributes.position;
    const uv = perfGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - wallMinX) / wallW, (pos.getY(i) - wallMinY) / 15.6);
    }
    uv.needsUpdate = true;

    // 直接复用 backWall 原材质（不纳入 tracker.mat，避免 dispose 误毁基底材质）
    const perfWall = new THREE.Mesh(perfGeo, backWall.material);
    perfWall.position.set(0, 0, -10.58);
    perfWall.receiveShadow = true;
    group.add(perfWall);
  }

  // 圣龛背板仅保留《七座山》壁画后方实心石座（y <= 7.55），其上彻底敞开呈现玫瑰窗与巨型星象仪深景
  if (apseBack) {
    hideReversibly(apseBack);
    const apseLower = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(10.5, 7.6, 0.66)),
      apseBack.material
    );
    apseLower.position.set(0, 3.8, -10.56);
    group.add(apseLower);
  }

  // 6 扇彩窗与中央巨型玫瑰彩窗升级为通透琉璃透景（保留全部绚烂彩璃光晕同时清晰透视星穹深景）
  for (let i = 0; i < rearWindowPanes.length; i++) {
    makePaneTranslucent(rearWindowPanes[i], 0.44);
  }
  if (roseDisc) {
    makePaneTranslucent(roseDisc, 0.48);
  }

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
  const camMeta = (sceneMeta && sceneMeta.camera) || { minX: -14, maxX: 14 };

  // 1. 可逆开孔改造后墙与平顶，解放皇家星穹大穹顶深邃纵深
  const { restorers, translucentPanes } = openAuditorySanctuaryVista(THREE, tracker, built, group);

  // 2. 挂载皇家星穹大礼堂弧形全景画幅（auditorium_far.webp + 合法星穹预设 fallbackType: 'night'）
  //    几何校核：width=72, curveRadius=56 => 弧端前凸 11.18m；中心 z=-24.5 => 弧端 z=-13.32 < -11.0，零穿墙！
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/auditorium_far.webp',
    fallbackType: 'night',
    width: 72,
    height: 30,
    curveRadius: 56,
    fog: false,
    edgeFade: false,
    opacity: 0.99,
    tint: 0xf2f7ff,
    emissiveIntensity: 0.56,
    parallax: 0.14,
    segsX: 44,
    segsY: 6,
    depthWrite: true,
  });
  backdrop.position.set(0, 12.6, -24.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 升穹式皇家蓝金星图穹顶天幕（覆盖中殿至后殿正上方，四机位仰拍无缝闭合，绝不遮挡后殿弧幕）
  const vaultTex = createStarDomeVaultTexture(THREE, tracker);
  const starVaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    ...(vaultTex ? { map: vaultTex, emissiveMap: vaultTex } : { color: 0x102354 }),
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.42,
    roughness: 0.72,
    metalness: 0.18,
    side: THREE.DoubleSide,
  }));

  // 构造平滑升穹曲面（z 从 +11.6 的 y=12.4 拱升至 z=-23.5 的 y=23.6，并在 X 两侧优雅下垂贴合侧墙 y=14.8）
  const vaultSegX = 28;
  const vaultSegZ = 16;
  const vaultGeo = tracker.geo(new THREE.PlaneGeometry(46.8, 35.4, vaultSegX, vaultSegZ));
  vaultGeo.rotateX(Math.PI * 0.5);
  const vPos = vaultGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const vx = vPos.getX(i); // -23.4 .. +23.4
    const vz = vPos.getZ(i); // -17.7 .. +17.7
    const worldZ = vz - 6.0; // -23.7 .. +11.7
    const zNorm = THREE.MathUtils.clamp((11.7 - worldZ) / 35.4, 0.0, 1.0); // 0 在最前, 1 在最深处（钳位防 Float32 负微偏导致 Math.pow NaN）
    const xNorm = THREE.MathUtils.clamp(Math.abs(vx) / 23.4, 0.0, 1.0);
    const spineY = 12.6 + Math.pow(zNorm, 0.82) * 11.4 + Math.sin(zNorm * Math.PI) * 1.45;
    const archDrop = (1.0 - Math.cos(xNorm * Math.PI * 0.5)) * (3.2 + zNorm * 2.4);
    vPos.setXYZ(i, vx, spineY - archDrop, worldZ);
  }
  vPos.needsUpdate = true;
  vaultGeo.computeVertexNormals();
  vaultGeo.computeBoundingBox();
  vaultGeo.computeBoundingSphere();
  const starVaultMesh = new THREE.Mesh(vaultGeo, starVaultMat);
  starVaultMesh.renderOrder = -8;
  group.add(starVaultMesh);

  // 左右侧墙高处封边（衔接原侧墙顶 y=15.4 至星穹拱顶，杜绝侧移露空）
  const spandrelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x112046,
    roughness: 0.82,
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

  // 4. 双组宏伟 3D 蓝金星象仪天球环轨（后殿深景主星象仪 + 中殿穹顶星冠天球仪）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const runeBandTex = createZodiacRuneBandTexture(THREE, tracker);

  // 4.1 后殿深景巨型蓝金星象仪（透过中央玫瑰彩窗与高耸圣龛拱洞可见，hero 与 far 双视角绝美！）
  const apseAstrolabe = buildAstrolabeSphereAssembly(THREE, tracker, {
    outerRadius: 7.8,
    midRadius: 6.1,
    innerRadius: 4.4,
    outerTube: 0.092,
    midTube: 0.072,
    innerTube: 0.058,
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
  apseAstrolabe.group.position.set(0, 13.0, -15.8);
  apseAstrolabe.group.rotation.x = 0.28; // 优雅前倾朝向礼堂观众席，hero 与 far 均可领略黄道金环层次
  group.add(apseAstrolabe.group);

  // 4.2 中殿天顶星冠天球仪（高悬于礼堂中轴白石肋拱之上、吊灯之上，far 机位核心奇观）
  const naveAstrolabe = buildAstrolabeSphereAssembly(THREE, tracker, {
    outerRadius: 5.2,
    midRadius: 3.9,
    innerRadius: 2.65,
    outerTube: 0.068,
    midTube: 0.052,
    innerTube: 0.042,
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
  naveAstrolabe.group.position.set(0, 12.95, -3.6);
  naveAstrolabe.group.rotation.x = 0.14;
  group.add(naveAstrolabe.group);

  // 贯通穹顶极星与圣龛的纤细星穹圣光轴丝
  const zenithAxisMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const zenithAxis = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.06, 0.34, 12.5, 12, 1, true)),
    zenithAxisMat
  );
  zenithAxis.position.set(0, 16.4, -15.8);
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

  // 6. R7 礼堂高窗与巨型玫瑰窗倾泻的蓝金星穹圣光微尘（H.createSunbeamDustMotes）
  const moteDensity = isSoftware ? 0.58 : 1.0;
  const sunbeamMotes = [];

  for (let i = 0; i < REAR_GOTHIC_WINDOWS.length; i++) {
    const ws = REAR_GOTHIC_WINDOWS[i];
    const colors = ws.theme === 'starry'
      ? [0xfde68a, 0xfff8e1, 0x93c5fd, 0xc7d2fe]
      : ws.theme === 'frost'
        ? [0xe0f2fe, 0x7dd3fc, 0xbae6fd, 0xfef3c7]
        : [0x93c5fd, 0xbae6fd, 0xfde68a, 0xffffff];

    const bm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(36 * moteDensity),
      width: ws.w * 1.18,
      height: 6.4,
      depth: 3.4,
      colors,
      size: 21,
      opacity: 0.62,
      speed: 0.24,
      seed: 401 + i * 31,
    });
    bm.position.set(ws.x + Math.sin(ws.az) * 1.6, ws.y - 2.35, -7.2);
    bm.rotation.set(0.42, 0, ws.az);
    group.add(bm);
    sunbeamMotes.push(bm);
  }

  // 中央巨型玫瑰彩窗斜泻向主讲台与穹顶的星穹圣光光尘柱
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(86 * moteDensity),
    width: 6.2,
    height: 8.6,
    depth: 5.8,
    colors: [0xfde68a, 0xfff7dc, 0x7dd3fc, 0xbae6fd, 0xe0f2fe],
    size: 25,
    opacity: 0.68,
    speed: 0.22,
    seed: 701,
  });
  roseMotes.position.set(0, 6.8, -6.2);
  roseMotes.rotation.set(0.36, 0, 0);
  group.add(roseMotes);
  sunbeamMotes.push(roseMotes);

  // 圣龛深处高空蓝金极光柔晕精灵
  let apseAura = null;
  let apseAuraMat = null;
  if (glowTex) {
    apseAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    apseAura = new THREE.Sprite(apseAuraMat);
    apseAura.position.set(0, 12.4, -18.5);
    apseAura.scale.set(28, 18, 1);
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
        0.50 + sunF * 0.16 + duskF * 0.20 + nightF * 0.22 + flash * 0.48;
    }

    // 2. 升穹蓝金星图拱顶辉度响应
    tmpCol.copy(colVaultDay);
    if (duskF > 0.01) tmpCol.lerp(colVaultDusk, duskF * 0.55);
    if (nightF > 0.01) tmpCol.lerp(colVaultNight, nightF * 0.72);
    starVaultMat.emissive.copy(tmpCol);
    starVaultMat.emissiveIntensity =
      0.34 + sunF * 0.08 + duskF * 0.18 + nightF * 0.28 + flash * 0.42;

    // 3. 半透彩窗根据昼夜略微增润光泽
    const glassOp = 0.42 + duskF * 0.07 + nightF * 0.06;
    for (let i = 0; i < translucentPanes.length; i++) {
      translucentPanes[i].mat.opacity = Math.min(0.62, glassOp + (i === translucentPanes.length - 1 ? 0.04 : 0));
    }

    // 4. 双组 3D 蓝金星象仪天球环轨优雅进动与呼吸
    apseAstrolabe.group.position.y = 13.0 + Math.sin(safeElapsed * 0.48) * 0.22;
    naveAstrolabe.group.position.y = 12.95 + Math.cos(safeElapsed * 0.56) * 0.16;
    apseAstrolabe.update(safeElapsed, env);
    naveAstrolabe.update(safeElapsed, env);

    zenithAxisMat.opacity = Math.min(
      0.38,
      (0.12 + duskF * 0.06 + nightF * 0.10 + flash * 0.18) * (0.86 + 0.14 * Math.sin(safeElapsed * 1.5))
    );

    // 5. 深景星海缓慢漂移微颤
    starSeaPoints.rotation.y = Math.sin(safeElapsed * 0.08) * 0.025;
    starSeaMat.opacity = Math.min(
      0.92,
      (0.56 + duskF * 0.16 + nightF * 0.28 + flash * 0.25) * Math.max(0.5, 1.0 - fog * 0.35)
    );

    if (apseAura && apseAuraMat) {
      tmpCol.copy(colAuraDawn);
      if (duskF > 0.01) tmpCol.lerp(colAuraDusk, duskF * 0.52);
      if (nightF > 0.01) tmpCol.lerp(colAuraNight, nightF * 0.65);
      apseAuraMat.color.copy(tmpCol);
      apseAuraMat.opacity = Math.min(
        0.46,
        (0.18 + duskF * 0.08 + nightF * 0.12 + flash * 0.22) * (0.9 + 0.1 * Math.sin(safeElapsed * 0.95))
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
