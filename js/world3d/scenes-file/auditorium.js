(function(global){
'use strict';
/**
 * auditorium.js
 * 阿斯拉魔法大学 · 皇家星穹大礼堂（Asra Royal Astral Auditorium）
 * 《转生千金～到了异世界就要悠闲地生活》Ultra-Detailed HD-2D 3D 场景模块
 *
 * 致敬原著第二卷名场面：《开学典礼》、《希里昂交换生欢迎式》与《第五章 · 七座山》特别讲座。
 * 遵循只增不减 5 阶段打磨工艺：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查。
 */

const SCENE_META = {
  id: 'auditorium',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.8, maxZ: 3.0 },
  camera: { height: 4.35, dist: 16.6, fov: 43, lookY: 4.15, minX: -13.5, maxX: 13.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['《七座山》苍穹星图全息投影', '仪典穹顶大吊灯齐明'],
};

/* ============================================================================
 * 安全工具：贴图克隆与程序化 CanvasTexture 生成器
 * ============================================================================ */

function cloneTrackedTexture(tracker, origTex, rx = 1, ry = 1, repeat = true) {
  if (!origTex) return null;
  if (origTex.userData?.url) return origTex;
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

  // 12 宫黄道纯几何星芒标点沿天球外环排布（零罗马文字）
  ctx.fillStyle = 'rgba(253, 230, 138, 0.72)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    const zx = cx + Math.cos(a) * 324;
    const zy = cy + Math.sin(a) * 324;
    if (zy < 485) {
      const rOut = i % 3 === 0 ? 7.5 : 4.8;
      const rIn = rOut * 0.42;
      ctx.beginPath();
      for (let p = 0; p < 8; p++) {
        const rr = p % 2 === 0 ? rOut : rIn;
        const pa = (p / 8) * Math.PI * 2 - Math.PI * 0.5;
        if (p === 0) ctx.moveTo(zx + Math.cos(pa) * rr, zy + Math.sin(pa) * rr);
        else ctx.lineTo(zx + Math.cos(pa) * rr, zy + Math.sin(pa) * rr);
      }
      ctx.closePath();
      ctx.fill();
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

  // 顶部与底部鎏金几何星饰对称花带（纯纹饰，零文字）
  const drawBorderStarBand = (by, color, starR) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(W * 0.22, by);
    ctx.lineTo(W * 0.5 - 32, by);
    ctx.moveTo(W * 0.5 + 32, by);
    ctx.lineTo(W * 0.78, by);
    ctx.stroke();
    ctx.fillStyle = color;
    [W * 0.34, W * 0.5, W * 0.66].forEach((sx, idx) => {
      const r = idx === 1 ? starR : starR * 0.56;
      ctx.beginPath();
      for (let p = 0; p < 8; p++) {
        const rr = p % 2 === 0 ? r : r * 0.4;
        const pa = (p / 8) * Math.PI * 2 - Math.PI * 0.5;
        if (p === 0) ctx.moveTo(sx + Math.cos(pa) * rr, by + Math.sin(pa) * rr);
        else ctx.lineTo(sx + Math.cos(pa) * rr, by + Math.sin(pa) * rr);
      }
      ctx.closePath();
      ctx.fill();
    });
  };
  drawBorderStarBand(64, '#fde68a', 14);
  drawBorderStarBand(H - 34, '#e0f2fe', 10);

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/**
 * 定制 CanvasTexture #2：翻开的鎏金典籍羊皮纸跨页（512 x 512，提瓦特/枫丹风异世界花体与皇家火漆印章）
 */
function buildHonorRollTexture(THREE, tracker, H) {
  const pack = createSafeCanvas(512, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 512;
  const Hh = 512;

  // 羊皮纸双页摊开基底
  const pg = ctx.createLinearGradient(0, 0, W, 0);
  pg.addColorStop(0.0, '#e8dcc0');
  pg.addColorStop(0.44, '#f8f0dc');
  pg.addColorStop(0.5, '#b89f74');
  pg.addColorStop(0.56, '#f8f0dc');
  pg.addColorStop(1.0, '#e5d6b8');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, W, Hh);

  // 烫金书页内框（左页与右页）
  ctx.strokeStyle = '#b48a3e';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 22, 222, Hh - 44);
  ctx.strokeRect(272, 22, 222, Hh - 44);
  ctx.strokeStyle = 'rgba(180, 138, 62, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(26, 30, 206, Hh - 60);
  ctx.strokeRect(280, 30, 206, Hh - 60);

  // 左页：阿斯拉冰晶校徽 + 提瓦特花体荣誉名录段落（零汉字/拉丁字）
  const lcx = 129;
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(lcx, 108, 42, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
    ctx.beginPath();
    ctx.moveTo(lcx, 108);
    ctx.lineTo(lcx + Math.cos(a) * 32, 108 + Math.sin(a) * 32);
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 38, 174, 182, 290, {
      size: 13,
      lineHeight: 28,
      lines: 7,
      color: '#334155',
      titleColor: '#7c2d12',
      accentColor: '#b48a3e',
      seed: 3301,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: false,
    });
    // 右页：提瓦特/枫丹风皇家铭文与绯红火漆章
    H.drawFantasyGlyphBlock(ctx, 292, 54, 182, 404, {
      size: 13.5,
      lineHeight: 32,
      lines: 8,
      color: '#5c3416',
      titleColor: '#1e3a8a',
      accentColor: '#b48a3e',
      align: 'center',
      seed: 3302,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: true,
      sealColor: '#991b1b',
    });
  }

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
 * 定制 CanvasTexture #4：阿斯拉皇家纹章高柱挂旗（256 x 512）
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

/**
 * 定制 CanvasTexture #5：皇家星穹雪瓷大理石拼花砖 3 通道像素对齐 PBR（1024 漫反射 + 512 Sobel 法线 + 512 粗糙度）
 * 强化 4×4 独立雪瓷大砖 ±8.5% 随机明暗冷暖微差、深冷石青灰砖缝 AO/法线凹槽与颗粒粗糙度对比
 * （砖缝哑光 0.92–0.96，砖面丝缎微磨润 0.48–0.66 带天然石脉微起伏，彻底告别光滑塑料面与过曝烧白）。
 */
function buildPorcelainStarFloorPbr(THREE, tracker, { rx = 6.5, ry = 3.25 } = {}) {
  const sz = 512;
  const hiSz = 1024;
  const basePack = createSafeCanvas(sz, sz);
  const mapPack = createSafeCanvas(hiSz, hiSz);
  const roughPack = createSafeCanvas(sz, sz);
  const normPack = createSafeCanvas(sz, sz);
  if (!basePack || !mapPack || !roughPack || !normPack) return null;

  const { canvas: baseC, ctx: baseCtx } = basePack;
  const { canvas: mapC, ctx: mapCtx } = mapPack;
  const { canvas: roughC, ctx: roughCtx } = roughPack;
  const { canvas: normC, ctx: normCtx } = normPack;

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

  const warpX = makePeriodicGrid(8, 8, 41201);
  const warpY = makePeriodicGrid(8, 8, 41263);
  const macroA = makePeriodicGrid(8, 8, 41333);
  const macroB = makePeriodicGrid(16, 16, 41411);
  const gritA = makePeriodicGrid(32, 32, 41491);
  const gritB = makePeriodicGrid(64, 64, 41549);
  const chipN = makePeriodicGrid(32, 32, 41603);

  const gridN = 4;
  const tileMeta = new Array(gridN * gridN);
  for (let ty = 0; ty < gridN; ty++) {
    for (let tx = 0; tx < gridN; tx++) {
      const id = ty * gridN + tx;
      tileMeta[id] = {
        tone: (hash2i(tx, ty, 41011) - 0.52) * 38.0,      // ±8.5% 独立单砖随机明暗微差
        warm: (hash2i(tx, ty, 41023) - 0.5) * 11.0,       // 清冷冰雪瓷 ↔ 典雅象牙白微差
        veinOffU: hash2i(tx, ty, 41039) * 1.0,
        veinOffV: hash2i(tx, ty, 41051) * 1.0,
        veinDir: (hash2i(tx, ty, 41077) - 0.5) * 0.9,
        elev: (hash2i(tx, ty, 41081) - 0.5) * 0.040,      // 单砖极微铺贴高低差
        tiltX: (hash2i(tx, ty, 41113) - 0.5) * 0.022,
        tiltY: (hash2i(tx, ty, 41131) - 0.5) * 0.022,
        roughBias: (hash2i(tx, ty, 41149) - 0.5) * 0.085, // 单砖丝缎微磨润个体差异
      };
    }
  }

  const baseImg = baseCtx.createImageData(sz, sz);
  const roughImg = roughCtx.createImageData(sz, sz);
  const normImg = normCtx.createImageData(sz, sz);
  const baseDst = baseImg.data;
  const roughDst = roughImg.data;
  const height = new Float32Array(sz * sz);

  const baseR = 134;
  const baseG = 150;
  const baseB = 178;
  const groutR = 44;
  const groutG = 54;
  const groutB = 74;
  const invSz = 1 / sz;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const rowOff = y * sz;
    const fy = v * gridN;
    const ty = Math.floor(fy) % gridN;
    const lv = fy - Math.floor(fy);

    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const fx = u * gridN;
      const tx = Math.floor(fx) % gridN;
      const lu = fx - Math.floor(fx);
      const tm = tileMeta[ty * gridN + tx];

      // 四边砖缝与微斜倒角（带轻微天然石缘崩微扰）
      const distL = lu;
      const distR = 1.0 - lu;
      const distT = lv;
      const distB = 1.0 - lv;
      const distX = distL < distR ? distL : distR;
      const distY = distT < distB ? distT : distB;
      const edgeDist = distX < distY ? distX : distY;

      const chip = (chipN(u, v) - 0.5) * 0.005;
      const groutHalf = 0.0175 + chip;
      const bevelW = 0.022;
      const slabMask = smoothstep(groutHalf, groutHalf + bevelW, edgeDist);
      const bevelCurve = Math.sqrt(slabMask);

      // 深色青灰石砖缝接触 AO 暗晕 + 倒角受光/背光棱（透过彩窗焦散仍清晰可读）
      const aoEdge = smoothstep(groutHalf * 0.55, groutHalf + 0.060, edgeDist);
      const seamAO = 0.72 + 0.28 * aoEdge;
      const ex = smoothstep(groutHalf, groutHalf + bevelW, distX);
      const ey = smoothstep(groutHalf, groutHalf + bevelW, distY);
      const topBev = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.25, distT)) * ex;
      const leftBev = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.25, distL)) * ey;
      const botBev = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.25, distB)) * ex;
      const rightBev = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.25, distR)) * ey;
      const bevHi = clamp01((topBev + leftBev) * 0.72) * slabMask;
      const bevLo = clamp01((botBev + rightBev) * 0.72) * slabMask;

      // 砖角皇家深蓝菱形嵌砖（与 1024px 矢量拼花严格对齐，曼哈顿半径 0.105）
      const cornerManh = distX + distY;
      const diamondInlay = 1.0 - smoothstep(0.098, 0.110, cornerManh);
      const diamondGroove = smoothstep(0.088, 0.102, cornerManh) * (1.0 - smoothstep(0.104, 0.120, cornerManh));

      // 砖内香槟金细嵌丝框 & 砖心星盘微槽
      const goldFrameBand =
        smoothstep(0.064, 0.072, edgeDist) * (1.0 - smoothstep(0.078, 0.086, edgeDist)) * (1.0 - diamondInlay);
      const dxC = lu - 0.5;
      const dyC = lv - 0.5;
      const rCenter = Math.sqrt(dxC * dxC + dyC * dyC);
      const centerRingBand =
        smoothstep(0.156, 0.163, rCenter) * (1.0 - smoothstep(0.169, 0.176, rCenter));
      const goldMask = clamp01(goldFrameBand + centerRingBand * 0.8);

      // 每块砖独立相位的天然卡拉拉雪瓷石脉与细微矿物结晶颗粒
      const vu = (u + tm.veinOffU) % 1.0;
      const vv = (v + tm.veinOffV) % 1.0;
      const wx = warpX(vu, vv);
      const wy = warpY(vu, vv);
      const macro = macroA(vu, vv) * 0.65 + macroB(u, v) * 0.35;
      const grit = gritA(u, v) * 0.58 + gritB(u, v) * 0.42;
      const speck = hash2i(x, y, 41777);

      const phase = ((lu * (1.45 + tm.veinDir * 0.4) + lv * 0.95) * Math.PI * 2.0) + (wx * 2.3 + wy * 1.8) * Math.PI;
      const vein1 = Math.pow(1.0 - Math.abs(Math.sin(phase)), 11.0);
      const vein2 = Math.pow(clamp01((macroB(vu + (wx - 0.5) * 0.15, vv + (wy - 0.5) * 0.15) - 0.58) * 2.4), 2.0);
      const veinMix = clamp01(vein1 * 0.48 + vein2 * 0.28);
      const microPit = grit < 0.24 ? (0.24 - grit) * 2.8 : 0;

      // 高度场：深凹砖缝 + 嵌砖细缝 + 单砖高低/微倾角 + 天然石面微起伏与微孔
      const tiltOff = (lu - 0.5) * tm.tiltX + (lv - 0.5) * tm.tiltY;
      let faceH =
        0.76 +
        tm.elev +
        tiltOff +
        (macro - 0.5) * 0.056 +
        (grit - 0.5) * 0.036 -
        microPit * 0.068 -
        veinMix * 0.028 -
        goldMask * 0.016;
      const groutH = 0.16 + (grit - 0.5) * 0.045;
      let hVal = lerp(groutH, faceH, bevelCurve);
      if (diamondInlay > 0.01) {
        hVal = lerp(hVal, 0.74 + (grit - 0.5) * 0.024, diamondInlay);
      }
      hVal = lerp(hVal, 0.26, diamondGroove * 0.88);
      height[rowOff + x] = clamp01(hVal);

      // 磨光青蓝石板真实物理粗糙度贴图（配合 floorMat.roughness = 1.0 -> 抛光石面 0.40–0.51，仿古黄铜嵌丝 0.36–0.42，哑光凹槽砖缝 0.86–0.92，零塑料高光！）
      const centerPolish = smoothstep(0.06, 0.28, edgeDist);
      let rough =
        0.465 +
        tm.roughBias * 0.55 -
        centerPolish * 0.048 +
        (1.0 - macro) * 0.036 +
        (grit - 0.5) * 0.052 +
        veinMix * 0.040 +
        microPit * 0.065 +
        (1.0 - aoEdge) * 0.055 +
        (speck - 0.5) * 0.018;
      rough = clampVal(rough, 0.40, 0.52);
      rough = lerp(rough, 0.38 + (grit - 0.5) * 0.04, goldMask * 0.85);
      const groutRough = clampVal(0.88 + (grit - 0.5) * 0.06 + (speck - 0.5) * 0.03, 0.84, 0.92);
      rough = lerp(groutRough, rough, slabMask);
      if (diamondInlay > 0.01) {
        const inlayRough = clampVal(0.47 + (grit - 0.5) * 0.04 + (speck - 0.5) * 0.02, 0.43, 0.52);
        rough = lerp(rough, inlayRough, diamondInlay);
      }
      rough = lerp(rough, 0.90, diamondGroove * 0.88);
      const rb = (clamp01(rough) * 255 + 0.5) | 0;
      const p = (rowOff + x) << 2;
      roughDst[p] = rb;
      roughDst[p + 1] = rb;
      roughDst[p + 2] = rb;
      roughDst[p + 3] = 255;

      // 漫反射基色：深邃典雅的磨光青蓝大教堂石板（有效衬托彩窗焦散与黄铜星盘，彻底告别发白过曝！）
      const texVar = (macro - 0.5) * 14 + (grit - 0.5) * 9 - microPit * 14 + (speck - 0.5) * 5;
      let sr = baseR + tm.tone * 0.82 + tm.warm * 0.42 + texVar;
      let sg = baseG + tm.tone * 0.85 + tm.warm * 0.16 + texVar;
      let sb = baseB + tm.tone * 0.90 - tm.warm * 0.30 + texVar;

      // 天然冷石脉纹理
      sr = lerp(sr, sr - 26, veinMix * 0.85);
      sg = lerp(sg, sg - 22, veinMix * 0.85);
      sb = lerp(sb, sb - 16, veinMix * 0.85);

      // 倒角棱高光/背光 + 深色青灰砖缝接触 AO
      sr += bevHi * 14 - bevLo * 14;
      sg += bevHi * 14 - bevLo * 14;
      sb += bevHi * 16 - bevLo * 12;
      sr *= seamAO;
      sg *= seamAO;
      sb *= seamAO;

      const mr = groutR + (grit - 0.5) * 14 + (speck - 0.5) * 8;
      const mg = groutG + (grit - 0.5) * 14 + (speck - 0.5) * 8;
      const mb = groutB + (grit - 0.5) * 15 + (speck - 0.5) * 8;

      let r = lerp(mr, sr, slabMask);
      let g = lerp(mg, sg, slabMask);
      let b = lerp(mb, sb, slabMask);

      // 嵌砖细缝槽微暗 AO
      r = lerp(r, mr * 0.92, diamondGroove * 0.72);
      g = lerp(g, mg * 0.92, diamondGroove * 0.72);
      b = lerp(b, mb * 0.94, diamondGroove * 0.72);

      baseDst[p] = clampVal(r, 0, 255) | 0;
      baseDst[p + 1] = clampVal(g, 0, 255) | 0;
      baseDst[p + 2] = clampVal(b, 0, 255) | 0;
      baseDst[p + 3] = 255;
    }
  }

  // 无缝 3×3 Sobel 切线空间法线烘焙
  const nDst = normImg.data;
  const nScale = 3.9 * 0.25;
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

  baseCtx.putImageData(baseImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  normCtx.putImageData(normImg, 0, 0);

  // 在 1024×1024 高清画布上合成石材底层 + 纤毫毕现的皇家蓝金星盘拼花工艺
  mapCtx.drawImage(baseC, 0, 0, hiSz, hiSz);

  const tilePx = hiSz / gridN; // 256px / 砖
  for (let gx = 0; gx < gridN; gx++) {
    for (let gy = 0; gy < gridN; gy++) {
      const tx = gx * tilePx;
      const ty = gy * tilePx;

      // 砖内淡香槟金细嵌丝框（严格对齐 0.075 * tilePx = 19.2px 处法线/粗糙度微槽）
      const inset = tilePx * 0.075;
      mapCtx.strokeStyle = 'rgba(202, 166, 86, 0.54)';
      mapCtx.lineWidth = 2.0;
      mapCtx.strokeRect(tx + inset, ty + inset, tilePx - inset * 2, tilePx - inset * 2);

      // 砖心精致淡蓝金小星盘双环
      const cx = tx + tilePx * 0.5;
      const cy = ty + tilePx * 0.5;
      mapCtx.strokeStyle = 'rgba(204, 168, 90, 0.38)';
      mapCtx.lineWidth = 1.6;
      mapCtx.beginPath();
      mapCtx.arc(cx, cy, tilePx * 0.166, 0, Math.PI * 2);
      mapCtx.stroke();
      mapCtx.strokeStyle = 'rgba(28, 72, 174, 0.22)';
      mapCtx.lineWidth = 1.2;
      mapCtx.beginPath();
      mapCtx.arc(cx, cy, tilePx * 0.125, 0, Math.PI * 2);
      mapCtx.stroke();
    }
  }

  // 全部 5×5 砖角交点皇家深蓝菱形嵌砖 + 香槟金框 + 雪瓷白金四芒星（对齐曼哈顿半径 0.105 * 256 ≈ 26.8px）
  const diaR = tilePx * 0.102;
  for (let gx = 0; gx <= gridN; gx++) {
    for (let gy = 0; gy <= gridN; gy++) {
      const cx = gx * tilePx;
      const cy = gy * tilePx;

      mapCtx.fillStyle = '#1a4296';
      mapCtx.beginPath();
      mapCtx.moveTo(cx, cy - diaR);
      mapCtx.lineTo(cx + diaR, cy);
      mapCtx.lineTo(cx, cy + diaR);
      mapCtx.lineTo(cx - diaR, cy);
      mapCtx.closePath();
      mapCtx.fill();

      mapCtx.strokeStyle = '#d8b666';
      mapCtx.lineWidth = 2.4;
      mapCtx.stroke();

      // 菱心柔光四芒雪瓷星
      const sArm = diaR * 0.46;
      const sMid = diaR * 0.14;
      mapCtx.fillStyle = '#edf4ff';
      mapCtx.beginPath();
      mapCtx.moveTo(cx, cy - sArm);
      mapCtx.lineTo(cx + sMid, cy - sMid);
      mapCtx.lineTo(cx + sArm, cy);
      mapCtx.lineTo(cx + sMid, cy + sMid);
      mapCtx.lineTo(cx, cy + sArm);
      mapCtx.lineTo(cx - sMid, cy + sMid);
      mapCtx.lineTo(cx - sArm, cy);
      mapCtx.lineTo(cx - sMid, cy - sMid);
      mapCtx.closePath();
      mapCtx.fill();
    }
  }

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
 * 定制 CanvasTexture #5B：中殿中央巨型皇家蓝金八芒星盘大理石拼花圆徽（1024 x 1024）
 */
function buildCentralStarMedallionTexture(THREE, tracker) {
  const pack = createSafeCanvas(1024, 1024);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const S = 1024;
  const c = S * 0.5;

  ctx.clearRect(0, 0, S, S);

  // 外缘磨光青蓝石板与皇家深蓝镶嵌底盘（与磨光地砖完美融合，仿古黄铜星盘清晰穿透彩窗光影）
  const bg = ctx.createRadialGradient(c, c, 40, c, c, 496);
  bg.addColorStop(0.0, '#142f6e');
  bg.addColorStop(0.46, '#10265a');
  bg.addColorStop(0.56, '#6f82a2');
  bg.addColorStop(0.76, '#5c6f8f');
  bg.addColorStop(0.84, '#18367a');
  bg.addColorStop(0.95, '#7688a8');
  bg.addColorStop(1.0, 'rgba(118, 136, 168, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(c, c, 496, 0, Math.PI * 2);
  ctx.fill();

  // 深色青灰石槽嵌缝外廓（确保黄铜圆徽每一道同心环在彩窗光斑下清晰利落）
  [472, 402, 276, 122].forEach((r) => {
    ctx.strokeStyle = 'rgba(26, 36, 58, 0.72)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 多重仿古黄铜星盘同心嵌丝环
  const ringSpecs = [
    [472, 10, '#d8b35a'],
    [442, 4, '#efd07a'],
    [402, 8, '#c89e44'],
    [356, 3.5, '#b88d38'],
    [276, 9, '#dcb860'],
    [232, 4, '#f0d484'],
    [122, 6, '#dcb860'],
  ];
  for (let i = 0; i < ringSpecs.length; i++) {
    const [r, lw, col] = ringSpecs[i];
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 外圈 36 等分星盘方位刻度线
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    ctx.strokeStyle = major ? '#efd07a' : 'rgba(216, 179, 90, 0.72)';
    ctx.lineWidth = major ? 3.8 : 1.8;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 356, c + Math.sin(a) * 356);
    ctx.lineTo(c + Math.cos(a) * (major ? 400 : 382), c + Math.sin(a) * (major ? 400 : 382));
    ctx.stroke();
  }

  // 16 道辅光芒线
  ctx.strokeStyle = 'rgba(216, 179, 90, 0.62)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 124, c + Math.sin(a) * 124);
    ctx.lineTo(c + Math.cos(a) * 352, c + Math.sin(a) * 352);
    ctx.stroke();
  }

  // 宏伟八芒仿古黄铜嵌石主星（高对比明暗双面切角 + 深青靛石槽描边，穿透光影极度清晰）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
    const isMain = i % 2 === 0;
    const rTip = isMain ? 430 : 330;
    const rSide = isMain ? 105 : 86;
    const aL = a - Math.PI / 8;
    const aR = a + Math.PI / 8;

    // 左半亮锻黄铜面
    ctx.fillStyle = '#ebd07f';
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + Math.cos(aL) * rSide, c + Math.sin(aL) * rSide);
    ctx.lineTo(c + Math.cos(a) * rTip, c + Math.sin(a) * rTip);
    ctx.closePath();
    ctx.fill();

    // 右半沉稳仿古铜暗面
    ctx.fillStyle = '#a88234';
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + Math.cos(a) * rTip, c + Math.sin(a) * rTip);
    ctx.lineTo(c + Math.cos(aR) * rSide, c + Math.sin(aR) * rSide);
    ctx.closePath();
    ctx.fill();

    // 深靛蓝嵌槽外描边 + 亮金脊线
    ctx.strokeStyle = '#1e2842';
    ctx.lineWidth = 5.0;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(aL) * rSide, c + Math.sin(aL) * rSide);
    ctx.lineTo(c + Math.cos(a) * rTip, c + Math.sin(a) * rTip);
    ctx.lineTo(c + Math.cos(aR) * rSide, c + Math.sin(aR) * rSide);
    ctx.stroke();
  }

  // 中心皇家蓝宝石太阳星徽
  ctx.fillStyle = '#133580';
  ctx.beginPath();
  ctx.arc(c, c, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = '#f4d98c';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 52 : 18;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    else ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/**
 * 定制 CanvasTexture #5C：皇家蓝金酒红织锦仪典华毯（512 x 512）
 * 彻底压低廉价暗血红，融入沉稳低饱和酒红丝绒中幅 + 皇家深蓝金绣宽边 + 香槟金星芒织锦。
 */
function buildRoyalCeremonyCarpetTexture(THREE, tracker, { rx = 1, ry = 1 } = {}) {
  const pack = createSafeCanvas(512, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 512;
  const H = 512;

  // 外侧宽幅皇家深蓝丝绒边带（占上下各 18%，无缝融入皇家蓝金圣殿色盘）
  ctx.fillStyle = '#163375';
  ctx.fillRect(0, 0, W, H);

  // 中幅沉稳低饱和勃艮第酒红丝绒织锦（优雅克制，绝不刺眼暗血红）
  const centerGrad = ctx.createLinearGradient(0, 86, 0, H - 86);
  centerGrad.addColorStop(0.0, '#441a2b');
  centerGrad.addColorStop(0.22, '#5a2236');
  centerGrad.addColorStop(0.5, '#64273c');
  centerGrad.addColorStop(0.78, '#5a2236');
  centerGrad.addColorStop(1.0, '#441a2b');
  ctx.fillStyle = centerGrad;
  ctx.fillRect(0, 86, W, H - 172);

  // 细腻天鹅绒织纹肌理
  for (let y = 0; y < H; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255, 246, 224, 0.035)' : 'rgba(10, 18, 42, 0.06)';
    ctx.fillRect(0, y, W, 2);
  }

  // 双层香槟金丝刺绣宽镶边与皇家蓝内框
  const drawBorderBand = (yTop) => {
    ctx.fillStyle = '#d9b562';
    ctx.fillRect(0, yTop, W, 10);
    ctx.fillStyle = '#f3dc9a';
    ctx.fillRect(0, yTop + 14, W, 4);
    // 蓝带内精致金菱纹
    ctx.strokeStyle = 'rgba(235, 200, 118, 0.72)';
    ctx.lineWidth = 2.4;
    const midY = yTop < H * 0.5 ? yTop - 32 : yTop + 48;
    for (let x = 24; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, midY - 14);
      ctx.lineTo(x + 16, midY);
      ctx.lineTo(x, midY + 14);
      ctx.lineTo(x - 16, midY);
      ctx.closePath();
      ctx.stroke();
    }
  };
  drawBorderBand(76);
  drawBorderBand(H - 94);

  // 最外缘纤细淡金锁边
  ctx.fillStyle = '#e6c675';
  ctx.fillRect(0, 8, W, 6);
  ctx.fillRect(0, H - 14, W, 6);

  // 中幅暗金织锦星芒卷草暗纹
  ctx.strokeStyle = 'rgba(232, 198, 120, 0.28)';
  ctx.lineWidth = 2.0;
  for (let x = 64; x < W; x += 128) {
    for (let y = 160; y <= H - 160; y += 96) {
      ctx.beginPath();
      ctx.moveTo(x, y - 28);
      ctx.quadraticCurveTo(x + 10, y - 10, x + 28, y);
      ctx.quadraticCurveTo(x + 10, y + 10, x, y + 28);
      ctx.quadraticCurveTo(x - 10, y + 10, x - 28, y);
      ctx.quadraticCurveTo(x - 10, y - 10, x, y - 28);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: true, rx, ry });
}

/**
 * 定制 CanvasTexture #6：雪瓷釉面鎏金回纹花瓮/高脚花盆纹理（512 x 512）
 */
function buildPorcelainFretworkVaseTexture(THREE, tracker) {
  const pack = createSafeCanvas(512, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 512;
  const H = 512;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, '#fbfdff');
  g.addColorStop(0.45, '#f2f7ff');
  g.addColorStop(0.85, '#e5eefb');
  g.addColorStop(1.0, '#eef4fd');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 淡雅冰青瓷釉云丝微纹
  ctx.strokeStyle = 'rgba(165, 196, 232, 0.18)';
  ctx.lineWidth = 2;
  for (let y = 40; y < H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(W * 0.33, y - 12, W * 0.66, y + 12, W, y);
    ctx.stroke();
  }

  // 上腹皇家蓝釉细饰带 + 香槟金希腊回纹带
  const bandY = 148;
  ctx.fillStyle = '#1842a4';
  ctx.fillRect(0, bandY, W, 56);
  ctx.fillStyle = '#e5c470';
  ctx.fillRect(0, bandY - 8, W, 8);
  ctx.fillRect(0, bandY + 56, W, 8);

  // 精致香槟金连续希腊回纹（Meander / Fretwork）
  ctx.strokeStyle = '#f5dea0';
  ctx.lineWidth = 4.2;
  const step = 42.66;
  for (let i = 0; i < 12; i++) {
    const x = i * step;
    const y0 = bandY + 11;
    const y1 = bandY + 45;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x + step * 0.72, y1);
    ctx.lineTo(x + step * 0.72, y0);
    ctx.lineTo(x + step * 0.24, y0);
    ctx.lineTo(x + step * 0.24, y1 - 11);
    ctx.lineTo(x + step * 0.50, y1 - 11);
    ctx.lineTo(x + step * 0.50, y0 + 11);
    ctx.stroke();
  }

  // 下腹精致淡金莲瓣饰纹
  ctx.strokeStyle = 'rgba(218, 182, 96, 0.65)';
  ctx.lineWidth = 3.2;
  for (let i = 0; i < 16; i++) {
    const cx = (i + 0.5) * (W / 16);
    ctx.beginPath();
    ctx.moveTo(cx - 14, 368);
    ctx.quadraticCurveTo(cx, 290, cx + 14, 368);
    ctx.stroke();
  }
  ctx.fillStyle = '#dfbe6d';
  ctx.fillRect(0, 368, W, 7);

  // 口沿与足沿鎏金细边
  ctx.fillStyle = '#e6c572';
  ctx.fillRect(0, 12, W, 14);
  ctx.fillRect(0, H - 24, W, 12);

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: true, rx: 1, ry: 1 });
}

/**
 * 定制 CanvasTexture #7：清爽翠绿铃兰宽长叶（256 x 512 透明边缘渐变，带细腻平行叶脉）
 */
function buildBotanicalLilyLeafTexture(THREE, tracker) {
  const pack = createSafeCanvas(256, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 256;
  const H = 512;

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H - 10);
  ctx.bezierCurveTo(W * 0.10, H * 0.72, W * 0.08, H * 0.28, W * 0.5, 10);
  ctx.bezierCurveTo(W * 0.92, H * 0.28, W * 0.90, H * 0.72, W * 0.5, H - 10);
  ctx.closePath();

  const lg = ctx.createLinearGradient(0, H, 0, 0);
  lg.addColorStop(0.0, '#1e5b47');
  lg.addColorStop(0.45, '#2f8262');
  lg.addColorStop(0.82, '#4ba47c');
  lg.addColorStop(1.0, '#78c99d');
  ctx.fillStyle = lg;
  ctx.fill();
  ctx.clip();

  // 清爽叶面左右受光柔和明暗
  const sideG = ctx.createLinearGradient(0, 0, W, 0);
  sideG.addColorStop(0.0, 'rgba(18, 56, 42, 0.22)');
  sideG.addColorStop(0.46, 'rgba(180, 240, 205, 0.16)');
  sideG.addColorStop(0.54, 'rgba(18, 56, 42, 0.08)');
  sideG.addColorStop(1.0, 'rgba(160, 232, 194, 0.18)');
  ctx.fillStyle = sideG;
  ctx.fillRect(0, 0, W, H);

  // 铃兰标志性优雅弧形平行叶脉
  ctx.strokeStyle = 'rgba(202, 248, 220, 0.42)';
  ctx.lineWidth = 2.0;
  for (let s = -3; s <= 3; s++) {
    const f = s * 0.24;
    ctx.beginPath();
    ctx.moveTo(W * 0.5, H - 12);
    ctx.bezierCurveTo(
      W * (0.5 + f * 1.15), H * 0.68,
      W * (0.5 + f * 1.10), H * 0.30,
      W * 0.5, 12
    );
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(224, 255, 236, 0.72)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H - 12);
  ctx.lineTo(W * 0.5, 14);
  ctx.stroke();
  ctx.restore();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/**
 * 定制 CanvasTexture #8：多层透明渐变动态圣火舌纹理（256 x 384，告别实心白水滴/大蒜头）
 */
function buildStylizedFlameTexture(THREE, tracker) {
  const pack = createSafeCanvas(256, 384);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 256;
  const H = 384;

  ctx.clearRect(0, 0, W, H);

  // 外层柔雾暖金火焰辉羽
  const outerG = ctx.createRadialGradient(W * 0.5, H * 0.70, 12, W * 0.5, H * 0.54, W * 0.48);
  outerG.addColorStop(0.0, 'rgba(255, 238, 178, 0.92)');
  outerG.addColorStop(0.32, 'rgba(255, 186, 74, 0.78)');
  outerG.addColorStop(0.68, 'rgba(244, 128, 36, 0.34)');
  outerG.addColorStop(1.0, 'rgba(244, 128, 36, 0.0)');
  ctx.fillStyle = outerG;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H - 14);
  ctx.bezierCurveTo(W * 0.08, H * 0.86, W * 0.14, H * 0.42, W * 0.48, 16);
  ctx.bezierCurveTo(W * 0.68, H * 0.28, W * 0.94, H * 0.76, W * 0.5, H - 14);
  ctx.closePath();
  ctx.fill();

  // 中层飘逸跃动火舌
  const midG = ctx.createLinearGradient(0, H - 24, 0, 56);
  midG.addColorStop(0.0, 'rgba(255, 246, 204, 0.95)');
  midG.addColorStop(0.45, 'rgba(255, 206, 98, 0.84)');
  midG.addColorStop(0.85, 'rgba(255, 164, 62, 0.25)');
  midG.addColorStop(1.0, 'rgba(255, 164, 62, 0.0)');
  ctx.fillStyle = midG;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H - 22);
  ctx.bezierCurveTo(W * 0.24, H * 0.78, W * 0.34, H * 0.44, W * 0.55, 58);
  ctx.bezierCurveTo(W * 0.74, H * 0.42, W * 0.78, H * 0.78, W * 0.5, H - 22);
  ctx.closePath();
  ctx.fill();

  // 底部极细透暖白金火芯（绝非大白疙瘩）
  const coreG = ctx.createRadialGradient(W * 0.5, H * 0.78, 4, W * 0.5, H * 0.74, 54);
  coreG.addColorStop(0.0, 'rgba(255, 253, 236, 0.92)');
  coreG.addColorStop(0.55, 'rgba(255, 228, 148, 0.48)');
  coreG.addColorStop(1.0, 'rgba(255, 200, 100, 0.0)');
  ctx.fillStyle = coreG;
  ctx.fillRect(W * 0.22, H * 0.5, W * 0.56, H * 0.44);

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/**
 * 定制 CanvasTexture #9：雪白冰蓝真羽片羽毛笔羽面纹理（256 x 512）
 */
function buildFeatherQuillTexture(THREE, tracker) {
  const pack = createSafeCanvas(256, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 256;
  const H = 512;

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  // 真实优雅鹅毛羽轮廓（含自然羽片小缺口）
  ctx.beginPath();
  ctx.moveTo(W * 0.48, H - 16);
  ctx.bezierCurveTo(W * 0.22, H * 0.80, W * 0.14, H * 0.54, W * 0.22, H * 0.42);
  ctx.lineTo(W * 0.35, H * 0.39);
  ctx.lineTo(W * 0.20, H * 0.34);
  ctx.bezierCurveTo(W * 0.18, H * 0.18, W * 0.32, H * 0.06, W * 0.54, 12);
  ctx.bezierCurveTo(W * 0.82, H * 0.12, W * 0.86, H * 0.36, W * 0.76, H * 0.54);
  ctx.lineTo(W * 0.62, H * 0.58);
  ctx.lineTo(W * 0.74, H * 0.64);
  ctx.bezierCurveTo(W * 0.70, H * 0.80, W * 0.58, H * 0.90, W * 0.50, H - 16);
  ctx.closePath();

  const fg = ctx.createLinearGradient(0, H, 0, 0);
  fg.addColorStop(0.0, '#f8fbff');
  fg.addColorStop(0.55, '#eef6ff');
  fg.addColorStop(0.85, '#cfe8ff');
  fg.addColorStop(1.0, '#93c5fd');
  ctx.fillStyle = fg;
  ctx.fill();
  ctx.clip();

  // 细腻斜向羽枝丝缕
  ctx.strokeStyle = 'rgba(148, 190, 232, 0.42)';
  ctx.lineWidth = 1.6;
  for (let y = 26; y < H - 24; y += 7) {
    ctx.beginPath();
    ctx.moveTo(W * 0.49, y);
    ctx.lineTo(W * 0.10, y - 28);
    ctx.moveTo(W * 0.49, y);
    ctx.lineTo(W * 0.90, y - 24);
    ctx.stroke();
  }
  ctx.restore();

  // 中央温润象牙白羽轴
  ctx.strokeStyle = '#fff9eb';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(W * 0.49, H - 6);
  ctx.quadraticCurveTo(W * 0.47, H * 0.48, W * 0.52, 18);
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/**
 * 定制 CanvasTexture #10：八角仪典星盘控制台黄铜皇家蓝刻度盘（512 x 512）
 */
function buildAstrolabeDialTexture(THREE, tracker) {
  const pack = createSafeCanvas(512, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const S = 512;
  const c = S * 0.5;

  const bg = ctx.createRadialGradient(c, c, 24, c, c, 248);
  bg.addColorStop(0.0, '#10275e');
  bg.addColorStop(0.62, '#173c8e');
  bg.addColorStop(0.86, '#0d1f4c');
  bg.addColorStop(1.0, '#d8b45c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  [234, 212, 174, 128, 72].forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? '#f0d284' : 'rgba(147, 197, 253, 0.7)';
    ctx.lineWidth = idx === 0 ? 7 : 2.5;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 48 等分星盘角度刻度
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const major = i % 4 === 0;
    ctx.strokeStyle = major ? '#fef3c7' : 'rgba(186, 230, 253, 0.6)';
    ctx.lineWidth = major ? 2.6 : 1.2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * (major ? 176 : 192), c + Math.sin(a) * (major ? 176 : 192));
    ctx.lineTo(c + Math.cos(a) * 212, c + Math.sin(a) * 212);
    ctx.stroke();
  }

  // 仪典档位纯几何星月标徽（零字母）
  const drawDialStar = (sx, sy, rOut, rIn, pts, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let p = 0; p < pts * 2; p++) {
      const r = p % 2 === 0 ? rOut : rIn;
      const a = (p / (pts * 2)) * Math.PI * 2 - Math.PI * 0.5;
      if (p === 0) ctx.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      else ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawDialStar(c, 74, 15, 6, 8, '#fef3c7');
  drawDialStar(c, S - 74, 12, 5, 4, '#fef3c7');
  drawDialStar(c, c - 46, 9, 3.6, 6, '#bae6fd');

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/**
 * 定制 CanvasTexture #11：皇家仪式讲坛正面蓝金织锦垂布（512 x 512）
 */
function buildPodiumDrapeTexture(THREE, tracker) {
  const pack = createSafeCanvas(512, 512);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 512;
  const H = 512;

  const bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0.0, '#0e255e');
  bg.addColorStop(0.25, '#19429e');
  bg.addColorStop(0.5, '#1e4db8');
  bg.addColorStop(0.75, '#19429e');
  bg.addColorStop(1.0, '#0e255e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 鎏金内外绣花框
  ctx.strokeStyle = '#e8c770';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, W - 40, H - 72);
  ctx.strokeStyle = '#f8e6ad';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, 38, W - 76, H - 108);

  // 下方暗纹八芒冰晶织锦
  const cx = W * 0.5;
  const cy = H * 0.45;
  ctx.strokeStyle = 'rgba(244, 215, 136, 0.52)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 112, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
    ctx.stroke();
  }

  // 底部精致香槟金流苏边
  ctx.fillStyle = '#d9b35a';
  ctx.fillRect(0, H - 52, W, 12);
  for (let x = 6; x < W; x += 12) {
    ctx.fillStyle = x % 24 === 0 ? '#f8e2a0' : '#c69a3d';
    ctx.fillRect(x, H - 40, 6, 40);
  }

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

  // 1.1 共享基础 PBR 材质（雪瓷大理石、皇家深蓝、香槟鎏金、温润胡桃木；安全挂载 PBR 法线与粗糙度）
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

  const hasCavityAO = typeof H.applyVerticalCavityAO === 'function';
  function bakeCavityAO(geo, opts) {
    if (hasCavityAO && geo) H.applyVerticalCavityAO(geo, opts);
    return geo;
  }

  const darkWoodRaw = safePbrTex(() => worldTex?.woodPlanks?.('dark'));
  const darkWoodBase = darkWoodRaw?.isTexture ? darkWoodRaw : (darkWoodRaw?.map || null);
  const darkWoodTex = cloneTrackedTexture(tracker, darkWoodBase, 2.0, 2.0, true);
  const darkWoodNorm = darkWoodRaw?.normalMap || darkWoodBase?.userData?.normalMap || walnutNormal;
  const darkWoodRough = darkWoodRaw?.roughnessMap || darkWoodBase?.userData?.roughnessMap || walnutRough;

  const carvedMarbleRaw = worldTex?.carvedMarble?.();
  const carvedMarbleBase = carvedMarbleRaw?.isTexture ? carvedMarbleRaw : (carvedMarbleRaw?.map || null);
  const carvedMarbleNorm = carvedMarbleRaw?.normalMap || carvedMarbleBase?.userData?.normalMap || marbleNormal;
  const carvedMarbleRough = carvedMarbleRaw?.roughnessMap || carvedMarbleBase?.userData?.roughnessMap || marbleRough;
  const porcelainMarbleTex = cloneTrackedTexture(tracker, carvedMarbleBase || texLib?.marble?.map || null, 2.2, 2.2, true);
  const marbleMapTex = cloneTrackedTexture(tracker, carvedMarbleBase || texLib?.marble?.map || null, 3.2, 3.2, true);
  const wallMarbleTex = cloneTrackedTexture(tracker, carvedMarbleBase || texLib?.marble?.map || null, 8.0, 3.2, true);

  // 丝缎微磨润雪瓷大理石拼花砖 3 通道 PBR（4×4 大砖 1024 漫反射 + 512 法线/粗糙度，repeat 6.5×3.25）+ 皇家蓝金酒红织锦华毯
  const porcelainFloorPbr = buildPorcelainStarFloorPbr(THREE, tracker, { rx: 6.5, ry: 3.25 });
  const porcelainFloorTex = porcelainFloorPbr ? porcelainFloorPbr.map : porcelainMarbleTex;
  const centralStarTex = buildCentralStarMedallionTexture(THREE, tracker);
  const carpetMainTex = buildRoyalCeremonyCarpetTexture(THREE, tracker, { rx: 9.5, ry: 1.0 })
    || cloneTrackedTexture(tracker, worldTex.royalCarpet('#4c1d2e', '#e6c36b'), 9.5, 1.0, true);
  const carpetAisleTex = buildRoyalCeremonyCarpetTexture(THREE, tracker, { rx: 3.35, ry: 1.0 })
    || cloneTrackedTexture(tracker, worldTex.royalCarpet('#4c1d2e', '#e6c36b'), 1.2, 3.8, true);
  if (carpetAisleTex && carpetAisleTex.isTexture) {
    carpetAisleTex.center.set(0.5, 0.5);
    carpetAisleTex.rotation = Math.PI * 0.5;
    carpetAisleTex.needsUpdate = true;
  }
  const podiumDrapeTex = buildPodiumDrapeTexture(THREE, tracker);
  const vaseFretworkTex = buildPorcelainFretworkVaseTexture(THREE, tracker);
  const lilyLeafTex = buildBotanicalLilyLeafTexture(THREE, tracker);
  const stylizedFlameTex = buildStylizedFlameTexture(THREE, tracker);
  const featherQuillTex = buildFeatherQuillTexture(THREE, tracker);
  const astrolabeDialTex = buildAstrolabeDialTexture(THREE, tracker);

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial(porcelainFloorPbr
    ? {
        map: porcelainFloorPbr.map,
        normalMap: porcelainFloorPbr.normalMap,
        normalScale: new THREE.Vector2(0.64, 0.64),
        roughnessMap: porcelainFloorPbr.roughnessMap,
        color: 0xeef3fb,
        roughness: 1.0,
        metalness: 0.06,
        envMapIntensity: 0.78,
      }
    : {
        ...(porcelainFloorTex ? { map: porcelainFloorTex } : {}),
        ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
        ...(carvedMarbleRough ? { roughnessMap: carvedMarbleRough } : {}),
        color: 0x8696b2,
        roughness: 0.46,
        metalness: 0.06,
        envMapIntensity: 0.78,
      }));
  const darkWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(wallMarbleTex ? { map: wallMarbleTex } : {}),
    ...(ashlarNormal ? { normalMap: ashlarNormal, normalScale: new THREE.Vector2(0.42, 0.42) } : (carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.38, 0.38) } : {})),
    ...(ashlarRough ? { roughnessMap: ashlarRough } : (carvedMarbleRough ? { roughnessMap: carvedMarbleRough } : {})),
    color: 0xdbe3ef,
    roughness: 0.80,
    metalness: 0.04,
  }));
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(porcelainMarbleTex ? { map: porcelainMarbleTex } : {}),
    ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.34, 0.34) } : {}),
    ...(carvedMarbleRough ? { roughnessMap: carvedMarbleRough } : {}),
    color: 0xe2e9f4,
    roughness: 0.72,
    metalness: 0.05,
  }));
  const porcelainAoMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(porcelainMarbleTex ? { map: porcelainMarbleTex } : {}),
    ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(carvedMarbleRough ? { roughnessMap: carvedMarbleRough } : {}),
    color: 0xe0e8f3,
    roughness: 0.74,
    metalness: 0.05,
    vertexColors: hasCavityAO,
  }));
  const marbleStageMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marbleMapTex ? { map: marbleMapTex } : {}),
    ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
    ...(carvedMarbleRough ? { roughnessMap: carvedMarbleRough } : {}),
    color: 0xeaf0fa,
    roughness: 0.46,
    metalness: 0.06,
    envMapIntensity: 0.72,
  }));
  const marbleStageAoMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marbleMapTex ? { map: marbleMapTex } : {}),
    ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.34, 0.34) } : {}),
    ...(carvedMarbleRough ? { roughnessMap: carvedMarbleRough } : {}),
    color: 0xe6edf8,
    roughness: 0.48,
    metalness: 0.06,
    envMapIntensity: 0.72,
    vertexColors: hasCavityAO,
  }));
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3c29,
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...(darkWoodNorm ? { normalMap: darkWoodNorm, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    ...(darkWoodRough ? { roughnessMap: darkWoodRough } : {}),
    roughness: 0.56,
    metalness: 0.08,
  }));
  const walnutAoMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x62402b,
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...(darkWoodNorm ? { normalMap: darkWoodNorm, normalScale: new THREE.Vector2(0.50, 0.50) } : {}),
    ...(darkWoodRough ? { roughnessMap: darkWoodRough } : {}),
    roughness: 0.54,
    metalness: 0.09,
    vertexColors: hasCavityAO,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4c068,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x5c4215),
    emissiveIntensity: 0.18,
    roughness: 0.30,
    metalness: 0.84,
    envMapIntensity: 1.40,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbe944a,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x5c4215),
    emissiveIntensity: 0.16,
    roughness: 0.34,
    metalness: 0.80,
    envMapIntensity: 1.32,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3d64,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x101c32),
    emissiveIntensity: 0.14,
    roughness: 0.36,
    metalness: 0.78,
  }));
  const royalEnamelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1644a8,
    ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.20, 0.20) } : {}),
    ...(marbleRough ? { roughnessMap: marbleRough } : {}),
    roughness: 0.36,
    metalness: 0.20,
  }));
  const vaultCeilingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x10224e,
    roughness: 0.80,
    metalness: 0.14,
    side: THREE.DoubleSide,
  }));

  // 1.2 抛光雪瓷星盘拼花地坪、中央巨型星盘圆徽、皇家蓝金酒红仪典华毯与主角落地接触阴影
  const floorMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(52, 26)), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, 0, -1.5);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // 地面雪瓷大理石镶边与香槟金嵌条（勾勒中轴华毯廊道）
  const borderBarGeo = tracker.geo(new THREE.BoxGeometry(44, 0.010, 0.34));
  [-1.92, 2.32].forEach((bz) => {
    const bar = new THREE.Mesh(borderBarGeo, marbleStageMat);
    bar.position.set(0, 0.005, bz);
    bar.receiveShadow = true;
    group.add(bar);
  });

  // 横贯东西主仪典华毯（皇家深蓝金宽边 × 低饱和酒红丝绒织锦）
  const carpetHMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetMainTex,
    ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    roughness: 0.84,
    metalness: 0.06,
  }));
  const carpetH = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(41.5, 3.40)), carpetHMat);
  carpetH.rotation.x = -Math.PI * 0.5;
  carpetH.position.set(0, 0.013, 0.2);
  carpetH.receiveShadow = true;
  group.add(carpetH);

  // 纵贯中央通往演说高台仪典华毯
  const carpetVMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetAisleTex,
    ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    roughness: 0.84,
    metalness: 0.06,
  }));
  // 纵贯中央通往演说高台仪典华毯（延长至镜头前沿 z=+7.50，配两侧贴地金边与前端织锦金穗收口，告别断头红门垫！）
  const carpetV = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.0, 12.4)), carpetVMat);
  carpetV.rotation.x = -Math.PI * 0.5;
  carpetV.position.set(0, 0.016, 1.3);
  carpetV.receiveShadow = true;
  group.add(carpetV);

  // 纵毯前段左右贴地香槟金压边条（精准衔接前移后中央星盘外缘 z=2.34m 延伸至前景 z=7.50m）及前沿织锦鎏金收口流苏条
  const vEdgeStripGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.008, 5.12));
  [-2.0, 2.0].forEach((ex) => {
    const edgeBar = new THREE.Mesh(vEdgeStripGeo, goldMat);
    edgeBar.position.set(ex, 0.018, 4.94);
    group.add(edgeBar);
  });
  const vEndHemBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.06, 0.010, 0.11)), goldMat);
  vEndHemBar.position.set(0, 0.019, 7.50);
  const vEndBlueStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.96, 0.011, 0.14)), royalEnamelMat);
  vEndBlueStrip.position.set(0, 0.018, 7.38);
  group.add(vEndHemBar, vEndBlueStrip);

  // 十字华毯交汇处镶嵌：抛光雪瓷×皇家蓝金八芒星盘大理石圆徽（外径微缩 14% 至 R=2.28m、中心沿 +Z 前移至 z=1.16m，
  // 12 点外缘金环 z=-1.162m 与圆台底层台阶蓝压边 z=-1.516m 之间留出 0.354m 清晰地面留白，360° 完整闭合零互插！）
  const starMedallionZ = 1.16;
  if (centralStarTex) {
    const starMedallionMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: centralStarTex,
      color: 0xf0f4fc,
      ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(carvedMarbleRough ? { roughnessMap: carvedMarbleRough } : {}),
      roughness: 0.44,
      metalness: 0.14,
      envMapIntensity: 0.82,
      transparent: true,
      alphaTest: 0.08,
    }));
    const starMedallion = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.28, 64)), starMedallionMat);
    starMedallion.rotation.x = -Math.PI * 0.5;
    starMedallion.position.set(0, 0.020, starMedallionZ);
    starMedallion.receiveShadow = true;
    group.add(starMedallion);
  }

  // 中央红毯星盘圆徽外缘：实净香槟金双层立体压边环 + 皇家蓝珐琅镶槽 + 八方位金扣（360° 全闭合无互插）
  {
    const medallionRimGroup = new THREE.Group();
    medallionRimGroup.position.set(0, 0, starMedallionZ);

    const outerGoldRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(2.28, 0.042, 12, 72)),
      goldMat
    );
    outerGoldRim.rotation.x = Math.PI * 0.5;
    outerGoldRim.scale.set(1.0, 1.0, 0.34);
    outerGoldRim.position.y = 0.022;
    outerGoldRim.receiveShadow = true;

    const innerGoldRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(2.17, 0.022, 10, 72)),
      goldMat
    );
    innerGoldRim.rotation.x = Math.PI * 0.5;
    innerGoldRim.scale.set(1.0, 1.0, 0.35);
    innerGoldRim.position.y = 0.023;

    const enamelInlayRing = new THREE.Mesh(
      tracker.geo(new THREE.RingGeometry(2.18, 2.27, 64)),
      royalEnamelMat
    );
    enamelInlayRing.rotation.x = -Math.PI * 0.5;
    enamelInlayRing.position.y = 0.0225;

    medallionRimGroup.add(outerGoldRim, innerGoldRim, enamelInlayRing);

    const claspGeo = tracker.geo(new THREE.OctahedronGeometry(0.056, 0));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const isCardinal = i % 2 === 0;
      const clasp = new THREE.Mesh(claspGeo, goldMat);
      clasp.position.set(Math.cos(a) * 2.225, 0.026, Math.sin(a) * 2.225);
      clasp.rotation.y = -a + Math.PI * 0.25;
      clasp.scale.set(isCardinal ? 1.22 : 0.90, 0.26, isCardinal ? 1.22 : 0.90);
      medallionRimGroup.add(clasp);
    }
    group.add(medallionRimGroup);
  }

  // 红毯交汇处的阿斯拉鎏金魔纹微光感应贴片（极克制柔辉，绝不冲淡仿古黄铜星盘与希尔维亚双靴接地阴影！）
  const floorDecalTex = texLib?.arcaneFloorDecal?.map || worldTex.roseWindow('cathedral_violet');
  const floorDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: floorDecalTex,
    color: 0xb8d4f8,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const floorDecal = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.10, 48)), floorDecalMat);
  floorDecal.rotation.x = -Math.PI * 0.5;
  floorDecal.position.set(0, 0.024, starMedallionZ);
  floorDecal.renderOrder = 2;
  group.add(floorDecal);

  // 1.2B 大教堂宝石彩绘玻璃落地 & 柱脚物理调制投射光斑（DstColor × Src + Dst 调制叠加：深色石砖缝与仿古黄铜星盘 100% 清晰穿透可见！）
  const stainedCaustics = [];
  const tuneAuditoriumModulatedCaustics = (handle) => {
    if (!handle) return handle;
    const u = handle.material && handle.material.uniforms;
    if (u) {
      if (u.uColA) u.uColA.value.setHex(0x2d63e0);
      if (u.uColB) u.uColB.value.setHex(0x4fd4fa);
      if (u.uColC) u.uColC.value.setHex(0x8a5ce8);
      if (u.uColD) u.uColD.value.setHex(0xf7d78c);
    }
    if (handle.material) {
      handle.material.blending = THREE.CustomBlending;
      handle.material.blendEquation = THREE.AddEquation;
      handle.material.blendSrc = THREE.DstColorFactor;
      handle.material.blendDst = THREE.OneFactor;
      handle.material.blendEquationAlpha = THREE.AddEquation;
      handle.material.blendSrcAlpha = THREE.ZeroFactor;
      handle.material.blendDstAlpha = THREE.OneFactor;
      handle.material.depthWrite = false;
      handle.material.depthTest = true;
      if (typeof handle.material.fragmentShader === 'string') {
        const origOuter =
          '          float edgeX = smoothstep(0.0, 0.08, p.x) * smoothstep(0.0, 0.08, 1.0 - p.x);\n' +
          '          float edgeY = smoothstep(0.0, 0.09, p.y) * smoothstep(0.0, 0.24, 1.0 - p.y);\n' +
          '          float outerFade = edgeX * edgeY;';
        const nextOuter =
          '          float edgeX = smoothstep(0.0, 0.16, p.x) * smoothstep(0.0, 0.16, 1.0 - p.x);\n' +
          '          float edgeY = smoothstep(0.0, 0.14, p.y) * smoothstep(0.0, 0.28, 1.0 - p.y);\n' +
          '          float uvEdgeX = smoothstep(0.0, 0.20, uv.x) * smoothstep(0.0, 0.20, 1.0 - uv.x);\n' +
          '          float uvEdgeY = smoothstep(0.0, 0.16, uv.y) * smoothstep(0.0, 0.24, 1.0 - uv.y);\n' +
          '          float radDist = length((uv - vec2(0.5, 0.48)) * vec2(1.88, 1.94));\n' +
          '          float radialFeather = 1.0 - smoothstep(0.48, 1.02, radDist);\n' +
          '          float organicBreak = 0.86 + 0.14 * sin(uv.x * 13.0 + uv.y * 7.0) * cos(uv.y * 11.0 - uv.x * 5.0);\n' +
          '          float outerFade = edgeX * edgeY * uvEdgeX * uvEdgeY * (0.24 + 0.76 * radialFeather) * organicBreak;';
        if (handle.material.fragmentShader.includes(origOuter)) {
          handle.material.fragmentShader = handle.material.fragmentShader.replace(origOuter, nextOuter);
          handle.material.needsUpdate = true;
        }
      }
    }
    if (handle.mesh) handle.mesh.renderOrder = 2;
    return handle;
  };
  if (typeof H.createStainedGlassCaustics === 'function') {
    const centralCaustics = tuneAuditoriumModulatedCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'cathedral_violet',
      width: 14.2,
      length: 9.6,
      skewX: 0.32,
      opacity: 0.56,
      windowCount: 4,
      hasRoseCenter: true,
      elevation: 0.026,
      pillarZones: [
        // 前景左右巨柱脚柱面斜洒蓝紫彩玻光斑（与 x=±7.95, z=5.12 簇柱毫米级贴合）
        { x: -7.95, y: 0.22, z: 5.12, radius: 0.65, height: 3.35, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.12 },
        { x:  7.95, y: 0.22, z: 5.12, radius: 0.65, height: 3.35, arcLength: Math.PI * 0.92, arcStart:  Math.PI * 0.62 },
        // 中央圣龛左右主簇柱柱脚蓝紫光斑（x=±4.8, z=-9.4）
        { x: -4.80, y: 0.22, z: -9.40, radius: 0.56, height: 3.60, arcLength: Math.PI * 0.88, arcStart: -Math.PI * 0.44 },
        { x:  4.80, y: 0.22, z: -9.40, radius: 0.56, height: 3.60, arcLength: Math.PI * 0.88, arcStart: -Math.PI * 0.44 },
      ],
    }));
    if (centralCaustics.mesh) {
      centralCaustics.mesh.position.set(0.32, 0.026, 1.55);
    }
    group.add(centralCaustics);
    stainedCaustics.push(centralCaustics);

    // 主席台三阶磨光石高台面玫瑰彩窗调制投射光斑（y=0.872 干净浮于 stageRug y=0.86 之上，0 Z-fighting！）
    const stageCaustics = tuneAuditoriumModulatedCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'cathedral_violet',
      width: 5.8,
      length: 4.5,
      skewX: 0.24,
      opacity: 0.50,
      windowCount: 2,
      hasRoseCenter: true,
      elevation: 0.872,
    }));
    stageCaustics.position.set(0.18, 0, -5.05);
    group.add(stageCaustics);
    stainedCaustics.push(stageCaustics);
  }

  // 主角希尔维亚三层深靛青贴地双靴接触阴影组（宽幅柔和环境影 + 紧致核心影 + 双靴底精确双瓣暗影；
  // renderOrder 严格高于星盘/魔纹(2)/彩窗光斑(3)，depthWrite:false，彻底根治亮地面冲淡靴影漂浮感！）
  function buildSoftRadialShadowTex(stops) {
    const pack = createSafeCanvas(128, 128);
    if (!pack) return null;
    const { canvas, ctx } = pack;
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    for (let i = 0; i < stops.length; i++) {
      g.addColorStop(stops[i][0], `rgba(255,255,255,${stops[i][1]})`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const bootShadowTex = buildSoftRadialShadowTex([
    [0.0, 1.0],
    [0.42, 0.88],
    [0.72, 0.42],
    [0.92, 0.08],
    [1.0, 0.0],
  ]);
  const ambientShadowTex = buildSoftRadialShadowTex([
    [0.0, 0.92],
    [0.36, 0.68],
    [0.68, 0.28],
    [0.90, 0.06],
    [1.0, 0.0],
  ]);
  function makeShadowLayer(w, d, colorHex, opacity, tex, renderOrder) {
    const geo = tracker.geo(new THREE.PlaneGeometry(w, d));
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      color: colorHex,
      ...(tex ? { alphaMap: tex } : {}),
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }));
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = renderOrder;
    return m;
  }
  const playerContactShadow = new THREE.Group();
  playerContactShadow.name = 'auditorium_sylvia_contact_shadow';
  const sAmbient = makeShadowLayer(1.32, 0.72, 0x0b1636, 0.46, ambientShadowTex, 8);
  sAmbient.position.set(0, 0.0, -0.05);
  const sCore = makeShadowLayer(0.86, 0.40, 0x060f28, 0.58, bootShadowTex, 9);
  sCore.position.set(0, 0.001, -0.05);
  const sBootLeft = makeShadowLayer(0.36, 0.22, 0x04081a, 0.80, bootShadowTex, 10);
  sBootLeft.position.set(-0.18, 0.002, -0.04);
  const sBootRight = makeShadowLayer(0.36, 0.22, 0x04081a, 0.80, bootShadowTex, 10);
  sBootRight.position.set(0.16, 0.002, -0.01);
  playerContactShadow.add(sAmbient, sCore, sBootLeft, sBootRight);
  playerContactShadow.position.set(0, 0.030, 2.05);
  group.add(playerContactShadow);

  // 1.3 宏伟礼堂围合建筑外壳：后壁、左右侧壁、高挑肋拱星穹顶
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(49, 15.6, 0.9)), darkWallMat);
  backWall.name = 'auditorium_back_wall';
  backWall.position.set(0, 7.6, -11.0);
  backWall.receiveShadow = true;
  group.add(backWall);

  // 中央后壁突出的哥特圣龛壁框
  const apseFrameGeo = tracker.geo(new THREE.BoxGeometry(10.6, 13.8, 0.7));
  const apseBack = new THREE.Mesh(apseFrameGeo, darkWallMat);
  apseBack.name = 'auditorium_apse_back';
  apseBack.position.set(0, 6.9, -10.55);
  group.add(apseBack);

  // 左右侧墙与雪瓷×皇家蓝金护墙板
  const sideWallGeo = tracker.geo(new THREE.BoxGeometry(0.9, 15.6, 23.0));
  const wainscotGeo = tracker.geo(new THREE.BoxGeometry(0.24, 3.1, 22.0));
  const wainscotTrimGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.14, 22.0));
  const wainscotBlueGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.42, 22.0));
  [-22.2, 22.2].forEach((sx) => {
    const sw = new THREE.Mesh(sideWallGeo, darkWallMat);
    sw.position.set(sx, 7.6, -0.6);
    group.add(sw);
    const inX = sx > 0 ? sx - 0.5 : sx + 0.5;
    const ws = new THREE.Mesh(wainscotGeo, porcelainMat);
    ws.position.set(inX, 1.55, -0.6);
    const wsBlue = new THREE.Mesh(wainscotBlueGeo, royalEnamelMat);
    wsBlue.position.set(inX, 2.75, -0.6);
    const wsGold = new THREE.Mesh(wainscotTrimGeo, goldMat);
    wsGold.position.set(inX, 3.10, -0.6);
    group.add(ws, wsBlue, wsGold);
  });

  // 高耸弧形哥特星穹拱顶与 7 道雪瓷白石鎏金肋拱
  const roofCurve = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(12.2, 12.2, 48.0, 24, 1, true, 0, Math.PI)),
    vaultCeilingMat
  );
  roofCurve.name = 'auditorium_roof_curve';
  roofCurve.rotation.z = Math.PI * 0.5;
  roofCurve.rotation.y = Math.PI * 0.5;
  roofCurve.scale.set(1.0, 1.0, 0.46);
  roofCurve.position.set(0, 10.6, -2.0);
  group.add(roofCurve);

  // 平封暗顶板防穿帮（far.js 可逆替换为升穹星穹顶）
  const topCap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(50, 25)), vaultCeilingMat);
  topCap.name = 'auditorium_top_cap';
  topCap.rotation.x = Math.PI * 0.5;
  topCap.position.set(0, 14.8, -1.6);
  group.add(topCap);

  // 6 道对称横向石拱肋与金饰悬垂键石（移除中轴 rx=0.0 肋拱，彻底释放中央玫瑰彩窗 12 点钟视野！）
  const ribGeo = tracker.geo(new THREE.TorusGeometry(9.8, 0.22, 10, 32, Math.PI));
  const bossGeo = tracker.geo(new THREE.OctahedronGeometry(0.30, 0));
  [-18.0, -12.0, -6.0, 6.0, 12.0, 18.0].forEach((rx) => {
    const rib = new THREE.Mesh(ribGeo, porcelainMat);
    rib.position.set(rx, 9.6, -2.0);
    rib.rotation.y = Math.PI * 0.5;
    rib.scale.set(1.02, 0.62, 1.0);
    group.add(rib);

    const boss = new THREE.Mesh(bossGeo, goldMat);
    boss.position.set(rx, 15.65, -2.0);
    group.add(boss);
  });

  // 贯穿东西的两道雪瓷哥特檐口横梁（后墙 cz=-10.45 拆分为 [-22.75..-5.05] 与 [+5.05..+22.75] 两段，让中央玫瑰彩窗 100% 净空！）
  const corniceFrontGeo = tracker.geo(new THREE.BoxGeometry(45.5, 0.38, 0.68));
  const corniceFrontGoldGeo = tracker.geo(new THREE.BoxGeometry(45.5, 0.09, 0.76));
  const corniceRearSegGeo = tracker.geo(new THREE.BoxGeometry(17.7, 0.38, 0.68));
  const corniceRearGoldSegGeo = tracker.geo(new THREE.BoxGeometry(17.7, 0.09, 0.76));

  [-13.9, 13.9].forEach((rx) => {
    const rc = new THREE.Mesh(corniceRearSegGeo, porcelainMat);
    rc.position.set(rx, 10.95, -10.45);
    const rcg = new THREE.Mesh(corniceRearGoldSegGeo, goldMat);
    rcg.position.set(rx, 10.74, -10.45);
    group.add(rc, rcg);
  });

  const fc = new THREE.Mesh(corniceFrontGeo, porcelainMat);
  fc.position.set(0, 10.95, 5.2);
  const fcg = new THREE.Mesh(corniceFrontGoldGeo, goldMat);
  fcg.position.set(0, 10.74, 5.2);
  group.add(fc, fcg);

  // 1.4 中央巍峨演说高台与重塑皇家仪式讲坛（x = 0, z = -4.6）
  const stageGroup = new THREE.Group();
  stageGroup.position.set(0, 0, -4.6);
  group.add(stageGroup);

  // 三级半圆形雪瓷白玉金边台阶（与前景星阵圆盘 12 点外缘留出 >= 0.35m 清晰地面留白，零互插）
  const tierSpecs = [
    { r: 2.98, h: 0.28, y: 0.14 },
    { r: 2.68, h: 0.28, y: 0.42 },
    { r: 2.38, h: 0.28, y: 0.70 },
  ];
  tierSpecs.forEach((ts) => {
    const step = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(ts.r, ts.r + 0.06, ts.h, 36)),
      marbleStageMat
    );
    step.position.y = ts.y;
    step.receiveShadow = true;
    step.castShadow = true;
    stageGroup.add(step);

    const goldRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ts.r + 0.02, 0.030, 8, 40)),
      goldMat
    );
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = ts.y + ts.h * 0.48;
    stageGroup.add(goldRim);
  });

  // 高台后部延伸白玉仪典台基
  const stageBackDeck = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.2, 0.84, 3.6)),
    marbleStageMat
  );
  stageBackDeck.position.set(0, 0.42, -1.7);
  stageBackDeck.receiveShadow = true;
  stageGroup.add(stageBackDeck);

  // 高台皇家蓝金酒红织锦圆毯
  const stageRug = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.00, 2.00, 0.02, 40)),
    carpetVMat
  );
  stageRug.position.y = 0.85;
  stageGroup.add(stageRug);

  // 重塑阿斯拉皇家仪式讲坛（微撤至高台深处 z=0.60，为主角头顶与盾徽/星核留足呼吸间距！）
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(0, 0.84, 0.60);
  stageGroup.add(lecternGroup);

  // (a) 雪瓷大理石双层八角雕花底座 + 优雅凹腰曲线大理石讲坛主体（校准至 1.14m 讲台面，匹配 1.65m 主角人体工学！）
  const lecPlinthProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.74, 0.0),
    new THREE.Vector2(0.72, 0.095),
    new THREE.Vector2(0.62, 0.165),
    new THREE.Vector2(0.54, 0.24),
    new THREE.Vector2(0.45, 0.36),
    new THREE.Vector2(0.41, 0.58),
    new THREE.Vector2(0.47, 0.80),
    new THREE.Vector2(0.56, 0.97),
    new THREE.Vector2(0.62, 1.06),
    new THREE.Vector2(0.002, 1.08),
  ];
  const lecPedestalGeo = tracker.geo(new THREE.LatheGeometry(lecPlinthProfile, 8));
  lecPedestalGeo.rotateY(Math.PI / 8);
  lecPedestalGeo.scale(1.16, 1.0, 0.78);
  bakeCavityAO(lecPedestalGeo, {
    shadowColor: 0x5c7298,
    bottomBand: 0.20,
    bottomStrength: 0.22,
    topBand: 0.14,
    topStrength: 0.14,
    downwardStrength: 0.20,
    cavityBands: [{ y: 0.58, halfSpan: 0.20, strength: 0.18 }],
  });
  const lecPedestal = new THREE.Mesh(lecPedestalGeo, marbleStageAoMat);
  lecPedestal.castShadow = true;
  lecPedestal.receiveShadow = true;
  lecternGroup.add(lecPedestal);

  // 底座与坛腰三层香槟金鎏金压边环 + 4 根转角细雕雪瓷小簇柱
  [
    { y: 0.17, sx: 0.73, sz: 0.50 },
    { y: 0.58, sx: 0.51, sz: 0.35 },
    { y: 1.01, sx: 0.68, sz: 0.46 },
  ].forEach((rg) => {
    const rMesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.0, 0.028, 8, 28)), goldMat);
    rMesh.rotation.x = Math.PI * 0.5;
    rMesh.scale.set(rg.sx, rg.sz, 1.0);
    rMesh.position.y = rg.y;
    lecternGroup.add(rMesh);
  });
  const lecCornerColGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.80, 10));
  const lecCornerRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.011, 8, 16));
  [[-0.50, 0.32], [0.50, 0.32], [-0.50, -0.32], [0.50, -0.32]].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(lecCornerColGeo, porcelainMat);
    col.position.set(cx, 0.59, cz);
    const rTop = new THREE.Mesh(lecCornerRingGeo, goldMat);
    rTop.rotation.x = Math.PI * 0.5;
    rTop.position.set(cx, 0.96, cz);
    const rBot = new THREE.Mesh(lecCornerRingGeo, goldMat);
    rBot.rotation.x = Math.PI * 0.5;
    rBot.position.set(cx, 0.22, cz);
    lecternGroup.add(col, rTop, rBot);
  });

  // (b) 讲坛正面皇家蓝鎏金织锦立体垂布（带柔和垂褶）
  const drapeGeo = tracker.geo(new THREE.PlaneGeometry(0.74, 0.84, 16, 12));
  const dPos = drapeGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const dx = dPos.getX(i);
    const dy = dPos.getY(i);
    const u = dx / 0.74 + 0.5;
    const downT = 0.5 - dy / 0.84;
    const pleat = Math.sin(u * Math.PI * 6) * 0.016 * (0.25 + 0.75 * downT);
    const bow = Math.sin(downT * Math.PI) * 0.022;
    dPos.setZ(i, pleat + bow);
  }
  dPos.needsUpdate = true;
  drapeGeo.computeVertexNormals();
  const lecDrapeMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: podiumDrapeTex || undefined,
    color: podiumDrapeTex ? 0xffffff : 0x1641a6,
    ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    roughness: 0.72,
    metalness: 0.16,
    side: THREE.DoubleSide,
  }));
  const lecDrape = new THREE.Mesh(drapeGeo, lecDrapeMat);
  lecDrape.position.set(0, 0.66, 0.43);
  lecternGroup.add(lecDrape);

  // (c) 紧凑优雅圆润皇家盾徽低浮雕（总宽 <= 0.54m，严密嵌入蓝金垂布中央，彻底消除刺出头顶的锯齿恶魔角！）
  function createRoyalShieldCrestGeo(w = 0.46, h = 0.39, depth = 0.018) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const sh = new THREE.Shape();
    sh.moveTo(0, hh);
    sh.bezierCurveTo(hw * 0.45, hh * 1.02, hw * 0.92, hh * 0.90, hw, hh * 0.64);
    sh.bezierCurveTo(hw * 1.02, hh * 0.08, hw * 0.82, -hh * 0.56, 0, -hh);
    sh.bezierCurveTo(-hw * 0.82, -hh * 0.56, -hw * 1.02, hh * 0.08, -hw, hh * 0.64);
    sh.bezierCurveTo(-hw * 0.92, hh * 0.90, -hw * 0.45, hh * 1.02, 0, hh);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 20,
    });
    return tracker.geo(g);
  }
  const shieldOuterMesh = new THREE.Mesh(createRoyalShieldCrestGeo(0.44, 0.37, 0.016), goldMat);
  shieldOuterMesh.position.set(0, 0.69, 0.442);
  const shieldInnerMesh = new THREE.Mesh(createRoyalShieldCrestGeo(0.35, 0.29, 0.010), royalEnamelMat);
  shieldInnerMesh.position.set(0, 0.69, 0.458);
  lecternGroup.add(shieldOuterMesh, shieldInnerMesh);

  // 圆润柔美下弯桂冠卷草金弧（紧贴盾徽两侧，总宽 0.54m <= 0.60m，零尖角外刺）
  [-1, 1].forEach((side) => {
    const laurelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.06, 0.49, 0.462),
      new THREE.Vector3(side * 0.20, 0.55, 0.464),
      new THREE.Vector3(side * 0.26, 0.67, 0.462),
      new THREE.Vector3(side * 0.22, 0.80, 0.460),
    ]);
    const laurelArc = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(laurelCurve, 14, 0.011, 8, false)),
      goldMat
    );
    lecternGroup.add(laurelArc);
  });

  // 讲坛正面精雕黄铜星环与核心冰蓝星核水晶（《七座山》全息投影激活核心）
  const crystalSocket = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.017, 10, 28)), goldMat);
  crystalSocket.position.set(0, 0.70, 0.472);
  lecternGroup.add(crystalSocket);

  const podiumCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    emissive: 0x0284c7,
    emissiveIntensity: 0.72,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));
  const podiumCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.108, 0)), podiumCrystalMat);
  podiumCrystal.position.set(0, 0.70, 0.49);
  podiumCrystal.scale.set(0.76, 1.30, 0.76);
  lecternGroup.add(podiumCrystal);

  // (d) 倾斜雪瓷雕框演讲台面（y=1.14m 严格契合 1.65m 演讲者肘高）+ 皇家蓝丝绒桌面垫 + 鎏金卷轴
  const lecDeskGroup = new THREE.Group();
  lecDeskGroup.position.set(0, 1.14, 0.04);
  lecDeskGroup.rotation.x = 0.18;
  const lecDeskSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.08, 0.88)), marbleStageMat);
  const lecDeskMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.026, 0.92)), goldMat);
  lecDeskMolding.position.y = -0.028;
  const lecDeskVelvet = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.22, 0.026, 0.72)),
    royalEnamelMat
  );
  lecDeskVelvet.position.y = 0.046;
  const lecGoldLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.042, 0.052)), goldMat);
  lecGoldLip.position.set(0, 0.052, 0.43);
  const scrollMesh = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.62, 0.022, 0.44)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf2dc, roughness: 0.68 }))
  );
  scrollMesh.position.set(-0.08, 0.070, 0.02);
  [-0.32, 0.32].forEach((rx) => {
    const roller = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.50, 10)), goldMat);
    roller.rotation.x = Math.PI * 0.5;
    roller.position.set(-0.08 + rx, 0.074, 0.02);
    lecDeskGroup.add(roller);
  });
  lecDeskGroup.add(lecDeskSlab, lecDeskMolding, lecDeskVelvet, lecGoldLip, scrollMesh);
  lecternGroup.add(lecDeskGroup);

  // (e) 黄铜三叉曲线托架悬浮小型多面冰晶共鸣棱镜（随台面下调至 y=1.20m）
  const prismStand = new THREE.Group();
  prismStand.position.set(0.46, 1.20, -0.08);
  const prismBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.095, 0.035),
    new THREE.Vector2(0.055, 0.07),
    new THREE.Vector2(0.068, 0.11),
    new THREE.Vector2(0.002, 0.12),
  ], 14));
  prismStand.add(new THREE.Mesh(prismBaseGeo, goldMat));
  // 3 支优雅外展再微敛的黄铜曲线托爪（实打实承托环抱共鸣棱镜）
  for (let p = 0; p < 3; p++) {
    const a = (p / 3) * Math.PI * 2 + 0.3;
    const ca = Math.cos(a), sa = Math.sin(a);
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.035, 0.09, sa * 0.035),
      new THREE.Vector3(ca * 0.115, 0.16, sa * 0.115),
      new THREE.Vector3(ca * 0.105, 0.25, sa * 0.105),
      new THREE.Vector3(ca * 0.072, 0.30, sa * 0.072),
    ]);
    prismStand.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(prongCurve, 12, 0.009, 6, false)), goldMat));
  }
  const prismCradleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.008, 8, 20)), goldMat);
  prismCradleRing.rotation.x = Math.PI * 0.5;
  prismCradleRing.position.y = 0.20;
  prismStand.add(prismCradleRing);

  const resonancePrismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const resonancePrism = new THREE.Group();
  resonancePrism.position.y = 0.31;
  const prismCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), resonancePrismMat);
  prismCore.scale.set(0.74, 1.52, 0.74);
  const prismHaloRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.005, 6, 20)), goldMat);
  prismHaloRing.rotation.x = Math.PI * 0.38;
  resonancePrism.add(prismCore, prismHaloRing);
  prismStand.add(resonancePrism);
  lecternGroup.add(prismStand);

  // 1.5 左右对称千座阶梯式皇家剧场仪式观众席（统一皇家深蓝天鹅绒 + 香槟金镶边，首排贵宾金织锦点缀；彻底消灭红蓝棋盘格！）
  const tierCount = 4;
  const seatRowsPerSide = 4;
  const seatsPerRow = 12;
  const balconySeatsPerSide = 12;
  const totalSeats = (seatRowsPerSide * seatsPerRow + balconySeatsPerSide) * 2;

  const riserStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(porcelainMarbleTex ? { map: porcelainMarbleTex } : {}),
    ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.26, 0.26) } : {}),
    color: 0xdde7f6,
    roughness: 0.48,
    metalness: 0.05,
  }));
  const riserTreadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x163374,
    ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    roughness: 0.82,
    metalness: 0.06,
  }));
  const riserStepGeo = tracker.geo(new THREE.BoxGeometry(10.6, 0.42, 1.24));
  const riserTreadGeo = tracker.geo(new THREE.BoxGeometry(10.56, 0.025, 1.20));
  const riserTrimGeo = tracker.geo(new THREE.BoxGeometry(10.66, 0.044, 0.065));
  const riserMouldGeo = tracker.geo(new THREE.BoxGeometry(10.62, 0.075, 0.04));

  // 过道阶梯雕花胡桃木×雪瓷护墙矮栏侧壁与阶梯柱墩（彻底取代裸露灰紫纸板楼梯侧壁！）
  const balPlinthGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 1.26)), {
    shadowColor: 0x526992,
    bottomBand: 0.40,
    bottomStrength: 0.24,
  });
  const balPlinthGoldGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.032, 1.28));
  const balCapWalnutGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.24, 0.088, 1.28)), {
    shadowColor: 0x221208,
    bottomBand: 0.40,
    bottomStrength: 0.24,
  });
  const balCapGoldGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.030, 1.26));
  const balRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const balNewelCapGeoR = tracker.geo(new THREE.BoxGeometry(0.28, 0.065, 0.28));
  const balNewelFinGeoR = tracker.geo(new THREE.OctahedronGeometry(0.062, 0));
  balNewelFinGeoR.scale(0.85, 1.42, 0.85);

  [-10.4, 10.4].forEach((sideX) => {
    const sideSign = Math.sign(sideX);
    const aisleWallX = sideSign * 5.06; // 紧贴阶梯内沿 x=±5.10 且与外侧圣火盆 x=±4.25 保持充裕呼吸距
    const aisleFaceX = aisleWallX - sideSign * 0.088;

    for (let r = 0; r < tierCount; r++) {
      const ry = (r + 1) * 0.42;
      const rz = -4.2 - r * 1.24;
      const deck = new THREE.Mesh(riserStepGeo, riserStoneMat);
      deck.position.set(sideX, ry * 0.5, rz);
      deck.scale.y = r + 1;
      deck.receiveShadow = true;
      group.add(deck);

      const tread = new THREE.Mesh(riserTreadGeo, riserTreadMat);
      tread.position.set(sideX, ry + 0.012, rz);
      tread.receiveShadow = true;

      const trim = new THREE.Mesh(riserTrimGeo, goldMat);
      trim.position.set(sideX, ry + 0.018, rz + 0.62);
      const mould = new THREE.Mesh(riserMouldGeo, royalEnamelMat);
      mould.position.set(sideX, ry - 0.06, rz + 0.625);
      group.add(tread, trim, mould);

      // 阶梯过道侧雕花雪瓷护壁 + 内嵌胡桃木饰板 + 香槟金雕花压线与顶盖扶手
      const wallH = ry + 0.28;
      const wallCoreGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.18, wallH, 1.24)), {
        shadowColor: 0x526992,
        bottomBand: 0.22,
        bottomStrength: 0.24,
        topBand: 0.14,
        topStrength: 0.14,
      });
      const wallCore = new THREE.Mesh(wallCoreGeo, porcelainAoMat);
      wallCore.position.set(aisleWallX, wallH * 0.5, rz);
      wallCore.castShadow = true;
      wallCore.receiveShadow = true;

      const plinth = new THREE.Mesh(balPlinthGeo, marbleStageAoMat);
      plinth.position.set(aisleWallX, 0.07, rz);
      const plinthGold = new THREE.Mesh(balPlinthGoldGeo, goldMat);
      plinthGold.position.set(aisleWallX, 0.15, rz);

      const capGold = new THREE.Mesh(balCapGoldGeo, goldMat);
      capGold.position.set(aisleWallX, wallH + 0.012, rz);
      const capWalnut = new THREE.Mesh(balCapWalnutGeo, walnutAoMat);
      capWalnut.position.set(aisleWallX, wallH + 0.068, rz);
      capWalnut.castShadow = true;
      capWalnut.receiveShadow = true;

      const panelH = Math.max(0.24, wallH - 0.28);
      const panelCenterY = 0.18 + panelH * 0.5;
      const walPanel = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.042, panelH, 0.94)),
        walnutAoMat
      );
      walPanel.position.set(aisleFaceX, panelCenterY, rz);
      const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.032, 0.98)), goldMat);
      frameTop.position.set(aisleFaceX - sideSign * 0.008, panelCenterY + panelH * 0.5, rz);
      const frameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.032, 0.98)), goldMat);
      frameBot.position.set(aisleFaceX - sideSign * 0.008, panelCenterY - panelH * 0.5, rz);
      const rosette = new THREE.Mesh(balRosetteGeo, goldMat);
      rosette.scale.set(0.32, 1.20, 1.0);
      rosette.position.set(aisleFaceX - sideSign * 0.022, panelCenterY, rz);

      // 每阶过渡处雪瓷胡桃木雕花转角墩柱 + 鎏金冠帽与宝石顶饰
      const newelH = wallH + 0.12;
      const newelZ = rz + 0.62;
      const newelPost = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.23, newelH, 0.23)),
        porcelainAoMat
      );
      newelPost.position.set(aisleWallX, newelH * 0.5, newelZ);
      const newelCap = new THREE.Mesh(balNewelCapGeoR, goldMat);
      newelCap.position.set(aisleWallX, newelH + 0.032, newelZ);
      const newelFin = new THREE.Mesh(balNewelFinGeoR, goldMat);
      newelFin.position.set(aisleWallX, newelH + 0.125, newelZ);

      group.add(wallCore, plinth, plinthGold, capGold, capWalnut, walPanel, frameTop, frameBot, rosette, newelPost, newelCap, newelFin);
    }
  });

  // 二层皇家歌剧包厢阳台（严格对齐承重托柱 x = ±6.8, ±12.5, ±18.2, z = -7.50，木栏杆严丝合缝锚入承重石柱墩，0 悬空断口 / 0 Z-fighting！）
  const balCenterXs = [-12.5, 12.5];
  const balWidth = 11.4; // 精准覆盖 [±6.8 .. ±18.2]，端头与外内承重石柱中心完全重合
  const balconyDeckGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(balWidth, 0.46, 2.60)), {
    shadowColor: 0x566c92,
    bottomBand: 0.34,
    bottomStrength: 0.24,
    downwardStrength: 0.22,
  });
  const balconyGoldGeo = tracker.geo(new THREE.BoxGeometry(balWidth + 0.08, 0.09, 2.74));
  const balconyRailTopGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(balWidth, 0.13, 0.22)), {
    shadowColor: 0x24140c,
    bottomBand: 0.38,
    bottomStrength: 0.26,
    downwardStrength: 0.24,
  });
  const balconyRailSideGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.20, 0.13, 2.05)), {
    shadowColor: 0x24140c,
    bottomBand: 0.38,
    bottomStrength: 0.26,
    downwardStrength: 0.24,
  });
  const balusterProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.062, 0.12),
    new THREE.Vector2(0.042, 0.26),
    new THREE.Vector2(0.056, 0.46),
    new THREE.Vector2(0.038, 0.68),
    new THREE.Vector2(0.062, 0.80),
    new THREE.Vector2(0.066, 0.86),
  ];
  const balusterGeo = bakeCavityAO(tracker.geo(new THREE.LatheGeometry(balusterProfile, 10)), {
    shadowColor: 0x5c7298,
    bottomBand: 0.22,
    bottomStrength: 0.24,
    topBand: 0.18,
    topStrength: 0.20,
    downwardStrength: 0.22,
    cavityBands: [
      { y: 0.26, halfSpan: 0.12, strength: 0.18 },
      { y: 0.68, halfSpan: 0.12, strength: 0.18 },
    ],
  });
  const balNewelGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.46, 1.24, 0.46)), {
    shadowColor: 0x586f96,
    bottomBand: 0.20,
    bottomStrength: 0.24,
    topBand: 0.16,
    topStrength: 0.18,
    downwardStrength: 0.20,
  });
  const balNewelCapGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.10, 0.54));
  const balNewelFinGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  balCenterXs.forEach((bx) => {
    // 雪瓷台板前表面位于 z = -7.50，顶部 y = 5.41
    const bDeck = new THREE.Mesh(balconyDeckGeo, porcelainAoMat);
    bDeck.position.set(bx, 5.18, -8.80);
    bDeck.castShadow = true;
    bDeck.receiveShadow = true;
    group.add(bDeck);

    // 顶沿香槟金压条前表面 z = -7.43（干净错层，绝不与蓝腰带共面打架）
    const bGoldBand = new THREE.Mesh(balconyGoldGeo, goldMat);
    bGoldBand.position.set(bx, 5.42, -8.80);
    group.add(bGoldBand);

    // 前缘胡桃木雕花栏杆扶手 + 顶部香槟金细压条（精准锚入左右端头承重石柱墩，零悬空探出！）
    const bRail = new THREE.Mesh(balconyRailTopGeo, walnutAoMat);
    bRail.position.set(bx, 6.32, -7.50);
    const bRailGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(balWidth - 0.16, 0.028, 0.085)), goldMat);
    bRailGold.position.set(bx, 6.385, -7.50);
    group.add(bRail, bRailGold);

    // 左右两端侧返栏杆（从端头承重石柱墩 z=-7.50 严密锚入后壁 z=-9.55）
    [-balWidth * 0.5, balWidth * 0.5].forEach((ox) => {
      const sideRail = new THREE.Mesh(balconyRailSideGeo, walnutAoMat);
      sideRail.position.set(bx + ox, 6.32, -8.52);
      group.add(sideRail);
    });

    // 车制雪瓷花瓶式栏杆小柱（避开 3 座承重石柱墩位置，引入垂直槽影 AO）
    for (let i = 1; i <= 15; i++) {
      if (i === 8) continue; // 正中留给中柱墩
      const px = bx - balWidth * 0.5 + (i / 16) * balWidth;
      const post = new THREE.Mesh(balusterGeo, marbleStageAoMat);
      post.position.set(px, 5.44, -7.50);
      group.add(post);
    }

    // 3 根雪瓷承重托柱（x = bx ± 5.7, bx; z = -7.50），底部承重至地面、顶部贯通包厢成为实体栏杆承重柱墩！
    [-balWidth * 0.5, 0, balWidth * 0.5].forEach((ox) => {
      const cx = bx + ox;
      const sup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 5.02, 12)), marbleStageMat);
      sup.position.set(cx, 2.51, -7.50);
      sup.castShadow = true;
      sup.receiveShadow = true;
      const newel = new THREE.Mesh(balNewelGeo, porcelainAoMat);
      newel.position.set(cx, 6.02, -7.50);
      const nCap = new THREE.Mesh(balNewelCapGeo, goldMat);
      nCap.position.set(cx, 6.66, -7.50);
      const nFin = new THREE.Mesh(balNewelFinGeo, goldMat);
      nFin.scale.set(0.85, 1.35, 0.85);
      nFin.position.set(cx, 6.80, -7.50);
      group.add(sup, newel, nCap, nFin);
    });
  });

  // 构造精雕剧场仪式座椅共享几何体（圆润厚天鹅绒软包靠背 + 香槟金镶边外框 + 雕刻卷涡扶手）
  const seatPadShape = new THREE.Shape();
  const spw = 0.285;
  const spd = 0.255;
  const spr = 0.085;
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
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 3,
  }));
  seatCushionGeo.rotateX(-Math.PI * 0.5);
  bakeCavityAO(seatCushionGeo, {
    shadowColor: 0x162448,
    bottomBand: 0.28,
    bottomStrength: 0.22,
    downwardStrength: 0.20,
  });

  // (b) 拱顶雕花香槟金镶边椅背外框
  const backFrameShape = new THREE.Shape();
  backFrameShape.moveTo(-0.305, 0.0);
  backFrameShape.lineTo(-0.32, 0.54);
  backFrameShape.quadraticCurveTo(-0.32, 0.78, -0.15, 0.86);
  backFrameShape.quadraticCurveTo(0.0, 0.94, 0.15, 0.86);
  backFrameShape.quadraticCurveTo(0.32, 0.78, 0.32, 0.54);
  backFrameShape.lineTo(0.305, 0.0);
  backFrameShape.closePath();
  const seatBackFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(backFrameShape, {
    depth: 0.062,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  }));
  seatBackFrameGeo.translate(0, 0, -0.031);
  bakeCavityAO(seatBackFrameGeo, {
    shadowColor: 0x24140a,
    bottomBand: 0.24,
    bottomStrength: 0.26,
    topBand: 0.12,
    topStrength: 0.12,
    downwardStrength: 0.22,
  });

  // (b2) 椅背外缘纤细香槟金镶边环框
  const trimOuter = new THREE.Shape();
  trimOuter.moveTo(-0.312, 0.02);
  trimOuter.lineTo(-0.326, 0.54);
  trimOuter.quadraticCurveTo(-0.326, 0.79, -0.152, 0.872);
  trimOuter.quadraticCurveTo(0.0, 0.955, 0.152, 0.872);
  trimOuter.quadraticCurveTo(0.326, 0.79, 0.326, 0.54);
  trimOuter.lineTo(0.312, 0.02);
  trimOuter.closePath();
  const trimHole = new THREE.Path();
  trimHole.moveTo(-0.274, 0.06);
  trimHole.lineTo(-0.286, 0.53);
  trimHole.quadraticCurveTo(-0.284, 0.74, -0.13, 0.815);
  trimHole.quadraticCurveTo(0.0, 0.885, 0.13, 0.815);
  trimHole.quadraticCurveTo(0.284, 0.74, 0.286, 0.53);
  trimHole.lineTo(0.274, 0.06);
  trimHole.closePath();
  trimOuter.holes.push(trimHole);
  const seatGoldTrimGeo = tracker.geo(new THREE.ExtrudeGeometry(trimOuter, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  }));
  seatGoldTrimGeo.translate(0, 0, 0.024);

  // (c) 内嵌饱满圆润皇家深蓝天鹅绒软包靠背
  const backPadShape = new THREE.Shape();
  backPadShape.moveTo(-0.258, 0.06);
  backPadShape.lineTo(-0.272, 0.52);
  backPadShape.quadraticCurveTo(-0.268, 0.72, -0.12, 0.79);
  backPadShape.quadraticCurveTo(0.0, 0.855, 0.12, 0.79);
  backPadShape.quadraticCurveTo(0.268, 0.72, 0.272, 0.52);
  backPadShape.lineTo(0.258, 0.06);
  backPadShape.closePath();
  const seatBackPadGeo = tracker.geo(new THREE.ExtrudeGeometry(backPadShape, {
    depth: 0.082,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.022,
    bevelSegments: 3,
  }));
  seatBackPadGeo.translate(0, 0, -0.006);
  bakeCavityAO(seatBackPadGeo, {
    shadowColor: 0x142042,
    bottomBand: 0.22,
    bottomStrength: 0.22,
    topBand: 0.12,
    topStrength: 0.10,
    downwardStrength: 0.18,
  });

  // (d) 剧场弧形卷涡木扶手与优雅弯腿侧板
  const armSideShape = new THREE.Shape();
  armSideShape.moveTo(0.22, 0.0);
  armSideShape.lineTo(0.27, 0.0);
  armSideShape.quadraticCurveTo(0.28, 0.28, 0.30, 0.52);
  armSideShape.quadraticCurveTo(0.30, 0.60, 0.20, 0.605);
  armSideShape.quadraticCurveTo(0.0, 0.575, -0.22, 0.595);
  armSideShape.lineTo(-0.26, 0.55);
  armSideShape.lineTo(-0.25, 0.0);
  armSideShape.lineTo(-0.18, 0.0);
  armSideShape.lineTo(-0.16, 0.45);
  armSideShape.quadraticCurveTo(0.02, 0.48, 0.19, 0.47);
  armSideShape.lineTo(0.22, 0.0);
  armSideShape.closePath();
  const seatArmGeo = tracker.geo(new THREE.ExtrudeGeometry(armSideShape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  seatArmGeo.rotateY(-Math.PI * 0.5);
  seatArmGeo.translate(0.026, 0, 0);
  bakeCavityAO(seatArmGeo, {
    shadowColor: 0x221209,
    bottomBand: 0.26,
    bottomStrength: 0.28,
    downwardStrength: 0.24,
  });

  // (e) 座下雕花胡桃木横框 + 椅背顶心香槟金星冠浮雕
  const seatApronGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.60, 0.11, 0.48)), {
    shadowColor: 0x221209,
    bottomBand: 0.34,
    bottomStrength: 0.26,
    downwardStrength: 0.24,
  });
  const seatCrownGeo = tracker.geo(new THREE.OctahedronGeometry(0.062, 0));
  seatCrownGeo.scale(1.25, 1.38, 0.44);

  const velvetInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(tapestryRough ? { roughnessMap: tapestryRough } : {}),
    roughness: 0.80,
    metalness: 0.07,
    vertexColors: hasCavityAO,
  }));
  const seatWalnutInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x62402b,
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...(darkWoodNorm ? { normalMap: darkWoodNorm, normalScale: new THREE.Vector2(0.50, 0.50) } : {}),
    ...(darkWoodRough ? { roughnessMap: darkWoodRough } : {}),
    roughness: 0.52,
    metalness: 0.10,
    vertexColors: hasCavityAO,
  }));
  const seatBrassInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be68,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x5c4215),
    emissiveIntensity: 0.16,
    roughness: 0.30,
    metalness: 0.84,
    envMapIntensity: 1.35,
  }));

  const cushionInst = new THREE.InstancedMesh(seatCushionGeo, velvetInstMat, totalSeats);
  const backPadInst = new THREE.InstancedMesh(seatBackPadGeo, velvetInstMat, totalSeats);
  const backFrameInst = new THREE.InstancedMesh(seatBackFrameGeo, seatWalnutInstMat, totalSeats);
  const goldTrimInst = new THREE.InstancedMesh(seatGoldTrimGeo, seatBrassInstMat, totalSeats);
  const apronInst = new THREE.InstancedMesh(seatApronGeo, seatWalnutInstMat, totalSeats);
  const armInst = new THREE.InstancedMesh(seatArmGeo, seatWalnutInstMat, totalSeats * 2);
  const crownInst = new THREE.InstancedMesh(seatCrownGeo, seatBrassInstMat, totalSeats);

  const seatRoot = new THREE.Object3D();
  const partLocal = new THREE.Object3D();
  const seatWorldMat = new THREE.Matrix4();
  // 统一典雅皇家深蓝天鹅绒体系（彻底消灭红蓝斑马格！首排贵宾略带鎏金亮蓝层次）
  const vipRoyalCol = new THREE.Color(0x1e4dc2);
  const mainRoyalCol = new THREE.Color(0x16398e);
  const rearRoyalCol = new THREE.Color(0x13317a);
  const balconyRoyalCol = new THREE.Color(0x153584);
  const vipGoldTint = new THREE.Color(0xf8e196);
  const stdGoldTint = new THREE.Color(0xdfc06e);
  let sIdx = 0;
  let armIdx = 0;

  function placeTheaterSeat(xPos, yBase, zPos, yaw, velvetCol, isVip = false) {
    seatRoot.position.set(xPos, yBase, zPos);
    seatRoot.rotation.set(0, yaw, 0);
    seatRoot.scale.set(1, 1, 1);
    seatRoot.updateMatrix();

    // 1. 圆润天鹅绒座垫
    partLocal.position.set(0, 0.31, 0.04);
    partLocal.rotation.set(0.03, 0, 0);
    partLocal.scale.set(1, 1, 1);
    partLocal.updateMatrix();
    seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
    cushionInst.setMatrixAt(sIdx, seatWorldMat);
    cushionInst.setColorAt(sIdx, velvetCol);

    // 2. 雕花拱顶椅背外框
    partLocal.position.set(0, 0.34, -0.22);
    partLocal.rotation.set(-0.11, 0, 0);
    partLocal.updateMatrix();
    seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
    backFrameInst.setMatrixAt(sIdx, seatWorldMat);

    // 2b. 香槟金镶边外框
    goldTrimInst.setMatrixAt(sIdx, seatWorldMat);
    goldTrimInst.setColorAt(sIdx, isVip ? vipGoldTint : stdGoldTint);

    // 3. 饱满圆润皇家蓝天鹅绒软包靠背
    partLocal.position.set(0, 0.34, -0.205);
    partLocal.rotation.set(-0.11, 0, 0);
    partLocal.updateMatrix();
    seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
    backPadInst.setMatrixAt(sIdx, seatWorldMat);
    backPadInst.setColorAt(sIdx, velvetCol);

    // 4. 椅背顶心香槟金星冠徽饰（首排贵宾席略大）
    partLocal.position.set(0, 1.25, -0.32);
    partLocal.rotation.set(-0.11, 0, 0);
    partLocal.scale.setScalar(isVip ? 1.28 : 1.0);
    partLocal.updateMatrix();
    seatWorldMat.multiplyMatrices(seatRoot.matrix, partLocal.matrix);
    crownInst.setMatrixAt(sIdx, seatWorldMat);

    // 5. 座下木横撑
    partLocal.position.set(0, 0.23, 0.01);
    partLocal.rotation.set(0, 0, 0);
    partLocal.scale.set(1, 1, 1);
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

  // 填充下层左右 4 排阶梯观礼席（全堂皇家深蓝天鹅绒，首排贵宾席点缀金织锦镶边）
  [-1, 1].forEach((sideSign) => {
    for (let r = 0; r < seatRowsPerSide; r++) {
      const yBase = (r + 1) * 0.42;
      const zPos = -4.2 - r * 1.24;
      const isVip = r === 0;
      const rowCol = isVip ? vipRoyalCol : (r <= 2 ? mainRoyalCol : rearRoyalCol);
      for (let c = 0; c < seatsPerRow; c++) {
        const xPos = sideSign * (5.68 + c * 0.85);
        const yaw = -sideSign * 0.16;
        placeTheaterSeat(xPos, yBase, zPos, yaw, rowCol, isVip);
      }
    }

    // 填充二层歌剧包厢尊贵席位（前移至 z=-8.15，距后壁主柱与垂旗留足 >=0.40m 净空，绝不穿柱打旗！）
    for (let c = 0; c < balconySeatsPerSide; c++) {
      const xPos = sideSign * (7.6 + c * 0.88);
      const yBase = 5.42;
      const zPos = -8.15;
      placeTheaterSeat(xPos, yBase, zPos, -sideSign * 0.08, balconyRoyalCol, true);
    }
  });

  cushionInst.count = sIdx;
  backPadInst.count = sIdx;
  backFrameInst.count = sIdx;
  goldTrimInst.count = sIdx;
  apronInst.count = sIdx;
  crownInst.count = sIdx;
  armInst.count = armIdx;
  cushionInst.instanceMatrix.needsUpdate = true;
  backPadInst.instanceMatrix.needsUpdate = true;
  backFrameInst.instanceMatrix.needsUpdate = true;
  goldTrimInst.instanceMatrix.needsUpdate = true;
  apronInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  if (cushionInst.instanceColor) cushionInst.instanceColor.needsUpdate = true;
  if (backPadInst.instanceColor) backPadInst.instanceColor.needsUpdate = true;
  if (goldTrimInst.instanceColor) goldTrimInst.instanceColor.needsUpdate = true;
  group.add(apronInst, armInst, backFrameInst, goldTrimInst, cushionInst, backPadInst, crownInst);

  // 每排中央过道端头：精雕斜切胡桃木凹槽端板（配垂直槽影 AO）+ 大教堂发光冰蓝水晶端顶（已移除排号铭牌及金属框）
  const endPanelShape = new THREE.Shape();
  endPanelShape.moveTo(-0.31, 0.0);
  endPanelShape.lineTo(0.31, 0.0);
  endPanelShape.lineTo(0.32, 0.14);
  endPanelShape.lineTo(0.28, 0.18);
  endPanelShape.lineTo(0.29, 0.72);
  endPanelShape.quadraticCurveTo(0.29, 0.82, 0.18, 0.82);
  endPanelShape.lineTo(-0.22, 0.80);
  endPanelShape.quadraticCurveTo(-0.30, 0.79, -0.30, 0.70);
  endPanelShape.lineTo(-0.28, 0.18);
  endPanelShape.lineTo(-0.32, 0.14);
  endPanelShape.closePath();
  const endPanelGeo = tracker.geo(new THREE.ExtrudeGeometry(endPanelShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  endPanelGeo.rotateY(-Math.PI * 0.5);
  endPanelGeo.translate(0.05, 0, 0);
  bakeCavityAO(endPanelGeo, {
    shadowColor: 0x201108,
    bottomBand: 0.24,
    bottomStrength: 0.28,
    topBand: 0.12,
    topStrength: 0.12,
    downwardStrength: 0.24,
  });
  const endScrollGeo = bakeCavityAO(tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 12)), {
    shadowColor: 0x201108,
    bottomBand: 0.30,
    bottomStrength: 0.22,
    downwardStrength: 0.22,
  });
  const endCrownCollarGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.052, 0.045),
    new THREE.Vector2(0.072, 0.088),
    new THREE.Vector2(0.055, 0.102),
    new THREE.Vector2(0.002, 0.095),
  ], 12));
  const endCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  endCrystalGeo.scale(0.68, 1.68, 0.68);
  const pewCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbceeff,
    emissive: new THREE.Color(0x2898ff),
    emissiveIntensity: 0.78,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));

  [-1, 1].forEach((sideSign) => {
    for (let r = 0; r < seatRowsPerSide; r++) {
      const yBase = (r + 1) * 0.42;
      const zPos = -4.2 - r * 1.24;
      const endG = new THREE.Group();
      endG.position.set(sideSign * 5.20, yBase, zPos);
      endG.rotation.y = -sideSign * 0.16;

      const panel = new THREE.Mesh(endPanelGeo, walnutAoMat);
      const scrollTop = new THREE.Mesh(endScrollGeo, walnutAoMat);
      scrollTop.rotation.z = Math.PI * 0.5;
      scrollTop.position.set(0, 0.78, 0.26);
      const collar = new THREE.Mesh(endCrownCollarGeo, goldMat);
      collar.position.set(0, 0.80, -0.18);
      const crystalFin = new THREE.Mesh(endCrystalGeo, pewCrystalMat);
      crystalFin.position.set(0, 0.97, -0.18);

      endG.add(panel, scrollTop, collar, crystalFin);
      group.add(endG);
    }
  });

  // 1.6 6 扇高耸宝石彩绘玻璃高窗 + 中央超巨型玫瑰彩窗 + 4 处圆花窗眼（宝石蓝 #2D63E0 × 冰青 #4FD4FA × 紫晶 #8A5CE8 × 薰衣草 #C98AF8 × 精选金 #F7D78C + 暗钢靛 #1E2538 铅条 + 超柔斜射光柱）
  const leadCameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: 0.42,
    metalness: 0.58,
    envMapIntensity: 1.05,
  }));

  // 柔和羽化光柱底端与双翼边缘，混入极淡紫青/香槟金大气渐变，杜绝近距离室内机位下的硬筒边界
  function softenAudShaftFade(shaft) {
    const mat = shaft && shaft.mesh && shaft.mesh.material;
    if (!mat || typeof mat.fragmentShader !== 'string') return shaft;
    let fs = mat.fragmentShader;
    const origBot = 'float botRaw = smoothstep(0.0, 0.38, vUv.y);';
    const nextBot = 'float botRaw = smoothstep(0.0, 0.56, vUv.y);';
    if (fs.includes(origBot)) {
      fs = fs.replace(origBot, nextBot).replace(
        'float botFade = botRaw * botRaw * (1.32 - 0.32 * botRaw);',
        'float botFade = pow(botRaw, 1.65);'
      );
    }
    const origEdgeGauss = 'float edgeGauss = exp(-pow(1.0 - ndotv, 2.0) * 5.0) * smoothstep(0.0, 0.20, ndotv);';
    if (fs.includes(origEdgeGauss)) {
      fs = fs.replace(
        origEdgeGauss,
        'float edgeGauss = exp(-pow(1.0 - ndotv, 2.0) * 5.2) * smoothstep(0.0, 0.32, ndotv);'
      );
    } else if (fs.includes('smoothstep(0.0, 0.20, ndotv)')) {
      fs = fs.replace('smoothstep(0.0, 0.20, ndotv)', 'smoothstep(0.0, 0.32, ndotv)');
    }
    const origBeamCol = 'vec3 beamCol = mix(uColor, coreWhite, rayHighlight);';
    if (fs.includes(origBeamCol)) {
      fs = fs.replace(
        origBeamCol,
        'vec3 gradCyanViolet = mix(vec3(0.62, 0.88, 1.0), vec3(0.77, 0.67, 0.99), smoothstep(0.16, 0.84, vUv.y));\n' +
        '          vec3 gradGold = vec3(1.0, 0.91, 0.72);\n' +
        '          vec3 softGrad = mix(gradCyanViolet, gradGold, clamp(smoothstep(0.54, 0.94, vUv.y) * 0.56 + pow(s1, 2.0) * 0.22, 0.0, 0.68));\n' +
        '          vec3 beamCol = mix(mix(uColor, softGrad, 0.26), coreWhite, rayHighlight);'
      );
    }
    if (fs !== mat.fragmentShader) {
      mat.fragmentShader = fs;
      mat.needsUpdate = true;
    }
    return shaft;
  }

  const gothicWindows = [];
  const winSpecs = [
    { x: -16.8, y: 7.38, z: -10.35, theme: 'cathedral_violet', w: 2.10, h: 3.44, az: 0.22, shaftCol: 0x8cc8fa, emTint: 0xb4cbf5 },
    { x: -11.6, y: 7.42, z: -10.35, theme: 'cathedral_violet', w: 2.20, h: 3.54, az: 0.22, shaftCol: 0xb6a4f4, emTint: 0xb0d4f4 },
    { x: -6.9,  y: 7.42, z: -10.35, theme: 'cathedral_violet', w: 2.20, h: 3.54, az: 0.22, shaftCol: 0xc4aaf8, emTint: 0xc4bef6 },
    { x:  6.9,  y: 7.42, z: -10.35, theme: 'cathedral_violet', w: 2.20, h: 3.54, az: 0.22, shaftCol: 0xc4aaf8, emTint: 0xc4bef6 },
    { x:  11.6, y: 7.42, z: -10.35, theme: 'cathedral_violet', w: 2.20, h: 3.54, az: 0.22, shaftCol: 0xb6a4f4, emTint: 0xb0d4f4 },
    { x:  16.8, y: 7.38, z: -10.35, theme: 'cathedral_violet', w: 2.10, h: 3.44, az: 0.22, shaftCol: 0x8cc8fa, emTint: 0xb4cbf5 },
  ];
  const cathedralLancetTex = (typeof worldTex?.artTexture === 'function'
    ? worldTex.artTexture('stained_lancet_cathedral_violet')
    : null)
    || (typeof worldTex?.stainedGlass === 'function' ? worldTex.stainedGlass('cathedral_violet') : null);
  winSpecs.forEach((ws) => {
    // 雾薰衣草/冰青/淡金 35° 斜射超柔丁达尔光柱（空气存在感微提 +18%，opacity 0.118–0.178，羽化无硬筒边）
    const gw = H.createGothicWindow(tracker, {
      width: ws.w,
      height: ws.h,
      theme: ws.theme,
      shaft: false,
      shaftAngleX: -0.56,
      shaftAngleZ: ws.az,
      frameColor: 0xdfe7f3,
    });
    const softShaft = softenAudShaftFade(H.createVolumetricShaft(tracker, {
      topR: ws.w * 0.52,
      botR: ws.w * 0.96,
      height: 9.8,
      color: ws.shaftCol,
      opacity: 0.148,
      readabilityBoost: 0.64,
      streakIntensity: 0.72,
      tintWeight: 0.65,
    }));
    softShaft.mesh.position.set(1.05, -2.60, 2.75);
    softShaft.mesh.rotation.set(-0.56, 0, ws.az);
    gw.group.add(softShaft.mesh);
    gw.softShaft = softShaft;
    gw.baseShaftOp = 0.148;

    // 嵌装清晰暗钢靛 #1E2538 铅条窗格（竖铅条 + 4 道铁横挡 + 菱格斜铅条，严密贴于彩玻前侧）
    const halfH = ws.h * 0.5;
    const rise = Math.max(ws.w * 0.62, Math.min(ws.w * 0.78, ws.h * 0.34));
    const springY = halfH - rise * 0.46;
    const apexY = springY + rise;
    const leadZ = -0.022;
    [-ws.w * 0.24, 0, ws.w * 0.24].forEach((lx, idx) => {
      const topY = idx === 1 ? apexY - 0.12 : springY + rise * 0.44;
      const barH = Math.max(0.6, topY - (-halfH + 0.04));
      const vBar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(idx === 1 ? 0.030 : 0.018, barH, 0.014)),
        leadCameMat
      );
      vBar.position.set(lx, (-halfH + 0.04 + topY) * 0.5, leadZ);
      gw.group.add(vBar);
    });
    const saddleYs = [
      -halfH + ws.h * 0.20,
      -halfH + ws.h * 0.44,
      -halfH + ws.h * 0.68,
      springY + rise * 0.24,
    ];
    saddleYs.forEach((sy, sIdx) => {
      const span = ws.w * (sIdx === 3 ? 0.72 : 0.96);
      const hBar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(span, 0.020, 0.016)),
        leadCameMat
      );
      hBar.position.set(0, sy, leadZ + 0.002);
      gw.group.add(hBar);
    });
    const diagLen = ws.w * 0.78;
    const diagGeo = tracker.geo(new THREE.BoxGeometry(diagLen, 0.013, 0.011));
    [-halfH + ws.h * 0.32, -halfH + ws.h * 0.56].forEach((dy) => {
      [-0.72, 0.72].forEach((rot) => {
        const dBar = new THREE.Mesh(diagGeo, leadCameMat);
        dBar.position.set(0, dy, leadZ - 0.001);
        dBar.rotation.z = rot;
        gw.group.add(dBar);
      });
    });

    if (gw.glassMat) {
      if (cathedralLancetTex) {
        const ud = cathedralLancetTex.userData || {};
        gw.glassMat.map = cathedralLancetTex;
        gw.glassMat.emissiveMap = ud.emissiveMap || cathedralLancetTex;
        if (ud.normalMap) {
          gw.glassMat.normalMap = ud.normalMap;
          gw.glassMat.normalScale = new THREE.Vector2(0.58, 0.58);
        }
        if (ud.roughnessMap) {
          gw.glassMat.roughnessMap = ud.roughnessMap;
        }
      }
      if (gw.glassMat.color) gw.glassMat.color.setHex(0xbacbf0);
      gw.glassMat.emissive = new THREE.Color(ws.emTint);
      gw.glassMat.emissiveIntensity = 0.80;
      gw.glassMat.roughness = 0.22;
      gw.glassMat.needsUpdate = true;
    }
    gw.group.position.set(ws.x, ws.y, ws.z);
    group.add(gw.group);
    gothicWindows.push(gw);
  });

  // 正中超巨型圆形宝石蓝紫大教堂玫瑰彩窗（深嵌拱肩石壁 z=-10.26 + 暗钢靛 #1E2538 放射铅条，零白曝！）
  const roseWindow = H.createRoseWindow(tracker, { radius: 2.65, theme: 'cathedral_violet' });
  const cathedralRoseTex = (typeof worldTex?.artTexture === 'function'
    ? worldTex.artTexture('stained_rose_cathedral_violet')
    : null)
    || (typeof worldTex?.roseWindow === 'function' ? worldTex.roseWindow('cathedral_violet') : null);
  const roseDiscMesh = roseWindow.group?.children?.[0] || null;
  if (roseDiscMesh) roseDiscMesh.name = 'auditorium_rose_disc';
  const roseDiscMat = roseWindow.glassMat || roseDiscMesh?.material;
  if (roseDiscMat && 'emissiveMap' in roseDiscMat) {
    if (cathedralRoseTex) {
      const rUd = cathedralRoseTex.userData || {};
      roseDiscMat.map = cathedralRoseTex;
      roseDiscMat.emissiveMap = rUd.emissiveMap || cathedralRoseTex;
      if (rUd.normalMap) {
        roseDiscMat.normalMap = rUd.normalMap;
        roseDiscMat.normalScale = new THREE.Vector2(0.60, 0.60);
      }
      if (rUd.roughnessMap) {
        roseDiscMat.roughnessMap = rUd.roughnessMap;
      }
    }
    if (roseDiscMat.color) roseDiscMat.color.setHex(0xbccbf0);
    roseDiscMat.emissive = new THREE.Color(0xc2ccf2);
    roseDiscMat.emissiveIntensity = 0.80;
    roseDiscMat.roughness = 0.22;
    roseDiscMat.needsUpdate = true;
  }

  // 玫瑰彩窗专属暗钢靛 #1E2538 放射铅条网（24 根主/副放射铅骨 + 4 道同心铅圈，锐利分割每片宝石琉璃）
  {
    const roseLeadZ = -0.016;
    const roseR = 2.65;
    [roseR * 0.955, roseR * 0.74, roseR * 0.46, roseR * 0.215].forEach((rr, idx) => {
      const lRing = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(rr, idx === 0 ? 0.028 : 0.017, 8, 64)),
        leadCameMat
      );
      lRing.position.z = roseLeadZ;
      roseWindow.group.add(lRing);
    });
    const spokeGeoPri = tracker.geo(new THREE.BoxGeometry(0.024, roseR * 0.74, 0.016));
    const spokeGeoSec = tracker.geo(new THREE.BoxGeometry(0.015, roseR * 0.49, 0.014));
    for (let i = 0; i < 12; i++) {
      const aPri = (i / 12) * Math.PI * 2;
      const rMidPri = roseR * 0.585;
      const spPri = new THREE.Mesh(spokeGeoPri, leadCameMat);
      spPri.position.set(Math.cos(aPri) * rMidPri, Math.sin(aPri) * rMidPri, roseLeadZ);
      spPri.rotation.z = aPri - Math.PI * 0.5;
      roseWindow.group.add(spPri);

      const aSec = ((i + 0.5) / 12) * Math.PI * 2;
      const rMidSec = roseR * 0.705;
      const spSec = new THREE.Mesh(spokeGeoSec, leadCameMat);
      spSec.position.set(Math.cos(aSec) * rMidSec, Math.sin(aSec) * rMidSec, roseLeadZ);
      spSec.rotation.z = aSec - Math.PI * 0.5;
      roseWindow.group.add(spSec);
    }
  }

  roseWindow.group.position.set(0, 10.45, -10.26);
  if (roseWindow.shaft && roseWindow.shaft.material && roseWindow.shaft.material.uniforms) {
    softenAudShaftFade(roseWindow.shaft);
    roseWindow.shaft.material.uniforms.uColor.value.setHex(0xb0bcff);
    roseWindow.shaft.material.uniforms.uReadability.value = 0.64;
    roseWindow.shaft.material.uniforms.uOpacity.value = 0.148;
    roseWindow.shaft.mesh.position.set(1.35, -4.65, 3.85);
    roseWindow.shaft.mesh.rotation.set(-0.58, 0, 0.20);
    roseWindow.shaft.mesh.scale.set(1.14, 0.89, 1.14);
  }
  group.add(roseWindow.group);

  // 4 处圆花窗眼共用清透宝石彩绘玻璃材质（与主玫瑰窗同源，0.72–0.92 零白曝）
  const oculusRoseUd = (cathedralRoseTex && cathedralRoseTex.userData) || {};
  const oculusGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbccbf0,
    ...(cathedralRoseTex ? { map: cathedralRoseTex, emissiveMap: oculusRoseUd.emissiveMap || cathedralRoseTex } : {}),
    ...(oculusRoseUd.normalMap ? { normalMap: oculusRoseUd.normalMap, normalScale: new THREE.Vector2(0.50, 0.50) } : {}),
    ...(oculusRoseUd.roughnessMap ? { roughnessMap: oculusRoseUd.roughnessMap } : {}),
    emissive: new THREE.Color(0xc2ccf2),
    emissiveIntensity: 0.80,
    roughness: 0.22,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const oculusBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162458,
    emissive: new THREE.Color(0x2d63e0),
    emissiveIntensity: 0.22,
    roughness: 0.84,
    metalness: 0.04,
    side: THREE.FrontSide,
  }));

  // 1.6B 中央玫瑰彩窗实体哥特建筑承托体系：严密收口雪瓷拱肩石壁 + 实填 4 处蓝紫彩玻圆花窗眼 + 连续平滑石雕外环（彻底移除突兀水平石眉毛与锯齿石块！）
  {
    const roseCradleGroup = new THREE.Group();
    roseCradleGroup.name = 'auditorium_rose_structural_cradle';
    const roseCy = 10.45;
    const roseOuterR = 2.96;
    const ledgeTopY = 6.94;
    const spandrelZ = -10.02;

    // (a) 衔接主挂毯顶檐与左右 ±4.8 主柱的雪瓷三层额枋石台座
    const ledgeStone = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(9.96, 0.36, 0.48)),
      porcelainMat
    );
    ledgeStone.position.set(0, 6.76, -10.02);
    const ledgeBlue = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(9.72, 0.13, 0.51)),
      royalEnamelMat
    );
    ledgeBlue.position.set(0, 6.76, -10.00);
    const ledgeGoldTop = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(10.02, 0.055, 0.54)),
      goldMat
    );
    ledgeGoldTop.position.set(0, 6.95, -9.99);
    const ledgeGoldBot = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(9.84, 0.042, 0.52)),
      goldMat
    );
    ledgeGoldBot.position.set(0, 6.59, -9.99);
    roseCradleGroup.add(ledgeStone, ledgeBlue, ledgeGoldTop, ledgeGoldBot);

    // (b) 实体雪瓷哥特拱肩石壁（外轮廓严密扣入 apseTriumphalArch 尖拱顶 y=14.04，内孔 r=2.66 完整遮蔽锯齿石牙，零黑缝！）
    const spShape = new THREE.Shape();
    spShape.moveTo(-4.88, 6.90);
    spShape.lineTo(-4.88, 9.72);
    spShape.quadraticCurveTo(-4.88, 12.38, 0, 14.04);
    spShape.quadraticCurveTo(4.88, 12.38, 4.88, 9.72);
    spShape.lineTo(4.88, 6.90);
    spShape.closePath();

    const roseHole = new THREE.Path();
    roseHole.absarc(0, roseCy, 2.66, 0, Math.PI * 2, true);
    spShape.holes.push(roseHole);

    const oculusSpecs = [
      { x: -3.78, y: 8.05, r: 0.58 },
      { x:  3.78, y: 8.05, r: 0.58 },
      { x: -3.65, y: 11.20, r: 0.36 },
      { x:  3.65, y: 11.20, r: 0.36 },
    ];
    oculusSpecs.forEach((oc) => {
      const ocHole = new THREE.Path();
      ocHole.absarc(oc.x, oc.y, oc.r, 0, Math.PI * 2, true);
      spShape.holes.push(ocHole);
    });

    const spGeo = tracker.geo(new THREE.ExtrudeGeometry(spShape, {
      depth: 0.32,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.026,
      bevelSegments: 2,
      curveSegments: 48,
    }));
    spGeo.translate(0, 0, -0.16);
    bakeCavityAO(spGeo, {
      shadowColor: 0x566c92,
      minY: 6.90,
      maxY: 14.04,
      bottomBand: 0.16,
      bottomStrength: 0.22,
      topBand: 0.10,
      topStrength: 0.12,
      downwardStrength: 0.20,
    });
    const spMesh = new THREE.Mesh(spGeo, porcelainAoMat);
    spMesh.position.z = spandrelZ;
    spMesh.receiveShadow = true;
    roseCradleGroup.add(spMesh);

    // 连续平滑雪瓷玫瑰彩窗雕花外环 + 香槟金内嵌细圈（严密融进拱肩石壁，彻底消除露齿外框！）
    const roseSmoothRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(2.74, 0.125, 14, 64)),
      marbleStageMat
    );
    roseSmoothRim.scale.set(1.0, 1.0, 0.82);
    roseSmoothRim.position.set(0, roseCy, -9.84);
    const roseOuterMold = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(2.96, 0.068, 12, 64)),
      porcelainMat
    );
    roseOuterMold.scale.set(1.0, 1.0, 0.78);
    roseOuterMold.position.set(0, roseCy, -9.83);
    const roseGoldInnerRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(2.65, 0.028, 10, 64)),
      goldMat
    );
    roseGoldInnerRing.position.set(0, roseCy, -9.80);
    roseCradleGroup.add(roseSmoothRim, roseOuterMold, roseGoldInnerRing);

    // 4 处拱肩圆花窗眼：实填精裁蓝紫彩绘玻璃圆盘 + 深靛蓝背衬 + 雪瓷立体石框 + 哥特四叶金饰（零空洞黑眼！）
    oculusSpecs.forEach((oc) => {
      const ocGlassGeo = tracker.geo(new THREE.CircleGeometry(oc.r * 0.99, 36));
      const gPos = ocGlassGeo.attributes.position;
      const gUv = ocGlassGeo.attributes.uv;
      const invD = 1 / (oc.r * 1.98);
      for (let vi = 0; vi < gPos.count; vi++) {
        // 精准裁剪玫瑰花窗中央 68% 精美蓝紫花瓣星芯映射至每个圆花窗眼
        const u = 0.5 + (gPos.getX(vi) * invD) * 0.68;
        const v = 0.5 + (gPos.getY(vi) * invD) * 0.68;
        gUv.setXY(vi, u, v);
      }
      gUv.needsUpdate = true;
      const ocGlass = new THREE.Mesh(ocGlassGeo, oculusGlassMat);
      ocGlass.position.set(oc.x, oc.y, spandrelZ + 0.04);
      const ocBack = new THREE.Mesh(
        tracker.geo(new THREE.CircleGeometry(oc.r * 1.01, 28)),
        oculusBackMat
      );
      ocBack.position.set(oc.x, oc.y, spandrelZ - 0.14);

      const stoneRim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(oc.r + 0.03, 0.055, 10, 32)),
        marbleStageMat
      );
      stoneRim.position.set(oc.x, oc.y, spandrelZ + 0.16);
      const goldRim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(oc.r - 0.02, 0.022, 8, 28)),
        goldMat
      );
      goldRim.position.set(oc.x, oc.y, spandrelZ + 0.18);
      roseCradleGroup.add(ocBack, ocGlass, stoneRim, goldRim);

      const lobeR = oc.r * 0.34;
      const lobeDist = oc.r * 0.44;
      const lobeGeo = tracker.geo(new THREE.TorusGeometry(lobeR, 0.016, 6, 16));
      for (let k = 0; k < 4; k++) {
        const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
        const lobe = new THREE.Mesh(lobeGeo, goldMat);
        lobe.position.set(oc.x + Math.cos(ka) * lobeDist, oc.y + Math.sin(ka) * lobeDist, spandrelZ + 0.15);
        roseCradleGroup.add(lobe);
      }

      // 圆花窗眼暗钢靛 #1E2538 放射铅条与同心铅圈
      const ocLeadRingOut = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(oc.r * 0.94, 0.015, 6, 28)),
        leadCameMat
      );
      ocLeadRingOut.position.set(oc.x, oc.y, spandrelZ + 0.056);
      const ocLeadRingIn = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(oc.r * 0.46, 0.012, 6, 24)),
        leadCameMat
      );
      ocLeadRingIn.position.set(oc.x, oc.y, spandrelZ + 0.056);
      roseCradleGroup.add(ocLeadRingOut, ocLeadRingIn);
      const ocSpokeGeo = tracker.geo(new THREE.BoxGeometry(0.014, oc.r * 1.88, 0.012));
      for (let s = 0; s < 4; s++) {
        const sp = new THREE.Mesh(ocSpokeGeo, leadCameMat);
        sp.position.set(oc.x, oc.y, spandrelZ + 0.056);
        sp.rotation.z = (s / 4) * Math.PI;
        roseCradleGroup.add(sp);
      }
    });

    // (c) 底部双对精雕雪瓷短石柱托座（x = ±1.45 主短柱 + x = ±2.42 翼短柱）+ 6 点钟中央承托键石鞍座 + 三联鎏金盲拱
    const cradleColSpecs = [
      { x: -1.45, r: 0.145 },
      { x:  1.45, r: 0.145 },
      { x: -2.42, r: 0.125 },
      { x:  2.42, r: 0.125 },
    ];
    cradleColSpecs.forEach((cs) => {
      const hitY = roseCy - Math.sqrt(Math.max(0.04, roseOuterR * roseOuterR - cs.x * cs.x));
      const colH = Math.max(0.45, hitY - ledgeTopY + 0.08);
      const colZ = -9.90;

      const plinth = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(cs.r * 1.26, cs.r * 1.48, 0.16, 8)),
        marbleStageMat
      );
      plinth.position.set(cs.x, ledgeTopY + 0.08, colZ);
      const shaft = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(cs.r * 0.94, cs.r, colH - 0.24, 14)),
        marbleStageMat
      );
      shaft.position.set(cs.x, ledgeTopY + 0.14 + (colH - 0.24) * 0.5, colZ);
      const cap = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(cs.r * 1.52, cs.r * 0.96, 0.20, 12)),
        porcelainMat
      );
      cap.position.set(cs.x, ledgeTopY + colH - 0.10, colZ);
      const capGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(cs.r * 1.18, 0.022, 8, 18)),
        goldMat
      );
      capGold.rotation.x = Math.PI * 0.5;
      capGold.position.set(cs.x, ledgeTopY + colH - 0.18, colZ);
      const baseGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(cs.r * 1.24, 0.020, 8, 18)),
        goldMat
      );
      baseGold.rotation.x = Math.PI * 0.5;
      baseGold.position.set(cs.x, ledgeTopY + 0.16, colZ);
      roseCradleGroup.add(plinth, shaft, cap, capGold, baseGold);
    });

    // 6 点钟中央雪瓷鎏金托座鞍石（牢牢承托玫瑰石圈最底端）
    const centerSaddle = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.68, 0.62, 0.42)),
      marbleStageMat
    );
    centerSaddle.position.set(0, 7.24, -9.96);
    const centerSaddleGem = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.14, 0)),
      goldMat
    );
    centerSaddleGem.scale.set(1.1, 1.35, 0.45);
    centerSaddleGem.position.set(0, 7.26, -9.74);
    roseCradleGroup.add(centerSaddle, centerSaddleGem);

    // 底部双对短柱间精巧哥特鎏金托拱线
    [[-2.42, -1.45, 7.72], [-1.45, 0.0, 7.36], [0.0, 1.45, 7.36], [1.45, 2.42, 7.72]].forEach(([x0, x1, topY]) => {
      const mx = (x0 + x1) * 0.5;
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0, ledgeTopY + 0.16, -9.88),
        new THREE.Vector3(x0 + (mx - x0) * 0.35, topY - 0.06, -9.88),
        new THREE.Vector3(mx, topY, -9.88),
        new THREE.Vector3(x1 - (x1 - mx) * 0.35, topY - 0.06, -9.88),
        new THREE.Vector3(x1, ledgeTopY + 0.16, -9.88),
      ]);
      const miniArch = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(archCurve, 14, 0.028, 8, false)),
        goldMat
      );
      roseCradleGroup.add(miniArch);
    });

    // 12 点钟拱顶贴壁雕花鎏金键石徽（严密嵌于玫瑰圆框与尖拱顶之间，零突出方块！）
    const topKeyGold = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.14, 0)),
      goldMat
    );
    topKeyGold.scale.set(0.95, 1.32, 0.38);
    topKeyGold.position.set(0, 13.56, -9.82);
    roseCradleGroup.add(topKeyGold);

    group.add(roseCradleGroup);
  }

  // 1.7 精确 3 处无重叠出口 + 礼堂东西两侧精雕哥特拱门楼建筑（彻底消除西墙双门柱础重叠及顶拱穿彩窗！）
  const portalOverrides = {
    academy_gate: { x: -18.5, z: 1.25, spawnX: -16.0, spawnZ: 1.25, color: 0x38bdf8 },
    star_festival_plaza: { x: -18.5, z: -1.70, spawnX: -16.0, spawnZ: -1.65, color: 0xfde68a },
    academy_cloister: { x: 18.5, z: 0.40, spawnX: 16.0, spawnZ: 0.40, color: 0x60a5fa },
  };
  const portalBuild = H.buildPortalsFromMeta(tracker, group, meta, portalOverrides, SCENE_META.walkBounds);
  portalBuild.spawns.default = [0, 2.05];

  // 辅助函数：隐藏闲置悬浮八面体地标，并将地面光环转为远离隐藏、走近柔显的沉浸式光晕
  function configureProximityMarker(mk, x, z, fadeOutDist = 3.4, fullInDist = 1.6) {
    let ringMat = null;
    let gemMesh = null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          gemMesh = ch;
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMat = ch.material;
        }
      }
      mk.group.visible = false;
    }
    return { mk, x, z, ringMat, gemMesh, fadeOutDist, fullInDist };
  }

  const portalProxMarkers = portalBuild.markers.map((mk) =>
    configureProximityMarker(mk, mk.group?.position?.x || 0, mk.group?.position?.z || 0, 4.2, 2.0)
  );

  // 构造三座精雕哥特礼堂实体门楼（严密贴合拱廓的双扇浮雕橡木门 + 锻铁合页 + 哥特彩玻扇形门楣 + 无重叠柱础）
  function buildGrandArchPortal({
    x, z, rotY, width = 2.0, height = 3.25, accentCol = 0x38bdf8, doubleLeaf = true,
  }) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.rotation.y = rotY;

    const springY = height - 0.04;
    const archR = width * 0.52;
    const shaftH = Math.max(1.8, height - 0.54);
    const pillarGeo = tracker.geo(new THREE.BoxGeometry(0.32, shaftH, 0.44));
    const ribGeoP = tracker.geo(new THREE.CylinderGeometry(0.038, 0.042, shaftH - 0.04, 8));
    const basePlinthGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.28, 0.56));
    const capAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.18, 0.58));
    const capGoldGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.06, 0.52));
    [-1, 1].forEach((side) => {
      const px = side * (width * 0.5 + 0.14);
      const pBase = new THREE.Mesh(basePlinthGeo, marbleStageMat);
      pBase.position.set(px, 0.14, 0);
      const pShaft = new THREE.Mesh(pillarGeo, porcelainMat);
      pShaft.position.set(px, 0.28 + shaftH * 0.5, 0);
      const pCap = new THREE.Mesh(capAbacusGeo, marbleStageMat);
      pCap.position.set(px, height - 0.15, 0);
      const pGold = new THREE.Mesh(capGoldGeo, goldMat);
      pGold.position.set(px, height - 0.27, 0);
      pg.add(pBase, pShaft, pCap, pGold);
      [-0.095, 0, 0.095].forEach((ox) => {
        const rib = new THREE.Mesh(ribGeoP, marbleStageMat);
        rib.position.set(px + ox, 0.28 + shaftH * 0.5, 0.22);
        pg.add(rib);
      });
    });

    // 石雕门槛踏步
    const threshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.68, 0.07, 0.54)), marbleStageMat);
    threshold.position.set(0, 0.035, 0.04);
    pg.add(threshold);

    const arch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(archR, 0.16, 10, 26, Math.PI)),
      porcelainMat
    );
    arch.position.set(0, springY, 0.04);
    pg.add(arch);

    const goldArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(archR, 0.046, 8, 26, Math.PI)),
      goldMat
    );
    goldArch.position.set(0, springY, 0.18);
    pg.add(goldArch);

    // 严密契合圆拱轮廓的实体雕花双扇橡木门（ExtrudeGeometry 满填门洞，绝无矩形露缝！）
    const doorMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: doubleLeaf ? 0x3b2416 : 0x1e2c52,
      ...(walnutNormal ? { normalMap: walnutNormal, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      roughness: 0.52,
      metalness: 0.18,
    }));
    const doorPanelMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: doubleLeaf ? 0x2c190f : 0x152242,
      ...(walnutNormal ? { normalMap: walnutNormal, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
      roughness: 0.62,
      metalness: 0.14,
    }));
    const doorSh = new THREE.Shape();
    const hw = width * 0.50;
    doorSh.moveTo(-hw, 0);
    doorSh.lineTo(hw, 0);
    doorSh.lineTo(hw, springY);
    doorSh.absarc(0, springY, hw, 0, Math.PI, false);
    doorSh.closePath();
    const doorGeo = tracker.geo(new THREE.ExtrudeGeometry(doorSh, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 24,
    }));
    const leaf = new THREE.Mesh(doorGeo, doorMat);
    leaf.position.set(0, 0.02, -0.19);
    pg.add(leaf);

    // 上部半圆哥特花窗扇形门楣（柔光彩玻 + 香槟金辐射肋条）
    const fanGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: accentCol,
      emissiveIntensity: 0.32,
      roughness: 0.24,
      metalness: 0.08,
    }));
    const fanDisc = new THREE.Mesh(
      tracker.geo(new THREE.CircleGeometry(hw - 0.08, 22, 0, Math.PI)),
      fanGlassMat
    );
    fanDisc.position.set(0, springY, -0.025);
    const transomBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.04, 0.09, 0.10)), goldMat);
    transomBar.position.set(0, springY, -0.02);
    pg.add(fanDisc, transomBar);
    for (let r = 1; r <= 3; r++) {
      const a = (r / 4) * Math.PI;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, hw - 0.10, 0.04)), goldMat);
      spoke.position.set(Math.cos(a) * (hw - 0.10) * 0.5, springY + Math.sin(a) * (hw - 0.10) * 0.5, -0.012);
      spoke.rotation.z = a - Math.PI * 0.5;
      pg.add(spoke);
    }

    // 门面凹框立体镶板 + 中央鎏金压缝条 + 锻铁雕花合页 + 铜狮环拉手
    const astragal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, springY - 0.10, 0.055)), goldMat);
    astragal.position.set(0, (springY - 0.06) * 0.5 + 0.04, -0.035);
    pg.add(astragal);

    const pW = hw - 0.22;
    [-1, 1].forEach((side) => {
      const cx = side * (hw * 0.50);
      [0.72, 2.02].forEach((py, pi) => {
        const ph = pi === 0 ? 0.94 : Math.max(0.75, springY - 1.56);
        const rec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pW, ph, 0.032)), doorPanelMat);
        rec.position.set(cx, py, -0.045);
        const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pW + 0.04, ph + 0.04, 0.018)), goldMat);
        trim.position.set(cx, py, -0.054);
        pg.add(rec, trim);
      });
      // 上下锻铁合页带
      [0.64, 2.38].forEach((hy) => {
        const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.055, 0.035)), bronzeMat);
        hinge.position.set(side * (hw - 0.15), hy, -0.032);
        pg.add(hinge);
      });
      // 鎏金门环背板与拉环（按 1.65m 主角人体工学定位在 y = 1.18m！）
      const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 12)), goldMat);
      plate.rotation.x = Math.PI * 0.5;
      plate.position.set(side * 0.18, 1.24, -0.028);
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.018, 8, 18)), goldMat);
      ring.position.set(side * 0.18, 1.17, -0.012);
      pg.add(plate, ring);
    });

    const badgeMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: accentCol,
      emissiveIntensity: 0.62,
      roughness: 0.15,
    }));
    const badge = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), badgeMat);
    badge.position.set(0, springY + archR, 0.18);
    pg.add(badge);

    // 柔和门光（克制通透，杜绝侧移过曝）
    const halo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: accentCol,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    halo.position.set(0, height * 0.56, 0.24);
    halo.scale.set(2.1, 2.8, 1);
    pg.add(halo);

    group.add(pg);
  }

  buildGrandArchPortal({
    x: -21.55, z: 1.25, rotY: Math.PI * 0.5, width: 1.96, height: 3.25, accentCol: 0x38bdf8, doubleLeaf: true,
  });
  buildGrandArchPortal({
    x: -21.55, z: -1.70, rotY: Math.PI * 0.5, width: 1.78, height: 3.05, accentCol: 0xfde68a, doubleLeaf: true,
  });
  buildGrandArchPortal({
    x: 21.55, z: 0.40, rotY: -Math.PI * 0.5, width: 2.16, height: 3.35, accentCol: 0x60a5fa, doubleLeaf: true,
  });

  // 1.8 精雕雪瓷釉面鎏金回纹花瓮 + 优雅弯垂弧形细茎铃兰花艺（分层翠绿长叶 + 串生玉白铃兰钟形小蕾，0 塑料锥 / 0 黑糊球）
  function createCurvedLilyLeafGeo(len = 0.48, maxW = 0.145) {
    const geo = new THREE.PlaneGeometry(maxW, len, 4, 10);
    geo.translate(0, len * 0.5, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const u = THREE.MathUtils.clamp(vy / len, 0, 1);
      // 沿叶长柔美外拱并形成自然叶槽微弧
      const archZ = Math.pow(u, 1.85) * len * 0.46 - Math.abs(vx) * 0.18;
      const droopY = vy * (1.0 - u * 0.16);
      pos.setXYZ(i, vx, droopY, archZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const lilyLeafGeoLg = createCurvedLilyLeafGeo(0.50, 0.155);
  const lilyLeafGeoSm = createCurvedLilyLeafGeo(0.36, 0.118);
  const lilyLeafMatDark = tracker.mat(new THREE.MeshStandardMaterial({
    ...(lilyLeafTex ? { map: lilyLeafTex } : {}),
    color: 0xdff5e8,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.56,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const lilyLeafMatLight = tracker.mat(new THREE.MeshStandardMaterial({
    ...(lilyLeafTex ? { map: lilyLeafTex } : {}),
    color: 0xf0fff6,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.50,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const floralStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b8461,
    roughness: 0.64,
    metalness: 0.02,
  }));
  // 玲珑润玉钟形铃兰花蕾材质（珍珠乳白带极轻冰青光泽，告别硬塑料圆锥）
  const lilyBellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfafdff,
    emissive: new THREE.Color(0xcbe8ff),
    emissiveIntensity: 0.14,
    roughness: 0.20,
    metalness: 0.02,
    clearcoat: 0.85,
    side: THREE.DoubleSide,
  }));
  // 小巧铃兰钟形花苞几何体（底部微翻花瓣缘，半径仅 0.032m，秀雅绝不似交通锥！）
  const daintyBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.068),
    new THREE.Vector2(0.014, 0.064),
    new THREE.Vector2(0.026, 0.048),
    new THREE.Vector2(0.030, 0.024),
    new THREE.Vector2(0.035, 0.006),
    new THREE.Vector2(0.031, 0.0),
  ], 14));
  const tinyBudGeo = tracker.geo(new THREE.SphereGeometry(0.017, 10, 8));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.009, 8, 6));
  const stamenMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf7d881 }));
  const pedicelGeo = tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0038, 0.042, 6));

  // 高细分（28 段）雪瓷釉面鎏金回纹古典双耳花瓮几何体与材质
  const baroqueUrnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.25, 0.0),
    new THREE.Vector2(0.23, 0.06),
    new THREE.Vector2(0.15, 0.12),
    new THREE.Vector2(0.115, 0.23),
    new THREE.Vector2(0.25, 0.36),
    new THREE.Vector2(0.355, 0.52),
    new THREE.Vector2(0.33, 0.67),
    new THREE.Vector2(0.255, 0.75),
    new THREE.Vector2(0.365, 0.85),
    new THREE.Vector2(0.405, 0.89),
    new THREE.Vector2(0.355, 0.89),
    new THREE.Vector2(0.23, 0.73),
    new THREE.Vector2(0.002, 0.69),
  ], 28));
  const fretworkUrnMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...(vaseFretworkTex ? { map: vaseFretworkTex } : {}),
    ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.14, 0.14) } : {}),
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
  }));

  function buildBaroqueUrnWithBouquet({ scale = 1.0, seed = 1, branchCount = 8 } = {}) {
    const ug = new THREE.Group();
    const urnMesh = new THREE.Mesh(baroqueUrnGeo, fretworkUrnMat);
    urnMesh.castShadow = true;
    urnMesh.receiveShadow = true;
    // 严格贴合花瓮表面半径的精雕香槟金口沿与足环（误差 < 0.002m，0 悬空！）
    const urnLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.388, 0.017, 10, 32)), goldMat);
    urnLip.rotation.x = Math.PI * 0.5;
    urnLip.position.y = 0.885;
    const urnFootRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.242, 0.014, 8, 28)), goldMat);
    urnFootRing.rotation.x = Math.PI * 0.5;
    urnFootRing.position.y = 0.055;
    ug.add(urnMesh, urnLip, urnFootRing);

    // 巴洛克鎏金双耳提柄（两头精准锚入瓶颈 y=0.75 r=0.255 与瓶腹 y=0.45 r=0.31）
    [-1, 1].forEach((side) => {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.25, 0.74, 0),
        new THREE.Vector3(side * 0.43, 0.77, 0),
        new THREE.Vector3(side * 0.45, 0.57, 0),
        new THREE.Vector3(side * 0.31, 0.44, 0),
      ]);
      const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 14, 0.020, 8, false)), goldMat);
      ug.add(handle);
    });

    // 分层翠绿铃兰长叶卡片（外圈 8 片宽大外展基叶 + 内圈 6 片微翘嫩叶，清爽通透 0 黑糊！）
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + seed * 0.37;
      const leaf = new THREE.Mesh(lilyLeafGeoLg, lilyLeafMatDark);
      leaf.position.set(Math.cos(a) * 0.13, 0.78, Math.sin(a) * 0.13);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI * 0.5;
      leaf.rotation.x = 0.42 + (i % 2) * 0.12;
      ug.add(leaf);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed * 0.71 + 0.35;
      const leaf = new THREE.Mesh(lilyLeafGeoSm, lilyLeafMatLight);
      leaf.position.set(Math.cos(a) * 0.08, 0.80, Math.sin(a) * 0.08);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI * 0.5;
      leaf.rotation.x = 0.22 + (i % 2) * 0.08;
      ug.add(leaf);
    }

    // 优雅弯垂弧形细茎 + 串生铃兰钟形白蕾（每支花茎中后段垂挂 3 朵玲珑钟形白蕾 + 1 枚顶蕾，全部由实体小梗相连！）
    for (let i = 0; i < branchCount; i++) {
      const a = (i / branchCount) * Math.PI * 2 + seed * 0.53;
      const isInner = i < 2;
      const rad = isInner ? 0.24 : (0.36 + (i % 3) * 0.07);
      const peakH = isInner ? 0.66 : (0.48 + (i % 2) * 0.11);
      const ca = Math.cos(a), sa = Math.sin(a);
      const stCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.04, 0.73, sa * 0.04),
        new THREE.Vector3(ca * rad * 0.32, 0.73 + peakH * 0.78, sa * rad * 0.32),
        new THREE.Vector3(ca * rad * 0.78, 0.73 + peakH, sa * rad * 0.78),
        new THREE.Vector3(ca * (rad + 0.10), 0.73 + peakH * 0.80, sa * (rad + 0.10)),
        new THREE.Vector3(ca * (rad + 0.14), 0.73 + peakH * 0.62, sa * (rad + 0.14)),
      ]);
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stCurve, 14, 0.0075, 6, false)), floralStemMat);
      ug.add(stem);

      // 沿弯垂弧茎 t = 0.52, 0.72, 0.88 处挂 3 朵玲珑钟形白蕾，末端 t = 0.99 挂 1 枚未绽玉白小花苞
      const bellTs = [0.52, 0.72, 0.88];
      for (let b = 0; b < bellTs.length; b++) {
        const pt = stCurve.getPoint(bellTs[b]);
        const sc = 1.04 - b * 0.14;
        const ped = new THREE.Mesh(pedicelGeo, floralStemMat);
        ped.position.set(pt.x, pt.y - 0.018, pt.z);
        const bell = new THREE.Mesh(daintyBellGeo, lilyBellMat);
        bell.position.set(pt.x, pt.y - 0.092 * sc, pt.z);
        bell.scale.setScalar(sc);
        bell.rotation.set(sa * 0.18, a, -ca * 0.18);
        const stm = new THREE.Mesh(stamenGeo, stamenMat);
        stm.position.set(pt.x, pt.y - 0.072 * sc, pt.z);
        ug.add(ped, bell, stm);
      }
      const tipPt = stCurve.getPoint(0.99);
      const bud = new THREE.Mesh(tinyBudGeo, lilyBellMat);
      bud.position.set(tipPt.x, tipPt.y - 0.014, tipPt.z);
      ug.add(bud);
    }

    if (scale !== 1.0) ug.scale.setScalar(scale);
    return ug;
  }

  // 1.8A 前景左右大花瓮哥特簇柱墩（x = ±14.2, z = 4.7，配垂直槽影 AO 强化柱头柱础石雕立体感）
  const fgBaseTier1Geo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.96, 0.22, 0.96)), {
    shadowColor: 0x566c92,
    bottomBand: 0.35,
    bottomStrength: 0.24,
    downwardStrength: 0.20,
  });
  const fgBaseTier2Geo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.78, 0.24, 0.78)), {
    shadowColor: 0x566c92,
    bottomBand: 0.32,
    bottomStrength: 0.22,
    downwardStrength: 0.18,
  });
  const fgShaftCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.21, 0.25, 1.72, 16));
  const fgFluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.054, 1.66, 8));
  const fgCapBellGeo = bakeCavityAO(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.27, 0.14),
    new THREE.Vector2(0.36, 0.26),
    new THREE.Vector2(0.42, 0.34),
    new THREE.Vector2(0.40, 0.40),
  ], 16)), {
    shadowColor: 0x586e94,
    bottomBand: 0.26,
    bottomStrength: 0.24,
    downwardStrength: 0.22,
  });
  const fgAbacusGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.84, 0.14, 0.84)), {
    shadowColor: 0x586e94,
    bottomBand: 0.42,
    bottomStrength: 0.26,
    downwardStrength: 0.24,
  });
  const fgRingGoldGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.024, 8, 24));

  [-14.2, 14.2].forEach((fx, idx) => {
    const fgG = new THREE.Group();
    fgG.position.set(fx, 0, 4.7);

    const b1 = new THREE.Mesh(fgBaseTier1Geo, porcelainAoMat);
    b1.position.y = 0.11;
    const b2 = new THREE.Mesh(fgBaseTier2Geo, marbleStageAoMat);
    b2.position.y = 0.34;
    const bGold = new THREE.Mesh(fgRingGoldGeo, goldMat);
    bGold.rotation.x = Math.PI * 0.5;
    bGold.position.y = 0.48;
    const shaft = new THREE.Mesh(fgShaftCoreGeo, porcelainMat);
    shaft.position.y = 1.32;
    fgG.add(b1, b2, bGold, shaft);

    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(fgFluteRibGeo, marbleStageMat);
      rib.position.set(Math.cos(a) * 0.23, 1.32, Math.sin(a) * 0.23);
      fgG.add(rib);
    }

    const waistGold = new THREE.Mesh(fgRingGoldGeo, goldMat);
    waistGold.rotation.x = Math.PI * 0.5;
    waistGold.position.y = 1.32;
    const capBell = new THREE.Mesh(fgCapBellGeo, marbleStageAoMat);
    capBell.position.y = 2.08;
    const abacus = new THREE.Mesh(fgAbacusGeo, porcelainAoMat);
    abacus.position.y = 2.52;
    fgG.add(waistGold, capBell, abacus);

    const urnBouquet = buildBaroqueUrnWithBouquet({ scale: 1.04, seed: 11 + idx * 7, branchCount: 8 });
    urnBouquet.position.y = 2.59;
    fgG.add(urnBouquet);

    group.add(fgG);
  });

  // 1.8B 前景主框景双巨柱外扩至 x = ±7.95, z = 5.12（显式 bandCount: 0 彻底消灭大白飞盘，仅保留精致贴柱蓝金束腰环！）
  const fgPierBlueBeltGeo = tracker.geo(new THREE.TorusGeometry(0.575, 0.042, 10, 28));
  const fgPierGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.585, 0.022, 8, 28));
  [-7.95, 7.95].forEach((px) => {
    const pierG = new THREE.Group();
    pierG.position.set(px, 0, 5.12);

    if (typeof H.createGothicClusteredPier === 'function') {
      const clustered = H.createGothicClusteredPier(tracker, {
        height: 10.65,
        coreR: 0.56,
        color: 0xf1f6fe,
        trimColor: 0xe4eefb,
        goldColor: 0xe6c36b,
        goldAccents: true,
        bandCount: 0,
        withShadow: false,
      });
      pierG.add(clustered);
    } else {
      const fallbackShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.52, 10.6, 16)), marbleStageMat);
      fallbackShaft.position.y = 5.3;
      pierG.add(fallbackShaft);
    }

    // 精致贴柱皇家蓝釉束腰环与双层香槟金细嵌丝（r = 0.575..0.585 严密贴合簇柱轮廓）
    const blueRing = new THREE.Mesh(fgPierBlueBeltGeo, royalEnamelMat);
    blueRing.rotation.x = Math.PI * 0.5;
    blueRing.position.y = 3.65;
    const gUp = new THREE.Mesh(fgPierGoldRingGeo, goldMat);
    gUp.rotation.x = Math.PI * 0.5;
    gUp.position.y = 3.72;
    const gDn = new THREE.Mesh(fgPierGoldRingGeo, goldMat);
    gDn.rotation.x = Math.PI * 0.5;
    gDn.position.y = 3.58;
    pierG.add(blueRing, gUp, gDn);

    group.add(pierG);
  });

  // ==========================================================================
  // 【阶段 2：再精细化】主席台 C 位阿斯拉校徽巨幅主挂毯圣龛、4 院系不重样柱廊挂旗、锻金 Fresnel 冰晶吊灯
  // ==========================================================================

  const honorRollTex = buildHonorRollTexture(THREE, tracker, H);
  const heraldicBanners = [];

  // 辅助工具：为 GPT 刺绣天鹅绒挂旗施加微弱环境织锦反光（确保夜幕与阴影下皇冠星徽与金线依然清晰华贵，绝不发黑死暗）
  function tuneBannerVelvetGlow(bannerHandle, baseEmissive = 0.14) {
    if (bannerHandle && bannerHandle.clothMat && bannerHandle.artTex) {
      bannerHandle.clothMat.emissiveMap = bannerHandle.artTex;
      bannerHandle.clothMat.emissive = new THREE.Color(0xdbe8ff);
      bannerHandle.clothMat.emissiveIntensity = baseEmissive;
      bannerHandle.clothMat.needsUpdate = true;
    }
    return bannerHandle;
  }

  // 2.2 主席台中央大教堂圣龛后壁 + C 位宏伟 GPT 阿斯拉校徽主挂毯（banner_asra_grand，直呼应 auditorium.jpg！）
  //     高挑悬挂于玫瑰彩窗额枋之下（y=6.54 垂至尖尾 y=1.80），完整避开讲坛与玫瑰窗，左右以凹槽雪瓷壁柱、皇家蓝金哥特歌咏屏与高台礼仪主椅对称簇拥！
  const sanctuaryApseGroup = new THREE.Group();
  sanctuaryApseGroup.name = 'auditorium_sanctuary_grand_apse';
  sanctuaryApseGroup.position.set(0, 0, -9.96);
  group.add(sanctuaryApseGroup);

  const apseStonePanelMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(porcelainMarbleTex ? { map: porcelainMarbleTex } : {}),
    ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
    ...(carvedMarbleRough ? { roughnessMap: carvedMarbleRough } : {}),
    color: 0xd9e3f1,
    roughness: 0.72,
    metalness: 0.04,
    vertexColors: hasCavityAO,
  }));
  const apseNavyChoirMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x102763,
    ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
    ...(tapestryRough ? { roughnessMap: tapestryRough } : {}),
    roughness: 0.68,
    metalness: 0.16,
    vertexColors: hasCavityAO,
  }));

  // 2.2a 圣龛雕刻石灰岩石壁背板 + 左右对称三联浮雕石龛框
  const apseMainSlabGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(9.20, 5.74, 0.24)), {
    shadowColor: 0x4f648c,
    bottomBand: 0.22,
    bottomStrength: 0.24,
    topBand: 0.16,
    topStrength: 0.18,
    downwardStrength: 0.18,
  });
  const apseMainSlab = new THREE.Mesh(apseMainSlabGeo, apseStonePanelMat);
  apseMainSlab.position.set(0, 3.71, -0.08);
  apseMainSlab.receiveShadow = true;
  sanctuaryApseGroup.add(apseMainSlab);

  // 中央 C 位主挂毯背后的丝缎哑光雕石壁龛（配浅蓝灰凹槽石板与双层香槟金内框，让深蓝金绣燕尾主挂毯轮廓醒目跃出）
  const centerNicheStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(porcelainMarbleTex ? { map: porcelainMarbleTex } : {}),
    ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.34, 0.34) } : {}),
    ...(carvedMarbleRough ? { roughnessMap: carvedMarbleRough } : {}),
    color: 0xe2eaf5,
    roughness: 0.68,
    metalness: 0.05,
    vertexColors: hasCavityAO,
  }));
  const centerNicheRecessMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(porcelainMarbleTex ? { map: porcelainMarbleTex } : {}),
    ...(carvedMarbleNorm ? { normalMap: carvedMarbleNorm, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
    color: 0xd0dce9,
    roughness: 0.74,
    metalness: 0.05,
    vertexColors: hasCavityAO,
  }));
  const centerNicheGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(3.66, 5.38, 0.08)), {
    shadowColor: 0x8ea4c8,
    bottomBand: 0.16,
    bottomStrength: 0.12,
    topBand: 0.14,
    topStrength: 0.10,
  });
  const centerNiche = new THREE.Mesh(centerNicheGeo, centerNicheStoneMat);
  centerNiche.position.set(0, 3.84, 0.04);
  centerNiche.receiveShadow = true;
  sanctuaryApseGroup.add(centerNiche);

  const centerRecessGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(3.26, 4.94, 0.036)), {
    shadowColor: 0x7a92b8,
    bottomBand: 0.18,
    bottomStrength: 0.14,
    topBand: 0.16,
    topStrength: 0.12,
  });
  const centerRecess = new THREE.Mesh(centerRecessGeo, centerNicheRecessMat);
  centerRecess.position.set(0, 3.84, 0.072);
  centerRecess.receiveShadow = true;
  sanctuaryApseGroup.add(centerRecess);

  const innerGoldHGeo = tracker.geo(new THREE.BoxGeometry(3.34, 0.046, 0.055));
  const innerGoldVGeo = tracker.geo(new THREE.BoxGeometry(0.046, 4.98, 0.055));
  const igTop = new THREE.Mesh(innerGoldHGeo, goldMat);
  igTop.position.set(0, 6.31, 0.092);
  const igBot = new THREE.Mesh(innerGoldHGeo, goldMat);
  igBot.position.set(0, 1.37, 0.092);
  const igDado = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 0.052, 0.062)), porcelainMat);
  igDado.position.set(0, 1.66, 0.096);
  sanctuaryApseGroup.add(igTop, igBot, igDado);
  [-1.65, 1.65].forEach((ix) => {
    const igSide = new THREE.Mesh(innerGoldVGeo, goldMat);
    igSide.position.set(ix, 3.84, 0.092);
    sanctuaryApseGroup.add(igSide);
  });

  const nicheFrameTopGeo = tracker.geo(new THREE.BoxGeometry(3.86, 0.12, 0.14));
  const nicheFrameSideGeo = tracker.geo(new THREE.BoxGeometry(0.11, 5.44, 0.14));
  const nfTop = new THREE.Mesh(nicheFrameTopGeo, goldMat);
  nfTop.position.set(0, 6.52, 0.07);
  const nfBot = new THREE.Mesh(nicheFrameTopGeo, goldMat);
  nfBot.position.set(0, 1.18, 0.07);
  sanctuaryApseGroup.add(nfTop, nfBot);
  [-1.88, 1.88].forEach((nx) => {
    const nfSide = new THREE.Mesh(nicheFrameSideGeo, goldMat);
    nfSide.position.set(nx, 3.84, 0.07);
    sanctuaryApseGroup.add(nfSide);
  });

  // 2.2b 圣龛左右对称 4 根精雕雪瓷凹槽壁柱（x = ±2.10 内侧簇柱，x = ±4.22 外侧壁柱，引入垂直槽影 AO！）
  const apsePilShaftGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.36, 5.10, 0.28)), {
    shadowColor: 0x526992,
    bottomBand: 0.18,
    bottomStrength: 0.24,
    topBand: 0.16,
    topStrength: 0.20,
    downwardStrength: 0.18,
  });
  const apsePilFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.040, 4.92, 8));
  const apsePilPlinthGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.52, 0.42, 0.40)), {
    shadowColor: 0x4f648c,
    bottomBand: 0.30,
    bottomStrength: 0.24,
    downwardStrength: 0.20,
  });
  const apsePilCapGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.54, 0.30, 0.42)), {
    shadowColor: 0x526992,
    bottomBand: 0.36,
    bottomStrength: 0.26,
    downwardStrength: 0.24,
  });
  const apsePilGoldBandGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.07, 0.46));

  [-4.22, -2.10, 2.10, 4.22].forEach((px) => {
    const shaft = new THREE.Mesh(apsePilShaftGeo, porcelainAoMat);
    shaft.position.set(px, 3.74, 0.14);
    const plinth = new THREE.Mesh(apsePilPlinthGeo, marbleStageAoMat);
    plinth.position.set(px, 1.05, 0.16);
    const cap = new THREE.Mesh(apsePilCapGeo, marbleStageAoMat);
    cap.position.set(px, 6.40, 0.16);
    const capGold = new THREE.Mesh(apsePilGoldBandGeo, goldMat);
    capGold.position.set(px, 6.23, 0.16);
    const baseGold = new THREE.Mesh(apsePilGoldBandGeo, goldMat);
    baseGold.position.set(px, 1.28, 0.16);
    sanctuaryApseGroup.add(shaft, plinth, cap, capGold, baseGold);

    [-0.10, 0, 0.10].forEach((ox) => {
      const fl = new THREE.Mesh(apsePilFluteGeo, marbleStageMat);
      fl.position.set(px + ox, 3.74, 0.28);
      sanctuaryApseGroup.add(fl);
    });
  });

  // 2.2c 左右侧龛优雅鎏金壁灯烛架 + 皇家蓝金盲拱歌咏屏（呼应 auditorium.jpg 两侧金烛架与底部拱屏！）
  const sideNichePanelGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(1.56, 3.65, 0.08)), {
    shadowColor: 0x4f648c,
    bottomBand: 0.20,
    bottomStrength: 0.22,
    topBand: 0.16,
    topStrength: 0.16,
  });
  const choirScreenGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(1.62, 1.48, 0.12)), {
    shadowColor: 0x09132e,
    bottomBand: 0.24,
    bottomStrength: 0.26,
    topBand: 0.14,
    topStrength: 0.16,
  });
  // 精雕铸青铜哥特盾菱壁灯背板 + S 形卷草托臂 + 车制烛泪托盘 + 锥形象牙烛（彻底消灭贴墙悬浮金筷子，零 PointLight！）
  const sconceBackShape = new THREE.Shape();
  sconceBackShape.moveTo(0, 0.34);
  sconceBackShape.bezierCurveTo(0.06, 0.24, 0.14, 0.12, 0.14, 0.02);
  sconceBackShape.bezierCurveTo(0.14, -0.10, 0.07, -0.24, 0, -0.36);
  sconceBackShape.bezierCurveTo(-0.07, -0.24, -0.14, -0.10, -0.14, 0.02);
  sconceBackShape.bezierCurveTo(-0.14, 0.12, -0.06, 0.24, 0, 0.34);
  sconceBackShape.closePath();
  const sconceBackPlateGeo = tracker.geo(new THREE.ExtrudeGeometry(sconceBackShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  const sconceInnerShape = new THREE.Shape();
  sconceInnerShape.moveTo(0, 0.24);
  sconceInnerShape.lineTo(0.085, 0.01);
  sconceInnerShape.lineTo(0, -0.24);
  sconceInnerShape.lineTo(-0.085, 0.01);
  sconceInnerShape.closePath();
  const sconceInlayGeo = tracker.geo(new THREE.ExtrudeGeometry(sconceInnerShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  }));
  const sconceArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0.02),
    new THREE.Vector3(0, -0.08, 0.13),
    new THREE.Vector3(0, -0.02, 0.24),
    new THREE.Vector3(0, 0.16, 0.27),
  ]);
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceArmCurve, 16, 0.018, 8, false));
  const sconceScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22, 0.02),
    new THREE.Vector3(0, -0.18, 0.14),
    new THREE.Vector3(0, -0.06, 0.18),
  ]);
  const sconceScrollGeo = tracker.geo(new THREE.TubeGeometry(sconceScrollCurve, 12, 0.012, 6, false));
  const sconceBobecheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.08),
    new THREE.Vector2(0.022, -0.04),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.095, 0.028),
    new THREE.Vector2(0.088, 0.046),
    new THREE.Vector2(0.046, 0.042),
    new THREE.Vector2(0.042, 0.095),
    new THREE.Vector2(0.032, 0.098),
    new THREE.Vector2(0.002, 0.088),
  ], 16));
  const sconceCandleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.030, 0.0),
    new THREE.Vector2(0.028, 0.22),
    new THREE.Vector2(0.025, 0.34),
    new THREE.Vector2(0.029, 0.37),
    new THREE.Vector2(0.018, 0.39),
    new THREE.Vector2(0.002, 0.38),
  ], 12));
  const sconceFlameCardGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.24));
  sconceFlameCardGeo.translate(0, 0.11, 0);
  const sconceWaxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.50 }));
  const sconceFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(stylizedFlameTex ? { map: stylizedFlameTex } : {}),
    color: 0xffdf8e,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const sconceFlames = [];

  [-3.16, 3.16].forEach((sx, sideIdx) => {
    // 上方雪瓷金边盲龛
    const sp = new THREE.Mesh(sideNichePanelGeo, apseStonePanelMat);
    sp.position.set(sx, 4.42, 0.05);
    const spGoldTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.06, 0.12)), goldMat);
    spGoldTop.position.set(sx, 6.26, 0.08);
    const spGoldMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.06, 0.12)), goldMat);
    spGoldMid.position.set(sx, 2.58, 0.08);
    sanctuaryApseGroup.add(sp, spGoldTop, spGoldMid);

    // 两侧雕花铸青铜哥特盾形壁灯（实体背板紧贴石壁 + S 形卷草托臂 + 车制托盘 + 柔光烛火，零 PointLight！）
    [-0.46, 0.46].forEach((dx, dIdx) => {
      const scX = sx + dx * 0.85;
      const scG = new THREE.Group();
      scG.position.set(scX, 4.48, 0.085);

      const backPlate = new THREE.Mesh(sconceBackPlateGeo, bronzeMat);
      const inlayPlate = new THREE.Mesh(sconceInlayGeo, goldMat);
      inlayPlate.position.z = 0.024;
      const bossRosette = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), goldMat);
      bossRosette.scale.set(0.95, 1.35, 0.55);
      bossRosette.position.set(0, 0.04, 0.048);
      const bracketArm = new THREE.Mesh(sconceArmGeo, bronzeMat);
      const bracketScroll = new THREE.Mesh(sconceScrollGeo, goldMat);
      const bobeche = new THREE.Mesh(sconceBobecheGeo, goldMat);
      bobeche.position.set(0, 0.18, 0.27);
      const scWax = new THREE.Mesh(sconceCandleGeo, sconceWaxMat);
      scWax.position.set(0, 0.26, 0.27);

      const fA = new THREE.Mesh(sconceFlameCardGeo, sconceFlameMat);
      fA.position.set(0, 0.64, 0.27);
      const fB = new THREE.Mesh(sconceFlameCardGeo, sconceFlameMat);
      fB.position.set(0, 0.64, 0.27);
      fB.rotation.y = Math.PI * 0.5;

      const sHaloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffd27d,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sHalo = new THREE.Sprite(sHaloMat);
      sHalo.position.set(0, 0.74, 0.27);
      sHalo.scale.set(0.68, 0.68, 1);

      scG.add(backPlate, inlayPlate, bossRosette, bracketArm, bracketScroll, bobeche, scWax, fA, fB, sHalo);
      sanctuaryApseGroup.add(scG);
      sconceFlames.push({ fA, fB, sHaloMat, phase: sideIdx * 2.1 + dIdx * 1.3 });
    });

    // 下方皇家深蓝金边哥特歌咏屏护壁
    const choir = new THREE.Mesh(choirScreenGeo, apseNavyChoirMat);
    choir.position.set(sx, 1.72, 0.08);
    const choirGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.06, 0.16)), goldMat);
    choirGold.position.set(sx, 2.46, 0.10);
    const choirGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), goldMat);
    choirGem.scale.set(0.85, 1.35, 0.35);
    choirGem.position.set(sx, 1.76, 0.16);
    sanctuaryApseGroup.add(choir, choirGold, choirGem);
  });

  // 2.2d 主席台背后 C 位：宏伟 GPT 阿斯拉皇家校徽主挂毯（banner_asra_grand，精确 2:3 比例 3.16m × 4.74m！）
  let grandBanner = null;
  if (typeof H.createHeraldicBannerMesh === 'function') {
    grandBanner = tuneBannerVelvetGlow(H.createHeraldicBannerMesh(tracker, {
      textureKey: 'banner_asra_grand',
      width: 3.16,
      height: 4.74,
      hemStyle: 'pointed',
      pleats: 4,
      foldDepth: 0.072,
      withRod: true,
      withFringe: true,
      withBrackets: true,
      goldColor: 0xe2bc62,
      anchor: 'top',
    }), 0.15);
    grandBanner.name = 'auditorium_grand_asra_banner';
    // 顶部横杆稳悬于玫瑰窗额枋下方 y=6.54，z=-9.56 完整避让壁龛与讲坛；尖尾收于 y=1.80 离地高挑醒目！
    grandBanner.position.set(0, 6.54, -9.56);
    group.add(grandBanner);
    heraldicBanners.push({ handle: grandBanner, phase: 0.0, draftScale: 0.55, baseEmissive: 0.15, isGrand: true });

    // 实体锻金承重壁撑（从主挂毯横杆两端直铆入后壁石额枋 z=-9.96，多角度严丝合缝零悬空！）
    const grandStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.44, 8));
    grandStrutGeo.rotateX(Math.PI * 0.5);
    [-1.40, 1.40].forEach((gx) => {
      const strut = new THREE.Mesh(grandStrutGeo, goldMat);
      strut.position.set(gx, 6.572, -9.78);
      const rosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.076, 0.04, 12)), goldMat);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.set(gx, 6.572, -9.96);
      group.add(strut, rosette);
    });
  }

  // 2.2e 主席台高台后排 4 张精雕哥特高背皇家礼仪扶手椅（车制旋木腿 + 卷涡雕花扶手 + 尖拱天鹅绒靠背 + 鎏金圣冠顶饰 + 接地阴影，彻底告别方块乐高椅！）
  {
    const chairVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x153b96,
      ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(tapestryRough ? { roughnessMap: tapestryRough } : {}),
      roughness: 0.76,
      metalness: 0.10,
    }));

    // 车制雕花旋木椅腿（LatheGeometry，校准座高至 0.465m 匹配 1.65m 人体工学）与黄铜脚套
    const turnedLegGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.022, 0.0),
      new THREE.Vector2(0.028, 0.045),
      new THREE.Vector2(0.020, 0.105),
      new THREE.Vector2(0.032, 0.19),
      new THREE.Vector2(0.022, 0.26),
      new THREE.Vector2(0.034, 0.34),
      new THREE.Vector2(0.030, 0.42),
      new THREE.Vector2(0.002, 0.42),
    ], 12));
    const sabotGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.023, 0.048, 10));
    const stretcherSideGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8));
    stretcherSideGeo.rotateX(Math.PI * 0.5);
    const stretcherCrossGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.48, 8));
    stretcherCrossGeo.rotateZ(Math.PI * 0.5);

    // 圆角斜面胡桃木座框 + 饱满天鹅绒座垫
    const cSeatSh = new THREE.Shape();
    cSeatSh.moveTo(-0.24, -0.22);
    cSeatSh.lineTo(0.24, -0.22);
    cSeatSh.quadraticCurveTo(0.29, -0.22, 0.29, -0.17);
    cSeatSh.lineTo(0.29, 0.18);
    cSeatSh.quadraticCurveTo(0.29, 0.24, 0.23, 0.24);
    cSeatSh.lineTo(-0.23, 0.24);
    cSeatSh.quadraticCurveTo(-0.29, 0.24, -0.29, 0.18);
    cSeatSh.lineTo(-0.29, -0.17);
    cSeatSh.quadraticCurveTo(-0.29, -0.22, -0.24, -0.22);
    const chairApronGeo = tracker.geo(new THREE.ExtrudeGeometry(cSeatSh, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }));
    chairApronGeo.rotateX(-Math.PI * 0.5);
    bakeCavityAO(chairApronGeo, { shadowColor: 0x201108, bottomBand: 0.40, bottomStrength: 0.26 });

    const chairCushionGeo = tracker.geo(new THREE.ExtrudeGeometry(cSeatSh, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 3,
    }));
    chairCushionGeo.rotateX(-Math.PI * 0.5);
    chairCushionGeo.scale(0.88, 1.0, 0.86);

    // 哥特尖拱高背胡桃木雕框 + 拱形天鹅绒软包靠背 + 鎏金内嵌细拱框
    const cBackSh = new THREE.Shape();
    cBackSh.moveTo(-0.27, 0.0);
    cBackSh.lineTo(-0.28, 0.60);
    cBackSh.quadraticCurveTo(-0.28, 0.82, -0.12, 0.90);
    cBackSh.quadraticCurveTo(0.0, 0.98, 0.12, 0.90);
    cBackSh.quadraticCurveTo(0.28, 0.82, 0.28, 0.60);
    cBackSh.lineTo(0.27, 0.0);
    cBackSh.closePath();
    const chairBackFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(cBackSh, {
      depth: 0.058,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 18,
    }));
    chairBackFrameGeo.translate(0, 0, -0.029);
    bakeCavityAO(chairBackFrameGeo, { shadowColor: 0x201108, bottomBand: 0.24, bottomStrength: 0.24, downwardStrength: 0.20 });

    const chairBackPadGeo = tracker.geo(new THREE.ExtrudeGeometry(cBackSh, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 18,
    }));
    chairBackPadGeo.scale(0.78, 0.84, 1.0);
    chairBackPadGeo.translate(0, 0.07, -0.008);

    const chairBackTrimOuter = cBackSh.clone();
    const chairBackTrimHole = new THREE.Path();
    chairBackTrimHole.moveTo(-0.23, 0.04);
    chairBackTrimHole.lineTo(-0.24, 0.59);
    chairBackTrimHole.quadraticCurveTo(-0.24, 0.78, -0.10, 0.85);
    chairBackTrimHole.quadraticCurveTo(0.0, 0.92, 0.10, 0.85);
    chairBackTrimHole.quadraticCurveTo(0.24, 0.78, 0.24, 0.59);
    chairBackTrimHole.lineTo(0.23, 0.04);
    chairBackTrimHole.closePath();
    chairBackTrimOuter.holes.push(chairBackTrimHole);
    const chairBackGoldGeo = tracker.geo(new THREE.ExtrudeGeometry(chairBackTrimOuter, {
      depth: 0.020,
      bevelEnabled: false,
      curveSegments: 16,
    }));

    // 左右优雅 S 形卷草雕花扶手 + 前立支柱
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.25, -0.21),
      new THREE.Vector3(0, 0.27, -0.04),
      new THREE.Vector3(0, 0.23, 0.14),
      new THREE.Vector3(0, 0.25, 0.22),
      new THREE.Vector3(0, 0.20, 0.24),
    ]);
    const chairArmGeo = tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.026, 8, false));
    const armPostGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.026, 0.0),
      new THREE.Vector2(0.018, 0.07),
      new THREE.Vector2(0.028, 0.14),
      new THREE.Vector2(0.020, 0.21),
      new THREE.Vector2(0.002, 0.22),
    ], 10));

    // 背柱两侧车制细尖塔与鎏金圣冠顶饰
    const chairStileGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.92, 10));
    const chairPinnacleGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.036, 0.02),
      new THREE.Vector2(0.022, 0.06),
      new THREE.Vector2(0.032, 0.10),
      new THREE.Vector2(0.012, 0.18),
      new THREE.Vector2(0.002, 0.22),
    ], 10));
    const chairCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.056, 0));
    chairCrestGeo.scale(0.88, 1.48, 0.42);

    [-2.25, -1.30, 1.30, 2.25].forEach((cx) => {
      const chG = new THREE.Group();
      chG.position.set(cx, 0.84, -7.15);
      chG.scale.set(1.08, 1.0, 1.0);

      // 椅下高台面贴地接触阴影
      if (typeof H.createContactShadowDecal === 'function') {
        const chSh = H.createContactShadowDecal(tracker, {
          w: 0.88,
          d: 0.82,
          opacity: 0.42,
          y: 0.012,
          shape: 'oval',
          color: 0x162442,
        });
        chSh.renderOrder = 4;
        chG.add(chSh);
      }

      const apron = new THREE.Mesh(chairApronGeo, walnutAoMat);
      apron.position.y = 0.405;
      apron.castShadow = true;
      apron.receiveShadow = true;
      const seatPad = new THREE.Mesh(chairCushionGeo, chairVelvetMat);
      seatPad.position.y = 0.465;
      const seatGoldPipe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.022, 0.022)), goldMat);
      seatGoldPipe.position.set(0, 0.445, 0.24);

      const backFrame = new THREE.Mesh(chairBackFrameGeo, walnutAoMat);
      backFrame.position.set(0, 0.46, -0.22);
      backFrame.castShadow = true;
      const backPad = new THREE.Mesh(chairBackPadGeo, chairVelvetMat);
      backPad.position.set(0, 0.46, -0.205);
      const backGoldTrim = new THREE.Mesh(chairBackGoldGeo, goldMat);
      backGoldTrim.position.set(0, 0.46, -0.195);
      const crestFin = new THREE.Mesh(chairCrestGeo, goldMat);
      crestFin.position.set(0, 1.48, -0.21);

      const hCross = new THREE.Mesh(stretcherCrossGeo, walnutMat);
      hCross.position.set(0, 0.145, 0);
      chG.add(apron, seatPad, seatGoldPipe, backFrame, backPad, backGoldTrim, crestFin, hCross);

      [[-0.24, -0.20], [0.24, -0.20], [-0.24, 0.20], [0.24, 0.20]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(turnedLegGeo, walnutAoMat);
        leg.position.set(lx, 0.0, lz);
        const sabot = new THREE.Mesh(sabotGeo, goldMat);
        sabot.position.set(lx, 0.024, lz);
        chG.add(leg, sabot);
      });

      [-0.24, 0.24].forEach((sx) => {
        const sStretcher = new THREE.Mesh(stretcherSideGeo, walnutMat);
        sStretcher.position.set(sx, 0.145, 0);
        const arm = new THREE.Mesh(chairArmGeo, walnutAoMat);
        arm.position.set(sx * 1.12, 0.46, 0);
        const aPost = new THREE.Mesh(armPostGeo, walnutAoMat);
        aPost.position.set(sx * 1.12, 0.46, 0.19);
        const stile = new THREE.Mesh(chairStileGeo, walnutAoMat);
        stile.position.set(sx * 1.14, 0.90, -0.22);
        const pin = new THREE.Mesh(chairPinnacleGeo, goldMat);
        pin.position.set(sx * 1.14, 1.36, -0.22);
        chG.add(sStretcher, arm, aPost, stile, pin);
      });

      group.add(chG);
    });
  }

  // 2.4 8 根贯通天地的雪瓷大理石哥特集群主石柱 + 4 套不重样院系分支旗（主视野 4 根主柱严格互异：water / ice / combat / dorm！）
  //     精确 1:2 比例 1.18×2.36，顶杆下调至 y=9.04 彻底让出上方魔晶吊灯净空，底摆 y=6.68 稳高于二层座椅！
  const pillarFacultySpecs = [
    { x: -19.2, z: -9.4, key: 'banner_asra_ice',    hem: 'pointed',     fringe: true  },
    { x: -14.2, z: -9.4, key: 'banner_asra_combat', hem: 'pointed',     fringe: true  },
    { x:  -9.2, z: -9.4, key: 'banner_asra_water',  hem: 'swallowtail', fringe: true  },
    { x:  -4.8, z: -9.4, key: 'banner_asra_ice',    hem: 'pointed',     fringe: true  },
    { x:   4.8, z: -9.4, key: 'banner_asra_combat', hem: 'pointed',     fringe: true  },
    { x:   9.2, z: -9.4, key: 'banner_asra_dorm',   hem: 'straight',    fringe: false },
    { x:  14.2, z: -9.4, key: 'banner_asra_water',  hem: 'swallowtail', fringe: true  },
    { x:  19.2, z: -9.4, key: 'banner_asra_ice',    hem: 'pointed',     fringe: true  },
  ];
  const pierBracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.22, 8));
  pierBracketArmGeo.rotateX(Math.PI * 0.5);

  pillarFacultySpecs.forEach((ps, idx) => {
    const cg = new THREE.Group();
    cg.position.set(ps.x, 0, ps.z);

    if (typeof H.createGothicClusteredPier === 'function') {
      // 显式 bandCount: 0 收敛二楼回廊后方立柱突兀的白色扁圆腰环，消除低仰角“浮空小盘”错觉，由 near.js 贴合二层楼板的收束金环衔接
      const pier = H.createGothicClusteredPier(tracker, {
        height: 10.9,
        coreR: 0.44,
        color: 0xeef4fd,
        trimColor: 0xe1ecfa,
        goldColor: 0xe6c36b,
        goldAccents: true,
        bandCount: 0,
        withShadow: false,
      });
      cg.add(pier);
    } else {
      const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.44, 10.8, 16)), marbleStageMat);
      shaft.position.y = 5.4;
      cg.add(shaft);
    }

    if (typeof H.createHeraldicBannerMesh === 'function') {
      const fBanner = tuneBannerVelvetGlow(H.createHeraldicBannerMesh(tracker, {
        textureKey: ps.key,
        width: 0.96,
        height: 1.85,
        hemStyle: ps.hem,
        pleats: 3,
        foldDepth: 0.048,
        withRod: true,
        withFringe: ps.fringe,
        withBrackets: true,
        goldColor: 0xe2bc62,
        anchor: 'top',
      }), 0.14);
      // 顶杆抬高至 y=9.45、旗高 1.85m（底摆 y=7.60 高出二层包厢椅背 1.18m，摆动 0 穿椅背且避让上方吊灯！）
      fBanner.position.set(0, 9.45, 0.68);
      cg.add(fBanner);

      // 柱面铆接锻金支臂（牢牢衔接挂杆背面至簇柱前壁 z=+0.48）
      [-0.36, 0.36].forEach((bx) => {
        const arm = new THREE.Mesh(pierBracketArmGeo, goldMat);
        arm.position.set(bx, 9.482, 0.56);
        cg.add(arm);
      });
      heraldicBanners.push({ handle: fBanner, phase: idx * 0.85 + 0.4, draftScale: 0.72, baseEmissive: 0.14, isGrand: false });
    }

    group.add(cg);
  });

  // 2.5 皇家礼堂雕花管风琴音管阵（外移至 ±20.62 净跨壁龛内、宽 1.56m，彻底避让 ±19.2 主簇柱与 ±21.75 侧墙！）
  const organPipesMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c36c,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x6e4f18),
    emissiveIntensity: 0.18,
    roughness: 0.26,
    metalness: 0.84,
    envMapIntensity: 1.42,
  }));
  const organCorbelGeo = tracker.geo(new THREE.ConeGeometry(0.14, 0.42, 6));
  organCorbelGeo.rotateX(Math.PI);
  [-20.62, 20.62].forEach((ox) => {
    const og = new THREE.Group();
    og.position.set(ox, 6.20, -9.95);
    const chestGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(1.56, 0.56, 0.56)), {
      shadowColor: 0x221208,
      bottomBand: 0.34,
      bottomStrength: 0.26,
      downwardStrength: 0.22,
    });
    const chest = new THREE.Mesh(chestGeo, walnutAoMat);
    const chestMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.08, 0.64)), goldMat);
    chestMolding.position.y = 0.28;
    const chestBaseTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.06, 0.52)), goldMat);
    chestBaseTrim.position.y = -0.28;
    const retainBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.065, 0.08)), goldMat);
    retainBar.position.set(0, 1.58, 0.16);
    const backFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 2.35, 0.10)), walnutAoMat);
    backFrame.position.set(0, 1.46, -0.18);
    og.add(chest, chestMolding, chestBaseTrim, retainBar, backFrame);
    // 两侧雕花承重牛腿与框柱
    [-0.64, 0.64].forEach((sx) => {
      const corb = new THREE.Mesh(organCorbelGeo, walnutAoMat);
      corb.position.set(sx, -0.48, 0.02);
      const stile = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 2.45, 10)), walnutAoMat);
      stile.position.set(sx * 1.12, 1.50, 0.12);
      const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.078, 0)), goldMat);
      fin.scale.set(0.85, 1.45, 0.85);
      fin.position.set(sx * 1.12, 2.82, 0.12);
      og.add(corb, stile, fin);
    });
    // 9 支锥形管脚阶梯鎏金风琴音管
    for (let i = -4; i <= 4; i++) {
      const h = 2.85 - Math.abs(i) * 0.28;
      const r = 0.056 - Math.abs(i) * 0.003;
      const px = i * 0.155;
      const foot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(r, 0.34, 10)), organPipesMat);
      foot.rotation.x = Math.PI;
      foot.position.set(px, 0.48, 0.06);
      const pipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r, r * 0.94, h - 0.34, 10)), organPipesMat);
      pipe.position.set(px, 0.65 + (h - 0.34) * 0.5, 0.06);
      const lip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r * 1.06, 0.010, 6, 12)), goldMat);
      lip.rotation.x = Math.PI * 0.5;
      lip.position.set(px, 0.65, 0.06);
      og.add(foot, pipe, lip);
    }
    group.add(og);
  });

  // 2.6 4 盏璀璨 3A 锻金 Fresnel 冰晶大教堂吊灯（上抬微前移且收窄外侧半径，完整避让院系柱旗皇冠与前景蓝绒垂幔！）
  const chandelierSpecs = [
    { x: -8.20, y: 9.65, r: 1.16 },
    { x: -4.55, y: 9.72, r: 1.24 },
    { x:  4.55, y: 9.72, r: 1.24 },
    { x:  8.20, y: 9.65, r: 1.16 },
  ];
  const chandelierXs = chandelierSpecs.map((s) => s.x);
  const chandelierZ = -1.65;
  const chandeliers = [];
  // 棱面双锥切割水晶吊坠（取代光滑圆胖水滴，呈现大教堂多面钻石折射锋芒！）
  const crystalPendantGeo = tracker.geo(new THREE.OctahedronGeometry(0.076, 0));
  crystalPendantGeo.scale(0.66, 2.02, 0.66);
  // 大教堂中心巨型八面切割冰晶主吊坠（直呼应 auditorium.jpg 璀璨发光蓝晶吊灯主核！）
  const masterCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  masterCrystalGeo.scale(0.76, 1.54, 0.76);
  const innerFacetCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.135, 0));
  const chAoOpts = { shadowColor: 0x6b5336, bottomBand: 0.22, bottomStrength: 0.18, topBand: 0.10, topStrength: 0.10, downwardStrength: 0.18 };
  const clawCrownGeo = bakeCavityAO(tracker.geo(new THREE.TorusGeometry(0.135, 0.019, 8, 22)), chAoOpts);
  const pinWireGeo = bakeCavityAO(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 6)), chAoOpts);
  const centralDropRodGeo = bakeCavityAO(tracker.geo(new THREE.CylinderGeometry(0.020, 0.015, 0.68, 10)), chAoOpts);

  // 保留给水晶墨水瓶与内部冰晶辉核的清透高折射冰蓝材质
  const chandelierCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.42,
    roughness: 0.06,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.78,
  }));
  const chandelierCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc8f0ff,
    emissive: 0x389bff,
    emissiveIntensity: 0.72,
    roughness: 0.05,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));

  const makeChandelier = typeof H.createCrystalChandelier === 'function'
    ? H.createCrystalChandelier
    : H.createChandelier;

  chandelierSpecs.forEach((spec, idx) => {
    const cx = spec.x;
    const chR = spec.r;
    const sc = chR / 1.54;
    const ch = makeChandelier(tracker, { radius: chR, candles: 10, withLight: true });
    ch.group.position.set(cx, spec.y, chandelierZ);
    const chGoldMat = (hasCavityAO && ch.goldMat) ? ch.goldMat : goldMat;
    const chFresnelMat = ch.crystalMat || chandelierCrystalMat;

    // 悬垂第二、第三层锻金雕花天球细环 + 实体黄铜中轴连接杆（按半径等比严密焊连，0 悬空部件！）
    const dropRod = new THREE.Mesh(centralDropRodGeo, chGoldMat);
    dropRod.position.y = -0.76;
    const r2Rad = 0.98 * sc;
    const r3Rad = 0.48 * sc;
    const r2 = new THREE.Mesh(bakeCavityAO(tracker.geo(new THREE.TorusGeometry(r2Rad, 0.026, 10, 36)), chAoOpts), chGoldMat);
    r2.rotation.x = Math.PI * 0.5;
    r2.position.y = -0.48;
    const r3 = new THREE.Mesh(bakeCavityAO(tracker.geo(new THREE.TorusGeometry(r3Rad, 0.022, 8, 28)), chAoOpts), chGoldMat);
    r3.rotation.x = Math.PI * 0.5;
    r3.position.y = -0.86;
    ch.group.add(dropRod, r2, r3);

    // 4 根斜向锻金拉杆稳固锚连外环、r2、r3
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * (chR - 0.03), -0.02, sa * (chR - 0.03)),
        new THREE.Vector3(ca * r2Rad, -0.48, sa * r2Rad),
        new THREE.Vector3(ca * r3Rad, -0.86, sa * r3Rad),
        new THREE.Vector3(ca * 0.07, -0.96, sa * 0.07),
      ]);
      const strutGeo = bakeCavityAO(tracker.geo(new THREE.TubeGeometry(strutCurve, 12, 0.013, 6, false)), chAoOpts);
      ch.group.add(new THREE.Mesh(strutGeo, chGoldMat));
    }

    // 外圈 10 枚 + 内圈 6 枚实针悬挂的 Fresnel 棱面切冰晶吊坠
    const outerPendR = chR * 0.95;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.15;
      const px = Math.cos(a) * outerPendR;
      const pz = Math.sin(a) * outerPendR;
      const pin = new THREE.Mesh(pinWireGeo, chGoldMat);
      pin.position.set(px, -0.09, pz);
      const pend = new THREE.Mesh(crystalPendantGeo, chFresnelMat);
      pend.position.set(px, -0.31, pz);
      pend.rotation.y = a;
      ch.group.add(pin, pend);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * (r2Rad * 0.98);
      const pz = Math.sin(a) * (r2Rad * 0.98);
      const pin = new THREE.Mesh(pinWireGeo, chGoldMat);
      pin.position.set(px, -0.55, pz);
      const pend = new THREE.Mesh(crystalPendantGeo, chFresnelMat);
      pend.position.set(px, -0.75, pz);
      pend.rotation.y = a;
      pend.scale.setScalar(0.88);
      ch.group.add(pin, pend);
    }

    // 底部大教堂巨型 Fresnel 冰晶棱面主吊坠 + 璀璨蓝辉内芯 + 6 瓣锻金卷爪冠座
    const core = new THREE.Group();
    core.position.y = -1.14;
    const masterGem = new THREE.Mesh(masterCrystalGeo, chFresnelMat);
    masterGem.renderOrder = 3;
    const innerCore = new THREE.Mesh(innerFacetCoreGeo, chandelierCoreMat);
    innerCore.scale.set(0.72, 1.50, 0.72);
    const clawCrown = new THREE.Mesh(clawCrownGeo, chGoldMat);
    clawCrown.rotation.x = Math.PI * 0.5;
    clawCrown.position.y = 0.20;
    core.add(masterGem, innerCore, clawCrown);
    for (let c = 0; c < 6; c++) {
      const a = (c / 6) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const clawCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.04, 0.28, sa * 0.04),
        new THREE.Vector3(ca * 0.15, 0.15, sa * 0.15),
        new THREE.Vector3(ca * 0.20, -0.02, sa * 0.20),
        new THREE.Vector3(ca * 0.15, -0.16, sa * 0.15),
      ]);
      const clawGeo = bakeCavityAO(tracker.geo(new THREE.TubeGeometry(clawCurve, 10, 0.012, 6, false)), chAoOpts);
      core.add(new THREE.Mesh(clawGeo, chGoldMat));
    }
    ch.group.add(core);

    const haloWarmMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xf7c96e,
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const haloWarm = new THREE.Sprite(haloWarmMat);
    haloWarm.position.y = -0.26;
    haloWarm.scale.set(2.2, 2.2, 1);
    ch.group.add(haloWarm);

    const haloIceMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0x4ca8ff,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const haloIce = new THREE.Sprite(haloIceMat);
    haloIce.position.y = -1.14;
    haloIce.scale.set(1.45, 1.45, 1);
    ch.group.add(haloIce);

    group.add(ch.group);
    chandeliers.push({ handle: ch, core, haloWarmMat, haloIceMat, x: cx, phase: idx * 1.25 });
  });

  // 2.7 高台两侧 4 座雕花镂空香槟金圣火盆（外侧 2 座稳落地板 y=0 距圆阶净空 0.37m，内侧 2 座齐平落于高台大理石面 y=0.84，严丝合缝零穿阶、零基座黑缝！）
  const brazierFlames = [];
  const brazierSpecs = [
    { x: -4.25, y: 0.00, z: -4.25, stemScale: 1.00, baseScale: 1.00 },
    { x: -2.95, y: 0.84, z: -5.15, stemScale: 0.78, baseScale: 0.88 },
    { x:  2.95, y: 0.84, z: -5.15, stemScale: 0.78, baseScale: 0.88 },
    { x:  4.25, y: 0.00, z: -4.25, stemScale: 1.00, baseScale: 1.00 },
  ];
  // 高细分车制曲线柱础与凹槽香槟金火盆立柱
  const brazierPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.40, 0.0),
    new THREE.Vector2(0.38, 0.10),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.11, 0.56),
    new THREE.Vector2(0.075, 1.32),
    new THREE.Vector2(0.115, 1.46),
    new THREE.Vector2(0.072, 1.62),
    new THREE.Vector2(0.095, 2.12),
    new THREE.Vector2(0.20, 2.24),
    new THREE.Vector2(0.002, 2.26),
  ], 18));
  const brazierBaseOctGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.16, 8));
  const brazierCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.20, 0.02),
    new THREE.Vector2(0.29, 0.12),
    new THREE.Vector2(0.34, 0.22),
    new THREE.Vector2(0.29, 0.22),
    new THREE.Vector2(0.21, 0.11),
    new THREE.Vector2(0.002, 0.08),
  ], 18));
  const brazierTopRimGeo = tracker.geo(new THREE.TorusGeometry(0.37, 0.024, 10, 24));
  const brazierEmberBedGeo = tracker.geo(new THREE.CylinderGeometry(0.26, 0.18, 0.08, 14));
  const brazierEmberBedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f2414,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.78,
    roughness: 0.72,
  }));

  // 多层透明渐变弧弯火舌卡片材质（柔和暖金 + 清透浅金，绝无白大蒜头实心块！）
  const flameCardGeo = tracker.geo(new THREE.PlaneGeometry(0.56, 0.82, 4, 8));
  flameCardGeo.translate(0, 0.40, 0);
  const fCardPos = flameCardGeo.attributes.position;
  for (let i = 0; i < fCardPos.count; i++) {
    const fy = fCardPos.getY(i);
    const t = fy / 0.82;
    fCardPos.setZ(i, Math.sin(t * Math.PI * 1.4) * 0.045);
  }
  fCardPos.needsUpdate = true;
  flameCardGeo.computeVertexNormals();

  const flameTongueOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(stylizedFlameTex ? { map: stylizedFlameTex } : {}),
    color: 0xffc86b,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const flameTongueInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(stylizedFlameTex ? { map: stylizedFlameTex } : {}),
    color: 0xfff0b8,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  // 4 座圣火盆共享上升星火余烬微粒池（每座 12 粒，共 48 粒零 GC 动态上升！）
  const sparkPerBrazier = 12;
  const brazierSparkCount = brazierSpecs.length * sparkPerBrazier;
  const bSparkPos = new Float32Array(brazierSparkCount * 3);
  const bSparkCol = new Float32Array(brazierSparkCount * 3);
  const bSparkMeta = [];
  const sparkGoldC = new THREE.Color(0xfde68a);
  const sparkAmberC = new THREE.Color(0xffa94d);
  const sparkIceC = new THREE.Color(0xbce7ff);
  const brazierBaseCollarGeo = tracker.geo(new THREE.TorusGeometry(0.39, 0.024, 10, 24));

  brazierSpecs.forEach((bs, idx) => {
    const { x: bx, y: by, z: bz, stemScale, baseScale } = bs;
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);

    // 八角大理石基座齐平咬地 + 鎏金压环严密焊连黄铜柱脚（0 悬空黑缝、0 Z-fighting！）
    const octBase = new THREE.Mesh(brazierBaseOctGeo, marbleStageMat);
    octBase.scale.set(baseScale, 1.0, baseScale);
    octBase.position.y = 0.08;
    octBase.receiveShadow = true;
    const baseCollar = new THREE.Mesh(brazierBaseCollarGeo, goldMat);
    baseCollar.rotation.x = Math.PI * 0.5;
    baseCollar.scale.set(baseScale, baseScale, 1.0);
    baseCollar.position.y = 0.162;

    const ped = new THREE.Mesh(brazierPedestalGeo, goldMat);
    ped.scale.set(baseScale, stemScale, baseScale);
    ped.position.y = 0.160;
    ped.castShadow = true;

    const cupBaseLocalY = 0.160 + 2.22 * stemScale;

    // 雕花镂空香槟金圣火盆钵（底碗 + 8 根弯曲雕花镂空金肋 + 顶部花边鎏金环圈 + 炭晶火床）
    const cup = new THREE.Mesh(brazierCupGeo, bronzeMat);
    cup.position.y = cupBaseLocalY;
    const topRim = new THREE.Mesh(brazierTopRimGeo, goldMat);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = cupBaseLocalY + 0.36;
    const midRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.016, 8, 22)), goldMat);
    midRim.rotation.x = Math.PI * 0.5;
    midRim.position.y = cupBaseLocalY + 0.18;
    const emberBed = new THREE.Mesh(brazierEmberBedGeo, brazierEmberBedMat);
    emberBed.position.y = cupBaseLocalY + 0.14;
    bg.add(octBase, baseCollar, ped, cup, topRim, midRim, emberBed);

    // 8 根雕花镂空花瓣金肋连接盆底与盆沿
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.21, cupBaseLocalY + 0.02, sa * 0.21),
        new THREE.Vector3(ca * 0.35, cupBaseLocalY + 0.16, sa * 0.35),
        new THREE.Vector3(ca * 0.37, cupBaseLocalY + 0.36, sa * 0.37),
        new THREE.Vector3(ca * 0.42, cupBaseLocalY + 0.43, sa * 0.42),
      ]);
      bg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 10, 0.015, 6, false)), goldMat));
    }

    // 多层透明渐变交叉动态火舌（2 层外焰 + 2 层内焰交叉 45°，任何视角丰盈通透！）
    const flameRig = new THREE.Group();
    flameRig.position.y = cupBaseLocalY + 0.16;
    const tongues = [];
    for (let t = 0; t < 4; t++) {
      const isInner = t >= 2;
      const m = new THREE.Mesh(flameCardGeo, isInner ? flameTongueInnerMat : flameTongueOuterMat);
      m.rotation.y = (t * Math.PI) / 4 + idx * 0.35;
      if (isInner) {
        m.scale.set(0.72, 0.84, 0.72);
        m.position.y = 0.02;
      }
      flameRig.add(m);
      tongues.push({ mesh: m, isInner, offset: t * 1.15 });
    }
    bg.add(flameRig);

    const fHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffb85c,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const fHalo = new THREE.Sprite(fHaloMat);
    fHalo.position.y = cupBaseLocalY + 0.50;
    fHalo.scale.set(1.45, 1.45, 1);
    bg.add(fHalo);

    group.add(bg);
    brazierFlames.push({ flameRig, tongues, fHaloMat, phase: idx * 1.65 });

    // 注册该座圣火盆的 12 粒上升星火微粒（精确绑定各自火床世界高度！）
    const sparkBaseWorldY = by + cupBaseLocalY + 0.26;
    for (let k = 0; k < sparkPerBrazier; k++) {
      const gi = idx * sparkPerBrazier + k;
      const ang = (k / sparkPerBrazier) * Math.PI * 2 + idx * 0.9;
      const rad = 0.04 + (k % 4) * 0.055;
      const h0 = (k / sparkPerBrazier) * 1.25;
      bSparkPos[gi * 3] = bx + Math.cos(ang) * rad;
      bSparkPos[gi * 3 + 1] = sparkBaseWorldY + h0;
      bSparkPos[gi * 3 + 2] = bz + Math.sin(ang) * rad;
      const c = k % 5 === 0 ? sparkIceC : (k % 2 === 0 ? sparkGoldC : sparkAmberC);
      bSparkCol[gi * 3] = c.r;
      bSparkCol[gi * 3 + 1] = c.g;
      bSparkCol[gi * 3 + 2] = c.b;
      bSparkMeta.push({ bx, bz, baseY: sparkBaseWorldY, ang, rad, h: h0, vy: 0.55 + (k % 4) * 0.18, swirl: 1.4 + (k % 3) * 0.45 });
    }
  });

  const brazierSparkGeo = tracker.geo(new THREE.BufferGeometry());
  brazierSparkGeo.setAttribute('position', new THREE.BufferAttribute(bSparkPos, 3));
  brazierSparkGeo.setAttribute('color', new THREE.BufferAttribute(bSparkCol, 3));
  const brazierSparkMat = tracker.mat(new THREE.PointsMaterial({
    size: 0.14,
    map: worldTex.glowDisc(),
    vertexColors: true,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const brazierSparkPoints = new THREE.Points(brazierSparkGeo, brazierSparkMat);
  group.add(brazierSparkPoints);

  // 2.8 高台阶梯两侧精雕雪瓷鎏金回纹花瓮与垂钟北极铃兰花艺（错开建校星典，彻底释放高台左翼呼吸空间！）
  [-3.55, 3.55].forEach((vx, idx) => {
    const vg = buildBaroqueUrnWithBouquet({ scale: 0.84, seed: 31 + idx * 13, branchCount: 7 });
    vg.position.set(vx, 0, -2.90);
    group.add(vg);
  });

  // 2.9 荣誉名录雕花读经台配真羽片羽毛笔（置于 x = 5.75, z = -2.15，台高 1.12m 契合 1.65m 主角阅读高度）
  const honorGroup = new THREE.Group();
  honorGroup.position.set(5.75, 0, -2.15);
  group.add(honorGroup);

  // 八角雪瓷雕花阶梯台座 + 车制曲线雕花胡桃木金箍立柱
  const honorStandGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.52, 0.0),
    new THREE.Vector2(0.50, 0.10),
    new THREE.Vector2(0.40, 0.17),
    new THREE.Vector2(0.30, 0.25),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.155, 0.74),
    new THREE.Vector2(0.23, 0.86),
    new THREE.Vector2(0.31, 0.96),
    new THREE.Vector2(0.002, 0.98),
  ], 12));
  const honorBaseOct = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.62, 0.13, 8)), marbleStageMat);
  honorBaseOct.position.y = 0.065;
  const honorColumn = new THREE.Mesh(honorStandGeo, walnutMat);
  honorColumn.position.y = 0.11;
  honorColumn.castShadow = true;
  const honorCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.195, 0.022, 8, 22)), goldMat);
  honorCollar.rotation.x = Math.PI * 0.5;
  honorCollar.position.y = 0.62;
  const honorBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.020, 8, 24)), goldMat);
  honorBaseRing.rotation.x = Math.PI * 0.5;
  honorBaseRing.position.y = 0.22;
  honorGroup.add(honorBaseOct, honorColumn, honorCollar, honorBaseRing);

  // 倾斜雕花读经台面（y=1.12m）+ 黄铜卷边托挡 + 两侧优雅流线雕花支托
  const honorDeskGroup = new THREE.Group();
  honorDeskGroup.position.set(0, 1.12, 0.04);
  honorDeskGroup.rotation.x = 0.30;
  const honorDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.08, 0.82)), walnutMat);
  const honorDeskInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.02, 0.70)), royalEnamelMat);
  honorDeskInlay.position.y = 0.042;
  const honorDeskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.048, 0.055)), goldMat);
  honorDeskLip.position.set(0, 0.052, 0.39);
  honorDeskGroup.add(honorDesk, honorDeskInlay, honorDeskLip);

  // 翻开的微拱鎏金名册实体（使用定制 CanvasTexture #2）
  const honorBookMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: honorRollTex || worldTex.damaskWallpaper('#f8f0dc', '#b48a3e'),
    emissive: new THREE.Color(0xfde68a),
    emissiveIntensity: 0.08,
    roughness: 0.52,
    side: THREE.DoubleSide,
  }));
  const honorBookCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.045, 0.62)), royalEnamelMat);
  honorBookCover.position.set(-0.08, 0.068, 0.01);
  const honorPageGeo = tracker.geo(new THREE.PlaneGeometry(0.84, 0.58, 18, 4));
  honorPageGeo.rotateX(-Math.PI * 0.5);
  const hpp = honorPageGeo.attributes.position;
  for (let i = 0; i < hpp.count; i++) {
    const px = hpp.getX(i);
    const t = Math.abs(px) / 0.42;
    hpp.setY(i, 0.092 + Math.sin(t * Math.PI) * 0.032 + t * 0.008);
  }
  hpp.needsUpdate = true;
  honorPageGeo.computeVertexNormals();
  const honorBook = new THREE.Mesh(honorPageGeo, honorBookMat);
  honorBook.position.set(-0.08, 0.0, 0.01);
  honorDeskGroup.add(honorBookCover, honorBook);

  // 书台右侧精雕水晶黄铜墨水瓶 + 整齐摆放的 1 张精致鎏金火漆请柬（零散落地面！）
  const inkwellBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.075, 0.075, 10)), chandelierCrystalMat);
  inkwellBase.position.set(0.46, 0.08, -0.14);
  const inkwellCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.048, 0.025, 10)), goldMat);
  inkwellCollar.position.set(0.46, 0.125, -0.14);
  const inviteCard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.22, 0.008, 0.15)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.65 }))
  );
  inviteCard.position.set(0.44, 0.058, 0.18);
  inviteCard.rotation.y = -0.16;
  const inviteTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.009, 0.018)), goldMat);
  inviteTrim.position.set(0.44, 0.060, 0.12);
  inviteTrim.rotation.y = -0.16;
  const inviteSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.010, 12)), royalEnamelMat);
  inviteSeal.position.set(0.46, 0.063, 0.20);
  honorDeskGroup.add(inkwellBase, inkwellCollar, inviteCard, inviteTrim, inviteSeal);
  honorGroup.add(honorDeskGroup);

  // 真羽片悬浮魔导羽毛笔（弯曲象牙羽轴 + 带细腻羽枝与缺口的立体弧弯真羽片 + 雕花金笔尖！）
  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.46, 1.38, -0.02);
  const rachisCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.14, 0),
    new THREE.Vector3(0.01, 0.02, 0.01),
    new THREE.Vector3(0.04, 0.22, 0.03),
    new THREE.Vector3(0.10, 0.42, 0.06),
  ]);
  const rachisMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(rachisCurve, 12, 0.006, 6, false)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.42 }))
  );
  const vaneGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.42, 6, 12));
  vaneGeo.translate(0.03, 0.24, 0.02);
  const vPosQ = vaneGeo.attributes.position;
  for (let i = 0; i < vPosQ.count; i++) {
    const qy = vPosQ.getY(i);
    const t = THREE.MathUtils.clamp((qy - 0.03) / 0.42, 0, 1);
    vPosQ.setX(i, vPosQ.getX(i) + t * t * 0.08);
    vPosQ.setZ(i, vPosQ.getZ(i) + Math.sin(t * Math.PI) * 0.035);
  }
  vPosQ.needsUpdate = true;
  vaneGeo.computeVertexNormals();
  const vaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(featherQuillTex ? { map: featherQuillTex } : {}),
    color: 0xffffff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.22,
    transparent: true,
    alphaTest: 0.18,
    roughness: 0.46,
    side: THREE.DoubleSide,
  }));
  const vaneMesh = new THREE.Mesh(vaneGeo, vaneMat);
  const quillSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.008, 0.09, 10)), goldMat);
  quillSleeve.position.y = -0.12;
  const quillNib = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.010, 0.075, 8)), goldMat);
  quillNib.rotation.x = Math.PI;
  quillNib.position.y = -0.19;
  quillGroup.add(rachisMesh, vaneMesh, quillSleeve, quillNib);
  quillGroup.rotation.z = -0.28;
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
  honorGlow.position.set(0, 1.52, 0.08);
  honorGlow.scale.set(2.2, 1.8, 1);
  honorGroup.add(honorGlow);

  // 2.10 英雄级 200 件精密机械钟表浑天仪控制台（(-6.35, -1.35) · 对标 reference_prop_precision_orrery.jpg）：
  //      多阶枪灰 #232D3F + 机加工钢 #8C95A4 + 拉丝仿古黄铜 #C2A054 圆盘底台 + 16 枚周边倒角六角螺栓；
  //      3 枚精确分度圆相切啮合渐开线直齿轮（ExtrudeGeometry 倒角 + 圆形减重孔，实时反向精准啮合）；
  //      4 层仿古黄铜/发蓝钢交替倒角环面云台（120 枚径向刻度凸齿 + 凸出柱轴销）+ 弯曲发蓝钢 U 形托架；
  //      暖金微光太阳球（emissiveIntensity: 0.55）嵌于深金属测地二十面体线框笼 + 3 道细丝轨道环与黄铜行星！
  const leverStand = new THREE.Group();
  leverStand.name = 'auditorium_hero_precision_orrery';
  leverStand.position.set(-6.35, 0, -1.35);
  group.add(leverStand);

  const orreryGunmetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c3a52,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x142646),
    emissiveIntensity: 0.20,
    roughness: 0.30,
    metalness: 0.82,
    envMapIntensity: 1.62,
  }));
  const orreryBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x31496e,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x1b3a6e),
    emissiveIntensity: 0.25,
    roughness: 0.24,
    metalness: 0.85,
    envMapIntensity: 1.74,
  }));
  const orrerySteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa6b8,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.18, 0.18) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x283448),
    emissiveIntensity: 0.16,
    roughness: 0.23,
    metalness: 0.84,
    envMapIntensity: 1.60,
  }));
  const orreryBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4b262,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.20, 0.20) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x5c4215),
    emissiveIntensity: 0.22,
    roughness: 0.25,
    metalness: 0.82,
    envMapIntensity: 1.55,
  }));
  const orreryBrassDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb69044,
    ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    emissive: new THREE.Color(0x5c4215),
    emissiveIntensity: 0.18,
    roughness: 0.29,
    metalness: 0.82,
    envMapIntensity: 1.42,
  }));
  const orreryCageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263348,
    emissive: new THREE.Color(0x101828),
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.85,
    envMapIntensity: 1.40,
  }));
  const orrerySunCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbe5a2,
    emissive: new THREE.Color(0xf6c453),
    emissiveIntensity: 0.56,
    roughness: 0.24,
    metalness: 0.18,
  }));

  // (a) 建筑承托八角基座（y = 0.00..0.96，石材基座 + 枪灰金属束箍 + 仿古黄铜竖棱，与礼堂地坪严丝合缝）
  const consoleBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.40, 0.09),
    new THREE.Vector2(0.33, 0.16),
    new THREE.Vector2(0.25, 0.24),
    new THREE.Vector2(0.205, 0.35),
    new THREE.Vector2(0.195, 0.58),
    new THREE.Vector2(0.205, 0.78),
    new THREE.Vector2(0.26, 0.87),
    new THREE.Vector2(0.36, 0.93),
    new THREE.Vector2(0.42, 0.96),
    new THREE.Vector2(0.002, 0.96),
  ], 8));
  consoleBaseGeo.rotateY(Math.PI / 8);
  const consoleBase = new THREE.Mesh(consoleBaseGeo, porcelainAoMat);
  leverStand.add(consoleBase);

  const consoleGunmetalBaseCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.43, 0.44, 0.048, 8)),
    orreryGunmetalMat
  );
  consoleGunmetalBaseCollar.rotation.y = Math.PI / 8;
  consoleGunmetalBaseCollar.position.y = 0.024;
  const consoleBlueBelt = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.208, 0.210, 0.30, 8)),
    orreryGunmetalMat
  );
  consoleBlueBelt.rotation.y = Math.PI / 8;
  consoleBlueBelt.position.y = 0.56;
  leverStand.add(consoleGunmetalBaseCollar, consoleBlueBelt);

  const consoleFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.44, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rib = new THREE.Mesh(consoleFluteGeo, orreryBrassMat);
    rib.position.set(Math.cos(a) * 0.216, 0.56, Math.sin(a) * 0.216);
    leverStand.add(rib);
  }
  [
    { y: 0.15, r: 0.35, mat: orreryBrassMat },
    { y: 0.40, r: 0.222, mat: orrerySteelMat },
    { y: 0.72, r: 0.222, mat: orrerySteelMat },
    { y: 0.94, r: 0.415, mat: orreryBrassMat },
  ].forEach((rg) => {
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rg.r, 0.016, 10, 32)), rg.mat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = rg.y;
    leverStand.add(ring);
  });

  // (b) 精密机械多阶圆形底台（暗枪灰 #232D3F + 机加工钢 #8C95A4 + 拉丝仿古黄铜 #C2A054 + 16 枚倒角六角螺栓）
  const consoleHead = new THREE.Group();
  consoleHead.position.set(0, 0.98, 0);
  consoleHead.rotation.x = 0.14;
  leverStand.add(consoleHead);

  // 阶梯 1：暗枪灰倒角主底座圆鼓
  const deckGunmetalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.052),
    new THREE.Vector2(0.558, -0.052),
    new THREE.Vector2(0.565, -0.024),
    new THREE.Vector2(0.550, 0.008),
    new THREE.Vector2(0.532, 0.018),
    new THREE.Vector2(0.002, 0.018),
  ], 48));
  const deckGunmetal = new THREE.Mesh(deckGunmetalGeo, orreryGunmetalMat);

  // 阶梯 2：机加工精钢斜倒角法兰盘（螺栓安装环面）
  const deckSteelGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.016),
    new THREE.Vector2(0.526, 0.016),
    new THREE.Vector2(0.522, 0.032),
    new THREE.Vector2(0.504, 0.044),
    new THREE.Vector2(0.450, 0.044),
    new THREE.Vector2(0.442, 0.038),
    new THREE.Vector2(0.002, 0.038),
  ], 48));
  const deckSteel = new THREE.Mesh(deckSteelGeo, orrerySteelMat);

  // 阶梯 3：拉丝仿古黄铜主齿轮甲板 + 同心钢饰线 + 微雕星盘底纹
  const deckBrassGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.038),
    new THREE.Vector2(0.442, 0.038),
    new THREE.Vector2(0.436, 0.056),
    new THREE.Vector2(0.422, 0.066),
    new THREE.Vector2(0.002, 0.066),
  ], 48));
  const deckBrass = new THREE.Mesh(deckBrassGeo, orreryBrassMat);

  const deckSteelBead = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.436, 0.0085, 10, 56)),
    orrerySteelMat
  );
  deckSteelBead.rotation.x = Math.PI * 0.5;
  deckSteelBead.position.y = 0.062;

  const deckDialInlay = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.365, 0.365, 0.005, 40)),
    tracker.mat(new THREE.MeshStandardMaterial({
      ...(astrolabeDialTex ? { map: astrolabeDialTex, emissiveMap: astrolabeDialTex } : { color: 0x1c2b48 }),
      color: 0xd4be88,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.16,
      roughness: 0.32,
      metalness: 0.58,
    }))
  );
  deckDialInlay.position.y = 0.066;
  consoleHead.add(deckGunmetal, deckSteel, deckBrass, deckSteelBead, deckDialInlay);

  // 16 枚周边倒角六角螺栓 + 机加工钢垫片 + 沉孔内六角（InstancedMesh 高效实例化，32+ 零件！）
  {
    const boltCount = 16;
    const hexSh = new THREE.Shape();
    const hexR = 0.0175;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const hx = Math.cos(a) * hexR;
      const hy = Math.sin(a) * hexR;
      if (k === 0) hexSh.moveTo(hx, hy);
      else hexSh.lineTo(hx, hy);
    }
    hexSh.closePath();
    const hexBoltGeo = new THREE.ExtrudeGeometry(hexSh, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    hexBoltGeo.rotateX(-Math.PI * 0.5);
    tracker.geo(hexBoltGeo);
    const washerGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.025, 0.0045, 16));
    const dimpleGeo = tracker.geo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.003, 6));

    const boltInst = new THREE.InstancedMesh(hexBoltGeo, orreryBrassMat, boltCount);
    const washerInst = new THREE.InstancedMesh(washerGeo, orrerySteelMat, boltCount);
    const dimpleInst = new THREE.InstancedMesh(dimpleGeo, orreryGunmetalMat, boltCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < boltCount; i++) {
      const a = (i / boltCount) * Math.PI * 2;
      const bx = Math.cos(a) * 0.478;
      const bz = Math.sin(a) * 0.478;
      dummy.position.set(bx, 0.0465, bz);
      dummy.rotation.set(0, -a, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      washerInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, 0.049, bz);
      dummy.updateMatrix();
      boltInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, 0.0655, bz);
      dummy.updateMatrix();
      dimpleInst.setMatrixAt(i, dummy.matrix);
    }
    washerInst.instanceMatrix.needsUpdate = true;
    boltInst.instanceMatrix.needsUpdate = true;
    dimpleInst.instanceMatrix.needsUpdate = true;
    consoleHead.add(washerInst, boltInst, dimpleInst);
  }

  // (c) 3 枚精确分度圆相切啮合渐开线直齿轮（ExtrudeGeometry bevelEnabled: true + 圆形减重孔）
  //     统一模数 m = 0.022 -> Z1=20 (Rp=0.220), Z2=12 (Rp=0.132, D12=0.352), Z3=14 (Rp=0.154, D13=0.374)
  function createInvoluteSpurGearGeo({
    teeth = 20,
    mod = 0.022,
    depth = 0.024,
    boreR = 0.045,
    reliefCount = 6,
    reliefR = 0.036,
    reliefOrbit = 0.120,
  } = {}) {
    const rPitch = (mod * teeth) * 0.5;
    const rTip = rPitch + mod * 0.88;
    const rRoot = rPitch - mod * 1.12;
    const sh = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;
    // 齿 #0 严格以角度 0 为齿心对称展开（渐开线齿廓：齿根圆角 -> 分度圆侧翼 -> 渐缩齿顶）
    for (let i = 0; i < teeth; i++) {
      const cA = i * step;
      const aRootL = cA - step * 0.34;
      const aPitchL = cA - step * 0.25;
      const aTipL = cA - step * 0.14;
      const aTipR = cA + step * 0.14;
      const aPitchR = cA + step * 0.25;
      const aRootR = cA + step * 0.34;
      const aNextL = (i + 1) * step - step * 0.34;
      if (i === 0) sh.moveTo(Math.cos(aRootL) * rRoot, Math.sin(aRootL) * rRoot);
      else sh.lineTo(Math.cos(aRootL) * rRoot, Math.sin(aRootL) * rRoot);
      sh.lineTo(Math.cos(aPitchL) * rPitch, Math.sin(aPitchL) * rPitch);
      sh.lineTo(Math.cos(aTipL) * rTip, Math.sin(aTipL) * rTip);
      sh.lineTo(Math.cos(aTipR) * rTip, Math.sin(aTipR) * rTip);
      sh.lineTo(Math.cos(aPitchR) * rPitch, Math.sin(aPitchR) * rPitch);
      sh.lineTo(Math.cos(aRootR) * rRoot, Math.sin(aRootR) * rRoot);
      const aMidVal = (aRootR + aNextL) * 0.5;
      sh.lineTo(Math.cos(aMidVal) * rRoot, Math.sin(aMidVal) * rRoot);
    }
    sh.closePath();

    // 中心轴孔
    const boreHole = new THREE.Path();
    boreHole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    sh.holes.push(boreHole);

    // 轮辐圆形减重孔（清晰呈现精密钟表镂空工艺）
    for (let h = 0; h < reliefCount; h++) {
      const ha = (h / reliefCount) * Math.PI * 2;
      const hole = new THREE.Path();
      hole.absarc(Math.cos(ha) * reliefOrbit, Math.sin(ha) * reliefOrbit, reliefR, 0, Math.PI * 2, true);
      sh.holes.push(hole);
    }

    const geo = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.0045,
      bevelSize: 0.0036,
      bevelSegments: 2,
      curveSegments: 16,
    });
    geo.translate(0, 0, -depth * 0.5);
    geo.rotateX(-Math.PI * 0.5); // 烘焙至 XZ 水平面，rotation.y 即为精确绕竖轴角位移
    return tracker.geo(geo);
  }

  const gearMod = 0.022;
  const Z1 = 20;
  const Z2 = 12;
  const Z3 = 14;
  const Rp1 = gearMod * Z1 * 0.5; // 0.220
  const Rp2 = gearMod * Z2 * 0.5; // 0.132
  const Rp3 = gearMod * Z3 * 0.5; // 0.154
  const D12 = Rp1 + Rp2;          // 0.352 精确分度圆相切中心距
  const D13 = Rp1 + Rp3;          // 0.374 精确分度圆相切中心距
  const alpha2 = -2.26;           // 前左工位（直面镜头清晰可读）
  const alpha3 = -0.22;           // 前右工位（齿顶微探出钢法兰盘外缘，完美复刻参考图剪影）
  const g2X = D12 * Math.cos(alpha2);
  const g2Z = -D12 * Math.sin(alpha2);
  const g3X = D13 * Math.cos(alpha3);
  const g3Z = -D13 * Math.sin(alpha3);
  const phase2 = (alpha2 * (Z1 + Z2) + Math.PI * (Z2 - 1)) / Z2;
  const phase3 = (alpha3 * (Z1 + Z3) + Math.PI * (Z3 - 1)) / Z3;

  const gearY = 0.085;
  const gearMain = new THREE.Mesh(
    createInvoluteSpurGearGeo({ teeth: Z1, mod: gearMod, depth: 0.026, boreR: 0.056, reliefCount: 6, reliefR: 0.039, reliefOrbit: 0.126 }),
    orreryBrassMat
  );
  gearMain.position.set(0, gearY, 0);

  const gearLeft = new THREE.Mesh(
    createInvoluteSpurGearGeo({ teeth: Z2, mod: gearMod, depth: 0.023, boreR: 0.026, reliefCount: 5, reliefR: 0.019, reliefOrbit: 0.068 }),
    orreryBrassMat
  );
  gearLeft.position.set(g2X, gearY, g2Z);
  gearLeft.rotation.y = phase2;

  const gearRight = new THREE.Mesh(
    createInvoluteSpurGearGeo({ teeth: Z3, mod: gearMod, depth: 0.023, boreR: 0.030, reliefCount: 6, reliefR: 0.022, reliefOrbit: 0.084 }),
    orreryBrassDarkMat
  );
  gearRight.position.set(g3X, gearY, g3Z);
  gearRight.rotation.y = phase3;

  // 三枚齿轮的精密轴承套、机加工钢挡圈与顶紧螺栓帽
  const satBossGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 0.038, 18));
  const satPinGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.060, 14));
  const satCapGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.012, 6));
  [[g2X, g2Z], [g3X, g3Z]].forEach(([gx, gz]) => {
    const boss = new THREE.Mesh(satBossGeo, orreryGunmetalMat);
    boss.position.set(gx, 0.083, gz);
    const pin = new THREE.Mesh(satPinGeo, orrerySteelMat);
    pin.position.set(gx, 0.094, gz);
    const cap = new THREE.Mesh(satCapGeo, orreryBrassMat);
    cap.position.set(gx, 0.124, gz);
    consoleHead.add(boss, pin, cap);
  });

  consoleHead.add(gearMain, gearLeft, gearRight);
  const leverGears = [
    { mesh: gearMain,  ratio:  1.0,     baseAngle: 0 },
    { mesh: gearLeft,  ratio: -Z1 / Z2, baseAngle: phase2 },
    { mesh: gearRight, ratio: -Z1 / Z3, baseAngle: phase3 },
  ];

  // (d) 中央枪灰轴承塔 + 竖向极轴黄铜主轴 + 弯曲发蓝钢 U 形托架（0 悬空物理支撑！）
  const centerHubTower = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.046, 0.058, 0.22, 24)),
    orreryGunmetalMat
  );
  centerHubTower.position.set(0, 0.175, 0);
  const centerHubCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.062, 0.064, 0.022, 24)),
    orrerySteelMat
  );
  centerHubCollar.position.set(0, 0.104, 0);
  const polarSpindleRod = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.0115, 0.0125, 0.94, 14)),
    orreryBrassMat
  );
  polarSpindleRod.position.set(0, 0.54, 0);
  const polarFinialCap = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.021, 14, 12)),
    orreryBrassMat
  );
  polarFinialCap.position.set(0, 1.01, 0);

  // 标志性弯曲发蓝钢 U 形托架（内端实心锚入中央枪灰轴承塔 + 前侧优雅 U 弯越过主齿轮兜托外环 + 后侧子午弧臂实心锚入底台）
  const frontUCradleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.215, 0.030),
    new THREE.Vector3(0, 0.175, 0.140),
    new THREE.Vector3(0, 0.136, 0.265),
    new THREE.Vector3(0, 0.142, 0.345),
    new THREE.Vector3(0, 0.245, 0.416),
    new THREE.Vector3(0, 0.420, 0.432),
  ]);
  const frontUCradle = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(frontUCradleCurve, 30, 0.020, 12, false)),
    orreryBluedSteelMat
  );
  const frontCradleSocket = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.044, 14)),
    orrerySteelMat
  );
  frontCradleSocket.position.set(0, 0.425, 0.432);

  const rearMeridianCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.068, -0.34),
    new THREE.Vector3(0, 0.22, -0.455),
    new THREE.Vector3(0, 0.56, -0.455),
    new THREE.Vector3(0, 0.88, -0.32),
    new THREE.Vector3(0, 0.985, 0.0),
  ]);
  const rearMeridianArm = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(rearMeridianCurve, 32, 0.018, 12, false)),
    orreryBluedSteelMat
  );
  const rearMeridianFoot = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.038, 0.046, 0.034, 16)),
    orreryGunmetalMat
  );
  rearMeridianFoot.position.set(0, 0.078, -0.34);
  consoleHead.add(
    centerHubTower, centerHubCollar, polarSpindleRod, polarFinialCap,
    frontUCradle, frontCradleSocket, rearMeridianArm, rearMeridianFoot
  );

  // (e) 4 层仿古黄铜/发蓝钢交替倒角环面云台（120 枚径向刻度凸齿 + 凸出圆柱轴销与精密轴套）
  const orreryCorePivot = new THREE.Group();
  orreryCorePivot.position.set(0, 0.56, 0.0);
  consoleHead.add(orreryCorePivot);

  function buildGraduatedGimbalRing({
    rOut,
    rIn,
    depth,
    tickCount,
    ringMat,
    tickMat,
    axleMat,
    axleAxis = 'x',
    axleSpan = 0.056,
  }) {
    const g = new THREE.Group();
    const sh = new THREE.Shape();
    sh.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    sh.holes.push(hole);

    const ringGeo = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.0035,
      bevelSegments: 2,
      curveSegments: 56,
    });
    ringGeo.translate(0, 0, -depth * 0.5);
    const ringMesh = new THREE.Mesh(tracker.geo(ringGeo), ringMat);
    g.add(ringMesh);

    // 环外沿径向刻度凸齿（每 90° 加高主刻度，精准呈现参考图机械齿圈轮廓）
    const tickGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.009, depth * 0.78));
    const tickInst = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    const dObj = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const isMajor = i % Math.max(1, Math.round(tickCount / 4)) === 0;
      const lenScale = isMajor ? 1.55 : 1.0;
      const rTick = rOut + 0.006 * lenScale;
      dObj.position.set(Math.cos(a) * rTick, Math.sin(a) * rTick, 0);
      dObj.rotation.set(0, 0, a);
      dObj.scale.set(lenScale, isMajor ? 1.25 : 1.0, 1.0);
      dObj.updateMatrix();
      tickInst.setMatrixAt(i, dObj.matrix);
    }
    tickInst.instanceMatrix.needsUpdate = true;
    g.add(tickInst);

    // 成对凸出圆柱轴销 + 机加工钢轴承套（连接相邻正交云台环）
    const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.0115, 0.0115, axleSpan, 12));
    const collarGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, 0.014, 14));
    const rPin = rOut + axleSpan * 0.22;
    [-1, 1].forEach((sgn) => {
      const pin = new THREE.Mesh(pinGeo, axleMat);
      const collar = new THREE.Mesh(collarGeo, orrerySteelMat);
      if (axleAxis === 'x') {
        pin.rotation.z = Math.PI * 0.5;
        collar.rotation.z = Math.PI * 0.5;
        pin.position.set(sgn * rPin, 0, 0);
        collar.position.set(sgn * (rOut + 0.006), 0, 0);
      } else {
        pin.position.set(0, sgn * rPin, 0);
        collar.position.set(0, sgn * (rOut + 0.006), 0);
      }
      g.add(pin, collar);
    });

    return g;
  }

  // 外环 #1：拉丝仿古黄铜黄道大云台（36 枚刻度凸齿，承接 U 形发蓝钢托架与中环轴销）
  const gimbalOuterBrass = new THREE.Group();
  gimbalOuterBrass.rotation.set(Math.PI * 0.5 - 0.36, 0.14, 0.10);
  gimbalOuterBrass.add(buildGraduatedGimbalRing({
    rOut: 0.420,
    rIn: 0.372,
    depth: 0.028,
    tickCount: 36,
    ringMat: orreryBrassMat,
    tickMat: orreryBrassMat,
    axleMat: orrerySteelMat,
    axleAxis: 'x',
    axleSpan: 0.060,
  }));
  orreryCorePivot.add(gimbalOuterBrass);

  // 中外环 #2：暗发蓝钢子午云台（32 枚刻度凸齿，嵌套于外环之内）
  const gimbalMidBlue = new THREE.Group();
  gimbalMidBlue.rotation.set(0.32, 0.42, -0.24);
  gimbalMidBlue.add(buildGraduatedGimbalRing({
    rOut: 0.352,
    rIn: 0.310,
    depth: 0.026,
    tickCount: 32,
    ringMat: orreryBluedSteelMat,
    tickMat: orreryBluedSteelMat,
    axleMat: orreryBrassMat,
    axleAxis: 'y',
    axleSpan: 0.056,
  }));
  orreryCorePivot.add(gimbalMidBlue);

  // 中内环 #3：拉丝仿古黄铜赤道云台（28 枚刻度凸齿）
  const gimbalInnerBrass = new THREE.Group();
  gimbalInnerBrass.rotation.set(-0.48, -0.34, 0.38);
  gimbalInnerBrass.add(buildGraduatedGimbalRing({
    rOut: 0.288,
    rIn: 0.252,
    depth: 0.023,
    tickCount: 28,
    ringMat: orreryBrassMat,
    tickMat: orreryBrassDarkMat,
    axleMat: orreryBluedSteelMat,
    axleAxis: 'x',
    axleSpan: 0.050,
  }));
  orreryCorePivot.add(gimbalInnerBrass);

  // 最内环 #4：暗发蓝钢分至云台（24 枚刻度凸齿）
  const gimbalCoreBlue = new THREE.Group();
  gimbalCoreBlue.rotation.set(0.62, -0.52, -0.30);
  gimbalCoreBlue.add(buildGraduatedGimbalRing({
    rOut: 0.230,
    rIn: 0.200,
    depth: 0.019,
    tickCount: 24,
    ringMat: orreryBluedSteelMat,
    tickMat: orreryBrassMat,
    axleMat: orreryBrassMat,
    axleAxis: 'y',
    axleSpan: 0.044,
  }));
  orreryCorePivot.add(gimbalCoreBlue);

  // (f) 暖金微光太阳核心（emissiveIntensity: 0.55）+ 深金属测地二十面体 3D 实体线框笼（120 根立体细杆 + 42 枚顶点焊珠）
  const orrerySunCore = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.068, 28, 20)),
    orrerySunCoreMat
  );
  orreryCorePivot.add(orrerySunCore);

  const geodesicCagePivot = new THREE.Group();
  {
    const tmpIco = new THREE.IcosahedronGeometry(0.084, 1);
    const posAttr = tmpIco.attributes.position;
    const vertMap = new Map();
    const verts = [];
    const getVertIdx = (vx, vy, vz) => {
      const key = `${Math.round(vx * 10000)},${Math.round(vy * 10000)},${Math.round(vz * 10000)}`;
      if (vertMap.has(key)) return vertMap.get(key);
      const id = verts.length;
      verts.push(new THREE.Vector3(vx, vy, vz));
      vertMap.set(key, id);
      return id;
    };
    const edgeSet = new Set();
    const edges = [];
    const addEdge = (a, b) => {
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const k = `${lo}_${hi}`;
      if (!edgeSet.has(k)) {
        edgeSet.add(k);
        edges.push([lo, hi]);
      }
    };
    for (let i = 0; i < posAttr.count; i += 3) {
      const i0 = getVertIdx(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      const i1 = getVertIdx(posAttr.getX(i + 1), posAttr.getY(i + 1), posAttr.getZ(i + 1));
      const i2 = getVertIdx(posAttr.getX(i + 2), posAttr.getY(i + 2), posAttr.getZ(i + 2));
      addEdge(i0, i1);
      addEdge(i1, i2);
      addEdge(i2, i0);
    }
    tmpIco.dispose();

    const strutGeo = tracker.geo(new THREE.CylinderGeometry(0.0025, 0.0025, 1.0, 6));
    const nodeGeo = tracker.geo(new THREE.SphereGeometry(0.0038, 6, 5));
    const strutInst = new THREE.InstancedMesh(strutGeo, orreryCageMat, edges.length);
    const nodeInst = new THREE.InstancedMesh(nodeGeo, orreryCageMat, verts.length);

    const upVec = new THREE.Vector3(0, 1, 0);
    const dirVec = new THREE.Vector3();
    const midVec = new THREE.Vector3();
    const qMat = new THREE.Quaternion();
    const sVec = new THREE.Vector3();
    const m4 = new THREE.Matrix4();

    for (let i = 0; i < edges.length; i++) {
      const vA = verts[edges[i][0]];
      const vB = verts[edges[i][1]];
      dirVec.subVectors(vB, vA);
      const len = dirVec.length();
      if (len > 1e-5) {
        dirVec.divideScalar(len);
        qMat.setFromUnitVectors(upVec, dirVec);
      } else {
        qMat.identity();
      }
      midVec.addVectors(vA, vB).multiplyScalar(0.5);
      sVec.set(1, Math.max(1e-4, len), 1);
      m4.compose(midVec, qMat, sVec);
      strutInst.setMatrixAt(i, m4);
    }
    strutInst.instanceMatrix.needsUpdate = true;

    const unitQ = new THREE.Quaternion();
    const unitS = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < verts.length; i++) {
      m4.compose(verts[i], unitQ, unitS);
      nodeInst.setMatrixAt(i, m4);
    }
    nodeInst.instanceMatrix.needsUpdate = true;
    geodesicCagePivot.add(strutInst, nodeInst);
  }
  orreryCorePivot.add(geodesicCagePivot);

  // (g) 3 道极细钢丝轨道环 + 实体仿古黄铜行星球与行星环（零悬空、精确绕轨公转）
  const orreryOrbitalPivots = [];
  const orbitalSpecs = [
    {
      radius: 0.114, tilt: [0.34, 0.22, -0.26], speed: 0.92,
      planets: [{ ang: 0.6, r: 0.0145, mat: orreryBrassMat, ringed: false }],
    },
    {
      radius: 0.148, tilt: [-0.28, -0.45, 0.36], speed: -0.62,
      planets: [
        { ang: 0.2, r: 0.0195, mat: orreryBrassMat, ringed: false },
        { ang: Math.PI + 0.5, r: 0.0135, mat: orreryBrassDarkMat, ringed: false },
      ],
    },
    {
      radius: 0.180, tilt: [0.46, -0.18, 0.24], speed: 0.44,
      planets: [
        { ang: -0.9, r: 0.0215, mat: orreryBrassMat, ringed: true },
        { ang: 1.9, r: 0.0120, mat: orrerySteelMat, ringed: false },
      ],
    },
  ];
  const collarRingGeo = tracker.geo(new THREE.TorusGeometry(0.012, 0.0022, 6, 16));
  orbitalSpecs.forEach((os) => {
    const tiltG = new THREE.Group();
    tiltG.rotation.set(os.tilt[0], os.tilt[1], os.tilt[2]);
    const spinPivot = new THREE.Group();
    const rail = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(os.radius, 0.0026, 8, 56)),
      orrerySteelMat
    );
    rail.rotation.x = Math.PI * 0.5;
    spinPivot.add(rail);

    os.planets.forEach((pl) => {
      const px = Math.cos(pl.ang) * os.radius;
      const pz = Math.sin(pl.ang) * os.radius;
      const pMesh = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(pl.r, 16, 14)), pl.mat);
      pMesh.position.set(px, 0, pz);
      const pCollar = new THREE.Mesh(collarRingGeo, orreryGunmetalMat);
      pCollar.position.set(px, 0, pz);
      pCollar.rotation.y = -pl.ang;
      spinPivot.add(pMesh, pCollar);
      if (pl.ringed) {
        const satRing = new THREE.Mesh(
          tracker.geo(new THREE.TorusGeometry(pl.r * 1.68, 0.0032, 8, 28)),
          orreryBrassDarkMat
        );
        satRing.position.set(px, 0, pz);
        satRing.rotation.set(Math.PI * 0.5 + 0.35, 0.2, 0);
        spinPivot.add(satRing);
      }
    });

    tiltG.add(spinPivot);
    orreryCorePivot.add(tiltG);
    orreryOrbitalPivots.push({ pivot: spinPivot, speed: os.speed });
  });

  // (h) 右后侧精密止动弧槽 + S 型弯柄仿古黄铜仪典拉杆（保留 [E] 吊灯齐明交互，100% 避让三齿轮与四云台）
  const leverBracket = new THREE.Group();
  leverBracket.position.set(0.36, 0.058, -0.29);
  leverBracket.rotation.y = -0.58;
  const leverQuadrant = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.088, 0.011, 8, 20, Math.PI)),
    orreryBluedSteelMat
  );
  leverQuadrant.position.y = 0.02;
  const leverHousing = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 0.048, 12)),
    orreryGunmetalMat
  );
  leverHousing.position.y = 0.014;
  leverBracket.add(leverQuadrant, leverHousing);

  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 0.024, 0);
  const leverArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.038, 0.20, 0),
    new THREE.Vector3(-0.028, 0.42, 0),
    new THREE.Vector3(0.0, 0.62, 0),
  ]);
  const leverRod = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(leverArmCurve, 16, 0.016, 8, false)), orreryBrassMat);
  const leverHandleBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 12)), walnutMat);
  leverHandleBar.rotation.x = Math.PI * 0.5;
  leverHandleBar.position.set(0, 0.63, 0);
  const leverKnobMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.60,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 1.0,
  }));
  [-0.13, 0.13].forEach((oz) => {
    const cap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), leverKnobMat);
    cap.position.set(0, 0.63, oz);
    leverPivot.add(cap);
  });
  const leverCenterCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.0085, 8, 16)), orrerySteelMat);
  leverCenterCollar.position.set(0, 0.63, 0);
  leverPivot.add(leverRod, leverHandleBar, leverCenterCollar);
  leverPivot.rotation.z = 0.42;
  leverBracket.add(leverPivot);
  consoleHead.add(leverBracket);

  // 全量 castShadow / receiveShadow 赋能精密浑天仪全 200+ 部件
  leverStand.traverse((obj) => {
    if (obj && obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const leverHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf6cf78,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const leverHalo = new THREE.Sprite(leverHaloMat);
  leverHalo.position.set(0, 1.56, 0);
  leverHalo.scale.set(0.95, 0.95, 1);
  leverStand.add(leverHalo);

  // 精密浑天仪底座紧致 Contact AO（renderOrder=4 稳压于彩窗焦散之上，杜绝漂浮错觉）+ 面向相机的暖金微补光（防背光死暗，1080p 与 2× 特写清晰勾勒黄铜×蓝钢啮合齿廓！）
  if (typeof H.createContactShadowDecal === 'function') {
    const orreryCoreAo = H.createContactShadowDecal(tracker, {
      w: 1.08,
      d: 1.08,
      opacity: 0.44,
      y: 0.024,
      shape: 'oval',
      color: 0x101c38,
    });
    orreryCoreAo.renderOrder = 4;
    if (orreryCoreAo.material) {
      orreryCoreAo.material.depthWrite = false;
      orreryCoreAo.material.depthTest = true;
    }
    leverStand.add(orreryCoreAo);
  }
  let orreryFrontKeyLight = null;
  if (!ctx.isSoftware) {
    orreryFrontKeyLight = new THREE.PointLight(0xffdca0, 1.30, 5.2, 1.85);
    orreryFrontKeyLight.position.set(0.55, 1.95, 1.05);
    leverStand.add(orreryFrontKeyLight);
  }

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
    const y = 0.5 + drnd() * 7.8;
    const z = chandelierZ + Math.sin(ang) * spread;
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
    '《维斯特利亚家族先辈志》：三代以前，维斯特利亚公爵府先祖曾以冰晶折射术创下阿斯拉首席纪录。',
    '《礼堂旧档 · 轶事夹页》：一页泛黄的附注提到某届开学典礼曾有飞舟掠顶削掉雕像羽饰，落款竟有法神代垫维修费的印鉴……',
    '《希里昂神圣国交流纪要》：白鸽般的神官见习生曾于礼堂观礼席回眸一笑，圣光与冰霜自此结下跨海之谊。',
    '《魔法史讲座记要 · 格雷教授》：「七位列强，七座山。知道山有多高，是登山的第一步。」',
  ];

  const interMarkers = [];
  function addInteractMarker(x, z, color = 0xfde68a) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    const entry = configureProximityMarker(mk, x, z, 3.4, 1.6);
    interMarkers.push(entry);
    return entry;
  }

  addInteractMarker(0.0, -2.0, 0x7dd3fc);    // 亮点① 讲坛全息星图
  addInteractMarker(-6.35, -1.05, 0xfde68a); // 亮点② 吊灯齐明拉杆（与浑天仪实体 (-6.35, -1.35) 严格对齐）
  addInteractMarker(5.75, -1.55, 0xfde68a);  // 微交互③ 荣誉名录讲架
  addInteractMarker(11.4, 0.2, 0xfde68a);    // 微交互④ 观礼席宏大回响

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
    x: -6.35,
    z: -1.05,
    radius: 1.85,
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
    prompt: '按 [E] 翻阅阿斯拉《历届首席荣誉名录》',
    x: 5.75,
    z: -1.55,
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
    const px = typeof env?.playerX === 'number' ? env.playerX : 0;
    const pz = typeof env?.playerZ === 'number' ? env.playerZ : 2.05;

    // 0. 主角希尔维亚三层双靴贴地接触阴影实时跟脚
    if (playerContactShadow) {
      playerContactShadow.position.set(px, 0.030, pz);
    }

    // 1. 宝石蓝紫大教堂高窗、中央大玫瑰窗、4 处圆花窗眼（emissiveIntensity 严格 0.76–0.92，零白曝）、35° 柔光柱（0.118–0.178）与调制落地焦散实时联动
    const winEm = THREE.MathUtils.clamp(
      0.78 + sun * 0.06 + dusk * 0.05 + night * 0.02 + lightning * 0.05,
      0.76,
      0.92
    );
    for (let i = 0; i < gothicWindows.length; i++) {
      const gw = gothicWindows[i];
      gw.update(elapsed, env);
      if (gw.softShaft) {
        gw.softShaft.update(elapsed, env);
        if (gw.softShaft.material?.uniforms?.uOpacity) {
          gw.softShaft.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
            (gw.baseShaftOp || 0.148) + sun * 0.018 + dusk * 0.014 - night * 0.018 + lightning * 0.018,
            0.118,
            0.178
          );
        }
      }
      if (gw.glassMat) {
        gw.glassMat.emissiveIntensity = winEm;
      }
    }
    roseWindow.update(elapsed, env);
    if (roseWindow.shaft && roseWindow.shaft.material && roseWindow.shaft.material.uniforms) {
      roseWindow.shaft.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
        0.148 + sun * 0.018 + dusk * 0.014 - night * 0.018 + lightning * 0.018,
        0.118,
        0.178
      );
    }
    const roseEm = winEm;
    if (roseDiscMat) {
      roseDiscMat.emissiveIntensity = roseEm;
    }
    if (oculusGlassMat) {
      oculusGlassMat.emissiveIntensity = roseEm;
    }
    for (let i = 0; i < stainedCaustics.length; i++) {
      stainedCaustics[i].update(elapsed, env);
      if (stainedCaustics[i].material?.uniforms?.uOpacity) {
        stainedCaustics[i].material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
          stainedCaustics[i].material.uniforms.uOpacity.value,
          0.46,
          0.64
        );
      }
    }

    // 2. 地面传送门与微交互光环：远离完全隐藏、走近柔和浮现（零闲置悬浮八面体地标！）
    const updateProxList = (list) => {
      for (let i = 0; i < list.length; i++) {
        const entry = list[i];
        const dist = Math.hypot(px - entry.x, pz - entry.z);
        const span = Math.max(0.1, entry.fadeOutDist - entry.fullInDist);
        const t = THREE.MathUtils.clamp((entry.fadeOutDist - dist) / span, 0, 1);
        const prox = t * t * (3 - 2 * t);
        if (prox <= 0.005) {
          if (entry.mk.group) entry.mk.group.visible = false;
        } else {
          if (entry.mk.group) entry.mk.group.visible = true;
          entry.mk.update(elapsed);
          if (entry.gemMesh) entry.gemMesh.visible = false;
          if (entry.ringMat && entry.ringMat.uniforms && entry.ringMat.uniforms.uOpacity) {
            entry.ringMat.uniforms.uOpacity.value *= prox;
          }
        }
      }
    };
    updateProxList(portalProxMarkers);
    updateProxList(interMarkers);

    // 3. 4 盏巨型魔晶吊灯动画 + 盛典齐明模式平滑过渡（光晕严控 <= 0.15 常态，零纯白烧糊！）
    const targetCeremony = ceremonyBright ? 1.0 : 0.0;
    ceremonyBlend += (targetCeremony - ceremonyBlend) * (1 - Math.exp(-clampDt * 4.5));
    const nightBoost = 1.0 + night * 0.18 + dusk * 0.08;

    for (let i = 0; i < chandeliers.length; i++) {
      const c = chandeliers[i];
      c.handle.update(elapsed);
      c.core.rotation.y = elapsed * (0.65 + ceremonyBlend * 1.45) + c.phase;
      c.core.scale.setScalar(1.0 + Math.sin(elapsed * 2.8 + c.phase) * 0.03 + ceremonyBlend * 0.12);
      c.haloWarmMat.opacity = Math.min(0.26, (0.11 + ceremonyBlend * 0.11) * nightBoost);
      c.haloIceMat.opacity = Math.min(0.22, 0.075 + ceremonyBlend * 0.10 + holoProgress * 0.05);
    }
    chandelierCrystalMat.emissiveIntensity = 0.24 + ceremonyBlend * 0.34 + lightning * 0.24;
    chandelierCoreMat.emissiveIntensity = 0.32 + ceremonyBlend * 0.40 + lightning * 0.24;

    // 200 件精密机械钟表浑天仪拉杆、3 枚精确分度圆相切啮合渐开线齿轮、4 层交替云台、测地线框笼与轨道行星联动动画
    const targetLeverZ = ceremonyBright ? -0.42 : 0.42;
    leverPivot.rotation.z += (targetLeverZ - leverPivot.rotation.z) * (1 - Math.exp(-clampDt * 9.0));
    const gearDriveAngle = elapsed * (0.28 + ceremonyBlend * 0.32) + leverPivot.rotation.z * 2.1;
    for (let i = 0; i < leverGears.length; i++) {
      const g = leverGears[i];
      g.mesh.rotation.y = g.baseAngle + gearDriveAngle * g.ratio;
    }
    const gimbalRate = 1.0 + ceremonyBlend * 0.75;
    gimbalOuterBrass.rotation.z = 0.10 + elapsed * 0.12 * gimbalRate;
    gimbalMidBlue.rotation.y = 0.42 - elapsed * 0.20 * gimbalRate;
    gimbalMidBlue.rotation.x = 0.32 + Math.sin(elapsed * 0.34) * 0.12;
    gimbalInnerBrass.rotation.x = -0.48 + elapsed * 0.28 * gimbalRate;
    gimbalInnerBrass.rotation.z = 0.38 + Math.cos(elapsed * 0.28) * 0.14;
    gimbalCoreBlue.rotation.y = -0.52 + elapsed * 0.38 * gimbalRate;
    geodesicCagePivot.rotation.y = -elapsed * 0.24 * gimbalRate;
    geodesicCagePivot.rotation.x = Math.sin(elapsed * 0.18) * 0.22;
    for (let i = 0; i < orreryOrbitalPivots.length; i++) {
      const op = orreryOrbitalPivots[i];
      op.pivot.rotation.y = elapsed * op.speed * gimbalRate;
    }
    orrerySunCoreMat.emissiveIntensity = THREE.MathUtils.clamp(
      0.56 + Math.sin(elapsed * 2.2) * 0.02 + ceremonyBlend * 0.04,
      0.50,
      0.62
    );
    if (orreryFrontKeyLight) {
      orreryFrontKeyLight.intensity = 1.15 + dusk * 0.22 + night * 0.32 + ceremonyBlend * 0.35;
    }
    leverKnobMat.emissive.setHex(ceremonyBright ? 0x38bdf8 : 0xf59e0b);
    leverKnobMat.emissiveIntensity = 0.54 + ceremonyBlend * 0.56 + Math.sin(elapsed * 4.2) * 0.08;
    leverHaloMat.color.setHex(ceremonyBright ? 0x7dd3fc : 0xf6cf78);
    leverHaloMat.opacity = 0.11 + ceremonyBlend * 0.14 + Math.sin(elapsed * 3.4) * 0.02;

    // 盛典双色光雨粒子流（从 4 盏吊灯下方漫天飘洒）
    lightRainPoints.visible = ceremonyBlend > 0.02;
    if (lightRainPoints.visible) {
      lightRainMat.opacity = ceremonyBlend * 0.82;
      const rArr = lightRainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        const rd = rainData[i];
        rd.y -= rd.vy * clampDt;
        if (rd.y < 0.2) {
          rd.y = 8.0 + (i % 7) * 0.15;
        }
        const bx = chandelierXs[rd.chIdx];
        rArr[i * 3] = bx + rd.offsetX + Math.sin(elapsed * 1.9 + rd.sway) * 0.26;
        rArr[i * 3 + 1] = rd.y;
        rArr[i * 3 + 2] = chandelierZ + rd.offsetZ + Math.cos(elapsed * 1.6 + rd.sway) * 0.22;
      }
      lightRainGeo.attributes.position.needsUpdate = true;
    }

    // 4. 《七座山》苍穹星图 3D 全息投影展开/收束与动态旋转
    const targetHolo = holoActive ? 1.0 : 0.0;
    holoProgress += (targetHolo - holoProgress) * (1 - Math.exp(-clampDt * 2.8));
    holoRoot.visible = holoProgress > 0.01;

    // 讲坛核心水晶 & 悬浮冰晶共鸣棱镜优雅微浮旋转
    podiumCrystal.rotation.y = elapsed * (1.1 + holoProgress * 3.2);
    podiumCrystal.position.y = 0.70 + Math.sin(elapsed * 2.8) * 0.022;
    podiumCrystalMat.emissiveIntensity = 0.62 + holoProgress * 1.45 + Math.sin(elapsed * 4.0) * 0.10;
    resonancePrism.position.y = 0.31 + Math.sin(elapsed * 2.6 + 0.8) * 0.018;
    resonancePrism.rotation.y = -elapsed * 1.35;
    resonancePrismMat.emissiveIntensity = 0.56 + holoProgress * 0.95 + Math.sin(elapsed * 3.8) * 0.08;
    crystalBeam.visible = holoProgress > 0.02;
    crystalBeamMat.opacity = holoProgress * (0.28 + 0.08 * Math.sin(elapsed * 6.0));
    holoBlueLight.intensity = 0.42 + holoProgress * 4.8 + ceremonyBlend * 0.85;

    // 过道长椅端头蓝晶随盛典齐明与全息激活柔和脉动
    pewCrystalMat.emissiveIntensity = 0.72 + ceremonyBlend * 0.45 + holoProgress * 0.35 + Math.sin(elapsed * 2.6) * 0.08;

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

    // 5. 高台 4 座雕花镂空香槟金圣火盆多层火舌摇曳 + 48 粒上升星火余烬微粒流
    let avgFlicker = 0;
    for (let i = 0; i < brazierFlames.length; i++) {
      const bf = brazierFlames[i];
      const f = 0.90 + 0.14 * Math.sin(elapsed * 9.8 + bf.phase) + 0.06 * Math.cos(elapsed * 14.2 + bf.phase);
      avgFlicker += f;
      for (let t = 0; t < bf.tongues.length; t++) {
        const tg = bf.tongues[t];
        const sway = Math.sin(elapsed * 7.6 + bf.phase + tg.offset) * 0.08;
        const baseScaleX = tg.isInner ? 0.72 : 1.0;
        const baseScaleY = tg.isInner ? 0.84 : 1.0;
        tg.mesh.scale.set(
          baseScaleX * (0.94 + 0.08 * Math.cos(elapsed * 8.4 + bf.phase + tg.offset)),
          baseScaleY * f * (1.0 + ceremonyBlend * 0.22),
          baseScaleX
        );
        tg.mesh.rotation.z = sway;
      }
      bf.fHaloMat.opacity = Math.min(0.36, (0.17 + night * 0.08 + ceremonyBlend * 0.08) * f);
    }
    stageWarmLight.intensity = (1.75 + dusk * 0.40 + night * 0.48 + ceremonyBlend * 0.95) * (avgFlicker / Math.max(1, brazierFlames.length));

    const spArr = brazierSparkGeo.attributes.position.array;
    for (let i = 0; i < brazierSparkCount; i++) {
      const sm = bSparkMeta[i];
      sm.h += sm.vy * clampDt;
      if (sm.h > 1.35) sm.h = 0.0;
      const a = sm.ang + elapsed * sm.swirl;
      const spread = sm.rad * (0.7 + sm.h * 0.85);
      spArr[i * 3] = sm.bx + Math.cos(a) * spread;
      spArr[i * 3 + 1] = sm.baseY + sm.h;
      spArr[i * 3 + 2] = sm.bz + Math.sin(a) * spread;
    }
    brazierSparkGeo.attributes.position.needsUpdate = true;
    brazierSparkMat.opacity = 0.68 + night * 0.18 + ceremonyBlend * 0.14;

    // 圣龛 4 座铸青铜壁灯柔光烛火微颤
    for (let i = 0; i < sconceFlames.length; i++) {
      const sf = sconceFlames[i];
      const flk = 0.90 + 0.12 * Math.sin(elapsed * 8.6 + sf.phase);
      const sx = 0.94 + 0.06 * Math.cos(elapsed * 6.8 + sf.phase);
      sf.fA.scale.set(sx, flk, 1);
      sf.fB.scale.set(sx, flk, 1);
      sf.sHaloMat.opacity = Math.min(0.20, (0.11 + night * 0.04 + ceremonyBlend * 0.04) * flk);
    }

    // 6. 荣誉名录浮光、真羽片羽毛笔优雅悬浮与地面魔纹距离感应（克制柔辉确保靴影清晰）
    if (honorFlashTimer > 0) {
      honorFlashTimer = Math.max(0, honorFlashTimer - clampDt);
    }
    const hGlow = honorFlashTimer / 1.65;
    honorBookMat.emissiveIntensity = 0.08 + hGlow * 0.85;
    honorGlowMat.opacity = hGlow * 0.72;
    quillGroup.position.y = 1.38 + Math.sin(elapsed * 2.4) * 0.035 + hGlow * 0.14;
    quillGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.22 + hGlow * 3.8;

    const distToStage = Math.hypot(px, pz - starMedallionZ);
    const nearBoost = THREE.MathUtils.clamp(1.0 - distToStage / 6.0, 0, 1);
    floorDecalMat.opacity = 0.05 + nearBoost * 0.03 + holoProgress * 0.12 + Math.sin(elapsed * 2.2) * 0.010;
    floorDecal.rotation.z = elapsed * 0.10;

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
      organPipesMat.emissiveIntensity = anyVisible ? 0.18 + Math.sin(acousticTimer * 5.0) * 0.28 + 0.34 : 0.18;
    } else if (acousticTimer >= 3.6) {
      acousticTimer = -10;
      acousticRings.forEach((ar) => { ar.mesh.visible = false; });
      organPipesMat.emissiveIntensity = 0.18;
    }

    // 8. 阿斯拉主挂毯 + 4 院系分支挂旗微风轻曳、织锦微光与穹顶星尘漂浮
    const bannerDraft = { windStrength: 0.12 + wind * 0.28 };
    for (let i = 0; i < heraldicBanners.length; i++) {
      const hb = heraldicBanners[i];
      if (hb.handle && typeof hb.handle.update === 'function') {
        bannerDraft.windStrength = (0.12 + wind * 0.26) * hb.draftScale;
        hb.handle.update(elapsed + hb.phase, bannerDraft);
      }
      if (hb.handle && hb.handle.clothMat && hb.handle.clothMat.emissiveMap) {
        hb.handle.clothMat.emissiveIntensity = hb.baseEmissive + dusk * 0.03 + night * 0.05 + (hb.isGrand ? (ceremonyBlend * 0.06 + holoProgress * 0.05) : 0);
      }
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
 * 阿斯拉 · 皇家星穹大礼堂 (auditorium) — 远景精修层（Far Layer）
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
  { x: -16.8, y: 7.38, w: 2.10, h: 3.44, theme: 'frost',  az: 0.24 },
  { x: -11.6, y: 7.42, w: 2.20, h: 3.54, theme: 'starry', az: 0.16 },
  { x: -6.9,  y: 7.42, w: 2.20, h: 3.54, theme: 'cobalt', az: 0.08 },
  { x:  6.9,  y: 7.42, w: 2.20, h: 3.54, theme: 'cobalt', az: -0.08 },
  { x:  11.6, y: 7.42, w: 2.20, h: 3.54, theme: 'starry', az: -0.16 },
  { x:  16.8, y: 7.38, w: 2.10, h: 3.44, theme: 'frost',  az: -0.24 },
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

  // 12 组星宿菱星与纯几何星芒刻度（零罗马文字）
  const segW = w / 12;
  const cy = h * 0.5;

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

    // 中心纯几何星芒符号（零罗马数字）
    ctx.fillStyle = isGold ? 'rgba(254, 249, 195, 0.95)' : 'rgba(224, 242, 254, 0.95)';
    const pts = i % 3 === 0 ? 8 : 4;
    ctx.beginPath();
    for (let p = 0; p < pts * 2; p++) {
      const r = p % 2 === 0 ? 11 : 4.2;
      const a = (p / (pts * 2)) * Math.PI * 2 - Math.PI * 0.5;
      if (p === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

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
 * 程序化玫瑰彩窗深钴蓝星云柔光背衬贴图（512×512）：
 * 彻底隔绝后景 auditorium_far.webp 花窗重影，同时衬托前景蓝宝石玫瑰窗深邃通透的圣堂星辉。
 */
function createRoseNebulaBackingTexture(THREE, tracker) {
  const size = 512;
  const canvas = makeSafeCanvas(size, size);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rad = size * 0.5;

  const grad = ctx.createRadialGradient(cx, cy, rad * 0.05, cx, cy, rad);
  grad.addColorStop(0.0, '#1c3b8e');
  grad.addColorStop(0.38, '#132466');
  grad.addColorStop(0.76, '#0b1442');
  grad.addColorStop(1.0, '#060c28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // 柔和宝石蓝 #2D63E0 × 冰青 #4FD4FA × 紫晶 #8A5CE8 星云背衬（严控明度，绝不发白过曝）
  const puffs = [
    [cx - 62, cy - 48, 150, 'rgba(79, 212, 250, 0.14)'],
    [cx + 70, cy + 36, 165, 'rgba(138, 92, 232, 0.15)'],
    [cx, cy - 10, 128, 'rgba(45, 99, 224, 0.15)'],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [px, py, pr, col] = puffs[i];
    const g = ctx.createRadialGradient(px, py, 8, px, py, pr);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(6, 12, 40, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  let s = 31991;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * (rad * 0.88);
    const sx = cx + Math.cos(a) * d;
    const sy = cy + Math.sin(a) * d;
    const sr = 0.7 + rnd() * 1.4;
    const op = 0.20 + rnd() * 0.38;
    ctx.fillStyle = rnd() > 0.72
      ? `rgba(253, 230, 138, ${op.toFixed(2)})`
      : `rgba(186, 230, 253, ${op.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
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
    color: 0xf5cc72,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.34, true);
  const cyanGlowMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.32, false);
  const iceWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, false);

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
      color: 0xf6d88b,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.36, true);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 0.68, outerRadius - 0.68, 0.92, 72, 1, true)),
      bandMat
    );
    outerPivot.add(bandMesh);
  }

  // 十二星宿菱晶节点（冰蓝与香槟金交替，轻柔克制星晕精灵，杜绝叠加烧白！）
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const cyanHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.18, false) : null;
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf5c869,
    transparent: true,
    opacity: 0.17,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.17, true) : null;
  const coreHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf6cf78,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })) : null;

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
    const baseSc = isCardinal ? 1.04 : 0.78;
    crystal.scale.set(0.68 * baseSc, 1.35 * baseSc, 0.68 * baseSc);
    crystal.position.set(sx, 0, sz);
    outerPivot.add(crystal);
    starNodes.push({ mesh: crystal, phase: i * 0.73, baseSc });

    const hMat = isGold ? goldHaloMat : cyanHaloMat;
    if (hMat) {
      const sp = new THREE.Sprite(hMat);
      sp.position.set(sx, 0, sz);
      const szHalo = isCardinal ? 1.45 : 0.95;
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
    if (coreHaloMat) {
      const coreHalo = new THREE.Sprite(coreHaloMat);
      coreHalo.scale.set(2.1, 2.1, 1);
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
    size: 0.38,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.44, false);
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

    const timeLum = 0.78 + sunF * 0.06 + duskF * 0.14 + nightF * 0.24;
    const pulse = 0.92 + 0.08 * Math.sin(elapsed * 1.45);
    const lum = Math.min(1.18, timeLum * pulse + flash * 0.28);

    goldSolidMat.emissiveIntensity = 0.36 * lum + duskF * 0.12 + nightF * 0.16;
    if (coreHaloMat) {
      coreHaloMat.opacity = Math.min(0.18, 0.14 * lum * (1.0 + duskF * 0.10));
    }

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const boost = entry.isGold ? (1.0 + duskF * 0.12) : (1.0 + nightF * 0.14);
      entry.mat.opacity = Math.min(0.62, entry.baseOp * lum * boost);
    }

    for (let i = 0; i < starNodes.length; i++) {
      const s = starNodes[i];
      const tw = 0.88 + 0.16 * Math.sin(elapsed * 2.1 + s.phase);
      s.mesh.rotation.y = elapsed * 0.85 + s.phase;
      s.mesh.scale.set(0.68 * s.baseSc * tw, 1.35 * s.baseSc * tw, 0.68 * s.baseSc * tw);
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
    const nm = obj.name || '';
    obj.getWorldPosition(tmpWorld);

    if (
      nm === 'auditorium_back_wall' ||
      (
        gType === 'BoxGeometry' &&
        Math.abs((p.width || 0) - 49) < 0.5 &&
        Math.abs((p.height || 0) - 15.6) < 0.5 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.4
      )
    ) {
      backWall = obj;
      return;
    }

    if (
      nm === 'auditorium_apse_back' ||
      (
        gType === 'BoxGeometry' &&
        Math.abs((p.width || 0) - 10.6) < 0.5 &&
        Math.abs((p.height || 0) - 13.8) < 0.5 &&
        Math.abs(tmpWorld.z - (-10.55)) < 0.4
      )
    ) {
      apseBack = obj;
      return;
    }

    if (
      nm === 'auditorium_roof_curve' ||
      (
        gType === 'CylinderGeometry' &&
        Math.abs((p.radiusTop || 0) - 12.2) < 0.5 &&
        Math.abs((p.height || 0) - 48.0) < 1.0 &&
        Math.abs(tmpWorld.y - 10.6) < 0.6
      )
    ) {
      roofCurve = obj;
      return;
    }

    if (
      nm === 'auditorium_top_cap' ||
      (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 50) < 0.5 &&
        Math.abs((p.height || 0) - 25) < 0.5 &&
        Math.abs(tmpWorld.y - 14.8) < 0.6
      )
    ) {
      topCap = obj;
      return;
    }

    if (
      (gType === 'PlaneGeometry' || gType === 'ShapeGeometry') &&
      obj.material &&
      obj.material.isMeshStandardMaterial &&
      obj.material.emissiveMap &&
      tmpWorld.y > 5.0 &&
      Math.abs(tmpWorld.z - (-10.35)) < 0.4
    ) {
      rearWindowPanes.push(obj);
      return;
    }

    if (
      nm === 'auditorium_rose_disc' ||
      (
        gType === 'CircleGeometry' &&
        Math.abs((p.radius || 0) - 2.65) < 0.45 &&
        Math.abs(tmpWorld.y - 10.35) < 0.65 &&
        Math.abs(tmpWorld.z - (-10.18)) < 0.35
      )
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

  function makePaneTranslucent(mesh, targetOpacity, maxOpacity = 0.86) {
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
    translucentPanes.push({ mat, baseOpacity: targetOpacity, maxOpacity });
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // 可逆隐藏平封穹顶顶盖，改由下方高挑升穹式蓝金星图穹顶无缝承接
  hideReversibly(roofCurve);
  hideReversibly(topCap);

  // 可逆改造实心后墙为「高雅雪瓷哥特尖拱通透石廊」：
  //   - 仅保留下方雪瓷护墙基座（y <= 4.35）与优雅细石柱间拱肩，上部大规模哥特尖拱镂空！
  //   - 中央圣龛（x ∈ [-4.95, +4.95]）于《七座山》壁画顶沿 y = 6.38 以上 100% 彻底敞开，
  //     完整释放后方绝美 auditorium_far.webp 的八芒星大玫瑰窗与黄金星穹拱顶纵深！
  if (backWall) {
    hideReversibly(backWall);

    const wallMinX = -24.5;
    const wallW = 49.0;
    const wallMinY = -0.2;
    const wallTopY = 10.90;
    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallTopY);
    // 中央大圣龛高处（x ∈ [-5.0, +5.0]）全部通透下切至 y = 4.35，彻底释放玫瑰窗与星穹纵深
    wallShape.lineTo(5.05, wallTopY);
    wallShape.lineTo(5.05, 4.35);
    wallShape.lineTo(-5.05, 4.35);
    wallShape.lineTo(-5.05, wallTopY);
    wallShape.lineTo(wallMinX, wallTopY);
    wallShape.closePath();

    // 左右两翼上层 6 跨哥特彩窗开洞严格收紧贴合窗洞外径（比石窗外框小 >=0.25m、完全藏于窗框背后，彻底消灭“白色大耳朵”与粉紫缝！）
    const galleryArchBays = [
      { x: -16.8, w: 2.16, botY: 5.66, springY: 8.50, apexY: 9.84 },
      { x: -11.6, w: 2.26, botY: 5.65, springY: 8.56, apexY: 9.96 },
      { x: -6.9,  w: 2.26, botY: 5.65, springY: 8.56, apexY: 9.96 },
      { x:  6.9,  w: 2.26, botY: 5.65, springY: 8.56, apexY: 9.96 },
      { x:  11.6, w: 2.26, botY: 5.65, springY: 8.56, apexY: 9.96 },
      { x:  16.8, w: 2.16, botY: 5.66, springY: 8.50, apexY: 9.84 },
    ];

    const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce4f0,
      roughness: 0.72,
      metalness: 0.05,
    }));
    const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36b,
      roughness: 0.26,
      metalness: 0.88,
    }));
    const wainscotRoyalMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1641a6,
      roughness: 0.50,
      metalness: 0.20,
    }));

    for (let i = 0; i < galleryArchBays.length; i++) {
      const bay = galleryArchBays[i];
      const hw = bay.w * 0.5;
      const hole = new THREE.Path();
      hole.moveTo(bay.x - hw, bay.botY);
      hole.lineTo(bay.x - hw, bay.springY);
      hole.quadraticCurveTo(bay.x - hw, bay.springY + (bay.apexY - bay.springY) * 0.65, bay.x, bay.apexY);
      hole.quadraticCurveTo(bay.x + hw, bay.springY + (bay.apexY - bay.springY) * 0.65, bay.x + hw, bay.springY);
      hole.lineTo(bay.x + hw, bay.botY);
      hole.closePath();
      wallShape.holes.push(hole);

      // （已删除原鼓出窗框外侧的 archRib 白管，由基底 createGothicWindow 实体石窗框完整包边！）

      // 观礼席后方 y=0..4.95 素面墙面增补雪瓷哥特盲拱壁柱与精雕尖拱券饰（彻底告别光秃素墙！）
      const blindHw = Math.min(1.42, hw * 0.84);
      const blindBotY = 1.62;
      const blindSpringY = 3.72;
      const blindApexY = 4.68;
      const blindPts = [
        new THREE.Vector3(bay.x - blindHw, blindBotY, -10.46),
        new THREE.Vector3(bay.x - blindHw, blindSpringY, -10.46),
        new THREE.Vector3(bay.x - blindHw * 0.58, blindSpringY + (blindApexY - blindSpringY) * 0.68, -10.46),
        new THREE.Vector3(bay.x, blindApexY, -10.46),
        new THREE.Vector3(bay.x + blindHw * 0.58, blindSpringY + (blindApexY - blindSpringY) * 0.68, -10.46),
        new THREE.Vector3(bay.x + blindHw, blindSpringY, -10.46),
        new THREE.Vector3(bay.x + blindHw, blindBotY, -10.46),
      ];
      const blindRib = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(blindPts), 22, 0.085, 8, false)),
        revealStoneMat
      );
      const blindGoldInner = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(blindPts.map((pt) => new THREE.Vector3(
          bay.x + (pt.x - bay.x) * 0.90,
          blindBotY + (pt.y - blindBotY) * 0.94,
          -10.44
        ))), 18, 0.024, 6, false)),
        revealGoldMat
      );
      const blindBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), revealGoldMat);
      blindBoss.scale.set(0.95, 1.35, 0.45);
      blindBoss.position.set(bay.x, 4.18, -10.43);
      group.add(blindRib, blindGoldInner, blindBoss);

      // 盲拱两侧雪瓷壁柱小半柱与鎏金柱头
      const pilasterGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.11, 2.25, 10));
      const pilCapGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.12, 0.24));
      [-blindHw, blindHw].forEach((ox) => {
        const pil = new THREE.Mesh(pilasterGeo, revealStoneMat);
        pil.position.set(bay.x + ox, 2.74, -10.45);
        const cap = new THREE.Mesh(pilCapGeo, revealGoldMat);
        cap.position.set(bay.x + ox, 3.84, -10.44);
        group.add(pil, cap);
      });
    }

    // 观礼席后方左右两翼连续皇家蓝金护墙腰线 + 包厢底沿雪瓷压顶线条（y = 0..4.95，严密承接包厢底板）
    const wingBandGeo = tracker.geo(new THREE.BoxGeometry(16.6, 0.34, 0.14));
    const wingGoldLineGeo = tracker.geo(new THREE.BoxGeometry(16.7, 0.055, 0.18));
    const wingSoffitTrimGeo = tracker.geo(new THREE.BoxGeometry(16.7, 0.14, 0.22));
    [-13.45, 13.45].forEach((wx) => {
      const royalBelt = new THREE.Mesh(wingBandGeo, wainscotRoyalMat);
      royalBelt.position.set(wx, 3.36, -10.48);
      const goldUp = new THREE.Mesh(wingGoldLineGeo, revealGoldMat);
      goldUp.position.set(wx, 3.55, -10.46);
      const goldDn = new THREE.Mesh(wingGoldLineGeo, revealGoldMat);
      goldDn.position.set(wx, 3.17, -10.46);
      const soffitMould = new THREE.Mesh(wingSoffitTrimGeo, revealStoneMat);
      soffitMould.position.set(wx, 4.88, -10.44);
      const soffitGold = new THREE.Mesh(wingGoldLineGeo, revealGoldMat);
      soffitGold.position.set(wx, 4.78, -10.42);
      group.add(royalBelt, goldUp, goldDn, soffitMould, soffitGold);
    });

    const perfGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 18));
    const pos = perfGeo.attributes.position;
    const uv = perfGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - wallMinX) / wallW, (pos.getY(i) - wallMinY) / 15.6);
    }
    uv.needsUpdate = true;

    const perfWall = new THREE.Mesh(perfGeo, backWall.material);
    perfWall.position.set(0, 0, -10.58);
    perfWall.receiveShadow = true;
    group.add(perfWall);
  }

  // 圣龛背板严格贴合《七座山》壁画后背（y ∈ [1.32 .. 6.38]），壁画上方 100% 彻底敞开呈现玫瑰窗与星穹拱顶纵深！
  if (apseBack) {
    hideReversibly(apseBack);
    const apseLower = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(10.2, 5.06, 0.44)),
      apseBack.material
    );
    apseLower.position.set(0, 3.85, -10.35);
    group.add(apseLower);
  }

  // 宝石蓝紫大教堂高窗保持饱满宝石琉璃饱和度（0.88），中央玫瑰彩窗提至 0.94 并配深靛紫星云背衬，彻底隔离重影且零冲淡！
  for (let i = 0; i < rearWindowPanes.length; i++) {
    makePaneTranslucent(rearWindowPanes[i], 0.88, 0.94);
  }
  if (roseDisc) {
    makePaneTranslucent(roseDisc, 0.94, 0.97);
  }

  // 中央玫瑰彩窗背面薄层深靛蓝星云柔光背衬（严密藏于玫瑰石框 R=2.70 内，0 溢出，彻底杜绝双玫瑰窗重影套娃！）
  const roseNebulaTex = createRoseNebulaBackingTexture(THREE, tracker);
  const roseBackingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: roseNebulaTex ? 0xbcd0f4 : 0x10205c,
    ...(roseNebulaTex ? { map: roseNebulaTex, emissiveMap: roseNebulaTex } : {}),
    emissive: new THREE.Color(0x2d63e0),
    emissiveIntensity: 0.20,
    roughness: 0.86,
    metalness: 0.04,
    side: THREE.FrontSide,
    depthWrite: true,
  }));
  const roseBackingDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(2.70, 56)),
    roseBackingMat
  );
  roseBackingDisc.name = 'auditorium_rose_nebula_backing';
  roseBackingDisc.position.set(0, 10.45, -10.36);
  group.add(roseBackingDisc);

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
  const camMeta = (sceneMeta && sceneMeta.camera) || { minX: -13.5, maxX: 13.5 };

  // 1. 可逆改造后墙为高雅哥特尖拱通透石廊，解放皇家星穹大穹顶深邃纵深
  const { restorers, translucentPanes } = openAuditorySanctuaryVista(THREE, tracker, built, group);

  // 2. 挂载皇家星穹大礼堂弧形全景画幅（auditorium_far.webp）
  //    黄金投影校核：width=60, height=22, y=9.8 (底 y=-1.2, 顶 y=20.8), z=-24.5, curveRadius=50
  //    => 弧端 z = -15.3 < -11.0 零穿墙；八芒星玫瑰窗中心精准落于 y≈10.6，黄金星穹穹顶落于 y=14.6..20.8 完整可见！
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/auditorium_far.webp',
    fallbackType: 'night',
    width: 60,
    height: 22.0,
    curveRadius: 50,
    fog: false,
    edgeFade: false,
    opacity: 0.99,
    tint: 0xecf3ff,
    emissiveIntensity: 0.48,
    parallax: 0.14,
    segsX: 44,
    segsY: 6,
    depthWrite: true,
  });
  backdrop.position.set(0, 9.8, -24.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 高挑升穹式皇家蓝金星图穹顶天幕（覆盖前中殿顶部 z∈[-11.2, +11.6]，后缘高扬至 y=20.2 敞开衔接 auditorium_far.webp 星穹大穹顶，绝不遮挡！）
  const vaultTex = createStarDomeVaultTexture(THREE, tracker);
  const starVaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    ...(vaultTex ? { map: vaultTex, emissiveMap: vaultTex } : { color: 0x102354 }),
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.44,
    roughness: 0.70,
    metalness: 0.18,
    side: THREE.DoubleSide,
  }));

  const vaultSegX = 28;
  const vaultSegZ = 14;
  const vaultLenZ = 22.8;
  const vaultGeo = tracker.geo(new THREE.PlaneGeometry(46.8, vaultLenZ, vaultSegX, vaultSegZ));
  vaultGeo.rotateX(Math.PI * 0.5);
  const vPos = vaultGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const vx = vPos.getX(i); // -23.4 .. +23.4
    const vz = vPos.getZ(i); // -11.4 .. +11.4
    const worldZ = vz + 0.2; // -11.2 .. +11.6（在后墙处优雅上扬敞开，绝不挡后方黄金星穹大穹顶！）
    const zNorm = THREE.MathUtils.clamp((11.6 - worldZ) / vaultLenZ, 0.0, 1.0);
    const xNorm = THREE.MathUtils.clamp(Math.abs(vx) / 23.4, 0.0, 1.0);
    const spineY = 14.2 + Math.pow(zNorm, 0.88) * 6.0 + Math.sin(zNorm * Math.PI) * 1.1;
    const archDrop = (1.0 - Math.cos(xNorm * Math.PI * 0.5)) * (2.6 + zNorm * 1.6);
    vPos.setXYZ(i, vx, spineY - archDrop, worldZ);
  }
  vPos.needsUpdate = true;
  vaultGeo.computeVertexNormals();
  vaultGeo.computeBoundingBox();
  vaultGeo.computeBoundingSphere();
  const starVaultMesh = new THREE.Mesh(vaultGeo, starVaultMat);
  starVaultMesh.renderOrder = -8;
  group.add(starVaultMesh);

  // 左右侧墙高处皇家星蓝封边（衔接原侧墙顶 y=15.4 至升穹拱顶，杜绝侧移露空）
  const spandrelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162d66,
    roughness: 0.78,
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

  // 4. 双组宏伟 3D 蓝金星象仪天球环轨（后殿高穹星象仪 + 中殿穹顶星冠天球仪，避开中央玫瑰窗视线！）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const runeBandTex = createZodiacRuneBandTexture(THREE, tracker);

  // 4.1 后殿高穹巨型蓝金星象仪（严格置于凯旋石拱后方深度 z=-18.0、y=15.8，最前缘 z=-11.8 < -10.58，绝不切穿石拱冠！）
  const apseAstrolabe = buildAstrolabeSphereAssembly(THREE, tracker, {
    outerRadius: 6.2,
    midRadius: 4.9,
    innerRadius: 3.4,
    outerTube: 0.078,
    midTube: 0.060,
    innerTube: 0.048,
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
  apseAstrolabe.group.position.set(0, 15.8, -18.0);
  apseAstrolabe.group.rotation.x = 0.16;
  group.add(apseAstrolabe.group);

  // 4.2 中殿天顶星冠天球仪（高抬至穹顶高处 y=16.8、z=-5.2，彻底让出凯旋拱顶净空，零金环/白菱晶/符文带切穿拱冠！）
  const naveAstrolabe = buildAstrolabeSphereAssembly(THREE, tracker, {
    outerRadius: 4.2,
    midRadius: 3.2,
    innerRadius: 2.2,
    outerTube: 0.058,
    midTube: 0.046,
    innerTube: 0.036,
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
  naveAstrolabe.group.position.set(0, 16.8, -5.2);
  naveAstrolabe.group.rotation.x = 0.08;
  group.add(naveAstrolabe.group);

  // 贯通穹顶极星与圣龛的纤细星穹圣光轴丝（严格置于石拱后方，克制柔辉，绝不过曝）
  const zenithAxisMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.07,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const zenithAxis = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.05, 0.28, 12.5, 12, 1, true)),
    zenithAxisMat
  );
  zenithAxis.position.set(0, 17.8, -18.2);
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

  // 6. R7 礼堂高窗与巨型玫瑰窗倾泻的蓝紫罗兰×香槟金星穹圣光微尘（H.createSunbeamDustMotes）
  const moteDensity = isSoftware ? 0.58 : 1.0;
  const sunbeamMotes = [];

  for (let i = 0; i < REAR_GOTHIC_WINDOWS.length; i++) {
    const ws = REAR_GOTHIC_WINDOWS[i];
    const colors = ws.theme === 'starry'
      ? [0xc98af8, 0xf7d78c, 0x4fd4fa, 0x8a5ce8]
      : ws.theme === 'frost'
        ? [0x4fd4fa, 0xc98af8, 0x2d63e0, 0xf7d78c]
        : [0x8a5ce8, 0x2d63e0, 0xf7d78c, 0x4fd4fa];

    const bm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(34 * moteDensity),
      width: ws.w * 1.15,
      height: 6.4,
      depth: 3.4,
      colors,
      size: 16,
      opacity: 0.42,
      speed: 0.24,
      seed: 401 + i * 31,
    });
    bm.position.set(ws.x + 1.05, ws.y - 2.45, -7.65);
    bm.rotation.set(-0.56, 0, 0.22);
    group.add(bm);
    sunbeamMotes.push(bm);
  }

  // 中央巨型蓝紫玫瑰彩窗 35° 斜泻向主讲台与穹顶的星穹圣光光尘柱（细腻宝石蓝×冰青×紫晶×淡金微尘，零白雾过曝！）
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(78 * moteDensity),
    width: 6.0,
    height: 8.4,
    depth: 5.6,
    colors: [0x2d63e0, 0x4fd4fa, 0x8a5ce8, 0xc98af8, 0xf7d78c],
    size: 18,
    opacity: 0.42,
    speed: 0.22,
    seed: 701,
  });
  roseMotes.position.set(1.25, 6.2, -6.6);
  roseMotes.rotation.set(-0.58, 0, 0.20);
  group.add(roseMotes);
  sunbeamMotes.push(roseMotes);

  // 圣龛深处高空蓝金极光柔晕精灵（严格控制 opacity <= 0.10，呈现清透冰蓝色阶！）
  let apseAura = null;
  let apseAuraMat = null;
  if (glowTex) {
    apseAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7ab8ff,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    apseAura = new THREE.Sprite(apseAuraMat);
    apseAura.position.set(0, 12.4, -18.5);
    apseAura.scale.set(20, 12, 1);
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
        0.46 + sunF * 0.08 + duskF * 0.08 + nightF * 0.10 + flash * 0.20;
    }

    // 2. 升穹蓝金星图拱顶辉度响应
    tmpCol.copy(colVaultDay);
    if (duskF > 0.01) tmpCol.lerp(colVaultDusk, duskF * 0.55);
    if (nightF > 0.01) tmpCol.lerp(colVaultNight, nightF * 0.72);
    starVaultMat.emissive.copy(tmpCol);
    starVaultMat.emissiveIntensity =
      0.34 + sunF * 0.06 + duskF * 0.14 + nightF * 0.20 + flash * 0.28;

    // 3. 半透彩窗按各自基准透光度轻柔联动（保留高窗宝石饱和度与玫瑰窗 0.90–0.94 稳定隔离重影）
    const glassDelta = duskF * 0.04 + nightF * 0.04;
    for (let i = 0; i < translucentPanes.length; i++) {
      const tp = translucentPanes[i];
      tp.mat.opacity = Math.min(tp.maxOpacity || 0.86, tp.baseOpacity + glassDelta);
    }

    // 4. 双组 3D 蓝金星象仪天球环轨优雅进动与呼吸（始终严格居于石拱后方/上方净空）
    apseAstrolabe.group.position.y = 15.8 + Math.sin(safeElapsed * 0.48) * 0.16;
    naveAstrolabe.group.position.y = 16.8 + Math.cos(safeElapsed * 0.56) * 0.12;
    apseAstrolabe.update(safeElapsed, env);
    naveAstrolabe.update(safeElapsed, env);

    zenithAxisMat.opacity = Math.min(
      0.11,
      (0.06 + duskF * 0.02 + nightF * 0.03 + flash * 0.05) * (0.86 + 0.14 * Math.sin(safeElapsed * 1.5))
    );

    // 5. 深景星海缓慢漂移微颤
    starSeaPoints.rotation.y = Math.sin(safeElapsed * 0.08) * 0.025;
    starSeaMat.opacity = Math.min(
      0.72,
      (0.46 + duskF * 0.12 + nightF * 0.18 + flash * 0.18) * Math.max(0.5, 1.0 - fog * 0.35)
    );

    if (apseAura && apseAuraMat) {
      tmpCol.copy(colAuraDawn);
      if (duskF > 0.01) tmpCol.lerp(colAuraDusk, duskF * 0.52);
      if (nightF > 0.01) tmpCol.lerp(colAuraNight, nightF * 0.65);
      apseAuraMat.color.copy(tmpCol);
      apseAuraMat.opacity = Math.min(
        0.10,
        (0.065 + duskF * 0.02 + nightF * 0.025 + flash * 0.04) * (0.9 + 0.1 * Math.sin(safeElapsed * 0.95))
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
 * 阿斯拉 · 皇家星穹大礼堂 (auditorium) — 近景框景与中景建筑精修层（Near Layer）
 *
 * 设计铁律（严格零 import，零新增 PointLight，纯 LF，全资源由 H.createTracker() 回收）：
 *   1. R2 前景电影级框景（z = 5.12 > walkBounds.maxZ = 3.0，中轴 12.2m 视野 100% 通透）：
 *      - 三跨连续皇家哥特雕花石拱廊（H.createExtrudedGothicArch）与双联雪瓷柱头，无缝衔接基底 z=5.2 檐口；
 *      - 垂坠香槟金穗边皇家蓝丝绒帷幕与上拱角束腰垂幔（H.createDrapedFabricBanner），四机位零挡镜。
 *   2. R3 中景主殿柱廊与彩窗解积木化：
 *      - 左右侧墙增补 6 扇高耸哥特彩窗拱肋（H.createExtrudedGothicArch · tracery: true, stainedGlass: true, glassTheme: 'cobalt'）；
 *      - 后壁 6 扇高窗增补严格贴合窗洞内的精细雪瓷鎏金四叶圆窗棂与中横棂（零重框套娃）+ 2 处翼端钴蓝盲彩窗 + 中央圣龛巨型凯旋哥特拱；
 *      - 全场 8 根主石柱、6 根包厢托柱、二层阳台腰带与中央半圆三阶讲台增补 PBR 浮雕柱础、齿饰檐口与金线浮雕收边。
 *   3. R4 洁净雪瓷大理石地坪收边与全量接触阴影：
 *      - 彻底清除全部水洼贴片，保留纤尘不染的雪瓷大理石地坪与皇家华毯外沿极薄金丝压边；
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

  const plasterNormal = worldTex && worldTex.normals ? worldTex.normals.plaster : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const plasterRough = worldTex && worldTex.roughness ? worldTex.roughness.plaster : null;
  const marbleNormal = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironNormal = worldTex && worldTex.normals ? worldTex.normals.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const hasCavityAO = typeof H.applyVerticalCavityAO === 'function';
  function bakeCavityAO(geo, opts) {
    if (hasCavityAO && geo) H.applyVerticalCavityAO(geo, opts);
    return geo;
  }

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.30, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const baseN = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const baseB = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const baseR = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const tiled = rx !== 1 || ry !== 1;
    const nMap = baseN ? (tiled ? cloneRepeatMap(baseN, rx, ry) : baseN) : null;
    const bMap = !nMap && baseB ? (tiled ? cloneRepeatMap(baseB, rx, ry) : baseB) : null;
    const rMap = baseR ? (tiled ? cloneRepeatMap(baseR, rx, ry) : baseR) : null;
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

  function resolveStainedLancetTex(theme) {
    if (!worldTex) return null;
    if (theme === 'cathedral_violet' && typeof worldTex.artTexture === 'function') {
      const art = worldTex.artTexture('stained_lancet_cathedral_violet');
      if (art) return art;
    }
    return typeof worldTex.stainedGlass === 'function' ? worldTex.stainedGlass(theme) : null;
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
      sm.roughness = isMarble ? 0.68 : 0.74;
      sm.needsUpdate = true;
    }
    if (glassTheme && arch.glassMat) {
      const gTex = resolveStainedLancetTex(glassTheme);
      if (gTex) {
        const gm = arch.glassMat;
        const ud = gTex.userData || {};
        gm.map = gTex;
        gm.emissiveMap = ud.emissiveMap || gTex;
        if (ud.normalMap) {
          gm.normalMap = ud.normalMap;
          gm.normalScale = new THREE.Vector2(0.58, 0.58);
        }
        if (ud.roughnessMap) gm.roughnessMap = ud.roughnessMap;
        if (gm.color) gm.color.setHex(0xbacbf0);
        gm.emissive = new THREE.Color(0xc2ccf2);
        gm.emissiveIntensity = 0.82;
        gm.roughness = 0.22;
        gm.needsUpdate = true;
      }
    }
    return arch;
  }

  // =========================================================================
  // 共享雪瓷整石 / 皇家深蓝 / 锻金香槟 PBR 微颗粒材质库（含垂直槽影 AO 变体）
  // =========================================================================
  const mats = {
    porcelainRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0e7f3,
      ...makeStoneSurface('plaster', 1, 3, 0.34, 0.018),
      roughness: 0.72,
      metalness: 0.05,
    })),
    porcelainTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4dfef,
      ...makeStoneSurface('plaster', 1, 1, 0.34, 0.018),
      roughness: 0.70,
      metalness: 0.06,
    })),
    porcelainTrimAo: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4dfef,
      ...makeStoneSurface('plaster', 1, 1, 0.36, 0.018),
      roughness: 0.68,
      metalness: 0.06,
      vertexColors: hasCavityAO,
    })),
    marblePolished: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ebf6,
      ...makeStoneSurface('marble', 1, 1, 0.30, 0.016),
      roughness: 0.66,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e2f0,
      ...makeStoneSurface('marble', 1, 1, 0.32, 0.018),
      roughness: 0.68,
      metalness: 0.06,
    })),
    marblePlinthAo: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e2f0,
      ...makeStoneSurface('marble', 1, 1, 0.34, 0.018),
      roughness: 0.70,
      metalness: 0.06,
      vertexColors: hasCavityAO,
    })),
    leadCame: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2538,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.42,
      metalness: 0.58,
      envMapIntensity: 1.05,
    })),
    royalFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1641a6,
      ...makeStoneSurface('plaster', 8, 1, 0.22, 0.014),
      roughness: 0.56,
      metalness: 0.22,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4c068,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.18,
      roughness: 0.30,
      metalness: 0.84,
      envMapIntensity: 1.38,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa47c3e,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.16,
      roughness: 0.36,
      metalness: 0.80,
      envMapIntensity: 1.30,
    })),
  };

  const restorers = [];
  const gothicArches = [];
  const sideShafts = [];
  const swayingFabrics = [];
  const hemSkirts = [];
  const contactShadows = [];
  const sideCaustics = [];
  const aisleCaustics = [];

  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.36, { shape = 'oval', y = 0.010, rotY = 0, color = 0x1b3052 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    decal.renderOrder = 4;
    if (decal.material) {
      decal.material.depthWrite = false;
      decal.material.depthTest = true;
    }
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // =========================================================================
  // 一、R2 前景电影级框景外扩（z = 5.12，中央净宽扩大至 14.6m，释放 >15% 视野宽度！）
  //     三跨皇家哥特雕花石拱 + 雪瓷大理石双巨柱 + 柔褶深蓝天鹅绒金穗垂幔
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'auditorium_foreground_proscenium';
  group.add(fgGroup);

  // 三跨精准落回主簇柱 x = ±7.95 与外柱 x = ±22.40，pillarBases: false 彻底清除错位悬飘柱头汤碗！
  const fgArchSpecs = [
    { x: -15.175, width: 13.83 },
    { x:  0.0,    width: 15.28 },
    { x:  15.175, width: 13.83 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const arch = refineArch(H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 10.62,
      frameWidth: 0.62,
      depth: 0.64,
      springRatio: 0.65,
      color: 0xf0f6ff,
      accentColor: 0xe6c36b,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    }), { kind: 'marble' });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // 前景双联石柱接缝处精雕雪瓷基盘与拱肩鎏金菱星徽饰（x = ±7.95 已由 auditorium.js 部署雪瓷簇柱，外柱 x = ±22.4 补全壁柱）
  const coupledPierXs = [-22.4, -7.95, 7.95, 22.4];
  const pierBaseGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(1.66, 0.24, 1.06)), {
    shadowColor: 0x526992,
    bottomBand: 0.36,
    bottomStrength: 0.24,
    downwardStrength: 0.20,
  });
  const pierShaftGeo = tracker.geo(new THREE.BoxGeometry(0.24, 6.45, 0.82));
  const pierCapGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(1.62, 0.26, 0.96)), {
    shadowColor: 0x526992,
    bottomBand: 0.38,
    bottomStrength: 0.26,
    downwardStrength: 0.24,
  });
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.68, 0.08, 1.02));
  const pierCrownGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const isMainFramePier = Math.abs(Math.abs(px) - 7.95) < 0.2;
    const pBase = new THREE.Mesh(pierBaseGeo, mats.marblePlinthAo);
    pBase.position.set(px, 0.12, frontArchZ);
    const pGem = new THREE.Mesh(pierCrownGemGeo, mats.champagneGold);
    pGem.scale.set(0.85, 1.45, 0.48);
    pGem.position.set(px, 8.95, frontArchZ + 0.42);
    fgGroup.add(pBase, pGem);

    if (!isMainFramePier) {
      const pShaft = new THREE.Mesh(pierShaftGeo, mats.marblePolished);
      pShaft.position.set(px, 3.46, frontArchZ);
      const pCap = new THREE.Mesh(pierCapGeo, mats.porcelainTrimAo);
      pCap.position.set(px, 6.72, frontArchZ);
      const pGold = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
      pGold.position.set(px, 6.90, frontArchZ);
      fgGroup.add(pShaft, pCap, pGold);
    }
  }

  // 前景拱顶连续皇家蓝金浮雕檐带（与基底 z=5.20 y=10.74..10.95 檐口严密扣合）
  const fgBlueBelt = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(45.6, 0.34, 0.78)),
    mats.royalFrieze
  );
  fgBlueBelt.position.set(0, 10.52, frontArchZ);
  const fgGoldLip = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(45.8, 0.08, 0.86)),
    mats.champagneGold
  );
  fgGoldLip.position.set(0, 10.33, frontArchZ);
  fgGroup.add(fgBlueBelt, fgGoldLip);

  // 前景深蓝天鹅绒柔褶垂幔（延展至布底 y=0.030m 轻拂大理石地坪 + 连续编织金丝流苏裙边 + 优雅垂弧丝绸束带 + 贴地阴影，
  // 顶部金色横杆外端深嵌白石巨柱 + 柱壁雕花承重托架 + 内侧垂直金色悬吊链直拉至上层拱梁，彻底消除任何浮空无支撑观感！）
  const fgCurtainZ = 4.70;
  const fgCurtainH = 6.80;
  const fgCurtainY = 3.43; // 顶缘 3.43 + 3.40 = 6.83 齐平承幔金梁；布底 0.030m 轻拂地面，零 20cm 悬空缝！
  const fgCurtainTopY = fgCurtainY + fgCurtainH * 0.5;
  const fgCurtainWaistY = fgCurtainTopY - fgCurtainH * 0.62; // 严格对准 H.createDrapedFabricBanner 束腰凹点 y ≈ 2.614m
  const fgCurtainSpecs = [
    { x: -21.12, w: 0.86, side: -1, pierX: -22.40, phase: 0.3 },
    { x: -9.18,  w: 0.86, side:  1, pierX:  -7.95, phase: 1.1 },
    { x: -6.72,  w: 0.86, side: -1, pierX:  -7.95, phase: 1.9 }, // hero 左侧框景垂幔
    { x:  6.72,  w: 0.86, side:  1, pierX:   7.95, phase: 2.7 }, // hero 右侧框景垂幔
    { x:  9.18,  w: 0.86, side: -1, pierX:   7.95, phase: 3.5 },
    { x:  21.12, w: 0.86, side:  1, pierX:  22.40, phase: 4.3 },
  ];

  // 程序化细腻连续编织香槟金丝流苏裙边贴图（替代僵硬圆柱火柴棍！）
  function createBraidedHemFringeTexture() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return null;
    g.clearRect(0, 0, 512, 128);
    // 顶部精编金蓝织锦镶边带
    const topBar = g.createLinearGradient(0, 0, 0, 42);
    topBar.addColorStop(0.0, '#c89e48');
    topBar.addColorStop(0.35, '#eed082');
    topBar.addColorStop(0.70, '#b58934');
    topBar.addColorStop(1.0, '#8d6420');
    g.fillStyle = topBar;
    g.fillRect(0, 0, 512, 42);
    // 编织斜纹珠线
    g.strokeStyle = 'rgba(255, 245, 206, 0.72)';
    g.lineWidth = 2.2;
    for (let x = -16; x < 528; x += 14) {
      g.beginPath();
      g.moveTo(x, 6);
      g.lineTo(x + 12, 34);
      g.stroke();
    }
    g.fillStyle = '#143278';
    g.fillRect(0, 14, 512, 8);
    g.fillStyle = '#f3d991';
    g.fillRect(0, 36, 512, 7);
    // 下部高密柔细丝绸流苏梳须（连续柔和垂坠，杜绝离散橙棒！）
    for (let x = 0; x < 512; x += 4) {
      const alt = (x >> 2) % 3;
      const len = 64 + ((x * 13) % 14);
      const sg = g.createLinearGradient(0, 42, 0, 42 + len);
      sg.addColorStop(0.0, alt === 0 ? '#ebd088' : (alt === 1 ? '#d4ae58' : '#c0953e'));
      sg.addColorStop(0.75, alt === 0 ? '#d8b460' : '#b78b36');
      sg.addColorStop(1.0, 'rgba(180, 138, 56, 0.0)');
      g.fillStyle = sg;
      g.fillRect(x, 42, 3.2, len);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const braidedHemTex = createBraidedHemFringeTexture();
  const braidedHemMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(braidedHemTex ? { map: braidedHemTex } : {}),
    color: 0xf4dca0,
    roughness: 0.56,
    metalness: 0.42,
    transparent: true,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
  }));
  const silkCordMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfb962,
    roughness: 0.54,
    metalness: 0.44,
  }));
  const silkTasselHeadGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.012),
    new THREE.Vector2(0.032, 0.038),
    new THREE.Vector2(0.018, 0.068),
    new THREE.Vector2(0.024, 0.088),
    new THREE.Vector2(0.002, 0.095),
  ], 12));
  const silkTasselSkirtGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.16),
    new THREE.Vector2(0.038, -0.155),
    new THREE.Vector2(0.030, -0.06),
    new THREE.Vector2(0.020, 0.0),
    new THREE.Vector2(0.002, 0.0),
  ], 14));
  const rosettePlateGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.078, 0.036, 16));
  rosettePlateGeo.rotateZ(Math.PI * 0.5);
  const rosetteRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.012, 8, 18));
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.56, 0.36));
  const bracketCapGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.09, 0.42));
  const bracketReturnLen = Math.max(0.24, Math.abs(frontArchZ - fgCurtainZ) + 0.14);
  const bracketReturnGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.10, bracketReturnLen));
  const pelmetFinialGeo = tracker.geo(new THREE.SphereGeometry(0.052, 12, 10));
  const pierCollarRingGeo = tracker.geo(new THREE.TorusGeometry(0.60, 0.044, 10, 32));
  pierCollarRingGeo.rotateX(Math.PI * 0.5);
  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.011, 6, 12));
  chainLinkGeo.scale(0.68, 1.25, 1.0);
  const chainCollarGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.016, 8, 16));
  chainCollarGeo.rotateY(Math.PI * 0.5);
  const ceilingAnchorLen = Math.max(0.32, Math.abs(frontArchZ - fgCurtainZ) + 0.24);
  const ceilingAnchorGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.13, ceilingAnchorLen));
  const ceilingEyeGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.014, 8, 16));
  const chainTopY = 10.29; // 严密咬合上层前景蓝金檐带 fgGoldLip (y=10.33) 下沿
  const chainBotY = fgCurtainTopY + 0.07;
  const chainSpan = Math.max(0.5, chainTopY - chainBotY);
  const chainCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, chainSpan, 8));
  const collaredPiers = new Set();

  // 构造随垂幔 7 褶波浪严密贴合底摆的连续编织流苏裙边几何体
  function buildPleatedHemSkirtGeo(w, pleats = 7, foldDepth = 0.15) {
    const geo = new THREE.PlaneGeometry(w * 0.99, 0.092, 24, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const u = px / (w * 0.99) + 0.5;
      const pz = Math.sin(u * pleats * Math.PI * 2) * foldDepth
        + Math.sin(u * pleats * Math.PI * 4 + 0.6) * (foldDepth * 0.24);
      pos.setXYZ(i, px, py, pz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const fgHemSkirtGeo = buildPleatedHemSkirtGeo(0.86, 7, 0.15);

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cc = fgCurtainSpecs[i];
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: fgCurtainH,
      primaryColor: '#13378c',
      accentColor: '#e6c36b',
      emblem: 'none',
      pleats: 7,
      foldDepth: 0.15,
      tieBack: true,
      fringe: false,
      withRod: false,
      anchor: 'center',
    });
    drape.position.set(cc.x, fgCurtainY, fgCurtainZ);
    fgGroup.add(drape);
    registerFabric(drape, cc.phase, 0.45);

    // 连续细腻编织香槟金流苏下摆裙边（紧贴布底 y=0.030m 轻垂至 y≈0.004m，零橙色火柴棍！）
    const hemSkirt = new THREE.Mesh(fgHemSkirtGeo, braidedHemMat);
    hemSkirt.position.set(cc.x, 0.044, fgCurtainZ + 0.004);
    fgGroup.add(hemSkirt);
    hemSkirts.push({ mesh: hemSkirt, baseZ: fgCurtainZ + 0.004, phase: cc.phase });

    // 垂幔底摆柔暗冷灰蓝接地接触阴影（彻底锚定垂坠质感）
    addContactShadow(cc.x, fgCurtainZ, cc.w * 1.24, 0.58, 0.44, { shape: 'oval', y: 0.011, color: 0x0e1936 });

    // 横杆外端深嵌白石巨柱内部 + 柱壁金色雕花承重托架 + 横杆内侧垂直拉至上层拱梁的金色悬吊链条（零浮空！）
    const dirFromPier = Math.sign(cc.x - cc.pierX) || 1;
    const rodY = fgCurtainTopY + 0.02;
    const anchorX = cc.pierX; // 外端一路延伸并实心嵌入前景白石巨柱中心，杜绝透视空气缝！
    const pierFaceX = cc.pierX + dirFromPier * 0.52;
    const tipX = cc.x + dirFromPier * (cc.w * 0.5 + 0.05);
    const armLen = Math.abs(tipX - anchorX);
    const armMidX = (anchorX + tipX) * 0.5;
    const wallPlateZ = frontArchZ - 0.14;

    // 1) 前景主白石巨柱环柱金色承重托箍（每根主巨柱去重安装一环）
    if (Math.abs(Math.abs(cc.pierX) - 7.95) < 0.2 && !collaredPiers.has(cc.pierX)) {
      collaredPiers.add(cc.pierX);
      const collarRing = new THREE.Mesh(pierCollarRingGeo, mats.champagneGold);
      collarRing.position.set(cc.pierX, rodY, frontArchZ);
      const collarRingLow = new THREE.Mesh(pierCollarRingGeo, mats.antiqueBronze);
      collarRingLow.position.set(cc.pierX, rodY - 0.44, frontArchZ);
      fgGroup.add(collarRing, collarRingLow);
    }

    // 2) 巨柱侧壁实体雕花金色承重墙座 + 实心回壁悬臂梁 + 贯穿圆柱主横杆与顶部方形承幔梁
    const wallPlate = new THREE.Mesh(bracketPlateGeo, mats.champagneGold);
    wallPlate.position.set(pierFaceX, rodY - 0.22, wallPlateZ);
    const wallCapTop = new THREE.Mesh(bracketCapGeo, mats.antiqueBronze);
    wallCapTop.position.set(pierFaceX, rodY + 0.06, wallPlateZ);
    const wallCapBot = new THREE.Mesh(bracketCapGeo, mats.antiqueBronze);
    wallCapBot.position.set(pierFaceX, rodY - 0.48, wallPlateZ);

    const bracketReturnCore = new THREE.Mesh(bracketReturnGeo, mats.champagneGold);
    bracketReturnCore.position.set(anchorX, rodY, (frontArchZ + fgCurtainZ) * 0.5);
    const bracketReturnSide = new THREE.Mesh(bracketReturnGeo, mats.champagneGold);
    bracketReturnSide.position.set(pierFaceX, rodY, (frontArchZ + fgCurtainZ) * 0.5);

    const pelmetBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(armLen, 0.078, 0.105)),
      mats.champagneGold
    );
    pelmetBar.position.set(armMidX, rodY, fgCurtainZ);
    const curtainRod = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, armLen + 0.06, 14)),
      mats.champagneGold
    );
    curtainRod.rotation.z = Math.PI * 0.5;
    curtainRod.position.set(armMidX, rodY - 0.045, fgCurtainZ + 0.015);
    const innerKnob = new THREE.Mesh(pelmetFinialGeo, mats.champagneGold);
    innerKnob.position.set(tipX + dirFromPier * 0.03, rodY - 0.01, fgCurtainZ);

    // 3) 巨柱可见石面斜撑至横杆中段的粗壮雕花卷草金色斜托臂
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pierFaceX, rodY - 0.45, wallPlateZ),
      new THREE.Vector3(pierFaceX + dirFromPier * 0.28, rodY - 0.28, (wallPlateZ + fgCurtainZ) * 0.5),
      new THREE.Vector3(cc.x - dirFromPier * 0.16, rodY - 0.12, fgCurtainZ),
      new THREE.Vector3(cc.x + dirFromPier * 0.08, rodY - 0.03, fgCurtainZ),
    ]);
    const scrollStrut = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(strutCurve, 16, 0.028, 8, false)),
      mats.champagneGold
    );
    const strutScrollRing = new THREE.Mesh(rosetteRingGeo, mats.antiqueBronze);
    strutScrollRing.position.set(pierFaceX + dirFromPier * 0.24, rodY - 0.18, (wallPlateZ + fgCurtainZ) * 0.5);
    fgGroup.add(
      wallPlate, wallCapTop, wallCapBot,
      bracketReturnCore, bracketReturnSide,
      pelmetBar, curtainRod, innerKnob, scrollStrut, strutScrollRing
    );

    // 4) 横杆内侧上方垂直拉至上层拱梁的金色悬吊链条 + 顶部拱梁锚固吊耳托座
    const chainX = cc.x + dirFromPier * (cc.w * 0.34);
    const chainCollar = new THREE.Mesh(chainCollarGeo, mats.champagneGold);
    chainCollar.position.set(chainX, rodY, fgCurtainZ);
    const chainCore = new THREE.Mesh(chainCoreGeo, mats.champagneGold);
    chainCore.position.set(chainX, (chainBotY + chainTopY) * 0.5, fgCurtainZ);
    const ceilingAnchor = new THREE.Mesh(ceilingAnchorGeo, mats.champagneGold);
    ceilingAnchor.position.set(chainX, chainTopY, (frontArchZ + fgCurtainZ) * 0.5);
    const ceilingEye = new THREE.Mesh(ceilingEyeGeo, mats.antiqueBronze);
    ceilingEye.position.set(chainX, chainTopY - 0.06, fgCurtainZ);
    fgGroup.add(chainCollar, chainCore, ceilingAnchor, ceilingEye);

    const linkStep = 0.082;
    const linkCount = Math.floor(chainSpan / linkStep);
    for (let li = 0; li < linkCount; li++) {
      const link = new THREE.Mesh(chainLinkGeo, li % 2 === 0 ? mats.champagneGold : mats.antiqueBronze);
      link.position.set(chainX, chainBotY + (li + 0.5) * linkStep, fgCurtainZ);
      if (li % 2 === 1) link.rotation.y = Math.PI * 0.5;
      fgGroup.add(link);
    }

    // 柱身鎏金玫瑰挂钩 + 优雅悬垂弧形双股编织金丝绸束带（自然抱紧束腰褶皱，告别笔直横穿铜烤串杆！）
    const colHookX = cc.pierX + dirFromPier * 0.55;
    const colHookY = fgCurtainWaistY + 0.24;
    const colHookZ = frontArchZ - 0.14;
    const rosettePlate = new THREE.Mesh(rosettePlateGeo, mats.champagneGold);
    rosettePlate.position.set(colHookX, colHookY, colHookZ);
    const rosetteLoop = new THREE.Mesh(rosetteRingGeo, mats.champagneGold);
    rosetteLoop.position.set(colHookX + dirFromPier * 0.03, colHookY - 0.02, colHookZ - 0.03);
    fgGroup.add(rosettePlate, rosetteLoop);

    const waistOutX = cc.x - dirFromPier * 0.27;
    const waistInX = cc.x + dirFromPier * 0.28;
    const frontTieCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(colHookX + dirFromPier * 0.03, colHookY - 0.03, colHookZ - 0.03),
      new THREE.Vector3((colHookX + waistOutX) * 0.5, fgCurtainWaistY + 0.06, (colHookZ + fgCurtainZ) * 0.5 + 0.05),
      new THREE.Vector3(waistOutX, fgCurtainWaistY - 0.01, fgCurtainZ + 0.14),
      new THREE.Vector3(cc.x, fgCurtainWaistY - 0.04, fgCurtainZ + 0.19),
      new THREE.Vector3(waistInX, fgCurtainWaistY - 0.01, fgCurtainZ + 0.11),
      new THREE.Vector3(waistInX - dirFromPier * 0.04, fgCurtainWaistY + 0.02, fgCurtainZ - 0.08),
    ]);
    const backTieCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(colHookX + dirFromPier * 0.02, colHookY - 0.04, colHookZ - 0.05),
      new THREE.Vector3((colHookX + waistOutX) * 0.5, fgCurtainWaistY + 0.04, fgCurtainZ - 0.08),
      new THREE.Vector3(cc.x, fgCurtainWaistY - 0.01, fgCurtainZ - 0.15),
      new THREE.Vector3(waistInX - dirFromPier * 0.04, fgCurtainWaistY + 0.02, fgCurtainZ - 0.08),
    ]);
    const frontCord = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(frontTieCurve, 20, 0.021, 8, false)),
      silkCordMat
    );
    const backCord = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(backTieCurve, 14, 0.017, 6, false)),
      silkCordMat
    );
    fgGroup.add(frontCord, backCord);

    // 束带内侧双股自然弧垂丝绸穗坠（柔顺贴褶轻垂）
    const knotX = waistInX - dirFromPier * 0.02;
    const knotY = fgCurtainWaistY - 0.02;
    const knotZ = fgCurtainZ + 0.12;
    [
      { dx: -0.025, dz: 0.02, len: 0.24 },
      { dx:  0.032, dz: -0.01, len: 0.30 },
    ].forEach((ts) => {
      const tx = knotX + dirFromPier * ts.dx;
      const tz = knotZ + ts.dz;
      const dropCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(knotX, knotY, knotZ),
        new THREE.Vector3(tx, knotY - ts.len * 0.45, tz + 0.025),
        new THREE.Vector3(tx + dirFromPier * 0.012, knotY - ts.len, tz + 0.015),
      ]);
      const tCord = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(dropCurve, 10, 0.011, 6, false)),
        silkCordMat
      );
      const tHead = new THREE.Mesh(silkTasselHeadGeo, mats.champagneGold);
      tHead.position.set(tx + dirFromPier * 0.012, knotY - ts.len - 0.07, tz + 0.015);
      const tSkirt = new THREE.Mesh(silkTasselSkirtGeo, silkCordMat);
      tSkirt.position.set(tx + dirFromPier * 0.012, knotY - ts.len - 0.07, tz + 0.015);
      fgGroup.add(tCord, tHead, tSkirt);
    });
  }

  // =========================================================================
  // 二、R3 中景主殿柱廊、蓝宝石哥特彩窗拱肋与二层包厢零穿模精雕
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'auditorium_midground_architecture';
  group.add(midGroup);

  // 辅助：为彩绘玻璃尖拱窗嵌装暗钢靛 #1E2538 铅条窗格（竖棂 + 铁横挡 + 菱格斜铅条，勾勒教堂宝石玻璃质感）
  function addLancetLeadCames(archGroup, innerW, totalH, springRatio = 0.56, zOff = 0.015) {
    const springY = totalH * springRatio;
    const apexY = Math.max(springY + 0.35, totalH - 0.28);
    const hw = innerW * 0.48;
    // 中央与双侧 1/4 竖向暗钢靛铅条
    [-hw * 0.50, 0, hw * 0.50].forEach((lx, idx) => {
      const hBar = idx === 0 || idx === 2 ? springY + (apexY - springY) * 0.45 : apexY - 0.08;
      const bar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(idx === 1 ? 0.032 : 0.020, hBar, 0.016)),
        mats.leadCame
      );
      bar.position.set(lx, hBar * 0.5 + 0.04, zOff);
      archGroup.add(bar);
    });
    // 4 道横向铁拉筋横挡（Saddle Bars）
    const saddleYs = [springY * 0.24, springY * 0.52, springY * 0.78, springY + (apexY - springY) * 0.28];
    saddleYs.forEach((sy, sIdx) => {
      const spanScale = sIdx === 3 ? 0.74 : 0.96;
      const sBar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(innerW * spanScale, 0.022, 0.018)),
        mats.leadCame
      );
      sBar.position.set(0, sy, zOff + 0.002);
      archGroup.add(sBar);
    });
    // 菱格交叉斜铅条（严格收于竖向主窗膛内）
    const diagRows = [springY * 0.36, springY * 0.66];
    const diagLen = Math.min(innerW * 0.76, springY * 0.44);
    const diagGeo = tracker.geo(new THREE.BoxGeometry(diagLen, 0.014, 0.012));
    diagRows.forEach((dy) => {
      [-0.74, 0.74].forEach((rot) => {
        const dBar = new THREE.Mesh(diagGeo, mats.leadCame);
        dBar.position.set(0, dy, zOff - 0.001);
        dBar.rotation.z = rot;
        archGroup.add(dBar);
      });
    });
  }

  // 2.1 左右侧墙 6 扇高耸蓝紫罗兰大教堂哥特彩窗拱肋 + 暗钢靛 #1E2538 铅条 + 超柔斜射雾薰衣草/冰蓝光柱
  const sideWindowSpecs = [
    { x: -21.62, z: -7.15, ry:  Math.PI * 0.5, y: 4.72, w: 2.20, h: 5.18, shaftCol: 0xb7a4f6 },
    { x: -21.62, z: -4.25, ry:  Math.PI * 0.5, y: 4.72, w: 2.15, h: 5.18, shaftCol: 0x8bc6fa },
    { x: -21.62, z:  3.85, ry:  Math.PI * 0.5, y: 4.72, w: 2.05, h: 5.18, shaftCol: 0xc2aaf8 },
    { x:  21.62, z: -7.15, ry: -Math.PI * 0.5, y: 4.72, w: 2.20, h: 5.18, shaftCol: 0xb7a4f6 },
    { x:  21.62, z: -4.25, ry: -Math.PI * 0.5, y: 4.72, w: 2.15, h: 5.18, shaftCol: 0x8bc6fa },
    { x:  21.62, z:  3.85, ry: -Math.PI * 0.5, y: 4.72, w: 2.05, h: 5.18, shaftCol: 0xc2aaf8 },
  ];
  for (let i = 0; i < sideWindowSpecs.length; i++) {
    const sw = sideWindowSpecs[i];
    const sArch = refineArch(H.createExtrudedGothicArch(tracker, {
      width: sw.w,
      height: sw.h,
      frameWidth: 0.24,
      depth: 0.26,
      springRatio: 0.56,
      color: 0xe0e8f4,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cathedral_violet',
      pillarBases: true,
      withShadow: false,
    }), { kind: 'marble', glassTheme: 'cathedral_violet' });
    addLancetLeadCames(sArch, sw.w, sw.h, 0.56, 0.016);
    sArch.position.set(sw.x, sw.y, sw.z);
    sArch.rotation.y = sw.ry;
    midGroup.add(sArch);
    gothicArches.push(sArch);

    // 侧墙高窗 36° 斜泻向侧廊与观礼席的雾薰衣草/冰青/淡金超柔光柱（空气存在感微提 +18%，opacity 0.118-0.178，羽化边缘零硬锥边界）
    if (typeof H.createVolumetricShaft === 'function') {
      const inwardSign = sw.x < 0 ? 1 : -1;
      const sideShaft = H.createVolumetricShaft(tracker, {
        topR: sw.w * 0.54,
        botR: sw.w * 0.96,
        height: 9.4,
        color: sw.shaftCol,
        opacity: 0.142,
        readabilityBoost: 0.62,
        streakIntensity: 0.70,
        tintWeight: 0.66,
      });
      const smat = sideShaft && sideShaft.mesh && sideShaft.mesh.material;
      if (smat && typeof smat.fragmentShader === 'string') {
        let sfs = smat.fragmentShader;
        if (sfs.includes('float botRaw = smoothstep(0.0, 0.38, vUv.y);')) {
          sfs = sfs
            .replace('float botRaw = smoothstep(0.0, 0.38, vUv.y);', 'float botRaw = smoothstep(0.0, 0.56, vUv.y);')
            .replace('float botFade = botRaw * botRaw * (1.32 - 0.32 * botRaw);', 'float botFade = pow(botRaw, 1.65);');
        }
        const origEdgeGauss = 'float edgeGauss = exp(-pow(1.0 - ndotv, 2.0) * 5.0) * smoothstep(0.0, 0.20, ndotv);';
        if (sfs.includes(origEdgeGauss)) {
          sfs = sfs.replace(
            origEdgeGauss,
            'float edgeGauss = exp(-pow(1.0 - ndotv, 2.0) * 5.2) * smoothstep(0.0, 0.32, ndotv);'
          );
        } else if (sfs.includes('smoothstep(0.0, 0.20, ndotv)')) {
          sfs = sfs.replace('smoothstep(0.0, 0.20, ndotv)', 'smoothstep(0.0, 0.32, ndotv)');
        }
        const origBeamCol = 'vec3 beamCol = mix(uColor, coreWhite, rayHighlight);';
        if (sfs.includes(origBeamCol)) {
          sfs = sfs.replace(
            origBeamCol,
            'vec3 gradCyanViolet = mix(vec3(0.62, 0.88, 1.0), vec3(0.77, 0.67, 0.99), smoothstep(0.16, 0.84, vUv.y));\n' +
            '          vec3 gradGold = vec3(1.0, 0.91, 0.72);\n' +
            '          vec3 softGrad = mix(gradCyanViolet, gradGold, clamp(smoothstep(0.54, 0.94, vUv.y) * 0.56 + pow(s1, 2.0) * 0.22, 0.0, 0.68));\n' +
            '          vec3 beamCol = mix(mix(uColor, softGrad, 0.26), coreWhite, rayHighlight);'
          );
        }
        if (sfs !== smat.fragmentShader) {
          smat.fragmentShader = sfs;
          smat.needsUpdate = true;
        }
      }
      sideShaft.mesh.position.set(sw.x + inwardSign * 2.95, sw.y + 0.45, sw.z + 0.65);
      sideShaft.mesh.rotation.set(-0.14, 0, inwardSign * 0.62);
      midGroup.add(sideShaft.mesh);
      sideShafts.push({ handle: sideShaft, baseOpacity: 0.142 });
    }
  }

  // 2.2 后壁 6 扇高窗：彻底移除错位重复外层尖拱石框（消灭三层套娃劈窗！），仅在窗洞内精镶严格对齐的四叶圆窗花与细十字窗棂
  const rearWinTracerySpecs = [
    { x: -16.8, botY: 5.66, springY: 8.50, apexY: 9.80, w: 2.10 },
    { x: -11.6, botY: 5.65, springY: 8.56, apexY: 9.93, w: 2.20 },
    { x: -6.9,  botY: 5.65, springY: 8.56, apexY: 9.93, w: 2.20 },
    { x:  6.9,  botY: 5.65, springY: 8.56, apexY: 9.93, w: 2.20 },
    { x:  11.6, botY: 5.65, springY: 8.56, apexY: 9.93, w: 2.20 },
    { x:  16.8, botY: 5.66, springY: 8.50, apexY: 9.80, w: 2.10 },
  ];
  for (let i = 0; i < rearWinTracerySpecs.length; i++) {
    const rw = rearWinTracerySpecs[i];
    const traceryZ = -10.31;
    const midY = rw.botY + (rw.springY - rw.botY) * 0.50;
    const ocY = rw.springY + (rw.apexY - rw.springY) * 0.44;
    const ocR = rw.w * 0.155;

    // 窗洞内精细中横棂（雪瓷石芯 + 极细香槟金嵌线）
    const midTransom = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w - 0.04, 0.036, 0.036)),
      mats.porcelainTrim
    );
    midTransom.position.set(rw.x, midY, traceryZ);
    const midGoldFillet = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w - 0.08, 0.014, 0.042)),
      mats.champagneGold
    );
    midGoldFillet.position.set(rw.x, midY, traceryZ + 0.004);
    midGroup.add(midTransom, midGoldFillet);

    // 尖拱上腔严格内嵌哥特圆花窗棂 + 香槟金四叶内瓣（100% 居于基底窗尖拱之内，零越界！）
    const ocStone = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ocR, 0.026, 8, 28)),
      mats.porcelainTrim
    );
    ocStone.position.set(rw.x, ocY, traceryZ);
    const ocGold = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ocR * 0.72, 0.013, 6, 24)),
      mats.champagneGold
    );
    ocGold.position.set(rw.x, ocY, traceryZ + 0.005);
    midGroup.add(ocStone, ocGold);

    const lobeR = ocR * 0.30;
    const lobeDist = ocR * 0.44;
    const lobeGeo = tracker.geo(new THREE.TorusGeometry(lobeR, 0.011, 6, 14));
    for (let k = 0; k < 4; k++) {
      const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const lobe = new THREE.Mesh(lobeGeo, mats.champagneGold);
      lobe.position.set(rw.x + Math.cos(ka) * lobeDist, ocY + Math.sin(ka) * lobeDist, traceryZ + 0.004);
      midGroup.add(lobe);
    }

    // 基底石窗台前缘贴合香槟金细压线（严密贴合 createGothicWindow 斜坡窗台，零多余方条！）
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w + 0.56, 0.036, 0.045)),
      mats.champagneGold
    );
    sillGold.position.set(rw.x, rw.botY - 0.11, -9.97);
    midGroup.add(sillGold);
  }

  // 2.3 后壁左右翼端（管风琴下方净跨空墙段 x=±20.62，宽 1.48m 严格避让 ±19.2 主簇柱与 ±21.75 侧墙！）
  [-20.62, 20.62].forEach((ex) => {
    const endArch = refineArch(H.createExtrudedGothicArch(tracker, {
      width: 1.48,
      height: 4.30,
      frameWidth: 0.16,
      depth: 0.22,
      springRatio: 0.58,
      color: 0xe0e8f4,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cathedral_violet',
      pillarBases: true,
      withShadow: false,
    }), { kind: 'marble', glassTheme: 'cathedral_violet' });
    addLancetLeadCames(endArch, 1.48, 4.30, 0.58, 0.015);
    endArch.position.set(ex, 0.85, -10.22);
    midGroup.add(endArch);
    gothicArches.push(endArch);
  });

  // 2.4 中央圣龛凯旋巨型哥特尖拱（完整框起阿斯拉主挂毯圣龛、上方蓝紫大教堂玫瑰彩窗及后殿星穹纵深）
  const apseTriumphalArch = refineArch(H.createExtrudedGothicArch(tracker, {
    width: 9.85,
    height: 13.45,
    frameWidth: 0.44,
    depth: 0.46,
    springRatio: 0.66,
    color: 0xf1f6ff,
    accentColor: 0xe6c36b,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  }), { kind: 'marble' });
  apseTriumphalArch.position.set(0, 0.84, -9.68);
  midGroup.add(apseTriumphalArch);
  gothicArches.push(apseTriumphalArch);

  // 中央超巨型玫瑰彩窗对齐 stained_rose_cathedral_violet 完整 PBR 通道（暗铅法线 + 柔光自发光，绝不烧白！）
  if (built && built.group && worldTex) {
    const roseTex = (typeof worldTex.artTexture === 'function' ? worldTex.artTexture('stained_rose_cathedral_violet') : null)
      || (typeof worldTex.roseWindow === 'function' ? worldTex.roseWindow('cathedral_violet') : null);
    if (roseTex) {
      const rUd = roseTex.userData || {};
      built.group.updateMatrixWorld(true);
      const tmpR = new THREE.Vector3();
      let roseDisc = null;
      built.group.traverse((obj) => {
        if (roseDisc || !obj || !obj.isMesh || !obj.geometry) return;
        if (obj.name === 'auditorium_rose_disc') {
          roseDisc = obj;
          return;
        }
        if (obj.geometry.type !== 'CircleGeometry') return;
        obj.getWorldPosition(tmpR);
        if (Math.abs(tmpR.x) < 0.4 && Math.abs(tmpR.y - 10.35) < 0.6 && Math.abs(tmpR.z - (-10.18)) < 0.35) {
          roseDisc = obj;
        }
      });
      if (roseDisc && roseDisc.material) {
        const rm = roseDisc.material;
        const prev = {
          color: rm.color ? rm.color.clone() : null,
          map: rm.map,
          emissiveMap: rm.emissiveMap,
          normalMap: rm.normalMap,
          normalScale: rm.normalScale ? rm.normalScale.clone() : null,
          roughnessMap: rm.roughnessMap,
          roughness: rm.roughness,
          emissive: rm.emissive ? rm.emissive.clone() : null,
          emissiveIntensity: rm.emissiveIntensity,
        };
        if (rm.color) rm.color.setHex(0xbccbf0);
        rm.map = roseTex;
        rm.emissiveMap = rUd.emissiveMap || roseTex;
        if (rUd.normalMap) {
          rm.normalMap = rUd.normalMap;
          rm.normalScale = new THREE.Vector2(0.60, 0.60);
        }
        if (rUd.roughnessMap) rm.roughnessMap = rUd.roughnessMap;
        rm.roughness = 0.22;
        if (rm.emissive) rm.emissive.setHex(0xc2ccf2);
        rm.emissiveIntensity = 0.80;
        rm.needsUpdate = true;
        restorers.push(() => {
          if (prev.color && rm.color) rm.color.copy(prev.color);
          rm.map = prev.map;
          rm.emissiveMap = prev.emissiveMap;
          rm.normalMap = prev.normalMap;
          if (prev.normalScale && rm.normalScale) rm.normalScale.copy(prev.normalScale);
          rm.roughnessMap = prev.roughnessMap;
          rm.roughness = prev.roughness;
          if (prev.emissive && rm.emissive) rm.emissive.copy(prev.emissive);
          rm.emissiveIntensity = prev.emissiveIntensity;
          rm.needsUpdate = true;
        });
      }
    }
  }

  // 2.5 后壁 8 根雪瓷哥特簇柱紧贴二层楼板高程（y = 5.42）收束细鎏金箍环，顺滑贴入柱身杜绝低仰角“浮空小盘”错觉
  const mainPillarXs = [-19.2, -14.2, -9.2, -4.8, 4.8, 9.2, 14.2, 19.2];
  const collarGoldGeo = tracker.geo(new THREE.TorusGeometry(0.468, 0.024, 8, 24));
  for (let i = 0; i < mainPillarXs.length; i++) {
    const px = mainPillarXs[i];
    const gMid = new THREE.Mesh(collarGoldGeo, mats.champagneGold);
    gMid.rotation.x = Math.PI * 0.5;
    gMid.position.set(px, 5.42, -9.4);
    midGroup.add(gMid);
  }

  // 二层歌剧包厢 6 根承重托柱精准对齐（x = ±6.8, ±12.5, ±18.2, z = -7.50）+ 零 Z-fighting 分层皇家蓝浮雕腰带与齿饰（带垂直槽影 AO）！
  const balColXs = [-18.2, -12.5, -6.8, 6.8, 12.5, 18.2];
  const balPlinthGeo = bakeCavityAO(tracker.geo(new THREE.CylinderGeometry(0.32, 0.42, 0.36, 8)), {
    shadowColor: 0x526992,
    bottomBand: 0.34,
    bottomStrength: 0.24,
    downwardStrength: 0.20,
  });
  const balGoldGeo = tracker.geo(new THREE.TorusGeometry(0.30, 0.030, 8, 18));
  for (let i = 0; i < balColXs.length; i++) {
    const bx = balColXs[i];
    const bp = new THREE.Mesh(balPlinthGeo, mats.marblePlinthAo);
    bp.position.set(bx, 0.18, -7.50);
    const bgBot = new THREE.Mesh(balGoldGeo, mats.champagneGold);
    bgBot.rotation.x = Math.PI * 0.5;
    bgBot.position.set(bx, 0.38, -7.50);
    const bgTop = new THREE.Mesh(balGoldGeo, mats.champagneGold);
    bgTop.rotation.x = Math.PI * 0.5;
    bgTop.position.set(bx, 4.86, -7.50);
    midGroup.add(bp, bgBot, bgTop);
  }

  // 二层包厢前缘皇家蓝金浮雕腰带：严格错层 z = -7.44（位于 bDeck z=-7.50 前方、bGoldBand y=5.42 下方，0 共面 Z-fighting！）
  [-12.5, 12.5].forEach((bx) => {
    const friezeBlue = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(11.36, 0.22, 0.08)),
      mats.royalFrieze
    );
    friezeBlue.position.set(bx, 5.18, -7.44);
    const friezeGoldLow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(11.40, 0.042, 0.11)),
      mats.champagneGold
    );
    friezeGoldLow.position.set(bx, 5.05, -7.43);
    midGroup.add(friezeBlue, friezeGoldLow);
  });

  // 哥特齿饰严格下移至 y = 4.91（位于蓝腰带下方 0.14m，完全不与蓝梁重叠，彻底消灭 Z-fighting 浅色方块！）
  {
    const dentilGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.13, 0.12, 0.12)), {
      shadowColor: 0x526992,
      bottomBand: 0.42,
      bottomStrength: 0.26,
      downwardStrength: 0.24,
    });
    const dentilCoords = [];
    [-12.5, 12.5].forEach((bx) => {
      for (let ox = -5.35; ox <= 5.36; ox += 0.595) {
        dentilCoords.push([bx + ox, 4.91, -7.45]);
      }
    });
    for (let dx = -21.0; dx <= 21.01; dx += 0.72) {
      if (Math.abs(dx) < 5.15) continue;
      dentilCoords.push([dx, 10.60, -10.12]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.porcelainTrimAo, dentilCoords.length);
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

  // 2.6 中央仪典台基石阶皇家蓝细压边（同步对齐微收后圆台三级台阶，与前景星阵圆盘 12 点外缘留出 0.354m 完整留白！）
  const stageRingSpecs = [
    { r: 3.06, y: 0.03 },
    { r: 2.76, y: 0.30 },
    { r: 2.46, y: 0.58 },
  ];
  for (let i = 0; i < stageRingSpecs.length; i++) {
    const sr = stageRingSpecs[i];
    const blueFillet = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(sr.r, 0.024, 8, 48)),
      mats.royalFrieze
    );
    blueFillet.rotation.x = Math.PI * 0.5;
    blueFillet.position.set(0, sr.y, -4.6);
    midGroup.add(blueFillet);
  }

  // =========================================================================
  // 三、R4 洁净雪瓷大理石贴地金线收边（彻底删除全部水洼贴片，还给礼堂纤尘不染的雪瓷地坪！）与全量冷灰蓝接触阴影
  // =========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'auditorium_floor_polish';
  group.add(floorGroup);

  // 3.1 皇家仪典华毯外沿极薄贴地金丝收边条（仅勾勒左右外边，严格避开中央星盘拼花与交叉口）
  const hTrimSegGeo = tracker.geo(new THREE.BoxGeometry(18.4, 0.008, 0.055));
  [-1.51, 1.91].forEach((tz) => {
    [-11.55, 11.55].forEach((sx) => {
      const trim = new THREE.Mesh(hTrimSegGeo, mats.champagneGold);
      trim.position.set(sx, 0.015, tz);
      floorGroup.add(trim);
    });
  });

  // 3.1B 东西两翼长廊斜射宝石蓝/冰青/紫晶/淡金彩绘玻璃物理调制投地 & 包厢柱脚光斑（DstColor × Src + Dst：石砖缝与铜徽清晰穿透可见！）
  const tuneSideModulatedCaustics = (handle) => {
    if (!handle) return handle;
    const u = handle.material && handle.material.uniforms;
    if (u) {
      if (u.uColA) u.uColA.value.setHex(0x2d63e0);
      if (u.uColB) u.uColB.value.setHex(0x4fd4fa);
      if (u.uColC) u.uColC.value.setHex(0x8a5ce8);
      if (u.uColD) u.uColD.value.setHex(0xf7d78c);
    }
    if (handle.material) {
      handle.material.blending = THREE.CustomBlending;
      handle.material.blendEquation = THREE.AddEquation;
      handle.material.blendSrc = THREE.DstColorFactor;
      handle.material.blendDst = THREE.OneFactor;
      handle.material.blendEquationAlpha = THREE.AddEquation;
      handle.material.blendSrcAlpha = THREE.ZeroFactor;
      handle.material.blendDstAlpha = THREE.OneFactor;
      handle.material.depthWrite = false;
      handle.material.depthTest = true;
      if (typeof handle.material.fragmentShader === 'string') {
        const origOuter =
          '          float edgeX = smoothstep(0.0, 0.08, p.x) * smoothstep(0.0, 0.08, 1.0 - p.x);\n' +
          '          float edgeY = smoothstep(0.0, 0.09, p.y) * smoothstep(0.0, 0.24, 1.0 - p.y);\n' +
          '          float outerFade = edgeX * edgeY;';
        const nextOuter =
          '          float edgeX = smoothstep(0.0, 0.16, p.x) * smoothstep(0.0, 0.16, 1.0 - p.x);\n' +
          '          float edgeY = smoothstep(0.0, 0.14, p.y) * smoothstep(0.0, 0.28, 1.0 - p.y);\n' +
          '          float uvEdgeX = smoothstep(0.0, 0.20, uv.x) * smoothstep(0.0, 0.20, 1.0 - uv.x);\n' +
          '          float uvEdgeY = smoothstep(0.0, 0.16, uv.y) * smoothstep(0.0, 0.24, 1.0 - uv.y);\n' +
          '          float radDist = length((uv - vec2(0.5, 0.48)) * vec2(1.88, 1.94));\n' +
          '          float radialFeather = 1.0 - smoothstep(0.48, 1.02, radDist);\n' +
          '          float organicBreak = 0.86 + 0.14 * sin(uv.x * 13.0 + uv.y * 7.0) * cos(uv.y * 11.0 - uv.x * 5.0);\n' +
          '          float outerFade = edgeX * edgeY * uvEdgeX * uvEdgeY * (0.24 + 0.76 * radialFeather) * organicBreak;';
        if (handle.material.fragmentShader.includes(origOuter)) {
          handle.material.fragmentShader = handle.material.fragmentShader.replace(origOuter, nextOuter);
          handle.material.needsUpdate = true;
        }
      }
    }
    if (handle.mesh) handle.mesh.renderOrder = 2;
    return handle;
  };
  if (typeof H.createStainedGlassCaustics === 'function') {
    const westCaustics = tuneSideModulatedCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'cathedral_violet',
      width: 12.0,
      length: 7.4,
      skewX: 0.34,
      opacity: 0.56,
      windowCount: 3,
      hasRoseCenter: false,
      elevation: 0.026,
      pillarZones: [
        { x: -6.8,  y: 0.20, z: -7.50, radius: 0.31, height: 3.10, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.46 },
        { x: -12.5, y: 0.20, z: -7.50, radius: 0.31, height: 3.10, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.46 },
        { x: -14.2, y: 0.48, z:  4.70, radius: 0.34, height: 1.85, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.15 },
      ],
    }));
    if (westCaustics.mesh) {
      westCaustics.mesh.position.set(-11.4, 0.026, 1.15);
    }
    floorGroup.add(westCaustics);
    sideCaustics.push(westCaustics);

    const eastCaustics = tuneSideModulatedCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'cathedral_violet',
      width: 12.0,
      length: 7.4,
      skewX: 0.30,
      opacity: 0.54,
      windowCount: 3,
      hasRoseCenter: false,
      elevation: 0.026,
      pillarZones: [
        { x:  6.8,  y: 0.20, z: -7.50, radius: 0.31, height: 3.10, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.46 },
        { x:  12.5, y: 0.20, z: -7.50, radius: 0.31, height: 3.10, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.46 },
        { x:  14.2, y: 0.48, z:  4.70, radius: 0.34, height: 1.85, arcLength: Math.PI * 0.92, arcStart:  Math.PI * 0.65 },
      ],
    }));
    if (eastCaustics.mesh) {
      eastCaustics.mesh.position.set(11.4, 0.026, 1.15);
    }
    floorGroup.add(eastCaustics);
    sideCaustics.push(eastCaustics);
  }

  // 3.1C 前景青蓝磨光石板走道通透调制宝石彩窗焦散层（宝石蓝 #2D63E0 × 冰青 #4FD4FA × 紫晶 #8A5CE8 × 薰衣草 #C98AF8 × 精选金 #F7D78C）
  function createSoftMarbleCausticTexture(mirrorX = false) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return null;
    g.clearRect(0, 0, w, h);

    g.save();
    if (mirrorX) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    // 两道斜向哥特尖拱彩窗投射光扇（宝石蓝 × 冰晶青 × 紫晶 × 薰衣草紫，边缘柔和羽化零硬框）
    const bays = [
      { cx: 168, cy: 258, rx: 112, ry: 178, tilt: -0.22, colA: 'rgba(45, 99, 224, 0.62)', colB: 'rgba(79, 212, 250, 0.56)', colC: 'rgba(138, 92, 232, 0.52)' },
      { cx: 344, cy: 252, rx: 108, ry: 174, tilt: -0.18, colA: 'rgba(138, 92, 232, 0.58)', colB: 'rgba(79, 212, 250, 0.56)', colC: 'rgba(201, 138, 248, 0.48)' },
    ];
    for (let b = 0; b < bays.length; b++) {
      const bay = bays[b];
      g.save();
      g.translate(bay.cx, bay.cy);
      g.rotate(bay.tilt);

      // 柔和外晕底彩
      const halo = g.createRadialGradient(0, 0, 12, 0, 0, bay.ry * 0.96);
      halo.addColorStop(0.0, bay.colB);
      halo.addColorStop(0.45, bay.colA);
      halo.addColorStop(0.78, bay.colC);
      halo.addColorStop(1.0, 'rgba(45, 99, 224, 0.0)');
      g.fillStyle = halo;
      g.beginPath();
      g.ellipse(0, 0, bay.rx * 1.15, bay.ry * 0.96, 0, 0, Math.PI * 2);
      g.fill();

      // 哥特尖拱彩玻菱格宝石斑块（清透纯彩 + 极细铅影间隙，完整透出下方磨光青蓝石砖缝！）
      g.save();
      g.beginPath();
      g.moveTo(-bay.rx * 0.72, bay.ry * 0.74);
      g.lineTo(-bay.rx * 0.72, -bay.ry * 0.14);
      g.quadraticCurveTo(-bay.rx * 0.68, -bay.ry * 0.66, 0, -bay.ry * 0.86);
      g.quadraticCurveTo(bay.rx * 0.68, -bay.ry * 0.66, bay.rx * 0.72, -bay.ry * 0.14);
      g.lineTo(bay.rx * 0.72, bay.ry * 0.74);
      g.closePath();
      g.clip();

      const palette = [
        'rgba(45, 99, 224, 0.56)',
        'rgba(79, 212, 250, 0.58)',
        'rgba(138, 92, 232, 0.56)',
        'rgba(201, 138, 248, 0.50)',
        'rgba(247, 215, 140, 0.42)',
      ];
      const cell = 38;
      for (let gx = -bay.rx; gx <= bay.rx; gx += cell) {
        for (let gy = -bay.ry; gy <= bay.ry; gy += cell) {
          const idx = Math.abs(Math.round(gx / cell) * 7 + Math.round(gy / cell) * 13 + b * 3) % palette.length;
          const distFade = Math.max(0, 1.0 - Math.hypot(gx / (bay.rx * 0.84), gy / (bay.ry * 0.84)));
          if (distFade <= 0.04) continue;
          g.globalAlpha = Math.min(1.0, Math.pow(distFade, 1.15) * 1.18);
          g.fillStyle = palette[idx];
          g.beginPath();
          g.moveTo(gx, gy - cell * 0.40);
          g.lineTo(gx + cell * 0.40, gy);
          g.lineTo(gx, gy + cell * 0.40);
          g.lineTo(gx - cell * 0.40, gy);
          g.closePath();
          g.fill();
        }
      }
      g.globalAlpha = 1.0;

      // 尖拱上腔清透冰青×薰衣草玫瑰星斑（含精选淡金星芯）
      const roseG = g.createRadialGradient(0, -bay.ry * 0.36, 4, 0, -bay.ry * 0.36, bay.rx * 0.46);
      roseG.addColorStop(0.0, 'rgba(247, 215, 140, 0.52)');
      roseG.addColorStop(0.38, 'rgba(79, 212, 250, 0.54)');
      roseG.addColorStop(0.76, 'rgba(138, 92, 232, 0.42)');
      roseG.addColorStop(1.0, 'rgba(138, 92, 232, 0.0)');
      g.fillStyle = roseG;
      g.beginPath();
      g.arc(0, -bay.ry * 0.36, bay.rx * 0.46, 0, Math.PI * 2);
      g.fill();

      g.restore();
      g.restore();
    }
    g.restore();

    // 四周深径向柔羽化确保贴片边界 100% 无痕融于青蓝磨光石板地坪，打散过道笔直截断感
    g.globalCompositeOperation = 'destination-in';
    const maskG = g.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.48);
    maskG.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    maskG.addColorStop(0.42, 'rgba(255, 255, 255, 0.84)');
    maskG.addColorStop(0.72, 'rgba(255, 255, 255, 0.34)');
    maskG.addColorStop(0.94, 'rgba(255, 255, 255, 0.04)');
    maskG.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    g.fillStyle = maskG;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const causticTexL = createSoftMarbleCausticTexture(false);
  const causticTexR = createSoftMarbleCausticTexture(true);
  if (causticTexL && causticTexR) {
    const aisleCausticSpecs = [
      // 左右前景青蓝石板走道（轻柔克制叠加，完整保留青蓝石砖缝清晰度！）
      { x: -4.85, z: 3.65, w: 4.80, d: 3.35, tex: causticTexL, tintOp: 0.28, sheenOp: 0.07 },
      { x:  4.85, z: 3.65, w: 4.80, d: 3.35, tex: causticTexR, tintOp: 0.28, sheenOp: 0.07 },
    ];
    for (let i = 0; i < aisleCausticSpecs.length; i++) {
      const sp = aisleCausticSpecs[i];
      const cGeo = tracker.geo(new THREE.PlaneGeometry(sp.w, sp.d));
      cGeo.rotateX(-Math.PI * 0.5);

      const tintMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: sp.tex,
        color: 0xffffff,
        transparent: true,
        opacity: sp.tintOp,
        blending: THREE.NormalBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const tintMesh = new THREE.Mesh(cGeo, tintMat);
      tintMesh.position.set(sp.x, 0.024, sp.z);
      tintMesh.renderOrder = 2;
      floorGroup.add(tintMesh);

      const sheenMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: sp.tex,
        color: 0x9cd8ff,
        transparent: true,
        opacity: sp.sheenOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }));
      const sheenMesh = new THREE.Mesh(cGeo, sheenMat);
      sheenMesh.position.set(sp.x, 0.025, sp.z);
      sheenMesh.renderOrder = 3;
      floorGroup.add(sheenMesh);

      aisleCaustics.push({ tintMat, sheenMat, baseTintOp: sp.tintOp, baseSheenOp: sp.sheenOp, phase: i * 1.15 });
    }
  }

  // 3.2 全量柔和冷灰蓝接地接触阴影贴片（0x1b3052）：覆盖全部柱、台、架、席、炉、瓶与拱门！
  // (a) 中央三阶半圆讲台基座、台背延伸基座与高台皇家讲坛底座（讲坛微撤至世界坐标 z=-4.00）
  addContactShadow(0, -4.6, 6.95, 6.95, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(0, -6.3, 8.10, 4.40, 0.36, { shape: 'rect', y: 0.009 });
  addContactShadow(0, -4.00, 1.85, 1.38, 0.38, { shape: 'oval', y: 0.856 });

  // (b) 高台两侧 4 座雕花镂空香槟金圣火盆（外侧 2 座落于地板 y=0，内侧 2 座齐平落于高台大理石面 y=0.84）+ 2 座雪瓷鎏金回纹花瓮
  [[-4.25, -4.25], [4.25, -4.25]].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 1.24, 1.24, 0.38, { shape: 'oval', y: 0.011 });
  });
  [[-2.95, -5.15], [2.95, -5.15]].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 1.06, 1.06, 0.40, { shape: 'oval', y: 0.852 });
  });
  [-3.55, 3.55].forEach((vx) => {
    addContactShadow(vx, -2.90, 0.94, 0.94, 0.36, { shape: 'oval', y: 0.011 });
  });

  // (c) 荣誉名录雕花读经台 (5.75, -2.15) 与修长八角黄铜星盘浑天仪控制台 (-6.35, -1.35)
  addContactShadow(5.75, -2.15, 1.56, 1.28, 0.38, { shape: 'oval', y: 0.011 });
  addContactShadow(-6.35, -1.35, 1.12, 1.12, 0.36, { shape: 'oval', y: 0.022 });

  // (d) 全部 8 根后壁雪瓷主哥特簇柱 + 6 根二层包厢承重托柱
  for (let i = 0; i < mainPillarXs.length; i++) {
    addContactShadow(mainPillarXs[i], -9.4, 2.05, 2.05, 0.40, { shape: 'oval', y: 0.009 });
  }
  for (let i = 0; i < balColXs.length; i++) {
    addContactShadow(balColXs[i], -7.50, 1.38, 1.38, 0.36, { shape: 'oval', y: 0.009 });
  }

  // (e) 左右千座阶梯式观礼席前缘与内侧咬地接触阴影
  [-10.4, 10.4].forEach((sx) => {
    addContactShadow(sx, -3.52, 11.2, 0.88, 0.36, { shape: 'rect', y: 0.009 });
    const innerEdgeX = sx < 0 ? sx + 5.38 : sx - 5.38;
    addContactShadow(innerEdgeX, -6.05, 0.86, 5.4, 0.32, { shape: 'rect', y: 0.009 });
  });

  // (f) 基底前景双花瓮墩 (±14.2, 4.7) 与外扩前景双巨柱 (±7.95, ±22.4, z=5.12)
  [-14.2, 14.2].forEach((fx) => {
    addContactShadow(fx, 4.7, 1.48, 1.48, 0.36, { shape: 'rect', y: 0.009 });
  });
  for (let i = 0; i < coupledPierXs.length; i++) {
    addContactShadow(coupledPierXs[i], frontArchZ, 2.18, 1.56, 0.40, { shape: 'rect', y: 0.009 });
  }

  // (g) 东西主仪典华毯两侧柔和贴地阴影带 & 三座礼堂拱门门槛阴影
  for (let i = 0; i < 6; i++) {
    const segX = -17.0 + i * 6.8;
    addContactShadow(segX, -1.58, 7.1, 0.38, 0.22, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.98, 7.1, 0.38, 0.22, { shape: 'rect', y: 0.007 });
  }
  addContactShadow(-21.2, 1.25, 1.15, 2.70, 0.34, { shape: 'rect', y: 0.009 });
  addContactShadow(-21.2, -1.70, 1.15, 2.50, 0.34, { shape: 'rect', y: 0.009 });
  addContactShadow(21.2, 0.40, 1.15, 2.90, 0.34, { shape: 'rect', y: 0.009 });

  // =========================================================================
  // 零 GC 每帧动态联动 update(dt, elapsed, env) 与资源回收 dispose()
  // =========================================================================
  const draftEnv = { windStrength: 0.2 };
  let frameTick = 0;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.4;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0.4;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;

    // 1. 宝石蓝紫哥特彩窗拱肋（侧墙 & 翼端）自发光严格收束于 0.76–0.92，同步驱动侧廊 36° 斜射柔光柱（0.10–0.15）与调制落地焦散！
    const archGlassEm = THREE.MathUtils.clamp(
      0.78 + sunF * 0.06 + duskF * 0.05 + nightF * 0.02 + (env.lightningFlash || 0) * 0.05,
      0.76,
      0.92
    );
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
      if (gothicArches[i].glassMat) {
        gothicArches[i].glassMat.emissiveIntensity = archGlassEm;
      }
    }
    for (let i = 0; i < sideShafts.length; i++) {
      const ss = sideShafts[i];
      ss.handle.update(safeElapsed, env);
      if (ss.handle.material?.uniforms?.uOpacity) {
        ss.handle.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
          ss.baseOpacity + sunF * 0.018 + duskF * 0.014 - nightF * 0.018 + (env.lightningFlash || 0) * 0.018,
          0.118,
          0.178
        );
      }
    }
    for (let i = 0; i < sideCaustics.length; i++) {
      sideCaustics[i].update(safeElapsed, env);
      if (sideCaustics[i].material?.uniforms?.uOpacity) {
        sideCaustics[i].material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
          sideCaustics[i].material.uniforms.uOpacity.value,
          0.46,
          0.64
        );
      }
    }
    const causticDayMul = Math.min(1.14, 0.94 + sunF * 0.12 + duskF * 0.08 - nightF * 0.10 + (env.lightningFlash || 0) * 0.10);
    for (let i = 0; i < aisleCaustics.length; i++) {
      const ac = aisleCaustics[i];
      const breathe = 0.95 + 0.05 * Math.sin(safeElapsed * 1.1 + ac.phase);
      ac.tintMat.opacity = THREE.MathUtils.clamp(ac.baseTintOp * causticDayMul * breathe, 0.24, 0.34);
      ac.sheenMat.opacity = THREE.MathUtils.clamp(ac.baseSheenOp * causticDayMul * breathe, 0.05, 0.09);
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
    for (let i = 0; i < hemSkirts.length; i++) {
      const hs = hemSkirts[i];
      const amp = 0.045 * (0.5 + (0.14 + wind * 0.32) * 0.45 * 1.45);
      hs.mesh.position.z = hs.baseZ + Math.sin((safeElapsed + hs.phase) * 1.9 - 3.1) * amp * 0.9;
    }
    frameTick++;

    // 3. 接触阴影透明度随殿堂光照微调
    const shScale = 0.82 + 0.18 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shScale);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    gothicArches.length = 0;
    sideShafts.length = 0;
    swayingFabrics.length = 0;
    hemSkirts.length = 0;
    contactShadows.length = 0;
    sideCaustics.length = 0;
    aisleCaustics.length = 0;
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
 * 阿斯拉 · 皇家星穹大礼堂 (auditorium) — 英雄级器物与礼典交互层（Props Layer）
 *
 * 设计铁律（严格零 import，零新增 PointLight，纯 LF，统一雪瓷冰白 × 皇家深蓝 × 香槟星金，严禁亮粉色块）：
 *   1. 1080p 审图可逆精修与原位替换（dispose() 100% 复原）：
 *      - 可逆隐藏基底 4 座黄铜圣火烛台硬圆锥焰，原位替换为精雕 LatheGeometry 双层暖金×冰青泪滴柔光焰；
 *      - 可逆隐藏基底 2 座雪瓷花瓶低模圆球铃兰与细杆，原位替换为高精 H.createLayeredFoliageCluster（frostBloom 冰白雪蓝）+ 3D 垂钟北极铃兰；
 *      - 可逆隐藏基底 4 盏魔晶吊灯 40 枚硬圆锥烛火，原位替换为精雕 LatheGeometry 泪滴柔光烛焰。
 *   2. R5 英雄级核心细致物品景（零新增 PointLight，全件必配 H.createContactShadowDecal）：
 *      - 悬浮星烛阵：24 组错落悬停的鎏金四角星托长烛（LatheGeometry 雕花烛身 + 冰青/暖金双层泪滴焰 + 柔光 Halo，缓慢起伏呼吸）；
 *      - 仪典讲台与星穹典籍组：4 座银蓝魔导礼灯柱（H.createCarvedLanternPost · withLight: false）、
 *        金狮鹫《阿斯拉建校星典》讲台与厚重精装书堆（H.createDetailedBookstack）、2 座巴洛克画框校徽/先贤星图画架（H.createOrnateFramePainting）；
 *      - 观礼席花饰柱列：6 座雪瓷高脚花瓶柱（LatheGeometry）+ 纯白/冰蓝礼典花簇（H.createLayeredFoliageCluster frostBloom）与香槟金绸缎带。
 *   3. R6 次级微细节与礼典仪式感：
 *      - 6 面皇家蓝金纹章廊旗（H.createDrapedFabricBanner）、毯边与阶前雪白冰蓝星穹花瓣与蓝漆烫金典礼节目单（H.createGroundScatterCluster）、
 *        前排观礼席遗留的 8 册烫金典礼流程册与 4 束白蓝铃兰胸花。
 *   4. R7 局部星穹圣光微尘（H.createSunbeamDustMotes）与零 GC 动态呼吸。
 *   5. R8 3 处呼应原著第二卷阿斯拉皇家礼堂仪典的克制 [E] 微交互（与基底全部交互/出口间距 >= 2.9m）。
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
 * 程序化绘制：《阿斯拉建校星典》摊开双页烫金典籍贴图（512×384）
 */
function createFoundingCodexTexture(THREE, tracker, H) {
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
  // 左页星徽下提瓦特/枫丹风花体典籍铭文 + 右页皇家蓝金火漆宣誓星典（零汉字/拉丁字）
  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 42, 174, 172, 168, {
      size: 12,
      lineHeight: 24,
      lines: 5,
      color: '#334155',
      titleColor: '#0f2454',
      accentColor: '#d4aa4f',
      align: 'center',
      seed: 3401,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: false,
    });
    H.drawFantasyGlyphBlock(ctx, 294, 48, 180, 298, {
      size: 12.5,
      lineHeight: 26,
      lines: 6,
      color: '#334155',
      titleColor: '#14327c',
      accentColor: '#d4aa4f',
      seed: 3402,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: true,
      sealColor: '#1658eb',
    });
  }

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：阿斯拉皇家校徽挂画 / 先贤星图框艺术贴图（512×384）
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
    // 阿斯拉皇家星穹盾徽 + 八芒冰晶星 + 桂冠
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

    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(86, h - 54);
    ctx.lineTo(cx - 22, h - 54);
    ctx.moveTo(cx + 22, h - 54);
    ctx.lineTo(w - 86, h - 54);
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(cx, h - 64);
    ctx.lineTo(cx + 10, h - 54);
    ctx.lineTo(cx, h - 44);
    ctx.lineTo(cx - 10, h - 54);
    ctx.closePath();
    ctx.fill();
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

    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(86, h - 54);
    ctx.lineTo(cx - 22, h - 54);
    ctx.moveTo(cx + 22, h - 54);
    ctx.lineTo(w - 86, h - 54);
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(cx, h - 64);
    ctx.lineTo(cx + 10, h - 54);
    ctx.lineTo(cx, h - 44);
    ctx.lineTo(cx - 10, h - 54);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：雪瓷釉面鎏金回纹花柱纹理（512×512）
 */
function createPorcelainFretworkTexture(THREE, tracker) {
  const w = 512;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  // 纯净雪瓷釉面基底（与按物理高度归一化的 V 坐标精确对齐：顶部 0..135 为花钵、中段 150..445 为纤细雪瓷柱身、底部 450..512 为柱础，0 土黄拉丝污带！）
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#fcfdff');
  g.addColorStop(0.28, '#f5f9ff');
  g.addColorStop(0.72, '#edf4fe');
  g.addColorStop(1.0, '#e6eefb');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 花钵上腹皇家蓝釉带 + 精致香槟金希腊连续回纹（精准落在物理高度 y=1.32..1.54m 对应画布 y=46..108）
  const bandY = 52;
  const bandH = 44;
  ctx.fillStyle = '#1642a6';
  ctx.fillRect(0, bandY, w, bandH);
  ctx.fillStyle = '#e6c36b';
  ctx.fillRect(0, bandY - 5, w, 5);
  ctx.fillRect(0, bandY + bandH, w, 5);

  ctx.strokeStyle = '#f6dfa0';
  ctx.lineWidth = 3.2;
  const step = w / 12;
  for (let i = 0; i < 12; i++) {
    const x = i * step;
    const y0 = bandY + 8;
    const y1 = bandY + bandH - 8;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x + step * 0.72, y1);
    ctx.lineTo(x + step * 0.72, y0);
    ctx.lineTo(x + step * 0.24, y0);
    ctx.lineTo(x + step * 0.24, y1 - 8);
    ctx.lineTo(x + step * 0.50, y1 - 8);
    ctx.lineTo(x + step * 0.50, y0 + 8);
    ctx.stroke();
  }

  // 纤细雪瓷柱身细腻冰蓝暗凹槽竖纹（清雅无拉丝）+ 颈部与底座极细淡金线
  ctx.strokeStyle = 'rgba(148, 178, 224, 0.34)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 16; i++) {
    const cx = (i + 0.5) * (w / 16);
    ctx.beginPath();
    ctx.moveTo(cx, 178);
    ctx.lineTo(cx, 430);
    ctx.stroke();
  }
  ctx.fillStyle = '#e5c470';
  ctx.fillRect(0, 10, w, 8);
  ctx.fillRect(0, 166, w, 5);
  ctx.fillRect(0, h - 18, w, 8);

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：清爽翠绿铃兰宽长叶纹理（256×512，带平行叶脉渐变，杜绝黑糊球）
 */
function createLilyLeafCardTexture(THREE, tracker) {
  const w = 256;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 10);
  ctx.bezierCurveTo(w * 0.10, h * 0.72, w * 0.08, h * 0.28, w * 0.5, 10);
  ctx.bezierCurveTo(w * 0.92, h * 0.28, w * 0.90, h * 0.72, w * 0.5, h - 10);
  ctx.closePath();

  const lg = ctx.createLinearGradient(0, h, 0, 0);
  lg.addColorStop(0.0, '#1f5e48');
  lg.addColorStop(0.45, '#318666');
  lg.addColorStop(0.84, '#4fa980');
  lg.addColorStop(1.0, '#7fd0a3');
  ctx.fillStyle = lg;
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = 'rgba(208, 250, 224, 0.44)';
  ctx.lineWidth = 2.0;
  for (let s = -3; s <= 3; s++) {
    const f = s * 0.24;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h - 12);
    ctx.bezierCurveTo(w * (0.5 + f * 1.15), h * 0.68, w * (0.5 + f * 1.10), h * 0.30, w * 0.5, 12);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(228, 255, 238, 0.74)';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 12);
  ctx.lineTo(w * 0.5, 14);
  ctx.stroke();
  ctx.restore();

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：柔和透明渐变烛火纹理（128×192，轻灵通透无白疙瘩）
 */
function createSoftCandleFlameTexture(THREE, tracker) {
  const w = 128;
  const h = 192;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w * 0.5, h * 0.68, 4, w * 0.5, h * 0.54, w * 0.44);
  g.addColorStop(0.0, 'rgba(255, 252, 234, 0.96)');
  g.addColorStop(0.35, 'rgba(255, 214, 118, 0.84)');
  g.addColorStop(0.72, 'rgba(255, 162, 60, 0.30)');
  g.addColorStop(1.0, 'rgba(255, 162, 60, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 10);
  ctx.bezierCurveTo(w * 0.14, h * 0.82, w * 0.22, h * 0.38, w * 0.5, 12);
  ctx.bezierCurveTo(w * 0.78, h * 0.38, w * 0.86, h * 0.82, w * 0.5, h - 10);
  ctx.closePath();
  ctx.fill();

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * R5 核心器物 ①：24 组高穹悬浮星烛阵（统一上移至挑高穹顶 y = 7.65 ~ 10.65，绝不挡二层木栏杆与座椅！
 * 彻底废除粗大圆锥拼成的“金色 T 字”，改用精致纤薄八芒鎏金星盘烛托 + 实针高透水晶滴坠 + 柔光渐变烛火）
 */
function buildFloatingAstralCandles(THREE, tracker, worldTex, mats, flameTex, group) {
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 精雕细长象牙白蜡烛身
  const waxGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.044, 0.16),
    new THREE.Vector2(0.041, 0.52),
    new THREE.Vector2(0.049, 0.57),
    new THREE.Vector2(0.038, 0.61),
    new THREE.Vector2(0.002, 0.60),
  ], 12));

  // 纤薄优雅八芒鎏金星盘烛托（ExtrudeGeometry 精致星盘，彻底告别粗大“金色 T 字”穿模！）
  const starSaucerShape = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 0.20 : 0.088;
    const a = (i / 16) * Math.PI * 2;
    if (i === 0) starSaucerShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starSaucerShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starSaucerShape.closePath();
  const starSaucerGeo = tracker.geo(new THREE.ExtrudeGeometry(starSaucerShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  }));
  starSaucerGeo.rotateX(Math.PI * 0.5);
  starSaucerGeo.translate(0, 0.012, 0);

  const cupCollarGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.09),
    new THREE.Vector2(0.030, -0.05),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.062, 0.035),
    new THREE.Vector2(0.002, 0.030),
  ], 12));
  const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.09, 6));
  const dropCrystalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.14),
    new THREE.Vector2(0.032, -0.07),
    new THREE.Vector2(0.036, -0.02),
    new THREE.Vector2(0.018, 0.04),
    new THREE.Vector2(0.002, 0.06),
  ], 10));

  // 交叉柔和渐变火焰卡片（清透飘逸）
  const flameCardGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.28));
  flameCardGeo.translate(0, 0.13, 0);

  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf5e6,
    emissive: new THREE.Color(0xffe4ad),
    emissiveIntensity: 0.14,
    roughness: 0.48,
  }));
  const dropCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd9f4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.42,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  }));
  const flameWarmMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(flameTex ? { map: flameTex } : {}),
    color: 0xffdf96,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const flameIceMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(flameTex ? { map: flameTex } : {}),
    color: 0xbce7ff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  const haloRingGeo = tracker.geo(new THREE.TorusGeometry(0.245, 0.010, 8, 28));
  const haloRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf6d886,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 12 组高穹中殿星海悬浮星烛（全量高悬于 y = 10.80 ~ 11.25, z ∈ [-3.6 .. -2.4]；
  // 经透视投影全部落于后墙檐口 y=11.14 之上 2m+ 纯蓝星穹天幕内，0 挡高窗彩玻、0 切檐口、0 撞吊灯！）
  const candleSpecs = [
    // 左翼高穹星海弧（6 支）
    { x: -5.8,  y: 11.10, z: -2.4, s: 0.62, ice: true  },
    { x: -7.4,  y: 10.85, z: -3.4, s: 0.60, ice: false },
    { x: -8.8,  y: 11.25, z: -2.6, s: 0.58, ice: true  },
    { x: -10.4, y: 10.95, z: -3.6, s: 0.58, ice: false },
    { x: -12.6, y: 11.15, z: -2.8, s: 0.58, ice: true  },
    { x: -14.8, y: 10.90, z: -3.5, s: 0.56, ice: false },
    // 右翼高穹星海弧（6 支）
    { x:  5.8,  y: 11.15, z: -2.4, s: 0.62, ice: true  },
    { x:  7.4,  y: 10.80, z: -3.4, s: 0.60, ice: false },
    { x:  8.8,  y: 11.20, z: -2.6, s: 0.58, ice: true  },
    { x:  10.4, y: 10.90, z: -3.6, s: 0.58, ice: false },
    { x:  12.6, y: 11.10, z: -2.8, s: 0.58, ice: true  },
    { x:  14.8, y: 10.85, z: -3.5, s: 0.56, ice: false },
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

    const saucer = new THREE.Mesh(starSaucerGeo, mats.gold);
    const haloRing = new THREE.Mesh(haloRingGeo, haloRingMat);
    haloRing.rotation.x = Math.PI * 0.5;
    haloRing.position.y = 0.015;
    const collar = new THREE.Mesh(cupCollarGeo, mats.gold);
    const wax = new THREE.Mesh(waxGeo, waxMat);
    const pin = new THREE.Mesh(pinGeo, mats.gold);
    pin.position.y = -0.12;
    const drop = new THREE.Mesh(dropCrystalGeo, dropCrystalMat);
    drop.position.y = -0.20;
    cg.add(saucer, haloRing, collar, wax, pin, drop);

    const fMat = sp.ice ? flameIceMat : flameWarmMat;
    const fA = new THREE.Mesh(flameCardGeo, fMat);
    fA.position.y = 0.59;
    const fB = new THREE.Mesh(flameCardGeo, fMat);
    fB.position.y = 0.59;
    fB.rotation.y = Math.PI * 0.5;
    cg.add(fA, fB);

    let haloMat = null;
    let halo = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: sp.ice ? 0x7cc8ff : 0xf6cf78,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.72;
      halo.scale.set(0.82, 0.82, 1);
      cg.add(halo);
    }

    candleRig.add(cg);
    candles.push({
      group: cg,
      fA,
      fB,
      halo,
      haloMat,
      baseY: sp.y,
      phase: i * 0.87,
      speed: 0.90 + (i % 5) * 0.14,
      amp: 0.09 + (i % 3) * 0.03,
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
      const lum = 0.82 + duskF * 0.18 + nightF * 0.30 + wavePulse * 0.65 + flash * 0.35;

      for (let i = 0; i < candles.length; i++) {
        const c = candles[i];
        const waveLift = wavePulse > 0.01 ? Math.sin(elapsed * 4.5 - i * 0.35) * 0.15 * wavePulse : 0;
        c.group.position.y = c.baseY + Math.sin(elapsed * c.speed + c.phase) * c.amp + waveLift;
        c.group.rotation.y = elapsed * 0.22 + c.phase;

        const flk = 0.92 + 0.10 * Math.sin(elapsed * 9.0 + c.phase * 2.1);
        const sx = 0.95 + 0.06 * Math.cos(elapsed * 7.2 + c.phase);
        const sy = flk * (1.0 + wavePulse * 0.24);
        c.fA.scale.set(sx, sy, 1);
        c.fB.scale.set(sx, sy, 1);

        if (c.haloMat && c.halo) {
          c.haloMat.opacity = Math.min(0.28, 0.15 * lum * flk);
          const sc = 0.80 + wavePulse * 0.34 + 0.06 * flk;
          c.halo.scale.set(sc, sc, 1);
        }
      }
    },
  };
}

/**
 * R5 核心器物 ②：雪瓷大理石雕花立柱 + 香槟金 5 臂水晶烛台（彻底撤除违和户外黑路灯与悬空天使金环！
 * 所有金属环均有实体黄铜卷草托爪实打实铆接，0 悬空环、0 新增 PointLight！）
 */
function buildPorcelainCandelabraColumn(THREE, tracker, H, worldTex, mats, flameTex, {
  columnH = 1.82,
  warmTone = false,
  idx = 0,
} = {}) {
  const root = new THREE.Group();

  // 柔和冷灰蓝贴地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.44,
    d: 1.44,
    opacity: 0.38,
    y: 0.011,
    shape: 'oval',
    color: 0x1b3052,
  }));

  // 1. 雪瓷白大理石八角雕花立柱（高细分 LatheGeometry + 垂直槽影 AO + 凹槽石肋 + 香槟金莲瓣柱头）
  const octPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.44, 0.20, 8));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(octPlinthGeo, { shadowColor: 0x526992, bottomBand: 0.36, bottomStrength: 0.24, downwardStrength: 0.20 });
  }
  const octPlinth = new THREE.Mesh(octPlinthGeo, mats.porcelainAo || mats.porcelain);
  octPlinth.position.y = 0.10;
  octPlinth.castShadow = true;
  octPlinth.receiveShadow = true;

  const colProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.33, 0.0),
    new THREE.Vector2(0.30, 0.10),
    new THREE.Vector2(0.21, 0.22),
    new THREE.Vector2(0.175, columnH - 0.38),
    new THREE.Vector2(0.24, columnH - 0.20),
    new THREE.Vector2(0.31, columnH - 0.08),
    new THREE.Vector2(0.29, columnH),
    new THREE.Vector2(0.002, columnH),
  ];
  const colGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 24));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(colGeo, {
      shadowColor: 0x566d96,
      bottomBand: 0.18,
      bottomStrength: 0.22,
      topBand: 0.14,
      topStrength: 0.16,
      downwardStrength: 0.22,
    });
  }
  const colMesh = new THREE.Mesh(colGeo, mats.porcelainAo || mats.porcelain);
  colMesh.position.y = 0.18;
  colMesh.castShadow = true;
  colMesh.receiveShadow = true;

  // 8 道优雅贴柱雪瓷细纵肋 + 贴合柱颈的皇家蓝细环与香槟金压箍
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, columnH - 0.62, 8));
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, mats.porcelain);
    rib.position.set(Math.cos(a) * 0.178, 0.18 + 0.22 + (columnH - 0.62) * 0.5, Math.sin(a) * 0.178);
    root.add(rib);
  }
  const neckBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.195, 0.09, 20)), mats.royalBlue);
  neckBlue.position.y = 0.18 + columnH - 0.34;
  const goldCollarTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.295, 0.022, 8, 24)), mats.gold);
  goldCollarTop.rotation.x = Math.PI * 0.5;
  goldCollarTop.position.y = 0.18 + columnH - 0.04;
  const goldCollarBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.315, 0.020, 8, 24)), mats.gold);
  goldCollarBot.rotation.x = Math.PI * 0.5;
  goldCollarBot.position.y = 0.22;
  root.add(octPlinth, colMesh, neckBlue, goldCollarTop, goldCollarBot);

  // 2. 香槟金 5 臂花蔓水晶烛台（立于柱顶 yBase = 0.18 + columnH，全部实体焊连 0 悬空环！）
  const yBase = 0.18 + columnH;
  const candRoot = new THREE.Group();
  candRoot.position.y = yBase;
  root.add(candRoot);

  // 烛台雕花黄铜中轴花柱
  const stemGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.075, 0.18),
    new THREE.Vector2(0.052, 0.42),
    new THREE.Vector2(0.105, 0.52),
    new THREE.Vector2(0.050, 0.64),
    new THREE.Vector2(0.046, 0.92),
    new THREE.Vector2(0.11, 0.98),
    new THREE.Vector2(0.08, 1.01),
    new THREE.Vector2(0.002, 1.00),
  ], 18));
  candRoot.add(new THREE.Mesh(stemGeo, mats.gold));

  // 外围雕花护环（由 4 支 S 形烛臂实打实穿过铆接，绝非悬空环！）
  const braceRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.015, 8, 28)), mats.gold);
  braceRing.rotation.x = Math.PI * 0.5;
  braceRing.position.y = 0.54;
  candRoot.add(braceRing);

  const bobecheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.105, 0.032),
    new THREE.Vector2(0.095, 0.052),
    new THREE.Vector2(0.048, 0.044),
    new THREE.Vector2(0.002, 0.042),
  ], 14));
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfcf6e8, roughness: 0.48 }));
  const waxGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.30, 10));
  const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.075, 6));
  const dropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.13),
    new THREE.Vector2(0.028, -0.06),
    new THREE.Vector2(0.030, -0.01),
    new THREE.Vector2(0.014, 0.04),
    new THREE.Vector2(0.002, 0.05),
  ], 10));
  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    emissive: new THREE.Color(warmTone ? 0xfde68a : 0x7dd3fc),
    emissiveIntensity: 0.38,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  }));
  const flameCardGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.22));
  flameCardGeo.translate(0, 0.10, 0);
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(flameTex ? { map: flameTex } : {}),
    color: warmTone ? 0xffdc88 : 0xd4efff,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  const flamePairs = [];
  function addCandleUnit(px, py, pz, tall = false) {
    const bob = new THREE.Mesh(bobecheGeo, mats.gold);
    bob.position.set(px, py, pz);
    const wax = new THREE.Mesh(waxGeo, waxMat);
    wax.scale.y = tall ? 1.18 : 1.0;
    wax.position.set(px, py + 0.04 + (tall ? 0.175 : 0.15), pz);
    const fY = py + 0.04 + (tall ? 0.35 : 0.30);
    const fA = new THREE.Mesh(flameCardGeo, flameMat);
    fA.position.set(px, fY, pz);
    const fB = new THREE.Mesh(flameCardGeo, flameMat);
    fB.position.set(px, fY, pz);
    fB.rotation.y = Math.PI * 0.5;
    candRoot.add(bob, wax, fA, fB);
    flamePairs.push({ fA, fB, phase: flamePairs.length * 1.15 + idx * 0.8 });

    if (!tall) {
      // 烛碟下方实针垂挂冰晶泪滴吊坠（0 悬空！）
      const pin = new THREE.Mesh(pinGeo, mats.gold);
      pin.position.set(px, py - 0.04, pz);
      const drop = new THREE.Mesh(dropGeo, crystalMat);
      drop.position.set(px, py - 0.12, pz);
      candRoot.add(pin, drop);
    }
  }

  // 中心高主烛
  addCandleUnit(0, 0.98, 0, true);

  // 四周 4 支 S 形花蔓曲线黄铜支臂（从中心轴 y=0.50 穿出并牢牢焊连外围护环 braceRing y=0.54，再优雅上扬至 y=0.80 承托烛碟！）
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.06, 0.52, sa * 0.06),
      new THREE.Vector3(ca * 0.22, 0.42, sa * 0.22),
      new THREE.Vector3(ca * 0.28, 0.54, sa * 0.28),
      new THREE.Vector3(ca * 0.38, 0.68, sa * 0.38),
      new THREE.Vector3(ca * 0.36, 0.80, sa * 0.36),
    ]);
    candRoot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 16, 0.018, 8, false)), mats.gold));
    // 支臂下侧精致卷草小支托爪
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.06, 0.32, sa * 0.06),
      new THREE.Vector3(ca * 0.18, 0.34, sa * 0.18),
      new THREE.Vector3(ca * 0.22, 0.44, sa * 0.22),
    ]);
    candRoot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 10, 0.011, 6, false)), mats.gold));
    addCandleUnit(ca * 0.36, 0.80, sa * 0.36, false);
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: warmTone ? 0xffe094 : 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.24;
    halo.scale.set(1.85, 1.85, 1);
    candRoot.add(halo);
  }

  return {
    group: root,
    update(elapsed, env = {}) {
      const duskF = env.duskFactor ?? 0.35;
      const nightF = env.nightFactor ?? 0;
      const boost = 0.78 + duskF * 0.24 + nightF * 0.36;
      for (let i = 0; i < flamePairs.length; i++) {
        const fp = flamePairs[i];
        const flk = 0.90 + 0.12 * Math.sin(elapsed * 9.2 + fp.phase);
        const sx = 0.94 + 0.07 * Math.cos(elapsed * 7.6 + fp.phase);
        fp.fA.scale.set(sx, flk, 1);
        fp.fB.scale.set(sx, flk, 1);
      }
      crystalMat.emissiveIntensity = 0.34 * boost;
      if (haloMat) {
        haloMat.opacity = Math.min(0.28, 0.15 * boost * (0.92 + 0.08 * Math.sin(elapsed * 2.8 + idx)));
      }
    },
  };
}

/**
 * R5 核心器物 ③：流线金翼《阿斯拉建校星典》仪典书台 + 精装典籍书堆 + 整齐鎏金请柬
 */
function buildFoundingCodexPedestal(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  const codexShadow = H.createContactShadowDecal(tracker, {
    w: 1.82,
    d: 1.48,
    opacity: 0.40,
    y: 0.011,
    shape: 'oval',
    color: 0x15223e,
  });
  codexShadow.renderOrder = 4;
  root.add(codexShadow);

  // 车制雪瓷石台底座与立柱（高细分 LatheGeometry，校准至 1.12m 书台高度以匹配 1.65m 主角人体工学）
  const standGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.50, 0.0),
    new THREE.Vector2(0.48, 0.11),
    new THREE.Vector2(0.36, 0.20),
    new THREE.Vector2(0.21, 0.31),
    new THREE.Vector2(0.175, 0.82),
    new THREE.Vector2(0.27, 0.94),
    new THREE.Vector2(0.33, 1.02),
    new THREE.Vector2(0.002, 1.04),
  ], 18));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(standGeo, {
      shadowColor: 0x566d96,
      bottomBand: 0.20,
      bottomStrength: 0.22,
      topBand: 0.14,
      topStrength: 0.14,
      downwardStrength: 0.22,
    });
  }
  const stand = new THREE.Mesh(standGeo, mats.porcelainAo || mats.porcelain);
  stand.castShadow = true;
  stand.receiveShadow = true;
  const standBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.021, 8, 24)), mats.gold);
  standBand.rotation.x = Math.PI * 0.5;
  standBand.position.y = 0.56;
  root.add(stand, standBand);

  // 倾斜雕花书托架（y=1.12m）+ 流畅曲线黄铜星芒羽翼浮雕（告别方块锯齿翅膀！）
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.12, 0.02);
  deskGroup.rotation.x = 0.28;

  const deskPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.07, 0.74)), mats.walnut);
  const deskRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.04, 0.06)), mats.gold);
  deskRim.position.set(0, 0.04, 0.35);
  deskGroup.add(deskPlate, deskRim);

  const wingSh = new THREE.Shape();
  wingSh.moveTo(0, -0.02);
  wingSh.bezierCurveTo(0.12, 0.02, 0.28, 0.10, 0.40, 0.20);
  wingSh.bezierCurveTo(0.34, 0.09, 0.28, 0.02, 0.33, -0.04);
  wingSh.bezierCurveTo(0.22, -0.09, 0.10, -0.10, 0, -0.08);
  wingSh.closePath();
  const smoothWingGeo = tracker.geo(new THREE.ExtrudeGeometry(wingSh, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  [-1, 1].forEach((side) => {
    const w = new THREE.Mesh(smoothWingGeo, mats.gold);
    w.position.set(side * 0.26, -0.04, 0.18);
    w.scale.set(side * 0.90, 0.94, 1.0);
    deskGroup.add(w);
  });

  // 摊开的《阿斯拉建校星典》厚重精装大典
  const codexRig = new THREE.Group();
  codexRig.position.set(-0.08, 0.06, 0);
  const codexTex = createFoundingCodexTexture(THREE, tracker, H);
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

  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0.02),
    new THREE.Vector3(0.03, 0.03, 0.30),
    new THREE.Vector3(0.05, -0.08, 0.38),
    new THREE.Vector3(0.07, -0.22, 0.42),
  ]);
  const ribbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.008, 6, false)), mats.royalBlue);
  codexRig.add(coverBase, pageMesh, ribbon);

  // 书台右角整齐摆放 1 张精致鎏金火漆典礼请柬（零散落地面！）
  const invite = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.18, 0.008, 0.24)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfcf4e3, roughness: 0.65 }))
  );
  invite.position.set(0.43, 0.042, 0.06);
  invite.rotation.y = 0.12;
  const inviteSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 12)), mats.royalBlue);
  inviteSeal.position.set(0.43, 0.048, 0.12);
  deskGroup.add(codexRig, invite, inviteSeal);
  root.add(deskGroup);

  // 书台基座前左脚叠放的厚重精装典籍组（连同自带接触影远离右侧铃兰花钵，彻底释放呼吸间距！）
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
  bookstack.position.set(-0.44, 0, 0.22);
  bookstack.rotation.y = 0.38;
  root.add(bookstack);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  let halo = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 1.44, 0.08);
    halo.scale.set(1.42, 1.12, 1);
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
        haloMat.opacity = Math.min(0.82, 0.18 + nightBoost * 0.35 + lift * 0.52 + 0.06 * Math.sin(elapsed * 2.5));
        const sc = 1.32 + lift * 0.65;
        halo.scale.set(sc, sc * 0.82, 1);
      }
    },
  };
}

/**
 * R5 核心器物 ④：雪瓷鎏金画架展板 + 高清博物馆级 GPT 艺术画（painting_gallery_tapestry / painting_gallery_starchart）
 */
function buildCeremonialArtEasel(THREE, tracker, H, worldTex, mats, {
  artKey = 'painting_gallery_starchart',
  fallbackVariant = 'starmap',
  width = 1.72,
  height = 1.24,
  seed = 11,
} = {}) {
  const root = new THREE.Group();

  const easelShadow = H.createContactShadowDecal(tracker, {
    w: width + 0.52,
    d: 1.02,
    opacity: 0.40,
    y: 0.011,
    shape: 'rect',
    color: 0x15223e,
  });
  easelShadow.renderOrder = 4;
  root.add(easelShadow);

  // 博物馆级双层斜边雪瓷大理石阶梯展座 + 车花巴洛克雪瓷廊柱 + 卷草黄铜托臂 + 拱顶鎏金山花冠饰（彻底告别双杆广告牌！）
  const plinthW = width + 0.34;
  const plinthLowerGeo = tracker.geo(new THREE.BoxGeometry(plinthW, 0.11, 0.70));
  const plinthUpperGeo = tracker.geo(new THREE.BoxGeometry(plinthW - 0.14, 0.10, 0.54));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(plinthLowerGeo, { shadowColor: 0x546b94, bottomBand: 0.44, bottomStrength: 0.24, downwardStrength: 0.20 });
    H.applyVerticalCavityAO(plinthUpperGeo, { shadowColor: 0x546b94, bottomBand: 0.36, bottomStrength: 0.18, downwardStrength: 0.16 });
  }
  const plinthLower = new THREE.Mesh(plinthLowerGeo, mats.porcelainAo || mats.porcelain);
  plinthLower.position.y = 0.055;
  plinthLower.castShadow = true;
  plinthLower.receiveShadow = true;
  const plinthUpper = new THREE.Mesh(plinthUpperGeo, mats.porcelainAo || mats.porcelain);
  plinthUpper.position.y = 0.16;
  plinthUpper.castShadow = true;
  plinthUpper.receiveShadow = true;
  const plinthGoldCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(plinthW - 0.10, 0.032, 0.58)), mats.gold);
  plinthGoldCollar.position.y = 0.215;
  const plinthInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.18, 0.065, 0.025)), mats.royalBlue);
  plinthInlay.position.set(0, 0.155, 0.275);
  root.add(plinthLower, plinthUpper, plinthGoldCollar, plinthInlay);

  const postX = width * 0.5 + 0.065;
  const frameCenterY = 0.92 + height * 0.5;
  const postBaseY = 0.22;
  const postTopY = frameCenterY + height * 0.5 + 0.16;
  const postH = postTopY - postBaseY;
  const turnedPostGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.082, 0.06),
    new THREE.Vector2(0.064, 0.12),
    new THREE.Vector2(0.052, 0.22),
    new THREE.Vector2(0.048, postH * 0.45),
    new THREE.Vector2(0.056, postH * 0.50),
    new THREE.Vector2(0.046, postH * 0.55),
    new THREE.Vector2(0.044, postH - 0.16),
    new THREE.Vector2(0.066, postH - 0.08),
    new THREE.Vector2(0.078, postH),
    new THREE.Vector2(0.002, postH),
  ], 14));
  [-postX, postX].forEach((px, pIdx) => {
    const side = pIdx === 0 ? -1 : 1;
    const post = new THREE.Mesh(turnedPostGeo, mats.porcelainAo || mats.porcelain);
    post.position.set(px, postBaseY, -0.05);
    post.castShadow = true;
    const ringBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.014, 8, 18)), mats.gold);
    ringBot.rotation.x = Math.PI * 0.5;
    ringBot.position.set(px, postBaseY + 0.11, -0.05);
    const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.058, 0.012, 8, 16)), mats.gold);
    ringMid.rotation.x = Math.PI * 0.5;
    ringMid.position.set(px, postBaseY + postH * 0.50, -0.05);
    const ringTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.014, 8, 18)), mats.gold);
    ringTop.rotation.x = Math.PI * 0.5;
    ringTop.position.set(px, postTopY - 0.07, -0.05);
    const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), mats.gold);
    fin.scale.set(0.80, 1.48, 0.80);
    fin.position.set(px, postTopY + 0.095, -0.05);
    // 后方斜撑底座与黄铜卷草角托（实体承托画框下沿）
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, postBaseY + 0.05, -0.22),
      new THREE.Vector3(px, postBaseY + 0.28, -0.14),
      new THREE.Vector3(px, postBaseY + 0.52, -0.06),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 10, 0.022, 8, false)), mats.gold);
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px - side * 0.04, frameCenterY - height * 0.5 - 0.30, -0.03),
      new THREE.Vector3(px - side * 0.12, frameCenterY - height * 0.5 - 0.16, -0.01),
      new THREE.Vector3(px - side * 0.26, frameCenterY - height * 0.5 - 0.06, -0.01),
    ]);
    const scrollBracket = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.016, 8, false)), mats.gold);
    root.add(post, ringBot, ringMid, ringTop, fin, brace, scrollBracket);
  });

  // 雕花上下横梁 + 巴洛克流线拱形鎏金山花冠饰
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postX * 2 + 0.12, 0.068, 0.11)), mats.porcelain);
  topRail.position.set(0, frameCenterY + height * 0.5 + 0.075, -0.05);
  const topRailGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postX * 2 + 0.16, 0.028, 0.13)), mats.gold);
  topRailGold.position.set(0, frameCenterY + height * 0.5 + 0.115, -0.05);
  const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postX * 2 + 0.12, 0.075, 0.15)), mats.porcelain);
  botRail.position.set(0, frameCenterY - height * 0.5 - 0.065, -0.02);
  const botRailGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postX * 2 + 0.16, 0.026, 0.17)), mats.gold);
  botRailGold.position.set(0, frameCenterY - height * 0.5 - 0.025, -0.02);
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-width * 0.34, frameCenterY + height * 0.5 + 0.115, -0.04),
    new THREE.Vector3(-width * 0.16, frameCenterY + height * 0.5 + 0.24, -0.03),
    new THREE.Vector3(0, frameCenterY + height * 0.5 + 0.30, -0.025),
    new THREE.Vector3(width * 0.16, frameCenterY + height * 0.5 + 0.24, -0.03),
    new THREE.Vector3(width * 0.34, frameCenterY + height * 0.5 + 0.115, -0.04),
  ]);
  const crestArch = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(crestCurve, 18, 0.022, 8, false)), mats.gold);
  const crestMedal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.gold);
  crestMedal.scale.set(0.95, 1.38, 0.42);
  crestMedal.position.set(0, frameCenterY + height * 0.5 + 0.28, -0.01);
  root.add(topRail, topRailGold, botRail, botRailGold, crestArch, crestMedal);

  const frame = H.createOrnateFramePainting(tracker, {
    width,
    height,
    frameWidth: 0.10,
    subject: 'starry',
    seed,
    frameColor: 0xe6c36b,
    withLightBar: true,
    withPointLight: false,
  });
  frame.position.set(0, frameCenterY, 0.02);

  // 优先直连高清博物馆级 GPT 艺术资产（painting_gallery_tapestry / painting_gallery_starchart）
  const artRaw = worldTex && typeof worldTex.artTexture === 'function' ? worldTex.artTexture(artKey) : null;
  const artTex = (artRaw && artRaw.isTexture)
    ? artRaw
    : (artRaw && artRaw.map ? artRaw.map : createAcademyArtPlateTexture(THREE, tracker, fallbackVariant));
  const artNorm = artTex && artTex.userData ? artTex.userData.normalMap : null;

  let artMat = null;
  if (artTex) {
    artMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: artTex,
      emissiveMap: artTex,
      ...(artNorm ? { normalMap: artNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      emissive: new THREE.Color(0xe6f0ff),
      emissiveIntensity: 0.18,
      roughness: 0.42,
      metalness: 0.05,
    }));
    const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width - 0.28, height - 0.28)), artMat);
    face.position.z = 0.040;
    frame.add(face);
  }
  root.add(frame);

  return {
    group: root,
    update(elapsed, env = {}) {
      frame.update(elapsed, env);
      if (artMat) {
        artMat.emissiveIntensity = 0.16 + (env.duskFactor || 0) * 0.06 + (env.nightFactor || 0) * 0.12;
      }
    },
  };
}

/**
 * R5 核心器物 ⑤：高细分雪瓷釉面鎏金回纹高脚花柱 + 分层翠绿长叶与弯垂铃兰钟形白蕾
 * 100% 彻底清除黑糊圆球、塑料交通锥假花、穿模浮空细黄铁丝与廉价蓝橡皮筋！
 */
function buildCeremonialFloralColumn(THREE, tracker, H, mats, sharedFloral, { seed = 1, scale = 1.0 } = {}) {
  const root = new THREE.Group();

  const floralShadow = H.createContactShadowDecal(tracker, {
    w: 1.38 * scale,
    d: 1.38 * scale,
    opacity: 0.38,
    y: 0.011,
    shape: 'oval',
    color: 0x15223e,
  });
  floralShadow.renderOrder = 4;
  root.add(floralShadow);

  // 28 段高细分雪瓷釉面鎏金回纹高脚花柱（回纹与蓝釉直接烧绘在瓷釉表面，0 浮空铁丝 / 0 蓝橡皮筋！）
  const urn = new THREE.Mesh(sharedFloral.columnGeo, sharedFloral.urnMat);
  urn.castShadow = true;
  urn.receiveShadow = true;
  root.add(urn);

  // 精准贴合收腰古典花柱对应高度半径的口沿金环、颈部金环与底座金环（误差 < 0.002m，0 悬空穿模！）
  const mouthGold = new THREE.Mesh(sharedFloral.mouthGoldGeo, mats.gold);
  mouthGold.rotation.x = Math.PI * 0.5;
  mouthGold.position.y = 1.672;
  const neckGold = new THREE.Mesh(sharedFloral.neckGoldGeo, mats.gold);
  neckGold.rotation.x = Math.PI * 0.5;
  neckGold.position.y = 1.08;
  const footGold = new THREE.Mesh(sharedFloral.footGoldGeo, mats.gold);
  footGold.rotation.x = Math.PI * 0.5;
  footGold.position.y = 0.085;
  root.add(mouthGold, neckGold, footGold);

  // 分层清爽翠绿铃兰宽长叶卡片（外圈 8 片弧弯基叶 + 内圈 6 片嫩碧上叶，绝非黑糊球！）
  const foliagePivot = new THREE.Group();
  foliagePivot.position.y = 1.58;
  root.add(foliagePivot);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + seed * 0.43;
    const leaf = new THREE.Mesh(sharedFloral.leafGeoLg, sharedFloral.leafMatDark);
    leaf.position.set(Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI * 0.5;
    leaf.rotation.x = 0.44 + (i % 2) * 0.12;
    foliagePivot.add(leaf);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed * 0.77 + 0.32;
    const leaf = new THREE.Mesh(sharedFloral.leafGeoSm, sharedFloral.leafMatLight);
    leaf.position.set(Math.cos(a) * 0.08, 0.02, Math.sin(a) * 0.08);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI * 0.5;
    leaf.rotation.x = 0.22 + (i % 2) * 0.08;
    foliagePivot.add(leaf);
  }

  // 8 支优雅弯垂弧形细茎 + 每支串生 3 朵玲珑铃兰钟形白蕾 + 顶蕾（全由实体细花梗连接，0 塑料交通锥！）
  const branchCount = 8;
  for (let i = 0; i < branchCount; i++) {
    const a = (i / branchCount) * Math.PI * 2 + seed * 0.31;
    const isInner = i < 2;
    const rad = isInner ? 0.22 : (0.35 + (i % 3) * 0.06);
    const peakH = isInner ? 0.64 : (0.46 + (i % 2) * 0.10);
    const ca = Math.cos(a), sa = Math.sin(a);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.04, -0.02, sa * 0.04),
      new THREE.Vector3(ca * rad * 0.34, peakH * 0.78, sa * rad * 0.34),
      new THREE.Vector3(ca * rad * 0.80, peakH, sa * rad * 0.80),
      new THREE.Vector3(ca * (rad + 0.10), peakH * 0.78, sa * (rad + 0.10)),
      new THREE.Vector3(ca * (rad + 0.13), peakH * 0.60, sa * (rad + 0.13)),
    ]);
    foliagePivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 14, 0.0072, 6, false)), sharedFloral.stemMat));

    const bellTs = [0.52, 0.72, 0.88];
    for (let b = 0; b < bellTs.length; b++) {
      const pt = curve.getPoint(bellTs[b]);
      const sc = 1.04 - b * 0.14;
      const ped = new THREE.Mesh(sharedFloral.pedicelGeo, sharedFloral.stemMat);
      ped.position.set(pt.x, pt.y - 0.016, pt.z);
      const bell = new THREE.Mesh(sharedFloral.bellGeo, sharedFloral.bellMat);
      bell.position.set(pt.x, pt.y - 0.088 * sc, pt.z);
      bell.scale.setScalar(sc);
      bell.rotation.set(sa * 0.18, a, -ca * 0.18);
      const stm = new THREE.Mesh(sharedFloral.stamenGeo, sharedFloral.stamenMat);
      stm.position.set(pt.x, pt.y - 0.068 * sc, pt.z);
      foliagePivot.add(ped, bell, stm);
    }
    const tipPt = curve.getPoint(0.99);
    const bud = new THREE.Mesh(sharedFloral.budGeo, sharedFloral.bellMat);
    bud.position.set(tipPt.x, tipPt.y - 0.013, tipPt.z);
    foliagePivot.add(bud);
  }

  if (scale !== 1.0) root.scale.setScalar(scale);

  let shimmerTimer = 0;

  return {
    group: root,
    triggerShimmer() {
      shimmerTimer = 2.4;
    },
    update(dt, elapsed, env = {}) {
      const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.2;
      foliagePivot.rotation.z = Math.sin(elapsed * 1.45 + seed) * (0.014 + wind * 0.015);
      foliagePivot.rotation.x = Math.cos(elapsed * 1.15 + seed * 0.7) * (0.010 + wind * 0.010);
      if (shimmerTimer > 0) shimmerTimer = Math.max(0, shimmerTimer - dt);
      const boost = shimmerTimer > 0 ? Math.sin(Math.min(1, shimmerTimer / 2.4) * Math.PI) : 0;
      sharedFloral.bellMat.emissiveIntensity = Math.max(sharedFloral.bellMat.emissiveIntensity, 0.14 + boost * 0.85);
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

  const hasCavityAO = typeof H.applyVerticalCavityAO === 'function';
  const woodRaw = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark') : null;
  const woodTex = woodRaw && woodRaw.isTexture ? woodRaw : (woodRaw && woodRaw.map ? woodRaw.map : null);
  const woodNorm = (woodRaw && woodRaw.normalMap) || (woodTex && woodTex.userData && woodTex.userData.normalMap) || (worldTex && worldTex.normals && worldTex.normals.walnut) || null;
  const woodRough = (woodRaw && woodRaw.roughnessMap) || (woodTex && woodTex.userData && woodTex.userData.roughnessMap) || (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const ironNorm = (worldTex && worldTex.normals && worldTex.normals.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const marbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble() : null;
  const marbleTex = marbleRaw && marbleRaw.isTexture ? marbleRaw : (marbleRaw && marbleRaw.map ? marbleRaw.map : null);
  const marbleNorm = (marbleRaw && marbleRaw.normalMap) || (marbleTex && marbleTex.userData && marbleTex.userData.normalMap) || (worldTex && worldTex.normals && worldTex.normals.marble) || null;
  const marbleRough = (marbleRaw && marbleRaw.roughnessMap) || (marbleTex && marbleTex.userData && marbleTex.userData.roughnessMap) || (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      ...(marbleTex ? { map: marbleTex } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.26, 0.26) } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      color: 0xf0f5fd,
      roughness: 0.44,
      metalness: 0.05,
    })),
    porcelainAo: tracker.mat(new THREE.MeshStandardMaterial({
      ...(marbleTex ? { map: marbleTex } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      color: 0xf0f5fd,
      roughness: 0.46,
      metalness: 0.05,
      vertexColors: hasCavityAO,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1644a8,
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.18, 0.18) } : {}),
      roughness: 0.38,
      metalness: 0.18,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4c068,
      ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.30,
      metalness: 0.84,
      envMapIntensity: 1.40,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.20,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3c29,
      ...(woodTex ? { map: woodTex } : {}),
      ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
      ...(woodRough ? { roughnessMap: woodRough } : {}),
      roughness: 0.56,
      metalness: 0.08,
    })),
  };

  const flameTex = createSoftCandleFlameTexture(THREE, tracker);
  const fretworkTex = createPorcelainFretworkTexture(THREE, tracker);
  const lilyLeafTex = createLilyLeafCardTexture(THREE, tracker);

  // 共享高细分雪瓷高脚花柱与铃兰花艺资源（零重复分配）
  function makeCurvedLeafGeo(len, maxW) {
    const geo = new THREE.PlaneGeometry(maxW, len, 4, 10);
    geo.translate(0, len * 0.5, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const u = THREE.MathUtils.clamp(vy / len, 0, 1);
      const archZ = Math.pow(u, 1.85) * len * 0.46 - Math.abs(vx) * 0.18;
      const droopY = vy * (1.0 - u * 0.16);
      pos.setXYZ(i, vx, droopY, archZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 优雅收腰古典花柱轮廓（消除腰部保龄球鼓包）+ 按物理高度精准归一化 V 坐标，彻底消灭柱身中段土黄拉丝污带！
  function buildHeightNormalizedFloralColumnGeo() {
    const profile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.31, 0.09),
      new THREE.Vector2(0.24, 0.17),
      new THREE.Vector2(0.185, 0.25),
      new THREE.Vector2(0.148, 0.36),
      new THREE.Vector2(0.136, 0.56),
      new THREE.Vector2(0.132, 0.78),
      new THREE.Vector2(0.142, 0.98),
      new THREE.Vector2(0.162, 1.07),
      new THREE.Vector2(0.156, 1.11),
      new THREE.Vector2(0.118, 1.18),
      new THREE.Vector2(0.155, 1.28),
      new THREE.Vector2(0.245, 1.42),
      new THREE.Vector2(0.315, 1.58),
      new THREE.Vector2(0.352, 1.675),
      new THREE.Vector2(0.312, 1.675),
      new THREE.Vector2(0.205, 1.48),
      new THREE.Vector2(0.002, 1.44),
    ];
    const geo = new THREE.LatheGeometry(profile, 28);
    const maxY = 1.675;
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const vNorm = THREE.MathUtils.clamp(py / maxY, 0.0, 1.0);
      uv.setY(i, vNorm);
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const sharedFloral = {
    columnGeo: buildHeightNormalizedFloralColumnGeo(),
    urnMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      ...(fretworkTex ? { map: fretworkTex } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.12, 0.12) } : {}),
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    })),
    mouthGoldGeo: tracker.geo(new THREE.TorusGeometry(0.336, 0.016, 10, 32)),
    neckGoldGeo: tracker.geo(new THREE.TorusGeometry(0.160, 0.013, 8, 24)),
    footGoldGeo: tracker.geo(new THREE.TorusGeometry(0.312, 0.014, 8, 28)),
    leafGeoLg: makeCurvedLeafGeo(0.50, 0.15),
    leafGeoSm: makeCurvedLeafGeo(0.36, 0.115),
    leafMatDark: tracker.mat(new THREE.MeshStandardMaterial({
      ...(lilyLeafTex ? { map: lilyLeafTex } : {}),
      color: 0xdff5e8,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.56,
      side: THREE.DoubleSide,
    })),
    leafMatLight: tracker.mat(new THREE.MeshStandardMaterial({
      ...(lilyLeafTex ? { map: lilyLeafTex } : {}),
      color: 0xf0fff6,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.50,
      side: THREE.DoubleSide,
    })),
    stemMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b8461, roughness: 0.64 })),
    bellMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfafdff,
      emissive: new THREE.Color(0xcbe8ff),
      emissiveIntensity: 0.14,
      roughness: 0.20,
      clearcoat: 0.85,
      side: THREE.DoubleSide,
    })),
    bellGeo: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.066),
      new THREE.Vector2(0.014, 0.062),
      new THREE.Vector2(0.025, 0.046),
      new THREE.Vector2(0.029, 0.023),
      new THREE.Vector2(0.034, 0.006),
      new THREE.Vector2(0.030, 0.0),
    ], 14)),
    budGeo: tracker.geo(new THREE.SphereGeometry(0.016, 10, 8)),
    stamenGeo: tracker.geo(new THREE.SphereGeometry(0.0085, 8, 6)),
    stamenMat: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf7d881 })),
    pedicelGeo: tracker.geo(new THREE.CylinderGeometry(0.0030, 0.0036, 0.040, 6)),
  };

  // ==========================================================================
  // 1. R5 英雄器物 ①：24 组高穹悬浮星烛阵（全部上移至 y=7.65..10.65，0 挡栏杆 / 0 金色 T 字穿模）
  // ==========================================================================
  const floatingCandles = buildFloatingAstralCandles(THREE, tracker, worldTex, mats, flameTex, group);

  // ==========================================================================
  // 2. R5 英雄器物 ②：4 座雪瓷大理石雕花立柱 + 香槟金 5 臂水晶烛台（外移至 ±11.4 / ±15.8，彻底消除与首排阶梯柱墩及左翼讲台群挤撞！）
  // ==========================================================================
  const candelabraSpecs = [
    { x: -11.4, z: -2.95, columnH: 1.50, warmTone: false },
    { x:  11.4, z: -2.95, columnH: 1.50, warmTone: false },
    { x: -15.8, z: -2.75, columnH: 1.74, warmTone: true },
    { x:  15.8, z: -2.75, columnH: 1.74, warmTone: true },
  ];
  const ceremonialCandelabras = candelabraSpecs.map((sp, idx) => {
    const cd = buildPorcelainCandelabraColumn(THREE, tracker, H, worldTex, mats, flameTex, {
      columnH: sp.columnH,
      warmTone: sp.warmTone,
      idx,
    });
    cd.group.position.set(sp.x, 0, sp.z);
    group.add(cd.group);
    return cd;
  });

  // ==========================================================================
  // 3. R5 英雄器物 ③：流线金翼《阿斯拉建校星典》仪典讲台 + 精装书堆 + 整齐请柬（与左铃兰花钵 -3.55 及浑天仪 -6.35 保持舒展留白！）
  // ==========================================================================
  const foundingCodex = buildFoundingCodexPedestal(THREE, tracker, H, worldTex, mats);
  foundingCodex.group.position.set(-4.55, 0, -1.70);
  foundingCodex.group.rotation.y = 0.22;
  group.add(foundingCodex.group);

  // ==========================================================================
  // 4. R5 英雄器物 ④：2 座博物馆级雪瓷鎏金画架展板（左右严格对称置于 ±8.90, -2.55，与浑天仪 -6.35 及荣誉名录 5.75 舒展留白！）
  // ==========================================================================
  const westEasel = buildCeremonialArtEasel(THREE, tracker, H, worldTex, mats, {
    artKey: 'mural_septem_montes',
    fallbackVariant: 'crest',
    width: 1.84,
    height: 1.14,
    seed: 17,
  });
  westEasel.group.position.set(-8.90, 0, -2.55);
  westEasel.group.rotation.y = 0.24;
  group.add(westEasel.group);

  const eastEasel = buildCeremonialArtEasel(THREE, tracker, H, worldTex, mats, {
    artKey: 'painting_gallery_starchart',
    fallbackVariant: 'starmap',
    width: 1.84,
    height: 1.18,
    seed: 29,
  });
  eastEasel.group.position.set(8.90, 0, -2.55);
  eastEasel.group.rotation.y = -0.24;
  group.add(eastEasel.group);

  // ==========================================================================
  // 5. R5 英雄器物 ⑤：6 座礼堂侧翼高细分收腰雪瓷回纹花柱 + 翠绿长叶弯垂铃兰花艺
  //    前排花柱全部外移至前景主柱外侧翼（|x| >= 9.85），让左右织锦画架、星盘拉杆台与荣誉读经台 100% 舒展无遮挡！
  // ==========================================================================
  const floralColSpecs = [
    { x: -9.85, z: 2.85, scale: 0.95, seed: 11 },
    { x:  9.85, z: 2.85, scale: 0.95, seed: 23 },
    { x: -13.6, z: 2.85, scale: 0.94, seed: 37 },
    { x:  13.6, z: 2.85, scale: 0.94, seed: 53 },
    { x: -17.4, z: 2.75, scale: 0.92, seed: 67 },
    { x:  17.4, z: 2.75, scale: 0.92, seed: 79 },
  ];
  const floralColumns = floralColSpecs.map((sp) => {
    const fc = buildCeremonialFloralColumn(THREE, tracker, H, mats, sharedFloral, sp);
    fc.group.position.set(sp.x, 0, sp.z);
    group.add(fc.group);
    return fc;
  });

  // ==========================================================================
  // 6. R6 次级微细节：4 套不重样院系分支挂旗（H.createHeraldicBannerMesh）+ 前排贵宾席整齐流程册
  //    包厢承重托柱 6 面（上抬并精炼至 y=4.02, h=1.48，顶缘 <=4.79 稳悬于包厢底梁之下、底缘 >=3.28 彻底高于前方烛台白焰！）
  //    + 左右侧墙空壁柱 2 面（x=±21.38, z=-2.15, y=7.65，完整避让侧墙高窗 z<=-2.92 / z>=1.98 与下方拱门楼 y<=6.1！）
  // ==========================================================================
  const galleryBanners = [];
  const bannerSpecs = [
    { x: -18.2, y: 4.02, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_water',  hem: 'swallowtail', fringe: true,  phase: 0.4, mount: 'col' },
    { x: -12.5, y: 4.02, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_ice',    hem: 'pointed',     fringe: true,  phase: 1.2, mount: 'col' },
    { x:  -6.8, y: 4.04, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_dorm',   hem: 'straight',    fringe: false, phase: 2.0, mount: 'col' },
    { x:   6.8, y: 4.04, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_water',  hem: 'swallowtail', fringe: true,  phase: 2.8, mount: 'col' },
    { x:  12.5, y: 4.02, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_ice',    hem: 'pointed',     fringe: true,  phase: 3.6, mount: 'col' },
    { x:  18.2, y: 4.02, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_combat', hem: 'pointed',     fringe: true,  phase: 4.4, mount: 'col' },
    { x: -21.38, y: 7.65, z: -2.15, ry:  Math.PI * 0.5, w: 1.00, h: 2.00, key: 'banner_asra_dorm', hem: 'straight', fringe: false, phase: 5.1, mount: 'wallL' },
    { x:  21.38, y: 7.65, z: -2.15, ry: -Math.PI * 0.5, w: 1.00, h: 2.00, key: 'banner_asra_ice',  hem: 'pointed',  fringe: true,  phase: 5.9, mount: 'wallR' },
  ];
  const bannerColArmGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.052, 0.40));
  const bannerWallArmGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.052, 0.052));
  const useHeraldicHelper = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const ban = useHeraldicHelper
      ? H.createHeraldicBannerMesh(tracker, {
        textureKey: bs.key,
        width: bs.w,
        height: bs.h,
        hemStyle: bs.hem,
        pleats: 3,
        foldDepth: 0.052,
        withRod: true,
        withFringe: bs.fringe,
        withBrackets: true,
        goldColor: 0xe2bc62,
        anchor: 'center',
      })
      : H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width: bs.w,
        height: bs.h,
        primaryColor: '#1644a8',
        accentColor: '#e6c36b',
        emblem: 'crest',
        pleats: 4,
        foldDepth: 0.068,
        swallowtail: true,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
    if (ban && ban.clothMat && ban.artTex) {
      ban.clothMat.emissiveMap = ban.artTex;
      ban.clothMat.emissive = new THREE.Color(0xdbe8ff);
      ban.clothMat.emissiveIntensity = 0.14;
      ban.clothMat.needsUpdate = true;
    }
    ban.position.set(bs.x, bs.y, bs.z);
    ban.rotation.y = bs.ry;
    group.add(ban);

    const rodWorldY = bs.y + bs.h * 0.5 + 0.032;
    if (bs.mount === 'col') {
      const mountArm = new THREE.Mesh(bannerColArmGeo, mats.gold);
      mountArm.position.set(bs.x, rodWorldY, bs.z - 0.19);
      group.add(mountArm);
    } else if (bs.mount === 'wallL' || bs.mount === 'wallR') {
      const dirX = bs.mount === 'wallL' ? -1 : 1;
      [-0.36, 0.36].forEach((dz) => {
        const wArm = new THREE.Mesh(bannerWallArmGeo, mats.gold);
        wArm.position.set(bs.x + dirX * 0.20, rodWorldY, bs.z + dz);
        group.add(wArm);
      });
    }
    galleryBanners.push({ handle: ban, phase: bs.phase });
  }

  // 观礼席第一排贵宾席坐垫上整齐搁置的 8 册烫金典礼流程册（y = 0.87, z = -4.15）
  const bookletMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf2e1, roughness: 0.72 }));
  const bookletGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.018, 0.30));
  const bookletTrimGeo = tracker.geo(new THREE.BoxGeometry(0.244, 0.020, 0.045));

  const seatBookletXs = [-13.4, -10.8, -8.2, -6.5, 6.5, 8.2, 10.8, 13.4];
  for (let i = 0; i < seatBookletXs.length; i++) {
    const bx = seatBookletXs[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.87, -4.15);
    bg.rotation.y = (i % 2 === 0 ? 0.14 : -0.16);
    const bk = new THREE.Mesh(bookletGeo, bookletMat);
    const bTrim = new THREE.Mesh(bookletTrimGeo, mats.royalBlue);
    bTrim.position.z = -0.10;
    const bSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 10)), mats.gold);
    bSeal.position.set(0.05, 0.012, 0.06);
    bg.add(bk, bTrim, bSeal);
    group.add(bg);
  }

  // ==========================================================================
  // 7. R7 局部蓝紫星穹光尘（环绕《建校星典》与高穹悬浮星烛弧，呼应蓝紫彩窗光斑）
  // ==========================================================================
  const localMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 34 : 68,
    width: 14.5,
    height: 6.2,
    depth: 5.4,
    colors: [0xc4b5fd, 0xfde68a, 0x93c5fd, 0x7dd3fc],
    size: 18,
    opacity: 0.52,
    speed: 0.22,
    seed: 809,
  });
  localMotes.position.set(0, 4.6, -1.6);
  group.add(localMotes);

  // ==========================================================================
  // 8. R8 原著第二卷克制西幻 [E] 微交互（3 处完整保留，距基底全部交互/出口 >= 2.9m）
  // ==========================================================================
  const codexLore = [
    '翻开《阿斯拉建校星典》扉页，烫金古体铭文映着星烛微光：「以星穹为穹，以寒霜为镜——凡踏入此殿者，皆以求真之心立誓。」',
    '书页旁留着几行清秀的新生报到墨迹，记载着十二岁入学那年开学典礼的钟声、水冰分院授徽礼，以及全礼堂一齐点亮的悬浮星烛。',
    '蓝金丝带书签正停在《七贤训诫》一章：「天赋只是推开殿门的微风，唯日复一日的沉心修炼，方能望见苍穹之上的星海。」',
  ];

  const flowerProgramLore = [
    '雪瓷鎏金回纹花柱上插满优雅弯垂的北极铃兰与翠绿长叶；微风拂过时，清冽淡雅的花香仿佛带人回到开学盛典初启的那一刻。',
    '花柱旁整齐卷放的皇家蓝火漆鎏金典礼节目单上，依次列着：迎新星烛齐明、新生分院宣誓、以及魔法史特别讲座。',
    '前排贵宾席上还整齐摆放着烫金典礼流程册，扉页角落勾勒着一枚小小的冰晶雪花——那是阿斯拉水冰系独有的雅致徽记。',
  ];

  const domeGazeLore = [
    '仰望大礼堂高穹，巨型蓝金星象仪正随星轨缓缓进动，十二星宿菱晶与高空二十四支悬浮星烛交相辉映，宛如置身静谧星海。',
    '细碎的蓝金星尘沿高耸哥特彩窗倾泻而下——据说每逢开学盛典与毕业仪典，穹顶星象仪都会与《七座山》星图同频共鸣。',
    '在这里深吸一口清凉的圣堂空气，连悬浮在穹顶之下的星烛也应和着魔力律动轻柔起伏，将整座阿斯拉的静雅与宏大尽收眼底。',
  ];

  let codexIdx = 0;
  let flowerIdx = 0;
  let domeIdx = 0;

  const interactables = [
    {
      id: 'asra_founding_star_codex',
      label: '翻阅《阿斯拉建校星典》',
      prompt: '按 [E] 翻阅《阿斯拉建校星典》 · 诵读新生入学誓词',
      x: -4.35,
      z: -1.25,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        foundingCodex.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.6, x: -4.55, y: 1.65, z: -1.70 });
        msg(codexLore[codexIdx % codexLore.length], 4800);
        codexIdx++;
      },
    },
    {
      id: 'ceremonial_flower_program',
      label: '查看仪典花柱与典礼节目单',
      prompt: '按 [E] 端详雪瓷铃兰花柱与烫金开学典礼节目单',
      x: 8.85,
      z: 2.25,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        if (floralColumns[1]) floralColumns[1].triggerShimmer();
        if (floralColumns[0]) floralColumns[0].triggerShimmer();
        pulse({ color: 0xfde68a, intensity: 3.4, x: 9.85, y: 2.2, z: 2.85 });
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
        pulse({ color: 0x7dd3fc, intensity: 4.5, x: -10.8, y: 8.4, z: -1.6 });
        msg(domeGazeLore[domeIdx % domeGazeLore.length], 5000);
        domeIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置远离隐藏、走近柔显的地面光环符印（彻底隐藏闲置悬浮八面体地标！）
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: idx === 1 ? 0xfde68a : 0x7dd3fc,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    let ringMat = null;
    let gemMesh = null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          gemMesh = ch;
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMat = ch.material;
        }
      }
      mk.group.visible = false;
    }
    group.add(mk.group);
    return { mk, x: item.x, z: item.z, ringMat, gemMesh };
  });

  // ==========================================================================
  // 零 GC 每帧动态联动 update(dt, elapsed, env) 与 100% 可逆 dispose()
  // ==========================================================================
  const draftEnv = { windStrength: 0.2 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const px = typeof env.playerX === 'number' ? env.playerX : 0;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 2.05;

    // 1. 24 组高穹悬浮星烛阵起伏呼吸与仪式波纹
    floatingCandles.update(safeDt, safeElapsed, env);

    // 2. 4 座雪瓷大理石多臂水晶烛台、建校星典书台、双雪瓷画架与 6 座雪瓷回纹铃兰花柱
    for (let i = 0; i < ceremonialCandelabras.length; i++) {
      ceremonialCandelabras[i].update(safeElapsed, env);
    }
    foundingCodex.update(safeDt, safeElapsed, env);
    westEasel.update(safeElapsed, env);
    eastEasel.update(safeElapsed, env);

    sharedFloral.bellMat.emissiveIntensity = 0.14 + (env.nightFactor || 0) * 0.18;
    for (let i = 0; i < floralColumns.length; i++) {
      floralColumns[i].update(safeDt, safeElapsed, env);
    }

    // 3. 4 套院系分支纹章廊旗轻摆、织锦微光与局部蓝紫星穹光尘
    draftEnv.windStrength = 0.14 + wind * 0.28;
    const banEm = 0.14 + (env.duskFactor || 0) * 0.03 + (env.nightFactor || 0) * 0.05;
    for (let i = 0; i < galleryBanners.length; i++) {
      const gb = galleryBanners[i];
      gb.handle.update(safeElapsed + gb.phase, draftEnv);
      if (gb.handle.clothMat && gb.handle.clothMat.emissiveMap) {
        gb.handle.clothMat.emissiveIntensity = banEm;
      }
    }
    localMotes.update(safeDt, safeElapsed, env);

    // 4. 新增 [E] 微交互地面光环符印：远离隐藏、走近柔和浮现（零闲置悬浮八面体！）
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const dist = Math.hypot(px - entry.x, pz - entry.z);
      const t = THREE.MathUtils.clamp((3.4 - dist) / 1.8, 0, 1);
      const prox = t * t * (3 - 2 * t);
      if (prox <= 0.005) {
        if (entry.mk.group) entry.mk.group.visible = false;
      } else {
        if (entry.mk.group) entry.mk.group.visible = true;
        entry.mk.update(safeElapsed);
        if (entry.gemMesh) entry.gemMesh.visible = false;
        if (entry.ringMat && entry.ringMat.uniforms && entry.ringMat.uniforms.uOpacity) {
          entry.ringMat.uniforms.uOpacity.value *= prox;
        }
      }
    }
  }

  function dispose() {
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
