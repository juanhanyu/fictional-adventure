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

  // 上下雪白与香槟金针织镶边
  ctx.fillStyle = '#e8effa';
  ctx.fillRect(0, 14, 512, 8);
  ctx.fillRect(0, 490, 512, 8);
  ctx.fillStyle = '#deb862';
  ctx.fillRect(0, 26, 512, 4);
  ctx.fillRect(0, 482, 512, 4);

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

// ============================================================================
// 主场景构建入口
// ============================================================================
function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const interactableMarkers = [];

  // 共享贴图安全克隆助手（绝不污染 worldTex 缓存原纹理）
  function cloneTex(orig, rx = 1, ry = 1) {
    if (!orig || typeof orig.clone !== 'function') return null;
    const t = orig.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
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

  // 定制程序化贴图
  const aliceLetterTex = createAliceLetterTexture(THREE, tracker);
  const sistersPortraitTex = createSistersPortraitTexture(THREE, tracker);
  const knitBlanketTex = createKnitBlanketTexture(THREE, tracker);
  const dormPlaqueTex = createDormPlaqueTexture(THREE, tracker);
  const dreamSigilTex = createDreamSigilTexture(THREE, tracker);
  const starChartTex = createDormWallArtTex('starchart');
  const manorStudyTex = createDormWallArtTex('manor');

  // 复用共享核心材质库（全面挂接安全可选链 PBR 木纹/墙面/织物/石材法线与粗糙度贴图）
  const warmWoodTex = cloneTex(worldTex?.woodPlanks?.('warm')?.map, 7, 3.2);
  const darkWoodTex = cloneTex(worldTex?.woodPlanks?.('dark')?.map, 6, 1.2);
  const oakFurnitureTex = cloneTex(worldTex?.woodPlanks?.('dark')?.map, 2.5, 2.0);
  const warmOakFurnitureTex = cloneTex(worldTex?.woodPlanks?.('warm')?.map, 2.5, 2.0);
  const damaskTex = cloneTex(worldTex?.damaskWallpaper?.('#e8f0fa', '#c3d5ee'), 8, 3);
  const carpetTex = cloneTex(worldTex?.royalCarpet?.('#1e3a8a', '#e8c776'), 1, 1);
  const stoneTrimTex = cloneTex(worldTex?.stoneWall?.('porcelain'), 3, 2);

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
    ...buildPbrChannels('tapestry', 8, 3, { normalScale: 0.42 }),
    roughness: 0.78,
    metalness: 0.02,
  }));
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(oakFurnitureTex ? { map: oakFurnitureTex } : {}),
    ...buildPbrChannels('walnut', 2.5, 2.0, { normalScale: 0.66 }),
    color: 0x5c3c27,
    roughness: 0.62,
    metalness: 0.06,
  }));
  const warmOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(warmOakFurnitureTex ? { map: warmOakFurnitureTex } : {}),
    ...buildPbrChannels('walnut', 2.5, 2.0, { normalScale: 0.54 }),
    color: 0x8e5e3b,
    roughness: 0.56,
    metalness: 0.05,
  }));
  const ivoryWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('walnut', 2, 2, { normalScale: 0.24 }),
    color: 0xf4f0e8,
    roughness: 0.48,
    metalness: 0.04,
  }));
  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(stoneTrimTex ? { map: stoneTrimTex } : {}),
    ...buildPbrChannels('ashlar', 3, 2, { normalScale: 0.64 }),
    color: 0xeaf0f8,
    roughness: 0.66,
    metalness: 0.06,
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
    roughness: 0.84,
    metalness: 0.04,
  }));
  const creamFabricMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('tapestry', 3, 3, { normalScale: 0.26 }),
    color: 0xf8fafc,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const knitBlanketMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(knitBlanketTex ? { map: knitBlanketTex } : {}),
    ...buildPbrChannels('tapestry', 3, 3, { normalScale: 0.48 }),
    color: knitBlanketTex ? 0xffffff : 0x1e3a8a,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    roughness: 0.16,
    metalness: 0.08,
  }));

  // ==========================================================================
  // 【阶段 1：精制】空间比例、三层景深构图、主建筑骨架、地面材质与 5 处出口地标
  // ==========================================================================

  // 1.1 温暖橡木人字拼木地板与中央皇家蓝香槟金羊毛地毯
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(27.2, 9.2)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.2);
  floor.receiveShadow = true;
  group.add(floor);

  const carpetGroup = new THREE.Group();
  carpetGroup.position.set(0.3, 0.014, 0.35);
  const carpetBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(11.4, 0.026, 4.4)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.9, metalness: 0.03 }))
  );
  carpetBase.receiveShadow = true;
  carpetGroup.add(carpetBase);
  // 地毯左右香槟金流苏穗边
  const fringeGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.012, 4.35));
  const fringeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6c87a, roughness: 0.82 }));
  [-5.77, 5.77].forEach((fx) => {
    const fr = new THREE.Mesh(fringeGeo, fringeMat);
    fr.position.set(fx, -0.005, 0);
    carpetGroup.add(fr);
  });
  group.add(carpetGroup);

  // 1.2 真实镂空后墙（围绕 x=2.6 宽 4.4m 的高大雪景飘窗开口）+ 左右端墙
  const backZ = -3.7;
  const wallH = 8.4;
  const wainscotH = 1.55;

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
      const upper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, uh, 0.3)), wallpaperMat);
      upper.position.set(xCenter, splitY + uh * 0.5, zPos);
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
    const sideUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, wallH - wainscotH, 9.0)), wallpaperMat);
    sideUpper.position.set(sx, wainscotH + (wallH - wainscotH) * 0.5, 0.4);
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

  // 7 榀精雕哥特外露橡木桁架梁（穿榫拉梁 + 中柱 + 双斜撑 + 双弧形木托撑 + 铁艺黄铜包箍 + 石雕牛腿）
  const trussXs = [-12.2, -8.2, -4.1, 0.0, 4.9, 8.8, 12.2];
  const tieBeamGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.32, 8.9));
  const rafterGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.30, 5.6));
  const wallPostGeo = tracker.geo(new THREE.BoxGeometry(0.32, 6.36, 0.34));
  const kingPostGeo = tracker.geo(new THREE.BoxGeometry(0.22, 2.38, 0.22));
  const queenStrutGeo = tracker.geo(new THREE.BoxGeometry(0.16, 1.85, 0.16));
  const trussStrapGeo = tracker.geo(new THREE.BoxGeometry(0.33, 0.38, 0.28));
  const trussPendantGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.09, 0.09),
    new THREE.Vector2(0.12, 0.20),
    new THREE.Vector2(0.09, 0.32),
    new THREE.Vector2(0.14, 0.36),
  ], 8));
  const wallCorbelGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.16, 0.14),
    new THREE.Vector2(0.24, 0.32),
    new THREE.Vector2(0.26, 0.42),
  ], 8));

  // 精确弧形哥特木托撑（墙柱 -> 拉梁底，前后双侧 Bézier TubeGeometry）
  const kneeBraceBGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 4.78, backZ + 0.20),
    new THREE.Vector3(0, 5.56, backZ + 0.38),
    new THREE.Vector3(0, 6.18, backZ + 1.08),
    new THREE.Vector3(0, 6.28, backZ + 1.92)
  ), 14, 0.105, 7, false));
  const kneeBraceFGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 4.78, 4.65),
    new THREE.Vector3(0, 5.56, 4.45),
    new THREE.Vector3(0, 6.18, 3.72),
    new THREE.Vector3(0, 6.28, 2.92)
  ), 14, 0.105, 7, false));

  trussXs.forEach((tx) => {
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
    pend.position.set(0, 5.88, 0.4);
    // 两侧对称人字斜撑
    const qsB = new THREE.Mesh(queenStrutGeo, warmOakMat);
    qsB.position.set(0, 7.12, -0.35);
    qsB.rotation.x = -0.68;
    const qsF = new THREE.Mesh(queenStrutGeo, warmOakMat);
    qsF.position.set(0, 7.12, 1.15);
    qsF.rotation.x = 0.68;
    // 后墙承重木柱 + 石雕承重牛腿 + 前后双弧形木托撑
    const post = new THREE.Mesh(wallPostGeo, darkOakMat);
    post.position.set(0, 3.18, backZ + 0.14);
    const corbel = new THREE.Mesh(wallCorbelGeo, stoneTrimMat);
    corbel.position.set(0, 4.44, backZ + 0.24);
    const braceB = new THREE.Mesh(kneeBraceBGeo, darkOakMat);
    const braceF = new THREE.Mesh(kneeBraceFGeo, darkOakMat);
    tG.add(tie, rafB, rafF, king, strap, pend, qsB, qsF, post, corbel, braceB, braceF);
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

  // 窗外覆雪松林（随风摇曳）
  const outdoorPines = [];
  [
    [-3.6, -0.35, -5.8, 0.82, 11],
    [2.7, -0.35, -6.2, 0.88, 23],
    [-4.8, -0.35, -10.0, 1.08, 37],
    [1.6, -0.35, -10.8, 1.0, 51],
  ].forEach(([px, py, pz, sc, sd]) => {
    const pine = H.createStylizedTree(tracker, { style: 'snowPine', scale: sc, seed: sd });
    pine.group.position.set(px, py, pz);
    outdoorGroup.add(pine.group);
    outdoorPines.push(pine);
  });

  // 1.5 5 处出口地标建筑实景 + 精准无重叠 Portal 生成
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
  // 312 号皇家蓝鎏金门牌
  const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(dormPlaqueTex ? { map: dormPlaqueTex } : {}),
    color: dormPlaqueTex ? 0xffffff : 0x1e3a8a,
    roughness: 0.35,
    metalness: 0.25,
  }));
  const plaque = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.46, 0.05)), plaqueMat);
  plaque.position.set(0, 3.88, 0.14);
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
  const libCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc4b5fd,
    emissive: 0x7c3aed,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  })));
  libCrest.position.set(0, 3.45, 0.16);
  libDoorGroup.add(libFrame, libLeaf, libCrest);
  group.add(libDoorGroup);

  // (C) 右前东侧楼梯拱口（通往 cafeteria）与右后侧窗楼梯口（通往 training_field）
  function addEastStairPortalArch(zPos, accentHex) {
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
    const badge = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)), tracker.mat(new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    })));
    badge.position.set(0, 3.72, 0.12);
    sg.add(pl, pr, archTop, recess, badge);
    group.add(sg);
  }
  addEastStairPortalArch(0.9, 0xfbbf24);
  addEastStairPortalArch(-1.45, 0x38bdf8);

  // (D) 中左地面入梦传送星阵（通往 dream_duel_arena）
  const dreamPortalPadMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(dreamSigilTex ? { map: dreamSigilTex } : {}),
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const dreamPortalPad = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 2.15)), dreamPortalPadMat);
  dreamPortalPad.rotation.x = -Math.PI * 0.5;
  dreamPortalPad.position.set(-2.2, 0.032, -1.6);
  group.add(dreamPortalPad);

  // 使用 H.buildPortalsFromMeta 构建全部 5 处无重叠权威出口
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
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

  const plumpPillowGeo = tracker.geo(new THREE.SphereGeometry(0.28, 14, 12));
  [
    [-1.54, 1.44, -0.38, 0.28, 0.16, knitBlanketMat],
    [1.54, 1.44, -0.36, -0.26, -0.14, knitBlanketMat],
    [1.10, 1.38, -0.46, 0.14, 0.08, creamFabricMat],
  ].forEach(([px, py, pz, rz, ry, mat]) => {
    const pil = new THREE.Mesh(plumpPillowGeo, mat);
    pil.scale.set(1.0, 0.92, 0.44);
    pil.position.set(px, py, pz);
    pil.rotation.set(-0.22, ry, rz);
    bayWinGroup.add(pil);
  });

  // 飘窗台上的翻开诗集与北极铃兰白瓷小花瓶
  const vase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.098, 0.10),
    new THREE.Vector2(0.064, 0.20),
    new THREE.Vector2(0.052, 0.25),
    new THREE.Vector2(0.072, 0.28),
  ], 12)), porcelainMat);
  vase.position.set(-1.05, 1.04, 0.16);
  bayWinGroup.add(vase);
  const lilyGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  }));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f7a58, roughness: 0.8 }));
  for (let i = 0; i < 3; i++) {
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.012, 0.34, 5)), stemMat);
    stem.position.set(-1.05 + (i - 1) * 0.04, 1.38, 0.16);
    stem.rotation.z = (i - 1) * 0.18;
    const bell = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.04, 0.08, 6)), lilyGlowMat);
    bell.position.set(-1.05 + (i - 1) * 0.09, 1.52 - Math.abs(i - 1) * 0.03, 0.17);
    bell.rotation.z = Math.PI + (i - 1) * 0.25;
    bayWinGroup.add(stem, bell);
  }

  // 真 3D 哥特窗框、三跨主中挺、精细纵横 3D 窗格棂条、双弧尖拱与四叶花格
  const jambGeo = tracker.geo(new THREE.BoxGeometry(0.28, 4.75, 0.68));
  const jL = new THREE.Mesh(jambGeo, stoneTrimMat);
  jL.position.set(-2.22, 3.28, -0.14);
  const jR = new THREE.Mesh(jambGeo, stoneTrimMat);
  jR.position.set(2.22, 3.28, -0.14);
  // 精确双弧尖拱石券
  const bayArchL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(-2.18, 5.25, -0.10),
    new THREE.Vector3(-2.12, 5.88, -0.10),
    new THREE.Vector3(-1.02, 6.46, -0.10),
    new THREE.Vector3(0, 6.62, -0.10)
  ), 16, 0.16, 8, false)), stoneTrimMat);
  const bayArchR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(2.18, 5.25, -0.10),
    new THREE.Vector3(2.12, 5.88, -0.10),
    new THREE.Vector3(1.02, 6.46, -0.10),
    new THREE.Vector3(0, 6.62, -0.10)
  ), 16, 0.16, 8, false)), stoneTrimMat);
  bayWinGroup.add(jL, jR, bayArchL, bayArchR);

  const paneZ = -bayDepth * 0.82;
  // 2 根粗壮哥特主中挺（八角石柱）+ 4 根纤细 3D 竖窗格棂条
  const mainMulGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.062, 4.55, 8));
  [-0.75, 0.75].forEach((mx) => {
    const mv = new THREE.Mesh(mainMulGeo, ivoryWoodMat);
    mv.position.set(mx, 3.28, paneZ);
    bayWinGroup.add(mv);
  });
  const subMuntinVGeo = tracker.geo(new THREE.BoxGeometry(0.036, 4.48, 0.058));
  [-1.46, -0.37, 0.37, 1.46].forEach((mx) => {
    const smv = new THREE.Mesh(subMuntinVGeo, ivoryWoodMat);
    smv.position.set(mx, 3.28, paneZ);
    bayWinGroup.add(smv);
  });
  // 4 道 3D 立体横棂条（构成真实纵横窗格方阵）
  const transomThickGeo = tracker.geo(new THREE.BoxGeometry(4.32, 0.088, 0.14));
  const muntinHGeo = tracker.geo(new THREE.BoxGeometry(4.28, 0.036, 0.058));
  [2.32, 3.82, 5.08].forEach((my, idx) => {
    const mh = new THREE.Mesh(idx === 1 ? transomThickGeo : muntinHGeo, ivoryWoodMat);
    mh.position.set(0, my, paneZ);
    bayWinGroup.add(mh);
  });
  const lowBar = new THREE.Mesh(muntinHGeo, ivoryWoodMat);
  lowBar.position.set(0, 1.62, paneZ);
  const hiBar = new THREE.Mesh(muntinHGeo, ivoryWoodMat);
  hiBar.position.set(0, 3.08, paneZ);
  bayWinGroup.add(lowBar, hiBar);

  // 顶部哥特四叶草花窗环与四叶内瓣
  const traceryRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.048, 8, 20)), ivoryWoodMat);
  traceryRing.position.set(0, 4.54, paneZ + 0.02);
  const trFoilGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.026, 6, 14));
  for (let f = 0; f < 4; f++) {
    const fa = (f / 4) * Math.PI * 2 + Math.PI * 0.25;
    const fl = new THREE.Mesh(trFoilGeo, ivoryWoodMat);
    fl.position.set(Math.cos(fa) * 0.20, 4.54 + Math.sin(fa) * 0.20, paneZ + 0.02);
    bayWinGroup.add(fl);
  }
  // 透明冰霜微反光玻璃
  const windowGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.14,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
  }));
  const windowGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.3, 4.65)), windowGlassMat);
  windowGlass.position.set(0, 3.28, paneZ - 0.05);
  bayWinGroup.add(traceryRing, windowGlass);

  // 雕花木帘盒 + 车花黄铜窗帘杆 + 左右 9 褶厚重雕塑皇家蓝绒布窗帘（完整保留 [E] 拉合动画！）
  const pelmetBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.36, 0.24, 0.36)), darkOakMat);
  pelmetBox.position.set(0, 5.82, 0.34);
  const pelmetGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.28, 0.04, 0.39)), brassMat);
  pelmetGold.position.set(0, 5.71, 0.36);
  const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 5.42, 10)), brassMat);
  curtainRod.rotation.z = Math.PI * 0.5;
  curtainRod.position.set(0, 5.66, 0.34);
  const finialAcornGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.095, 0.04),
    new THREE.Vector2(0.105, 0.11),
    new THREE.Vector2(0.072, 0.18),
    new THREE.Vector2(0.015, 0.24),
  ], 10));
  [-1, 1].forEach((sSign) => {
    const fn = new THREE.Mesh(finialAcornGeo, brassMat);
    fn.rotation.z = -sSign * Math.PI * 0.5;
    fn.position.set(sSign * 2.71, 5.66, 0.34);
    bayWinGroup.add(fn);
  });
  bayWinGroup.add(pelmetBox, pelmetGold, curtainRod);

  const curtainFoldGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.165, -5.36),
    new THREE.Vector2(0.148, -4.25),
    new THREE.Vector2(0.118, -3.15),
    new THREE.Vector2(0.145, -1.75),
    new THREE.Vector2(0.132, 0.0),
  ], 10));
  const tasselBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.024, 0.11),
    new THREE.Vector2(0.046, 0.16),
    new THREE.Vector2(0.022, 0.22),
  ], 8));

  function buildCurtainHalf(sideSign) {
    // 枢轴设在窗框外侧边缘，缩放 scale.x 即可真实向两侧收拢/向中间拉合！
    const pivot = new THREE.Group();
    pivot.position.set(sideSign * 2.40, 5.64, 0.35);
    const folds = 9;
    const panelW = 2.46;
    const foldW = panelW / folds;
    const trimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6c36d, roughness: 0.42, metalness: 0.52 }));
    for (let i = 0; i < folds; i++) {
      const fx = -sideSign * (i + 0.5) * foldW;
      const fMesh = new THREE.Mesh(curtainFoldGeo, royalVelvetMat);
      const zWave = Math.sin(i * 1.45) * 0.068;
      fMesh.position.set(fx, 0, zWave);
      fMesh.scale.set(0.95 + (i % 2) * 0.12, 1.0, 0.48 + (i % 3) * 0.08);
      pivot.add(fMesh);
    }
    // 窗帘内沿香槟金刺绣滚边与底摆流苏线
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 5.36, 0.18)), trimMat);
    trim.position.set(-sideSign * (panelW - 0.04), -2.68, 0.06);
    const hemTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(panelW, 0.065, 0.18)), trimMat);
    hemTrim.position.set(-sideSign * panelW * 0.5, -5.32, 0.02);
    // 编织金绳束带 + Lathe 垂坠丝穗
    const tieBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.032, 7, 16, Math.PI)), trimMat);
    tieBand.position.set(-sideSign * 0.52, -3.14, 0.14);
    tieBand.rotation.x = Math.PI * 0.5;
    const tassel = new THREE.Mesh(tasselBellGeo, trimMat);
    tassel.position.set(-sideSign * 0.24, -3.38, 0.22);
    pivot.add(trim, hemTrim, tieBand, tassel);
    return pivot;
  }
  const curtainLeft = buildCurtainHalf(-1);
  const curtainRight = buildCurtainHalf(1);
  bayWinGroup.add(curtainLeft, curtainRight);

  // 2.2 左区：精雕车花四柱木床（x = -7.3, z = -2.38）+ 床侧复古皮箱 + 雕花双门胡桃木衣柜
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-7.3, 0, -2.38);
  group.add(bedGroup);

  const bedW = 2.65, bedL = 2.45;
  // 雕花床架底座 + 立体镶框床头板 + 车花纺锤尾栏
  const bedBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW, 0.52, bedL)), ivoryWoodMat);
  bedBase.position.y = 0.36;
  bedBase.castShadow = true;
  bedBase.receiveShadow = true;
  const bedBaseTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW + 0.08, 0.07, bedL + 0.08)), warmOakMat);
  bedBaseTrim.position.y = 0.62;
  const headboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW + 0.1, 1.88, 0.18)), ivoryWoodMat);
  headboard.position.set(0, 1.14, -bedL * 0.5 + 0.06);
  // 床头板双格立体雕花镶框
  [-0.62, 0.62].forEach((hx) => {
    const hPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.18, 0.06)), warmOakMat);
    hPanel.position.set(hx, 1.24, -bedL * 0.5 + 0.15);
    const hIn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 1.04, 0.07)), ivoryWoodMat);
    hIn.position.set(hx, 1.24, -bedL * 0.5 + 0.16);
    bedGroup.add(hPanel, hIn);
  });
  const headArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bedW * 0.42, 0.075, 8, 22, Math.PI)), brassMat);
  headArch.position.set(0, 2.02, -bedL * 0.5 + 0.08);
  const footboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW + 0.06, 0.86, 0.14)), ivoryWoodMat);
  footboard.position.set(0, 0.54, bedL * 0.5 - 0.04);
  const footRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW + 0.08, 0.08, 0.18)), warmOakMat);
  footRail.position.set(0, 1.02, bedL * 0.5 - 0.04);
  bedGroup.add(bedBase, bedBaseTrim, headboard, headArch, footboard, footRail);

  // 4 根高挑 Lathe 车花木床柱（维多利亚/学院派经典葫芦旋木柱 + 鎏金火焰顶饰）
  const turnedPostGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.108, 0.0),
    new THREE.Vector2(0.108, 0.16),
    new THREE.Vector2(0.082, 0.26),
    new THREE.Vector2(0.118, 0.44),
    new THREE.Vector2(0.112, 0.56),
    new THREE.Vector2(0.072, 0.68),
    new THREE.Vector2(0.095, 0.76),
    new THREE.Vector2(0.066, 0.86),
    new THREE.Vector2(0.068, 1.56),
    new THREE.Vector2(0.096, 1.66),
    new THREE.Vector2(0.064, 1.76),
    new THREE.Vector2(0.056, 2.66),
    new THREE.Vector2(0.088, 2.76),
    new THREE.Vector2(0.068, 2.86),
    new THREE.Vector2(0.102, 3.02),
    new THREE.Vector2(0.095, 3.12),
  ], 12));
  const postFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.095, 0.08),
    new THREE.Vector2(0.068, 0.18),
    new THREE.Vector2(0.032, 0.28),
    new THREE.Vector2(0.008, 0.34),
  ], 10));
  const postRingGeo = tracker.geo(new THREE.TorusGeometry(0.098, 0.015, 6, 14));

  [[-bedW * 0.5, -bedL * 0.5], [bedW * 0.5, -bedL * 0.5], [-bedW * 0.5, bedL * 0.5], [bedW * 0.5, bedL * 0.5]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(turnedPostGeo, ivoryWoodMat);
    post.position.set(px, 0, pz);
    post.castShadow = true;
    const ring = new THREE.Mesh(postRingGeo, brassMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(px, 1.66, pz);
    const cap = new THREE.Mesh(postFinialGeo, brassMat);
    cap.position.set(px, 3.12, pz);
    bedGroup.add(post, ring, cap);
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

  // 蓬松床垫 + 皇家蓝菱格针织盖毯 + 折边被角 + 圆润枕头 + 冰蓝梦境小枕
  const mattress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.16, 0.34, bedL - 0.18)), creamFabricMat);
  mattress.position.set(0, 0.76, 0);
  const quilt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.06, 0.24, bedL * 0.66)), knitBlanketMat);
  quilt.position.set(0, 0.88, bedL * 0.14);
  const sheetFold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, bedW - 0.08, 12)), creamFabricMat);
  sheetFold.rotation.z = Math.PI * 0.5;
  sheetFold.position.set(0, 0.98, -bedL * 0.18);
  bedGroup.add(mattress, quilt, sheetFold);

  // 层叠蓬松圆润枕头 + 皇家蓝菱格抱枕 + 微微发光的梦境水晶枕
  const bedPillowGeo = tracker.geo(new THREE.SphereGeometry(0.42, 14, 10));
  [-0.56, 0.56].forEach((px) => {
    const p = new THREE.Mesh(bedPillowGeo, creamFabricMat);
    p.scale.set(1.12, 0.34, 0.66);
    p.position.set(px, 1.05, -bedL * 0.31);
    p.rotation.x = 0.26;
    bedGroup.add(p);
  });
  const bluePillow = new THREE.Mesh(bedPillowGeo, knitBlanketMat);
  bluePillow.scale.set(0.72, 0.34, 0.50);
  bluePillow.position.set(-0.28, 1.15, -bedL * 0.2);
  bluePillow.rotation.set(0.32, 0.14, 0);
  const dreamCrystalPillowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc4b5fd,
    emissive: 0x6366f1,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  }));
  const dreamPillow = new THREE.Mesh(bedPillowGeo, dreamCrystalPillowMat);
  dreamPillow.scale.set(0.56, 0.28, 0.42);
  dreamPillow.position.set(0.45, 1.13, -bedL * 0.2);
  dreamPillow.rotation.set(0.28, -0.18, 0);
  bedGroup.add(bluePillow, dreamPillow);

  // 轻纱幔帐（微微随风呼吸摆动）
  const sheerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    transparent: true,
    opacity: 0.44,
    roughness: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const canopyDrapes = [];
  const topVeil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bedW, bedL)), sheerMat);
  topVeil.rotation.x = Math.PI * 0.5;
  topVeil.position.y = 3.08;
  bedGroup.add(topVeil);
  [[-bedW * 0.5, -bedL * 0.48], [bedW * 0.5, -bedL * 0.48], [-bedW * 0.5, bedL * 0.48], [bedW * 0.5, bedL * 0.48]].forEach(([dx, dz], idx) => {
    const dr = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.34, 2.75, 10, 1, true)), sheerMat);
    dr.position.set(dx * 0.96, 1.66, dz * 0.96);
    bedGroup.add(dr);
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

  // 2.3 床头柜 & 亮点②核心装置：黄铜与冰晶「梦境魔导沙漏」（x = -5.25, z = -2.7）
  const nightstandGroup = new THREE.Group();
  nightstandGroup.position.set(-5.25, 0, -2.72);
  group.add(nightstandGroup);

  const nsBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.88, 0.72)), ivoryWoodMat);
  nsBody.position.y = 0.5;
  const nsTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.08, 0.8)), warmOakMat);
  nsTop.position.y = 0.96;
  const nsKnobGeo = tracker.geo(new THREE.SphereGeometry(0.036, 8, 8));
  [0.34, 0.68].forEach((ky) => {
    const k = new THREE.Mesh(nsKnobGeo, brassMat);
    k.position.set(0, ky, 0.38);
    nightstandGroup.add(k);
  });
  nightstandGroup.add(nsBody, nsTop);

  // 黄铜冰晶「梦境魔导沙漏」主体（含可 180° 平滑翻转的枢轴组！）
  const hourglassStand = new THREE.Group();
  hourglassStand.position.set(0.02, 1.0, 0.02);
  nightstandGroup.add(hourglassStand);

  // 外座支架
  const hgPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 8)), brassMat);
  hgPedestal.position.y = 0.04;
  const hgCradle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.028, 8, 22, Math.PI)), brassMat);
  hgCradle.position.y = 0.48;
  hgCradle.rotation.z = Math.PI;
  hourglassStand.add(hgPedestal, hgCradle);

  // 翻转枢轴核心组
  const hourglassPivot = new THREE.Group();
  hourglassPivot.position.y = 0.52;
  hourglassStand.add(hourglassPivot);

  const capPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.045, 6));
  const hgTopCap = new THREE.Mesh(capPlateGeo, brassMat);
  hgTopCap.position.y = 0.34;
  const hgBotCap = new THREE.Mesh(capPlateGeo, brassMat);
  hgBotCap.position.y = -0.34;
  hourglassPivot.add(hgTopCap, hgBotCap);

  // 3 根精细黄铜立柱
  const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.68, 6));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const rod = new THREE.Mesh(rodGeo, brassMat);
    rod.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2);
    hourglassPivot.add(rod);
  }

  // 上下透明琉璃冰晶沙囊
  const glassBulbMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.58,
  }));
  const upperBulb = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.32, 14)), glassBulbMat);
  upperBulb.rotation.x = Math.PI;
  upperBulb.position.y = 0.16;
  const lowerBulb = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.32, 14)), glassBulbMat);
  lowerBulb.position.y = -0.16;
  hourglassPivot.add(upperBulb, lowerBulb);

  // 内部发光星砂（上下双锥 + 中央倾泻细流）
  const starSandMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0e7ff,
    emissive: 0x818cf8,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  }));
  const sandUpper = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.2, 12)), starSandMat);
  sandUpper.rotation.x = Math.PI;
  sandUpper.position.y = 0.14;
  const sandLower = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.2, 12)), starSandMat);
  sandLower.position.y = -0.22;
  const sandStream = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6)), tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xc4b5fd,
    transparent: true,
    opacity: 0.85,
  })));
  sandStream.position.y = -0.05;
  hourglassPivot.add(sandUpper, sandLower, sandStream);

  // 沙漏周围悬浮光晕
  const hgHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xa5b4fc,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hgHalo = new THREE.Sprite(hgHaloMat);
  hgHalo.position.set(0.02, 1.54, 0.04);
  hgHalo.scale.set(1.65, 1.65, 1);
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
  // 左右抽屉柜
  const pedGeo = tracker.geo(new THREE.BoxGeometry(0.72, deskH - 0.05, deskD - 0.1));
  [-1.32, 1.32].forEach((px) => {
    const ped = new THREE.Mesh(pedGeo, darkOakMat);
    ped.position.set(px, (deskH - 0.05) * 0.5, 0);
    deskGroup.add(ped);
    for (let d = 0; d < 3; d++) {
      const pull = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.035, 0.04)), brassMat);
      pull.position.set(px, 0.24 + d * 0.27, deskD * 0.45 + 0.02);
      deskGroup.add(pull);
    }
  });
  const deskBackPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 0.62, 0.08)), darkOakMat);
  deskBackPanel.position.set(0, 0.58, -deskD * 0.42);
  deskGroup.add(deskTop, blotter, deskBackPanel);

  // 两把雕花橡木书椅
  function buildDeskChair(cx, cz, rotY) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    cg.rotation.y = rotY;
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.09, 0.64)), warmOakMat);
    seat.position.y = 0.58;
    const pad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.6, 0.06, 0.56)), royalVelvetMat);
    pad.position.y = 0.64;
    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.03, 0.035, 0.58, 6));
    [[-0.27, -0.25], [0.27, -0.25], [-0.27, 0.25], [0.27, 0.25]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkOakMat);
      leg.position.set(lx, 0.29, lz);
      cg.add(leg);
    });
    const backL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.032, 0.78, 6)), darkOakMat);
    backL.position.set(-0.27, 0.96, 0.25);
    const backR = backL.clone();
    backR.position.x = 0.27;
    const backRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.24, 0.06)), warmOakMat);
    backRail.position.set(0, 1.24, 0.25);
    cg.add(seat, pad, backL, backR, backRail);
    return cg;
  }
  deskGroup.add(buildDeskChair(-0.72, 0.68, 0.22));
  deskGroup.add(buildDeskChair(0.84, 0.72, -0.34));

  // 书桌车花黄铜压花琉璃罩台灯（位于书桌右后角，保留 lampShadeMat / lampHaloMat 实时交互联动！）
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
  const lampShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0xffb84d,
    emissiveIntensity: 1.85,
    roughness: 0.24,
    side: THREE.DoubleSide,
  }));
  // 精致蒂芙尼式弧面褶皱玻璃罩 + 8 根黄铜垂肋 + 顶冠铜饰 + 拉链珠
  const lampShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.31, 0.0),
    new THREE.Vector2(0.29, 0.06),
    new THREE.Vector2(0.24, 0.17),
    new THREE.Vector2(0.16, 0.26),
    new THREE.Vector2(0.072, 0.30),
  ], 16));
  const lampShade = new THREE.Mesh(lampShadeGeo, lampShadeMat);
  lampShade.position.y = 0.50;
  const shadeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.012, 6, 20)), brassMat);
  shadeRim.rotation.x = Math.PI * 0.5;
  shadeRim.position.y = 0.50;
  const shadeCap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.078, 0.0),
    new THREE.Vector2(0.055, 0.035),
    new THREE.Vector2(0.024, 0.075),
    new THREE.Vector2(0.008, 0.115),
  ], 10)), brassMat);
  shadeCap.position.y = 0.80;
  const shadeRibCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.312, 0.50, 0),
    new THREE.Vector3(0.285, 0.59, 0),
    new THREE.Vector3(0.195, 0.72, 0),
    new THREE.Vector3(0.075, 0.80, 0)
  );
  const shadeRibGeo = tracker.geo(new THREE.TubeGeometry(shadeRibCurve, 10, 0.006, 5, false));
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
    color: 0xffcf70,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const lampHalo = new THREE.Sprite(lampHaloMat);
  lampHalo.position.set(0, 0.62, 0.05);
  lampHalo.scale.set(1.9, 1.9, 1);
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

  // 墨水瓶与象牙白羽毛笔
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 8)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.3 })));
  inkwell.position.set(1.26, deskH + 0.095, 0.18);
  const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.03, 0.38, 5)), creamFabricMat);
  quill.position.set(1.3, deskH + 0.25, 0.16);
  quill.rotation.set(0.18, 0.2, -0.35);
  deskGroup.add(inkwell, quill);

  // 书桌中后部参差叠放的魔法课本与摊开笔记本
  const bookSpecs = [
    [0.05, 0.045, -0.26, 0.42, 0.08, 0.3, 0.06, 0x1e3a8a],
    [0.06, 0.115, -0.25, 0.38, 0.065, 0.28, -0.14, 0x7f1d1d],
    [0.04, 0.175, -0.27, 0.34, 0.06, 0.25, 0.22, 0x14532d],
  ];
  bookSpecs.forEach(([bx, by, bz, bw, bh, bd, ry, col]) => {
    const bm = tracker.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 }));
    const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, bh, bd)), bm);
    bk.position.set(bx, deskH + 0.05 + by, bz);
    bk.rotation.y = ry;
    deskGroup.add(bk);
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

  // 书桌后墙备忘软木板（钉着学院课表与淡蓝便签）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-2.2, 2.55, backZ + 0.2);
  const boardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 1.05, 0.07)), darkOakMat);
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.9 }));
  const corkFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.56, 0.88)), corkMat);
  corkFace.position.z = 0.038;
  boardGroup.add(boardFrame, corkFace);
  [[-0.45, 0.12, 0xfef3c7, 0.06], [0.04, 0.06, 0xdbeafe, -0.05], [0.48, -0.06, 0xfce7f3, 0.08]].forEach(([nx, ny, col, rot]) => {
    const note = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.34, 0.4)), tracker.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 })));
    note.position.set(nx, ny, 0.045);
    note.rotation.z = rot;
    boardGroup.add(note);
  });
  group.add(boardGroup);

  // 2.5 右区：雪白雕刻壁炉（x = 7.4, z = -2.95）+ 三姐妹合影相框 + 高大橡木书架 + 校服衣帽架
  const fireplace = H.createFireplace(tracker, { width: 2.75, height: 2.35, color: 0xf1ede6 });
  fireplace.group.position.set(7.4, 0, -2.95);
  group.add(fireplace.group);

  // 壁炉上方烟囱墙体与铁艺火花护网
  const chimneyBreast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.5, 5.2, 0.72)), stoneTrimMat);
  chimneyBreast.position.set(7.4, 5.0, -3.22);
  const fireGuardMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.45, metalness: 0.82 }));
  const guardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.65, 0.06, 0.05)), fireGuardMat);
  guardFrame.position.set(7.4, 0.78, -2.42);
  group.add(chimneyBreast, guardFrame);
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.78, 5)), fireGuardMat);
    bar.position.set(7.4 + i * 0.25, 0.39, -2.42);
    group.add(bar);
  }

  // 辅助构建真 3D 多阶梯巴洛克描金立体画框（外斜边画框条 + 内嵌黑绒线 + 金边内衬 + 四角雕花铆饰 + 顶饰）
  function buildSculptedPaintingFrame({ w, h, tex, withCrest = true }) {
    const fg = new THREE.Group();
    const border = 0.095;
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, 0.045)), darkOakMat);
    const barT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + border * 2, border, 0.09)), brassMat);
    barT.position.set(0, h * 0.5 + border * 0.5, 0.035);
    const barB = barT.clone();
    barB.position.y = -(h * 0.5 + border * 0.5);
    const barL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(border, h, 0.09)), brassMat);
    barL.position.set(-(w * 0.5 + border * 0.5), 0, 0.035);
    const barR = barL.clone();
    barR.position.x = w * 0.5 + border * 0.5;
    // 内凹金边细衬框
    const inT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.02, 0.032, 0.065)), warmOakMat);
    inT.position.set(0, h * 0.5 - 0.01, 0.025);
    const inB = inT.clone();
    inB.position.y = -(h * 0.5 - 0.01);
    const inL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, h, 0.065)), warmOakMat);
    inL.position.set(-(w * 0.5 - 0.01), 0, 0.025);
    const inR = inL.clone();
    inR.position.x = w * 0.5 - 0.01;
    // 四角立体雕花金结
    const cBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      const cb = new THREE.Mesh(cBossGeo, brassMat);
      cb.position.set(sx * (w * 0.5 + border * 0.5), sy * (h * 0.5 + border * 0.5), 0.085);
      fg.add(cb);
    });
    if (withCrest) {
      const crest = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(w * 0.22, 0.032, 7, 16, Math.PI)), brassMat);
      crest.position.set(0, h * 0.5 + border * 0.9, 0.045);
      const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), brassMat);
      gem.position.set(0, h * 0.5 + border + w * 0.22, 0.06);
      fg.add(crest, gem);
    }
    const art = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(w - 0.04, h - 0.04)),
      tracker.mat(new THREE.MeshStandardMaterial({
        ...(tex ? { map: tex } : {}),
        color: 0xffffff,
        roughness: 0.42,
        metalness: 0.06,
      }))
    );
    art.position.z = 0.032;
    fg.add(back, barT, barB, barL, barR, inT, inB, inL, inR, art);
    return fg;
  }

  // 壁炉架陈设：维斯特利亚三姐妹温情合影 3D 巴洛克鎏金立体相框（贴图 ②）
  const mantelY = 2.49;
  const frameGroup = buildSculptedPaintingFrame({ w: 0.92, h: 1.18, tex: sistersPortraitTex, withCrest: true });
  frameGroup.position.set(7.4, mantelY + 0.68, -2.82);
  group.add(frameGroup);

  // 附加两幅 3D 雕花画框（避开 dorm/props.js 的 x=-5.85 与 x=-0.62 挂画，丰富床头与东墙空间层次）
  const starChartFrame = buildSculptedPaintingFrame({ w: 0.92, h: 1.12, tex: starChartTex, withCrest: false });
  starChartFrame.position.set(-8.25, 3.92, backZ + 0.20);
  const manorStudyFrame = buildSculptedPaintingFrame({ w: 0.88, h: 1.08, tex: manorStudyTex, withCrest: false });
  manorStudyFrame.position.set(13.06, 3.05, -0.25);
  manorStudyFrame.rotation.y = -Math.PI * 0.5;
  group.add(starChartFrame, manorStudyFrame);

  // 壁炉架两侧黄铜烛台与跳动小烛焰
  const candleFlames = [];
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf80 }));
  [[6.45, 0.32], [6.68, 0.22], [8.32, 0.28]].forEach(([cx, ch], idx) => {
    const holder = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 8)), brassMat);
    holder.position.set(cx, mantelY + 0.04, -2.75);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, ch, 8)), waxMat);
    wax.position.set(cx, mantelY + 0.08 + ch * 0.5, -2.75);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.11, 6)), flameMat);
    fl.position.set(cx, mantelY + 0.14 + ch, -2.75);
    group.add(holder, wax, fl);
    candleFlames.push({ mesh: fl, phase: idx * 2.1 });
  });

  // 壁炉架右侧小冰晶摆件（致敬希尔维亚的冰系魔法）
  const mantelCrystal = H.createCrystalCluster(tracker, { scale: 0.28, color: 0x93c5fd, emissive: 0x0284c7 });
  mantelCrystal.group.position.set(8.05, mantelY, -2.76);
  group.add(mantelCrystal.group);

  // 壁炉旁真 3D 实体分层雕花橡木大书架（x = 10.35, z = -3.15：5 层凹槽隔板 + 80+ 册立体彩色皮面精装书 + 混放星仪）
  const bookshelf = new THREE.Group();
  bookshelf.position.set(10.35, 0, -3.15);
  const bsW = 2.38, bsH = 4.55, bsD = 0.68;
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
  [-0.54, 0.54].forEach((dx) => {
    const dr = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.48, 0.05)), warmOakMat);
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

  const bookPalette = [0x1e3a8a, 0x244a9c, 0x7f1d1d, 0x92400e, 0x14532d, 0x3b265e, 0x4b5563, 0xc9b48a, 0x1d4e6e];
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

  // 书架右侧靠斜的古典橡木小书梯
  const ladderGrp = new THREE.Group();
  ladderGrp.position.set(0.88, 0, 0.44);
  ladderGrp.rotation.x = -0.14;
  const ladderRailGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 3.65, 6));
  const ladL = new THREE.Mesh(ladderRailGeo, warmOakMat);
  ladL.position.set(-0.20, 1.82, 0);
  const ladR = new THREE.Mesh(ladderRailGeo, warmOakMat);
  ladR.position.set(0.20, 1.82, 0);
  ladderGrp.add(ladL, ladR);
  const rungGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.032, 0.065));
  for (let s = 0; s < 8; s++) {
    const rung = new THREE.Mesh(rungGeo, warmOakMat);
    rung.position.set(0, 0.42 + s * 0.42, 0);
    ladderGrp.add(rung);
  }
  bookshelf.add(ladderGrp);
  group.add(bookshelf);

  // 雕花木衣帽架（x = 5.45, z = -2.85），挂着圣阿斯拉皇家蓝校服斗篷
  const coatRack = new THREE.Group();
  coatRack.position.set(5.45, 0, -2.85);
  const rackPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.065, 2.35, 8)), darkOakMat);
  rackPole.position.y = 1.18;
  const rackBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.36, 0.2, 8)), darkOakMat);
  rackBase.position.y = 0.1;
  // 圣阿斯拉皇家蓝金边校服斗篷
  const cloak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 1.32, 10, 1, true)), royalVelvetMat);
  cloak.position.set(0.08, 1.52, 0.06);
  cloak.rotation.z = -0.06;
  const cloakGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.022, 6, 16)), brassMat);
  cloakGoldTrim.rotation.x = Math.PI * 0.5;
  cloakGoldTrim.position.set(0.11, 0.88, 0.06);
  const winterHat = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 10, 8)), knitBlanketMat);
  winterHat.scale.set(1.1, 0.72, 1.1);
  winterHat.position.set(0, 2.38, 0);
  coatRack.add(rackPole, rackBase, cloak, cloakGoldTrim, winterHat);
  group.add(coatRack);

  // 2.6 四盏复古暖光壁灯 + 拱顶中央黄铜垂挂暖灯
  const wallLampHalos = [];
  const wallLampBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: 0xffc66d,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  }));
  [[-10.2, 3.35, backZ + 0.25], [-4.1, 3.35, backZ + 0.25], [5.1, 3.35, backZ + 0.25], [11.8, 3.35, backZ + 0.25]].forEach(([lx, ly, lz], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 8)), brassMat);
    plate.rotation.x = Math.PI * 0.5;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.04, 0.28)), brassMat);
    arm.position.z = 0.14;
    const bulb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.075, 0.26, 8)), wallLampBulbMat);
    bulb.position.set(0, 0.12, 0.26);
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf78,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(0, 0.12, 0.3);
    sp.scale.set(1.65, 1.65, 1);
    lg.add(plate, arm, bulb, sp);
    group.add(lg);
    wallLampHalos.push({ mat: spMat, phase: idx * 1.7 });
  });

  // 拱顶中央精致小吊灯（无内置 PointLight，统一由场景 5 盏主灯精算管理）
  const ceilingChandelier = H.createChandelier(tracker, { radius: 0.95, candles: 6, withLight: false });
  ceilingChandelier.group.position.set(0.2, 5.75, 0.25);
  group.add(ceilingChandelier.group);

  // 2.7 前景景深角落陈设（z = +3.1 左右，优雅压角而不遮挡人物行走）
  // 左前景：软垫翼背扶手椅 + 编织毛线篮与冰蓝毛线团
  const fgLeft = new THREE.Group();
  fgLeft.position.set(-9.6, 0, 3.15);
  fgLeft.rotation.y = 2.45;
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
  fgLeft.add(chairSeat, chairBack);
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
  // Light #2: 书桌暖黄玻璃罩台灯
  const deskLampLight = new THREE.PointLight(0xffc978, 3.2, 12.5, 1.55);
  deskLampLight.position.set(-0.9, 2.05, -2.35);
  group.add(deskLampLight);

  // Light #3: 床头梦境魔导沙漏光（平时柔和暖光，星辰入梦态化作靛蓝/紫罗兰星辉）
  const hourglassLight = new THREE.PointLight(0xffd79a, 2.2, 11.5, 1.5);
  hourglassLight.position.set(-5.2, 2.15, -2.15);
  group.add(hourglassLight);

  // Light #4: 飘窗冷蓝冬夜/冬日折射补光（直接联动窗帘开合度与昼夜）
  const windowFillLight = new THREE.PointLight(0x93c5fd, 2.4, 15.0, 1.45);
  windowFillLight.position.set(2.6, 3.5, -2.5);
  group.add(windowFillLight);

  // Light #5: 寝室拱顶中央柔光吊灯补光
  const roomAmbientLight = new THREE.PointLight(0xffd89c, 2.3, 22.0, 1.4);
  roomAmbientLight.position.set(0.2, 5.4, 0.35);
  group.add(roomAmbientLight);

  // 3.1 飘窗斜入体积光柱（宽幅与透明度直接联动窗帘开合与昼夜天气！）
  const windowShaft = H.createVolumetricShaft(tracker, {
    topR: 1.55,
    botR: 3.15,
    height: 11.2,
    color: 0x93c5fd,
    opacity: 0.22,
  });
  windowShaft.mesh.position.set(2.45, 2.25, -0.35);
  windowShaft.mesh.rotation.set(0.68, 0, -0.06);
  group.add(windowShaft.mesh);

  // 3.2 粒子系统 ①：窗外 3D 冬雪斜飘粒子（位于 z ∈ [-5.1, -13.8]，永不穿模入室）
  const snowCount = 92;
  const snowGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.18));
  const snowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xeff6ff,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const outdoorSnowInst = new THREE.InstancedMesh(snowGeo, snowMat, snowCount);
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
      sc: 0.55 + Math.random() * 0.95,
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
    size: 0.34,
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
    interactableMarkers.push(marker);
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

    // 1. 地面出口光标与微交互光标呼吸动画
    for (let i = 0; i < portalMarkers.length; i++) portalMarkers[i].update(elapsed + i * 0.6);
    for (let i = 0; i < interactableMarkers.length; i++) interactableMarkers[i].update(elapsed + i * 0.8);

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
    const wallLampLvl = 0.55 + nightF * 0.55 + duskF * 0.35 - dreamBlend * 0.2;
    wallLampBulbMat.emissiveIntensity = 1.45 * wallLampLvl;
    for (let i = 0; i < wallLampHalos.length; i++) {
      const wh = wallLampHalos[i];
      wh.mat.opacity = Math.max(0.15, (0.44 + 0.12 * Math.sin(elapsed * 6.2 + wh.phase)) * wallLampLvl);
    }

    // 3. 床幔轻纱微柔呼吸摆动
    for (let i = 0; i < canopyDrapes.length; i++) {
      const cd = canopyDrapes[i];
      cd.mesh.rotation.z = Math.sin(elapsed * 1.15 + cd.phase) * (0.014 + curtainOpenVal * 0.012);
    }

    // 4. 飘窗帘平滑拉合动画 + 体积光柱与冷暖补光联动
    const targetCurtain = curtainIsOpen ? 1.0 : 0.0;
    curtainOpenVal += (targetCurtain - curtainOpenVal) * (1 - Math.exp(-cDt * 4.5));
    // 打开时压缩至两侧优雅褶皱（scale.x = 0.28），合上时展开覆盖全窗（scale.x = 1.02）
    const curScaleX = 1.02 - curtainOpenVal * 0.74;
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

    // 飘窗体积光柱联动窗帘与昼夜
    const shaftCol = duskF > 0.45 ? 0xffbe88 : nightF > 0.5 ? 0x8ec5ff : 0xfff3d8;
    const baseShaftOp = (0.045 + curtainOpenVal * 0.24) * (0.78 + sunF * 0.45 + duskF * 0.35 + nightF * 0.25) + flash * 0.28;
    windowShaft.mesh.scale.set(0.32 + curtainOpenVal * 0.78, 1.0, 0.35 + curtainOpenVal * 0.72);
    windowShaft.setState(shaftCol, baseShaftOp, elapsed);

    windowFillLight.color.setHex(shaftCol);
    windowFillLight.intensity = (0.35 + curtainOpenVal * 2.55) * (0.85 + sunF * 0.4 + nightF * 0.2) + flash * 3.0;

    // 5. 亮点①：爱丽丝干花风铃草拆信桌动画与 60 片花瓣星尘圆舞曲（含玩家走近魔力微光感应）
    const px = Number.isFinite(env.playerX) ? env.playerX : 99;
    const pz = Number.isFinite(env.playerZ) ? env.playerZ : 99;
    const nearLetter = Math.max(0, 1 - Math.hypot(px - -1.2, pz - -0.8) / 2.8);
    const nearHourglass = Math.max(0, 1 - Math.hypot(px - -5.4, pz - -1.1) / 2.8);
    const nearWindow = Math.max(0, 1 - Math.hypot(px - 2.6, pz - -1.5) / 3.2);
    lilyGlowMat.emissiveIntensity = 0.65 + nearWindow * 0.65 + 0.15 * Math.sin(elapsed * 2.5);
    mantelCrystal.mat.emissiveIntensity = 0.45 + 0.18 * Math.sin(elapsed * 2.2) + dreamBlend * 0.45;

    if (letterLiftTimer > 0) letterLiftTimer = Math.max(0, letterLiftTimer - cDt);
    const letterLiftTarget = letterLiftTimer > 0 ? 1.0 : 0.0;
    const curLiftY = (letterPivot.position.y - (deskH + 0.075)) / 0.22;
    const nextLift = curLiftY + (letterLiftTarget - curLiftY) * (1 - Math.exp(-cDt * 4.5));
    letterPivot.position.y = deskH + 0.075 + nextLift * 0.22 + (nextLift > 0.05 ? Math.sin(elapsed * 2.4) * 0.025 * nextLift : 0);
    letterPivot.rotation.x = nextLift * 0.46;
    letterSheetMat.emissiveIntensity = 0.12 + nextLift * 0.48 + nearLetter * 0.16;
    bfMat.emissiveIntensity = 0.36 + nextLift * 0.65 + nearLetter * 0.35;

    // 书桌暖黄台灯随拆信交互温柔增亮
    const deskBoost = 1.0 + nextLift * 0.55;
    const deskFlicker = 0.96 + 0.04 * Math.sin(elapsed * 6.8);
    deskLampLight.intensity = 3.1 * deskBoost * deskFlicker;
    lampShadeMat.emissiveIntensity = 1.75 * deskBoost;
    lampHaloMat.opacity = Math.min(0.95, 0.65 * deskBoost);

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
    starSandMat.emissiveIntensity = 1.2 + dreamBlend * 1.4 + nearHourglass * 0.55 + 0.25 * Math.sin(elapsed * 4.5);
    hgHaloMat.opacity = Math.min(0.96, 0.42 + dreamBlend * 0.52 + nearHourglass * 0.16 + 0.08 * Math.sin(elapsed * 3.8));
    hgHalo.scale.setScalar(1.45 + dreamBlend * 0.85 + nearHourglass * 0.22);

    // 床头灯与寝室主灯色温平滑向梦境星蓝过渡
    hourglassLight.color.copy(cWarmHg).lerp(cDreamHg, dreamBlend);
    hourglassLight.intensity = 2.0 + dreamBlend * 2.4 + 0.18 * Math.sin(elapsed * 3.4);
    roomAmbientLight.color.copy(cWarmAmb).lerp(cDreamAmb, dreamBlend * 0.65);
    roomAmbientLight.intensity = 2.15 + nightF * 0.35 + dreamBlend * 0.45;
    dreamCrystalPillowMat.emissiveIntensity = 0.38 + dreamBlend * 1.15;

    // 入梦传送阵响应
    dreamPortalPad.rotation.z = elapsed * (0.28 + dreamBlend * 0.85);
    dreamPortalPadMat.opacity = 0.36 + dreamBlend * 0.56 + 0.08 * Math.sin(elapsed * 3.2);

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
  // 【阶段 5：检查】tracker 统一零泄漏回收
  // ==========================================================================
  function dispose() {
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
 * 可逆隐藏 dorm.js 窗外低模占位景（z <= -9.5 的天空板、雪地板、方块钟塔与教学楼剪影、低模外景松树），
 * 完整保留窗外 3D 实时斜飘雪花（InstancedMesh），确保手绘全景 dorm_far.webp 透过高窗清晰无阻呈现。
 */
function hideBaseOutdoorPlaceholders(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.updateMatrixWorld(true);
  const worldPos = new THREE.Vector3();

  built.group.traverse((obj) => {
    if (!obj || obj === built.group) return;
    // 跳过 InstancedMesh（保留 dorm.js 窗外 92 枚 3D 飘雪粒子）
    if (obj.isInstancedMesh) return;
    if (!obj.isMesh && !obj.isSprite) return;

    obj.getWorldPosition(worldPos);
    // 严格仅针对后墙外低模外景占位网格（房间后墙在 z=-3.7，窗玻璃在 z=-4.28，所有室内家具均在 z > -4.3）
    if (worldPos.z > -9.5) return;

    hidden.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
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
    tint: 0xf4f8ff,
    emissiveIntensity: 0.56,
    parallax: 0.13,
    segsX: 36,
    segsY: 6,
    depthWrite: true,
  });
  backdrop.position.set(3.6, 3.35, -15.6);
  if (backdrop.mesh) {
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
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonHalo = new THREE.Sprite(moonHaloMat);
    moonHalo.position.set(11.6, 8.05, -13.85);
    moonHalo.scale.set(4.8, 4.8, 1);
    moonHalo.renderOrder = -7;
    group.add(moonHalo);

    skySheenMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    skySheen = new THREE.Sprite(skySheenMat);
    skySheen.position.set(3.8, 5.4, -14.2);
    skySheen.scale.set(16.0, 7.6, 1);
    skySheen.renderOrder = -8;
    group.add(skySheen);
  }

  // 4. 窗外学院雪谷缓流霜雾飘带（营造中远景层次感与空气透视）
  const mistTex = createFrostMistRibbonTexture(THREE, tracker);
  const mistBands = [];
  if (mistTex) {
    const mistSpecs = [
      { x: 1.8, y: 0.45, z: -12.4, w: 12.6, h: 3.1, baseOp: 0.16, speed: 0.28, phase: 0.5 },
      { x: 5.2, y: 1.05, z: -13.1, w: 14.2, h: 3.4, baseOp: 0.14, speed: -0.22, phase: 2.3 },
      { x: 3.1, y: 2.25, z: -13.5, w: 11.4, h: 2.6, baseOp: 0.09, speed: 0.18, phase: 4.1 },
    ];
    for (let i = 0; i < mistSpecs.length; i++) {
      const sp = mistSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xdbeafe,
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

  // 5. R1 & R7：窗外双纵深缓飘细雪与星尘微粒（H.createSunbeamDustMotes）
  //    严守位于窗玻璃 (z = -4.28) 外侧 z ∈ [-5.2, -12.2]，永不穿模入室
  const outerSnowMotesNear = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 44 : 92,
    width: 7.4,
    height: 5.8,
    depth: 3.4,
    colors: [0xf8fbff, 0xe0f2fe, 0xbae6fd, 0xfef3c7],
    size: 20,
    opacity: 0.78,
    speed: -0.26, // 轻微缓缓沉降的冬雪质感
    seed: 3121,
  });
  outerSnowMotesNear.position.set(2.6, 3.35, -7.2);
  if (outerSnowMotesNear.points) {
    outerSnowMotesNear.points.renderOrder = -3;
  }
  group.add(outerSnowMotesNear);

  const outerStarDustFar = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 32 : 68,
    width: 11.8,
    height: 6.6,
    depth: 3.2,
    colors: [0xe0f2fe, 0x93c5fd, 0xfde68a, 0xffffff],
    size: 24,
    opacity: 0.62,
    speed: 0.14, // 远景雪雾中轻微升腾的星霜浮尘
    seed: 3127,
  });
  outerStarDustFar.position.set(3.2, 3.65, -11.0);
  if (outerStarDustFar.points) {
    outerStarDustFar.points.renderOrder = -4;
  }
  group.add(outerStarDustFar);

  // ==========================================================================
  // 零每帧 GC：预分配昼夜四档（晨雪/晴午/暮霞/月夜星霜）调色缓冲
  // ==========================================================================
  const cDawnTint = new THREE.Color(0xeaf3ff);
  const cNoonTint = new THREE.Color(0xffffff);
  const cDuskTint = new THREE.Color(0xffd7ba);
  const cNightTint = new THREE.Color(0xcbdcff);

  const cDawnEmissive = new THREE.Color(0xd8e8ff);
  const cNoonEmissive = new THREE.Color(0xf4f9ff);
  const cDuskEmissive = new THREE.Color(0xffc99e);
  const cNightEmissive = new THREE.Color(0x9cb8f0);

  const cMistDay = new THREE.Color(0xe6f2ff);
  const cMistDusk = new THREE.Color(0xf8cfb4);
  const cMistNight = new THREE.Color(0x6e90cc);
  const cSheenDawn = new THREE.Color(0xbae6fd);
  const cSheenDusk = new THREE.Color(0xffc796);
  const cSheenNight = new THREE.Color(0x60a5fa);

  const tmpTint = new THREE.Color();
  const tmpEmissive = new THREE.Color();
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

    // 1. 远景全景弧幕视差与四档昼夜（晨雪/晴午/暮霞/月夜星霜）色温精准融合
    backdrop.update(t, env, camX);
    if (backdrop.material) {
      if (isDawn) {
        tmpTint.copy(cDawnTint);
        tmpEmissive.copy(cDawnEmissive);
      } else if (sunF >= duskF && sunF >= nightF) {
        tmpTint.copy(cNoonTint);
        tmpEmissive.copy(cNoonEmissive);
      } else if (duskF >= nightF) {
        tmpTint.copy(cDuskTint);
        tmpEmissive.copy(cDuskEmissive);
      } else {
        tmpTint.copy(cNightTint);
        tmpEmissive.copy(cNightEmissive);
      }
      if (duskF > 0.01 && !isDawn) {
        tmpTint.lerp(cDuskTint, Math.min(1, duskF * 0.55));
        tmpEmissive.lerp(cDuskEmissive, Math.min(1, duskF * 0.55));
      }
      if (fogD > 0.02) {
        tmpMist.copy(cMistDay);
        if (duskF > 0.01) tmpMist.lerp(cMistDusk, duskF * 0.6);
        if (nightF > 0.01) tmpMist.lerp(cMistNight, nightF * 0.72);
        tmpTint.lerp(tmpMist, Math.min(0.45, fogD * 0.42));
      }
      backdrop.material.color.copy(tmpTint);
      backdrop.material.emissive.copy(tmpEmissive);

      // 确保暮夜时段窗外依然明晰可赏，晴午清透通亮，雷电瞬闪映照窗景
      const baseLum = isDawn
        ? 0.72
        : (0.58 + sunF * 0.28 + duskF * 0.16 + nightF * 0.14);
      backdrop.material.emissiveIntensity = baseLum + flash * 0.65;
    }

    // 与弧幕同频的水平视差偏移（让暖窗光晕紧锁在手绘塔楼窗户之上）
    const backdropShiftX = backdrop.mesh ? backdrop.mesh.position.x : 0;

    // 2. 东翼钟楼与主殿暖窗柔光晕动态呼吸（暮夜温暖点亮，正午柔和收敛）
    const warmWindowPower = Math.max(0.18, 0.22 + duskF * 0.65 + nightF * 0.88 + (isDawn ? 0.42 : 0))
      * Math.max(0.42, 1.0 - fogD * 0.45);
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const sp = wg.spec;
      const flicker = 0.88 + 0.12 * Math.sin(t * sp.speed + sp.phase);
      wg.sprite.position.x = sp.x + backdropShiftX * 0.94;
      wg.mat.opacity = Math.min(0.86, sp.baseOp * warmWindowPower * flicker + flash * 0.12);
      const sc = sp.size * (0.94 + 0.08 * flicker);
      wg.sprite.scale.set(sc, sc, 1);
    }

    if (moonHalo && moonHaloMat) {
      moonHalo.position.x = 11.6 + backdropShiftX * 0.92;
      const moonVis = Math.max(0.05, nightF * 0.95 + duskF * 0.35 + (isDawn ? 0.25 : 0)) * (1 - fogD * 0.65);
      moonHaloMat.opacity = Math.min(0.62, 0.38 * moonVis * (0.92 + 0.08 * Math.sin(t * 0.9)));
    }

    if (skySheen && skySheenMat) {
      tmpMist.copy(cSheenDawn);
      if (duskF > 0.01) tmpMist.lerp(cSheenDusk, duskF * 0.72);
      if (nightF > 0.01) tmpMist.lerp(cSheenNight, nightF * 0.68);
      skySheenMat.color.copy(tmpMist);
      skySheen.position.x = 3.8 + backdropShiftX * 0.75;
      skySheenMat.opacity = Math.min(0.38, (0.12 + duskF * 0.08 + nightF * 0.10 + flash * 0.22) * (0.9 + 0.1 * Math.sin(t * 0.7)));
    }

    // 3. 窗外学院雪谷缓流霜雾飘带
    tmpMist.copy(cMistDay);
    if (duskF > 0.01) tmpMist.lerp(cMistDusk, duskF * 0.62);
    if (nightF > 0.01) tmpMist.lerp(cMistNight, nightF * 0.70);
    const windBoost = 0.75 + windS * 1.4;
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      const sp = mb.spec;
      mb.mesh.position.x = sp.x + Math.sin(t * 0.18 * windBoost + sp.phase) * 1.45 + camX * 0.09;
      mb.mesh.position.y = sp.y + Math.cos(t * 0.24 + sp.phase) * 0.12;
      mb.mat.color.copy(tmpMist);
      mb.mat.opacity = Math.min(0.36, sp.baseOp * (0.85 + fogD * 1.55 + nightF * 0.18) + flash * 0.08);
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
      color: 0x4b2f1d,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.56,
      metalness: 0.06,
    })),
    warmOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x764c2e,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.50,
      metalness: 0.05,
    })),
    oakPanelRepeat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3a24,
      bumpMap: cloneRepeat(walnutBump, 6, 1),
      bumpScale: 0.020,
      roughnessMap: cloneRepeat(walnutRough, 6, 1),
      roughness: 0.54,
      metalness: 0.05,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef5fd,
      bumpMap: ashlarBump,
      bumpScale: 0.024,
      roughnessMap: ashlarRough,
      roughness: 0.52,
      metalness: 0.06,
    })),
    marbleMolding: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f8fe,
      bumpMap: marbleBump,
      bumpScale: 0.018,
      roughnessMap: marbleRough,
      roughness: 0.30,
      metalness: 0.06,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.26,
      metalness: 0.86,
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
      roughness: 0.80,
      metalness: 0.04,
    })),
    snowCyanFabric: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeeff,
      bumpMap: tapestryBump,
      bumpScale: 0.010,
      roughness: 0.76,
      metalness: 0.03,
    })),
    creamLinen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7f2e6,
      roughness: 0.84,
      metalness: 0.02,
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
  // R2. 前景电影级移轴框景（z = 3.58 ~ 4.18，中轴视野 100% 通透）
  //     三跨雕花胡桃木哥特拱框 + 雪青/皇家蓝滚边褶皱垂帘 + 左右前景书桌角与矮凳
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dorm_near_foreground_frame';
  group.add(fgGroup);

  // 2.1 三跨前景雕花木拱框（中央主跨宽 10.8m，内缘 x = -4.90 ~ +5.90，hero/near/props/far 四机位零遮挡）
  const fgArchSpecs = [
    { x: -8.90, width: 6.48 },
    { x: 0.50,  width: 10.80 },
    { x: 9.40,  width: 5.72 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 6.55,
      frameWidth: 0.34,
      depth: 0.40,
      springRatio: 0.68,
      color: 0x5c3a24,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, fgArchZ);
    fgGroup.add(arch);
  }

  // 跨间木柱雕花线脚接缝柱、鎏金柱头与顶沿横额（严密衔接宿舍前坡顶梁）
  const fgPierXs = [-12.48, -5.26, 6.26, 12.60];
  const pierTrimGeo = tracker.geo(new THREE.BoxGeometry(0.42, 4.6, 0.52));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.18, 0.58));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.055, 0.62));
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

  // 2.2 前景左右褶皱皇家蓝×雪青滚边窗幔垂帘（H.createDrapedFabricBanner）
  //     紧贴木拱柱内侧，形成优雅窥入温馨宿舍的画框，绝不进入中央 x ∈ [-4.1, +5.1] 主视域
  const fgCurtainZ = fgArchZ - 0.36; // z = 3.82
  const fgCurtainSpecs = [
    // 主视域左侧：深皇家蓝主幔 + 内叠雪青薄纱伴帘
    { x: -4.76, w: 0.92, h: 4.92, primary: '#1644a8', accent: '#e5c16b', phase: 0.3, tieDir: -1 },
    { x: -4.34, w: 0.48, h: 4.78, primary: '#cde6ff', accent: '#e5c16b', phase: 1.1, tieDir: -1, zOff: -0.08 },
    // 主视域右侧：深皇家蓝主幔 + 内叠雪青薄纱伴帘
    { x: 5.76,  w: 0.92, h: 4.92, primary: '#1644a8', accent: '#e5c16b', phase: 2.0, tieDir: 1 },
    { x: 5.34,  w: 0.48, h: 4.78, primary: '#cde6ff', accent: '#e5c16b', phase: 2.8, tieDir: 1, zOff: -0.08 },
    // 左右外跨护角垂幔（左右漫游至床区与壁炉区时同步提供柔美框景）
    { x: -11.98, w: 0.86, h: 4.86, primary: '#1644a8', accent: '#e5c16b', phase: 3.6, tieDir: -1 },
    { x: 12.08,  w: 0.86, h: 4.86, primary: '#1644a8', accent: '#e5c16b', phase: 4.5, tieDir: 1 },
  ];

  const tieLoopGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.020, 8, 16));
  const tasselGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.19, 8));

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
    swayingFabrics.push({ handle: drape, phase: cs.phase, amp: 0.58 });

    // 主丝绒垂帘加装香槟金束腰环与流苏穗
    if (!cs.zOff) {
      const tie = new THREE.Mesh(tieLoopGeo, mats.champagneGold);
      tie.rotation.x = Math.PI * 0.5;
      tie.scale.set(1.15, 0.54, 1.0);
      tie.position.set(cs.x, 2.18, cz + 0.04);
      const tassel = new THREE.Mesh(tasselGeo, mats.champagneGold);
      tassel.position.set(cs.x + cs.tieDir * 0.28, 2.02, cz + 0.06);
      fgGroup.add(tie, tassel);
    }
  }

  // 上沿拱肩雪青/皇家蓝滚边斜垂窗幔（仅轻触画面左上/右上高角 y ≈ 5.82，绝不压低天顶视线）
  [
    { x: -3.72, rz: -0.34, phase: 0.8 },
    { x: 4.72,  rz: 0.34,  phase: 2.4 },
  ].forEach((sw) => {
    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.56,
      height: 0.64,
      primaryColor: '#1a4bb8',
      accentColor: '#e5c16b',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.07,
      tieBack: false,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    swag.position.set(sw.x, 5.88, fgArchZ - 0.34);
    swag.rotation.z = sw.rz;
    fgGroup.add(swag);
    swayingFabrics.push({ handle: swag, phase: sw.phase, amp: 0.32 });
  });

  // 2.3 左前景雕花橡木书桌角（x = -4.38, z = 3.62 > walkBounds.maxZ = 2.5）
  //     仅露出优雅的一角进入 hero 画面左下景深区，赋予真实少女书斋的近景层次
  const fgDeskCorner = new THREE.Group();
  fgDeskCorner.position.set(-4.38, 0, 3.62);
  fgDeskCorner.rotation.y = 0.36;
  const fgTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.07, 0.72)), mats.warmOakTrim);
  fgTop.position.y = 0.76;
  const fgApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.14, 0.60)), mats.carvedWalnut);
  fgApron.position.y = 0.66;
  const fgRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.022, 0.74)), mats.champagneGold);
  fgRim.position.y = 0.725;
  const fgLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.032, 0.10),
    new THREE.Vector2(0.024, 0.42),
    new THREE.Vector2(0.044, 0.56),
    new THREE.Vector2(0.036, 0.72),
  ];
  const fgLegGeo = tracker.geo(new THREE.LatheGeometry(fgLegProfile, 10));
  [[-0.46, -0.26], [0.46, -0.26], [-0.46, 0.26], [0.46, 0.26]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(fgLegGeo, mats.carvedWalnut);
    leg.position.set(lx, 0, lz);
    fgDeskCorner.add(leg);
  });
  // 桌角精致小物：合拢的深蓝皮面笔记夹 + 鎏金书立 + 折起的雪青丝巾
  const fgFolio = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.038, 0.24)), mats.royalVelvet);
  fgFolio.position.set(0.18, 0.815, -0.06);
  fgFolio.rotation.y = -0.28;
  const fgFolioClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.042, 0.045)), mats.champagneGold);
  fgFolioClasp.position.set(0.32, 0.816, -0.02);
  fgFolioClasp.rotation.y = -0.28;
  const fgBrassBookend = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.19, 0.16)), mats.antiqueBrass);
  fgBrassBookend.position.set(-0.22, 0.89, 0.04);
  const fgCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.024, 0.28)), mats.snowCyanFabric);
  fgCloth.position.set(-0.26, 0.808, -0.10);
  fgCloth.rotation.y = 0.24;
  fgDeskCorner.add(fgTop, fgApron, fgRim, fgFolio, fgFolioClasp, fgBrassBookend, fgCloth);
  fgGroup.add(fgDeskCorner);

  // 2.4 右前景雕花矮圆凳与雪青针织搭巾（x = 5.36, z = 3.58 > walkBounds.maxZ = 2.5）
  const fgStool = new THREE.Group();
  fgStool.position.set(5.36, 0, 3.58);
  const stSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.36, 0.12, 16)), mats.royalVelvet);
  stSeat.position.y = 0.44;
  const stTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.018, 8, 22)), mats.champagneGold);
  stTrim.rotation.x = Math.PI * 0.5;
  stTrim.position.y = 0.39;
  const stWoodRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.37, 0.34, 0.07, 16)), mats.carvedWalnut);
  stWoodRim.position.y = 0.35;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const sLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.018, 0.36, 8)), mats.carvedWalnut);
    sLeg.position.set(Math.cos(a) * 0.24, 0.17, Math.sin(a) * 0.24);
    sLeg.rotation.z = -Math.cos(a) * 0.12;
    sLeg.rotation.x = Math.sin(a) * 0.12;
    fgStool.add(sLeg);
  }
  const stShawl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.075, 0.32)), mats.snowCyanFabric);
  stShawl.position.set(-0.04, 0.535, 0.02);
  stShawl.rotation.y = 0.42;
  fgStool.add(stSeat, stTrim, stWoodRim, stShawl);
  fgGroup.add(fgStool);

  // ==========================================================================
  // R3. 中景室内建筑解积木化：
  //     哥特斜角拱窗套 + 雕花窗台托架 + 木质嵌线护墙板 + 踢脚线/檐口线脚 + 屋架装饰
  // ==========================================================================
  const archGroup = new THREE.Group();
  archGroup.name = 'dorm_near_midground_architecture';
  group.add(archGroup);

  // 3.1 雪景飘窗斜角雪瓷哥特拱窗套（精准对齐 dorm.js x=2.6, y=0.92..5.55 开口，tracery=false 绝不挡窗外全景！）
  const bayWindowArch = H.createExtrudedGothicArch(tracker, {
    width: 4.24,
    height: 4.74,
    frameWidth: 0.24,
    depth: 0.28,
    springRatio: 0.72,
    color: 0xf1f6fd,
    accentColor: 0xe5c16b,
    tracery: false,
    stainedGlass: false,
    pillarBases: false,
    withShadow: false,
  });
  bayWindowArch.position.set(2.6, 0.94, backZ + 0.16);
  archGroup.add(bayWindowArch);

  // 飘窗雕花橡木窗台沿线脚 + 4 座雕花木托架（彻底消除窗台箱体方正感）
  const sillMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.92, 0.075, 0.22)), mats.warmOakTrim);
  sillMolding.position.set(2.6, 0.89, backZ + 0.34);
  const sillGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.86, 0.025, 0.24)), mats.champagneGold);
  sillGoldLine.position.set(2.6, 0.84, backZ + 0.35);
  archGroup.add(sillMolding, sillGoldLine);

  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.38, 0.24));
  const corbelBeadGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 8));
  [0.62, 1.92, 3.28, 4.58].forEach((cx) => {
    const cb = new THREE.Mesh(corbelGeo, mats.carvedWalnut);
    cb.position.set(cx, 0.68, backZ + 0.33);
    const bead = new THREE.Mesh(corbelBeadGeo, mats.champagneGold);
    bead.position.set(cx, 0.50, backZ + 0.42);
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

  // 3.2 后墙木质嵌线浮雕护墙板、鎏金腰线压条、阶梯踢脚线与墙顶冠檐线脚
  const wainscotPanels = [
    // 后墙左段（避开床头、床头柜、书桌后方视线死角，在全部外露区铺展细腻木框）
    { x: -11.4, w: 1.35 },
    { x: -9.8,  w: 1.35 },
    { x: -4.72, w: 0.78 },
    { x: -0.18, w: 0.62 },
    // 后墙右段（飘窗与壁炉之间、壁炉与书架之间、书架右侧）
    { x: 5.42,  w: 0.92 },
    { x: 12.18, w: 1.05 },
  ];
  const panelFrameMat = mats.carvedWalnut;
  const panelInnerMat = mats.warmOakTrim;
  for (let i = 0; i < wainscotPanels.length; i++) {
    const wp = wainscotPanels[i];
    const outerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w, 1.06, 0.045)), panelFrameMat);
    outerBox.position.set(wp.x, 0.84, backZ + 0.18);
    const innerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.18, 0.84, 0.055)), panelInnerMat);
    innerBox.position.set(wp.x, 0.84, backZ + 0.185);
    const goldInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wp.w - 0.12, 0.022, 0.062)), mats.champagneGold);
    goldInlay.position.set(wp.x, 1.32, backZ + 0.188);
    archGroup.add(outerBox, innerBox, goldInlay);
  }

  // 后墙连续护墙鎏金细腰线 + 阶梯式踢脚线 + 墙顶哥特齿饰檐口线脚
  const wallSpans = [
    { cx: -6.5, w: 13.75 },
    { cx: 9.1,  w: 8.55 },
  ];
  for (let i = 0; i < wallSpans.length; i++) {
    const sp = wallSpans[i];
    const goldChair = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.032, 0.44)), mats.champagneGold);
    goldChair.position.set(sp.cx, 1.62, backZ + 0.05);
    const baseCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.055, 0.46)), mats.warmOakTrim);
    baseCap.position.set(sp.cx, 0.18, backZ + 0.06);
    const crownMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.16, 0.44)), mats.carvedWalnut);
    crownMolding.position.set(sp.cx, 6.24, backZ + 0.06);
    const crownGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sp.w, 0.032, 0.46)), mats.champagneGold);
    crownGold.position.set(sp.cx, 6.14, backZ + 0.07);
    archGroup.add(goldChair, baseCap, crownMolding, crownGold);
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

  // 3.3 七榀屋架后墙承重木柱增设雕花石柱座、鎏金柱头环与黄铜桁架铆钉
  const trussXs = [-12.2, -8.2, -4.1, 0.0, 4.9, 8.8, 12.2];
  const postBaseGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.28, 0.46));
  const postCapGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.16, 0.44));
  const postGoldGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.042, 0.46));
  const tieBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  for (let i = 0; i < trussXs.length; i++) {
    const tx = trussXs[i];
    const pBase = new THREE.Mesh(postBaseGeo, mats.porcelainStone);
    pBase.position.set(tx, 0.14, backZ + 0.15);
    const pCap = new THREE.Mesh(postCapGeo, mats.warmOakTrim);
    pCap.position.set(tx, 6.24, backZ + 0.15);
    const pGold = new THREE.Mesh(postGoldGeo, mats.champagneGold);
    pGold.position.set(tx, 6.14, backZ + 0.15);
    const pMidGold = new THREE.Mesh(postGoldGeo, mats.antiqueBrass);
    pMidGold.position.set(tx, 1.56, backZ + 0.15);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.champagneGold);
    tieBoss.position.set(tx, 6.38, 0.4);
    tieBoss.scale.set(1.2, 0.7, 1.2);
    archGroup.add(pBase, pCap, pGold, pMidGold, tieBoss);
  }

  // 3.4 壁炉架雕花大理石齿饰线脚与左侧 312 门框斜角哥特拱券强化
  const mantelDentilGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.08, 0.12));
  const mantelDentilInst = new THREE.InstancedMesh(mantelDentilGeo, mats.marbleMolding, 11);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < 11; i++) {
    tmpDummy.position.set(6.15 + i * 0.25, 2.26, -2.47);
    tmpDummy.rotation.set(0, 0, 0);
    tmpDummy.scale.set(1, 1, 1);
    tmpDummy.updateMatrix();
    mantelDentilInst.setMatrixAt(i, tmpDummy.matrix);
  }
  mantelDentilInst.instanceMatrix.needsUpdate = true;
  const mantelGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.16, 0.036, 0.98)), mats.champagneGold);
  mantelGoldTrim.position.set(7.4, 2.48, -2.95);
  archGroup.add(mantelDentilInst, mantelGoldTrim);

  // 左侧 312 号宿舍主门斜角哥特门券套（x = -12.96, z = 0.9）
  const leftDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 1.88,
    height: 3.85,
    frameWidth: 0.20,
    depth: 0.22,
    springRatio: 0.74,
    color: 0xeef5fd,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  leftDoorArch.position.set(-12.96, 0, 0.9);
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

  // 四边雪青与鎏金双叠丝线镶边（严密贴合原软毯顶部 y = 0.027 之上 0.003m，零 Z-fighting）
  const borderBarX = tracker.geo(new THREE.BoxGeometry(rugW - 0.16, 0.006, 0.075));
  const borderBarZ = tracker.geo(new THREE.BoxGeometry(0.075, 0.006, rugD - 0.16));
  const innerBarX = tracker.geo(new THREE.BoxGeometry(rugW - 0.56, 0.006, 0.042));
  const innerBarZ = tracker.geo(new THREE.BoxGeometry(0.042, 0.006, rugD - 0.56));

  [-rugD * 0.5 + 0.12, rugD * 0.5 - 0.12].forEach((oz) => {
    const bx = new THREE.Mesh(borderBarX, mats.snowCyanFabric);
    bx.position.set(rugCx, rugTopY, rugCz + oz);
    floorGroup.add(bx);
  });
  [-rugW * 0.5 + 0.12, rugW * 0.5 - 0.12].forEach((ox) => {
    const bz = new THREE.Mesh(borderBarZ, mats.snowCyanFabric);
    bz.position.set(rugCx + ox, rugTopY, rugCz);
    floorGroup.add(bz);
  });
  [-rugD * 0.5 + 0.30, rugD * 0.5 - 0.30].forEach((oz) => {
    const ix = new THREE.Mesh(innerBarX, mats.champagneGold);
    ix.position.set(rugCx, rugTopY + 0.001, rugCz + oz);
    floorGroup.add(ix);
  });
  [-rugW * 0.5 + 0.30, rugW * 0.5 - 0.30].forEach((ox) => {
    const iz = new THREE.Mesh(innerBarZ, mats.champagneGold);
    iz.position.set(rugCx + ox, rugTopY + 0.001, rugCz);
    floorGroup.add(iz);
  });

  // 左右两侧各 36 束独立立体流苏绒穗（单 Draw Call InstancedMesh）
  const tasselPerSide = 36;
  const fringeStrandGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.014, 0.20, 5));
  fringeStrandGeo.rotateZ(Math.PI * 0.5);
  const fringeInst = new THREE.InstancedMesh(fringeStrandGeo, mats.creamLinen, tasselPerSide * 2);
  let fIdx = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < tasselPerSide; i++) {
      const u = (i + 0.5) / tasselPerSide;
      const fz = rugCz - rugD * 0.48 + u * (rugD * 0.96);
      const fx = rugCx + side * (rugW * 0.5 + 0.11);
      tmpDummy.position.set(fx, 0.011, fz);
      tmpDummy.rotation.set(0, ((i % 3) - 1) * 0.07, 0);
      tmpDummy.scale.set(1, 0.72, 1);
      tmpDummy.updateMatrix();
      fringeInst.setMatrixAt(fIdx++, tmpDummy.matrix);
    }
  }
  fringeInst.instanceMatrix.needsUpdate = true;
  floorGroup.add(fringeInst);

  // 4.3 床畔雪青椭圆形编织软垫小地毯（承接床脚与棉拖鞋，提升宿舍治愈生活感）
  const bedsideRugGroup = new THREE.Group();
  bedsideRugGroup.position.set(-7.15, 0.012, -0.78);
  const brOuter = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.20, 0.018, 28)), mats.snowCyanFabric);
  brOuter.scale.set(1.18, 1.0, 0.68);
  brOuter.receiveShadow = true;
  const brInner = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.96, 0.96, 0.021, 28)), mats.royalVelvet);
  brInner.scale.set(1.18, 1.0, 0.68);
  const brGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.98, 0.014, 6, 36)), mats.champagneGold);
  brGold.rotation.x = Math.PI * 0.5;
  brGold.scale.set(1.18, 0.68, 1.0);
  brGold.position.y = 0.012;
  bedsideRugGroup.add(brOuter, brInner, brGold);
  floorGroup.add(bedsideRugGroup);

  // 4.4 全场所有床脚、书桌、椅子、衣柜/衣帽架、书架、壁炉、皮箱、前景家具接触阴影
  const shadowSpecs = [
    // 雕花四柱床主体 + 4 根床柱压地阴影
    { x: -7.30, z: -2.38, w: 3.18, d: 2.94, op: 0.46, y: 0.009, shape: 'rect' },
    { x: -8.62, z: -1.16, w: 0.46, d: 0.46, op: 0.42, y: 0.011, shape: 'oval' },
    { x: -5.98, z: -1.16, w: 0.46, d: 0.46, op: 0.42, y: 0.011, shape: 'oval' },
    // 床畔复古行李皮箱
    { x: -9.65, z: -2.75, w: 1.76, d: 0.96, op: 0.44, y: 0.009, shape: 'rect', rotY: 0.25 },
    // 床头柜（梦境沙漏座）
    { x: -5.25, z: -2.72, w: 1.42, d: 1.14, op: 0.44, y: 0.009, shape: 'rect' },
    // 双人橡木书桌整底 + 左右抽屉墩加深阴影
    { x: -2.20, z: -2.88, w: 4.02, d: 1.56, op: 0.44, y: 0.009, shape: 'rect' },
    { x: -3.52, z: -2.88, w: 1.04, d: 1.38, op: 0.42, y: 0.010, shape: 'rect' },
    { x: -0.88, z: -2.88, w: 1.04, d: 1.38, op: 0.42, y: 0.010, shape: 'rect' },
    // 两把橡木书椅
    { x: -2.92, z: -2.20, w: 1.04, d: 1.02, op: 0.40, y: 0.010, shape: 'oval' },
    { x: -1.36, z: -2.16, w: 1.04, d: 1.02, op: 0.40, y: 0.010, shape: 'oval' },
    // 飘窗底座前缘压地阴影
    { x: 2.60,  z: -3.44, w: 5.15, d: 0.95, op: 0.40, y: 0.009, shape: 'rect' },
    // 衣帽架底座
    { x: 5.45,  z: -2.85, w: 1.12, d: 1.12, op: 0.44, y: 0.010, shape: 'oval' },
    // 雪白雕刻壁炉与炉前护网
    { x: 7.40,  z: -2.88, w: 3.35, d: 1.42, op: 0.46, y: 0.009, shape: 'rect' },
    // 高大橡木书架
    { x: 10.35, z: -3.12, w: 2.84, d: 1.16, op: 0.46, y: 0.009, shape: 'rect' },
    // 基底前景扶手椅、毛线篮、右圆边几
    { x: -9.60, z: 3.15,  w: 1.62, d: 1.52, op: 0.44, y: 0.009, shape: 'oval' },
    { x: -8.35, z: 3.25,  w: 0.88, d: 0.88, op: 0.38, y: 0.009, shape: 'oval' },
    { x: 9.55,  z: 3.12,  w: 1.18, d: 1.18, op: 0.42, y: 0.009, shape: 'oval' },
    // 本层新增左前景书桌角与右前景雕花矮凳
    { x: -4.38, z: 3.62,  w: 1.46, d: 1.02, op: 0.42, y: 0.009, shape: 'rect', rotY: 0.36 },
    { x: 5.36,  z: 3.58,  w: 1.06, d: 1.06, op: 0.40, y: 0.009, shape: 'oval' },
    // 中央软毯外圈柔和贴地阴影 + 床边小地毯贴地阴影
    { x: rugCx, z: rugCz, w: rugW + 0.56, d: rugD + 0.48, op: 0.24, y: 0.006, shape: 'rect' },
    { x: -7.15, z: -0.78, w: 2.95, d: 1.75, op: 0.24, y: 0.007, shape: 'oval' },
  ];
  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    addContactShadow(s.x, s.z, s.w, s.d, s.op, { shape: s.shape, y: s.y, rotY: s.rotY || 0 });
  }
  // 7 根后墙承重柱底阴影
  for (let i = 0; i < trussXs.length; i++) {
    addContactShadow(trussXs[i], backZ + 0.22, 0.86, 0.72, 0.34, { shape: 'rect', y: 0.008 });
  }

  // ==========================================================================
  // R7. 室内飘窗斜光暖金与冰蓝微尘（H.createSunbeamDustMotes）
  // ==========================================================================
  const windowShaftMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 78,
    width: 4.6,
    height: 3.6,
    depth: 3.8,
    colors: [0xfff2cc, 0xffe09e, 0xe0f2fe, 0xbae6fd],
    size: 18,
    opacity: 0.56,
    speed: 0.18,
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
    mats.woodFloorGlaze.opacity = 0.09 + sunF * 0.06 + duskF * 0.05 + nightF * 0.04;

    // 3. 接触阴影强度随室内亮度自然微调
    const aoScale = 0.86 + sunF * 0.14 + duskF * 0.06;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * aoScale);
    }

    // 4. 飘窗斜光暖尘浮动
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

/** 定制 Canvas 贴图 ①：希尔维亚暖灯下摊开的少女手账本内页（字迹 + 风铃草素描 + 茶杯涂鸦） */
function createGirlJournalSpreadTexture(THREE, tracker) {
  const w = 512;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润米白手工纸跨页底色
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.0, '#f3e8d2');
  bg.addColorStop(0.46, '#fcf7ec');
  bg.addColorStop(0.50, '#d8c5a3');
  bg.addColorStop(0.54, '#fcf7ec');
  bg.addColorStop(1.0, '#f2e6ce');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 左右页香槟金内边框
  ctx.strokeStyle = 'rgba(196, 158, 92, 0.58)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 222, 348);
  ctx.strokeRect(272, 18, 222, 348);

  // 左页：日期抬头与细横格、工整冰蓝墨水手账字迹
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'italic bold 16px Georgia, serif';
  ctx.fillText('Frost Month · Room 312', 30, 46);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(30, 56);
  ctx.lineTo(226, 56);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(140, 120, 92, 0.22)';
  ctx.lineWidth = 1;
  for (let y = 84; y <= 240; y += 22) {
    ctx.beginPath();
    ctx.moveTo(30, y);
    ctx.lineTo(224, y);
    ctx.stroke();
  }

  // 纤细手写笔迹波纹
  ctx.strokeStyle = 'rgba(30, 58, 118, 0.72)';
  ctx.lineWidth = 1.7;
  const leftWidths = [176, 188, 162, 182, 154, 172, 128];
  for (let r = 0; r < leftWidths.length; r++) {
    const ly = 80 + r * 22;
    ctx.beginPath();
    ctx.moveTo(34, ly);
    for (let x = 34; x < 34 + leftWidths[r]; x += 10) {
      ctx.lineTo(x + 5, ly - 3.2 + Math.sin(x * 0.22 + r * 1.4) * 2.4);
      ctx.lineTo(x + 10, ly - 0.5);
    }
    ctx.stroke();
  }

  // 左页下方：冰蓝墨水绘制的雪晶六芒星与茶杯小简笔画
  const sx = 86;
  const sy = 304;
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(a) * 26, sy + Math.sin(a) * 26);
    ctx.stroke();
  }
  // 小茶杯简笔
  ctx.strokeStyle = '#8b5e34';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(178, 304, 18, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(156, 304);
  ctx.lineTo(200, 304);
  ctx.moveTo(154, 324);
  ctx.lineTo(202, 324);
  ctx.stroke();

  // 右页：淡蓝风铃草水彩标本草图与简短笔记
  ctx.strokeStyle = '#47755a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(324, 290);
  ctx.bezierCurveTo(318, 210, 342, 145, 368, 92);
  ctx.stroke();

  const bells = [
    [354, 120, 0.3],
    [382, 146, 0.45],
    [336, 174, -0.35],
    [364, 206, 0.28],
  ];
  for (let i = 0; i < bells.length; i++) {
    const [bx, by, rot] = bells[i];
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.fillStyle = '#93c5fd';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-12, 10, -13, 22);
    ctx.lineTo(0, 17);
    ctx.lineTo(13, 22);
    ctx.quadraticCurveTo(12, 10, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // 右页侧栏魔力要点
  ctx.strokeStyle = 'rgba(42, 62, 104, 0.68)';
  ctx.lineWidth = 1.6;
  for (let r = 0; r < 5; r++) {
    const ly = 256 + r * 20;
    ctx.beginPath();
    ctx.moveTo(292, ly);
    for (let x = 292; x < 464 - (r === 4 ? 46 : 0); x += 10) {
      ctx.lineTo(x + 5, ly - 2.6 + Math.cos(x * 0.19 + r) * 2.0);
      ctx.lineTo(x + 10, ly);
    }
    ctx.stroke();
  }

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

/** 定制 Canvas 贴图 ④：宿舍墙面挂画 — 圣阿斯拉东翼暮雪钟塔水彩素描 */
function createEastWingSnowSketchTexture(THREE, tracker) {
  const w = 384;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 淡雅水彩冷暖暮雪天空
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0.0, '#1e3568');
  sky.addColorStop(0.5, '#4b73b4');
  sky.addColorStop(0.85, '#c7d9f2');
  sky.addColorStop(1.0, '#fae0c2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 远山与雪坡
  ctx.fillStyle = '#8fa8cc';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.68);
  ctx.quadraticCurveTo(w * 0.3, h * 0.50, w * 0.62, h * 0.62);
  ctx.quadraticCurveTo(w * 0.85, h * 0.52, w, h * 0.66);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // 圣阿斯拉东翼白石尖顶建筑与钟塔剪影
  ctx.fillStyle = '#e8f1fb';
  ctx.fillRect(46, 108, 126, 86);
  ctx.fillStyle = '#1d3e80';
  ctx.beginPath();
  ctx.moveTo(38, 108);
  ctx.lineTo(109, 64);
  ctx.lineTo(180, 108);
  ctx.closePath();
  ctx.fill();

  // 中右高耸大钟塔
  ctx.fillStyle = '#eff6ff';
  ctx.fillRect(218, 66, 46, 132);
  ctx.fillStyle = '#183672';
  ctx.beginPath();
  ctx.moveTo(210, 66);
  ctx.lineTo(241, 18);
  ctx.lineTo(272, 66);
  ctx.closePath();
  ctx.fill();

  // 暖金发光表盘与拱窗
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(241, 96, 11, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(62 + i * 26, 134, 12, 22);
  }

  // 雪地前景与落雪点缀
  ctx.fillStyle = '#f0f7ff';
  ctx.fillRect(0, h * 0.76, w, h * 0.24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  for (let i = 0; i < 48; i++) {
    const sx = (i * 53) % w;
    const sy = (i * 37) % (h * 0.85);
    ctx.beginPath();
    ctx.arc(sx, sy, i % 3 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 纤细手绘墨线描边
  ctx.strokeStyle = 'rgba(30, 52, 92, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(218, 66, 46, 132);

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 定制 Canvas 贴图 ⑤：墙面小画框 — 冰蓝风铃草与冬雪植物素描 */
function createFrostBotanicalSketchTexture(THREE, tracker) {
  const w = 224;
  const h = 288;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#f5f0e4');
  bg.addColorStop(1, '#e8dec9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#c8a660';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // 优雅纤细绿茎与淡冰蓝钟花
  ctx.strokeStyle = '#406e54';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(106, 246);
  ctx.bezierCurveTo(96, 174, 118, 116, 136, 62);
  ctx.stroke();

  const blossoms = [
    [122, 82, -0.35],
    [144, 108, 0.35],
    [98, 134, -0.4],
    [128, 162, 0.3],
  ];
  for (let i = 0; i < blossoms.length; i++) {
    const [bx, by, rot] = blossoms[i];
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.fillStyle = '#93c5fd';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-14, 12, -16, 26);
    ctx.lineTo(0, 20);
    ctx.lineTo(16, 26);
    ctx.quadraticCurveTo(14, 12, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#334668';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Campanula Glacialis · St. Asra', w * 0.5, 264);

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

  // 预建精雕水滴火焰 LatheGeometry 与柔光材质
  const candleTeardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.020),
    new THREE.Vector2(0.025, 0.048),
    new THREE.Vector2(0.015, 0.088),
    new THREE.Vector2(0.004, 0.122),
    new THREE.Vector2(0.001, 0.138),
  ], 10));

  const hearthFlameOuterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.20, 0.24),
    new THREE.Vector2(0.12, 0.48),
    new THREE.Vector2(0.045, 0.68),
    new THREE.Vector2(0.002, 0.80),
  ], 12));

  const hearthFlameCoreGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.10, 0.06),
    new THREE.Vector2(0.11, 0.18),
    new THREE.Vector2(0.055, 0.36),
    new THREE.Vector2(0.002, 0.50),
  ], 10));

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const candleCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
    transparent: true,
    opacity: 0.96,
  }));
  const candleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd278,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xff8c38,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffefaa,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffa852,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry || obj.geometry.type !== 'ConeGeometry') return;
    if (!obj.material || !obj.material.isMeshBasicMaterial) return;

    obj.getWorldPosition(worldPos);
    const params = obj.geometry.parameters || {};
    const radius = params.radius || 0;
    const height = params.height || 0;

    // 1. 壁炉 3 枚硬圆锥火焰（x ≈ 7.4, y ∈ [0.3, 0.9], z ≈ -2.85, radius ∈ [0.14, 0.30]）
    if (Math.abs(worldPos.x - 7.4) < 0.8 && worldPos.y < 1.1 && Math.abs(worldPos.z - (-2.85)) < 0.7 && radius >= 0.12) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;

      const fg = new THREE.Group();
      fg.position.set(worldPos.x, worldPos.y - height * 0.42, worldPos.z);
      const scaleK = Math.max(0.62, radius / 0.24);
      const outer = new THREE.Mesh(hearthFlameOuterGeo, hearthOuterMat);
      outer.scale.set(scaleK, scaleK * 1.05, scaleK);
      const core = new THREE.Mesh(hearthFlameCoreGeo, hearthCoreMat);
      core.scale.set(scaleK * 0.92, scaleK * 0.95, scaleK * 0.92);
      const halo = new THREE.Sprite(hearthHaloMat);
      halo.position.y = 0.28 * scaleK;
      halo.scale.set(1.05 * scaleK, 1.18 * scaleK, 1);
      fg.add(outer, core, halo);
      container.add(fg);
      upgradedFlames.push({ group: fg, outer, core, kind: 'hearth', phase: upgradedFlames.length * 1.9, baseScale: scaleK });
      return;
    }

    // 2. 壁炉架蜡烛焰与拱顶吊灯蜡烛焰（小硬圆锥：radius <= 0.06, height <= 0.18）
    if (radius > 0.01 && radius <= 0.065 && height <= 0.20) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;

      const cg = new THREE.Group();
      cg.position.set(worldPos.x, worldPos.y - height * 0.42, worldPos.z);
      const drop = new THREE.Mesh(candleTeardropGeo, candleCoreMat);
      const halo = new THREE.Sprite(candleHaloMat);
      halo.position.y = 0.068;
      halo.scale.set(0.36, 0.36, 1);
      cg.add(drop, halo);
      container.add(cg);
      upgradedFlames.push({ group: cg, outer: drop, core: null, kind: 'candle', phase: upgradedFlames.length * 1.37, baseScale: 1.0 });
    }
  });

  return { container, hidden, upgradedFlames };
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

  // 2. 雪瓷蓝金夜茶组（H.createTeaServiceSet：雪瓷茶壶、双人杯碟、三层点心碟、蕾丝桌垫与茶雾）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.72,
    includeStand: true,
    cups: 2,
    laceDoily: true,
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
  const amberShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffe8b6,
    emissive: new THREE.Color(0xffb44c),
    emissiveIntensity: 1.55,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.90,
    side: THREE.DoubleSide,
  }));
  const shadeMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(shadeProfile, 16)), amberShadeMat);
  const shadeRimBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.007, 8, 24)), mats.gold);
  shadeRimBot.rotation.x = Math.PI * 0.5;
  shadeRimBot.position.y = 0.28;
  const shadeFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), mats.gold);
  shadeFinial.scale.set(0.85, 1.45, 0.85);
  shadeFinial.position.y = 0.525;
  const bulbCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
  const bulbCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 10, 8)), bulbCoreMat);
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
  if (glowTex) {
    lampHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffcf78,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    lampHalo = new THREE.Sprite(lampHaloMat);
    lampHalo.position.set(0, 0.38, 0.02);
    lampHalo.scale.set(1.48, 1.48, 1);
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
    ...(journalTex ? { map: journalTex } : {}),
    color: journalTex ? 0xffffff : 0xf9f2e4,
    emissive: new THREE.Color(0xffdfa6),
    emissiveIntensity: 0.08,
    roughness: 0.80,
    side: THREE.DoubleSide,
  }));
  journalRig.add(new THREE.Mesh(spreadGeo, journalSpreadMat));

  // 冰蓝丝带书签
  const jRibbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.018, 0.02),
    new THREE.Vector3(0.02, 0.022, 0.13),
    new THREE.Vector3(0.05, 0.006, 0.19),
  ]);
  journalRig.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(jRibbonCurve, 10, 0.0045, 5, false)), mats.iceBlue));

  // 象牙白羽毛笔斜倚于手账旁
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.003, 0.006, 0.24, 6)), mats.creamFeather);
  quillShaft.position.set(0.24, 0.036, -0.02);
  quillShaft.rotation.set(0.25, 0.4, 1.32);
  const quillPlume = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.14, 6)), mats.creamFeather);
  quillPlume.scale.set(0.45, 1.0, 1.15);
  quillPlume.position.set(0.31, 0.062, -0.05);
  quillPlume.rotation.set(0.25, 0.4, -0.25);
  journalRig.add(quillShaft, quillPlume);

  // 冰蓝火漆印章（黄铜雕柄 + 冰蓝腊印台）
  const sealGroup = new THREE.Group();
  sealGroup.position.set(0.44, tableH + 0.004, 0.12);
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

  // 玻璃小瓶干花（瓶身透明琉璃 + 软木塞 + 3 枝冰蓝细干花）
  const vialGroup = new THREE.Group();
  vialGroup.position.set(0.45, tableH + 0.004, -0.04);
  const vialGlass = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.105, 12)),
    mats.clearGlass
  );
  vialGlass.position.y = 0.052;
  const vialCork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.015, 0.022, 8)), mats.warmOak);
  vialCork.position.y = 0.112;
  vialGroup.add(vialGlass, vialCork);
  for (let i = 0; i < 3; i++) {
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0025, 0.003, 0.14, 5)), mats.sageStem);
    stem.position.set((i - 1) * 0.008, 0.10, (i % 2) * 0.006);
    stem.rotation.z = (i - 1) * 0.16;
    const bud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.012, 7, 6)), mats.iceBlue);
    bud.position.set((i - 1) * 0.018, 0.168, (i % 2) * 0.008);
    vialGroup.add(stem, bud);
  }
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
      const warmPulse = 0.94 + 0.06 * Math.sin(elapsed * 4.4);
      const lampPower = (0.72 + duskF * 0.35 + nightF * 0.45 + lift * 0.52) * warmPulse;

      amberShadeMat.emissiveIntensity = 1.45 * lampPower;
      if (lampHalo && lampHaloMat) {
        lampHaloMat.opacity = Math.min(0.88, 0.54 * lampPower);
        const sc = 1.42 + lift * 0.32 + 0.06 * Math.sin(elapsed * 3.1);
        lampHalo.scale.set(sc, sc, 1);
      }

      // 手账交互微抬与温暖光泽
      journalRig.position.y = tableH + 0.006 + lift * 0.11;
      journalRig.rotation.x = lift * 0.24;
      journalSpreadMat.emissiveIntensity = 0.08 + nightF * 0.10 + lift * 0.36;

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

  // 1. 雕花胡桃木矮书凳 / 藏书箱（高 0.42m）
  const chestH = 0.42;
  const chestBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, chestH - 0.06, 0.58)), mats.walnut);
  chestBody.position.y = (chestH - 0.06) * 0.5 + 0.03;
  chestBody.castShadow = true;
  chestBody.receiveShadow = true;
  const chestLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.06, 0.64)), mats.warmOak);
  chestLid.position.y = chestH - 0.015;
  chestLid.castShadow = true;
  chestLid.receiveShadow = true;
  // 四角黄铜护角与正面锁扣
  const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.12, 0.035)), mats.brass);
  clasp.position.set(0, chestH - 0.08, 0.305);
  [-0.56, 0.56].forEach((bx) => {
    const strip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, chestH - 0.04, 0.61)), mats.brass);
    strip.position.set(bx, chestH * 0.5, 0);
    root.add(strip);
  });
  root.add(chestBody, chestLid, clasp);

  // 2. 精装魔导与侦探书堆（H.createDetailedBookstack）
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.88,
    seed: 312,
    withShadow: false,
  });
  bookstack.position.set(-0.22, chestH + 0.015, -0.04);
  bookstack.rotation.y = 0.14;
  root.add(bookstack);

  // 3. 英雄精雕单册：诺艾儿借来的旧侦探小说《雾巷钟声疑案》+ 贴满雅致彩色小标签 + 手写书单纸条
  const detectiveRig = new THREE.Group();
  detectiveRig.position.set(0.32, chestH + 0.022, 0.08);
  detectiveRig.rotation.y = -0.26;
  root.add(detectiveRig);

  const bw = 0.24;
  const bh = 0.052;
  const bd = 0.32;
  const coverTex = createDetectiveNovelCoverTexture(THREE, tracker);
  const detCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(coverTex ? { map: coverTex } : {}),
    color: coverTex ? 0xffffff : 0x1b335c,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.06,
    roughness: 0.48,
    metalness: 0.10,
  }));
  const pagesMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5ecd8, roughness: 0.86 }));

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

  // 书页侧面伸出的 6 枚雅致冷暖彩色小书签标签（雪青/淡金/薄荷/冰蓝/淡紫/浅杏，零突兀亮粉红！）
  const tabPalette = [0x93c5fd, 0xfde68a, 0x99d6c2, 0xbae6fd, 0xc4b5fd, 0xfcd5a4];
  const tabGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.003, 0.022));
  for (let i = 0; i < tabPalette.length; i++) {
    const tm = tracker.mat(new THREE.MeshStandardMaterial({ color: tabPalette[i], roughness: 0.72 }));
    const tab = new THREE.Mesh(tabGeo, tm);
    tab.position.set(bw * 0.5 + 0.009, 0.014 + (i % 3) * 0.010, -0.11 + i * 0.044);
    tab.rotation.y = ((i % 2 === 0 ? 1 : -1) * 0.08);
    detectiveRig.add(tab);
  }

  // 诺艾儿的手写借阅书单纸条（微翘斜搭于封面右上角）
  const slipTex = createNoelleBooklistTexture(THREE, tracker);
  const slipMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(slipTex ? { map: slipTex } : {}),
    color: slipTex ? 0xffffff : 0xfaf2e1,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.08,
    roughness: 0.82,
    side: THREE.DoubleSide,
  }));
  const slipMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.16, 0.21)), slipMat);
  slipMesh.rotation.x = -Math.PI * 0.5 + 0.06;
  slipMesh.rotation.z = 0.24;
  slipMesh.position.set(0.07, bh + 0.010, 0.05);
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

  // 书凳右角搭放的一条柔软雪青鎏金针织围巾（R6 生活烟火气）
  const scarfDrape = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.045, 0.42)), mats.snowCyanCloth);
  scarfDrape.position.set(0.48, chestH + 0.022, -0.10);
  scarfDrape.rotation.y = 0.18;
  const scarfTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.28, 0.042)), mats.snowCyanCloth);
  scarfTail.position.set(0.51, chestH - 0.13, 0.29);
  scarfTail.rotation.x = -0.12;
  const scarfGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.21, 0.032, 0.046)), mats.gold);
  scarfGoldBand.position.set(0.51, chestH - 0.22, 0.30);
  root.add(scarfDrape, scarfTail, scarfGoldBand);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.8;
    },
    update(dt, elapsed, env) {
      bookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.8) * Math.PI) : 0;
      const nightF = (env && env.nightFactor) || 0;

      detectiveRig.position.y = chestH + 0.022 + lift * 0.14;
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
 */
function buildWindowsillPot(THREE, tracker, H, mats, { style = 'frostBloom', seed = 1, withBellStems = true } = {}) {
  const g = new THREE.Group();

  // 雪瓷蓝金釉面小花盆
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
  soil.position.y = 0.152;
  g.add(pot, potRim, potBlueBand, soil);

  // 高精度分层叶簇（严格选用雪瓷冰白/霜蓝/银绿，零突兀亮粉红！）
  const foliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style,
    width: 0.36,
    height: 0.32,
    depth: 0.32,
    layers: 6,
    seed,
    color: style === 'frostBloom' ? 0xeaf6ff : 0xeef7f4,
    swayAmp: 0.032,
    withShadow: false,
  });
  foliage.position.set(0, 0.155, 0);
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
      sg.position.y = 0.155;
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

  const mats = {
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7fbff,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.88,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4a950,
      roughness: 0.28,
      metalness: 0.86,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4a2e1c,
      bumpMap: walnutBump,
      bumpScale: 0.02,
      roughnessMap: walnutRough,
      roughness: 0.56,
      metalness: 0.05,
    })),
    warmOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x764c2e,
      bumpMap: walnutBump,
      bumpScale: 0.016,
      roughnessMap: walnutRough,
      roughness: 0.48,
      metalness: 0.05,
    })),
    royalBlueLeather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1644a8,
      roughness: 0.46,
      metalness: 0.10,
    })),
    snowCyanCloth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeeff,
      roughness: 0.82,
      metalness: 0.02,
    })),
    creamFeather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfaf6ee,
      roughness: 0.78,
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

  // 圆茶几旁丝绒低圆墩坐垫与小折毯（x = 3.36, z = 1.94）
  const poufGroup = new THREE.Group();
  poufGroup.position.set(3.36, 0, 1.94);
  poufGroup.add(H.createContactShadowDecal(tracker, { w: 0.88, d: 0.88, opacity: 0.38, y: 0.008, shape: 'oval' }));
  const poufBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.26, 20)), mats.royalBlueLeather);
  poufBase.position.y = 0.13;
  const poufTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), mats.royalBlueLeather);
  poufTop.scale.set(1.0, 0.34, 1.0);
  poufTop.position.y = 0.25;
  const poufGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.325, 0.012, 6, 24)), mats.gold);
  poufGoldPiping.rotation.x = Math.PI * 0.5;
  poufGoldPiping.position.y = 0.255;
  poufGroup.add(poufBase, poufTop, poufGoldPiping);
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
  // 3. R5 墙面精致学院素描 / 雪景小画框（H.createOrnateFramePainting，零 PointLight）
  // ==========================================================================
  const ornateFrames = [];

  // 画框 ①：东翼暮雪钟塔水彩素描（挂于左后墙床头柜上方高墙空位 (-5.85, 3.92, -3.50)）
  const snowSketchFrame = H.createOrnateFramePainting(tracker, {
    width: 1.44,
    height: 1.02,
    frameWidth: 0.085,
    subject: 'alpine',
    seed: 312,
    frameColor: 0xe5c16b,
    withLightBar: true,
    withPointLight: false,
  });
  snowSketchFrame.position.set(-5.85, 3.92, -3.50);
  const snowSketchTex = createEastWingSnowSketchTexture(THREE, tracker);
  if (snowSketchTex) {
    const sketchFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(1.16, 0.74)),
      tracker.mat(new THREE.MeshStandardMaterial({ map: snowSketchTex, roughness: 0.52, metalness: 0.03 }))
    );
    sketchFace.position.z = 0.032;
    snowSketchFrame.add(sketchFace);
  }
  group.add(snowSketchFrame);
  ornateFrames.push(snowSketchFrame);

  // 画框 ②：冰蓝风铃草植物素描小画框（挂于书桌与飘窗之间的精致墙面 (-0.62, 2.76, -3.50)）
  const botanicalFrame = H.createOrnateFramePainting(tracker, {
    width: 0.74,
    height: 0.96,
    frameWidth: 0.068,
    subject: 'stilllife',
    seed: 12,
    frameColor: 0xe5c16b,
    withLightBar: true,
    withPointLight: false,
  });
  botanicalFrame.position.set(-0.62, 2.76, -3.50);
  const botSketchTex = createFrostBotanicalSketchTexture(THREE, tracker);
  if (botSketchTex) {
    const botFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.51, 0.73)),
      tracker.mat(new THREE.MeshStandardMaterial({ map: botSketchTex, roughness: 0.54, metalness: 0.02 }))
    );
    botFace.position.z = 0.032;
    botanicalFrame.add(botFace);
  }
  group.add(botanicalFrame);
  ornateFrames.push(botanicalFrame);

  // ==========================================================================
  // 4. R6 次级微细节与宿舍生活烟火气：
  //    窗台耐寒花盆与冰蓝干花束 + 黄铜小单筒镜 + 床尾搭毯/软垫 + 衣帽挂饰 + 散落草稿与星辰书签 + 棉拖鞋
  // ==========================================================================
  const sillPots = [];

  // 4.1 飘窗东角耐寒冰蓝干花束小花盆 (3.98, 1.04, -3.48) + 观钟塔黄铜单筒镜 (4.38, 1.04, -3.44)
  const eastSillPot = buildWindowsillPot(THREE, tracker, H, mats, {
    style: 'frostBloom',
    seed: 3121,
    withBellStems: true,
  });
  eastSillPot.group.position.set(3.98, 1.04, -3.48);
  group.add(eastSillPot.group);
  sillPots.push(eastSillPot);

  // 飘窗西角耐寒迷你雪松绿植盆栽 (0.94, 1.04, -3.48)（避开原白瓷铃兰瓶 x=1.55）
  const westSillPot = buildWindowsillPot(THREE, tracker, H, mats, {
    style: 'snowPine',
    seed: 3122,
    withBellStems: false,
  });
  westSillPot.group.position.set(0.94, 1.04, -3.48);
  group.add(westSillPot.group);
  sillPots.push(westSillPot);

  // 飘窗东沿黄铜单筒镜与小折叠素描本（呼应交互 ③「倚在暮雪窗台远眺东翼钟塔」）
  const outlookRig = new THREE.Group();
  outlookRig.position.set(4.36, 1.045, -3.42);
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

  // 4.2 床尾雪青针织搭毯、床头星纹软垫与衣帽架丝带挂饰
  const bedThrowTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.065, 0.54)), mats.snowCyanCloth);
  bedThrowTop.position.set(-7.30, 1.015, -1.42);
  const bedThrowDrop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.42, 0.055)), mats.snowCyanCloth);
  bedThrowDrop.position.set(-7.30, 0.80, -1.16);
  const bedThrowGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.59, 0.032, 0.062)), mats.gold);
  bedThrowGold.position.set(-7.30, 0.64, -1.16);
  const starCushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.34, 0.16)), mats.snowCyanCloth);
  starCushion.position.set(-6.70, 1.24, -3.14);
  starCushion.rotation.set(0.32, -0.18, 0.08);
  const starMedallion = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), mats.gold);
  starMedallion.scale.set(1.0, 1.0, 0.35);
  starMedallion.position.set(-6.70, 1.25, -3.05);
  group.add(bedThrowTop, bedThrowDrop, bedThrowGold, starCushion, starMedallion);

  // 衣帽架垂挂的雪青丝带挂饰（x = 5.32, y = 1.88, z = -2.74）
  const rackCharmPivot = new THREE.Group();
  rackCharmPivot.position.set(5.32, 1.98, -2.74);
  const charmRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.34, 0.012)), mats.snowCyanCloth);
  charmRibbon.position.y = -0.17;
  const charmGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.iceBlue);
  charmGem.position.y = -0.36;
  rackCharmPivot.add(charmRibbon, charmGem);
  group.add(rackCharmPivot);

  // 4.3 床畔摆整齐的一对室内棉拖鞋（位于床边雪青编织小地毯上）
  const slippers = buildIndoorSlippersPair(THREE, tracker, H, mats);
  slippers.position.set(-6.68, 0.022, -0.76);
  slippers.rotation.y = 0.22;
  group.add(slippers);

  // 4.4 书凳与书桌旁散落的课业草稿纸（H.createGroundScatterCluster papers）+ 2 枚冰蓝星辰书签
  const scatters = [];
  const draftScatterA = H.createGroundScatterCluster(tracker, {
    type: 'papers',
    count: 5,
    width: 1.05,
    depth: 0.65,
    scale: 0.78,
    color: 0x1658eb,
    seed: 3125,
    y: 0.032,
  });
  draftScatterA.position.set(-1.55, 0, 1.38);
  group.add(draftScatterA);
  scatters.push(draftScatterA);

  const draftScatterB = H.createGroundScatterCluster(tracker, {
    type: 'papers',
    count: 4,
    width: 0.85,
    depth: 0.55,
    scale: 0.74,
    color: 0x2563eb,
    seed: 3128,
    y: 0.014,
  });
  draftScatterB.position.set(-0.35, 0, -2.02);
  group.add(draftScatterB);
  scatters.push(draftScatterB);

  // 两枚精致 3D 冰蓝香槟金星辰书签（一枚在书凳前地毯，一枚在书桌右前角）
  [
    { x: -1.16, y: 0.035, z: 1.56, ry: 0.45 },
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
  // 5. R7 体积暖光微尘：圆茶几暖琥珀台灯微尘（H.createSunbeamDustMotes）
  // ==========================================================================
  const lampDustMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 26 : 52,
    width: 1.85,
    height: 1.45,
    depth: 1.85,
    colors: [0xffe7a8, 0xffd07a, 0xfff8e6, 0xbae6fd],
    size: 16,
    opacity: 0.62,
    speed: 0.14,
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
      x: -1.75,
      z: 1.18,
      radius: 1.35,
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
      x: 2.35,
      z: 1.05,
      radius: 1.35,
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

  // 为 3 处新增 [E] 微交互配置统一柔和地面光环
  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, {
      color: item.markerColor,
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 每帧零 GC 联动更新 update(dt, elapsed, env) 与完整可逆释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;

    // 1. 替换后的壁炉与烛台精雕水滴火焰柔和跳动
    for (let i = 0; i < flameUpgrade.upgradedFlames.length; i++) {
      const fl = flameUpgrade.upgradedFlames[i];
      if (fl.kind === 'hearth') {
        const sx = (0.90 + 0.14 * Math.sin(t * 7.8 + fl.phase)) * fl.baseScale;
        const sy = (0.86 + 0.24 * Math.sin(t * 10.6 + fl.phase * 1.3)) * fl.baseScale * 1.05;
        fl.outer.scale.set(sx, sy, sx);
        fl.outer.rotation.y = t * 0.6 + fl.phase;
        if (fl.core) {
          fl.core.scale.set(sx * 0.88, sy * 0.90, sx * 0.88);
        }
      } else {
        const cx = 0.94 + 0.08 * Math.sin(t * 8.5 + fl.phase);
        const cy = 0.90 + 0.18 * Math.sin(t * 11.2 + fl.phase);
        fl.outer.scale.set(cx, cy, cx);
      }
    }

    // 2. 英雄器物组与巴洛克画框灯条更新
    teaJournalNook.update(safeDt, t, env);
    detectiveBookNook.update(safeDt, t, env);
    for (let i = 0; i < ornateFrames.length; i++) {
      ornateFrames[i].update(t, env);
    }

    // 3. 窗台花盆、衣帽挂饰、单筒镜微光与散落纸页微动
    for (let i = 0; i < sillPots.length; i++) {
      sillPots[i].update(t, env);
    }
    rackCharmPivot.rotation.z = Math.sin(t * 1.65) * 0.055;
    if (outlookPulse > 0) {
      outlookPulse = Math.max(0, outlookPulse - safeDt * 0.72);
    }
    spyglass.position.y = 0.026 + Math.sin(outlookPulse * Math.PI) * 0.055;
    mats.iceBlue.emissiveIntensity = 0.22 + outlookPulse * 0.55 + ((env && env.nightFactor) || 0) * 0.18;

    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(t, env);
    }

    // 4. 台灯暖金微尘与地面交互光环呼吸
    lampDustMotes.update(safeDt, t, env);
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(t + i * 0.7);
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
