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
 * 定制 CanvasTexture #1：《七座山》苍穹星图天幕巨幅壁画（1024 x 768）
 */
function buildSevenMountainsMuralTexture(THREE, tracker) {
  const pack = createSafeCanvas(1024, 768);
  if (!pack) return null;
  const { canvas, ctx } = pack;
  const W = 1024;
  const H = 768;

  // 深邃午夜靛蓝星穹背景渐变
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#07112b');
  bg.addColorStop(0.38, '#10214a');
  bg.addColorStop(0.72, '#1a3164');
  bg.addColorStop(1.0, '#0c1836');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 中央星云极光柔晕
  const neb = ctx.createRadialGradient(W * 0.5, H * 0.42, 24, W * 0.5, H * 0.42, 420);
  neb.addColorStop(0.0, 'rgba(96, 165, 250, 0.34)');
  neb.addColorStop(0.45, 'rgba(56, 189, 248, 0.16)');
  neb.addColorStop(0.8, 'rgba(139, 92, 246, 0.08)');
  neb.addColorStop(1.0, 'rgba(7, 17, 43, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, W, H);

  // 金色星轨经纬罗盘与黄道同心圆
  const cx = W * 0.5;
  const cy = H * 0.42;
  ctx.strokeStyle = 'rgba(240, 201, 117, 0.36)';
  ctx.lineWidth = 2;
  [120, 210, 305, 390].forEach((r, idx) => {
    ctx.beginPath();
    ctx.setLineDash(idx % 2 === 1 ? [10, 8] : []);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // 24 道罗盘经线与倾斜黄道椭圆
  ctx.strokeStyle = 'rgba(240, 201, 117, 0.18)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
    ctx.lineTo(cx + Math.cos(a) * 410, cy + Math.sin(a) * 410);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.24);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 385, 135, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(0.48);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 340, 110, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 背景星海散点（确定性伪随机）
  let seed = 70719;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 260; i++) {
    const sx = 46 + rnd() * (W - 92);
    const sy = 56 + rnd() * (H * 0.62);
    const sr = 0.8 + rnd() * 2.1;
    const alpha = 0.35 + rnd() * 0.65;
    ctx.fillStyle = rnd() > 0.72
      ? `rgba(253, 230, 138, ${alpha.toFixed(2)})`
      : `rgba(219, 234, 254, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 远层群山剪影（冰蓝朦胧山脊）
  ctx.fillStyle = 'rgba(30, 58, 138, 0.55)';
  ctx.beginPath();
  ctx.moveTo(40, H - 56);
  const backRidge = [
    [110, 510], [185, 540], [275, 455], [360, 505], [440, 420],
    [512, 365], [595, 435], [685, 490], [760, 445], [855, 520], [935, 488], [984, H - 56],
  ];
  backRidge.forEach(([px, py]) => ctx.lineTo(px, py));
  ctx.closePath();
  ctx.fill();

  // 《七座山》银白冰峰主体与七星坐标
  const peaks = [
    { x: 142, y: 472, w: 120, starY: 368, col: '#fbbf24', label: 'I' },   // 剑神/西峰
    { x: 256, y: 422, w: 132, starY: 318, col: '#93c5fd', label: 'II' },  // 万神
    { x: 382, y: 374, w: 146, starY: 268, col: '#6ee7b7', label: 'III' }, // 药神
    { x: 512, y: 292, w: 185, starY: 188, col: '#fde68a', label: 'IV' },  // 主峰 · 法神/天巅
    { x: 642, y: 376, w: 146, starY: 270, col: '#7dd3fc', label: 'V' },   // 风神
    { x: 768, y: 424, w: 132, starY: 320, col: '#f8fafc', label: 'VI' },  // 圣女
    { x: 882, y: 470, w: 122, starY: 366, col: '#c084fc', label: 'VII' }, // 魔神
  ];

  // 先绘七峰山体（左阳银白雪面、右阴幽蓝岩面）
  const baseY = H - 56;
  peaks.forEach((pk) => {
    const gradL = ctx.createLinearGradient(pk.x - pk.w * 0.7, pk.y, pk.x, baseY);
    gradL.addColorStop(0, '#f8fafc');
    gradL.addColorStop(0.35, '#bae6fd');
    gradL.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = gradL;
    ctx.beginPath();
    ctx.moveTo(pk.x, pk.y);
    ctx.lineTo(pk.x - pk.w * 0.76, baseY);
    ctx.lineTo(pk.x + pk.w * 0.08, baseY);
    ctx.closePath();
    ctx.fill();

    const gradR = ctx.createLinearGradient(pk.x, pk.y, pk.x + pk.w * 0.76, baseY);
    gradR.addColorStop(0, '#cbd5e1');
    gradR.addColorStop(0.4, '#3b82f6');
    gradR.addColorStop(1, '#0f172a');
    ctx.fillStyle = gradR;
    ctx.beginPath();
    ctx.moveTo(pk.x, pk.y);
    ctx.lineTo(pk.x + pk.w * 0.08, baseY);
    ctx.lineTo(pk.x + pk.w * 0.78, baseY);
    ctx.closePath();
    ctx.fill();

    // 峰脊冰白高光边线
    ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pk.x - pk.w * 0.36, pk.y + (baseY - pk.y) * 0.45);
    ctx.lineTo(pk.x, pk.y);
    ctx.lineTo(pk.x + pk.w * 0.28, pk.y + (baseY - pk.y) * 0.38);
    ctx.stroke();
  });

  // 连接七颗主星的金色星座折线
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.78)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  peaks.forEach((pk, idx) => {
    if (idx === 0) ctx.moveTo(pk.x, pk.starY);
    else ctx.lineTo(pk.x, pk.starY);
  });
  ctx.stroke();

  // 七颗最亮星辰 + 垂向峰顶的星丝
  peaks.forEach((pk, idx) => {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(pk.x, pk.starY + 14);
    ctx.lineTo(pk.x, pk.y - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    const glowR = idx === 3 ? 42 : 28;
    const sg = ctx.createRadialGradient(pk.x, pk.starY, 2, pk.x, pk.starY, glowR);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.35, pk.col);
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(pk.x, pk.starY, glowR, 0, Math.PI * 2);
    ctx.fill();

    // 四芒星针
    const arm = idx === 3 ? 28 : 18;
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(pk.x, pk.starY - arm);
    ctx.lineTo(pk.x + 3.5, pk.starY - 3.5);
    ctx.lineTo(pk.x + arm, pk.starY);
    ctx.lineTo(pk.x + 3.5, pk.starY + 3.5);
    ctx.lineTo(pk.x, pk.starY + arm);
    ctx.lineTo(pk.x - 3.5, pk.starY + 3.5);
    ctx.lineTo(pk.x - arm, pk.starY);
    ctx.lineTo(pk.x - 3.5, pk.starY - 3.5);
    ctx.closePath();
    ctx.fill();
  });

  // 华贵鎏金双线装饰边框与拉丁古铭文
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, W - 68, H - 68);

  // 顶部与底部古铭文
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px Georgia, "Times New Roman", serif';
  ctx.fillText('✦  SEPTEM MONTES · ASTRA ET FATA  ✦', W * 0.5, 68);
  ctx.font = 'bold 20px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#dbeafe';
  ctx.fillText('ACADEMIA MAGICA SANCTI ASRA · ANNO IMPERII', W * 0.5, H - 34);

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

  // 1.1 共享基础 PBR 材质（胡桃木、雪瓷大理石、灰青哥特石、香槟鎏金、黑曜铁）
  const woodFloorTex = cloneTrackedTexture(tracker, worldTex.woodPlanks('dark').map, 14, 7, true);
  const darkStoneTex = cloneTrackedTexture(tracker, worldTex.stoneWall('dark'), 10, 4, true);
  const porcelainStoneTex = cloneTrackedTexture(tracker, worldTex.stoneWall('porcelain'), 5, 3, true);
  const carpetMainTex = cloneTrackedTexture(tracker, worldTex.royalCarpet('#7f1d28', '#e8c776'), 10, 1.5, true);
  const carpetAisleTex = cloneTrackedTexture(tracker, worldTex.royalCarpet('#7f1d28', '#e8c776'), 1.6, 3.2, true);
  const marbleMapTex = texLib?.marble?.map ? cloneTrackedTexture(tracker, texLib.marble.map, 4, 4, true) : null;

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: woodFloorTex,
    color: 0x9c7b62,
    roughness: 0.34,
    metalness: 0.14,
  }));
  const darkWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkStoneTex,
    color: 0x3b4863,
    roughness: 0.78,
    metalness: 0.08,
  }));
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: porcelainStoneTex,
    color: 0xdce6f5,
    roughness: 0.46,
    metalness: 0.08,
  }));
  const marbleStageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: marbleMapTex || porcelainStoneTex,
    color: 0xeef4fc,
    roughness: 0.24,
    metalness: 0.12,
  }));
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3c2519,
    roughness: 0.56,
    metalness: 0.1,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2bc62,
    roughness: 0.26,
    metalness: 0.88,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x946b34,
    roughness: 0.38,
    metalness: 0.78,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2636,
    roughness: 0.44,
    metalness: 0.82,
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

  // 1.5 左右对称千座阶梯式绒布座椅方阵（InstancedMesh 高性能千座礼堂气势）
  // 4 层阶梯基座（左翼 x = -15.6 ~ -5.2，右翼 x = +5.2 ~ +15.6，z = -3.8 ~ -8.6）
  const tierCount = 4;
  const seatRowsPerSide = 4;
  const seatsPerRow = 12;
  const balconySeatsPerSide = 14;
  const totalSeats = (seatRowsPerSide * seatsPerRow + balconySeatsPerSide) * 2; // 124 组精致实体椅位（视觉连片成千座气势）

  const riserWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f1d14,
    roughness: 0.68,
    metalness: 0.08,
  }));
  const riserStepGeo = tracker.geo(new THREE.BoxGeometry(10.6, 0.42, 1.24));
  const riserTrimGeo = tracker.geo(new THREE.BoxGeometry(10.64, 0.045, 0.06));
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
      trim.position.set(sideX, ry + 0.01, rz + 0.62);
      group.add(trim);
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

  // 使用 InstancedMesh 批量渲染皇家蓝 & 酒红鎏金绒布靠背座椅（坐垫 + 高靠背 + 鎏金框架）
  const seatCushionGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.16, 0.54));
  const seatBackGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.78, 0.12));
  const seatFrameGeo = tracker.geo(new THREE.BoxGeometry(0.7, 0.44, 0.56));

  const velvetInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.06,
  }));
  const frameInstMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9b35a,
    roughness: 0.34,
    metalness: 0.75,
  }));

  const cushionInst = new THREE.InstancedMesh(seatCushionGeo, velvetInstMat, totalSeats);
  const backInst = new THREE.InstancedMesh(seatBackGeo, velvetInstMat, totalSeats);
  const frameInst = new THREE.InstancedMesh(seatFrameGeo, frameInstMat, totalSeats);

  const dummy = new THREE.Object3D();
  const royalBlueCol = new THREE.Color(0x1d4ed8);
  const deepCrimsonCol = new THREE.Color(0x881337);
  const goldAccentCol = new THREE.Color(0x2563eb);
  let sIdx = 0;

  // 填充下层左右 4 排阶梯观礼席
  [-1, 1].forEach((sideSign) => {
    for (let r = 0; r < seatRowsPerSide; r++) {
      const yBase = (r + 1) * 0.42;
      const zPos = -4.2 - r * 1.24;
      const rowCol = r % 2 === 0 ? royalBlueCol : deepCrimsonCol;
      for (let c = 0; c < seatsPerRow; c++) {
        const xPos = sideSign * (5.65 + c * 0.86);
        const yaw = -sideSign * 0.16;

        // 坐垫
        dummy.position.set(xPos, yBase + 0.36, zPos + 0.05);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        cushionInst.setMatrixAt(sIdx, dummy.matrix);
        cushionInst.setColorAt(sIdx, rowCol);

        // 靠背
        dummy.position.set(xPos - Math.sin(yaw) * 0.24, yBase + 0.78, zPos - 0.22);
        dummy.rotation.set(-0.1, yaw, 0);
        dummy.updateMatrix();
        backInst.setMatrixAt(sIdx, dummy.matrix);
        backInst.setColorAt(sIdx, rowCol);

        // 底座金框
        dummy.position.set(xPos, yBase + 0.22, zPos);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        frameInst.setMatrixAt(sIdx, dummy.matrix);

        sIdx++;
      }
    }

    // 填充二层歌剧包厢尊贵席位
    for (let c = 0; c < balconySeatsPerSide; c++) {
      const xPos = sideSign * (6.9 + c * 0.84);
      const yBase = 5.42;
      const zPos = -8.25;
      const col = c % 3 === 0 ? goldAccentCol : deepCrimsonCol;

      dummy.position.set(xPos, yBase + 0.36, zPos + 0.04);
      dummy.rotation.set(0, -sideSign * 0.1, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cushionInst.setMatrixAt(sIdx, dummy.matrix);
      cushionInst.setColorAt(sIdx, col);

      dummy.position.set(xPos, yBase + 0.78, zPos - 0.22);
      dummy.rotation.set(-0.08, -sideSign * 0.1, 0);
      dummy.updateMatrix();
      backInst.setMatrixAt(sIdx, dummy.matrix);
      backInst.setColorAt(sIdx, col);

      dummy.position.set(xPos, yBase + 0.22, zPos);
      dummy.rotation.set(0, -sideSign * 0.1, 0);
      dummy.updateMatrix();
      frameInst.setMatrixAt(sIdx, dummy.matrix);

      sIdx++;
    }
  });

  cushionInst.count = sIdx;
  backInst.count = sIdx;
  frameInst.count = sIdx;
  cushionInst.instanceMatrix.needsUpdate = true;
  backInst.instanceMatrix.needsUpdate = true;
  frameInst.instanceMatrix.needsUpdate = true;
  if (cushionInst.instanceColor) cushionInst.instanceColor.needsUpdate = true;
  if (backInst.instanceColor) backInst.instanceColor.needsUpdate = true;
  group.add(frameInst, cushionInst, backInst);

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

  // 构造三座哥特礼堂实体门楼（西侧仪典主门、星辰祭迎宾侧门、东侧教学回廊拱门）
  function buildGrandArchPortal({ x, z, rotY, width = 2.6, height = 4.6, accentCol = 0x38bdf8, doubleLeaf = true }) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.rotation.y = rotY;

    const pillarGeo = tracker.geo(new THREE.BoxGeometry(0.46, height, 0.56));
    const pL = new THREE.Mesh(pillarGeo, porcelainMat);
    pL.position.set(-width * 0.5 - 0.16, height * 0.5, 0);
    const pR = pL.clone();
    pR.position.x = width * 0.5 + 0.16;
    pg.add(pL, pR);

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

  // 1.8 前景纵深框景（位于相机前方两侧边缘 z = 4.6，营造电影三层景深）
  const fgPostGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.24, 2.3, 10));
  const fgUrnGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.22, 0.62, 12));
  [-13.8, 13.8].forEach((fx) => {
    const fgG = new THREE.Group();
    fgG.position.set(fx, 0, 4.7);
    const colBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.75, 0.35, 0.75)), porcelainMat);
    colBase.position.y = 0.175;
    const colShaft = new THREE.Mesh(fgPostGeo, porcelainMat);
    colShaft.position.y = 1.45;
    const urn = new THREE.Mesh(fgUrnGeo, marbleStageMat);
    urn.position.y = 2.85;
    const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.035, 8, 20)), goldMat);
    goldRing.rotation.x = Math.PI * 0.5;
    goldRing.position.y = 3.12;
    fgG.add(colBase, colShaft, urn, goldRing);
    group.add(fgG);
  });

  // ==========================================================================
  // 【阶段 2：再精细化】定制程序化 CanvasTexture、雕刻石柱、魔晶吊灯与陈设
  // ==========================================================================

  // 2.1 生成全部 4 张定制 CanvasTexture
  const muralTex = buildSevenMountainsMuralTexture(THREE, tracker);
  const honorRollTex = buildHonorRollTexture(THREE, tracker);
  const curtainTex = buildRoyalVelvetCurtainTexture(THREE, tracker);
  const bannerTex = buildAcademyBannerTexture(THREE, tracker);

  // 2.2 《七座山》苍穹星图天幕巨幅壁画（立于中央高台正后方）
  const muralGroup = new THREE.Group();
  muralGroup.position.set(0, 4.25, -9.95);
  group.add(muralGroup);

  const muralMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: muralTex || worldTex.stainedGlass('starry'),
    emissiveMap: muralTex || undefined,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.42,
    roughness: 0.42,
    metalness: 0.12,
  }));
  const muralPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.6, 6.2)), muralMat);
  muralGroup.add(muralPlane);

  // 巨幅壁画华贵鎏金雕刻画框
  const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.1, 0.32, 0.28)), goldMat);
  frameTop.position.set(0, 3.22, 0.08);
  const frameBot = frameTop.clone();
  frameBot.position.y = -3.22;
  const frameSideGeo = tracker.geo(new THREE.BoxGeometry(0.32, 6.72, 0.28));
  const frameL = new THREE.Mesh(frameSideGeo, goldMat);
  frameL.position.set(-4.42, 0, 0.08);
  const frameR = frameL.clone();
  frameR.position.x = 4.42;
  muralGroup.add(frameTop, frameBot, frameL, frameR);

  // 2.3 高台两侧皇家蓝金丝绒垂幕帷幔 & 二层歌剧包厢装饰帷布
  const curtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: curtainTex || worldTex.damaskWallpaper('#1e3a8a', '#e5c16b'),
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

  // 2.4 8 根贯通天地的哥特集群主石柱（柱础 + 柱身 + 金环 + 柱头）与飘动校徽长旗
  const colPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.56, 0.68, 0.72, 8));
  const colShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.38, 0.44, 10.0, 12));
  const colBandGeo = tracker.geo(new THREE.TorusGeometry(0.43, 0.055, 8, 18));
  const colCapGeo = tracker.geo(new THREE.CylinderGeometry(0.66, 0.42, 0.64, 8));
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
    const band = new THREE.Mesh(colBandGeo, goldMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 5.4;
    const cap = new THREE.Mesh(colCapGeo, porcelainMat);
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

  // 2.8 高台阶梯两侧雪瓷花瓶与北极铃兰花簇
  const vaseGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.16, 0.72, 12));
  const flowerStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 }));
  const lilyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.32,
    roughness: 0.4,
  }));
  [-3.85, 3.85].forEach((vx) => {
    const vg = new THREE.Group();
    vg.position.set(vx, 0, -2.55);
    const vase = new THREE.Mesh(vaseGeo, marbleStageMat);
    vase.position.y = 0.36;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.025, 8, 16)), goldMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.72;
    vg.add(vase, rim);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 5)), flowerStemMat);
      stem.position.set(Math.cos(a) * 0.1, 0.92, Math.sin(a) * 0.1);
      stem.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
      const bloom = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 7, 7)), lilyMat);
      bloom.position.set(Math.cos(a) * 0.18, 1.15, Math.sin(a) * 0.18);
      vg.add(stem, bloom);
    }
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
})(window);
