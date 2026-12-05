/**
 * clocktower.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 钟塔顶层观风台（Saint Asra Academy - Clocktower Belfry & Wind Terrace）
 *
 * 室外百米高空哥特观景圣地：
 * - 背面 7.6m 琥珀暖光巨型哥特钟盘 + 实时运转鎏金指针 + 体积暖光倾泻
 * - 5 组数学精确咬合 3D 黄铜巨型齿轮轴 + 巨型黄铜钟摆 + 高悬青铜大钟 + 拉钟铜链
 * - 右侧暖阳石阶格纹毛毯与精细多部件 3D「钟塔橘猫」（投喂跃起蹭腿 + 3D 爱心光粒）
 * - 左侧哥特石亭罩螺旋铁梯下口（精准衔接星穹图书馆）+ 守钟日志石台 + 黄铜风向标测风仪
 * - 8 只双翼独立扇动盘旋白鸽群（鸣钟受惊振翅四散与羽毛飘落）
 * - 16 座圣阿斯拉远景哥特尖顶海 + 三层昼夜变色柔光流动云海
 * 终章精修增补：压低巨型钟盘中心轴过曝自发光约 42% 并换装深铁包金高对比指针、相机后撤约 6.5% 完整收入 XII 顶部、
 *               石柱外侧增建哥特透光侧拱窗与双翼晚霞云海景深消除纯黑死区、根治橘猫胸毛与嘴颊白色片状穿模异物
 */

export const SCENE_META = {
  id: 'clocktower',
  walkBounds: { minX: -15, maxX: 15, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 5.15, dist: 16.0, fov: 40, lookY: 3.55, minX: -9.5, maxX: 9.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '巨型黄铜钟表齿轮·手动鸣钟（拉动铜链令5大咬合黄铜齿轮加速轰转、钟盘迸发金光并惊起白鸽群）',
    '投喂钟塔橘猫（喂小鱼干令3D橘猫开心跃起蹭腿并冒出温暖爱心光粒，致敬《钟塔野猫》）',
  ],
};

/* ============================================================================
 * 定制程序化 CanvasTexture 生成工具（全数交由 tracker.tex 管理，零泄漏）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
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

/** 克隆全局缓存纹理并独立设置 repeat，绝不污染 worldTex 缓存 */
function cloneRepeatTex(THREE, tracker, srcTex, rx, ry, srgb = true) {
  if (!srcTex || typeof srcTex.clone !== 'function') return null;
  const t = srcTex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb && 'SRGBColorSpace' in THREE) {
    t.colorSpace = THREE.SRGBColorSpace;
  }
  t.needsUpdate = true;
  return tracker.tex(t);
}

/** 安全可选链 PBR 通道提取器（永不污染 worldTex 缓存、无 DOM 安全降级、零报错） */
function safePbrProps(THREE, tracker, worldTex, kind, rx = 1, ry = 1, opts = {}) {
  const out = {};
  try {
    const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
    const rawBump = maps?.bumpMap ?? worldTex?.bumps?.[kind] ?? null;
    const rawRough = maps?.roughnessMap ?? worldTex?.roughness?.[kind] ?? null;
    const rawNormal = maps?.normalMap ?? worldTex?.normals?.[kind] ?? null;
    const prep = (tex) => {
      if (!tex) return null;
      if (rx === 1 && ry === 1) return tex;
      return cloneRepeatTex(THREE, tracker, tex, rx, ry, false) || tex;
    };
    if (opts.useNormal && rawNormal) {
      out.normalMap = prep(rawNormal);
      const ns = opts.normalScale ?? 0.6;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (rawBump) {
      out.bumpMap = prep(rawBump);
      out.bumpScale = opts.bumpScale ?? 0.03;
    }
    if (opts.useRoughness !== false && rawRough) {
      out.roughnessMap = prep(rawRough);
    }
  } catch (_) {}
  return out;
}

/** 1. 观风台中央镶嵌：圣阿斯拉黄铜星盘罗盘地砖 */
function createCompassMedallionTex(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 青灰石底圆盘
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 246);
  bg.addColorStop(0, 'rgba(64, 74, 96, 0.92)');
  bg.addColorStop(0.68, 'rgba(78, 88, 108, 0.88)');
  bg.addColorStop(0.95, 'rgba(54, 62, 78, 0.75)');
  bg.addColorStop(1, 'rgba(54, 62, 78, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.fill();

  // 双层黄铜镶嵌外环
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 206, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.stroke();

  // 36 道风向刻度线
  ctx.strokeStyle = 'rgba(235, 202, 126, 0.72)';
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    ctx.lineWidth = major ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (major ? 196 : 206), cy + Math.sin(a) * (major ? 196 : 206));
    ctx.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
    ctx.stroke();
  }

  // 八芒罗盘星（主四向金色，副四向银青色）
  const drawStar = (pts, rOut, rIn, rot, fillA, fillB) => {
    for (let i = 0; i < pts; i++) {
      const a0 = rot + (i / pts) * Math.PI * 2;
      const aMid = a0 + Math.PI / pts;
      const aPrev = a0 - Math.PI / pts;
      ctx.fillStyle = fillA;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut);
      ctx.lineTo(cx + Math.cos(aMid) * rIn, cy + Math.sin(aMid) * rIn);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = fillB;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut);
      ctx.lineTo(cx + Math.cos(aPrev) * rIn, cy + Math.sin(aPrev) * rIn);
      ctx.closePath();
      ctx.fill();
    }
  };
  drawStar(4, 152, 34, Math.PI * 0.25, '#93c5fd', '#475569');
  drawStar(4, 198, 42, 0, '#f3d078', '#a17428');

  // 方位字母
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - 219);
  ctx.fillText('S', cx, cy + 219);
  ctx.fillText('W', cx - 219, cy);
  ctx.fillText('E', cx + 219, cy);

  // 中心星纹铆钉
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 4;
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 2. 暖阳石阶上的苏格兰格纹旧羊毛毯 */
function createPlaidBlanketTex(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a83c2a';
  ctx.fillRect(0, 0, sz, sz);

  // 经纬暖色格纹
  const bands = [
    { pos: 0, w: 36, col: 'rgba(217, 119, 6, 0.45)' },
    { pos: 64, w: 28, col: 'rgba(124, 45, 18, 0.55)' },
    { pos: 128, w: 36, col: 'rgba(217, 119, 6, 0.45)' },
    { pos: 192, w: 28, col: 'rgba(124, 45, 18, 0.55)' },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.col;
    ctx.fillRect(b.pos, 0, b.w, sz);
    ctx.fillRect(0, b.pos, sz, b.w);
  }
  // 奶油白与深蓝细线
  ctx.fillStyle = 'rgba(254, 243, 199, 0.78)';
  [18, 146].forEach((p) => {
    ctx.fillRect(p, 0, 4, sz);
    ctx.fillRect(0, p, sz, 4);
  });
  ctx.fillStyle = 'rgba(30, 58, 138, 0.55)';
  [78, 206].forEach((p) => {
    ctx.fillRect(p, 0, 5, sz);
    ctx.fillRect(0, p, sz, 5);
  });
  // 柔和织物绒毛噪点
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % sz;
    const y = (i * 137) % sz;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,230,0.08)' : 'rgba(40,16,8,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 3. 守钟维护日志摊开双页（带时钟草图、小猫爪印与风速折线） */
function createKeeperLogTex(THREE, tracker) {
  const w = 512, h = 320;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 羊皮纸双页
  const pg = ctx.createLinearGradient(0, 0, w, 0);
  pg.addColorStop(0, '#ead8b4');
  pg.addColorStop(0.47, '#f5e8cc');
  pg.addColorStop(0.5, '#b69c74');
  pg.addColorStop(0.53, '#f5e8cc');
  pg.addColorStop(1, '#e8d4ac');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, w, h);

  // 书页装订边框
  ctx.strokeStyle = '#8b6843';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w * 0.5 - 22, h - 24);
  ctx.strokeRect(w * 0.5 + 10, 12, w * 0.5 - 22, h - 24);

  // 左页：标题与齿轮齿数记录
  ctx.fillStyle = '#3b2416';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('ST. ASRA BELFRY LOG', 26, 42);
  ctx.fillStyle = '#5c3c24';
  ctx.font = '13px Georgia, serif';
  const lines = [
    'G0: 20T  Main Brass Drive',
    'G1: 14T  Escapement Relay',
    'G2: 12T  High-Speed Flywheel',
    'G3: 18T  Chime Striker',
    'G4: 12T  Crown Pinion',
    'Oil checked · Wind: NW 14kt',
  ];
  lines.forEach((txt, i) => ctx.fillText(txt, 26, 72 + i * 22));

  // 左页下方小齿轮草图
  ctx.strokeStyle = '#7c4a21';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(92, 248, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(154, 256, 22, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(92 + Math.cos(a) * 34, 248 + Math.sin(a) * 34);
    ctx.lineTo(92 + Math.cos(a) * 41, 248 + Math.sin(a) * 41);
    ctx.stroke();
  }

  // 右页：高空风速曲线与小猫爪印彩蛋！
  ctx.fillStyle = '#3b2416';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('WIND & CAT NOTES', 278, 42);

  // 风速折线图
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  [120, 102, 134, 96, 118, 86, 108].forEach((vy, idx) => {
    const vx = 282 + idx * 32;
    if (idx === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  });
  ctx.stroke();

  // 绯红蜡印
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath(); ctx.arc(452, 264, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fca5a5';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 橘猫踩出的萌萌爪印
  ctx.fillStyle = 'rgba(180, 83, 9, 0.58)';
  ctx.beginPath(); ctx.ellipse(348, 232, 18, 14, -0.2, 0, Math.PI * 2); ctx.fill();
  [[-18, -18], [-6, -24], [8, -22], [19, -14]].forEach(([ox, oy]) => {
    ctx.beginPath(); ctx.arc(348 + ox, 232 + oy, 6, 0, Math.PI * 2); ctx.fill();
  });

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 4. 螺旋铁梯亭木制指示牌 + 全景方位铜铭牌 */
function createPlaqueTex(THREE, tracker, title, sub, isBronze = false) {
  const w = 384, h = 160;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  if (isBronze) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#5a4326');
    g.addColorStop(0.5, '#8c6b3b');
    g.addColorStop(1, '#4b361c');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = '#312118';
  }
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = isBronze ? '#f2cf7e' : '#c8a35a';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, w * 0.5, h * 0.42);
  ctx.fillStyle = isBronze ? '#fde68a' : '#cbd5e1';
  ctx.font = '18px Georgia, serif';
  ctx.fillText(sub, w * 0.5, h * 0.74);

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 5. 高细腻度水彩柔光云朵精灵贴图（远景滚滚云海） */
function createCloudPuffTex(THREE, tracker) {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [130, 152, 86],
    [206, 118, 108],
    [292, 114, 114],
    [368, 146, 88],
    [252, 154, 104],
    [172, 162, 76],
    [330, 162, 82],
  ];
  for (const [px, py, pr] of puffs) {
    const g = ctx.createRadialGradient(px, py - pr * 0.16, pr * 0.08, px, py, pr);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.45, 'rgba(248, 250, 255, 0.58)');
    g.addColorStop(0.8, 'rgba(226, 236, 250, 0.18)');
    g.addColorStop(1, 'rgba(226, 236, 250, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 6. 小鱼干牛皮纸袋图案 */
function createFishBagTex(THREE, tracker) {
  const sz = 128;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c89d6c';
  ctx.fillRect(0, 0, sz, sz);
  ctx.strokeStyle = '#7c4a21';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, sz - 16, sz - 16);
  // 可爱小鱼剪影
  ctx.fillStyle = '#5c3317';
  ctx.beginPath();
  ctx.ellipse(58, 66, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(82, 66);
  ctx.lineTo(104, 52);
  ctx.lineTo(104, 80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath(); ctx.arc(44, 63, 3, 0, Math.PI * 2); ctx.fill();
  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 7. 巨型透明哥特玻璃钟盘贴图（外圈温润琥珀刻度环 + 中央高透铅条星网玻璃，透出背后咬合黄铜巨轮！） */
function createTransparentClockGlassTex(THREE, tracker) {
  const sz = 1024;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 1. 中心通透琥珀玻璃基底（中心极清透让齿轮机械一览无余，外圈呈精致磨砂暖金刻度带）
  const bg = ctx.createRadialGradient(cx, cy, 48, cx, cy, 496);
  bg.addColorStop(0.0, 'rgba(255, 240, 200, 0.24)');
  bg.addColorStop(0.46, 'rgba(255, 226, 168, 0.28)');
  bg.addColorStop(0.66, 'rgba(254, 215, 146, 0.68)');
  bg.addColorStop(0.88, 'rgba(255, 232, 178, 0.86)');
  bg.addColorStop(0.97, 'rgba(218, 165, 82, 0.92)');
  bg.addColorStop(1.0, 'rgba(120, 82, 32, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 496, 0, Math.PI * 2);
  ctx.fill();

  // 2. 哥特彩色玻璃辐射铅条网与花窗玫瑰弧线（营造格林威治×哥特教堂透明机械表盘）
  ctx.strokeStyle = 'rgba(38, 46, 68, 0.56)';
  ctx.lineWidth = 4;
  [160, 285, 345, 456, 484].forEach((r, idx) => {
    ctx.lineWidth = idx >= 3 ? 6 : 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 12 道辐射主铅条 + 24 瓣花窗弧瓣
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(34, 42, 62, 0.52)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 86, cy + Math.sin(a) * 86);
    ctx.lineTo(cx + Math.cos(a) * 484, cy + Math.sin(a) * 484);
    ctx.stroke();

    // 哥特三叶尖拱装饰铅线
    const aNext = ((i + 1) / 12) * Math.PI * 2;
    const aMid = (a + aNext) * 0.5;
    ctx.strokeStyle = 'rgba(217, 170, 76, 0.58)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 285, cy + Math.sin(a) * 285);
    ctx.quadraticCurveTo(
      cx + Math.cos(aMid) * 350, cy + Math.sin(aMid) * 350,
      cx + Math.cos(aNext) * 285, cy + Math.sin(aNext) * 285
    );
    ctx.stroke();
  }

  // 3. 精细 60 分铁道式分钟刻度环（铁路刻度轨道）
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2;
    const isHour = m % 5 === 0;
    ctx.strokeStyle = isHour ? '#1e293b' : 'rgba(30, 41, 59, 0.72)';
    ctx.lineWidth = isHour ? 7 : 3;
    const r0 = isHour ? 446 : 458;
    const r1 = 482;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // 4. 中央冰蓝淡金星盘罗盘纹微光（透光不抢眼）
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 95, cy + Math.sin(a) * 95);
    ctx.lineTo(cx + Math.cos(a) * 276, cy + Math.sin(a) * 276);
    ctx.stroke();
  }

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/* ============================================================================
 * 高精度程序化 3D 组件构造器（真轮齿 ExtrudeGeometry 齿轮、3D 罗马数字、巴洛克金针、
 * 宝瓶石栏杆、尖拱石廊、分形山峰、橘猫、白鸽）
 * ============================================================================ */

/** 一体化真轮齿 ExtrudeGeometry 黄铜巨型齿轮（单段闭合梯形齿廓 + 扇形镂空轮辐 + 车旋轴毂 + 铆钉） */
function createBrassGear(THREE, tracker, {
  radius = 1.6,
  teeth = 16,
  thickness = 0.24,
  spokes = 6,
  brassMat,
  darkBrassMat,
  rivetMat,
}) {
  const g = new THREE.Group();
  const safeTeeth = Math.max(8, Math.round(teeth));
  const pitch = (2 * Math.PI * radius) / safeTeeth;
  const addendum = Math.min(0.15, pitch * 0.25);
  const dedendum = Math.min(0.13, pitch * 0.23);
  const tipR = radius + addendum;
  const rootR = Math.max(0.22, radius - dedendum);
  const rimWidth = Math.max(0.18, radius * 0.145);
  const holeOuterR = Math.max(0.18, rootR - rimWidth);
  const hubR = Math.max(0.24, radius * 0.25);
  const holeInnerR = hubR + 0.07;

  // 1. 单段闭合真实立体轮齿 Shape（角度严格递增，绝不自相交）
  const gearShape = new THREE.Shape();
  const step = (Math.PI * 2) / safeTeeth;
  for (let i = 0; i < safeTeeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.70;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) gearShape.moveTo(p0x, p0y);
    else gearShape.lineTo(p0x, p0y);

    gearShape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    gearShape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    gearShape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    gearShape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  gearShape.closePath();

  // 2. 在齿轮内部冲切出多扇哥特弧形镂空窗（形成一体化精密钟表辐条！）
  if (holeOuterR - holeInnerR > 0.18 && spokes >= 3) {
    const slotStep = (Math.PI * 2) / spokes;
    const pad = Math.min(0.20, slotStep * 0.17);
    const arcSegs = 8;
    for (let k = 0; k < spokes; k++) {
      const sA0 = k * slotStep + pad;
      const sA1 = (k + 1) * slotStep - pad;
      if (sA1 - sA0 < 0.14) continue;
      const hole = new THREE.Path();
      // 外弧顺时针（反向绕序）
      for (let s = 0; s <= arcSegs; s++) {
        const a = sA1 - (s / arcSegs) * (sA1 - sA0);
        const hx = Math.cos(a) * holeOuterR;
        const hy = Math.sin(a) * holeOuterR;
        if (s === 0) hole.moveTo(hx, hy);
        else hole.lineTo(hx, hy);
      }
      // 内弧逆时针回归闭合
      for (let s = 0; s <= arcSegs; s++) {
        const a = sA0 + (s / arcSegs) * (sA1 - sA0);
        hole.lineTo(Math.cos(a) * holeInnerR, Math.sin(a) * holeInnerR);
      }
      hole.closePath();
      gearShape.holes.push(hole);
    }
  }

  // 中央主轴穿孔
  const boreR = Math.max(0.08, radius * 0.09);
  const boreHole = new THREE.Path();
  boreHole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  gearShape.holes.push(boreHole);

  const gearGeo = tracker.geo(new THREE.ExtrudeGeometry(gearShape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.032, thickness * 0.15),
    bevelSize: Math.min(0.024, pitch * 0.07),
    bevelSegments: 2,
    curveSegments: 16,
  }));
  gearGeo.translate(0, 0, -thickness * 0.5);
  const gearMesh = new THREE.Mesh(gearGeo, brassMat);
  gearMesh.castShadow = true;
  gearMesh.receiveShadow = true;
  g.add(gearMesh);

  // 3. 双面装饰凹槽钢环 + 沉头铆钉圈 + 阶梯副齿盘
  const accentR = (rootR + holeOuterR) * 0.5;
  const accentRingF = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(accentR, Math.max(0.024, rimWidth * 0.14), 8, 32)),
    darkBrassMat
  );
  accentRingF.position.z = thickness * 0.54;
  const accentRingB = accentRingF.clone();
  accentRingB.position.z = -thickness * 0.54;
  g.add(accentRingF, accentRingB);

  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.052, thickness + 0.09, 8));
  rivetGeo.rotateX(Math.PI * 0.5);
  const rivetCount = Math.max(spokes, 6);
  for (let i = 0; i < rivetCount; i++) {
    const a = (i / rivetCount) * Math.PI * 2;
    const rv = new THREE.Mesh(rivetGeo, rivetMat);
    rv.position.set(Math.cos(a) * accentR, Math.sin(a) * accentR, 0);
    g.add(rv);
  }

  // 4. 车旋多阶法兰轴毂（LatheGeometry）与六角锁定大螺帽
  const hubProfile = [
    new THREE.Vector2(boreR, -thickness * 0.78),
    new THREE.Vector2(hubR * 0.92, -thickness * 0.78),
    new THREE.Vector2(hubR * 1.05, -thickness * 0.52),
    new THREE.Vector2(hubR * 1.05, thickness * 0.52),
    new THREE.Vector2(hubR * 0.88, thickness * 0.76),
    new THREE.Vector2(hubR * 0.62, thickness * 0.86),
    new THREE.Vector2(boreR, thickness * 0.86),
  ];
  const hubGeo = tracker.geo(new THREE.LatheGeometry(hubProfile, 16));
  hubGeo.rotateX(Math.PI * 0.5);
  const hub = new THREE.Mesh(hubGeo, darkBrassMat);

  const nut = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(hubR * 0.52, hubR * 0.55, thickness * 2.05, 6)),
    rivetMat
  );
  nut.rotation.x = Math.PI * 0.5;
  g.add(hub, nut);

  return g;
}

/** 构建 12 方位真正 3D 立体衬线罗马数字刻度环（I ~ XII） */
function build3DRomanNumerals(THREE, tracker, { radius = 3.08, zPos = 0.16, darkMat, goldMat }) {
  const ring = new THREE.Group();
  const labels = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const h = 0.50;
  const strokeW = 0.056;
  const depth = 0.068;

  const barVGeo = tracker.geo(new THREE.BoxGeometry(strokeW, h, depth));
  const barGoldGeo = tracker.geo(new THREE.BoxGeometry(strokeW * 0.42, h * 0.94, depth + 0.018));
  const serifGeo = tracker.geo(new THREE.BoxGeometry(strokeW * 2.1, 0.034, depth + 0.01));
  const vLegGeo = tracker.geo(new THREE.BoxGeometry(strokeW * 0.96, h * 1.04, depth));
  const xLegGeo = tracker.geo(new THREE.BoxGeometry(strokeW * 0.95, h * 1.12, depth));

  function buildChar(ch) {
    const cg = new THREE.Group();
    if (ch === 'I') {
      cg.add(new THREE.Mesh(barVGeo, darkMat));
      cg.add(new THREE.Mesh(barGoldGeo, goldMat));
      const sT = new THREE.Mesh(serifGeo, goldMat); sT.position.y = h * 0.49;
      const sB = new THREE.Mesh(serifGeo, goldMat); sB.position.y = -h * 0.49;
      cg.add(sT, sB);
      return { group: cg, width: 0.14 };
    }
    if (ch === 'V') {
      const l = new THREE.Mesh(vLegGeo, darkMat);
      l.position.set(-0.082, 0, 0); l.rotation.z = 0.30;
      const r = new THREE.Mesh(vLegGeo, darkMat);
      r.position.set(0.082, 0, 0); r.rotation.z = -0.30;
      const sL = new THREE.Mesh(serifGeo, goldMat); sL.position.set(-0.15, h * 0.49, 0);
      const sR = new THREE.Mesh(serifGeo, goldMat); sR.position.set(0.15, h * 0.49, 0);
      cg.add(l, r, sL, sR);
      return { group: cg, width: 0.34 };
    }
    // 'X'
    const a = new THREE.Mesh(xLegGeo, darkMat); a.rotation.z = 0.46;
    const b = new THREE.Mesh(xLegGeo, darkMat); b.rotation.z = -0.46;
    [[-0.12, h * 0.49], [0.12, h * 0.49], [-0.12, -h * 0.49], [0.12, -h * 0.49]].forEach(([sx, sy]) => {
      const sf = new THREE.Mesh(serifGeo, goldMat);
      sf.position.set(sx, sy, 0);
      cg.add(sf);
    });
    cg.add(a, b);
    return { group: cg, width: 0.34 };
  }

  for (let i = 0; i < 12; i++) {
    const str = labels[i];
    const ang = Math.PI * 0.5 - (i / 12) * Math.PI * 2; // XII 在正顶 +Y
    const holder = new THREE.Group();
    holder.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, zPos);
    holder.rotation.z = ang - Math.PI * 0.5;

    const pieces = [];
    let totalW = 0;
    for (let k = 0; k < str.length; k++) {
      const p = buildChar(str[k]);
      pieces.push(p);
      totalW += p.width + (k > 0 ? 0.032 : 0);
    }
    let cursor = -totalW * 0.5;
    for (let k = 0; k < pieces.length; k++) {
      const p = pieces[k];
      p.group.position.x = cursor + p.width * 0.5;
      holder.add(p.group);
      cursor += p.width + 0.032;
    }
    // 四大正点 XII/III/VI/IX 微幅放大凸显威严
    if (i % 3 === 0) holder.scale.setScalar(1.16);
    ring.add(holder);
  }
  return ring;
}

/** 华丽巴洛克镂空金针构造器（ExtrudeGeometry 对称镂空轮廓 + 蓝钢包边底衬 + 鎏金雕花面） */
function createBaroqueClockHand(THREE, tracker, {
  length = 2.6,
  tailLen = 0.65,
  maxW = 0.24,
  thickness = 0.055,
  isHour = false,
  ironMat,
  goldMat,
}) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  // 自尾尖逆时针勾勒对称巴洛克曲线轮廓（确保无自相交）
  shape.moveTo(0, -tailLen);
  shape.quadraticCurveTo(maxW * 0.82, -tailLen * 0.55, maxW * 0.42, -tailLen * 0.12);
  shape.quadraticCurveTo(maxW * 0.95, 0.08, maxW * 0.52, length * 0.28);
  shape.quadraticCurveTo(maxW * 1.15, length * 0.58, maxW * 0.36, length * 0.78);
  shape.lineTo(maxW * 0.66, length * 0.80);
  shape.quadraticCurveTo(maxW * 0.24, length * 0.92, 0, length);
  shape.quadraticCurveTo(-maxW * 0.24, length * 0.92, -maxW * 0.66, length * 0.80);
  shape.lineTo(-maxW * 0.36, length * 0.78);
  shape.quadraticCurveTo(-maxW * 1.15, length * 0.58, -maxW * 0.52, length * 0.28);
  shape.quadraticCurveTo(-maxW * 0.95, 0.08, -maxW * 0.42, -tailLen * 0.12);
  shape.quadraticCurveTo(-maxW * 0.82, -tailLen * 0.55, 0, -tailLen);
  shape.closePath();

  // 巴洛克镂空孔（主菱形眼 + 尾环眼）
  const mainHole = new THREE.Path();
  const hy0 = length * 0.42;
  const hy1 = length * 0.68;
  const hw = maxW * 0.46;
  mainHole.moveTo(0, hy0);
  mainHole.lineTo(-hw, (hy0 + hy1) * 0.5);
  mainHole.lineTo(0, hy1);
  mainHole.lineTo(hw, (hy0 + hy1) * 0.5);
  mainHole.closePath();
  shape.holes.push(mainHole);

  const tailHole = new THREE.Path();
  tailHole.absarc(0, -tailLen * 0.44, maxW * 0.26, 0, Math.PI * 2, true);
  shape.holes.push(tailHole);

  // 烤蓝锻铁底层（微微放大产生极高对比度深色描边，防止在暖光钟盘上隐身）
  const backGeo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  const backMesh = new THREE.Mesh(backGeo, ironMat);
  backMesh.position.z = -thickness * 0.5;
  g.add(backMesh);

  // 鎏金巴洛克前浮雕层
  const frontGeo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: thickness * 0.55,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  const frontMesh = new THREE.Mesh(frontGeo, goldMat);
  frontMesh.scale.set(0.84, 0.97, 1.0);
  frontMesh.position.z = thickness * 0.26;
  g.add(frontMesh);

  // 时针专属巴洛克镂空星环 / 分针专属月桂星花装饰
  const ornamentR = isHour ? maxW * 0.72 : maxW * 0.85;
  const ornament = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(ornamentR, 0.028, 8, 20)),
    goldMat
  );
  ornament.position.set(0, length * (isHour ? 0.55 : 0.74), thickness * 0.75);
  g.add(ornament);

  return g;
}

/** 构造哥特尖拱镂空石廊单跨（ExtrudeGeometry 尖拱 + 四叶草镂空窗花 + 簇柱） */
function createOpenworkGothicBay(THREE, tracker, {
  width = 2.4,
  height = 3.25,
  frameW = 0.24,
  depth = 0.34,
  stoneMat,
  trimMat,
  goldMat,
}) {
  const g = new THREE.Group();
  const innerHalf = width * 0.5 - frameW;
  const outerHalf = width * 0.5;
  const springY = height * 0.56;
  const outerApex = height;
  const innerApex = height - frameW * 1.12;

  const archShape = new THREE.Shape();
  archShape.moveTo(-outerHalf, 0);
  archShape.lineTo(-outerHalf, springY);
  archShape.quadraticCurveTo(-outerHalf, springY + (outerApex - springY) * 0.62, 0, outerApex);
  archShape.quadraticCurveTo(outerHalf, springY + (outerApex - springY) * 0.62, outerHalf, springY);
  archShape.lineTo(outerHalf, 0);
  archShape.lineTo(innerHalf, 0);
  archShape.lineTo(innerHalf, springY);
  archShape.quadraticCurveTo(innerHalf, springY + (innerApex - springY) * 0.62, 0, innerApex);
  archShape.quadraticCurveTo(-innerHalf, springY + (innerApex - springY) * 0.62, -innerHalf, springY);
  archShape.lineTo(-innerHalf, 0);
  archShape.closePath();

  const archGeo = tracker.geo(new THREE.ExtrudeGeometry(archShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  archGeo.translate(0, 0, -depth * 0.5);
  const archMesh = new THREE.Mesh(archGeo, trimMat);
  archMesh.castShadow = true;
  g.add(archMesh);

  // 拱心四叶草镂空窗花圆环 + 中细石棂
  const oculusR = Math.min(innerHalf * 0.36, (innerApex - springY) * 0.32);
  const oculusY = springY + (innerApex - springY) * 0.44;
  const ocRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(oculusR, 0.034, 8, 20)), stoneMat);
  ocRing.position.set(0, oculusY, 0);
  g.add(ocRing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const cusp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(oculusR * 0.36, 0.022, 6, 12)), trimMat);
    cusp.position.set(Math.cos(a) * oculusR * 0.48, oculusY + Math.sin(a) * oculusR * 0.48, 0);
    g.add(cusp);
  }

  const keyGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), goldMat);
  keyGem.position.set(0, (outerApex + innerApex) * 0.5, depth * 0.52);
  g.add(keyGem);

  return g;
}

/** 程序化分形起伏雪峰山脉构造器（多层脊噪声 Ridge-Noise 顶点地形 + 大气散射雪线晚霞 Shader，彻底告别 6 边圆锥！） */
function createFractalMountainRange(THREE, tracker, {
  width = 186,
  height = 34,
  segsX = 96,
  segsY = 20,
  seed = 1.0,
  baseCol = 0x3b486b,
  snowCol = 0xf4ece6,
  ridgeAmp = 14.5,
}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const elevArr = new Float32Array(pos.count);

  const ridgeNoise = (x, s) => {
    const n1 = 1.0 - Math.abs(Math.sin(x * 0.048 + s * 1.7));
    const n2 = 1.0 - Math.abs(Math.sin(x * 0.115 - s * 2.3 + 0.8));
    const n3 = 1.0 - Math.abs(Math.cos(x * 0.245 + s * 3.1));
    const n4 = Math.sin(x * 0.51 + s * 5.2) * 0.5 + 0.5;
    return n1 * n1 * 0.52 + n2 * n2 * 0.28 + n3 * 0.14 + n4 * 0.06;
  };

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vNorm = (vy + height * 0.5) / height; // 0 = 底, 1 = 山脊顶线
    const edgeFade = Math.sin(Math.max(0, Math.min(1, (vx + width * 0.5) / width)) * Math.PI);
    const rProfile = ridgeNoise(vx, seed) * (0.45 + 0.55 * Math.pow(edgeFade, 0.55));

    // 山体上部雕刻出陡峭七峰分形脊线，向前后产生真实山谷凹凸起伏
    const peakLift = (rProfile - 0.35) * ridgeAmp * Math.pow(vNorm, 1.35);
    const cragZ = Math.sin(vx * 0.14 + vy * 0.22 + seed) * 2.4 * vNorm
      + Math.cos(vx * 0.31 - vy * 0.18) * 1.15 * vNorm;
    pos.setY(i, vy + peakLift);
    pos.setZ(i, cragZ);

    const elev = Math.max(0, Math.min(1, vNorm * 0.72 + rProfile * 0.42));
    elevArr[i] = elev;
    cols[i * 3] = elev;
    cols[i * 3 + 1] = rProfile;
    cols[i * 3 + 2] = vNorm;
  }
  pos.needsUpdate = true;
  geo.setAttribute('aElev', new THREE.BufferAttribute(elevArr, 1));
  geo.setAttribute('aMask', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: {
      uBaseCol: { value: new THREE.Color(baseCol) },
      uSnowCol: { value: new THREE.Color(snowCol) },
      uSunRimCol: { value: new THREE.Color(0xffc082) },
      uMistCol: { value: new THREE.Color(0x9fb3d4) },
      uSunRimAmt: { value: 0.55 },
    },
    vertexShader: /* glsl */ `
      attribute float aElev;
      attribute vec3 aMask;
      varying float vElev;
      varying vec3 vMask;
      varying vec3 vNorm;
      void main() {
        vElev = aElev;
        vMask = aMask;
        vNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseCol;
      uniform vec3 uSnowCol;
      uniform vec3 uSunRimCol;
      uniform vec3 uMistCol;
      uniform float uSunRimAmt;
      varying float vElev;
      varying vec3 vMask;
      varying vec3 vNorm;
      void main() {
        vec3 L = normalize(vec3(0.45, 0.65, 0.55));
        float ndl = max(0.0, dot(normalize(vNorm), L));
        float snowMask = smoothstep(0.62, 0.88, vElev + ndl * 0.14);
        vec3 rock = uBaseCol * (0.68 + ndl * 0.55);
        vec3 col = mix(rock, uSnowCol, snowMask);
        // 山脊向阳晚霞金边
        col += uSunRimCol * pow(ndl, 2.2) * smoothstep(0.45, 0.95, vMask.z) * uSunRimAmt;
        // 山麓云海大气透视融雾
        float mist = smoothstep(0.36, 0.0, vMask.z);
        col = mix(col, uMistCol, mist * 0.85);
        float alpha = smoothstep(0.0, 0.08, vMask.z);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  return { mesh: new THREE.Mesh(geo, mat), mat };
}

/** 精细多部件 3D 橘猫模型（含独立抖动猫耳、琥珀大眼、虎斑背纹、奶白手套爪与分段摆动长尾） */
function createClocktowerOrangeCat(THREE, tracker) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const orangeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe68a3c,
    roughness: 0.72,
    metalness: 0.02,
  }));
  const stripeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb4531c,
    roughness: 0.76,
    metalness: 0.02,
  }));
  const creamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5e4,
    roughness: 0.78,
    metalness: 0.01,
  }));
  const pinkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf9a8b8,
    roughness: 0.55,
  }));
  const eyeAmberMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    clearcoat: 1.0,
  }));
  const pupilMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x111827 }));
  const shineMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.55,
  }));
  const whiskerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7dfc0, roughness: 0.6 }));
  const muzzleCreamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffebd0,
    roughness: 0.78,
    metalness: 0.01,
  }));

  // 1. 圆润饱满橘色身躯 + 奶白肚皮与贴合胸口的围兜（严格位于颈部下方，绝不穿进猫嘴与脸颊！）
  const torso = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 18, 14)), orangeMat);
  torso.scale.set(1.26, 0.94, 0.88);
  torso.position.set(0, 0.34, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 14, 12)), creamMat);
  belly.scale.set(1.02, 0.72, 0.72);
  belly.position.set(0.06, 0.27, 0.13);
  bodyPivot.add(belly);

  const chestFluff = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.15, 12, 10)), creamMat);
  chestFluff.scale.set(0.86, 0.82, 0.76);
  chestFluff.position.set(-0.22, 0.31, 0.07);
  bodyPivot.add(chestFluff);

  // 背部 3 道深橘虎斑纹
  [-0.14, 0.02, 0.18].forEach((bx) => {
    const st = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.25, 0.032, 6, 16, Math.PI * 0.9)), stripeMat);
    st.position.set(bx, 0.36, 0);
    st.rotation.y = Math.PI * 0.5;
    st.rotation.z = 0.06;
    bodyPivot.add(st);
  });

  // 颈间学院风褪色小蓝丝带 + 小铜铃
  const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.026, 8, 18)), ribbonMat);
  collar.position.set(-0.26, 0.46, 0.04);
  collar.rotation.set(Math.PI * 0.42, 0.3, 0.25);
  bodyPivot.add(collar);

  const bellMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5c85b, roughness: 0.25, metalness: 0.88 }));
  const bell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 10, 8)), bellMat);
  bell.position.set(-0.33, 0.40, 0.17);
  bodyPivot.add(bell);

  // 2. 软萌虎斑圆头（独立 Pivot，可亲昵歪头与面向玩家）
  const headPivot = new THREE.Group();
  headPivot.position.set(-0.34, 0.56, 0.06);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 18, 16)), orangeMat);
  head.scale.set(1.04, 0.96, 1.0);
  head.castShadow = true;
  headPivot.add(head);

  // 柔和贴合的淡奶橘小嘴肉垫与圆润下巴（严格贴合鼻子下方曲率，杜绝白色片状穿模！）
  const muzzleL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 12, 10)), muzzleCreamMat);
  muzzleL.scale.set(1.05, 0.88, 0.82);
  muzzleL.position.set(-0.142, -0.052, 0.194);
  const muzzleR = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 12, 10)), muzzleCreamMat);
  muzzleR.scale.set(1.05, 0.88, 0.82);
  muzzleR.position.set(-0.076, -0.052, 0.222);
  const chin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 10, 8)), muzzleCreamMat);
  chin.scale.set(1.05, 0.76, 0.82);
  chin.position.set(-0.106, -0.092, 0.192);
  headPivot.add(muzzleL, muzzleR, chin);

  // 额头虎斑纹（三条微弧深橘纹）
  [-0.045, 0, 0.045].forEach((oz, i) => {
    const brow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.02, 0.025)), stripeMat);
    brow.position.set(-0.08, 0.175 + (i === 1 ? 0.01 : 0), 0.12 + oz);
    brow.rotation.y = 0.55;
    brow.rotation.z = (i - 1) * 0.25;
    headPivot.add(brow);
  });

  // 亮晶晶琥珀大眼 + 竖瞳 + 白色高光点（精确贴合头部曲面外缘，确保透亮不嵌入！）
  const eyePositions = [
    { pos: [-0.195, 0.036, 0.146], rotY: -0.78 },
    { pos: [-0.022, 0.036, 0.236], rotY: -0.22 },
  ];
  eyePositions.forEach(({ pos, rotY }) => {
    const eyeG = new THREE.Group();
    eyeG.position.set(pos[0], pos[1], pos[2]);
    eyeG.rotation.y = rotY;
    const iris = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 12, 10)), eyeAmberMat);
    iris.scale.set(0.95, 1.06, 0.56);
    const pupil = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 10, 8)), pupilMat);
    pupil.scale.set(0.54, 1.16, 0.56);
    pupil.position.z = 0.024;
    const glint = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 6)), shineMat);
    glint.position.set(0.016, 0.02, 0.039);
    eyeG.add(iris, pupil, glint);
    headPivot.add(eyeG);
  });

  // 粉色小三角鼻 + 微笑「ω」嘴线 + 纤细胡须
  const nose = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.034, 3)), pinkMat);
  nose.position.set(-0.118, -0.020, 0.232);
  nose.rotation.set(Math.PI * 0.55, 0.4, Math.PI);
  headPivot.add(nose);

  const mouthSmileL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.006, 6, 10, Math.PI)), stripeMat);
  mouthSmileL.position.set(-0.142, -0.048, 0.214);
  mouthSmileL.rotation.set(0, -0.48, Math.PI);
  const mouthSmileR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.006, 6, 10, Math.PI)), stripeMat);
  mouthSmileR.position.set(-0.092, -0.048, 0.234);
  mouthSmileR.rotation.set(0, -0.48, Math.PI);
  headPivot.add(mouthSmileL, mouthSmileR);

  // 纤细自然对称外展胡须（自嘴垫外缘向外伸出，绝不穿插进脸颊内部！）
  const whiskerGeo = tracker.geo(new THREE.CylinderGeometry(0.0026, 0.0014, 0.105, 5));
  whiskerGeo.rotateZ(Math.PI * 0.5);
  [-1, 1].forEach((side) => {
    [-0.016, 0.012].forEach((wy, wi) => {
      const wh = new THREE.Mesh(whiskerGeo, whiskerMat);
      const baseX = side < 0 ? -0.195 : -0.025;
      const baseZ = side < 0 ? 0.188 : 0.242;
      wh.position.set(baseX + side * 0.036, -0.050 + wy, baseZ + side * 0.018);
      wh.rotation.y = -0.45 + side * 0.18;
      wh.rotation.z = side * (wi === 0 ? -0.12 : 0.08);
      headPivot.add(wh);
    });
  });

  // 俏皮三角猫耳（独立 Pivot，可微颤抖动！）
  const earL = new THREE.Group();
  earL.position.set(-0.12, 0.20, -0.06);
  earL.rotation.set(-0.22, -0.35, 0.24);
  const earOuterGeo = tracker.geo(new THREE.ConeGeometry(0.088, 0.17, 4));
  const earInnerGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.115, 4));
  const eLo = new THREE.Mesh(earOuterGeo, orangeMat);
  eLo.position.y = 0.07;
  const eLi = new THREE.Mesh(earInnerGeo, pinkMat);
  eLi.position.set(0, 0.065, 0.025);
  earL.add(eLo, eLi);

  const earR = new THREE.Group();
  earR.position.set(0.06, 0.20, 0.08);
  earR.rotation.set(0.18, 0.25, -0.22);
  const eRo = new THREE.Mesh(earOuterGeo, orangeMat);
  eRo.position.y = 0.07;
  const eRi = new THREE.Mesh(earInnerGeo, pinkMat);
  eRi.position.set(0, 0.065, 0.025);
  earR.add(eRo, eRi);
  headPivot.add(earL, earR);

  // 3. 四只白手套小爪子（前两爪独立分组，跳跃时俏皮扬起！）
  const frontPaws = [];
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.062, 0.052, 0.24, 10));
  const pawGeo = tracker.geo(new THREE.SphereGeometry(0.065, 10, 8));
  [
    { x: -0.24, z: 0.14, front: true },
    { x: -0.14, z: -0.12, front: true },
    { x: 0.20, z: 0.14, front: false },
    { x: 0.22, z: -0.12, front: false },
  ].forEach((lp) => {
    const legG = new THREE.Group();
    legG.position.set(lp.x, 0.24, lp.z);
    const leg = new THREE.Mesh(legGeo, orangeMat);
    leg.position.y = -0.11;
    const sock = new THREE.Mesh(pawGeo, creamMat);
    sock.scale.set(1.12, 0.72, 1.08);
    sock.position.set(-0.02, -0.21, 0.01);
    legG.add(leg, sock);
    bodyPivot.add(legG);
    if (lp.front) frontPaws.push(legG);
  });

  // 4. 蓬松橘白条纹分段长尾（3 节串联，柔和摆尾）
  const tailBase = new THREE.Group();
  tailBase.position.set(0.36, 0.34, -0.02);
  bodyPivot.add(tailBase);
  const tailSegs = [];
  let prevParent = tailBase;
  for (let i = 0; i < 4; i++) {
    const segP = new THREE.Group();
    if (i > 0) segP.position.set(0.14, 0.08, 0);
    const segMat = i % 2 === 0 ? orangeMat : (i === 3 ? creamMat : stripeMat);
    const segMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.044 - i * 0.005, 0.05 - i * 0.004, 0.17, 10)),
      segMat
    );
    segMesh.rotation.z = -Math.PI * 0.34;
    segMesh.position.set(0.07, 0.04, 0);
    segP.add(segMesh);
    prevParent.add(segP);
    tailSegs.push(segP);
    prevParent = segP;
  }

  return {
    root,
    bodyPivot,
    headPivot,
    earL,
    earR,
    frontPaws,
    tailBase,
    tailSegs,
  };
}

/** 精致 3D 双翼独立扇动白鸽构造器 */
function createPigeon(THREE, tracker, bodyMat, wingTipMat, beakMat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 10, 8)), bodyMat);
  body.scale.set(0.82, 0.72, 1.48);
  g.add(body);

  const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 8, 8)), bodyMat);
  head.position.set(0, 0.07, 0.21);
  g.add(head);

  const beak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.025, 0.07, 5)), beakMat);
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, 0.06, 0.31);
  g.add(beak);

  const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.24, 4)), wingTipMat);
  tail.rotation.x = -Math.PI * 0.52;
  tail.scale.set(1.2, 0.2, 1.0);
  tail.position.set(0, 0.02, -0.26);
  g.add(tail);

  // 左右独立铰接双翼
  const wingGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.024, 0.22));
  const tipGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.02, 0.16));

  const wingL = new THREE.Group();
  wingL.position.set(-0.08, 0.04, 0.02);
  const wLm = new THREE.Mesh(wingGeo, bodyMat);
  wLm.position.set(-0.22, 0, -0.02);
  const wLt = new THREE.Mesh(tipGeo, wingTipMat);
  wLt.position.set(-0.48, 0, -0.05);
  wingL.add(wLm, wLt);

  const wingR = new THREE.Group();
  wingR.position.set(0.08, 0.04, 0.02);
  const wRm = new THREE.Mesh(wingGeo, bodyMat);
  wRm.position.set(0.22, 0, -0.02);
  const wRt = new THREE.Mesh(tipGeo, wingTipMat);
  wRt.position.set(0.48, 0, -0.05);
  wingR.add(wRm, wRt);

  g.add(wingL, wingR);
  return { group: g, wingL, wingR };
}

/** 立体 3D 心形几何体（用于投喂橘猫后的粉金爱心光粒！） */
function createHeartGeometry(THREE, tracker) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.14);
  s.bezierCurveTo(-0.18, -0.02, -0.22, 0.16, -0.1, 0.20);
  s.bezierCurveTo(-0.02, 0.22, 0, 0.13, 0, 0.10);
  s.bezierCurveTo(0, 0.13, 0.02, 0.22, 0.1, 0.20);
  s.bezierCurveTo(0.22, 0.16, 0.18, -0.02, 0, -0.14);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.center();
  return tracker.geo(geo);
}

/* ============================================================================
 * 场景主入口：buildScene(THREE, ctx)
 * ============================================================================ */

export function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 共享 PBR 材质库（安全可选链挂接 cobble / ashlar / marble / iron 全通道）
  const cobbleSrc = worldTex?.wetCobble?.() || {};
  const floorColorTex = cloneRepeatTex(THREE, tracker, cobbleSrc.map, 9, 3, true);
  const floorRoughTex = cloneRepeatTex(THREE, tracker, cobbleSrc.roughnessMap, 9, 3, false);

  const terraceFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6dfec,
    map: floorColorTex,
    roughnessMap: floorRoughTex,
    ...safePbrProps(THREE, tracker, worldTex, 'cobble', 9, 3, { useNormal: true, normalScale: 0.52, useRoughness: false }),
    roughness: 0.72,
    metalness: 0.12,
  }));

  const ashlarDarkTex = cloneRepeatTex(THREE, tracker, worldTex?.stoneWall?.('dark'), 3, 3, true);
  const ashlarPorcelainTex = cloneRepeatTex(THREE, tracker, worldTex?.stoneWall?.('porcelain'), 2.5, 2.5, true);
  const ashlarWarmTex = cloneRepeatTex(THREE, tracker, worldTex?.stoneWall?.('warm'), 2, 2, true);

  const stoneMainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb9c4d6,
    map: ashlarPorcelainTex,
    ...safePbrProps(THREE, tracker, worldTex, 'ashlar', 2.5, 2.5, { bumpScale: 0.036 }),
    roughness: 0.78,
    metalness: 0.06,
  }));
  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd2dce9,
    ...safePbrProps(THREE, tracker, worldTex, 'marble', 2.2, 2.2, { bumpScale: 0.024 }),
    roughness: 0.62,
    metalness: 0.08,
  }));
  const stoneDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6b778d,
    map: ashlarDarkTex,
    ...safePbrProps(THREE, tracker, worldTex, 'ashlar', 3, 3, { bumpScale: 0.04 }),
    roughness: 0.84,
    metalness: 0.08,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.018 }),
    roughness: 0.36,
    metalness: 0.88,
  }));
  const brassBrightMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6b956,
    emissive: 0x3b2404,
    emissiveIntensity: 0.16,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.012 }),
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.48,
    clearcoatRoughness: 0.20,
  }));
  const brassAgedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb68635,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.016 }),
    roughness: 0.36,
    metalness: 0.84,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c5832,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.02 }),
    roughness: 0.42,
    metalness: 0.82,
  }));
  const goldTrimMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf7d674,
    emissive: 0x6b4408,
    emissiveIntensity: 0.28,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 2, 2, { bumpScale: 0.01 }),
    roughness: 0.18,
    metalness: 0.92,
    clearcoat: 0.62,
  }));

  /* ==========================================================================
   * PASS 1: 精制 — 高空哥特石砌观风露台、下延百米塔体与镂空尖拱石栏杆
   * ========================================================================== */

  // 1.1 主露台台面与边缘厚石压顶
  const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.0, 1.1, 10.2)), terraceFloorMat);
  deck.position.set(0, -0.55, -0.5);
  deck.receiveShadow = true;
  group.add(deck);

  // 露台底部厚重塔身与悬挑哥特斜撑托座（营造凌空百米之上的巍峨塔冠感）
  const towerCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 22.0, 9.2)), stoneDarkMat);
  towerCore.position.set(0, -12.0, -0.8);
  group.add(towerCore);

  const corniceFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.8, 0.36, 0.55)), stoneTrimMat);
  corniceFront.position.set(0, -0.18, 4.45);
  group.add(corniceFront);

  // 前缘与两侧悬挑哥特石托座（Corbels）
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.56, 1.45, 0.88));
  for (let cx = -16.8; cx <= 16.8; cx += 2.8) {
    const corb = new THREE.Mesh(corbelGeo, stoneMainMat);
    corb.position.set(cx, -0.98, 4.18);
    corb.rotation.x = 0.26;
    group.add(corb);
  }

  // 中央镶嵌：圣阿斯拉黄铜星盘罗盘地砖（贴合地面 y=0.015）
  const compassTex = createCompassMedallionTex(THREE, tracker);
  const compassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: compassTex,
    transparent: true,
    roughness: 0.42,
    metalness: 0.48,
    depthWrite: false,
  }));
  const compassDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.25, 40)), compassMat);
  compassDisc.rotation.x = -Math.PI * 0.5;
  compassDisc.position.set(0, 0.016, 0.45);
  compassDisc.receiveShadow = true;
  group.add(compassDisc);

  // 1.2 观风台四周：精雕宝瓶石栏杆（LatheGeometry）+ 左右哥特尖拱镂空石廊 + 雕花飞扶壁顶饰
  const frontRailZ = 3.55;
  const railBarMat = stoneTrimMat;
  const frontTopRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.4, 0.13, 0.36)), railBarMat);
  frontTopRail.position.set(0, 0.74, frontRailZ);
  frontTopRail.castShadow = true;
  const frontBotRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.4, 0.16, 0.40)), stoneMainMat);
  frontBotRail.position.set(0, 0.08, frontRailZ);
  group.add(frontTopRail, frontBotRail);

  // 古典文艺复兴×哥特融合 14 点曲线宝瓶石栏柱（LatheGeometry，零 NaN）
  const balusterProfileFront = [
    new THREE.Vector2(0.015, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.095, 0.055),
    new THREE.Vector2(0.068, 0.095),
    new THREE.Vector2(0.052, 0.145),
    new THREE.Vector2(0.092, 0.225),
    new THREE.Vector2(0.105, 0.295), // 饱满宝瓶腹
    new THREE.Vector2(0.082, 0.375),
    new THREE.Vector2(0.048, 0.445), // 纤细宝瓶束颈
    new THREE.Vector2(0.064, 0.485), // 颈环
    new THREE.Vector2(0.054, 0.515),
    new THREE.Vector2(0.088, 0.555),
    new THREE.Vector2(0.092, 0.595),
    new THREE.Vector2(0.015, 0.595),
  ];
  const balusterFrontGeo = tracker.geo(new THREE.LatheGeometry(balusterProfileFront, 12));
  const balusterSideGeo = tracker.geo(new THREE.LatheGeometry(
    balusterProfileFront.map((p) => new THREE.Vector2(p.x * 1.08, p.y * 1.28)),
    12
  ));

  const miniArchGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.042, 6, 12, Math.PI));
  for (let rx = -15.6; rx <= 15.6; rx += 0.72) {
    const bal = new THREE.Mesh(balusterFrontGeo, stoneTrimMat);
    bal.position.set(rx, 0.13, frontRailZ);
    bal.castShadow = true;
    group.add(bal);
    if (rx + 0.72 <= 15.6) {
      const arch = new THREE.Mesh(miniArchGeo, stoneTrimMat);
      arch.position.set(rx + 0.36, 0.44, frontRailZ);
      group.add(arch);
    }
  }

  // 前缘低矮雕花分节墩柱（只放在视野两侧与非中央位置，顶部配车旋宝瓶小尖饰）
  const lowPostGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.90, 0.46));
  const lowCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.14, 0.22),
    new THREE.Vector2(0.03, 0.34),
  ], 8));
  [-16.8, -11.4, -5.6, 5.6, 11.4, 16.8].forEach((px) => {
    const post = new THREE.Mesh(lowPostGeo, stoneTrimMat);
    post.position.set(px, 0.45, frontRailZ);
    post.castShadow = true;
    const cap = new THREE.Mesh(lowCapGeo, stoneTrimMat);
    cap.rotation.y = Math.PI / 8;
    cap.position.set(px, 0.90, frontRailZ);
    group.add(post, cap);
  });

  // 左右两侧边缘：宝瓶石栏杆 + 3 跨连续哥特尖拱镂空石廊（Openwork Gothic Stone Gallery）+ 雕花卷叶角塔
  const crocketGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  [-16.9, 16.9].forEach((sx) => {
    const sideTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.16, 8.8)), stoneTrimMat);
    sideTop.position.set(sx, 0.96, -0.8);
    const sideBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.22, 8.8)), stoneMainMat);
    sideBot.position.set(sx, 0.11, -0.8);
    group.add(sideTop, sideBot);
    for (let sz = -4.6; sz <= 3.0; sz += 0.78) {
      const sb = new THREE.Mesh(balusterSideGeo, stoneTrimMat);
      sb.position.set(sx, 0.18, sz);
      group.add(sb);
    }

    // 宝瓶石栏杆上方：3 跨真正 ExtrudeGeometry 哥特尖拱镂空石廊与镂空冠檐
    const galleryGroup = new THREE.Group();
    galleryGroup.position.set(sx, 1.02, -0.85);
    galleryGroup.rotation.y = sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    [-2.5, 0.0, 2.5].forEach((bz) => {
      const bay = createOpenworkGothicBay(THREE, tracker, {
        width: 2.5,
        height: 3.15,
        frameW: 0.24,
        depth: 0.34,
        stoneMat: stoneMainMat,
        trimMat: stoneTrimMat,
        goldMat: goldTrimMat,
      });
      bay.position.set(bz, 0, 0);
      galleryGroup.add(bay);
    });
    const galCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.9, 0.22, 0.48)), stoneTrimMat);
    galCornice.position.set(0, 3.24, 0);
    // 镂空石廊顶饰小尖塔垛口
    for (let k = -3; k <= 3; k++) {
      const merlon = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.56, 4)), stoneTrimMat);
      merlon.rotation.y = Math.PI * 0.25;
      merlon.position.set(k * 1.25, 3.62, 0);
      galleryGroup.add(merlon);
    }
    galleryGroup.add(galCornice);
    group.add(galleryGroup);

    // 远角巍峨哥特尖塔石像鬼角柱（加哥特卷叶石雕 Crockets 与镂空灯笼冠）
    const cornerPillar = new THREE.Group();
    cornerPillar.position.set(sx, 0, -4.8);
    const cpBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.35, 3.8, 1.35)), stoneMainMat);
    cpBase.position.y = 1.9;
    cpBase.castShadow = true;
    const cpCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.26, 1.58)), stoneTrimMat);
    cpCornice.position.y = 3.88;
    const cpSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.76, 3.0, 8)), stoneDarkMat);
    cpSpire.rotation.y = Math.PI / 8;
    cpSpire.position.y = 5.5;
    // 角柱尖塔四棱卷叶石雕（Gothic Crockets）
    for (let lv = 0; lv < 3; lv++) {
      const rr = 0.62 - lv * 0.16;
      const cy = 4.55 + lv * 0.72;
      for (let c = 0; c < 4; c++) {
        const a = c * Math.PI * 0.5 + Math.PI * 0.25;
        const cr = new THREE.Mesh(crocketGeo, stoneTrimMat);
        cr.position.set(Math.cos(a) * rr, cy, Math.sin(a) * rr);
        cornerPillar.add(cr);
      }
    }
    const cpFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), goldTrimMat);
    cpFinial.position.y = 7.12;
    // 石像鬼翼形雕塑剪影（向外探出）
    const gargoyle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.85, 0.42, 0.36)), stoneDarkMat);
    gargoyle.position.set(sx > 0 ? 0.86 : -0.86, 3.62, 0.25);
    gargoyle.rotation.z = sx > 0 ? -0.18 : 0.18;
    const gWing = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 0.92, 4)), stoneDarkMat);
    gWing.position.set(sx > 0 ? 0.68 : -0.68, 4.02, 0.12);
    gWing.rotation.z = sx > 0 ? -0.58 : 0.58;
    cornerPillar.add(cpBase, cpCornice, cpSpire, cpFinial, gargoyle, gWing);
    group.add(cornerPillar);
  });

  /* ==========================================================================
   * PASS 1 & 2: 背面巨型哥特钟塔开放机械室立面 + 雕花飞扶壁 + 7.6m 透明巨型钟盘
   * ========================================================================== */

  const towerWallGroup = new THREE.Group();
  towerWallGroup.position.set(0, 0, -5.8);
  group.add(towerWallGroup);

  // 左右对称哥特大扶壁石墩 + 双层曲线雕花飞扶壁与哥特卷叶顶饰
  [-9.4, 9.4].forEach((tx) => {
    const buttress = new THREE.Group();
    buttress.position.set(tx, 0, 0);
    const outSign = tx < 0 ? -1 : 1;

    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.8, 13.4, 3.2)), stoneMainMat);
    pier.position.set(0, 6.5, -0.4);
    pier.castShadow = true;
    pier.receiveShadow = true;
    buttress.add(pier);

    // 外阶梯扶壁与饰线
    const step1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 8.2, 3.6)), stoneDarkMat);
    step1.position.set(outSign * 2.65, 3.9, -0.35);
    const step2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 4.5, 3.9)), stoneTrimMat);
    step2.position.set(outSign * 3.15, 2.05, -0.25);
    const beltCourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.3, 0.34, 3.55)), stoneTrimMat);
    beltCourse.position.set(0, 4.6, -0.32);
    const topCourse = beltCourse.clone();
    topCourse.position.y = 12.2;
    buttress.add(step1, step2, beltCourse, topCourse);

    // 扶壁嵌镶哥特彩窗狭槽（增强高空大钟塔庄严细节）
    const lancetMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex?.stainedGlass?.('cobalt'),
      emissiveMap: worldTex?.stainedGlass?.('cobalt'),
      emissive: new THREE.Color(0xffdfa0),
      emissiveIntensity: 0.72,
      roughness: 0.22,
    }));
    const lancet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.15, 3.8)), lancetMat);
    lancet.position.set(0, 8.0, 1.24);
    const lFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 4.05, 0.16)), stoneTrimMat);
    lFrame.position.set(0, 8.0, 1.17);
    buttress.add(lFrame, lancet);

    // 扶壁顶端八角镂空石灯小冠 + 哥特卷叶石雕尖塔 + 鎏金鸢尾花十字
    const lanternBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.22, 1.38, 1.25, 8)), stoneTrimMat);
    lanternBase.position.set(0, 13.55, -0.4);
    const pinnacle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.55, 4.6, 8)), stoneDarkMat);
    pinnacle.rotation.y = Math.PI / 8;
    pinnacle.position.set(0, 16.4, -0.4);
    for (let lv = 0; lv < 4; lv++) {
      const rr = 1.32 - lv * 0.28;
      const cy = 14.5 + lv * 0.92;
      for (let c = 0; c < 4; c++) {
        const a = c * Math.PI * 0.5 + Math.PI * 0.25;
        const cr = new THREE.Mesh(crocketGeo, stoneTrimMat);
        cr.scale.setScalar(1.35);
        cr.position.set(Math.cos(a) * rr, cy, -0.4 + Math.sin(a) * rr);
        buttress.add(cr);
      }
    }
    const crossV = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.09, 1.55, 8)), goldTrimMat);
    crossV.position.set(0, 19.35, -0.4);
    const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.11, 0.11)), goldTrimMat);
    crossH.position.set(0, 19.52, -0.4);
    buttress.add(lanternBase, pinnacle, crossV, crossH);

    // 柱外延展哥特侧翼透光飞拱与彩绘尖拱侧窗（优雅衔接漫天云海，彻底消除柱外纯黑死区！）
    const wingWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 11.2, 1.35)), stoneMainMat);
    wingWall.position.set(outSign * 5.2, 5.4, -0.8);
    const wingCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.0, 0.36, 1.68)), stoneTrimMat);
    wingCornice.position.set(outSign * 5.2, 11.05, -0.75);
    const wingOuterPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 11.8, 1.75)), stoneTrimMat);
    wingOuterPier.position.set(outSign * 8.15, 5.8, -0.75);
    const wingSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.02, 3.4, 8)), stoneDarkMat);
    wingSpire.rotation.y = Math.PI / 8;
    wingSpire.position.set(outSign * 8.15, 13.3, -0.75);

    // 双层真正弧形雕花哥特飞扶壁（上层连接主墩顶冠与外墩柱，下层带迷你镂空扶柱列！）
    [
      { yStart: 10.6, yMid: 12.15, yEnd: 13.25, xIn: outSign * 2.15, xOut: outSign * 7.65 },
      { yStart: 6.4, yMid: 8.1, yEnd: 9.45, xIn: outSign * 2.35, xOut: outSign * 7.65 },
    ].forEach((fb) => {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fb.xOut, fb.yStart, -0.62),
        new THREE.Vector3((fb.xOut + fb.xIn) * 0.5, fb.yMid, -0.62),
        new THREE.Vector3(fb.xIn, fb.yEnd, -0.62),
      ]);
      const flyerRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 18, 0.24, 8, false)), stoneTrimMat);
      const flyerCap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(fb.xOut, fb.yStart + 0.56, -0.62),
          new THREE.Vector3((fb.xOut + fb.xIn) * 0.5, fb.yMid + 0.44, -0.62),
          new THREE.Vector3(fb.xIn, fb.yEnd + 0.34, -0.62),
        ]),
        16, 0.13, 6, false
      )), stoneDarkMat);
      buttress.add(flyerRib, flyerCap);

      // 飞扶壁拱券下 4 根镂空迷你雕花扶柱
      for (let s = 1; s <= 3; s++) {
        const t = s / 4;
        const pLow = archCurve.getPointAt(t);
        const colH = 0.46;
        const miniCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.075, colH, 8)), stoneTrimMat);
        miniCol.position.set(pLow.x, pLow.y + colH * 0.5, -0.62);
        buttress.add(miniCol);
      }
    });

    const sideWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex?.stainedGlass?.('amber'),
      emissiveMap: worldTex?.stainedGlass?.('amber'),
      emissive: new THREE.Color(0xffca78),
      emissiveIntensity: 0.78,
      roughness: 0.2,
    }));
    const sideWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.35, 5.4)), sideWindowMat);
    sideWin.position.set(outSign * 5.2, 6.2, -0.08);
    const sideWinArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.18, 0.14, 8, 20, Math.PI)), stoneTrimMat);
    sideWinArch.position.set(outSign * 5.2, 8.85, -0.04);
    const sideWinSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.75, 0.22, 0.42)), stoneTrimMat);
    sideWinSill.position.set(outSign * 5.2, 3.45, -0.04);
    buttress.add(wingWall, wingCornice, wingOuterPier, wingSpire, sideWin, sideWinArch, sideWinSill);

    towerWallGroup.add(buttress);
  });

  // 跨越中央的宏伟 ExtrudeGeometry 真正哥特尖拱大门楣与多层退台肋拱圈（宽跨 14.0m）
  const grandArchShape = new THREE.Shape();
  grandArchShape.moveTo(-7.75, 0);
  grandArchShape.lineTo(-7.75, 5.95);
  grandArchShape.quadraticCurveTo(-7.75, 11.45, 0, 14.25);
  grandArchShape.quadraticCurveTo(7.75, 11.45, 7.75, 5.95);
  grandArchShape.lineTo(7.75, 0);
  grandArchShape.lineTo(6.92, 0);
  grandArchShape.lineTo(6.92, 5.95);
  grandArchShape.quadraticCurveTo(6.92, 10.72, 0, 13.28);
  grandArchShape.quadraticCurveTo(-6.92, 10.72, -6.92, 5.95);
  grandArchShape.lineTo(-6.92, 0);
  grandArchShape.closePath();

  const grandArchGeo = tracker.geo(new THREE.ExtrudeGeometry(grandArchShape, {
    depth: 0.96,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.065,
    bevelSegments: 3,
    curveSegments: 28,
  }));
  grandArchGeo.translate(0, 0, -0.48);
  const grandArch = new THREE.Mesh(grandArchGeo, stoneTrimMat);
  grandArch.position.set(0, 0, 0.55);
  grandArch.castShadow = true;
  towerWallGroup.add(grandArch);

  const innerArch = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(6.62, 0.24, 10, 36, Math.PI)),
    stoneDarkMat
  );
  innerArch.position.set(0, 5.95, 0.72);
  towerWallGroup.add(innerArch);

  // 顶部哥特三角山墙与悬铃阁雕花脊饰
  const crownBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.4, 0.88, 3.3)), stoneMainMat);
  crownBeam.position.set(0, 13.1, -0.4);
  const gable = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(8.8, 5.2, 4)), stoneDarkMat);
  gable.rotation.y = Math.PI * 0.25;
  gable.scale.set(1.25, 1.0, 0.38);
  gable.position.set(0, 15.8, -0.4);
  const gableFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), goldTrimMat);
  gableFinial.scale.set(0.75, 1.85, 0.75);
  gableFinial.position.set(0, 18.85, -0.4);
  towerWallGroup.add(crownBeam, gable, gableFinial);

  // 后方机械室深色半透穹顶骨架（保留半透空隙让远景晚霞星月若隐若现！）
  const vaultBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(14.4, 12.6, 0.35)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x161c2c,
      roughness: 0.92,
      transparent: true,
      opacity: 0.62,
    }))
  );
  vaultBack.position.set(0, 6.2, -3.2);
  towerWallGroup.add(vaultBack);

  // 机械室横纵钢铁桁架梁
  [-4.2, 0, 4.2].forEach((bx) => {
    const beamV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 12.4, 0.26)), ironMat);
    beamV.position.set(bx, 6.1, -2.2);
    towerWallGroup.add(beamV);
  });
  [2.4, 5.95, 9.5].forEach((by) => {
    const beamH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.4, 0.24, 0.28)), ironMat);
    beamH.position.set(0, by, -2.2);
    towerWallGroup.add(beamH);
  });

  // 2.1 高悬青铜巨钟本尊（LatheGeometry 钟形轮廓，位于钟盘后上方，鸣钟时剧烈摇晃！）
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 12.0, -1.55);
  towerWallGroup.add(bellPivot);

  const bellPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.38, -0.05),
    new THREE.Vector2(0.55, -0.32),
    new THREE.Vector2(0.68, -0.95),
    new THREE.Vector2(0.86, -1.45),
    new THREE.Vector2(1.16, -1.85),
    new THREE.Vector2(1.24, -1.96),
    new THREE.Vector2(1.06, -1.96),
  ];
  const greatBellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9b7236,
    emissive: 0x2d1b06,
    emissiveIntensity: 0.25,
    roughness: 0.34,
    metalness: 0.88,
    clearcoat: 0.35,
  }));
  const greatBell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellPts, 24)), greatBellMat);
  const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 12, 10)), goldTrimMat);
  bellClapper.position.set(0, -1.92, 0);
  const bellYoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.6, 0.32, 0.42)), ironMat);
  bellYoke.position.set(0, 0.14, 0);
  bellPivot.add(greatBell, bellClapper, bellYoke);

  // 2.2 直径 7.6m（半径 3.8m）巨型透明玻璃哥特钟盘 + 3D 罗马数字刻度环 + 巴洛克镂空金针
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, 5.95, 0.25);
  towerWallGroup.add(clockGroup);

  const clockTex = worldTex?.clockFace?.();
  const clockGlassTex = createTransparentClockGlassTex(THREE, tracker);
  const clockFaceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffefd0,
    map: clockGlassTex,
    emissiveMap: clockGlassTex,
    emissive: new THREE.Color(0xf5a638),
    emissiveIntensity: 0.62,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  }));
  const clockDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.8, 56)), clockFaceMat);
  clockGroup.add(clockDisc);

  // 厚重铸铁 + 鎏金双重雕花外环 + 60 枚立体分钟刻度齿 + 12 枚整点星钉 + 24 枚铁艺尖冠
  const clockOuterIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.92, 0.22, 12, 56)), ironMat);
  const clockInnerGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.66, 0.088, 10, 56)), goldTrimMat);
  const clockTrackGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.68, 0.056, 8, 48)), brassBrightMat);
  const clockInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.92, 0.048, 8, 40)), brassAgedMat);
  clockOuterIron.position.z = 0.10;
  clockInnerGold.position.z = 0.13;
  clockTrackGold.position.z = 0.11;
  clockInnerRing.position.z = 0.09;
  clockGroup.add(clockOuterIron, clockInnerGold, clockTrackGold, clockInnerRing);

  // 真正 3D 立体衬线罗马数字刻度环（I ~ XII）
  const romanRing = build3DRomanNumerals(THREE, tracker, {
    radius: 3.12,
    zPos: 0.16,
    darkMat: ironMat,
    goldMat: goldTrimMat,
  });
  clockGroup.add(romanRing);

  const numeralPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const minTickGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.14, 0.04));
  const petalSpikeGeo = tracker.geo(new THREE.ConeGeometry(0.14, 0.44, 4));
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    if (i % 5 === 0) {
      const pin = new THREE.Mesh(numeralPinGeo, goldTrimMat);
      pin.position.set(Math.cos(a) * 3.66, Math.sin(a) * 3.66, 0.19);
      clockGroup.add(pin);
    } else {
      const tk = new THREE.Mesh(minTickGeo, brassAgedMat);
      tk.position.set(Math.cos(a) * 3.55, Math.sin(a) * 3.55, 0.14);
      tk.rotation.z = a - Math.PI * 0.5;
      clockGroup.add(tk);
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const spike = new THREE.Mesh(petalSpikeGeo, ironMat);
    spike.position.set(Math.cos(a) * 4.24, Math.sin(a) * 4.24, 0.08);
    spike.rotation.z = a - Math.PI * 0.5;
    clockGroup.add(spike);
  }

  // 华丽巴洛克镂空金针（深烤蓝铁边底衬 + 鎏金雕花镂空主针身，高对比清晰且极其精美！）
  const clockHandMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161d2e,
    ...safePbrProps(THREE, tracker, worldTex, 'iron', 1, 1, { bumpScale: 0.012 }),
    roughness: 0.28,
    metalness: 0.88,
  }));
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.z = 0.25;
  hourHandPivot.add(createBaroqueClockHand(THREE, tracker, {
    length: 2.38,
    tailLen: 0.62,
    maxW: 0.26,
    thickness: 0.06,
    isHour: true,
    ironMat: clockHandMat,
    goldMat: goldTrimMat,
  }));

  const minHandPivot = new THREE.Group();
  minHandPivot.position.z = 0.36;
  minHandPivot.add(createBaroqueClockHand(THREE, tracker, {
    length: 3.36,
    tailLen: 0.72,
    maxW: 0.20,
    thickness: 0.052,
    isHour: false,
    ironMat: clockHandMat,
    goldMat: goldTrimMat,
  }));

  // 中央 12 芒太阳纹浮雕轴帽 + 深蓝珐琅嵌心（华丽且绝不过曝）
  const centerHubRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.48, 0.16, 20)), clockHandMat);
  centerHubRim.rotation.x = Math.PI * 0.5;
  centerHubRim.position.z = 0.38;
  const centerCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.30, 0.24, 16)), goldTrimMat);
  centerCap.rotation.x = Math.PI * 0.5;
  centerCap.position.z = 0.42;
  const centerSunRayGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.26, 4));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sr = new THREE.Mesh(centerSunRayGeo, goldTrimMat);
    sr.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0.41);
    sr.rotation.z = a - Math.PI * 0.5;
    clockGroup.add(sr);
  }
  const centerEnamel = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.14, 12, 10)),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x16448a, roughness: 0.12, metalness: 0.2, clearcoat: 1.0 }))
  );
  centerEnamel.scale.set(1, 1, 0.45);
  centerEnamel.position.z = 0.54;
  clockGroup.add(hourHandPivot, minHandPivot, centerHubRim, centerCap, centerEnamel);

  // 钟盘暖金色体积光柱（2 束柔美克制斜射，烘托氛围且不烤白表盘中心轴）
  const clockShaftA = H.createVolumetricShaft(tracker, {
    topR: 1.9,
    botR: 4.5,
    height: 11.8,
    color: 0xffcf7a,
    opacity: 0.14,
  });
  clockShaftA.mesh.position.set(-0.55, 3.15, -2.35);
  clockShaftA.mesh.rotation.set(0.64, 0, -0.14);
  group.add(clockShaftA.mesh);

  const clockShaftB = H.createVolumetricShaft(tracker, {
    topR: 1.35,
    botR: 3.4,
    height: 11.2,
    color: 0xffe4a8,
    opacity: 0.10,
  });
  clockShaftB.mesh.position.set(0.95, 3.25, -2.45);
  clockShaftB.mesh.rotation.set(0.60, 0, 0.16);
  group.add(clockShaftB.mesh);

  // 钟盘动态暖光主光源（克制强度防止中心过曝）
  const clockLight = new THREE.PointLight(0xffbe5c, 2.4, 26, 1.48);
  clockLight.position.set(0, 5.95, -3.2);
  group.add(clockLight);

  /* ==========================================================================
   * PASS 2 & 4: 7 组数学精确咬合 ExtrudeGeometry 立体轮齿黄铜齿轮组 +
   * 精雕车旋传动轴 + 擒纵锚叉 + 格林威治温补格子太阳摆锤
   * ========================================================================== */

  const meshGap = 0.035;
  const computeMeshPhase = (pPhase, pTeeth, cTeeth, linkAng) => {
    const pPitch = (Math.PI * 2) / pTeeth;
    const cPitch = (Math.PI * 2) / cTeeth;
    const pAngleAtContact = linkAng - pPhase;
    const cAngleNeeded = (linkAng + Math.PI) + (cPitch * 0.5) - (pAngleAtContact / pPitch) * cPitch;
    return cAngleNeeded;
  };

  const g0Pos = { x: -4.55, y: 4.95, z: -0.82 };
  const g0R = 1.88, g0T = 20, g0Phase = 0.0;

  const ang01 = -0.66;
  const g1R = 1.32, g1T = 14;
  const d01 = g0R + g1R + meshGap;
  const g1Pos = { x: g0Pos.x + Math.cos(ang01) * d01, y: g0Pos.y + Math.sin(ang01) * d01, z: -0.82 };
  const g1Phase = computeMeshPhase(g0Phase, g0T, g1T, ang01);

  const ang12 = -0.10;
  const g2R = 1.15, g2T = 12;
  const d12 = g1R + g2R + meshGap;
  const g2Pos = { x: g1Pos.x + Math.cos(ang12) * d12, y: g1Pos.y + Math.sin(ang12) * d12, z: -0.82 };
  const g2Phase = computeMeshPhase(g1Phase, g1T, g2T, ang12);

  const ang23 = 0.42;
  const g3R = 1.72, g3T = 18;
  const d23 = g2R + g3R + meshGap;
  const g3Pos = { x: g2Pos.x + Math.cos(ang23) * d23, y: g2Pos.y + Math.sin(ang23) * d23, z: -0.82 };
  const g3Phase = computeMeshPhase(g2Phase, g2T, g3T, ang23);

  const ang34 = 1.22;
  const g4R = 1.18, g4T = 12;
  const d34 = g3R + g4R + meshGap;
  const g4Pos = { x: g3Pos.x + Math.cos(ang34) * d34, y: g3Pos.y + Math.sin(ang34) * d34, z: -0.82 };
  const g4Phase = computeMeshPhase(g3Phase, g3T, g4T, ang34);

  // 新增 G5（左上高空天文副轮，透过透明玻璃钟盘隐约闪耀咬合！）与 G6（顶部擒纵棘轮）
  const ang05 = 0.72;
  const g5R = 1.12, g5T = 12;
  const d05 = g0R + g5R + meshGap;
  const g5Pos = { x: g0Pos.x + Math.cos(ang05) * d05, y: g0Pos.y + Math.sin(ang05) * d05, z: -0.82 };
  const g5Phase = computeMeshPhase(g0Phase, g0T, g5T, ang05);

  const ang46 = 2.15;
  const g6R = 0.92, g6T = 15;
  const d46 = g4R + g6R + meshGap;
  const g6Pos = { x: g4Pos.x + Math.cos(ang46) * d46, y: g4Pos.y + Math.sin(ang46) * d46, z: -0.82 };
  const g6Phase = computeMeshPhase(g4Phase, g4T, g6T, ang46);

  const gearConfigs = [
    { pos: g0Pos, r: g0R, teeth: g0T, dir: 1, spokes: 6, phase: g0Phase, mat: brassBrightMat },
    { pos: g1Pos, r: g1R, teeth: g1T, dir: -1, spokes: 5, phase: g1Phase, mat: brassAgedMat },
    { pos: g2Pos, r: g2R, teeth: g2T, dir: 1, spokes: 4, phase: g2Phase, mat: brassBrightMat },
    { pos: g3Pos, r: g3R, teeth: g3T, dir: -1, spokes: 6, phase: g3Phase, mat: brassBrightMat },
    { pos: g4Pos, r: g4R, teeth: g4T, dir: 1, spokes: 4, phase: g4Phase, mat: brassAgedMat },
    { pos: g5Pos, r: g5R, teeth: g5T, dir: -1, spokes: 5, phase: g5Phase, mat: goldTrimMat },
    { pos: g6Pos, r: g6R, teeth: g6T, dir: -1, spokes: 5, phase: g6Phase, mat: brassBrightMat },
  ];

  // 精雕车旋多阶传动轴共享几何（LatheGeometry 变径精钢轴 + 止推环 + 六角螺栓轴承法兰）
  const driveShaftGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.08, -1.35),
    new THREE.Vector2(0.16, -1.35),
    new THREE.Vector2(0.16, -1.02),
    new THREE.Vector2(0.24, -0.96),
    new THREE.Vector2(0.24, -0.82),
    new THREE.Vector2(0.14, -0.78),
    new THREE.Vector2(0.14, 0.45),
    new THREE.Vector2(0.21, 0.50),
    new THREE.Vector2(0.21, 0.64),
    new THREE.Vector2(0.13, 0.68),
    new THREE.Vector2(0.13, 1.18),
    new THREE.Vector2(0.07, 1.24),
  ], 14));
  driveShaftGeo.rotateX(Math.PI * 0.5);
  const flangeBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 6));
  flangeBoltGeo.rotateX(Math.PI * 0.5);
  const bearingArmGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.82, 0.18));

  const gears = gearConfigs.map((cfg) => {
    const mesh = createBrassGear(THREE, tracker, {
      radius: cfg.r,
      teeth: cfg.teeth,
      thickness: 0.24,
      spokes: cfg.spokes,
      brassMat: cfg.mat,
      darkBrassMat: bronzeMat,
      rivetMat: goldTrimMat,
    });
    mesh.position.set(cfg.pos.x, cfg.pos.y, cfg.pos.z);
    mesh.rotation.z = cfg.phase;
    towerWallGroup.add(mesh);

    // 精雕车旋传动轴 + 黄铜止推轴承法兰盘 + 6 螺栓 + 铸铁桥架撑臂
    const axle = new THREE.Mesh(driveShaftGeo, ironMat);
    axle.position.set(cfg.pos.x, cfg.pos.y, cfg.pos.z - 1.05);
    const flange = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.065, 8, 20)), bronzeMat);
    flange.position.set(cfg.pos.x, cfg.pos.y, cfg.pos.z - 1.38);
    const thrustCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.04, 8, 16)), brassBrightMat);
    thrustCollar.position.set(cfg.pos.x, cfg.pos.y, cfg.pos.z - 0.55);
    const bArm = new THREE.Mesh(bearingArmGeo, ironMat);
    bArm.position.set(cfg.pos.x, cfg.pos.y - 0.42, cfg.pos.z - 1.48);
    towerWallGroup.add(axle, flange, thrustCollar, bArm);

    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(flangeBoltGeo, goldTrimMat);
      bolt.position.set(cfg.pos.x + Math.cos(ba) * 0.32, cfg.pos.y + Math.sin(ba) * 0.32, cfg.pos.z - 1.36);
      towerWallGroup.add(bolt);
    }

    return {
      mesh,
      dir: cfg.dir,
      ratio: g0T / cfg.teeth, // 严格齿数反比角速度联动！
      phase: cfg.phase,
    };
  });

  // 擒纵锚叉（随钟摆节奏往复叩击 G6 擒纵轮！）
  const escapementAnchor = new THREE.Group();
  escapementAnchor.position.set(g6Pos.x, g6Pos.y + g6R + 0.48, g6Pos.z + 0.04);
  const anchorArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.065, 8, 18, Math.PI * 0.82)), goldTrimMat);
  anchorArc.rotation.z = Math.PI * 1.09;
  const anchorHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 12)), bronzeMat);
  anchorHub.rotation.x = Math.PI * 0.5;
  escapementAnchor.add(anchorArc, anchorHub);
  towerWallGroup.add(escapementAnchor);

  // 格林威治天文钟温补格子太阳巨型摆锤（5 杆温补格子摆杆 + LatheGeometry 双面凸透镜太阳摆锤）
  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, 5.95, -1.65);
  towerWallGroup.add(pendulumPivot);

  // 5 杆温补格子摆杆（3 钢 + 2 铜 + 3 道雕花黄铜横向锁桥板）
  const gridRodSpecs = [
    { x: 0.0, mat: ironMat, r: 0.045, len: 4.18 },
    { x: -0.11, mat: brassBrightMat, r: 0.032, len: 3.72 },
    { x: 0.11, mat: brassBrightMat, r: 0.032, len: 3.72 },
    { x: -0.21, mat: ironMat, r: 0.026, len: 3.25 },
    { x: 0.21, mat: ironMat, r: 0.026, len: 3.25 },
  ];
  gridRodSpecs.forEach((gr) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(gr.r, gr.r, gr.len, 8)), gr.mat);
    rod.position.set(gr.x, -gr.len * 0.5 - 0.14, 0);
    pendulumPivot.add(rod);
  });
  [-0.95, -2.05, -3.15].forEach((by, idx) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56 - idx * 0.04, 0.085, 0.12)), goldTrimMat);
    bar.position.y = by;
    pendulumPivot.add(bar);
  });

  // LatheGeometry 饱满凸透镜双面浮雕巨型黄铜太阳摆锤
  const bobProfile = [
    new THREE.Vector2(0.01, -0.22),
    new THREE.Vector2(0.28, -0.20),
    new THREE.Vector2(0.54, -0.13),
    new THREE.Vector2(0.72, -0.04),
    new THREE.Vector2(0.74, 0.0),
    new THREE.Vector2(0.72, 0.04),
    new THREE.Vector2(0.54, 0.13),
    new THREE.Vector2(0.28, 0.20),
    new THREE.Vector2(0.01, 0.22),
  ];
  const pendBobGeo = tracker.geo(new THREE.LatheGeometry(bobProfile, 32));
  pendBobGeo.rotateX(Math.PI * 0.5);
  const pendBob = new THREE.Mesh(pendBobGeo, brassBrightMat);
  pendBob.position.y = -4.22;
  const pendRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.74, 0.068, 10, 32)), goldTrimMat);
  pendRim.position.y = -4.22;
  const pendInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.036, 8, 24)), ironMat);
  pendInnerRing.position.set(0, -4.22, 0.18);
  pendulumPivot.add(pendBob, pendRim, pendInnerRing);

  // 12 道鎏金太阳射线芒刺环绕摆锤 + 车旋微调铜螺母尾坠
  const sunRayGeo = tracker.geo(new THREE.ConeGeometry(0.072, 0.34, 4));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ray = new THREE.Mesh(sunRayGeo, goldTrimMat);
    ray.position.set(Math.cos(a) * 0.88, -4.22 + Math.sin(a) * 0.88, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    pendulumPivot.add(ray);
  }
  const pendAdjustNut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 6)), goldTrimMat);
  pendAdjustNut.position.y = -5.06;
  const pendSpike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.44, 8)), goldTrimMat);
  pendSpike.rotation.x = Math.PI;
  pendSpike.position.y = -5.34;
  pendulumPivot.add(pendAdjustNut, pendSpike);

  // 拉钟青铜粗链与铜环手柄（自钟塔滑轮悬臂垂挂至露台 x=0, z=-2.15）
  const pulleyBracket = new THREE.Group();
  pulleyBracket.position.set(0, 5.2, -5.0);
  const armBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.24, 3.35)), ironMat);
  armBeam.position.set(0, 0, 1.4);
  const armBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.18, 2.65)), ironMat);
  armBrace.position.set(0, -0.78, 0.95);
  armBrace.rotation.x = 0.62;
  const pulleyWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.06, 8, 18)), brassBrightMat);
  pulleyWheel.rotation.y = Math.PI * 0.5;
  pulleyWheel.position.set(0, -0.15, 2.85);
  pulleyBracket.add(armBeam, armBrace, pulleyWheel);
  group.add(pulleyBracket);

  const chainPivot = new THREE.Group();
  chainPivot.position.set(0, 5.05, -2.15);
  group.add(chainPivot);

  const chainSlide = new THREE.Group();
  chainPivot.add(chainSlide);
  const linkGeo = tracker.geo(new THREE.TorusGeometry(0.085, 0.026, 7, 14));
  for (let i = 0; i < 20; i++) {
    const lk = new THREE.Mesh(linkGeo, i % 2 === 0 ? bronzeMat : brassAgedMat);
    lk.position.y = -0.18 - i * 0.175;
    lk.rotation.y = (i % 2) * Math.PI * 0.5;
    lk.scale.set(0.76, 1.25, 1.0);
    chainSlide.add(lk);
  }
  // 底端青铜拉环与红金流苏手柄
  const pullRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.042, 10, 20)), goldTrimMat);
  pullRing.position.y = -3.82;
  const tasselMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 }));
  const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.34, 8)), tasselMat);
  tassel.position.y = -4.18;
  chainSlide.add(pullRing, tassel);

  // 3 道自定义 ShaderMaterial 金色钟声波纹光环（鸣钟时自钟盘中心错峰扩散！）
  const chimeWaves = [];
  for (let i = 0; i < 3; i++) {
    const wGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
    const wMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0xffd36e) },
        uOpacity: { value: 0.0 },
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
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float ang = atan(p.y, p.x);
          float wobble = 0.018 * sin(ang * 12.0 + uTime * 9.0);
          float ring = smoothstep(0.09, 0.0, abs(r - (0.82 + wobble)));
          float inner = smoothstep(0.04, 0.0, abs(r - (0.68 - wobble * 0.7))) * 0.45;
          float alpha = (ring + inner) * uOpacity;
          gl_FragColor = vec4(uColor * 1.4, alpha);
        }
      `,
    }));
    const wMesh = new THREE.Mesh(wGeo, wMat);
    wMesh.position.set(0, 5.95, -5.25 + i * 0.14);
    wMesh.visible = false;
    group.add(wMesh);
    chimeWaves.push({ mesh: wMesh, mat: wMat, delay: i * 0.36 });
  }

  /* ==========================================================================
   * PASS 1 & 2: 左侧螺旋铁梯下口（衔接图书馆）+ 守钟日志台 + 高空风向标测风仪
   * ========================================================================== */

  // 3.1 左侧螺旋铁梯下口与哥特石亭罩（精准对应 portal library: x=-13.2, z=-0.6）
  const stairPavilion = new THREE.Group();
  stairPavilion.position.set(-13.2, 0, -2.0);
  group.add(stairPavilion);

  // 深邃螺旋楼梯井口（圆环石井沿 + 井内深影）
  const wellHoleMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x0b101d }));
  const wellHole = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.48, 28)), wellHoleMat);
  wellHole.rotation.x = -Math.PI * 0.5;
  wellHole.position.y = 0.025;
  stairPavilion.add(wellHole);

  const wellCurb = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.56, 0.16, 10, 28, Math.PI * 1.45)),
    stoneTrimMat
  );
  wellCurb.rotation.x = Math.PI * 0.5;
  wellCurb.rotation.z = Math.PI * 0.78;
  wellCurb.position.y = 0.12;
  stairPavilion.add(wellCurb);

  // 螺旋铁梯中心立柱 + 14 级螺旋铸铁扇形踏步（向井下盘旋延伸，遥应星穹图书馆！）
  const spiralPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 5.2, 12)), ironMat);
  spiralPole.position.y = -0.25;
  const poleFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), brassBrightMat);
  poleFinial.position.y = 2.48;
  stairPavilion.add(spiralPole, poleFinial);

  const treadGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.07, 0.42));
  for (let i = 0; i < 14; i++) {
    const a = 0.6 + i * 0.42;
    const tread = new THREE.Mesh(treadGeo, ironMat);
    tread.position.set(Math.cos(a) * 0.68, -0.08 - i * 0.22, Math.sin(a) * 0.68);
    tread.rotation.y = -a;
    stairPavilion.add(tread);
  }

  // 半圈弧形铸铁护栏（前方面向 z+ 敞开迎客）
  const railArc = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.56, 0.045, 8, 28, Math.PI * 1.38)),
    ironMat
  );
  railArc.rotation.x = Math.PI * 0.5;
  railArc.rotation.z = Math.PI * 0.81;
  railArc.position.y = 1.02;
  stairPavilion.add(railArc);

  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.82 + (i / 8) * Math.PI * 1.36;
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 1.02, 6)), ironMat);
    post.position.set(Math.cos(a) * 1.56, 0.51, Math.sin(a) * 1.56);
    stairPavilion.add(post);
  }

  // 哥特石亭罩（4 根纤细石柱 + 尖顶蓝灰瓦亭盖 + 暖光吊灯 + 木牌指路标）
  [[-1.65, -1.65], [1.65, -1.65], [-1.65, 1.45], [1.65, 1.45]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.17, 3.6, 8)), stoneTrimMat);
    col.position.set(px, 1.8, pz);
    col.castShadow = true;
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.32, 0.42)), stoneMainMat);
    plinth.position.set(px, 0.16, pz);
    stairPavilion.add(col, plinth);
  });

  const pavRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.slateRoof('#263d68'),
    roughness: 0.62,
    metalness: 0.16,
  }));
  const pavEave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.85, 0.24, 3.65)), stoneTrimMat);
  pavEave.position.set(0, 3.66, -0.1);
  const pavRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.85, 2.35, 4)), pavRoofMat);
  pavRoof.rotation.y = Math.PI * 0.25;
  pavRoof.position.set(0, 4.92, -0.1);
  const pavFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.15, 10, 8)), goldTrimMat);
  pavFinial.position.set(0, 6.18, -0.1);
  stairPavilion.add(pavEave, pavRoof, pavFinial);

  // 亭檐暖光铁艺小吊灯与「↓ 星穹图书馆」木制铭牌
  const pavLampGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffc66d,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  }));
  const pavLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.12, 0.34, 6)), pavLampGlowMat);
  pavLantern.position.set(0, 3.12, 1.35);
  const pavLight = new THREE.PointLight(0xffcb78, 2.2, 10, 1.6);
  pavLight.position.set(0, 2.95, 1.45);
  stairPavilion.add(pavLantern, pavLight);

  const signTex = createPlaqueTex(THREE, tracker, '↓ 星穹图书馆', 'Spiral Iron Stairs', false);
  const signBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.72, 0.68, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 }))
  );
  signBoard.position.set(0, 3.42, 1.72);
  stairPavilion.add(signBoard);

  // 3.2 钟塔维护日志石台（微交互⑤，x = -10.2, z = -2.2；交互触发点 -10.2, -1.4）
  const logDeskGroup = new THREE.Group();
  logDeskGroup.position.set(-10.2, 0, -2.35);
  logDeskGroup.rotation.y = 0.22;
  group.add(logDeskGroup);

  const deskPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.02, 0.56)), stoneMainMat);
  deskPedestal.position.y = 0.51;
  deskPedestal.castShadow = true;
  const deskSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.12, 0.76)), stoneTrimMat);
  deskSlope.position.set(0, 1.06, 0.06);
  deskSlope.rotation.x = 0.32;
  logDeskGroup.add(deskPedestal, deskSlope);

  // 摊开双页守钟维护日志（定制 CanvasTexture）
  const logTex = createKeeperLogTex(THREE, tracker);
  const logBookBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.84, 0.06, 0.56)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4c2416, roughness: 0.78 }))
  );
  logBookBase.position.set(-0.06, 1.13, 0.08);
  logBookBase.rotation.x = 0.32;
  const logPages = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.78, 0.5)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.85 }))
  );
  logPages.position.set(-0.06, 1.168, 0.092);
  logPages.rotation.x = -Math.PI * 0.5 + 0.32;
  logDeskGroup.add(logBookBase, logPages);

  // 黄铜防风小提灯与鹅毛墨水瓶
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 8)), ironMat);
  inkwell.position.set(0.42, 1.15, -0.02);
  const quill = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.035, 0.34, 5)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 }))
  );
  quill.position.set(0.45, 1.32, -0.02);
  quill.rotation.z = -0.35;
  logDeskGroup.add(inkwell, quill);

  // 3.3 高空黄铜风向标与三杯测风仪（微交互④，x = -6.2, z = -2.2；交互触发点 -6.2, -0.8）
  const vaneGroup = new THREE.Group();
  vaneGroup.position.set(-6.2, 0, -2.2);
  group.add(vaneGroup);

  const vaneBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.58, 0.86, 8)), stoneMainMat);
  vaneBase.position.y = 0.43;
  vaneBase.castShadow = true;
  const vaneCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.36, 0.24, 8)), bronzeMat);
  vaneCollar.position.y = 0.96;
  const vanePole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.075, 2.75, 10)), ironMat);
  vanePole.position.y = 2.28;
  vaneGroup.add(vaneBase, vaneCollar, vanePole);

  // 东南西北方位十字黄铜臂
  const crossArmA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 8)), brassAgedMat);
  crossArmA.rotation.z = Math.PI * 0.5;
  crossArmA.position.y = 2.86;
  const crossArmB = crossArmA.clone();
  crossArmB.rotation.set(Math.PI * 0.5, 0, 0);
  vaneGroup.add(crossArmA, crossArmB);
  [[0.66, 0], [-0.66, 0], [0, 0.66], [0, -0.66]].forEach(([ox, oz]) => {
    const tipBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), goldTrimMat);
    tipBall.position.set(ox, 2.86, oz);
    vaneGroup.add(tipBall);
  });

  // 旋转风向标本体（精细黄铜箭头 + 羽毛尾翼 + 展翅雄鹰饰雕）
  const vaneArrowPivot = new THREE.Group();
  vaneArrowPivot.position.y = 3.55;
  vaneGroup.add(vaneArrowPivot);

  const arrowShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 1.65, 8)), goldTrimMat);
  arrowShaft.rotation.z = Math.PI * 0.5;
  const arrowHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.38, 4)), goldTrimMat);
  arrowHead.rotation.z = -Math.PI * 0.5;
  arrowHead.position.x = 0.92;
  const arrowTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.28, 0.035)), brassBrightMat);
  arrowTail.position.x = -0.68;
  // 雄鹰展翅小雕像立于箭杆中央
  const eagleBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 8)), goldTrimMat);
  eagleBody.scale.set(1.3, 0.9, 0.8);
  eagleBody.position.set(0.05, 0.16, 0);
  const eagleWingL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.04, 0.42)), brassBrightMat);
  eagleWingL.position.set(0.02, 0.26, 0.22);
  eagleWingL.rotation.x = 0.48;
  const eagleWingR = eagleWingL.clone();
  eagleWingR.position.z = -0.22;
  eagleWingR.rotation.x = -0.48;
  vaneArrowPivot.add(arrowShaft, arrowHead, arrowTail, eagleBody, eagleWingL, eagleWingR);

  // 侧臂三杯风速旋转仪（实时按风速旋转！）
  const anemoBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.75, 0.055, 0.055)), ironMat);
  anemoBracket.position.set(0.38, 2.38, 0);
  const anemoSpinPivot = new THREE.Group();
  anemoSpinPivot.position.set(0.74, 2.66, 0);
  const anemoShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8)), brassAgedMat);
  anemoShaft.position.y = -0.14;
  anemoSpinPivot.add(anemoShaft);

  const cupGeo = tracker.geo(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6)), brassBrightMat);
    arm.rotation.z = Math.PI * 0.5;
    arm.rotation.y = -a;
    arm.position.set(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18);
    const cup = new THREE.Mesh(cupGeo, goldTrimMat);
    cup.position.set(Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38);
    cup.rotation.z = Math.PI * 0.5;
    cup.rotation.y = -a + Math.PI * 0.5;
    anemoSpinPivot.add(arm, cup);
  }
  vaneGroup.add(anemoBracket, anemoSpinPivot);

  // 气压刻度小仪表盘
  const dialFace = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.21, 20)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.35 }))
  );
  dialFace.position.set(0, 1.56, 0.12);
  const dialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.03, 8, 20)), brassBrightMat);
  dialRim.position.set(0, 1.56, 0.12);
  vaneGroup.add(dialFace, dialRim);

  // 调试风向标时激起的掠过露台螺旋风丝粒子带（ShaderMaterial 动态涡旋风丝）
  const windRibbonCount = 6;
  const windRibbons = [];
  for (let i = 0; i < windRibbonCount; i++) {
    const pts = [];
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const x = -11 + t * 22;
      const y = 1.2 + i * 0.48 + Math.sin(t * Math.PI * 3.0 + i) * 0.42;
      const z = -1.6 + Math.cos(t * Math.PI * 2.4 + i * 1.1) * 1.35;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = tracker.geo(new THREE.TubeGeometry(curve, 36, 0.036, 6, false));
    const tubeMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(0xdbeafe) },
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
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float head = fract(uTime * 0.72);
          float streak = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
          float pulse = 0.5 + 0.5 * sin(vUv.x * 18.0 - uTime * 9.0);
          float wave = smoothstep(0.32, 0.0, abs(vUv.x - head));
          float alpha = streak * (0.35 * pulse + 0.85 * wave) * uOpacity;
          gl_FragColor = vec4(uColor * 1.35, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(tubeGeo, tubeMat);
    mesh.visible = false;
    group.add(mesh);
    windRibbons.push({ mesh, mat: tubeMat, phase: i * 0.55 });
  }

  /* ==========================================================================
   * PASS 2: 中右观风扶栏全景导览牌 + 右侧暖阳石阶与萌萌「钟塔橘猫」
   * ========================================================================== */

  // 4.1 中右观风扶栏处：全景铜制方位铭牌与小型黄铜单筒观景镜（x = 3.8, z = 3.05；交互点 3.8, 1.6）
  const overlookGroup = new THREE.Group();
  overlookGroup.position.set(3.8, 0, 3.02);
  group.add(overlookGroup);

  const plaquePed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.16, 0.82, 8)), stoneMainMat);
  plaquePed.position.set(-0.55, 0.41, 0);
  const plaqueTex = createPlaqueTex(THREE, tracker, '圣阿斯拉全景方位', 'Spire Sea · 118m', true);
  const plaquePlate = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.86, 0.42, 0.06)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.36, metalness: 0.55 }))
  );
  plaquePlate.position.set(-0.55, 0.86, 0);
  plaquePlate.rotation.x = -0.58;
  overlookGroup.add(plaquePed, plaquePlate);

  // 小巧优雅的观景单筒望远镜（面向远方学院尖顶，绝不挡视线！）
  const scopeStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.09, 0.92, 8)), ironMat);
  scopeStand.position.set(0.45, 0.46, 0);
  const scopeTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.055, 0.68, 12)), brassBrightMat);
  scopeTube.position.set(0.45, 0.98, 0);
  scopeTube.rotation.set(Math.PI * 0.5 + 0.12, 0.18, 0);
  overlookGroup.add(scopeStand, scopeTube);

  // 4.2 右侧避风暖阳石阶、苏格兰格纹旧羊毛毯、缺口瓷碗、小鱼干袋与 3D「钟塔橘猫」（x = 9.2, z = -1.6）
  const catCorner = new THREE.Group();
  catCorner.position.set(9.2, 0, -1.75);
  group.add(catCorner);

  // 两级避风暖阳石阶 + 背风小石矮墙
  const stepBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 0.24, 2.2)), stoneMainMat);
  stepBot.position.set(0, 0.12, 0.2);
  stepBot.receiveShadow = true;
  const stepTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.6, 0.24, 1.45)), stoneTrimMat);
  stepTop.position.set(0.15, 0.36, -0.15);
  stepTop.receiveShadow = true;
  const windWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.6, 1.55, 0.46)), stoneMainMat);
  windWall.position.set(0.2, 0.78, -1.12);
  windWall.castShadow = true;
  catCorner.add(stepBot, stepTop, windWall);

  // 苏格兰格纹旧羊毛毯（温柔垂落在石阶上）
  const blanketTex = createPlaidBlanketTex(THREE, tracker);
  const blanketMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: blanketTex,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const blanketTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.045, 1.18)), blanketMat);
  blanketTop.position.set(0.05, 0.50, -0.10);
  blanketTop.rotation.y = 0.08;
  blanketTop.receiveShadow = true;
  const blanketDrape = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.26, 0.045)), blanketMat);
  blanketDrape.position.set(0.02, 0.37, 0.50);
  blanketDrape.rotation.x = -0.16;
  blanketDrape.rotation.y = 0.08;
  catCorner.add(blanketTop, blanketDrape);

  // 缺口雪瓷小猫碗 + 几条银白小鱼干
  const bowlMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.18,
    clearcoat: 0.9,
  }));
  const bowl = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.22, 0.17, 0.12, 16, 1, false)),
    bowlMat
  );
  bowl.position.set(-1.05, 0.30, 0.78);
  const bowlWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.18, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.08, metalness: 0.2 }))
  );
  bowlWater.rotation.x = -Math.PI * 0.5;
  bowlWater.position.set(-1.05, 0.365, 0.78);
  catCorner.add(bowl, bowlWater);

  // 小鱼干牛皮纸袋 + 散落的三条银亮小鱼干
  const bagTex = createFishBagTex(THREE, tracker);
  const fishBag = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, 0.36, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: bagTex, roughness: 0.88 }))
  );
  fishBag.position.set(-1.42, 0.42, 0.48);
  fishBag.rotation.y = 0.38;
  catCorner.add(fishBag);

  const driedFishMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.38, metalness: 0.42 }));
  const fishGeo = tracker.geo(new THREE.CapsuleGeometry(0.024, 0.12, 4, 8));
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(fishGeo, driedFishMat);
    f.rotation.z = Math.PI * 0.5;
    f.rotation.y = 0.4 + i * 0.85;
    f.position.set(-1.02 + (i - 1) * 0.06, 0.378, 0.76 + (i % 2) * 0.04);
    catCorner.add(f);
  }

  // 一盆微风轻晃的陶土猫薄荷小盆栽
  const potMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.18, 0.13, 0.24, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb4532a, roughness: 0.85 }))
  );
  potMesh.position.set(1.32, 0.60, -0.35);
  const mintLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.72 }));
  const mintCrown = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.22, 0)), mintLeafMat);
  mintCrown.position.set(1.32, 0.82, -0.35);
  catCorner.add(potMesh, mintCrown);

  // 精细多部件 3D「钟塔橘猫」落座在温暖格纹毛毯中央！
  const orangeCat = createClocktowerOrangeCat(THREE, tracker);
  orangeCat.root.position.set(0.05, 0.53, -0.05);
  orangeCat.root.scale.setScalar(1.22);
  orangeCat.root.rotation.y = 0.35; // 微微侧头面向露台中央与玩家
  catCorner.add(orangeCat.root);

  // 投喂橘猫爆发的 14 颗立体粉红与暖金 3D 爱心 + 星光粒子
  const heartGeo = createHeartGeometry(THREE, tracker);
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const catParticles = [];
  for (let i = 0; i < 14; i++) {
    const isHeart = i < 10;
    const colHex = i % 3 === 0 ? 0xff7eb6 : i % 3 === 1 ? 0xffd166 : 0xff9ec4;
    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: colHex,
      transparent: true,
      opacity: 0,
    }));
    const pMesh = new THREE.Mesh(isHeart ? heartGeo : starGeo, pMat);
    pMesh.visible = false;
    group.add(pMesh);
    catParticles.push({
      mesh: pMesh,
      mat: pMat,
      age: 99,
      life: 1.8,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      baseScale: isHeart ? (0.62 + (i % 4) * 0.14) : 0.75,
    });
  }

  /* ==========================================================================
   * PASS 2: 迎风摇曳的铸铁街灯 × 2 & 角柱石灯笼 × 2 & 长椅
   * ========================================================================== */

  const lamps = [];
  const lampL = H.createWroughtIronLamp(tracker, { height: 4.15, doubleHead: true, color: 0xffce73, withLight: true });
  lampL.group.position.set(-8.6, 0, -3.55);
  group.add(lampL.group);
  lamps.push(lampL);

  const lampR = H.createWroughtIronLamp(tracker, { height: 4.15, doubleHead: true, color: 0xffc86b, withLight: true });
  lampR.group.position.set(12.2, 0, -3.45);
  group.add(lampR.group);
  lamps.push(lampR);

  const lanterns = [];
  [[-15.6, 2.75], [15.5, 2.75]].forEach(([lx, lz]) => {
    const lan = H.createStoneLantern(tracker, { height: 1.58, color: 0xffd27a, withLight: false });
    lan.group.position.set(lx, 0, lz);
    group.add(lan.group);
    lanterns.push(lan);
  });

  // 露台东侧避风处的一张观景木长椅
  const bench = H.createWoodenBench(tracker, { scale: 1.05 });
  bench.position.set(13.6, 0, -0.35);
  bench.rotation.y = -0.38;
  group.add(bench);

  /* ==========================================================================
   * PASS 2 & 3: 盘旋的塔顶白鸽群（8 只双翼独立扇动 + 惊飞飘落白羽粒子）
   * ========================================================================== */

  const pigeonBodyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }));
  const pigeonTipMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.62 }));
  const pigeonBeakMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));

  const pigeons = [];
  for (let i = 0; i < 8; i++) {
    const p = createPigeon(THREE, tracker, pigeonBodyMat, pigeonTipMat, pigeonBeakMat);
    const orbitR = 6.2 + (i % 4) * 2.1;
    const baseY = 7.4 + (i % 3) * 1.9 + (i * 0.28);
    const phase = (i / 8) * Math.PI * 2;
    p.group.scale.setScalar(0.85 + (i % 3) * 0.14);
    group.add(p.group);
    pigeons.push({
      ...p,
      orbitR,
      baseY,
      phase,
      speed: 0.34 + (i % 3) * 0.09,
      centerX: (i % 2 === 0 ? -1.4 : 1.8),
      centerZ: -7.2 - (i % 3) * 1.8,
      // 惊飞状态变量
      scatterX: 0,
      scatterY: 0,
      scatterZ: 0,
      svx: 0,
      svy: 0,
      svz: 0,
    });
  }

  // 惊飞时洒下的 16 片飘落雪白羽毛
  const featherGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.09));
  const feathers = [];
  for (let i = 0; i < 16; i++) {
    const fMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    }));
    const fm = new THREE.Mesh(featherGeo, fMat);
    fm.visible = false;
    group.add(fm);
    feathers.push({ mesh: fm, mat: fMat, age: 99, life: 4.5, vx: 0, vy: 0, vz: 0, phase: i * 0.9 });
  }

  /* ==========================================================================
   * PASS 2 & 3: 壮阔高空远景 — 16 座圣阿斯拉哥特学院尖顶海 + 三层流光云海
   * ========================================================================== */

  const skylineGroup = new THREE.Group();
  group.add(skylineGroup);

  const roofBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.slateRoof('#1f355e'),
    roughness: 0.64,
    metalness: 0.18,
  }));
  const roofVioletMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.slateRoof('#322952'),
    roughness: 0.66,
    metalness: 0.18,
  }));
  const distantStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa9c4,
    map: ashlarWarmTex,
    roughness: 0.82,
  }));
  const distantWinTex = worldTex.windowPanes(true);
  const distantWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: distantWinTex,
    emissiveMap: distantWinTex,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 1.0,
    roughness: 0.25,
  }));

  // 16 座高低错落的精雕哥特尖塔、钟楼与肋拱穹顶（LatheGeometry 凹弧尖顶与八角灯笼冠，彻底告别 6 边圆锥！）
  const spireSpecs = [
    { x: -34, y: -11.5, z: -26, w: 3.4, h: 10.5, sh: 6.4, style: 'spire' },
    { x: -27, y: -10.8, z: -20, w: 2.8, h: 9.8, sh: 5.8, style: 'spire' },
    { x: -21, y: -12.0, z: -34, w: 4.6, h: 11.2, sh: 5.2, style: 'hall' },
    { x: -16.5, y: -10.2, z: -18, w: 2.6, h: 9.2, sh: 5.6, style: 'spire' },
    { x: -12, y: -12.6, z: -42, w: 3.8, h: 12.8, sh: 7.4, style: 'spire' },
    { x: -6.5, y: -11.8, z: -28, w: 4.2, h: 10.2, sh: 4.5, style: 'dome' },
    { x: -1.5, y: -12.8, z: -44, w: 3.2, h: 12.2, sh: 6.8, style: 'spire' },
    { x: 5.5, y: -11.4, z: -30, w: 3.6, h: 10.8, sh: 6.2, style: 'spire' },
    { x: 11.5, y: -10.6, z: -20, w: 3.1, h: 9.8, sh: 5.4, style: 'spire' },
    { x: 16.5, y: -11.6, z: -35, w: 5.2, h: 11.0, sh: 4.8, style: 'hall' },
    { x: 21.5, y: -9.8, z: -17, w: 2.7, h: 9.4, sh: 5.9, style: 'spire' },
    { x: 26.5, y: -11.5, z: -29, w: 3.8, h: 11.4, sh: 6.6, style: 'spire' },
    { x: 32.5, y: -10.8, z: -23, w: 3.3, h: 10.2, sh: 5.6, style: 'dome' },
    { x: 38.5, y: -12.0, z: -36, w: 4.0, h: 11.8, sh: 6.8, style: 'spire' },
    { x: -24, y: -11.2, z: -14.5, w: 2.4, h: 8.6, sh: 4.8, style: 'spire' },
    { x: 18.2, y: -11.0, z: -14.2, w: 2.5, h: 8.8, sh: 5.1, style: 'spire' },
  ];

  // 共享 LatheGeometry 优雅凹弧哥特尖塔帽（12 面精细轮廓，彻底告别 6 边圆锥）
  const gothicSpireLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.72, 0.0),
    new THREE.Vector2(0.56, 0.14),
    new THREE.Vector2(0.40, 0.36),
    new THREE.Vector2(0.24, 0.64),
    new THREE.Vector2(0.10, 0.88),
    new THREE.Vector2(0.015, 1.0),
  ], 12));
  const lanternDomeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.62, 0.24),
    new THREE.Vector2(0.50, 0.56),
    new THREE.Vector2(0.26, 0.84),
    new THREE.Vector2(0.14, 0.96),
    new THREE.Vector2(0.015, 1.18),
  ], 16));

  const distantSparkles = [];
  spireSpecs.forEach((sp, idx) => {
    const bld = new THREE.Group();
    bld.position.set(sp.x, sp.y, sp.z);
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, sp.h, sp.w * 0.92)), distantStoneMat);
    body.position.y = sp.h * 0.5;
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w * 1.12, 0.36, sp.w * 1.04)), stoneTrimMat);
    cornice.position.y = sp.h - 0.12;
    bld.add(body, cornice);

    const rMat = idx % 2 === 0 ? roofBlueMat : roofVioletMat;
    if (sp.style === 'dome') {
      const dome = new THREE.Mesh(lanternDomeGeo, rMat);
      dome.scale.set(sp.w * 0.96, sp.w * 0.92, sp.w * 0.96);
      dome.position.y = sp.h;
      const tip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.09, 2.0, 8)), goldTrimMat);
      tip.position.y = sp.h + sp.w * 0.96 + 0.9;
      bld.add(dome, tip);
    } else if (sp.style === 'hall') {
      const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(sp.w * 0.74, sp.sh, 4)), rMat);
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(1.2, 1, 0.85);
      roof.position.y = sp.h + sp.sh * 0.5;
      const ridgeCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.26, 0)), goldTrimMat);
      ridgeCrest.position.y = sp.h + sp.sh + 0.22;
      bld.add(roof, ridgeCrest);
    } else {
      // 八角钟室灯笼颈 + 12 面凹弧哥特尖顶 + 鎏金避雷星针
      const belfryNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(sp.w * 0.38, sp.w * 0.44, sp.h * 0.22, 8)), stoneTrimMat);
      belfryNeck.position.y = sp.h + sp.h * 0.11;
      const spire = new THREE.Mesh(gothicSpireLatheGeo, rMat);
      spire.scale.set(sp.w * 0.86, sp.sh, sp.w * 0.86);
      spire.position.y = sp.h + sp.h * 0.20;
      const finial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 1.35, 8)), goldTrimMat);
      finial.position.y = sp.h + sp.h * 0.20 + sp.sh + 0.55;
      bld.add(belfryNeck, spire, finial);
    }

    // 远景建筑暖窗格
    const winW = Math.min(1.3, sp.w * 0.42);
    const winH = Math.min(2.4, sp.h * 0.34);
    const win = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(winW, winH)), distantWinMat);
    win.position.set(0, sp.h * 0.68, sp.w * 0.47);
    bld.add(win);

    // 俯瞰全景微交互时泛起的温柔星芒精灵
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.(),
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const star = new THREE.Sprite(spMat);
    star.position.set(sp.x, sp.y + sp.h + (sp.style === 'dome' ? 2.2 : sp.sh * 0.7), sp.z + 1.2);
    star.scale.set(2.4, 2.4, 1);
    skylineGroup.add(bld, star);
    distantSparkles.push({ sprite: star, mat: spMat, phase: idx * 0.73 });
  });

  // 远景 2 层高细分程序化分形起伏雪峰山脉（彻底告别 6 边圆锥，且优雅兼容 layers/clocktower/far.js 切换！）
  const fractalMountains = [];
  const nearRidge = createFractalMountainRange(THREE, tracker, {
    width: 176,
    height: 28,
    segsX: 96,
    segsY: 18,
    seed: 2.35,
    baseCol: 0x425178,
    snowCol: 0xf4ece2,
    ridgeAmp: 12.5,
  });
  nearRidge.mesh.position.set(0, -4.5, -48.0);
  group.add(nearRidge.mesh);
  fractalMountains.push({ mat: nearRidge.mat, depth: 0 });

  const farSnowPeaks = createFractalMountainRange(THREE, tracker, {
    width: 224,
    height: 40,
    segsX: 112,
    segsY: 22,
    seed: 5.72,
    baseCol: 0x5c6e98,
    snowCol: 0xfff6ee,
    ridgeAmp: 17.5,
  });
  farSnowPeaks.mesh.position.set(-4.0, 2.5, -66.0);
  group.add(farSnowPeaks.mesh);
  fractalMountains.push({ mat: farSnowPeaks.mat, depth: 1 });

  // 三层半透明柔光漂浮云海精灵团（含左右砖柱外侧高密度延展云海与黄昏霞光背景幕，彻底消除柱外纯黑死区！）
  const wingHorizonSkyMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTopCol: { value: new THREE.Color(0x4b3d72) },
      uMidCol: { value: new THREE.Color(0xd9736b) },
      uLowCol: { value: new THREE.Color(0xffbe7d) },
      uTime: { value: 0 },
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
      uniform vec3 uLowCol;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uLowCol, uMidCol, smoothstep(0.05, 0.52, vUv.y));
        col = mix(col, uTopCol, smoothstep(0.48, 0.96, vUv.y));
        float cloudBand = 0.5 + 0.5 * sin(vUv.x * 9.0 + uTime * 0.14 + sin(vUv.y * 7.0) * 1.4);
        col += vec3(1.0, 0.82, 0.62) * cloudBand * 0.14 * (1.0 - vUv.y * 0.6);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x)
                   * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        gl_FragColor = vec4(col, edge * 0.82);
      }
    `,
  }));
  [-24.5, 24.5].forEach((wx) => {
    const skyWing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34, 24)), wingHorizonSkyMat);
    skyWing.position.set(wx, 4.2, -26.5);
    skyWing.rotation.y = wx < 0 ? 0.18 : -0.18;
    group.add(skyWing);
  });

  const cloudTex = createCloudPuffTex(THREE, tracker);
  const cloudSprites = [];
  for (let i = 0; i < 58; i++) {
    const layer = i % 3; // 0: 近下层, 1: 中层, 2: 远天际层
    const isWingExtra = i >= 38;
    const cMat = tracker.mat(new THREE.SpriteMaterial({
      map: cloudTex,
      color: 0xffd5b8,
      transparent: true,
      opacity: layer === 0 ? 0.52 : layer === 1 ? 0.42 : 0.34,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(cMat);
    const baseX = isWingExtra
      ? ((i % 2 === 0 ? -1 : 1) * (15.5 + ((i * 3.7) % 24)))
      : (-46 + ((i * 7.3) % 92));
    const baseY = isWingExtra
      ? (-2.4 + (i % 6) * 1.85)
      : (layer === 0 ? (-5.2 + (i % 5) * 0.9) : layer === 1 ? (-1.8 + (i % 5) * 1.1) : (1.2 + (i % 4) * 1.15));
    const baseZ = isWingExtra
      ? (-10.5 - (i % 5) * 3.2)
      : (layer === 0 ? (-11.5 - (i % 4) * 1.8) : layer === 1 ? (-21.0 - (i % 5) * 2.4) : (-33.0 - (i % 4) * 2.8));
    const sx = (layer === 0 ? 11.5 : layer === 1 ? 15.5 : 21.0) + (i % 3) * 2.8;
    const sy = sx * (0.44 + (i % 2) * 0.07);
    sp.position.set(baseX, baseY, baseZ);
    sp.scale.set(sx, sy, 1);
    group.add(sp);
    cloudSprites.push({
      sprite: sp,
      mat: cMat,
      baseX,
      baseY,
      baseOp: cMat.opacity,
      speed: (layer === 0 ? 0.82 : layer === 1 ? 0.52 : 0.30) + (i % 4) * 0.08,
      bobPhase: i * 1.17,
      layer,
    });
  }

  /* ==========================================================================
   * PASS 3: 高空风中金色光尘 ShaderMaterial 粒子层（营造极致的 HD-2D 空气感）
   * ========================================================================== */

  const moteCount = 96;
  const motePos = new Float32Array(moteCount * 3);
  const moteSeed = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 32;
    motePos[i * 3 + 1] = 0.4 + Math.random() * 9.2;
    motePos[i * 3 + 2] = -6.0 + Math.random() * 9.4;
    moteSeed[i] = Math.random() * 6.283;
  }
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeed, 1));
  const moteMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.3 },
      uColor: { value: new THREE.Color(0xffe19c) },
      uOpacity: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uWind;
      varying float vTwinkle;
      void main() {
        vec3 p = position;
        p.x = mod(p.x + uTime * (0.45 + uWind * 1.65) + 16.0, 32.0) - 16.0;
        p.y += sin(uTime * 1.15 + aSeed) * 0.42;
        p.z += cos(uTime * 0.85 + aSeed * 1.7) * 0.28;
        vTwinkle = 0.45 + 0.55 * sin(uTime * 2.8 + aSeed * 3.1);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(24.0 / -mv.z, 2.0, 9.0) * (0.7 + 0.5 * vTwinkle);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.06, d);
        gl_FragColor = vec4(uColor, soft * vTwinkle * uOpacity);
      }
    `,
  }));
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  group.add(dustMotes);

  /* ==========================================================================
   * 传送门与出生点（严格调用 H.buildPortalsFromMeta）
   * ========================================================================== */

  const positionOverrides = {
    library: { x: -13.2, z: -0.6, spawnX: -10.8, spawnZ: 0.45, radius: 2.25, color: 0x60a5fa },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  // 默认出生点：观风台中央偏前，首帧尽收 7.6m 巨型钟盘、5 咬合齿轮、右侧橘猫与漫天云海！
  spawns.default = [0.0, 1.25];

  /* ==========================================================================
   * PASS 4: 5 大微交互 & 2 项惊艳创意亮点状态机（全配 H.createFloorMarker）
   * ========================================================================== */

  const interMarkers = [];
  function addInterMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interMarkers.push(mk);
  }

  // 实时互动状态变量
  let gearSpeedBoost = 1.0;       // 鸣钟时飙升至 6.0 倍再缓缓回落
  let gearAngleAccum = 0.0;       // 齿轮平滑积分角度，防止变速时跳帧！
  let bellChimeTimer = 0.0;       // 鸣钟特效持续计时
  let bellRingCount = 0;          // 鸣钟次数统计
  let chainPullOffset = 0.0;      // 铜链下拉弹簧位移
  let chainPullVel = 0.0;         // 铜链弹簧速度
  let pigeonStartleTimer = 0.0;   // 白鸽惊飞持续计时

  let catJoyTimer = 0.0;          // 投喂橘猫欢庆计时
  let catFeedCount = 0;           // 投喂次数（触发递增温馨台词）
  let scenicPulseTimer = 0.0;     // 俯瞰全景远景星芒脉冲计时
  let vaneCalibTimer = 0.0;       // 调试风向标加速旋转 + 螺旋风丝计时
  let vaneTargetYaw = 0.45;       // 风向标校准目标角度
  let vaneCurrentYaw = 0.45;
  let logPageIndex = 0;           // 维护日志翻阅页码
  let lastEnvSnapshot = { timeOfDay: 'dusk', windStrength: 0.25, weather: 'clear' };

  // 异步回响音效定时器管理（切换场景 dispose 时全部清空，零残留）
  let isDisposed = false;
  const pendingTimers = new Set();
  function scheduleDelayed(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      if (isDisposed) return;
      try { fn(); } catch (_) {}
    }, ms);
    pendingTimers.add(id);
  }

  /** 触发白鸽受惊四散 + 洒下飘飘雪白羽毛 */
  function startlePigeons() {
    pigeonStartleTimer = 7.2;
    pigeons.forEach((p, idx) => {
      const a = (idx / pigeons.length) * Math.PI * 2 + 0.35;
      p.svx = Math.cos(a) * (4.6 + (idx % 3) * 1.3);
      p.svy = 3.2 + (idx % 4) * 0.9;
      p.svz = Math.sin(a) * 3.8 - 2.2;
    });
    feathers.forEach((f, idx) => {
      f.age = 0;
      f.life = 3.6 + (idx % 4) * 0.65;
      f.mesh.position.set(
        (Math.random() - 0.5) * 9.0,
        6.5 + Math.random() * 4.5,
        -6.5 + Math.random() * 3.5
      );
      f.vx = (Math.random() - 0.5) * 1.4;
      f.vy = -0.75 - Math.random() * 0.55;
      f.vz = 0.45 + Math.random() * 0.95;
      f.mesh.visible = true;
    });
  }

  /** 触发橘猫开心头顶升腾 14 颗立体粉金爱心与星光粒子 */
  function burstCatHearts() {
    catParticles.forEach((p, i) => {
      p.age = -i * 0.09; // 错峰接连升腾，呈现泉涌般的幸福感！
      p.life = 2.0 + (i % 3) * 0.35;
      const a = (i / catParticles.length) * Math.PI * 2;
      p.vx = Math.cos(a) * (0.45 + (i % 3) * 0.22);
      p.vy = 1.45 + (i % 4) * 0.26;
      p.vz = Math.sin(a) * 0.38;
      p.spin = (i % 2 === 0 ? 1 : -1) * (2.2 + (i % 3) * 0.9);
      p.mesh.position.set(9.25, 1.35, -1.80);
      p.mesh.visible = false;
    });
  }

  // 放置 5 个微交互地标光环
  addInterMarker(0.0, -1.2, 0xf59e0b);   // ① 鸣钟铜链
  addInterMarker(8.6, -0.6, 0xf472b6);   // ② 投喂橘猫
  addInterMarker(3.8, 1.6, 0x38bdf8);    // ③ 扶栏俯瞰全景
  addInterMarker(-6.2, -0.8, 0xfacc15);  // ④ 调试风向标
  addInterMarker(-10.2, -1.4, 0xa78bfa); // ⑤ 守钟维护日志

  const interactables = [
    // 创意亮点①：巨型黄铜钟表齿轮 · 手动鸣钟
    {
      id: 'bell_chain',
      label: '青铜鸣钟链条',
      prompt: '按 [E] 拉动青铜鸣钟链 · 敲响圣阿斯拉大钟',
      x: 0.0,
      z: -1.2,
      radius: 2.2,
      onInteract(actCtx) {
        bellRingCount++;
        gearSpeedBoost = 6.2;
        bellChimeTimer = 5.4;
        chainPullOffset = -0.88;
        chainPullVel = -1.6;
        startlePigeons();

        actCtx.playSfx('bell');
        scheduleDelayed(() => actCtx.playSfx('bell'), 480);
        actCtx.triggerAtmospherePulse({ color: 0xffc857, intensity: 7.2, x: 0, y: 5.95, z: -3.2 });

        const bellLines = [
          '当——！厚重青铜链骤然绷紧，五组黄铜巨轮轰然提速咬合，漫天白鸽振翅冲向云海！',
          '当——！琥珀巨型钟盘迸出耀眼金芒，悠长钟声滚过百米高空，响彻圣阿斯拉每一座尖顶。',
          '当——！巨型黄铜钟摆共振生鸣，连角落打盹的橘猫也好奇地支起了耳朵！',
        ];
        actCtx.notify(bellLines[(bellRingCount - 1) % bellLines.length], 4200);
      },
    },
    // 创意亮点②：投喂钟塔橘猫（致敬原著《钟塔野猫》）
    {
      id: 'feed_cat',
      label: '钟塔橘猫',
      prompt: '按 [E] 递上小鱼干 · 投喂钟塔橘猫',
      x: 8.6,
      z: -0.6,
      radius: 2.25,
      onInteract(actCtx) {
        catFeedCount++;
        catJoyTimer = 5.6;
        burstCatHearts();

        actCtx.playSfx('cat');
        scheduleDelayed(() => actCtx.playSfx('chime'), 220);
        actCtx.triggerAtmospherePulse({ color: 0xffa6c9, intensity: 4.2, x: 9.2, y: 2.2, z: -1.6 });

        if (catFeedCount === 1) {
          actCtx.notify(
            '「咪呜～♪」胖橘猫闻到小鱼干香，开心跃起蹭了蹭你的裙角，发出滚雷般的温暖呼噜声！【隐藏印象 · 钟塔野猫】',
            4800
          );
        } else if (catFeedCount === 2) {
          actCtx.notify(
            '橘猫翘着条纹尾巴原地雀跃了两圈，舔完小鱼干还慷慨地分了你半块晒暖的格纹毛毯。',
            4400
          );
        } else {
          actCtx.notify(
            `「呼噜呼噜～」这只常驻百米高空的圣阿斯拉橘猫早已记住你的脚步声（今日已投喂 ${catFeedCount} 条小鱼干）。`,
            4400
          );
        }
      },
    },
    // 微交互③：观风台扶栏俯瞰全景
    {
      id: 'scenic_rail',
      label: '观风台扶栏',
      prompt: '按 [E] 扶栏远眺 · 俯瞰圣阿斯拉尖顶海与云海',
      x: 3.8,
      z: 1.6,
      radius: 2.2,
      onInteract(actCtx) {
        scenicPulseTimer = 4.6;
        actCtx.playSfx('wind');
        scheduleDelayed(() => actCtx.playSfx('chime'), 260);
        actCtx.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.0, x: 3.8, y: 3.5, z: -4.0 });

        const tod = lastEnvSnapshot.timeOfDay;
        if (tod === 'dawn') {
          actCtx.notify(
            '晨风清冽，白金云海在百米脚下徐徐铺开，圣阿斯拉十六座青瓦尖顶于朝露晨光中熠熠生辉。',
            4500
          );
        } else if (tod === 'night') {
          actCtx.notify(
            '星野低垂，月影银蓝洒满流动云海，下方学院宿舍、礼堂与星穹图书馆的万点暖窗宛若坠落人间的银河。',
            4600
          );
        } else {
          actCtx.notify(
            '晚霞将漫天云海染作蜜糖橙粉与玫瑰暮紫，整座圣阿斯拉魔法大学都在黄昏钟影下静静呼吸。',
            4500
          );
        }
      },
    },
    // 微交互④：调试高空黄铜风向标与测风仪
    {
      id: 'wind_vane',
      label: '高空黄铜风向标',
      prompt: '按 [E] 校准黄铜风向标 · 观测高空云层风速',
      x: -6.2,
      z: -0.8,
      radius: 2.15,
      onInteract(actCtx) {
        vaneCalibTimer = 4.8;
        vaneTargetYaw += Math.PI * 2.35;
        actCtx.playSfx('wind');
        actCtx.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 3.6, x: -6.2, y: 3.2, z: -1.8 });

        const knots = Math.round(9 + (lastEnvSnapshot.windStrength || 0.25) * 28);
        const dirs = ['西北高空流', '正西暮风', '西南暖湿气流', '北境霜风'];
        const dirName = dirs[Math.floor((Math.abs(vaneTargetYaw) * 1.7) % dirs.length)];
        actCtx.notify(
          `黄铜雄鹰箭标呼啸回旋，三杯测风仪飞速急转——当前百米高空风速 ${knots} 节（${dirName}），一缕清风螺旋掠过观风台！`,
          4500
        );
      },
    },
    // 额外微交互⑤：钟塔维护日志石台
    {
      id: 'keeper_log',
      label: '守钟维护日志',
      prompt: '按 [E] 翻阅历代守钟学长的维护日志',
      x: -10.2,
      z: -1.4,
      radius: 2.1,
      onInteract(actCtx) {
        actCtx.playSfx('paper');
        const entries = [
          '《守钟日志 · 霜月十四日》：「今日为 20 齿主轮补涂鲸脂，14 齿中继轮严丝合缝。PS：右阶那只橘猫又把我的羽毛笔叼去当逗猫棒了。」',
          '《守钟日志 · 花月三日》：「黄昏时从这里俯瞰全校最让人安心。若课业烦闷，拉一次大钟听白鸽惊飞，烦恼也会被风吹散吧。」',
          '《守钟日志 · 扉页涂鸦》：纸角印着一枚淡橘色的小猫梅花爪印，旁边用蓝墨水批注——『圣阿斯拉真正的大钟塔守护神 · 供奉小鱼干可获好运』！',
        ];
        actCtx.notify(entries[logPageIndex % entries.length], 4800);
        logPageIndex++;
      },
    },
  ];

  /* ==========================================================================
   * 实时逐帧驱动：update(dt, elapsed, env)
   * 全面联动 昼夜三态 / 天气五态 / 5组咬合齿轮 / 钟摆 / 白鸽 / 橘猫 / 云海
   * ========================================================================== */

  const tmpCloudCol = new THREE.Color();
  const colCloudDawn = new THREE.Color(0xf6f1e6);
  const colCloudDusk = new THREE.Color(0xffb48a);
  const colCloudNight = new THREE.Color(0x6482b8);
  const colCloudStorm = new THREE.Color(0x52637d);

  const tmpMoteCol = new THREE.Color();
  const colMoteDawn = new THREE.Color(0xfff5d6);
  const colMoteDusk = new THREE.Color(0xffc978);
  const colMoteNight = new THREE.Color(0xbae6fd);

  function update(dt, rawElapsed, env = {}) {
    const cDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const elapsed = Number.isFinite(rawElapsed) ? rawElapsed : 0;
    const tElapsed = elapsed;
    const safeEnv = env || {};
    const sunF = safeEnv.sunFactor || 0;
    const duskF = safeEnv.duskFactor || 0;
    const nightF = safeEnv.nightFactor || 0;
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength || 0.25;
    const flash = safeEnv.lightningFlash || 0;

    lastEnvSnapshot.timeOfDay = safeEnv.timeOfDay || 'dusk';
    lastEnvSnapshot.windStrength = wind;
    lastEnvSnapshot.weather = safeEnv.weather || 'clear';

    // 1. 传送门与微交互光环更新
    for (const m of markers) m.update(tElapsed);
    for (const mk of interMarkers) mk.update(tElapsed);

    // 2. 路灯与石灯笼更新（高空迎风轻微摇曳）
    for (const lp of lamps) {
      lp.update(tElapsed, safeEnv);
      lp.group.rotation.z = Math.sin(tElapsed * (1.8 + wind * 2.5) + lp.group.position.x) * (0.008 + wind * 0.022);
    }
    for (const lan of lanterns) lan.update(tElapsed, safeEnv);
    pavLampGlowMat.emissiveIntensity = 1.4 + duskF * 0.9 + nightF * 1.4;
    pavLight.intensity = 1.1 + duskF * 1.3 + nightF * 2.2;

    // 3. 露台石面雨湿镜面联动
    terraceFloorMat.roughness = THREE.MathUtils.lerp(0.72, 0.22, rain);
    terraceFloorMat.metalness = THREE.MathUtils.lerp(0.10, 0.34, rain);

    // 4. 5 组咬合黄铜齿轮 + 巨型钟摆 + 巨型青铜钟 + 鸣钟铜链物理动画
    if (bellChimeTimer > 0) {
      bellChimeTimer = Math.max(0, bellChimeTimer - cDt);
    }
    // 齿轮加速倍速平滑衰减回 1.0
    gearSpeedBoost += (1.0 - gearSpeedBoost) * (1 - Math.exp(-cDt * 0.85));
    const baseOmega = 0.28 * gearSpeedBoost;
    gearAngleAccum += baseOmega * cDt;

    for (const gr of gears) {
      gr.mesh.rotation.z = gr.phase - gr.dir * gearAngleAccum * gr.ratio;
    }

    // 巨型温补格子太阳钟摆与擒纵锚叉同步往复摆动（鸣钟时振幅增强）
    const chimeFactor = Math.min(1.0, bellChimeTimer / 4.2);
    const pendAmp = 0.22 + chimeFactor * 0.20;
    const pendAng = Math.sin(elapsed * (1.45 + chimeFactor * 0.65)) * pendAmp;
    pendulumPivot.rotation.z = pendAng;
    escapementAnchor.rotation.z = -pendAng * 0.65;

    // 高悬青铜巨钟本尊鸣钟剧烈摇摆
    if (bellChimeTimer > 0.01) {
      bellPivot.rotation.z = Math.sin(elapsed * 7.8) * 0.42 * chimeFactor;
    } else {
      bellPivot.rotation.z *= Math.exp(-cDt * 3.0);
    }

    // 拉钟铜链：受风轻晃 + 下拉弹性阻尼回弹
    const springK = 36.0;
    const damp = 6.2;
    const acc = -springK * chainPullOffset - damp * chainPullVel;
    chainPullVel += acc * cDt;
    chainPullOffset += chainPullVel * cDt;
    chainSlide.position.y = THREE.MathUtils.clamp(chainPullOffset, -1.1, 0.25);
    chainPivot.rotation.z = Math.sin(elapsed * (1.7 + wind * 2.4)) * (0.04 + wind * 0.09) + chimeFactor * 0.14 * Math.sin(elapsed * 9.0);
    chainPivot.rotation.x = Math.cos(elapsed * 1.3) * (0.02 + wind * 0.04);

    // 5. 7.6m 琥珀巨型钟盘发光（压低约 42% 防中心过曝）+ 实时运转深铁包金指针 + 体积光 + 3 道声波扩散光环
    const clockGlowBoost = chimeFactor * 0.95 + flash * 0.85;
    clockFaceMat.emissiveIntensity = 0.42 + sunF * 0.14 + duskF * 0.38 + nightF * 0.52 + clockGlowBoost;
    clockLight.intensity = 1.4 + sunF * 0.5 + duskF * 1.15 + nightF * 1.55 + chimeFactor * 3.6 + flash * 2.4;

    // 根据昼夜预设微调表盘基准时刻（清晨≈7:15, 黄昏≈17:40, 夜晚≈22:10）并叠加实时走针
    const targetHour = safeEnv.timeOfDay === 'dawn' ? 7.25 : safeEnv.timeOfDay === 'night' ? 22.15 : 17.65;
    const liveMin = ((targetHour % 1) * 60 + tElapsed * 0.35 + chimeFactor * 0.8) % 60;
    const liveHour = (targetHour + tElapsed * 0.006) % 12;
    minHandPivot.rotation.z = -(liveMin / 60) * Math.PI * 2 + (chimeFactor > 0.05 ? Math.sin(tElapsed * 28) * 0.025 * chimeFactor : 0);
    hourHandPivot.rotation.z = -(liveHour / 12) * Math.PI * 2;

    const shaftCol = duskF > 0.4 ? 0xffb964 : nightF > 0.45 ? 0xffd284 : 0xffecc0;
    const shaftOp = 0.08 + sunF * 0.08 + duskF * 0.09 + nightF * 0.07 + chimeFactor * 0.18 + flash * 0.10;
    clockShaftA.setState(shaftCol, shaftOp, tElapsed);
    clockShaftB.setState(0xffe6a8, shaftOp * 0.68, tElapsed * 1.15);

    // 3 道金色钟声波纹扩散圆环
    const chimeAge = 5.4 - bellChimeTimer;
    for (const cw of chimeWaves) {
      const t = chimeAge - cw.delay;
      if (bellChimeTimer > 0 && t > 0 && t < 2.4) {
        const p = t / 2.4;
        const sc = 7.4 + p * 22.5;
        cw.mesh.visible = true;
        cw.mesh.scale.set(sc, sc, 1);
        cw.mat.uniforms.uTime.value = tElapsed;
        cw.mat.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.85 * (1.0 - p * 0.45);
      } else {
        cw.mesh.visible = false;
      }
    }

    // 6. 8 只塔顶白鸽盘旋 & 鸣钟惊飞振翅四散归巢 + 羽毛飘落
    if (pigeonStartleTimer > 0) {
      pigeonStartleTimer = Math.max(0, pigeonStartleTimer - cDt);
    }
    const startleAmt = Math.min(1.0, pigeonStartleTimer / 5.5);

    pigeons.forEach((p, idx) => {
      const ang = p.phase + elapsed * p.speed;
      const baseX = p.centerX + Math.cos(ang) * p.orbitR;
      const baseY = p.baseY + Math.sin(elapsed * 0.9 + idx) * 0.75 - wind * 0.45;
      const baseZ = p.centerZ + Math.sin(ang * 0.9) * (p.orbitR * 0.45);

      if (pigeonStartleTimer > 0.05) {
        // 先高速向天际四散，随后平滑阻尼拉回归巢航线
        const thrust = Math.max(0, (pigeonStartleTimer - 3.6) / 3.6);
        p.scatterX += p.svx * thrust * cDt * 1.4;
        p.scatterY += p.svy * thrust * cDt * 1.25;
        p.scatterZ += p.svz * thrust * cDt * 1.2;
        const returnK = 1 - Math.exp(-cDt * (pigeonStartleTimer < 3.6 ? 1.15 : 0.22));
        p.scatterX *= (1 - returnK);
        p.scatterY *= (1 - returnK);
        p.scatterZ *= (1 - returnK);
      } else {
        p.scatterX *= 0.92;
        p.scatterY *= 0.92;
        p.scatterZ *= 0.92;
      }

      const nx = baseX + p.scatterX;
      const ny = baseY + p.scatterY;
      const nz = baseZ + p.scatterZ;

      const dx = nx - p.group.position.x;
      const dy = ny - p.group.position.y;
      const dz = nz - p.group.position.z;
      p.group.position.set(nx, ny, nz);
      if (Math.hypot(dx, dz) > 0.001) {
        p.group.rotation.y = Math.atan2(dx, dz);
        p.group.rotation.x = THREE.MathUtils.clamp(-dy * 1.8, -0.5, 0.5);
      }

      // 平时优雅滑翔间歇扇翼；惊飞时高频急促扑棱！
      const flapFreq = startleAmt > 0.08 ? (18.5 + (idx % 3) * 2.5) : (5.2 + wind * 3.5);
      const glideMask = startleAmt > 0.08 ? 1.0 : (Math.sin(elapsed * 0.8 + idx * 1.7) > -0.15 ? 0.85 : 0.14);
      const flapAng = Math.sin(elapsed * flapFreq + idx * 1.3) * (0.28 + startleAmt * 0.62) * glideMask;
      p.wingL.rotation.z = flapAng;
      p.wingR.rotation.z = -flapAng;
    });

    // 惊飞洒下的飘落白羽
    for (const f of feathers) {
      if (f.age < f.life) {
        f.age += cDt;
        const t = f.age / f.life;
        f.mesh.position.x += (f.vx + Math.sin(elapsed * 2.6 + f.phase) * 0.65 + wind * 0.8) * cDt;
        f.mesh.position.y += f.vy * cDt;
        f.mesh.position.z += f.vz * cDt;
        f.mesh.rotation.set(elapsed * 2.1 + f.phase, elapsed * 1.6, Math.sin(elapsed * 3.2 + f.phase) * 0.9);
        f.mat.opacity = t < 0.15 ? (t / 0.15) * 0.92 : (1.0 - t) * 0.92;
        if (f.mesh.position.y < 0.08 || f.age >= f.life) {
          f.mesh.visible = false;
          f.age = f.life + 1;
        }
      }
    }

    // 7. 萌萌「钟塔橘猫」呼吸/摇尾/抖耳 + 投喂欢快跃起蹭腿 + 3D 爱心粒子
    if (catJoyTimer > 0) {
      catJoyTimer = Math.max(0, catJoyTimer - cDt);
    }
    const joyAmt = Math.min(1.0, catJoyTimer / 3.2);

    // 橘猫身体与跳跃动画
    if (catJoyTimer > 0.01) {
      // 投喂瞬间高高纵身跃起，随后欢快原地小跳并亲昵向玩家侧身蹭腿！
      const hopPhase = (5.6 - catJoyTimer) * 4.4;
      const hopWave = Math.abs(Math.sin(hopPhase));
      const jumpH = (catJoyTimer > 4.2 ? 0.68 : 0.34) * hopWave * joyAmt;
      orangeCat.root.position.y = 0.53 + jumpH;
      orangeCat.root.position.z = -0.05 + Math.sin(hopPhase * 0.5) * 0.22 * joyAmt;
      orangeCat.root.rotation.y = 0.35 + Math.sin(elapsed * 5.2) * 0.42 * joyAmt;
      orangeCat.bodyPivot.rotation.z = Math.sin(hopPhase) * 0.14 * joyAmt;
      orangeCat.headPivot.rotation.z = Math.sin(elapsed * 7.5) * 0.18 * joyAmt;
      orangeCat.headPivot.rotation.x = -0.15 * joyAmt;
      orangeCat.frontPaws.forEach((fp, i) => {
        fp.rotation.z = (0.45 + i * 0.18) * hopWave * joyAmt;
      });
    } else {
      // 平时在暖阳格纹毛毯上惬意呼吸、微眯、耳尖偶抖、尾巴悠闲左右摆动
      orangeCat.root.position.y = 0.53;
      orangeCat.root.position.z = -0.05;
      orangeCat.root.rotation.y = 0.35 + Math.sin(elapsed * 0.45) * 0.08;
      orangeCat.bodyPivot.scale.y = 1.0 + Math.sin(elapsed * 2.2) * 0.025;
      orangeCat.bodyPivot.rotation.z = 0;
      orangeCat.headPivot.rotation.z = Math.sin(elapsed * 0.9) * 0.08;
      orangeCat.headPivot.rotation.x = Math.sin(elapsed * 0.6) * 0.04;
      orangeCat.frontPaws.forEach((fp) => { fp.rotation.z *= 0.85; });
    }

    // 俏皮三角猫耳微颤（鸣钟时也会警觉竖耳！）
    const earTwitch = Math.pow(Math.max(0, Math.sin(elapsed * 3.1)), 12) * 0.24 + chimeFactor * 0.2;
    orangeCat.earL.rotation.z = 0.24 + earTwitch + joyAmt * 0.12 * Math.sin(elapsed * 12);
    orangeCat.earR.rotation.z = -0.22 - earTwitch * 0.7 - joyAmt * 0.12 * Math.cos(elapsed * 12);

    // 蓬松橘白条纹尾巴（平时悠闲左右摆，开心时高高竖起快速摇摆！）
    orangeCat.tailBase.rotation.z = THREE.MathUtils.lerp(0.18, 0.95, joyAmt);
    const tailFreq = 2.1 + joyAmt * 8.5;
    orangeCat.tailBase.rotation.y = Math.sin(elapsed * tailFreq) * (0.28 + joyAmt * 0.36);
    orangeCat.tailSegs.forEach((seg, idx) => {
      seg.rotation.y = Math.sin(elapsed * tailFreq - idx * 0.65) * (0.18 + joyAmt * 0.24);
    });
    mintCrown.rotation.z = Math.sin(elapsed * 2.3) * (0.04 + wind * 0.08);

    // 橘猫头顶升腾的 14 颗立体粉金爱心与星光粒子
    for (const p of catParticles) {
      if (p.age < p.life) {
        p.age += cDt;
        if (p.age >= 0 && p.age < p.life) {
          const t = p.age / p.life;
          p.mesh.visible = true;
          p.mesh.position.x += p.vx * cDt * (1 - t * 0.5);
          p.mesh.position.y += p.vy * cDt;
          p.mesh.position.z += p.vz * cDt;
          p.mesh.rotation.y += p.spin * cDt;
          const sc = p.baseScale * (t < 0.2 ? t / 0.2 : 1.0 - (t - 0.2) * 0.35);
          p.mesh.scale.setScalar(Math.max(0.01, sc));
          p.mat.opacity = t < 0.15 ? t / 0.15 : Math.max(0, 1.0 - (t - 0.15) / 0.85);
        } else if (p.age >= p.life) {
          p.mesh.visible = false;
        }
      }
    }

    // 8. 高空黄铜风向标与三杯测风仪实时联动 + 螺旋风丝粒子带
    if (vaneCalibTimer > 0) {
      vaneCalibTimer = Math.max(0, vaneCalibTimer - cDt);
    }
    const calibAmt = Math.min(1.0, vaneCalibTimer / 3.8);
    const windJitter = Math.sin(elapsed * (1.2 + wind * 2.5)) * (0.12 + wind * 0.34);
    vaneCurrentYaw += ((vaneTargetYaw + windJitter) - vaneCurrentYaw) * (1 - Math.exp(-cDt * (2.6 + calibAmt * 3.5)));
    vaneArrowPivot.rotation.y = vaneCurrentYaw;
    anemoSpinPivot.rotation.y += (2.2 + wind * 9.5 + calibAmt * 18.0) * cDt;

    for (const wr of windRibbons) {
      if (vaneCalibTimer > 0.02) {
        wr.mesh.visible = true;
        wr.mat.uniforms.uTime.value = elapsed + wr.phase;
        wr.mat.uniforms.uOpacity.value = Math.sin(Math.min(1, vaneCalibTimer / 4.8) * Math.PI) * 0.72;
      } else {
        wr.mesh.visible = false;
      }
    }

    // 9. 远景学院尖顶灯火 + 俯瞰全景星芒脉冲 + 三层昼夜变色云海漂移
    if (scenicPulseTimer > 0) {
      scenicPulseTimer = Math.max(0, scenicPulseTimer - cDt);
    }
    const scenicBoost = Math.sin(Math.min(1, scenicPulseTimer / 4.6) * Math.PI);
    distantWinMat.emissiveIntensity = 0.28 + duskF * 0.95 + nightF * 1.65 + scenicBoost * 1.4;
    for (const sp of distantSparkles) {
      const tw = 0.65 + 0.35 * Math.sin(elapsed * 2.4 + sp.phase);
      sp.mat.opacity = Math.min(0.95, (0.08 + duskF * 0.16 + nightF * 0.32 + scenicBoost * 0.65) * tw);
      const sc = 2.0 + scenicBoost * 2.4 * tw;
      sp.sprite.scale.set(sc, sc, 1);
    }

    // 云海、分形雪峰山脉与双侧柱外晚霞景深幕色彩精准适配 清晨白金 / 黄昏晚霞橙粉 / 夜晚月影银蓝 / 雷暴电光
    wingHorizonSkyMat.uniforms.uTime.value = tElapsed;
    wingHorizonSkyMat.uniforms.uLowCol.value.setHex(nightF > 0.5 ? 0x2c426e : duskF > 0.4 ? 0xffbe7d : 0xf4e8d8);
    wingHorizonSkyMat.uniforms.uMidCol.value.setHex(nightF > 0.5 ? 0x1b2b52 : duskF > 0.4 ? 0xd9736b : 0x9ac8f6);
    wingHorizonSkyMat.uniforms.uTopCol.value.setHex(nightF > 0.5 ? 0x0d1736 : duskF > 0.4 ? 0x4b3d72 : 0x4b82d6);

    for (let i = 0; i < fractalMountains.length; i++) {
      const fm = fractalMountains[i];
      const isFar = fm.depth === 1;
      fm.mat.uniforms.uBaseCol.value.setHex(
        nightF > 0.5 ? (isFar ? 0x1d2b50 : 0x14203d) : duskF > 0.4 ? (isFar ? 0x62547c : 0x423a60) : (isFar ? 0x6885b8 : 0x456294)
      );
      fm.mat.uniforms.uSnowCol.value.setHex(
        nightF > 0.5 ? 0xb5cdf5 : duskF > 0.4 ? 0xffe4d0 : 0xf8fbff
      );
      fm.mat.uniforms.uSunRimCol.value.setHex(
        nightF > 0.5 ? 0x7da8eb : duskF > 0.4 ? 0xffb36b : 0xfff0cc
      );
      fm.mat.uniforms.uMistCol.value.setHex(
        nightF > 0.5 ? 0x263a64 : duskF > 0.4 ? 0xeaa98c : 0xd8e8fa
      );
      fm.mat.uniforms.uSunRimAmt.value = nightF > 0.5 ? 0.25 : duskF > 0.4 ? 0.68 : 0.42;
    }

    tmpCloudCol.copy(colCloudDawn);
    if (duskF > 0.01) tmpCloudCol.lerp(colCloudDusk, Math.min(1, duskF));
    if (nightF > 0.01) tmpCloudCol.lerp(colCloudNight, Math.min(1, nightF));
    if (rain > 0.2) tmpCloudCol.lerp(colCloudStorm, rain * 0.45);
    if (flash > 0.05) tmpCloudCol.lerp(colMoteNight, Math.min(0.85, flash));

    for (const c of cloudSprites) {
      const drift = tElapsed * c.speed * (0.65 + wind * 2.2);
      const wrappedX = (((c.baseX + drift + 48) % 96) + 96) % 96 - 48;
      c.sprite.position.x = wrappedX;
      c.sprite.position.y = c.baseY + Math.sin(tElapsed * 0.45 + c.bobPhase) * 0.32;
      c.mat.color.copy(tmpCloudCol);
      c.mat.opacity = Math.min(0.76, c.baseOp * (1.0 + (safeEnv.fogDensity || 0) * 0.45 + scenicBoost * 0.28));
    }

    // 10. 高空光尘 ShaderMaterial 动态更新
    tmpMoteCol.copy(colMoteDawn);
    if (duskF > 0.01) tmpMoteCol.lerp(colMoteDusk, Math.min(1, duskF));
    if (nightF > 0.01) tmpMoteCol.lerp(colMoteNight, Math.min(1, nightF));
    moteMat.uniforms.uTime.value = tElapsed;
    moteMat.uniforms.uWind.value = wind + calibAmt * 1.4;
    moteMat.uniforms.uColor.value.copy(tmpMoteCol);
    moteMat.uniforms.uOpacity.value = 0.48 + duskF * 0.25 + nightF * 0.32 + chimeFactor * 0.3;
  }

  function dispose() {
    isDisposed = true;
    for (const id of pendingTimers) {
      clearTimeout(id);
    }
    pendingTimers.clear();
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}
