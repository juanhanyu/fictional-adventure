(function(global){
'use strict';
/**
 * water_class.js
 * 圣阿斯拉 · 水系魔导教室（安娜·贝尔导师的明净阶梯魔导教室）
 *
 * Ultra-Detailed HD-2D 3D Scene Module for 《转生千金～到了异世界就要悠闲地生活》
 * 5 阶段打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查
 *
 * 核心创意亮点：
 * 1. 悬浮水球流体塑形实验（水球态 / 水环态 / 水刃态三态实时 3D 变形 + 36 颗彩虹折射水珠螺旋爆发）
 * 2. 水幕黑板法阵激活（手绘水流体力学法阵高光点亮 + 全教室地板自定义 GLSL 流动蓝光水纹光网）
 */

const SCENE_META = {
  id: 'water_class',
  walkBounds: { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 5.0, dist: 14.6, fov: 36, lookY: 2.3, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '悬浮水球流体塑形实验（球体/水环/水刃三态实时变形与彩虹水珠）',
    '水幕黑板法阵激活（全教室地板浮现流动蓝光水纹光网）',
  ],
};

/* ============================================================================
 * 场景专属程序化 Canvas 纹理工具（绝不污染 worldTex 全局缓存）
 * ============================================================================ */

function setSrgb(THREE, tex) {
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

/**
 * 1024x512 深海蓝晶石水系魔导黑板（底图 + 独立 Additive 发光符文层）
 * 手绘水元素流体动力学法阵、波浪微分方程曲线、魔力循环环路与古典魔导标注
 */
function createWaterBlackboardTextures(THREE, tracker) {
  const w = 1024;
  const h = 512;

  // --- 底图 Canvas：深海蓝晶石黑板 + 柔和粉笔公式 ---
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = w;
  baseCanvas.height = h;
  const ctx = baseCanvas.getContext('2d');

  // --- 发光层 Canvas：纯黑底 + 高亮青白水纹法阵（Additive 叠加） ---
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = w;
  glowCanvas.height = h;
  const gctx = glowCanvas.getContext('2d');
  gctx.fillStyle = '#000000';
  gctx.fillRect(0, 0, w, h);

  // 深海蓝晶石质感渐变底色
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0a1e38');
  bg.addColorStop(0.5, '#0e294a');
  bg.addColorStop(1, '#081930');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 石板微颗粒与轻柔粉笔擦痕（确定性伪随机）
  let seed = 42197;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 650; i++) {
    const px = rnd() * w;
    const py = rnd() * h;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(186,230,253,0.035)' : 'rgba(5,12,26,0.08)';
    ctx.fillRect(px, py, 3 + rnd() * 14, 2 + rnd() * 4);
  }
  // 淡粉笔雾斑
  for (let i = 0; i < 8; i++) {
    const rx = 120 + rnd() * (w - 240);
    const ry = 80 + rnd() * (h - 160);
    const rr = 65 + rnd() * 90;
    const rg = ctx.createRadialGradient(rx, ry, 4, rx, ry, rr);
    rg.addColorStop(0, 'rgba(147,197,253,0.06)');
    rg.addColorStop(1, 'rgba(147,197,253,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 外框精细双线水波纹边框
  const drawFrame = (c, col, lw) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.lineWidth = lw * 0.55;
    c.strokeRect(28, 28, w - 56, h - 56);
    // 四角水滴菱花饰角
    const corners = [
      [34, 34],
      [w - 34, 34],
      [34, h - 34],
      [w - 34, h - 34],
    ];
    corners.forEach(([cx, cy]) => {
      c.beginPath();
      c.arc(cx, cy, 10, 0, Math.PI * 2);
      c.stroke();
    });
  };
  drawFrame(ctx, 'rgba(186,230,253,0.42)', 2.5);
  drawFrame(gctx, 'rgba(56,189,248,0.68)', 2.5);

  // 同步绘制核心水流体动力学法阵（中央）
  const cx = w * 0.5;
  const cy = h * 0.52;
  const drawMagicCircle = (c, strokeMain, strokeSub, glowMode) => {
    c.save();
    if (glowMode) {
      c.shadowColor = '#38bdf8';
      c.shadowBlur = 14;
    }

    // 外、中、内三层共振同心圆
    [168, 146, 106, 62].forEach((r, idx) => {
      c.strokeStyle = idx % 2 === 0 ? strokeMain : strokeSub;
      c.lineWidth = idx === 0 ? 3.2 : 2.0;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.stroke();
    });

    // 外环 24 刻度水韵符文短线
    c.strokeStyle = strokeSub;
    c.lineWidth = 1.6;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * 147, cy + Math.sin(a) * 147);
      c.lineTo(cx + Math.cos(a) * 167, cy + Math.sin(a) * 167);
      c.stroke();
    }

    // 交错双正方形（八芒流体相干结界）
    for (let rot = 0; rot < 2; rot++) {
      const off = rot * (Math.PI / 4);
      c.strokeStyle = rot === 0 ? strokeMain : strokeSub;
      c.lineWidth = 2.1;
      c.beginPath();
      for (let i = 0; i <= 4; i++) {
        const a = off + (i * Math.PI) / 2;
        const px = cx + Math.cos(a) * 144;
        const py = cy + Math.sin(a) * 144;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
    }

    // 八方位节点水滴徽记
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const nx = cx + Math.cos(a) * 146;
      const ny = cy + Math.sin(a) * 146;
      c.fillStyle = glowMode ? '#e0f2fe' : '#bae6fd';
      c.beginPath();
      c.arc(nx, ny, 6.5, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = strokeMain;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(nx, ny, 12, 0, Math.PI * 2);
      c.stroke();
    }

    // 中心三叶流体涡旋线
    c.strokeStyle = strokeMain;
    c.lineWidth = 2.4;
    for (let k = 0; k < 3; k++) {
      const baseA = (k / 3) * Math.PI * 2;
      c.beginPath();
      for (let t = 0; t <= 40; t++) {
        const u = t / 40;
        const rad = 10 + u * 88;
        const ang = baseA + u * 2.15;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (t === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
    }

    // 中心水滴晶体轮廓
    c.beginPath();
    c.moveTo(cx, cy - 36);
    c.bezierCurveTo(cx + 28, cy - 2, cx + 26, cy + 32, cx, cy + 34);
    c.bezierCurveTo(cx - 26, cy + 32, cx - 28, cy - 2, cx, cy - 36);
    c.closePath();
    c.stroke();

    c.restore();
  };

  drawMagicCircle(ctx, 'rgba(219,234,254,0.82)', 'rgba(125,211,252,0.52)', false);
  drawMagicCircle(gctx, '#7dd3fc', '#38bdf8', true);

  // --- 左侧面板：波浪微分方程与驻波谐振曲线 ---
  const drawLeftPanel = (c, colMain, colAccent, glowMode) => {
    c.save();
    if (glowMode) {
      c.shadowColor = '#38bdf8';
      c.shadowBlur = 10;
    }
    c.fillStyle = colMain;
    c.font = 'bold 20px Georgia, serif';
    c.fillText('I. LEX FLUIDA · 流体谐振波方程', 48, 72);

    c.font = 'italic 18px Georgia, serif';
    c.fillStyle = colAccent;
    c.fillText('∂²Ψ/∂t² = c²∇²Ψ − γ·∂Ψ/∂t + μ·Φ(r)', 52, 108);
    c.fillText('∇ · v = 0   |   ∮ v·dl = Γ_mana', 52, 136);

    // 坐标系与双相位干涉波
    c.strokeStyle = colMain;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(54, 248);
    c.lineTo(318, 248);
    c.moveTo(58, 168);
    c.lineTo(58, 322);
    c.stroke();

    c.strokeStyle = colAccent;
    c.lineWidth = 2.4;
    c.beginPath();
    for (let x = 0; x <= 255; x += 3) {
      const env = Math.exp(-x * 0.0045);
      const y = 248 - Math.sin(x * 0.072) * 58 * env;
      if (x === 0) c.moveTo(58 + x, y);
      else c.lineTo(58 + x, y);
    }
    c.stroke();

    c.strokeStyle = glowMode ? '#e0f2fe' : 'rgba(254,240,138,0.72)';
    c.lineWidth = 1.8;
    c.beginPath();
    for (let x = 0; x <= 255; x += 3) {
      const y = 248 - Math.cos(x * 0.048) * 34;
      if (x === 0) c.moveTo(58 + x, y);
      else c.lineTo(58 + x, y);
    }
    c.stroke();

    // 下方层流 → 旋涡流线图
    c.font = '15px Georgia, serif';
    c.fillStyle = colMain;
    c.fillText('LAMINAR → VORTEX → BLADE', 54, 358);
    c.strokeStyle = colAccent;
    c.lineWidth = 1.8;
    for (let row = 0; row < 4; row++) {
      const by = 382 + row * 22;
      c.beginPath();
      for (let x = 0; x <= 245; x += 5) {
        const y = by + Math.sin(x * 0.045 + row * 0.8) * (4 + (x / 245) * 9);
        if (x === 0) c.moveTo(56 + x, y);
        else c.lineTo(56 + x, y);
      }
      c.stroke();
    }
    c.restore();
  };

  drawLeftPanel(ctx, 'rgba(226,242,255,0.88)', 'rgba(125,211,252,0.85)', false);
  drawLeftPanel(gctx, '#93c5fd', '#38bdf8', true);

  // --- 右侧面板：三态塑形转化与魔力循环环路 ---
  const drawRightPanel = (c, colMain, colAccent, glowMode) => {
    c.save();
    if (glowMode) {
      c.shadowColor = '#38bdf8';
      c.shadowBlur = 10;
    }
    c.fillStyle = colMain;
    c.font = 'bold 20px Georgia, serif';
    c.fillText('II. AQUA MORPHA · 三态塑形', 706, 72);

    // 三态三角魔力循环环
    const rcx = 842;
    const rcy = 204;
    const nodes = [
      { x: rcx, y: rcy - 72, tag: 'SPHERA · 水球' },
      { x: rcx - 86, y: rcy + 56, tag: 'ANULUS · 水环' },
      { x: rcx + 86, y: rcy + 56, tag: 'LAMINA · 水刃' },
    ];
    c.strokeStyle = colAccent;
    c.lineWidth = 2.0;
    c.beginPath();
    c.arc(rcx, rcy + 8, 86, 0, Math.PI * 2);
    c.stroke();

    c.beginPath();
    c.moveTo(nodes[0].x, nodes[0].y);
    c.lineTo(nodes[1].x, nodes[1].y);
    c.lineTo(nodes[2].x, nodes[2].y);
    c.closePath();
    c.stroke();

    nodes.forEach((n) => {
      c.fillStyle = glowMode ? '#bae6fd' : '#e0f2fe';
      c.beginPath();
      c.arc(n.x, n.y, 11, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = colMain;
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = colMain;
      c.font = 'bold 14px Georgia, serif';
      c.textAlign = 'center';
      c.fillText(n.tag, n.x, n.y + (n.y < rcy ? -20 : 28));
    });
    c.textAlign = 'left';

    // 底部导师板书要点
    c.font = '16px Georgia, serif';
    c.fillStyle = colAccent;
    c.fillText('• 表面张力收敛角 θ = 60°', 710, 344);
    c.fillText('• 虹彩折射率 n_aqua ≈ 1.333', 710, 376);
    c.fillText('• 音叉共振基频 f₀ = 432 Hz', 710, 408);
    c.fillStyle = glowMode ? '#e0f2fe' : 'rgba(253,230,138,0.82)';
    c.font = 'italic 15px Georgia, serif';
    c.fillText('— Prof. Anna Bell · St. Asra', 724, 452);
    c.restore();
  };

  drawRightPanel(ctx, 'rgba(226,242,255,0.88)', 'rgba(125,211,252,0.85)', false);
  drawRightPanel(gctx, '#93c5fd', '#38bdf8', true);

  // 顶部拱心拉丁题铭
  const drawTitle = (c, col) => {
    c.fillStyle = col;
    c.font = 'bold 22px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('✦  AQUA HARMONIA · SAINT ASRA HYDRO-MAGIC  ✦', cx, 56);
    c.textAlign = 'left';
  };
  drawTitle(ctx, 'rgba(254,243,199,0.86)');
  drawTitle(gctx, '#bae6fd');

  const baseTex = setSrgb(THREE, tracker.tex(new THREE.CanvasTexture(baseCanvas)));
  baseTex.anisotropy = 4;
  const glowTex = setSrgb(THREE, tracker.tex(new THREE.CanvasTexture(glowCanvas)));
  glowTex.anisotropy = 4;
  return { baseTex, glowTex };
}

/**
 * 512x256 诺艾儿靠窗草稿本双页（工整水魔力公式 + 可爱涂鸦批注）
 */
function createNoelleNotebookTexture(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // 羊皮纸淡米白底色 + 中缝阴影
  ctx.fillStyle = '#fbf6e9';
  ctx.fillRect(0, 0, w, h);
  const crease = ctx.createLinearGradient(w * 0.5 - 24, 0, w * 0.5 + 24, 0);
  crease.addColorStop(0, 'rgba(92,70,48,0)');
  crease.addColorStop(0.5, 'rgba(92,70,48,0.28)');
  crease.addColorStop(1, 'rgba(92,70,48,0)');
  ctx.fillStyle = crease;
  ctx.fillRect(w * 0.5 - 24, 0, 48, h);

  // 淡蓝横格线
  ctx.strokeStyle = 'rgba(147,197,253,0.45)';
  ctx.lineWidth = 1;
  for (let y = 32; y < h - 18; y += 20) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(w * 0.5 - 14, y);
    ctx.moveTo(w * 0.5 + 14, y);
    ctx.lineTo(w - 18, y);
    ctx.stroke();
  }

  // 左页：工整水系精算笔记
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Noelle · 水魔力收敛草稿', 24, 28);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#1d4ed8';
  ctx.fillText('1) 球态半径 r₀ = 0.82m', 24, 52);
  ctx.fillText('2) 涡环角动量 L = I·ω', 24, 72);
  ctx.fillText('3) 冰水相变临界 ΔT → 0', 24, 92);
  ctx.fillText('收敛点 P* = (0.618, 1.414)', 24, 112);

  // 左页底部小型收敛螺旋图
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 65; i++) {
    const a = i * 0.24;
    const rad = 52 * Math.exp(-i * 0.032);
    const px = 128 + Math.cos(a) * rad;
    const py = 186 + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // 右页：给希尔维亚的批注 + 可爱水滴涂鸦
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('※ 希尔维亚的冰纹参考', 274, 28);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#0369a1';
  ctx.fillText('水刃展开时折射角更锐利！', 274, 52);
  ctx.fillText('下课一起去图书馆复盘吧 ★', 274, 72);
  ctx.fillText('（别忘了带红茶曲奇～）', 274, 92);

  // 可爱笑脸水滴涂鸦
  const dx = 390;
  const dy = 178;
  ctx.fillStyle = '#bae6fd';
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(dx, dy - 42);
  ctx.bezierCurveTo(dx + 34, dy - 4, dx + 32, dy + 34, dx, dy + 36);
  ctx.bezierCurveTo(dx - 32, dy + 34, dx - 34, dy - 4, dx, dy - 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 笑脸眼睛与腮红
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(dx - 10, dy + 4, 3, 0, Math.PI * 2);
  ctx.arc(dx + 10, dy + 4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(dx, dy + 10, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  const tex = setSrgb(THREE, tracker.tex(new THREE.CanvasTexture(c)));
  tex.anisotropy = 4;
  return tex;
}

/**
 * 256x256 圣阿斯拉学院 · 水系院徽门额纹章
 */
function createAcademyCrestTexture(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, sz, sz);
  // 皇家钴蓝盾徽
  const g = ctx.createRadialGradient(128, 112, 12, 128, 128, 118);
  g.addColorStop(0, '#2563eb');
  g.addColorStop(0.75, '#1e3a8a');
  g.addColorStop(1, '#0f172a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(46, 36);
  ctx.lineTo(210, 36);
  ctx.lineTo(210, 146);
  ctx.quadraticCurveTo(210, 212, 128, 236);
  ctx.quadraticCurveTo(46, 212, 46, 146);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 9;
  ctx.stroke();

  // 银蓝三叉水纹与星辉
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 64);
  ctx.lineTo(128, 196);
  ctx.moveTo(88, 92);
  ctx.quadraticCurveTo(88, 134, 128, 136);
  ctx.quadraticCurveTo(168, 134, 168, 92);
  ctx.stroke();

  // 底部波浪纹
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 4;
  for (let row = 0; row < 2; row++) {
    ctx.beginPath();
    for (let x = 76; x <= 180; x += 6) {
      const y = 166 + row * 16 + Math.sin((x - 76) * 0.14) * 5;
      if (x === 76) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return setSrgb(THREE, tracker.tex(new THREE.CanvasTexture(c)));
}

/**
 * 1024x128 蓝金符文铜边贴图（底图 + 自发光水纹符文层）
 * 用于中央曲线大理石演示池外沿青金石黄铜铭带
 */
function createPoolRuneBandTextures(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const baseC = document.createElement('canvas');
  baseC.width = w;
  baseC.height = h;
  const ctx = baseC.getContext('2d');

  const glowC = document.createElement('canvas');
  glowC.width = w;
  glowC.height = h;
  const gctx = glowC.getContext('2d');
  gctx.fillStyle = '#000000';
  gctx.fillRect(0, 0, w, h);

  // 深海皇家蓝青金石底 + 上下鎏金铜边
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#c99c42');
  bg.addColorStop(0.14, '#102c5e');
  bg.addColorStop(0.5, '#16468c');
  bg.addColorStop(0.86, '#0d254e');
  bg.addColorStop(1, '#b88a32');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 鎏金上下双细边线与细密锯齿压花
  ctx.strokeStyle = '#f3d078';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 18); ctx.lineTo(w, 18);
  ctx.moveTo(0, h - 18); ctx.lineTo(w, h - 18);
  ctx.stroke();

  // 16 组古典水系魔导符文 + 菱星 + 波浪连纹
  const slots = 16;
  const step = w / slots;
  const drawBandRunes = (c, colMain, colAccent, isGlow) => {
    c.save();
    if (isGlow) {
      c.shadowColor = '#38bdf8';
      c.shadowBlur = 10;
    }
    // 中央连贯水韵正弦波带
    c.strokeStyle = colAccent;
    c.lineWidth = 2.4;
    c.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const y = h * 0.5 + Math.sin((x / w) * Math.PI * 16) * 20;
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();

    for (let i = 0; i < slots; i++) {
      const cx = (i + 0.5) * step;
      const cy = h * 0.5;
      // 外菱框
      c.strokeStyle = colMain;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(cx, cy - 28);
      c.lineTo(cx + 22, cy);
      c.lineTo(cx, cy + 28);
      c.lineTo(cx - 22, cy);
      c.closePath();
      c.stroke();

      // 内水滴核心与对称竖符
      c.fillStyle = colAccent;
      c.beginPath();
      c.arc(cx, cy, 5.5, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = colAccent;
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(cx - 11, cy - 11); c.lineTo(cx + 11, cy + 11);
      c.moveTo(cx + 11, cy - 11); c.lineTo(cx - 11, cy + 11);
      c.stroke();

      // 间隔鎏金圆钉
      c.fillStyle = isGlow ? '#7dd3fc' : '#f8dc8a';
      c.beginPath();
      c.arc(i * step, cy, 4.2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };

  drawBandRunes(ctx, '#f2cf78', '#7dd3fc', false);
  drawBandRunes(gctx, '#60a5fa', '#bae6fd', true);

  const baseTex = setSrgb(THREE, tracker.tex(new THREE.CanvasTexture(baseC)));
  baseTex.wrapS = THREE.RepeatWrapping;
  baseTex.wrapT = THREE.ClampToEdgeWrapping;
  baseTex.anisotropy = 4;

  const glowTex = setSrgb(THREE, tracker.tex(new THREE.CanvasTexture(glowC)));
  glowTex.wrapS = THREE.RepeatWrapping;
  glowTex.wrapT = THREE.ClampToEdgeWrapping;
  glowTex.anisotropy = 4;
  return { baseTex, glowTex };
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 安全克隆带 repeat 的纹理，严禁污染 worldTex 全局缓存
  function cloneTiledTex(srcTex, rx, ry) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if ('SRGBColorSpace' in THREE && srcTex.colorSpace) {
      t.colorSpace = srcTex.colorSpace;
    }
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // PBR 通道安全可选链提取器（支持 repeat 克隆且永不污染全局贴图缓存，零报错降级）
  function safePbrProps(kind, rx = 1, ry = 1, opts = {}) {
    const out = {};
    try {
      const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
      const rawBump = maps?.bumpMap ?? worldTex?.bumps?.[kind] ?? null;
      const rawRough = maps?.roughnessMap ?? worldTex?.roughness?.[kind] ?? null;
      const rawNormal = maps?.normalMap ?? worldTex?.normals?.[kind] ?? null;
      const prep = (tex) => {
        if (!tex) return null;
        if (rx === 1 && ry === 1) return tex;
        return cloneTiledTex(tex, rx, ry) || tex;
      };
      if (opts.useNormal && rawNormal) {
        out.normalMap = prep(rawNormal);
        const ns = opts.normalScale ?? 0.65;
        out.normalScale = new THREE.Vector2(ns, ns);
      } else if (rawBump) {
        out.bumpMap = prep(rawBump);
        out.bumpScale = opts.bumpScale ?? 0.028;
      }
      if (opts.useRoughness !== false && rawRough) {
        out.roughnessMap = prep(rawRough);
      }
    } catch (_) {}
    return out;
  }

  const updateList = [];
  const floorMarkers = [];

  /* ==========================================================================
   * PASS 1 · 精制：雪瓷哥特挑高阶梯讲堂主体建筑、全墙地 PBR 与三向门廊
   * ========================================================================== */

  // 公共高质量 PBR 建筑材质（全墙地挂载 normal/bump + roughness 安全可选链）
  const oakFloorTex = cloneTiledTex(worldTex?.woodPlanks?.('pale')?.map, 13, 6);
  const floorMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: oakFloorTex,
    ...safePbrProps('walnut', 13, 6, { useNormal: true, normalScale: 0.45 }),
    color: 0xf4ead8,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.36,
  }));

  const porcelainTex = cloneTiledTex(worldTex?.stoneWall?.('porcelain'), 10, 3.6);
  const porcelainWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: porcelainTex,
    ...safePbrProps('ashlar', 10, 3.6, { bumpScale: 0.032 }),
    color: 0xeaf1fa,
    roughness: 0.58,
    metalness: 0.06,
  }));

  const sidePorcelainTex = cloneTiledTex(worldTex?.stoneWall?.('porcelain'), 5, 3.4);
  const sideWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sidePorcelainTex,
    ...safePbrProps('ashlar', 5, 3.4, { bumpScale: 0.032 }),
    color: 0xe2ecf8,
    roughness: 0.62,
    metalness: 0.06,
  }));

  const marbleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...safePbrProps('marble', 2, 2, { bumpScale: 0.022 }),
    color: 0xf1f6fc,
    roughness: 0.26,
    metalness: 0.06,
    clearcoat: 0.48,
    clearcoatRoughness: 0.24,
  }));

  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('ashlar', 2.5, 2.5, { bumpScale: 0.03 }),
    color: 0xcbd8ea,
    roughness: 0.52,
    metalness: 0.1,
  }));

  // 阶梯石砌课桌与石砌地台专用雪瓷块石 PBR 材质
  const deskStoneTex = cloneTiledTex(worldTex?.stoneWall?.('porcelain'), 3.2, 1.4);
  const deskMasonryMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: deskStoneTex,
    ...safePbrProps('ashlar', 3.2, 1.4, { bumpScale: 0.036 }),
    color: 0xdce7f5,
    roughness: 0.62,
    metalness: 0.07,
  }));

  const warmOakTex = cloneTiledTex(worldTex?.woodPlanks?.('warm')?.map, 4, 2);
  const oakWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmOakTex,
    ...safePbrProps('walnut', 4, 2, { bumpScale: 0.024 }),
    color: 0xb7885a,
    roughness: 0.56,
    metalness: 0.05,
  }));

  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('walnut', 2, 2, { bumpScale: 0.028 }),
    color: 0x5c3c24,
    roughness: 0.58,
    metalness: 0.06,
  }));

  const carvedWalnutMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: warmOakTex,
    ...safePbrProps('walnut', 3, 1.5, { bumpScale: 0.026 }),
    color: 0x7b5132,
    roughness: 0.42,
    metalness: 0.06,
    clearcoat: 0.32,
    clearcoatRoughness: 0.34,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('iron', 2, 2, { bumpScale: 0.012 }),
    color: 0xddb65e,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const frostSilverMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...safePbrProps('iron', 2, 2, { bumpScale: 0.01 }),
    color: 0xdbeafe,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.22,
    roughness: 0.2,
    metalness: 0.72,
    clearcoat: 0.65,
  }));

  const lapisMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...safePbrProps('marble', 2, 2, { bumpScale: 0.016 }),
    color: 0x173768,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.18,
    roughness: 0.24,
    metalness: 0.2,
    clearcoat: 0.75,
  }));

  const cushionBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('tapestry', 2, 1, { bumpScale: 0.02 }),
    color: 0x1e4785,
    roughness: 0.82,
    metalness: 0.04,
  }));

  // --- 1.1 地板与雪瓷镶边（横向 x ∈ [-27, 27]，纵深 z ∈ [-11.5, 9.0] 无穿帮） ---
  const mainFloor = tracker.mesh(new THREE.PlaneGeometry(54, 20.5), floorMat);
  mainFloor.rotation.x = -Math.PI * 0.5;
  mainFloor.position.set(0, 0, -1.25);
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  // 雪瓷镶边条与讲台蓝金魔力导引地纹
  [-2.5, 2.95].forEach((bz) => {
    const strip = tracker.mesh(new THREE.BoxGeometry(36, 0.03, 0.34), marbleMat);
    strip.position.set(0, 0.015, bz);
    strip.receiveShadow = true;
    group.add(strip);
    const brassLine = tracker.mesh(new THREE.BoxGeometry(36, 0.036, 0.05), brassMat);
    brassLine.position.set(0, 0.018, bz);
    group.add(brassLine);
  });

  // 地板中央八角雪瓷纹章镶嵌（托起悬浮水球共振演示池，位于 z = -3.65 不侵入行走区）
  const daisBase = tracker.mesh(new THREE.CylinderGeometry(1.76, 1.92, 0.1, 8), marbleMat);
  daisBase.position.set(0, 0.05, -3.65);
  daisBase.rotation.y = Math.PI / 8;
  daisBase.receiveShadow = true;
  group.add(daisBase);

  const daisBrassRing = tracker.mesh(new THREE.TorusGeometry(1.86, 0.035, 8, 32), brassMat);
  daisBrassRing.rotation.x = Math.PI * 0.5;
  daisBrassRing.position.set(0, 0.105, -3.65);
  group.add(daisBrassRing);

  // 连接黑板控制台 (-3.2, -2.98) → 演示池 (0, -3.65) → 黑板墙脚的黄铜魔力导管
  const conduitMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.5,
  }));
  const conduit1 = tracker.mesh(new THREE.BoxGeometry(3.25, 0.035, 0.09), conduitMat);
  conduit1.position.set(-1.6, 0.02, -3.32);
  conduit1.rotation.y = 0.2;
  const conduit2 = tracker.mesh(new THREE.BoxGeometry(0.1, 0.035, 6.4), conduitMat);
  conduit2.position.set(0, 0.02, -6.85);
  group.add(conduit1, conduit2);

  // --- 1.2 后墙、左右翼墙与挑高雪瓷哥特交叉肋拱顶（y = 0..11.8m） ---
  const backWall = tracker.mesh(new THREE.BoxGeometry(55, 12.2, 0.6), porcelainWallMat);
  backWall.position.set(0, 6.1, -10.9);
  backWall.receiveShadow = true;
  group.add(backWall);

  // 后墙下沿橡木护墙板 + 雪瓷腰线 + 顶檐线脚
  const backWainscot = tracker.mesh(new THREE.BoxGeometry(54, 1.55, 0.18), oakWoodMat);
  backWainscot.position.set(0, 0.78, -10.56);
  const backDado = tracker.mesh(new THREE.BoxGeometry(54, 0.14, 0.28), marbleMat);
  backDado.position.set(0, 1.58, -10.52);
  const backCornice = tracker.mesh(new THREE.BoxGeometry(54, 0.36, 0.55), stoneTrimMat);
  backCornice.position.set(0, 8.65, -10.42);
  group.add(backWainscot, backDado, backCornice);

  // 外侧封边墙（x = ±26.8），彻底杜绝任意镜头边角漏黑
  [-26.8, 26.8].forEach((sx) => {
    const sWall = tracker.mesh(new THREE.BoxGeometry(0.6, 12.2, 20.5), sideWallMat);
    sWall.position.set(sx, 6.1, -1.2);
    group.add(sWall);
  });

  // 哥特挑高弧形穹顶壳体（高悬于 y = 7.6..11.75m，保留尺寸坐标兼容 far.js 透光穹顶升级）
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(11.4, 11.4, 55, 24, 1, true, Math.PI * 0.22, Math.PI * 0.56));
  const vaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbrProps('plaster', 8, 3, { bumpScale: 0.02 }),
    color: 0xdbe7f5,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.BackSide,
  }));
  const vaultShell = new THREE.Mesh(vaultGeo, vaultMat);
  vaultShell.rotation.z = Math.PI * 0.5;
  vaultShell.position.set(0, 0.35, -1.5);
  group.add(vaultShell);

  // 顶部平封背板以防任何高仰角穿帮
  const topCap = tracker.mesh(new THREE.PlaneGeometry(56, 22), vaultMat);
  topCap.rotation.x = Math.PI * 0.5;
  topCap.position.set(0, 11.78, -1.2);
  group.add(topCap);

  // 高空雪瓷哥特交叉肋拱 + 鎏金拱心石花结（仅覆盖上半穹顶，绝不遮挡近景镜头）
  const ribPositionsX = [-17.2, -11.4, -5.6, 0, 5.6, 11.4, 17.2];
  const ribArcGeo = tracker.geo(new THREE.TorusGeometry(11.15, 0.22, 10, 28, Math.PI * 0.56));
  ribPositionsX.forEach((rx) => {
    const ribHolder = new THREE.Group();
    ribHolder.position.set(rx, 0.35, -1.5);
    ribHolder.rotation.y = Math.PI * 0.5;
    const rib = new THREE.Mesh(ribArcGeo, stoneTrimMat);
    rib.rotation.z = Math.PI * 0.22;
    ribHolder.add(rib);
    group.add(ribHolder);

    const boss = tracker.mesh(new THREE.OctahedronGeometry(0.32, 0), brassMat);
    boss.position.set(rx, 11.45, -1.5);
    group.add(boss);
  });
  // 纵向主脊梁
  const ridgeBeam = tracker.mesh(new THREE.BoxGeometry(54, 0.34, 0.38), stoneTrimMat);
  ridgeBeam.position.set(0, 11.52, -1.5);
  group.add(ridgeBeam);

  // 精雕雪瓷哥特拱廊簇柱群（主柱 + 四束附壁细柱 + 车旋柱础 + 棕榈叶柱头 + 金环束腰）
  const pilasterSpecs = [
    [-16.4, -10.2],
    [-5.4, -10.2],
    [5.4, -10.2],
    [16.4, -10.2],
    [-17.2, -4.4],
    [17.2, -4.4],
    [-17.2, 2.8],
    [17.2, 2.8],
  ];
  const colGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.38, 8.2, 14));
  const colonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.115, 0.13, 8.1, 10));
  const plinthProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.68, 0.26),
    new THREE.Vector2(0.56, 0.42),
    new THREE.Vector2(0.48, 0.62),
    new THREE.Vector2(0.39, 0.74),
  ];
  const plinthLatheGeo = tracker.geo(new THREE.LatheGeometry(plinthProfile, 8));
  const capProfile = [
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.46, 0.16),
    new THREE.Vector2(0.62, 0.42),
    new THREE.Vector2(0.66, 0.56),
    new THREE.Vector2(0.58, 0.62),
  ];
  const capLatheGeo = tracker.geo(new THREE.LatheGeometry(capProfile, 8));
  const shaftBandGeo = tracker.geo(new THREE.TorusGeometry(0.44, 0.042, 8, 20));
  const abacusGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.16, 1.18));

  pilasterSpecs.forEach(([px, pz]) => {
    const pGroup = new THREE.Group();
    const shaft = new THREE.Mesh(colGeo, marbleMat);
    shaft.position.y = 4.65;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    const base = new THREE.Mesh(plinthLatheGeo, stoneTrimMat);
    base.rotation.y = Math.PI / 8;

    const cap = new THREE.Mesh(capLatheGeo, marbleMat);
    cap.position.y = 8.28;
    cap.rotation.y = Math.PI / 8;

    const abacus = new THREE.Mesh(abacusGeo, stoneTrimMat);
    abacus.position.y = 8.95;

    // 4 束附壁细柱（簇柱经典哥特轮廓）
    const subOffsets = [
      [0.34, 0.16],
      [-0.34, 0.16],
      [0, 0.38],
      [0, -0.34],
    ];
    subOffsets.forEach(([ox, oz]) => {
      const sub = new THREE.Mesh(colonnetteGeo, stoneTrimMat);
      sub.position.set(ox, 4.6, oz);
      pGroup.add(sub);
    });

    // 腰线与柱头双鎏金束柱环 + 青金石腰饰
    [1.62, 5.15, 8.26].forEach((ry, ri) => {
      const ring = new THREE.Mesh(shaftBandGeo, ri === 1 ? lapisMat : brassMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = ry;
      pGroup.add(ring);
    });

    pGroup.add(shaft, base, cap, abacus);
    pGroup.position.set(px, 0, pz);
    group.add(pGroup);
  });

  // 后墙实墙段哥特拱廊壁柱与盲拱连券（精准坐落于 6 扇彩窗之间的实墙柱位，绝不遮挡窗洞）
  const backArcadePierXs = [-18.4, -15.6, -10.8, 10.8, 15.6, 18.4];
  const arcadeShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.19, 6.85, 10));
  const arcadeBaseGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.36, 0.44));
  const arcadeCapGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.16, 0.32, 8));
  backArcadePierXs.forEach((ax) => {
    const ag = new THREE.Group();
    ag.position.set(ax, 1.58, -10.36);
    const s1 = new THREE.Mesh(arcadeShaftGeo, marbleMat);
    s1.position.y = 3.45;
    const b1 = new THREE.Mesh(arcadeBaseGeo, stoneTrimMat);
    b1.position.y = 0.18;
    const c1 = new THREE.Mesh(arcadeCapGeo, marbleMat);
    c1.position.y = 6.95;
    const g1 = tracker.mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 16), brassMat);
    g1.rotation.x = Math.PI * 0.5;
    g1.position.y = 6.75;
    ag.add(s1, b1, c1, g1);
    group.add(ag);
  });

  // 后墙下沿立体凹框雕花橡木护墙板与青金石嵌条（避开导水渠，提升后墙建筑层次）
  const wainscotFrameGeo = tracker.geo(new THREE.BoxGeometry(2.1, 1.02, 0.09));
  const wainscotInsetGeo = tracker.geo(new THREE.BoxGeometry(1.78, 0.72, 0.06));
  for (let wx = -22.5; wx <= 22.5; wx += 2.5) {
    const wf = new THREE.Mesh(wainscotFrameGeo, darkOakMat);
    wf.position.set(wx, 0.82, -10.46);
    const wi = new THREE.Mesh(wainscotInsetGeo, carvedWalnutMat);
    wi.position.set(wx, 0.82, -10.43);
    group.add(wf, wi);
  }

  // 后墙中央高耸哥特尖拱礼赞框（立体倒角尖拱 + 拱顶蓝晶玫瑰圆窗）
  const centerArchL = tracker.mesh(new THREE.TorusGeometry(5.6, 0.28, 10, 28, Math.PI * 0.52), marbleMat);
  centerArchL.position.set(-0.35, 3.65, -10.42);
  const centerArchR = tracker.mesh(new THREE.TorusGeometry(5.6, 0.28, 10, 28, Math.PI * 0.52), marbleMat);
  centerArchR.position.set(0.35, 3.65, -10.42);
  centerArchR.rotation.y = Math.PI;
  const centerArchGoldL = tracker.mesh(new THREE.TorusGeometry(5.32, 0.06, 8, 28, Math.PI * 0.51), brassMat);
  centerArchGoldL.position.set(-0.35, 3.65, -10.22);
  const centerArchGoldR = tracker.mesh(new THREE.TorusGeometry(5.32, 0.06, 8, 28, Math.PI * 0.51), brassMat);
  centerArchGoldR.position.set(0.35, 3.65, -10.22);
  centerArchGoldR.rotation.y = Math.PI;
  const centerFinial = tracker.mesh(new THREE.OctahedronGeometry(0.34, 0), brassMat);
  centerFinial.position.set(0, 9.18, -10.35);
  group.add(centerArchL, centerArchR, centerArchGoldL, centerArchGoldR, centerFinial);

  const roseCrest = H.createRoseWindow(tracker, { radius: 1.02, theme: 'cobalt' });
  roseCrest.group.position.set(0, 7.92, -10.38);
  group.add(roseCrest.group);

  // --- 1.3 三向精准建筑门廊（对应 academy_cloister / library / ice_class） ---
  const crestTex = createAcademyCrestTexture(THREE, tracker);
  const crestMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestTex,
    transparent: true,
    roughness: 0.35,
    metalness: 0.25,
  }));

  // 辅助：构建壁灯（支持按墙面法向正确旋转）
  const wallSconces = [];
  function buildWallSconce(x, y, z, colorHex = 0xffd78a, withLight = false, rotY = 0) {
    const sg = new THREE.Group();
    const arm = tracker.mesh(new THREE.BoxGeometry(0.14, 0.42, 0.26), brassMat);
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 2.0,
      roughness: 0.14,
    }));
    const globe = tracker.mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.34, 8), bulbMat);
    globe.position.set(0, 0.22, 0.14);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: colorHex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.22, 0.14);
    halo.scale.set(1.5, 1.5, 1);
    sg.add(arm, globe, halo);
    let pt = null;
    if (withLight) {
      pt = new THREE.PointLight(colorHex, 1.6, 10, 1.7);
      pt.position.set(0, 0.25, 0.45);
      sg.add(pt);
    }
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;
    group.add(sg);
    wallSconces.push({ bulbMat, haloMat, pt, phase: x * 0.7 + z });
    return sg;
  }

  // 黑板两侧后柱暖金壁灯
  buildWallSconce(-5.4, 4.55, -9.76, 0xffd78a, false, 0);
  buildWallSconce(5.4, 4.55, -9.76, 0xffd78a, false, 0);

  // (1) 左侧：雪瓷哥特双开橡木教室大门 → academy_cloister (x = -14.6, z = 0.6)
  {
    const leftDoorGroup = new THREE.Group();
    leftDoorGroup.position.set(-16.9, 0, 0.6);
    leftDoorGroup.rotation.y = Math.PI * 0.5;

    // 侧门雪瓷门墙与尖拱门框
    const surround = tracker.mesh(new THREE.BoxGeometry(4.4, 6.2, 0.55), marbleMat);
    surround.position.set(0, 3.1, -0.22);
    const doorArch = tracker.mesh(new THREE.TorusGeometry(1.52, 0.2, 10, 24, Math.PI), stoneTrimMat);
    doorArch.position.set(0, 3.55, 0.14);
    leftDoorGroup.add(surround, doorArch);

    // 双开温润橡木门扇（带深木凹凸框与黄铜门环）
    [-0.68, 0.68].forEach((dx) => {
      const leaf = tracker.mesh(new THREE.BoxGeometry(1.3, 3.6, 0.16), oakWoodMat);
      leaf.position.set(dx, 1.8, 0.08);
      const panelT = tracker.mesh(new THREE.BoxGeometry(0.92, 1.25, 0.06), darkOakMat);
      panelT.position.set(dx, 2.55, 0.16);
      const panelB = tracker.mesh(new THREE.BoxGeometry(0.92, 1.15, 0.06), darkOakMat);
      panelB.position.set(dx, 1.0, 0.16);
      const ring = tracker.mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 14), brassMat);
      ring.position.set(dx > 0 ? 0.14 : -0.14, 1.65, 0.21);
      leftDoorGroup.add(leaf, panelT, panelB, ring);
    });

    // 上方蓝金半圆透光气窗 + 学院蓝金门额徽记
    const transomMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.stainedGlass('cobalt'),
      emissiveMap: worldTex.stainedGlass('cobalt'),
      emissive: 0x93c5fd,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    }));
    const transom = tracker.mesh(new THREE.CircleGeometry(1.35, 22, 0, Math.PI), transomMat);
    transom.position.set(0, 3.6, 0.1);
    const crestPlate = tracker.mesh(new THREE.PlaneGeometry(1.05, 1.05), crestMat);
    crestPlate.position.set(0, 5.25, 0.12);
    leftDoorGroup.add(transom, crestPlate);
    group.add(leftDoorGroup);

    buildWallSconce(-16.55, 3.15, -1.15, 0xffd27d, true, Math.PI * 0.5);
    buildWallSconce(-16.55, 3.15, 2.35, 0xffd27d, false, Math.PI * 0.5);
  }

  // (2) 讲台右侧后方：星穹图书馆通廊拱门 → library (x = 7.4, z = -2.0)
  const libraryPortalVeilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0.55 },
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
        float edge = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
        float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
        float shimmer = 0.55 + 0.45 * sin(vUv.y * 18.0 - uTime * 2.1 + sin(vUv.x * 9.0 + uTime));
        float stars = pow(max(0.0, sin(vUv.x * 42.0 + uTime * 0.7) * cos(vUv.y * 54.0 - uTime * 1.1)), 12.0);
        vec3 col = mix(vec3(0.18, 0.42, 0.92), vec3(0.95, 0.85, 0.55), stars * 0.85 + vUv.y * 0.25);
        float alpha = edge * vFade * (0.22 * shimmer + stars * 0.55) * uBoost;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  let libraryAstrolabe = null;
  {
    const libArchGroup = new THREE.Group();
    libArchGroup.position.set(7.4, 0, -3.25);

    // 精致双列哥特拱门柱 + 拱顶（开放式通廊设计，不遮挡后方景深）
    [-1.42, 1.42].forEach((px) => {
      const pier = tracker.mesh(new THREE.BoxGeometry(0.42, 3.85, 0.68), marbleMat);
      pier.position.set(px, 1.92, 0);
      const col = tracker.mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 10), lapisMat);
      col.position.set(px * 0.84, 1.85, 0.26);
      const cap = tracker.mesh(new THREE.BoxGeometry(0.54, 0.22, 0.76), brassMat);
      cap.position.set(px, 3.85, 0);
      libArchGroup.add(pier, col, cap);
    });

    const archOuter = tracker.mesh(new THREE.TorusGeometry(1.42, 0.18, 10, 28, Math.PI), marbleMat);
    archOuter.position.set(0, 3.85, 0);
    const archGold = tracker.mesh(new THREE.TorusGeometry(1.24, 0.055, 8, 28, Math.PI), brassMat);
    archGold.position.set(0, 3.85, 0.16);
    const keystone = tracker.mesh(new THREE.OctahedronGeometry(0.24, 0), lapisMat);
    keystone.position.set(0, 5.26, 0.15);
    libArchGroup.add(archOuter, archGold, keystone);

    // 阶梯门槛与星穹薄光帘
    const step1 = tracker.mesh(new THREE.BoxGeometry(2.6, 0.12, 0.8), marbleMat);
    step1.position.set(0, 0.06, 0.22);
    const veil = tracker.mesh(new THREE.PlaneGeometry(2.35, 3.9), libraryPortalVeilMat);
    veil.position.set(0, 2.05, 0);
    libArchGroup.add(step1, veil);

    // 拱顶悬挂迷你黄铜天球星仪吊饰
    libraryAstrolabe = new THREE.Group();
    libraryAstrolabe.position.set(0, 4.35, 0.06);
    const r1 = tracker.mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 20), brassMat);
    const r2 = tracker.mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 20), brassMat);
    r2.rotation.x = Math.PI * 0.42;
    const starCore = tracker.mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde68a }))
    );
    libraryAstrolabe.add(r1, r2, starCore);
    libArchGroup.add(libraryAstrolabe);

    // 两侧立式藏书装饰小书柜，呼应星穹图书馆（精准衔接右侧导水渠护墙）
    [-1.78, 1.78].forEach((bx) => {
      const miniShelf = H.createBookshelf(tracker, { width: 0.78, height: 3.1, depth: 0.46 });
      miniShelf.position.set(bx, 0, -0.12);
      libArchGroup.add(miniShelf);
    });

    group.add(libArchGroup);
  }

  // (3) 右侧：寒霜镶银连门 → ice_class (x = 14.6, z = 0.6)
  const frostCrystalsRight = [];
  {
    const rightDoorGroup = new THREE.Group();
    rightDoorGroup.position.set(16.9, 0, 0.6);
    rightDoorGroup.rotation.y = -Math.PI * 0.5;

    const surround = tracker.mesh(new THREE.BoxGeometry(4.4, 6.2, 0.55), marbleMat);
    surround.position.set(0, 3.1, -0.22);
    const archRim = tracker.mesh(new THREE.TorusGeometry(1.52, 0.2, 10, 24, Math.PI), frostSilverMat);
    archRim.position.set(0, 3.55, 0.14);
    rightDoorGroup.add(surround, archRim);

    // 寒霜镶银双扇门（冰青浅雪瓷底 + 银色霜花几何棱线）
    const frostDoorMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd9eeff,
      emissive: 0x0284c7,
      emissiveIntensity: 0.14,
      roughness: 0.22,
      metalness: 0.28,
      clearcoat: 0.72,
    }));
    [-0.68, 0.68].forEach((dx) => {
      const leaf = tracker.mesh(new THREE.BoxGeometry(1.3, 3.6, 0.16), frostDoorMat);
      leaf.position.set(dx, 1.8, 0.08);
      // 银丝霜菱镶框
      const silverFrame = tracker.mesh(new THREE.BoxGeometry(0.96, 2.75, 0.05), frostSilverMat);
      silverFrame.position.set(dx, 1.85, 0.16);
      const innerFrost = tracker.mesh(new THREE.BoxGeometry(0.8, 2.58, 0.06), frostDoorMat);
      innerFrost.position.set(dx, 1.85, 0.175);
      // 门把冰晶
      const handle = tracker.mesh(new THREE.OctahedronGeometry(0.085, 0), frostSilverMat);
      handle.position.set(dx > 0 ? 0.14 : -0.14, 1.65, 0.24);
      rightDoorGroup.add(leaf, silverFrame, innerFrost, handle);
    });

    // 门缝底部透出的冷白霜雾微光条
    const frostLeakMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const frostLeak = tracker.mesh(new THREE.PlaneGeometry(2.7, 0.42), frostLeakMat);
    frostLeak.rotation.x = -Math.PI * 0.5;
    frostLeak.position.set(0, 0.035, 0.42);

    const frostTransomMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.stainedGlass('frost'),
      emissiveMap: worldTex.stainedGlass('frost'),
      emissive: 0xbae6fd,
      emissiveIntensity: 1.35,
      roughness: 0.16,
    }));
    const frostTransom = tracker.mesh(new THREE.CircleGeometry(1.34, 22, 0, Math.PI), frostTransomMat);
    frostTransom.position.set(0, 3.6, 0.1);
    rightDoorGroup.add(frostLeak, frostTransom);
    group.add(rightDoorGroup);

    // 门侧双寒晶簇与冷光壁灯
    [-1.15, 2.35].forEach((cz) => {
      const cc = H.createCrystalCluster(tracker, { scale: 0.55, color: 0xbae6fd, emissive: 0x0284c7 });
      cc.group.position.set(16.35, 0.05, cz);
      group.add(cc.group);
      frostCrystalsRight.push(cc);
    });
    buildWallSconce(16.55, 3.15, -1.15, 0x93c5fd, true, -Math.PI * 0.5);
    buildWallSconce(16.55, 3.15, 2.35, 0x93c5fd, false, -Math.PI * 0.5);
  }

  // --- 1.4 权威传送门绑定（100% 对齐 meta.connections） ---
  const positionOverrides = {
    academy_cloister: { x: -14.6, z: 0.6, spawnX: -12.6, spawnZ: 0.8, radius: 2.15, color: 0x60a5fa },
    library: { x: 7.4, z: -2.0, spawnX: 7.4, spawnZ: -0.4, radius: 2.05, color: 0xfbbf24 },
    ice_class: { x: 14.6, z: 0.6, spawnX: 12.6, spawnZ: 0.8, radius: 2.15, color: 0xbae6fd },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  markers.forEach((m) => floorMarkers.push(m));
  spawns.default = [0, 1.0];

  /* ==========================================================================
   * PASS 1.5 & 2 · 明亮蓝白彩窗、三盏晶蓝暖烛吊灯、黑板与阶梯木桌阵列
   * ========================================================================== */

  // 4 扇高耸蓝白彩窗（带丁达尔水波光束）+ 2 扇远翼辅助彩窗 + 深凹花窗石套
  const gothicWindows = [];
  const winSpecs = [
    { x: -13.2, theme: 'frost', shaft: true, ax: 0.54, az: 0.16 },
    { x: -8.4, theme: 'cobalt', shaft: true, ax: 0.52, az: 0.1 },
    { x: 8.4, theme: 'cobalt', shaft: true, ax: 0.52, az: -0.1 },
    { x: 13.2, theme: 'frost', shaft: true, ax: 0.54, az: -0.16 },
    { x: -21.2, theme: 'frost', shaft: false, ax: 0.5, az: 0 },
    { x: 21.2, theme: 'cobalt', shaft: false, ax: 0.5, az: 0 },
  ];

  // 深凹花窗石套共享几何（ExtrudeGeometry 退台式尖拱石套 + 斜切窗侧深壁 + 窗下石托架）
  const winOuterShape = new THREE.Shape();
  winOuterShape.moveTo(-1.74, 0);
  winOuterShape.lineTo(-1.74, 4.48);
  winOuterShape.quadraticCurveTo(-1.74, 5.75, 0, 6.66);
  winOuterShape.quadraticCurveTo(1.74, 5.75, 1.74, 4.48);
  winOuterShape.lineTo(1.74, 0);
  winOuterShape.lineTo(1.38, 0);
  winOuterShape.lineTo(1.38, 4.42);
  winOuterShape.quadraticCurveTo(1.38, 5.45, 0, 6.26);
  winOuterShape.quadraticCurveTo(-1.38, 5.45, -1.38, 4.42);
  winOuterShape.lineTo(-1.38, 0);
  winOuterShape.closePath();

  const winEmbrasureGeo = tracker.geo(new THREE.ExtrudeGeometry(winOuterShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  const winSplayWallGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.55, 0.56));
  const winHoodStoneGeo = tracker.geo(new THREE.BoxGeometry(3.68, 0.22, 0.54));
  const winCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.44, 0.34));
  const winKeyGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));

  winSpecs.forEach((ws) => {
    const win = H.createGothicWindow(tracker, {
      width: 2.75,
      height: 6.3,
      theme: ws.theme,
      shaft: ws.shaft,
      shaftAngleX: ws.ax,
      shaftAngleZ: ws.az,
      frameColor: 0xdbe7f6,
    });
    win.group.position.set(ws.x, 5.25, -10.52);
    group.add(win.group);
    gothicWindows.push(win);

    // 围绕彩窗的深凹退台石套（严密环绕窗洞外缘，绝不遮挡彩窗透光玻璃！）
    const emb = new THREE.Group();
    emb.position.set(ws.x, 2.02, -10.62);

    const archSurround = new THREE.Mesh(winEmbrasureGeo, stoneTrimMat);
    archSurround.castShadow = true;
    archSurround.receiveShadow = true;
    emb.add(archSurround);

    // 左右斜切石窗侧壁（增加城堡厚墙深凹质感）
    [-1.46, 1.46].forEach((sx) => {
      const splay = new THREE.Mesh(winSplayWallGeo, marbleMat);
      splay.position.set(sx, 2.28, 0.14);
      splay.rotation.y = sx < 0 ? 0.18 : -0.18;
      emb.add(splay);
    });

    // 深雕石窗台 + 双雕花石托架 + 拱心蓝金徽石
    const sill = new THREE.Mesh(winHoodStoneGeo, marbleMat);
    sill.position.set(0, -0.06, 0.22);
    const corbL = new THREE.Mesh(winCorbelGeo, stoneTrimMat);
    corbL.position.set(-1.32, -0.34, 0.24);
    const corbR = new THREE.Mesh(winCorbelGeo, stoneTrimMat);
    corbR.position.set(1.32, -0.34, 0.24);
    const keyGem = new THREE.Mesh(winKeyGemGeo, ws.theme === 'cobalt' ? brassMat : lapisMat);
    keyGem.position.set(0, 6.46, 0.48);

    emb.add(sill, corbL, corbR, keyGem);
    group.add(emb);
  });

  // 3 盏高悬吊灯（暖烛 + 冰蓝水晶吊坠交融）
  const chandeliers = [];
  const chandelierCrystals = [];
  [-9.6, 0.0, 9.6].forEach((cx, idx) => {
    const ch = H.createChandelier(tracker, {
      radius: idx === 1 ? 1.75 : 1.45,
      candles: idx === 1 ? 10 : 8,
      withLight: true,
    });
    ch.group.position.set(cx, 7.65, -2.1);

    // 吊灯环底追加冰蓝棱晶吊坠，呼应水系魔导教室气质
    const dropMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.72,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));
    const cnt = idx === 1 ? 10 : 8;
    const rad = idx === 1 ? 1.75 : 1.45;
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2;
      const drop = tracker.mesh(new THREE.OctahedronGeometry(0.11, 0), dropMat);
      drop.scale.set(0.75, 1.85, 0.75);
      drop.position.set(Math.cos(a) * rad, -0.26, Math.sin(a) * rad);
      ch.group.add(drop);
    }
    const centerOrb = tracker.mesh(new THREE.OctahedronGeometry(0.22, 0), dropMat);
    centerOrb.position.set(0, -0.42, 0);
    ch.group.add(centerOrb);
    chandelierCrystals.push(dropMat);

    group.add(ch.group);
    chandeliers.push(ch);
  });

  // --- 2.1 蓝晶水纹魔导黑板（后墙中央 x: 0, z: -10.22，y: 2.7..6.5） ---
  const { baseTex: bbBaseTex, glowTex: bbGlowTex } = createWaterBlackboardTextures(THREE, tracker);
  const blackboardGroup = new THREE.Group();
  blackboardGroup.position.set(0, 4.65, -10.24);

  const bbFrame = tracker.mesh(new THREE.BoxGeometry(8.9, 4.15, 0.24), darkOakMat);
  const bbGoldTrim = tracker.mesh(new THREE.BoxGeometry(8.62, 3.88, 0.27), brassMat);
  const bbBaseMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bbBaseTex,
    roughness: 0.45,
    metalness: 0.12,
  }));
  const bbFace = tracker.mesh(new THREE.PlaneGeometry(8.35, 3.65), bbBaseMat);
  bbFace.position.z = 0.145;

  // 独立发光符文叠加层（自定义水幕扫光 ShaderMaterial，配合创意亮点②点亮）
  const bbRuneMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: bbGlowTex },
      uTime: { value: 0 },
      uIntensity: { value: 0.26 },
      uScanWave: { value: 0 },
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
      uniform float uTime;
      uniform float uIntensity;
      uniform float uScanWave;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float ripple = 0.85 + 0.15 * sin(vUv.x * 16.0 - uTime * 2.8 + vUv.y * 8.0);
        float curtain = exp(-pow((vUv.y - fract(uTime * 0.28)) * 9.0, 2.0)) * uScanWave * 0.55;
        vec3 col = tex.rgb * (uIntensity * ripple) + vec3(0.32, 0.82, 1.0) * curtain * (0.28 + tex.b * 1.4);
        float alpha = clamp(max(tex.b, tex.g) * uIntensity + curtain * 0.35, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const bbRunePlane = tracker.mesh(new THREE.PlaneGeometry(8.35, 3.65), bbRuneMat);
  bbRunePlane.position.z = 0.165;

  // 黑板下方黄铜粉笔与蓝晶槽 + 顶部学院徽章
  const chalkTray = tracker.mesh(new THREE.BoxGeometry(8.55, 0.14, 0.42), brassMat);
  chalkTray.position.set(0, -2.02, 0.2);
  const bbCrest = tracker.mesh(new THREE.PlaneGeometry(1.15, 1.15), crestMat);
  bbCrest.position.set(0, 2.72, 0.1);
  blackboardGroup.add(bbFrame, bbGoldTrim, bbFace, bbRunePlane, chalkTray, bbCrest);
  group.add(blackboardGroup);

  const blackboardLight = new THREE.PointLight(0x38bdf8, 1.1, 18, 1.45);
  blackboardLight.position.set(0, 4.6, -8.3);
  group.add(blackboardLight);

  // --- 2.2 阶梯石砌课桌阵列（z ∈ [-9.2, -5.0]，3 层石砌阶梯 + 立体雕花木台面 + 墨水架） ---
  const resonantFlaskMats = [];
  const sharedPageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf5e6, roughness: 0.78 }));
  const sharedGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.52,
  }));
  const bookCoverColors = [0x1d4ed8, 0x7f1d1d, 0x166534, 0x4c1d95, 0x0f766e];
  const bookCoverMats = bookCoverColors.map((c) => tracker.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 })));
  const quillMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }));
  const inkBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1e40af,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.25,
    roughness: 0.15,
    clearcoat: 0.9,
  }));
  const silverInkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    clearcoat: 0.95,
  }));

  // 共享石砌课桌腿、雕花卷涡支架、立体墨水架与小道具几何体
  const stonePierBaseGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 0.62));
  const stonePierShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.58, 0.52));
  const stonePierCapGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.08, 0.58));
  const benchStoneLegGeo = tracker.geo(new THREE.BoxGeometry(0.15, 0.42, 0.38));
  const scrollBracketGeo = tracker.geo(new THREE.TorusGeometry(0.09, 0.028, 6, 12, Math.PI));
  const cornerClaspGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.095, 0.12));

  // 专属立体黄铜与雕花胡桃木墨水架几何（托座 + 双孔铜圈 + 羽毛笔搁架）
  const inkTrayBaseGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.032, 0.14));
  const inkTrayRimGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.018, 0.16));
  const inkHolderRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.011, 6, 14));
  const quillRestPostGeo = tracker.geo(new THREE.CylinderGeometry(0.01, 0.014, 0.075, 6));
  const quillRestBarGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 6));

  const bookCoverGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.03, 0.32));
  const bookPageGeo = tracker.geo(new THREE.BoxGeometry(0.2, 0.028, 0.28));
  const beakerGeo = tracker.geo(new THREE.CylinderGeometry(0.075, 0.082, 0.22, 10));
  const liquidGeo = tracker.geo(new THREE.CylinderGeometry(0.064, 0.07, 0.13, 10));
  const cylinderGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.045, 0.34, 10));
  const cylinderLiqGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.22, 10));
  const quillGeo = tracker.geo(new THREE.ConeGeometry(0.03, 0.29, 5));
  const inkGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.085, 8));
  const inkCapGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.025, 8));

  function buildStudentDeskUnit(width, seedIdx) {
    const dg = new THREE.Group();

    // 1. 立体雕花双层木台面（底层胡桃托框 + 上层斜切浮雕橡木台面 + 黄铜角包铁 + 后沿置书挡栏）
    const subTop = tracker.mesh(new THREE.BoxGeometry(width - 0.08, 0.055, 0.62), darkOakMat);
    subTop.position.set(0, 0.725, 0);
    const top = tracker.mesh(new THREE.BoxGeometry(width + 0.04, 0.068, 0.70), carvedWalnutMat);
    top.position.set(0, 0.78, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    // 桌面内嵌浅橡木读写面（形成立体边框浮雕台阶）
    const topInset = tracker.mesh(new THREE.BoxGeometry(width - 0.18, 0.018, 0.52), oakWoodMat);
    topInset.position.set(0, 0.816, -0.02);
    topInset.receiveShadow = true;

    // 置书后沿雕花胡桃挡檐 + 黄铜护栏杆
    const backLip = tracker.mesh(new THREE.BoxGeometry(width - 0.04, 0.075, 0.055), darkOakMat);
    backLip.position.set(0, 0.84, 0.31);
    const rail = tracker.mesh(new THREE.BoxGeometry(width - 0.14, 0.026, 0.026), brassMat);
    rail.position.set(0, 0.895, 0.31);
    dg.add(subTop, top, topInset, backLip, rail);

    // 四角黄铜包铁护角
    [[-width * 0.49, -0.32], [width * 0.49, -0.32], [-width * 0.49, 0.32], [width * 0.49, 0.32]].forEach(([cx, cz]) => {
      const clasp = new THREE.Mesh(cornerClaspGeo, brassMat);
      clasp.position.set(cx, 0.775, cz);
      dg.add(clasp);
    });

    // 2. 石砌课桌前挡墙（雪瓷块石主体 + 立体嵌框浮雕 + 皇家蓝青金石饰带 + 底部石踢脚）
    const stoneApron = tracker.mesh(new THREE.BoxGeometry(width - 0.18, 0.62, 0.12), deskMasonryMat);
    stoneApron.position.set(0, 0.36, 0.25);
    stoneApron.castShadow = true;
    stoneApron.receiveShadow = true;
    const apronCap = tracker.mesh(new THREE.BoxGeometry(width - 0.12, 0.06, 0.16), marbleMat);
    apronCap.position.set(0, 0.68, 0.25);
    const apronPlinth = tracker.mesh(new THREE.BoxGeometry(width - 0.10, 0.10, 0.18), stoneTrimMat);
    apronPlinth.position.set(0, 0.05, 0.25);
    const apronLapisBand = tracker.mesh(new THREE.BoxGeometry(width - 0.32, 0.065, 0.135), lapisMat);
    apronLapisBand.position.set(0, 0.56, 0.25);
    dg.add(stoneApron, apronCap, apronPlinth, apronLapisBand);

    // 石砌挡墙正面凹框浮雕面板（按宽度分 2~3 格）
    const panelCnt = width > 3.2 ? 3 : 2;
    const panelSpan = (width - 0.46) / panelCnt;
    for (let p = 0; p < panelCnt; p++) {
      const px = -((panelCnt - 1) * 0.5) * panelSpan + p * panelSpan;
      const pFrame = tracker.mesh(new THREE.BoxGeometry(panelSpan - 0.14, 0.34, 0.04), marbleMat);
      pFrame.position.set(px, 0.32, 0.315);
      const pCore = tracker.mesh(new THREE.BoxGeometry(panelSpan - 0.24, 0.24, 0.048), stoneTrimMat);
      pCore.position.set(px, 0.32, 0.32);
      dg.add(pFrame, pCore);
    }

    // 3. 厚重石砌课桌墩腿 + 雕花木卷涡牛腿托
    const pierXs = width > 3.2 ? [-width * 0.44, 0, width * 0.44] : [-width * 0.43, width * 0.43];
    pierXs.forEach((lx) => {
      const pBase = new THREE.Mesh(stonePierBaseGeo, stoneTrimMat);
      pBase.position.set(lx, 0.06, 0);
      const pShaft = new THREE.Mesh(stonePierShaftGeo, deskMasonryMat);
      pShaft.position.set(lx, 0.40, 0);
      pShaft.castShadow = true;
      const pCap = new THREE.Mesh(stonePierCapGeo, marbleMat);
      pCap.position.set(lx, 0.70, 0);
      const scroll = new THREE.Mesh(scrollBracketGeo, carvedWalnutMat);
      scroll.position.set(lx, 0.65, -0.25);
      scroll.rotation.y = Math.PI * 0.5;
      dg.add(pBase, pShaft, pCap, scroll);
    });

    // 底部黄铜踏脚横杆
    const footBar = tracker.mesh(new THREE.CylinderGeometry(0.022, 0.022, width - 0.22, 8), brassMat);
    footBar.rotation.z = Math.PI * 0.5;
    footBar.position.set(0, 0.16, -0.06);
    dg.add(footBar);

    // 4. 配套石木雕花长椅（石墩脚 + 雕花胡桃座板 + 皇家蓝绒软垫 + 矮木靠背栏）
    const seatWood = tracker.mesh(new THREE.BoxGeometry(width - 0.12, 0.055, 0.38), carvedWalnutMat);
    seatWood.position.set(0, 0.44, -0.58);
    const seatCushion = tracker.mesh(new THREE.BoxGeometry(width - 0.26, 0.042, 0.30), cushionBlueMat);
    seatCushion.position.set(0, 0.485, -0.58);
    const backRail = tracker.mesh(new THREE.BoxGeometry(width - 0.20, 0.12, 0.045), darkOakMat);
    backRail.position.set(0, 0.72, -0.75);
    dg.add(seatWood, seatCushion, backRail);

    [-width * 0.4, width * 0.4].forEach((bx) => {
      const bLeg = new THREE.Mesh(benchStoneLegGeo, deskMasonryMat);
      bLeg.position.set(bx, 0.21, -0.58);
      const bPost = tracker.mesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), darkOakMat);
      bPost.position.set(bx, 0.61, -0.75);
      dg.add(bLeg, bPost);
    });

    // 5. 桌面魔导实验小道具群 + 专属立体黄铜墨水架（2~3 组学生位）
    const seats = width > 3.2 ? [-1.15, 0.05, 1.18] : [-0.72, 0.72];
    seats.forEach((sx, si) => {
      const k = seedIdx * 7 + si * 3;
      // 摊开的魔导书
      const bCov = new THREE.Mesh(bookCoverGeo, bookCoverMats[k % bookCoverMats.length]);
      bCov.position.set(sx - 0.16, 0.836, 0.02);
      bCov.rotation.y = ((k % 5) - 2) * 0.06;
      const pL = new THREE.Mesh(bookPageGeo, sharedPageMat);
      pL.position.set(sx - 0.26, 0.86, 0.02);
      pL.rotation.z = 0.07;
      const pR = new THREE.Mesh(bookPageGeo, sharedPageMat);
      pR.position.set(sx - 0.06, 0.86, 0.02);
      pR.rotation.z = -0.07;
      dg.add(bCov, pL, pR);

      // 立体雕花胡桃与黄铜双孔墨水架（左深蓝墨水井 + 右银辉批注墨水井 + 羽毛笔支架）
      const inkStand = new THREE.Group();
      inkStand.position.set(sx + 0.24, 0.825, -0.14);
      const trayRim = new THREE.Mesh(inkTrayRimGeo, brassMat);
      trayRim.position.y = 0.01;
      const trayBase = new THREE.Mesh(inkTrayBaseGeo, darkOakMat);
      trayBase.position.y = 0.022;
      const inkL = new THREE.Mesh(inkGeo, inkBottleMat);
      inkL.position.set(-0.075, 0.065, 0.0);
      const capL = new THREE.Mesh(inkCapGeo, brassMat);
      capL.position.set(-0.075, 0.115, 0.0);
      const ringL = new THREE.Mesh(inkHolderRingGeo, brassMat);
      ringL.rotation.x = Math.PI * 0.5;
      ringL.position.set(-0.075, 0.062, 0.0);

      const inkR = new THREE.Mesh(inkGeo, silverInkMat);
      inkR.position.set(0.075, 0.065, 0.0);
      const ringR = new THREE.Mesh(inkHolderRingGeo, brassMat);
      ringR.rotation.x = Math.PI * 0.5;
      ringR.position.set(0.075, 0.062, 0.0);

      // 羽毛笔铜架与斜插羽毛笔
      const qPostL = new THREE.Mesh(quillRestPostGeo, brassMat);
      qPostL.position.set(-0.08, 0.06, -0.055);
      const qPostR = new THREE.Mesh(quillRestPostGeo, brassMat);
      qPostR.position.set(0.08, 0.06, -0.055);
      const qBar = new THREE.Mesh(quillRestBarGeo, brassMat);
      qBar.rotation.z = Math.PI * 0.5;
      qBar.position.set(0, 0.095, -0.055);

      const quill = new THREE.Mesh(quillGeo, quillMat);
      quill.position.set(0.09, 0.20, 0.0);
      quill.rotation.set(0.18, 0.12, -0.34);

      inkStand.add(trayRim, trayBase, inkL, capL, ringL, inkR, ringR, qPostL, qPostR, qBar, quill);
      dg.add(inkStand);

      // 水魔力实验烧杯 / 量筒（带音叉共鸣微光液体！）
      const liqMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.42,
        roughness: 0.16,
        transparent: true,
        opacity: 0.86,
      }));
      resonantFlaskMats.push({ mat: liqMat, phase: k * 0.85 });

      const isCyl = (k % 2) === 0;
      const vessel = new THREE.Mesh(isCyl ? cylinderGeo : beakerGeo, sharedGlassMat);
      vessel.position.set(sx + 0.36, 0.825 + (isCyl ? 0.17 : 0.11), 0.13);
      const liquid = new THREE.Mesh(isCyl ? cylinderLiqGeo : liquidGeo, liqMat);
      liquid.position.set(sx + 0.36, 0.825 + (isCyl ? 0.115 : 0.07), 0.13);
      dg.add(liquid, vessel);
    });

    return dg;
  }

  // 构建 3 层石砌阶梯台基 + 石砌雕花课桌阵列（保留右侧星穹图书馆通道视觉通畅）
  const tierDefs = [
    { tier: 0, z: -5.3, y: 0.18, leftXs: [-12.2, -7.2], rightXs: [12.2] },
    { tier: 1, z: -6.92, y: 0.52, leftXs: [-12.2, -7.2, -3.1], rightXs: [3.1, 12.0] },
    { tier: 2, z: -8.52, y: 0.86, leftXs: [-12.2, -7.2, -3.1], rightXs: [3.1, 7.6, 12.2] },
  ];

  let deskCounter = 0;
  tierDefs.forEach((td) => {
    // 左侧石砌阶梯地台（雪瓷砌石基座 + 大理石压顶踏步 + 黄铜防滑嵌条）
    const lStep = tracker.mesh(new THREE.BoxGeometry(14.4, td.y, 1.6), deskMasonryMat);
    lStep.position.set(-8.5, td.y * 0.5, td.z);
    lStep.receiveShadow = true;
    const lTrim = tracker.mesh(new THREE.BoxGeometry(14.46, 0.075, 0.12), marbleMat);
    lTrim.position.set(-8.5, td.y - 0.025, td.z + 0.8);
    const lBrassEdge = tracker.mesh(new THREE.BoxGeometry(14.42, 0.022, 0.03), brassMat);
    lBrassEdge.position.set(-8.5, td.y + 0.012, td.z + 0.82);
    group.add(lStep, lTrim, lBrassEdge);

    // 右侧石砌阶梯地台（第一层留出图书馆通廊）
    const rW = td.tier === 0 ? 6.2 : 14.4;
    const rCx = td.tier === 0 ? 12.6 : 8.5;
    const rStep = tracker.mesh(new THREE.BoxGeometry(rW, td.y, 1.6), deskMasonryMat);
    rStep.position.set(rCx, td.y * 0.5, td.z);
    rStep.receiveShadow = true;
    const rTrim = tracker.mesh(new THREE.BoxGeometry(rW + 0.06, 0.075, 0.12), marbleMat);
    rTrim.position.set(rCx, td.y - 0.025, td.z + 0.8);
    const rBrassEdge = tracker.mesh(new THREE.BoxGeometry(rW + 0.02, 0.022, 0.03), brassMat);
    rBrassEdge.position.set(rCx, td.y + 0.012, td.z + 0.82);
    group.add(rStep, rTrim, rBrassEdge);

    td.leftXs.forEach((dx) => {
      const w = Math.abs(dx) < 4 ? 2.85 : 3.85;
      const d = buildStudentDeskUnit(w, deskCounter++);
      d.position.set(dx, td.y, td.z);
      d.rotation.y = dx < -9 ? 0.08 : 0.03;
      group.add(d);
    });
    td.rightXs.forEach((dx) => {
      const w = Math.abs(dx) < 4 ? 2.85 : 3.85;
      const d = buildStudentDeskUnit(w, deskCounter++);
      d.position.set(dx, td.y, td.z);
      d.rotation.y = dx > 9 ? -0.08 : -0.03;
      group.add(d);
    });
  });

  /* ==========================================================================
   * PASS 2.3 & 3 · 沿墙大理石导水渠水槽（自研流动水波 Shader + 黄铜狮首吐水口）
   * ========================================================================== */

  const aqueductWaterMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uPulseTime: { value: -20.0 },
      uPulseOrigin: { value: new THREE.Vector2(9.8, -2.82) },
      uNight: { value: 0 },
      uDusk: { value: 0 },
      uGridBoost: { value: 0 },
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
      uniform float uPulseTime;
      uniform vec2 uPulseOrigin;
      uniform float uNight;
      uniform float uDusk;
      uniform float uGridBoost;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        float flow = vUv.x * 16.0 - uTime * 2.6;
        float w1 = sin(flow + sin(vUv.y * 12.0 + uTime * 1.9) * 1.4);
        float w2 = cos(vUv.x * 28.0 - uTime * 3.8 - vUv.y * 9.0);
        float caustic = pow(max(0.0, (w1 * 0.5 + w2 * 0.5) * 0.5 + 0.5), 3.0);

        vec3 deepCol = mix(vec3(0.05, 0.34, 0.64), vec3(0.04, 0.22, 0.52), uNight);
        vec3 shallowCol = mix(vec3(0.22, 0.78, 0.96), vec3(0.52, 0.72, 0.96), uDusk * 0.4);
        vec3 col = mix(deepCol, shallowCol, 0.45 + caustic * 0.55);
        col += vec3(0.75, 0.96, 1.0) * caustic * (0.45 + uGridBoost * 0.45);

        // 微交互④：沿整条水渠横向传播放大的荧光清脆波纹
        float dt = uTime - uPulseTime;
        if (dt > 0.0 && dt < 4.2) {
          float dist = length(vWorldPos.xz - uPulseOrigin);
          float waveFront = dt * 11.5;
          float ring = exp(-pow((dist - waveFront) * 1.35, 2.0)) * (1.0 - dt / 4.2);
          float trail = exp(-pow((dist - waveFront + 1.4) * 0.95, 2.0)) * 0.55 * (1.0 - dt / 4.2);
          col += vec3(0.55, 0.98, 1.0) * (ring * 1.65 + trail);
        }
        gl_FragColor = vec4(col, 0.9);
      }
    `,
  }));

  function buildAqueductSegment(x, z, lenX, lenZ) {
    const ag = new THREE.Group();
    const isHoriz = lenX >= lenZ;
    const h = 0.46;
    // 槽底深蓝石床
    const bed = tracker.mesh(new THREE.BoxGeometry(lenX, 0.14, lenZ), lapisMat);
    bed.position.y = 0.07;
    ag.add(bed);
    // 两侧雪瓷大理石渠壁
    if (isHoriz) {
      [-lenZ * 0.5, lenZ * 0.5].forEach((oz) => {
        const curb = tracker.mesh(new THREE.BoxGeometry(lenX + 0.14, h, 0.14), marbleMat);
        curb.position.set(0, h * 0.5, oz);
        ag.add(curb);
      });
    } else {
      [-lenX * 0.5, lenX * 0.5].forEach((ox) => {
        const curb = tracker.mesh(new THREE.BoxGeometry(0.14, h, lenZ + 0.14), marbleMat);
        curb.position.set(ox, h * 0.5, 0);
        ag.add(curb);
      });
    }
    // 流动水面
    const wGeo = tracker.geo(new THREE.PlaneGeometry(Math.max(0.2, lenX - 0.14), Math.max(0.2, lenZ - 0.14), 24, 4));
    wGeo.rotateX(-Math.PI * 0.5);
    const water = new THREE.Mesh(wGeo, aqueductWaterMat);
    water.position.y = 0.36;
    ag.add(water);
    ag.position.set(x, 0, z);
    group.add(ag);
  }

  // 后墙整条导水渠 + 左右沿墙水渠 + 右侧讲台前互动导水槽 (x ∈ [9.4, 16.1], z = -2.82，严密避开可行走区)
  buildAqueductSegment(0, -9.96, 32.8, 0.78);
  buildAqueductSegment(-16.1, -6.2, 0.82, 7.2);
  buildAqueductSegment(16.1, -6.2, 0.82, 7.2);
  buildAqueductSegment(12.75, -2.82, 6.7, 0.68);

  // 右侧前景导水槽后方雪瓷雕花矮护墙（稳固承托两座前排黄铜狮首吐水口）
  const frontParapet = tracker.mesh(new THREE.BoxGeometry(6.75, 1.32, 0.24), marbleMat);
  frontParapet.position.set(12.75, 0.66, -3.26);
  frontParapet.receiveShadow = true;
  const frontParapetCap = tracker.mesh(new THREE.BoxGeometry(6.88, 0.1, 0.34), stoneTrimMat);
  frontParapetCap.position.set(12.75, 1.35, -3.26);
  const frontParapetInlay = tracker.mesh(new THREE.BoxGeometry(6.4, 0.14, 0.26), lapisMat);
  frontParapetInlay.position.set(12.75, 1.18, -3.26);
  group.add(frontParapet, frontParapetCap, frontParapetInlay);

  // 黄铜狮首吐水口与微光蓝晶石阵列
  const spoutStreams = [];
  const aqueductCrystals = [];
  const spoutStreamMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    roughness: 0.08,
    transparent: true,
    opacity: 0.72,
  }));

  function buildBrassLionSpout(x, y, z, rotY) {
    const lg = new THREE.Group();
    const plaque = tracker.mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 8), brassMat);
    plaque.rotation.x = Math.PI * 0.5;
    // 狮首鬃毛环 + 狮吻吐水筒
    const mane = tracker.mesh(new THREE.TorusGeometry(0.2, 0.065, 6, 10), brassMat);
    mane.position.z = 0.08;
    const snout = tracker.mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.24, 8), brassMat);
    snout.rotation.x = Math.PI * 0.55;
    snout.position.set(0, -0.04, 0.18);
    // 倾泻入渠的晶透抛物水柱
    const stream = tracker.mesh(new THREE.CylinderGeometry(0.032, 0.065, 0.72, 8), spoutStreamMat);
    stream.position.set(0, -0.38, 0.34);
    stream.rotation.x = -0.34;
    lg.add(plaque, mane, snout, stream);
    lg.position.set(x, y, z);
    lg.rotation.y = rotY;
    group.add(lg);
    spoutStreams.push(stream);
  }

  // 后墙 4 座 + 右侧前护墙 2 座黄铜狮首吐水口（精准贴合墙面倾泻入渠）
  [-11.0, -5.0, 5.0, 11.0].forEach((sx) => buildBrassLionSpout(sx, 1.05, -10.35, 0));
  buildBrassLionSpout(10.85, 0.96, -3.14, 0);
  buildBrassLionSpout(14.35, 0.96, -3.14, 0);

  // 沿水渠边缘点缀微光蓝晶石簇
  [
    [-14.8, -9.55],
    [-6.2, -9.55],
    [6.2, -9.55],
    [14.8, -9.55],
    [9.65, -2.82],
    [15.6, -2.82],
  ].forEach(([cx, cz]) => {
    const cr = H.createCrystalCluster(tracker, { scale: 0.36, color: 0x7dd3fc, emissive: 0x0284c7 });
    cr.group.position.set(cx, 0.42, cz);
    group.add(cr.group);
    aqueductCrystals.push(cr);
  });

  /* ==========================================================================
   * PASS 3 · 高质量化：水波焦散地面投影 + 创意亮点② 全厅蓝光水纹光网 Shader
   * ========================================================================== */

  // (A) 窗影水波焦散柔光斑（随时间与昼夜自然荡漾）
  const causticsMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x93c5fd) },
      uOpacity: { value: 0.24 },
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
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * vec2(14.0, 7.0);
        float a = sin(p.x * 1.4 + uTime * 0.9 + sin(p.y * 1.6 - uTime * 0.7));
        float b = cos(p.y * 1.8 - uTime * 1.1 + cos(p.x * 1.3 + uTime * 0.6));
        float net = pow(1.0 - abs(a + b) * 0.5, 4.0);
        float mask = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x)
                   * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
        gl_FragColor = vec4(uColor * (0.85 + net * 0.5), net * mask * uOpacity);
      }
    `,
  }));
  const causticsMesh = tracker.mesh(new THREE.PlaneGeometry(34, 13.5), causticsMat);
  causticsMesh.rotation.x = -Math.PI * 0.5;
  causticsMesh.position.set(0, 0.022, -2.6);
  group.add(causticsMesh);

  // (B) 创意亮点②核心：全教室地面流动蓝光水纹光网（GLSL 魔法焦散格栅，由中心向外涌动）
  const floorGridMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uActivation: { value: 0.0 },
      uWaveRadius: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uActivation;
      uniform float uWaveRadius;
      varying vec3 vWorldPos;

      void main() {
        if (uActivation < 0.005) discard;
        vec2 c = vWorldPos.xz - vec2(0.0, -3.65);
        float dist = length(c);
        float angle = atan(c.y, c.x);

        // 扩散波前沿掩膜，使法阵启动时水纹从中央水池向整座大厅奔涌展开
        float reveal = smoothstep(uWaveRadius + 1.8, uWaveRadius - 1.2, dist);
        float edgeMask = smoothstep(22.5, 14.5, abs(vWorldPos.x)) * smoothstep(9.5, 4.5, abs(vWorldPos.z + 2.0));

        // 交织流动的蓝光水纹焦散格栅
        vec2 wp = vWorldPos.xz * 0.72;
        float flow1 = sin(wp.x * 3.2 + sin(wp.y * 2.4 + uTime * 1.4) + uTime * 1.2);
        float flow2 = cos(wp.y * 3.2 - cos(wp.x * 2.4 - uTime * 1.1) - uTime * 1.0);
        float lattice = pow(1.0 - abs(flow1 * flow2), 6.0);

        // 同心共振水波环 + 12 方向魔力射线
        float rings = smoothstep(0.92, 0.99, cos(dist * 2.35 - uTime * 3.2));
        float spokes = smoothstep(0.96, 0.998, cos(angle * 12.0 + sin(dist * 0.45 - uTime * 1.1) * 0.6)) * smoothstep(1.2, 3.0, dist);
        float shockRing = exp(-pow((dist - uWaveRadius) * 0.85, 2.0)) * 1.25;

        // 规则魔导网格交点闪烁
        vec2 gv = abs(fract(vWorldPos.xz * 0.55) - 0.5);
        float gridLine = smoothstep(0.46, 0.495, max(gv.x, gv.y)) * (0.45 + 0.55 * sin(dist * 1.3 - uTime * 2.8));

        float pattern = lattice * 0.52 + rings * 0.68 + spokes * 0.42 + gridLine * 0.48 + shockRing;
        vec3 col = mix(vec3(0.08, 0.56, 0.98), vec3(0.74, 0.96, 1.0), clamp(rings + shockRing * 0.8, 0.0, 1.0));
        float alpha = clamp(pattern * reveal * edgeMask * uActivation * 0.78, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const floorGridMesh = tracker.mesh(new THREE.PlaneGeometry(46, 17.5), floorGridMat);
  floorGridMesh.rotation.x = -Math.PI * 0.5;
  floorGridMesh.position.set(0, 0.032, -2.0);
  group.add(floorGridMesh);

  /* ==========================================================================
   * PASS 4 · 创意亮点①：讲台中央「LatheGeometry 曲线大理石雕花演示池」
   * + 蓝金符文铜边 + 4 道拱形玻璃导水管架与顶心星仪集水冠环 + 三态流体系统
   * ========================================================================== */

  const poolCenter = new THREE.Vector3(0, 0, -3.65);
  const poolGroup = new THREE.Group();
  poolGroup.position.copy(poolCenter);

  // 1. LatheGeometry 曲线大理石雕花水池（S 型古典莲瓣基座 + 收腰曲腹 + 鹅颈外翻池沿）
  const poolProfile = [
    new THREE.Vector2(0.01, 0.09),   // 底部中心
    new THREE.Vector2(1.38, 0.09),   // 基座外沿（紧贴八角地台顶面）
    new THREE.Vector2(1.35, 0.18),   // 莲瓣基座线脚
    new THREE.Vector2(1.24, 0.27),   // 腹底收腰
    new THREE.Vector2(1.30, 0.43),   // 饱满曲线鼓腹
    new THREE.Vector2(1.22, 0.56),   // 上颈凹槽
    new THREE.Vector2(1.29, 0.65),   // 卷边下弧
    new THREE.Vector2(1.36, 0.74),   // 鹅颈外翻卷边最宽处
    new THREE.Vector2(1.32, 0.80),   // 池口顶沿外棱
    new THREE.Vector2(1.20, 0.80),   // 池口顶沿内棱
    new THREE.Vector2(1.15, 0.72),   // 内壁蓄水侧壁
    new THREE.Vector2(1.13, 0.25),   // 内壁底折角
    new THREE.Vector2(1.04, 0.15),   // 池底内缘
    new THREE.Vector2(0.01, 0.15),   // 池底中心
  ];
  const carvedBasinGeo = tracker.geo(new THREE.LatheGeometry(poolProfile, 40));
  const carvedBasin = new THREE.Mesh(carvedBasinGeo, marbleMat);
  carvedBasin.castShadow = true;
  carvedBasin.receiveShadow = true;
  poolGroup.add(carvedBasin);

  // 池腹 12 道立体雪瓷雕花竖棱（古典莲瓣肋雕）+ 底部浮雕贝壳珠饰
  const basinRibGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.062, 0.46, 8));
  const basinBeadGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(basinRibGeo, stoneTrimMat);
    rib.position.set(Math.cos(a) * 1.28, 0.42, Math.sin(a) * 1.28);
    rib.rotation.z = -Math.cos(a) * 0.12;
    rib.rotation.x = Math.sin(a) * 0.12;
    const bead = new THREE.Mesh(basinBeadGeo, brassMat);
    bead.position.set(Math.cos(a) * 1.32, 0.21, Math.sin(a) * 1.32);
    poolGroup.add(rib, bead);
  }

  // 2. 蓝金符文铜边（程序化青金石鎏金符文带 + 上下双抛光黄铜圆环 + 8 枚托举共振水纹棱晶）
  const { baseTex: runeBandBaseTex, glowTex: runeBandGlowTex } = createPoolRuneBandTextures(THREE, tracker);
  const poolRuneBandMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: runeBandBaseTex,
    emissiveMap: runeBandGlowTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.24,
    metalness: 0.62,
    clearcoat: 0.78,
  }));
  const runeBandMesh = tracker.mesh(new THREE.CylinderGeometry(1.374, 1.364, 0.105, 48, 1, true), poolRuneBandMat);
  runeBandMesh.position.y = 0.745;
  const topBrassLip = tracker.mesh(new THREE.TorusGeometry(1.345, 0.032, 10, 48), brassMat);
  topBrassLip.rotation.x = Math.PI * 0.5;
  topBrassLip.position.y = 0.805;
  const subBrassLip = tracker.mesh(new THREE.TorusGeometry(1.368, 0.022, 8, 48), brassMat);
  subBrassLip.rotation.x = Math.PI * 0.5;
  subBrassLip.position.y = 0.692;
  const innerBrassLip = tracker.mesh(new THREE.TorusGeometry(1.185, 0.024, 8, 48), brassMat);
  innerBrassLip.rotation.x = Math.PI * 0.5;
  innerBrassLip.position.y = 0.802;
  poolGroup.add(runeBandMesh, topBrassLip, subBrassLip, innerBrassLip);

  const poolRuneMats = [];
  const gemSocketGeo = tracker.geo(new THREE.CylinderGeometry(0.088, 0.068, 0.06, 6));
  const gemOctGeo = tracker.geo(new THREE.OctahedronGeometry(0.086, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      roughness: 0.14,
    }));
    poolRuneMats.push(rMat);
    const socket = new THREE.Mesh(gemSocketGeo, brassMat);
    socket.position.set(Math.cos(a) * 1.28, 0.83, Math.sin(a) * 1.28);
    const gem = new THREE.Mesh(gemOctGeo, rMat);
    gem.scale.set(0.85, 1.35, 0.85);
    gem.position.set(Math.cos(a) * 1.28, 0.92, Math.sin(a) * 1.28);
    poolGroup.add(socket, gem);
  }

  // 3. 拱形玻璃导水管架（4 道对角拱形高透玻璃水管 + 内芯魔导液流 Shader + 黄铜阀门卡箍 + 顶心星仪集水冠环）
  const conduitFlowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0.55 },
      uColor: { value: new THREE.Color(0x38bdf8) },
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
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float flow = 0.5 + 0.5 * sin(vUv.x * 26.0 - uTime * 5.2);
        float pulse = exp(-pow(fract(vUv.x * 2.0 - uTime * 0.75) - 0.5, 2.0) * 24.0);
        vec3 col = mix(uColor, vec3(0.90, 0.99, 1.0), flow * 0.45 + pulse * 0.75);
        float alpha = clamp((0.42 + flow * 0.32 + pulse * 0.45) * uBoost, 0.18, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const archGlassPipeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f7ff,
    roughness: 0.05,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  }));

  const valveFootGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.15, 0.22, 10));
  const valveWheelGeo = tracker.geo(new THREE.TorusGeometry(0.085, 0.016, 6, 14));
  const pipeCollarGeo = tracker.geo(new THREE.TorusGeometry(0.076, 0.018, 8, 16));
  const upVec = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < 4; i++) {
    // 45°/135°/225°/315° 对角布局，正面观感完全通透绝不遮挡悬浮水球！
    const a = Math.PI * 0.25 + (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);

    // 池边黄铜导水泵座与旋阀小手轮
    const pumpFoot = new THREE.Mesh(valveFootGeo, brassMat);
    pumpFoot.position.set(ca * 1.44, 0.76, sa * 1.44);
    const pumpStem = tracker.mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 10), stoneTrimMat);
    pumpStem.position.set(ca * 1.44, 0.36, sa * 1.44);
    const valveWheel = new THREE.Mesh(valveWheelGeo, brassMat);
    valveWheel.position.set(ca * 1.56, 0.78, sa * 1.56);
    valveWheel.rotation.y = -a + Math.PI * 0.5;
    poolGroup.add(pumpStem, pumpFoot, valveWheel);

    // 优雅拱形玻璃导水管曲线
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 1.44, 0.84, sa * 1.44),
      new THREE.Vector3(ca * 1.66, 1.88, sa * 1.66),
      new THREE.Vector3(ca * 1.32, 3.08, sa * 1.32),
      new THREE.Vector3(ca * 0.46, 3.58, sa * 0.46),
    ]);
    const outerPipe = tracker.mesh(new THREE.TubeGeometry(curve, 26, 0.066, 10, false), archGlassPipeMat);
    const innerLiquid = tracker.mesh(new THREE.TubeGeometry(curve, 26, 0.034, 8, false), conduitFlowMat);
    poolGroup.add(innerLiquid, outerPipe);

    // 沿玻璃导水管套设 4 道黄铜法兰卡箍环
    [0.18, 0.45, 0.72, 0.92].forEach((t) => {
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const collar = new THREE.Mesh(pipeCollarGeo, brassMat);
      collar.position.copy(pt);
      collar.quaternion.setFromUnitVectors(upVec, tan);
      collar.rotateX(Math.PI * 0.5);
      poolGroup.add(collar);
    });
  }

  // 顶心星仪集水冠环（汇聚四道拱形导水管并向水球垂落星辉水滴棱镜）
  const hydroCrown = new THREE.Group();
  hydroCrown.position.set(0, 3.58, 0);
  const crownOuterRing = tracker.mesh(new THREE.TorusGeometry(0.48, 0.042, 10, 32), brassMat);
  crownOuterRing.rotation.x = Math.PI * 0.5;
  const crownInnerRing = tracker.mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 24), frostSilverMat);
  crownInnerRing.rotation.x = Math.PI * 0.5;
  const crownSpire = tracker.mesh(new THREE.OctahedronGeometry(0.14, 0), frostSilverMat);
  crownSpire.scale.set(0.75, 1.8, 0.75);
  crownSpire.position.y = 0.24;
  const crownDrop = tracker.mesh(new THREE.OctahedronGeometry(0.11, 0), poolRuneMats[0]);
  crownDrop.scale.set(0.7, 1.65, 0.7);
  crownDrop.position.y = -0.22;
  hydroCrown.add(crownOuterRing, crownInnerRing, crownSpire, crownDrop);
  poolGroup.add(hydroCrown);

  // 4. 池底蓝晶底座与精准圆形曲线裁剪动态波光水面（严密嵌入 LatheGeometry 内壁，零漏缝）
  const poolBed = tracker.mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.08, 32), lapisMat);
  poolBed.position.y = 0.19;
  poolGroup.add(poolBed);

  const poolWaterGeo = tracker.geo(new THREE.PlaneGeometry(2.44, 2.44, 28, 28));
  poolWaterGeo.rotateX(-Math.PI * 0.5);
  const poolWaterMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uReflectColor: { value: new THREE.Color(0xbae6fd) },
      uRain: { value: 0 },
      uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uRippleTime: { value: -10.0 },
      uSphereGlow: { value: 0.6 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec2 vLocalXZ;
      void main() {
        vUv = uv;
        vec3 p = position;
        vLocalXZ = p.xz;
        float r = length(p.xz);
        p.y += sin(r * 7.5 - uTime * 3.1) * 0.024 + cos(p.x * 4.5 + uTime * 2.1) * 0.012;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uReflectColor;
      uniform float uRain;
      uniform vec2 uRippleCenter;
      uniform float uRippleTime;
      uniform float uSphereGlow;
      varying vec2 vUv;
      varying vec2 vLocalXZ;
      void main() {
        // 精准圆形 SDF 裁剪，严密嵌入 LatheGeometry 曲线大理石内壁，零边角穿出
        float r = length(vLocalXZ);
        if (r > 1.155) discard;

        vec3 deepCol = vec3(0.04, 0.27, 0.48);
        vec3 shallowCol = vec3(0.18, 0.72, 0.96);
        float shimmer = sin(vLocalXZ.x * 16.0 + uTime * 2.8) * cos(vLocalXZ.y * 16.0 - uTime * 2.3);
        vec3 col = mix(shallowCol, deepCol, smoothstep(0.15, 1.14, r));
        col += uReflectColor * max(0.0, shimmer) * 0.22;

        // 悬浮水球在池面的辉光倒影与涟漪环
        float orbRef = exp(-r * r * 3.6) * (0.45 + 0.55 * sin(r * 14.0 - uTime * 4.0));
        col += vec3(0.55, 0.92, 1.0) * orbRef * uSphereGlow;

        // 交互塑形 / 音叉共振炸开的双重水波涟漪
        float dt = uTime - uRippleTime;
        if (dt > 0.0 && dt < 2.8) {
          float d = length(vUv - uRippleCenter);
          float r1 = smoothstep(0.032, 0.0, abs(d - dt * 0.34)) * (1.0 - dt / 2.8);
          float r2 = smoothstep(0.024, 0.0, abs(d - max(0.0, dt - 0.18) * 0.34)) * (1.0 - dt / 2.8) * 0.65;
          col += vec3(0.88, 0.98, 1.0) * (r1 + r2) * 1.15;
        }
        // 池壁内缘细微水波反光
        col += vec3(0.7, 0.94, 1.0) * smoothstep(1.02, 1.15, r) * 0.28;
        gl_FragColor = vec4(col, 0.93);
      }
    `,
  }));
  const poolWaterMesh = new THREE.Mesh(poolWaterGeo, poolWaterMat);
  poolWaterMesh.position.y = 0.65;
  poolGroup.add(poolWaterMesh);

  let poolLastTime = 0;
  const poolWater = {
    mesh: poolWaterMesh,
    triggerRipple(u = 0.5, v = 0.5) {
      poolWaterMat.uniforms.uRippleCenter.value.set(u, v);
      poolWaterMat.uniforms.uRippleTime.value = poolLastTime;
    },
    update(elapsed, env) {
      poolLastTime = elapsed;
      poolWaterMat.uniforms.uTime.value = elapsed;
      poolWaterMat.uniforms.uRain.value = env.rainIntensity || 0;
      poolWaterMat.uniforms.uSphereGlow.value = 0.55 + state.gridActivation * 0.45 + state.burstTimer * 0.65;
      const rCol = (env.duskFactor || 0) > 0.4 ? 0xffd1a4 : (env.nightFactor || 0) > 0.45 ? 0xbae6fd : 0xe0f2fe;
      poolWaterMat.uniforms.uReflectColor.value.setHex(rCol);
    },
  };

  // 水面跃起变形瞬间的 3D 涟漪水冠环
  const splashCrownMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const splashCrown = tracker.mesh(new THREE.TorusGeometry(0.6, 0.045, 8, 32), splashCrownMat);
  splashCrown.rotation.x = Math.PI * 0.5;
  splashCrown.position.y = 0.72;
  poolGroup.add(splashCrown);

  // --- 核心 3D 悬浮液态水球流体系统（y = 2.25） ---
  const fluidRig = new THREE.Group();
  fluidRig.position.set(0, 2.28, 0);
  poolGroup.add(fluidRig);

  // (1) 自定义 GLSL 波动折射液态水球
  const liquidSphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uDeformAmp: { value: 0.09 },
      uModeGlow: { value: 0.0 },
      uTintA: { value: new THREE.Color(0x0284c7) },
      uTintB: { value: new THREE.Color(0xbae6fd) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uDeformAmp;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vDisp;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        float w1 = sin(position.x * 5.2 + uTime * 2.8) * cos(position.y * 4.6 - uTime * 2.2);
        float w2 = sin(position.z * 6.0 - uTime * 3.1 + position.y * 3.5);
        float disp = (w1 * 0.6 + w2 * 0.4) * uDeformAmp;
        vDisp = disp;
        vec3 displaced = position + normal * disp;
        vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uModeGlow;
      uniform vec3 uTintA;
      uniform vec3 uTintB;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vDisp;
      varying vec3 vLocalPos;
      void main() {
        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.35);
        float spec = pow(max(dot(reflect(-normalize(vec3(0.3, 0.85, 0.45)), N), V), 0.0), 28.0);
        // 微妙虹彩折射色散
        vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (fresnel * 0.85 + vLocalPos.y * 0.45 + uTime * 0.18 + vec3(0.0, 0.33, 0.67)));
        vec3 base = mix(uTintA, uTintB, clamp(0.35 + vDisp * 3.2 + fresnel * 0.65, 0.0, 1.0));
        vec3 col = base + rainbow * fresnel * 0.42 + vec3(1.0) * spec * 0.95 + vec3(0.45, 0.9, 1.0) * uModeGlow * 0.35;
        float alpha = clamp(0.62 + fresnel * 0.36 + spec * 0.25, 0.55, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const liquidSphere = tracker.mesh(new THREE.IcosahedronGeometry(0.78, 4), liquidSphereMat);
  fluidRig.add(liquidSphere);

  // 水球内核心光晕精灵
  const sphereHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sphereHalo = new THREE.Sprite(sphereHaloMat);
  sphereHalo.scale.set(3.2, 3.2, 1);
  fluidRig.add(sphereHalo);

  // (2) 环绕水带与巨型水漩涡光环（水环态时高速展开）
  const vortexRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.55 },
      uColor: { value: new THREE.Color(0x38bdf8) },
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
        float streak = 0.55 + 0.45 * sin(vUv.x * 37.699 - uTime * 7.5 + sin(vUv.y * 12.56));
        float ridge = smoothstep(0.15, 0.85, sin(vUv.y * 3.14159));
        vec3 col = mix(uColor, vec3(0.88, 0.98, 1.0), streak * 0.65);
        gl_FragColor = vec4(col, ridge * streak * uOpacity);
      }
    `,
  }));

  const primaryRing = tracker.mesh(new THREE.TorusGeometry(1.22, 0.13, 14, 48), vortexRingMat);
  const secondaryRing = tracker.mesh(new THREE.TorusGeometry(1.08, 0.065, 10, 42), vortexRingMat);
  secondaryRing.rotation.set(0.65, 0.25, 0.4);
  fluidRig.add(primaryRing, secondaryRing);

  // (3) 6 柄晶透旋转水刃菱晶阵列（水刃态时凝结展开高速公转！）
  const bladeRig = new THREE.Group();
  fluidRig.add(bladeRig);
  const bladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa5f3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.85,
    roughness: 0.05,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const bladeCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const waterBlades = [];
  const bladeOuterGeo = tracker.geo(new THREE.ConeGeometry(0.16, 1.25, 4));
  const bladeTailGeo = tracker.geo(new THREE.ConeGeometry(0.14, 0.48, 4));
  const bladeEdgeGeo = tracker.geo(new THREE.OctahedronGeometry(0.12, 0));
  for (let i = 0; i < 6; i++) {
    const pivot = new THREE.Group();
    const blade = new THREE.Group();
    const tip = new THREE.Mesh(bladeOuterGeo, bladeMat);
    tip.position.y = 0.62;
    tip.scale.set(0.45, 1.0, 1.35);
    const tail = new THREE.Mesh(bladeTailGeo, bladeMat);
    tail.rotation.x = Math.PI;
    tail.position.y = -0.24;
    tail.scale.set(0.45, 1.0, 1.35);
    const core = new THREE.Mesh(bladeEdgeGeo, bladeCoreMat);
    core.scale.set(0.35, 3.6, 0.72);
    core.position.y = 0.22;
    blade.add(tip, tail, core);
    blade.rotation.z = -Math.PI * 0.5; // 刃尖指向公转切线方向
    pivot.add(blade);
    bladeRig.add(pivot);
    waterBlades.push({ pivot, blade, index: i });
  }

  // (4) 36 颗折射彩虹光珠（随状态变换螺旋飞散并环绕公转）
  const DROPLET_COUNT = 36;
  const dropletGeo = tracker.geo(new THREE.SphereGeometry(0.068, 10, 10));
  const dropletMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.04,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const dropletMesh = new THREE.InstancedMesh(dropletGeo, dropletMat, DROPLET_COUNT);
  const dropletDummy = new THREE.Object3D();
  const dropletColor = new THREE.Color();
  const dropletSeeds = [];
  const rainbowHues = [0.54, 0.58, 0.64, 0.76, 0.88, 0.13, 0.48];
  for (let i = 0; i < DROPLET_COUNT; i++) {
    dropletColor.setHSL(rainbowHues[i % rainbowHues.length], 0.9, 0.76);
    dropletMesh.setColorAt(i, dropletColor);
    dropletSeeds.push({
      angle: (i / DROPLET_COUNT) * Math.PI * 2,
      elev: ((i % 7) - 3) * 0.24,
      speed: 0.85 + (i % 5) * 0.18,
      burstDir: (i % 2 === 0 ? 1 : -1) * (0.65 + (i % 6) * 0.22),
      size: 0.72 + (i % 4) * 0.24,
    });
  }
  if (dropletMesh.instanceColor) dropletMesh.instanceColor.needsUpdate = true;
  fluidRig.add(dropletMesh);

  // 水球下方主光源
  const sphereLight = new THREE.PointLight(0x38bdf8, 3.2, 16, 1.5);
  sphereLight.position.set(0, 2.35, 0.65);
  poolGroup.add(sphereLight);
  group.add(poolGroup);

  /* ==========================================================================
   * PASS 2.4 & 4 · 其他 4 处特色交互地标 3D 精细建模
   * ========================================================================== */

  // --- 地标②：水幕黑板法阵启动台 (x: -3.2, z: -2.98，紧贴行走区后沿不穿模) ---
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(-3.2, 0, -2.98);
  const cPedestal = tracker.mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.08, 8), marbleMat);
  cPedestal.position.y = 0.54;
  const cTop = tracker.mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.14, 8), brassMat);
  cTop.position.y = 1.12;
  const cDial = tracker.mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 16), lapisMat);
  cDial.position.y = 1.21;
  const consoleCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.08,
    clearcoat: 1.0,
  }));
  const consoleCrystal = tracker.mesh(new THREE.OctahedronGeometry(0.22, 0), consoleCrystalMat);
  consoleCrystal.position.y = 1.62;
  const consoleRing = tracker.mesh(new THREE.TorusGeometry(0.32, 0.024, 8, 24), brassMat);
  consoleRing.position.y = 1.62;
  consoleGroup.add(cPedestal, cTop, cDial, consoleCrystal, consoleRing);
  group.add(consoleGroup);

  // --- 地标③：靠窗诺艾儿的魔力精算草稿本课桌 (x: -9.8, z: -2.96) ---
  const noelleDeskGroup = new THREE.Group();
  noelleDeskGroup.position.set(-9.8, 0, -2.96);
  noelleDeskGroup.rotation.y = 0.14;

  const ndTop = tracker.mesh(new THREE.BoxGeometry(1.75, 0.08, 0.88), oakWoodMat);
  ndTop.position.y = 0.8;
  ndTop.castShadow = true;
  const ndDrawer = tracker.mesh(new THREE.BoxGeometry(1.48, 0.22, 0.72), darkOakMat);
  ndDrawer.position.y = 0.65;
  noelleDeskGroup.add(ndTop, ndDrawer);
  [
    [-0.76, -0.34],
    [0.76, -0.34],
    [-0.76, 0.34],
    [0.76, 0.34],
  ].forEach(([lx, lz]) => {
    const leg = tracker.mesh(new THREE.BoxGeometry(0.09, 0.78, 0.09), darkOakMat);
    leg.position.set(lx, 0.39, lz);
    noelleDeskGroup.add(leg);
  });

  // 摊开的精细草稿本（带翻页动画右页）
  const nbTex = createNoelleNotebookTexture(THREE, tracker);
  const nbMat = tracker.mat(new THREE.MeshStandardMaterial({ map: nbTex, roughness: 0.72 }));
  const nbCover = tracker.mesh(new THREE.BoxGeometry(0.76, 0.03, 0.48), bookCoverMats[0]);
  nbCover.position.set(-0.08, 0.855, 0.05);
  const nbPages = tracker.mesh(new THREE.PlaneGeometry(0.7, 0.42), nbMat);
  nbPages.rotation.x = -Math.PI * 0.5;
  nbPages.position.set(-0.08, 0.875, 0.05);

  const flipPivot = new THREE.Group();
  flipPivot.position.set(-0.08, 0.878, 0.05);
  const flipPage = tracker.mesh(new THREE.PlaneGeometry(0.34, 0.41), sharedPageMat);
  flipPage.rotation.x = -Math.PI * 0.5;
  flipPage.position.x = 0.17;
  flipPivot.add(flipPage);

  // 黄铜怀表 + 蓝水晶镇纸 + 银羽毛笔
  const watchBody = tracker.mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.035, 16), brassMat);
  watchBody.position.set(0.48, 0.86, 0.14);
  const watchFace = tracker.mesh(
    new THREE.CircleGeometry(0.072, 16),
    tracker.mat(new THREE.MeshStandardMaterial({ map: worldTex.clockFace(), roughness: 0.3 }))
  );
  watchFace.rotation.x = -Math.PI * 0.5;
  watchFace.position.set(0.48, 0.88, 0.14);

  const paperweightMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.52,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const paperweight = tracker.mesh(new THREE.OctahedronGeometry(0.11, 0), paperweightMat);
  paperweight.position.set(-0.56, 0.92, -0.14);

  const ndInk = new THREE.Mesh(inkGeo, inkBottleMat);
  ndInk.position.set(0.54, 0.895, -0.18);
  const ndQuill = new THREE.Mesh(quillGeo, quillMat);
  ndQuill.position.set(0.58, 1.04, -0.18);
  ndQuill.rotation.set(0.14, 0, -0.32);

  noelleDeskGroup.add(nbCover, nbPages, flipPivot, watchBody, watchFace, paperweight, ndInk, ndQuill);
  group.add(noelleDeskGroup);

  // 智慧金蓝光尘（阅读草稿本时向上飘起）
  const WISDOM_COUNT = 22;
  const wisdomGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const wisdomMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wisdomInst = new THREE.InstancedMesh(wisdomGeo, wisdomMat, WISDOM_COUNT);
  const wisdomDummy = new THREE.Object3D();
  const wisdomData = [];
  for (let i = 0; i < WISDOM_COUNT; i++) {
    wisdomData.push({
      ox: (i / WISDOM_COUNT - 0.5) * 1.15,
      oz: ((i * 37) % 10 - 5) * 0.08,
      speed: 0.55 + (i % 5) * 0.18,
      phase: i * 0.9,
    });
  }
  wisdomInst.position.set(-9.8, 0.95, -2.96);
  group.add(wisdomInst);

  // --- 地标④：导水槽轻拨飞溅水花粒子群 (x: 9.8, z: -2.82) ---
  const SPLASH_COUNT = 26;
  const splashGeo = tracker.geo(new THREE.SphereGeometry(0.048, 6, 6));
  const splashMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, SPLASH_COUNT);
  const splashDummy = new THREE.Object3D();
  const splashData = [];
  for (let i = 0; i < SPLASH_COUNT; i++) {
    const ang = (i / SPLASH_COUNT) * Math.PI * 2;
    splashData.push({
      vx: Math.cos(ang) * (0.4 + (i % 5) * 0.38),
      vy: 1.45 + (i % 6) * 0.34,
      vz: Math.sin(ang) * (0.28 + (i % 4) * 0.22),
      scale: 0.65 + (i % 3) * 0.35,
    });
  }
  splashInst.position.set(9.8, 0.42, -2.82);
  group.add(splashInst);

  // --- 地标⑤：安娜·贝尔导师的共振音叉台 (x: 3.4, z: -2.96) ---
  const forkGroup = new THREE.Group();
  forkGroup.position.set(3.4, 0, -2.96);
  const fkBase = tracker.mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.96, 10), darkOakMat);
  fkBase.position.y = 0.48;
  const fkTray = tracker.mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.1, 12), brassMat);
  fkTray.position.y = 0.99;

  // 共振水晶水杯 + 音叉双臂
  const fkBowl = tracker.mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.24, 12), sharedGlassMat);
  fkBowl.position.set(0.16, 1.16, 0.06);
  const fkWater = tracker.mesh(
    new THREE.CylinderGeometry(0.17, 0.12, 0.16, 12),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.85,
    }))
  );
  fkWater.position.set(0.16, 1.13, 0.06);

  const forkRig = new THREE.Group();
  forkRig.position.set(-0.14, 1.04, 0);
  const fkStem = tracker.mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.26, 8), brassMat);
  fkStem.position.y = 0.13;
  const fkU = tracker.mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 16, Math.PI), brassMat);
  fkU.rotation.z = Math.PI;
  fkU.position.y = 0.34;
  const prongL = tracker.mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.48, 8), brassMat);
  prongL.position.set(-0.11, 0.56, 0);
  const prongR = prongL.clone();
  prongR.position.x = 0.11;
  forkRig.add(fkStem, fkU, prongL, prongR);

  // 敲击小锤
  const malletPivot = new THREE.Group();
  malletPivot.position.set(-0.36, 1.38, 0.14);
  const mStick = tracker.mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6), darkOakMat);
  mStick.rotation.z = -1.1;
  mStick.position.set(0.12, 0.04, 0);
  const mHead = tracker.mesh(new THREE.SphereGeometry(0.045, 8, 8), brassMat);
  mHead.position.set(0.26, 0.1, 0);
  malletPivot.add(mStick, mHead);

  // 3 圈扩散共振金青音波环
  const sonicRings = [];
  for (let i = 0; i < 3; i++) {
    const sMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xfde68a : 0x7dd3fc,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const sMesh = tracker.mesh(new THREE.TorusGeometry(0.3, 0.02, 8, 28), sMat);
    sMesh.position.set(-0.14, 1.56, 0);
    forkGroup.add(sMesh);
    sonicRings.push({ mesh: sMesh, mat: sMat, offset: i * 0.22 });
  }

  forkGroup.add(fkBase, fkTray, fkWater, fkBowl, forkRig, malletPivot);
  group.add(forkGroup);

  // --- 漂浮在丁达尔光柱中的虹彩水雾微光粒子 ---
  const MOTE_COUNT = 84;
  const moteGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.14));
  const moteMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const moteInst = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
  const moteDummy = new THREE.Object3D();
  const moteData = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    moteData.push({
      x: ((i * 73) % 320) * 0.1 - 16,
      y: 0.6 + ((i * 41) % 72) * 0.1,
      z: -8.5 + ((i * 53) % 110) * 0.1,
      spd: 0.16 + (i % 5) * 0.06,
      phase: i * 1.13,
      scale: 0.55 + (i % 4) * 0.28,
    });
  }
  group.add(moteInst);

  /* ==========================================================================
   * 交互状态机与 5 个微交互地标（均配 H.createFloorMarker）
   * ========================================================================== */

  const STATE_META = [
    {
      name: '水球态 · 谐振液球',
      color: 0x38bdf8,
      msg: '【流体塑形 → 水球态】液态魔力聚拢成脉动水球，表面张力与虹彩水珠轻盈公转，折射出明净光晕。',
    },
    {
      name: '水环态 · 旋涡光环',
      color: 0x60a5fa,
      msg: '【流体塑形 → 水环态】中心水球轰然展平，化作高速旋绕的巨型水漩涡光环，36 颗彩虹水珠螺旋奔涌！',
    },
    {
      name: '水刃态 · 六刃晶环',
      color: 0xa5f3fc,
      msg: '【流体塑形 → 水刃态】水环锐化凝结为 6 柄晶透旋转水刃环高速切风公转，凛冽而优雅的水系高阶塑形！',
    },
  ];

  const NOELLE_NOTES = [
    '翻开诺艾儿的草稿本：「水球态半径 r₀ = 0.82m 时魔力损耗最低，如果叠加希尔维亚的冰系结晶法，边缘会更剔透！」',
    '草稿本页边写着娟秀批注：「安娜导师说水刃的收敛点在黄金比例处……不过比起公式，下课去图书馆喝红茶更重要呢 ★」',
    '本子右下角画着一只戴蝴蝶结的笑脸水滴涂鸦，旁边标注：「这是今天练出的第 7 号水精灵——不准被艾诺导师发现！」',
  ];

  const state = {
    fluidMode: 0, // 0: 水球态, 1: 水环态, 2: 水刃态
    wSphere: 1.0,
    wRing: 0.0,
    wBlade: 0.0,
    burstTimer: 0.0,
    blackboardActive: false,
    gridActivation: 0.0,
    gridWaveRadius: 0.0,
    notebookIdx: 0,
    notebookAnim: 0.0,
    aqueductSplashTimer: 0.0,
    aqueductPulseStart: -20.0,
    forkResonance: 0.0,
    elapsedRef: 0.0,
  };

  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    floorMarkers.push(mk);
  }

  const interactables = [
    {
      id: 'water_sphere_lab',
      label: '悬浮水球流体塑形实验',
      prompt: '按 [E] 切换悬浮水球形态（球体 / 水环 / 水刃）',
      x: 0.0,
      z: -1.3,
      radius: 2.1,
      onInteract(actCtx) {
        state.fluidMode = (state.fluidMode + 1) % 3;
        state.burstTimer = 1.0;
        poolWater.triggerRipple(0.5, 0.5);
        const info = STATE_META[state.fluidMode];
        actCtx.playSfx('water');
        actCtx.playSfx('magic');
        actCtx.triggerAtmospherePulse({ color: info.color, intensity: 6.4, x: 0, y: 2.8, z: -2.8 });
        actCtx.notify(info.msg, 4200);
      },
    },
    {
      id: 'blackboard_sigil',
      label: '水幕黑板法阵激活',
      prompt: '按 [E] 点亮 / 收束水幕黑板法阵与全厅水纹光网',
      x: -3.2,
      z: -1.8,
      radius: 1.95,
      onInteract(actCtx) {
        state.blackboardActive = !state.blackboardActive;
        if (state.blackboardActive) {
          state.gridWaveRadius = 0.0;
          actCtx.playSfx('magic');
          actCtx.playSfx('crystal');
          actCtx.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 7.2, x: 0, y: 4.5, z: -6.2 });
          actCtx.notify('水幕黑板法阵全面激活！深海蓝晶符文苏醒，流动的蓝光水纹光网瞬间漫过整座阶梯教室！', 4400);
        } else {
          actCtx.playSfx('water');
          actCtx.notify('轻触青金石控制台，黑板法阵与地面水纹光网缓缓归于静谧待机。', 3200);
        }
      },
    },
    {
      id: 'noelle_notebook',
      label: '观察诺艾儿的魔力精算草稿本',
      prompt: '按 [E] 翻阅靠窗诺艾儿的魔力精算草稿本',
      x: -9.8,
      z: -1.5,
      radius: 1.85,
      onInteract(actCtx) {
        const line = NOELLE_NOTES[state.notebookIdx % NOELLE_NOTES.length];
        state.notebookIdx++;
        state.notebookAnim = 1.0;
        actCtx.playSfx('paper');
        actCtx.notify(line, 4400);
      },
    },
    {
      id: 'aqueduct_channel',
      label: '轻拨沿墙导水槽',
      prompt: '按 [E] 轻拨沿墙大理石导水槽水面',
      x: 9.8,
      z: -1.6,
      radius: 2.0,
      onInteract(actCtx) {
        state.aqueductPulseStart = state.elapsedRef;
        state.aqueductSplashTimer = 1.0;
        aqueductWaterMat.uniforms.uPulseTime.value = state.elapsedRef;
        aqueductWaterMat.uniforms.uPulseOrigin.value.set(9.8, -2.82);
        actCtx.playSfx('water');
        actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.6, x: 10.5, y: 1.4, z: -2.4 });
        actCtx.notify('指尖轻拨冰凉澄澈的导水槽，一道荧光水波沿着大理石水渠蜿蜒传遍整间教室！', 3800);
      },
    },
    {
      id: 'anna_tuning_fork',
      label: '敲响安娜·贝尔导师的共振音叉台',
      prompt: '按 [E] 敲响黄铜魔导共振音叉台',
      x: 3.4,
      z: -1.5,
      radius: 1.95,
      onInteract(actCtx) {
        state.forkResonance = 1.0;
        poolWater.triggerRipple(0.68, 0.45);
        actCtx.playSfx('chime');
        actCtx.triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.8, x: 3.4, y: 2.2, z: -2.4 });
        actCtx.notify('清越的 432Hz 和鸣回荡在拱顶之下，阶梯长桌上所有实验烧杯与量筒水面齐声泛起共鸣光晕！', 4200);
      },
    },
  ];

  addInteractMarker(0.0, -1.3, 0x38bdf8);
  addInteractMarker(-3.2, -1.8, 0x60a5fa);
  addInteractMarker(-9.8, -1.5, 0xfde68a);
  addInteractMarker(9.8, -1.6, 0x7dd3fc);
  addInteractMarker(3.4, -1.5, 0xfbbf24);

  // NPC 彩蛋：诺艾儿
  const npcs = [
    {
      spriteId: 'noelle',
      name: '诺艾儿',
      x: -11.4,
      z: -0.9,
      facing: 1,
      height: 2.32,
      greeting: '希尔维亚！安娜导师刚布置的流体共振模型，你看我算出的魔力收敛点对不对？',
    },
  ];

  /* ==========================================================================
   * 实时驱动主循环 update(dt, elapsed, env) — 昼夜天候与双创意机制全面联动
   * ========================================================================== */

  function update(rawDt, elapsed, env = {}) {
    const dt = Math.min(rawDt || 0.016, 0.08);
    state.elapsedRef = elapsed;

    const sun = env.sunFactor ?? 1.0;
    const dusk = env.duskFactor ?? 0.0;
    const night = env.nightFactor ?? 0.0;
    const fog = env.fogDensity ?? 0.0;
    const wind = env.windStrength ?? 0.25;
    const flash = env.lightningFlash ?? 0.0;

    // 1. 传送门与交互光圈动画
    for (let i = 0; i < floorMarkers.length; i++) {
      floorMarkers[i].update(elapsed);
    }

    // 2. 蓝白彩窗、中央玫瑰圆窗、丁达尔光柱、三盏吊灯与壁灯昼夜联动
    for (let i = 0; i < gothicWindows.length; i++) {
      gothicWindows[i].update(elapsed, env);
    }
    roseCrest.update(elapsed, env);
    const chBoost = 0.88 + dusk * 0.35 + night * 0.52 + state.gridActivation * 0.28;
    for (let i = 0; i < chandeliers.length; i++) {
      chandeliers[i].setBoost(chBoost);
      chandeliers[i].update(elapsed);
    }
    for (let i = 0; i < chandelierCrystals.length; i++) {
      chandelierCrystals[i].emissiveIntensity = 0.55 + night * 0.5 + state.gridActivation * 0.75 + Math.sin(elapsed * 2.2 + i) * 0.12;
    }
    for (let i = 0; i < wallSconces.length; i++) {
      const sc = wallSconces[i];
      const fl = 0.94 + 0.06 * Math.sin(elapsed * 6.8 + sc.phase);
      const lv = 0.45 + dusk * 0.55 + night * 0.85 + fog * 0.25;
      sc.bulbMat.emissiveIntensity = lv * 1.9 * fl;
      sc.haloMat.opacity = Math.min(0.9, lv * 0.52 * fl);
      if (sc.pt) sc.pt.intensity = lv * 1.9 * fl;
    }

    // 图书馆星仪门廊动画
    libraryPortalVeilMat.uniforms.uTime.value = elapsed;
    libraryPortalVeilMat.uniforms.uBoost.value = 0.5 + night * 0.42 + state.gridActivation * 0.32;
    if (libraryAstrolabe) {
      libraryAstrolabe.rotation.y = elapsed * 0.65;
      libraryAstrolabe.rotation.z = Math.sin(elapsed * 0.9) * 0.18;
    }

    // 3. 创意亮点②：水幕黑板法阵激活 & 全厅地板流动水纹光网
    const targetAct = state.blackboardActive ? 1.0 : 0.0;
    state.gridActivation += (targetAct - state.gridActivation) * (1 - Math.exp(-dt * 3.8));
    if (state.blackboardActive) {
      state.gridWaveRadius = Math.min(26.0, state.gridWaveRadius + dt * 15.5);
    } else {
      state.gridWaveRadius = Math.max(0.0, state.gridWaveRadius - dt * 18.0);
    }

    bbRuneMat.uniforms.uTime.value = elapsed;
    bbRuneMat.uniforms.uIntensity.value = 0.26 + state.gridActivation * 1.55 + flash * 0.65;
    bbRuneMat.uniforms.uScanWave.value = 0.25 + state.gridActivation * 1.15;

    floorGridMat.uniforms.uTime.value = elapsed;
    floorGridMat.uniforms.uActivation.value = state.gridActivation;
    floorGridMat.uniforms.uWaveRadius.value = state.gridWaveRadius;

    conduitMat.emissiveIntensity = 0.45 + state.gridActivation * 1.65 + Math.sin(elapsed * 3.2) * 0.14;
    blackboardLight.intensity = 0.95 + night * 0.55 + state.gridActivation * 3.6 + flash * 1.4;

    // 控制台悬浮青金晶石自转上升
    consoleCrystal.position.y = 1.6 + state.gridActivation * 0.22 + Math.sin(elapsed * 2.8) * 0.06;
    consoleCrystal.rotation.y = elapsed * (1.1 + state.gridActivation * 2.8);
    consoleCrystalMat.emissiveIntensity = 0.75 + state.gridActivation * 1.75;
    consoleRing.rotation.x = elapsed * (0.8 + state.gridActivation * 2.2);
    consoleRing.rotation.y = elapsed * 0.6;

    // 4. 创意亮点①：悬浮水球流体三态平滑实时变形（球体 / 水环 / 水刃 + 36 颗彩虹水珠）
    const lerpK = 1 - Math.exp(-dt * 5.2);
    const tSphere = state.fluidMode === 0 ? 1 : 0;
    const tRing = state.fluidMode === 1 ? 1 : 0;
    const tBlade = state.fluidMode === 2 ? 1 : 0;
    state.wSphere += (tSphere - state.wSphere) * lerpK;
    state.wRing += (tRing - state.wRing) * lerpK;
    state.wBlade += (tBlade - state.wBlade) * lerpK;

    if (state.burstTimer > 0) {
      state.burstTimer = Math.max(0, state.burstTimer - dt * 0.95);
    }
    const burstCurve = Math.sin(state.burstTimer * Math.PI);

    // 核心液态球体缩放与波动着色器
    const sXZ = 0.28 + state.wSphere * 0.78 + state.wRing * 0.16 + state.wBlade * 0.24 + burstCurve * 0.12;
    const sY = 0.22 + state.wSphere * 0.84 + state.wRing * 0.04 + state.wBlade * 0.3 + burstCurve * 0.1;
    liquidSphere.scale.set(sXZ, sY, sXZ);
    liquidSphere.rotation.y = elapsed * (0.55 + state.wRing * 1.6 + state.wBlade * 2.2);
    fluidRig.position.y = 2.28 + Math.sin(elapsed * 1.9) * 0.09 + burstCurve * 0.18;

    liquidSphereMat.uniforms.uTime.value = elapsed;
    liquidSphereMat.uniforms.uDeformAmp.value = 0.085 + state.wRing * 0.045 + state.wBlade * 0.03 + burstCurve * 0.11;
    liquidSphereMat.uniforms.uModeGlow.value = state.gridActivation * 0.55 + burstCurve * 0.9 + state.wBlade * 0.35;

    // 环绕水带与巨型水漩涡光环
    const ringScale = 0.78 + state.wRing * 0.72 - state.wBlade * 0.18 + burstCurve * 0.24;
    primaryRing.scale.set(ringScale, ringScale, 0.65 + state.wRing * 0.95);
    primaryRing.rotation.x = Math.PI * 0.5 - state.wSphere * 0.52 + Math.sin(elapsed * 1.3) * 0.12;
    primaryRing.rotation.z = elapsed * (0.9 + state.wRing * 3.8 + state.wBlade * 1.8);

    secondaryRing.scale.setScalar(0.68 + state.wRing * 0.65 + state.wSphere * 0.15);
    secondaryRing.rotation.x = 0.68 + elapsed * (0.6 + state.wRing * 2.2);
    secondaryRing.rotation.y = -elapsed * (0.85 + state.wRing * 3.1);

    vortexRingMat.uniforms.uTime.value = elapsed;
    vortexRingMat.uniforms.uOpacity.value = 0.34 + state.wRing * 0.58 + state.wBlade * 0.22 + burstCurve * 0.35;

    // 6 柄晶透旋转水刃环实时凝结展翼与高速公转
    bladeRig.rotation.y = elapsed * (0.9 + state.wBlade * 4.4);
    bladeRig.rotation.z = Math.sin(elapsed * 1.6) * 0.14 * state.wBlade;
    for (let i = 0; i < waterBlades.length; i++) {
      const wb = waterBlades[i];
      const ang = (i / 6) * Math.PI * 2;
      const rad = 0.35 + state.wBlade * 1.25 + burstCurve * 0.28;
      wb.pivot.position.set(Math.cos(ang) * rad, Math.sin(elapsed * 3.2 + i) * 0.1 * state.wBlade, Math.sin(ang) * rad);
      wb.pivot.rotation.y = -ang;
      const bScale = Math.max(0.01, state.wBlade * 1.05 + burstCurve * 0.18);
      wb.blade.scale.setScalar(bScale);
      wb.blade.rotation.x = 0.26 * state.wBlade;
    }
    bladeMat.emissiveIntensity = 0.65 + state.wBlade * 0.95 + state.gridActivation * 0.45;

    // 36 颗折射彩虹光珠螺旋爆发与三态轨道编舞
    for (let i = 0; i < DROPLET_COUNT; i++) {
      const ds = dropletSeeds[i];
      const spin = elapsed * ds.speed * (0.9 + state.wRing * 2.6 + state.wBlade * 3.1);
      const a = ds.angle + spin + burstCurve * 1.8 * ds.burstDir;
      const baseR = state.wSphere * 1.08 + state.wRing * (1.58 + Math.sin(ds.angle * 3 + elapsed * 3) * 0.26)
                  + state.wBlade * (1.78 + (i % 2) * 0.28);
      const rad = baseR + burstCurve * (0.95 + (i % 5) * 0.26);
      const elev = ds.elev * (state.wSphere * 1.4 + state.wRing * 0.35 + state.wBlade * 0.65)
                 + Math.sin(elapsed * 2.4 + ds.angle * 2) * 0.14
                 + burstCurve * Math.sin(ds.angle * 2.5) * 0.65;
      dropletDummy.position.set(Math.cos(a) * rad, elev, Math.sin(a) * rad);
      const sc = ds.size * (0.85 + burstCurve * 0.65 + state.wRing * 0.2);
      dropletDummy.scale.setScalar(sc);
      dropletDummy.updateMatrix();
      dropletMesh.setMatrixAt(i, dropletDummy.matrix);
    }
    dropletMesh.instanceMatrix.needsUpdate = true;

    // 水池涟漪水冠与光源响应
    if (state.burstTimer > 0.01) {
      const p = 1.0 - state.burstTimer;
      splashCrown.scale.setScalar(0.55 + p * 1.85);
      splashCrownMat.opacity = (1.0 - p) * 0.78;
    } else {
      splashCrownMat.opacity = 0;
    }
    poolWater.update(elapsed, env);
    sphereLight.intensity = 2.8 + night * 0.8 + state.gridActivation * 1.6 + burstCurve * 2.4 + state.forkResonance * 1.2;
    sphereHaloMat.opacity = 0.45 + state.gridActivation * 0.28 + burstCurve * 0.32;
    poolRuneBandMat.emissiveIntensity = 0.65 + state.gridActivation * 1.15 + burstCurve * 0.75 + Math.sin(elapsed * 2.6) * 0.14;
    conduitFlowMat.uniforms.uTime.value = elapsed;
    conduitFlowMat.uniforms.uBoost.value = 0.58 + state.gridActivation * 0.42 + burstCurve * 0.55 + state.forkResonance * 0.3;
    hydroCrown.rotation.y = elapsed * (0.42 + state.wRing * 0.85 + state.wBlade * 1.2);
    for (let i = 0; i < poolRuneMats.length; i++) {
      poolRuneMats[i].emissiveIntensity = 0.75 + state.gridActivation * 1.2 + Math.sin(elapsed * 3.0 + i * 0.78) * 0.28;
    }

    // 5. 沿墙导水槽水流 Shader、黄铜狮首水柱与蓝晶簇
    aqueductWaterMat.uniforms.uTime.value = elapsed;
    aqueductWaterMat.uniforms.uNight.value = night;
    aqueductWaterMat.uniforms.uDusk.value = dusk;
    aqueductWaterMat.uniforms.uGridBoost.value = state.gridActivation;

    for (let i = 0; i < spoutStreams.length; i++) {
      const surge = 1.0 + state.aqueductSplashTimer * 0.45 + Math.sin(elapsed * 9.5 + i * 1.7) * 0.08;
      spoutStreams[i].scale.set(surge, 1.0, surge);
    }
    for (let i = 0; i < aqueductCrystals.length; i++) {
      aqueductCrystals[i].mat.emissiveIntensity = 0.52 + state.gridActivation * 0.85 + Math.sin(elapsed * 2.4 + i) * 0.15;
    }
    for (let i = 0; i < frostCrystalsRight.length; i++) {
      frostCrystalsRight[i].mat.emissiveIntensity = 0.58 + night * 0.45 + Math.sin(elapsed * 2.1 + i * 1.5) * 0.14;
    }

    // 微交互④ 导水槽水花抛射粒子
    if (state.aqueductSplashTimer > 0) {
      state.aqueductSplashTimer = Math.max(0, state.aqueductSplashTimer - dt * 1.05);
      const t = 1.0 - state.aqueductSplashTimer;
      splashMat.opacity = Math.sin(state.aqueductSplashTimer * Math.PI) * 0.92;
      for (let i = 0; i < SPLASH_COUNT; i++) {
        const sd = splashData[i];
        const y = Math.max(0, sd.vy * t - 2.35 * t * t);
        splashDummy.position.set(sd.vx * t, y, sd.vz * t);
        splashDummy.scale.setScalar(sd.scale * (1.0 - t * 0.45));
        splashDummy.updateMatrix();
        splashInst.setMatrixAt(i, splashDummy.matrix);
      }
      splashInst.instanceMatrix.needsUpdate = true;
    } else {
      splashMat.opacity = 0;
    }

    // 6. 微交互③ 诺艾儿草稿本翻页动画与智慧金蓝光尘
    if (state.notebookAnim > 0) {
      state.notebookAnim = Math.max(0, state.notebookAnim - dt * 0.55);
      const p = 1.0 - state.notebookAnim;
      // 前半程流畅翻页，后半程轻盈回落
      flipPivot.rotation.z = Math.sin(Math.min(1, p * 1.6) * Math.PI) * 2.65;
      paperweightMat.emissiveIntensity = 0.52 + Math.sin(state.notebookAnim * Math.PI) * 1.3;
      wisdomMat.opacity = Math.sin(state.notebookAnim * Math.PI) * 0.88;
      for (let i = 0; i < WISDOM_COUNT; i++) {
        const wd = wisdomData[i];
        wisdomDummy.position.set(
          wd.ox + Math.sin(elapsed * 2.8 + wd.phase) * 0.14,
          p * 1.75 * wd.speed,
          wd.oz + Math.cos(elapsed * 2.3 + wd.phase) * 0.1
        );
        wisdomDummy.rotation.set(elapsed * 2 + wd.phase, elapsed * 2.6, 0);
        wisdomDummy.scale.setScalar(0.75 + Math.sin(p * Math.PI) * 0.65);
        wisdomDummy.updateMatrix();
        wisdomInst.setMatrixAt(i, wisdomDummy.matrix);
      }
      wisdomInst.instanceMatrix.needsUpdate = true;
    } else {
      flipPivot.rotation.z = 0.04 + Math.sin(elapsed * 1.4) * 0.025;
      wisdomMat.opacity = 0;
    }

    // 7. 微交互⑤ 安娜·贝尔导师音叉振动 + 全厅实验玻璃瓶共鸣光晕
    if (state.forkResonance > 0) {
      state.forkResonance = Math.max(0, state.forkResonance - dt * 0.42);
      const t = 1.0 - state.forkResonance;
      // 敲击小锤先挥击后回弹
      malletPivot.rotation.z = t < 0.16 ? -Math.sin((t / 0.16) * Math.PI) * 0.72 : 0;
      const vib = Math.sin(elapsed * 64.0) * 0.032 * state.forkResonance;
      prongL.position.x = -0.11 - vib;
      prongR.position.x = 0.11 + vib;

      for (let i = 0; i < sonicRings.length; i++) {
        const sr = sonicRings[i];
        const rp = (t * 1.45 - sr.offset);
        if (rp > 0 && rp < 1) {
          sr.mesh.scale.setScalar(0.5 + rp * 5.2);
          sr.mat.opacity = (1.0 - rp) * 0.72;
        } else {
          sr.mat.opacity = 0;
        }
      }
    } else {
      malletPivot.rotation.z = 0;
      prongL.position.x = -0.11;
      prongR.position.x = 0.11;
      for (let i = 0; i < sonicRings.length; i++) sonicRings[i].mat.opacity = 0;
    }

    // 阶梯课桌所有玻璃烧杯/量筒液体共鸣发光
    for (let i = 0; i < resonantFlaskMats.length; i++) {
      const rf = resonantFlaskMats[i];
      const pulse = Math.sin(elapsed * 6.5 + rf.phase) * 0.5 + 0.5;
      rf.mat.emissiveIntensity = 0.38 + state.gridActivation * 0.55 + state.forkResonance * (0.95 + pulse * 1.15);
    }

    // 8. 地面窗影水波焦散 & 空气光尘昼夜色彩联动
    causticsMat.uniforms.uTime.value = elapsed;
    causticsMat.uniforms.uOpacity.value = 0.14 + sun * 0.15 + dusk * 0.12 + night * 0.08 + state.gridActivation * 0.12 + flash * 0.18;
    const cCol = dusk > 0.45 ? 0xf6b98e : night > 0.5 ? 0x7dd3fc : 0xbbe8ff;
    causticsMat.uniforms.uColor.value.setHex(cCol);

    moteMat.opacity = 0.34 + sun * 0.2 + night * 0.24 + state.gridActivation * 0.24;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const md = moteData[i];
      const yy = ((md.y + elapsed * md.spd) % 7.4) + 0.45;
      moteDummy.position.set(
        md.x + Math.sin(elapsed * (0.7 + wind * 0.4) + md.phase) * 0.35,
        yy,
        md.z + Math.cos(elapsed * 0.6 + md.phase) * 0.25
      );
      const pulseSc = md.scale * (0.72 + 0.28 * Math.sin(elapsed * 2.8 + md.phase));
      moteDummy.scale.setScalar(pulseSc);
      moteDummy.updateMatrix();
      moteInst.setMatrixAt(i, moteDummy.matrix);
    }
    moteInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < updateList.length; i++) {
      updateList[i](dt, elapsed, env);
    }
  }

  function dispose() {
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
global.__WORLD3D_SCENES__["water_class"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["water_class"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/water_class/far.js
 * Squad S6 远景层精修 — 圣阿斯拉 · 水系魔导教室（water_class）
 *
 * 严格零 import 约束：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R1 + R7）：
 * 1. 无损探测 water_class.js 既有实体后墙、6 扇哥特彩窗、中央玫瑰圆窗与不透明穹顶壳：
 *    - 后墙精准开孔（6 扇 2.75×6.3m 哥特高窗 + 中央玫瑰圆窗 + 4 处上檐弧形高窗采光券），
 *      保留 1:1 无缝 UV 与深石窗洞内壁/外棂；
 *    - 彩窗与玫瑰窗可逆调整为清透半透琉璃，既保留钴蓝/冰霜彩窗韵味又清晰透出窗外水庭全景；
 *    - 不透明穹顶壳可逆升级为高起拱（y >= 8.70，绝不遮挡高窗与玫瑰窗）水波焦散琉璃采光穹顶；
 *    - dispose() 时通过 restorers 100% 还原基底所有可见性与材质属性。
 * 2. 挂载 assets/world3d/backdrops/water_class_far.webp 微弧全景画幅（fallbackType: 'academy'），
 *    全弧严格位于 z <= -11.81（后墙外侧零穿墙），高度与 Y 偏移精准对齐窗洞与穹顶，
 *    使窗外琉璃水庭瀑布、雪尖塔与蔚蓝水波穹顶在 hero 与 far 机位均清晰可赏。
 * 3. 窗外 3D 立体视差层：雪瓷水庭观景栏杆、反射水镜倒影池、冬日雪松/霜花树影（严禁亮粉）、
 *    上升水雾与水蓝×香槟金折射极光带，以及斜射入室的多层体积折射光尘（H.createSunbeamDustMotes）。
 */

const BACK_WALL_Z = -10.9;
const BACK_WALL_FRONT_Z = -10.62;

// 与 water_class.js 中 6 扇高耸蓝白哥特彩窗精确对齐（y = 5.25, w = 2.75, h = 6.3 => y ∈ [2.10, 8.40]）
const BACK_GOTHIC_WINDOWS = [
  { x: -21.2, y: 5.25, w: 2.75, h: 6.3, theme: 'frost', az: 0.14, main: false },
  { x: -13.2, y: 5.25, w: 2.75, h: 6.3, theme: 'frost', az: 0.16, main: true },
  { x: -8.4, y: 5.25, w: 2.75, h: 6.3, theme: 'cobalt', az: 0.1, main: true },
  { x: 8.4, y: 5.25, w: 2.75, h: 6.3, theme: 'cobalt', az: -0.1, main: true },
  { x: 13.2, y: 5.25, w: 2.75, h: 6.3, theme: 'frost', az: -0.16, main: true },
  { x: 21.2, y: 5.25, w: 2.75, h: 6.3, theme: 'cobalt', az: -0.14, main: false },
];

// 上檐（backCornice y=8.65 之上）四扇弧形琉璃高窗采光券，令 far 仰视机位直通蔚蓝水庭穹顶
const UPPER_LUNETTES = [
  { x: -13.2, y0: 8.98, halfW: 1.24, archR: 1.24 },
  { x: -8.4, y0: 8.98, halfW: 1.24, archR: 1.24 },
  { x: 8.4, y0: 8.98, halfW: 1.24, archR: 1.24 },
  { x: 13.2, y0: 8.98, halfW: 1.24, archR: 1.24 },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'water_class_layer_far';

  // 记录对基底 built.group 的全部可逆修改，dispose() 时逆序 100% 还原
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prevVisible;
    });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // =========================================================================
  // 1. 探测 water_class.js 既有后墙、高窗玻璃、中央玫瑰窗与穹顶壳体
  // =========================================================================
  const found = {
    backWall: null,
    vaultShell: null,
    topCap: null,
    gothicPanes: [],
    rosePane: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 实体后墙 BoxGeometry(55, 12.2, 0.6) at (0, 6.1, -10.9)
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 55) < 0.2 &&
        Math.abs((params.height || 0) - 12.2) < 0.2 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.35
      ) {
        found.backWall = obj;
        return;
      }

      // 哥特弧形穹顶壳 CylinderGeometry(11.4, 11.4, 55, ...) at (0, 0.35, -1.5)
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((params.radiusTop || 0) - 11.4) < 0.2 &&
        Math.abs((params.height || 0) - 55) < 0.5 &&
        Math.abs(tmpWorld.y - 0.35) < 0.3
      ) {
        found.vaultShell = obj;
        return;
      }

      // 顶部平封背板 PlaneGeometry(56, 22) at (0, 11.78, -1.2)
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 56) < 0.5 &&
        Math.abs((params.height || 0) - 22) < 0.5 &&
        Math.abs(tmpWorld.y - 11.78) < 0.3
      ) {
        found.topCap = obj;
        return;
      }

      // 6 扇哥特彩窗玻璃 PlaneGeometry(2.75, 6.3) at y=5.25, z=-10.52
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.75) < 0.15 &&
        Math.abs((params.height || 0) - 6.3) < 0.2 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpWorld.z - (-10.52)) < 0.35
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      // 后墙中央玫瑰圆窗 CircleGeometry(1.02, 36) at (0, 7.92, -10.38)
      if (
        gType === 'CircleGeometry' &&
        Math.abs((params.radius || 0) - 1.02) < 0.1 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpWorld.y - 7.92) < 0.3 &&
        Math.abs(tmpWorld.z - (-10.38)) < 0.35
      ) {
        found.rosePane = obj;
      }
    });
  }

  // 共享深窗洞与琉璃穹顶材质（全部纳入 tracker 管理）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce7f5,
    bumpMap: ashlarBump,
    bumpScale: 0.026,
    roughnessMap: ashlarRough,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));

  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4c271,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const lunetteGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbbe8ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.24,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  // 1a. 无损替换实体后墙为精准开孔石墙（6 扇高窗 + 中央玫瑰窗 + 4 扇上檐琉璃采光券）
  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallMinX = -27.5;
    const wallW = 55.0;
    const wallMinY = 0.0;
    const wallH = 12.2;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY + wallH);
    wallShape.lineTo(wallMinX, wallMinY + wallH);
    wallShape.closePath();

    const revealDepth = 0.64;
    const revealCenterZ = BACK_WALL_Z - 0.02;
    const revealThick = 0.09;

    // 6 扇主/副哥特高窗尖拱开孔（与 near.js 斜角尖拱窗框内缘严丝合缝）+ 深砌窗洞内壁 + 双层细石棂
    for (let i = 0; i < BACK_GOTHIC_WINDOWS.length; i++) {
      const ws = BACK_GOTHIC_WINDOWS[i];
      // 内缩 0.045m 隐藏于哥特尖拱石框内缘，杜绝任何矩形露角或侧视角缝隙
      const x0 = ws.x - ws.w * 0.5 + 0.045;
      const x1 = ws.x + ws.w * 0.5 - 0.045;
      const y0 = ws.y - ws.h * 0.5 + 0.045;
      const springY = 2.06 + 6.42 * 0.68; // 与 near.js winArch (y=2.06, h=6.42, springRatio=0.68) 同步
      const apexY = 8.26;
      const ctrlY = springY + (apexY - springY) * 0.62;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, springY);
      hole.quadraticCurveTo(x0, ctrlY, ws.x, apexY);
      hole.quadraticCurveTo(x1, ctrlY, x1, springY);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      const openW = x1 - x0;
      const straightH = springY - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, straightH + 0.1, revealDepth));
      const botGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.18, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.44, (y0 + springY) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.44, (y0 + springY) * 0.5, revealCenterZ);
      const botRev = new THREE.Mesh(botGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.44, revealCenterZ);

      // 窗洞深处哥特外石棂与香槟金横档，强化前后双层景深视差
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, apexY - y0 - 0.12, 0.08)),
        revealStoneMat
      );
      outerMullion.position.set(ws.x, (y0 + apexY) * 0.5 - 0.04, BACK_WALL_Z - 0.24);

      const transomY1 = y0 + straightH * 0.48;
      const transomY2 = springY - 0.04;
      const outerBar1 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.075)),
        revealStoneMat
      );
      outerBar1.position.set(ws.x, transomY1, BACK_WALL_Z - 0.24);
      const outerBar2 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.075)),
        revealStoneMat
      );
      outerBar2.position.set(ws.x, transomY2, BACK_WALL_Z - 0.24);
      const goldFillet = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.04, 0.026, 0.085)),
        revealGoldMat
      );
      goldFillet.position.set(ws.x, transomY2, BACK_WALL_Z - 0.21);

      group.add(leftRev, rightRev, botRev, outerMullion, outerBar1, outerBar2, goldFillet);
    }

    // 中央玫瑰圆窗开孔 (0, 7.92, r=0.96) + 深度圆石套筒
    const roseHole = new THREE.Path();
    roseHole.absarc(0, 7.92, 0.96, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    const roseBarrelGeo = tracker.geo(new THREE.CylinderGeometry(0.99, 0.99, revealDepth, 28, 1, true));
    roseBarrelGeo.rotateX(Math.PI * 0.5);
    const roseBarrel = new THREE.Mesh(roseBarrelGeo, revealStoneMat);
    roseBarrel.position.set(0, 7.92, revealCenterZ);
    const roseOuterRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.98, 0.055, 8, 28)), revealGoldMat);
    roseOuterRim.position.set(0, 7.92, BACK_WALL_Z - 0.26);
    group.add(roseBarrel, roseOuterRim);

    // 上檐 4 扇弧形琉璃高窗采光券（y = 8.98..10.22），打通高挑琉璃穹顶外景视野
    for (let i = 0; i < UPPER_LUNETTES.length; i++) {
      const lu = UPPER_LUNETTES[i];
      const lHole = new THREE.Path();
      lHole.moveTo(lu.x - lu.halfW, lu.y0);
      lHole.absarc(lu.x, lu.y0, lu.archR, Math.PI, 0, true);
      lHole.lineTo(lu.x - lu.halfW, lu.y0);
      lHole.closePath();
      wallShape.holes.push(lHole);

      // 拱券石框与微光琉璃膜
      const archRim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(lu.archR + 0.04, 0.085, 8, 24, Math.PI)),
        revealStoneMat
      );
      archRim.position.set(lu.x, lu.y0, BACK_WALL_FRONT_Z + 0.05);
      const archGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(lu.archR - 0.04, 0.025, 6, 24, Math.PI)),
        revealGoldMat
      );
      archGold.position.set(lu.x, lu.y0, BACK_WALL_FRONT_Z + 0.07);
      const lGlass = new THREE.Mesh(
        tracker.geo(new THREE.CircleGeometry(lu.archR, 20, 0, Math.PI)),
        lunetteGlassMat
      );
      lGlass.position.set(lu.x, lu.y0, BACK_WALL_FRONT_Z - 0.04);
      // 三道放射窗肋
      for (let s = 1; s <= 3; s++) {
        const ang = (s / 4) * Math.PI;
        const spoke = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.042, lu.archR * 0.98, 0.08)),
          revealStoneMat
        );
        spoke.position.set(
          lu.x + Math.cos(ang) * (lu.archR * 0.49),
          lu.y0 + Math.sin(ang) * (lu.archR * 0.49),
          BACK_WALL_FRONT_Z + 0.02
        );
        spoke.rotation.z = ang - Math.PI * 0.5;
        group.add(spoke);
      }
      group.add(archRim, archGold, lGlass);
    }

    const perfWallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 20));
    remapWallUv(perfWallGeo, wallMinX, wallW, wallMinY, wallH);
    // 复用基底后墙原材质（绝不交给 tracker.mat，避免提前销毁 water_class.js 的共享材质）
    const perfWallMesh = new THREE.Mesh(perfWallGeo, found.backWall.material);
    perfWallMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    perfWallMesh.receiveShadow = true;
    group.add(perfWallMesh);
  }

  // 1b. 将 6 扇彩窗与中央玫瑰窗可逆调为半透晶璃质感，清晰透出窗外琉璃水庭与瀑布远景
  const translucentGlassMats = [];
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const mat = found.gothicPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.24;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentGlassMats.push({ mat, baseOp: 0.24 });
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }
  if (found.rosePane && found.rosePane.material) {
    const rMat = found.rosePane.material;
    const prev = {
      transparent: rMat.transparent,
      opacity: rMat.opacity,
      depthWrite: rMat.depthWrite,
    };
    rMat.transparent = true;
    rMat.opacity = 0.4;
    rMat.depthWrite = false;
    rMat.needsUpdate = true;
    translucentGlassMats.push({ mat: rMat, baseOp: 0.4 });
    restorers.push(() => {
      rMat.transparent = prev.transparent;
      rMat.opacity = prev.opacity;
      rMat.depthWrite = prev.depthWrite;
      rMat.needsUpdate = true;
    });
  }

  // 1c. 可逆替换不透明灰蓝穹顶壳为水系琉璃采光穹顶（起拱线抬升至 y >= 8.70，100% 释放高窗与玫瑰窗上部）
  const vaultSkylightMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    uniforms: {
      uTime: { value: 0 },
      uSkyTop: { value: new THREE.Color(0x0d6fa8) },
      uSkyEdge: { value: new THREE.Color(0x6ad4f8) },
      uCausticCol: { value: new THREE.Color(0xdcf7ff) },
      uOpacity: { value: 0.52 },
      uLightning: { value: 0.0 },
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
      uniform vec3 uSkyTop;
      uniform vec3 uSkyEdge;
      uniform vec3 uCausticCol;
      uniform float uOpacity;
      uniform float uLightning;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        // 琉璃穹顶流动水波焦散折射网络（与 water_class_far.webp 穹顶风格统一）
        vec2 p = vWorldPos.xz * 0.24;
        float w1 = sin(p.x * 3.1 + uTime * 0.42 + sin(p.y * 2.5 - uTime * 0.34));
        float w2 = cos(p.y * 3.4 - uTime * 0.38 + cos(p.x * 2.6 + uTime * 0.29));
        float caustic = pow(max(0.0, 1.0 - abs(w1 + w2) * 0.48), 3.2);

        // 精细窗格菱纹线脚（淡金/雪白玻璃肋影）
        vec2 grid = abs(fract(vec2(vWorldPos.x * 0.35, vWorldPos.z * 0.42)) - 0.5);
        float muntin = smoothstep(0.455, 0.495, max(grid.x, grid.y));

        float zenith = smoothstep(8.7, 11.9, vWorldPos.y);
        vec3 col = mix(uSkyEdge, uSkyTop, zenith * 0.72);
        col += uCausticCol * caustic * 0.52;
        col = mix(col, vec3(0.92, 0.96, 1.0), muntin * 0.42);
        col += vec3(0.85, 0.94, 1.0) * uLightning * 0.55;

        float alpha = clamp(uOpacity + caustic * 0.18 + muntin * 0.22, 0.28, 0.86);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const skyZenithMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x3895d3,
    side: THREE.DoubleSide,
  }));

  if (found.vaultShell) {
    hideTemporarily(found.vaultShell);
    if (found.topCap) hideTemporarily(found.topCap);

    // 精确拱跨几何：R = 20.42m、圆心 y = -7.82、z = -1.5，theta ∈ [PI/2 - 0.463, PI/2 + 0.463]：
    // - 后缘严丝合缝落于 (z = -10.62, y = 10.45)，严格高于 6 扇高窗、玫瑰窗与 4 扇上檐采光券；
    // - 穹顶冠顶 y = 12.60，稳居既有 7 道哥特石肋与纵脊梁 (y = 11.52) 之上零穿模；
    // - 前缘落于 (z = +7.62, y = 10.45)，完整覆盖前景石拱廊顶部零露缝。
    const vaultR = 20.42;
    const vaultCy = -7.82;
    const halfArc = 0.463;
    const crystalVaultGeo = tracker.geo(
      new THREE.CylinderGeometry(vaultR, vaultR, 55, 28, 1, true, Math.PI * 0.5 - halfArc, halfArc * 2)
    );
    const crystalVault = new THREE.Mesh(crystalVaultGeo, vaultSkylightMat);
    crystalVault.rotation.z = Math.PI * 0.5;
    crystalVault.position.set(0, vaultCy, -1.5);
    group.add(crystalVault);

    // 穹顶纵向 4 道雪瓷金边采光桁条（与既有 7 道横向石肋构成玻璃花房穹顶骨架）
    const purlinOffsets = [-0.34, -0.16, 0.16, 0.34];
    const purlinGeo = tracker.geo(new THREE.BoxGeometry(54.5, 0.16, 0.18));
    const purlinGoldGeo = tracker.geo(new THREE.BoxGeometry(54.5, 0.04, 0.22));
    for (let i = 0; i < purlinOffsets.length; i++) {
      const th = Math.PI * 0.5 + purlinOffsets[i];
      const py = vaultCy + (vaultR - 0.12) * Math.sin(th);
      const pz = -1.5 + (vaultR - 0.12) * Math.cos(th);
      const beam = new THREE.Mesh(purlinGeo, revealStoneMat);
      beam.position.set(0, py, pz);
      beam.rotation.x = th - Math.PI * 0.5;
      const gStrip = new THREE.Mesh(purlinGoldGeo, revealGoldMat);
      gStrip.position.set(0, py - 0.06, pz);
      gStrip.rotation.x = th - Math.PI * 0.5;
      group.add(beam, gStrip);
    }

    // 高空天顶背罩（y = 13.8），杜绝任何极端仰角穿帮露黑
    const skyCap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(78, 36)), skyZenithMat);
    skyCap.rotation.x = Math.PI * 0.5;
    skyCap.position.set(0, 13.8, -4.5);
    group.add(skyCap);
  }

  // =========================================================================
  // 2. 窗外琉璃水庭全景弧幕（assets/world3d/backdrops/water_class_far.webp）
  //    几何校核：width=84, curveRadius=118 => thetaMax=0.3559 rad =>
  //    deltaZ = (1 - cos(0.3559))*118 = 7.39m；中心置于 z = -19.2 =>
  //    弧端最前处 z = -11.81 < BACK_WALL_Z - 0.6 (-11.5)，全幅零穿墙、零漏边。
  //    Y 高度校核：height=24, centerY=7.2 => y ∈ [-4.8, +19.2]，
  //    水庭湖面与瀑布(v=0.41..0.68) 精准对齐 y = 5.0..11.5m，在 hero 与 far 机位皆清晰可赏！
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/water_class_far.webp',
    fallbackType: 'academy',
    width: 84,
    height: 24,
    curveRadius: 118,
    fog: true,
    opacity: 1.0,
    tint: 0xf6fbff,
    edgeFade: false,
    emissiveIntensity: 0.64,
    parallax: 0.12,
    segsX: 44,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 7.2, -19.2);
  group.add(backdrop.group);

  // =========================================================================
  // 3. 窗外中远景 3D 立体水庭景深层（z ∈ [-16.2, -12.4]，高度严格低于高窗中线，赋予真实 HD-2D 视差）
  // =========================================================================
  const extCourtyard = new THREE.Group();
  extCourtyard.name = 'water_class_exterior_courtyard_far';

  const extMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3eefb,
    roughness: 0.44,
    metalness: 0.08,
  }));
  const extGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5c574,
    roughness: 0.3,
    metalness: 0.85,
  }));
  const extLampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe8a8,
  }));

  // 3a. 窗外雪瓷水庭观景露台与雕花石栏（z = -12.85，紧贴窗外不遮挡瀑布主体）
  const extDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(50, 0.36, 2.2)), extMarbleMat);
  extDeck.position.set(0, 1.52, -12.45);
  const railCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(49.5, 0.14, 0.24)), extMarbleMat);
  railCap.position.set(0, 2.62, -13.15);
  const railBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(49.5, 0.18, 0.26)), extMarbleMat);
  railBase.position.set(0, 1.76, -13.15);
  extCourtyard.add(extDeck, railCap, railBase);

  // InstancedMesh 批量排布露台雪瓷细柱（单 Draw Call）
  const balXs = [];
  for (let bx = -23.2; bx <= 23.21; bx += 0.86) balXs.push(bx);
  const balGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.064, 0.78, 7));
  const balInst = new THREE.InstancedMesh(balGeo, extMarbleMat, balXs.length);
  const balDummy = new THREE.Object3D();
  for (let i = 0; i < balXs.length; i++) {
    balDummy.position.set(balXs[i], 2.2, -13.15);
    balDummy.updateMatrix();
    balInst.setMatrixAt(i, balDummy.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  extCourtyard.add(balInst);

  // 露台石墩与柔和暖金水晶庭灯（窗外冷蓝水庭中的温暖远景点缀）
  const extLampHalos = [];
  const pierXs = [-21.2, -15.8, -10.8, -5.8, 5.8, 10.8, 15.8, 21.2];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.38, 1.25, 0.38));
  const orbGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 1));
  const finRingGeo = tracker.geo(new THREE.TorusGeometry(0.19, 0.025, 6, 14));
  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    const pMesh = new THREE.Mesh(pierGeo, extMarbleMat);
    pMesh.position.set(px, 2.26, -13.15);
    const ring = new THREE.Mesh(finRingGeo, extGoldMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(px, 2.9, -13.15);
    const orb = new THREE.Mesh(orbGeo, extLampCoreMat);
    orb.position.set(px, 3.08, -13.15);
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xffe09a,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.set(px, 3.1, -13.1);
    halo.scale.set(1.9, 1.9, 1);
    extLampHalos.push(hMat);
    extCourtyard.add(pMesh, ring, orb, halo);
  }

  // 3b. 窗外琉璃水庭反射水镜水面（z = -15.3, y = 1.65，粼粼水波倒映学院塔尖）
  const extPoolMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWaterDeep: { value: new THREE.Color(0x0c4c82) },
      uWaterLight: { value: new THREE.Color(0x7be0ff) },
      uGlint: { value: 0.65 },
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
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterLight;
      uniform float uGlint;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.x * 38.0 + uTime * 1.6 + sin(vUv.y * 16.0 - uTime * 1.1));
        float w2 = cos(vUv.x * 54.0 - uTime * 2.1 + vUv.y * 22.0);
        float shimmer = pow(max(0.0, (w1 * 0.5 + w2 * 0.5) * 0.5 + 0.5), 3.0);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                       * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
        vec3 col = mix(uWaterDeep, uWaterLight, 0.38 + shimmer * 0.62);
        col += vec3(0.85, 0.97, 1.0) * shimmer * uGlint;
        gl_FragColor = vec4(col, edgeFade * 0.78);
      }
    `,
  }));
  const extPoolGeo = tracker.geo(new THREE.PlaneGeometry(54, 4.4));
  extPoolGeo.rotateX(-Math.PI * 0.5);
  const extPool = new THREE.Mesh(extPoolGeo, extPoolMat);
  extPool.position.set(0, 1.68, -15.35);
  extCourtyard.add(extPool);

  // 3c. 窗外冬日雪松与霜白花枝剪影（使用高精 createLayeredFoliageCluster，严守雪瓷冷调配色，避让窗心主景）
  const extFoliage = [];
  const extTreeSpecs = [
    { x: -16.8, y: 2.2, z: -14.6, variant: 'canopy', style: 'snowPine', w: 3.4, h: 3.8, col: 0xdff2ff, seed: 41 },
    { x: -10.8, y: 2.0, z: -14.8, variant: 'bush', style: 'frostBloom', w: 2.4, h: 2.0, col: 0xeaf6ff, seed: 53 },
    { x: 10.8, y: 2.0, z: -14.8, variant: 'bush', style: 'frostBloom', w: 2.4, h: 2.0, col: 0xeaf6ff, seed: 67 },
    { x: 16.8, y: 2.2, z: -14.6, variant: 'canopy', style: 'snowPine', w: 3.4, h: 3.8, col: 0xdff2ff, seed: 79 },
  ];
  for (let i = 0; i < extTreeSpecs.length; i++) {
    const ts = extTreeSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: ts.variant,
      style: ts.style,
      width: ts.w,
      height: ts.h,
      depth: 1.8,
      layers: isSoftware ? 4 : 6,
      color: ts.col,
      swayAmp: 0.032,
      withShadow: false,
      seed: ts.seed,
    });
    cl.position.set(ts.x, ts.y, ts.z);
    extCourtyard.add(cl);
    extFoliage.push(cl);
  }
  group.add(extCourtyard);

  // =========================================================================
  // 4. 窗外琉璃水庭薄雾 & 水蓝极光折射光带（z = -15.9，柔和动态折射呼应昼夜与雷电）
  // =========================================================================
  const aquaAuroraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x9be2ff) },
      uAuroraA: { value: new THREE.Color(0x38bdf8) },
      uAuroraB: { value: new THREE.Color(0xffe9a8) },
      uMistAlpha: { value: 0.16 },
      uAuroraAlpha: { value: 0.22 },
      uLightning: { value: 0.0 },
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
      uniform vec3 uMistColor;
      uniform vec3 uAuroraA;
      uniform vec3 uAuroraB;
      uniform float uMistAlpha;
      uniform float uAuroraAlpha;
      uniform float uLightning;
      varying vec2 vUv;

      void main() {
        // 下半水庭蒸腾清雾
        float mistWave = 0.65 + 0.35 * sin(vUv.x * 14.0 + uTime * 0.45 + sin(vUv.y * 6.0 - uTime * 0.25));
        float mistBand = smoothstep(0.58, 0.08, vUv.y) * smoothstep(0.0, 0.12, vUv.y) * mistWave;

        // 上半水蓝×香槟金折射极光光带
        float ribbon1 = exp(-pow((vUv.y - 0.72 - sin(vUv.x * 6.5 + uTime * 0.36) * 0.085) * 9.5, 2.0));
        float ribbon2 = exp(-pow((vUv.y - 0.56 - cos(vUv.x * 8.2 - uTime * 0.42) * 0.065) * 11.0, 2.0));
        float shimmer = 0.65 + 0.35 * sin(vUv.x * 26.0 - uTime * 1.15);

        vec3 col = uMistColor * mistBand * uMistAlpha
                 + mix(uAuroraA, uAuroraB, ribbon2 * 0.58 + 0.18) * (ribbon1 * 0.72 + ribbon2 * 0.52) * shimmer * uAuroraAlpha;
        col += vec3(0.75, 0.92, 1.0) * uLightning * 0.45;

        float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float alpha = clamp((mistBand * uMistAlpha + (ribbon1 + ribbon2) * shimmer * uAuroraAlpha + uLightning * 0.25) * edgeX, 0.0, 0.78);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const aquaAuroraPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(66, 15.5)), aquaAuroraMat);
  aquaAuroraPlane.position.set(0, 7.6, -15.95);
  group.add(aquaAuroraPlane);

  // =========================================================================
  // 5. R7 沿高窗与玫瑰穹顶斜射的水蓝×香槟金体积折射光尘（H.createSunbeamDustMotes）
  // =========================================================================
  const moteHandles = [];
  const densityScale = isSoftware ? 0.65 : 1.0;

  // 5a. 4 扇主哥特高窗斜射入室的体积折射光尘束
  for (let i = 0; i < BACK_GOTHIC_WINDOWS.length; i++) {
    const ws = BACK_GOTHIC_WINDOWS[i];
    if (!ws.main) continue;
    const colors = ws.theme === 'frost'
      ? [0xbae6fd, 0xe0f2fe, 0xffe9a8, 0x7dd3fc]
      : [0x7dd3fc, 0xfff3cc, 0xbae6fd, 0xc7e6ff];
    const bm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(48 * densityScale),
      width: ws.w * 1.18,
      height: 6.2,
      depth: 3.8,
      colors,
      size: 22,
      opacity: 0.64,
      speed: 0.25,
      seed: 401 + i * 37,
    });
    bm.group.position.set(ws.x + Math.sin(ws.az) * 1.6, 4.65, -7.85);
    bm.group.rotation.set(0.42, 0, ws.az);
    group.add(bm.group);
    moteHandles.push({ handle: bm, baseOpacity: 0.64, kind: 'interior' });
  }

  // 5b. 中央玫瑰圆窗倾泻至悬浮水球池上方的折射星尘柱
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(52 * densityScale),
    width: 3.4,
    height: 5.8,
    depth: 3.6,
    colors: [0xffe9a8, 0xfff8e6, 0x7dd3fc, 0xbae6fd],
    size: 24,
    opacity: 0.68,
    speed: 0.22,
    seed: 613,
  });
  roseMotes.group.position.set(0, 5.45, -7.35);
  roseMotes.group.rotation.set(0.38, 0, 0);
  group.add(roseMotes.group);
  moteHandles.push({ handle: roseMotes, baseOpacity: 0.68, kind: 'interior' });

  // 5c. 窗外琉璃水庭轻盈漂浮的水雾星露微光粒子（z = -14.3，严格窗外）
  const extDewMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(96 * densityScale),
    width: 48,
    height: 9.2,
    depth: 3.2,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff5d6, 0xbae6fd],
    size: 26,
    opacity: 0.66,
    speed: 0.18,
    seed: 733,
  });
  extDewMotes.group.position.set(0, 6.4, -14.3);
  group.add(extDewMotes.group);
  moteHandles.push({ handle: extDewMotes, baseOpacity: 0.66, kind: 'exterior' });

  // 5d. 窗洞与玫瑰窗折射柔光晕精灵（零额外 PointLight）
  const winGlows = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  for (let i = 0; i < BACK_GOTHIC_WINDOWS.length; i++) {
    const ws = BACK_GOTHIC_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: ws.theme === 'frost' ? 0xc8f0ff : 0x93d5fd,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y + 0.2, BACK_WALL_FRONT_Z - 0.18);
    sp.scale.set(ws.w * 2.1, ws.h * 1.28, 1);
    group.add(sp);
    winGlows.push({ mat: spMat, phase: i * 1.15 });
  }
  const roseGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xdff4ff,
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const roseGlow = new THREE.Sprite(roseGlowMat);
  roseGlow.position.set(0, 7.92, BACK_WALL_FRONT_Z - 0.12);
  roseGlow.scale.set(4.2, 4.2, 1);
  group.add(roseGlow);
  winGlows.push({ mat: roseGlowMat, phase: 6.4 });

  // =========================================================================
  // 6. 零 GC 预分配调色 scratch 与帧更新（dawn / dusk / night / storm-lightning 全响应）
  // =========================================================================
  const colSkyTopDay = new THREE.Color(0x0d6fa8);
  const colSkyTopDusk = new THREE.Color(0x3a4288);
  const colSkyTopNight = new THREE.Color(0x0b204d);

  const colSkyEdgeDay = new THREE.Color(0x6ad4f8);
  const colSkyEdgeDusk = new THREE.Color(0xf4b68c);
  const colSkyEdgeNight = new THREE.Color(0x2864b4);

  const colZenithDay = new THREE.Color(0x47a8e0);
  const colZenithDusk = new THREE.Color(0x524c8c);
  const colZenithNight = new THREE.Color(0x0c1e42);

  const colMistDay = new THREE.Color(0x9be2ff);
  const colMistDusk = new THREE.Color(0xf6bfa0);
  const colMistNight = new THREE.Color(0x467ed4);

  const colAuroraDayA = new THREE.Color(0x38bdf8);
  const colAuroraDayB = new THREE.Color(0xffe9a8);
  const colAuroraDuskA = new THREE.Color(0x7dd3fc);
  const colAuroraDuskB = new THREE.Color(0xffbd80);
  const colAuroraNightA = new THREE.Color(0x38bdf8);
  const colAuroraNightB = new THREE.Color(0xa5f3fc);

  const colWinDay = new THREE.Color(0xc8f0ff);
  const colWinDusk = new THREE.Color(0xffd2a4);
  const colWinNight = new THREE.Color(0x7dd3fc);

  const colBackdropEm = new THREE.Color(0xeef7ff);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const t = typeof elapsed === 'number' ? elapsed : 0;
    const e = env || {};
    const sun = e.sunFactor !== undefined ? e.sunFactor : 0.85;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const lightning = e.lightningFlash || 0;

    // 6a. 窗外全景弧幕视差与昼夜亮度联动
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(t, e, camX);
    if (backdrop.material) {
      backdrop.material.emissive.copy(colBackdropEm);
      backdrop.material.emissiveIntensity =
        0.54 + sun * 0.24 + dusk * 0.16 + night * 0.12 + lightning * 0.55;
    }

    // 6b. 琉璃采光穹顶水波焦散与天顶色温同步
    vaultSkylightMat.uniforms.uTime.value = t;
    vaultSkylightMat.uniforms.uLightning.value = lightning;
    tmpCol.copy(colSkyTopDay);
    if (dusk > 0.01) tmpCol.lerp(colSkyTopDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colSkyTopNight, night * 0.85);
    vaultSkylightMat.uniforms.uSkyTop.value.copy(tmpCol);

    tmpCol.copy(colSkyEdgeDay);
    if (dusk > 0.01) tmpCol.lerp(colSkyEdgeDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colSkyEdgeNight, night * 0.82);
    vaultSkylightMat.uniforms.uSkyEdge.value.copy(tmpCol);
    vaultSkylightMat.uniforms.uOpacity.value = 0.44 + night * 0.16 + fog * 0.08;

    tmpCol.copy(colZenithDay);
    if (dusk > 0.01) tmpCol.lerp(colZenithDusk, dusk * 0.74);
    if (night > 0.01) tmpCol.lerp(colZenithNight, night * 0.88);
    skyZenithMat.color.copy(tmpCol);

    // 6c. 保持高窗与玫瑰窗轻盈半透，傍晚/星夜微抬彩璃通透光泽
    for (let i = 0; i < translucentGlassMats.length; i++) {
      const gm = translucentGlassMats[i];
      gm.mat.opacity = gm.baseOp + night * 0.08 + dusk * 0.04;
    }
    lunetteGlassMat.emissiveIntensity = 0.2 + sun * 0.18 + dusk * 0.16 + night * 0.14 + lightning * 0.5;

    // 6d. 窗外水庭倒影池、露台暖灯与冬日雪松微风摆动
    extPoolMat.uniforms.uTime.value = t;
    extPoolMat.uniforms.uGlint.value = 0.55 + sun * 0.35 + dusk * 0.2 + night * 0.25 + lightning * 0.6;

    const lampLv = 0.28 + dusk * 0.5 + night * 0.62 + fog * 0.16;
    for (let i = 0; i < extLampHalos.length; i++) {
      const fl = 0.92 + 0.08 * Math.sin(t * 4.8 + i * 1.6);
      extLampHalos[i].opacity = Math.min(0.88, lampLv * fl);
    }

    for (let i = 0; i < extFoliage.length; i++) {
      extFoliage[i].update(t + i * 0.7, e);
    }

    // 6e. 窗外水雾与水蓝极光折射光带
    aquaAuroraMat.uniforms.uTime.value = t;
    aquaAuroraMat.uniforms.uLightning.value = lightning;

    tmpCol.copy(colMistDay);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.65);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.78);
    aquaAuroraMat.uniforms.uMistColor.value.copy(tmpCol);
    aquaAuroraMat.uniforms.uMistAlpha.value = 0.14 + fog * 0.24 + dusk * 0.06 + night * 0.08;

    tmpCol.copy(colAuroraDayA);
    if (dusk > 0.01) tmpCol.lerp(colAuroraDuskA, dusk * 0.6);
    if (night > 0.01) tmpCol.lerp(colAuroraNightA, night * 0.7);
    aquaAuroraMat.uniforms.uAuroraA.value.copy(tmpCol);

    tmpCol.copy(colAuroraDayB);
    if (dusk > 0.01) tmpCol.lerp(colAuroraDuskB, dusk * 0.7);
    if (night > 0.01) tmpCol.lerp(colAuroraNightB, night * 0.78);
    aquaAuroraMat.uniforms.uAuroraB.value.copy(tmpCol);
    aquaAuroraMat.uniforms.uAuroraAlpha.value = 0.18 + sun * 0.08 + dusk * 0.12 + night * 0.16;

    // 6f. 室内外体积折射光尘（H.createSunbeamDustMotes）与窗洞晕光呼吸
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, t, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        if (item.kind === 'exterior') {
          item.handle.material.uniforms.uOpacity.value =
            Math.min(0.95, item.baseOpacity * (0.72 + sun * 0.2 + dusk * 0.25 + night * 0.36));
        }
      }
    }

    tmpCol.copy(colWinDay);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.75);
    const glowBase = 0.2 + sun * 0.1 + dusk * 0.12 + night * 0.1 + lightning * 0.32;
    for (let i = 0; i < winGlows.length; i++) {
      const wg = winGlows[i];
      const pulse = 0.9 + 0.1 * Math.sin(t * 1.95 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.72, glowBase * pulse);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try {
        restorers[i]();
      } catch (_) {}
    }
    restorers.length = 0;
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
 * js/world3d/layers/water_class/near.js
 * Squad S6 近景框景与中景建筑精修层 — 圣阿斯拉 · 水系魔导教室（water_class）
 *
 * 严格零 import 约束：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R6）：
 * 1. R2 电影级前景水雾石拱框景（frontArchZ = 4.68 > walkBounds.maxZ + 0.5）：
 *    - 三跨连续斜角哥特石拱廊（H.createExtrudedGothicArch），中央净跨 10.6m 严密留空中央通行
 *      与 hero/near/props/far 四机位核心视野，双联石柱与冬日冰藤/银紫藤垂落（严禁亮粉）
 *      及海蓝金边束腰帷幕吃足 HD-2D 移轴虚化景深。
 * 2. R3 中景阶梯讲堂立面解积木化：
 *    - 6 扇哥特高窗覆建真斜角尖拱石框与四叶草窗肋、雕花 PBR 大理石窗台与石托架；
 *    - 8 根建筑壁柱增补大理石台脚、竖向细哥特石肋、水纹金环柱头与顶檐齿饰（ashlar/marble PBR）；
 *    - 阶梯讲台前沿增建青铜水纹矮护栏、大理石踏步收边与导水渠矮护墙浮雕板；
 *    - 墙面空段与廊柱悬挂圣阿斯拉水系海蓝银纹垂旗（H.createDrapedFabricBanner）。
 * 3. R4 地坪水镜与全员接触阴影扎根：
 *    - 3 处有机轮廓高光清漆水系法阵镜面水洼（H.createWetPuddleMirror，持续微涟漪）；
 *    - 全场柱脚、讲台水池、控制台、音叉台、诺艾儿课桌、图书馆门柱/书柜、导水渠、
 *      三层阶梯课桌与前景拱柱下方精确铺设 H.createContactShadowDecal，彻底消除悬浮感。
 */

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'water_class_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16,
    maxX: 16,
    minZ: -2.4,
    maxZ: 2.8,
  };
  // 严格位于 walkBounds.maxZ + 0.5 之外，并稳落于 mainFloor (z <= 9.0) 之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.88, 4.68);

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
  // 共享 PBR 微浮雕材质库（全部纳入 tracker 管理）
  // =========================================================================
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3edf9,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.62,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd1dfef,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.56,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f4,
      bumpMap: cloneRepeatMap(ashlarBump, 14, 1),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(ashlarRough, 14, 1),
      roughness: 0.64,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.26,
      metalness: 0.07,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce7f5,
      bumpMap: marbleBump,
      bumpScale: 0.026,
      roughnessMap: marbleRough,
      roughness: 0.34,
      metalness: 0.08,
    })),
    lapisInlay: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x164482,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.16,
      roughness: 0.22,
      metalness: 0.18,
      clearcoat: 0.78,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xead086,
      roughness: 0.24,
      metalness: 0.9,
    })),
    carvedBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9c7b46,
      roughness: 0.34,
      metalness: 0.84,
    })),
    aquaCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbbe8ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.42,
      roughness: 0.1,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
  };

  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  const swayingVines = [];
  function registerVine(handle, phase) {
    if (handle && typeof handle.update === 'function') {
      swayingVines.push({ handle, phase });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.4, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0f1a2d } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级前景水雾石拱框景（frontArchZ = 4.68）
  //    三跨净宽各 10.6m，双联石柱中心落于 x = ±5.82 与 ±17.46：
  //    - hero 机位（camX=0）在 z=4.68 可见半宽 ±5.72m，±5.82 石柱与垂藤紧贴左右画框外沿；
  //    - near / props 机位视锥在 z=4.68 落于 x ∈ [-1.7, +2.8]，与石柱保持 3m+ 充裕净空！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'water_class_near_fg_arcade';
  group.add(fgGroup);

  const frontArchSpans = [
    { x: -11.64, width: 10.6 },
    { x: 0.0, width: 10.6 },
    { x: 11.64, width: 10.6 },
  ];

  for (let i = 0; i < frontArchSpans.length; i++) {
    const sp = frontArchSpans[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 8.65,
      frameWidth: 0.52,
      depth: 0.54,
      springRatio: 0.62,
      color: 0xe3edf9,
      accentColor: 0xe6c87a,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联拱柱接缝精雕：雕花水纹石柱底座、青金石水纹腰带、香槟金柱头与晶蓝拱肩嵌石
  const coupledPierXs = [-17.46, -5.82, 5.82, 17.46];
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.34, 0.88));
  const pierPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.52, 0.78));
  const pierLapisBandGeo = tracker.geo(new THREE.BoxGeometry(1.3, 0.14, 0.82));
  const pierFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 4.78, 10));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.28, 0.86));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.52, 0.075, 0.92));
  const pierGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const base = new THREE.Mesh(pierBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.17, frontArchZ);
    const plinth = new THREE.Mesh(pierPlinthGeo, mats.marbleRelief);
    plinth.position.set(px, 0.58, frontArchZ);
    const lapisBand = new THREE.Mesh(pierLapisBandGeo, mats.lapisInlay);
    lapisBand.position.set(px, 0.72, frontArchZ);

    const fluteL = new THREE.Mesh(pierFluteGeo, mats.marbleRelief);
    fluteL.position.set(px - 0.16, 3.16, frontArchZ - 0.28);
    const fluteR = new THREE.Mesh(pierFluteGeo, mats.marbleRelief);
    fluteR.position.set(px + 0.16, 3.16, frontArchZ - 0.28);

    const cap = new THREE.Mesh(pierCapGeo, mats.ashlarTrim);
    cap.position.set(px, 5.42, frontArchZ);
    const goldBand = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 5.58, frontArchZ);
    const crystalGem = new THREE.Mesh(pierGemGeo, mats.aquaCrystal);
    crystalGem.scale.set(0.8, 1.45, 0.45);
    crystalGem.position.set(px, 7.62, frontArchZ + 0.36);

    fgGroup.add(base, plinth, lapisBand, fluteL, fluteR, cap, goldBand, crystalGem);
  }

  // 前景顶部连续哥特拱肩檐口横梁，稳固衔接琉璃穹顶前缘
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.8, 1.05, 0.72)), mats.ashlarFrieze);
  fgFrieze.position.set(0, 9.16, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.9, 0.075, 0.78)), mats.champagneGold);
  fgGoldLine.position.set(0, 8.63, frontArchZ);
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.0, 0.2, 0.86)), mats.ashlarTrim);
  fgCornice.position.set(0, 9.68, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgCornice);

  // 前景拱柱内侧海蓝金边丝绒束腰帷幕（宽度严控 0.76m，内缘 ±4.84，100% 留空中央视野）
  const fgCurtains = [
    { x: -16.88, side: -1, phase: 0.4 },
    { x: -6.42, side: 1, phase: 1.2 },
    { x: -5.22, side: -1, phase: 2.0 },
    { x: 5.22, side: 1, phase: 2.8 },
    { x: 6.42, side: -1, phase: 3.6 },
    { x: 16.88, side: 1, phase: 4.4 },
  ];
  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.2, 8));
  const fgCurtainZ = frontArchZ - 0.46;

  for (let i = 0; i < fgCurtains.length; i++) {
    const fc = fgCurtains[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.76,
      height: 5.1,
      primaryColor: '#124aa8',
      accentColor: '#e6c87a',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.12,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(fc.x, 2.88, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, fc.phase, 0.65);

    const tie = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.18, 0.56, 1.0);
    tie.position.set(fc.x, 2.26, fgCurtainZ + 0.03);
    const tassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tassel.position.set(fc.x - fc.side * 0.26, 2.08, fgCurtainZ + 0.05);
    fgGroup.add(tie, tassel);
  }

  // R2 左右上沿垂落冬日藤蔓（严守冬日雪瓷配色：ivy / wisteria 冷调冰绿与霜白蓝紫，严禁亮粉！）
  const fgVineSpecs = [
    { x: -5.18, y: 7.45, z: frontArchZ - 0.24, w: 1.25, h: 1.95, style: 'ivy', col: 0xcbe8e2, seed: 11, phase: 0.3 },
    { x: -4.42, y: 7.82, z: frontArchZ - 0.2, w: 1.05, h: 1.55, style: 'wisteria', col: 0xdceaff, seed: 19, phase: 1.1 },
    { x: 4.42, y: 7.82, z: frontArchZ - 0.2, w: 1.05, h: 1.55, style: 'wisteria', col: 0xdceaff, seed: 29, phase: 2.1 },
    { x: 5.18, y: 7.45, z: frontArchZ - 0.24, w: 1.25, h: 1.95, style: 'ivy', col: 0xcbe8e2, seed: 37, phase: 3.0 },
    { x: -7.15, y: 7.6, z: frontArchZ - 0.22, w: 1.2, h: 1.85, style: 'ivy', col: 0xcbe8e2, seed: 47, phase: 3.9 },
    { x: 7.15, y: 7.6, z: frontArchZ - 0.22, w: 1.2, h: 1.85, style: 'ivy', col: 0xcbe8e2, seed: 59, phase: 4.7 },
    { x: -16.65, y: 7.45, z: frontArchZ - 0.22, w: 1.3, h: 1.95, style: 'wisteria', col: 0xdceaff, seed: 71, phase: 5.2 },
    { x: 16.65, y: 7.45, z: frontArchZ - 0.22, w: 1.3, h: 1.95, style: 'wisteria', col: 0xdceaff, seed: 83, phase: 5.9 },
  ];
  for (let i = 0; i < fgVineSpecs.length; i++) {
    const vs = fgVineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vs.style,
      width: vs.w,
      height: vs.h,
      depth: 0.42,
      layers: isSoftware ? 4 : 5,
      color: vs.col,
      swayAmp: 0.042,
      withShadow: false,
      seed: vs.seed,
    });
    vine.position.set(vs.x, vs.y, vs.z);
    fgGroup.add(vine);
    registerVine(vine, vs.phase);
  }

  // 前景石柱脚轻柔水雾晕精灵（呼应水系魔导教室的清润雾气层次）
  const fgMistSprites = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  [-5.82, 5.82].forEach((mx, idx) => {
    const mMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbbe8ff,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mMat);
    sp.position.set(mx, 0.72, frontArchZ - 0.18);
    sp.scale.set(2.8, 1.55, 1);
    fgGroup.add(sp);
    fgMistSprites.push({ mat: mMat, sprite: sp, baseX: mx, phase: idx * 2.4 });
  });

  // =========================================================================
  // 2. R3 中景阶梯讲堂立面解积木化：哥特尖拱窗肋、壁柱线脚、檐口齿饰、阶梯青铜护栏
  // =========================================================================
  const facadeGroup = new THREE.Group();
  facadeGroup.name = 'water_class_near_mid_facade';
  group.add(facadeGroup);

  // 2a. 6 扇后墙高窗覆建斜角哥特尖拱石框与四叶草窗肋 + 雕花大理石窗台与石托架
  const backWindowXs = [-21.2, -13.2, -8.4, 8.4, 13.2, 21.2];
  const sillCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.36, 0.34));
  for (let i = 0; i < backWindowXs.length; i++) {
    const wx = backWindowXs[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.74,
      height: 6.42,
      frameWidth: 0.22,
      depth: 0.22,
      springRatio: 0.68,
      color: 0xe4eef9,
      accentColor: 0xe6c87a,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 2.06, -10.35);
    facadeGroup.add(winArch);

    // 雕花大理石窗台滴水线 + 香槟金细边 + 双石托架
    const sillSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.48, 0.14, 0.44)),
      mats.marbleRelief
    );
    sillSlab.position.set(wx, 2.02, -10.32);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.52, 0.036, 0.46)),
      mats.champagneGold
    );
    sillGold.position.set(wx, 1.94, -10.31);
    const corbL = new THREE.Mesh(sillCorbelGeo, mats.ashlarTrim);
    corbL.position.set(wx - 1.28, 1.76, -10.36);
    const corbR = new THREE.Mesh(sillCorbelGeo, mats.ashlarTrim);
    corbR.position.set(wx + 1.28, 1.76, -10.36);
    facadeGroup.add(sillSlab, sillGold, corbL, corbR);
  }

  // 2b. 后墙顶檐下方哥特石雕齿饰（InstancedMesh 高效单批次渲染，严密避开 6 扇高窗拱顶与中央玫瑰拱）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentilXs = [];
    for (let dx = -25.4; dx <= 25.41; dx += 0.64) {
      if (Math.abs(dx) < 5.75) continue; // 避开中央玫瑰尖拱
      let hitsWindow = false;
      for (let w = 0; w < backWindowXs.length; w++) {
        if (Math.abs(dx - backWindowXs[w]) < 1.62) {
          hitsWindow = true;
          break;
        }
      }
      if (!hitsWindow) dentilXs.push(dx);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 8.43, -10.22);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    facadeGroup.add(dentilInst);
  }

  // 2c. 黑板两侧雪瓷雕花附柱与后墙护墙板大理石浮雕框
  const bbRibGeo = tracker.geo(new THREE.CylinderGeometry(0.08, 0.095, 4.35, 10));
  const bbCapGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.22, 0.34));
  [-4.72, 4.72].forEach((bx) => {
    const col = new THREE.Mesh(bbRibGeo, mats.marbleRelief);
    col.position.set(bx, 4.65, -10.28);
    const capT = new THREE.Mesh(bbCapGeo, mats.ashlarTrim);
    capT.position.set(bx, 6.84, -10.28);
    const capB = new THREE.Mesh(bbCapGeo, mats.marblePlinth);
    capB.position.set(bx, 2.46, -10.28);
    const gRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.02, 6, 14)), mats.champagneGold);
    gRing.rotation.x = Math.PI * 0.5;
    gRing.position.set(bx, 6.68, -10.28);
    facadeGroup.add(col, capT, capB, gRing);
  });

  // 2d. 全部 8 根雪瓷主壁柱增补大理石台脚线脚、双竖肋、水纹青金石饰带与石雕托架
  const allPilasters = [
    { x: -16.4, z: -10.2, rotY: 0 },
    { x: -5.4, z: -10.2, rotY: 0 },
    { x: 5.4, z: -10.2, rotY: 0 },
    { x: 16.4, z: -10.2, rotY: 0 },
    { x: -17.2, z: -4.4, rotY: Math.PI * 0.5 },
    { x: 17.2, z: -4.4, rotY: -Math.PI * 0.5 },
    { x: -17.2, z: 2.8, rotY: Math.PI * 0.5 },
    { x: 17.2, z: 2.8, rotY: -Math.PI * 0.5 },
  ];
  const pilCollarGeo = tracker.geo(new THREE.BoxGeometry(1.22, 0.18, 1.22));
  const pilBandGeo = tracker.geo(new THREE.TorusGeometry(0.39, 0.045, 8, 18));
  const pilRibGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.062, 7.6, 8));
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.34, 0.72));

  for (let i = 0; i < allPilasters.length; i++) {
    const p = allPilasters[i];
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, p.z);
    pg.rotation.y = p.rotY;

    const collar = new THREE.Mesh(pilCollarGeo, mats.marblePlinth);
    collar.position.y = 0.09;
    const upperCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.1, 1.12)), mats.ashlarTrim);
    upperCollar.position.y = 0.68;

    const lapisRing = new THREE.Mesh(pilBandGeo, mats.lapisInlay);
    lapisRing.rotation.x = Math.PI * 0.5;
    lapisRing.position.y = 1.62;

    const midGold = new THREE.Mesh(pilBandGeo, mats.champagneGold);
    midGold.rotation.x = Math.PI * 0.5;
    midGold.position.y = 4.55;

    const ribL = new THREE.Mesh(pilRibGeo, mats.ashlarRelief);
    ribL.position.set(-0.24, 4.5, 0.28);
    const ribR = new THREE.Mesh(pilRibGeo, mats.ashlarRelief);
    ribR.position.set(0.24, 4.5, 0.28);

    const corbel = new THREE.Mesh(pilCorbelGeo, mats.ashlarTrim);
    corbel.position.set(0, 8.92, 0.06);

    pg.add(collar, upperCollar, lapisRing, midGold, ribL, ribR, corbel);
    facadeGroup.add(pg);
  }

  // 2e. 阶梯讲台边沿雕花青铜水纹矮护栏 + 三层阶梯大理石压顶收边
  const railSpans = [
    { x0: -15.4, x1: -2.05 }, // 左侧第一排阶梯前沿（精准避开中央水池与通道）
    { x0: 9.75, x1: 15.4 },   // 右侧第一排阶梯前沿（精准避开星穹图书馆通廊）
  ];
  const railZ = -4.52;
  const railBaseY = 0.18;
  const railTopY = 0.82; // 低矮雅致（y = 0.82m），丝毫不遮挡后排阶梯书桌与彩窗
  const balusterPositions = [];
  const newelGeo = tracker.geo(new THREE.CylinderGeometry(0.058, 0.072, 0.68, 10));
  const newelFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));

  for (let s = 0; s < railSpans.length; s++) {
    const sp = railSpans[s];
    const spanLen = sp.x1 - sp.x0;
    const midX = (sp.x0 + sp.x1) * 0.5;

    // 顶扶手、底托条与中间青铜水纹双横梁
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen, 0.055, 0.085)), mats.carvedBronze);
    topRail.position.set(midX, railTopY, railZ);
    const topGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen + 0.04, 0.022, 0.095)), mats.champagneGold);
    topGold.position.set(midX, railTopY + 0.036, railZ);
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen, 0.045, 0.08)), mats.carvedBronze);
    botRail.position.set(midX, railBaseY + 0.08, railZ);
    facadeGroup.add(topRail, topGold, botRail);

    // 端头与中段车削立柱
    const endPosts = spanLen > 8 ? [sp.x0, midX, sp.x1] : [sp.x0, sp.x1];
    for (let k = 0; k < endPosts.length; k++) {
      const nx = endPosts[k];
      const post = new THREE.Mesh(newelGeo, mats.carvedBronze);
      post.position.set(nx, railBaseY + 0.34, railZ);
      const fin = new THREE.Mesh(newelFinialGeo, mats.champagneGold);
      fin.position.set(nx, railTopY + 0.1, railZ);
      facadeGroup.add(post, fin);
    }

    for (let bx = sp.x0 + 0.42; bx < sp.x1 - 0.25; bx += 0.46) {
      balusterPositions.push(bx);
    }
  }

  // InstancedMesh 批量渲染雕花青铜水纹栏杆竖柱与水波环饰
  if (balusterPositions.length > 0) {
    const bPostGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.024, 0.54, 7));
    const bRingGeo = tracker.geo(new THREE.TorusGeometry(0.085, 0.012, 6, 14));
    const bPostInst = new THREE.InstancedMesh(bPostGeo, mats.carvedBronze, balusterPositions.length);
    const bRingInst = new THREE.InstancedMesh(bRingGeo, mats.champagneGold, balusterPositions.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < balusterPositions.length; i++) {
      const bx = balusterPositions[i];
      dummy.position.set(bx, railBaseY + 0.36, railZ);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bPostInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, railBaseY + 0.46, railZ);
      dummy.updateMatrix();
      bRingInst.setMatrixAt(i, dummy.matrix);
    }
    bPostInst.instanceMatrix.needsUpdate = true;
    bRingInst.instanceMatrix.needsUpdate = true;
    facadeGroup.add(bPostInst, bRingInst);
  }

  // 三层阶梯踏步前沿增补精工铜嵌条与右侧导水槽矮护墙（frontParapet x=12.75, z=-3.26）大理石浮雕面板
  const stepNosingSpecs = [
    { x: -8.5, y: 0.19, z: -4.5, w: 14.4 },
    { x: -8.5, y: 0.53, z: -6.12, w: 14.4 },
    { x: -8.5, y: 0.87, z: -7.72, w: 14.4 },
    { x: 12.6, y: 0.19, z: -4.5, w: 6.2 },
    { x: 8.5, y: 0.53, z: -6.12, w: 14.4 },
    { x: 8.5, y: 0.87, z: -7.72, w: 14.4 },
  ];
  for (let i = 0; i < stepNosingSpecs.length; i++) {
    const sn = stepNosingSpecs[i];
    const brassNose = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sn.w, 0.024, 0.045)),
      mats.champagneGold
    );
    brassNose.position.set(sn.x, sn.y, sn.z + 0.035);
    facadeGroup.add(brassNose);
  }

  // 右侧导水渠矮护墙立面大理石水纹浮雕框与青铜玫瑰钉（彻底消除平直方块感）
  const parapetPanelXs = [9.9, 11.8, 13.7, 15.4];
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.06, 0.032, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < parapetPanelXs.length; i++) {
    const px = parapetPanelXs[i];
    const pFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.72, 0.045)), mats.marblePlinth);
    pFrame.position.set(px, 0.68, -3.13);
    const pSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.56, 0.056)), mats.marbleRelief);
    pSlab.position.set(px, 0.68, -3.122);
    const pRos = new THREE.Mesh(rosetteGeo, mats.champagneGold);
    pRos.position.set(px, 0.68, -3.09);
    facadeGroup.add(pFrame, pSlab, pRos);
  }

  // =========================================================================
  // 3. R6 圣阿斯拉水系海蓝银纹挂毯与垂幔（H.createDrapedFabricBanner，轻风舒缓律动）
  //    精准落于空墙段（避让 6 扇高窗、中央黑板以及 props.js 在 x=±10.8 的描金画框）
  // =========================================================================
  const bannerGroup = new THREE.Group();
  bannerGroup.name = 'water_class_near_banners';
  group.add(bannerGroup);

  const bannerSpecs = [
    // 后墙空段四幅海蓝银纹燕尾仪仗挂旗（精准居中于壁柱与窗框之间零穿模）
    { x: -18.2, y: 5.55, z: -10.22, rotY: 0, style: 'banner', w: 1.05, h: 3.15, primary: '#124aa8', accent: '#d8f2ff', emblem: 'crystal', phase: 0.4 },
    { x: -6.32, y: 5.65, z: -10.22, rotY: 0, style: 'banner', w: 0.64, h: 2.75, primary: '#1658eb', accent: '#e6c87a', emblem: 'crystal', phase: 1.4 },
    { x: 6.32, y: 5.65, z: -10.22, rotY: 0, style: 'banner', w: 0.64, h: 2.75, primary: '#1658eb', accent: '#e6c87a', emblem: 'crystal', phase: 2.4 },
    { x: 18.2, y: 5.55, z: -10.22, rotY: 0, style: 'banner', w: 1.05, h: 3.15, primary: '#124aa8', accent: '#d8f2ff', emblem: 'crystal', phase: 3.4 },
    // 左右侧墙通廊海蓝银霜学院挂毯（精准避让左右双开门）
    { x: -16.82, y: 4.85, z: -4.4, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.42, h: 2.85, primary: '#124aa8', accent: '#d8f2ff', emblem: 'crest', phase: 0.9 },
    { x: 16.82, y: 4.85, z: -4.4, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.42, h: 2.85, primary: '#124aa8', accent: '#d8f2ff', emblem: 'crest', phase: 2.9 },
    // 前景双联石柱高处学院水系纹章小吊旗
    { x: -5.82, y: 6.65, z: frontArchZ - 0.44, rotY: 0, style: 'banner', w: 0.68, h: 1.78, primary: '#1658eb', accent: '#d8f2ff', emblem: 'crystal', phase: 1.8 },
    { x: 5.82, y: 6.65, z: frontArchZ - 0.44, rotY: 0, style: 'banner', w: 0.68, h: 1.78, primary: '#1658eb', accent: '#d8f2ff', emblem: 'crystal', phase: 3.8 },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const bn = H.createDrapedFabricBanner(tracker, {
      style: bs.style,
      width: bs.w,
      height: bs.h,
      primaryColor: bs.primary,
      accentColor: bs.accent,
      emblem: bs.emblem,
      pleats: bs.style === 'tapestry' ? 4 : 3,
      foldDepth: bs.style === 'tapestry' ? 0.08 : 0.065,
      swallowtail: bs.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    bn.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) bn.rotation.y = bs.rotY;
    bannerGroup.add(bn);
    registerFabric(bn, bs.phase, bs.style === 'tapestry' ? 0.45 : 0.62);
  }

  // =========================================================================
  // 4. R4 地坪水镜（H.createWetPuddleMirror）与黄铜水系法阵地环镶边
  // =========================================================================
  const puddles = [];
  const puddleSpecs = [
    // 中央共振实验水池前缘主水镜（hero / near / props 三机位共享波光倒影）
    { x: 0.0, z: -1.48, rx: 1.52, rz: 0.68, color: 0x7bc6f5, opacity: 0.78, y: 0.014, seed: 11 },
    // 中央漫游区前中景清润水雾倒影洼（props 机位黄金 3/4 焦段）
    { x: -0.15, z: 0.42, rx: 1.02, rz: 0.52, color: 0x89cff7, opacity: 0.66, y: 0.013, seed: 23 },
    // 东侧导水渠双狮首吐水口下方水雾反射镜面
    { x: 11.8, z: -2.14, rx: 1.28, rz: 0.46, color: 0x86ccf7, opacity: 0.72, y: 0.013, seed: 37 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const pd = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true,
      y: ps.y,
    });
    pd.position.set(ps.x, 0, ps.z);
    group.add(pd);
    puddles.push(pd);
  }

  // 围绕中央共振演示水池八角台基的精细黄铜+青金石刻度地环（贴合 y = 0.012，不绊脚）
  const floorCompassRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(1.94, 2.08, 32)),
    mats.lapisInlay
  );
  floorCompassRing.rotation.x = -Math.PI * 0.5;
  floorCompassRing.position.set(0, 0.011, -3.65);
  const floorBrassOuter = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.09, 0.018, 6, 36)),
    mats.champagneGold
  );
  floorBrassOuter.rotation.x = Math.PI * 0.5;
  floorBrassOuter.position.set(0, 0.016, -3.65);
  group.add(floorCompassRing, floorBrassOuter);

  // =========================================================================
  // 5. R4 全员精确接触阴影扎根（H.createContactShadowDecal）— 彻底告别任何悬浮感
  // =========================================================================

  // 5a. 全部 8 根结构雪瓷壁柱底座接触阴影
  for (let i = 0; i < allPilasters.length; i++) {
    const p = allPilasters[i];
    addContactShadow(p.x, p.z, 1.66, 1.66, 0.44, { shape: 'rect', y: 0.009 });
  }

  // 5b. 中央悬浮水球演示池八角台基、黑板法阵控制台、安娜音叉台、诺艾儿课桌
  addContactShadow(0.0, -3.65, 4.45, 4.45, 0.48, { shape: 'oval', y: 0.008 });
  addContactShadow(-3.2, -2.98, 1.42, 1.42, 0.46, { shape: 'oval', y: 0.009 });
  addContactShadow(3.4, -2.96, 1.38, 1.38, 0.46, { shape: 'oval', y: 0.009 });
  addContactShadow(-9.8, -2.96, 2.28, 1.38, 0.44, { shape: 'rect', y: 0.009, rotY: 0.14 });

  // 5c. 星穹图书馆通廊拱柱、台阶与两侧立式藏书小书柜
  addContactShadow(7.4 - 1.42, -3.25, 0.92, 1.15, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(7.4 + 1.42, -3.25, 0.92, 1.15, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(7.4, -3.02, 3.05, 1.12, 0.34, { shape: 'rect', y: 0.007 });
  addContactShadow(7.4 - 1.78, -3.37, 1.12, 0.86, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(7.4 + 1.78, -3.37, 1.12, 0.86, 0.44, { shape: 'rect', y: 0.009 });

  // 5d. 右侧前景导水渠与矮护墙、两侧木门门槛及右侧寒霜冰晶簇
  addContactShadow(12.75, -2.78, 7.25, 1.24, 0.42, { shape: 'rect', y: 0.008 });
  addContactShadow(-16.55, 0.6, 1.15, 4.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(16.55, 0.6, 1.15, 4.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(16.35, -1.15, 1.12, 1.12, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(16.35, 2.35, 1.12, 1.12, 0.42, { shape: 'oval', y: 0.009 });

  // 5e. 三层阶梯讲台底座前沿阴影 + 全部阶梯学生书桌下方精准贴合阴影（各自对齐阶梯高度 y + 0.008）
  addContactShadow(-8.5, -4.46, 14.8, 0.62, 0.38, { shape: 'rect', y: 0.008 });
  addContactShadow(12.6, -4.46, 6.6, 0.62, 0.38, { shape: 'rect', y: 0.008 });

  const deskShadowTiers = [
    { z: -5.3, y: 0.18, xs: [-12.2, -7.2, 12.2] },
    { z: -6.92, y: 0.52, xs: [-12.2, -7.2, -3.1, 3.1, 12.0] },
    { z: -8.52, y: 0.86, xs: [-12.2, -7.2, -3.1, 3.1, 7.6, 12.2] },
  ];
  for (let tIdx = 0; tIdx < deskShadowTiers.length; tIdx++) {
    const dt = deskShadowTiers[tIdx];
    for (let i = 0; i < dt.xs.length; i++) {
      const dx = dt.xs[i];
      const w = Math.abs(dx) < 4 ? 3.2 : 4.2;
      const rot = dx < -9 ? 0.08 : dx > 9 ? -0.08 : dx < 0 ? 0.03 : -0.03;
      addContactShadow(dx, dt.z - 0.12, w, 1.38, 0.36, { shape: 'rect', y: dt.y + 0.008, rotY: rot });
    }
  }

  // 5f. 前景拱廊双联石柱加强接触阴影 + 过道前后大理石收边条咬地影带
  for (let i = 0; i < coupledPierXs.length; i++) {
    addContactShadow(coupledPierXs[i], frontArchZ, 1.92, 1.32, 0.44, { shape: 'rect', y: 0.009 });
  }
  for (let i = 0; i < 6; i++) {
    const segX = -15.0 + i * 6.0;
    addContactShadow(segX, -2.5, 6.2, 0.56, 0.22, { shape: 'rect', y: 0.006 });
    addContactShadow(segX, 2.95, 6.2, 0.56, 0.22, { shape: 'rect', y: 0.006 });
  }

  // =========================================================================
  // 帧更新：零 GC 布料微摆、前景冰藤轻摇、水镜涟漪与水雾呼吸
  // =========================================================================
  const draftEnv = { windStrength: 0.25 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const t = typeof elapsed === 'number' ? elapsed : 0;
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const baseDraft = 0.16 + rawWind * 0.36;

    // 软渲染分帧更新垂幔顶点，首帧全量同步确保静帧截图垂褶舒展
    const nFab = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < nFab; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(t + item.phase, draftEnv);
    }

    for (let i = 0; i < swayingVines.length; i++) {
      const v = swayingVines[i];
      v.handle.update(t + v.phase, e);
    }

    for (let i = 0; i < puddles.length; i++) {
      puddles[i].update(t + i * 0.65, e);
    }

    const mistLv = 0.13 + (e.fogDensity || 0) * 0.14 + (e.nightFactor || 0) * 0.06;
    for (let i = 0; i < fgMistSprites.length; i++) {
      const ms = fgMistSprites[i];
      ms.mat.opacity = mistLv * (0.86 + 0.14 * Math.sin(t * 1.15 + ms.phase));
      ms.sprite.position.x = ms.baseX + Math.sin(t * 0.45 + ms.phase) * 0.16;
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    swayingVines.length = 0;
    puddles.length = 0;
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
 * js/world3d/layers/water_class/props.js
 * Squad S6 细致物品景与原著微交互层 — 圣阿斯拉 · 水系魔导教室（water_class）
 *
 * 严格零 import 约束：仅导出 enhanceProps(THREE, ctx, built)，完全通过 ctx.H / ctx.worldTex 协作。
 * 核心层次（R5 + R6 + R7 + R8）：
 * 1. R5 英雄级定制核心器物 #1：「实验水晶水盆与悬空折射水球仪」（-2.05, 0, 2.38）：
 *    - 倒角八瓣大理石基座（ExtrudeGeometry）+ 车削雪瓷青金柱（LatheGeometry）+ 三足鎏金卷草支脚（TubeGeometry）
 *    - 晶透高釉水晶水盆（LatheGeometry）+ 程序化水系刻度镜面 + 悬空三环鎏金水球仪与 8 颗公转折射水珠
 *    - 侧翼青铜试剂架：5 支水系魔力玻璃试管与 2 支车削水晶滴管，底座全配接触阴影
 * 2. R5 英雄级定制核心器物 #2：「安娜导师水系魔导手稿与薄荷红茶实验几」（1.82, 0, 2.38）：
 *    - 双弧倒角胡桃木镶雪瓷大理石边几 + H.createDetailedBookstack（安娜手稿与翻开水纹图谱）
 *      + H.createTeaServiceSet（雪瓷银蓝薄荷茶具与热气）+ 车削青花试液瓶
 * 3. R5 描金框潮汐图谱画架与后墙双幅油画（H.createOrnateFramePainting）+ 4 盏琉璃水蓝烛台灯柱
 *    （H.createCarvedLanternPost，严格控制总新增 PointLight <= 2 且 isSoftware 时为 0）
 * 4. R6 次级微细节与生活烟火气：4 尊冬日雪瓷霜叶/常春藤花盆（严禁亮粉）、窗台冰藤垂梢、
 *    散落水纹羊皮笔记纸张与晶露微石（H.createGroundScatterCluster）
 * 5. R7 前中景体积折射光尘（H.createSunbeamDustMotes）与零 GC 呼吸律动
 * 6. R8 2 处原著轻小说质感 [E] 微交互（带 H.createFloorMarker，严格在 walkBounds 内且距既有出口/交互 >= 2.08m）
 */

const HYDRO_BASIN_NOTES = [
  '盆中清水借着悬空星环维持着近乎静止的表面张力——只要指尖分出一丝极细的水魔力，连折射光斑的偏移角都能听话地停在刻度线上。不过这种小把戏，课上可不能露得太显眼呀。',
  '安娜导师大概又在滴管架里留了清晨刚取的冰泉试液。水温比室温低了两度，拿来练流体收敛固然顺手，若顺便冰镇一壶课间薄荷茶，好像也没什么不妥。',
  '悬空的水球仪缓缓转过半周，水滴顺着鎏金刻度环折射出细碎的淡青光晕。趁大家都在抄板书，偷偷把魔力波动压到几乎察觉不到的程度，才是最省心的做法。',
];

const ANNA_MANUSCRIPT_NOTES = [
  '摊开的羊皮手稿上绘着层流与涡环的推导图谱，页眉夹着一枚铜制水滴书签。安娜导师在空白处批了一句：“魔力贵在松弛有度，切忌蛮力硬推。”——嗯，论偷懒松弛，我大概颇有心得。',
  '手稿旁摆着两只雪瓷茶杯，白瓷壶里还冒着淡淡的薄荷清香。听说安娜导师备完早课总爱在这里歇上一刻钟，比起紧绷着背诵冗长咒文，这般节奏倒挺令人安心。',
  '再往后翻两页，夹着一张水冰相变临界点的速记便签。上面字迹工整清秀，末行还顺手记了句“下午记得提醒希尔维亚同学别在后排打盹”……真是位眼尖又温柔的导师呢。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'water_class_layer_props';

  const updaters = [];

  // =========================================================================
  // 无 DOM 兼容的程序化 Canvas2D 纹理工具（Node 运行态冒烟安全返回 null）
  // =========================================================================
  function makeHydroCircleTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');

    const bg = g.createRadialGradient(128, 128, 10, 128, 128, 124);
    bg.addColorStop(0.0, '#7de3ff');
    bg.addColorStop(0.42, '#1e88d6');
    bg.addColorStop(0.82, '#0d3f7a');
    bg.addColorStop(1.0, '#09264d');
    g.fillStyle = bg;
    g.fillRect(0, 0, sz, sz);

    // 同心魔导水纹刻度环与八方位星芒
    g.strokeStyle = 'rgba(224,244,255,0.78)';
    g.lineWidth = 2.2;
    [110, 92, 62, 34].forEach((r) => {
      g.beginPath();
      g.arc(128, 128, r, 0, Math.PI * 2);
      g.stroke();
    });
    g.strokeStyle = 'rgba(234,208,134,0.82)';
    g.lineWidth = 1.6;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 84 : 94;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      g.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
      g.stroke();
    }
    g.strokeStyle = 'rgba(186,230,253,0.72)';
    g.lineWidth = 1.8;
    for (let k = 0; k < 2; k++) {
      const off = k * (Math.PI / 4);
      g.beginPath();
      for (let i = 0; i <= 4; i++) {
        const a = off + (i * Math.PI) / 2;
        const px = 128 + Math.cos(a) * 90;
        const py = 128 + Math.sin(a) * 90;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makePorcelainFlaskTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f8fbff');
    bg.addColorStop(0.55, '#ebf3fc');
    bg.addColorStop(1.0, '#d8e7f7');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    g.fillStyle = '#1658eb';
    g.fillRect(0, 16, 256, 8);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e6c87a';
    g.fillRect(0, 26, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 青花水波纹带
    g.strokeStyle = '#1b4fc2';
    g.lineWidth = 2.6;
    for (let row = 0; row < 3; row++) {
      const by = 88 + row * 38;
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) {
        const y = by + Math.sin((x / 256) * Math.PI * 8 + row) * 9;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeBrassPlaqueTex(title, subtitle) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 72;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 256, 72);
    bg.addColorStop(0, '#18253d');
    bg.addColorStop(0.5, '#243759');
    bg.addColorStop(1, '#142034');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 72);
    g.strokeStyle = '#e6c87a';
    g.lineWidth = 4;
    g.strokeRect(4, 4, 248, 64);
    g.lineWidth = 1.4;
    g.strokeRect(10, 10, 236, 52);
    g.fillStyle = '#f8fbff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 20px "Microsoft YaHei", Georgia, serif';
    g.fillText(title, 128, subtitle ? 28 : 36);
    if (subtitle) {
      g.fillStyle = '#bae6fd';
      g.font = '12px Georgia, serif';
      g.fillText(subtitle, 128, 50);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 共享精工材质库（全部纳入 tracker 管理）
  // =========================================================================
  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x573623,
      map: darkWoodBase || null,
      roughness: 0.44,
      metalness: 0.06,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f2517,
      roughness: 0.4,
      metalness: 0.08,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })),
    lapis: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x164285,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.2,
      clearcoat: 0.82,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe7c873,
      roughness: 0.24,
      metalness: 0.9,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa27e46,
      roughness: 0.34,
      metalness: 0.84,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f7,
      roughness: 0.18,
      metalness: 0.92,
    })),
    crystalGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.18,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
    })),
    waterOrb: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7be2ff,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.62,
      roughness: 0.04,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    })),
    basinWater: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbbeeff,
      map: makeHydroCircleTex(),
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.36,
      roughness: 0.06,
      metalness: 0.14,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    })),
    porcelainFlask: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makePorcelainFlaskTex(),
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    cork: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa97d52,
      roughness: 0.86,
    })),
    amberBulb: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd48b48,
      roughness: 0.42,
      metalness: 0.08,
    })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x16449e,
      roughness: 0.82,
      metalness: 0.04,
    })),
  };

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 24,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  // =========================================================================
  // 1. R5 英雄级核心细致物品景 #1：「实验水晶水盆与悬空折射水球仪」
  //    坐标：(-2.05, 0, 2.38)，落于 hero / near / props 三机位黄金左前焦段
  // =========================================================================
  const heroBasinGroup = new THREE.Group();
  heroBasinGroup.name = 'water_class_hero_hydro_basin';
  heroBasinGroup.position.set(-2.05, 0, 2.38);
  heroBasinGroup.rotation.y = 0.24;

  // 1a. 落地接触阴影（严格去悬浮）
  heroBasinGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.32,
    opacity: 0.48,
    y: 0.008,
  }));

  // 1b. 八角雕瓣雪瓷大理石倒角基座（ExtrudeGeometry）
  const octShape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const r = 0.42;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) octShape.moveTo(px, py);
    else octShape.lineTo(px, py);
  }
  octShape.closePath();
  const plinthSlab = new THREE.Mesh(buildExtrudedPlanGeo(octShape, 0.09, 0.018), mats.snowMarble);
  plinthSlab.position.y = 0.095;
  plinthSlab.castShadow = true;
  plinthSlab.receiveShadow = true;
  heroBasinGroup.add(plinthSlab);

  // 1c. 车削雪瓷青金中柱（LatheGeometry）+ 鎏金束腰环
  const stemProfile = [
    new THREE.Vector2(0.002, 0.09),
    new THREE.Vector2(0.29, 0.09),
    new THREE.Vector2(0.25, 0.16),
    new THREE.Vector2(0.15, 0.26),
    new THREE.Vector2(0.125, 0.44),
    new THREE.Vector2(0.165, 0.50),
    new THREE.Vector2(0.115, 0.56),
    new THREE.Vector2(0.135, 0.72),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.28, 0.84),
    new THREE.Vector2(0.002, 0.84),
  ];
  const stemMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemProfile, 24)), mats.snowMarble);
  stemMesh.castShadow = true;
  heroBasinGroup.add(stemMesh);

  const waistLapis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.152, 0.152, 0.1, 16)), mats.lapis);
  waistLapis.position.y = 0.5;
  const collarGold1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.014, 8, 24)), mats.gold);
  collarGold1.rotation.x = Math.PI * 0.5;
  collarGold1.position.y = 0.555;
  const collarGold2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.016, 8, 24)), mats.gold);
  collarGold2.rotation.x = Math.PI * 0.5;
  collarGold2.position.y = 0.83;
  heroBasinGroup.add(waistLapis, collarGold1, collarGold2);

  // 1d. 鎏金三足卷草支脚（3 组 S 形 CatmullRom TubeGeometry + 铜爪脚垫）
  const pawGeo = tracker.geo(new THREE.SphereGeometry(0.044, 10, 8));
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.35;
    const legGroup = new THREE.Group();
    legGroup.rotation.y = ang;
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, 0.12, 0),
      new THREE.Vector3(0.36, 0.28, 0),
      new THREE.Vector3(0.21, 0.48, 0),
      new THREE.Vector3(0.26, 0.68, 0),
      new THREE.Vector3(0.37, 0.86, 0),
    ]);
    const legTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 22, 0.022, 8, false)), mats.gold);
    const paw = new THREE.Mesh(pawGeo, mats.bronze);
    paw.scale.set(1.25, 0.65, 1.0);
    paw.position.set(0.33, 0.11, 0);
    const finialTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.gold);
    finialTip.position.set(0.38, 0.88, 0);
    legGroup.add(legTube, paw, finialTip);
    heroBasinGroup.add(legGroup);
  }

  // 1e. 多层精雕实验水晶水盆（LatheGeometry 敞口晶碗 + 鎏金波纹唇沿 + 魔导刻度水面）
  const basinProfile = [
    new THREE.Vector2(0.002, 0.83),
    new THREE.Vector2(0.23, 0.835),
    new THREE.Vector2(0.34, 0.89),
    new THREE.Vector2(0.41, 0.99),
    new THREE.Vector2(0.435, 1.035),
    new THREE.Vector2(0.41, 1.045),
    new THREE.Vector2(0.375, 0.99),
    new THREE.Vector2(0.30, 0.90),
    new THREE.Vector2(0.18, 0.865),
    new THREE.Vector2(0.002, 0.865),
  ];
  const crystalBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basinProfile, 32)), mats.crystalGlass);
  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.425, 0.015, 8, 36)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.position.y = 1.04;
  const basinWaterDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.365, 32)), mats.basinWater);
  basinWaterDisc.rotation.x = -Math.PI * 0.5;
  basinWaterDisc.position.y = 0.985;

  // 盆口 6 枚微光水纹晶钉
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, mats.waterOrb);
    stud.position.set(Math.cos(a) * 0.425, 1.052, Math.sin(a) * 0.425);
    heroBasinGroup.add(stud);
  }
  heroBasinGroup.add(crystalBowl, rimGold, basinWaterDisc);

  // 1f. 悬空折射水球仪（3 重鎏金刻度星环 + 核心脉动折射水球 + 8 颗环绕水珠）
  const astrolabeRig = new THREE.Group();
  astrolabeRig.position.set(0, 1.38, 0);

  const astroOrb = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.135, 3)), mats.waterOrb);
  const astroCore = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.058, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f8ff }))
  );
  astrolabeRig.add(astroOrb, astroCore);

  const astroRingOuter = new THREE.Group();
  astroRingOuter.add(new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.285, 0.012, 8, 36)), mats.gold));
  const tickGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tk = new THREE.Mesh(tickGeo, mats.silver);
    tk.position.set(Math.cos(a) * 0.285, Math.sin(a) * 0.285, 0);
    astroRingOuter.add(tk);
  }

  const astroRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.01, 8, 32)), mats.gold);
  astroRingMid.rotation.set(Math.PI * 0.35, 0.4, 0);
  const astroRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.008, 8, 28)), mats.silver);
  astroRingInner.rotation.set(-0.55, 0.65, 0.3);
  astrolabeRig.add(astroRingOuter, astroRingMid, astroRingInner);

  // 8 颗公转折射微水珠
  const microBeadGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 8));
  const microBeads = [];
  for (let i = 0; i < 8; i++) {
    const bd = new THREE.Mesh(microBeadGeo, mats.waterOrb);
    astrolabeRig.add(bd);
    microBeads.push({
      mesh: bd,
      ang: (i / 8) * Math.PI * 2,
      rad: 0.21 + (i % 3) * 0.055,
      elev: ((i % 4) - 1.5) * 0.06,
      spd: 1.15 + (i % 3) * 0.38,
    });
  }

  // 水球仪柔和光晕（与交互脉冲联动）
  const astroHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astroHalo = new THREE.Sprite(astroHaloMat);
  astroHalo.scale.set(0.95, 0.95, 1);
  astrolabeRig.add(astroHalo);
  heroBasinGroup.add(astrolabeRig);

  // 1g. 侧翼附挂青铜实验托盘：5 支水系试液试管架 + 2 支车削水晶滴管
  const labWing = new THREE.Group();
  labWing.position.set(0.49, 0.85, 0.05);
  labWing.rotation.y = -0.25;

  // 托盘曲面青铜托臂（连向主柱腰部，严丝合缝无悬浮）
  const wingArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, -0.24, 0),
    new THREE.Vector3(-0.22, -0.14, 0),
    new THREE.Vector3(-0.08, -0.02, 0),
    new THREE.Vector3(0.0, 0.0, 0),
  ]);
  labWing.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wingArmCurve, 14, 0.016, 8, false)), mats.bronze));

  const trayDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.026, 18)), mats.walnut);
  const trayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.01, 6, 24)), mats.gold);
  trayRim.rotation.x = Math.PI * 0.5;
  trayRim.position.y = 0.016;
  labWing.add(trayDisc, trayRim);

  // 迷你胡桃木+黄铜 5 孔试管架
  const rackGroup = new THREE.Group();
  rackGroup.position.set(-0.03, 0.015, -0.05);
  const rBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.016, 0.075)), mats.walnutTrim);
  rBase.position.y = 0.008;
  const rTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.014, 0.068)), mats.walnutTrim);
  rTop.position.y = 0.135;
  [-0.125, 0.125].forEach((rx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.009, 0.13, 8)), mats.gold);
    post.position.set(rx, 0.072, 0);
    rackGroup.add(post);
  });
  rackGroup.add(rBase, rTop);

  const tubeGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.015, 0.205, 10));
  const tubeLipGeo = tracker.geo(new THREE.TorusGeometry(0.017, 0.003, 6, 12));
  const tubeCorkGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.012, 0.024, 8));
  const reagentCols = [0x38bdf8, 0x0ea5e9, 0x7dd3fc, 0x2563eb, 0x99f6e4];
  const reagentMats = [];
  for (let i = 0; i < 5; i++) {
    const tx = -0.092 + i * 0.046;
    const liqH = 0.085 + (i % 3) * 0.026;
    const rMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: reagentCols[i],
      emissive: new THREE.Color(reagentCols[i]),
      emissiveIntensity: 0.45,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
    }));
    reagentMats.push(rMat);
    const liq = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, liqH, 8)), rMat);
    liq.position.set(tx, 0.022 + liqH * 0.5, 0);
    const glass = new THREE.Mesh(tubeGlassGeo, mats.crystalGlass);
    glass.position.set(tx, 0.12, 0);
    const lip = new THREE.Mesh(tubeLipGeo, mats.silver);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.set(tx, 0.222, 0);
    const cork = new THREE.Mesh(tubeCorkGeo, mats.cork);
    cork.position.set(tx, 0.232, 0);
    rackGroup.add(liq, glass, lip, cork);
  }
  labWing.add(rackGroup);

  // 2 支精工车削玻璃滴管（LatheGeometry 锥尖玻璃管 + 琥珀胶头），置于雪瓷浅碟之上
  const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.072, 0.014, 16)), mats.snowMarble);
  dish.position.set(0.03, 0.02, 0.085);
  labWing.add(dish);

  const pipetteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.005, 0.035),
    new THREE.Vector2(0.010, 0.065),
    new THREE.Vector2(0.010, 0.145),
    new THREE.Vector2(0.014, 0.155),
    new THREE.Vector2(0.008, 0.16),
  ], 10));
  const bulbGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 8));
  for (let p = 0; p < 2; p++) {
    const pg = new THREE.Group();
    const shaft = new THREE.Mesh(pipetteGeo, mats.crystalGlass);
    const bulb = new THREE.Mesh(bulbGeo, mats.amberBulb);
    bulb.scale.set(0.95, 1.45, 0.95);
    bulb.position.y = 0.172;
    pg.add(shaft, bulb);
    pg.rotation.z = Math.PI * 0.5;
    pg.rotation.y = p === 0 ? 0.18 : -0.14;
    pg.position.set(0.095, 0.036, 0.065 + p * 0.038);
    labWing.add(pg);
  }
  heroBasinGroup.add(labWing);
  group.add(heroBasinGroup);

  // =========================================================================
  // 2. R5 英雄级核心细致物品景 #2：「安娜导师水系魔导手稿与薄荷红茶实验几」
  //    坐标：(1.82, 0, 2.38)，与水盆仪左右对称呼应，构筑 props / hero 黄金双主景
  // =========================================================================
  const legProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.04, 0.045),
    new THREE.Vector2(0.026, 0.085),
    new THREE.Vector2(0.032, 0.22),
    new THREE.Vector2(0.044, 0.26),
    new THREE.Vector2(0.03, 0.31),
    new THREE.Vector2(0.036, 0.54),
    new THREE.Vector2(0.048, 0.63),
    new THREE.Vector2(0.04, 0.72),
    new THREE.Vector2(0.044, 0.75),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const legRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.006, 6, 14));
  legRingGeo.rotateX(Math.PI * 0.5);
  const apronRosGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 0.02, 8));
  apronRosGeo.rotateX(Math.PI * 0.5);

  function createCarvedStudyTable({ width = 1.56, depth = 0.68, height = 0.80 } = {}) {
    const tg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.042;

    function makeSalonContour(wHalf, dVal) {
      const sh = new THREE.Shape();
      const r = dVal * 0.5;
      const straight = Math.max(0.05, wHalf - r);
      sh.moveTo(-straight, -r);
      sh.lineTo(straight, -r);
      sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
      sh.lineTo(-straight, r);
      sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
      sh.closePath();
      return sh;
    }

    const topMesh = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonContour(hw, depth), topThick, bevel), mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;

    const inlayMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonContour(hw - 0.05, depth - 0.05), 0.012, 0.004),
      mats.snowMarble
    );
    inlayMesh.position.y = height - 0.002;
    inlayMesh.receiveShadow = true;

    const apronMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonContour(hw - 0.055, depth - 0.055), 0.105, 0.007),
      mats.walnutTrim
    );
    apronMesh.position.y = height - topThick - bevel - 0.005;

    const shelfMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonContour(hw - 0.15, depth - 0.15), 0.022, 0.005),
      mats.walnutTrim
    );
    shelfMesh.position.y = 0.22;
    tg.add(topMesh, inlayMesh, apronMesh, shelfMesh);

    // 鎏金玫瑰饰钉
    const rHalf = depth * 0.5 - 0.018;
    const apronY = height - topThick - bevel - 0.058;
    [-1, 1].forEach((side) => {
      [-0.36, 0, 0.36].forEach((ox) => {
        const ros = new THREE.Mesh(apronRosGeo, mats.gold);
        ros.position.set(ox, apronY, side * rHalf);
        tg.add(ros);
      });
    });

    // 4 根车削胡桃木桌腿 + 鎏金箍环
    const legTopY = height - topThick - bevel - 0.018;
    const legScaleY = legTopY / 0.75;
    [
      [-hw + 0.32, -depth * 0.31],
      [hw - 0.32, -depth * 0.31],
      [-hw + 0.32, depth * 0.31],
      [hw - 0.32, depth * 0.31],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const c1 = new THREE.Mesh(legRingGeo, mats.gold);
      c1.position.set(lx, 0.055 * legScaleY, lz);
      const c2 = new THREE.Mesh(legRingGeo, mats.gold);
      c2.position.set(lx, 0.63 * legScaleY, lz);
      tg.add(leg, c1, c2);
    });

    // 桌底精确接触阴影
    tg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.34,
      d: depth + 0.34,
      opacity: 0.46,
      y: 0.008,
    }));

    return { group: tg, surfaceY: height + 0.002 };
  }

  const studyTable = createCarvedStudyTable({ width: 1.58, depth: 0.68, height: 0.80 });
  studyTable.group.position.set(1.82, 0, 2.38);
  studyTable.group.rotation.y = -0.18;

  // 左侧：安娜·贝尔导师水系魔导手稿与翻开流体图谱（H.createDetailedBookstack）
  const annaBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.6,
    seed: 14,
    withShadow: true,
  });
  annaBooks.position.set(-0.34, studyTable.surfaceY, 0.02);
  studyTable.group.add(annaBooks);

  // 右侧：课间雪瓷薄荷红茶具与三层点心架（H.createTeaServiceSet）
  const mintTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.56,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdce7f5,
    accentBlue: 0x1658eb,
  });
  mintTeaSet.position.set(0.36, studyTable.surfaceY, 0.03);
  studyTable.group.add(mintTeaSet);

  // 桌角后沿：青花雪瓷薄荷试液瓶（LatheGeometry + 接触阴影）
  const flaskGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.056, 0),
    new THREE.Vector2(0.052, 0.018),
    new THREE.Vector2(0.072, 0.085),
    new THREE.Vector2(0.064, 0.145),
    new THREE.Vector2(0.028, 0.185),
    new THREE.Vector2(0.036, 0.215),
    new THREE.Vector2(0.026, 0.222),
  ], 20));
  const flaskGroup = new THREE.Group();
  flaskGroup.position.set(0.02, studyTable.surfaceY, -0.2);
  flaskGroup.add(new THREE.Mesh(flaskGeo, mats.porcelainFlask));
  const flaskStop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), mats.waterOrb);
  flaskStop.position.y = 0.242;
  flaskGroup.add(flaskStop, H.createContactShadowDecal(tracker, { w: 0.16, d: 0.16, opacity: 0.34, y: 0.004 }));
  studyTable.group.add(flaskGroup);

  // 下层搁板：备用参考典籍叠放
  const shelfBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.52,
    seed: 29,
    withShadow: true,
  });
  shelfBooks.position.set(-0.18, 0.232, 0.0);
  studyTable.group.add(shelfBooks);

  // 翻阅手稿交互触发的暖金柔光精灵
  const manuscriptGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe49e,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const manuscriptGlow = new THREE.Sprite(manuscriptGlowMat);
  manuscriptGlow.position.set(-0.22, studyTable.surfaceY + 0.34, 0.06);
  manuscriptGlow.scale.set(1.25, 1.05, 1);
  studyTable.group.add(manuscriptGlow);

  group.add(studyTable.group);
  updaters.push((dt, elapsed) => {
    annaBooks.update(elapsed);
    mintTeaSet.update(elapsed);
  });

  // =========================================================================
  // 3. R5 描金框水系先贤/潮汐图谱油画（H.createOrnateFramePainting）
  //    ① 中景西翼地面雕花胡桃木画架（-6.35, 0, -2.85，精准填补诺艾儿课桌与控制台之间的空档）
  //    ②–③ 后墙双窗间空石壁（x = -10.8, +10.8, y = 5.15, z = -10.42）对称挂画
  //    所有画作 withPointLight: false（保持总新增 PointLight <= 2，顶灯条仍带自发光与暖光晕）
  // =========================================================================
  const hydroEasel = new THREE.Group();
  hydroEasel.position.set(-6.35, 0, -2.85);
  hydroEasel.rotation.y = 0.22;

  hydroEasel.add(H.createContactShadowDecal(tracker, {
    w: 1.54,
    d: 1.36,
    opacity: 0.45,
    y: 0.008,
  }));

  const easelFrame = new THREE.Group();
  easelFrame.rotation.x = -0.1;
  [-0.4, 0.4].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.42, 0.065)), mats.walnut);
    leg.position.set(lx * 0.72, 1.21, 0);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    leg.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.08, 8)), mats.gold);
    cap.position.set(lx * 1.04, 0.04, 0.01);
    easelFrame.add(leg, cap);
  });
  const eBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.9, 0.056, 0.052)), mats.walnutTrim);
  eBar.position.set(0, 0.42, 0);
  const eCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.1, 0.072)), mats.walnutTrim);
  eCrown.position.set(0, 2.46, 0);
  const eFin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), mats.gold);
  eFin.scale.set(0.85, 1.38, 0.85);
  eFin.position.set(0, 2.6, 0);

  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.072, 0.17)), mats.walnut);
  ledge.position.set(0, 0.94, 0.072);
  const ledgePad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.018, 0.11)), mats.velvetBlue);
  ledgePad.position.set(0, 0.985, 0.072);
  const plaqueBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.18, 0.024)), mats.gold);
  plaqueBack.position.set(0, 0.82, 0.086);
  const plaqueFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.58, 0.15)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: makeBrassPlaqueTex('潮汐谐振图谱', 'Tidal Harmonics · St. Asra'),
      roughness: 0.34,
      metalness: 0.28,
    }))
  );
  plaqueFace.position.set(0, 0.82, 0.1);
  easelFrame.add(eBar, eCrown, eFin, ledge, ledgePad, plaqueBack, plaqueFace);

  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 2.34, 0.06)), mats.walnut);
  backLeg.position.set(0, 1.13, -0.34);
  backLeg.rotation.x = 0.28;
  const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.044, 0.54)), mats.walnutTrim);
  brace.position.set(0, 0.52, -0.25);
  hydroEasel.add(backLeg, brace);

  const easelPainting = H.createOrnateFramePainting(tracker, {
    width: 1.22,
    height: 1.48,
    frameWidth: 0.11,
    subject: 'seascape',
    seed: 12,
    frameColor: 0xe6c87a,
    withLightBar: true,
    withPointLight: false,
  });
  easelPainting.position.set(0, 1.74, 0.06);
  easelFrame.add(easelPainting);
  hydroEasel.add(easelFrame);
  group.add(hydroEasel);

  const allPaintings = [easelPainting];
  const wallPaintingDefs = [
    { x: -10.8, y: 5.15, z: -10.42, w: 1.36, h: 1.78, subject: 'seascape', seed: 18 },
    { x: 10.8, y: 5.15, z: -10.42, w: 1.36, h: 1.78, subject: 'starry', seed: 27 },
  ];
  for (let i = 0; i < wallPaintingDefs.length; i++) {
    const wp = wallPaintingDefs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.11,
      subject: wp.subject,
      seed: wp.seed,
      frameColor: 0xe2be68,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(wp.x, wp.y, wp.z);
    group.add(p);
    allPaintings.push(p);
  }

  // =========================================================================
  // 4. R5 琉璃水蓝烛台灯柱（H.createCarvedLanternPost）
  //    总新增 PointLight 严格控制为 <= 2（仅内侧双灯柱在非软渲染时启用，外侧双灯柱仅柔光晕）
  // =========================================================================
  const lanternSpecs = [
    { x: -14.2, z: 2.66, height: 2.34, color: 0x9ce6ff, withLight: false },
    { x: -4.95, z: 2.66, height: 2.42, color: 0x8be2ff, withLight: !isSoftware },
    { x: 4.95, z: 2.66, height: 2.42, color: 0x8be2ff, withLight: !isSoftware },
    { x: 14.2, z: 2.66, height: 2.34, color: 0x9ce6ff, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'standing',
      color: ls.color,
      ironColor: 0x1d2d47,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 5. R6 次级微细节与生活烟火气：冬日雪瓷霜叶花盆、窗台垂藤、散落手稿纸页与晶露微石
  //    严守冬日雪瓷配色（frostBloom / ivy），绝不使用突兀亮粉
  // =========================================================================
  const planterUrnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.16, 0.045),
    new THREE.Vector2(0.11, 0.11),
    new THREE.Vector2(0.21, 0.24),
    new THREE.Vector2(0.24, 0.38),
    new THREE.Vector2(0.21, 0.44),
    new THREE.Vector2(0.25, 0.47),
    new THREE.Vector2(0.21, 0.48),
  ], 18));
  const urnRimGeo = tracker.geo(new THREE.TorusGeometry(0.242, 0.011, 6, 22));
  urnRimGeo.rotateX(Math.PI * 0.5);

  const foliageHandles = [];
  const planterSpecs = [
    { x: -11.6, z: 2.74, style: 'frostBloom', color: 0xdff4ff, seed: 101 },
    { x: 11.6, z: 2.74, style: 'frostBloom', color: 0xdff4ff, seed: 113 },
    { x: -6.95, z: 2.74, style: 'ivy', color: 0xcbe8e0, seed: 127 },
    { x: 6.95, z: 2.74, style: 'ivy', color: 0xcbe8e0, seed: 139 },
    { x: -14.2, z: -3.15, style: 'frostBloom', color: 0xe4f5ff, seed: 151 },
  ];
  for (let i = 0; i < planterSpecs.length; i++) {
    const ps = planterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    const urn = new THREE.Mesh(planterUrnGeo, mats.snowMarble);
    urn.castShadow = true;
    const uRim = new THREE.Mesh(urnRimGeo, mats.gold);
    uRim.position.y = 0.468;
    const uBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.012, 6, 22)), mats.lapis);
    uBand.rotation.x = Math.PI * 0.5;
    uBand.position.y = 0.34;
    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: ps.style,
      width: 0.78,
      height: 0.72,
      depth: 0.78,
      layers: isSoftware ? 4 : 6,
      color: ps.color,
      swayAmp: 0.022,
      withShadow: false,
      seed: ps.seed,
    });
    foliage.position.y = 0.44;
    pg.add(
      urn,
      uRim,
      uBand,
      foliage,
      H.createContactShadowDecal(tracker, { w: 0.78, d: 0.78, opacity: 0.42, y: 0.008 })
    );
    group.add(pg);
    foliageHandles.push({ handle: foliage, phase: i * 1.1 });
  }

  // 4 扇主哥特高窗窗台垂落冰藤绿意梢（冷调冬日 ivy，避免亮粉）
  [-13.2, -8.4, 8.4, 13.2].forEach((wx, idx) => {
    const sillVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.76,
      height: 0.78,
      depth: 0.24,
      layers: 3,
      color: 0xcbe8e2,
      swayAmp: 0.026,
      withShadow: false,
      seed: 211 + idx * 17,
    });
    sillVine.position.set(wx + (idx % 2 === 0 ? -1.08 : 1.08), 2.06, -10.12);
    group.add(sillVine);
    foliageHandles.push({ handle: sillVine, phase: 2.2 + idx * 0.9 });
  });

  // 散落的水纹羊皮笔记纸张 + 晶露微石（H.createGroundScatterCluster）
  const scatterClusters = [];
  const scatterDefs = [
    { type: 'papers', x: 1.55, z: 1.82, w: 1.15, d: 0.65, count: 6, scale: 0.82, color: 0x1658eb, y: 0.015, seed: 31 },
    { type: 'papers', x: -8.35, z: -2.02, w: 1.35, d: 0.7, count: 7, scale: 0.8, color: 0x1658eb, y: 0.015, seed: 43 },
    { type: 'pebbles', x: -1.62, z: -2.1, w: 1.4, d: 0.72, count: 10, scale: 0.62, color: 0xbbe8ff, y: 0.012, seed: 57 },
    { type: 'pebbles', x: 11.85, z: -2.28, w: 2.2, d: 0.56, count: 12, scale: 0.58, color: 0xbbe8ff, y: 0.012, seed: 71 },
  ];
  for (let i = 0; i < scatterDefs.length; i++) {
    const sd = scatterDefs[i];
    const cl = H.createGroundScatterCluster(tracker, {
      type: sd.type,
      count: sd.count,
      width: sd.w,
      depth: sd.d,
      scale: sd.scale,
      color: sd.color,
      y: sd.y,
      seed: sd.seed,
    });
    cl.position.set(sd.x, 0, sd.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // =========================================================================
  // 6. R7 前中景体积折射光尘（H.createSunbeamDustMotes）
  // =========================================================================
  const dustMotes = [];
  const moteSpecs = [
    { x: -2.05, y: 1.88, z: 2.1, w: 2.4, h: 2.6, d: 2.0, count: isSoftware ? 28 : 42, seed: 501 },
    { x: 1.65, y: 1.95, z: 1.45, w: 3.2, h: 3.0, d: 2.4, count: isSoftware ? 32 : 48, seed: 607 },
  ];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0xfff8e6],
      size: 20,
      opacity: 0.66,
      speed: 0.24,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 7. R8 新增 2 处原著感 [E] 微交互（带 H.createFloorMarker，间距 >= 2.08m）
  // =========================================================================
  const state = {
    basinIdx: 0,
    basinPulse: 0,
    manuscriptIdx: 0,
    manuscriptPulse: 0,
  };

  const interactDefs = [
    {
      id: 'hydro_basin_astrolabe',
      label: '端详实验水晶水盆与折射水球仪',
      prompt: '按 [E] 端详实验水晶水盆与折射水球仪',
      x: -2.15,
      z: 1.35,
      radius: 1.65,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = HYDRO_BASIN_NOTES[state.basinIdx % HYDRO_BASIN_NOTES.length];
        state.basinIdx++;
        state.basinPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('water');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.6, x: -2.05, y: 1.42, z: 2.38 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'anna_water_manuscript',
      label: '翻阅安娜导师的水系魔导手稿',
      prompt: '按 [E] 翻阅安娜导师的水系魔导手稿',
      x: 2.05,
      z: 1.35,
      radius: 1.65,
      markerColor: 0xe8c468,
      onInteract(api) {
        const msg = ANNA_MANUSCRIPT_NOTES[state.manuscriptIdx % ANNA_MANUSCRIPT_NOTES.length];
        state.manuscriptIdx++;
        state.manuscriptPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe49e, intensity: 4.0, x: 1.82, y: 1.25, z: 2.38 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // =========================================================================
  // 8. 帧更新：零 GC 预分配室内环境对象，驱动星环公转、水珠呼吸、烛火与微交互反馈
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.7,
    duskFactor: 0.34,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.18,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const t = typeof elapsed === 'number' ? elapsed : 0;
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor !== undefined ? e.sunFactor : 0.7;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.34);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.18;

    // 8a. 英雄水晶水盆与悬空折射水球仪：交互脉冲衰减 + 三环逆转 + 8 颗微水珠螺旋公转
    let basinSurge = 0;
    if (state.basinPulse > 0.001) {
      state.basinPulse = Math.max(0, state.basinPulse - safeDt * 0.62);
      basinSurge = Math.sin(state.basinPulse * Math.PI);
    }
    const spinBoost = 1.0 + basinSurge * 2.4;
    astrolabeRig.position.y = 1.38 + Math.sin(t * 2.05) * 0.036 + basinSurge * 0.08;
    astroOrb.rotation.y = t * 0.85 * spinBoost;
    astroOrb.scale.setScalar(1.0 + Math.sin(t * 3.1) * 0.045 + basinSurge * 0.14);
    astroCore.rotation.y = -t * 1.4;
    astroCore.rotation.x = t * 0.9;

    astroRingOuter.rotation.y = t * 0.55 * spinBoost;
    astroRingOuter.rotation.x = Math.sin(t * 0.7) * 0.22;
    astroRingMid.rotation.z = -t * 0.95 * spinBoost;
    astroRingMid.rotation.y = t * 0.42;
    astroRingInner.rotation.x = t * 1.25 * spinBoost;
    astroRingInner.rotation.z = Math.cos(t * 0.85) * 0.35;

    for (let i = 0; i < microBeads.length; i++) {
      const mb = microBeads[i];
      const a = mb.ang + t * mb.spd * (1.0 + basinSurge * 1.6);
      const r = mb.rad + basinSurge * 0.075;
      mb.mesh.position.set(
        Math.cos(a) * r,
        mb.elev + Math.sin(t * 2.4 + mb.ang * 2.0) * 0.032,
        Math.sin(a) * r
      );
      mb.mesh.scale.setScalar(0.88 + 0.18 * Math.sin(t * 3.4 + i) + basinSurge * 0.28);
    }

    mats.waterOrb.emissiveIntensity = 0.56 + indoorEnv.nightFactor * 0.38 + basinSurge * 0.95;
    mats.basinWater.emissiveIntensity = 0.32 + indoorEnv.nightFactor * 0.24 + basinSurge * 0.72;
    astroHaloMat.opacity = 0.42 + indoorEnv.nightFactor * 0.22 + basinSurge * 0.44;
    const haloSc = 0.92 + Math.sin(t * 2.2) * 0.08 + basinSurge * 0.48;
    astroHalo.scale.set(haloSc, haloSc, 1);

    for (let i = 0; i < reagentMats.length; i++) {
      reagentMats[i].emissiveIntensity = 0.42 + Math.sin(t * 2.6 + i * 1.2) * 0.1 + basinSurge * 0.65;
    }

    // 8b. 翻阅手稿暖金柔光脉冲衰减
    if (state.manuscriptPulse > 0.001) {
      state.manuscriptPulse = Math.max(0, state.manuscriptPulse - safeDt * 0.72);
      const p = Math.sin(state.manuscriptPulse * Math.PI);
      manuscriptGlowMat.opacity = p * 0.5;
      const sc = 1.15 + (1.0 - state.manuscriptPulse) * 0.42;
      manuscriptGlow.scale.set(sc, sc * 0.85, 1);
    } else if (manuscriptGlowMat.opacity > 0) {
      manuscriptGlowMat.opacity = 0;
    }

    // 8c. 画框顶灯、水蓝烛台灯柱、叶簇微摆、光尘、地坪微交互光环
    for (let i = 0; i < allPaintings.length; i++) {
      allPaintings[i].update(t + i * 0.5, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(t + i * 0.8, indoorEnv);
    }
    for (let i = 0; i < foliageHandles.length; i++) {
      const fh = foliageHandles[i];
      fh.handle.update(t + fh.phase, indoorEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(t, indoorEnv);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, t, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(t + i * 0.9);
    }
  }

  function dispose() {
    updaters.length = 0;
    foliageHandles.length = 0;
    scatterClusters.length = 0;
    dustMotes.length = 0;
    lanternPosts.length = 0;
    allPaintings.length = 0;
    interactMarkers.length = 0;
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
