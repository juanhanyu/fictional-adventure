/**
 * water_class.js
 * 阿斯拉 · 水系魔导教室（安娜·贝尔导师的明净阶梯魔导教室）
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
  leafType: 'maple',
  walkBounds: { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.25 },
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
 * 2048x1024 深海蓝晶石水系魔导黑板（底图 + 独立 Additive 发光符文层）
 * 手绘水元素流体动力学法阵、波浪微分方程曲线、魔力循环环路与古典魔导标注
 */
function createWaterBlackboardTextures(THREE, tracker, H) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { baseTex: null, glowTex: null };
  }
  const w = 1024;
  const h = 512;
  const scale = 2;

  // --- 底图 Canvas：2048x1024 高清深海蓝晶石黑板 + 柔和粉笔公式 ---
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = w * scale;
  baseCanvas.height = h * scale;
  const ctx = baseCanvas.getContext('2d');
  ctx.scale(scale, scale);

  // --- 发光层 Canvas：2048x1024 纯黑底 + 高亮青白水纹法阵（Additive 叠加） ---
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = w * scale;
  glowCanvas.height = h * scale;
  const gctx = glowCanvas.getContext('2d');
  gctx.scale(scale, scale);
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

  // 外框精细双线水波纹边框 + 顶部独立标题分隔线
  const drawFrame = (c, col, lw) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.lineWidth = lw * 0.55;
    c.strokeRect(28, 28, w - 56, h - 56);
    // 顶部题铭带细分隔线（y = 64）
    c.beginPath();
    c.moveTo(42, 64);
    c.lineTo(w - 42, 64);
    c.stroke();
    // 四角水滴菱花饰角
    const corners = [
      [34, 34],
      [w - 34, 34],
      [34, h - 34],
      [w - 34, h - 34],
    ];
    corners.forEach(([cxp, cyp]) => {
      c.beginPath();
      c.arc(cxp, cyp, 9, 0, Math.PI * 2);
      c.stroke();
    });
  };
  drawFrame(ctx, 'rgba(186,230,253,0.42)', 2.4);
  drawFrame(gctx, 'rgba(56,189,248,0.68)', 2.4);

  // 同步绘制核心水流体动力学法阵（中央，严格位于标题带下方与左右栏之间）
  const cx = w * 0.5;
  const cy = 282;
  const drawMagicCircle = (c, strokeMain, strokeSub, glowMode) => {
    c.save();
    if (glowMode) {
      c.shadowColor = '#38bdf8';
      c.shadowBlur = 12;
    }

    // 外、中、内三层共振同心圆
    [156, 136, 98, 56].forEach((r, idx) => {
      c.strokeStyle = idx % 2 === 0 ? strokeMain : strokeSub;
      c.lineWidth = idx === 0 ? 3.0 : 1.9;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.stroke();
    });

    // 外环 24 刻度水韵符文短线
    c.strokeStyle = strokeSub;
    c.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * 137, cy + Math.sin(a) * 137);
      c.lineTo(cx + Math.cos(a) * 155, cy + Math.sin(a) * 155);
      c.stroke();
    }

    // 交错双正方形（八芒流体相干结界）
    for (let rot = 0; rot < 2; rot++) {
      const off = rot * (Math.PI / 4);
      c.strokeStyle = rot === 0 ? strokeMain : strokeSub;
      c.lineWidth = 2.0;
      c.beginPath();
      for (let i = 0; i <= 4; i++) {
        const a = off + (i * Math.PI) / 2;
        const px = cx + Math.cos(a) * 134;
        const py = cy + Math.sin(a) * 134;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
    }

    // 八方位节点水滴徽记
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const nx = cx + Math.cos(a) * 136;
      const ny = cy + Math.sin(a) * 136;
      c.fillStyle = glowMode ? '#e0f2fe' : '#bae6fd';
      c.beginPath();
      c.arc(nx, ny, 6, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = strokeMain;
      c.lineWidth = 1.7;
      c.beginPath();
      c.arc(nx, ny, 11, 0, Math.PI * 2);
      c.stroke();
    }

    // 中心三叶流体涡旋线
    c.strokeStyle = strokeMain;
    c.lineWidth = 2.2;
    for (let k = 0; k < 3; k++) {
      const baseA = (k / 3) * Math.PI * 2;
      c.beginPath();
      for (let t = 0; t <= 40; t++) {
        const u = t / 40;
        const rad = 10 + u * 82;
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
    c.moveTo(cx, cy - 34);
    c.bezierCurveTo(cx + 26, cy - 2, cx + 24, cy + 30, cx, cy + 32);
    c.bezierCurveTo(cx - 24, cy + 30, cx - 26, cy - 2, cx, cy - 34);
    c.closePath();
    c.stroke();

    c.restore();
  };

  drawMagicCircle(ctx, 'rgba(219,234,254,0.82)', 'rgba(125,211,252,0.52)', false);
  drawMagicCircle(gctx, '#7dd3fc', '#38bdf8', true);

  const hasFantasyScript = Boolean(H && typeof H.drawFantasyScript === 'function');
  const drawChalkFantasy = (c, x, y, maxW, opts) => {
    if (hasFantasyScript) {
      H.drawFantasyScript(c, x, y, maxW, opts);
      return;
    }
    c.save();
    c.strokeStyle = opts.color || '#bae6fd';
    c.lineWidth = Math.max(1.4, (opts.size || 14) * 0.11);
    const sx = opts.align === 'center' ? x - maxW * 0.4 : x;
    const ex = opts.align === 'center' ? x + maxW * 0.4 : x + maxW * 0.8;
    c.beginPath();
    c.moveTo(sx, y);
    c.lineTo(ex, y);
    c.stroke();
    c.restore();
  };

  // --- 左侧面板：波浪微分方程与驻波谐振曲线（纯提瓦特/枫丹风矢量魔导花体公式，零汉字/拉丁字） ---
  const drawLeftPanel = (c, colMain, colAccent, glowMode) => {
    c.save();
    const glow = glowMode ? '#38bdf8' : undefined;
    if (glowMode) {
      c.shadowColor = '#38bdf8';
      c.shadowBlur = 9;
    }
    drawChalkFantasy(c, 48, 92, 266, {
      size: 17, color: colMain, accentColor: '#fef08a', align: 'left', seed: 1101, density: 0.86, glowColor: glow,
    });
    drawChalkFantasy(c, 50, 124, 262, {
      size: 13.5, color: colAccent, accentColor: colMain, align: 'left', seed: 1102, density: 0.90, glowColor: glow,
    });
    drawChalkFantasy(c, 50, 150, 246, {
      size: 13, color: colAccent, accentColor: colMain, align: 'left', seed: 1103, density: 0.84, glowColor: glow,
    });

    // 坐标系与双相位干涉波
    c.strokeStyle = colMain;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(54, 254);
    c.lineTo(314, 254);
    c.moveTo(58, 178);
    c.lineTo(58, 326);
    c.stroke();

    c.strokeStyle = colAccent;
    c.lineWidth = 2.3;
    c.beginPath();
    for (let x = 0; x <= 250; x += 3) {
      const env = Math.exp(-x * 0.0045);
      const y = 254 - Math.sin(x * 0.072) * 56 * env;
      if (x === 0) c.moveTo(58 + x, y);
      else c.lineTo(58 + x, y);
    }
    c.stroke();

    c.strokeStyle = glowMode ? '#e0f2fe' : 'rgba(254,240,138,0.72)';
    c.lineWidth = 1.7;
    c.beginPath();
    for (let x = 0; x <= 250; x += 3) {
      const y = 254 - Math.cos(x * 0.048) * 32;
      if (x === 0) c.moveTo(58 + x, y);
      else c.lineTo(58 + x, y);
    }
    c.stroke();

    // 下方层流 → 旋涡流线图 + 枫丹异世界花体标注
    drawChalkFantasy(c, 54, 356, 244, {
      size: 13.5, color: colMain, accentColor: '#fef08a', align: 'left', seed: 1104, density: 0.82, glowColor: glow,
    });
    c.strokeStyle = colAccent;
    c.lineWidth = 1.8;
    for (let row = 0; row < 4; row++) {
      const by = 384 + row * 22;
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

  // --- 右侧面板：三态塑形转化与魔力循环环路（纯提瓦特/枫丹风异世界魔导花体，零汉字/拉丁字） ---
  const drawRightPanel = (c, colMain, colAccent, glowMode) => {
    c.save();
    const glow = glowMode ? '#38bdf8' : undefined;
    if (glowMode) {
      c.shadowColor = '#38bdf8';
      c.shadowBlur = 9;
    }
    drawChalkFantasy(c, 696, 92, 268, {
      size: 17, color: colMain, accentColor: '#fef08a', align: 'left', seed: 1201, density: 0.84, glowColor: glow,
    });

    // 三态三角魔力循环环（圆心 838, 226，半径 62；三处节点配异世界魔导短铭）
    const rcx = 838;
    const rcy = 226;
    const nodes = [
      { x: rcx, y: rcy - 56, lx: rcx, ly: 146, seed: 1211 },
      { x: rcx - 56, y: rcy + 36, lx: rcx - 72, ly: 318, seed: 1212 },
      { x: rcx + 56, y: rcy + 36, lx: rcx + 72, ly: 318, seed: 1213 },
    ];
    c.strokeStyle = colAccent;
    c.lineWidth = 1.9;
    c.beginPath();
    c.arc(rcx, rcy + 2, 62, 0, Math.PI * 2);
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
      c.arc(n.x, n.y, 9, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = colMain;
      c.lineWidth = 1.8;
      c.stroke();
      drawChalkFantasy(c, n.lx, n.ly, 114, {
        size: 12.5, color: colMain, accentColor: '#fef08a', align: 'center', seed: n.seed, density: 0.82, glowColor: glow,
      });
    });

    // 底部导师板书要点与花体落款
    [356, 384, 412].forEach((ly, idx) => {
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.arc(704, ly, 2.8, 0, Math.PI * 2);
      c.fill();
      drawChalkFantasy(c, 716, ly, 246 - idx * 10, {
        size: 13.5, color: colAccent, accentColor: colMain, align: 'left', seed: 1220 + idx * 7, density: 0.85, glowColor: glow,
      });
    });
    drawChalkFantasy(c, 842, 450, 210, {
      size: 13.5,
      color: glowMode ? '#e0f2fe' : 'rgba(253,230,138,0.88)',
      accentColor: '#fef08a',
      align: 'center',
      seed: 1299,
      density: 0.78,
      withFlourish: true,
      glowColor: glow,
    });
    c.restore();
  };

  drawRightPanel(ctx, 'rgba(226,242,255,0.88)', 'rgba(125,211,252,0.85)', false);
  drawRightPanel(gctx, '#93c5fd', '#38bdf8', true);

  // 顶部专属题铭带（枫丹菱星花饰 + 提瓦特花体题铭，零汉字/拉丁字）
  const drawTitle = (c, col, glow) => {
    drawChalkFantasy(c, cx, 46, 520, {
      size: 19, color: col, accentColor: '#fef08a', align: 'center', seed: 1008, density: 0.78, withFlourish: true, glowColor: glow,
    });
  };
  drawTitle(ctx, 'rgba(254,243,199,0.92)');
  drawTitle(gctx, '#bae6fd', '#38bdf8');

  const baseTex = setSrgb(THREE, tracker.tex(new THREE.CanvasTexture(baseCanvas)));
  baseTex.anisotropy = 4;
  const glowTex = setSrgb(THREE, tracker.tex(new THREE.CanvasTexture(glowCanvas)));
  glowTex.anisotropy = 4;
  return { baseTex, glowTex };
}

/**
 * 512x256 诺艾儿靠窗草稿本双页（提瓦特/枫丹风异世界魔导花体笔记 + 收敛螺旋 + 笑脸水滴涂鸦）
 */
function createNoelleNotebookTexture(THREE, tracker, H) {
  if (typeof document === 'undefined' || !document.createElement) return null;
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

  // 左页：工整水系提瓦特花体手记（H.drawFantasyGlyphBlock）
  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 22, 16, 208, 108, {
      size: 11,
      lineHeight: 20,
      lines: 4,
      color: '#1d4ed8',
      titleColor: '#1e3a8a',
      accentColor: '#3b82f6',
      seed: 31201,
      withHeader: true,
      withDivider: false,
      withInitialCrest: false,
      withWaxSeal: false,
    });
  }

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

  // 右页：给希尔维亚的枫丹风花体批注 + 可爱水滴涂鸦
  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 274, 16, 208, 96, {
      size: 11,
      lineHeight: 20,
      lines: 3,
      color: '#0369a1',
      titleColor: '#1e3a8a',
      accentColor: '#c89e4b',
      seed: 31202,
      withHeader: true,
      withDivider: false,
      withInitialCrest: false,
      withWaxSeal: false,
    });
  }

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
 * 1024x128 蓝金符文铜边贴图（底图 + 自发光水纹符文层）
 * 用于中央曲线大理石演示池外沿青金石黄铜铭带
 */
function createPoolRuneBandTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { baseTex: null, glowTex: null };
  }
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

/**
 * 512x512 雪瓷白 + 皇家蓝 + 冰晶青 + 香槟金细嵌线明渠马赛克瓷砖纹理
 * 供下沉式导水明渠与演示池外环水渠池底使用
 */
function createAquaMosaicBedTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');

  // 瓷缝底色（温润浅海灰青）
  ctx.fillStyle = '#5f7d99';
  ctx.fillRect(0, 0, sz, sz);

  const cells = 16;
  const step = sz / cells;
  const pal = ['#eef7ff', '#d6ecff', '#1b5fd9', '#2b86ea', '#73ccf8', '#e5f2fe'];

  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x = col * step;
      const y = row * step;
      const isBorder = row === 0 || row === cells - 1 || col === 0 || col === cells - 1;
      const isDiag = ((row + col) % 4 === 0) || ((row - col + 16) % 4 === 0);
      const isGoldAccent = (row === 1 || row === cells - 2) && (col % 2 === 0);
      let fill = pal[(row * 3 + col * 5) % pal.length];
      if (isBorder) fill = '#1649a8';
      else if (isGoldAccent) fill = '#d8b76a';
      else if (isDiag) fill = (row + col) % 2 === 0 ? '#1b62de' : '#65c4f5';
      else fill = (row + col) % 2 === 0 ? '#edf6ff' : '#cfe8fc';

      ctx.fillStyle = fill;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // 釉面左上微高光
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + 3, y + 3, step - 6, 3);
    }
  }

  const tex = setSrgb(THREE, tracker.tex(new THREE.CanvasTexture(c)));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 角色双靴正下方双椭圆柔和径向高斯接触 AO 阴影（防 Z-fighting y = groundY + 0.008）
 * 中心不透明度 0.58~0.66，边缘柔和羽化，彻底消除 2x 特写浮空贴纸感
 */
function createDualBootContactShadow(THREE, tracker, {
  width = 1.04,
  depth = 0.52,
  bootSep = 0.145,
  rx = 0.20,
  rz = 0.118,
  centerOpacity = 0.62,
  y = 0.008,
  name = 'dual_boot_contact_shadow',
} = {}) {
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uSize: { value: new THREE.Vector2(width, depth) },
      uBootSep: { value: bootSep },
      uBootRad: { value: new THREE.Vector2(rx, rz) },
      uOpacity: { value: Math.max(0.58, Math.min(0.66, centerOpacity)) },
      uColor: { value: new THREE.Color(0x0d1526) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec2 uSize;
      uniform float uBootSep;
      uniform vec2 uBootRad;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * uSize;
        vec2 dL = (p - vec2(-uBootSep, 0.0)) / max(uBootRad, vec2(0.02));
        vec2 dR = (p - vec2(uBootSep, 0.0)) / max(uBootRad, vec2(0.02));
        float gL = exp(-dot(dL, dL) * 2.15);
        float gR = exp(-dot(dR, dR) * 2.15);
        vec2 dBridge = p / vec2(uBootSep + uBootRad.x * 1.18, uBootRad.y * 1.38);
        float bridge = exp(-dot(dBridge, dBridge) * 2.4) * 0.42;
        float combined = clamp(max(max(gL, gR), bridge) + min(gL, gR) * 0.14, 0.0, 1.0);
        // 四周软羽化防边界硬切
        vec2 edge = smoothstep(0.0, 0.16, vUv) * smoothstep(1.0, 0.84, vUv);
        float alpha = combined * edge.x * edge.y * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, 1, 1));
  geo.rotateX(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.y = y;
  mesh.renderOrder = 2;
  mesh.userData.isDualBootContactShadow = true;
  return mesh;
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

  // 公共高质量 PBR 建筑材质（室内温润陈年胡桃/橡木地板：roughness 0.56, clearcoat 0, envMapIntensity 0.30，零塑料油光）
  const oakFloorTex = cloneTiledTex(worldTex?.woodPlanks?.('pale')?.map, 13, 6);
  const floorMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: oakFloorTex,
    ...safePbrProps('walnut', 13, 6, { useNormal: true, normalScale: 0.24, useRoughness: false }),
    color: 0xeadbc5,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.0,
    clearcoatRoughness: 1.0,
    envMapIntensity: 0.30,
  }));
  floorMat.name = 'water_class_dry_oak_floor';

  const carvedMarbleRaw = worldTex?.carvedMarble?.() || null;
  const carvedMarbleBaseTex = (carvedMarbleRaw && typeof carvedMarbleRaw.clone === 'function')
    ? carvedMarbleRaw
    : (carvedMarbleRaw?.map && typeof carvedMarbleRaw.map.clone === 'function' ? carvedMarbleRaw.map : null);
  const carvedMarbleNormSrc = carvedMarbleRaw?.userData?.normalMap || carvedMarbleRaw?.normalMap || worldTex?.normals?.marble || null;
  const carvedMarbleRoughSrc = carvedMarbleRaw?.userData?.roughnessMap || carvedMarbleRaw?.roughnessMap || worldTex?.roughness?.marble || null;
  const carvedMarblePbr = (rx = 2, ry = 2, normalScale = 0.34) => {
    const out = {};
    const m = cloneTiledTex(carvedMarbleBaseTex, rx, ry);
    if (m) out.map = m;
    const n = cloneTiledTex(carvedMarbleNormSrc, rx, ry);
    if (n) {
      out.normalMap = n;
      out.normalScale = new THREE.Vector2(normalScale, normalScale);
    } else {
      Object.assign(out, safePbrProps('marble', rx, ry, { useNormal: true, normalScale }));
    }
    const r = cloneTiledTex(carvedMarbleRoughSrc, rx, ry);
    if (r) out.roughnessMap = r;
    return out;
  };

  const porcelainWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...carvedMarblePbr(8, 3, 0.28),
    color: 0xeaf1fa,
    roughness: 0.54,
    metalness: 0.06,
  }));

  const sideWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...carvedMarblePbr(4, 3, 0.28),
    color: 0xe2ecf8,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const marbleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...carvedMarblePbr(2, 2, 0.28),
    color: 0xf1f6fc,
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.0,
    clearcoatRoughness: 1.0,
    envMapIntensity: 0.38,
  }));

  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...carvedMarblePbr(2, 2, 0.34),
    color: 0xcbd8ea,
    roughness: 0.46,
    metalness: 0.08,
  }));

  // 阶梯课桌与石砌地台专用纯净整石雪瓷大理石 PBR 材质（彻底剥离砖缝斑马纹）
  const deskMasonryMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...carvedMarblePbr(2.5, 1.4, 0.34),
    color: 0xdce7f5,
    roughness: 0.50,
    metalness: 0.06,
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
    roughness: 0.54,
    metalness: 0.05,
    clearcoat: 0.0,
    clearcoatRoughness: 1.0,
    envMapIntensity: 0.36,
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

  // 地面低反光微哑雪瓷大理石镶边材质（matte-honed 0.46，与陈年橡木/胡桃木地板 0.56 形成克制质感对比）
  const floorMarbleTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...carvedMarblePbr(4, 1, 0.22),
    color: 0xeaf1fa,
    roughness: 0.46,
    metalness: 0.03,
    envMapIntensity: 0.34,
  }));

  // 大教堂彩窗专用锐利深铅条材质（#1E2538，严控零泛灰）
  const leadCameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    roughness: 0.56,
    metalness: 0.68,
  }));

  // 共享高清青白马赛克瓷砖渠底材质（下沉式明渠与中央环形水渠通用）
  const aquaMosaicBaseTex = createAquaMosaicBedTexture(THREE, tracker);
  function makeMosaicBedMat(rx = 1, ry = 1) {
    const mTex = aquaMosaicBaseTex ? cloneTiledTex(aquaMosaicBaseTex, rx, ry) : null;
    return tracker.mat(new THREE.MeshStandardMaterial({
      map: mTex,
      color: mTex ? 0xe8f4ff : 0x2664b8,
      roughness: 0.42,
      metalness: 0.06,
      envMapIntensity: 0.32,
    }));
  }

  // --- 1.1 地板与雪瓷镶边（横向 x ∈ [-27, 27]，纵深 z ∈ [-11.5, 9.0] 无穿帮） ---
  const mainFloor = tracker.mesh(new THREE.PlaneGeometry(54, 20.5), floorMat);
  mainFloor.name = 'water_class_main_floor';
  mainFloor.rotation.x = -Math.PI * 0.5;
  mainFloor.position.set(0, 0, -1.25);
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  // 齐平微嵌亚光雪瓷与黄铜细镶边（h <= 0.004，严格避让中央演示池 |x| > 2.45 与星穹图书馆拱门台阶）
  const backInlaySpans = [
    { x0: -16.2, x1: -2.45 },
    { x0: 2.45, x1: 5.72 },
    { x0: 9.08, x1: 16.2 },
  ];
  backInlaySpans.forEach(({ x0, x1 }) => {
    const len = x1 - x0;
    const cxSpan = (x0 + x1) * 0.5;
    const strip = tracker.mesh(new THREE.BoxGeometry(len, 0.0035, 0.16), floorMarbleTrimMat);
    strip.position.set(cxSpan, 0.0018, -2.5);
    strip.receiveShadow = true;
    const brassLine = tracker.mesh(new THREE.BoxGeometry(len, 0.004, 0.026), brassMat);
    brassLine.position.set(cxSpan, 0.0022, -2.5);
    group.add(strip, brassLine);
  });
  const frontInlayStrip = tracker.mesh(new THREE.BoxGeometry(32.4, 0.0035, 0.16), floorMarbleTrimMat);
  frontInlayStrip.position.set(0, 0.0018, 2.95);
  frontInlayStrip.receiveShadow = true;
  const frontInlayBrass = tracker.mesh(new THREE.BoxGeometry(32.4, 0.004, 0.026), brassMat);
  frontInlayBrass.position.set(0, 0.0022, 2.95);
  group.add(frontInlayStrip, frontInlayBrass);

  // 地板中央：升级版「下沉式雪瓷大理石 + 香槟金镶边环形明渠」（环抱中央曲线大理石演示水池，z = -3.65）
  const moatGroup = new THREE.Group();
  moatGroup.name = 'water_class_pool_moat_channel';
  moatGroup.position.set(0, 0, -3.65);

  // 中心实心雪瓷承托圆台（紧托演示池莲瓣基座 r <= 1.44，彻底封严内圈不漏缝）
  const daisBase = tracker.mesh(new THREE.CylinderGeometry(1.42, 1.46, 0.14, 32), marbleMat);
  daisBase.position.y = 0.07;
  daisBase.receiveShadow = true;
  moatGroup.add(daisBase);

  const daisInnerGoldRing = tracker.mesh(new THREE.TorusGeometry(1.44, 0.024, 8, 40), brassMat);
  daisInnerGoldRing.rotation.x = Math.PI * 0.5;
  daisInnerGoldRing.position.y = 0.145;
  moatGroup.add(daisInnerGoldRing);

  // 外围下沉明渠实心雪瓷大理石环壁（r ∈ [1.94, 2.12], 高 0.165m，倒角收口绝不外露底板）
  const moatWallShape = new THREE.Shape();
  moatWallShape.absarc(0, 0, 2.11, 0, Math.PI * 2, false);
  const moatWallHole = new THREE.Path();
  moatWallHole.absarc(0, 0, 1.94, 0, Math.PI * 2, true);
  moatWallShape.holes.push(moatWallHole);
  const moatWallGeo = tracker.geo(new THREE.ExtrudeGeometry(moatWallShape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 48,
  }));
  moatWallGeo.rotateX(-Math.PI * 0.5);
  const moatOuterWall = new THREE.Mesh(moatWallGeo, marbleMat);
  moatOuterWall.position.y = 0.014;
  moatOuterWall.castShadow = true;
  moatOuterWall.receiveShadow = true;
  moatGroup.add(moatOuterWall);

  // 环形明渠外沿双道香槟金镶边（顶嵌环 + 外底压脚环，严丝合缝遮挡地板接缝）
  const daisBrassRing = tracker.mesh(new THREE.TorusGeometry(2.025, 0.022, 8, 48), brassMat);
  daisBrassRing.rotation.x = Math.PI * 0.5;
  daisBrassRing.position.y = 0.174;
  const moatFootBrassRing = tracker.mesh(new THREE.TorusGeometry(2.125, 0.018, 6, 48), brassMat);
  moatFootBrassRing.rotation.x = Math.PI * 0.5;
  moatFootBrassRing.position.y = 0.016;
  moatGroup.add(daisBrassRing, moatFootBrassRing);

  // 环形明渠渠底青白马赛克瓷砖（r ∈ [1.41, 1.95]，严格收口于外石壁内侧，零渗漏！）
  const moatMosaicBed = tracker.mesh(
    new THREE.RingGeometry(1.41, 1.95, 48),
    makeMosaicBedMat(3, 3)
  );
  moatMosaicBed.rotation.x = -Math.PI * 0.5;
  moatMosaicBed.position.y = 0.018;
  moatMosaicBed.receiveShadow = true;
  moatGroup.add(moatMosaicBed);

  // 环形明渠内嵌 3A 清澈流动水面（与中央演示水池同等 fountain 3A 水准，低泡沫、清澈透底焦散）
  const poolMoatWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 1.95,
    preset: 'fountain',
    bedStyle: 'mosaic',
    flowDir: [0.65, 0.76],
    flowSpeed: 0.42,
    maxDepth: 0.68,
    moonPath: false,
    lanterns: [
      { x: 0.0, y: 2.28, z: -3.65, color: 0x5cc8ff, intensity: 0.56 },
      { x: -9.6, y: 8.48, z: -3.2, color: 0xffd996, intensity: 0.36 },
      { x: 0.0, y: 8.62, z: -3.2, color: 0xffd996, intensity: 0.40 },
      { x: 9.6, y: 8.48, z: -3.2, color: 0xffd996, intensity: 0.36 },
    ],
  });
  poolMoatWater.mesh.name = 'water_class_pool_moat_water';
  poolMoatWater.mesh.position.y = 0.122;
  poolMoatWater.mesh.renderOrder = 1;
  if (poolMoatWater.uniforms) {
    if (poolMoatWater.uniforms.uFoamStrength) poolMoatWater.uniforms.uFoamStrength.value = 0.04;
    if (poolMoatWater.uniforms.uCausticStrength) poolMoatWater.uniforms.uCausticStrength.value = 1.04;
  }
  moatGroup.add(poolMoatWater.mesh);
  group.add(moatGroup);

  // 沉稳嵌入黄铜魔导暗槽（常态零亮青发光，彻底封堵左上水晶基座旁木地板与石阶接缝亮青细边；仅激活法阵时渐亮）
  const conduitMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x866b41,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.0,
    roughness: 0.46,
    metalness: 0.68,
    envMapIntensity: 0.35,
  }));
  const conduit1 = tracker.mesh(new THREE.BoxGeometry(0.68, 0.003, 0.048), conduitMat);
  conduit1.position.set(-2.46, 0.0018, -3.144);
  conduit1.rotation.y = 0.2064;
  const conduit2 = tracker.mesh(new THREE.BoxGeometry(0.056, 0.003, 2.25), conduitMat);
  conduit2.position.set(0, 0.0018, -6.78);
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
  const colGeo = tracker.geo(new THREE.CylinderGeometry(0.34, 0.39, 8.2, 16));
  const colonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.115, 0.125, 8.1, 10));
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
  const shaftBandGeo = tracker.geo(new THREE.TorusGeometry(0.415, 0.038, 8, 22));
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

    // 4 束附壁细柱深度嵌合主柱芯 50% 以上（零竹笼透缝，典雅整体哥特簇柱）
    const subOffsets = [
      [0.255, 0.125],
      [-0.255, 0.125],
      [0, 0.285],
      [0, -0.285],
    ];
    subOffsets.forEach(([ox, oz]) => {
      const sub = new THREE.Mesh(colonnetteGeo, stoneTrimMat);
      sub.position.set(ox, 4.6, oz);
      pGroup.add(sub);
    });

    // 腰线与柱头双鎏金束柱环 + 青金石腰饰（避开 y = 4.55 壁灯位）
    [1.62, 5.42, 8.26].forEach((ry, ri) => {
      const ring = new THREE.Mesh(shaftBandGeo, ri === 1 ? lapisMat : brassMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = ry;
      pGroup.add(ring);
    });

    pGroup.add(shaft, base, cap, abacus);
    pGroup.position.set(px, 0, pz);
    group.add(pGroup);
  });

  // 后墙远翼实墙段哥特拱廊壁柱（移除 ±10.8 柱位，为双幅描金油画保留完整无遮挡石壁画龛）
  const backArcadePierXs = [-15.4, 15.4];
  const arcadeShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.15, 0.175, 6.85, 10));
  const arcadeBaseGeo = tracker.geo(new THREE.BoxGeometry(0.52, 0.36, 0.42));
  const arcadeCapGeo = tracker.geo(new THREE.CylinderGeometry(0.26, 0.15, 0.32, 8));
  backArcadePierXs.forEach((ax) => {
    const ag = new THREE.Group();
    ag.position.set(ax, 1.58, -10.36);
    const s1 = new THREE.Mesh(arcadeShaftGeo, marbleMat);
    s1.position.y = 3.45;
    const b1 = new THREE.Mesh(arcadeBaseGeo, stoneTrimMat);
    b1.position.y = 0.18;
    const c1 = new THREE.Mesh(arcadeCapGeo, marbleMat);
    c1.position.y = 6.95;
    const g1 = tracker.mesh(new THREE.TorusGeometry(0.195, 0.025, 8, 16), brassMat);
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

  // 后墙中央高耸哥特尖拱礼赞框（起拱于 y = 6.45, x = ±5.15，严格外包黑板四角与两侧附柱，拱顶 y = 9.65 舒展框住玫瑰圆窗）
  [-1, 1].forEach((side) => {
    const outerCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(side * 5.15, 6.45, -10.34),
      new THREE.Vector3(side * 5.15, 8.48, -10.34),
      new THREE.Vector3(0, 9.68, -10.34)
    );
    const innerGoldCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(side * 4.92, 6.45, -10.22),
      new THREE.Vector3(side * 4.92, 8.34, -10.22),
      new THREE.Vector3(0, 9.46, -10.22)
    );
    const archStone = tracker.mesh(new THREE.TubeGeometry(outerCurve, 28, 0.21, 10, false), marbleMat);
    const archGoldTrim = tracker.mesh(new THREE.TubeGeometry(innerGoldCurve, 28, 0.048, 8, false), brassMat);
    const springCorbel = tracker.mesh(new THREE.BoxGeometry(0.46, 0.34, 0.42), stoneTrimMat);
    springCorbel.position.set(side * 5.15, 6.32, -10.34);
    group.add(archStone, archGoldTrim, springCorbel);
  });
  const centerFinial = tracker.mesh(new THREE.OctahedronGeometry(0.28, 0), brassMat);
  centerFinial.scale.set(0.85, 1.35, 0.65);
  centerFinial.position.set(0, 9.86, -10.26);
  group.add(centerFinial);

  const roseCrest = H.createRoseWindow(tracker, { radius: 1.02, theme: 'stained_rose_cathedral_violet' });
  roseCrest.group.position.set(0, 7.92, -10.38);
  // 校准大教堂蓝青紫宝石彩玻自发光区间（0.72–0.92，零 #FFFFFF 过曝）+ 锐利 #1E2538 铅条辐射网格
  if (roseCrest.glassMat) {
    roseCrest.glassMat.color.setHex(0xc2d4ff);
    roseCrest.glassMat.emissive.setHex(0x7694ff);
    roseCrest.glassMat.emissiveIntensity = 0.80;
    roseCrest.glassMat.envMapIntensity = 0.44;
    roseCrest.glassMat.roughness = 0.20;
    roseCrest.glassMat.metalness = 0.06;
    roseCrest.glassMat.needsUpdate = true;
  }
  {
    const cameRingOuter = tracker.mesh(new THREE.TorusGeometry(0.86, 0.011, 6, 40), leadCameMat);
    cameRingOuter.position.z = -0.018;
    const cameRingMid = tracker.mesh(new THREE.TorusGeometry(0.48, 0.009, 6, 32), leadCameMat);
    cameRingMid.position.z = -0.018;
    const cameSpokeGeo = tracker.geo(new THREE.BoxGeometry(0.012, 1.94, 0.010));
    for (let s = 0; s < 6; s++) {
      const sp = new THREE.Mesh(cameSpokeGeo, leadCameMat);
      sp.rotation.z = (s / 6) * Math.PI;
      sp.position.z = -0.018;
      roseCrest.group.add(sp);
    }
    roseCrest.group.add(cameRingOuter, cameRingMid);
  }
  // 压低第 5 束玫瑰窗体积光（彻底告别遮白黑板中心的白雾墙！）
  if (roseCrest.shaft) {
    const rShaftMat = roseCrest.shaft.material || (roseCrest.shaft.mesh && roseCrest.shaft.mesh.material);
    if (roseCrest.shaft.mesh) {
      roseCrest.shaft.mesh.scale.set(0.82, 0.90, 0.82);
    }
    if (rShaftMat && rShaftMat.uniforms) {
      if (rShaftMat.uniforms.uReadability) rShaftMat.uniforms.uReadability.value = 0.48;
      if (rShaftMat.uniforms.uColor) rShaftMat.uniforms.uColor.value.setHex(0xb8e0ff);
      if (rShaftMat.uniforms.uOpacity) rShaftMat.uniforms.uOpacity.value = 0.072;
    }
    if (typeof roseCrest.shaft.setState === 'function') {
      roseCrest.shaft.setState(0xb8e0ff, 0.072, 0);
    }
  }
  roseCrest.group.traverse((obj) => {
    if (obj && obj.isMesh && (obj.material === roseCrest.glassMat || (obj.geometry && obj.geometry.type === 'CircleGeometry' && obj.material && obj.material.emissiveMap))) {
      obj.userData.isRoseWindowPane = true;
    }
  });
  group.add(roseCrest.group);

  // --- 1.3 三向精准建筑门廊（对应 academy_cloister / library / ice_class，已彻底移除全部门牌/墙匾） ---

  // 辅助：构建精雕石花饰壁座 + S 曲黄铜灯臂 + 刻面水晶灯笼壁灯（支持按墙面法向正确旋转）
  const wallSconces = [];
  const doorTransoms = [];
  const transomScratchColor = new THREE.Color();
  const sconceRosetteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.155, 0.028),
    new THREE.Vector2(0.118, 0.052),
    new THREE.Vector2(0.068, 0.072),
    new THREE.Vector2(0.002, 0.076),
  ], 12));
  sconceRosetteGeo.rotateX(Math.PI * 0.5);
  const sconceBrassCollarGeo = tracker.geo(new THREE.TorusGeometry(0.132, 0.014, 6, 16));
  const sconceArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0.05),
    new THREE.Vector3(0, -0.09, 0.16),
    new THREE.Vector3(0, -0.03, 0.27),
    new THREE.Vector3(0, 0.08, 0.29),
  ]);
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceArmCurve, 14, 0.018, 8, false));
  const sconceBobecheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.015),
    new THREE.Vector2(0.105, 0.055),
    new THREE.Vector2(0.118, 0.075),
    new THREE.Vector2(0.096, 0.078),
    new THREE.Vector2(0.002, 0.04),
  ], 12));
  const sconceLanternGeo = tracker.geo(new THREE.CylinderGeometry(0.112, 0.086, 0.30, 6));
  const sconceCrownGeo = tracker.geo(new THREE.TorusGeometry(0.114, 0.012, 6, 12));
  sconceCrownGeo.rotateX(Math.PI * 0.5);
  const sconceFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const sconceIronPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.36, 0.04));
  const sconceIronBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.27, 6));
  const sconceIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x384354,
    roughness: 0.42,
    metalness: 0.84,
  }));

  function buildWallSconce(x, y, z, colorHex = 0xffd78a, withLight = false, rotY = 0) {
    const sg = new THREE.Group();
    const backPlate = new THREE.Mesh(sconceIronPlateGeo, sconceIronMat);
    backPlate.position.set(0, -0.07, 0.006);
    const ironBrace = new THREE.Mesh(sconceIronBraceGeo, sconceIronMat);
    ironBrace.position.set(0, -0.13, 0.12);
    ironBrace.rotation.x = 0.84;
    const rosette = new THREE.Mesh(sconceRosetteGeo, marbleMat);
    const rosetteRing = new THREE.Mesh(sconceBrassCollarGeo, brassMat);
    rosetteRing.position.z = 0.032;
    const arm = new THREE.Mesh(sconceArmGeo, brassMat);
    const bobeche = new THREE.Mesh(sconceBobecheGeo, brassMat);
    bobeche.position.set(0, 0.06, 0.29);

    const bulbMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff8e8,
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 0.88,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    }));
    const lantern = new THREE.Mesh(sconceLanternGeo, bulbMat);
    lantern.position.set(0, 0.275, 0.29);
    const topCrown = new THREE.Mesh(sconceCrownGeo, brassMat);
    topCrown.position.set(0, 0.425, 0.29);
    const botFinial = new THREE.Mesh(sconceFinialGeo, brassMat);
    botFinial.scale.set(0.8, 1.45, 0.8);
    botFinial.position.set(0, 0.01, 0.29);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: colorHex,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.275, 0.29);
    halo.scale.set(1.05, 1.05, 1);

    sg.add(backPlate, ironBrace, rosette, rosetteRing, arm, bobeche, lantern, topCrown, botFinial, halo);
    let pt = null;
    if (withLight) {
      pt = new THREE.PointLight(colorHex, 1.35, 9, 1.7);
      pt.position.set(0, 0.28, 0.48);
      sg.add(pt);
    }
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;
    group.add(sg);
    wallSconces.push({ bulbMat, haloMat, pt, phase: x * 0.7 + z });
    return sg;
  }

  // 黑板两侧后柱暖金水晶壁灯（贴合主柱前肋，无环切穿）
  buildWallSconce(-5.4, 4.55, -9.80, 0xffd78a, false, 0);
  buildWallSconce(5.4, 4.55, -9.80, 0xffd78a, false, 0);

  // (1) 左侧：雪瓷哥特双开橡木教室大门 → academy_cloister (x = -14.6, z = 0.6)
  {
    const leftDoorGroup = new THREE.Group();
    leftDoorGroup.position.set(-16.9, 0, 0.30);
    leftDoorGroup.rotation.y = Math.PI * 0.5;

    // 侧门雪瓷门墙与尖拱门框（收窄至 3.36m 宽，距 z=2.8 侧柱留足 21cm 净距，杜绝穿柱）
    const surround = tracker.mesh(new THREE.BoxGeometry(3.36, 6.2, 0.52), marbleMat);
    surround.position.set(0, 3.1, -0.22);
    const doorCrown = tracker.mesh(new THREE.BoxGeometry(3.52, 0.16, 0.60), stoneTrimMat);
    doorCrown.position.set(0, 6.22, -0.22);
    const doorArch = tracker.mesh(new THREE.TorusGeometry(1.44, 0.18, 10, 24, Math.PI), stoneTrimMat);
    doorArch.position.set(0, 3.55, 0.14);
    leftDoorGroup.add(surround, doorCrown, doorArch);

    // 双开温润橡木门扇（带深木凹凸框与黄铜门环）
    [-0.66, 0.66].forEach((dx) => {
      const leaf = tracker.mesh(new THREE.BoxGeometry(1.26, 3.6, 0.16), oakWoodMat);
      leaf.position.set(dx, 1.8, 0.08);
      const panelT = tracker.mesh(new THREE.BoxGeometry(0.90, 1.25, 0.06), darkOakMat);
      panelT.position.set(dx, 2.55, 0.16);
      const panelB = tracker.mesh(new THREE.BoxGeometry(0.90, 1.15, 0.06), darkOakMat);
      panelB.position.set(dx, 1.0, 0.16);
      const ring = tracker.mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 14), brassMat);
      ring.position.set(dx > 0 ? 0.14 : -0.14, 1.65, 0.21);
      leftDoorGroup.add(leaf, panelT, panelB, ring);
    });

    // 上方蓝紫大教堂半圆透光气窗（0.72–0.88 蓝紫宝石调 + #1E2538 放射铅条）
    const transomMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.stainedGlass('stained_lancet_cathedral_violet'),
      emissiveMap: worldTex.stainedGlass('stained_lancet_cathedral_violet'),
      color: 0xc0d6ff,
      emissive: 0x729cff,
      emissiveIntensity: 0.76,
      envMapIntensity: 0.44,
      roughness: 0.20,
    }));
    doorTransoms.push({
      mat: transomMat,
      dayColor: new THREE.Color(0x729cff),
      duskColor: new THREE.Color(0x88a4f6),
      nightColor: new THREE.Color(0x5c8ef6),
      scale: 0.98,
      max: 0.88,
    });
    const transom = tracker.mesh(new THREE.CircleGeometry(1.30, 22, 0, Math.PI), transomMat);
    transom.position.set(0, 3.6, 0.1);
    const tCameArc = tracker.mesh(new THREE.TorusGeometry(0.76, 0.011, 6, 20, Math.PI), leadCameMat);
    tCameArc.position.set(0, 3.6, 0.116);
    const tCameGeo = tracker.geo(new THREE.BoxGeometry(0.014, 1.24, 0.012));
    for (let s = 1; s <= 5; s++) {
      const ang = (s / 6) * Math.PI;
      const rib = new THREE.Mesh(tCameGeo, leadCameMat);
      rib.position.set(Math.cos(ang) * 0.62, 3.6 + Math.sin(ang) * 0.62, 0.116);
      rib.rotation.z = ang - Math.PI * 0.5;
      leftDoorGroup.add(rib);
    }
    leftDoorGroup.add(transom, tCameArc);
    group.add(leftDoorGroup);

    // 侧门两侧暖金壁灯：落于门框外侧空墙（z = -1.72 / +2.02），严格避让门框与 z=2.8 侧壁柱
    buildWallSconce(-16.92, 3.15, -1.72, 0xffd27d, true, Math.PI * 0.5);
    buildWallSconce(-16.92, 3.15, 2.02, 0xffd27d, false, Math.PI * 0.5);
  }

  // (2) 讲台右侧后方：星穹图书馆哥特尖拱通廊 → library (x = 7.4, z = -2.0)
  const libraryPortalVeilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0.24 },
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
        float edge = smoothstep(0.0, 0.26, vUv.x) * smoothstep(1.0, 0.74, vUv.x);
        float vFade = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
        float shimmer = 0.55 + 0.45 * sin(vUv.y * 16.0 - uTime * 1.8 + sin(vUv.x * 8.0 + uTime));
        float stars = pow(max(0.0, sin(vUv.x * 38.0 + uTime * 0.6) * cos(vUv.y * 46.0 - uTime * 0.9)), 14.0);
        vec3 col = mix(vec3(0.22, 0.52, 0.94), vec3(0.95, 0.86, 0.58), stars * 0.8 + vUv.y * 0.22);
        float alpha = edge * vFade * (0.14 * shimmer + stars * 0.36) * uBoost;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  let libraryAstrolabe = null;
  {
    const libArchGroup = new THREE.Group();
    // 略西移至 x=7.25，与右侧阶梯护栏 (x=9.36) 及明渠护墙浮雕板留出 18cm+ 净距
    libArchGroup.position.set(7.25, 0, -3.25);

    // 精雕斜角哥特尖拱门廊（抬升 +0.05m 消除柱础穿地 -0.05m）
    const libArch = H.createExtrudedGothicArch(tracker, {
      width: 2.52,
      height: 5.02,
      frameWidth: 0.35,
      depth: 0.54,
      springRatio: 0.64,
      color: 0xe6eff9,
      accentColor: 0xe6c87a,
      tracery: false,
      pillarBases: true,
      withShadow: false,
    });
    libArch.position.y = 0.05;
    libArchGroup.add(libArch);

    // 左右精细附壁小圆柱与黄铜柱环（强化哥特门廊层次感，告别单薄素白拱圈）
    [-1.26, 1.26].forEach((sx) => {
      const colShaft = tracker.mesh(new THREE.CylinderGeometry(0.068, 0.078, 3.05, 12), stoneTrimMat);
      colShaft.position.set(sx, 1.68, 0.26);
      const colBase = tracker.mesh(new THREE.CylinderGeometry(0.098, 0.115, 0.16, 12), marbleMat);
      colBase.position.set(sx, 0.16, 0.26);
      const colCap = tracker.mesh(new THREE.CylinderGeometry(0.115, 0.075, 0.14, 12), brassMat);
      colCap.position.set(sx, 3.24, 0.26);
      const colBand = tracker.mesh(new THREE.TorusGeometry(0.082, 0.014, 6, 16), brassMat);
      colBand.rotation.x = Math.PI * 0.5;
      colBand.position.set(sx, 1.65, 0.26);
      libArchGroup.add(colShaft, colBase, colCap, colBand);
    });

    // 雪瓷大理石阶梯门槛 + 黄铜踏步防滑边
    const step1 = tracker.mesh(new THREE.BoxGeometry(2.64, 0.1, 0.72), marbleMat);
    step1.position.set(0, 0.05, 0.16);
    step1.receiveShadow = true;
    const stepBrass = tracker.mesh(new THREE.BoxGeometry(2.66, 0.02, 0.04), brassMat);
    stepBrass.position.set(0, 0.102, 0.51);
    libArchGroup.add(step1, stepBrass);

    // 精准贴合尖拱内廓的轻柔星穹薄光帘（零矩形四角穿出拱框）
    const veilShape = new THREE.Shape();
    const vHw = 1.22;
    const vSpringY = 3.24;
    const vApexY = 4.60;
    const vRise = vApexY - vSpringY;
    veilShape.moveTo(-vHw, 0.1);
    veilShape.lineTo(-vHw, vSpringY);
    veilShape.quadraticCurveTo(-vHw, vSpringY + vRise * 0.62, 0, vApexY);
    veilShape.quadraticCurveTo(vHw, vSpringY + vRise * 0.62, vHw, vSpringY);
    veilShape.lineTo(vHw, 0.1);
    veilShape.closePath();
    const veilGeo = tracker.geo(new THREE.ShapeGeometry(veilShape, 20));
    const vPos = veilGeo.attributes.position;
    const vUv = veilGeo.attributes.uv;
    for (let i = 0; i < vPos.count; i++) {
      vUv.setXY(i, (vPos.getX(i) + vHw) / (vHw * 2), (vPos.getY(i) - 0.1) / (vApexY - 0.1));
    }
    vUv.needsUpdate = true;
    const veil = new THREE.Mesh(veilGeo, libraryPortalVeilMat);
    veil.position.set(0, 0, 0);
    libArchGroup.add(veil);

    // 拱顶实体黄铜吊座与垂杆（严丝合缝锚入拱顶内心 y = 4.66，杜绝天球仪悬空）
    const rodAnchor = tracker.mesh(new THREE.CylinderGeometry(0.072, 0.046, 0.10, 12), brassMat);
    rodAnchor.position.set(0, 4.65, 0.02);
    const suspendRod = tracker.mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.64, 8), brassMat);
    suspendRod.position.set(0, 4.34, 0.02);
    const rodLoop = tracker.mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 14), brassMat);
    rodLoop.position.set(0, 4.00, 0.02);
    libArchGroup.add(rodAnchor, suspendRod, rodLoop);

    // 吊杆下端衔接精细三环黄铜天球星仪吊饰
    libraryAstrolabe = new THREE.Group();
    libraryAstrolabe.position.set(0, 3.68, 0.02);
    const r1 = tracker.mesh(new THREE.TorusGeometry(0.28, 0.018, 8, 24), brassMat);
    const r2 = tracker.mesh(new THREE.TorusGeometry(0.22, 0.015, 8, 22), brassMat);
    r2.rotation.x = Math.PI * 0.42;
    const r3 = tracker.mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 20), frostSilverMat);
    r3.rotation.y = Math.PI * 0.35;
    r3.rotation.x = -Math.PI * 0.25;
    const axisPin = tracker.mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.56, 8), brassMat);
    axisPin.rotation.z = 0.38;
    const starCore = tracker.mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.45 }))
    );
    const bottomDrop = tracker.mesh(new THREE.OctahedronGeometry(0.045, 0), lapisMat);
    bottomDrop.scale.set(0.7, 1.55, 0.7);
    bottomDrop.position.y = -0.34;
    libraryAstrolabe.add(r1, r2, r3, axisPin, starCore, bottomDrop);
    libArchGroup.add(libraryAstrolabe);

    group.add(libArchGroup);
  }

  // (3) 右侧：寒霜镶银连门 → ice_class (x = 14.6, z = 0.6)
  const frostCrystalsRight = [];
  {
    const rightDoorGroup = new THREE.Group();
    rightDoorGroup.position.set(16.9, 0, 0.30);
    rightDoorGroup.rotation.y = -Math.PI * 0.5;

    const surround = tracker.mesh(new THREE.BoxGeometry(3.36, 6.2, 0.52), marbleMat);
    surround.position.set(0, 3.1, -0.22);
    const doorCrown = tracker.mesh(new THREE.BoxGeometry(3.52, 0.16, 0.60), stoneTrimMat);
    doorCrown.position.set(0, 6.22, -0.22);
    const archRim = tracker.mesh(new THREE.TorusGeometry(1.44, 0.18, 10, 24, Math.PI), frostSilverMat);
    archRim.position.set(0, 3.55, 0.14);
    rightDoorGroup.add(surround, doorCrown, archRim);

    // 寒霜镶银双扇门（冰青浅雪瓷底 + 银色霜花几何棱线）
    const frostDoorMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd9eeff,
      emissive: 0x0284c7,
      emissiveIntensity: 0.14,
      roughness: 0.22,
      metalness: 0.28,
      clearcoat: 0.72,
    }));
    [-0.66, 0.66].forEach((dx) => {
      const leaf = tracker.mesh(new THREE.BoxGeometry(1.26, 3.6, 0.16), frostDoorMat);
      leaf.position.set(dx, 1.8, 0.08);
      // 银丝霜菱镶框
      const silverFrame = tracker.mesh(new THREE.BoxGeometry(0.92, 2.75, 0.05), frostSilverMat);
      silverFrame.position.set(dx, 1.85, 0.16);
      const innerFrost = tracker.mesh(new THREE.BoxGeometry(0.76, 2.58, 0.06), frostDoorMat);
      innerFrost.position.set(dx, 1.85, 0.175);
      // 门把冰晶
      const handle = tracker.mesh(new THREE.OctahedronGeometry(0.08, 0), frostSilverMat);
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
    const frostLeak = tracker.mesh(new THREE.PlaneGeometry(2.6, 0.42), frostLeakMat);
    frostLeak.rotation.x = -Math.PI * 0.5;
    frostLeak.position.set(0, 0.035, 0.42);

    const frostTransomMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.stainedGlass('stained_lancet_cathedral_violet'),
      emissiveMap: worldTex.stainedGlass('stained_lancet_cathedral_violet'),
      color: 0xc2daff,
      emissive: 0x6eaef8,
      emissiveIntensity: 0.78,
      envMapIntensity: 0.44,
      roughness: 0.20,
    }));
    doorTransoms.push({
      mat: frostTransomMat,
      dayColor: new THREE.Color(0x6eaef8),
      duskColor: new THREE.Color(0x7c9cf6),
      nightColor: new THREE.Color(0x5292f4),
      scale: 1.0,
      max: 0.90,
    });
    const frostTransom = tracker.mesh(new THREE.CircleGeometry(1.30, 22, 0, Math.PI), frostTransomMat);
    frostTransom.position.set(0, 3.6, 0.1);
    const ftCameArc = tracker.mesh(new THREE.TorusGeometry(0.76, 0.011, 6, 20, Math.PI), leadCameMat);
    ftCameArc.position.set(0, 3.6, 0.116);
    const ftCameGeo = tracker.geo(new THREE.BoxGeometry(0.014, 1.24, 0.012));
    for (let s = 1; s <= 5; s++) {
      const ang = (s / 6) * Math.PI;
      const rib = new THREE.Mesh(ftCameGeo, leadCameMat);
      rib.position.set(Math.cos(ang) * 0.62, 3.6 + Math.sin(ang) * 0.62, 0.116);
      rib.rotation.z = ang - Math.PI * 0.5;
      rightDoorGroup.add(rib);
    }
    rightDoorGroup.add(frostLeak, frostTransom, ftCameArc);
    group.add(rightDoorGroup);

    // 门侧双寒晶簇（移至 x = 16.05、z = -1.68 / +1.76，彻底脱离门套与侧柱零穿模且稳坐地面）
    [-1.68, 1.76].forEach((cz) => {
      const cc = H.createCrystalCluster(tracker, { scale: 0.50, color: 0xbae6fd, emissive: 0x0284c7 });
      cc.group.position.set(16.05, 0.02, cz);
      group.add(cc.group);
      frostCrystalsRight.push(cc);
    });
    // 右侧壁灯落于门框外侧空墙（z = -1.72 / +2.02），严格避让门框与 z=2.8 侧壁柱
    buildWallSconce(16.92, 3.15, -1.72, 0x93c5fd, true, -Math.PI * 0.5);
    buildWallSconce(16.92, 3.15, 2.02, 0x93c5fd, false, -Math.PI * 0.5);
  }

  // 彻底隐藏全部地面发光传送/交互圆环（保留 100% 传送门与 [E] 交互热点功能，彻底杜绝出生位/走道发光圆环）
  function registerProximityMarker(mk, x, z, maxOp = 0.0) {
    let ringMesh = null;
    if (mk && mk.group) {
      mk.group.visible = false;
      mk.group.traverse((child) => {
        if (!child || !child.isMesh) return;
        child.visible = false;
        if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
          ringMesh = child;
          child.material.uniforms.uOpacity.value = 0;
        }
      });
    }
    floorMarkers.push({ mk, x, z, ringMesh, maxOp: 0 });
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
  markers.forEach((m, idx) => {
    const pt = portals[idx];
    registerProximityMarker(m, pt ? pt.x : 0, pt ? pt.z : 0, 0);
  });
  spawns.default = [0, 1.0];

  // 主角希尔维亚与 NPC 诺艾儿双靴正下方双椭圆柔和径向高斯接触 AO 阴影（y = 0.008 防 Z-fighting，消除 2x 浮空贴纸感）
  const sylviaBootShadow = createDualBootContactShadow(THREE, tracker, {
    width: 1.08,
    depth: 0.54,
    bootSep: 0.145,
    rx: 0.205,
    rz: 0.122,
    centerOpacity: 0.62,
    y: 0.008,
    name: 'sylvia_dual_boot_contact_shadow',
  });
  sylviaBootShadow.position.set(spawns.default[0], 0.008, spawns.default[1]);
  group.add(sylviaBootShadow);

  const noelleBootShadow = createDualBootContactShadow(THREE, tracker, {
    width: 1.02,
    depth: 0.50,
    bootSep: 0.135,
    rx: 0.19,
    rz: 0.114,
    centerOpacity: 0.60,
    y: 0.008,
    name: 'noelle_dual_boot_contact_shadow',
  });
  noelleBootShadow.position.set(-11.4, 0.008, -0.9);
  group.add(noelleBootShadow);

  /* ==========================================================================
   * PASS 1.5 & 2 · 大教堂高饱和蓝紫彩窗、轻透体积光、三盏晶蓝暖烛吊灯、黑板与阶梯木桌阵列
   * ========================================================================== */

  // 4 扇高耸大教堂彩窗（带轻透浅冰蓝×香槟金丁达尔光束）+ 2 扇远翼辅助彩窗（单一完整哥特石框，零重复套叠）
  const gothicWindows = [];
  const winSpecs = [
    { x: -13.2, theme: 'stained_lancet_cathedral_violet', shaft: true, ax: 0.54, az: 0.16, tint: 0x7496ff },
    { x: -8.4, theme: 'stained_lancet_cathedral_violet', shaft: true, ax: 0.52, az: 0.1, tint: 0x6a9cff },
    { x: 8.4, theme: 'stained_lancet_cathedral_violet', shaft: true, ax: 0.52, az: -0.1, tint: 0x6a9cff },
    { x: 13.2, theme: 'stained_lancet_cathedral_violet', shaft: true, ax: 0.54, az: -0.16, tint: 0x7496ff },
    { x: -21.2, theme: 'stained_lancet_cathedral_violet', shaft: false, ax: 0.5, az: 0, tint: 0x7496ff },
    { x: 21.2, theme: 'stained_lancet_cathedral_violet', shaft: false, ax: 0.5, az: 0, tint: 0x7496ff },
  ];
  const lancetCameSaddleGeo = tracker.geo(new THREE.BoxGeometry(2.70, 0.016, 0.012));
  const lancetCameVertGeo = tracker.geo(new THREE.BoxGeometry(0.014, 4.42, 0.012));

  winSpecs.forEach((ws, wIdx) => {
    const win = H.createGothicWindow(tracker, {
      width: 2.75,
      height: 5.4,
      theme: ws.theme,
      shaft: ws.shaft,
      shaftAngleX: ws.ax,
      shaftAngleZ: ws.az,
      frameColor: 0xdbe7f6,
    });
    win.group.position.set(ws.x, 4.8, -10.52);
    // 校准大教堂蓝青紫宝石彩玻自发光区间（0.72–0.92，零 #FFFFFF 过曝）+ 锐利 #1E2538 铅条格栅
    if (win.glassMat) {
      win.glassMat.color.setHex(0xc0d6ff);
      win.glassMat.emissive.setHex(ws.tint || 0x6f98ff);
      win.glassMat.emissiveIntensity = 0.82;
      win.glassMat.envMapIntensity = 0.44;
      win.glassMat.roughness = 0.20;
      win.glassMat.metalness = 0.06;
      win.glassMat.needsUpdate = true;
    }
    [-1.92, -1.04, -0.16, 0.72, 1.56].forEach((cy) => {
      const bar = new THREE.Mesh(lancetCameSaddleGeo, leadCameMat);
      bar.position.set(0, cy, -0.018);
      win.group.add(bar);
    });
    [-0.68, 0.68].forEach((cx) => {
      const vBar = new THREE.Mesh(lancetCameVertGeo, leadCameMat);
      vBar.position.set(cx, -0.46, -0.018);
      win.group.add(vBar);
    });
    win.group.traverse((obj) => {
      if (obj && obj.isMesh && obj.material === win.glassMat) {
        obj.userData.isGothicWindowPane = true;
      }
    });
    // 修复原 .mat 拼写漏洞：正确读取 win.shaft.material 并大幅压低体积光为轻透浅冰蓝/香槟金微光（<= 0.11）
    if (win.shaft) {
      const shaftMat = win.shaft.material || (win.shaft.mesh && win.shaft.mesh.material);
      const shaftCol = wIdx % 2 === 0 ? 0xb4e0ff : 0xe9dbb8;
      if (shaftMat && shaftMat.uniforms) {
        if (shaftMat.uniforms.uReadability) shaftMat.uniforms.uReadability.value = 0.50;
        if (shaftMat.uniforms.uColor) shaftMat.uniforms.uColor.value.setHex(shaftCol);
        if (shaftMat.uniforms.uOpacity) shaftMat.uniforms.uOpacity.value = 0.095;
      }
      if (typeof win.shaft.setState === 'function') {
        win.shaft.setState(shaftCol, 0.095, 0);
      }
    }
    group.add(win.group);
    gothicWindows.push(win);
  });

  // 3 盏高悬吊灯（抬升至 y = 8.60 / 8.45, z = -3.2，构图舒展且绝不穿刺中央玫瑰圆窗）
  const chandeliers = [];
  const chandelierCrystals = [];
  [-9.6, 0.0, 9.6].forEach((cx, idx) => {
    const isCenter = idx === 1;
    const ch = H.createChandelier(tracker, {
      radius: isCenter ? 1.55 : 1.35,
      candles: isCenter ? 10 : 8,
      withLight: true,
    });
    ch.group.position.set(cx, isCenter ? 8.62 : 8.48, -3.2);

    // 吊灯环底追加冰蓝棱晶吊坠，呼应水系魔导教室气质
    const dropMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.52,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));
    const cnt = isCenter ? 10 : 8;
    const rad = isCenter ? 1.55 : 1.35;
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2;
      const drop = tracker.mesh(new THREE.OctahedronGeometry(0.1, 0), dropMat);
      drop.scale.set(0.75, 1.8, 0.75);
      drop.position.set(Math.cos(a) * rad, -0.24, Math.sin(a) * rad);
      ch.group.add(drop);
    }
    const centerOrb = tracker.mesh(new THREE.OctahedronGeometry(0.2, 0), dropMat);
    centerOrb.position.set(0, -0.38, 0);
    ch.group.add(centerOrb);
    chandelierCrystals.push(dropMat);

    group.add(ch.group);
    chandeliers.push(ch);
  });

  // --- 2.1 蓝晶水纹魔导黑板（后墙中央 x: 0, z: -10.24，y: 2.6..6.7） ---
  const { baseTex: bbBaseTex, glowTex: bbGlowTex } = createWaterBlackboardTextures(THREE, tracker, H);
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

  // 黑板下方黄铜粉笔与蓝晶槽（上方留白完整呈现哥特玫瑰圆窗，绝不覆盖贴片盾徽）
  const chalkTray = tracker.mesh(new THREE.BoxGeometry(8.55, 0.14, 0.42), brassMat);
  chalkTray.position.set(0, -2.02, 0.2);
  blackboardGroup.add(bbFrame, bbGoldTrim, bbFace, bbRunePlane, chalkTray);
  group.add(blackboardGroup);

  const blackboardLight = new THREE.PointLight(0x38bdf8, 1.1, 18, 1.45);
  blackboardLight.position.set(0, 4.6, -8.3);
  group.add(blackboardLight);

  // --- 2.2 腾空中轴导师示范讲台 + 双翼八字内收三层阶梯课桌椅（全员同时面向黑板与中央演示池，绝不背对黑板） ---
  // 2.2a 中央示范轴线：安娜·贝尔导师雪瓷胡桃木魔导讲台（位于黑板正前方 z = -7.85，低矮雅致绝不遮挡黑板）
  {
    const lecternGroup = new THREE.Group();
    lecternGroup.name = 'water_class_mentor_lectern';
    lecternGroup.position.set(0, 0, -7.85);

    // 一级八角雪瓷大理石导师示范踏台（y = 0.12，双层倒角收边）
    const lectPlinth = tracker.mesh(new THREE.CylinderGeometry(1.32, 1.44, 0.12, 8), marbleMat);
    lectPlinth.position.y = 0.06;
    lectPlinth.rotation.y = Math.PI / 8;
    lectPlinth.receiveShadow = true;
    const lectPlinthGold = tracker.mesh(new THREE.TorusGeometry(1.35, 0.02, 6, 32), brassMat);
    lectPlinthGold.rotation.x = Math.PI * 0.5;
    lectPlinthGold.position.y = 0.124;

    // 3A 枫丹学院精雕胡桃木与雪瓷镶嵌讲台（倒角底台 + 四角凹槽附壁柱 + 哥特尖拱青金石浮雕框 + 雕花牛腿托 + 斜置倒角书案）
    const lectFootLower = tracker.mesh(new THREE.BoxGeometry(1.02, 0.07, 0.68), darkOakMat);
    lectFootLower.position.y = 0.155;
    const lectFootUpper = tracker.mesh(new THREE.BoxGeometry(0.92, 0.06, 0.60), marbleMat);
    lectFootUpper.position.y = 0.215;
    const lectFootBrass = tracker.mesh(new THREE.BoxGeometry(0.94, 0.018, 0.62), brassMat);
    lectFootBrass.position.y = 0.246;
    const lectBody = tracker.mesh(new THREE.BoxGeometry(0.80, 0.86, 0.48), carvedWalnutMat);
    lectBody.position.y = 0.68;
    lectBody.castShadow = true;
    lectBody.receiveShadow = true;
    const lectNeckMolding = tracker.mesh(new THREE.BoxGeometry(0.94, 0.065, 0.58), darkOakMat);
    lectNeckMolding.position.y = 1.11;
    const lectNeckBrass = tracker.mesh(new THREE.BoxGeometry(0.96, 0.02, 0.60), brassMat);
    lectNeckBrass.position.y = 1.076;

    // 四角车削胡桃木附壁小柱 + 黄铜柱座与柱头
    const lectCornerPostGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.040, 0.82, 10));
    const lectCornerCapGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.036, 0.055, 10));
    [[-0.39, -0.23], [0.39, -0.23], [-0.39, 0.23], [0.39, 0.23]].forEach(([px, pz]) => {
      const cp = new THREE.Mesh(lectCornerPostGeo, darkOakMat);
      cp.position.set(px, 0.67, pz);
      const cb = new THREE.Mesh(lectCornerCapGeo, brassMat);
      cb.position.set(px, 0.28, pz);
      const ct = new THREE.Mesh(lectCornerCapGeo, brassMat);
      ct.position.set(px, 1.06, pz);
      lecternGroup.add(cp, cb, ct);
    });
    // 两侧雕花黄铜卷涡托架
    [-0.44, 0.44].forEach((sx) => {
      const lScroll = tracker.mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 14, Math.PI), brassMat);
      lScroll.position.set(sx, 1.03, 0.0);
      lScroll.rotation.z = sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      lecternGroup.add(lScroll);
    });

    // 正面青金石哥特凹框 + 鎏金框边与水滴星仪纹章
    const lectFrontFrame = tracker.mesh(new THREE.BoxGeometry(0.62, 0.64, 0.045), darkOakMat);
    lectFrontFrame.position.set(0, 0.68, 0.235);
    const lectFrontGoldBorder = tracker.mesh(new THREE.BoxGeometry(0.56, 0.58, 0.052), brassMat);
    lectFrontGoldBorder.position.set(0, 0.68, 0.238);
    const lectFrontPanel = tracker.mesh(new THREE.BoxGeometry(0.51, 0.53, 0.058), lapisMat);
    lectFrontPanel.position.set(0, 0.68, 0.242);
    const lectCrestRing = tracker.mesh(new THREE.TorusGeometry(0.115, 0.013, 6, 20), brassMat);
    lectCrestRing.position.set(0, 0.69, 0.278);
    const lectFrontCrest = tracker.mesh(new THREE.OctahedronGeometry(0.085, 0), brassMat);
    lectFrontCrest.scale.set(0.75, 1.35, 0.45);
    lectFrontCrest.position.set(0, 0.69, 0.282);

    // 倾斜雕花书案台面 + 四角黄铜护角 + 防滑铜挡书条
    const lectTopGroup = new THREE.Group();
    lectTopGroup.position.set(0, 1.18, 0.0);
    lectTopGroup.rotation.x = 0.16;
    const lectTopSlab = tracker.mesh(new THREE.BoxGeometry(1.12, 0.058, 0.70), carvedWalnutMat);
    lectTopSlab.castShadow = true;
    const lectTopBevel = tracker.mesh(new THREE.BoxGeometry(1.16, 0.024, 0.74), darkOakMat);
    lectTopBevel.position.y = -0.024;
    const lectTopLeather = tracker.mesh(new THREE.BoxGeometry(0.96, 0.012, 0.54), lapisMat);
    lectTopLeather.position.y = 0.032;
    const lectBookStop = tracker.mesh(new THREE.BoxGeometry(1.02, 0.034, 0.032), brassMat);
    lectBookStop.position.set(0, 0.044, 0.31);
    [[-0.53, -0.32], [0.53, -0.32], [-0.53, 0.32], [0.53, 0.32]].forEach(([cx, cz]) => {
      const cc = tracker.mesh(new THREE.BoxGeometry(0.08, 0.068, 0.08), brassMat);
      cc.position.set(cx, 0, cz);
      lectTopGroup.add(cc);
    });
    // 讲台斜置摊开水系魔导教案 + 皇家蓝丝带书签 + 黄铜墨水瓶
    const lectBook = tracker.mesh(new THREE.BoxGeometry(0.56, 0.032, 0.38), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x16448c, roughness: 0.62 })));
    lectBook.position.set(-0.04, 0.052, 0.02);
    const lectPageL = tracker.mesh(new THREE.BoxGeometry(0.24, 0.024, 0.33), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf5e6, roughness: 0.78 })));
    lectPageL.position.set(-0.17, 0.072, 0.02);
    lectPageL.rotation.z = 0.05;
    const lectPageR = tracker.mesh(new THREE.BoxGeometry(0.24, 0.024, 0.33), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf5e6, roughness: 0.78 })));
    lectPageR.position.set(0.09, 0.072, 0.02);
    lectPageR.rotation.z = -0.05;
    const lectInk = tracker.mesh(new THREE.CylinderGeometry(0.034, 0.040, 0.068, 10), brassMat);
    lectInk.position.set(0.39, 0.068, -0.14);
    lectTopGroup.add(lectTopSlab, lectTopBevel, lectTopLeather, lectBookStop, lectBook, lectPageL, lectPageR, lectInk);

    lecternGroup.add(
      lectPlinth,
      lectPlinthGold,
      lectFootLower,
      lectFootUpper,
      lectFootBrass,
      lectBody,
      lectNeckMolding,
      lectNeckBrass,
      lectFrontFrame,
      lectFrontGoldBorder,
      lectFrontPanel,
      lectCrestRing,
      lectFrontCrest,
      lectTopGroup,
      H.createContactShadowDecal(tracker, { w: 3.1, d: 3.1, opacity: 0.36, y: 0.008 })
    );
    group.add(lecternGroup);
  }

  // 2.2b 共享课桌与立体独立学生靠背椅材质及几何库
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

  // 共享课桌雕花墩腿、卷涡支架、立体墨水架几何体（协调 1.65m 主角尺度：桌面高 y = 0.84m）
  const stonePierBaseGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.11, 0.58));
  const stonePierShaftGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.64, 0.46));
  const stonePierFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.54, 8));
  const stonePierCapGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.08, 0.54));
  const scrollBracketGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.024, 6, 12, Math.PI));
  const cornerClaspGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.095, 0.11));

  // 3A 枫丹学院车花胡桃木靠背椅共享几何体（LatheGeometry 车花前腿与后立柱 + 黄铜靴套 + 四向车削横撑 + 倒角座面 + 皇家蓝软垫 + 哥特拱形雕花靠背）
  const chairFrontLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.027, 0.05),
    new THREE.Vector2(0.018, 0.11),
    new THREE.Vector2(0.024, 0.20),
    new THREE.Vector2(0.030, 0.25),
    new THREE.Vector2(0.021, 0.31),
    new THREE.Vector2(0.027, 0.46),
    new THREE.Vector2(0.002, 0.46),
  ], 10));
  const chairBackPostGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.025, 0.0),
    new THREE.Vector2(0.028, 0.055),
    new THREE.Vector2(0.020, 0.16),
    new THREE.Vector2(0.028, 0.46),
    new THREE.Vector2(0.024, 0.72),
    new THREE.Vector2(0.028, 0.89),
    new THREE.Vector2(0.022, 0.96),
    new THREE.Vector2(0.002, 0.96),
  ], 10));
  const chairFootFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.027, 0.029, 0.058, 10));
  const chairPostFinialGeo = tracker.geo(new THREE.SphereGeometry(0.030, 8, 8));
  const chairStretcherXGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.38, 8));
  chairStretcherXGeo.rotateZ(Math.PI * 0.5);
  const chairStretcherZGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 8));
  chairStretcherZGeo.rotateX(Math.PI * 0.5);
  const chairSeatGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.044, 0.42));
  const chairSeatTrimGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.018, 0.44));
  const chairCushionGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.040, 0.36));
  const chairArchRailGeo = tracker.geo(new THREE.TorusGeometry(0.19, 0.024, 7, 16, Math.PI));
  const chairMidRailGeo = tracker.geo(new THREE.BoxGeometry(0.39, 0.038, 0.032));
  const chairSplatGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.31, 8));
  const chairCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));

  function buildAcademicWoodenChair() {
    const cg = new THREE.Group();
    cg.userData.isStudentChair = true;

    // 4 条车削胡桃木落地椅腿（前双腿 y∈[0,0.46]，后双贯通立柱 y∈[0,0.96]，严丝合缝落地零悬空）
    [-0.195, 0.195].forEach((lx) => {
      const fLeg = new THREE.Mesh(chairFrontLegGeo, carvedWalnutMat);
      fLeg.position.set(lx, 0.0, -0.175);
      fLeg.castShadow = true;
      const fFoot = new THREE.Mesh(chairFootFerruleGeo, brassMat);
      fFoot.position.set(lx, 0.029, -0.175);

      const bPost = new THREE.Mesh(chairBackPostGeo, darkOakMat);
      bPost.position.set(lx, 0.0, 0.185);
      bPost.castShadow = true;
      const bFoot = new THREE.Mesh(chairFootFerruleGeo, brassMat);
      bFoot.position.set(lx, 0.029, 0.185);
      const bFin = new THREE.Mesh(chairPostFinialGeo, brassMat);
      bFin.position.set(lx, 0.985, 0.185);

      // 左右侧向车削横撑
      const sZ = new THREE.Mesh(chairStretcherZGeo, darkOakMat);
      sZ.position.set(lx, 0.17, 0.005);
      cg.add(fLeg, fFoot, bPost, bFoot, bFin, sZ);
    });

    // 前后横向车削横撑
    const sFront = new THREE.Mesh(chairStretcherXGeo, darkOakMat);
    sFront.position.set(0, 0.17, -0.175);
    const sBack = new THREE.Mesh(chairStretcherXGeo, darkOakMat);
    sBack.position.set(0, 0.17, 0.185);

    // 倒角实木座板 + 皇家蓝绒布软垫
    const seat = new THREE.Mesh(chairSeatGeo, carvedWalnutMat);
    seat.position.set(0, 0.465, 0.005);
    seat.castShadow = true;
    seat.receiveShadow = true;
    const seatTrim = new THREE.Mesh(chairSeatTrimGeo, darkOakMat);
    seatTrim.position.set(0, 0.442, 0.005);
    const cushion = new THREE.Mesh(chairCushionGeo, cushionBlueMat);
    cushion.position.set(0, 0.504, 0.005);

    // 立体学院哥特拱形靠背（位于本地 +Z = +0.185，面向本地 -Z 课桌、黑板与演示池）
    const archRail = new THREE.Mesh(chairArchRailGeo, carvedWalnutMat);
    archRail.scale.set(1.0, 0.62, 1.0);
    archRail.position.set(0, 0.86, 0.185);
    archRail.castShadow = true;
    const midRail = new THREE.Mesh(chairMidRailGeo, darkOakMat);
    midRail.position.set(0, 0.585, 0.185);
    [-0.105, 0, 0.105].forEach((sx) => {
      const splat = new THREE.Mesh(chairSplatGeo, oakWoodMat);
      splat.position.set(sx, 0.75, 0.185);
      cg.add(splat);
    });
    const crest = new THREE.Mesh(chairCrestGeo, brassMat);
    crest.scale.set(0.85, 1.35, 0.45);
    crest.position.set(0, 0.76, 0.208);

    // 椅底精准接触阴影（紧贴本层阶梯台面 y = 0.006）
    const cShadow = H.createContactShadowDecal(tracker, { w: 0.64, d: 0.58, opacity: 0.34, y: 0.006 });

    cg.add(sFront, sBack, seat, seatTrim, cushion, archRail, midRail, crest, cShadow);
    return cg;
  }

  // 专属立体黄铜与雕花胡桃木墨水架几何（托座 + 双孔铜圈 + 羽毛笔搁架）
  const inkTrayBaseGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.03, 0.13));
  const inkTrayRimGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.016, 0.15));
  const inkHolderRingGeo = tracker.geo(new THREE.TorusGeometry(0.04, 0.01, 6, 14));
  const quillRestPostGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.013, 0.072, 6));
  const quillRestBarGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6));

  const bookCoverGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.028, 0.28));
  const bookPageGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.026, 0.25));
  const beakerGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 0.20, 10));
  const liquidGeo = tracker.geo(new THREE.CylinderGeometry(0.058, 0.064, 0.12, 10));
  const cylinderGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.041, 0.31, 10));
  const cylinderLiqGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.032, 0.20, 10));
  const quillGeo = tracker.geo(new THREE.ConeGeometry(0.026, 0.26, 5));
  const inkGeo = tracker.geo(new THREE.CylinderGeometry(0.033, 0.038, 0.08, 8));
  const inkCapGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.024, 0.024, 8));

  /**
   * 精工双人学院阶梯课桌 + 2 把独立立体车花木质靠背椅（桌面高 y = 0.84m，与 1.65m 主角比例和谐）
   * 本地坐标系：学生入座于 +Z 侧，100% 面向本地 -Z（前挡板与置书护栏位于 -Z）
   */
  function buildStudentDeskUnit(width, seedIdx) {
    const dg = new THREE.Group();
    const seats = [-width * 0.25, width * 0.25];
    dg.userData = {
      isStudentDesk: true,
      hasChairs: true,
      chairCount: seats.length,
      localForward: [0, 0, -1],
    };

    // 1. 立体雕花双层木台面（底层胡桃托框 + 上层斜切浮雕台面 + 黄铜包铁护角 + 前沿 -Z 置书挡栏）
    const subTop = tracker.mesh(new THREE.BoxGeometry(width - 0.08, 0.054, 0.56), darkOakMat);
    subTop.position.set(0, 0.785, 0);
    const top = tracker.mesh(new THREE.BoxGeometry(width + 0.04, 0.065, 0.64), carvedWalnutMat);
    top.position.set(0, 0.84, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    const topInset = tracker.mesh(new THREE.BoxGeometry(width - 0.16, 0.016, 0.46), oakWoodMat);
    topInset.position.set(0, 0.875, 0.02);
    topInset.receiveShadow = true;

    // 面向讲台/黑板侧（本地 -Z）置书挡檐 + 黄铜防滑细护栏
    const frontLip = tracker.mesh(new THREE.BoxGeometry(width - 0.04, 0.072, 0.05), darkOakMat);
    frontLip.position.set(0, 0.898, -0.285);
    const rail = tracker.mesh(new THREE.BoxGeometry(width - 0.14, 0.024, 0.024), brassMat);
    rail.position.set(0, 0.95, -0.285);
    dg.add(subTop, top, topInset, frontLip, rail);

    // 四角黄铜包铁护角
    [[-width * 0.49, -0.29], [width * 0.49, -0.29], [-width * 0.49, 0.29], [width * 0.49, 0.29]].forEach(([cx, cz]) => {
      const clasp = new THREE.Mesh(cornerClaspGeo, brassMat);
      clasp.position.set(cx, 0.835, cz);
      dg.add(clasp);
    });

    // 2. 温润雕花胡桃木前挡板（位于面向讲台/黑板侧本地 -Z = -0.23）+ 雪瓷顶压条 + 复古黄铜细腰线
    const walnutApron = tracker.mesh(new THREE.BoxGeometry(width - 0.16, 0.68, 0.11), carvedWalnutMat);
    walnutApron.position.set(0, 0.39, -0.23);
    walnutApron.castShadow = true;
    walnutApron.receiveShadow = true;
    const apronCap = tracker.mesh(new THREE.BoxGeometry(width - 0.10, 0.048, 0.145), marbleMat);
    apronCap.position.set(0, 0.742, -0.23);
    const apronPlinth = tracker.mesh(new THREE.BoxGeometry(width - 0.08, 0.095, 0.16), darkOakMat);
    apronPlinth.position.set(0, 0.048, -0.23);
    const apronBrassBead = tracker.mesh(new THREE.BoxGeometry(width - 0.22, 0.024, 0.13), brassMat);
    apronBrassBead.position.set(0, 0.64, -0.23);
    dg.add(walnutApron, apronCap, apronPlinth, apronBrassBead);

    // 雕花胡桃木正面凹框嵌板（2 格）
    const panelCnt = 2;
    const panelSpan = (width - 0.38) / panelCnt;
    for (let p = 0; p < panelCnt; p++) {
      const px = -((panelCnt - 1) * 0.5) * panelSpan + p * panelSpan;
      const pFrame = tracker.mesh(new THREE.BoxGeometry(panelSpan - 0.10, 0.38, 0.036), darkOakMat);
      pFrame.position.set(px, 0.37, -0.29);
      const pCore = tracker.mesh(new THREE.BoxGeometry(panelSpan - 0.18, 0.28, 0.042), oakWoodMat);
      pCore.position.set(px, 0.37, -0.296);
      const pTrim = tracker.mesh(new THREE.BoxGeometry(panelSpan - 0.26, 0.020, 0.046), brassMat);
      pTrim.position.set(px, 0.525, -0.296);
      dg.add(pFrame, pCore, pTrim);
    }

    // 3. 左右雕花胡桃木凹槽墩腿 + 雪瓷顶帽 + 卷涡牛腿托 + 黄铜踏脚横杆
    [-width * 0.43, width * 0.43].forEach((lx) => {
      const pBase = new THREE.Mesh(stonePierBaseGeo, darkOakMat);
      pBase.position.set(lx, 0.055, 0);
      const pShaft = new THREE.Mesh(stonePierShaftGeo, carvedWalnutMat);
      pShaft.position.set(lx, 0.43, 0);
      pShaft.castShadow = true;
      const pFluteF = new THREE.Mesh(stonePierFluteGeo, darkOakMat);
      pFluteF.position.set(lx, 0.43, 0.21);
      const pFluteB = new THREE.Mesh(stonePierFluteGeo, darkOakMat);
      pFluteB.position.set(lx, 0.43, -0.21);
      const pCap = new THREE.Mesh(stonePierCapGeo, marbleMat);
      pCap.position.set(lx, 0.76, 0);
      const scroll = new THREE.Mesh(scrollBracketGeo, brassMat);
      scroll.position.set(lx, 0.70, 0.22);
      scroll.rotation.y = Math.PI * 0.5;
      dg.add(pBase, pShaft, pFluteF, pFluteB, pCap, scroll);
    });
    const footBar = tracker.mesh(new THREE.CylinderGeometry(0.02, 0.02, width - 0.22, 8), brassMat);
    footBar.rotation.z = Math.PI * 0.5;
    footBar.position.set(0, 0.17, 0.06);
    dg.add(footBar);

    // 课桌底座接触阴影
    dg.add(H.createContactShadowDecal(tracker, { w: width + 0.16, d: 0.84, opacity: 0.36, y: 0.006, shape: 'rect' }));

    // 4. 配套 2 把完整立体独立学院车花木质靠背椅（位于 +Z 侧，100% 面向本地 -Z 课桌/黑板/演示池）
    seats.forEach((sx, si) => {
      const chair = buildAcademicWoodenChair();
      chair.position.set(sx, 0, 0.52);
      // 极轻微自然生活偏角（±3.5°）打破克隆僵硬感，绝不穿模
      chair.rotation.y = ((seedIdx + si) % 2 === 0 ? 1 : -1) * 0.05;
      dg.add(chair);
    });

    // 5. 桌面魔导实验小道具群 + 专属立体黄铜墨水架（随桌面同步抬升至 y = 0.882m）
    seats.forEach((sx, si) => {
      const k = seedIdx * 7 + si * 3;
      const bCov = new THREE.Mesh(bookCoverGeo, bookCoverMats[k % bookCoverMats.length]);
      bCov.position.set(sx - 0.11, 0.895, 0.04);
      bCov.rotation.y = ((k % 5) - 2) * 0.05;
      const pL = new THREE.Mesh(bookPageGeo, sharedPageMat);
      pL.position.set(sx - 0.20, 0.918, 0.04);
      pL.rotation.z = 0.07;
      const pR = new THREE.Mesh(bookPageGeo, sharedPageMat);
      pR.position.set(sx - 0.02, 0.918, 0.04);
      pR.rotation.z = -0.07;
      dg.add(bCov, pL, pR);

      const inkStand = new THREE.Group();
      inkStand.position.set(sx + 0.19, 0.882, -0.14);
      const trayRim = new THREE.Mesh(inkTrayRimGeo, brassMat);
      trayRim.position.y = 0.009;
      const trayBase = new THREE.Mesh(inkTrayBaseGeo, darkOakMat);
      trayBase.position.y = 0.02;
      const inkL = new THREE.Mesh(inkGeo, inkBottleMat);
      inkL.position.set(-0.068, 0.06, 0.0);
      const capL = new THREE.Mesh(inkCapGeo, brassMat);
      capL.position.set(-0.068, 0.106, 0.0);
      const ringL = new THREE.Mesh(inkHolderRingGeo, brassMat);
      ringL.rotation.x = Math.PI * 0.5;
      ringL.position.set(-0.068, 0.058, 0.0);

      const inkR = new THREE.Mesh(inkGeo, silverInkMat);
      inkR.position.set(0.068, 0.06, 0.0);
      const ringR = new THREE.Mesh(inkHolderRingGeo, brassMat);
      ringR.rotation.x = Math.PI * 0.5;
      ringR.position.set(0.068, 0.058, 0.0);

      const qPostL = new THREE.Mesh(quillRestPostGeo, brassMat);
      qPostL.position.set(-0.072, 0.056, -0.05);
      const qPostR = new THREE.Mesh(quillRestPostGeo, brassMat);
      qPostR.position.set(0.072, 0.056, -0.05);
      const qBar = new THREE.Mesh(quillRestBarGeo, brassMat);
      qBar.rotation.z = Math.PI * 0.5;
      qBar.position.set(0, 0.088, -0.05);

      const quill = new THREE.Mesh(quillGeo, quillMat);
      quill.position.set(0.08, 0.185, 0.0);
      quill.rotation.set(-0.16, 0.12, -0.32);

      inkStand.add(trayRim, trayBase, inkL, capL, ringL, inkR, ringR, qPostL, qPostR, qBar, quill);
      dg.add(inkStand);

      // 水魔力实验烧杯 / 量筒（带音叉共鸣微光液体）
      const liqMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.40,
        roughness: 0.16,
        transparent: true,
        opacity: 0.86,
      }));
      resonantFlaskMats.push({ mat: liqMat, phase: k * 0.85 });

      const isCyl = (k % 2) === 0;
      const vessel = new THREE.Mesh(isCyl ? cylinderGeo : beakerGeo, sharedGlassMat);
      vessel.position.set(sx + 0.28, 0.882 + (isCyl ? 0.155 : 0.10), 0.10);
      const liquid = new THREE.Mesh(isCyl ? cylinderLiqGeo : liquidGeo, liqMat);
      liquid.position.set(sx + 0.28, 0.882 + (isCyl ? 0.105 : 0.065), 0.10);
      dg.add(liquid, vessel);
    });

    return dg;
  }

  // 构建左右两翼三层八字内收阶梯看台（彻底腾空北墙黑板中轴 x∈[-4.55,+4.55] 与图书馆通廊 x∈[5.76,9.04]）
  // 左翼旋转 -47°（面向东北：同时直视北墙黑板与中央悬浮水球演示池）；右翼旋转 +50.4°（镜像面向西北）
  const amphitheaterWings = [
    {
      name: 'water_class_amphitheater_left',
      cx: -9.68,
      cz: -6.42,
      rotY: -0.82,
      width: 4.16,
      deskWidth: 1.84,
      deskXs: [-1.00, 1.00],
    },
    {
      name: 'water_class_amphitheater_right',
      cx: 12.30,
      cz: -6.52,
      rotY: 0.88,
      width: 3.64,
      deskWidth: 1.60,
      deskXs: [-0.86, 0.86],
    },
  ];
  const tierDepth = 1.38;
  const tierSpecs = [
    { tier: 0, lz: -tierDepth, y: 0.18 },
    { tier: 1, lz: 0.0, y: 0.54 },
    { tier: 2, lz: tierDepth, y: 0.90 },
  ];

  let deskCounter = 0;
  amphitheaterWings.forEach((wing) => {
    const wg = new THREE.Group();
    wg.name = wing.name;
    wg.position.set(wing.cx, 0, wing.cz);
    wg.rotation.y = wing.rotY;

    // 整个八字阶梯看台底部大接触阴影（稳固接地零漂浮）
    wg.add(H.createContactShadowDecal(tracker, {
      w: wing.width + 0.55,
      d: tierDepth * 3 + 0.55,
      opacity: 0.42,
      y: 0.008,
      shape: 'rect',
    }));

    tierSpecs.forEach((ts) => {
      // 每级雪瓷石砌阶梯地台 + 大理石前缘压顶踏步 + 黄铜防滑嵌条
      const stepBody = tracker.mesh(new THREE.BoxGeometry(wing.width, ts.y, tierDepth), deskMasonryMat);
      stepBody.position.set(0, ts.y * 0.5, ts.lz);
      stepBody.receiveShadow = true;
      stepBody.castShadow = true;

      const stepTrim = tracker.mesh(new THREE.BoxGeometry(wing.width + 0.06, 0.068, 0.11), marbleMat);
      stepTrim.position.set(0, ts.y - 0.022, ts.lz - tierDepth * 0.5);
      const stepBrass = tracker.mesh(new THREE.BoxGeometry(wing.width + 0.02, 0.020, 0.028), brassMat);
      stepBrass.position.set(0, ts.y + 0.012, ts.lz - tierDepth * 0.5 - 0.02);
      wg.add(stepBody, stepTrim, stepBrass);

      // 本级稳摆 2 张双人精工课桌 + 共 4 把立体独立木质靠背椅（桌腿椅腿 100% 稳踩台面，边距 >= 0.15m）
      wing.deskXs.forEach((dx) => {
        const d = buildStudentDeskUnit(wing.deskWidth, deskCounter++);
        d.position.set(dx, ts.y, ts.lz - 0.16);
        wg.add(d);
      });
    });

    // 看台左右两侧雪瓷大理石斜收边翼墙（增强剧场看台建筑感并严密封边）
    [-wing.width * 0.5 - 0.06, wing.width * 0.5 + 0.06].forEach((sx) => {
      const sideCurb = tracker.mesh(new THREE.BoxGeometry(0.12, 0.22, tierDepth * 3 + 0.06), marbleMat);
      sideCurb.position.set(sx, 0.11, 0);
      wg.add(sideCurb);
    });

    group.add(wg);
  });

  /* ==========================================================================
   * PASS 2.3 & 3 · 下沉式雪瓷大理石 + 香槟金镶边明渠（H.createWaterPlane 3A 清澈水面 + 青白马赛克瓷底）
   * ========================================================================== */

  const aqueductWaters = [poolMoatWater];
  const aqueductLanterns = [
    { x: -5.4, y: 4.55, z: -9.80, color: 0xffd78a, intensity: 0.48 },
    { x: 5.4, y: 4.55, z: -9.80, color: 0xffd78a, intensity: 0.48 },
    { x: -9.6, y: 8.48, z: -3.2, color: 0xffd996, intensity: 0.36 },
    { x: 0.0, y: 8.62, z: -3.2, color: 0xffd996, intensity: 0.38 },
    { x: 9.6, y: 8.48, z: -3.2, color: 0xffd996, intensity: 0.36 },
    { x: 0.0, y: 2.28, z: -3.65, color: 0x5cc8ff, intensity: 0.44 },
  ];

  function buildAqueductSegment(x, z, lenX, lenZ, flowDir, nameTag = 'aqueduct_seg') {
    const ag = new THREE.Group();
    ag.name = nameTag;
    const isHoriz = lenX >= lenZ;
    const wallH = 0.18;
    const wallT = 0.13;
    const innerX = Math.max(0.42, lenX - wallT * 2);
    const innerZ = Math.max(0.42, lenZ - wallT * 2);

    // 1. 实心雪瓷外底托板（严密封底防任何角度外泄亮青缝隙）
    const outerTray = tracker.mesh(new THREE.BoxGeometry(lenX, 0.016, lenZ), floorMarbleTrimMat);
    outerTray.position.y = 0.008;
    outerTray.receiveShadow = true;
    ag.add(outerTray);

    // 2. 下沉明渠渠底青白马赛克瓷砖（严格收口于石壁内侧，绝不外露一毫米！）
    const bedGeo = tracker.geo(new THREE.PlaneGeometry(innerX, innerZ));
    bedGeo.rotateX(-Math.PI * 0.5);
    const repX = Math.max(1, Math.round(innerX * 1.4));
    const repZ = Math.max(1, Math.round(innerZ * 1.4));
    const bed = new THREE.Mesh(bedGeo, makeMosaicBedMat(repX, repZ));
    bed.position.y = 0.020;
    bed.receiveShadow = true;
    ag.add(bed);

    // 3. 四周低矮精雕雪瓷大理石渠壁 + 香槟金黄铜顶镶边条（下沉式立体明渠感）
    const addCurb = (w, d, ox, oz) => {
      const curb = tracker.mesh(new THREE.BoxGeometry(w, wallH, d), marbleMat);
      curb.position.set(ox, wallH * 0.5, oz);
      curb.castShadow = true;
      curb.receiveShadow = true;
      const goldTrim = tracker.mesh(new THREE.BoxGeometry(w + 0.01, 0.022, d + 0.01), brassMat);
      goldTrim.position.set(ox, wallH + 0.011, oz);
      ag.add(curb, goldTrim);
    };
    // 前后长壁
    addCurb(lenX, wallT, 0, -lenZ * 0.5 + wallT * 0.5);
    addCurb(lenX, wallT, 0, lenZ * 0.5 - wallT * 0.5);
    // 左右端封口壁
    addCurb(wallT, innerZ, -lenX * 0.5 + wallT * 0.5, 0);
    addCurb(wallT, innerZ, lenX * 0.5 - wallT * 0.5, 0);

    // 4. 内嵌 3A 清澈透底水面（与中央演示池同等 fountain 3A 水准，关闭窄渠岸缘灰白泡沫，0 死白 0 噪点）
    const water = H.createWaterPlane(tracker, {
      width: Math.max(0.40, innerX - 0.01),
      depth: Math.max(0.40, innerZ - 0.01),
      preset: 'fountain',
      bedStyle: 'mosaic',
      flowDir: flowDir || (isHoriz ? [1, 0] : [0, 1]),
      flowSpeed: 0.52,
      maxDepth: 0.72,
      moonPath: false,
      banks: { left: false, right: false, near: false, far: false },
      lanterns: aqueductLanterns,
    });
    water.mesh.name = nameTag + '_water';
    water.mesh.position.y = 0.132;
    water.mesh.renderOrder = 1;
    if (water.uniforms) {
      if (water.uniforms.uFoamStrength) water.uniforms.uFoamStrength.value = 0.035;
      if (water.uniforms.uCausticStrength) water.uniforms.uCausticStrength.value = 1.06;
    }
    ag.add(water.mesh);

    ag.position.set(x, 0, z);
    group.add(ag);
    aqueductWaters.push(water);
    return water;
  }

  // 后墙整条下沉明渠 + 左右沿墙下沉明渠 + 右侧讲台前互动下沉明渠 (x ∈ [9.35, 16.1], z = -2.84，严密避开可行走区)
  const aqBackWater = buildAqueductSegment(0, -10.06, 32.8, 0.86, [1, 0], 'aqueduct_back');
  const aqLeftWater = buildAqueductSegment(-16.1, -6.2, 0.90, 7.2, [0, 1], 'aqueduct_left');
  const aqRightWater = buildAqueductSegment(16.1, -6.2, 0.90, 7.2, [0, 1], 'aqueduct_right');
  const aqFrontWater = buildAqueductSegment(12.75, -2.84, 6.75, 0.94, [-1, 0], 'aqueduct_front_interactive');

  // 右侧前景下沉明渠后方雪瓷雕花矮护墙（稳固承托两座前排黄铜狮首吐水口，退至 z = -3.42 让出宽敞清澈明渠）
  const frontParapet = tracker.mesh(new THREE.BoxGeometry(6.78, 1.24, 0.24), marbleMat);
  frontParapet.position.set(12.75, 0.62, -3.42);
  frontParapet.receiveShadow = true;
  const frontParapetCap = tracker.mesh(new THREE.BoxGeometry(6.90, 0.10, 0.34), stoneTrimMat);
  frontParapetCap.position.set(12.75, 1.28, -3.42);
  const frontParapetInlay = tracker.mesh(new THREE.BoxGeometry(6.42, 0.12, 0.26), lapisMat);
  frontParapetInlay.position.set(12.75, 1.12, -3.42);
  group.add(frontParapet, frontParapetCap, frontParapetInlay);

  // 黄铜狮首吐水口与微光蓝晶石阵列
  const spoutStreams = [];
  const aqueductCrystals = [];
  const spoutStreamMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.48,
    roughness: 0.08,
    transparent: true,
    opacity: 0.68,
  }));

  function buildBrassLionSpout(x, y, z, rotY) {
    const lg = new THREE.Group();
    const backDisc = tracker.mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.06, 12), stoneTrimMat);
    backDisc.rotation.x = Math.PI * 0.5;
    const plaque = tracker.mesh(new THREE.CylinderGeometry(0.20, 0.23, 0.09, 12), brassMat);
    plaque.rotation.x = Math.PI * 0.5;
    plaque.position.z = 0.03;
    const mane = tracker.mesh(new THREE.TorusGeometry(0.155, 0.048, 8, 16), brassMat);
    mane.position.z = 0.085;
    const snout = tracker.mesh(new THREE.CylinderGeometry(0.048, 0.084, 0.21, 10), brassMat);
    snout.rotation.x = Math.PI * 0.55;
    snout.position.set(0, -0.035, 0.16);
    const spoutLip = tracker.mesh(new THREE.TorusGeometry(0.050, 0.012, 6, 14), brassMat);
    spoutLip.position.set(0, -0.07, 0.255);
    const stream = tracker.mesh(new THREE.CylinderGeometry(0.026, 0.052, 0.64, 8), spoutStreamMat);
    stream.position.set(0, -0.36, 0.34);
    stream.rotation.x = -0.34;
    lg.add(backDisc, plaque, mane, snout, spoutLip, stream);
    lg.position.set(x, y, z);
    lg.rotation.y = rotY;
    group.add(lg);
    spoutStreams.push(stream);
  }

  // 后墙 4 座（避让 ±5.4 主柱，移至 ±4.25）+ 右侧前护墙 2 座黄铜狮首吐水口（y=0.72 避让 y=1.12 护墙青金石饰带，z=-3.26 紧贴护墙正面）
  [-11.0, -4.15, 4.15, 11.0].forEach((sx) => buildBrassLionSpout(sx, 0.92, -10.36, 0));
  buildBrassLionSpout(11.25, 0.72, -3.26, 0);
  buildBrassLionSpout(14.05, 0.72, -3.26, 0);

  // 沿明渠石沿端角点缀微光蓝晶石簇（严格坐落于 y = 0.19 雪瓷渠沿上，零悬浮）
  [
    [-14.8, -9.68],
    [-6.2, -9.68],
    [6.2, -9.68],
    [14.8, -9.68],
    [9.46, -2.84],
    [15.96, -2.84],
  ].forEach(([cx, cz]) => {
    const cr = H.createCrystalCluster(tracker, { scale: 0.34, color: 0x7dd3fc, emissive: 0x0284c7 });
    cr.group.position.set(cx, 0.19, cz);
    group.add(cr.group);
    aqueductCrystals.push(cr);
  });

  /* ==========================================================================
   * PASS 3 · 高质量化：局部水池周缘柔和波光焦散 + 创意亮点② 全厅蓝光水纹光网 Shader
   * ========================================================================== */

  // (A) 仅环绕中央演示池的极轻柔波光折射晕（彻底收敛不再覆白干燥木走道）
  const causticsMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x7dd3fc) },
      uOpacity: { value: 0.055 },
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
        if (uOpacity <= 0.002) discard;
        vec2 c = (vUv - 0.5) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;
        float ringMask = smoothstep(0.46, 0.62, r) * (1.0 - smoothstep(0.76, 1.0, r));
        vec2 p = vUv * vec2(8.0, 8.0);
        float a = sin(p.x * 1.6 + uTime * 0.9 + sin(p.y * 1.8 - uTime * 0.7));
        float b = cos(p.y * 1.9 - uTime * 1.1 + cos(p.x * 1.5 + uTime * 0.6));
        float net = pow(1.0 - abs(a + b) * 0.5, 4.2);
        gl_FragColor = vec4(uColor * (0.78 + net * 0.45), net * ringMask * uOpacity);
      }
    `,
  }));
  const causticsMesh = tracker.mesh(new THREE.PlaneGeometry(7.0, 7.0), causticsMat);
  causticsMesh.rotation.x = -Math.PI * 0.5;
  causticsMesh.position.set(0, 0.015, -3.65);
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

  // 池腹 12 道贴合曲线的雪瓷莲瓣竖棱 + 鎏金卷涡浮雕扣（彻底替换粗糙外挑小棍）
  const basinRibGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.048, 0.09),
    new THREE.Vector2(0.036, 0.24),
    new THREE.Vector2(0.044, 0.38),
    new THREE.Vector2(0.032, 0.46),
    new THREE.Vector2(0.002, 0.48),
  ], 10));
  const basinBeadGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.011, 6, 14));
  const basinCabochonGeo = tracker.geo(new THREE.SphereGeometry(0.034, 8, 8));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(basinRibGeo, stoneTrimMat);
    rib.position.set(Math.cos(a) * 1.24, 0.18, Math.sin(a) * 1.24);
    rib.scale.set(0.85, 1.0, 0.85);
    const bead = new THREE.Mesh(basinBeadGeo, brassMat);
    bead.position.set(Math.cos(a) * 1.30, 0.42, Math.sin(a) * 1.30);
    bead.rotation.y = -a + Math.PI * 0.5;
    const cab = new THREE.Mesh(basinCabochonGeo, lapisMat);
    cab.scale.set(0.7, 0.9, 0.5);
    cab.position.set(Math.cos(a) * 1.31, 0.42, Math.sin(a) * 1.31);
    cab.rotation.y = -a + Math.PI * 0.5;
    poolGroup.add(rib, bead, cab);
  }

  // 2. 蓝金符文铜边（程序化青金石鎏金符文带 + 上下双抛光黄铜圆环 + 8 枚托举共振水纹棱晶）
  const { baseTex: runeBandBaseTex, glowTex: runeBandGlowTex } = createPoolRuneBandTextures(THREE, tracker);
  const poolRuneBandMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: runeBandBaseTex,
    emissiveMap: runeBandGlowTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.52,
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
      emissiveIntensity: 0.58,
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

  const valveFootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.088, 0.03),
    new THREE.Vector2(0.068, 0.075),
    new THREE.Vector2(0.082, 0.11),
    new THREE.Vector2(0.062, 0.14),
    new THREE.Vector2(0.002, 0.14),
  ], 16));
  const pierPilasterGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.68, 0.18));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.07, 0.22));
  const valveWheelGeo = tracker.geo(new THREE.TorusGeometry(0.064, 0.011, 6, 16));
  const pipeCollarGeo = tracker.geo(new THREE.TorusGeometry(0.064, 0.013, 8, 18));
  const pipeSleeveGeo = tracker.geo(new THREE.CylinderGeometry(0.060, 0.060, 0.044, 14, 1, true));
  pipeSleeveGeo.rotateX(Math.PI * 0.5);
  const zAxisVec = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i < 4; i++) {
    // 45°/135°/225°/315° 对角布局：稳坐雪瓷台基内缘 r=1.30（严丝合缝贴合池身，零悬挑穿入环形明渠水体！）
    const a = Math.PI * 0.25 + (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);

    const pierGroup = new THREE.Group();
    pierGroup.position.set(ca * 1.30, 0, sa * 1.30);
    pierGroup.rotation.y = -a;
    const pierShaft = new THREE.Mesh(pierPilasterGeo, marbleMat);
    pierShaft.position.y = 0.44;
    const pierCap = new THREE.Mesh(pierCapGeo, stoneTrimMat);
    pierCap.position.y = 0.79;
    const pierBand = tracker.mesh(new THREE.BoxGeometry(0.20, 0.028, 0.20), brassMat);
    pierBand.position.y = 0.44;
    const pumpFoot = new THREE.Mesh(valveFootGeo, brassMat);
    pumpFoot.position.y = 0.825;
    const valveWheel = new THREE.Mesh(valveWheelGeo, brassMat);
    valveWheel.position.set(0.115, 0.88, 0);
    valveWheel.rotation.y = Math.PI * 0.5;
    const valveSpoke = tracker.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), brassMat);
    valveSpoke.position.set(0.115, 0.88, 0);
    pierGroup.add(pierShaft, pierCap, pierBand, pumpFoot, valveWheel, valveSpoke);
    poolGroup.add(pierGroup);

    // 优雅拱形玻璃导水管曲线（自雕花池壁黄铜法兰座 r=1.30 流畅穹升汇入顶心星仪冠环）
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 1.30, 0.94, sa * 1.30),
      new THREE.Vector3(ca * 1.56, 1.94, sa * 1.56),
      new THREE.Vector3(ca * 1.24, 3.08, sa * 1.24),
      new THREE.Vector3(ca * 0.46, 3.58, sa * 0.46),
    ]);
    const outerPipe = tracker.mesh(new THREE.TubeGeometry(curve, 28, 0.056, 12, false), archGlassPipeMat);
    const innerLiquid = tracker.mesh(new THREE.TubeGeometry(curve, 28, 0.028, 8, false), conduitFlowMat);
    poolGroup.add(innerLiquid, outerPipe);

    // 沿玻璃导水管精确按切线法向套设 4 道黄铜法兰卡箍环（zAxisVec → tan 严密贴合零歪斜）
    [0.16, 0.44, 0.72, 0.93].forEach((t) => {
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const collarGroup = new THREE.Group();
      collarGroup.position.copy(pt);
      collarGroup.quaternion.setFromUnitVectors(zAxisVec, tan);
      collarGroup.add(
        new THREE.Mesh(pipeCollarGeo, brassMat),
        new THREE.Mesh(pipeSleeveGeo, brassMat)
      );
      poolGroup.add(collarGroup);
    });
  }

  // 顶心枫丹星仪集水冠环（四道雕花卷涡支架 + 双层星仪环 + 冰晶滴坠）
  const hydroCrown = new THREE.Group();
  hydroCrown.position.set(0, 3.58, 0);
  const crownOuterRing = tracker.mesh(new THREE.TorusGeometry(0.48, 0.036, 10, 36), brassMat);
  crownOuterRing.rotation.x = Math.PI * 0.5;
  const crownBeadRing = tracker.mesh(new THREE.TorusGeometry(0.48, 0.014, 6, 36), frostSilverMat);
  crownBeadRing.rotation.x = Math.PI * 0.5;
  crownBeadRing.position.y = 0.042;
  const crownInnerRing = tracker.mesh(new THREE.TorusGeometry(0.30, 0.022, 8, 28), frostSilverMat);
  crownInnerRing.rotation.x = Math.PI * 0.5;
  for (let s = 0; s < 4; s++) {
    const sa = Math.PI * 0.25 + (s / 4) * Math.PI * 2;
    const spoke = tracker.mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.46, 8), brassMat);
    spoke.rotation.z = Math.PI * 0.5;
    spoke.rotation.y = -sa;
    spoke.position.set(Math.cos(sa) * 0.24, 0, Math.sin(sa) * 0.24);
    const crownScroll = tracker.mesh(new THREE.TorusGeometry(0.095, 0.014, 6, 14, Math.PI), brassMat);
    crownScroll.position.set(Math.cos(sa) * 0.36, 0.06, Math.sin(sa) * 0.36);
    crownScroll.rotation.y = -sa;
    hydroCrown.add(spoke, crownScroll);
  }
  const crownSpire = tracker.mesh(new THREE.OctahedronGeometry(0.125, 0), frostSilverMat);
  crownSpire.scale.set(0.72, 1.9, 0.72);
  crownSpire.position.y = 0.24;
  const crownDrop = tracker.mesh(new THREE.OctahedronGeometry(0.095, 0), poolRuneMats[0]);
  crownDrop.scale.set(0.7, 1.65, 0.7);
  crownDrop.position.y = -0.21;
  hydroCrown.add(crownOuterRing, crownBeadRing, crownInnerRing, crownSpire, crownDrop);
  poolGroup.add(hydroCrown);

  // 4. 池底蓝晶底座与 H.createWaterPlane 圆形 3A 水面（严密嵌入 LatheGeometry 内壁，零漏缝）
  const poolBed = tracker.mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.08, 32), lapisMat);
  poolBed.position.y = 0.19;
  poolGroup.add(poolBed);

  const poolWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 1.155,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.65,
    moonPath: false,
    lanterns: [
      { x: poolCenter.x, y: 2.28, z: poolCenter.z, color: 0x5cc8ff, intensity: 0.62 },
      { x: -9.6, y: 8.48, z: -3.2, color: 0xffd996, intensity: 0.42 },
      { x: 0.0, y: 8.62, z: -3.2, color: 0xffd996, intensity: 0.46 },
      { x: 9.6, y: 8.48, z: -3.2, color: 0xffd996, intensity: 0.42 },
    ],
  });
  poolWater.mesh.position.y = 0.65;
  poolWater.mesh.renderOrder = 1;
  poolGroup.add(poolWater.mesh);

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

  // (1) 自定义 GLSL 澄澈魔导水晶液态水球（零 transmission 报错 + 低中心乳白雾感 + 清澈菲涅尔冰蓝高光 + 内部透明旋涡波纹）
  const liquidSphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uDeformAmp: { value: 0.068 },
      uModeGlow: { value: 0.0 },
      uTintA: { value: new THREE.Color(0x024e8c) },
      uTintB: { value: new THREE.Color(0x52d6ff) },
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
        float w1 = sin(position.x * 4.8 + uTime * 2.5) * cos(position.y * 4.2 - uTime * 2.0);
        float w2 = sin(position.z * 5.6 - uTime * 2.8 + position.y * 3.2);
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
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        // 锐利通透水晶菲涅尔边缘高光（中心保持澄澈透明，边缘如晶莹水膜）
        float fresnel = pow(1.0 - ndotv, 2.85);
        float rimThin = pow(1.0 - ndotv, 4.6);
        float spec1 = pow(max(dot(reflect(-normalize(vec3(0.32, 0.86, 0.40)), N), V), 0.0), 72.0);
        float spec2 = pow(max(dot(reflect(-normalize(vec3(-0.48, 0.60, 0.64)), N), V), 0.0), 28.0) * 0.42;

        // 内部细腻双层透明旋涡折射波纹（随时间优雅盘旋流动，零乳白浑浊感）
        float ang = atan(vLocalPos.z, vLocalPos.x);
        float swirlA = sin(ang * 3.0 + vLocalPos.y * 7.2 - uTime * 2.15 + vDisp * 6.0);
        float swirlB = cos(ang * 5.0 - vLocalPos.y * 5.6 + uTime * 1.65);
        float swirlRibbon = pow(max(0.0, 1.0 - abs(swirlA * 0.62 + swirlB * 0.38)), 4.6) * (0.25 + 0.75 * ndotv);

        float c1 = sin(vLocalPos.x * 8.2 + uTime * 2.0 + sin(vLocalPos.y * 6.4 - uTime * 1.5));
        float c2 = cos(vLocalPos.z * 7.8 - uTime * 1.8 + cos(vLocalPos.x * 5.8 + uTime * 1.2));
        float fineCaustic = pow(max(0.0, 1.0 - abs(c1 + c2) * 0.56), 4.4) * (1.0 - fresnel * 0.45);

        // 清冽皇家蓝 -> 冰晶青色散，剔除浑浊白雾
        vec3 rimCol = mix(vec3(0.38, 0.86, 1.0), vec3(0.84, 0.97, 1.0), rimThin);
        vec3 base = mix(uTintA, uTintB, clamp(0.16 + vDisp * 2.0 + fresnel * 0.78, 0.0, 1.0));
        vec3 col = base
          + vec3(0.45, 0.90, 1.0) * (swirlRibbon * 0.48 + fineCaustic * 0.30)
          + rimCol * (fresnel * 0.55 + rimThin * 0.42)
          + vec3(0.98, 0.995, 1.0) * (spec1 * 1.25 + spec2)
          + vec3(0.38, 0.86, 1.0) * uModeGlow * 0.28;

        // 中心通透 (alpha ~ 0.18..0.24)，边缘与高光清晰晶亮 (alpha ~ 0.84)
        float alpha = clamp(0.17 + fresnel * 0.60 + rimThin * 0.16 + swirlRibbon * 0.14 + fineCaustic * 0.08 + spec1 * 0.48, 0.16, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const liquidSphere = tracker.mesh(new THREE.IcosahedronGeometry(0.78, 4), liquidSphereMat);
  liquidSphere.name = 'water_sphere_lab_orb';
  liquidSphere.renderOrder = 2;
  fluidRig.add(liquidSphere);

  // 水球内部 14 颗纤巧晶透跃动气泡/微水珠（在清澈球体内螺旋游弋，凸显澄澈水晶折射深度）
  const INNER_BUBBLE_COUNT = 14;
  const innerBubbleGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));
  const innerBubbleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf7ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.42,
    roughness: 0.04,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  }));
  const innerBubbleInst = new THREE.InstancedMesh(innerBubbleGeo, innerBubbleMat, INNER_BUBBLE_COUNT);
  innerBubbleInst.renderOrder = 2;
  const innerBubbleDummy = new THREE.Object3D();
  const innerBubbleSeeds = [];
  for (let i = 0; i < INNER_BUBBLE_COUNT; i++) {
    innerBubbleSeeds.push({
      angle: (i / INNER_BUBBLE_COUNT) * Math.PI * 2,
      rad: 0.18 + (i % 4) * 0.11,
      elev: ((i % 5) - 2) * 0.16,
      spd: 1.05 + (i % 4) * 0.34,
      size: 0.62 + (i % 3) * 0.32,
      phase: i * 1.37,
    });
  }
  fluidRig.add(innerBubbleInst);

  // 克制收敛的水球核心微光晕（严禁乳白雾团糊住球心）
  const sphereHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sphereHalo = new THREE.Sprite(sphereHaloMat);
  sphereHalo.scale.set(1.95, 1.95, 1);
  fluidRig.add(sphereHalo);

  // (2) 环绕水带与巨型水漩涡光环（严格位于水球外侧 r >= 1.24 且水球态自动淡隐，零割裂水球）
  const vortexRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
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
        if (uOpacity <= 0.002) discard;
        float streak = 0.55 + 0.45 * sin(vUv.x * 37.699 - uTime * 7.5 + sin(vUv.y * 12.56));
        float ridge = smoothstep(0.15, 0.85, sin(vUv.y * 3.14159));
        vec3 col = mix(uColor, vec3(0.88, 0.98, 1.0), streak * 0.65);
        gl_FragColor = vec4(col, ridge * streak * uOpacity);
      }
    `,
  }));

  const primaryRing = tracker.mesh(new THREE.TorusGeometry(1.24, 0.11, 14, 48), vortexRingMat);
  primaryRing.renderOrder = 3;
  primaryRing.visible = false;
  const secondaryRing = tracker.mesh(new THREE.TorusGeometry(1.14, 0.055, 10, 42), vortexRingMat);
  secondaryRing.rotation.set(0.65, 0.25, 0.4);
  secondaryRing.renderOrder = 3;
  secondaryRing.visible = false;
  fluidRig.add(primaryRing, secondaryRing);

  // (3) 6 柄晶透旋转水刃菱晶阵列（水刃态时凝结展开高速公转！）
  const bladeRig = new THREE.Group();
  fluidRig.add(bladeRig);
  const bladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa5f3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.58,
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

  // (4) 36 颗纤细晶莹水滴（LatheGeometry 纤巧泪滴微珠 r ≈ 0.025–0.036，彻底告别哑光乒乓球）
  const DROPLET_COUNT = 36;
  const dropletProfile = [
    new THREE.Vector2(0.001, -0.028),
    new THREE.Vector2(0.017, -0.024),
    new THREE.Vector2(0.029, -0.010),
    new THREE.Vector2(0.030, 0.006),
    new THREE.Vector2(0.021, 0.022),
    new THREE.Vector2(0.010, 0.038),
    new THREE.Vector2(0.001, 0.052),
  ];
  const dropletGeo = tracker.geo(new THREE.LatheGeometry(dropletProfile, 12));
  const dropletMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf6ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.34,
    roughness: 0.02,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  }));
  const dropletMesh = new THREE.InstancedMesh(dropletGeo, dropletMat, DROPLET_COUNT);
  dropletMesh.renderOrder = 3;
  const dropletDummy = new THREE.Object3D();
  const dropletColor = new THREE.Color();
  const dropletSeeds = [];
  const crystalHues = [0.54, 0.56, 0.58, 0.52, 0.60, 0.13, 0.55];
  for (let i = 0; i < DROPLET_COUNT; i++) {
    dropletColor.setHSL(crystalHues[i % crystalHues.length], 0.52, 0.86);
    dropletMesh.setColorAt(i, dropletColor);
    dropletSeeds.push({
      angle: (i / DROPLET_COUNT) * Math.PI * 2,
      elev: ((i % 7) - 3) * 0.22,
      speed: 0.82 + (i % 5) * 0.18,
      burstDir: (i % 2 === 0 ? 1 : -1) * (0.65 + (i % 6) * 0.22),
      size: 0.72 + (i % 4) * 0.16,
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

  // 共享倒角八角大理石/胡桃木基座生成器（匹配 heroBasinGroup 级工艺）
  function buildBeveledOctPlinth(radius, height, bevel = 0.016) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
    }));
    g.rotateX(Math.PI * 0.5);
    return g;
  }

  // --- 地标②：水幕黑板法阵启动台 (x: -3.2, z: -2.98，多阶凹槽车削雪瓷青金石仪座) ---
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(-3.2, 0, -2.98);

  const cPlinthBot = new THREE.Mesh(buildBeveledOctPlinth(0.45, 0.085, 0.016), stoneTrimMat);
  cPlinthBot.position.y = 0.095;
  cPlinthBot.castShadow = true;
  cPlinthBot.receiveShadow = true;
  const cPlinthTop = new THREE.Mesh(buildBeveledOctPlinth(0.36, 0.065, 0.012), marbleMat);
  cPlinthTop.position.y = 0.165;

  const cStemProfile = [
    new THREE.Vector2(0.002, 0.16),
    new THREE.Vector2(0.28, 0.16),
    new THREE.Vector2(0.25, 0.24),
    new THREE.Vector2(0.175, 0.34),
    new THREE.Vector2(0.155, 0.54),
    new THREE.Vector2(0.195, 0.62),
    new THREE.Vector2(0.148, 0.70),
    new THREE.Vector2(0.165, 0.88),
    new THREE.Vector2(0.26, 0.98),
    new THREE.Vector2(0.34, 1.05),
    new THREE.Vector2(0.002, 1.05),
  ];
  const cPedestal = tracker.mesh(new THREE.LatheGeometry(cStemProfile, 28), marbleMat);
  cPedestal.castShadow = true;
  cPedestal.receiveShadow = true;

  // 8 道古典凹槽雪瓷竖肋 + 3 道鎏金箍环 + 青金石腰鼓
  const cFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.54, 8));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fl = new THREE.Mesh(cFluteGeo, stoneTrimMat);
    fl.position.set(Math.cos(a) * 0.162, 0.61, Math.sin(a) * 0.162);
    consoleGroup.add(fl);
  }
  const cWaistLapis = tracker.mesh(new THREE.CylinderGeometry(0.188, 0.188, 0.1, 20), lapisMat);
  cWaistLapis.position.y = 0.62;
  [
    { y: 0.25, r: 0.245, t: 0.015 },
    { y: 0.56, r: 0.192, t: 0.014 },
    { y: 0.68, r: 0.192, t: 0.014 },
    { y: 1.04, r: 0.345, t: 0.018 },
  ].forEach(({ y, r, t }) => {
    const cRing = tracker.mesh(new THREE.TorusGeometry(r, t, 8, 28), brassMat);
    cRing.rotation.x = Math.PI * 0.5;
    cRing.position.y = y;
    consoleGroup.add(cRing);
  });

  // 倒角八角台面 + 青金石法阵表盘 + 四爪弧形黄铜托架
  const cTableSlab = new THREE.Mesh(buildBeveledOctPlinth(0.44, 0.07, 0.014), marbleMat);
  cTableSlab.position.y = 1.135;
  cTableSlab.castShadow = true;
  const cRimBrass = tracker.mesh(new THREE.TorusGeometry(0.425, 0.018, 8, 32), brassMat);
  cRimBrass.rotation.x = Math.PI * 0.5;
  cRimBrass.position.y = 1.145;
  const cDial = tracker.mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.036, 24), lapisMat);
  cDial.position.y = 1.168;
  const cDialRing = tracker.mesh(new THREE.TorusGeometry(0.325, 0.012, 6, 28), brassMat);
  cDialRing.rotation.x = Math.PI * 0.5;
  cDialRing.position.y = 1.186;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.30, 1.17, sa * 0.30),
      new THREE.Vector3(ca * 0.34, 1.32, sa * 0.34),
      new THREE.Vector3(ca * 0.24, 1.48, sa * 0.24),
    ]);
    consoleGroup.add(tracker.mesh(new THREE.TubeGeometry(clawCurve, 12, 0.013, 6, false), brassMat));
  }

  const consoleCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.62,
    roughness: 0.08,
    clearcoat: 1.0,
  }));
  const consoleCrystal = tracker.mesh(new THREE.OctahedronGeometry(0.21, 0), consoleCrystalMat);
  consoleCrystal.position.y = 1.62;
  const consoleRing = tracker.mesh(new THREE.TorusGeometry(0.31, 0.02, 8, 28), brassMat);
  consoleRing.position.y = 1.62;
  consoleGroup.add(cPlinthBot, cPlinthTop, cPedestal, cWaistLapis, cTableSlab, cRimBrass, cDial, cDialRing, consoleCrystal, consoleRing);
  group.add(consoleGroup);

  // --- 地标③：靠窗诺艾儿的魔力精算草稿本课桌 (x: -10.15, z: -2.72，3A 枫丹雕花胡桃木书案 + 车花桌腿 + 配套靠背椅) ---
  const noelleDeskGroup = new THREE.Group();
  noelleDeskGroup.position.set(-10.15, 0, -2.72);
  noelleDeskGroup.rotation.y = 0.14;

  const ndTop = tracker.mesh(new THREE.BoxGeometry(1.78, 0.068, 0.90), carvedWalnutMat);
  ndTop.position.y = 0.855;
  ndTop.castShadow = true;
  ndTop.receiveShadow = true;
  const ndTopLip = tracker.mesh(new THREE.BoxGeometry(1.82, 0.026, 0.94), darkOakMat);
  ndTopLip.position.y = 0.822;
  const ndBlotter = tracker.mesh(new THREE.BoxGeometry(1.36, 0.012, 0.62), lapisMat);
  ndBlotter.position.y = 0.892;
  const ndDrawer = tracker.mesh(new THREE.BoxGeometry(1.52, 0.20, 0.74), darkOakMat);
  ndDrawer.position.y = 0.715;
  const ndDrawerTrim = tracker.mesh(new THREE.BoxGeometry(1.54, 0.018, 0.76), brassMat);
  ndDrawerTrim.position.y = 0.618;
  noelleDeskGroup.add(ndTop, ndTopLip, ndBlotter, ndDrawer, ndDrawerTrim);

  // 桌角黄铜包角护铁 + 抽屉双面雕花嵌板与黄铜拉环
  [[-0.87, -0.43], [0.87, -0.43], [-0.87, 0.43], [0.87, 0.43]].forEach(([cx, cz]) => {
    const clasp = tracker.mesh(new THREE.BoxGeometry(0.10, 0.08, 0.10), brassMat);
    clasp.position.set(cx, 0.848, cz);
    noelleDeskGroup.add(clasp);
  });
  [-0.42, 0.42].forEach((dx) => {
    const dp = tracker.mesh(new THREE.BoxGeometry(0.62, 0.13, 0.024), oakWoodMat);
    dp.position.set(dx, 0.715, 0.375);
    const pull = tracker.mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 14), brassMat);
    pull.position.set(dx, 0.715, 0.398);
    noelleDeskGroup.add(dp, pull);
  });

  // 4 根车削胡桃木桌腿 + 黄铜靴套 + H 型车削拉档横撑
  const ndLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.055),
    new THREE.Vector2(0.028, 0.12),
    new THREE.Vector2(0.038, 0.28),
    new THREE.Vector2(0.046, 0.34),
    new THREE.Vector2(0.032, 0.41),
    new THREE.Vector2(0.042, 0.68),
    new THREE.Vector2(0.048, 0.81),
    new THREE.Vector2(0.002, 0.81),
  ], 12));
  const ndSabotGeo = tracker.geo(new THREE.CylinderGeometry(0.041, 0.044, 0.065, 12));
  [[-0.76, -0.34], [0.76, -0.34], [-0.76, 0.34], [0.76, 0.34]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(ndLegGeo, carvedWalnutMat);
    leg.position.set(lx, 0.0, lz);
    leg.castShadow = true;
    const sabot = new THREE.Mesh(ndSabotGeo, brassMat);
    sabot.position.set(lx, 0.033, lz);
    noelleDeskGroup.add(leg, sabot);
  });
  [-0.76, 0.76].forEach((lx) => {
    const sideStr = tracker.mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8), darkOakMat);
    sideStr.rotation.x = Math.PI * 0.5;
    sideStr.position.set(lx, 0.20, 0);
    noelleDeskGroup.add(sideStr);
  });
  const midStr = tracker.mesh(new THREE.CylinderGeometry(0.020, 0.020, 1.52, 8), brassMat);
  midStr.rotation.z = Math.PI * 0.5;
  midStr.position.set(0, 0.20, -0.14);
  noelleDeskGroup.add(midStr);

  // 配套斜摆学院车花靠背椅（位于书案前侧自然稍偏，避让诺艾儿站位 -11.4, -0.9）
  const noelleChair = buildAcademicWoodenChair();
  noelleChair.position.set(0.18, 0, 0.62);
  noelleChair.rotation.y = -0.22;
  noelleDeskGroup.add(noelleChair);

  // 摊开的精细草稿本（0.68 真实写实比例 + 带翻页动画右页，稳坐 y = 0.898m 桌面）
  const nbTex = createNoelleNotebookTexture(THREE, tracker, H);
  const nbMat = tracker.mat(new THREE.MeshStandardMaterial({ map: nbTex, roughness: 0.72 }));
  const nbCover = tracker.mesh(new THREE.BoxGeometry(0.52, 0.022, 0.33), bookCoverMats[0]);
  nbCover.position.set(-0.08, 0.909, 0.05);
  const nbPages = tracker.mesh(new THREE.PlaneGeometry(0.48, 0.29), nbMat);
  nbPages.rotation.x = -Math.PI * 0.5;
  nbPages.position.set(-0.08, 0.923, 0.05);

  const flipPivot = new THREE.Group();
  flipPivot.position.set(-0.08, 0.926, 0.05);
  const flipPage = tracker.mesh(new THREE.PlaneGeometry(0.23, 0.28), sharedPageMat);
  flipPage.rotation.x = -Math.PI * 0.5;
  flipPage.position.x = 0.115;
  flipPivot.add(flipPage);

  // 黄铜怀表（0.45 写实怀表尺度 r=4.1cm）+ 蓝水晶镇纸（0.55 写实尺度 r=5.6cm）+ 银羽毛笔
  const watchBody = tracker.mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.016, 16), brassMat);
  watchBody.position.set(0.44, 0.906, 0.14);
  const watchFace = tracker.mesh(
    new THREE.CircleGeometry(0.034, 16),
    tracker.mat(new THREE.MeshStandardMaterial({ map: worldTex.clockFace(), roughness: 0.3 }))
  );
  watchFace.rotation.x = -Math.PI * 0.5;
  watchFace.position.set(0.44, 0.916, 0.14);
  const watchCrown = tracker.mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 12), brassMat);
  watchCrown.position.set(0.44, 0.908, 0.092);

  const paperweightMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.48,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const paperweight = tracker.mesh(new THREE.OctahedronGeometry(0.056, 0), paperweightMat);
  paperweight.position.set(-0.52, 0.946, -0.14);

  const ndInk = new THREE.Mesh(inkGeo, inkBottleMat);
  ndInk.position.set(0.52, 0.940, -0.18);
  const ndQuill = new THREE.Mesh(quillGeo, quillMat);
  ndQuill.position.set(0.56, 1.075, -0.18);
  ndQuill.rotation.set(0.14, 0, -0.32);

  noelleDeskGroup.add(nbCover, nbPages, flipPivot, watchBody, watchFace, watchCrown, paperweight, ndInk, ndQuill);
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
  wisdomInst.position.set(-10.15, 1.02, -2.72);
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

  // --- 地标⑤：安娜·贝尔导师的共振音叉台 (x: 3.4, z: -2.96，精工声学比例音叉 + 亥姆霍兹共鸣木箱 + 薄壁水晶圣杯 + 绒面铜托架小锤) ---
  const forkGroup = new THREE.Group();
  forkGroup.position.set(3.4, 0, -2.96);

  const fkPlinthBot = new THREE.Mesh(buildBeveledOctPlinth(0.44, 0.08, 0.015), darkOakMat);
  fkPlinthBot.position.y = 0.09;
  fkPlinthBot.castShadow = true;
  fkPlinthBot.receiveShadow = true;
  const fkPlinthTop = new THREE.Mesh(buildBeveledOctPlinth(0.35, 0.06, 0.012), marbleMat);
  fkPlinthTop.position.y = 0.155;

  const fkStemProfile = [
    new THREE.Vector2(0.002, 0.15),
    new THREE.Vector2(0.27, 0.15),
    new THREE.Vector2(0.24, 0.23),
    new THREE.Vector2(0.165, 0.33),
    new THREE.Vector2(0.145, 0.50),
    new THREE.Vector2(0.195, 0.59),
    new THREE.Vector2(0.142, 0.68),
    new THREE.Vector2(0.16, 0.84),
    new THREE.Vector2(0.26, 0.94),
    new THREE.Vector2(0.34, 0.99),
    new THREE.Vector2(0.002, 0.99),
  ];
  const fkBase = tracker.mesh(new THREE.LatheGeometry(fkStemProfile, 28), carvedWalnutMat);
  fkBase.castShadow = true;
  fkBase.receiveShadow = true;

  // 6 道精致竖向黄铜线脚 + 3 道车削黄铜箍环
  const fkRibGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.5, 8));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(fkRibGeo, brassMat);
    rib.position.set(Math.cos(a) * 0.16, 0.58, Math.sin(a) * 0.16);
    forkGroup.add(rib);
  }
  [
    { y: 0.24, r: 0.238, t: 0.014 },
    { y: 0.59, r: 0.196, t: 0.016 },
    { y: 0.98, r: 0.34, t: 0.016 },
  ].forEach(({ y, r, t }) => {
    const fr = tracker.mesh(new THREE.TorusGeometry(r, t, 8, 28), brassMat);
    fr.rotation.x = Math.PI * 0.5;
    fr.position.y = y;
    forkGroup.add(fr);
  });

  // 倒角雪瓷声学桌面 + 鎏金护边环（顶面 y = 1.055）
  const fkTray = new THREE.Mesh(buildBeveledOctPlinth(0.45, 0.065, 0.014), marbleMat);
  fkTray.position.y = 1.055;
  fkTray.castShadow = true;
  fkTray.receiveShadow = true;
  const fkTrayRim = tracker.mesh(new THREE.TorusGeometry(0.435, 0.016, 8, 32), brassMat);
  fkTrayRim.rotation.x = Math.PI * 0.5;
  fkTrayRim.position.y = 1.066;

  // 薄壁高脚水晶共鸣圣杯（0.55 写实高脚圣杯比例：高 ~0.19m，与声学音叉和谐呼应）
  const chaliceProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.048, 0.009),
    new THREE.Vector2(0.013, 0.020),
    new THREE.Vector2(0.010, 0.062),
    new THREE.Vector2(0.018, 0.076),
    new THREE.Vector2(0.066, 0.100),
    new THREE.Vector2(0.088, 0.148),
    new THREE.Vector2(0.094, 0.188),
    new THREE.Vector2(0.087, 0.190),
    new THREE.Vector2(0.080, 0.148),
    new THREE.Vector2(0.058, 0.104),
    new THREE.Vector2(0.012, 0.086),
    new THREE.Vector2(0.002, 0.086),
  ];
  const chaliceGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f7ff,
    roughness: 0.04,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const fkBowl = tracker.mesh(new THREE.LatheGeometry(chaliceProfile, 28), chaliceGlassMat);
  fkBowl.position.set(0.16, 1.056, 0.02);
  const fkBowlRim = tracker.mesh(new THREE.TorusGeometry(0.091, 0.0042, 6, 28), brassMat);
  fkBowlRim.rotation.x = Math.PI * 0.5;
  fkBowlRim.position.set(0.16, 1.245, 0.02);
  const fkWater = tracker.mesh(
    new THREE.CylinderGeometry(0.076, 0.048, 0.062, 24),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.55,
      roughness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    }))
  );
  fkWater.position.set(0.16, 1.182, 0.02);

  // 精雕胡桃木亥姆霍兹共鸣音箱（带底脚、正面声孔黑腔、黄铜角扣与车削音叉座）
  const fkResGroup = new THREE.Group();
  fkResGroup.position.set(-0.15, 1.056, -0.02);
  const fkResBox = tracker.mesh(new THREE.BoxGeometry(0.24, 0.088, 0.16), carvedWalnutMat);
  fkResBox.position.y = 0.052;
  const fkResTop = tracker.mesh(new THREE.BoxGeometry(0.252, 0.014, 0.172), darkOakMat);
  fkResTop.position.y = 0.100;
  const fkResTrim = tracker.mesh(new THREE.BoxGeometry(0.256, 0.012, 0.176), brassMat);
  fkResTrim.position.y = 0.012;
  const fkSoundHole = tracker.mesh(
    new THREE.BoxGeometry(0.14, 0.048, 0.016),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x160f0b, roughness: 0.9 }))
  );
  fkSoundHole.position.set(0, 0.052, 0.076);
  const fkSoundTrim = tracker.mesh(new THREE.BoxGeometry(0.156, 0.062, 0.008), brassMat);
  fkSoundTrim.position.set(0, 0.052, 0.078);
  [[-0.118, -0.078], [0.118, -0.078], [-0.118, 0.078], [0.118, 0.078]].forEach(([fx, fz]) => {
    const fFoot = tracker.mesh(new THREE.CylinderGeometry(0.014, 0.010, 0.016, 8), brassMat);
    fFoot.position.set(fx, 0.008, fz);
    const fCorner = tracker.mesh(new THREE.BoxGeometry(0.024, 0.092, 0.024), brassMat);
    fCorner.position.set(fx, 0.054, fz);
    fkResGroup.add(fFoot, fCorner);
  });
  const fkSocket = tracker.mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.028, 12), brassMat);
  fkSocket.position.y = 0.116;
  fkResGroup.add(fkResBox, fkResTop, fkResTrim, fkSoundTrim, fkSoundHole, fkSocket);

  // 真实纤巧声学比例黄铜共振音叉（总高 ~0.37m，彻底消除“巨型铁叉”失调比例！）
  const forkRig = new THREE.Group();
  forkRig.position.set(-0.15, 1.182, -0.02);
  const fkStem = tracker.mesh(new THREE.CylinderGeometry(0.013, 0.018, 0.095, 12), brassMat);
  fkStem.position.y = 0.048;
  const fkStemCollar = tracker.mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 14), frostSilverMat);
  fkStemCollar.rotation.x = Math.PI * 0.5;
  fkStemCollar.position.y = 0.088;
  const fkU = tracker.mesh(new THREE.TorusGeometry(0.058, 0.0125, 8, 22, Math.PI), brassMat);
  fkU.rotation.z = Math.PI;
  fkU.position.y = 0.148;
  const prongL = tracker.mesh(new THREE.BoxGeometry(0.018, 0.24, 0.022), brassMat);
  prongL.position.set(-0.058, 0.268, 0);
  const prongR = prongL.clone();
  prongR.position.x = 0.058;
  const prongTipL = tracker.mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.018, 8), frostSilverMat);
  prongTipL.position.set(-0.058, 0.392, 0);
  const prongTipR = prongTipL.clone();
  prongTipR.position.x = 0.058;
  forkRig.add(fkStem, fkStemCollar, fkU, prongL, prongR, prongTipL, prongTipR);

  // 桌面固定绒面黄铜音锤托架（双立叉 + 皇家蓝天鹅绒衬垫，静置时稳托敲击小锤零悬空！）
  const cradleGroup = new THREE.Group();
  cradleGroup.position.set(0, 1.056, 0.22);
  [-0.25, -0.03].forEach((cx) => {
    const cFoot = tracker.mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.014, 10), brassMat);
    cFoot.position.set(cx, 0.007, 0);
    const cPost = tracker.mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.048, 8), brassMat);
    cPost.position.set(cx, 0.034, 0);
    const cU = tracker.mesh(new THREE.TorusGeometry(0.024, 0.0065, 6, 12, Math.PI), brassMat);
    cU.rotation.y = Math.PI * 0.5;
    cU.rotation.z = Math.PI;
    cU.position.set(cx, 0.068, 0);
    const cVelvet = tracker.mesh(new THREE.TorusGeometry(0.020, 0.0055, 6, 12, Math.PI), cushionBlueMat);
    cVelvet.rotation.y = Math.PI * 0.5;
    cVelvet.rotation.z = Math.PI;
    cVelvet.position.set(cx, 0.070, 0);
    cradleGroup.add(cFoot, cPost, cU, cVelvet);
  });
  const cradleBar = tracker.mesh(new THREE.BoxGeometry(0.24, 0.012, 0.026), brassMat);
  cradleBar.position.set(-0.14, 0.008, 0);
  cradleGroup.add(cradleBar);

  // 敲击小锤（静置时稳卧于绒面黄铜托架之上 y = 1.132, z = 0.22；交互时优雅扬起精准轻敲音叉臂！）
  const MALLET_REST_POS = new THREE.Vector3(-0.29, 1.132, 0.22);
  const MALLET_STRIKE_POS = new THREE.Vector3(-0.34, 1.44, 0.02);
  const malletPivot = new THREE.Group();
  malletPivot.position.copy(MALLET_REST_POS);
  const mStick = tracker.mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.27, 8), darkOakMat);
  mStick.rotation.z = -Math.PI * 0.5;
  mStick.position.set(0.135, 0, 0);
  const mCollar = tracker.mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.022, 8), brassMat);
  mCollar.rotation.z = -Math.PI * 0.5;
  mCollar.position.set(0.248, 0, 0);
  const mHead = tracker.mesh(new THREE.SphereGeometry(0.028, 10, 10), brassMat);
  mHead.position.set(0.274, 0, 0);
  const mFelt = tracker.mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 14), sharedPageMat);
  mFelt.rotation.y = Math.PI * 0.5;
  mFelt.position.set(0.274, 0, 0);
  malletPivot.add(mStick, mCollar, mHead, mFelt);

  // 3 圈扩散共振金青音波环（精准对齐新音叉尖端高度 y = 1.46）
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
    const sMesh = tracker.mesh(new THREE.TorusGeometry(0.26, 0.016, 8, 28), sMat);
    sMesh.position.set(-0.15, 1.46, -0.02);
    forkGroup.add(sMesh);
    sonicRings.push({ mesh: sMesh, mat: sMat, offset: i * 0.22 });
  }

  forkGroup.add(fkPlinthBot, fkPlinthTop, fkBase, fkTray, fkTrayRim, fkWater, fkBowl, fkBowlRim, fkResGroup, forkRig, cradleGroup, malletPivot);
  group.add(forkGroup);

  // --- 极轻柔通透冰蓝水珠微粒 / 柔和圆形水光微尘（彻底替换尖刺星芒，零六角雪花） ---
  const MOTE_COUNT = 72;
  const moteGeo = tracker.geo(new THREE.PlaneGeometry(0.088, 0.088));
  const moteMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 0.30 },
      uColorA: { value: new THREE.Color(0x6fd4ff) },
      uColorB: { value: new THREE.Color(0xdcf5ff) },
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
      uniform float uOpacity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        // 柔和晶润水珠圆光（外晕羽化 + 偏移高光点，绝无六芒雪花射线）
        float softOrb = pow(max(0.0, 1.0 - r), 2.1);
        float glint = exp(-dot(p - vec2(-0.22, 0.24), p - vec2(-0.22, 0.24)) * 18.0) * 0.55;
        vec3 col = mix(uColorA, uColorB, clamp(softOrb * 0.65 + glint, 0.0, 1.0));
        float alpha = clamp((softOrb * 0.78 + glint * 0.45) * uOpacity, 0.0, 0.85);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const moteInst = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
  moteInst.name = 'water_class_aqua_droplet_motes';
  const moteDummy = new THREE.Object3D();
  const moteData = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    moteData.push({
      x: ((i * 73) % 320) * 0.1 - 16,
      y: 0.65 + ((i * 41) % 70) * 0.1,
      z: -8.4 + ((i * 53) % 108) * 0.1,
      spd: 0.14 + (i % 5) * 0.05,
      phase: i * 1.13,
      scale: 0.52 + (i % 4) * 0.22,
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
    '本子右下角画着一只戴蝴蝶结的笑脸水滴涂鸦，旁边标注：「这是今天练出的第 7 号水精灵——不准被安娜导师发现！」',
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
    aqueductPulseStage: 99,
    forkResonance: 0.0,
    elapsedRef: 0.0,
  };

  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false, opacity: 0 });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    registerProximityMarker(mk, x, z, 0);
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
        poolWater.triggerWave(poolCenter.x, poolCenter.z, { strength: 1.5 });
        poolMoatWater.triggerWave(poolCenter.x + 1.65, poolCenter.z, { strength: 1.15 });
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
          poolWater.triggerWave(poolCenter.x, poolCenter.z, { strength: 1.25 });
          poolMoatWater.triggerWave(poolCenter.x - 1.65, poolCenter.z, { strength: 1.0 });
          if (aqBackWater) {
            aqBackWater.triggerWave(0.0, -10.06, { strength: 1.0 });
          }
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
        state.aqueductPulseStage = 0;
        state.aqueductSplashTimer = 1.0;
        if (aqFrontWater) {
          aqFrontWater.triggerWave(9.8, -2.84, { strength: 1.6 });
        }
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
        poolWater.triggerWave(poolCenter.x + 0.42, poolCenter.z + 0.12, { strength: 1.25 });
        poolMoatWater.triggerWave(poolCenter.x + 1.68, poolCenter.z + 0.15, { strength: 1.05 });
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

  const shaftColIce = new THREE.Color(0xb2e0ff);
  const shaftColGold = new THREE.Color(0xeddcb5);
  const shaftColDusk = new THREE.Color(0xf4cda2);
  const shaftColNight = new THREE.Color(0x6fa6eb);
  const shaftScratchCol = new THREE.Color();

  function update(rawDt, elapsed, env = {}) {
    const dt = Math.min(rawDt || 0.016, 0.08);
    state.elapsedRef = elapsed;

    const sun = env.sunFactor ?? 1.0;
    const dusk = env.duskFactor ?? 0.0;
    const night = env.nightFactor ?? 0.0;
    const fog = env.fogDensity ?? 0.0;
    const wind = env.windStrength ?? 0.25;
    const flash = env.lightningFlash ?? 0.0;

    // 1. 严格隐藏全部地面发光传送/交互圆环（保留全部传送门与 [E] 交互热点），并令希尔维亚双靴接触 AO 影紧随双靴
    const hasPlayerPos = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    if (hasPlayerPos) {
      sylviaBootShadow.position.set(env.playerX, 0.008, env.playerZ);
    } else {
      sylviaBootShadow.position.set(spawns.default[0], 0.008, spawns.default[1]);
    }
    for (let i = 0; i < floorMarkers.length; i++) {
      const fm = floorMarkers[i];
      if (fm.mk && fm.mk.group) fm.mk.group.visible = false;
      if (fm.ringMesh) {
        fm.ringMesh.material.uniforms.uOpacity.value = 0;
        fm.ringMesh.visible = false;
      }
    }

    // 2. 大教堂彩窗、中央玫瑰圆窗与 5 束轻透体积光昼夜联动（蓝青紫宝石区间 0.72–0.92，零白爆）
    const winEmissiveTarget = Math.min(0.92, Math.max(0.72, 0.74 + sun * 0.12 + dusk * 0.05 + night * 0.02 + flash * 0.05));
    const shaftBaseOp = Math.min(0.115, 0.072 + sun * 0.026 + dusk * 0.012 - night * 0.014);
    for (let i = 0; i < gothicWindows.length; i++) {
      const gw = gothicWindows[i];
      gw.update(elapsed, env);
      if (gw.glassMat) {
        gw.glassMat.emissiveIntensity = winEmissiveTarget;
      }
      if (gw.shaft) {
        const sm = gw.shaft.material || (gw.shaft.mesh && gw.shaft.mesh.material);
        shaftScratchCol.copy(i % 2 === 0 ? shaftColIce : shaftColGold);
        if (dusk > 0.01) shaftScratchCol.lerp(shaftColDusk, Math.min(1, dusk * 0.65));
        if (night > 0.01) shaftScratchCol.lerp(shaftColNight, Math.min(1, night * 0.72));
        const op = Math.min(0.115, Math.max(0.055, shaftBaseOp));
        if (typeof gw.shaft.setState === 'function') {
          gw.shaft.setState(shaftScratchCol, op, elapsed);
        }
        if (sm && sm.uniforms) {
          if (sm.uniforms.uReadability) sm.uniforms.uReadability.value = 0.50;
          if (sm.uniforms.uOpacity) sm.uniforms.uOpacity.value = op;
          if (sm.uniforms.uColor) sm.uniforms.uColor.value.copy(shaftScratchCol);
        }
      }
    }
    roseCrest.update(elapsed, env);
    if (roseCrest.glassMat) {
      roseCrest.glassMat.emissiveIntensity = Math.min(0.90, Math.max(0.72, winEmissiveTarget * 0.96));
    }
    if (roseCrest.shaft) {
      const rsm = roseCrest.shaft.material || (roseCrest.shaft.mesh && roseCrest.shaft.mesh.material);
      shaftScratchCol.copy(shaftColIce).lerp(shaftColGold, 0.35);
      if (dusk > 0.01) shaftScratchCol.lerp(shaftColDusk, Math.min(1, dusk * 0.65));
      if (night > 0.01) shaftScratchCol.lerp(shaftColNight, Math.min(1, night * 0.72));
      const rOp = Math.min(0.082, Math.max(0.045, shaftBaseOp * 0.74));
      if (typeof roseCrest.shaft.setState === 'function') {
        roseCrest.shaft.setState(shaftScratchCol, rOp, elapsed);
      }
      if (rsm && rsm.uniforms) {
        if (rsm.uniforms.uReadability) rsm.uniforms.uReadability.value = 0.48;
        if (rsm.uniforms.uOpacity) rsm.uniforms.uOpacity.value = rOp;
        if (rsm.uniforms.uColor) rsm.uniforms.uColor.value.copy(shaftScratchCol);
      }
    }
    const transomLight = 0.73 + sun * 0.11 + dusk * 0.04 + night * 0.02 + flash * 0.04;
    for (let i = 0; i < doorTransoms.length; i++) {
      const dtItem = doorTransoms[i];
      transomScratchColor.copy(dtItem.dayColor);
      if (dusk > 0.01) transomScratchColor.lerp(dtItem.duskColor, Math.min(1, dusk * 0.65));
      if (night > 0.01) transomScratchColor.lerp(dtItem.nightColor, Math.min(1, night * 0.72));
      dtItem.mat.emissive.copy(transomScratchColor);
      dtItem.mat.emissiveIntensity = Math.min(dtItem.max, Math.max(0.72, transomLight * dtItem.scale));
    }
    const chBoost = 0.88 + dusk * 0.35 + night * 0.52 + state.gridActivation * 0.28;
    for (let i = 0; i < chandeliers.length; i++) {
      chandeliers[i].setBoost(chBoost);
      chandeliers[i].update(elapsed);
    }
    for (let i = 0; i < chandelierCrystals.length; i++) {
      chandelierCrystals[i].emissiveIntensity = Math.min(
        1.30,
        0.48 + night * 0.32 + state.gridActivation * 0.38 + Math.sin(elapsed * 2.2 + i) * 0.08
      );
    }
    for (let i = 0; i < wallSconces.length; i++) {
      const sc = wallSconces[i];
      const fl = 0.94 + 0.06 * Math.sin(elapsed * 6.8 + sc.phase);
      const lv = Math.min(1.45, 0.48 + dusk * 0.36 + night * 0.52 + fog * 0.14);
      sc.bulbMat.emissiveIntensity = Math.min(1.30, lv * 0.86 * fl);
      sc.haloMat.opacity = Math.min(0.48, lv * 0.30 * fl);
      if (sc.pt) sc.pt.intensity = Math.min(1.65, lv * 1.15 * fl);
    }

    // 图书馆星仪门廊动画
    libraryPortalVeilMat.uniforms.uTime.value = elapsed;
    libraryPortalVeilMat.uniforms.uBoost.value = 0.22 + night * 0.2 + state.gridActivation * 0.18;
    if (libraryAstrolabe) {
      libraryAstrolabe.rotation.y = elapsed * 0.65;
      libraryAstrolabe.rotation.z = Math.sin(elapsed * 0.9) * 0.12;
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

    // 嵌入黄铜暗槽：常态零发光防亮青外泄，仅法阵激活时渐亮魔导脉流
    conduitMat.emissiveIntensity = state.gridActivation > 0.02
      ? Math.min(0.95, state.gridActivation * (0.78 + Math.sin(elapsed * 3.2) * 0.12))
      : 0.0;
    blackboardLight.intensity = 0.95 + night * 0.55 + state.gridActivation * 3.6 + flash * 1.4;

    // 控制台悬浮青金晶石自转上升
    consoleCrystal.position.y = 1.6 + state.gridActivation * 0.22 + Math.sin(elapsed * 2.8) * 0.06;
    consoleCrystal.rotation.y = elapsed * (1.1 + state.gridActivation * 2.8);
    consoleCrystalMat.emissiveIntensity = Math.min(1.32, 0.62 + state.gridActivation * 0.68);
    consoleRing.rotation.x = elapsed * (0.8 + state.gridActivation * 2.2);
    consoleRing.rotation.y = elapsed * 0.6;

    // 4. 创意亮点①：悬浮水球流体三态平滑实时变形（球体 / 水环 / 水刃 + 36 颗晶莹水滴 + 14 颗球内跃动气泡）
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
    const sXZ = 0.28 + state.wSphere * 0.76 + state.wRing * 0.16 + state.wBlade * 0.24 + burstCurve * 0.10;
    const sY = 0.22 + state.wSphere * 0.82 + state.wRing * 0.04 + state.wBlade * 0.3 + burstCurve * 0.09;
    liquidSphere.scale.set(sXZ, sY, sXZ);
    liquidSphere.rotation.y = elapsed * (0.55 + state.wRing * 1.6 + state.wBlade * 2.2);
    fluidRig.position.y = 2.28 + Math.sin(elapsed * 1.9) * 0.09 + burstCurve * 0.18;

    liquidSphereMat.uniforms.uTime.value = elapsed;
    liquidSphereMat.uniforms.uDeformAmp.value = 0.062 + state.wRing * 0.04 + state.wBlade * 0.03 + burstCurve * 0.08;
    liquidSphereMat.uniforms.uModeGlow.value = state.gridActivation * 0.45 + burstCurve * 0.75 + state.wBlade * 0.30;

    // 球内 14 颗晶透跃动微水珠螺旋游弋（水球态清晰可见，凸显澄澈魔导水晶水球体积通透度）
    const innerVis = Math.max(0.01, state.wSphere * 0.95 + state.wBlade * 0.25);
    innerBubbleInst.visible = state.wSphere > 0.08;
    if (innerBubbleInst.visible) {
      for (let i = 0; i < INNER_BUBBLE_COUNT; i++) {
        const bs = innerBubbleSeeds[i];
        const a = bs.angle + elapsed * bs.spd;
        const r = bs.rad * sXZ;
        const y = (bs.elev + Math.sin(elapsed * 1.9 + bs.phase) * 0.14) * sY;
        innerBubbleDummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        innerBubbleDummy.scale.setScalar(bs.size * innerVis * (0.85 + 0.15 * Math.sin(elapsed * 3.4 + bs.phase)));
        innerBubbleDummy.updateMatrix();
        innerBubbleInst.setMatrixAt(i, innerBubbleDummy.matrix);
      }
      innerBubbleInst.instanceMatrix.needsUpdate = true;
    }

    // 环绕水带与巨型水漩涡光环（严格位于球体外侧 r >= 1.28，水球态完全淡隐杜绝赤道横切！）
    const ringScale = 1.08 + state.wRing * 0.42 - state.wBlade * 0.06 + burstCurve * 0.20;
    primaryRing.scale.set(ringScale, ringScale, 0.7 + state.wRing * 0.85);
    primaryRing.rotation.x = Math.PI * 0.5 - state.wSphere * 0.32 + Math.sin(elapsed * 1.3) * 0.1;
    primaryRing.rotation.z = elapsed * (0.9 + state.wRing * 3.8 + state.wBlade * 1.8);

    secondaryRing.scale.setScalar(1.08 + state.wRing * 0.38 + burstCurve * 0.16);
    secondaryRing.rotation.x = 0.68 + elapsed * (0.6 + state.wRing * 2.2);
    secondaryRing.rotation.y = -elapsed * (0.85 + state.wRing * 3.1);

    const ringVis = Math.max(0, state.wRing * 0.84 + state.wBlade * 0.26 + burstCurve * 0.52);
    vortexRingMat.uniforms.uTime.value = elapsed;
    vortexRingMat.uniforms.uOpacity.value = ringVis;
    primaryRing.visible = ringVis > 0.01;
    secondaryRing.visible = ringVis > 0.01;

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
    bladeMat.emissiveIntensity = Math.min(1.32, 0.56 + state.wBlade * 0.48 + state.gridActivation * 0.26);

    // 36 颗晶莹泪滴微水珠螺旋爆发与三态轨道编舞（沿公转切线轻盈流线朝向）
    for (let i = 0; i < DROPLET_COUNT; i++) {
      const ds = dropletSeeds[i];
      const spin = elapsed * ds.speed * (0.9 + state.wRing * 2.6 + state.wBlade * 3.1);
      const a = ds.angle + spin + burstCurve * 1.8 * ds.burstDir;
      const baseR = state.wSphere * 1.12 + state.wRing * (1.58 + Math.sin(ds.angle * 3 + elapsed * 3) * 0.26)
                  + state.wBlade * (1.78 + (i % 2) * 0.28);
      const rad = baseR + burstCurve * (0.92 + (i % 5) * 0.24);
      const elev = ds.elev * (state.wSphere * 1.35 + state.wRing * 0.35 + state.wBlade * 0.65)
                 + Math.sin(elapsed * 2.4 + ds.angle * 2) * 0.12
                 + burstCurve * Math.sin(ds.angle * 2.5) * 0.6;
      dropletDummy.position.set(Math.cos(a) * rad, elev, Math.sin(a) * rad);
      dropletDummy.rotation.set(0.35 * Math.sin(elapsed * 2 + i), -a, Math.PI * 0.42);
      const sc = ds.size * (0.85 + burstCurve * 0.45 + state.wRing * 0.15);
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
    if (poolWater.uniforms) {
      if (poolWater.uniforms.uLanternPos && poolWater.uniforms.uLanternPos.value[0]) {
        poolWater.uniforms.uLanternPos.value[0].w = Math.min(
          1.25,
          0.55 + state.gridActivation * 0.42 + burstCurve * 0.48 + state.forkResonance * 0.25
        );
      }
      if (poolWater.uniforms.uCausticStrength) {
        poolWater.uniforms.uCausticStrength.value = 0.92 + state.gridActivation * 0.28 + burstCurve * 0.22;
      }
    }
    sphereLight.intensity = 2.6 + night * 0.7 + state.gridActivation * 1.5 + burstCurve * 2.2 + state.forkResonance * 1.1;
    sphereHaloMat.opacity = 0.12 + state.gridActivation * 0.14 + burstCurve * 0.18;
    poolRuneBandMat.emissiveIntensity = Math.min(
      1.32,
      0.52 + state.gridActivation * 0.44 + burstCurve * 0.28 + Math.sin(elapsed * 2.6) * 0.08
    );
    conduitFlowMat.uniforms.uTime.value = elapsed;
    conduitFlowMat.uniforms.uBoost.value = 0.58 + state.gridActivation * 0.42 + burstCurve * 0.55 + state.forkResonance * 0.3;
    hydroCrown.rotation.y = elapsed * (0.42 + state.wRing * 0.85 + state.wBlade * 1.2);
    for (let i = 0; i < poolRuneMats.length; i++) {
      poolRuneMats[i].emissiveIntensity = Math.min(
        1.32,
        0.58 + state.gridActivation * 0.56 + Math.sin(elapsed * 3.0 + i * 0.78) * 0.14
      );
    }

    // 5. 下沉式沿墙明渠与中央环形明渠 3A 水面引擎、微交互④波纹接力、黄铜狮首水柱与蓝晶簇
    const aqOrbGlow = Math.min(1.05, 0.40 + state.gridActivation * 0.42 + burstCurve * 0.32);
    const aqCaustic = 0.98 + state.gridActivation * 0.26;
    for (let i = 0; i < aqueductWaters.length; i++) {
      const aw = aqueductWaters[i];
      aw.update(elapsed, env);
      if (aw.uniforms) {
        if (aw.uniforms.uCausticStrength) aw.uniforms.uCausticStrength.value = aqCaustic;
        if (aw.uniforms.uFoamStrength) aw.uniforms.uFoamStrength.value = 0.035;
        if (aw.uniforms.uLanternPos && aw.uniforms.uLanternPos.value[5]) {
          aw.uniforms.uLanternPos.value[5].w = aqOrbGlow;
        }
      }
    }
    if (state.aqueductPulseStage < 5) {
      const pdt = elapsed - state.aqueductPulseStart;
      if (state.aqueductPulseStage === 0 && pdt >= 0.45) {
        state.aqueductPulseStage = 1;
        if (aqFrontWater) aqFrontWater.triggerWave(13.6, -2.84, { strength: 1.2 });
        if (aqRightWater) aqRightWater.triggerWave(16.1, -3.2, { strength: 1.35 });
      }
      if (state.aqueductPulseStage === 1 && pdt >= 1.15) {
        state.aqueductPulseStage = 2;
        if (aqRightWater) aqRightWater.triggerWave(16.1, -8.8, { strength: 1.25 });
        if (aqBackWater) aqBackWater.triggerWave(14.5, -10.06, { strength: 1.35 });
      }
      if (state.aqueductPulseStage === 2 && pdt >= 1.85) {
        state.aqueductPulseStage = 3;
        if (aqBackWater) aqBackWater.triggerWave(4.5, -10.06, { strength: 1.25 });
      }
      if (state.aqueductPulseStage === 3 && pdt >= 2.55) {
        state.aqueductPulseStage = 4;
        if (aqBackWater) aqBackWater.triggerWave(-6.5, -10.06, { strength: 1.2 });
      }
      if (state.aqueductPulseStage === 4 && pdt >= 3.25) {
        state.aqueductPulseStage = 5;
        if (aqBackWater) aqBackWater.triggerWave(-15.5, -10.06, { strength: 1.15 });
        if (aqLeftWater) aqLeftWater.triggerWave(-16.1, -9.0, { strength: 1.2 });
      }
    }

    for (let i = 0; i < spoutStreams.length; i++) {
      const surge = 1.0 + state.aqueductSplashTimer * 0.45 + Math.sin(elapsed * 9.5 + i * 1.7) * 0.08;
      spoutStreams[i].scale.set(surge, 1.0, surge);
    }
    for (let i = 0; i < aqueductCrystals.length; i++) {
      aqueductCrystals[i].mat.emissiveIntensity = Math.min(
        1.30,
        0.48 + state.gridActivation * 0.64 + Math.sin(elapsed * 2.4 + i) * 0.12
      );
    }
    for (let i = 0; i < frostCrystalsRight.length; i++) {
      frostCrystalsRight[i].mat.emissiveIntensity = Math.min(
        1.30,
        0.56 + night * 0.42 + Math.sin(elapsed * 2.1 + i * 1.5) * 0.12
      );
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
      flipPivot.rotation.z = Math.sin(Math.min(1, p * 1.6) * Math.PI) * 2.65;
      paperweightMat.emissiveIntensity = Math.min(1.32, 0.48 + Math.sin(state.notebookAnim * Math.PI) * 0.82);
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
      paperweightMat.emissiveIntensity = 0.48;
      wisdomMat.opacity = 0;
    }

    // 7. 微交互⑤ 安娜·贝尔导师音叉振动 + 敲击小锤从绒面托架扬起敲击后稳落归位
    if (state.forkResonance > 0) {
      state.forkResonance = Math.max(0, state.forkResonance - dt * 0.42);
      const t = 1.0 - state.forkResonance;
      if (t < 0.14) {
        const u = t / 0.14;
        const ease = u * u * (3 - 2 * u);
        malletPivot.position.lerpVectors(MALLET_REST_POS, MALLET_STRIKE_POS, ease);
        malletPivot.rotation.z = ease * 0.48;
      } else if (t < 0.24) {
        const u = (t - 0.14) / 0.10;
        malletPivot.position.copy(MALLET_STRIKE_POS);
        malletPivot.rotation.z = 0.48 - Math.sin(u * Math.PI) * 0.82;
      } else if (t < 0.44) {
        const u = (t - 0.24) / 0.20;
        const ease = u * u * (3 - 2 * u);
        malletPivot.position.lerpVectors(MALLET_STRIKE_POS, MALLET_REST_POS, ease);
        malletPivot.rotation.z = (1 - ease) * 0.48;
      } else {
        malletPivot.position.copy(MALLET_REST_POS);
        malletPivot.rotation.z = 0;
      }
      const vib = Math.sin(elapsed * 64.0) * 0.03 * state.forkResonance;
      prongL.position.x = -0.105 - vib;
      prongR.position.x = 0.105 + vib;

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
      malletPivot.position.copy(MALLET_REST_POS);
      malletPivot.rotation.z = 0;
      prongL.position.x = -0.105;
      prongR.position.x = 0.105;
      for (let i = 0; i < sonicRings.length; i++) sonicRings[i].mat.opacity = 0;
    }

    // 阶梯课桌所有玻璃烧杯/量筒液体共鸣发光（严格控曝 <= 1.35）
    for (let i = 0; i < resonantFlaskMats.length; i++) {
      const rf = resonantFlaskMats[i];
      const pulse = Math.sin(elapsed * 6.5 + rf.phase) * 0.5 + 0.5;
      rf.mat.emissiveIntensity = Math.min(
        1.32,
        0.36 + state.gridActivation * 0.34 + state.forkResonance * (0.36 + pulse * 0.24)
      );
    }

    // 8. 局部水池周缘柔光波纹 & 纯净圆形冰蓝水珠微尘昼夜联动
    causticsMat.uniforms.uTime.value = elapsed;
    causticsMat.uniforms.uOpacity.value = Math.min(
      0.18,
      0.042 + sun * 0.022 + dusk * 0.018 + night * 0.015 + state.gridActivation * 0.10 + flash * 0.06
    );
    const cCol = dusk > 0.45 ? 0xf6b98e : night > 0.5 ? 0x7dd3fc : 0x86d8ff;
    causticsMat.uniforms.uColor.value.setHex(cCol);

    moteMat.uniforms.uOpacity.value = 0.22 + sun * 0.08 + night * 0.10 + state.gridActivation * 0.14;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const md = moteData[i];
      const yy = ((md.y + elapsed * md.spd) % 7.4) + 0.45;
      moteDummy.position.set(
        md.x + Math.sin(elapsed * (0.7 + wind * 0.4) + md.phase) * 0.32,
        yy,
        md.z + Math.cos(elapsed * 0.6 + md.phase) * 0.22
      );
      const pulseSc = md.scale * (0.75 + 0.25 * Math.sin(elapsed * 2.6 + md.phase));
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
