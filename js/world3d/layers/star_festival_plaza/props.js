/**
 * js/world3d/layers/star_festival_plaza/props.js
 * 王都 · 星辰祭夜市广场（star_festival_plaza）— 英雄级细致物品景与故事微交互层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、tracker 全量释放契约：
 *   1. 英雄道具组 A【星辰祭限定甜点星糖摊 @ (+5.65, -2.55)】：
 *      蓝白金条纹布艺低矮摊篷 + H.createTeaServiceSet（热苹果红茶与三层星辰塔点心架）
 *      + 3 只定制 LatheGeometry 晶莹玻璃星糖罐（内置冰蓝/淡金/蔷薇多面体星糖）
 *      + 手绘 CanvasTexture《星辰祭限定甜点菜单》人字黑板立牌 + 全员接触阴影
 *   2. 英雄道具组 B【雪瓷雕花许愿灯座与近景升空祈愿浮灯群 @ (-2.25, +2.22)】：
 *      定制 LatheGeometry 雕花雪瓷石座 + 许愿签木案（H.createDetailedBookstack 祈愿名录、青瓷墨水瓶与羽毛笔）
 *      + 8 盏近景定制 LatheGeometry 多面星芒纸灯笼（暖琥珀烛芯微光，优雅缓升回环，零 PointLight）
 *   3. 英雄道具组 C【星辰祭星穹画廊架 @ (-6.38, -2.28) + 4 盏车床雕花节庆路灯 + 雪瓷星花槽 + 地面星彩落瓣与金纸屑】：
 *      H.createOrnateFramePainting(subject:'starry') + 手绘节庆铭牌告示 + 4 盏 H.createCarvedLanternPost(withLight:false)
 *   4. R8 新增 3 处克制西幻轻小说口吻 [E] 微交互（每处 4 条轮播台词，与既有 5 交互/4 出口/2 NPC 均相距 >= 2.43m）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 蓝白金条纹星纹摊篷布艺 CanvasTexture（交由 tracker.tex 释放） */
function createStarCanopyTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1658eb' : '#f5f9ff';
    ctx.fillRect(i * sw, 0, sw, 256);
    // 细腻织布竖纹与淡金细丝
    ctx.fillStyle = i % 2 === 0 ? 'rgba(240, 207, 123, 0.28)' : 'rgba(22, 88, 235, 0.08)';
    ctx.fillRect(i * sw + 2, 0, 3, 256);
  }
  // 底部皇家星金滚边与小四角星纹
  ctx.fillStyle = '#e8c468';
  ctx.fillRect(0, 212, 256, 10);
  ctx.fillStyle = '#172554';
  ctx.fillRect(0, 222, 256, 34);
  ctx.fillStyle = '#fde68a';
  for (let i = 0; i < 8; i++) {
    const sx = i * 32 + 16;
    const sy = 239;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7);
    ctx.lineTo(sx + 2.5, sy - 2.5);
    ctx.lineTo(sx + 7, sy);
    ctx.lineTo(sx + 2.5, sy + 2.5);
    ctx.lineTo(sx, sy + 7);
    ctx.lineTo(sx - 2.5, sy + 2.5);
    ctx.lineTo(sx - 7, sy);
    ctx.lineTo(sx - 2.5, sy - 2.5);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 《王都星辰祭纯几何天文星图》高精画廊右侧展板 CanvasTexture（100% 纯几何星座连线、星轨圆环与菱形星标，彻底零文字/零横线伪文字！） */
function createFestivalStarChartTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const drawDiamondStar = (x, y, rx, ry, fillCol, glowCol = null) => {
    ctx.save();
    if (glowCol) {
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = 7;
    }
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(x, y - ry);
    ctx.lineTo(x + rx * 0.42, y - ry * 0.34);
    ctx.lineTo(x + rx, y);
    ctx.lineTo(x + rx * 0.42, y + ry * 0.34);
    ctx.lineTo(x, y + ry);
    ctx.lineTo(x - rx * 0.42, y + ry * 0.34);
    ctx.lineTo(x - rx, y);
    ctx.lineTo(x - rx * 0.42, y - ry * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // 象牙雪瓷浅金羊皮纸底框
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f7f3ea');
  bg.addColorStop(1, '#e8dfd0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 外层香槟金几何双框与四角菱形星钉
  ctx.strokeStyle = '#d9b55c';
  ctx.lineWidth = 4.5;
  ctx.strokeRect(12, 12, 360, 488);
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(20, 20, 344, 472);
  [[28, 28], [356, 28], [28, 484], [356, 484]].forEach(([dx, dy]) => {
    drawDiamondStar(dx, dy, 6, 6, '#d9b55c');
  });

  // 顶部皇家深蓝星徽穹冠区（纯八芒星轨圆环 + 两侧菱形星标，彻底零伪文字！）
  const hdr = ctx.createLinearGradient(0, 24, 384, 140);
  hdr.addColorStop(0, '#0c1c48');
  hdr.addColorStop(0.5, '#1658eb');
  hdr.addColorStop(1, '#142b6e');
  ctx.fillStyle = hdr;
  ctx.fillRect(26, 26, 332, 108);
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 2.0;
  ctx.strokeRect(26, 26, 332, 108);

  const cx = 192;
  const hcy = 80;
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, hcy, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, hcy, 25, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 42 : 24;
    ctx.strokeStyle = i % 2 === 0 ? '#fde68a' : '#bae6fd';
    ctx.lineWidth = i % 2 === 0 ? 2.0 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, hcy);
    ctx.lineTo(cx + Math.cos(a) * len, hcy + Math.sin(a) * len);
    ctx.stroke();
  }
  drawDiamondStar(cx, hcy, 12, 12, '#fff9db', '#fde68a');
  // 左右对称几何新月与三联菱形星标装饰
  [-1, 1].forEach((sgn) => {
    const mx = cx + sgn * 96;
    ctx.strokeStyle = 'rgba(232, 196, 104, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx, hcy, 18, 0, Math.PI * 2);
    ctx.stroke();
    drawDiamondStar(mx, hcy, 9, 11, '#fde68a');
    drawDiamondStar(mx + sgn * 32, hcy, 5, 6, '#bae6fd');
    drawDiamondStar(mx - sgn * 32, hcy, 4.5, 5.5, '#bae6fd');
  });

  // 主体宏大深蓝天球星图画幅（y = 148..410）：同心黄道星轨圆环 + 36 度刻度 + 几何星座折线 + 菱形星标
  const mapTop = 146;
  const mapH = 266;
  const chartGrad = ctx.createRadialGradient(cx, mapTop + mapH * 0.5, 18, cx, mapTop + mapH * 0.5, 178);
  chartGrad.addColorStop(0.0, '#1a3c8f');
  chartGrad.addColorStop(0.55, '#12265c');
  chartGrad.addColorStop(1.0, '#0a1433');
  ctx.fillStyle = chartGrad;
  ctx.fillRect(26, mapTop, 332, mapH);
  ctx.strokeStyle = '#e6c36c';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(26, mapTop, 332, mapH);

  const scy = mapTop + mapH * 0.5;
  // 3 层同心天文星轨圆环与黄道斜椭圆
  [112, 82, 48].forEach((rad, ri) => {
    ctx.strokeStyle = ri === 0 ? 'rgba(232, 196, 104, 0.86)' : (ri === 1 ? 'rgba(147, 197, 253, 0.64)' : 'rgba(253, 230, 138, 0.52)');
    ctx.lineWidth = ri === 0 ? 2.0 : 1.4;
    if (ri === 1) ctx.setLineDash([5, 4]);
    else ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx, scy, rad, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // 斜向黄道双椭圆轨
  ctx.save();
  ctx.translate(cx, scy);
  ctx.rotate(-0.34);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.58)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 132, 54, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(0.68);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 126, 46, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 36 道径向星盘刻度齿与 12 宫放射细线
  for (let t = 0; t < 36; t++) {
    const a = (t / 36) * Math.PI * 2;
    const isMaj = t % 3 === 0;
    ctx.strokeStyle = isMaj ? 'rgba(253, 230, 138, 0.72)' : 'rgba(186, 230, 253, 0.34)';
    ctx.lineWidth = isMaj ? 1.5 : 1.0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (isMaj ? 102 : 107), scy + Math.sin(a) * (isMaj ? 102 : 107));
    ctx.lineTo(cx + Math.cos(a) * 112, scy + Math.sin(a) * 112);
    ctx.stroke();
    if (isMaj) {
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.20)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 48, scy + Math.sin(a) * 48);
      ctx.lineTo(cx + Math.cos(a) * 102, scy + Math.sin(a) * 102);
      ctx.stroke();
    }
  }

  // 三组纯粹几何星座连线与菱形星标（零任何文字或横线！）
  const constellations = [
    {
      col: 'rgba(253, 230, 138, 0.85)',
      starCol: '#fef08a',
      pts: [[66, 214], [108, 192], [148, 224], [192, 206], [238, 232], [282, 198], [322, 220]],
    },
    {
      col: 'rgba(125, 211, 252, 0.82)',
      starCol: '#e0f2fe',
      pts: [[84, 344], [134, 316], [192, 336], [250, 310], [302, 346]],
    },
    {
      col: 'rgba(196, 181, 253, 0.75)',
      starCol: '#ede9fe',
      pts: [[148, 224], [164, 278], [192, 279], [222, 278], [238, 232]],
    },
  ];
  for (let ci = 0; ci < constellations.length; ci++) {
    const cs = constellations[ci];
    ctx.strokeStyle = cs.col;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (let pi = 0; pi < cs.pts.length; pi++) {
      const [px, py] = cs.pts[pi];
      if (pi === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    for (let pi = 0; pi < cs.pts.length; pi++) {
      const [px, py] = cs.pts[pi];
      const isKey = pi % 2 === 0;
      drawDiamondStar(px, py, isKey ? 7.5 : 5.2, isKey ? 9.0 : 6.0, cs.starCol, cs.starCol);
    }
  }
  drawDiamondStar(cx, scy, 13, 15, '#fffbeb', '#fde68a');

  // 底部月相星轨罗盘栏（y = 422..484）：五相新月弦月满月几何图标 + 蓝色火漆八芒蜡印（彻底零横线伪文字！）
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(26, 422, 332, 62);
  ctx.strokeStyle = '#c9a653';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(26, 422, 332, 62);

  // 月相弧线连接 5 个纯几何月相圆徽
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(56, 453);
  ctx.lineTo(278, 453);
  ctx.stroke();
  const moonXs = [68, 118, 168, 218, 268];
  moonXs.forEach((mx, mi) => {
    ctx.fillStyle = '#16357a';
    ctx.beginPath();
    ctx.arc(mx, 453, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9b55c';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    if (mi === 2) {
      ctx.beginPath();
      ctx.arc(mx, 453, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (mi === 0 || mi === 4) {
      ctx.beginPath();
      ctx.arc(mx, 453, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16357a';
      ctx.beginPath();
      ctx.arc(mx + (mi === 0 ? 4.5 : -4.5), 453, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(mx, 453, 9, mi === 1 ? Math.PI * 0.5 : -Math.PI * 0.5, mi === 1 ? Math.PI * 1.5 : Math.PI * 0.5);
      ctx.fill();
    }
  });
  // 右下皇家蓝几何八芒火漆章
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.arc(326, 453, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.0;
  ctx.stroke();
  drawDiamondStar(326, 453, 10, 10, '#fef9c3');

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 王都星辰祭夜市广场细致物品景与故事微交互层入口
 */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'star_festival_plaza_props_layer';
  const rng = makeSeededRng(2026125);

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全帧内延迟事件队列（由 update 推进，dispose 清空，零野生 setTimeout）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 worldTex PBR 凹凸与粗糙度贴图（仅引用，严禁放入 tracker.tex；无 document 环境安全兜底）
  const hasDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  function safeTex(fn) {
    if (!hasDom) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const woodBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const woodRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.wood);
  const ironBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const darkPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5));
  const warmPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5));

  const walnutOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3121,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x825739,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.20,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  }));

  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.42,
    metalness: 0.16,
  }));

  const slateEaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x243b68,
    roughness: 0.54,
    metalness: 0.16,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2534,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c36c,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const clearGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    roughness: 0.03,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));

  const rainWetMats = [walnutOakMat, honeyOakMat, slateEaveMat];
  const baseRoughness = [0.72, 0.68, 0.54];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】英雄道具组 A：星辰祭限定皇家丝绒甜点星糖亭（广场中东 x = +11.20, z = -3.55，距右蓝霜树冠 >= 0.69m、距飞舟码头 >= 0.52m！）
   *      方案 B H.createRoyalVelvetPavilion（patisserie / 0x1642a8 / 0xe4c77b）
   *      + 前置枫丹精雕雪瓷蓝金星糖茶席展示柜（H.createTeaServiceSet + 3 只定制 LatheGeometry 晶莹星糖罐）
   * ========================================================================== */
  const medievalStalls = [];
  const boothSignSwingers = [];
  const boothValanceSwingers = [];
  const boothElixirMats = [];

  const candyStallGroup = new THREE.Group();
  candyStallGroup.name = 'star_festival_starcandy_stall';
  candyStallGroup.position.set(11.40, 0, -3.55);
  candyStallGroup.rotation.y = -0.02;
  group.add(candyStallGroup);

  const patisseriePavilion = H.createRoyalVelvetPavilion(tracker, {
    width: 2.20,
    depth: 1.38,
    height: 2.96,
    canopyColor: 0x1642a8,
    trimColor: 0xe4c77b,
    waresType: 'patisserie',
    withLight: false,
  });
  patisseriePavilion.name = 'star_plaza_patisserie_pavilion';
  candyStallGroup.add(patisseriePavilion);
  medievalStalls.push(patisseriePavilion);

  // 前置枫丹雪瓷蓝金星糖茶席展示柜（高 0.84m 人体尺度 + 阶梯雪瓷基座 + 雕花壁柱 + 双皇家蓝鎏金星徽饰板，彻底淘汰死黑木盒！）
  const teaTablePlinth0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.06, 0.58)), porcelainMat);
  teaTablePlinth0.position.set(0, 0.03, 0.84);
  const teaTablePlinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.05, 0.52)), porcelainMat);
  teaTablePlinth1.position.set(0, 0.085, 0.84);
  const teaTableBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.67, 0.46)), walnutOakMat);
  teaTableBody.position.set(0, 0.445, 0.84);
  teaTableBody.castShadow = true;
  teaTableBody.receiveShadow = true;
  const teaTableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.068, 0.56)), porcelainMat);
  teaTableTop.position.set(0, 0.815, 0.84);
  teaTableTop.receiveShadow = true;
  const teaTableRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.06, 0.024, 0.58)), brassMat);
  teaTableRim.position.set(0, 0.778, 0.84);
  const teaTableBaseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.020, 0.54)), brassMat);
  teaTableBaseGold.position.set(0, 0.115, 0.84);
  const teaTableAo = H.createContactShadowDecal(tracker, { width: 2.38, depth: 0.94, opacity: 0.48, y: 0.026, shape: 'rect', color: 0x050914 });
  teaTableAo.position.set(0, 0, 0.84);
  candyStallGroup.add(teaTablePlinth0, teaTablePlinth1, teaTableBody, teaTableTop, teaTableRim, teaTableBaseGold, teaTableAo);
  // 正面雪瓷雕花三壁柱 + 双蓝金八芒星饰板
  [-0.90, 0.0, 0.90].forEach((px) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.67, 0.50)), porcelainMat);
    pil.position.set(px, 0.445, 0.84);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.032, 0.53)), brassMat);
    pCap.position.set(px, 0.76, 0.84);
    candyStallGroup.add(pil, pCap);
  });
  [-0.45, 0.45].forEach((mx) => {
    const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.42, 0.022)), brassMat);
    pGold.position.set(mx, 0.45, 1.076);
    const pBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.34, 0.028)), royalBlueMat);
    pBlue.position.set(mx, 0.45, 1.080);
    const pStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 0)), brassMat);
    pStar.scale.set(1.0, 1.0, 0.34);
    pStar.position.set(mx, 0.45, 1.098);
    candyStallGroup.add(pGold, pBlue, pStar);
  });

  // 兼容动画变量引用（零条纹帘，复用主亭自带六角鎏金马车灯）
  const stallValancePivot = new THREE.Group();
  const miniStallBulbMat = (patisseriePavilion.lanterns && patisseriePavilion.lanterns[0] && patisseriePavilion.lanterns[0].coreMat)
    || tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff7da,
      emissive: new THREE.Color(0xffca62),
      emissiveIntensity: 0.78,
      roughness: 0.18,
    }));

  // 3. 热苹果红茶与三层星辰塔点心架（H.createTeaServiceSet，置星糖茶席左侧 y=0.85 严格接地台面）
  const stallTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.90,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe8c468,
    accentBlue: 0x1658eb,
  });
  stallTeaSet.position.set(-0.46, 0.85, 0.84);
  stallTeaSet.rotation.y = 0.18;
  candyStallGroup.add(stallTeaSet);

  // 4. 3 只定制 LatheGeometry 高光晶莹玻璃星糖罐（冰蓝 / 淡金 / 蔷薇多面体星糖 + 黄铜锁扣与高光玻璃颈环）
  const jarProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.130, 0.03),
    new THREE.Vector2(0.138, 0.16),
    new THREE.Vector2(0.120, 0.23),
    new THREE.Vector2(0.082, 0.265),
    new THREE.Vector2(0.090, 0.295),
    new THREE.Vector2(0.078, 0.308),
  ];
  const jarGlassGeo = tracker.geo(new THREE.LatheGeometry(jarProfile, 22));
  const jarLidProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.096, 0.0),
    new THREE.Vector2(0.094, 0.026),
    new THREE.Vector2(0.044, 0.054),
    new THREE.Vector2(0.024, 0.076),
    new THREE.Vector2(0.002, 0.084),
  ];
  const jarLidGeo = tracker.geo(new THREE.LatheGeometry(jarLidProfile, 18));
  const candyPieceGeo = tracker.geo(new THREE.OctahedronGeometry(0.027, 0));
  const jarHighlightMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));

  const candyJarSpecs = [
    { x: 0.26, z: 0.81, sc: 1.00, col: 0x7dd3fc, em: 0x38bdf8, ribbon: 0x1658eb }, // 冰蓝薄荷星糖
    { x: 0.54, z: 0.88, sc: 0.90, col: 0xfef08a, em: 0xf59e0b, ribbon: 0xe6c36c }, // 淡金蜂蜜星糖
    { x: 0.78, z: 0.79, sc: 0.85, col: 0xf9a8d4, em: 0xf472b6, ribbon: 0x9f1239 }, // 蔷薇莓果星糖
  ];
  const candyGlowMats = [];

  for (let j = 0; j < candyJarSpecs.length; j++) {
    const js = candyJarSpecs[j];
    const jg = new THREE.Group();
    jg.position.set(js.x, 0.85, js.z);
    jg.scale.setScalar(js.sc);

    const coaster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.134, 0.140, 0.014, 18)), brassMat);
    coaster.position.y = 0.007;
    jg.add(coaster);

    const cMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: js.col,
      emissive: new THREE.Color(js.em),
      emissiveIntensity: 0.68,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      flatShading: true,
    }));
    candyGlowMats.push(cMat);

    for (let k = 0; k < 15; k++) {
      const layer = Math.floor(k / 5);
      const a = (k % 5) * (Math.PI * 2 / 5) + layer * 0.7;
      const rad = (k % 5 === 0 && layer > 0) ? 0.015 : (0.042 + (k % 3) * 0.018);
      const piece = new THREE.Mesh(candyPieceGeo, cMat);
      piece.position.set(Math.cos(a) * rad, 0.044 + layer * 0.056 + (k % 2) * 0.014, Math.sin(a) * rad);
      piece.rotation.set(k * 0.6, k * 1.1, k * 0.4);
      piece.scale.set(1.0, 0.82 + (k % 3) * 0.18, 1.0);
      jg.add(piece);
    }

    const jarWall = new THREE.Mesh(jarGlassGeo, clearGlassMat);
    jarWall.position.y = 0.014;
    // 晶莹玻璃竖向高光折射条与底部亮环
    const jarSpecArc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.136, 0.132, 0.16, 10, 1, true, 0.25, 0.35)), jarHighlightMat);
    jarSpecArc.position.y = 0.135;
    const jarLid = new THREE.Mesh(jarLidGeo, brassMat);
    jarLid.position.y = 0.308;
    const claspRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.007, 6, 18)), brassMat);
    claspRing.rotation.x = Math.PI * 0.5;
    claspRing.position.y = 0.302;
    const ribbon = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.088, 0.010, 6, 18)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: js.ribbon, roughness: 0.50 }))
    );
    ribbon.rotation.x = Math.PI * 0.5;
    ribbon.position.y = 0.272;
    jg.add(jarWall, jarSpecArc, jarLid, claspRing, ribbon);

    candyStallGroup.add(jg);
  }

  // 5. 手绘人字黑板菜单立牌已按全局无字无牌规范彻底移除（保留甜点华盖亭、星糖茶席、3 只星糖罐与 [E] 交互）

  /* ==========================================================================
   * 【一B】东西两翼中世纪 B+C 精品店铺升级（彻底消灭全部旧条纹小摊与邻物穿模！）
   *        - 西翼花束摊：方案 C H.createArtisanWagonStall（x = -21.35, z = -5.85，距西蓝霜树/西门坊/西铁拱均 >= 1.1m！）
   *        - 东翼星辉占星亭：方案 B H.createRoyalVelvetPavilion（x = +21.65, z = -5.65，距码头/东铁拱/东樱树均留足净空！）
   * ========================================================================== */
  // 西翼花束车摊（方案 C 旅商双轮原麻木车花摊 + 旁侧鲜花桶点缀，距西蓝霜树与路灯均零穿模）
  const floristBooth = H.createArtisanWagonStall(tracker, {
    width: 2.15,
    depth: 1.32,
    tarpColor: 0xeae0cc,
    accentColor: 0x1b5e43,
    waresType: 'florist',
    withLight: false,
  });
  floristBooth.name = 'star_festival_florist_stall';
  floristBooth.position.set(-21.50, 0, -5.95);
  floristBooth.rotation.y = 0.04;
  group.add(floristBooth);
  medievalStalls.push(floristBooth);

  // 马车左侧净空地面点缀一只落地玫瑰花桶（严密 y=0 接地）
  const sideBucket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 12)), honeyOakMat);
  sideBucket.position.set(-1.42, 0.17, 0.35);
  const sideBucketHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.010, 6, 14)), brassMat);
  sideBucketHoop.rotation.x = Math.PI * 0.5;
  sideBucketHoop.position.set(-1.42, 0.26, 0.35);
  const sideBouquet = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'rose',
    width: 0.44,
    height: 0.42,
    depth: 0.44,
    layers: 5,
    seed: 811,
    swayAmp: 0.04,
    withShadow: false,
  });
  sideBouquet.position.set(-1.42, 0.32, 0.35);
  floristBooth.add(sideBucket, sideBucketHoop, sideBouquet);
  foliageItems.push(sideBouquet);

  // 东翼星辉占星亭（方案 B 深午夜蓝丝绒雪瓷亭，移至 21.75, -5.65 彻底脱离飞舟码头、东铁拱与东樱树！）
  const fortuneBooth = H.createRoyalVelvetPavilion(tracker, {
    width: 2.12,
    depth: 1.36,
    height: 2.94,
    canopyColor: 0x24306e,
    trimColor: 0xe4c77b,
    waresType: 'fortune',
    withLight: false,
  });
  fortuneBooth.name = 'star_festival_apothecary_stall';
  fortuneBooth.position.set(21.75, 0, -5.65);
  fortuneBooth.rotation.y = -0.04;
  group.add(fortuneBooth);
  medievalStalls.push(fortuneBooth);

  /* ==========================================================================
   * 【二】英雄道具组 B：雪瓷雕花许愿灯座与近景升空祈愿浮灯群
   *      - 典雅雪瓷八角阶梯基座许愿石座 @ (-7.05, +3.50)（补齐 4 支鎏金卷草承托臂）
   *      - 精准校准 0.78m 成人书写尺度许愿签木案 @ (-5.65, +3.30)（补齐横撑与黄铜脚套）
   * ========================================================================== */
  const wishPedestalGroup = new THREE.Group();
  wishPedestalGroup.name = 'star_festival_wish_pedestal';
  wishPedestalGroup.position.set(-7.05, 0, 3.50);
  wishPedestalGroup.rotation.y = 0.20;
  group.add(wishPedestalGroup);

  // 1. 端庄雪瓷雕花两阶八角底座 + 柱身石座 + 4 支黄铜卷草托臂（高 0.98m）
  const pedPlinthBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.52, 0.56, 0.08, 8)), porcelainMat);
  pedPlinthBase.position.y = 0.04;
  pedPlinthBase.receiveShadow = true;
  const pedPlinthOct = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.48, 0.12, 8)), porcelainMat);
  pedPlinthOct.position.y = 0.13;
  pedPlinthOct.receiveShadow = true;
  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.14),
    new THREE.Vector2(0.40, 0.14),
    new THREE.Vector2(0.36, 0.22),
    new THREE.Vector2(0.28, 0.30),
    new THREE.Vector2(0.24, 0.64),
    new THREE.Vector2(0.30, 0.78),
    new THREE.Vector2(0.44, 0.88),
    new THREE.Vector2(0.43, 0.97),
    new THREE.Vector2(0.35, 0.99),
    new THREE.Vector2(0.28, 0.94),
    new THREE.Vector2(0.002, 0.93),
  ];
  const pedestalMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedestalProfile, 24)), porcelainMat);
  pedestalMesh.castShadow = true;
  pedestalMesh.receiveShadow = true;

  const pedBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.41, 0.020, 8, 28)), brassMat);
  pedBaseRing.rotation.x = Math.PI * 0.5;
  pedBaseRing.position.y = 0.19;
  const pedWaistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.018, 8, 28)), royalBlueMat);
  pedWaistRing.rotation.x = Math.PI * 0.5;
  pedWaistRing.position.y = 0.56;
  const pedTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.435, 0.018, 8, 28)), brassMat);
  pedTopRing.rotation.x = Math.PI * 0.5;
  pedTopRing.position.y = 0.94;
  // 4 支精致黄铜托臂衔接柱腰与灯盘
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bc = Math.cos(ba), bs = Math.sin(ba);
    const scCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bc * 0.25, 0.60, bs * 0.25),
      new THREE.Vector3(bc * 0.37, 0.72, bs * 0.37),
      new THREE.Vector3(bc * 0.41, 0.88, bs * 0.41),
    ]);
    const scMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scCurve, 10, 0.014, 6, false)), brassMat);
    wishPedestalGroup.add(scMesh);
  }

  const pedGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd166,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pedGlowDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.35, 24)), pedGlowMat);
  pedGlowDisc.rotation.x = -Math.PI * 0.5;
  pedGlowDisc.position.y = 0.955;

  const wishPulseRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const wishPulseRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.40, 0.52, 32)), wishPulseRingMat);
  wishPulseRing.rotation.x = -Math.PI * 0.5;
  wishPulseRing.position.y = 0.99;

  wishPedestalGroup.add(
    pedPlinthBase,
    pedPlinthOct,
    pedestalMesh,
    pedBaseRing,
    pedWaistRing,
    pedTopRing,
    pedGlowDisc,
    wishPulseRing,
    H.createContactShadowDecal(tracker, { width: 1.32, depth: 1.32, opacity: 0.42 })
  );

  // 2. 紧邻石座的真实人体书写尺度 0.78m 许愿签木案（相对 1.65m 希尔维亚精准校准，补齐底部横撑、黄铜脚套与四桌脚接触暗影）
  const slipTableGroup = new THREE.Group();
  slipTableGroup.name = 'star_festival_slip_table';
  slipTableGroup.position.set(-5.65, 0, 3.30);
  slipTableGroup.rotation.y = -0.08;
  group.add(slipTableGroup);

  const slipTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.058, 0.64)), honeyOakMat);
  slipTop.position.y = 0.785;
  slipTop.castShadow = true;
  slipTop.receiveShadow = true;
  const slipApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.00, 0.095, 0.52)), walnutOakMat);
  slipApron.position.y = 0.715;
  const slipRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.018, 0.66)), brassMat);
  slipRim.position.y = 0.758;
  const slipStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.032, 0.040)), walnutOakMat);
  slipStretcher.position.set(0, 0.20, 0);
  [-0.46, 0.46].forEach((sx) => {
    const sSide = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.032, 0.48)), walnutOakMat);
    sSide.position.set(sx, 0.20, 0);
    slipTableGroup.add(sSide);
  });
  [[-0.46, -0.24], [0.46, -0.24], [-0.46, 0.24], [0.46, 0.24]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.024, 0.75, 10)), walnutOakMat);
    leg.position.set(lx, 0.375, lz);
    const sabot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.055, 10)), brassMat);
    sabot.position.set(lx, 0.028, lz);
    // 左下深棕小书桌四腿柔和接触 AO 贴片（抬至 0.027 严高于地面湿层，消除浮脚感）
    const legSh = H.createContactShadowDecal(tracker, { width: 0.42, depth: 0.42, opacity: 0.68, y: 0.027, color: 0x040812 });
    legSh.position.set(lx, 0, lz);
    legSh.renderOrder = 4;
    slipTableGroup.add(leg, sabot, legSh);
  });
  const slipUnderAo = H.createContactShadowDecal(tracker, { width: 1.48, depth: 0.98, opacity: 0.48, y: 0.026, shape: 'rect', color: 0x050914 });
  slipUnderAo.renderOrder = 3;
  slipTableGroup.add(
    slipTop,
    slipApron,
    slipRim,
    slipStretcher,
    slipUnderAo
  );

  // 祈愿名录精装书堆（H.createDetailedBookstack，贴合 0.815m 案面）
  const wishBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.82,
    seed: 29,
    withShadow: true,
  });
  wishBookstack.position.set(-0.18, 0.816, -0.02);
  wishBookstack.rotation.y = 0.12;
  slipTableGroup.add(wishBookstack);

  // 青瓷 LatheGeometry 墨水瓶 + 黄铜羽毛笔
  const inkProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.052, 0.046),
    new THREE.Vector2(0.024, 0.072),
    new THREE.Vector2(0.028, 0.094),
    new THREE.Vector2(0.020, 0.098),
  ];
  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(inkProfile, 14)), royalBlueMat);
  inkBottle.position.set(0.34, 0.814, 0.07);
  const inkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.0045, 6, 14)), brassMat);
  inkCollar.rotation.x = Math.PI * 0.5;
  inkCollar.position.set(0.34, 0.897, 0.07);

  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.34, 0.891, 0.07);
  quillGroup.rotation.set(0.22, 0.35, -0.32);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0065, 0.28, 6)), brassMat);
  quillShaft.position.y = 0.12;
  const quillPlume = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.030, 0.20, 6)), porcelainMat);
  quillPlume.scale.set(0.42, 1.0, 1.35);
  quillPlume.position.y = 0.21;
  quillGroup.add(quillShaft, quillPlume);

  // 案面一叠金边祈愿纸签 + 桌面器物微小柔和接触 AO
  const slipPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.84 }));
  for (let s = 0; s < 3; s++) {
    const slip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.007, 0.075)), slipPaperMat);
    slip.position.set(0.28 + s * 0.016, 0.818 + s * 0.007, -0.15 + s * 0.01);
    slip.rotation.y = 0.12 - s * 0.16;
    slipTableGroup.add(slip);
  }
  const inkAo = H.createContactShadowDecal(tracker, { width: 0.17, depth: 0.17, opacity: 0.36, y: 0.816, color: 0x0b1324 });
  inkAo.position.set(0.34, 0, 0.07);
  const slipStackAo = H.createContactShadowDecal(tracker, { width: 0.25, depth: 0.15, opacity: 0.28, y: 0.816, shape: 'rect', color: 0x0b1324 });
  slipStackAo.position.set(0.295, 0, -0.14);
  slipTableGroup.add(inkBottle, inkCollar, quillGroup, inkAo, slipStackAo);

  // 3. 8 盏近景定制 LatheGeometry 多面星芒纸灯笼（暖琥珀烛芯微光，零 PointLight）
  const starLanternProfile = [
    new THREE.Vector2(0.002, -0.22),
    new THREE.Vector2(0.105, -0.22),
    new THREE.Vector2(0.155, -0.10),
    new THREE.Vector2(0.185, 0.04),
    new THREE.Vector2(0.162, 0.17),
    new THREE.Vector2(0.095, 0.25),
    new THREE.Vector2(0.002, 0.27),
  ];
  const nearLanternGeo = tracker.geo(new THREE.LatheGeometry(starLanternProfile, 8));
  const nearLanternRimGeo = tracker.geo(new THREE.TorusGeometry(0.112, 0.011, 6, 16));
  const nearLanternTopRimGeo = tracker.geo(new THREE.TorusGeometry(0.096, 0.009, 6, 16));
  const nearLanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.44, 5));
  const nearLanternFlameGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  const nearLanternTasselGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.016, 0.18, 6));
  const flameCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));

  const nearLanternSpecs = [
    // index 0：许愿石座专属预热待飞灯（跟随石座移至 (-7.05, 3.50)，互动时优雅跃升！）
    { x: -7.05,  z: 3.50,  yMin: 1.38, yMax: 11.8, isPedestalHero: true,  warm: true,  scale: 1.02, vy: 0.92 },
    // index 1..7：广场四周近中景优雅螺旋缓升回环星芒浮灯群（index 2/3 移至东西清朗高空通道，100% 避让中左/中右双头铁艺路灯灯头与树冠！）
    { x: -10.35, z: -2.45, yMin: 5.8,  yMax: 12.6, isPedestalHero: false, warm: true,  scale: 0.96, vy: 0.44 },
    { x: -13.20, z: -1.60, yMin: 6.0,  yMax: 13.6, isPedestalHero: false, warm: true,  scale: 0.96, vy: 0.39 },
    { x: 12.80,  z: -1.80, yMin: 6.0,  yMax: 13.4, isPedestalHero: false, warm: false, scale: 0.94, vy: 0.42 },
    { x: 8.60,   z: -2.80, yMin: 5.4,  yMax: 12.8, isPedestalHero: false, warm: true,  scale: 0.98, vy: 0.46 },
    { x: -10.40, z: 1.90,  yMin: 2.6,  yMax: 12.2, isPedestalHero: false, warm: true,  scale: 0.90, vy: 0.41 },
    { x: 6.80,   z: 2.10,  yMin: 2.7,  yMax: 12.5, isPedestalHero: false, warm: true,  scale: 0.92, vy: 0.38 },
    { x: 11.20,  z: -5.20, yMin: 3.0,  yMax: 13.6, isPedestalHero: false, warm: false, scale: 1.02, vy: 0.43 },
  ];

  const floatingStarLanterns = [];
  for (let i = 0; i < nearLanternSpecs.length; i++) {
    const ns = nearLanternSpecs[i];
    const lg = new THREE.Group();

    const paperMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: ns.warm ? 0xffe8b0 : 0xe4f5ff,
      emissive: new THREE.Color(ns.warm ? 0xffaa38 : 0x60c8ff),
      emissiveIntensity: 0.78,
      roughness: 0.36,
      transparent: true,
      opacity: 0.86,
    }));
    const shell = new THREE.Mesh(nearLanternGeo, paperMat);
    const botRim = new THREE.Mesh(nearLanternRimGeo, brassMat);
    botRim.rotation.x = Math.PI * 0.5;
    botRim.position.y = -0.21;
    const topRim = new THREE.Mesh(nearLanternTopRimGeo, brassMat);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 0.245;
    const flame = new THREE.Mesh(nearLanternFlameGeo, flameCoreMat);
    flame.position.y = -0.10;
    const tassel = new THREE.Mesh(nearLanternTasselGeo, brassMat);
    tassel.position.y = -0.32;

    lg.add(shell, botRim, topRim, flame, tassel);
    // 4 条精致黄铜外棱筋
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(nearLanternRibGeo, brassMat);
      rib.position.set(Math.cos(a) * 0.145, 0.02, Math.sin(a) * 0.145);
      lg.add(rib);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: ns.warm ? 0xffc052 : 0x7dd3fc,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.65, 1.65, 1);
    lg.add(halo);

    lg.scale.setScalar(ns.scale);
    group.add(lg);

    floatingStarLanterns.push({
      grp: lg,
      paperMat,
      haloMat,
      halo,
      flame,
      baseX: ns.x,
      baseZ: ns.z,
      yMin: ns.yMin,
      yMax: ns.yMax,
      y: ns.isPedestalHero ? ns.yMin : (ns.yMin + (i / nearLanternSpecs.length) * (ns.yMax - ns.yMin)),
      vy: ns.vy,
      scale: ns.scale,
      phase: i * 1.43 + 0.5,
      spiralR: ns.isPedestalHero ? 0.34 : (0.38 + (i % 3) * 0.16),
      isPedestalHero: ns.isPedestalHero,
      heroFlying: false,
      heroAge: 0,
    });
  }

  /* ==========================================================================
   * 【三】英雄道具组 C：星辰祭星穹画廊架（x = -9.35, z = -2.35，高 2.52m 严避左红枫树冠）
   *      + 4 盏车床雕花路灯（全部移出拱柱与花箱旁，加装雪瓷香槟金八角灯座）
   *      + 3 座阶梯基座雪瓷星花槽 + 2 座枫丹铁艺胡桃木长椅 + 地面星彩落瓣与金纸屑
   * ========================================================================== */
  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'star_festival_starry_gallery';
  galleryGroup.position.set(-9.35, 0, -2.35);
  galleryGroup.rotation.y = 0.04;
  group.add(galleryGroup);

  galleryGroup.add(H.createContactShadowDecal(tracker, { width: 2.42, depth: 1.18, opacity: 0.45, shape: 'rect' }));

  // 左右雕花橡木立柱 + 两阶雪瓷柱础 + 锻铁斜撑托架
  [-0.96, 0.96].forEach((px) => {
    const plinth0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.10, 0.34)), porcelainMat);
    plinth0.position.set(px, 0.05, 0);
    const plinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.14, 0.26)), porcelainMat);
    plinth1.position.set(px, 0.17, 0);
    const baseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.026, 0.28)), brassMat);
    baseGold.position.set(px, 0.245, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.98, 0.12)), walnutOakMat);
    post.position.set(px, 1.24, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.045, 0.18)), brassMat);
    collar.position.set(px, 2.16, 0);
    // 顶部锻铁弧形斜撑角托
    const braceDir = px < 0 ? 1 : -1;
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px + braceDir * 0.05, 1.88, 0),
      new THREE.Vector3(px + braceDir * 0.14, 2.02, 0),
      new THREE.Vector3(px + braceDir * 0.28, 2.08, 0),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 8, 0.015, 6, false)), forgedIronMat);
    galleryGroup.add(plinth0, plinth1, baseGold, post, collar, brace);
  });

  // 展板背墙与防雨双坡青灰小檐（总高 2.52m 严密低于左红枫 2.77m 枝冠下沿！）
  const galBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 1.24, 0.085)), walnutOakMat);
  galBack.position.set(0, 1.38, 0);
  galBack.castShadow = true;
  const galLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.075, 0.20)), honeyOakMat);
  galLedge.position.set(0, 0.72, 0.04);
  const galBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.095, 0.22)), walnutOakMat);
  galBeam.position.set(0, 2.08, 0);

  const eaveFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.072, 0.50)), slateEaveMat);
  eaveFront.position.set(0, 2.28, 0.17);
  eaveFront.rotation.x = 0.44;
  const eaveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.072, 0.46)), slateEaveMat);
  eaveBack.position.set(0, 2.28, -0.15);
  eaveBack.rotation.x = -0.44;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.062, 0.082)), brassMat);
  eaveRidge.position.set(0, 2.41, 0.01);
  const ridgeStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), brassMat);
  ridgeStar.position.set(0, 2.53, 0.01);
  galleryGroup.add(galBack, galLedge, galBeam, eaveFront, eaveBack, eaveRidge, ridgeStar);

  // 左侧主画框：H.createOrnateFramePainting(subject: 'starry', withPointLight: false)
  const starryPainting = H.createOrnateFramePainting(tracker, {
    width: 1.06,
    height: 0.88,
    frameWidth: 0.085,
    subject: 'starry',
    seed: 9,
    frameColor: 0xe2bc62,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  starryPainting.position.set(-0.34, 1.38, 0.055);
  galleryGroup.add(starryPainting);

  // 右侧展区：纯几何天文星座星图（同心星轨圆环 + 星座连线 + 菱形星标，零横线伪文字！）
  const starChartTex = createFestivalStarChartTex(THREE, tracker);
  const starChartFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.90, 0.04)), brassMat);
  starChartFrame.position.set(0.55, 1.38, 0.06);
  const starChartMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: starChartTex,
    emissiveMap: starChartTex,
    emissive: new THREE.Color(0xffe6b8),
    emissiveIntensity: 0.22,
    roughness: 0.64,
    metalness: 0.04,
  }));
  const starChartPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.62, 0.84)), starChartMat);
  starChartPlane.position.set(0.55, 1.38, 0.083);
  galleryGroup.add(starChartFrame, starChartPlane);

  // 黄铜画廊顶灯罩（兼顾左侧星夜图与右侧铭牌的柔和暖光洗墙效果，灯条 <= 0.85 防过曝）
  const galLampHoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3c4, emissive: new THREE.Color(0xffc966), emissiveIntensity: 0.82, roughness: 0.25,
  }));
  [-0.34, 0.55].forEach((gx) => {
    const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 6)), brassMat);
    neck.rotation.x = Math.PI * 0.42;
    neck.position.set(gx, 1.90, 0.14);
    const hood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.36, 10)), brassMat);
    hood.rotation.z = Math.PI * 0.5;
    hood.position.set(gx, 1.88, 0.24);
    const strip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.32, 0.035)), galLampHoodMat);
    strip.rotation.x = Math.PI * 0.5;
    strip.position.set(gx, 1.845, 0.24);
    const wash = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffd98e,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    wash.position.set(gx, 1.50, 0.16);
    wash.scale.set(0.95, 0.82, 1);
    galleryGroup.add(neck, hood, strip, wash);
  });

  // 画廊底前阶梯式雪瓷大理石雕花槽（阶梯底脚 + 皇家蓝金镶板 + 鎏金星徽圆花 + 雕花压顶 + 整洁星花坛）
  const galPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.08, 0.44)), porcelainMat);
  galPlinth.position.set(0, 0.04, 0.26);
  const galPlanter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.36)), porcelainMat);
  galPlanter.position.set(0, 0.20, 0.26);
  const galPlanterInlayGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.16, 0.02)), brassMat);
  galPlanterInlayGold.position.set(0, 0.20, 0.442);
  const galPlanterInlayBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.12, 0.026)), royalBlueMat);
  galPlanterInlayBlue.position.set(0, 0.20, 0.445);
  const galPlanterRosette = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), brassMat);
  galPlanterRosette.scale.set(1.0, 1.0, 0.35);
  galPlanterRosette.position.set(0, 0.20, 0.462);
  const galPlanterCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.06, 0.44)), porcelainMat);
  galPlanterCoping.position.set(0, 0.34, 0.26);
  const galPlanterTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.40, 0.025, 0.40)), brassMat);
  galPlanterTrim.position.set(0, 0.305, 0.26);
  const galSoil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.24, 0.036, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4e3727, roughness: 0.92 }))
  );
  galSoil.position.set(0, 0.362, 0.26);
  const galFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.22,
    height: 0.42,
    depth: 0.30,
    layers: 6,
    seed: 63,
    swayAmp: 0.036,
    withShadow: false,
  });
  galFlowers.position.set(0, 0.34, 0.26);
  galleryGroup.add(galPlinth, galPlanter, galPlanterInlayGold, galPlanterInlayBlue, galPlanterRosette, galPlanterCoping, galPlanterTrim, galSoil, galFlowers);
  foliageItems.push(galFlowers);

  // 4 盏车床雕花节庆路灯（candy 移至 +9.35, -2.45 避让右侧新白桦；gallery 微移至 -7.85, -2.05 与左红枫留足安全净空；加配通透暖琥珀金 #FFD078 体积光锥与地面暖光池）
  const carvedLanternSpecs = [
    { x: 9.35,  z: -2.45, style: 'standing', height: 3.00, ry: 0.0, color: 0xffd078, tag: 'candy' },
    { x: -7.85, z: -2.05, style: 'standing', height: 2.70, ry: 0.0, color: 0xffd078, tag: 'gallery' },
    { x: -9.50, z: 3.00,  style: 'standing', height: 3.12, ry: 0.0, color: 0xffd078, tag: 'wish' },
    { x: 13.30, z: 3.00,  style: 'standing', height: 3.15, ry: 0.0, color: 0xffd078, tag: 'east' },
  ];
  const carvedPlinth0Geo = tracker.geo(new THREE.CylinderGeometry(0.26, 0.30, 0.12, 8));
  const carvedPlinth1Geo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 0.13, 8));
  const carvedPlinthGoldGeo = tracker.geo(new THREE.TorusGeometry(0.23, 0.015, 6, 16));

  function createCarvedLampConeMat(colHex) {
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        uColor: { value: new THREE.Color(colHex) },
        uOpacity: { value: 0.18 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          if (uOpacity <= 0.002) discard;
          float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
          float edgeSoft = pow(smoothstep(0.08, 0.90, ndv), 1.55);
          float topFade = smoothstep(1.0, 0.80, vUv.y);
          float botFade = smoothstep(0.0, 0.36, vUv.y);
          float vGrad = mix(0.42, 1.18, pow(vUv.y, 0.72));
          float alpha = edgeSoft * topFade * botFade * vGrad * uOpacity;
          if (alpha < 0.002) discard;
          vec3 amberBot = uColor * vec3(1.26, 0.88, 0.16);
          vec3 goldTop  = uColor * vec3(1.50, 1.10, 0.26);
          vec3 col = mix(amberBot, goldTop, pow(vUv.y, 0.85));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
  }

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.75, 28));
  poolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < carvedLanternSpecs.length; i++) {
    const spec = carvedLanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: spec.color,
      ironColor: 0x1b2332,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 1.0,
    });
    // 八角雪瓷基石 + 香槟金束圈
    const cp0 = new THREE.Mesh(carvedPlinth0Geo, porcelainMat);
    cp0.position.y = 0.06;
    const cp1 = new THREE.Mesh(carvedPlinth1Geo, porcelainMat);
    cp1.position.y = 0.18;
    const cpGold = new THREE.Mesh(carvedPlinthGoldGeo, brassMat);
    cpGold.rotation.x = Math.PI * 0.5;
    cpGold.position.y = 0.255;
    post.add(cp0, cp1, cpGold);

    // 压制灯芯 toneMapped 与灯笼玻璃自发光（<= 0.72，远低于 0.95 上限）及光晕（<= 0.28），确保灯骨网格清晰不烧白
    const glassMats = [];
    const haloSprites = [];
    post.traverse((node) => {
      if (node && node.isSprite && node.material && node.material.blending === THREE.AdditiveBlending) {
        node.scale.multiplyScalar(0.50);
        node.material.opacity = Math.min(0.28, node.material.opacity * 0.44);
        haloSprites.push(node);
      } else if (node && node.isMesh && node.material) {
        if (node.material.isMeshBasicMaterial && node.material.toneMapped === false) {
          node.material.toneMapped = true;
          if (node.material.color) node.material.color.multiplyScalar(0.76);
        }
        if (typeof node.material.emissiveIntensity === 'number' && node.material.emissiveIntensity > 0.4) {
          node.material.emissiveIntensity = Math.min(0.72, node.material.emissiveIntensity * 0.44);
          if (!glassMats.includes(node.material)) glassMats.push(node.material);
        }
      }
    });
    post.name = `carved_lantern_post_${spec.tag}`;
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 通透柔和暖金体积光锥（opacity 0.12–0.16）
    const coneH = Math.max(1.8, spec.height - 0.15);
    const coneMat = createCarvedLampConeMat(spec.color);
    const coneMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 1.32, coneH, 20, 1, true)), coneMat);
    coneMesh.position.set(spec.x, coneH * 0.5 + 0.04, spec.z);
    coneMesh.renderOrder = 4;
    group.add(coneMesh);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc65c,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.56 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.56 : 0;
    pool.position.set(spec.x + ox, 0.025, spec.z + oz);
    pool.renderOrder = 3;
    group.add(pool);

    carvedLanterns.push({ post, poolMat, coneMat, glassMats, haloSprites, phase: i * 1.52, tag: spec.tag });
  }

  // 3 座阶梯底座精雕 LatheGeometry 雪瓷星花钵（升级为多片层叠独立弧面叶片灌木 + 纤细花枝与五瓣星花，彻底告别发泡球状圆盆灌木！）
  const urnProfile = [
    new THREE.Vector2(0.002, 0.14),
    new THREE.Vector2(0.18, 0.14),
    new THREE.Vector2(0.15, 0.21),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.22, 0.50),
    new THREE.Vector2(0.26, 0.59),
    new THREE.Vector2(0.22, 0.60),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 20));
  const urnPlinth0Geo = tracker.geo(new THREE.BoxGeometry(0.48, 0.08, 0.48));
  const urnPlinth1Geo = tracker.geo(new THREE.BoxGeometry(0.40, 0.06, 0.40));
  const urnBandGeo = tracker.geo(new THREE.TorusGeometry(0.236, 0.013, 6, 20));
  const urnSoilGeo = tracker.geo(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
  urnSoilGeo.scale(1.0, 0.28, 1.0);
  const urnSoilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.94, metalness: 0.02 }));
  const urnStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3a4a34, roughness: 0.86, metalness: 0.02 }));

  // 定制单枚带中脉折痕与自然垂弧的披针/卵形阔叶几何体（多片层叠呈现细腻植物叶簇层次，绝非球团！）
  function buildSculptedLeafBladeGeo() {
    const geo = new THREE.PlaneGeometry(0.11, 0.22, 2, 4);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i); // -0.055 .. +0.055
      const vy = pos.getY(i); // -0.11 .. +0.11
      const t = (vy + 0.11) / 0.22; // 0(base) .. 1(tip)
      // 优雅叶形轮廓：基部窄、中腹宽、叶尖尖锐
      const widthEnv = Math.sin(Math.pow(t, 0.82) * Math.PI);
      const sx = vx * (0.18 + 1.05 * widthEnv);
      // 中心叶脉 V 字微折 + 沿叶长自然外翻垂弧
      const vCrease = Math.abs(vx) * 0.26;
      const archZ = -t * t * 0.058 + vCrease;
      pos.setXYZ(i, sx, t * 0.22, archZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const urnLeafBladeGeo = buildSculptedLeafBladeGeo();
  const urnLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const urnPetalGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.048, 5));
  urnPetalGeo.rotateX(Math.PI * 0.44);
  const urnStamenGeo = tracker.geo(new THREE.SphereGeometry(0.011, 6, 6));
  const urnStamenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef08a, emissive: new THREE.Color(0xe6b84c), emissiveIntensity: 0.42, roughness: 0.42,
  }));
  const urnBlossomFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcf4ff, emissive: new THREE.Color(0x5ab8f2), emissiveIntensity: 0.22, roughness: 0.44, side: THREE.DoubleSide,
  }));
  const urnBlossomWisteriaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d8ff, emissive: new THREE.Color(0x9b7bf0), emissiveIntensity: 0.22, roughness: 0.44, side: THREE.DoubleSide,
  }));
  const urnStemGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.009, 0.24, 5));

  function buildPorcelainStarUrn(x, z, style, seed, idx) {
    const ug = new THREE.Group();
    ug.name = `porcelain_urn_${idx}`;
    ug.position.set(x, 0, z);
    const p0 = new THREE.Mesh(urnPlinth0Geo, porcelainMat);
    p0.position.y = 0.04;
    const p1 = new THREE.Mesh(urnPlinth1Geo, porcelainMat);
    p1.position.y = 0.11;
    const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.018, 0.42)), brassMat);
    pGold.position.y = 0.145;
    const urn = new THREE.Mesh(urnGeo, porcelainMat);
    urn.castShadow = true;
    const band = new THREE.Mesh(urnBandGeo, royalBlueMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.39;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.012, 6, 20)), brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.585;
    const soilMound = new THREE.Mesh(urnSoilGeo, urnSoilMat);
    soilMound.position.y = 0.55;

    // 多片层叠独立弧面叶片灌木（4 层错落叶片 + 纤细灌木枝 + 7 朵五瓣小星花，零球团发泡感）
    const shrubPivot = new THREE.Group();
    shrubPivot.position.y = 0.56;
    const uRng = makeSeededRng(seed * 919 + idx * 37);

    // 7 支放射状木质细枝
    for (let st = 0; st < 7; st++) {
      const sa = (st / 7) * Math.PI * 2 + uRng() * 0.4;
      const stem = new THREE.Mesh(urnStemGeo, urnStemMat);
      const tilt = 0.28 + (st % 3) * 0.18;
      stem.position.set(Math.cos(sa) * 0.07, 0.11, Math.sin(sa) * 0.07);
      stem.rotation.set(Math.sin(sa) * tilt, sa, -Math.cos(sa) * tilt);
      shrubPivot.add(stem);
    }

    // 62 片独立弧面层叠阔叶（底环外展深翠叶 + 中环饱满碧绿叶 + 上环舒展嫩青叶 + 顶冠挺立新芽）
    const leafCount = 62;
    const leafInst = new THREE.InstancedMesh(urnLeafBladeGeo, urnLeafMat, leafCount);
    const lDum = new THREE.Object3D();
    const lCol = new THREE.Color();
    const tierPalettes = [
      [0x1d4d3a, 0x245943, 0x1b4534], // 底层深影翠绿
      [0x2b6b4d, 0x357a57, 0x2f7051], // 中层饱满常青绿
      [0x488f68, 0x5ca67c, 0x4e9670], // 上层柔和鼠尾草青绿
      [0x73ba92, 0x8ad0a8, 0x6ab28a], // 顶芽淡青冰绿
    ];
    for (let li = 0; li < leafCount; li++) {
      const tier = li < 18 ? 0 : (li < 38 ? 1 : (li < 54 ? 2 : 3));
      const inTierIdx = tier === 0 ? li : (tier === 1 ? li - 18 : (tier === 2 ? li - 38 : li - 54));
      const tierCap = tier === 0 ? 18 : (tier === 1 ? 20 : (tier === 2 ? 16 : 8));
      const yaw = (inTierIdx / tierCap) * Math.PI * 2 + tier * 0.62 + (uRng() - 0.5) * 0.34;
      const rad = tier === 0 ? (0.14 + uRng() * 0.09)
        : tier === 1 ? (0.10 + uRng() * 0.09)
          : tier === 2 ? (0.06 + uRng() * 0.07)
            : (0.015 + uRng() * 0.045);
      const ly = tier === 0 ? (0.02 + uRng() * 0.05)
        : tier === 1 ? (0.09 + uRng() * 0.08)
          : tier === 2 ? (0.18 + uRng() * 0.09)
            : (0.27 + uRng() * 0.07);
      const pitchOut = tier === 0 ? (1.05 + uRng() * 0.32)
        : tier === 1 ? (0.72 + uRng() * 0.28)
          : tier === 2 ? (0.44 + uRng() * 0.25)
            : (0.18 + uRng() * 0.22);
      const sc = (tier === 0 ? 1.18 : tier === 1 ? 1.06 : tier === 2 ? 0.90 : 0.72) * (0.86 + uRng() * 0.28);

      lDum.position.set(Math.cos(yaw) * rad, ly, Math.sin(yaw) * rad);
      lDum.rotation.set(0, -yaw + Math.PI * 0.5, 0);
      lDum.rotateX(pitchOut);
      lDum.rotateZ((uRng() - 0.5) * 0.32);
      lDum.scale.set(sc * (0.88 + uRng() * 0.26), sc, sc);
      lDum.updateMatrix();
      leafInst.setMatrixAt(li, lDum.matrix);

      const pal = tierPalettes[tier];
      lCol.setHex(pal[Math.floor(uRng() * pal.length)]);
      leafInst.setColorAt(li, lCol);
    }
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    shrubPivot.add(leafInst);

    // 8 朵纤巧五瓣小星花点缀在层叠叶隙间
    const flMat = style === 'wisteria' ? urnBlossomWisteriaMat : urnBlossomFrostMat;
    for (let fl = 0; fl < 8; fl++) {
      const fa = (fl / 8) * Math.PI * 2 + uRng() * 0.45;
      const fr = fl < 2 ? (0.04 + uRng() * 0.05) : (0.12 + uRng() * 0.11);
      const fy = fl < 2 ? (0.37 + uRng() * 0.06) : (0.21 + uRng() * 0.14);
      const fg = new THREE.Group();
      fg.position.set(Math.cos(fa) * fr, fy, Math.sin(fa) * fr);
      fg.rotation.set((uRng() - 0.5) * 0.55, fa, (uRng() - 0.5) * 0.55);
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(urnPetalGeo, flMat);
        pet.position.set(Math.cos(pa) * 0.022, 0.008, Math.sin(pa) * 0.022);
        pet.rotation.y = -pa;
        fg.add(pet);
      }
      const stam = new THREE.Mesh(urnStamenGeo, urnStamenMat);
      stam.position.y = 0.014;
      fg.add(stam);
      shrubPivot.add(fg);
    }

    const swayPhase = seed * 0.19 + idx * 1.1;
    const urnShrubAnim = {
      update(elapsed, env) {
        const w = env && typeof env.windStrength === 'number' ? env.windStrength : 0.30;
        const amp = 0.022 + w * 0.042;
        shrubPivot.rotation.z = Math.sin(elapsed * (1.7 + w * 1.5) + swayPhase) * amp;
        shrubPivot.rotation.x = Math.cos(elapsed * 1.3 + swayPhase) * amp * 0.55;
      },
    };
    ug.add(
      p0, p1, pGold,
      urn,
      band,
      rim,
      soilMound,
      shrubPivot,
      H.createContactShadowDecal(tracker, { width: 0.78, depth: 0.78, opacity: 0.46, y: 0.026 })
    );
    foliageItems.push(urnShrubAnim);
    return ug;
  }

  group.add(buildPorcelainStarUrn(6.65, 3.60, 'frostBloom', 701, 0));
  group.add(buildPorcelainStarUrn(-8.40, 3.60, 'wisteria', 709, 1));
  group.add(buildPorcelainStarUrn(8.15, 3.60, 'frostBloom', 719, 2));

  // 2 座枫丹锻铁胡桃木精雕休憩长椅（座高 0.45m 精准校准 1.65m 主角尺度，对称置于广场南缘净空位，距护栏/路灯/花箱均 >= 0.55m！）
  function buildFontaineBench(x, z, ry, name) {
    const bg = new THREE.Group();
    bg.name = name;
    bg.position.set(x, 0, z);
    bg.rotation.y = ry;

    // 两侧锻铁 S 形涡卷铸铁腿架与扶手
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0.22),
      new THREE.Vector3(0, 0.26, 0.24),
      new THREE.Vector3(0, 0.44, 0.20),
      new THREE.Vector3(0, 0.44, -0.20),
      new THREE.Vector3(0, 0.24, -0.23),
      new THREE.Vector3(0, 0.02, -0.22),
    ]);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.44, 0.21),
      new THREE.Vector3(0, 0.62, 0.23),
      new THREE.Vector3(0, 0.64, -0.14),
      new THREE.Vector3(0, 0.84, -0.25),
    ]);
    const legGeo = tracker.geo(new THREE.TubeGeometry(legCurve, 18, 0.022, 6, false));
    const armGeo = tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.018, 6, false));
    const scrollRingGeo = tracker.geo(new THREE.TorusGeometry(0.085, 0.012, 6, 14));
    [-0.68, 0.68].forEach((sx) => {
      const fLeg = new THREE.Mesh(legGeo, forgedIronMat);
      fLeg.position.x = sx;
      const fArm = new THREE.Mesh(armGeo, forgedIronMat);
      fArm.position.x = sx;
      const fScroll = new THREE.Mesh(scrollRingGeo, brassMat);
      fScroll.rotation.y = Math.PI * 0.5;
      fScroll.position.set(sx, 0.53, 0.02);
      const footF = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 0.04, 8)), brassMat);
      footF.position.set(sx, 0.02, 0.22);
      const footB = footF.clone();
      footB.position.set(sx, 0.02, -0.22);
      bg.add(fLeg, fArm, fScroll, footF, footB);
    });
    // 胡桃木座板（4 条格栅）与微倾靠背板（3 条格栅）+ 中央鎏金八芒星徽
    for (let s = 0; s < 4; s++) {
      const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.032, 0.095)), honeyOakMat);
      slat.position.set(0, 0.45, -0.16 + s * 0.11);
      slat.castShadow = true;
      slat.receiveShadow = true;
      bg.add(slat);
    }
    for (let b = 0; b < 3; b++) {
      const bSlat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.085, 0.028)), walnutOakMat);
      bSlat.position.set(0, 0.58 + b * 0.115, -0.205 - b * 0.024);
      bSlat.rotation.x = -0.18;
      bSlat.castShadow = true;
      bg.add(bSlat);
    }
    const backCrest = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.012, 6, 16)), brassMat);
    backCrest.position.set(0, 0.70, -0.225);
    const backStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), brassMat);
    backStar.scale.set(1.0, 1.0, 0.34);
    backStar.position.set(0, 0.70, -0.225);
    bg.add(
      backCrest, backStar,
      H.createContactShadowDecal(tracker, { width: 1.72, depth: 0.74, opacity: 0.40, shape: 'rect' })
    );
    return bg;
  }
  group.add(buildFontaineBench(-14.75, 3.25, Math.PI, 'plaza_bench_west'));
  group.add(buildFontaineBench(15.30, 3.25, Math.PI, 'plaza_bench_east'));

  // 广场外侧通衢五裂红橙金枫叶散落与鹅卵石边（与 leafType:'maple' 生态一致，严格清空中央十二星座大理石星盘！）
  const scatterSpecs = [
    { x: 11.40, z: -2.25, opts: { type: 'leaves',  count: 24, width: 2.6, depth: 1.3, scale: 0.92, seed: 201 } },
    { x: -6.30, z: 2.50,  opts: { type: 'leaves',  count: 20, radius: 1.55, scale: 0.88, seed: 202 } },
    { x: -9.35, z: -1.65, opts: { type: 'leaves',  count: 20, width: 2.5, depth: 1.2, scale: 0.88, seed: 203 } },
    { x: -12.6, z: -2.76, opts: { type: 'pebbles', count: 22, width: 12.0, depth: 0.44, scale: 0.76, color: 0x738299, seed: 301 } },
    { x: 13.0,  z: -2.76, opts: { type: 'pebbles', count: 22, width: 11.4, depth: 0.44, scale: 0.76, color: 0x738299, seed: 302 } },
    { x: -12.4, z: 3.05,  opts: { type: 'pebbles', count: 22, width: 11.8, depth: 0.40, scale: 0.74, color: 0x6c7c94, seed: 303 } },
    { x: 13.2,  z: 3.05,  opts: { type: 'pebbles', count: 22, width: 11.6, depth: 0.40, scale: 0.74, color: 0x6c7c94, seed: 304 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // 广场外侧通衢细碎节庆金纸屑与星屑（严格避开中央星盘半径 6.0m，保证皇家蓝大理石星盘洁净璀璨）
  const confettiCount = 80;
  const confettiGeo = tracker.geo(new THREE.PlaneGeometry(0.088, 0.088));
  confettiGeo.rotateX(-Math.PI * 0.5);
  const confettiMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x554422),
    emissiveIntensity: 0.32,
    roughness: 0.28,
    metalness: 0.72,
    side: THREE.DoubleSide,
  }));
  const confettiInst = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const confettiColors = [0xfde047, 0xf5d07a, 0x7dd3fc, 0xbae6fd, 0xf9a8d4, 0xfff8dc];
  for (let i = 0; i < confettiCount; i++) {
    let cx = i % 2 === 0 ? (-18.5 + rng() * 12.2) : (6.8 + rng() * 11.8);
    let cz = -2.2 + rng() * 4.8;
    if (Math.hypot(cx - 0.4, cz + 1.6) < 6.0) {
      cx = cx < 0.4 ? -6.4 - rng() * 5.0 : 7.0 + rng() * 5.0;
    }
    const sc = 0.65 + rng() * 0.80;
    tmpDummy.position.set(cx, 0.023 + (i % 3) * 0.001, cz);
    tmpDummy.rotation.set(0, rng() * Math.PI * 2, 0);
    tmpDummy.scale.set(sc, 1, sc * (0.7 + rng() * 0.6));
    tmpDummy.updateMatrix();
    confettiInst.setMatrixAt(i, tmpDummy.matrix);
    tmpCol.setHex(confettiColors[i % confettiColors.length]);
    confettiInst.setColorAt(i, tmpCol);
  }
  confettiInst.instanceMatrix.needsUpdate = true;
  if (confettiInst.instanceColor) confettiInst.instanceColor.needsUpdate = true;
  group.add(confettiInst);

  /* ==========================================================================
   * 【四】R8 新增 3 处梦幻克制西幻轻小说口吻 [E] 微交互
   *      严格避开 star_festival_plaza.js 既有 5 交互 / 4 出口 / 2 NPC（全部 >= 2.43m）
   *      1. star_plaza_wish_pedestal   @ (-2.25, +1.48) r=1.65
   *      2. star_plaza_starcandy_stall @ (+5.35, -1.35) r=1.65
   *      3. star_plaza_starry_gallery  @ (-6.60, -0.95) r=1.65
   * ========================================================================== */
  const fxState = {
    wishPulseTimer: 0,
    wishPulseTotal: 5.5,
    wishDialogIdx: 0,

    candyBurstTimer: 0,
    candyBurstTotal: 4.4,
    candyDialogIdx: 0,

    galleryBurstTimer: 0,
    galleryBurstTotal: 4.0,
    galleryDialogIdx: 0,
  };

  const wishPedestalLines = [
    '你在金边许愿签上写下很短的一行字：「今年冬天，大家都要好好吃晚饭。」暖灯刚离手便被夜风轻轻托高，很快融进广场上空那片微晃的灯海。',
    '雪瓷石座边缘沾着一层细微的夜露。望见星灯晃晃悠悠擦过日晷喷泉的水雾，忽然觉得能在阿斯拉念书之余慢吞吞逛一回夜市，其实很划算。',
    '放灯时听见东边飞舟高台传来一声闷响，艾诺大概又在和学长争论出力刻度了。你顺手多画了一颗小冰晶在灯纸角落——就当祝那艘船今晚安分点吧。',
    '羽毛笔尖还留着一点青蓝墨香。星灯越升越远，映在湿润的广场石板上像落了半条星河；等明天写信回维斯特利亚，把今晚的烟花也一并夹进信封里好了。',
  ];

  const starCandyLines = [
    '玻璃罐里盛满多面体的冰蓝薄荷星糖，对着花灯看几乎是半透明的。咬开一颗，清凉的薄荷味混着一点点苹果甜香，正适合在热闹的夜风里醒醒神。',
    '三层点心架最顶上的肉桂苹果派还带着微温。摊主见你多看了两眼，笑眯眯地递来一只印着八芒星的小纸袋——正好装两份，一袋给贝阿特丽丝，一袋给爱丽丝。',
    '端起刚沏好的热苹果红茶轻抿一口，暖意顺着指尖散开。比起公爵府里讲究礼数与坐姿的茶会，靠在星灯摊前捧着热茶看行人走过，反倒更让人松快。',
    '手写黑板最底下添了一行小字：「星糖罐盖请轻合，以免夜露受潮」。你挑了两颗淡金与蔷薇色的装进袖袋，待会儿走去东边看飞舟时正好可以解馋。',
  ];

  const starryGalleryLines = [
    '鎏金画框里画着大圣堂顶着星环的夜色，颜料在黄铜顶灯下泛出温和的光泽。比起白日里威严的石塔，还是挂满星灯与蓝金长旗的今夜更柔和些。',
    '铭牌上记着星辰祭的旧俗：百年前王都遇过一场罕见的早霜，城民点起暖纸灯替晚归的旅人引路，后来便演成了每年深秋的放灯夜。',
    '告示板右下角斜贴着一张阿斯拉魔导工坊的手写便笺：「东台飞舟系留试航，请勿反复推拉出力杆」。底下另有一行小字怨念极深：「去年碰歪的灯柱还没修完」。',
    '画廊前的雪瓷花槽里开了几簇冰蓝星花，花瓣上凝着细碎水珠。夜风卷起几片落瓣擦过石板，远处隐约传来大圣堂整点前的钟声余韵。',
  ];

  function addPropInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    mk.group.position.set(x, 0, z);
    let ringMat = mk?.ring?.material || null;
    let gemMesh = mk?.gem || null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (!gemMesh && ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          gemMesh = ch;
        } else if (!ringMat && ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMat = ch.material;
        }
      }
      mk.group.visible = false;
    }
    if (gemMesh) gemMesh.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x, z, ringMat, gemMesh, outerR: 3.8, innerR: 1.8 });
  }
  addPropInteractMarker(-6.30, 2.25, 0xfbbf24);
  addPropInteractMarker(11.40, -2.00, 0x7dd3fc);
  addPropInteractMarker(-9.35, -1.25, 0xe5c16b);

  const interactables = [
    {
      id: 'star_plaza_wish_pedestal',
      label: '在雪瓷许愿灯座放飞一盏星芒浮灯',
      prompt: '按 [E] 执笔落签 · 放飞雪瓷灯座的祈愿星灯',
      x: -6.30,
      z: 2.25,
      radius: 1.85,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.wishPulseTimer = fxState.wishPulseTotal;
        // 触发石座专属星灯跃升放飞
        const heroLantern = floatingStarLanterns[0];
        if (heroLantern) {
          heroLantern.heroFlying = true;
          heroLantern.heroAge = 0;
          heroLantern.y = heroLantern.yMin;
        }
        if (typeof playSfx === 'function') {
          playSfx('fire');
          scheduleEvent(0.24, () => playSfx('chime'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfbbf24, intensity: 5.4, x: -7.05, y: 2.2, z: 3.50 });
        }
        const msg = wishPedestalLines[fxState.wishDialogIdx % wishPedestalLines.length];
        fxState.wishDialogIdx++;
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'star_plaza_starcandy_stall',
      label: '驻足品尝冰蓝薄荷星糖与热苹果红茶',
      prompt: '按 [E] 挑几颗冰蓝薄荷星糖 · 啜一口热苹果红茶',
      x: 11.40,
      z: -2.00,
      radius: 1.80,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.candyBurstTimer = fxState.candyBurstTotal;
        if (typeof playSfx === 'function') {
          playSfx('chime');
          scheduleEvent(0.22, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: 11.40, y: 1.8, z: -3.30 });
        }
        const msg = starCandyLines[fxState.candyDialogIdx % starCandyLines.length];
        fxState.candyDialogIdx++;
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'star_plaza_starry_gallery',
      label: '端详星夜画架与星辰祭百年铭牌',
      prompt: '按 [E] 细看星夜油画展架与星辰祭节庆铭牌',
      x: -9.35,
      z: -1.25,
      radius: 1.70,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.galleryBurstTimer = fxState.galleryBurstTotal;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.25, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xe5c16b, intensity: 4.0, x: -9.35, y: 2.1, z: -2.35 });
        }
        const msg = starryGalleryLines[fxState.galleryDialogIdx % starryGalleryLines.length];
        fxState.galleryDialogIdx++;
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【五】逐帧动态更新 update(dt, elapsed, env) 与完整释放 dispose()（严格零 GC）
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.62 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength ?? 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const festGlow = 0.44 + dusk * 0.56 + night * 0.94;
    const hasPlayer = Number.isFinite(safeEnv.playerX) && Number.isFinite(safeEnv.playerZ);
    const playerX = hasPlayer ? safeEnv.playerX : 0;
    const playerZ = hasPlayer ? safeEnv.playerZ : 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 3 处交互动效包络衰减（光环严格 <= 0.55）
    let wishBoost = 0;
    if (fxState.wishPulseTimer > 0) {
      fxState.wishPulseTimer = Math.max(0, fxState.wishPulseTimer - safeDt);
      const prog = 1 - fxState.wishPulseTimer / fxState.wishPulseTotal;
      wishBoost = Math.sin(prog * Math.PI);
      // 许愿座脉冲光环扩散
      const ringProg = Math.min(1, prog * 2.4);
      const ringScale = 0.8 + ringProg * 3.2;
      wishPulseRing.scale.set(ringScale, ringScale, 1);
      wishPulseRingMat.opacity = ringProg < 1 ? Math.min(0.55, Math.sin(ringProg * Math.PI) * 0.52) : 0;
    } else {
      wishPulseRingMat.opacity = 0;
    }

    let candyBoost = 0;
    if (fxState.candyBurstTimer > 0) {
      fxState.candyBurstTimer = Math.max(0, fxState.candyBurstTimer - safeDt);
      candyBoost = Math.sin((1 - fxState.candyBurstTimer / fxState.candyBurstTotal) * Math.PI);
    }

    let galleryBoost = 0;
    if (fxState.galleryBurstTimer > 0) {
      fxState.galleryBurstTimer = Math.max(0, fxState.galleryBurstTimer - safeDt);
      galleryBoost = Math.sin((1 - fxState.galleryBurstTimer / fxState.galleryBurstTotal) * Math.PI);
    }

    // 3. 雨天露天木面与青灰檐面湿度反光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.44, rain);
    }

    // 4. 英雄道具组 A：星糖罐星辉脉动 + 热苹果红茶白气 + 摊篷波浪帘 + 暖星灯（严格压制防过曝）
    const candyEmissive = Math.min(1.10, 0.42 + festGlow * 0.28 + candyBoost * 0.35);
    for (let i = 0; i < candyGlowMats.length; i++) {
      candyGlowMats[i].emissiveIntensity = candyEmissive * (0.90 + 0.10 * Math.sin(elapsed * 3.4 + i * 1.9));
    }
    miniStallBulbMat.emissiveIntensity = Math.min(0.85, 0.48 + festGlow * 0.18 + candyBoost * 0.14 + Math.sin(elapsed * 4.2) * 0.04);
    stallValancePivot.rotation.x = Math.sin(elapsed * (2.1 + wind * 2.6) + 0.7) * (0.04 + wind * 0.085);
    for (let i = 0; i < boothValanceSwingers.length; i++) {
      const bv = boothValanceSwingers[i];
      bv.pivot.rotation.x = Math.sin(elapsed * (2.0 + wind * 2.5) + bv.phase) * (0.036 + wind * 0.075);
    }
    for (let i = 0; i < boothSignSwingers.length; i++) {
      const bs = boothSignSwingers[i];
      bs.pivot.rotation.x = Math.sin(elapsed * (1.45 + wind * 1.55) + bs.phase) * (0.016 + wind * 0.038);
      if (bs.mat) {
        bs.mat.emissiveIntensity = Math.min(0.18, 0.08 + festGlow * 0.05);
      }
    }
    for (let i = 0; i < boothElixirMats.length; i++) {
      boothElixirMats[i].emissiveIntensity = Math.min(0.95, (0.42 + festGlow * 0.28) * (0.88 + 0.12 * Math.sin(elapsed * 3.1 + i * 1.3)));
    }

    steamClock += safeDt * (1.0 + candyBoost * 1.15);
    stallTeaSet.update(steamClock);
    for (let i = 0; i < medievalStalls.length; i++) {
      if (typeof medievalStalls[i]?.update === 'function') {
        medievalStalls[i].update(elapsed, safeEnv);
      }
    }

    // 5. 英雄道具组 B：雪瓷许愿灯座光碟 + 祈愿名录 + 8 盏近景多面星芒纸灯笼（灯纸 <= 0.85，光晕 <= 0.55）
    pedGlowMat.opacity = Math.min(0.55, (0.22 + festGlow * 0.14 + wishBoost * 0.18) * (0.90 + 0.10 * Math.sin(elapsed * 3.2)));
    wishBookstack.update(elapsed);

    const lanternSpeedMul = 1.0 + wishBoost * 2.15;
    for (let i = 0; i < floatingStarLanterns.length; i++) {
      const fl = floatingStarLanterns[i];
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.6 + fl.phase);

      if (fl.isPedestalHero) {
        if (fl.heroFlying) {
          fl.heroAge += safeDt;
          fl.y += fl.vy * 1.65 * safeDt;
          const totalDist = fl.yMax - fl.yMin;
          const frac = (fl.y - fl.yMin) / totalDist;
          if (frac >= 1.0) {
            fl.heroFlying = false;
            fl.y = fl.yMin;
            fl.heroAge = 0;
          }
          const fade = frac > 0.78 ? Math.max(0, (1.0 - frac) / 0.22) : 1.0;
          fl.grp.position.set(
            fl.baseX + Math.sin(fl.heroAge * 1.45 + fl.phase) * fl.spiralR + (wind - 0.2) * fl.heroAge * 0.28,
            fl.y,
            fl.baseZ - fl.heroAge * 0.32 + Math.cos(fl.heroAge * 1.2 + fl.phase) * 0.18
          );
          fl.grp.rotation.y = fl.heroAge * 0.75;
          fl.grp.rotation.z = Math.sin(fl.heroAge * 2.2) * (0.08 + wind * 0.06);
          fl.paperMat.opacity = 0.94 * fade;
          fl.paperMat.emissiveIntensity = Math.min(0.85, (0.50 + festGlow * 0.18 + wishBoost * 0.16) * breath);
          fl.haloMat.opacity = Math.min(0.55, (0.32 + wishBoost * 0.18) * fade * breath);
        } else {
          // 平时在雪瓷石座正上方轻颤预热待放
          fl.grp.position.set(fl.baseX, fl.yMin + Math.sin(elapsed * 2.2) * 0.065, fl.baseZ);
          fl.grp.rotation.y = elapsed * 0.48;
          fl.grp.rotation.z = Math.sin(elapsed * 1.6) * 0.035;
          fl.paperMat.opacity = 0.95;
          fl.paperMat.emissiveIntensity = Math.min(0.85, (0.48 + festGlow * 0.18) * breath);
          fl.haloMat.opacity = Math.min(0.55, (0.28 + festGlow * 0.14) * breath);
        }
      } else {
        fl.y += fl.vy * lanternSpeedMul * safeDt;
        if (fl.y > fl.yMax) fl.y = fl.yMin;
        const frac = (fl.y - fl.yMin) / (fl.yMax - fl.yMin);
        const envFade = Math.min(1, frac / 0.12) * Math.min(1, (1.0 - frac) / 0.18);
        const swayX = Math.sin(elapsed * 0.82 + fl.phase) * fl.spiralR + (wind - 0.22) * frac * 1.45;
        const swayZ = Math.cos(elapsed * 0.68 + fl.phase) * (fl.spiralR * 0.45);
        fl.grp.position.set(fl.baseX + swayX, fl.y, fl.baseZ + swayZ);
        fl.grp.rotation.y = elapsed * (0.36 + wishBoost * 0.55) + fl.phase;
        fl.grp.rotation.z = Math.sin(elapsed * 1.5 + fl.phase) * (0.055 + wind * 0.06);
        fl.paperMat.opacity = 0.92 * envFade;
        fl.paperMat.emissiveIntensity = Math.min(0.85, (0.46 + festGlow * 0.18 + wishBoost * 0.16) * breath);
        fl.haloMat.opacity = Math.min(0.55, (0.26 + festGlow * 0.14 + wishBoost * 0.14) * envFade * breath);
      }

      const hSc = (1.52 + wishBoost * 0.42) * (0.94 + 0.08 * breath);
      fl.halo.scale.set(hSc, hSc, 1);
      fl.flame.scale.setScalar(0.92 + 0.16 * Math.sin(elapsed * 9.5 + fl.phase));
    }

    // 6. 英雄道具组 C：星夜画廊顶灯条 + 4 盏车床雕花路灯烛火呼吸与地面反光池（严格压制玻璃 <= 0.85、光晕 <= 0.50）
    starryPainting.update(elapsed, safeEnv);
    if (starryPainting.lampMat) {
      starryPainting.lampMat.emissiveIntensity = Math.min(0.85, starryPainting.lampMat.emissiveIntensity * 0.44 + galleryBoost * 0.25);
    }

    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'candy'
        ? candyBoost
        : cl.tag === 'gallery'
          ? galleryBoost
          : cl.tag === 'wish'
            ? wishBoost
            : 0;
      cl.post.setForcedOn(tagBoost > 0.10);
      cl.post.update(elapsed, safeEnv);
      if (cl.glassMats) {
        for (let m = 0; m < cl.glassMats.length; m++) {
          cl.glassMats[m].emissiveIntensity = Math.min(0.72, cl.glassMats[m].emissiveIntensity * 0.44);
        }
      }
      if (cl.haloSprites) {
        for (let s = 0; s < cl.haloSprites.length; s++) {
          cl.haloSprites[s].material.opacity = Math.min(0.28, cl.haloSprites[s].material.opacity * 0.44);
        }
      }

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.5 + cl.phase);
      if (cl.coneMat) {
        const fog = safeEnv.fogDensity || 0;
        const nightPresence = Math.min(1, dusk * 0.65 + night);
        const coneOp = THREE.MathUtils.clamp(
          (0.035 + nightPresence * 0.145 + rain * 0.030 + fog * 0.022 + tagBoost * 0.030) * breath,
          0.025,
          0.225
        );
        cl.coneMat.uniforms.uOpacity.value = coneOp;
      }
      cl.poolMat.opacity = Math.min(
        0.44,
        (0.14 + festGlow * 0.18 + rain * 0.09 + tagBoost * 0.12) * breath
      );
    }

    // 7. 雪瓷星花槽与广场地面微散落随微风轻颤（复用预分配 flutterEnv，彻底零 GC）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const useFlutter = wishBoost > 0.05 || candyBoost > 0.05 || galleryBoost > 0.05;
    if (useFlutter) {
      flutterEnv.windStrength = Math.max(wind, 0.58);
    }
    const scEnv = useFlutter ? flutterEnv : safeEnv;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, scEnv);
    }

    // 8. 3 处地面微交互星符脉冲（玩家近距渐显，远离自动隐匿，零闲置悬浮菱晶）
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      let prox = 0;
      if (hasPlayer) {
        const dist = Math.hypot(playerX - entry.x, playerZ - entry.z);
        const t = THREE.MathUtils.clamp((entry.outerR - dist) / (entry.outerR - entry.innerR), 0, 1);
        prox = t * t * (3 - 2 * t);
      }
      if (prox <= 0.005) {
        if (entry.mk && entry.mk.group) entry.mk.group.visible = false;
      } else {
        if (entry.mk && entry.mk.group) entry.mk.group.visible = true;
        entry.mk.update(elapsed);
        if (entry.gemMesh) entry.gemMesh.visible = false;
        if (entry.ringMat && entry.ringMat.uniforms && entry.ringMat.uniforms.uOpacity) {
          entry.ringMat.uniforms.uOpacity.value *= prox;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    floatingStarLanterns.length = 0;
    candyGlowMats.length = 0;
    boothSignSwingers.length = 0;
    boothValanceSwingers.length = 0;
    boothElixirMats.length = 0;
    for (let i = 0; i < medievalStalls.length; i++) {
      if (typeof medievalStalls[i]?.dispose === 'function') medievalStalls[i].dispose();
    }
    medievalStalls.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
