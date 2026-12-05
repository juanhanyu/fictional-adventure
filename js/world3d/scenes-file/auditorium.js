(function(global){
'use strict';
/**
 * auditorium.js
 * 圣阿斯拉魔法大学 · 皇家星穹大礼堂（Saint Asra Royal Astral Auditorium）
 * 《转生千金～到了异世界就要悠闲地生活》Ultra-Detailed HD-2D 3D 场景模块
 *
 * 致敬原著第二卷名场面：《开学典礼》、《希里昂交换生欢迎式》与《第五章 · 七座山》特别讲座。
 * 遵循只增不减 5 阶段打磨工艺：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查。
 */

const SCENE_META = {
  id: 'auditorium',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.8, maxZ: 3.0 },
  camera: { height: 5.5, dist: 16.0, fov: 37, lookY: 2.8, minX: -14, maxX: 14 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['《七座山》苍穹星图全息投影', '仪典穹顶大吊灯齐明'],
};

/* ============================================================================
 * 安全工具：贴图克隆与程序化 CanvasTexture 生成器
 * ============================================================================ */

function cloneTrackedTexture(tracker, origTex, rx = 1, ry = 1, repeat = true) {
  if (!origTex) return null;
  const t = origTex.clone();
  if (repeat) {
    t.wrapS = origTex.wrapS;
    t.wrapT = origTex.wrapT;
    t.repeat.set(rx, ry);
  }
  t.needsUpdate = true;
  return tracker.tex(t);
}

function createSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext ? c.getContext('2d') : null;
  if (!ctx) return null;
  return { canvas: c, ctx };
}

function finalizeCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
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
 * 定制 CanvasTexture #1：《七座山》苍穹星夜史诗油画巨幅壁画（1024 x 768）
 * 彻底摒弃几何纸三角剪纸山：采用多谐波自然分形山脊、四层错落冰晶雪岭、明暗岩壁皴法、
 * 翻涌银蓝云海薄雾、丝绸极光星云、黄金黄道铭文环轨与亚麻油画布肌理精绘。
 */
function buildSevenMountainsMuralTexture(THREE, tracker) {
  const pack = createSafeCanvas(1024, 768);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 1024;
  const H = 768;

  // 确定性伪随机数（确保跨平台完全一致的油画笔触与星海布局）
  let seed = 70719;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. 深邃皇家午夜星穹油画天幕基底
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#050b1f');
  bg.addColorStop(0.24, '#0a183c');
  bg.addColorStop(0.52, '#132a60');
  bg.addColorStop(0.76, '#1e3e7a');
  bg.addColorStop(0.92, '#152954');
  bg.addColorStop(1.0, '#09132c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. 斜贯星穹的深邃银河星云与冰青/淡紫/香槟金极光幕帷
  ctx.save();
  ctx.translate(W * 0.5, H * 0.36);
  ctx.rotate(-0.22);
  const milky = ctx.createLinearGradient(-560, -140, 560, 140);
  milky.addColorStop(0.0, 'rgba(30, 58, 138, 0.0)');
  milky.addColorStop(0.24, 'rgba(56, 189, 248, 0.14)');
  milky.addColorStop(0.5, 'rgba(147, 197, 253, 0.24)');
  milky.addColorStop(0.74, 'rgba(167, 139, 250, 0.14)');
  milky.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = milky;
  ctx.fillRect(-580, -145, 1160, 290);
  ctx.restore();

  // 三道丝绸波浪极光帷幕
  const auroraBands = [
    { y0: 210, y1: 118, y2: 245, c0: 'rgba(125, 211, 252, 0.26)', c1: 'rgba(56, 189, 248, 0.0)', h: 120 },
    { y0: 270, y1: 170, y2: 262, c0: 'rgba(196, 181, 253, 0.16)', c1: 'rgba(99, 102, 241, 0.0)', h: 105 },
    { y0: 315, y1: 220, y2: 300, c0: 'rgba(253, 230, 138, 0.14)', c1: 'rgba(245, 158, 11, 0.0)', h: 92 },
  ];
  auroraBands.forEach((ab) => {
    const ag = ctx.createLinearGradient(0, ab.y1 - 30, 0, ab.y0 + ab.h);
    ag.addColorStop(0, ab.c1);
    ag.addColorStop(0.42, ab.c0);
    ag.addColorStop(1, ab.c1);
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.moveTo(26, ab.y0);
    ctx.bezierCurveTo(W * 0.28, ab.y1 - 48, W * 0.66, ab.y2 + 44, W - 26, ab.y1 + 22);
    ctx.lineTo(W - 26, ab.y1 + 22 + ab.h);
    ctx.bezierCurveTo(W * 0.66, ab.y2 + 44 + ab.h, W * 0.28, ab.y1 - 48 + ab.h, 26, ab.y0 + ab.h);
    ctx.closePath();
    ctx.fill();
  });

  // 圣巅背后柔光苍穹星晕
  const zenithHalo = ctx.createRadialGradient(W * 0.5, H * 0.38, 18, W * 0.5, H * 0.38, 430);
  zenithHalo.addColorStop(0.0, 'rgba(224, 242, 254, 0.28)');
  zenithHalo.addColorStop(0.28, 'rgba(96, 165, 250, 0.20)');
  zenithHalo.addColorStop(0.65, 'rgba(30, 64, 175, 0.08)');
  zenithHalo.addColorStop(1.0, 'rgba(5, 11, 31, 0)');
  ctx.fillStyle = zenithHalo;
  ctx.fillRect(0, 0, W, H);

  // 3. 黄金天球星轨、双倾斜黄道刻度环与古十二宫符号
  const cx = W * 0.5;
  const cy = H * 0.41;

  // 同心天球赤经圈
  [126, 214, 304, 386].forEach((r, idx) => {
    ctx.strokeStyle = idx === 2 ? 'rgba(246, 212, 126, 0.34)' : 'rgba(229, 193, 107, 0.20)';
    ctx.lineWidth = idx === 2 ? 2.0 : 1.2;
    ctx.setLineDash(idx % 2 === 1 ? [8, 8] : []);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // 72 等分黄道刻度齿
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = major ? 290 : 298;
    const r1 = 308;
    ctx.strokeStyle = major ? 'rgba(253, 230, 138, 0.55)' : 'rgba(186, 230, 253, 0.24)';
    ctx.lineWidth = major ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // 12 宫黄道罗马刻字沿天球外环排布
  const zodiacRomans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(253, 230, 138, 0.62)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    const zx = cx + Math.cos(a) * 324;
    const zy = cy + Math.sin(a) * 324;
    if (zy < 485) {
      ctx.fillText(zodiacRomans[i], zx, zy);
    }
  }

  // 双倾斜黄道椭圆星轨
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.22);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.44)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 396, 136, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.18)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.ellipse(0, 0, 408, 146, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(0.44);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 352, 114, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 4. 520 颗多色温、分明暗层次的璀璨星海
  for (let i = 0; i < 520; i++) {
    const sx = 38 + rnd() * (W - 76);
    const sy = 50 + rnd() * (H * 0.64);
    const sr = Math.pow(rnd(), 2.2) * 2.5 + 0.55;
    const alpha = 0.25 + rnd() * 0.72;
    const pick = rnd();
    ctx.fillStyle = pick > 0.76
      ? `rgba(254, 243, 199, ${alpha.toFixed(2)})`
      : pick > 0.42
        ? `rgba(219, 234, 254, ${alpha.toFixed(2)})`
        : `rgba(186, 230, 253, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    if (sr > 2.15) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.55).toFixed(2)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx - sr * 2.8, sy); ctx.lineTo(sx + sr * 2.8, sy);
      ctx.moveTo(sx, sy - sr * 2.8); ctx.lineTo(sx, sy + sr * 2.8);
      ctx.stroke();
    }
  }

  // 辅助工具：绘制自然起伏分形连绵远山脉（彻底杜绝折线剪纸感）
  const baseY = H - 46;
  function drawCloudBank(yCenter, bandH, count, colInner, colOuter) {
    for (let i = 0; i < count; i++) {
      const mx = 24 + (i / Math.max(1, count - 1)) * (W - 48) + (rnd() - 0.5) * 48;
      const my = yCenter + (rnd() - 0.5) * bandH * 0.52;
      const rx = 68 + rnd() * 115;
      const ry = 22 + rnd() * 38;
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(1.0, ry / rx);
      const cg = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      cg.addColorStop(0.0, colInner);
      cg.addColorStop(0.55, colOuter);
      cg.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function ridgeNoise(x, ph) {
    return (
      Math.sin(x * 0.013 + ph) * 28 +
      Math.sin(x * 0.029 - ph * 1.4) * 16 +
      Math.cos(x * 0.067 + ph * 0.8) * 9 +
      Math.sin(x * 0.145 + ph * 2.1) * 4.2 +
      Math.cos(x * 0.27 - ph) * 2.0
    );
  }

  // 5. 极远朦胧群岭（第 1 层景深）
  const farGrad = ctx.createLinearGradient(0, 340, 0, baseY);
  farGrad.addColorStop(0.0, 'rgba(96, 140, 212, 0.52)');
  farGrad.addColorStop(0.45, 'rgba(30, 58, 128, 0.72)');
  farGrad.addColorStop(1.0, 'rgba(11, 23, 56, 0.92)');
  ctx.fillStyle = farGrad;
  ctx.beginPath();
  ctx.moveTo(28, baseY);
  for (let x = 28; x <= W - 28; x += 6) {
    const t = (x - 28) / (W - 56);
    const arch = Math.sin(t * Math.PI);
    const y = 516 - arch * 124 - Math.abs(ridgeNoise(x, 1.3)) * 0.72;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W - 28, baseY);
  ctx.closePath();
  ctx.fill();

  // 远山薄雾云带
  drawCloudBank(522, 68, 22, 'rgba(186, 230, 253, 0.20)', 'rgba(96, 165, 250, 0.07)');

  // 6. 中远冰川次岭（第 2 层景深）
  const midGrad = ctx.createLinearGradient(0, 360, 0, baseY);
  midGrad.addColorStop(0.0, '#7cb3e8');
  midGrad.addColorStop(0.32, '#2d559c');
  midGrad.addColorStop(0.74, '#142a5c');
  midGrad.addColorStop(1.0, '#0a1636');
  ctx.fillStyle = midGrad;
  ctx.beginPath();
  ctx.moveTo(28, baseY);
  for (let x = 28; x <= W - 28; x += 5) {
    const t = (x - 28) / (W - 56);
    const env = 0.45 + 0.55 * Math.sin(t * Math.PI);
    const y = 548 - env * 94 + ridgeNoise(x, 4.7) * 0.65;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W - 28, baseY);
  ctx.closePath();
  ctx.fill();

  drawCloudBank(566, 74, 24, 'rgba(219, 234, 254, 0.22)', 'rgba(125, 211, 252, 0.08)');

  // 7. 史诗油画主体：《七座山》七大冰晶圣峰（自然不规则锯齿山脊 + 蜿蜒主脊线 + 向月雪面与背光靛岩皴法）
  const peaks = [
    { x: 132, y: 454, spanL: 138, spanR: 152, starY: 348, col: '#fbbf24', ph: 0.7,  spurs: [-0.52, 0.46] }, // I  剑神
    { x: 254, y: 404, spanL: 154, spanR: 164, starY: 298, col: '#93c5fd', ph: 1.9,  spurs: [-0.44, 0.50] }, // II 万神
    { x: 380, y: 356, spanL: 168, spanR: 174, starY: 248, col: '#6ee7b7', ph: 3.1,  spurs: [-0.48, 0.42] }, // III 药神
    { x: 512, y: 274, spanL: 218, spanR: 222, starY: 174, col: '#fde68a', ph: 4.5,  spurs: [-0.46, 0.48] }, // IV 主峰·法神天巅
    { x: 644, y: 358, spanL: 174, spanR: 168, starY: 250, col: '#7dd3fc', ph: 5.8,  spurs: [-0.42, 0.48] }, // V  风神
    { x: 770, y: 406, spanL: 164, spanR: 154, starY: 300, col: '#f8fafc', ph: 7.2,  spurs: [-0.50, 0.44] }, // VI 圣女
    { x: 892, y: 452, spanL: 152, spanR: 138, starY: 346, col: '#c084fc', ph: 8.6,  spurs: [-0.46, 0.52] }, // VII 魔神
  ];

  // 从外向内绘制（使中央主峰与近前峰峦自然叠压后侧肩坡，立体纵深极强）
  const drawOrder = [0, 6, 1, 5, 2, 4, 3];

  function paintEpicSnowPeak(pk, isMainPeak) {
    const height = baseY - pk.y;
    const steps = 26;

    // 构造自然锯齿起伏的左坡、右坡与中央蛇形主分水脊
    const leftEdge = [];
    const rightEdge = [];
    const spine = [];

    for (let s = 0; s <= steps; s++) {
      const t = s / steps; // 0 = 峰顶, 1 = 山脚
      const smoothShoulder = Math.pow(t, 0.88) + 0.16 * Math.pow(t, 2.2);
      const yBase = pk.y + t * height;

      // 山肩隆起（形成双肩副峰与冰斗凹陷，彻底告别笔直三角形！）
      const lShoulder = Math.exp(-Math.pow((t - 0.42) / 0.18, 2)) * height * 0.085;
      const rShoulder = Math.exp(-Math.pow((t - 0.50) / 0.20, 2)) * height * 0.075;

      const lJagged = (Math.sin(t * 17.5 + pk.ph) * 8.5 + Math.cos(t * 31.0 - pk.ph) * 4.2) * Math.sin(t * Math.PI);
      const rJagged = (Math.sin(t * 15.8 - pk.ph * 1.3) * 8.2 + Math.cos(t * 29.0 + pk.ph) * 4.0) * Math.sin(t * Math.PI);
      const spineBend = (Math.sin(t * 8.4 + pk.ph) * 18.0 + Math.cos(t * 16.5 - pk.ph) * 7.5) * Math.sin(t * Math.PI * 0.92);

      const lx = Math.max(28, pk.x - pk.spanL * smoothShoulder * 0.86 + lJagged * 0.6);
      const ly = Math.min(baseY, yBase - lShoulder + lJagged * 0.45);
      const rx = Math.min(W - 28, pk.x + pk.spanR * smoothShoulder * 0.86 + rJagged * 0.6);
      const ry = Math.min(baseY, yBase - rShoulder + rJagged * 0.45);
      const sx = pk.x + spineBend * (isMainPeak ? 1.15 : 0.9) + t * 14;
      const sy = Math.min(baseY, yBase + Math.sin(t * 12 + pk.ph) * 3.5);

      leftEdge.push([lx, ly]);
      rightEdge.push([rx, ry]);
      spine.push([sx, sy]);
    }

    // A. 左坡（向月/向星受光冰晶雪面）
    const gradL = ctx.createLinearGradient(pk.x - pk.spanL * 0.45, pk.y, pk.x + 18, baseY);
    gradL.addColorStop(0.0, '#ffffff');
    gradL.addColorStop(0.18, '#e6f5ff');
    gradL.addColorStop(0.46, '#93c5fd');
    gradL.addColorStop(0.78, '#2b55a3');
    gradL.addColorStop(1.0, '#10214a');
    ctx.fillStyle = gradL;
    ctx.beginPath();
    ctx.moveTo(spine[0][0], spine[0][1]);
    for (let i = 1; i <= steps; i++) ctx.lineTo(leftEdge[i][0], leftEdge[i][1]);
    ctx.lineTo(spine[steps][0], baseY);
    for (let i = steps; i >= 0; i--) ctx.lineTo(spine[i][0], spine[i][1]);
    ctx.closePath();
    ctx.fill();

    // B. 右坡（背光深靛蓝冰岩壁面）
    const gradR = ctx.createLinearGradient(pk.x, pk.y, pk.x + pk.spanR * 0.85, baseY);
    gradR.addColorStop(0.0, '#9dbfe8');
    gradR.addColorStop(0.20, '#365fa6');
    gradR.addColorStop(0.54, '#182f66');
    gradR.addColorStop(0.84, '#0c1a3d');
    gradR.addColorStop(1.0, '#071028');
    ctx.fillStyle = gradR;
    ctx.beginPath();
    ctx.moveTo(spine[0][0], spine[0][1]);
    for (let i = 1; i <= steps; i++) ctx.lineTo(rightEdge[i][0], rightEdge[i][1]);
    ctx.lineTo(spine[steps][0], baseY);
    for (let i = steps; i >= 0; i--) ctx.lineTo(spine[i][0], spine[i][1]);
    ctx.closePath();
    ctx.fill();

    // C. 左坡冰川积雪斜纹与明暗岩脊棱面皴法（模拟油画厚涂刀痕）
    for (let k = 2; k < steps - 3; k += 2) {
      const [sx, sy] = spine[k];
      const [lx, ly] = leftEdge[Math.min(steps, k + 3)];
      const [rx, ry] = rightEdge[Math.min(steps, k + 3)];
      const snowFade = Math.max(0, 1.0 - k / (steps * 0.82));

      // 左侧雪坡暗蓝裂隙与反光雪舌
      ctx.fillStyle = `rgba(22, 52, 118, ${(0.22 + (1 - snowFade) * 0.16).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (lx - sx) * 0.56, sy + (ly - sy) * 0.42);
      ctx.lineTo(sx + (lx - sx) * 0.72, sy + (ly - sy) * 0.68);
      ctx.lineTo(spine[Math.min(steps, k + 2)][0], spine[Math.min(steps, k + 2)][1]);
      ctx.closePath();
      ctx.fill();

      // 右侧暗壁冷银月光折面与积雪条带
      if (snowFade > 0.12) {
        ctx.fillStyle = `rgba(186, 230, 253, ${(snowFade * 0.34).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(sx + 1, sy);
        ctx.lineTo(sx + (rx - sx) * 0.34, sy + (ry - sy) * 0.36);
        ctx.lineTo(sx + (rx - sx) * 0.22, sy + (ry - sy) * 0.52);
        ctx.lineTo(spine[Math.min(steps, k + 1)][0] + 1, spine[Math.min(steps, k + 1)][1]);
        ctx.closePath();
        ctx.fill();
      }
    }

    // D. 支岭次级雪脊（spurs）
    pk.spurs.forEach((spDir) => {
      const k0 = 6;
      const [sx0, sy0] = spine[k0];
      const edgeArr = spDir < 0 ? leftEdge : rightEdge;
      const [ex, ey] = edgeArr[18];
      ctx.strokeStyle = spDir < 0 ? 'rgba(240, 249, 255, 0.62)' : 'rgba(125, 180, 238, 0.36)';
      ctx.lineWidth = isMainPeak ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.moveTo(sx0, sy0);
      ctx.quadraticCurveTo(
        sx0 + (ex - sx0) * 0.52,
        sy0 + (ey - sy0) * 0.36,
        sx0 + (ex - sx0) * 0.86,
        sy0 + (ey - sy0) * 0.78
      );
      ctx.stroke();
    });

    // E. 主峰雪脊冰白月光轮廓高光
    ctx.strokeStyle = isMainPeak ? 'rgba(255, 253, 242, 0.92)' : 'rgba(224, 242, 254, 0.78)';
    ctx.lineWidth = isMainPeak ? 2.6 : 1.9;
    ctx.beginPath();
    ctx.moveTo(leftEdge[10][0], leftEdge[10][1]);
    for (let i = 9; i >= 0; i--) ctx.lineTo(leftEdge[i][0], leftEdge[i][1]);
    for (let i = 1; i <= 12; i++) ctx.lineTo(spine[i][0], spine[i][1]);
    ctx.stroke();
  }

  drawOrder.forEach((idx) => {
    paintEpicSnowPeak(peaks[idx], idx === 3);
  });

  // 8. 山谷与山脚三层翻涌银蓝云海薄雾（营造万仞孤峰冲破云海的史诗层次）
  drawCloudBank(608, 64, 28, 'rgba(224, 242, 254, 0.30)', 'rgba(147, 197, 253, 0.10)');
  drawCloudBank(658, 56, 32, 'rgba(240, 249, 255, 0.36)', 'rgba(96, 165, 250, 0.14)');
  drawCloudBank(702, 46, 26, 'rgba(30, 58, 138, 0.52)', 'rgba(11, 23, 56, 0.24)');

  // 底部柔雾暗收（托起前景拉丁古铭文）
  const footFade = ctx.createLinearGradient(0, H - 140, 0, H - 36);
  footFade.addColorStop(0.0, 'rgba(9, 19, 44, 0.0)');
  footFade.addColorStop(0.65, 'rgba(9, 19, 44, 0.62)');
  footFade.addColorStop(1.0, 'rgba(7, 14, 36, 0.92)');
  ctx.fillStyle = footFade;
  ctx.fillRect(28, H - 140, W - 56, 106);

  // 9. 七峰流金弧形星座星链 + 峰顶七大列强星冠与垂光丝
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  peaks.forEach((pk, idx) => {
    if (idx === 0) {
      ctx.moveTo(pk.x, pk.starY);
    } else {
      const prev = peaks[idx - 1];
      const midX = (prev.x + pk.x) * 0.5;
      const midY = (prev.starY + pk.starY) * 0.5 - 12;
      ctx.quadraticCurveTo(midX, midY, pk.x, pk.starY);
    }
  });
  ctx.stroke();

  peaks.forEach((pk, idx) => {
    const isMain = idx === 3;
    // 星辰垂照峰巅的柔光光丝
    const rayG = ctx.createLinearGradient(pk.x, pk.starY, pk.x, pk.y + 8);
    rayG.addColorStop(0.0, 'rgba(254, 249, 195, 0.65)');
    rayG.addColorStop(0.55, 'rgba(186, 230, 253, 0.25)');
    rayG.addColorStop(1.0, 'rgba(186, 230, 253, 0.0)');
    ctx.strokeStyle = rayG;
    ctx.lineWidth = isMain ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(pk.x, pk.starY + 8);
    ctx.lineTo(pk.x, pk.y + 6);
    ctx.stroke();

    // 星辰外辉晕
    const glowR = isMain ? 50 : 30;
    const sg = ctx.createRadialGradient(pk.x, pk.starY, 2, pk.x, pk.starY, glowR);
    sg.addColorStop(0.0, '#ffffff');
    sg.addColorStop(0.28, pk.col);
    sg.addColorStop(0.62, 'rgba(147, 197, 253, 0.22)');
    sg.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(pk.x, pk.starY, glowR, 0, Math.PI * 2);
    ctx.fill();

    // 精致八芒/四芒星针
    const arm = isMain ? 30 : 18;
    ctx.fillStyle = '#fffdf2';
    ctx.beginPath();
    ctx.moveTo(pk.x, pk.starY - arm);
    ctx.lineTo(pk.x + 3.2, pk.starY - 3.2);
    ctx.lineTo(pk.x + arm, pk.starY);
    ctx.lineTo(pk.x + 3.2, pk.starY + 3.2);
    ctx.lineTo(pk.x, pk.starY + arm);
    ctx.lineTo(pk.x - 3.2, pk.starY + 3.2);
    ctx.lineTo(pk.x - arm, pk.starY);
    ctx.lineTo(pk.x - 3.2, pk.starY - 3.2);
    ctx.closePath();
    ctx.fill();

    if (isMain) {
      // 主峰星冠外圈精致香槟金细环
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pk.x, pk.starY, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // 10. 细腻油画布十字亚麻织纹 + 古典四角暗角（博物馆油画厚重质感）
  ctx.strokeStyle = 'rgba(255, 248, 228, 0.032)';
  ctx.lineWidth = 1;
  for (let x = 28; x < W - 28; x += 8) {
    ctx.beginPath(); ctx.moveTo(x, 28); ctx.lineTo(x, H - 28); ctx.stroke();
  }
  for (let y = 28; y < H - 28; y += 8) {
    ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(W - 28, y); ctx.stroke();
  }

  const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, W * 0.28, W * 0.5, H * 0.5, W * 0.62);
  vig.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1.0, 'rgba(3, 8, 24, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // 11. 巴洛克金箔内框、四角卷草角花与拉丁古铭文
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.76)';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(32, 32, W - 64, H - 64);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  // 四角鎏金卷草角花
  const cornerPts = [[44, 44, 1, 1], [W - 44, 44, -1, 1], [44, H - 44, 1, -1], [W - 44, H - 44, -1, -1]];
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 2.4;
  cornerPts.forEach(([x0, y0, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0 + sy * 34);
    ctx.quadraticCurveTo(x0, y0, x0 + sx * 34, y0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0 + sx * 12, y0 + sy * 12, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 顶部与底部古铭文
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 25px Georgia, "Times New Roman", serif';
  ctx.fillText('✦  SEPTEM MONTES · ASTRA ET FATA  ✦', W * 0.5, 64);
  ctx.font = 'bold 19px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('ACADEMIA MAGICA SANCTI ASRA · ANNO IMPERII', W * 0.5, H - 34);

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/**
 * 定制 CanvasTexture #1B：剧场阶梯观众席黄铜罗马排号铭牌（128 x 128）
 */
function buildSeatRowPlateTexture(THREE, tracker, romanLabel) {
  const pack = createSafeCanvas(128, 128);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const bg = ctx.createLinearGradient(0, 0, 128, 128);
  bg.addColorStop(0.0, '#f7df94');
  bg.addColorStop(0.5, '#d2a246');
  bg.addColorStop(1.0, '#8d6420');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#182442';
  ctx.fillRect(10, 10, 108, 108);
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 100, 100);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(21, 21, 86, 86);

  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 52px Georgia, "Times New Roman", serif';
  ctx.fillText(romanLabel, 64, 62);
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = '#e5c16b';
  ctx.fillText('ORDO', 64, 98);

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/**
 * 定制 CanvasTexture #2：历届首席荣誉名录烫金铭牌与翻开的鎏金名册（512 x 512）
 */
function buildHonorRollTexture(THREE, tracker) {
  const pack = createSafeCanvas(512, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 512;
  const H = 512;

  // 羊皮纸双页摊开基底
  const pg = ctx.createLinearGradient(0, 0, W, 0);
  pg.addColorStop(0.0, '#e8dcc0');
  pg.addColorStop(0.44, '#f8f0dc');
  pg.addColorStop(0.5, '#b89f74');
  pg.addColorStop(0.56, '#f8f0dc');
  pg.addColorStop(1.0, '#e5d6b8');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, W, H);

  // 烫金书页内框（左页与右页）
  ctx.strokeStyle = '#b48a3e';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 22, 222, H - 44);
  ctx.strokeRect(272, 22, 222, H - 44);
  ctx.strokeStyle = 'rgba(180, 138, 62, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(26, 30, 206, H - 60);
  ctx.strokeRect(280, 30, 206, H - 60);

  // 左页：圣阿斯拉冰晶校徽与荣誉标题
  const lcx = 129;
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(lcx, 108, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
    ctx.beginPath();
    ctx.moveTo(lcx, 108);
    ctx.lineTo(lcx + Math.cos(a) * 32, 108 + Math.sin(a) * 32);
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.fillStyle = '#7c2d12';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('LIBER HONORIS', lcx, 182);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px "Microsoft YaHei", serif';
  ctx.fillText('圣阿斯拉历届首席录', lcx, 212);

  // 装饰横纹与先辈名讳条目（左页）
  ctx.fillStyle = '#92400e';
  ctx.fillRect(54, 230, 150, 2);
  const leftEntries = [
    '· 法神 艾尔莎 · 首席致辞',
    '· 冰霜之冠 维斯特利亚',
    '· 星海学者 格雷 · 史录',
    '· 苍蓝魔导 贝尔蒙先贤',
    '· 银雪圣咏 诺尔兰公',
  ];
  ctx.textAlign = 'left';
  ctx.font = '14px "Microsoft YaHei", serif';
  ctx.fillStyle = '#334155';
  leftEntries.forEach((line, idx) => {
    ctx.fillText(line, 40, 266 + idx * 36);
    ctx.fillStyle = 'rgba(180, 138, 62, 0.35)';
    ctx.fillRect(40, 276 + idx * 36, 178, 1);
    ctx.fillStyle = '#334155';
  });

  // 右页：皇家火漆印章与金字铭文
  const rcx = 383;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('VESTERIA · ASRA', rcx, 66);
  ctx.fillStyle = '#78350f';
  ctx.font = '14px "Microsoft YaHei", serif';
  const rightEntries = [
    '「观星者知晓苍穹之高」',
    '「登峰者不畏寒霜之凛」',
    '— 第一百零四届 首席',
    '— 第一百一十八届 冰系特优',
    '— 维斯特利亚家族 荣誉录',
    '— 圣阿斯拉评议会 鉴印',
  ];
  rightEntries.forEach((line, idx) => {
    ctx.fillText(line, rcx, 114 + idx * 38);
  });

  // 绯红皇家火漆章
  const sealG = ctx.createRadialGradient(rcx - 6, 396, 4, rcx, 402, 34);
  sealG.addColorStop(0, '#ef4444');
  sealG.addColorStop(0.65, '#991b1b');
  sealG.addColorStop(1, '#450a0a');
  ctx.fillStyle = sealG;
  ctx.beginPath();
  ctx.arc(rcx, 402, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(rcx, 402, 24, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/**
 * 定制 CanvasTexture #3：皇家蓝金丝绒垂幕帷幔纹理（512 x 512）
 */
function buildRoyalVelvetCurtainTexture(THREE, tracker) {
  const pack = createSafeCanvas(512, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 512;
  const H = 512;

  // 垂直丝绒褶皱明暗条带
  const folds = 8;
  const fw = W / folds;
  for (let i = 0; i < folds; i++) {
    const x0 = i * fw;
    const fg = ctx.createLinearGradient(x0, 0, x0 + fw, 0);
    fg.addColorStop(0.0, '#0c1c46');
    fg.addColorStop(0.28, '#17367d');
    fg.addColorStop(0.52, '#2452b3');
    fg.addColorStop(0.76, '#142d6a');
    fg.addColorStop(1.0, '#091536');
    ctx.fillStyle = fg;
    ctx.fillRect(x0, 0, fw + 1, H);
  }

  // 精致香槟金菱形星芒织锦暗纹
  ctx.strokeStyle = 'rgba(240, 201, 117, 0.24)';
  ctx.lineWidth = 1.8;
  for (let y = 44; y < H - 108; y += 56) {
    for (let x = 32; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y - 16);
      ctx.lineTo(x + 12, y);
      ctx.lineTo(x, y + 16);
      ctx.lineTo(x - 12, y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // 顶部鎏金挂幔边饰
  const topTrim = ctx.createLinearGradient(0, 0, 0, 34);
  topTrim.addColorStop(0, '#f5d07a');
  topTrim.addColorStop(0.5, '#b88934');
  topTrim.addColorStop(1, '#7c5818');
  ctx.fillStyle = topTrim;
  ctx.fillRect(0, 0, W, 28);

  // 底部皇家金丝刺绣宽边与流苏
  ctx.fillStyle = '#c89b3c';
  ctx.fillRect(0, H - 94, W, 14);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, H - 80, W, 44);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  for (let x = 16; x < W; x += 32) {
    ctx.beginPath();
    ctx.arc(x, H - 58, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#e5c16b';
  ctx.fillRect(0, H - 36, W, 10);
  // 流苏竖须
  for (let x = 4; x < W; x += 8) {
    ctx.fillStyle = (x % 16 === 0) ? '#fde68a' : '#b48a3e';
    ctx.fillRect(x, H - 26, 4, 26);
  }

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: true, rx: 1, ry: 1 });
}

/**
 * 定制 CanvasTexture #4：圣阿斯拉皇家纹章高柱挂旗（256 x 512）
 */
function buildAcademyBannerTexture(THREE, tracker) {
  const pack = createSafeCanvas(256, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 256;
  const H = 512;

  ctx.clearRect(0, 0, W, H);
  // 燕尾旗轮廓路径
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.lineTo(W - 12, 8);
  ctx.lineTo(W - 12, H - 82);
  ctx.lineTo(W * 0.5, H - 14);
  ctx.lineTo(12, H - 82);
  ctx.closePath();
  ctx.clip();

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#10275e');
  bg.addColorStop(0.5, '#1d4ed8');
  bg.addColorStop(1.0, '#0c1f4a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 中央香槟金盾徽与六芒星冰晶
  const cx = W * 0.5;
  const cy = 215;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 78);
  ctx.lineTo(cx + 62, cy - 52);
  ctx.lineTo(cx + 52, cy + 36);
  ctx.lineTo(cx, cy + 84);
  ctx.lineTo(cx - 52, cy + 36);
  ctx.lineTo(cx - 62, cy - 52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 6;
  ctx.stroke();

  // 六芒星雪晶
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();

  // 上下装饰金纹
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, W - 48, H - 110);
  ctx.restore();

  // 燕尾金边勾勒
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.lineTo(W - 12, 8);
  ctx.lineTo(W - 12, H - 82);
  ctx.lineTo(W * 0.5, H - 14);
  ctx.lineTo(12, H - 82);
  ctx.closePath();
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/* ============================================================================
 * 场景主体构建入口
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // ==========================================================================
  // 【阶段 1：精制】宏伟仪典礼堂空间骨架、三层景深、千座座椅与出口架构
  // ==========================================================================

  // 1.1 共享基础 PBR 材质（胡桃木、雪瓷大理石、灰青哥特石、香槟鎏金、黑曜铁；安全挂载 PBR 法线与粗糙度）
  const hasDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  function safePbrTex(getter) {
    if (!hasDom) return null;
    try { return getter() || null; } catch (_) { return null; }
  }
  const ashlarNormal = safePbrTex(() => worldTex?.normals?.ashlar);
  const ashlarRough = safePbrTex(() => worldTex?.roughness?.ashlar);
  const marbleNormal = safePbrTex(() => worldTex?.normals?.marble);
  const marbleRough = safePbrTex(() => worldTex?.roughness?.marble);
  const walnutNormal = safePbrTex(() => worldTex?.normals?.walnut);
  const walnutRough = safePbrTex(() => worldTex?.roughness?.walnut);
  const tapestryNormal = safePbrTex(() => worldTex?.normals?.tapestry);
  const tapestryRough = safePbrTex(() => worldTex?.roughness?.tapestry);
  const ironNormal = safePbrTex(() => worldTex?.normals?.iron);
  const ironRough = safePbrTex(() => worldTex?.roughness?.iron);

  const woodFloorTex = cloneTrackedTexture(tracker, worldTex.woodPlanks('dark').map, 14, 7, true);
  const darkStoneTex = cloneTrackedTexture(tracker, worldTex.stoneWall('dark'), 10, 4, true);
  const porcelainStoneTex = cloneTrackedTexture(tracker, worldTex.stoneWall('porcelain'), 5, 3, true);
  const carpetMainTex = cloneTrackedTexture(tracker, worldTex.royalCarpet('#7f1d28', '#e8c776'), 10, 1.5, true);
  const carpetAisleTex = cloneTrackedTexture(tracker, worldTex.royalCarpet('#7f1d28', '#e8c776'), 1.6, 3.2, true);
  const marbleMapTex = texLib?.marble?.map ? cloneTrackedTexture(tracker, texLib.marble.map, 4, 4, true) : null;

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: woodFloorTex,
    ...(walnutNormal ? { normalMap: walnutNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    ...(walnutRough ? { roughnessMap: walnutRough } : {}),
    color: 0x9c7b62,
    roughness: 0.34,
    metalness: 0.14,
  }));
  const darkWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkStoneTex,
    ...(ashlarNormal ? { normalMap: ashlarNormal, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
    color: 0x3b4863,
    roughness: 0.78,
    metalness: 0.08,
  }));
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: porcelainStoneTex,
    ...(ashlarNormal ? { normalMap: ashlarNormal, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
    ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
    color: 0xdce6f5,
    roughness: 0.46,
    metalness: 0.08,
  }));
  const marbleStageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: marbleMapTex || porcelainStoneTex,
    ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(marbleRough ? { roughnessMap: marbleRough } : {}),
    color: 0xeef4fc,
    roughness: 0.24,
    metalness: 0.12,
  }));
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3c2519,
    ...(walnutNormal ? { normalMap: walnutNormal, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    ...(walnutRough ? { roughnessMap: walnutRough } : {}),
    roughness: 0.56,
    metalness: 0.1,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2bc62,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
    roughness: 0.26,
    metalness: 0.88,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x946b34,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: 0.38,
    metalness: 0.78,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2636,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: 0.44,
    metalness: 0.82,
  }));
  const royalEnamelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x153a91,
    ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.2, 0.2) } : {}),
    roughness: 0.34,
    metalness: 0.24,
  }));
  const vaultCeilingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x101c3a,
    roughness: 0.84,
    metalness: 0.12,
    side: THREE.DoubleSide,
  }));

  // 1.2 礼堂地面、大理石嵌边与双十字皇家红毯
  const floorMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(52, 26)), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, 0, -1.5);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // 地面雪瓷大理石镶边通道框（增强中景视觉层次）
  const borderBarGeo = tracker.geo(new THREE.BoxGeometry(44, 0.014, 0.38));
  [-1.95, 2.35].forEach((bz) => {
    const bar = new THREE.Mesh(borderBarGeo, marbleStageMat);
    bar.position.set(0, 0.007, bz);
    bar.receiveShadow = true;
    group.add(bar);
  });

  // 横贯东西主仪典红毯
  const carpetHMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetMainTex,
    roughness: 0.86,
    metalness: 0.05,
  }));
  const carpetH = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(41.5, 3.45)), carpetHMat);
  carpetH.rotation.x = -Math.PI * 0.5;
  carpetH.position.set(0, 0.016, 0.2);
  carpetH.receiveShadow = true;
  group.add(carpetH);

  // 纵贯中央通往演说高台红毯
  const carpetVMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetAisleTex,
    roughness: 0.85,
    metalness: 0.05,
  }));
  const carpetV = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 8.2)), carpetVMat);
  carpetV.rotation.x = -Math.PI * 0.5;
  carpetV.position.set(0, 0.02, -0.8);
  carpetV.receiveShadow = true;
  group.add(carpetV);

  // 红毯交汇处的圣阿斯拉鎏金魔纹徽章贴片（靠近高台时微光感应）
  const floorDecalTex = texLib?.arcaneFloorDecal?.map || worldTex.roseWindow('gold');
  const floorDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: floorDecalTex,
    color: 0xffe49e,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const floorDecal = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.35, 36)), floorDecalMat);
  floorDecal.rotation.x = -Math.PI * 0.5;
  floorDecal.position.set(0, 0.026, 0.2);
  group.add(floorDecal);

  // 1.3 宏伟礼堂围合建筑外壳：后壁、左右侧壁、高挑肋拱星穹顶
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(49, 15.6, 0.9)), darkWallMat);
  backWall.position.set(0, 7.6, -11.0);
  backWall.receiveShadow = true;
  group.add(backWall);

  // 中央后壁突出的哥特圣龛壁框
  const apseFrameGeo = tracker.geo(new THREE.BoxGeometry(10.6, 13.8, 0.7));
  const apseBack = new THREE.Mesh(apseFrameGeo, darkWallMat);
  apseBack.position.set(0, 6.9, -10.55);
  group.add(apseBack);

  // 左右侧墙与深胡桃木护墙板
  const sideWallGeo = tracker.geo(new THREE.BoxGeometry(0.9, 15.6, 23.0));
  const wainscotGeo = tracker.geo(new THREE.BoxGeometry(0.24, 3.2, 22.0));
  [-22.2, 22.2].forEach((sx) => {
    const sw = new THREE.Mesh(sideWallGeo, darkWallMat);
    sw.position.set(sx, 7.6, -0.6);
    group.add(sw);
    const ws = new THREE.Mesh(wainscotGeo, walnutMat);
    ws.position.set(sx > 0 ? sx - 0.5 : sx + 0.5, 1.6, -0.6);
    group.add(ws);
  });

  // 高耸弧形哥特星穹拱顶与 7 道雪瓷白石鎏金肋拱
  const roofCurve = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(12.2, 12.2, 48.0, 24, 1, true, 0, Math.PI)),
    vaultCeilingMat
  );
  roofCurve.rotation.z = Math.PI * 0.5;
  roofCurve.rotation.y = Math.PI * 0.5;
  roofCurve.scale.set(1.0, 1.0, 0.46);
  roofCurve.position.set(0, 10.6, -2.0);
  group.add(roofCurve);

  // 平封暗顶板防穿帮
  const topCap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(50, 25)), vaultCeilingMat);
  topCap.rotation.x = Math.PI * 0.5;
  topCap.position.set(0, 14.8, -1.6);
  group.add(topCap);

  // 7 道宏伟横向石拱肋与金饰悬垂键石
  const ribGeo = tracker.geo(new THREE.TorusGeometry(9.6, 0.24, 10, 28, Math.PI));
  const bossGeo = tracker.geo(new THREE.OctahedronGeometry(0.32, 0));
  [-18.0, -12.0, -6.0, 0.0, 6.0, 12.0, 18.0].forEach((rx) => {
    const rib = new THREE.Mesh(ribGeo, porcelainMat);
    rib.position.set(rx, 8.6, -2.0);
    rib.rotation.y = Math.PI * 0.5;
    rib.scale.set(1.02, 0.58, 1.0);
    group.add(rib);

    const boss = new THREE.Mesh(bossGeo, goldMat);
    boss.position.set(rx, 14.1, -2.0);
    group.add(boss);
  });

  // 贯穿东西的两道哥特檐口横梁
  const corniceGeo = tracker.geo(new THREE.BoxGeometry(45.5, 0.42, 0.72));
  const corniceGoldGeo = tracker.geo(new THREE.BoxGeometry(45.5, 0.1, 0.8));
  [-10.45, 5.2].forEach((cz) => {
    const c = new THREE.Mesh(corniceGeo, porcelainMat);
    c.position.set(0, 10.55, cz);
    const cg = new THREE.Mesh(corniceGoldGeo, goldMat);
    cg.position.set(0, 10.35, cz);
    group.add(c, cg);
  });

  // 1.4 中央巍峨演说高台与圣阿斯拉首席讲坛（x = 0, z = -4.6）
  const stageGroup = new THREE.Group();
  stageGroup.position.set(0, 0, -4.6);
  group.add(stageGroup);

  // 三级半圆形白石金边台阶
  const tierSpecs = [
    { r: 3.35, h: 0.28, y: 0.14 },
    { r: 2.95, h: 0.28, y: 0.42 },
    { r: 2.55, h: 0.28, y: 0.70 },
  ];
  tierSpecs.forEach((ts) => {
    const step = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(ts.r, ts.r + 0.06, ts.h, 32)),
      marbleStageMat
    );
    step.position.y = ts.y;
    step.receiveShadow = true;
    step.castShadow = true;
    stageGroup.add(step);

    const goldRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ts.r + 0.02, 0.032, 8, 36)),
      goldMat
    );
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = ts.y + ts.h * 0.48;
    stageGroup.add(goldRim);
  });

  // 高台后部延伸白玉半圆仪典台基
  const stageBackDeck = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.2, 0.84, 3.6)),
    marbleStageMat
  );
  stageBackDeck.position.set(0, 0.42, -1.7);
  stageBackDeck.receiveShadow = true;
  stageGroup.add(stageBackDeck);

  // 高台红毯圆垫
  const stageRug = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.12, 2.12, 0.02, 32)),
    carpetVMat
  );
  stageRug.position.y = 0.85;
  stageGroup.add(stageRug);

  // 圣阿斯拉首席讲坛（高台正前方 z = +1.05 相对高台，即世界 z = -3.55）
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(0, 0.84, 1.05);
  stageGroup.add(lecternGroup);

  const lecPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.2, 0.92)), porcelainMat);
  lecPlinth.position.y = 0.1;
  const lecBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 1.15, 0.68)), walnutMat);
  lecBody.position.y = 0.76;
  const lecFrontPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.94, 0.08)), marbleStageMat);
  lecFrontPanel.position.set(0, 0.76, 0.35);
  const lecDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.12, 0.94)), walnutMat);
  lecDesk.position.set(0, 1.38, 0.02);
  lecDesk.rotation.x = 0.18;
  const lecGoldBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.05, 0.08)), goldMat);
  lecGoldBar.position.set(0, 1.32, 0.46);
  lecternGroup.add(lecPlinth, lecBody, lecFrontPanel, lecDesk, lecGoldBar);

  // 讲坛正面金雕展翅鹰翼纹饰
  const wingGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.14, 0.06));
  [-1, 1].forEach((side) => {
    for (let f = 0; f < 3; f++) {
      const feather = new THREE.Mesh(wingGeo, goldMat);
      feather.position.set(side * (0.28 + f * 0.06), 0.86 - f * 0.14, 0.41);
      feather.rotation.z = side * (0.34 - f * 0.14);
      feather.scale.x = 1.0 - f * 0.18;
      lecternGroup.add(feather);
    }
  });

  // 讲坛正面核心冰蓝星核水晶（《七座山》投影激活核心）
  const podiumCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const podiumCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.21, 0)), podiumCrystalMat);
  podiumCrystal.position.set(0, 0.82, 0.45);
  podiumCrystal.scale.set(0.76, 1.38, 0.76);
  lecternGroup.add(podiumCrystal);

  // 讲坛桌面黄铜扩音魔导水晶咪与仪式卷轴
  const micStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.022, 0.34, 8)), goldMat);
  micStem.position.set(0.42, 1.56, -0.06);
  micStem.rotation.z = 0.25;
  const micOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 10, 10)), podiumCrystalMat);
  micOrb.position.set(0.36, 1.72, -0.04);
  const scrollMesh = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.62, 0.04, 0.44)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }))
  );
  scrollMesh.position.set(-0.04, 1.46, 0.02);
  scrollMesh.rotation.x = 0.18;
  lecternGroup.add(micStem, micOrb, scrollMesh);

  // 1.5 左右对称千座阶梯式皇家剧场仪式观众席（彻底告别方块积木：弧形卷涡木扶手 + 拱顶雕花木框 + 天鹅绒软包垫 + 黄铜排号牌）
  const tierCount = 4;
  const seatRowsPerSide = 4;
  const seatsPerRow = 12;
  const balconySeatsPerSide = 14;
  const totalSeats = (seatRowsPerSide * seatsPerRow + balconySeatsPerSide) * 2; // 124 组精雕仪式剧场座椅

  const riserWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f1d14,
    ...(walnutNormal ? { normalMap: walnutNormal, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    ...(walnutRough ? { roughnessMap: walnutRough } : {}),
    roughness: 0.64,
    metalness: 0.08,
  }));
  const riserStepGeo = tracker.geo(new THREE.BoxGeometry(10.6, 0.42, 1.24));
  const riserTrimGeo = tracker.geo(new THREE.BoxGeometry(10.68, 0.048, 0.07));
  const riserMouldGeo = tracker.geo(new THREE.BoxGeometry(10.62, 0.09, 0.04));
  [-10.4, 10.4].forEach((sideX) => {
    for (let r = 0; r < tierCount; r++) {
      const ry = (r + 1) * 0.42;
      const rz = -4.2 - r * 1.24;
      const deck = new THREE.Mesh(riserStepGeo, riserWoodMat);
      deck.position.set(sideX, ry * 0.5, rz);
      deck.scale.y = r + 1;
      deck.receiveShadow = true;
      group.add(deck);

      const trim = new THREE.Mesh(riserTrimGeo, goldMat);
      trim.position.set(sideX, ry + 0.014, rz + 0.62);
      const mould = new THREE.Mesh(riserMouldGeo, walnutMat);
      mould.position.set(sideX, ry - 0.06, rz + 0.625);
      group.add(trim, mould);
    }
  });

  // 二层皇家歌剧包厢阳台（左右两翼 y = 5.2, z = -8.4）
  const balconyDeckGeo = tracker.geo(new THREE.BoxGeometry(12.2, 0.54, 2.8));
  const balconyRailTopGeo = tracker.geo(new THREE.BoxGeometry(12.3, 0.14, 0.24));
  const balusterGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.07, 0.86, 8));
  [-12.4, 12.4].forEach((bx) => {
    const bDeck = new THREE.Mesh(balconyDeckGeo, porcelainMat);
    bDeck.position.set(bx, 5.15, -8.8);
    bDeck.castShadow = true;
    bDeck.receiveShadow = true;
    group.add(bDeck);

    const bGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(12.26, 0.12, 2.86)), goldMat);
    bGoldBand.position.set(bx, 5.36, -8.8);
    group.add(bGoldBand);

    const bRail = new THREE.Mesh(balconyRailTopGeo, walnutMat);
    bRail.position.set(bx, 6.26, -7.48);
    group.add(bRail);

    // 雕花栏杆柱阵
    for (let i = 0; i <= 14; i++) {
      const px = bx - 5.9 + (i / 14) * 11.8;
      const post = new THREE.Mesh(balusterGeo, porcelainMat);
      post.position.set(px, 5.82, -7.48);
      group.add(post);
    }

    // 支撑阳台的哥特托拱柱
    [-5.4, 0, 5.4].forEach((ox) => {
      const sup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.26, 5.0, 10)), porcelainMat);
      sup.position.set(bx + ox, 2.5, -7.55);
      group.add(sup);
    });
  });

  // 构造精雕剧场仪式座椅共享几何体（全部使用 InstancedMesh 高效合批）
  // (a) 圆角厚天鹅绒座垫
  const seatPadShape = new THREE.Shape();
  const spw = 0.275;
  const spd = 0.245;
  const spr = 0.065;
  seatPadShape.moveTo(-spw + spr, -spd);
  seatPadShape.lineTo(spw - spr, -spd);
  seatPadShape.quadraticCurveTo(spw, -spd, spw, -spd + spr);
  seatPadShape.lineTo(spw, spd - spr);
  seatPadShape.quadraticCurveTo(spw, spd, spw - spr, spd);
  seatPadShape.lineTo(-spw + spr, spd);
  seatPadShape.quadraticCurveTo(-spw, spd, -spw, spd - spr);
  seatPadShape.lineTo(-spw, -spd + spr);
  seatPadShape.quadraticCurveTo(-spw, -spd, -spw + spr, -spd);
  const seatCushionGeo = tracker.geo(new THREE.ExtrudeGeometry(seatPadShape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  seatCushionGeo.rotateX(-Math.PI * 0.5);

  // (b) 哥特拱顶雕花胡桃木椅背外框
  const backFrameShape = new THREE.Shape();
  backFrameShape.moveTo(-0.295, 0.0);
  backFrameShape.lineTo(-0.31, 0.50);
  backFrameShape.quadraticCurveTo(-0.31, 0.72, -0.14, 0.80);
  backFrameShape.quadraticCurveTo(0.0, 0.88, 0.14, 0.80);
  backFrameShape.quadraticCurveTo(0.31, 0.72, 0.31, 0.50);
  backFrameShape.lineTo(0.295, 0.0);
  backFrameShape.closePath();
  const seatBackFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(backFrameShape, {
    depth: 0.064,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  seatBackFrameGeo.translate(0, 0, -0.032);

  // (c) 内嵌饱满弧形天鹅绒靠背软包
  const backPadShape = new THREE.Shape();
  backPadShape.moveTo(-0.245, 0.06);
  backPadShape.lineTo(-0.258, 0.49);
  backPadShape.quadraticCurveTo(-0.255, 0.67, -0.11, 0.735);
  backPadShape.quadraticCurveTo(0.0, 0.79, 0.11, 0.735);
  backPadShape.quadraticCurveTo(0.255, 0.67, 0.258, 0.49);
  backPadShape.lineTo(0.245, 0.06);
  backPadShape.closePath();
  const seatBackPadGeo = tracker.geo(new THREE.ExtrudeGeometry(backPadShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  seatBackPadGeo.translate(0, 0, -0.008);

  // (d) 剧场弧形卷涡木扶手与优雅弯腿侧板（每座左右各 1 件，共 totalSeats * 2）
  const armSideShape = new THREE.Shape();
  // 从前脚落地沿侧板升至弧形扶手再曲线滑向后柱脚
  armSideShape.moveTo(0.22, 0.0);
  armSideShape.lineTo(0.27, 0.0);
  armSideShape.quadraticCurveTo(0.28, 0.28, 0.30, 0.51);
  armSideShape.quadraticCurveTo(0.30, 0.58, 0.20, 0.585);
  armSideShape.quadraticCurveTo(0.0, 0.555, -0.22, 0.575);
  armSideShape.lineTo(-0.26, 0.54);
  armSideShape.lineTo(-0.25, 0.0);
  armSideShape.lineTo(-0.18, 0.0);
  armSideShape.lineTo(-0.16, 0.44);
  armSideShape.quadraticCurveTo(0.02, 0.47, 0.19, 0.46);
  armSideShape.lineTo(0.22, 0.0);
  armSideShape.closePath();
  const seatArmGeo = tracker.geo(new THREE.ExtrudeGeometry(armSideShape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  // 将 2D 侧视轮廓旋到 YZ 平面（+Z 向前、+Y 向上）
  seatArmGeo.rotateY(-Math.PI * 0.5);
  seatArmGeo.translate(0.026, 0, 0);

  // (e) 座下雕花胡桃木横框 + 椅背顶心香槟金雕花徽饰
  const seatApronGeo = tracker.geo(new THREE.BoxGeometry(0.60, 0.11, 0.48));
  const seatCrownGeo = tracker.geo(new THREE.OctahedronGeometry(0.058, 0));
  seatCrownGeo.scale(1.25, 1.35, 0.42);

  const velvetInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.35, 0.35) } : {}),
    ...(tapestryRough ? { roughnessMap: tapestryRough } : {}),
    roughness: 0.84,
    metalness: 0.05,
  }));
  const seatWalnutInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x452819,
    ...(walnutNormal ? { normalMap: walnutNormal, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    ...(walnutRough ? { roughnessMap: walnutRough } : {}),
    roughness: 0.50,
    metalness: 0.12,
  }));
  const seatBrassInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c36c,
    roughness: 0.26,
    metalness: 0.86,
  }));

  const cushionInst = new THREE.InstancedMesh(seatCushionGeo, velvetInstMat, totalSeats);
  const backPadInst = new THREE.InstancedMesh(seatBackPadGeo, velvetInstMat, totalSeats);
  const backFrameInst = new THREE.InstancedMesh(seatBackFrameGeo, seatWalnutInstMat, totalSeats);
  const apronInst = new THREE.InstancedMesh(seatApronGeo, seatWalnutInstMat, totalSeats);
  const armInst = new THREE.InstancedMesh(seatArmGeo, seatWalnutInstMat, totalSeats * 2);
  const crownInst = new THREE.InstancedMesh(seatCrownGeo, seatBrassInstMat, totalSeats);

  const seatRoot = new THREE.Object3D();
  const partLocal = new THREE.Object3D();
  const seatWorldMat = new THREE.Matrix4();
  const royalBlueCol = new THREE.Color(0x1a44b8);
  const deepCrimsonCol = new THREE.Color(0x7c1534);
  const sapphireBoxCol = new THREE.Color(0x1e3a8a);
  let sIdx = 0;
  let armIdx = 0;

  function placeTheaterSeat(xPos, yBase, zPos, yaw, velvetCol) {
    seatRoot.position.set(xPos, yBase, zPos);
    seatRoot.rotation.set(0, yaw, 0);
    seatRoot.scale.set(1, 1, 1);
    seatRoot.updateMatrix();

    // 1. 座垫（微前倾 0.03rad 贴合人体工学）
    partLocal.position.set(0, 0.31, 0.04);
    partLocal.rotation.set(0.03, 0, 0);
    partLocal.scale.set(1, 1, 1);
    partLocal.updateMatrix();
    seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
    cushionInst.setMatrixAt(sIdx, seatWorldMat);
    cushionInst.setColorAt(sIdx, velvetCol);

    // 2. 雕花胡桃木拱顶椅背外框
    partLocal.position.set(0, 0.34, -0.22);
    partLocal.rotation.set(-0.11, 0, 0);
    partLocal.updateMatrix();
    seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
    backFrameInst.setMatrixAt(sIdx, seatWorldMat);

    // 3. 天鹅绒弧形软包靠背
    partLocal.position.set(0, 0.34, -0.205);
    partLocal.rotation.set(-0.11, 0, 0);
    partLocal.updateMatrix();
    seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
    backPadInst.setMatrixAt(sIdx, seatWorldMat);
    backPadInst.setColorAt(sIdx, velvetCol);

    // 4. 椅背顶心香槟金雕花徽饰
    partLocal.position.set(0, 1.19, -0.31);
    partLocal.rotation.set(-0.11, 0, 0);
    partLocal.updateMatrix();
    seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
    crownInst.setMatrixAt(sIdx, seatWorldMat);

    // 5. 座下木横撑
    partLocal.position.set(0, 0.23, 0.01);
    partLocal.rotation.set(0, 0, 0);
    partLocal.updateMatrix();
    seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
    apronInst.setMatrixAt(sIdx, seatWorldMat);

    // 6. 左右双侧弧形卷涡木扶手与侧腿
    for (const side of [-1, 1]) {
      partLocal.position.set(side * 0.32, 0.0, 0.0);
      partLocal.rotation.set(0, 0, 0);
      partLocal.updateMatrix();
      seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
      armInst.setMatrixAt(armIdx++, seatWorldMat);
    }

    sIdx++;
  }

  // 填充下层左右 4 排阶梯观礼席
  [-1, 1].forEach((sideSign) => {
    for (let r = 0; r < seatRowsPerSide; r++) {
      const yBase = (r + 1) * 0.42;
      const zPos = -4.2 - r * 1.24;
      const rowCol = r % 2 === 0 ? royalBlueCol : deepCrimsonCol;
      for (let c = 0; c < seatsPerRow; c++) {
        const xPos = sideSign * (5.68 + c * 0.85);
        const yaw = -sideSign * 0.16;
        placeTheaterSeat(xPos, yBase, zPos, yaw, rowCol);
      }
    }

    // 填充二层歌剧包厢尊贵席位
    for (let c = 0; c < balconySeatsPerSide; c++) {
      const xPos = sideSign * (6.9 + c * 0.84);
      const yBase = 5.42;
      const zPos = -8.25;
      const col = c % 3 === 0 ? sapphireBoxCol : deepCrimsonCol;
      placeTheaterSeat(xPos, yBase, zPos, -sideSign * 0.1, col);
    }
  });

  cushionInst.count = sIdx;
  backPadInst.count = sIdx;
  backFrameInst.count = sIdx;
  apronInst.count = sIdx;
  crownInst.count = sIdx;
  armInst.count = armIdx;
  cushionInst.instanceMatrix.needsUpdate = true;
  backPadInst.instanceMatrix.needsUpdate = true;
  backFrameInst.instanceMatrix.needsUpdate = true;
  apronInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  if (cushionInst.instanceColor) cushionInst.instanceColor.needsUpdate = true;
  if (backPadInst.instanceColor) backPadInst.instanceColor.needsUpdate = true;
  group.add(apronInst, armInst, backFrameInst, cushionInst, backPadInst, crownInst);

  // 每排中央过道端头：雕花胡桃木端板 + 弧形鎏金扶手头 + 黄铜罗马排号牌（I / II / III / IV）
  const rowRomans = ['I', 'II', 'III', 'IV'];
  const rowPlateMats = rowRomans.map((lbl) => {
    const tex = buildSeatRowPlateTexture(THREE, tracker, lbl);
    return tracker.mat(new THREE.MeshStandardMaterial({
      map: tex || undefined,
      color: tex ? 0xffffff : 0xe5c16b,
      roughness: 0.30,
      metalness: 0.78,
    }));
  });
  const endPanelGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.78, 0.62));
  const endScrollGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.13, 12));
  const endPlateFrameGeo = tracker.geo(new THREE.BoxGeometry(0.04, 0.25, 0.25));
  const endPlateFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.21, 0.21));
  const endFinialGeo = tracker.geo(new THREE.SphereGeometry(0.052, 10, 8));

  [-1, 1].forEach((sideSign) => {
    for (let r = 0; r < seatRowsPerSide; r++) {
      const yBase = (r + 1) * 0.42;
      const zPos = -4.2 - r * 1.24;
      const endG = new THREE.Group();
      endG.position.set(sideSign * 5.20, yBase, zPos);
      endG.rotation.y = -sideSign * 0.16;

      const panel = new THREE.Mesh(endPanelGeo, walnutMat);
      panel.position.set(0, 0.39, 0);
      const scrollTop = new THREE.Mesh(endScrollGeo, walnutMat);
      scrollTop.rotation.z = Math.PI * 0.5;
      scrollTop.position.set(0, 0.76, 0.26);
      const brassRim = new THREE.Mesh(endPlateFrameGeo, goldMat);
      brassRim.position.set(-sideSign * 0.052, 0.48, 0.08);
      const plateFace = new THREE.Mesh(endPlateFaceGeo, rowPlateMats[r]);
      plateFace.position.set(-sideSign * 0.075, 0.48, 0.08);
      plateFace.rotation.y = sideSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      const fin = new THREE.Mesh(endFinialGeo, goldMat);
      fin.position.set(0, 0.84, -0.22);

      endG.add(panel, scrollTop, brassRim, plateFace, fin);
      group.add(endG);
    }
  });

  // 1.6 6 扇高耸哥特彩绘玻璃窗 + 中央超巨型玫瑰彩窗
  const gothicWindows = [];
  const winSpecs = [
    { x: -16.8, y: 8.1, z: -10.35, theme: 'frost',  w: 2.3, h: 5.4, az: 0.24 },
    { x: -11.6, y: 8.2, z: -10.35, theme: 'starry', w: 2.4, h: 5.8, az: 0.16 },
    { x: -6.8,  y: 8.3, z: -10.35, theme: 'cobalt', w: 2.4, h: 5.9, az: 0.08 },
    { x:  6.8,  y: 8.3, z: -10.35, theme: 'cobalt', w: 2.4, h: 5.9, az: -0.08 },
    { x:  11.6, y: 8.2, z: -10.35, theme: 'starry', w: 2.4, h: 5.8, az: -0.16 },
    { x:  16.8, y: 8.1, z: -10.35, theme: 'frost',  w: 2.3, h: 5.4, az: -0.24 },
  ];
  winSpecs.forEach((ws) => {
    const gw = H.createGothicWindow(tracker, {
      width: ws.w,
      height: ws.h,
      theme: ws.theme,
      shaft: true,
      shaftAngleX: 0.44,
      shaftAngleZ: ws.az,
      frameColor: 0xd5dfed,
    });
    gw.group.position.set(ws.x, ws.y, ws.z);
    group.add(gw.group);
    gothicWindows.push(gw);
  });

  // 正中超巨型圆形玫瑰彩窗（居中高悬于《七座山》天幕壁画之上）
  const roseWindow = H.createRoseWindow(tracker, { radius: 2.8, theme: 'cobalt' });
  roseWindow.group.position.set(0, 10.2, -10.18);
  group.add(roseWindow.group);

  // 1.7 精确 3 处无重叠出口 + 礼堂东西两侧哥特拱门楼建筑
  const portalOverrides = {
    academy_gate: { x: -18.5, z: 1.0, spawnX: -16.0, spawnZ: 1.0, color: 0x38bdf8 },
    star_festival_plaza: { x: -18.5, z: -1.4, spawnX: -16.0, spawnZ: -1.2, color: 0xfde68a },
    academy_cloister: { x: 18.5, z: 0.4, spawnX: 16.0, spawnZ: 0.4, color: 0x60a5fa },
  };
  const portalBuild = H.buildPortalsFromMeta(tracker, group, meta, portalOverrides, SCENE_META.walkBounds);
  portalBuild.spawns.default = [0, 1.8];

  // 构造三座哥特礼堂实体门楼（西侧仪典主门、星辰祭迎宾侧门、东侧教学回廊拱门；方柱升级为带凹槽束柱+柱头柱础的哥特壁柱）
  function buildGrandArchPortal({ x, z, rotY, width = 2.6, height = 4.6, accentCol = 0x38bdf8, doubleLeaf = true }) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.rotation.y = rotY;

    const pillarGeo = tracker.geo(new THREE.BoxGeometry(0.46, height - 0.72, 0.54));
    const ribGeoP = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, height - 0.76, 8));
    const basePlinthGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.34, 0.72));
    const capAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.22, 0.74));
    const capGoldGeo = tracker.geo(new THREE.BoxGeometry(0.60, 0.07, 0.68));
    [-1, 1].forEach((side) => {
      const px = side * (width * 0.5 + 0.16);
      const pBase = new THREE.Mesh(basePlinthGeo, marbleStageMat);
      pBase.position.set(px, 0.17, 0);
      const pShaft = new THREE.Mesh(pillarGeo, porcelainMat);
      pShaft.position.set(px, 0.34 + (height - 0.72) * 0.5, 0);
      const pCap = new THREE.Mesh(capAbacusGeo, marbleStageMat);
      pCap.position.set(px, height - 0.18, 0);
      const pGold = new THREE.Mesh(capGoldGeo, goldMat);
      pGold.position.set(px, height - 0.33, 0);
      pg.add(pBase, pShaft, pCap, pGold);
      // 正面三道哥特凹槽束柱细肋
      [-0.14, 0, 0.14].forEach((ox) => {
        const rib = new THREE.Mesh(ribGeoP, marbleStageMat);
        rib.position.set(px + ox, 0.34 + (height - 0.76) * 0.5, 0.27);
        pg.add(rib);
      });
    });

    const arch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(width * 0.54, 0.22, 10, 22, Math.PI)),
      porcelainMat
    );
    arch.position.set(0, height - 0.05, 0.04);
    pg.add(arch);

    const goldArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(width * 0.54, 0.06, 8, 22, Math.PI)),
      goldMat
    );
    goldArch.position.set(0, height - 0.05, 0.22);
    pg.add(goldArch);

    // 门扇或微光穿行幕
    const doorMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: doubleLeaf ? 0x2d1a12 : 0x1e294a,
      ...(walnutNormal ? { normalMap: walnutNormal, normalScale: new THREE.Vector2(0.35, 0.35) } : {}),
      roughness: 0.54,
      metalness: 0.2,
    }));
    const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height, 0.16)), doorMat);
    leaf.position.set(0, height * 0.5, -0.14);
    pg.add(leaf);

    // 门框青铜雕花门环与门楣水晶徽记
    if (doubleLeaf) {
      [-0.32, 0.32].forEach((ox) => {
        const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.024, 8, 16)), goldMat);
        ring.position.set(ox, 1.75, -0.02);
        pg.add(ring);
      });
    }
    const badgeMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: accentCol,
      emissiveIntensity: 1.45,
      roughness: 0.15,
    }));
    const badge = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), badgeMat);
    badge.position.set(0, height + width * 0.52, 0.18);
    pg.add(badge);

    // 柔和门光
    const halo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: accentCol,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    halo.position.set(0, height * 0.52, 0.25);
    halo.scale.set(3.4, 4.6, 1);
    pg.add(halo);

    group.add(pg);
  }

  buildGrandArchPortal({ x: -21.55, z: 1.0, rotY: Math.PI * 0.5, width: 2.35, height: 4.9, accentCol: 0x38bdf8, doubleLeaf: true });
  buildGrandArchPortal({ x: -21.55, z: -1.65, rotY: Math.PI * 0.5, width: 2.0, height: 4.3, accentCol: 0xfde68a, doubleLeaf: false });
  buildGrandArchPortal({ x: 21.55, z: 0.4, rotY: -Math.PI * 0.5, width: 2.45, height: 4.9, accentCol: 0x60a5fa, doubleLeaf: true });

  // 1.8 精雕前景哥特簇柱、巴洛克雪瓷大花瓮与立体锯齿叶花束（彻底升级素色方柱与低模圆球灌木）
  // 共享立体锯齿弯叶几何体（双侧 5 锯齿 + 沿叶脉优雅拱弯 + 中脉折面立体感）
  function createSerratedLeafGeo(len = 0.44, maxW = 0.125) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    const teeth = 5;
    for (let i = 1; i <= teeth; i++) {
      const t = i / (teeth + 0.6);
      const env = Math.sin(t * Math.PI) * maxW;
      const yTip = t * len;
      const yNotch = (t + 0.045) * len;
      sh.lineTo(env * 1.12, yTip);
      if (i < teeth) sh.lineTo(env * 0.72, yNotch);
    }
    sh.lineTo(0, len);
    for (let i = teeth; i >= 1; i--) {
      const t = i / (teeth + 0.6);
      const env = Math.sin(t * Math.PI) * maxW;
      const yTip = t * len;
      const yNotch = (t + 0.045) * len;
      if (i < teeth) sh.lineTo(-env * 0.72, yNotch);
      sh.lineTo(-env * 1.12, yTip);
    }
    sh.closePath();

    const geo = new THREE.ShapeGeometry(sh, 4);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const u = THREE.MathUtils.clamp(vy / len, 0, 1);
      // 沿叶长优雅外弯并赋予叶脉微折 V 弧
      const archZ = u * u * len * 0.48 - Math.abs(vx) * 0.24;
      const droopY = vy * (1.0 - u * 0.18);
      pos.setXYZ(i, vx, droopY, archZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const serratedLeafGeoLg = createSerratedLeafGeo(0.46, 0.115);
  const serratedLeafGeoSm = createSerratedLeafGeo(0.32, 0.088);
  const foliageLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c6458,
    ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    roughness: 0.62,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));
  const silverLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c8f88,
    roughness: 0.56,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const floralStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x245448,
    roughness: 0.74,
  }));
  const bellBloomMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4faff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.34,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.92,
    side: THREE.DoubleSide,
  }));
  const petalBloomGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.105),
    new THREE.Vector2(0.026, 0.088),
    new THREE.Vector2(0.052, 0.044),
    new THREE.Vector2(0.074, 0.012),
    new THREE.Vector2(0.082, 0.0),
  ], 10));
  const petalBladeShape = new THREE.Shape();
  petalBladeShape.moveTo(0, 0);
  petalBladeShape.quadraticCurveTo(0.032, 0.055, 0, 0.135);
  petalBladeShape.quadraticCurveTo(-0.032, 0.055, 0, 0);
  const starPetalGeo = tracker.geo(new THREE.ShapeGeometry(petalBladeShape, 4));
  const stamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.016, 0));

  // 车制古典双耳巴洛克雪瓷大花瓮共享几何体
  const baroqueUrnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.07),
    new THREE.Vector2(0.14, 0.13),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.26, 0.36),
    new THREE.Vector2(0.35, 0.52),
    new THREE.Vector2(0.32, 0.66),
    new THREE.Vector2(0.25, 0.74),
    new THREE.Vector2(0.38, 0.84),
    new THREE.Vector2(0.41, 0.88),
    new THREE.Vector2(0.34, 0.88),
    new THREE.Vector2(0.22, 0.72),
    new THREE.Vector2(0.002, 0.68),
  ], 18));

  function buildBaroqueUrnWithBouquet({ scale = 1.0, seed = 1, branchCount = 7 } = {}) {
    const ug = new THREE.Group();
    const urnMesh = new THREE.Mesh(baroqueUrnGeo, marbleStageMat);
    urnMesh.castShadow = true;
    urnMesh.receiveShadow = true;
    const urnWaist = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.345, 0.022, 8, 22)), goldMat);
    urnWaist.rotation.x = Math.PI * 0.5;
    urnWaist.position.y = 0.52;
    const urnLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.024, 8, 24)), goldMat);
    urnLip.rotation.x = Math.PI * 0.5;
    urnLip.position.y = 0.87;
    const urnBlueBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.275, 0.305, 0.10, 18, 1, true)), royalEnamelMat);
    urnBlueBelt.position.y = 0.68;
    ug.add(urnMesh, urnWaist, urnLip, urnBlueBelt);

    // 巴洛克鎏金双耳提柄
    [-1, 1].forEach((side) => {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.28, 0.74, 0),
        new THREE.Vector3(side * 0.44, 0.78, 0),
        new THREE.Vector3(side * 0.46, 0.58, 0),
        new THREE.Vector3(side * 0.33, 0.44, 0),
      ]);
      const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 12, 0.022, 7, false)), goldMat);
      ug.add(handle);
    });

    // 下层 10 片立体锯齿长叶向四周优雅绽开（零圆球！）
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + seed * 0.41;
      const leaf = new THREE.Mesh(i % 2 === 0 ? serratedLeafGeoLg : serratedLeafGeoSm, i % 3 === 0 ? silverLeafMat : foliageLeafMat);
      leaf.position.set(Math.cos(a) * 0.12, 0.82, Math.sin(a) * 0.12);
      leaf.rotation.set(0.36 + (i % 3) * 0.14, -a + Math.PI * 0.5, 0);
      ug.add(leaf);
    }

    // 精致弯曲花枝 + 立体 6 瓣冰晶雪百合 & 垂钟北极铃兰花束
    for (let i = 0; i < branchCount; i++) {
      const a = (i / branchCount) * Math.PI * 2 + seed * 0.73;
      const isCenter = i === 0;
      const rad = isCenter ? 0.06 : (0.28 + (i % 2) * 0.10);
      const h = isCenter ? 0.82 : (0.56 + (i % 3) * 0.11);
      const stCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.74, 0),
        new THREE.Vector3(Math.cos(a) * rad * 0.45, 0.74 + h * 0.62, Math.sin(a) * rad * 0.45),
        new THREE.Vector3(Math.cos(a) * rad, 0.74 + h, Math.sin(a) * rad),
        new THREE.Vector3(Math.cos(a) * (rad + 0.07), 0.74 + h - 0.06, Math.sin(a) * (rad + 0.07)),
      ]);
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stCurve, 10, 0.011, 6, false)), floralStemMat);
      ug.add(stem);

      // 花枝中段陪衬小锯齿叶
      const midLeaf = new THREE.Mesh(serratedLeafGeoSm, foliageLeafMat);
      midLeaf.position.set(Math.cos(a) * rad * 0.55, 0.74 + h * 0.52, Math.sin(a) * rad * 0.55);
      midLeaf.rotation.set(0.55, -a + Math.PI * 0.5, 0);
      midLeaf.scale.setScalar(0.75);
      ug.add(midLeaf);

      const tipX = Math.cos(a) * (rad + 0.07);
      const tipY = 0.74 + h - 0.08;
      const tipZ = Math.sin(a) * (rad + 0.07);

      if (i % 2 === 0) {
        // 6 瓣立体展开冰晶雪百合
        const lilyG = new THREE.Group();
        lilyG.position.set(tipX, tipY + 0.04, tipZ);
        lilyG.rotation.set(Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35);
        for (let p = 0; p < 6; p++) {
          const pa = (p / 6) * Math.PI * 2;
          const pt = new THREE.Mesh(starPetalGeo, bellBloomMat);
          pt.rotation.order = 'YXZ';
          pt.rotation.y = pa;
          pt.rotation.x = 0.78;
          lilyG.add(pt);
        }
        const core = new THREE.Mesh(stamenGeo, goldMat);
        core.position.y = 0.025;
        lilyG.add(core);
        ug.add(lilyG);
      } else {
        // 垂钟形北极铃兰
        const bell = new THREE.Mesh(petalBloomGeo, bellBloomMat);
        bell.position.set(tipX, tipY - 0.06, tipZ);
        bell.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22);
        const core = new THREE.Mesh(stamenGeo, goldMat);
        core.position.set(tipX, tipY - 0.03, tipZ);
        ug.add(bell, core);
      }
    }

    if (scale !== 1.0) ug.scale.setScalar(scale);
    return ug;
  }

  // 1.8A 前景左右大花瓮哥特簇柱墩（x = ±13.8, z = 4.7）
  const fgBaseTier1Geo = tracker.geo(new THREE.BoxGeometry(0.96, 0.22, 0.96));
  const fgBaseTier2Geo = tracker.geo(new THREE.BoxGeometry(0.78, 0.24, 0.78));
  const fgShaftCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.21, 0.25, 1.72, 12));
  const fgFluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.054, 1.66, 8));
  const fgCapBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.27, 0.14),
    new THREE.Vector2(0.36, 0.26),
    new THREE.Vector2(0.42, 0.34),
    new THREE.Vector2(0.40, 0.40),
  ], 12));
  const fgAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.84, 0.14, 0.84));
  const fgRingGoldGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.026, 8, 20));

  [-13.8, 13.8].forEach((fx, idx) => {
    const fgG = new THREE.Group();
    fgG.position.set(fx, 0, 4.7);

    const b1 = new THREE.Mesh(fgBaseTier1Geo, porcelainMat);
    b1.position.y = 0.11;
    const b2 = new THREE.Mesh(fgBaseTier2Geo, marbleStageMat);
    b2.position.y = 0.34;
    const bGold = new THREE.Mesh(fgRingGoldGeo, goldMat);
    bGold.rotation.x = Math.PI * 0.5;
    bGold.position.y = 0.48;
    const shaft = new THREE.Mesh(fgShaftCoreGeo, porcelainMat);
    shaft.position.y = 1.32;
    fgG.add(b1, b2, bGold, shaft);

    // 8 根环绕哥特凹槽束柱细肋
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(fgFluteRibGeo, marbleStageMat);
      rib.position.set(Math.cos(a) * 0.23, 1.32, Math.sin(a) * 0.23);
      fgG.add(rib);
    }

    const waistGold = new THREE.Mesh(fgRingGoldGeo, goldMat);
    waistGold.rotation.x = Math.PI * 0.5;
    waistGold.position.y = 1.32;
    const capBell = new THREE.Mesh(fgCapBellGeo, marbleStageMat);
    capBell.position.y = 2.08;
    const abacus = new THREE.Mesh(fgAbacusGeo, porcelainMat);
    abacus.position.y = 2.52;
    fgG.add(waistGold, capBell, abacus);

    // 柱顶巴洛克双耳雪瓷大花瓮 + 立体锯齿叶与冰晶百合花束
    const urnBouquet = buildBaroqueUrnWithBouquet({ scale: 1.04, seed: 11 + idx * 7, branchCount: 8 });
    urnBouquet.position.y = 2.59;
    fgG.add(urnBouquet);

    group.add(fgG);
  });

  // 1.8B 前景主框景左右大素色方柱精雕套雕（x = ±6.72, z = 5.12）：
  //      在不侵入中轴 ±6.08m 通道前提下，赋予前景左右方柱多层大理石柱础、垂直凹槽哥特簇柱束与叠涩叶饰鎏金柱头！
  const fgPierShaftH = 5.85;
  const fgPierColGeo = tracker.geo(new THREE.CylinderGeometry(0.088, 0.098, fgPierShaftH, 10));
  const fgPierPlinthL1 = tracker.geo(new THREE.BoxGeometry(1.48, 0.22, 1.06));
  const fgPierPlinthL2 = tracker.geo(new THREE.BoxGeometry(1.32, 0.24, 0.96));
  const fgPierPlinthGold = tracker.geo(new THREE.BoxGeometry(1.36, 0.055, 1.00));
  const fgPierBeltGold = tracker.geo(new THREE.BoxGeometry(1.38, 0.085, 0.98));
  const fgPierCapL1 = tracker.geo(new THREE.BoxGeometry(1.38, 0.20, 0.98));
  const fgPierCapL2 = tracker.geo(new THREE.BoxGeometry(1.56, 0.22, 1.10));
  const fgPierCapBlue = tracker.geo(new THREE.BoxGeometry(1.44, 0.14, 1.02));

  [-6.72, 6.72].forEach((px) => {
    const innerSign = px < 0 ? 1 : -1;
    const pierG = new THREE.Group();
    pierG.position.set(px, 0, 5.12);

    // 阶梯大理石雕花柱础（含鎏金腰线）
    const pL1 = new THREE.Mesh(fgPierPlinthL1, porcelainMat);
    pL1.position.y = 0.11;
    const pL2 = new THREE.Mesh(fgPierPlinthL2, marbleStageMat);
    pL2.position.y = 0.34;
    const pG0 = new THREE.Mesh(fgPierPlinthGold, goldMat);
    pG0.position.y = 0.48;
    pierG.add(pL1, pL2, pG0);

    // 正面（朝向相机 z = +0.34）与内侧面（朝向礼堂中轴）垂直哥特凹槽簇柱束
    const frontXs = [-0.46, -0.23, 0.0, 0.23, 0.46];
    for (let i = 0; i < frontXs.length; i++) {
      const col = new THREE.Mesh(fgPierColGeo, i % 2 === 0 ? marbleStageMat : porcelainMat);
      col.position.set(frontXs[i], 0.50 + fgPierShaftH * 0.5, 0.36);
      pierG.add(col);
    }
    const innerZs = [-0.22, 0.0, 0.22];
    for (let i = 0; i < innerZs.length; i++) {
      const col = new THREE.Mesh(fgPierColGeo, marbleStageMat);
      col.position.set(innerSign * 0.56, 0.50 + fgPierShaftH * 0.5, innerZs[i]);
      pierG.add(col);
    }

    // 中段香槟金束腰环带 + 叠涩叶饰哥特柱头
    const midBelt = new THREE.Mesh(fgPierBeltGold, goldMat);
    midBelt.position.y = 3.42;
    const cap1 = new THREE.Mesh(fgPierCapL1, marbleStageMat);
    cap1.position.y = 6.32;
    const capBlue = new THREE.Mesh(fgPierCapBlue, royalEnamelMat);
    capBlue.position.y = 6.48;
    const cap2 = new THREE.Mesh(fgPierCapL2, porcelainMat);
    cap2.position.y = 6.66;
    const capGold = new THREE.Mesh(fgPierPlinthGold, goldMat);
    capGold.position.y = 6.20;
    pierG.add(midBelt, capGold, cap1, capBlue, cap2);

    group.add(pierG);
  });

  // ==========================================================================
  // 【阶段 2：再精细化】定制程序化 CanvasTexture、雕刻石柱、魔晶吊灯与陈设
  // ==========================================================================

  // 2.1 生成全部 4 张定制 CanvasTexture
  const muralTex = buildSevenMountainsMuralTexture(THREE, tracker);
  const honorRollTex = buildHonorRollTexture(THREE, tracker);
  const curtainTex = buildRoyalVelvetCurtainTexture(THREE, tracker);
  const bannerTex = buildAcademyBannerTexture(THREE, tracker);

  // 2.2 《七座山》苍穹星夜油画巨幅壁画 + 多层巴洛克镀金雕框与双联壁柱廊
  const muralGroup = new THREE.Group();
  muralGroup.position.set(0, 4.25, -9.95);
  group.add(muralGroup);

  const muralMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: muralTex || worldTex.stainedGlass('starry'),
    emissiveMap: muralTex || undefined,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.42,
    roughness: 0.44,
    metalness: 0.08,
  }));
  const muralPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.2, 5.9)), muralMat);
  muralPlane.position.z = 0.04;
  muralGroup.add(muralPlane);

  // 三层阶梯式巴洛克镀金雕框（外胡桃木重框 + 皇家蓝珐琅凹槽 + 镀金圆珠链 + 内斜面香槟金画口）
  const mw = 8.2;
  const mh = 5.9;
  const outerBarH = tracker.geo(new THREE.BoxGeometry(mw + 0.96, 0.30, 0.30));
  const outerBarV = tracker.geo(new THREE.BoxGeometry(0.30, mh + 0.96, 0.30));
  const enamelBarH = tracker.geo(new THREE.BoxGeometry(mw + 0.62, 0.16, 0.26));
  const enamelBarV = tracker.geo(new THREE.BoxGeometry(0.16, mh + 0.62, 0.26));
  const innerGoldH = tracker.geo(new THREE.BoxGeometry(mw + 0.32, 0.14, 0.22));
  const innerGoldV = tracker.geo(new THREE.BoxGeometry(0.14, mh + 0.32, 0.22));

  [1, -1].forEach((s) => {
    const oH = new THREE.Mesh(outerBarH, walnutMat);
    oH.position.set(0, s * (mh * 0.5 + 0.34), 0.04);
    const eH = new THREE.Mesh(enamelBarH, royalEnamelMat);
    eH.position.set(0, s * (mh * 0.5 + 0.20), 0.09);
    const iH = new THREE.Mesh(innerGoldH, goldMat);
    iH.position.set(0, s * (mh * 0.5 + 0.08), 0.12);
    muralGroup.add(oH, eH, iH);

    const oV = new THREE.Mesh(outerBarV, walnutMat);
    oV.position.set(s * (mw * 0.5 + 0.34), 0, 0.04);
    const eV = new THREE.Mesh(enamelBarV, royalEnamelMat);
    eV.position.set(s * (mw * 0.5 + 0.20), 0, 0.09);
    const iV = new THREE.Mesh(innerGoldV, goldMat);
    iV.position.set(s * (mw * 0.5 + 0.08), 0, 0.12);
    muralGroup.add(oV, eV, iV);
  });

  // 巴洛克框边镀金雕珠链（InstancedMesh 高效合批）
  {
    const beadPts = [];
    const bx = mw * 0.5 + 0.20;
    const by = mh * 0.5 + 0.20;
    for (let x = -bx + 0.24; x <= bx - 0.23; x += 0.34) {
      beadPts.push([x, by], [x, -by]);
    }
    for (let y = -by + 0.24; y <= by - 0.23; y += 0.34) {
      beadPts.push([-bx, y], [bx, y]);
    }
    const beadGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
    const beadInst = new THREE.InstancedMesh(beadGeo, goldMat, beadPts.length);
    const bDummy = new THREE.Object3D();
    for (let i = 0; i < beadPts.length; i++) {
      bDummy.position.set(beadPts[i][0], beadPts[i][1], 0.23);
      bDummy.rotation.set(0, 0, Math.PI * 0.25);
      bDummy.scale.set(1.1, 1.1, 0.65);
      bDummy.updateMatrix();
      beadInst.setMatrixAt(i, bDummy.matrix);
    }
    beadInst.instanceMatrix.needsUpdate = true;
    muralGroup.add(beadInst);
  }

  // 四角巴洛克镀金卷涡角花与菱晶盾饰
  const cornerRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.042, 8, 18));
  const cornerGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
    const cx = sx * (mw * 0.5 + 0.26);
    const cy = sy * (mh * 0.5 + 0.26);
    const cRing = new THREE.Mesh(cornerRingGeo, goldMat);
    cRing.position.set(cx, cy, 0.22);
    const cGem = new THREE.Mesh(cornerGemGeo, podiumCrystalMat);
    cGem.scale.set(0.85, 0.85, 0.5);
    cGem.position.set(cx, cy, 0.25);
    muralGroup.add(cRing, cGem);
  });

  // 顶部中央巴洛克弧形冠饰与冰晶星徽（顶高 y <= 7.62，与上方巨型玫瑰彩窗优雅呼应零遮挡）
  const crestArch = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.15, 0.085, 8, 24, Math.PI)),
    goldMat
  );
  crestArch.scale.set(1.45, 0.34, 1.0);
  crestArch.position.set(0, mh * 0.5 + 0.22, 0.18);
  const crestShield = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), goldMat);
  crestShield.scale.set(1.35, 0.92, 0.45);
  crestShield.position.set(0, mh * 0.5 + 0.40, 0.24);
  const crestStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), podiumCrystalMat);
  crestStar.position.set(0, mh * 0.5 + 0.40, 0.34);
  muralGroup.add(crestArch, crestShield, crestStar);

  // 壁画左右对称双联巴洛克微柱廊（x = ±4.52，嵌套于圣龛凯旋哥特尖拱内框中）
  const mColShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.13, 0.15, mh + 0.42, 12));
  const mColFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, mh + 0.36, 6));
  const mColPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.34, 0.46));
  const mColCapGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.14, 0.28, 10));
  const mColGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.024, 8, 16));
  [-1, 1].forEach((side) => {
    const colX = side * (mw * 0.5 + 0.42);
    const colShaft = new THREE.Mesh(mColShaftGeo, marbleStageMat);
    colShaft.position.set(colX, 0, 0.18);
    const colPlinth = new THREE.Mesh(mColPlinthGeo, porcelainMat);
    colPlinth.position.set(colX, -mh * 0.5 - 0.30, 0.18);
    const colCap = new THREE.Mesh(mColCapGeo, goldMat);
    colCap.position.set(colX, mh * 0.5 + 0.28, 0.18);
    const colRingMid = new THREE.Mesh(mColGoldRingGeo, goldMat);
    colRingMid.rotation.x = Math.PI * 0.5;
    colRingMid.position.set(colX, 0, 0.18);
    muralGroup.add(colShaft, colPlinth, colCap, colRingMid);

    // 柱身前向 4 道精致竖凹槽细肋
    for (let r = -1.5; r <= 1.5; r += 1) {
      const ang = r * 0.55;
      const fl = new THREE.Mesh(mColFluteGeo, porcelainMat);
      fl.position.set(colX + Math.sin(ang) * 0.145, 0, 0.18 + Math.cos(ang) * 0.145);
      muralGroup.add(fl);
    }
  });

  // 2.3 高台两侧皇家蓝金丝绒垂幕帷幔 & 二层歌剧包厢装饰帷布
  const curtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: curtainTex || worldTex.damaskWallpaper('#1e3a8a', '#e5c16b'),
    ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    roughness: 0.78,
    metalness: 0.16,
    side: THREE.DoubleSide,
  }));
  const curtainMeshes = [];

  // 高台两侧巨幅双开垂幕
  [-4.95, 4.95].forEach((cx, idx) => {
    const drape = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 7.6, 4, 8)), curtainMat);
    drape.position.set(cx, 4.4, -9.45);
    drape.rotation.y = idx === 0 ? 0.22 : -0.22;
    group.add(drape);
    curtainMeshes.push({ mesh: drape, baseRotY: drape.rotation.y, phase: idx * 1.7 });

    // 金色束带丝结
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.06, 8, 16)), goldMat);
    tie.position.set(cx, 2.35, -9.38);
    tie.rotation.x = Math.PI * 0.45;
    group.add(tie);
  });

  // 二层歌剧包厢栏杆下方悬垂皇家蓝金丝绒帷幔
  const balCurtainTex = curtainTex ? cloneTrackedTexture(tracker, curtainTex, 3, 1, true) : null;
  const balCurtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: balCurtainTex || curtainTex,
    roughness: 0.76,
    metalness: 0.18,
  }));
  [-12.4, 12.4].forEach((bx) => {
    const val = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(11.9, 1.35)), balCurtainMat);
    val.position.set(bx, 4.72, -7.34);
    group.add(val);
  });

  // 2.4 8 根贯通天地的哥特集群主石柱（阶梯柱础 + 束柱凹槽柱身 + 金环 + 叶饰柱头）与飘动校徽长旗
  const colPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.56, 0.68, 0.72, 8));
  const colShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.38, 0.44, 10.0, 12));
  const colRibGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.076, 9.6, 8));
  const colBandGeo = tracker.geo(new THREE.TorusGeometry(0.45, 0.055, 8, 18));
  const colCapGeo = tracker.geo(new THREE.CylinderGeometry(0.68, 0.42, 0.68, 8));
  const bannerGeo = tracker.geo(new THREE.PlaneGeometry(1.15, 2.75));
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bannerTex || worldTex.damaskWallpaper('#1d4ed8', '#fde68a'),
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.68,
    metalness: 0.14,
    side: THREE.DoubleSide,
  }));

  const hangingBanners = [];
  const pillarPositions = [
    [-19.2, -9.4], [-14.2, -9.4], [-9.2, -9.4], [-4.8, -9.4],
    [4.8, -9.4],   [9.2, -9.4],   [14.2, -9.4], [19.2, -9.4],
  ];
  pillarPositions.forEach(([px, pz], idx) => {
    const cg = new THREE.Group();
    cg.position.set(px, 0, pz);

    const plinth = new THREE.Mesh(colPlinthGeo, porcelainMat);
    plinth.position.y = 0.36;
    const shaft = new THREE.Mesh(colShaftGeo, porcelainMat);
    shaft.position.y = 5.6;
    // 6 道哥特束柱垂直凹槽肋
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(colRibGeo, marbleStageMat);
      rib.position.set(Math.cos(a) * 0.42, 5.55, Math.sin(a) * 0.42);
      cg.add(rib);
    }
    const band = new THREE.Mesh(colBandGeo, goldMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 5.4;
    const cap = new THREE.Mesh(colCapGeo, marbleStageMat);
    cap.position.y = 10.6;
    const capGold = new THREE.Mesh(colBandGeo, goldMat);
    capGold.rotation.x = Math.PI * 0.5;
    capGold.position.y = 10.3;
    capGold.scale.setScalar(1.25);
    cg.add(plinth, shaft, band, cap, capGold);

    // 圣阿斯拉纹章挂旗
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 1.38, 8)), goldMat);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(0, 8.95, 0.52);
    const flag = new THREE.Mesh(bannerGeo, bannerMat);
    flag.position.set(0, 7.52, 0.54);
    cg.add(rod, flag);
    hangingBanners.push({ mesh: flag, phase: idx * 0.85 });

    group.add(cg);
  });

  // 2.5 皇家礼堂雕花管风琴音管阵（位于后壁左右高处壁龛，呼应回响微交互）
  const organPipesMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c36c,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.08,
    roughness: 0.22,
    metalness: 0.9,
  }));
  [-19.6, 19.6].forEach((ox) => {
    const og = new THREE.Group();
    og.position.set(ox, 6.2, -9.85);
    const chest = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.6, 0.65, 0.72)), walnutMat);
    og.add(chest);
    for (let i = -5; i <= 5; i++) {
      const h = 3.2 - Math.abs(i) * 0.28;
      const r = 0.065 - Math.abs(i) * 0.003;
      const pipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r, r * 0.88, h, 8)), organPipesMat);
      pipe.position.set(i * 0.2, 0.32 + h * 0.5, 0.06);
      og.add(pipe);
    }
    group.add(og);
  });

  // 2.6 4 盏璀璨巨型魔晶水晶吊灯 + 多层冰蓝魔晶吊坠环与发光星芒核心
  const chandelierXs = [-10.5, -3.8, 3.8, 10.5];
  const chandeliers = [];
  const crystalPendantGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const crystalCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.36, 0));
  const subRingGeo = tracker.geo(new THREE.TorusGeometry(1.12, 0.04, 8, 24));
  const subRingGeo2 = tracker.geo(new THREE.TorusGeometry(0.56, 0.032, 8, 20));

  const chandelierCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbf4ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const chandelierCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
  }));

  chandelierXs.forEach((cx, idx) => {
    const ch = H.createChandelier(tracker, { radius: 1.75, candles: 10, withLight: true });
    ch.group.position.set(cx, 8.4, -1.6);

    // 悬垂第二、第三层香槟金雕花内环
    const r2 = new THREE.Mesh(subRingGeo, goldMat);
    r2.rotation.x = Math.PI * 0.5;
    r2.position.y = -0.58;
    const r3 = new THREE.Mesh(subRingGeo2, goldMat);
    r3.rotation.x = Math.PI * 0.5;
    r3.position.y = -1.08;
    ch.group.add(r2, r3);

    // 4 根斜向金丝拉杆连接外环与内环
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2;
      const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.35, 6)), goldMat);
      strut.position.set(Math.cos(a) * 1.12, -0.32, Math.sin(a) * 1.12);
      strut.rotation.z = Math.cos(a) * 0.62;
      strut.rotation.x = -Math.sin(a) * 0.62;
      ch.group.add(strut);
    }

    // 外圈 10 枚 + 内圈 6 枚悬垂冰蓝魔晶吊坠
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.15;
      const pend = new THREE.Mesh(crystalPendantGeo, chandelierCrystalMat);
      pend.position.set(Math.cos(a) * 1.62, -0.34, Math.sin(a) * 1.62);
      pend.scale.set(0.65, 1.9, 0.65);
      ch.group.add(pend);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pend = new THREE.Mesh(crystalPendantGeo, chandelierCrystalMat);
      pend.position.set(Math.cos(a) * 1.04, -0.92, Math.sin(a) * 1.04);
      pend.scale.set(0.6, 1.75, 0.6);
      ch.group.add(pend);
    }

    // 中央悬垂发光星芒核心与双色 Additive 光晕精灵
    const core = new THREE.Mesh(crystalCoreGeo, chandelierCoreMat);
    core.position.y = -1.32;
    core.scale.set(0.85, 1.45, 0.85);
    ch.group.add(core);

    const haloWarmMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd782,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const haloWarm = new THREE.Sprite(haloWarmMat);
    haloWarm.position.y = -0.35;
    haloWarm.scale.set(5.4, 5.4, 1);
    ch.group.add(haloWarm);

    const haloIceMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const haloIce = new THREE.Sprite(haloIceMat);
    haloIce.position.y = -1.32;
    haloIce.scale.set(2.8, 2.8, 1);
    ch.group.add(haloIce);

    group.add(ch.group);
    chandeliers.push({ handle: ch, core, haloWarmMat, haloIceMat, x: cx, phase: idx * 1.25 });
  });

  // 2.7 高台两侧 4 座高大黄铜圣火烛台（火焰实时摇曳）
  const brazierFlames = [];
  const brazierCoords = [
    [-4.2, -4.4], [-2.75, -3.55], [2.75, -3.55], [4.2, -4.4],
  ];
  const brazierBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.38, 0.34, 8));
  const brazierPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.1, 2.05, 8));
  const brazierBowlGeo = tracker.geo(new THREE.CylinderGeometry(0.34, 0.14, 0.28, 10));
  const flameOuterMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xff9838, transparent: true, opacity: 0.9 }));
  const flameInnerMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95 }));
  const flameOuterGeo = tracker.geo(new THREE.ConeGeometry(0.18, 0.56, 7));
  const flameInnerGeo = tracker.geo(new THREE.ConeGeometry(0.1, 0.38, 6));

  brazierCoords.forEach(([bx, bz], idx) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const bBase = new THREE.Mesh(brazierBaseGeo, bronzeMat);
    bBase.position.y = 0.17;
    const bPole = new THREE.Mesh(brazierPoleGeo, goldMat);
    bPole.position.y = 1.32;
    const bBowl = new THREE.Mesh(brazierBowlGeo, bronzeMat);
    bBowl.position.y = 2.42;
    const fOut = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    fOut.position.y = 2.78;
    const fIn = new THREE.Mesh(flameInnerGeo, flameInnerMat);
    fIn.position.y = 2.72;

    const fHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffbf5e,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const fHalo = new THREE.Sprite(fHaloMat);
    fHalo.position.y = 2.82;
    fHalo.scale.set(2.15, 2.15, 1);

    bg.add(bBase, bPole, bBowl, fOut, fIn, fHalo);
    group.add(bg);
    brazierFlames.push({ fOut, fIn, fHaloMat, phase: idx * 1.65 });
  });

  // 2.8 高台阶梯两侧精雕巴洛克双耳雪瓷花瓮与立体锯齿叶北极铃兰花束（彻底消灭低模圆球灌木！）
  [-3.85, 3.85].forEach((vx, idx) => {
    const vg = buildBaroqueUrnWithBouquet({ scale: 0.82, seed: 31 + idx * 13, branchCount: 7 });
    vg.position.set(vx, 0, -2.55);
    group.add(vg);
  });

  // 2.9 荣誉名录陈列讲架（置于 x = 6.2, z = -2.25，对应微交互③ x = 6.2, z = -1.6）
  const honorGroup = new THREE.Group();
  honorGroup.position.set(6.2, 0, -2.25);
  group.add(honorGroup);

  const honorPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.1, 0.22, 0.85)), porcelainMat);
  honorPedestal.position.y = 0.11;
  const honorColumn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 1.02, 0.5)), walnutMat);
  honorColumn.position.y = 0.72;
  const honorPlaque = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.46, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5d07a, roughness: 0.28, metalness: 0.85 }))
  );
  honorPlaque.position.set(0, 0.76, 0.26);
  const honorDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.1, 0.78)), walnutMat);
  honorDesk.position.set(0, 1.28, 0.04);
  honorDesk.rotation.x = 0.34;
  honorGroup.add(honorPedestal, honorColumn, honorPlaque, honorDesk);

  // 翻开的鎏金名册实体（使用定制 CanvasTexture #2）
  const honorBookMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: honorRollTex || worldTex.damaskWallpaper('#f8f0dc', '#b48a3e'),
    emissive: new THREE.Color(0xfde68a),
    emissiveIntensity: 0.08,
    roughness: 0.52,
  }));
  const honorBook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.06, 0.62)), honorBookMat);
  honorBook.position.set(0, 1.35, 0.05);
  honorBook.rotation.x = 0.34;
  honorGroup.add(honorBook);

  // 悬浮魔导鹅毛笔
  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.48, 1.62, 0.12);
  const quillFeather = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.06, 0.42, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xbae6fd, emissiveIntensity: 0.35, roughness: 0.3 }))
  );
  quillFeather.position.y = 0.16;
  const quillNib = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.02, 0.14, 6)), goldMat);
  quillNib.rotation.x = Math.PI;
  quillNib.position.y = -0.1;
  quillGroup.add(quillFeather, quillNib);
  quillGroup.rotation.z = -0.32;
  honorGroup.add(quillGroup);

  const honorGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const honorGlow = new THREE.Sprite(honorGlowMat);
  honorGlow.position.set(0, 1.68, 0.08);
  honorGlow.scale.set(2.2, 1.8, 1);
  honorGroup.add(honorGlow);

  // 2.10 红绒仪典灯控拉杆座（置于 x = -5.6, z = 0.0，对应微交互② x = -5.6, z = 0.6）
  const leverStand = new THREE.Group();
  leverStand.position.set(-5.6, 0, -0.05);
  group.add(leverStand);

  const standBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.54, 0.24, 8)), porcelainMat);
  standBase.position.y = 0.12;
  const standBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.3, 0.36, 1.05, 8)), ironMat);
  standBody.position.y = 0.74;
  const standVelvet = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.32, 0.32, 0.55, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7f1d28, roughness: 0.82 }))
  );
  standVelvet.position.y = 0.78;
  const standCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.04, 8, 16)), goldMat);
  standCollar.rotation.x = Math.PI * 0.5;
  standCollar.position.y = 1.24;
  leverStand.add(standBase, standBody, standVelvet, standCollar);

  // 可旋转机械扳动黄铜拉杆臂
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 1.26, 0);
  const leverRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.68, 8)), goldMat);
  leverRod.position.y = 0.34;
  const leverKnobMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.25,
  }));
  const leverKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.105, 12, 12)), leverKnobMat);
  leverKnob.position.y = 0.72;
  leverPivot.add(leverRod, leverKnob);
  leverPivot.rotation.z = 0.52; // 初始待机倾角
  leverStand.add(leverPivot);

  const leverHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde68a,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const leverHalo = new THREE.Sprite(leverHaloMat);
  leverHalo.position.set(0, 1.92, 0);
  leverHalo.scale.set(1.5, 1.5, 1);
  leverStand.add(leverHalo);

  // ==========================================================================
  // 【阶段 3：高质量化】电影级分层点光、穹顶星尘与昼夜联动光影
  // ==========================================================================
  // 灯光预算控制：4 盏吊灯自带 4 盏 PointLight + 2 盏战略级辅助 PointLight = 共 6 盏（克制优雅）
  const stageWarmLight = new THREE.PointLight(0xffcf82, 2.2, 16, 1.6);
  stageWarmLight.position.set(0, 2.9, -3.9);
  group.add(stageWarmLight);

  const holoBlueLight = new THREE.PointLight(0x38bdf8, 0.45, 22, 1.4);
  holoBlueLight.position.set(0, 4.9, -2.2);
  group.add(holoBlueLight);

  // 3.1 礼堂穹顶常驻香槟金 & 冰晶青星尘粒子（160 粒）
  const dustCount = 160;
  const dustPos = new Float32Array(dustCount * 3);
  const dustCol = new Float32Array(dustCount * 3);
  const dustMeta = [];
  let dSeed = 91823;
  const drnd = () => {
    dSeed = (dSeed * 16807) % 2147483647;
    return (dSeed - 1) / 2147483646;
  };
  const colGold = new THREE.Color(0xfde68a);
  const colIce = new THREE.Color(0x7dd3fc);
  for (let i = 0; i < dustCount; i++) {
    const x = (drnd() - 0.5) * 38;
    const y = 1.4 + drnd() * 9.8;
    const z = -9.2 + drnd() * 12.2;
    dustPos[i * 3] = x;
    dustPos[i * 3 + 1] = y;
    dustPos[i * 3 + 2] = z;
    const c = drnd() > 0.45 ? colGold : colIce;
    dustCol[i * 3] = c.r;
    dustCol[i * 3 + 1] = c.g;
    dustCol[i * 3 + 2] = c.b;
    dustMeta.push({ baseX: x, baseY: y, baseZ: z, speed: 0.25 + drnd() * 0.55, phase: drnd() * Math.PI * 2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.19,
    map: worldTex.glowDisc(),
    vertexColors: true,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ambientDust = new THREE.Points(dustGeo, dustMat);
  group.add(ambientDust);

  // ==========================================================================
  // 【阶段 4：创意化】4 项原著深度微交互 + 2 项惊艳 3D 动态视觉亮点
  // ==========================================================================

  // --------------------------------------------------------------------------
  // 创意亮点①：《七座山》苍穹星图 3D 全息投影立体模型（中心 y = 4.6, z = -2.2）
  // --------------------------------------------------------------------------
  const holoRoot = new THREE.Group();
  holoRoot.position.set(0, 4.6, -2.2);
  holoRoot.visible = false;
  group.add(holoRoot);

  // 全息投影底座法阵光盘与升腾星穹光柱
  const holoBaseDiscMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: floorDecalTex,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const holoBaseDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.85, 40)), holoBaseDiscMat);
  holoBaseDisc.rotation.x = -Math.PI * 0.5;
  holoBaseDisc.position.y = -1.25;
  holoRoot.add(holoBaseDisc);

  const holoPillar = H.createVolumetricShaft(tracker, {
    topR: 2.35,
    botR: 0.55,
    height: 6.4,
    color: 0x38bdf8,
    opacity: 0.0,
  });
  holoPillar.mesh.position.y = -0.35;
  holoRoot.add(holoPillar.mesh);

  // 讲坛水晶到全息中心的一束细聚能光束
  const crystalBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const crystalBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.45, 0.08, 3.1, 14, 1, true)), crystalBeamMat);
  crystalBeam.position.set(0, 3.15, -2.85);
  crystalBeam.rotation.x = 0.42;
  group.add(crystalBeam);

  // 7 座冰蓝结晶线框 + 半透明晶面巨峰（主峰居中，6 峰环绕错落）
  const mountainGroup = new THREE.Group();
  mountainGroup.position.y = -1.15;
  holoRoot.add(mountainGroup);

  const peakFaceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 1.25,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  }));
  const peakWireMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
  }));

  const mountainSpecs = [
    { x:  0.0,  z:  0.0,  r: 0.88, h: 2.55, sides: 6, starCol: 0xfde68a, name: '法神之巅' },
    { x: -1.38, z: -0.42, r: 0.62, h: 1.85, sides: 5, starCol: 0xe2e8f0, name: '剑神之峰' },
    { x:  1.42, z: -0.38, r: 0.64, h: 1.92, sides: 5, starCol: 0x93c5fd, name: '万神之峰' },
    { x: -0.82, z:  1.15, r: 0.56, h: 1.56, sides: 5, starCol: 0x6ee7b7, name: '药神之峰' },
    { x:  0.86, z:  1.12, r: 0.58, h: 1.68, sides: 5, starCol: 0x7dd3fc, name: '风神之峰' },
    { x: -1.78, z:  0.65, r: 0.52, h: 1.48, sides: 5, starCol: 0xffffff, name: '圣女之峰' },
    { x:  1.78, z:  0.68, r: 0.55, h: 1.62, sides: 6, starCol: 0xc084fc, name: '魔神之峰' },
  ];

  const holoPeaks = [];
  const holoStars = [];
  const starOrbGeo = tracker.geo(new THREE.SphereGeometry(0.11, 12, 12));

  mountainSpecs.forEach((ms, idx) => {
    const pg = new THREE.Group();
    pg.position.set(ms.x, 0, ms.z);

    const coneGeo = tracker.geo(new THREE.ConeGeometry(ms.r, ms.h, ms.sides));
    coneGeo.translate(0, ms.h * 0.5, 0);
    const faceMesh = new THREE.Mesh(coneGeo, peakFaceMat);
    const wireGeo = tracker.geo(new THREE.EdgesGeometry(coneGeo));
    const wireMesh = new THREE.LineSegments(wireGeo, peakWireMat);
    pg.add(faceMesh, wireMesh);

    // 峰顶垂丝
    const linePts = [new THREE.Vector3(0, ms.h, 0), new THREE.Vector3(0, ms.h + 0.58, 0)];
    const tetherGeo = tracker.geo(new THREE.BufferGeometry().setFromPoints(linePts));
    const tether = new THREE.Line(tetherGeo, peakWireMat);
    pg.add(tether);

    mountainGroup.add(pg);
    holoPeaks.push({ group: pg, delay: idx * 0.08 });

    // 悬浮旋转的七大星辰光球
    const sMat = tracker.mat(new THREE.MeshBasicMaterial({ color: ms.starCol }));
    const orb = new THREE.Mesh(starOrbGeo, sMat);
    const sHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: ms.starCol,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    sHalo.scale.set(0.85, 0.85, 1);
    orb.add(sHalo);
    orb.position.set(ms.x, ms.h - 0.56, ms.z);
    holoRoot.add(orb);
    holoStars.push({ mesh: orb, baseX: ms.x, baseY: ms.h - 0.56, baseZ: ms.z, phase: idx * 0.92 });
  });

  // 3 层倾斜嵌套香槟金星轨光环（差异倾角与自转角速度）
  const holoRings = [];
  const ringSpecs = [
    { r: 2.05, tube: 0.026, rx: 0.42, rz: 0.18, speed: 0.65, col: 0xfde68a },
    { r: 2.65, tube: 0.024, rx: -0.52, rz: 0.34, speed: -0.48, col: 0xf5c869 },
    { r: 3.22, tube: 0.022, rx: 0.28, rz: -0.46, speed: 0.34, col: 0x7dd3fc },
  ];
  ringSpecs.forEach((rs) => {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: rs.col,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rs.r, rs.tube, 8, 64)), rMat);
    ring.rotation.set(Math.PI * 0.5 + rs.rx, 0, rs.rz);

    // 星轨上的 4 颗金星刻度节点
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const node = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.08, 0)), rMat);
      node.position.set(Math.cos(a) * rs.r, Math.sin(a) * rs.r, 0);
      ring.add(node);
    }
    holoRoot.add(ring);
    holoRings.push({ mesh: ring, speed: rs.speed, baseRx: Math.PI * 0.5 + rs.rx, baseRz: rs.rz });
  });

  // 100 粒星屑螺旋流（环绕七座山模型盘旋上升）
  const spiralCount = 100;
  const spiralPos = new Float32Array(spiralCount * 3);
  const spiralCol = new Float32Array(spiralCount * 3);
  const spiralData = [];
  for (let i = 0; i < spiralCount; i++) {
    const angle = (i / spiralCount) * Math.PI * 6;
    const h = (i / spiralCount) * 4.4 - 1.4;
    const rad = 1.05 + (i % 7) * 0.32;
    spiralPos[i * 3] = Math.cos(angle) * rad;
    spiralPos[i * 3 + 1] = h;
    spiralPos[i * 3 + 2] = Math.sin(angle) * rad;
    const c = i % 3 === 0 ? colGold : colIce;
    spiralCol[i * 3] = c.r;
    spiralCol[i * 3 + 1] = c.g;
    spiralCol[i * 3 + 2] = c.b;
    spiralData.push({ angle, h, rad, speed: 0.9 + (i % 5) * 0.25, rise: 0.65 + (i % 4) * 0.18 });
  }
  const spiralGeo = tracker.geo(new THREE.BufferGeometry());
  spiralGeo.setAttribute('position', new THREE.BufferAttribute(spiralPos, 3));
  spiralGeo.setAttribute('color', new THREE.BufferAttribute(spiralCol, 3));
  const spiralMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.22,
    map: worldTex.glowDisc(),
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const spiralPoints = new THREE.Points(spiralGeo, spiralMat);
  holoRoot.add(spiralPoints);

  // --------------------------------------------------------------------------
  // 创意亮点②：仪典穹顶大吊灯齐明 · 200 粒香槟金与冰蓝双色盛典光雨
  // --------------------------------------------------------------------------
  const rainCount = 200;
  const rainPos = new Float32Array(rainCount * 3);
  const rainCol = new Float32Array(rainCount * 3);
  const rainData = [];
  for (let i = 0; i < rainCount; i++) {
    const chIdx = i % chandelierXs.length;
    const baseX = chandelierXs[chIdx];
    const ang = drnd() * Math.PI * 2;
    const spread = drnd() * 2.1;
    const x = baseX + Math.cos(ang) * spread;
    const y = 0.5 + drnd() * 7.6;
    const z = -1.6 + Math.sin(ang) * spread;
    rainPos[i * 3] = x;
    rainPos[i * 3 + 1] = y;
    rainPos[i * 3 + 2] = z;
    const c = i % 2 === 0 ? colGold : colIce;
    rainCol[i * 3] = c.r;
    rainCol[i * 3 + 1] = c.g;
    rainCol[i * 3 + 2] = c.b;
    rainData.push({ chIdx, offsetX: Math.cos(ang) * spread, offsetZ: Math.sin(ang) * spread, y, vy: 1.55 + drnd() * 1.45, sway: drnd() * Math.PI * 2 });
  }
  const lightRainGeo = tracker.geo(new THREE.BufferGeometry());
  lightRainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  lightRainGeo.setAttribute('color', new THREE.BufferAttribute(rainCol, 3));
  const lightRainMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.28,
    map: worldTex.glowDisc(),
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const lightRainPoints = new THREE.Points(lightRainGeo, lightRainMat);
  lightRainPoints.visible = false;
  group.add(lightRainPoints);

  // --------------------------------------------------------------------------
  // 微交互④ 视觉特效：多层扩散金色声波光环（观礼席试听宏大回响）
  // --------------------------------------------------------------------------
  const acousticRings = [];
  const acousticGeo = tracker.geo(new THREE.TorusGeometry(1.0, 0.032, 8, 48));
  for (let i = 0; i < 5; i++) {
    const am = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xfde68a : 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(acousticGeo, am);
    ring.position.set(11.4, 2.2, -0.8);
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = -0.24;
    ring.visible = false;
    group.add(ring);
    acousticRings.push({ mesh: ring, mat: am, delay: i * 0.28 });
  }

  // --------------------------------------------------------------------------
  // 微交互状态变量与 4 个地面呼吸标记（H.createFloorMarker）
  // --------------------------------------------------------------------------
  let holoActive = false;
  let holoProgress = 0;
  let ceremonyBright = false;
  let ceremonyBlend = 0;
  let honorPageIdx = 0;
  let honorFlashTimer = 0;
  let acousticTimer = -10;

  const honorQuotes = [
    '《首席荣誉录 · 卷首》：校长法神亲笔铭言——「真理如雪峰冷峻，唯不懈攀登者能俯瞰苍穹。」',
    '《维斯特利亚家族先辈志》：三代以前，维斯特利亚公爵府先祖曾以冰晶折射术创下圣阿斯拉首席纪录。',
    '《礼堂旧档 · 轶事夹页》：一页泛黄的附注提到某届开学典礼曾有飞舟掠顶削掉雕像羽饰，落款竟有法神代垫维修费的印鉴……',
    '《希里昂神圣国交流纪要》：白鸽般的神官见习生曾于礼堂观礼席回眸一笑，圣光与冰霜自此结下跨海之谊。',
    '《魔法史讲座记要 · 格雷教授》：「七位列强，七座山。知道山有多高，是登山的第一步。」',
  ];

  const interMarkers = [];
  function addInteractMarker(x, z, color = 0xfde68a) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interMarkers.push(mk);
    return mk;
  }

  addInteractMarker(0.0, -2.0, 0x7dd3fc);  // 亮点① 讲坛全息星图
  addInteractMarker(-5.6, 0.6, 0xfde68a);  // 亮点② 吊灯齐明拉杆
  addInteractMarker(6.2, -1.6, 0xfde68a);  // 微交互③ 荣誉名录讲架
  addInteractMarker(11.4, 0.2, 0xfde68a);  // 微交互④ 观礼席宏大回响

  const interactables = [];

  // 亮点①：《七座山》苍穹星图全息投影
  const holoInter = {
    id: 'seven_mountains_holo',
    label: '激活《七座山》星图全息投影',
    prompt: '按 [E] 激活讲坛水晶 · 展开《七座山》苍穹星图全息投影',
    x: 0.0,
    z: -2.0,
    radius: 2.35,
    onInteract() {
      holoActive = !holoActive;
      if (holoActive) {
        playSfx('organ');
        playSfx('magic');
        triggerAtmospherePulse({ color: 0x38bdf8, intensity: 8.0, x: 0, y: 6.5, z: -2.0 });
        holoInter.prompt = '按 [E] 轻触讲坛水晶 · 优雅收起《七座山》全息投影';
        notify('✦ 冰晶核心嗡鸣共震！七座苍穹雪峰与三层金环在礼堂半空展开——「七位列强，七座山。知道山有多高，是登山的第一步。」', 5200);
      } else {
        playSfx('crystal');
        holoInter.prompt = '按 [E] 激活讲坛水晶 · 展开《七座山》苍穹星图全息投影';
        notify('✦ 星轨缓缓折叠归鞘，七座冰雪巨峰化作星屑收束回讲坛水晶之中。', 3600);
      }
    },
  };
  interactables.push(holoInter);

  // 亮点②：仪典穹顶大吊灯齐明
  const leverInter = {
    id: 'chandelier_ceremony_lever',
    label: '拉动仪典灯控拉杆',
    prompt: '按 [E] 扳动黄铜仪典拉杆 · 启动「穹顶大吊灯齐明」',
    x: -5.6,
    z: 0.6,
    radius: 2.15,
    onInteract() {
      ceremonyBright = !ceremonyBright;
      chandeliers.forEach((c) => c.handle.setBoost(ceremonyBright ? 2.2 : 1.0));
      if (ceremonyBright) {
        playSfx('bell');
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 7.5, x: 0, y: 8.0, z: -1.0 });
        leverInter.prompt = '按 [E] 复位黄铜仪典拉杆 · 切换回静谧薄暮烛光';
        notify('✦ 喀哒——四盏皇家魔晶大吊灯轰然齐明！漫天香槟金与冰蓝双色星雨自穹顶垂落，宛如开学盛典重启！', 5000);
      } else {
        playSfx('wood');
        leverInter.prompt = '按 [E] 扳动黄铜仪典拉杆 · 启动「穹顶大吊灯齐明」';
        notify('✦ 拉杆轻声复位，璀璨光雨缓缓敛息，大礼堂重归薄暮沉静的光晕之中。', 3500);
      }
    },
  };
  interactables.push(leverInter);

  // 微交互③：翻看礼堂历届首席荣誉名录
  interactables.push({
    id: 'honor_roll_lectern',
    label: '翻看历届首席荣誉名录',
    prompt: '按 [E] 翻阅圣阿斯拉《历届首席荣誉名录》',
    x: 6.2,
    z: -1.6,
    radius: 2.15,
    onInteract() {
      playSfx('paper');
      honorFlashTimer = 1.65;
      const line = honorQuotes[honorPageIdx % honorQuotes.length];
      honorPageIdx++;
      notify(line, 5000);
    },
  });

  // 微交互④：在观礼席试听皇家礼堂宏大回响
  interactables.push({
    id: 'acoustics_echo_gallery',
    label: '在观礼席试听礼堂回响',
    prompt: '按 [E] 轻击双掌 · 试听皇家星穹大礼堂的宏大回响',
    x: 11.4,
    z: 0.2,
    radius: 2.15,
    onInteract() {
      playSfx('organ');
      playSfx('chime');
      triggerAtmospherePulse({ color: 0xfef08a, intensity: 4.5, x: 11.4, y: 4.2, z: -1.0 });
      acousticTimer = 0.0;
      notify('✦ 清越的击掌声化作金色声浪荡向星穹拱顶，远端管风琴音管应声共振，仿佛重现开学典礼千人屏息的庄严一瞬……', 4800);
    },
  });

  // ==========================================================================
  // 【阶段 5：检查】每帧昼夜天气联动动画与零泄漏资源回收
  // ==========================================================================

  function update(dt, elapsed, env) {
    const clampDt = Math.min(dt || 0.016, 0.08);
    const dusk = env?.duskFactor || 0;
    const night = env?.nightFactor || 0;
    const sun = env?.sunFactor || 0;
    const wind = env?.windStrength || 0.25;
    const lightning = env?.lightningFlash || 0;
    const px = env?.playerX || 0;
    const pz = env?.playerZ || 0;

    // 1. 彩窗与中央玫瑰窗实时响应昼夜与雷闪
    for (let i = 0; i < gothicWindows.length; i++) {
      gothicWindows[i].update(elapsed, env);
    }
    roseWindow.update(elapsed, env);

    // 2. 地面传送门与微交互标记呼吸旋转
    for (let i = 0; i < portalBuild.markers.length; i++) {
      portalBuild.markers[i].update(elapsed);
    }
    for (let i = 0; i < interMarkers.length; i++) {
      interMarkers[i].update(elapsed);
    }

    // 3. 4 盏巨型魔晶吊灯动画 + 盛典齐明模式平滑过渡
    const targetCeremony = ceremonyBright ? 1.0 : 0.0;
    ceremonyBlend += (targetCeremony - ceremonyBlend) * (1 - Math.exp(-clampDt * 4.5));
    const nightBoost = 1.0 + night * 0.28 + dusk * 0.14;

    for (let i = 0; i < chandeliers.length; i++) {
      const c = chandeliers[i];
      c.handle.update(elapsed);
      c.core.rotation.y = elapsed * (1.2 + ceremonyBlend * 2.2) + c.phase;
      c.core.scale.setScalar(1.0 + Math.sin(elapsed * 3.5 + c.phase) * 0.06 + ceremonyBlend * 0.24);
      c.haloWarmMat.opacity = Math.min(0.95, (0.42 + ceremonyBlend * 0.48) * nightBoost);
      c.haloIceMat.opacity = Math.min(0.95, 0.28 + ceremonyBlend * 0.56 + holoProgress * 0.22);
    }
    chandelierCrystalMat.emissiveIntensity = 0.65 + ceremonyBlend * 1.65 + lightning * 1.2;

    // 机械灯控拉杆扳动动画
    const targetLeverZ = ceremonyBright ? -0.54 : 0.52;
    leverPivot.rotation.z += (targetLeverZ - leverPivot.rotation.z) * (1 - Math.exp(-clampDt * 9.0));
    leverKnobMat.emissive.setHex(ceremonyBright ? 0x38bdf8 : 0xf59e0b);
    leverKnobMat.emissiveIntensity = 0.85 + ceremonyBlend * 1.45 + Math.sin(elapsed * 4.2) * 0.18;
    leverHaloMat.color.setHex(ceremonyBright ? 0x7dd3fc : 0xfde68a);
    leverHaloMat.opacity = 0.35 + ceremonyBlend * 0.45 + Math.sin(elapsed * 3.4) * 0.08;

    // 盛典双色光雨粒子流（从 4 盏吊灯下方漫天飘洒）
    lightRainPoints.visible = ceremonyBlend > 0.02;
    if (lightRainPoints.visible) {
      lightRainMat.opacity = ceremonyBlend * 0.9;
      const rArr = lightRainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        const rd = rainData[i];
        rd.y -= rd.vy * clampDt;
        if (rd.y < 0.2) {
          rd.y = 7.6 + (i % 7) * 0.15;
        }
        const bx = chandelierXs[rd.chIdx];
        rArr[i * 3] = bx + rd.offsetX + Math.sin(elapsed * 1.9 + rd.sway) * 0.26;
        rArr[i * 3 + 1] = rd.y;
        rArr[i * 3 + 2] = -1.6 + rd.offsetZ + Math.cos(elapsed * 1.6 + rd.sway) * 0.22;
      }
      lightRainGeo.attributes.position.needsUpdate = true;
    }

    // 4. 《七座山》苍穹星图 3D 全息投影展开/收束与动态旋转
    const targetHolo = holoActive ? 1.0 : 0.0;
    holoProgress += (targetHolo - holoProgress) * (1 - Math.exp(-clampDt * 2.8));
    holoRoot.visible = holoProgress > 0.01;

    // 讲坛核心水晶旋转与聚能光束
    podiumCrystal.rotation.y = elapsed * (1.1 + holoProgress * 3.2);
    podiumCrystal.position.y = 0.82 + Math.sin(elapsed * 2.8) * 0.035;
    podiumCrystalMat.emissiveIntensity = 0.75 + holoProgress * 2.15 + Math.sin(elapsed * 4.0) * 0.14;
    crystalBeam.visible = holoProgress > 0.02;
    crystalBeamMat.opacity = holoProgress * (0.28 + 0.08 * Math.sin(elapsed * 6.0));
    holoBlueLight.intensity = 0.42 + holoProgress * 4.8 + ceremonyBlend * 0.85;

    // 巨幅壁画辉度与全息投影共鸣
    muralMat.emissiveIntensity = 0.34 + dusk * 0.18 + night * 0.28 + holoProgress * 0.52 + lightning * 0.5;

    if (holoRoot.visible) {
      const easeScale = Math.min(1.0, holoProgress * 1.06);
      holoRoot.scale.setScalar(0.18 + easeScale * 0.82);
      holoRoot.position.y = 3.75 + easeScale * 0.92 + Math.sin(elapsed * 1.4) * 0.08;

      holoBaseDisc.rotation.z = elapsed * 0.45;
      holoBaseDiscMat.opacity = holoProgress * 0.62;
      holoPillar.setState(0x38bdf8, holoProgress * 0.28, elapsed);

      // 七座冰雪巨峰缓缓共转与错峰拔起
      mountainGroup.rotation.y = elapsed * 0.24;
      for (let i = 0; i < holoPeaks.length; i++) {
        const hp = holoPeaks[i];
        const localP = THREE.MathUtils.clamp((holoProgress - hp.delay * 0.4) / 0.68, 0.02, 1.0);
        hp.group.scale.set(1.0, localP, 1.0);
      }

      // 3 层嵌套香槟金星轨旋转
      for (let i = 0; i < holoRings.length; i++) {
        const hr = holoRings[i];
        hr.mesh.rotation.x = hr.baseRx + Math.sin(elapsed * 0.7 + i) * 0.08;
        hr.mesh.rotation.y = elapsed * hr.speed;
        hr.mesh.rotation.z = hr.baseRz + elapsed * hr.speed * 0.35;
      }

      // 7 颗悬浮星辰随七峰同步优雅绕转
      const mRot = mountainGroup.rotation.y;
      const cosR = Math.cos(mRot);
      const sinR = Math.sin(mRot);
      for (let i = 0; i < holoStars.length; i++) {
        const hs = holoStars[i];
        const rx = hs.baseX * cosR + hs.baseZ * sinR;
        const rz = -hs.baseX * sinR + hs.baseZ * cosR;
        hs.mesh.position.set(rx, hs.baseY + Math.sin(elapsed * 3.1 + hs.phase) * 0.14, rz);
      }

      // 100 粒星屑螺旋上升流
      spiralMat.opacity = holoProgress * 0.92;
      const sArr = spiralGeo.attributes.position.array;
      for (let i = 0; i < spiralCount; i++) {
        const sd = spiralData[i];
        sd.angle += sd.speed * clampDt;
        sd.h += sd.rise * clampDt;
        if (sd.h > 3.1) sd.h = -1.45;
        const taper = 1.0 - (sd.h + 1.45) * 0.08;
        sArr[i * 3] = Math.cos(sd.angle) * sd.rad * taper;
        sArr[i * 3 + 1] = sd.h;
        sArr[i * 3 + 2] = Math.sin(sd.angle) * sd.rad * taper;
      }
      spiralGeo.attributes.position.needsUpdate = true;
    }

    // 5. 高台 4 座黄铜圣火烛台摇曳动画与高台暖光
    let avgFlicker = 0;
    for (let i = 0; i < brazierFlames.length; i++) {
      const bf = brazierFlames[i];
      const f = 0.88 + 0.18 * Math.sin(elapsed * 11.2 + bf.phase) + 0.08 * Math.cos(elapsed * 16.4 + bf.phase);
      avgFlicker += f;
      bf.fOut.scale.set(0.92 + 0.12 * Math.sin(elapsed * 9.5 + bf.phase), f * (1.0 + ceremonyBlend * 0.25), 0.92);
      bf.fIn.scale.set(0.95, f * 1.08, 0.95);
      bf.fHaloMat.opacity = Math.min(0.95, (0.48 + night * 0.22 + ceremonyBlend * 0.22) * f);
    }
    stageWarmLight.intensity = (1.85 + dusk * 0.45 + night * 0.55 + ceremonyBlend * 1.1) * (avgFlicker / brazierFlames.length);

    // 6. 荣誉名录浮光、鹅毛笔悬浮与地面魔纹距离感应
    if (honorFlashTimer > 0) {
      honorFlashTimer = Math.max(0, honorFlashTimer - clampDt);
    }
    const hGlow = honorFlashTimer / 1.65;
    honorBookMat.emissiveIntensity = 0.08 + hGlow * 0.95;
    honorGlowMat.opacity = hGlow * 0.78;
    quillGroup.position.y = 1.62 + Math.sin(elapsed * 2.8) * 0.06 + hGlow * 0.16;
    quillGroup.rotation.y = elapsed * (0.65 + hGlow * 4.5);

    const distToStage = Math.hypot(px, pz - 0.2);
    const nearBoost = THREE.MathUtils.clamp(1.0 - distToStage / 6.0, 0, 1);
    floorDecalMat.opacity = 0.32 + nearBoost * 0.34 + holoProgress * 0.24 + Math.sin(elapsed * 2.2) * 0.06;
    floorDecal.rotation.z = elapsed * 0.12;

    // 7. 观礼席声波光环扩散与管风琴共鸣
    if (acousticTimer >= 0 && acousticTimer < 3.6) {
      acousticTimer += clampDt;
      let anyVisible = false;
      for (let i = 0; i < acousticRings.length; i++) {
        const ar = acousticRings[i];
        const t = acousticTimer - ar.delay;
        if (t > 0 && t < 2.2) {
          anyVisible = true;
          const p = t / 2.2;
          ar.mesh.visible = true;
          ar.mesh.scale.setScalar(0.55 + p * 8.6);
          ar.mesh.position.set(11.4 - p * 4.2, 2.1 + p * 4.8, -0.6 - p * 3.2);
          ar.mat.opacity = Math.sin(p * Math.PI) * 0.72;
        } else {
          ar.mesh.visible = false;
        }
      }
      organPipesMat.emissiveIntensity = anyVisible ? 0.08 + Math.sin(acousticTimer * 5.0) * 0.32 + 0.38 : 0.08;
    } else if (acousticTimer >= 3.6) {
      acousticTimer = -10;
      acousticRings.forEach((ar) => { ar.mesh.visible = false; });
      organPipesMat.emissiveIntensity = 0.08;
    }

    // 8. 挂旗、丝绒垂幕微风轻曳与穹顶星尘漂浮
    const swayAmp = 0.025 + wind * 0.045;
    for (let i = 0; i < hangingBanners.length; i++) {
      const hb = hangingBanners[i];
      hb.mesh.rotation.x = Math.sin(elapsed * 1.7 + hb.phase) * swayAmp;
    }
    for (let i = 0; i < curtainMeshes.length; i++) {
      const cm = curtainMeshes[i];
      cm.mesh.rotation.y = cm.baseRotY + Math.sin(elapsed * 1.1 + cm.phase) * swayAmp * 0.7;
    }

    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const dm = dustMeta[i];
      dArr[i * 3] = dm.baseX + Math.sin(elapsed * dm.speed + dm.phase) * 0.55;
      dArr[i * 3 + 1] = dm.baseY + Math.cos(elapsed * dm.speed * 0.8 + dm.phase) * 0.38;
      dArr[i * 3 + 2] = dm.baseZ + Math.sin(elapsed * 0.5 + dm.phase) * 0.32;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.42 + sun * 0.14 + dusk * 0.22 + night * 0.26 + ceremonyBlend * 0.16;
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    portals: portalBuild.portals,
    spawns: portalBuild.spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["auditorium"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["auditorium"] = {
  far: (function(){
'use strict';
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
function enhanceFar(THREE, ctx, built) {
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

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * js/world3d/layers/auditorium/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 皇家星穹大礼堂 (auditorium) — 近景框景与中景建筑精修层（Near Layer）
 *
 * 设计铁律（严格零 import，零新增 PointLight，纯 LF，全资源由 H.createTracker() 回收）：
 *   1. R2 前景电影级框景（z = 5.12 > walkBounds.maxZ = 3.0，中轴 12.2m 视野 100% 通透）：
 *      - 三跨连续皇家哥特雕花石拱廊（H.createExtrudedGothicArch）与双联雪瓷柱头，无缝衔接基底 z=5.2 檐口；
 *      - 垂坠香槟金穗边皇家蓝丝绒帷幕与上拱角束腰垂幔（H.createDrapedFabricBanner），四机位零挡镜。
 *   2. R3 中景主殿柱廊与彩窗解积木化：
 *      - 左右侧墙增补 6 扇高耸哥特彩窗拱肋（H.createExtrudedGothicArch · tracery: true, stainedGlass: true, glassTheme: 'cobalt'）；
 *      - 后壁 6 扇高窗增补立体斜角哥特窗肋（tracery: true, stainedGlass: false 保留远景透视）+ 2 处翼端钴蓝盲彩窗 + 中央圣龛巨型凯旋哥特拱；
 *      - 全场 8 根主石柱、6 根包厢托柱、二层阳台腰带与中央半圆三阶讲台增补 PBR 浮雕柱础、齿饰檐口与金线浮雕收边。
 *   3. R4 地坪大理石镜影与全量接触阴影：
 *      - 红毯两侧点缀克制抛光雪瓷大理石微镜面（H.createWetPuddleMirror，室内零雨涟漪高殿堂光感）与金铜压毯收边；
 *      - 为基底与新增石柱、讲台、讲坛、圣火烛台、花瓶、拉杆座、荣誉讲架、观礼席阶梯与前景拱柱全量铺设 H.createContactShadowDecal。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'auditorium_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -20,
    maxX: 20,
    minZ: -2.8,
    maxZ: 3.0,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 2.1），精准对齐基底 z=5.20 檐口横梁
  const frontArchZ = Math.max((walkBounds.maxZ || 3.0) + 2.12, 5.12);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  // =========================================================================
  // 共享雪瓷 / 皇家深蓝 / 香槟星金 PBR 浮雕材质库
  // =========================================================================
  const mats = {
    porcelainRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf2fc,
      ...(ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.03 } : {}),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.56,
      metalness: 0.06,
    })),
    porcelainTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6e3f4,
      ...(ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.036 } : {}),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.52,
      metalness: 0.08,
    })),
    marblePolished: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7ff,
      ...(marbleBump ? { bumpMap: marbleBump, bumpScale: 0.02 } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.24,
      metalness: 0.09,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f7,
      ...(marbleBump ? { bumpMap: marbleBump, bumpScale: 0.024 } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.32,
      metalness: 0.08,
    })),
    royalFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1641a6,
      ...(ashlarBump ? { bumpMap: cloneRepeatMap(ashlarBump, 14, 1), bumpScale: 0.018 } : {}),
      roughness: 0.44,
      metalness: 0.22,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36b,
      roughness: 0.24,
      metalness: 0.88,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f6934,
      roughness: 0.36,
      metalness: 0.82,
    })),
  };

  const gothicArches = [];
  const swayingFabrics = [];
  const marbleMirrors = [];
  const contactShadows = [];

  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.010, rotY = 0, color = 0x0d1629 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // =========================================================================
  // 一、R2 前景电影级框景（z = 5.12，中央 12.2m 主仪典通道 100% 通透）
  //     三跨皇家哥特雕花石拱 + 双联雪瓷壁柱 + 垂坠香槟金穗边皇家蓝丝绒垂幔
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'auditorium_foreground_proscenium';
  group.add(fgGroup);

  // 中央主跨 width=12.2 (净口 ±6.10m，完整让出 hero/near/props/far 四机位视线)，双侧翼跨 width=12.2
  const fgArchSpecs = [
    { x: -13.44, width: 12.2 },
    { x: 0.0,    width: 12.2 },
    { x: 13.44,  width: 12.2 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 10.15,
      frameWidth: 0.62,
      depth: 0.64,
      springRatio: 0.64,
      color: 0xebf3ff,
      accentColor: 0xe6c36b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // 前景双联石柱接缝处精雕雪瓷壁柱、鎏金柱头与菱星拱肩徽饰（x = ±6.72, ±20.16）
  const coupledPierXs = [-20.16, -6.72, 6.72, 20.16];
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.56, 0.34, 0.92));
  const pierShaftGeo = tracker.geo(new THREE.BoxGeometry(0.24, 6.25, 0.82));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.58, 0.28, 0.92));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.64, 0.08, 0.96));
  const pierCrownGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const pBase = new THREE.Mesh(pierBaseGeo, mats.marblePlinth);
    pBase.position.set(px, 0.17, frontArchZ);
    const pShaft = new THREE.Mesh(pierShaftGeo, mats.marblePolished);
    pShaft.position.set(px, 3.42, frontArchZ);
    const pCap = new THREE.Mesh(pierCapGeo, mats.porcelainTrim);
    pCap.position.set(px, 6.52, frontArchZ);
    const pGold = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    pGold.position.set(px, 6.70, frontArchZ);
    const pGem = new THREE.Mesh(pierCrownGemGeo, mats.champagneGold);
    pGem.scale.set(0.85, 1.45, 0.48);
    pGem.position.set(px, 8.65, frontArchZ + 0.42);
    fgGroup.add(pBase, pShaft, pCap, pGold, pGem);
  }

  // 前景拱顶连续皇家蓝金浮雕檐带（与基底 z=5.20 y=10.35 檐口严密扣合）
  const fgBlueBelt = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(44.8, 0.34, 0.78)),
    mats.royalFrieze
  );
  fgBlueBelt.position.set(0, 10.12, frontArchZ);
  const fgGoldLip = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(45.0, 0.08, 0.86)),
    mats.champagneGold
  );
  fgGoldLip.position.set(0, 9.93, frontArchZ);
  fgGroup.add(fgBlueBelt, fgGoldLip);

  // 前景皇家蓝丝绒垂幔（紧贴双联石柱内/外侧，左右收束框景，绝不侵入 ±4.9m 中轴通道）
  const fgCurtainZ = frontArchZ - 0.54; // z = 4.58
  const fgCurtainSpecs = [
    { x: -19.05, w: 1.04, side: -1, phase: 0.3 },
    { x: -7.82,  w: 1.06, side: 1,  phase: 1.1 },
    { x: -5.66,  w: 1.04, side: -1, phase: 1.9 }, // hero 左侧主框景垂幔（内缘 -5.14m）
    { x:  5.66,  w: 1.04, side: 1,  phase: 2.7 }, // hero 右侧主框景垂幔（内缘 +5.14m）
    { x:  7.82,  w: 1.06, side: -1, phase: 3.5 },
    { x:  19.05, w: 1.04, side: 1,  phase: 4.3 },
  ];
  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.30, 0.028, 8, 18));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.28, 8));

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cc = fgCurtainSpecs[i];
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 6.35,
      primaryColor: '#12388f',
      accentColor: '#e6c36b',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.15,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    drape.position.set(cc.x, 3.48, fgCurtainZ);
    fgGroup.add(drape);
    registerFabric(drape, cc.phase, 0.55);

    // 香槟金束腰环与流苏坠饰
    const tieRing = new THREE.Mesh(tieRingGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.24, 0.56, 1.0);
    tieRing.position.set(cc.x, 2.72, fgCurtainZ + 0.04);
    const tassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tassel.position.set(cc.x - cc.side * 0.36, 2.50, fgCurtainZ + 0.08);
    fgGroup.add(tieRing, tassel);
  }

  // 上拱角皇家蓝鎏金穗边斜垂幔（轻柔修饰左上/右上主拱角，绝不挡中央吊灯与高穹顶）
  [-13.44, 0.0, 13.44].forEach((bayX, bi) => {
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.95,
        height: 0.88,
        primaryColor: '#12388f',
        accentColor: '#e6c36b',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.09,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * 4.85, 7.62, frontArchZ - 0.48);
      swag.rotation.z = side * 0.46;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.5 + (side > 0 ? 0.8 : 0.0), 0.32);
    });
  });

  // =========================================================================
  // 二、R3 中景主殿柱廊、哥特彩窗拱肋与仪典台基解积木化
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'auditorium_midground_architecture';
  group.add(midGroup);

  // 2.1 左右侧墙 6 扇高耸钴蓝哥特彩窗拱肋（tracery: true, stainedGlass: true, glassTheme: 'cobalt'）
  //     精确错开西侧双门（z=1.0, z=-1.65）与东侧门（z=0.4），让侧墙从单调灰壁升级为宏伟圣堂彩窗廊！
  const sideWindowSpecs = [
    { x: -21.62, z: -7.1, ry:  Math.PI * 0.5, y: 4.15, w: 2.35, h: 5.75 },
    { x: -21.62, z: -4.1, ry:  Math.PI * 0.5, y: 4.15, w: 2.35, h: 5.75 },
    { x: -21.62, z:  3.1, ry:  Math.PI * 0.5, y: 4.15, w: 2.25, h: 5.55 },
    { x:  21.62, z: -7.1, ry: -Math.PI * 0.5, y: 4.15, w: 2.35, h: 5.75 },
    { x:  21.62, z: -4.1, ry: -Math.PI * 0.5, y: 4.15, w: 2.35, h: 5.75 },
    { x:  21.62, z:  3.1, ry: -Math.PI * 0.5, y: 4.15, w: 2.25, h: 5.55 },
  ];
  for (let i = 0; i < sideWindowSpecs.length; i++) {
    const sw = sideWindowSpecs[i];
    const sArch = H.createExtrudedGothicArch(tracker, {
      width: sw.w,
      height: sw.h,
      frameWidth: 0.24,
      depth: 0.26,
      springRatio: 0.56,
      color: 0xe6effa,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cobalt',
      pillarBases: true,
      withShadow: false,
    });
    sArch.position.set(sw.x, sw.y, sw.z);
    sArch.rotation.y = sw.ry;
    midGroup.add(sArch);
    gothicArches.push(sArch);
  }

  // 2.2 后壁 6 扇高窗增补斜角哥特窗框与四叶草石肋（stainedGlass: false 完美透出 far.js 圣堂星穹远景！）
  const rearWinArchSpecs = [
    { x: -16.8, y: 5.38, w: 2.32, h: 5.52 },
    { x: -11.6, y: 5.28, w: 2.42, h: 5.88 },
    { x: -6.8,  y: 5.32, w: 2.42, h: 5.96 },
    { x:  6.8,  y: 5.32, w: 2.42, h: 5.96 },
    { x:  11.6, y: 5.28, w: 2.42, h: 5.88 },
    { x:  16.8, y: 5.38, w: 2.32, h: 5.52 },
  ];
  for (let i = 0; i < rearWinArchSpecs.length; i++) {
    const rw = rearWinArchSpecs[i];
    const rArch = H.createExtrudedGothicArch(tracker, {
      width: rw.w,
      height: rw.h,
      frameWidth: 0.20,
      depth: 0.24,
      springRatio: 0.55,
      color: 0xe4edf8,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    rArch.position.set(rw.x, rw.y, -10.08);
    midGroup.add(rArch);
    gothicArches.push(rArch);

    // 雕花雪瓷窗台滴水线与鎏金托沿
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w + 0.62, 0.14, 0.36)),
      mats.porcelainTrim
    );
    sill.position.set(rw.x, rw.y - 0.08, -10.06);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w + 0.68, 0.04, 0.39)),
      mats.champagneGold
    );
    sillGold.position.set(rw.x, rw.y - 0.16, -10.05);
    midGroup.add(sill, sillGold);
  }

  // 2.3 后壁左右翼端（管风琴下方空墙段 x=±19.6）增补 2 扇钴蓝彩窗壁龛
  [-19.6, 19.6].forEach((ex) => {
    const endArch = H.createExtrudedGothicArch(tracker, {
      width: 1.95,
      height: 4.35,
      frameWidth: 0.20,
      depth: 0.22,
      springRatio: 0.58,
      color: 0xe2ecf8,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cobalt',
      pillarBases: true,
      withShadow: false,
    });
    endArch.position.set(ex, 0.85, -10.22);
    midGroup.add(endArch);
    gothicArches.push(endArch);
  });

  // 2.4 中央圣龛凯旋巨型哥特尖拱（围绕《七座山》壁画与巨型玫瑰彩窗，彻底赋予圣坛殿堂仪式纵深）
  const apseTriumphalArch = H.createExtrudedGothicArch(tracker, {
    width: 9.45,
    height: 12.65,
    frameWidth: 0.46,
    depth: 0.48,
    springRatio: 0.66,
    color: 0xeef5ff,
    accentColor: 0xe6c36b,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  apseTriumphalArch.position.set(0, 0.84, -9.68);
  midGroup.add(apseTriumphalArch);
  gothicArches.push(apseTriumphalArch);

  // 2.5 全场 8 根后壁哥特大石柱与 6 根包厢托柱：八角雕饰柱础、鎏金双腰环与垂直棱肋解积木化
  const mainPillarXs = [-19.2, -14.2, -9.2, -4.8, 4.8, 9.2, 14.2, 19.2];
  const plinthProfile = [
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.76, 0.16),
    new THREE.Vector2(0.66, 0.30),
    new THREE.Vector2(0.60, 0.56),
    new THREE.Vector2(0.50, 0.78),
  ];
  const carvedPlinthGeo = tracker.geo(new THREE.LatheGeometry(plinthProfile, 8));
  const collarGoldGeo = tracker.geo(new THREE.TorusGeometry(0.52, 0.042, 8, 20));
  const fluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.056, 9.2, 7));

  for (let i = 0; i < mainPillarXs.length; i++) {
    const px = mainPillarXs[i];
    const pl = new THREE.Mesh(carvedPlinthGeo, mats.marblePlinth);
    pl.position.set(px, 0, -9.4);
    pl.rotation.y = Math.PI / 8;

    const g1 = new THREE.Mesh(collarGoldGeo, mats.champagneGold);
    g1.rotation.x = Math.PI * 0.5;
    g1.position.set(px, 0.80, -9.4);

    const g2 = new THREE.Mesh(collarGoldGeo, mats.champagneGold);
    g2.rotation.x = Math.PI * 0.5;
    g2.scale.setScalar(0.92);
    g2.position.set(px, 5.18, -9.4);

    // 柱身前侧 3 道垂直哥特石肋
    for (let r = -1; r <= 1; r++) {
      const ang = r * 0.52;
      const rib = new THREE.Mesh(fluteRibGeo, mats.porcelainRelief);
      rib.position.set(px + Math.sin(ang) * 0.44, 5.45, -9.4 + Math.cos(ang) * 0.44);
      midGroup.add(rib);
    }
    midGroup.add(pl, g1, g2);
  }

  // 二层歌剧包厢 6 根托柱柱础与柱头雕饰 + 阳台金线浮雕腰带与齿饰檐口
  const balColXs = [-17.8, -12.4, -7.0, 7.0, 12.4, 17.8];
  const balPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.42, 0.36, 8));
  const balGoldGeo = tracker.geo(new THREE.TorusGeometry(0.31, 0.032, 8, 16));
  for (let i = 0; i < balColXs.length; i++) {
    const bx = balColXs[i];
    const bp = new THREE.Mesh(balPlinthGeo, mats.marblePlinth);
    bp.position.set(bx, 0.18, -7.55);
    const bgBot = new THREE.Mesh(balGoldGeo, mats.champagneGold);
    bgBot.rotation.x = Math.PI * 0.5;
    bgBot.position.set(bx, 0.38, -7.55);
    const bgTop = new THREE.Mesh(balGoldGeo, mats.champagneGold);
    bgTop.rotation.x = Math.PI * 0.5;
    bgTop.position.set(bx, 4.78, -7.55);
    midGroup.add(bp, bgBot, bgTop);
  }

  // 二层包厢前缘皇家蓝金浮雕腰带 + 哥特齿饰（InstancedMesh）
  [-12.4, 12.4].forEach((bx) => {
    const friezeBlue = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(12.24, 0.18, 0.12)),
      mats.royalFrieze
    );
    friezeBlue.position.set(bx, 5.14, -7.36);
    const friezeGoldLow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(12.30, 0.045, 0.16)),
      mats.champagneGold
    );
    friezeGoldLow.position.set(bx, 5.02, -7.35);
    midGroup.add(friezeBlue, friezeGoldLow);
  });

  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.16));
    const dentilCoords = [];
    [-12.4, 12.4].forEach((bx) => {
      for (let ox = -5.8; ox <= 5.81; ox += 0.58) {
        dentilCoords.push([bx + ox, 4.88, -7.36]);
      }
    });
    for (let dx = -21.0; dx <= 21.01; dx += 0.72) {
      dentilCoords.push([dx, 10.16, -10.12]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.porcelainTrim, dentilCoords.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilCoords.length; i++) {
      const [dx, dy, dz] = dentilCoords[i];
      dummy.position.set(dx, dy, dz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2.6 中央仪典台基石阶收边与雪瓷鎏金仪仗短柱（紧贴半径 3.35m 三级石阶外沿）
  const stageRingSpecs = [
    { r: 3.43, y: 0.03 },
    { r: 3.03, y: 0.30 },
    { r: 2.63, y: 0.58 },
  ];
  for (let i = 0; i < stageRingSpecs.length; i++) {
    const sr = stageRingSpecs[i];
    const blueFillet = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(sr.r, 0.026, 8, 44)),
      mats.royalFrieze
    );
    blueFillet.rotation.x = Math.PI * 0.5;
    blueFillet.position.set(0, sr.y, -4.6);
    midGroup.add(blueFillet);
  }

  // 高台阶梯左右仪典雪瓷短护柱（x = ±3.28, z = -3.02，与讲台阶弧精准呼应，不挡通道）
  const bollardProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.20, 0.14),
    new THREE.Vector2(0.14, 0.24),
    new THREE.Vector2(0.12, 0.76),
    new THREE.Vector2(0.18, 0.86),
    new THREE.Vector2(0.15, 0.94),
    new THREE.Vector2(0.002, 0.98),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 12));
  const bollardFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.10, 0));
  [-3.28, 3.28].forEach((bx) => {
    const bol = new THREE.Mesh(bollardGeo, mats.marblePolished);
    bol.position.set(bx, 0, -3.02);
    bol.castShadow = true;
    const fin = new THREE.Mesh(bollardFinialGeo, mats.champagneGold);
    fin.scale.set(0.82, 1.35, 0.82);
    fin.position.set(bx, 1.08, -3.02);
    midGroup.add(bol, fin);
    addContactShadow(bx, -3.02, 0.82, 0.82, 0.40, { shape: 'oval', y: 0.011 });
  });

  // =========================================================================
  // 三、R4 地坪抛光大理石微镜影、金铜压毯收边与全量接触阴影
  // =========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'auditorium_floor_polish';
  group.add(floorGroup);

  // 3.1 雪瓷大理石地面克制抛光微镜面（高殿堂光感、室内零雨点涟漪、完全避开红毯与交互符印）
  const mirrorSpecs = [
    { x: -3.55, z: 2.55, rx: 1.55, rz: 0.62, ry:  0.04, op: 0.30, seed: 109 },
    { x:  3.55, z: 2.55, rx: 1.55, rz: 0.62, ry: -0.04, op: 0.30, seed: 211 },
    { x: -8.25, z: -2.35, rx: 1.85, rz: 0.58, ry:  0.03, op: 0.28, seed: 307 },
    { x:  8.45, z: -2.35, rx: 1.85, rz: 0.58, ry: -0.03, op: 0.28, seed: 409 },
    { x: -13.6, z: 2.58, rx: 1.75, rz: 0.58, ry: -0.02, op: 0.26, seed: 503 },
    { x:  13.6, z: 2.58, rx: 1.75, rz: 0.58, ry:  0.02, op: 0.26, seed: 607 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const mirror = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: 0xb9d6f4,
      opacity: ms.op,
      seed: ms.seed,
      ripples: false,
      alwaysRipple: false,
      y: 0.011,
    });
    mirror.position.set(ms.x, 0, ms.z);
    mirror.rotation.y = ms.ry;
    floorGroup.add(mirror);
    marbleMirrors.push(mirror);
  }

  // 3.2 皇家仪典红毯两侧金线压边条与低矮黄铜压毯杆（y <= 0.036m，绝不绊脚）
  const hTrimGeo = tracker.geo(new THREE.BoxGeometry(41.6, 0.024, 0.075));
  [-1.54, 1.94].forEach((tz) => {
    const trim = new THREE.Mesh(hTrimGeo, mats.champagneGold);
    trim.position.set(0, 0.014, tz);
    floorGroup.add(trim);
  });
  const vTrimGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.026, 8.2));
  [-2.12, 2.12].forEach((tx) => {
    const vTrim = new THREE.Mesh(vTrimGeo, mats.champagneGold);
    vTrim.position.set(tx, 0.015, -0.8);
    floorGroup.add(vTrim);
  });

  // 沿东西主仪典红毯每 3.6m 布置精致黄铜压毯圆杆与两端橡果尾饰（InstancedMesh）
  {
    const rodXs = [];
    for (let rx = -18.0; rx <= 18.01; rx += 3.6) {
      if (Math.abs(rx) < 2.6) continue; // 让出中央星穹魔纹圆徽与纵向红毯交叉口
      rodXs.push(Number(rx.toFixed(2)));
    }
    const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 3.58, 8));
    rodGeo.rotateX(Math.PI * 0.5);
    const finGeo = tracker.geo(new THREE.SphereGeometry(0.034, 8, 6));
    const rodInst = new THREE.InstancedMesh(rodGeo, mats.champagneGold, rodXs.length);
    const finInst = new THREE.InstancedMesh(finGeo, mats.antiqueBronze, rodXs.length * 2);
    const dummy = new THREE.Object3D();
    let fIdx = 0;
    for (let i = 0; i < rodXs.length; i++) {
      const rx = rodXs[i];
      dummy.position.set(rx, 0.026, 0.2);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rodInst.setMatrixAt(i, dummy.matrix);

      for (const ez of [-1.62, 2.02]) {
        dummy.position.set(rx, 0.028, ez);
        dummy.scale.set(1.0, 0.85, 1.35);
        dummy.updateMatrix();
        finInst.setMatrixAt(fIdx++, dummy.matrix);
      }
    }
    rodInst.instanceMatrix.needsUpdate = true;
    finInst.instanceMatrix.needsUpdate = true;
    floorGroup.add(rodInst, finInst);
  }

  // 3.3 全量接地接触阴影贴片（H.createContactShadowDecal）：覆盖全部基底与新增柱、台、架、席、炉、瓶！
  // (a) 中央三阶半圆讲台基座、台背延伸基座与高台首席讲坛底座（落于 y=0.852 高台顶面）
  addContactShadow(0, -4.6, 7.65, 7.65, 0.46, { shape: 'oval', y: 0.010 });
  addContactShadow(0, -6.3, 8.10, 4.40, 0.42, { shape: 'rect', y: 0.010 });
  addContactShadow(0, -3.55, 1.95, 1.45, 0.40, { shape: 'rect', y: 0.856 });

  // (b) 高台两侧 4 座黄铜圣火烛台 + 2 座基底雪瓷铃兰花瓶
  [[-4.2, -4.4], [-2.75, -3.55], [2.75, -3.55], [4.2, -4.4]].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 1.32, 1.32, 0.44, { shape: 'oval', y: 0.011 });
  });
  [-3.85, 3.85].forEach((vx) => {
    addContactShadow(vx, -2.55, 0.96, 0.96, 0.42, { shape: 'oval', y: 0.011 });
  });

  // (c) 荣誉名录陈列讲架 (6.2, -2.25) 与红绒灯控拉杆座 (-5.6, -0.05)
  addContactShadow(6.2, -2.25, 1.68, 1.38, 0.44, { shape: 'rect', y: 0.011 });
  addContactShadow(-5.6, -0.05, 1.46, 1.46, 0.44, { shape: 'oval', y: 0.011 });

  // (d) 全部 8 根后壁主哥特石柱 + 6 根二层包厢托柱
  for (let i = 0; i < mainPillarXs.length; i++) {
    addContactShadow(mainPillarXs[i], -9.4, 2.05, 2.05, 0.46, { shape: 'oval', y: 0.010 });
  }
  for (let i = 0; i < balColXs.length; i++) {
    addContactShadow(balColXs[i], -7.55, 1.38, 1.38, 0.42, { shape: 'oval', y: 0.010 });
  }

  // (e) 左右千座阶梯式观礼席前缘与内侧咬地接触阴影
  [-10.4, 10.4].forEach((sx) => {
    addContactShadow(sx, -3.52, 11.2, 0.88, 0.42, { shape: 'rect', y: 0.010 });
    const innerEdgeX = sx < 0 ? sx + 5.38 : sx - 5.38;
    addContactShadow(innerEdgeX, -6.05, 0.86, 5.4, 0.36, { shape: 'rect', y: 0.010 });
  });

  // (f) 基底前景双花坛墩 (±13.8, 4.7) 与新增前景双联石柱 (±6.72, ±20.16, z=5.12)
  [-13.8, 13.8].forEach((fx) => {
    addContactShadow(fx, 4.7, 1.48, 1.48, 0.42, { shape: 'rect', y: 0.010 });
  });
  for (let i = 0; i < coupledPierXs.length; i++) {
    addContactShadow(coupledPierXs[i], frontArchZ, 2.15, 1.52, 0.46, { shape: 'rect', y: 0.010 });
  }

  // (g) 东西主仪典红毯两侧连续分段柔影带 & 三座礼堂拱门门槛阴影
  for (let i = 0; i < 6; i++) {
    const segX = -17.0 + i * 6.8;
    addContactShadow(segX, -1.62, 7.1, 0.42, 0.28, { shape: 'rect', y: 0.008 });
    addContactShadow(segX, 2.02, 7.1, 0.42, 0.28, { shape: 'rect', y: 0.008 });
  }
  addContactShadow(-21.2, 1.0, 1.25, 3.2, 0.38, { shape: 'rect', y: 0.009 });
  addContactShadow(-21.2, -1.65, 1.25, 2.8, 0.38, { shape: 'rect', y: 0.009 });
  addContactShadow(21.2, 0.4, 1.25, 3.3, 0.38, { shape: 'rect', y: 0.009 });

  // =========================================================================
  // 零 GC 每帧动态联动 update(dt, elapsed, env) 与资源回收 dispose()
  // =========================================================================
  const indoorMirrorEnv = { duskFactor: 0, nightFactor: 0, rainIntensity: 0 };
  const draftEnv = { windStrength: 0.2 };
  let frameTick = 0;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.4;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0.4;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;

    // 1. 哥特彩窗拱肋（侧墙 & 翼端钴蓝彩窗）昼夜与雷电辉度响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 2. 前景皇家蓝丝绒垂幔室内轻风微拂（软渲染隔帧节流，首帧全量同步）
    const nFab = swayingFabrics.length;
    if (nFab > 0) {
      const baseDraft = 0.14 + wind * 0.32;
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < nFab; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(safeElapsed + item.phase, draftEnv);
      }
    }
    frameTick++;

    // 3. 抛光雪瓷大理石微镜面色温随昼夜融合（强制室内 rainIntensity=0 绝不冒雨滴涟漪）
    indoorMirrorEnv.duskFactor = duskF;
    indoorMirrorEnv.nightFactor = nightF;
    indoorMirrorEnv.rainIntensity = 0;
    for (let i = 0; i < marbleMirrors.length; i++) {
      marbleMirrors[i].update(safeElapsed, indoorMirrorEnv);
    }

    // 4. 接触阴影透明度随殿堂光照微调
    const shScale = 0.82 + 0.18 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shScale);
    }
  }

  function dispose() {
    gothicArches.length = 0;
    swayingFabrics.length = 0;
    marbleMirrors.length = 0;
    contactShadows.length = 0;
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
 * js/world3d/layers/auditorium/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 皇家星穹大礼堂 (auditorium) — 英雄级器物与礼典交互层（Props Layer）
 *
 * 设计铁律（严格零 import，零新增 PointLight，纯 LF，统一雪瓷冰白 × 皇家深蓝 × 香槟星金，严禁亮粉色块）：
 *   1. 1080p 审图可逆精修与原位替换（dispose() 100% 复原）：
 *      - 可逆隐藏基底 4 座黄铜圣火烛台硬圆锥焰，原位替换为精雕 LatheGeometry 双层暖金×冰青泪滴柔光焰；
 *      - 可逆隐藏基底 2 座雪瓷花瓶低模圆球铃兰与细杆，原位替换为高精 H.createLayeredFoliageCluster（frostBloom 冰白雪蓝）+ 3D 垂钟北极铃兰；
 *      - 可逆隐藏基底 4 盏魔晶吊灯 40 枚硬圆锥烛火，原位替换为精雕 LatheGeometry 泪滴柔光烛焰。
 *   2. R5 英雄级核心细致物品景（零新增 PointLight，全件必配 H.createContactShadowDecal）：
 *      - 悬浮星烛阵：24 组错落悬停的鎏金四角星托长烛（LatheGeometry 雕花烛身 + 冰青/暖金双层泪滴焰 + 柔光 Halo，缓慢起伏呼吸）；
 *      - 仪典讲台与星穹典籍组：4 座银蓝魔导礼灯柱（H.createCarvedLanternPost · withLight: false）、
 *        金狮鹫《圣阿斯拉建校星典》讲台与厚重精装书堆（H.createDetailedBookstack）、2 座巴洛克画框校徽/先贤星图画架（H.createOrnateFramePainting）；
 *      - 观礼席花饰柱列：6 座雪瓷高脚花瓶柱（LatheGeometry）+ 纯白/冰蓝礼典花簇（H.createLayeredFoliageCluster frostBloom）与香槟金绸缎带。
 *   3. R6 次级微细节与礼典仪式感：
 *      - 6 面皇家蓝金纹章廊旗（H.createDrapedFabricBanner）、毯边与阶前雪白冰蓝星穹花瓣与蓝漆烫金典礼节目单（H.createGroundScatterCluster）、
 *        前排观礼席遗留的 8 册烫金典礼流程册与 4 束白蓝铃兰胸花。
 *   4. R7 局部星穹圣光微尘（H.createSunbeamDustMotes）与零 GC 动态呼吸。
 *   5. R8 3 处呼应原著第二卷圣阿斯拉皇家礼堂仪典的克制 [E] 微交互（与基底全部交互/出口间距 >= 2.9m）。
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

/**
 * 程序化绘制：《圣阿斯拉建校星典》摊开双页烫金典籍贴图（512×384）
 */
function createFoundingCodexTexture(THREE, tracker) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  // 象牙羊皮纸双页摊开基底 + 中缝阴影
  const pg = ctx.createLinearGradient(0, 0, w, 0);
  pg.addColorStop(0.0, '#e5d9bc');
  pg.addColorStop(0.45, '#faf3e2');
  pg.addColorStop(0.5, '#b89f72');
  pg.addColorStop(0.55, '#faf3e2');
  pg.addColorStop(1.0, '#e4d5b6');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, w, h);

  // 皇家蓝金双线内框
  ctx.strokeStyle = '#c89b3c';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 18, 224, h - 36);
  ctx.strokeRect(272, 18, 224, h - 36);
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 26, 208, h - 52);
  ctx.strokeRect(280, 26, 208, h - 52);

  // 左页：星穹仪典校徽 + 七星弧图
  const lcx = 128;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(lcx, 108, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#d4aa4f';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(lcx, 108, 34, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 42 : 24;
    ctx.strokeStyle = i % 2 === 0 ? '#1d4ed8' : '#c89b3c';
    ctx.beginPath();
    ctx.moveTo(lcx, 108);
    ctx.lineTo(lcx + Math.cos(a) * len, 108 + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#0f2454';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CODEX ASTRALIS', lcx, 184);
  ctx.font = 'bold 15px "Microsoft YaHei", serif';
  ctx.fillStyle = '#1641a6';
  ctx.fillText('圣阿斯拉建校星典', lcx, 212);

  ctx.fillStyle = '#334155';
  ctx.font = '12px "Microsoft YaHei", serif';
  const leftLines = [
    '「以星穹为穹，以寒霜为镜」',
    '「十二岁初入圣堂之学子」',
    '「当敬真理、守仪礼、拓苍穹」',
    '— 创校七贤评议会 颁定',
  ];
  leftLines.forEach((line, i) => {
    ctx.fillText(line, lcx, 248 + i * 26);
  });

  // 右页：入学宣誓铭文与皇家蓝金火漆章
  const rcx = 384;
  ctx.fillStyle = '#14327c';
  ctx.font = 'bold 15px "Microsoft YaHei", serif';
  ctx.fillText('✦ 新生入学宣誓礼仪 ✦', rcx, 58);

  const rightLines = [
    '一、齐燃星烛 · 敬告先贤',
    '二、仰观星仪 · 铭记七峰',
    '三、分院授徽 · 水冰风火',
    '四、同修共进 · 不负星光',
    '· 首席寄语：安静而坚定地走',
  ];
  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  rightLines.forEach((line, i) => {
    ctx.fillText(line, 294, 96 + i * 32);
  });

  // 皇家深蓝火漆金印
  ctx.fillStyle = '#1658eb';
  ctx.beginPath(); ctx.arc(rcx, 304, 28, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(rcx, 304, 21, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('ASRA', rcx, 308);

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：圣阿斯拉皇家校徽挂画 / 先贤星图框艺术贴图（512×384）
 */
function createAcademyArtPlateTexture(THREE, tracker, variant = 'crest') {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a1942');
  bg.addColorStop(0.5, '#13317a');
  bg.addColorStop(1, '#091536');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 星海散点
  for (let i = 0; i < 64; i++) {
    const sx = 24 + ((i * 89) % (w - 48));
    const sy = 24 + ((i * 53) % (h - 48));
    ctx.fillStyle = i % 3 === 0 ? 'rgba(253, 230, 138, 0.82)' : 'rgba(186, 230, 253, 0.72)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 2.2 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#e6c36b';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const cx = w * 0.5;
  const cy = h * 0.46;

  if (variant === 'crest') {
    // 圣阿斯拉皇家星穹盾徽 + 八芒冰晶星 + 桂冠
    const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 135);
    halo.addColorStop(0, 'rgba(125, 211, 252, 0.42)');
    halo.addColorStop(0.55, 'rgba(22, 88, 235, 0.18)');
    halo.addColorStop(1, 'rgba(10, 25, 66, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(24, 24, w - 48, h - 48);

    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, 92, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 74, 0, Math.PI * 2); ctx.stroke();

    // 八芒冰晶星
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#eef6ff';
    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? 64 : 22;
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.fillText('圣阿斯拉魔法大学 · 皇家星穹院徽', cx, h - 54);
  } else {
    // 先贤星图仪观测图：倾斜黄道双环 + 七峰星位连线
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
    ctx.lineWidth = 2.2;
    [48, 86, 122].forEach((r, idx) => {
      ctx.beginPath();
      ctx.setLineDash(idx === 1 ? [8, 6] : []);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 0, 134, 46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(0.64);
    ctx.strokeStyle = '#fde68a';
    ctx.beginPath(); ctx.ellipse(0, 0, 122, 42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // 七颗列强主星位
    const stars = [
      [cx - 108, cy + 16], [cx - 70, cy - 26], [cx - 34, cy - 48],
      [cx, cy - 72], [cx + 38, cy - 44], [cx + 74, cy - 20], [cx + 112, cy + 20],
    ];
    ctx.strokeStyle = 'rgba(254, 240, 199, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    stars.forEach(([sx, sy], i) => { if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy); });
    ctx.stroke();
    stars.forEach(([sx, sy], i) => {
      ctx.fillStyle = i === 3 ? '#fde68a' : '#e0f2fe';
      ctx.beginPath(); ctx.arc(sx, sy, i === 3 ? 6.5 : 4.2, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.fillText('先贤穹顶星象图 · 苍穹观星志', cx, h - 54);
  }

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 1080p 纠偏专项：扫描基底 auditorium.js，可逆隐藏低模占位件并原位替换为高精度件
 *   1. 4 座圣火烛台硬圆锥焰 -> 原位换 LatheGeometry 暖金×冰青双层泪滴柔光焰
 *   2. 2 座基底雪瓷花瓶低模圆球铃兰 -> 原位换 H.createLayeredFoliageCluster (frostBloom 白蓝) + 3D 垂钟铃兰
 *   3. 4 盏魔晶吊灯 40 枚硬圆锥烛火 -> 原位换 LatheGeometry 精雕泪滴烛焰
 */
function upgradeBasePlaceholdersInPlace(THREE, tracker, H, worldTex, built, group) {
  const restorers = [];
  const replacedFlames = [];
  const replacedFoliage = [];

  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return { restorers, replacedFlames, replacedFoliage };
  }

  built.group.updateMatrixWorld(true);
  const tmpPos = new THREE.Vector3();

  // 共享精雕 LatheGeometry 双层泪滴火焰几何体
  const teardropOuterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.11, 0.09),
    new THREE.Vector2(0.125, 0.21),
    new THREE.Vector2(0.075, 0.38),
    new THREE.Vector2(0.025, 0.52),
    new THREE.Vector2(0.002, 0.58),
  ], 12));
  const teardropInnerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.02),
    new THREE.Vector2(0.068, 0.10),
    new THREE.Vector2(0.056, 0.24),
    new THREE.Vector2(0.018, 0.36),
    new THREE.Vector2(0.002, 0.40),
  ], 10));
  const tinyFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.03),
    new THREE.Vector2(0.028, 0.08),
    new THREE.Vector2(0.010, 0.135),
    new THREE.Vector2(0.002, 0.165),
  ], 8));

  const brazierOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffc86b,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const brazierInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const chandelierFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff0b8,
    transparent: true,
    opacity: 0.92,
  }));

  function hideReversibly(obj) {
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  const chandelierTargets = [];
  let flameIdx = 0;

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry) return;
    const gType = obj.geometry.type;
    const p = obj.geometry.parameters || {};
    obj.getWorldPosition(tmpPos);

    // 1. 基底 4 座圣火烛台硬圆锥焰（r≈0.18 h≈0.56 或 r≈0.10 h≈0.38, y≈2.72..2.78）
    if (
      gType === 'ConeGeometry' &&
      tmpPos.y > 2.55 &&
      tmpPos.y < 3.0 &&
      tmpPos.z < -3.2 &&
      tmpPos.z > -4.8 &&
      Math.abs(tmpPos.x) > 2.2 &&
      Math.abs(tmpPos.x) < 4.7
    ) {
      hideReversibly(obj);
      // 仅对每座烛台外焰位置做一次精雕双层泪滴焰替换，避免重复叠加
      if ((p.radius || 0) > 0.14) {
        const fg = new THREE.Group();
        fg.position.set(tmpPos.x, 2.50, tmpPos.z);
        const fOut = new THREE.Mesh(teardropOuterGeo, brazierOuterMat);
        const fIn = new THREE.Mesh(teardropInnerGeo, brazierInnerMat);
        fg.add(fOut, fIn);
        group.add(fg);
        replacedFlames.push({ group: fg, fOut, fIn, phase: flameIdx * 1.45, kind: 'brazier' });
        flameIdx++;
      }
      return;
    }

    // 2. 基底 4 盏魔晶吊灯 40 枚硬圆锥烛火（r≈0.045, h≈0.14, y≈8.65..8.85）
    if (
      gType === 'ConeGeometry' &&
      (p.radius || 0) < 0.06 &&
      (p.height || 0) > 0.10 &&
      (p.height || 0) < 0.18 &&
      tmpPos.y > 8.4 &&
      tmpPos.y < 9.1
    ) {
      hideReversibly(obj);
      chandelierTargets.push({ obj, wx: tmpPos.x, wy: tmpPos.y, wz: tmpPos.z });
      return;
    }

    // 3. 基底 2 座高台雪瓷花瓶（x = ±3.85, z = -2.55）顶部的低模圆球花与直杆
    if (
      Math.abs(Math.abs(tmpPos.x) - 3.85) < 0.35 &&
      Math.abs(tmpPos.z - (-2.55)) < 0.35 &&
      tmpPos.y > 0.76 &&
      tmpPos.y < 1.35 &&
      (gType === 'SphereGeometry' || (gType === 'CylinderGeometry' && (p.radiusTop || 0) < 0.03))
    ) {
      hideReversibly(obj);
    }
  });

  // 遍历结束后将 40 枚精雕泪滴烛焰挂载回对应吊灯本地组，随吊灯轻摆严格同轴零漂移，并在 dispose() 精准摘除
  for (let i = 0; i < chandelierTargets.length; i++) {
    const t = chandelierTargets[i];
    const fl = new THREE.Mesh(tinyFlameGeo, chandelierFlameMat);
    if (t.obj.parent) {
      fl.position.set(t.obj.position.x, t.obj.position.y - 0.07, t.obj.position.z);
      t.obj.parent.add(fl);
      restorers.push(() => { if (fl.parent) fl.parent.remove(fl); });
    } else {
      fl.position.set(t.wx, t.wy - 0.07, t.wz);
      group.add(fl);
    }
    replacedFlames.push({ mesh: fl, phase: flameIdx * 0.72, kind: 'chandelier' });
    flameIdx++;
  }

  // 在基底 2 座花瓶顶部原位换上高精白蓝北极铃兰花簇（纯雪白×冰蓝×银叶，严禁亮粉！）
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b6e68, roughness: 0.74 }));
  const lilyBellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4faff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.32,
    roughness: 0.18,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  }));
  const stamenMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  const bellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.09),
    new THREE.Vector2(0.025, 0.075),
    new THREE.Vector2(0.044, 0.035),
    new THREE.Vector2(0.062, 0.008),
    new THREE.Vector2(0.068, 0.0),
  ], 10));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.014, 6, 6));

  [-3.85, 3.85].forEach((vx, vIdx) => {
    const fg = new THREE.Group();
    fg.position.set(vx, 0.72, -2.55);

    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.76,
      height: 0.68,
      depth: 0.76,
      layers: 8,
      seed: 103 + vIdx * 41,
      color: 0xeef7ff,
      swayAmp: 0.035,
      withShadow: false,
    });
    fg.add(cluster);
    replacedFoliage.push(cluster);

    // 6 支垂钟 3D 白蓝北极铃兰弧形花枝
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + vIdx * 0.4;
      const rOut = 0.24;
      const stemH = 0.48 + (i % 2) * 0.12;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(a) * rOut * 0.45, stemH * 0.65, Math.sin(a) * rOut * 0.45),
        new THREE.Vector3(Math.cos(a) * rOut, stemH, Math.sin(a) * rOut),
        new THREE.Vector3(Math.cos(a) * (rOut + 0.06), stemH - 0.07, Math.sin(a) * (rOut + 0.06)),
      ]);
      const st = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 10, 0.009, 5, false)), stemMat);
      const bell = new THREE.Mesh(bellGeo, lilyBellMat);
      bell.position.set(Math.cos(a) * (rOut + 0.06), stemH - 0.15, Math.sin(a) * (rOut + 0.06));
      const sm = new THREE.Mesh(stamenGeo, stamenMat);
      sm.position.copy(bell.position);
      fg.add(st, bell, sm);
    }
    group.add(fg);
  });

  return { restorers, replacedFlames, replacedFoliage };
}

/**
 * R5 核心器物 ①：24 组悬浮星烛阵（LatheGeometry 雕花烛身 + 四角鎏金星托 + 双层柔光焰 + Halo，零 PointLight）
 */
function buildFloatingAstralCandles(THREE, tracker, worldTex, mats, group) {
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 共享 LatheGeometry 精雕长烛身与鎏金星托底碟
  const waxGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.056, 0.16),
    new THREE.Vector2(0.052, 0.56),
    new THREE.Vector2(0.064, 0.62),
    new THREE.Vector2(0.048, 0.66),
    new THREE.Vector2(0.002, 0.65),
  ], 10));
  const dishGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.14),
    new THREE.Vector2(0.036, -0.06),
    new THREE.Vector2(0.115, -0.01),
    new THREE.Vector2(0.135, 0.02),
    new THREE.Vector2(0.075, 0.01),
  ], 10));
  const starRayGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.34, 4));
  const dropCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));

  const flameOuterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.052, 0.055),
    new THREE.Vector2(0.046, 0.145),
    new THREE.Vector2(0.016, 0.245),
    new THREE.Vector2(0.002, 0.285),
  ], 9));
  const flameInnerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.01),
    new THREE.Vector2(0.028, 0.05),
    new THREE.Vector2(0.020, 0.13),
    new THREE.Vector2(0.002, 0.18),
  ], 8));

  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf5e6,
    emissive: new THREE.Color(0xffe4ad),
    emissiveIntensity: 0.16,
    roughness: 0.52,
  }));
  const dropCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcceeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const flameWarmOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd778,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const flameIceOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93d5ff,
    transparent: true,
    opacity: 0.84,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const flameCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.96,
  }));

  // 24 组错落星烛阵列（完全错开 4 盏吊灯 x=±3.8, ±10.5 z=-1.6 与全息模型 x∈[-3.3,3.3] z=-2.2）
  const candleSpecs = [
    // 内侧礼典弧阵（左右各 6 支，hero / near / far 三机位优雅可见）
    { x: -5.6, y: 4.95, z: -4.2, s: 1.06, ice: false },
    { x: -6.8, y: 5.85, z: -2.6, s: 0.96, ice: true },
    { x: -5.4, y: 5.35, z:  0.8, s: 1.02, ice: false },
    { x: -7.6, y: 6.45, z: -5.6, s: 0.92, ice: false },
    { x: -8.8, y: 5.20, z:  1.2, s: 0.98, ice: true },
    { x: -6.2, y: 6.85, z: -7.2, s: 1.05, ice: false },
    { x:  5.6, y: 5.05, z: -4.2, s: 1.06, ice: false },
    { x:  6.8, y: 5.75, z: -2.6, s: 0.96, ice: true },
    { x:  5.4, y: 5.45, z:  0.8, s: 1.02, ice: false },
    { x:  7.6, y: 6.35, z: -5.6, s: 0.92, ice: false },
    { x:  8.8, y: 5.30, z:  1.2, s: 0.98, ice: true },
    { x:  6.2, y: 6.95, z: -7.2, s: 1.05, ice: false },
    // 外翼长廊与圣龛星烛弧（左右各 6 支，拉满 44m 大礼堂广度与仰视纵深）
    { x: -12.6, y: 5.45, z: -4.5, s: 1.00, ice: false },
    { x: -14.4, y: 6.30, z: -2.4, s: 0.94, ice: true },
    { x: -13.2, y: 5.15, z:  1.4, s: 1.02, ice: false },
    { x: -16.4, y: 6.65, z: -5.4, s: 0.96, ice: false },
    { x: -17.2, y: 5.55, z:  0.6, s: 0.92, ice: true },
    { x: -4.5,  y: 7.45, z: -8.2, s: 1.08, ice: true },
    { x:  12.6, y: 5.55, z: -4.5, s: 1.00, ice: false },
    { x:  14.4, y: 6.20, z: -2.4, s: 0.94, ice: true },
    { x:  13.2, y: 5.25, z:  1.4, s: 1.02, ice: false },
    { x:  16.4, y: 6.55, z: -5.4, s: 0.96, ice: false },
    { x:  17.2, y: 5.45, z:  0.6, s: 0.92, ice: true },
    { x:  4.5,  y: 7.45, z: -8.2, s: 1.08, ice: true },
  ];

  const candleRig = new THREE.Group();
  candleRig.name = 'auditorium_floating_astral_candles';
  group.add(candleRig);

  const candles = [];
  for (let i = 0; i < candleSpecs.length; i++) {
    const sp = candleSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(sp.x, sp.y, sp.z);
    cg.scale.setScalar(sp.s);

    const dish = new THREE.Mesh(dishGeo, mats.gold);
    const wax = new THREE.Mesh(waxGeo, waxMat);
    const drop = new THREE.Mesh(dropCrystalGeo, dropCrystalMat);
    drop.scale.set(0.68, 1.72, 0.68);
    drop.position.y = -0.22;
    cg.add(dish, wax, drop);

    // 呼应 auditorium_far.webp 的四角鎏金星托星芒
    for (let r = 0; r < 4; r++) {
      const ray = new THREE.Mesh(starRayGeo, mats.gold);
      const a = (r / 4) * Math.PI * 2;
      ray.position.set(Math.cos(a) * 0.20, -0.02, Math.sin(a) * 0.20);
      ray.rotation.z = -Math.cos(a) * Math.PI * 0.5;
      ray.rotation.x = Math.sin(a) * Math.PI * 0.5;
      cg.add(ray);
    }

    const fOut = new THREE.Mesh(flameOuterGeo, sp.ice ? flameIceOuterMat : flameWarmOuterMat);
    fOut.position.y = 0.65;
    const fIn = new THREE.Mesh(flameInnerGeo, flameCoreMat);
    fIn.position.y = 0.66;
    cg.add(fOut, fIn);

    let haloMat = null;
    let halo = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: sp.ice ? 0x93d5ff : 0xffe094,
        transparent: true,
        opacity: 0.46,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.78;
      halo.scale.set(1.38, 1.38, 1);
      cg.add(halo);
    }

    candleRig.add(cg);
    candles.push({
      group: cg,
      fOut,
      fIn,
      halo,
      haloMat,
      baseY: sp.y,
      phase: i * 0.87,
      speed: 0.95 + (i % 5) * 0.14,
      amp: 0.10 + (i % 3) * 0.035,
    });
  }

  let wavePulse = 0;

  return {
    triggerCeremonyWave() {
      wavePulse = 1.0;
    },
    update(dt, elapsed, env = {}) {
      if (wavePulse > 0) wavePulse = Math.max(0, wavePulse - dt * 0.48);
      const duskF = env.duskFactor ?? 0.35;
      const nightF = env.nightFactor ?? 0;
      const flash = env.lightningFlash ?? 0;
      const lum = 0.86 + duskF * 0.20 + nightF * 0.34 + wavePulse * 0.72 + flash * 0.4;

      for (let i = 0; i < candles.length; i++) {
        const c = candles[i];
        const waveLift = wavePulse > 0.01 ? Math.sin(elapsed * 4.5 - i * 0.35) * 0.16 * wavePulse : 0;
        c.group.position.y = c.baseY + Math.sin(elapsed * c.speed + c.phase) * c.amp + waveLift;
        c.group.rotation.y = elapsed * 0.24 + c.phase;

        const flk = 0.92 + 0.10 * Math.sin(elapsed * 9.2 + c.phase * 2.1);
        c.fOut.scale.set(0.95 + 0.06 * Math.cos(elapsed * 7.4 + c.phase), flk * (1.0 + wavePulse * 0.28), 0.95);
        c.fIn.scale.set(0.96, flk * 1.04, 0.96);

        if (c.haloMat && c.halo) {
          c.haloMat.opacity = Math.min(0.92, 0.38 * lum * flk);
          const sc = 1.24 + wavePulse * 0.56 + 0.12 * flk;
          c.halo.scale.set(sc, sc, 1);
        }
      }
    },
  };
}

/**
 * R5 核心器物 ②：银蓝魔导仪典礼灯柱（H.createCarvedLanternPost · withLight: false + 顶悬冰晶 + 接触阴影）
 */
function buildCeremonialLanternPost(THREE, tracker, H, worldTex, mats, {
  height = 3.15,
  style = 'standing',
  color = 0x7dd3fc,
  idx = 0,
} = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.44,
    y: 0.011,
    shape: 'oval',
  }));

  // 八角雪瓷石础 + 皇家深蓝腰带 + 鎏金环
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.44, 0.26, 8)), mats.porcelain);
  plinth.position.y = 0.13;
  plinth.receiveShadow = true;
  const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.075, 8)), mats.royalBlue);
  band.position.y = 0.17;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.022, 8, 12)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.position.y = 0.26;
  root.add(plinth, band, goldRim);

  const post = H.createCarvedLanternPost(tracker, {
    height,
    style,
    color,
    ironColor: 0x264070,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  post.position.y = 0.26;
  root.add(post);

  // 顶部悬浮冰蓝星晶（standing 款高悬于灯顶，double 款悬于双臂正中）
  const crystalY = style === 'double' ? (0.26 + height + 0.34) : (0.26 + height + 1.08);
  const crystalRig = new THREE.Group();
  crystalRig.position.y = crystalY;

  const crysMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcceeff,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.85,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), crysMat);
  gem.scale.set(0.8, 1.5, 0.8);
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.014, 8, 22)), mats.gold);
  ring.rotation.x = Math.PI * 0.38;
  crystalRig.add(gem, ring);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.45, 1.45, 1);
    crystalRig.add(halo);
  }
  root.add(crystalRig);

  return {
    group: root,
    update(elapsed, env = {}) {
      post.update(elapsed, env);
      const duskF = env.duskFactor ?? 0.35;
      const nightF = env.nightFactor ?? 0;
      const boost = 0.72 + duskF * 0.35 + nightF * 0.55;
      const breath = 0.9 + 0.1 * Math.sin(elapsed * 2.4 + idx * 1.4);
      crystalRig.position.y = crystalY + Math.sin(elapsed * 2.1 + idx) * 0.055;
      gem.rotation.y = elapsed * 1.05 + idx;
      ring.rotation.z = -elapsed * 0.75;
      crysMat.emissiveIntensity = 0.78 * boost * breath;
      if (haloMat) haloMat.opacity = Math.min(0.86, 0.34 * boost * breath);
    },
  };
}

/**
 * R5 核心器物 ③：金狮鹫《圣阿斯拉建校星典》仪典书台与精装书堆（H.createDetailedBookstack + 接触阴影）
 */
function buildFoundingCodexPedestal(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.82,
    d: 1.48,
    opacity: 0.44,
    y: 0.011,
    shape: 'oval',
  }));

  // 车制雪瓷石台底座与立柱（LatheGeometry）
  const standGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.52, 0.0),
    new THREE.Vector2(0.50, 0.12),
    new THREE.Vector2(0.38, 0.22),
    new THREE.Vector2(0.22, 0.34),
    new THREE.Vector2(0.18, 0.94),
    new THREE.Vector2(0.28, 1.06),
    new THREE.Vector2(0.34, 1.14),
    new THREE.Vector2(0.002, 1.16),
  ], 12));
  const stand = new THREE.Mesh(standGeo, mats.porcelain);
  stand.castShadow = true;
  stand.receiveShadow = true;
  const standBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.025, 8, 20)), mats.gold);
  standBand.rotation.x = Math.PI * 0.5;
  standBand.position.y = 0.64;
  root.add(stand, standBand);

  // 金狮鹫双翼雕花书托架
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.24, 0.02);
  deskGroup.rotation.x = 0.28;

  const deskPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.07, 0.72)), mats.walnut);
  const deskRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.04, 0.06)), mats.gold);
  deskRim.position.set(0, 0.04, 0.34);
  deskGroup.add(deskPlate, deskRim);

  // 两侧金狮鹫展翅羽饰
  const wingGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.075, 0.045));
  [-1, 1].forEach((side) => {
    for (let f = 0; f < 3; f++) {
      const w = new THREE.Mesh(wingGeo, mats.gold);
      w.position.set(side * (0.44 + f * 0.05), -0.08 - f * 0.07, 0.18 - f * 0.06);
      w.rotation.z = side * (0.42 - f * 0.16);
      w.scale.x = 1.0 - f * 0.18;
      deskGroup.add(w);
    }
  });

  // 摊开的《圣阿斯拉建校星典》厚重精装大典
  const codexRig = new THREE.Group();
  codexRig.position.set(0, 0.06, 0);
  const codexTex = createFoundingCodexTexture(THREE, tracker);
  const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x123482,
    roughness: 0.48,
    metalness: 0.16,
  }));
  const spreadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(codexTex ? { map: codexTex, emissiveMap: codexTex } : { color: 0xf7efe0 }),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.14,
    roughness: 0.64,
    side: THREE.DoubleSide,
  }));

  const coverBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.04, 0.58)), coverMat);
  // 微拱双页书纸曲面
  const pageGeo = tracker.geo(new THREE.PlaneGeometry(0.80, 0.54, 20, 4));
  pageGeo.rotateX(-Math.PI * 0.5);
  const pp = pageGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const t = Math.abs(x) / 0.40;
    pp.setY(i, 0.025 + Math.sin(t * Math.PI) * 0.036 + t * 0.008);
  }
  pp.needsUpdate = true;
  pageGeo.computeVertexNormals();
  const pageMesh = new THREE.Mesh(pageGeo, spreadMat);

  // 垂出书页的皇家蓝与香槟金双丝带书签
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0.02),
    new THREE.Vector3(0.03, 0.03, 0.30),
    new THREE.Vector3(0.05, -0.08, 0.38),
    new THREE.Vector3(0.07, -0.22, 0.42),
  ]);
  const ribbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.008, 6, false)), mats.royalBlue);
  codexRig.add(coverBase, pageMesh, ribbon);
  deskGroup.add(codexRig);
  root.add(deskGroup);

  // 书台基座旁叠放的厚重精装典籍组（H.createDetailedBookstack）
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 1.05,
    seed: 24,
    withShadow: true,
  });
  bookstack.position.set(0.66, 0, 0.24);
  bookstack.rotation.y = -0.42;
  root.add(bookstack);

  // 典籍上方柔光辉晕精灵
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  let halo = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 1.56, 0.08);
    halo.scale.set(1.45, 1.15, 1);
    root.add(halo);
  }

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.6;
    },
    update(dt, elapsed, env = {}) {
      bookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.6) * Math.PI) : 0;
      const nightBoost = (env.nightFactor || 0) * 0.24 + (env.duskFactor || 0) * 0.14;

      codexRig.position.y = 0.06 + lift * 0.14 + (lift > 0.01 ? Math.sin(elapsed * 5.0) * 0.014 : 0);
      spreadMat.emissiveIntensity = 0.14 + nightBoost + lift * 0.65;
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.82, 0.20 + nightBoost * 0.35 + lift * 0.52 + 0.06 * Math.sin(elapsed * 2.5));
        const sc = 1.35 + lift * 0.65;
        halo.scale.set(sc, sc * 0.82, 1);
      }
    },
  };
}

/**
 * R5 核心器物 ④：巴洛克金框校徽/先贤星图画架（H.createOrnateFramePainting + 雪瓷雕花画座 + 接触阴影）
 */
function buildCeremonialArtEasel(THREE, tracker, H, mats, { variant = 'crest', seed = 11 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.05,
    opacity: 0.42,
    y: 0.011,
    shape: 'rect',
  }));

  // 雪瓷基座与双雕花胡桃木立架
  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.18, 0.72)), mats.porcelain);
  plinth.position.y = 0.09;
  const plinthBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.04, 0.75)), mats.gold);
  plinthBand.position.y = 0.19;
  root.add(plinth, plinthBand);

  [-0.78, 0.78].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 2.38, 0.12)), mats.walnut);
    post.position.set(px, 1.36, -0.06);
    const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), mats.gold);
    fin.scale.set(0.8, 1.4, 0.8);
    fin.position.set(px, 2.66, -0.06);
    root.add(post, fin);
  });
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.10, 0.16)), mats.walnut);
  topRail.position.set(0, 2.48, -0.06);
  const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.09, 0.18)), mats.walnut);
  botRail.position.set(0, 0.92, -0.02);
  root.add(topRail, botRail);

  const frame = H.createOrnateFramePainting(tracker, {
    width: 1.66,
    height: 1.24,
    frameWidth: 0.10,
    subject: 'starry',
    seed,
    frameColor: 0xe6c36b,
    withLightBar: true,
    withPointLight: false,
  });
  frame.position.set(0, 1.70, 0.02);

  // 覆嵌专属圣阿斯拉校徽 / 先贤星图高精 CanvasTexture
  const artTex = createAcademyArtPlateTexture(THREE, tracker, variant);
  let artMat = null;
  if (artTex) {
    artMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: artTex,
      emissiveMap: artTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.16,
      roughness: 0.42,
      metalness: 0.06,
    }));
    const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.36, 0.94)), artMat);
    face.position.z = 0.038;
    frame.add(face);
  }
  root.add(frame);

  return {
    group: root,
    update(elapsed, env = {}) {
      frame.update(elapsed, env);
      if (artMat) {
        artMat.emissiveIntensity = 0.14 + (env.duskFactor || 0) * 0.14 + (env.nightFactor || 0) * 0.24;
      }
    },
  };
}

/**
 * R5 核心器物 ⑤：雪瓷高脚礼典花瓶柱（LatheGeometry + 白蓝礼典花簇 H.createLayeredFoliageCluster + 香槟金缎带，严禁亮粉！）
 */
function buildCeremonialFloralColumn(THREE, tracker, H, mats, { seed = 1, scale = 1.0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.38 * scale,
    d: 1.38 * scale,
    opacity: 0.42,
    y: 0.011,
    shape: 'oval',
  }));

  // 车制雪瓷花柱底座与高脚经典杯形花瓶（LatheGeometry）
  const columnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.10),
    new THREE.Vector2(0.24, 0.20),
    new THREE.Vector2(0.18, 0.30),
    new THREE.Vector2(0.16, 0.92),
    new THREE.Vector2(0.26, 1.02),
    new THREE.Vector2(0.28, 1.12),
    new THREE.Vector2(0.14, 1.18),
    new THREE.Vector2(0.11, 1.30),
    new THREE.Vector2(0.26, 1.48),
    new THREE.Vector2(0.34, 1.66),
    new THREE.Vector2(0.38, 1.72),
    new THREE.Vector2(0.32, 1.72),
    new THREE.Vector2(0.20, 1.50),
    new THREE.Vector2(0.002, 1.46),
  ], 16));
  const urn = new THREE.Mesh(columnGeo, mats.porcelain);
  urn.castShadow = true;
  urn.receiveShadow = true;
  root.add(urn);

  // 皇家深蓝瓷釉腰环与香槟金花瓶口沿
  const waistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.024, 8, 20)), mats.royalBlue);
  waistRing.rotation.x = Math.PI * 0.5;
  waistRing.position.y = 0.62;
  const mouthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.365, 0.022, 8, 24)), mats.gold);
  mouthGold.rotation.x = Math.PI * 0.5;
  mouthGold.position.y = 1.72;
  root.add(waistRing, mouthGold);

  // 4 条垂坠香槟金缎带弧带（优雅包绕瓶颈与柱身）
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.14, 1.24, Math.sin(a) * 0.14),
      new THREE.Vector3(Math.cos(a) * 0.24, 1.04, Math.sin(a) * 0.24),
      new THREE.Vector3(Math.cos(a) * 0.21, 0.72, Math.sin(a) * 0.21),
      new THREE.Vector3(Math.cos(a) * 0.25, 0.44, Math.sin(a) * 0.25),
    ]);
    root.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.012, 6, false)), mats.gold));
  }

  // 纯白×冰蓝礼典花簇（H.createLayeredFoliageCluster frostBloom，绝无亮粉！）
  const blossomCluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.04,
    height: 0.86,
    depth: 1.04,
    layers: 9,
    seed: seed * 37 + 13,
    color: 0xeef7ff,
    swayAmp: 0.042,
    withShadow: false,
  });
  blossomCluster.position.y = 1.66;
  root.add(blossomCluster);

  // 顶冠 7 支立体冰蓝×雪白礼典铃兰与淡金花蕊
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7068, roughness: 0.76 }));
  const petalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.26,
    roughness: 0.2,
    clearcoat: 0.85,
    side: THREE.DoubleSide,
  }));
  const bloomGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.095),
    new THREE.Vector2(0.028, 0.08),
    new THREE.Vector2(0.048, 0.04),
    new THREE.Vector2(0.068, 0.008),
    new THREE.Vector2(0.072, 0.0),
  ], 9));

  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed * 0.3;
    const rad = i === 0 ? 0.04 : 0.30;
    const h = i === 0 ? 0.68 : (0.48 + (i % 2) * 0.14);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.66, 0),
      new THREE.Vector3(Math.cos(a) * rad * 0.5, 1.66 + h * 0.65, Math.sin(a) * rad * 0.5),
      new THREE.Vector3(Math.cos(a) * rad, 1.66 + h, Math.sin(a) * rad),
    ]);
    const st = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 8, 0.01, 5, false)), stemMat);
    const bl = new THREE.Mesh(bloomGeo, petalMat);
    bl.position.set(Math.cos(a) * rad, 1.66 + h - 0.05, Math.sin(a) * rad);
    bl.rotation.z = -Math.cos(a) * 0.32;
    bl.rotation.x = Math.sin(a) * 0.32;
    root.add(st, bl);
  }

  if (scale !== 1.0) root.scale.setScalar(scale);

  let shimmerTimer = 0;

  return {
    group: root,
    triggerShimmer() {
      shimmerTimer = 2.4;
    },
    update(dt, elapsed, env = {}) {
      blossomCluster.update(elapsed, env);
      if (shimmerTimer > 0) shimmerTimer = Math.max(0, shimmerTimer - dt);
      const boost = shimmerTimer > 0 ? Math.sin(Math.min(1, shimmerTimer / 2.4) * Math.PI) : 0;
      petalMat.emissiveIntensity = 0.24 + (env.nightFactor || 0) * 0.32 + boost * 1.15;
    },
  };
}

/* ============================================================================
 * 细致物品与礼典微交互层主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'auditorium_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const woodRaw = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark') : null;
  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.32,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.03,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.18,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36b,
      roughness: 0.24,
      metalness: 0.88,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.08,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x452a1b,
      ...(woodRaw && woodRaw.map ? { map: woodRaw.map } : {}),
      roughness: 0.66,
      metalness: 0.06,
    })),
  };

  // ==========================================================================
  // 0. 1080p 审图可逆精修：原位替换低模圆球铃兰、硬圆锥火盆焰与硬圆锥吊灯烛火
  // ==========================================================================
  const { restorers, replacedFlames, replacedFoliage } = upgradeBasePlaceholdersInPlace(
    THREE, tracker, H, worldTex, built, group
  );

  // ==========================================================================
  // 1. R5 英雄器物 ①：24 组悬浮星烛阵（零新增 PointLight，缓慢起伏呼吸）
  // ==========================================================================
  const floatingCandles = buildFloatingAstralCandles(THREE, tracker, worldTex, mats, group);

  // ==========================================================================
  // 2. R5 英雄器物 ②：4 座银蓝魔导仪典礼灯柱（H.createCarvedLanternPost · withLight: false）
  // ==========================================================================
  const lanternSpecs = [
    { x: -4.85, z: -2.55, height: 3.15, style: 'standing', color: 0x7dd3fc },
    { x:  4.85, z: -2.55, height: 3.15, style: 'standing', color: 0x7dd3fc },
    { x: -14.6, z: -2.48, height: 3.25, style: 'double',   color: 0xfde68a },
    { x:  14.6, z: -2.48, height: 3.25, style: 'double',   color: 0xfde68a },
  ];
  const ceremonialLanterns = lanternSpecs.map((sp, idx) => {
    const lp = buildCeremonialLanternPost(THREE, tracker, H, worldTex, mats, {
      height: sp.height,
      style: sp.style,
      color: sp.color,
      idx,
    });
    lp.group.position.set(sp.x, 0, sp.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 3. R5 英雄器物 ③：金狮鹫《圣阿斯拉建校星典》仪典讲台与精装典籍书堆
  // ==========================================================================
  const foundingCodex = buildFoundingCodexPedestal(THREE, tracker, H, worldTex, mats);
  foundingCodex.group.position.set(-3.25, 0, -1.95);
  foundingCodex.group.rotation.y = 0.24;
  group.add(foundingCodex.group);

  // ==========================================================================
  // 4. R5 英雄器物 ④：2 座巴洛克金框校徽与先贤星图画架（H.createOrnateFramePainting）
  // ==========================================================================
  const westEasel = buildCeremonialArtEasel(THREE, tracker, H, mats, { variant: 'crest', seed: 17 });
  westEasel.group.position.set(-9.1, 0, -2.98);
  westEasel.group.rotation.y = 0.20;
  group.add(westEasel.group);

  const eastEasel = buildCeremonialArtEasel(THREE, tracker, H, mats, { variant: 'starmap', seed: 29 });
  eastEasel.group.position.set(9.1, 0, -2.98);
  eastEasel.group.rotation.y = -0.20;
  group.add(eastEasel.group);

  // ==========================================================================
  // 5. R5 英雄器物 ⑤：6 座观礼席雪瓷高脚花饰柱列（纯雪白×冰蓝×香槟金，零粉红！）
  // ==========================================================================
  const floralColSpecs = [
    { x: -5.25, z: 2.75, scale: 1.00, seed: 11 },
    { x:  5.25, z: 2.75, scale: 1.00, seed: 23 },
    { x: -10.8, z: 2.75, scale: 0.96, seed: 37 },
    { x:  10.8, z: 2.75, scale: 0.96, seed: 53 },
    { x: -16.2, z: 2.65, scale: 0.94, seed: 67 },
    { x:  16.2, z: 2.65, scale: 0.94, seed: 79 },
  ];
  const floralColumns = floralColSpecs.map((sp) => {
    const fc = buildCeremonialFloralColumn(THREE, tracker, H, mats, sp);
    fc.group.position.set(sp.x, 0, sp.z);
    group.add(fc.group);
    return fc;
  });

  // ==========================================================================
  // 6. R6 次级微细节与礼典仪式感：纹章挂旗、星穹花瓣、烫金节目单与观礼席流程册
  // ==========================================================================
  const galleryBanners = [];
  const bannerSpecs = [
    { x: -12.4, y: 4.32, z: -7.24, ry: 0, w: 0.88, h: 2.45, emblem: 'crystal', phase: 0.5 },
    { x:  12.4, y: 4.32, z: -7.24, ry: 0, w: 0.88, h: 2.45, emblem: 'crystal', phase: 1.4 },
    { x: -17.8, y: 4.32, z: -7.24, ry: 0, w: 0.84, h: 2.35, emblem: 'crest',   phase: 2.3 },
    { x:  17.8, y: 4.32, z: -7.24, ry: 0, w: 0.84, h: 2.35, emblem: 'crest',   phase: 3.1 },
    { x: -20.8, y: 5.55, z: -3.25, ry:  Math.PI * 0.5, w: 0.92, h: 2.65, emblem: 'crystal', phase: 3.9 },
    { x:  20.8, y: 5.55, z: -3.25, ry: -Math.PI * 0.5, w: 0.92, h: 2.65, emblem: 'crystal', phase: 4.7 },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: '#1658eb',
      accentColor: '#e6c36b',
      emblem: bs.emblem,
      pleats: 3,
      foldDepth: 0.068,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    ban.position.set(bs.x, bs.y, bs.z);
    ban.rotation.y = bs.ry;
    group.add(ban);
    galleryBanners.push({ handle: ban, phase: bs.phase });
  }

  // 毯边与高台阶前的白蓝星穹花瓣（冰蓝雪白定色，彻底规避粉红色！）与蓝漆烫金典礼节目单
  const scatters = [];
  const petalSpecs = [
    { x: -2.45, z: -1.85, count: 16, width: 1.85, depth: 1.15, scale: 0.92, seed: 301 },
    { x:  2.45, z: -1.85, count: 16, width: 1.85, depth: 1.15, scale: 0.92, seed: 313 },
    { x: -6.8,  z:  2.22, count: 14, width: 4.20, depth: 0.65, scale: 0.88, seed: 331 },
    { x:  6.8,  z:  2.22, count: 14, width: 4.20, depth: 0.65, scale: 0.88, seed: 347 },
    { x:  0.0,  z:  2.35, count: 12, width: 3.40, depth: 0.68, scale: 0.85, seed: 359 },
  ];
  for (let i = 0; i < petalSpecs.length; i++) {
    const ps = petalSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.width,
      depth: ps.depth,
      scale: ps.scale,
      color: 0xdcf2ff, // 冰白雪蓝色偏，确保压过粉色基底保持冰蓝雪瓷圣堂色调
      seed: ps.seed,
      y: 0.020,
    });
    // 将实例色彩统一校准为纯白 / 冰蓝 / 淡香槟金礼典星瓣，杜绝任何亮粉色块
    if (sc.mesh && sc.mesh.instanceColor) {
      const pureCols = [
        new THREE.Color(0xf8fbff),
        new THREE.Color(0xdbeafe),
        new THREE.Color(0xbae6fd),
        new THREE.Color(0xfef3c7),
      ];
      for (let k = 0; k < ps.count; k++) {
        sc.mesh.setColorAt(k, pureCols[(k + i) % pureCols.length]);
      }
      sc.mesh.instanceColor.needsUpdate = true;
    }
    sc.position.set(ps.x, 0, ps.z);
    group.add(sc);
    scatters.push(sc);
  }

  const programPaperSpecs = [
    { x: -3.25, z: -1.15, count: 6, width: 1.65, depth: 0.95, scale: 0.94, color: 0x1658eb, seed: 401 },
    { x:  4.55, z:  2.15, count: 7, width: 1.85, depth: 0.95, scale: 0.96, color: 0x1658eb, seed: 419 },
    { x:  6.55, z: -1.65, count: 5, width: 1.45, depth: 0.90, scale: 0.92, color: 0x1d4ed8, seed: 433 },
  ];
  for (let i = 0; i < programPaperSpecs.length; i++) {
    const pp = programPaperSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: pp.count,
      width: pp.width,
      depth: pp.depth,
      scale: pp.scale,
      color: pp.color,
      seed: pp.seed,
      y: 0.022,
    });
    sc.position.set(pp.x, 0, pp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 观礼席第一排坐垫上遗留的 8 册烫金典礼流程册与 4 束白蓝铃兰小胸花（y = 0.87, z = -4.15）
  const bookletMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf2e1, roughness: 0.78 }));
  const bookletGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.018, 0.30));
  const bookletTrimGeo = tracker.geo(new THREE.BoxGeometry(0.244, 0.020, 0.045));
  const corsageGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const corsageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef7ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.28,
    roughness: 0.32,
  }));

  const seatBookletXs = [-13.4, -10.8, -8.2, -6.5, 6.5, 8.2, 10.8, 13.4];
  for (let i = 0; i < seatBookletXs.length; i++) {
    const bx = seatBookletXs[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.87, -4.15);
    bg.rotation.y = (i % 2 === 0 ? 0.24 : -0.28);
    const bk = new THREE.Mesh(bookletGeo, bookletMat);
    const bTrim = new THREE.Mesh(bookletTrimGeo, mats.royalBlue);
    bTrim.position.z = -0.10;
    const bSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 8)), mats.gold);
    bSeal.position.set(0.05, 0.012, 0.06);
    bg.add(bk, bTrim, bSeal);

    if (i % 2 === 0) {
      const cors = new THREE.Mesh(corsageGeo, corsageMat);
      cors.position.set(-0.08, 0.032, 0.04);
      bg.add(cors);
    }
    group.add(bg);
  }

  // ==========================================================================
  // 7. R7 局部蓝金星穹光尘（环绕《建校星典》与悬浮星烛弧）
  // ==========================================================================
  const localMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 34 : 68,
    width: 14.5,
    height: 5.2,
    depth: 5.4,
    colors: [0xfde68a, 0xfff8dc, 0x93c5fd, 0xe0f2fe],
    size: 19,
    opacity: 0.58,
    speed: 0.22,
    seed: 809,
  });
  localMotes.position.set(0, 3.8, -1.6);
  group.add(localMotes);

  // ==========================================================================
  // 8. R8 原著第二卷克制西幻 [E] 微交互（3 处，距基底全部交互/出口 >= 2.9m）
  // ==========================================================================
  const codexLore = [
    '翻开《圣阿斯拉建校星典》扉页，烫金古体铭文映着星烛微光：「以星穹为穹，以寒霜为镜——凡踏入此殿者，皆以求真之心立誓。」',
    '书页旁留着几行清秀的新生报到墨迹，记载着十二岁入学那年开学典礼的钟声、水冰分院授徽礼，以及全礼堂一齐点亮的悬浮星烛。',
    '蓝金丝带书签正停在《七贤训诫》一章：「天赋只是推开殿门的微风，唯日复一日的沉心修炼，方能望见苍穹之上的星海。」',
  ];

  const flowerProgramLore = [
    '拾起花柱旁一张皇家蓝火漆封缄的烫金典礼节目单——上面依次列着：迎新星烛齐明、新生分院宣誓、以及魔法史特别讲座。',
    '雪瓷高脚花柱上插满清冽的纯白与冰蓝北极铃兰，垂坠着香槟金缎带；微风拂过时，仿佛飘来冬末礼堂初启时的静谧花香。',
    '前排观礼席上还留着新生遗落的烫金流程册，扉页角落画着一只小小的冰晶雪花——或许是某位水冰系一年级生在典礼上悄悄勾画的吧。',
  ];

  const domeGazeLore = [
    '仰望大礼堂高穹，巨型蓝金星象仪正随星轨缓缓进动，十二星宿菱晶与二十四支悬浮星烛交相辉映，宛如置身静谧星海。',
    '细碎的蓝金星尘沿高耸哥特彩窗倾泻而下——据说每逢开学盛典与毕业仪典，穹顶星象仪都会与《七座山》星图同频共鸣。',
    '在这里深吸一口清凉的圣堂空气，连悬浮在半空的星烛也应和着魔力律动轻柔起伏，将整座圣阿斯拉的静雅与宏大尽收眼底。',
  ];

  let codexIdx = 0;
  let flowerIdx = 0;
  let domeIdx = 0;

  const interactables = [
    {
      id: 'asra_founding_star_codex',
      label: '翻阅《圣阿斯拉建校星典》',
      prompt: '按 [E] 翻阅《圣阿斯拉建校星典》 · 诵读新生入学誓词',
      x: -3.25,
      z: -1.15,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        foundingCodex.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.6, x: -3.25, y: 1.8, z: -1.95 });
        msg(codexLore[codexIdx % codexLore.length], 4800);
        codexIdx++;
      },
    },
    {
      id: 'ceremonial_flower_program',
      label: '查看仪典花柱与典礼节目单',
      prompt: '按 [E] 端详白蓝礼典花柱与烫金开学典礼节目单',
      x: 4.15,
      z: 2.05,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        if (floralColumns[1]) floralColumns[1].triggerShimmer();
        if (floralColumns[0]) floralColumns[0].triggerShimmer();
        pulse({ color: 0xfde68a, intensity: 3.4, x: 5.25, y: 2.2, z: 2.75 });
        msg(flowerProgramLore[flowerIdx % flowerProgramLore.length], 4800);
        flowerIdx++;
      },
    },
    {
      id: 'astral_dome_observatory_gaze',
      label: '仰观穹顶蓝金星象仪',
      prompt: '按 [E] 驻足长廊 · 仰观穹顶蓝金星象仪与悬浮星烛阵',
      x: -10.8,
      z: 1.85,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('crystal');
        floatingCandles.triggerCeremonyWave();
        pulse({ color: 0x7dd3fc, intensity: 4.5, x: -10.8, y: 6.4, z: -1.6 });
        msg(domeGazeLore[domeIdx % domeGazeLore.length], 5000);
        domeIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置统一地面星光光环符印
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: idx === 1 ? 0xfde68a : 0x7dd3fc,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 零 GC 每帧动态联动 update(dt, elapsed, env) 与 100% 可逆 dispose()
  // ==========================================================================
  const draftEnv = { windStrength: 0.2 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;

    // 1. 原位替换后的高精泪滴圣火/吊灯焰 & 铃兰花簇动画
    for (let i = 0; i < replacedFlames.length; i++) {
      const rf = replacedFlames[i];
      const f = 0.90 + 0.14 * Math.sin(safeElapsed * 10.6 + rf.phase);
      if (rf.kind === 'brazier') {
        rf.fOut.scale.set(0.94 + 0.08 * Math.cos(safeElapsed * 8.4 + rf.phase), f, 0.94);
        rf.fIn.scale.set(0.96, f * 1.06, 0.96);
      } else if (rf.mesh) {
        rf.mesh.scale.set(0.95, f, 0.95);
      }
    }
    for (let i = 0; i < replacedFoliage.length; i++) {
      replacedFoliage[i].update(safeElapsed, env);
    }

    // 2. 24 组悬浮星烛阵起伏呼吸与仪式波纹
    floatingCandles.update(safeDt, safeElapsed, env);

    // 3. 4 座银蓝魔导礼灯柱、建校星典讲台、双巴洛克画架与 6 座花饰柱列
    for (let i = 0; i < ceremonialLanterns.length; i++) {
      ceremonialLanterns[i].update(safeElapsed, env);
    }
    foundingCodex.update(safeDt, safeElapsed, env);
    westEasel.update(safeElapsed, env);
    eastEasel.update(safeElapsed, env);
    for (let i = 0; i < floralColumns.length; i++) {
      floralColumns[i].update(safeDt, safeElapsed, env);
    }

    // 4. 皇家蓝金纹章廊旗轻摆、地面花瓣/节目单散落与局部光尘
    draftEnv.windStrength = 0.16 + wind * 0.34;
    for (let i = 0; i < galleryBanners.length; i++) {
      galleryBanners[i].handle.update(safeElapsed + galleryBanners[i].phase, draftEnv);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    localMotes.update(safeDt, safeElapsed, env);

    // 5. 新增 [E] 微交互地面光环符印呼吸旋转
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    replacedFlames.length = 0;
    replacedFoliage.length = 0;
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
