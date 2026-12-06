(function(global){
'use strict';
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

const SCENE_META = {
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

function buildScene(THREE, ctx) {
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["town"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["town"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/town/far.js
 * 利维莫尔镇 · 哥特滨水主街（town）— 远景增强层
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载 GPT 高清手绘全景远景 assets/world3d/backdrops/town_far.webp（同心弧幕精确对齐运河水岸与哥特大教堂/雪峰天际线）
 *   - 可逆掩隐原场景 z <= -25 处无贴图纯平蓝灰 ExtrudeGeometry 山墙（z=-28.6/-31.8, width=92/104）及旧版低模圆锥远山（绝不触碰风车、剪影屋、中景建筑、运河、出口与交互，dispose 100% 还原）
 *   - 3 层低对比冰蓝/暮紫柔雾山脊 + 暮光低空水岸金霞柔雾带 + 远处哥特尖顶与暖窗微闪烁星点
 *   - 高空缓行微光云带 + 远空缓翔剪影海鸥/候鸟 InstancedMesh + 远岸运河倒影光带
 *   - 晨/昼/昏/夜/雨/闪电全气候精细色彩与通透度过渡（热循环零 GC）
 *   - 全部新建几何/材质/纹理交由 H.createTracker() 统一释放，绝不误销毁共享 worldTex 纹理
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保多层远景在任意视角与水平横移下永不穿模或互相相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.24, Math.min(1.24, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制低对比冰蓝 / 暮紫大气纵深山脊与谷雾贴图（柔和羽化上下与左右边缘）
 */
function createMistRidgeTex(THREE, tracker, {
  seed = 101,
  peaks = [],
  baseYRatio = 0.62,
  ridgeAmp = 0.28,
  ridgeColor = '#5d74a8',
  mistColor = '#b9d4f5',
  rimColor = '#dcecff',
  mistOpacity = 0.72,
  gothicSpireHints = false,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 计算连续起伏山脊轮廓 y(x)
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.37) * 0.24 +
      Math.sin(u * Math.PI * 7.0 + seed * 1.13) * 0.14 +
      Math.cos(u * Math.PI * 13.0 + seed * 2.07) * 0.06;

    // 叠加具象峰峦与城廓谷口（中央偏左略微让出礼拜堂/城堡主峰视线）
    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.8);
    }

    const y = h * (baseYRatio - Math.max(-0.18, Math.min(0.45, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.14, Math.min(h * 0.84, y));
  }

  // 1. 柔和山体剪影渐变（上部略带山岚，下部过渡入谷雾）
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.18, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.48, ridgeColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(185, 212, 245, 0.0)');
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 山脊微光天际轮廓边（模拟冰雪/暮光空气散射边缘光）
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // 3. 可选远处低对比哥特尖顶与石拱桥剪影暗示（融入山岚不喧宾夺主）
  if (gothicSpireHints) {
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.56;
    const spireSites = [0.16, 0.27, 0.34, 0.62, 0.71, 0.84];
    for (let i = 0; i < spireSites.length; i++) {
      const sx = Math.floor(spireSites[i] * w);
      const base = ridgeYs[Math.min(w - 1, sx)] + 6;
      const sh = 20 + (i % 3) * 11;
      const sw = 7 + (i % 2) * 4;
      ctx.beginPath();
      ctx.moveTo(sx - sw, base + 14);
      ctx.lineTo(sx - sw * 0.75, base - sh * 0.45);
      ctx.lineTo(sx, base - sh);
      ctx.lineTo(sx + sw * 0.75, base - sh * 0.45);
      ctx.lineTo(sx + sw, base + 14);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. 绵软飘散的谷底柔雾带（多层横向椭圆软云）
  for (let i = 0; i < 28; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.32);
    const rx = 70 + rng() * 145;
    const ry = 18 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(185, 212, 245, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. 四周柔边遮罩（destination-in 确保绝无生硬矩形边）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.11, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.89, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.14, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.82, 'rgba(255,255,255,1)');
  maskY.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制无缝水平循环的高空手绘微光云带贴图
 * R 通道编码云体主密度，G 通道编码暖光受光底缘，A 通道编码整体柔和透明度
 */
function createSeamlessCloudBandTex(THREE, tracker, seed = 407) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 绘制无缝环绕云团（超出 0..w 边缘自动对称绘制一份以保证 RepeatWrapping 零接缝）
  const puffs = [];
  const clusterCount = 11;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 58;
    const baseCy = h * (0.36 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 125) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 42,
        rx: 42 + rng() * 78,
        ry: 16 + rng() * 26,
        alpha: 0.16 + rng() * 0.24,
        warm: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶雪瓷冷白层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.18);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 248, 240, ${(p.alpha * 1.05).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(218, 232, 255, ${(p.alpha * 0.58).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(218, 232, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云腹日落暖金镶边层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.32);
      ctx.scale(1, (p.ry * 0.68) / (p.rx * 0.92));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.92);
      gRim.addColorStop(0.0, `rgba(255, 224, 182, ${(p.alpha * p.warm * 0.72).toFixed(3)})`);
      gRim.addColorStop(0.6, `rgba(232, 186, 178, ${(p.alpha * p.warm * 0.32).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(232, 186, 178, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（左右保持无缝循环，水平淡出交由着色器 UV 控制）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.22, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.78, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建远处哥特尖顶与暖光窗火微闪烁星点层（GLSL Shader Points）
 */
function createDistantWindowStars(THREE, tracker, rng) {
  // 建筑群集群锚点：精确匹配 town_far.webp（y=2.2, height=34 → y∈[-14.8,+19.2]）左侧大教堂高塔、中部阶梯高架城廓、右侧坡地尖顶与风车哨塔
  const clusters = [
    // 左远方哥特大教堂与露台城廓（从北岸礼拜堂与西商铺上方壮阔透出）
    { cx: -27.5, cy: 5.8, cz: -31.2, sx: 6.8, sy: 2.8, sz: 2.2, count: 24, warmBias: 0.9 },
    { cx: -16.8, cy: 8.2, cz: -32.2, sx: 6.2, sy: 3.2, sz: 1.8, count: 28, warmBias: 0.85 },
    { cx: -11.8, cy: 10.6, cz: -33.0, sx: 4.2, sy: 2.4, sz: 1.4, count: 14, warmBias: 0.82 },
    // 中远方阶梯镇廓与拱桥高架（两侧与山墙外侧延展）
    { cx: -5.2, cy: 4.6, cz: -29.6, sx: 6.8, sy: 2.2, sz: 2.0, count: 20, warmBias: 0.88 },
    { cx: 6.4, cy: 5.0, cz: -30.2, sx: 7.2, sy: 2.4, sz: 2.0, count: 22, warmBias: 0.86 },
    // 右远方丘陵尖顶镇与雪坡风车哨塔
    { cx: 17.4, cy: 5.6, cz: -31.0, sx: 6.4, sy: 2.4, sz: 2.0, count: 22, warmBias: 0.9 },
    { cx: 28.6, cy: 6.6, cz: -29.4, sx: 6.2, sy: 2.8, sz: 2.2, count: 20, warmBias: 0.84 },
    { cx: 34.0, cy: 8.8, cz: -30.6, sx: 4.8, sy: 2.2, sz: 1.6, count: 12, warmBias: 0.88 },
    // 近远岸河畔灯火（与既有剪影屋顶/水岸衔接，z: -24.6 ~ -26.8）
    { cx: -18.5, cy: 2.4, cz: -25.2, sx: 8.8, sy: 1.2, sz: 1.2, count: 14, warmBias: 0.92 },
    { cx: 18.2, cy: 2.5, cz: -25.4, sx: 9.2, sy: 1.3, sz: 1.2, count: 14, warmBias: 0.92 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmGold = new THREE.Color(0xffd782);
  const warmAmber = new THREE.Color(0xffb454);
  const softIvory = new THREE.Color(0xfff1cc);
  const arcaneIce = new THREE.Color(0x9ee2ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      // 模拟真实窗格/尖顶灯阵的微妙成排聚散
      const rx = (rng() - 0.5) * 2.0 * cl.sx;
      const ry = (rng() - 0.5) * 2.0 * cl.sy;
      const rz = (rng() - 0.5) * 2.0 * cl.sz;

      positions[idx * 3] = cl.cx + rx;
      positions[idx * 3 + 1] = Math.max(0.75, cl.cy + ry);
      positions[idx * 3 + 2] = cl.cz + rz;

      const pick = rng();
      if (pick > cl.warmBias) {
        tmpCol.copy(arcaneIce);
      } else if (pick < 0.34) {
        tmpCol.copy(warmAmber);
      } else if (pick < 0.72) {
        tmpCol.copy(warmGold);
      } else {
        tmpCol.copy(softIvory);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.5 + rng() * 9.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.1 + rng() * 2.4;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.85 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        float waveA = sin(uTime * aSpeed + aPhase);
        float waveB = sin(uTime * (aSpeed * 0.47) + aPhase * 1.7);
        vTwinkle = 0.62 + 0.28 * waveA + 0.14 * waveB;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(12.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (44.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 26.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        // 温暖窗心 + 十字微星芒晕染
        float core = exp(-d * d * 28.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.42;
        float crossFlare = (exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 6.5) +
                            exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 6.5)) * 0.28;
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.55);
        gl_FragColor = vec4(col * (0.95 + core * 0.4), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建远处哥特尖顶低对比大气轮廓点缀（实例化单批绘制，轻盈融合雾岚）
 */
function createDistantSpireAccents(THREE, tracker) {
  const spireSpecs = [
    { x: -32.2, y: 3.6, z: -29.8, r: 1.12, h: 7.0 },
    { x: -24.6, y: 4.2, z: -31.2, r: 0.98, h: 8.2 },
    { x: -13.2, y: 4.6, z: -31.8, r: 1.20, h: 9.4 },
    { x: -9.8,  y: 3.8, z: -30.2, r: 0.82, h: 6.4 },
    { x: 10.8,  y: 4.2, z: -30.8, r: 1.08, h: 8.4 },
    { x: 18.4,  y: 3.9, z: -29.6, r: 0.94, h: 7.2 },
    { x: 31.6,  y: 3.8, z: -28.8, r: 1.04, h: 7.6 },
  ];

  const spireGeo = tracker.geo(new THREE.ConeGeometry(1.0, 1.0, 4));
  spireGeo.translate(0, 0.5, 0);
  const spireMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x455886,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    fog: false,
  }));

  const inst = new THREE.InstancedMesh(spireGeo, spireMat, spireSpecs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spireSpecs.length; i++) {
    const s = spireSpecs[i];
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, Math.PI * 0.25, 0);
    dummy.scale.set(s.r, s.h, s.r);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  return { mesh: inst, material: spireMat };
}

/**
 * 构建远岸运河延伸水面与城市灯火/天光倒影波光带（GLSL Shader）
 * 位于 y = -0.52, z: -12.3 ~ -34.3，与主运河(z=-12.6, y=-0.52)重叠 0.3m 彻底闭合原 2.6m 运河断档
 */
function createFarCanalReflectionBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(88, 22.0, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.4 },
      uWarmStrength: { value: 0.78 },
      uWaterDeep: { value: new THREE.Color(0x10274b) },
      uSkyReflect: { value: new THREE.Color(0x6394d8) },
      uWarmGlow: { value: new THREE.Color(0xffca72) },
      uIceGlow: { value: new THREE.Color(0x9be2ff) },
      uOpacity: { value: 0.86 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      uniform float uWarmStrength;
      uniform vec3 uWaterDeep;
      uniform vec3 uSkyReflect;
      uniform vec3 uWarmGlow;
      uniform vec3 uIceGlow;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(float n) { return fract(sin(n) * 43758.5453123); }

      void main() {
        // vUv.y: 0 = 远岸(z=-34.3), 1 = 近岸接缝(z=-12.3)，仅在最后 6% 与主运河重叠处平滑羽化
        float distFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float sideFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

        float spd = 0.65 + uWind * 1.15;
        float rippleA = sin(vWorldPos.z * 2.8 + uTime * (1.8 * spd) + sin(vWorldPos.x * 0.45) * 1.4);
        float rippleB = cos(vWorldPos.z * 5.1 - uTime * (2.5 * spd) + vWorldPos.x * 0.85);
        float wave = 0.5 + 0.3 * rippleA + 0.2 * rippleB;

        // 沿远岸分布的多条暖金城堡/灯火倒影柱（随水波横向微摇）
        float wx = vWorldPos.x + rippleA * 0.32;
        float colRefl = 0.0;
        colRefl += exp(-pow((wx + 19.5) * 0.24, 2.0)) * 0.85;
        colRefl += exp(-pow((wx + 9.2)  * 0.30, 2.0)) * 1.00;
        colRefl += exp(-pow((wx - 0.5)  * 0.22, 2.0)) * 0.72;
        colRefl += exp(-pow((wx - 9.8)  * 0.28, 2.0)) * 1.05;
        colRefl += exp(-pow((wx - 19.6) * 0.24, 2.0)) * 0.90;

        float shimmerLine = smoothstep(0.54, 0.95, wave) * colRefl;
        float farHorizonBand = exp(-pow((vUv.y - 0.38) * 3.6, 2.0));
        float iceGlint = smoothstep(0.68, 0.98, 0.5 + 0.5 * sin(vWorldPos.x * 1.6 + vWorldPos.z * 3.4 - uTime * 2.2)) * farHorizonBand;

        vec3 col = mix(uWaterDeep, uSkyReflect, 0.26 + 0.34 * (1.0 - vUv.y));
        col += uWarmGlow * (shimmerLine * 0.95 + farHorizonBand * colRefl * 0.22) * uWarmStrength;
        col += uIceGlow * iceGlint * (0.28 + (1.0 - uWarmStrength) * 0.32);

        float alpha = distFade * sideFade * clamp(uOpacity * (0.64 + shimmerLine * 0.34 + farHorizonBand * 0.14), 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.52, -23.3);
  return { mesh, material: mat };
}

/**
 * 构建暮光低空水平水岸金霞柔雾带（纯程序 GLSL 同心弧幕，低对比柔化弧幕与运河衔接）
 */
function createHorizonGoldenHazeBand(THREE, tracker, arcCenterZ) {
  const zPos = -31.8;
  const geo = createConcentricArcGeo(THREE, tracker, 104, 9.2, arcCenterZ - zPos, 36, 2);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.35 },
      uBaseColor: { value: new THREE.Color(0xc8d8f0) },
      uGlowColor: { value: new THREE.Color(0xffc996) },
      uGlowMix: { value: 0.58 },
      uOpacity: { value: 0.34 },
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
      uniform vec3 uBaseColor;
      uniform vec3 uGlowColor;
      uniform float uGlowMix;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float spd = 0.018 + uWind * 0.025;
        float xA = vUv.x * 9.5 + uTime * spd * 3.2;
        float xB = vUv.x * 18.0 - uTime * spd * 2.1;
        float wisp = 0.54
          + 0.24 * sin(xA + sin(vUv.y * 5.2) * 1.1)
          + 0.14 * cos(xB + vUv.y * 8.4)
          + 0.08 * sin(vUv.x * 29.0 + uTime * 0.25);

        // 柔和低空水平霞雾带（重心压在 vUv.y ≈ 0.36，上下彻底羽化零硬边）
        float vertBand = exp(-pow((vUv.y - 0.38) * 3.15, 2.0));
        float topCut = smoothstep(1.0, 0.72, vUv.y);
        float botCut = smoothstep(0.0, 0.16, vUv.y);
        float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

        // 左侧西霞偏暖、右侧雪峰偏冷的自然暮光色温梯度
        float warmHorizon = (0.62 + 0.38 * (1.0 - vUv.x)) * exp(-pow((vUv.y - 0.44) * 3.6, 2.0));
        vec3 col = mix(uBaseColor, uGlowColor, clamp(warmHorizon * uGlowMix, 0.0, 0.92));

        float alpha = vertBand * topCut * botCut * sideFade * clamp(wisp, 0.32, 1.0) * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 2.05, zPos);
  return { mesh, material: mat, baseY: 2.05 };
}

/**
 * 构建远空缓翔剪影海鸥 / 候鸟（单 Draw Call InstancedMesh + 拟真间歇轻拍滑翔 Shader，零 GC）
 */
function createDistantGlidingBirds(THREE, tracker, rng) {
  const count = 14;

  // 优雅极简双段折翼海鸥剪影网格（左右对称，机身微尖，aWingSpan 控制柔性弯曲振翅）
  const verts = new Float32Array([
    // 机身菱片（前喙 -> 左肩 -> 右肩，尾羽）
    0.0,   0.0,  0.22,   -0.06, 0.01, -0.02,    0.06, 0.01, -0.02,
    -0.06, 0.01, -0.02,   0.0,  0.0,  -0.28,    0.06, 0.01, -0.02,
    // 左内翼
    -0.05, 0.01,  0.08,  -0.46, 0.06,  0.02,   -0.05, 0.01, -0.07,
    -0.46, 0.06,  0.02,  -0.44, 0.05, -0.09,   -0.05, 0.01, -0.07,
    // 左外翼尖（微微后掠）
    -0.46, 0.06,  0.02,  -0.96, 0.02, -0.14,   -0.44, 0.05, -0.09,
    // 右内翼
    0.05,  0.01,  0.08,   0.05, 0.01, -0.07,    0.46, 0.06,  0.02,
    0.46,  0.06,  0.02,   0.05, 0.01, -0.07,    0.44, 0.05, -0.09,
    // 右外翼尖
    0.46,  0.06,  0.02,   0.44, 0.05, -0.09,    0.96, 0.02, -0.14,
  ]);
  const wingSpans = new Float32Array(verts.length / 3);
  for (let i = 0; i < wingSpans.length; i++) {
    wingSpans[i] = Math.min(1.0, Math.abs(verts[i * 3]) / 0.96);
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setAttribute('aWingSpan', new THREE.BufferAttribute(wingSpans, 1));

  const birdPhases = new Float32Array(count);
  const flapSpeeds = new Float32Array(count);
  const birds = [];
  for (let i = 0; i < count; i++) {
    const dir = i % 3 === 0 ? -1 : 1;
    const lane = i / count;
    birdPhases[i] = rng() * Math.PI * 2;
    flapSpeeds[i] = 4.2 + rng() * 1.9;
    birds.push({
      dir,
      baseX: (rng() - 0.5) * 68,
      baseY: 11.2 + lane * 8.2 + (rng() - 0.5) * 1.6,
      baseZ: -25.8 - rng() * 9.8,
      speed: (1.15 + rng() * 1.1) * dir,
      ampY: 0.45 + rng() * 0.75,
      ampZ: 1.1 + rng() * 1.8,
      phase: rng() * Math.PI * 2,
      scale: 0.34 + rng() * 0.24,
      wrapHalfX: 39,
    });
  }
  geo.setAttribute('aBirdPhase', new THREE.InstancedBufferAttribute(birdPhases, 1));
  geo.setAttribute('aFlapSpeed', new THREE.InstancedBufferAttribute(flapSpeeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x3a476a) },
      uRimColor: { value: new THREE.Color(0xffcfa0) },
      uRimMix: { value: 0.32 },
      uOpacity: { value: 0.52 },
    },
    vertexShader: /* glsl */ `
      attribute float aWingSpan;
      attribute float aBirdPhase;
      attribute float aFlapSpeed;
      uniform float uTime;
      varying float vSpan;
      void main() {
        vSpan = aWingSpan;
        vec3 p = position;
        // 缓翔为主、间歇轻拍 2-3 下翅膀的自然海鸥节奏
        float glideWave = sin(uTime * 0.44 + aBirdPhase * 1.6);
        float activeFlap = smoothstep(-0.1, 0.72, glideWave);
        float stroke = sin(uTime * aFlapSpeed + aBirdPhase);
        float bend = aWingSpan * aWingSpan;
        p.y += bend * (stroke * 0.28 * (0.22 + 0.78 * activeFlap) + 0.08 * (1.0 - activeFlap));
        vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      uniform float uRimMix;
      uniform float uOpacity;
      varying float vSpan;
      void main() {
        vec3 col = mix(uColor, uRimColor, vSpan * uRimMix);
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  }));

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();

  function updateBirds(elapsed, wind, stormDip, camOffsetX) {
    mat.uniforms.uTime.value = elapsed;
    const windBoost = 0.82 + wind * 0.55;
    for (let i = 0; i < count; i++) {
      const b = birds[i];
      const span = b.wrapHalfX * 2;
      let x = b.baseX + elapsed * b.speed * windBoost;
      x = (((x + b.wrapHalfX) % span) + span) % span - b.wrapHalfX;
      const y = b.baseY - stormDip + Math.sin(elapsed * 0.52 + b.phase) * b.ampY;
      const z = b.baseZ + Math.cos(elapsed * 0.36 + b.phase) * b.ampZ;

      dummy.position.set(x + camOffsetX, y, z);
      const yaw = b.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const bank = Math.sin(elapsed * 0.52 + b.phase) * 0.16 * b.dir;
      const pitch = Math.cos(elapsed * 0.52 + b.phase) * 0.08;
      dummy.rotation.set(pitch, yaw + Math.sin(elapsed * 0.36 + b.phase) * 0.14, bank);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // 初始化矩阵以防首帧原点闪烁
  updateBirds(0, 0.35, 0, 0);

  return { mesh, material: mat, updateBirds };
}

/**
 * 利维莫尔镇远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'town_far_layer';

  const rng = makeSeededRng(20260417);

  /* ==========================================================================
   * 1. 可逆掩隐原场景远山挡板（dispose() 100% 还原原可见性）：
   *    - 兼容旧版 z <= -32 低模圆锥远山（ConeGeometry, radius >= 12）
   *    - 精准命中 z <= -25 的无贴图纯平蓝灰远山山脊墙（town.js addSmoothMountainRidge:
   *      ExtrudeGeometry @ z=-28.6 width=92 & z=-31.8 width=104），绝不误伤风车 Group、
   *      剪影屋 Group(z=-22..-24.5, w<6)、运河河床(z=-14)及任何北岸教堂/钟楼/商铺/枫树
   * ========================================================================== */
  function hasDiffuseColorMap(material) {
    if (!material) return false;
    if (Array.isArray(material)) {
      for (let i = 0; i < material.length; i++) {
        if (material[i] && material[i].map) return true;
      }
      return false;
    }
    return !!material.map;
  }

  function isTransparentOrShaderMat(material) {
    if (!material) return false;
    if (Array.isArray(material)) {
      for (let i = 0; i < material.length; i++) {
        const m = material[i];
        if (m && (m.isShaderMaterial || m.transparent)) return true;
      }
      return false;
    }
    return !!(material.isShaderMaterial || material.transparent);
  }

  function getMeshWorldSpanX(obj) {
    const geo = obj && obj.geometry;
    if (!geo) return 0;
    if (!geo.boundingBox && typeof geo.computeBoundingBox === 'function') {
      geo.computeBoundingBox();
    }
    const sx = (obj.scale && Number.isFinite(obj.scale.x)) ? Math.abs(obj.scale.x) : 1;
    if (geo.boundingBox) {
      return (geo.boundingBox.max.x - geo.boundingBox.min.x) * sx;
    }
    if (geo.parameters && typeof geo.parameters.width === 'number') {
      return geo.parameters.width * sx;
    }
    return 0;
  }

  function getMeshWorldCenterZ(obj, parentZ) {
    const localZ = (obj && obj.position && Number.isFinite(obj.position.z)) ? obj.position.z : 0;
    const geo = obj && obj.geometry;
    let bbCenterZ = 0;
    if (geo) {
      if (!geo.boundingBox && typeof geo.computeBoundingBox === 'function') {
        geo.computeBoundingBox();
      }
      if (geo.boundingBox) {
        const sz = (obj.scale && Number.isFinite(obj.scale.z)) ? obj.scale.z : 1;
        bbCenterZ = ((geo.boundingBox.min.z + geo.boundingBox.max.z) * 0.5) * sz;
      }
    }
    return parentZ + localZ + bbCenterZ;
  }

  function isFarPureColorRidgeWall(obj, worldZ) {
    if (!obj || !obj.isMesh || obj.isInstancedMesh || !obj.geometry) return false;
    const gType = obj.geometry.type || '';
    if (gType !== 'PlaneGeometry' && gType !== 'ExtrudeGeometry' && gType !== 'BufferGeometry') return false;
    if (worldZ > -21.5) return false;
    if (hasDiffuseColorMap(obj.material) || isTransparentOrShaderMat(obj.material)) return false;
    return getMeshWorldSpanX(obj) > 20;
  }

  const maskedFarCones = [];
  function scanAndMaskFarBlockers(container, parentZ = 0, depth = 0) {
    if (!container || !Array.isArray(container.children) || depth > 2) return;
    const children = container.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || obj === group) continue;
      if (obj.isMesh) {
        const worldZ = getMeshWorldCenterZ(obj, parentZ);
        const isLegacyFarCone =
          obj.geometry &&
          obj.geometry.type === 'ConeGeometry' &&
          worldZ <= -32 &&
          obj.geometry.parameters &&
          obj.geometry.parameters.radius >= 12;
        if (isLegacyFarCone || isFarPureColorRidgeWall(obj, worldZ)) {
          maskedFarCones.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      } else if (obj.isGroup && obj.name !== 'town_far_layer') {
        const groupWorldZ = parentZ + (obj.position ? obj.position.z : 0);
        // 同步可逆隐藏 z <= -21.5 的漏网低模剪影屋群（town.js silhouetteHouses: z=-22.0..-24.5），避免生硬剪影块切穿远景弧幕与河道！
        if (groupWorldZ <= -21.5) {
          maskedFarCones.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        } else if (depth < 2 && Math.abs(obj.position.x) < 0.01 && Math.abs(obj.position.y) < 0.01 && Math.abs(obj.position.z) < 0.01) {
          scanAndMaskFarBlockers(obj, groupWorldZ, depth + 1);
        }
      }
    }
  }
  if (built && built.group) {
    scanAndMaskFarBlockers(built.group, 0, 0);
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（town_far.webp）
   *    基准：z = -40.8, curveRadius = 63（共享同心弧心 Z_center = +22.2）
   *    y = 2.2, width = 114, height = 34 → 竖直覆盖 y ∈ [-14.8, +19.2]：
   *      - 底部深埋 y = -14.8，远低于运河水岸(y = -0.52 / -0.95, v ≈ 0.41..0.42)，主/远镜头均零缝断层；
   *      - 远景哥特大教堂立面(v ≈ 0.60..0.82)、左侧晚霞落日(v ≈ 0.76)、阿尔卑斯雪峰群(v ≈ 0.60..0.84)
   *        与雪坡风车群在 hero 主镜头(y_top = +12.77m, v = 0.811) 完整壮阔呈现且零提前裁切；
   *      - 顶缘 18% 柔雾渐隐自 y = +13.08m 起平滑融入天空穹顶，教堂高尖塔(v ≈ 0.96, y = +17.8m) 在 far 镜头耸立云端。
   * ========================================================================== */
  const ARC_CENTER_Z = 22.2;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 4.2, -40.8);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/town_far.webp',
    fallbackType: 'town',
    width: 122,
    height: 39,
    curveRadius: ARC_CENTER_Z - (-40.8),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.72,
    parallax: 0.12,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 高空缓行微光云带（2 层同心弧幕 GLSL，水平无缝漫游，昼夜/风力/闪电联动）
   * ========================================================================== */
  const cloudTexA = createSeamlessCloudBandTex(THREE, tracker, 407);
  const cloudTexB = createSeamlessCloudBandTex(THREE, tracker, 919);

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xf6f9ff) },
        uGlowTint: { value: new THREE.Color(0xffd7b0) },
        uGlowMix: { value: 0.45 },
        uOpacity: { value: baseOpacity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uOffset;
        uniform float uRepeatX;
        uniform vec3 uTint;
        uniform vec3 uGlowTint;
        uniform float uGlowMix;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
          vec3 col = mix(texel.rgb * uTint, texel.rgb * uGlowTint, (1.0 - vUv.y) * uGlowMix);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildCloudBand({
      zPos: -37.2,
      yPos: 19.6,
      width: 108,
      height: 11.6,
      tex: cloudTexA,
      repeatX: 1.55,
      speed: 0.0055,
      baseOpacity: 0.36,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -35.6,
      yPos: 15.2,
      width: 104,
      height: 8.8,
      tex: cloudTexB,
      repeatX: 1.85,
      speed: 0.0085,
      baseOpacity: 0.28,
    }));
  }

  /* ==========================================================================
   * 4. 多层次低对比冰蓝 / 暮紫柔雾山脊（z: -33.6 / -29.8 / -25.8 同心弧幕）
   *    保持克制通透度，烘托远景空气透视而不遮蔽手绘大教堂与阿尔卑斯雪峰主体
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -33.6,
      yPos: 3.4,
      width: 100,
      height: 10.6,
      baseOpacity: 0.20,
      parallaxFactor: 0.24,
      dayHex: 0xc2daf8,
      dawnHex: 0xebd2d8,
      duskHex: 0xa293c4,
      nightHex: 0x354d82,
      texOpts: {
        seed: 311,
        baseYRatio: 0.58,
        ridgeAmp: 0.30,
        ridgeColor: '#6984b8',
        mistColor: '#c8defa',
        rimColor: '#eaf4ff',
        mistOpacity: 0.64,
        gothicSpireHints: false,
        peaks: [
          { u: 0.14, w: 0.12, h: 0.65 },
          { u: 0.46, w: 0.14, h: 0.35 },
          { u: 0.72, w: 0.13, h: 0.72 },
          { u: 0.89, w: 0.11, h: 0.56 },
        ],
      },
    },
    {
      zPos: -29.8,
      yPos: 2.2,
      width: 95,
      height: 8.4,
      baseOpacity: 0.18,
      parallaxFactor: 0.16,
      dayHex: 0x9ec0ea,
      dawnHex: 0xd9bfd4,
      duskHex: 0x7f75ab,
      nightHex: 0x293d6c,
      texOpts: {
        seed: 577,
        baseYRatio: 0.60,
        ridgeAmp: 0.26,
        ridgeColor: '#4c5f94',
        mistColor: '#a6c4ec',
        rimColor: '#d9e6ff',
        mistOpacity: 0.68,
        gothicSpireHints: true,
        peaks: [
          { u: 0.20, w: 0.13, h: 0.52 },
          { u: 0.58, w: 0.12, h: 0.42 },
          { u: 0.82, w: 0.12, h: 0.58 },
        ],
      },
    },
    {
      zPos: -25.8,
      yPos: 1.2,
      width: 88,
      height: 6.2,
      baseOpacity: 0.17,
      parallaxFactor: 0.09,
      dayHex: 0xd4e6fa,
      dawnHex: 0xecd8dc,
      duskHex: 0x9e8eb8,
      nightHex: 0x233864,
      texOpts: {
        seed: 823,
        baseYRatio: 0.66,
        ridgeAmp: 0.18,
        ridgeColor: '#5f76a8',
        mistColor: '#cbe1fb',
        rimColor: '#e8f3ff',
        mistOpacity: 0.76,
        gothicSpireHints: false,
        peaks: [
          { u: 0.12, w: 0.15, h: 0.35 },
          { u: 0.42, w: 0.16, h: 0.22 },
          { u: 0.76, w: 0.14, h: 0.34 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createMistRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.duskHex),
      transparent: true,
      opacity: rc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, rc.yPos, rc.zPos);
    group.add(mesh);
    mistRidges.push({
      mesh,
      mat,
      baseY: rc.yPos,
      baseOpacity: rc.baseOpacity,
      parallaxFactor: rc.parallaxFactor,
      dayCol: new THREE.Color(rc.dayHex),
      dawnCol: new THREE.Color(rc.dawnHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 1.9,
    });
  }

  /* ==========================================================================
   * 4B. 暮光低空水平水岸金霞柔雾带 & 远空缓翔剪影海鸥/候鸟
   * ========================================================================== */
  const goldenHazeBand = createHorizonGoldenHazeBand(THREE, tracker, ARC_CENTER_Z);
  group.add(goldenHazeBand.mesh);

  const glidingBirds = createDistantGlidingBirds(THREE, tracker, rng);
  group.add(glidingBirds.mesh);

  /* ==========================================================================
   * 5. 远处哥特尖顶低对比剪影 & 暖窗微闪烁星点（z: -24.6 ~ -33.2）
   * ========================================================================== */
  const distantSpires = createDistantSpireAccents(THREE, tracker);
  group.add(distantSpires.mesh);

  const windowStars = createDistantWindowStars(THREE, tracker, rng);
  group.add(windowStars.points);

  /* ==========================================================================
   * 6. 远岸运河延伸水面与倒影光带（y = -0.52, z: -12.3 ~ -34.3，无缝闭合 2.6m 运河断档）
   * ========================================================================== */
  const farCanal = createFarCanalReflectionBand(THREE, tracker);
  group.add(farCanal.mesh);

  /* ==========================================================================
   * 7. 动态实时更新循环 update(dt, elapsed, env)
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -18.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 18.5;
  let smoothCamX = 0;
  let hasInitCam = false;
  let smoothDawn = 0;

  // 预分配复用色值（热循环零 GC 分配，完整覆盖晨/昼/昏/夜/雨/雷电）
  const cDayBackdrop = new THREE.Color(0xf6faff);
  const cDawnBackdrop = new THREE.Color(0xfff1e8);
  const cDuskBackdrop = new THREE.Color(0xffead8);
  const cNightBackdrop = new THREE.Color(0x4e6ea8);
  const cFogDay = new THREE.Color(0xdce8f8);
  const cFogDawn = new THREE.Color(0xeedde6);
  const cFogDusk = new THREE.Color(0xc5928e);
  const cFogNight = new THREE.Color(0x21355e);
  const cRainDamp = new THREE.Color(0x889db8);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0xf4f9ff);
  const cCloudDawn = new THREE.Color(0xf8e7eb);
  const cCloudDusk = new THREE.Color(0xd8cbe8);
  const cCloudNight = new THREE.Color(0x4d6ca4);
  const cCloudGlowDay = new THREE.Color(0xfff4e0);
  const cCloudGlowDawn = new THREE.Color(0xffd2be);
  const cCloudGlowDusk = new THREE.Color(0xffbe82);
  const cCloudGlowNight = new THREE.Color(0x7ca6e8);

  const cSpireDay = new THREE.Color(0x6d87b8);
  const cSpireDawn = new THREE.Color(0x7b78a4);
  const cSpireDusk = new THREE.Color(0x494f82);
  const cSpireNight = new THREE.Color(0x1b2b54);

  const cWaterDeepDay = new THREE.Color(0x113262);
  const cWaterDeepDawn = new THREE.Color(0x132b56);
  const cWaterDeepDusk = new THREE.Color(0x091a36);
  const cWaterDeepNight = new THREE.Color(0x061024);
  const cSkyReflDay = new THREE.Color(0x6ba2dc);
  const cSkyReflDawn = new THREE.Color(0xb896a8);
  const cSkyReflDusk = new THREE.Color(0x526b98);
  const cSkyReflNight = new THREE.Color(0x1e3664);

  const cHazeBaseDay = new THREE.Color(0xcde2fa);
  const cHazeBaseDawn = new THREE.Color(0xe6dae8);
  const cHazeBaseDusk = new THREE.Color(0x8ea4cf);
  const cHazeBaseNight = new THREE.Color(0x243b6b);
  const cHazeGlowDay = new THREE.Color(0xf4f8ff);
  const cHazeGlowDawn = new THREE.Color(0xf6d8c8);
  const cHazeGlowDusk = new THREE.Color(0xf0d2bc);
  const cHazeGlowNight = new THREE.Color(0x6e98d6);

  const cBirdDay = new THREE.Color(0x526588);
  const cBirdDawn = new THREE.Color(0x5b5878);
  const cBirdDusk = new THREE.Color(0x3a3f66);
  const cBirdNight = new THREE.Color(0x203158);
  const cBirdRimDay = new THREE.Color(0xeaf3ff);
  const cBirdRimDawn = new THREE.Color(0xffd7be);
  const cBirdRimDusk = new THREE.Color(0xffc992);
  const cBirdRimNight = new THREE.Color(0x88b4ef);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.35);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const targetDawn = typeof e.dawnFactor === 'number'
      ? THREE.MathUtils.clamp(e.dawnFactor, 0, 1)
      : (e.timeKey === 'dawn' ? 1 : 0);
    if (!hasInitCam || !safeDt) {
      smoothDawn = targetDawn;
    } else {
      smoothDawn += (targetDawn - smoothDawn) * (1 - Math.exp(-safeDt * 3.8));
    }
    const dawn = smoothDawn * (1 - Math.min(1, dusk + night));

    // 同步相机横移，驱动全景弧幕与多层次雾脊的细腻深度视差
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.2));
    }

    // 1. 全景弧幕更新与晨/昼/昏/夜/雨雾/雷电色彩融合
    backdropPivot.position.x = smoothCamX * 0.28;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dawn > 0.01) tmpColA.lerp(cDawnBackdrop, dawn * 0.78);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.74);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.85);

      tmpColB.copy(cFogDay);
      if (dawn > 0.01) tmpColB.lerp(cFogDawn, dawn * 0.78);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.85);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);
      if (rain > 0.05) tmpColB.lerp(cRainDamp, rain * 0.26);

      const hazeMix = Math.min(0.24, fog * 0.22 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.48);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.72 + sun * 0.10 - dawn * 0.04;
      const duskLit = 0.72;
      const nightLit = 0.36;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.12 - rain * 0.06);
      backdrop.material.emissiveIntensity = emit + lightning * 0.52;
    }

    // 2. 高空缓行微光云带更新
    tmpColA.copy(cCloudDay);
    if (dawn > 0.01) tmpColA.lerp(cCloudDawn, dawn * 0.76);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.86);
    if (rain > 0.05) tmpColA.lerp(cRainDamp, rain * 0.28);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.58);

    tmpColB.copy(cCloudGlowDay);
    if (dawn > 0.01) tmpColB.lerp(cCloudGlowDawn, dawn * 0.82);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.45);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.7 + wind * 1.45)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = (0.26 + dawn * 0.34 + dusk * 0.54 + (1 - night) * 0.10) * (1 - rain * 0.35);
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.74,
        cb.baseOpacity * (0.88 + fog * 0.32 + rain * 0.20) * (1 - night * 0.25) + lightning * 0.20
      );
      cb.mesh.position.x = smoothCamX * (0.24 - i * 0.04);
    }

    // 3. 三层低对比冰蓝/暮紫柔雾山脊动态响应
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dawn > 0.01) tmpColA.lerp(mr.dawnCol, dawn * 0.80);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.88);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.90);
      if (rain > 0.05) tmpColA.lerp(cRainDamp, rain * 0.22);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.38 + mr.phase);
      mr.mat.opacity = Math.min(0.46, mr.baseOpacity * (0.76 + fog * 0.58 + rain * 0.18) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.14 + mr.phase) * 0.45;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.22 + mr.phase) * 0.08;
    }

    // 3B. 克制冰紫—淡金远岸柔雾带（彻底消除平涂棕黄横条色带，保持东桥后方雪山教堂全景通透！）
    const uHaze = goldenHazeBand.material.uniforms;
    uHaze.uTime.value = elapsed;
    uHaze.uWind.value = wind;
    tmpColA.copy(cHazeBaseDay);
    if (dawn > 0.01) tmpColA.lerp(cHazeBaseDawn, dawn * 0.72);
    if (dusk > 0.01) tmpColA.lerp(cHazeBaseDusk, dusk * 0.80);
    if (night > 0.01) tmpColA.lerp(cHazeBaseNight, night * 0.88);
    if (rain > 0.05) tmpColA.lerp(cRainDamp, rain * 0.20);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.36);
    uHaze.uBaseColor.value.copy(tmpColA);

    tmpColB.copy(cHazeGlowDay);
    if (dawn > 0.01) tmpColB.lerp(cHazeGlowDawn, dawn * 0.72);
    if (dusk > 0.01) tmpColB.lerp(cHazeGlowDusk, dusk * 0.64);
    if (night > 0.01) tmpColB.lerp(cHazeGlowNight, night * 0.82);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.50);
    uHaze.uGlowColor.value.copy(tmpColB);

    uHaze.uGlowMix.value = THREE.MathUtils.clamp((0.18 + dawn * 0.28 + dusk * 0.34 + night * 0.14) * (1 - rain * 0.30), 0.10, 0.52);
    uHaze.uOpacity.value = THREE.MathUtils.clamp(
      (0.06 + dawn * 0.05 + dusk * 0.06 + fog * 0.09 + rain * 0.03) * (1 - night * 0.22) + lightning * 0.08,
      0.05,
      0.18
    );
    goldenHazeBand.mesh.position.x = smoothCamX * 0.20;
    goldenHazeBand.mesh.position.y = goldenHazeBand.baseY + Math.sin(elapsed * 0.26) * 0.09;

    // 3C. 远空缓翔剪影海鸥/候鸟更新（零 GC，夜晚与暴雨柔和收低）
    tmpColA.copy(cBirdDay);
    if (dawn > 0.01) tmpColA.lerp(cBirdDawn, dawn * 0.75);
    if (dusk > 0.01) tmpColA.lerp(cBirdDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cBirdNight, night * 0.90);
    glidingBirds.material.uniforms.uColor.value.copy(tmpColA);

    tmpColB.copy(cBirdRimDay);
    if (dawn > 0.01) tmpColB.lerp(cBirdRimDawn, dawn * 0.82);
    if (dusk > 0.01) tmpColB.lerp(cBirdRimDusk, dusk * 0.88);
    if (night > 0.01) tmpColB.lerp(cBirdRimNight, night * 0.86);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.6);
    glidingBirds.material.uniforms.uRimColor.value.copy(tmpColB);
    glidingBirds.material.uniforms.uRimMix.value = 0.20 + dawn * 0.32 + dusk * 0.42 + lightning * 0.25;
    glidingBirds.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
      (0.56 - rain * 0.28 - fog * 0.16) * (1 - night * 0.82) + lightning * 0.12,
      0.08,
      0.62
    );
    glidingBirds.updateBirds(elapsed, wind, rain * 1.8, smoothCamX * 0.18);

    // 4. 远处哥特尖顶轮廓与暖窗星点闪烁
    tmpColA.copy(cSpireDay);
    if (dawn > 0.01) tmpColA.lerp(cSpireDawn, dawn * 0.78);
    if (dusk > 0.01) tmpColA.lerp(cSpireDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cSpireNight, night * 0.90);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.30);
    distantSpires.material.color.copy(tmpColA);
    distantSpires.material.opacity = THREE.MathUtils.clamp(0.36 - fog * 0.14 + night * 0.12, 0.15, 0.54);

    windowStars.material.uniforms.uTime.value = elapsed;
    const starGlow = (0.16 + dawn * 0.22 + dusk * 0.74 + night * 1.06) * (1.0 - fog * 0.40 - rain * 0.12);
    windowStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(starGlow, 0.10, 1.35);

    // 5. 远岸运河倒影光带波光涌动
    const uCanal = farCanal.material.uniforms;
    uCanal.uTime.value = elapsed;
    uCanal.uWind.value = wind;
    uCanal.uWarmStrength.value = THREE.MathUtils.clamp(0.22 + dawn * 0.28 + dusk * 0.70 + night * 0.92, 0.18, 1.25);

    tmpColA.copy(cWaterDeepDay);
    if (dawn > 0.01) tmpColA.lerp(cWaterDeepDawn, dawn * 0.78);
    if (dusk > 0.01) tmpColA.lerp(cWaterDeepDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cWaterDeepNight, night * 0.92);
    uCanal.uWaterDeep.value.copy(tmpColA);

    tmpColB.copy(cSkyReflDay);
    if (dawn > 0.01) tmpColB.lerp(cSkyReflDawn, dawn * 0.82);
    if (dusk > 0.01) tmpColB.lerp(cSkyReflDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cSkyReflNight, night * 0.92);
    if (rain > 0.05) tmpColB.lerp(cRainDamp, rain * 0.22);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.68);
    uCanal.uSkyReflect.value.copy(tmpColB);
    uCanal.uOpacity.value = THREE.MathUtils.clamp(0.84 - fog * 0.22 + rain * 0.06, 0.45, 0.94);
  }

  function dispose() {
    for (let i = 0; i < maskedFarCones.length; i++) {
      try {
        maskedFarCones[i].obj.visible = maskedFarCones[i].prevVisible;
      } catch (_) {}
    }
    maskedFarCones.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * layers/town/near.js — 利维莫尔镇 · 电影级前景框景与中景建筑精修层
 *
 * 严格遵循零 import、只增不减、不遮挡步行中心线与 4 处出口、零新增 PointLight 铁律：
 *   1. 电影级 HD-2D 前景框景（z >= walkBounds.maxZ + 0.7）：
 *      - 左右对称斜角哥特石柱/拱角边饰（H.createExtrudedGothicArch 局部框架 + 运河石墩基础）
 *      - 滨水南岸铸铁卷草护栏分段（InstancedMesh 高效合批，含矛尖与鎏金花饰）
 *      - 左右上方自然斜探入镜的多层手绘枫叶枝桠与紫藤/常春藤花藤（H.createLayeredFoliageCluster + 风摆 sway）
 *   2. 中景滨水建筑与湿石路面精修：
 *      - 4 处高反光有机积水倒影滩（H.createWetPuddleMirror，联动雨势涟漪与主角踏水波纹）
 *      - 北岸商铺/礼拜堂/石拱门廊/石桥/钟楼斜角哥特拱窗框 + 檐下精雕哥特垂饰托架 + 窗台垂藤
 *      - 4 座白色八角花盆低模绿球可逆掩隐并换装手绘多层花丛与垂藤（dispose 完好恢复）
 *      - 东/西拱桥桥头台阶 + 亲水石阶码头修边 + 运河水线湿痕苔带（零 PointLight）
 *      - 悬垂皇家蓝/暖金商铺与礼拜堂纹章旗帜（H.createDrapedFabricBanner）
 *      - 建筑、扶壁、桥墩、桥头旗杆、南岸石墩护栏、木挑台、路灯与树脚全量接触阴影（H.createContactShadowDecal）
 *      - 斜射水岸与彩窗光柱的柔光微尘（H.createSunbeamDustMotes，精细响应雨天/黄昏层次）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 自绘运河石堤水线潮湿暗痕与细苔条带贴图（无缝水平重复，Node 无头环境安全返回 null） */
function createWaterlineMossTex(THREE, tracker) {
  const c = makeSafeCanvas(512, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 512, 128);

  // 底部湿润深石水渍渐变（贴近水面最暗湿，向上羽化消失）
  const damp = ctx.createLinearGradient(0, 0, 0, 128);
  damp.addColorStop(0.0, 'rgba(18, 28, 44, 0.0)');
  damp.addColorStop(0.28, 'rgba(20, 34, 50, 0.24)');
  damp.addColorStop(0.68, 'rgba(16, 30, 42, 0.62)');
  damp.addColorStop(0.92, 'rgba(12, 26, 36, 0.78)');
  damp.addColorStop(1.0, 'rgba(12, 24, 34, 0.45)');
  ctx.fillStyle = damp;
  ctx.fillRect(0, 0, 512, 128);

  // 细碎有机水线青苔斑点（左右对称绘制保证无缝循环）
  let s = 92717;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 54; i++) {
    const x = rng() * 512;
    const y = 52 + rng() * 64;
    const rx = 12 + rng() * 34;
    const ry = 5 + rng() * 14;
    const alpha = 0.14 + rng() * 0.22;
    const mossCol = i % 3 === 0 ? '42, 74, 56' : '28, 56, 48';
    for (const ox of [0, -512, 512]) {
      const cx = x + ox;
      if (cx + rx < 0 || cx - rx > 512) continue;
      ctx.save();
      ctx.translate(cx, y);
      ctx.scale(1, ry / rx);
      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      rg.addColorStop(0.0, `rgba(${mossCol}, ${alpha.toFixed(3)})`);
      rg.addColorStop(1.0, `rgba(${mossCol}, 0.0)`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 水面接触处极细白沫水痕
  ctx.fillStyle = 'rgba(210, 232, 250, 0.28)';
  ctx.fillRect(0, 114, 512, 4);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(9, 1);
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和分层水彩紫藤花穗贴图（羽化淡紫到象牙白渐变，彻底取代生硬紫红扁纸条） */
function createSoftWisteriaTex(THREE, tracker) {
  const w = 160;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  let s = 44219;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // 纤细柔和枝梗
  ctx.strokeStyle = 'rgba(72, 92, 74, 0.55)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 4);
  ctx.quadraticCurveTo(w * 0.54, h * 0.48, w * 0.48, h * 0.90);
  ctx.stroke();

  // 锥形下垂的分层柔和紫藤小花朵（顶部略深薰衣草紫 -> 中部柔粉紫 -> 穗尖象牙雪白）
  const stops = [
    [118, 102, 186],
    [152, 138, 214],
    [192, 180, 238],
    [228, 220, 250],
    [246, 242, 255],
  ];
  for (let i = 0; i < 68; i++) {
    const t = Math.pow(i / 67, 0.92);
    const spread = (1.0 - t * 0.78) * 38;
    const bx = w * 0.5 + (rng() - 0.5) * 2.0 * spread;
    const by = 16 + t * (h - 32) + (rng() - 0.5) * 10;
    const br = (11 + rng() * 9) * (1.05 - t * 0.46);
    const ci = Math.min(stops.length - 1, Math.floor(t * (stops.length - 0.2) + rng() * 0.6));
    const col = stops[ci];
    const g = ctx.createRadialGradient(bx, by - br * 0.15, br * 0.12, bx, by, br);
    g.addColorStop(0.0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.92)`);
    g.addColorStop(0.62, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.68)`);
    g.addColorStop(1.0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // 顶部点缀几片细小翠绿嫩叶衔接枝头
  for (let l = 0; l < 6; l++) {
    const lx = w * 0.5 + (l - 2.5) * 14;
    const ly = 14 + (l % 2) * 12;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate((l - 2.5) * 0.28);
    ctx.fillStyle = 'rgba(64, 114, 78, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和主角脚底双层接触阴影与湿面微倒影 CanvasTexture */
function createSoftShadowOvalTex(THREE, tracker, innerAlpha = 0.92, midAlpha = 0.42) {
  const sz = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0.0, `rgba(255, 255, 255, ${innerAlpha})`);
  g.addColorStop(0.42, `rgba(255, 255, 255, ${midAlpha})`);
  g.addColorStop(0.76, `rgba(255, 255, 255, ${(midAlpha * 0.25).toFixed(3)})`);
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 角色双靴专用深冷蓝黑贴地接触影 CanvasTexture（严格 SRGBColorSpace，烘焙深冷蓝黑核心防发灰悬浮） */
function createBootContactShadowTex(THREE, tracker, {
  coreRgba = 'rgba(8, 10, 24, 0.88)',
  midRgba = 'rgba(8, 10, 24, 0.62)',
  edgeRgba = 'rgba(10, 14, 30, 0.22)',
} = {}) {
  const sz = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  g.addColorStop(0.0, coreRgba);
  g.addColorStop(0.42, midRgba);
  g.addColorStop(0.74, edgeRgba);
  g.addColorStop(1.0, 'rgba(8, 10, 24, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function createPlayerWetReflTex(THREE, tracker) {
  const w = 128;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 柔和竖向拉长雪瓷银蓝人物湿面微倒影剪影（带细腻雨波横纹）
  const g = ctx.createLinearGradient(0, 12, 0, h - 10);
  g.addColorStop(0.0, 'rgba(218, 236, 255, 0.0)');
  g.addColorStop(0.16, 'rgba(202, 228, 255, 0.62)');
  g.addColorStop(0.48, 'rgba(130, 178, 240, 0.36)');
  g.addColorStop(0.82, 'rgba(92, 138, 212, 0.12)');
  g.addColorStop(1.0, 'rgba(92, 138, 212, 0.0)');
  ctx.save();
  ctx.translate(64, 128);
  ctx.scale(0.56, 1.0);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 114, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 极淡横向水波切分高光
  for (let i = 0; i < 12; i++) {
    const y = 38 + i * 16;
    const t = i / 11;
    const rw = (1.0 - t * 0.55) * 44;
    ctx.fillStyle = `rgba(235, 246, 255, ${(0.28 * (1 - t * 0.7)).toFixed(3)})`;
    ctx.fillRect(64 - rw * 0.5, y, rw, 2.4);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 构造自然由粗渐细的弯曲枝干几何体（告别僵直等粗深棕管子） */
function createTaperedBranchGeo(THREE, tracker, curve, rStart, rEnd, segs = 16, radialSegs = 7) {
  const frames = curve.computeFrenetFrames(segs, false);
  const pos = [];
  const uvs = [];
  const idx = [];
  const pt = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, pt);
    const r = rStart * Math.pow(1 - t, 0.85) + rEnd * t;
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      v.copy(pt).addScaledVector(N, ca * r).addScaledVector(B, sa * r);
      pos.push(v.x, v.y, v.z);
      uvs.push(j / radialSegs, t * 2.5);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'town_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -24, maxX: 24, minZ: -2.6, maxZ: 2.8 };
  const fgEdgeZ = walkBounds.maxZ + 0.7; // 3.50（紧贴南侧石砌护岸外缘）

  // 辅助材质（全部交由 tracker 管理，严禁把 worldTex 共享贴图塞进 tracker.tex）
  // 仅水下石砌墩台与平砌石堤护墙（quayPlinthMat）保留 ashlar 砌石质感；拱框、帽饰、托架与白瓷线脚统一用无砖缝 plaster/marble 微颗粒
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const plasterNormal = (worldTex && worldTex.normals && worldTex.normals.plaster) || null;
  const plasterBump = (worldTex && worldTex.bumps && worldTex.bumps.plaster) || null;
  const plasterRough = (worldTex && worldTex.roughness && worldTex.roughness.plaster) || null;
  const marbleNormal = (worldTex && worldTex.normals && worldTex.normals.marble) || null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;

  function makeStoneSurface(kind = 'plaster', ns = 0.34, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const out = {};
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (bMap) {
      out.bumpMap = bMap;
      out.bumpScale = bumpScale;
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  function refineArch(arch, { kind = 'plaster', glassTheme = null } = {}) {
    if (!arch) return arch;
    if (arch.stoneMat) {
      const sm = arch.stoneMat;
      const isMarble = kind === 'marble';
      const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
      const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
      const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
      if (nMap) {
        sm.normalMap = nMap;
        sm.normalScale = new THREE.Vector2(isMarble ? 0.26 : 0.32, isMarble ? 0.26 : 0.32);
        sm.bumpMap = null;
        sm.bumpScale = 0;
      } else {
        sm.normalMap = null;
        sm.bumpMap = bMap || null;
        sm.bumpScale = 0.016;
      }
      sm.roughnessMap = rMap || null;
      sm.roughness = isMarble ? 0.64 : 0.74;
      sm.needsUpdate = true;
    }
    if (glassTheme && arch.glassMat && worldTex && typeof worldTex.stainedGlass === 'function') {
      const gTex = worldTex.stainedGlass(glassTheme);
      if (gTex) {
        const gm = arch.glassMat;
        const ud = gTex.userData || {};
        gm.map = gTex;
        gm.emissiveMap = ud.emissiveMap || gTex;
        if (ud.normalMap) {
          gm.normalMap = ud.normalMap;
          gm.normalScale = new THREE.Vector2(0.55, 0.55);
        }
        if (ud.roughnessMap) gm.roughnessMap = ud.roughnessMap;
        gm.needsUpdate = true;
      }
    }
    return arch;
  }

  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble() : null;
  const carvedMarbleTex = carvedMarbleRaw && carvedMarbleRaw.isTexture ? carvedMarbleRaw : (carvedMarbleRaw && carvedMarbleRaw.map) || null;
  const darkStoneTex = worldTex && typeof worldTex.stoneWall === 'function' ? worldTex.stoneWall('dark') : null;

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8eff8,
    map: carvedMarbleTex,
    ...makeStoneSurface('marble', 0.30, 0.016),
    roughness: 0.64,
    metalness: 0.06,
  }));

  const quayPlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8f9db3,
    map: darkStoneTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(quayPlinthMat, {
      waterY: -0.52,
      above: 0.44,
      below: 0.28,
      darken: 0.50,
      wetRoughness: 0.16,
      mossColor: 0x22403a,
      mossStrength: 0.22,
      noiseAmp: 0.065,
      noiseFreq: 0.72,
      cacheTag: 'town_near_quay',
    });
  }

  // 柔和锻铁深蓝灰（摆脱死黑监狱铁栏压迫感）
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3548,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.82,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x453124,
    bumpMap: bumpWood,
    bumpScale: 0.022,
    roughness: 0.86,
    metalness: 0.03,
  }));

  // 动画集合与可逆掩隐清单（彻底摒弃无球法线/无消隐平片 PlaneGeometry 叶卡！）
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const maskedPlanterBlobs = [];
  const softRacemeEntries = [];

  /** 构建柔和立体拱弯紫藤花穗（统一经由 H.createLayeredFoliageCluster 球法线+掠角消隐渲染，零平面纸片！） */
  function createSoftWisteriaRacemeCluster({ width = 0.78, length = 0.56, count = 3, seed = 1 } = {}) {
    const rg = new THREE.Group();
    if (typeof H.createLayeredFoliageCluster !== 'function') return rg;
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width,
      height: length,
      depth: 0.16,
      layers: Math.max(3, Math.min(5, count)),
      swayAmp: 0.042,
      seed,
      withShadow: false,
    });
    rg.add(vine);
    foliageAnimators.push(vine);
    return rg;
  }

  /* ==========================================================================
   * 【一】电影级前景框景（z: 3.50 ~ 7.30，供 HD-2D 移轴虚化吃景深，严禁挡中央视野）
   * ========================================================================== */

  // 1. 仅保留街区极远东西端收边拱框（x = ±24.4，绝不夹死主视野！彻底删除原 ±6.05 双重挡路断拱与悬空黑棱锥壁灯！）
  function addForegroundArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.3,
      height = 6.1,
      frameWidth = 0.36,
      depth = 0.46,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.15, z);
    wing.rotation.y = rotY;

    const arch = refineArch(H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.58,
      color: 0xdde6f3,
      accentColor: 0xe8c776,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    }), { kind: 'plaster' });
    wing.add(arch);

    const spanW = width + frameWidth * 2 + 0.50;
    const pierBody = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.96, depth + 0.48)),
      quayPlinthMat
    );
    pierBody.position.set(0, -0.46, 0);
    pierBody.receiveShadow = true;

    const pierCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.14, 0.14, depth + 0.60)),
      porcelainMat
    );
    pierCap.position.set(0, 0.04, 0);
    pierCap.receiveShadow = true;
    wing.add(pierBody, pierCap);

    group.add(wing);
    return wing;
  }

  // 仅在街区极远东西两端保留景深收边翼（主广场 ±6.05 挡路断拱已彻底清除，完整展现左侧月堇铺与右侧白石拱桥！）
  addForegroundArchWing(-24.4, fgEdgeZ + 2.05, 0.54, { width: 2.3, height: 6.1, frameWidth: 0.36, depth: 0.46 });
  addForegroundArchWing(24.4, fgEdgeZ + 2.05, -0.54, { width: 2.3, height: 6.1, frameWidth: 0.36, depth: 0.46 });

  // 2. 轻盈低矮南岸欧式水岸护栏（总高 0.56m 舒展通透，两端延伸至距八角石墩中心 0.08m 实心铆入石墩内部 ~2cm + 铸铁法兰壁座，彻底消除悬空断接缝！）
  const railBays = [
    [-21.92, -18.08],
    [-17.92, -14.08],
    [-13.92, -9.68],
    [-9.52, -5.28],
    [-5.12, -1.68],
    [1.88, 5.32],
    [5.48, 10.52],
    [10.68, 14.72],
    [14.88, 19.12],
    [19.28, 22.72],
  ];

  const barTransforms = [];
  const picketTransforms = [];
  const finialTransforms = [];
  const scrollTransforms = [];
  const rosetteTransforms = [];
  const flangeTransforms = [];
  const flangeTrimTransforms = [];

  const railZ = fgEdgeZ - 0.08; // 3.42，与修长八角白石墩中心线 100% 精准对齐
  for (let b = 0; b < railBays.length; b++) {
    const [x0, x1] = railBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 纤细顶栏与底栏两道水平线脚（两端各实心插入石墩内 ~2cm，零断缝）
    barTransforms.push({ x: mid, y: 0.54, z: railZ, sx: len, sy: 0.032, sz: 0.044 });
    barTransforms.push({ x: mid, y: 0.14, z: railZ, sx: len, sy: 0.030, sz: 0.042 });

    // 上下横杆端头铸铁法兰壁座（紧贴八角石墩侧面，形成扎实铆接锚固节点）
    flangeTransforms.push({ x: x0 + 0.022, y: 0.54, z: railZ, sx: 1.0, sy: 1.0, sz: 1.0 });
    flangeTransforms.push({ x: x1 - 0.022, y: 0.54, z: railZ, sx: 1.0, sy: 1.0, sz: 1.0 });
    flangeTransforms.push({ x: x0 + 0.046, y: 0.14, z: railZ, sx: 1.05, sy: 1.05, sz: 1.05 });
    flangeTransforms.push({ x: x1 - 0.046, y: 0.14, z: railZ, sx: 1.05, sy: 1.05, sz: 1.05 });
    flangeTrimTransforms.push({ x: x0 + 0.038, y: 0.54, z: railZ });
    flangeTrimTransforms.push({ x: x1 - 0.038, y: 0.54, z: railZ });
    flangeTrimTransforms.push({ x: x0 + 0.062, y: 0.14, z: railZ });
    flangeTrimTransforms.push({ x: x1 - 0.062, y: 0.14, z: railZ });

    const pickets = Math.max(4, Math.round(len / 0.62));
    const step = (len - 0.44) / Math.max(1, pickets - 1);
    for (let i = 0; i < pickets; i++) {
      const px = x0 + 0.22 + i * step;
      picketTransforms.push({ x: px, y: 0.34, z: railZ });
      finialTransforms.push({ x: px, y: 0.595, z: railZ });

      // 疏朗典雅的卷草圆环与小鎏金菱花
      if (i < pickets - 1) {
        const cx = px + step * 0.5;
        scrollTransforms.push({ x: cx, y: 0.35, z: railZ, sc: 0.92 });
        if (i % 2 === 0) {
          rosetteTransforms.push({ x: cx, y: 0.35, z: railZ + 0.01 });
        }
      }
    }
  }

  // 中央垂弧铁链两端亦配铸铁法兰壁座，牢固铆接于 -1.6 / +1.8 八角石墩
  flangeTransforms.push({ x: -1.50, y: 0.48, z: railZ, sx: 0.92, sy: 0.92, sz: 0.92 });
  flangeTransforms.push({ x: 1.70, y: 0.48, z: railZ, sx: 0.92, sy: 0.92, sz: 0.92 });
  flangeTrimTransforms.push({ x: -1.485, y: 0.48, z: railZ });
  flangeTrimTransforms.push({ x: 1.685, y: 0.48, z: railZ });

  const tmpObj = new THREE.Object3D();

  function buildInstanced(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), ironMat, barTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.CylinderGeometry(0.036, 0.044, 0.032, 8), ironMat, flangeTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.z = Math.PI * 0.5;
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.TorusGeometry(0.026, 0.007, 6, 12), goldMat, flangeTrimTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.y = Math.PI * 0.5;
  });
  buildInstanced(new THREE.CylinderGeometry(0.010, 0.011, 0.42, 6), ironMat, picketTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.ConeGeometry(0.022, 0.075, 5), goldMat, finialTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.TorusGeometry(0.095, 0.011, 6, 14), ironMat, scrollTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.setScalar(it.sc);
  });
  buildInstanced(new THREE.OctahedronGeometry(0.032, 0), goldMat, rosetteTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 中央广场正前方（x: -1.6 ~ +1.8）优雅垂弧装饰铁链 + 鎏金中央纹章牌（通透迎景，彻底零监狱压迫感！）
  const swagPts = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const x = -1.52 + u * 3.24;
    const sag = Math.sin(u * Math.PI) * 0.18;
    swagPts.push(new THREE.Vector3(x, 0.48 - sag, railZ));
  }
  const swagChain = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(swagPts), 22, 0.014, 6, false)),
    ironMat
  );
  const swagMedallion = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.058, 0)), goldMat);
  swagMedallion.scale.set(1.1, 1.35, 0.45);
  swagMedallion.position.set(0.10, 0.28, railZ);
  group.add(swagChain, swagMedallion);

  // 3. 左右最上角自然弯曲渐细探枝 + 3D 球法线体积叶簇（彻底拆除原无消隐 PlaneGeometry 平片探枝，全面升级为 H.createLayeredFoliageCluster 并收敛尺寸！）
  function addOverhangingBoughCorner({
    rootX,
    rootY,
    rootZ,
    dirSign,
    canopyStyleA,
    canopyStyleB,
    withSoftWisteria = false,
    seedBase,
    reach = 2.35,
    spanA = 1.72,
    spanB = 1.34,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 优雅 S 形由粗渐细弯曲主枝与分杈小枝
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.48, 0.22),
      new THREE.Vector3(dirSign * reach * 0.34, 0.08, 0.06),
      new THREE.Vector3(dirSign * reach * 0.68, 0.20, -0.12),
      new THREE.Vector3(dirSign * reach, -0.14, -0.26),
    ]);
    const mainBranch = new THREE.Mesh(
      createTaperedBranchGeo(THREE, tracker, mainCurve, 0.064, 0.014, 16, 7),
      darkBarkMat
    );
    pivot.add(mainBranch);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.30, 0.09, 0.05),
      new THREE.Vector3(dirSign * reach * 0.58, -0.28, -0.22),
      new THREE.Vector3(dirSign * reach * 0.84, -0.44, -0.36),
    ]);
    const subBranch = new THREE.Mesh(
      createTaperedBranchGeo(THREE, tracker, subCurve, 0.038, 0.010, 12, 6),
      darkBarkMat
    );
    pivot.add(subBranch);

    // 统一使用双层 3D 体积核心 + 球法线 + 掠角消隐凸面叶壳（H.createLayeredFoliageCluster）
    function addVolumetricCanopyCluster(style, cx, cy, cz, span, seed) {
      if (typeof H.createLayeredFoliageCluster !== 'function') return;
      const volCluster = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style,
        width: span,
        height: span * 0.64,
        depth: span * 0.58,
        layers: 7,
        swayAmp: 0.045,
        seed,
        withShadow: false,
      });
      volCluster.position.set(cx, cy, cz);
      pivot.add(volCluster);
      foliageAnimators.push(volCluster);
    }

    addVolumetricCanopyCluster(canopyStyleA, dirSign * reach * 0.78, -0.05, -0.18, spanA, seedBase + 1);
    addVolumetricCanopyCluster(canopyStyleB, dirSign * reach * 0.48, -0.18, -0.26, spanB, seedBase + 2);

    // 仅在远东蓝枫侧克制点缀 3D 拱弯淡紫紫藤花穗
    if (withSoftWisteria) {
      const raceme = createSoftWisteriaRacemeCluster({
        width: 0.86,
        length: 0.72,
        count: 3,
        seed: seedBase + 5,
      });
      raceme.position.set(dirSign * reach * 0.70, -0.16, -0.24);
      pivot.add(raceme);
    }

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.73, dirSign });
  }

  // 主画面极左上/极右上前缘高处轻盈红枫/金桦垂枝前景框景（适配 FOV 35.5° 近景镜头，于左右顶角占画幅 ~6%–10%，绝不露断根、绝不挡主角与教堂主体！）
  const birchBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e9ef,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.78,
    metalness: 0.02,
  }));

  addOverhangingBoughCorner({
    rootX: -5.55,
    rootY: 4.92,
    rootZ: fgEdgeZ + 2.70, // z = 6.20（树根位于画幅外 sx≈-528，零断根；叶簇轻盈探入左上顶角）
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'birchGold',
    withSoftWisteria: false,
    seedBase: 101,
    reach: 3.00,
    spanA: 1.48,
    spanB: 1.24,
  });
  const rightBirchBoughAnchor = boughSwayers.length;
  addOverhangingBoughCorner({
    rootX: 5.55,
    rootY: 4.95,
    rootZ: fgEdgeZ + 2.70, // z = 6.20（树根位于画幅外 sx≈+2449，零断根；金桦/红枫叶簇轻盈探入右上顶角）
    dirSign: -1,
    canopyStyleA: 'birchGold',
    canopyStyleB: 'mapleRed',
    withSoftWisteria: false,
    seedBase: 201,
    reach: 3.00,
    spanA: 1.46,
    spanB: 1.22,
  });
  if (boughSwayers[rightBirchBoughAnchor] && boughSwayers[rightBirchBoughAnchor].pivot) {
    boughSwayers[rightBirchBoughAnchor].pivot.traverse((ch) => {
      if (ch && ch.isMesh && ch.material === darkBarkMat) {
        ch.material = birchBarkMat;
      }
    });
  }

  // 街区远西与远东漫游角落探枝（抬升越过远端前景石拱翼顶部，彻底零穿石！）
  addOverhangingBoughCorner({
    rootX: -25.8,
    rootY: 7.08,
    rootZ: fgEdgeZ + 2.85,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'birchGreen',
    withSoftWisteria: false,
    seedBase: 301,
    reach: 2.20,
    spanA: 1.62,
    spanB: 1.26,
  });
  addOverhangingBoughCorner({
    rootX: 25.8,
    rootY: 7.08,
    rootZ: fgEdgeZ + 2.85,
    dirSign: -1,
    canopyStyleA: 'iceViolet',
    canopyStyleB: 'birchGreen',
    withSoftWisteria: true,
    seedBase: 401,
    reach: 2.20,
    spanA: 1.62,
    spanB: 1.32,
  });

  /* ==========================================================================
   * 【二】中景滨水建筑与湿石路面精修（6 处雨天专属有机镜面水洼 + 哥特拱窗 + 纹章旗 + 阴影 + 斜射体积光束 + 微尘）
   * ========================================================================== */

  // 1. 滨水石堤与主广场 6 处有机镜面水洼（仅在雨天 rain > 0.03 显露，呈现 干石哑光 -> 暗色湿边 -> 镜面水洼 + 透视椭圆雨滴涟漪；晴天严格隐藏！）
  const puddleConfigs = [
    { x: -4.15,  z: -1.35, rx: 1.16, rz: 0.62, col: 0x10203a, baseOp: 0.56, seed: 11 },
    { x:  3.95,  z:  0.58, rx: 1.12, rz: 0.60, col: 0x10203a, baseOp: 0.56, seed: 23 },
    { x: -1.95,  z:  0.15, rx: 1.18, rz: 0.58, col: 0x0f1f38, baseOp: 0.58, seed: 29 },
    { x:  1.95,  z:  1.28, rx: 1.14, rz: 0.56, col: 0x0f1f38, baseOp: 0.56, seed: 31 },
    { x: -13.15, z:  1.18, rx: 1.20, rz: 0.64, col: 0x10203a, baseOp: 0.54, seed: 37 },
    { x:  10.55, z: -0.92, rx: 1.16, rz: 0.62, col: 0x10203a, baseOp: 0.54, seed: 51 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.024, // 略高于路面与 wetOverlay，零 Z-fighting
    });
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      col: pc.col,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. 西段商铺与民居斜角哥特石拱门窗框（已彻底删去礼拜堂门洞/彩窗、钟表塔、白石拱桥与东段钟楼的双层重复叠拱，100% 根除 Z-fighting！）
  const facadeArches = [
    // (d) 西段《月堇甜点魔导铺》正门尖拱石框 + 二层中窗拱框（springY 精准避开矩形门过梁与窗顶檐，零重叠零穿模）
    {
      x: -12.25, y: 0.08, z: -4.52, ry: 0,
      opts: { width: 1.34, height: 2.94, frameWidth: 0.16, depth: 0.24, springRatio: 0.78, tracery: false, pillarBases: true, color: 0xe8dfd0, accentColor: 0xe6c36c },
    },
    {
      x: -14.60, y: 4.00, z: -4.34, ry: 0,
      opts: { width: 1.24, height: 1.84, frameWidth: 0.14, depth: 0.20, springRatio: 0.72, tracery: false, pillarBases: false, color: 0xe8dfd0, accentColor: 0xe6c36c },
    },
    // (e) 西段书屋花艺阁底层双拱窗框（避让一层窗顶檐与二层腰梁）
    {
      x: -22.75, y: 1.00, z: -5.54, ry: 0,
      opts: { width: 1.12, height: 1.72, frameWidth: 0.14, depth: 0.20, springRatio: 0.74, tracery: false, pillarBases: false, color: 0xe5ddd0, accentColor: 0xe6c36c },
    },
    {
      x: -20.05, y: 1.00, z: -5.54, ry: 0,
      opts: { width: 1.12, height: 1.72, frameWidth: 0.14, depth: 0.20, springRatio: 0.74, tracery: false, pillarBases: false, color: 0xe5ddd0, accentColor: 0xe6c36c },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = refineArch(H.createExtrudedGothicArch(tracker, fa.opts), {
      kind: 'plaster',
      glassTheme: fa.opts.stainedGlass ? (fa.opts.glassTheme || 'cobalt') : null,
    });
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 东段白石拱桥与西段深木拱桥水下桥墩台（同步微调桥位，零穿树岛零穿喷泉亭！）
  const bridgeAbutments = [
    { x:  6.35, z: -4.22, ry: -0.14, mat: quayPlinthMat },
    { x: 12.15, z: -5.04, ry: -0.14, mat: quayPlinthMat },
    { x: -12.02, z: -4.28, ry: 0.15, mat: quayPlinthMat },
    { x: -6.10, z: -5.18, ry: 0.15, mat: quayPlinthMat },
  ];
  const abutGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.78, 2.24));
  const abutCapGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.12, 2.36));
  for (let i = 0; i < bridgeAbutments.length; i++) {
    const ba = bridgeAbutments[i];
    const ag = new THREE.Group();
    ag.position.set(ba.x, -0.64, ba.z);
    ag.rotation.y = ba.ry;
    const body = new THREE.Mesh(abutGeo, ba.mat);
    const cap = new THREE.Mesh(abutCapGeo, porcelainMat);
    cap.position.y = 0.42;
    ag.add(body, cap);
    group.add(ag);
  }

  /* ==========================================================================
   * 【二B】R6–R10 建筑解积木精雕：
   *   1. 4 座白色八角花盆低模绿球可逆掩隐 + 手绘多层花丛与垂藤精装替换
   *   2. 礼拜堂/商铺屋檐哥特垂饰托架、桥头石垛精雕帽饰、窗台花槽垂藤
   *   3. 东/西拱桥桥头石阶、运河亲水石阶码头修边与水线湿痕苔带
   * ========================================================================== */

  // 1. 4 座白色八角花盆同步新坐标（town.js 已全面升级为 3D H.createFloweringShrub，彻底移除盆壁浮贴绿苔/垂藤贴纸，保留干净雪瓷石盆壁！）
  const planterCoords = [
    { x: -20.20, z: -1.96 },
    { x: -9.45,  z: -1.82 },
    { x:  9.35,  z: -1.74 },
    { x: 19.55,  z: -1.78 },
  ];

  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const obj = ch[i];
      if (!obj || !obj.isMesh || !obj.geometry || !obj.position) continue;
      const gType = obj.geometry.type;
      if (gType !== 'IcosahedronGeometry' && gType !== 'SphereGeometry' && gType !== 'DodecahedronGeometry') continue;
      if (Math.abs(obj.position.z - (-1.94)) > 0.25) continue;
      if (obj.position.y < 0.45 || obj.position.y > 1.15) continue;
      let hitPlanter = false;
      for (let p = 0; p < planterCoords.length; p++) {
        if (Math.abs(obj.position.x - planterCoords[p].x) < 0.25) {
          hitPlanter = true;
          break;
        }
      }
      if (hitPlanter) {
        maskedPlanterBlobs.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  // 2. 礼拜堂屋檐哥特垂饰托架（剔除中央玫瑰窗区垂饰保留完整呼吸边，金珠上提至 y=10.77 与白石锥尖实体衔接零悬空）
  const corbelXs = [-6.0, -5.2, -4.4, 4.4, 5.2, 6.0];
  const corbelBlockTransforms = [];
  const corbelDropTransforms = [];
  const corbelBeadTransforms = [];
  for (let i = 0; i < corbelXs.length; i++) {
    const cx = corbelXs[i];
    corbelBlockTransforms.push({ x: cx, y: 11.24, z: -6.62, sx: 0.26, sy: 0.34, sz: 0.42 });
    corbelDropTransforms.push({ x: cx, y: 10.94, z: -6.58, sc: 1.0 });
    corbelBeadTransforms.push({ x: cx, y: 10.77, z: -6.58, sc: 1.0 });
  }
  // 礼拜堂 4 根扶壁中上部水平线脚冠饰
  [-6.8, -3.2, 3.2, 6.8].forEach((fx, fi) => {
    const w = (fi === 0 || fi === 3) ? 1.38 : 0.94;
    const d = (fi === 0 || fi === 3) ? 1.56 : 1.12;
    corbelBlockTransforms.push({ x: fx, y: 5.95, z: -6.75, sx: w, sy: 0.22, sz: d });
    corbelBlockTransforms.push({ x: fx, y: 9.85, z: -6.75, sx: w, sy: 0.22, sz: d });
  });
  // 北岸《月堇甜点铺》檐下雕花木托架（强化半木构檐角层次）
  const shopEaveCorbels = [];
  for (let i = 0; i < 7; i++) {
    shopEaveCorbels.push({ x: -17.6 + i * 1.0, y: 6.26, z: -4.26, sx: 0.16, sy: 0.42, sz: 0.36 });
  }
  buildInstanced(new THREE.BoxGeometry(1, 1, 1), porcelainMat, corbelBlockTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.ConeGeometry(0.11, 0.34, 4), porcelainMat, corbelDropTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(Math.PI, Math.PI * 0.25, 0);
    o.scale.setScalar(it.sc);
  });
  buildInstanced(new THREE.OctahedronGeometry(0.068, 0), goldMat, corbelBeadTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.setScalar(it.sc);
  });
  buildInstanced(new THREE.BoxGeometry(1, 1, 1), darkBarkMat, shopEaveCorbels, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.x = 0.36;
    o.scale.set(it.sx, it.sy, it.sz);
  });

  // 桥头 4 处石垛精雕雪瓷底座（双阶倒角底座顶面精确 y = 0.27，稳托 4 座桥头石灯；后角细尖顶外移至 ±0.47 留足 >= 0.10m 清晰净空！）
  const pierCapSpecs = [
    { x: -11.80, z: -2.76 },
    { x: -5.40,  z: -2.76 },
    { x: 6.40,   z: -2.76 },
    { x: 12.40,  z: -2.76 },
  ];
  const stonePierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.14, 0.82));
  const stonePierPedGeo = tracker.geo(new THREE.BoxGeometry(1.08, 0.12, 0.74));
  const stonePierGoldGeo = tracker.geo(new THREE.BoxGeometry(1.11, 0.024, 0.77));
  const stonePierCrownGeo = tracker.geo(new THREE.ConeGeometry(0.075, 0.18, 4));
  const stonePierGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  for (let i = 0; i < pierCapSpecs.length; i++) {
    const sp = pierCapSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0.08, sp.z);
    const pedBase = new THREE.Mesh(stonePierBaseGeo, quayPlinthMat);
    pedBase.position.y = 0.00;
    pedBase.receiveShadow = true;
    const ped = new THREE.Mesh(stonePierPedGeo, porcelainMat);
    ped.position.y = 0.13;
    ped.receiveShadow = true;
    const pedGold = new THREE.Mesh(stonePierGoldGeo, goldMat);
    pedGold.position.y = 0.078;
    const crownL = new THREE.Mesh(stonePierCrownGeo, porcelainMat);
    crownL.rotation.y = Math.PI * 0.25;
    crownL.position.set(-0.46, 0.27, -0.27);
    const crownR = crownL.clone();
    crownR.position.x = 0.46;
    const gemL = new THREE.Mesh(stonePierGemGeo, goldMat);
    gemL.position.set(-0.46, 0.38, -0.27);
    const gemR = gemL.clone();
    gemR.position.x = 0.46;
    pg.add(pedBase, ped, pedGold, crownL, crownR, gemL, gemR);
    group.add(pg);
  }

  // 北岸商铺二层窗台花槽垂藤（翠绿常春藤 + 克制柔和立体紫藤花穗，告别扁纸条）
  const windowVineSpecs = [
    { x: -16.65, y: 4.02, z: -4.16, w: 0.96, h: 0.52, wisteria: true,  seed: 761 },
    { x: -14.60, y: 4.02, z: -4.16, w: 1.04, h: 0.64, wisteria: false, seed: 762 },
    { x: -12.55, y: 4.02, z: -4.16, w: 0.96, h: 0.52, wisteria: true,  seed: 763 },
    { x: -22.75, y: 3.98, z: -5.36, w: 0.90, h: 0.56, wisteria: false, seed: 764 },
    { x: -20.05, y: 3.98, z: -5.36, w: 0.90, h: 0.56, wisteria: false, seed: 765 },
    { x: -10.10, y: 4.40, z: -6.58, w: 0.88, h: 0.58, wisteria: false, seed: 766 },
  ];
  for (let i = 0; i < windowVineSpecs.length; i++) {
    const wv = windowVineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: wv.w,
      height: wv.h,
      depth: 0.16,
      layers: 3,
      swayAmp: 0.048,
      seed: wv.seed,
      withShadow: false,
    });
    vine.position.set(wv.x, wv.y, wv.z);
    group.add(vine);
    foliageAnimators.push(vine);
    if (wv.wisteria) {
      const wr = createSoftWisteriaRacemeCluster({ width: wv.w * 0.78, length: 0.44, count: 3, seed: wv.seed + 19 });
      wr.position.set(wv.x, wv.y + 0.02, wv.z + 0.04);
      group.add(wr);
    }
  }

  // 3. 东/西拱桥北岸桥头收边踏步（严格贴合北岸桥口 z <= -4.85，绝不向南岸花坛路面突出纯灰白方块！）
  function buildBridgeEndSteps({ x, z, ry, width, mat, cheekMat, dirSign }) {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = ry;
    for (let s = 0; s < 2; s++) {
      const stepW = width * 0.86 + s * 0.10;
      const stepH = 0.085;
      const stepD = 0.30;
      const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stepD, stepH, stepW)), mat);
      step.position.set(dirSign * (0.18 + s * 0.26), 0.11 - s * 0.055, 0);
      step.receiveShadow = true;
      sg.add(step);
    }
    [-width * 0.44, width * 0.44].forEach((cz) => {
      const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.22, 0.18)), cheekMat);
      cheek.position.set(dirSign * 0.32, 0.10, cz);
      sg.add(cheek);
    });
    group.add(sg);
  }
  // 仅加固北岸两座桥口过渡石阶（同步新东西桥位，零穿树岛与喷泉亭！）
  buildBridgeEndSteps({ x: 12.35, z: -4.96, ry: -0.14, width: 2.55, mat: porcelainMat, cheekMat: quayPlinthMat, dirSign: 1 });
  buildBridgeEndSteps({ x: -5.98, z: -5.14, ry: 0.15,  width: 2.75, mat: darkBarkMat,  cheekMat: quayPlinthMat, dirSign: 1 });

  // 运河亲水石阶小码头修边（西侧贡多拉停泊岸 x = -15.4 & 东侧凉亭对望岸 x = 16.4，探入水下）
  [-15.4, 16.4].forEach((sx) => {
    const landing = new THREE.Group();
    landing.position.set(sx, 0, -3.14);
    for (let k = 0; k < 4; k++) {
      const st = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(2.05 - k * 0.08, 0.16, 0.34)),
        k === 0 ? porcelainMat : quayPlinthMat
      );
      st.position.set(0, -0.06 - k * 0.15, -0.14 - k * 0.26);
      st.receiveShadow = true;
      landing.add(st);
    }
    [-1.08, 1.08].forEach((cx) => {
      const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.72, 1.24)), quayPlinthMat);
      cheek.position.set(cx, -0.32, -0.52);
      const bollard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.065, 0.32, 8)), ironMat);
      bollard.position.set(cx, 0.14, -0.18);
      const bTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), goldMat);
      bTip.position.set(cx, 0.32, -0.18);
      landing.add(cheek, bollard, bTip);
    });
    group.add(landing);
  });

  // 全线石堤与北岸台地水线湿痕苔带（紧密贴合岸墙水面交界处）
  const waterlineTex = createWaterlineMossTex(THREE, tracker);
  const waterlineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: waterlineTex,
    color: waterlineTex ? 0xffffff : 0x1a2c3c,
    transparent: true,
    opacity: waterlineTex ? 0.88 : 0.42,
    roughness: 0.22,
    metalness: 0.04,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const waterlineSpecs = [
    { x: 0,     y: -0.34, z: 3.57,  w: 54.0, h: 0.48, ry: 0 },
    { x: 0,     y: -0.34, z: -3.17, w: 54.0, h: 0.48, ry: Math.PI },
    { x: -18.8, y: -0.34, z: -5.66, w: 16.5, h: 0.48, ry: 0 },
    { x: -0.1,  y: -0.34, z: -5.66, w: 17.0, h: 0.48, ry: 0 },
    { x: 11.3,  y: -0.34, z: -9.14, w: 5.2,  h: 0.48, ry: 0 },
    { x: 19.9,  y: -0.34, z: -6.02, w: 13.4, h: 0.48, ry: 0 },
  ];
  for (let i = 0; i < waterlineSpecs.length; i++) {
    const ws = waterlineSpecs[i];
    const strip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ws.w, ws.h)), waterlineMat);
    strip.position.set(ws.x, ws.y, ws.z);
    if (ws.ry) strip.rotation.y = ws.ry;
    group.add(strip);
  }

  // （已彻底移除原 y = -0.478 固定高度 14 张运河水晕贴花及 16 道横杠贴图，运河倒影完全由清透 GLSL 水面着色器实时渲染，零水下穿模！）

  // 3. 悬垂王都城门/礼拜堂/商铺/钟楼纹章旗帜（全员接入 banner_royal_capital 并按宿主立面 Z/X 精准对齐 + 补齐实墙锚支架，零浮空、零埋墙、零切 cap1/桥墩！）
  const bannerConfigs = [
    // [0–1] 礼拜堂外侧扶壁 t2 正面（z_front = -6.065；z=-5.96 紧贴实锚，底沿 y=4.93 严高于 cap1 4.67）
    { x: -6.80, y: 7.65, z: -5.96, ry: 0, w: 0.92, h: 2.72, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: true, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    { x:  6.80, y: 7.65, z: -5.96, ry: 0, w: 0.92, h: 2.72, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: true, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    // [2–3] 礼拜堂内侧扶壁 t2 正面（z_front = -6.291；z=-6.19 紧贴实锚，底沿 y=5.07 严高于 cap1 4.67，零浮空零切 cap1！）
    { x: -3.20, y: 7.45, z: -6.19, ry: 0, w: 0.62, h: 2.38, p: '#1e40af', a: '#f0cf7b', emblem: 'crest', fringe: true, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    { x:  3.20, y: 7.45, z: -6.19, ry: 0, w: 0.62, h: 2.38, p: '#1e40af', a: '#f0cf7b', emblem: 'crest', fringe: true, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    // [4–5] 北境官道城门外侧副拱外墩南立面（x=±4.50, z_front=-3.19；z=-2.95 严避拱券 -3.03，双铁臂深锚入墙体 -3.25，彻底消除穿切桥墩！）
    { x: -4.50, y: 3.88, z: -2.95, ry: 0, w: 0.48, h: 1.36, p: '#1658eb', a: '#e8c776', emblem: 'fleur', fringe: true, bracketD: 0.30, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    { x:  4.50, y: 3.88, z: -2.95, ry: 0, w: 0.48, h: 1.36, p: '#1658eb', a: '#e8c776', emblem: 'fleur', fringe: true, bracketD: 0.30, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    // [6–8] 西段商铺与钟表小塔楼二层实墙（微提避开窗台垂藤，双铁臂实锚墙面，零穿藤！）
    { x: -17.85, y: 6.02, z: -4.28, ry: 0, w: 0.46, h: 1.64, p: '#3730a3', a: '#f3d17c', emblem: 'fleur', fringe: true, bracketD: 0.20 },
    { x: -18.78, y: 5.84, z: -5.32, ry: 0, w: 0.50, h: 1.56, p: '#b7802e', a: '#fef3c7', emblem: 'crest', fringe: false, bracketD: 0.20 },
    { x:  -8.64, y: 6.30, z: -6.62, ry: 0, w: 0.56, h: 2.02, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false, bracketD: 0.20 },
    // [9–10] 东段钟楼双侧转角扶壁正面（同步钟楼移位 x=12.25, z=-15.85, scale=0.68 精准贴墙实锚！）
    { x: 10.86, y: 6.12, z: -14.22, ry: 0, w: 0.44, h: 1.64, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    { x: 13.64, y: 6.12, z: -14.22, ry: 0, w: 0.44, h: 1.64, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    let b;
    if (bc.useHeraldicMesh && typeof H.createHeraldicBannerMesh === 'function') {
      b = H.createHeraldicBannerMesh(tracker, {
        textureKey: bc.artKey,
        width: bc.w,
        height: bc.h,
        hemStyle: 'swallowtail',
        pleats: 2,
        foldDepth: 0.032,
        withRod: true,
        withFringe: bc.fringe !== false,
        withBrackets: false,
        anchor: 'top',
      });
    } else {
      b = H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width: bc.w,
        height: bc.h,
        primaryColor: bc.p,
        accentColor: bc.a,
        emblem: bc.emblem,
        swallowtail: true,
        fringe: bc.fringe,
        withRod: true,
        anchor: 'top',
      });
    }
    // 统一补齐双锻铁墙锚支架（自横杆 y=+0.032 向 -Z 延伸 bracketD 扎实锚入宿主石墙，零悬空零脱墙！）
    const bLen = bc.bracketD || 0.20;
    const armGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.040, bLen));
    const plateGeo = tracker.geo(new THREE.BoxGeometry(0.082, 0.11, 0.024));
    for (const side of [-1, 1]) {
      const bx = side * (bc.w * 0.42);
      const arm = new THREE.Mesh(armGeo, ironMat);
      arm.position.set(bx, 0.032, -bLen * 0.5);
      const plate = new THREE.Mesh(plateGeo, ironMat);
      plate.position.set(bx, 0.032, -bLen + 0.012);
      b.add(arm, plate);
    }
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.85 });
  }

  // 东段石桥东西两端独立锻铁旗杆 + 厚重三阶雕花落地石础与卷草铁撑（R9：西旗杆移至开阔独立石墩位 (10.50, -2.16)，与雪瓷花盆 7.45、东桥头宫灯 12.40、白石拱桥及所有路灯均保持清晰净空零穿模！）
  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.048, 3.65, 8));
  const polePlinthBotGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.18, 0.54));
  const polePlinthMidGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 8));
  const polePlinthCapGeo = tracker.geo(new THREE.CylinderGeometry(0.25, 0.22, 0.08, 8));
  const poleSocketGeo = tracker.geo(new THREE.CylinderGeometry(0.075, 0.12, 0.22, 8));
  const poleTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const poleScrollGeo = tracker.geo(new THREE.TorusGeometry(0.095, 0.014, 6, 12, Math.PI * 0.85));
  [
    { x: 10.50, z: -2.16, p: '#c28b34', a: '#fff3c4', emblem: 'fleur', name: 'town_east_bridge_flagpole_west' },
    { x: 18.30, z: -2.62, p: '#1658eb', a: '#e8c776', emblem: 'crystal', name: 'town_east_bridge_flagpole_east' },
  ].forEach((bp, idx) => {
    const pg = new THREE.Group();
    pg.name = bp.name;
    pg.position.set(bp.x, 0, bp.z);

    // 三阶雕花落地石础（方石底脚 + 八角雪瓷柱础 + 倒角压顶 + 锻铁抱箍与四向卷草支脚）
    const pBot = new THREE.Mesh(polePlinthBotGeo, quayPlinthMat);
    pBot.position.y = 0.09;
    pBot.receiveShadow = true;
    const pMid = new THREE.Mesh(polePlinthMidGeo, porcelainMat);
    pMid.position.y = 0.31;
    pMid.rotation.y = Math.PI / 8;
    pMid.castShadow = true;
    const pCap = new THREE.Mesh(polePlinthCapGeo, porcelainMat);
    pCap.position.y = 0.48;
    pCap.rotation.y = Math.PI / 8;
    const pGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.015, 6, 8)), goldMat);
    pGoldRing.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    pGoldRing.position.y = 0.46;
    const pSocket = new THREE.Mesh(poleSocketGeo, ironMat);
    pSocket.position.y = 0.62;
    for (let s = 0; s < 4; s++) {
      const sc = new THREE.Mesh(poleScrollGeo, ironMat);
      const sa = (s / 4) * Math.PI * 2 + Math.PI * 0.25;
      sc.position.set(Math.cos(sa) * 0.11, 0.62, Math.sin(sa) * 0.11);
      sc.rotation.y = -sa;
      pg.add(sc);
    }

    const pole = new THREE.Mesh(poleGeo, ironMat);
    pole.position.y = 2.38;
    pole.castShadow = true;
    const tip = new THREE.Mesh(poleTipGeo, goldMat);
    tip.position.y = 4.26;
    pg.add(pBot, pMid, pCap, pGoldRing, pSocket, pole, tip);

    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.66,
      height: 1.85,
      primaryColor: bp.p,
      accentColor: bp.a,
      emblem: bp.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(0, 3.92, 0.12);
    pg.add(b);
    group.add(pg);
    bannerAnimators.push({ banner: b, phase: 11.4 + idx * 1.3 });
  });

  // 4. 墙角、扶壁、桥墩、路灯、长椅、花坛与茶歇桌椅接触阴影贴花（H.createContactShadowDecal）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0e1729,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 北岸建筑台地墙角阴影（台地顶面 y = 0.08，贴花抬至 0.092）
  const northBankY = 0.092;
  [-6.8, -3.2, 3.2, 6.8].forEach((fx) => addShadow(fx, northBankY, -6.75, 2.25, 2.15, 0.44, 'rect'));
  addShadow(0, northBankY, -6.22, 6.4, 2.2, 0.38, 'rect'); // 礼拜堂石阶
  addShadow(-14.6, northBankY, -4.52, 7.5, 1.55, 0.40, 'rect'); // 月堇甜点铺墙脚
  addShadow(-21.4, northBankY, -5.56, 5.8, 1.45, 0.38, 'rect'); // 西侧书屋墙脚
  addShadow(-10.1, northBankY, -6.82, 4.0, 1.35, 0.38, 'rect'); // 钟表小塔楼墙脚
  addShadow(10.15, northBankY, -9.45, 4.8, 1.45, 0.40, 'rect'); // 东岸滨水半木联排屋墙脚（同步 x=10.15）
  addShadow(16.15, northBankY, -7.75, 5.6, 2.7, 0.32, 'oval'); // 绿顶喷泉凉亭北岸台地侧阴影
  addShadow(12.25, northBankY, -14.15, 4.2, 1.55, 0.44, 'rect'); // 钟楼塔基墙脚（同步 x=12.25, z=-15.85）

  // 主街道石堤接触阴影（路面 y = 0.0，贴花设在 0.011）
  const deckY = 0.011;
  // 北境石拱门廊双墩
  addShadow(-1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  addShadow(1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  // 5 处桥头欧洲哥特石柱宫灯（与 town.js 精准坐标 100% 同步）
  [[-11.80, -2.76], [-5.40, -2.76], [6.40, -2.76], [12.40, -2.76], [22.65, -2.05]].forEach(([lx, lz]) => {
    addShadow(lx, deckY, lz, 1.12, 1.12, 0.40, 'oval');
  });
  // 4 座错落欧式铁艺扶手公园长椅（与 town.js 同步）
  [[-2.75, 2.12], [19.75, 2.04], [-18.65, 2.02], [15.65, 2.04]].forEach(([bx, bz]) => {
    addShadow(bx, deckY, bz, 2.30, 1.12, 0.40, 'rect');
  });
  // 4 座石雕花坛 + 2 座主镜头滨水白桦树池接触阴影（与 town.js 同步）
  [[-9.45, -1.82], [9.35, -1.74], [19.55, -1.78], [-20.20, -1.96]].forEach(([fx, fz]) => addShadow(fx, deckY, fz, 1.48, 1.48, 0.40, 'oval'));
  [[-6.85, -2.35], [7.45, -2.30]].forEach(([bx, bz]) => addShadow(bx, deckY, bz, 1.62, 1.56, 0.44, 'oval'));
  // 9 盏铸铁双头路灯底座（与 town.js lampSpecs 100% 同步）
  [
    [-22.20, -2.52], [-16.65, 2.72], [-13.65, -2.28], [-4.60, 2.72],
    [5.75, 2.70], [13.65, 2.72], [16.40, -2.56], [17.65, 2.72], [21.05, -2.60],
  ].forEach(([lx, lz]) => addShadow(lx, deckY, lz, 1.04, 1.04, 0.36, 'oval'));
  // 西侧露天茶歇圆桌与橡木桶群（同步 cafeGroup 新位置 -15.95, -1.92）
  addShadow(-15.95, deckY, -1.92, 2.35, 1.55, 0.38, 'oval');
  addShadow(-18.15, deckY, -1.98, 1.65, 1.16, 0.36, 'oval');

  // 东段桥头 2 根独立锻铁旗杆落地石础阴影（与新东旗杆 18.30, -2.62 同步）
  addShadow(10.50, deckY, -2.16, 0.96, 0.96, 0.44, 'rect');
  addShadow(18.30, deckY, -2.62, 0.96, 0.96, 0.44, 'rect');
  // 南岸 12 根修长欧式八角石墩脚部（无缝衔接西段护栏）
  [-22, -18, -14, -9.6, -5.2, -1.6, 1.8, 5.4, 10.6, 14.8, 19.2, 22.8].forEach((bx) => {
    addShadow(bx, deckY, 3.42, 0.62, 0.60, 0.36, 'oval');
  });
  // 北岸商铺门阶角、书屋墙阶角、礼拜堂石阶端角
  addShadow(-12.25, northBankY, -4.46, 1.65, 0.92, 0.40, 'rect');
  addShadow(-22.75, northBankY, -5.52, 1.38, 0.78, 0.36, 'rect');
  addShadow(-20.05, northBankY, -5.52, 1.38, 0.78, 0.36, 'rect');
  addShadow(-2.95,  northBankY, -6.22, 1.45, 1.85, 0.40, 'rect');
  addShadow(2.95,   northBankY, -6.22, 1.45, 1.85, 0.40, 'rect');
  // 北岸实体台地与涉水树岛乔木脚部接触阴影（与 town.js 精校树位 100% 同步）
  [
    [-5.15, -5.25], [5.05, -5.30], [9.65, -7.65],
    [-27.25, -7.15], [-26.50, -14.40], [-20.80, -14.60], [-15.40, -14.35], [-10.25, -15.10],
    [-5.20, -15.55], [5.35, -15.65], [16.20, -17.60], [25.35, -6.70], [26.50, -12.60],
  ].forEach(([tx, tz]) => {
    addShadow(tx, northBankY, tz, 1.45, 1.35, 0.36, 'oval');
  });

  /* ==========================================================================
   * 【二C】角色双靴专属椭圆深色接触阴影（主角希尔维亚 + 红金裙少女等全部城镇 NPC）& 渐变拖尾雨丝
   * 严格绘制于罗盘地砖 (renderOrder=0) 与湿石反光 (renderOrder=1) 之上、靴底之下：
   *   y = groundY + 0.016, depthWrite: false, renderOrder = 8, #121522, opacity: 0.56 双靴核 + 柔和外圈
   * ========================================================================== */

  const GROUND_Y = 0.0;
  const BOOT_SHADOW_Y = GROUND_Y + 0.016;
  const BOOT_SHADOW_HEX = 0x121522;
  const bootCoreOvalTex = createSoftShadowOvalTex(THREE, tracker, 1.0, 0.62);
  const aoTexInner = createSoftShadowOvalTex(THREE, tracker, 0.90, 0.44);
  const aoTexOuter = createSoftShadowOvalTex(THREE, tracker, 0.68, 0.26);
  const wetReflTex = createPlayerWetReflTex(THREE, tracker);

  // 1. 主角（希尔维亚）双靴正下方独立左右椭圆深色接触影（#121522, opacity=0.56, y=0.016, renderOrder=8）+ 柔和外圈
  const playerGroundGroup = new THREE.Group();
  playerGroundGroup.name = 'town_player_grounding';
  playerGroundGroup.position.set(0, 0, 0.8);

  const playerBootAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootCoreOvalTex,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
  }));
  const playerInnerAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexInner,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -6,
  }));
  const playerOuterAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexOuter,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  }));
  const playerWetReflMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: wetReflTex,
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const pPlaneGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  pPlaneGeo.rotateX(-Math.PI * 0.5);

  const playerBootLeft = new THREE.Mesh(pPlaneGeo, playerBootAoMat);
  playerBootLeft.name = 'sylvia_boot_shadow_left';
  playerBootLeft.scale.set(0.40, 1, 0.24);
  playerBootLeft.position.set(-0.16, BOOT_SHADOW_Y, 0.01);
  playerBootLeft.renderOrder = 8;

  const playerBootRight = new THREE.Mesh(pPlaneGeo, playerBootAoMat);
  playerBootRight.name = 'sylvia_boot_shadow_right';
  playerBootRight.scale.set(0.40, 1, 0.24);
  playerBootRight.position.set(0.16, BOOT_SHADOW_Y, -0.01);
  playerBootRight.renderOrder = 8;

  const playerInnerAo = new THREE.Mesh(pPlaneGeo, playerInnerAoMat);
  playerInnerAo.name = 'sylvia_shadow_soft_inner';
  playerInnerAo.scale.set(0.96, 1, 0.46);
  playerInnerAo.position.set(0, BOOT_SHADOW_Y - 0.0004, 0);
  playerInnerAo.renderOrder = 7;

  const playerOuterAo = new THREE.Mesh(pPlaneGeo, playerOuterAoMat);
  playerOuterAo.name = 'sylvia_shadow_soft_outer';
  playerOuterAo.scale.set(1.66, 1, 0.84);
  playerOuterAo.position.set(-0.20, BOOT_SHADOW_Y - 0.0008, -0.09);
  playerOuterAo.renderOrder = 6;

  const playerWetRefl = new THREE.Mesh(pPlaneGeo, playerWetReflMat);
  playerWetRefl.scale.set(0.86, 1, 1.28);
  playerWetRefl.position.set(0, 0.015, 0.52);
  playerWetRefl.renderOrder = 3;

  playerGroundGroup.add(playerWetRefl, playerOuterAo, playerInnerAo, playerBootLeft, playerBootRight);
  group.add(playerGroundGroup);

  // 1B. 全部城镇 NPC（红金裙少女贝阿特丽丝 @ x=-11.2, z=0.8 等）双靴专属椭圆深色接触阴影 + 柔和外圈（R9 微增 ~18% 浓度与希尔维亚齐平）
  const npcBootShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootCoreOvalTex,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
  }));
  const npcMidAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexInner,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.40,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -6,
  }));
  const npcCastShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexOuter,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  }));

  const npcList = (built && Array.isArray(built.npcs) && built.npcs.length > 0)
    ? built.npcs
    : [{ spriteId: 'beatrice', x: -10.30, z: 0.8 }];
  const npcGroundEntries = [];
  for (let ni = 0; ni < npcList.length; ni++) {
    const nd = npcList[ni];
    if (!nd || typeof nd.x !== 'number' || typeof nd.z !== 'number') continue;
    const ng = new THREE.Group();
    const sid = nd.spriteId || ('npc_' + ni);
    ng.name = sid === 'beatrice' ? 'town_npc_beatrice_grounding' : ('town_npc_' + sid + '_grounding');
    ng.position.set(nd.x, 0, nd.z);

    const bootL = new THREE.Mesh(pPlaneGeo, npcBootShadowMat);
    bootL.name = sid + '_boot_shadow_left';
    bootL.scale.set(0.42, 1, 0.25);
    bootL.position.set(-0.17, BOOT_SHADOW_Y, 0.02);
    bootL.renderOrder = 8;

    const bootR = new THREE.Mesh(pPlaneGeo, npcBootShadowMat);
    bootR.name = sid + '_boot_shadow_right';
    bootR.scale.set(0.42, 1, 0.25);
    bootR.position.set(0.18, BOOT_SHADOW_Y, -0.01);
    bootR.renderOrder = 8;

    const midAo = new THREE.Mesh(pPlaneGeo, npcMidAoMat);
    midAo.name = sid + '_shadow_soft_inner';
    midAo.scale.set(0.94, 1, 0.44);
    midAo.position.set(0, BOOT_SHADOW_Y - 0.0004, 0);
    midAo.renderOrder = 7;

    const castSh = new THREE.Mesh(pPlaneGeo, npcCastShadowMat);
    castSh.name = sid + '_shadow_soft_outer';
    castSh.scale.set(1.64, 1, 0.82);
    castSh.position.set(-0.22, BOOT_SHADOW_Y - 0.0008, -0.11);
    castSh.renderOrder = 6;

    ng.add(castSh, midAo, bootL, bootR);
    group.add(ng);
    npcGroundEntries.push({ group: ng, castSh });
  }

  // 2. 自定义 GLSL 半透明渐变拖尾雨丝（取代生硬死白 LineSegments 直线雨丝，dispose 100% 还原大气层原状）
  const isSoftRenderer = !!(ctx && ctx.isSoftware);
  const ribbonRainCount = isSoftRenderer ? 110 : 280;
  const rainRibbonGeo = tracker.geo(new THREE.PlaneGeometry(0.022, 1.0));
  const rainRibbonMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xcce6ff) },
      uOpacity: { value: 0.32 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // 横向柔边羽化 + 纵向由上至下柔和拖尾渐变（顶部淡散 0 -> 中段薄雾 -> 底部晶亮雨滴头 -> 尖端柔收）
        float edgeX = 1.0 - smoothstep(0.18, 0.50, abs(vUv.x - 0.5));
        float tailGrad = pow(1.0 - vUv.y, 1.65) * smoothstep(0.0, 0.14, vUv.y);
        float dropHead = exp(-pow((vUv.y - 0.10) * 11.0, 2.0)) * 0.55;
        float a = clamp((tailGrad * 0.72 + dropHead) * edgeX * uOpacity, 0.0, 0.65);
        if (a < 0.004) discard;
        vec3 col = mix(uColor, vec3(0.95, 0.98, 1.0), dropHead * 0.65);
        gl_FragColor = vec4(col, a);
      }
    `,
  }));
  const rainRibbonInst = new THREE.InstancedMesh(rainRibbonGeo, rainRibbonMat, ribbonRainCount);
  rainRibbonInst.frustumCulled = false;
  rainRibbonInst.renderOrder = 9;
  const rainRibbonData = [];
  let rSeed = 77319;
  const rRng = () => { rSeed = (rSeed * 1664525 + 1013904223) >>> 0; return rSeed / 4294967296; };
  for (let i = 0; i < ribbonRainCount; i++) {
    const tier = i / ribbonRainCount;
    const zMin = tier < 0.25 ? 4.5 : (tier < 0.72 ? -4.2 : -13.5);
    const zSpan = tier < 0.25 ? 5.8 : (tier < 0.72 ? 8.6 : 9.5);
    rainRibbonData.push({
      x: (rRng() - 0.42) * 44,
      y: rRng() * 16.5,
      z: zMin + rRng() * zSpan,
      zMin,
      zSpan,
      speed: (tier < 0.25 ? 16.5 : 13.5) + rRng() * 6.5,
      len: (tier < 0.25 ? 1.15 : 0.90) + rRng() * 0.48,
      widthSc: (tier < 0.25 ? 0.85 : 1.0) * (0.75 + rRng() * 0.45),
    });
  }
  const initRainDummy = new THREE.Object3D();
  for (let i = 0; i < ribbonRainCount; i++) {
    const rd = rainRibbonData[i];
    initRainDummy.position.set(rd.x, rd.y, rd.z);
    initRainDummy.rotation.set(0, 0, -0.32);
    initRainDummy.scale.set(rd.widthSc, rd.len, 1);
    initRainDummy.updateMatrix();
    rainRibbonInst.setMatrixAt(i, initRainDummy.matrix);
  }
  rainRibbonInst.instanceMatrix.needsUpdate = true;
  group.add(rainRibbonInst);

  // 可逆挂载大气层粒子精修钩子（隐藏生硬白色 LineSegments、缩小空中飘落红叶告别卡通红海星，dispose 100% 复原）
  const weatherHook = {
    bound: false,
    rainLines: null,
    prevRainVisible: true,
    leafInst: null,
    leafScaleApplied: 1.0,
    prevLeafOpacity: 0.9,
    nearFlyby: null,
    nearScaleApplied: 1.0,
  };
  function bindWeatherRefinement() {
    if (weatherHook.bound) return;
    const rootScene = built && built.group && built.group.parent;
    if (!rootScene || !Array.isArray(rootScene.children)) return;
    const wp = rootScene.children.find((ch) => ch && ch.name === 'weatherParticles');
    if (!wp || !Array.isArray(wp.children)) return;
    weatherHook.bound = true;
    for (let i = 0; i < wp.children.length; i++) {
      const ch = wp.children[i];
      if (!ch) continue;
      if (ch.isLineSegments && !weatherHook.rainLines) {
        weatherHook.rainLines = ch;
        weatherHook.prevRainVisible = ch.visible;
      } else if (ch.name === 'nearFlybyLeaves' && ch.isInstancedMesh) {
        weatherHook.nearFlyby = ch;
        if (ch.geometry && typeof ch.geometry.scale === 'function') {
          ch.geometry.scale(0.42, 0.42, 1);
          weatherHook.nearScaleApplied = 0.42;
        }
      } else if (ch.isInstancedMesh && !weatherHook.leafInst) {
        weatherHook.leafInst = ch;
        if (ch.geometry && typeof ch.geometry.scale === 'function') {
          ch.geometry.scale(0.54, 0.54, 1);
          weatherHook.leafScaleApplied = 0.54;
        }
        if (ch.material && typeof ch.material.opacity === 'number') {
          weatherHook.prevLeafOpacity = ch.material.opacity;
          ch.material.opacity = Math.min(ch.material.opacity, 0.76);
        }
      }
    }
  }
  bindWeatherRefinement();

  // 5. 斜射水岸与彩窗光柱的柔光微尘（H.createSunbeamDustMotes）
  const dustConfigs = [
    // 中央广场与运河水面斜射柔光微尘
    {
      x: 0, y: 3.55, z: -2.15, rz: -0.20,
      opts: { count: 92, width: 9.2, height: 6.0, depth: 5.0, colors: [0xffe9a8, 0xfff8e6, 0x7dd3fc, 0xbae6fd], size: 22, opacity: 0.72, speed: 0.32, seed: 601 },
    },
    // 礼拜堂左右哥特彩窗丁达尔斜光微尘
    {
      x: -4.8, y: 4.15, z: -4.65, rz: -0.26,
      opts: { count: 48, width: 3.4, height: 5.2, depth: 3.2, colors: [0x93c5fd, 0xffe9a8, 0xe0f2fe], size: 20, opacity: 0.68, speed: 0.28, seed: 602 },
    },
    {
      x: 4.8, y: 4.15, z: -4.65, rz: 0.26,
      opts: { count: 48, width: 3.4, height: 5.2, depth: 3.2, colors: [0x93c5fd, 0xffe9a8, 0xe0f2fe], size: 20, opacity: 0.68, speed: 0.28, seed: 603 },
    },
    // 西段甜点魔导铺与木桥水岸暖光微尘
    {
      x: -13.8, y: 2.95, z: -2.35, rz: -0.18,
      opts: { count: 64, width: 7.4, height: 4.8, depth: 4.2, colors: [0xffe4b5, 0xe9d5ff, 0xfde68a, 0xbae6fd], size: 20, opacity: 0.66, speed: 0.30, seed: 604 },
    },
    // 东段白石拱桥与绿顶喷泉凉亭水雾光尘
    {
      x: 13.2, y: 3.25, z: -3.15, rz: -0.16,
      opts: { count: 72, width: 8.0, height: 5.4, depth: 4.6, colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0x93c5fd], size: 21, opacity: 0.70, speed: 0.34, seed: 605 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push({
      motes: dm,
      baseOpacity: dc.opts.opacity,
      isWindowShaft: i === 1 || i === 2,
    });
  }

  // 6. 左上方晚霞方向斜射 3 缕暖杏金黄昏丁达尔体积光束（rz > 0 自左上向右下斜穿 x∈[-6,+5], y∈[1.5,6.5]，opacity 0.13–0.18 高斯羽化零硬边）
  const duskGodRays = [];
  if (typeof H.createVolumetricShaft === 'function') {
    const raySpecs = [
      { x: -3.6, y: 4.10, z: -1.8, rz: 0.44, rx: 0.10, topR: 0.92, botR: 2.55, height: 9.6, color: 0xffc982, baseOp: 0.165, phase: 0.0 },
      { x: -0.7, y: 4.30, z: -2.4, rz: 0.42, rx: 0.10, topR: 1.05, botR: 2.85, height: 10.0, color: 0xffd292, baseOp: 0.175, phase: 1.8 },
      { x:  2.2, y: 4.45, z: -3.0, rz: 0.40, rx: 0.10, topR: 0.95, botR: 2.65, height: 9.8, color: 0xffdba0, baseOp: 0.148, phase: 3.5 },
    ];
    for (let i = 0; i < raySpecs.length; i++) {
      const rs = raySpecs[i];
      const sh = H.createVolumetricShaft(tracker, {
        topR: rs.topR,
        botR: rs.botR,
        height: rs.height,
        color: rs.color,
        opacity: rs.baseOp,
        fixedColor: true,
        readabilityBoost: 1.12,
        streakIntensity: 0.92,
      });
      const mesh = (sh && sh.mesh) ? sh.mesh : (sh && sh.isObject3D ? sh : null);
      if (mesh) {
        mesh.position.set(rs.x, rs.y, rs.z);
        mesh.rotation.set(rs.rx, 0, rs.rz);
        group.add(mesh);
        duskGodRays.push({ shaft: sh, mesh, color: rs.color, baseOp: rs.baseOp, phase: rs.phase });
      }
    }
  }

  /* ==========================================================================
   * 【三】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */

  let prevPlayerX = null;
  let prevPlayerZ = null;
  const rainDummy = new THREE.Object3D();
  const cRainDay = new THREE.Color(0xcce6ff);
  const cRainDusk = new THREE.Color(0xdcc8e2);
  const cRainNight = new THREE.Color(0x9bc4f8);
  const cRainTmp = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 柔和立体紫藤花穗与探枝随风轻摆
    const racemeAmp = 0.032 + wind * 0.055;
    for (let i = 0; i < softRacemeEntries.length; i++) {
      const sr = softRacemeEntries[i];
      sr.node.rotation.z = Math.sin(elapsed * sr.speed + sr.phase) * racemeAmp;
      sr.node.rotation.x = Math.cos(elapsed * sr.speed * 0.72 + sr.phase) * racemeAmp * 0.5;
    }

    // 2. 前景手绘叶簇与花藤微风摆动（调用 helper 原生 sway / update）
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.026;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.15 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.85 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 悬垂皇家蓝/暖金纹章旗帜随风拂动
    const bannerStrength = 0.45 + wind * 1.5;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处有机积水镜面 & 主角脚底双层接触阴影/湿面微倒影实时跟随
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.8;
    const playerMoved = prevPlayerX !== null && prevPlayerZ !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    playerGroundGroup.position.set(px, 0, pz);
    const wetGain = 0.08 + rain * 0.12 + dusk * 0.04 + night * 0.04;
    playerBootAoMat.opacity = THREE.MathUtils.clamp(0.56 - night * 0.02, 0.54, 0.56);
    playerInnerAoMat.opacity = THREE.MathUtils.clamp(0.34 - night * 0.04, 0.26, 0.36);
    playerOuterAoMat.opacity = THREE.MathUtils.clamp(0.24 * (1 - rain * 0.18 - night * 0.24), 0.14, 0.26);
    playerWetReflMat.opacity = THREE.MathUtils.clamp(wetGain * (0.94 + 0.06 * Math.sin(elapsed * 2.8)), 0.06, 0.20);
    playerOuterAo.position.set(-0.20 * (1 - night * 0.65), BOOT_SHADOW_Y - 0.0008, -0.09 * (1 - night * 0.5));
    const strideShift = playerMoved ? Math.sin(elapsed * 10.5) * 0.032 : 0;
    playerBootLeft.position.set(-0.16, BOOT_SHADOW_Y, 0.01 + strideShift);
    playerBootRight.position.set(0.16, BOOT_SHADOW_Y, -0.01 - strideShift);
    npcBootShadowMat.opacity = THREE.MathUtils.clamp(0.66 - night * 0.02, 0.64, 0.66);
    npcMidAoMat.opacity = THREE.MathUtils.clamp(0.40 - night * 0.04, 0.32, 0.42);
    npcCastShadowMat.opacity = THREE.MathUtils.clamp(0.28 * (1 - rain * 0.16 - night * 0.24), 0.18, 0.30);
    for (let ni = 0; ni < npcGroundEntries.length; ni++) {
      npcGroundEntries[ni].castSh.position.set(-0.22 * (1 - night * 0.60), BOOT_SHADOW_Y - 0.0008, -0.11 * (1 - night * 0.45));
    }

    const hasRainPuddles = rain > 0.03;
    const puddleFade = THREE.MathUtils.clamp((rain - 0.03) / 0.25, 0, 1);
    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = hasRainPuddles;
      if (!hasRainPuddles) continue;
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        const rainBoost = (0.76 + rain * 0.36 + dusk * 0.10 + lightning * 0.14) * puddleFade;
        pe.puddle.material.opacity = Math.min(0.66, pe.baseOp * rainBoost);
        pe.puddle.material.color.setHex(pe.col);
        pe.puddle.material.roughness = THREE.MathUtils.lerp(0.05, 0.018, rain);
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 4B. 运河水线潮湿光泽更新（严格落于 0.12–0.22 潮润区间，已移除穿模水晕贴花，零 GC、零 PointLight）
    waterlineMat.roughness = THREE.MathUtils.lerp(0.22, 0.12, rain);

    // 4C. 半透明渐变拖尾雨丝更新 + 柔和控制大气层飘叶（替换死白直线雨丝、告别卡通红海星）
    bindWeatherRefinement();
    if (weatherHook.rainLines) {
      weatherHook.rainLines.visible = false;
    }
    if (weatherHook.nearFlyby && weatherHook.nearFlyby.material && weatherHook.nearFlyby.material.uniforms && weatherHook.nearFlyby.material.uniforms.uOpacity) {
      weatherHook.nearFlyby.material.uniforms.uOpacity.value *= 0.42;
    }
    rainRibbonInst.visible = rain > 0.02;
    if (rainRibbonInst.visible) {
      cRainTmp.copy(cRainDay);
      if (dusk > 0.01) cRainTmp.lerp(cRainDusk, Math.min(1, dusk) * 0.62);
      if (night > 0.01) cRainTmp.lerp(cRainNight, Math.min(1, night) * 0.68);
      rainRibbonMat.uniforms.uColor.value.copy(cRainTmp);
      rainRibbonMat.uniforms.uOpacity.value = THREE.MathUtils.clamp(rain * 0.36 + lightning * 0.12, 0.06, 0.44);

      const camCenterX = typeof safeEnv.cameraX === 'number' ? safeEnv.cameraX : px;
      const slantRad = (14 + Math.min(1, wind) * 10) * (Math.PI / 180);
      const tanS = Math.tan(slantRad);
      const lenScale = 0.82 + rain * 0.45;
      for (let i = 0; i < ribbonRainCount; i++) {
        const rd = rainRibbonData[i];
        const dy = rd.speed * safeDt;
        rd.y -= dy;
        rd.x -= dy * tanS;
        if (rd.y < -0.4 || rd.x < camCenterX - 24 || rd.x > camCenterX + 26) {
          rd.x = camCenterX + ((i * 0.6180339 + elapsed * 0.13) % 1 - 0.45) * 44;
          rd.y = 14.8 + (i % 7) * 0.65;
          rd.z = rd.zMin + ((i * 0.381966) % 1) * rd.zSpan;
        }
        rainDummy.position.set(rd.x, rd.y, rd.z);
        rainDummy.rotation.set(0, 0, -slantRad);
        rainDummy.scale.set(rd.widthSc, rd.len * lenScale, 1);
        rainDummy.updateMatrix();
        rainRibbonInst.setMatrixAt(i, rainDummy.matrix);
      }
      rainRibbonInst.instanceMatrix.needsUpdate = true;
    }

    // 5. 斜射柔光微尘粒子漂浮与雨天/黄昏精细层次联动
    const rainDamp = 1.0 - rain * 0.56;
    const duskLift = 1.0 + dusk * 0.28;
    for (let i = 0; i < dustAnimators.length; i++) {
      const da = dustAnimators[i];
      da.motes.update(dt, elapsed, safeEnv);
      if (da.motes.material && da.motes.material.uniforms && da.motes.material.uniforms.uOpacity) {
        const baseOp = da.motes.material.uniforms.uOpacity.value;
        const winKeep = da.isWindowShaft ? Math.max(0.58, rainDamp) : rainDamp;
        da.motes.material.uniforms.uOpacity.value = Math.min(
          0.95,
          baseOp * winKeep * duskLift + lightning * 0.14
        );
      }
    }

    // 6. 哥特石拱彩窗控曝联动（dusk 严格控制于 0.48~0.68 绝不过曝死白）
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      const arch = gothicArchAnimators[i];
      arch.update(elapsed, safeEnv);
      if (arch.glassMat) {
        arch.glassMat.emissiveIntensity = THREE.MathUtils.clamp(
          0.48 + (safeEnv.sunFactor || 0) * 0.06 + dusk * 0.08 + night * 0.12 + lightning * 0.12,
          0.48,
          0.70 + lightning * 0.14
        );
      }
    }

    // 7. 左上方晚霞斜射丁达尔体积光束更新（黄昏/昼间稳驻 opacity 0.13–0.18 柔和呼吸，高斯羽化零硬边）
    const dayDuskFactor = 1.0 - night * 0.70;
    const raySunWeight = THREE.MathUtils.clamp((0.86 + dusk * 0.24) * dayDuskFactor, 0.0, 1.12);
    const minRayOp = 0.13 * dayDuskFactor;
    for (let i = 0; i < duskGodRays.length; i++) {
      const gr = duskGodRays[i];
      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.55 + gr.phase);
      const op = THREE.MathUtils.clamp(gr.baseOp * raySunWeight * breathe, 0.0, 0.18);
      gr.mesh.visible = op > 0.015;
      if (gr.mesh.visible && gr.shaft && typeof gr.shaft.setState === 'function') {
        gr.shaft.setState(gr.color, Math.max(minRayOp, op), elapsed);
      }
    }
  }

  function dispose() {
    // 100% 复原大气层共享雨丝与落叶几何状态，确保切换其他场景零副作用
    if (weatherHook.bound) {
      try {
        if (weatherHook.rainLines) weatherHook.rainLines.visible = weatherHook.prevRainVisible;
        if (weatherHook.leafInst && weatherHook.leafScaleApplied !== 1.0) {
          const inv = 1 / weatherHook.leafScaleApplied;
          weatherHook.leafInst.geometry.scale(inv, inv, 1);
          if (weatherHook.leafInst.material) weatherHook.leafInst.material.opacity = weatherHook.prevLeafOpacity;
          weatherHook.leafScaleApplied = 1.0;
        }
        if (weatherHook.nearFlyby && weatherHook.nearScaleApplied !== 1.0) {
          const invN = 1 / weatherHook.nearScaleApplied;
          weatherHook.nearFlyby.geometry.scale(invN, invN, 1);
          weatherHook.nearScaleApplied = 1.0;
        }
      } catch (_) {}
      weatherHook.bound = false;
    }
    for (let i = 0; i < maskedPlanterBlobs.length; i++) {
      try {
        maskedPlanterBlobs[i].obj.visible = maskedPlanterBlobs[i].prevVisible;
      } catch (_) {}
    }
    maskedPlanterBlobs.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    duskGodRays.length = 0;
    softRacemeEntries.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/town/props.js
 * 利维莫尔镇 · 哥特滨水主街（Step B 试点 · 细致物品景与故事微交互层）
 *
 * 严格遵循零 import 契约，经 ctx.H / ctx.worldTex / THREE 叠加以下英雄级街道细节：
 *   1. 4 盏车床雕花铸铁街灯（H.createCarvedLanternPost，暖琥珀烛芯微光随时间呼吸闪烁）
 *   2. 街角露天点心茶摊小景（圆木茶桌 + H.createTeaServiceSet 雪瓷三层茶具 + H.createDetailedBookstack 手写菜单旧书堆 + 垂瓣花箱）
 *   3. 广场告示画廊木架（H.createOrnateFramePainting 利维莫尔港湾油画 + 维斯特利亚雪晶徽记告示板）
 *   4. 双处低矮布艺花摊与垂瓣花箱（H.createLayeredFoliageCluster flowerbed + vine）
 *   5. 街面自然散落微细节（H.createGroundScatterCluster：落瓣、湿鹅卵石边、风吹羊皮纸页、桥畔与长椅秋叶）+ 滨水微光萤点
 *   6. R6–R10 利维莫尔招牌定制道具组（LatheGeometry/ExtrudeGeometry）：
 *      - 南岸运河观景黄铜望远镜立柱（三脚雕花座 + 阶梯黄铜镜筒 + 镀膜物镜）
 *      - 街角茶摊旁水晶点心钟罩边几（焦糖布丁 + 栗子蒙布朗）与锻铁手提花篮
 *      - 东段白石桥头雕花木质路标牌（东境海崖 · 公爵府花园 · 北境官道）
 *   7. 3 处原著微服出行口吻 [E] 微交互（不与 town.js 既有 5 处交互/4 处出口/NPC 冲突，间距 >= 2.2m）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 广场画廊右侧：维斯特利亚冰晶家徽、港湾星图与枫丹风异世界花体告示 CanvasTexture（零文字，调用 H.drawFantasyScript / H.drawFantasyGlyphBlock） */
function createTownBulletinTex(THREE, tracker, H) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 羊皮纸雪瓷暖底板
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f5efe2');
  bg.addColorStop(1, '#e6dac4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 顶部皇家蓝维斯特利亚纹章抬头
  const hdr = ctx.createLinearGradient(0, 0, 384, 156);
  hdr.addColorStop(0, '#123e9e');
  hdr.addColorStop(0.55, '#1658eb');
  hdr.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = hdr;
  ctx.fillRect(14, 14, 356, 148);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 340, 132);

  // 维斯特利亚八芒冰晶纹章
  const cx = 192;
  const cy = 74;
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 40 : 24;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();

  // 抬头底部：提瓦特/枫丹风鎏金花体领地题铭
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 192, 134, 304, {
      size: 14,
      color: '#fef3c7',
      accentColor: '#e5c16b',
      align: 'center',
      seed: 1101,
      density: 0.78,
      withFlourish: true,
    });
  }

  // 中上部：精致星霜港湾航海图与灯塔小画（零文字）
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 172, 320, 108);
  const chartGrad = ctx.createLinearGradient(32, 172, 32, 280);
  chartGrad.addColorStop(0, '#dbeafe');
  chartGrad.addColorStop(0.58, '#eff6ff');
  chartGrad.addColorStop(1, '#bfdbfe');
  ctx.fillStyle = chartGrad;
  ctx.fillRect(34, 174, 316, 104);

  // 远山与港湾灯塔剪影
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(34, 240);
  ctx.lineTo(106, 206);
  ctx.lineTo(176, 232);
  ctx.lineTo(248, 212);
  ctx.lineTo(350, 236);
  ctx.lineTo(350, 278);
  ctx.lineTo(34, 278);
  ctx.closePath();
  ctx.fill();

  // 港湾蓝色水波
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(34, 242, 316, 36);
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
  ctx.lineWidth = 1.4;
  for (let row = 0; row < 3; row++) {
    const wy = 250 + row * 10;
    ctx.beginPath();
    ctx.moveTo(46, wy);
    ctx.bezierCurveTo(118, wy - 4, 196, wy + 4, 338, wy);
    ctx.stroke();
  }

  // 右侧海岸灯塔与星芒
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(274, 198, 14, 44);
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.moveTo(270, 198);
  ctx.lineTo(281, 184);
  ctx.lineTo(292, 198);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(281, 194, 5, 0, Math.PI * 2);
  ctx.fill();

  // 航海罗盘虚线星轨
  ctx.strokeStyle = 'rgba(202, 138, 4, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(116, 208, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 20 : 10;
    ctx.beginPath();
    ctx.moveTo(116, 208);
    ctx.lineTo(116 + Math.cos(a) * len, 208 + Math.sin(a) * len);
    ctx.stroke();
  }

  // 中下部：枫丹风异世界花体港务潮汐告示正文（菱星分割线 + 首字星辉框）
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 34, 288, 316, 72, {
      size: 11,
      lineHeight: 19,
      lines: 2,
      color: '#334155',
      titleColor: '#1e293b',
      accentColor: '#c89e4b',
      seed: 1105,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: false,
    });
  }

  // 右下角斜贴一张纯手绘橘猫素描 + 提瓦特花体小注记纸签（保留火漆图钉与彩蛋画）
  ctx.save();
  ctx.translate(216, 424);
  ctx.rotate(-0.07);
  ctx.fillStyle = '#fffdf7';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
  ctx.shadowBlur = 8;
  ctx.fillRect(-132, -56, 264, 112);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#c8b694';
  ctx.lineWidth = 2;
  ctx.strokeRect(-132, -56, 264, 112);

  // 红色火漆图钉
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(0, -44, 7, 0, Math.PI * 2);
  ctx.fill();

  // 简易橘猫小头素描
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(-78, 8, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-96, -4);
  ctx.lineTo(-92, -26);
  ctx.lineTo(-76, -10);
  ctx.moveTo(-60, -4);
  ctx.lineTo(-64, -26);
  ctx.lineTo(-80, -10);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(-85, 6, 2.5, 0, Math.PI * 2);
  ctx.arc(-71, 6, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 右侧提瓦特花体小注记与蓝火漆章（带防空回退）
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, -42, -32, 162, 82, {
      size: 9.5,
      lineHeight: 16,
      lines: 3,
      color: '#475569',
      titleColor: '#7c2d12',
      accentColor: '#c89e4b',
      seed: 1109,
      withHeader: true,
      withDivider: true,
      withWaxSeal: true,
      sealColor: '#1658eb',
    });
  } else {
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 2.2;
    for (let r = 0; r < 3; r++) {
      const ly = -16 + r * 20;
      ctx.beginPath();
      ctx.moveTo(-26, ly);
      ctx.quadraticCurveTo(22, ly - 5, 76 - r * 12, ly);
      ctx.stroke();
    }
    ctx.fillStyle = '#1658eb';
    ctx.beginPath();
    ctx.arc(98, 22, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 皇家蓝丝绒提花露天茶座遮雨伞篷径向贴图（深皇家蓝天鹅绒 + 织锦暗纹 + 香槟金滚边，零现代条纹！） */
function createCafeUmbrellaTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深皇家蓝丝绒渐变底布
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#102e7a');
  bg.addColorStop(0.55, '#1945a8');
  bg.addColorStop(0.88, '#133586');
  bg.addColorStop(1.0, '#0d2563');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 8 瓣精致伞骨金线滚边与菱格提花暗纹
  const panels = 8;
  const pw = w / panels;
  for (let i = 0; i < panels; i++) {
    const cx = (i + 0.5) * pw;
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.24)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(i * pw, 0);
    ctx.lineTo(i * pw, h - 26);
    ctx.stroke();

    // 提花星菱纹饰
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.16)';
    for (let gy = 54; gy < h - 42; gy += 56) {
      ctx.beginPath();
      ctx.moveTo(cx, gy - 14);
      ctx.lineTo(cx + 12, gy);
      ctx.lineTo(cx, gy + 14);
      ctx.lineTo(cx - 12, gy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // 伞檐香槟金双绣花边与深皇家蓝垂檐
  ctx.fillStyle = '#e5c16b';
  ctx.fillRect(0, h - 28, w, 7);
  ctx.fillStyle = '#102d73';
  ctx.fillRect(0, h - 21, w, 5);
  ctx.fillStyle = '#d4aa4c';
  ctx.fillRect(0, h - 16, w, 3);
  ctx.fillStyle = '#0e2869';
  ctx.fillRect(0, h - 13, w, 13);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 滨水桥畔与花摊间微光萤点（单 Draw Call GLSL Points，零 PointLight 零 GC） */
function createWatersideFireflies(THREE, tracker) {
  const anchors = [
    // 茶摊花箱与点心钟罩周边
    { cx: 3.35, cy: 1.05, cz: -2.15, sx: 1.8, sy: 0.75, sz: 0.85, count: 6, warm: 0.72 },
    // 南岸观景黄铜望远镜与长椅周边
    { cx: 4.85, cy: 1.15, cz: 2.45,  sx: 1.9, sy: 0.80, sz: 0.85, count: 6, warm: 0.65 },
    // 西花摊与画廊水岸边
    { cx: -5.45, cy: 1.05, cz: 2.15, sx: 2.2, sy: 0.78, sz: 0.90, count: 5, warm: 0.55 },
    // 东段白石桥路标牌与花车水岸边
    { cx: 9.65, cy: 1.18, cz: -2.10, sx: 2.4, sy: 0.85, sz: 0.95, count: 6, warm: 0.60 },
    { cx: 11.45, cy: 1.08, cz: 2.25, sx: 2.2, sy: 0.78, sz: 0.85, count: 5, warm: 0.58 },
  ];

  let total = 0;
  for (let i = 0; i < anchors.length; i++) total += anchors[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const drifts = new Float32Array(total * 3);

  let seed = 88421;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const cWarm = new THREE.Color(0xffe498);
  const cIce = new THREE.Color(0x9be2ff);
  const cTmp = new THREE.Color();

  let idx = 0;
  for (let a = 0; a < anchors.length; a++) {
    const an = anchors[a];
    for (let k = 0; k < an.count; k++) {
      positions[idx * 3] = an.cx + (rng() - 0.5) * 2.0 * an.sx;
      positions[idx * 3 + 1] = Math.max(0.35, an.cy + (rng() - 0.5) * 2.0 * an.sy);
      positions[idx * 3 + 2] = an.cz + (rng() - 0.5) * 2.0 * an.sz;

      drifts[idx * 3] = 0.14 + rng() * 0.24;
      drifts[idx * 3 + 1] = 0.12 + rng() * 0.18;
      drifts[idx * 3 + 2] = 0.10 + rng() * 0.18;

      cTmp.copy(rng() < an.warm ? cWarm : cIce);
      colors[idx * 3] = cTmp.r;
      colors[idx * 3 + 1] = cTmp.g;
      colors[idx * 3 + 2] = cTmp.b;

      sizes[idx] = 10.0 + rng() * 9.5;
      phases[idx] = rng() * Math.PI * 2;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 3));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.65 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aDrift;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        vColor = aColor;
        vec3 p = position;
        p.x += sin(uTime * 0.85 + aPhase) * aDrift.x;
        p.y += sin(uTime * 1.15 + aPhase * 1.7) * aDrift.y;
        p.z += cos(uTime * 0.72 + aPhase * 1.3) * aDrift.z;
        vPulse = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 2.1 + aPhase * 2.3), 1.6);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (11.0 / max(1.5, -mv.z)), 2.0, 22.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 7.5);
        float halo = pow(1.0 - d, 2.2) * 0.55;
        float alpha = clamp((core + halo) * vPulse * uOpacity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.52);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  return { points, material: mat };
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'town_layer_props';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共用精制材质（结合 worldTex 程序化 PBR 凹凸与粗糙度贴图）
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;

  const walnutOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4a3020,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c5335,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.70,
    metalness: 0.04,
  }));

  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble() : null;
  const carvedMarbleTex = carvedMarbleRaw && carvedMarbleRaw.isTexture ? carvedMarbleRaw : (carvedMarbleRaw && carvedMarbleRaw.map) || null;

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    map: carvedMarbleTex,
    roughness: 0.26,
    metalness: 0.05,
    clearcoat: 0.70,
    clearcoatRoughness: 0.16,
  }));

  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.44,
    metalness: 0.14,
  }));

  const slateEaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a4576,
    roughness: 0.54,
    metalness: 0.16,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f2735,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.40,
    metalness: 0.84,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2be68,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const cushionBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const rainWetMats = [walnutOakMat, honeyOakMat, slateEaveMat];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】4 盏车床雕花铸铁街灯（H.createCarvedLanternPost）
   * 仅作视觉雕花与暖琥珀烛芯微光（withLight: false 守住 town.js PointLight<=7 预算），
   * 辅以低开销湿砖暖金地面反光碟片与接触阴影，精准避开既有 9 盏路灯与 5 座石灯笼。
   * ========================================================================== */

  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const carvedLanternSpecs = [
    { x: 7.75,   z: 2.66, style: 'standing', height: 2.72, ry: 0.0, tag: 'tea' },
    { x: -11.35, z: 2.66, style: 'standing', height: 2.72, ry: 0.0, tag: 'gallery' },
    { x: 21.55,  z: 2.66, style: 'standing', height: 2.82, ry: 0.0, tag: 'east' },
    { x: -12.65, z: 2.68, style: 'standing', height: 2.82, ry: 0.0, tag: 'west' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.62, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  carvedLanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xf6c46a,
      ironColor: 0x1c2330,
      goldTrim: true,
      withLight: false,
      withShadow: true, // 内部自动放置 createContactShadowDecal 贴地去悬浮
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    // 开启灯芯 toneMapped 防 Bloom 过曝烧白，保留暗铜窗格清晰轮廓
    post.traverse((ch) => {
      if (ch && ch.isMesh && ch.material && ch.material.isMeshBasicMaterial) {
        ch.material.toneMapped = true;
        ch.material.color.setHex(0xfff1c4);
      }
    });
    group.add(post);

    // 柔和 #FFD078 雾气 Halo 精灵消除雕花灯罩硬边
    const mistHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffd078,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const mistHalo = new THREE.Sprite(mistHaloMat);
    mistHalo.position.set(0, spec.height + 0.06, 0);
    mistHalo.scale.set(2.45, 2.45, 1);
    post.add(mistHalo);

    // 地面湿石砖暖金倒影池（随烛芯微光与雨势呼吸，零额外光源开销）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffd078,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.58 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.58 : -0.28;
    pool.position.set(spec.x + ox, 0.015, spec.z + oz);
    pool.renderOrder = 3;
    group.add(pool);

    carvedLanterns.push({ post, poolMat, mistHaloMat, phase: idx * 1.45, tag: spec.tag });
  });

  /* ==========================================================================
   * 【二】街角露天点心茶摊小景（广场东北缘 x: +2.35 ~ +4.20, z: -2.68 ~ -1.75）
   * 位于主通道北侧边沿，正对中央广场；与 road 出口(0,-2.0)相距 >3.2m，零冲突。
   * ========================================================================== */

  const teaCornerGroup = new THREE.Group();
  teaCornerGroup.name = 'town_tea_corner';
  group.add(teaCornerGroup);

  // 1. 车床旋削实木小圆桌（整体前移 +0.46m 至 x=3.44, z=-1.20，配合遮阳伞与后方右拱门白石柱及右侧路灯均留出清晰净空！）
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(3.44, 0, -1.20);
  const tableProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.065, 0.24),
    new THREE.Vector2(0.088, 0.42),
    new THREE.Vector2(0.056, 0.62),
    new THREE.Vector2(0.14, 0.72),
    new THREE.Vector2(0.002, 0.74),
  ];
  const tablePedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(tableProfile, 16)), walnutOakMat);
  tablePedestal.castShadow = true;
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.52, 0.055, 24)), honeyOakMat);
  tableTop.position.y = 0.755;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.545, 0.012, 8, 28)), brassMat);
  tableBrassRim.rotation.x = Math.PI * 0.5;
  tableBrassRim.position.y = 0.768;
  // 底座三岔雕花铸铁脚撑
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.045, 0.06)), forgedIronMat);
    foot.position.set(Math.cos(a) * 0.17, 0.024, Math.sin(a) * 0.17);
    foot.rotation.y = -a;
    teaTableGroup.add(foot);
  }
  teaTableGroup.add(
    tablePedestal,
    tableTop,
    tableBrassRim,
    H.createContactShadowDecal(tracker, { w: 1.52, d: 1.52, opacity: 0.44 })
  );
  teaCornerGroup.add(teaTableGroup);

  // 2. 雪瓷茶具与三层点心架（三杯配置呼应三姐妹微服出行！）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.96,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(3.44, 0.785, -1.20);
  teaService.rotation.y = 0.24;
  teaCornerGroup.add(teaService);

  // 2B. 优雅皇家蓝白条纹遮雨伞篷（稳重铸铁伞座 + 车床胡桃木伞杆 + 八面拱弧伞盖 + 波浪花边垂檐；整体向广场前侧 +Z 平移 +0.48m 至 x=3.50, z=-1.30，后缘彻底远离主建筑右拱门白石柱 >= 0.60m！）
  const teaUmbrellaGroup = new THREE.Group();
  teaUmbrellaGroup.name = 'town_tea_cafe_umbrella';
  teaUmbrellaGroup.position.set(3.50, 0, -1.30);

  const uBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.23, 0.045),
    new THREE.Vector2(0.17, 0.085),
    new THREE.Vector2(0.075, 0.125),
    new THREE.Vector2(0.055, 0.26),
    new THREE.Vector2(0.002, 0.28),
  ];
  const uBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(uBaseProfile, 16)), forgedIronMat);
  uBase.castShadow = true;
  uBase.receiveShadow = true;
  const uPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 2.38, 12)), walnutOakMat);
  uPole.position.y = 1.24;
  uPole.castShadow = true;
  const uMidCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.10, 12)), brassMat);
  uMidCollar.position.y = 1.38;

  const teaUmbrellaPivot = new THREE.Group();
  teaUmbrellaPivot.position.set(0, 2.34, 0);
  teaUmbrellaPivot.rotation.x = 0.06; // 微微向广场倾展，优雅迎景挡雨

  const umbrellaTex = createCafeUmbrellaTex(THREE, tracker);
  const umbrellaCanopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: umbrellaTex,
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  // 8 面拱弧伞顶（LatheGeometry 细腻微拱轮廓，自然垂落）
  const canopyProfile = [
    new THREE.Vector2(0.005, 0.27),
    new THREE.Vector2(0.24, 0.23),
    new THREE.Vector2(0.54, 0.15),
    new THREE.Vector2(0.81, 0.04),
    new THREE.Vector2(1.02, -0.13),
    new THREE.Vector2(1.04, -0.25), // 垂直波浪遮雨垂檐
  ];
  const uCanopyGeo = tracker.geo(new THREE.LatheGeometry(canopyProfile, 16));
  const uCanopy = new THREE.Mesh(uCanopyGeo, umbrellaCanopyMat);
  uCanopy.castShadow = true;
  uCanopy.receiveShadow = true;

  // 伞顶黄铜小尖饰 + 8 根内撑木伞骨
  const uFinial = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.26),
    new THREE.Vector2(0.06, 0.27),
    new THREE.Vector2(0.026, 0.33),
    new THREE.Vector2(0.042, 0.38),
    new THREE.Vector2(0.002, 0.45),
  ], 10)), brassMat);
  const uRunner = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.08, 10)), brassMat);
  uRunner.position.y = -0.18;
  teaUmbrellaPivot.add(uCanopy, uFinial, uRunner);

  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.16, 0),
      new THREE.Vector3(Math.cos(a) * 0.52, 0.11, Math.sin(a) * 0.52),
      new THREE.Vector3(Math.cos(a) * 0.99, -0.12, Math.sin(a) * 0.99),
    ]);
    teaUmbrellaPivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 8, 0.009, 5, false)), honeyOakMat));
  }

  teaUmbrellaGroup.add(
    uBase,
    uPole,
    uMidCollar,
    teaUmbrellaPivot,
    H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.40 })
  );
  teaCornerGroup.add(teaUmbrellaGroup);

  // 3. 圆桌两侧两把锻铁曲木靠背椅（各带独立接触阴影）
  function buildBistroChair(x, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = ry;

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.44, 8));
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, forgedIronMat);
      leg.position.set(lx, 0.22, lz);
      cg.add(leg);
    });
    const seatBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.23, 0.04, 16)), walnutOakMat);
    seatBase.position.y = 0.45;
    seatBase.castShadow = true;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.22, 0.032, 16)), cushionBlueMat);
    cushion.position.y = 0.482;
    const backRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.016, 8, 18)), forgedIronMat);
    backRing.position.set(0, 0.74, -0.21);
    const backInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.01, 6, 14)), brassMat);
    backInner.position.set(0, 0.74, -0.21);
    [-0.17, 0.17].forEach((sx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.34, 6)), forgedIronMat);
      post.position.set(sx, 0.60, -0.21);
      cg.add(post);
    });
    cg.add(
      seatBase,
      cushion,
      backRing,
      backInner,
      H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.38 })
    );
    return cg;
  }
  teaCornerGroup.add(buildBistroChair(2.74, -1.08, 0.92));
  teaCornerGroup.add(buildBistroChair(4.14, -1.10, -0.90));

  // 4. 复古手写菜单/精装旧书堆（升级为带角柱木框、锻铁护角与倒角顶盖的精雕橡木陈列箱，前移至 z=-2.14 远离北岸路缘！）
  const bookCrateGroup = new THREE.Group();
  bookCrateGroup.name = 'town_tea_book_crate';
  bookCrateGroup.position.set(2.46, 0, -2.14);
  bookCrateGroup.rotation.y = 0.10;
  const cratePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.75, 0.05, 0.47)), forgedIronMat);
  cratePlinth.position.y = 0.025;
  const crateBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.39, 0.40)), walnutOakMat);
  crateBody.position.y = 0.245;
  crateBody.castShadow = true;
  crateBody.receiveShadow = true;
  const crateTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.036, 0.48)), honeyOakMat);
  crateTop.position.y = 0.452;
  const crateTopTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.016, 0.50)), brassMat);
  crateTopTrim.position.y = 0.432;
  bookCrateGroup.add(
    cratePlinth,
    crateBody,
    crateTop,
    crateTopTrim,
    H.createContactShadowDecal(tracker, { w: 0.90, d: 0.64, opacity: 0.42, shape: 'rect' })
  );
  // 四角木柱与横撑框条 + 锻铁角箍
  [[-0.34, -0.20], [0.34, -0.20], [-0.34, 0.20], [0.34, 0.20]].forEach(([cx, cz]) => {
    const cPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.40, 0.055)), honeyOakMat);
    cPost.position.set(cx, 0.245, cz);
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.032, 0.068)), brassMat);
    strap.position.set(cx, 0.12, cz);
    const strapTop = strap.clone();
    strapTop.position.y = 0.37;
    bookCrateGroup.add(cPost, strap, strapTop);
  });
  [-0.205, 0.205].forEach((fz) => {
    [0.14, 0.26, 0.36].forEach((sy) => {
      const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.022, 0.018)), honeyOakMat);
      slat.position.set(0, sy, fz);
      bookCrateGroup.add(slat);
    });
  });
  teaCornerGroup.add(bookCrateGroup);

  const menuBookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 14,
    withShadow: true,
  });
  menuBookstack.name = 'town_tea_menu_bookstack';
  menuBookstack.position.set(2.34, 0.472, -2.13);
  menuBookstack.rotation.y = 0.14;
  teaCornerGroup.add(menuBookstack);

  // 5. 街角人字手写黑板菜单立牌已按全局无字无立牌规范彻底移除（保留茶桌、三层雪瓷茶具、旧书堆与 [E] 交互）

  // 6. 茶桌后侧精雕石边长条花箱（前移至 z=-2.34 彻底脱离北岸路缘与拱门侧柱，升级阶梯底座+角壁柱+金徽线脚！）
  const teaPlanterGroup = new THREE.Group();
  teaPlanterGroup.position.set(3.54, 0, -2.34);
  const tpPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.06, 0.42)), porcelainMat);
  tpPlinth.position.y = 0.03;
  const tpBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.28, 0.34)), walnutOakMat);
  tpBox.position.y = 0.19;
  tpBox.castShadow = true;
  const tpRimSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.030, 0.39)), brassMat);
  tpRimSub.position.y = 0.33;
  const tpRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.045, 0.44)), porcelainMat);
  tpRim.position.y = 0.36;
  const tpSoil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.96, 0.05, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d2118, roughness: 0.95 }))
  );
  tpSoil.position.y = 0.34;
  teaPlanterGroup.add(
    tpPlinth,
    tpBox,
    tpRimSub,
    tpRim,
    tpSoil,
    H.createContactShadowDecal(tracker, { w: 1.28, d: 0.58, opacity: 0.40, shape: 'rect' })
  );
  [-0.49, 0.49].forEach((px) => {
    [-0.16, 0.16].forEach((pz) => {
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.28, 0.068)), porcelainMat);
      pil.position.set(px, 0.19, pz);
      teaPlanterGroup.add(pil);
    });
  });
  [-0.24, 0.24].forEach((rx) => {
    const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.16, 0.024)), honeyOakMat);
    panel.position.set(rx, 0.19, 0.175);
    const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), brassMat);
    stud.position.set(rx, 0.19, 0.192);
    teaPlanterGroup.add(panel, stud);
  });

  const teaFlowerbed = typeof H.createFloweringShrub === 'function'
    ? H.createFloweringShrub(tracker, {
        style: 'frostBloom',
        width: 1.04,
        height: 0.38,
        depth: 0.40,
        layers: 8,
        blossomCount: 16,
        blossomColors: [0x60a5fa, 0x93c5fd, 0xe0f2fe, 0xfef3c7],
        seed: 31,
        swayAmp: 0.032,
        withShadow: false,
      })
    : H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'frostBloom',
        width: 1.04,
        height: 0.38,
        depth: 0.40,
        layers: 7,
        seed: 31,
        swayAmp: 0.032,
        withShadow: false,
      });
  teaFlowerbed.position.set(0, 0.34, 0);
  teaPlanterGroup.add(teaFlowerbed);
  foliageItems.push(teaFlowerbed);
  teaCornerGroup.add(teaPlanterGroup);

  // 7. 【R6–R10 新增】街角茶摊旁水晶点心钟罩边几（同步前移至 z=-2.22 脱离北岸路缘，与花箱/右椅均留足净空）
  const clocheStandGroup = new THREE.Group();
  clocheStandGroup.name = 'town_tea_pastry_cloche';
  clocheStandGroup.position.set(4.44, 0, -2.22);

  const standPedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.17, 0.045),
    new THREE.Vector2(0.085, 0.11),
    new THREE.Vector2(0.046, 0.24),
    new THREE.Vector2(0.068, 0.36),
    new THREE.Vector2(0.042, 0.49),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0.002, 0.58),
  ];
  const standPed = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(standPedProfile, 16)), walnutOakMat);
  standPed.castShadow = true;
  const standTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.26, 0.036, 20)), honeyOakMat);
  standTop.position.y = 0.585;
  standTop.receiveShadow = true;
  const platterRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.011, 8, 24)), brassMat);
  platterRim.rotation.x = Math.PI * 0.5;
  platterRim.position.y = 0.612;
  const platterPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.21, 0.018, 20)), porcelainMat);
  platterPlate.position.y = 0.612;

  // 钟罩内焦糖布丁（左前）
  const puddingProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.068, 0.025),
    new THREE.Vector2(0.056, 0.088),
    new THREE.Vector2(0.048, 0.104),
    new THREE.Vector2(0.002, 0.106),
  ];
  const puddingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xd97706,
    emissiveIntensity: 0.16,
    roughness: 0.28,
    metalness: 0.04,
  }));
  const caramelGlazeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7c2d12,
    roughness: 0.12,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  }));
  const puddingBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(puddingProfile, 14)), puddingMat);
  puddingBody.position.set(-0.075, 0.622, 0.042);
  const puddingCaramel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.022, 14)), caramelGlazeMat);
  puddingCaramel.position.set(-0.075, 0.720, 0.042);
  const creamDollop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), porcelainMat);
  creamDollop.position.set(-0.075, 0.742, 0.042);
  const berryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.22 }));
  const berryTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 8)), berryMat);
  berryTop.position.set(-0.072, 0.760, 0.044);

  // 钟罩内栗子蒙布朗塔（右后 + 右前小颗）
  const montBlancProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.076, 0.0),
    new THREE.Vector2(0.072, 0.032),
    new THREE.Vector2(0.060, 0.075),
    new THREE.Vector2(0.042, 0.118),
    new THREE.Vector2(0.020, 0.148),
    new THREE.Vector2(0.002, 0.156),
  ];
  const chestnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa16207,
    emissive: 0x78350f,
    emissiveIntensity: 0.14,
    roughness: 0.56,
  }));
  const montBlancMain = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(montBlancProfile, 14)), chestnutMat);
  montBlancMain.position.set(0.068, 0.622, -0.028);
  const chestnutGlaze = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), caramelGlazeMat);
  chestnutGlaze.position.set(0.068, 0.784, -0.028);
  const montBlancMini = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(montBlancProfile, 12)), chestnutMat);
  montBlancMini.scale.setScalar(0.72);
  montBlancMini.position.set(0.056, 0.622, 0.088);

  // LatheGeometry 半透水晶玻璃点心钟罩 + 水晶圆钮
  const clocheProfile = [
    new THREE.Vector2(0.224, 0.0),
    new THREE.Vector2(0.224, 0.16),
    new THREE.Vector2(0.214, 0.23),
    new THREE.Vector2(0.180, 0.295),
    new THREE.Vector2(0.118, 0.342),
    new THREE.Vector2(0.042, 0.362),
    new THREE.Vector2(0.018, 0.372),
    new THREE.Vector2(0.034, 0.398),
    new THREE.Vector2(0.028, 0.422),
    new THREE.Vector2(0.002, 0.430),
  ];
  const clocheGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const clocheDome = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(clocheProfile, 24)), clocheGlassMat);
  clocheDome.position.y = 0.620;

  // 钟罩内暖金柔光微晕碟片（无 PointLight，随茶摊交互微亮）
  const clocheHaloMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd78c,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clocheHalo = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.22, 18)), clocheHaloMat);
  clocheHalo.rotation.x = -Math.PI * 0.5;
  clocheHalo.position.y = 0.624;

  clocheStandGroup.add(
    standPed,
    standTop,
    platterRim,
    platterPlate,
    puddingBody,
    puddingCaramel,
    creamDollop,
    berryTop,
    montBlancMain,
    chestnutGlaze,
    montBlancMini,
    clocheDome,
    clocheHalo,
    H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.40 })
  );
  teaCornerGroup.add(clocheStandGroup);

  // 8. 【R6–R10 新增】街角茶摊左侧锻铁手提花篮（同步随茶桌组前移至 1.92, -1.16 远离左椅与后侧书堆台面，升级 3D 立体花冠）
  const flowerBasketGroup = new THREE.Group();
  flowerBasketGroup.name = 'town_tea_flower_basket';
  flowerBasketGroup.position.set(1.92, 0, -1.16);
  flowerBasketGroup.rotation.y = 0.38;

  const basketProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.185, 0.11),
    new THREE.Vector2(0.228, 0.24),
    new THREE.Vector2(0.245, 0.28),
    new THREE.Vector2(0.218, 0.285),
    new THREE.Vector2(0.188, 0.16),
  ];
  const basketMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basketProfile, 16)), honeyOakMat);
  basketMesh.castShadow = true;
  const basketIronRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.236, 0.013, 8, 22)), forgedIronMat);
  basketIronRim.rotation.x = Math.PI * 0.5;
  basketIronRim.position.y = 0.278;
  const basketIronBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.194, 0.009, 6, 20)), brassMat);
  basketIronBand.rotation.x = Math.PI * 0.5;
  basketIronBand.position.y = 0.135;
  const basketHandle = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.242, 0.014, 8, 22, Math.PI)),
    forgedIronMat
  );
  basketHandle.position.y = 0.275;
  const basketRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.045, 0.045)), royalBlueMat);
  basketRibbon.position.set(0, 0.515, 0);

  const basketBouquetA = typeof H.createFloweringShrub === 'function'
    ? H.createFloweringShrub(tracker, {
        style: 'frostBloom',
        width: 0.48,
        height: 0.32,
        depth: 0.46,
        layers: 6,
        blossomCount: 12,
        blossomColors: [0x60a5fa, 0x93c5fd, 0xf43f5e, 0xfef3c7],
        seed: 83,
        swayAmp: 0.036,
        withShadow: false,
      })
    : H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'frostBloom',
        width: 0.48,
        height: 0.32,
        depth: 0.46,
        layers: 5,
        seed: 83,
        swayAmp: 0.036,
        withShadow: false,
      });
  basketBouquetA.position.set(0, 0.24, 0);

  flowerBasketGroup.add(
    basketMesh,
    basketIronRim,
    basketIronBand,
    basketHandle,
    basketRibbon,
    basketBouquetA,
    H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.38 })
  );
  foliageItems.push(basketBouquetA);
  teaCornerGroup.add(flowerBasketGroup);

  /* ==========================================================================
   * 【三】广场告示画廊木架（广场西北缘 x: -3.36, z: -2.06，向右平移 0.44m 并微收挑檐，
   * 与桥头白色柱灯(-5.48,-2.55)外轮廓及挑檐之间留足 >= 0.35m 清晰空气间隙，且远离北门主墩！）
   * ========================================================================== */

  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'town_plaza_gallery';
  galleryGroup.position.set(-3.36, 0, -1.68);
  galleryGroup.rotation.y = 0.10;
  group.add(galleryGroup);

  // 底层接触阴影（覆盖整个木架底座与前排花槽）
  galleryGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.58, d: 1.24, opacity: 0.46, shape: 'rect' })
  );

  // 左右雕花橡木立柱 + 阶梯雪瓷石柱础 + 精雕弧形木檐托（ExtrudeGeometry S 卷木牛腿托 + 锻铁角花撑）
  const corbelBracketShape = new THREE.Shape();
  corbelBracketShape.moveTo(0.0, 0.0);
  corbelBracketShape.lineTo(0.42, 0.0);
  corbelBracketShape.quadraticCurveTo(0.40, -0.10, 0.28, -0.14);
  corbelBracketShape.bezierCurveTo(0.20, -0.18, 0.18, -0.34, 0.12, -0.44);
  corbelBracketShape.quadraticCurveTo(0.07, -0.50, 0.0, -0.50);
  corbelBracketShape.closePath();
  const corbelBracketGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelBracketShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  corbelBracketGeo.translate(0, 0, -0.0425);
  const corbelScrollStudGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 6));

  [-1.08, 1.08].forEach((px) => {
    const plinthBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.12, 0.40)), porcelainMat);
    plinthBot.position.set(px, 0.06, 0);
    plinthBot.receiveShadow = true;
    const plinthTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.16, 0.30)), porcelainMat);
    plinthTop.position.set(px, 0.20, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.24, 0.14)), walnutOakMat);
    post.position.set(px, 1.32, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.06, 0.20)), brassMat);
    collar.position.set(px, 2.38, 0);
    // 前后成对精雕 S 卷木檐托（稳稳托起双坡小雨檐）
    const cFront = new THREE.Mesh(corbelBracketGeo, walnutOakMat);
    cFront.position.set(px, 2.40, 0.05);
    cFront.rotation.y = -Math.PI * 0.5;
    cFront.castShadow = true;
    const cBack = new THREE.Mesh(corbelBracketGeo, walnutOakMat);
    cBack.position.set(px, 2.40, -0.05);
    cBack.rotation.y = Math.PI * 0.5;
    // 檐托侧面鎏金铆钉花扣
    const stud = new THREE.Mesh(corbelScrollStudGeo, brassMat);
    stud.position.set(px, 2.24, 0.24);
    // 内侧弧形锻铁角撑连接横梁
    const dirIn = px < 0 ? 1 : -1;
    const ironBrace = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.18, 0.014, 6, 12, Math.PI * 0.5)),
      forgedIronMat
    );
    ironBrace.position.set(px + dirIn * 0.22, 2.04, 0);
    ironBrace.rotation.z = px < 0 ? Math.PI * 0.5 : 0;
    galleryGroup.add(plinthBot, plinthTop, post, collar, cFront, cBack, stud, ironBrace);
  });

  // 中间厚实木背板 + 装饰护框
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 1.38, 0.09)), walnutOakMat);
  boardBack.position.set(0, 1.48, 0);
  boardBack.castShadow = true;
  boardBack.receiveShadow = true;
  const boardLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.08, 0.22)), honeyOakMat);
  boardLedge.position.set(0, 0.77, 0.05);
  const boardTopBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.12, 0.24)), walnutOakMat);
  boardTopBeam.position.set(0, 2.26, 0);
  galleryGroup.add(boardBack, boardLedge, boardTopBeam);

  // 避雨哥特双坡小檐 + 精雕前檐波浪封檐板 + 淡金屋脊顶饰（微收挑檐宽至 2.48m，杜绝与桥头灯擦碰）
  const eaveFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.08, 0.54)), slateEaveMat);
  eaveFront.position.set(0, 2.50, 0.20);
  eaveFront.rotation.x = 0.46;
  eaveFront.castShadow = true;
  const eaveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.08, 0.50)), slateEaveMat);
  eaveBack.position.set(0, 2.50, -0.18);
  eaveBack.rotation.x = -0.46;
  const eaveFascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.09, 0.045)), honeyOakMat);
  eaveFascia.position.set(0, 2.34, 0.45);
  const eaveGoldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.024, 0.052)), brassMat);
  eaveGoldStrip.position.set(0, 2.34, 0.46);
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.07, 0.09)), brassMat);
  eaveRidge.position.set(0, 2.64, 0.01);
  const ridgeFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), brassMat);
  ridgeFinial.position.set(0, 2.78, 0.01);
  galleryGroup.add(eaveFront, eaveBack, eaveFascia, eaveGoldStrip, eaveRidge, ridgeFinial);

  // 左/主展区：显式接入高清 GPT 资产 worldTex.artTexture('painting_gallery_seascape') + 适度自发光 emissiveMap 保证黄昏下灯塔海港清晰通透！
  const harborPainting = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 0.98,
    frameWidth: 0.088,
    subject: 'seascape',
    seed: 5,
    frameColor: 0xdcb45c,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  const seascapeArtTex = worldTex && typeof worldTex.artTexture === 'function'
    ? worldTex.artTexture('painting_gallery_seascape')
    : null;
  let seascapeCanvasMat = null;
  const galleryWashMats = [];
  harborPainting.traverse((child) => {
    if (!child || !child.isMesh || !child.material) return;
    if (seascapeArtTex && child.geometry && child.geometry.type === 'PlaneGeometry' && !child.material.transparent) {
      child.material.map = seascapeArtTex;
      child.material.emissiveMap = seascapeArtTex;
      child.material.emissive = new THREE.Color(0xfff5e0);
      child.material.emissiveIntensity = 0.46;
      if (seascapeArtTex.userData && seascapeArtTex.userData.normalMap) {
        child.material.normalMap = seascapeArtTex.userData.normalMap;
        child.material.normalScale = new THREE.Vector2(0.32, 0.32);
      }
      child.material.roughness = 0.40;
      child.material.needsUpdate = true;
      seascapeCanvasMat = child.material;
    } else if (child.material.transparent && child.material.blending === THREE.AdditiveBlending) {
      child.material.opacity = 0.12;
      galleryWashMats.push(child.material);
    }
  });
  if (harborPainting.lampMat) {
    harborPainting.lampMat.color.setHex(0xfbe8c4);
    harborPainting.lampMat.emissive.setHex(0xf0bc62);
    harborPainting.lampMat.emissiveIntensity = 0.92;
  }
  harborPainting.position.set(-0.37, 1.48, 0.06);
  galleryGroup.add(harborPainting);

  // 右侧展区：维斯特利亚冰晶家徽与利维莫尔镇港务市集告示板（含柔和微光便于黄昏阅读）
  const bulletinTex = createTownBulletinTex(THREE, tracker, H);
  const bulletinFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 1.02, 0.045)), brassMat);
  bulletinFrame.position.set(0.60, 1.48, 0.065);
  const bulletinPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.67, 0.95)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: bulletinTex,
      emissiveMap: bulletinTex,
      emissive: new THREE.Color(0xfff6e4),
      emissiveIntensity: 0.22,
      roughness: 0.68,
      metalness: 0.04,
    }))
  );
  bulletinPlane.position.set(0.60, 1.48, 0.091);
  galleryGroup.add(bulletinFrame, bulletinPlane);

  // 画廊木架底前精雕石边花槽（阶梯底脚 + 角壁柱 + 嵌板金徽 + 倒角雪瓷压顶 + 3D 玫瑰花冠）
  const galPlanterPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.055, 0.42)), porcelainMat);
  galPlanterPlinth.position.set(0, 0.028, 0.23);
  const galPlanter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.34)), walnutOakMat);
  galPlanter.position.set(0, 0.175, 0.23);
  const galPlanterGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.026, 0.38)), brassMat);
  galPlanterGold.position.set(0, 0.295, 0.23);
  const galPlanterRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.045, 0.44)), porcelainMat);
  galPlanterRim.position.set(0, 0.325, 0.23);
  [-0.68, 0.0, 0.68].forEach((gx) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.25, 0.37)), porcelainMat);
    pil.position.set(gx, 0.175, 0.23);
    galleryGroup.add(pil);
  });
  [-0.34, 0.34].forEach((rx) => {
    const pan = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.14, 0.022)), honeyOakMat);
    pan.position.set(rx, 0.175, 0.405);
    const ros = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), brassMat);
    ros.position.set(rx, 0.175, 0.422);
    galleryGroup.add(pan, ros);
  });
  const galFlowers = typeof H.createFloweringShrub === 'function'
    ? H.createFloweringShrub(tracker, {
        style: 'rose',
        width: 1.42,
        height: 0.42,
        depth: 0.44,
        layers: 8,
        blossomCount: 18,
        blossomColors: [0xf43f5e, 0xfb7185, 0xfef3c7, 0xfff1f2],
        seed: 42,
        swayAmp: 0.036,
        withShadow: false,
      })
    : H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'rose',
        width: 1.42,
        height: 0.42,
        depth: 0.44,
        layers: 7,
        seed: 42,
        swayAmp: 0.036,
        withShadow: false,
      });
  galFlowers.position.set(0, 0.31, 0.24);
  const galPlanterShadow = H.createContactShadowDecal(tracker, { w: 1.80, d: 0.62, opacity: 0.34, shape: 'rect' });
  galPlanterShadow.position.set(0, 0.009, 0.24);
  galleryGroup.add(
    galPlanterPlinth,
    galPlanter,
    galPlanterGold,
    galPlanterRim,
    galFlowers,
    galPlanterShadow
  );
  foliageItems.push(galFlowers);

  /* ==========================================================================
   * 【四】王都街区 3A 中世纪店铺 ABC 区域混搭升级（彻底消灭现代条纹棚，全员 y = 0 精准接地！）
   *   - 方案 B（广场西南角）：雪瓷提花丝绒皇家华盖花艺亭 H.createRoyalVelvetPavilion @ (-6.85, 0, 2.28)
   *   - 方案 A（东段滨水区）：半木石板瓦烘焙坊铺 H.createMedievalTimberKiosk @ (10.55, 0, 2.22)
   *   - 方案 C（西段商街区）：12 辐木轮麻布篷书卷匠人推车 H.createArtisanWagonStall @ (-14.58, 0, 2.22)
   * ========================================================================== */
  function make3DFlowerMound(style, width, height, depth, seed, blossomColors, blossomCount = 16) {
    if (typeof H.createFloweringShrub === 'function') {
      return H.createFloweringShrub(tracker, {
        style,
        width,
        height,
        depth,
        layers: 7,
        blossomCount,
        blossomColors,
        seed,
        swayAmp: 0.036,
        withShadow: false,
      });
    }
    return H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style,
      width,
      height,
      depth,
      layers: 6,
      seed,
      swayAmp: 0.036,
      withShadow: false,
    });
  }

  // 方案 B：王都雪瓷提花丝绒皇家华盖花艺亭（严格 y = 0 接地，西距花桶 >= 0.50m，东距路灯 >= 0.65m，南距护栏 >= 0.34m）
  const westFlowerPavilion = H.createRoyalVelvetPavilion(tracker, {
    width: 2.50,
    depth: 1.44,
    height: 2.82,
    canopyColor: 0x1642a8,
    trimColor: 0xe4c77b,
    waresType: 'florist',
    bannerTextureKey: 'banner_royal_capital',
    scale: 0.74,
    withLight: false,
    withShadow: true,
  });
  westFlowerPavilion.name = 'town_west_royal_florist_pavilion';
  westFlowerPavilion.position.set(-7.15, 0, 1.94);
  westFlowerPavilion.rotation.y = Math.PI - 0.12;
  group.add(westFlowerPavilion);

  // 方案 A：东段滨水半木石板瓦烘焙坊铺（严格 y = 0 接地，withOven: false，西距灯柱 >= 1.2m，东距花桶与路灯 >= 0.31m，南距护栏 >= 0.25m）
  const eastBakeryKiosk = H.createMedievalTimberKiosk(tracker, {
    width: 2.50,
    depth: 1.46,
    height: 2.85,
    withOven: false,
    waresType: 'bakery',
    roofTint: 0x3b4858,
    woodTint: 0x5c3a22,
    scale: 0.74,
    withLight: false,
    withShadow: true,
  });
  eastBakeryKiosk.name = 'town_east_medieval_bakery_kiosk';
  eastBakeryKiosk.position.set(10.35, 0, 1.90);
  eastBakeryKiosk.rotation.y = Math.PI + 0.12;
  group.add(eastBakeryKiosk);

  // 方案 C：西段商街 12 辐木轮麻布篷书卷匠人手推车（严格 y = 0 接地，远离贝阿特丽丝 NPC、路灯 (-16.65) 与雕花灯柱 (-12.10)！）
  const westScrollWagon = H.createArtisanWagonStall(tracker, {
    width: 2.30,
    depth: 1.38,
    tarpColor: 0xeae0cc,
    accentColor: 0x26488a,
    waresType: 'scrolls',
    scale: 0.74,
    withLight: false,
    withShadow: true,
  });
  westScrollWagon.name = 'town_west_scroll_artisan_wagon';
  westScrollWagon.position.set(-14.25, 0, 1.98);
  westScrollWagon.rotation.y = Math.PI - 0.06;
  group.add(westScrollWagon);

  // 两座推车旁各添一只釉面雪瓷花桶（同步右花桶左让至 12.60, 2.24 紧邻水果推车并远离木路牌）
  function buildPorcelainFlowerUrn(x, z, style, seed) {
    const ug = new THREE.Group();
    ug.position.set(x, 0, z);
    const urnProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.15, 0.0),
      new THREE.Vector2(0.21, 0.18),
      new THREE.Vector2(0.19, 0.34),
      new THREE.Vector2(0.23, 0.42),
      new THREE.Vector2(0.20, 0.43),
    ];
    const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 16)), porcelainMat);
    urn.castShadow = true;
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.011, 6, 18)), royalBlueMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.24;
    const bloom = make3DFlowerMound(
      style, 0.52, 0.40, 0.52, seed,
      style === 'frostBloom' ? [0x60a5fa, 0x93c5fd, 0xe0f2fe] : [0xf43f5e, 0xfbbf24, 0xfef3c7],
      12
    );
    bloom.position.y = 0.38;
    ug.add(
      urn,
      band,
      bloom,
      H.createContactShadowDecal(tracker, { w: 0.58, d: 0.58, opacity: 0.38 })
    );
    foliageItems.push(bloom);
    return ug;
  }
  group.add(buildPorcelainFlowerUrn(-8.95, 2.15, 'frostBloom', 71));
  group.add(buildPorcelainFlowerUrn(12.28, 2.12, 'rose', 79));

  /* ==========================================================================
   * 【四B】利维莫尔招牌定制精细道具（LatheGeometry / ExtrudeGeometry）：
   *   1. 运河开阔观景位黄铜天文望远镜立柱 @ (3.75, 0, 1.98)（精收底座直径至 0.62m 贴合 1.65m 角色比例！）
   *   2. 东段白石桥头雪瓷鎏金王都里程碑纹章柱 @ (14.35, 0, -1.96)（彻底升级原光杆木柱，零文字牌匾且与路灯留足 0.89m 净空！）
   * ========================================================================== */

  // 1. 运河观景黄铜望远镜立柱（精修优雅比例 0.62m 阶梯八角雪瓷铸铁底座，目镜高 1.38m 契合 1.65m 希尔维亚！）
  const spyglassGroup = new THREE.Group();
  spyglassGroup.name = 'town_canal_spyglass_prop';
  spyglassGroup.position.set(3.75, 0, 1.98);
  group.add(spyglassGroup);

  // 精巧阶梯八角铸铁镶铜观景底座（收束至 r=0.31m 优雅轻盈比例）
  const spyBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.31, 0.0),
    new THREE.Vector2(0.30, 0.065),
    new THREE.Vector2(0.255, 0.105),
    new THREE.Vector2(0.24, 0.15),
    new THREE.Vector2(0.19, 0.185),
    new THREE.Vector2(0.002, 0.195),
  ];
  const spyCastBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(spyBaseProfile, 8)), forgedIronMat);
  spyCastBase.rotation.y = Math.PI / 8;
  spyCastBase.castShadow = true;
  spyCastBase.receiveShadow = true;
  const spyBaseBrassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.012, 8, 20)), brassMat);
  spyBaseBrassRing.rotation.x = Math.PI * 0.5;
  spyBaseBrassRing.position.y = 0.125;
  // 4 枚精致黄铜地脚螺栓锚固底座
  const boltGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.022, 0.030, 6));
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bolt = new THREE.Mesh(boltGeo, brassMat);
    bolt.position.set(Math.cos(ba) * 0.268, 0.08, Math.sin(ba) * 0.268);
    spyglassGroup.add(bolt);
  }
  spyglassGroup.add(
    spyCastBase,
    spyBaseBrassRing,
    H.createContactShadowDecal(tracker, { w: 0.86, d: 0.86, opacity: 0.44 })
  );

  // 三只加厚 ExtrudeGeometry 雕花卷曲铸铁支脚（牢固铆接于铸铁加重底座之上）
  const footShape = new THREE.Shape();
  footShape.moveTo(0.0, 0.0);
  footShape.lineTo(0.24, 0.0);
  footShape.quadraticCurveTo(0.21, 0.085, 0.13, 0.14);
  footShape.quadraticCurveTo(0.082, 0.20, 0.058, 0.32);
  footShape.lineTo(0.0, 0.32);
  footShape.closePath();
  const footGeo = tracker.geo(new THREE.ExtrudeGeometry(footShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  footGeo.translate(0, 0, -0.028);
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(footGeo, forgedIronMat);
    leg.position.y = 0.165;
    leg.rotation.y = (i / 3) * Math.PI * 2 + 0.52;
    leg.castShadow = true;
    spyglassGroup.add(leg);
  }

  // LatheGeometry 车床旋削三段式加重铸铁黄铜立柱
  const spyColumnProfile = [
    new THREE.Vector2(0.002, 0.18),
    new THREE.Vector2(0.135, 0.18),
    new THREE.Vector2(0.118, 0.28),
    new THREE.Vector2(0.078, 0.42),
    new THREE.Vector2(0.094, 0.54),
    new THREE.Vector2(0.062, 0.62),
    new THREE.Vector2(0.054, 0.96),
    new THREE.Vector2(0.082, 1.04),
    new THREE.Vector2(0.064, 1.12),
    new THREE.Vector2(0.088, 1.16),
    new THREE.Vector2(0.002, 1.17),
  ];
  const spyColumn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(spyColumnProfile, 16)), forgedIronMat);
  spyColumn.castShadow = true;
  const spyCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.015, 8, 20)), brassMat);
  spyCollar.rotation.x = Math.PI * 0.5;
  spyCollar.position.y = 0.54;
  const spyTopCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.015, 8, 20)), brassMat);
  spyTopCollar.rotation.x = Math.PI * 0.5;
  spyTopCollar.position.y = 1.15;
  spyglassGroup.add(spyColumn, spyCollar, spyTopCollar);

  // 可水平旋转的万向托叉（ExtrudeGeometry）+ 指向开阔东岸运河、白石桥与雪山风车
  const spyglassYawPivot = new THREE.Group();
  spyglassYawPivot.position.set(0, 1.18, 0);
  spyglassYawPivot.rotation.y = -0.52; // 默认朝向开阔东运河、白石桥与雪山方向
  spyglassGroup.add(spyglassYawPivot);

  const yokeShape = new THREE.Shape();
  yokeShape.moveTo(-0.085, 0.0);
  yokeShape.lineTo(0.085, 0.0);
  yokeShape.lineTo(0.095, 0.24);
  yokeShape.lineTo(0.058, 0.24);
  yokeShape.lineTo(0.052, 0.055);
  yokeShape.lineTo(-0.052, 0.055);
  yokeShape.lineTo(-0.058, 0.24);
  yokeShape.lineTo(-0.095, 0.24);
  yokeShape.closePath();
  const yokeGeo = tracker.geo(new THREE.ExtrudeGeometry(yokeShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  yokeGeo.translate(0, 0, -0.021);
  const yokeMesh = new THREE.Mesh(yokeGeo, brassMat);
  spyglassYawPivot.add(yokeMesh);

  // 投币小盒（贴柱身上部，呼应台词「投半枚铜币」）
  const coinSlotBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.14, 0.08)), brassMat);
  coinSlotBox.position.set(0.075, -0.18, 0.02);
  spyglassYawPivot.add(coinSlotBox);

  const spyglassPitchPivot = new THREE.Group();
  spyglassPitchPivot.position.set(0, 0.20, 0);
  spyglassPitchPivot.rotation.x = 0.18; // 微仰角望向远方教堂尖顶与风车
  spyglassYawPivot.add(spyglassPitchPivot);

  // LatheGeometry 阶梯式复古黄铜望远镜筒（绕 Y 轴车削后转至 -Z 为物镜前端）
  const tubeProfile = [
    new THREE.Vector2(0.002, -0.44),
    new THREE.Vector2(0.030, -0.44),
    new THREE.Vector2(0.036, -0.40),
    new THREE.Vector2(0.036, -0.26),
    new THREE.Vector2(0.052, -0.24),
    new THREE.Vector2(0.058, -0.04),
    new THREE.Vector2(0.068, 0.02),
    new THREE.Vector2(0.076, 0.34),
    new THREE.Vector2(0.088, 0.38),
    new THREE.Vector2(0.090, 0.50),
    new THREE.Vector2(0.078, 0.50),
    new THREE.Vector2(0.074, 0.44),
  ];
  const tubeGeo = tracker.geo(new THREE.LatheGeometry(tubeProfile, 20));
  tubeGeo.rotateX(-Math.PI * 0.5);
  const tubeMesh = new THREE.Mesh(tubeGeo, brassMat);
  tubeMesh.castShadow = true;

  // 镜筒黑色雕花箍环与手握皮套环
  const gripSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.061, 0.059, 0.18, 16)), walnutOakMat);
  gripSleeve.rotation.x = Math.PI * 0.5;
  gripSleeve.position.z = 0.14;

  // 侧方小型寻星镜与俯仰手轮
  const finderTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.28, 10)), brassMat);
  finderTube.rotation.x = Math.PI * 0.5;
  finderTube.position.set(0.068, 0.072, -0.06);
  const sideKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, 0.024, 12)), brassMat);
  sideKnob.rotation.z = Math.PI * 0.5;
  sideKnob.position.set(0.105, 0, 0);

  // 冰蓝镀膜物镜玻璃 + 交互时星辉微晕
  const lensMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.42,
    roughness: 0.04,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  }));
  const objLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.075, 18)), lensMat);
  objLens.position.set(0, 0, -0.455);
  objLens.rotation.y = Math.PI;
  const eyeLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.026, 14)), lensMat);
  eyeLens.position.set(0, 0, 0.442);

  const spyLensGlintMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const spyLensGlint = new THREE.Sprite(spyLensGlintMat);
  spyLensGlint.position.set(0, 0, -0.52);
  spyLensGlint.scale.set(0.46, 0.46, 1);

  spyglassPitchPivot.add(tubeMesh, gripSleeve, finderTube, sideKnob, objLens, eyeLens, spyLensGlint);

  // 2. 东段广场雪瓷鎏金王都里程碑纹章石柱 @ (14.35, 0, -1.96)（升级原剥板光杆木柱，阶梯八角石座 + 凹槽雪瓷石柱 + 四向锻铁卷草托 + 鎏金星冠，零牌匾零文字且与东路灯 16.40 留足 0.89m 净空！）
  const signpostGroup = new THREE.Group();
  signpostGroup.name = 'town_east_bridge_signpost';
  signpostGroup.position.set(14.35, 0, -1.96);
  group.add(signpostGroup);

  const spPlinthBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 8)), porcelainMat);
  spPlinthBot.position.y = 0.07;
  spPlinthBot.rotation.y = Math.PI / 8;
  spPlinthBot.receiveShadow = true;
  const spPlinthMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.24, 0.22, 8)), porcelainMat);
  spPlinthMid.position.y = 0.25;
  spPlinthMid.rotation.y = Math.PI / 8;
  const spPlinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.015, 6, 8)), brassMat);
  spPlinthGold.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
  spPlinthGold.position.y = 0.36;

  const spPoleProfile = [
    new THREE.Vector2(0.002, 0.36),
    new THREE.Vector2(0.155, 0.36),
    new THREE.Vector2(0.125, 0.48),
    new THREE.Vector2(0.108, 1.84),
    new THREE.Vector2(0.148, 1.94),
    new THREE.Vector2(0.172, 2.02),
    new THREE.Vector2(0.120, 2.08),
    new THREE.Vector2(0.072, 2.22),
    new THREE.Vector2(0.002, 2.30),
  ];
  const spPole = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(spPoleProfile, 12)), porcelainMat);
  spPole.castShadow = true;
  spPole.receiveShadow = true;
  const spFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.013, 1.32, 5));
  for (let fl = 0; fl < 8; fl++) {
    const fa = (fl / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(spFluteGeo, brassMat);
    rib.position.set(Math.cos(fa) * 0.112, 1.16, Math.sin(fa) * 0.112);
    signpostGroup.add(rib);
  }
  const spRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.016, 6, 16)), brassMat);
  spRing.rotation.x = Math.PI * 0.5;
  spRing.position.y = 1.88;
  const spRingLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.014, 6, 16)), forgedIronMat);
  spRingLow.rotation.x = Math.PI * 0.5;
  spRingLow.position.y = 0.50;
  // 四向欧式锻铁卷草角托
  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * Math.PI * 2 + Math.PI * 0.25;
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.014, 6, 14, Math.PI * 1.15)), forgedIronMat);
    scroll.position.set(Math.cos(sa) * 0.16, 1.76, Math.sin(sa) * 0.16);
    scroll.rotation.y = -sa;
    signpostGroup.add(scroll);
  }
  const spFinialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.013, 6, 16)), brassMat);
  spFinialRing.position.y = 2.38;
  const spFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.092, 0)), brassMat);
  spFinial.scale.set(0.85, 1.35, 0.85);
  spFinial.position.y = 2.38;

  // 纯净无字王都里程碑纹章雪瓷柱 + 底座花簇（严格无牌匾、无文字）
  signpostGroup.add(
    spPlinthBot,
    spPlinthMid,
    spPlinthGold,
    spPole,
    spRing,
    spRingLow,
    spFinialRing,
    spFinial,
    H.createContactShadowDecal(tracker, { w: 0.90, d: 0.90, opacity: 0.44 })
  );

  // 石础底座西侧 3D 立体玫瑰花簇
  const spBaseFoliage = make3DFlowerMound('rose', 0.54, 0.32, 0.50, 95, [0xf43f5e, 0xfb7185, 0xfef3c7], 10);
  spBaseFoliage.position.set(-0.24, 0.04, 0.14);
  signpostGroup.add(spBaseFoliage);
  foliageItems.push(spBaseFoliage);

  /* ==========================================================================
   * 【五】街面自然散落微细节（H.createGroundScatterCluster）+ 滨水微光萤点
   * 落瓣、湿鹅卵石边、风吹羊皮纸页、桥畔与长椅细碎秋叶，打破规则地面平面感。
   * ========================================================================== */

  const scatterSpecs = [
    // 落瓣：散落在茶摊与两座花摊周围
    { x: 3.35, z: -1.66, opts: { type: 'petals', count: 24, width: 3.4, depth: 1.6, scale: 1.02, seed: 101 } },
    { x: -6.75, z: 1.92, opts: { type: 'petals', count: 22, radius: 1.9, scale: 1.0, seed: 102 } },
    { x: 11.10, z: 1.80, opts: { type: 'petals', count: 18, radius: 1.9, scale: 0.96, seed: 103 } },
    // 湿鹅卵石边：沿南北路缘石缝隙自然过渡
    { x: -7.6, z: -2.72, opts: { type: 'pebbles', count: 26, width: 11.5, depth: 0.50, scale: 0.80, color: 0x6f7e94, seed: 201 } },
    { x: 7.8, z: -2.72, opts: { type: 'pebbles', count: 26, width: 11.5, depth: 0.50, scale: 0.80, color: 0x6f7e94, seed: 202 } },
    { x: 0.6, z: 3.04, opts: { type: 'pebbles', count: 32, width: 21.0, depth: 0.44, scale: 0.76, color: 0x6a788f, seed: 203 } },
    // 风吹羊皮纸页：画廊石阶干燥边飘落蓝封告示页（避开近景积水洼）+ 茶摊旁飘落红封手写菜单页
    { x: -2.28, z: -1.84, opts: { type: 'papers', count: 6, radius: 0.88, scale: 0.90, color: 0x1658eb, y: 0.026, seed: 301 } },
    { x: 2.66, z: -1.40, opts: { type: 'papers', count: 5, radius: 1.12, scale: 0.84, color: 0x9b1c2c, y: 0.022, seed: 302 } },
    // 卷边秋叶：长椅、桥畔路标与南侧护栏边自然过渡
    { x: 0.4, z: 2.34, opts: { type: 'leaves', count: 18, width: 8.2, depth: 1.05, scale: 0.88, seed: 401 } },
    { x: 15.40, z: -1.85, opts: { type: 'leaves', count: 16, radius: 1.45, scale: 0.82, seed: 405 } },
    { x: -8.55, z: 2.48, opts: { type: 'leaves', count: 16, width: 3.2, depth: 0.95, scale: 0.84, seed: 409 } },
    { x: -17.4, z: 2.25, opts: { type: 'leaves', count: 14, radius: 1.65, scale: 0.85, seed: 413 } },
    { x: 14.3, z: 2.28, opts: { type: 'leaves', count: 15, radius: 1.75, scale: 0.85, seed: 417 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  // 滨水微光萤点（零 PointLight，黄昏与夜晚自然亮起）
  const watersideFireflies = createWatersideFireflies(THREE, tracker);
  group.add(watersideFireflies.points);

  /* ==========================================================================
   * 【六】新增 3 处原著微服出行口吻 [E] 微交互（坐标严格避开既有 5 交互 + 4 出口 + NPC，间距 >= 3.1m）
   *   1. town_tea_corner_menu  @ (3.35, -1.42)  r=1.65
   *   2. town_harbor_gallery   @ (-3.80, -1.38) r=1.65
   *   3. town_canal_spyglass   @ (3.75, 2.15)   r=1.65（南岸开阔运河观景黄铜望远镜）
   * ========================================================================== */

  const fxState = {
    teaBurstTimer: 0,
    teaBurstTotal: 4.2,
    teaDialogIdx: 0,

    galleryBurstTimer: 0,
    galleryBurstTotal: 4.0,
    galleryDialogIdx: 0,

    spyglassTimer: 0,
    spyglassTotal: 4.4,
    spyglassDialogIdx: 0,
    spyglassTargetYaw: -0.52,
    spyglassTargetPitch: 0.16,
  };

  const teaCornerLines = [
    '木牌上用粉笔写着「栗子点心三个铜币，热红茶附赠曲奇」。……三个铜币到底算便宜还是贵来着？算了，总之比贝阿特丽丝上次拍出去的那枚金币便宜得多。',
    '雪瓷壶嘴还冒着细细的白气。茶摊老板大概察觉到了远处便装护卫的气场，硬是把三层点心架摆得比公爵府下午茶还齐整。……这算哪门子的微服。',
    '压在旧书堆上的手写菜单背面，有人用铅笔添了一行小字：「今日焦糖布丁限购十份」。大概是怕再遇见一口气喊三十个的客人吧。',
    '端起冰蓝描金的瓷杯抿了一口，佛手柑香气混着运河的凉风。不用应付贵族茶会的客套话，只坐在街角慢悠悠喝茶，其实挺舒服的。',
  ];

  const harborGalleryLines = [
    '画框里画的是黄昏时的利维莫尔东岸海港，帆影线条很干净。旁边挂着维斯特利亚的冰晶徽记，底下的潮汐表已经被行人翻得卷了边。',
    '告示栏最角落贴着一张皱巴巴的纸：「走失橘猫，尾尖发白，悬赏一铜币」。下面有人用炭笔补了一句：「已寻回，另有二十只橘猫与一只黄狗暂未认领」。',
    '商行新贴的秋市布告写着「深海蓝宝石首饰特惠」。……总觉得那家店摆在橱窗里的，多半还是普通的青金石。',
    '细雨打湿了画廊木檐，画框上方的黄铜小灯照得海面暖融融的。逛完这条街，顺路往东边海崖走走好像也不错。',
  ];

  const spyglassLines = [
    '往铜管里投了半枚铜币，旋动焦距环——对岸礼拜堂的玫瑰窗与高坡上的旧风车一下拉近到眼前。连教堂屋脊上晒太阳的那只白鸽都看得一清二楚。',
    '把镜筒往西边稍微偏了偏，正好能望见公爵府花园高墙外露出的两株蓝枫梢头。……嗯，这个角度看不到大门前的执事，可以放心再多逛半小时。',
    '调高仰角望向远处的雪山隘口，薄雾里隐约能看见北境官道的石桥和几辆慢悠悠的商队马车。偶尔站在镇子水岸边这样发呆，也挺像在度假的。',
    '镜筒边缘被人摸得发亮，大概平时总有海港的水手和贪玩的孩子抢着往里瞧。目镜上还沾着一点点糖霜——该不会是刚才贝阿特丽丝偷偷垫脚看过吧。',
  ];

  const spyglassAngles = [
    { yaw: -0.52, pitch: 0.16 }, // 望向开阔东运河、白石拱桥与远山风车
    { yaw: 0.24,  pitch: 0.24 }, // 望向礼拜堂玫瑰窗与高坡风车
    { yaw: -0.18, pitch: 0.28 }, // 调高仰角望向远方雪山隘口与官道
    { yaw: 0.68,  pitch: 0.14 }, // 偏西望向公爵府花园蓝枫梢头
  ];

  // 全部地面微交互提示圈默认隐藏（visible=false, uOpacity=0），仅玩家贴近 < 1.35m 时柔和微现 <= 0.16；望远镜标记圆心严禁压入底座！
  function addPropInteractMarker(x, z, color, radius = 0.56) {
    const m = H.createFloorMarker(tracker, { color, radius, isPortal: false });
    m.group.position.set(x, 0, z);
    m.group.visible = false;
    const ringMat = m.ring && m.ring.material;
    if (ringMat && ringMat.uniforms && ringMat.uniforms.uOpacity) {
      ringMat.uniforms.uOpacity.value = 0;
    }
    if (m.gem) m.gem.visible = false;
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMat, x, z });
  }
  addPropInteractMarker(3.44, -0.64, 0x7dd3fc, 0.56);
  addPropInteractMarker(-3.36, -0.96, 0xe5c16b, 0.56);
  addPropInteractMarker(3.75, 0.92, 0x93c5fd, 0.50);

  const interactables = [
    {
      id: 'town_tea_corner_menu',
      label: '翻看街角茶摊手写菜单与雪瓷点心架',
      prompt: '按 [E] 翻看茶摊手写菜单 · 闻一闻刚沏好的红茶',
      x: 3.44,
      z: -0.64,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaBurstTimer = fxState.teaBurstTotal;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.8, x: 3.44, y: 1.6, z: -1.20 });

        const msg = teaCornerLines[fxState.teaDialogIdx % teaCornerLines.length];
        fxState.teaDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'town_harbor_gallery',
      label: '驻足查看广场告示画廊与港湾油画',
      prompt: '按 [E] 查看广场告示画廊 · 港湾油画与领地告示',
      x: -3.36,
      z: -0.96,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.galleryBurstTimer = fxState.galleryBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.6, x: -3.36, y: 2.1, z: -1.80 });

        const msg = harborGalleryLines[fxState.galleryDialogIdx % harborGalleryLines.length];
        fxState.galleryDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'town_canal_spyglass',
      label: '透过南岸黄铜观景望远镜眺望开阔运河与远山',
      prompt: '按 [E] 扶起黄铜观景镜 · 眺望开阔运河、白石桥与远方雪山',
      x: 3.75,
      z: 1.12,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const idx = fxState.spyglassDialogIdx % spyglassLines.length;
        const pose = spyglassAngles[idx % spyglassAngles.length];
        fxState.spyglassTimer = fxState.spyglassTotal;
        fxState.spyglassTargetYaw = pose.yaw;
        fxState.spyglassTargetPitch = pose.pitch;
        playSfx('chime');
        scheduleEvent(0.22, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: 3.75, y: 1.5, z: 1.98 });

        const msg = spyglassLines[idx];
        fxState.spyglassDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【七】每帧动态更新与资源清理（热循环零 GC 分配）
   * ========================================================================== */

  const medievalStalls = [westFlowerPavilion, eastBakeryKiosk, westScrollWagon];
  const baseRoughness = [0.72, 0.70, 0.54];
  const flutterEnvBuf = { windStrength: 0.55 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength || 0.3;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮衰减
    let teaBoost = 0;
    if (fxState.teaBurstTimer > 0) {
      fxState.teaBurstTimer = Math.max(0, fxState.teaBurstTimer - safeDt);
      teaBoost = Math.sin((1 - fxState.teaBurstTimer / fxState.teaBurstTotal) * Math.PI);
    }
    let galleryBoost = 0;
    if (fxState.galleryBurstTimer > 0) {
      fxState.galleryBurstTimer = Math.max(0, fxState.galleryBurstTimer - safeDt);
      galleryBoost = Math.sin((1 - fxState.galleryBurstTimer / fxState.galleryBurstTotal) * Math.PI);
    }
    let spyBoost = 0;
    if (fxState.spyglassTimer > 0) {
      fxState.spyglassTimer = Math.max(0, fxState.spyglassTimer - safeDt);
      spyBoost = Math.sin((1 - fxState.spyglassTimer / fxState.spyglassTotal) * Math.PI);
    }

    // 3. 雨天露天木面/檐面轻微湿润高光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.45, rain);
    }

    // 4. 4 盏车床雕花铸铁街灯烛芯呼吸闪烁 + 地面暖琥珀反光池 + 钟罩内微光
    const nightWarm = 0.28 + dusk * 0.68 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = (cl.tag === 'tea' ? teaBoost : cl.tag === 'gallery' ? galleryBoost : 0);
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.90 + 0.10 * Math.sin(elapsed * 4.6 + cl.phase);
      if (cl.mistHaloMat) {
        cl.mistHaloMat.opacity = Math.min(
          0.44,
          (0.18 + nightWarm * 0.14 + rain * 0.05 + tagBoost * 0.14) * breath
        );
      }
      cl.poolMat.opacity = Math.min(
        0.58,
        (0.22 + nightWarm * 0.18 + rain * 0.14 + tagBoost * 0.20) * breath
      );
    }
    clocheHaloMat.opacity = Math.min(0.46, (0.12 + nightWarm * 0.12 + teaBoost * 0.22) * (0.92 + 0.08 * Math.sin(elapsed * 3.2)));

    // 4B. 运河观景黄铜望远镜柔和转向与物镜星芒
    const lerpK = 1 - Math.exp(-safeDt * 3.6);
    const idleSweep = Math.sin(elapsed * 0.35) * 0.04;
    spyglassYawPivot.rotation.y += ((fxState.spyglassTargetYaw + idleSweep) - spyglassYawPivot.rotation.y) * lerpK;
    spyglassPitchPivot.rotation.x += (fxState.spyglassTargetPitch - spyglassPitchPivot.rotation.x) * lerpK;
    lensMat.emissiveIntensity = THREE.MathUtils.clamp(0.32 + nightWarm * 0.28 + spyBoost * 0.52, 0.28, 1.15);
    spyLensGlintMat.opacity = Math.min(0.55, (0.12 + dusk * 0.14 + night * 0.18 + spyBoost * 0.30) * (0.86 + 0.14 * Math.sin(elapsed * 4.0)));
    const glintSc = 0.42 + spyBoost * 0.32;
    spyLensGlint.scale.set(glintSc, glintSc, 1);

    // 5. 茶具热气（单调递增时钟防倒流）、遮雨伞微风轻摆、旧书铜书签微动、港湾海景油画自发光与公告牌顶灯严控 <= 1.22 防烧白
    steamClock += safeDt * (1.0 + teaBoost * 0.95);
    teaService.update(steamClock);
    teaUmbrellaPivot.rotation.z = Math.sin(elapsed * (1.1 + wind * 1.4)) * (0.012 + wind * 0.022);
    menuBookstack.update(elapsed);
    harborPainting.update(elapsed, safeEnv);
    if (seascapeCanvasMat) {
      seascapeCanvasMat.emissiveIntensity = THREE.MathUtils.clamp(
        0.34 + dusk * 0.16 + night * 0.24 + galleryBoost * 0.22,
        0.30,
        0.74
      );
    }
    if (harborPainting.lampMat) {
      harborPainting.lampMat.emissiveIntensity = THREE.MathUtils.clamp(
        0.72 + dusk * 0.22 + night * 0.24 + galleryBoost * 0.18,
        0.68,
        1.22
      );
    }
    for (let wi = 0; wi < galleryWashMats.length; wi++) {
      galleryWashMats[wi].opacity = THREE.MathUtils.clamp(0.08 + dusk * 0.04 + night * 0.04 + galleryBoost * 0.04, 0.06, 0.16);
    }

    // 6. 垂瓣花箱、花摊布艺垂帘、街面散落微细节（零 GC 复用 flutterEnvBuf）与滨水微光萤点
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    for (let i = 0; i < medievalStalls.length; i++) {
      const st = medievalStalls[i];
      if (st && typeof st.update === 'function') st.update(elapsed, safeEnv);
    }
    const useFlutter = teaBoost > 0.05 || galleryBoost > 0.05 || spyBoost > 0.05;
    if (useFlutter) {
      flutterEnvBuf.windStrength = Math.max(wind, 0.55);
    }
    const scatterEnv = useFlutter ? flutterEnvBuf : safeEnv;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, scatterEnv);
    }

    watersideFireflies.material.uniforms.uTime.value = elapsed;
    const fireflyVis = (0.12 + dusk * 0.58 + night * 0.82) * (1.0 - rain * 0.68) + spyBoost * 0.25;
    watersideFireflies.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(fireflyVis, 0.04, 0.92);

    // 7. 微交互地面提示符：默认隐藏（visible=false, uOpacity=0），仅玩家贴近 < 1.35m 时柔和微现 <= 0.16
    const hasPlayerPos = typeof safeEnv.playerX === 'number' && typeof safeEnv.playerZ === 'number';
    const px = hasPlayerPos ? safeEnv.playerX : 9999;
    const pz = hasPlayerPos ? safeEnv.playerZ : 9999;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = hasPlayerPos ? Math.hypot(px - im.x, pz - im.z) : 9999;
      if (dist < 1.35) {
        const t = THREE.MathUtils.clamp((1.35 - dist) / 0.85, 0, 1);
        const targetOp = t * t * 0.16;
        if (targetOp > 0.004) {
          im.marker.group.visible = true;
          im.marker.update(elapsed);
          if (im.ringMat && im.ringMat.uniforms && im.ringMat.uniforms.uOpacity) {
            im.ringMat.uniforms.uOpacity.value = Math.min(0.16, targetOp);
          }
        } else {
          im.marker.group.visible = false;
          if (im.ringMat && im.ringMat.uniforms && im.ringMat.uniforms.uOpacity) {
            im.ringMat.uniforms.uOpacity.value = 0;
          }
        }
      } else {
        im.marker.group.visible = false;
        if (im.ringMat && im.ringMat.uniforms && im.ringMat.uniforms.uOpacity) {
          im.ringMat.uniforms.uOpacity.value = 0;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
