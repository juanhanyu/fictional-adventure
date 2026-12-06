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

/** 《星辰祭限定甜点菜单》手绘粉笔黑板立牌 CanvasTexture */
function createStarDessertMenuTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, '#18243d');
  bg.addColorStop(1, '#10182b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 384);

  // 香槟金与冰蓝双线外框
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, 232, 360);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(21, 21, 214, 342);

  // 顶部粉笔八芒小星与星糖罐简笔
  const drawMiniStar = (cx, cy, r, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.36;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawMiniStar(128, 56, 16, '#fde68a');
  drawMiniStar(84, 62, 7, '#7dd3fc');
  drawMiniStar(172, 62, 7, '#f9a8d4');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 23px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('星辰祭限定甜点', 128, 102);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('— STARLIGHT SWEETS & TEA —', 128, 128);

  ctx.strokeStyle = 'rgba(232, 196, 104, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(36, 148);
  ctx.lineTo(220, 148);
  ctx.stroke();

  const items = [
    ['冰蓝薄荷星糖', '4 铜币'],
    ['热苹果红茶', '3 铜币'],
    ['星辰三层塔', '8 铜币'],
    ['肉桂糖渍派', '5 铜币'],
  ];
  ctx.font = '17px "Microsoft YaHei", "PingFang SC", serif';
  for (let i = 0; i < items.length; i++) {
    const y = 180 + i * 36;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText(items[i][0], 34, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(items[i][1], 222, y);
  }

  ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
  ctx.beginPath();
  ctx.moveTo(36, 318);
  ctx.lineTo(220, 318);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('※ 附赠星纸袋 · 趁热饮用更佳', 128, 344);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 《王都星辰祭节庆铭牌与烟花时程》高精画廊右侧铭牌 CanvasTexture */
function createFestivalPlaqueTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 淡金羊皮纸暖底
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f8f2e4');
  bg.addColorStop(1, '#e8dcc4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 皇家深蓝纹章抬头
  const hdr = ctx.createLinearGradient(0, 0, 384, 152);
  hdr.addColorStop(0, '#0f1f4d');
  hdr.addColorStop(0.5, '#1658eb');
  hdr.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = hdr;
  ctx.fillRect(14, 14, 356, 144);

  ctx.strokeStyle = '#e6c36c';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 340, 128);

  // 王都星辰祭八芒星徽
  const cx = 192;
  const cy = 74;
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 38 : 22;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef9c3';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('王都 · 星辰祭百年记事', 192, 132);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 21px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('今夜仪程与夜市指南', 192, 192);

  ctx.strokeStyle = 'rgba(22, 88, 235, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 212);
  ctx.lineTo(338, 212);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = '15.5px "Microsoft YaHei", "PingFang SC", serif';
  const lines = [
    '• 戌时初刻：广场百灯同明，祈愿座开放领灯',
    '• 戌时三刻：魔导日晷星盘校时，水池星辉共鸣',
    '• 亥时正点：大圣堂钟鸣，王都礼花齐放夜空',
    '• 东台展演：圣阿斯拉魔导飞舟系留试航展示',
  ];
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 36, 244 + i * 31);
  }

  // 右下角斜贴一张圣阿斯拉魔导工坊手写小便笺（原著飞舟桥段彩蛋）
  ctx.save();
  ctx.translate(206, 412);
  ctx.rotate(-0.055);
  ctx.fillStyle = '#fffdf8';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 7;
  ctx.fillRect(-138, -54, 276, 108);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#c9b796';
  ctx.lineWidth = 2;
  ctx.strokeRect(-138, -54, 276, 108);

  // 蓝色蜡印钉
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.arc(0, -42, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 16px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('工坊临时布告（请勿靠近系缆）', -118, -16);
  ctx.fillStyle = '#475569';
  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('东台飞舟魔核已限流，请勿反复推杆。', -118, 12);
  ctx.fillStyle = '#9f1239';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('—— 附注：去年碰歪的灯柱还没修完', -118, 34);
  ctx.restore();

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
   * 【一】英雄道具组 A：星辰祭限定甜点星糖摊（广场中东偏北 x = +5.65, z = -2.55）
   *      蓝白金条纹布艺低矮摊篷 + H.createTeaServiceSet + 3 只定制 LatheGeometry
   *      晶莹玻璃星糖罐（冰蓝/淡金/蔷薇多面体星糖）+ 手绘《星辰祭限定甜点菜单》立牌
   * ========================================================================== */
  const candyStallGroup = new THREE.Group();
  candyStallGroup.name = 'star_festival_starcandy_stall';
  candyStallGroup.position.set(6.35, 0, -2.65);
  candyStallGroup.rotation.y = -0.14;
  group.add(candyStallGroup);

  // 整座甜点摊贴地接触阴影
  candyStallGroup.add(H.createContactShadowDecal(tracker, { width: 2.68, depth: 1.50, opacity: 0.44, shape: 'rect' }));

  // 1. 精雕胡桃木嵌板甜点柜台（框架竖梃 + 皇家蓝金星纹线脚凹板 + 四角黄铜星钉 + 阶梯底座）
  const counterPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.09, 1.00)), walnutOakMat);
  counterPlinth.position.set(0, 0.045, 0);
  const counterBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.74, 0.92)), walnutOakMat);
  counterBase.position.set(0, 0.45, 0);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;

  // 正面三连雕花木框 + 皇家蓝星金线脚凹饰板
  const panelFrameMat = honeyOakMat;
  [-0.98, -0.34, 0.34, 0.98].forEach((sx) => {
    const stile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.66, 0.06)), panelFrameMat);
    stile.position.set(sx, 0.45, 0.465);
    candyStallGroup.add(stile);
  });
  [0.14, 0.75].forEach((ry) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.075, 0.06)), panelFrameMat);
    rail.position.set(0, ry, 0.465);
    candyStallGroup.add(rail);
  });
  [-0.66, 0.0, 0.66].forEach((px) => {
    const gBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.50, 0.028)), brassMat);
    gBorder.position.set(px, 0.45, 0.468);
    const bInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.44, 0.036)), royalBlueMat);
    bInset.position.set(px, 0.45, 0.472);
    const starStud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), brassMat);
    starStud.scale.set(1.0, 1.0, 0.35);
    starStud.position.set(px, 0.45, 0.495);
    candyStallGroup.add(gBorder, bInset, starStud);
  });
  // 侧面木框与蓝金嵌板
  [-1, 1].forEach((side) => {
    const sGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.025, 0.48, 0.66)), brassMat);
    sGold.position.set(side * 1.065, 0.45, 0);
    const sBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.42, 0.60)), royalBlueMat);
    sBlue.position.set(side * 1.068, 0.45, 0);
    candyStallGroup.add(sGold, sBlue);
  });

  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.28, 0.08, 1.08)), honeyOakMat);
  counterTop.position.set(0, 0.85, 0.02);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;

  const counterRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.30, 0.028, 1.10)), brassMat);
  counterRim.position.set(0, 0.812, 0.02);
  candyStallGroup.add(counterPlinth, counterBase, counterTop, counterRim);

  // 2. 四根纤细锻铁雕花立柱 + 厚实木檐桁 + 蓝白金条纹布艺斜坡棚顶 + 立体波浪厚布帘（总高 2.12m）
  const stallPoles = [
    [-1.02, -0.42, 2.08],
    [1.02, -0.42, 2.08],
    [-1.02, 0.42, 1.86],
    [1.02, 0.42, 1.86],
  ];
  for (let i = 0; i < stallPoles.length; i++) {
    const [px, pz, topY] = stallPoles[i];
    const h = topY - 0.85;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, h, 8)), forgedIronMat);
    pole.position.set(px, 0.85 + h * 0.5, pz);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.009, 6, 12)), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(px, topY - 0.04, pz);
    candyStallGroup.add(pole, collar);
  }

  const starCanopyTex = createStarCanopyTex(THREE, tracker);
  const starCanopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: starCanopyTex,
    color: 0xffffff,
    roughness: 0.64,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const canopyRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.40, 0.055, 1.28)), starCanopyMat);
  canopyRoof.position.set(0, 2.00, 0.02);
  canopyRoof.rotation.x = 0.24;
  canopyRoof.castShadow = true;
  const canopyGoldBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.042, 0.05)), brassMat);
  canopyGoldBar.position.set(0, 1.84, 0.60);
  candyStallGroup.add(canopyRoof, canopyGoldBar);

  // 立体厚实 9 瓣波浪扇贝檐帘（ExtrudeGeometry 带倒角厚度 + 鎏金镶边，彻底告别单薄纸片！）
  const stallValancePivot = new THREE.Group();
  stallValancePivot.position.set(0, 1.83, 0.59);
  const scallopShape = new THREE.Shape();
  const valW = 2.40;
  const scallops = 9;
  const scW = valW / scallops;
  scallopShape.moveTo(-valW * 0.5, 0);
  scallopShape.lineTo(valW * 0.5, 0);
  scallopShape.lineTo(valW * 0.5, -0.15);
  for (let s = scallops - 1; s >= 0; s--) {
    const xR = -valW * 0.5 + (s + 1) * scW;
    const xL = -valW * 0.5 + s * scW;
    const xM = (xL + xR) * 0.5;
    scallopShape.quadraticCurveTo(xM, -0.29, xL, -0.15);
  }
  scallopShape.closePath();
  const scallopGeo = tracker.geo(new THREE.ExtrudeGeometry(scallopShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  // 归一化 UV 使蓝白星纹贴图精确覆盖波浪帘
  const sPos = scallopGeo.attributes.position;
  const sUv = scallopGeo.attributes.uv;
  for (let i = 0; i < sPos.count; i++) {
    sUv.setXY(i, (sPos.getX(i) + valW * 0.5) / valW, 1.0 + sPos.getY(i) / 0.30);
  }
  sUv.needsUpdate = true;
  const stallValance = new THREE.Mesh(scallopGeo, starCanopyMat);
  stallValance.position.z = -0.018;
  stallValancePivot.add(stallValance);
  // 扇贝底缘点缀鎏金小穗珠
  const tasselBeadGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));
  for (let s = 0; s < scallops; s++) {
    const bx = -valW * 0.5 + (s + 0.5) * scW;
    const bead = new THREE.Mesh(tasselBeadGeo, brassMat);
    bead.position.set(bx, -0.23, 0.005);
    stallValancePivot.add(bead);
  }
  candyStallGroup.add(stallValancePivot);

  // 摊篷前角垂挂两枚精致小暖星灯（纯自发光，零 PointLight）
  const miniStallBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7da,
    emissive: new THREE.Color(0xffca62),
    emissiveIntensity: 1.35,
    roughness: 0.18,
  }));
  const miniBulbGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.005, -0.09),
    new THREE.Vector2(0.068, -0.02),
    new THREE.Vector2(0.062, 0.05),
    new THREE.Vector2(0.025, 0.09),
  ], 10));
  [-0.96, 0.96].forEach((bx) => {
    const wire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 5)), brassMat);
    wire.position.set(bx, 1.72, 0.52);
    const bulb = new THREE.Mesh(miniBulbGeo, miniStallBulbMat);
    bulb.position.set(bx, 1.56, 0.52);
    candyStallGroup.add(wire, bulb);
  });

  // 2b. 锻铁黄铜悬吊烘焙招牌架（sign_bakery，1.6:1 精准比例，emissiveIntensity <= 0.18 零过曝）
  const boothSignSwingers = [];
  const boothValanceSwingers = [];
  const boothElixirMats = [];
  function buildStallOverheadSignGantry(parentGroup, {
    textureKey,
    name,
    width = 1.18,
    height = 0.78,
    pillarX = 1.02,
    pillarZ = 0.42,
    pillarBaseY = 1.86,
    crossbarY = 3.16,
    phase = 0,
  }) {
    if (typeof H.createHeraldicPlaqueMesh !== 'function') return null;
    const gantry = new THREE.Group();
    gantry.name = name;
    const postH = crossbarY - pillarBaseY;
    [-pillarX, pillarX].forEach((gx) => {
      const extPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, postH, 8)), forgedIronMat);
      extPost.position.set(gx, pillarBaseY + postH * 0.5, pillarZ);
      const cap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), brassMat);
      cap.position.set(gx, crossbarY + 0.06, pillarZ);
      gantry.add(extPost, cap);
    });
    const crossbar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, pillarX * 2 + 0.22, 10)), forgedIronMat);
    crossbar.rotation.z = Math.PI * 0.5;
    crossbar.position.set(0, crossbarY, pillarZ);
    const scrollL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.012, 6, 12, Math.PI)), brassMat);
    scrollL.position.set(-pillarX * 0.74, crossbarY, pillarZ);
    const scrollR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.012, 6, 12, Math.PI)), brassMat);
    scrollR.position.set(pillarX * 0.74, crossbarY, pillarZ);
    gantry.add(crossbar, scrollL, scrollR);

    const signPivot = new THREE.Group();
    signPivot.position.set(0, crossbarY - 0.02, pillarZ);
    const chainOff = width * 0.36;
    [-chainOff, chainOff].forEach((cx) => {
      const ch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6)), forgedIronMat);
      ch.position.set(cx, -0.08, 0);
      const rg = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.007, 6, 10)), brassMat);
      rg.position.set(cx, -0.16, 0);
      signPivot.add(ch, rg);
    });

    const plaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey,
      width,
      height,
      depth: 0.055,
      frameStyle: 'iron',
      mounting: 'wall',
      labelPlate: false,
    });
    const plaqueCenterY = -(0.16 + height * 0.5);
    plaque.position.set(0, plaqueCenterY, 0);
    const brassBacking = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, height + 0.04, 0.02)), brassMat);
    brassBacking.position.set(0, plaqueCenterY, -0.022);
    signPivot.add(brassBacking, plaque);

    const pMat = plaque?.plateMesh?.material || null;
    if (pMat) {
      if (pMat.color) pMat.color.setHex(0xf4f5f8);
      pMat.roughness = 0.54;
      pMat.metalness = 0.08;
      const artTex = plaque.artTex || pMat.map || null;
      if (artTex) {
        pMat.emissiveMap = artTex;
        pMat.emissive = new THREE.Color(0xffe5b8);
        pMat.emissiveIntensity = 0.13;
      }
    }
    gantry.add(signPivot);
    parentGroup.add(gantry);
    boothSignSwingers.push({ pivot: signPivot, mat: pMat, phase });
    return gantry;
  }

  buildStallOverheadSignGantry(candyStallGroup, {
    textureKey: 'sign_bakery',
    name: 'star_plaza_sign_bakery',
    width: 1.18,
    height: 0.78,
    pillarX: 1.02,
    pillarZ: 0.42,
    pillarBaseY: 1.86,
    crossbarY: 3.16,
    phase: 0.8,
  });

  // 3. 热苹果红茶与三层星辰塔点心架（H.createTeaServiceSet，置台面左侧）
  const stallTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.94,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe8c468,
    accentBlue: 0x1658eb,
  });
  stallTeaSet.position.set(-0.48, 0.89, 0.04);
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
    { x: 0.32, z: -0.06, sc: 1.06, col: 0x7dd3fc, em: 0x38bdf8, ribbon: 0x1658eb }, // 冰蓝薄荷星糖
    { x: 0.62, z: 0.08,  sc: 0.94, col: 0xfef08a, em: 0xf59e0b, ribbon: 0xe6c36c }, // 淡金蜂蜜星糖
    { x: 0.88, z: -0.10, sc: 0.88, col: 0xf9a8d4, em: 0xf472b6, ribbon: 0x9f1239 }, // 蔷薇莓果星糖
  ];
  const candyGlowMats = [];

  for (let j = 0; j < candyJarSpecs.length; j++) {
    const js = candyJarSpecs[j];
    const jg = new THREE.Group();
    jg.position.set(js.x, 0.89, js.z);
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

  // 5. 手绘《星辰祭限定甜点菜单》人字黑板立牌（摊前右侧，与摊位协调同步微移）
  const menuBoardGroup = new THREE.Group();
  menuBoardGroup.position.set(7.70, 0, -1.92);
  menuBoardGroup.rotation.y = -0.36;
  const menuTex = createStarDessertMenuTex(THREE, tracker);
  const menuFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: menuTex,
    emissiveMap: menuTex,
    emissive: new THREE.Color(0xfff5db),
    emissiveIntensity: 0.32,
    roughness: 0.58,
    metalness: 0.05,
  }));

  const frontLeaf = new THREE.Group();
  frontLeaf.position.set(0, 0.88, 0);
  frontLeaf.rotation.x = -0.20;
  const fBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.84, 0.042)), walnutOakMat);
  fBox.position.y = -0.32;
  fBox.castShadow = true;
  const fPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.50, 0.74)), menuFaceMat);
  fPlane.position.set(0, -0.32, 0.023);
  [-0.25, 0.25].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.94, 0.04)), walnutOakMat);
    leg.position.set(lx, -0.45, 0);
    frontLeaf.add(leg);
  });
  frontLeaf.add(fBox, fPlane);

  const backLeaf = new THREE.Group();
  backLeaf.position.set(0, 0.88, 0);
  backLeaf.rotation.x = 0.22;
  [-0.25, 0.25].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.94, 0.04)), walnutOakMat);
    leg.position.set(lx, -0.45, 0);
    backLeaf.add(leg);
  });
  const backBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.036, 0.03)), walnutOakMat);
  backBrace.position.set(0, -0.58, 0);
  backLeaf.add(backBrace);

  menuBoardGroup.add(
    frontLeaf,
    backLeaf,
    H.createContactShadowDecal(tracker, { width: 0.78, depth: 0.70, opacity: 0.40, shape: 'rect' })
  );
  group.add(menuBoardGroup);

  /* ==========================================================================
   * 【一B】东西两翼绝不重样节庆花艺摊（sign_florist）与星露魔药摊（sign_apothecary）
   *        各具独立条纹摊篷色彩 + 专属陈列货品 + 锻铁黄铜顶吊 GPT 招牌（emissive <= 0.18，零 PointLight）
   * ========================================================================== */
  function createStripedAwningTex(colA, colB, goldHex) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    const stripes = 8;
    const sw = 512 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colA : colB;
      ctx.fillRect(i * sw, 0, sw + 1, 256);
      ctx.fillStyle = goldHex;
      ctx.fillRect(i * sw, 0, 3, 256);
    }
    ctx.fillStyle = goldHex;
    ctx.fillRect(0, 224, 512, 10);
    ctx.fillRect(0, 240, 512, 6);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function buildWingFestivalBooth({
    name,
    x,
    z,
    ry,
    awningColA,
    awningColB,
    insetColor,
    bulbColor,
    signKey,
    signName,
    phase,
  }) {
    const booth = new THREE.Group();
    booth.name = name;
    booth.position.set(x, 0, z);
    booth.rotation.y = ry;
    group.add(booth);

    booth.add(H.createContactShadowDecal(tracker, { width: 2.38, depth: 1.38, opacity: 0.42, shape: 'rect' }));

    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.08, 0.94)), walnutOakMat);
    basePlinth.position.y = 0.04;
    const baseBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.74, 0.86)), walnutOakMat);
    baseBody.position.y = 0.45;
    baseBody.castShadow = true;
    baseBody.receiveShadow = true;
    const insetMat = tracker.mat(new THREE.MeshStandardMaterial({ color: insetColor, roughness: 0.56, metalness: 0.12 }));
    [-0.56, 0.56].forEach((ix) => {
      const fGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.48, 0.028)), brassMat);
      fGold.position.set(ix, 0.45, 0.436);
      const fPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.40, 0.034)), insetMat);
      fPanel.position.set(ix, 0.45, 0.440);
      booth.add(fGold, fPanel);
    });
    const topDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.10, 0.075, 1.00)), honeyOakMat);
    topDeck.position.set(0, 0.85, 0.02);
    topDeck.castShadow = true;
    topDeck.receiveShadow = true;
    const topRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.026, 1.02)), brassMat);
    topRim.position.set(0, 0.812, 0.02);
    booth.add(basePlinth, baseBody, topDeck, topRim);

    const poles = [
      [-0.94, -0.38, 2.06],
      [0.94, -0.38, 2.06],
      [-0.94, 0.38, 1.86],
      [0.94, 0.38, 1.86],
    ];
    for (let i = 0; i < poles.length; i++) {
      const [px, pz, topY] = poles[i];
      const ph = topY - 0.85;
      const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, ph, 8)), forgedIronMat);
      pole.position.set(px, 0.85 + ph * 0.5, pz);
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 10)), brassMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(px, topY - 0.04, pz);
      booth.add(pole, ring);
    }

    const awnTex = createStripedAwningTex(awningColA, awningColB, '#e6be63');
    const awnMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: awnTex,
      color: 0xffffff,
      roughness: 0.66,
      metalness: 0.05,
      side: THREE.DoubleSide,
    }));
    const roof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.055, 1.22)), awnMat);
    roof.position.set(0, 1.98, 0.02);
    roof.rotation.x = 0.24;
    roof.castShadow = true;
    const roofBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.04, 0.048)), brassMat);
    roofBar.position.set(0, 1.84, 0.56);
    booth.add(roof, roofBar);

    const valPivot = new THREE.Group();
    valPivot.position.set(0, 1.83, 0.56);
    const valPlane = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.20, 0.026)), awnMat);
    valPlane.position.y = -0.10;
    valPivot.add(valPlane);
    booth.add(valPivot);
    boothValanceSwingers.push({ pivot: valPivot, phase });

    const bBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: new THREE.Color(bulbColor),
      emissiveIntensity: 1.25,
      roughness: 0.20,
    }));
    [-0.86, 0.86].forEach((bx) => {
      const w = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 5)), brassMat);
      w.position.set(bx, 1.72, 0.48);
      const b = new THREE.Mesh(miniBulbGeo, bBulbMat);
      b.position.set(bx, 1.56, 0.48);
      booth.add(w, b);
    });

    buildStallOverheadSignGantry(booth, {
      textureKey: signKey,
      name: signName,
      width: 1.18,
      height: 0.78,
      pillarX: 0.94,
      pillarZ: 0.38,
      pillarBaseY: 1.86,
      crossbarY: 3.16,
      phase,
    });

    return booth;
  }

  // 西翼花艺摊（翡翠森绿与象牙白条纹棚 + 三组霜花/蔷薇/紫藤鲜花桶与花束 + sign_florist）
  const floristBooth = buildWingFestivalBooth({
    name: 'star_festival_florist_stall',
    x: -19.75,
    z: -4.65,
    ry: 0.16,
    awningColA: '#1b5e43',
    awningColB: '#f7f3e8',
    insetColor: 0x1e4d3a,
    bulbColor: 0xffd07a,
    signKey: 'sign_florist',
    signName: 'star_plaza_sign_florist',
    phase: 2.3,
  });
  const bucketGeo = tracker.geo(new THREE.CylinderGeometry(0.15, 0.12, 0.28, 12));
  const bucketHoopGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.009, 6, 14));
  [
    { x: -0.62, z: 0.06, style: 'rose',       seed: 811 },
    { x: 0.00,  z: -0.06, style: 'frostBloom', seed: 821 },
    { x: 0.62,  z: 0.06, style: 'wisteria',   seed: 831 },
  ].forEach((fb) => {
    const bk = new THREE.Mesh(bucketGeo, honeyOakMat);
    bk.position.set(fb.x, 1.03, fb.z);
    const hp = new THREE.Mesh(bucketHoopGeo, brassMat);
    hp.rotation.x = Math.PI * 0.5;
    hp.position.set(fb.x, 1.11, fb.z);
    const bouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: fb.style,
      width: 0.44,
      height: 0.42,
      depth: 0.44,
      layers: 5,
      seed: fb.seed,
      swayAmp: 0.04,
      withShadow: false,
    });
    bouquet.position.set(fb.x, 1.15, fb.z);
    floristBooth.add(bk, hp, bouquet);
    foliageItems.push(bouquet);
  });

  // 东翼星露魔药摊（深紫靛蓝与香槟金条纹棚 + 晶莹魔药瓶列 + 黄铜蒸馏器 + 研钵 + sign_apothecary）
  const apothecaryBooth = buildWingFestivalBooth({
    name: 'star_festival_apothecary_stall',
    x: 20.65,
    z: -4.65,
    ry: -0.16,
    awningColA: '#2f2054',
    awningColB: '#eadbb4',
    insetColor: 0x261d48,
    bulbColor: 0x7dd3fc,
    signKey: 'sign_apothecary',
    signName: 'star_plaza_sign_apothecary',
    phase: 3.7,
  });
  // 台面双层橡木陈列阶 + 6 支多彩发光星露魔药瓶（clearcoat 高光，零 transmission）
  const rackStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.10, 0.34)), walnutOakMat);
  rackStep.position.set(-0.34, 0.94, -0.12);
  apothecaryBooth.add(rackStep);
  const phialBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.068, 0.18, 12));
  const phialNeckGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.036, 0.08, 10));
  const phialCorkGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.020, 0.04, 8));
  const phialSpecs = [
    { x: -0.74, y: 1.08, z: -0.12, col: 0x7dd3fc, em: 0x38bdf8 },
    { x: -0.48, y: 1.08, z: -0.12, col: 0xfde047, em: 0xf59e0b },
    { x: -0.22, y: 1.08, z: -0.12, col: 0xc084fc, em: 0x9333ea },
    { x: 0.04,  y: 1.08, z: -0.12, col: 0x6ee7b7, em: 0x10b981 },
    { x: -0.60, y: 0.98, z: 0.16,  col: 0xf9a8d4, em: 0xec4899 },
    { x: -0.26, y: 0.98, z: 0.16,  col: 0x93c5fd, em: 0x2563eb },
  ];
  phialSpecs.forEach((ps) => {
    const pMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: ps.col,
      emissive: new THREE.Color(ps.em),
      emissiveIntensity: 0.55,
      roughness: 0.10,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }));
    boothElixirMats.push(pMat);
    const body = new THREE.Mesh(phialBodyGeo, pMat);
    body.position.set(ps.x, ps.y, ps.z);
    const neck = new THREE.Mesh(phialNeckGeo, clearGlassMat);
    neck.position.set(ps.x, ps.y + 0.12, ps.z);
    const cork = new THREE.Mesh(phialCorkGeo, honeyOakMat);
    cork.position.set(ps.x, ps.y + 0.17, ps.z);
    apothecaryBooth.add(body, neck, cork);
  });
  // 右侧黄铜炼金蒸馏壶与雪瓷草药研钵
  const alembicBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.19, 0.16, 14)), brassMat);
  alembicBase.position.set(0.56, 0.97, -0.04);
  const alembicBulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.15, 14, 12)), brassMat);
  alembicBulb.position.set(0.56, 1.15, -0.04);
  const alembicSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.024, 0.34, 8)), brassMat);
  alembicSpout.position.set(0.72, 1.24, 0.02);
  alembicSpout.rotation.z = -0.78;
  const mortar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.065, 0.11, 14)), porcelainMat);
  mortar.position.set(0.28, 0.945, 0.22);
  apothecaryBooth.add(alembicBase, alembicBulb, alembicSpout, mortar);

  /* ==========================================================================
   * 【二】英雄道具组 B：雪瓷雕花许愿灯座与近景升空祈愿浮灯群（整体移出中央星盘至西侧花灯区 x ≈ -5.65）
   *      - 典雅雪瓷八角基座许愿石座 @ (-5.65, +2.25)（高 0.98m，端庄礼仪比例）
   *      - 真实成人尺度 0.90m 许愿签木案 @ (-4.68, +2.40)（祈愿名录 + 青瓷墨水瓶 + 羽毛笔）
   * ========================================================================== */
  const wishPedestalGroup = new THREE.Group();
  wishPedestalGroup.name = 'star_festival_wish_pedestal';
  wishPedestalGroup.position.set(-5.65, 0, 2.25);
  wishPedestalGroup.rotation.y = 0.22;
  group.add(wishPedestalGroup);

  // 1. 端庄雪瓷雕花八角底座与柱身石座（高 0.98m，彻底告别小巧国际象棋卒造型）
  const pedPlinthOct = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.52, 0.16, 8)), porcelainMat);
  pedPlinthOct.position.y = 0.08;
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
  pedBaseRing.position.y = 0.17;
  const pedWaistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.018, 8, 28)), royalBlueMat);
  pedWaistRing.rotation.x = Math.PI * 0.5;
  pedWaistRing.position.y = 0.56;
  const pedTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.435, 0.018, 8, 28)), brassMat);
  pedTopRing.rotation.x = Math.PI * 0.5;
  pedTopRing.position.y = 0.94;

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
    pedPlinthOct,
    pedestalMesh,
    pedBaseRing,
    pedWaistRing,
    pedTopRing,
    pedGlowDisc,
    wishPulseRing,
    H.createContactShadowDecal(tracker, { width: 1.32, depth: 1.32, opacity: 0.42 })
  );

  // 2. 紧邻石座的真实尺度 0.90m 许愿签木案（移出星盘圆心，自然立于西侧广场边缘）
  const slipTableGroup = new THREE.Group();
  slipTableGroup.position.set(-4.68, 0, 2.40);
  slipTableGroup.rotation.y = -0.16;
  group.add(slipTableGroup);

  const slipTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.065, 0.64)), honeyOakMat);
  slipTop.position.y = 0.90;
  slipTop.castShadow = true;
  slipTop.receiveShadow = true;
  const slipApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.00, 0.10, 0.52)), walnutOakMat);
  slipApron.position.y = 0.82;
  const slipRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.018, 0.66)), brassMat);
  slipRim.position.y = 0.872;
  [[-0.46, -0.24], [0.46, -0.24], [-0.46, 0.24], [0.46, 0.24]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.024, 0.86, 10)), walnutOakMat);
    leg.position.set(lx, 0.43, lz);
    slipTableGroup.add(leg);
  });
  slipTableGroup.add(
    slipTop,
    slipApron,
    slipRim,
    H.createContactShadowDecal(tracker, { width: 1.30, depth: 0.88, opacity: 0.38, shape: 'rect' })
  );

  // 祈愿名录精装书堆（H.createDetailedBookstack，贴合 0.90m 案面）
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
  wishBookstack.position.set(-0.18, 0.935, -0.02);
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
  inkBottle.position.set(0.34, 0.933, 0.07);
  const inkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.0045, 6, 14)), brassMat);
  inkCollar.rotation.x = Math.PI * 0.5;
  inkCollar.position.set(0.34, 1.016, 0.07);

  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.34, 1.01, 0.07);
  quillGroup.rotation.set(0.22, 0.35, -0.32);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0065, 0.28, 6)), brassMat);
  quillShaft.position.y = 0.12;
  const quillPlume = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.030, 0.20, 6)), porcelainMat);
  quillPlume.scale.set(0.42, 1.0, 1.35);
  quillPlume.position.y = 0.21;
  quillGroup.add(quillShaft, quillPlume);

  // 案面一叠金边祈愿纸签
  const slipPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.84 }));
  for (let s = 0; s < 3; s++) {
    const slip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.007, 0.075)), slipPaperMat);
    slip.position.set(0.28 + s * 0.016, 0.937 + s * 0.007, -0.15 + s * 0.01);
    slip.rotation.y = 0.12 - s * 0.16;
    slipTableGroup.add(slip);
  }
  slipTableGroup.add(inkBottle, inkCollar, quillGroup);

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
    // index 0：许愿石座专属预热待飞灯（跟随石座移至 (-5.65, 2.25)，互动时优雅跃升！）
    { x: -5.65, z: 2.25, yMin: 1.38, yMax: 11.8, isPedestalHero: true,  warm: true,  scale: 1.02, vy: 0.92 },
    // index 1..7：广场四周近中景优雅螺旋缓升回环星芒浮灯群
    { x: -7.8,  z: -3.2, yMin: 2.4,  yMax: 12.6, isPedestalHero: false, warm: true,  scale: 0.96, vy: 0.44 },
    { x: -3.4,  z: -4.8, yMin: 2.8,  yMax: 13.4, isPedestalHero: false, warm: true,  scale: 1.05, vy: 0.39 },
    { x: 3.6,   z: -4.4, yMin: 2.6,  yMax: 13.0, isPedestalHero: false, warm: false, scale: 0.94, vy: 0.42 },
    { x: 8.6,   z: -3.0, yMin: 2.5,  yMax: 12.8, isPedestalHero: false, warm: true,  scale: 0.98, vy: 0.46 },
    { x: -10.4, z: 1.9,  yMin: 2.6,  yMax: 12.2, isPedestalHero: false, warm: true,  scale: 0.90, vy: 0.41 },
    { x: 6.8,   z: 2.1,  yMin: 2.7,  yMax: 12.5, isPedestalHero: false, warm: true,  scale: 0.92, vy: 0.38 },
    { x: 11.2,  z: -5.2, yMin: 3.0,  yMax: 13.6, isPedestalHero: false, warm: false, scale: 1.02, vy: 0.43 },
  ];

  const floatingStarLanterns = [];
  for (let i = 0; i < nearLanternSpecs.length; i++) {
    const ns = nearLanternSpecs[i];
    const lg = new THREE.Group();

    const paperMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: ns.warm ? 0xfff3cc : 0xe8f6ff,
      emissive: new THREE.Color(ns.warm ? 0xffae3d : 0x60c8ff),
      emissiveIntensity: 1.45,
      roughness: 0.42,
      transparent: true,
      opacity: 0.94,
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
      opacity: 0.62,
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
   * 【三】英雄道具组 C：星辰祭星穹画廊架（x = -6.38, z = -2.28）+ 4 盏车床雕花路灯
   *      + 雪瓷星花槽 + 广场地面星彩落瓣、金纸屑与鹅卵石散落
   * ========================================================================== */
  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'star_festival_starry_gallery';
  galleryGroup.position.set(-6.38, 0, -2.28);
  galleryGroup.rotation.y = 0.12;
  group.add(galleryGroup);

  galleryGroup.add(H.createContactShadowDecal(tracker, { width: 2.42, depth: 1.18, opacity: 0.45, shape: 'rect' }));

  // 左右雕花橡木立柱 + 雪瓷柱础
  [-0.96, 0.96].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.30)), porcelainMat);
    plinth.position.set(px, 0.11, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 2.22, 0.12)), walnutOakMat);
    post.position.set(px, 1.22, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.045, 0.17)), brassMat);
    collar.position.set(px, 2.26, 0);
    galleryGroup.add(plinth, post, collar);
  });

  // 展板背墙与防雨双坡青灰小檐
  const galBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 1.28, 0.085)), walnutOakMat);
  galBack.position.set(0, 1.44, 0);
  galBack.castShadow = true;
  const galLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.075, 0.20)), honeyOakMat);
  galLedge.position.set(0, 0.76, 0.04);
  const galBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.10, 0.22)), walnutOakMat);
  galBeam.position.set(0, 2.16, 0);

  const eaveFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.075, 0.52)), slateEaveMat);
  eaveFront.position.set(0, 2.38, 0.18);
  eaveFront.rotation.x = 0.46;
  const eaveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.075, 0.48)), slateEaveMat);
  eaveBack.position.set(0, 2.38, -0.16);
  eaveBack.rotation.x = -0.46;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.065, 0.085)), brassMat);
  eaveRidge.position.set(0, 2.52, 0.01);
  const ridgeStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), brassMat);
  ridgeStar.position.set(0, 2.66, 0.01);
  galleryGroup.add(galBack, galLedge, galBeam, eaveFront, eaveBack, eaveRidge, ridgeStar);

  // 左侧主画框：H.createOrnateFramePainting(subject: 'starry', withPointLight: false)
  const starryPainting = H.createOrnateFramePainting(tracker, {
    width: 1.06,
    height: 0.90,
    frameWidth: 0.085,
    subject: 'starry',
    seed: 9,
    frameColor: 0xe2bc62,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  starryPainting.position.set(-0.34, 1.44, 0.055);
  galleryGroup.add(starryPainting);

  // 右侧展区：手绘《王都星辰祭节庆铭牌与烟花时程》+ 画廊黄铜鹅颈射灯柔暖照亮星图与铭牌（零 PointLight）
  const plaqueTex = createFestivalPlaqueTex(THREE, tracker);
  const plaqueFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.92, 0.04)), brassMat);
  plaqueFrame.position.set(0.55, 1.44, 0.06);
  const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissiveMap: plaqueTex,
    emissive: new THREE.Color(0xffe6b8),
    emissiveIntensity: 0.22,
    roughness: 0.64,
    metalness: 0.04,
  }));
  const plaquePlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.62, 0.86)), plaqueMat);
  plaquePlane.position.set(0.55, 1.44, 0.083);
  galleryGroup.add(plaqueFrame, plaquePlane);

  // 黄铜画廊顶灯罩（兼顾左侧星夜图与右侧铭牌的柔和暖光洗墙效果）
  const galLampHoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3c4, emissive: new THREE.Color(0xffc966), emissiveIntensity: 1.15, roughness: 0.25,
  }));
  [-0.34, 0.55].forEach((gx) => {
    const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 6)), brassMat);
    neck.rotation.x = Math.PI * 0.42;
    neck.position.set(gx, 1.98, 0.14);
    const hood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.36, 10)), brassMat);
    hood.rotation.z = Math.PI * 0.5;
    hood.position.set(gx, 1.96, 0.24);
    const strip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.32, 0.035)), galLampHoodMat);
    strip.rotation.x = Math.PI * 0.5;
    strip.position.set(gx, 1.925, 0.24);
    const wash = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffd98e,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    wash.position.set(gx, 1.56, 0.16);
    wash.scale.set(0.95, 0.82, 1);
    galleryGroup.add(neck, hood, strip, wash);
  });

  // 画廊底前阶梯式雪瓷大理石雕花槽（阶梯底脚 + 皇家蓝金镶板 + 雕花压顶 + 整洁星花坛）
  const galPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.08, 0.44)), porcelainMat);
  galPlinth.position.set(0, 0.04, 0.26);
  const galPlanter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.36)), porcelainMat);
  galPlanter.position.set(0, 0.20, 0.26);
  const galPlanterInlayGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.16, 0.02)), brassMat);
  galPlanterInlayGold.position.set(0, 0.20, 0.442);
  const galPlanterInlayBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.12, 0.026)), royalBlueMat);
  galPlanterInlayBlue.position.set(0, 0.20, 0.445);
  const galPlanterCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.06, 0.44)), porcelainMat);
  galPlanterCoping.position.set(0, 0.34, 0.26);
  const galPlanterTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.40, 0.025, 0.40)), brassMat);
  galPlanterTrim.position.set(0, 0.305, 0.26);
  const galSoil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.24, 0.03, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a1f1a, roughness: 0.94 }))
  );
  galSoil.position.set(0, 0.362, 0.26);
  const galFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.22,
    height: 0.44,
    depth: 0.30,
    layers: 6,
    seed: 63,
    swayAmp: 0.036,
    withShadow: false,
  });
  galFlowers.position.set(0, 0.34, 0.26);
  galleryGroup.add(galPlinth, galPlanter, galPlanterInlayGold, galPlanterInlayBlue, galPlanterCoping, galPlanterTrim, galSoil, galFlowers);
  foliageItems.push(galFlowers);

  // 0. 可逆水平移走任何残留于英雄中央视锥的前景铸铁路灯 (2.8, 0, 3.45) -> (9.8, 0, 3.45)
  //    确保艾诺 (7.4, 0.6) 与中央英雄视锥 100% 无遮挡（dispose 100% 复原）
  const shiftedLampRestorers = [];
  const shiftedLampSet = new Set();
  const OCCLUDING_LAMP_SRC_X = 2.8;
  const OCCLUDING_LAMP_DST_X = 9.8;
  const OCCLUDING_LAMP_Z = 3.45;
  let nearShadowSynced = false;

  function shiftOccludingForegroundLamp() {
    if (built && built.group && Array.isArray(built.group.children)) {
      const kids = built.group.children;
      for (let i = 0; i < kids.length; i++) {
        const obj = kids[i];
        if (
          obj &&
          !shiftedLampSet.has(obj) &&
          obj.isGroup &&
          obj.position &&
          Math.abs(obj.position.x - OCCLUDING_LAMP_SRC_X) < 0.25 &&
          Math.abs(obj.position.z - OCCLUDING_LAMP_Z) < 0.25
        ) {
          const origX = obj.position.x;
          obj.position.x = OCCLUDING_LAMP_DST_X;
          shiftedLampSet.add(obj);
          shiftedLampRestorers.push(() => { obj.position.x = origX; });
        }
      }
    }
    const rootScene = (built && built.group && built.group.parent) || group.parent || null;
    if (rootScene && typeof rootScene.getObjectByName === 'function') {
      const nearLayer = rootScene.getObjectByName('star_festival_plaza_near_layer');
      if (nearLayer && typeof nearLayer.traverse === 'function') {
        nearLayer.traverse((node) => {
          if (
            node &&
            node !== nearLayer &&
            !shiftedLampSet.has(node) &&
            node.position &&
            node.position.y < 0.08 &&
            Math.abs(node.position.x - OCCLUDING_LAMP_SRC_X) < 0.22 &&
            Math.abs(node.position.z - OCCLUDING_LAMP_Z) < 0.22
          ) {
            const origX = node.position.x;
            node.position.x = OCCLUDING_LAMP_DST_X;
            shiftedLampSet.add(node);
            shiftedLampRestorers.push(() => { node.position.x = origX; });
          }
        });
        nearShadowSynced = true;
      }
    }
  }
  shiftOccludingForegroundLamp();

  // 4 盏车床雕花节庆路灯（彻底清出前景中央英雄视锥 x ∈ [-6.2, +7.8], z > 2.2，并远离甜品摊/喷泉/天灯桌/占星帐，柔化光晕零泛白）
  const carvedLanternSpecs = [
    { x: 4.18,  z: -1.68, style: 'curved',   height: 2.95, ry: 0.45, color: 0xffcf78, tag: 'candy' },
    { x: -7.85, z: -1.35, style: 'standing', height: 2.95, ry: 0.0,  color: 0xffd685, tag: 'gallery' },
    { x: -8.20, z: 2.85,  style: 'standing', height: 3.15, ry: 0.0,  color: 0xffd07a, tag: 'wish' },
    { x: 11.80, z: 2.80,  style: 'standing', height: 3.18, ry: 0.0,  color: 0x93c5fd, tag: 'east' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.26, 24));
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
    // 适度收敛叠加光晕防止灯柱区过曝泛白
    post.traverse((node) => {
      if (node && node.isSprite && node.material && node.material.blending === THREE.AdditiveBlending) {
        node.scale.multiplyScalar(0.58);
        node.material.opacity *= 0.56;
      }
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: spec.color,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.56 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.56 : 0;
    pool.position.set(spec.x + ox, 0.014, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: i * 1.52, tag: spec.tag });
  }

  // 3 座定制 LatheGeometry 雪瓷星花槽（frostBloom / wisteria，独立接触阴影）
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.22, 0.19),
    new THREE.Vector2(0.20, 0.36),
    new THREE.Vector2(0.24, 0.45),
    new THREE.Vector2(0.21, 0.46),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 16));
  const urnBandGeo = tracker.geo(new THREE.TorusGeometry(0.215, 0.012, 6, 18));

  function buildPorcelainStarUrn(x, z, style, seed) {
    const ug = new THREE.Group();
    ug.position.set(x, 0, z);
    const urn = new THREE.Mesh(urnGeo, porcelainMat);
    urn.castShadow = true;
    const band = new THREE.Mesh(urnBandGeo, royalBlueMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.26;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.01, 6, 18)), brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.445;

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style,
      width: 0.62,
      height: 0.52,
      depth: 0.62,
      layers: 6,
      seed,
      swayAmp: 0.05,
      withShadow: false,
    });
    bloom.position.y = 0.40;
    ug.add(
      urn,
      band,
      rim,
      bloom,
      H.createContactShadowDecal(tracker, { width: 0.64, depth: 0.64, opacity: 0.40 })
    );
    foliageItems.push(bloom);
    return ug;
  }

  group.add(buildPorcelainStarUrn(4.92, -2.02, 'frostBloom', 701));
  group.add(buildPorcelainStarUrn(-6.48, 2.38, 'wisteria', 709));
  group.add(buildPorcelainStarUrn(8.85, 2.38, 'frostBloom', 719));

  // 广场外侧通衢星彩落瓣与鹅卵石边（严格清空中央十二星座大理石星盘 x ∈ [-5.8, +6.6]，零碎纸片与石子污染星盘！）
  const scatterSpecs = [
    { x: 6.45,  z: -1.62, opts: { type: 'petals',  count: 24, width: 2.8, depth: 1.4, scale: 1.0, seed: 201 } },
    { x: -5.85, z: 1.88,  opts: { type: 'petals',  count: 20, radius: 1.55, scale: 0.96, seed: 202 } },
    { x: -6.70, z: -1.55, opts: { type: 'petals',  count: 20, width: 2.6, depth: 1.3, scale: 0.96, seed: 203 } },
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
    '雪瓷石座边缘沾着一层细微的夜露。望见星灯晃晃悠悠擦过日晷喷泉的水雾，忽然觉得能在圣阿斯拉念书之余慢吞吞逛一回夜市，其实很划算。',
    '放灯时听见东边飞舟高台传来一声闷响，艾诺大概又在和学长争论出力刻度了。你顺手多画了一颗小冰晶在灯纸角落——就当祝那艘船今晚安分点吧。',
    '羽毛笔尖还留着一点青蓝墨香。星灯越升越远，映在湿润的广场石板上像落了半条星河；等明天写信回威斯特利亚，把今晚的烟花也一并夹进信封里好了。',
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
    '告示板右下角斜贴着一张圣阿斯拉魔导工坊的手写便笺：「东台飞舟系留试航，请勿反复推拉出力杆」。底下另有一行小字怨念极深：「去年碰歪的灯柱还没修完」。',
    '画廊前的雪瓷花槽里开了几簇冰蓝星花，花瓣上凝着细碎水珠。夜风卷起几片落瓣擦过石板，远处隐约传来大圣堂整点前的钟声余韵。',
  ];

  function addPropInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropInteractMarker(-5.65, 1.45, 0xfbbf24);
  addPropInteractMarker(5.65, -1.35, 0x7dd3fc);
  addPropInteractMarker(-6.60, -0.95, 0xe5c16b);

  const interactables = [
    {
      id: 'star_plaza_wish_pedestal',
      label: '在雪瓷许愿灯座放飞一盏星芒浮灯',
      prompt: '按 [E] 执笔落签 · 放飞雪瓷灯座的祈愿星灯',
      x: -5.65,
      z: 1.45,
      radius: 1.65,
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
          triggerAtmospherePulse({ color: 0xfbbf24, intensity: 5.4, x: -5.65, y: 2.2, z: 2.25 });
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
      x: 5.65,
      z: -1.35,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.candyBurstTimer = fxState.candyBurstTotal;
        if (typeof playSfx === 'function') {
          playSfx('chime');
          scheduleEvent(0.22, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: 6.35, y: 1.8, z: -2.45 });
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
      x: -6.60,
      z: -0.95,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.galleryBurstTimer = fxState.galleryBurstTotal;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.25, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xe5c16b, intensity: 4.0, x: -6.38, y: 2.1, z: -2.28 });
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
    if (!nearShadowSynced) {
      shiftOccludingForegroundLamp();
    }
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength ?? 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const festGlow = 0.44 + dusk * 0.56 + night * 0.94;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 3 处交互动效包络衰减
    let wishBoost = 0;
    if (fxState.wishPulseTimer > 0) {
      fxState.wishPulseTimer = Math.max(0, fxState.wishPulseTimer - safeDt);
      const prog = 1 - fxState.wishPulseTimer / fxState.wishPulseTotal;
      wishBoost = Math.sin(prog * Math.PI);
      // 许愿座脉冲光环扩散
      const ringProg = Math.min(1, prog * 2.4);
      const ringScale = 0.8 + ringProg * 3.2;
      wishPulseRing.scale.set(ringScale, ringScale, 1);
      wishPulseRingMat.opacity = ringProg < 1 ? Math.sin(ringProg * Math.PI) * 0.82 : 0;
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

    // 4. 英雄道具组 A：星糖罐星辉脉动 + 热苹果红茶白气 + 摊篷波浪帘 + 暖星灯
    const candyEmissive = 0.50 + festGlow * 0.42 + candyBoost * 1.15;
    for (let i = 0; i < candyGlowMats.length; i++) {
      candyGlowMats[i].emissiveIntensity = candyEmissive * (0.90 + 0.10 * Math.sin(elapsed * 3.4 + i * 1.9));
    }
    miniStallBulbMat.emissiveIntensity = 1.0 + festGlow * 0.90 + candyBoost * 1.1 + Math.sin(elapsed * 4.2) * 0.12;
    menuFaceMat.emissiveIntensity = 0.22 + festGlow * 0.26 + candyBoost * 0.35;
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
      boothElixirMats[i].emissiveIntensity = (0.45 + festGlow * 0.36) * (0.88 + 0.12 * Math.sin(elapsed * 3.1 + i * 1.3));
    }

    steamClock += safeDt * (1.0 + candyBoost * 1.15);
    stallTeaSet.update(steamClock);

    // 5. 英雄道具组 B：雪瓷许愿灯座光碟 + 祈愿名录 + 8 盏近景多面星芒纸灯笼优雅缓升回环
    pedGlowMat.opacity = Math.min(0.88, (0.30 + festGlow * 0.24 + wishBoost * 0.42) * (0.90 + 0.10 * Math.sin(elapsed * 3.2)));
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
          fl.paperMat.emissiveIntensity = (1.35 + festGlow * 0.85 + wishBoost * 1.2) * breath;
          fl.haloMat.opacity = (0.58 + wishBoost * 0.32) * fade * breath;
        } else {
          // 平时在雪瓷石座正上方轻颤预热待放
          fl.grp.position.set(fl.baseX, fl.yMin + Math.sin(elapsed * 2.2) * 0.065, fl.baseZ);
          fl.grp.rotation.y = elapsed * 0.48;
          fl.grp.rotation.z = Math.sin(elapsed * 1.6) * 0.035;
          fl.paperMat.opacity = 0.95;
          fl.paperMat.emissiveIntensity = (1.15 + festGlow * 0.72) * breath;
          fl.haloMat.opacity = Math.min(0.82, (0.42 + festGlow * 0.28) * breath);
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
        fl.paperMat.emissiveIntensity = (1.05 + festGlow * 0.75 + wishBoost * 0.95) * breath;
        fl.haloMat.opacity = Math.min(0.86, (0.38 + festGlow * 0.30 + wishBoost * 0.30) * envFade * breath);
      }

      const hSc = (1.52 + wishBoost * 0.42) * (0.94 + 0.08 * breath);
      fl.halo.scale.set(hSc, hSc, 1);
      fl.flame.scale.setScalar(0.92 + 0.16 * Math.sin(elapsed * 9.5 + fl.phase));
    }

    // 6. 英雄道具组 C：星夜画廊顶灯条 + 4 盏车床雕花路灯烛火呼吸与地面反光池
    starryPainting.update(elapsed, safeEnv);
    if (starryPainting.lampMat && galleryBoost > 0.02) {
      starryPainting.lampMat.emissiveIntensity += galleryBoost * 1.65;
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

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.34,
        (0.08 + festGlow * 0.10 + rain * 0.08 + tagBoost * 0.14) * breath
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

    // 8. 地面微交互星符脉冲
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    for (let i = shiftedLampRestorers.length - 1; i >= 0; i--) {
      try { shiftedLampRestorers[i](); } catch (_) {}
    }
    shiftedLampRestorers.length = 0;
    shiftedLampSet.clear();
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
