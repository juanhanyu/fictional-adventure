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

  // （已移除原 18cm 物理断层硬纸板假围巾，让雕花黄铜护角、皮带搭扣与侦探书堆利落呈现）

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
    width: 0.24,
    height: 0.22,
    depth: 0.22,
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
export function enhanceProps(THREE, ctx, built) {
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
        hemStyle: 'pointed',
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

  // 4.1 飘窗东侧耐寒冰蓝干花束小花盆抬至深蓝绒垫顶面 (3.16, 1.22, -3.62) 避开米白枕与右蓝枕
  const eastSillPot = buildWindowsillPot(THREE, tracker, H, mats, {
    style: 'frostBloom',
    seed: 3121,
    withBellStems: true,
  });
  eastSillPot.group.position.set(3.16, 1.22, -3.62);
  group.add(eastSillPot.group);
  sillPots.push(eastSillPot);

  // 飘窗西侧耐寒迷你雪松绿植盆栽抬至深蓝绒垫顶面 (1.88, 1.22, -3.66) 避开左蓝枕与白瓷铃兰瓶
  const westSillPot = buildWindowsillPot(THREE, tracker, H, mats, {
    style: 'snowPine',
    seed: 3122,
    withBellStems: false,
  });
  westSillPot.group.position.set(1.88, 1.22, -3.66);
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

  // 诺艾儿藏书箱顶面（y = 0.435）压放的 2 张手写术式推导稿纸
  [
    { x: -1.86, y: 0.438, z: 2.02, ry: 0.26, w: 0.20, d: 0.25, tex: studySheetTexB },
    { x: -1.68, y: 0.441, z: 2.04, ry: -0.14, w: 0.19, d: 0.24, tex: studySheetTexA },
  ].forEach((sh) => {
    const sheet = buildFoldedStudySheet(sh.tex, sh.w, sh.d);
    sheet.position.set(sh.x, sh.y, sh.z);
    sheet.rotation.y = sh.ry;
    group.add(sheet);
  });

  // 两枚精致 3D 冰蓝香槟金星辰书签（一枚置于藏书箱顶面，一枚置于书桌右前角）
  [
    { x: -1.42, y: 0.440, z: 1.84, ry: 0.45 },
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
