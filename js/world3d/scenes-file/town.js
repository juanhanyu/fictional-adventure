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
  camera: { height: 5.2, dist: 15.2, fov: 37, lookY: 2.3, minX: -18.5, maxX: 18.5 },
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

/** 1. 《月堇甜点与魔导铺》哥特烫金雕花双面招牌 */
function createPatisserieSignTex(THREE, tracker) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  // 暮紫丝绒渐变底板
  const bg = ctx.createLinearGradient(0, 0, 512, 256);
  bg.addColorStop(0, '#2e1065');
  bg.addColorStop(0.5, '#4c1d95');
  bg.addColorStop(1, '#312e81');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // 暗纹星点
  ctx.fillStyle = 'rgba(253, 230, 138, 0.25)';
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 137) % 480) + 16;
    const sy = ((i * 89) % 220) + 18;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3) + 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 双重鎏金雕花边框
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.strokeStyle = '#c4b5fd';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 24, 464, 208);

  // 四角星花徽饰
  const corners = [[32, 32], [480, 32], [32, 224], [480, 224]];
  ctx.fillStyle = '#fde68a';
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // 左侧魔导星瓶小徽记
  ctx.save();
  ctx.translate(78, 128);
  ctx.fillStyle = '#a855f7';
  ctx.beginPath();
  ctx.arc(0, 14, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0abfc';
  ctx.beginPath();
  ctx.arc(-6, 10, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(-7, -24, 14, 18);
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 14, 25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 右侧蒙布朗甜点小徽记
  ctx.save();
  ctx.translate(434, 128);
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(-24, 24);
  ctx.quadraticCurveTo(0, -34, 24, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.5;
  for (let y = -4; y <= 18; y += 7) {
    ctx.beginPath();
    ctx.moveTo(-18 + Math.abs(y) * 0.25, y);
    ctx.lineTo(18 - Math.abs(y) * 0.25, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, -14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 中央中文店名 + 英文副标
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 42px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('月堇甜点魔导铺', 256, 104);

  ctx.fillStyle = '#ddd6fe';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('✦ Violet Patisserie & Arcana ✦', 256, 162);

  ctx.strokeStyle = 'rgba(245, 208, 122, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(132, 134);
  ctx.lineTo(380, 134);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 2. 紫色波浪条纹遮阳棚布贴图 */
function createAwningStripeTex(THREE, tracker) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const stripes = 12;
  const sw = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#5b21b6' : '#f3e8ff';
    ctx.fillRect(i * sw, 0, sw, 256);
    // 细微织布竖纹
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(91,33,182,0.08)';
    ctx.fillRect(i * sw + 4, 0, 5, 256);
  }
  // 下摆烫金花边带
  ctx.fillStyle = '#e8c468';
  ctx.fillRect(0, 224, 512, 14);
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(0, 238, 512, 18);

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

/** 4. 远行官道石拱门廊匾额贴图 */
function createRoadGatePlaqueTex(THREE, tracker) {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 120);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 38px "Microsoft YaHei", Georgia, serif';
  ctx.fillText('✦ 利维莫尔北门 · 远行官道 ✦', 256, 66);
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('LIVEMORE ARCHWAY  ·  TO THE NORTHERN ROAD', 256, 114);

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

/** 7. 利维莫尔北门拱顶通道 · 远方官道柔和透视晨光雾幕贴图（透明柔边，绝非死板黑板） */
function createTunnelVistaTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 柔和向远方北方官道延展的暖金—冰蓝景深辉光
  const rad = ctx.createRadialGradient(256, 310, 24, 256, 256, 236);
  rad.addColorStop(0.0, 'rgba(255, 244, 214, 0.82)');
  rad.addColorStop(0.34, 'rgba(224, 238, 255, 0.52)');
  rad.addColorStop(0.68, 'rgba(147, 197, 253, 0.24)');
  rad.addColorStop(1.0, 'rgba(147, 197, 253, 0.0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, sz, sz);

  // 远方多重递进透视拱影与通往北境的柔和路光
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.32)';
  [170, 124, 82].forEach((r, idx) => {
    ctx.lineWidth = 4 - idx;
    ctx.beginPath();
    ctx.arc(256, 336 - idx * 8, r, Math.PI, 0);
    ctx.stroke();
  });

  // 底部柔和透视石板反光带
  const roadGrad = ctx.createLinearGradient(256, 500, 256, 310);
  roadGrad.addColorStop(0, 'rgba(253, 230, 138, 0.42)');
  roadGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = roadGrad;
  ctx.beginPath();
  ctx.moveTo(120, 500);
  ctx.lineTo(222, 310);
  ctx.lineTo(290, 310);
  ctx.lineTo(392, 500);
  ctx.closePath();
  ctx.fill();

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

  // 公用 PBR 材质库（全场景石墙、石板瓦、半木构墙体、木作、金属、鹅卵石均安全挂载 normalMap / roughnessMap）
  const cobbleBase = worldTex.wetCobble();
  const plazaCobbleMap = cloneTex(cobbleBase.map, 16, 2.2);
  const plazaCobbleRough = cloneTex(cobbleBase.roughnessMap, 16, 2.2);
  const plazaCobbleNorm = pickNormal(cobbleBase.map, 'cobble', 16, 2.2);
  const plazaFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e2f0,
    map: plazaCobbleMap,
    normalMap: plazaCobbleNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: plazaCobbleRough,
    roughness: 0.62,
    metalness: 0.14,
  }));

  const porcelainSrc = worldTex.stoneWall('porcelain');
  const porcelainStoneMap = cloneTex(porcelainSrc, 3.2, 2.6);
  const chapelStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6edf7,
    map: porcelainStoneMap,
    normalMap: pickNormal(porcelainSrc, 'ashlar', 3.2, 2.6),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: pickRough(porcelainSrc, 'ashlar', 3.2, 2.6),
    roughness: 0.68,
    metalness: 0.06,
  }));

  const quaySrc = worldTex.stoneWall('dark');
  const quayStoneMap = cloneTex(quaySrc, 14, 1.0);
  const quayStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa6ba,
    map: quayStoneMap,
    normalMap: pickNormal(quaySrc, 'ashlar', 14, 1.0),
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: pickRough(quaySrc, 'ashlar', 14, 1.0),
    roughness: 0.78,
    metalness: 0.08,
  }));

  const plinthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e99ad,
    map: cloneTex(quaySrc, 3.2, 0.65),
    normalMap: pickNormal(quaySrc, 'ashlar', 3.2, 0.65),
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: pickRough(quaySrc, 'ashlar', 3.2, 0.65),
    roughness: 0.80,
    metalness: 0.07,
  }));

  const warmSrc = worldTex.stoneWall('warm');
  const warmStoneMap = cloneTex(warmSrc, 2.2, 1.4);
  const warmStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2d8c8,
    map: warmStoneMap,
    normalMap: pickNormal(warmSrc, 'ashlar', 2.2, 1.4),
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: pickRough(warmSrc, 'ashlar', 2.2, 1.4),
    roughness: 0.74,
    metalness: 0.05,
  }));

  // 雕花雪瓷石材（带精细大理石/方石法线与粗糙度，彻底消灭纯白塑料感）
  const marbleSrcMap = texLib?.marble?.map || porcelainSrc;
  const whiteMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8eff8,
    map: cloneTex(marbleSrcMap, 1.6, 1.6),
    normalMap: cloneTex(texLib?.marble?.normalMap || porcelainSrc?.userData?.normalMap || worldTex?.normals?.marble, 1.6, 1.6),
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: cloneTex(texLib?.marble?.roughnessMap || porcelainSrc?.userData?.roughnessMap || worldTex?.roughness?.marble, 1.6, 1.6),
    roughness: 0.56,
    metalness: 0.06,
  }));

  // 拱券倒角整块精切石材（纯净微颗粒雪瓷石 / 浅暖石灰石微差交替，不含多砖缝网格）
  const voussoirLightMap = createCarvedLimestoneTex(THREE, tracker, {
    baseRGB: [222, 229, 238],
    warmShift: -1,
    seed: 4109,
  });
  const voussoirWarmMap = createCarvedLimestoneTex(THREE, tracker, {
    baseRGB: [220, 209, 191],
    warmShift: 3,
    seed: 7321,
  });

  const voussoirLightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8eff7,
    map: voussoirLightMap,
    normalMap: pickNormal(null, 'plaster', 1.5, 1.5),
    normalScale: new THREE.Vector2(0.54, 0.54),
    roughnessMap: pickRough(null, 'plaster', 1.5, 1.5),
    roughness: 0.64,
    metalness: 0.05,
  }));

  const voussoirWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeee6d8,
    map: voussoirWarmMap,
    normalMap: pickNormal(null, 'plaster', 1.5, 1.5),
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: pickRough(null, 'plaster', 1.5, 1.5),
    roughness: 0.68,
    metalness: 0.04,
  }));

  const quoinStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd5dfed,
    map: cloneTex(porcelainSrc, 1.0, 1.0),
    normalMap: pickNormal(porcelainSrc, 'ashlar', 1.0, 1.0),
    normalScale: new THREE.Vector2(0.86, 0.86),
    roughnessMap: pickRough(porcelainSrc, 'ashlar', 1.0, 1.0),
    roughness: 0.68,
    metalness: 0.06,
  }));

  const vaultInteriorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9e1ef,
    map: cloneTex(porcelainSrc, 2.4, 2.2),
    normalMap: pickNormal(porcelainSrc, 'ashlar', 2.4, 2.2),
    normalScale: new THREE.Vector2(0.80, 0.80),
    roughnessMap: pickRough(porcelainSrc, 'ashlar', 2.4, 2.2),
    emissive: new THREE.Color(0x5b442d),
    emissiveIntensity: 0.24,
    roughness: 0.72,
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
    color: 0xfff7dc,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 1.75,
    roughness: 0.14,
  }));

  const chapelTympanumTex = createChapelTympanumTex(THREE, tracker);
  const sanctuaryGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chapelTympanumTex,
    emissiveMap: chapelTympanumTex,
    emissive: new THREE.Color(0xffd27d),
    emissiveIntensity: 1.05,
    roughness: 0.18,
    transparent: true,
    alphaTest: 0.15,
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
    normalScale: new THREE.Vector2(0.76, 0.76),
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

  // 2. 逐块放射状 3D 倒角石拱券（Voussoirs）+ 中央凸雕徽章拱心石（Keystone）
  function addRadialVoussoirsAndKeystone(parent, {
    innerHalfW,
    radialH = 0.38,
    springY,
    apexY,
    zPos = 0,
    depth = 0.24,
    countPerSide = 8,
    withKeystone = true,
    keystoneScale = 1.0,
  }) {
    const vGeo = makeVoussoirGeo(radialH * 0.56, radialH * 0.80, radialH, depth);
    const vGeoTall = makeVoussoirGeo(radialH * 0.56, radialH * 0.84, radialH * 1.12, depth * 1.08);
    for (const side of [-1, 1]) {
      for (let i = 0; i < countPerSide; i++) {
        // 留出拱顶中央拱心石空位
        const t = 0.04 + (i / Math.max(1, countPerSide - 1)) * (withKeystone ? 0.84 : 0.94);
        const pt = sampleGothicArchPoint(innerHalfW, springY, apexY, side, t);
        const isTall = i % 2 === 1;
        const m = new THREE.Mesh(
          isTall ? vGeoTall : vGeo,
          (i + (side > 0 ? 1 : 0)) % 2 === 0 ? voussoirLightMat : voussoirWarmMat
        );
        m.position.set(pt.x, pt.y, zPos + (isTall ? 0.015 : 0));
        m.rotation.z = pt.angle;
        m.castShadow = true;
        m.receiveShadow = true;
        parent.add(m);
      }
    }

    if (withKeystone) {
      const kg = new THREE.Group();
      kg.position.set(0, apexY - 0.04, zPos + 0.06);
      kg.scale.setScalar(keystoneScale);
      const kGeo = makeVoussoirGeo(radialH * 0.68, radialH * 1.08, radialH * 1.38, depth * 1.32);
      const kBody = new THREE.Mesh(kGeo, voussoirWarmMat);
      kBody.castShadow = true;
      const kCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(radialH * 1.24, 0.09, depth * 1.44)), whiteMarbleMat);
      kCap.position.set(0, radialH * 1.42, 0.01);
      // 正面凸雕哥特盾徽 + 鎏金星芒徽记
      const shield = new THREE.Mesh(heraldicShieldGeo, whiteMarbleMat);
      shield.position.set(0, radialH * 0.72, depth * 0.68);
      const starV = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), brassGoldMat);
      starV.scale.set(0.58, 1.35, 0.36);
      starV.position.set(0, radialH * 0.72, depth * 0.72);
      const starH = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), brassGoldMat);
      starH.scale.set(1.25, 0.52, 0.36);
      starH.position.set(0, radialH * 0.72, depth * 0.72);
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
    const pl1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.22, 0.44)), plinthStoneMat);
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

  // 5. 墙角交替凸起石材隅石（Alternating Projecting Corner Quoins）
  const quoinLongGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.25, 0.24));
  const quoinShortGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.25, 0.34));
  function addQuoinCornerColumn(parent, { x, yBase = 0.24, height = 4.2, zPos = 0, sideSign = 1, stepH = 0.30 }) {
    const rows = Math.max(2, Math.floor(height / stepH));
    for (let r = 0; r < rows; r++) {
      const isLong = r % 2 === 0;
      const q = new THREE.Mesh(isLong ? quoinLongGeo : quoinShortGeo, isLong ? quoinStoneMat : voussoirWarmMat);
      const xOff = isLong ? -sideSign * 0.06 : -sideSign * 0.01;
      q.position.set(x + xOff, yBase + r * stepH + 0.14, zPos);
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

  // 1. 运河水渠主水面（贯穿南北双水带，倒映暮色与灯火）
  const water = H.createWaterPlane(tracker, {
    width: 68,
    depth: 22,
    deepColor: 0x0c2240,
    shallowColor: 0x1d4ed8,
    moonPath: true,
  });
  water.mesh.position.set(0, -0.52, -1.6);
  group.add(water.mesh);

  // 远景深色河床基底防止缝隙露白
  const canalBed = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(88, 60)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0a172c, roughness: 0.96 }))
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

  // 南北两侧雕花石砌护岸压顶与路缘石台阶
  const curbGeo = tracker.geo(new THREE.BoxGeometry(54, 0.16, 0.34));
  const northCurb = new THREE.Mesh(curbGeo, whiteMarbleMat);
  northCurb.position.set(0, 0.04, -2.92);
  northCurb.receiveShadow = true;
  const southCurb = new THREE.Mesh(curbGeo, whiteMarbleMat);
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

  // 北岸建筑台地（承载西段商铺、中段礼拜堂与东段喷泉钟楼）
  const westBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16.5, 0.92, 10.2)), quayStoneMat);
  westBank.position.set(-18.8, -0.38, -10.8);
  westBank.receiveShadow = true;
  const centerBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.2, 0.92, 11.4)), quayStoneMat);
  centerBank.position.set(0, -0.38, -11.4);
  centerBank.receiveShadow = true;
  const eastBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.8, 0.92, 11.4)), quayStoneMat);
  eastBank.position.set(17.6, -0.38, -10.4);
  eastBank.receiveShadow = true;
  group.add(westBank, centerBank, eastBank);

  // 运河岸边系船黄铜圆环
  const mooringRingGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.024, 8, 16));
  const mooringBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 8));
  [-19, -13, -5.5, 5.5, 13.5, 20].forEach((mx) => {
    const mBase = new THREE.Mesh(mooringBaseGeo, ironMat);
    mBase.rotation.x = Math.PI * 0.5;
    mBase.position.set(mx, -0.18, 3.56);
    const mRing = new THREE.Mesh(mooringRingGeo, brassGoldMat);
    mRing.position.set(mx, -0.26, 3.6);
    group.add(mBase, mRing);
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
  group.add(compassDisc);

  // 4. 路面 7 处高光薄积水镜面洼（MeshPhysicalMaterial clearcoat: 1.0，随雨势显露如镜！）
  const puddleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x8fb5e8,
    roughness: 0.04,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  }));
  const puddleSpecs = [
    [-16.4, 0.65, 2.3, 1.15, 0.2],
    [-10.2, 0.25, 1.8, 0.95, -0.15],
    [-4.4, 0.85, 2.4, 1.25, 0.12],
    [1.8, -0.75, 2.0, 1.05, -0.22],
    [6.6, 0.55, 2.5, 1.18, 0.18],
    [13.4, 0.9, 2.2, 1.1, -0.1],
    [18.8, -0.3, 1.9, 0.95, 0.25],
  ];
  puddleSpecs.forEach(([px, pz, sx, sz, rot]) => {
    const pMesh = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1, 24)), puddleMat);
    pMesh.rotation.x = -Math.PI * 0.5;
    pMesh.rotation.z = rot;
    pMesh.scale.set(sx, sz, 1);
    pMesh.position.set(px, 0.018, pz);
    group.add(pMesh);
  });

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

  // 船首曲杆铜灯笼（保留 boatLanternMat 供 update 昼夜联动）
  const boatLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffc864,
    emissiveIntensity: 1.8,
  }));
  const lanternPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.024, 0.58, 6)), brassGoldMat);
  lanternPole.position.set(1.36, 0.42, 0);
  const boatLanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.14, 6)), ironMat);
  boatLanternCap.position.set(1.36, 0.72, 0);
  const boatLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.072, 0.20, 6)), boatLanternMat);
  boatLantern.position.set(1.36, 0.58, 0);
  boatGroup.add(lanternPole, boatLanternCap, boatLantern);
  group.add(boatGroup);

  /* ==========================================================================
   * 【二】西段（x: -24 ~ -9）· 半木构魔导商铺街、深木拱桥与红蓝枫林
   * ========================================================================== */

  // 1. 西段横跨运河的深木拱桥（视觉主景 + 桥头雕花灯柱）
  const timberBridge = H.createArchedBridge(tracker, {
    length: 7.4,
    width: 3.1,
    archHeight: 0.95,
    style: 'timber',
  });
  timberBridge.position.set(-8.6, -0.35, -4.45);
  timberBridge.rotation.y = 0.22;
  group.add(timberBridge);

  // 桥畔观景木栏挑台（衔接投币微交互点 x: -8.6, z: 1.2）
  const westPierGroup = new THREE.Group();
  westPierGroup.position.set(-8.6, 0, 3.25);
  for (let i = -2; i <= 2; i++) {
    const p = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.96, 0.16)), darkOakMat);
    p.position.set(i * 0.95, 0.48, 0);
    westPierGroup.add(p);
  }
  const westRailTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 0.1, 0.18)), darkOakMat);
  westRailTop.position.set(0, 0.94, 0);
  const westRailMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.0, 0.06, 0.1)), ironMat);
  westRailMid.position.set(0, 0.54, 0);
  westPierGroup.add(westRailTop, westRailMid);
  group.add(westPierGroup);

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
  [-3.15, 3.15].forEach((sx) => {
    const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 2.25, 6)), ironMat);
    strut.position.set(sx, 2.38, 3.28);
    strut.rotation.x = 0.92;
    shopGroup.add(strut);
  });

  // 悬吊式雕花招牌《月堇甜点魔导铺》（微风轻摆，单张贴图复用 map/emissiveMap 省显存）
  const patisserieSignTex = createPatisserieSignTex(THREE, tracker);
  const signBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 1.45)), ironMat);
  signBracket.position.set(3.55, 3.62, 2.8);
  shopGroup.add(signBracket);
  const signBoardPivot = new THREE.Group();
  signBoardPivot.position.set(3.55, 3.58, 3.35);
  const signBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.15, 1.08, 0.09)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: patisserieSignTex,
      emissiveMap: patisserieSignTex,
      emissive: new THREE.Color(0xd8b4fe),
      emissiveIntensity: 0.32,
      roughness: 0.42,
    }))
  );
  signBoard.position.y = -0.62;
  signBoardPivot.add(signBoard);
  shopGroup.add(signBoardPivot);

  // 商铺透明玻璃大橱窗 & 内部陈列（8 瓶发光药水 + 旋转栗子蒙布朗塔 + 魔法书卷）
  const showcaseBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(4.4, 2.25, 0.14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x261738, roughness: 0.72 }))
  );
  showcaseBack.position.set(-0.6, 1.32, 2.26);
  const showcaseTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.35, 0.72, 0.86)), darkOakMat);
  showcaseTable.position.set(-0.6, 0.45, 2.66);
  const showcaseShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 0.1, 0.55)), darkOakMat);
  showcaseShelf.position.set(-0.6, 1.46, 2.52);
  const glassFront = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(4.45, 2.25)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe9d5ff,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.24,
    }))
  );
  glassFront.position.set(-0.6, 1.32, 3.12);
  shopGroup.add(showcaseBack, showcaseTable, showcaseShelf, glassFront);

  // 橱窗内 8 瓶可波浪爆发发光的魔导药水瓶
  const potionSpecs = [
    { x: -2.25, y: 1.66, z: 2.58, col: 0xf43f5e, r: 0.13, h: 0.32 }, // 绯红草莓露
    { x: -1.82, y: 1.68, z: 2.55, col: 0x38bdf8, r: 0.11, h: 0.36 }, // 冰蓝薄荷露
    { x: -1.38, y: 1.65, z: 2.58, col: 0xc084fc, r: 0.14, h: 0.3 },  // 月堇魔导液
    { x: -0.92, y: 1.67, z: 2.56, col: 0xfbbf24, r: 0.12, h: 0.34 }, // 琥珀蜂蜜露
    { x: -0.42, y: 1.66, z: 2.57, col: 0x34d399, r: 0.13, h: 0.31 }, // 翡翠草木露
    { x: 0.08, y: 1.68, z: 2.55, col: 0x60a5fa, r: 0.11, h: 0.36 },  // 星辉霜晶瓶
    { x: 0.55, y: 1.65, z: 2.58, col: 0xe879f9, r: 0.14, h: 0.29 },  // 紫罗兰糖浆
    { x: 1.02, y: 1.67, z: 2.56, col: 0xfb923c, r: 0.12, h: 0.34 },  // 焦糖布丁精粹
  ];
  const potionItems = [];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.9 }));
  potionSpecs.forEach((ps, idx) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(ps.x, ps.y, ps.z);
    const pMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: ps.col,
      emissive: new THREE.Color(ps.col),
      emissiveIntensity: 0.72,
      roughness: 0.12,
      metalness: 0.15,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(ps.r, 12, 10)), pMat);
    const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ps.r * 0.36, ps.r * 0.45, ps.h * 0.52, 8)), pMat);
    neck.position.y = ps.r + ps.h * 0.18;
    const cork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ps.r * 0.3, ps.r * 0.26, 0.08, 6)), corkMat);
    cork.position.y = ps.r + ps.h * 0.46;
    pGroup.add(bulb, neck, cork);
    shopGroup.add(pGroup);
    potionItems.push({ group: pGroup, mat: pMat, baseY: ps.y, idx });
  });

  // 旋转甜点展示台（三层栗子蒙布朗 & 焦糖布丁塔）
  const cakeTurntable = new THREE.Group();
  cakeTurntable.position.set(-1.35, 0.85, 2.75);
  const standDisk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.32, 0.1, 16)), brassGoldMat);
  const tier1 = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.22, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 }))
  );
  tier1.position.y = 0.16;
  const tier2 = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.27, 0.2, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.48 }))
  );
  tier2.position.y = 0.36;
  const montBlancTop = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.16, 0.24, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.25, roughness: 0.45 }))
  );
  montBlancTop.position.y = 0.56;
  cakeTurntable.add(standDisk, tier1, tier2, montBlancTop);
  shopGroup.add(cakeTurntable);

  // 橱窗右侧堆叠魔法书卷与冰蓝薄荷星糖罐
  const bookColors = [0x4c1d95, 0x1e3a8a, 0x9f1239];
  bookColors.forEach((bc, bi) => {
    const bk = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.54 - bi * 0.04, 0.11, 0.38)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: bc, roughness: 0.65 }))
    );
    bk.position.set(0.42, 0.87 + bi * 0.11, 2.74);
    bk.rotation.y = (bi - 1) * 0.18;
    shopGroup.add(bk);
  });
  const mintJar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      transparent: true,
      opacity: 0.86,
    }))
  );
  mintJar.position.set(1.06, 0.99, 2.76);
  const mintLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 12)), brassGoldMat);
  mintLid.position.set(1.06, 1.18, 2.76);
  shopGroup.add(mintJar, mintLid);

  // 店外露天法式茶歇圆桌 + 焦糖布丁盘 + 锻铁双椅
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(-16.8, 0, -2.15);
  const tableLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.14, 0.78, 8)), ironMat);
  tableLeg.position.y = 0.39;
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.54, 0.52, 0.06, 18)), whiteMarbleMat);
  tableTop.position.y = 0.8;
  const puddingBase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.16, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.28, roughness: 0.32 }))
  );
  puddingBase.position.set(0.05, 0.91, 0.02);
  const caramelCap = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.145, 0.14, 0.04, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.18 }))
  );
  caramelCap.position.set(0.05, 1.0, 0.02);
  cafeGroup.add(tableLeg, tableTop, puddingBase, caramelCap);
  [-0.78, 0.78].forEach((cx) => {
    const cSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 12)), ironMat);
    cSeat.position.set(cx, 0.46, 0.08);
    const cLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.08, 0.46, 6)), ironMat);
    cLeg.position.set(cx, 0.23, 0.08);
    const cBack = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.028, 6, 14)), ironMat);
    cBack.position.set(cx + (cx < 0 ? -0.22 : 0.22), 0.74, 0.08);
    cBack.rotation.y = Math.PI * 0.5;
    cafeGroup.add(cSeat, cLeg, cBack);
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
      color: 0xffffff,
      emissive: new THREE.Color(colHex),
      emissiveIntensity: 1.5,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 8, 8)), bMat);
    bulb.position.set(fx, fy, 4.06);
    shopGroup.add(bulb);
    fairyBulbs.push({ mat: bMat, idx: i });
  }

  // 商铺门廊（右侧）+ 门旁暖紫魔导点光源（PointLight #1）
  const shopDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 2.24, 0.18)), darkOakMat);
  shopDoor.position.set(2.35, 1.12, 2.34);
  shopGroup.add(shopDoor);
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

  // 街边道具：商铺门前橡木桶群 & 蓝金纹章挂旗
  [-18.2, -17.6, -11.9].forEach((bx, bi) => {
    const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.24, 0.72, 10)), darkOakMat);
    barrel.position.set(bx, 0.36, -2.28 + (bi % 2) * 0.24);
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.02, 6, 12)), ironMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(bx, 0.48, -2.28 + (bi % 2) * 0.24);
    group.add(barrel, hoop);
  });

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

  // 水平哥特石雕腰线线脚 + 顶部齿饰与盲拱檐口（Cornice Mouldings & Corbel Table）
  [4.28, 8.22].forEach((sy) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.65, 0.24, 5.15)), whiteMarbleMat);
    band.position.y = sy;
    const bandTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.75, 0.07, 5.24)), brassGoldMat);
    bandTrim.position.y = sy + 0.14;
    chapelGroup.add(band, bandTrim);
  });
  addDentilCorniceBand(chapelGroup, { y: 11.24, width: 14.3, depth: 4.95, zCenter: 0, withParapet: false });
  // 檐下哥特盲拱托石列（Corbel Table）
  const corbelArchGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.055, 6, 12, Math.PI));
  for (let i = -10; i <= 10; i++) {
    const ca = new THREE.Mesh(corbelArchGeo, voussoirLightMat);
    ca.position.set(i * 0.62, 10.92, 2.48);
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
    const t2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.84, 4.0, bd * 0.78)), chapelStoneMat);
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
    const pierLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 5.2, 1.35)), chapelStoneMat);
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

  // 礼拜堂正中高层巨型哥特玫瑰窗（Cobalt + 丁达尔斜射光束）+ 石雕外拱圈
  const roseWin = H.createRoseWindow(tracker, { radius: 2.2, theme: 'cobalt' });
  roseWin.group.position.set(0, 9.25, 2.46);
  const roseHood = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.44, 0.16, 8, 32)), whiteMarbleMat);
  roseHood.position.set(0, 9.25, 2.52);
  chapelGroup.add(roseWin.group, roseHood);

  // 礼拜堂左右对称 4 扇蓝金哥特尖拱彩窗（cobalt + frost）
  const gothicWindows = [];
  [
    { x: -5.0, y: 6.4, w: 1.65, h: 4.5, theme: 'cobalt', shaft: true },
    { x: 5.0, y: 6.4, w: 1.65, h: 4.5, theme: 'cobalt', shaft: true },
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
  // 门楣暖金—冰蓝四叶彩窗（Tympanum，透过北门拱洞一眼望见柔和暖金圣辉！）
  const tympanumMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.86, 1.56)), sanctuaryGlowMat);
  tympanumMesh.position.set(0, 3.68, -0.02);
  const tympanumTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.96, 0.18, 0.24)), whiteMarbleMat);
  tympanumTransom.position.set(0, 2.92, 0.04);
  const centralTrumeau = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 2.92, 10)), whiteMarbleMat);
  centralTrumeau.position.set(0, 1.46, 0.08);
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

  // 1. 中央北门大拱主墩（x = ±2.02，精准避让 near.js x = ±2.48 挂旗与 z = -2.72 内拱）
  [-2.02, 2.02].forEach((px) => {
    const sideSign = px > 0 ? 1 : -1;
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.42, 1.48)), plinthStoneMat);
    basePlinth.position.set(px, 0.21, 0.02);
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 4.42, 1.24)), chapelStoneMat);
    pier.position.set(px, 2.42, 0.02);
    pier.castShadow = true;
    pier.receiveShadow = true;
    const impost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.18, 1.42)), whiteMarbleMat);
    impost.position.set(px, 2.68, 0.02);
    roadGateGroup.add(basePlinth, pier, impost);

    // 两侧簇柱壁柱与雕花柱头 + 墙角交替凸起石材隅石（Quoins）
    addClusteredPilasterWithCapital(roadGateGroup, { x: px - sideSign * 0.14, yBase: 0, height: 2.68, zPos: 0.66, scale: 0.94 });
    addQuoinCornerColumn(roadGateGroup, { x: px + sideSign * 0.36, yBase: 0.42, height: 4.10, zPos: 0.62, sideSign, stepH: 0.32 });
    addQuoinCornerColumn(roadGateGroup, { x: px + sideSign * 0.36, yBase: 0.42, height: 4.10, zPos: -0.58, sideSign, stepH: 0.32 });
  });

  // 2. 北门主拱：三重阶梯内凹拱线 + 16 块逐块放射状 3D 倒角石拱券 + 中央凸雕徽章拱心石
  addTripleRecessedArchivolts(roadGateGroup, {
    innerHalfW: 1.48,
    ringStepW: 0.13,
    springY: 2.68,
    innerApexY: 4.12,
    zFront: 0.56,
    stepDepth: 0.24,
  });
  addRadialVoussoirsAndKeystone(roadGateGroup, {
    innerHalfW: 1.82,
    radialH: 0.36,
    springY: 2.68,
    apexY: 4.42,
    zPos: 0.74,
    depth: 0.26,
    countPerSide: 8,
    withKeystone: true,
    keystoneScale: 1.06,
  });

  // 上部拱肩石墙 + 匾额雕花框 + 顶部齿饰檐口与低矮透雕女儿墙（y <= 6.18 完整让出后方玫瑰窗视野！）
  const gateHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.92, 1.12, 1.24)), chapelStoneMat);
  gateHeader.position.set(0, 5.18, 0.02);
  gateHeader.castShadow = true;
  const plaqueFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.74, 1.16, 0.16)), whiteMarbleMat);
  plaqueFrame.position.set(0, 5.20, 0.64);
  const gatePlaqueTex = createRoadGatePlaqueTex(THREE, tracker);
  const gatePlaque = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.5, 1.02)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: gatePlaqueTex,
      emissiveMap: gatePlaqueTex,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0.28,
      roughness: 0.45,
    }))
  );
  gatePlaque.position.set(0, 5.20, 0.74);
  roadGateGroup.add(gateHeader, plaqueFrame, gatePlaque);
  addDentilCorniceBand(roadGateGroup, { y: 5.76, width: 4.96, depth: 1.32, zCenter: 0.02, withParapet: true, withFinials: true });

  // 3. 门洞内部：纵深拱形通道（跨水石板道 + 弧形石拱顶 + 4 道立体石拱肋 + 4 盏暖光壁灯 + 远方官道柔和透视光幕）
  const tunnelDepth = 2.65;
  const tunnelStartZ = -0.05;
  const tunnelCenterZ = tunnelStartZ - tunnelDepth * 0.5;
  // 跨运河石板通道桥面与护石 + 桥腹拱洞
  const causewayDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.36, tunnelDepth + 0.55)), plazaFloorMat);
  causewayDeck.position.set(0, -0.17, tunnelCenterZ);
  causewayDeck.receiveShadow = true;
  [-1.56, 1.56].forEach((kx) => {
    const kerb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.16, tunnelDepth + 0.55)), whiteMarbleMat);
    kerb.position.set(kx, 0.08, tunnelCenterZ);
    roadGateGroup.add(kerb);
  });
  roadGateGroup.add(causewayDeck);

  // 纵深哥特尖拱筒形石拱顶外壳（带暖反射柔光，严禁黑洞或死板封死）
  const vaultShellGeo = makeGothicArchExtrudeGeo(1.50, 1.78, 2.68, 4.14, 4.46, tunnelDepth, 0);
  const vaultShell = new THREE.Mesh(vaultShellGeo, vaultInteriorMat);
  vaultShell.position.set(0, 0, tunnelCenterZ);
  roadGateGroup.add(vaultShell);

  // 4 道内衬立体石拱肋 + 拱顶鎏金肋结石（Transverse Vault Ribs & Bosses）
  const ribGeo = makeGothicArchExtrudeGeo(1.42, 1.56, 2.68, 4.04, 4.20, 0.16, 0.02);
  [0.12, -0.68, -1.48, -2.28].forEach((rz) => {
    const rib = new THREE.Mesh(ribGeo, whiteMarbleMat);
    rib.position.set(0, 0, rz);
    const boss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), brassGoldMat);
    boss.position.set(0, 4.04, rz);
    roadGateGroup.add(rib, boss);
  });

  // 通道内两侧壁龛与 4 盏锻铁暖光壁灯（零新增 PointLight，自发光灯芯 + 柔光光晕）
  const sconceHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd27d,
    transparent: true,
    opacity: 0.42,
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
      halo.scale.set(0.85, 0.85, 1);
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
  const tunnelVista = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.92, 3.85)), tunnelVistaMat);
  tunnelVista.position.set(0, 2.02, -2.26);
  roadGateGroup.add(tunnelVista);

  // 石拱门廊正中垂挂锻铁精雕暖灯（保留 gateLanternCoreMat 供 update 联动）
  const gateLanternChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6)), ironMat);
  gateLanternChain.position.set(0, 3.86, 0.16);
  const gateLanternCage = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.22, 0.36, 6, 1, true)), ironMat);
  gateLanternCage.position.set(0, 3.44, 0.16);
  const gateLanternCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.0,
  }));
  const gateLanternCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), gateLanternCoreMat);
  gateLanternCore.position.set(0, 3.44, 0.16);
  roadGateGroup.add(gateLanternChain, gateLanternCage, gateLanternCore);

  // 4. 北门左右对称大侧拱（Wing Side Arches at x = ±3.66，完整配备逐块放射石拱券/拱心石/三重拱线/簇柱/隅石/齿饰檐口）
  [-1, 1].forEach((side) => {
    const wg = new THREE.Group();
    wg.position.set(side * 3.66, 0, -0.32);
    // 两侧墩柱（内墩接主门后侧避让 ±2.48 挂旗，外墩收于 ±4.58 避让桥头石灯笼）
    [-0.84, 0.84].forEach((lx) => {
      const pSign = lx > 0 ? 1 : -1;
      const wpPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.36, 1.12)), plinthStoneMat);
      wpPlinth.position.set(lx, 0.18, 0);
      const wpBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 3.48, 0.96)), chapelStoneMat);
      wpBody.position.set(lx, 1.92, 0);
      wpBody.castShadow = true;
      wg.add(wpPlinth, wpBody);
      addClusteredPilasterWithCapital(wg, { x: lx, yBase: 0, height: 2.18, zPos: 0.48, scale: 0.72 });
      addQuoinCornerColumn(wg, { x: lx + pSign * 0.20, yBase: 0.36, height: 3.20, zPos: 0.44, sideSign: pSign, stepH: 0.28 });
    });
    // 侧拱三重内凹拱线 + 逐块放射状倒角拱券 + 凸雕徽章拱心石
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
      keystoneScale: 0.74,
    });
    // 侧拱顶墙 + 齿饰檐口与小尖顶 + 悬挂铁灯
    const wHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.52, 0.98)), chapelStoneMat);
    wHeader.position.set(0, 3.74, 0);
    const wVault = new THREE.Mesh(makeGothicArchExtrudeGeo(0.58, 0.78, 2.18, 3.12, 3.32, 0.94, 0), vaultInteriorMat);
    const wChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6)), ironMat);
    wChain.position.set(0, 2.94, 0);
    const wLamp = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), tunnelSconceMat);
    wLamp.position.set(0, 2.68, 0);
    wg.add(wHeader, wVault, wChain, wLamp);
    addDentilCorniceBand(wg, { y: 4.02, width: 2.26, depth: 1.04, zCenter: 0, withParapet: false, withFinials: true });
    roadGateGroup.add(wg);
  });

  // 5. 前景左右哥特侧拱精雕砌体覆装（外包前景框景，配备放射倒角拱券、徽章拱心石、簇柱柱头、交替隅石与齿饰檐口）
  [
    { x: -6.05, z: 5.75, ry: 0.56 },
    { x: 6.05, z: 5.75, ry: -0.56 },
  ].forEach((fa) => {
    const fgArch = new THREE.Group();
    fgArch.position.set(fa.x, -0.15, fa.z);
    fgArch.rotation.y = fa.ry;
    // 两侧簇柱壁柱与雕花柱头 + 墙角交替凸起隅石
    [-1.44, 1.44].forEach((px) => {
      const sideSign = px > 0 ? 1 : -1;
      addClusteredPilasterWithCapital(fgArch, { x: px, yBase: 0.08, height: 3.58, zPos: 0.30, scale: 0.88 });
      addQuoinCornerColumn(fgArch, { x: px + sideSign * 0.24, yBase: 0.14, height: 6.08, zPos: 0.26, sideSign, stepH: 0.34 });
      addQuoinCornerColumn(fgArch, { x: px + sideSign * 0.24, yBase: 0.14, height: 6.08, zPos: -0.26, sideSign, stepH: 0.34 });
    });
    // 逐块放射状 3D 倒角石拱券 + 凸雕徽章拱心石（外探 4cm 零 Z-fighting）
    addRadialVoussoirsAndKeystone(fgArch, {
      innerHalfW: 1.24,
      radialH: 0.42,
      springY: 3.65,
      apexY: 5.88,
      zPos: 0.29,
      depth: 0.20,
      countPerSide: 7,
      withKeystone: true,
      keystoneScale: 0.96,
    });
    addRadialVoussoirsAndKeystone(fgArch, {
      innerHalfW: 1.24,
      radialH: 0.42,
      springY: 3.65,
      apexY: 5.88,
      zPos: -0.29,
      depth: 0.20,
      countPerSide: 7,
      withKeystone: true,
      keystoneScale: 0.96,
    });
    // 顶部齿饰檐口与端角尖顶
    addDentilCorniceBand(fgArch, { y: 6.32, width: 3.52, depth: 0.68, zCenter: 0, withParapet: false, withFinials: true });
    group.add(fgArch);
  });

  // 维斯特利亚蓝金纹章挂旗（挂载 texLib.bannerFabric 法线 + 立体褶皱燕尾旗面 + 鎏金流苏杆与流苏）
  const bannerPivots = [];
  const bannerNormTex = texLib?.bannerFabric?.normalMap || worldTex?.normals?.tapestry || null;
  const bannerMapTex = texLib?.bannerFabric?.map || null;
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: bannerMapTex ? 0x6ea8ff : 0x1d4ed8,
    map: bannerMapTex || null,
    normalMap: bannerNormTex,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: worldTex?.roughness?.tapestry || null,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.22,
    roughness: 0.64,
    side: THREE.DoubleSide,
  }));
  const drapedBannerGeo = tracker.geo(new THREE.PlaneGeometry(0.86, 2.32, 8, 12));
  const bPos = drapedBannerGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    // 自然垂坠褶皱波浪
    const fold = Math.sin((bx / 0.43) * Math.PI * 2.5) * 0.045 * (0.35 + (1.16 - by) * 0.35);
    bPos.setZ(i, fold);
    // 燕尾下摆收切
    if (by < -0.92 && Math.abs(bx) < 0.22) {
      bPos.setY(i, by + (0.22 - Math.abs(bx)) * 1.15);
    }
  }
  bPos.needsUpdate = true;
  drapedBannerGeo.computeVertexNormals();

  [-3.8, 3.8].forEach((bx, bi) => {
    const piv = new THREE.Group();
    piv.position.set(bx, 5.25, -6.48);
    // 锻铁壁挂托臂 + 鎏金流苏横杆与双端矛尖
    const wallMount = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.12, 0.38)), ironMat);
    wallMount.position.set(0, 0.04, -0.18);
    const crossRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.18, 8)), brassGoldMat);
    crossRod.rotation.z = Math.PI * 0.5;
    [-0.62, 0.62].forEach((fx) => {
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.065, 0.16, 6)), brassGoldMat);
      tip.rotation.z = fx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      tip.position.set(fx, 0, 0);
      piv.add(tip);
    });
    const cloth = new THREE.Mesh(drapedBannerGeo, bannerMat);
    cloth.position.y = -1.18;
    const goldTrim = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.10, 2.02)), brassGoldMat);
    goldTrim.position.set(0, -1.04, 0.045);
    // 底部垂挂鎏金流苏穗
    for (let t = -3; t <= 3; t++) {
      if (t === 0) continue;
      const tassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.028, 0.20, 6)), brassGoldMat);
      tassel.position.set(t * 0.12, -2.38 + (Math.abs(t) === 1 ? 0.14 : 0), 0.02);
      piv.add(tassel);
    }
    piv.add(wallMount, crossRod, cloth, goldTrim);
    group.add(piv);
    bannerPivots.push({ piv, seed: bi * 1.7 });
  });

  /* ==========================================================================
   * 【四】东段（x: +9 ~ +24）· 白石拱桥、绿顶穹顶喷泉凉亭与 18.8m 发光四面钟楼
   * ========================================================================== */

  // 1. 精致白色石拱桥（跨过东侧运河直通喷泉凉亭与钟楼）
  const stoneBridge = H.createArchedBridge(tracker, {
    length: 7.6,
    width: 3.0,
    archHeight: 1.05,
    style: 'stone',
  });
  stoneBridge.position.set(9.6, -0.35, -4.35);
  stoneBridge.rotation.y = -0.2;
  group.add(stoneBridge);

  // 石拱桥桥头精雕白石桥墩与石灯笼
  const stoneLanterns = [];
  [
    [-11.8, -2.55],
    [-5.4, -2.55],
    [6.4, -2.55],
    [12.6, -2.55],
    [22.4, -2.1],
  ].forEach(([lx, lz]) => {
    const sl = H.createStoneLantern(tracker, { height: 1.65, color: 0xffd27d, withLight: false });
    sl.group.position.set(lx, 0, lz);
    group.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 2. 绿顶雕花穹顶喷泉凉亭（x: +15.2, z: -5.8）
  const pavilionGroup = new THREE.Group();
  pavilionGroup.position.set(15.2, 0.05, -5.8);
  group.add(pavilionGroup);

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

  // 六根白石雕花立柱 + 柱础 + 柱头 + 侧背锻铁雕花栏板
  const colRadius = 2.48;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(ang) * colRadius;
    const cz = Math.sin(ang) * colRadius;
    const colBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.26, 0.46)), whiteMarbleMat);
    colBase.position.set(cx, 0.78, cz);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.2, 3.9, 10)), whiteMarbleMat);
    shaft.position.set(cx, 2.82, cz);
    shaft.castShadow = true;
    const capital = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.3, 0.18, 0.34, 8)), whiteMarbleMat);
    capital.position.set(cx, 4.86, cz);
    pavilionGroup.add(colBase, shaft, capital);

    // 在背面和两侧柱间加装典雅白石低矮弧形栏板（保留正面通透视角）
    if (i !== 0 && i !== 1) {
      const nextAng = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
      const mx = (cx + Math.cos(nextAng) * colRadius) * 0.5;
      const mz = (cz + Math.sin(nextAng) * colRadius) * 0.5;
      const bal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.62, 0.16)), whiteMarbleMat);
      bal.position.set(mx, 1.0, mz);
      bal.rotation.y = -((ang + nextAng) * 0.5) + Math.PI * 0.5;
      pavilionGroup.add(bal);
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

  // 亭内三层雕花白石喷泉池 + 清澈波动水面
  const basinWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.58, 1.46, 0.62, 8)), whiteMarbleMat);
  basinWall.position.y = 0.96;
  const basinWaterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.48,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88,
  }));
  const basinWater = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.42, 1.42, 0.08, 16)), basinWaterMat);
  basinWater.position.y = 1.24;
  const fStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.28, 2.05, 10)), whiteMarbleMat);
  fStem.position.y = 2.02;
  const fBowl1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 0.42, 0.26, 12)), whiteMarbleMat);
  fBowl1.position.y = 1.88;
  const fBowl2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.24, 0.22, 12)), whiteMarbleMat);
  fBowl2.position.y = 2.68;
  const fNozzle = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.1,
  })));
  fNozzle.position.y = 3.18;
  pavilionGroup.add(basinWall, basinWater, fStem, fBowl1, fBowl2, fNozzle);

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

  // 喷泉 3D 抛物线喷涌水柱粒子（64 颗晶莹水珠 InstancedMesh）
  const dropCount = 64;
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.075, 6, 6));
  const dropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdbf4ff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  const dropSpecs = [];
  for (let i = 0; i < dropCount; i++) {
    dropSpecs.push({
      arm: i % 8,
      phase: (i / dropCount) + Math.random() * 0.12,
      spread: 0.82 + (i % 4) * 0.16,
    });
  }
  pavilionGroup.add(dropInst);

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

  // 喷泉凉亭银蓝点光源（PointLight #3）
  const fountainLight = new THREE.PointLight(0x7dd3fc, 2.1, 14, 1.6);
  fountainLight.position.set(0, 3.0, 0.5);
  pavilionGroup.add(fountainLight);

  // 3. 高耸发光四面钟楼（x: +19.8, z: -8.6，高达 y = 20.4！哥特尖拱钟室 + 雕花石栏杆 + 实体青铜古钟 + 立体雕花钟盘金针）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(19.8, 0.05, -8.6);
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

  // 四面巨型发光钟盘（y = 11.35）+ 立体雕花外环 + 12 枚立体鎏金时刻浮雕 + 精雕镂空立体金针
  const clockDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.clockFace(),
    emissiveMap: worldTex.clockFace(),
    emissive: new THREE.Color(0xffe9a8),
    emissiveIntensity: 1.05,
    roughness: 0.22,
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

  // 钟盘辉光光晕 Sprite
  const clockHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffe090,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clockHalo = new THREE.Sprite(clockHaloMat);
  clockHalo.position.set(0, 11.35, 2.48);
  clockHalo.scale.set(6.2, 6.2, 1);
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
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.76, 0.12, 0.34)), plinthStoneMat);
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

  // 钟楼钟盘暖金点光源（PointLight #4）
  const clockLight = new THREE.PointLight(0xffd984, 2.3, 18, 1.5);
  clockLight.position.set(0, 11.4, 3.6);
  clockGroup.add(clockLight);

  /* ==========================================================================
   * 【五】全街 9 盏铸铁双头路灯、木长椅、花坛与红蓝璀璨枫树群
   * ========================================================================== */

  // 全街 9 盏铸铁双头路灯（严格仅 3 盏启用 PointLight，总 PointLight = 4 + 3 = 7！）
  const lampSpecs = [
    { x: -21.2, z: -2.65, light: false },
    { x: -16.2, z: 2.85, light: true },   // PointLight #5
    { x: -10.5, z: -2.65, light: false },
    { x: -4.6, z: 2.85, light: true },    // PointLight #6
    { x: 4.6, z: -2.65, light: false },
    { x: 7.2, z: 2.65, light: true },     // PointLight #7（桥头波浪点灯交互主灯！）
    { x: 11.8, z: -2.65, light: false },
    { x: 17.5, z: 2.85, light: false },
    { x: 21.8, z: -2.65, light: false },
  ];
  const streetLamps = [];
  lampSpecs.forEach((ls) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 4.3,
      doubleHead: true,
      color: 0xffcf7d,
      withLight: ls.light,
    });
    lamp.group.position.set(ls.x, 0, ls.z);
    group.add(lamp.group);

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
    burstRing.position.set(ls.x, 4.42, ls.z);
    group.add(burstRing);

    streetLamps.push({ lamp, x: ls.x, z: ls.z, burstRing, burstMat, burstAge: 99 });
  });

  // 广场公园木长椅（4 座）
  [
    { x: -2.6, z: 1.95, ry: Math.PI },     // 长椅落座赏景微交互点
    { x: 3.1, z: 1.95, ry: Math.PI },
    { x: -17.6, z: 2.1, ry: Math.PI },
    { x: 14.2, z: 2.15, ry: Math.PI },
  ].forEach((bs) => {
    const bench = H.createWoodenBench(tracker, { scale: 1.04 });
    bench.position.set(bs.x, 0, bs.z);
    bench.rotation.y = bs.ry;
    group.add(bench);
  });

  // 广场带斜边石砌花池 + 多层柔光花丛（彻底删除 IcosahedronGeometry 多面体色块！）
  const planterSpecs = [
    { x: -6.2, mainHex: '#ef4444', accentHex: '#fef08a', hex3d: 0xef4444 },
    { x: 6.0,  mainHex: '#60a5fa', accentHex: '#e0f2fe', hex3d: 0x60a5fa },
    { x: 12.8, mainHex: '#c084fc', accentHex: '#fce7f3', hex3d: 0xc084fc },
    { x: -19.2, mainHex: '#fbbf24', accentHex: '#fef3c7', hex3d: 0xfbbf24 },
  ];
  const planterLathePts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.64, 0.00),
    new THREE.Vector2(0.64, 0.09),
    new THREE.Vector2(0.56, 0.14),
    new THREE.Vector2(0.58, 0.36),
    new THREE.Vector2(0.73, 0.43),
    new THREE.Vector2(0.73, 0.50),
    new THREE.Vector2(0.60, 0.50),
    new THREE.Vector2(0.57, 0.42),
  ];
  const beveledPlanterGeo = tracker.geo(new THREE.LatheGeometry(planterLathePts, 8));
  const planterCardGeo = tracker.geo(new THREE.PlaneGeometry(0.96, 0.72));
  planterSpecs.forEach((ps) => {
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, -2.35);

    const basin = new THREE.Mesh(beveledPlanterGeo, whiteMarbleMat);
    basin.castShadow = true;
    basin.receiveShadow = true;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.024, 6, 8)), brassGoldMat);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.rotation.y = Math.PI / 8;
    goldBand.position.y = 0.45;
    const soil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.54, 0.06, 8)), soilMat);
    soil.position.y = 0.44;
    pg.add(basin, goldBand, soil);

    // 6 层交叉柔光手绘花丛叶片（清澈 alphaTest 锯齿叶瓣 + 柔和自发光花晕）
    const bushTex = createFlowerBedFoliageTex(THREE, tracker, ps.mainHex, ps.accentHex);
    const bushCardMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: bushTex,
      emissive: new THREE.Color(ps.hex3d),
      emissiveIntensity: 0.14,
      transparent: true,
      alphaTest: 0.34,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }));
    for (let c = 0; c < 6; c++) {
      const ang = (c / 6) * Math.PI * 2;
      const card = new THREE.Mesh(planterCardGeo, bushCardMat);
      card.position.set(Math.cos(ang) * 0.14, 0.72 + (c % 2) * 0.06, Math.sin(ang) * 0.14);
      card.rotation.y = ang + 0.35;
      card.rotation.x = -0.14;
      pg.add(card);
    }
    // 顶部与石缘立体多瓣小花朵点缀
    const petalMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: ps.hex3d,
      emissive: new THREE.Color(ps.hex3d),
      emissiveIntensity: 0.22,
      roughness: 0.55,
    }));
    for (let fl = 0; fl < 6; fl++) {
      const a = (fl / 6) * Math.PI * 2 + 0.25;
      const r = 0.22 + (fl % 2) * 0.16;
      const fg = new THREE.Group();
      fg.position.set(Math.cos(a) * r, 0.68 + (fl % 3) * 0.09, Math.sin(a) * r);
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pt = new THREE.Mesh(petalGeo, petalMat);
        pt.position.set(Math.cos(pa) * 0.055, 0, Math.sin(pa) * 0.055);
        pt.scale.set(0.9, 0.5, 0.9);
        fg.add(pt);
      }
      pg.add(fg);
    }
    group.add(pg);
  });

  // 红蓝交错的璀璨枫树群（中远景 + 前景视差探枝）
  const trees = [];
  const treeSpecs = [
    // 西段红蓝枫林
    { x: -23.0, z: -5.4, style: 'mapleRed', scale: 1.28, seed: 1 },
    { x: -18.6, z: -5.2, style: 'mapleBlue', scale: 1.12, seed: 2 },
    { x: -11.4, z: -6.2, style: 'mapleRed', scale: 1.05, seed: 3 },
    { x: -7.0, z: -5.6, style: 'mapleBlue', scale: 1.24, seed: 4 },
    // 中段礼拜堂两侧呼应
    { x: -6.4, z: -10.8, style: 'mapleRed', scale: 1.35, seed: 5 },
    { x: 6.8, z: -5.8, style: 'mapleRed', scale: 1.18, seed: 6 },
    { x: 7.4, z: -11.2, style: 'mapleBlue', scale: 1.32, seed: 7 },
    // 东段桥畔与钟楼旁
    { x: 12.2, z: -7.8, style: 'mapleBlue', scale: 1.08, seed: 8 },
    { x: 17.6, z: -4.2, style: 'mapleRed', scale: 0.96, seed: 9 },
    { x: 23.2, z: -6.2, style: 'mapleBlue', scale: 1.26, seed: 10 },
    { x: 24.4, z: -10.5, style: 'mapleRed', scale: 1.3, seed: 11 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    tr.group.position.set(ts.x, 0, ts.z);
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

  // 2. 远方两座缓慢旋转的欧式木帆风车（含风车回廊与木格帆架，风车叶片随 windStrength 动态变速！）
  const windmillSails = [];
  function buildDistantWindmill(wx, wy, wz, sc) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.scale.setScalar(sc);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.15, 1.85, 6.2, 12)), mountainMat);
    body.position.y = 3.1;
    const gallery = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.92, 1.85, 0.24, 12)), farHillMat);
    gallery.position.y = 2.4;
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.38, 1.75, 12)), farHillMat);
    cap.position.y = 6.95;
    const winDot = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.46, 0.62)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd27d }))
    );
    winDot.position.set(0, 3.6, 1.48);
    wg.add(body, gallery, cap, winDot);

    const sailHub = new THREE.Group();
    sailHub.position.set(0, 5.65, 1.42);
    const hubCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.26, 8, 8)), darkOakMat);
    sailHub.add(hubCap);
    const sailMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbe4f0, roughness: 0.85, side: THREE.DoubleSide }));
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i / 4) * Math.PI * 2;
      const spar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 4.4, 0.12)), darkOakMat);
      spar.position.y = 2.2;
      const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.92, 3.55)), sailMat);
      cloth.position.set(0.48, 2.45, 0.04);
      arm.add(spar, cloth);
      sailHub.add(arm);
    }
    wg.add(sailHub);
    group.add(wg);
    windmillSails.push({ hub: sailHub, speed: 0.48 + (wx > 0 ? 0.12 : 0) });
  }
  buildDistantWindmill(-19.5, 2.6, -27.5, 1.25);
  buildDistantWindmill(24.8, 3.2, -31.0, 1.15);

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

  // 4. 前景视差水岸石墩铁链护栏 + 弯曲优雅木质探枝与立体锯齿叶簇花团（z: +3.5 ~ +5.4）
  const bollardGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.22, 0.72, 10));
  const bollardTopGeo = tracker.geo(new THREE.SphereGeometry(0.18, 10, 8));
  const chainMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.8 }));
  const bollardXs = [-22, -18, -14, -5.2, -1.6, 1.8, 5.4, 10.6, 14.8, 19.2, 22.8];
  bollardXs.forEach((bx, bi) => {
    const post = new THREE.Mesh(bollardGeo, whiteMarbleMat);
    post.position.set(bx, 0.36, 3.42);
    const orb = new THREE.Mesh(bollardTopGeo, whiteMarbleMat);
    orb.position.set(bx, 0.78, 3.42);
    group.add(post, orb);
    if (bi < bollardXs.length - 1) {
      const nx = bollardXs[bi + 1];
      const dist = nx - bx;
      if (dist <= 4.6) {
        const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, dist, 6)), chainMat);
        bar.rotation.z = Math.PI * 0.5;
        bar.position.set((bx + nx) * 0.5, 0.56, 3.42);
        group.add(bar);
      }
    }
  });

  // 前景两侧弯曲优雅木质探枝 + 立体锯齿枫叶簇花团（彻底删除全部 IcosahedronGeometry！）
  const fgBranches = [];
  const fgLeafCardGeo = tracker.geo(new THREE.PlaneGeometry(1.18, 1.18));
  [
    { x: -20.5, y: 1.8, z: 5.2, mainHex: '#dc2626', hiHex: '#fca5a5', blossom: '#fef3c7', dir: 1,  rz: -0.22, sc: 1.05 },
    { x: -12.6, y: 1.4, z: 5.6, mainHex: '#4f46e5', hiHex: '#a5b4fc', blossom: '#e0f2fe', dir: 1,  rz: 0.18,  sc: 0.90 },
    { x: 13.8,  y: 1.5, z: 5.5, mainHex: '#ef4444', hiHex: '#fecaca', blossom: '#fef08a', dir: -1, rz: -0.18, sc: 0.92 },
    { x: 21.2,  y: 1.9, z: 5.1, mainHex: '#3b82f6', hiHex: '#bfdbfe', blossom: '#ffffff', dir: -1, rz: 0.24,  sc: 1.08 },
  ].forEach((fb, fi) => {
    const fg = new THREE.Group();
    fg.position.set(fb.x, fb.y, fb.z);
    fg.scale.setScalar(fb.sc);

    // 优雅弯曲的主木枝 + 两条自然分杈细枝（CatmullRomCurve3 + TubeGeometry）
    const d = fb.dir;
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-d * 1.15, -0.35, 0.12),
      new THREE.Vector3(-d * 0.35, 0.08, 0.04),
      new THREE.Vector3(d * 0.42, 0.28, -0.05),
      new THREE.Vector3(d * 1.08, 0.14, -0.10),
    ]);
    const subCurveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-d * 0.18, 0.12, 0.02),
      new THREE.Vector3(d * 0.22, 0.56, -0.08),
      new THREE.Vector3(d * 0.68, 0.72, -0.14),
    ]);
    const subCurveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(d * 0.26, 0.24, -0.04),
      new THREE.Vector3(d * 0.66, -0.06, 0.06),
      new THREE.Vector3(d * 1.02, -0.22, 0.10),
    ]);
    fg.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.052, 7, false)), darkBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurveA, 10, 0.032, 6, false)), darkBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurveB, 10, 0.028, 6, false)), darkBarkMat)
    );

    // 7 组多角度错落立体锯齿枫叶簇与柔光花团（高精 alphaTest 植物卡片）
    const leafTex = createMapleBoughLeafTex(THREE, tracker, fb.mainHex, fb.hiHex, fb.blossom);
    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: leafTex,
      transparent: true,
      alphaTest: 0.36,
      roughness: 0.68,
      side: THREE.DoubleSide,
    }));
    const clusterCoords = [
      [-d * 0.45, 0.24, 0.08, 0.14, 0.2, 0.92],
      [d * 0.04,  0.46, -0.06, -0.18, -0.25, 1.04],
      [d * 0.52,  0.64, -0.14, 0.22, 0.18, 0.86],
      [d * 0.48,  0.26, 0.08, -0.12, 0.32, 1.08],
      [d * 0.94,  0.22, -0.08, 0.16, -0.28, 0.94],
      [d * 0.88, -0.14, 0.12, -0.24, 0.16, 0.82],
      [d * 0.12, -0.04, 0.14, 0.28, -0.12, 0.84],
    ];
    clusterCoords.forEach(([cx, cy, cz, rx, ry, csc], ci) => {
      const card = new THREE.Mesh(fgLeafCardGeo, leafMat);
      card.position.set(cx, cy, cz);
      card.rotation.set(rx, ry, (ci % 2 === 0 ? 0.22 : -0.26) * d);
      card.scale.setScalar(csc);
      fg.add(card);
    });

    fg.rotation.z = fb.rz;
    group.add(fg);
    fgBranches.push({ fg, baseRz: fb.rz, seed: fi * 2.3 });
  });

  /* ==========================================================================
   * 【七】额外微交互 3D 演出道具：长椅红蓝枫叶旋涡 + 运河抛币动画 + 好运星芒
   * ========================================================================== */

  // 1. 长椅落座红蓝枫叶微风旋涡（36 片交错红蓝枫叶 InstancedMesh）
  const vortexCount = 36;
  const vortexGeo = tracker.geo(new THREE.PlaneGeometry(0.36, 0.36));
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
  vortexInst.position.set(-2.6, 0.25, 1.5);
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
    '「希尔维亚！焦糖布丁刚出炉还冒着热气呢——嘘，多打包两盒藏进披风里，绝对不能被女仆长发现！」',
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

  // 为 5 个微交互创建美观的地面提示符 FloorMarker
  const interactMarkers = [];
  function addInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }

  addInteractMarker(15.5, 0.2, 0x93c5fd);
  addInteractMarker(-14.2, -1.4, 0xc084fc);
  addInteractMarker(-2.6, 1.5, 0xf87171);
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
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 6.0, x: 19.8, y: 13.5, z: -6.5 });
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
      x: -2.6,
      z: 1.5,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.benchTimer = fxState.benchTotal;
        playSfx('wind');
        water.triggerRipple(0.46, 0.42);
        triggerAtmospherePulse({ color: 0xfda4af, intensity: 4.5, x: -2.6, y: 2.5, z: 1.0 });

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
        triggerAtmospherePulse({ color: 0xffd27d, intensity: 6.5, x: 7.2, y: 4.2, z: 1.6 });

        // 按距离桥头 x = 7.2 的远近多米诺依次点亮并绽放暖金光环
        streetLamps.forEach((sl) => {
          const delay = Math.abs(sl.x - 7.2) * 0.042;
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

  // NPC 彩蛋：贝阿特丽丝
  const npcs = [
    {
      spriteId: 'beatrice',
      name: '贝阿特丽丝',
      x: -11.2,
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

    // 2. 雨天湿滑石砖动态粗糙度 + 高光薄积水响应
    plazaFloorMat.roughness = THREE.MathUtils.lerp(0.66, 0.16, rain);
    plazaFloorMat.metalness = THREE.MathUtils.lerp(0.1, 0.32, rain);
    puddleMat.opacity = 0.1 + rain * 0.52;

    // 3. 运河水面 + 贡多拉小艇轻晃
    water.update(elapsed, env);
    boatGroup.position.y = -0.44 + Math.sin(elapsed * 1.8) * 0.045;
    boatGroup.rotation.z = Math.sin(elapsed * 1.35) * 0.04;
    boatGroup.rotation.x = Math.cos(elapsed * 1.1) * 0.025;
    boatLanternMat.emissiveIntensity = 0.8 + nightWarmth * 1.3;

    // 4. 礼拜堂彩窗、玫瑰窗与暖窗联动昼夜雷电
    roseWin.update(elapsed, env);
    for (const gw of gothicWindows) gw.update(elapsed, env);
    warmWindowMat.emissiveIntensity = 0.35 + dusk * 0.8 + night * 1.35 + lightning * 0.5;
    coolWindowMat.emissiveIntensity = 0.4 + dusk * 0.45 + night * 0.85 + lightning * 0.9;
    chapelLight.intensity = 1.2 + dusk * 1.1 + night * 1.6 + lightning * 2.5 + (fxState.benchTimer > 0 ? 1.0 : 0);
    gateLanternCoreMat.emissiveIntensity = 1.0 + nightWarmth * 1.2;
    tunnelSconceMat.emissiveIntensity = 1.15 + nightWarmth * 1.15 + Math.sin(elapsed * 4.2) * 0.08;
    sconceHaloMat.opacity = THREE.MathUtils.clamp(0.24 + nightWarmth * 0.32, 0.2, 0.72);
    sanctuaryGlowMat.emissiveIntensity = 0.65 + dusk * 0.55 + night * 0.95 + lightning * 0.6;
    tunnelVistaMat.opacity = THREE.MathUtils.clamp(0.26 + (1 - night) * 0.14 + dusk * 0.10, 0.18, 0.46);
    distantGlowMat.opacity = THREE.MathUtils.clamp(0.18 + dusk * 0.52 + night * 0.78, 0.15, 0.96);

    // 5. 全街路灯、石灯笼、路灯多米诺爆发光环
    for (const sl of streetLamps) {
      sl.lamp.update(elapsed, env);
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

    // 6. 枫树群、前景枫枝、招牌、挂旗、烟囱青烟与远景风车响应风力
    for (const tr of trees) tr.update(elapsed, env);
    for (const fb of fgBranches) {
      fb.fg.rotation.z = fb.baseRz + Math.sin(elapsed * (1.5 + wind * 2.1) + fb.seed) * (0.025 + wind * 0.05);
    }
    for (const bp of bannerPivots) {
      bp.piv.rotation.x = Math.sin(elapsed * (2.2 + wind * 3.0) + bp.seed) * (0.08 + wind * 0.16);
    }
    signBoardPivot.rotation.x = Math.sin(elapsed * (1.6 + wind * 2.4)) * (0.04 + wind * 0.08);
    weatherVane.rotation.y = Math.sin(elapsed * 0.55) * 0.65 + wind * 0.8;

    for (const wm of windmillSails) {
      wm.hub.rotation.z -= dt * (wm.speed + wind * 1.35);
    }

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
    clockDialMat.emissiveIntensity = 0.72 + nightWarmth * 0.65 + chimeBoost * 1.65;
    clockHaloMat.opacity = Math.min(0.95, 0.3 + nightWarmth * 0.28 + chimeBoost * 0.52);
    const haloScale = 5.8 + chimeBoost * 3.4;
    clockHalo.scale.set(haloScale, haloScale, 1);
    clockLight.intensity = 1.6 + nightWarmth * 1.3 + chimeBoost * 3.8;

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

    // 喷泉水柱粒子（64 颗抛物线弧线，报时期间 2.4 倍冲天旋转光舞！）
    const jetHeight = 1.65 + chimeBoost * 2.45;
    const swirlSpeed = 0.35 + chimeBoost * 3.2;
    for (let i = 0; i < dropCount; i++) {
      const ds = dropSpecs[i];
      const t = (ds.phase + elapsed * (0.62 + chimeBoost * 0.58)) % 1.0;
      const ang = (ds.arm / 8) * Math.PI * 2 + elapsed * swirlSpeed + t * chimeBoost * 1.8;
      const rad = 0.12 + t * 1.15 * ds.spread;
      const y = 3.1 + Math.sin(t * Math.PI) * jetHeight - t * t * 1.85;
      dummy.position.set(Math.cos(ang) * rad, Math.max(1.25, y), Math.sin(ang) * rad);
      const sc = (0.7 + Math.sin(t * Math.PI) * 0.65) * (1 + chimeBoost * 0.55);
      dummy.scale.setScalar(sc);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      dropInst.setMatrixAt(i, dummy.matrix);
    }
    dropInst.instanceMatrix.needsUpdate = true;

    // 喷泉银蓝魔导水幕 GLSL + 升腾星环
    veilMat.uniforms.uTime.value = elapsed;
    veilMat.uniforms.uBoost.value = 0.16 + night * 0.12 + chimeBoost * 0.92;
    fountainLight.intensity = 1.5 + nightWarmth * 0.95 + chimeBoost * 4.2;
    basinWaterMat.emissiveIntensity = 0.42 + chimeBoost * 1.35;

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
      pt.mat.emissiveIntensity = 0.55 + nightWarmth * 0.45 + wave * 3.4;
      pt.group.position.y = pt.baseY + wave * 0.18;
      pt.group.rotation.y = elapsed * (0.4 + wave * 3.2);
    }
    for (const fb of fairyBulbs) {
      const shimmer = 0.7 + 0.3 * Math.sin(elapsed * 4.2 + fb.idx * 0.8);
      const wave = shopBoost * (0.5 + 0.5 * Math.sin(elapsed * 10 - fb.idx * 0.65));
      fb.mat.emissiveIntensity = (0.75 + nightWarmth * 1.0) * shimmer + wave * 2.8;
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

    // 11. 更新出口与微交互地面提示符
    for (const pm of portalMarkers) pm.update(elapsed);
    for (const im of interactMarkers) im.update(elapsed);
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
 *   - 挂载 GPT 高清手绘全景远景 assets/world3d/backdrops/town_far.webp（抬高放宽同心弧幕精确对齐地平线）
 *   - 柔和掩隐原场景 z <= -32 处与弧幕硬穿模的 5 座低模圆锥远山（绝不触碰中景建筑/出口/交互，dispose 还原）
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
  // 建筑群集群锚点：精确匹配抬高放宽后的 town_far.webp 左侧大教堂高塔、中部阶梯高架城廓、右侧坡地尖顶与风车哨塔
  const clusters = [
    // 左远方哥特大教堂与露台城廓（从北岸礼拜堂与西商铺上方壮阔透出）
    { cx: -27.5, cy: 7.4, cz: -31.2, sx: 6.8, sy: 3.4, sz: 2.2, count: 24, warmBias: 0.9 },
    { cx: -16.8, cy: 10.6, cz: -32.2, sx: 6.2, sy: 4.2, sz: 1.8, count: 28, warmBias: 0.85 },
    { cx: -11.8, cy: 13.4, cz: -33.0, sx: 4.2, sy: 2.8, sz: 1.4, count: 14, warmBias: 0.82 },
    // 中远方阶梯镇廓与拱桥高架（两侧与山墙外侧延展）
    { cx: -5.2, cy: 5.8, cz: -29.6, sx: 6.8, sy: 2.6, sz: 2.0, count: 20, warmBias: 0.88 },
    { cx: 6.4, cy: 6.4, cz: -30.2, sx: 7.2, sy: 2.9, sz: 2.0, count: 22, warmBias: 0.86 },
    // 右远方丘陵尖顶镇与雪坡风车哨塔
    { cx: 17.4, cy: 7.0, cz: -31.0, sx: 6.4, sy: 3.0, sz: 2.0, count: 22, warmBias: 0.9 },
    { cx: 28.6, cy: 8.2, cz: -29.4, sx: 6.2, sy: 3.6, sz: 2.2, count: 20, warmBias: 0.84 },
    { cx: 34.0, cy: 11.4, cz: -30.6, sx: 4.8, sy: 2.6, sz: 1.6, count: 12, warmBias: 0.88 },
    // 近远岸河畔灯火（与既有剪影屋顶/水岸衔接，z: -24.6 ~ -26.8）
    { cx: -18.5, cy: 2.6, cz: -25.2, sx: 8.8, sy: 1.3, sz: 1.2, count: 14, warmBias: 0.92 },
    { cx: 18.2, cy: 2.7, cz: -25.4, sx: 9.2, sy: 1.4, sz: 1.2, count: 14, warmBias: 0.92 },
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
 * 位于 y = -0.495, z: -15.2 ~ -34.2，通过桥洞与河道豁口无缝衔接到全景远岸
 */
function createFarCanalReflectionBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(88, 19, 1, 1));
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
        // vUv.y: 0 = 远岸(z=-34), 1 = 近岸(z=-15)
        float distFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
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
        float farHorizonBand = exp(-pow((vUv.y - 0.34) * 3.8, 2.0));
        float iceGlint = smoothstep(0.68, 0.98, 0.5 + 0.5 * sin(vWorldPos.x * 1.6 + vWorldPos.z * 3.4 - uTime * 2.2)) * farHorizonBand;

        vec3 col = mix(uWaterDeep, uSkyReflect, 0.28 + 0.36 * (1.0 - vUv.y));
        col += uWarmGlow * (shimmerLine * 0.95 + farHorizonBand * colRefl * 0.22) * uWarmStrength;
        col += uIceGlow * iceGlint * (0.28 + (1.0 - uWarmStrength) * 0.32);

        float alpha = distFade * sideFade * clamp(uOpacity * (0.58 + shimmerLine * 0.38 + farHorizonBand * 0.16), 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.495, -24.7);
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
      baseY: 13.0 + lane * 9.8 + (rng() - 0.5) * 1.8,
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
   * 1. 柔和掩隐原场景 z <= -32 处与手绘弧幕硬穿模的 5 座低模圆锥远山
   *    （严格按几何特征精确匹配，绝不触碰风车、剪影屋、中景建筑、出口与交互）
   * ========================================================================== */
  const maskedFarCones = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.position &&
        obj.position.z <= -32 &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 12
      ) {
        maskedFarCones.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（town_far.webp）
   *    基准：z = -40.8, curveRadius = 63（共享同心弧心 Z_center = +22.2）
   *    y = 7.0, width = 114, height = 44 → 远景哥特大教堂群、巍峨雪峰与雪坡风车
   *    从北岸礼拜堂与商铺屋脊之间及上方气势磅礴地巍然露出，顶缘 18% 柔雾渐隐入天空穹顶
   * ========================================================================== */
  const ARC_CENTER_Z = 22.2;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 7.0, -40.8);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/town_far.webp',
    fallbackType: 'town',
    width: 114,
    height: 44,
    curveRadius: ARC_CENTER_Z - (-40.8),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.68,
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
      yPos: 24.4,
      width: 108,
      height: 13.0,
      tex: cloudTexA,
      repeatX: 1.55,
      speed: 0.0055,
      baseOpacity: 0.42,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -35.6,
      yPos: 18.6,
      width: 104,
      height: 10.2,
      tex: cloudTexB,
      repeatX: 1.85,
      speed: 0.0085,
      baseOpacity: 0.34,
    }));
  }

  /* ==========================================================================
   * 4. 多层次低对比冰蓝 / 暮紫柔雾山脊（z: -33.6 / -29.8 / -25.8 同心弧幕）
   *    保持克制通透度，烘托远景空气透视而不遮蔽抬高后的手绘城堡与雪峰主体
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -33.6,
      yPos: 4.5,
      width: 100,
      height: 12.6,
      baseOpacity: 0.28,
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
        mistOpacity: 0.68,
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
      yPos: 3.0,
      width: 95,
      height: 9.8,
      baseOpacity: 0.26,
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
        mistOpacity: 0.74,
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
      yPos: 1.55,
      width: 88,
      height: 7.0,
      baseOpacity: 0.23,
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
        mistOpacity: 0.82,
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
   * 6. 远岸运河延伸水面与倒影光带（y = -0.495, z: -15.2 ~ -34.2）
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

  const cWaterDeepDay = new THREE.Color(0x173c74);
  const cWaterDeepDawn = new THREE.Color(0x1b3668);
  const cWaterDeepDusk = new THREE.Color(0x13274e);
  const cWaterDeepNight = new THREE.Color(0x091630);
  const cSkyReflDay = new THREE.Color(0x7eb6f0);
  const cSkyReflDawn = new THREE.Color(0xdbaeb6);
  const cSkyReflDusk = new THREE.Color(0xc98b88);
  const cSkyReflNight = new THREE.Color(0x2a467c);

  const cHazeBaseDay = new THREE.Color(0xcde2fa);
  const cHazeBaseDawn = new THREE.Color(0xebd8e2);
  const cHazeBaseDusk = new THREE.Color(0x9a8db8);
  const cHazeBaseNight = new THREE.Color(0x243b6b);
  const cHazeGlowDay = new THREE.Color(0xf4f8ff);
  const cHazeGlowDawn = new THREE.Color(0xffcfa8);
  const cHazeGlowDusk = new THREE.Color(0xffbe7d);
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

      const hazeMix = Math.min(0.45, fog * 0.34 + rain * 0.12);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.48);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.68 + sun * 0.12 - dawn * 0.04;
      const duskLit = 0.64;
      const nightLit = 0.34;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.15 - rain * 0.08);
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
      mr.mat.opacity = Math.min(0.62, mr.baseOpacity * (0.86 + fog * 0.72 + rain * 0.24) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.14 + mr.phase) * 0.45;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.22 + mr.phase) * 0.08;
    }

    // 3B. 暮光低空水平水岸金霞柔雾带更新
    const uHaze = goldenHazeBand.material.uniforms;
    uHaze.uTime.value = elapsed;
    uHaze.uWind.value = wind;
    tmpColA.copy(cHazeBaseDay);
    if (dawn > 0.01) tmpColA.lerp(cHazeBaseDawn, dawn * 0.82);
    if (dusk > 0.01) tmpColA.lerp(cHazeBaseDusk, dusk * 0.88);
    if (night > 0.01) tmpColA.lerp(cHazeBaseNight, night * 0.90);
    if (rain > 0.05) tmpColA.lerp(cRainDamp, rain * 0.25);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.40);
    uHaze.uBaseColor.value.copy(tmpColA);

    tmpColB.copy(cHazeGlowDay);
    if (dawn > 0.01) tmpColB.lerp(cHazeGlowDawn, dawn * 0.88);
    if (dusk > 0.01) tmpColB.lerp(cHazeGlowDusk, dusk * 0.92);
    if (night > 0.01) tmpColB.lerp(cHazeGlowNight, night * 0.86);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.55);
    uHaze.uGlowColor.value.copy(tmpColB);

    uHaze.uGlowMix.value = THREE.MathUtils.clamp((0.22 + dawn * 0.52 + dusk * 0.72 + night * 0.16) * (1 - rain * 0.30), 0.12, 0.92);
    uHaze.uOpacity.value = THREE.MathUtils.clamp(
      (0.16 + dawn * 0.14 + dusk * 0.20 + fog * 0.18 + rain * 0.08) * (1 - night * 0.24) + lightning * 0.14,
      0.10,
      0.46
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
 *      - 东/西拱桥桥头台阶 + 亲水石阶码头修边 + 运河水线湿痕苔带 + 暖琥珀水岸倒影微晕（零 PointLight）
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

/** 自绘运河水岸倒影波纹光晕贴图（垂直拉长碎波光晕，Node 无头环境返回 null 回退 glowDisc） */
function createWaterReflectionHaloTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 256);

  // 主体柔光椭圆
  const g = ctx.createRadialGradient(64, 128, 6, 64, 128, 120);
  g.addColorStop(0.0, 'rgba(255, 250, 232, 0.92)');
  g.addColorStop(0.32, 'rgba(255, 224, 158, 0.56)');
  g.addColorStop(0.70, 'rgba(255, 198, 120, 0.16)');
  g.addColorStop(1.0, 'rgba(255, 198, 120, 0.0)');
  ctx.save();
  ctx.translate(64, 128);
  ctx.scale(0.52, 1.0);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 横向碎波高光纹（模拟水面灯影涟漪切分）
  for (let i = 0; i < 16; i++) {
    const y = 26 + i * 13;
    const dist = Math.abs(y - 128) / 110;
    const w = (1.0 - dist * 0.72) * 42;
    const a = Math.max(0, (1.0 - dist) * 0.42);
    ctx.fillStyle = `rgba(255, 245, 214, ${a.toFixed(3)})`;
    ctx.fillRect(64 - w * 0.5, y, w, 3.2);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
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
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.66,
    metalness: 0.06,
  }));

  const quayPlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8f9db3,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughness: 0.80,
    metalness: 0.08,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2331,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x36241a,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughness: 0.86,
    metalness: 0.03,
  }));

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 1.45,
    roughness: 0.14,
  }));

  // 动画集合与可逆掩隐清单
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const waterHaloEntries = [];
  const maskedPlanterBlobs = [];

  /* ==========================================================================
   * 【一】电影级前景框景（z: 3.50 ~ 7.30，供 HD-2D 移轴虚化吃景深，严禁挡中央视野）
   * ========================================================================== */

  // 1. 左右对称斜角哥特石柱/拱角边饰框架（主景双翼 + 东西两端街景收边翼）
  //    通过局部斜角拱框锚定运河水下石墩，仅在屏幕极左右边缘与上角勾勒景深画框
  function addForegroundArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.4,
      height = 6.3,
      frameWidth = 0.40,
      depth = 0.50,
      hasSconce = true,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.15, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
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
    });
    wing.add(arch);

    // 运河水下实心石砌墩台（下探至 y = -0.95 穿入水面 -0.52，杜绝任何悬空）
    const spanW = width + frameWidth * 2 + 0.55;
    const pierBody = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.96, depth + 0.52)),
      quayPlinthMat
    );
    pierBody.position.set(0, -0.46, 0);
    pierBody.receiveShadow = true;

    const pierCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.16, 0.16, depth + 0.66)),
      porcelainMat
    );
    pierCap.position.set(0, 0.04, 0);
    pierCap.receiveShadow = true;
    wing.add(pierBody, pierCap);

    // 拱角底部低矮铸铁卷草护栏边饰（高度 0.78m，点缀底角景深虚化）
    const railTop = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width + 0.06, 0.06, 0.08)),
      ironMat
    );
    railTop.position.set(0, 0.80, 0);
    const railBot = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width + 0.06, 0.05, 0.07)),
      ironMat
    );
    railBot.position.set(0, 0.22, 0);
    wing.add(railTop, railBot);

    const scrollGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.022, 6, 14));
    const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.02, 0.60, 6));
    const count = 5;
    for (let i = 0; i < count; i++) {
      const fx = -width * 0.40 + (i / (count - 1)) * width * 0.80;
      const pk = new THREE.Mesh(picketGeo, ironMat);
      pk.position.set(fx, 0.50, 0);
      wing.add(pk);
      if (i < count - 1) {
        const sc = new THREE.Mesh(scrollGeo, ironMat);
        sc.position.set(fx + (width * 0.80) / ((count - 1) * 2), 0.52, 0);
        wing.add(sc);
      }
    }

    // 内侧柱身精致铸铁壁灯饰件（零 PointLight，纯自发光供 Bloom 柔和散景）
    if (hasSconce) {
      const innerSign = x < 0 ? 1 : -1;
      const jambX = innerSign * (width * 0.5 + frameWidth * 0.5);
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.28, 0.05, 0.05)),
        ironMat
      );
      arm.position.set(jambX - innerSign * 0.26, 2.72, depth * 0.36);
      const cap = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.14, 0.16, 6)),
        ironMat
      );
      cap.position.set(jambX - innerSign * 0.38, 2.90, depth * 0.36);
      const crystal = new THREE.Mesh(
        tracker.geo(new THREE.OctahedronGeometry(0.11, 0)),
        sconceGlowMat
      );
      crystal.position.set(jambX - innerSign * 0.38, 2.74, depth * 0.36);
      wing.add(arm, cap, crystal);
    }

    group.add(wing);
    return wing;
  }

  // 主画面左右对称前景斜角拱框（严格守在主视野外侧边缘，near/props/far 相机均无遮挡）
  addForegroundArchWing(-6.05, fgEdgeZ + 2.25, 0.56, { width: 2.4, height: 6.3, frameWidth: 0.40, depth: 0.50 });
  addForegroundArchWing(6.05, fgEdgeZ + 2.25, -0.56, { width: 2.4, height: 6.3, frameWidth: 0.40, depth: 0.50 });

  // 街区东西远端对称前景斜角拱框（漫游至西商铺或东钟楼时延续电影级画框感）
  addForegroundArchWing(-23.8, fgEdgeZ + 1.95, 0.54, { width: 2.3, height: 6.1, frameWidth: 0.36, depth: 0.46, hasSconce: false });
  addForegroundArchWing(23.8, fgEdgeZ + 1.95, -0.54, { width: 2.3, height: 6.1, frameWidth: 0.36, depth: 0.46, hasSconce: false });

  // 2. 南岸滨水铸铁卷草护栏分段（z = fgEdgeZ = 3.50，精准填补石墩间隙并避开西侧观景木挑台）
  //    采用 InstancedMesh 合批渲染，零额外 draw call 负担，下沿自然吃进移轴前景虚化
  const railBays = [
    [-21.75, -18.25],
    [-17.75, -14.25],
    [-4.95, -1.85],
    [-1.35, 1.55],
    [2.05, 5.15],
    [5.65, 10.35],
    [10.85, 14.55],
    [15.05, 18.95],
    [19.45, 22.55],
  ];

  const barTransforms = [];
  const picketTransforms = [];
  const finialTransforms = [];
  const scrollTransforms = [];
  const rosetteTransforms = [];
  const newelTransforms = [];

  const railZ = fgEdgeZ + 0.02; // 3.52，紧靠南护岸压顶外侧，不侵入步行区
  for (let b = 0; b < railBays.length; b++) {
    const [x0, x1] = railBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 顶栏、中栏、底栏三道横向铸铁线脚
    barTransforms.push({ x: mid, y: 0.80, z: railZ, sx: len, sy: 0.055, sz: 0.075 });
    barTransforms.push({ x: mid, y: 0.62, z: railZ, sx: len, sy: 0.036, sz: 0.05 });
    barTransforms.push({ x: mid, y: 0.16, z: railZ, sx: len, sy: 0.048, sz: 0.068 });

    // 两端细长铸铁立柱衔接石墩
    newelTransforms.push({ x: x0 + 0.06, y: 0.46, z: railZ });
    newelTransforms.push({ x: x1 - 0.06, y: 0.46, z: railZ });

    const pickets = Math.max(5, Math.round(len / 0.38));
    const step = (len - 0.24) / Math.max(1, pickets - 1);
    for (let i = 0; i < pickets; i++) {
      const px = x0 + 0.12 + i * step;
      picketTransforms.push({ x: px, y: 0.49, z: railZ });
      finialTransforms.push({ x: px, y: 0.875, z: railZ });

      // 栏间卷草圆环与交错鎏金星花
      if (i < pickets - 1) {
        const cx = px + step * 0.5;
        scrollTransforms.push({ x: cx, y: 0.71, z: railZ, sc: 0.72 });
        if (i % 2 === 0) {
          scrollTransforms.push({ x: cx, y: 0.39, z: railZ, sc: 1.05 });
          rosetteTransforms.push({ x: cx, y: 0.39, z: railZ + 0.015 });
        }
      }
    }
  }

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
  buildInstanced(new THREE.CylinderGeometry(0.015, 0.017, 0.66, 6), ironMat, picketTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.ConeGeometry(0.032, 0.11, 5), goldMat, finialTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.TorusGeometry(0.115, 0.016, 6, 14), ironMat, scrollTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.setScalar(it.sc);
  });
  buildInstanced(new THREE.OctahedronGeometry(0.042, 0), goldMat, rosetteTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.CylinderGeometry(0.036, 0.044, 0.86, 8), ironMat, newelTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 左右上方斜探入镜的多层手绘叶簇枝桠与花藤（H.createLayeredFoliageCluster canopy + vine）
  function addOverhangingBoughCorner({
    rootX,
    rootY,
    rootZ,
    dirSign, // +1 表示从左侧向右探入；-1 表示从右侧向左探入
    canopyStyleA,
    canopyStyleB,
    vineStyleA,
    vineStyleB,
    seedBase,
    reach = 3.55,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 写意弯曲深橡木斜枝（从画面外根部自然弯探入角）
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.45, 0.25),
      new THREE.Vector3(dirSign * reach * 0.36, 0.12, 0.05),
      new THREE.Vector3(dirSign * reach * 0.72, -0.22, -0.18),
      new THREE.Vector3(dirSign * reach, -0.44, -0.35),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.095, 7, false)),
      darkBarkMat
    );
    pivot.add(mainBranch);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.32, 0.08, 0.04),
      new THREE.Vector3(dirSign * reach * 0.62, -0.58, -0.38),
      new THREE.Vector3(dirSign * reach * 0.86, -0.92, -0.52),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.055, 6, false)),
      darkBarkMat
    );
    pivot.add(subBranch);

    // 主多层手绘枫叶冠簇（canopy）
    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleA,
      width: 2.95,
      height: 1.92,
      depth: 1.72,
      layers: 9,
      swayAmp: 0.06,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.82, -0.26, -0.22);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    // 次层撞色红/蓝枫叶簇（呼应利维莫尔镇红蓝双色枫林标志色）
    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleB,
      width: 2.25,
      height: 1.52,
      depth: 1.45,
      layers: 7,
      swayAmp: 0.065,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.48, -0.68, -0.44);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    // 垂落紫藤/蔷薇/常春藤花藤（vine，自枝头自然垂挂于画框角）
    const vineA = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleA,
      width: 1.58,
      height: 2.38,
      depth: 0.52,
      layers: 6,
      swayAmp: 0.075,
      seed: seedBase + 3,
      withShadow: false,
    });
    vineA.position.set(dirSign * reach * 0.90, -0.22, -0.34);
    pivot.add(vineA);
    foliageAnimators.push(vineA);

    const vineB = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleB,
      width: 1.28,
      height: 2.08,
      depth: 0.42,
      layers: 5,
      swayAmp: 0.068,
      seed: seedBase + 4,
      withShadow: false,
    });
    vineB.position.set(dirSign * reach * 0.56, -0.64, -0.50);
    pivot.add(vineB);
    foliageAnimators.push(vineB);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.73, dirSign });
  }

  // 主画面左上角（红枫 + 蓝枫 + 紫藤 + 常春藤）与右上角（蓝枫 + 红枫 + 紫藤 + 蔷薇藤）
  addOverhangingBoughCorner({
    rootX: -7.95,
    rootY: 6.45,
    rootZ: fgEdgeZ + 3.45,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'mapleBlue',
    vineStyleA: 'wisteria',
    vineStyleB: 'ivy',
    seedBase: 101,
    reach: 3.65,
  });
  addOverhangingBoughCorner({
    rootX: 7.95,
    rootY: 6.45,
    rootZ: fgEdgeZ + 3.45,
    dirSign: -1,
    canopyStyleA: 'mapleBlue',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'wisteria',
    vineStyleB: 'rose',
    seedBase: 201,
    reach: 3.65,
  });

  // 街区远西与远东漫游角落探枝与垂藤（搭配远端前景哥特拱框）
  addOverhangingBoughCorner({
    rootX: -25.6,
    rootY: 6.15,
    rootZ: fgEdgeZ + 2.45,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'mapleBlue',
    vineStyleA: 'wisteria',
    vineStyleB: 'ivy',
    seedBase: 301,
    reach: 3.1,
  });
  addOverhangingBoughCorner({
    rootX: 25.6,
    rootY: 6.15,
    rootZ: fgEdgeZ + 2.45,
    dirSign: -1,
    canopyStyleA: 'mapleBlue',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 401,
    reach: 3.1,
  });

  // 前景石墩底角低矮花灌丛（高度 < 1.05m，柔化拱柱脚缘吃前景底角景深）
  [
    { x: -5.35, z: fgEdgeZ + 1.65, style: 'frostBloom', seed: 501 },
    { x: 5.35, z: fgEdgeZ + 1.65, style: 'rose', seed: 502 },
  ].forEach((fb) => {
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fb.style,
      width: 1.48,
      height: 0.98,
      depth: 1.15,
      layers: 6,
      swayAmp: 0.04,
      seed: fb.seed,
      withShadow: false,
    });
    bush.position.set(fb.x, -0.10, fb.z);
    group.add(bush);
    foliageAnimators.push(bush);
  });

  /* ==========================================================================
   * 【二】中景滨水建筑与湿石路面精修（4 处高反光有机积水 + 哥特拱窗 + 纹章旗 + 阴影 + 微尘）
   * ========================================================================== */

  // 1. 滨水石堤与主街 4 处高反光有机积水倒影滩（严避 4 处出口与中央八角星盘地徽）
  const puddleConfigs = [
    { x: -4.15, z: -1.35, rx: 1.72, rz: 0.92, col: 0x99c4f2, baseOp: 0.72, seed: 11 },
    { x: 3.95, z: 0.58, rx: 1.64, rz: 0.88, col: 0x96c2f0, baseOp: 0.70, seed: 23 },
    { x: -13.15, z: 1.18, rx: 1.82, rz: 0.95, col: 0xb7b2ee, baseOp: 0.68, seed: 37 },
    { x: 10.55, z: -0.92, rx: 1.78, rz: 0.94, col: 0x8fc4f0, baseOp: 0.72, seed: 51 },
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
      y: 0.024, // 略高于旧圆洼 0.018，零 Z-fighting
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. 北岸礼拜堂 / 石拱门廊 / 商铺 / 石桥 / 钟楼 斜角哥特拱窗框（H.createExtrudedGothicArch）
  const facadeArches = [
    // (a) 北境官道石拱门廊南立面（拱顶精准收于匾额 y = 4.45 下沿，绝不遮挡匾额文字）
    {
      x: 0, y: 0.02, z: -2.72, ry: 0,
      opts: { width: 2.92, height: 4.36, frameWidth: 0.28, depth: 0.24, springRatio: 0.64, tracery: false, pillarBases: true, withShadow: true, color: 0xebf2fb, accentColor: 0xe6c36c },
    },
    // (b) 哥特礼拜堂正门外重精雕尖拱门套（完整外包既有圆拱，形成多层纵深大教堂券门）
    {
      x: 0, y: 0.36, z: -6.48, ry: 0,
      opts: { width: 3.65, height: 5.55, frameWidth: 0.32, depth: 0.50, springRatio: 0.56, tracery: false, pillarBases: true, color: 0xecf2fa, accentColor: 0xe8c776 },
    },
    // (c) 哥特礼拜堂左右 4 扇彩窗外重斜角石拱窗套（完整外包既有窗框与拱冠，零重叠零穿模）
    {
      x: -5.0, y: 4.18, z: -6.52, ry: 0,
      opts: { width: 2.18, height: 5.88, frameWidth: 0.25, depth: 0.44, springRatio: 0.72, tracery: false, pillarBases: true, color: 0xe7eff9, accentColor: 0xe8c776 },
    },
    {
      x: 5.0, y: 4.18, z: -6.52, ry: 0,
      opts: { width: 2.18, height: 5.88, frameWidth: 0.25, depth: 0.44, springRatio: 0.72, tracery: false, pillarBases: true, color: 0xe7eff9, accentColor: 0xe8c776 },
    },
    {
      x: -5.0, y: 0.96, z: -6.54, ry: 0,
      opts: { width: 1.98, height: 3.32, frameWidth: 0.21, depth: 0.38, springRatio: 0.66, tracery: false, pillarBases: true, color: 0xe7eff9, accentColor: 0xe8c776 },
    },
    {
      x: 5.0, y: 0.96, z: -6.54, ry: 0,
      opts: { width: 1.98, height: 3.32, frameWidth: 0.21, depth: 0.38, springRatio: 0.66, tracery: false, pillarBases: true, color: 0xe7eff9, accentColor: 0xe8c776 },
    },
    // (d) 西段《月堇甜点魔导铺》正门尖拱石框 + 二层中窗拱框
    {
      x: -12.25, y: 0.08, z: -4.52, ry: 0,
      opts: { width: 1.24, height: 2.52, frameWidth: 0.17, depth: 0.26, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xe8dfd0, accentColor: 0xe6c36c },
    },
    {
      x: -14.6, y: 4.10, z: -4.34, ry: 0,
      opts: { width: 1.18, height: 1.68, frameWidth: 0.14, depth: 0.20, springRatio: 0.58, tracery: false, pillarBases: false, color: 0xe8dfd0, accentColor: 0xe6c36c },
    },
    // (e) 西段钟表小塔楼二层花窗格哥特拱框 + 书屋花艺阁底层双拱窗框
    {
      x: -10.1, y: 4.38, z: -6.68, ry: 0,
      opts: { width: 1.08, height: 1.74, frameWidth: 0.15, depth: 0.22, springRatio: 0.58, tracery: true, pillarBases: false, color: 0xdbe5f2, accentColor: 0xe8c776 },
    },
    {
      x: -22.75, y: 0.98, z: -5.54, ry: 0,
      opts: { width: 1.04, height: 1.62, frameWidth: 0.14, depth: 0.20, springRatio: 0.60, tracery: false, pillarBases: false, color: 0xe5ddd0, accentColor: 0xe6c36c },
    },
    {
      x: -20.05, y: 0.98, z: -5.54, ry: 0,
      opts: { width: 1.04, height: 1.62, frameWidth: 0.14, depth: 0.20, springRatio: 0.60, tracery: false, pillarBases: false, color: 0xe5ddd0, accentColor: 0xe6c36c },
    },
    // (f) 东段白石拱桥桥腹尖拱石劵立面（紧贴桥底 y = -0.64 ~ +0.62，彻底消除桥下空薄感）
    {
      x: 9.33, y: -0.64, z: -3.02, ry: -0.20,
      opts: { width: 5.10, height: 1.26, frameWidth: 0.28, depth: 0.42, springRatio: 0.35, tracery: false, pillarBases: false, color: 0xe3ecf7, accentColor: 0xe8c776 },
    },
    // (g) 东段钟楼中层细长彩窗花饰哥特尖拱框
    {
      x: 19.8, y: 3.28, z: -6.44, ry: 0,
      opts: { width: 1.24, height: 3.02, frameWidth: 0.20, depth: 0.32, springRatio: 0.66, tracery: true, pillarBases: true, color: 0xe6eef8, accentColor: 0xe8c776 },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 东段白石拱桥与西段深木拱桥水下桥墩台（夯实桥头落地感）
  const bridgeAbutments = [
    { x: 6.08, z: -3.52, ry: -0.20, mat: porcelainMat },
    { x: 13.08, z: -4.92, ry: -0.20, mat: porcelainMat },
    { x: -12.02, z: -3.68, ry: 0.22, mat: quayPlinthMat },
    { x: -5.18, z: -5.18, ry: 0.22, mat: quayPlinthMat },
  ];
  const abutGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.92, 3.28));
  const abutCapGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.14, 3.42));
  for (let i = 0; i < bridgeAbutments.length; i++) {
    const ba = bridgeAbutments[i];
    const ag = new THREE.Group();
    ag.position.set(ba.x, -0.52, ba.z);
    ag.rotation.y = ba.ry;
    const body = new THREE.Mesh(abutGeo, ba.mat);
    const cap = new THREE.Mesh(abutCapGeo, porcelainMat);
    cap.position.y = 0.48;
    ag.add(body, cap);
    group.add(ag);
  }

  /* ==========================================================================
   * 【二B】R6–R10 建筑解积木精雕：
   *   1. 4 座白色八角花盆低模绿球可逆掩隐 + 手绘多层花丛与垂藤精装替换
   *   2. 礼拜堂/商铺屋檐哥特垂饰托架、桥头石垛精雕帽饰、窗台花槽垂藤
   *   3. 东/西拱桥桥头石阶、运河亲水石阶码头修边与水线湿痕苔带
   *   4. 运河水岸暖琥珀/冰蓝倒影微晕（零 PointLight）
   * ========================================================================== */

  // 1. 可逆隐藏 scenes/town.js 中 4 座白色八角花盆上方突兀的绿色低模球与顶花球（8 个 IcosahedronGeometry）
  const planterCoords = [
    { x: -19.2, z: -2.35, bush: 'rose', flower: 'wisteria', vine: 'ivy', seed: 711 },
    { x: -6.2,  z: -2.35, bush: 'frostBloom', flower: 'rose', vine: 'wisteria', seed: 721 },
    { x: 6.0,   z: -2.35, bush: 'wisteria', flower: 'frostBloom', vine: 'ivy', seed: 731 },
    { x: 12.8,  z: -2.35, bush: 'rose', flower: 'frostBloom', vine: 'wisteria', seed: 741 },
  ];

  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const obj = ch[i];
      if (!obj || !obj.isMesh || !obj.geometry || !obj.position) continue;
      const gType = obj.geometry.type;
      if (gType !== 'IcosahedronGeometry' && gType !== 'SphereGeometry' && gType !== 'DodecahedronGeometry') continue;
      if (Math.abs(obj.position.z - (-2.35)) > 0.25) continue;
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

  // 在原位换装暗土圆盘 + 双层手绘花灌丛 + 绕盆垂藤，彻底消除塑料绿球感
  const planterSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c2017,
    roughness: 0.96,
    metalness: 0.02,
  }));
  const planterSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.61, 0.56, 0.06, 8));
  const planterGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.64, 0.024, 6, 8));
  planterGoldRingGeo.rotateX(Math.PI * 0.5);
  planterGoldRingGeo.rotateY(Math.PI / 8);

  for (let i = 0; i < planterCoords.length; i++) {
    const pc = planterCoords[i];
    const pg = new THREE.Group();
    pg.position.set(pc.x, 0.45, pc.z);

    const soil = new THREE.Mesh(planterSoilGeo, planterSoilMat);
    const rim = new THREE.Mesh(planterGoldRingGeo, goldMat);
    rim.position.y = 0.015;
    pg.add(soil, rim);

    const baseBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: pc.bush,
      width: 1.24,
      height: 0.64,
      depth: 1.18,
      layers: 6,
      swayAmp: 0.042,
      seed: pc.seed,
      withShadow: false,
    });
    baseBush.position.set(0, 0.02, 0);

    const topBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: pc.flower,
      width: 1.06,
      height: 0.60,
      depth: 1.02,
      layers: 6,
      swayAmp: 0.048,
      seed: pc.seed + 3,
      withShadow: false,
    });
    topBloom.position.set(0, 0.16, 0.02);

    // 环绕花盆南侧与两侧披垂的细碎垂藤（柔化白色八角花盆石沿）
    const frontVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: pc.vine,
      width: 0.96,
      height: 0.42,
      depth: 0.16,
      layers: 4,
      swayAmp: 0.052,
      seed: pc.seed + 5,
      withShadow: false,
    });
    frontVine.position.set(0, 0.05, 0.54);

    const sideVineL = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: pc.vine,
      width: 0.66,
      height: 0.38,
      depth: 0.14,
      layers: 3,
      swayAmp: 0.048,
      seed: pc.seed + 7,
      withShadow: false,
    });
    sideVineL.position.set(-0.52, 0.04, 0.12);
    sideVineL.rotation.y = -Math.PI * 0.42;

    const sideVineR = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: pc.vine,
      width: 0.66,
      height: 0.38,
      depth: 0.14,
      layers: 3,
      swayAmp: 0.048,
      seed: pc.seed + 9,
      withShadow: false,
    });
    sideVineR.position.set(0.52, 0.04, 0.12);
    sideVineR.rotation.y = Math.PI * 0.42;

    pg.add(baseBush, topBloom, frontVine, sideVineL, sideVineR);
    group.add(pg);
    foliageAnimators.push(baseBush, topBloom, frontVine, sideVineL, sideVineR);
  }

  // 2. 礼拜堂屋檐哥特垂饰托架 + 扶壁腰线线脚 + 桥头石垛精雕帽饰（InstancedMesh 合批）
  const corbelXs = [-6.0, -5.2, -4.4, -2.3, -1.5, -0.7, 0.0, 0.7, 1.5, 2.3, 4.4, 5.2, 6.0];
  const corbelBlockTransforms = [];
  const corbelDropTransforms = [];
  const corbelBeadTransforms = [];
  for (let i = 0; i < corbelXs.length; i++) {
    const cx = corbelXs[i];
    corbelBlockTransforms.push({ x: cx, y: 11.24, z: -6.62, sx: 0.26, sy: 0.34, sz: 0.42 });
    corbelDropTransforms.push({ x: cx, y: 10.94, z: -6.58, sc: 1.0 });
    corbelBeadTransforms.push({ x: cx, y: 10.72, z: -6.58, sc: 1.0 });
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

  // 桥头 4 处石垛精雕哥特帽饰（紧邻东白石桥与西木桥护岸垛角，不挡人行道）
  const pierCapSpecs = [
    { x: -11.8, z: -2.96 },
    { x: -5.4,  z: -2.96 },
    { x: 6.4,   z: -2.96 },
    { x: 12.6,  z: -2.96 },
  ];
  const stonePierPedGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.26, 0.62));
  const stonePierCrownGeo = tracker.geo(new THREE.ConeGeometry(0.32, 0.36, 4));
  const stonePierGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.08, 0));
  for (let i = 0; i < pierCapSpecs.length; i++) {
    const sp = pierCapSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0.08, sp.z);
    const ped = new THREE.Mesh(stonePierPedGeo, porcelainMat);
    ped.position.y = 0.06;
    const crownL = new THREE.Mesh(stonePierCrownGeo, porcelainMat);
    crownL.rotation.y = Math.PI * 0.25;
    crownL.position.set(-0.34, 0.26, 0);
    const crownR = crownL.clone();
    crownR.position.x = 0.34;
    const gemL = new THREE.Mesh(stonePierGemGeo, goldMat);
    gemL.position.set(-0.34, 0.48, 0);
    const gemR = gemL.clone();
    gemR.position.x = 0.34;
    pg.add(ped, crownL, crownR, gemL, gemR);
    group.add(pg);
  }

  // 北岸商铺二层窗台花槽垂藤（月堇铺 3 窗 + 西书屋 2 窗 + 钟表小塔楼 1 窗）
  const windowVineSpecs = [
    { x: -16.65, y: 4.02, z: -4.16, w: 1.08, h: 0.72, style: 'wisteria', seed: 761 },
    { x: -14.60, y: 4.02, z: -4.16, w: 1.14, h: 0.84, style: 'ivy',      seed: 762 },
    { x: -12.55, y: 4.02, z: -4.16, w: 1.08, h: 0.72, style: 'wisteria', seed: 763 },
    { x: -22.75, y: 3.98, z: -5.36, w: 0.96, h: 0.68, style: 'rose',     seed: 764 },
    { x: -20.05, y: 3.98, z: -5.36, w: 0.96, h: 0.68, style: 'ivy',      seed: 765 },
    { x: -10.10, y: 4.40, z: -6.58, w: 0.92, h: 0.74, style: 'ivy',      seed: 766 },
  ];
  for (let i = 0; i < windowVineSpecs.length; i++) {
    const wv = windowVineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: wv.style,
      width: wv.w,
      height: wv.h,
      depth: 0.18,
      layers: 4,
      swayAmp: 0.056,
      seed: wv.seed,
      withShadow: false,
    });
    vine.position.set(wv.x, wv.y, wv.z);
    group.add(vine);
    foliageAnimators.push(vine);
  }

  // 3. 东/西拱桥桥头台阶 + 运河亲水石阶修边 + 全线水线湿痕苔带
  function buildBridgeEndSteps({ x, z, ry, width, mat, cheekMat, dirSign }) {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = ry;
    for (let s = 0; s < 3; s++) {
      const stepW = width + 0.18 + s * 0.14;
      const stepH = 0.095;
      const stepD = 0.34;
      const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stepW, stepH, stepD)), mat);
      step.position.set(dirSign * (0.20 + s * 0.28), 0.14 - s * 0.055, 0);
      step.rotation.y = Math.PI * 0.5;
      step.receiveShadow = true;
      sg.add(step);
    }
    // 两侧斜切护缘石墩
    [-width * 0.52, width * 0.52].forEach((cz) => {
      const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.28, 0.22)), cheekMat);
      cheek.position.set(dirSign * 0.42, 0.12, cz);
      sg.add(cheek);
    });
    group.add(sg);
  }
  // 东段白石拱桥南/北两桥头石阶
  buildBridgeEndSteps({ x: 6.12,  z: -3.28, ry: -0.20, width: 2.95, mat: porcelainMat, cheekMat: quayPlinthMat, dirSign: -1 });
  buildBridgeEndSteps({ x: 13.06, z: -4.96, ry: -0.20, width: 2.95, mat: porcelainMat, cheekMat: quayPlinthMat, dirSign: 1 });
  // 西段深木拱桥南/北两桥头踏步
  buildBridgeEndSteps({ x: -12.02, z: -3.38, ry: 0.22, width: 3.05, mat: darkBarkMat, cheekMat: quayPlinthMat, dirSign: -1 });
  buildBridgeEndSteps({ x: -5.18,  z: -5.16, ry: 0.22, width: 3.05, mat: darkBarkMat, cheekMat: quayPlinthMat, dirSign: 1 });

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
    roughness: 0.24,
    metalness: 0.10,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const waterlineSpecs = [
    { x: 0,     y: -0.34, z: 3.57,  w: 54.0, h: 0.48, ry: 0 },
    { x: 0,     y: -0.34, z: -3.17, w: 54.0, h: 0.48, ry: Math.PI },
    { x: -18.8, y: -0.34, z: -5.66, w: 16.5, h: 0.48, ry: 0 },
    { x: 0,     y: -0.34, z: -5.66, w: 17.2, h: 0.48, ry: 0 },
    { x: 17.6,  y: -0.34, z: -4.66, w: 17.8, h: 0.48, ry: 0 },
  ];
  for (let i = 0; i < waterlineSpecs.length; i++) {
    const ws = waterlineSpecs[i];
    const strip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ws.w, ws.h)), waterlineMat);
    strip.position.set(ws.x, ws.y, ws.z);
    if (ws.ry) strip.rotation.y = ws.ry;
    group.add(strip);
  }

  // 4. 运河暖琥珀与冰蓝水岸倒影微晕（纯自发光波纹贴花，零 PointLight！）
  const waterHaloTex = createWaterReflectionHaloTex(THREE, tracker)
    || (worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null);
  const waterHaloGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  waterHaloGeo.rotateX(-Math.PI * 0.5);

  const waterHaloSpecs = [
    // 北岸水渠倒影微晕（对应商铺橱窗、木桥灯、礼拜堂彩窗、白石桥、喷泉凉亭与钟楼）
    { x: -19.2, z: -4.35, sx: 2.2, sz: 3.1, col: 0xffc970, baseOp: 0.24, warm: true,  phase: 0.4 },
    { x: -14.6, z: -4.20, sx: 3.2, sz: 3.6, col: 0xe6b8ff, baseOp: 0.26, warm: true,  phase: 1.1 },
    { x: -8.6,  z: -4.35, sx: 2.5, sz: 3.2, col: 0xffc86b, baseOp: 0.24, warm: true,  phase: 1.9 },
    { x: -4.8,  z: -4.35, sx: 2.4, sz: 3.4, col: 0x93c5fd, baseOp: 0.26, warm: false, phase: 2.6 },
    { x: 0.0,   z: -4.25, sx: 3.0, sz: 3.5, col: 0xffd27d, baseOp: 0.28, warm: true,  phase: 3.2 },
    { x: 4.8,   z: -4.35, sx: 2.4, sz: 3.4, col: 0x93c5fd, baseOp: 0.26, warm: false, phase: 4.0 },
    { x: 9.6,   z: -4.25, sx: 2.8, sz: 3.4, col: 0xffca72, baseOp: 0.24, warm: true,  phase: 4.7 },
    { x: 15.2,  z: -4.10, sx: 3.4, sz: 3.4, col: 0x7dd3fc, baseOp: 0.28, warm: false, phase: 5.3 },
    { x: 19.8,  z: -4.15, sx: 3.1, sz: 3.8, col: 0xffd67a, baseOp: 0.28, warm: true,  phase: 6.1 },
    // 南岸水渠路灯倒影微晕
    { x: -16.2, z: 4.45,  sx: 2.2, sz: 2.8, col: 0xffc86b, baseOp: 0.24, warm: true,  phase: 0.9 },
    { x: -4.6,  z: 4.45,  sx: 2.4, sz: 2.9, col: 0xffc86b, baseOp: 0.25, warm: true,  phase: 2.1 },
    { x: 7.2,   z: 4.45,  sx: 2.4, sz: 2.9, col: 0xffcf74, baseOp: 0.26, warm: true,  phase: 3.8 },
    { x: 12.45, z: 4.45,  sx: 2.0, sz: 2.6, col: 0xffc86b, baseOp: 0.22, warm: true,  phase: 5.0 },
    { x: 17.5,  z: 4.45,  sx: 2.2, sz: 2.8, col: 0xffc86b, baseOp: 0.22, warm: true,  phase: 5.9 },
  ];

  for (let i = 0; i < waterHaloSpecs.length; i++) {
    const wh = waterHaloSpecs[i];
    const hMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: waterHaloTex,
      color: wh.col,
      transparent: true,
      opacity: wh.baseOp,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hMesh = new THREE.Mesh(waterHaloGeo, hMat);
    hMesh.position.set(wh.x, -0.478, wh.z);
    hMesh.scale.set(wh.sx, 1, wh.sz);
    group.add(hMesh);
    waterHaloEntries.push({
      mesh: hMesh,
      mat: hMat,
      baseX: wh.x,
      sx: wh.sx,
      sz: wh.sz,
      baseOp: wh.baseOp,
      warm: wh.warm,
      phase: wh.phase,
    });
  }

  // 3. 悬垂皇家蓝/暖金商铺与礼拜堂纹章旗帜（H.createDrapedFabricBanner，避开既有 ±3.8 旗）
  const bannerConfigs = [
    // 礼拜堂外侧扶壁（皇家蓝 + 冰晶八芒星纹章）
    { x: -6.8, y: 7.65, z: -5.92, ry: 0, w: 1.02, h: 3.10, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: true },
    { x: 6.8, y: 7.65, z: -5.92, ry: 0, w: 1.02, h: 3.10, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: true },
    // 礼拜堂内侧扶壁（深钴蓝 + 皇家盾徽）
    { x: -3.2, y: 6.75, z: -6.12, ry: 0, w: 0.88, h: 2.75, p: '#1e40af', a: '#f0cf7b', emblem: 'crest', fringe: true },
    { x: 3.2, y: 6.75, z: -6.12, ry: 0, w: 0.88, h: 2.75, p: '#1e40af', a: '#f0cf7b', emblem: 'crest', fringe: true },
    // 北境官道石拱门廊外侧（皇家蓝 + 鸢尾金纹）
    { x: -2.48, y: 3.96, z: -3.05, ry: -0.14, w: 0.62, h: 2.02, p: '#1658eb', a: '#e8c776', emblem: 'fleur', fringe: true },
    { x: 2.48, y: 3.96, z: -3.05, ry: 0.14, w: 0.62, h: 2.02, p: '#1658eb', a: '#e8c776', emblem: 'fleur', fringe: true },
    // 西段商铺暖金/靛蓝商铺纹章旗
    { x: -18.08, y: 6.00, z: -4.34, ry: 0, w: 0.78, h: 2.15, p: '#3730a3', a: '#f3d17c', emblem: 'fleur', fringe: true },
    { x: -18.72, y: 5.45, z: -5.38, ry: 0, w: 0.74, h: 1.98, p: '#b7802e', a: '#fef3c7', emblem: 'crest', fringe: false },
    { x: -8.36, y: 6.30, z: -6.68, ry: 0, w: 0.72, h: 2.20, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false },
    // 东段钟楼双侧皇家蓝纹章垂旗
    { x: 17.62, y: 9.10, z: -6.38, ry: 0, w: 0.80, h: 2.85, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false },
    { x: 21.98, y: 9.10, z: -6.38, ry: 0, w: 0.80, h: 2.85, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = H.createDrapedFabricBanner(tracker, {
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
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.85 });
  }

  // 东段石桥东西两端独立锻铁旗杆 + 暖金/皇家蓝桥头迎风旗（坐落在北护岸外缘 z = -3.14，绝不挡路）
  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.052, 3.85, 8));
  const poleBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 8));
  const poleTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  [
    { x: 5.55, z: -3.12, p: '#c28b34', a: '#fff3c4', emblem: 'fleur' },
    { x: 13.35, z: -3.12, p: '#1658eb', a: '#e8c776', emblem: 'crystal' },
  ].forEach((bp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(bp.x, 0, bp.z);
    const pole = new THREE.Mesh(poleGeo, ironMat);
    pole.position.y = 1.92;
    const base = new THREE.Mesh(poleBaseGeo, porcelainMat);
    base.position.y = 0.12;
    const tip = new THREE.Mesh(poleTipGeo, goldMat);
    tip.position.y = 3.92;
    pg.add(pole, base, tip);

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
    b.position.set(0, 3.58, 0.12);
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
  addShadow(15.2, northBankY, -5.8, 7.6, 7.6, 0.34, 'oval'); // 绿顶喷泉凉亭八角基座
  addShadow(19.8, northBankY, -6.12, 5.9, 2.05, 0.44, 'rect'); // 钟楼塔基墙脚

  // 主街道石堤接触阴影（路面 y = 0.0，贴花设在 0.011）
  const deckY = 0.011;
  // 北境石拱门廊双墩
  addShadow(-1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  addShadow(1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  // 5 处桥头石灯笼与桥台端角
  [[-11.8, -2.55], [-5.4, -2.55], [6.4, -2.55], [12.6, -2.55], [22.4, -2.1]].forEach(([lx, lz]) => {
    addShadow(lx, deckY, lz, 1.32, 1.32, 0.40, 'oval');
  });
  // 4 座广场公园长椅
  [[-2.6, 1.95], [3.1, 1.95], [-17.6, 2.1], [14.2, 2.15]].forEach(([bx, bz]) => {
    addShadow(bx, deckY, bz, 2.45, 1.18, 0.38, 'rect');
  });
  // 4 座石雕花坛
  [-6.2, 6.0, 12.8, -19.2].forEach((fx) => addShadow(fx, deckY, -2.35, 1.65, 1.65, 0.40, 'oval'));
  // 9 盏铸铁双头路灯底座
  [
    [-21.2, -2.65], [-16.2, 2.85], [-10.5, -2.65], [-4.6, 2.85],
    [4.6, -2.65], [7.2, 2.65], [11.8, -2.65], [17.5, 2.85], [21.8, -2.65],
  ].forEach(([lx, lz]) => addShadow(lx, deckY, lz, 1.04, 1.04, 0.36, 'oval'));
  // 西侧露天茶歇圆桌与橡木桶
  addShadow(-16.8, deckY, -2.15, 2.45, 1.65, 0.38, 'oval');
  addShadow(-17.9, deckY, -2.18, 1.32, 1.12, 0.36, 'oval');
  addShadow(-11.9, deckY, -2.28, 0.96, 0.96, 0.36, 'oval');

  // R6–R10 补全所有遗漏构件的接触阴影（彻底去悬浮）
  // 东段桥头 2 根独立锻铁旗杆底座
  addShadow(5.55, deckY, -3.04, 0.78, 0.78, 0.38, 'oval');
  addShadow(13.35, deckY, -3.04, 0.78, 0.78, 0.38, 'oval');
  // 南岸 11 根白石护栏立墩脚部
  [-22, -18, -14, -5.2, -1.6, 1.8, 5.4, 10.6, 14.8, 19.2, 22.8].forEach((bx) => {
    addShadow(bx, deckY, 3.26, 0.72, 0.68, 0.36, 'oval');
  });
  // 西侧观景木挑台 5 根立柱脚部
  for (let i = -2; i <= 2; i++) {
    addShadow(-8.6 + i * 0.95, deckY, 3.18, 0.56, 0.54, 0.36, 'rect');
  }
  // 东/西拱桥南口桥头石阶与桥垛端角
  addShadow(-12.02, deckY, -2.92, 1.85, 0.92, 0.38, 'rect');
  addShadow(-5.40,  deckY, -2.92, 1.25, 0.84, 0.36, 'rect');
  addShadow(6.12,   deckY, -2.92, 1.90, 0.96, 0.38, 'rect');
  addShadow(12.60,  deckY, -2.92, 1.25, 0.84, 0.36, 'rect');
  // 北岸商铺门阶角、书屋墙阶角、礼拜堂石阶端角
  addShadow(-12.25, northBankY, -4.46, 1.65, 0.92, 0.40, 'rect');
  addShadow(-22.75, northBankY, -5.52, 1.38, 0.78, 0.36, 'rect');
  addShadow(-20.05, northBankY, -5.52, 1.38, 0.78, 0.36, 'rect');
  addShadow(-2.95,  northBankY, -6.22, 1.45, 1.85, 0.40, 'rect');
  addShadow(2.95,   northBankY, -6.22, 1.45, 1.85, 0.40, 'rect');
  // 北岸实体台地上的红蓝枫树脚部接触阴影（严格仅覆盖落在北岸石台上的树位）
  [
    [-23.0, -5.85], [-18.6, -5.85], [-11.4, -6.20], [-6.4, -10.80],
    [6.8, -5.80], [7.4, -11.20], [12.2, -7.80], [23.2, -6.20],
  ].forEach(([tx, tz]) => {
    addShadow(tx, northBankY, tz, 1.45, 1.35, 0.36, 'oval');
  });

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

  /* ==========================================================================
   * 【三】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */

  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景壁灯宝石随昼夜雷电柔和呼吸
    sconceGlowMat.emissiveIntensity = 0.75 + dusk * 0.85 + night * 1.45 + lightning * 0.9
      + Math.sin(elapsed * 2.4) * 0.12;

    // 2. 前景手绘叶簇与花藤微风摆动（调用 helper 原生 sway / update）
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.014 + wind * 0.032;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.15 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.85 + bs.seed) * boughAmp * 0.45;
    }

    // 3. 悬垂皇家蓝/暖金纹章旗帜随风拂动
    const bannerStrength = 0.45 + wind * 1.5;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处有机积水镜面：联动雨势涟漪 + 湿润反光透明 + 主角踏水微涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        // 精细调优雨天/黄昏镜面层次感：晴日克制温润，雨天如镜清亮，黄昏带暮光倒影感
        const rainBoost = 0.62 + rain * 0.46 + dusk * 0.08 + lightning * 0.14;
        pe.puddle.material.opacity = Math.min(0.94, pe.baseOp * rainBoost);
        pe.puddle.material.roughness = THREE.MathUtils.lerp(0.06, 0.02, rain);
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

    // 4B. 运河水岸暖琥珀/冰蓝倒影微晕与水线潮湿光泽更新（零 GC、零 PointLight）
    const nightWarm = 0.24 + dusk * 0.68 + night * 1.05;
    waterlineMat.roughness = THREE.MathUtils.lerp(0.28, 0.10, rain);
    for (let i = 0; i < waterHaloEntries.length; i++) {
      const wh = waterHaloEntries[i];
      const waveX = Math.sin(elapsed * (1.8 + wind * 1.4) + wh.phase) * (0.09 + wind * 0.08);
      const shimmer = 0.84 + 0.16 * Math.sin(elapsed * 3.4 + wh.phase * 1.7);
      const stretch = 1.0 + 0.08 * Math.cos(elapsed * 2.3 + wh.phase) + rain * 0.12;
      wh.mesh.position.x = wh.baseX + waveX;
      wh.mesh.scale.set(wh.sx * (1.0 + rain * 0.08), 1, wh.sz * stretch);
      const envGain = wh.warm ? (0.35 + nightWarm * 0.85) : (0.48 + dusk * 0.48 + night * 0.72 + lightning * 0.45);
      wh.mat.opacity = Math.min(0.62, wh.baseOp * envGain * shimmer);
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

    // 6. 哥特石拱（若含彩窗则联动光强）
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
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
    waterHaloEntries.length = 0;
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
 *   3. 广场告示画廊木架（H.createOrnateFramePainting 利维莫尔港湾油画 + 威斯特利亚雪晶徽记告示板）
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

/** 街角茶摊手写木牌菜单 CanvasTexture（由 tracker.tex 管理释放） */
function createTeaMenuBoardTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深蓝灰板岩黑板底 + 暖木内嵌线
  const bg = ctx.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, '#1c2840');
  bg.addColorStop(1, '#141c2e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 384);

  // 淡金角线与雪瓷细边
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, 232, 360);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 212, 340);

  // 顶部小茶壶粉笔简笔画
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(128, 62, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(144, 60);
  ctx.quadraticCurveTo(158, 52, 162, 46);
  ctx.moveTo(112, 54);
  ctx.quadraticCurveTo(98, 62, 112, 70);
  ctx.stroke();

  // 手写粉笔标题与今日菜单
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 26px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('街角茶歇摊', 128, 108);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('— TODAY\'S TEA & PASTRY —', 128, 134);

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(40, 154);
  ctx.lineTo(216, 154);
  ctx.stroke();

  const items = [
    ['栗子蒙布朗', '3 铜币'],
    ['焦糖布丁', '3 铜币'],
    ['佛手柑热红茶', '2 铜币'],
    ['冰蓝薄荷星糖', '4 铜币'],
  ];
  ctx.font = '18px "Microsoft YaHei", "PingFang SC", serif';
  items.forEach(([name, price], i) => {
    const y = 186 + i * 36;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText(name, 34, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(price, 222, y);
  });

  // 底部俏皮手写注记
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
  ctx.beginPath();
  ctx.moveTo(40, 322);
  ctx.lineTo(216, 322);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('※ 焦糖布丁每日限购十份', 128, 344);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 广场告示画廊右侧：威斯特利亚冰晶家徽与利维莫尔镇港务市集告示板 CanvasTexture */
function createTownBulletinTex(THREE, tracker) {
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

  // 顶部皇家蓝威斯特利亚纹章旗头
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

  // 威斯特利亚八芒冰晶纹章
  const cx = 192;
  const cy = 76;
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

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('威斯特利亚领 · 利维莫尔镇', 192, 134);

  // 港务与市集手写告示区
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 22px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('港务潮汐与秋市告示', 192, 194);

  ctx.strokeStyle = 'rgba(22, 88, 235, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 214);
  ctx.lineTo(338, 214);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = '16px "Microsoft YaHei", "PingFang SC", serif';
  const lines = [
    '• 东港满潮：午后三时，商船照常泊岸',
    '• 钟楼广场整点报时，运河游船夜间缓行',
    '• 商业街秋市开张，点心铺新出焦糖布丁',
    '• 往北境官道马车正午于北拱门发车',
  ];
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 38, 246 + idx * 30);
  });

  // 右下角斜贴一张皱巴巴的《寻猫启事》小纸条（第4.1章微服出行彩蛋）
  ctx.save();
  ctx.translate(216, 412);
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
  ctx.arc(-84, 8, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-100, -4);
  ctx.lineTo(-96, -24);
  ctx.lineTo(-82, -10);
  ctx.moveTo(-68, -4);
  ctx.lineTo(-72, -24);
  ctx.lineTo(-86, -10);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(-91, 6, 2.5, 0, Math.PI * 2);
  ctx.arc(-77, 6, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7c2d12';
  ctx.font = 'bold 17px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('寻猫启事（已寻回）', -54, -14);
  ctx.fillStyle = '#475569';
  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('橘猫，尾尖发白，悬赏一铜币', -54, 12);
  ctx.fillStyle = '#1658eb';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('注：余下二十只请至护卫处领回', -54, 34);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 雪瓷蓝白条纹布艺棚布 CanvasTexture（用于花摊遮阳帘） */
function createFlowerCanopyTex(THREE, tracker, stripeHex = '#1658eb', creamHex = '#f5f8fd') {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeHex : creamHex;
    ctx.fillRect(i * sw, 0, sw, 256);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(22,88,235,0.07)';
    ctx.fillRect(i * sw + 3, 0, 4, 256);
  }
  // 淡金织边与冰蓝细线
  ctx.fillStyle = '#e5c16b';
  ctx.fillRect(0, 224, 256, 10);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 234, 256, 22);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 东段白石桥头雕花木质路标指路牌 CanvasTexture（高对比清晰手写体，无头环境安全返回 null） */
function createSignpostPlaqueTex(THREE, tracker, {
  title = '东境海崖',
  subtitle = 'EAST SEA CLIFF',
  arrow = '→',
  arrowLeft = false,
  accentHex = '#e5c16b',
} = {}) {
  const c = makeSafeCanvas(512, 160);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深胡桃木温润渐变木板底色 + 细腻木纹
  const bg = ctx.createLinearGradient(0, 0, 512, 160);
  bg.addColorStop(0, '#3e2719');
  bg.addColorStop(0.5, '#4d3221');
  bg.addColorStop(1, '#362115');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = 'rgba(255, 232, 200, 0.07)';
  ctx.lineWidth = 2;
  for (let y = 16; y < 150; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + 4, 340, y - 4, 512, y);
    ctx.stroke();
  }

  // 双重鎏金描边与角钉
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(18, 18, 476, 124);

  [[28, 28], [484, 28], [28, 132], [484, 132]].forEach(([cx, cy]) => {
    ctx.fillStyle = '#e5c16b';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 清晰高对比主标题 + 方向箭头 + 英文小副标
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef7e6';
  ctx.font = 'bold 46px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  const mainLine = arrowLeft ? `${arrow}  ${title}` : `${title}  ${arrow}`;
  ctx.fillText(mainLine, 256, 68);

  ctx.fillStyle = '#bae6fd';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(`✦  ${subtitle}  ✦`, 256, 118);

  const tex = new THREE.CanvasTexture(c);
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

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.78,
    clearcoatRoughness: 0.14,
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
    { x: 2.12, z: -2.42, style: 'curved', height: 2.85, ry: 0.08, tag: 'tea' },
    { x: -2.26, z: -2.42, style: 'curved', height: 2.85, ry: Math.PI - 0.08, tag: 'gallery' },
    { x: 12.45, z: 2.78, style: 'standing', height: 3.30, ry: 0.0, tag: 'east' },
    { x: -12.95, z: 2.78, style: 'standing', height: 3.30, ry: 0.0, tag: 'west' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.38, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  carvedLanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffc86b,
      ironColor: 0x1c2330,
      goldTrim: true,
      withLight: false,
      withShadow: true, // 内部自动放置 createContactShadowDecal 贴地去悬浮
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 地面湿石砖暖琥珀倒影池（随烛芯微光与雨势呼吸，零额外光源开销）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffcf7a,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.58 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.58 : 0;
    pool.position.set(spec.x + ox, 0.014, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.45, tag: spec.tag });
  });

  /* ==========================================================================
   * 【二】街角露天点心茶摊小景（广场东北缘 x: +2.35 ~ +4.20, z: -2.68 ~ -1.75）
   * 位于主通道北侧边沿，正对中央广场；与 road 出口(0,-2.0)相距 >3.2m，零冲突。
   * ========================================================================== */

  const teaCornerGroup = new THREE.Group();
  teaCornerGroup.name = 'town_tea_corner';
  group.add(teaCornerGroup);

  // 1. 车床旋削实木小圆桌（桌高 y = 0.78，必配接触阴影）
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(3.30, 0, -2.16);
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
  teaService.position.set(3.30, 0.785, -2.16);
  teaService.rotation.y = 0.24;
  teaCornerGroup.add(teaService);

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
  teaCornerGroup.add(buildBistroChair(2.60, -2.06, 0.46));
  teaCornerGroup.add(buildBistroChair(3.96, -2.08, -0.42));

  // 4. 复古手写菜单/旧书堆（置于圆桌左后方雕花木箱矮几上，贴地接触阴影）
  const bookCrateGroup = new THREE.Group();
  bookCrateGroup.position.set(2.48, 0, -2.52);
  bookCrateGroup.rotation.y = 0.18;
  const crateBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.46, 0.50)), walnutOakMat);
  crateBody.position.y = 0.23;
  crateBody.castShadow = true;
  crateBody.receiveShadow = true;
  const crateTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.04, 0.56)), honeyOakMat);
  crateTop.position.y = 0.47;
  const crateTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.03, 0.52)), brassMat);
  crateTrim.position.y = 0.10;
  bookCrateGroup.add(
    crateBody,
    crateTop,
    crateTrim,
    H.createContactShadowDecal(tracker, { w: 0.92, d: 0.76, opacity: 0.42, shape: 'rect' })
  );
  teaCornerGroup.add(bookCrateGroup);

  const menuBookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.84,
    seed: 14,
    withShadow: true,
  });
  menuBookstack.position.set(2.44, 0.492, -2.52);
  menuBookstack.rotation.y = 0.26;
  teaCornerGroup.add(menuBookstack);

  // 5. 街角人字手写黑板菜单木架（圆桌右后方，必配接触阴影）
  const menuBoardGroup = new THREE.Group();
  menuBoardGroup.position.set(4.12, 0, -2.44);
  menuBoardGroup.rotation.y = -0.34;
  const menuTex = createTeaMenuBoardTex(THREE, tracker);
  const menuFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: menuTex,
    roughness: 0.62,
    metalness: 0.05,
  }));
  // 前倾木框面板 + 后撑脚
  const frontLeaf = new THREE.Group();
  frontLeaf.position.set(0, 0.86, 0);
  frontLeaf.rotation.x = -0.20;
  const frameBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.82, 0.042)), walnutOakMat);
  frameBox.position.y = -0.32;
  frameBox.castShadow = true;
  const menuPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.48, 0.72)), menuFaceMat);
  menuPlane.position.set(0, -0.32, 0.023);
  [-0.24, 0.24].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.92, 0.04)), walnutOakMat);
    leg.position.set(lx, -0.44, 0);
    frontLeaf.add(leg);
  });
  frontLeaf.add(frameBox, menuPlane);

  const backLeaf = new THREE.Group();
  backLeaf.position.set(0, 0.86, 0);
  backLeaf.rotation.x = 0.22;
  [-0.24, 0.24].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.92, 0.04)), walnutOakMat);
    leg.position.set(lx, -0.44, 0);
    backLeaf.add(leg);
  });
  const backBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.035, 0.03)), walnutOakMat);
  backBrace.position.set(0, -0.58, 0);
  backLeaf.add(backBrace);

  menuBoardGroup.add(
    frontLeaf,
    backLeaf,
    H.createContactShadowDecal(tracker, { w: 0.74, d: 0.66, opacity: 0.40, shape: 'rect' })
  );
  teaCornerGroup.add(menuBoardGroup);

  // 6. 茶桌后侧长条雕花垂瓣花箱（frostBloom + wisteria 垂藤，必配接触阴影）
  const teaPlanterGroup = new THREE.Group();
  teaPlanterGroup.position.set(3.30, 0, -2.68);
  const tpBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.36, 0.42)), walnutOakMat);
  tpBox.position.y = 0.18;
  tpBox.castShadow = true;
  const tpRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.055, 0.48)), porcelainMat);
  tpRim.position.y = 0.37;
  const tpSoil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.44, 0.05, 0.34)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d2118, roughness: 0.95 }))
  );
  tpSoil.position.y = 0.35;
  teaPlanterGroup.add(
    tpBox,
    tpRim,
    tpSoil,
    H.createContactShadowDecal(tracker, { w: 1.76, d: 0.68, opacity: 0.40, shape: 'rect' })
  );

  const teaFlowerbed = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.46,
    height: 0.74,
    depth: 0.50,
    layers: 7,
    seed: 31,
    swayAmp: 0.04,
    withShadow: false,
  });
  teaFlowerbed.position.set(0, 0.36, 0);
  const teaVineDrape = H.createLayeredFoliageCluster(tracker, {
    variant: 'vine',
    style: 'wisteria',
    width: 1.24,
    height: 0.48,
    depth: 0.14,
    layers: 4,
    seed: 32,
    swayAmp: 0.05,
    withShadow: false,
  });
  teaVineDrape.position.set(0, 0.42, 0.24);
  teaPlanterGroup.add(teaFlowerbed, teaVineDrape);
  foliageItems.push(teaFlowerbed, teaVineDrape);
  teaCornerGroup.add(teaPlanterGroup);

  // 7. 【R6–R10 新增】街角茶摊旁水晶点心钟罩边几（LatheGeometry 半透钟罩 + 焦糖布丁/栗子蒙布朗模型）
  const clocheStandGroup = new THREE.Group();
  clocheStandGroup.name = 'town_tea_pastry_cloche';
  clocheStandGroup.position.set(4.52, 0, -2.10);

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

  // 8. 【R6–R10 新增】街角茶摊左侧锻铁手提花篮（LatheGeometry 编织篮身 + 锻铁提梁 + 满溢花束 + 接触阴影）
  const flowerBasketGroup = new THREE.Group();
  flowerBasketGroup.name = 'town_tea_flower_basket';
  flowerBasketGroup.position.set(2.06, 0, -1.96);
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

  const basketBouquetA = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.52,
    height: 0.36,
    depth: 0.48,
    layers: 5,
    seed: 83,
    swayAmp: 0.045,
    withShadow: false,
  });
  basketBouquetA.position.set(-0.04, 0.25, 0);
  const basketBouquetB = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'rose',
    width: 0.44,
    height: 0.32,
    depth: 0.42,
    layers: 5,
    seed: 87,
    swayAmp: 0.045,
    withShadow: false,
  });
  basketBouquetB.position.set(0.06, 0.27, 0.03);

  flowerBasketGroup.add(
    basketMesh,
    basketIronRim,
    basketIronBand,
    basketHandle,
    basketRibbon,
    basketBouquetA,
    basketBouquetB,
    H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.38 })
  );
  foliageItems.push(basketBouquetA, basketBouquetB);
  teaCornerGroup.add(flowerBasketGroup);

  /* ==========================================================================
   * 【三】广场告示画廊木架（广场西北缘 x: -3.80, z: -2.28）
   * 内嵌 H.createOrnateFramePainting 利维莫尔海港油画 + 威斯特利亚雪晶徽记告示板，
   * 顶部加盖青灰小雨檐挡雨，与 road 出口(0,-2.0)及石灯笼(-5.4,-2.55)充分留白。
   * ========================================================================== */

  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'town_plaza_gallery';
  galleryGroup.position.set(-3.80, 0, -2.28);
  galleryGroup.rotation.y = 0.14;
  group.add(galleryGroup);

  // 底层接触阴影（覆盖整个木架底座与前排花槽）
  galleryGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.86, d: 1.32, opacity: 0.46, shape: 'rect' })
  );

  // 左右雕花橡木立柱 + 雪瓷白石柱础 + 底部横撑
  [-1.18, 1.18].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.24, 0.34)), porcelainMat);
    plinth.position.set(px, 0.12, 0);
    plinth.receiveShadow = true;
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.34, 0.14)), walnutOakMat);
    post.position.set(px, 1.28, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.05, 0.19)), brassMat);
    collar.position.set(px, 2.38, 0);
    // 两侧斜撑稳固木架落地感
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.44, 0.44)), walnutOakMat);
    brace.position.set(px, 0.24, 0);
    galleryGroup.add(plinth, post, collar, brace);
  });

  // 中间厚实木背板 + 装饰护框
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 1.38, 0.09)), walnutOakMat);
  boardBack.position.set(0, 1.48, 0);
  boardBack.castShadow = true;
  boardBack.receiveShadow = true;
  const boardLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.08, 0.22)), honeyOakMat);
  boardLedge.position.set(0, 0.77, 0.05);
  const boardTopBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.11, 0.24)), walnutOakMat);
  boardTopBeam.position.set(0, 2.26, 0);
  galleryGroup.add(boardBack, boardLedge, boardTopBeam);

  // 避雨哥特双坡小檐 + 淡金屋脊顶饰
  const eaveFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.08, 0.56)), slateEaveMat);
  eaveFront.position.set(0, 2.50, 0.20);
  eaveFront.rotation.x = 0.46;
  eaveFront.castShadow = true;
  const eaveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.08, 0.52)), slateEaveMat);
  eaveBack.position.set(0, 2.50, -0.18);
  eaveBack.rotation.x = -0.46;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.76, 0.07, 0.09)), brassMat);
  eaveRidge.position.set(0, 2.64, 0.01);
  const ridgeFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), brassMat);
  ridgeFinial.position.set(0, 2.78, 0.01);
  galleryGroup.add(eaveFront, eaveBack, eaveRidge, ridgeFinial);

  // 左/主展区：H.createOrnateFramePainting 展示利维莫尔镇海港黄昏风光（带画廊顶灯条）
  const harborPainting = H.createOrnateFramePainting(tracker, {
    width: 1.28,
    height: 1.00,
    frameWidth: 0.095,
    subject: 'seascape',
    seed: 5,
    frameColor: 0xdcb45c,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  harborPainting.position.set(-0.40, 1.48, 0.06);
  galleryGroup.add(harborPainting);

  // 右侧展区：威斯特利亚冰晶家徽与利维莫尔镇港务市集告示板（含寻猫启事彩蛋）
  const bulletinTex = createTownBulletinTex(THREE, tracker);
  const bulletinFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 1.04, 0.045)), brassMat);
  bulletinFrame.position.set(0.66, 1.48, 0.065);
  const bulletinPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.73, 0.97)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: bulletinTex,
      roughness: 0.72,
      metalness: 0.04,
    }))
  );
  bulletinPlane.position.set(0.66, 1.48, 0.091);
  galleryGroup.add(bulletinFrame, bulletinPlane);

  // 画廊木架底前矮花槽（rose 垂瓣花箱，消除建筑硬边）
  const galPlanter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.30, 0.36)), walnutOakMat);
  galPlanter.position.set(0, 0.15, 0.24);
  const galPlanterRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.045, 0.42)), porcelainMat);
  galPlanterRim.position.set(0, 0.31, 0.24);
  const galFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'rose',
    width: 1.44,
    height: 0.58,
    depth: 0.44,
    layers: 6,
    seed: 42,
    swayAmp: 0.042,
    withShadow: false,
  });
  galFlowers.position.set(0, 0.30, 0.24);
  const galPlanterShadow = H.createContactShadowDecal(tracker, { w: 1.80, d: 0.62, opacity: 0.34, shape: 'rect' });
  galPlanterShadow.position.set(0, 0.009, 0.24);
  galleryGroup.add(
    galPlanter,
    galPlanterRim,
    galFlowers,
    galPlanterShadow
  );
  foliageItems.push(galFlowers);

  /* ==========================================================================
   * 【四】街角布艺花摊与垂瓣花箱（南侧边沿两处低矮错落小景，绝不挡主通道与建筑视线）
   *   A. 广场西南角布艺花摊（x: -5.85, z: +2.38，位于 hero 默认镜头左前景）
   *   B. 东段滨水花车花摊（x: +11.15, z: +2.32，衔接石拱桥与钟楼长椅）
   * ========================================================================== */

  const canopyBlueTex = createFlowerCanopyTex(THREE, tracker, '#1658eb', '#f5f8fd');
  const canopySlateTex = createFlowerCanopyTex(THREE, tracker, '#294c8a', '#f7f5ef');

  function buildFlowerStall({ x, z, ry, wheeled, canopyTex, primaryStyle, secondaryStyle, seed }) {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = ry;

    // 整座花摊/花车底部接触阴影
    sg.add(H.createContactShadowDecal(tracker, { w: wheeled ? 2.25 : 2.02, d: 1.24, opacity: 0.44, shape: 'rect' }));

    // 双层阶梯木花架主体
    const lowerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.42, 0.68)), walnutOakMat);
    lowerBox.position.set(0, wheeled ? 0.42 : 0.21, 0);
    lowerBox.castShadow = true;
    lowerBox.receiveShadow = true;

    const upperTier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.26, 0.36)), honeyOakMat);
    upperTier.position.set(0, wheeled ? 0.72 : 0.51, -0.14);
    upperTier.castShadow = true;

    const frontTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.16, 0.34)), honeyOakMat);
    frontTray.position.set(0, wheeled ? 0.56 : 0.36, 0.19);
    sg.add(lowerBox, upperTier, frontTray);

    if (wheeled) {
      // 双侧辐条橡木花车轮 + 后部支撑脚与黄铜推手
      const wheelGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.032, 8, 18));
      const hubGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 10));
      hubGeo.rotateX(Math.PI * 0.5);
      const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 6));
      [-0.58, 0.58].forEach((wx) => {
        const wg = new THREE.Group();
        wg.position.set(wx, 0.30, 0.36);
        const rim = new THREE.Mesh(wheelGeo, walnutOakMat);
        const ironTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.305, 0.012, 6, 18)), forgedIronMat);
        const hub = new THREE.Mesh(hubGeo, brassMat);
        wg.add(rim, ironTire, hub);
        for (let k = 0; k < 4; k++) {
          const sp = new THREE.Mesh(spokeGeo, honeyOakMat);
          sp.rotation.z = (k / 4) * Math.PI;
          wg.add(sp);
        }
        sg.add(wg);
      });
      // 左侧推车木把手
      [-0.22, 0.22].forEach((hz) => {
        const handle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.48, 8)), honeyOakMat);
        handle.rotation.z = Math.PI * 0.5;
        handle.position.set(-0.96, 0.56, hz);
        const tip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.03, 8, 8)), brassMat);
        tip.position.set(-1.20, 0.56, hz);
        sg.add(handle, tip);
      });
      // 右侧落地支撑木脚
      [-0.22, 0.22].forEach((fz) => {
        const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.24, 0.06)), walnutOakMat);
        leg.position.set(0.64, 0.12, fz);
        sg.add(leg);
      });
    } else {
      // 固定式雪瓷饰脚
      [[-0.72, -0.28], [0.72, -0.28], [-0.72, 0.28], [0.72, 0.28]].forEach(([fx, fz]) => {
        const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.08, 0.09)), porcelainMat);
        foot.position.set(fx, 0.04, fz);
        sg.add(foot);
      });
    }

    // 四根纤细锻铁立杆 + 雪瓷蓝白斜坡布艺棚顶（总高 <= 1.68m，保证低矮通透）
    const poleBaseY = wheeled ? 0.62 : 0.42;
    const poleTopFront = wheeled ? 1.56 : 1.46;
    const poleTopBack = poleTopFront + 0.20;
    [[-0.74, -0.30, poleTopBack], [0.74, -0.30, poleTopBack], [-0.74, 0.30, poleTopFront], [0.74, 0.30, poleTopFront]].forEach(([px, pz, py]) => {
      const h = py - poleBaseY;
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.02, h, 8)), forgedIronMat);
      rod.position.set(px, poleBaseY + h * 0.5, pz);
      sg.add(rod);
    });

    const canopyMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: canopyTex,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }));
    const canopy = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.74, 0.94)), canopyMat);
    canopy.position.set(0, (poleTopFront + poleTopBack) * 0.5 + 0.02, 0.02);
    canopy.rotation.x = -Math.PI * 0.40;
    canopy.castShadow = true;
    sg.add(canopy);

    // 布艺前垂波浪裙边（微风轻晃）
    const valancePivot = new THREE.Group();
    valancePivot.position.set(0, poleTopFront - 0.04, 0.44);
    const valance = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.74, 0.16)), canopyMat);
    valance.position.y = -0.08;
    valancePivot.add(valance);
    sg.add(valancePivot);

    // 溢满花箱的繁花丛与垂瓣花藤（H.createLayeredFoliageCluster flowerbed + vine）
    const upperY = wheeled ? 0.80 : 0.60;
    const frontY = wheeled ? 0.62 : 0.42;
    const fBack = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: primaryStyle,
      width: 1.44,
      height: 0.64,
      depth: 0.42,
      layers: 7,
      seed,
      swayAmp: 0.045,
      withShadow: false,
    });
    fBack.position.set(0, upperY, -0.14);

    const fFront = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: secondaryStyle,
      width: 1.46,
      height: 0.54,
      depth: 0.40,
      layers: 6,
      seed: seed + 17,
      swayAmp: 0.045,
      withShadow: false,
    });
    fFront.position.set(0, frontY, 0.18);

    const fVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: primaryStyle === 'rose' ? 'wisteria' : 'ivy',
      width: 1.32,
      height: 0.42,
      depth: 0.14,
      layers: 4,
      seed: seed + 33,
      swayAmp: 0.055,
      withShadow: false,
    });
    fVine.position.set(0, frontY + 0.06, 0.36);

    sg.add(fBack, fFront, fVine);
    foliageItems.push(fBack, fFront, fVine);

    return { group: sg, valancePivot, seed };
  }

  const westFlowerStall = buildFlowerStall({
    x: -5.85,
    z: 2.38,
    ry: Math.PI - 0.18,
    wheeled: false,
    canopyTex: canopyBlueTex,
    primaryStyle: 'rose',
    secondaryStyle: 'frostBloom',
    seed: 51,
  });
  group.add(westFlowerStall.group);

  const eastFlowerCart = buildFlowerStall({
    x: 11.15,
    z: 2.32,
    ry: Math.PI + 0.14,
    wheeled: true,
    canopyTex: canopySlateTex,
    primaryStyle: 'wisteria',
    secondaryStyle: 'rose',
    seed: 67,
  });
  group.add(eastFlowerCart.group);

  // 两座花摊旁各添一只釉面雪瓷花桶（每只均配接触阴影，点缀街角层次）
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
    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style,
      width: 0.56,
      height: 0.48,
      depth: 0.56,
      layers: 5,
      seed,
      swayAmp: 0.05,
      withShadow: false,
    });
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
  group.add(buildPorcelainFlowerUrn(-6.78, 2.38, 'frostBloom', 71));
  group.add(buildPorcelainFlowerUrn(10.08, 2.42, 'rose', 79));

  /* ==========================================================================
   * 【四B】R6–R10 利维莫尔招牌定制精细道具（LatheGeometry / ExtrudeGeometry）：
   *   1. 运河观景黄铜望远镜立柱 @ (4.95, 0, 2.58)（南岸护岸观景位，不挡通道与 4 机位）
   *   2. 东段白石桥头雕花木质路标牌 @ (8.45, 0, -2.42)（清晰标示三向地标 + 接触阴影）
   * ========================================================================== */

  // 1. 运河观景黄铜望远镜立柱（三脚雕花座 + 万向托叉 + 阶梯黄铜镜筒 + 镀膜物镜）
  const spyglassGroup = new THREE.Group();
  spyglassGroup.name = 'town_canal_spyglass_prop';
  spyglassGroup.position.set(4.95, 0, 2.58);
  group.add(spyglassGroup);

  // 八角雪瓷石垫盘 + 接触阴影
  const spyPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 8)), porcelainMat);
  spyPlinth.position.y = 0.04;
  spyPlinth.receiveShadow = true;
  spyglassGroup.add(
    spyPlinth,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.44 })
  );

  // 三只 ExtrudeGeometry 雕花卷曲锻铁支脚
  const footShape = new THREE.Shape();
  footShape.moveTo(0.0, 0.0);
  footShape.lineTo(0.28, 0.0);
  footShape.quadraticCurveTo(0.24, 0.075, 0.14, 0.12);
  footShape.quadraticCurveTo(0.085, 0.17, 0.055, 0.29);
  footShape.lineTo(0.0, 0.29);
  footShape.closePath();
  const footGeo = tracker.geo(new THREE.ExtrudeGeometry(footShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));
  footGeo.translate(0, 0, -0.022);
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(footGeo, forgedIronMat);
    leg.position.y = 0.075;
    leg.rotation.y = (i / 3) * Math.PI * 2 + 0.52;
    leg.castShadow = true;
    spyglassGroup.add(leg);
  }

  // LatheGeometry 车床旋削三段式雕花铸铁黄铜立柱
  const spyColumnProfile = [
    new THREE.Vector2(0.002, 0.08),
    new THREE.Vector2(0.11, 0.08),
    new THREE.Vector2(0.095, 0.18),
    new THREE.Vector2(0.062, 0.32),
    new THREE.Vector2(0.078, 0.44),
    new THREE.Vector2(0.052, 0.52),
    new THREE.Vector2(0.046, 0.86),
    new THREE.Vector2(0.072, 0.94),
    new THREE.Vector2(0.056, 1.02),
    new THREE.Vector2(0.082, 1.06),
    new THREE.Vector2(0.002, 1.07),
  ];
  const spyColumn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(spyColumnProfile, 16)), forgedIronMat);
  spyColumn.castShadow = true;
  const spyCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.014, 8, 20)), brassMat);
  spyCollar.rotation.x = Math.PI * 0.5;
  spyCollar.position.y = 0.44;
  const spyTopCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.080, 0.014, 8, 20)), brassMat);
  spyTopCollar.rotation.x = Math.PI * 0.5;
  spyTopCollar.position.y = 1.05;
  spyglassGroup.add(spyColumn, spyCollar, spyTopCollar);

  // 可水平旋转的万向托叉（ExtrudeGeometry）+ 可仰角微摆的阶梯黄铜望远镜筒（LatheGeometry）
  const spyglassYawPivot = new THREE.Group();
  spyglassYawPivot.position.set(0, 1.08, 0);
  spyglassYawPivot.rotation.y = 0.36; // 默认朝向西北偏北，遥望礼拜堂与雪山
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

  // 2. 东段白石桥头雕花木质路标牌 @ (8.45, 0, -2.42)（东境海崖 · 公爵府花园 · 北境官道）
  const signpostGroup = new THREE.Group();
  signpostGroup.name = 'town_east_bridge_signpost';
  signpostGroup.position.set(8.45, 0, -2.42);
  group.add(signpostGroup);

  const spPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.30, 0.24, 8)), porcelainMat);
  spPlinth.position.y = 0.12;
  spPlinth.receiveShadow = true;

  const spPoleProfile = [
    new THREE.Vector2(0.002, 0.22),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.088, 0.34),
    new THREE.Vector2(0.072, 0.42),
    new THREE.Vector2(0.068, 2.18),
    new THREE.Vector2(0.095, 2.26),
    new THREE.Vector2(0.062, 2.34),
    new THREE.Vector2(0.084, 2.40),
    new THREE.Vector2(0.002, 2.46),
  ];
  const spPole = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(spPoleProfile, 12)), walnutOakMat);
  spPole.castShadow = true;
  const spFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), brassMat);
  spFinial.position.y = 2.56;
  const spRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.014, 6, 16)), forgedIronMat);
  spRing.rotation.x = Math.PI * 0.5;
  spRing.position.y = 0.36;

  // 定制 ExtrudeGeometry 燕尾箭头指路牌构建器（双面清晰贴字 + 锻铁抱箍）
  function buildArrowPlaque({ y, ry, dirRight, title, subtitle, arrow }) {
    const pg = new THREE.Group();
    pg.position.set(0, y, 0);
    pg.rotation.y = ry;

    const w = 1.18;
    const h = 0.34;
    const tip = 0.22;
    const signShape = new THREE.Shape();
    if (dirRight) {
      signShape.moveTo(-0.16, -h * 0.5);
      signShape.lineTo(w - tip, -h * 0.5);
      signShape.lineTo(w, 0);
      signShape.lineTo(w - tip, h * 0.5);
      signShape.lineTo(-0.16, h * 0.5);
      signShape.lineTo(-0.08, 0);
      signShape.closePath();
    } else {
      signShape.moveTo(0.16, -h * 0.5);
      signShape.lineTo(-(w - tip), -h * 0.5);
      signShape.lineTo(-w, 0);
      signShape.lineTo(-(w - tip), h * 0.5);
      signShape.lineTo(0.16, h * 0.5);
      signShape.lineTo(0.08, 0);
      signShape.closePath();
    }

    const boardGeo = tracker.geo(new THREE.ExtrudeGeometry(signShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }));
    boardGeo.translate(0, 0, -0.024);
    const board = new THREE.Mesh(boardGeo, walnutOakMat);
    board.castShadow = true;

    const tex = createSignpostPlaqueTex(THREE, tracker, {
      title,
      subtitle,
      arrow,
      arrowLeft: !dirRight,
    });
    const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      color: tex ? 0xffffff : 0x5c3c24,
      roughness: 0.58,
      metalness: 0.06,
    }));
    const cx = dirRight ? (w - tip - 0.14) * 0.5 : -(w - tip - 0.14) * 0.5;
    const labelGeo = tracker.geo(new THREE.PlaneGeometry(0.92, 0.27));
    const faceFront = new THREE.Mesh(labelGeo, faceMat);
    faceFront.position.set(cx, 0, 0.034);
    const faceBack = new THREE.Mesh(labelGeo, faceMat);
    faceBack.position.set(cx, 0, -0.034);
    faceBack.rotation.y = Math.PI;

    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.36, 0.085)), forgedIronMat);
    pg.add(board, faceFront, faceBack, strap);
    return pg;
  }

  signpostGroup.add(
    spPlinth,
    spPole,
    spFinial,
    spRing,
    buildArrowPlaque({ y: 2.02, ry: -0.08, dirRight: true,  title: '东境海崖', subtitle: 'EAST SEA CLIFF', arrow: '→' }),
    buildArrowPlaque({ y: 1.60, ry: 0.10,  dirRight: false, title: '公爵府花园', subtitle: 'DUCAL GARDEN',  arrow: '←' }),
    buildArrowPlaque({ y: 1.18, ry: 0.42,  dirRight: true,  title: '北境官道', subtitle: 'NORTHERN ROAD', arrow: '↗' }),
    H.createContactShadowDecal(tracker, { w: 0.94, d: 0.94, opacity: 0.44 })
  );

  // 路标石础底座一侧缠绕矮小常春藤花簇
  const spBaseFoliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'rose',
    width: 0.62,
    height: 0.36,
    depth: 0.56,
    layers: 5,
    seed: 95,
    swayAmp: 0.04,
    withShadow: false,
  });
  spBaseFoliage.position.set(0.24, 0.04, 0.16);
  signpostGroup.add(spBaseFoliage);
  foliageItems.push(spBaseFoliage);

  /* ==========================================================================
   * 【五】街面自然散落微细节（H.createGroundScatterCluster）+ 滨水微光萤点
   * 落瓣、湿鹅卵石边、风吹羊皮纸页、桥畔与长椅细碎秋叶，打破规则地面平面感。
   * ========================================================================== */

  const scatterSpecs = [
    // 落瓣：散落在茶摊与两座花摊周围
    { x: 3.25, z: -1.68, opts: { type: 'petals', count: 24, width: 3.4, depth: 1.6, scale: 1.02, seed: 101 } },
    { x: -5.65, z: 1.92, opts: { type: 'petals', count: 22, radius: 1.9, scale: 1.0, seed: 102 } },
    { x: 11.10, z: 1.85, opts: { type: 'petals', count: 22, radius: 2.1, scale: 1.0, seed: 103 } },
    // 湿鹅卵石边：沿南北路缘石缝隙自然过渡
    { x: -7.6, z: -2.72, opts: { type: 'pebbles', count: 26, width: 11.5, depth: 0.50, scale: 0.80, color: 0x6f7e94, seed: 201 } },
    { x: 7.8, z: -2.72, opts: { type: 'pebbles', count: 26, width: 11.5, depth: 0.50, scale: 0.80, color: 0x6f7e94, seed: 202 } },
    { x: 0.6, z: 3.04, opts: { type: 'pebbles', count: 32, width: 21.0, depth: 0.44, scale: 0.76, color: 0x6a788f, seed: 203 } },
    // 风吹羊皮纸页：画廊石阶干燥边飘落蓝封告示页（避开近景积水洼）+ 茶摊旁飘落红封手写菜单页
    { x: -2.48, z: -2.02, opts: { type: 'papers', count: 6, radius: 0.92, scale: 0.90, color: 0x1658eb, y: 0.026, seed: 301 } },
    { x: 2.55, z: -1.62, opts: { type: 'papers', count: 5, radius: 1.18, scale: 0.84, color: 0x9b1c2c, y: 0.022, seed: 302 } },
    // 卷边秋叶：长椅、桥畔路标与南侧护栏边自然过渡
    { x: 0.4, z: 2.34, opts: { type: 'leaves', count: 18, width: 8.2, depth: 1.05, scale: 0.88, seed: 401 } },
    { x: 8.55, z: -2.12, opts: { type: 'leaves', count: 16, radius: 1.45, scale: 0.82, seed: 405 } },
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
   * 【六】新增 3 处原著微服出行口吻 [E] 微交互（坐标严格避开既有 5 交互 + 4 出口 + NPC，间距 >= 2.2m）
   *   1. town_tea_corner_menu  @ (3.35, -1.42)  r=1.65
   *   2. town_harbor_gallery   @ (-3.80, -1.38) r=1.65
   *   3. town_canal_spyglass   @ (4.75, 2.02)   r=1.65（南岸运河观景黄铜望远镜）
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
    spyglassTargetYaw: 0.36,
    spyglassTargetPitch: 0.18,
  };

  const teaCornerLines = [
    '木牌上用粉笔写着「栗子点心三个铜币，热红茶附赠曲奇」。……三个铜币到底算便宜还是贵来着？算了，总之比贝阿特丽丝上次拍出去的那枚金币便宜得多。',
    '雪瓷壶嘴还冒着细细的白气。茶摊老板大概察觉到了远处便装护卫的气场，硬是把三层点心架摆得比公爵府下午茶还齐整。……这算哪门子的微服。',
    '压在旧书堆上的手写菜单背面，有人用铅笔添了一行小字：「今日焦糖布丁限购十份」。大概是怕再遇见一口气喊三十个的客人吧。',
    '端起冰蓝描金的瓷杯抿了一口，佛手柑香气混着运河的凉风。不用应付贵族茶会的客套话，只坐在街角慢悠悠喝茶，其实挺舒服的。',
  ];

  const harborGalleryLines = [
    '画框里画的是黄昏时的利维莫尔东岸海港，帆影线条很干净。旁边挂着威斯特利亚的冰晶徽记，底下的潮汐表已经被行人翻得卷了边。',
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
    { yaw: 0.22, pitch: 0.24 },  // 望向礼拜堂玫瑰窗与高坡风车
    { yaw: 0.68, pitch: 0.14 },  // 偏西望向公爵府花园蓝枫梢头
    { yaw: -0.18, pitch: 0.30 }, // 调高仰角望向远方雪山隘口与官道
    { yaw: -0.46, pitch: 0.16 }, // 转向东白石桥与海崖方向
  ];

  function addPropInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropInteractMarker(3.35, -1.42, 0x7dd3fc);
  addPropInteractMarker(-3.80, -1.38, 0xe5c16b);
  addPropInteractMarker(4.75, 2.02, 0x93c5fd);

  const interactables = [
    {
      id: 'town_tea_corner_menu',
      label: '翻看街角茶摊手写菜单与雪瓷点心架',
      prompt: '按 [E] 翻看茶摊手写菜单 · 闻一闻刚沏好的红茶',
      x: 3.35,
      z: -1.42,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaBurstTimer = fxState.teaBurstTotal;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.8, x: 3.30, y: 1.6, z: -2.16 });

        const msg = teaCornerLines[fxState.teaDialogIdx % teaCornerLines.length];
        fxState.teaDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'town_harbor_gallery',
      label: '驻足查看广场告示画廊与港湾油画',
      prompt: '按 [E] 查看广场告示画廊 · 港湾油画与领地告示',
      x: -3.80,
      z: -1.38,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.galleryBurstTimer = fxState.galleryBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.6, x: -3.80, y: 2.1, z: -2.28 });

        const msg = harborGalleryLines[fxState.galleryDialogIdx % harborGalleryLines.length];
        fxState.galleryDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'town_canal_spyglass',
      label: '透过南岸黄铜观景望远镜眺望远山与运河',
      prompt: '按 [E] 扶起黄铜观景镜 · 眺望对岸教堂与远方雪山',
      x: 4.75,
      z: 2.02,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const idx = fxState.spyglassDialogIdx % spyglassLines.length;
        const pose = spyglassAngles[idx % spyglassAngles.length];
        fxState.spyglassTimer = fxState.spyglassTotal;
        fxState.spyglassTargetYaw = pose.yaw;
        fxState.spyglassTargetPitch = pose.pitch;
        playSfx('chime');
        scheduleEvent(0.22, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: 4.95, y: 1.5, z: 2.58 });

        const msg = spyglassLines[idx];
        fxState.spyglassDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【七】每帧动态更新与资源清理（热循环零 GC 分配）
   * ========================================================================== */

  const valances = [westFlowerStall, eastFlowerCart];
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

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.6 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.58,
        (0.10 + nightWarm * 0.16 + rain * 0.12 + tagBoost * 0.20) * breath
      );
    }
    clocheHaloMat.opacity = Math.min(0.46, (0.12 + nightWarm * 0.12 + teaBoost * 0.22) * (0.92 + 0.08 * Math.sin(elapsed * 3.2)));

    // 4B. 运河观景黄铜望远镜柔和转向与物镜星芒
    const lerpK = 1 - Math.exp(-safeDt * 3.6);
    const idleSweep = Math.sin(elapsed * 0.35) * 0.04;
    spyglassYawPivot.rotation.y += ((fxState.spyglassTargetYaw + idleSweep) - spyglassYawPivot.rotation.y) * lerpK;
    spyglassPitchPivot.rotation.x += (fxState.spyglassTargetPitch - spyglassPitchPivot.rotation.x) * lerpK;
    lensMat.emissiveIntensity = 0.32 + nightWarm * 0.35 + spyBoost * 1.35;
    spyLensGlintMat.opacity = Math.min(0.85, (0.14 + dusk * 0.18 + night * 0.22 + spyBoost * 0.48) * (0.86 + 0.14 * Math.sin(elapsed * 4.0)));
    const glintSc = 0.42 + spyBoost * 0.38;
    spyLensGlint.scale.set(glintSc, glintSc, 1);

    // 5. 茶具热气（单调递增时钟防倒流）、旧书铜书签微动、港湾画廊顶灯条联动
    steamClock += safeDt * (1.0 + teaBoost * 0.95);
    teaService.update(steamClock);
    menuBookstack.update(elapsed);
    harborPainting.update(elapsed, safeEnv);
    if (harborPainting.lampMat && galleryBoost > 0.02) {
      harborPainting.lampMat.emissiveIntensity += galleryBoost * 1.6;
    }

    // 6. 垂瓣花箱、花摊布艺垂帘、街面散落微细节（零 GC 复用 flutterEnvBuf）与滨水微光萤点
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    for (let i = 0; i < valances.length; i++) {
      const v = valances[i];
      v.valancePivot.rotation.x = Math.sin(elapsed * (2.0 + wind * 2.6) + v.seed) * (0.04 + wind * 0.09);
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

    // 7. 更新微交互地面提示符
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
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
