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
