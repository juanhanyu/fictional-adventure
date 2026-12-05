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
