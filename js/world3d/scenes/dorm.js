/**
 * dorm.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉魔法大学核心场景 #3：阿斯拉 · 东区宿舍 312号 (East Wing Dormitory Room 312)
 *
 * 五阶段只增不减打磨工艺：
 *   【阶段 1：精制】尖顶木石寝室空间比例、三层景深（前景椅篮/中景寝室/窗外冬夜雪景盒）、5 处出口地标
 *   【阶段 2：再精细化】雕花四柱床、双人书桌茶盘、雪白雕刻壁炉、高大飘窗绒帘与 5 张定制程序化 CanvasTexture
 *   【阶段 3：高质量化】冷暖碰撞电影级光影、窗帘联动体积光柱、昼夜天气实时响应与 5 套动态微粒系统
 *   【阶段 4：创意化】5 项契合原著的微交互与 2 项独创核心亮点（爱丽丝干花风铃草拆信桌 / 梦境魔导沙漏·星环入梦）
 *   【阶段 5：检查】tracker 全资源零泄漏回收、共享纹理严格克隆、node --check 零错误校验
 */

export const SCENE_META = {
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
function createAliceLetterTexture(THREE, tracker, H) {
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

  // 提瓦特/枫丹风典雅异世界花体书信（爱丽丝致姐姐大人，零汉字/拉丁字）
  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 162, 70, 290, 316, {
      size: 15,
      lineHeight: 34,
      lines: 7,
      color: 'rgba(45, 58, 84, 0.84)',
      titleColor: '#1e3a8a',
      accentColor: '#c89e4b',
      seed: 2101,
      withHeader: true,
      withDivider: false,
      withInitialCrest: false,
      withWaxSeal: false,
    });
    if (typeof H.drawFantasyScript === 'function') {
      H.drawFantasyScript(ctx, 362, 410, 152, {
        size: 16, color: '#334668', accentColor: '#2563eb', align: 'right', seed: 2108, density: 0.84, withFlourish: true,
      });
    }
  } else {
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
  }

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
 * （希尔维亚、贝阿特丽丝、爱丽丝三姐妹暖金光晕合影）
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

  // 长姐贝蒂姐姐（贝阿特丽丝，居中稍高，典雅高贵）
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
function createCorkboardTexture(THREE, tracker, H) {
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

  const hasFS = Boolean(H && typeof H.drawFantasyScript === 'function');
  const hasFGB = Boolean(H && typeof H.drawFantasyGlyphBlock === 'function');

  // 纸笺 1：左上提瓦特花体格纹课程手账卡（顶部花体标题 + 网格 + 异世界花体课目）
  drawPinnedCard(178, 224, 246, 308, -0.045, '#f9f2e1', '#b91c1c', (cw, ch) => {
    if (hasFS) {
      H.drawFantasyScript(ctx, 0, -ch * 0.5 + 44, cw * 0.80, {
        size: 14, color: '#1e3a8a', accentColor: '#c8a65a', align: 'center', seed: 2201, density: 0.78, withFlourish: true,
      });
    }
    ctx.strokeStyle = '#c8a65a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-cw * 0.42, -ch * 0.5 + 58);
    ctx.lineTo(cw * 0.42, -ch * 0.5 + 58);
    ctx.stroke();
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
    for (let r = 0; r < 5; r++) {
      const y = gy0 + (gh / 5) * (r + 0.54);
      if (hasFS) {
        H.drawFantasyScript(ctx, gx0 + 8, y, gw * 0.28, { size: 9.5, color: '#1e3a8a', align: 'left', seed: 2210 + r * 7, density: 0.82 });
        H.drawFantasyScript(ctx, gx0 + gw * 0.38, y, gw * 0.54, { size: 9.5, color: '#475569', align: 'left', seed: 2230 + r * 11, density: 0.80 });
      }
    }
  }, { foldedCorner: true });

  // 纸笺 2：中上深靛蓝手绘星象星图卡（纯几何星轨 + 底部枫丹鎏金花体图铭）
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
    if (hasFS) {
      H.drawFantasyScript(ctx, 0, ch * 0.36, cw * 0.72, {
        size: 10.5, color: '#fde68a', accentColor: '#bae6fd', align: 'center', seed: 2244, density: 0.76, withFlourish: true,
      });
    }
  });

  // 纸笺 3：右上公爵府徽章邮票与提瓦特花体来信明信片
  drawPinnedCard(798, 194, 252, 196, -0.04, '#f7f1e3', '#991b1b', (cw, ch) => {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(cw * 0.20, -ch * 0.38, 56, 68);
    ctx.strokeStyle = '#f3d47c';
    ctx.lineWidth = 2;
    ctx.strokeRect(cw * 0.20 + 4, -ch * 0.38 + 4, 48, 60);
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath(); ctx.arc(cw * 0.20 + 28, -ch * 0.38 + 34, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(153, 27, 27, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cw * 0.14, -ch * 0.20, 22, 0, Math.PI * 2); ctx.stroke();
    if (hasFGB) {
      H.drawFantasyGlyphBlock(ctx, -cw * 0.42, -ch * 0.28, cw * 0.56, ch * 0.70, {
        size: 10,
        lineHeight: 20,
        lines: 5,
        color: 'rgba(42, 58, 92, 0.80)',
        titleColor: '#1e3a8a',
        accentColor: '#c89e4b',
        seed: 2255,
        withHeader: false,
        withDivider: false,
        withInitialCrest: false,
        withWaxSeal: false,
      });
    }
  }, { foldedCorner: true });

  // 纸笺 4：中下淡冰蓝风铃草水彩素描小笺 + 花体图注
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
    if (hasFS) {
      H.drawFantasyScript(ctx, 0, ch * 0.39, cw * 0.72, {
        size: 10, color: '#1e3a8a', accentColor: '#2563eb', align: 'center', seed: 2266, density: 0.76, withFlourish: true,
      });
    }
  });

  // 纸笺 5：右下提瓦特花体借书清单与红蜡章便签
  drawPinnedCard(672, 434, 218, 232, 0.055, '#fbf4df', '#b91c1c', (cw, ch) => {
    if (hasFGB) {
      H.drawFantasyGlyphBlock(ctx, -cw * 0.40, -ch * 0.34, cw * 0.80, ch * 0.74, {
        size: 10.5,
        lineHeight: 22,
        lines: 5,
        color: 'rgba(51, 65, 85, 0.78)',
        titleColor: '#1e3a8a',
        accentColor: '#c8a65a',
        seed: 2277,
        withHeader: true,
        withDivider: true,
        withInitialCrest: false,
        withWaxSeal: true,
        sealColor: '#991b1b',
      });
    }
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
    if (hasFGB) {
      H.drawFantasyGlyphBlock(ctx, 2, -32, cw * 0.42, 86, {
        size: 9.5, lineHeight: 18, lines: 4, color: 'rgba(45, 58, 84, 0.78)', seed: 2288, withHeader: false, withDivider: false,
      });
    }
  });

  // 纸笺 7：右缘小张伯爵茶配方便条（花体备忘）
  drawPinnedCard(896, 444, 152, 168, -0.075, '#f4ecdb', '#e2bd69', (cw, ch) => {
    if (hasFGB) {
      H.drawFantasyGlyphBlock(ctx, -cw * 0.38, -ch * 0.32, cw * 0.76, ch * 0.72, {
        size: 10, lineHeight: 20, lines: 4, color: 'rgba(120, 53, 15, 0.74)', titleColor: '#78350f', accentColor: '#c8a65a', seed: 2299, withHeader: true, withDivider: true,
      });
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
 * 贴图 ⑨：宿舍暖蜂蜜橡木宽拼板 3 通道像素对齐 PBR（漫反射 + Sobel 法线 + 丝缎木蜡粗糙度）
 * 强化 20 块交错实木拼板的 ±8.5% 明暗冷暖微差、深凹 V 型木缝细槽 AO 与丝缎木蜡/哑光木缝粗糙层次。
 */
function createDormOakFloorPbr(THREE, tracker, { rx = 8.5, ry = 3.0 } = {}) {
  const sz = 512;
  const mapC = makeSafeCanvas(sz, sz);
  const roughC = makeSafeCanvas(sz, sz);
  const normC = makeSafeCanvas(sz, sz);
  if (!mapC || !roughC || !normC) return null;
  const mapCtx = mapC.getContext('2d');
  const roughCtx = roughC.getContext('2d');
  const normCtx = normC.getContext('2d');
  if (!mapCtx || !roughCtx || !normCtx) return null;

  const clampVal = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const makePeriodicGrid = (px, py, seed) => {
    const stride = px + 1;
    const tbl = new Float32Array(stride * (py + 1));
    for (let y = 0; y < py; y++) {
      const off = y * stride;
      for (let x = 0; x < px; x++) tbl[off + x] = hash2i(x, y, seed);
      tbl[off + px] = tbl[off];
    }
    const last = py * stride;
    for (let x = 0; x <= px; x++) tbl[last + x] = tbl[x];
    const mx = px - 1;
    const my = py - 1;
    return (u, v) => {
      const x = u * px;
      const y = v * py;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const fx = x - x0;
      const fy = y - y0;
      const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
      const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const ix0 = x0 & mx;
      const iy0 = y0 & my;
      const idx = iy0 * stride + ix0;
      const n00 = tbl[idx];
      const n01 = tbl[idx + stride];
      const nx0 = n00 + (tbl[idx + 1] - n00) * sx;
      const nx1 = n01 + (tbl[idx + stride + 1] - n01) * sx;
      return nx0 + (nx1 - nx0) * sy;
    };
  };

  const fiberA = makePeriodicGrid(4, 32, 31211);
  const fiberB = makePeriodicGrid(8, 64, 31307);
  const poreN = makePeriodicGrid(16, 128, 31469);
  const waxA = makePeriodicGrid(4, 8, 31543);
  const waxB = makePeriodicGrid(8, 16, 31627);

  const rows = 10;
  const rowMeta = new Array(rows);
  for (let r = 0; r < rows; r++) {
    const j0 = (r * 0.37 + 0.11 + hash2i(r, 3, 31101) * 0.16) % 1.0;
    const j1 = (j0 + 0.44 + hash2i(r, 7, 31109) * 0.14) % 1.0;
    const segs = [0, 1].map((s) => {
      const id = r * 2 + s;
      return {
        tone: (hash2i(id, 1, 31121) - 0.5) * 30.0,       // ±9% 单板独立明暗微差
        warm: (hash2i(id, 2, 31139) - 0.5) * 14.0,       // 蜂蜜橡木 ↔ 暖焦糖色温层次
        freq: 1.5 + hash2i(id, 3, 31151) * 2.1,
        phase: hash2i(id, 4, 31177) * Math.PI * 2.0,
        elev: (hash2i(id, 5, 31183) - 0.5) * 0.044,      // 微小板面高度起伏
        roughBias: (hash2i(id, 6, 31193) - 0.5) * 0.095, // 单板丝缎木蜡光泽微差（板间清晰分明）
        hasKnot: hash2i(id, 7, 31219) > 0.72,
        knotU: (s === 0 ? j0 + 0.18 : j1 + 0.18 + hash2i(id, 8, 31231) * 0.18) % 1.0,
        knotV: 0.28 + hash2i(id, 9, 31247) * 0.44,
      };
    });
    rowMeta[r] = { j0, j1, segs };
  }

  const mapImg = mapCtx.createImageData(sz, sz);
  const roughImg = roughCtx.createImageData(sz, sz);
  const normImg = normCtx.createImageData(sz, sz);
  const mapDst = mapImg.data;
  const roughDst = roughImg.data;
  const height = new Float32Array(sz * sz);

  const baseR = 160;
  const baseG = 115;
  const baseB = 76;
  const invSz = 1 / sz;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const rowOff = y * sz;
    const pFloat = v * rows;
    const rIdx = Math.floor(pFloat) % rows;
    const lv = pFloat - Math.floor(pFloat);
    const rm = rowMeta[rIdx];

    // 清晰且温润的 V 型倒角横缝 + 上下倒角受光/背光立体过渡
    const edgeY = Math.min(lv, 1.0 - lv);
    const seamY = smoothstep(0.018, 0.072, edgeY);
    const topBev = smoothstep(0.020, 0.056, lv) * (1.0 - smoothstep(0.056, 0.128, lv));
    const botBev = smoothstep(0.020, 0.056, 1.0 - lv) * (1.0 - smoothstep(0.056, 0.136, 1.0 - lv));
    const aoY = 0.78 + 0.22 * smoothstep(0.015, 0.145, edgeY);
    const centerWearY = smoothstep(0.08, 0.34, edgeY);

    const jLo = Math.min(rm.j0, rm.j1);
    const jHi = Math.max(rm.j0, rm.j1);

    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const segIdx = (u >= jLo && u < jHi) ? 1 : 0;
      const seg = rm.segs[segIdx];

      let d0 = Math.abs(u - rm.j0);
      if (d0 > 0.5) d0 = 1.0 - d0;
      let d1 = Math.abs(u - rm.j1);
      if (d1 > 0.5) d1 = 1.0 - d1;
      const djU = d0 < d1 ? d0 : d1;
      const nearJoint = d0 < d1 ? rm.j0 : rm.j1;

      const seamX = smoothstep(0.0024, 0.0082, djU);
      const aoX = 0.80 + 0.20 * smoothstep(0.002, 0.024, djU);
      const plankMask = seamY * seamX;
      const bevelCurve = Math.sqrt(plankMask);

      // 端缝两侧克制的沉头手工暗铜木栓（细节点缀不抢戏）
      let pegMask = 0;
      if (djU > 0.010 && djU < 0.028) {
        const side = ((u - nearJoint + 1.5) % 1.0) - 0.5 >= 0 ? 1 : -1;
        const pu = (nearJoint + side * 0.018 + 1.0) % 1.0;
        let pdx = u - pu;
        if (pdx > 0.5) pdx -= 1.0;
        if (pdx < -0.5) pdx += 1.0;
        for (let k = 0; k < 2; k++) {
          const pv = k === 0 ? 0.26 : 0.74;
          const pdy = (lv - pv) / rows;
          const pr = Math.sqrt(pdx * pdx + pdy * pdy);
          if (pr < 0.0052) {
            pegMask = Math.max(pegMask, 1.0 - smoothstep(0.0026, 0.0048, pr));
          }
        }
      }

      let knotWarp = 0;
      let knotDark = 0;
      if (seg.hasKnot) {
        let kuDx = u - seg.knotU;
        if (kuDx > 0.5) kuDx -= 1.0;
        if (kuDx < -0.5) kuDx += 1.0;
        const kuDy = (lv - seg.knotV) * 0.25;
        const kd = Math.sqrt(kuDx * kuDx + kuDy * kuDy);
        knotWarp = Math.exp(-kd * kd * 150.0) * 0.78;
        knotDark = Math.exp(-kd * kd * 380.0);
      }

      const fNoise = fiberA(u, v + rIdx * 0.13) * 0.68 + fiberB(u, v + segIdx * 0.27) * 0.32;
      const pore = poreN(u, v);
      const wax = waxA(u + segIdx * 0.31, v) * 0.65 + waxB(u, v + rIdx * 0.19) * 0.35;

      const cathedral = Math.sin(u * seg.freq * Math.PI * 2.0 + seg.phase) * 0.44;
      const ringVal = Math.sin(lv * 19.0 + cathedral * 3.2 + (fNoise - 0.5) * 4.6 + knotWarp * 6.0);
      const ringBand = smoothstep(-0.32, 0.74, ringVal);
      const fineStreak = smoothstep(0.30, 0.76, pore);
      const darkPore = pore < 0.19 ? (0.19 - pore) * 3.6 : 0;

      // 高度场：单板微高差 + 年轮导管微起伏 + 深凹 V 型木缝细槽
      const faceH =
        0.74 +
        seg.elev +
        (ringBand - 0.5) * 0.068 +
        (fineStreak - 0.5) * 0.042 -
        darkPore * 0.052 -
        knotDark * 0.058 -
        pegMask * 0.06;
      const grooveH = 0.14 + (pore - 0.5) * 0.035;
      height[rowOff + x] = clamp01(lerp(grooveH, faceH, bevelCurve));

      // 丝缎木蜡粗糙度精修（橡木宽板面严格锁定 0.48–0.64 温润丝缎/晚材对比层次，木孔与木缝细槽哑光 0.88–0.93 清晰切缝）
      let rough =
        0.562 +
        seg.roughBias -
        centerWearY * 0.048 +
        (1.0 - ringBand) * 0.072 +
        (0.5 - fineStreak) * 0.032 +
        darkPore * 0.075 +
        knotDark * 0.065 +
        (wax - 0.5) * 0.085 +
        (1.0 - aoY) * 0.055;
      rough = clampVal(rough, 0.48, 0.64);
      const grooveRough = clampVal(0.905 + (pore - 0.5) * 0.045, 0.88, 0.93);
      rough = lerp(grooveRough, rough, plankMask);
      rough = lerp(rough, 0.72, pegMask * 0.7);
      const rb = (clamp01(rough) * 255 + 0.5) | 0;
      const p = (rowOff + x) << 2;
      roughDst[p] = rb;
      roughDst[p + 1] = rb;
      roughDst[p + 2] = rb;
      roughDst[p + 3] = 255;

      // 漫反射：温润暖蜂蜜橡木 + 单板 ±8.5% 明暗/冷暖层次 + 柔和木缝槽 AO
      const grainMod = (ringBand - 0.5) * 23 + (fineStreak - 0.5) * 9.5 - darkPore * 24 + (wax - 0.5) * 12;
      let r = baseR + seg.tone + seg.warm * 0.65 + grainMod * 1.04;
      let g = baseG + seg.tone * 0.80 + seg.warm * 0.25 + grainMod * 0.80;
      let b = baseB + seg.tone * 0.58 - seg.warm * 0.28 + grainMod * 0.58;

      r = lerp(r, baseR * 0.46, knotDark * 0.78);
      g = lerp(g, baseG * 0.40, knotDark * 0.78);
      b = lerp(b, baseB * 0.35, knotDark * 0.78);

      // 倒角细棱高光/阴影 + 槽缘接触 AO
      r += topBev * 19 - botBev * 18;
      g += topBev * 15 - botBev * 15;
      b += topBev * 10 - botBev * 11;

      const aoShade = aoX * aoY;
      r *= aoShade;
      g *= aoShade;
      b *= aoShade;

      // 深温褐木缝槽底（清晰层次且柔和温润，不生硬死黑）
      r = lerp(baseR * 0.26, r, plankMask);
      g = lerp(baseG * 0.22, g, plankMask);
      b = lerp(baseB * 0.19, b, plankMask);

      if (pegMask > 0.01) {
        r = lerp(r, 68, pegMask * 0.78);
        g = lerp(g, 48, pegMask * 0.78);
        b = lerp(b, 33, pegMask * 0.78);
      }

      mapDst[p] = clampVal(r, 0, 255) | 0;
      mapDst[p + 1] = clampVal(g, 0, 255) | 0;
      mapDst[p + 2] = clampVal(b, 0, 255) | 0;
      mapDst[p + 3] = 255;
    }
  }

  // 无缝 3×3 Sobel 切线空间法线烘焙
  const nDst = normImg.data;
  const nScale = 3.8 * 0.25;
  for (let y = 0; y < sz; y++) {
    const ym = y === 0 ? sz - 1 : y - 1;
    const yp = y === sz - 1 ? 0 : y + 1;
    const rM = ym * sz;
    const rC = y * sz;
    const rP = yp * sz;
    for (let x = 0; x < sz; x++) {
      const xm = x === 0 ? sz - 1 : x - 1;
      const xp = x === sz - 1 ? 0 : x + 1;
      const gx =
        (height[rM + xp] + 2 * height[rC + xp] + height[rP + xp]) -
        (height[rM + xm] + 2 * height[rC + xm] + height[rP + xm]);
      const gy =
        (height[rP + xm] + 2 * height[rP + x] + height[rP + xp]) -
        (height[rM + xm] + 2 * height[rM + x] + height[rM + xp]);
      let nx = -gx * nScale;
      let ny = gy * nScale;
      let nz = 1.0;
      const invL = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invL;
      ny *= invL;
      nz *= invL;
      const p = (rC + x) << 2;
      nDst[p] = clampVal((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 1] = clampVal((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 2] = clampVal((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  normCtx.putImageData(normImg, 0, 0);

  const packTex = (canvas, isSrgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (isSrgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    else if (!isSrgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return tracker.tex(t);
  };

  return {
    map: packTex(mapC, true),
    normalMap: packTex(normC, false),
    roughnessMap: packTex(roughC, false),
  };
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
export function buildScene(THREE, ctx) {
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
      g2d.strokeStyle = '#f3d47c';
      g2d.lineWidth = 2.0;
      g2d.beginPath();
      g2d.moveTo(56, 348);
      g2d.lineTo(142, 348);
      g2d.moveTo(178, 348);
      g2d.lineTo(264, 348);
      g2d.stroke();
      g2d.fillStyle = '#f3d47c';
      g2d.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 10 : 4;
        const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
        if (i === 0) g2d.moveTo(160 + Math.cos(a) * r, 348 + Math.sin(a) * r);
        else g2d.lineTo(160 + Math.cos(a) * r, 348 + Math.sin(a) * r);
      }
      g2d.closePath();
      g2d.fill();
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
  const aliceLetterTex = createAliceLetterTexture(THREE, tracker, H);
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

  // 宿舍专属 3 通道像素对齐暖橡木宽拼板 PBR（27.2m × 9.2m 对应 repeat 8.5×3.0，单板明暗微差 + V 型木缝槽法线 + 0.48–0.64 丝缎木蜡粗糙层次）
  const dormFloorPbr = createDormOakFloorPbr(THREE, tracker, { rx: 8.5, ry: 3.0 });
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial(dormFloorPbr
    ? {
        map: dormFloorPbr.map,
        normalMap: dormFloorPbr.normalMap,
        normalScale: new THREE.Vector2(0.74, 0.74),
        roughnessMap: dormFloorPbr.roughnessMap,
        color: 0xf4ece2,
        roughness: 1.0,
        metalness: 0.03,
        envMapIntensity: 0.72,
      }
    : {
        ...(warmWoodTex ? { map: warmWoodTex } : {}),
        ...buildPbrChannels('walnut', 8.5, 3.0, { normalScale: 0.64 }),
        color: 0xf4ece2,
        roughness: 0.56,
        metalness: 0.03,
        envMapIntensity: 0.72,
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

  // 1.4 远景层：窗外真实 3D 冬夜雪景盒（天空穹幕、远方阿斯拉钟塔、覆雪松林）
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

  // 窗外远景：阿斯拉学院远方钟塔尖顶剪影与暖金发光钟盘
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

  // 1.5 5 处出口地标建筑实景 + 精准无重叠 Portal 生成（已彻底移除所有门牌/房号牌与墙托）
  // (A) 左侧雕花寝室大门（通往 academy_cloister）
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
  dormDoorGroup.add(doorFrame, doorLeaf, pTop, pBot, knob);
  group.add(dormDoorGroup);

  // (B) 左后北侧书廊便道拱门（通往 library）
  const libDoorGroup = new THREE.Group();
  libDoorGroup.position.set(-13.06, 0, -1.5);
  libDoorGroup.rotation.y = Math.PI * 0.5;
  const libFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.65, 3.25, 0.24)), stoneTrimMat);
  libFrame.position.y = 1.62;
  const libLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 2.98, 0.14)), warmOakMat);
  libLeaf.position.set(0, 1.49, 0.07);
  libDoorGroup.add(libFrame, libLeaf);
  group.add(libDoorGroup);

  // (C) 右前东侧楼梯拱口（通往 cafeteria）与右后侧窗楼梯口（通往 training_field）
  function addEastStairPortalArch(zPos) {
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
    sg.add(pl, pr, archTop, archKeystone, archKeyGold, recess);
    group.add(sg);
  }
  addEastStairPortalArch(0.9);
  addEastStairPortalArch(-1.45);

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

  // 2.2 左区：精雕车花四柱木床（x = -7.42, z = -2.08，精确校准 1.65m 角色床高与右翼床头柜 0.53m 净距！）+ 拱盖复古旅行皮箱 + 雕花双门胡桃木衣柜
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-7.42, 0, -2.08);
  group.add(bedGroup);

  const bedW = 2.48, bedL = 2.36;
  // 雕花曲线床架围裙 + 4 只暗承木垫 + 哥特拱冠床头板 + 镂空车花纺锤尾栏（床垫顶面 0.69m / 羽绒被顶 0.83m，与 1.65m 主角黄金人体工学比例！）
  const bedBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.04, 0.30, bedL - 0.04)), ivoryWoodMat);
  bedBase.position.y = 0.27;
  bedBase.castShadow = true;
  bedBase.receiveShadow = true;
  const bedBaseTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW + 0.06, 0.055, bedL + 0.06)), warmOakMat);
  bedBaseTrim.position.y = 0.435;
  const bedBaseLowMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW + 0.04, 0.042, bedL + 0.04)), warmOakMat);
  bedBaseLowMold.position.y = 0.135;
  // 床底前缘香槟金细线饰条与两侧弧形雕花床裙饰板
  const bedApronGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.16, 0.018, 0.02)), brassMat);
  bedApronGold.position.set(0, 0.27, bedL * 0.5 - 0.01);
  // 优雅哥特弧顶雕花床头板（ExtrudeGeometry 曲线穹冠，彻底替代平直木板！）
  const hbW = bedW * 0.5 - 0.03;
  const hbShape = new THREE.Shape();
  hbShape.moveTo(-hbW, 0.14);
  hbShape.lineTo(-hbW, 1.56);
  hbShape.bezierCurveTo(-hbW, 1.76, -hbW * 0.56, 1.84, -hbW * 0.24, 1.92);
  hbShape.quadraticCurveTo(0, 2.04, hbW * 0.24, 1.92);
  hbShape.bezierCurveTo(hbW * 0.56, 1.84, hbW, 1.76, hbW, 1.56);
  hbShape.lineTo(hbW, 0.14);
  hbShape.closePath();
  const headboardGeo = tracker.geo(new THREE.ExtrudeGeometry(hbShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  const headboard = new THREE.Mesh(headboardGeo, ivoryWoodMat);
  headboard.position.set(0, 0, -bedL * 0.5 - 0.01);
  headboard.castShadow = true;
  headboard.receiveShadow = true;
  // 床头板双格拱顶立体雕花镶框与鎏金细边
  [-0.58, 0.58].forEach((hx) => {
    const hPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 1.02, 0.048)), warmOakMat);
    hPanel.position.set(hx, 1.12, -bedL * 0.5 + 0.14);
    const hGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.94, 0.052)), brassMat);
    hGold.position.set(hx, 1.12, -bedL * 0.5 + 0.145);
    const hIn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.88, 0.058)), ivoryWoodMat);
    hIn.position.set(hx, 1.12, -bedL * 0.5 + 0.15);
    bedGroup.add(hPanel, hGold, hIn);
  });
  // 床头板曲线金边檐饰与贴合穹冠的精雕金花蓝宝小徽饰
  const headCrownCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-hbW, 1.57, -bedL * 0.5 + 0.14),
    new THREE.Vector3(-hbW * 0.62, 1.80, -bedL * 0.5 + 0.14),
    new THREE.Vector3(0, 2.04, -bedL * 0.5 + 0.14),
    new THREE.Vector3(hbW * 0.62, 1.80, -bedL * 0.5 + 0.14),
    new THREE.Vector3(hbW, 1.57, -bedL * 0.5 + 0.14),
  ]);
  const headCrownMold = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(headCrownCurve, 26, 0.036, 10, false)), warmOakMat);
  const headCrownGold = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(headCrownCurve, 26, 0.015, 8, false)), brassMat);
  headCrownGold.position.z = 0.025;
  const headCrestGroup = new THREE.Group();
  headCrestGroup.position.set(0, 1.86, -bedL * 0.5 + 0.165);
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
  const crestBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.064, 0.070, 0.018, 20)), crestGoldMat);
  crestBase.rotation.x = Math.PI * 0.5;
  crestBase.scale.set(1.22, 1.0, 0.84);
  const crestPetalGeo = tracker.geo(new THREE.SphereGeometry(0.015, 10, 8));
  for (let p = 0; p < 8; p++) {
    const pa = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(crestPetalGeo, crestGoldMat);
    petal.scale.set(1.25, 0.82, 0.45);
    petal.position.set(Math.cos(pa) * 0.062, Math.sin(pa) * 0.045, 0.008);
    petal.rotation.z = pa;
    headCrestGroup.add(petal);
  }
  const crestBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.006, 8, 20)), crestGoldMat);
  crestBezel.scale.set(1.12, 0.88, 1.0);
  crestBezel.position.z = 0.014;
  const crestSapphire = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 16, 12)), crestSapphireMat);
  crestSapphire.scale.set(1.10, 0.86, 0.44);
  crestSapphire.position.z = 0.013;
  [-1, 1].forEach((side) => {
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.072, 0.004, 0.008),
      new THREE.Vector3(side * 0.140, 0.022, 0.009),
      new THREE.Vector3(side * 0.208, -0.008, 0.008),
      new THREE.Vector3(side * 0.258, 0.006, 0.006),
    ]);
    headCrestGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 12, 0.008, 6, false)), crestGoldMat));
  });
  headCrestGroup.add(crestBase, crestBezel, crestSapphire);
  // 精致镂空车花纺锤床尾栏（替代厚重实心木板，透出蓬松皇家蓝盖被与雪青搭毯！）
  const footboardLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.08, 0.14, 0.11)), ivoryWoodMat);
  footboardLow.position.set(0, 0.46, bedL * 0.5 - 0.04);
  const footRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.04, 0.072, 0.14)), warmOakMat);
  footRail.position.set(0, 0.88, bedL * 0.5 - 0.04);
  const footRailGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.10, 0.018, 0.15)), brassMat);
  footRailGold.position.set(0, 0.918, bedL * 0.5 - 0.04);
  const footSpindleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.020, 0.0),
    new THREE.Vector2(0.024, 0.04),
    new THREE.Vector2(0.015, 0.10),
    new THREE.Vector2(0.028, 0.18),
    new THREE.Vector2(0.015, 0.26),
    new THREE.Vector2(0.022, 0.34),
    new THREE.Vector2(0.018, 0.38),
  ], 12));
  for (let s = -4; s <= 4; s++) {
    const sp = new THREE.Mesh(footSpindleGeo, s === 0 ? brassMat : ivoryWoodMat);
    sp.position.set(s * 0.24, 0.49, bedL * 0.5 - 0.04);
    bedGroup.add(sp);
  }
  bedGroup.add(bedBase, bedBaseTrim, bedBaseLowMold, bedApronGold, headboard, headCrownMold, headCrownGold, headCrestGroup, footboardLow, footRail, footRailGold);

  // 4 根高挑贯通落地 Lathe 车花木床柱（高度校准至 2.92m，24 段顺滑圆度 + 前柱深胡桃木包铜柱脚套 + 鎏金火焰顶饰）
  const bedPostWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('walnut', 2.2, 3.2, { normalScale: 0.34 }),
    color: 0xd6c6ae,
    roughness: 0.46,
    metalness: 0.05,
  }));
  const turnedPostGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.102, 0.0),
    new THREE.Vector2(0.102, 0.16),
    new THREE.Vector2(0.082, 0.26),
    new THREE.Vector2(0.108, 0.42),
    new THREE.Vector2(0.098, 0.54),
    new THREE.Vector2(0.074, 0.66),
    new THREE.Vector2(0.092, 0.74),
    new THREE.Vector2(0.072, 0.84),
    new THREE.Vector2(0.072, 1.48),
    new THREE.Vector2(0.092, 1.58),
    new THREE.Vector2(0.070, 1.68),
    new THREE.Vector2(0.068, 2.48),
    new THREE.Vector2(0.088, 2.58),
    new THREE.Vector2(0.076, 2.68),
    new THREE.Vector2(0.098, 2.82),
    new THREE.Vector2(0.088, 2.92),
  ], 24));
  const postFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.088, 0.07),
    new THREE.Vector2(0.062, 0.16),
    new THREE.Vector2(0.028, 0.25),
    new THREE.Vector2(0.008, 0.30),
  ], 18));
  const frontPostBootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.114, 0.0),
    new THREE.Vector2(0.114, 0.030),
    new THREE.Vector2(0.110, 0.052),
    new THREE.Vector2(0.108, 0.104),
    new THREE.Vector2(0.104, 0.124),
  ], 24));
  const frontPostShoeBrassGeo = tracker.geo(new THREE.CylinderGeometry(0.115, 0.118, 0.024, 24));
  const frontPostCollarBrassGeo = tracker.geo(new THREE.CylinderGeometry(0.106, 0.109, 0.018, 24));
  const frontPostCollarBeadGeo = tracker.geo(new THREE.TorusGeometry(0.107, 0.0075, 8, 24));

  [[-bedW * 0.5, -bedL * 0.5], [bedW * 0.5, -bedL * 0.5], [-bedW * 0.5, bedL * 0.5], [bedW * 0.5, bedL * 0.5]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(turnedPostGeo, bedPostWoodMat);
    post.position.set(px, 0, pz);
    post.castShadow = true;
    const cap = new THREE.Mesh(postFinialGeo, brassMat);
    cap.position.set(px, 2.92, pz);
    bedGroup.add(post, cap);
    if (pz > 0) {
      const boot = new THREE.Mesh(frontPostBootGeo, darkOakMat);
      boot.position.set(px, 0, pz);
      const shoeBrass = new THREE.Mesh(frontPostShoeBrassGeo, brassMat);
      shoeBrass.position.set(px, 0.012, pz);
      const collarBrass = new THREE.Mesh(frontPostCollarBrassGeo, brassMat);
      collarBrass.position.set(px, 0.118, pz);
      const collarBead = new THREE.Mesh(frontPostCollarBeadGeo, brassMat);
      collarBead.rotation.x = Math.PI * 0.5;
      collarBead.position.set(px, 0.128, pz);
      bedGroup.add(boot, shoeBrass, collarBrass, collarBead);
    }
  });
  // 顶部华盖雕花檐框与鎏金细边
  const beamXGeo = tracker.geo(new THREE.BoxGeometry(bedW + 0.14, 0.12, 0.11));
  const beamZGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.12, bedL + 0.14));
  const beamXGoldGeo = tracker.geo(new THREE.BoxGeometry(bedW + 0.16, 0.026, 0.13));
  [-bedL * 0.5, bedL * 0.5].forEach((bz) => {
    const b = new THREE.Mesh(beamXGeo, ivoryWoodMat);
    b.position.set(0, 2.86, bz);
    const bg = new THREE.Mesh(beamXGoldGeo, brassMat);
    bg.position.set(0, 2.925, bz);
    bedGroup.add(b, bg);
  });
  [-bedW * 0.5, bedW * 0.5].forEach((bx) => {
    const b = new THREE.Mesh(beamZGeo, ivoryWoodMat);
    b.position.set(bx, 2.86, 0);
    bedGroup.add(b);
  });

  // 蓬松床垫（顶面 0.69m）+ 圆润蓬松皇家蓝菱格针织盖被（顶面 ~0.83m，黄金寝具高度）+ 折边被角
  const mattress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bedW - 0.14, 0.26, bedL - 0.16)), creamFabricMat);
  mattress.position.set(0, 0.56, 0);
  const qW = bedW - 0.06;
  const qH = 0.20;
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
    const dome = Math.cos(ax * Math.PI * 0.5) * Math.cos(az * Math.PI * 0.5);
    const edgeRound = Math.pow(Math.max(0, 1.0 - Math.pow(ax, 4.0) * 0.55 - Math.pow(az, 4.0) * 0.55), 0.55);
    const wrinkle = Math.sin(qx * 5.2 + qz * 3.8) * 0.007 * dome;
    if (ny > 0) {
      qy = (qH * 0.5) * (0.42 + 0.58 * edgeRound) + dome * 0.052 + wrinkle;
    } else {
      qy = -(qH * 0.5) * (0.72 + 0.28 * edgeRound);
    }
    const cornerSoft = 1.0 - 0.032 * ax * ax * az * az;
    qPos.setXYZ(i, qx * cornerSoft, qy, qz * cornerSoft);
  }
  qPos.needsUpdate = true;
  quiltGeo.computeVertexNormals();
  const quilt = new THREE.Mesh(tracker.geo(quiltGeo), knitBlanketMat);
  quilt.position.set(0, 0.685, bedL * 0.13);
  quilt.castShadow = true;
  quilt.receiveShadow = true;
  const sheetFold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.072, bedW - 0.10, 14)), creamFabricMat);
  sheetFold.rotation.z = Math.PI * 0.5;
  sheetFold.position.set(0, 0.76, -bedL * 0.18);
  bedGroup.add(mattress, quilt, sheetFold);

  // 圆角方形饱满睡眠枕 + 四角捏褶拉扣装饰抱枕（同步校准坐落于 0.69m 床垫顶面！）
  const sleepPillowGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.78, 0.44, 0.18, { segs: 16, puff: 0.30, pinch: 0.12, tuft: 0.0 });
  [-0.52, 0.52].forEach((px) => {
    const p = new THREE.Mesh(sleepPillowGeo, mutedLinenMat);
    p.position.set(px, 0.86, -bedL * 0.34);
    p.rotation.x = -0.34;
    bedGroup.add(p);
  });
  const decPillowGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.45, 0.42, 0.16, { segs: 16, puff: 0.32, pinch: 0.15, tuft: 0.022 });
  const decPipingGeo = tracker.geo(new THREE.TorusGeometry(0.215, 0.0075, 6, 26));
  const decBtnGeo = tracker.geo(new THREE.SphereGeometry(0.018, 8, 6));

  const bluePillowGrp = new THREE.Group();
  bluePillowGrp.position.set(-0.32, 0.92, -bedL * 0.21);
  bluePillowGrp.rotation.set(-0.26, 0.16, 0.04);
  const bluePillow = new THREE.Mesh(decPillowGeo, knitBlanketMat);
  const bluePip = new THREE.Mesh(decPipingGeo, brassMat);
  bluePip.scale.set(1.02, 0.94, 0.5);
  const blueBtn = new THREE.Mesh(decBtnGeo, brassMat);
  blueBtn.scale.set(1, 1, 0.45);
  blueBtn.position.z = 0.080;
  bluePillowGrp.add(bluePillow, bluePip, blueBtn);

  const dreamCrystalPillowMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('tapestry', 3, 3, { normalScale: 0.26 }),
    color: 0xb9addc,
    emissive: 0x6366f1,
    emissiveIntensity: 0.06,
    roughness: 0.78,
  }));
  const dreamPillowGrp = new THREE.Group();
  dreamPillowGrp.position.set(0.35, 0.91, -bedL * 0.20);
  dreamPillowGrp.rotation.set(-0.24, -0.18, -0.05);
  const dreamPillow = new THREE.Mesh(decPillowGeo, dreamCrystalPillowMat);
  dreamPillow.scale.set(0.88, 0.86, 0.90);
  const dreamBtn = new THREE.Mesh(decBtnGeo, brassMat);
  dreamBtn.scale.set(0.9, 0.9, 0.45);
  dreamBtn.position.z = 0.072;
  dreamPillowGrp.add(dreamPillow, dreamBtn);
  bedGroup.add(bluePillowGrp, dreamPillowGrp);

  // 轻纱幔帐（自然束腰垂褶轻纱 + 收敛径向 0.20..0.24m 彻底清离两侧床头柜与行李箱！）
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
  topVeil.position.y = 2.88;
  bedGroup.add(topVeil);

  // 顶部四边轻盈褶皱幔边（Valance）
  const valanceGeoX = tracker.geo(new THREE.PlaneGeometry(bedW + 0.08, 0.28, 24, 4));
  const vxPos = valanceGeoX.attributes.position;
  for (let i = 0; i < vxPos.count; i++) {
    const x = vxPos.getX(i);
    const y = vxPos.getY(i);
    const downT = 0.5 - y / 0.28;
    vxPos.setZ(i, Math.sin(x * 7.5) * 0.022 * downT);
    vxPos.setY(i, y + Math.abs(Math.sin(x * 3.2)) * 0.042 * downT);
  }
  vxPos.needsUpdate = true;
  valanceGeoX.computeVertexNormals();
  [-bedL * 0.5, bedL * 0.5].forEach((vz) => {
    const val = new THREE.Mesh(valanceGeoX, sheerMat);
    val.position.set(0, 2.71, vz);
    bedGroup.add(val);
  });

  // 四角自然沙漏垂坠褶皱床幔（优雅贴柱收束 r=0.19..0.24，距床头柜左缘留足 >0.50m 宽裕净空！）
  const canopyDrapeGeo = new THREE.CylinderGeometry(0.19, 0.24, 2.56, 24, 20, true);
  const cdPos = canopyDrapeGeo.attributes.position;
  for (let i = 0; i < cdPos.count; i++) {
    const x = cdPos.getX(i);
    const y = cdPos.getY(i);
    const z = cdPos.getZ(i);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    const downT = Math.max(0, Math.min(1, 0.5 - y / 2.56));
    const pinch = Math.exp(-Math.pow((downT - 0.56) / 0.15, 2));
    const hemTuck = downT > 0.85 ? (downT - 0.85) / 0.15 * 0.10 : 0;
    const scaleR = (1.0 - pinch * 0.54 - hemTuck) + Math.sin(ang * 8) * 0.08 * (1.0 - pinch * 0.65);
    const hemWave = Math.sin(ang * 6 + 0.4) * 0.040 * Math.pow(downT, 2.2);
    if (r > 1e-4) {
      cdPos.setXYZ(i, x * scaleR, y + hemWave, z * scaleR);
    }
  }
  cdPos.needsUpdate = true;
  canopyDrapeGeo.computeVertexNormals();
  const trackedCanopyGeo = tracker.geo(canopyDrapeGeo);
  const tieSashGeo = tracker.geo(new THREE.TorusGeometry(0.112, 0.012, 10, 24));
  const tieKnotGeo = tracker.geo(new THREE.SphereGeometry(0.017, 10, 8));
  const tieTailLongGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.028, -0.070, 0.020),
    new THREE.Vector3(0.016, -0.170, 0.032),
    new THREE.Vector3(0.040, -0.285, 0.022),
  ]), 14, 0.0075, 7, false));
  const tieTailShortGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(-0.024, -0.062, 0.016),
    new THREE.Vector3(-0.014, -0.145, 0.028),
    new THREE.Vector3(-0.032, -0.225, 0.014),
  ]), 12, 0.007, 7, false));

  [[-bedW * 0.5, -bedL * 0.48], [bedW * 0.5, -bedL * 0.48], [-bedW * 0.5, bedL * 0.48], [bedW * 0.5, bedL * 0.48]].forEach(([dx, dz], idx) => {
    const dr = new THREE.Mesh(trackedCanopyGeo, sheerDrapeMat);
    dr.position.set(dx * 0.95, 1.56, dz * 0.95);
    const sash = new THREE.Mesh(tieSashGeo, brassMat);
    sash.rotation.x = Math.PI * 0.5;
    sash.position.set(dx * 0.95, 1.40, dz * 0.95);
    const ribbonKnotGroup = new THREE.Group();
    const knotAngle = Math.atan2(-Math.sign(dz) * 0.65, -Math.sign(dx) * 0.75);
    ribbonKnotGroup.position.set(
      dx * 0.95 + Math.cos(knotAngle) * 0.114,
      1.40,
      dz * 0.95 + Math.sin(knotAngle) * 0.114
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

  // 床左侧 3A 精雕拱盖复古贵族旅行皮箱（1.04×0.50×0.52m 精致比例，距大衣柜与左床幔均留 >18cm 清晰呼吸缝，彻底重铸粗方块箱！）
  const trunkGroup = new THREE.Group();
  trunkGroup.position.set(-9.60, 0, -2.72);
  trunkGroup.rotation.y = 0.18;
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('walnut', 2, 1, { normalScale: 0.45 }),
    color: 0x573422,
    roughness: 0.58,
    metalness: 0.06,
  }));
  const trunkLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2114,
    roughness: 0.72,
    metalness: 0.04,
  }));
  const trW = 1.04, trH = 0.34, trD = 0.50;
  // 4 只车旋木垫足
  const trFootGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.055, 10));
  [[-0.44, -0.19], [0.44, -0.19], [-0.44, 0.19], [0.44, 0.19]].forEach(([fx, fz]) => {
    const f = new THREE.Mesh(trFootGeo, darkOakMat);
    f.position.set(fx, 0.0275, fz);
    trunkGroup.add(f);
  });
  const trunkBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(trW, trH, trD)), trunkMat);
  trunkBody.position.y = 0.055 + trH * 0.5;
  trunkBody.castShadow = true;
  trunkBody.receiveShadow = true;
  // 拱形微凸维多利亚旅行箱盖（半圆弧挤出 + 两侧弧端板）
  const trLidShape = new THREE.Shape();
  trLidShape.moveTo(-trD * 0.5, 0);
  trLidShape.lineTo(trD * 0.5, 0);
  trLidShape.quadraticCurveTo(trD * 0.48, 0.095, 0, 0.115);
  trLidShape.quadraticCurveTo(-trD * 0.48, 0.095, -trD * 0.5, 0);
  trLidShape.closePath();
  const trLidGeo = tracker.geo(new THREE.ExtrudeGeometry(trLidShape, {
    depth: trW + 0.02,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  trLidGeo.rotateY(Math.PI * 0.5);
  trLidGeo.translate(-(trW + 0.02) * 0.5, 0.055 + trH, 0);
  const trunkLid = new THREE.Mesh(trLidGeo, trunkMat);
  trunkLid.castShadow = true;
  // 双道温润鞍革束带 + 黄铜日字扣 + L 形铆钉包角 + 中央盾形铜锁扣 + 两侧黄铜提环
  const trBandBodyGeo = tracker.geo(new THREE.BoxGeometry(0.055, trH + 0.02, trD + 0.024));
  const trBandArchGeo = tracker.geo(new THREE.TorusGeometry(trD * 0.51, 0.014, 6, 18, Math.PI));
  const trBuckleGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.054, 0.020));
  const trRivetGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 6, 6));
  [-0.30, 0.30].forEach((bx) => {
    const band = new THREE.Mesh(trBandBodyGeo, trunkLeatherMat);
    band.position.set(bx, 0.055 + trH * 0.5, 0);
    const archBand = new THREE.Mesh(trBandArchGeo, trunkLeatherMat);
    archBand.rotation.y = Math.PI * 0.5;
    archBand.scale.set(1.0, 0.46, 1.0);
    archBand.position.set(bx, 0.055 + trH, 0);
    const buckle = new THREE.Mesh(trBuckleGeo, brassMat);
    buckle.position.set(bx, 0.29, trD * 0.5 + 0.015);
    trunkGroup.add(band, archBand, buckle);
    [0.14, 0.22, 0.36].forEach((ry) => {
      const rv = new THREE.Mesh(trRivetGeo, brassMat);
      rv.position.set(bx, ry, trD * 0.5 + 0.014);
      trunkGroup.add(rv);
    });
  });
  // 箱沿细黄铜包条 + 中央盾形锁牌 + 左右铜提环
  const trLipBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(trW + 0.036, 0.020, trD + 0.032)), brassMat);
  trLipBrass.position.y = 0.055 + trH;
  const trLockPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.095, 0.022)), brassMat);
  trLockPlate.position.set(0, 0.055 + trH - 0.015, trD * 0.5 + 0.012);
  const trSideRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.0085, 6, 14, Math.PI));
  [-1, 1].forEach((side) => {
    const ring = new THREE.Mesh(trSideRingGeo, brassMat);
    ring.rotation.y = Math.PI * 0.5;
    ring.rotation.z = Math.PI;
    ring.position.set(side * (trW * 0.5 + 0.014), 0.26, 0);
    trunkGroup.add(ring);
  });
  // 轻薄铆钉 L 形黄铜护角（告别厚重方砖块）
  const trCornerVGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.075, 0.042));
  for (const cx of [-trW * 0.5, trW * 0.5]) {
    for (const cz of [-trD * 0.5, trD * 0.5]) {
      const cb = new THREE.Mesh(trCornerVGeo, brassMat);
      cb.position.set(cx, 0.092, cz);
      const ct = new THREE.Mesh(trCornerVGeo, brassMat);
      ct.position.set(cx, 0.055 + trH - 0.035, cz);
      trunkGroup.add(cb, ct);
    }
  }
  // 叠放于拱盖一侧的柔和波褶皇家蓝羊毛旅行围巾（带垂角与细金穗，替代扁平方砖！）
  const foldedScarfGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.36, 0.30, 0.068, { segs: 12, puff: 0.22, pinch: 0.08, tuft: 0.0 });
  foldedScarfGeo.rotateX(-Math.PI * 0.5);
  const scarf = new THREE.Mesh(foldedScarfGeo, royalVelvetMat);
  scarf.position.set(0.18, 0.525, 0.01);
  scarf.rotation.set(0.04, 0.24, -0.05);
  const scarfGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.365, 0.016, 0.034)), brassMat);
  scarfGoldBand.position.set(0.18, 0.548, 0.09);
  scarfGoldBand.rotation.set(0.04, 0.24, -0.05);
  trunkGroup.add(trunkBody, trunkLid, trLipBrass, trLockPlate, scarf, scarfGoldBand);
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

  // 2.3 精雕双抽屉四足床头柜 & 亮点②核心装置：0.46x 精致案头比例「梦境魔导沙漏」（x = -5.06, z = -2.76，高度精准校准 0.64m，左右净空 >= 0.53m！）
  const nightstandGroup = new THREE.Group();
  nightstandGroup.position.set(-5.06, 0, -2.76);
  group.add(nightstandGroup);

  // 4 只修长车旋锥形木质柜足 + 黄铜脚套（总高 y = 0..0.13m）
  const nsFootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.020, 0.008),
    new THREE.Vector2(0.036, 0.042),
    new THREE.Vector2(0.028, 0.090),
    new THREE.Vector2(0.038, 0.130),
  ], 14));
  const nsFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.023, 0.019, 0.026, 10));
  [[-0.31, -0.22], [0.31, -0.22], [-0.31, 0.22], [0.31, 0.22]].forEach(([fx, fz]) => {
    const ft = new THREE.Mesh(nsFootGeo, darkOakMat);
    ft.position.set(fx, 0, fz);
    const fr = new THREE.Mesh(nsFerruleGeo, brassMat);
    fr.position.set(fx, 0.013, fz);
    nightstandGroup.add(ft, fr);
  });
  const nsPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.044, 0.56)), warmOakMat);
  nsPlinth.position.y = 0.145;
  const nsBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.415, 0.52)), ivoryWoodMat);
  nsBody.position.y = 0.372;
  nsBody.castShadow = true;
  nsBody.receiveShadow = true;
  // 柜体四角垂直圆凹槽细角柱
  const nsCornerColGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.42, 10));
  [[-0.355, -0.255], [0.355, -0.255], [-0.355, 0.255], [0.355, 0.255]].forEach(([cx, cz]) => {
    const cc = new THREE.Mesh(nsCornerColGeo, warmOakMat);
    cc.position.set(cx, 0.372, cz);
    nightstandGroup.add(cc);
  });
  // 双层倒角胡桃木顶板与鎏金细边（顶面精确 y = 0.640m，与 1.65m 角色床畔黄金等高！）
  const nsTopSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.79, 0.034, 0.59)), darkOakMat);
  nsTopSub.position.y = 0.592;
  const nsTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.040, 0.63)), warmOakMat);
  nsTop.position.y = 0.620;
  nsTop.castShadow = true;
  nsTop.receiveShadow = true;
  const nsTopGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.81, 0.014, 0.60)), brassMat);
  nsTopGold.position.y = 0.602;
  // 双抽屉凹框面板 + 细金镶框 + 黄铜垂环拉手
  const nsFrameGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.165, 0.028));
  const nsRecessGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.102, 0.032));
  const nsGoldLineGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.125, 0.030));
  const nsPullPlateGeo = tracker.geo(new THREE.BoxGeometry(0.115, 0.032, 0.016));
  const nsPullBailGeo = tracker.geo(new THREE.TorusGeometry(0.025, 0.007, 6, 14, Math.PI));
  [0.275, 0.470].forEach((dy) => {
    const outerF = new THREE.Mesh(nsFrameGeo, warmOakMat);
    outerF.position.set(0, dy, 0.262);
    const goldB = new THREE.Mesh(nsGoldLineGeo, brassMat);
    goldB.position.set(0, dy, 0.264);
    const innerP = new THREE.Mesh(nsRecessGeo, ivoryWoodMat);
    innerP.position.set(0, dy, 0.268);
    const plate = new THREE.Mesh(nsPullPlateGeo, brassMat);
    plate.position.set(0, dy, 0.288);
    const bail = new THREE.Mesh(nsPullBailGeo, brassMat);
    bail.rotation.z = Math.PI;
    bail.position.set(0, dy - 0.005, 0.300);
    nightstandGroup.add(outerF, goldB, innerP, plate, bail);
  });
  nightstandGroup.add(nsPlinth, nsBody, nsTopSub, nsTop, nsTopGold);

  // 黄铜冰晶「梦境魔导沙漏」主体（0.46x 精致案头珍宝比例，稳落 y = 0.640m 柜顶！）
  const hourglassStand = new THREE.Group();
  hourglassStand.position.set(0.02, 0.640, 0.02);
  hourglassStand.scale.setScalar(0.46);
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
  hgHalo.position.set(0.02, 0.93, 0.04);
  hgHalo.scale.set(0.76, 0.76, 1);
  nightstandGroup.add(hgHalo);

  // 2.4 中左区：宽大双人橡木书桌（x = -2.2, z = -2.88，deskH = 0.74m 桌面顶面精确 0.78m，严格匹配 1.65m 主角人体工学！）
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-2.2, 0, -2.88);
  group.add(deskGroup);

  const deskW = 3.55, deskH = 0.74, deskD = 1.16;
  const deskTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(deskW, 0.08, deskD)), warmOakMat);
  deskTop.position.y = deskH;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  // 桌面下沿阶梯倒角线脚 + 香槟金细嵌条 + 中央书桌薄抽屉
  const deskTopMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(deskW - 0.08, 0.034, deskD - 0.08)), darkOakMat);
  deskTopMold.position.y = deskH - 0.055;
  const deskTopGoldRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(deskW + 0.02, 0.014, deskD + 0.02)), brassMat);
  deskTopGoldRim.position.y = deskH - 0.034;
  const centerApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.10, deskD - 0.16)), darkOakMat);
  centerApron.position.set(0, deskH - 0.110, 0);
  const centerDrawerFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.070, 0.028)), warmOakMat);
  centerDrawerFace.position.set(0, deskH - 0.110, (deskD - 0.16) * 0.5 + 0.012);
  const centerDrawerPull = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12, Math.PI)), brassMat);
  centerDrawerPull.rotation.z = Math.PI;
  centerDrawerPull.position.set(0, deskH - 0.113, (deskD - 0.16) * 0.5 + 0.034);
  // 镶金墨绿皮质书桌书写垫
  const blotter = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.42, 0.018, 0.70)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x163832, roughness: 0.65 }))
  );
  blotter.position.set(0.75, deskH + 0.048, 0.08);
  // 左右精雕抽屉柜墩（底脚暖木线脚 + 四角细柱 + 3 格立体凹框抽屉面 + 香槟金内嵌线 + 盾形黄铜拱形拉手！）
  const pedH = deskH - 0.04;
  const pedGeo = tracker.geo(new THREE.BoxGeometry(0.70, pedH, deskD - 0.10));
  const pedPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.064, deskD - 0.04));
  const pedCapGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.036, deskD - 0.06));
  const pedPilGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, pedH - 0.06, 8));
  const deskDrawerOuterGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.156, 0.028));
  const deskDrawerGoldGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.112, 0.032));
  const deskDrawerInnerGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.084, 0.036));
  const deskPullPlateGeo = tracker.geo(new THREE.BoxGeometry(0.125, 0.032, 0.016));
  const deskPullBailGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.0075, 6, 12, Math.PI));
  const deskSidePanelGeo = tracker.geo(new THREE.BoxGeometry(0.026, 0.46, deskD - 0.28));
  const frontFaceZ = (deskD - 0.10) * 0.5;
  [-1.33, 1.33].forEach((px) => {
    const ped = new THREE.Mesh(pedGeo, darkOakMat);
    ped.position.set(px, pedH * 0.5, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    const plinth = new THREE.Mesh(pedPlinthGeo, warmOakMat);
    plinth.position.set(px, 0.032, 0.01);
    const capTrim = new THREE.Mesh(pedCapGeo, warmOakMat);
    capTrim.position.set(px, pedH - 0.018, 0.005);
    const sideTrim = new THREE.Mesh(deskSidePanelGeo, warmOakMat);
    sideTrim.position.set(px + Math.sign(px) * 0.345, pedH * 0.52, 0);
    deskGroup.add(ped, plinth, capTrim, sideTrim);
    [-0.33, 0.33].forEach((ox) => {
      const pil = new THREE.Mesh(pedPilGeo, warmOakMat);
      pil.position.set(px + ox, pedH * 0.5, frontFaceZ + 0.004);
      deskGroup.add(pil);
    });
    for (let d = 0; d < 3; d++) {
      const dy = 0.165 + d * 0.188;
      const dOuter = new THREE.Mesh(deskDrawerOuterGeo, warmOakMat);
      dOuter.position.set(px, dy, frontFaceZ + 0.012);
      const dGold = new THREE.Mesh(deskDrawerGoldGeo, brassMat);
      dGold.position.set(px, dy, frontFaceZ + 0.015);
      const dInner = new THREE.Mesh(deskDrawerInnerGeo, darkOakMat);
      dInner.position.set(px, dy, frontFaceZ + 0.018);
      const pPlate = new THREE.Mesh(deskPullPlateGeo, brassMat);
      pPlate.position.set(px, dy, frontFaceZ + 0.040);
      const pBail = new THREE.Mesh(deskPullBailGeo, brassMat);
      pBail.rotation.z = Math.PI;
      pBail.position.set(px, dy - 0.005, frontFaceZ + 0.050);
      deskGroup.add(dOuter, dGold, dInner, pPlate, pBail);
    }
  });
  const deskBackPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.05, 0.44, 0.08)), darkOakMat);
  deskBackPanel.position.set(0, 0.40, -deskD * 0.42);
  deskGroup.add(deskTop, deskTopMold, deskTopGoldRim, centerApron, centerDrawerFace, centerDrawerPull, blotter, deskBackPanel);

  // 两把精雕车旋腿 + 拱形雕花椅背 + 软包滚边坐垫橡木书椅（座顶精确校准 0.46m 黄金比例，稳收 0.78m 书桌净空内零穿模！）
  const chairLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.019, 0.008),
    new THREE.Vector2(0.028, 0.055),
    new THREE.Vector2(0.020, 0.165),
    new THREE.Vector2(0.034, 0.26),
    new THREE.Vector2(0.023, 0.325),
    new THREE.Vector2(0.032, 0.388),
  ], 14));
  const chairBackStileGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.023, 0.0),
    new THREE.Vector2(0.020, 0.20),
    new THREE.Vector2(0.028, 0.31),
    new THREE.Vector2(0.018, 0.43),
    new THREE.Vector2(0.026, 0.51),
    new THREE.Vector2(0.013, 0.56),
    new THREE.Vector2(0.002, 0.59),
  ], 12));
  const chairArchGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.24, 0.89, 0.22),
    new THREE.Vector3(-0.16, 1.04, 0.22),
    new THREE.Vector3(0.16, 1.04, 0.22),
    new THREE.Vector3(0.24, 0.89, 0.22)
  ), 18, 0.024, 10, false));
  const chairPadGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.52, 0.48, 0.068, { segs: 12, puff: 0.22, pinch: 0.08, tuft: 0.0 });
  chairPadGeo.rotateX(-Math.PI * 0.5);

  function buildDeskChair(cx, cz, rotY) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    cg.rotation.y = rotY;
    // 雕花坐框 + 饱满皇家蓝天鹅绒软包坐垫与香槟金滚边（座顶精确 0.46m，稳稳收入 0.78m 书桌下沿！）
    const seatFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.062, 0.54)), warmOakMat);
    seatFrame.position.y = 0.392;
    seatFrame.castShadow = true;
    const seatGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.016, 0.50)), brassMat);
    seatGold.position.y = 0.428;
    const pad = new THREE.Mesh(chairPadGeo, royalVelvetMat);
    pad.position.y = 0.452;
    // 4 根车旋腿 + 黄铜脚套 + 柔和贴地 AO 接触阴影 + H 形横撑
    [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(chairLegGeo, darkOakMat);
      leg.position.set(lx, 0, lz);
      const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.021, 0.018, 0.036, 10)), brassMat);
      ferrule.position.set(lx, 0.018, lz);
      const legAo = H.createContactShadowDecal(tracker, {
        w: 0.24,
        d: 0.24,
        opacity: 0.44,
        y: 0.011,
        shape: 'oval',
      });
      legAo.position.x = lx;
      legAo.position.z = lz;
      cg.add(leg, ferrule, legAo);
    });
    const chairBodyAo = H.createContactShadowDecal(tracker, {
      w: 0.72,
      d: 0.68,
      opacity: 0.22,
      y: 0.0085,
      shape: 'oval',
    });
    cg.add(chairBodyAo);
    const stretcherSideGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8));
    stretcherSideGeo.rotateX(Math.PI * 0.5);
    [-0.24, 0.24].forEach((sx) => {
      const st = new THREE.Mesh(stretcherSideGeo, darkOakMat);
      st.position.set(sx, 0.16, 0);
      cg.add(st);
    });
    const stretcherMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 8)), warmOakMat);
    stretcherMid.rotation.z = Math.PI * 0.5;
    stretcherMid.position.set(0, 0.16, 0);
    // 拱形雕花椅背（车旋立柱 + 优美拱顶弯梁 + 中央雕花椭圆形软包背垫与金框）
    const backL = new THREE.Mesh(chairBackStileGeo, darkOakMat);
    backL.position.set(-0.24, 0.40, 0.22);
    const backR = new THREE.Mesh(chairBackStileGeo, darkOakMat);
    backR.position.set(0.24, 0.40, 0.22);
    const backArch = new THREE.Mesh(chairArchGeo, warmOakMat);
    const backLowRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.046, 0.038)), warmOakMat);
    backLowRail.position.set(0, 0.55, 0.22);
    const splatWood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.135, 0.032, 18)), warmOakMat);
    splatWood.rotation.x = Math.PI * 0.5;
    splatWood.scale.set(0.95, 1.0, 1.38);
    splatWood.position.set(0, 0.77, 0.22);
    const splatVelvet = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.105, 0.044, 18)), royalVelvetMat);
    splatVelvet.rotation.x = Math.PI * 0.5;
    splatVelvet.scale.set(0.92, 1.0, 1.32);
    splatVelvet.position.set(0, 0.77, 0.22);
    const splatGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.110, 0.008, 6, 22)), brassMat);
    splatGold.scale.set(0.92, 1.32, 1.0);
    splatGold.position.set(0, 0.77, 0.244);
    cg.add(seatFrame, seatGold, pad, stretcherMid, backL, backR, backArch, backLowRail, splatWood, splatVelvet, splatGold);
    return cg;
  }
  // 两把书椅优雅收纳于双抽屉墩净空（[-0.98, +0.98]）内，微斜拉出零撞柜角！
  deskGroup.add(buildDeskChair(-0.56, 0.72, 0.20));
  deskGroup.add(buildDeskChair(0.58, 0.84, -0.42));

  // 书桌车花黄铜压花琉璃罩台灯（稳坐 deskH + 0.04 = 0.86m，比例精巧收敛 0.86x）
  const deskLampGroup = new THREE.Group();
  deskLampGroup.position.set(1.32, deskH + 0.04, -0.28);
  deskLampGroup.scale.setScalar(0.86);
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
  letterPivot.position.set(0.76, deskH + 0.064, 0.14);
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

  // 墨水瓶与柔弧天鹅羽笔（细弧羽轴 + 圆润柔滑羽片，稳坐新桌面 deskH + 0.04 = 0.86m）
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.058, 0.082, 12)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.3 })));
  inkwell.position.set(1.24, deskH + 0.081, 0.18);
  const deskQuillGroup = new THREE.Group();
  deskQuillGroup.position.set(1.245, deskH + 0.105, 0.175);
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
    bg.position.set(bx, deskH + 0.04 + by, bz);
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

  // 微交互③陈设：诺艾儿的伯爵红茶银边茶盘（书桌左侧，0.82x 精细贵族骨瓷比例，稳坐 deskH + 0.04）
  const teaTrayGroup = new THREE.Group();
  teaTrayGroup.position.set(-0.98, deskH + 0.04, 0.04);
  teaTrayGroup.scale.setScalar(0.82);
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
  const corkTex = createCorkboardTexture(THREE, tracker, H);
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

    // 中央阿斯拉×维斯特利亚六芒雪晶浮雕金徽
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

  // 壁炉架两侧 3 支车花黄铜烛台扎实落座 mantelY = 2.415 零悬缝 + 12 段光滑水滴暖焰（告别 6 棱硬锥！）
  const candleFlames = [];
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe492 }));
  const mantelTeardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.018, 0.018),
    new THREE.Vector2(0.022, 0.042),
    new THREE.Vector2(0.013, 0.075),
    new THREE.Vector2(0.001, 0.105),
  ], 12));
  const mantelHolderGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.078, 0.0),
    new THREE.Vector2(0.070, 0.018),
    new THREE.Vector2(0.032, 0.042),
    new THREE.Vector2(0.024, 0.068),
    new THREE.Vector2(0.056, 0.082),
    new THREE.Vector2(0.050, 0.092),
  ], 16));
  [[6.24, 0.28], [6.46, 0.20], [8.72, 0.24]].forEach(([cx, ch], idx) => {
    const holder = new THREE.Mesh(mantelHolderGeo, brassMat);
    holder.position.set(cx, mantelY, -2.74);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.033, ch, 12)), waxMat);
    wax.position.set(cx, mantelY + 0.090 + ch * 0.5, -2.74);
    const fl = new THREE.Mesh(mantelTeardropGeo, flameMat);
    fl.position.set(cx, mantelY + 0.090 + ch, -2.74);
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
  const miniFl = new THREE.Mesh(mantelTeardropGeo, flameMat);
  miniFl.scale.setScalar(0.76);
  miniFl.position.set(0.13, 0.155, 0.12);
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

  // 第三层书架陈设：拉丝黄铜 × 深烤蓝钢双色精雕迷你浑天仪（阶梯车旋底座 + 经纬半弧托架 + 三重嵌套刻度星环 + 极轴指针与星霜晶核）
  const armBrassPbr = buildPbrChannels('iron', 3.5, 1.5, { normalScale: 0.22 });
  const armBrushedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...armBrassPbr,
    color: 0xe4bf66,
    roughness: armBrassPbr.roughnessMap ? 0.72 : 0.30,
    metalness: 0.92,
    envMapIntensity: 1.18,
  }));
  const armSteelPbr = buildPbrChannels('iron', 3.0, 1.5, { normalScale: 0.24 });
  const armBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...armSteelPbr,
    color: 0x1d2b42,
    roughness: armSteelPbr.roughnessMap ? 0.62 : 0.25,
    metalness: 0.90,
    envMapIntensity: 1.12,
  }));

  const miniArmillary = new THREE.Group();
  miniArmillary.position.set(0.05, shelfYs[2] + 0.033, 0.05);

  // 1) 深烤蓝钢阶梯底座 + 拉丝黄铜车旋束腰立柱与底座嵌边
  const armPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.094, 0.0),
    new THREE.Vector2(0.092, 0.014),
    new THREE.Vector2(0.078, 0.022),
    new THREE.Vector2(0.074, 0.036),
    new THREE.Vector2(0.052, 0.048),
    new THREE.Vector2(0.002, 0.048),
  ], 20));
  const armBase = new THREE.Mesh(armPlinthGeo, armBluedSteelMat);
  const armBaseTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.0055, 8, 24)), armBrushedBrassMat);
  armBaseTrim.rotation.x = Math.PI * 0.5;
  armBaseTrim.position.y = 0.017;

  const armStemGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.046),
    new THREE.Vector2(0.046, 0.048),
    new THREE.Vector2(0.022, 0.058),
    new THREE.Vector2(0.016, 0.074),
    new THREE.Vector2(0.028, 0.084),
    new THREE.Vector2(0.019, 0.094),
    new THREE.Vector2(0.002, 0.096),
  ], 18));
  const armStem = new THREE.Mesh(armStemGeo, armBrushedBrassMat);

  // 2) 下托半弧深烤蓝钢经纬摇篮架（实接立柱顶 y = 0.090，包托外星环两极枢钉）
  const armCenterY = 0.268;
  const armCradle = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.184, 0.0082, 8, 28, Math.PI)),
    armBluedSteelMat
  );
  armCradle.position.y = armCenterY;
  armCradle.rotation.z = Math.PI;
  const armCradleRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.175, 0.0032, 6, 28, Math.PI)),
    armBrushedBrassMat
  );
  armCradleRim.position.y = armCenterY;
  armCradleRim.rotation.z = Math.PI;

  // 3) 外层子午仪主环（深烤蓝钢主体 × 拉丝黄铜内嵌线轨 + 12 枚拉丝黄铜刻度榫 + 水平枢轴端帽）
  const armOuterGrp = new THREE.Group();
  armOuterGrp.position.y = armCenterY;
  const armR1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.0105, 10, 36)), armBluedSteelMat);
  const armR1Inlay = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.157, 0.0040, 8, 36)), armBrushedBrassMat);
  armOuterGrp.add(armR1, armR1Inlay);
  const miniTickGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.006, 0.014));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tk = new THREE.Mesh(miniTickGeo, armBrushedBrassMat);
    tk.position.set(Math.cos(a) * 0.177, Math.sin(a) * 0.177, 0);
    tk.rotation.z = a;
    armOuterGrp.add(tk);
  }
  const miniSocketGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.026, 10));
  [-1, 1].forEach((sgn) => {
    const sk = new THREE.Mesh(miniSocketGeo, armBrushedBrassMat);
    sk.rotation.z = Math.PI * 0.5;
    sk.position.set(sgn * 0.180, 0, 0);
    armOuterGrp.add(sk);
  });

  // 4) 中层 23.5° 倾角拉丝黄铜黄道宽环（双侧深烤蓝钢锁边细轨 + 8 枚蓝钢分度铆钉）
  const miniArmEcliptic = new THREE.Group();
  miniArmEcliptic.position.y = armCenterY;
  miniArmEcliptic.rotation.set(0.41, Math.PI * 0.36, 0.16);
  const armR2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.136, 0.0095, 10, 32)), armBrushedBrassMat);
  const armR2EdgeOut = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.144, 0.0036, 6, 32)), armBluedSteelMat);
  const armR2EdgeIn = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.0036, 6, 32)), armBluedSteelMat);
  miniArmEcliptic.add(armR2, armR2EdgeOut, armR2EdgeIn);
  const miniStudGeo = tracker.geo(new THREE.BoxGeometry(0.009, 0.009, 0.018));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(miniStudGeo, armBluedSteelMat);
    st.position.set(Math.cos(a) * 0.136, Math.sin(a) * 0.136, 0);
    st.rotation.z = a;
    miniArmEcliptic.add(st);
  }

  // 5) 内层深烤蓝钢赤道精环（4 枚拉丝黄铜象限卡扣）
  const miniArmEquatorial = new THREE.Group();
  miniArmEquatorial.position.y = armCenterY;
  miniArmEquatorial.rotation.set(-0.52, -0.45, 0.25);
  const armR3 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.104, 0.0068, 8, 28)), armBluedSteelMat);
  const armR3Inlay = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.097, 0.0026, 6, 28)), armBrushedBrassMat);
  miniArmEquatorial.add(armR3, armR3Inlay);
  const miniClaspGeo = tracker.geo(new THREE.BoxGeometry(0.011, 0.014, 0.014));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const cl = new THREE.Mesh(miniClaspGeo, armBrushedBrassMat);
    cl.position.set(Math.cos(a) * 0.104, Math.sin(a) * 0.104, 0);
    cl.rotation.z = a;
    miniArmEquatorial.add(cl);
  }

  // 6) 倾斜极轴蓝钢细杆 + 黄铜矢尖 + 星霜冰蓝发光晶核与赤道黄铜束环
  const armAxisGrp = new THREE.Group();
  armAxisGrp.position.y = armCenterY;
  armAxisGrp.rotation.z = 0.36;
  const armAxisRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.34, 8)), armBluedSteelMat);
  const armNorthTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.009, 0.026, 8)), armBrushedBrassMat);
  armNorthTip.position.y = 0.178;
  const armSouthCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.0085, 8, 8)), armBrushedBrassMat);
  armSouthCap.position.y = -0.172;
  armAxisGrp.add(armAxisRod, armNorthTip, armSouthCap);

  const armCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 1)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.12,
  })));
  armCore.position.y = armCenterY;
  const armCoreBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.0042, 8, 24)), armBrushedBrassMat);
  armCoreBezel.position.y = armCenterY;
  armCoreBezel.rotation.x = Math.PI * 0.5;
  armCoreBezel.rotation.y = 0.36;

  miniArmillary.add(
    armBase,
    armBaseTrim,
    armStem,
    armCradle,
    armCradleRim,
    armOuterGrp,
    miniArmEcliptic,
    miniArmEquatorial,
    armAxisGrp,
    armCore,
    armCoreBezel
  );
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

  // 书架右侧靠斜的古典橡木小书梯（精确校准 z = 0.985 + 顶钩鞍顶 y = 3.735，实扣黄铜滑轨 y=3.68, z=0.43 零悬缝零穿架！）
  const ladderGrp = new THREE.Group();
  ladderGrp.position.set(0.84, 0, 0.985);
  ladderGrp.rotation.x = -0.14;
  const ladderRailGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 3.71, 8));
  const ladL = new THREE.Mesh(ladderRailGeo, warmOakMat);
  ladL.position.set(-0.20, 1.855, 0);
  const ladR = new THREE.Mesh(ladderRailGeo, warmOakMat);
  ladR.position.set(0.20, 1.855, 0);
  ladderGrp.add(ladL, ladR);
  const rungGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.032, 0.065));
  for (let s = 0; s < 8; s++) {
    const rung = new THREE.Mesh(rungGeo, warmOakMat);
    rung.position.set(0, 0.42 + s * 0.42, 0);
    rung.rotation.x = 0.14;
    ladderGrp.add(rung);
  }
  // 梯顶双联黄铜弯钩与梯脚黄铜防滑套（鞍顶精确锁靠于滑轨顶缘 y=3.698, z=0.43！）
  const dormHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.55, 0.0),
    new THREE.Vector3(0, 3.725, -0.002),
    new THREE.Vector3(0, 3.755, -0.026),
    new THREE.Vector3(0, 3.695, -0.052),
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

  // 精雕车旋胡桃木衣帽架（外移至开阔空位 x = 5.68, z = -2.25，总高精准校准 1.86m，三足半径 0.26m 彻底脱离右侧蓝丝绒窗帘与壁炉地台零穿模！）
  const coatRack = new THREE.Group();
  coatRack.position.set(5.68, 0, -2.25);
  // 18 段维多利亚车旋胡桃木主立柱 + 顶部车花球饰（真实 1.86m 高度，与 1.65m 主角比例自然优雅！）
  const rackPoleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.07),
    new THREE.Vector2(0.062, 0.10),
    new THREE.Vector2(0.050, 0.20),
    new THREE.Vector2(0.036, 0.35),
    new THREE.Vector2(0.048, 0.46),
    new THREE.Vector2(0.032, 0.58),
    new THREE.Vector2(0.030, 1.24),
    new THREE.Vector2(0.044, 1.35),
    new THREE.Vector2(0.028, 1.46),
    new THREE.Vector2(0.042, 1.59),
    new THREE.Vector2(0.026, 1.70),
    new THREE.Vector2(0.040, 1.76),
    new THREE.Vector2(0.011, 1.83),
    new THREE.Vector2(0.002, 1.86),
  ], 18));
  const rackPole = new THREE.Mesh(rackPoleGeo, darkOakMat);
  rackPole.castShadow = true;
  coatRack.add(rackPole);

  // 三叉优雅曲木爪足（外旋避开正西窗帘，紧凑半径 0.26m！）+ 黄铜足尖 + 中段伞架木环与黄铜滴水盘
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const ca = Math.cos(a), sa = Math.sin(a);
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.042, 0.28, sa * 0.042),
      new THREE.Vector3(ca * 0.13, 0.19, sa * 0.13),
      new THREE.Vector3(ca * 0.21, 0.065, sa * 0.21),
      new THREE.Vector3(ca * 0.26, 0.022, sa * 0.26),
    ]);
    coatRack.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 12, 0.022, 8, false)), darkOakMat));
    const footBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.025, 10, 8)), brassMat);
    footBall.position.set(ca * 0.26, 0.024, sa * 0.26);
    coatRack.add(footBall);
  }
  const umbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.013, 8, 24)), warmOakMat);
  umbRing.rotation.x = Math.PI * 0.5;
  umbRing.position.y = 0.50;
  const dripTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.125, 0.028, 18)), brassMat);
  dripTray.position.y = 0.10;
  coatRack.add(umbRing, dripTray);

  // 双层 6 支 S 形雕花黄铜衣钩（对称分布于 y = 1.48 / 1.60m，与 1.65m 主角抬手挂衣完美契合！）
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.22;
    const tierY = i % 2 === 0 ? 1.60 : 1.48;
    const ca = Math.cos(a), sa = Math.sin(a);
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.032, tierY, sa * 0.032),
      new THREE.Vector3(ca * 0.115, tierY + 0.05, sa * 0.115),
      new THREE.Vector3(ca * 0.175, tierY + 0.115, sa * 0.175),
    ]);
    coatRack.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hookCurve, 10, 0.009, 7, false)), brassMat));
    const tip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 8)), brassMat);
    tip.position.set(ca * 0.175, tierY + 0.120, sa * 0.175);
    coatRack.add(tip);
  }

  // 高细分（32×24）自然垂坠褶皱阿斯拉学院披风（悬垂于右侧单钩，自然肩部聚拢 + 瀑布褶皱 + 金边下摆 + 领口双搭扣！）
  const cloakWSegs = 32;
  const cloakHSegs = 24;
  const cloakH = 1.02;
  const cloakGeo = new THREE.PlaneGeometry(1.0, cloakH, cloakWSegs, cloakHSegs);
  const cp = cloakGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const u = Math.max(0, Math.min(1, cp.getX(i) + 0.5));
    const downT = Math.max(0, Math.min(1, 0.5 - cp.getY(i) / cloakH));
    const theta = (u - 0.5) * Math.PI * 1.18 - 0.25;
    const baseR = 0.038 + Math.pow(downT, 0.78) * 0.175;
    const pleat = (Math.sin(u * 6.0 * Math.PI * 2) * 0.028 + Math.cos(u * 11.0 * Math.PI * 2 + 0.5) * 0.010) * Math.pow(downT, 0.85);
    const r = baseR + pleat;
    const cx = Math.cos(theta) * r * 0.90 + downT * 0.03;
    const cz = Math.sin(theta) * r * 0.84 + 0.025;
    const cy = -downT * cloakH + Math.sin(u * 6.0 * Math.PI * 2) * 0.018 * downT;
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
  cloakGroup.position.set(0.11, 1.62, 0.07);
  const cloakMesh = new THREE.Mesh(tracker.geo(cloakGeo), cloakMat);
  cloakMesh.castShadow = true;
  // 披风领口金链搭扣
  const collarL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, 0.011, 10)), brassMat);
  collarL.rotation.x = Math.PI * 0.5;
  collarL.position.set(-0.036, -0.078, 0.062);
  const collarR = collarL.clone();
  collarR.position.x = 0.044;
  const claspChain = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.036, -0.078, 0.068),
    new THREE.Vector3(0.004, -0.108, 0.076),
    new THREE.Vector3(0.044, -0.078, 0.068),
  ]), 10, 0.005, 6, false)), brassMat);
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
  // 搭挂于左侧黄铜弯钩 (tierY = 1.48, 钩弯 (-0.125, 1.54, -0.028)) 的柔软收拢围巾结鞍 + 前后双垂尾
  const scarfFrontTail = buildDrapedScarfTail({
    pts: [
      new THREE.Vector3(-0.128, 1.555, -0.028),
      new THREE.Vector3(-0.140, 1.48, 0.006),
      new THREE.Vector3(-0.132, 1.32, 0.032),
      new THREE.Vector3(-0.124, 1.15, 0.046),
      new THREE.Vector3(-0.130, 0.96, 0.054),
    ],
    topW: 0.044,
    botW: 0.105,
    twist: 0.28,
    waveAmp: 0.010,
  });
  const scarfBackTail = buildDrapedScarfTail({
    pts: [
      new THREE.Vector3(-0.128, 1.555, -0.028),
      new THREE.Vector3(-0.152, 1.47, -0.048),
      new THREE.Vector3(-0.168, 1.32, -0.062),
      new THREE.Vector3(-0.174, 1.18, -0.066),
      new THREE.Vector3(-0.166, 1.05, -0.060),
    ],
    topW: 0.042,
    botW: 0.100,
    twist: -0.34,
    waveAmp: 0.009,
  });
  const scarfFoldCrown = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 12, 10)), scarfMat);
  scarfFoldCrown.scale.set(1.15, 0.78, 1.35);
  scarfFoldCrown.position.set(-0.130, 1.554, -0.028);
  rackScarfGroup.add(scarfFrontTail, scarfBackTail, scarfFoldCrown);

  // 精致柔和学院贝雷帽（稳戴于 1.86m 衣帽架顶球上）
  const beretGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.106, 0.020),
    new THREE.Vector2(0.142, 0.050),
    new THREE.Vector2(0.130, 0.080),
    new THREE.Vector2(0.070, 0.096),
    new THREE.Vector2(0.004, 0.102),
  ], 18));
  const beret = new THREE.Mesh(beretGeo, knitBlanketMat);
  beret.position.set(-0.035, 1.80, 0.035);
  beret.rotation.set(0.16, 0.25, 0.22);
  const beretBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.009, 6, 20)), brassMat);
  beretBand.rotation.x = Math.PI * 0.5;
  beretBand.position.y = 0.014;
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

  // 2.7 前景景深角落陈设（z = +3.1 左右，优雅压角而不遮挡人物行走；全部精雕重铸告别粗糙方块！）
  // 左前景：3A 雕花贵族天鹅绒翼背扶手椅（精准比例：座高 0.45m / 总宽 0.90m / 总高 1.14m，卷轴扶手 + 弧形翼背 + 拉扣软包 + 绣花腰枕！）
  const fgLeft = new THREE.Group();
  fgLeft.position.set(-9.55, 0, 3.12);
  fgLeft.rotation.y = 2.45;
  const fgChairApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.072, 0.78)), darkOakMat);
  fgChairApron.position.y = 0.25;
  const fgChairApronGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.016, 0.80)), brassMat);
  fgChairApronGold.position.y = 0.22;
  const fgChairLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.025, 0.036),
    new THREE.Vector2(0.022, 0.072),
    new THREE.Vector2(0.038, 0.145),
    new THREE.Vector2(0.030, 0.195),
    new THREE.Vector2(0.042, 0.245),
    new THREE.Vector2(0.040, 0.265),
  ], 14));
  const fgChairFootFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.020, 0.040, 10));
  [[-0.36, -0.32], [0.36, -0.32], [-0.36, 0.32], [0.36, 0.32]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(fgChairLegGeo, darkOakMat);
    leg.position.set(lx, 0, lz);
    const ferrule = new THREE.Mesh(fgChairFootFerruleGeo, brassMat);
    ferrule.position.set(lx, 0.020, lz);
    fgLeft.add(leg, ferrule);
  });
  // 丰盈天鹅绒底座 + 饱满圆角软包座垫与香槟金滚边
  const chairSeatBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.11, 0.80)), royalVelvetMat);
  chairSeatBase.position.y = 0.335;
  const fgSeatCushionGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.76, 0.74, 0.14, { segs: 14, puff: 0.26, pinch: 0.10, tuft: 0.0 });
  fgSeatCushionGeo.rotateX(-Math.PI * 0.5);
  const chairSeat = new THREE.Mesh(fgSeatCushionGeo, royalVelvetMat);
  chairSeat.position.set(0, 0.435, 0.02);
  chairSeat.castShadow = true;
  // 弧拱雕塑翼背靠背（ExtrudeGeometry 优雅弧冠 + 5 枚鎏金拉扣 + 两侧曲弧护耳翼片！）
  const wbShape = new THREE.Shape();
  wbShape.moveTo(-0.42, 0.0);
  wbShape.lineTo(-0.44, 0.56);
  wbShape.quadraticCurveTo(-0.43, 0.78, -0.22, 0.84);
  wbShape.quadraticCurveTo(0, 0.90, 0.22, 0.84);
  wbShape.quadraticCurveTo(0.43, 0.78, 0.44, 0.56);
  wbShape.lineTo(0.42, 0.0);
  wbShape.closePath();
  const wbGeo = tracker.geo(new THREE.ExtrudeGeometry(wbShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 18,
  }));
  const chairBack = new THREE.Mesh(wbGeo, royalVelvetMat);
  chairBack.position.set(0, 0.28, -0.40);
  chairBack.rotation.x = -0.10;
  chairBack.castShadow = true;
  // 5 枚菱形排布香槟金拉扣
  const fgTuftGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 6));
  [[-0.17, 0.78], [0.17, 0.78], [0, 0.68], [-0.15, 0.58], [0.15, 0.58]].forEach(([tx, ty]) => {
    const bt = new THREE.Mesh(fgTuftGeo, brassMat);
    bt.scale.set(1, 1, 0.5);
    bt.position.set(tx, ty, -0.255);
    fgLeft.add(bt);
  });
  // 左右护耳翼片（Wingback Ears）+ 卷轴圆弧扶手（Rolled Arms）+ 铆钉滚边
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0.24, 0.04);
  wingShape.quadraticCurveTo(0.28, 0.24, 0.16, 0.46);
  wingShape.quadraticCurveTo(0.06, 0.56, 0, 0.54);
  wingShape.closePath();
  const wingGeo = tracker.geo(new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  wingGeo.rotateY(-Math.PI * 0.5);
  const armBaseGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.24, 0.74));
  const armRollGeo = tracker.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.78, 14));
  armRollGeo.rotateX(Math.PI * 0.5);
  const armRollCapGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.014, 14));
  armRollCapGeo.rotateX(Math.PI * 0.5);
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(wingGeo, royalVelvetMat);
    wing.position.set(side * 0.42, 0.58, -0.32);
    const aBase = new THREE.Mesh(armBaseGeo, royalVelvetMat);
    aBase.position.set(side * 0.41, 0.48, 0.02);
    const aRoll = new THREE.Mesh(armRollGeo, royalVelvetMat);
    aRoll.position.set(side * 0.43, 0.61, 0.02);
    const aCap = new THREE.Mesh(armRollCapGeo, brassMat);
    aCap.position.set(side * 0.43, 0.61, 0.412);
    fgLeft.add(wing, aBase, aRoll, aCap);
  });
  // 椅面暖米亚麻绣花腰枕
  const fgLumbarGeo = createPlumpSquareCushionGeo(THREE, tracker, 0.42, 0.28, 0.11, { segs: 12, puff: 0.28, pinch: 0.12, tuft: 0.014 });
  const fgLumbar = new THREE.Mesh(fgLumbarGeo, mutedLinenMat);
  fgLumbar.position.set(0.02, 0.60, -0.17);
  fgLumbar.rotation.set(-0.22, 0.10, 0.04);
  fgLeft.add(fgChairApron, fgChairApronGold, chairSeatBase, chairSeat, chairBack, fgLumbar);
  group.add(fgLeft);

  // 精雕手工编织藤条毛线篮（Lathe 外敞藤篮 + 编织滚沿 + 双提手 + 多色毛线团 + 交叉木棒针，告别裸圆柱！）
  const basketGroup = new THREE.Group();
  basketGroup.position.set(-8.38, 0, 3.22);
  const basketMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('tapestry', 3, 2, { normalScale: 0.42 }),
    color: 0xa67c4e,
    roughness: 0.86,
    side: THREE.DoubleSide,
  }));
  const basketProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.20, 0.0),
    new THREE.Vector2(0.24, 0.09),
    new THREE.Vector2(0.28, 0.24),
    new THREE.Vector2(0.30, 0.34),
    new THREE.Vector2(0.282, 0.345),
    new THREE.Vector2(0.20, 0.03),
    new THREE.Vector2(0.002, 0.024),
  ];
  const basket = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basketProfile, 24)), basketMat);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.292, 0.022, 10, 28)), basketMat);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.position.y = 0.34;
  [-1, 1].forEach((side) => {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.28, 0.33, -0.075),
      new THREE.Vector3(side * 0.33, 0.41, 0),
      new THREE.Vector3(side * 0.28, 0.33, 0.075),
    ]);
    basketGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 10, 0.013, 7, false)), basketMat));
  });
  const yarn1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 14, 12)), tracker.mat(new THREE.MeshStandardMaterial({ ...buildPbrChannels('tapestry', 4, 4, { normalScale: 0.32 }), color: 0x8cc2fc, roughness: 0.92 })));
  yarn1.position.set(-0.08, 0.29, 0.05);
  const yarn2 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.102, 14, 12)), mutedLinenMat);
  yarn2.position.set(0.09, 0.31, -0.05);
  const yarn3 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.088, 12, 10)), royalVelvetMat);
  yarn3.position.set(0.03, 0.26, 0.11);
  // 两根交叉织毛衣木棒针（带黄铜珠头）
  const needleGeo = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.003, 0.42, 6));
  const needleBeadGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));
  [[-0.08, 0.30, 0.05, 0.42, 0.32], [0.06, 0.31, -0.04, -0.36, -0.28]].forEach(([nx, ny, nz, rx, rz]) => {
    const nGrp = new THREE.Group();
    nGrp.position.set(nx, ny, nz);
    nGrp.rotation.set(rx, 0, rz);
    const nShaft = new THREE.Mesh(needleGeo, warmOakMat);
    const nBead = new THREE.Mesh(needleBeadGeo, brassMat);
    nBead.position.y = 0.215;
    nGrp.add(nShaft, nBead);
    basketGroup.add(nGrp);
  });
  basketGroup.add(basket, basketRim, yarn1, yarn2, yarn3);
  group.add(basketGroup);

  // 右前景：3A 雕花三足车旋圆边几（高 0.66m）+ 精雕六角黄铜玻璃烛光提灯 + 烫金古籍叠（彻底重铸裸圆柱边几！）
  const fgRight = new THREE.Group();
  fgRight.position.set(9.55, 0, 3.12);
  const sideTblH = 0.66;
  const sidePedProfile = [
    new THREE.Vector2(0.002, 0.06),
    new THREE.Vector2(0.11, 0.09),
    new THREE.Vector2(0.075, 0.18),
    new THREE.Vector2(0.095, 0.28),
    new THREE.Vector2(0.055, 0.40),
    new THREE.Vector2(0.078, 0.50),
    new THREE.Vector2(0.115, 0.61),
    new THREE.Vector2(0.002, 0.62),
  ];
  const tblStem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(sidePedProfile, 16)), darkOakMat);
  tblStem.castShadow = true;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.28;
    const ca = Math.cos(a), sa = Math.sin(a);
    const sLegCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.08, 0.16, sa * 0.08),
      new THREE.Vector3(ca * 0.21, 0.11, sa * 0.21),
      new THREE.Vector3(ca * 0.33, 0.024, sa * 0.33),
    ]);
    fgRight.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sLegCurve, 10, 0.024, 8, false)), darkOakMat));
    const sFoot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 8)), brassMat);
    sFoot.position.set(ca * 0.33, 0.025, sa * 0.33);
    fgRight.add(sFoot);
  }
  const tblTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.43, 0.048, 28)), warmOakMat);
  tblTop.position.y = sideTblH - 0.024;
  tblTop.castShadow = true;
  tblTop.receiveShadow = true;
  const tblRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.455, 0.013, 8, 32)), brassMat);
  tblRim.rotation.x = Math.PI * 0.5;
  tblRim.position.y = sideTblH - 0.008;
  // 精雕六角黄铜边框暖琉璃小提灯（底座 + 6 根铜棱 + 暖光琉璃芯 + 锥形散热顶冠 + 提环）
  const lanternGrp = new THREE.Group();
  lanternGrp.position.set(-0.14, sideTblH, -0.06);
  const lanBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.098, 0.032, 6)), brassMat);
  lanBase.position.y = 0.016;
  const lanCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.19, 6)), wallLampBulbMat);
  lanCore.position.y = 0.125;
  const lanRoof = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.092, 0.068, 6)), brassMat);
  lanRoof.position.y = 0.252;
  const lanRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.006, 6, 14)), brassMat);
  lanRing.position.y = 0.305;
  const lanPostGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.20, 6));
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const lp = new THREE.Mesh(lanPostGeo, brassMat);
    lp.position.set(Math.cos(a) * 0.078, 0.125, Math.sin(a) * 0.078);
    lanternGrp.add(lp);
  }
  lanternGrp.add(lanBase, lanCore, lanRoof, lanRing);
  // 双册烫金皮面精装书（带内凹书页与圆脊）
  const sideBookMatA = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.56 }));
  const sideBookMatB = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c242a, roughness: 0.58 }));
  [[0.14, sideTblH + 0.024, 0.08, 0.28, 0.048, 0.20, 0.38, sideBookMatA],
   [0.13, sideTblH + 0.066, 0.09, 0.24, 0.036, 0.18, 0.16, sideBookMatB]].forEach(([bx, by, bz, bw, bh, bd, ry, bmat]) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, by, bz);
    bGrp.rotation.y = ry;
    const covT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.007, bd)), bmat);
    covT.position.y = bh * 0.5 - 0.0035;
    const covB = covT.clone();
    covB.position.y = -bh * 0.5 + 0.0035;
    const pgs = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.018, bh - 0.012, bd - 0.018)), tomePageMat);
    const spn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(bh * 0.5, bh * 0.5, bd, 8, 1, false, 0, Math.PI)), bmat);
    spn.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.5);
    spn.position.x = -bw * 0.5;
    bGrp.add(covT, covB, pgs, spn);
    fgRight.add(bGrp);
  });
  fgRight.add(tblStem, tblTop, tblRim, lanternGrp);
  group.add(fgRight);

  // ==========================================================================
  // 【阶段 3：高质量化】电影级冷暖灯光组、窗帘联动体积光柱与 5 套动态粒子系统
  // ==========================================================================

  // 灯光预算精准控制：壁炉自带 1 盏 + 下方 4 盏 = 总计恰好 5 盏 PointLight！
  // Light #2: 书桌暖琥珀台灯近场柔光（同步 deskH = 0.82）
  const deskLampLight = new THREE.PointLight(0xf0bc68, 1.50, 7.2, 2.0);
  deskLampLight.position.set(-0.88, deskH + 0.80, -2.52);
  group.add(deskLampLight);

  // Light #3: 床头梦境魔导沙漏光（同步校准至 x = -5.06, y = 1.50）
  const hourglassLight = new THREE.PointLight(0xffd79a, 2.2, 11.5, 1.5);
  hourglassLight.position.set(-5.06, 1.50, -2.20);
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

  // 3.3 粒子系统 ②：伯爵红茶袅袅水汽微粒 + 冲泡香气金色微光（精确对齐新书桌高度双茶杯口）
  const steamGroup = new THREE.Group();
  steamGroup.position.set(-3.06, deskH + 0.18, -2.76);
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
  petalInst.position.set(-1.44, deskH + 0.08, -2.74);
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

  // 从床头梦境沙漏导向「虚拟决斗场」入梦传送阵的发光星光导引弧（同步新床头柜 x=-5.06 与案头沙漏高度）
  const guideCurvePts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const gx = -5.06 + (-2.2 - -5.06) * t;
    const gz = -2.70 + (-1.6 - -2.70) * t + Math.sin(t * Math.PI) * 0.45;
    const gy = 0.97 * (1 - t) + 0.35 * t + Math.sin(t * Math.PI) * 0.95;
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
    '拆开风铃草火漆信笺 · 爱丽丝：「姐姐大人，公爵府北侧的风铃草开了，我把最安静的一朵压干夹进信里。阿斯拉的雪夜一定很冷，睡前要记得盖好蓝格子针织毯哦。」',
    '翻至第二页 · 爱丽丝：「最近我每天都在花园悄悄练习魔力感应，连贝蒂姐姐都夸我进步了！等两年后我满十二岁入学，就能住进姐姐隔壁的寝室啦。」',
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
          notify('拉开厚重的皇家蓝绒布窗帘——清冷冬夜雪光倾泻入室，窗外纷扬白雪与远方阿斯拉钟塔尽收眼底。', 4200);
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
    const curLiftY = (letterPivot.position.y - (deskH + 0.064)) / 0.22;
    const nextLift = curLiftY + (letterLiftTarget - curLiftY) * (1 - Math.exp(-cDt * 4.5));
    letterPivot.position.y = deskH + 0.064 + nextLift * 0.22 + (nextLift > 0.05 ? Math.sin(elapsed * 2.4) * 0.025 * nextLift : 0);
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

    // 5.5 书架第三层拉丝黄铜×深烤蓝钢迷你浑天仪缓速天体运转
    miniArmEcliptic.rotation.y = Math.PI * 0.36 + elapsed * 0.20;
    miniArmEquatorial.rotation.x = -0.52 - elapsed * 0.30;
    armCore.rotation.y = elapsed * 0.55;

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
