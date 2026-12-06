(function(global){
'use strict';
/**
 * dorm.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉魔法大学核心场景 #3：圣阿斯拉 · 东区宿舍 312号 (East Wing Dormitory Room 312)
 *
 * 五阶段只增不减打磨工艺：
 *   【阶段 1：精制】尖顶木石寝室空间比例、三层景深（前景椅篮/中景寝室/窗外冬夜雪景盒）、5 处出口地标
 *   【阶段 2：再精细化】雕花四柱床、双人书桌茶盘、雪白雕刻壁炉、高大飘窗绒帘与 5 张定制程序化 CanvasTexture
 *   【阶段 3：高质量化】冷暖碰撞电影级光影、窗帘联动体积光柱、昼夜天气实时响应与 5 套动态微粒系统
 *   【阶段 4：创意化】5 项契合原著的微交互与 2 项独创核心亮点（爱丽丝干花风铃草拆信桌 / 梦境魔导沙漏·星环入梦）
 *   【阶段 5：检查】tracker 全资源零泄漏回收、共享纹理严格克隆、node --check 零错误校验
 */

const SCENE_META = {
  id: 'dorm',
  walkBounds: { minX: -12.5, maxX: 12.5, minZ: -2.2, maxZ: 2.5 },
  camera: { height: 4.4, dist: 12.8, fov: 36, lookY: 2.1, minX: -7.5, maxX: 7.5 },
  tiltShift: 0,
  postFx: { tiltShift: false },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['爱丽丝来信·干花风铃草拆信桌', '梦境魔导沙漏·星环入梦'],
};

// ============================================================================
// 定制程序化 CanvasTexture 工厂（安全防御 + SRGBColorSpace + tracker 全追踪）
// ============================================================================
function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  if (!canvas) return null;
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

/**
 * 贴图 ①：爱丽丝寄来的淡蓝干花风铃草火漆信笺与手写家书
 */
function createAliceLetterTexture(THREE, tracker) {
  const c = makeSafeCanvas(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润手工亚麻信纸底色
  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, '#fcf7ea');
  bg.addColorStop(0.55, '#f6ebd4');
  bg.addColorStop(1, '#ebdab7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // 纤维质感微粒
  for (let i = 0; i < 900; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(180,145,95,0.06)' : 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, y, 5 + (i % 7), 1.4);
  }

  // 优雅香槟金与淡冰蓝双层信笺边饰
  ctx.strokeStyle = '#c9a65d';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, 452, 452);

  // 四角花卉卷草点缀
  const corners = [[38, 38], [474, 38], [38, 474], [474, 474]];
  ctx.fillStyle = '#c8a358';
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 淡雅书信横格线
  ctx.strokeStyle = 'rgba(148, 125, 92, 0.22)';
  ctx.lineWidth = 1.2;
  for (let y = 112; y <= 388; y += 34) {
    ctx.beginPath();
    ctx.moveTo(158, y);
    ctx.lineTo(458, y);
    ctx.stroke();
  }

  // 左侧压花：淡蓝风铃草干花标本
  ctx.save();
  ctx.strokeStyle = '#4e7a5b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(96, 425);
  ctx.bezierCurveTo(88, 320, 108, 220, 92, 118);
  ctx.stroke();

  // 细叶
  ctx.fillStyle = '#678f6f';
  const leafPts = [[94, 342, -0.55], [96, 294, 0.5], [98, 240, -0.5], [95, 190, 0.45]];
  leafPts.forEach(([lx, ly, ang]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(16, 0, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 四朵垂挂淡蓝风铃草钟形花冠
  const bells = [
    [118, 146, 0.35, 1.0],
    [76, 178, -0.45, 0.94],
    [122, 224, 0.4, 0.98],
    [78, 268, -0.35, 0.88],
  ];
  bells.forEach(([bx, by, rot, sc]) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    // 细花梗
    ctx.strokeStyle = '#5a8466';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 0);
    ctx.stroke();
    // 渐层冰蓝钟冠
    const fg = ctx.createLinearGradient(0, 0, 0, 32);
    fg.addColorStop(0, '#60a5fa');
    fg.addColorStop(0.55, '#93c5fd');
    fg.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-15, 6, -18, 22, -20, 30);
    ctx.lineTo(-8, 25);
    ctx.lineTo(0, 33);
    ctx.lineTo(8, 25);
    ctx.lineTo(20, 30);
    ctx.bezierCurveTo(18, 22, 15, 6, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  });

  // 压花固定金丝带蝴蝶结
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(76, 368);
  ctx.quadraticCurveTo(96, 358, 118, 370);
  ctx.moveTo(96, 364);
  ctx.lineTo(84, 392);
  ctx.moveTo(96, 364);
  ctx.lineTo(108, 390);
  ctx.stroke();
  ctx.restore();

  // 娟秀手写字迹与抬头（爱丽丝致姐姐大人）
  ctx.fillStyle = '#2d3a54';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('Dear Sister Sylvia,', 162, 86);

  ctx.strokeStyle = 'rgba(45, 58, 84, 0.72)';
  ctx.lineWidth = 2.0;
  const lineWidths = [258, 276, 232, 268, 245, 270, 210, 156];
  lineWidths.forEach((lw, idx) => {
    const ly = 110 + idx * 34;
    ctx.beginPath();
    ctx.moveTo(164, ly);
    for (let x = 164; x < 164 + lw; x += 14) {
      const wave = Math.sin(x * 0.14 + idx * 1.9) * 3.2;
      ctx.lineTo(x + 7, ly - 5 + wave);
      ctx.lineTo(x + 14, ly - 1 - wave * 0.5);
    }
    ctx.stroke();
  });

  ctx.fillStyle = '#334668';
  ctx.font = 'italic bold 22px Georgia, serif';
  ctx.fillText('— Alice Vesteria', 240, 412);

  // 右下角立体冰蓝与鎏金火漆印章
  const sx = 414, sy = 428;
  ctx.fillStyle = 'rgba(30, 58, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(sx + 3, sy + 4, 34, 0, Math.PI * 2);
  ctx.fill();

  const sg = ctx.createRadialGradient(sx - 8, sy - 8, 4, sx, sy, 34);
  sg.addColorStop(0, '#93c5fd');
  sg.addColorStop(0.55, '#2563eb');
  sg.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sx, sy, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#f3d47c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, 23, 0, Math.PI * 2);
  ctx.stroke();

  // 印章中心风铃雪花徽记
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(a) * 14, sy + Math.sin(a) * 14);
    ctx.stroke();
  }

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/**
 * 贴图 ②：壁炉架上维斯特利亚三姐妹温情合影油画相框贴图
 * （希尔维亚、碧翠丝、爱丽丝三姐妹暖金光晕合影）
 */
function createSistersPortraitTexture(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 古典油画暖霞窗景底色
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#2a3556');
  bg.addColorStop(0.45, '#594865');
  bg.addColorStop(0.82, '#a77667');
  bg.addColorStop(1, '#4c3228');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 背后的公爵府花园玫瑰拱门剪影与暖光晕
  const sunGlow = ctx.createRadialGradient(192, 180, 12, 192, 200, 185);
  sunGlow.addColorStop(0, 'rgba(255, 244, 210, 0.72)');
  sunGlow.addColorStop(0.5, 'rgba(253, 199, 138, 0.30)');
  sunGlow.addColorStop(1, 'rgba(42, 53, 86, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 384, 420);

  // 拱门花架
  ctx.strokeStyle = 'rgba(244, 224, 180, 0.35)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(192, 210, 140, Math.PI, Math.PI * 2);
  ctx.stroke();

  // 绘制单人优雅古典油画少女剪影函数
  function drawSister(cx, cy, scale, dressCol, hairCol, ribbonCol, tilt = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);

    // 垂肩长发背景
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.ellipse(0, 18, 36, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    // 贵族礼裙与肩部
    const dg = ctx.createLinearGradient(0, 34, 0, 145);
    dg.addColorStop(0, dressCol);
    dg.addColorStop(1, '#172554');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(-42, 140);
    ctx.quadraticCurveTo(-34, 52, -16, 40);
    ctx.lineTo(16, 40);
    ctx.quadraticCurveTo(34, 52, 42, 140);
    ctx.closePath();
    ctx.fill();

    // 白色蕾丝领口
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-18, 42);
    ctx.lineTo(0, 62);
    ctx.lineTo(18, 42);
    ctx.closePath();
    ctx.fill();

    // 颈部与柔和脸庞
    ctx.fillStyle = '#f7d8c2';
    ctx.fillRect(-7, 26, 14, 18);
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    // 温柔眉眼与笑意
    ctx.fillStyle = '#24478f';
    ctx.beginPath();
    ctx.arc(-8, 10, 2.5, 0, Math.PI * 2);
    ctx.arc(8, 10, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(244, 143, 155, 0.35)';
    ctx.beginPath();
    ctx.arc(-12, 16, 4.5, 0, Math.PI * 2);
    ctx.arc(12, 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45c5c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 19, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 银白/冰银刘海与发髻
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.arc(0, -2, 25, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.quadraticCurveTo(-10, 8, 0, -4);
    ctx.quadraticCurveTo(10, 8, 24, -4);
    ctx.lineTo(20, -18);
    ctx.lineTo(-20, -18);
    ctx.closePath();
    ctx.fill();

    // 丝带发饰
    ctx.fillStyle = ribbonCol;
    ctx.beginPath();
    ctx.ellipse(-10, -22, 10, 5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(10, -22, 10, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 长姐碧翠丝（居中稍高，典雅高贵）
  drawSister(192, 232, 1.18, '#1d4ed8', '#dce8f8', '#f6d36b', 0);
  // 希尔维亚（左侧，清冷银发与冰蓝丝带）
  drawSister(102, 274, 1.0, '#2563eb', '#eef6ff', '#7dd3fc', -0.05);
  // 小妹爱丽丝（右侧，亲昵微倾，风铃草蓝发饰）
  drawSister(282, 294, 0.9, '#3b82f6', '#e2effc', '#93c5fd', 0.08);

  // 前景散落淡蓝风铃草与金粉高光
  ctx.fillStyle = 'rgba(255, 242, 196, 0.65)';
  for (let i = 0; i < 24; i++) {
    const px = 38 + ((i * 71) % 308);
    const py = 54 + ((i * 113) % 340);
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // 鎏金巴洛克内框线
  ctx.strokeStyle = '#dfb85c';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 370, 498);
  ctx.strokeStyle = '#7c531b';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 348, 476);

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/**
 * 贴图 ③：皇家蓝菱格绞花手工针织盖毯纹理（床铺盖毯 + 飘窗抱枕）
 */
function createKnitBlanketTexture(THREE, tracker) {
  const c = makeSafeCanvas(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 皇家深蓝羊毛底
  ctx.fillStyle = '#1b3578';
  ctx.fillRect(0, 0, 512, 512);

  // 细腻毛线针脚底纹（交错 V 字针法）
  for (let y = 0; y < 512; y += 8) {
    for (let x = 0; x < 512; x += 8) {
      const bright = ((x + y) % 16 === 0) ? 0.12 : 0.05;
      ctx.strokeStyle = `rgba(186, 214, 255, ${bright})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + 1, y + 1);
      ctx.lineTo(x + 4, y + 6);
      ctx.lineTo(x + 7, y + 1);
      ctx.stroke();
    }
  }

  // 立体菱格绞花编织图案
  const step = 64;
  for (let y = 0; y <= 512; y += step) {
    for (let x = 0; x <= 512; x += step) {
      // 柔和浅蓝菱格填充
      ctx.fillStyle = ((x / step + y / step) % 2 === 0)
        ? 'rgba(59, 130, 246, 0.22)'
        : 'rgba(15, 23, 66, 0.24)';
      ctx.beginPath();
      ctx.moveTo(x, y - step * 0.5);
      ctx.lineTo(x + step * 0.5, y);
      ctx.lineTo(x, y + step * 0.5);
      ctx.lineTo(x - step * 0.5, y);
      ctx.closePath();
      ctx.fill();

      // 绞花绳索斜线阴影 + 高光
      ctx.strokeStyle = 'rgba(11, 20, 50, 0.45)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, y - step * 0.5);
      ctx.lineTo(x + step * 0.5, y);
      ctx.lineTo(x, y + step * 0.5);
      ctx.lineTo(x - step * 0.5, y);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(219, 234, 254, 0.34)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 菱格中心香槟金十字绣星花
      ctx.fillStyle = '#e7c97c';
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(243, 217, 146, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y);
      ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7);
      ctx.stroke();
    }
  }

  // 柔和延续全幅菱格针织底纹（移除生硬上下纯白/金横杠，彻底消除被面中部拼接断线！）
  return finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 1.5, ry: 1.5 });
}

/**
 * 贴图 ④：312 号宿舍皇家蓝珐琅鎏金门牌
 */
function createDormPlaqueTexture(THREE, tracker) {
  const c = makeSafeCanvas(256, 160);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, 256, 160);
  g.addColorStop(0, '#172e6e');
  g.addColorStop(0.5, '#1e3a8a');
  g.addColorStop(1, '#112254');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 160);

  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 144);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 220, 124);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ST. ASRA · EAST WING', 128, 46);

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 62px Georgia, serif';
  ctx.fillText('312', 128, 114);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('✦ SYLVIA VESTERIA ✦', 128, 136);

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/**
 * 贴图 ⑤：蓝紫梦境星轨魔法阵（入梦传送阵与天花板旋转星环）
 */
function createDreamSigilTexture(THREE, tracker) {
  const c = makeSafeCanvas(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 512);
  const cx = 256, cy = 256;

  // 外层柔光晕
  const glow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 248);
  glow.addColorStop(0, 'rgba(167, 139, 250, 0.34)');
  glow.addColorStop(0.58, 'rgba(96, 165, 250, 0.20)');
  glow.addColorStop(0.88, 'rgba(129, 140, 248, 0.28)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  // 双层星轨圆环
  ctx.strokeStyle = '#c4b5fd';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 206, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 138, 0, Math.PI * 2); ctx.stroke();

  // 十二星宫刻度与光点
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 206, cy + Math.sin(a) * 206);
    ctx.lineTo(cx + Math.cos(a) * 232, cy + Math.sin(a) * 232);
    ctx.stroke();

    ctx.fillStyle = i % 2 === 0 ? '#fde68a' : '#bae6fd';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 219, cy + Math.sin(a) * 219, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 中心八芒星与新月纹
  ctx.strokeStyle = '#e0e7ff';
  ctx.lineWidth = 2.4;
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = (i / 4) * Math.PI * 2 + pass * (Math.PI / 4);
      const px = cx + Math.cos(a) * 136;
      const py = cy + Math.sin(a) * 136;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // 细碎内环星光
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/**
 * 贴图 ⑥：高清细颗粒软木板 + 7 张带手写课表/星图/徽章邮票/折角阴影与红蜡图钉的错落纸笺
 */
function createCorkboardTexture(THREE, tracker) {
  const w = 1024;
  const h = 640;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1. 细腻自然多色温软木颗粒底纹
  const baseG = ctx.createLinearGradient(0, 0, w, h);
  baseG.addColorStop(0, '#a67b51');
  baseG.addColorStop(0.5, '#966b43');
  baseG.addColorStop(1, '#845c38');
  ctx.fillStyle = baseG;
  ctx.fillRect(0, 0, w, h);

  let seed = 31291;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 6500; i++) {
    const gx = rnd() * w;
    const gy = rnd() * h;
    const gw = 2 + rnd() * 6;
    const gh = 1.5 + rnd() * 4;
    const pick = rnd();
    ctx.fillStyle = pick < 0.34
      ? 'rgba(72, 46, 24, 0.24)'
      : pick < 0.68
        ? 'rgba(218, 178, 130, 0.20)'
        : 'rgba(130, 88, 52, 0.22)';
    ctx.fillRect(gx, gy, gw, gh);
  }
  // 内框柔和暗角
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.26, w * 0.5, h * 0.5, w * 0.62);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(42, 24, 12, 0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // 通用纸笺绘制工具（带自然投影、微卷折角与红蜡/黄铜图钉）
  function drawPinnedCard(cx, cy, cw, ch, rot, fillCol, pinCol, drawBody, { foldedCorner = false } = {}) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    // 软阴影
    ctx.fillStyle = 'rgba(32, 18, 8, 0.34)';
    ctx.fillRect(-cw * 0.5 + 8, -ch * 0.5 + 10, cw, ch);
    // 纸体
    ctx.fillStyle = fillCol;
    ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
    ctx.strokeStyle = 'rgba(110, 90, 68, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-cw * 0.5, -ch * 0.5, cw, ch);

    if (typeof drawBody === 'function') drawBody(cw, ch);

    if (foldedCorner) {
      const fs = 28;
      ctx.fillStyle = 'rgba(92, 72, 48, 0.24)';
      ctx.beginPath();
      ctx.moveTo(cw * 0.5 - fs, ch * 0.5);
      ctx.lineTo(cw * 0.5, ch * 0.5 - fs);
      ctx.lineTo(cw * 0.5, ch * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fdfaf2';
      ctx.beginPath();
      ctx.moveTo(cw * 0.5 - fs, ch * 0.5);
      ctx.lineTo(cw * 0.5, ch * 0.5 - fs);
      ctx.lineTo(cw * 0.5 - fs, ch * 0.5 - fs);
      ctx.closePath();
      ctx.fill();
    }

    // 立体图钉 / 红蜡印图钉
    ctx.fillStyle = 'rgba(20, 12, 6, 0.38)';
    ctx.beginPath();
    ctx.arc(3, -ch * 0.5 + 18, 10, 0, Math.PI * 2);
    ctx.fill();
    const pg = ctx.createRadialGradient(-3, -ch * 0.5 + 13, 2, 0, -ch * 0.5 + 16, 10);
    pg.addColorStop(0, '#fff7ed');
    pg.addColorStop(0.45, pinCol);
    pg.addColorStop(1, '#3b1518');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, -ch * 0.5 + 16, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 纸笺 1：左上《圣阿斯拉冬季课表》表格
  drawPinnedCard(178, 224, 246, 308, -0.045, '#f9f2e1', '#b91c1c', (cw, ch) => {
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 18px "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.fillText('圣阿斯拉 · 冬季课表', 0, -ch * 0.5 + 48);
    ctx.strokeStyle = '#c8a65a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-cw * 0.42, -ch * 0.5 + 58);
    ctx.lineTo(cw * 0.42, -ch * 0.5 + 58);
    ctx.stroke();
    // 课表网格
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.34)';
    ctx.lineWidth = 1.4;
    const gx0 = -cw * 0.42, gy0 = -ch * 0.5 + 72, gw = cw * 0.84, gh = ch - 102;
    ctx.strokeRect(gx0, gy0, gw, gh);
    for (let r = 1; r < 5; r++) {
      const y = gy0 + (gh / 5) * r;
      ctx.beginPath(); ctx.moveTo(gx0, y); ctx.lineTo(gx0 + gw, y); ctx.stroke();
    }
    for (let col = 1; col < 3; col++) {
      const x = gx0 + (gw / 3) * col;
      ctx.beginPath(); ctx.moveTo(x, gy0); ctx.lineTo(x, gy0 + gh); ctx.stroke();
    }
    const labels = ['水系流控', '冰霜相变', '剑术演武', '星象魔导', '咏唱简缩'];
    ctx.font = '13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    for (let r = 0; r < 5; r++) {
      const y = gy0 + (gh / 5) * (r + 0.65);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillText(labels[r], gx0 + 10, y);
      ctx.fillStyle = '#475569';
      ctx.fillText(r % 2 === 0 ? '东翼 204' : '冰系静室', gx0 + gw * 0.42, y);
    }
  }, { foldedCorner: true });

  // 纸笺 2：中上深靛蓝手绘星象星图卡
  drawPinnedCard(468, 178, 224, 214, 0.035, '#13244a', '#e2bd69', (cw, ch) => {
    ctx.strokeStyle = '#e5c16b';
    ctx.lineWidth = 2;
    ctx.strokeRect(-cw * 0.44, -ch * 0.43, cw * 0.88, ch * 0.86);
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 6, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 6, 36, 0, Math.PI * 2); ctx.stroke();
    const pts = [[-42, -8], [-12, -32], [22, -16], [40, 14], [12, 34], [-26, 26]];
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
    pts.forEach(([px, py]) => {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#fde68a';
    ctx.font = 'italic 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('STELLAE HYEMIS · 312', 0, ch * 0.40);
  });

  // 纸笺 3：右上公爵府徽章邮票与来信明信片
  drawPinnedCard(798, 194, 252, 196, -0.04, '#f7f1e3', '#991b1b', (cw, ch) => {
    // 右上角蓝金邮票锯齿框
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(cw * 0.20, -ch * 0.38, 56, 68);
    ctx.strokeStyle = '#f3d47c';
    ctx.lineWidth = 2;
    ctx.strokeRect(cw * 0.20 + 4, -ch * 0.38 + 4, 48, 60);
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath(); ctx.arc(cw * 0.20 + 28, -ch * 0.38 + 34, 14, 0, Math.PI * 2); ctx.fill();
    // 邮戳波纹
    ctx.strokeStyle = 'rgba(153, 27, 27, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cw * 0.14, -ch * 0.20, 22, 0, Math.PI * 2); ctx.stroke();
    // 手写书信行
    ctx.strokeStyle = 'rgba(42, 58, 92, 0.72)';
    ctx.lineWidth = 1.8;
    for (let r = 0; r < 5; r++) {
      const ly = -32 + r * 24;
      ctx.beginPath();
      ctx.moveTo(-cw * 0.42, ly);
      for (let x = -cw * 0.42; x < cw * 0.14; x += 12) {
        ctx.lineTo(x + 6, ly - 3 + Math.sin(x * 0.2 + r) * 2.2);
        ctx.lineTo(x + 12, ly);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Vesteria Post · Alice', -cw * 0.42, ch * 0.36);
  }, { foldedCorner: true });

  // 纸笺 4：中下淡冰蓝风铃草素描小笺
  drawPinnedCard(416, 444, 198, 224, -0.06, '#eef6ff', '#2563eb', (cw, ch) => {
    ctx.strokeStyle = '#3b6e56';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-26, 76);
    ctx.bezierCurveTo(-30, 12, 8, -28, 24, -66);
    ctx.stroke();
    [[-6, -42], [22, -22], [-18, 6], [10, 26]].forEach(([bx, by]) => {
      ctx.fillStyle = '#93c5fd';
      ctx.beginPath();
      ctx.arc(bx, by, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    });
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'italic 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Campanula · Frost', 0, ch * 0.42);
  });

  // 纸笺 5：右下诺艾儿借书清单与红蜡章便签
  drawPinnedCard(672, 434, 218, 232, 0.055, '#fbf4df', '#b91c1c', (cw, ch) => {
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 15px "Microsoft YaHei", serif';
    ctx.textAlign = 'left';
    ctx.fillText('图书馆待借清单', -cw * 0.40, -ch * 0.30);
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.65)';
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 6; r++) {
      const ly = -34 + r * 24;
      ctx.beginPath();
      ctx.moveTo(-cw * 0.40, ly);
      ctx.lineTo(cw * 0.32 - (r % 2) * 28, ly);
      ctx.stroke();
    }
    // 右下小红蜡印
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(cw * 0.24, ch * 0.28, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f3d47c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cw * 0.24, ch * 0.28, 10, 0, Math.PI * 2);
    ctx.stroke();
  }, { foldedCorner: true });

  // 纸笺 6：左下浅米黄霜晶术式便签
  drawPinnedCard(190, 488, 178, 144, 0.07, '#fef8e4', '#d97706', (cw, ch) => {
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(-36, 4);
      ctx.lineTo(-36 + Math.cos(a) * 26, 4 + Math.sin(a) * 26);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(45, 58, 84, 0.72)';
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(4, -24 + r * 18);
      ctx.lineTo(cw * 0.42, -24 + r * 18);
      ctx.stroke();
    }
  });

  // 纸笺 7：右缘小张伯爵茶配方便条
  drawPinnedCard(896, 444, 152, 168, -0.075, '#f4ecdb', '#e2bd69', (cw, ch) => {
    ctx.fillStyle = '#78350f';
    ctx.font = 'bold 13px "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.fillText('夜茶备忘', 0, -ch * 0.24);
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(-cw * 0.36, -12 + r * 22);
      ctx.lineTo(cw * 0.36, -12 + r * 22);
      ctx.stroke();
    }
  });

  // 连接两枚图钉的细细红色/金色备忘丝线
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.58)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(468, 88);
  ctx.quadraticCurveTo(632, 154, 798, 112);
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/**
 * 贴图 ⑦：壁炉炉膛熏黑耐火砖墙（漫反射 + 凹凸贴图，粗糙无高光，彻底消除木纹/反光条纹穿帮！）
 */
function createSootBrickTextures(THREE, tracker) {
  const sz = 512;
  const mapC = makeSafeCanvas(sz, sz);
  const bumpC = makeSafeCanvas(sz, sz);
  if (!mapC || !bumpC) return { map: null, bump: null };
  const ctx = mapC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  if (!ctx || !bCtx) return { map: null, bump: null };

  // 灰缝底色
  ctx.fillStyle = '#141110';
  ctx.fillRect(0, 0, sz, sz);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, sz, sz);

  const rows = 10;
  const cols = 5;
  const rh = sz / rows;
  const bw = sz / cols;
  let seed = 8821;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + offset;
      const y = r * rh;
      const pad = 4;
      const tone = Math.floor(42 + rnd() * 26);
      const redShift = Math.floor(rnd() * 14);
      ctx.fillStyle = `rgb(${tone + redShift}, ${Math.floor(tone * 0.84)}, ${Math.floor(tone * 0.74)})`;
      ctx.fillRect(x + pad, y + pad, bw - pad * 2, rh - pad * 2);

      // 砖面粗砾纹理
      for (let s = 0; s < 14; s++) {
        const sx = x + pad + rnd() * (bw - pad * 2);
        const sy = y + pad + rnd() * (rh - pad * 2);
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.28)' : 'rgba(110,95,86,0.14)';
        ctx.fillRect(sx, sy, 3 + rnd() * 6, 2 + rnd() * 4);
      }

      const bVal = Math.floor(155 + rnd() * 65);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x + pad, y + pad, bw - pad * 2, rh - pad * 2);
    }
  }

  // 炉膛中央烟熏焦黑渐变（模拟经年柴火烟迹，自然无任何横条反光）
  const soot = ctx.createRadialGradient(sz * 0.5, sz * 0.42, 24, sz * 0.5, sz * 0.45, sz * 0.54);
  soot.addColorStop(0.0, 'rgba(10, 8, 8, 0.82)');
  soot.addColorStop(0.55, 'rgba(18, 14, 12, 0.54)');
  soot.addColorStop(1.0, 'rgba(18, 14, 12, 0.14)');
  ctx.fillStyle = soot;
  ctx.fillRect(0, 0, sz, sz);

  const mapTex = finalizeCanvasTex(THREE, tracker, mapC, { repeat: false });
  const bumpTex = new THREE.CanvasTexture(bumpC);
  bumpTex.wrapS = THREE.ClampToEdgeWrapping;
  bumpTex.wrapT = THREE.ClampToEdgeWrapping;
  bumpTex.needsUpdate = true;
  return { map: mapTex, bump: tracker.tex(bumpTex) };
}

/**
 * 贴图 ⑧：皇家蓝天鹅绒窗帘织锦纹（内沿与下摆香槟金提花绣边，告别悬空硬金条！）
 */
function createRoyalCurtainTexture(THREE, tracker, sideSign) {
  const w = 512;
  const h = 512;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深邃皇家蓝天鹅绒垂直柔和绒光底色
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#122866');
  bg.addColorStop(0.35, '#1b3c8f');
  bg.addColorStop(0.75, '#17347d');
  bg.addColorStop(1.0, '#102359');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 柔和垂褶暗影与天鹅绒丝光微纹
  for (let i = 0; i < 14; i++) {
    const x = (i / 14) * w;
    const g = ctx.createLinearGradient(x, 0, x + w / 14, 0);
    g.addColorStop(0.0, 'rgba(8, 16, 44, 0.30)');
    g.addColorStop(0.45, 'rgba(126, 174, 245, 0.12)');
    g.addColorStop(1.0, 'rgba(8, 16, 44, 0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w / 14 + 1, h);
  }

  // 织锦菱格提花暗纹
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.08)';
  ctx.lineWidth = 1.2;
  for (let y = 0; y < h; y += 32) {
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 16, y);
      ctx.lineTo(x + 32, y + 16);
      ctx.lineTo(x + 16, y + 32);
      ctx.lineTo(x, y + 16);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // 内侧开合沿（左帘在 u=1 右侧，右帘在 u=0 左侧）织入典雅香槟金提花绣边
  const innerEdgeX = sideSign < 0 ? w - 34 : 0;
  ctx.fillStyle = 'rgba(226, 189, 105, 0.84)';
  ctx.fillRect(innerEdgeX + (sideSign < 0 ? 18 : 6), 0, 10, h);
  ctx.fillStyle = 'rgba(226, 189, 105, 0.45)';
  ctx.fillRect(innerEdgeX + (sideSign < 0 ? 8 : 22), 0, 4, h);

  // 底摆刺绣金纹边饰（紧贴织物表面，绝不凸出悬空金框）
  ctx.fillStyle = 'rgba(226, 189, 105, 0.80)';
  ctx.fillRect(0, h - 22, w, 10);
  ctx.fillStyle = 'rgba(226, 189, 105, 0.45)';
  ctx.fillRect(0, h - 34, w, 4);

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/**
 * 贴图 ⑧：灯罩竖向伞骨/布褶 + 上下明暗渐变暖琥珀纹理（同时作为 map 与 emissiveMap，防夜景过曝死白）
 */
function createPleatedLampshadeTexture(THREE, tracker, { pleats = 24, variant = 'desk' } = {}) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1. 柔和上下明暗渐变（中下部透光最暖亮，上下收口自然压暗呈焦糖琥珀）
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (variant === 'sconce') {
    vGrad.addColorStop(0.00, '#8d5720');
    vGrad.addColorStop(0.14, '#c48336');
    vGrad.addColorStop(0.46, '#f0c474');
    vGrad.addColorStop(0.72, '#e6b159');
    vGrad.addColorStop(0.90, '#b5742c');
    vGrad.addColorStop(1.00, '#7c4b1c');
  } else {
    vGrad.addColorStop(0.00, '#7f4c1c');
    vGrad.addColorStop(0.15, '#bd7b31');
    vGrad.addColorStop(0.48, '#f2c574');
    vGrad.addColorStop(0.74, '#e6ae58');
    vGrad.addColorStop(0.90, '#ad6e28');
    vGrad.addColorStop(1.00, '#744418');
  }
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. 清晰竖向布褶与伞骨压棱阴影/高光
  const pleatW = w / pleats;
  for (let i = 0; i < pleats; i++) {
    const x0 = i * pleatW;
    const pGrad = ctx.createLinearGradient(x0, 0, x0 + pleatW, 0);
    pGrad.addColorStop(0.00, 'rgba(72, 38, 10, 0.44)');
    pGrad.addColorStop(0.20, 'rgba(130, 74, 22, 0.14)');
    pGrad.addColorStop(0.50, 'rgba(255, 232, 178, 0.24)');
    pGrad.addColorStop(0.80, 'rgba(130, 74, 22, 0.14)');
    pGrad.addColorStop(1.00, 'rgba(72, 38, 10, 0.44)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(x0, 0, pleatW + 0.5, h);

    // 纤细竖向伞骨缝棱线
    ctx.fillStyle = 'rgba(66, 36, 10, 0.48)';
    ctx.fillRect(x0, 0, 1.5, h);
  }

  // 3. 细腻亚麻织纹水平微丝（增加近景真实布面质感）
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(92, 52, 16, 0.08)' : 'rgba(255, 236, 190, 0.06)';
    ctx.fillRect(0, y, w, 1.5);
  }

  // 4. 上下典雅香槟金编织滚边
  const drawTrim = (yTop, bandH) => {
    ctx.fillStyle = 'rgba(90, 52, 18, 0.72)';
    ctx.fillRect(0, yTop, w, bandH);
    ctx.fillStyle = 'rgba(232, 192, 104, 0.85)';
    ctx.fillRect(0, yTop + 3, w, Math.max(2, bandH - 6));
  };
  drawTrim(0, 14);
  drawTrim(h - 14, 14);

  return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
}

/**
 * 通用精雕几何工厂：饱满圆角方形鼓腹抱枕（四角捏褶 + 滚边棱脊 + 中心拉扣凹陷，彻底告别充气沙滩球！）
 */
function createPlumpSquareCushionGeo(THREE, tracker, w, h, d, { segs = 16, puff = 0.34, pinch = 0.14, tuft = 0.022 } = {}) {
  const geo = new THREE.BoxGeometry(w, h, d, segs, segs, 6);
  const pos = geo.attributes.position;
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hw; // -1..1
    const ny = y / hh; // -1..1
    const nz = z / hd; // -1..1
    const ax = Math.abs(nx);
    const ay = Math.abs(ny);
    const cornerness = ax * ay;
    // 软化方边成微凸圆角枕廓 + 四角自然布耳微捏
    const edgeBulge = 1.0 + 0.06 * (1.0 - cornerness) - pinch * Math.pow(cornerness, 2.2);
    x *= edgeBulge;
    y *= edgeBulge;
    // 枕腹向前后饱满鼓起，边缘自然收薄成缝合边，中心向内轻陷形成拉扣褶皱
    const profileX = Math.cos(Math.min(1, ax) * Math.PI * 0.5);
    const profileY = Math.cos(Math.min(1, ay) * Math.PI * 0.5);
    const belly = Math.pow(Math.max(0, profileX * profileY), 0.72);
    const r2 = nx * nx + ny * ny;
    const dimple = tuft > 0 ? Math.exp(-r2 * 14.0) * tuft : 0;
    const edgeThin = 0.24 + 0.76 * belly;
    const zSign = nz >= 0 ? 1 : -1;
    const zTarget = nz * hd * edgeThin + zSign * (belly * d * puff - dimple);
    pos.setXYZ(i, x, y, zTarget);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

// ============================================================================
// 主场景构建入口
// ============================================================================
function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const interactableMarkers = [];

  // 室内寝室关闭移轴顶部柔焦模糊（彻底消除 props 视角顶部道具柔焦糊边，保留冷暖 Split-Toning 与柔和暗角；dispose() 完整可逆还原）
  const worldStage = (typeof window !== 'undefined' && window.WorldStage3D) ? window.WorldStage3D : null;
  const prevTiltShift = (worldStage && Number.isFinite(worldStage.tiltShiftStrength))
    ? worldStage.tiltShiftStrength
    : null;
  if (worldStage && typeof worldStage.setTiltShift === 'function') {
    try {
      worldStage.setTiltShift(0.0);
    } catch (_) {}
  }

  // 共享贴图安全克隆助手（绝不污染 worldTex 缓存原纹理；异步图片纹理直接复用）
  function cloneTex(orig, rx = 1, ry = 1) {
    if (!orig || typeof orig.clone !== 'function') return null;
    if (orig.userData?.url) return orig;
    const t = orig.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  function resolveArtTex(key, fallbackBuilder) {
    const raw = worldTex?.artTexture?.(key);
    const art = raw?.isTexture ? raw : (raw?.map || null);
    return art || (typeof fallbackBuilder === 'function' ? fallbackBuilder() : null);
  }

  // 安全可选链挂接木纹 / 墙面 / 石材 / 织物 PBR 法线与粗糙度通道（零 NaN）
  function buildPbrChannels(kind, rx = 1, ry = 1, { normalScale = 0.62, bumpScale = 0.022 } = {}) {
    const out = {};
    const nSrc = worldTex?.normals?.[kind];
    const bSrc = worldTex?.bumps?.[kind];
    const rSrc = worldTex?.roughness?.[kind];
    if (nSrc) {
      const nt = cloneTex(nSrc, rx, ry);
      if (nt) {
        out.normalMap = nt;
        out.normalScale = new THREE.Vector2(normalScale, normalScale);
      }
    } else if (bSrc) {
      const bt = cloneTex(bSrc, rx, ry);
      if (bt) {
        out.bumpMap = bt;
        out.bumpScale = bumpScale;
      }
    }
    if (rSrc) {
      const rt = cloneTex(rSrc, rx, ry);
      if (rt) out.roughnessMap = rt;
    }
    return out;
  }

  // 附加古典壁画程序化贴图（星穹星图 & 公爵领雪庭素描，用于新增 3D 雕花画框）
  function createDormWallArtTex(variant) {
    const c = makeSafeCanvas(320, 400);
    if (!c) return null;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    if (variant === 'starchart') {
      const bg = g2d.createLinearGradient(0, 0, 0, 400);
      bg.addColorStop(0, '#0d1b3e');
      bg.addColorStop(0.55, '#172e63');
      bg.addColorStop(1, '#102046');
      g2d.fillStyle = bg;
      g2d.fillRect(0, 0, 320, 400);
      g2d.strokeStyle = '#e5c16b';
      g2d.lineWidth = 3;
      g2d.strokeRect(14, 14, 292, 372);
      g2d.strokeStyle = 'rgba(229, 193, 107, 0.55)';
      g2d.lineWidth = 1.6;
      [112, 86, 52].forEach((r) => {
        g2d.beginPath(); g2d.arc(160, 190, r, 0, Math.PI * 2); g2d.stroke();
      });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g2d.beginPath();
        g2d.moveTo(160 + Math.cos(a) * 52, 190 + Math.sin(a) * 52);
        g2d.lineTo(160 + Math.cos(a) * 112, 190 + Math.sin(a) * 112);
        g2d.stroke();
      }
      g2d.strokeStyle = '#93c5fd';
      g2d.lineWidth = 2;
      g2d.beginPath();
      const pts = [[108, 162], [142, 134], [174, 152], [206, 178], [186, 224], [132, 232], [108, 162]];
      pts.forEach(([px, py], i) => (i === 0 ? g2d.moveTo(px, py) : g2d.lineTo(px, py)));
      g2d.stroke();
      pts.forEach(([px, py]) => {
        g2d.fillStyle = '#fef08a';
        g2d.beginPath(); g2d.arc(px, py, 4.5, 0, Math.PI * 2); g2d.fill();
      });
      g2d.fillStyle = '#f3d47c';
      g2d.font = 'bold 16px Georgia, serif';
      g2d.textAlign = 'center';
      g2d.fillText('ATLAS COELESTIS · ST. ASRA', 160, 348);
    } else {
      const bg = g2d.createLinearGradient(0, 0, 0, 400);
      bg.addColorStop(0, '#4c79ba');
      bg.addColorStop(0.52, '#b4d6f4');
      bg.addColorStop(1, '#e6eef8');
      g2d.fillStyle = bg;
      g2d.fillRect(0, 0, 320, 400);
      g2d.fillStyle = '#5a78a8';
      g2d.beginPath();
      g2d.moveTo(0, 260); g2d.lineTo(90, 140); g2d.lineTo(175, 220); g2d.lineTo(255, 128); g2d.lineTo(320, 240);
      g2d.lineTo(320, 400); g2d.lineTo(0, 400); g2d.closePath(); g2d.fill();
      g2d.fillStyle = '#edf5ff';
      g2d.fillRect(0, 278, 320, 122);
      g2d.fillStyle = '#243a68';
      g2d.fillRect(128, 188, 64, 92);
      g2d.beginPath(); g2d.moveTo(118, 188); g2d.lineTo(160, 122); g2d.lineTo(202, 188); g2d.closePath(); g2d.fill();
      g2d.fillStyle = '#fde68a';
      g2d.fillRect(150, 212, 20, 28);
      g2d.strokeStyle = '#d4af37';
      g2d.lineWidth = 4;
      g2d.strokeRect(10, 10, 300, 380);
    }
    return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
  }

  // 定制贴图（三姐妹合影与两幅墙画优先直连 GPT 博物馆级艺术资产，原 Canvas2D 仅作兜底）
  const aliceLetterTex = createAliceLetterTexture(THREE, tracker);
  const sistersPortraitTex = resolveArtTex('painting_sisters_trio', () => createSistersPortraitTexture(THREE, tracker));
  const knitBlanketTex = createKnitBlanketTexture(THREE, tracker);
  const dreamSigilTex = createDreamSigilTexture(THREE, tracker);
  const starChartTex = resolveArtTex('painting_gallery_starchart', () => createDormWallArtTex('starchart'));
  const manorStudyTex = resolveArtTex('easel_garden_watercolor', () => createDormWallArtTex('manor'));

  // 复用共享核心材质库（全面挂接安全可选链 PBR 木纹/墙面/织物/整石大理石法线与粗糙度贴图）
  const warmWoodTex = cloneTex(worldTex?.woodPlanks?.('warm')?.map, 7, 3.2);
  const darkWoodTex = cloneTex(worldTex?.woodPlanks?.('dark')?.map, 6, 1.2);
  const oakFurnitureTex = cloneTex(worldTex?.woodPlanks?.('dark')?.map, 2.5, 2.0);
  const warmOakFurnitureTex = cloneTex(worldTex?.woodPlanks?.('warm')?.map, 2.5, 2.0);
  // 统一世界米制壁纸瓦片尺度（1.80m / 瓦片，左墙/飘窗额墙/右墙/拱肩/侧墙 100% 同比例连续零接缝）
  const WALLPAPER_TILE_M = 1.80;
  const damaskTex = cloneTex(worldTex?.damaskWallpaper?.('#e8f0fa', '#c3d5ee'), 1, 1);
  const carpetTex = cloneTex(worldTex?.royalCarpet?.('#1e3a8a', '#e8c776'), 1, 1);
  const carvedMarbleRaw = worldTex?.carvedMarble?.();
  const carvedMarbleBase = carvedMarbleRaw?.isTexture ? carvedMarbleRaw : (carvedMarbleRaw?.map || null);
  const stoneTrimTex = cloneTex(carvedMarbleBase, 2.2, 2.2);

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(warmWoodTex ? { map: warmWoodTex } : {}),
    ...buildPbrChannels('walnut', 7, 3.2, { normalScale: 0.56 }),
    roughness: 0.56,
    metalness: 0.05,
  }));
  const wainscotMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...buildPbrChannels('walnut', 6, 1.2, { normalScale: 0.68 }),
    color: 0xd8c3aa,
    roughness: 0.62,
    metalness: 0.06,
  }));
  const wallpaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(damaskTex ? { map: damaskTex } : {}),
    ...buildPbrChannels('tapestry', 1, 1, { normalScale: 0.42 }),
    roughness: 0.78,
    metalness: 0.02,
  }));
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(oakFurnitureTex ? { map: oakFurnitureTex } : {}),
    ...buildPbrChannels('walnut', 2.5, 2.0, { normalScale: 0.66 }),
    color: 0x6b472f,
    roughness: 0.46,
    metalness: 0.06,
  }));
  const warmOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(warmOakFurnitureTex ? { map: warmOakFurnitureTex } : {}),
    ...buildPbrChannels('walnut', 2.5, 2.0, { normalScale: 0.54 }),
    color: 0x9c6b45,
    roughness: 0.42,
    metalness: 0.05,
  }));
  const ivoryWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('walnut', 2, 2, { normalScale: 0.24 }),
    color: 0xe6dfd2,
    roughness: 0.52,
    metalness: 0.04,
  }));
  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(stoneTrimTex ? { map: stoneTrimTex } : {}),
    ...buildPbrChannels('marble', 2.2, 2.2, { normalScale: 0.36 }),
    color: 0xe8eef6,
    roughness: 0.46,
    metalness: 0.05,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('iron', 2, 2, { normalScale: 0.26 }),
    color: 0xdcb45c,
    roughness: 0.28,
    metalness: 0.85,
  }));
  const royalVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('tapestry', 3, 3, { normalScale: 0.36 }),
    color: 0x1e3a8a,
    roughness: 0.86,
    metalness: 0.03,
  }));
  const creamFabricMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('tapestry', 3, 3, { normalScale: 0.28 }),
    color: 0xe5dfd4,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const mutedLinenMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('tapestry', 4, 4, { normalScale: 0.30 }),
    color: 0xddd6c9,
    roughness: 0.92,
    metalness: 0.01,
  }));
  const knitBlanketMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(knitBlanketTex ? { map: knitBlanketTex } : {}),
    ...buildPbrChannels('tapestry', 3, 3, { normalScale: 0.48 }),
    color: knitBlanketTex ? 0xf2f4f8 : 0x1e3a8a,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    roughness: 0.16,
    metalness: 0.08,
  }));

  // ==========================================================================
  // 【阶段 1：精制】空间比例、三层景深构图、主建筑骨架、地面材质与 5 处出口地标
  // ==========================================================================

  // 1.1 温暖橡木人字拼木地板与中央皇家蓝香槟金羊毛地毯（绒面微理法线 + 低对比柔顺流苏归由 near.js 统一承接）
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(27.2, 9.2)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.2);
  floor.receiveShadow = true;
  group.add(floor);

  const carpetGroup = new THREE.Group();
  carpetGroup.position.set(0.3, 0.014, 0.35);
  const carpetBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(11.4, 0.026, 4.4)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: carpetTex,
      ...buildPbrChannels('tapestry', 10, 4, { normalScale: 0.48 }),
      roughness: 0.94,
      metalness: 0.01,
    }))
  );
  // 屏蔽 48m 方向光硬锯齿长影，由 near.js 高精柔边三层贴地靴影与全家具接触 AO 呈现丝滑柔和阴影！
  carpetBase.receiveShadow = false;
  carpetGroup.add(carpetBase);
  group.add(carpetGroup);

  // 1.2 真实镂空后墙（围绕 x=2.6 宽 4.4m 的高大雪景飘窗开口）+ 左右端墙
  const backZ = -3.7;
  const wallH = 8.4;
  const wainscotH = 1.55;

  function applyWorldWallpaperUV(geo, cx, cy, cz) {
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    if (!pos || !norm || !uv) return geo;
    for (let i = 0; i < pos.count; i++) {
      const wx = cx + pos.getX(i);
      const wy = cy + pos.getY(i);
      const wz = cz + pos.getZ(i);
      const nx = Math.abs(norm.getX(i));
      const nz = Math.abs(norm.getZ(i));
      if (nz >= 0.5) {
        uv.setXY(i, (wx + 13.4) / WALLPAPER_TILE_M, (wy - wainscotH) / WALLPAPER_TILE_M);
      } else if (nx >= 0.5) {
        uv.setXY(i, (wz - backZ) / WALLPAPER_TILE_M, (wy - wainscotH) / WALLPAPER_TILE_M);
      } else {
        uv.setXY(i, (wx + 13.4) / WALLPAPER_TILE_M, (wz - backZ) / WALLPAPER_TILE_M);
      }
    }
    uv.needsUpdate = true;
    return geo;
  }

  function addWallSegment(xCenter, width, yBot, yTop, zPos, rotY = 0) {
    const h = yTop - yBot;
    if (h <= 0.01 || width <= 0.01) return;
    // 分割护墙板下段与锦缎壁纸上段
    const splitY = Math.min(yTop, Math.max(yBot, wainscotH));
    if (splitY > yBot + 0.01) {
      const wh = splitY - yBot;
      const lower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, wh, 0.34)), wainscotMat);
      lower.position.set(xCenter, yBot + wh * 0.5, zPos);
      lower.rotation.y = rotY;
      lower.receiveShadow = true;
      group.add(lower);
    }
    if (yTop > splitY + 0.01) {
      const uh = yTop - splitY;
      const cy = splitY + uh * 0.5;
      const upperGeo = tracker.geo(applyWorldWallpaperUV(new THREE.BoxGeometry(width, uh, 0.3), xCenter, cy, zPos));
      const upper = new THREE.Mesh(upperGeo, wallpaperMat);
      upper.position.set(xCenter, cy, zPos);
      upper.rotation.y = rotY;
      upper.receiveShadow = true;
      group.add(upper);
    }
  }

  // 后墙左段 [-13.4, 0.4] -> center -6.5, width 13.8
  addWallSegment(-6.5, 13.8, 0, wallH, backZ);
  // 后墙右段 [4.8, 13.4] -> center 9.1, width 8.6
  addWallSegment(9.1, 8.6, 0, wallH, backZ);
  // 飘窗下矮墙 [0.4, 4.8], y: 0..0.92
  addWallSegment(2.6, 4.4, 0, 0.92, backZ);
  // 飘窗上额墙 [0.4, 4.8], y: 5.55..8.4
  addWallSegment(2.6, 4.4, 5.55, wallH, backZ);

  // 左右侧墙（x = -13.3 和 x = +13.3）
  [-13.3, 13.3].forEach((sx) => {
    const sideLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, wainscotH, 9.0)), wainscotMat);
    sideLower.position.set(sx, wainscotH * 0.5, 0.4);
    const sideCy = wainscotH + (wallH - wainscotH) * 0.5;
    const sideUpperGeo = tracker.geo(applyWorldWallpaperUV(new THREE.BoxGeometry(0.32, wallH - wainscotH, 9.0), sx, sideCy, 0.4));
    const sideUpper = new THREE.Mesh(sideUpperGeo, wallpaperMat);
    sideUpper.position.set(sx, sideCy, 0.4);
    group.add(sideLower, sideUpper);
  });

  // 护墙板腰线木雕压条与踢脚线
  const railGeoL = tracker.geo(new THREE.BoxGeometry(13.85, 0.12, 0.42));
  const railGeoR = tracker.geo(new THREE.BoxGeometry(8.65, 0.12, 0.42));
  const chairRailL = new THREE.Mesh(railGeoL, darkOakMat);
  chairRailL.position.set(-6.5, wainscotH, backZ + 0.04);
  const chairRailR = new THREE.Mesh(railGeoR, darkOakMat);
  chairRailR.position.set(9.1, wainscotH, backZ + 0.04);
  const baseBoardL = new THREE.Mesh(railGeoL, darkOakMat);
  baseBoardL.position.set(-6.5, 0.1, backZ + 0.05);
  const baseBoardR = new THREE.Mesh(railGeoR, darkOakMat);
  baseBoardR.position.set(9.1, 0.1, backZ + 0.05);
  group.add(chairRailL, chairRailR, baseBoardL, baseBoardR);

  // 1.3 外露斜屋顶橡木桁架梁（双坡厚实木板 + 纵檩 + 细椽 + 7 榀雕花中柱/斜撑/双弧形木托撑屋架）
  const roofGroup = new THREE.Group();
  const roofSlopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkWoodTex ? { map: cloneTex(worldTex?.woodPlanks?.('dark')?.map, 10, 3) } : {}),
    ...buildPbrChannels('walnut', 10, 3, { normalScale: 0.62 }),
    color: 0x452d1e,
    roughness: 0.78,
    metalness: 0.04,
  }));
  // 后坡与前坡木板天花板
  const backSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(27.2, 0.24, 6.2)), roofSlopeMat);
  backSlope.position.set(0, 7.65, -2.0);
  backSlope.rotation.x = 0.42;
  const frontSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(27.2, 0.24, 6.2)), roofSlopeMat);
  frontSlope.position.set(0, 7.65, 2.8);
  frontSlope.rotation.x = -0.42;
  // 屋脊主梁 + 两侧外露重型橡木纵檩 + 墙顶托梁檐线
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(27.2, 0.38, 0.38)), darkOakMat);
  ridgeBeam.position.set(0, 8.85, 0.4);
  const dormPurlinGeo = tracker.geo(new THREE.BoxGeometry(27.2, 0.24, 0.24));
  const purlinB = new THREE.Mesh(dormPurlinGeo, darkOakMat);
  purlinB.position.set(0, 7.62, -1.72);
  const purlinF = new THREE.Mesh(dormPurlinGeo, darkOakMat);
  purlinF.position.set(0, 7.62, 2.52);
  const wallPlateB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(27.0, 0.24, 0.34)), darkOakMat);
  wallPlateB.position.set(0, 6.32, backZ + 0.22);
  const wallPlateGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(26.8, 0.045, 0.36)), brassMat);
  wallPlateGold.position.set(0, 6.18, backZ + 0.24);
  roofGroup.add(backSlope, frontSlope, ridgeBeam, purlinB, purlinF, wallPlateB, wallPlateGold);

  // 密集次级外露斜屋面橡木细椽（Common Rafters，显著增强古典阁楼斜屋顶节奏感）
  const commonRafterGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.14, 5.5));
  for (let rx = -11.4; rx <= 11.4; rx += 1.9) {
    const crB = new THREE.Mesh(commonRafterGeo, warmOakMat);
    crB.position.set(rx, 7.60, -1.85);
    crB.rotation.x = 0.42;
    const crF = new THREE.Mesh(commonRafterGeo, warmOakMat);
    crF.position.set(rx, 7.60, 2.65);
    crF.rotation.x = -0.42;
    roofGroup.add(crB, crF);
  }

  // 7 榀精雕哥特外露橡木桁架梁（彻底移除前景无墙悬空断梁 kneeBraceF，取消飘窗贴边与吊灯中轴冲突墙柱/白锥牛腿！）
  const trussDefs = [
    { x: -12.2, hasPost: true },
    { x: -8.95, hasPost: true },
    { x: -4.30, hasPost: true },
    { x: -1.35, hasPost: false },
    { x: 5.65,  hasPost: false },
    { x: 9.10,  hasPost: false },
    { x: 12.2,  hasPost: true },
  ];
  const tieBeamGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.32, 8.9));
  const rafterGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.30, 5.6));
  const wallPostGeo = tracker.geo(new THREE.BoxGeometry(0.30, 6.36, 0.32));
  const kingPostGeo = tracker.geo(new THREE.BoxGeometry(0.22, 2.38, 0.22));
  const queenStrutGeo = tracker.geo(new THREE.BoxGeometry(0.16, 1.85, 0.16));
  const trussStrapGeo = tracker.geo(new THREE.BoxGeometry(0.33, 0.38, 0.28));
  const trussPendantGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.08, 0.09),
    new THREE.Vector2(0.11, 0.20),
    new THREE.Vector2(0.08, 0.30),
    new THREE.Vector2(0.12, 0.34),
  ], 10));
  // 精致阶梯雕花胡桃木托座（仅用于外侧承重柱，告别倒扣白塑料圆锥！）
  const wallBracketGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.28, 0.36));

  // 后墙弧形哥特木托撑（仅挂接有真实后墙承重柱的桁架）
  const kneeBraceBGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 4.92, backZ + 0.20),
    new THREE.Vector3(0, 5.62, backZ + 0.38),
    new THREE.Vector3(0, 6.18, backZ + 1.06),
    new THREE.Vector3(0, 6.28, backZ + 1.88)
  ), 14, 0.095, 8, false));

  trussDefs.forEach(({ x: tx, hasPost }) => {
    const tG = new THREE.Group();
    tG.position.x = tx;
    const tie = new THREE.Mesh(tieBeamGeo, darkOakMat);
    tie.position.set(0, 6.38, 0.4);
    const rafB = new THREE.Mesh(rafterGeo, darkOakMat);
    rafB.position.set(0, 7.52, -1.8);
    rafB.rotation.x = 0.42;
    const rafF = new THREE.Mesh(rafterGeo, darkOakMat);
    rafF.position.set(0, 7.52, 2.6);
    rafF.rotation.x = -0.42;
    const king = new THREE.Mesh(kingPostGeo, darkOakMat);
    king.position.set(0, 7.56, 0.4);
    const strap = new THREE.Mesh(trussStrapGeo, brassMat);
    strap.position.set(0, 6.38, 0.4);
    const pend = new THREE.Mesh(trussPendantGeo, brassMat);
    pend.position.set(0, 5.90, 0.4);
    // 两侧对称人字斜撑
    const qsB = new THREE.Mesh(queenStrutGeo, warmOakMat);
    qsB.position.set(0, 7.12, -0.35);
    qsB.rotation.x = -0.68;
    const qsF = new THREE.Mesh(queenStrutGeo, warmOakMat);
    qsF.position.set(0, 7.12, 1.15);
    qsF.rotation.x = 0.68;
    tG.add(tie, rafB, rafF, king, strap, pend, qsB, qsF);
    if (hasPost) {
      const post = new THREE.Mesh(wallPostGeo, darkOakMat);
      post.position.set(0, 3.18, backZ + 0.14);
      const bracket = new THREE.Mesh(wallBracketGeo, warmOakMat);
      bracket.position.set(0, 4.78, backZ + 0.22);
      const braceB = new THREE.Mesh(kneeBraceBGeo, darkOakMat);
      tG.add(post, bracket, braceB);
    }
    roofGroup.add(tG);
  });
  group.add(roofGroup);

  // 1.4 远景层：窗外真实 3D 冬夜雪景盒（天空穹幕、远方圣阿斯拉钟塔、覆雪松林）
  const outdoorGroup = new THREE.Group();
  outdoorGroup.position.set(2.6, 0, -4.4);
  group.add(outdoorGroup);

  // 窗外渐变动态天空幕（实时联动昼夜与闪电）
  const outSkyMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.FrontSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x09132e) },
      uMid: { value: new THREE.Color(0x162b58) },
      uHor: { value: new THREE.Color(0x36548a) },
      uFlash: { value: 0 },
      uStarAlpha: { value: 1.0 },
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
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHor;
      uniform float uFlash;
      uniform float uStarAlpha;
      uniform float uTime;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      void main() {
        vec3 col = mix(uHor, uMid, smoothstep(0.05, 0.45, vUv.y));
        col = mix(col, uTop, smoothstep(0.4, 0.95, vUv.y));
        // 窗外清冷皓月与月晕
        vec2 moonP = (vUv - vec2(0.72, 0.76)) * vec2(1.45, 1.0);
        float mr = length(moonP);
        float moonDisc = 1.0 - smoothstep(0.052, 0.062, mr);
        float moonHalo = exp(-mr * mr * 36.0) * 0.45;
        col += vec3(0.88, 0.94, 1.0) * (moonDisc * 1.1 + moonHalo) * (0.35 + 0.65 * uStarAlpha);
        // 闪烁繁星
        vec2 grid = floor(vUv * vec2(52.0, 34.0));
        float rnd = hash(grid);
        if (rnd > 0.965 && vUv.y > 0.32) {
          float tw = 0.55 + 0.45 * sin(uTime * 2.8 + rnd * 90.0);
          col += vec3(0.85, 0.93, 1.0) * tw * uStarAlpha * 0.85;
        }
        col += vec3(0.72, 0.84, 1.0) * uFlash * 0.75;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const outSkyPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(26, 15)), outSkyMat);
  outSkyPane.position.set(0, 5.2, -16.5);
  outSkyPane.userData.isOutdoorPlaceholder = true;
  outdoorGroup.add(outSkyPane);

  // 窗外覆雪庭院坡地
  const snowGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.82,
    metalness: 0.04,
  }));
  const outSnowGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(24, 17)), snowGroundMat);
  outSnowGround.rotation.x = -Math.PI * 0.5;
  outSnowGround.position.set(0, -0.35, -8.5);
  outSnowGround.userData.isOutdoorPlaceholder = true;
  outdoorGroup.add(outSnowGround);

  // 窗外远景：圣阿斯拉学院远方钟塔尖顶剪影与暖金发光钟盘
  const silhouetteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2c4b,
    roughness: 0.85,
    metalness: 0.08,
  }));
  const towerRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x16223d,
    roughness: 0.75,
  }));
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-1.35, -0.4, -13.2);
  towerGroup.userData.isOutdoorPlaceholder = true;
  const towerShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.0, 7.6, 2.0)), silhouetteMat);
  towerShaft.position.y = 3.8;
  const towerSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.5, 4.2, 4)), towerRoofMat);
  towerSpire.rotation.y = Math.PI * 0.25;
  towerSpire.position.y = 9.7;
  const spireTip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.06, 1.2, 6)), brassMat);
  spireTip.position.y = 12.1;
  // 远方钟塔微光表盘
  const clockDialMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.clockFace(),
    color: 0xffe9b0,
  }));
  const towerClock = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.56, 20)), clockDialMat);
  towerClock.position.set(0, 6.2, 1.03);
  const clockHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd27a,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clockHalo = new THREE.Sprite(clockHaloMat);
  clockHalo.position.set(0, 6.2, 1.1);
  clockHalo.scale.set(2.4, 2.4, 1);
  // 旁侧教学楼远景剪影与数扇点亮小窗
  const wingHall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.8, 3.6, 2.2)), silhouetteMat);
  wingHall.position.set(4.1, 1.8, -1.2);
  const wingRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(4.8, 2.1, 4)), towerRoofMat);
  wingRoof.rotation.y = Math.PI * 0.25;
  wingRoof.scale.set(1.25, 1, 0.65);
  wingRoof.position.set(4.1, 4.6, -1.2);
  const distWinMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdc8a }));
  const distWinGeo = tracker.geo(new THREE.PlaneGeometry(0.32, 0.52));
  [2.1, 3.1, 4.2, 5.3, 6.2].forEach((wx, i) => {
    const dw = new THREE.Mesh(distWinGeo, distWinMat);
    dw.position.set(wx, 2.0 + (i % 2) * 0.85, -0.05);
    towerGroup.add(dw);
  });
  towerGroup.add(towerShaft, towerSpire, spireTip, towerClock, clockHalo, wingHall, wingRoof);
  outdoorGroup.add(towerGroup);

  // 窗外覆雪松林占位组（整组打标 isOutdoorPlaceholder，使 far.js 可连同 InstancedMesh 树冠一并可逆隐藏！）
  const outdoorPinesGroup = new THREE.Group();
  outdoorPinesGroup.name = 'dorm_outdoor_placeholder_pines';
  outdoorPinesGroup.userData.isOutdoorPlaceholder = true;
  outdoorGroup.add(outdoorPinesGroup);
  const outdoorPines = [];
  [
    [-3.6, -0.35, -5.8, 0.82, 11],
    [2.7, -0.35, -6.2, 0.88, 23],
    [-4.8, -0.35, -10.0, 1.08, 37],
    [1.6, -0.35, -10.8, 1.0, 51],
  ].forEach(([px, py, pz, sc, sd]) => {
    const pine = H.createStylizedTree(tracker, { style: 'snowPine', scale: sc, seed: sd });
    pine.group.position.set(px, py, pz);
    outdoorPinesGroup.add(pine.group);
    outdoorPines.push(pine);
  });

  // 1.5 5 处出口地标建筑实景 + 精准无重叠 Portal 生成
  // 透明 RGBA 精雕二次元门牌构造器（H.createHeraldicPlaqueMesh，零框套框 + 同剪影柔影 + 精准居中锐利金字）
  const DORM_PLAQUE_LAYOUTS = {
    plaque_asra_library: { titleY: 0.545, subY: 0.678, singleY: 0.590, maxW: 0.68, titlePx: 72, subPx: 28 },
    plaque_asra_alchemy: { titleY: 0.498, subY: 0.625, singleY: 0.540, maxW: 0.66, titlePx: 70, subPx: 27 },
    plaque_asra_water:   { titleY: 0.535, subY: 0.675, singleY: 0.580, maxW: 0.66, titlePx: 74, subPx: 29 },
    plaque_asra_ice:     { titleY: 0.475, subY: 0.615, singleY: 0.515, maxW: 0.68, titlePx: 72, subPx: 28 },
  };

  function buildDormSculptedPlaque({
    textureKey = 'plaque_asra_library',
    width = 1.44,
    height = 0.72,
    title = '',
    subtitle = '',
    titleColor = '#fff4cf',
    subtitleColor = '#bae6fd',
    emissiveHex = 0x2563eb,
  } = {}) {
    if (!H || typeof H.createHeraldicPlaqueMesh !== 'function') {
      return new THREE.Group();
    }
    const safeW = Math.max(0.4, Number(width) || 1.44);
    const safeH = Math.max(0.25, Number(height) || 0.72);
    const plaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey,
      width: safeW,
      height: safeH,
      depth: 0.04,
      title: '',
      subtitle: '',
      labelPlate: false,
      frameStyle: 'gold',
      mounting: 'wall',
    });
    for (let i = 0; i < plaque.children.length; i++) {
      const ch = plaque.children[i];
      if (ch && ch !== plaque.plateMesh) ch.visible = false;
    }
    const plateMesh = plaque.plateMesh;
    if (plateMesh) {
      const fw = Math.min(safeW, safeH) * 0.095;
      const innerW = Math.max(0.10, safeW * 0.5 - fw) * 2.02;
      const innerH = Math.max(0.08, safeH * 0.5 - fw) * 2.02;
      plateMesh.scale.set(safeW / innerW, safeH / innerH, 1);
      plateMesh.position.set(0, 0, 0.024);
      plateMesh.castShadow = false;
      plateMesh.receiveShadow = true;
      const pm = plateMesh.material;
      if (pm) {
        pm.color.setHex(0xffffff);
        pm.transparent = true;
        pm.alphaTest = 0.16;
        pm.depthWrite = true;
        pm.roughness = 0.52;
        pm.metalness = 0.14;
        pm.emissive = new THREE.Color(emissiveHex);
        if (pm.map) {
          pm.emissiveMap = pm.map;
          pm.map.anisotropy = Math.max(pm.map.anisotropy || 1, 8);
          pm.map.needsUpdate = true;
        }
        pm.emissiveIntensity = 0.14;
        pm.needsUpdate = true;
        if (pm.map) {
          const shadowMat = tracker.mat(new THREE.MeshBasicMaterial({
            map: pm.map,
            color: 0x000000,
            transparent: true,
            opacity: 0.26,
            alphaTest: 0.16,
            depthWrite: false,
          }));
          const shadowMesh = new THREE.Mesh(plateMesh.geometry, shadowMat);
          shadowMesh.scale.copy(plateMesh.scale);
          shadowMesh.position.set(0.018, -0.022, 0.006);
          shadowMesh.renderOrder = 1;
          plaque.add(shadowMesh);
        }
      }
    }
    if ((title || subtitle) && textureKey !== 'plaque_dorm_312') {
      const c = makeSafeCanvas(1024, 512);
      const ctx = c && c.getContext ? c.getContext('2d') : null;
      if (ctx) {
        ctx.clearRect(0, 0, 1024, 512);
        const layout = DORM_PLAQUE_LAYOUTS[textureKey] || DORM_PLAQUE_LAYOUTS.plaque_asra_library;
        const cx = 512;
        const maxTextW = 1024 * layout.maxW;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        if (title) {
          const ty = 512 * (subtitle ? layout.titleY : layout.singleY);
          ctx.font = `700 ${layout.titlePx}px "Noto Serif SC", "Songti SC", "Microsoft YaHei", Georgia, serif`;
          ctx.save();
          ctx.shadowColor = 'rgba(3, 8, 22, 0.95)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 3;
          ctx.lineWidth = 6.0;
          ctx.strokeStyle = 'rgba(4, 10, 28, 0.94)';
          ctx.strokeText(title, cx, ty, maxTextW);
          ctx.fillStyle = titleColor;
          ctx.fillText(title, cx, ty, maxTextW);
          ctx.restore();
        }
        if (subtitle) {
          const sy = 512 * layout.subY;
          ctx.font = `700 ${layout.subPx}px "Cinzel", Georgia, "Microsoft YaHei", serif`;
          ctx.save();
          ctx.shadowColor = 'rgba(3, 8, 22, 0.92)';
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 2;
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(4, 10, 28, 0.88)';
          ctx.strokeText(subtitle, cx, sy, maxTextW * 0.94);
          ctx.fillStyle = subtitleColor;
          ctx.fillText(subtitle, cx, sy, maxTextW * 0.94);
          ctx.restore();
        }
        const textTex = finalizeCanvasTex(THREE, tracker, c, { repeat: false });
        const textMat = tracker.mat(new THREE.MeshBasicMaterial({
          map: textTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }));
        const textPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(safeW, safeH)), textMat);
        textPlane.position.set(0, 0, 0.038);
        textPlane.renderOrder = 4;
        plaque.add(textPlane);
      }
    }
    return plaque;
  }

  // (A) 左侧 312号雕花寝室大门（通往 academy_cloister）
  const dormDoorGroup = new THREE.Group();
  dormDoorGroup.position.set(-13.06, 0, 0.9);
  dormDoorGroup.rotation.y = Math.PI * 0.5;
  const doorFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 3.65, 0.28)), stoneTrimMat);
  doorFrame.position.y = 1.825;
  const doorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 3.35, 0.16)), darkOakMat);
  doorLeaf.position.set(0, 1.68, 0.08);
  // 门板浮雕框线与黄铜门把手
  const panelGeo = tracker.geo(new THREE.BoxGeometry(1.18, 1.1, 0.05));
  const pTop = new THREE.Mesh(panelGeo, warmOakMat);
  pTop.position.set(0, 2.42, 0.16);
  const pBot = new THREE.Mesh(panelGeo, warmOakMat);
  pBot.position.set(0, 0.95, 0.16);
  const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.08, 10, 10)), brassMat);
  knob.position.set(0.58, 1.56, 0.22);
  // 312 号透明 RGBA 精雕二次元门牌（plaque_dorm_312 原图自带鎏金「312」与双翼星徽，贴实西墙并配后锚墙托零浮空！）
  const plaque = buildDormSculptedPlaque({
    textureKey: 'plaque_dorm_312',
    width: 1.08,
    height: 0.72,
    emissiveHex: 0x1d4ed8,
  });
  plaque.name = 'dorm_room_312_plaque';
  plaque.position.set(0, 4.46, -0.02);
  const plaqueWallMountGeo = tracker.geo(new THREE.BoxGeometry(0.06, 0.06, 0.10));
  [-0.32, 0.32].forEach((mx) => {
    const pm = new THREE.Mesh(plaqueWallMountGeo, brassMat);
    pm.position.set(mx, 4.46, -0.05);
    dormDoorGroup.add(pm);
  });
  dormDoorGroup.add(doorFrame, doorLeaf, pTop, pBot, knob, plaque);
  group.add(dormDoorGroup);

  // (B) 左后北侧书廊便道拱门（通往 library）
  const libDoorGroup = new THREE.Group();
  libDoorGroup.position.set(-13.06, 0, -1.5);
  libDoorGroup.rotation.y = Math.PI * 0.5;
  const libFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.65, 3.25, 0.24)), stoneTrimMat);
  libFrame.position.y = 1.62;
  const libLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 2.98, 0.14)), warmOakMat);
  libLeaf.position.set(0, 1.49, 0.07);
  const libDoorPlaque = buildDormSculptedPlaque({
    textureKey: 'plaque_asra_library',
    width: 1.44,
    height: 0.72,
    title: '星穹图书馆',
    subtitle: 'BIBLIOTHECA ASRA',
    emissiveHex: 0x3b82f6,
  });
  libDoorPlaque.name = 'dorm_library_exit_plaque';
  libDoorPlaque.position.set(0, 3.68, -0.02);
  [-0.42, 0.42].forEach((mx) => {
    const lm = new THREE.Mesh(plaqueWallMountGeo, brassMat);
    lm.position.set(mx, 3.68, -0.05);
    libDoorGroup.add(lm);
  });
  libDoorGroup.add(libFrame, libLeaf, libDoorPlaque);
  group.add(libDoorGroup);

  // (C) 右前东侧楼梯拱口（通往 cafeteria）与右后侧窗楼梯口（通往 training_field）
  function addEastStairPortalArch(zPos, accentHex, plaqueTitle, plaqueSub, plaqueName) {
    const sg = new THREE.Group();
    sg.position.set(13.06, 0, zPos);
    sg.rotation.y = -Math.PI * 0.5;
    const archPillarGeo = tracker.geo(new THREE.BoxGeometry(0.28, 3.4, 0.32));
    const pl = new THREE.Mesh(archPillarGeo, stoneTrimMat);
    pl.position.set(-0.88, 1.7, 0);
    const pr = new THREE.Mesh(archPillarGeo, stoneTrimMat);
    pr.position.set(0.88, 1.7, 0);
    const archTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.15, 8, 18, Math.PI)), stoneTrimMat);
    archTop.position.set(0, 3.35, 0);
    // 贴合拱顶的雕刻拱心石（无缝承托上方楼梯门牌，告别悬停拱洞空隙！）
    const archKeystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.36, 0.32)), stoneTrimMat);
    archKeystone.position.set(0, 4.24, 0.0);
    const archKeyGold = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), brassMat);
    archKeyGold.scale.set(1, 1.2, 0.45);
    archKeyGold.position.set(0, 4.24, 0.17);
    const recess = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.54, 3.35)), tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1f2738,
      roughness: 0.9,
    })));
    recess.position.set(0, 1.68, -0.06);
    // 3 级木台阶暗示通往楼下食堂与训练场
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.18, 0.28)), warmOakMat);
      step.position.set(0, 0.09 + i * 0.18, 0.12 - i * 0.12);
      sg.add(step);
    }
    const exitPlaque = buildDormSculptedPlaque({
      textureKey: 'plaque_asra_library',
      width: 1.48,
      height: 0.74,
      title: plaqueTitle,
      subtitle: plaqueSub,
      emissiveHex: accentHex,
    });
    exitPlaque.name = plaqueName;
    // 门牌退贴东墙实面（z_local = -0.03，紧靠墙面 z_local = -0.08）并配双后托座严密锚墙！
    exitPlaque.position.set(0, 4.74, -0.03);
    [-0.44, 0.44].forEach((mx) => {
      const em = new THREE.Mesh(plaqueWallMountGeo, brassMat);
      em.position.set(mx, 4.74, -0.06);
      sg.add(em);
    });
    sg.add(pl, pr, archTop, archKeystone, archKeyGold, recess, exitPlaque);
    group.add(sg);
  }
  addEastStairPortalArch(0.9, 0x2563eb, '学院食堂', 'REFECTORY · ST. ASRA', 'dorm_cafeteria_exit_plaque');
  addEastStairPortalArch(-1.45, 0x2563eb, '演武训练场', 'TRAINING FIELD · ST. ASRA', 'dorm_training_exit_plaque');

  // (D) 中左地面入梦传送星阵（收束贴合地毯单一内区，常态隐去，入梦态或贴近时柔和浮现！）
  const dreamPortalPadMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(dreamSigilTex ? { map: dreamSigilTex } : {}),
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const dreamPortalPad = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.12, 1.12)), dreamPortalPadMat);
  dreamPortalPad.rotation.x = -Math.PI * 0.5;
  dreamPortalPad.position.set(-2.2, 0.033, -1.24);
  dreamPortalPad.visible = false;
  group.add(dreamPortalPad);

  // 统一净化本场景 FloorMarker：永久隐藏胸口高度硬边 OctahedronGeometry 菱形纸片，地面星环仅玩家距其 < 2.2m 才柔和淡入
  function wrapProximityFloorMarker(marker) {
    let ringMesh = null;
    let ringMat = null;
    if (marker && marker.group && Array.isArray(marker.group.children)) {
      marker.group.children.forEach((child) => {
        if (child && child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
          ringMesh = child;
          ringMat = child.material;
          ringMat.uniforms.uOpacity.value = 0;
          ringMesh.visible = false;
        } else if (child && child.isMesh) {
          child.visible = false;
        }
      });
    }
    return {
      marker,
      ringMesh,
      ringMat,
      updateWithProximity(elapsed, px, pz) {
        if (!marker || !marker.group) return;
        const dist = Math.hypot(px - marker.group.position.x, pz - marker.group.position.z);
        const lin = dist < 2.2 ? Math.max(0, Math.min(1, (2.2 - dist) / 0.85)) : 0;
        const fade = lin * lin * (3 - 2 * lin);
        if (fade > 0.005) {
          marker.update(elapsed);
          if (ringMesh && ringMat) {
            ringMesh.visible = true;
            ringMat.uniforms.uOpacity.value *= fade;
          }
        } else if (ringMesh && ringMat) {
          ringMat.uniforms.uOpacity.value = 0;
          ringMesh.visible = false;
        }
      },
    };
  }

  // 使用 H.buildPortalsFromMeta 构建全部 5 处无重叠权威出口
  const { portals, spawns, markers: rawPortalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      academy_cloister: { x: -11.4, z: 0.9, spawnX: -9.4, spawnZ: 0.9, color: 0x60a5fa, radius: 1.9 },
      library: { x: -11.4, z: -1.4, spawnX: -9.4, spawnZ: -1.0, color: 0xc4b5fd, radius: 1.85 },
      dream_duel_arena: { x: -2.2, z: -1.6, spawnX: -2.2, spawnZ: 0.4, color: 0xa78bfa, radius: 1.45 },
      cafeteria: { x: 11.4, z: 0.9, spawnX: 9.4, spawnZ: 0.9, color: 0xfbbf24, radius: 1.9 },
      training_field: { x: 11.4, z: -1.4, spawnX: 9.4, spawnZ: -1.0, color: 0x38bdf8, radius: 1.85 },
    },
    SCENE_META.walkBounds
  );
  const portalMarkers = rawPortalMarkers.map((mk) => wrapProximityFloorMarker(mk));
  spawns.default = [0.6, 0.7];

  // ==========================================================================
  // 【阶段 2：再精细化】核心家具精雕细琢、布艺褶皱、器皿书卷与前景层次
  // ==========================================================================

  // 2.1 深凹哥特雪景飘窗卧榻（x = 2.6, z = -3.7：真 3D 窗格 + 软垫抱枕 + 9 褶雕塑绒帘）
  const bayWinGroup = new THREE.Group();
  bayWinGroup.position.set(2.6, 0, backZ);
  group.add(bayWinGroup);

  // 飘窗深凹窗龛（bayDepth = 1.06，带立体护墙镶框侧壁、藻井顶板与抽屉式卧榻底柜）
  const bayDepth = 1.06;
  const bayLinerGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.78, bayDepth + 0.16));
  const baySideL = new THREE.Mesh(bayLinerGeo, ivoryWoodMat);
  baySideL.position.set(-2.26, 3.28, -bayDepth * 0.48);
  const baySideR = new THREE.Mesh(bayLinerGeo, ivoryWoodMat);
  baySideR.position.set(2.26, 3.28, -bayDepth * 0.48);
  // 侧壁内嵌木框浮雕
  const revealTrimGeo = tracker.geo(new THREE.BoxGeometry(0.05, 3.6, bayDepth * 0.72));
  [-2.15, 2.15].forEach((rx) => {
    const rev = new THREE.Mesh(revealTrimGeo, warmOakMat);
    rev.position.set(rx, 3.28, -bayDepth * 0.48);
    bayWinGroup.add(rev);
  });
  const bayCeiling = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.74, 0.22, bayDepth + 0.22)), ivoryWoodMat);
  bayCeiling.position.set(0, 5.62, -bayDepth * 0.48);
  const baySeat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.82, 0.16, 1.38)), warmOakMat);
  baySeat.position.set(0, 0.96, -0.32);
  baySeat.receiveShadow = true;
  const bayBaseFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.62, 0.92, 0.46)), ivoryWoodMat);
  bayBaseFront.position.set(0, 0.46, 0.14);
  // 卧榻底座三格雕花储物抽屉与黄铜拉环
  const drawerFaceGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.56, 0.06));
  const drawerPullGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.012, 6, 12));
  [-1.45, 0, 1.45].forEach((dx) => {
    const df = new THREE.Mesh(drawerFaceGeo, warmOakMat);
    df.position.set(dx, 0.48, 0.37);
    const pull = new THREE.Mesh(drawerPullGeo, brassMat);
    pull.position.set(dx, 0.50, 0.42);
    bayWinGroup.add(df, pull);
  });

  // 柔软蓬松的飘窗卧榻绒面长软垫（带前缘圆润包边滚条 + 鎏金滚边线 + 6 枚拉扣纽）
  const bayCushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.26, 0.18, 1.06)), royalVelvetMat);
  bayCushion.position.set(0, 1.13, -0.30);
  const cushionFrontRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.092, 4.26, 12)), royalVelvetMat);
  cushionFrontRoll.rotation.z = Math.PI * 0.5;
  cushionFrontRoll.position.set(0, 1.13, 0.23);
  const cushionPiping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.30, 0.025, 0.03)), brassMat);
  cushionPiping.position.set(0, 1.21, 0.24);
  const tuftBtnGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 6));
  for (let t = -2; t <= 2; t++) {
    const tb = new THREE.Mesh(tuftBtnGeo, brassMat);
    tb.scale.set(1, 0.45, 1);
    tb.position.set(t * 0.82, 1.225, -0.30);
    bayWinGroup.add(tb);
  }
  bayWinGroup.add(baySideL, baySideR, bayCeiling, baySeat, bayBaseFront, bayCushion, cushionFrontRoll, cushionPiping);

  // 飘窗两侧滚筒圆枕（Bolsters）+ 3 只圆润蓬松织花抱枕
  const bolsterGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.145, 0.82, 14));
  const bolsterCapGeo = tracker.geo(new THREE.SphereGeometry(0.048, 8, 8));
  [-1.96, 1.96].forEach((bx) => {
    const bol = new THREE.Mesh(bolsterGeo, knitBlanketMat);
    bol.rotation.x = Math.PI * 0.5;
    bol.position.set(bx, 1.34, -0.30);
    const capF = new THREE.Mesh(bolsterCapGeo, brassMat);
    capF.position.set(bx, 1.34, 0.12);
    const capB = capF.clone();
    capB.position.z = -0.72;
    bayWinGroup.add(bol, capF, capB);
  });

  // 飘窗亚麻方枕专属细腻织锦纹贴图（雪白亚麻经纬织纹 + 冰蓝香槟金绣框，告别无纹灰白素砖！）
  function createWovenLinenPillowTexture() {
    const c = makeSafeCanvas(256, 256);
    if (!c) return null;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    g2d.fillStyle = '#ddd6c7';
    g2d.fillRect(0, 0, 256, 256);
    // 经纬亚麻编织微纹
    for (let y = 0; y < 256; y += 4) {
      g2d.fillStyle = (y % 8 === 0) ? 'rgba(130, 118, 98, 0.14)' : 'rgba(255, 252, 245, 0.16)';
      g2d.fillRect(0, y, 256, 1.5);
    }
    for (let x = 0; x < 256; x += 4) {
      g2d.fillStyle = (x % 8 === 0) ? 'rgba(116, 108, 94, 0.12)' : 'rgba(255, 252, 245, 0.12)';
      g2d.fillRect(x, 0, 1.5, 256);
    }
    // 雅致冰蓝与香槟金双线绣框与菱格雪晶暗纹
    g2d.strokeStyle = 'rgba(72, 118, 186, 0.42)';
    g2d.lineWidth = 5;
    g2d.strokeRect(20, 20, 216, 216);
    g2d.strokeStyle = 'rgba(210, 174, 96, 0.65)';
    g2d.lineWidth = 2.5;
    g2d.strokeRect(30, 30, 196, 196);
    g2d.strokeStyle = 'rgba(84, 128, 194, 0.24)';
    g2d.lineWidth = 1.6;
    for (let k = -2; k <= 2; k++) {
      g2d.beginPath();
      g2d.moveTo(42, 128 + k * 34);
      g2d.lineTo(128 + k * 34, 42);
      g2d.stroke();
      g2d.beginPath();
      g2d.moveTo(42, 128 - k * 34);
      g2d.lineTo(128 + k * 34, 214);
      g2d.stroke();
    }
    return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
  }
  const wovenBayLinenTex = createWovenLinenPillowTexture();
  const bayLinenPillowMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(wovenBayLinenTex ? { map: wovenBayLinenTex } : {}),
    ...buildPbrChannels('tapestry', 3, 3, { normalScale: 0.34 }),
    color: wovenBayLinenTex ? 0xf6f3ec : 0xddd6c9,
    roughness: 0.90,
    metalness: 0.02,
  }));

  // 飘窗饱满圆角方形靠垫（四角捏褶 + 中心拉扣 + 香槟金滚边 + 精细亚麻绣纹）
  const bayCushionGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.50, 0.46, 0.17, { segs: 16, puff: 0.32, pinch: 0.14, tuft: 0.022 });
  const bayCushionPipingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.008, 6, 28));
  const bayTuftBtnGeo = tracker.geo(new THREE.SphereGeometry(0.020, 8, 6));
  [
    [-1.52, 1.44, -0.40, 0.18, 0.24, knitBlanketMat],
    [1.52, 1.44, -0.38, -0.18, -0.22, knitBlanketMat],
    [1.06, 1.40, -0.44, 0.10, 0.12, bayLinenPillowMat],
  ].forEach(([px, py, pz, rz, ry, mat]) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, py, pz);
    pGrp.rotation.set(-0.22, ry, rz);
    const pil = new THREE.Mesh(bayCushionGeo, mat);
    const pip = new THREE.Mesh(bayCushionPipingGeo, brassMat);
    pip.scale.set(1.02, 0.94, 0.5);
    const btnF = new THREE.Mesh(bayTuftBtnGeo, brassMat);
    btnF.scale.set(1, 1, 0.45);
    btnF.position.z = 0.088;
    pGrp.add(pil, pip, btnF);
    bayWinGroup.add(pGrp);
  });

  // 飘窗绒垫上的薄胡桃木圆托与北极铃兰白瓷小花瓶（向右微挪 +0.04m 至 x = -1.01 远离左蓝抱枕，稳落深蓝绒垫顶面 y = 1.22）
  const vaseCoaster = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.014, 18)),
    darkOakMat
  );
  vaseCoaster.position.set(-1.01, 1.222, 0.08);
  const vase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.098, 0.10),
    new THREE.Vector2(0.064, 0.20),
    new THREE.Vector2(0.052, 0.25),
    new THREE.Vector2(0.072, 0.28),
  ], 14)), porcelainMat);
  vase.position.set(-1.01, 1.225, 0.08);
  bayWinGroup.add(vaseCoaster, vase);
  const lilyGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.58,
    roughness: 0.26,
    side: THREE.DoubleSide,
  }));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7252, roughness: 0.78 }));
  const leafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x346b4c, roughness: 0.74, side: THREE.DoubleSide }));
  // 16 段柔润钟形铃兰花铃（花顶圆润、花腰微鼓、花口外张带 6 瓣轻微波浪裙边）
  const lilyBellGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.050),
    new THREE.Vector2(0.016, 0.047),
    new THREE.Vector2(0.026, 0.036),
    new THREE.Vector2(0.029, 0.020),
    new THREE.Vector2(0.027, 0.008),
    new THREE.Vector2(0.034, 0.0),
  ], 18);
  const lbPos = lilyBellGeo.attributes.position;
  for (let vi = 0; vi < lbPos.count; vi++) {
    const bx = lbPos.getX(vi);
    const by = lbPos.getY(vi);
    const bz = lbPos.getZ(vi);
    if (by < 0.014) {
      const ang = Math.atan2(bz, bx);
      const petalFlair = 1.0 + Math.cos(ang * 6) * 0.14 * (1.0 - by / 0.014);
      const scallopedY = by - Math.max(0, Math.cos(ang * 6)) * 0.008 * (1.0 - by / 0.014);
      lbPos.setXYZ(vi, bx * petalFlair, scallopedY, bz * petalFlair);
    }
  }
  lbPos.needsUpdate = true;
  lilyBellGeo.computeVertexNormals();
  const trackedLilyBellGeo = tracker.geo(lilyBellGeo);
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.008, 6, 6));
  const stamenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.4 }));

  const lilyGroup = new THREE.Group();
  lilyGroup.position.set(-1.01, 1.475, 0.08);
  // 3 枝弯垂拱弧花茎 + 每枝 3 朵自然垂挂铃兰钟花
  const stemSpecs = [
    { dirX: -0.14, dirZ: 0.04, h: 0.34, drop: 0.09 },
    { dirX: 0.02,  dirZ: 0.09, h: 0.39, drop: 0.10 },
    { dirX: 0.15,  dirZ: -0.02, h: 0.32, drop: 0.08 },
  ];
  stemSpecs.forEach((sp) => {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, 0),
      new THREE.Vector3(sp.dirX * 0.25, sp.h * 0.56, sp.dirZ * 0.25),
      new THREE.Vector3(sp.dirX * 0.72, sp.h, sp.dirZ * 0.72),
      new THREE.Vector3(sp.dirX * 1.15, sp.h - sp.drop, sp.dirZ * 1.15),
    ]);
    lilyGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 14, 0.0065, 6, false)), stemMat));
    [0.54, 0.76, 0.96].forEach((tVal, bi) => {
      const pt = stemCurve.getPoint(tVal);
      const pedicel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0025, 0.0025, 0.028, 5)), stemMat);
      pedicel.position.set(pt.x, pt.y - 0.014, pt.z);
      const bell = new THREE.Mesh(trackedLilyBellGeo, lilyGlowMat);
      const sc = 1.0 - bi * 0.12;
      bell.scale.setScalar(sc);
      bell.position.set(pt.x, pt.y - 0.068 * sc, pt.z);
      bell.rotation.z = sp.dirX * 0.55;
      bell.rotation.x = -sp.dirZ * 0.55;
      const stm = new THREE.Mesh(stamenGeo, stamenMat);
      stm.position.set(pt.x, pt.y - 0.056 * sc, pt.z);
      lilyGroup.add(pedicel, bell, stm);
    });
  });
  // 两片拱弯细长碧绿铃兰叶片衬托花姿
  [-1, 1].forEach((side) => {
    const leafGeo = tracker.geo(new THREE.PlaneGeometry(0.055, 0.28, 4, 10));
    const lp = leafGeo.attributes.position;
    for (let li = 0; li < lp.count; li++) {
      const lx = lp.getX(li);
      const ly = lp.getY(li) + 0.14; // 0..0.28
      const u = Math.max(0, Math.min(1, ly / 0.28));
      const widthScale = Math.sin(u * Math.PI);
      const bend = side * (u * u * 0.11);
      const dropY = ly - u * u * 0.06;
      lp.setXYZ(li, lx * widthScale + bend, dropY, Math.sin(u * Math.PI) * 0.015);
    }
    lp.needsUpdate = true;
    leafGeo.computeVertexNormals();
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(side * 0.015, -0.02, -0.01);
    leaf.rotation.y = side * 0.35;
    lilyGroup.add(leaf);
  });
  bayWinGroup.add(lilyGroup);

  // 真 3D 哥特窗框、三跨主中挺、精细纵横 3D 窗格棂条与洁净通透尖拱（移除顶部过曝白塑料四叶圆环！）
  const jambGeo = tracker.geo(new THREE.BoxGeometry(0.28, 4.72, 0.68));
  const jL = new THREE.Mesh(jambGeo, stoneTrimMat);
  jL.position.set(-2.22, 3.26, -0.14);
  const jR = new THREE.Mesh(jambGeo, stoneTrimMat);
  jR.position.set(2.22, 3.26, -0.14);
  // 贴合窗龛内顶的雪瓷石雕双弧尖拱（收敛于帘盒下方，零穿模零过曝）
  const bayArchL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(-2.14, 4.86, -0.16),
    new THREE.Vector3(-2.06, 5.26, -0.16),
    new THREE.Vector3(-1.08, 5.50, -0.16),
    new THREE.Vector3(0, 5.54, -0.16)
  ), 16, 0.11, 8, false)), stoneTrimMat);
  const bayArchR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(2.14, 4.86, -0.16),
    new THREE.Vector3(2.06, 5.26, -0.16),
    new THREE.Vector3(1.08, 5.50, -0.16),
    new THREE.Vector3(0, 5.54, -0.16)
  ), 16, 0.11, 8, false)), stoneTrimMat);
  bayWinGroup.add(jL, jR, bayArchL, bayArchR);

  const paneZ = -bayDepth * 0.82;
  // 2 根纤雅哥特主中挺 + 4 根纤细 3D 竖窗格棂条（保持星空雪殿 100% 通透视野）
  const mainMulGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 4.52, 8));
  [-0.75, 0.75].forEach((mx) => {
    const mv = new THREE.Mesh(mainMulGeo, ivoryWoodMat);
    mv.position.set(mx, 3.26, paneZ);
    bayWinGroup.add(mv);
  });
  const subMuntinVGeo = tracker.geo(new THREE.BoxGeometry(0.028, 4.46, 0.048));
  [-1.46, -0.37, 0.37, 1.46].forEach((mx) => {
    const smv = new THREE.Mesh(subMuntinVGeo, ivoryWoodMat);
    smv.position.set(mx, 3.26, paneZ);
    bayWinGroup.add(smv);
  });
  // 3D 立体横棂条（删去塑料四叶细圆环，保留洁净星夜观景窗格）
  const transomThickGeo = tracker.geo(new THREE.BoxGeometry(4.32, 0.072, 0.11));
  const muntinHGeo = tracker.geo(new THREE.BoxGeometry(4.28, 0.028, 0.048));
  [2.32, 3.82, 5.06].forEach((my, idx) => {
    const mh = new THREE.Mesh(idx === 1 ? transomThickGeo : muntinHGeo, ivoryWoodMat);
    mh.position.set(0, my, paneZ);
    bayWinGroup.add(mh);
  });
  const lowBar = new THREE.Mesh(muntinHGeo, ivoryWoodMat);
  lowBar.position.set(0, 1.62, paneZ);
  const hiBar = new THREE.Mesh(muntinHGeo, ivoryWoodMat);
  hiBar.position.set(0, 3.08, paneZ);
  bayWinGroup.add(lowBar, hiBar);

  // 洁净微反光透明玻璃（大幅压低白雾感，彻底通透展现星月雪殿）
  const windowGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcfe2f8,
    transparent: true,
    opacity: 0.065,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    depthWrite: false,
  }));
  const windowGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.3, 4.65)), windowGlassMat);
  windowGlass.position.set(0, 3.28, paneZ - 0.05);
  bayWinGroup.add(windowGlass);

  // 雕花木帘盒 + 车花黄铜窗帘杆 + 一整张连续波浪垂褶皇家蓝天鹅绒窗帘（前移至 z_local = +0.56 / 世界 z = -3.14，收紧波深 0.075，全高净空越过 sillMolding 与石拱零穿模切片！）
  const pelmetBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.48, 0.24, 0.46)), darkOakMat);
  pelmetBox.position.set(0, 5.82, 0.42);
  const pelmetGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.40, 0.036, 0.48)), brassMat);
  pelmetGold.position.set(0, 5.71, 0.43);
  const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 5.52, 12)), brassMat);
  curtainRod.rotation.z = Math.PI * 0.5;
  curtainRod.position.set(0, 5.65, 0.56);
  const finialAcornGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.084, 0.035),
    new THREE.Vector2(0.090, 0.09),
    new THREE.Vector2(0.062, 0.145),
    new THREE.Vector2(0.012, 0.185),
  ], 12));
  [-1, 1].forEach((sSign) => {
    const fn = new THREE.Mesh(finialAcornGeo, brassMat);
    fn.rotation.z = -sSign * Math.PI * 0.5;
    fn.position.set(sSign * 2.76, 5.65, 0.56);
    bayWinGroup.add(fn);
  });
  bayWinGroup.add(pelmetBox, pelmetGold, curtainRod);

  const tasselBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.018, 0.10),
    new THREE.Vector2(0.038, 0.15),
    new THREE.Vector2(0.016, 0.21),
  ], 10));

  function buildCurtainHalf(sideSign) {
    // 枢轴外推至飘窗两侧外缘 ±2.54 且 z_local = +0.56，顺垂落地至距地板 0.015m，最靠后波谷 z_local >= 0.497 彻底越过 sillMolding(0.45) 与抽屉沿(0.43)！
    const pivot = new THREE.Group();
    pivot.name = sideSign < 0 ? 'dorm_bay_curtain_left' : 'dorm_bay_curtain_right';
    pivot.position.set(sideSign * 2.54, 5.63, 0.56);
    const panelW = 2.58;
    const panelH = 5.615; // 5.63 - 5.615 = 0.015m 优雅贴地顺垂零悬空

    const drapeGeo = new THREE.PlaneGeometry(panelW, panelH, 48, 36);
    const pos = drapeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i); // -panelW/2 .. +panelW/2
      const ly = pos.getY(i); // -panelH/2 .. +panelH/2
      // 归一化横向位置 u: 0=外缘枢轴处, 1=内侧开合沿（严格钳制 [0,1] 防浮点负 epsilon 触发 Math.pow NaN）
      const rawU = Math.max(0, Math.min(1, (lx / panelW) + 0.5));
      const u = sideSign < 0 ? rawU : (1.0 - rawU);
      const downT = Math.max(0, Math.min(1, 0.5 - (ly / panelH))); // 0 at rod, 1 at floor hem

      // 柔和束腰内收曲线（腰部 y ≈ 58% 向外缘自然聚拢，上下饱满顺垂落地）
      const waistPinch = Math.exp(-Math.pow((downT - 0.58) / 0.19, 2));
      const flareBot = Math.max(0, (downT - 0.72) / 0.28) * 0.05;
      const effU = u * (1.0 - waistPinch * 0.22 * Math.pow(u, 0.75) + flareBot * u);
      const x = -sideSign * effU * panelW;
      const y = -downT * panelH;

      // 收紧波深 foldPrimary = 0.075，配合柔和前挺余量保证最靠后波谷 z_local >= 0.497 (> 0.48) 零穿模切片
      const depthGrow = 0.38 + 0.62 * downT;
      const foldPrimary = Math.sin(u * 7.5 * Math.PI * 2) * 0.075 * depthGrow;
      const foldSecondary = Math.sin(u * 15.0 * Math.PI * 2 + 0.7) * 0.016 * depthGrow;
      const bellyZ = 0.028 + Math.sin(downT * Math.PI) * 0.040 + waistPinch * 0.045;
      const z = foldPrimary + foldSecondary + bellyZ;

      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    drapeGeo.computeVertexNormals();

    const curTex = createRoyalCurtainTexture(THREE, tracker, sideSign);
    const curMat = tracker.mat(new THREE.MeshStandardMaterial({
      ...(curTex ? { map: curTex } : {}),
      ...buildPbrChannels('tapestry', 3, 5, { normalScale: 0.38 }),
      color: curTex ? 0xffffff : 0x1a398a,
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }));
    const drapeMesh = new THREE.Mesh(tracker.geo(drapeGeo), curMat);
    drapeMesh.name = sideSign < 0 ? 'dorm_bay_curtain_mesh_left' : 'dorm_bay_curtain_mesh_right';
    drapeMesh.castShadow = true;
    drapeMesh.receiveShadow = true;
    pivot.add(drapeMesh);

    // 落地窗帘底摆极柔和接地 AO 阴影条（随 pivot.scale.x 同步开合缩放，避免拉帘留死影！）
    if (typeof H.createContactShadowDecal === 'function') {
      const hemAo = H.createContactShadowDecal(tracker, {
        w: panelW * 1.04,
        d: 0.40,
        opacity: 0.34,
        y: 0.0,
        shape: 'oval',
        color: 0x0f1424,
      });
      hemAo.name = sideSign < 0 ? 'dorm_bay_curtain_ao_left' : 'dorm_bay_curtain_ao_right';
      hemAo.position.set(-sideSign * panelW * 0.50, -5.623, 0.04);
      pivot.add(hemAo);
    }

    // 紧贴束腰轮廓的编织香槟金束带与垂坠丝穗
    const trimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2bd69, roughness: 0.38, metalness: 0.62 }));
    const waistY = -panelH * 0.58;
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-sideSign * 0.04, waistY + 0.06, 0.02),
      new THREE.Vector3(-sideSign * (panelW * 0.38), waistY - 0.02, 0.19),
      new THREE.Vector3(-sideSign * (panelW * 0.76), waistY + 0.02, 0.16),
      new THREE.Vector3(-sideSign * (panelW * 0.72), waistY + 0.08, 0.0),
    ]);
    const tieCord = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cordCurve, 18, 0.024, 8, false)), trimMat);
    const tassel = new THREE.Mesh(tasselBellGeo, trimMat);
    tassel.position.set(-sideSign * 0.18, waistY - 0.24, 0.19);
    pivot.add(tieCord, tassel);
    return pivot;
  }
  const curtainLeft = buildCurtainHalf(-1);
  const curtainRight = buildCurtainHalf(1);
  bayWinGroup.add(curtainLeft, curtainRight);

  // 2.2 左区：精雕车花四柱木床（x = -7.3, z = -2.10，前移 +0.28m 彻底清出后墙护墙腰线 z = -3.43 零穿模！）+ 床侧复古皮箱 + 雕花双门胡桃木衣柜
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-7.3, 0, -2.10);
  group.add(bedGroup);

  const bedW = 2.65, bedL = 2.45;
  // 雕花床架底座 + 立体镶框床头板 + 车花纺锤尾栏
  const bedBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW, 0.52, bedL)), ivoryWoodMat);
  bedBase.position.y = 0.36;
  bedBase.castShadow = true;
  bedBase.receiveShadow = true;
  const bedBaseTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW + 0.08, 0.07, bedL + 0.08)), warmOakMat);
  bedBaseTrim.position.y = 0.62;
  const headboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.04, 1.88, 0.18)), ivoryWoodMat);
  headboard.position.set(0, 1.14, -bedL * 0.5 + 0.06);
  // 床头板双格立体雕花镶框
  [-0.62, 0.62].forEach((hx) => {
    const hPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.18, 0.06)), warmOakMat);
    hPanel.position.set(hx, 1.24, -bedL * 0.5 + 0.15);
    const hIn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 1.04, 0.07)), ivoryWoodMat);
    hIn.position.set(hx, 1.24, -bedL * 0.5 + 0.16);
    bedGroup.add(hPanel, hIn);
  });
  // 床头板优雅雕花木冠檐线脚与贴合冠檐的精雕金花蓝宝小徽饰（告别孤立灰八面体！）
  const headCrown1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.02, 0.08, 0.22)), warmOakMat);
  headCrown1.position.set(0, 2.09, -bedL * 0.5 + 0.07);
  const headCrown2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW * 0.72, 0.09, 0.22)), ivoryWoodMat);
  headCrown2.position.set(0, 2.17, -bedL * 0.5 + 0.07);
  const headCrestGroup = new THREE.Group();
  headCrestGroup.position.set(0, 2.17, -bedL * 0.5 + 0.182);
  const crestGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xedd286,
    emissive: 0x5c4414,
    emissiveIntensity: 0.18,
    roughness: 0.24,
    metalness: 0.84,
  }));
  const crestSapphireMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1d58db,
    emissive: 0x1644b0,
    emissiveIntensity: 0.30,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));
  const crestBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 0.018, 20)), crestGoldMat);
  crestBase.rotation.x = Math.PI * 0.5;
  crestBase.scale.set(1.22, 1.0, 0.84);
  const crestPetalGeo = tracker.geo(new THREE.SphereGeometry(0.016, 10, 8));
  for (let p = 0; p < 8; p++) {
    const pa = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(crestPetalGeo, crestGoldMat);
    petal.scale.set(1.25, 0.82, 0.45);
    petal.position.set(Math.cos(pa) * 0.066, Math.sin(pa) * 0.048, 0.008);
    petal.rotation.z = pa;
    headCrestGroup.add(petal);
  }
  const crestBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.006, 8, 20)), crestGoldMat);
  crestBezel.scale.set(1.12, 0.88, 1.0);
  crestBezel.position.z = 0.014;
  const crestSapphire = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 16, 12)), crestSapphireMat);
  crestSapphire.scale.set(1.10, 0.86, 0.44);
  crestSapphire.position.z = 0.013;
  [-1, 1].forEach((side) => {
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.075, 0.004, 0.008),
      new THREE.Vector3(side * 0.145, 0.024, 0.009),
      new THREE.Vector3(side * 0.215, -0.008, 0.008),
      new THREE.Vector3(side * 0.268, 0.006, 0.006),
    ]);
    headCrestGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 12, 0.008, 6, false)), crestGoldMat));
  });
  headCrestGroup.add(crestBase, crestBezel, crestSapphire);
  const footboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.04, 0.86, 0.14)), ivoryWoodMat);
  footboard.position.set(0, 0.54, bedL * 0.5 - 0.04);
  const footRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.02, 0.08, 0.18)), warmOakMat);
  footRail.position.set(0, 1.02, bedL * 0.5 - 0.04);
  bedGroup.add(bedBase, bedBaseTrim, headboard, headCrown1, headCrown2, headCrestGroup, footboard, footRail);

  // 4 根高挑贯通落地 Lathe 车花木床柱（24 段顺滑圆度 + 前柱底部深胡桃木包铜柱脚套 y = 0..0.14 + 鎏金火焰顶饰）
  const bedPostWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('walnut', 2.2, 3.2, { normalScale: 0.34 }),
    color: 0xd6c6ae,
    roughness: 0.46,
    metalness: 0.05,
  }));
  const turnedPostGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.114, 0.0),
    new THREE.Vector2(0.114, 0.18),
    new THREE.Vector2(0.090, 0.28),
    new THREE.Vector2(0.122, 0.46),
    new THREE.Vector2(0.114, 0.58),
    new THREE.Vector2(0.084, 0.70),
    new THREE.Vector2(0.104, 0.78),
    new THREE.Vector2(0.080, 0.88),
    new THREE.Vector2(0.080, 1.56),
    new THREE.Vector2(0.104, 1.66),
    new THREE.Vector2(0.078, 1.76),
    new THREE.Vector2(0.074, 2.66),
    new THREE.Vector2(0.096, 2.76),
    new THREE.Vector2(0.082, 2.86),
    new THREE.Vector2(0.108, 3.02),
    new THREE.Vector2(0.098, 3.12),
  ], 24));
  const postFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.076, 0.0),
    new THREE.Vector2(0.098, 0.08),
    new THREE.Vector2(0.070, 0.18),
    new THREE.Vector2(0.032, 0.28),
    new THREE.Vector2(0.008, 0.34),
  ], 18));
  const frontPostBootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.126, 0.0),
    new THREE.Vector2(0.126, 0.032),
    new THREE.Vector2(0.122, 0.056),
    new THREE.Vector2(0.120, 0.112),
    new THREE.Vector2(0.116, 0.132),
  ], 24));
  const frontPostShoeBrassGeo = tracker.geo(new THREE.CylinderGeometry(0.127, 0.130, 0.026, 24));
  const frontPostCollarBrassGeo = tracker.geo(new THREE.CylinderGeometry(0.117, 0.121, 0.020, 24));
  const frontPostCollarBeadGeo = tracker.geo(new THREE.TorusGeometry(0.119, 0.0085, 8, 24));

  [[-bedW * 0.5, -bedL * 0.5], [bedW * 0.5, -bedL * 0.5], [-bedW * 0.5, bedL * 0.5], [bedW * 0.5, bedL * 0.5]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(turnedPostGeo, bedPostWoodMat);
    post.position.set(px, 0, pz);
    post.castShadow = true;
    const cap = new THREE.Mesh(postFinialGeo, brassMat);
    cap.position.set(px, 3.12, pz);
    bedGroup.add(post, cap);
    // 前两根落地床柱补深胡桃木 + 双道包铜柱脚套（y = 0..0.14），稳重压地且后柱保持修长清出后墙踢脚线
    if (pz > 0) {
      const boot = new THREE.Mesh(frontPostBootGeo, darkOakMat);
      boot.position.set(px, 0, pz);
      const shoeBrass = new THREE.Mesh(frontPostShoeBrassGeo, brassMat);
      shoeBrass.position.set(px, 0.013, pz);
      const collarBrass = new THREE.Mesh(frontPostCollarBrassGeo, brassMat);
      collarBrass.position.set(px, 0.126, pz);
      const collarBead = new THREE.Mesh(frontPostCollarBeadGeo, brassMat);
      collarBead.rotation.x = Math.PI * 0.5;
      collarBead.position.set(px, 0.138, pz);
      bedGroup.add(boot, shoeBrass, collarBrass, collarBead);
    }
  });
  // 顶部华盖雕花檐框与鎏金细边
  const beamXGeo = tracker.geo(new THREE.BoxGeometry(bedW + 0.16, 0.13, 0.12));
  const beamZGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.13, bedL + 0.16));
  const beamXGoldGeo = tracker.geo(new THREE.BoxGeometry(bedW + 0.18, 0.028, 0.14));
  [-bedL * 0.5, bedL * 0.5].forEach((bz) => {
    const b = new THREE.Mesh(beamXGeo, ivoryWoodMat);
    b.position.set(0, 3.06, bz);
    const bg = new THREE.Mesh(beamXGoldGeo, brassMat);
    bg.position.set(0, 3.13, bz);
    bedGroup.add(b, bg);
  });
  [-bedW * 0.5, bedW * 0.5].forEach((bx) => {
    const b = new THREE.Mesh(beamZGeo, ivoryWoodMat);
    b.position.set(bx, 3.06, 0);
    bedGroup.add(b);
  });

  // 蓬松床垫 + 圆润蓬松皇家蓝菱格针织盖被（细分软包弧面 + 边缘柔滑垂包，告别硬邦邦方砖被子！）+ 折边被角
  const mattress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.16, 0.34, bedL - 0.18)), creamFabricMat);
  mattress.position.set(0, 0.76, 0);
  const qW = bedW - 0.06;
  const qH = 0.24;
  const qD = bedL * 0.64;
  const quiltGeo = new THREE.BoxGeometry(qW, qH, qD, 22, 6, 16);
  const qPos = quiltGeo.attributes.position;
  for (let i = 0; i < qPos.count; i++) {
    let qx = qPos.getX(i);
    let qy = qPos.getY(i);
    let qz = qPos.getZ(i);
    const nx = qx / (qW * 0.5);
    const ny = qy / (qH * 0.5);
    const nz = qz / (qD * 0.5);
    const ax = Math.min(1, Math.abs(nx));
    const az = Math.min(1, Math.abs(nz));
    // 柔滑圆角收边 + 顶面饱满羽绒蓬松微拱 + 细腻布艺呼吸褶皱
    const dome = Math.cos(ax * Math.PI * 0.5) * Math.cos(az * Math.PI * 0.5);
    const edgeRound = Math.pow(Math.max(0, 1.0 - Math.pow(ax, 4.0) * 0.55 - Math.pow(az, 4.0) * 0.55), 0.55);
    const wrinkle = Math.sin(qx * 5.2 + qz * 3.8) * 0.008 * dome;
    if (ny > 0) {
      qy = (qH * 0.5) * (0.42 + 0.58 * edgeRound) + dome * 0.062 + wrinkle;
    } else {
      qy = -(qH * 0.5) * (0.72 + 0.28 * edgeRound);
    }
    // 四角略微柔和内收成自然垂角
    const cornerSoft = 1.0 - 0.032 * ax * ax * az * az;
    qPos.setXYZ(i, qx * cornerSoft, qy, qz * cornerSoft);
  }
  qPos.needsUpdate = true;
  quiltGeo.computeVertexNormals();
  const quilt = new THREE.Mesh(tracker.geo(quiltGeo), knitBlanketMat);
  quilt.position.set(0, 0.875, bedL * 0.13);
  quilt.castShadow = true;
  quilt.receiveShadow = true;
  const sheetFold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, bedW - 0.10, 14)), creamFabricMat);
  sheetFold.rotation.z = Math.PI * 0.5;
  sheetFold.position.set(0, 0.965, -bedL * 0.18);
  bedGroup.add(mattress, quilt, sheetFold);

  // 圆角方形饱满睡眠枕 + 四角捏褶拉扣装饰抱枕（压低白度告别充气沙滩球，绝无穿帮灰方块！）
  const sleepPillowGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.84, 0.46, 0.20, { segs: 16, puff: 0.30, pinch: 0.12, tuft: 0.0 });
  [-0.56, 0.56].forEach((px) => {
    const p = new THREE.Mesh(sleepPillowGeo, mutedLinenMat);
    p.position.set(px, 1.08, -bedL * 0.34);
    p.rotation.x = -0.34;
    bedGroup.add(p);
  });
  const decPillowGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.48, 0.44, 0.17, { segs: 16, puff: 0.32, pinch: 0.15, tuft: 0.022 });
  const decPipingGeo = tracker.geo(new THREE.TorusGeometry(0.23, 0.008, 6, 26));
  const decBtnGeo = tracker.geo(new THREE.SphereGeometry(0.019, 8, 6));

  const bluePillowGrp = new THREE.Group();
  bluePillowGrp.position.set(-0.34, 1.14, -bedL * 0.21);
  bluePillowGrp.rotation.set(-0.26, 0.16, 0.04);
  const bluePillow = new THREE.Mesh(decPillowGeo, knitBlanketMat);
  const bluePip = new THREE.Mesh(decPipingGeo, brassMat);
  bluePip.scale.set(1.02, 0.94, 0.5);
  const blueBtn = new THREE.Mesh(decBtnGeo, brassMat);
  blueBtn.scale.set(1, 1, 0.45);
  blueBtn.position.z = 0.086;
  bluePillowGrp.add(bluePillow, bluePip, blueBtn);

  const dreamCrystalPillowMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('tapestry', 3, 3, { normalScale: 0.26 }),
    color: 0xb9addc,
    emissive: 0x6366f1,
    emissiveIntensity: 0.06,
    roughness: 0.78,
  }));
  const dreamPillowGrp = new THREE.Group();
  dreamPillowGrp.position.set(0.38, 1.13, -bedL * 0.20);
  dreamPillowGrp.rotation.set(-0.24, -0.18, -0.05);
  const dreamPillow = new THREE.Mesh(decPillowGeo, dreamCrystalPillowMat);
  dreamPillow.scale.set(0.88, 0.86, 0.90);
  const dreamBtn = new THREE.Mesh(decBtnGeo, brassMat);
  dreamBtn.scale.set(0.9, 0.9, 0.45);
  dreamBtn.position.z = 0.076;
  dreamPillowGrp.add(dreamPillow, dreamBtn);
  bedGroup.add(bluePillowGrp, dreamPillowGrp);

  // 轻纱幔帐（自然束腰垂褶轻纱 + 底部羽化柔边渐透 + 香槟金束腰绑带与丝结 + 华盖柔和垂边幔）
  function createSheerHemFadeAlphaTex() {
    const c = makeSafeCanvas(32, 128);
    if (!c) return null;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    const gr = g2d.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0.0, '#ffffff');
    gr.addColorStop(0.80, '#f2f2f2');
    gr.addColorStop(0.92, '#787878');
    gr.addColorStop(1.0, '#000000');
    g2d.fillStyle = gr;
    g2d.fillRect(0, 0, 32, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const sheerHemAlpha = createSheerHemFadeAlphaTex();
  const sheerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fc,
    transparent: true,
    opacity: 0.34,
    roughness: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const sheerDrapeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fc,
    ...(sheerHemAlpha ? { alphaMap: sheerHemAlpha } : {}),
    transparent: true,
    opacity: 0.36,
    roughness: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const canopyDrapes = [];
  const topVeil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bedW, bedL)), sheerMat);
  topVeil.rotation.x = Math.PI * 0.5;
  topVeil.position.y = 3.08;
  bedGroup.add(topVeil);

  // 顶部四边轻盈褶皱幔边（Valance）
  const valanceGeoX = tracker.geo(new THREE.PlaneGeometry(bedW + 0.08, 0.30, 24, 4));
  const vxPos = valanceGeoX.attributes.position;
  for (let i = 0; i < vxPos.count; i++) {
    const x = vxPos.getX(i);
    const y = vxPos.getY(i);
    const downT = 0.5 - y / 0.30;
    vxPos.setZ(i, Math.sin(x * 7.5) * 0.025 * downT);
    vxPos.setY(i, y + Math.abs(Math.sin(x * 3.2)) * 0.045 * downT);
  }
  vxPos.needsUpdate = true;
  valanceGeoX.computeVertexNormals();
  [-bedL * 0.5, bedL * 0.5].forEach((vz) => {
    const val = new THREE.Mesh(valanceGeoX, sheerMat);
    val.position.set(0, 2.90, vz);
    bedGroup.add(val);
  });

  // 四角自然沙漏垂坠褶皱床幔（柔化波浪垂摆 + 底部羽化渐透，告别刀切齐平硬边！）+ 香槟金束腰绑带
  const canopyDrapeGeo = new THREE.CylinderGeometry(0.24, 0.31, 2.74, 24, 20, true);
  const cdPos = canopyDrapeGeo.attributes.position;
  for (let i = 0; i < cdPos.count; i++) {
    const x = cdPos.getX(i);
    const y = cdPos.getY(i);
    const z = cdPos.getZ(i);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    const downT = Math.max(0, Math.min(1, 0.5 - y / 2.74)); // 0 top -> 1 bottom
    // 腰部束带处优雅收细紧贴 0.13m 束带，下摆带柔和波浪飘逸收势
    const pinch = Math.exp(-Math.pow((downT - 0.56) / 0.15, 2));
    const hemTuck = downT > 0.85 ? (downT - 0.85) / 0.15 * 0.10 : 0;
    const scaleR = (1.0 - pinch * 0.56 - hemTuck) + Math.sin(ang * 8) * 0.08 * (1.0 - pinch * 0.65);
    const hemWave = Math.sin(ang * 6 + 0.4) * 0.045 * Math.pow(downT, 2.2);
    if (r > 1e-4) {
      cdPos.setXYZ(i, x * scaleR, y + hemWave, z * scaleR);
    }
  }
  cdPos.needsUpdate = true;
  canopyDrapeGeo.computeVertexNormals();
  const trackedCanopyGeo = tracker.geo(canopyDrapeGeo);
  const tieSashGeo = tracker.geo(new THREE.TorusGeometry(0.13, 0.013, 10, 24));
  const tieKnotGeo = tracker.geo(new THREE.SphereGeometry(0.019, 10, 8));
  const tieTailLongGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.032, -0.075, 0.022),
    new THREE.Vector3(0.018, -0.185, 0.036),
    new THREE.Vector3(0.044, -0.310, 0.024),
  ]), 14, 0.008, 7, false));
  const tieTailShortGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(-0.026, -0.068, 0.018),
    new THREE.Vector3(-0.016, -0.155, 0.030),
    new THREE.Vector3(-0.036, -0.245, 0.016),
  ]), 12, 0.0075, 7, false));

  [[-bedW * 0.5, -bedL * 0.48], [bedW * 0.5, -bedL * 0.48], [-bedW * 0.5, bedL * 0.48], [bedW * 0.5, bedL * 0.48]].forEach(([dx, dz], idx) => {
    const dr = new THREE.Mesh(trackedCanopyGeo, sheerDrapeMat);
    dr.position.set(dx * 0.96, 1.67, dz * 0.96);
    const sash = new THREE.Mesh(tieSashGeo, brassMat);
    sash.rotation.x = Math.PI * 0.5;
    sash.position.set(dx * 0.96, 1.50, dz * 0.96);
    const ribbonKnotGroup = new THREE.Group();
    const knotAngle = Math.atan2(-Math.sign(dz) * 0.65, -Math.sign(dx) * 0.75);
    ribbonKnotGroup.position.set(
      dx * 0.96 + Math.cos(knotAngle) * 0.132,
      1.50,
      dz * 0.96 + Math.sin(knotAngle) * 0.132
    );
    ribbonKnotGroup.rotation.y = Math.PI * 0.5 - knotAngle;
    const knotBead = new THREE.Mesh(tieKnotGeo, brassMat);
    knotBead.scale.set(1.25, 0.88, 0.95);
    const tailLong = new THREE.Mesh(tieTailLongGeo, brassMat);
    const tailShort = new THREE.Mesh(tieTailShortGeo, brassMat);
    ribbonKnotGroup.add(knotBead, tailLong, tailShort);
    bedGroup.add(dr, sash, ribbonKnotGroup);
    canopyDrapes.push({ mesh: dr, phase: idx * 1.4 });
  });

  // 床左侧复古贵族旅行皮箱（带黄铜扣与叠放围巾，让出中央通行视野）
  const trunkGroup = new THREE.Group();
  trunkGroup.position.set(-9.65, 0, -2.75);
  trunkGroup.rotation.y = 0.25;
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('walnut', 2, 1, { normalScale: 0.45 }),
    color: 0x573422,
    roughness: 0.62,
  }));
  const trunkBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.48, 0.62)), trunkMat);
  trunkBody.position.y = 0.24;
  const trunkBandGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.5, 0.65));
  [-0.42, 0.42].forEach((bx) => {
    const band = new THREE.Mesh(trunkBandGeo, brassMat);
    band.position.set(bx, 0.25, 0);
    trunkGroup.add(band);
  });
  const scarf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.1, 0.38)), royalVelvetMat);
  scarf.position.set(0.24, 0.53, 0.02);
  scarf.rotation.y = 0.22;
  trunkGroup.add(trunkBody, scarf);
  group.add(trunkGroup);

  // 古典魔法学院雕花双门胡桃木大衣柜（x = -11.2, z = -3.12，避开西侧双门、皮箱与壁灯）
  const wardrobeGroup = new THREE.Group();
  wardrobeGroup.position.set(-11.2, 0, -3.12);
  const wW = 1.66, wH = 2.82, wD = 0.72;
  // 4 只 Lathe 车花圆墩脚 + 阶梯底座
  const bunFootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.072, 0.04),
    new THREE.Vector2(0.078, 0.09),
    new THREE.Vector2(0.056, 0.14),
  ], 10));
  [[-0.70, -0.26], [0.70, -0.26], [-0.70, 0.26], [0.70, 0.26]].forEach(([fx, fz]) => {
    const bf = new THREE.Mesh(bunFootGeo, darkOakMat);
    bf.position.set(fx, 0, fz);
    wardrobeGroup.add(bf);
  });
  const wPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wW + 0.06, 0.16, wD + 0.06)), darkOakMat);
  wPlinth.position.y = 0.20;
  const wCarcass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wW, wH - 0.38, wD)), darkOakMat);
  wCarcass.position.y = 0.28 + (wH - 0.38) * 0.5;
  wCarcass.castShadow = true;
  wCarcass.receiveShadow = true;
  // 柜体前角对称凹槽壁柱
  const wPilGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, wH - 0.36, 8));
  [-wW * 0.5, wW * 0.5].forEach((px) => {
    const wp = new THREE.Mesh(wPilGeo, warmOakMat);
    wp.position.set(px, 0.28 + (wH - 0.38) * 0.5, wD * 0.5);
    wardrobeGroup.add(wp);
  });
  // 双扇 3D 立体哥特雕花柜门（右门轻启 0.08 rad，露出内藏皇家蓝学院斗篷衣角！）
  const wDoorW = wW * 0.46;
  const wDoorH = wH - 0.56;
  const wDoorArchL = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.22, 0, 0),
    new THREE.Vector3(-0.22, 0.16, 0),
    new THREE.Vector3(-0.09, 0.27, 0),
    new THREE.Vector3(0, 0.30, 0)
  ), 10, 0.018, 6, false));
  const wDoorArchR = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.22, 0, 0),
    new THREE.Vector3(0.22, 0.16, 0),
    new THREE.Vector3(0.09, 0.27, 0),
    new THREE.Vector3(0, 0.30, 0)
  ), 10, 0.018, 6, false));
  [-1, 1].forEach((side) => {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(side * (wW * 0.48), 0.36 + wDoorH * 0.5, wD * 0.5 + 0.01);
    if (side === 1) doorPivot.rotation.y = 0.09; // 轻微虚掩增加生活气息
    const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wDoorW, wDoorH, 0.06)), warmOakMat);
    leaf.position.x = -side * (wDoorW * 0.5);
    const upperInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wDoorW - 0.16, wDoorH * 0.52, 0.03)), darkOakMat);
    upperInset.position.set(-side * (wDoorW * 0.5), wDoorH * 0.18, 0.032);
    const lowerInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wDoorW - 0.16, wDoorH * 0.28, 0.03)), darkOakMat);
    lowerInset.position.set(-side * (wDoorW * 0.5), -wDoorH * 0.30, 0.032);
    const archL = new THREE.Mesh(wDoorArchL, brassMat);
    archL.position.set(-side * (wDoorW * 0.5), wDoorH * 0.14, 0.052);
    const archR = new THREE.Mesh(wDoorArchR, brassMat);
    archR.position.set(-side * (wDoorW * 0.5), wDoorH * 0.14, 0.052);
    const keyPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.14, 0.015)), brassMat);
    keyPlate.position.set(-side * (wDoorW - 0.09), -0.04, 0.04);
    const ringHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.009, 6, 12)), brassMat);
    ringHandle.position.set(-side * (wDoorW - 0.09), -0.06, 0.06);
    doorPivot.add(leaf, upperInset, lowerInset, archL, archR, keyPlate, ringHandle);
    wardrobeGroup.add(doorPivot);
  });
  // 阶梯冠檐 + 巴洛克山形顶饰 + 柜顶折叠针织毛毯与复古帽盒
  const wCornice1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wW + 0.14, 0.11, wD + 0.12)), darkOakMat);
  wCornice1.position.y = wH - 0.06;
  const wCornice2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wW + 0.24, 0.10, wD + 0.20)), warmOakMat);
  wCornice2.position.y = wH + 0.04;
  const wCrestArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.045, 8, 18, Math.PI)), darkOakMat);
  wCrestArch.position.set(0, wH + 0.08, wD * 0.5 + 0.06);
  const wCrestStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), brassMat);
  wCrestStar.position.set(0, wH + 0.26, wD * 0.5 + 0.09);
  const hatBox = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 16)), creamFabricMat);
  hatBox.position.set(-0.46, wH + 0.20, 0.02);
  const hatBoxLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 16)), royalVelvetMat);
  hatBoxLid.position.set(-0.46, wH + 0.32, 0.02);
  const spareBlanket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.16, 0.42)), knitBlanketMat);
  spareBlanket.position.set(0.42, wH + 0.17, 0.0);
  spareBlanket.rotation.y = -0.14;
  wardrobeGroup.add(wPlinth, wCarcass, wCornice1, wCornice2, wCrestArch, wCrestStar, hatBox, hatBoxLid, spareBlanket);
  if (typeof H.createContactShadowDecal === 'function') {
    wardrobeGroup.add(H.createContactShadowDecal(tracker, { w: wW + 0.45, d: wD + 0.45, opacity: 0.40, y: 0.008 }));
  }
  group.add(wardrobeGroup);

  // 2.3 精雕双抽屉四足床头柜 & 亮点②核心装置：0.62x 精巧桌面比例 24 段光滑葫芦琉璃「梦境魔导沙漏」（x = -5.25, z = -2.72）
  const nightstandGroup = new THREE.Group();
  nightstandGroup.position.set(-5.25, 0, -2.72);
  group.add(nightstandGroup);

  // 4 只车旋木质短足 + 底座压条
  const nsFootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.008),
    new THREE.Vector2(0.044, 0.042),
    new THREE.Vector2(0.036, 0.095),
    new THREE.Vector2(0.042, 0.12),
  ], 12));
  [[-0.41, -0.29], [0.41, -0.29], [-0.41, 0.29], [0.41, 0.29]].forEach(([fx, fz]) => {
    const ft = new THREE.Mesh(nsFootGeo, darkOakMat);
    ft.position.set(fx, 0, fz);
    nightstandGroup.add(ft);
  });
  const nsPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.06, 0.74)), warmOakMat);
  nsPlinth.position.y = 0.14;
  const nsBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.74, 0.70)), ivoryWoodMat);
  nsBody.position.y = 0.54;
  nsBody.castShadow = true;
  nsBody.receiveShadow = true;
  // 双层倒角胡桃木顶板与鎏金细边
  const nsTopSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.045, 0.77)), darkOakMat);
  nsTopSub.position.y = 0.925;
  const nsTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.055, 0.82)), warmOakMat);
  nsTop.position.y = 0.968;
  nsTop.castShadow = true;
  nsTop.receiveShadow = true;
  const nsTopGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.016, 0.79)), brassMat);
  nsTopGold.position.y = 0.942;
  // 双抽屉凹框面板 + 细金镶框 + 黄铜垂环拉手
  const nsFrameGeo = tracker.geo(new THREE.BoxGeometry(0.78, 0.29, 0.032));
  const nsRecessGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.18, 0.036));
  const nsGoldLineGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.21, 0.034));
  const nsPullPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.042, 0.018));
  const nsPullBailGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 14, Math.PI));
  [0.37, 0.71].forEach((dy) => {
    const outerF = new THREE.Mesh(nsFrameGeo, warmOakMat);
    outerF.position.set(0, dy, 0.352);
    const goldB = new THREE.Mesh(nsGoldLineGeo, brassMat);
    goldB.position.set(0, dy, 0.354);
    const innerP = new THREE.Mesh(nsRecessGeo, ivoryWoodMat);
    innerP.position.set(0, dy, 0.358);
    const plate = new THREE.Mesh(nsPullPlateGeo, brassMat);
    plate.position.set(0, dy, 0.382);
    const bail = new THREE.Mesh(nsPullBailGeo, brassMat);
    bail.rotation.z = Math.PI;
    bail.position.set(0, dy - 0.006, 0.396);
    nightstandGroup.add(outerF, goldB, innerP, plate, bail);
  });
  nightstandGroup.add(nsPlinth, nsBody, nsTopSub, nsTop, nsTopGold);

  // 黄铜冰晶「梦境魔导沙漏」主体（0.62x 精巧桌面比例 + 24 段光滑吹制葫芦形琉璃瓶 + 180° 平滑翻转枢轴！）
  const hourglassStand = new THREE.Group();
  hourglassStand.position.set(0.02, 0.995, 0.02);
  hourglassStand.scale.setScalar(0.62);
  nightstandGroup.add(hourglassStand);

  // 24 段车花黄铜高颈底座 + U 形深弧翻转托架（枢轴心上移至 y=0.625，令下金属盖底 y=0.263 坐稳托底零捅穿！）
  const hgPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.28, 0.036),
    new THREE.Vector2(0.21, 0.072),
    new THREE.Vector2(0.11, 0.105),
    new THREE.Vector2(0.056, 0.145),
    new THREE.Vector2(0.072, 0.185),
    new THREE.Vector2(0.044, 0.245),
  ], 24)), brassMat);
  const hgPivotY = 0.625;
  const hgCradleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.265, hgPivotY, 0),
    new THREE.Vector3(-0.265, 0.44, 0),
    new THREE.Vector3(-0.225, 0.30, 0),
    new THREE.Vector3(-0.115, 0.248, 0),
    new THREE.Vector3(0, 0.240, 0),
    new THREE.Vector3(0.115, 0.248, 0),
    new THREE.Vector3(0.225, 0.30, 0),
    new THREE.Vector3(0.265, 0.44, 0),
    new THREE.Vector3(0.265, hgPivotY, 0),
  ]);
  const hgCradle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hgCradleCurve, 32, 0.020, 10, false)), brassMat);
  // 左右横向黄铜枢轴销与外侧车花旋钮（将 U 形支架顶端与沙漏中腰黄铜环实实相连！）
  const pivotPinGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.11, 10));
  pivotPinGeo.rotateZ(Math.PI * 0.5);
  const pivotKnobGeo = tracker.geo(new THREE.SphereGeometry(0.028, 10, 8));
  [-1, 1].forEach((side) => {
    const pin = new THREE.Mesh(pivotPinGeo, brassMat);
    pin.position.set(side * 0.236, hgPivotY, 0);
    const knob = new THREE.Mesh(pivotKnobGeo, brassMat);
    knob.position.set(side * 0.292, hgPivotY, 0);
    hourglassStand.add(pin, knob);
  });
  hourglassStand.add(hgPedestal, hgCradle);

  // 翻转枢轴核心组（精确对齐 U 形托架两端枢轴心 y = 0.625，下金属盖底 0.625-0.362=0.263 坐稳托底 0.260！）
  const hourglassPivot = new THREE.Group();
  hourglassPivot.position.y = hgPivotY;
  hourglassStand.add(hourglassPivot);

  // 沙漏中腰黄铜夹环（承接三根立柱与左右横向铜枢轴销）
  const hgWaistBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.198, 0.015, 8, 24)), brassMat);
  hgWaistBand.rotation.x = Math.PI * 0.5;
  hourglassPivot.add(hgWaistBand);

  const capPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.23, 0.044, 24));
  const hgTopCap = new THREE.Mesh(capPlateGeo, brassMat);
  hgTopCap.position.y = 0.34;
  const hgBotCap = new THREE.Mesh(capPlateGeo, brassMat);
  hgBotCap.position.y = -0.34;
  hourglassPivot.add(hgTopCap, hgBotCap);

  // 3 根精细车花黄铜立柱
  const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.68, 10));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const rod = new THREE.Mesh(rodGeo, brassMat);
    rod.position.set(Math.cos(a) * 0.195, 0, Math.sin(a) * 0.195);
    hourglassPivot.add(rod);
  }

  // 一体式 24 段光滑吹制葫芦形高透水晶沙囊（告别尖棱双圆锥！）
  const glassBulbMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f3ff,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.18,
    roughness: 0.04,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  }));
  const gourdProfile = [
    new THREE.Vector2(0.004, -0.318),
    new THREE.Vector2(0.145, -0.312),
    new THREE.Vector2(0.175, -0.255),
    new THREE.Vector2(0.168, -0.175),
    new THREE.Vector2(0.122, -0.095),
    new THREE.Vector2(0.048, -0.032),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.048, 0.032),
    new THREE.Vector2(0.122, 0.095),
    new THREE.Vector2(0.168, 0.175),
    new THREE.Vector2(0.175, 0.255),
    new THREE.Vector2(0.145, 0.312),
    new THREE.Vector2(0.004, 0.318),
  ];
  const gourdBulb = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(gourdProfile, 24)), glassBulbMat);
  hourglassPivot.add(gourdBulb);

  // 内部发光星砂（柔润星砂堆 + 中央倾泻细流）
  const starSandMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0e7ff,
    emissive: 0x818cf8,
    emissiveIntensity: 1.35,
    roughness: 0.24,
  }));
  const sandUpper = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 0.18, 20)), starSandMat);
  sandUpper.rotation.x = Math.PI;
  sandUpper.position.y = 0.14;
  const sandLower = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.135, 0.18, 20)), starSandMat);
  sandLower.position.y = -0.22;
  const sandStream = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.32, 8)), tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xc4b5fd,
    transparent: true,
    opacity: 0.82,
  })));
  sandStream.position.y = -0.04;
  hourglassPivot.add(sandUpper, sandLower, sandStream);

  // 沙漏周围精致柔光晕（同步缩至桌面比例）
  const hgHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xa5b4fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hgHalo = new THREE.Sprite(hgHaloMat);
  hgHalo.position.set(0.02, 1.39, 0.04);
  hgHalo.scale.set(0.95, 0.95, 1);
  nightstandGroup.add(hgHalo);

  // 2.4 中左区：宽大双人橡木书桌（x = -2.2, z = -2.88）+ 台灯 + 爱丽丝信笺 + 诺艾儿红茶盘
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-2.2, 0, -2.88);
  group.add(deskGroup);

  const deskW = 3.55, deskH = 1.02, deskD = 1.18;
  const deskTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(deskW, 0.1, deskD)), warmOakMat);
  deskTop.position.y = deskH;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  // 镶金墨绿皮质书桌书写垫
  const blotter = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.45, 0.018, 0.72)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x163832, roughness: 0.65 }))
  );
  blotter.position.set(0.75, deskH + 0.058, 0.08);
  // 左右精雕抽屉柜墩（底脚暖木线脚 + 3 格立体凹框抽屉面 + 香槟金内嵌线 + 盾形黄铜拱形拉手，彻底告别黑砖块！）
  const pedGeo = tracker.geo(new THREE.BoxGeometry(0.72, deskH - 0.05, deskD - 0.1));
  const pedPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.78, 0.075, deskD - 0.04));
  const pedCapGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.042, deskD - 0.06));
  const deskDrawerOuterGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.22, 0.032));
  const deskDrawerGoldGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.16, 0.036));
  const deskDrawerInnerGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.125, 0.040));
  const deskPullPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.040, 0.018));
  const deskPullBailGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.0085, 6, 12, Math.PI));
  const deskSidePanelGeo = tracker.geo(new THREE.BoxGeometry(0.028, 0.68, deskD - 0.30));
  const frontFaceZ = (deskD - 0.1) * 0.5;
  [-1.32, 1.32].forEach((px) => {
    const ped = new THREE.Mesh(pedGeo, darkOakMat);
    ped.position.set(px, (deskH - 0.05) * 0.5, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    const plinth = new THREE.Mesh(pedPlinthGeo, warmOakMat);
    plinth.position.set(px, 0.038, 0.01);
    const capTrim = new THREE.Mesh(pedCapGeo, warmOakMat);
    capTrim.position.set(px, deskH - 0.068, 0.005);
    const sideTrim = new THREE.Mesh(deskSidePanelGeo, warmOakMat);
    sideTrim.position.set(px + Math.sign(px) * 0.355, 0.52, 0);
    deskGroup.add(ped, plinth, capTrim, sideTrim);
    for (let d = 0; d < 3; d++) {
      const dy = 0.23 + d * 0.265;
      const dOuter = new THREE.Mesh(deskDrawerOuterGeo, warmOakMat);
      dOuter.position.set(px, dy, frontFaceZ + 0.012);
      const dGold = new THREE.Mesh(deskDrawerGoldGeo, brassMat);
      dGold.position.set(px, dy, frontFaceZ + 0.015);
      const dInner = new THREE.Mesh(deskDrawerInnerGeo, darkOakMat);
      dInner.position.set(px, dy, frontFaceZ + 0.018);
      const pPlate = new THREE.Mesh(deskPullPlateGeo, brassMat);
      pPlate.position.set(px, dy, frontFaceZ + 0.042);
      const pBail = new THREE.Mesh(deskPullBailGeo, brassMat);
      pBail.rotation.z = Math.PI;
      pBail.position.set(px, dy - 0.006, frontFaceZ + 0.052);
      deskGroup.add(dOuter, dGold, dInner, pPlate, pBail);
    }
  });
  const deskBackPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 0.62, 0.08)), darkOakMat);
  deskBackPanel.position.set(0, 0.58, -deskD * 0.42);
  deskGroup.add(deskTop, blotter, deskBackPanel);

  // 两把精雕车旋腿 + 拱形雕花椅背 + 软包滚边坐垫橡木书椅
  const chairLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.008),
    new THREE.Vector2(0.032, 0.07),
    new THREE.Vector2(0.022, 0.22),
    new THREE.Vector2(0.038, 0.36),
    new THREE.Vector2(0.026, 0.46),
    new THREE.Vector2(0.036, 0.56),
  ], 14));
  const chairBackStileGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.022, 0.28),
    new THREE.Vector2(0.032, 0.44),
    new THREE.Vector2(0.020, 0.62),
    new THREE.Vector2(0.030, 0.72),
    new THREE.Vector2(0.014, 0.78),
    new THREE.Vector2(0.002, 0.81),
  ], 12));
  const chairArchGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.27, 1.24, 0.25),
    new THREE.Vector3(-0.18, 1.44, 0.25),
    new THREE.Vector3(0.18, 1.44, 0.25),
    new THREE.Vector3(0.27, 1.24, 0.25)
  ), 18, 0.028, 10, false));
  const chairPadGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.58, 0.54, 0.08, { segs: 12, puff: 0.24, pinch: 0.08, tuft: 0.0 });
  chairPadGeo.rotateX(-Math.PI * 0.5);

  function buildDeskChair(cx, cz, rotY) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    cg.rotation.y = rotY;
    // 雕花坐框 + 饱满皇家蓝天鹅绒软包坐垫与香槟金滚边
    const seatFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.075, 0.62)), warmOakMat);
    seatFrame.position.y = 0.56;
    seatFrame.castShadow = true;
    const seatGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.018, 0.58)), brassMat);
    seatGold.position.y = 0.605;
    const pad = new THREE.Mesh(chairPadGeo, royalVelvetMat);
    pad.position.y = 0.635;
    // 4 根车旋腿 + 黄铜脚套 + 柔和贴地 AO 接触阴影 + H 形横撑
    [[-0.27, -0.25], [0.27, -0.25], [-0.27, 0.25], [0.27, 0.25]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(chairLegGeo, darkOakMat);
      leg.position.set(lx, 0, lz);
      const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.020, 0.04, 10)), brassMat);
      ferrule.position.set(lx, 0.02, lz);
      const legAo = H.createContactShadowDecal(tracker, {
        w: 0.26,
        d: 0.26,
        opacity: 0.44,
        y: 0.011,
        shape: 'oval',
      });
      legAo.position.x = lx;
      legAo.position.z = lz;
      cg.add(leg, ferrule, legAo);
    });
    // 椅底柔和宽域接触 AO 软影（与 4 只脚底深暗 AO 叠加呈现自然落地重量感）
    const chairBodyAo = H.createContactShadowDecal(tracker, {
      w: 0.80,
      d: 0.76,
      opacity: 0.22,
      y: 0.0085,
      shape: 'oval',
    });
    cg.add(chairBodyAo);
    const stretcherSideGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.50, 8));
    stretcherSideGeo.rotateX(Math.PI * 0.5);
    [-0.27, 0.27].forEach((sx) => {
      const st = new THREE.Mesh(stretcherSideGeo, darkOakMat);
      st.position.set(sx, 0.20, 0);
      cg.add(st);
    });
    const stretcherMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.54, 8)), warmOakMat);
    stretcherMid.rotation.z = Math.PI * 0.5;
    stretcherMid.position.set(0, 0.20, 0);
    // 拱形雕花椅背（车旋立柱 + 优美拱顶弯梁 + 中央雕花镂空靠背板与天鹅绒软包椭圆形背垫）
    const backL = new THREE.Mesh(chairBackStileGeo, darkOakMat);
    backL.position.set(-0.27, 0.58, 0.25);
    const backR = new THREE.Mesh(chairBackStileGeo, darkOakMat);
    backR.position.set(0.27, 0.58, 0.25);
    const backArch = new THREE.Mesh(chairArchGeo, warmOakMat);
    const backLowRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.055, 0.042)), warmOakMat);
    backLowRail.position.set(0, 0.78, 0.25);
    const splatWood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.036, 18)), warmOakMat);
    splatWood.rotation.x = Math.PI * 0.5;
    splatWood.scale.set(0.95, 1.0, 1.48);
    splatWood.position.set(0, 1.06, 0.25);
    const splatVelvet = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 0.048, 18)), royalVelvetMat);
    splatVelvet.rotation.x = Math.PI * 0.5;
    splatVelvet.scale.set(0.92, 1.0, 1.42);
    splatVelvet.position.set(0, 1.06, 0.25);
    const splatGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.009, 6, 22)), brassMat);
    splatGold.scale.set(0.92, 1.42, 1.0);
    splatGold.position.set(0, 1.06, 0.276);
    cg.add(seatFrame, seatGold, pad, stretcherMid, backL, backR, backArch, backLowRail, splatWood, splatVelvet, splatGold);
    return cg;
  }
  deskGroup.add(buildDeskChair(-0.72, 0.68, 0.22));
  // 右侧书桌椅轻拉出 0.08m（0.72 -> 0.80）并额外微旋 11°（-0.34 -> -0.532 rad）破除死板平行对称
  deskGroup.add(buildDeskChair(0.84, 0.80, -0.532));

  // 书桌车花黄铜压花琉璃罩台灯（位于书桌右后角，带 24 道竖向布褶渐变纹理与严控防过曝自发光，保留 lampShadeMat / lampHaloMat 实时交互联动！）
  const deskLampGroup = new THREE.Group();
  deskLampGroup.position.set(1.32, deskH + 0.05, -0.3);
  const lampPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.20, 0.04),
    new THREE.Vector2(0.14, 0.085),
    new THREE.Vector2(0.068, 0.13),
    new THREE.Vector2(0.042, 0.22),
    new THREE.Vector2(0.064, 0.28),
    new THREE.Vector2(0.036, 0.36),
    new THREE.Vector2(0.048, 0.46),
    new THREE.Vector2(0.032, 0.55),
    new THREE.Vector2(0.062, 0.59),
  ], 14));
  const lampStandMesh = new THREE.Mesh(lampPedestalGeo, brassMat);
  const deskShadeTex = createPleatedLampshadeTexture(THREE, tracker, { pleats: 24, variant: 'desk' });
  const lampShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(deskShadeTex ? { map: deskShadeTex, emissiveMap: deskShadeTex } : {}),
    color: 0xf0d29c,
    emissive: new THREE.Color(0xecb962),
    emissiveIntensity: 1.04,
    roughness: 0.48,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  // 精致弧面 24 褶伞骨布罩 + 8 根外移服帖黄铜垂肋 + 顶冠铜饰 + 拉链珠（严格防过曝，保留清晰竖向伞褶纹理）
  const lampShadeSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.31, 0.0),
    new THREE.Vector2(0.29, 0.06),
    new THREE.Vector2(0.24, 0.17),
    new THREE.Vector2(0.16, 0.26),
    new THREE.Vector2(0.072, 0.30),
  ]);
  const lampShadeProfile = lampShadeSpline.getPoints(12);
  const rawDeskShadeGeo = new THREE.LatheGeometry(lampShadeProfile, 48);
  const dsPos = rawDeskShadeGeo.attributes.position;
  for (let i = 0; i < dsPos.count; i++) {
    const sx = dsPos.getX(i);
    const sy = dsPos.getY(i);
    const sz = dsPos.getZ(i);
    const sr = Math.hypot(sx, sz);
    if (sr > 0.04) {
      const ang = Math.atan2(sz, sx);
      const tH = Math.sin(Math.max(0, Math.min(1, sy / 0.30)) * Math.PI);
      const pleatOff = Math.cos(ang * 24) * 0.0045 * (0.45 + 0.55 * tH);
      const scaleR = (sr + pleatOff) / sr;
      dsPos.setX(i, sx * scaleR);
      dsPos.setZ(i, sz * scaleR);
    }
  }
  dsPos.needsUpdate = true;
  rawDeskShadeGeo.computeVertexNormals();
  const lampShadeGeo = tracker.geo(rawDeskShadeGeo);
  const lampShade = new THREE.Mesh(lampShadeGeo, lampShadeMat);
  lampShade.name = 'desk_lamp_shade';
  lampShade.position.y = 0.50;
  const shadeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.315, 0.011, 8, 28)), brassMat);
  shadeRim.rotation.x = Math.PI * 0.5;
  shadeRim.position.y = 0.50;
  const shadeCap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.084, 0.0),
    new THREE.Vector2(0.058, 0.035),
    new THREE.Vector2(0.025, 0.075),
    new THREE.Vector2(0.008, 0.115),
  ], 12)), brassMat);
  shadeCap.position.y = 0.80;
  const shadeRibCurve = new THREE.CatmullRomCurve3(
    lampShadeProfile.map((pt) => new THREE.Vector3(pt.x + 0.011, 0.50 + pt.y, 0))
  );
  const shadeRibGeo = tracker.geo(new THREE.TubeGeometry(shadeRibCurve, 16, 0.0055, 8, false));
  for (let r = 0; r < 8; r++) {
    const rib = new THREE.Mesh(shadeRibGeo, brassMat);
    rib.rotation.y = (r / 8) * Math.PI * 2;
    deskLampGroup.add(rib);
  }
  const pullChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 5)), brassMat);
  pullChain.position.set(0.09, 0.44, 0.06);
  const pullBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 8, 8)), brassMat);
  pullBead.position.set(0.09, 0.36, 0.06);
  const lampHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xeab55a,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const lampHalo = new THREE.Sprite(lampHaloMat);
  lampHalo.position.set(0, 0.62, 0.02);
  lampHalo.scale.set(0.92, 0.92, 1);
  deskLampGroup.add(lampStandMesh, lampShade, shadeRim, shadeCap, pullChain, pullBead, lampHalo);
  deskGroup.add(deskLampGroup);

  // 亮点①核心陈设：爱丽丝寄来的淡蓝干花风铃草火漆信笺（带抬起展阅动画！）
  const letterPivot = new THREE.Group();
  letterPivot.position.set(0.76, deskH + 0.075, 0.14);
  deskGroup.add(letterPivot);

  const letterSheetMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(aliceLetterTex ? { map: aliceLetterTex } : {}),
    color: 0xffffff,
    emissive: 0xffd699,
    emissiveIntensity: 0.12,
    roughness: 0.72,
    side: THREE.DoubleSide,
  }));
  const letterSheet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.52)), letterSheetMat);
  letterSheet.rotation.x = -Math.PI * 0.5;
  letterSheet.rotation.z = -0.08;
  letterPivot.add(letterSheet);

  // 信纸旁的 3D 压花风铃草干花枝 + 羽毛笔 + 墨水瓶 + 魔法课本叠
  const bellflowerProp = new THREE.Group();
  bellflowerProp.position.set(-0.24, 0.025, 0.04);
  const bfStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.01, 0.36, 5)), stemMat);
  bfStem.rotation.z = Math.PI * 0.45;
  bfStem.rotation.y = 0.3;
  bellflowerProp.add(bfStem);
  const bfMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x60a5fa,
    emissiveIntensity: 0.42,
    roughness: 0.35,
  }));
  [[-0.08, 0.03, -0.04], [0.02, 0.035, 0.02], [0.1, 0.03, -0.02]].forEach(([bx, by, bz]) => {
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.075, 6)), bfMat);
    fl.position.set(bx, by, bz);
    fl.rotation.x = Math.PI * 0.4;
    bellflowerProp.add(fl);
  });
  letterPivot.add(bellflowerProp);

  // 墨水瓶与柔弧天鹅羽笔（细弧羽轴 + 圆润柔滑羽片，取代生硬五棱尖锥）
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 10)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.3 })));
  inkwell.position.set(1.26, deskH + 0.095, 0.18);
  const deskQuillGroup = new THREE.Group();
  deskQuillGroup.position.set(1.265, deskH + 0.12, 0.175);
  deskQuillGroup.rotation.set(0.14, 0.26, -0.34);
  const deskQuillCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.008, 0.11, -0.004),
    new THREE.Vector3(0.026, 0.23, -0.010),
    new THREE.Vector3(0.052, 0.34, -0.015),
  ]);
  const deskQuillShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(deskQuillCurve, 12, 0.0042, 6, false)), creamFabricMat);
  const deskVaneShape = new THREE.Shape();
  deskVaneShape.moveTo(0, 0.08);
  deskVaneShape.bezierCurveTo(-0.026, 0.15, -0.030, 0.27, 0.004, 0.35);
  deskVaneShape.bezierCurveTo(0.028, 0.28, 0.024, 0.16, 0, 0.08);
  const deskVaneGeo = tracker.geo(new THREE.ShapeGeometry(deskVaneShape, 12));
  const dvPos = deskVaneGeo.attributes.position;
  for (let i = 0; i < dvPos.count; i++) {
    const vy = dvPos.getY(i);
    const t = Math.max(0, Math.min(1, vy / 0.35));
    dvPos.setX(i, dvPos.getX(i) + t * t * 0.048);
    dvPos.setZ(i, dvPos.getZ(i) - t * 0.014 + Math.abs(dvPos.getX(i)) * 0.10);
  }
  dvPos.needsUpdate = true;
  deskVaneGeo.computeVertexNormals();
  const deskQuillVaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4eee2,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const deskQuillVane = new THREE.Mesh(deskVaneGeo, deskQuillVaneMat);
  deskQuillGroup.add(deskQuillShaft, deskQuillVane);
  deskGroup.add(inkwell, deskQuillGroup);

  // 书桌中后部典雅烫金皮面古籍叠（替换红绿蓝糖果积木书，增补内凹米黄书页边、圆弧书脊与鎏金脊线！）
  const tomePageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe8ddc4, roughness: 0.86 }));
  const bookSpecs = [
    [0.05, 0.038, -0.26, 0.42, 0.072, 0.30, 0.06, 0x1c2d54],
    [0.07, 0.104, -0.25, 0.37, 0.058, 0.27, -0.14, 0x52252a],
    [0.04, 0.158, -0.27, 0.33, 0.050, 0.24, 0.20, 0x2a3d38],
    [0.05, 0.202, -0.26, 0.28, 0.038, 0.21, -0.06, 0x6b4e34],
  ];
  bookSpecs.forEach(([bx, by, bz, bw, bh, bd, ry, col]) => {
    const bg = new THREE.Group();
    bg.position.set(bx, deskH + 0.05 + by, bz);
    bg.rotation.y = ry;
    const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
      ...buildPbrChannels('tapestry', 1, 1, { normalScale: 0.24 }),
      color: col,
      roughness: 0.54,
      metalness: 0.08,
    }));
    const boardBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.009, bd)), coverMat);
    boardBot.position.y = -bh * 0.5 + 0.0045;
    const boardTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.009, bd)), coverMat);
    boardTop.position.y = bh * 0.5 - 0.0045;
    const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.022, bh - 0.016, bd - 0.024)), tomePageMat);
    pages.position.x = 0.006;
    const spine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(bh * 0.5, bh * 0.5, bd, 10, 1, false, 0, Math.PI)), coverMat);
    spine.rotation.x = Math.PI * 0.5;
    spine.rotation.z = Math.PI * 0.5;
    spine.position.x = -bw * 0.5;
    // 书脊烫金脊环与封面四角铜护角
    [-bd * 0.32, 0, bd * 0.32].forEach((sz) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, bh + 0.004, 0.012)), brassMat);
      band.position.set(-bw * 0.5 - bh * 0.22, 0, sz);
      bg.add(band);
    });
    const inlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.72, 0.003, bd * 0.70)), brassMat);
    inlay.position.y = bh * 0.5 + 0.001;
    bg.add(boardBot, boardTop, pages, spine, inlay);
    deskGroup.add(bg);
  });

  // 微交互③陈设：诺艾儿的伯爵红茶银边茶盘（书桌左侧 x = -0.95）
  const teaTrayGroup = new THREE.Group();
  teaTrayGroup.position.set(-0.98, deskH + 0.05, 0.04);
  deskGroup.add(teaTrayGroup);

  const trayBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.04, 0.72)), darkOakMat);
  trayBase.position.y = 0.02;
  const trayRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.055, 0.76)), brassMat);
  trayRim.position.y = 0.015;
  teaTrayGroup.add(trayRim, trayBase);

  // 可动画雪瓷圆肚红茶壶组（冲泡时抬起倾斜倒茶！）
  const teapotPivot = new THREE.Group();
  teapotPivot.position.set(-0.24, 0.18, -0.08);
  teaTrayGroup.add(teapotPivot);

  const potBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 14, 12)), porcelainMat);
  potBody.scale.set(1.0, 0.85, 1.0);
  const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.012, 6, 16)), brassMat);
  potBand.rotation.x = Math.PI * 0.5;
  potBand.position.y = 0.02;
  const potLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.045, 8, 8)), brassMat);
  potLid.position.y = 0.15;
  const potSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.032, 0.19, 8)), porcelainMat);
  potSpout.position.set(0.17, 0.04, 0);
  potSpout.rotation.z = -0.95;
  const potHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.018, 6, 12, Math.PI * 1.35)), porcelainMat);
  potHandle.position.set(-0.15, 0.01, 0);
  potHandle.rotation.z = Math.PI * 0.55;
  teapotPivot.add(potBody, potBand, potLid, potSpout, potHandle);

  // 倒茶时显现的动态琥珀茶水光柱
  const teaStreamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xd97706,
    transparent: true,
    opacity: 0.0,
  }));
  const teaStream = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.018, 0.34, 8)), teaStreamMat);
  teaStream.position.set(0.08, 0.22, 0.04);
  teaTrayGroup.add(teaStream);

  // 两只精致骨瓷红茶杯 + 杯碟 + 琥珀红茶液
  const teaLiquidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.25,
    roughness: 0.1,
  }));
  [[0.12, 0.1], [0.36, -0.08]].forEach(([cx, cz]) => {
    const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.08, 0.02, 12)), porcelainMat);
    saucer.position.set(cx, 0.05, cz);
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.055, 0.1, 12)), porcelainMat);
    cup.position.set(cx, 0.11, cz);
    const liq = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.068, 12)), teaLiquidMat);
    liq.rotation.x = -Math.PI * 0.5;
    liq.position.set(cx, 0.155, cz);
    teaTrayGroup.add(saucer, cup, liq);
  });

  // 白瓷方糖罐与两块雪白方糖
  const sugarJar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.07, 0.085, 0.13, 10)), porcelainMat);
  sugarJar.position.set(0.32, 0.11, 0.18);
  const cubeGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.036, 0.036));
  const sugar1 = new THREE.Mesh(cubeGeo, creamFabricMat);
  sugar1.position.set(0.18, 0.06, 0.24);
  const sugar2 = new THREE.Mesh(cubeGeo, creamFabricMat);
  sugar2.position.set(0.23, 0.06, 0.22);
  sugar2.rotation.y = 0.5;
  teaTrayGroup.add(sugarJar, sugar1, sugar2);

  // 书桌后墙高清备忘软木板（细腻软木底纹 + 7 张手写课表/星图/公爵邮票明信片/折角阴影 + 立体红蜡/黄铜图钉！）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-2.32, 2.58, backZ + 0.20);
  const bwCork = 1.76;
  const bhCork = 1.10;
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bwCork, bhCork, 0.045)), darkOakMat);
  // 四边立体倒角胡桃木画框与黄铜角件
  const cfT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bwCork + 0.12, 0.075, 0.08)), darkOakMat);
  cfT.position.set(0, bhCork * 0.5 + 0.02, 0.02);
  const cfB = cfT.clone();
  cfB.position.y = -(bhCork * 0.5 + 0.02);
  const cfL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, bhCork + 0.08, 0.08)), darkOakMat);
  cfL.position.set(-(bwCork * 0.5 + 0.02), 0, 0.02);
  const cfR = cfL.clone();
  cfR.position.x = bwCork * 0.5 + 0.02;
  const corkTex = createCorkboardTexture(THREE, tracker);
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(corkTex ? { map: corkTex } : {}),
    color: corkTex ? 0xffffff : 0x9b7148,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const corkFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bwCork - 0.04, bhCork - 0.04)), corkMat);
  corkFace.position.z = 0.026;
  boardGroup.add(boardBack, cfT, cfB, cfL, cfR, corkFace);
  // 四角黄铜护角与 7 枚微凸 3D 图钉/红蜡钉帽
  const corkCornerGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.09, 0.092));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
    const cc = new THREE.Mesh(corkCornerGeo, brassMat);
    cc.position.set(sx * (bwCork * 0.5 + 0.015), sy * (bhCork * 0.5 + 0.015), 0.022);
    boardGroup.add(cc);
  });
  const waxRedMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa61e22, roughness: 0.36, metalness: 0.08 }));
  const pinGeo = tracker.geo(new THREE.SphereGeometry(0.018, 8, 8));
  [
    [-0.56, 0.38, waxRedMat],
    [-0.08, 0.36, brassMat],
    [0.48,  0.34, waxRedMat],
    [-0.16, -0.02, brassMat],
    [0.27,  0.02, waxRedMat],
    [-0.54, -0.14, brassMat],
    [0.64,  -0.06, brassMat],
  ].forEach(([px, py, mat]) => {
    const pin = new THREE.Mesh(pinGeo, mat);
    pin.scale.set(1, 1, 0.65);
    pin.position.set(px, py, 0.036);
    boardGroup.add(pin);
  });
  group.add(boardGroup);

  // 2.5 右区：雪白雕刻壁炉（x = 7.4, z = -2.95）+ 熏黑砖炉膛 + 烟囱石膏线脚 + 3:2 三姐妹油画 + 高大橡木书架 + 雕花衣帽架
  const fireplace = H.createFireplace(tracker, { width: 2.75, height: 2.35, color: 0xeee9e0 });
  fireplace.group.position.set(7.4, 0, -2.95);
  group.add(fireplace.group);

  // 炉膛内部换装粗糙无高光熏黑耐火砖墙衬板（彻底消除后墙木纹与金属条纹穿帮！）+ 立体暗红炭火体积
  const sootBrickTex = createSootBrickTextures(THREE, tracker);
  const sootBrickMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(sootBrickTex.map ? { map: sootBrickTex.map } : {}),
    ...(sootBrickTex.bump ? { bumpMap: sootBrickTex.bump, bumpScale: 0.032 } : {}),
    color: 0x625752,
    roughness: 0.99,
    metalness: 0.0,
  }));
  const hearthBackLiner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.52, 1.44)), sootBrickMat);
  hearthBackLiner.position.set(0, 0.88, -0.215);
  const hearthSideGeo = tracker.geo(new THREE.PlaneGeometry(0.54, 1.42));
  const hearthSideL = new THREE.Mesh(hearthSideGeo, sootBrickMat);
  hearthSideL.position.set(-0.71, 0.88, -0.02);
  hearthSideL.rotation.y = Math.PI * 0.5 - 0.14;
  const hearthSideR = new THREE.Mesh(hearthSideGeo, sootBrickMat);
  hearthSideR.position.set(0.71, 0.88, -0.02);
  hearthSideR.rotation.y = -Math.PI * 0.5 + 0.14;
  const hearthFloorLiner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.50, 0.62)), sootBrickMat);
  hearthFloorLiner.rotation.x = -Math.PI * 0.5;
  hearthFloorLiner.position.set(0, 0.168, -0.01);
  fireplace.group.add(hearthBackLiner, hearthSideL, hearthSideR, hearthFloorLiner);

  // 压暗原壁炉自带亮橘 emberBed 为深炭基床，并换装「炭黑焦皮 × 灼热裂纹」程序化燃木材质（告别均匀铁锈红圆柱柴！）
  function createCharredBarkLogTextures() {
    const sz = 256;
    const colC = makeSafeCanvas(sz, sz);
    const emiC = makeSafeCanvas(sz, sz);
    const bmpC = makeSafeCanvas(sz, sz);
    if (!colC || !emiC || !bmpC) return { map: null, emissiveMap: null, bumpMap: null };
    const cCtx = colC.getContext('2d');
    const eCtx = emiC.getContext('2d');
    const bCtx = bmpC.getContext('2d');
    if (!cCtx || !eCtx || !bCtx) return { map: null, emissiveMap: null, bumpMap: null };

    // 深焦黑炭化木底色 + 暗胡桃木皮反差（大面积保持深黑焦皮，绝不整根发橘！）
    cCtx.fillStyle = '#191310';
    cCtx.fillRect(0, 0, sz, sz);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#505050';
    bCtx.fillRect(0, 0, sz, sz);

    let seed = 74291;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // 纵向粗糙深棕橡木树皮脊与炭黑块纹（Alligator Char Pattern）
    for (let i = 0; i < 48; i++) {
      const x = rnd() * sz;
      const w = 4 + rnd() * 14;
      const isDarkChar = rnd() < 0.62;
      cCtx.fillStyle = isDarkChar
        ? (rnd() < 0.5 ? '#120e0d' : '#1f1714')
        : (rnd() < 0.5 ? '#352217' : '#462c1c');
      cCtx.fillRect(x, 0, w, sz);
      bCtx.fillStyle = isDarkChar ? '#2c2c2c' : '#9c9c9c';
      bCtx.fillRect(x, 0, w, sz);
    }

    // 横向龟裂炭块缝隙与顶缘细微白灰木烬
    for (let y = 0; y < sz; y += 16) {
      for (let x = 0; x < sz; x += 22) {
        const jx = x + (rnd() - 0.5) * 8;
        const jy = y + (rnd() - 0.5) * 5;
        cCtx.fillStyle = 'rgba(8, 6, 5, 0.72)';
        cCtx.fillRect(jx, jy, 18, 2.2);
        bCtx.fillStyle = '#121212';
        bCtx.fillRect(jx, jy, 18, 2.4);
        if (rnd() < 0.32) {
          cCtx.fillStyle = 'rgba(128, 120, 114, 0.24)';
          cCtx.fillRect(jx + 2, jy + 3, 6 + rnd() * 8, 2.5);
        }
      }
    }

    // 仅在 22% 窄裂纹与底缘缝隙点染灼热暗红/橙红炭火纹（保持 75%+ 焦黑木皮强烈明暗反差！）
    for (let i = 0; i < 16; i++) {
      const cx = rnd() * sz;
      const cy = sz * (0.28 + rnd() * 0.68);
      const len = 34 + rnd() * 78;
      eCtx.strokeStyle = i % 3 === 0 ? 'rgba(255, 138, 36, 0.92)' : 'rgba(220, 62, 12, 0.80)';
      eCtx.lineWidth = 1.6 + rnd() * 2.4;
      eCtx.beginPath();
      eCtx.moveTo(cx, cy);
      eCtx.quadraticCurveTo(cx + (rnd() - 0.5) * 14, cy + len * 0.5, cx + (rnd() - 0.5) * 18, Math.min(sz, cy + len));
      eCtx.stroke();
      cCtx.strokeStyle = 'rgba(130, 34, 10, 0.55)';
      cCtx.lineWidth = 2.0;
      cCtx.stroke();
    }
    // 接触炭床的底部一侧保留柔和暗红烘烤底缘
    const hotEdge = eCtx.createLinearGradient(0, sz * 0.72, 0, sz);
    hotEdge.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
    hotEdge.addColorStop(0.55, 'rgba(148, 32, 6, 0.45)');
    hotEdge.addColorStop(1.0, 'rgba(235, 78, 14, 0.78)');
    eCtx.fillStyle = hotEdge;
    eCtx.fillRect(0, sz * 0.72, sz, sz * 0.28);

    const makeRep = (canvas, isColor) => {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 1);
      if (isColor && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return tracker.tex(t);
    };
    return {
      map: makeRep(colC, true),
      emissiveMap: makeRep(emiC, true),
      bumpMap: makeRep(bmpC, false),
    };
  }

  const charredLogTex = createCharredBarkLogTextures();
  const charredLogMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(charredLogTex.map ? { map: charredLogTex.map } : {}),
    ...(charredLogTex.bumpMap ? { bumpMap: charredLogTex.bumpMap, bumpScale: 0.036 } : {}),
    ...(charredLogTex.emissiveMap ? { emissiveMap: charredLogTex.emissiveMap } : {}),
    color: charredLogTex.map ? 0xffffff : 0x221712,
    emissive: 0xff6218,
    emissiveIntensity: charredLogTex.emissiveMap ? 0.92 : 0.14,
    roughness: 0.96,
    metalness: 0.0,
  }));

  const darkEmberBedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a0c08,
    emissive: 0x8a1c04,
    emissiveIntensity: 0.42,
    roughness: 0.96,
    metalness: 0.0,
  }));
  fireplace.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry) return;
    if (obj.geometry.type === 'DodecahedronGeometry') {
      const r = obj.geometry.parameters && obj.geometry.parameters.radius;
      if (r && r >= 0.25) {
        obj.name = 'dorm_hearth_ember_bed';
        obj.material = darkEmberBedMat;
        obj.scale.set(1.22, 0.24, 0.78);
      }
      return;
    }
    if (obj.material && obj.material.isMeshStandardMaterial && obj.material.emissive && obj.material.emissive.getHex() === 0x9a3412) {
      obj.name = 'dorm_hearth_charred_logs';
      obj.material = charredLogMat;
    }
  });

  // 增补两根焦黑表皮半劈柴木叠搭炉栅上层，丰富自然柴堆明暗层次与焦炭轮廓
  const splitCharBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(charredLogTex.map ? { map: charredLogTex.map } : {}),
    ...(charredLogTex.bumpMap ? { bumpMap: charredLogTex.bumpMap, bumpScale: 0.034 } : {}),
    color: 0x241a16,
    roughness: 0.97,
    metalness: 0.0,
  }));
  [
    { x: -0.20, y: 0.39, z: 0.11, r: 0.068, l: 0.62, ry: 0.36, rz: 0.26 },
    { x: 0.22, y: 0.38, z: 0.09, r: 0.064, l: 0.58, ry: -0.42, rz: -0.24 },
  ].forEach((sp) => {
    const billet = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(sp.r * 0.86, sp.r, sp.l, 8)), splitCharBarkMat);
    billet.position.set(sp.x, sp.y, sp.z);
    billet.rotation.set(0, sp.ry, Math.PI * 0.5 + sp.rz);
    fireplace.group.add(billet);
  });

  // 壁炉正中额板浮雕纹章盾精修：香槟金倒角护框 + 深皇家蓝珐琅底盾 + 3D 浮雕雪晶徽记与小王冠（彻底告别空白褐色五边形！）
  function createMantleCrestTexture() {
    const sz = 256;
    const c = makeSafeCanvas(sz, sz);
    if (!c) return null;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    const cx = sz * 0.5;
    const cy = sz * 0.46;

    // 皇家蓝珐琅盾底 + 柔和竖向光泽渐变
    const bg = g2d.createLinearGradient(0, 0, sz, sz);
    bg.addColorStop(0.0, '#1e449c');
    bg.addColorStop(0.5, '#153478');
    bg.addColorStop(1.0, '#0f2354');
    g2d.fillStyle = bg;
    g2d.fillRect(0, 0, sz, sz);

    // 柔和香槟金斜纹底饰与内框线
    g2d.strokeStyle = 'rgba(235, 202, 122, 0.86)';
    g2d.lineWidth = 8;
    g2d.strokeRect(14, 14, sz - 28, sz - 28);
    g2d.strokeStyle = 'rgba(186, 218, 255, 0.42)';
    g2d.lineWidth = 2.5;
    g2d.strokeRect(26, 26, sz - 52, sz - 52);

    // 香槟金 V 形家徽人字绶带
    g2d.strokeStyle = '#e8c468';
    g2d.lineWidth = 10;
    g2d.beginPath();
    g2d.moveTo(32, cy + 48);
    g2d.lineTo(cx, cy - 10);
    g2d.lineTo(sz - 32, cy + 48);
    g2d.stroke();

    // 中央圣阿斯拉×维斯特利亚六芒雪晶浮雕金徽
    g2d.strokeStyle = '#f8df94';
    g2d.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
      const x1 = cx + Math.cos(a) * 56;
      const y1 = cy + Math.sin(a) * 56;
      g2d.beginPath();
      g2d.moveTo(cx, cy);
      g2d.lineTo(x1, y1);
      g2d.stroke();
      // 晶体分叉小枝
      const bx = cx + Math.cos(a) * 34;
      const by = cy + Math.sin(a) * 34;
      for (const s of [-1, 1]) {
        const ba = a + s * 0.58;
        g2d.beginPath();
        g2d.moveTo(bx, by);
        g2d.lineTo(bx + Math.cos(ba) * 16, by + Math.sin(ba) * 16);
        g2d.stroke();
      }
    }
    g2d.fillStyle = '#bae6fd';
    g2d.beginPath();
    g2d.arc(cx, cy, 13, 0, Math.PI * 2);
    g2d.fill();
    g2d.strokeStyle = '#f5d47a';
    g2d.lineWidth = 4;
    g2d.stroke();

    return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
  }

  const mantleCrestGroup = new THREE.Group();
  // 精准对齐 H.createFireplace(width=2.75, height=2.35) 额板盾牌中心 (0, friezeY+0.02=1.8635, bodyD*0.5+0.075=0.465)
  mantleCrestGroup.position.set(0, 1.8635, 0.466);
  const crestSatinGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeac66e,
    emissive: 0x523b10,
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.78,
  }));
  const crestTex = createMantleCrestTexture();
  const crestEnamelMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(crestTex ? { map: crestTex } : {}),
    color: crestTex ? 0xffffff : 0x163d8f,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.16,
    roughness: 0.30,
    metalness: 0.24,
  }));
  const escShape = new THREE.Shape();
  escShape.moveTo(-0.14, 0.14);
  escShape.lineTo(0.14, 0.14);
  escShape.lineTo(0.14, -0.02);
  escShape.quadraticCurveTo(0.11, -0.14, 0, -0.20);
  escShape.quadraticCurveTo(-0.11, -0.14, -0.14, -0.02);
  escShape.closePath();
  // 阶梯倒角香槟金盾框（略宽于原暗褐盾体并自带柔暖金光，彻底提亮额板焦距）
  const escBevelGeo = tracker.geo(new THREE.ExtrudeGeometry(escShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));
  escBevelGeo.scale(0.87, 0.76, 1);
  const escBevelMesh = new THREE.Mesh(escBevelGeo, crestSatinGoldMat);
  // 内嵌皇家蓝珐琅金纹盾面（归一化 UV 至 [0,1]×[0,1] 完整呈现六芒雪晶徽记）
  const escFaceGeo = tracker.geo(new THREE.ShapeGeometry(escShape, 14));
  escFaceGeo.scale(0.73, 0.64, 1);
  {
    const fPos = escFaceGeo.attributes.position;
    const fUv = escFaceGeo.attributes.uv;
    if (fPos && fUv) {
      for (let i = 0; i < fPos.count; i++) {
        const u = (fPos.getX(i) / (0.14 * 0.73)) * 0.5 + 0.5;
        const v = (fPos.getY(i) + 0.20 * 0.64) / (0.34 * 0.64);
        fUv.setXY(i, Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
      }
      fUv.needsUpdate = true;
    }
  }
  const escFaceMesh = new THREE.Mesh(escFaceGeo, crestEnamelMat);
  escFaceMesh.position.z = 0.027;
  // 3D 凸雕香槟金六芒雪晶浮雕与冰蓝宝石芯 + 顶沿迷你三尖贵族冠饰
  const crestStarRayGeo = tracker.geo(new THREE.BoxGeometry(0.011, 0.112, 0.010));
  for (let i = 0; i < 3; i++) {
    const ray = new THREE.Mesh(crestStarRayGeo, crestSatinGoldMat);
    ray.position.set(0, -0.01, 0.032);
    ray.rotation.z = (i / 3) * Math.PI;
    mantleCrestGroup.add(ray);
  }
  const crestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.020, 0)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.25,
  })));
  crestGem.scale.set(1.0, 1.15, 0.45);
  crestGem.position.set(0, -0.01, 0.038);
  const crownBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.018, 0.018)), crestSatinGoldMat);
  crownBand.position.set(0, 0.122, 0.020);
  const crownProngGeo = tracker.geo(new THREE.ConeGeometry(0.014, 0.034, 6));
  [-0.048, 0, 0.048].forEach((px, idx) => {
    const prong = new THREE.Mesh(crownProngGeo, crestSatinGoldMat);
    prong.position.set(px, 0.144 + (idx === 1 ? 0.008 : 0), 0.020);
    mantleCrestGroup.add(prong);
  });
  mantleCrestGroup.add(escBevelMesh, escFaceMesh, crestGem, crownBand);
  fireplace.group.add(mantleCrestGroup);

  // 高低错落、明暗分层的暗炭灰块堆（外圈冷灰炭 0.12–0.26 + 内层闷红炭 0.46 + 芯缝数点炽红炭芯 0.95）
  const coalChunkGeo = tracker.geo(new THREE.DodecahedronGeometry(0.064, 0));
  const coalOuterAshMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c1614,
    emissive: 0x5c1404,
    emissiveIntensity: 0.12,
    roughness: 0.98,
    metalness: 0.0,
  }));
  const coalMidDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e110c,
    emissive: 0x841b04,
    emissiveIntensity: 0.26,
    roughness: 0.96,
    metalness: 0.0,
  }));
  const coalInnerWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x24100a,
    emissive: 0xb42606,
    emissiveIntensity: 0.46,
    roughness: 0.92,
    metalness: 0.0,
  }));
  const coalCoreHotMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c1008,
    emissive: 0xe63b0a,
    emissiveIntensity: 0.95,
    roughness: 0.86,
    metalness: 0.0,
  }));
  const coalSpecs = [
    // 外圈暗炭灰块（8 块，冷灰微红、高低错落破除椭圆硬轮廓）
    [-0.44, 0.195,  0.14, 1.32, 0.56, 1.08, coalOuterAshMat],
    [-0.36, 0.205, -0.15, 1.18, 0.62, 1.12, coalOuterAshMat],
    [-0.14, 0.192,  0.22, 1.28, 0.52, 0.95, coalOuterAshMat],
    [ 0.16, 0.196,  0.21, 1.24, 0.58, 1.02, coalOuterAshMat],
    [ 0.41, 0.198,  0.12, 1.30, 0.55, 1.06, coalOuterAshMat],
    [ 0.38, 0.204, -0.14, 1.16, 0.64, 1.10, coalOuterAshMat],
    [ 0.02, 0.200, -0.20, 1.34, 0.58, 0.96, coalOuterAshMat],
    [-0.26, 0.195,  0.19, 1.12, 0.50, 0.92, coalOuterAshMat],
    // 中圈暗红炭块（7 块，柔和过渡）
    [-0.28, 0.226,  0.04, 1.22, 0.68, 1.05, coalMidDarkMat],
    [-0.18, 0.242, -0.09, 1.15, 0.74, 1.00, coalMidDarkMat],
    [ 0.26, 0.228,  0.05, 1.20, 0.66, 1.08, coalMidDarkMat],
    [ 0.20, 0.240, -0.08, 1.12, 0.72, 0.98, coalMidDarkMat],
    [-0.06, 0.224,  0.13, 1.18, 0.62, 1.02, coalMidDarkMat],
    [ 0.09, 0.226,  0.11, 1.10, 0.64, 0.96, coalMidDarkMat],
    [-0.32, 0.218, -0.04, 1.08, 0.60, 0.95, coalMidDarkMat],
    // 次内层闷红炭块（3 块，拱托柴底）
    [-0.12, 0.258,  0.02, 1.10, 0.70, 0.94, coalInnerWarmMat],
    [ 0.12, 0.262,  0.01, 1.06, 0.72, 0.92, coalInnerWarmMat],
    [ 0.00, 0.250, -0.07, 1.14, 0.68, 0.96, coalInnerWarmMat],
    // 芯缝数点炽红炭芯（4 颗小炭点，藏于柴缝深处微光点睛）
    [-0.05, 0.278,  0.04, 0.62, 0.48, 0.58, coalCoreHotMat],
    [ 0.06, 0.282,  0.03, 0.56, 0.44, 0.55, coalCoreHotMat],
    [ 0.00, 0.274, -0.01, 0.58, 0.46, 0.54, coalCoreHotMat],
    [-0.16, 0.260,  0.06, 0.50, 0.40, 0.50, coalCoreHotMat],
  ];
  coalSpecs.forEach(([cx, cy, cz, sx, sy, sz, mat], idx) => {
    const chunk = new THREE.Mesh(coalChunkGeo, mat);
    chunk.position.set(cx, cy, cz);
    chunk.scale.set(sx, sy, sz);
    chunk.rotation.set(idx * 0.73, idx * 1.17, idx * 0.51);
    fireplace.group.add(chunk);
  });

  // 炭床底部柔和径向羽化暖红微光贴图（边缘彻底衰减至 alpha=0，告别硬边亮橘煎蛋片！）
  function createHearthEmberGlowTex() {
    const c = makeSafeCanvas(128, 128);
    if (!c) return null;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    g2d.clearRect(0, 0, 128, 128);
    const rg = g2d.createRadialGradient(64, 64, 4, 64, 64, 60);
    rg.addColorStop(0.0, 'rgba(255, 118, 42, 0.85)');
    rg.addColorStop(0.28, 'rgba(218, 62, 16, 0.58)');
    rg.addColorStop(0.60, 'rgba(130, 26, 8, 0.24)');
    rg.addColorStop(0.86, 'rgba(72, 12, 4, 0.06)');
    rg.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    g2d.fillStyle = rg;
    g2d.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const hearthEmberGlowTex = createHearthEmberGlowTex();
  const hearthEmberGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(hearthEmberGlowTex ? { map: hearthEmberGlowTex } : {}),
    color: hearthEmberGlowTex ? 0xffffff : 0xb8340c,
    transparent: true,
    opacity: hearthEmberGlowTex ? 0.52 : 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthEmberGlowMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.16, 0.56)), hearthEmberGlowMat);
  hearthEmberGlowMesh.rotation.x = -Math.PI * 0.5;
  hearthEmberGlowMesh.position.set(0, 0.178, 0.02);
  fireplace.group.add(hearthEmberGlowMesh);

  // 壁炉上方烟囱墙体 + 烟囱接墙/接顶/接壁炉架精致石膏线脚 + 铁艺火花护网
  // 专属温润亚光石膏材质与接墙柔和收口阴角材质，消除高光尖棱白色虚线闪点与后墙漏缝！
  const chimneyPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xefeae2,
    bumpMap: (worldTex && worldTex.bumps && worldTex.bumps.marble) || null,
    bumpScale: 0.006,
    roughness: 0.80,
    metalness: 0.02,
  }));
  const chimneyCoveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3dcd1,
    roughness: 0.90,
    metalness: 0.0,
  }));
  // 烟囱主体向后墙深推并加厚至 0.76m（Z ∈ [-3.620, -2.860]），扎实嵌入后墙（前脸 -3.550）7cm 零漏缝！
  const chimneyBreast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.5, 5.2, 0.76)), chimneyPlasterMat);
  chimneyBreast.name = 'dorm_fireplace_chimney_breast';
  chimneyBreast.position.set(7.4, 5.0, -3.24);
  // 石膏线脚：壁炉烟囱左右接后墙立式收口角线 + 细窄柔和石膏收口阴角压条 + 16 段平滑前转角倒圆线脚
  const chimWallFilletGeo = tracker.geo(new THREE.BoxGeometry(0.11, 5.18, 0.20));
  const chimWallCoveGeo = tracker.geo(new THREE.BoxGeometry(0.055, 5.18, 0.075));
  const chimFrontBeadGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 5.12, 16));
  [-1, 1].forEach((sideSign) => {
    const ox = sideSign * 1.245;
    const fillet = new THREE.Mesh(chimWallFilletGeo, chimneyPlasterMat);
    fillet.position.set(7.4 + ox, 5.0, -3.56);
    // 细窄柔和石膏阴角压实烟囱与后墙壁纸交缝，杜绝侧视角虚线漏缝
    const coveSeal = new THREE.Mesh(chimWallCoveGeo, chimneyCoveMat);
    coveSeal.name = sideSign < 0 ? 'dorm_chimney_left_cove_seal' : 'dorm_chimney_right_cove_seal';
    coveSeal.position.set(7.4 + sideSign * 1.292, 5.0, -3.535);
    // 16 段平滑圆角包覆烟囱前棱，微内收 6mm 避免 8 边掠射切割产生贯穿式白色虚线闪点
    const frontBead = new THREE.Mesh(chimFrontBeadGeo, chimneyPlasterMat);
    frontBead.position.set(7.4 + sideSign * 1.244, 5.0, -2.866);
    group.add(fillet, coveSeal, frontBead);
  });
  const chimBaseCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.10, 0.84)), chimneyPlasterMat);
  chimBaseCollar.position.set(7.4, 2.465, -3.22);
  const chimCrown1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 0.12, 0.88)), chimneyPlasterMat);
  chimCrown1.position.set(7.4, 6.26, -3.21);
  const chimCrown2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.78, 0.08, 0.94)), chimneyPlasterMat);
  chimCrown2.position.set(7.4, 6.38, -3.19);
  const chimGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.024, 0.82)), brassMat);
  chimGoldLine.position.set(7.4, 6.18, -3.22);
  // 烟囱正面经典石膏凹框饰线（优雅衬托三姐妹油画）
  const chimPanelFrameT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.042, 0.035)), chimneyPlasterMat);
  chimPanelFrameT.position.set(7.4, 4.34, -2.855);
  const chimPanelFrameB = chimPanelFrameT.clone();
  chimPanelFrameB.position.y = 2.66;
  const chimPanelFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 1.72, 0.035)), chimneyPlasterMat);
  chimPanelFrameL.position.set(6.35, 3.50, -2.855);
  const chimPanelFrameR = chimPanelFrameL.clone();
  chimPanelFrameR.position.x = 8.45;
  group.add(chimBaseCollar, chimCrown1, chimCrown2, chimGoldLine, chimPanelFrameT, chimPanelFrameB, chimPanelFrameL, chimPanelFrameR);

  // 精雕锻铁火花护网（收窄主框至 1.42m 稳落炉口内侧不跨白柱 + 补全底框与贴地卷脚稳坐大理石上台面 y = 0.132 + 顶底香槟金压条 + 极淡细菱格铁丝网 alphaMap！）
  const fireGuardMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.44, metalness: 0.82 }));
  const fireGuardGroup = new THREE.Group();
  fireGuardGroup.position.set(7.4, 0.132, -2.38);
  const guardW = 1.42;
  const guardBotY = 0.045;
  const guardTopY = 0.680;
  const guardSpanH = guardTopY - guardBotY;
  const guardMidY = (guardBotY + guardTopY) * 0.5;

  // 完整四边锻铁框（顶横框 + 底横框 + 左右主立柱）
  const guardTopBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(guardW, 0.030, 0.028)), fireGuardMat);
  guardTopBar.position.set(0, guardTopY, 0);
  const guardBotBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(guardW, 0.030, 0.028)), fireGuardMat);
  guardBotBar.position.set(0, guardBotY, 0);
  const guardSideGeo = tracker.geo(new THREE.BoxGeometry(0.030, guardSpanH + 0.030, 0.028));
  const guardFinialBallGeo = tracker.geo(new THREE.SphereGeometry(0.022, 12, 10));
  const guardFinialNeckGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.018, 0.020, 10));
  [-1, 1].forEach((side) => {
    const sx = side * (guardW * 0.5 - 0.015);
    const stile = new THREE.Mesh(guardSideGeo, fireGuardMat);
    stile.position.set(sx, guardMidY, 0);
    const fNeck = new THREE.Mesh(guardFinialNeckGeo, brassMat);
    fNeck.position.set(sx, guardTopY + 0.022, 0);
    const fBall = new THREE.Mesh(guardFinialBallGeo, brassMat);
    fBall.position.set(sx, guardTopY + 0.044, 0);
    fireGuardGroup.add(stile, fNeck, fBall);
  });

  // 顶底纤细香槟金压条 + 顶中拱形提手 + 框心精巧菱花扣
  const guardGoldTrimGeo = tracker.geo(new THREE.BoxGeometry(guardW - 0.05, 0.011, 0.032));
  const guardGoldTop = new THREE.Mesh(guardGoldTrimGeo, brassMat);
  guardGoldTop.position.set(0, guardTopY - 0.022, 0);
  const guardGoldBot = new THREE.Mesh(guardGoldTrimGeo, brassMat);
  guardGoldBot.position.set(0, guardBotY + 0.022, 0);
  const guardHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.0085, 8, 18, Math.PI)), brassMat);
  guardHandle.position.set(0, guardTopY + 0.014, 0);
  const guardCenterMedallion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.012, 8)), brassMat);
  guardCenterMedallion.rotation.x = Math.PI * 0.5;
  guardCenterMedallion.scale.set(0.86, 1.0, 1.24);
  guardCenterMedallion.position.set(0, guardMidY, 0.002);
  fireGuardGroup.add(guardTopBar, guardBotBar, guardGoldTop, guardGoldBot, guardHandle, guardCenterMedallion);

  // 双侧贴地锻铁 S-Scroll 卷脚（前后对称稳坐大理石台面 y_local = 0）+ 左右框脚卷草护角
  [-1, 1].forEach((side) => {
    const fx = side * (guardW * 0.5 - 0.06);
    [-1, 1].forEach((dirZ) => {
      const footCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx, guardBotY + 0.004, 0.0),
        new THREE.Vector3(fx, 0.034, dirZ * 0.052),
        new THREE.Vector3(fx, 0.010, dirZ * 0.095),
        new THREE.Vector3(fx, 0.020, dirZ * 0.122),
        new THREE.Vector3(fx, 0.036, dirZ * 0.106),
      ]);
      fireGuardGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 14, 0.0095, 7, false)), fireGuardMat));
    });
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (guardW * 0.5 - 0.028), guardBotY + 0.035, 0.0),
      new THREE.Vector3(side * (guardW * 0.5 - 0.115), guardBotY + 0.068, 0.0),
      new THREE.Vector3(side * (guardW * 0.5 - 0.135), guardBotY + 0.135, 0.0),
      new THREE.Vector3(side * (guardW * 0.5 - 0.075), guardBotY + 0.160, 0.0),
    ]);
    fireGuardGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.0075, 6, false)), fireGuardMat));
  });

  // 5 根纤细内框锻铁分隔筋（半径仅 0.0075，结构精致通透不遮火光）
  const innerBarGeo = tracker.geo(new THREE.CylinderGeometry(0.0075, 0.0075, guardSpanH - 0.03, 8));
  [-0.46, -0.23, 0, 0.23, 0.46].forEach((bx) => {
    const bar = new THREE.Mesh(innerBarGeo, fireGuardMat);
    bar.position.set(bx, guardMidY, 0);
    fireGuardGroup.add(bar);
  });

  // 极淡半透明细菱格铁丝网 alphaMap（安全离屏 Canvas，透火清晰且一眼可读锻铁丝网质感）
  function createSparkScreenAlphaTex() {
    const c = makeSafeCanvas(64, 64);
    if (!c) return null;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    g2d.fillStyle = '#000000';
    g2d.fillRect(0, 0, 64, 64);
    g2d.strokeStyle = '#d8d8d8';
    g2d.lineWidth = 2.4;
    for (let k = -64; k <= 128; k += 16) {
      g2d.beginPath();
      g2d.moveTo(k, 0);
      g2d.lineTo(k + 64, 64);
      g2d.stroke();
      g2d.beginPath();
      g2d.moveTo(k, 64);
      g2d.lineTo(k + 64, 0);
      g2d.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 4.2);
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const sparkScreenAlpha = createSparkScreenAlphaTex();
  const sparkScreenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262b34,
    ...(sparkScreenAlpha ? { alphaMap: sparkScreenAlpha } : {}),
    transparent: true,
    opacity: sparkScreenAlpha ? 0.44 : 0.14,
    roughness: 0.48,
    metalness: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const sparkScreenMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(guardW - 0.06, guardSpanH - 0.04)), sparkScreenMat);
  sparkScreenMesh.position.set(0, guardMidY, 0.001);
  fireGuardGroup.add(sparkScreenMesh);
  group.add(chimneyBreast, fireGuardGroup);

  // 辅助构建真 3D 多阶梯巴洛克描金立体画框（优雅卷草顶饰彻底取代皮包提手金圆环，法线强度 <= 0.14 + 柔和暖光补亮！）
  function buildSculptedPaintingFrame({ w, h, tex, withCrest = true, warmLift = 0.16 }) {
    const fg = new THREE.Group();
    const border = 0.088;
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, 0.045)), darkOakMat);
    const barT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + border * 2, border, 0.088)), brassMat);
    barT.position.set(0, h * 0.5 + border * 0.5, 0.035);
    const barB = barT.clone();
    barB.position.y = -(h * 0.5 + border * 0.5);
    const barL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(border, h, 0.088)), brassMat);
    barL.position.set(-(w * 0.5 + border * 0.5), 0, 0.035);
    const barR = barL.clone();
    barR.position.x = w * 0.5 + border * 0.5;
    // 内凹金边细衬框
    const inT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.02, 0.028, 0.062)), warmOakMat);
    inT.position.set(0, h * 0.5 - 0.01, 0.025);
    const inB = inT.clone();
    inB.position.y = -(h * 0.5 - 0.01);
    const inL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, h, 0.062)), warmOakMat);
    inL.position.set(-(w * 0.5 - 0.01), 0, 0.025);
    const inR = inL.clone();
    inR.position.x = w * 0.5 - 0.01;
    // 优雅斜接鎏金角花线脚（移除原突兀暗沉八面体铆钉 cBossGeo，改用贴框 L 形细金角花与圆润小珠）
    const cornerArmHGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.022, 0.016));
    const cornerArmVGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.11, 0.016));
    const cornerBeadGeo = tracker.geo(new THREE.SphereGeometry(0.016, 10, 8));
    const brightFrameGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xebd082,
      roughness: 0.24,
      metalness: 0.86,
    }));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      const cx = sx * (w * 0.5 + border * 0.52);
      const cy = sy * (h * 0.5 + border * 0.52);
      const armH = new THREE.Mesh(cornerArmHGeo, brightFrameGoldMat);
      armH.position.set(cx - sx * 0.038, cy, 0.082);
      const armV = new THREE.Mesh(cornerArmVGeo, brightFrameGoldMat);
      armV.position.set(cx, cy - sy * 0.038, 0.082);
      const bead = new THREE.Mesh(cornerBeadGeo, brightFrameGoldMat);
      bead.scale.set(1.0, 1.0, 0.55);
      bead.position.set(cx, cy, 0.085);
      fg.add(armH, armV, bead);
    });
    if (withCrest) {
      // 优雅巴洛克双侧卷草顶饰（对称 S 形金藤卷涡 + 雕花中央扇贝纹章，绝无手提包圆环！）
      const topY = h * 0.5 + border;
      [-1, 1].forEach((side) => {
        const scrollCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.03, topY + 0.09, 0.055),
          new THREE.Vector3(side * 0.15, topY + 0.13, 0.060),
          new THREE.Vector3(side * 0.30, topY + 0.06, 0.055),
          new THREE.Vector3(side * 0.44, topY + 0.015, 0.048),
        ]);
        fg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.018, 7, false)), brassMat));
        const innerCurl = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.18, topY + 0.05, 0.058),
          new THREE.Vector3(side * 0.24, topY + 0.10, 0.060),
          new THREE.Vector3(side * 0.28, topY + 0.03, 0.056),
        ]);
        fg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerCurl, 10, 0.012, 6, false)), brassMat));
      });
      const cartouche = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.055, 0.034, 14)), brassMat);
      cartouche.rotation.x = Math.PI * 0.5;
      cartouche.scale.set(1.15, 1.0, 1.32);
      cartouche.position.set(0, topY + 0.085, 0.058);
      const jewel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        emissive: 0x2563eb,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.2,
      })));
      jewel.scale.set(1.0, 1.25, 0.55);
      jewel.position.set(0, topY + 0.085, 0.080);
      fg.add(cartouche, jewel);
    }
    const art = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(w - 0.04, h - 0.04)),
      tracker.mat(new THREE.MeshStandardMaterial({
        ...(tex ? { map: tex } : {}),
        ...(tex?.userData?.normalMap ? { normalMap: tex.userData.normalMap, normalScale: new THREE.Vector2(0.12, 0.12) } : {}),
        ...(tex && warmLift > 0 ? { emissive: new THREE.Color(0xffe4bc), emissiveMap: tex, emissiveIntensity: warmLift } : {}),
        color: 0xffffff,
        roughness: 0.52,
        metalness: 0.03,
      }))
    );
    art.position.z = 0.032;
    fg.add(back, barT, barB, barL, barR, inT, inB, inL, inR, art);
    if (warmLift > 0 && worldTex && typeof worldTex.glowDisc === 'function') {
      const portraitWash = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(w * 0.92, h * 0.80)),
        tracker.mat(new THREE.MeshBasicMaterial({
          map: worldTex.glowDisc(),
          color: 0xffe0a6,
          transparent: true,
          opacity: 0.12,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }))
      );
      portraitWash.position.set(0, h * 0.06, 0.045);
      fg.add(portraitWash);
    }
    return fg;
  }

  // 壁炉架陈设：维斯特利亚三姐妹温情合影（mantelY = 2.415 精准贴合大理石壁炉顶面，画框保持 3.21m 原有优雅高度！）
  const mantelY = 2.415;
  const frameGroup = buildSculptedPaintingFrame({ w: 1.56, h: 1.04, tex: sistersPortraitTex, withCrest: true, warmLift: 0.20 });
  frameGroup.position.set(7.4, mantelY + 0.795, -2.84);
  group.add(frameGroup);

  // 附加两幅 3D 雕花画框（同步严格 3:2 横版比例匹配 768×512 画布）
  const starChartFrame = buildSculptedPaintingFrame({ w: 1.14, h: 0.76, tex: starChartTex, withCrest: false, warmLift: 0.14 });
  starChartFrame.position.set(-8.25, 3.92, backZ + 0.20);
  const manorStudyFrame = buildSculptedPaintingFrame({ w: 1.14, h: 0.76, tex: manorStudyTex, withCrest: false, warmLift: 0.14 });
  manorStudyFrame.position.set(13.06, 3.05, -0.25);
  manorStudyFrame.rotation.y = -Math.PI * 0.5;
  group.add(starChartFrame, manorStudyFrame);

  // 壁炉架两侧 3 支黄铜烛台扎实落座 mantelY = 2.415 零悬缝（彻底避开 3:2 三姐妹画框右缘 x = 8.268）
  const candleFlames = [];
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf80 }));
  [[6.24, 0.30], [6.46, 0.21], [8.72, 0.26]].forEach(([cx, ch], idx) => {
    const holder = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, 0.08, 12)), brassMat);
    holder.position.set(cx, mantelY + 0.04, -2.74);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, ch, 10)), waxMat);
    wax.position.set(cx, mantelY + 0.08 + ch * 0.5, -2.74);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.034, 0.11, 6)), flameMat);
    fl.position.set(cx, mantelY + 0.14 + ch, -2.74);
    group.add(holder, wax, fl);
    candleFlames.push({ mesh: fl, phase: idx * 2.1 });
  });

  // 壁炉架右侧陈设组（x = 8.46, y = 2.415，彻底远离油画右金框 8.268）：雪瓷蓝金带盖香薰瓶 + 精致小黄铜烛台
  const mantelAromaGroup = new THREE.Group();
  mantelAromaGroup.position.set(8.46, mantelY, -2.70);
  const royalPorcelainGlazeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1b45a8,
    roughness: 0.16,
    metalness: 0.06,
    clearcoat: 0.92,
    clearcoatRoughness: 0.10,
  }));
  // 1) 雪瓷蓝金带盖香薰瓶（黄铜托座 + 20段雪瓷瓶身 + 皇家蓝釉彩腰带与双道描金环 + 拱顶瓷盖与金顶珠）
  const aromaFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.060, 0.022, 18)), brassMat);
  aromaFoot.position.y = 0.011;
  const aromaBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.048, 0.020),
    new THREE.Vector2(0.066, 0.062),
    new THREE.Vector2(0.070, 0.105),
    new THREE.Vector2(0.064, 0.148),
    new THREE.Vector2(0.038, 0.178),
    new THREE.Vector2(0.044, 0.190),
  ], 20));
  const aromaBody = new THREE.Mesh(aromaBodyGeo, porcelainMat);
  const aromaBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0705, 0.0705, 0.040, 20, 1, true)), royalPorcelainGlazeMat);
  aromaBlueBand.position.y = 0.105;
  const aromaGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.0705, 0.0042, 8, 24));
  [0.085, 0.125].forEach((ry) => {
    const gr = new THREE.Mesh(aromaGoldRingGeo, brassMat);
    gr.rotation.x = Math.PI * 0.5;
    gr.position.y = ry;
    mantelAromaGroup.add(gr);
  });
  const aromaCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.043, 0.0055, 8, 20)), brassMat);
  aromaCollar.rotation.x = Math.PI * 0.5;
  aromaCollar.position.y = 0.190;
  const aromaLidGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.046, 0.190),
    new THREE.Vector2(0.042, 0.208),
    new THREE.Vector2(0.028, 0.226),
    new THREE.Vector2(0.010, 0.236),
    new THREE.Vector2(0.002, 0.238),
  ], 18));
  const aromaLid = new THREE.Mesh(aromaLidGeo, porcelainMat);
  const aromaFinial = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.014, 0.236),
    new THREE.Vector2(0.016, 0.248),
    new THREE.Vector2(0.008, 0.264),
    new THREE.Vector2(0.002, 0.272),
  ], 12)), brassMat);
  mantelAromaGroup.add(aromaFoot, aromaBody, aromaBlueBand, aromaCollar, aromaLid, aromaFinial);

  // 2) 伴生矮身精致小黄铜烛台（位于香薰瓶前右方，与左侧双烛台优雅呼应）
  const miniHolderGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.050, 0.012),
    new THREE.Vector2(0.022, 0.024),
    new THREE.Vector2(0.016, 0.044),
    new THREE.Vector2(0.036, 0.054),
    new THREE.Vector2(0.032, 0.060),
  ], 16));
  const miniHolder = new THREE.Mesh(miniHolderGeo, brassMat);
  miniHolder.position.set(0.13, 0.0, 0.12);
  const miniWax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.095, 10)), waxMat);
  miniWax.position.set(0.13, 0.060 + 0.0475, 0.12);
  const miniFl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.085, 6)), flameMat);
  miniFl.position.set(0.13, 0.155 + 0.0425, 0.12);
  mantelAromaGroup.add(miniHolder, miniWax, miniFl);
  candleFlames.push({ mesh: miniFl, phase: 6.4 });
  group.add(mantelAromaGroup);

  // 壁炉旁真 3D 实体分层雕花橡木大书架（x = 10.43, z = -3.15，外移 +0.08m 且微收宽至 2.30m，与壁炉顶板留出清晰墙面呼吸缝！）
  const bookshelf = new THREE.Group();
  bookshelf.name = 'dorm_right_bookshelf';
  bookshelf.position.set(10.43, 0, -3.15);
  const bsW = 2.30, bsH = 4.55, bsD = 0.68;
  // 实木背板、厚实左右侧板、前缘凹槽雕花壁柱、底柜双抽屉与阶梯冠檐
  const bsBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bsW - 0.14, bsH - 0.2, 0.08)), darkOakMat);
  bsBack.position.set(0, bsH * 0.5, -bsD * 0.5 + 0.05);
  const bsSideGeo = tracker.geo(new THREE.BoxGeometry(0.11, bsH - 0.18, bsD));
  const bsSideL = new THREE.Mesh(bsSideGeo, darkOakMat);
  bsSideL.position.set(-bsW * 0.5 + 0.055, bsH * 0.5, 0);
  const bsSideR = bsSideL.clone();
  bsSideR.position.x = bsW * 0.5 - 0.055;
  const bsPilGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.054, bsH - 0.24, 8));
  [-bsW * 0.5 + 0.05, bsW * 0.5 - 0.05].forEach((px) => {
    const bp = new THREE.Mesh(bsPilGeo, warmOakMat);
    bp.position.set(px, bsH * 0.5, bsD * 0.5);
    bookshelf.add(bp);
  });
  const bsCabinet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bsW - 0.12, 0.72, bsD - 0.04)), darkOakMat);
  bsCabinet.position.set(0, 0.36, 0.01);
  // 底柜双雕花抽屉面与拉手
  [-0.52, 0.52].forEach((dx) => {
    const dr = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.48, 0.05)), warmOakMat);
    dr.position.set(dx, 0.38, bsD * 0.5 + 0.01);
    const kp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.04, 0.01, 6, 12)), brassMat);
    kp.position.set(dx, 0.40, bsD * 0.5 + 0.05);
    bookshelf.add(dr, kp);
  });
  const bsCrown1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bsW + 0.16, 0.14, bsD + 0.12)), darkOakMat);
  bsCrown1.position.set(0, bsH - 0.07, 0.04);
  const bsCrown2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bsW + 0.26, 0.10, bsD + 0.20)), warmOakMat);
  bsCrown2.position.set(0, bsH + 0.04, 0.06);
  const bsGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bsW + 0.12, 0.04, 0.04)), brassMat);
  bsGoldLine.position.set(0, bsH - 0.17, bsD * 0.5 + 0.05);
  bookshelf.add(bsBack, bsSideL, bsSideR, bsCabinet, bsCrown1, bsCrown2, bsGoldLine);

  // 5 层实体橡木隔板 + 实体 3D 精装魔导书阵（InstancedMesh 零性能压力 + 多色烫金书脊 + 斜倚书与平叠书）
  const shelfYs = [0.76, 1.46, 2.16, 2.86, 3.56, 4.24];
  const shelfBoardGeo = tracker.geo(new THREE.BoxGeometry(bsW - 0.16, 0.065, bsD - 0.08));
  shelfYs.forEach((sy) => {
    const sb = new THREE.Mesh(shelfBoardGeo, warmOakMat);
    sb.position.set(0, sy, 0.02);
    sb.receiveShadow = true;
    bookshelf.add(sb);
  });

  const bookPalette = [0x1c2f5c, 0x2a4072, 0x5c2428, 0x6b4628, 0x253e34, 0x3b2c52, 0x4b5563, 0xb8a37e, 0x1f4258];
  const bookTransforms = [];
  const bookCols = [];
  let bSeed = 31209;
  const bRand = () => {
    bSeed = (bSeed * 1664525 + 1013904223) >>> 0;
    return bSeed / 4294967296;
  };
  for (let row = 0; row < 5; row++) {
    const baseY = shelfYs[row] + 0.034;
    let cursorX = -bsW * 0.5 + 0.16;
    const endX = bsW * 0.5 - 0.16;
    while (cursorX < endX - 0.09) {
      // 第三层中段留空摆放黄铜迷你浑天仪与发光冰晶药剂瓶
      if (row === 2 && cursorX > -0.26 && cursorX < 0.36) {
        cursorX = 0.38;
        continue;
      }
      const bw = 0.058 + bRand() * 0.048;
      const bh = 0.34 + bRand() * 0.21;
      const bd = 0.26 + bRand() * 0.12;
      const lean = bRand() > 0.87 && cursorX < endX - 0.24 ? (bRand() > 0.5 ? 0.18 : -0.18) : 0;
      const cx = cursorX + bw * 0.5 + (lean !== 0 ? 0.05 : 0);
      bookTransforms.push({ x: cx, y: baseY + bh * 0.5, z: -0.02 + (bRand() - 0.5) * 0.09, bw, bh, bd, lean });
      bookCols.push(bookPalette[Math.floor(bRand() * bookPalette.length)]);
      cursorX += bw + (lean !== 0 ? 0.09 : 0.008);
    }
  }
  const bookUnitGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
  const bookInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...buildPbrChannels('tapestry', 1, 1, { normalScale: 0.25 }),
    roughness: 0.58,
    metalness: 0.08,
  }));
  const bookInst = new THREE.InstancedMesh(bookUnitGeo, bookInstMat, bookTransforms.length);
  const bDummy = new THREE.Object3D();
  const bCol = new THREE.Color();
  for (let i = 0; i < bookTransforms.length; i++) {
    const bt = bookTransforms[i];
    bDummy.position.set(bt.x, bt.y, bt.z);
    bDummy.rotation.set(0, 0, bt.lean);
    bDummy.scale.set(bt.bw, bt.bh, bt.bd);
    bDummy.updateMatrix();
    bookInst.setMatrixAt(i, bDummy.matrix);
    bCol.setHex(bookCols[i]);
    bookInst.setColorAt(i, bCol);
  }
  bookInst.instanceMatrix.needsUpdate = true;
  if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
  bookshelf.add(bookInst);

  // 第三层书架陈设：迷你黄铜浑天仪 + 发光冰蓝星尘药剂瓶
  const miniArmillary = new THREE.Group();
  miniArmillary.position.set(0.05, shelfYs[2] + 0.04, 0.05);
  const armBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.09, 0.06, 10)), brassMat);
  armBase.position.y = 0.03;
  const armR1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.012, 6, 20)), brassMat);
  armR1.position.y = 0.24;
  const armR2 = armR1.clone();
  armR2.rotation.y = Math.PI * 0.45;
  armR2.rotation.x = 0.4;
  const armCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.15,
  })));
  armCore.position.y = 0.24;
  miniArmillary.add(armBase, armR1, armR2, armCore);
  bookshelf.add(miniArmillary);

  // 书架上沿水平黄铜挂梯滑轨（y = 3.68, z = 0.43，两端托座锚入书架侧板 z = 0.34）
  const bsLadderRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, bsW - 0.16, 10)), brassMat);
  bsLadderRail.rotation.z = Math.PI * 0.5;
  bsLadderRail.position.set(0, 3.68, 0.43);
  const bsRailBrkGeo = tracker.geo(new THREE.BoxGeometry(0.04, 0.05, 0.11));
  [-bsW * 0.42, 0, bsW * 0.42].forEach((rx) => {
    const brk = new THREE.Mesh(bsRailBrkGeo, brassMat);
    brk.position.set(rx, 3.68, 0.38);
    bookshelf.add(brk);
  });
  bookshelf.add(bsLadderRail);

  // 书架右侧靠斜的古典橡木小书梯（沿法线外移 +0.52m 至 z = 0.96，全段含顶钩位于书架前缘 0.34 之外零穿架，顶钩精准锁靠黄铜滑轨！）
  const ladderGrp = new THREE.Group();
  ladderGrp.position.set(0.84, 0, 0.96);
  ladderGrp.rotation.x = -0.14;
  const ladderRailGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 3.68, 8));
  const ladL = new THREE.Mesh(ladderRailGeo, warmOakMat);
  ladL.position.set(-0.20, 1.84, 0);
  const ladR = new THREE.Mesh(ladderRailGeo, warmOakMat);
  ladR.position.set(0.20, 1.84, 0);
  ladderGrp.add(ladL, ladR);
  const rungGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.032, 0.065));
  for (let s = 0; s < 8; s++) {
    const rung = new THREE.Mesh(rungGeo, warmOakMat);
    rung.position.set(0, 0.42 + s * 0.42, 0);
    rung.rotation.x = 0.14;
    ladderGrp.add(rung);
  }
  // 梯顶双联黄铜弯钩与梯脚黄铜防滑套（顶钩精准挂扣书架横轨 y=3.68, z=0.43 且绝不碰触书架前缘 0.34）
  const dormHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.52, 0.0),
    new THREE.Vector3(0, 3.69, 0.0),
    new THREE.Vector3(0, 3.74, -0.028),
    new THREE.Vector3(0, 3.66, -0.056),
  ]);
  const dormHookGeo = tracker.geo(new THREE.TubeGeometry(dormHookCurve, 12, 0.016, 8, false));
  const dormFootGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.09, 8));
  [-0.20, 0.20].forEach((hx) => {
    const hook = new THREE.Mesh(dormHookGeo, brassMat);
    hook.position.x = hx;
    const foot = new THREE.Mesh(dormFootGeo, brassMat);
    foot.position.set(hx, 0.045, 0);
    ladderGrp.add(hook, foot);
  });
  bookshelf.add(ladderGrp);
  group.add(bookshelf);

  // 精雕车旋胡桃木衣帽架（x = 5.26, z = -2.86）：三叉曲木足撤离壁炉大理石地台 30cm + 伞环滴盘 + S形黄铜弯钩 + 32段自然垂褶学院斗篷 + 贝雷帽
  const coatRack = new THREE.Group();
  coatRack.position.set(5.26, 0, -2.86);
  // 18 段维多利亚车旋胡桃木主立柱 + 顶部车花球饰
  const rackPoleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.08),
    new THREE.Vector2(0.075, 0.12),
    new THREE.Vector2(0.062, 0.24),
    new THREE.Vector2(0.044, 0.42),
    new THREE.Vector2(0.056, 0.56),
    new THREE.Vector2(0.036, 0.72),
    new THREE.Vector2(0.034, 1.56),
    new THREE.Vector2(0.052, 1.68),
    new THREE.Vector2(0.032, 1.82),
    new THREE.Vector2(0.048, 1.98),
    new THREE.Vector2(0.028, 2.12),
    new THREE.Vector2(0.046, 2.20),
    new THREE.Vector2(0.012, 2.29),
    new THREE.Vector2(0.002, 2.32),
  ], 18));
  const rackPole = new THREE.Mesh(rackPoleGeo, darkOakMat);
  rackPole.castShadow = true;
  coatRack.add(rackPole);

  // 三叉优雅曲木爪足 + 黄铜足尖 + 中段伞架木环与黄铜滴水盘
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 3;
    const ca = Math.cos(a), sa = Math.sin(a);
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.05, 0.34, sa * 0.05),
      new THREE.Vector3(ca * 0.18, 0.24, sa * 0.18),
      new THREE.Vector3(ca * 0.30, 0.08, sa * 0.30),
      new THREE.Vector3(ca * 0.36, 0.025, sa * 0.36),
    ]);
    coatRack.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 12, 0.026, 8, false)), darkOakMat));
    const footBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.030, 10, 8)), brassMat);
    footBall.position.set(ca * 0.36, 0.028, sa * 0.36);
    coatRack.add(footBall);
  }
  const umbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.015, 8, 24)), warmOakMat);
  umbRing.rotation.x = Math.PI * 0.5;
  umbRing.position.y = 0.62;
  const dripTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.15, 0.032, 18)), brassMat);
  dripTray.position.y = 0.12;
  coatRack.add(umbRing, dripTray);

  // 双层 6 支 S 形雕花黄铜衣钩（对称分布，自然承托披风、围巾与挂饰）
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.22;
    const tierY = i % 2 === 0 ? 1.98 : 1.84;
    const ca = Math.cos(a), sa = Math.sin(a);
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.036, tierY, sa * 0.036),
      new THREE.Vector3(ca * 0.14, tierY + 0.06, sa * 0.14),
      new THREE.Vector3(ca * 0.21, tierY + 0.14, sa * 0.21),
    ]);
    coatRack.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hookCurve, 10, 0.010, 7, false)), brassMat));
    const tip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), brassMat);
    tip.position.set(ca * 0.21, tierY + 0.145, sa * 0.21);
    coatRack.add(tip);
  }

  // 高细分（32×24）自然垂坠褶皱圣阿斯拉学院披风（悬垂于右侧单钩，自然肩部聚拢 + 瀑布褶皱 + 金边下摆 + 领口双搭扣！）
  const cloakWSegs = 32;
  const cloakHSegs = 24;
  const cloakH = 1.24;
  const cloakGeo = new THREE.PlaneGeometry(1.0, cloakH, cloakWSegs, cloakHSegs);
  const cp = cloakGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const u = Math.max(0, Math.min(1, cp.getX(i) + 0.5)); // 0..1 across wrap arc
    const downT = Math.max(0, Math.min(1, 0.5 - cp.getY(i) / cloakH)); // 0 hook collar -> 1 bottom hem
    // 半包垂坠弧面（210° 自然下垂包裹，绝非 360° 封闭交通路障桶！）
    const theta = (u - 0.5) * Math.PI * 1.18 - 0.25;
    const baseR = 0.045 + Math.pow(downT, 0.78) * 0.21;
    // 自然垂褶（多频柔和垂直褶皱自领口向下展开）
    const pleat = (Math.sin(u * 6.0 * Math.PI * 2) * 0.034 + Math.cos(u * 11.0 * Math.PI * 2 + 0.5) * 0.012) * Math.pow(downT, 0.85);
    const r = baseR + pleat;
    const cx = Math.cos(theta) * r * 0.92 + downT * 0.04;
    const cz = Math.sin(theta) * r * 0.85 + 0.03;
    const cy = -downT * cloakH + Math.sin(u * 6.0 * Math.PI * 2) * 0.022 * downT;
    cp.setXYZ(i, cx, cy, cz);
  }
  cp.needsUpdate = true;
  cloakGeo.computeVertexNormals();
  const cloakTex = createRoyalCurtainTexture(THREE, tracker, 1);
  const cloakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(cloakTex ? { map: cloakTex } : {}),
    ...buildPbrChannels('tapestry', 2, 3, { normalScale: 0.36 }),
    color: cloakTex ? 0xffffff : 0x1b3a8a,
    roughness: 0.88,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const cloakGroup = new THREE.Group();
  cloakGroup.position.set(0.14, 2.02, 0.08);
  const cloakMesh = new THREE.Mesh(tracker.geo(cloakGeo), cloakMat);
  cloakMesh.castShadow = true;
  // 披风领口金链搭扣 + 精致压花小翻领
  const collarL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10)), brassMat);
  collarL.rotation.x = Math.PI * 0.5;
  collarL.position.set(-0.04, -0.09, 0.072);
  const collarR = collarL.clone();
  collarR.position.x = 0.05;
  const claspChain = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, -0.09, 0.078),
    new THREE.Vector3(0.005, -0.125, 0.086),
    new THREE.Vector3(0.05, -0.09, 0.078),
  ]), 10, 0.0055, 6, false)), brassMat);
  cloakGroup.add(cloakMesh, collarL, collarR, claspChain);
  coatRack.add(cloakGroup);

  // 对侧黄铜弯钩自然搭挂一条柔软双垂尾暖奶白羊毛围巾（带针织纹、冰蓝金边织带与自然流苏穗，彻底替换硬塑料圆环！）+ 顶钩蓝金贝雷帽
  function createCreamWoolScarfTexture() {
    const w = 128;
    const h = 256;
    const c = makeSafeCanvas(w, h);
    if (!c) return null;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    g2d.fillStyle = '#ece2cf';
    g2d.fillRect(0, 0, w, h);
    // 柔软纵向罗纹针织肌理
    for (let x = 0; x < w; x += 6) {
      g2d.fillStyle = x % 12 === 0 ? 'rgba(182, 164, 136, 0.20)' : 'rgba(255, 250, 240, 0.24)';
      g2d.fillRect(x, 0, 3, h);
    }
    for (let y = 0; y < h; y += 6) {
      g2d.strokeStyle = 'rgba(165, 148, 124, 0.14)';
      g2d.lineWidth = 1.1;
      g2d.beginPath();
      g2d.moveTo(0, y);
      g2d.lineTo(w, y + 2);
      g2d.stroke();
    }
    // 近垂尾优雅霜蓝与香槟金学院织带条纹
    g2d.fillStyle = '#3b64a8';
    g2d.fillRect(0, h - 46, w, 14);
    g2d.fillStyle = '#d8b462';
    g2d.fillRect(0, h - 52, w, 3.5);
    g2d.fillRect(0, h - 29, w, 3.5);
    g2d.fillStyle = '#8cb4e2';
    g2d.fillRect(0, h - 22, w, 5);
    return finalizeCanvasTex(THREE, tracker, c, { repeat: false });
  }

  const scarfWoolTex = createCreamWoolScarfTexture();
  const scarfMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(scarfWoolTex ? { map: scarfWoolTex } : {}),
    ...buildPbrChannels('tapestry', 2, 4, { normalScale: 0.28 }),
    color: scarfWoolTex ? 0xfaf5eb : 0xeae0ce,
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.DoubleSide,
  }));
  const scarfTasselMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6dac4,
    roughness: 0.95,
    metalness: 0.0,
  }));

  function buildDrapedScarfTail({ pts, topW, botW, twist = 0.22, waveAmp = 0.012 }) {
    const segU = 8;
    const segV = 22;
    const curve = new THREE.CatmullRomCurve3(pts);
    const tailGeo = new THREE.PlaneGeometry(1, 1, segU, segV);
    const pos = tailGeo.attributes.position;
    const uv = tailGeo.attributes.uv;
    const p = new THREE.Vector3();
    const tang = new THREE.Vector3();
    const sideV = new THREE.Vector3();
    const normV = new THREE.Vector3();
    const upRef = new THREE.Vector3(0, 0, 1);

    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5; // 0..1 across scarf width
      const v = 0.5 - pos.getY(i); // 0 at hook -> 1 at bottom hem
      const s = (u - 0.5) * 2.0;   // -1..1
      curve.getPoint(v, p);
      curve.getTangent(v, tang).normalize();
      sideV.crossVectors(upRef, tang);
      if (sideV.lengthSq() < 0.001) sideV.set(1, 0, 0);
      sideV.normalize();
      normV.crossVectors(tang, sideV).normalize();

      // 挂钩处柔顺收拢，顺垂向下渐展为柔软宽围巾带，叠加自然垂褶与轻柔扭转
      const w = topW + (botW - topW) * Math.pow(v, 0.55);
      const ang = twist * v;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const rx = sideV.x * ca + normV.x * sa;
      const ry = sideV.y * ca + normV.y * sa;
      const rz = sideV.z * ca + normV.z * sa;
      const nx = -sideV.x * sa + normV.x * ca;
      const ny = -sideV.y * sa + normV.y * ca;
      const nz = -sideV.z * sa + normV.z * ca;
      const pleat = Math.sin(u * Math.PI * 3.0 + v * 2.4) * waveAmp * (0.25 + 0.75 * v);
      const cup = (1.0 - s * s) * 0.012 * (1.0 - v * 0.4);
      const halfSpan = s * w * 0.5;
      pos.setXYZ(
        i,
        p.x + rx * halfSpan + nx * (pleat + cup),
        p.y + ry * halfSpan + ny * (pleat + cup),
        p.z + rz * halfSpan + nz * (pleat + cup)
      );
      uv.setXY(i, u, 1.0 - v);
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    tailGeo.computeVertexNormals();

    const g = new THREE.Group();
    const tailMesh = new THREE.Mesh(tracker.geo(tailGeo), scarfMat);
    tailMesh.castShadow = true;
    g.add(tailMesh);

    // 底部 8 缕纤细扭绳羊毛流苏穗自然垂落
    const endPt = pts[pts.length - 1];
    curve.getTangent(1.0, tang).normalize();
    sideV.crossVectors(upRef, tang);
    if (sideV.lengthSq() < 0.001) sideV.set(1, 0, 0);
    sideV.normalize();
    normV.crossVectors(tang, sideV).normalize();
    const ca = Math.cos(twist), sa = Math.sin(twist);
    const rx = sideV.x * ca + normV.x * sa;
    const rz = sideV.z * ca + normV.z * sa;
    const tasselGeo = tracker.geo(new THREE.CylinderGeometry(0.0034, 0.0020, 0.078, 5));
    const tasselCount = 8;
    for (let k = 0; k < tasselCount; k++) {
      const f = (k / (tasselCount - 1) - 0.5) * 0.92;
      const ts = new THREE.Mesh(tasselGeo, scarfTasselMat);
      ts.position.set(
        endPt.x + rx * f * botW,
        endPt.y - 0.036,
        endPt.z + rz * f * botW
      );
      ts.rotation.z = f * 0.08 + ((k % 2 === 0 ? 1 : -1) * 0.04);
      g.add(ts);
    }
    return g;
  }

  const rackScarfGroup = new THREE.Group();
  // 搭挂于左侧黄铜弯钩 (i=3, 钩弯 (-0.145, 1.91, -0.032)) 的柔软收拢围巾结鞍 + 前后双垂尾
  const scarfFrontTail = buildDrapedScarfTail({
    pts: [
      new THREE.Vector3(-0.155, 1.925, -0.034),
      new THREE.Vector3(-0.168, 1.84, 0.006),
      new THREE.Vector3(-0.156, 1.66, 0.036),
      new THREE.Vector3(-0.146, 1.46, 0.052),
      new THREE.Vector3(-0.154, 1.24, 0.062),
    ],
    topW: 0.048,
    botW: 0.118,
    twist: 0.28,
    waveAmp: 0.011,
  });
  const scarfBackTail = buildDrapedScarfTail({
    pts: [
      new THREE.Vector3(-0.155, 1.925, -0.034),
      new THREE.Vector3(-0.184, 1.83, -0.056),
      new THREE.Vector3(-0.204, 1.66, -0.072),
      new THREE.Vector3(-0.212, 1.50, -0.078),
      new THREE.Vector3(-0.202, 1.35, -0.072),
    ],
    topW: 0.046,
    botW: 0.112,
    twist: -0.34,
    waveAmp: 0.010,
  });
  // 钩弯处柔皱搭褶（自然衔接两根垂尾，零生硬圆环感）
  const scarfFoldCrown = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 12, 10)), scarfMat);
  scarfFoldCrown.scale.set(1.15, 0.78, 1.35);
  scarfFoldCrown.position.set(-0.158, 1.924, -0.034);
  rackScarfGroup.add(scarfFrontTail, scarfBackTail, scarfFoldCrown);

  // 精致柔和学院贝雷帽（Lathe 软塌帽冠 + 香槟金帽带）
  const beretGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.115, 0.022),
    new THREE.Vector2(0.155, 0.055),
    new THREE.Vector2(0.142, 0.088),
    new THREE.Vector2(0.075, 0.105),
    new THREE.Vector2(0.004, 0.112),
  ], 18));
  const beret = new THREE.Mesh(beretGeo, knitBlanketMat);
  beret.position.set(-0.04, 2.26, 0.04);
  beret.rotation.set(0.16, 0.25, 0.22);
  const beretBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.010, 6, 20)), brassMat);
  beretBand.rotation.x = Math.PI * 0.5;
  beretBand.position.y = 0.015;
  beret.add(beretBand);
  coatRack.add(rackScarfGroup, beret);
  group.add(coatRack);

  // 2.6 四盏巴洛克黄铜弯臂暖琥珀花苞壁灯（雕花背板 + S形弯臂 + 16 褶花苞琥珀纹理罩 + 6 根伞骨铜筋，防夜景过曝烧白！）
  const wallLampHalos = [];
  const wallShadeTex = createPleatedLampshadeTexture(THREE, tracker, { pleats: 16, variant: 'sconce' });
  const wallLampBulbMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...(wallShadeTex ? { map: wallShadeTex, emissiveMap: wallShadeTex } : {}),
    color: 0xeed09a,
    emissive: new THREE.Color(0xe8b25a),
    emissiveIntensity: 0.96,
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.42,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  }));
  const sconceBackGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.100, 0.022),
    new THREE.Vector2(0.076, 0.036),
    new THREE.Vector2(0.038, 0.052),
    new THREE.Vector2(0.002, 0.056),
  ], 16));
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.0, 0.04),
    new THREE.Vector3(0, -0.09, 0.14),
    new THREE.Vector3(0, -0.04, 0.26),
    new THREE.Vector3(0, 0.05, 0.26)
  ), 14, 0.014, 8, false));
  const sconceCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.016, 0.0),
    new THREE.Vector2(0.052, 0.018),
    new THREE.Vector2(0.056, 0.036),
    new THREE.Vector2(0.038, 0.040),
  ], 14));
  // 16 褶花苞形磨砂琥珀琉璃灯罩（底部收拢、中腹饱满带微褶棱纹、顶沿花瓣微外翻）
  const flowerBudProfile = [
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.068, 0.038),
    new THREE.Vector2(0.095, 0.105),
    new THREE.Vector2(0.088, 0.175),
    new THREE.Vector2(0.076, 0.220),
    new THREE.Vector2(0.096, 0.255),
  ];
  const rawFlowerBudGeo = new THREE.LatheGeometry(flowerBudProfile, 32);
  const fbPos = rawFlowerBudGeo.attributes.position;
  for (let i = 0; i < fbPos.count; i++) {
    const bx = fbPos.getX(i);
    const by = fbPos.getY(i);
    const bz = fbPos.getZ(i);
    const br = Math.hypot(bx, bz);
    if (br > 0.035) {
      const ang = Math.atan2(bz, bx);
      const hEnv = Math.sin(Math.max(0, Math.min(1, by / 0.255)) * Math.PI);
      const flute = Math.cos(ang * 16) * 0.0032 * (0.35 + 0.65 * hEnv);
      const scaleR = (br + flute) / br;
      fbPos.setX(i, bx * scaleR);
      fbPos.setZ(i, bz * scaleR);
    }
  }
  fbPos.needsUpdate = true;
  rawFlowerBudGeo.computeVertexNormals();
  const flowerBudShadeGeo = tracker.geo(rawFlowerBudGeo);
  const sconceRibCurve = new THREE.CatmullRomCurve3(
    flowerBudProfile.map((pt) => new THREE.Vector3(pt.x + 0.0035, pt.y, 0))
  );
  const sconceRibGeo = tracker.geo(new THREE.TubeGeometry(sconceRibCurve, 12, 0.0026, 6, false));
  const sconceFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.018, 0.04),
    new THREE.Vector2(0.004, 0.095),
  ], 8));
  const filamentCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf2c270 }));
  const filamentGeo = tracker.geo(new THREE.SphereGeometry(0.016, 10, 8));

  // 壁灯坐标精准避开外墙承重柱与床头油画金框（第二盏右调至 x = -4.74，距 x = -4.45 木柱左沿净空 0.29m，与床头画框留白 > 0.50m！）
  [[-10.2, 3.35, backZ + 0.18], [-4.74, 3.35, backZ + 0.18], [5.68, 3.35, backZ + 0.18], [11.8, 3.35, backZ + 0.18]].forEach(([lx, ly, lz], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    // 雕花椭圆黄铜背板 + 上下尖饰
    const plate = new THREE.Mesh(sconceBackGeo, brassMat);
    plate.rotation.x = Math.PI * 0.5;
    plate.scale.set(0.82, 1.0, 1.38);
    const topFin = new THREE.Mesh(sconceFinialGeo, brassMat);
    topFin.position.set(0, 0.135, 0.018);
    const botFin = new THREE.Mesh(sconceFinialGeo, brassMat);
    botFin.rotation.z = Math.PI;
    botFin.position.set(0, -0.135, 0.018);
    // 优美 S 形鹅颈弯臂 + 莲托灯杯 + 暖琥珀花苞布褶灯罩 + 6 根细铜伞骨 + 暖杏灯芯
    const arm = new THREE.Mesh(sconceArmGeo, brassMat);
    const cup = new THREE.Mesh(sconceCupGeo, brassMat);
    cup.position.set(0, 0.042, 0.26);
    const budShade = new THREE.Mesh(flowerBudShadeGeo, wallLampBulbMat);
    budShade.name = `wall_sconce_shade_${idx}`;
    budShade.position.set(0, 0.072, 0.26);
    for (let r = 0; r < 6; r++) {
      const sRib = new THREE.Mesh(sconceRibGeo, brassMat);
      sRib.position.set(0, 0.072, 0.26);
      sRib.rotation.y = (r / 6) * Math.PI * 2;
      lg.add(sRib);
    }
    const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.097, 0.0055, 6, 20)), brassMat);
    rimGold.rotation.x = Math.PI * 0.5;
    rimGold.position.set(0, 0.326, 0.26);
    const core = new THREE.Mesh(filamentGeo, filamentCoreMat);
    core.position.set(0, 0.17, 0.26);
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xeab358,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(0, 0.18, 0.26);
    sp.scale.set(0.76, 0.76, 1);
    lg.add(plate, topFin, botFin, arm, cup, budShade, rimGold, core, sp);
    group.add(lg);
    wallLampHalos.push({ mat: spMat, phase: idx * 1.7 });
  });

  // 拱顶中央精致水晶吊灯（补齐下层黄铜水晶承重环、6 支曲线黄铜托筋、外圈垂链金丝与全部 58 颗水晶顶部竖直黄铜挂针/跳环，彻底消灭任何浮空水晶！）
  const chandelierR = 0.95;
  const chandelierCandles = 6;
  const ceilingChandelier = H.createChandelier(tracker, { radius: chandelierR, candles: chandelierCandles, withLight: false });
  ceilingChandelier.group.position.set(0.18, 4.92, 0.25);
  const chandelierCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    emissive: 0xd8f0ff,
    emissiveIntensity: 0.34,
    roughness: 0.02,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.62,
    reflectivity: 1.0,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffffff),
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
  }));
  const chandelierRigBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b264,
    roughness: 0.34,
    metalness: 0.88,
  }));
  const zeroMat4 = new THREE.Matrix4().makeScale(0, 0, 0);
  ceilingChandelier.group.traverse((obj) => {
    if (
      obj &&
      obj.isInstancedMesh &&
      obj.count > 40 &&
      (obj.material === ceilingChandelier.crystalMat || (obj.geometry && obj.geometry.type === 'OctahedronGeometry'))
    ) {
      // 隐藏末号底端超大水晶实例，交由下方 24 段精雕水晶滴坠稳接主轴，彻底消除重叠穿模
      obj.setMatrixAt(obj.count - 1, zeroMat4);
      obj.instanceMatrix.needsUpdate = true;
    }
  });

  // 下层水晶承重黄铜结构：双层纤细下圈黄铜环 + 6 支由主轴灯壶弧撑至 S 形主臂的黄铜托筋 + 6 道外圈垂珠金丝 + 全部 58 颗水晶逐颗竖直挂针/跳环
  const chandelierRigGroup = new THREE.Group();
  chandelierRigGroup.name = 'dorm_chandelier_crystal_rigging';
  const innerHaloR = chandelierR * 0.58;
  const lowerR1 = 0.14 + 0.25 * (chandelierR * 0.65 - 0.14); // 0.2594
  const lowerR2 = 0.14 + 0.50 * (chandelierR * 0.65 - 0.14); // 0.3788
  const lowerR3 = 0.14 + 0.75 * (chandelierR * 0.65 - 0.14); // 0.4981
  const lowerRingY1 = -0.436;
  const lowerRingY2 = -0.440;
  const lowerRingY3 = -0.365;

  // 1. 下层三道同心纤细黄铜承重环（主外下环 r=0.498 + 中下环 r=0.379 + 内领环 r=0.259）
  const lowerOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(lowerR3, 0.015, 10, 44)), chandelierRigBrassMat);
  lowerOuterRing.rotation.x = Math.PI * 0.5;
  lowerOuterRing.position.y = lowerRingY3;
  const lowerMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(lowerR2, 0.011, 8, 36)), chandelierRigBrassMat);
  lowerMidRing.rotation.x = Math.PI * 0.5;
  lowerMidRing.position.y = lowerRingY2;
  const lowerInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(lowerR1, 0.010, 8, 32)), chandelierRigBrassMat);
  lowerInnerRing.rotation.x = Math.PI * 0.5;
  lowerInnerRing.position.y = lowerRingY1;
  chandelierRigGroup.add(lowerOuterRing, lowerMidRing, lowerInnerRing);

  // 2. 6 支优雅弧形黄铜托筋：自中央主轴底壶 (-0.37) 穿过全部三道下环无缝焊合至 6 支主 S 形灯臂 (-0.22)
  for (let i = 0; i < chandelierCandles; i++) {
    const a = (i / chandelierCandles) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.105, -0.372, sa * 0.105),
      new THREE.Vector3(ca * lowerR1, lowerRingY1, sa * lowerR1),
      new THREE.Vector3(ca * lowerR2, lowerRingY2, sa * lowerR2),
      new THREE.Vector3(ca * lowerR3, lowerRingY3, sa * lowerR3),
      new THREE.Vector3(ca * (chandelierR * 0.68), -0.22, sa * (chandelierR * 0.68)),
    ]);
    chandelierRigGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 18, 0.0095, 7, false)), chandelierRigBrassMat));
  }

  // 3. 6 道精准穿串外圈 30 颗水晶垂珠的悬链金丝（起止于相邻烛托下挂环，逐颗托住全部垂珠零浮空）
  const festoonSagMax = Math.min(0.28, chandelierR * 0.22);
  for (let i = 0; i < chandelierCandles; i++) {
    const a0 = (i / chandelierCandles) * Math.PI * 2;
    const a1 = ((i + 1) / chandelierCandles) * Math.PI * 2;
    const wirePts = [];
    for (let s = 0; s <= 6; s++) {
      const f = s / 6;
      const ab = a0 + (a1 - a0) * f;
      const sag = Math.sin(f * Math.PI) * festoonSagMax;
      const cr = (s === 0 || s === 6) ? chandelierR : chandelierR * (0.98 - Math.sin(f * Math.PI) * 0.04);
      const wy = (s === 0 || s === 6) ? -0.028 : (-0.002 - sag);
      wirePts.push(new THREE.Vector3(Math.cos(ab) * cr, wy, Math.sin(ab) * cr));
    }
    const wireCurve = new THREE.CatmullRomCurve3(wirePts);
    chandelierRigGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wireCurve, 16, 0.0058, 6, false)), chandelierRigBrassMat));
  }

  // 4. 逐颗竖直黄铜挂针（Eye-pin）与迷你黄铜跳环（Jump-ring）锁连全部 58 颗水晶顶尖至铜环/灯臂/悬丝
  const pinSpecs = [];
  // 4a. 6 颗烛托垂坠水晶（顶尖 y=-0.051 <- 烛托挂环 y=-0.025）
  for (let i = 0; i < chandelierCandles; i++) {
    const a = (i / chandelierCandles) * Math.PI * 2;
    pinSpecs.push({ x: Math.cos(a) * chandelierR, z: Math.sin(a) * chandelierR, yTop: -0.024, yBot: -0.062, rotY: a });
  }
  // 4b. 4 颗中层光环菱形水晶（顶尖 y=+0.183 <- 内光环 y=+0.240）
  const haloDrops = Math.max(4, Math.min(8, Math.floor(chandelierCandles * 0.6)));
  for (let i = 0; i < haloDrops; i++) {
    const a = ((i + 0.5) / haloDrops) * Math.PI * 2;
    pinSpecs.push({ x: Math.cos(a) * innerHaloR, z: Math.sin(a) * innerHaloR, yTop: 0.240, yBot: 0.172, rotY: a });
  }
  // 4c. 30 颗外圈悬链水晶珠（顶尖 y=-0.001-sag <- 悬链金丝 y=-0.002-sag）
  for (let i = 0; i < chandelierCandles; i++) {
    const a0 = (i / chandelierCandles) * Math.PI * 2;
    const a1 = ((i + 1) / chandelierCandles) * Math.PI * 2;
    for (let b = 1; b <= 5; b++) {
      const f = b / 6;
      const ab = a0 + (a1 - a0) * f;
      const sag = Math.sin(f * Math.PI) * festoonSagMax;
      const cr = chandelierR * (0.98 - Math.sin(f * Math.PI) * 0.04);
      const yWire = -0.002 - sag;
      pinSpecs.push({ x: Math.cos(ab) * cr, z: Math.sin(ab) * cr, yTop: yWire + 0.004, yBot: yWire - 0.024, rotY: ab });
    }
  }
  // 4d. 18 颗下层花篮水晶（6 臂 × 3 圈，逐颗直连对应下层黄铜环与曲线托筋）
  const lowerTierRs = [lowerR1, lowerR2, lowerR3];
  const lowerTierTopYs = [lowerRingY1, lowerRingY2, lowerRingY3];
  const lowerCrystalYs = [-0.504, -0.510, -0.434];
  for (let i = 0; i < chandelierCandles; i++) {
    const a = (i / chandelierCandles) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    for (let k = 0; k < 3; k++) {
      const topApexY = lowerCrystalYs[k] + 0.079 * 0.72;
      pinSpecs.push({
        x: ca * lowerTierRs[k],
        z: sa * lowerTierRs[k],
        yTop: lowerTierTopYs[k] + 0.005,
        yBot: topApexY - 0.012,
        rotY: a,
      });
    }
  }

  const eyePinGeo = tracker.geo(new THREE.CylinderGeometry(0.0042, 0.0042, 1.0, 6));
  const jumpRingGeo = tracker.geo(new THREE.TorusGeometry(0.0115, 0.0032, 6, 12));
  const eyePinInst = new THREE.InstancedMesh(eyePinGeo, chandelierRigBrassMat, pinSpecs.length);
  const jumpRingInst = new THREE.InstancedMesh(jumpRingGeo, chandelierRigBrassMat, pinSpecs.length);
  const rigDummy = new THREE.Object3D();
  for (let i = 0; i < pinSpecs.length; i++) {
    const ps = pinSpecs[i];
    const len = Math.max(0.016, ps.yTop - ps.yBot);
    rigDummy.position.set(ps.x, (ps.yTop + ps.yBot) * 0.5, ps.z);
    rigDummy.rotation.set(0, ps.rotY, 0);
    rigDummy.scale.set(1, len, 1);
    rigDummy.updateMatrix();
    eyePinInst.setMatrixAt(i, rigDummy.matrix);

    rigDummy.position.set(ps.x, ps.yBot + 0.010, ps.z);
    rigDummy.rotation.set(0, ps.rotY + Math.PI * 0.5, 0);
    rigDummy.scale.set(1, 1, 1);
    rigDummy.updateMatrix();
    jumpRingInst.setMatrixAt(i, rigDummy.matrix);
  }
  eyePinInst.instanceMatrix.needsUpdate = true;
  jumpRingInst.instanceMatrix.needsUpdate = true;
  chandelierRigGroup.add(eyePinInst, jumpRingInst);
  ceilingChandelier.group.add(chandelierRigGroup);

  // 24 段清透高折射水晶滴坠（通透高光反差 + 晶莹折射内核，彻底告别灰塑料感！）
  const dropGroup = new THREE.Group();
  dropGroup.position.set(0, -0.57, 0);
  const dropCrown = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.054, 0.0),
    new THREE.Vector2(0.062, -0.025),
    new THREE.Vector2(0.044, -0.055),
    new THREE.Vector2(0.028, -0.072),
  ], 16)), brassMat);
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.29),
    new THREE.Vector2(0.042, -0.255),
    new THREE.Vector2(0.076, -0.195),
    new THREE.Vector2(0.072, -0.135),
    new THREE.Vector2(0.046, -0.088),
    new THREE.Vector2(0.022, -0.062),
    new THREE.Vector2(0.002, -0.055),
  ], 24));
  const crystalDrop = new THREE.Mesh(teardropGeo, chandelierCrystalMat);
  const dropInnerCore = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.018, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xf6fcff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  dropInnerCore.scale.set(0.85, 1.55, 0.85);
  dropInnerCore.position.y = -0.185;
  dropGroup.add(dropCrown, crystalDrop, dropInnerCore);
  if (worldTex && typeof worldTex.glowDisc === 'function') {
    const dropGlint = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xeaf7ff,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    dropGlint.position.y = -0.19;
    dropGlint.scale.set(0.30, 0.30, 1);
    dropGroup.add(dropGlint);
  }
  ceilingChandelier.group.add(dropGroup);
  group.add(ceilingChandelier.group);

  // 2.7 前景景深角落陈设（z = +3.1 左右，优雅压角而不遮挡人物行走）
  // 左前景：软垫翼背扶手椅（补建 4 根 0.28m 车木椅腿 + 黄铜护脚套 + 深胡桃木座底围框严密接地，彻底消除 28cm 浮空！）
  const fgLeft = new THREE.Group();
  fgLeft.position.set(-9.6, 0, 3.15);
  fgLeft.rotation.y = 2.45;
  const fgChairApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.06, 0.98)), darkOakMat);
  fgChairApron.position.y = 0.27;
  const fgChairLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.028, 0.04),
    new THREE.Vector2(0.026, 0.08),
    new THREE.Vector2(0.044, 0.16),
    new THREE.Vector2(0.036, 0.22),
    new THREE.Vector2(0.048, 0.26),
    new THREE.Vector2(0.046, 0.30),
  ], 12));
  const fgChairFootFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.029, 0.023, 0.045, 10));
  [[-0.46, -0.40], [0.46, -0.40], [-0.46, 0.40], [0.46, 0.40]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(fgChairLegGeo, darkOakMat);
    leg.position.set(lx, 0, lz);
    const ferrule = new THREE.Mesh(fgChairFootFerruleGeo, brassMat);
    ferrule.position.set(lx, 0.0225, lz);
    fgLeft.add(leg, ferrule);
  });
  const chairSeat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.32, 1.05)), royalVelvetMat);
  chairSeat.position.y = 0.44;
  const chairBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 1.15, 0.24)), royalVelvetMat);
  chairBack.position.set(0, 1.02, -0.42);
  const armGeo = tracker.geo(new THREE.BoxGeometry(0.2, 0.44, 0.98));
  [-0.5, 0.5].forEach((ax) => {
    const arm = new THREE.Mesh(armGeo, royalVelvetMat);
    arm.position.set(ax, 0.72, 0.02);
    fgLeft.add(arm);
  });
  fgLeft.add(fgChairApron, chairSeat, chairBack);
  group.add(fgLeft);

  // 编织毛线篮（扶手椅旁）
  const basketGroup = new THREE.Group();
  basketGroup.position.set(-8.35, 0, 3.25);
  const basketMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9b744b, roughness: 0.88 }));
  const basket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.24, 0.36, 12)), basketMat);
  basket.position.y = 0.18;
  const yarn1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 10, 10)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.92 })));
  yarn1.position.set(-0.08, 0.34, 0.04);
  const yarn2 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)), creamFabricMat);
  yarn2.position.set(0.1, 0.36, -0.05);
  basketGroup.add(basket, yarn1, yarn2);
  group.add(basketGroup);

  // 右前景：矮圆边几 + 黄铜小提灯 + 叠放精装书
  const fgRight = new THREE.Group();
  fgRight.position.set(9.55, 0, 3.12);
  const tblTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.56, 0.07, 16)), warmOakMat);
  tblTop.position.y = 0.72;
  const tblStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.12, 0.68, 8)), darkOakMat);
  tblStem.position.y = 0.36;
  const tblFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 10)), darkOakMat);
  tblFoot.position.y = 0.04;
  const miniLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.1, 0.24, 6)), wallLampBulbMat);
  miniLantern.position.set(-0.14, 0.88, -0.06);
  const miniBook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.07, 0.24)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65 })));
  miniBook.position.set(0.16, 0.79, 0.08);
  miniBook.rotation.y = 0.42;
  fgRight.add(tblTop, tblStem, tblFoot, miniLantern, miniBook);
  group.add(fgRight);

  // ==========================================================================
  // 【阶段 3：高质量化】电影级冷暖灯光组、窗帘联动体积光柱与 5 套动态粒子系统
  // ==========================================================================

  // 灯光预算精准控制：壁炉自带 1 盏 + 下方 4 盏 = 总计恰好 5 盏 PointLight！
  // Light #2: 书桌暖琥珀台灯近场柔光（收敛强度与射程，避免把黄铜底座与后墙护墙板冲白）
  const deskLampLight = new THREE.PointLight(0xf0bc68, 1.50, 7.2, 2.0);
  deskLampLight.position.set(-0.88, 1.88, -2.52);
  group.add(deskLampLight);

  // Light #3: 床头梦境魔导沙漏光（平时柔和暖光，星辰入梦态化作靛蓝/紫罗兰星辉）
  const hourglassLight = new THREE.PointLight(0xffd79a, 2.2, 11.5, 1.5);
  hourglassLight.position.set(-5.2, 2.15, -2.15);
  group.add(hourglassLight);

  // Light #4: 飘窗冷蓝冬夜/冬日折射补光（克制星夜照度，绝不过曝飘窗抱枕与窗棂）
  const windowFillLight = new THREE.PointLight(0x7caee8, 1.15, 13.5, 1.55);
  windowFillLight.position.set(2.6, 3.4, -2.5);
  group.add(windowFillLight);

  // Light #5: 寝室拱顶中央柔光吊灯补光
  const roomAmbientLight = new THREE.PointLight(0xffd89c, 2.2, 22.0, 1.4);
  roomAmbientLight.position.set(0.18, 4.75, 0.35);
  group.add(roomAmbientLight);

  // 3.1 飘窗三跨柔薄斜入月光/日光光柱（3 束微光精准落在真飘窗三跨内，同时满足引擎光柱配额避免在无窗实墙误生亮光柱！）
  const windowShaft = H.createVolumetricShaft(tracker, {
    topR: 1.05,
    botR: 2.15,
    height: 10.6,
    color: 0x7cb2f2,
    opacity: 0.052,
    readabilityBoost: 0.68,
  });
  windowShaft.mesh.position.set(2.60, 2.35, -0.65);
  windowShaft.mesh.rotation.set(0.64, 0, -0.04);
  const windowShaftL = H.createVolumetricShaft(tracker, {
    topR: 0.62,
    botR: 1.25,
    height: 9.8,
    color: 0x7cb2f2,
    opacity: 0.024,
    readabilityBoost: 0.62,
  });
  windowShaftL.mesh.position.set(1.62, 2.35, -0.78);
  windowShaftL.mesh.rotation.set(0.64, 0, -0.04);
  const windowShaftR = H.createVolumetricShaft(tracker, {
    topR: 0.62,
    botR: 1.25,
    height: 9.8,
    color: 0x7cb2f2,
    opacity: 0.024,
    readabilityBoost: 0.62,
  });
  windowShaftR.mesh.position.set(3.58, 2.35, -0.78);
  windowShaftR.mesh.rotation.set(0.64, 0, -0.04);
  group.add(windowShaft.mesh, windowShaftL.mesh, windowShaftR.mesh);

  // 3.2 粒子系统 ①：窗外 3D 冬雪斜飘粒子（位于 z ∈ [-5.1, -13.8]，永不穿模入室；显式保留给 far.js！）
  const snowCount = 92;
  const snowGeo = tracker.geo(new THREE.PlaneGeometry(0.11, 0.11));
  const snowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xe6f2ff,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const outdoorSnowInst = new THREE.InstancedMesh(snowGeo, snowMat, snowCount);
  outdoorSnowInst.name = 'dorm_outdoor_snow_inst';
  outdoorSnowInst.userData.keepVisibleInFarLayer = true;
  const outdoorSnowData = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < snowCount; i++) {
    outdoorSnowData.push({
      x: (Math.random() - 0.5) * 11.5,
      y: Math.random() * 8.4,
      z: -0.9 - Math.random() * 9.5,
      speedY: 0.85 + Math.random() * 0.95,
      drift: 0.4 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      sc: 0.55 + Math.random() * 0.85,
    });
  }
  outdoorGroup.add(outdoorSnowInst);

  // 3.3 粒子系统 ②：伯爵红茶袅袅水汽微粒 + 冲泡香气金色微光（精确对齐双茶杯口）
  const steamGroup = new THREE.Group();
  steamGroup.position.set(-3.06, 1.24, -2.74);
  group.add(steamGroup);
  const steamSprites = [];
  for (let i = 0; i < 24; i++) {
    const isGoldAroma = i >= 18;
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: isGoldAroma ? 0xfde68a : 0xf1f5f9,
      transparent: true,
      opacity: 0.0,
      blending: isGoldAroma ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    steamGroup.add(sp);
    steamSprites.push({
      sp,
      mat: sm,
      isGold: isGoldAroma,
      phase: (i / 24) * Math.PI * 2,
      age: (i / 24),
      offsetX: (i % 2 === 0 ? 0.0 : 0.24) + (Math.random() - 0.5) * 0.1,
      offsetZ: (i % 2 === 0 ? 0.06 : -0.1) + (Math.random() - 0.5) * 0.08,
    });
  }

  // 3.4 粒子系统 ③：亮点①「爱丽丝来信」60 片淡蓝风铃草花瓣与暖金星尘圆舞曲
  const petalCount = 60;
  const petalGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.18));
  const petalMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalData = [];
  const tmpColor = new THREE.Color();
  const petalPalette = [0x93c5fd, 0x60a5fa, 0xbae6fd, 0xfde68a, 0xe0f2fe];
  for (let i = 0; i < petalCount; i++) {
    petalData.push({
      angle: (i / petalCount) * Math.PI * 2 * 3,
      rad: 0.35 + (i % 12) * 0.14 + Math.random() * 0.25,
      height: 0.15 + Math.random() * 2.1,
      speed: 0.65 + Math.random() * 0.85,
      spin: 1.5 + Math.random() * 2.4,
      sc: 0.55 + Math.random() * 0.85,
    });
    tmpColor.setHex(petalPalette[i % petalPalette.length]);
    petalInst.setColorAt(i, tmpColor);
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  petalInst.position.set(-1.44, 1.12, -2.74);
  group.add(petalInst);

  // 3.5 粒子系统 ④：亮点②「梦境魔导沙漏·星环入梦」双层天花板星环 + 星座连线 + 120 粒漫屋星辰微尘
  const dreamSystemGroup = new THREE.Group();
  group.add(dreamSystemGroup);

  // 外层天花板梦境星轨光盘
  const outerRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(dreamSigilTex ? { map: dreamSigilTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const outerStarDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(11.6, 11.6)), outerRingMat);
  outerStarDisc.rotation.x = Math.PI * 0.5;
  outerStarDisc.position.set(-1.2, 5.95, -0.45);
  dreamSystemGroup.add(outerStarDisc);

  // 双层立体发光蓝紫梦境星环（倾斜优雅反向旋转）
  const ringTubeMat1 = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x818cf8,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ringTubeMat2 = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starOrbitOuter = new THREE.Group();
  starOrbitOuter.position.set(-1.2, 5.25, -0.55);
  starOrbitOuter.rotation.set(0.16, 0, -0.06);
  const orbitTorus1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(5.1, 0.045, 8, 64)), ringTubeMat1);
  orbitTorus1.rotation.x = Math.PI * 0.5;
  starOrbitOuter.add(orbitTorus1);

  // 外环 12 颗星座节点与星线
  const nodeGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const nodeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const constellationPts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rx = Math.cos(a) * 5.1;
    const rz = Math.sin(a) * 5.1;
    const ry = Math.sin(i * 1.9) * 0.24;
    const nd = new THREE.Mesh(nodeGeo, nodeMat);
    nd.position.set(rx, ry, rz);
    starOrbitOuter.add(nd);
    constellationPts.push(new THREE.Vector3(rx, ry, rz));
  }
  constellationPts.push(constellationPts[0].clone());
  const constLineGeo = tracker.geo(new THREE.BufferGeometry().setFromPoints(constellationPts));
  const constLineMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xc4b5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  starOrbitOuter.add(new THREE.Line(constLineGeo, constLineMat));
  dreamSystemGroup.add(starOrbitOuter);

  // 内层反向星环（倾斜更明显，环绕全屋穹顶）
  const starOrbitInner = new THREE.Group();
  starOrbitInner.position.set(-1.2, 4.75, -0.55);
  starOrbitInner.rotation.set(-0.22, 0, 0.1);
  const orbitTorus2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.25, 0.036, 8, 48)), ringTubeMat2);
  orbitTorus2.rotation.x = Math.PI * 0.5;
  starOrbitInner.add(orbitTorus2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const nd = new THREE.Mesh(nodeGeo, nodeMat);
    nd.scale.setScalar(0.8);
    nd.position.set(Math.cos(a) * 3.25, 0, Math.sin(a) * 3.25);
    starOrbitInner.add(nd);
  }
  dreamSystemGroup.add(starOrbitInner);

  // 从床头梦境沙漏导向「虚拟决斗场」入梦传送阵的发光星光导引弧
  const guideCurvePts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const gx = -5.25 + (-2.2 - -5.25) * t;
    const gz = -2.65 + (-1.6 - -2.65) * t + Math.sin(t * Math.PI) * 0.45;
    const gy = 1.55 * (1 - t) + 0.35 * t + Math.sin(t * Math.PI) * 1.1;
    guideCurvePts.push(new THREE.Vector3(gx, gy, gz));
  }
  const guideArcGeo = tracker.geo(new THREE.BufferGeometry().setFromPoints(guideCurvePts));
  const guideArcMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const guideArc = new THREE.Line(guideArcGeo, guideArcMat);
  dreamSystemGroup.add(guideArc);

  // 120 粒漫屋星辰微尘（Points，入梦态下缓缓飘浮闪烁）
  const dreamDustCount = 120;
  const dreamDustPos = new Float32Array(dreamDustCount * 3);
  const dreamDustMeta = [];
  for (let i = 0; i < dreamDustCount; i++) {
    const bx = (Math.random() - 0.5) * 23.0;
    const by = 0.45 + Math.random() * 5.6;
    const bz = -3.1 + Math.random() * 5.6;
    dreamDustPos[i * 3] = bx;
    dreamDustPos[i * 3 + 1] = by;
    dreamDustPos[i * 3 + 2] = bz;
    dreamDustMeta.push({
      bx,
      by,
      bz,
      spd: 0.25 + Math.random() * 0.55,
      ph: Math.random() * Math.PI * 2,
    });
  }
  const dreamDustGeo = tracker.geo(new THREE.BufferGeometry());
  dreamDustGeo.setAttribute('position', new THREE.BufferAttribute(dreamDustPos, 3));
  const dreamDustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xc4b5fd,
    size: 0.11,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dreamDustPoints = new THREE.Points(dreamDustGeo, dreamDustMat);
  dreamSystemGroup.add(dreamDustPoints);

  // 3.6 粒子系统 ⑤：壁炉火星余烬爆发（拨旺壁炉时升腾）
  const emberCount = 24;
  const emberSprites = [];
  const emberGroup = new THREE.Group();
  emberGroup.position.set(7.4, 0.55, -2.75);
  group.add(emberGroup);
  for (let i = 0; i < emberCount; i++) {
    const em = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.leafSprite('ember'),
      color: 0xffb74d,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(em);
    sp.scale.setScalar(0.16);
    emberGroup.add(sp);
    emberSprites.push({
      sp,
      mat: em,
      vx: (Math.random() - 0.5) * 0.9,
      vy: 0.9 + Math.random() * 1.4,
      vz: 0.25 + Math.random() * 0.65,
      life: 0,
    });
  }

  // ==========================================================================
  // 【阶段 4：创意化】5 项深度契合原著微交互（含 2 项核心亮点）+ FloorMarker
  // ==========================================================================

  // 动态交互状态机
  let letterLiftTimer = 0;     // 拆信动画余韵（秒）
  let letterBurst = 0;         // 花瓣圆舞曲强度 [0..1]
  let letterPageIdx = 0;

  let dreamMode = false;       // 是否处于「星辰入梦态」
  let dreamBlend = 0;          // 入梦视觉渐变 [0..1]
  let hourglassTargetRot = 0;  // 沙漏累计目标翻转角度（每次 +PI）
  let hourglassCurRot = 0;

  let teaPourTimer = 0;        // 倒茶动作计时（秒）
  let teaSteamBoost = 0;       // 茶雾增强系数 [0..1]
  let teaTipIdx = 0;

  let curtainIsOpen = true;    // 初始拉开展示震撼窗外雪景，可实时拉合！
  let curtainOpenVal = 1.0;    // 0 = 严密合拢, 1 = 完全向两侧收拢

  let emberBurstTimer = 0;     // 壁炉火星迸发计时

  // 原著风味爱丽丝来信多段循环文本
  const aliceLetters = [
    '拆开风铃草火漆信笺 · 爱丽丝：「姐姐大人，公爵府北侧的风铃草开了，我把最安静的一朵压干夹进信里。圣阿斯拉的雪夜一定很冷，睡前要记得盖好蓝格子针织毯哦。」',
    '翻至第二页 · 爱丽丝：「最近我每天都在花园悄悄练习魔力感应，连碧翠丝姐姐都夸我进步了！等两年后我满十二岁入学，就能住进姐姐隔壁的寝室啦。」',
    '翻至第三页 · 爱丽丝：「姐姐上次信里写到冰系的艾诺和爱看书的诺艾儿，听起来都是很温柔的朋友呢。记得替我谢谢诺艾儿送你的红茶，下回我烤好花饼一起寄去！」',
    '信笺末尾的折角 · 爱丽丝：「等你放假回家，我们三姐妹还像从前一样窝在起居室壁炉旁喝热可可吧。风铃草摇一摇，愿姐姐今晚也能做一个好梦。——爱丽丝」',
  ];

  // 诺艾儿的伯爵红茶小贴士
  const noelleTeaTips = [
    '提起雪瓷茶壶缓缓注入琥珀色伯爵红茶——茶香氤氲。诺艾儿留下的纸条写着：「柑橘香的伯爵茶配两块方糖刚刚好，希尔维亚看笔记别熬过午夜哦。」',
    '热气腾腾的茶雾绕着杯沿升起，两块雪白方糖轻轻化开。想起诺艾儿在食堂边啃面包边抄笔记的认真模样，嘴角不禁微微弯起。',
    '轻啜一口暖融融的伯爵红茶，柑橘清香驱散了冬夜寒意——书桌旁还留着给诺艾儿整理的冰系借书清单呢。',
  ];

  function addInteractable({ id, label, prompt, x, z, radius = 1.7, markerColor = 0xfde68a, onInteract }) {
    const marker = H.createFloorMarker(tracker, { color: markerColor, radius: 0.62, isPortal: false });
    marker.group.position.set(x, 0, z);
    group.add(marker.group);
    interactableMarkers.push(wrapProximityFloorMarker(marker));
    return { id, label, prompt, x, z, radius, onInteract };
  }

  const interactables = [
    // 亮点①：爱丽丝来信·干花风铃草拆信桌
    addInteractable({
      id: 'alice_windbell_letter',
      label: '拆阅爱丽丝的风铃草来信',
      prompt: '按 [E] 拆阅爱丽丝的干花风铃草来信',
      x: -1.2,
      z: -0.8,
      radius: 1.62,
      markerColor: 0x93c5fd,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        playSfx('paper');
        playSfx('chime');
        letterLiftTimer = 7.5;
        letterBurst = 1.0;
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.2, x: -1.4, y: 2.2, z: -2.2 });
        notify(aliceLetters[letterPageIdx], 5200);
        letterPageIdx = (letterPageIdx + 1) % aliceLetters.length;
      },
    }),

    // 亮点②：梦境魔导沙漏·星环入梦
    addInteractable({
      id: 'dream_hourglass',
      label: '翻转梦境魔导沙漏',
      prompt: '按 [E] 翻转黄铜冰晶「梦境魔导沙漏」',
      x: -5.4,
      z: -1.1,
      radius: 1.75,
      markerColor: 0xa78bfa,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        dreamMode = !dreamMode;
        hourglassTargetRot += Math.PI;
        playSfx('magic');
        playSfx('crystal');
        if (dreamMode) {
          triggerAtmospherePulse({ color: 0x818cf8, intensity: 7.2, x: -5.4, y: 3.2, z: -1.5 });
          notify('沙漏倒转，星砂倾泻——双层蓝紫星环于穹顶悄然浮现，312号寝室步入【星辰入梦态】，星轨直指书桌旁的虚拟决斗场光阵！', 5000);
        } else {
          triggerAtmospherePulse({ color: 0xffd599, intensity: 3.8, x: -5.4, y: 2.6, z: -1.5 });
          notify('再次翻转梦境沙漏，漫屋星辰缓缓归入琉璃砂囊，寝室重归暖灯热茶的静谧冬夜。', 3800);
        }
      },
    }),

    // 微交互③：冲泡诺艾儿的伯爵红茶
    addInteractable({
      id: 'noelle_earl_grey',
      label: '冲泡诺艾儿的伯爵红茶',
      prompt: '按 [E] 冲泡诺艾儿的伯爵红茶',
      x: -3.4,
      z: -0.8,
      radius: 1.62,
      markerColor: 0xfde68a,
      onInteract({ notify, playSfx }) {
        playSfx('water');
        teaPourTimer = 2.6;
        teaSteamBoost = 1.0;
        notify(noelleTeaTips[teaTipIdx], 4600);
        teaTipIdx = (teaTipIdx + 1) % noelleTeaTips.length;
      },
    }),

    // 微交互④：拉开/合上雪景飘窗帘
    addInteractable({
      id: 'bay_window_curtains',
      label: '拉开/合上雪景飘窗帘',
      prompt: '按 [E] 拉开 / 合上皇家蓝雪景飘窗帘',
      x: 2.6,
      z: -1.5,
      radius: 1.85,
      markerColor: 0x7dd3fc,
      onInteract({ notify, playSfx }) {
        curtainIsOpen = !curtainIsOpen;
        playSfx('wind');
        if (curtainIsOpen) {
          notify('拉开厚重的皇家蓝绒布窗帘——清冷冬夜雪光倾泻入室，窗外纷扬白雪与远方圣阿斯拉钟塔尽收眼底。', 4200);
        } else {
          notify('缓缓合上皇家蓝绒布窗帘，将凛冽雪风隔在窗外，312号寝室在壁炉与台灯映照下更显私密暖融。', 4000);
        }
      },
    }),

    // 微交互⑤：拨旺寝室小壁炉
    addInteractable({
      id: 'dorm_fireplace',
      label: '拨旺寝室小壁炉',
      prompt: '按 [E] 添柴拨旺雪白雕刻壁炉',
      x: 7.4,
      z: -1.1,
      radius: 1.85,
      markerColor: 0xfdba74,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fireplace.stoke(1.85);
        playSfx('fire');
        emberBurstTimer = 2.4;
        emberSprites.forEach((em) => {
          em.life = 0.55 + Math.random() * 0.45;
          em.sp.position.set((Math.random() - 0.5) * 0.7, 0.05, 0.1);
        });
        triggerAtmospherePulse({ color: 0xff9248, intensity: 4.4, x: 7.4, y: 1.5, z: -1.6 });
        notify('用黄铜火钳轻拨橡木柴火，壁炉焰火骤然大盛！融融暖意顺着羊毛地毯漾满整间寝室，壁炉架上三姐妹的笑颜也愈发温暖。', 4200);
      },
    }),
  ];

  // 临时色彩复用来避免帧循环 GC 分配
  const cSkyTop = new THREE.Color();
  const cSkyMid = new THREE.Color();
  const cSkyHor = new THREE.Color();
  const cWarmHg = new THREE.Color(0xffd79a);
  const cDreamHg = new THREE.Color(0x818cf8);
  const cWarmAmb = new THREE.Color(0xffd89c);
  const cDreamAmb = new THREE.Color(0xa5b4fc);

  // ==========================================================================
  // 实时帧循环更新（完整联动昼夜、天气、玩家距离与 5 项交互动画）
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const cDt = Math.min(dt, 0.08);
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor || 0;
    const rainI = env.rainIntensity || 0;
    const fogD = env.fogDensity || 0;
    const windS = env.windStrength || 0.25;
    const flash = env.lightningFlash || 0;

    // 1. 地面出口光标与微交互光标（永久隐藏硬边菱形，仅玩家靠近 < 2.2m 时柔和淡入地面星环）
    const markerPx = Number.isFinite(env.playerX) ? env.playerX : 999;
    const markerPz = Number.isFinite(env.playerZ) ? env.playerZ : 999;
    for (let i = 0; i < portalMarkers.length; i++) portalMarkers[i].updateWithProximity(elapsed + i * 0.6, markerPx, markerPz);
    for (let i = 0; i < interactableMarkers.length; i++) interactableMarkers[i].updateWithProximity(elapsed + i * 0.8, markerPx, markerPz);

    // 2. 壁炉、吊灯、烛焰与壁灯动态闪烁
    fireplace.update(elapsed);
    ceilingChandelier.setBoost(0.75 + nightF * 0.4 + duskF * 0.2 - dreamBlend * 0.25);
    ceilingChandelier.update(elapsed);

    for (let i = 0; i < candleFlames.length; i++) {
      const cf = candleFlames[i];
      cf.mesh.scale.set(
        0.92 + 0.1 * Math.sin(elapsed * 10.5 + cf.phase),
        0.88 + 0.24 * Math.sin(elapsed * 13.8 + cf.phase),
        0.92 + 0.1 * Math.cos(elapsed * 9.4 + cf.phase)
      );
    }
    const wallLampLvl = 0.62 + nightF * 0.42 + duskF * 0.24 - dreamBlend * 0.14;
    wallLampBulbMat.emissiveIntensity = Math.min(1.18, 1.02 * wallLampLvl);
    for (let i = 0; i < wallLampHalos.length; i++) {
      const wh = wallLampHalos[i];
      wh.mat.opacity = Math.max(0.08, Math.min(0.26, (0.19 + 0.04 * Math.sin(elapsed * 6.2 + wh.phase)) * wallLampLvl));
    }

    // 3. 床幔轻纱微柔呼吸摆动
    for (let i = 0; i < canopyDrapes.length; i++) {
      const cd = canopyDrapes[i];
      cd.mesh.rotation.z = Math.sin(elapsed * 1.15 + cd.phase) * (0.014 + curtainOpenVal * 0.012);
    }

    // 4. 飘窗帘平滑拉合动画 + 体积光柱与冷暖补光联动
    const targetCurtain = curtainIsOpen ? 1.0 : 0.0;
    curtainOpenVal += (targetCurtain - curtainOpenVal) * (1 - Math.exp(-cDt * 4.5));
    // 打开时优雅聚拢于两侧（scale.x = 0.34），合上时无缝覆盖全窗（scale.x = 1.02）
    const curScaleX = 1.02 - curtainOpenVal * 0.68;
    curtainLeft.scale.x = curScaleX;
    curtainRight.scale.x = curScaleX;

    // 窗外天空幕与远景钟塔昼夜天气响应
    if (sunF >= duskF && sunF >= nightF) {
      cSkyTop.setHex(0x4b87d8);
      cSkyMid.setHex(0xa8cef5);
      cSkyHor.setHex(0xeef5fc);
    } else if (duskF >= nightF) {
      cSkyTop.setHex(0x28275c);
      cSkyMid.setHex(0x9b4d68);
      cSkyHor.setHex(0xf6ae72);
    } else {
      cSkyTop.setHex(0x08122b);
      cSkyMid.setHex(0x142854);
      cSkyHor.setHex(0x2e4a82);
    }
    if (fogD > 0.05) {
      const fogTint = nightF > 0.5 ? 0x384b6e : 0xdbe6f2;
      cSkyHor.lerp(tmpColor.setHex(fogTint), fogD * 0.55);
      cSkyMid.lerp(tmpColor.setHex(fogTint), fogD * 0.35);
    }
    outSkyMat.uniforms.uTop.value.lerp(cSkyTop, 0.08);
    outSkyMat.uniforms.uMid.value.lerp(cSkyMid, 0.08);
    outSkyMat.uniforms.uHor.value.lerp(cSkyHor, 0.08);
    outSkyMat.uniforms.uFlash.value = flash;
    outSkyMat.uniforms.uStarAlpha.value = Math.max(0, nightF * (1 - fogD * 0.7) + duskF * 0.25);
    outSkyMat.uniforms.uTime.value = elapsed;
    clockHaloMat.opacity = (0.28 + nightF * 0.45 + duskF * 0.3) * (1 - fogD * 0.5);

    // 窗外松林摇曳
    for (let i = 0; i < outdoorPines.length; i++) outdoorPines[i].update(elapsed, env);

    // 窗外 3D 飘雪斜落（随天气风速与降水增强）
    const snowWind = 0.55 + windS * 2.2 + rainI * 1.4;
    for (let i = 0; i < snowCount; i++) {
      const s = outdoorSnowData[i];
      s.y -= s.speedY * (0.85 + rainI * 0.7) * cDt;
      s.x -= s.drift * snowWind * cDt + Math.sin(elapsed * 1.5 + s.phase) * 0.25 * cDt;
      if (s.y < -0.2) {
        s.y = 7.8 + Math.random() * 0.8;
        s.x = (Math.random() - 0.3) * 11.5;
      }
      if (s.x < -6.2) s.x = 6.0;
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(elapsed * 0.9 + s.phase, elapsed * 1.1 + s.phase, s.phase);
      dummy.scale.setScalar(s.sc);
      dummy.updateMatrix();
      outdoorSnowInst.setMatrixAt(i, dummy.matrix);
    }
    outdoorSnowInst.instanceMatrix.needsUpdate = true;

    // 飘窗三跨柔薄月光/日光光柱联动窗帘与昼夜（冬夜克制柔和，绝不过曝发白！）
    const shaftCol = duskF > 0.45 ? 0xf6b278 : nightF > 0.5 ? 0x6ca4eb : 0xf6e8c8;
    const baseShaftOp = (0.014 + curtainOpenVal * 0.044) * (0.72 + sunF * 0.85 + duskF * 0.42 + nightF * 0.08) + flash * 0.14;
    const sxShaft = 0.38 + curtainOpenVal * 0.64;
    windowShaft.mesh.scale.set(sxShaft, 1.0, sxShaft);
    windowShaft.setState(shaftCol, baseShaftOp, elapsed);
    windowShaftL.mesh.scale.set(sxShaft, 1.0, sxShaft);
    windowShaftL.setState(shaftCol, baseShaftOp * 0.46, elapsed + 1.1);
    windowShaftR.mesh.scale.set(sxShaft, 1.0, sxShaft);
    windowShaftR.setState(shaftCol, baseShaftOp * 0.46, elapsed + 2.3);

    windowFillLight.color.setHex(shaftCol);
    windowFillLight.intensity = (0.24 + curtainOpenVal * 0.96) * (0.78 + sunF * 0.68 + duskF * 0.25 + nightF * 0.06) + flash * 2.2;

    // 5. 亮点①：爱丽丝干花风铃草拆信桌动画与 60 片花瓣星尘圆舞曲（含玩家走近魔力微光感应）
    const px = Number.isFinite(env.playerX) ? env.playerX : 99;
    const pz = Number.isFinite(env.playerZ) ? env.playerZ : 99;
    const nearLetter = Math.max(0, 1 - Math.hypot(px - -1.2, pz - -0.8) / 2.8);
    const nearHourglass = Math.max(0, 1 - Math.hypot(px - -5.4, pz - -1.1) / 2.8);
    const nearWindow = Math.max(0, 1 - Math.hypot(px - 2.6, pz - -1.5) / 3.2);
    lilyGlowMat.emissiveIntensity = 0.65 + nearWindow * 0.65 + 0.15 * Math.sin(elapsed * 2.5);

    if (letterLiftTimer > 0) letterLiftTimer = Math.max(0, letterLiftTimer - cDt);
    const letterLiftTarget = letterLiftTimer > 0 ? 1.0 : 0.0;
    const curLiftY = (letterPivot.position.y - (deskH + 0.075)) / 0.22;
    const nextLift = curLiftY + (letterLiftTarget - curLiftY) * (1 - Math.exp(-cDt * 4.5));
    letterPivot.position.y = deskH + 0.075 + nextLift * 0.22 + (nextLift > 0.05 ? Math.sin(elapsed * 2.4) * 0.025 * nextLift : 0);
    letterPivot.rotation.x = nextLift * 0.46;
    letterSheetMat.emissiveIntensity = 0.12 + nextLift * 0.48 + nearLetter * 0.16;
    bfMat.emissiveIntensity = 0.36 + nextLift * 0.65 + nearLetter * 0.35;

    // 书桌暖琥珀台灯随拆信交互温柔增亮（严格封顶防夜景过曝死白）
    const deskBoost = 1.0 + nextLift * 0.20;
    const deskFlicker = 0.97 + 0.03 * Math.sin(elapsed * 6.8);
    deskLampLight.intensity = 1.48 * deskBoost * deskFlicker;
    lampShadeMat.emissiveIntensity = Math.min(1.22, (0.88 + nightF * 0.16 + duskF * 0.08) * deskBoost);
    lampHaloMat.opacity = Math.min(0.30, 0.20 * deskBoost);

    // 淡蓝风铃草花瓣与暖金星尘螺旋圆舞曲
    if (letterBurst > 0.004) {
      letterBurst = Math.max(0, letterBurst - cDt * 0.13);
      petalMat.opacity = Math.min(0.92, letterBurst * 1.35);
      petalInst.visible = true;
      for (let i = 0; i < petalCount; i++) {
        const p = petalData[i];
        const progress = 1.0 - letterBurst;
        const a = p.angle + elapsed * p.speed * 1.45;
        const r = p.rad * (0.35 + progress * 1.15);
        const y = p.height * (0.2 + progress * 1.15) + Math.sin(elapsed * 2.6 + i) * 0.14;
        dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.72);
        dummy.rotation.set(elapsed * p.spin, a, elapsed * p.spin * 0.7);
        dummy.scale.setScalar(p.sc * Math.min(1.0, letterBurst * 2.2));
        dummy.updateMatrix();
        petalInst.setMatrixAt(i, dummy.matrix);
      }
      petalInst.instanceMatrix.needsUpdate = true;
    } else {
      petalInst.visible = false;
    }

    // 6. 亮点②：梦境魔导沙漏翻转 + 星辰入梦态（双层旋转星环 + 120 星尘 + 导引星弧）
    hourglassCurRot += (hourglassTargetRot - hourglassCurRot) * (1 - Math.exp(-cDt * 5.2));
    hourglassPivot.rotation.z = hourglassCurRot;

    const dreamTarget = dreamMode ? 1.0 : 0.0;
    dreamBlend += (dreamTarget - dreamBlend) * (1 - Math.exp(-cDt * 2.4));

    // 沙漏内部星砂流动脉动（贴近时感应希尔维亚魔力微微增亮）
    const sandPulse = 0.5 + 0.5 * Math.sin(elapsed * 2.2);
    sandUpper.scale.setScalar(0.72 + sandPulse * 0.25);
    sandLower.scale.setScalar(0.95 - sandPulse * 0.2);
    starSandMat.emissiveIntensity = 1.15 + dreamBlend * 1.35 + nearHourglass * 0.50 + 0.22 * Math.sin(elapsed * 4.5);
    hgHaloMat.opacity = Math.min(0.88, 0.34 + dreamBlend * 0.46 + nearHourglass * 0.14 + 0.06 * Math.sin(elapsed * 3.8));
    hgHalo.scale.setScalar(0.90 + dreamBlend * 0.54 + nearHourglass * 0.16);

    // 床头灯与寝室主灯色温平滑向梦境星蓝过渡
    hourglassLight.color.copy(cWarmHg).lerp(cDreamHg, dreamBlend);
    hourglassLight.intensity = 2.0 + dreamBlend * 2.4 + 0.18 * Math.sin(elapsed * 3.4);
    roomAmbientLight.color.copy(cWarmAmb).lerp(cDreamAmb, dreamBlend * 0.65);
    roomAmbientLight.intensity = 2.05 + nightF * 0.30 + dreamBlend * 0.45;
    dreamCrystalPillowMat.emissiveIntensity = 0.06 + dreamBlend * 0.85;

    // 入梦传送阵响应（常态隐去保持地毯整洁，仅入梦态或玩家临近时于单区域内优雅浮现！）
    const nearDreamPad = Math.max(0, 1 - Math.hypot(px - -2.2, pz - -1.4) / 1.85);
    const padVis = Math.max(dreamBlend, nearDreamPad * 0.58);
    dreamPortalPad.visible = padVis > 0.02;
    if (dreamPortalPad.visible) {
      dreamPortalPad.rotation.z = elapsed * (0.28 + dreamBlend * 0.85);
      dreamPortalPadMat.opacity = padVis * (0.58 + 0.08 * Math.sin(elapsed * 3.2));
    }

    // 天花板双层星环与 120 粒星辰微尘更新
    dreamSystemGroup.visible = dreamBlend > 0.01;
    if (dreamSystemGroup.visible) {
      outerStarDisc.rotation.z = elapsed * 0.18;
      starOrbitOuter.rotation.y = elapsed * 0.26;
      starOrbitInner.rotation.y = -elapsed * 0.42;

      outerRingMat.opacity = dreamBlend * (0.42 + 0.08 * Math.sin(elapsed * 2.1));
      ringTubeMat1.opacity = dreamBlend * 0.72;
      ringTubeMat2.opacity = dreamBlend * 0.78;
      nodeMat.opacity = dreamBlend * (0.78 + 0.22 * Math.sin(elapsed * 4.2));
      constLineMat.opacity = dreamBlend * 0.48;
      guideArcMat.opacity = dreamBlend * (0.48 + 0.22 * Math.sin(elapsed * 3.6));
      dreamDustMat.opacity = dreamBlend * 0.86;

      const dArr = dreamDustGeo.attributes.position.array;
      for (let i = 0; i < dreamDustCount; i++) {
        const m = dreamDustMeta[i];
        const dy = ((elapsed * m.spd + m.ph) % 5.4);
        dArr[i * 3] = m.bx + Math.sin(elapsed * 0.7 + m.ph) * 0.38;
        dArr[i * 3 + 1] = 0.45 + ((m.by + dy) % 5.8);
        dArr[i * 3 + 2] = m.bz + Math.cos(elapsed * 0.65 + m.ph) * 0.28;
      }
      dreamDustGeo.attributes.position.needsUpdate = true;
    }

    // 7. 微交互③：诺艾儿的伯爵红茶壶倾倒动作 + 袅袅茶雾水汽微粒
    if (teaPourTimer > 0) {
      teaPourTimer = Math.max(0, teaPourTimer - cDt);
      const u = 1.0 - teaPourTimer / 2.6; // 0..1
      const pourArc = Math.sin(u * Math.PI);
      teapotPivot.position.set(-0.24 + pourArc * 0.22, 0.18 + pourArc * 0.26, -0.08 + pourArc * 0.12);
      teapotPivot.rotation.z = -pourArc * 0.56;
      teaStreamMat.opacity = (u > 0.22 && u < 0.78) ? 0.82 : 0.0;
    } else {
      teapotPivot.position.set(-0.24, 0.18, -0.08);
      teapotPivot.rotation.z = 0;
      teaStreamMat.opacity = 0.0;
    }

    if (teaSteamBoost > 0) teaSteamBoost = Math.max(0, teaSteamBoost - cDt * 0.11);
    const steamEnergy = 0.42 + teaSteamBoost * 1.15;
    for (let i = 0; i < steamSprites.length; i++) {
      const s = steamSprites[i];
      s.age = (s.age + cDt * (0.28 + teaSteamBoost * 0.35)) % 1.0;
      const swirl = (0.04 + s.age * (0.14 + teaSteamBoost * 0.16));
      s.sp.position.set(
        s.offsetX + Math.sin(elapsed * 2.2 + s.phase + s.age * 5.0) * swirl,
        s.age * (0.72 + teaSteamBoost * 0.65),
        s.offsetZ + Math.cos(elapsed * 1.9 + s.phase + s.age * 4.0) * swirl * 0.7
      );
      const fade = Math.sin(s.age * Math.PI);
      const sz = (s.isGold ? 0.16 : 0.26 + s.age * 0.42) * (0.85 + teaSteamBoost * 0.45);
      s.sp.scale.set(sz, sz, 1);
      s.mat.opacity = s.isGold
        ? fade * teaSteamBoost * 0.75
        : fade * Math.min(0.58, 0.22 * steamEnergy);
    }

    // 8. 微交互⑤：壁炉火星余烬爆发动画
    if (emberBurstTimer > 0) {
      emberBurstTimer = Math.max(0, emberBurstTimer - cDt);
      for (let i = 0; i < emberSprites.length; i++) {
        const em = emberSprites[i];
        if (em.life > 0) {
          em.life = Math.max(0, em.life - cDt * 0.65);
          em.sp.position.x += em.vx * cDt + Math.sin(elapsed * 9 + i) * 0.25 * cDt;
          em.sp.position.y += em.vy * cDt;
          em.sp.position.z += em.vz * cDt;
          em.mat.opacity = Math.min(0.95, em.life * 1.4);
          em.sp.scale.setScalar(0.12 + em.life * 0.12);
        } else {
          em.mat.opacity = 0;
        }
      }
    } else {
      for (let i = 0; i < emberSprites.length; i++) emberSprites[i].mat.opacity = 0;
    }
  }

  // ==========================================================================
  // 【阶段 5：检查】tracker 统一零泄漏回收（含室内 tiltShift 状态可逆还原）
  // ==========================================================================
  function dispose() {
    if (prevTiltShift !== null && worldStage && typeof worldStage.setTiltShift === 'function') {
      try {
        worldStage.setTiltShift(prevTiltShift);
      } catch (_) {}
    }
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["dorm"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["dorm"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/dorm/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 东区宿舍 312号 (dorm) — 远景精修层（Far Layer · R1 & R7）
 *
 * 严格遵循零 import、纯 LF、只增不减、零新增 PointLight 与可逆隐藏/复原军规：
 *   1. 可逆隐藏 dorm.js 窗外低模远景盒占位（粗糙方块钟塔/低模平面天空与雪地/远排松树），
 *      保留近窗 3D 飘雪与近排覆雪松林立体视差，并于 dispose() 完整恢复原始可见性。
 *   2. 挂载高精手绘圣阿斯拉东翼暮雪全景弧幕（assets/world3d/backdrops/dorm_far.webp，
 *      fallbackType: 'academy'），16:9 无拉伸精确覆盖飘窗全部视域（含四机位与左右漫游）。
 *   3. 完整联动四档昼夜色温（晨雪 / 晴午 / 暮霞 / 月夜星霜）与雾气/雷电瞬闪，
 *      在弧幕前方叠加东翼钟楼与主殿暖窗柔光晕、天穹星霜月晕及远景缓流霜雾飘带。
 *   4. 双纵深窗外细雪星尘微粒带（H.createSunbeamDustMotes），营造静谧治愈的冬夜呼吸感。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 窗外远景柔和霜雾飘带程序化贴图（四边羽化无硬边，无 DOM 自动降级） */
function createFrostMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const puffs = [
    [0.20, 0.56, 0.22, 0.34, 0.34],
    [0.42, 0.50, 0.28, 0.40, 0.48],
    [0.64, 0.54, 0.25, 0.36, 0.42],
    [0.82, 0.58, 0.18, 0.30, 0.30],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(232, 244, 255, ${alpha})`);
    g.addColorStop(0.52, `rgba(186, 218, 252, ${(alpha * 0.46).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(186, 218, 252, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 细腻四角星芒光晕贴图（用于窗外东翼钟楼暖窗与夜空微星，无 DOM 自动降级） */
function createSoftStarHaloTexture(THREE, tracker) {
  const sz = 128;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, sz, sz);
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  const rad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 58);
  rad.addColorStop(0.0, 'rgba(255, 250, 232, 0.96)');
  rad.addColorStop(0.24, 'rgba(255, 224, 158, 0.54)');
  rad.addColorStop(0.58, 'rgba(255, 198, 118, 0.16)');
  rad.addColorStop(1.0, 'rgba(255, 198, 118, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, sz, sz);

  // 纤细十字柔星芒
  const rayH = ctx.createLinearGradient(8, cy, sz - 8, cy);
  rayH.addColorStop(0.0, 'rgba(255, 248, 220, 0)');
  rayH.addColorStop(0.5, 'rgba(255, 248, 220, 0.42)');
  rayH.addColorStop(1.0, 'rgba(255, 248, 220, 0)');
  ctx.fillStyle = rayH;
  ctx.fillRect(8, cy - 1.5, sz - 16, 3);

  const rayV = ctx.createLinearGradient(cx, 8, cx, sz - 8);
  rayV.addColorStop(0.0, 'rgba(255, 248, 220, 0)');
  rayV.addColorStop(0.5, 'rgba(255, 248, 220, 0.42)');
  rayV.addColorStop(1.0, 'rgba(255, 248, 220, 0)');
  ctx.fillStyle = rayV;
  ctx.fillRect(cx - 1.5, 8, 3, sz - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 可逆隐藏 dorm.js 窗外低模占位景（天空板、雪地板、方块钟塔与教学楼剪影、含 InstancedMesh 树冠的占位松林），
 * 严格保留窗外 3D 实时斜飘雪花（dorm_outdoor_snow_inst / keepVisibleInFarLayer），
 * 确保手绘全景 dorm_far.webp 哥特雪殿 100% 通透无阻呈现。
 */
function hideBaseOutdoorPlaceholders(THREE, built) {
  const hidden = [];
  const hiddenSet = new Set();
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.updateMatrixWorld(true);
  const worldPos = new THREE.Vector3();

  function isSnowParticles(obj) {
    return !!(obj && (obj.name === 'dorm_outdoor_snow_inst' || (obj.userData && obj.userData.keepVisibleInFarLayer)));
  }

  function hasHiddenAncestor(obj) {
    let p = obj ? obj.parent : null;
    while (p && p !== built.group) {
      if (hiddenSet.has(p)) return true;
      p = p.parent;
    }
    return false;
  }

  function hideOne(obj) {
    if (!obj || hiddenSet.has(obj) || hasHiddenAncestor(obj)) return;
    hiddenSet.add(obj);
    hidden.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
  }

  // 第一遍：优先按 dorm.js 显式打标的窗外占位整组隐藏（含松林 InstancedMesh 树冠！）
  built.group.traverse((obj) => {
    if (!obj || obj === built.group) return;
    if (isSnowParticles(obj)) return;
    if (obj.userData && obj.userData.isOutdoorPlaceholder) {
      hideOne(obj);
    }
  });

  // 第二遍：兜底清理任何遗留于后墙远外侧 (z <= -9.5) 的占位网格/树冠 InstancedMesh，仅保留飘雪粒子
  built.group.traverse((obj) => {
    if (!obj || obj === built.group) return;
    if (isSnowParticles(obj)) return;
    if (hiddenSet.has(obj) || hasHiddenAncestor(obj)) return;
    if (!obj.isMesh && !obj.isSprite && !obj.isInstancedMesh) return;

    obj.getWorldPosition(worldPos);
    if (worldPos.z > -9.5) return;

    hideOne(obj);
  });

  return hidden;
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dorm_layer_far';

  // 1. 可逆隐藏基底窗外低模远景占位（dispose 时 100% 恢复）
  const hiddenPlaceholders = hideBaseOutdoorPlaceholders(THREE, built);

  // 2. 挂载高精手绘圣阿斯拉东翼暮雪全景弧幕（dorm_far.webp · 16:9 无拉伸）
  //    几何校核：width=22.4, height=12.6, curveRadius=36 => thetaMax=0.311 rad,
  //    弧端前凸 deltaZ = (1 - cos(0.311))*36 = 1.73m；中心置于 (3.6, 3.35, -15.6) =>
  //    全弧严格位于 z ∈ [-15.6, -13.87]，比后墙 (z=-3.7) 远 10m+，
  //    且横向 X∈[-7.4, +14.6]、纵向 Y∈[-2.95, +9.65]，四机位与左右全幅漫游零漏边。
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/dorm_far.webp',
    fallbackType: 'academy',
    width: 22.4,
    height: 12.6,
    curveRadius: 36,
    fog: false,
    edgeFade: false,
    opacity: 1.0,
    tint: 0x84a0d4,
    emissiveIntensity: 0.0,
    parallax: 0.13,
    segsX: 36,
    segsY: 6,
    depthWrite: true,
  });
  // 使用 MeshBasicMaterial 彻底隔绝室内点光源与方向光二次打亮过曝，精准保持星月冬夜深邃明暗！
  const backdropBasicMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: backdrop.texture || (backdrop.material && backdrop.material.map) || null,
    color: new THREE.Color(0x84a0d4),
    fog: false,
    transparent: false,
    depthWrite: true,
    side: THREE.FrontSide,
  }));
  backdrop.position.set(3.6, 3.35, -15.6);
  if (backdrop.mesh) {
    backdrop.mesh.material = backdropBasicMat;
    backdrop.mesh.renderOrder = -12;
  }
  group.add(backdrop);

  // 3. 窗外东翼钟楼与主殿暖窗柔光晕 + 暮雪新月天光光晕（严格零新增 PointLight）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const starHaloTex = createSoftStarHaloTexture(THREE, tracker) || glowTex;
  const windowGlows = [];

  if (starHaloTex) {
    // 坐标精准对齐 dorm_far.webp 画面中的东翼钟塔拱灯、长廊暖窗与远景圣阿斯拉主殿玫瑰窗
    const warmWindowSpecs = [
      // 左侧东翼哥特钟塔塔楼暖灯（u≈0.17, v≈0.71）
      { x: -3.55, y: 5.95, z: -13.9, size: 2.35, color: 0xffd27a, baseOp: 0.42, phase: 0.4, speed: 1.65 },
      // 左侧东翼雪顶阁楼暖窗群（u≈0.26~0.38）
      { x: -1.45, y: 2.65, z: -14.1, size: 1.85, color: 0xffc86e, baseOp: 0.34, phase: 1.3, speed: 1.9 },
      { x: 0.45,  y: 2.35, z: -14.2, size: 1.75, color: 0xffcf78, baseOp: 0.32, phase: 2.1, speed: 1.75 },
      { x: 1.65,  y: 1.85, z: -14.3, size: 1.55, color: 0xffc468, baseOp: 0.28, phase: 3.0, speed: 2.1 },
      // 中央圣阿斯拉主礼堂金色高拱花窗（u≈0.53, v≈0.55）
      { x: 4.25,  y: 3.95, z: -14.35, size: 2.55, color: 0xffe098, baseOp: 0.46, phase: 0.9, speed: 1.35 },
      { x: 4.25,  y: 4.85, z: -14.32, size: 1.65, color: 0xfff0c2, baseOp: 0.30, phase: 2.6, speed: 2.0 },
      // 中右远景副钟塔与拱廊暖灯（u≈0.68~0.80）
      { x: 7.45,  y: 3.10, z: -14.15, size: 1.60, color: 0xffd584, baseOp: 0.30, phase: 3.8, speed: 1.8 },
      { x: 9.85,  y: 2.60, z: -13.95, size: 1.50, color: 0xffcf78, baseOp: 0.28, phase: 4.5, speed: 1.55 },
    ];
    for (let i = 0; i < warmWindowSpecs.length; i++) {
      const ws = warmWindowSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: starHaloTex,
        color: ws.color,
        transparent: true,
        opacity: ws.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(ws.x, ws.y, ws.z);
      sp.scale.set(ws.size, ws.size, 1);
      sp.renderOrder = -6;
      group.add(sp);
      windowGlows.push({ sprite: sp, mat, spec: ws });
    }
  }

  // 右上新月清辉与天穹暮雪光晕
  let moonHalo = null;
  let moonHaloMat = null;
  let skySheen = null;
  let skySheenMat = null;
  if (glowTex) {
    moonHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xc7defc,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonHalo = new THREE.Sprite(moonHaloMat);
    moonHalo.position.set(11.6, 8.05, -13.85);
    moonHalo.scale.set(3.8, 3.8, 1);
    moonHalo.renderOrder = -7;
    group.add(moonHalo);

    skySheenMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x3b60a8,
      transparent: true,
      opacity: 0.03,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    skySheen = new THREE.Sprite(skySheenMat);
    skySheen.position.set(3.8, 5.4, -14.2);
    skySheen.scale.set(15.0, 6.8, 1);
    skySheen.renderOrder = -8;
    group.add(skySheen);
  }

  // 4. 窗外学院雪谷轻薄霜雾飘带（大幅压低不透明度，保持夜雪殿堂通透深邃）
  const mistTex = createFrostMistRibbonTexture(THREE, tracker);
  const mistBands = [];
  if (mistTex) {
    const mistSpecs = [
      { x: 1.8, y: 0.45, z: -12.4, w: 12.6, h: 2.9, baseOp: 0.048, speed: 0.28, phase: 0.5 },
      { x: 5.2, y: 1.05, z: -13.1, w: 14.2, h: 3.1, baseOp: 0.038, speed: -0.22, phase: 2.3 },
      { x: 3.1, y: 2.25, z: -13.5, w: 11.4, h: 2.4, baseOp: 0.024, speed: 0.18, phase: 4.1 },
    ];
    for (let i = 0; i < mistSpecs.length; i++) {
      const sp = mistSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0x5c7db5,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -5;
      group.add(mesh);
      mistBands.push({ mesh, mat, spec: sp });
    }
  }

  // 5. R1 & R7：窗外双纵深细腻轻飘冬雪与微星光点（大幅缩小至纤细微光，告别粗大颗粒）
  //    严守位于窗玻璃 (z = -4.28) 外侧 z ∈ [-5.2, -12.2]，永不穿模入室
  const outerSnowMotesNear = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 76,
    width: 7.4,
    height: 5.8,
    depth: 3.4,
    colors: [0xeaf4ff, 0xcce8ff, 0x9ecbf8, 0xfef3c7],
    size: 7.0,
    opacity: 0.54,
    speed: -0.24,
    seed: 3121,
  });
  outerSnowMotesNear.position.set(2.6, 3.35, -7.2);
  if (outerSnowMotesNear.points) {
    outerSnowMotesNear.points.renderOrder = -3;
  }
  group.add(outerSnowMotesNear);

  const outerStarDustFar = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 26 : 52,
    width: 11.8,
    height: 6.6,
    depth: 3.2,
    colors: [0xcce6ff, 0x7fb4f4, 0xfde68a, 0xeef6ff],
    size: 7.5,
    opacity: 0.38,
    speed: 0.12,
    seed: 3127,
  });
  outerStarDustFar.position.set(3.2, 3.65, -11.0);
  if (outerStarDustFar.points) {
    outerStarDustFar.points.renderOrder = -4;
  }
  group.add(outerStarDustFar);

  // ==========================================================================
  // 零每帧 GC：预分配昼夜四档（晨雪/晴午/暮霞/星月冬夜）调色缓冲
  // ==========================================================================
  const cDawnTint = new THREE.Color(0xd2e4fb);
  const cNoonTint = new THREE.Color(0xf2f7ff);
  const cDuskTint = new THREE.Color(0xe6b896);
  const cNightTint = new THREE.Color(0x829ed4);
  const cFlashTint = new THREE.Color(0xdcebff);

  const cMistDay = new THREE.Color(0xc8def5);
  const cMistDusk = new THREE.Color(0xdca88a);
  const cMistNight = new THREE.Color(0x425e94);
  const cSheenDawn = new THREE.Color(0x7eb8ec);
  const cSheenDusk = new THREE.Color(0xd69668);
  const cSheenNight = new THREE.Color(0x345596);

  const tmpTint = new THREE.Color();
  const tmpMist = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 1;
    const fogD = typeof env.fogDensity === 'number' ? env.fogDensity : 0;
    const windS = typeof env.windStrength === 'number' ? env.windStrength : 0.25;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;
    const isDawn = env.timeOfDay === 'dawn' || env.timeKey === 'dawn';

    // 相机水平视差源（安全兼容无 cameraX 的场景帧）
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-7.5, Math.min(7.5, env.playerX || 0));

    // 1. 远景全景弧幕视差与四档昼夜（晨雪/晴午/暮霞/星月冬夜）精准乘算调色（MeshBasicMaterial 绝不过曝）
    backdrop.update(t, env, camX);
    if (isDawn) {
      tmpTint.copy(cDawnTint);
    } else if (sunF >= duskF && sunF >= nightF) {
      tmpTint.copy(cNoonTint);
    } else if (duskF >= nightF) {
      tmpTint.copy(cDuskTint);
    } else {
      tmpTint.copy(cNightTint);
    }
    if (duskF > 0.01 && !isDawn) {
      tmpTint.lerp(cDuskTint, Math.min(1, duskF * 0.55));
    }
    if (fogD > 0.02) {
      tmpMist.copy(cMistDay);
      if (duskF > 0.01) tmpMist.lerp(cMistDusk, duskF * 0.6);
      if (nightF > 0.01) tmpMist.lerp(cMistNight, nightF * 0.78);
      tmpTint.lerp(tmpMist, Math.min(0.42, fogD * 0.38));
    }
    if (flash > 0.01) {
      tmpTint.lerp(cFlashTint, Math.min(0.55, flash * 0.45));
    }
    backdropBasicMat.color.copy(tmpTint);

    // 与弧幕同频的水平视差偏移（让暖窗光晕紧锁在手绘塔楼窗户之上）
    const backdropShiftX = backdrop.mesh ? backdrop.mesh.position.x : 0;

    // 2. 东翼钟楼与主殿暖窗柔光晕动态呼吸（星夜温暖点亮，克制不发白）
    const warmWindowPower = Math.max(0.14, 0.18 + duskF * 0.48 + nightF * 0.64 + (isDawn ? 0.30 : 0))
      * Math.max(0.42, 1.0 - fogD * 0.45);
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const sp = wg.spec;
      const flicker = 0.88 + 0.12 * Math.sin(t * sp.speed + sp.phase);
      wg.sprite.position.x = sp.x + backdropShiftX * 0.94;
      wg.mat.opacity = Math.min(0.58, sp.baseOp * warmWindowPower * flicker + flash * 0.08);
      const sc = sp.size * 0.82 * (0.94 + 0.08 * flicker);
      wg.sprite.scale.set(sc, sc, 1);
    }

    if (moonHalo && moonHaloMat) {
      moonHalo.position.x = 11.6 + backdropShiftX * 0.92;
      const moonVis = Math.max(0.04, nightF * 0.88 + duskF * 0.30 + (isDawn ? 0.18 : 0)) * (1 - fogD * 0.65);
      moonHaloMat.opacity = Math.min(0.26, 0.21 * moonVis * (0.92 + 0.08 * Math.sin(t * 0.9)));
    }

    if (skySheen && skySheenMat) {
      tmpMist.copy(cSheenDawn);
      if (duskF > 0.01) tmpMist.lerp(cSheenDusk, duskF * 0.72);
      if (nightF > 0.01) tmpMist.lerp(cSheenNight, nightF * 0.80);
      skySheenMat.color.copy(tmpMist);
      skySheen.position.x = 3.8 + backdropShiftX * 0.75;
      skySheenMat.opacity = Math.min(0.14, (0.022 + duskF * 0.018 + nightF * 0.012 + flash * 0.10) * (0.92 + 0.08 * Math.sin(t * 0.7)));
    }

    // 3. 窗外学院雪谷轻薄霜雾飘带
    tmpMist.copy(cMistDay);
    if (duskF > 0.01) tmpMist.lerp(cMistDusk, duskF * 0.62);
    if (nightF > 0.01) tmpMist.lerp(cMistNight, nightF * 0.82);
    const windBoost = 0.75 + windS * 1.4;
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      const sp = mb.spec;
      mb.mesh.position.x = sp.x + Math.sin(t * 0.18 * windBoost + sp.phase) * 1.45 + camX * 0.09;
      mb.mesh.position.y = sp.y + Math.cos(t * 0.24 + sp.phase) * 0.12;
      mb.mat.color.copy(tmpMist);
      mb.mat.opacity = Math.min(0.14, sp.baseOp * (0.68 + fogD * 1.15 + nightF * 0.06) + flash * 0.04);
    }

    // 4. 窗外双纵深缓飘细雪与星霜微尘
    outerSnowMotesNear.update(safeDt, t, env);
    outerStarDustFar.update(safeDt, t, env);
  }

  function dispose() {
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      const item = hiddenPlaceholders[i];
      try {
        if (item && item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenPlaceholders.length = 0;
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
 * js/world3d/layers/dorm/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 东区宿舍 312号 (dorm) — 前景框景、中景解积木化与地坪阴影精修层（Near Layer · R2, R3, R4, R7）
 *
 * 严格遵循零 import、纯 LF、只增不减、零新增 PointLight 与统一雪瓷冰白×皇家蓝金×暖琥珀配色军规：
 *   1. R2 前景电影级框景（严格位于 z > walkBounds.maxZ = 2.5，中轴视野 100% 通透）：
 *      - 三跨雕花胡桃木与雪瓷哥特拱框（z = 4.18，中央主跨宽 10.8m 完整让出四机位与主视野）
 *      - 左右褶皱皇家蓝×雪青滚边丝绒垂帘与上沿斜垂帘幔（H.createDrapedFabricBanner，晚风轻摆）
 *      - 左前景雕花橡木书桌角（z = 3.62）与右前景雕花木矮凳折毯（z = 3.58）压稳移轴景深角
 *   2. R3 中景室内建筑解积木化：
 *      - 高大雪景飘窗精雕斜角哥特石拱窗套（H.createExtrudedGothicArch）+ 雕花橡木窗台托架
 *      - 后墙胡桃木嵌线浮雕护墙板、踢脚线倒角线脚、腰线鎏金细条、壁炉齿饰线脚与 7 榀屋架雕花柱头
 *      - 东西端墙 312 号寝室门与东楼梯口增补斜角哥特拱券门套
 *   3. R4 暖木地坪微光泽、雪青鎏金软毯流苏与全物件接触阴影：
 *      - 窗下暖木地板柔润光泽薄层 + 中央软毯雪青鎏金双滚边与实例化流苏穗边 + 床边雪青椭圆形编织小地毯
 *      - 全部床脚、书桌、双书椅、床头柜、皮箱、衣帽架、壁炉、高书架、茶几与前景家具底部铺满 H.createContactShadowDecal
 *   4. R7 室内窗棂斜光暖尘（H.createSunbeamDustMotes），随昼夜色温柔亮呼吸。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dorm_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -12.5,
    maxX: 12.5,
    minZ: -2.2,
    maxZ: 2.5,
  };
  const backZ = -3.7;
  // 所有前景框景严格置于 walkBounds.maxZ + 1.0 以上，绝不干涉走道或基底前景椅桌 (z ≈ 3.15)
  const fgArchZ = Math.max((walkBounds.maxZ || 2.5) + 1.68, 4.18);

  // 安全克隆共享 PBR 纹理（绝不污染 worldTex 缓存原件）
  function cloneRepeat(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const walnutBump = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const walnutRough = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const tapestryBump = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;

  const mats = {
    carvedWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x623f28,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.46,
      metalness: 0.06,
    })),
    carvedWalnutRecess: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x523420,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.52,
      metalness: 0.05,
    })),
    warmOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8e5e3b,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.42,
      metalness: 0.05,
    })),
    oakPanelRepeat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x70482d,
      bumpMap: cloneRepeat(walnutBump, 6, 1),
      bumpScale: 0.020,
      roughnessMap: cloneRepeat(walnutRough, 6, 1),
      roughness: 0.46,
      metalness: 0.05,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eef8,
      bumpMap: ashlarBump,
      bumpScale: 0.020,
      roughnessMap: ashlarRough,
      roughness: 0.60,
      metalness: 0.04,
    })),
    marbleMolding: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf2fa,
      bumpMap: marbleBump,
      bumpScale: 0.014,
      roughnessMap: marbleRough,
      roughness: 0.60,
      metalness: 0.04,
    })),
    warmMarbleDentil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xebe5db,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.44,
      metalness: 0.04,
    })),
    spandrelWallpaper: tracker.mat(new THREE.MeshStandardMaterial({
      map: cloneRepeat(
        worldTex && typeof worldTex.damaskWallpaper === 'function'
          ? worldTex.damaskWallpaper('#e8f0fa', '#c3d5ee')
          : null,
        1,
        1
      ),
      ...(worldTex && worldTex.normals && worldTex.normals.tapestry
        ? {
            normalMap: cloneRepeat(worldTex.normals.tapestry, 1, 1),
            normalScale: new THREE.Vector2(0.42, 0.42),
          }
        : {
            bumpMap: cloneRepeat(tapestryBump, 1, 1),
            bumpScale: 0.014,
          }),
      ...(worldTex && worldTex.roughness && worldTex.roughness.tapestry
        ? { roughnessMap: cloneRepeat(worldTex.roughness.tapestry, 1, 1) }
        : {}),
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.02,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2bd69,
      roughness: 0.28,
      metalness: 0.84,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc99c4a,
      roughness: 0.32,
      metalness: 0.84,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1644a8,
      bumpMap: tapestryBump,
      bumpScale: 0.014,
      roughness: 0.82,
      metalness: 0.04,
    })),
    snowCyanFabric: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa4bddc,
      bumpMap: tapestryBump,
      bumpScale: 0.012,
      roughness: 0.88,
      metalness: 0.02,
    })),
    creamLinen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc4b79e,
      roughness: 0.96,
      metalness: 0.01,
    })),
    woodFloorGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff3de,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })),
  };

  const swayingFabrics = [];
  const contactShadows = [];

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x12101a } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // ==========================================================================
  // R2. 前景电影级移轴框景（z = 4.18，大幅外推左右柱与垂幔 >= 1.75m，绝不腰斩左侧床铺与右侧壁炉！）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dorm_near_foreground_frame';
  group.add(fgGroup);

  // 2.1 三跨前景雕花木拱框（中央主跨扩宽至 14.80m，内缘 x = -6.95 ~ +7.85，四柱床与壁炉 100% 完整无遮挡）
  const fgArchSpecs = [
    { x: -9.85, width: 5.05 },
    { x: 0.45,  width: 14.80 },
    { x: 10.35, width: 4.30 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 6.55,
      frameWidth: 0.32,
      depth: 0.38,
      springRatio: 0.68,
      color: 0x6b452c,
      accentColor: 0xe2bd69,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, fgArchZ);
    fgGroup.add(arch);
  }

  // 跨间木柱雕花线脚接缝柱、鎏金柱头与顶沿横额（外推至 -7.15 / +8.05）
  const fgPierXs = [-12.52, -7.15, 8.05, 12.62];
  const pierTrimGeo = tracker.geo(new THREE.BoxGeometry(0.40, 4.6, 0.48));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.18, 0.54));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.055, 0.58));
  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const shaft = new THREE.Mesh(pierTrimGeo, mats.carvedWalnut);
    shaft.position.set(px, 2.3, fgArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.warmOakTrim);
    cap.position.set(px, 4.62, fgArchZ);
    const goldBand = new THREE.Mesh(pierGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.74, fgArchZ);
    fgGroup.add(shaft, cap, goldBand);
  }

  // 上沿雕花横枋与鎏金细边线（y = 6.55..7.05，完美贴合前屋坡而不下探主视野）
  const fgHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(25.8, 0.48, 0.50)), mats.oakPanelRepeat);
  fgHeader.position.set(0.05, 6.76, fgArchZ);
  const fgHeaderGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(25.85, 0.05, 0.54)), mats.champagneGold);
  fgHeaderGold.position.set(0.05, 6.52, fgArchZ);
  fgGroup.add(fgHeader, fgHeaderGold);

  // 2.2 前景左右褶皱皇家蓝×雪青滚边窗幔垂帘（前移贴实拱柱背面并配香槟金墙托架，彻底消除帘杆与垂幔浮空！）
  const fgCurtainZ = fgArchZ - 0.25; // z = 3.93（紧贴拱柱背面 z=3.94..3.96）
  const fgCurtainSpecs = [
    // 主视域最左缘：深皇家蓝主幔 + 内叠雪青薄纱伴帘
    { x: -6.72, w: 0.86, h: 4.92, primary: '#1644a8', accent: '#e2bd69', phase: 0.3, tieDir: -1 },
    { x: -6.38, w: 0.44, h: 4.78, primary: '#b9d6f4', accent: '#e2bd69', phase: 1.1, tieDir: -1, zOff: -0.05 },
    // 主视域最右缘：深皇家蓝主幔 + 内叠雪青薄纱伴帘
    { x: 7.62,  w: 0.86, h: 4.92, primary: '#1644a8', accent: '#e2bd69', phase: 2.0, tieDir: 1 },
    { x: 7.28,  w: 0.44, h: 4.78, primary: '#b9d6f4', accent: '#e2bd69', phase: 2.8, tieDir: 1, zOff: -0.05 },
    // 左右外跨护角垂幔
    { x: -12.04, w: 0.82, h: 4.86, primary: '#1644a8', accent: '#e2bd69', phase: 3.6, tieDir: -1 },
    { x: 12.14,  w: 0.82, h: 4.86, primary: '#1644a8', accent: '#e2bd69', phase: 4.5, tieDir: 1 },
  ];

  const tieLoopGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.018, 8, 16));
  const tasselGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 8));
  const rodBracketPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.048, 0.028, 10));
  rodBracketPlateGeo.rotateX(Math.PI * 0.5);
  const rodBracketRingGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 6, 12));
  rodBracketRingGeo.rotateY(Math.PI * 0.5);

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cs = fgCurtainSpecs[i];
    const cz = fgCurtainZ + (cs.zOff || 0);
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cs.w,
      height: cs.h,
      primaryColor: cs.primary,
      accentColor: cs.accent,
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.11,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    drape.position.set(cs.x, 2.86, cz);
    fgGroup.add(drape);
    swayingFabrics.push({ handle: drape, phase: cs.phase, amp: 0.54 });

    // 帘杆两端香槟金墙托架（实连前景拱背/木柱背面 fgArchZ - 0.18）
    const rodY = 2.86 + cs.h * 0.5 + 0.03;
    const armLen = Math.max(0.06, (fgArchZ - 0.18) - cz);
    const armGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, armLen, 8));
    armGeo.rotateX(Math.PI * 0.5);
    const bracketOff = Math.max(0.16, cs.w * 0.42);
    [-bracketOff, bracketOff].forEach((bx) => {
      const bArm = new THREE.Mesh(armGeo, mats.champagneGold);
      bArm.position.set(cs.x + bx, rodY, cz + armLen * 0.5);
      const bPlate = new THREE.Mesh(rodBracketPlateGeo, mats.champagneGold);
      bPlate.position.set(cs.x + bx, rodY, fgArchZ - 0.19);
      const bRing = new THREE.Mesh(rodBracketRingGeo, mats.champagneGold);
      bRing.position.set(cs.x + bx, rodY, cz);
      fgGroup.add(bArm, bPlate, bRing);
    });

    if (!cs.zOff) {
      const tie = new THREE.Mesh(tieLoopGeo, mats.champagneGold);
      tie.rotation.x = Math.PI * 0.5;
      tie.scale.set(1.12, 0.52, 1.0);
      tie.position.set(cs.x, 2.18, cz + 0.04);
      const tassel = new THREE.Mesh(tasselGeo, mats.champagneGold);
      tassel.position.set(cs.x + cs.tieDir * 0.26, 2.02, cz + 0.06);
      fgGroup.add(tie, tassel);
    }
  }

  // 上沿拱肩雪青/皇家蓝滚边斜垂窗幔（贴实拱背 z = fgArchZ - 0.22 并配双端鎏金壁钉花结托座！）
  const swagPinArmGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 8));
  swagPinArmGeo.rotateX(Math.PI * 0.5);
  [
    { x: -5.78, rz: -0.34, phase: 0.8 },
    { x: 6.68,  rz: 0.34,  phase: 2.4 },
  ].forEach((sw) => {
    const swagZ = fgArchZ - 0.22;
    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.48,
      height: 0.60,
      primaryColor: '#1a4bb8',
      accentColor: '#e2bd69',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.07,
      tieBack: false,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    swag.position.set(sw.x, 5.92, swagZ);
    swag.rotation.z = sw.rz;
    fgGroup.add(swag);
    swayingFabrics.push({ handle: swag, phase: sw.phase, amp: 0.30 });

    const cosR = Math.cos(sw.rz);
    const sinR = Math.sin(sw.rz);
    [-0.64, 0.64].forEach((lx) => {
      const ly = 0.24;
      const wx = sw.x + lx * cosR - ly * sinR;
      const wy = 5.92 + lx * sinR + ly * cosR;
      const pinArm = new THREE.Mesh(swagPinArmGeo, mats.champagneGold);
      pinArm.position.set(wx, wy, swagZ + 0.03);
      const pinCap = new THREE.Mesh(rodBracketPlateGeo, mats.champagneGold);
      pinCap.position.set(wx, wy, swagZ - 0.01);
      fgGroup.add(pinArm, pinCap);
    });
  });

  // ==========================================================================
  // R3. 中景室内建筑解积木化：
  //     哥特斜角拱窗套 + 雕花窗台托架 + 木质嵌线护墙板 + 踢脚线/檐口线脚 + 屋架装饰
  // ==========================================================================
  const archGroup = new THREE.Group();
  archGroup.name = 'dorm_near_midground_architecture';
  group.add(archGroup);

  // 3.1 雪景飘窗斜角雪瓷哥特拱窗套（后移至 z = backZ + 0.04, depth = 0.22 彻底让开深蓝绒帘，隐藏低模黑点拱尖改用雪瓷雕花哥特拱心石！）
  const bayWindowArch = H.createExtrudedGothicArch(tracker, {
    width: 4.24,
    height: 4.62,
    frameWidth: 0.22,
    depth: 0.22,
    springRatio: 0.72,
    color: 0xe6eef8,
    accentColor: 0xe2bd69,
    tracery: false,
    stainedGlass: false,
    pillarBases: false,
    withShadow: false,
  });
  bayWindowArch.position.set(2.6, 0.94, backZ + 0.04);
  bayWindowArch.traverse((obj) => {
    if (!obj || !obj.isMesh) return;
    obj.castShadow = false;
    // 隐藏默认 6 边小柱拱心石与暗反光八面体小黑点，交由下方精雕雪瓷哥特拱心石无缝收束双弧交点
    if (obj.geometry && (obj.geometry.type === 'OctahedronGeometry' || obj.geometry.type === 'CylinderGeometry')) {
      obj.visible = false;
      return;
    }
    // 飘窗石拱材质微提粗糙度并柔化窄倒角法线，彻底消除窄斜面 1px 闪烁白点
    const matsList = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let mi = 0; mi < matsList.length; mi++) {
      const m = matsList[mi];
      if (!m || !m.isMeshStandardMaterial) continue;
      if ((m.metalness || 0) < 0.35) {
        m.roughness = Math.max(m.roughness || 0, m.roughnessMap ? 0.74 : 0.60);
        if (m.normalScale && typeof m.normalScale.set === 'function') {
          m.normalScale.set(0.32, 0.32);
        }
      } else {
        m.roughness = Math.max(m.roughness || 0, 0.48);
        if (typeof m.envMapIntensity === 'number') m.envMapIntensity = Math.min(m.envMapIntensity, 0.95);
      }
      m.needsUpdate = true;
    }
  });
  archGroup.add(bayWindowArch);

  // 直接复用 dorm.js 后墙实际壁纸材质（零色差零反光差异），按后墙米数换算世界 UV 浑然一体！
  let sharedBackWallMat = null;
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.traverse((obj) => {
      if (sharedBackWallMat || !obj || !obj.isMesh || !obj.material) return;
      if (
        obj.geometry &&
        obj.geometry.type === 'BoxGeometry' &&
        Math.abs(obj.position.z - backZ) < 0.05 &&
        obj.position.y > 4.0 &&
        obj.material.map
      ) {
        sharedBackWallMat = obj.material;
      }
    });
  }
  const spandrelMat = sharedBackWallMat || mats.spandrelWallpaper;

  // 单一连通实心拱肩墙饰板（后退至 z = backZ - 0.04, depth = 0.14 -> 前面退到 backZ + 0.03，与石拱前脸 backZ + 0.15 拉开 12cm 净空彻底消灭全弧 Z-fighting 与中缝！）
  const spSpringY = 4.62 * 0.72; // 3.3264 (world y = 4.2664)
  const spMidHalfW = 2.12 + 0.22 * 0.50; // 2.23 (精确嵌于石拱中线，绝不露出玻璃内缘亦绝不透缝)
  const spMidApexY = (4.62 + (4.62 - 0.22 * 1.15)) * 0.5; // 4.4935
  const spMidRise = spMidApexY - spSpringY;
  const spTopY = 4.70; // world y = 5.64 (> 5.55 额墙下沿)
  const spOuterHalfW = 2.38;

  const spandrelUnifiedShape = new THREE.Shape();
  spandrelUnifiedShape.moveTo(-spOuterHalfW, spSpringY - 0.06);
  spandrelUnifiedShape.lineTo(-spOuterHalfW, spTopY);
  spandrelUnifiedShape.lineTo(spOuterHalfW, spTopY);
  spandrelUnifiedShape.lineTo(spOuterHalfW, spSpringY - 0.06);
  spandrelUnifiedShape.lineTo(spMidHalfW, spSpringY - 0.06);
  spandrelUnifiedShape.lineTo(spMidHalfW, spSpringY);
  spandrelUnifiedShape.quadraticCurveTo(spMidHalfW, spSpringY + spMidRise * 0.62, 0, spMidApexY);
  spandrelUnifiedShape.quadraticCurveTo(-spMidHalfW, spSpringY + spMidRise * 0.62, -spMidHalfW, spSpringY);
  spandrelUnifiedShape.lineTo(-spMidHalfW, spSpringY - 0.06);
  spandrelUnifiedShape.closePath();

  const spGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelUnifiedShape, {
    depth: 0.14,
    bevelEnabled: false,
    curveSegments: 28,
  }));
  spGeo.translate(0, 0, -0.07);
  {
    // 严格同步 dorm.js 统一世界米制壁纸瓦片尺度 (WALLPAPER_TILE_M = 1.80m)，确保左墙/拱肩/额墙/右墙菱格 100% 连续零接缝
    const WALLPAPER_TILE_M = 1.80;
    const spPos = spGeo.attributes.position;
    const spUv = spGeo.attributes.uv;
    if (spPos && spUv) {
      for (let i = 0; i < spPos.count; i++) {
        const wx = 2.6 + spPos.getX(i);
        const wy = 0.94 + spPos.getY(i);
        spUv.setXY(i, (wx + 13.4) / WALLPAPER_TILE_M, (wy - 1.55) / WALLPAPER_TILE_M);
      }
      spUv.needsUpdate = true;
    }
  }
  const spMesh = new THREE.Mesh(spGeo, spandrelMat);
  spMesh.position.set(2.6, 0.94, backZ - 0.04);
  spMesh.receiveShadow = false;
  archGroup.add(spMesh);

  // 拱尖雪瓷雕花哥特拱心石（Keystone）：阶梯倒角雪瓷主体 + 冠檐线脚 + 柔和暖金菱花浮雕，自然收束双弧交点零黑点！
  const archKeystoneGroup = new THREE.Group();
  archKeystoneGroup.position.set(2.6, 0.94 + spMidApexY, backZ + 0.04);
  const ksShape = new THREE.Shape();
  ksShape.moveTo(-0.082, -0.175);
  ksShape.lineTo(0.082, -0.175);
  ksShape.lineTo(0.118, 0.02);
  ksShape.lineTo(0.142, 0.185);
  ksShape.lineTo(-0.142, 0.185);
  ksShape.lineTo(-0.118, 0.02);
  ksShape.closePath();
  const ksGeo = tracker.geo(new THREE.ExtrudeGeometry(ksShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
  }));
  ksGeo.translate(0, 0, -0.12);
  const ksBody = new THREE.Mesh(ksGeo, mats.marbleMolding);
  const ksCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.052, 0.30)), mats.marbleMolding);
  ksCap.position.set(0, 0.205, 0.01);
  const ksTablet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.135, 0.22, 0.024)), mats.porcelainStone);
  ksTablet.position.set(0, 0.005, 0.142);
  const ksWarmGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xebd084,
    emissive: 0x5c4618,
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.72,
  }));
  const ksFleuron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.016, 8)), ksWarmGoldMat);
  ksFleuron.rotation.x = Math.PI * 0.5;
  ksFleuron.scale.set(0.88, 1.0, 1.32);
  ksFleuron.position.set(0, 0.008, 0.156);
  const ksCapGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.018, 0.31)), ksWarmGoldMat);
  ksCapGold.position.set(0, 0.172, 0.01);
  archKeystoneGroup.add(ksBody, ksCap, ksTablet, ksFleuron, ksCapGold);
  archGroup.add(archKeystoneGroup);

  // 飘窗雕花橡木窗台沿线脚 + 4 座雕花木托架（前缘严格控制在 z_local <= 0.45，绝不顶撞前移后的深蓝绒帘！）
  const sillMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.92, 0.075, 0.22)), mats.warmOakTrim);
  sillMolding.position.set(2.6, 0.89, backZ + 0.34);
  const sillGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.86, 0.025, 0.22)), mats.champagneGold);
  sillGoldLine.position.set(2.6, 0.84, backZ + 0.345);
  archGroup.add(sillMolding, sillGoldLine);

  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.38, 0.22));
  const corbelBeadGeo = tracker.geo(new THREE.SphereGeometry(0.050, 8, 8));
  [0.62, 1.92, 3.28, 4.58].forEach((cx) => {
    const cb = new THREE.Mesh(corbelGeo, mats.carvedWalnut);
    cb.position.set(cx, 0.68, backZ + 0.32);
    const bead = new THREE.Mesh(corbelBeadGeo, mats.champagneGold);
    bead.position.set(cx, 0.50, backZ + 0.39);
    archGroup.add(cb, bead);
  });

  // 飘窗坐垫下方雪白凹框嵌板（3 格对称护墙凹框）
  [-1.36, 0, 1.36].forEach((ox) => {
    const outerP = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.56, 0.04)), mats.marbleMolding);
    outerP.position.set(2.6 + ox, 0.46, backZ + 0.34);
    const innerP = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.38, 0.05)), mats.porcelainStone);
    innerP.position.set(2.6 + ox, 0.46, backZ + 0.345);
    archGroup.add(outerP, innerP);
  });

  // 3.2 后墙连续统一深胡桃木浮雕嵌线护墙板、鎏金腰线压条与阶梯踢脚线（彻底移除与 dorm.js 贯通托梁打架的错位冠檐断层！）
  const wainscotPanels = [
    // 后墙左段连续节拍深胡桃木嵌线格（避开木柱中心 -12.2 / -8.95 / -4.30）
    { x: -11.30, w: 1.18 },
    { x: -9.85,  w: 1.18 },
    { x: -8.02,  w: 1.18 },
    { x: -6.62,  w: 1.18 },
    { x: -5.22,  w: 1.18 },
    { x: -3.40,  w: 1.18 },
    { x: -2.02,  w: 1.18 },
    { x: -0.64,  w: 1.18 },
    // 后墙右段连续节拍深胡桃木嵌线格
    { x: 5.38,   w: 0.96 },
    { x: 8.97,   w: 0.34 },
    { x: 11.46,  w: 0.88 },
    { x: 12.76,  w: 0.56 },
  ];
  const panelFrameMat = mats.carvedWalnut;
  const panelInnerMat = mats.carvedWalnutRecess;
  for (let i = 0; i < wainscotPanels.length; i++) {
    const wp = wainscotPanels[i];
    const outerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w, 1.06, 0.042)), panelFrameMat);
    outerBox.position.set(wp.x, 0.84, backZ + 0.175);
    const innerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.16, 0.84, 0.050)), panelInnerMat);
    innerBox.position.set(wp.x, 0.84, backZ + 0.179);
    const topBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.08, 0.020, 0.056)), mats.antiqueBrass);
    topBead.position.set(wp.x, 1.32, backZ + 0.182);
    const botBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.08, 0.016, 0.054)), mats.carvedWalnut);
    botBead.position.set(wp.x, 0.36, backZ + 0.182);
    archGroup.add(outerBox, innerBox, topBead, botBead);
  }

  // 后墙连续护墙鎏金细腰线 + 阶梯式踢脚线（顶部冠檐统一归 dorm.js 贯通托梁与金线，零错位零断层！）
  const wallSpans = [
    { cx: -6.5, w: 13.75 },
    { cx: 9.1,  w: 8.55 },
  ];
  for (let i = 0; i < wallSpans.length; i++) {
    const sp = wallSpans[i];
    const goldChair = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.028, 0.44)), mats.champagneGold);
    goldChair.position.set(sp.cx, 1.615, backZ + 0.05);
    const baseCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.055, 0.46)), mats.carvedWalnut);
    baseCap.position.set(sp.cx, 0.18, backZ + 0.06);
    archGroup.add(goldChair, baseCap);
  }

  // 左右侧墙护墙腰线与阶梯踢脚线
  [-13.10, 13.10].forEach((sx) => {
    const sideChair = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.10, 8.6)), mats.carvedWalnut);
    sideChair.position.set(sx, 1.56, 0.4);
    const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.028, 8.6)), mats.champagneGold);
    sideGold.position.set(sx, 1.62, 0.4);
    const sideBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.16, 8.6)), mats.carvedWalnut);
    sideBase.position.set(sx, 0.08, 0.4);
    archGroup.add(sideChair, sideGold, sideBase);
  });

  // 3.3 屋架后墙承重木柱：雕花深胡桃木多阶柱座 + 细金腰线（彻底替换突兀惨白水泥砖脚！）
  const trussPostXs = [-12.2, -8.95, -4.30, 12.2];
  const trussRoofXs = [-12.2, -8.95, -4.30, -1.35, 5.65, 9.10, 12.2];
  const postBaseLowerGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.14, 0.44));
  const postBaseMidGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.11, 0.38));
  const postBaseTrimGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.04, 0.36));
  const postBaseGoldGeo = tracker.geo(new THREE.BoxGeometry(0.39, 0.022, 0.39));
  const postBaseBrassGeo = tracker.geo(new THREE.BoxGeometry(0.43, 0.018, 0.43));
  const postCapGeo = tracker.geo(new THREE.BoxGeometry(0.40, 0.14, 0.40));
  const postGoldGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.036, 0.42));
  const tieBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.08, 0));
  for (let i = 0; i < trussPostXs.length; i++) {
    const tx = trussPostXs[i];
    const pBaseLower = new THREE.Mesh(postBaseLowerGeo, mats.carvedWalnut);
    pBaseLower.position.set(tx, 0.07, backZ + 0.15);
    const pBaseBrass = new THREE.Mesh(postBaseBrassGeo, mats.antiqueBrass);
    pBaseBrass.position.set(tx, 0.142, backZ + 0.15);
    const pBaseMid = new THREE.Mesh(postBaseMidGeo, mats.carvedWalnut);
    pBaseMid.position.set(tx, 0.198, backZ + 0.15);
    const pBaseGold = new THREE.Mesh(postBaseGoldGeo, mats.champagneGold);
    pBaseGold.position.set(tx, 0.256, backZ + 0.15);
    const pBaseTrim = new THREE.Mesh(postBaseTrimGeo, mats.warmOakTrim);
    pBaseTrim.position.set(tx, 0.278, backZ + 0.15);
    const pCap = new THREE.Mesh(postCapGeo, mats.warmOakTrim);
    pCap.position.set(tx, 6.24, backZ + 0.15);
    const pGold = new THREE.Mesh(postGoldGeo, mats.champagneGold);
    pGold.position.set(tx, 6.14, backZ + 0.15);
    const pMidGold = new THREE.Mesh(postGoldGeo, mats.antiqueBrass);
    pMidGold.position.set(tx, 1.56, backZ + 0.15);
    archGroup.add(pBaseLower, pBaseBrass, pBaseMid, pBaseGold, pBaseTrim, pCap, pGold, pMidGold);
  }
  for (let i = 0; i < trussRoofXs.length; i++) {
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.champagneGold);
    tieBoss.position.set(trussRoofXs[i], 6.38, 0.4);
    tieBoss.scale.set(1.15, 0.65, 1.15);
    archGroup.add(tieBoss);
  }

  // 3.4 壁炉架暖象牙石膏齿饰与紧贴台面前沿的纤细鎏金压线（清理原悬空 mantelGoldTrim 青白双层夹层！）
  const mantelDentilGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.068, 0.09));
  const mantelDentilInst = new THREE.InstancedMesh(mantelDentilGeo, mats.warmMarbleDentil, 11);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < 11; i++) {
    tmpDummy.position.set(6.15 + i * 0.25, 2.21, -2.41);
    tmpDummy.rotation.set(0, 0, 0);
    tmpDummy.scale.set(1, 1, 1);
    tmpDummy.updateMatrix();
    mantelDentilInst.setMatrixAt(i, tmpDummy.matrix);
  }
  mantelDentilInst.instanceMatrix.needsUpdate = true;
  const mantelFrontGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.24, 0.022, 0.026)), mats.champagneGold);
  mantelFrontGoldLine.position.set(7.4, 2.36, -2.268);
  archGroup.add(mantelDentilInst, mantelFrontGoldLine);

  // 左侧 312 号宿舍主门斜角哥特门券套（外扩内净宽至 2.32m、总高 5.52m，完整包覆 doorFrame 并彻底让出「312」门牌 plaque_dorm_312！）
  const leftDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 2.32,
    height: 5.52,
    frameWidth: 0.22,
    depth: 0.26,
    springRatio: 0.70,
    color: 0xeef5fd,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  leftDoorArch.position.set(-13.02, 0, 0.9);
  leftDoorArch.rotation.y = Math.PI * 0.5;
  archGroup.add(leftDoorArch);

  // ==========================================================================
  // R4. 暖木地坪微光泽、雪青鎏金软毯流苏与全物件接触阴影（H.createContactShadowDecal）
  // ==========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'dorm_near_floor_and_rug';
  group.add(floorGroup);

  // 4.1 飘窗前与壁炉前暖木地板柔润上蜡反光薄层（承接窗光与炉火微辉）
  const windowWoodGlaze = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 3.8)), mats.woodFloorGlaze);
  windowWoodGlaze.rotation.x = -Math.PI * 0.5;
  windowWoodGlaze.position.set(2.6, 0.005, -1.55);
  const hearthWoodGlaze = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 2.8)), mats.woodFloorGlaze);
  hearthWoodGlaze.rotation.x = -Math.PI * 0.5;
  hearthWoodGlaze.position.set(7.4, 0.005, -1.25);
  floorGroup.add(windowWoodGlaze, hearthWoodGlaze);

  // 4.2 中央皇家蓝软毯精修：雪青×香槟金双层织锦滚边 + 实例化细腻流苏穗边
  const rugCx = 0.3;
  const rugCz = 0.35;
  const rugW = 11.4;
  const rugD = 4.4;
  const rugTopY = 0.030;

  // 四边柔和织锦丝线镶边（低对比贴绒，零塑料反光条与零 Z-fighting）
  const borderBarX = tracker.geo(new THREE.BoxGeometry(rugW - 0.16, 0.003, 0.064));
  const borderBarZ = tracker.geo(new THREE.BoxGeometry(0.064, 0.003, rugD - 0.16));
  const innerBarX = tracker.geo(new THREE.BoxGeometry(rugW - 0.56, 0.003, 0.036));
  const innerBarZ = tracker.geo(new THREE.BoxGeometry(0.036, 0.003, rugD - 0.56));

  [-rugD * 0.5 + 0.12, rugD * 0.5 - 0.12].forEach((oz) => {
    const bx = new THREE.Mesh(borderBarX, mats.snowCyanFabric);
    bx.position.set(rugCx, rugTopY - 0.001, rugCz + oz);
    floorGroup.add(bx);
  });
  [-rugW * 0.5 + 0.12, rugW * 0.5 - 0.12].forEach((ox) => {
    const bz = new THREE.Mesh(borderBarZ, mats.snowCyanFabric);
    bz.position.set(rugCx + ox, rugTopY - 0.001, rugCz);
    floorGroup.add(bz);
  });
  [-rugD * 0.5 + 0.30, rugD * 0.5 - 0.30].forEach((oz) => {
    const ix = new THREE.Mesh(innerBarX, mats.champagneGold);
    ix.position.set(rugCx, rugTopY, rugCz + oz);
    floorGroup.add(ix);
  });
  [-rugW * 0.5 + 0.30, rugW * 0.5 - 0.30].forEach((ox) => {
    const iz = new THREE.Mesh(innerBarZ, mats.champagneGold);
    iz.position.set(rugCx + ox, rugTopY, rugCz);
    floorGroup.add(iz);
  });

  // 左右两侧贴地手工暖金米白穗束流苏带（20 束 × repeat 3.5 ≈ 70 束可读穗束，高对比暗缝防 Mipmap 糊成灰白雾边！）
  function createSilkFringeTextures() {
    if (typeof document === 'undefined' || !document.createElement) return { map: null, alphaMap: null };
    const w = 128;
    const h = 512;
    const colC = document.createElement('canvas');
    colC.width = w;
    colC.height = h;
    const cCtx = colC.getContext('2d');
    const alpC = document.createElement('canvas');
    alpC.width = w;
    alpC.height = h;
    const aCtx = alpC.getContext('2d');
    if (!cCtx || !aCtx) return { map: null, alphaMap: null };

    // 暗暖木影衬底（避免双线性插值与 Mipmap 在穗束透明边缘渗出灰白雾）
    cCtx.fillStyle = '#625039';
    cCtx.fillRect(0, 0, w, h);
    aCtx.fillStyle = '#000000';
    aCtx.fillRect(0, 0, w, h);

    // 靠毯边暖金手工锁边结带（u = 0..0.11）
    const hemGrad = cCtx.createLinearGradient(0, 0, 16, 0);
    hemGrad.addColorStop(0.0, '#cbb486');
    hemGrad.addColorStop(0.65, '#dfd0ab');
    hemGrad.addColorStop(1.0, '#8d754e');
    cCtx.fillStyle = hemGrad;
    cCtx.fillRect(0, 0, 15, h);
    aCtx.fillStyle = '#f2f2f2';
    aCtx.fillRect(0, 0, 13, h);

    // 20 束清晰可读暖金米白手工穗束（每束宽 ~11px，束间保留清晰暗缝）
    const strands = 20;
    const slotH = h / strands;
    let seed = 4129;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < strands; i++) {
      const y0 = (i + 0.5) * slotH;
      const len = w * (0.78 + rand() * 0.16);
      const sway = (rand() - 0.5) * 4.4;
      const baseThick = 8.4 + rand() * 1.8;
      const shade = Math.round(218 + (rand() - 0.5) * 20);

      // 束间根部暗槽投影，强化束与束之间的视觉分割
      cCtx.fillStyle = '#4f3f2c';
      cCtx.fillRect(10, y0 - slotH * 0.5, 8, 4.5);

      // 穗束根部圆润编织结节
      cCtx.fillStyle = `rgb(${shade - 18}, ${shade - 28}, ${shade - 48})`;
      cCtx.beginPath();
      cCtx.ellipse(15, y0, 5.2, baseThick * 0.54, 0, 0, Math.PI * 2);
      cCtx.fill();
      aCtx.fillStyle = '#f4f4f4';
      aCtx.beginPath();
      aCtx.ellipse(15, y0, 5.4, baseThick * 0.56, 0, 0, Math.PI * 2);
      aCtx.fill();

      // 外缘极细暗棕投影轮廓（在斜视角下凸显每一束独立轮廓）
      cCtx.strokeStyle = 'rgba(72, 56, 36, 0.85)';
      cCtx.lineWidth = baseThick + 2.4;
      cCtx.lineCap = 'round';
      cCtx.beginPath();
      cCtx.moveTo(14, y0);
      cCtx.quadraticCurveTo(len * 0.52, y0 + sway * 0.55, len, y0 + sway);
      cCtx.stroke();

      // 穗束主色暖金米白渐变
      const cGrad = cCtx.createLinearGradient(12, y0, len, y0);
      cGrad.addColorStop(0.0, `rgb(${shade - 12}, ${shade - 22}, ${shade - 42})`);
      cGrad.addColorStop(0.45, `rgb(${Math.min(250, shade + 18)}, ${Math.min(242, shade + 8)}, ${shade - 14})`);
      cGrad.addColorStop(0.85, `rgb(${Math.min(244, shade + 10)}, ${shade - 2}, ${shade - 24})`);
      cGrad.addColorStop(1.0, `rgb(${shade - 10}, ${shade - 20}, ${shade - 40})`);
      cCtx.strokeStyle = cGrad;
      cCtx.lineWidth = baseThick;
      cCtx.lineCap = 'round';
      cCtx.beginPath();
      cCtx.moveTo(14, y0);
      cCtx.quadraticCurveTo(len * 0.52, y0 + sway * 0.55, len, y0 + sway);
      cCtx.stroke();

      // 束内 2 道柔亮丝缕高光纹理，增强手工捻绳细节
      [-0.24, 0.22].forEach((off, oi) => {
        cCtx.strokeStyle = oi === 0
          ? `rgba(255, 248, 230, 0.65)`
          : `rgba(148, 122, 82, 0.48)`;
        cCtx.lineWidth = 1.8;
        cCtx.beginPath();
        cCtx.moveTo(16, y0 + off * baseThick);
        cCtx.quadraticCurveTo(len * 0.54, y0 + sway * 0.55 + off * baseThick * 0.85, len * 0.94, y0 + sway + off * baseThick * 0.65);
        cCtx.stroke();
      });

      // Alpha：束体清晰扎实，梢端柔和羽化，束间彻底留黑透明
      const aGrad = aCtx.createLinearGradient(12, y0, len, y0);
      aGrad.addColorStop(0.0, '#f8f8f8');
      aGrad.addColorStop(0.72, '#ededed');
      aGrad.addColorStop(0.90, '#888888');
      aGrad.addColorStop(1.0, '#000000');
      aCtx.strokeStyle = aGrad;
      aCtx.lineWidth = baseThick + 0.6;
      aCtx.lineCap = 'round';
      aCtx.beginPath();
      aCtx.moveTo(14, y0);
      aCtx.quadraticCurveTo(len * 0.52, y0 + sway * 0.55, len, y0 + sway);
      aCtx.stroke();
    }

    const colTex = new THREE.CanvasTexture(colC);
    colTex.wrapS = THREE.ClampToEdgeWrapping;
    colTex.wrapT = THREE.RepeatWrapping;
    colTex.repeat.set(1, 3.5);
    colTex.anisotropy = 8;
    colTex.colorSpace = THREE.SRGBColorSpace;
    colTex.needsUpdate = true;

    const alpTex = new THREE.CanvasTexture(alpC);
    alpTex.wrapS = THREE.ClampToEdgeWrapping;
    alpTex.wrapT = THREE.RepeatWrapping;
    alpTex.repeat.set(1, 3.5);
    alpTex.anisotropy = 8;
    alpTex.needsUpdate = true;

    return { map: tracker.tex(colTex), alphaMap: tracker.tex(alpTex) };
  }

  const silkFringeTex = createSilkFringeTextures();
  const silkFringeMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(silkFringeTex.map ? { map: silkFringeTex.map } : {}),
    ...(silkFringeTex.alphaMap ? { alphaMap: silkFringeTex.alphaMap } : {}),
    color: silkFringeTex.map ? 0xfaf2e2 : 0xc4b79e,
    transparent: true,
    opacity: silkFringeTex.alphaMap ? 0.96 : 0.72,
    alphaTest: silkFringeTex.alphaMap ? 0.06 : 0.0,
    roughness: 0.92,
    metalness: 0.01,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const fringeW = 0.15;
  const fringeLen = rugD - 0.08;
  // u = 0 贴毯边（y = 0.019），u = 1 柔和垂落木地板（y = 0.006）
  const fringeStripGeo = tracker.geo(new THREE.PlaneGeometry(fringeW, fringeLen, 4, 1));
  fringeStripGeo.rotateX(-Math.PI * 0.5);
  {
    const fPos = fringeStripGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const lx = fPos.getX(i);
      const t = Math.max(0, Math.min(1, (lx + fringeW * 0.5) / fringeW)); // 0 inner -> 1 outer
      const yDrop = 0.019 * Math.pow(1 - t, 1.45) + 0.006 * (1 - Math.pow(1 - t, 1.45));
      fPos.setY(i, yDrop);
    }
    fPos.needsUpdate = true;
    fringeStripGeo.computeVertexNormals();
  }
  const fringeRight = new THREE.Mesh(fringeStripGeo, silkFringeMat);
  fringeRight.position.set(rugCx + rugW * 0.5 + fringeW * 0.5 - 0.012, 0, rugCz);
  const fringeLeft = new THREE.Mesh(fringeStripGeo, silkFringeMat);
  fringeLeft.rotation.y = Math.PI;
  fringeLeft.position.set(rugCx - rugW * 0.5 - fringeW * 0.5 + 0.012, 0, rugCz);
  floorGroup.add(fringeLeft, fringeRight);

  // 4.3 床畔雪青椭圆形编织软垫小地毯（补全同心麻花编织织锦 Canvas2D 纹理，承接床脚与棉拖鞋，告别纯色塑料圆饼！）
  function createBraidedBedsideRugTexture() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 512;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    const cx = sz * 0.5;
    const cy = sz * 0.5;

    // 柔和雪青编织底盘
    g2d.fillStyle = '#9bb8d8';
    g2d.fillRect(0, 0, sz, sz);

    // 18 道同心麻花编织环带（皇家蓝 / 冰青 / 暖米 / 香槟金交错编织质感）
    const ringColors = [
      '#1e3c82', '#264999', '#1b3574', '#3158ab',
      '#213f88', '#3c67ba', '#1d397c', '#2a4ea2',
      '#c8ab66', '#21408b', '#87aad2', '#a5c1df',
      '#7da2cc', '#c9ae6d', '#9bb9d8', '#759ac6',
      '#b2cae4', '#86a8cf',
    ];
    for (let rIdx = ringColors.length - 1; rIdx >= 0; rIdx--) {
      const rOuter = ((rIdx + 1) / ringColors.length) * (sz * 0.49);
      const rMid = ((rIdx + 0.5) / ringColors.length) * (sz * 0.49);
      g2d.fillStyle = ringColors[rIdx];
      g2d.beginPath();
      g2d.arc(cx, cy, rOuter, 0, Math.PI * 2);
      g2d.fill();

      // 编织针脚斜纹压痕
      const stitches = Math.max(24, Math.floor(rMid * 0.72));
      g2d.strokeStyle = rIdx === 8 || rIdx === 13 ? 'rgba(255, 245, 210, 0.55)' : 'rgba(12, 24, 58, 0.30)';
      g2d.lineWidth = 2.0;
      for (let s = 0; s < stitches; s++) {
        const a0 = (s / stitches) * Math.PI * 2;
        const a1 = a0 + (Math.PI * 2 / stitches) * 0.62;
        g2d.beginPath();
        g2d.moveTo(cx + Math.cos(a0) * (rMid - 5.5), cy + Math.sin(a0) * (rMid - 5.5));
        g2d.lineTo(cx + Math.cos(a1) * (rMid + 5.5), cy + Math.sin(a1) * (rMid + 5.5));
        g2d.stroke();
      }
      g2d.strokeStyle = 'rgba(232, 244, 255, 0.24)';
      g2d.lineWidth = 1.2;
      g2d.beginPath();
      g2d.arc(cx, cy, rOuter - 1.2, 0, Math.PI * 2);
      g2d.stroke();
    }

    // 中心八角淡金雪晶刺绣星芒
    g2d.strokeStyle = 'rgba(235, 206, 130, 0.72)';
    g2d.lineWidth = 2.4;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const len = k % 2 === 0 ? 48 : 30;
      g2d.beginPath();
      g2d.moveTo(cx, cy);
      g2d.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      g2d.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const braidedRugTex = createBraidedBedsideRugTexture();
  const braidedRugTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(braidedRugTex ? { map: braidedRugTex } : {}),
    color: braidedRugTex ? 0xffffff : 0x264896,
    bumpMap: cloneRepeat(tapestryBump, 4, 4),
    bumpScale: 0.020,
    roughness: 0.92,
    metalness: 0.02,
  }));

  const bedsideRugGroup = new THREE.Group();
  bedsideRugGroup.position.set(-7.15, 0.012, -0.50);
  const brOuter = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.20, 0.016, 32)), mats.snowCyanFabric);
  brOuter.scale.set(1.18, 1.0, 0.68);
  brOuter.receiveShadow = true;
  const brWovenTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.17, 36)), braidedRugTopMat);
  brWovenTop.rotation.x = -Math.PI * 0.5;
  brWovenTop.scale.set(1.18, 0.68, 1.0);
  brWovenTop.position.y = 0.010;
  brWovenTop.receiveShadow = true;
  const brGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.011, 6, 36)), mats.champagneGold);
  brGold.rotation.x = Math.PI * 0.5;
  brGold.scale.set(1.18, 0.68, 1.0);
  brGold.position.y = 0.011;
  bedsideRugGroup.add(brOuter, brWovenTop, brGold);
  floorGroup.add(bedsideRugGroup);

  // 4.4 全场所有床脚、书桌、椅子、衣柜/衣帽架、书架、壁炉、皮箱、前景家具接触阴影
  const shadowSpecs = [
    // 雕花四柱床主体 + 2 根前床柱压地阴影（随四柱床同步前移 +0.28m）
    { x: -7.30, z: -2.10, w: 3.18, d: 2.94, op: 0.46, y: 0.009, shape: 'rect' },
    { x: -8.62, z: -0.88, w: 0.46, d: 0.46, op: 0.42, y: 0.011, shape: 'oval' },
    { x: -5.98, z: -0.88, w: 0.46, d: 0.46, op: 0.42, y: 0.011, shape: 'oval' },
    // 床畔复古行李皮箱
    { x: -9.65, z: -2.75, w: 1.76, d: 0.96, op: 0.44, y: 0.009, shape: 'rect', rotY: 0.25 },
    // 床头柜（梦境沙漏座）
    { x: -5.25, z: -2.72, w: 1.42, d: 1.14, op: 0.44, y: 0.009, shape: 'rect' },
    // 双人橡木书桌整底 + 左右抽屉墩加深阴影
    { x: -2.20, z: -2.88, w: 4.02, d: 1.56, op: 0.44, y: 0.009, shape: 'rect' },
    { x: -3.52, z: -2.88, w: 1.04, d: 1.38, op: 0.42, y: 0.010, shape: 'rect' },
    { x: -0.88, z: -2.88, w: 1.04, d: 1.38, op: 0.42, y: 0.010, shape: 'rect' },
    // 两把橡木书椅（右椅同步前移 +0.08m 至 z = -2.08，与 buildDeskChair 四腿独立脚底 AO 柔和衔接）
    { x: -2.92, z: -2.20, w: 0.96, d: 0.94, op: 0.26, y: 0.008, shape: 'oval' },
    { x: -1.36, z: -2.08, w: 0.96, d: 0.94, op: 0.26, y: 0.008, shape: 'oval' },
    // 飘窗底座前缘压地阴影
    { x: 2.60,  z: -3.44, w: 5.15, d: 0.95, op: 0.40, y: 0.009, shape: 'rect' },
    // 衣帽架底座
    { x: 5.26,  z: -2.85, w: 1.12, d: 1.12, op: 0.44, y: 0.010, shape: 'oval' },
    // 雪白雕刻壁炉与炉前护网
    { x: 7.40,  z: -2.88, w: 3.35, d: 1.42, op: 0.46, y: 0.009, shape: 'rect' },
    // 高大橡木书架（同步 dorm.js 外移 +0.08m 至 x = 10.43 与微收宽至 2.30m）
    { x: 10.43, z: -3.12, w: 2.74, d: 1.16, op: 0.46, y: 0.009, shape: 'rect' },
    // 基底前景扶手椅、毛线篮、右圆边几
    { x: -9.60, z: 3.15,  w: 1.62, d: 1.52, op: 0.44, y: 0.009, shape: 'oval' },
    { x: -8.35, z: 3.25,  w: 0.88, d: 0.88, op: 0.38, y: 0.009, shape: 'oval' },
    { x: 9.55,  z: 3.12,  w: 1.18, d: 1.18, op: 0.42, y: 0.009, shape: 'oval' },
    // 中央软毯外圈柔和贴地阴影 + 床边小地毯贴地阴影（同步 +0.28m）
    { x: rugCx, z: rugCz, w: rugW + 0.56, d: rugD + 0.48, op: 0.24, y: 0.006, shape: 'rect' },
    { x: -7.15, z: -0.50, w: 2.95, d: 1.75, op: 0.24, y: 0.007, shape: 'oval' },
  ];
  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    addContactShadow(s.x, s.z, s.w, s.d, s.op, { shape: s.shape, y: s.y, rotY: s.rotY || 0 });
  }
  // 保留的后墙承重柱底阴影（严格同步 trussPostXs）
  for (let i = 0; i < trussPostXs.length; i++) {
    addContactShadow(trussPostXs[i], backZ + 0.22, 0.76, 0.64, 0.32, { shape: 'rect', y: 0.008 });
  }

  // 4.5 希尔维亚单一丝滑高斯羽化深靛蓝贴地接触阴影（纯 RGBA map 零 alphaMap 硬边、零双圆韦恩叠缝，精准贴合双靴投影基线！）
  function createUnifiedSylviaContactShadowTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    const img = g2d.createImageData(sz, sz);
    const data = img.data;
    const half = (sz - 1) * 0.5;
    // 统一横向平滑胶囊-高斯核：暗核横向均匀覆盖希尔维亚左右靴底（x ∈ [-0.36, +0.35]），四周纯高斯 × 二次窗衰减至 0，绝对零硬边零叠缝！
    const coreHalfSpanX = 0.25;
    for (let y = 0; y < sz; y++) {
      const nz = (y - half) / half; // -1..1
      for (let x = 0; x < sz; x++) {
        const nx = (x - half) / half; // -1..1
        const dx = Math.max(0, Math.abs(nx) - coreHalfSpanX) / (1.0 - coreHalfSpanX);
        const dz = nz / 0.96;
        const r = Math.hypot(dx, dz);
        let alpha = 0;
        if (r < 1.0) {
          const wnd = 1.0 - r * r;
          alpha = Math.exp(-2.85 * r * r) * wnd * wnd;
        }
        const idx = (y * sz + x) * 4;
        data[idx] = 10;
        data[idx + 1] = 16;
        data[idx + 2] = 36;
        data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
      }
    }
    g2d.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const unifiedShadowTex = createUnifiedSylviaContactShadowTex();
  const playerShadowRig = new THREE.Group();
  playerShadowRig.name = 'dorm_sylvia_unified_contact_shadow';
  // 依据角色靴底 y ≈ 0.06m 与相机俯角 dy/dz ≈ 0.34，将影心微后移 -0.075m 至双靴落地视投影正下方，彻底消除左靴下亮毯缝隙
  playerShadowRig.position.set(0.6, 0.036, 0.7 - 0.075);
  let playerShadowMat = null;
  if (unifiedShadowTex) {
    playerShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: unifiedShadowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const unifiedGeo = tracker.geo(new THREE.PlaneGeometry(1.44, 0.62));
    unifiedGeo.rotateX(-Math.PI * 0.5);
    const unifiedMesh = new THREE.Mesh(unifiedGeo, playerShadowMat);
    unifiedMesh.renderOrder = 2;
    playerShadowRig.add(unifiedMesh);
  }
  floorGroup.add(playerShadowRig);

  // ==========================================================================
  // R7. 室内飘窗斜光极细微尘（缩小 70%+ 为柔边径向微光点，彻底告别大灰菱形纸屑！）
  // ==========================================================================
  const windowShaftMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 20 : 38,
    width: 4.2,
    height: 3.4,
    depth: 3.4,
    colors: [0xfff2cc, 0xffe09e, 0xd8ecff, 0xa8d4fc],
    size: 5.2,
    opacity: 0.34,
    speed: 0.14,
    seed: 3129,
  });
  windowShaftMotes.position.set(2.45, 2.35, -1.05);
  group.add(windowShaftMotes);

  // 零 GC 动态更新循环
  const cGlazeDay = new THREE.Color(0xfff4df);
  const cGlazeDusk = new THREE.Color(0xffd29d);
  const cGlazeNight = new THREE.Color(0xbcd8ff);
  const tmpGlaze = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 1;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;

    // 1. 前景窗幔垂帘随室内微风优雅轻摆
    const draftStrength = 0.24 + wind * 0.42;
    for (let i = 0; i < swayingFabrics.length; i++) {
      const f = swayingFabrics[i];
      f.handle.sway(t * 0.85 + f.phase, draftStrength * f.amp);
    }

    // 2. 窗下暖木地坪微光泽随昼夜冷暖切换
    tmpGlaze.copy(cGlazeDay);
    if (duskF > 0.01) tmpGlaze.lerp(cGlazeDusk, duskF * 0.72);
    if (nightF > 0.01) tmpGlaze.lerp(cGlazeNight, nightF * 0.65);
    mats.woodFloorGlaze.color.copy(tmpGlaze);
    mats.woodFloorGlaze.opacity = 0.07 + sunF * 0.05 + duskF * 0.04 + nightF * 0.03;

    // 3. 接触阴影强度与希尔维亚双靴贴地柔影同步更新
    const aoScale = 0.86 + sunF * 0.14 + duskF * 0.06;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * aoScale);
    }
    const px = Number.isFinite(env.playerX) ? env.playerX : 0.6;
    const pz = Number.isFinite(env.playerZ) ? env.playerZ : 0.7;
    const onMainRug = Math.abs(px - rugCx) < rugW * 0.5 && Math.abs(pz - rugCz) < rugD * 0.5;
    const onBedsideRug = Math.hypot((px + 7.15) / 1.4, (pz + 0.50) / 0.85) < 1.0;
    playerShadowRig.position.set(px, onMainRug ? 0.036 : (onBedsideRug ? 0.030 : 0.011), pz - 0.075);
    if (playerShadowMat) {
      playerShadowMat.opacity = Math.min(0.72, 0.56 + sunF * 0.10 + duskF * 0.04);
    }

    // 4. 飘窗斜光微尘浮动
    windowShaftMotes.update(safeDt, t, env);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/dorm/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 东区宿舍 312号 (dorm) — 英雄级器物、生活烟火与原著微交互层（Props Layer · R5, R6, R7, R8）
 *
 * 严格遵循零 import、纯 LF、只增不减、零新增 PointLight、无 DOM 安全降级与 1080p 纠偏规范：
 *   0. 【1080p 纠偏·可逆替换硬圆锥火焰】：扫描基底 scenes/dorm.js 的壁炉/壁炉架烛台/吊灯硬圆锥火焰，
 *      可逆隐藏（dispose 完整复原），并在原位换装 LatheGeometry 精雕水滴柔光焰芯 + 多层暖金光晕。
 *   1. 【R5 英雄级核心细致物品景】：
 *      - 中右暖灯夜茶圆几：雕花圆茶几 + H.createTeaServiceSet 雪瓷蓝金夜茶组 + 白瓷方糖罐与袅袅茶雾
 *      - 温暖黄铜玻璃台灯与少女手账组：LatheGeometry 雕花黄铜灯座 + 暖琥珀压花琉璃罩（自发光+柔光 Halo，零 PointLight）
 *        + 摊开的蓝皮少女手账本（定制 Canvas2D 笔迹插画）+ 羽笔 + 冰蓝火漆章 + 小瓶干花
 *      - 中左诺艾儿的侦探小说书堆与借阅书单：雕花胡桃木书凳 + H.createDetailedBookstack + 定制《雾巷钟声疑案》封面
 *        + 淡雅彩色书签标签（无刺眼粉红）+ 诺艾儿手写借阅纸条（"这本很好看"）
 *      - 墙面双幅学院素描/雪景巴洛克画框（H.createOrnateFramePainting，withPointLight: false）
 *   2. 【R6 次级微细节与生活烟火气】：
 *      - 飘窗台耐寒小花盆与冰蓝干花束（H.createLayeredFoliageCluster frostBloom & snowPine，冷暖优雅和谐）+ 黄铜小单筒镜
 *      - 床尾叠放雪青针织搭毯 + 床头星纹软垫 + 衣帽架丝带挂饰
 *      - 书桌与书凳旁散落课业草稿纸（H.createGroundScatterCluster papers）与冰蓝星辰书签
 *      - 床畔摆整齐的一对室内绒面棉拖鞋 + 针织围巾
 *   3. 【R7 体积暖光微尘与动态呼吸】：台灯暖金微尘（H.createSunbeamDustMotes）、夜茶轻烟、柔光火焰与干花微摆，零每帧 GC。
 *   4. 【R8 三处原著感克制西幻 [E] 微交互】：全部距离基底 10 处交互/出口 >= 1.97m，零重叠，配柔和地面光环。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制 Canvas 贴图 0A：纯暖琥珀金径向柔光 Halo 贴图（零灰紫白雾感，边缘陡峭收净让背后深蓝菱格地毯清晰透出） */
function createWarmAmberHaloTexture(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);
  const cx = sz * 0.5;
  const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx);
  g.addColorStop(0.00, 'rgba(246, 198, 106, 0.92)');
  g.addColorStop(0.26, 'rgba(238, 166, 62, 0.52)');
  g.addColorStop(0.56, 'rgba(220, 134, 38, 0.16)');
  g.addColorStop(0.84, 'rgba(196, 106, 22, 0.03)');
  g.addColorStop(1.00, 'rgba(180, 92, 16, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  return finalizeCanvasTex(THREE, tracker, c);
}

/** 定制 Canvas 贴图 0B：前景圆桌暖琥珀压花琉璃灯罩竖褶渐层贴图（防过曝死白，保留清晰布褶/棱纹与上下暖暗渐变） */
function createAmberGlassShadeTexture(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.00, '#8d5520');
  vGrad.addColorStop(0.18, '#ca8938');
  vGrad.addColorStop(0.50, '#f2c574');
  vGrad.addColorStop(0.78, '#e6ae58');
  vGrad.addColorStop(1.00, '#88511e');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  const ribs = 18;
  const rw = w / ribs;
  for (let i = 0; i < ribs; i++) {
    const x0 = i * rw;
    const pGrad = ctx.createLinearGradient(x0, 0, x0 + rw, 0);
    pGrad.addColorStop(0.00, 'rgba(78, 42, 12, 0.38)');
    pGrad.addColorStop(0.24, 'rgba(136, 80, 24, 0.10)');
    pGrad.addColorStop(0.50, 'rgba(255, 232, 178, 0.22)');
    pGrad.addColorStop(0.76, 'rgba(136, 80, 24, 0.10)');
    pGrad.addColorStop(1.00, 'rgba(78, 42, 12, 0.38)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(x0, 0, rw + 0.5, h);
    ctx.fillStyle = 'rgba(74, 40, 12, 0.42)';
    ctx.fillRect(x0, 0, 1.4, h);
  }
  ctx.fillStyle = 'rgba(226, 184, 96, 0.80)';
  ctx.fillRect(0, 2, w, 7);
  ctx.fillRect(0, h - 9, w, 7);
  return finalizeCanvasTex(THREE, tracker, c);
}

/** 定制 Canvas 贴图 0C：藏书箱中央摊开手稿书跨页插图（温润做旧羊皮纸 + 高对比蓝墨魔法笔记 + 鎏金六芒星阵） */
function createOpenManuscriptPageTexture(THREE, tracker) {
  const w = 640;
  const h = 448;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润做旧羊皮纸底色 + 真实中缝阴影（告别惨白反光）
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.00, '#dfd0b0');
  bg.addColorStop(0.08, '#eee2c8');
  bg.addColorStop(0.45, '#f2e8d2');
  bg.addColorStop(0.50, '#ab916a');
  bg.addColorStop(0.55, '#f2e8d2');
  bg.addColorStop(0.92, '#ede0c4');
  bg.addColorStop(1.00, '#dccba8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 柔和纸纤维肌理与四角微晕
  for (let i = 0; i < 420; i++) {
    const px = (i * 89) % w;
    const py = (i * 157) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 98, 58, 0.08)' : 'rgba(255, 250, 238, 0.14)';
    ctx.fillRect(px, py, 6 + (i % 8), 1.6);
  }

  // 双层鎏金与深蓝内框
  ctx.strokeStyle = '#9a7130';
  ctx.lineWidth = 3.6;
  ctx.strokeRect(22, 22, 274, 404);
  ctx.strokeRect(344, 22, 274, 404);
  ctx.strokeStyle = 'rgba(30, 58, 138, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(30, 30, 258, 388);
  ctx.strokeRect(352, 30, 258, 388);

  // 左页：鎏金蓝底首字下沉 + 加粗清晰古典魔导手稿字行
  ctx.fillStyle = '#1b387a';
  ctx.fillRect(42, 44, 46, 46);
  ctx.strokeStyle = '#dfbd6f';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(42, 44, 46, 46);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('G', 65, 77);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#172e66';
  ctx.font = 'italic bold 20px Georgia, serif';
  ctx.fillText('Caput IV · Glacies', 98, 66);
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(98, 76);
  ctx.lineTo(272, 76);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(26, 44, 88, 0.84)';
  ctx.lineWidth = 2.8;
  for (let r = 0; r < 11; r++) {
    const ly = 110 + r * 27;
    const lw = r === 10 ? 136 : (198 + ((r * 23) % 34));
    ctx.beginPath();
    ctx.moveTo(44, ly);
    for (let x = 44; x < 44 + lw; x += 14) {
      ctx.lineTo(x + 7, ly - 3.6 + Math.sin(x * 0.22 + r) * 2.6);
      ctx.lineTo(x + 14, ly);
    }
    ctx.stroke();
  }

  // 右页：水彩冰蓝晕底 + 双环六芒星魔导图解 + 清晰批注
  const gx = 481;
  const gy = 166;
  const wash = ctx.createRadialGradient(gx, gy, 12, gx, gy, 92);
  wash.addColorStop(0, 'rgba(147, 197, 253, 0.42)');
  wash.addColorStop(0.65, 'rgba(96, 165, 250, 0.16)');
  wash.addColorStop(1, 'rgba(96, 165, 250, 0)');
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.arc(gx, gy, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(gx, gy, 80, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#9a7130';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(gx, gy, 62, 0, Math.PI * 2);
  ctx.stroke();
  // 六芒星双三角
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2.4;
  for (let p = 0; p < 2; p++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * Math.PI * 2 + p * Math.PI - Math.PI * 0.5;
      const px = gx + Math.cos(a) * 60;
      const py = gy + Math.sin(a) * 60;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.arc(gx, gy, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(26, 44, 88, 0.82)';
  ctx.lineWidth = 2.6;
  for (let r = 0; r < 5; r++) {
    const ly = 278 + r * 26;
    ctx.beginPath();
    ctx.moveTo(368, ly);
    for (let x = 368; x < 590 - (r % 2) * 34; x += 14) {
      ctx.lineTo(x + 7, ly - 3.0 + Math.cos(x * 0.21 + r) * 2.2);
      ctx.lineTo(x + 14, ly);
    }
    ctx.stroke();
  }
  return finalizeCanvasTex(THREE, tracker, c);
}

/** 定制 Canvas 贴图 ①：茶几暖灯下摊开的蓝皮魔法手账本内页（768×512 高对比复古羊皮纸 + 精致手写魔法笔记 + 双环星阵 + 风铃草水彩插画） */
function createGirlJournalSpreadTexture(THREE, tracker) {
  const w = 768;
  const h = 512;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润复古手工羊皮纸跨页底色 + 深刻中缝装订阴影（彻底告别死白空白页！）
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.00, '#dccba8');
  bg.addColorStop(0.07, '#ece0c4');
  bg.addColorStop(0.44, '#f2e8d0');
  bg.addColorStop(0.49, '#b59a72');
  bg.addColorStop(0.50, '#967c56');
  bg.addColorStop(0.51, '#b59a72');
  bg.addColorStop(0.56, '#f2e8d0');
  bg.addColorStop(0.93, '#ebdec0');
  bg.addColorStop(1.00, '#dac8a4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 细腻暖棕纤维肌理与古书边缘微晕
  for (let i = 0; i < 650; i++) {
    const px = (i * 113) % w;
    const py = (i * 197) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(132, 98, 56, 0.08)' : 'rgba(255, 248, 234, 0.14)';
    ctx.fillRect(px, py, 7 + (i % 9), 1.6);
  }

  // 左右页高对比鎏金外框 + 皇家蓝细内框 + 四角金点
  ctx.strokeStyle = '#9a712e';
  ctx.lineWidth = 4.2;
  ctx.strokeRect(24, 24, 330, 464);
  ctx.strokeRect(414, 24, 330, 464);
  ctx.strokeStyle = 'rgba(29, 64, 146, 0.50)';
  ctx.lineWidth = 2.0;
  ctx.strokeRect(34, 34, 310, 444);
  ctx.strokeRect(424, 34, 310, 444);

  [[34, 34], [344, 34], [34, 478], [344, 478], [424, 34], [734, 34], [424, 478], [734, 478]].forEach(([cx, cy]) => {
    ctx.fillStyle = '#a4782e';
    ctx.beginPath();
    ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // 左页上部：皇家蓝烫金首字下沉装饰块 + 章节抬头
  ctx.fillStyle = '#1a387c';
  ctx.fillRect(48, 50, 56, 56);
  ctx.strokeStyle = '#e2be6c';
  ctx.lineWidth = 3.0;
  ctx.strokeRect(48, 50, 56, 56);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('S', 76, 90);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#152d68';
  ctx.font = 'italic bold 22px Georgia, serif';
  ctx.fillText('Arcana · Room 312', 116, 74);
  ctx.fillStyle = '#7c4d1a';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Frost Condensation & Mana Flow', 116, 98);

  // 装饰分隔金线
  ctx.strokeStyle = '#b48234';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(48, 118);
  ctx.lineTo(330, 118);
  ctx.stroke();

  // 清晰横格线 + 加粗高对比深靛蓝手写魔法笔记（在远近机位皆清晰可读！）
  ctx.strokeStyle = 'rgba(130, 104, 72, 0.28)';
  ctx.lineWidth = 1.4;
  for (let y = 148; y <= 318; y += 28) {
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(330, y);
    ctx.stroke();
  }

  const leftWidths = [258, 272, 236, 264, 224, 250, 186];
  for (let r = 0; r < leftWidths.length; r++) {
    const ly = 144 + r * 28;
    ctx.strokeStyle = r === 2 ? '#8f2924' : '#1a346e';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(52, ly);
    for (let x = 52; x < 52 + leftWidths[r]; x += 13) {
      ctx.lineTo(x + 6.5, ly - 4.4 + Math.sin(x * 0.18 + r * 1.5) * 3.0);
      ctx.lineTo(x + 13, ly - 0.6);
    }
    ctx.stroke();
    // 重点朱红/鎏金下划线批注
    if (r === 1 || r === 4) {
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.68)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(76, ly + 6);
      ctx.lineTo(220, ly + 6);
      ctx.stroke();
    }
  }

  // 左页下方：冰蓝水彩晕染 + 双环六芒雪晶魔法阵插图 + 热茶杯线描
  const sx = 128;
  const sy = 402;
  const sigilBg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 62);
  sigilBg.addColorStop(0.0, 'rgba(96, 165, 250, 0.44)');
  sigilBg.addColorStop(0.6, 'rgba(59, 130, 246, 0.18)');
  sigilBg.addColorStop(1.0, 'rgba(59, 130, 246, 0)');
  ctx.fillStyle = sigilBg;
  ctx.beginPath();
  ctx.arc(sx, sy, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(sx, sy, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#9a712e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(sx, sy, 39, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(a) * 38, sy + Math.sin(a) * 38);
    ctx.stroke();
  }
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // 左页右下角：古典暖棕描边热茶杯与茶雾简画
  const tx = 264;
  const ty = 412;
  ctx.fillStyle = 'rgba(219, 234, 254, 0.72)';
  ctx.beginPath();
  ctx.arc(tx, ty - 6, 26, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6c421d';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(tx, ty - 6, 26, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx - 30, ty - 6);
  ctx.lineTo(tx + 30, ty - 6);
  ctx.moveTo(tx - 34, ty + 24);
  ctx.lineTo(tx + 34, ty + 24);
  ctx.stroke();
  // 袅袅茶烟曲线
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2.0;
  [-10, 6].forEach((ox) => {
    ctx.beginPath();
    ctx.moveTo(tx + ox, ty - 14);
    ctx.quadraticCurveTo(tx + ox - 8, ty - 28, tx + ox + 4, ty - 42);
    ctx.stroke();
  });

  // 右页上部：饱满水彩淡蓝底晕 + 精致彩色风铃草植物插画（高饱和清晰可读！）
  const artCx = 578;
  const artCy = 186;
  const botHalo = ctx.createRadialGradient(artCx, artCy, 16, artCx, artCy, 128);
  botHalo.addColorStop(0.0, 'rgba(147, 197, 253, 0.44)');
  botHalo.addColorStop(0.55, 'rgba(186, 230, 253, 0.22)');
  botHalo.addColorStop(1.0, 'rgba(186, 230, 253, 0.0)');
  ctx.fillStyle = botHalo;
  ctx.beginPath();
  ctx.arc(artCx, artCy, 128, 0, Math.PI * 2);
  ctx.fill();

  // 插画纤细植物标本框
  ctx.strokeStyle = 'rgba(154, 113, 46, 0.62)';
  ctx.lineWidth = 2.0;
  ctx.strokeRect(448, 52, 260, 264);

  // 翠绿弯弧双花茎与饱满嫩绿叶片
  ctx.strokeStyle = '#2f6544';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(526, 304);
  ctx.bezierCurveTo(516, 212, 558, 134, 620, 74);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(526, 298);
  ctx.bezierCurveTo(548, 236, 608, 198, 668, 152);
  ctx.stroke();

  // 4 片水彩翠绿弯叶
  const leaves = [
    [522, 254, -0.68, 34, 11],
    [548, 224, 0.56, 32, 10],
    [528, 192, -0.52, 28, 9],
    [588, 220, 0.44, 30, 10],
  ];
  leaves.forEach(([lx, ly, rot, rx, ry]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = '#48885c';
    ctx.beginPath();
    ctx.ellipse(rx * 0.6, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#245236';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  });

  // 5 朵饱满渐层蓝风铃草钟形花冠（深靛蓝描边 + 渐变宝蓝至冰蓝，一眼吸睛！）
  const bells = [
    [608, 94, 0.36, 1.15],
    [556, 126, -0.34, 1.10],
    [642, 166, 0.44, 1.12],
    [586, 184, 0.22, 1.04],
    [542, 212, -0.38, 0.96],
  ];
  for (let i = 0; i < bells.length; i++) {
    const [bx, by, rot, sc] = bells[i];
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    const fg = ctx.createLinearGradient(0, 0, 0, 38);
    fg.addColorStop(0.0, '#1e4ed8');
    fg.addColorStop(0.5, '#60a5fa');
    fg.addColorStop(1.0, '#dbeafe');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-18, 8, -22, 26, -24, 36);
    ctx.lineTo(-9, 29);
    ctx.lineTo(0, 39);
    ctx.lineTo(9, 29);
    ctx.lineTo(24, 36);
    ctx.bezierCurveTo(22, 26, 18, 8, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#17347a';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // 淡金小花蕊
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 28, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 右页下部：植物图注标题 + 清晰蓝墨魔导配方手写笔记 + 右下角冰蓝火漆印记
  ctx.fillStyle = '#17326e';
  ctx.font = 'italic bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Campanula Glacies · Specimen', 578, 344);

  ctx.strokeStyle = '#1c3772';
  ctx.lineWidth = 2.8;
  for (let r = 0; r < 4; r++) {
    const ly = 376 + r * 26;
    const endX = r === 3 ? 626 : (688 - (r % 2) * 32);
    ctx.beginPath();
    ctx.moveTo(448, ly);
    for (let x = 448; x < endX; x += 13) {
      ctx.lineTo(x + 6.5, ly - 3.8 + Math.cos(x * 0.20 + r) * 2.6);
      ctx.lineTo(x + 13, ly);
    }
    ctx.stroke();
  }

  // 右下角皇家蓝火漆小印章
  const wx = 690;
  const wy = 434;
  ctx.fillStyle = '#1e40af';
  ctx.beginPath();
  ctx.arc(wx, wy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(wx, wy, 17, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 定制 Canvas 贴图 ②：诺艾儿借来的旧侦探小说《雾巷钟声疑案》布面精装封面 */
function createDetectiveNovelCoverTexture(THREE, tracker) {
  const w = 256;
  const h = 340;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 典雅深靛青布面旧书底色（带轻微磨边质感）
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#182b4d');
  bg.addColorStop(0.55, '#1e355e');
  bg.addColorStop(1, '#12203b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 古典香槟金双线框与四角纹饰
  ctx.strokeStyle = '#dfbd6f';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // 封面中段雾夜钟楼剪影与残月
  const cx = w * 0.5;
  const moonG = ctx.createRadialGradient(cx, 124, 8, cx, 124, 62);
  moonG.addColorStop(0, 'rgba(254, 243, 199, 0.85)');
  moonG.addColorStop(0.45, 'rgba(147, 197, 253, 0.28)');
  moonG.addColorStop(1, 'rgba(24, 43, 77, 0)');
  ctx.fillStyle = moonG;
  ctx.beginPath();
  ctx.arc(cx, 124, 62, 0, Math.PI * 2);
  ctx.fill();

  // 钟楼塔影
  ctx.fillStyle = '#0d182e';
  ctx.fillRect(cx - 18, 102, 36, 86);
  ctx.beginPath();
  ctx.moveTo(cx - 24, 102);
  ctx.lineTo(cx, 54);
  ctx.lineTo(cx + 24, 102);
  ctx.closePath();
  ctx.fill();
  // 发光小钟盘
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(cx, 126, 9, 0, Math.PI * 2);
  ctx.fill();

  // 烫金放大镜与星纹徽标
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx + 24, 152, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 38, 166);
  ctx.lineTo(cx + 54, 182);
  ctx.stroke();

  // 书名与副标
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 26px "Microsoft YaHei", "PingFang SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('雾巷钟声疑案', cx, 234);

  ctx.fillStyle = '#bae6fd';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('THE MISTY BELFRY MYSTERY', cx, 266);

  ctx.fillStyle = '#e5c16b';
  ctx.font = '12px "Microsoft YaHei", serif';
  ctx.fillText('— 圣阿斯拉旧书市珍藏版 —', cx, 298);

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 定制 Canvas 贴图 ③：诺艾儿手写的魔导书单与末尾“这本很好看”借阅纸条 */
function createNoelleBooklistTexture(THREE, tracker) {
  const w = 256;
  const h = 320;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#faf3e2';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#cbb184';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // 纸条抬头
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 17px "Microsoft YaHei", serif';
  ctx.textAlign = 'center';
  ctx.fillText('诺艾儿的借阅书单', w * 0.5, 38);

  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(26, 52);
  ctx.lineTo(w - 26, 52);
  ctx.stroke();

  const entries = [
    ['1.《水系魔力流控》', '— 控水稳定用'],
    ['2.《咏唱简缩纲要》', '— 省蓝实战参考'],
    ['3.《冰霜相变初探》', '— 艾诺静室预习'],
    ['4.《风元素基础阵》', '— 附注于第42页'],
  ];
  ctx.textAlign = 'left';
  for (let i = 0; i < entries.length; i++) {
    const y = 84 + i * 44;
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 13px "Microsoft YaHei", serif';
    ctx.fillText(entries[i][0], 24, y);
    ctx.fillStyle = '#475569';
    ctx.font = '11px "Microsoft YaHei", sans-serif';
    ctx.fillText(entries[i][1], 36, y + 18);
  }

  // 虚线分隔，末尾格外醒目的侦探小说批注
  ctx.strokeStyle = 'rgba(148, 125, 92, 0.55)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(24, 254);
  ctx.lineTo(w - 24, 254);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 14px "Microsoft YaHei", serif';
  ctx.fillText('5.《雾巷钟声疑案》', 24, 278);
  ctx.fillStyle = '#2563eb';
  ctx.font = 'italic 12px "Microsoft YaHei", serif';
  ctx.fillText('    这本很好看。', 34, 298);

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 定制 Canvas 贴图 ④：书桌与书箱上带手写术式笔迹与折角阴影的课业笔记纸笺 */
function createHandwrittenStudySheetTexture(THREE, tracker, variant = 0) {
  const w = 256;
  const h = 320;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润米黄羊皮纸底色 + 折角微暗投影
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#faf3e2');
  bg.addColorStop(0.75, '#f2e6ce');
  bg.addColorStop(1, '#e6d5b4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 右下折角阴影三角
  ctx.fillStyle = 'rgba(128, 102, 72, 0.18)';
  ctx.beginPath();
  ctx.moveTo(w - 42, h);
  ctx.lineTo(w, h - 42);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fcf8ee';
  ctx.beginPath();
  ctx.moveTo(w - 38, h);
  ctx.lineTo(w, h - 38);
  ctx.lineTo(w - 38, h - 38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(160, 134, 98, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 淡雅横格与页眉标题
  ctx.strokeStyle = 'rgba(130, 114, 92, 0.22)';
  ctx.lineWidth = 1;
  for (let y = 58; y <= 278; y += 22) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(w - 22, y);
    ctx.stroke();
  }

  ctx.fillStyle = variant === 0 ? '#1e3a8a' : '#334155';
  ctx.font = 'italic bold 14px Georgia, serif';
  ctx.fillText(variant === 0 ? 'Hydro-Crystallization Notes' : 'Astral Chant Draft · 312', 22, 38);

  // 工整蓝墨手写波形字迹
  ctx.strokeStyle = variant === 0 ? 'rgba(30, 64, 138, 0.72)' : 'rgba(51, 65, 95, 0.70)';
  ctx.lineWidth = 1.6;
  const rows = variant === 0 ? 7 : 6;
  for (let r = 0; r < rows; r++) {
    const ly = 54 + r * 22;
    const endX = 165 + ((r * 37 + variant * 29) % 62);
    ctx.beginPath();
    ctx.moveTo(24, ly);
    for (let x = 24; x < endX; x += 9) {
      ctx.lineTo(x + 4.5, ly - 3 + Math.sin(x * 0.25 + r * 1.7 + variant) * 2.2);
      ctx.lineTo(x + 9, ly);
    }
    ctx.stroke();
  }

  // 下方小冰晶阵/星轨草图与红蜡/金墨批注勾画
  const gx = 82;
  const gy = 236;
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(gx, gy, 28, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(a) * 26, gy + Math.sin(a) * 26);
    ctx.stroke();
  }
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(130, 224);
  ctx.lineTo(208, 224);
  ctx.moveTo(130, 242);
  ctx.lineTo(194, 242);
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, c);
}

/**
 * 【1080p 实机审图纠偏】可逆隐藏基底 scenes/dorm.js 中的硬圆锥烛火与壁炉硬圆锥火焰，
 * 并在完全一致的世界坐标原位换装 LatheGeometry 精雕水滴柔光焰芯 + 暖金光晕（零新增 PointLight）。
 */
function upgradeBaseHardConeFlames(THREE, tracker, built, worldTex) {
  const hidden = [];
  const upgradedFlames = [];
  const container = new THREE.Group();
  container.name = 'dorm_props_sculpted_flames';

  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return { container, hidden, upgradedFlames };
  }

  built.group.updateMatrixWorld(true);
  const worldPos = new THREE.Vector3();

  // 预建柔和自然微弯火舌几何（告别死板尖圆锥）与多层次暖光材质
  const candleTeardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.020, 0.018),
    new THREE.Vector2(0.022, 0.044),
    new THREE.Vector2(0.013, 0.082),
    new THREE.Vector2(0.004, 0.114),
    new THREE.Vector2(0.001, 0.128),
  ], 12));

  // 纵向+侧缘平滑羽化渐隐火舌贴图（底部暖金饱满、中上与两侧柔化衰减至 alpha = 0，彻底告别硬剪纸三角火焰！）
  function createFeatheredFlameTexture(variant) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 128;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    g2d.clearRect(0, 0, w, h);

    const pal = variant === 'core'
      ? { c0: 'rgba(255,252,232,1.0)', c1: 'rgba(255,232,148,0.86)', c2: 'rgba(255,184,72,0.36)', c3: 'rgba(255,130,30,0.0)' }
      : variant === 'mid'
        ? { c0: 'rgba(255,236,156,0.96)', c1: 'rgba(255,176,62,0.78)', c2: 'rgba(255,112,28,0.32)', c3: 'rgba(220,64,12,0.0)' }
        : { c0: 'rgba(255,196,86,0.88)', c1: 'rgba(255,126,34,0.68)', c2: 'rgba(224,72,18,0.24)', c3: 'rgba(180,36,8,0.0)' };

    // 多段柔和有机重叠火舌云团（底腹饱满、中段微摆、顶梢自然细缕渐散，绝无直边三角剪影）
    const lobes = [
      { cx: w * 0.50, cy: h * 0.72, rx: w * 0.36, ry: h * 0.25 },
      { cx: w * 0.46, cy: h * 0.54, rx: w * 0.29, ry: h * 0.28 },
      { cx: w * 0.55, cy: h * 0.42, rx: w * 0.22, ry: h * 0.25 },
      { cx: w * 0.48, cy: h * 0.26, rx: w * 0.14, ry: h * 0.20 },
      { cx: w * 0.36, cy: h * 0.62, rx: w * 0.17, ry: h * 0.18 },
      { cx: w * 0.64, cy: h * 0.60, rx: w * 0.16, ry: h * 0.19 },
    ];
    for (let i = 0; i < lobes.length; i++) {
      const lb = lobes[i];
      g2d.save();
      g2d.translate(lb.cx, lb.cy);
      g2d.scale(lb.rx, lb.ry);
      const rg = g2d.createRadialGradient(0, 0.08, 0.04, 0, 0, 1.0);
      rg.addColorStop(0.0, pal.c0);
      rg.addColorStop(0.38, pal.c1);
      rg.addColorStop(0.74, pal.c2);
      rg.addColorStop(1.0, pal.c3);
      g2d.fillStyle = rg;
      g2d.beginPath();
      g2d.arc(0, 0, 1.0, 0, Math.PI * 2);
      g2d.fill();
      g2d.restore();
    }

    // 侧缘平滑羽化遮罩（确保 u=0 与 u=1 彻底衰减至 alpha = 0）
    g2d.globalCompositeOperation = 'destination-in';
    const horizMask = g2d.createLinearGradient(0, 0, w, 0);
    horizMask.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    horizMask.addColorStop(0.16, 'rgba(255,255,255,0.48)');
    horizMask.addColorStop(0.36, 'rgba(255,255,255,1.0)');
    horizMask.addColorStop(0.64, 'rgba(255,255,255,1.0)');
    horizMask.addColorStop(0.84, 'rgba(255,255,255,0.48)');
    horizMask.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g2d.fillStyle = horizMask;
    g2d.fillRect(0, 0, w, h);

    // 纵向渐隐遮罩（底部暖金饱满柔和收根，中上至顶梢平滑衰减至 alpha = 0）
    const vertMask = g2d.createLinearGradient(0, 0, 0, h);
    vertMask.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    vertMask.addColorStop(0.14, 'rgba(255,255,255,0.18)');
    vertMask.addColorStop(0.38, 'rgba(255,255,255,0.74)');
    vertMask.addColorStop(0.68, 'rgba(255,255,255,1.0)');
    vertMask.addColorStop(0.90, 'rgba(255,255,255,0.82)');
    vertMask.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g2d.fillStyle = vertMask;
    g2d.fillRect(0, 0, w, h);

    g2d.globalCompositeOperation = 'source-over';
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 三片微拱 S 形立体交叉羽化火舌（每片独立 [0,1]×[0,1] UV，任何视角皆柔滑丰盈零硬边）
  function makeCurvedFlameGeo(rad, h, bend, segs = 12) {
    const uSegs = 8;
    const vSegs = Math.max(8, segs);
    const bladeAngles = [0, 0.56, -0.56];
    const bladeScales = [
      { w: 1.00, h: 1.00, b: 1.00 },
      { w: 0.88, h: 0.90, b: -0.78 },
      { w: 0.84, h: 0.85, b: 0.72 },
    ];
    const positions = [];
    const uvs = [];
    const indices = [];
    let vOffset = 0;

    for (let bi = 0; bi < bladeAngles.length; bi++) {
      const ang = bladeAngles[bi];
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const bs = bladeScales[bi];
      const halfW = rad * 1.25 * bs.w;
      const bh = h * bs.h;
      const bb = bend * bs.b;

      for (let iy = 0; iy <= vSegs; iy++) {
        const v = iy / vSegs;
        // 底部圆润微收、中腹饱满、上方柔和收窄配合贴图羽化
        const widthEnv = Math.sin(Math.pow(v, 0.62) * Math.PI) * 0.88 + (1 - v) * 0.24;
        const swayX = Math.sin(v * Math.PI * 1.45 + bi * 1.1) * bb * v;
        const swayZ = Math.cos(v * Math.PI + bi * 0.9) * bb * 0.30 * v;
        for (let ix = 0; ix <= uSegs; ix++) {
          const u = ix / uSegs;
          const lu = (u - 0.5) * 2.0; // -1..1
          const lx = lu * halfW * Math.max(0.18, widthEnv) + swayX;
          const cupZ = Math.cos(lu * Math.PI * 0.5) * rad * 0.24 * (1 - v * 0.55) + swayZ;
          const rx = lx * ca + cupZ * sa;
          const rz = -lx * sa + cupZ * ca;
          positions.push(rx, v * bh, rz);
          uvs.push(u, v);
        }
      }
      const rowStride = uSegs + 1;
      for (let iy = 0; iy < vSegs; iy++) {
        for (let ix = 0; ix < uSegs; ix++) {
          const a = vOffset + iy * rowStride + ix;
          const b = a + 1;
          const c = a + rowStride;
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }
      vOffset += (vSegs + 1) * rowStride;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  const hearthFlameOuterGeo = makeCurvedFlameGeo(0.24, 0.84, 0.085, 12);
  const hearthFlameMidGeo = makeCurvedFlameGeo(0.17, 0.66, -0.062, 10);
  const hearthFlameCoreGeo = makeCurvedFlameGeo(0.11, 0.46, 0.040, 10);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const hearthOuterTex = createFeatheredFlameTexture('outer');
  const hearthMidTex = createFeatheredFlameTexture('mid');
  const hearthCoreTex = createFeatheredFlameTexture('core');

  const candleCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
    transparent: true,
    opacity: 0.94,
  }));
  const candleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd278,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(hearthOuterTex ? { map: hearthOuterTex } : {}),
    color: hearthOuterTex ? 0xffffff : 0xff8a2b,
    transparent: true,
    opacity: hearthOuterTex ? 0.62 : 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const hearthMidMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(hearthMidTex ? { map: hearthMidTex } : {}),
    color: hearthMidTex ? 0xffffff : 0xffb848,
    transparent: true,
    opacity: hearthMidTex ? 0.72 : 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const hearthCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(hearthCoreTex ? { map: hearthCoreTex } : {}),
    color: hearthCoreTex ? 0xffffff : 0xfff4c4,
    transparent: true,
    opacity: hearthCoreTex ? 0.82 : 0.74,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const hearthHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xff9a42,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const swappedMaterials = [];
  const darkEmberOverrideMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a0c08,
    emissive: 0x8a1c04,
    emissiveIntensity: 0.42,
    roughness: 0.96,
    metalness: 0.0,
  }));

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry) return;

    // 0. 可逆压暗壁炉膛自带亮橘 emberBed（防止未覆盖时出现荧光亮橘煎蛋片，dispose 时 100% 还原原材质）
    if (obj.geometry.type === 'DodecahedronGeometry' && obj.material && obj.material.isMeshStandardMaterial) {
      const r = obj.geometry.parameters && obj.geometry.parameters.radius;
      if (r && r >= 0.25) {
        obj.getWorldPosition(worldPos);
        if (Math.abs(worldPos.x - 7.4) < 0.8 && worldPos.y < 0.55 && Math.abs(worldPos.z - (-2.93)) < 0.7) {
          swappedMaterials.push({ obj, prevMaterial: obj.material });
          obj.material = darkEmberOverrideMat;
        }
      }
      return;
    }

    if (obj.geometry.type !== 'ConeGeometry') return;
    if (!obj.material || !obj.material.isMeshBasicMaterial) return;

    obj.getWorldPosition(worldPos);
    const params = obj.geometry.parameters || {};
    const radius = params.radius || 0;
    const height = params.height || 0;

    // 1. 壁炉硬圆锥火焰 -> 三层柔和摇曳火舌与暖炭柔光晕
    if (Math.abs(worldPos.x - 7.4) < 0.8 && worldPos.y < 1.1 && Math.abs(worldPos.z - (-2.85)) < 0.7 && radius >= 0.12) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;

      const fg = new THREE.Group();
      fg.position.set(worldPos.x, worldPos.y - height * 0.40, worldPos.z);
      const scaleK = Math.max(0.56, Math.min(1.05, radius / 0.25));
      const outer = new THREE.Mesh(hearthFlameOuterGeo, hearthOuterMat);
      outer.scale.set(scaleK, scaleK * 1.02, scaleK * 0.86);
      const mid = new THREE.Mesh(hearthFlameMidGeo, hearthMidMat);
      mid.position.set(0.015, 0.02, 0.02);
      mid.scale.set(scaleK * 0.94, scaleK * 0.96, scaleK * 0.86);
      const core = new THREE.Mesh(hearthFlameCoreGeo, hearthCoreMat);
      core.position.set(-0.01, 0.03, 0.03);
      core.scale.set(scaleK * 0.88, scaleK * 0.90, scaleK * 0.84);
      const halo = new THREE.Sprite(hearthHaloMat);
      halo.position.y = 0.26 * scaleK;
      halo.scale.set(1.08 * scaleK, 1.12 * scaleK, 1);
      fg.add(outer, mid, core, halo);
      container.add(fg);
      upgradedFlames.push({ group: fg, outer, mid, core, kind: 'hearth', phase: upgradedFlames.length * 1.9, baseScale: scaleK });
      return;
    }

    // 2. 壁炉架蜡烛焰与拱顶吊灯蜡烛焰（小硬圆锥：radius <= 0.065, height <= 0.20）
    if (radius > 0.01 && radius <= 0.065 && height <= 0.20) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;

      const cg = new THREE.Group();
      cg.position.set(worldPos.x, worldPos.y - height * 0.42, worldPos.z);
      const drop = new THREE.Mesh(candleTeardropGeo, candleCoreMat);
      const halo = new THREE.Sprite(candleHaloMat);
      halo.position.y = 0.065;
      halo.scale.set(0.32, 0.32, 1);
      cg.add(drop, halo);
      container.add(cg);
      upgradedFlames.push({ group: cg, outer: drop, mid: null, core: null, kind: 'candle', phase: upgradedFlames.length * 1.37, baseScale: 1.0 });
    }
  });

  // 叠加一层呼吸羽化炭床暖红底光贴图（随火焰轻柔起伏，dispose 完整回收）
  const emberBaseGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xd94414,
    transparent: true,
    opacity: glowTex ? 0.34 : 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberBaseGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.12, 0.58)), emberBaseGlowMat);
  emberBaseGlow.rotation.x = -Math.PI * 0.5;
  emberBaseGlow.position.set(7.4, 0.184, -2.93);
  container.add(emberBaseGlow);

  return { container, hidden, swappedMaterials, upgradedFlames, emberBaseGlowMat };
}

/**
 * 构建 R5 英雄级器物 ①：
 * 暖灯夜茶雕花圆茶几 + 雪瓷夜茶组（H.createTeaServiceSet）+ LatheGeometry 黄铜压花琉璃台灯 + 少女手账组
 */
function buildNightTeaAndJournalNook(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.66,
    d: 1.66,
    opacity: 0.44,
    y: 0.009,
    shape: 'oval',
  }));

  // 1. 雕花胡桃木与香槟金镶边圆茶几（LatheGeometry 车旋立柱 + 三足卷草脚 + 倒角圆桌面）
  const tableH = 0.62;
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.05),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.105, 0.34),
    new THREE.Vector2(0.062, 0.46),
    new THREE.Vector2(0.13, 0.56),
    new THREE.Vector2(0.16, 0.59),
  ];
  const pedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 16)), mats.walnut);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  root.add(pedestal);

  // 三足雕花爪脚
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.09, 0.15, Math.sin(a) * 0.09),
      new THREE.Vector3(Math.cos(a) * 0.26, 0.10, Math.sin(a) * 0.26),
      new THREE.Vector3(Math.cos(a) * 0.40, 0.03, Math.sin(a) * 0.40),
    ]);
    root.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 10, 0.026, 7, false)), mats.walnut));
    const footCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), mats.brass);
    footCap.position.set(Math.cos(a) * 0.40, 0.028, Math.sin(a) * 0.40);
    root.add(footCap);
  }

  // 倒角圆桌面 + 香槟金外滚边
  const topSlab = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.66, 0.63, 0.055, 28)), mats.warmOak);
  topSlab.position.y = tableH - 0.025;
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  const topRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.655, 0.015, 8, 32)), mats.gold);
  topRim.rotation.x = Math.PI * 0.5;
  topRim.position.y = tableH - 0.018;
  root.add(topSlab, topRim);

  // 2. 雪瓷蓝金夜茶组（禁用粗大麦圈点蕾丝，换装 512px 高精镂空扇贝花卉蕾丝 CanvasTexture 桌垫！）
  function createScallopedFloralLaceDoilyTexture() {
    const sz = 512;
    const c = makeSafeCanvas(sz, sz);
    if (!c) return null;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    const cx = sz * 0.5;
    const cy = sz * 0.5;
    g2d.clearRect(0, 0, sz, sz);

    // 1. 细腻外沿 36 瓣双层镂空扇贝蕾丝滚边（细密丝线勾弧，绝无粗大麦圈圆洞！）
    const scallops = 36;
    const outerR = 232;
    const midR = 198;
    const innerR = 148;

    // 外圈轻盈薄纱底晕（柔和承托细花边，alphaTest 后边缘纤细通透）
    const laceFill = g2d.createRadialGradient(cx, cy, innerR - 8, cx, cy, outerR + 10);
    laceFill.addColorStop(0.0, 'rgba(250, 246, 238, 0.96)');
    laceFill.addColorStop(0.20, 'rgba(248, 244, 236, 0.42)');
    laceFill.addColorStop(0.75, 'rgba(248, 245, 240, 0.24)');
    laceFill.addColorStop(1.0, 'rgba(248, 245, 240, 0.0)');
    g2d.fillStyle = laceFill;
    g2d.beginPath();
    g2d.arc(cx, cy, outerR + 8, 0, Math.PI * 2);
    g2d.fill();

    // 纤细菱格手工蕾丝网底（十字细纱线，在 [innerR, outerR - 8] 环形区域内）
    g2d.save();
    g2d.beginPath();
    g2d.arc(cx, cy, outerR - 6, 0, Math.PI * 2);
    g2d.arc(cx, cy, innerR, 0, Math.PI * 2, true);
    g2d.clip();
    g2d.strokeStyle = 'rgba(252, 248, 240, 0.48)';
    g2d.lineWidth = 1.4;
    for (let k = -sz; k <= sz * 2; k += 16) {
      g2d.beginPath();
      g2d.moveTo(k, 0);
      g2d.lineTo(k + sz, sz);
      g2d.stroke();
      g2d.beginPath();
      g2d.moveTo(k, sz);
      g2d.lineTo(k + sz, 0);
      g2d.stroke();
    }
    g2d.restore();

    // 12 朵细腻八瓣蕾丝小花团锦与卷藤花环（围绕中环均匀刺绣）
    const rosettes = 12;
    for (let i = 0; i < rosettes; i++) {
      const a = (i / rosettes) * Math.PI * 2;
      const fx = cx + Math.cos(a) * ((innerR + outerR) * 0.5 - 2);
      const fy = cy + Math.sin(a) * ((innerR + outerR) * 0.5 - 2);
      g2d.save();
      g2d.translate(fx, fy);
      g2d.rotate(a);
      g2d.fillStyle = 'rgba(253, 250, 244, 0.88)';
      g2d.strokeStyle = 'rgba(214, 192, 146, 0.55)';
      g2d.lineWidth = 1.2;
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        g2d.beginPath();
        g2d.ellipse(Math.cos(pa) * 12, Math.sin(pa) * 12, 9.5, 4.6, pa, 0, Math.PI * 2);
        g2d.fill();
        g2d.stroke();
      }
      g2d.fillStyle = 'rgba(226, 200, 142, 0.78)';
      g2d.beginPath();
      g2d.arc(0, 0, 4.2, 0, Math.PI * 2);
      g2d.fill();
      g2d.restore();
    }

    // 36 瓣精致纤细扇贝弧线花边 + 微小皮科针脚（Picot Edge）
    g2d.strokeStyle = 'rgba(255, 252, 246, 0.95)';
    g2d.lineWidth = 3.2;
    g2d.beginPath();
    for (let i = 0; i < scallops; i++) {
      const a0 = (i / scallops) * Math.PI * 2;
      const aMid = ((i + 0.5) / scallops) * Math.PI * 2;
      const a1 = ((i + 1) / scallops) * Math.PI * 2;
      const x0 = cx + Math.cos(a0) * (outerR - 6);
      const y0 = cy + Math.sin(a0) * (outerR - 6);
      const xc = cx + Math.cos(aMid) * (outerR + 24);
      const yc = cy + Math.sin(aMid) * (outerR + 24);
      const x1 = cx + Math.cos(a1) * (outerR - 6);
      const y1 = cy + Math.sin(a1) * (outerR - 6);
      if (i === 0) g2d.moveTo(x0, y0);
      g2d.quadraticCurveTo(xc, yc, x1, y1);
    }
    g2d.closePath();
    g2d.stroke();

    // 扇贝内弧第二层香槟金细绣线 + 皮科珍珠小点
    g2d.strokeStyle = 'rgba(220, 194, 134, 0.68)';
    g2d.lineWidth = 1.6;
    g2d.beginPath();
    for (let i = 0; i < scallops; i++) {
      const a0 = (i / scallops) * Math.PI * 2;
      const aMid = ((i + 0.5) / scallops) * Math.PI * 2;
      const a1 = ((i + 1) / scallops) * Math.PI * 2;
      const x0 = cx + Math.cos(a0) * (outerR - 14);
      const y0 = cy + Math.sin(a0) * (outerR - 14);
      const xc = cx + Math.cos(aMid) * (outerR + 10);
      const yc = cy + Math.sin(aMid) * (outerR + 10);
      const x1 = cx + Math.cos(a1) * (outerR - 14);
      const y1 = cy + Math.sin(a1) * (outerR - 14);
      if (i === 0) g2d.moveTo(x0, y0);
      g2d.quadraticCurveTo(xc, yc, x1, y1);
    }
    g2d.closePath();
    g2d.stroke();

    // 中央温润雪瓷亚麻圆芯 + 精细淡金与冰蓝双层锁边刺绣
    const coreG = g2d.createRadialGradient(cx, cy, 12, cx, cy, innerR);
    coreG.addColorStop(0.0, 'rgba(253, 250, 244, 0.96)');
    coreG.addColorStop(0.84, 'rgba(246, 242, 234, 0.94)');
    coreG.addColorStop(1.0, 'rgba(238, 234, 224, 0.90)');
    g2d.fillStyle = coreG;
    g2d.beginPath();
    g2d.arc(cx, cy, innerR, 0, Math.PI * 2);
    g2d.fill();

    g2d.strokeStyle = 'rgba(214, 186, 120, 0.72)';
    g2d.lineWidth = 2.4;
    g2d.beginPath();
    g2d.arc(cx, cy, innerR - 4, 0, Math.PI * 2);
    g2d.stroke();
    g2d.strokeStyle = 'rgba(148, 184, 232, 0.45)';
    g2d.lineWidth = 1.6;
    g2d.beginPath();
    g2d.arc(cx, cy, innerR - 18, 0, Math.PI * 2);
    g2d.stroke();

    // 中央精致雪晶刺绣细纹
    g2d.strokeStyle = 'rgba(214, 186, 120, 0.44)';
    g2d.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g2d.beginPath();
      g2d.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
      g2d.lineTo(cx + Math.cos(a) * (innerR - 24), cy + Math.sin(a) * (innerR - 24));
      g2d.stroke();
    }
    // 外沿环绕细丝弧稳定边界（midR）
    g2d.strokeStyle = 'rgba(250, 246, 238, 0.65)';
    g2d.lineWidth = 1.6;
    g2d.beginPath();
    g2d.arc(cx, cy, midR, 0, Math.PI * 2);
    g2d.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const fineDoilyTex = createScallopedFloralLaceDoilyTexture();
  if (fineDoilyTex) {
    const fineDoilyGeo = tracker.geo(new THREE.PlaneGeometry(0.98 * 0.72, 0.76 * 0.72));
    fineDoilyGeo.rotateX(-Math.PI * 0.5);
    const fineDoilyMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: fineDoilyTex,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.90,
      metalness: 0.01,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const fineDoilyMesh = new THREE.Mesh(fineDoilyGeo, fineDoilyMat);
    fineDoilyMesh.position.set(-0.20, tableH + 0.005, -0.04);
    fineDoilyMesh.rotation.y = 0.28;
    root.add(fineDoilyMesh);
  }

  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.72,
    includeStand: true,
    cups: 2,
    laceDoily: false,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  teaSet.position.set(-0.20, tableH + 0.002, -0.04);
  teaSet.rotation.y = 0.28;
  root.add(teaSet);

  // 增补白瓷雕花方糖罐与银糖夹
  const sugarJarProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.052, 0.036),
    new THREE.Vector2(0.046, 0.078),
    new THREE.Vector2(0.032, 0.095),
    new THREE.Vector2(0.002, 0.102),
  ];
  const sugarJar = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(sugarJarProfile, 14)), mats.porcelain);
  sugarJar.position.set(-0.38, tableH + 0.003, 0.22);
  const sugarKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.012, 8, 8)), mats.gold);
  sugarKnob.position.set(-0.38, tableH + 0.112, 0.22);
  root.add(sugarJar, sugarKnob);

  // 额外细腻袅袅上升的夜茶柔雾微粒（交互时温柔升腾）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const extraSteam = [];
  if (glowTex) {
    for (let i = 0; i < 6; i++) {
      const sm = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: i < 4 ? 0xf2f8ff : 0xfef3c7,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(sm);
      sp.position.set(-0.24 + (i % 2) * 0.14, tableH + 0.18, 0.06);
      root.add(sp);
      extraSteam.push({
        sp,
        mat: sm,
        ox: -0.24 + (i % 2) * 0.14,
        oz: 0.04 + (i % 3 - 1) * 0.06,
        phase: (i / 6) * Math.PI * 2,
        age: i / 6,
      });
    }
  }

  // 3. 英雄级温暖黄铜压花琉璃台灯（LatheGeometry 雕花灯座 + 暖琥珀压花琉璃灯罩 + 柔光 Halo，零 PointLight）
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0.24, tableH + 0.002, -0.24);
  root.add(lampGroup);

  const lampBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.105, 0.026),
    new THREE.Vector2(0.065, 0.056),
    new THREE.Vector2(0.026, 0.095),
    new THREE.Vector2(0.038, 0.17),
    new THREE.Vector2(0.022, 0.25),
    new THREE.Vector2(0.048, 0.30),
    new THREE.Vector2(0.020, 0.33),
  ];
  const lampStand = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lampBaseProfile, 18)), mats.brass);
  lampStand.castShadow = true;
  lampGroup.add(lampStand);

  const shadeProfile = [
    new THREE.Vector2(0.165, 0.28),
    new THREE.Vector2(0.158, 0.33),
    new THREE.Vector2(0.132, 0.41),
    new THREE.Vector2(0.088, 0.47),
    new THREE.Vector2(0.040, 0.50),
  ];
  const amberShadeTex = createAmberGlassShadeTexture(THREE, tracker);
  const amberShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...(amberShadeTex ? { map: amberShadeTex, emissiveMap: amberShadeTex } : {}),
    color: 0xf0d29a,
    emissive: new THREE.Color(0xebb55c),
    emissiveIntensity: 1.06,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.72,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  }));
  const shadeMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(shadeProfile, 18)), amberShadeMat);
  shadeMesh.name = 'table_lamp_shade';
  const shadeRimBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.007, 8, 24)), mats.gold);
  shadeRimBot.rotation.x = Math.PI * 0.5;
  shadeRimBot.position.y = 0.28;
  const shadeFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), mats.gold);
  shadeFinial.scale.set(0.85, 1.45, 0.85);
  shadeFinial.position.y = 0.525;
  const bulbCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf5cf82 }));
  const bulbCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 10, 8)), bulbCoreMat);
  bulbCore.position.y = 0.36;
  lampGroup.add(shadeMesh, shadeRimBot, shadeFinial, bulbCore);

  // 压花琉璃罩上 6 条纤细香槟金筋肋
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.166, 0.28, Math.sin(a) * 0.166),
      new THREE.Vector3(Math.cos(a) * 0.135, 0.40, Math.sin(a) * 0.135),
      new THREE.Vector3(Math.cos(a) * 0.042, 0.50, Math.sin(a) * 0.042),
    ]);
    lampGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 8, 0.004, 5, false)), mats.gold));
  }

  let lampHalo = null;
  let lampHaloMat = null;
  const warmHaloTex = createWarmAmberHaloTexture(THREE, tracker) || glowTex;
  if (warmHaloTex) {
    lampHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: warmHaloTex,
      color: 0xf2b64e,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    lampHalo = new THREE.Sprite(lampHaloMat);
    lampHalo.name = 'table_lamp_halo';
    lampHalo.position.set(0, 0.38, 0.01);
    lampHalo.scale.set(0.74, 0.74, 1);
    lampGroup.add(lampHalo);
  }

  // 4. 摊开的蓝皮少女手账本 + 象牙羽笔 + 冰蓝火漆章 + 小瓶干花
  const journalRig = new THREE.Group();
  journalRig.position.set(0.18, tableH + 0.006, 0.22);
  journalRig.rotation.y = -0.34;
  root.add(journalRig);

  const coverW = 0.19;
  const coverD = 0.26;
  for (const side of [-1, 1]) {
    const board = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(coverW, 0.010, coverD)), mats.royalBlueLeather);
    board.position.set(side * (coverW * 0.5 + 0.004), 0.008, 0);
    board.rotation.z = -side * 0.05;
    journalRig.add(board);
  }
  const spreadGeo = tracker.geo(new THREE.PlaneGeometry(coverW * 1.92, coverD * 0.92, 16, 4));
  spreadGeo.rotateX(-Math.PI * 0.5);
  const sPos = spreadGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const ht = Math.abs(x) / (coverW * 0.96);
    sPos.setY(i, 0.016 + Math.sin(ht * Math.PI) * 0.018 + ht * 0.005);
  }
  sPos.needsUpdate = true;
  spreadGeo.computeVertexNormals();

  const journalTex = createGirlJournalSpreadTexture(THREE, tracker);
  const journalSpreadMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(journalTex ? { map: journalTex, emissiveMap: journalTex } : {}),
    color: journalTex ? 0xf5efe2 : 0xe9dbc0,
    emissive: new THREE.Color(0xffe0a8),
    emissiveIntensity: 0.05,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  }));
  const journalSpreadMesh = new THREE.Mesh(spreadGeo, journalSpreadMat);
  journalSpreadMesh.name = 'tea_table_journal_pages';
  journalRig.add(journalSpreadMesh);

  // 冰蓝丝带书签
  const jRibbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.018, 0.02),
    new THREE.Vector3(0.02, 0.022, 0.13),
    new THREE.Vector3(0.05, 0.006, 0.19),
  ]);
  journalRig.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(jRibbonCurve, 10, 0.0045, 5, false)), mats.iceBlue));

  // 柔滑一体化象牙白天鹅羽毛笔平卧手账右下方桌面（同轴柔弧羽轴 + 圆润羽片 + 迷你黄铜笔尖，零悬空且与火漆章留足间距！）
  const journalQuillGroup = new THREE.Group();
  journalQuillGroup.position.set(0.085, 0.004, 0.148);
  journalQuillGroup.rotation.set(0.0, 0.10, 0.0);
  const jqCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.085, 0.002, 0.0),
    new THREE.Vector3(-0.015, 0.007, -0.006),
    new THREE.Vector3(0.065, 0.014, -0.010),
    new THREE.Vector3(0.135, 0.020, -0.004),
  ]);
  const jqShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(jqCurve, 14, 0.0028, 6, false)), mats.creamFeather);
  const jqNib = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.0034, 0.022, 6)), mats.brass);
  jqNib.rotation.z = Math.PI * 0.5;
  jqNib.position.set(-0.095, 0.002, 0.0);
  // 顺着羽轴平滑舒展的流线羽片（零尖刺倒钩、零脱节角度）
  const jqVaneShape = new THREE.Shape();
  jqVaneShape.moveTo(-0.010, 0.0);
  jqVaneShape.bezierCurveTo(0.028, 0.022, 0.098, 0.024, 0.142, 0.002);
  jqVaneShape.bezierCurveTo(0.098, -0.018, 0.028, -0.016, -0.010, 0.0);
  const jqVaneGeo = tracker.geo(new THREE.ShapeGeometry(jqVaneShape, 14));
  jqVaneGeo.rotateX(-Math.PI * 0.5);
  const jvPos = jqVaneGeo.attributes.position;
  for (let i = 0; i < jvPos.count; i++) {
    const vx = jvPos.getX(i);
    const vz = jvPos.getZ(i);
    const t = Math.max(0, Math.min(1, (vx + 0.010) / 0.152));
    // 紧贴羽轴弧度自然微拱，边缘微翘如真实鹅毛
    const archY = 0.006 + t * 0.014 + Math.abs(vz) * 0.18;
    const curveZ = -Math.sin(t * Math.PI) * 0.009;
    jvPos.setY(i, archY);
    jvPos.setZ(i, vz + curveZ);
  }
  jvPos.needsUpdate = true;
  jqVaneGeo.computeVertexNormals();
  const jqVaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6f0e4,
    roughness: 0.84,
    metalness: 0.01,
    side: THREE.DoubleSide,
  }));
  const jqVane = new THREE.Mesh(jqVaneGeo, jqVaneMat);
  journalQuillGroup.add(jqShaft, jqNib, jqVane);
  journalRig.add(journalQuillGroup);

  // 冰蓝火漆印章（黄铜雕柄 + 冰蓝腊印台，微挪留足 1.3x 风铃草花瓶呼吸间距）
  const sealGroup = new THREE.Group();
  sealGroup.position.set(0.46, tableH + 0.004, 0.15);
  const sealWax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.012, 12)), mats.iceBlue);
  sealWax.position.y = 0.006;
  const sealHandle = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.012),
    new THREE.Vector2(0.022, 0.016),
    new THREE.Vector2(0.011, 0.042),
    new THREE.Vector2(0.018, 0.078),
    new THREE.Vector2(0.002, 0.095),
  ], 10)), mats.brass);
  sealGroup.add(sealWax, sealHandle);
  root.add(sealGroup);

  // 精致晶透小玻璃瓶 × 弯弧细茎多瓣星形蓝色铃兰/风铃草花束（整体放大 1.3×，加密 6 枝花茎、16+ 朵星形花与饱满花苞及 6 片双层拱弯嫩叶，零 transmission！）
  const vialGroup = new THREE.Group();
  vialGroup.name = 'table_bellflower_vase';
  vialGroup.position.set(0.43, tableH + 0.002, -0.05);
  vialGroup.scale.setScalar(1.3);

  // 1. 古典细颈圆腹晶透小玻璃花瓶（透明高光清漆玻璃材质，零透射开销）
  const crystalVaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f4ff,
    roughness: 0.05,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 0.96,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const vaseWaterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2e6ff,
    roughness: 0.08,
    metalness: 0.02,
    clearcoat: 0.95,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  }));
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.027, 0.000),
    new THREE.Vector2(0.032, 0.012),
    new THREE.Vector2(0.037, 0.036),
    new THREE.Vector2(0.034, 0.062),
    new THREE.Vector2(0.020, 0.084),
    new THREE.Vector2(0.013, 0.098),
    new THREE.Vector2(0.015, 0.110),
    new THREE.Vector2(0.021, 0.118),
  ];
  const vialGlass = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 20)), crystalVaseMat);
  const vialBaseDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.027, 0.009, 18)), vaseWaterMat);
  vialBaseDisc.position.y = 0.005;
  const vialWater = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.031, 0.029, 0.048, 16)), vaseWaterMat);
  vialWater.position.y = 0.032;
  const vialLipRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.021, 0.0018, 6, 20)), crystalVaseMat);
  vialLipRim.rotation.x = Math.PI * 0.5;
  vialLipRim.position.y = 0.118;
  // 瓶颈纤细香槟金丝绳环与迷你结
  const neckRibbon = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.0145, 0.0020, 6, 16)), mats.gold);
  neckRibbon.rotation.x = Math.PI * 0.5;
  neckRibbon.position.y = 0.097;
  vialGroup.add(vialBaseDisc, vialWater, vialGlass, vialLipRim, neckRibbon);

  // 2. 6 枝弯弧细茎 + 双色多瓣星形风铃草花朵 + 饱满水滴形含苞花蕾 + 6 片双层拱弯嫩叶
  const floralBouquetGroup = new THREE.Group();
  vialGroup.add(floralBouquetGroup);

  const starPetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x8ec5ff,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 0.20,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.55,
    side: THREE.DoubleSide,
  }));
  const starPetalDeepMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x5c9df7,
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 0.18,
    roughness: 0.30,
    metalness: 0.02,
    clearcoat: 0.55,
    side: THREE.DoubleSide,
  }));
  const calyxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ea87a,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  const softLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x45855c,
    roughness: 0.70,
    side: THREE.DoubleSide,
  }));
  const freshLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5d9d70,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  const goldenStamenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: new THREE.Color(0xeab308),
    emissiveIntensity: 0.26,
    roughness: 0.45,
  }));

  // 精雕单瓣外卷星形花瓣几何（5 瓣环绕构成更饱满的星形风铃草花朵）
  const rawPetalGeo = new THREE.PlaneGeometry(0.013, 0.025, 4, 6);
  const petPos = rawPetalGeo.attributes.position;
  for (let i = 0; i < petPos.count; i++) {
    const px = petPos.getX(i);
    const py = petPos.getY(i) + 0.0125; // 0..0.025
    const u = Math.max(0, Math.min(1, py / 0.025));
    const wScale = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const cupZ = Math.sin(u * Math.PI) * 0.0030 + Math.pow(u, 2.2) * 0.0095;
    petPos.setXYZ(i, px * wScale, py, cupZ);
  }
  petPos.needsUpdate = true;
  rawPetalGeo.computeVertexNormals();
  const starPetalGeo = tracker.geo(rawPetalGeo);

  // 精雕淡绿尖星形萼片几何（5 瓣交错托于花冠基部）
  const rawSepalGeo = new THREE.PlaneGeometry(0.0062, 0.0115, 2, 3);
  const sepPos = rawSepalGeo.attributes.position;
  for (let i = 0; i < sepPos.count; i++) {
    const sx = sepPos.getX(i);
    const sy = sepPos.getY(i) + 0.00575;
    const u = Math.max(0, Math.min(1, sy / 0.0115));
    const wScale = Math.max(0.05, 1.0 - u * 0.92);
    sepPos.setXYZ(i, sx * wScale, sy, u * 0.0042);
  }
  sepPos.needsUpdate = true;
  rawSepalGeo.computeVertexNormals();
  const starSepalGeo = tracker.geo(rawSepalGeo);
  const flowerStamenGeo = tracker.geo(new THREE.SphereGeometry(0.0036, 6, 6));
  // 饱满水滴形风铃草花苞几何（取代瘦小圆锥）
  const plumpBudGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.000),
    new THREE.Vector2(0.0042, 0.003),
    new THREE.Vector2(0.0076, 0.008),
    new THREE.Vector2(0.0068, 0.013),
    new THREE.Vector2(0.0034, 0.0175),
    new THREE.Vector2(0.0008, 0.020),
  ], 10));

  function buildStarBellflower(sc, useDeep = false) {
    const fg = new THREE.Group();
    const pMat = useDeep ? starPetalDeepMat : starPetalMat;
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const pPivot = new THREE.Group();
      pPivot.rotation.y = ang;
      const petal = new THREE.Mesh(starPetalGeo, pMat);
      petal.rotation.x = 0.56;
      pPivot.add(petal);
      fg.add(pPivot);

      const sPivot = new THREE.Group();
      sPivot.rotation.y = ang + Math.PI / 5;
      const sepal = new THREE.Mesh(starSepalGeo, calyxMat);
      sepal.rotation.x = 1.05;
      sepal.position.y = 0.001;
      sPivot.add(sepal);
      fg.add(sPivot);
    }
    const stamen = new THREE.Mesh(flowerStamenGeo, goldenStamenMat);
    stamen.position.y = 0.008;
    fg.add(stamen);
    fg.scale.setScalar(sc);
    return fg;
  }

  // 6 枝自然弯弧细茎 + 每枝 2~3 朵垂挂星形风铃草花朵与饱满含苞花蕾（共 17 朵花/苞！）
  const bellStemSpecs = [
    { dx: -0.052, dz: 0.022,  h: 0.222, drop: 0.034, blossoms: [0.58, 0.78, 0.96] },
    { dx: 0.050,  dz: 0.026,  h: 0.240, drop: 0.038, blossoms: [0.56, 0.78, 0.96] },
    { dx: -0.018, dz: -0.048, h: 0.256, drop: 0.036, blossoms: [0.60, 0.80, 0.98] },
    { dx: 0.032,  dz: -0.038, h: 0.205, drop: 0.028, blossoms: [0.64, 0.84, 1.0] },
    { dx: -0.042, dz: -0.026, h: 0.194, drop: 0.026, blossoms: [0.66, 0.88] },
    { dx: 0.012,  dz: 0.048,  h: 0.214, drop: 0.030, blossoms: [0.58, 0.78, 0.97] },
  ];
  bellStemSpecs.forEach((sp, si) => {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-sp.dx * 0.12, 0.014, -sp.dz * 0.12),
      new THREE.Vector3(sp.dx * 0.04, 0.106, sp.dz * 0.04),
      new THREE.Vector3(sp.dx * 0.56, sp.h * 0.86, sp.dz * 0.56),
      new THREE.Vector3(sp.dx * 1.04, sp.h, sp.dz * 1.04),
      new THREE.Vector3(sp.dx * 1.24, sp.h - sp.drop, sp.dz * 1.24),
    ]);
    floralBouquetGroup.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(stemCurve, 14, 0.0021, 6, false)),
      mats.sageStem
    ));
    sp.blossoms.forEach((tVal, bi) => {
      const pt = stemCurve.getPoint(tVal);
      const isTipBud = bi === sp.blossoms.length - 1 && (si % 2 === 1 || si >= 4);
      const pedicel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0011, 0.0012, 0.014, 5)), mats.sageStem);
      pedicel.position.set(pt.x, pt.y - 0.007, pt.z);
      floralBouquetGroup.add(pedicel);
      if (isTipBud) {
        const bud = new THREE.Mesh(plumpBudGeo, (si + bi) % 2 === 0 ? starPetalDeepMat : starPetalMat);
        bud.position.set(pt.x, pt.y - 0.013, pt.z);
        bud.rotation.x = Math.PI + sp.dz * 3.0;
        bud.rotation.z = -sp.dx * 3.0;
        floralBouquetGroup.add(bud);
      } else {
        const fl = buildStarBellflower(1.12 - bi * 0.12, (si + bi) % 2 === 1);
        fl.position.set(pt.x, pt.y - 0.012, pt.z);
        fl.rotation.x = Math.PI * 0.72 + sp.dz * 4.5;
        fl.rotation.z = -sp.dx * 5.2;
        fl.rotation.y = si * 1.1 + bi * 0.9;
        floralBouquetGroup.add(fl);
      }
    });
  });

  // 6 片饱满双层拱弯嫩绿叶片从瓶口优雅环绕探出
  const rawBladeGeo = new THREE.PlaneGeometry(0.021, 0.102, 4, 8);
  const blPos = rawBladeGeo.attributes.position;
  for (let i = 0; i < blPos.count; i++) {
    const lx = blPos.getX(i);
    const ly = blPos.getY(i) + 0.051; // 0..0.102
    const u = Math.max(0, Math.min(1, ly / 0.102));
    const wScale = Math.sin(u * Math.PI);
    blPos.setXYZ(i, lx * wScale, ly - u * u * 0.028, u * u * 0.042);
  }
  blPos.needsUpdate = true;
  rawBladeGeo.computeVertexNormals();
  const bladeGeo = tracker.geo(rawBladeGeo);
  [0.25, 1.32, 2.38, 3.45, 4.52, 5.58].forEach((ang, li) => {
    const leaf = new THREE.Mesh(bladeGeo, li % 2 === 0 ? softLeafMat : freshLeafMat);
    const sc = li % 2 === 0 ? 1.06 : 0.86;
    leaf.scale.setScalar(sc);
    leaf.position.set(Math.cos(ang) * 0.006, 0.105, Math.sin(ang) * 0.006);
    leaf.rotation.y = ang;
    leaf.rotation.x = 0.24 + (li % 3) * 0.09;
    floralBouquetGroup.add(leaf);
  });

  root.add(vialGroup);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 3.2;
    },
    update(dt, elapsed, env) {
      teaSet.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 3.2) * Math.PI) : 0;

      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const warmPulse = 0.95 + 0.05 * Math.sin(elapsed * 4.4);
      const lampPower = (0.72 + duskF * 0.28 + nightF * 0.36 + lift * 0.22) * warmPulse;

      amberShadeMat.emissiveIntensity = Math.min(1.24, 0.96 * lampPower);
      if (lampHalo && lampHaloMat) {
        lampHaloMat.opacity = Math.min(0.32, 0.21 * lampPower);
        const sc = 0.70 + lift * 0.14 + 0.025 * Math.sin(elapsed * 3.1);
        lampHalo.scale.set(sc, sc, 1);
      }
      floralBouquetGroup.rotation.z = Math.sin(elapsed * 1.65) * 0.022;
      floralBouquetGroup.rotation.x = Math.cos(elapsed * 1.35) * 0.014;

      // 手账交互微抬与温暖光泽（带 emissiveMap 防洗白墨迹插画）
      journalRig.position.y = tableH + 0.006 + lift * 0.11;
      journalRig.rotation.x = lift * 0.24;
      journalSpreadMat.emissiveIntensity = 0.04 + nightF * 0.06 + lift * 0.24;

      // 袅袅上升的细柔茶雾
      const steamBoost = 1.0 + lift * 1.15;
      for (let i = 0; i < extraSteam.length; i++) {
        const s = extraSteam[i];
        s.age = (s.age + dt * (0.24 + lift * 0.22)) % 1.0;
        s.sp.position.set(
          s.ox + Math.sin(elapsed * 1.9 + s.phase + s.age * 4.2) * (0.025 + s.age * 0.055),
          tableH + 0.14 + s.age * 0.42,
          s.oz + Math.cos(elapsed * 1.6 + s.phase) * 0.028
        );
        const sz = (0.09 + s.age * 0.16) * (0.9 + lift * 0.3);
        s.sp.scale.set(sz, sz * 1.25, 1);
        s.mat.opacity = Math.sin(s.age * Math.PI) * Math.min(0.42, 0.18 * steamBoost);
      }
    },
  };
}

/**
 * 构建 R5 英雄级器物 ②：
 * 诺艾儿借来的侦探小说书堆（H.createDetailedBookstack + 《雾巷钟声疑案》+ 彩色小标签 + 手写借阅纸条）
 */
function buildNoelleDetectiveBookNook(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 0.96,
    opacity: 0.44,
    y: 0.009,
    shape: 'rect',
  }));

  // 1. 雕花胡桃木四足藏书箱（总高严格维持 chestH = 0.42m 以承接顶面书堆与稿纸，补齐车旋木足、立体凹框木嵌板、倒角箱盖与皮带黄铜搭扣！）
  const chestH = 0.42;
  const footH = 0.072;
  // 1.1 四只 12 段车旋胡桃木短足（Bun Feet）+ 黄铜底脚环
  const chestFootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.006),
    new THREE.Vector2(0.044, 0.026),
    new THREE.Vector2(0.048, 0.046),
    new THREE.Vector2(0.036, 0.064),
    new THREE.Vector2(0.042, footH),
  ], 12));
  const footRingGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.005, 6, 14));
  [[-0.49, -0.22], [0.49, -0.22], [-0.49, 0.22], [0.49, 0.22]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(chestFootGeo, mats.walnut);
    foot.position.set(fx, 0, fz);
    foot.castShadow = true;
    const fRing = new THREE.Mesh(footRingGeo, mats.brass);
    fRing.rotation.x = Math.PI * 0.5;
    fRing.position.set(fx, 0.014, fz);
    root.add(foot, fRing);
  });

  // 1.2 底沿暖橡木线脚 + 深胡桃木箱体 + 阶梯倒角暖橡木箱盖
  const chestBaseTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.20, 0.028, 0.62)), mats.warmOak);
  chestBaseTrim.position.y = footH + 0.012;
  chestBaseTrim.castShadow = true;
  chestBaseTrim.receiveShadow = true;

  const bodyH = 0.270;
  const bodyCenterY = footH + 0.024 + bodyH * 0.5; // 0.231 (top 0.366)
  const chestBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, bodyH, 0.58)), mats.walnut);
  chestBody.position.y = bodyCenterY;
  chestBody.castShadow = true;
  chestBody.receiveShadow = true;

  // 正反双面立体双格凹框木嵌板（暖橡木外框 + 深胡桃内板 + 纤细香槟金内线）
  const frontOuterGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.19, 0.024));
  const frontInnerGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.125, 0.030));
  const frontGoldGeo = tracker.geo(new THREE.BoxGeometry(0.365, 0.148, 0.026));
  for (const zSign of [-1, 1]) {
    for (const px of [-0.27, 0.27]) {
      const fOut = new THREE.Mesh(frontOuterGeo, mats.warmOak);
      fOut.position.set(px, bodyCenterY, zSign * 0.292);
      const fGold = new THREE.Mesh(frontGoldGeo, mats.gold);
      fGold.position.set(px, bodyCenterY, zSign * 0.295);
      const fIn = new THREE.Mesh(frontInnerGeo, mats.walnut);
      fIn.position.set(px, bodyCenterY, zSign * 0.298);
      root.add(fOut, fGold, fIn);
    }
  }

  // 左右两侧面立体凹框木嵌板 + 复古黄铜提环把手
  const sideOuterGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.19, 0.42));
  const sideInnerGeo = tracker.geo(new THREE.BoxGeometry(0.030, 0.125, 0.34));
  const sideHandleGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.008, 6, 14, Math.PI));
  const sidePlateGeo = tracker.geo(new THREE.BoxGeometry(0.016, 0.045, 0.12));
  for (const xSign of [-1, 1]) {
    const sOut = new THREE.Mesh(sideOuterGeo, mats.warmOak);
    sOut.position.set(xSign * 0.582, bodyCenterY, 0);
    const sIn = new THREE.Mesh(sideInnerGeo, mats.walnut);
    sIn.position.set(xSign * 0.586, bodyCenterY, 0);
    const sPlate = new THREE.Mesh(sidePlateGeo, mats.brass);
    sPlate.position.set(xSign * 0.598, bodyCenterY + 0.02, 0);
    const sHandle = new THREE.Mesh(sideHandleGeo, mats.brass);
    sHandle.rotation.y = Math.PI * 0.5;
    sHandle.rotation.z = Math.PI;
    sHandle.position.set(xSign * 0.608, bodyCenterY + 0.012, 0);
    root.add(sOut, sIn, sPlate, sHandle);
  }

  // 阶梯倒角箱盖（y: 0.362..0.420，精致三阶收口，顶面精确保持 chestH = 0.420）
  const lidLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.20, 0.020, 0.62)), mats.walnut);
  lidLip.position.y = 0.372;
  const chestLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.23, 0.026, 0.65)), mats.warmOak);
  chestLid.position.y = 0.394;
  chestLid.castShadow = true;
  chestLid.receiveShadow = true;
  const lidCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.016, 0.58)), mats.warmOak);
  lidCrown.name = 'trunk_lid_crown';
  lidCrown.position.y = 0.412;
  lidCrown.receiveShadow = true;
  const lidGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.008, 0.66)), mats.gold);
  lidGoldTrim.position.y = 0.382;

  // 1.3 温润鞍革双皮带 + 清晰黄铜日字搭扣 + 八角黄铜护角 + 盾形锁扣
  const strapBodyGeo = tracker.geo(new THREE.BoxGeometry(0.056, bodyH + 0.055, 0.635));
  const strapLidGeo = tracker.geo(new THREE.BoxGeometry(0.058, 0.022, 0.656));
  const buckleFrameGeo = tracker.geo(new THREE.BoxGeometry(0.072, 0.068, 0.022));
  const buckleHoleGeo = tracker.geo(new THREE.BoxGeometry(0.044, 0.042, 0.026));
  const bucklePinGeo = tracker.geo(new THREE.BoxGeometry(0.010, 0.046, 0.030));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 6));
  [-0.38, 0.38].forEach((sx) => {
    const strap = new THREE.Mesh(strapBodyGeo, mats.saddleLeather);
    strap.position.set(sx, bodyCenterY + 0.01, 0);
    const strapTop = new THREE.Mesh(strapLidGeo, mats.saddleLeather);
    strapTop.position.set(sx, 0.402, 0);
    const bFrame = new THREE.Mesh(buckleFrameGeo, mats.brass);
    bFrame.position.set(sx, 0.328, 0.324);
    const bHole = new THREE.Mesh(buckleHoleGeo, mats.saddleLeather);
    bHole.position.set(sx, 0.328, 0.326);
    const bPin = new THREE.Mesh(bucklePinGeo, mats.gold);
    bPin.position.set(sx, 0.328, 0.328);
    root.add(strap, strapTop, bFrame, bHole, bPin);
    [0.16, 0.24].forEach((ry) => {
      const rv = new THREE.Mesh(rivetGeo, mats.gold);
      rv.position.set(sx, ry, 0.320);
      root.add(rv);
    });
  });

  // 正面盾形锁扣与钥匙孔
  const claspBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.115, 0.115, 0.024)), mats.brass);
  claspBack.position.set(0, 0.352, 0.312);
  const claspLatch = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.054, 0.075, 0.032)), mats.gold);
  claspLatch.position.set(0, 0.365, 0.318);
  const keyHole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.008, 0.016, 8)), mats.saddleLeather);
  keyHole.rotation.x = Math.PI * 0.5;
  keyHole.position.set(0, 0.328, 0.322);

  // 八角立体黄铜包边护角
  const cornerCapGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.068, 0.075));
  for (const cx of [-0.575, 0.575]) {
    for (const cz of [-0.285, 0.285]) {
      const cTop = new THREE.Mesh(cornerCapGeo, mats.brass);
      cTop.position.set(cx, 0.386, cz);
      const cBot = new THREE.Mesh(cornerCapGeo, mats.brass);
      cBot.position.set(cx, 0.098, cz);
      root.add(cTop, cBot);
    }
  }
  root.add(chestBaseTrim, chestBody, lidLip, chestLid, lidCrown, lidGoldTrim, claspBack, claspLatch, keyHole);

  // 2. 箱顶书本精准分区布局（严守每本书四底角与全部顶点 100% 落入箱盖顶板 [-0.58, +0.58] × [-0.29, +0.29] 内，四边安全内边距全员 >= 0.05m、相邻书件净距 >= 0.03m 绝不互插！）
  const trunkTopY = chestH;
  root.name = 'noelle_detective_trunk';

  const deepBlueLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x15357c,
    roughness: 0.52,
    metalness: 0.08,
  }));
  const pagesMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf0e4ca, roughness: 0.86 }));

  // 2.1 左侧 4 本平叠精装厚书（移入箱内安全区 + 收紧书宽与上层书歪斜角，已彻底移除原箱盖最左边缘贴边斜立件！）
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.54,
    seed: 312,
    withShadow: false,
  });
  bookstack.name = 'trunk_book_stack_left';
  // 收紧每本书的随机水平错位与偏转角（尤其是上层书），保持自然微错层次且四底角稳落安全区内
  bookstack.children.forEach((vol, vi) => {
    if (!vol) return;
    vol.name = `trunk_stack_book_${vi}`;
    vol.position.x *= 0.42;
    vol.position.z *= 0.42;
    vol.rotation.y *= 0.42;
  });
  bookstack.position.set(-0.365, trunkTopY, 0.004);
  bookstack.rotation.y = 0.02;
  root.add(bookstack);
  bookstack.updateMatrixWorld(true);
  const stackLocalBox = new THREE.Box3().setFromObject(bookstack);
  bookstack.position.y += (trunkTopY - stackLocalBox.min.y);
  bookstack.updateMatrixWorld(true);
  stackLocalBox.setFromObject(bookstack);

  // 2.2 箱顶中央摊开的魔法笔记手稿书（与左侧叠书、右侧侦探书均保持 >= 0.055m 清晰水平净距，绝对零互插零出界！）
  const openBookGroup = new THREE.Group();
  openBookGroup.name = 'trunk_open_book_center';
  const obHalfW = 0.128;
  const obDepth = 0.200;
  for (const side of [-1, 1]) {
    const board = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(obHalfW, 0.009, obDepth)), deepBlueLeatherMat);
    board.position.set(side * (obHalfW * 0.5 + 0.003), 0.009, 0);
    board.rotation.z = -side * 0.05;
    openBookGroup.add(board);
  }
  const obSpreadW = obHalfW * 1.92;
  const obSpreadD = obDepth * 0.92;
  const obSpreadGeo = tracker.geo(new THREE.PlaneGeometry(obSpreadW, obSpreadD, 22, 4));
  obSpreadGeo.rotateX(-Math.PI * 0.5);
  const obPos = obSpreadGeo.attributes.position;
  for (let i = 0; i < obPos.count; i++) {
    const x = obPos.getX(i);
    const ht = Math.abs(x) / (obSpreadW * 0.5);
    obPos.setY(i, 0.017 + Math.sin(ht * Math.PI) * 0.018 + ht * 0.004);
  }
  obPos.needsUpdate = true;
  obSpreadGeo.computeVertexNormals();
  const obSpreadTex = createOpenManuscriptPageTexture(THREE, tracker);
  const obSpreadMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(obSpreadTex ? { map: obSpreadTex } : {}),
    color: obSpreadTex ? 0xf6f0e4 : 0xe8dac0,
    roughness: 0.88,
    side: THREE.DoubleSide,
  }));
  openBookGroup.add(new THREE.Mesh(obSpreadGeo, obSpreadMat));
  for (const side of [-1, 1]) {
    const pageWedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(obHalfW * 0.92, 0.016, obSpreadD)), pagesMat);
    pageWedge.position.set(side * obHalfW * 0.48, 0.017, 0);
    openBookGroup.add(pageWedge);
  }
  // 精致铜书签与完全收于箱盖内的短弧红丝带
  const openBookmarkGroup = new THREE.Group();
  const obBmStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.0025, 0.145)), mats.brass);
  obBmStrip.position.set(0.040, 0.037, 0.018);
  obBmStrip.rotation.y = 0.18;
  const obRibbonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b2e, roughness: 0.65 }));
  const obRibbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.019, 0.018),
    new THREE.Vector3(0.014, 0.021, obSpreadD * 0.42),
    new THREE.Vector3(0.026, 0.007, obSpreadD * 0.52),
  ]);
  openBookmarkGroup.add(
    obBmStrip,
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(obRibbonCurve, 10, 0.0036, 6, false)), obRibbonMat)
  );
  openBookGroup.add(openBookmarkGroup);
  openBookGroup.position.set(-0.045, trunkTopY, -0.006);
  openBookGroup.rotation.y = -0.03;
  root.add(openBookGroup);
  openBookGroup.updateMatrixWorld(true);
  const openLocalBox = new THREE.Box3().setFromObject(openBookGroup);
  openBookGroup.position.y += (trunkTopY - openLocalBox.min.y);
  openBookGroup.updateMatrixWorld(true);

  // 2.3 中右安全留白处的精致 3D 冰蓝香槟金星辰书签（纳入箱体局部坐标系，与左右书本均保持清晰净距零穿模！）
  const trunkBookmarkGroup = new THREE.Group();
  trunkBookmarkGroup.name = 'trunk_star_bookmark';
  trunkBookmarkGroup.position.set(0.168, trunkTopY + 0.002, 0.045);
  trunkBookmarkGroup.rotation.y = 0.20;
  const tbCard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.004, 0.145)), mats.royalBlueLeather);
  const tbStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.020, 0)), mats.gold);
  tbStar.scale.set(1.0, 0.25, 1.0);
  tbStar.position.set(0, 0.005, -0.040);
  trunkBookmarkGroup.add(tbCard, tbStar);
  root.add(trunkBookmarkGroup);

  // 3. 英雄精雕单册：诺艾儿借来的旧侦探小说《雾巷钟声疑案》+ 贴满雅致彩色小标签 + 手写书单纸条（稳落箱顶右安全区，右边距 >= 0.10m！）
  const detectiveRig = new THREE.Group();
  detectiveRig.name = 'trunk_detective_book_right';
  detectiveRig.position.set(0.350, trunkTopY, 0.006);
  detectiveRig.rotation.y = -0.08;
  root.add(detectiveRig);

  const bw = 0.188;
  const bh = 0.048;
  const bd = 0.248;
  const coverTex = createDetectiveNovelCoverTexture(THREE, tracker);
  const detCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(coverTex ? { map: coverTex } : {}),
    color: coverTex ? 0xffffff : 0x1b335c,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.06,
    roughness: 0.48,
    metalness: 0.10,
  }));

  const detBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.008, bd)), mats.royalBlueLeather);
  detBottom.position.y = 0.004;
  const detPages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.016, bh - 0.016, bd - 0.020)), pagesMat);
  detPages.position.set(0.005, bh * 0.5, 0);
  const detTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.009, bd)), mats.royalBlueLeather);
  detTop.position.y = bh - 0.0045;
  const detCoverFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bw * 0.96, bd * 0.96)), detCoverMat);
  detCoverFace.rotation.x = -Math.PI * 0.5;
  detCoverFace.position.y = bh + 0.0015;
  detectiveRig.add(detBottom, detPages, detTop, detCoverFace);

  // 书页侧面伸出的 6 枚雅致冷暖彩色小书签标签（紧凑收敛于箱盖安全区内，零探出）
  const tabPalette = [0x93c5fd, 0xfde68a, 0x99d6c2, 0xbae6fd, 0xc4b5fd, 0xfcd5a4];
  const tabGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.003, 0.018));
  for (let i = 0; i < tabPalette.length; i++) {
    const tm = tracker.mat(new THREE.MeshStandardMaterial({ color: tabPalette[i], roughness: 0.72 }));
    const tab = new THREE.Mesh(tabGeo, tm);
    tab.position.set(bw * 0.5 + 0.005, 0.013 + (i % 3) * 0.009, -0.086 + i * 0.034);
    tab.rotation.y = ((i % 2 === 0 ? 1 : -1) * 0.06);
    detectiveRig.add(tab);
  }

  // 诺艾儿的手写借阅书单纸条（微翘斜搭于封面右上角，严格收敛于书体与箱盖安全区内）
  const slipTex = createNoelleBooklistTexture(THREE, tracker);
  const slipMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(slipTex ? { map: slipTex } : {}),
    color: slipTex ? 0xffffff : 0xfaf2e1,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.06,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));
  const slipMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.118, 0.156)), slipMat);
  slipMesh.rotation.x = -Math.PI * 0.5 + 0.04;
  slipMesh.rotation.z = 0.16;
  slipMesh.position.set(0.022, bh + 0.009, 0.016);
  detectiveRig.add(slipMesh);

  // 书本上方柔和星光提示微晕
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let glint = null;
  let glintMat = null;
  if (glowTex) {
    glintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    glint = new THREE.Sprite(glintMat);
    glint.position.set(0.02, 0.14, 0.02);
    glint.scale.set(0.46, 0.46, 1);
    detectiveRig.add(glint);
  }

  // （已移除原 18cm 物理断层硬纸板假围巾，让雕花黄铜护角、皮带搭扣与侦探书堆利落呈现）

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.8;
    },
    update(dt, elapsed, env) {
      bookstack.update(elapsed);
      openBookmarkGroup.rotation.y = Math.sin(elapsed * 1.2) * 0.015;
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.8) * Math.PI) : 0;
      const nightF = (env && env.nightFactor) || 0;

      detectiveRig.position.y = trunkTopY + lift * 0.14;
      detectiveRig.rotation.x = -0.18 * lift;
      detCoverMat.emissiveIntensity = 0.06 + nightF * 0.10 + lift * 0.45;
      slipMat.emissiveIntensity = 0.08 + nightF * 0.12 + lift * 0.52;
      if (glint && glintMat) {
        glintMat.opacity = 0.18 + 0.08 * Math.sin(elapsed * 2.5) + lift * 0.54;
        const sc = 0.44 + lift * 0.48;
        glint.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 构建 R6 飘窗台耐寒小花盆与冰蓝干花束（H.createLayeredFoliageCluster + 3D 精雕冰蓝风铃干花）
 * 支持 potVariant: 'classic'（雪瓷蓝金圆盆）| 'gildedFlutedUrn'（米白描金×冰瓷蓝瓜棱双耳异型高脚花盅，破除左右同款复制）
 */
function buildWindowsillPot(THREE, tracker, H, mats, { style = 'frostBloom', seed = 1, withBellStems = true, potVariant = 'classic' } = {}) {
  const g = new THREE.Group();
  let soilY = 0.152;

  if (potVariant === 'gildedFlutedUrn') {
    // 异型精雕：米白描金 × 冰瓷蓝 8 瓣瓜棱高脚双耳古典花盅
    const creamPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4ece0,
      roughness: 0.16,
      metalness: 0.03,
      clearcoat: 0.88,
      clearcoatRoughness: 0.10,
    }));
    const icePorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xb4d7f2,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.94,
      clearcoatRoughness: 0.08,
    }));
    const urnProfile = [
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.082, 0.000),
      new THREE.Vector2(0.086, 0.014),
      new THREE.Vector2(0.056, 0.034),
      new THREE.Vector2(0.064, 0.052),
      new THREE.Vector2(0.128, 0.095),
      new THREE.Vector2(0.142, 0.138),
      new THREE.Vector2(0.122, 0.172),
      new THREE.Vector2(0.146, 0.194),
      new THREE.Vector2(0.134, 0.200),
      new THREE.Vector2(0.114, 0.174),
    ];
    const rawUrnGeo = new THREE.LatheGeometry(urnProfile, 32);
    const uPos = rawUrnGeo.attributes.position;
    for (let i = 0; i < uPos.count; i++) {
      const ux = uPos.getX(i);
      const uy = uPos.getY(i);
      const uz = uPos.getZ(i);
      const ur = Math.hypot(ux, uz);
      if (ur > 0.05 && uy > 0.055 && uy < 0.185) {
        const ang = Math.atan2(uz, ux);
        const env = Math.sin(((uy - 0.055) / 0.130) * Math.PI);
        const flute = Math.cos(ang * 8) * 0.0085 * env;
        const scR = (ur + flute) / ur;
        uPos.setX(i, ux * scR);
        uPos.setZ(i, uz * scR);
      }
    }
    uPos.needsUpdate = true;
    rawUrnGeo.computeVertexNormals();
    const urnMesh = new THREE.Mesh(tracker.geo(rawUrnGeo), creamPorcelainMat);
    // 冰瓷蓝釉面腹腰浮雕饰带 + 底足描金环 + 卷口金边
    const iceCollar = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.134, 0.141, 0.044, 16, 1, true)),
      icePorcelainMat
    );
    iceCollar.position.y = 0.132;
    const footGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.083, 0.006, 6, 20)), mats.gold);
    footGoldRing.rotation.x = Math.PI * 0.5;
    footGoldRing.position.y = 0.015;
    const waistGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.0055, 6, 18)), mats.gold);
    waistGoldRing.rotation.x = Math.PI * 0.5;
    waistGoldRing.position.y = 0.048;
    const lipGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.007, 6, 24)), mats.gold);
    lipGoldRing.rotation.x = Math.PI * 0.5;
    lipGoldRing.position.y = 0.193;
    // 8 条精致香槟金竖向描金筋条贴合瓜棱脊线
    const gildRibCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.066, 0.052, 0),
      new THREE.Vector3(0.135, 0.100, 0),
      new THREE.Vector3(0.149, 0.138, 0),
      new THREE.Vector3(0.128, 0.172, 0),
    ]);
    const gildRibGeo = tracker.geo(new THREE.TubeGeometry(gildRibCurve, 10, 0.0032, 5, false));
    for (let r = 0; r < 8; r++) {
      const rib = new THREE.Mesh(gildRibGeo, mats.gold);
      rib.rotation.y = (r / 8) * Math.PI * 2;
      g.add(rib);
    }
    // 左右对称古典香槟金卷耳提环
    const handleGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.0055, 6, 14, Math.PI * 1.15));
    for (const side of [-1, 1]) {
      const hdl = new THREE.Mesh(handleGeo, mats.gold);
      hdl.position.set(side * 0.142, 0.140, 0);
      hdl.rotation.z = side > 0 ? -Math.PI * 0.55 : Math.PI * 0.45;
      g.add(hdl);
    }
    soilY = 0.174;
    const soil = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.112, 0.112, 0.02, 12)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3a2e28, roughness: 0.94 }))
    );
    soil.position.y = soilY;
    g.add(urnMesh, iceCollar, footGoldRing, waistGoldRing, lipGoldRing, soil);
  } else {
    // 经典雪瓷蓝金釉面小花盆
    const potProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.095, 0.0),
      new THREE.Vector2(0.138, 0.155),
      new THREE.Vector2(0.148, 0.175),
      new THREE.Vector2(0.126, 0.185),
      new THREE.Vector2(0.118, 0.155),
    ];
    const pot = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(potProfile, 16)), mats.porcelain);
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.142, 0.008, 6, 20)), mats.gold);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.y = 0.168;
    const potBlueBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.124, 0.010, 6, 20)), mats.royalBlueLeather);
    potBlueBand.rotation.x = Math.PI * 0.5;
    potBlueBand.position.y = 0.115;
    const soil = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.116, 0.116, 0.02, 12)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3a2e28, roughness: 0.94 }))
    );
    soil.position.y = soilY;
    g.add(pot, potRim, potBlueBand, soil);
  }

  // 高精度分层叶簇（严格选用雪瓷冰白/霜蓝/银绿，零突兀亮粉红！）
  const foliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style,
    width: 0.24,
    height: 0.22,
    depth: 0.22,
    layers: 6,
    seed,
    color: style === 'frostBloom' ? 0xeaf6ff : 0xeef7f4,
    swayAmp: 0.032,
    withShadow: false,
  });
  foliage.position.set(0, soilY + 0.003, 0);
  g.add(foliage);

  const stems = [];
  if (withBellStems) {
    const bellGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.048),
      new THREE.Vector2(0.018, 0.038),
      new THREE.Vector2(0.028, 0.012),
      new THREE.Vector2(0.034, 0.0),
    ], 8));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const sg = new THREE.Group();
      const h = 0.24 + (i % 2) * 0.06;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(a) * 0.04, h * 0.65, Math.sin(a) * 0.04),
        new THREE.Vector3(Math.cos(a) * 0.10, h, Math.sin(a) * 0.10),
        new THREE.Vector3(Math.cos(a) * 0.13, h - 0.04, Math.sin(a) * 0.13),
      ]);
      sg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 8, 0.005, 5, false)), mats.sageStem));
      const bell = new THREE.Mesh(bellGeo, mats.iceBlue);
      bell.position.set(Math.cos(a) * 0.13, h - 0.082, Math.sin(a) * 0.13);
      sg.add(bell);
      sg.position.y = soilY + 0.003;
      g.add(sg);
      stems.push({ group: sg, phase: seed + i * 1.4 });
    }
  }

  return {
    group: g,
    update(elapsed, env) {
      foliage.update(elapsed, env);
      for (let i = 0; i < stems.length; i++) {
        const st = stems[i];
        st.group.rotation.z = Math.sin(elapsed * 1.7 + st.phase) * 0.035;
      }
    },
  };
}

/**
 * 构建 R6 一对摆整齐的室内棉拖鞋（雪白绒面 + 冰蓝滚边与蝴蝶结 + 接触阴影）
 */
function buildIndoorSlippersPair(THREE, tracker, H, mats) {
  const g = new THREE.Group();
  g.add(H.createContactShadowDecal(tracker, { w: 0.48, d: 0.38, opacity: 0.34, y: 0.004, shape: 'oval' }));

  const soleGeo = tracker.geo(new THREE.BoxGeometry(0.115, 0.022, 0.26));
  const vampGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.062, 0.13, 10, 1, false, 0, Math.PI));
  vampGeo.rotateX(Math.PI * 0.5);
  const bowGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));

  [
    { x: -0.095, z: 0.0, ry: 0.08 },
    { x: 0.095,  z: 0.02, ry: -0.14 },
  ].forEach((sp) => {
    const sl = new THREE.Group();
    sl.position.set(sp.x, 0.011, sp.z);
    sl.rotation.y = sp.ry;
    const sole = new THREE.Mesh(soleGeo, mats.creamFeather);
    const insole = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.008, 0.23)), mats.snowCyanCloth);
    insole.position.y = 0.014;
    const vamp = new THREE.Mesh(vampGeo, mats.creamFeather);
    vamp.position.set(0, 0.014, 0.042);
    const cuff = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.011, 6, 12, Math.PI)), mats.snowCyanCloth);
    cuff.position.set(0, 0.016, -0.020);
    const bowL = new THREE.Mesh(bowGeo, mats.royalBlueLeather);
    bowL.scale.set(1.2, 0.6, 0.7);
    bowL.position.set(-0.018, 0.072, 0.036);
    const bowR = bowL.clone();
    bowR.position.x = 0.018;
    sl.add(sole, insole, vamp, cuff, bowL, bowR);
    g.add(sl);
  });

  return g;
}

/* ============================================================================
 * Props 增强层主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, notify, playSfx, triggerAtmospherePulse, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dorm_layer_props';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享精细材质库（雪瓷冰白 × 皇家蓝金 × 暖胡桃木 × 冰蓝干花）
  const walnutBump = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const walnutRough = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const tapestryBump = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7fbff,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2bd69,
      roughness: 0.26,
      metalness: 0.86,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4a950,
      roughness: 0.28,
      metalness: 0.86,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x623f28,
      bumpMap: walnutBump,
      bumpScale: 0.02,
      roughnessMap: walnutRough,
      roughness: 0.46,
      metalness: 0.06,
    })),
    warmOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8e5e3b,
      bumpMap: walnutBump,
      bumpScale: 0.016,
      roughnessMap: walnutRough,
      roughness: 0.42,
      metalness: 0.05,
    })),
    saddleLeather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2a18,
      bumpMap: tapestryBump,
      bumpScale: 0.012,
      roughness: 0.48,
      metalness: 0.08,
    })),
    royalBlueLeather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1644a8,
      roughness: 0.48,
      metalness: 0.08,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1c3d8c,
      bumpMap: tapestryBump,
      bumpScale: 0.018,
      roughness: 0.88,
      metalness: 0.02,
    })),
    snowCyanCloth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc8ddf2,
      bumpMap: tapestryBump,
      bumpScale: 0.012,
      roughness: 0.88,
      metalness: 0.02,
    })),
    creamFeather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4eee2,
      roughness: 0.80,
      metalness: 0.02,
    })),
    iceBlue: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x2563eb),
      emissiveIntensity: 0.24,
      roughness: 0.22,
      clearcoat: 0.85,
    })),
    sageStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b6e56,
      roughness: 0.82,
    })),
    clearGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.46,
    })),
  };

  // ==========================================================================
  // 0. 【1080p 纠偏】可逆隐藏基底硬圆锥火焰并原位换装精雕水滴柔光焰芯
  // ==========================================================================
  const flameUpgrade = upgradeBaseHardConeFlames(THREE, tracker, built, worldTex);
  group.add(flameUpgrade.container);

  // ==========================================================================
  // 1. R5 英雄级器物 ①：雪瓷夜茶组 + 温暖黄铜玻璃台灯 + 少女手账圆茶几
  //    位于 (2.35, 0, 1.85) — 中右地毯雅致茶角，避开行走中轴并直击 hero & props 双机位黄金点
  // ==========================================================================
  const teaJournalNook = buildNightTeaAndJournalNook(THREE, tracker, H, worldTex, mats);
  teaJournalNook.group.position.set(2.35, 0, 1.85);
  group.add(teaJournalNook.group);

  // 圆茶几旁拉扣褶皱天鹅绒四足矮脚凳（x = 3.36, z = 1.94：4 只车旋胡桃木短脚 + 拉扣压褶软包，告别反光蓝冰球！）
  const poufGroup = new THREE.Group();
  poufGroup.position.set(3.36, 0, 1.94);
  poufGroup.add(H.createContactShadowDecal(tracker, { w: 0.90, d: 0.90, opacity: 0.38, y: 0.008, shape: 'oval' }));
  // 4 只车旋胡桃木短脚与黄铜脚套
  const poufLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.020, 0.008),
    new THREE.Vector2(0.032, 0.042),
    new THREE.Vector2(0.024, 0.088),
    new THREE.Vector2(0.034, 0.12),
  ], 12));
  const poufFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.021, 0.017, 0.024, 10));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const lg = new THREE.Group();
    lg.position.set(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24);
    lg.rotation.z = -Math.cos(a) * 0.14;
    lg.rotation.x = Math.sin(a) * 0.14;
    lg.add(new THREE.Mesh(poufLegGeo, mats.walnut));
    const fer = new THREE.Mesh(poufFerruleGeo, mats.brass);
    fer.position.y = 0.012;
    lg.add(fer);
    poufGroup.add(lg);
  }
  // 雕花木裙边底座环
  const poufApron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.30, 0.052, 24)), mats.walnut);
  poufApron.position.y = 0.135;
  poufApron.castShadow = true;
  poufGroup.add(poufApron);
  // 高细分褶皱天鹅绒软包鼓腹主体（12 道放射压褶 + 中心拉扣凹窝）
  const poufBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.325, 0.325, 0.185, 36, 10, false));
  const pbPos = poufBodyGeo.attributes.position;
  for (let i = 0; i < pbPos.count; i++) {
    const x = pbPos.getX(i);
    const y = pbPos.getY(i);
    const z = pbPos.getZ(i);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    const ny = (y + 0.0925) / 0.185; // 0..1
    const pleat = Math.cos(ang * 12) * 0.011;
    const belly = Math.sin(ny * Math.PI) * 0.026;
    if (r > 0.02) {
      const scaleR = (r + belly + pleat * (0.35 + 0.65 * Math.sin(ny * Math.PI))) / r;
      pbPos.setX(i, x * scaleR);
      pbPos.setZ(i, z * scaleR);
    }
    if (y > 0.085) {
      const rn = Math.min(1, r / 0.325);
      // 顶面饱满拱起并在中心形成精致拉扣凹陷与 6 条辐射折痕
      const tuftDip = -0.028 * Math.exp(-rn * rn * 18.0);
      const crease = -0.008 * Math.pow(Math.abs(Math.sin(ang * 3)), 0.6) * rn * (1 - rn * 0.6);
      const dome = Math.cos(rn * Math.PI * 0.5) * 0.062;
      pbPos.setY(i, y + dome + tuftDip + crease);
    }
  }
  pbPos.needsUpdate = true;
  poufBodyGeo.computeVertexNormals();
  const poufCushion = new THREE.Mesh(poufBodyGeo, mats.royalVelvet);
  poufCushion.position.y = 0.255;
  poufCushion.castShadow = true;
  poufCushion.receiveShadow = true;
  // 上下双道香槟金滚边 + 中心拉扣纽 + 6 枚环扣
  const poufPipingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.328, 0.010, 8, 32)), mats.gold);
  poufPipingBot.rotation.x = Math.PI * 0.5;
  poufPipingBot.position.y = 0.164;
  const poufPipingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.326, 0.009, 8, 32)), mats.gold);
  poufPipingTop.rotation.x = Math.PI * 0.5;
  poufPipingTop.position.y = 0.342;
  const poufCenterBtn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), mats.gold);
  poufCenterBtn.scale.set(1, 0.45, 1);
  poufCenterBtn.position.y = 0.378;
  poufGroup.add(poufCushion, poufPipingBot, poufPipingTop, poufCenterBtn);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 8, 6)), mats.gold);
    sb.scale.set(1, 0.5, 1);
    sb.position.set(Math.cos(a) * 0.175, 0.382, Math.sin(a) * 0.175);
    poufGroup.add(sb);
  }
  group.add(poufGroup);

  // ==========================================================================
  // 2. R5 英雄级器物 ②：诺艾儿借来的侦探小说书堆与手写书单矮书凳
  //    位于 (-1.75, 0, 1.88) — 中左地毯前缘，避开双书椅与行走主道，hero & props 双机位清晰特写
  // ==========================================================================
  const detectiveBookNook = buildNoelleDetectiveBookNook(THREE, tracker, H, worldTex, mats);
  detectiveBookNook.group.position.set(-1.75, 0, 1.88);
  detectiveBookNook.group.rotation.y = 0.16;
  group.add(detectiveBookNook.group);

  // ==========================================================================
  // 3. R5 墙面博物馆级油画与水彩挂画（严格 3:2 横版画框 + 柔和美术馆黄铜画灯，彻底告别简笔画与荧光灯管！）
  // ==========================================================================
  const ornateFrames = [];
  const artGlowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  function resolveArtTex(key) {
    if (!worldTex || typeof worldTex.artTexture !== 'function') return null;
    const raw = worldTex.artTexture(key);
    return raw && raw.isTexture ? raw : (raw && raw.map ? raw.map : null);
  }

  function addSoftGalleryPictureLamp(parent, frameW, frameH) {
    const lampW = Math.min(frameW * 0.46, 0.64);
    const barY = frameH * 0.5 + 0.12;
    const barZ = 0.23;
    const mountRosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.018, 12));
    for (const sx of [-lampW * 0.34, lampW * 0.34]) {
      const rosette = new THREE.Mesh(mountRosetteGeo, mats.brass);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.set(sx, frameH * 0.5 - 0.03, 0.035);
      parent.add(rosette);
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, frameH * 0.5 - 0.03, 0.04),
        new THREE.Vector3(sx, barY + 0.045, 0.11),
        new THREE.Vector3(sx, barY + 0.01, barZ),
      ]);
      parent.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.014, 8, false)), mats.brass));
    }
    const cowlMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4a94f,
      roughness: 0.28,
      metalness: 0.84,
      side: THREE.DoubleSide,
    }));
    // 博物馆级加粗黄铜画灯筒（r = 0.036）+ 端盖 + 正朝斜下 45° 照亮画布，彻底告别蚊子腿细丝！
    const cowl = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, lampW, 16, 1, true, -Math.PI * 0.12, Math.PI * 1.24)),
      cowlMat
    );
    cowl.rotation.z = Math.PI * 0.5;
    cowl.rotation.x = Math.PI * 0.25;
    cowl.position.set(0, barY, barZ);
    parent.add(cowl);
    const endCapGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 16));
    for (const side of [-1, 1]) {
      const cap = new THREE.Mesh(endCapGeo, mats.brass);
      cap.rotation.z = Math.PI * 0.5;
      cap.position.set(side * (lampW * 0.5), barY, barZ);
      parent.add(cap);
    }
    if (artGlowTex) {
      const wash = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(frameW * 0.88, frameH * 0.68)),
        tracker.mat(new THREE.MeshBasicMaterial({
          map: artGlowTex,
          color: 0xffe2a8,
          transparent: true,
          opacity: 0.12,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }))
      );
      wash.position.set(0, frameH * 0.10, 0.044);
      parent.add(wash);
    }
  }

  // 画框 ①：床头雪峰阿尔卑斯风情油画（painting_gallery_alpine，严格 3:2 横版比例，挂于 (-6.12, 3.98, -3.50) 与壁灯拉开 >0.50m 留白）
  const alpineArtTex = resolveArtTex('painting_gallery_alpine');
  const snowSketchFrame = H.createOrnateFramePainting(tracker, {
    width: 1.52,
    height: 1.10,
    frameWidth: 0.085,
    subject: 'alpine',
    seed: 312,
    frameColor: 0xdcb45c,
    withLightBar: false,
    withPointLight: false,
  });
  snowSketchFrame.position.set(-6.12, 3.98, -3.50);
  if (alpineArtTex) {
    const alpineFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(1.26, 0.84)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: alpineArtTex,
        ...(alpineArtTex.userData && alpineArtTex.userData.normalMap
          ? { normalMap: alpineArtTex.userData.normalMap, normalScale: new THREE.Vector2(0.14, 0.14) }
          : {}),
        emissive: new THREE.Color(0xffe4bc),
        emissiveMap: alpineArtTex,
        emissiveIntensity: 0.14,
        roughness: 0.54,
        metalness: 0.03,
      }))
    );
    alpineFace.position.z = 0.033;
    snowSketchFrame.add(alpineFace);
  }
  addSoftGalleryPictureLamp(snowSketchFrame, 1.52, 1.10);
  group.add(snowSketchFrame);
  ornateFrames.push(snowSketchFrame);

  // 画框 ②：花园水彩画框（easel_garden_watercolor，严格 3:2 横版比例，挂于书桌软木板旁 (-0.68, 2.74, -3.50)）
  const gardenArtTex = resolveArtTex('easel_garden_watercolor');
  const botanicalFrame = H.createOrnateFramePainting(tracker, {
    width: 1.04,
    height: 0.78,
    frameWidth: 0.068,
    subject: 'stilllife',
    seed: 12,
    frameColor: 0xdcb45c,
    withLightBar: false,
    withPointLight: false,
  });
  botanicalFrame.position.set(-0.68, 2.74, -3.50);
  if (gardenArtTex) {
    const gardenFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.81, 0.54)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: gardenArtTex,
        ...(gardenArtTex.userData && gardenArtTex.userData.normalMap
          ? { normalMap: gardenArtTex.userData.normalMap, normalScale: new THREE.Vector2(0.14, 0.14) }
          : {}),
        emissive: new THREE.Color(0xffe8c6),
        emissiveMap: gardenArtTex,
        emissiveIntensity: 0.14,
        roughness: 0.54,
        metalness: 0.02,
      }))
    );
    gardenFace.position.z = 0.033;
    botanicalFrame.add(gardenFace);
  }
  addSoftGalleryPictureLamp(botanicalFrame, 1.04, 0.78);
  group.add(botanicalFrame);
  ornateFrames.push(botanicalFrame);

  // 圣阿斯拉宿舍翼纹章挂旗（banner_asra_dorm，克制 1:2 比例挂于书桌后墙左侧留白 (-3.56, 4.58, -3.485)，距木柱 >12cm、高于软木板 27cm，绝不遮挡窗/画/软木板/书架）
  const dormHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function'
    ? H.createHeraldicBannerMesh(tracker, {
        textureKey: 'banner_asra_dorm',
        width: 1.04,
        height: 2.08,
        hemStyle: 'straight',
        pleats: 2,
        foldDepth: 0.036,
        withRod: true,
        withFringe: false,
        withBrackets: true,
        anchor: 'top',
        scale: 0.54,
      })
    : null;
  if (dormHeraldicBanner) {
    dormHeraldicBanner.position.set(-3.56, 4.58, -3.485);
    group.add(dormHeraldicBanner);
  }

  // ==========================================================================
  // 4. R6 次级微细节与宿舍生活烟火气：
  //    窗台耐寒花盆与冰蓝干花束 + 黄铜小单筒镜 + 床尾搭毯/软垫 + 衣帽挂饰 + 散落草稿与星辰书签 + 棉拖鞋
  // ==========================================================================
  const sillPots = [];

  // 4.1 飘窗东侧耐寒冰蓝干花束异型花盅（换装米白描金×冰瓷蓝瓜棱双耳高脚盅，彻底破除左右蓝白条纹同款复制！）
  const eastSillPot = buildWindowsillPot(THREE, tracker, H, mats, {
    style: 'frostBloom',
    seed: 3121,
    withBellStems: true,
    potVariant: 'gildedFlutedUrn',
  });
  eastSillPot.group.name = 'east_sill_gilded_urn';
  eastSillPot.group.position.set(3.16, 1.22, -3.62);
  group.add(eastSillPot.group);
  sillPots.push(eastSillPot);

  // 飘窗西侧耐寒迷你雪松绿植盆栽抬至深蓝绒垫顶面 (1.90, 1.22, -3.66) 避开左蓝枕与右移后的白瓷铃兰瓶
  const westSillPot = buildWindowsillPot(THREE, tracker, H, mats, {
    style: 'snowPine',
    seed: 3122,
    withBellStems: false,
    potVariant: 'classic',
  });
  westSillPot.group.name = 'west_sill_classic_pot';
  westSillPot.group.position.set(1.90, 1.22, -3.66);
  group.add(westSillPot.group);
  sillPots.push(westSillPot);

  // 飘窗中右开阔处黄铜单筒镜与小折叠素描本稳摆绒垫顶面 (2.62, 1.225, -3.62)（呼应交互 ③「倚在暮雪窗台远眺东翼钟塔」）
  const outlookRig = new THREE.Group();
  outlookRig.position.set(2.62, 1.225, -3.62);
  const spyglass = new THREE.Group();
  spyglass.position.set(0, 0.026, 0);
  spyglass.rotation.set(0, -0.58, Math.PI * 0.5);
  const spyTubeA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.020, 0.14, 10)), mats.brass);
  const spyTubeB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.016, 0.10, 10)), mats.gold);
  spyTubeB.position.y = 0.10;
  const spyGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.023, 0.023, 0.06, 10)), mats.royalBlueLeather);
  spyGrip.position.y = -0.02;
  spyglass.add(spyTubeA, spyTubeB, spyGrip);
  const miniPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.016, 0.15)), mats.creamFeather);
  miniPad.position.set(-0.08, 0.008, 0.06);
  miniPad.rotation.y = 0.28;
  outlookRig.add(spyglass, miniPad);
  group.add(outlookRig);

  // 4.2 床尾雪青针织搭毯（随四柱床同步前移 +0.28m 至 z = -1.34，稳搭床被内侧，彻底避开 z ∈ [-1.005, -0.825] 的木质尾栏 footRail 零穿模！）
  const bedThrowGeo = tracker.geo(new THREE.BoxGeometry(2.58, 0.036, 0.52, 28, 2, 10));
  const btPos = bedThrowGeo.attributes.position;
  for (let i = 0; i < btPos.count; i++) {
    const x = btPos.getX(i);
    const y = btPos.getY(i);
    const z = btPos.getZ(i);
    const nx = x / 1.29; // -1..1
    const nz = z / 0.26; // -1..1
    const ax = Math.min(1, Math.abs(nx));
    const az = Math.min(1, Math.abs(nz));
    // 紧贴圆润盖被顶弧微拱，左右外缘柔和垂包床沿而不碰尾栏
    const archY = Math.cos(ax * Math.PI * 0.5) * 0.044;
    const edgeDrop = ax > 0.85 ? -Math.pow((ax - 0.85) / 0.15, 1.65) * 0.13 : 0;
    const ripple = Math.sin(x * 7.2 + z * 4.5) * 0.005 * (1.0 - az * 0.35);
    const edgePinch = 0.55 + 0.45 * Math.cos(az * Math.PI * 0.5);
    btPos.setY(i, y * edgePinch + archY + edgeDrop + ripple);
  }
  btPos.needsUpdate = true;
  bedThrowGeo.computeVertexNormals();
  const bedThrowMesh = new THREE.Mesh(bedThrowGeo, mats.snowCyanCloth);
  bedThrowMesh.position.set(-7.30, 1.036, -1.34);
  bedThrowMesh.castShadow = true;
  bedThrowMesh.receiveShadow = true;
  // 搭毯前后双道随毯弧弯曲的香槟金织边滚条（同步前移 +0.28m）
  [-0.22, 0.22].forEach((tz) => {
    const trimPts = [];
    for (let s = 0; s <= 12; s++) {
      const u = (s / 12) * 2 - 1; // -1..1
      const lx = u * 1.12;
      const ly = 1.036 + 0.016 + Math.cos(Math.abs(u) * 0.87 * Math.PI * 0.5) * 0.044;
      trimPts.push(new THREE.Vector3(-7.30 + lx, ly, -1.34 + tz));
    }
    const trimCurve = new THREE.CatmullRomCurve3(trimPts);
    group.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(trimCurve, 18, 0.0085, 6, false)), mats.gold));
  });
  group.add(bedThrowMesh);

  // （已移除原穿插雪青围巾的硬蓝八面体吊坠 rackCharmPivot，保持衣帽架雪青羊绒围巾垂感洁净）

  // 4.3 床畔摆整齐的一对室内棉拖鞋（同步前移 +0.28m，稳落床边雪青编织小地毯前方）
  const slippers = buildIndoorSlippersPair(THREE, tracker, H, mats);
  slippers.position.set(-6.68, 0.022, -0.48);
  slippers.rotation.y = 0.22;
  group.add(slippers);

  // 4.4 课业手写草稿纸笺移至书桌与书箱桌面（带清晰手写笔迹与自然翘起折角，彻底清空地板散落白纸！）
  const scatters = [];
  const studySheetTexA = createHandwrittenStudySheetTexture(THREE, tracker, 0);
  const studySheetTexB = createHandwrittenStudySheetTexture(THREE, tracker, 1);

  function buildFoldedStudySheet(tex, w, d) {
    const geo = tracker.geo(new THREE.PlaneGeometry(w, d, 8, 8));
    geo.rotateX(-Math.PI * 0.5);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i);
      const pz = p.getZ(i);
      const nx = (px / (w * 0.5));
      const nz = (pz / (d * 0.5));
      // 纸面微弓 + 右下角自然微翘折角
      const bow = (nx * nx + nz * nz) * 0.004;
      const cornerCurl = (nx > 0.45 && nz > 0.45) ? Math.pow((nx - 0.45) * (nz - 0.45), 0.9) * 0.042 : 0;
      p.setY(i, bow + cornerCurl);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      ...(tex ? { map: tex } : {}),
      color: 0xffffff,
      roughness: 0.86,
      side: THREE.DoubleSide,
    }));
    return new THREE.Mesh(geo, mat);
  }

  // 书桌桌面整齐微扇形铺放的 3 张手写课业草稿纸（前两张稳落木桌面 y = 1.07，第 3 张微左移至 x = -1.96 并垫高至 y = 1.090 稳平贴墨绿书写垫顶面 y = 1.087，彻底防切桌垫角！）
  [
    { x: -2.40, y: 1.074, z: -2.56, ry: 0.14, w: 0.22, d: 0.27, tex: studySheetTexA },
    { x: -2.28, y: 1.078, z: -2.50, ry: -0.16, w: 0.21, d: 0.26, tex: studySheetTexB },
    { x: -1.96, y: 1.090, z: -2.60, ry: 0.24, w: 0.19, d: 0.24, tex: studySheetTexA },
  ].forEach((sh) => {
    const sheet = buildFoldedStudySheet(sh.tex, sh.w, sh.d);
    sheet.position.set(sh.x, sh.y, sh.z);
    sheet.rotation.y = sh.ry;
    group.add(sheet);
  });

  // （已清理原硬编码世界坐标并穿模探出藏书箱前缘的 2 张箱顶稿纸与书签，藏书箱星辰书签已精确收纳进 noelle_detective_trunk 局部安全留白区）
  // 书桌右前角精致 3D 冰蓝香槟金星辰书签
  [
    { x: -0.68, y: 1.082, z: -2.42, ry: -0.38 },
  ].forEach((bm) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bm.x, bm.y, bm.z);
    bGroup.rotation.y = bm.ry;
    const card = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.004, 0.16)), mats.royalBlueLeather);
    const star = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), mats.gold);
    star.scale.set(1.0, 0.25, 1.0);
    star.position.set(0, 0.005, -0.045);
    bGroup.add(card, star);
    group.add(bGroup);
  });

  // ==========================================================================
  // 5. R7 体积暖光微尘：圆茶几暖琥珀台灯极细柔光微尘（缩小 69%+，零粗糙灰屑！）
  // ==========================================================================
  const lampDustMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 16 : 30,
    width: 1.65,
    height: 1.35,
    depth: 1.65,
    colors: [0xffe7a8, 0xffd07a, 0xfff8e6, 0xbae6fd],
    size: 5.0,
    opacity: 0.36,
    speed: 0.12,
    seed: 3133,
  });
  lampDustMotes.position.set(2.45, 1.38, 1.75);
  group.add(lampDustMotes);

  // ==========================================================================
  // 6. R8 三处原著感克制西幻轻小说 [E] 微交互（与基底 10 处触发点全距 >= 1.97m）
  // ==========================================================================
  const booklistLines = [
    '书堆最上层压着诺艾儿临放假前留下的借阅纸条——前几行工整列着水系理论与咏唱简注，末尾却突兀多出一本旧侦探小说《雾巷钟声疑案》，旁边没有用途说明，只写着小小的五个字：“这本很好看。”',
    '翻开夹满淡蓝与浅黄小标签的书页，边角还留着铅笔轻勾的钟楼时间线。想起问起这本书时，诺艾儿低头整理书带、半晌才轻声答一句“它……没什么用”的模样，唇角忍不住轻轻弯起。',
    '几页写满水系术式推导的草稿纸整齐压在书脊旁，纸角夹着一枚冰蓝星辰书签。寒雪夜的 312 号宿舍，连借来的旧纸页都染着一点热茶与暖灯的温度。',
  ];

  const teaJournalLines = [
    '暖琥珀压花琉璃灯下，蓝皮手账本正摊在最新一页。工整字迹记着今日水系课的心得、冰系静室里艾诺导师随口提过的凝霜诀窍，页角还用冰蓝墨水画了一枚小小的风铃草与热茶杯。',
    '雪瓷蓝金茶壶余温尚在，杯面浮着一层淡淡的柑橘热雾，双层点心碟里还留着两枚杏仁小饼干。十二岁的圣阿斯拉冬夜不必着急赶路，泡一盏夜茶慢慢写完手账便足够安稳。',
    '指尖轻触冰蓝火漆印章与小瓶干花，灯晕在桌布蕾丝上漾开柔和暖金。等明天早课前，再把给公爵府回信的草稿誊写进新信笺里吧。',
  ];

  const outlookLines = [
    '倚在摆着冰蓝干花与小花盆的窗台边向外望去，细雪正顺着东翼深蓝坡顶无声飘落。远处圣阿斯拉钟塔的尖顶亮着微暖的琉璃灯火，与漫天霜星隔着夜雾遥遥相望。',
    '窗沿上放着一枚小小的黄铜单筒镜和画了一半的钟楼雪景素描。远方教学翼仍有零星几扇窗亮着柔光——大概还有和诺艾儿一样，趁夜静悄悄复习术式的同窗吧。',
    '寒气被厚实的石拱窗框隔在玻璃之外，窗台上的耐寒小绿植却借着室内暖意舒展着细叶。远远传来一声沉缓的晚钟余韵，提醒着东区 312 号又迎来了宁静的雪夜。',
  ];

  let booklistIdx = 0;
  let teaJournalIdx = 0;
  let outlookIdx = 0;
  let outlookPulse = 0;

  const interactables = [
    {
      id: 'noelle_detective_booklist',
      label: '诺艾儿的侦探小说书单',
      prompt: '按 [E] 翻看诺艾儿借来的侦探小说与书单纸条',
      x: -1.78,
      z: 0.92,
      radius: 1.45,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        detectiveBookNook.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.2, x: -1.75, y: 0.95, z: 1.88 });
        msg(booklistLines[booklistIdx % booklistLines.length], 5000);
        booklistIdx++;
      },
    },
    {
      id: 'dorm_night_tea_journal',
      label: '暖灯雪瓷夜茶与少女手账',
      prompt: '按 [E] 轻翻暖灯下的少女手账与雪瓷夜茶',
      x: 2.86,
      z: 0.96,
      radius: 1.45,
      markerColor: 0xfde68a,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        teaJournalNook.triggerInspect();
        pulse({ color: 0xffd27a, intensity: 3.6, x: 2.35, y: 1.25, z: 1.85 });
        msg(teaJournalLines[teaJournalIdx % teaJournalLines.length], 5000);
        teaJournalIdx++;
      },
    },
    {
      id: 'dorm_east_wing_snow_outlook',
      label: '暮雪窗台望东翼钟塔',
      prompt: '按 [E] 倚在暮雪窗台远眺东翼钟塔',
      x: 4.55,
      z: -1.25,
      radius: 1.45,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('wind');
        outlookPulse = 1.0;
        pulse({ color: 0x7dd3fc, intensity: 3.4, x: 4.35, y: 1.85, z: -3.2 });
        msg(outlookLines[outlookIdx % outlookLines.length], 5000);
        outlookIdx++;
      },
    },
  ];

  // 为 3 处微交互配置无悬浮菱形、仅靠近 < 2.2m 柔光淡入的地面星环（彻底告别常驻硬边纸片污染构图！）
  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, {
      color: item.markerColor,
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    let ringMesh = null;
    let ringMat = null;
    mk.group.children.forEach((child) => {
      if (child && child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
        ringMesh = child;
        ringMat = child.material;
        ringMat.uniforms.uOpacity.value = 0;
        ringMesh.visible = false;
      } else if (child && child.isMesh) {
        // 永久隐藏胸口高度常驻硬边 OctahedronGeometry 菱形纸片
        child.visible = false;
      }
    });
    group.add(mk.group);
    return { marker: mk, x: item.x, z: item.z, ringMesh, ringMat };
  });

  // ==========================================================================
  // 每帧零 GC 联动更新 update(dt, elapsed, env) 与完整可逆释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;

    // 1. 替换后的壁炉多层柔和火舌与烛台水滴火焰自然摇曳
    for (let i = 0; i < flameUpgrade.upgradedFlames.length; i++) {
      const fl = flameUpgrade.upgradedFlames[i];
      if (fl.kind === 'hearth') {
        const sx = (0.90 + 0.12 * Math.sin(t * 7.2 + fl.phase)) * fl.baseScale;
        const sy = (0.86 + 0.22 * Math.sin(t * 9.8 + fl.phase * 1.3)) * fl.baseScale * 1.02;
        fl.outer.scale.set(sx, sy, sx * 0.86);
        fl.outer.rotation.z = Math.sin(t * 5.6 + fl.phase) * 0.11;
        if (fl.mid) {
          fl.mid.scale.set(sx * 0.92, sy * (0.92 + 0.08 * Math.cos(t * 11.4 + fl.phase)), sx * 0.84);
          fl.mid.rotation.z = Math.cos(t * 6.4 + fl.phase * 1.2) * 0.13;
        }
        if (fl.core) {
          fl.core.scale.set(sx * 0.84, sy * 0.86, sx * 0.82);
          fl.core.rotation.z = Math.sin(t * 7.8 + fl.phase * 1.7) * 0.09;
        }
      } else {
        const cx = 0.94 + 0.07 * Math.sin(t * 8.2 + fl.phase);
        const cy = 0.91 + 0.16 * Math.sin(t * 10.8 + fl.phase);
        fl.outer.scale.set(cx, cy, cx);
      }
    }

    // 1b. 壁炉炭床暖红底光轻柔呼吸 + 圣阿斯拉宿舍翼挂旗室内微风轻摆
    if (flameUpgrade.emberBaseGlowMat) {
      const baseOp = flameUpgrade.emberBaseGlowMat.map ? 0.34 : 0.14;
      flameUpgrade.emberBaseGlowMat.opacity = baseOp * (0.86 + 0.14 * Math.sin(t * 4.4));
    }
    if (dormHeraldicBanner && typeof dormHeraldicBanner.sway === 'function') {
      dormHeraldicBanner.sway(t * 0.65 + 1.1, 0.18);
    }

    // 2. 英雄器物组与巴洛克画框灯条更新
    teaJournalNook.update(safeDt, t, env);
    detectiveBookNook.update(safeDt, t, env);
    for (let i = 0; i < ornateFrames.length; i++) {
      ornateFrames[i].update(t, env);
    }

    // 3. 窗台花盆、单筒镜微光与散落纸页微动
    for (let i = 0; i < sillPots.length; i++) {
      sillPots[i].update(t, env);
    }
    if (outlookPulse > 0) {
      outlookPulse = Math.max(0, outlookPulse - safeDt * 0.72);
    }
    spyglass.position.y = 0.026 + Math.sin(outlookPulse * Math.PI) * 0.055;
    mats.iceBlue.emissiveIntensity = 0.22 + outlookPulse * 0.55 + ((env && env.nightFactor) || 0) * 0.18;

    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(t, env);
    }

    // 4. 台灯暖金微尘与近距柔和淡入地面交互光环（远离 >= 2.2m 时完全隐去保持构图洁净）
    lampDustMotes.update(safeDt, t, env);
    const px = Number.isFinite(env.playerX) ? env.playerX : 999;
    const pz = Number.isFinite(env.playerZ) ? env.playerZ : 999;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(px - im.x, pz - im.z);
      const lin = dist < 2.2 ? Math.max(0, Math.min(1, (2.2 - dist) / 0.85)) : 0;
      const fade = lin * lin * (3 - 2 * lin);
      if (fade > 0.005) {
        im.marker.update(t + i * 0.7);
        if (im.ringMesh && im.ringMat) {
          im.ringMesh.visible = true;
          im.ringMat.uniforms.uOpacity.value *= fade;
        }
      } else if (im.ringMesh && im.ringMat) {
        im.ringMat.uniforms.uOpacity.value = 0;
        im.ringMesh.visible = false;
      }
    }
  }

  function dispose() {
    for (let i = 0; i < flameUpgrade.hidden.length; i++) {
      const item = flameUpgrade.hidden[i];
      try {
        if (item && item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    flameUpgrade.hidden.length = 0;
    if (flameUpgrade.swappedMaterials) {
      for (let i = 0; i < flameUpgrade.swappedMaterials.length; i++) {
        const item = flameUpgrade.swappedMaterials[i];
        try {
          if (item && item.obj) item.obj.material = item.prevMaterial;
        } catch (_) {}
      }
      flameUpgrade.swappedMaterials.length = 0;
    }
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
