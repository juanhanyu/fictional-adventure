/**
 * town.js — 利维莫尔镇 · 哥特滨水主街（Squad 4 旗舰标杆场景）
 *
 * 严格遵循五阶段只增不减打磨标准：
 *   1. 精制：横跨 x: -24 ~ +24 的六层纵深全景滨水长街、双水带运河护岸、三大主题景区与 4 处权威出口
 *   2. 再精细化：半木构魔导商铺群、紫色波浪棚布与透明橱窗陈列、哥特礼拜堂扶壁与玫瑰窗、
 *               深木/白石双拱桥、氧化铜绿穹顶喷泉凉亭、18.8m 发光四面钟楼、自绘 4 套高清 CanvasTexture
 *   3. 高质量化：雨天湿滑石砖动态粗糙度 + 高光薄积水镜面、晨昏夜/雷电/风力全动态联动、
 *               喷泉魔导水幕自定义 GLSL Shader、严格控制 PointLight <= 7 保证 60fps 丝滑
 *   4. 创意化：5 个高质感微交互 + 2 项核心创意亮点（钟楼整点报时与喷泉光舞 / 三姐妹微服甜点魔导铺）
 *             + 全街 9 盏铸铁路灯多米诺波浪点灯 + 运河抛币水波星芒 + 广场长椅红蓝枫叶旋涡 + 贝阿特丽丝 NPC
 *   5. 检查：零共享纹理误销毁、零定时器泄漏、tracker 完整释放、node --check 零语法错误
 */

export const SCENE_META = {
  id: 'town',
  walkBounds: { minX: -24, maxX: 24, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 5.0, dist: 19.6, fov: 44, lookY: 3.85, minX: -18.5, maxX: 18.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['钟楼整点报时与喷泉光舞', '三姐妹微服甜点魔导铺'],
};

/* ============================================================================
 * 自绘高精细专属 CanvasTexture 工厂（均交由 tracker.tex() 管理释放）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 2. 王都月堇丝绒提花遮阳棚布贴图（深绛紫天鹅绒 + 织锦暗纹 + 香槟金绣边，彻底告别现代糖果条纹！） */
function createAwningStripeTex(THREE, tracker) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  // 深皇家紫罗兰天鹅绒渐变底布
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.0, '#341664');
  bg.addColorStop(0.55, '#482284');
  bg.addColorStop(0.86, '#39196d');
  bg.addColorStop(1.0, '#260f4d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // 细腻欧式菱格提花织锦暗纹（非条纹）
  ctx.strokeStyle = 'rgba(232, 196, 104, 0.14)';
  ctx.lineWidth = 1.6;
  for (let gy = 28; gy < 208; gy += 44) {
    for (let gx = 32; gx < 512; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, gy - 14);
      ctx.lineTo(gx + 14, gy);
      ctx.lineTo(gx, gy + 14);
      ctx.lineTo(gx - 14, gy);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(244, 218, 140, 0.16)';
      ctx.beginPath();
      ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // 细垂褶缝骨压线
  ctx.strokeStyle = 'rgba(20, 8, 44, 0.24)';
  ctx.lineWidth = 2;
  for (let sx = 64; sx < 512; sx += 64) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, 224);
    ctx.stroke();
  }
  // 下摆香槟金双绣花边带 + 深紫绒收口
  ctx.fillStyle = '#e8c468';
  ctx.fillRect(0, 218, 512, 7);
  ctx.fillStyle = '#2d1157';
  ctx.fillRect(0, 225, 512, 6);
  ctx.fillStyle = '#d4aa4c';
  ctx.fillRect(0, 231, 512, 4);
  ctx.fillStyle = '#240c48';
  ctx.fillRect(0, 235, 512, 21);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 滨水广场中央八角雪瓷蓝金星盘地徽贴图 */
function createPlazaCompassTex(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 外圈石雕圆盘
  const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, 244);
  bg.addColorStop(0, 'rgba(219, 234, 254, 0.72)');
  bg.addColorStop(0.55, 'rgba(30, 58, 138, 0.42)');
  bg.addColorStop(0.92, 'rgba(148, 163, 184, 0.65)');
  bg.addColorStop(1, 'rgba(148, 163, 184, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 242, 0, Math.PI * 2);
  ctx.fill();

  // 双环鎏金线
  ctx.strokeStyle = 'rgba(245, 208, 122, 0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 222, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 186, 0, Math.PI * 2);
  ctx.stroke();

  // 八芒星罗盘纹章
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 196 : 142;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 243, 199, 0.85)' : 'rgba(147, 197, 253, 0.75)';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(18, -24);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 64, 175, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(-18, -24);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 中心雪瓷冰晶徽心
  ctx.fillStyle = '#eff6ff';
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 5;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 5. 前景枫枝锯齿叶簇与柔光花团高清贴图（替代粗糙多面体色块） */
function createMapleBoughLeafTex(THREE, tracker, mainHex = '#dc2626', hiHex = '#fca5a5', blossomHex = '#fef3c7') {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 纤细木质分杈小枝
  ctx.strokeStyle = '#3b2418';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(20, 212);
  ctx.quadraticCurveTo(108, 160, 224, 92);
  ctx.moveTo(86, 174);
  ctx.quadraticCurveTo(118, 108, 152, 42);
  ctx.moveTo(138, 138);
  ctx.quadraticCurveTo(182, 152, 232, 166);
  ctx.stroke();

  function drawSerratedMapleLeaf(cx, cy, r, ang, col, edgeCol) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    // 5裂锯齿枫叶轮廓
    const lobes = [-1.25, -0.62, 0, 0.62, 1.25];
    const lobeR = [0.68, 0.92, 1.08, 0.92, 0.68];
    const g = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r * 1.1);
    g.addColorStop(0, edgeCol);
    g.addColorStop(0.55, col);
    g.addColorStop(1, '#1e1b2e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.25);
    for (let i = 0; i < lobes.length; i++) {
      const a = lobes[i] - Math.PI * 0.5;
      const lr = r * lobeR[i];
      const aPre = a - 0.19;
      const aPost = a + 0.19;
      ctx.lineTo(Math.cos(aPre) * lr * 0.62, Math.sin(aPre) * lr * 0.62);
      ctx.lineTo(Math.cos(a - 0.08) * lr * 0.84, Math.sin(a - 0.08) * lr * 0.84);
      ctx.lineTo(Math.cos(a) * lr, Math.sin(a) * lr);
      ctx.lineTo(Math.cos(a + 0.08) * lr * 0.84, Math.sin(a + 0.08) * lr * 0.84);
      ctx.lineTo(Math.cos(aPost) * lr * 0.52, Math.sin(aPost) * lr * 0.52);
    }
    ctx.closePath();
    ctx.fill();

    // 叶脉微光
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.34)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < lobes.length; i++) {
      const a = lobes[i] - Math.PI * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.12);
      ctx.lineTo(Math.cos(a) * r * lobeR[i] * 0.78, Math.sin(a) * r * lobeR[i] * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }

  const leaves = [
    [64, 178, 38, -0.55], [96, 134, 44, -0.25], [146, 86, 46, 0.12],
    [186, 114, 42, 0.48], [134, 164, 40, 0.65], [198, 166, 36, 0.82],
    [156, 46, 34, -0.1], [216, 84, 34, 0.35], [106, 94, 36, -0.48],
    [68, 126, 32, -0.82], [174, 146, 34, 0.22],
  ];
  leaves.forEach(([lx, ly, lr, la], idx) => {
    drawSerratedMapleLeaf(lx, ly, lr, la, mainHex, idx % 2 === 0 ? hiHex : mainHex);
  });

  // 精致五瓣点缀小花团
  const blooms = [[112, 118, 9], [164, 102, 10], [186, 146, 8], [84, 152, 8], [142, 68, 8]];
  blooms.forEach(([bx, by, br]) => {
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      ctx.fillStyle = blossomHex;
      ctx.beginPath();
      ctx.ellipse(bx + Math.cos(pa) * br * 0.72, by + Math.sin(pa) * br * 0.72, br * 0.55, br * 0.36, pa, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(bx, by, br * 0.34, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 6. 广场石雕花池多层柔光花丛贴图（替代低模多面体灌木） */
function createFlowerBedFoliageTex(THREE, tracker, flowerHex = '#ef4444', accentHex = '#fef08a') {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 底层深翠到亮翠多层锯齿叶片扇
  const leafColors = ['#14532d', '#166534', '#15803d', '#22c55e'];
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const ang = -Math.PI * 0.92 + t * Math.PI * 0.84;
    const dist = 36 + (i % 4) * 18;
    const cx = 128 + Math.cos(ang) * dist * 1.05;
    const cy = 224 + Math.sin(ang) * dist * 0.88 - (i % 3) * 14;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang + Math.PI * 0.5);
    ctx.fillStyle = leafColors[i % leafColors.length];
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(-18, 0, -10, -24);
    ctx.lineTo(0, -34);
    ctx.lineTo(10, -24);
    ctx.quadraticCurveTo(18, 0, 0, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 252, 231, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -28);
    ctx.stroke();
    ctx.restore();
  }

  // 上层多瓣柔光花团
  const blossoms = [
    [128, 108, 22, flowerHex], [84, 134, 18, flowerHex], [174, 132, 18, flowerHex],
    [104, 166, 15, accentHex], [154, 164, 15, accentHex], [128, 144, 17, '#ffffff'],
    [62, 168, 14, flowerHex], [194, 166, 14, flowerHex], [128, 82, 14, accentHex],
  ];
  blossoms.forEach(([bx, by, br, col]) => {
    const glow = ctx.createRadialGradient(bx, by, 2, bx, by, br * 1.4);
    glow.addColorStop(0, col);
    glow.addColorStop(0.55, col);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(bx, by, br * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;

    for (let p = 0; p < 6; p++) {
      const pa = (p / 6) * Math.PI * 2 + bx * 0.03;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(bx + Math.cos(pa) * br * 0.56, by + Math.sin(pa) * br * 0.56, br * 0.48, br * 0.34, pa, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(bx, by, br * 0.26, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 7. 利维莫尔北门拱顶通道 · 远方官道平滑软羽化衰减光束与晨雾贴图（零硬边梯形，四周彻底羽化归零） */
function createTunnelVistaTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 1. 柔和暖金—冰蓝核心景深薄雾（四周距边界留足 >= 14% 纯透明区，杜绝矩形或梯形硬边）
  const rad = ctx.createRadialGradient(256, 276, 14, 256, 276, 206);
  rad.addColorStop(0.0, 'rgba(255, 242, 208, 0.62)');
  rad.addColorStop(0.32, 'rgba(226, 238, 255, 0.36)');
  rad.addColorStop(0.66, 'rgba(147, 197, 253, 0.14)');
  rad.addColorStop(0.88, 'rgba(147, 197, 253, 0.03)');
  rad.addColorStop(1.0, 'rgba(147, 197, 253, 0.0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, sz, sz);

  // 2. 3 缕平滑高斯羽化斜向柔光束（用拉伸径向椭圆柔光替代硬边梯形多边形！）
  const softShafts = [
    { cx: 256, cy: 292, rx: 88, ry: 176, rot: 0.0,   a0: 0.30, col: '255, 240, 204' },
    { cx: 212, cy: 304, rx: 56, ry: 152, rot: -0.10, a0: 0.18, col: '214, 236, 255' },
    { cx: 302, cy: 304, rx: 56, ry: 152, rot: 0.10,  a0: 0.18, col: '254, 234, 190' },
  ];
  softShafts.forEach((sf) => {
    ctx.save();
    ctx.translate(sf.cx, sf.cy);
    ctx.rotate(sf.rot);
    ctx.scale(sf.rx / 100, sf.ry / 100);
    const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, 100);
    sg.addColorStop(0.0, `rgba(${sf.col}, ${sf.a0})`);
    sg.addColorStop(0.42, `rgba(${sf.col}, ${(sf.a0 * 0.48).toFixed(3)})`);
    sg.addColorStop(0.76, `rgba(${sf.col}, ${(sf.a0 * 0.12).toFixed(3)})`);
    sg.addColorStop(1.0, `rgba(${sf.col}, 0.0)`);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 3. 底部柔和地雾微光（同样采用完全羽化的扁椭圆径向衰减，零直线棱角）
  ctx.save();
  ctx.translate(256, 404);
  ctx.scale(1.38, 0.56);
  const floorGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, 118);
  floorGlow.addColorStop(0.0, 'rgba(253, 230, 148, 0.28)');
  floorGlow.addColorStop(0.55, 'rgba(224, 242, 254, 0.11)');
  floorGlow.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
  ctx.fillStyle = floorGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 7B. 水榭喷泉池清澈径向深浅渐变与微涟漪贴图 */
function createFountainBasinWaterTex(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const cx = 128;
  const cy = 128;
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 126);
  g.addColorStop(0.0, '#0f3d7a');
  g.addColorStop(0.45, '#1766ad');
  g.addColorStop(0.78, '#38a8e0');
  g.addColorStop(0.95, '#8ee0fa');
  g.addColorStop(1.0, '#c8f2ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  [34, 62, 90, 112].forEach((r, idx) => {
    ctx.strokeStyle = `rgba(224, 246, 255, ${(0.24 - idx * 0.035).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 8. 哥特礼拜堂圣门彩窗门楣（Tympanum）暖金—冰蓝四叶花窗格贴图 */
function createChapelTympanumTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // 哥特尖拱剪裁区
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(16, h - 8);
  ctx.quadraticCurveTo(32, 80, 256, 12);
  ctx.quadraticCurveTo(480, 80, 496, h - 8);
  ctx.closePath();
  ctx.clip();

  const bg = ctx.createRadialGradient(256, 155, 18, 256, 155, 240);
  bg.addColorStop(0, '#fff7d6');
  bg.addColorStop(0.42, '#fbbf24');
  bg.addColorStop(0.75, '#3b82f6');
  bg.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 放射状彩色镶嵌铅条
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(256, h - 8);
    ctx.lineTo(256 + Math.cos(a) * 260, h - 8 + Math.sin(a) * 260);
    ctx.stroke();
  }
  [85, 150, 210].forEach((rr) => {
    ctx.beginPath();
    ctx.arc(256, h - 8, rr, Math.PI, 0);
    ctx.stroke();
  });

  // 中央四叶玫瑰徽心
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 7;
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
    ctx.beginPath();
    ctx.arc(256 + Math.cos(a) * 26, 122 + Math.sin(a) * 26, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(256, 122, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 6. 整块精切浅暖石灰石 / 雪瓷石材微颗粒贴图（无多砖缝网格，专供放射状拱券楔石与精雕构件） */
function createCarvedLimestoneTex(THREE, tracker, {
  baseRGB = [224, 230, 238],
  warmShift = 0,
  seed = 101,
} = {}) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  // 确定性伪随机生成器
  let s = (seed >>> 0) || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

  // 1. 温润整石底色
  ctx.fillStyle = `rgb(${baseRGB[0]},${baseRGB[1]},${baseRGB[2]})`;
  ctx.fillRect(0, 0, sz, sz);

  // 2. 无缝矿物云斑（跨边界平铺包裹，营造整块精切石材的自然明暗微差）
  for (let i = 0; i < 42; i++) {
    const cx = rand() * sz;
    const cy = rand() * sz;
    const rad = 24 + rand() * 54;
    const delta = (rand() - 0.5) * 20;
    const r = clampByte(baseRGB[0] + delta + warmShift * 2);
    const g = clampByte(baseRGB[1] + delta + warmShift);
    const b = clampByte(baseRGB[2] + delta - warmShift * 2);
    const alpha = 0.06 + rand() * 0.08;
    for (const ox of [-sz, 0, sz]) {
      for (const oy of [-sz, 0, sz]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -rad || px > sz + rad || py < -rad || py > sz + rad) continue;
        const grad = ctx.createRadialGradient(px, py, 1, px, py, rad);
        grad.addColorStop(0, `rgba(${r},${g},${b},${alpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3. 极淡天然方解石斜向微脉（柔和无规则，绝无砖缝方格）
  for (let v = 0; v < 5; v++) {
    const yStart = rand() * sz;
    const slope = 0.25 + rand() * 0.45;
    const amp = 6 + rand() * 10;
    const phase = rand() * Math.PI * 2;
    const vr = clampByte(baseRGB[0] - 18 + warmShift * 2);
    const vg = clampByte(baseRGB[1] - 18 + warmShift);
    const vb = clampByte(baseRGB[2] - 14 - warmShift);
    ctx.strokeStyle = `rgba(${vr},${vg},${vb},0.11)`;
    ctx.lineWidth = 1.1 + rand() * 1.3;
    for (const oy of [-sz, 0, sz]) {
      ctx.beginPath();
      for (let x = 0; x <= sz; x += 8) {
        const y = yStart + oy + x * slope + Math.sin((x / sz) * Math.PI * 2 + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // 4. 细腻石灰岩矿物微颗粒与浅凿点（呈现真实手琢整石质感）
  for (let i = 0; i < 900; i++) {
    const x = rand() * sz;
    const y = rand() * sz;
    const bright = rand() > 0.52;
    const d = bright ? 18 : -22;
    const r = clampByte(baseRGB[0] + d);
    const g = clampByte(baseRGB[1] + d);
    const b = clampByte(baseRGB[2] + d);
    const a = 0.04 + rand() * 0.07;
    const w = 1 + rand() * 1.8;
    const h = 1 + rand() * 1.4;
    ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 7. 哥特滨水主街错缝石灰岩板石 PBR 贴图套组（512×512 四向无缝 Running-Bond Flagstone + Cobblestone）：
 *    - 清晰凹陷灰缝阴影深度（20–35% AO）+ 3×3 无缝 Sobel 法线与高度凹凸图
 *    - 单块石板冷暖明暗微差（±10% 暖米石灰岩 ↔ 冷雪瓷青灰岩）
 *    - 干态白垩哑光粗糙度严格落于 0.74–0.92（彻底告别塑料油腻反光）
 */
function createWaterfrontFlagstoneSuite(THREE, tracker, { repeatX = 18, repeatY = 2.1, seed = 48271 } = {}) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 512;
  const mapC = makeCanvas(sz, sz);
  const roughC = makeCanvas(sz, sz);
  const normC = makeCanvas(sz, sz);
  const bumpC = makeCanvas(sz, sz);
  const mapCtx = mapC.getContext('2d');
  const roughCtx = roughC.getContext('2d');
  const normCtx = normC.getContext('2d');
  const bumpCtx = bumpC.getContext('2d');
  if (!mapCtx || !roughCtx || !normCtx || !bumpCtx) return null;
  if (typeof mapCtx.createImageData !== 'function') return null;

  const mapImg = mapCtx.createImageData(sz, sz);
  const roughImg = roughCtx.createImageData(sz, sz);
  const normImg = normCtx.createImageData(sz, sz);
  const bumpImg = bumpCtx.createImageData(sz, sz);
  if (!mapImg?.data || mapImg.data.length < sz * sz * 4 || !roughImg?.data || !normImg?.data || !bumpImg?.data) {
    return null;
  }

  let s = (seed >>> 0) || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  // 四向无缝周期格点噪声（仅用于石材矿物肌理与轻微手凿碎边，零接缝）
  function hash2Periodic(ix, iy, pMask, salt) {
    const x = ix & pMask;
    const y = iy & pMask;
    let h = ((x * 374761393) ^ (y * 668265263) ^ (salt * 1274126177)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function tileNoise(u, v, freq, salt) {
    const pMask = freq - 1;
    const fx = u * freq;
    const fy = v * freq;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = hash2Periodic(ix, iy, pMask, salt);
    const b = hash2Periodic(ix + 1, iy, pMask, salt);
    const c = hash2Periodic(ix, iy + 1, pMask, salt);
    const d = hash2Periodic(ix + 1, iy + 1, pMask, salt);
    return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
  }

  // 8 道错缝灰岩板石层（宽板石 + 短顺砌丁石混合，每行归一化精确铺满 u ∈ [0, 1] 零截断接缝）
  const rows = 8;
  const rowBounds = new Float32Array(rows + 1);
  {
    let acc = 0;
    const rawH = new Float32Array(rows);
    for (let r = 0; r < rows; r++) {
      rawH[r] = (r % 3 === 1 ? 0.86 : 1.04) + (rand() - 0.5) * 0.14;
      acc += rawH[r];
    }
    let cur = 0;
    rowBounds[0] = 0;
    for (let r = 0; r < rows; r++) {
      cur += rawH[r] / acc;
      rowBounds[r + 1] = r === rows - 1 ? 1.0 : cur;
    }
  }

  const rowBlocks = [];
  for (let r = 0; r < rows; r++) {
    const count = r % 3 === 1 ? 7 : 6;
    const rawW = new Float32Array(count);
    let wSum = 0;
    for (let c = 0; c < count; c++) {
      rawW[c] = 0.78 + rand() * 0.48;
      wSum += rawW[c];
    }
    const shift = ((r % 2) * 0.48 + (r % 3) * 0.17 + (rand() - 0.5) * 0.08 + 1.0) % 1.0;
    const splits = new Float32Array(count + 1);
    let uAcc = 0;
    splits[0] = 0;
    for (let c = 0; c < count; c++) {
      uAcc += rawW[c] / wSum;
      splits[c + 1] = c === count - 1 ? 1.0 : uAcc;
    }

    // 单块石灰岩 ±10% 冷暖明暗微差 + 轻微平面倾角 + 独立磨润度
    const blocks = [];
    for (let c = 0; c < count; c++) {
      const lumMul = 0.908 + rand() * 0.184; // 严格 ±9.2%（<= ±10%）
      const wc = (rand() - 0.48) * 2.0;      // 正值偏暖米灰岩，负值偏冷雪瓷青岩
      const baseR = clamp(183 * lumMul + wc * 6.5, 146, 214);
      const baseG = clamp(189 * lumMul + wc * 1.8, 150, 217);
      const baseB = clamp(197 * lumMul - wc * 6.2, 154, 222);
      blocks.push({
        r: baseR,
        g: baseG,
        b: baseB,
        elev: (rand() - 0.5) * 0.065,
        tiltX: (rand() - 0.5) * 0.045,
        tiltY: (rand() - 0.5) * 0.040,
        cornerR: 0.0085 + rand() * 0.0055,
        wear: rand(),
        roughBase: 0.745 + rand() * 0.068, // 干爽板石面心 0.745–0.813
      });
    }
    rowBlocks.push({ count, shift, splits, blocks });
  }

  const height = new Float32Array(sz * sz);
  const mapDst = mapImg.data;
  const roughDst = roughImg.data;
  const mortarHalf = 0.0068;
  const baseBevel = 0.0112;

  for (let y = 0; y < sz; y++) {
    const v = (y + 0.5) / sz;
    let rIdx = rows - 1;
    for (let r = 0; r < rows; r++) {
      if (v < rowBounds[r + 1]) {
        rIdx = r;
        break;
      }
    }
    const vTop = rowBounds[rIdx];
    const vBot = rowBounds[rIdx + 1];
    const rowH = Math.max(0.05, vBot - vTop);
    const distTop = v - vTop;
    const distBot = vBot - v;
    const distY = distTop < distBot ? distTop : distBot;
    const lv = clamp((v - vTop) / rowH, 0, 1);

    const rb = rowBlocks[rIdx];
    const rowOffset = y * sz;

    for (let x = 0; x < sz; x++) {
      const u = (x + 0.5) / sz;
      const uw = (u + rb.shift) % 1.0;

      let cIdx = rb.count - 1;
      for (let c = 0; c < rb.count; c++) {
        if (uw < rb.splits[c + 1]) {
          cIdx = c;
          break;
        }
      }
      const uLeft = rb.splits[cIdx];
      const uRight = rb.splits[cIdx + 1];
      const spanW = Math.max(0.05, uRight - uLeft);
      const distLeft = uw - uLeft;
      const distRight = uRight - uw;
      const distX = distLeft < distRight ? distLeft : distRight;
      const lu = clamp((uw - uLeft) / spanW, 0, 1);
      const blk = rb.blocks[cIdx];

      // 圆角倒棱板石 SDF（配手凿碎边微扰，杜绝生硬矢量矩形网格）
      const cr = blk.cornerR;
      const cx = cr - distX;
      const cy = cr - distY;
      const edgeDist = cx > 0 && cy > 0
        ? cr - Math.sqrt(cx * cx + cy * cy)
        : (distX < distY ? distX : distY);

      const macro = tileNoise(u, v, 8, 17);
      const grain = tileNoise(u, v, 32, 43);
      const fine = tileNoise(u, v, 64, 89);
      const pitN = tileNoise(u, v, 128, 151);

      const chip = (grain - 0.5) * 0.0024 + (fine - 0.5) * 0.0012;
      const groutEdge = mortarHalf + chip;
      const bevelW = baseBevel + (grain - 0.5) * 0.0022;

      const stoneMask = smoothstep(groutEdge, groutEdge + bevelW, edgeDist);
      const bevelDome = Math.sqrt(stoneMask);
      const creviceAO = smoothstep(groutEdge * 0.35, groutEdge + bevelW * 2.25, edgeDist);

      // 细微石灰岩凿痕、矿孔麻点与方解石微斑
      const pitDepth = pitN < 0.22 ? ((0.22 - pitN) / 0.22) * (0.45 + (1 - blk.wear) * 0.55) : 0;
      const chiselLine = Math.abs(Math.sin((lu * 9.0 + macro * 1.4) * Math.PI)) < 0.08 ? 0.25 : 0;
      const microSpeck = fine > 0.86 ? (fine - 0.86) * 2.6 : 0;

      // 高度场：深陷灰缝槽 vs 微微起伏且带微孔的手工切石面
      const tilt = (lu - 0.5) * blk.tiltX + (lv - 0.5) * blk.tiltY;
      const mortarH = 0.14 + grain * 0.07 + fine * 0.03;
      const stoneH = 0.72 + blk.elev + tilt + (macro - 0.5) * 0.055 + (grain - 0.5) * 0.048 - pitDepth * 0.11 - chiselLine * 0.025;
      height[rowOffset + x] = clamp(lerp(mortarH, stoneH, bevelDome), 0, 1);

      // 石面反照率：±10% 单砖冷暖微差 + 矿物颗粒 + 顶部受光倒棱/底边深缝压影
      const surfVar = (macro - 0.5) * 14 + (grain - 0.5) * 12 + (fine - 0.5) * 7;
      let sr = blk.r + surfVar - pitDepth * 19 - chiselLine * 6 + microSpeck * 9;
      let sg = blk.g + surfVar * 0.98 - pitDepth * 18 - chiselLine * 6 + microSpeck * 9;
      let sb = blk.b + surfVar * 0.96 - pitDepth * 16 - chiselLine * 5 + microSpeck * 10;

      const topLeftRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.1, Math.min(distTop, distLeft))) * stoneMask;
      const botRightRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.1, Math.min(distBot, distRight))) * stoneMask;
      const rimShift = topLeftRim * 9.5 - botRightRim * 10.5;
      // 凹陷灰缝边缘接触 AO（28% 压暗，落于 20–35% 规范区间）
      const aoFactor = 0.72 + creviceAO * 0.28;
      sr = (sr + rimShift) * aoFactor;
      sg = (sg + rimShift) * aoFactor;
      sb = (sb + rimShift * 1.03) * aoFactor;

      // 凹陷砂浆灰缝底色（较平均灰岩面压暗 ~31%，清晰透气不死黑）
      const mGrit = (grain - 0.5) * 14 + (fine - 0.5) * 9;
      const mr = 122 + mGrit;
      const mg = 127 + mGrit;
      const mb = 135 + mGrit * 1.04;

      const rCol = lerp(mr, sr, stoneMask);
      const gCol = lerp(mg, sg, stoneMask);
      const bCol = lerp(mb, sb, stoneMask);

      // 干爽白垩哑光粗糙度图（严格限定 0.74–0.92，彻底消灭塑料光泽！）
      //   行人略磨石面中心: 0.74–0.81
      //   手凿边缘与矿孔微凹: 0.82–0.88
      //   深陷灰缝槽: 0.89–0.92
      const centerWear = smoothstep(0.012, 0.042, edgeDist) * (0.45 + blk.wear * 0.55);
      const stoneRough = clamp(
        blk.roughBase - centerWear * 0.042 + (1.0 - macro) * 0.045 + (grain - 0.5) * 0.055 + pitDepth * 0.085 + (1.0 - creviceAO) * 0.068,
        0.74,
        0.89
      );
      const groutRough = clamp(0.902 + (fine - 0.5) * 0.026 + (1.0 - grain) * 0.012, 0.89, 0.92);
      const finalRough = clamp(lerp(groutRough, stoneRough, stoneMask), 0.74, 0.92);
      const roughByte = Math.round(finalRough * 255);

      const p = (rowOffset + x) << 2;
      mapDst[p] = clamp(Math.round(rCol), 0, 255);
      mapDst[p + 1] = clamp(Math.round(gCol), 0, 255);
      mapDst[p + 2] = clamp(Math.round(bCol), 0, 255);
      mapDst[p + 3] = 255;

      roughDst[p] = roughByte;
      roughDst[p + 1] = roughByte;
      roughDst[p + 2] = roughByte;
      roughDst[p + 3] = 255;
    }
  }

  // 3×3 无缝周期 Sobel 法线贴图 + 高度凹凸贴图（直接由精确浮点高度场生成）
  const normDst = normImg.data;
  const bumpDst = bumpImg.data;
  const sobelStrength = 3.6;
  for (let y = 0; y < sz; y++) {
    const ym = ((y - 1 + sz) & (sz - 1)) * sz;
    const y0 = y * sz;
    const yp = ((y + 1) & (sz - 1)) * sz;
    for (let x = 0; x < sz; x++) {
      const xm = (x - 1 + sz) & (sz - 1);
      const xp = (x + 1) & (sz - 1);
      const dX = (height[ym + xp] + 2 * height[y0 + xp] + height[yp + xp])
        - (height[ym + xm] + 2 * height[y0 + xm] + height[yp + xm]);
      const dY = (height[yp + xm] + 2 * height[yp + x] + height[yp + xp])
        - (height[ym + xm] + 2 * height[ym + x] + height[ym + xp]);
      const nx = -dX * sobelStrength;
      const ny = dY * sobelStrength;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);

      const p = (y0 + x) << 2;
      normDst[p] = clamp(Math.round((nx * invLen * 0.5 + 0.5) * 255), 0, 255);
      normDst[p + 1] = clamp(Math.round((ny * invLen * 0.5 + 0.5) * 255), 0, 255);
      normDst[p + 2] = clamp(Math.round((nz * invLen * 0.5 + 0.5) * 255), 0, 255);
      normDst[p + 3] = 255;

      const bVal = clamp(Math.round(height[y0 + x] * 255), 0, 255);
      bumpDst[p] = bVal;
      bumpDst[p + 1] = bVal;
      bumpDst[p + 2] = bVal;
      bumpDst[p + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  normCtx.putImageData(normImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  function wrapTex(canvas, isSrgb) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isSrgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    else if (!isSrgb && 'NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  return {
    map: wrapTex(mapC, true),
    roughnessMap: wrapTex(roughC, false),
    normalMap: wrapTex(normC, false),
    bumpMap: wrapTex(bumpC, false),
  };
}

/**
 * 8. 滨水石板街道世界空间潮湿边带着色器注入（零新增 Draw Call、零 transmission）：
 *    - 街道中段保持 0.74–0.92 干爽白垩哑光石灰岩质感
 *    - 南北运河岸缘（z ≈ -2.95 / +3.35）与 4 处有机水洼外沿自然毛细浸润暗化，粗糙度降至 0.12–0.24，
 *      与干爽路面形成鲜明物理质感层次，雨天再平滑向街心蔓延
 */
function applyWaterfrontFlagstoneWetMargins(THREE, mat, {
  northZ = -2.95,
  southZ = 3.35,
  wetRoughMin = 0.12,
  wetRoughMax = 0.24,
} = {}) {
  const uniforms = {
    uFlagRain: { value: 0.0 },
    uFlagNorthZ: { value: northZ },
    uFlagSouthZ: { value: southZ },
    uFlagWetRoughMin: { value: wetRoughMin },
    uFlagWetRoughMax: { value: wetRoughMax },
  };
  if (!mat || !mat.isMaterial) return uniforms;

  const prevCompile = typeof mat.onBeforeCompile === 'function' ? mat.onBeforeCompile : null;
  const prevCacheKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey : null;
  mat.customProgramCacheKey = () => {
    const base = prevCacheKey ? String(prevCacheKey.call(mat) || '') : (mat.type || 'MeshStandardMaterial');
    return base + '_town_flagstone_wetmargin_v1';
  };
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile.call(mat, shader, renderer);
    if (shader.fragmentShader.includes('/* TOWN_FLAGSTONE_WET_MARGIN */')) return;

    shader.uniforms.uFlagRain = uniforms.uFlagRain;
    shader.uniforms.uFlagNorthZ = uniforms.uFlagNorthZ;
    shader.uniforms.uFlagSouthZ = uniforms.uFlagSouthZ;
    shader.uniforms.uFlagWetRoughMin = uniforms.uFlagWetRoughMin;
    shader.uniforms.uFlagWetRoughMax = uniforms.uFlagWetRoughMax;

    if (shader.vertexShader.includes('#include <common>') && shader.vertexShader.includes('#include <project_vertex>')) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vFlagWorldPos;\n')
        .replace(
          '#include <project_vertex>',
          /* glsl */ `
          {
            vec4 flagLocal = vec4( transformed, 1.0 );
            #ifdef USE_BATCHING
              flagLocal = batchingMatrix * flagLocal;
            #endif
            #ifdef USE_INSTANCING
              flagLocal = instanceMatrix * flagLocal;
            #endif
            vFlagWorldPos = ( modelMatrix * flagLocal ).xyz;
          }
          #include <project_vertex>
          `
        );
    }

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      /* glsl */ `
      #include <common>
      /* TOWN_FLAGSTONE_WET_MARGIN */
      varying vec3 vFlagWorldPos;
      uniform float uFlagRain;
      uniform float uFlagNorthZ;
      uniform float uFlagSouthZ;
      uniform float uFlagWetRoughMin;
      uniform float uFlagWetRoughMax;

      float townFlagHash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float townFlagNoise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = townFlagHash21(i);
        float b = townFlagHash21(i + vec2(1.0, 0.0));
        float c = townFlagHash21(i + vec2(0.0, 1.0));
        float d = townFlagHash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      float townPuddleCollar(vec2 wp, vec2 center, vec2 radii, float jitter) {
        vec2 q = (wp - center) / radii;
        float ed = length(q) + jitter;
        return 1.0 - smoothstep(0.76, 1.48, ed);
      }
      `
    );

    if (shader.fragmentShader.includes('#include <color_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float townDampMask = 0.0;
        float townDampCore = 0.0;
        {
          vec2 wp = vFlagWorldPos.xz;
          float n1 = townFlagNoise2D(wp * 0.62);
          float n2 = townFlagNoise2D(wp * 1.68 + vec2(11.4, -7.2));
          float wavy = (n1 * 0.62 + n2 * 0.38 - 0.5) * 0.54;

          // 南北运河岸缘有机毛细潮湿边带（晴天仅保留紧贴水岸的克制潮线，雨天自然外扩）
          float dNorth = abs(wp.y - uFlagNorthZ);
          float dSouth = abs(wp.y - uFlagSouthZ);
          float marginSpan = mix(0.46, 1.05, uFlagRain);
          float northBand = 1.0 - smoothstep(0.08, marginSpan + wavy * 0.72, dNorth);
          float southBand = 1.0 - smoothstep(0.08, marginSpan - wavy * 0.72, dSouth);
          float canalMargin = clamp(max(northBand, southBand), 0.0, 1.0);

          // 仅在雨天(uFlagRain > 0.03)启用与 near.js 6 处有机积水镜面精准咬合的深色湿润石环，晴天严格零水洼零湿环！
          float rainGate = smoothstep(0.03, 0.22, uFlagRain);
          float pJit = (n2 - 0.5) * 0.24;
          float pc0 = townPuddleCollar(wp, vec2(-4.15, -1.35), vec2(1.16, 0.62), pJit);
          float pc1 = townPuddleCollar(wp, vec2( 3.95,  0.58), vec2(1.12, 0.60), -pJit);
          float pc2 = townPuddleCollar(wp, vec2(-1.95,  0.15), vec2(1.18, 0.58), pJit * 0.9);
          float pc3 = townPuddleCollar(wp, vec2( 1.95,  1.28), vec2(1.14, 0.56), -pJit * 0.9);
          float pc4 = townPuddleCollar(wp, vec2(-13.15, 1.18), vec2(1.20, 0.64), pJit * 0.85);
          float pc5 = townPuddleCollar(wp, vec2(10.55, -0.92), vec2(1.16, 0.62), -pJit * 0.85);
          float puddleMargin = clamp(max(max(max(pc0, pc1), max(pc2, pc3)), max(pc4, pc5)), 0.0, 1.0) * rainGate;

          // 三层明确干湿对比：干石哑光高凸区 -> 暗色毛细湿润边带 -> 有机镜面水洼（保留约 35% 较浅干哑光石面对比，绝不糊成一团）
          float rainPatch = smoothstep(0.46, 0.82, n1 * 0.62 + n2 * 0.38) * uFlagRain * 0.62;

          townDampMask = clamp(max(max(canalMargin * mix(0.68, 1.0, rainGate), puddleMargin), rainPatch), 0.0, 1.0);
          townDampCore = clamp(max(
            smoothstep(0.42, 0.95, canalMargin) * mix(0.65, 1.0, rainGate),
            max(smoothstep(0.32, 0.88, puddleMargin), rainPatch * 0.72)
          ), 0.0, 1.0);

          // 物理毛细吸水反照率显著压暗（暗色湿润边带 vs 干石哑光区清晰可读）
          diffuseColor.rgb *= mix(1.0, 0.56, townDampMask);
        }
        `
      );
    }

    if (shader.fragmentShader.includes('#include <roughnessmap_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        float townWetTarget = mix(uFlagWetRoughMax, uFlagWetRoughMin, townDampCore);
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor, townWetTarget), townDampMask);
        `
      );
    }
  };
  mat.needsUpdate = true;
  return uniforms;
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

export function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 克隆共享纹理以设定独立 repeat，绝不把 worldTex / texLib 原缓存直接塞进 tracker.tex()
  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex) return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链读取 PBR normalMap / roughnessMap（优先 tex.userData，平滑回退 worldTex.normals / roughness）
  function pickNormal(srcTex, fallbackKey, rx = 1, ry = 1) {
    const raw = srcTex?.userData?.normalMap || srcTex?.normalMap || worldTex?.normals?.[fallbackKey] || null;
    return raw ? cloneTex(raw, rx, ry) : null;
  }
  function pickRough(srcTex, fallbackKey, rx = 1, ry = 1) {
    const raw = srcTex?.userData?.roughnessMap || srcTex?.roughnessMap || worldTex?.roughness?.[fallbackKey] || null;
    return raw ? cloneTex(raw, rx, ry) : null;
  }

  // 规整 ExtrudeGeometry 世界尺度 UV，防止石材/半木构纹理在挤出面上过度拉伸或密铺
  function normalizeExtrudeUV(geo, scaleU = 0.28, scaleV = 0.28) {
    const uv = geo.attributes && geo.attributes.uv;
    if (!uv) return geo;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * scaleU, uv.getY(i) * scaleV);
    }
    uv.needsUpdate = true;
    return geo;
  }

  // 安全延迟事件队列（由 update 驱动，dispose 时清空，杜绝泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 公用 PBR 材质库（滨水错缝石灰岩板石：20–35% 凹陷灰缝 AO + ±10% 单石冷暖微差 + 干态 0.74–0.92 白垩哑光 vs 岸缘/洼沿 0.12–0.24 潮湿对比，零塑料光泽！）
  const flagstoneSuite = createWaterfrontFlagstoneSuite(THREE, tracker, { repeatX: 18, repeatY: 2.1, seed: 48271 });
  const cobbleBase = flagstoneSuite ? null : worldTex.wetCobble();
  const plazaCobbleMap = flagstoneSuite ? flagstoneSuite.map : cloneTex(cobbleBase.map, 18, 2.1);
  const plazaCobbleRough = flagstoneSuite ? flagstoneSuite.roughnessMap : cloneTex(cobbleBase.roughnessMap, 18, 2.1);
  const plazaCobbleNorm = flagstoneSuite ? flagstoneSuite.normalMap : pickNormal(cobbleBase.map, 'cobble', 18, 2.1);
  const plazaCobbleBump = flagstoneSuite
    ? flagstoneSuite.bumpMap
    : (cobbleBase?.bumpMap ? cloneTex(cobbleBase.bumpMap, 18, 2.1) : null);
  const plazaFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: flagstoneSuite ? 0xe6ecf4 : 0xd8e2f0,
    map: plazaCobbleMap,
    normalMap: plazaCobbleNorm,
    normalScale: new THREE.Vector2(1.16, 1.16),
    ...(plazaCobbleBump ? { bumpMap: plazaCobbleBump, bumpScale: 0.026 } : {}),
    roughnessMap: plazaCobbleRough,
    roughness: flagstoneSuite ? 1.0 : 0.86, // 挂接 0.74–0.92 干态粗糙度图时保持 1.0 避免双重相乘变塑料
    metalness: 0.03,
    envMapIntensity: 0.34,
  }));
  const plazaWetMarginUniforms = applyWaterfrontFlagstoneWetMargins(THREE, plazaFloorMat, {
    northZ: -2.95,
    southZ: 3.35,
    wetRoughMin: 0.12,
    wetRoughMax: 0.24,
  });

  // 运河石堤南北路缘切石压顶（与板石路面统一白垩哑光石灰岩质感，告别高光塑料长条）
  const quayCurbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce4ef,
    map: flagstoneSuite ? cloneTex(flagstoneSuite.map, 24, 0.35) : cloneTex(cobbleBase.map, 24, 0.35),
    normalMap: flagstoneSuite ? cloneTex(flagstoneSuite.normalMap, 24, 0.35) : pickNormal(cobbleBase.map, 'cobble', 24, 0.35),
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: flagstoneSuite ? cloneTex(flagstoneSuite.roughnessMap, 24, 0.35) : cloneTex(cobbleBase.roughnessMap, 24, 0.35),
    roughness: flagstoneSuite ? 1.0 : 0.86,
    metalness: 0.03,
    envMapIntensity: 0.34,
  }));

  const porcelainSrc = worldTex.stoneWall('porcelain');
  const porcelainStoneMap = cloneTex(porcelainSrc, 3.2, 2.6);
  const chapelStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6edf7,
    map: porcelainStoneMap,
    normalMap: pickNormal(porcelainSrc, 'ashlar', 3.2, 2.6),
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughnessMap: pickRough(porcelainSrc, 'ashlar', 3.2, 2.6),
    roughness: 0.68,
    metalness: 0.06,
  }));

  const quaySrc = worldTex.stoneWall('dark');
  const quayStoneMap = cloneTex(quaySrc, 24, 1.35);
  const quayStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa6ba,
    map: quayStoneMap,
    normalMap: pickNormal(quaySrc, 'ashlar', 24, 1.35),
    normalScale: new THREE.Vector2(1.18, 1.18),
    roughnessMap: pickRough(quaySrc, 'ashlar', 24, 1.35),
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));

  const plinthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e99ad,
    map: cloneTex(quaySrc, 3.2, 0.65),
    normalMap: pickNormal(quaySrc, 'ashlar', 3.2, 0.65),
    normalScale: new THREE.Vector2(0.76, 0.76),
    roughnessMap: pickRough(quaySrc, 'ashlar', 3.2, 0.65),
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));

  // 运河护岸壁与涉水石墩物理毛细湿岸着色器（水面 y=-0.52 以上 0.44m 处有机变暗 + 0.16 湿润光泽，y>=+0.05 建筑勒脚严格保持干爽白垩哑光！）
  if (typeof H.applyWetShoreShader === 'function') {
    const townWetShoreCfg = {
      waterY: -0.52,
      above: 0.44,
      below: 0.28,
      darken: 0.50,
      wetRoughness: 0.16,
      mossColor: 0x22403a,
      mossStrength: 0.22,
      noiseAmp: 0.065,
      noiseFreq: 0.72,
    };
    H.applyWetShoreShader(quayStoneMat, Object.assign({ cacheTag: 'town_quay' }, townWetShoreCfg));
    H.applyWetShoreShader(plinthStoneMat, Object.assign({ cacheTag: 'town_plinth' }, townWetShoreCfg));
  }

  const warmSrc = worldTex.stoneWall('warm');
  const warmStoneMap = cloneTex(warmSrc, 2.2, 1.4);
  const warmStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2d8c8,
    map: warmStoneMap,
    normalMap: pickNormal(warmSrc, 'ashlar', 2.2, 1.4),
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: pickRough(warmSrc, 'ashlar', 2.2, 1.4),
    roughness: 0.74,
    metalness: 0.05,
  }));

  // 纯净整石雪瓷大理石 & 浅暖精雕石灰石（零砖缝网格，专供全场景柱廊、拱券、凉亭柱、喷泉与雕像基座）
  const rawCarvedMarble = worldTex?.carvedMarble?.();
  const carvedMarbleSrc = rawCarvedMarble?.isTexture ? rawCarvedMarble : (rawCarvedMarble?.map || null);
  const carvedMarbleNorm = rawCarvedMarble?.userData?.normalMap || rawCarvedMarble?.normalMap || texLib?.marble?.normalMap || worldTex?.normals?.marble || worldTex?.normals?.plaster || null;
  const carvedMarbleRough = rawCarvedMarble?.userData?.roughnessMap || rawCarvedMarble?.roughnessMap || texLib?.marble?.roughnessMap || worldTex?.roughness?.marble || worldTex?.roughness?.plaster || null;

  const rawCarvedLimestone = worldTex?.carvedLimestone?.();
  const carvedLimestoneSrc = rawCarvedLimestone?.isTexture ? rawCarvedLimestone : (rawCarvedLimestone?.map || null);
  const carvedLimestoneNorm = rawCarvedLimestone?.userData?.normalMap || rawCarvedLimestone?.normalMap || carvedMarbleNorm || null;
  const carvedLimestoneRough = rawCarvedLimestone?.userData?.roughnessMap || rawCarvedLimestone?.roughnessMap || carvedMarbleRough || null;

  const voussoirLightMap = carvedMarbleSrc || createCarvedLimestoneTex(THREE, tracker, {
    baseRGB: [226, 233, 242],
    warmShift: -1,
    seed: 4109,
  });
  const voussoirWarmMap = carvedLimestoneSrc || createCarvedLimestoneTex(THREE, tracker, {
    baseRGB: [222, 212, 194],
    warmShift: 3,
    seed: 7321,
  });

  const whiteMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: carvedMarbleSrc ? 0xf3f7fc : 0xe8eff8,
    map: voussoirLightMap,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: carvedMarbleRough,
    roughness: 0.44,
    metalness: 0.05,
  }));

  const voussoirLightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: carvedMarbleSrc ? 0xf0f5fb : 0xe8eff7,
    map: voussoirLightMap,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: carvedMarbleRough,
    roughness: 0.50,
    metalness: 0.05,
  }));

  const voussoirWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: carvedLimestoneSrc ? 0xf2e9da : 0xeee6d8,
    map: voussoirWarmMap,
    normalMap: carvedLimestoneNorm,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: carvedLimestoneRough,
    roughness: 0.58,
    metalness: 0.04,
  }));

  const quoinStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3eaf4,
    map: carvedLimestoneSrc || voussoirLightMap,
    normalMap: carvedLimestoneNorm,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: carvedLimestoneRough,
    roughness: 0.56,
    metalness: 0.05,
  }));

  const vaultInteriorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0e6f0,
    map: carvedLimestoneSrc || voussoirWarmMap,
    normalMap: carvedLimestoneNorm,
    normalScale: new THREE.Vector2(0.40, 0.40),
    roughnessMap: carvedLimestoneRough,
    emissive: new THREE.Color(0x5b442d),
    emissiveIntensity: 0.24,
    roughness: 0.66,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));

  const slateSrc = worldTex.slateRoof('#243b67');
  const slateRoofMap = cloneTex(slateSrc, 3.2, 2.0);
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b5990,
    map: slateRoofMap,
    normalMap: pickNormal(slateSrc, 'ashlar', 3.2, 2.0),
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: pickRough(slateSrc, 'ashlar', 3.2, 2.0),
    roughness: 0.56,
    metalness: 0.16,
  }));

  const patinaCopperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2d7f6c,
    normalMap: pickNormal(null, 'iron', 2.4, 2.4),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: pickRough(null, 'iron', 2.4, 2.4),
    roughness: 0.44,
    metalness: 0.52,
  }));

  const bronzeBellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa28040,
    normalMap: pickNormal(null, 'iron', 2.0, 2.0),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: pickRough(null, 'iron', 2.0, 2.0),
    roughness: 0.36,
    metalness: 0.84,
  }));

  const woodDarkBase = worldTex.woodPlanks('dark');
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2619,
    map: cloneTex(woodDarkBase.map, 2, 2),
    normalMap: pickNormal(woodDarkBase.map, 'walnut', 2, 2),
    normalScale: new THREE.Vector2(0.66, 0.66),
    roughnessMap: pickRough(woodDarkBase.map, 'walnut', 2, 2),
    roughness: 0.74,
    metalness: 0.05,
  }));

  const shutterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b5978,
    map: cloneTex(woodDarkBase.map, 1.5, 1.5),
    normalMap: pickNormal(woodDarkBase.map, 'walnut', 1.5, 1.5),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.68,
    metalness: 0.06,
  }));

  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f291c,
    map: cloneTex(texLib?.darkBark?.map || woodDarkBase.map, 2.0, 1.0),
    normalMap: cloneTex(texLib?.darkBark?.normalMap || woodDarkBase.map?.userData?.normalMap || worldTex?.normals?.walnut, 2.0, 1.0),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: cloneTex(texLib?.darkBark?.roughnessMap || worldTex?.roughness?.walnut, 2.0, 1.0),
    roughness: 0.84,
    metalness: 0.03,
  }));

  // 银白白桦横纹树皮 PBR（专供前景白桦探枝，清晰凸显银白树皮与炭黑横纹特征）
  const rawBirchBark = typeof worldTex?.bark === 'function' ? worldTex.bark('birch') : null;
  const birchBarkSrc = rawBirchBark?.isTexture ? rawBirchBark : (rawBirchBark?.map || null);
  const silverBirchBarkMat = birchBarkSrc
    ? tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf0f6,
      map: cloneTex(birchBarkSrc, 2.2, 1.0),
      normalMap: pickNormal(birchBarkSrc, 'bark', 2.2, 1.0),
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughnessMap: pickRough(birchBarkSrc, 'bark', 2.2, 1.0),
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.36,
    }))
    : darkBarkMat;

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2532,
    normalMap: pickNormal(null, 'iron', 2.0, 2.0),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: pickRough(null, 'iron', 2.0, 2.0),
    roughness: 0.36,
    metalness: 0.86,
  }));

  const brassGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4bf66,
    normalMap: pickNormal(null, 'iron', 1.6, 1.6),
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.28,
    metalness: 0.86,
  }));

  const terracottaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa14f38,
    normalMap: pickNormal(null, 'plaster', 1.5, 1.5),
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.78,
    metalness: 0.04,
  }));

  const warmWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(true),
    emissiveMap: worldTex.windowPanes(true),
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.9,
    roughness: 0.18,
  }));

  const coolWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(false),
    emissiveMap: worldTex.windowPanes(false),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.75,
    roughness: 0.16,
  }));

  const tunnelSconceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe8ba,
    emissive: new THREE.Color(0xffad42),
    emissiveIntensity: 0.78,
    roughness: 0.18,
  }));

  const sainteChapelleGlass = worldTex?.stainedGlass?.('cobalt') || null;
  const chapelTympanumTex = sainteChapelleGlass || createChapelTympanumTex(THREE, tracker);
  const chapelTympanumEmissive = chapelTympanumTex?.userData?.emissiveMap || chapelTympanumTex;
  const sanctuaryGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chapelTympanumTex,
    emissiveMap: chapelTympanumEmissive,
    emissive: new THREE.Color(sainteChapelleGlass ? 0xe0f2fe : 0xffd27d),
    emissiveIntensity: 1.05,
    normalMap: chapelTympanumTex?.userData?.normalMap || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: chapelTympanumTex?.userData?.roughnessMap || null,
    roughness: 0.16,
    metalness: 0.12,
    transparent: !sainteChapelleGlass,
    alphaTest: sainteChapelleGlass ? 0 : 0.15,
  }));

  const htSrcA = worldTex.halfTimberWall('#efe5d0', '#3a271c');
  const halfTimberA = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTex(htSrcA, 1.8, 1.5),
    normalMap: pickNormal(htSrcA, 'plaster', 1.8, 1.5),
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: pickRough(htSrcA, 'plaster', 1.8, 1.5),
    roughness: 0.76,
  }));

  const htSrcB = worldTex.halfTimberWall('#f3e8d2', '#422c1e');
  const halfTimberB = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTex(htSrcB, 1.6, 1.4),
    normalMap: pickNormal(htSrcB, 'plaster', 1.6, 1.4),
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: pickRough(htSrcB, 'plaster', 1.6, 1.4),
    roughness: 0.78,
  }));

  const clockStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe4f0,
    map: cloneTex(porcelainSrc, 1.6, 4.2),
    normalMap: pickNormal(porcelainSrc, 'ashlar', 1.6, 4.2),
    normalScale: new THREE.Vector2(0.54, 0.54),
    roughnessMap: pickRough(porcelainSrc, 'ashlar', 1.6, 4.2),
    roughness: 0.66,
    metalness: 0.07,
  }));

  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c1f16,
    normalMap: pickNormal(null, 'plaster', 2, 2),
    roughness: 0.94,
    metalness: 0.02,
  }));

  const foliageBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f6f3b,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));

  /* ==========================================================================
   * 精雕建筑模块化构造器：哥特拱券/拱心石/三重拱线/簇柱/隅石/齿饰檐口/半木构山墙与花窗
   * ========================================================================== */

  // 1. 哥特尖拱二次贝塞尔曲线解析采样（返回位置与朝外法向量）
  function sampleGothicArchPoint(halfW, springY, apexY, side, t) {
    const rise = apexY - springY;
    const x0 = side * halfW;
    const y0 = springY;
    const x1 = side * halfW;
    const y1 = springY + rise * 0.62;
    const x2 = 0;
    const y2 = apexY;
    const omt = 1 - t;
    const x = omt * omt * x0 + 2 * omt * t * x1 + t * t * x2;
    const y = omt * omt * y0 + 2 * omt * t * y1 + t * t * y2;
    const dx = 2 * omt * (x1 - x0) + 2 * t * (x2 - x1);
    const dy = 2 * omt * (y1 - y0) + 2 * t * (y2 - y1);
    const len = Math.hypot(dx, dy) || 1;
    // side = -1 时切线向右上，法向(-dy, dx)朝外左上；side = +1 时切线向左上，法向(dy, -dx)朝外右上
    const nx = side < 0 ? -dy / len : dy / len;
    const ny = side < 0 ? dx / len : -dx / len;
    return { x, y, nx, ny, angle: Math.atan2(ny, nx) - Math.PI * 0.5 };
  }

  // 构建封闭 U 形哥特尖拱挤压几何体（带倒角与规整 UV）
  function makeGothicArchExtrudeGeo(innerHalfW, outerHalfW, springY, innerApexY, outerApexY, depth, bevel = 0.032) {
    const inRise = innerApexY - springY;
    const outRise = outerApexY - springY;
    const sh = new THREE.Shape();
    sh.moveTo(-outerHalfW, 0);
    sh.lineTo(-outerHalfW, springY);
    sh.quadraticCurveTo(-outerHalfW, springY + outRise * 0.62, 0, outerApexY);
    sh.quadraticCurveTo(outerHalfW, springY + outRise * 0.62, outerHalfW, springY);
    sh.lineTo(outerHalfW, 0);
    sh.lineTo(innerHalfW, 0);
    sh.lineTo(innerHalfW, springY);
    sh.quadraticCurveTo(innerHalfW, springY + inRise * 0.62, 0, innerApexY);
    sh.quadraticCurveTo(-innerHalfW, springY + inRise * 0.62, -innerHalfW, springY);
    sh.lineTo(-innerHalfW, 0);
    sh.closePath();

    const geo = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2,
      curveSegments: 22,
    });
    geo.translate(0, 0, -depth * 0.5);
    return tracker.geo(normalizeExtrudeUV(geo, 0.28, 0.28));
  }

  // 共享倒角楔形石拱券基础几何体与徽章拱心石几何体工厂
  function makeVoussoirGeo(bottomW, topW, radialH, depth) {
    const sh = new THREE.Shape();
    sh.moveTo(-bottomW * 0.5, 0);
    sh.lineTo(bottomW * 0.5, 0);
    sh.lineTo(topW * 0.5, radialH);
    sh.lineTo(-topW * 0.5, radialH);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -depth * 0.5);
    return tracker.geo(normalizeExtrudeUV(geo, 0.65, 0.65));
  }

  const heraldicShieldShape = new THREE.Shape();
  heraldicShieldShape.moveTo(0, -0.22);
  heraldicShieldShape.quadraticCurveTo(0.17, -0.10, 0.16, 0.14);
  heraldicShieldShape.lineTo(0, 0.19);
  heraldicShieldShape.lineTo(-0.16, 0.14);
  heraldicShieldShape.quadraticCurveTo(-0.17, -0.10, 0, -0.22);
  heraldicShieldShape.closePath();
  const heraldicShieldGeo = tracker.geo(new THREE.ExtrudeGeometry(heraldicShieldShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  heraldicShieldGeo.translate(0, 0, -0.03);

  // 2. 连续精雕哥特拱券线脚 + 细腻倒角石砌楔石（凹凸起伏严格控制在 2~3.5cm，彻底告别锯齿肥皂块）+ 徽章拱心石
  function addRadialVoussoirsAndKeystone(parent, {
    innerHalfW,
    radialH = 0.34,
    springY,
    apexY,
    zPos = 0,
    depth = 0.22,
    countPerSide = 8,
    withKeystone = true,
    keystoneScale = 1.0,
  }) {
    // (a) 连续贴合拱弧的实体石砌底圈（消除石块间锯齿暗缝）
    const bedGeo = makeGothicArchExtrudeGeo(
      innerHalfW,
      innerHalfW + radialH,
      springY,
      apexY,
      apexY + radialH * 1.04,
      depth,
      0.018
    );
    const bedMesh = new THREE.Mesh(bedGeo, voussoirLightMat);
    bedMesh.position.z = zPos;
    bedMesh.castShadow = true;
    bedMesh.receiveShadow = true;
    parent.add(bedMesh);

    // (b) 外缘精雕连续滴水石线（Hood-mould 连续贴合外弧，轮廓干净利落）
    const hoodGeo = makeGothicArchExtrudeGeo(
      innerHalfW + radialH - 0.01,
      innerHalfW + radialH + 0.055,
      springY,
      apexY + radialH * 1.02,
      apexY + radialH * 1.02 + 0.06,
      depth + 0.04,
      0.012
    );
    const hoodMesh = new THREE.Mesh(hoodGeo, whiteMarbleMat);
    hoodMesh.position.z = zPos + 0.012;
    parent.add(hoodMesh);

    // (c) 沿拱弧精确按弦长密铺的细腻倒角浮雕楔石（仅 2~3cm 精致凹凸起伏，绝无歪斜外凸乐高块）
    const tStart = 0.03;
    const tEnd = withKeystone ? 0.86 : 0.96;
    const sampleCount = Math.max(4, countPerSide);
    const arcPts = [];
    for (let i = 0; i <= sampleCount; i++) {
      const t = tStart + (i / sampleCount) * (tEnd - tStart);
      arcPts.push(sampleGothicArchPoint(innerHalfW, springY, apexY, 1, t));
    }
    let avgChord = 0;
    for (let i = 0; i < sampleCount; i++) {
      avgChord += Math.hypot(arcPts[i + 1].x - arcPts[i].x, arcPts[i + 1].y - arcPts[i].y);
    }
    avgChord = (avgChord / sampleCount) || (radialH * 0.65);

    const makeFlushVoussoirGeo = (wBot, wTop, hRad, dSlab) => {
      const sh = new THREE.Shape();
      sh.moveTo(-wBot * 0.5, 0);
      sh.lineTo(wBot * 0.5, 0);
      sh.lineTo(wTop * 0.5, hRad);
      sh.lineTo(-wTop * 0.5, hRad);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, {
        depth: dSlab,
        bevelEnabled: true,
        bevelThickness: 0.010,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      g.translate(0, 0, -dSlab * 0.5);
      return tracker.geo(normalizeExtrudeUV(g, 0.72, 0.72));
    };

    const vWBot = avgChord * 0.90;
    const vWTop = avgChord * 1.02;
    const vGeoFlush = makeFlushVoussoirGeo(vWBot, vWTop, radialH * 0.94, depth + 0.022);
    const vGeoRelief = makeFlushVoussoirGeo(vWBot, vWTop * 1.02, radialH * 0.98, depth + 0.038);

    for (const side of [-1, 1]) {
      for (let i = 0; i < sampleCount; i++) {
        const tMid = tStart + ((i + 0.5) / sampleCount) * (tEnd - tStart);
        const pt = sampleGothicArchPoint(innerHalfW, springY, apexY, side, tMid);
        const isRaised = i % 2 === 1;
        const m = new THREE.Mesh(
          isRaised ? vGeoRelief : vGeoFlush,
          (i + (side > 0 ? 1 : 0)) % 2 === 0 ? voussoirLightMat : voussoirWarmMat
        );
        m.position.set(pt.x, pt.y, zPos + (isRaised ? 0.012 : 0.004));
        m.rotation.z = pt.angle;
        m.castShadow = true;
        m.receiveShadow = true;
        parent.add(m);
      }
    }

    if (withKeystone) {
      const kg = new THREE.Group();
      kg.position.set(0, apexY - 0.03, zPos + 0.032);
      kg.scale.setScalar(keystoneScale);
      const kGeo = makeFlushVoussoirGeo(radialH * 0.64, radialH * 0.94, radialH * 1.24, depth + 0.065);
      const kBody = new THREE.Mesh(kGeo, voussoirWarmMat);
      kBody.castShadow = true;
      const kCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(radialH * 1.08, 0.062, depth + 0.095)), whiteMarbleMat);
      kCap.position.set(0, radialH * 1.27, 0.006);
      // 正面浅浮雕哥特盾徽 + 鎏金星芒徽记
      const shield = new THREE.Mesh(heraldicShieldGeo, whiteMarbleMat);
      shield.scale.setScalar(0.84);
      shield.position.set(0, radialH * 0.64, (depth + 0.065) * 0.5 + 0.018);
      const starV = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), brassGoldMat);
      starV.scale.set(0.56, 1.28, 0.34);
      starV.position.set(0, radialH * 0.64, (depth + 0.065) * 0.5 + 0.048);
      const starH = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), brassGoldMat);
      starH.scale.set(1.18, 0.50, 0.34);
      starH.position.set(0, radialH * 0.64, (depth + 0.065) * 0.5 + 0.048);
      kg.add(kBody, kCap, shield, starV, starH);
      parent.add(kg);
    }
  }

  // 3. 三重阶梯内凹拱线（Triple-Stepped Recessed Archivolts）
  function addTripleRecessedArchivolts(parent, {
    innerHalfW,
    ringStepW = 0.14,
    springY,
    innerApexY,
    zFront = 0.5,
    stepDepth = 0.22,
  }) {
    const mats = [voussoirLightMat, whiteMarbleMat, quoinStoneMat];
    for (let s = 0; s < 3; s++) {
      const inW = innerHalfW + (2 - s) * ringStepW;
      const outW = inW + ringStepW + 0.04;
      const inAp = innerApexY + (2 - s) * ringStepW * 1.06;
      const outAp = inAp + ringStepW * 1.12;
      const zPos = zFront - s * stepDepth * 0.88;
      const geo = makeGothicArchExtrudeGeo(inW, outW, springY, inAp, outAp, stepDepth, 0.024);
      const mesh = new THREE.Mesh(geo, mats[s % mats.length]);
      mesh.position.z = zPos;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
    // 顶部细鎏金滴水嵌线（Hood-mould gold fillet）
    const goldGeo = makeGothicArchExtrudeGeo(
      innerHalfW + ringStepW * 3.02,
      innerHalfW + ringStepW * 3.24,
      springY,
      innerApexY + ringStepW * 3.24,
      innerApexY + ringStepW * 3.48,
      0.07,
      0.01
    );
    const goldTrim = new THREE.Mesh(goldGeo, brassGoldMat);
    goldTrim.position.z = zFront + stepDepth * 0.42;
    parent.add(goldTrim);
  }

  // 4. 两侧簇柱壁柱与雕花柱头（Clustered Engaged Pilasters + Carved Gothic Capitals）
  const capitalLathePts = [
    new THREE.Vector2(0.12, 0.00),
    new THREE.Vector2(0.15, 0.04),
    new THREE.Vector2(0.13, 0.09),
    new THREE.Vector2(0.17, 0.19),
    new THREE.Vector2(0.24, 0.29),
    new THREE.Vector2(0.26, 0.34),
    new THREE.Vector2(0.22, 0.36),
  ];
  const bellCapitalGeo = tracker.geo(new THREE.LatheGeometry(capitalLathePts, 12));
  const crocketBudGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));

  function addClusteredPilasterWithCapital(parent, { x, yBase = 0, height = 2.7, zPos = 0, scale = 1.0 }) {
    const pg = new THREE.Group();
    pg.position.set(x, yBase, zPos);
    pg.scale.set(scale, 1, scale);

    // 双阶柱础与环座
    const pl1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.22, 0.44)), quoinStoneMat);
    pl1.position.y = 0.11;
    const pl2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.16, 0.36)), whiteMarbleMat);
    pl2.position.y = 0.30;
    const baseTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.17, 0.042, 8, 14)), whiteMarbleMat);
    baseTorus.rotation.x = Math.PI * 0.5;
    baseTorus.position.set(0, 0.41, 0.04);
    pg.add(pl1, pl2, baseTorus);

    // 主柱 + 两侧附壁细柱（簇柱）
    const shaftH = Math.max(0.6, height - 0.78);
    const shaftY = 0.42 + shaftH * 0.5;
    const backPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, shaftH, 0.22)), quoinStoneMat);
    backPier.position.set(0, shaftY, -0.06);
    const mainCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.138, shaftH, 12)), whiteMarbleMat);
    mainCol.position.set(0, shaftY, 0.06);
    mainCol.castShadow = true;
    const sideColGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, shaftH, 10));
    const sideL = new THREE.Mesh(sideColGeo, voussoirWarmMat);
    sideL.position.set(-0.155, shaftY, 0.02);
    const sideR = new THREE.Mesh(sideColGeo, voussoirWarmMat);
    sideR.position.set(0.155, shaftY, 0.02);
    pg.add(backPier, mainCol, sideL, sideR);

    // 雕花钟形柱头 + 鎏金颈环 + 四角卷叶凸饰 + 顶板
    const capY = 0.42 + shaftH;
    const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.026, 6, 14)), brassGoldMat);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.set(0, capY + 0.01, 0.05);
    const bellCap = new THREE.Mesh(bellCapitalGeo, whiteMarbleMat);
    bellCap.position.set(0, capY, 0.04);
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bud = new THREE.Mesh(crocketBudGeo, voussoirWarmMat);
      bud.position.set(Math.cos(ca) * 0.19, capY + 0.21, 0.04 + Math.sin(ca) * 0.19);
      bud.scale.set(1.0, 1.35, 1.0);
      pg.add(bud);
    }
    const abacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.11, 0.46)), whiteMarbleMat);
    abacus.position.set(0, capY + 0.37, 0.02);
    pg.add(neckRing, bellCap, abacus);

    parent.add(pg);
  }

  // 5. 墙角精雕倒角平砌隅石（细密灰缝 + 2~3cm 细腻起伏，彻底杜绝肥皂块凸出）
  function makeBeveledQuoinGeo(w, h, d) {
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.5, -h * 0.5);
    sh.lineTo(w * 0.5, -h * 0.5);
    sh.lineTo(w * 0.5, h * 0.5);
    sh.lineTo(-w * 0.5, h * 0.5);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: d,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    g.translate(0, 0, -d * 0.5);
    return tracker.geo(normalizeExtrudeUV(g, 0.75, 0.75));
  }
  const quoinLongGeo = makeBeveledQuoinGeo(0.24, 0.285, 0.14);
  const quoinShortGeo = makeBeveledQuoinGeo(0.18, 0.285, 0.17);
  function addQuoinCornerColumn(parent, { x, yBase = 0.24, height = 4.2, zPos = 0, sideSign = 1, stepH = 0.30 }) {
    const rows = Math.max(2, Math.floor(height / stepH));
    const scaleY = (stepH - 0.012) / 0.285;
    for (let r = 0; r < rows; r++) {
      const isLong = r % 2 === 0;
      const q = new THREE.Mesh(isLong ? quoinLongGeo : quoinShortGeo, isLong ? quoinStoneMat : voussoirWarmMat);
      q.scale.set(1, scaleY, 1);
      const xOff = isLong ? -sideSign * 0.04 : -sideSign * 0.015;
      q.position.set(x + xOff, yBase + (r + 0.5) * stepH, zPos);
      q.castShadow = true;
      q.receiveShadow = true;
      parent.add(q);
    }
  }

  // 6. 顶部齿饰檐口（Stepped Dentil Cornice）
  const dentilBlockGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.13, 0.15));
  function addDentilCorniceBand(parent, { y, width, depth, zCenter = 0, withParapet = false, withFinials = false }) {
    const cg = new THREE.Group();
    cg.position.set(0, y, zCenter);
    const architrave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.18, 0.14, depth + 0.18)), whiteMarbleMat);
    architrave.position.y = 0;
    const dentilCount = Math.max(4, Math.floor(width / 0.22));
    const span = width - 0.16;
    for (let i = 0; i < dentilCount; i++) {
      const dx = -span * 0.5 + (i / Math.max(1, dentilCount - 1)) * span;
      const dF = new THREE.Mesh(dentilBlockGeo, voussoirWarmMat);
      dF.position.set(dx, 0.13, depth * 0.5 + 0.08);
      const dB = new THREE.Mesh(dentilBlockGeo, voussoirWarmMat);
      dB.position.set(dx, 0.13, -(depth * 0.5 + 0.08));
      cg.add(dF, dB);
    }
    const corona = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.44, 0.16, depth + 0.44)), whiteMarbleMat);
    corona.position.y = 0.26;
    corona.castShadow = true;
    const goldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.34, 0.04, depth + 0.34)), brassGoldMat);
    goldEdge.position.y = 0.18;
    cg.add(architrave, corona, goldEdge);

    if (withParapet) {
      const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.24, 0.10, depth * 0.42)), whiteMarbleMat);
      coping.position.y = 0.56;
      cg.add(coping);
      const postCount = Math.max(5, Math.floor(width / 0.48));
      const balGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.055, 0.24, 6));
      for (let i = 0; i < postCount; i++) {
        const bx = -(width * 0.45) + (i / Math.max(1, postCount - 1)) * (width * 0.90);
        const bal = new THREE.Mesh(balGeo, voussoirLightMat);
        bal.position.set(bx, 0.43, depth * 0.14);
        cg.add(bal);
      }
    }
    if (withFinials) {
      [-width * 0.46, width * 0.46].forEach((fx) => {
        const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.28, 0.32)), whiteMarbleMat);
        plinth.position.set(fx, 0.48, 0);
        const obelisk = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.72, 4)), slateRoofMat);
        obelisk.rotation.y = Math.PI * 0.25;
        obelisk.position.set(fx, 0.96, 0);
        const tip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), brassGoldMat);
        tip.position.set(fx, 1.38, 0);
        cg.add(plinth, obelisk, tip);
      });
    }
    parent.add(cg);
  }

  // 7. 半木构凹进式 3D 木格花窗 + 百叶木窗扇 + 弧形锻铁立体花篮（彻底消灭长方砖花块！）
  const petalGeo = tracker.geo(new THREE.SphereGeometry(0.068, 6, 5));
  const leafBladeGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.18, 4));
  function addRecessedHalfTimberWindow(parent, {
    x,
    y,
    z,
    w = 1.08,
    h = 1.36,
    glassMat = warmWindowMat,
    flowerPalette = [0xec4899, 0xa855f7, 0xfef08a],
    hasShutters = true,
    hasBasket = true,
  }) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);

    // 深凹窗套外框（顶楣 + 两侧木框 + 突出石窗台）
    const recessBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.14)), darkOakMat);
    recessBox.position.z = -0.02;
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.30, 0.14, 0.22)), darkOakMat);
    lintel.position.set(0, h * 0.5 + 0.08, 0.04);
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.28, 0.13, 0.28)), warmStoneMat);
    sill.position.set(0, -h * 0.5 - 0.06, 0.08);
    // 左右内侧窗套边柱
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.11, h + 0.08, 0.18));
    const jambL = new THREE.Mesh(jambGeo, darkOakMat);
    jambL.position.set(-w * 0.5 - 0.04, 0, 0.03);
    const jambR = new THREE.Mesh(jambGeo, darkOakMat);
    jambR.position.set(w * 0.5 + 0.04, 0, 0.03);

    // 真正凹进的玻璃窗面 + 突出 3D 十字木格窗棂
    const glass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w - 0.08, h - 0.08)), glassMat);
    glass.position.z = 0.058;
    const mullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, h - 0.04, 0.06)), darkOakMat);
    mullionV.position.z = 0.085;
    const transomH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.04, 0.065, 0.06)), darkOakMat);
    transomH.position.set(0, h * 0.12, 0.085);
    const transomLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.04, 0.04, 0.05)), darkOakMat);
    transomLow.position.set(0, -h * 0.22, 0.085);
    wg.add(recessBox, lintel, sill, jambL, jambR, glass, mullionV, transomH, transomLow);

    // 左右外开百叶木窗扇（带倾斜百叶片与锻铁合页）
    if (hasShutters) {
      const shW = w * 0.44;
      const shH = h - 0.04;
      [-1, 1].forEach((side) => {
        const shPiv = new THREE.Group();
        shPiv.position.set(side * (w * 0.5 + 0.09), 0, 0.09);
        shPiv.rotation.y = side * -0.26;
        const shPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shW, shH, 0.048)), shutterWoodMat);
        shPanel.position.x = side * (shW * 0.5);
        shPiv.add(shPanel);
        // 6 道立体百叶横板
        const slatGeo = tracker.geo(new THREE.BoxGeometry(shW - 0.08, 0.032, 0.065));
        for (let sl = 0; sl < 6; sl++) {
          const slat = new THREE.Mesh(slatGeo, darkOakMat);
          slat.position.set(side * (shW * 0.5), -shH * 0.36 + (sl / 5) * shH * 0.72, 0.01);
          slat.rotation.x = 0.35;
          shPiv.add(slat);
        }
        // 锻铁铰链饰带
        [-shH * 0.32, shH * 0.32].forEach((hy) => {
          const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shW * 0.55, 0.036, 0.062)), ironMat);
          hinge.position.set(side * (shW * 0.28), hy, 0.012);
          shPiv.add(hinge);
        });
        wg.add(shPiv);
      });
    }

    // 弧形锻铁窗花篮 + 立体多瓣花叶（绝无长方砖块！）
    if (hasBasket) {
      const bg = new THREE.Group();
      bg.position.set(0, -h * 0.5 - 0.20, 0.20);
      const bw = w * 1.04;
      // 弧形前护栏与底托铁艺
      const topArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bw * 0.52, 0.022, 6, 14, Math.PI)), ironMat);
      topArc.rotation.x = Math.PI * 0.5;
      topArc.scale.set(1.0, 0.42, 1.0);
      topArc.position.set(0, 0.09, -0.02);
      const botArc = topArc.clone();
      botArc.scale.set(0.86, 0.34, 1.0);
      botArc.position.set(0, -0.10, -0.02);
      bg.add(topArc, botArc);

      // 锻铁纵向弧肋与底撑卷草支架
      for (let r = -2; r <= 2; r++) {
        const ang = (r / 2.4) * (Math.PI * 0.42);
        const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.012, 0.22, 5)), ironMat);
        rib.position.set(Math.sin(ang) * bw * 0.48, 0, Math.cos(ang) * bw * 0.20 - 0.02);
        rib.rotation.x = -0.22;
        bg.add(rib);
      }
      [-bw * 0.32, bw * 0.32].forEach((sx) => {
        const bracket = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.016, 5, 10, Math.PI * 1.15)), ironMat);
        bracket.position.set(sx, -0.16, -0.05);
        bracket.rotation.y = Math.PI * 0.5;
        bg.add(bracket);
      });

      // 弧形花土基座 + 立体绿叶丛 + 多瓣立体花朵
      const soilMound = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(bw * 0.46, bw * 0.38, 0.14, 10)), soilMat);
      soilMound.scale.set(1.0, 1.0, 0.44);
      bg.add(soilMound);

      // 11 片向四周舒展的立体叶片
      for (let lf = 0; lf < 11; lf++) {
        const frac = lf / 10;
        const lx = (frac - 0.5) * bw * 0.86;
        const lz = Math.cos((frac - 0.5) * Math.PI) * 0.14;
        const blade = new THREE.Mesh(leafBladeGeo, foliageBladeMat);
        blade.position.set(lx, 0.09 + (lf % 2) * 0.04, lz);
        blade.rotation.set(0.45 + (lf % 3) * 0.22, (frac - 0.5) * 1.2, (frac - 0.5) * -0.75);
        blade.scale.set(1.2, 1.1 + (lf % 2) * 0.3, 0.45);
        bg.add(blade);
      }

      // 7 簇多瓣立体繁花（由花瓣群 + 金芯组成）
      const flowerMats = flowerPalette.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({
        color: hex,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 0.16,
        roughness: 0.55,
      })));
      for (let fl = 0; fl < 7; fl++) {
        const frac = fl / 6;
        const fx = (frac - 0.5) * bw * 0.78;
        const fy = 0.14 + Math.sin(frac * Math.PI) * 0.09 + (fl % 2) * 0.03;
        const fz = Math.cos((frac - 0.5) * Math.PI) * 0.13 + (fl % 2 === 0 ? 0.03 : -0.02);
        const fMat = flowerMats[fl % flowerMats.length];
        const fg = new THREE.Group();
        fg.position.set(fx, fy, fz);
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          const pt = new THREE.Mesh(petalGeo, fMat);
          pt.position.set(Math.cos(pa) * 0.055, Math.sin(pa) * 0.03, Math.sin(pa) * 0.045);
          pt.scale.set(0.85, 0.55, 0.85);
          fg.add(pt);
        }
        const core = new THREE.Mesh(petalGeo, brassGoldMat);
        core.scale.setScalar(0.48);
        fg.add(core);
        bg.add(fg);
      }
      wg.add(bg);
    }

    parent.add(wg);
  }

  // 8. 严密无缝双坡屋顶 + 三角形半木构山墙封堵壁（含人字木桁架、外露木椽头、老虎窗、金属屋脊饰件与砖石烟囱）
  function addPitchedRoofWithGables(parent, {
    width,
    depth,
    baseY,
    gableH = 2.8,
    wallMat = halfTimberA,
    hasDormer = true,
    dormerGlassMat = warmWindowMat,
    chimneyX = null,
    chimneyZ = -0.5,
  }) {
    const halfD = depth * 0.5;
    const slopeAng = Math.atan2(gableH, halfD);
    const eaveOverhang = 0.44;
    const slopeLen = Math.hypot(gableH, halfD) + eaveOverhang;
    const roofW = width + 0.72;

    // (a) 实体三角形 ExtrudeGeometry 半木构山墙封堵壁（两端严密封口，零空洞！）
    const gableSh = new THREE.Shape();
    gableSh.moveTo(-halfD, 0);
    gableSh.lineTo(halfD, 0);
    gableSh.lineTo(0, gableH);
    gableSh.closePath();
    const gableGeo = tracker.geo(normalizeExtrudeUV(
      new THREE.ExtrudeGeometry(gableSh, { depth: width - 0.02, bevelEnabled: false }),
      0.26,
      0.34
    ));
    gableGeo.translate(0, 0, -(width - 0.02) * 0.5);
    // 旋转使三角截面面向 ±X 两侧，彻底封堵双坡屋顶左右山墙空洞
    gableGeo.rotateY(Math.PI * 0.5);
    const gableMesh = new THREE.Mesh(gableGeo, wallMat);
    gableMesh.position.set(0, baseY, 0);
    gableMesh.castShadow = true;
    gableMesh.receiveShadow = true;
    parent.add(gableMesh);

    // (b) 左右双侧山墙人字木桁架（Tie-beam + King-post + 人字斜撑 + 封檐板）
    const rakeLen = Math.hypot(gableH, halfD) + 0.34;
    [-1, 1].forEach((side) => {
      const gx = side * (width * 0.5 + 0.04);
      const tieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.18, depth + 0.12)), darkOakMat);
      tieBeam.position.set(gx, baseY + 0.08, 0);
      const collarBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.15, depth * 0.54)), darkOakMat);
      collarBeam.position.set(gx, baseY + gableH * 0.48, 0);
      const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, gableH - 0.08, 0.16)), darkOakMat);
      kingPost.position.set(gx, baseY + gableH * 0.5, 0);
      parent.add(tieBeam, collarBeam, kingPost);

      // 人字木斜撑与屋檐封檐板
      [-1, 1].forEach((zs) => {
        const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.12, gableH * 0.62)), darkOakMat);
        strut.position.set(gx, baseY + gableH * 0.28, zs * halfD * 0.28);
        strut.rotation.x = zs * -0.78;
        const barge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.22, rakeLen)), darkOakMat);
        barge.position.set(side * (roofW * 0.5 - 0.06), baseY + gableH * 0.5 - 0.06, zs * (halfD * 0.5 + 0.08));
        barge.rotation.x = zs * slopeAng;
        parent.add(strut, barge);
      });
    });

    // (c) 深蓝石板双坡屋面 + 屋脊主梁 + 金属屋脊饰件（Metal Ridge Cresting）
    const midSlopeZ = (halfD * 0.5) + Math.cos(slopeAng) * (eaveOverhang * 0.45);
    const midSlopeY = baseY + gableH * 0.5 - Math.sin(slopeAng) * (eaveOverhang * 0.45) + 0.12;
    const slopeGeo = tracker.geo(new THREE.BoxGeometry(roofW, 0.22, slopeLen));
    const roofFront = new THREE.Mesh(slopeGeo, slateRoofMat);
    roofFront.position.set(0, midSlopeY, midSlopeZ);
    roofFront.rotation.x = slopeAng;
    roofFront.castShadow = true;
    const roofBack = new THREE.Mesh(slopeGeo, slateRoofMat);
    roofBack.position.set(0, midSlopeY, -midSlopeZ);
    roofBack.rotation.x = -slopeAng;
    roofBack.castShadow = true;

    const ridgeY = baseY + gableH + 0.14;
    const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofW + 0.12, 0.24, 0.26)), darkOakMat);
    ridgeBeam.position.set(0, ridgeY, 0);
    // 锻铁屋脊装饰条 + 连续哥特金属脊花 + 两端鎏金脊尖
    const crestRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofW - 0.1, 0.06, 0.07)), ironMat);
    crestRail.position.set(0, ridgeY + 0.24, 0);
    const crestSpikeGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.26, 4));
    const crestCount = Math.max(6, Math.floor(width * 2.1));
    for (let i = 0; i < crestCount; i++) {
      const cx = -(roofW * 0.44) + (i / Math.max(1, crestCount - 1)) * (roofW * 0.88);
      const sp = new THREE.Mesh(crestSpikeGeo, i % 3 === 0 ? brassGoldMat : ironMat);
      sp.position.set(cx, ridgeY + 0.34, 0);
      parent.add(sp);
    }
    [-roofW * 0.48, roofW * 0.48].forEach((fx) => {
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.04, 0.92, 6)), ironMat);
      rod.position.set(fx, ridgeY + 0.46, 0);
      const orb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), brassGoldMat);
      orb.position.set(fx, ridgeY + 0.96, 0);
      parent.add(rod, orb);
    });
    parent.add(roofFront, roofBack, ridgeBeam, crestRail);

    // (d) 屋檐外露木椽头与雕花牛腿托（Exposed Rafter Tails & Eave Corbels）
    const rafterCount = Math.max(5, Math.floor(width * 1.45));
    const rafterGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.14, 0.48));
    for (let i = 0; i < rafterCount; i++) {
      const rx = -(width * 0.46) + (i / Math.max(1, rafterCount - 1)) * (width * 0.92);
      const rF = new THREE.Mesh(rafterGeo, darkOakMat);
      rF.position.set(rx, baseY - 0.06, halfD + 0.16);
      rF.rotation.x = slopeAng * 0.55;
      const rB = new THREE.Mesh(rafterGeo, darkOakMat);
      rB.position.set(rx, baseY - 0.06, -(halfD + 0.16));
      rB.rotation.x = -slopeAng * 0.55;
      parent.add(rF, rB);
    }

    // (e) 精致双坡山墙阁楼老虎窗（Dormer）
    if (hasDormer) {
      const dg = new THREE.Group();
      dg.position.set(0, baseY + gableH * 0.34, halfD * 0.56);
      const dW = 1.48;
      const dH = 1.24;
      const dD = 1.38;
      const dBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dW, dH, dD)), wallMat);
      const dGableSh = new THREE.Shape();
      dGableSh.moveTo(-dW * 0.5, 0);
      dGableSh.lineTo(dW * 0.5, 0);
      dGableSh.lineTo(0, 0.72);
      dGableSh.closePath();
      const dGableGeo = tracker.geo(normalizeExtrudeUV(
        new THREE.ExtrudeGeometry(dGableSh, { depth: dD, bevelEnabled: false }),
        0.5,
        0.5
      ));
      dGableGeo.translate(0, 0, -dD * 0.5);
      const dGable = new THREE.Mesh(dGableGeo, wallMat);
      dGable.position.y = dH * 0.5;
      // 老虎窗双坡小石板顶
      const dSlope = Math.atan2(0.72, dW * 0.5);
      const dRoofGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.12, dD + 0.36));
      const dRoofL = new THREE.Mesh(dRoofGeo, slateRoofMat);
      dRoofL.position.set(-dW * 0.28, dH * 0.5 + 0.38, 0.06);
      dRoofL.rotation.z = dSlope;
      const dRoofR = new THREE.Mesh(dRoofGeo, slateRoofMat);
      dRoofR.position.set(dW * 0.28, dH * 0.5 + 0.38, 0.06);
      dRoofR.rotation.z = -dSlope;
      const dSpike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.05, 0.38, 6)), brassGoldMat);
      dSpike.position.set(0, dH * 0.5 + 0.94, dD * 0.5 + 0.12);
      dg.add(dBox, dGable, dRoofL, dRoofR, dSpike);

      addRecessedHalfTimberWindow(dg, {
        x: 0,
        y: -0.02,
        z: dD * 0.5 + 0.02,
        w: 0.86,
        h: 0.92,
        glassMat: dormerGlassMat,
        hasShutters: false,
        hasBasket: false,
      });
      parent.add(dg);
    }

    // (f) 阶梯砖石烟囱 + 双陶土烟道筒
    if (chimneyX !== null) {
      const cg = new THREE.Group();
      cg.position.set(chimneyX, baseY + gableH * 0.55, chimneyZ);
      const cShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 2.75, 0.88)), warmStoneMat);
      cShaft.position.y = 1.35;
      cShaft.castShadow = true;
      const cStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.18, 1.02)), plinthStoneMat);
      cStep1.position.y = 2.66;
      const cStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.16, 1.14)), whiteMarbleMat);
      cStep2.position.y = 2.82;
      const potGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 10));
      const potL = new THREE.Mesh(potGeo, terracottaMat);
      potL.position.set(-0.20, 3.08, 0);
      const potR = new THREE.Mesh(potGeo, terracottaMat);
      potR.position.set(0.20, 3.08, 0);
      cg.add(cShaft, cStep1, cStep2, potL, potR);
      parent.add(cg);
    }
  }


  /* ==========================================================================
   * 【一】底层滨水运河、湿滑石砖广场、高光薄积水层与护岸石堤
   * ========================================================================== */

  // 0. 全街 9 盏铸铁双头路灯与桥头宫灯坐标单一数据源（同步用于路灯实例、湿路面高光与运河水面倒影柱；全员与拱门/桥梁/长椅/店铺/石墩保持 >= 0.16m 实景净空！）
  const lampSpecs = [
    { x: -22.20, z: -2.52, light: false },
    { x: -16.65, z: 2.72, light: true },   // PointLight #5
    { x: -13.65, z: -2.28, light: false }, // 撤离甜点铺檐角与橡木桶群，净空落位北岸
    { x: -4.60, z: 2.72, light: true },    // PointLight #6（广场左侧运河岸高杆双头灯）
    { x: 5.75, z: 2.70, light: false },    // 移至南岸开阔观河位，彻底脱离北门拱墩/东桥/桥头宫灯五重穿插！
    { x: 13.65, z: 2.72, light: true },    // PointLight #7（东段南岸运河高杆双头灯）
    { x: 16.40, z: -2.56, light: false },  // 东段北岸路灯与里程碑石柱/东旗杆保持净空
    { x: 17.65, z: 2.72, light: false },
    { x: 21.05, z: -2.60, light: false },  // 与东端宫灯 (22.65, -2.05) 拉开 >= 0.46m 净距
  ];

  // 运河岸边高杆双头路灯、桥头石垛宫灯、北门吊灯与贡多拉船灯的柔和暖金波纹倒影柱列表（<= 12 盏，同步 3.83m 拟真灯高）
  const canalLanternSpecs = [
    { x: -4.60,  y: 3.15, z: 2.72,  color: 0xffc462, baseIntensity: 0.78 },
    { x: 5.75,   y: 3.15, z: 2.70,  color: 0xffc462, baseIntensity: 0.76 },
    { x: 0.00,   y: 3.32, z: -3.19, color: 0xffca6e, baseIntensity: 0.62 },
    { x: 13.65,  y: 3.15, z: 2.72,  color: 0xffc462, baseIntensity: 0.68 },
    { x: -16.65, y: 3.15, z: 2.72,  color: 0xffc462, baseIntensity: 0.62 },
    { x: -13.65, y: 3.15, z: -2.28, color: 0xffc462, baseIntensity: 0.58 },
    { x: 16.40,  y: 3.15, z: -2.56, color: 0xffc462, baseIntensity: 0.58 },
    { x: -5.40,  y: 1.66, z: -2.76, color: 0xffcc70, baseIntensity: 0.62 },
    { x: 6.40,   y: 1.66, z: -2.76, color: 0xffcc70, baseIntensity: 0.62 },
    { x: -10.84, y: 0.14, z: -4.40, color: 0xffd27a, baseIntensity: 0.52 },
    { x: 21.05,  y: 3.15, z: -2.60, color: 0xffc462, baseIntensity: 0.52 },
  ];

  // 1. 运河水渠主水面（水2方案通透度精调：压低中央泛白高光，增强近岸深水冷靛青渐变透明度 + 拱桥/暖灯柔和垂向倒影）
  const water = H.createWaterPlane(tracker, {
    width: 68,
    depth: 22,
    preset: 'canal',
    deepColor: 0x061630,
    shallowColor: 0x0e3d5e,
    bedColor: 0x1a2c3e,
    maxDepth: 2.45,
    opacity: 0.92,
    flowDir: [1.0, 0.0],
    flowSpeed: 0.32,
    moonPath: false,
    lightPositions: canalLanternSpecs.map((l) => ({
      x: l.x,
      y: l.y,
      z: l.z,
      color: l.color,
      intensity: l.baseIntensity,
    })),
    boats: [
      { x: -12.2, z: -4.4, yaw: 0.0, halfLen: 1.65, beam: 0.52 },
    ],
    obstacles: [
      { x: -2.02, z: -3.35, r: 0.65, kind: 0 },
      { x:  2.02, z: -3.35, r: 0.65, kind: 0 },
      { x: -3.66, z: -3.67, r: 0.58, kind: 0 },
      { x:  3.66, z: -3.67, r: 0.58, kind: 0 },
      { x: -5.15, z: -5.25, r: 0.72, kind: 0 },
      { x:  5.05, z: -5.30, r: 0.72, kind: 0 },
      { x:  6.35, z: -4.22, r: 0.62, kind: 0 },
      { x: 12.15, z: -5.04, r: 0.62, kind: 0 },
      { x: -12.02, z: -4.28, r: 0.62, kind: 0 },
      { x: -6.10, z: -5.18, r: 0.62, kind: 0 },
      { x:  9.65, z: -7.65, r: 0.78, kind: 0 },
    ],
  });
  if (water.uniforms) {
    if (water.uniforms.uReflStrength) water.uniforms.uReflStrength.value = 0.44;
    if (water.uniforms.uFoamStrength) water.uniforms.uFoamStrength.value = 0.24;
    if (water.uniforms.uSigmaExt) water.uniforms.uSigmaExt.value.set(1.06, 0.46, 0.24);
  }
  water.mesh.position.set(0, -0.52, -1.6);
  group.add(water.mesh);

  // 远景深色河床基底防止缝隙露白
  const canalBed = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(88, 60)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x081529, roughness: 0.96 }))
  );
  canalBed.rotation.x = -Math.PI * 0.5;
  canalBed.position.set(0, -0.95, -14);
  group.add(canalBed);

  // 2. 湿滑哥特石砖主街道长堤（宽 54m，z: -2.95 ~ +3.35，y = 0）
  const mainDeck = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54, 0.72, 6.3)),
    plazaFloorMat
  );
  mainDeck.position.set(0, -0.36, 0.2);
  mainDeck.receiveShadow = true;
  group.add(mainDeck);

  // 2B. 显式自建受控 wetGroundOverlay：严锁在实体石堤路面 z ∈ [-2.85, +3.25] 内，彻底阻止引擎自动挂载 11.9m 越界大面片覆盖南北双运河！
  if (typeof H.createWetGroundSheenOverlay === 'function') {
    const quayWetOverlay = H.createWetGroundSheenOverlay(tracker, {
      width: 52.8,
      depth: 6.10,
      centerX: 0,
      centerZ: 0.20,
      minX: -26.4,
      maxX: 26.4,
      minZ: -2.85,
      maxZ: 3.25,
      y: 0.017,
      waterfront: false,
      alwaysWet: false,
      baseWetness: 0.0,
      lampPositions: [-13.65, -4.60, 0.0, 5.75, 13.65, 16.40],
      opacity: 0.84,
    });
    const ovObj = (quayWetOverlay && quayWetOverlay.isObject3D)
      ? quayWetOverlay
      : (quayWetOverlay && (quayWetOverlay.group || quayWetOverlay.mesh)) || null;
    if (ovObj) {
      ovObj.name = 'town_quay_wet_ground_overlay';
      ovObj.userData = ovObj.userData || {};
      ovObj.userData.isWetGroundOverlay = true;
      ovObj.userData.isWetGroundSheenOverlay = true;
      if (typeof ovObj.userData.update !== 'function' && typeof quayWetOverlay.update === 'function') {
        ovObj.userData.update = (elapsed, env) => quayWetOverlay.update(elapsed, env);
      }
      group.add(ovObj);
    }
  } else {
    const wetGuard = new THREE.Group();
    wetGuard.name = 'town_quay_wet_ground_guard';
    wetGuard.userData.isWetGroundOverlay = true;
    wetGuard.userData.isWetGroundSheenOverlay = true;
    group.add(wetGuard);
  }

  // 南北两侧切石护岸压顶与路缘石台阶（与滨水错缝石灰岩板石保持一致的白垩哑光石材语言）
  const curbGeo = tracker.geo(new THREE.BoxGeometry(54, 0.16, 0.34));
  const northCurb = new THREE.Mesh(curbGeo, quayCurbMat);
  northCurb.position.set(0, 0.04, -2.92);
  northCurb.receiveShadow = true;
  const southCurb = new THREE.Mesh(curbGeo, quayCurbMat);
  southCurb.position.set(0, 0.04, 3.32);
  southCurb.receiveShadow = true;
  group.add(northCurb, southCurb);

  // 石堤护岸立面 + 河岸系船黄铜圆环 + 水拱洞装饰
  const quayWallNorth = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54, 0.9, 0.26)),
    quayStoneMat
  );
  quayWallNorth.position.set(0, -0.46, -3.02);
  const quayWallSouth = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(54, 0.9, 0.26)),
    quayStoneMat
  );
  quayWallSouth.position.set(0, -0.46, 3.42);
  group.add(quayWallNorth, quayWallSouth);

  // 北岸建筑台地（挖通白石拱桥下 x ∈ [8.4, 13.2] 运河支渠，东西与北沿外延稳妥承托开阔区红蓝枫树板根！）
  const westBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.6, 0.92, 12.6)), quayStoneMat);
  westBank.position.set(-19.3, -0.38, -12.0);
  westBank.receiveShadow = true;
  const centerBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.0, 0.92, 12.6)), quayStoneMat);
  centerBank.position.set(-0.1, -0.38, -12.0);
  centerBank.receiveShadow = true;
  // 右木屋独立滨水台地（同步微收至 x=10.15 让出东钟楼右上天际线视线，向下延伸入水石基封合灰白断层）
  const eastBankNorth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.8, 0.96, 5.4)), quayStoneMat);
  eastBankNorth.position.set(10.15, -0.40, -11.9);
  eastBankNorth.receiveShadow = true;
  const eastHouseSkirt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.92, 0.88, 0.24)), plinthStoneMat);
  eastHouseSkirt.position.set(10.15, -0.36, -9.20);
  eastHouseSkirt.receiveShadow = true;
  const eastHouseCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.96, 0.12, 0.30)), whiteMarbleMat);
  eastHouseCoping.position.set(10.15, 0.08, -9.20);
  // 东钟楼专属高台石基（承托移入右上天际线的钟楼塔基 x=12.25, z=-15.85，零悬空！）
  const clockTowerBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.96, 5.6)), quayStoneMat);
  clockTowerBank.position.set(12.25, -0.40, -15.85);
  clockTowerBank.receiveShadow = true;

  // 精雕八角雪瓷涉水树岛构建器（稳固下探至河床 y=-1.00，承托中景河岸多树种乔木，零浮空零穿桥！）
  function buildCanalTreeIsland(ix, iz, name, radius = 0.68) {
    const ig = new THREE.Group();
    ig.name = name;
    ig.position.set(ix, 0, iz);
    const pier = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius, radius + 0.10, 1.06, 8)), plinthStoneMat);
    pier.position.y = -0.47;
    pier.receiveShadow = true;
    const coping = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius + 0.06, radius + 0.04, 0.10, 8)), whiteMarbleMat);
    coping.position.y = 0.06;
    coping.receiveShadow = true;
    const trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius + 0.045, 0.015, 6, 8)), brassGoldMat);
    trim.rotation.set(Math.PI * 0.5, 0, 0);
    trim.position.y = 0.02;
    const soil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius - 0.06, radius - 0.04, 0.06, 8)), soilMat);
    soil.position.y = 0.09;
    ig.add(pier, coping, trim, soil);
    return ig;
  }
  // 3 座河心八角雪瓷树岛：礼拜堂左翼绯红枫岛(-5.15,-5.25)、礼拜堂右翼冰紫树岛(+5.05,-5.30)、东桥后方绯红枫岛(+9.65,-7.65)
  const leftCanalTreeIsland = buildCanalTreeIsland(-5.15, -5.25, 'town_left_canal_tree_island', 0.64);
  const rightCanalTreeIsland = buildCanalTreeIsland(5.05, -5.30, 'town_right_canal_tree_island', 0.64);
  const eastBridgeTreeIsland = buildCanalTreeIsland(9.65, -7.65, 'town_east_bridge_tree_island', 0.68);
  // 2 座滨水北岸雕花八角石质树池（扎实落地于主街北缘，承托左/右双白桦树，零浮空、不占人行通道！）
  function buildQuayTreeWell(qx, qz, name) {
    const wg = new THREE.Group();
    wg.name = name;
    wg.position.set(qx, 0, qz);
    const wBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.60, 0.64, 0.12, 8)), plinthStoneMat);
    wBase.position.y = 0.06;
    wBase.receiveShadow = true;
    const wRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.58, 0.56, 0.16, 8)), whiteMarbleMat);
    wRim.position.y = 0.19;
    wRim.castShadow = true;
    wRim.receiveShadow = true;
    const wGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.578, 0.015, 6, 8)), brassGoldMat);
    wGold.rotation.set(Math.PI * 0.5, 0, 0);
    wGold.position.y = 0.24;
    const wSoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.50, 0.50, 0.06, 8)), soilMat);
    wSoil.position.y = 0.25;
    wg.add(wBase, wRim, wGold, wSoil);
    return wg;
  }
  const leftBirchWell = buildQuayTreeWell(-6.85, -2.35, 'town_left_birch_well');
  const rightBirchWell = buildQuayTreeWell(7.45, -2.30, 'town_right_birch_well');

  // 东段主台地（承载喷泉亭、东岸枫林，西沿严守 x = 13.2、南沿严守 z = -6.10 彻底疏通白石拱桥洞水道！）
  const eastBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16.0, 0.96, 13.8)), quayStoneMat);
  eastBank.position.set(21.2, -0.40, -13.0);
  eastBank.receiveShadow = true;
  const eastBankWestWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.92, 13.84)), plinthStoneMat);
  eastBankWestWall.position.set(13.2, -0.38, -13.0);
  const eastBankFrontWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16.04, 0.90, 0.26)), plinthStoneMat);
  eastBankFrontWall.position.set(21.2, -0.38, -6.10);
  group.add(
    westBank, centerBank, eastBankNorth, eastHouseSkirt, eastHouseCoping, clockTowerBank,
    leftCanalTreeIsland, rightCanalTreeIsland, eastBridgeTreeIsland, leftBirchWell, rightBirchWell,
    eastBank, eastBankWestWall, eastBankFrontWall
  );

  // 运河岸边系船黄铜圆环（配八角倒角铸铁墙盘锚座、四角地脚铆钉与铸铁环鼻，扎实嵌锚于南护岸石壁！）
  const mooringPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.165, 0.042, 8));
  const mooringBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 0.032, 6));
  const mooringBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.072, 0.055, 8));
  const mooringStapleGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.015, 6, 12));
  const mooringRingGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.024, 8, 18));
  [-19, -13, -5.5, 5.5, 13.5, 20].forEach((mx) => {
    const mg = new THREE.Group();
    mg.position.set(mx, -0.18, 3.55);

    const wallPlate = new THREE.Mesh(mooringPlateGeo, ironMat);
    wallPlate.rotation.x = Math.PI * 0.5;
    wallPlate.rotation.z = Math.PI / 8;
    wallPlate.position.z = 0.01;

    const mBase = new THREE.Mesh(mooringBaseGeo, ironMat);
    mBase.rotation.x = Math.PI * 0.5;
    mBase.position.z = 0.035;

    const mStaple = new THREE.Mesh(mooringStapleGeo, ironMat);
    mStaple.rotation.y = Math.PI * 0.5;
    mStaple.position.set(0, 0, 0.062);

    const mRing = new THREE.Mesh(mooringRingGeo, brassGoldMat);
    mRing.position.set(0, -0.105, 0.066);
    mRing.rotation.x = 0.08;

    mg.add(wallPlate, mBase, mStaple, mRing);
    for (let bi = 0; bi < 4; bi++) {
      const ba = (bi / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bolt = new THREE.Mesh(mooringBoltGeo, ironMat);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(Math.cos(ba) * 0.11, Math.sin(ba) * 0.11, 0.028);
      mg.add(bolt);
    }
    group.add(mg);
  });

  // 3. 广场中央八角雪瓷蓝金星盘地徽
  const compassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createPlazaCompassTex(THREE, tracker),
    transparent: true,
    opacity: 0.92,
    roughness: 0.42,
    metalness: 0.25,
    depthWrite: false,
  }));
  const compassDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.65, 36)), compassMat);
  compassDisc.rotation.x = -Math.PI * 0.5;
  compassDisc.position.set(0, 0.015, 0.15);
  compassDisc.renderOrder = 0;
  group.add(compassDisc);

  // 4. （已移除 7 处硬边圆片积水，保留湿润石砖 plazaFloorMat 自然反光与 near.js 有机羽化倒影水镜）

  // 5. 西侧水渠随波轻晃的精雕威尼斯/阿尔萨斯木质贡多拉小艇（流线弧底船身 + 弯曲黄铜船首饰 + 木桨坐垫）
  const boatGroup = new THREE.Group();
  boatGroup.position.set(-12.2, -0.44, -4.4);

  // 流线型弧底弯翘船身（ExtrudeGeometry 弧形船壳轮廓 + 内部镂空座舱）
  const hullOuterSh = new THREE.Shape();
  hullOuterSh.moveTo(-1.82, 0.24);
  hullOuterSh.quadraticCurveTo(-1.18, -0.22, 0, -0.24);
  hullOuterSh.quadraticCurveTo(1.18, -0.22, 1.82, 0.28);
  hullOuterSh.quadraticCurveTo(1.48, 0.34, 1.24, 0.16);
  hullOuterSh.quadraticCurveTo(0, 0.08, -1.24, 0.14);
  hullOuterSh.quadraticCurveTo(-1.48, 0.30, -1.82, 0.24);
  hullOuterSh.closePath();

  // 使用多段平滑截面放样构建真正流线弧底贡多拉船壳（消除方盒与锥体拼凑）
  const hullSegU = 22;
  const hullSegV = 12;
  const hullPositions = [];
  const hullUvs = [];
  const hullIndices = [];
  for (let iu = 0; iu <= hullSegU; iu++) {
    const u = (iu / hullSegU) * 2 - 1; // -1..1 船尾至船首
    const x = u * 1.88;
    const halfBeam = 0.52 * Math.pow(Math.max(0.002, 1 - u * u), 0.58);
    const rocker = 0.36 * Math.pow(Math.abs(u), 3.4);
    const keelY = -0.18 * (1 - 0.86 * u * u) + rocker;
    const gunwaleY = 0.20 + rocker * 1.12;
    for (let iv = 0; iv <= hullSegV; iv++) {
      const v = (iv / hullSegV) * 2 - 1; // -1..1 左舷至右舷
      const theta = v * Math.PI * 0.5;
      const z = Math.sin(theta) * halfBeam;
      const y = keelY + (gunwaleY - keelY) * (1 - Math.cos(theta) * 0.92);
      hullPositions.push(x, y, z);
      hullUvs.push((u + 1) * 1.4, (v + 1) * 0.65);
    }
  }
  const strideV = hullSegV + 1;
  for (let iu = 0; iu < hullSegU; iu++) {
    for (let iv = 0; iv < hullSegV; iv++) {
      const a = iu * strideV + iv;
      const b = (iu + 1) * strideV + iv;
      const c = (iu + 1) * strideV + (iv + 1);
      const d = iu * strideV + (iv + 1);
      hullIndices.push(a, b, d, b, c, d);
    }
  }
  const gondolaHullGeo = tracker.geo(new THREE.BufferGeometry());
  gondolaHullGeo.setAttribute('position', new THREE.Float32BufferAttribute(hullPositions, 3));
  gondolaHullGeo.setAttribute('uv', new THREE.Float32BufferAttribute(hullUvs, 2));
  gondolaHullGeo.setIndex(hullIndices);
  gondolaHullGeo.computeVertexNormals();
  const gondolaHullMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2316,
    map: cloneTex(woodDarkBase.map, 2.2, 1.2),
    normalMap: pickNormal(woodDarkBase.map, 'walnut', 2.2, 1.2),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: pickRough(woodDarkBase.map, 'walnut', 2.2, 1.2),
    roughness: 0.56,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const gondolaHull = new THREE.Mesh(gondolaHullGeo, gondolaHullMat);
  gondolaHull.castShadow = true;
  boatGroup.add(gondolaHull);

  // 船舷两侧弯曲实木护舷条 + 船舱内木地板与肋骨
  [-1, 1].forEach((side) => {
    const gunPts = [];
    for (let k = 0; k <= 12; k++) {
      const u = (k / 12) * 2 - 1;
      const halfBeam = 0.52 * Math.pow(Math.max(0.004, 1 - u * u), 0.58);
      const rocker = 0.36 * Math.pow(Math.abs(u), 3.4);
      gunPts.push(new THREE.Vector3(u * 1.88, 0.20 + rocker * 1.12, side * halfBeam));
    }
    const gunGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gunPts), 20, 0.032, 6, false));
    boatGroup.add(new THREE.Mesh(gunGeo, brassGoldMat));
  });
  const boatDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.05, 0.68)), darkOakMat);
  boatDeck.position.set(0, -0.04, 0);
  boatGroup.add(boatDeck);

  // 弯曲黄铜船首饰（经典 S 形贡多拉船首 Ferro，ExtrudeGeometry 精雕）
  const ferroSh = new THREE.Shape();
  ferroSh.moveTo(0, 0);
  ferroSh.quadraticCurveTo(0.16, 0.24, 0.14, 0.56);
  ferroSh.quadraticCurveTo(0.24, 0.72, 0.06, 0.78);
  ferroSh.quadraticCurveTo(-0.04, 0.66, 0.03, 0.54);
  ferroSh.quadraticCurveTo(0.04, 0.28, -0.07, 0.02);
  ferroSh.closePath();
  const ferroGeo = tracker.geo(new THREE.ExtrudeGeometry(ferroSh, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  }));
  ferroGeo.translate(0, 0, -0.018);
  const ferroProw = new THREE.Mesh(ferroGeo, brassGoldMat);
  ferroProw.position.set(1.82, 0.44, 0);
  const sternScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.12, 0.025, 6, 14, Math.PI * 1.45)), brassGoldMat);
  sternScroll.position.set(-1.82, 0.54, 0);
  boatGroup.add(ferroProw, sternScroll);

  // 雕花木坐板 + 皇家蓝丝绒软垫坐垫 + 鎏金镶边
  const boatSeat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.07, 0.88)), darkOakMat);
  boatSeat.position.set(-0.08, 0.15, 0);
  const cushionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e40af,
    normalMap: pickNormal(null, 'tapestry', 1.5, 1.5),
    roughness: 0.72,
    metalness: 0.08,
  }));
  const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.11, 0.76)), cushionMat);
  cushion.position.set(-0.08, 0.22, 0);
  const bolster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.08, 0.62, 10)), cushionMat);
  bolster.rotation.x = Math.PI * 0.5;
  bolster.position.set(-0.28, 0.28, 0);
  boatGroup.add(boatSeat, cushion, bolster);

  // 斜置一对精雕实木船桨（长桨柄 + ExtrudeGeometry 弧形桨叶）
  const paddleBladeSh = new THREE.Shape();
  paddleBladeSh.moveTo(0, -0.03);
  paddleBladeSh.quadraticCurveTo(0.28, -0.085, 0.54, -0.065);
  paddleBladeSh.quadraticCurveTo(0.60, 0, 0.54, 0.065);
  paddleBladeSh.quadraticCurveTo(0.28, 0.085, 0, 0.03);
  paddleBladeSh.closePath();
  const paddleBladeGeo = tracker.geo(new THREE.ExtrudeGeometry(paddleBladeSh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 }));
  paddleBladeGeo.translate(0, 0, -0.01);
  [-1, 1].forEach((side) => {
    const oar = new THREE.Group();
    oar.position.set(-0.25, 0.22, side * 0.44);
    oar.rotation.set(side * 0.08, side * 0.24, 0.06);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.024, 2.05, 8)), darkOakMat);
    shaft.rotation.z = Math.PI * 0.5;
    const blade = new THREE.Mesh(paddleBladeGeo, darkOakMat);
    blade.position.x = -1.02;
    blade.rotation.y = Math.PI;
    oar.add(shaft, blade);
    boatGroup.add(oar);
  });

  // 船首曲杆铜灯笼（压降控曝 <= 1.25：暖白灯芯→香槟金磨砂玻璃，配暗铜四棱窗格防过曝烧白！）
  const boatLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbe7be,
    emissive: 0xf0b550,
    emissiveIntensity: 0.85,
    roughness: 0.24,
    metalness: 0.06,
    transparent: true,
    opacity: 0.72,
  }));
  const boatLanternCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffd274,
    emissiveIntensity: 1.12,
    roughness: 0.16,
  }));
  const lanternPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.024, 0.58, 6)), brassGoldMat);
  lanternPole.position.set(1.36, 0.42, 0);
  const boatLanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.14, 6)), ironMat);
  boatLanternCap.position.set(1.36, 0.72, 0);
  const boatLanternBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.068, 0.045, 6)), ironMat);
  boatLanternBase.position.set(1.36, 0.47, 0);
  const boatLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.072, 0.20, 6)), boatLanternMat);
  boatLantern.position.set(1.36, 0.58, 0);
  const boatLanternCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 6)), boatLanternCoreMat);
  boatLanternCore.position.set(1.36, 0.57, 0);
  const boatRibGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.21, 5));
  for (let br = 0; br < 4; br++) {
    const ba = (br / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rib = new THREE.Mesh(boatRibGeo, ironMat);
    rib.position.set(1.36 + Math.cos(ba) * 0.082, 0.58, Math.sin(ba) * 0.082);
    boatGroup.add(rib);
  }
  boatGroup.add(lanternPole, boatLanternCap, boatLanternBase, boatLantern, boatLanternCore);
  group.add(boatGroup);

  /* ==========================================================================
   * 【二】西段（x: -24 ~ -9）· 半木构魔导商铺街、深木拱桥与红蓝枫林
   * ========================================================================== */

  // 1. 西段横跨运河的深木拱桥（与东石拱桥对称收敛东端至 x=-5.80，彻底让出礼拜堂左翼绯红枫树岛净空！）
  const timberBridge = H.createArchedBridge(tracker, {
    length: 6.5,
    width: 3.0,
    archHeight: 0.95,
    style: 'timber',
  });
  timberBridge.position.set(-9.05, -0.35, -4.68);
  timberBridge.rotation.y = 0.15;
  group.add(timberBridge);

  // （已拆除原粗笨褐木栅栏 westPierGroup，南岸全线无缝衔接统一 0.54m 低矮雪瓷石柱 + 欧式铁艺圆环护栏，彻底解放贝阿特丽丝全身构图）

  // 2. 核心商铺：《月堇甜点与魔导铺》（石砌防潮勒脚 + 严密三角形山墙人字桁架 + 3D 凹进百叶花窗与锻铁花篮 + 紫色波浪棚布 + 发光魔药橱窗）
  const shopGroup = new THREE.Group();
  shopGroup.position.set(-14.6, 0.06, -6.9);
  group.add(shopGroup);

  // 底层石砌防潮勒脚 + 暖石墙基 + 二层出挑半木构主体 + 雕花牛腿托
  const shopPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.08, 0.62, 4.88)), plinthStoneMat);
  shopPlinth.position.y = 0.31;
  shopPlinth.receiveShadow = true;
  const shopPlinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.16, 0.10, 4.96)), whiteMarbleMat);
  shopPlinthCap.position.y = 0.65;
  const shopBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.8, 3.2, 4.6)), warmStoneMat);
  shopBase.position.y = 1.6;
  shopBase.castShadow = true;
  shopBase.receiveShadow = true;
  const shopUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 3.1, 5.0)), halfTimberA);
  shopUpper.position.y = 4.75;
  shopUpper.castShadow = true;
  shopUpper.receiveShadow = true;
  // 二层腰线木横梁
  const shopBeltBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.36, 0.22, 5.14)), darkOakMat);
  shopBeltBeam.position.y = 3.24;
  shopGroup.add(shopPlinth, shopPlinthCap, shopBase, shopUpper, shopBeltBeam);

  // 阶梯雕花木撑牛腿托（Corbels）支撑二层悬挑
  [-3.1, -1.55, 0, 1.55, 3.1].forEach((bx) => {
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.56, 0.44)), darkOakMat);
    corbel.position.set(bx, 3.00, 2.38);
    corbel.rotation.x = 0.38;
    const corbelStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.16, 0.50)), darkOakMat);
    corbelStep.position.set(bx, 3.18, 2.42);
    shopGroup.add(corbel, corbelStep);
  });

  // 严密无缝深蓝石板双坡屋顶 + 三角形半木构山墙封堵壁（含人字木桁架、外露椽头、老虎窗、金属脊花与砖石烟囱）
  addPitchedRoofWithGables(shopGroup, {
    width: 7.2,
    depth: 5.0,
    baseY: 6.28,
    gableH: 2.75,
    wallMat: halfTimberA,
    hasDormer: true,
    dormerGlassMat: warmWindowMat,
    chimneyX: -2.3,
    chimneyZ: -0.5,
  });

  // 二层三扇真正凹进式 3D 木格花窗 + 百叶木窗扇 + 弧形锻铁立体花篮（彻底消灭长方砖花块！）
  [-2.05, 0, 2.05].forEach((wx, idx) => {
    addRecessedHalfTimberWindow(shopGroup, {
      x: wx,
      y: 4.78,
      z: 2.50,
      w: 1.06,
      h: 1.34,
      glassMat: warmWindowMat,
      flowerPalette: idx === 1 ? [0xa855f7, 0xe879f9, 0xfef08a] : [0xec4899, 0xf43f5e, 0x93c5fd],
      hasShutters: idx !== 1, // 中窗避让 near.js 尖拱石框，左右两窗配外开百叶木窗扇
      hasBasket: true,
    });
  });

  const smokePuffs = [];
  const smokeMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xdbe7f8,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  }));
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(smokeMat);
    sp.position.set(-16.9, 10.8 + i * 0.55, -7.4);
    sp.scale.set(0.75 + i * 0.18, 0.75 + i * 0.18, 1);
    group.add(sp);
    smokePuffs.push({ sp, phase: i / 8 });
  }

  // 标志性紫色波浪遮阳棚布 + 锯齿垂帘 + 锻铁斜撑
  const awningMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createAwningStripeTex(THREE, tracker),
    roughness: 0.65,
    side: THREE.DoubleSide,
  }));
  const awningMain = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.6, 2.15)), awningMat);
  awningMain.position.set(0, 3.05, 3.22);
  awningMain.rotation.x = -Math.PI * 0.34;
  shopGroup.add(awningMain);

  // 波浪形紫色垂帘
  const scallopMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.62, side: THREE.DoubleSide }));
  for (let i = 0; i < 11; i++) {
    const sc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.3, 12, Math.PI, Math.PI)), scallopMat);
    sc.position.set(-3.0 + i * 0.6, 2.55, 4.18);
    shopGroup.add(sc);
  }
  const awningStrutLen = Math.hypot(2.50 - 1.86, 4.12 - 2.34); // 1.89m（墙面 y=1.86,z=2.34 → 棚布前缘底面 y=2.50,z=4.12）
  const awningStrutRotX = Math.atan2(4.12 - 2.34, 2.50 - 1.86); // ~1.226 rad，稳托棚前缘底面绝不穿透棚布
  [-3.05, 3.05].forEach((sx) => {
    const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, awningStrutLen, 6)), ironMat);
    strut.position.set(sx, 2.18, 3.23);
    strut.rotation.x = awningStrutRotX;
    shopGroup.add(strut);
  });

  // 商铺檐下悬吊招牌与悬挑铁架已按全局无字无牌匾规范彻底移除

  // 商铺透明玻璃大橱窗 & 内部陈列（暖木格板背墙 + 精致玻璃罩蒙布朗塔 + 双层马卡龙甜点架 + 柔光琉璃药水瓶）
  const showcaseBackWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9c6e46,
    map: cloneTex(woodDarkBase.map, 2.4, 1.4),
    normalMap: pickNormal(woodDarkBase.map, 'walnut', 2.4, 1.4),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.62,
    metalness: 0.04,
  }));
  const showcaseInsetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3e5ce,
    emissive: 0x5c3c20,
    emissiveIntensity: 0.14,
    roughness: 0.72,
  }));
  const showcaseBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.42, 2.28, 0.14)), showcaseBackWoodMat);
  showcaseBack.position.set(-0.6, 1.32, 2.26);
  // 橱窗内部暖木竖向格板护墙线脚与浅奶油背框
  [-2.35, -1.48, -0.60, 0.28, 1.15].forEach((bx) => {
    const batten = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 2.18, 0.05)), darkOakMat);
    batten.position.set(bx, 1.32, 2.34);
    shopGroup.add(batten);
  });
  [-1.92, -1.04, -0.16, 0.72].forEach((px) => {
    const inset = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 1.12)), showcaseInsetMat);
    inset.position.set(px, 1.72, 2.342);
    shopGroup.add(inset);
  });
  const showcaseCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.46, 0.12, 0.20)), darkOakMat);
  showcaseCornice.position.set(-0.6, 2.40, 2.36);

  const showcaseTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.35, 0.72, 0.86)), showcaseBackWoodMat);
  showcaseTable.position.set(-0.6, 0.45, 2.66);
  const showcaseClothMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfdf6e8, roughness: 0.78 }));
  const showcaseCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.24, 0.035, 0.80)), showcaseClothMat);
  showcaseCloth.position.set(-0.6, 0.825, 2.66);
  const showcaseShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 0.09, 0.54)), darkOakMat);
  showcaseShelf.position.set(-0.6, 1.46, 2.52);

  // 橱窗玻璃 + 雕花深木窗框与纤细黄铜棂条
  const glassFront = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(4.45, 2.25)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf1e8ff,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }))
  );
  glassFront.position.set(-0.6, 1.32, 3.12);
  const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.58, 0.10, 0.12)), darkOakMat);
  frameTop.position.set(-0.6, 2.46, 3.11);
  const frameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.58, 0.12, 0.16)), darkOakMat);
  frameBot.position.set(-0.6, 0.22, 3.11);
  const frameBrassBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.44, 0.032, 0.04)), brassGoldMat);
  frameBrassBar.position.set(-0.6, 1.98, 3.13);
  [-2.84, 1.64].forEach((fx) => {
    const stile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 2.34, 0.12)), darkOakMat);
    stile.position.set(fx, 1.34, 3.11);
    shopGroup.add(stile);
  });
  shopGroup.add(showcaseBack, showcaseCornice, showcaseTable, showcaseCloth, showcaseShelf, glassFront, frameTop, frameBot, frameBrassBar);

  // 橱窗内 8 瓶柔光琉璃魔导药水瓶（柔和通透自发光，告别过曝发白小灯泡！）
  const potionSpecs = [
    { x: -2.25, y: 1.66, z: 2.58, col: 0xe11d48, r: 0.125, h: 0.31 }, // 绯红草莓露
    { x: -1.82, y: 1.68, z: 2.55, col: 0x0284c7, r: 0.105, h: 0.35 }, // 冰蓝薄荷露
    { x: -1.38, y: 1.65, z: 2.58, col: 0x9333ea, r: 0.135, h: 0.29 }, // 月堇魔导液
    { x: -0.92, y: 1.67, z: 2.56, col: 0xd97706, r: 0.115, h: 0.33 }, // 琥珀蜂蜜露
    { x: -0.42, y: 1.66, z: 2.57, col: 0x059669, r: 0.125, h: 0.30 }, // 翡翠草木露
    { x: 0.08, y: 1.68, z: 2.55, col: 0x2563eb, r: 0.105, h: 0.35 },  // 星辉霜晶瓶
    { x: 0.55, y: 1.65, z: 2.58, col: 0xc026d3, r: 0.135, h: 0.28 },  // 紫罗兰糖浆
    { x: 1.02, y: 1.67, z: 2.56, col: 0xea580c, r: 0.115, h: 0.33 },  // 焦糖布丁精粹
  ];
  const potionItems = [];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x92561a, roughness: 0.88 }));
  potionSpecs.forEach((ps, idx) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(ps.x, ps.y, ps.z);
    const pMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: ps.col,
      emissive: new THREE.Color(ps.col),
      emissiveIntensity: 0.24,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(ps.r, 12, 10)), pMat);
    const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ps.r * 0.36, ps.r * 0.45, ps.h * 0.52, 8)), pMat);
    neck.position.y = ps.r + ps.h * 0.18;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ps.r * 0.42, 0.012, 6, 12)), brassGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = ps.r + ps.h * 0.28;
    const cork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ps.r * 0.3, ps.r * 0.26, 0.08, 6)), corkMat);
    cork.position.y = ps.r + ps.h * 0.46;
    pGroup.add(bulb, neck, collar, cork);
    shopGroup.add(pGroup);
    potionItems.push({ group: pGroup, mat: pMat, baseY: ps.y, idx });
  });

  // 旋转甜点展示台（精致吹制玻璃罩 + 三层栗子蒙布朗 & 鲜奶油花边 + 莓果点缀）
  const clocheGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    roughness: 0.05,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  }));
  const cakeTurntable = new THREE.Group();
  cakeTurntable.position.set(-1.55, 0.85, 2.75);
  const standBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.30, 0.08, 16)), brassGoldMat);
  standBase.position.y = 0.04;
  const standDisk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.42, 0.06, 20)), whiteMarbleMat);
  standDisk.position.y = 0.11;
  const standRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.016, 6, 24)), brassGoldMat);
  standRim.rotation.x = Math.PI * 0.5;
  standRim.position.y = 0.13;
  const tier1 = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.35, 0.37, 0.20, 18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.52 }))
  );
  tier1.position.y = 0.24;
  const creamPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.028, 6, 20)), showcaseClothMat);
  creamPiping.rotation.x = Math.PI * 0.5;
  creamPiping.position.y = 0.34;
  const tier2 = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.26, 0.18, 18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.46 }))
  );
  tier2.position.y = 0.42;
  const montBlancTop = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.16, 0.22, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.48 }))
  );
  montBlancTop.position.y = 0.60;
  const berryGarnish = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.26 }))
  );
  berryGarnish.position.y = 0.72;
  // 吹制透明玻璃圆罩 + 玻璃顶钮
  const clochePts = [
    new THREE.Vector2(0.43, 0.13),
    new THREE.Vector2(0.43, 0.54),
    new THREE.Vector2(0.38, 0.72),
    new THREE.Vector2(0.24, 0.84),
    new THREE.Vector2(0.08, 0.89),
    new THREE.Vector2(0.002, 0.90),
  ];
  const clocheDome = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(clochePts, 20)), clocheGlassMat);
  const clocheKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.045, 10, 8)), clocheGlassMat);
  clocheKnob.position.y = 0.94;
  cakeTurntable.add(standBase, standDisk, standRim, tier1, creamPiping, tier2, montBlancTop, berryGarnish, clocheDome, clocheKnob);
  shopGroup.add(cakeTurntable);

  // 中央双层鎏金雪瓷马卡龙 & 焦糖水果塔托盘
  const trayGroup = new THREE.Group();
  trayGroup.position.set(-0.38, 0.85, 2.74);
  const trayStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.04, 0.52, 8)), brassGoldMat);
  trayStem.position.y = 0.28;
  const trayRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.012, 6, 12)), brassGoldMat);
  trayRingTop.position.y = 0.58;
  const plateBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.28, 0.035, 16)), whiteMarbleMat);
  plateBot.position.y = 0.10;
  const plateTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.19, 0.032, 16)), whiteMarbleMat);
  plateTop.position.y = 0.36;
  trayGroup.add(trayStem, trayRingTop, plateBot, plateTop);
  const pastryColors = [0xf9a8d4, 0xfde68a, 0xc4b5fd, 0x93c5fd, 0xfda4af, 0xfbbf24];
  for (let m = 0; m < 6; m++) {
    const a = (m / 6) * Math.PI * 2;
    const pMat = tracker.mat(new THREE.MeshStandardMaterial({ color: pastryColors[m], roughness: 0.45 }));
    const mac = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.042, 10)), pMat);
    mac.position.set(Math.cos(a) * 0.19, 0.14, Math.sin(a) * 0.19);
    trayGroup.add(mac);
    if (m < 4) {
      const a2 = (m / 4) * Math.PI * 2 + 0.4;
      const tart = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.042, 0.048, 10)), pMat);
      tart.position.set(Math.cos(a2) * 0.11, 0.40, Math.sin(a2) * 0.11);
      trayGroup.add(tart);
    }
  }
  shopGroup.add(trayGroup);

  // 橱窗右侧堆叠魔法书卷与柔和冰蓝薄荷星糖罐
  const bookColors = [0x4c1d95, 0x1e3a8a, 0x9f1239];
  bookColors.forEach((bc, bi) => {
    const bk = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.54 - bi * 0.04, 0.11, 0.38)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: bc, roughness: 0.65 }))
    );
    bk.position.set(0.46, 0.87 + bi * 0.11, 2.74);
    bk.rotation.y = (bi - 1) * 0.18;
    shopGroup.add(bk);
  });
  const mintJar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.17, 0.17, 0.33, 12)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    }))
  );
  mintJar.position.set(1.08, 0.99, 2.76);
  const mintLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12)), brassGoldMat);
  mintLid.position.set(1.08, 1.18, 2.76);
  shopGroup.add(mintJar, mintLid);

  // 店外露天法式茶歇圆桌 + 拟真比例焦糖布丁与茶杯组 + 精雕四腿卷草锻铁双椅（东移至 -15.95, -1.92 彻底脱离橡木桶与甜点铺屋檐！）
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(-15.95, 0, -1.92);
  const cafePedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.21, 0.055),
    new THREE.Vector2(0.10, 0.12),
    new THREE.Vector2(0.058, 0.24),
    new THREE.Vector2(0.078, 0.40),
    new THREE.Vector2(0.048, 0.62),
    new THREE.Vector2(0.12, 0.72),
    new THREE.Vector2(0.002, 0.745),
  ];
  const tableLeg = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cafePedProfile, 16)), ironMat);
  tableLeg.castShadow = true;
  for (let f = 0; f < 3; f++) {
    const fa = (f / 3) * Math.PI * 2 + 0.35;
    const footCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(fa) * 0.07, 0.14, Math.sin(fa) * 0.07),
      new THREE.Vector3(Math.cos(fa) * 0.20, 0.08, Math.sin(fa) * 0.20),
      new THREE.Vector3(Math.cos(fa) * 0.30, 0.018, Math.sin(fa) * 0.30),
    ]);
    cafeGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 10, 0.016, 6, false)), ironMat));
  }
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.46, 0.048, 22)), whiteMarbleMat);
  tableTop.position.y = 0.775;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.478, 0.012, 8, 26)), brassGoldMat);
  tableGoldRim.rotation.x = Math.PI * 0.5;
  tableGoldRim.position.y = 0.782;

  // 拟真比例雪瓷甜点盘 + 焦糖布丁 + 冰蓝茶杯托碟（告别 38cm 巨人布丁！）
  const pastryPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.105, 0.016, 18)), whiteMarbleMat);
  pastryPlate.position.set(0.04, 0.808, 0.02);
  const pastryRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.006, 6, 18)), brassGoldMat);
  pastryRim.rotation.x = Math.PI * 0.5;
  pastryRim.position.set(0.04, 0.816, 0.02);
  const puddingBase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.056, 0.074, 0.074, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.22, roughness: 0.30 }))
  );
  puddingBase.position.set(0.04, 0.852, 0.02);
  const caramelCap = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.058, 0.056, 0.018, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.16 }))
  );
  caramelCap.position.set(0.04, 0.896, 0.02);
  const cherryTop = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.014, 8, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.22 }))
  );
  cherryTop.position.set(0.04, 0.916, 0.02);
  const cafeSaucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.056, 0.012, 14)), whiteMarbleMat);
  cafeSaucer.position.set(-0.19, 0.806, 0.11);
  const cafeCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.032, 0.058, 12)), whiteMarbleMat);
  cafeCup.position.set(-0.19, 0.840, 0.11);
  const cafeCupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.005, 6, 14)), brassGoldMat);
  cafeCupRim.rotation.x = Math.PI * 0.5;
  cafeCupRim.position.set(-0.19, 0.869, 0.11);
  cafeGroup.add(tableLeg, tableTop, tableGoldRim, pastryPlate, pastryRim, puddingBase, caramelCap, cherryTop, cafeSaucer, cafeCup, cafeCupRim);

  // 左右精雕四腿曲铁法式茶椅（座高 0.45m 精准对标 1.65m 主角 + 皇家蓝绒坐垫 + 镂空卷草靠背）
  const cafeCushionMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x244c9c, roughness: 0.78, metalness: 0.04 }));
  [-0.72, 0.72].forEach((cx) => {
    const chair = new THREE.Group();
    chair.position.set(cx, 0, 0.04);
    chair.rotation.y = cx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.017, 0.44, 8)), ironMat);
      leg.position.set(lx, 0.22, lz);
      chair.add(leg);
    });
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.009, 6, 16)), ironMat);
    stretcher.rotation.x = Math.PI * 0.5;
    stretcher.position.y = 0.16;
    const cSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.21, 0.036, 16)), ironMat);
    cSeat.position.y = 0.445;
    cSeat.castShadow = true;
    const cCushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.205, 0.030, 16)), cafeCushionMat);
    cCushion.position.y = 0.474;
    const cBack = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.015, 8, 18)), ironMat);
    cBack.position.set(0, 0.73, -0.19);
    const cBackInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.010, 6, 14)), brassGoldMat);
    cBackInner.position.set(0, 0.73, -0.19);
    [-0.15, 0.15].forEach((sx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.34, 6)), ironMat);
      post.position.set(sx, 0.59, -0.19);
      chair.add(post);
    });
    chair.add(stretcher, cSeat, cCushion, cBack, cBackInner);
    cafeGroup.add(chair);
  });
  group.add(cafeGroup);

  // 橱窗上方垂挂 11 颗弧形小灯串
  const fairyBulbs = [];
  for (let i = 0; i < 11; i++) {
    const frac = i / 10;
    const fx = -2.8 + frac * 5.6;
    const fy = 2.48 - Math.sin(frac * Math.PI) * 0.34;
    const colHex = i % 2 === 0 ? 0xfde68a : 0xd8b4fe;
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: colHex,
      emissive: new THREE.Color(colHex),
      emissiveIntensity: 0.58,
      roughness: 0.25,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 8, 8)), bMat);
    bulb.position.set(fx, fy, 4.06);
    shopGroup.add(bulb);
    fairyBulbs.push({ mat: bMat, idx: i });
  }

  // 商铺精雕欧式右拱门（木门框 + 下部凹槽护板与黄铜踢脚 + 上部暖光十字格小窗 + 黄铜把手与铃环）+ 东角悬吊烘焙副牌 + 暖紫魔导点光源（PointLight #1）
  const shopDoorGroup = new THREE.Group();
  shopDoorGroup.position.set(2.35, 0, 2.34);
  const shopDoorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 2.20, 0.14)), darkOakMat);
  shopDoorLeaf.position.set(0, 1.12, 0);
  // 立体深胡桃木外门框（左右门梃 + 上过梁 + 石门槛）
  [-0.56, 0.56].forEach((jx) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 2.28, 0.22)), darkOakMat);
    jamb.position.set(jx, 1.14, 0.03);
    shopDoorGroup.add(jamb);
  });
  const doorHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.12, 0.24)), darkOakMat);
  doorHeader.position.set(0, 2.26, 0.04);
  const doorSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.08, 0.28)), whiteMarbleMat);
  doorSill.position.set(0, 0.04, 0.05);
  // 下部凹槽雕花门板与黄铜踢脚板
  const lowerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.72, 0.04)), showcaseBackWoodMat);
  lowerTrim.position.set(0, 0.56, 0.075);
  const kickPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.12, 0.024)), brassGoldMat);
  kickPlate.position.set(0, 0.14, 0.082);
  // 上部暖光小玻璃窗 + 十字木棂条 + 窗台线脚
  const doorWinFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.84, 0.05)), darkOakMat);
  doorWinFrame.position.set(0, 1.56, 0.075);
  const doorWinGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.62, 0.72)), warmWindowMat);
  doorWinGlass.position.set(0, 1.56, 0.104);
  const doorMuntinV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, 0.74, 0.025)), darkOakMat);
  doorMuntinV.position.set(0, 1.56, 0.112);
  const doorMuntinH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.038, 0.025)), darkOakMat);
  doorMuntinH.position.set(0, 1.56, 0.112);
  const doorWinSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.045, 0.08)), brassGoldMat);
  doorWinSill.position.set(0, 1.13, 0.095);
  // 黄铜门把底板 + 弧形拉手 + 锁孔牌
  const handlePlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.24, 0.022)), brassGoldMat);
  handlePlate.position.set(-0.39, 1.02, 0.084);
  const handlePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.06, 8)), brassGoldMat);
  handlePost.rotation.x = Math.PI * 0.5;
  handlePost.position.set(-0.39, 1.05, 0.11);
  const handleLever = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.14, 8)), brassGoldMat);
  handleLever.rotation.z = Math.PI * 0.5;
  handleLever.position.set(-0.33, 1.05, 0.135);
  const handleKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 8)), brassGoldMat);
  handleKnob.position.set(-0.26, 1.05, 0.135);
  shopDoorGroup.add(
    shopDoorLeaf, doorHeader, doorSill, lowerTrim, kickPlate,
    doorWinFrame, doorWinGlass, doorMuntinV, doorMuntinH, doorWinSill,
    handlePlate, handlePost, handleLever, handleKnob
  );
  shopGroup.add(shopDoorGroup);

  // 甜点铺东角悬吊商铺副牌与悬挑铁架已按全局无牌匾规范彻底移除

  const shopLight = new THREE.PointLight(0xd8b4fe, 2.2, 13, 1.6);
  shopLight.position.set(-0.4, 2.35, 3.85);
  shopGroup.add(shopLight);

  // 3. 商铺前魔导气泡 & 糖星爆发粒子（用于创意亮点②）
  const bubbleCount = 28;
  const bubbleGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 1));
  const bubbleMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bubbleInst = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
  const bubblePalette = [0xf472b6, 0xc084fc, 0x7dd3fc, 0xfde68a, 0xe879f9];
  const bubbleData = [];
  const tmpCol = new THREE.Color();
  for (let i = 0; i < bubbleCount; i++) {
    tmpCol.setHex(bubblePalette[i % bubblePalette.length]);
    bubbleInst.setColorAt(i, tmpCol);
    bubbleData.push({
      ox: (Math.random() - 0.5) * 4.2,
      oz: (Math.random() - 0.5) * 1.4,
      speed: 0.7 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      scale: 0.6 + Math.random() * 0.9,
    });
  }
  if (bubbleInst.instanceColor) bubbleInst.instanceColor.needsUpdate = true;
  bubbleInst.position.set(-15.0, 1.3, -3.6);
  bubbleInst.visible = false;
  group.add(bubbleInst);

  // 4. 西段相邻两座错落精雕半木构建筑（书屋花艺阁 + 钟表修理小塔楼：石砌防潮勒脚 + 无缝山墙 + 3D 百叶花窗与锻铁花篮）
  function addHalfTimberHouse(hx, hz, w, h1, h2, d, wallMat, hasTower = false) {
    const hg = new THREE.Group();
    hg.position.set(hx, 0.06, hz);

    // 底层石砌防潮勒脚 + 压顶斜石
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.24, 0.58, d + 0.24)), plinthStoneMat);
    plinth.position.y = 0.29;
    plinth.receiveShadow = true;
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.30, 0.09, d + 0.30)), whiteMarbleMat);
    plinthCap.position.y = 0.61;

    const b1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h1, d)), warmStoneMat);
    b1.position.y = h1 * 0.5;
    b1.castShadow = true;
    b1.receiveShadow = true;
    const b2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.36, h2, d + 0.32)), wallMat);
    b2.position.y = h1 + h2 * 0.5;
    b2.castShadow = true;
    b2.receiveShadow = true;
    const beltBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.48, 0.20, d + 0.44)), darkOakMat);
    beltBeam.position.y = h1 + 0.04;
    hg.add(plinth, plinthCap, b1, b2, beltBeam);

    // 底层出挑木牛腿托（Corbels）
    const corbelCols = w > 4.2 ? [-w * 0.42, -w * 0.14, w * 0.14, w * 0.42] : [-w * 0.36, 0, w * 0.36];
    corbelCols.forEach((cx) => {
      const cb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.46, 0.36)), darkOakMat);
      cb.position.set(cx, h1 - 0.16, d * 0.5 + 0.10);
      cb.rotation.x = 0.36;
      hg.add(cb);
    });

    if (hasTower) {
      // 钟表修理小塔楼：出挑檐口木椽 + 四角斜撑 + 陡峭石板尖顶 + 小老虎窗 + 鎏金针尖
      const eaveTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.72, 0.22, d + 0.68)), darkOakMat);
      eaveTrim.position.y = h1 + h2 + 0.06;
      const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry((w + 0.48) * 0.74, 3.85, 4)), slateRoofMat);
      spire.rotation.y = Math.PI * 0.25;
      spire.position.y = h1 + h2 + 2.02;
      spire.castShadow = true;
      const finRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.05, 0.92, 6)), ironMat);
      finRod.position.y = h1 + h2 + 4.35;
      const finOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), brassGoldMat);
      finOrb.position.y = h1 + h2 + 4.86;
      hg.add(eaveTrim, spire, finRod, finOrb);

      // 塔顶外露木椽头
      for (let r = -2; r <= 2; r++) {
        const rafter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.12, 0.42)), darkOakMat);
        rafter.position.set(r * 0.68, h1 + h2 - 0.08, (d + 0.32) * 0.5 + 0.14);
        rafter.rotation.x = 0.4;
        hg.add(rafter);
      }
      // 塔楼正面迷你老虎窗
      const miniDormer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 1.02, 0.96)), wallMat);
      miniDormer.position.set(0, h1 + h2 + 0.92, (d + 0.32) * 0.38);
      const miniDRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.84, 0.68, 4)), slateRoofMat);
      miniDRoof.rotation.y = Math.PI * 0.25;
      miniDRoof.position.set(0, h1 + h2 + 1.75, (d + 0.32) * 0.38);
      const miniDWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.56, 0.62)), warmWindowMat);
      miniDWin.position.set(0, h1 + h2 + 0.92, (d + 0.32) * 0.38 + 0.49);
      hg.add(miniDormer, miniDRoof, miniDWin);
    } else {
      // 双坡屋顶：严密无缝三角形半木构山墙 + 人字桁架 + 老虎窗 + 金属脊花 + 砖石烟囱
      addPitchedRoofWithGables(hg, {
        width: w + 0.36,
        depth: d + 0.32,
        baseY: h1 + h2,
        gableH: 2.35,
        wallMat,
        hasDormer: true,
        dormerGlassMat: warmWindowMat,
        chimneyX: w * 0.28,
        chimneyZ: -0.45,
      });
    }

    // 二层凹进式 3D 木格花窗 + 百叶木窗扇 + 弧形锻铁立体花篮；一层凹进暖/冷窗格
    const cols = w > 4.5 ? [-1.35, 1.35] : [0];
    cols.forEach((cx, ci) => {
      addRecessedHalfTimberWindow(hg, {
        x: cx,
        y: h1 + h2 * 0.52,
        z: (d + 0.32) * 0.5,
        w: 0.96,
        h: 1.22,
        glassMat: warmWindowMat,
        flowerPalette: ci % 2 === 0 ? [0x60a5fa, 0x93c5fd, 0xfef08a] : [0xf43f5e, 0xfb7185, 0xfef3c7],
        hasShutters: !hasTower,
        hasBasket: true,
      });
      addRecessedHalfTimberWindow(hg, {
        x: cx,
        y: h1 * 0.56,
        z: d * 0.5,
        w: 0.92,
        h: 1.12,
        glassMat: coolWindowMat,
        hasShutters: false,
        hasBasket: false,
      });
    });
    group.add(hg);
  }
  addHalfTimberHouse(-21.4, -7.8, 5.2, 2.8, 3.3, 4.4, halfTimberB, false);
  addHalfTimberHouse(-10.1, -8.8, 3.4, 3.1, 3.8, 3.8, halfTimberB, true);

  // 街边道具：商铺西侧 3 只车削鼓腹橡木酒桶群（三道锻铁箍 + 凹顶盖板 + 黄铜木塞，告别直筒低模并与花池/露天茶座均保持 >= 0.43m 净距！）
  const townBarrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.215, 0.0),
    new THREE.Vector2(0.262, 0.18),
    new THREE.Vector2(0.278, 0.36),
    new THREE.Vector2(0.262, 0.54),
    new THREE.Vector2(0.220, 0.70),
    new THREE.Vector2(0.195, 0.70),
    new THREE.Vector2(0.195, 0.66),
    new THREE.Vector2(0.002, 0.66),
  ];
  const townBarrelGeo = tracker.geo(new THREE.LatheGeometry(townBarrelProfile, 18));
  const townBarrelGroup = new THREE.Group();
  [
    [-18.65, -2.02],
    [-18.10, -1.78],
    [-17.65, -2.14],
  ].forEach(([bx, bz]) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const body = new THREE.Mesh(townBarrelGeo, darkOakMat);
    body.castShadow = true;
    body.receiveShadow = true;
    bg.add(body);
    [[0.12, 0.246], [0.36, 0.281], [0.60, 0.246]].forEach(([hy, hr]) => {
      const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hr, 0.013, 6, 18)), ironMat);
      hoop.rotation.x = Math.PI * 0.5;
      hoop.position.y = hy;
      bg.add(hoop);
    });
    const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.024, 8)), brassGoldMat);
    bung.position.set(0.06, 0.67, 0.03);
    bg.add(bung);
    townBarrelGroup.add(bg);
  });
  group.add(townBarrelGroup);

  /* ==========================================================================
   * 【三】中段（x: -8 ~ +8）· 哥特礼拜堂宏伟外墙、彩窗玫瑰窗与北境官道城门拱廊
   * ========================================================================== */

  const chapelGroup = new THREE.Group();
  chapelGroup.position.set(0, 0.06, -9.2);
  group.add(chapelGroup);

  // 礼拜堂主墙体 + 底层防潮石勒脚 + 檐口石雕线脚
  const chapelPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.7, 0.76, 5.25)), plinthStoneMat);
  chapelPlinth.position.y = 0.38;
  chapelPlinth.receiveShadow = true;
  const chapelWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.2, 11.4, 4.8)), chapelStoneMat);
  chapelWall.position.y = 5.7;
  chapelWall.castShadow = true;
  chapelWall.receiveShadow = true;
  chapelGroup.add(chapelPlinth, chapelWall);

  // 水平哥特石雕腰线线脚（在中央开间与两侧彩窗处彻底断开，绝不拦腰斩断玫瑰窗、彩窗与圣门！）
  // 下层腰线 y = 4.24：仅在左右开间作上下彩窗窗台线脚，中央圣门区完全断开
  [-5.16, 5.16].forEach((sx) => {
    const bandLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.32, 0.22, 5.12)), whiteMarbleMat);
    bandLow.position.set(sx, 4.24, 0);
    const trimLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.38, 0.06, 5.20)), brassGoldMat);
    trimLow.position.set(sx, 4.37, 0);
    chapelGroup.add(bandLow, trimLow);
  });
  // 中央开间圣门上方、玫瑰窗拱圈下方（y = 6.32）增设精致通廊腰线线脚，上下留足呼吸边
  const midSillBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.18, 0.18, 0.34)), whiteMarbleMat);
  midSillBand.position.set(0, 6.32, 2.46);
  const midSillTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.24, 0.05, 0.38)), brassGoldMat);
  midSillTrim.position.set(0, 6.42, 2.48);
  chapelGroup.add(midSillBand, midSillTrim);
  // 上层腰线 y = 8.22：仅绕实体扶壁侧翼与背墙收边，正面中央玫瑰窗与左右尖拱彩窗全段断开零切割
  [-6.82, 6.82].forEach((sx) => {
    const sideBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.22, 5.12)), whiteMarbleMat);
    sideBand.position.set(sx, 8.22, 0);
    const sideTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.06, 5.20)), brassGoldMat);
    sideTrim.position.set(sx, 8.35, 0);
    chapelGroup.add(sideBand, sideTrim);
  });
  addDentilCorniceBand(chapelGroup, { y: 11.24, width: 14.3, depth: 4.95, zCenter: 0, withParapet: false });
  // 加强礼拜堂檐口下影、腰线下凹槽阴影与扶壁竖向折角暗影（无新增光源，立体雕塑对比显著升级）
  const chapelAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0b1428,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const eaveShadowStrip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(14.1, 0.42)), chapelAoMat);
  eaveShadowStrip.position.set(0, 10.94, 2.425);
  const midLedgeShadow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.16, 0.24)), chapelAoMat);
  midLedgeShadow.position.set(0, 6.13, 2.425);
  chapelGroup.add(eaveShadowStrip, midLedgeShadow);
  [-5.16, 5.16].forEach((sx) => {
    const lowLedgeShadow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.26, 0.26)), chapelAoMat);
    lowLedgeShadow.position.set(sx, 4.02, 2.425);
    chapelGroup.add(lowLedgeShadow);
  });
  [-6.16, -3.66, -2.74, 2.74, 3.66, 6.16].forEach((bx) => {
    const recessShadow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.24, 10.8)), chapelAoMat);
    recessShadow.position.set(bx, 5.65, 2.422);
    chapelGroup.add(recessShadow);
  });
  // 檐下哥特盲拱托石列（Corbel Table，中央玫瑰窗上方留空避免顶穿）
  const corbelArchGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.055, 6, 12, Math.PI));
  for (let i = -10; i <= 10; i++) {
    const cx = i * 0.62;
    if (Math.abs(cx) < 2.45) continue;
    const ca = new THREE.Mesh(corbelArchGeo, voussoirLightMat);
    ca.position.set(cx, 10.92, 2.48);
    chapelGroup.add(ca);
  }

  // 中央三角山墙 + 斜边石雕压顶与卷叶饰（Crockets）+ 鎏金三叶星辉十字
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-7.1, 0);
  gableShape.lineTo(7.1, 0);
  gableShape.lineTo(0, 4.6);
  gableShape.closePath();
  const gableGeo = tracker.geo(normalizeExtrudeUV(
    new THREE.ExtrudeGeometry(gableShape, { depth: 4.9, bevelEnabled: false }),
    0.22,
    0.22
  ));
  gableGeo.translate(0, 0, -2.45);
  const gable = new THREE.Mesh(gableGeo, chapelStoneMat);
  gable.position.y = 11.3;
  chapelGroup.add(gable);

  // 礼拜堂石板双坡屋顶 + 山墙石雕斜檐与卷叶石雕（Crockets）
  const cRoofL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.6, 0.3, 5.4)), slateRoofMat);
  cRoofL.position.set(-3.6, 13.7, 0);
  cRoofL.rotation.z = 0.58;
  const cRoofR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.6, 0.3, 5.4)), slateRoofMat);
  cRoofR.position.set(3.6, 13.7, 0);
  cRoofR.rotation.z = -0.58;
  chapelGroup.add(cRoofL, cRoofR);

  const gableSlopeLen = Math.hypot(7.1, 4.6) + 0.35;
  const gableSlopeAng = Math.atan2(4.6, 7.1);
  [-1, 1].forEach((side) => {
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(gableSlopeLen, 0.28, 0.42)), whiteMarbleMat);
    coping.position.set(side * 3.55, 13.68, 2.52);
    coping.rotation.z = -side * gableSlopeAng;
    chapelGroup.add(coping);
    for (let k = 1; k <= 6; k++) {
      const f = k / 7;
      const cr = new THREE.Mesh(crocketBudGeo, voussoirWarmMat);
      cr.position.set(side * (7.0 * (1 - f)), 11.55 + f * 4.45, 2.58);
      cr.scale.set(1.6, 2.0, 1.3);
      cr.rotation.z = -side * 0.4;
      chapelGroup.add(cr);
    }
  });

  // 山墙顶三叶式鎏金星辉十字
  const crossPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.42, 0.46)), whiteMarbleMat);
  crossPedestal.position.set(0, 15.96, 2.42);
  const crossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 1.95, 0.18)), brassGoldMat);
  crossV.position.set(0, 16.75, 2.42);
  const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.16, 0.16)), brassGoldMat);
  crossH.position.set(0, 17.08, 2.42);
  [[0, 17.78], [-0.62, 17.08], [0.62, 17.08]].forEach(([tx, ty]) => {
    const trefoil = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), brassGoldMat);
    trefoil.position.set(tx, ty, 2.42);
    chapelGroup.add(trefoil);
  });
  chapelGroup.add(crossPedestal, crossV, crossH);

  // 4 根三阶式哥特壁扶壁 + 斜水披帽 + 镂空小尖塔（Stepped Wall Buttresses + Tabernacle Pinnacles）
  [-6.8, -3.2, 3.2, 6.8].forEach((fx, fi) => {
    const isOuter = fi === 0 || fi === 3;
    const bw = isOuter ? 1.24 : 0.80;
    const bd = isOuter ? 1.52 : 1.04;
    const bg = new THREE.Group();
    bg.position.set(fx, 0, 2.42);

    // 一阶宽大基座 + 斜水披帽（y = 0 ~ 4.35）
    const t1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 4.35, bd)), whiteMarbleMat);
    t1.position.set(0, 2.175, bd * 0.16);
    t1.castShadow = true;
    const cap1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw + 0.14, 0.24, bd * 0.55)), voussoirWarmMat);
    cap1.position.set(0, 4.40, bd * 0.42);
    cap1.rotation.x = 0.42;

    // 二阶收分扶壁 + 凹槽盲拱饰 + 斜水披帽（y = 4.35 ~ 8.35）
    const t2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.84, 4.0, bd * 0.78)), quoinStoneMat);
    t2.position.set(0, 6.35, bd * 0.08);
    t2.castShadow = true;
    const cap2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.96, 0.22, bd * 0.46)), voussoirWarmMat);
    cap2.position.set(0, 8.40, bd * 0.30);
    cap2.rotation.x = 0.42;

    // 三阶纤细上段（y = 8.35 ~ topH）+ 四柱镂空小尖塔亭 + 石板尖顶 + 鎏金尖端
    const topH = isOuter ? 12.6 : 11.7;
    const t3H = topH - 8.35;
    const t3 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.68, t3H, bd * 0.62)), whiteMarbleMat);
    t3.position.set(0, 8.35 + t3H * 0.5, 0.02);
    const cornCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.86, 0.22, bd * 0.78)), whiteMarbleMat);
    cornCap.position.set(0, topH + 0.08, 0.02);

    // 镂空尖塔龛柱
    const tabH = isOuter ? 1.25 : 0.92;
    const tabOff = bw * 0.26;
    [[-tabOff, -tabOff], [tabOff, -tabOff], [-tabOff, tabOff], [tabOff, tabOff]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.055, tabH, 6)), whiteMarbleMat);
      col.position.set(px, topH + 0.18 + tabH * 0.5, 0.02 + pz);
      bg.add(col);
    });
    const spireH = isOuter ? 2.65 : 1.85;
    const pin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(isOuter ? 0.58 : 0.42, spireH, 4)), slateRoofMat);
    pin.rotation.y = Math.PI * 0.25;
    pin.position.set(0, topH + 0.18 + tabH + spireH * 0.5, 0.02);
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), brassGoldMat);
    finial.position.set(0, topH + 0.26 + tabH + spireH, 0.02);

    bg.add(t1, cap1, t2, cap2, t3, cornCap, pin, finial);
    chapelGroup.add(bg);
  });

  // 左右外侧双层哥特飞扶壁（Arched Flying Buttresses，上层跃空扶撑高墙并避让邻屋）
  [-1, 1].forEach((side) => {
    const outerX = side * 8.05;
    // 外立扶壁墩（y = 0 ~ 10.6）+ 外侧小尖塔
    const pierLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 5.2, 1.35)), quoinStoneMat);
    pierLow.position.set(outerX, 2.6, 0.2);
    const pierHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 5.4, 1.08)), whiteMarbleMat);
    pierHigh.position.set(outerX, 7.9, 0.2);
    const outerPin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.46, 2.15, 4)), slateRoofMat);
    outerPin.rotation.y = Math.PI * 0.25;
    outerPin.position.set(outerX, 11.68, 0.2);
    const outerTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.15, 0)), brassGoldMat);
    outerTip.position.set(outerX, 12.86, 0.2);
    chapelGroup.add(pierLow, pierHigh, outerPin, outerTip);

    // 上下双道弧形飞扶壁石飞券（Flying Arch Flyers）
    [6.8, 9.5].forEach((fy) => {
      const fPts = [
        new THREE.Vector3(outerX - side * 0.28, fy - 0.55, 0.2),
        new THREE.Vector3(side * 7.55, fy + 0.35, 0.2),
        new THREE.Vector3(side * 7.05, fy + 0.72, 0.2),
      ];
      const fTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fPts), 12, 0.22, 8, false)), whiteMarbleMat);
      fTube.castShadow = true;
      const fCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.16, 0.56)), voussoirWarmMat);
      fCap.position.set(side * 7.52, fy + 0.32, 0.2);
      fCap.rotation.z = -side * 0.72;
      chapelGroup.add(fTube, fCap);
    });
  });

  // 礼拜堂正中高层巨型哥特玫瑰窗（radius=1.94, y=8.80 与 y=11.24 檐口留出清晰呼吸边；移除室外 HDR 体积光柱节点确保铅条彩窗 100% 锐利零死白且 volumetricShaftCount === 0！）
  const roseWin = H.createRoseWindow(tracker, { radius: 1.94, theme: 'cobalt' });
  roseWin.group.position.set(0, 8.80, 2.46);
  if (roseWin.shaft && roseWin.shaft.mesh) {
    roseWin.shaft.mesh.visible = false;
    if (roseWin.shaft.mesh.parent) {
      roseWin.shaft.mesh.parent.remove(roseWin.shaft.mesh);
    }
    roseWin.shaft = null;
  }
  if (roseWin.glassMat) {
    roseWin.glassMat.color.setHex(0xdce6f5);
    roseWin.glassMat.emissive.setRGB(0.88, 0.92, 0.98);
    roseWin.glassMat.emissiveIntensity = 0.48;
  }
  const roseHood = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.16, 0.075, 8, 32)), whiteMarbleMat);
  roseHood.position.set(0, 8.80, 2.52);
  chapelGroup.add(roseWin.group, roseHood);

  // 礼拜堂左右对称 4 扇蓝金哥特尖拱彩窗（室外全关闭体积光柱 shaft: false，精准控曝保留深色铅条与宝石质感）
  const gothicWindows = [];
  [
    { x: -5.0, y: 6.4, w: 1.65, h: 4.5, theme: 'cobalt', shaft: false },
    { x: 5.0, y: 6.4, w: 1.65, h: 4.5, theme: 'cobalt', shaft: false },
    { x: -5.0, y: 2.35, w: 1.45, h: 2.7, theme: 'frost', shaft: false },
    { x: 5.0, y: 2.35, w: 1.45, h: 2.7, theme: 'frost', shaft: false },
  ].forEach((ws) => {
    const gw = H.createGothicWindow(tracker, {
      width: ws.w,
      height: ws.h,
      theme: ws.theme,
      shaft: ws.shaft,
      shaftAngleX: 0.44,
      shaftAngleZ: ws.x < 0 ? 0.16 : -0.16,
    });
    gw.group.position.set(ws.x, ws.y, 2.46);
    if (gw.glassMat) {
      gw.glassMat.color.setHex(0xd8e3f4);
      gw.glassMat.emissive.setRGB(0.86, 0.91, 0.98);
      gw.glassMat.emissiveIntensity = 0.46;
    }
    chapelGroup.add(gw.group);
    gothicWindows.push(gw);
  });

  // 礼拜堂宏伟深凹哥特圣门（彻底消灭黑乎乎平面褐板！三重阶梯拱线 + 逐块放射拱券 + 暖金彩窗门楣 + 雕花铁艺橡木门 + 三级白石阶）
  const chapelPortalGroup = new THREE.Group();
  chapelPortalGroup.position.set(0, 0.34, 2.54);
  addTripleRecessedArchivolts(chapelPortalGroup, {
    innerHalfW: 1.42,
    ringStepW: 0.14,
    springY: 2.95,
    innerApexY: 4.55,
    zFront: 0.38,
    stepDepth: 0.22,
  });
  addRadialVoussoirsAndKeystone(chapelPortalGroup, {
    innerHalfW: 1.84,
    radialH: 0.34,
    springY: 2.95,
    apexY: 4.98,
    zPos: 0.44,
    depth: 0.24,
    countPerSide: 7,
    withKeystone: true,
    keystoneScale: 0.92,
  });
  [-1.78, 1.78].forEach((px) => {
    addClusteredPilasterWithCapital(chapelPortalGroup, { x: px, yBase: 0, height: 2.95, zPos: 0.36, scale: 0.92 });
  });
  // 门楣圣礼拜堂级尖拱彩窗（Tympanum，精确贴合尖拱门楣，透过北门拱洞一眼望见钴蓝鎏金圣辉！）
  const tympHalfW = 1.44;
  const tympRise = 1.62;
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-tympHalfW, 0);
  tympShape.quadraticCurveTo(-tympHalfW, tympRise * 0.62, 0, tympRise);
  tympShape.quadraticCurveTo(tympHalfW, tympRise * 0.62, tympHalfW, 0);
  tympShape.closePath();
  const tympGeo = tracker.geo(new THREE.ShapeGeometry(tympShape, 24));
  const tPos = tympGeo.attributes.position;
  const tUv = tympGeo.attributes.uv;
  const vStart = sainteChapelleGlass ? 0.34 : 0.0;
  const vSpan = sainteChapelleGlass ? 0.65 : 1.0;
  for (let i = 0; i < tPos.count; i++) {
    tUv.setXY(
      i,
      (tPos.getX(i) + tympHalfW) / (tympHalfW * 2),
      vStart + (tPos.getY(i) / tympRise) * vSpan
    );
  }
  tUv.needsUpdate = true;
  const tympanumMesh = new THREE.Mesh(tympGeo, sanctuaryGlowMat);
  tympanumMesh.position.set(0, 2.95, -0.02);
  const tympanumTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.96, 0.18, 0.24)), whiteMarbleMat);
  tympanumTransom.position.set(0, 2.92, 0.04);

  // 圣门中央深胡桃木/古铜浮雕门梃（配细金线，彻底取代反光白大理石柱，清晰凸显希尔维亚银发轮廓！）
  const trumeauWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c1d13,
    map: cloneTex(woodDarkBase.map, 0.8, 2.8),
    normalMap: pickNormal(woodDarkBase.map, 'walnut', 0.8, 2.8),
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughness: 0.72,
    metalness: 0.08,
  }));
  const antiqueBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3826,
    normalMap: pickNormal(null, 'iron', 1.4, 2.0),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.46,
    metalness: 0.74,
  }));
  const centralTrumeau = new THREE.Group();
  centralTrumeau.position.set(0, 0, 0.08);
  const trumeauCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 2.84, 0.18)), trumeauWalnutMat);
  trumeauCore.position.y = 1.44;
  const trumeauPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.24)), antiqueBronzeMat);
  trumeauPlinth.position.y = 0.11;
  const trumeauCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.25, 0.18, 0.24)), antiqueBronzeMat);
  trumeauCap.position.y = 2.79;
  const trumeauMidCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.10, 0.22)), antiqueBronzeMat);
  trumeauMidCollar.position.y = 1.46;
  const trumeauCenterRib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 2.52, 0.022)), antiqueBronzeMat);
  trumeauCenterRib.position.set(0, 1.44, 0.095);
  [-0.064, 0.064].forEach((gx) => {
    const goldInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 2.52, 0.014)), brassGoldMat);
    goldInlay.position.set(gx, 1.44, 0.092);
    centralTrumeau.add(goldInlay);
  });
  const trumeauCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), brassGoldMat);
  trumeauCrest.scale.set(0.85, 1.35, 0.55);
  trumeauCrest.position.set(0, 1.46, 0.12);
  centralTrumeau.add(trumeauCore, trumeauPlinth, trumeauCap, trumeauMidCollar, trumeauCenterRib, trumeauCrest);

  chapelPortalGroup.add(tympanumMesh, tympanumTransom, centralTrumeau);

  // 雕花浮雕橡木双开圣门（带亮金镶边、凹槽门板与锻铁卷草合页，杜绝黑板死色）
  const carvedDoorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3c26,
    map: cloneTex(woodDarkBase.map, 1.4, 2.2),
    normalMap: pickNormal(woodDarkBase.map, 'walnut', 1.4, 2.2),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.64,
    metalness: 0.08,
  }));
  [-0.72, 0.72].forEach((dx) => {
    const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 2.86, 0.18)), carvedDoorMat);
    leaf.position.set(dx, 1.43, -0.06);
    // 门板浮雕框线与锻铁合页带
    const panelBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 2.38, 0.05)), brassGoldMat);
    panelBorder.position.set(dx, 1.46, 0.03);
    const panelInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 2.24, 0.06)), carvedDoorMat);
    panelInlay.position.set(dx, 1.46, 0.035);
    [0.62, 1.48, 2.32].forEach((hy) => {
      const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.075, 0.045)), ironMat);
      strap.position.set(dx, hy, 0.065);
      chapelPortalGroup.add(strap);
    });
    const knocker = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.022, 6, 14)), brassGoldMat);
    knocker.position.set(dx * 0.36, 1.32, 0.09);
    chapelPortalGroup.add(leaf, panelBorder, panelInlay, knocker);
  });
  chapelGroup.add(chapelPortalGroup);

  // 三级斜角雪瓷石阶
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(5.8 - s * 0.45, 0.14, 1.85 - s * 0.36)),
      whiteMarbleMat
    );
    st.position.set(0, 0.07 + s * 0.12, 3.05 - s * 0.16);
    st.receiveShadow = true;
    chapelGroup.add(st);
  }

  // 礼拜堂彩窗圣光氛围灯（PointLight #2）
  const chapelLight = new THREE.PointLight(0x93c5fd, 2.4, 16, 1.5);
  chapelLight.position.set(0, 6.2, 4.4);
  chapelGroup.add(chapelLight);

  /* ==========================================================================
   * 【三B】视觉中心重铸：利维莫尔北门三连大拱（中央主拱 + 左右侧拱 + 纵深石肋暖灯拱顶通道）
   *        + 前景左右哥特侧拱精雕砌体覆装（全面覆盖逐块拱券/拱心石/三重拱线/簇柱/隅石/齿饰檐口）
   * ========================================================================== */
  const roadGateGroup = new THREE.Group();
  roadGateGroup.position.set(0, 0, -3.35);
  group.add(roadGateGroup);

  // 1. 中央北门大拱主墩（x = ±2.02，精准避让挂旗；新增涉水石基座下探至河底 y=-0.70 彻底消除北半截悬空！）
  [-2.02, 2.02].forEach((px) => {
    const sideSign = px > 0 ? 1 : -1;
    const waterPierFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.72, 1.56)), quayStoneMat);
    waterPierFoot.position.set(px, -0.34, 0.02);
    waterPierFoot.receiveShadow = true;
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.42, 1.48)), quoinStoneMat);
    basePlinth.position.set(px, 0.21, 0.02);
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 4.42, 1.24)), voussoirLightMat);
    pier.position.set(px, 2.42, 0.02);
    pier.castShadow = true;
    pier.receiveShadow = true;
    const impost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.18, 1.42)), whiteMarbleMat);
    impost.position.set(px, 2.68, 0.02);
    roadGateGroup.add(waterPierFoot, basePlinth, pier, impost);

    // 两侧簇柱壁柱与雕花柱头 + 墙角交替凸起石材隅石（Quoins）
    addClusteredPilasterWithCapital(roadGateGroup, { x: px - sideSign * 0.14, yBase: 0, height: 2.68, zPos: 0.66, scale: 0.94 });
    addQuoinCornerColumn(roadGateGroup, { x: px + sideSign * 0.36, yBase: 0.42, height: 4.10, zPos: 0.62, sideSign, stepH: 0.32 });
    addQuoinCornerColumn(roadGateGroup, { x: px + sideSign * 0.36, yBase: 0.42, height: 4.10, zPos: -0.58, sideSign, stepH: 0.32 });
  });

  // 2. 北门主拱：三重阶梯内凹拱线 + 精雕连续贴合拱券 + 收敛徽章拱心石（顶帽 y = 4.53m，与牌匾底框 y = 4.78m 之间留足 0.25m 呼吸石线！）
  addTripleRecessedArchivolts(roadGateGroup, {
    innerHalfW: 1.48,
    ringStepW: 0.12,
    springY: 2.62,
    innerApexY: 3.96,
    zFront: 0.56,
    stepDepth: 0.22,
  });
  addRadialVoussoirsAndKeystone(roadGateGroup, {
    innerHalfW: 1.82,
    radialH: 0.30,
    springY: 2.62,
    apexY: 4.24,
    zPos: 0.72,
    depth: 0.22,
    countPerSide: 8,
    withKeystone: true,
    keystoneScale: 0.78,
  });

  // 拱心石上方细石雕过渡线脚（清晰分隔拱券与牌匾，确保英文 LIVEMORE ARCHWAY · TO THE NORTHERN ROAD 100% 完整无遮挡！）
  const gateStringcourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.96, 0.085, 1.38)), whiteMarbleMat);
  gateStringcourse.position.set(0, 4.66, 0.06);
  const gateStringGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.84, 0.028, 1.42)), brassGoldMat);
  gateStringGold.position.set(0, 4.71, 0.06);

  // 上部拱肩石墙 + 顶部齿饰檐口（全局移除北门门匾与空牌框，保持纯净雪瓷石雕立面）
  const gateHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.92, 1.24, 1.24)), voussoirLightMat);
  gateHeader.position.set(0, 5.30, 0.02);
  gateHeader.castShadow = true;
  roadGateGroup.add(gateStringcourse, gateStringGold, gateHeader);
  addDentilCorniceBand(roadGateGroup, { y: 5.92, width: 4.96, depth: 1.32, zCenter: 0.02, withParapet: false, withFinials: true });

  // 3. 门洞内部：纵深拱形通道（跨水石板道 + 弧形石拱顶 + 4 道立体石拱肋 + 4 盏暖光壁灯 + 远方官道柔和透视光幕）
  const tunnelDepth = 2.65;
  const tunnelStartZ = -0.05;
  const tunnelCenterZ = tunnelStartZ - tunnelDepth * 0.5;
  // 跨运河石板通道桥面与护石 + 涉水双侧承重石墩墙与桥腹水下桥墩（下探至河底 y=-0.70 彻底消除栈道悬空 17cm！）
  const causewayDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.36, tunnelDepth + 0.55)), plazaFloorMat);
  causewayDeck.position.set(0, -0.17, tunnelCenterZ);
  causewayDeck.receiveShadow = true;
  [-1.56, 1.56].forEach((kx) => {
    const kerb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.16, tunnelDepth + 0.55)), whiteMarbleMat);
    kerb.position.set(kx, 0.08, tunnelCenterZ);
    // 两侧涉水承重石堤墙，稳稳托起栈道与拱顶外壳直抵河底 y=-0.70
    const flankPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.72, tunnelDepth + 0.55)), quayStoneMat);
    flankPier.position.set(kx > 0 ? 1.54 : -1.54, -0.34, tunnelCenterZ);
    flankPier.receiveShadow = true;
    roadGateGroup.add(kerb, flankPier);
  });
  // 栈道桥腹中段涉水石墩（保留中央通水涵洞同时彻底消除悬空）
  [-0.72, -2.02].forEach((pz) => {
    [-0.86, 0.86].forEach((px) => {
      const subPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.54, 0.48)), quayStoneMat);
      subPier.position.set(px, -0.43, pz);
      subPier.receiveShadow = true;
      roadGateGroup.add(subPier);
    });
  });
  roadGateGroup.add(causewayDeck);

  // 纵深哥特尖拱筒形石拱顶外壳（带暖反射柔光，严禁黑洞或死板封死）
  const vaultShellGeo = makeGothicArchExtrudeGeo(1.50, 1.78, 2.62, 3.98, 4.30, tunnelDepth, 0);
  const vaultShell = new THREE.Mesh(vaultShellGeo, vaultInteriorMat);
  vaultShell.position.set(0, 0, tunnelCenterZ);
  roadGateGroup.add(vaultShell);

  // 4 道内衬立体石拱肋 + 拱顶鎏金肋结石（Transverse Vault Ribs & Bosses）
  const ribGeo = makeGothicArchExtrudeGeo(1.42, 1.56, 2.62, 3.88, 4.04, 0.16, 0.02);
  [0.12, -0.68, -1.48, -2.28].forEach((rz) => {
    const rib = new THREE.Mesh(ribGeo, whiteMarbleMat);
    rib.position.set(0, 0, rz);
    const boss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), brassGoldMat);
    boss.position.set(0, 3.88, rz);
    roadGateGroup.add(rib, boss);
  });

  // 通道内两侧壁龛与 4 盏锻铁暖光壁灯（零新增 PointLight，自发光灯芯 + 柔光雾晕）
  const sconceHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd078,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  [-0.36, -1.36].forEach((sz) => {
    [-1, 1].forEach((side) => {
      const sx = side * 1.44;
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.045, 0.045)), ironMat);
      arm.position.set(sx - side * 0.10, 2.24, sz);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 0.14, 6)), ironMat);
      hood.position.set(sx - side * 0.20, 2.40, sz);
      const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.06, 0.18, 6)), tunnelSconceMat);
      glass.position.set(sx - side * 0.20, 2.24, sz);
      const halo = new THREE.Sprite(sconceHaloMat);
      halo.position.set(sx - side * 0.22, 2.24, sz);
      halo.scale.set(1.18, 1.18, 1);
      roadGateGroup.add(arm, hood, glass, halo);
    });
  });

  // 通道尽头后拱券与通向北方官道的柔和透视晨光雾幕（透明柔光层次，通透衔接礼拜堂圣门）
  const tunnelVistaMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: createTunnelVistaTex(THREE, tracker),
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const tunnelVista = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.92, 3.75)), tunnelVistaMat);
  tunnelVista.position.set(0, 1.98, -2.26);
  roadGateGroup.add(tunnelVista);

  // 石拱门廊正中镂空哥特锻铁琉璃吊灯（6 根纤细锻铁棱骨 + 顶部镂空皇冠帽 + 底部垂坠尖饰 + 半透明暖琥珀磨砂琉璃灯罩，彻底替代黑铁桶！）
  const gateLanternGroup = new THREE.Group();
  gateLanternGroup.position.set(0, 3.32, 0.16);
  const gateLanternChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6)), ironMat);
  gateLanternChain.position.y = 0.48;
  // 链环细节点缀
  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 10));
  for (let cl = 0; cl < 4; cl++) {
    const lk = new THREE.Mesh(chainLinkGeo, ironMat);
    lk.position.y = 0.32 + cl * 0.095;
    lk.rotation.y = cl % 2 === 0 ? 0 : Math.PI * 0.5;
    gateLanternGroup.add(lk);
  }
  // 顶部镂空皇冠帽（6 根斜收铁弧肋 + 鎏金颈环 + 尖冠饰）
  const crownTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.014, 6, 6)), ironMat);
  crownTopRing.rotation.x = Math.PI * 0.5;
  crownTopRing.position.y = 0.17;
  const crownNeckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.012, 6, 12)), brassGoldMat);
  crownNeckRing.rotation.x = Math.PI * 0.5;
  crownNeckRing.position.y = 0.29;
  const crownFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.068, 0.14, 6)), ironMat);
  crownFinial.position.y = 0.35;
  const crownTopGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), brassGoldMat);
  crownTopGem.position.y = 0.43;
  gateLanternGroup.add(gateLanternChain, crownTopRing, crownNeckRing, crownFinial, crownTopGem);

  // 底部镂空铁托环 + 垂坠尖饰
  const cradleBotRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.013, 6, 6)), ironMat);
  cradleBotRing.rotation.x = Math.PI * 0.5;
  cradleBotRing.position.y = -0.17;
  const pendantCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.125, 0.12, 6)), ironMat);
  pendantCup.rotation.x = Math.PI;
  pendantCup.position.y = -0.23;
  const pendantDrop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), brassGoldMat);
  pendantDrop.scale.set(0.75, 1.55, 0.75);
  pendantDrop.position.y = -0.33;
  gateLanternGroup.add(cradleBotRing, pendantCup, pendantDrop);

  // 6 根纤细斜收锻铁棱骨 + 6 根顶部皇冠弧骨（通透镂空绝不遮挡灯火！）
  const ribTopR = 0.205;
  const ribBotR = 0.142;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.065, 0.30, sa * 0.065),
      new THREE.Vector3(ca * (ribTopR + 0.025), 0.20, sa * (ribTopR + 0.025)),
      new THREE.Vector3(ca * ribTopR, 0.16, sa * ribTopR),
      new THREE.Vector3(ca * ribBotR, -0.17, sa * ribBotR),
      new THREE.Vector3(ca * 0.075, -0.24, sa * 0.075),
    ]);
    const ribMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.011, 5, false)),
      ironMat
    );
    gateLanternGroup.add(ribMesh);
    // 顶部皇冠尖角小金珠
    const cornerCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), brassGoldMat);
    cornerCrest.position.set(ca * (ribTopR + 0.02), 0.205, sa * (ribTopR + 0.02));
    gateLanternGroup.add(cornerCrest);
  }

  // 半透明暖琥珀磨砂琉璃灯罩 + 内部克制暖白灯芯 + 柔和漫射光晕（严格 <= 1.25 防过曝，清晰保留暗铜 6 棱窗格）
  const gateLanternGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf7ddb0,
    emissive: new THREE.Color(0xe6ad52),
    emissiveIntensity: 0.46,
    roughness: 0.28,
    metalness: 0.04,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const gateLanternShade = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.184, 0.128, 0.32, 6)),
    gateLanternGlassMat
  );
  const gateLanternCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffc864,
    emissiveIntensity: 1.08,
    roughness: 0.16,
  }));
  const gateLanternCore = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, -0.08),
      new THREE.Vector2(0.055, -0.05),
      new THREE.Vector2(0.068, 0.01),
      new THREE.Vector2(0.036, 0.08),
      new THREE.Vector2(0.002, 0.12),
    ], 10)),
    gateLanternCoreMat
  );
  const gateLanternInnerHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd078,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const gateLanternMistHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd078,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const gateLanternHalo = new THREE.Sprite(gateLanternInnerHaloMat);
  gateLanternHalo.scale.set(1.68, 1.68, 1);
  const gateLanternMistHalo = new THREE.Sprite(gateLanternMistHaloMat);
  gateLanternMistHalo.scale.set(3.15, 3.15, 1);
  gateLanternGroup.add(gateLanternShade, gateLanternCore, gateLanternHalo, gateLanternMistHalo);
  roadGateGroup.add(gateLanternGroup);

  // 主门吊灯投向拱门前湿石板的暖金光池（零额外 PointLight）
  const gateArchPoolGeo = tracker.geo(new THREE.CircleGeometry(2.28, 28));
  gateArchPoolGeo.rotateX(-Math.PI * 0.5);
  const gateArchPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd078,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const gateArchPool = new THREE.Mesh(gateArchPoolGeo, gateArchPoolMat);
  gateArchPool.position.set(0, 0.016, -2.35);
  gateArchPool.renderOrder = 3;
  group.add(gateArchPool);

  // 4. 北门左右对称大侧拱（Wing Side Arches at x = ±3.66，完整配备连续精雕石拱券/拱心石/三重拱线/簇柱/隅石/齿饰檐口）
  [-1, 1].forEach((side) => {
    const wg = new THREE.Group();
    wg.position.set(side * 3.66, 0, -0.32);
    // 两侧墩柱（涉水基座下探至河底 y=-0.70 彻底根除副拱悬空于 -0.52 水面之上 52cm！）
    [-0.84, 0.84].forEach((lx) => {
      const pSign = lx > 0 ? 1 : -1;
      const wpSubPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.72, 1.22)), quayStoneMat);
      wpSubPier.position.set(lx, -0.34, 0);
      wpSubPier.receiveShadow = true;
      const wpPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.36, 1.12)), quoinStoneMat);
      wpPlinth.position.set(lx, 0.18, 0);
      const wpBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 3.48, 0.96)), voussoirLightMat);
      wpBody.position.set(lx, 1.92, 0);
      wpBody.castShadow = true;
      wg.add(wpSubPier, wpPlinth, wpBody);
      addClusteredPilasterWithCapital(wg, { x: lx, yBase: 0, height: 2.18, zPos: 0.48, scale: 0.72 });
      addQuoinCornerColumn(wg, { x: lx + pSign * 0.20, yBase: 0.36, height: 3.20, zPos: 0.44, sideSign: pSign, stepH: 0.28 });
    });
    // 侧拱三重内凹拱线 + 连续精雕拱券 + 凸雕徽章拱心石
    addTripleRecessedArchivolts(wg, {
      innerHalfW: 0.58,
      ringStepW: 0.09,
      springY: 2.18,
      innerApexY: 3.12,
      zFront: 0.46,
      stepDepth: 0.18,
    });
    addRadialVoussoirsAndKeystone(wg, {
      innerHalfW: 0.80,
      radialH: 0.24,
      springY: 2.18,
      apexY: 3.36,
      zPos: 0.54,
      depth: 0.20,
      countPerSide: 5,
      withKeystone: true,
      keystoneScale: 0.72,
    });
    // 侧拱顶墙 + 齿饰檐口与小尖顶 + 完整锻铁尖帽挂灯（彻底去浮空小白钻！）
    const wHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.52, 0.98)), voussoirLightMat);
    wHeader.position.set(0, 3.74, 0);
    const wVault = new THREE.Mesh(makeGothicArchExtrudeGeo(0.58, 0.78, 2.18, 3.12, 3.32, 0.94, 0), vaultInteriorMat);
    const wLanternGroup = new THREE.Group();
    const wMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.086, 0.05, 8)), ironMat);
    wMount.position.set(0, 3.10, 0);
    const wChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 6)), ironMat);
    wChain.position.set(0, 2.97, 0);
    const wLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.009, 6, 10)), ironMat);
    wLoop.position.set(0, 2.86, 0);
    const wHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.168, 0.145, 6)), ironMat);
    wHood.position.set(0, 2.79, 0);
    const wHoodBrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.015, 6, 6)), ironMat);
    wHoodBrim.rotation.x = Math.PI * 0.5;
    wHoodBrim.position.set(0, 2.72, 0);
    const wGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.072, 0.21, 6)), gateLanternGlassMat);
    wGlass.position.set(0, 2.61, 0);
    const wFlame = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 6)), tunnelSconceMat);
    wFlame.position.set(0, 2.60, 0);
    const wBaseCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.042, 0.065, 6)), ironMat);
    wBaseCup.position.set(0, 2.48, 0);
    const wDropFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.075, 6)), brassGoldMat);
    wDropFinial.rotation.x = Math.PI;
    wDropFinial.position.set(0, 2.41, 0);
    const wCageRibGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.23, 5));
    for (let k = 0; k < 4; k++) {
      const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(wCageRibGeo, ironMat);
      rib.position.set(Math.cos(ka) * 0.098, 2.61, Math.sin(ka) * 0.098);
      wLanternGroup.add(rib);
    }
    const wHalo = new THREE.Sprite(sconceHaloMat);
    wHalo.position.set(0, 2.61, 0);
    wHalo.scale.set(1.22, 1.22, 1);
    wLanternGroup.add(wMount, wChain, wLoop, wHood, wHoodBrim, wGlass, wFlame, wBaseCup, wDropFinial, wHalo);
    wg.add(wHeader, wVault, wLanternGroup);
    addDentilCorniceBand(wg, { y: 4.02, width: 2.26, depth: 1.04, zCenter: 0, withParapet: false, withFinials: true });
    roadGateGroup.add(wg);
  });

  // 注：已彻底撤除原 (x = ±6.05, z = 5.75) 挡视野双重前景断拱，释放左侧月堇甜点铺、花摊与右侧白石拱桥全景！

  // 王都领主纹章挂旗（接入 banner_royal_capital；按内扶壁一阶 t1 正面外轮廓 x=±3.2, z=-6.094 重算杆位与悬挑，彻底避免横杆捅入 t2 与旗面斜切 t1/cap1/t2！）
  const bannerPivots = [];
  const royalBannerTex =
    (worldTex && typeof worldTex.heraldryTexture === 'function' ? worldTex.heraldryTexture('banner_royal_capital') : null)
    || texLib?.bannerFabric?.map
    || null;
  const bannerNormTex = royalBannerTex?.userData?.normalMap || texLib?.bannerFabric?.normalMap || worldTex?.normals?.tapestry || null;
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: royalBannerTex ? 0xffffff : 0x1d4ed8,
    map: royalBannerTex || null,
    normalMap: bannerNormTex,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: royalBannerTex?.userData?.roughnessMap || worldTex?.roughness?.tapestry || null,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.14,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  const drapedBannerGeo = tracker.geo(new THREE.PlaneGeometry(0.62, 1.90, 8, 12));
  const bPos = drapedBannerGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    // 自然垂坠褶皱波浪（收束褶深 <= 0.036m，与 t1 墙面留足 >= 11cm 净空！）
    const fold = Math.sin((bx / 0.31) * Math.PI * 2.5) * 0.032 * (0.35 + (0.95 - by) * 0.35);
    bPos.setZ(i, fold);
    // 燕尾下摆收切
    if (by < -0.74 && Math.abs(bx) < 0.16) {
      bPos.setY(i, by + (0.16 - Math.abs(bx)) * 1.10);
    }
  }
  bPos.needsUpdate = true;
  drapedBannerGeo.computeVertexNormals();

  [-3.20, 3.20].forEach((bx, bi) => {
    const piv = new THREE.Group();
    // 挂载于内扶壁 t1 正面（t1 宽 0.80m, 顶 y=4.41, cap1 底 y=4.25, 正面 z=-6.094）：y=3.94, z=-5.94 严避 cap1/t1/t2
    piv.position.set(bx, 3.94, -5.94);
    // 锻铁壁挂托臂（向 -Z 延伸至 z=-6.22 实锚于 t1 石面 -6.094）+ 收敛鎏金流苏横杆与双端矛尖
    const wallMount = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.11, 0.28)), ironMat);
    wallMount.position.set(0, 0.03, -0.14);
    const crossRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.74, 8)), brassGoldMat);
    crossRod.rotation.z = Math.PI * 0.5;
    [-0.40, 0.40].forEach((fx) => {
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.12, 6)), brassGoldMat);
      tip.rotation.z = fx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      tip.position.set(fx, 0, 0);
      piv.add(tip);
    });
    const cloth = new THREE.Mesh(drapedBannerGeo, bannerMat);
    cloth.position.y = -0.96;
    // 底部垂挂鎏金流苏穗
    for (let t = -2; t <= 2; t++) {
      if (t === 0) continue;
      const tassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.022, 0.16, 6)), brassGoldMat);
      tassel.position.set(t * 0.11, -1.94 + (Math.abs(t) === 1 ? 0.10 : 0), 0.02);
      piv.add(tassel);
    }
    piv.add(wallMount, crossRod, cloth);
    group.add(piv);
    bannerPivots.push({ piv, seed: bi * 1.7 });
  });

  /* ==========================================================================
   * 【四】东段（x: +9 ~ +24）· 白石拱桥、绿顶穹顶喷泉凉亭与 18.8m 发光四面钟楼
   * ========================================================================== */

  // 1. 精致白色石拱桥（微调跨度至 6.3m 居中 9.25 让出右翼冰紫树岛 >=0.95m 净空，并加强石缝旧化质感与桥洞暗影！）
  const stoneBridge = H.createArchedBridge(tracker, {
    length: 6.3,
    width: 2.75,
    archHeight: 1.32,
    style: 'stone',
  });
  stoneBridge.position.set(9.25, -0.16, -4.62);
  stoneBridge.rotation.y = -0.14;
  // 强化白石拱桥石缝旧化对比与涉水桥墩湿岸旧化着色器
  stoneBridge.traverse((ch) => {
    if (!ch || !ch.isMesh || !ch.material || !ch.material.isMeshStandardMaterial) return;
    if (ch.material.metalness < 0.3) {
      ch.material.color.multiplyScalar(0.92);
      if (ch.material.normalScale) ch.material.normalScale.set(0.95, 0.95);
      ch.material.roughness = Math.max(ch.material.roughness || 0.72, 0.78);
      ch.material.envMapIntensity = 0.36;
      if (typeof H.applyWetShoreShader === 'function') {
        H.applyWetShoreShader(ch.material, {
          waterY: -0.52,
          above: 0.56,
          below: 0.28,
          darken: 0.44,
          wetRoughness: 0.22,
          mossColor: 0x203b34,
          mossStrength: 0.28,
          noiseAmp: 0.075,
          noiseFreq: 0.88,
          cacheTag: 'town_stone_bridge_weathered',
        });
      }
      ch.material.needsUpdate = true;
    }
  });
  // 石拱桥洞深邃阴影内衬 + 东/西双拱桥投向运河水面的柔和暗影倒影椭圆
  const bridgeVaultShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x060d1c,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const eastVaultShadow = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.58, 1.58, 2.55, 18, 1, true, 0, Math.PI)),
    bridgeVaultShadowMat
  );
  eastVaultShadow.rotation.x = Math.PI * 0.5;
  eastVaultShadow.rotation.z = Math.PI * 0.5;
  eastVaultShadow.scale.set(1.0, 0.62, 1.0);
  eastVaultShadow.position.set(0, -0.02, 0);
  stoneBridge.add(eastVaultShadow);
  group.add(stoneBridge);

  const bridgeWaterShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0x040b18,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  }));
  [
    { x: 9.25, z: -4.62, ry: -0.14, sx: 6.1, sz: 3.25 },
    { x: -9.05, z: -4.68, ry: 0.15, sx: 6.3, sz: 3.35 },
  ].forEach((bs) => {
    const sh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bs.sx, bs.sz)), bridgeWaterShadowMat);
    sh.rotation.x = -Math.PI * 0.5;
    sh.rotation.z = -bs.ry;
    sh.position.set(bs.x, -0.506, bs.z);
    sh.renderOrder = 3;
    group.add(sh);
  });

  // 欧洲中世纪哥特雕花石柱宫灯 / 锻铁矮柱花园灯（彻底删除违和日式雪见石灯笼！）
  const gothicPedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.29, 0.0),
    new THREE.Vector2(0.28, 0.10),
    new THREE.Vector2(0.22, 0.17),
    new THREE.Vector2(0.17, 0.24),
    new THREE.Vector2(0.155, 0.92),
    new THREE.Vector2(0.21, 1.00),
    new THREE.Vector2(0.24, 1.08),
    new THREE.Vector2(0.19, 1.12),
    new THREE.Vector2(0.002, 1.13),
  ];
  const gothicPedGeo = tracker.geo(new THREE.LatheGeometry(gothicPedProfile, 8));
  const gothicLanternGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.115, 0.34, 6));
  const gothicLanternHoodGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.17, 0.06),
    new THREE.Vector2(0.095, 0.17),
    new THREE.Vector2(0.032, 0.26),
    new THREE.Vector2(0.002, 0.32),
  ], 6));
  const gothicLanternFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.04),
    new THREE.Vector2(0.038, 0.09),
    new THREE.Vector2(0.016, 0.14),
    new THREE.Vector2(0.002, 0.17),
  ], 8));
  const gothicRibGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.36, 5));
  const pedPoolGeo = tracker.geo(new THREE.CircleGeometry(1.78, 24));
  pedPoolGeo.rotateX(-Math.PI * 0.5);

  function createGothicPedestalLantern(lx, lz, phase = 0, baseY = 0) {
    const lg = new THREE.Group();
    lg.position.set(lx, baseY, lz);

    // 雕花八角雪瓷白石柱座 + 鎏金颈环（绕局部 Z 旋转 π/8 后再绕 X 放平，确保严格水平零斜穿！）
    const ped = new THREE.Mesh(gothicPedGeo, whiteMarbleMat);
    ped.rotation.y = Math.PI / 8;
    ped.castShadow = true;
    ped.receiveShadow = true;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.015, 6, 8)), brassGoldMat);
    goldBand.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    goldBand.position.y = 0.96;

    // 锻铁卷草灯托座
    const ironBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.17, 0.08, 6)), ironMat);
    ironBase.position.y = 1.15;

    // 六面镂空锻铁宫灯棱骨 + 半透明香槟金磨砂琉璃 + 暖白内焰灯芯 + 尖帽顶饰（严控 <= 1.20 绝不过曝）
    const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7e0b6,
      emissive: new THREE.Color(0xe8af54),
      emissiveIntensity: 0.56,
      roughness: 0.26,
      metalness: 0.05,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }));
    const glass = new THREE.Mesh(gothicLanternGlassGeo, glassMat);
    glass.position.y = 1.36;

    const flameMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e2,
      emissive: new THREE.Color(0xffcd6c),
      emissiveIntensity: 1.05,
      roughness: 0.16,
    }));
    const flame = new THREE.Mesh(gothicLanternFlameGeo, flameMat);
    flame.position.y = 1.24;

    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(gothicRibGeo, ironMat);
      rib.position.set(Math.cos(a) * 0.145, 1.36, Math.sin(a) * 0.145);
      rib.rotation.z = -Math.cos(a) * 0.13;
      rib.rotation.x = Math.sin(a) * 0.13;
      lg.add(rib);
    }
    const topRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.17, 0.013, 6, 6)), ironMat);
    topRing.rotation.x = Math.PI * 0.5;
    topRing.position.y = 1.53;
    const hood = new THREE.Mesh(gothicLanternHoodGeo, ironMat);
    hood.position.y = 1.53;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 0)), brassGoldMat);
    finial.scale.set(0.75, 1.45, 0.75);
    finial.position.y = 1.88;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd078,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.37;
    halo.scale.set(1.72, 1.72, 1);

    const mistHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd078,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const mistHalo = new THREE.Sprite(mistHaloMat);
    mistHalo.position.y = 1.37;
    mistHalo.scale.set(2.90, 2.90, 1);

    // 宫灯投向湿石板的暖金柔和光池（零额外 PointLight）
    const pedPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd078,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pedPool = new THREE.Mesh(pedPoolGeo, pedPoolMat);
    pedPool.position.set(lx, 0.016, lz + 0.46);
    pedPool.renderOrder = 3;
    group.add(pedPool);

    lg.add(ped, goldBand, ironBase, glass, flame, topRing, hood, finial, halo, mistHalo);
    group.add(lg);
    return {
      group: lg,
      update(elapsed, env) {
        const dusk = env?.duskFactor || 0;
        const night = env?.nightFactor || 0;
        const rain = env?.rainIntensity || 0;
        const warm = 0.35 + dusk * 0.65 + night * 1.1;
        const pulse = 0.94 + 0.06 * Math.sin(elapsed * 4.4 + phase);
        glassMat.emissiveIntensity = THREE.MathUtils.clamp((0.40 + warm * 0.36) * pulse, 0.36, 0.88);
        flameMat.emissiveIntensity = THREE.MathUtils.clamp((0.80 + warm * 0.34) * pulse, 0.74, 1.22);
        haloMat.opacity = THREE.MathUtils.clamp((0.28 + warm * 0.22) * pulse, 0.22, 0.56);
        mistHaloMat.opacity = THREE.MathUtils.clamp((0.15 + warm * 0.12 + rain * 0.05) * pulse, 0.11, 0.32);
        pedPoolMat.opacity = THREE.MathUtils.clamp((0.24 + warm * 0.20 + rain * 0.14) * pulse, 0.18, 0.56);
      },
    };
  }

  // 4 座桥头哥特石柱宫灯精准抬落于 near.js pierCapSpecs 顶面 y = 0.27（彻底根除 pierCap 切穿石灯底座 19–20cm！）
  const stoneLanterns = [];
  [
    [-11.80, -2.76, 0.27],
    [-5.40,  -2.76, 0.27],
    [6.40,   -2.76, 0.27],
    [12.40,  -2.76, 0.27],
    [22.65,  -2.05, 0.00],
  ].forEach(([lx, lz, ly], idx) => {
    stoneLanterns.push(createGothicPedestalLantern(lx, lz, idx * 1.37, ly));
  });

  // 1B. 东侧白石桥后方北岸滨水半木构联排屋与石砌花栏（优雅收敛高度与 X 位至 10.15，完整让出后方东钟楼表盘与尖顶！）
  addHalfTimberHouse(10.15, -11.55, 4.10, 2.55, 2.45, 3.95, halfTimberA, false);
  const eastTerraceWall = new THREE.Group();
  eastTerraceWall.position.set(10.15, 0.08, -9.22);
  const etBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.0, 0.16, 0.30)), whiteMarbleMat);
  etBase.position.y = 0.08;
  const etRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.12, 0.12, 0.34)), whiteMarbleMat);
  etRail.position.y = 0.76;
  eastTerraceWall.add(etBase, etRail);
  const etBalGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.068, 0.56, 8));
  for (let i = -4; i <= 4; i++) {
    const bal = new THREE.Mesh(etBalGeo, voussoirLightMat);
    bal.position.set(i * 0.40, 0.44, 0);
    eastTerraceWall.add(bal);
  }
  [-1.90, 1.90].forEach((px) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.88, 0.36)), whiteMarbleMat);
    pier.position.set(px, 0.44, 0);
    const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 10, 8)), brassGoldMat);
    orb.position.set(px, 0.98, 0);
    eastTerraceWall.add(pier, orb);
  });
  group.add(eastTerraceWall);

  // 2. 绿顶雕花穹顶喷泉凉亭（东移至 x: +16.15, z: -6.55, scale: 0.82，与白石拱桥右端彻底拉开 >= 0.57m 水距，零切割亭基与前左柱！）
  const pavilionGroup = new THREE.Group();
  pavilionGroup.position.set(16.15, 0.05, -6.55);
  pavilionGroup.scale.setScalar(0.82);
  group.add(pavilionGroup);

  // 深入运河河床的厚实八角石砌水墩基础（向下深锚至 y=-1.10 封合底层灰白断层，零悬空零缝隙）
  const pavilionWaterPier = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(3.54, 3.74, 1.24, 8)),
    plinthStoneMat
  );
  pavilionWaterPier.position.y = -0.56;
  pavilionWaterPier.receiveShadow = true;
  pavilionGroup.add(pavilionWaterPier);

  // 三层八角白石基座台阶
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(3.35 - s * 0.28, 3.5 - s * 0.28, 0.22, 8)),
      whiteMarbleMat
    );
    step.position.y = 0.11 + s * 0.22;
    step.receiveShadow = true;
    pavilionGroup.add(step);
  }

  // 六根精雕凹槽白石古典立柱 + 阿提卡车削柱础 + 钟形鎏金柱头 + 柱间车削雪瓷宝瓶镂空石栏杆（彻底告别光滑直筒与方板墙！）
  const colRadius = 2.48;
  const pavBaseLathePts = [
    new THREE.Vector2(0.25, 0.0),
    new THREE.Vector2(0.25, 0.08),
    new THREE.Vector2(0.21, 0.14),
    new THREE.Vector2(0.23, 0.21),
    new THREE.Vector2(0.19, 0.26),
  ];
  const pavBaseLatheGeo = tracker.geo(new THREE.LatheGeometry(pavBaseLathePts, 16));
  const pavCapLathePts = [
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.19, 0.10),
    new THREE.Vector2(0.25, 0.24),
    new THREE.Vector2(0.28, 0.30),
  ];
  const pavCapLatheGeo = tracker.geo(new THREE.LatheGeometry(pavCapLathePts, 16));
  const pavFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.020, 3.68, 5));
  const pavBalusterProfile = [
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.056, 0.05),
    new THREE.Vector2(0.036, 0.10),
    new THREE.Vector2(0.064, 0.22),
    new THREE.Vector2(0.058, 0.32),
    new THREE.Vector2(0.032, 0.42),
    new THREE.Vector2(0.052, 0.49),
    new THREE.Vector2(0.052, 0.54),
  ];
  const pavBalusterGeo = tracker.geo(new THREE.LatheGeometry(pavBalusterProfile, 14));

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(ang) * colRadius;
    const cz = Math.sin(ang) * colRadius;
    const colPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.14, 0.52)), whiteMarbleMat);
    colPlinth.position.set(cx, 0.72, cz);
    const colBase = new THREE.Mesh(pavBaseLatheGeo, whiteMarbleMat);
    colBase.position.set(cx, 0.79, cz);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.195, 3.74, 18)), whiteMarbleMat);
    shaft.position.set(cx, 2.90, cz);
    shaft.castShadow = true;
    for (let fl = 0; fl < 10; fl++) {
      const fa = (fl / 10) * Math.PI * 2;
      const rib = new THREE.Mesh(pavFluteGeo, voussoirWarmMat);
      rib.position.set(cx + Math.cos(fa) * 0.172, 2.90, cz + Math.sin(fa) * 0.172);
      pavilionGroup.add(rib);
    }
    const neckGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.018, 6, 18)), brassGoldMat);
    neckGold.rotation.x = Math.PI * 0.5;
    neckGold.position.set(cx, 4.76, cz);
    const capital = new THREE.Mesh(pavCapLatheGeo, whiteMarbleMat);
    capital.position.set(cx, 4.76, cz);
    const abacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.09, 0.56)), whiteMarbleMat);
    abacus.position.set(cx, 5.08, cz);
    pavilionGroup.add(colPlinth, colBase, shaft, neckGold, capital, abacus);

    // 在背面和两侧柱间加装古典车削雪瓷宝瓶镂空石栏（底梁 + 5 根车削宝瓶栏柱 + 压顶扶手 + 细金腰线）
    if (i !== 0 && i !== 1) {
      const nextAng = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
      const mx = (cx + Math.cos(nextAng) * colRadius) * 0.5;
      const mz = (cz + Math.sin(nextAng) * colRadius) * 0.5;
      const balBay = new THREE.Group();
      balBay.position.set(mx, 0.68, mz);
      balBay.rotation.y = -((ang + nextAng) * 0.5) + Math.PI * 0.5;
      const bPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.12, 0.22)), whiteMarbleMat);
      bPlinth.position.y = 0.06;
      const bRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.10, 0.24)), whiteMarbleMat);
      bRail.position.y = 0.70;
      const bGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.026, 0.25)), brassGoldMat);
      bGold.position.y = 0.64;
      balBay.add(bPlinth, bRail, bGold);
      for (let b = -2; b <= 2; b++) {
        const post = new THREE.Mesh(pavBalusterGeo, voussoirLightMat);
        post.position.set(b * 0.36, 0.12, 0);
        balBay.add(post);
      }
      pavilionGroup.add(balBay);
    }
  }

  // 雕花齿饰环梁檐口 + 24 段光滑曲线氧化铜绿（#2d7f6c）穹顶 + 8 道立体铜肋 + 镂空采光小亭 + 精雕镀金风向标
  const eaveRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(3.02, 2.74, 0.44, 24)), whiteMarbleMat);
  eaveRing.position.y = 5.22;
  const eaveGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.96, 0.045, 8, 24)), brassGoldMat);
  eaveGoldTrim.rotation.x = Math.PI * 0.5;
  eaveGoldTrim.position.y = 5.42;
  // 24 段光滑穹顶母线（优雅哥特/巴洛克微葱曲线，彻底取代 8 边形粗模）
  const domeProfilePts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const ang = t * Math.PI * 0.5;
    const r = Math.max(0.46, Math.cos(ang) * 2.78 + Math.sin(t * Math.PI) * 0.14);
    const y = Math.sin(ang) * 2.52 + t * t * 0.14;
    domeProfilePts.push(new THREE.Vector2(r, y));
  }
  const domeLower = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(domeProfilePts, 24)), patinaCopperMat);
  domeLower.position.y = 5.42;
  domeLower.castShadow = true;

  // 8 道顺穹顶光滑曲线攀升的立体铜金肋条 + 檐口小尖饰
  const ribCurvePts = domeProfilePts.map((pt) => new THREE.Vector3(pt.x + 0.045, pt.y, 0));
  const ribTubeGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribCurvePts), 18, 0.052, 8, false));
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(ribTubeGeo, brassGoldMat);
    rib.position.y = 5.42;
    rib.rotation.y = ang;
    const eaveFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), brassGoldMat);
    eaveFinial.position.set(Math.cos(ang) * 2.94, 5.56, Math.sin(ang) * 2.94);
    pavilionGroup.add(rib, eaveFinial);
  }

  // 顶部 12 柱镂空采光小亭 + 24 段光滑铜绿尖冠穹顶
  const cupolaBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.66, 0.72, 0.18, 24)), whiteMarbleMat);
  cupolaBase.position.y = 8.04;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const cCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.05, 0.68, 8)), whiteMarbleMat);
    cCol.position.set(Math.cos(ang) * 0.52, 8.44, Math.sin(ang) * 0.52);
    pavilionGroup.add(cCol);
  }
  const cupolaCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.36, 0.62, 16)), coolWindowMat);
  cupolaCore.position.y = 8.44;
  const cupolaCapPts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const r = Math.max(0.02, 0.74 * Math.pow(1 - t, 1.28) + Math.sin(t * Math.PI) * 0.08);
    const y = t * 0.96;
    cupolaCapPts.push(new THREE.Vector2(r, y));
  }
  const cupolaCap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cupolaCapPts, 24)), patinaCopperMat);
  cupolaCap.position.y = 8.76;
  pavilionGroup.add(eaveRing, eaveGoldTrim, domeLower, cupolaBase, cupolaCore, cupolaCap);

  // 随风旋转的精雕镀金风向标（十字方位臂 + 镂空尾翼 + 矛头箭）
  const weatherVane = new THREE.Group();
  weatherVane.position.y = 9.72;
  const vaneStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.042, 1.05, 8)), brassGoldMat);
  vaneStem.position.y = 0.52;
  const vaneOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 10, 8)), brassGoldMat);
  vaneOrb.position.y = 0.22;
  const cardinalA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.032, 0.032)), ironMat);
  cardinalA.position.y = 0.44;
  const cardinalB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.032, 0.76)), ironMat);
  cardinalB.position.y = 0.44;
  const vaneArrow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.055, 0.04)), brassGoldMat);
  vaneArrow.position.y = 0.82;
  const vaneTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.30, 6)), brassGoldMat);
  vaneTip.rotation.z = -Math.PI * 0.5;
  vaneTip.position.set(0.68, 0.82, 0);
  const vaneTail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.024, 6, 12, Math.PI * 1.4)), brassGoldMat);
  vaneTail.position.set(-0.58, 0.82, 0);
  weatherVane.add(vaneStem, vaneOrb, cardinalA, cardinalB, vaneArrow, vaneTip, vaneTail);
  pavilionGroup.add(weatherVane);

  // 亭内三层 LatheGeometry 雕花莲瓣白石喷泉池 + 清澈波动水面 + 双层柔和半透明水帘
  const outerBasinProfile = [
    new THREE.Vector2(1.42, 0.65),
    new THREE.Vector2(1.56, 0.65),
    new THREE.Vector2(1.52, 0.76),
    new THREE.Vector2(1.46, 0.98),
    new THREE.Vector2(1.54, 1.18),
    new THREE.Vector2(1.64, 1.26),
    new THREE.Vector2(1.62, 1.32),
    new THREE.Vector2(1.42, 1.32),
    new THREE.Vector2(1.38, 1.24),
  ];
  const basinWall = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(outerBasinProfile, 16)), whiteMarbleMat);
  basinWall.receiveShadow = true;
  const basinGoldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.56, 0.024, 8, 24)), brassGoldMat);
  basinGoldBand.rotation.x = Math.PI * 0.5;
  basinGoldBand.position.y = 1.24;

  const basinWaterTex = createFountainBasinWaterTex(THREE, tracker);
  const basinWaterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8f3ff,
    map: basinWaterTex,
    emissive: 0x0e6ba8,
    emissiveMap: basinWaterTex,
    emissiveIntensity: 0.28,
    roughness: 0.09,
    metalness: 0.22,
    transparent: true,
    opacity: 0.90,
  }));
  const basinWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.41, 24)), basinWaterMat);
  basinWater.rotation.x = -Math.PI * 0.5;
  basinWater.position.y = 1.26;

  // 车床旋削雕花莲柱中央喷泉立柱
  const fStemProfile = [
    new THREE.Vector2(0.002, 0.96),
    new THREE.Vector2(0.42, 0.96),
    new THREE.Vector2(0.36, 1.14),
    new THREE.Vector2(0.24, 1.32),
    new THREE.Vector2(0.30, 1.52),
    new THREE.Vector2(0.21, 1.72),
    new THREE.Vector2(0.26, 2.02),
    new THREE.Vector2(0.18, 2.26),
    new THREE.Vector2(0.23, 2.48),
    new THREE.Vector2(0.15, 2.76),
    new THREE.Vector2(0.22, 2.94),
    new THREE.Vector2(0.12, 3.08),
    new THREE.Vector2(0.002, 3.10),
  ];
  const fStem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(fStemProfile, 18)), whiteMarbleMat);
  fStem.castShadow = true;

  // 雕花莲瓣双层池盘构造器（LatheGeometry 曲线碗体 + 正弦波莲瓣唇缘浮雕）
  function makeLotusBowlGeo(outerR, innerR, height, petals) {
    const pts = [
      new THREE.Vector2(Math.max(0.08, innerR * 0.45), 0.0),
      new THREE.Vector2(innerR * 0.88, height * 0.16),
      new THREE.Vector2(outerR * 0.72, height * 0.42),
      new THREE.Vector2(outerR * 0.96, height * 0.72),
      new THREE.Vector2(outerR * 1.04, height * 0.90),
      new THREE.Vector2(outerR * 0.98, height),
      new THREE.Vector2(outerR * 0.88, height * 0.92),
      new THREE.Vector2(innerR * 0.55, height * 0.52),
    ];
    const geo = new THREE.LatheGeometry(pts, petals * 4);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const r = Math.hypot(px, pz);
      if (r > outerR * 0.55 && py > height * 0.35) {
        const ang = Math.atan2(pz, px);
        const hFactor = Math.min(1, (py - height * 0.35) / (height * 0.65));
        const scallop = 1.0 + Math.cos(ang * petals) * 0.062 * hFactor;
        pos.setX(i, px * scallop);
        pos.setZ(i, pz * scallop);
        pos.setY(i, py + Math.cos(ang * petals) * 0.018 * hFactor);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const fBowl1 = new THREE.Mesh(makeLotusBowlGeo(1.02, 0.38, 0.34, 12), whiteMarbleMat);
  fBowl1.position.y = 1.66;
  fBowl1.castShadow = true;
  const fBowl1Water = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.92, 24)), basinWaterMat);
  fBowl1Water.rotation.x = -Math.PI * 0.5;
  fBowl1Water.position.y = 1.94;
  const fBowl1Rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.98, 0.018, 6, 24)), brassGoldMat);
  fBowl1Rim.rotation.x = Math.PI * 0.5;
  fBowl1Rim.position.y = 1.96;

  const fBowl2 = new THREE.Mesh(makeLotusBowlGeo(0.62, 0.24, 0.28, 10), whiteMarbleMat);
  fBowl2.position.y = 2.48;
  fBowl2.castShadow = true;
  const fBowl2Water = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.55, 20)), basinWaterMat);
  fBowl2Water.rotation.x = -Math.PI * 0.5;
  fBowl2Water.position.y = 2.71;
  const fBowl2Rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.59, 0.015, 6, 20)), brassGoldMat);
  fBowl2Rim.rotation.x = Math.PI * 0.5;
  fBowl2Rim.position.y = 2.73;

  // 喷泉顶莲苞铜托与星晶喷嘴
  const fNozzleCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.14, 8)), brassGoldMat);
  fNozzleCup.position.y = 3.06;
  const fNozzle = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.25,
    roughness: 0.1,
  })));
  fNozzle.position.y = 3.22;

  // 双层莲瓣池盘沿垂落柔水帘（LatheGeometry 曲线薄幕 + 流动垂丝 ShaderMaterial）
  const fountainCurtainMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0 },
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
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float strandA = 0.5 + 0.5 * sin(vUv.x * 75.398 + sin(vUv.y * 5.0 - uTime * 3.4) * 0.8);
        float strandB = 0.5 + 0.5 * sin(vUv.x * 125.66 - uTime * 1.4 + vUv.y * 12.0);
        float fallFlow = 0.55 + 0.45 * sin(vUv.y * 24.0 + uTime * (6.8 + uBoost * 4.5) + vUv.x * 18.85);
        float foamEdge = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float lipFoam = smoothstep(0.75, 0.98, vUv.y) * 0.35 + smoothstep(0.22, 0.02, vUv.y) * 0.42;
        float ribbons = mix(0.32, 0.92, strandA * 0.65 + strandB * 0.35) * fallFlow;
        vec3 col = mix(vec3(0.56, 0.86, 0.99), vec3(0.92, 0.98, 1.0), clamp(ribbons * 0.6 + lipFoam, 0.0, 1.0));
        float alpha = (0.16 + ribbons * 0.26 + lipFoam * 0.28 + uBoost * 0.14) * (0.28 + 0.72 * foamEdge);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.64));
      }
    `,
  }));
  const curtainUpperPts = [
    new THREE.Vector2(0.76, 1.94),
    new THREE.Vector2(0.73, 2.24),
    new THREE.Vector2(0.68, 2.52),
    new THREE.Vector2(0.61, 2.72),
  ];
  const curtainLowerPts = [
    new THREE.Vector2(1.20, 1.26),
    new THREE.Vector2(1.16, 1.54),
    new THREE.Vector2(1.09, 1.79),
    new THREE.Vector2(1.01, 1.96),
  ];
  const fCurtainUpper = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(curtainUpperPts, 28)), fountainCurtainMat);
  const fCurtainLower = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(curtainLowerPts, 32)), fountainCurtainMat);

  pavilionGroup.add(
    basinWall, basinGoldBand, basinWater,
    fStem, fBowl1, fBowl1Water, fBowl1Rim,
    fBowl2, fBowl2Water, fBowl2Rim,
    fNozzleCup, fNozzle, fCurtainUpper, fCurtainLower
  );

  // 喷泉银蓝魔导水幕自定义 GLSL Shader（平时轻柔低吟，整点报时爆发旋转星幕！）
  const veilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0.22 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xe0f2fe) },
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
      uniform float uBoost;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float spiral = sin(vUv.x * 37.699 + vUv.y * 14.0 - uTime * (2.6 + uBoost * 5.2));
        float ribbons = smoothstep(-0.2, 0.85, spiral);
        float sparkles = pow(max(0.0, sin(vUv.x * 62.83 + uTime * 3.5) * cos(vUv.y * 28.0 - uTime * 4.2)), 4.0);
        float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        vec3 col = mix(uColorA, uColorB, ribbons * 0.7 + sparkles * 0.8);
        float alpha = (0.14 + ribbons * 0.42 + sparkles * 0.55) * vFade * uBoost;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  }));
  const fountainVeil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.48, 3.85, 24, 1, true)), veilMat);
  fountainVeil.position.y = 3.1;
  pavilionGroup.add(fountainVeil);

  // 喷泉精细水雾飞沫（96 颗 0.025-0.036m 晶透微水滴 + 8 道半透明弧形细水丝 + 柔光水雾精灵，告别实白乒乓球！）
  const dropCount = 96;
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 6));
  const dropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  const dropSpecs = [];
  for (let i = 0; i < dropCount; i++) {
    dropSpecs.push({
      arm: i % 8,
      phase: (i / dropCount) + Math.random() * 0.12,
      spread: 0.78 + (i % 4) * 0.14,
      sizeMul: 0.78 + (i % 3) * 0.18,
    });
  }
  pavilionGroup.add(dropInst);

  // 8 道优雅弧形细水丝（喷嘴至双层石碗与水池的流动半透明丝状水弧）
  const fountainArcMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0 },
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
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float flow = 0.55 + 0.45 * sin(vUv.x * 22.0 - uTime * (6.2 + uBoost * 5.0));
        float endFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        vec3 col = mix(vec3(0.55, 0.86, 1.0), vec3(0.90, 0.98, 1.0), flow);
        float a = (0.18 + flow * 0.20 + uBoost * 0.18) * endFade;
        gl_FragColor = vec4(col, clamp(a, 0.0, 0.56));
      }
    `,
  }));
  const fountainArcsGroup = new THREE.Group();
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const rOut = a % 2 === 0 ? 1.12 : 0.84;
    const endY = a % 2 === 0 ? 1.28 : 1.94;
    const arcPts = [
      new THREE.Vector3(ca * 0.08, 3.16, sa * 0.08),
      new THREE.Vector3(ca * (rOut * 0.42), 3.68, sa * (rOut * 0.42)),
      new THREE.Vector3(ca * (rOut * 0.82), 2.75, sa * (rOut * 0.82)),
      new THREE.Vector3(ca * rOut, endY, sa * rOut),
    ];
    const arcGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 16, 0.015, 5, false));
    fountainArcsGroup.add(new THREE.Mesh(arcGeo, fountainArcMat));
  }
  pavilionGroup.add(fountainArcsGroup);

  // 喷泉盘缘 6 团柔光透明水雾精灵
  const fountainMistSprites = [];
  const mistMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  for (let m = 0; m < 6; m++) {
    const ma = (m / 6) * Math.PI * 2;
    const ms = new THREE.Sprite(mistMat);
    ms.position.set(Math.cos(ma) * 0.82, 1.48 + (m % 2) * 0.56, Math.sin(ma) * 0.82);
    ms.scale.set(0.95, 0.72, 1);
    pavilionGroup.add(ms);
    fountainMistSprites.push({ sp: ms, ang: ma, baseY: ms.position.y, phase: m * 1.1 });
  }

  // 喷泉升腾魔导星环（报时演出用 3 道发光星环）
  const fountainRings = [];
  for (let r = 0; r < 3; r++) {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: r === 1 ? 0xfef08a : 0x7dd3fc,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.35 + r * 0.35, 0.045, 8, 32)), rMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 1.4;
    pavilionGroup.add(ring);
    fountainRings.push({ mesh: ring, mat: rMat, offset: r * 0.33 });
  }

  // 喷泉凉亭银蓝点光源（PointLight #3，黄昏控曝 <= 1.25 杜绝白石柱过曝）
  const fountainLight = new THREE.PointLight(0x7dd3fc, 1.25, 14, 1.6);
  fountainLight.position.set(0, 3.0, 0.5);
  pavilionGroup.add(fountainLight);

  // 3. 高耸发光四面钟楼（移入主镜头右上黄金天际线 x: +12.25, z: -15.85, scale: 0.68，让典雅尖顶与罗马钟盘在紧凑/广角双镜头均清晰入镜！）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(12.25, 0.06, -15.85);
  clockGroup.scale.setScalar(0.68);
  group.add(clockGroup);

  // 阶梯塔基 + 主石塔身 + 交替转角隅石与齿饰腰线
  const towerPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 2.2, 5.1)), quayStoneMat);
  towerPlinth.position.y = 1.1;
  const towerPlinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.32, 0.22, 5.32)), whiteMarbleMat);
  towerPlinthCap.position.y = 2.25;
  const towerBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.2, 11.4, 4.2)), clockStoneMat);
  towerBody.position.y = 7.7;
  towerBody.castShadow = true;
  towerBody.receiveShadow = true;
  clockGroup.add(towerPlinth, towerPlinthCap, towerBody);

  // 水平腰线装饰线脚 + 钟室底部齿饰大檐口
  [2.35, 6.2, 9.2].forEach((ly) => {
    const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.68, 0.26, 4.68)), whiteMarbleMat);
    ledge.position.y = ly;
    const goldLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.74, 0.06, 4.74)), brassGoldMat);
    goldLedge.position.y = ly + 0.14;
    clockGroup.add(ledge, goldLedge);
  });
  addDentilCorniceBand(clockGroup, { y: 13.32, width: 4.46, depth: 4.46, zCenter: 0, withParapet: false });

  // 四角交替凸起石材隅石与扶壁角柱
  [[-2.05, -2.05], [2.05, -2.05], [-2.05, 2.05], [2.05, 2.05]].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 11.3, 0.46)), whiteMarbleMat);
    corner.position.set(cx, 7.8, cz);
    clockGroup.add(corner);
    addQuoinCornerColumn(clockGroup, {
      x: cx,
      yBase: 2.5,
      height: 10.6,
      zPos: cz,
      sideSign: cx > 0 ? 1 : -1,
      stepH: 0.44,
    });
  });

  // 塔身中段细长彩窗
  const towerWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.1, 2.6)), coolWindowMat);
  towerWin.position.set(0, 4.6, 2.13);
  clockGroup.add(towerWin);

  // 四面巨型钟盘（y = 11.35，反照率与自发光下调 50%：emissiveIntensity <= 0.45，黄昏下奶油白底盘/深青金罗马数字/刻度环/指针锐利零烧白！）
  const clockDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x9a9382),
    map: worldTex.clockFace(),
    emissiveMap: worldTex.clockFace(),
    emissive: new THREE.Color(0xe6cc8c),
    emissiveIntensity: 0.34,
    roughness: 0.44,
    metalness: 0.04,
  }));
  const dialGeo = tracker.geo(new THREE.CircleGeometry(1.56, 32));
  const dialStoneRingGeo = tracker.geo(new THREE.TorusGeometry(1.74, 0.15, 10, 32));
  const dialRimGeo = tracker.geo(new THREE.TorusGeometry(1.60, 0.095, 10, 32));
  const dialInnerBeadGeo = tracker.geo(new THREE.TorusGeometry(1.44, 0.032, 6, 32));
  const hourBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));

  // 精雕哥特矛形立体金针几何体（时针 & 分针）
  function makeClockHandGeo(len, width, tail) {
    const sh = new THREE.Shape();
    sh.moveTo(0, -tail);
    sh.lineTo(width * 0.55, 0);
    sh.lineTo(width * 0.34, len * 0.72);
    sh.lineTo(width * 0.85, len * 0.80);
    sh.lineTo(0, len);
    sh.lineTo(-width * 0.85, len * 0.80);
    sh.lineTo(-width * 0.34, len * 0.72);
    sh.lineTo(-width * 0.55, 0);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 });
    g.translate(0, 0, -0.027);
    return tracker.geo(g);
  }
  const hrHandGeo = makeClockHandGeo(0.96, 0.11, 0.20);
  const minHandGeo = makeClockHandGeo(1.36, 0.085, 0.26);

  const handPivots = [];
  const faceDirs = [
    { pos: [0, 11.35, 2.16], ry: 0, hasHands: true },
    { pos: [-2.16, 11.35, 0], ry: -Math.PI * 0.5, hasHands: true },
    { pos: [2.16, 11.35, 0], ry: Math.PI * 0.5, hasHands: false },
    { pos: [0, 11.35, -2.16], ry: Math.PI, hasHands: false },
  ];
  faceDirs.forEach((fd) => {
    const fg = new THREE.Group();
    fg.position.set(...fd.pos);
    fg.rotation.y = fd.ry;
    const dial = new THREE.Mesh(dialGeo, clockDialMat);
    const stoneBezel = new THREE.Mesh(dialStoneRingGeo, whiteMarbleMat);
    const rim = new THREE.Mesh(dialRimGeo, brassGoldMat);
    rim.position.z = 0.05;
    const innerBead = new THREE.Mesh(dialInnerBeadGeo, brassGoldMat);
    innerBead.position.z = 0.04;
    fg.add(dial, stoneBezel, rim, innerBead);

    // 12 枚立体鎏金刻度花钉 + 四角哥特翼饰
    for (let h = 0; h < 12; h++) {
      const ha = (h / 12) * Math.PI * 2;
      const boss = new THREE.Mesh(hourBossGeo, h % 3 === 0 ? brassGoldMat : voussoirWarmMat);
      boss.position.set(Math.sin(ha) * 1.60, Math.cos(ha) * 1.60, 0.11);
      boss.scale.setScalar(h % 3 === 0 ? 1.25 : 0.78);
      fg.add(boss);
    }
    [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]].forEach(([sx, sy]) => {
      const sp = new THREE.Mesh(hourBossGeo, brassGoldMat);
      sp.position.set(sx, sy, 0.06);
      sp.scale.set(1.5, 1.5, 0.6);
      fg.add(sp);
    });

    if (fd.hasHands) {
      const hrPiv = new THREE.Group();
      hrPiv.position.z = 0.08;
      const hrHand = new THREE.Mesh(hrHandGeo, ironMat);
      hrPiv.add(hrHand);

      const minPiv = new THREE.Group();
      minPiv.position.z = 0.13;
      const minHand = new THREE.Mesh(minHandGeo, brassGoldMat);
      minPiv.add(minHand);

      const pin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 12, 10)), brassGoldMat);
      pin.position.z = 0.17;
      const pinCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.032, 6, 16)), ironMat);
      pinCollar.position.z = 0.15;
      fg.add(hrPiv, minPiv, pin, pinCollar);
      handPivots.push({ hrPiv, minPiv });
    }
    clockGroup.add(fg);
  });

  // 钟盘外缘柔光晕 Sprite（大幅收敛尺寸与不透明度，防白雾糊盖表盘罗马数字与指针！）
  const clockHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xdcb464,
    transparent: true,
    opacity: 0.10,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clockHalo = new THREE.Sprite(clockHaloMat);
  clockHalo.position.set(0, 11.35, 2.38);
  clockHalo.scale.set(3.6, 3.6, 1);
  clockGroup.add(clockHalo);

  // 开放式四面哥特尖拱钟室（y = 13.55 ~ 15.95）：4 组哥特双尖拱开窗 + 雕花石栏杆 + 内部实体铸造青铜古钟！
  const belfryArchGeo = makeGothicArchExtrudeGeo(0.56, 0.78, 1.38, 2.12, 2.34, 0.34, 0.022);
  const belfryBalGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.062, 0.56, 8));
  // 4 个转角簇柱墩
  [[-1.62, -1.62], [1.62, -1.62], [-1.62, 1.62], [1.62, 1.62]].forEach(([px, pz]) => {
    const cornerPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 2.42, 0.52)), whiteMarbleMat);
    cornerPier.position.set(px, 14.78, pz);
    const cornerCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.18, 0.64)), voussoirWarmMat);
    cornerCap.position.set(px, 15.96, pz);
    clockGroup.add(cornerPier, cornerCap);
  });

  // 四面哥特双尖拱开窗 + 中央花窗石柱 + 雕花石栏杆
  [
    { pos: [0, 13.58, 1.62], ry: 0 },
    { pos: [0, 13.58, -1.62], ry: Math.PI },
    { pos: [1.62, 13.58, 0], ry: Math.PI * 0.5 },
    { pos: [-1.62, 13.58, 0], ry: -Math.PI * 0.5 },
  ].forEach((side) => {
    const sg = new THREE.Group();
    sg.position.set(...side.pos);
    sg.rotation.y = side.ry;
    // 左右双哥特尖拱窗套
    [-0.68, 0.68].forEach((ax) => {
      const arch = new THREE.Mesh(belfryArchGeo, whiteMarbleMat);
      arch.position.set(ax, 0, 0);
      sg.add(arch);
    });
    // 中央哥特中梃柱 + 顶部四叶雕花圆环
    const mullion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 2.24, 10)), voussoirWarmMat);
    mullion.position.set(0, 1.12, 0);
    const quatrefoilRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.048, 6, 16)), brassGoldMat);
    quatrefoilRing.position.set(0, 2.02, 0.14);
    sg.add(mullion, quatrefoilRing);

    // 雕花石栏杆（底槛 + 7 根车削石栏柱 + 倒角扶手）
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.76, 0.12, 0.34)), quoinStoneMat);
    sill.position.y = 0.08;
    const handrail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.76, 0.12, 0.36)), whiteMarbleMat);
    handrail.position.y = 0.72;
    sg.add(sill, handrail);
    for (let b = -3; b <= 3; b++) {
      const bal = new THREE.Mesh(belfryBalGeo, voussoirLightMat);
      bal.position.set(b * 0.36, 0.40, 0);
      sg.add(bal);
    }
    clockGroup.add(sg);
  });
  addDentilCorniceBand(clockGroup, { y: 15.96, width: 3.92, depth: 3.92, zCenter: 0, withParapet: false });

  // 内部实体铸造青铜古钟（LatheGeometry 经典钟形钟身 + 铭文环带 + 橡木钟轭 + 铁艺钟轮 + 铸铁钟舌）
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 15.65, 0);
  const bellPts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.26, -0.02),
    new THREE.Vector2(0.36, -0.18),
    new THREE.Vector2(0.42, -0.45),
    new THREE.Vector2(0.50, -0.78),
    new THREE.Vector2(0.68, -1.04),
    new THREE.Vector2(0.82, -1.20),
    new THREE.Vector2(0.76, -1.24),
    new THREE.Vector2(0.64, -1.16),
  ];
  const bellBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellPts, 24)), bronzeBellMat);
  bellBody.castShadow = true;
  // 钟身铭文浮雕铜环 + 顶部橡木钟轭（Headstock）与铁轮
  [-0.32, -0.96, -1.14].forEach((ry, ri) => {
    const bRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.40 + ri * 0.18, 0.026, 6, 20)), brassGoldMat);
    bRing.rotation.x = Math.PI * 0.5;
    bRing.position.y = ry;
    bellPivot.add(bRing);
  });
  const bellYoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 0.22, 0.24)), darkOakMat);
  bellYoke.position.y = 0.06;
  const bellWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.032, 6, 18)), ironMat);
  bellWheel.position.set(0.62, 0.06, 0);
  bellWheel.rotation.y = Math.PI * 0.5;
  const bellClapperRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 6)), ironMat);
  bellClapperRod.position.y = -0.68;
  const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 10, 8)), ironMat);
  bellClapper.position.y = -1.28;
  bellPivot.add(bellBody, bellYoke, bellWheel, bellClapperRod, bellClapper);
  clockGroup.add(bellPivot);

  // 声波扩散光环（每次敲钟从钟室向外膨胀）
  const chimeWaves = [];
  for (let w = 0; w < 3; w++) {
    const wMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const wMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.75, 1.02, 32)), wMat);
    wMesh.position.set(0, 14.6, 0.8);
    clockGroup.add(wMesh);
    chimeWaves.push({ mesh: wMesh, mat: wMat, age: 99 });
  }
  let nextWaveIdx = 0;
  function emitChimeWave() {
    const cw = chimeWaves[nextWaveIdx % chimeWaves.length];
    nextWaveIdx++;
    cw.age = 0;
  }

  // 钟楼深蓝石板八角尖顶（y = 16.2 ~ 19.8）+ 四角哥特小尖塔 + 月轮鎏金针尖
  const towerSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.58, 3.85, 8)), slateRoofMat);
  towerSpire.position.y = 18.08;
  towerSpire.castShadow = true;
  [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85]].forEach(([px, pz]) => {
    const miniSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 1.65, 4)), slateRoofMat);
    miniSpire.rotation.y = Math.PI * 0.25;
    miniSpire.position.set(px, 16.92, pz);
    const miniTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), brassGoldMat);
    miniTip.position.set(px, 17.84, pz);
    clockGroup.add(miniSpire, miniTip);
  });
  const spireRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.08, 1.25, 6)), brassGoldMat);
  spireRod.position.y = 20.18;
  const spireOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), brassGoldMat);
  spireOrb.position.y = 20.78;
  clockGroup.add(towerSpire, spireRod, spireOrb);

  // 钟楼钟盘暖金点光源（PointLight #4，压降防钟盘怼脸过曝）
  const clockLight = new THREE.PointLight(0xffd984, 0.95, 18, 1.5);
  clockLight.position.set(0, 11.4, 3.6);
  clockGroup.add(clockLight);

  /* ==========================================================================
   * 【五】全街 9 盏铸铁双头路灯、木长椅、花坛与红蓝璀璨枫树群
   * ========================================================================== */

  // 全街 9 盏铸铁双头路灯（双层 #FFD078 柔和雾气 Halo 消除灯罩硬边 + 双阶暖金湿石板光池，严格仅 3 盏启用 PointLight，总 PointLight = 4 + 3 = 7）
  const streetLamps = [];
  const streetLampPoolGeo = tracker.geo(new THREE.CircleGeometry(2.72, 28));
  streetLampPoolGeo.rotateX(-Math.PI * 0.5);
  const streetLampCorePoolGeo = tracker.geo(new THREE.CircleGeometry(1.28, 24));
  streetLampCorePoolGeo.rotateX(-Math.PI * 0.5);
  lampSpecs.forEach((ls, lIdx) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 2.9,
      doubleHead: true,
      color: 0xffd078,
      withLight: ls.light,
    });
    lamp.group.position.set(ls.x, 0, ls.z);
    // 收集双头街灯灯罩、灯芯与光晕精灵，赋予双层 #FFD078 柔和雾气光晕消除硬边并保留暗铜六角棱骨轮廓
    const glassMats = [];
    const haloSprites = [];
    const mistSprites = [];
    const headHaloPositions = [];
    lamp.group.traverse((ch) => {
      if (!ch || !ch.material) return;
      if (ch.isSprite && ch.material.isSpriteMaterial) {
        ch.scale.set(2.08, 2.08, 1);
        ch.material.color.setHex(0xffd078);
        ch.material.opacity = 0.44;
        haloSprites.push(ch.material);
        headHaloPositions.push(ch.position.clone());
      } else if (ch.isMesh && ch.material.isMeshBasicMaterial) {
        // 内部暖白灯芯：启用 toneMapped 防 Bloom 烧白
        ch.material.toneMapped = true;
        ch.material.color.setHex(0xfff4d0);
      } else if (ch.isMesh && ch.material.transparent && ch.material.emissive && ch.material.emissiveIntensity > 0) {
        ch.material.color.setHex(0xfcebc8);
        ch.material.emissive.setHex(0xffc968);
        ch.material.opacity = 0.64;
        ch.material.emissiveIntensity = 1.05;
        if (!glassMats.includes(ch.material)) glassMats.push(ch.material);
      }
    });
    // 外层宽幅暖金雾气 Halo 精灵（柔和包覆双灯头，消除琉璃灯罩轮廓硬边）
    for (let hi = 0; hi < headHaloPositions.length; hi++) {
      const mMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffd078,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const mSp = new THREE.Sprite(mMat);
      mSp.position.copy(headHaloPositions[hi]);
      mSp.scale.set(3.48, 3.48, 1);
      lamp.group.add(mSp);
      mistSprites.push(mMat);
    }
    group.add(lamp.group);

    // 路灯投向广场湿石板的双层暖金地面光池（外圈宽柔过渡 + 内圈明亮湿砖高光核心，零额外 PointLight）
    const groundPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd078,
      transparent: true,
      opacity: 0.40,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const groundPool = new THREE.Mesh(streetLampPoolGeo, groundPoolMat);
    const poolZ = ls.z > 0 ? Math.min(2.25, ls.z - 0.56) : Math.max(-2.10, ls.z + 0.52);
    groundPool.position.set(ls.x, 0.015, poolZ);
    groundPool.renderOrder = 3;
    const corePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe29a,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const corePool = new THREE.Mesh(streetLampCorePoolGeo, corePoolMat);
    corePool.position.set(ls.x, 0.0165, poolZ);
    corePool.renderOrder = 3;
    group.add(groundPool, corePool);

    // 每盏灯配一个波浪点灯爆发光环
    const burstMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const burstRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.72, 24)), burstMat);
    burstRing.position.set(ls.x, 3.04, ls.z);
    group.add(burstRing);

    streetLamps.push({ lamp, glassMats, haloSprites, mistSprites, groundPoolMat, corePoolMat, phase: lIdx * 1.13, x: ls.x, z: ls.z, burstRing, burstMat, burstAge: 99 });
  });

  // 欧式雕花弧形铁艺扶手公园长椅（升级告别地铁站平板长椅，并错落移至两侧花坛/树荫边，完全释放主角脚前与罗盘空间！）
  const benchHoneyWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x865734,
    map: cloneTex(woodDarkBase.map, 1.8, 1.2),
    normalMap: pickNormal(woodDarkBase.map, 'walnut', 1.8, 1.2),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.66,
    metalness: 0.04,
  }));
  const benchCushionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x244c9c,
    roughness: 0.76,
    metalness: 0.04,
  }));

  function createOrnateEuropeanBench(scale = 1.0) {
    const bg = new THREE.Group();
    const w = 1.84;

    // 1. 弧形人体工学木座板（4 条圆润实木条 + 皇家蓝滚边软坐垫）
    const seatSlats = [
      [0.435, 0.21, 0.26, 0.088],
      [0.448, 0.10, 0.04, 0.092],
      [0.442, -0.02, -0.05, 0.092],
      [0.448, -0.14, -0.14, 0.090],
    ];
    seatSlats.forEach(([sy, sz, rx, sd]) => {
      const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.032, sd)), benchHoneyWoodMat);
      slat.position.set(0, sy, sz);
      slat.rotation.x = rx;
      slat.castShadow = true;
      slat.receiveShadow = true;
      bg.add(slat);
    });
    const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.16, 0.042, 0.36)), benchCushionMat);
    cushion.position.set(0, 0.478, 0.04);
    const cushionTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.14, 0.014, 0.38)), brassGoldMat);
    cushionTrim.position.set(0, 0.464, 0.04);
    bg.add(cushion, cushionTrim);

    // 2. 雕花拱形铁艺靠背（弧顶实木冠梁 + 镂空铁艺卷草花格 + 鎏金星徽，正反两面皆具古典工艺美感！）
    const backCurvePts = [];
    for (let i = 0; i <= 12; i++) {
      const u = (i / 12) * 2 - 1;
      backCurvePts.push(new THREE.Vector3(u * (w * 0.49), 0.94 + Math.cos(u * Math.PI * 0.5) * 0.14, -0.28 - (1 - u * u) * 0.04));
    }
    const backTopArch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(backCurvePts), 20, 0.028, 8, false)),
      benchHoneyWoodMat
    );
    backTopArch.castShadow = true;
    const backBotRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.04, 0.032, 0.032)), ironMat);
    backBotRail.position.set(0, 0.56, -0.22);
    const backMidRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.06, 0.024, 0.026)), ironMat);
    backMidRail.position.set(0, 0.88, -0.28);
    bg.add(backTopArch, backBotRail, backMidRail);

    // 靠背镂空铁艺卷草圆环与竖肋（5 组欧式卷花饰环 + 中央金徽）
    const scrollRingGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.014, 6, 16));
    for (let s = -2; s <= 2; s++) {
      const sx = s * 0.32;
      const ring = new THREE.Mesh(scrollRingGeo, ironMat);
      ring.position.set(sx, 0.72 + (s === 0 ? 0.03 : 0), -0.255);
      ring.rotation.x = -0.18;
      const bead = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.030, 0)), brassGoldMat);
      bead.position.set(sx, 0.72 + (s === 0 ? 0.03 : 0), -0.255);
      bg.add(ring, bead);
    }
    [-0.48, -0.16, 0.16, 0.48].forEach((rx) => {
      const picket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 6)), ironMat);
      picket.position.set(rx, 0.72, -0.25);
      picket.rotation.x = -0.18;
      bg.add(picket);
    });

    // 3. 左右双侧 S 形雕花弧形铁艺扶手与兽爪曲腿（Cabriole Legs + Scroll Volute Armrests）
    [-w * 0.46, w * 0.46].forEach((lx) => {
      const frontLegCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.02, 0.28),
        new THREE.Vector3(lx, 0.22, 0.20),
        new THREE.Vector3(lx, 0.43, 0.22),
        new THREE.Vector3(lx, 0.65, 0.19),
        new THREE.Vector3(lx, 0.69, 0.04),
        new THREE.Vector3(lx, 0.67, -0.23),
      ]);
      const backLegCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.02, -0.32),
        new THREE.Vector3(lx, 0.24, -0.22),
        new THREE.Vector3(lx, 0.45, -0.20),
        new THREE.Vector3(lx, 0.72, -0.26),
        new THREE.Vector3(lx, 0.94, -0.29),
      ]);
      const underScroll = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.24, 0.18),
        new THREE.Vector3(lx, 0.34, 0.0),
        new THREE.Vector3(lx, 0.24, -0.20),
      ]);
      bg.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(frontLegCurve, 22, 0.020, 7, false)), ironMat),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(backLegCurve, 18, 0.020, 7, false)), ironMat),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(underScroll, 12, 0.014, 6, false)), ironMat)
      );
      // 扶手前端鎏金涡卷花饰
      const armVolute = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.013, 6, 14)), brassGoldMat);
      armVolute.rotation.y = Math.PI * 0.5;
      armVolute.position.set(lx, 0.63, 0.22);
      bg.add(armVolute);
    });

    bg.scale.setScalar(scale);
    return bg;
  }

  [
    { x: -2.75, z: 2.12, ry: Math.PI - 0.14 }, // 西侧广场边长椅（与路灯 #4 (-4.60, 2.72) 留出清晰净空，零穿模！）
    { x: 19.75, z: 2.04, ry: Math.PI + 0.12 }, // 东端观海长椅（与路灯 #8 (17.65) 与东雕花灯柱 (21.55) 均留足净距）
    { x: -18.65, z: 2.02, ry: Math.PI - 0.10 }, // 西端长椅（远离路灯 #2 (-16.65, 2.72)）
    { x: 15.65, z: 2.04, ry: Math.PI + 0.12 }, // 东段长椅（彻底避开路灯 #6 (13.65) 与路灯 #8 (17.65)）
  ].forEach((bs) => {
    const bench = createOrnateEuropeanBench(0.98);
    bench.position.set(bs.x, 0, bs.z);
    bench.rotation.y = bs.ry;
    group.add(bench);
  });

  // 广场带斜边石砌花池 + 3D 立体花冠与体积叶簇（东西主位让出滨水双白桦树池，零穿插！）
  const planterSpecs = [
    { x: -9.45,  z: -1.82, shrubStyle: 'rose',       blossomColors: [0xef4444, 0xfb7185, 0xfef08a, 0xfff1f2] },
    { x: 9.35,   z: -1.74, shrubStyle: 'frostBloom', blossomColors: [0x60a5fa, 0x93c5fd, 0xe0f2fe, 0xfef3c7] },
    { x: 19.55,  z: -1.78, shrubStyle: 'wisteria',   blossomColors: [0xc084fc, 0xe879f9, 0xfce7f3, 0xfef3c7] },
    { x: -20.20, z: -1.96, shrubStyle: 'rose',       blossomColors: [0xfbbf24, 0xfde68a, 0xfef3c7, 0xfb923c] },
  ];
  const planterLathePts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.54, 0.00),
    new THREE.Vector2(0.54, 0.09),
    new THREE.Vector2(0.48, 0.14),
    new THREE.Vector2(0.50, 0.36),
    new THREE.Vector2(0.62, 0.43),
    new THREE.Vector2(0.62, 0.50),
    new THREE.Vector2(0.51, 0.50),
    new THREE.Vector2(0.48, 0.42),
  ];
  const beveledPlanterGeo = tracker.geo(new THREE.LatheGeometry(planterLathePts, 8));
  const planterShrubs = [];
  planterSpecs.forEach((ps, pIdx) => {
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    const basin = new THREE.Mesh(beveledPlanterGeo, whiteMarbleMat);
    basin.castShadow = true;
    basin.receiveShadow = true;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.618, 0.015, 6, 8)), brassGoldMat);
    goldBand.rotation.set(Math.PI * 0.5, 0, 0);
    goldBand.position.y = 0.465;
    const soil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.46, 0.06, 8)), soilMat);
    soil.position.y = 0.44;
    pg.add(basin, goldBand, soil);

    // 3D 体积叶簇 + 3D 杯状五瓣立体花冠（彻底替换 6 张交叉平片与低模丸子花）
    if (typeof H.createFloweringShrub === 'function') {
      const shrub = H.createFloweringShrub(tracker, {
        style: ps.shrubStyle,
        width: 0.96,
        height: 0.62,
        depth: 0.96,
        layers: 9,
        blossomCount: 18,
        blossomColors: ps.blossomColors,
        seed: 511 + pIdx * 19,
        swayAmp: 0.032,
        withShadow: false,
      });
      shrub.position.set(0, 0.44, 0);
      pg.add(shrub);
      planterShrubs.push(shrub);
    } else if (typeof H.createLayeredFoliageCluster === 'function') {
      const cluster = H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: ps.shrubStyle,
        width: 0.94,
        height: 0.58,
        depth: 0.94,
        layers: 8,
        seed: 511 + pIdx * 19,
        swayAmp: 0.032,
        withShadow: false,
      });
      cluster.position.set(0, 0.44, 0);
      pg.add(cluster);
      planterShrubs.push(cluster);
    }
    group.add(pg);
  });

  // 对标《哥特滨水小镇》参考视频多树种冷暖交替滨水韵律：
  //   银白白桦（birchGold × 2 + birchGreen × 3）+ 绯红枫（mapleRed × 3）+ 冰紫雾叶（iceViolet × 3）
  //   全街自西向东严格遵循冷↔暖交替节奏（C-W-C-W-C-W-C-W-C-W-C），100% 严守 11 处已验零穿模坐标、尺度与东段钟盘净空，
  //   并在东西两处开阔水岸正面展露高辨识度银白炭纹白桦树干！
  const trees = [];
  const treeSpecs = [
    // === 主镜头核心 5 棵高辨识度多树种乔木（白桦金绿冠 + 绯红枫 + 冰紫树 + 银白金桦 + 东桥岛红枫，均扎实落地于石砌树池/涉水树岛，100% 直入主画幅！）===
    // H1 左侧沿河银白黑纹白桦树（金绿冠，立于 leftBirchWell）
    { x: -6.85,  y: 0.24, z: -2.35,  style: 'birch',      scale: 0.60, seed: 21, ry: 0.35, inPlanter: true },
    // H2 左侧教堂左翼涉水树岛绯红枫树（与白桦形成醒目冷暖对比，立于 leftCanalTreeIsland）
    { x: -5.15,  y: 0.08, z: -5.25,  style: 'mapleRed',   scale: 0.56, seed: 25, ry: 1.15, inPlanter: true },
    // H3 右侧教堂右翼涉水树岛冰紫树（立于 rightCanalTreeIsland）
    { x:  5.05,  y: 0.08, z: -5.30,  style: 'iceViolet',  scale: 0.58, seed: 29, ry: 2.05, inPlanter: true },
    // H4 右侧桥畔银白黑纹白桦树（金叶冠，立于 rightBirchWell）
    { x:  7.45,  y: 0.24, z: -2.30,  style: 'birchGold',  scale: 0.58, seed: 31, ry: -0.45, inPlanter: true },
    // H5 主镜头右侧中景：石拱桥后方八角雪瓷树岛绯红枫（北移至 9.65,-7.65，零树枝穿桥！）
    { x:  9.65,  y: 0.08, z: -7.65,  style: 'mapleRed',   scale: 0.54, seed: 16, ry: 0.85, inPlanter: true },

    // === 东西长街纵深冷暖交替护岸林 ===
    { x: -27.25, y: 0.06, z: -7.15,  style: 'birchGreen', scale: 0.62, seed: 1,  ry: 0.45 },
    { x: -26.50, y: 0.06, z: -14.40, style: 'mapleRed',   scale: 0.84, seed: 2,  ry: 1.25 },
    { x: -20.80, y: 0.06, z: -14.60, style: 'iceViolet',  scale: 0.86, seed: 12, ry: 1.90 },
    { x: -15.40, y: 0.06, z: -14.35, style: 'birchGold',  scale: 0.80, seed: 3,  ry: 2.10 },
    { x: -10.25, y: 0.06, z: -15.10, style: 'birchGreen', scale: 0.74, seed: 4,  ry: 0.85 },
    { x: -5.20,  y: 0.06, z: -15.55, style: 'mapleRed',   scale: 0.86, seed: 5,  ry: 1.60 },
    { x:  5.35,  y: 0.06, z: -15.65, style: 'iceViolet',  scale: 0.82, seed: 6,  ry: 2.20 },
    { x: 16.20,  y: 0.06, z: -17.60, style: 'birchGreen', scale: 0.76, seed: 8,  ry: 1.80 },
    { x: 25.35,  y: 0.06, z: -6.70,  style: 'birchGold',  scale: 0.68, seed: 9,  ry: 0.90 },
    { x: 26.50,  y: 0.06, z: -12.60, style: 'iceViolet',  scale: 0.92, seed: 10, ry: 2.20 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, {
      style: ts.style,
      scale: ts.scale,
      seed: ts.seed,
      inPlanter: Boolean(ts.inPlanter),
    });
    tr.group.position.set(ts.x, ts.y, ts.z);
    tr.group.rotation.y = ts.ry || 0;
    group.add(tr.group);
    trees.push(tr);
  });

  /* ==========================================================================
   * 【六】远景天际线（层峦、旋转木帆风车、远方小镇剪影）与前景视差护栏枫枝
   * ========================================================================== */

  // 1. 柔和层次连绵山脊（彻底消灭粗糙棱锥 flatShading，采用流畅起伏雪雾山脊带，与远景弧幕和谐层次叠映）
  const mountainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c3e63,
    roughness: 0.92,
    metalness: 0.04,
  }));
  const farHillMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x213050,
    roughness: 0.94,
    metalness: 0.03,
  }));
  function addSmoothMountainRidge({ zPos, spanHalf, baseY, amp, peaks, mat }) {
    const sh = new THREE.Shape();
    sh.moveTo(-spanHalf, -3.5);
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = -spanHalf + u * spanHalf * 2;
      let h = baseY + Math.sin(u * Math.PI * 3.2) * amp * 0.45 + Math.cos(u * Math.PI * 7.5) * amp * 0.22;
      for (const pk of peaks) {
        const d = (x - pk.x) / pk.w;
        h += pk.h * Math.exp(-d * d * 2.2);
      }
      sh.lineTo(x, h);
    }
    sh.lineTo(spanHalf, -3.5);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false }));
    geo.translate(0, 0, -0.9);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0, 0, zPos);
    group.add(m);
  }
  // 近山坡柔和丘陵带（中央礼拜堂谷口留低，凸显远方山巅与古堡）
  addSmoothMountainRidge({
    zPos: -28.6,
    spanHalf: 46,
    baseY: 1.4,
    amp: 1.2,
    peaks: [
      { x: -34, w: 12, h: 4.8 },
      { x: -18, w: 9, h: 3.1 },
      { x: 19, w: 10, h: 3.4 },
      { x: 35, w: 12, h: 5.2 },
    ],
    mat: mountainMat,
  });
  addSmoothMountainRidge({
    zPos: -31.8,
    spanHalf: 52,
    baseY: 2.2,
    amp: 1.6,
    peaks: [
      { x: -40, w: 14, h: 6.5 },
      { x: -24, w: 11, h: 4.8 },
      { x: 0, w: 14, h: 2.4 },
      { x: 25, w: 12, h: 5.0 },
      { x: 42, w: 14, h: 6.8 },
    ],
    mat: farHillMat,
  });

  // 2. （已移除两座无纹理纯色板帆远景风车，完整还原本真哥特圣殿与雪山天际线！）

  // 3. 远方哥特小镇多尖塔坡顶与暖光窗点剪影群（z: -21 ~ -26，含人字坡顶、纤细尖塔与砖石烟囱）
  const distantGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffcf78, transparent: true, opacity: 0.85 }));
  const silhouetteHouses = [
    { x: -26.0, z: -22.0, w: 4.4, h: 6.2, spire: true, sideH: 4.4 },
    { x: -14.0, z: -23.5, w: 4.8, h: 7.4, spire: true, sideH: 5.2 },
    { x: -7.5,  z: -24.5, w: 3.8, h: 8.6, spire: true, sideH: 5.8 },
    { x: 8.2,   z: -23.5, w: 4.5, h: 7.2, spire: true, sideH: 5.0 },
    { x: 14.5,  z: -24.0, w: 4.0, h: 9.0, spire: true, sideH: 6.0 },
    { x: 28.5,  z: -22.5, w: 4.6, h: 6.6, spire: true, sideH: 4.8 },
  ];
  silhouetteHouses.forEach((sh, idx) => {
    const sg = new THREE.Group();
    sg.position.set(sh.x, -0.4, sh.z);

    // 主屋身 + 陡峭人字三角山墙与双坡石板剪影顶
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sh.w, sh.h, 3.2)), mountainMat);
    body.position.y = sh.h * 0.5;
    const gSh = new THREE.Shape();
    gSh.moveTo(-sh.w * 0.54, 0);
    gSh.lineTo(sh.w * 0.54, 0);
    gSh.lineTo(0, sh.w * 0.68);
    gSh.closePath();
    const gRoof = new THREE.Mesh(tracker.geo(new THREE.ExtrudeGeometry(gSh, { depth: 3.4, bevelEnabled: false })), farHillMat);
    gRoof.position.set(0, sh.h, -1.7);
    sg.add(body, gRoof);

    // 紧邻的细长哥特钟尖塔剪影 + 细尖顶针
    if (sh.spire) {
      const tx = (idx % 2 === 0 ? 1 : -1) * (sh.w * 0.58);
      const tShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.84, sh.sideH + 2.2, 8)), farHillMat);
      tShaft.position.set(tx, (sh.sideH + 2.2) * 0.5, 0.1);
      const tSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.86, 4.2, 8)), farHillMat);
      tSpire.position.set(tx, sh.sideH + 4.3, 0.1);
      const tPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 1.1, 6)), farHillMat);
      tPin.position.set(tx, sh.sideH + 6.8, 0.1);
      sg.add(tShaft, tSpire, tPin);
    }

    // 屋脊小烟囱剪影 + 错落暖光哥特窗火
    const ch = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, 1.3, 0.45)), farHillMat);
    ch.position.set(-sh.w * 0.25, sh.h + sh.w * 0.38, 0);
    sg.add(ch);
    for (let k = 0; k < 3; k++) {
      const dot = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.40, 0.64)), distantGlowMat);
      dot.position.set((k - 1) * (sh.w * 0.28), sh.h * 0.56 + (k === 1 ? 0.85 : 0), 1.65);
      sg.add(dot);
    }
    group.add(sg);
  });

  // 4. 南岸修长八角欧式雕花石墩（带阶梯倒角底座 + 鎏金颈环 + 精致小金球顶饰，彻底告别肥大白蘑菇/保龄球瓶与双层黑铁栏！）
  const bollardProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.180, 0.075),
    new THREE.Vector2(0.145, 0.125),
    new THREE.Vector2(0.112, 0.165),
    new THREE.Vector2(0.098, 0.56),
    new THREE.Vector2(0.132, 0.605),
    new THREE.Vector2(0.136, 0.645),
    new THREE.Vector2(0.095, 0.675),
    new THREE.Vector2(0.002, 0.685),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 8));
  const bollardCollarGeo = tracker.geo(new THREE.TorusGeometry(0.106, 0.011, 6, 8));
  bollardCollarGeo.rotateX(Math.PI * 0.5);
  bollardCollarGeo.rotateY(Math.PI / 8);
  const bollardNeckGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.036, 0.048, 8));
  const bollardFinialGeo = tracker.geo(new THREE.SphereGeometry(0.052, 12, 10));
  const bollardXs = [-22, -18, -14, -9.6, -5.2, -1.6, 1.8, 5.4, 10.6, 14.8, 19.2, 22.8];
  bollardXs.forEach((bx) => {
    const post = new THREE.Mesh(bollardGeo, whiteMarbleMat);
    post.position.set(bx, 0, 3.42);
    post.rotation.y = Math.PI / 8;
    post.castShadow = true;
    post.receiveShadow = true;
    const collar = new THREE.Mesh(bollardCollarGeo, brassGoldMat);
    collar.position.set(bx, 0.585, 3.42);
    const neck = new THREE.Mesh(bollardNeckGeo, brassGoldMat);
    neck.position.set(bx, 0.705, 3.42);
    const finial = new THREE.Mesh(bollardFinialGeo, brassGoldMat);
    finial.position.set(bx, 0.768, 3.42);
    group.add(post, collar, neck, finial);
  });

  // 前景两侧弯曲优雅木质探枝 + 3D 体积叶簇（彻底替换 PlaneGeometry 平片探枝，采用球法线+掠角消隐 H.createLayeredFoliageCluster 并收敛尺寸！）
  const fgBranches = [];
  const fgBranchClusters = [];
  [
    { x: -21.2, y: 6.55, z: 5.4, style: 'iceViolet',  dir: 1,  rz: -0.18, sc: 0.82 },
    { x: -16.2, y: 6.45, z: 5.8, style: 'birchGold',  dir: 1,  rz: 0.12,  sc: 0.76 },
    { x: 16.4,  y: 6.45, z: 5.7, style: 'mapleRed',   dir: -1, rz: -0.12, sc: 0.78 },
    { x: 21.2,  y: 6.55, z: 5.3, style: 'birchGreen', dir: -1, rz: 0.18,  sc: 0.82 },
  ].forEach((fb, fi) => {
    const fg = new THREE.Group();
    fg.position.set(fb.x, fb.y, fb.z);
    fg.scale.setScalar(fb.sc);

    // 优雅弯曲的主木枝 + 两条自然分杈细枝（白桦枝干采用银白横纹桦木皮，枫/冰紫枝干采用深褐木皮）
    const d = fb.dir;
    const branchBarkMat = (fb.style === 'birchGold' || fb.style === 'birchGreen') ? silverBirchBarkMat : darkBarkMat;
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-d * 1.05, -0.32, 0.12),
      new THREE.Vector3(-d * 0.30, 0.08, 0.04),
      new THREE.Vector3(d * 0.38, 0.26, -0.05),
      new THREE.Vector3(d * 0.96, 0.14, -0.10),
    ]);
    const subCurveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-d * 0.15, 0.12, 0.02),
      new THREE.Vector3(d * 0.20, 0.50, -0.08),
      new THREE.Vector3(d * 0.62, 0.64, -0.14),
    ]);
    const subCurveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(d * 0.24, 0.22, -0.04),
      new THREE.Vector3(d * 0.58, -0.05, 0.06),
      new THREE.Vector3(d * 0.92, -0.18, 0.10),
    ]);
    fg.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.044, 7, false)), branchBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurveA, 10, 0.026, 6, false)), branchBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurveB, 10, 0.022, 6, false)), branchBarkMat)
    );

    // 3 组球法线 + 掠角消隐体积叶簇紧扣枝干分杈与末端（零平面纸片！）
    if (typeof H.createLayeredFoliageCluster === 'function') {
      const volClusters = [
        { pos: [d * 0.04, 0.44, -0.06], w: 1.48, h: 0.96, d: 0.88, layers: 6, seed: 810 + fi * 13 },
        { pos: [d * 0.68, 0.38, -0.10], w: 1.32, h: 0.86, d: 0.80, layers: 6, seed: 811 + fi * 13 },
        { pos: [d * 0.62, -0.08, 0.08], w: 1.08, h: 0.72, d: 0.70, layers: 5, seed: 812 + fi * 13 },
      ];
      volClusters.forEach((vc) => {
        const cl = H.createLayeredFoliageCluster(tracker, {
          variant: 'canopy',
          style: fb.style,
          width: vc.w,
          height: vc.h,
          depth: vc.d,
          layers: vc.layers,
          seed: vc.seed,
          swayAmp: 0.042,
          withShadow: false,
        });
        cl.position.set(vc.pos[0], vc.pos[1], vc.pos[2]);
        fg.add(cl);
        fgBranchClusters.push(cl);
      });
    }

    fg.rotation.z = fb.rz;
    group.add(fg);
    fgBranches.push({ fg, baseRz: fb.rz, seed: fi * 2.3 });
  });

  /* ==========================================================================
   * 【七】额外微交互 3D 演出道具：长椅红蓝枫叶旋涡 + 运河抛币动画 + 好运星芒
   * ========================================================================== */

  // 1. 长椅落座红蓝枫叶微风旋涡（36 片精致小巧红蓝枫叶 InstancedMesh）
  const vortexCount = 36;
  const vortexGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.24));
  const vortexMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('maple'),
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const vortexInst = new THREE.InstancedMesh(vortexGeo, vortexMat, vortexCount);
  const vortexData = [];
  for (let i = 0; i < vortexCount; i++) {
    tmpCol.setHex(i % 2 === 0 ? 0xf87171 : 0x93c5fd);
    vortexInst.setColorAt(i, tmpCol);
    vortexData.push({
      ang: (i / vortexCount) * Math.PI * 2,
      rad: 0.9 + (i % 5) * 0.42,
      yOff: (i / vortexCount) * 3.2,
      spd: 1.8 + (i % 4) * 0.45,
    });
  }
  if (vortexInst.instanceColor) vortexInst.instanceColor.needsUpdate = true;
  vortexInst.position.set(-2.75, 0.25, 1.80);
  vortexInst.visible = false;
  group.add(vortexInst);

  // 2. 运河抛币银币 + 水面升腾金色好运星芒
  const coinMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfde68a,
      emissiveIntensity: 1.2,
      roughness: 0.14,
      metalness: 0.92,
    }))
  );
  coinMesh.visible = false;
  group.add(coinMesh);

  const wishStarCount = 18;
  const wishStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.09, 0));
  const wishStarMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wishStarInst = new THREE.InstancedMesh(wishStarGeo, wishStarMat, wishStarCount);
  wishStarInst.position.set(-8.6, -0.32, -4.15);
  wishStarInst.visible = false;
  group.add(wishStarInst);

  /* ==========================================================================
   * 【八】权威出口（buildPortalsFromMeta）与 5 大高质感微交互 + NPC
   * ========================================================================== */

  const positionOverrides = {
    garden: { x: -22.8, z: -0.6, spawnX: -20.6, spawnZ: 0.4, color: 0x60a5fa },
    graveyard_manor: { x: -22.2, z: 1.8, spawnX: -19.8, spawnZ: 1.5, color: 0xa78bfa },
    road: { x: 0.0, z: -2.0, spawnX: 0.0, spawnZ: -0.4, color: 0xfbbf24 },
    beach: { x: 22.8, z: 0.6, spawnX: 20.6, spawnZ: 0.6, color: 0x38bdf8 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 0.8];

  // 全部地面传送门与交互发光圈默认隐藏（visible=false, uOpacity=0），仅玩家贴近 < 1.35m 时柔和微现 <= 0.16
  const stealthFloorMarkers = [];
  function registerStealthMarker(marker, mx, mz) {
    if (!marker || !marker.group) return;
    marker.group.visible = false;
    const ringMat = marker.ring && marker.ring.material;
    if (ringMat && ringMat.uniforms && ringMat.uniforms.uOpacity) {
      ringMat.uniforms.uOpacity.value = 0;
    }
    if (marker.gem) marker.gem.visible = false;
    stealthFloorMarkers.push({ marker, ringMat, x: mx, z: mz });
  }
  for (let i = 0; i < portalMarkers.length; i++) {
    const pm = portalMarkers[i];
    const pDef = portals[i];
    const mx = pDef ? pDef.x : pm.group.position.x;
    const mz = pDef ? pDef.z : pm.group.position.z;
    registerStealthMarker(pm, mx, mz);
  }

  // 演出状态变量
  const fxState = {
    clockChimeTimer: 0,
    clockChimeTotal: 6.5,
    hourOffset: 0,
    chimeDialogIdx: 0,

    shopTimer: 0,
    shopTotal: 5.2,
    shopDialogIdx: 0,

    benchTimer: 0,
    benchTotal: 5.0,
    benchDialogIdx: 0,

    lampsWaveForced: false,

    coinTimer: -1,
    wishGlowTimer: 0,
    wishDialogIdx: 0,
  };

  const chimeDialogues = [
    '铛——！钟楼铜铃穿透暮雨鸣响，黄铜指针飞转一整圈，绿顶凉亭霎时化作冲天银蓝星幕与旋转水舞！',
    '整点钟声沿着运河水波荡向远方风车，喷泉的魔导星环托起漫天水雾，连红蓝枫叶也随节拍打旋。',
    '「听说在整点钟声与喷泉光舞交汇的瞬间抬头望去，利维莫尔镇会悄悄记下你心底最悠闲的愿望。」',
  ];

  const patisserieDialogues = [
    '橱窗里八瓶魔导药剂接连亮起霓虹星光！微服出行的爱丽丝端着优雅笑意，目光却一秒也没离开三层栗子蒙布朗。',
    '贝阿特丽丝凑到橱窗旁压低嗓音：「希尔维亚！焦糖布丁刚出炉还冒着热气呢——嘘，多打包两盒藏进披风里，绝对不能被女仆长发现！」',
    '糖霜展示台轻快旋起，一串紫金气泡飘出檐下；你挑中一罐清凉的冰蓝薄荷星糖，唇齿间满是雪瓷般的甜香。',
    '店主朝你们眨了眨眼，悄悄多塞了三枚星辰曲奇：「三位气质非凡的小小姐，今日的秘密茶点，本店替您保密。」',
  ];

  const benchDialogues = [
    '你在礼拜堂前的木长椅稍作小憩，一阵温软晚风卷起红蓝双色枫叶在身畔打旋，运河倒映着一整街柔光。',
    '「难得不用应付贵族茶会的客套话，只听水声、钟声和细雨敲打石板……异世界的悠闲时光，就该如此。」',
    '彩窗的丁达尔斜光轻轻落在肩头，远方风车慢悠悠地转着，连呼吸也变得像热红茶般舒缓安宁。',
  ];

  const wishDialogues = [
    '银币划出银亮弧线坠入运河，水心绽开一圈发光涟漪，金色星芒袅袅升起——「愿公爵府灯火长明，岁岁平安。」',
    '叮咚一声清响落进桥下碧水，好运星辉随波轻漾——「愿三姐妹无论走多远，都能随时并肩回来吃焦糖布丁。」',
    '水面泛起澄澈微光与星尘，你笑着收起指尖：「今天的愿望很简单：愿明天的天气也适合晒太阳和散步。」',
  ];

  // 为 5 个微交互创建地面提示符 FloorMarker（默认隐藏，仅玩家贴近 < 1.35m 时柔和微现 <= 0.16）
  const interactMarkers = [];
  function addInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
    registerStealthMarker(m, x, z);
  }

  addInteractMarker(15.5, 0.2, 0x93c5fd);
  addInteractMarker(-14.2, -1.4, 0xc084fc);
  addInteractMarker(-2.75, 1.68, 0xf87171);
  addInteractMarker(7.2, 1.6, 0xfbbf24);
  addInteractMarker(-8.6, 1.2, 0x38bdf8);

  const interactables = [
    // 【创意亮点①】钟楼整点报时与喷泉光舞
    {
      id: 'clocktower_chime',
      label: '敲响钟楼大钟 · 触发整点报时与喷泉光舞',
      prompt: '按 [E] 敲响钟楼大钟 · 触发喷泉光舞',
      x: 15.5,
      z: 0.2,
      radius: 2.5,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.clockChimeTimer = fxState.clockChimeTotal;
        fxState.hourOffset += Math.PI / 6;
        playSfx('bell');
        emitChimeWave();
        water.triggerRipple(0.75, 0.5);
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 7.5, x: 16, y: 10, z: -4 });

        scheduleEvent(0.45, () => {
          playSfx('water');
          playSfx('crystal');
        });
        scheduleEvent(0.85, () => {
          playSfx('bell');
          emitChimeWave();
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 6.0, x: 12.25, y: 9.2, z: -14.3 });
        });
        scheduleEvent(1.75, () => {
          playSfx('bell');
          emitChimeWave();
          water.triggerRipple(0.75, 0.5);
        });

        const msg = chimeDialogues[fxState.chimeDialogIdx % chimeDialogues.length];
        fxState.chimeDialogIdx++;
        notify(msg, 4600);
      },
    },

    // 【创意亮点②】三姐妹微服甜点/魔导铺
    {
      id: 'violet_patisserie',
      label: '逛《月堇甜点与魔导铺》橱窗',
      prompt: '按 [E] 逛《月堇甜点魔导铺》点亮橱窗药剂',
      x: -14.2,
      z: -1.4,
      radius: 2.4,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.shopTimer = fxState.shopTotal;
        playSfx('magic');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xd8b4fe, intensity: 6.2, x: -14.5, y: 3.2, z: -3.6 });

        const msg = patisserieDialogues[fxState.shopDialogIdx % patisserieDialogues.length];
        fxState.shopDialogIdx++;
        notify(msg, 4800);
      },
    },

    // 3. 广场长椅落座赏景
    {
      id: 'plaza_bench_rest',
      label: '在礼拜堂前长椅小憩赏景',
      prompt: '按 [E] 落座广场长椅 · 赏红蓝枫叶雨',
      x: -2.75,
      z: 1.68,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.benchTimer = fxState.benchTotal;
        playSfx('wind');
        water.triggerRipple(0.46, 0.42);
        triggerAtmospherePulse({ color: 0xfda4af, intensity: 4.5, x: -2.75, y: 2.5, z: 1.8 });

        const msg = benchDialogues[fxState.benchDialogIdx % benchDialogues.length];
        fxState.benchDialogIdx++;
        notify(msg, 4400);
      },
    },

    // 4. 敲击滨水石桥路灯·全街波浪点灯
    {
      id: 'bridge_lamp_wave',
      label: '轻叩桥头铸铁路灯 · 全街多米诺波浪点灯',
      prompt: '按 [E] 敲击桥头路灯 · 触发全街波浪点灯',
      x: 7.2,
      z: 1.6,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.lampsWaveForced = !fxState.lampsWaveForced;
        const targetOn = fxState.lampsWaveForced;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xffd27d, intensity: 6.5, x: 13.65, y: 3.15, z: 2.72 });

        // 按距离东段南岸主灯 x = 13.65 的远近多米诺依次点亮并绽放暖金光环
        streetLamps.forEach((sl) => {
          const delay = Math.abs(sl.x - 13.65) * 0.042;
          scheduleEvent(delay, () => {
            sl.lamp.setForcedOn(targetOn);
            sl.burstAge = 0;
          });
        });
        scheduleEvent(0.32, () => playSfx('crystal'));
        scheduleEvent(0.68, () => playSfx('chime'));

        notify(
          targetOn
            ? '清脆的敲击声沿灯柱传开——全街九盏铸铁双头路灯如多米诺金潮般逐次盛放，湿滑石砖映出一条星光长河！'
            : '你轻叩灯柱收束魔导辉光，全街路灯如潮汐般依次转入随昼夜晴雨呼吸的自然柔光模式。',
          4400
        );
      },
    },

    // 5. 运河深木拱桥投币许愿
    {
      id: 'canal_coin_wish',
      label: '倚栏向运河深木拱桥下抛下许愿银币',
      prompt: '按 [E] 向运河桥下抛下许愿银币',
      x: -8.6,
      z: 1.2,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.coinTimer = 0;
        playSfx('crystal');
        scheduleEvent(0.48, () => {
          playSfx('water');
          water.triggerRipple(0.32, 0.45);
          fxState.wishGlowTimer = 3.8;
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 5.2, x: -8.6, y: 1.8, z: -3.8 });
        });

        const msg = wishDialogues[fxState.wishDialogIdx % wishDialogues.length];
        fxState.wishDialogIdx++;
        notify(msg, 4400);
      },
    },
  ];

  // NPC 彩蛋：贝阿特丽丝（沿 X 轴东移 +0.90m 至 x=-10.30，彻底避让前景黑色路灯竖杆且远离桌椅！）
  const npcs = [
    {
      spriteId: 'beatrice',
      name: '贝阿特丽丝',
      x: -10.30,
      z: 0.8,
      height: 2.38,
      facing: 1,
      greeting: '希尔维亚！嘘——我悄悄把女仆长甩掉了，这家紫色棚布铺子的新出炉焦糖布丁超绝，快陪我去看看！',
    },
  ];

  /* ==========================================================================
   * 【九】每帧动态渲染更新循环 update(dt, elapsed, env)
   * ========================================================================== */

  const dummy = new THREE.Object3D();

  function update(dt, elapsed, env) {
    const rain = env.rainIntensity || 0;
    const wind = env.windStrength || 0.3;
    const dusk = env.duskFactor || 0;
    const night = env.nightFactor || 0;
    const lightning = env.lightningFlash || 0;
    const nightWarmth = 0.35 + dusk * 0.65 + night * 1.1;

    // 1. 执行安全定时事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= dt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 滨水错缝石灰岩板石动态干湿层次（晴天干石 0.74–0.92 白垩哑光，雨天保留三层干/暗湿边/镜面水洼对比）
    const rainClamped = THREE.MathUtils.clamp(rain, 0, 1);
    plazaWetMarginUniforms.uFlagRain.value = rainClamped;
    plazaFloorMat.roughness = THREE.MathUtils.lerp(flagstoneSuite ? 1.0 : 0.86, 0.72, rainClamped);
    plazaFloorMat.metalness = THREE.MathUtils.lerp(0.03, 0.06, rainClamped);
    plazaFloorMat.envMapIntensity = THREE.MathUtils.lerp(0.32, 0.64, rainClamped);

    // 3. 运河水面 + 压低中央泛白高光 + 增强近岸深水冷靛青通透度与暖灯垂向倒影 + 贡多拉小艇轻晃
    water.update(elapsed, env);
    if (water.uniforms) {
      if (water.uniforms.uReflStrength) {
        water.uniforms.uReflStrength.value = THREE.MathUtils.lerp(0.46, 0.36, rainClamped);
      }
      if (water.uniforms.uSkyHorizon) water.uniforms.uSkyHorizon.value.multiplyScalar(0.68);
      if (water.uniforms.uSkyGlow) water.uniforms.uSkyGlow.value.multiplyScalar(0.56);
      if (water.uniforms.uSkyMid) water.uniforms.uSkyMid.value.multiplyScalar(0.78);
    }
    const canalReflGain = THREE.MathUtils.clamp(0.42 + dusk * 0.82 + night * 1.02 + (fxState.lampsWaveForced ? 0.28 : 0), 0.36, 1.38);
    const uLPos = water.uniforms && water.uniforms.uLanternPos && water.uniforms.uLanternPos.value;
    if (Array.isArray(uLPos)) {
      for (let li = 0; li < canalLanternSpecs.length && li < uLPos.length; li++) {
        uLPos[li].w = canalLanternSpecs[li].baseIntensity * canalReflGain;
      }
    }
    boatGroup.position.y = -0.44 + Math.sin(elapsed * 1.8) * 0.045;
    boatGroup.rotation.z = Math.sin(elapsed * 1.35) * 0.04;
    boatGroup.rotation.x = Math.cos(elapsed * 1.1) * 0.025;
    boatLanternMat.emissiveIntensity = THREE.MathUtils.clamp(0.48 + nightWarmth * 0.34, 0.44, 0.92);
    boatLanternCoreMat.emissiveIntensity = THREE.MathUtils.clamp(0.82 + nightWarmth * 0.28, 0.78, 1.20);

    // 4. 礼拜堂彩窗、玫瑰窗与暖窗联动昼夜雷电（室外严格隐藏体积光柱并控曝 0.42~0.64，100% 锐利可读零死白）
    roseWin.update(elapsed, env);
    if (roseWin.shaft && roseWin.shaft.mesh) {
      roseWin.shaft.mesh.visible = false;
    }
    if (roseWin.glassMat) {
      const roseEmit = 0.44 + (env.sunFactor || 0) * 0.06 + dusk * 0.06 + night * 0.12 + lightning * 0.12;
      roseWin.glassMat.emissiveIntensity = THREE.MathUtils.clamp(roseEmit, 0.42, 0.64 + lightning * 0.14);
    }
    for (const gw of gothicWindows) {
      gw.update(elapsed, env);
      if (gw.glassMat) {
        const gwEmit = 0.42 + (env.sunFactor || 0) * 0.06 + dusk * 0.05 + night * 0.12 + lightning * 0.12;
        gw.glassMat.emissiveIntensity = THREE.MathUtils.clamp(gwEmit, 0.42, 0.62 + lightning * 0.14);
      }
    }
    warmWindowMat.emissiveIntensity = THREE.MathUtils.clamp(0.32 + dusk * 0.46 + night * 0.72 + lightning * 0.24, 0.30, 1.15);
    coolWindowMat.emissiveIntensity = THREE.MathUtils.clamp(0.34 + dusk * 0.30 + night * 0.56 + lightning * 0.36, 0.30, 1.10);
    chapelLight.intensity = 1.1 + dusk * 0.85 + night * 1.35 + lightning * 2.1 + (fxState.benchTimer > 0 ? 0.9 : 0);
    gateLanternCoreMat.emissiveIntensity = THREE.MathUtils.clamp(0.82 + nightWarmth * 0.34, 0.76, 1.24);
    gateLanternGlassMat.emissiveIntensity = THREE.MathUtils.clamp(0.38 + nightWarmth * 0.26, 0.34, 0.76);
    tunnelSconceMat.emissiveIntensity = THREE.MathUtils.clamp(0.64 + nightWarmth * 0.24 + Math.sin(elapsed * 4.2) * 0.04, 0.60, 0.96);
    const gatePulse = 0.95 + 0.05 * Math.sin(elapsed * 3.6);
    sconceHaloMat.opacity = THREE.MathUtils.clamp((0.22 + nightWarmth * 0.14) * gatePulse, 0.18, 0.42);
    gateLanternInnerHaloMat.opacity = THREE.MathUtils.clamp((0.34 + nightWarmth * 0.18) * gatePulse, 0.26, 0.58);
    gateLanternMistHaloMat.opacity = THREE.MathUtils.clamp((0.18 + nightWarmth * 0.12 + rainClamped * 0.05) * gatePulse, 0.14, 0.34);
    gateArchPoolMat.opacity = THREE.MathUtils.clamp((0.20 + nightWarmth * 0.18 + rainClamped * 0.12) * gatePulse, 0.16, 0.48);
    sanctuaryGlowMat.emissiveIntensity = THREE.MathUtils.clamp(0.46 + dusk * 0.18 + night * 0.24 + lightning * 0.16, 0.44, 0.72 + lightning * 0.16);
    tunnelVistaMat.opacity = THREE.MathUtils.clamp(0.22 + (1 - night) * 0.10 + dusk * 0.06, 0.14, 0.36);
    distantGlowMat.opacity = THREE.MathUtils.clamp(0.18 + dusk * 0.52 + night * 0.78, 0.15, 0.96);

    // 5. 全街路灯双层 #FFD078 暖金雾晕与湿石板双阶暖色光池联动 + 石灯笼 + 多米诺波浪点灯
    for (const sl of streetLamps) {
      sl.lamp.update(elapsed, env);
      const pulse = 0.94 + 0.06 * Math.sin(elapsed * 3.8 + sl.phase);
      const forcedBoost = fxState.lampsWaveForced ? 0.18 : 0;
      for (let gi = 0; gi < sl.glassMats.length; gi++) {
        sl.glassMats[gi].emissiveIntensity = THREE.MathUtils.clamp(sl.glassMats[gi].emissiveIntensity * 0.82, 0.44, 1.24);
      }
      for (let hi = 0; hi < sl.haloSprites.length; hi++) {
        sl.haloSprites[hi].opacity = THREE.MathUtils.clamp((0.30 + nightWarmth * 0.22 + forcedBoost) * pulse, 0.24, 0.58);
      }
      for (let mi = 0; mi < sl.mistSprites.length; mi++) {
        sl.mistSprites[mi].opacity = THREE.MathUtils.clamp((0.16 + nightWarmth * 0.12 + rainClamped * 0.06 + forcedBoost * 0.5) * pulse, 0.12, 0.34);
      }
      if (sl.groundPoolMat) {
        sl.groundPoolMat.opacity = THREE.MathUtils.clamp(
          (0.26 + nightWarmth * 0.22 + rainClamped * 0.16 + forcedBoost) * pulse,
          0.20,
          0.58
        );
      }
      if (sl.corePoolMat) {
        sl.corePoolMat.opacity = THREE.MathUtils.clamp(
          (0.18 + nightWarmth * 0.15 + rainClamped * 0.12 + forcedBoost * 0.6) * pulse,
          0.14,
          0.42
        );
      }
      if (sl.burstAge < 1.1) {
        sl.burstAge += dt;
        const p = sl.burstAge / 1.1;
        const sc = 0.8 + p * 3.6;
        sl.burstRing.scale.set(sc, sc, 1);
        sl.burstMat.opacity = (1 - p) * 0.85;
      } else {
        sl.burstMat.opacity = 0;
      }
    }
    for (const st of stoneLanterns) st.update(elapsed, env);

    // 6. 枫树群、3D 花坛灌木、前景枫枝、招牌、挂旗、烟囱青烟与风向标响应风力
    for (const tr of trees) tr.update(elapsed, env);
    for (const ps of planterShrubs) ps.update(elapsed, env);
    for (const fc of fgBranchClusters) fc.update(elapsed, env);
    for (const fb of fgBranches) {
      fb.fg.rotation.z = fb.baseRz + Math.sin(elapsed * (1.5 + wind * 2.1) + fb.seed) * (0.025 + wind * 0.05);
    }
    for (const bp of bannerPivots) {
      bp.piv.rotation.x = Math.sin(elapsed * (2.2 + wind * 3.0) + bp.seed) * (0.08 + wind * 0.16);
    }
    weatherVane.rotation.y = Math.sin(elapsed * 0.55) * 0.65 + wind * 0.8;

    for (const sp of smokePuffs) {
      const cyc = (sp.phase + elapsed * (0.16 + wind * 0.12)) % 1.0;
      sp.sp.position.set(
        -16.9 - cyc * (1.2 + wind * 2.4) + Math.sin(elapsed * 1.4 + sp.phase * 6) * 0.18,
        10.7 + cyc * 3.8,
        -7.4 + Math.cos(elapsed * 1.1 + sp.phase * 5) * 0.2
      );
      const sc = 0.65 + cyc * 1.65;
      sp.sp.scale.set(sc, sc, 1);
    }

    // 7. 【创意亮点①】钟楼整点报时与喷泉光舞 3D 实时演出
    let chimeBoost = 0;
    if (fxState.clockChimeTimer > 0) {
      fxState.clockChimeTimer = Math.max(0, fxState.clockChimeTimer - dt);
      const tNorm = 1 - fxState.clockChimeTimer / fxState.clockChimeTotal;
      chimeBoost = Math.sin(tNorm * Math.PI);
    }

    // 钟楼指针：平时优雅慢走，整点报时疾速旋转 2 整圈
    const chimeSpin = fxState.clockChimeTimer > 0
      ? (1 - fxState.clockChimeTimer / fxState.clockChimeTotal) * Math.PI * 4
      : 0;
    for (const hp of handPivots) {
      hp.minPiv.rotation.z = -(elapsed * 0.12 + chimeSpin);
      hp.hrPiv.rotation.z = -(elapsed * 0.01 + fxState.hourOffset + chimeSpin / 12);
    }
    // 钟盘严格控曝 <= 0.45，保证奶油白底盘、深青金罗马数字、刻度环与指针在黄昏/报时均锐利零烧白
    clockDialMat.emissiveIntensity = THREE.MathUtils.clamp(0.22 + dusk * 0.11 + night * 0.15 + chimeBoost * 0.12, 0.20, 0.45);
    clockHaloMat.opacity = THREE.MathUtils.clamp(0.05 + dusk * 0.04 + night * 0.07 + chimeBoost * 0.16, 0.04, 0.24);
    const haloScale = 3.6 + chimeBoost * 1.6;
    clockHalo.scale.set(haloScale, haloScale, 1);
    clockLight.intensity = 0.65 + nightWarmth * 0.45 + chimeBoost * 1.45;

    // 塔顶锻铜大钟摆荡 + 声波扩散环
    const bellAmp = 0.04 + chimeBoost * 0.52;
    bellPivot.rotation.z = Math.sin(elapsed * (chimeBoost > 0.05 ? 9.2 : 1.5)) * bellAmp;
    for (const cw of chimeWaves) {
      if (cw.age < 1.6) {
        cw.age += dt;
        const p = cw.age / 1.6;
        const sc = 1.0 + p * 6.8;
        cw.mesh.scale.set(sc, sc, 1);
        cw.mat.opacity = (1 - p) * 0.85;
      } else {
        cw.mat.opacity = 0;
      }
    }

    // 喷泉精细微水珠 + 弧形细水丝 + 柔光水雾（报时期间轻盈拔高旋转光舞）
    const jetHeight = 1.45 + chimeBoost * 2.15;
    const swirlSpeed = 0.35 + chimeBoost * 3.0;
    for (let i = 0; i < dropCount; i++) {
      const ds = dropSpecs[i];
      const t = (ds.phase + elapsed * (0.64 + chimeBoost * 0.56)) % 1.0;
      const ang = (ds.arm / 8) * Math.PI * 2 + elapsed * swirlSpeed + t * chimeBoost * 1.8;
      const rad = 0.10 + t * 1.12 * ds.spread;
      const y = 3.12 + Math.sin(t * Math.PI) * jetHeight - t * t * 1.92;
      dummy.position.set(Math.cos(ang) * rad, Math.max(1.25, y), Math.sin(ang) * rad);
      const sc = ds.sizeMul * (0.72 + Math.sin(t * Math.PI) * 0.46) * (1 + chimeBoost * 0.32);
      dummy.scale.set(sc * 0.82, sc * 1.45, sc * 0.82);
      dummy.rotation.set(0, ang, 0);
      dummy.updateMatrix();
      dropInst.setMatrixAt(i, dummy.matrix);
    }
    dropInst.instanceMatrix.needsUpdate = true;
    fountainArcMat.uniforms.uTime.value = elapsed;
    fountainArcMat.uniforms.uBoost.value = chimeBoost;
    fountainCurtainMat.uniforms.uTime.value = elapsed;
    fountainCurtainMat.uniforms.uBoost.value = chimeBoost;
    fountainArcsGroup.rotation.y = elapsed * (0.14 + chimeBoost * 1.2);
    mistMat.opacity = 0.18 + chimeBoost * 0.16;
    for (const fm of fountainMistSprites) {
      const breath = 0.88 + 0.14 * Math.sin(elapsed * 1.8 + fm.phase);
      fm.sp.position.y = fm.baseY + Math.sin(elapsed * 1.3 + fm.phase) * 0.08;
      fm.sp.scale.set(0.92 * breath * (1 + chimeBoost * 0.35), 0.68 * breath, 1);
    }

    // 喷泉银蓝魔导水幕 GLSL + 升腾星环
    veilMat.uniforms.uTime.value = elapsed;
    veilMat.uniforms.uBoost.value = 0.16 + night * 0.12 + chimeBoost * 0.92;
    fountainLight.intensity = 0.65 + Math.min(0.60, nightWarmth * 0.60) + chimeBoost * 2.4;
    basinWaterMat.emissiveIntensity = THREE.MathUtils.clamp(0.24 + night * 0.10 + chimeBoost * 0.62, 0.22, 0.92);

    for (const fr of fountainRings) {
      if (chimeBoost > 0.02) {
        const p = (elapsed * 0.55 + fr.offset) % 1.0;
        fr.mesh.position.y = 1.45 + p * 4.2;
        const sc = 0.85 + p * 0.75;
        fr.mesh.scale.set(sc, sc, 1);
        fr.mat.opacity = Math.sin(p * Math.PI) * chimeBoost * 0.9;
      } else {
        fr.mat.opacity = 0;
      }
    }

    // 8. 【创意亮点②】三姐妹微服甜点魔导铺橱窗波浪发光 + 魔法气泡
    let shopBoost = 0;
    if (fxState.shopTimer > 0) {
      fxState.shopTimer = Math.max(0, fxState.shopTimer - dt);
      shopBoost = Math.sin((1 - fxState.shopTimer / fxState.shopTotal) * Math.PI);
    }
    cakeTurntable.rotation.y += dt * (0.45 + shopBoost * 3.4);
    shopLight.intensity = 1.4 + nightWarmth * 1.05 + shopBoost * 3.2;

    for (const pt of potionItems) {
      const wave = shopBoost > 0.02
        ? Math.max(0, Math.sin(elapsed * 7.5 - pt.idx * 0.75)) * shopBoost
        : 0;
      pt.mat.emissiveIntensity = 0.20 + nightWarmth * 0.16 + wave * 1.15;
      pt.group.position.y = pt.baseY + wave * 0.16;
      pt.group.rotation.y = elapsed * (0.4 + wave * 3.2);
    }
    for (const fb of fairyBulbs) {
      const shimmer = 0.75 + 0.25 * Math.sin(elapsed * 4.2 + fb.idx * 0.8);
      const wave = shopBoost * (0.5 + 0.5 * Math.sin(elapsed * 10 - fb.idx * 0.65));
      fb.mat.emissiveIntensity = (0.42 + nightWarmth * 0.36) * shimmer + wave * 1.25;
    }

    bubbleInst.visible = shopBoost > 0.02;
    if (bubbleInst.visible) {
      bubbleMat.opacity = shopBoost * 0.88;
      const prog = 1 - fxState.shopTimer / fxState.shopTotal;
      for (let i = 0; i < bubbleCount; i++) {
        const bd = bubbleData[i];
        const rise = (prog * bd.speed * 2.2 + bd.phase * 0.12) % 1.0;
        dummy.position.set(
          bd.ox + Math.sin(elapsed * 2.4 + bd.phase) * 0.36,
          rise * 3.9,
          bd.oz + Math.cos(elapsed * 2.0 + bd.phase) * 0.32
        );
        dummy.rotation.set(elapsed * 1.8 + bd.phase, elapsed * 2.2, 0);
        dummy.scale.setScalar(bd.scale * Math.sin(rise * Math.PI));
        dummy.updateMatrix();
        bubbleInst.setMatrixAt(i, dummy.matrix);
      }
      bubbleInst.instanceMatrix.needsUpdate = true;
    }

    // 9. 长椅落座赏景 · 红蓝枫叶微风旋涡演出
    if (fxState.benchTimer > 0) {
      fxState.benchTimer = Math.max(0, fxState.benchTimer - dt);
      const bPow = Math.sin((1 - fxState.benchTimer / fxState.benchTotal) * Math.PI);
      vortexInst.visible = true;
      vortexMat.opacity = bPow * 0.92;
      for (let i = 0; i < vortexCount; i++) {
        const vd = vortexData[i];
        const a = vd.ang + elapsed * vd.spd;
        const y = (vd.yOff + elapsed * 0.75) % 3.4;
        const r = vd.rad * (0.72 + 0.32 * Math.sin(y * 1.1));
        dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        dummy.rotation.set(elapsed * 2.4 + i, elapsed * 3.1, Math.sin(elapsed * 2 + i));
        dummy.scale.setScalar(0.85 + 0.35 * Math.sin(elapsed * 3 + i));
        dummy.updateMatrix();
        vortexInst.setMatrixAt(i, dummy.matrix);
      }
      vortexInst.instanceMatrix.needsUpdate = true;
    } else {
      vortexInst.visible = false;
    }

    // 10. 运河抛币动画 + 好运星芒升腾（银币优雅抛向北侧深木拱桥下宽阔运河水心）
    if (fxState.coinTimer >= 0) {
      fxState.coinTimer += dt;
      const p = fxState.coinTimer / 0.5;
      if (p <= 1.0) {
        coinMesh.visible = true;
        coinMesh.position.set(
          -8.6,
          1.25 + Math.sin(p * Math.PI) * 2.15 - p * 1.7,
          0.95 - p * 5.1
        );
        coinMesh.rotation.x = elapsed * 18;
        coinMesh.rotation.z = elapsed * 9;
      } else {
        coinMesh.visible = false;
        fxState.coinTimer = -1;
      }
    }

    if (fxState.wishGlowTimer > 0) {
      fxState.wishGlowTimer = Math.max(0, fxState.wishGlowTimer - dt);
      const wPow = Math.sin((1 - fxState.wishGlowTimer / 3.8) * Math.PI);
      wishStarInst.visible = true;
      wishStarMat.opacity = wPow * 0.92;
      for (let i = 0; i < wishStarCount; i++) {
        const p = ((1 - fxState.wishGlowTimer / 3.8) * 1.4 + i / wishStarCount) % 1.0;
        const a = i * 1.35 + elapsed * 2.4;
        const r = 0.25 + p * 0.95;
        dummy.position.set(Math.cos(a) * r, p * 3.2, Math.sin(a) * r);
        dummy.rotation.set(elapsed * 3, elapsed * 4 + i, 0);
        dummy.scale.setScalar(Math.sin(p * Math.PI) * 1.15);
        dummy.updateMatrix();
        wishStarInst.setMatrixAt(i, dummy.matrix);
      }
      wishStarInst.instanceMatrix.needsUpdate = true;
    } else {
      wishStarInst.visible = false;
    }

    // 11. 出口与微交互地面提示符：默认隐藏（visible=false, uOpacity=0），仅玩家贴近 < 1.35m 时柔和微现 <= 0.16
    const hasPlayerPos = env && typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const px = hasPlayerPos ? env.playerX : 9999;
    const pz = hasPlayerPos ? env.playerZ : 9999;
    for (let i = 0; i < stealthFloorMarkers.length; i++) {
      const fm = stealthFloorMarkers[i];
      const dist = hasPlayerPos ? Math.hypot(px - fm.x, pz - fm.z) : 9999;
      if (dist < 1.35) {
        const t = THREE.MathUtils.clamp((1.35 - dist) / 0.85, 0, 1);
        const targetOp = t * t * 0.16;
        if (targetOp > 0.004) {
          fm.marker.group.visible = true;
          fm.marker.update(elapsed);
          if (fm.ringMat && fm.ringMat.uniforms && fm.ringMat.uniforms.uOpacity) {
            fm.ringMat.uniforms.uOpacity.value = Math.min(0.16, targetOp);
          }
        } else {
          fm.marker.group.visible = false;
          if (fm.ringMat && fm.ringMat.uniforms && fm.ringMat.uniforms.uOpacity) {
            fm.ringMat.uniforms.uOpacity.value = 0;
          }
        }
      } else {
        fm.marker.group.visible = false;
        if (fm.ringMat && fm.ringMat.uniforms && fm.ringMat.uniforms.uOpacity) {
          fm.ringMat.uniforms.uOpacity.value = 0;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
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
