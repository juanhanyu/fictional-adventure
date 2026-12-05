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

export const SCENE_META = {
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

export function buildScene(THREE, ctx) {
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
