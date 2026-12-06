(function(global){
'use strict';
/**
 * scenes/secret.js
 * 场景 3：公爵府 · 地下秘道与暗河（Vesteria Manor — Subterranean Passage & Underground River）
 * 5 阶段只增不减打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查
 * 零外部依赖浏览器 ES Module（THREE 与 ctx 由 world-engine 注入）
 */

const SCENE_META = {
  id: 'secret',
  walkBounds: { minX: -18, maxX: 18, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 4.6, dist: 13.8, fov: 38, lookY: 2.3, minX: -13.0, maxX: 13.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['魔晶火把连锁引燃·极光蓝廊', '暗河投石·回声水纹雷达'],
};

// 确定性伪随机生成器，确保钟乳石/苔藓/晶簇布局每次一致
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 绘制六瓣维斯特利亚雪花盾徽（复用于石碑与河底青铜徽章）
function drawVesteriaSnowflake(ctx, cx, cy, r, color, lineWidth = 4) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
    const x2 = cx + Math.cos(a) * r;
    const y2 = cy + Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // 雪花分叉晶枝
    const midX = cx + Math.cos(a) * r * 0.62;
    const midY = cy + Math.sin(a) * r * 0.62;
    for (const s of [-1, 1]) {
      const ba = a + s * 0.58;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX + Math.cos(ba) * r * 0.28, midY + Math.sin(ba) * r * 0.28);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 程序化生成：初代公爵逃生密文石碑（漫反射石刻 + 发光符文遮罩）
function createSteleTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, emissiveMap: null };
  }
  const w = 512, h = 768;
  const cMap = document.createElement('canvas');
  cMap.width = w; cMap.height = h;
  const ctx = cMap.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = w; cEm.height = h;
  const ectx = cEm.getContext('2d');
  if (!ctx || !ectx) return { map: null, emissiveMap: null };

  // 玄灰石碑底色与湿润石纹噪点
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#364154');
  bg.addColorStop(0.5, '#252e3f');
  bg.addColorStop(1, '#1a2230');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const rng = mulberry32(30917);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(203,213,225,0.05)' : 'rgba(10,15,26,0.12)';
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 2 + rng() * 5);
  }
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 鎏金双线外框与哥特尖拱装饰
  const drawBorder = (g, col, lw) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.strokeRect(26, 26, w - 52, h - 52);
    g.lineWidth = lw * 0.5;
    g.strokeRect(40, 40, w - 80, h - 80);
    g.beginPath();
    g.moveTo(40, 145);
    g.quadraticCurveTo(w * 0.5, 42, w - 40, 145);
    g.stroke();
  };
  drawBorder(ctx, '#c8a65a', 6);
  drawBorder(ectx, '#38bdf8', 4);

  // 顶部：维斯特利亚初代雪花盾徽
  const drawShield = (g, strokeCol, snowCol) => {
    g.save();
    g.strokeStyle = strokeCol;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.5, 68);
    g.lineTo(w * 0.5 + 56, 94);
    g.lineTo(w * 0.5 + 46, 162);
    g.quadraticCurveTo(w * 0.5, 204, w * 0.5, 204);
    g.quadraticCurveTo(w * 0.5, 204, w * 0.5 - 46, 162);
    g.lineTo(w * 0.5 - 56, 94);
    g.closePath();
    g.stroke();
    drawVesteriaSnowflake(g, w * 0.5, 134, 34, snowCol, 3.2);
    g.restore();
  };
  drawShield(ctx, '#d9b86c', '#e2e8f0');
  drawShield(ectx, '#f5d07a', '#bae6fd');

  // 中段：地下暗道与暗河逃生地形图
  const drawMap = (g, lineCol, riverCol, nodeCol) => {
    g.save();
    g.strokeStyle = lineCol;
    g.lineWidth = 2.6;
    g.strokeRect(64, 232, w - 128, 178);
    // 秘道主轴线
    g.setLineDash([8, 6]);
    g.beginPath();
    g.moveTo(86, 322);
    g.lineTo(w - 86, 322);
    g.stroke();
    g.setLineDash([]);
    // 蜿蜒地下暗河脉络
    g.strokeStyle = riverCol;
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(w * 0.5 - 16, 238);
    g.bezierCurveTo(w * 0.5 + 24, 286, w * 0.5 - 26, 355, w * 0.5 + 14, 404);
    g.stroke();
    // 三处关键地标节点（酒窖暗门、石拱桥、东侧铁栅雪径）
    [
      [108, 322],
      [w * 0.5, 322],
      [w - 108, 322],
    ].forEach(([nx, ny]) => {
      g.fillStyle = nodeCol;
      g.beginPath();
      g.arc(nx, ny, 7, 0, Math.PI * 2);
      g.fill();
    });
    g.restore();
  };
  drawMap(ctx, '#94a3b8', '#1d4ed8', '#d9b86c');
  drawMap(ectx, '#38bdf8', '#67e8f9', '#fde68a');

  // 下段：初代公爵古篆铭文与誓词
  const lines = [
    '— VESTERIA · ANNO I —',
    '雪 落 无 声 · 暗 河 藏 锋',
    '三 砖 启 窖 · 寒 炬 引 途',
    '跨 桥 渡 渊 · 破 栅 奔 北',
    '雪 尽 之 时 · 维 斯 特 利 亚',
    '必 将 归 来',
  ];
  const drawText = (g, colMain, colAccent) => {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((txt, idx) => {
      const y = 456 + idx * 44;
      g.font = idx === 0
        ? 'bold 21px Georgia, serif'
        : idx >= 4
          ? 'bold 26px "Microsoft YaHei", serif'
          : '22px "Microsoft YaHei", serif';
      g.fillStyle = idx >= 4 ? colAccent : colMain;
      g.fillText(txt, w * 0.5, y);
    });
    g.restore();
  };
  drawText(ctx, '#cbd5e1', '#e6c57a');
  drawText(ectx, '#7dd3fc', '#fde68a');

  const map = new THREE.CanvasTexture(cMap);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  tracker.tex(map);
  tracker.tex(emissiveMap);
  return { map, emissiveMap };
}

// 程序化生成：沉没河底的巨大维斯特利亚古家族青铜浮雕徽章
function createCrestTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, emissiveMap: null };
  }
  const sz = 512, cx = 256, cy = 256;
  const cMap = document.createElement('canvas');
  cMap.width = sz; cMap.height = sz;
  const ctx = cMap.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = sz; cEm.height = sz;
  const ectx = cEm.getContext('2d');
  if (!ctx || !ectx) return { map: null, emissiveMap: null };

  // 青铜浮雕底盘与绿锈沉水包浆
  const rad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 248);
  rad.addColorStop(0, '#a6874a');
  rad.addColorStop(0.55, '#685534');
  rad.addColorStop(0.82, '#35494a');
  rad.addColorStop(1, '#1d2935');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, sz, sz);

  // 同心青铜铭文环与星轨刻度
  const drawRings = (g, colA, colB) => {
    g.strokeStyle = colA;
    g.lineWidth = 10;
    g.beginPath(); g.arc(cx, cy, 232, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, 188, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = colB;
    g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, 146, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 2 === 0 ? 188 : 198;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * 226, cy + Math.sin(a) * 226);
      g.stroke();
    }
    // 交叉古剑剪影
    for (const s of [-1, 1]) {
      g.save();
      g.translate(cx, cy);
      g.rotate(s * 0.62);
      g.strokeStyle = colA;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(0, -132);
      g.lineTo(0, 128);
      g.stroke();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-26, 72);
      g.lineTo(26, 72);
      g.stroke();
      g.restore();
    }
    // 中心六瓣维斯特利亚雪花
    drawVesteriaSnowflake(g, cx, cy, 108, colB, 6);
  };

  drawRings(ctx, '#d9b86c', '#e2d2a0');
  drawRings(ectx, '#38bdf8', '#a5f3fc');

  const map = new THREE.CanvasTexture(cMap);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  tracker.tex(map);
  tracker.tex(emissiveMap);
  return { map, emissiveMap };
}

// 程序化生成：防水油布卷帆布织纹与折叠褶皱贴图 + 卷芯螺旋断面贴图（headless Node 安全）
function createTarpCanvasTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { sideMap: null, sideBump: null, endMap: null };
  }
  const w = 256, h = 256;
  const cSide = document.createElement('canvas');
  cSide.width = w; cSide.height = h;
  const ctx = cSide.getContext('2d');
  const cBump = document.createElement('canvas');
  cBump.width = w; cBump.height = h;
  const bctx = cBump.getContext('2d');
  const cEnd = document.createElement('canvas');
  cEnd.width = 128; cEnd.height = 128;
  const ectx = cEnd.getContext('2d');
  if (!ctx || !bctx || !ectx) return { sideMap: null, sideBump: null, endMap: null };

  // 潮湿深灰蓝油浸帆布基底
  ctx.fillStyle = '#29384c';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // 经纬粗帆布织纹
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(180,206,232,0.06)' : 'rgba(8,14,24,0.10)';
    ctx.fillRect(0, y, w, 2);
    bctx.fillStyle = y % 8 === 0 ? '#929292' : '#6c6c6c';
    bctx.fillRect(0, y, w, 2);
  }
  for (let x = 0; x < w; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(180,206,232,0.045)' : 'rgba(8,14,24,0.08)';
    ctx.fillRect(x, 0, 2, h);
  }

  // 沿油布卷身斜向压褶与绳捆勒痕
  const foldYs = [28, 74, 126, 178, 224];
  foldYs.forEach((fy, idx) => {
    const grad = ctx.createLinearGradient(0, fy - 14, 0, fy + 14);
    grad.addColorStop(0, 'rgba(12,18,28,0)');
    grad.addColorStop(0.42, 'rgba(8,13,22,0.44)');
    grad.addColorStop(0.58, 'rgba(148,176,208,0.16)');
    grad.addColorStop(1, 'rgba(12,18,28,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, fy - 14, w, 28);

    const bgrad = bctx.createLinearGradient(0, fy - 12, 0, fy + 12);
    bgrad.addColorStop(0, 'rgba(128,128,128,0)');
    bgrad.addColorStop(0.45, 'rgba(36,36,36,0.9)');
    bgrad.addColorStop(0.65, 'rgba(220,220,220,0.85)');
    bgrad.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = bgrad;
    bctx.fillRect(0, fy - 12, w, 24);
    if (idx % 2 === 0) {
      ctx.strokeStyle = 'rgba(196,214,232,0.09)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, fy + 3);
      ctx.bezierCurveTo(w * 0.35, fy - 5, w * 0.7, fy + 7, w, fy + 2);
      ctx.stroke();
    }
  });

  // 三道麻绳束带处的深色压凹阴影
  [44, 128, 212].forEach((rx) => {
    const g = ctx.createLinearGradient(rx - 10, 0, rx + 10, 0);
    g.addColorStop(0, 'rgba(5,9,18,0)');
    g.addColorStop(0.5, 'rgba(5,9,18,0.52)');
    g.addColorStop(1, 'rgba(5,9,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(rx - 10, 0, 20, h);
  });

  // 卷芯螺旋叠层端面
  ectx.fillStyle = '#1f2b3b';
  ectx.fillRect(0, 0, 128, 128);
  ectx.strokeStyle = '#0d1522';
  ectx.lineWidth = 4;
  ectx.beginPath();
  for (let a = 0; a < Math.PI * 8.5; a += 0.12) {
    const r = 4 + a * 2.05;
    const ex = 64 + Math.cos(a) * r;
    const ey = 64 + Math.sin(a) * r;
    if (a === 0) ectx.moveTo(ex, ey);
    else ectx.lineTo(ex, ey);
  }
  ectx.stroke();
  ectx.strokeStyle = 'rgba(165,192,220,0.22)';
  ectx.lineWidth = 1.8;
  ectx.beginPath();
  for (let a = 0.25; a < Math.PI * 8.5; a += 0.14) {
    const r = 6 + a * 2.05;
    const ex = 64 + Math.cos(a) * r;
    const ey = 64 + Math.sin(a) * r;
    if (a <= 0.3) ectx.moveTo(ex, ey);
    else ectx.lineTo(ex, ey);
  }
  ectx.stroke();

  const sideMap = new THREE.CanvasTexture(cSide);
  const sideBump = new THREE.CanvasTexture(cBump);
  const endMap = new THREE.CanvasTexture(cEnd);
  if ('SRGBColorSpace' in THREE) {
    sideMap.colorSpace = THREE.SRGBColorSpace;
    endMap.colorSpace = THREE.SRGBColorSpace;
  }
  sideMap.wrapS = THREE.RepeatWrapping;
  sideMap.wrapT = THREE.RepeatWrapping;
  sideBump.wrapS = THREE.RepeatWrapping;
  sideBump.wrapT = THREE.RepeatWrapping;
  tracker.tex(sideMap);
  tracker.tex(sideBump);
  tracker.tex(endMap);
  return { sideMap, sideBump, endMap };
}

// 雕刻有机渐变钟乳石 / 石笋车床几何（自带扩口钙华根裙，杜绝平切圆锥底悬空）
function createSculptedStalactiteGeo(THREE, tracker) {
  const profile = [
    new THREE.Vector2(0.002, 0.0),   // 尖端
    new THREE.Vector2(0.026, 0.16),
    new THREE.Vector2(0.058, 0.38),
    new THREE.Vector2(0.095, 0.66),
    new THREE.Vector2(0.118, 0.90),  // 微微瘤结起伏
    new THREE.Vector2(0.155, 1.12),
    new THREE.Vector2(0.215, 1.32),
    new THREE.Vector2(0.310, 1.48),  // 自然扩口融入洞顶/地岩根裙
    new THREE.Vector2(0.345, 1.56),
    new THREE.Vector2(0.002, 1.58),
  ];
  // 将坐标系设为根部 y = 0，尖端朝下 y = -1.56（或翻转作石笋）
  const geo = new THREE.LatheGeometry(profile, 9);
  geo.translate(0, -1.52, 0);
  // 轻微有机径向不对称扰动，摆脱机械旋转体观感
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const flute = 1.0 + 0.14 * Math.sin(ang * 3.0 + vy * 2.4) + 0.08 * Math.cos(ang * 5.0 - vy * 3.1);
    pos.setX(i, vx * flute);
    pos.setZ(i, vz * flute);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = mulberry32(90731);

  // =========================================================================
  // 共享与克隆材质准备（安全可选链读取湿石 PBR 法线/粗糙度，严禁共享纹理入 tracker.tex）
  // =========================================================================
  const cloneTexRepeat = (srcTex, rx, ry) => {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };

  const safePbr = (kind) => (typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null) || {};
  const cobblePbr = safePbr('cobble');
  const ashlarPbr = safePbr('ashlar');
  const ironPbr = safePbr('iron');
  const walnutPbr = safePbr('walnut');

  const wetCobbleSrc = worldTex?.wetCobble?.() || {};
  const darkStoneSrc = worldTex?.stoneWall?.('dark') || null;
  const darkWoodSrc = worldTex?.woodPlanks?.('dark') || {};
  const stoneNormalSrc = cobblePbr?.normalMap || texLib?.courtyardStone?.normalMap || null;
  const ashlarNormalSrc = ashlarPbr?.normalMap || stoneNormalSrc;

  const floorWalkMap = cloneTexRepeat(wetCobbleSrc.map, 7, 2.2);
  const floorWalkRough = cloneTexRepeat(wetCobbleSrc.roughnessMap || cobblePbr?.roughnessMap, 7, 2.2);
  const floorWalkNorm = cloneTexRepeat(stoneNormalSrc, 7, 2.2);

  const wallRockMap = cloneTexRepeat(darkStoneSrc, 10, 3);
  const wallRockNorm = cloneTexRepeat(ashlarNormalSrc, 10, 3);
  const wallRockRough = cloneTexRepeat(ashlarPbr?.roughnessMap, 10, 3);

  const archStoneMap = cloneTexRepeat(darkStoneSrc, 2.5, 4.5);
  const archStoneNorm = cloneTexRepeat(ashlarNormalSrc, 2.5, 4.5);
  const archStoneRough = cloneTexRepeat(ashlarPbr?.roughnessMap, 2.5, 4.5);

  const woodChestMap = cloneTexRepeat(darkWoodSrc.map, 1.5, 1.2);
  const woodNorm = cloneTexRepeat(walnutPbr?.normalMap, 1.5, 1.2);

  // 全面挂载湿石 PBR 法线与低粗糙度湿润冷岩反光（与暗蓝石桥及柔化湿洼色系统一）
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c3b52,
    map: floorWalkMap,
    ...(floorWalkRough ? { roughnessMap: floorWalkRough } : {}),
    ...(floorWalkNorm ? { normalMap: floorWalkNorm, normalScale: new THREE.Vector2(0.82, 0.82) } : {}),
    roughness: 0.34,
    metalness: 0.18,
  }));
  const rockWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222e42,
    map: wallRockMap,
    ...(wallRockNorm ? { normalMap: wallRockNorm, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
    ...(wallRockRough ? { roughnessMap: wallRockRough } : {}),
    roughness: 0.44,
    metalness: 0.16,
  }));
  const darkRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x172030,
    ...(wallRockNorm ? { normalMap: wallRockNorm, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
    ...(wallRockRough ? { roughnessMap: wallRockRough } : {}),
    roughness: 0.48,
    metalness: 0.14,
  }));
  const vaultRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x151e2e,
    ...(wallRockNorm ? { normalMap: wallRockNorm, normalScale: new THREE.Vector2(0.6, 0.6) } : {}),
    roughness: 0.56,
    metalness: 0.14,
    side: THREE.BackSide,
  }));
  const archStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x303f58,
    map: archStoneMap,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.78, 0.78) } : {}),
    ...(archStoneRough ? { roughnessMap: archStoneRough } : {}),
    roughness: 0.36,
    metalness: 0.18,
  }));
  const voussoirAltMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263449,
    map: archStoneMap,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.82, 0.82) } : {}),
    ...(archStoneRough ? { roughnessMap: archStoneRough } : {}),
    roughness: 0.32,
    metalness: 0.2,
  }));
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x435675,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
    ...(archStoneRough ? { roughnessMap: archStoneRough } : {}),
    roughness: 0.34,
    metalness: 0.2,
  }));
  // 近水线高光泽湿石物理材质（用于驳岸水线、石砌岸阶与浸水系缆墩）
  const wetQuayStoneMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x28384f,
    map: archStoneMap,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.88, 0.88) } : {}),
    ...(archStoneRough ? { roughnessMap: archStoneRough } : {}),
    roughness: 0.18,
    metalness: 0.22,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222936,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    ...(ironPbr?.roughnessMap ? { roughnessMap: ironPbr.roughnessMap } : {}),
    roughness: 0.38,
    metalness: 0.86,
  }));
  const rustedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x45352d,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    roughness: 0.6,
    metalness: 0.74,
  }));
  const bronzeGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9b86c,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.25, 0.25) } : {}),
    roughness: 0.3,
    metalness: 0.86,
  }));
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3525,
    map: woodChestMap,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    roughness: 0.64,
    metalness: 0.08,
  }));
  const wetRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f5a3e,
    roughness: 0.78,
    metalness: 0.05,
  }));

  // 地下暗窟基础冷峻补光（保持幽暗对比又令石拱与暗河清晰可读）
  const caveAmbient = new THREE.HemisphereLight(0x3a6499, 0x0d1524, 0.62);
  group.add(caveAmbient);
  const riverUnderGlow = new THREE.PointLight(0x0ea5e9, 2.2, 20, 1.5);
  riverUnderGlow.position.set(0.3, 1.1, -1.6);
  group.add(riverUnderGlow);

  // =========================================================================
  // PASS 1 · 精制：三层景深哥特拱肋岩洞、地下暗河、石拱小桥与双出口实体
  // =========================================================================

  // 1.1 左右潮湿反光石板步道（在暗河区间 x: -4.4..+5.0 断开）
  const leftWalk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.4, 1.4, 6.2)), floorMat);
  leftWalk.position.set(-13.1, -0.7, 0.25);
  leftWalk.receiveShadow = true;
  const rightWalk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16.8, 1.4, 6.2)), floorMat);
  rightWalk.position.set(13.4, -0.7, 0.25);
  rightWalk.receiveShadow = true;
  group.add(leftWalk, rightWalk);

  // 步道前后石砌路缘石与排水暗槽
  const curbGeoL = tracker.geo(new THREE.BoxGeometry(17.2, 0.14, 0.26));
  const curbGeoR = tracker.geo(new THREE.BoxGeometry(16.6, 0.14, 0.26));
  [-2.55, 2.95].forEach((cz) => {
    const cL = new THREE.Mesh(curbGeoL, trimStoneMat);
    cL.position.set(-13.1, 0.05, cz);
    const cR = new THREE.Mesh(curbGeoR, trimStoneMat);
    cR.position.set(13.4, 0.05, cz);
    group.add(cL, cR);
  });

  // 1.2 地下暗河河槽、驳岸护壁、沉没古家族青铜徽章与水体
  const riverBed = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(12.2, 22.0)), darkRockMat);
  riverBed.rotation.x = -Math.PI * 0.5;
  riverBed.position.set(0.3, -2.26, -1.8);
  group.add(riverBed);

  // 暗河东西两侧石砌垂直驳岸墙（延伸进前后岩洞深处 + 湿润压顶石沿 + 水线潮湿石裙）
  const bankGeo = tracker.geo(new THREE.BoxGeometry(1.1, 2.5, 22.0));
  const bankL = new THREE.Mesh(bankGeo, wetQuayStoneMat);
  bankL.position.set(-4.85, -1.05, -1.8);
  const bankR = new THREE.Mesh(bankGeo, wetQuayStoneMat);
  bankR.position.set(5.45, -1.05, -1.8);
  // 驳岸顶部厚重倒角石砌压顶帽石（在桥头通道 z ∈ [-1.65, +2.05] 精准留口，零绊脚横梗）
  const bankCapNorthGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.22, 11.25));
  const bankCapSouthGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.22, 7.25));
  const bankCapLN = new THREE.Mesh(bankCapNorthGeo, trimStoneMat);
  bankCapLN.position.set(-4.82, 0.08, -7.275);
  const bankCapRN = new THREE.Mesh(bankCapNorthGeo, trimStoneMat);
  bankCapRN.position.set(5.42, 0.08, -7.275);
  const bankCapLS = new THREE.Mesh(bankCapSouthGeo, trimStoneMat);
  bankCapLS.position.set(-4.82, 0.08, 5.675);
  const bankCapRS = new THREE.Mesh(bankCapSouthGeo, trimStoneMat);
  bankCapRS.position.set(5.42, 0.08, 5.675);
  // 近水线高光湿石砌块带
  const waterlineSkirtGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.52, 21.8));
  const skirtL = new THREE.Mesh(waterlineSkirtGeo, wetQuayStoneMat);
  skirtL.position.set(-4.78, -1.02, -1.8);
  const skirtR = new THREE.Mesh(waterlineSkirtGeo, wetQuayStoneMat);
  skirtR.position.set(5.38, -1.02, -1.8);
  group.add(bankL, bankR, bankCapLN, bankCapRN, bankCapLS, bankCapRS, skirtL, skirtR);

  // 精雕石砌岸阶（探入暗河水面的古老船坞下水台阶 + 贴合阶梯斜坡的梯形护阶矮壁）
  const buildQuayStairs = (baseX, baseZ, dirX, width = 2.45) => {
    const qg = new THREE.Group();
    qg.position.set(baseX, 0, baseZ);
    const stepCount = 6;
    for (let s = 0; s < stepCount; s++) {
      const sy = -0.10 - s * 0.20;
      const sx = dirX * (0.26 + s * 0.33);
      const tread = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.40, 0.22, width)),
        s >= 3 ? wetQuayStoneMat : trimStoneMat
      );
      tread.position.set(sx, sy, 0);
      tread.receiveShadow = true;
      const nosing = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.08, 0.055, width + 0.04)),
        wetQuayStoneMat
      );
      nosing.position.set(sx + dirX * 0.19, sy + 0.09, 0);
      qg.add(tread, nosing);
    }
    // 贴合阶梯斜率的梯形石护壁与防滑斜压顶（严禁斜梁刺出桥墩）
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.0, -1.45);
    cheekShape.lineTo(dirX * 2.18, -1.45);
    cheekShape.lineTo(dirX * 2.18, -1.05);
    cheekShape.lineTo(dirX * 0.12, 0.06);
    cheekShape.lineTo(0.0, 0.06);
    cheekShape.closePath();
    const cheekGeo = tracker.geo(new THREE.ExtrudeGeometry(cheekShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    }));
    cheekGeo.translate(0, 0, -0.13);
    [-width * 0.5 - 0.15, width * 0.5 + 0.15].forEach((cz) => {
      const cheek = new THREE.Mesh(cheekGeo, wetQuayStoneMat);
      cheek.position.set(0, 0, cz);
      const cheekCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.09, 0.32)), trimStoneMat);
      cheekCap.position.set(dirX * 1.15, -0.46, cz);
      cheekCap.rotation.z = -dirX * 0.49;
      qg.add(cheek, cheekCap);
    });
    group.add(qg);
  };
  // 西岸桥北地下船坞石砌岸阶 + 东岸桥南辅助靠泊石阶（z = 4.15 >= 3.85，彻底避离右桥墩！）
  buildQuayStairs(-4.35, -3.95, 1, 2.45);
  buildQuayStairs(4.92, 4.15, -1, 2.10);

  // 船坞锻铁系缆铁环（厚铁盾座 + 铜铆钉 + 垂挂大铁环；精雕系缆石桩统一由 props.js Lathe 打造）
  const ringPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 0.08, 8));
  const ringBoltGeo = tracker.geo(new THREE.SphereGeometry(0.028, 6, 5));
  const ringLoopGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.036, 8, 18));
  const ringEyeGeo = tracker.geo(new THREE.CylinderGeometry(0.06, 0.075, 0.14, 8));

  const addMooringRing = (x, y, z, facingDirX) => {
    const mg = new THREE.Group();
    mg.position.set(x, y, z);
    mg.rotation.y = facingDirX > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    const plate = new THREE.Mesh(ringPlateGeo, wroughtIronMat);
    plate.rotation.x = Math.PI * 0.5;
    const eye = new THREE.Mesh(ringEyeGeo, rustedIronMat);
    eye.rotation.x = Math.PI * 0.5;
    eye.position.z = 0.08;
    const loop = new THREE.Mesh(ringLoopGeo, wroughtIronMat);
    loop.position.set(0, -0.17, 0.14);
    loop.rotation.x = 0.18;
    mg.add(plate, eye, loop);
    for (let rv = 0; rv < 4; rv++) {
      const ra = (rv / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bolt = new THREE.Mesh(ringBoltGeo, bronzeGoldMat);
      bolt.position.set(Math.cos(ra) * 0.16, Math.sin(ra) * 0.16, 0.045);
      mg.add(bolt);
    }
    group.add(mg);
    return new THREE.Vector3(x + facingDirX * 0.16, y - 0.22, z);
  };

  const mooringAnchorW1 = addMooringRing(-4.26, -0.32, -2.05, 1);
  const mooringAnchorW2 = addMooringRing(-4.26, -0.36, -5.25, 1);
  addMooringRing(-4.26, -0.34, 2.65, 1);
  addMooringRing(4.86, -0.32, -2.25, -1);
  addMooringRing(4.86, -0.36, -5.45, -1);
  addMooringRing(4.86, -0.34, 2.25, -1);

  // 地下暗河逃生木舟（真正中空搭板船壳 + 弧形舷缘 + 6 道内肋木骨 + 坐板与收拢船桨）
  const dockSkiff = new THREE.Group();
  dockSkiff.position.set(-2.35, -1.13, -5.45);
  dockSkiff.rotation.y = 0.24;

  const skiffHullMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3322,
    map: woodChestMap,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    roughness: 0.62,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const skiffTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x66462e,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    roughness: 0.56,
    metalness: 0.06,
  }));

  // 按船身纵剖线计算各截面（z ∈ [-1.36, +1.56]）半宽、龙骨底高与舷缘高度
  const skiffHalfBeam = (u) => {
    // u = 0 船尾方艉, u = 1 尖船首
    const bowTaper = Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (u - 0.36) / 0.64), 1.85)), 0.72);
    const sternTaper = 0.72 + 0.28 * Math.sin(Math.min(1, u / 0.42) * Math.PI * 0.5);
    return 0.66 * bowTaper * sternTaper;
  };
  const skiffSheerY = (u) => 0.38 + 0.14 * Math.pow(u - 0.45, 2) * 2.2 + (u > 0.7 ? (u - 0.7) * 0.26 : 0);
  const skiffKeelY = (u) => -0.02 + 0.14 * Math.pow(Math.max(0, u - 0.72) / 0.28, 2);

  // 1) 中空曲面木船壳（15 站 × 7 截面控制点：龙骨 → 舭弯 → 左/右外张舷侧，顶口完全敞空）
  const stations = 14;
  const profileFracs = [
    [-1.0, 1.0],  // 左舷顶
    [-0.86, 0.52], // 左舷中
    [-0.62, 0.14], // 左舭弯
    [0.0, 0.0],    // 船底龙骨
    [0.62, 0.14],  // 右舭弯
    [0.86, 0.52],  // 右舷中
    [1.0, 1.0],    // 右舷顶
  ];
  const hPos = [];
  const hUv = [];
  const hIdx = [];
  const pCols = profileFracs.length;
  for (let si = 0; si <= stations; si++) {
    const u = si / stations;
    const z = -1.36 + u * 2.92;
    const hb = skiffHalfBeam(u);
    const yTop = skiffSheerY(u);
    const yBot = skiffKeelY(u);
    for (let pi = 0; pi < pCols; pi++) {
      const [fx, fy] = profileFracs[pi];
      hPos.push(fx * hb, yBot + fy * (yTop - yBot), z);
      hUv.push(u * 2.4, pi / (pCols - 1));
    }
  }
  for (let si = 0; si < stations; si++) {
    for (let pi = 0; pi < pCols - 1; pi++) {
      const a = si * pCols + pi;
      const b = a + 1;
      const c = (si + 1) * pCols + pi;
      const d = c + 1;
      hIdx.push(a, c, b, b, c, d);
    }
  }
  const hollowHullGeo = new THREE.BufferGeometry();
  hollowHullGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(hPos), 3));
  hollowHullGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(hUv), 2));
  hollowHullGeo.setIndex(hIdx);
  hollowHullGeo.computeVertexNormals();
  const hullMesh = new THREE.Mesh(tracker.geo(hollowHullGeo), skiffHullMat);
  dockSkiff.add(hullMesh);

  // 2) 船尾封口方艉板（Transom）+ 船首小三角甲板（Breasthook）
  const sternW = skiffHalfBeam(0);
  const sternTopY = skiffSheerY(0);
  const transomShape = new THREE.Shape();
  transomShape.moveTo(-sternW, sternTopY);
  transomShape.lineTo(-sternW * 0.62, 0.06);
  transomShape.lineTo(0, -0.02);
  transomShape.lineTo(sternW * 0.62, 0.06);
  transomShape.lineTo(sternW, sternTopY);
  transomShape.closePath();
  const transomGeo = tracker.geo(new THREE.ExtrudeGeometry(transomShape, { depth: 0.055, bevelEnabled: false }));
  transomGeo.translate(0, 0, -1.39);
  dockSkiff.add(new THREE.Mesh(transomGeo, skiffHullMat));

  // 3) 左右双道曲面木舷缘扶边（Curved Gunwales）
  for (const side of [-1, 1]) {
    const gunPts = [];
    for (let si = 0; si <= 12; si++) {
      const u = si / 12;
      gunPts.push(new THREE.Vector3(side * skiffHalfBeam(u), skiffSheerY(u), -1.36 + u * 2.92));
    }
    const gunCurve = new THREE.CatmullRomCurve3(gunPts);
    const gunwale = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(gunCurve, 24, 0.036, 7, false)), skiffTrimMat);
    dockSkiff.add(gunwale);
  }

  // 4) 6 道弯弧橡木船肋骨架（Interior Ribs）+ 船底镂空防滑木格栅条（Floorboards）
  [0.14, 0.28, 0.42, 0.56, 0.70, 0.83].forEach((u) => {
    const z = -1.36 + u * 2.92;
    const hb = skiffHalfBeam(u) * 0.94;
    const yTop = skiffSheerY(u) - 0.03;
    const yBot = skiffKeelY(u) + 0.03;
    const ribPts = [
      new THREE.Vector3(-hb, yTop, z),
      new THREE.Vector3(-hb * 0.84, yBot + (yTop - yBot) * 0.48, z),
      new THREE.Vector3(-hb * 0.58, yBot + 0.06, z),
      new THREE.Vector3(0, yBot, z),
      new THREE.Vector3(hb * 0.58, yBot + 0.06, z),
      new THREE.Vector3(hb * 0.84, yBot + (yTop - yBot) * 0.48, z),
      new THREE.Vector3(hb, yTop, z),
    ];
    const ribCurve = new THREE.CatmullRomCurve3(ribPts);
    const ribMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 14, 0.022, 6, false)), skiffTrimMat);
    dockSkiff.add(ribMesh);
  });
  for (let fi = -2; fi <= 2; fi++) {
    const fLen = 1.92 - Math.abs(fi) * 0.24;
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.028, fLen)), darkOakMat);
    plank.position.set(fi * 0.14, 0.08, -0.14);
    dockSkiff.add(plank);
  }

  // 5) 船内两道横贯坐板（Thwarts）与铁角码 + 船首系缆铁环 + 平放舱内的木桨
  [
    { u: 0.28, z: -0.54 },
    { u: 0.58, z: 0.34 },
  ].forEach(({ u, z }) => {
    const spanW = skiffHalfBeam(u) * 1.84;
    const thY = skiffSheerY(u) - 0.10;
    const thwart = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW, 0.052, 0.26)), skiffTrimMat);
    thwart.position.set(0, thY, z);
    dockSkiff.add(thwart);
    for (const s of [-1, 1]) {
      const knee = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.09, 0.08)), wroughtIronMat);
      knee.position.set(s * (spanW * 0.5 - 0.02), thY - 0.03, z);
      dockSkiff.add(knee);
    }
  });
  const bowIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.02, 6, 12)), wroughtIronMat);
  bowIron.position.set(0, 0.44, 1.56);
  const oarShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 2.05, 8)), skiffTrimMat);
  oarShaft.rotation.set(Math.PI * 0.5, 0, 0.08);
  oarShaft.position.set(0.20, 0.35, -0.08);
  const oarBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.022, 0.54)), skiffTrimMat);
  oarBlade.position.set(0.28, 0.35, -1.04);
  oarBlade.rotation.y = -0.08;
  dockSkiff.add(bowIron, oarShaft, oarBlade);
  group.add(dockSkiff);

  // 连接西岸系缆铁环与逃生木舟船首的自然垂坠粗麻系缆绳
  const skiffBowWorld = new THREE.Vector3(-1.98, -0.69, -3.93);
  const tetherMid = mooringAnchorW2.clone().lerp(skiffBowWorld, 0.5);
  tetherMid.y -= 0.38;
  const tetherCurve = new THREE.QuadraticBezierCurve3(mooringAnchorW2, tetherMid, skiffBowWorld);
  const tetherRope = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tetherCurve, 18, 0.032, 6, false)), wetRopeMat);
  const looseEnd = new THREE.Vector3(-4.1, -1.18, -2.35);
  const looseMid = mooringAnchorW1.clone().lerp(looseEnd, 0.5);
  looseMid.x += 0.25;
  looseMid.y -= 0.22;
  const looseChain = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(mooringAnchorW1, looseMid, looseEnd), 12, 0.025, 6, false)),
    rustedIronMat
  );
  group.add(tetherRope, looseChain);

  // 暗河水体（H.createWaterPlane · 调和幽蓝冷调、消除塑料高光与 z=-6..-11 硬截缝）
  const water = H.createWaterPlane(tracker, {
    width: 10.6,
    depth: 19.6,
    deepColor: 0x061936,
    shallowColor: 0x0d457c,
    moonPath: false,
  });
  water.mesh.position.set(0.3, -1.16, -1.8);
  if (water.mesh.material && typeof water.mesh.material.fragmentShader === 'string') {
    water.mesh.material.depthWrite = false;
    water.mesh.material.fragmentShader = water.mesh.material.fragmentShader
      // 取消暗河远端洞口处的虚假岸边暗带
      .replace(
        'float distZFar = mix(999.0, (1.0 - vUv.y) * uSize.y, farBankWeight);',
        'float distZFar = 999.0;'
      )
      // 柔和地底暗河水面高光与焦散，杜绝塑料奶牛斑反光
      .replace(
        'waterBody += tunedShallow * caustic * (1.0 - depthMix * 0.62) * (0.10 + 0.14 * uSun);',
        'waterBody += tunedShallow * caustic * (1.0 - depthMix * 0.62) * (0.055 + 0.045 * uSun);'
      )
      .replace(
        'float specBroad = pow(max(dot(N, H), 0.0), 26.0) * 0.26;\n          float specCrisp = pow(max(dot(N, H), 0.0), 135.0) * 0.95;',
        'float specBroad = pow(max(dot(N, H), 0.0), 22.0) * 0.14;\n          float specCrisp = pow(max(dot(N, H), 0.0), 96.0) * 0.26;'
      )
      // 与 far.js 远河延展带在 z = -6.2 .. -11.4 区间柔和交叉羽化，零硬边接缝
      .replace(
        'gl_FragColor = vec4(col, alpha);',
        'float zFadeFar = smoothstep(-11.4, -6.2, vWorldPos.z);\n          gl_FragColor = vec4(col, alpha * zFadeFar);'
      );
    water.mesh.material.needsUpdate = true;
  }
  group.add(water.mesh);

  // 沉没于河底的巨大维斯特利亚古家族青铜浮雕徽章（精准对齐投石落点）
  const crestTex = createCrestTextures(THREE, tracker);
  const sunkenCrestGroup = new THREE.Group();
  sunkenCrestGroup.position.set(0.3, -2.14, -2.2);
  const crestBaseRing = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.55, 2.72, 0.18, 36)),
    darkRockMat
  );
  const crestMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestTex.map,
    emissiveMap: crestTex.emissiveMap,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.22,
    roughness: 0.42,
    metalness: 0.72,
  }));
  const crestDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.38, 2.38, 0.14, 36)), crestMat);
  crestDisc.position.y = 0.08;
  const crestOuterRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.42, 0.11, 10, 36)), bronzeGoldMat);
  crestOuterRim.rotation.x = Math.PI * 0.5;
  crestOuterRim.position.y = 0.14;
  sunkenCrestGroup.add(crestBaseRing, crestDisc, crestOuterRim);
  group.add(sunkenCrestGroup);

  // 通用连续一体倒角石拱券构建器（实心 ExtrudeGeometry 拱肋 + 立体锁心石 + 起拱挑托，零 0.92 断开积木块）
  const unitStoneGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
  const buildVoussoirArch = ({
    parent = group,
    x = 0,
    y = 0,
    z = 0,
    radius = 1.8,
    scaleY = 1.0,
    rotY = 0,
    blockRadial = 0.44,
    blockDepth = 0.78,
    matA = archStoneMat,
    keystoneMat = trimStoneMat,
  }) => {
    const ag = new THREE.Group();
    ag.position.set(x, y, z);
    ag.rotation.y = rotY;

    const rInner = Math.max(0.4, radius - blockRadial * 0.45);
    const rOuter = radius + blockRadial * 0.55;
    const segs = 26;
    const archBand = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI;
      const px = Math.cos(a) * rOuter;
      const py = Math.sin(a) * rOuter * scaleY;
      if (i === 0) archBand.moveTo(px, py);
      else archBand.lineTo(px, py);
    }
    for (let i = segs; i >= 0; i--) {
      const a = (i / segs) * Math.PI;
      archBand.lineTo(Math.cos(a) * rInner, Math.sin(a) * rInner * scaleY);
    }
    archBand.closePath();

    const bandGeo = tracker.geo(new THREE.ExtrudeGeometry(archBand, {
      depth: blockDepth,
      bevelEnabled: true,
      bevelThickness: Math.min(0.045, blockDepth * 0.08),
      bevelSize: Math.min(0.04, blockRadial * 0.1),
      bevelSegments: 2,
    }));
    bandGeo.translate(0, 0, -blockDepth * 0.5);
    const bandMesh = new THREE.Mesh(bandGeo, matA);
    ag.add(bandMesh);

    // 居中一体雕石锁心石（Keystone）
    const keystone = new THREE.Mesh(unitStoneGeo, keystoneMat);
    keystone.position.set(0, radius * scaleY + blockRadial * 0.06, 0);
    keystone.scale.set(blockRadial * 0.88, blockRadial * 1.24, blockDepth * 1.14);
    ag.add(keystone);

    // 两侧厚重起拱挑石托（Impost blocks）
    [-radius, radius].forEach((ix) => {
      const imp = new THREE.Mesh(unitStoneGeo, keystoneMat);
      imp.position.set(ix, -0.06, 0);
      imp.scale.set(blockRadial * 1.25, 0.24, blockDepth * 1.16);
      ag.add(imp);
    });
    parent.add(ag);
    return ag;
  };

  // 1.3 潮湿冷青石哥特拱桥（单一主体 H.createArchedBridge + 现场重涂湿青石与古青铜饰边，彻底清除穿模黑砖/铁杆/双墩）
  const bridgeLen = 9.2;
  const bridgeWid = 3.5;
  const bridgeArchH = 0.24;
  const bridgeY = -0.18;
  const bridge = H.createArchedBridge(tracker, {
    length: bridgeLen,
    width: bridgeWid,
    archHeight: bridgeArchH,
    style: 'stone',
  });
  bridge.position.set(0.3, bridgeY, 0.2);

  // P1-8：将公园白大理石重涂为潮湿凿刻冷青石（0x4e6078 / 0x3d4d63）并赋予微湿反光
  const bridgeBalusterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x44566e,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    ...(archStoneRough ? { roughnessMap: archStoneRough } : {}),
    roughness: 0.34,
    metalness: 0.22,
  }));
  bridge.children.forEach((ch, idx) => {
    if (!ch || !ch.material) return;
    if (ch.isInstancedMesh) {
      ch.material = bridgeBalusterMat;
      return;
    }
    if (idx === 0) {
      // 桥面湿润冷青石板
      ch.material.color.setHex(0x465872);
      ch.material.roughness = 0.34;
      ch.material.metalness = 0.18;
    } else if (idx === 1) {
      // 桥腹与侧壁深冷青石
      ch.material.color.setHex(0x3d4d63);
      ch.material.roughness = 0.38;
      ch.material.metalness = 0.16;
    } else {
      // 栏板、楔形拱石与四角桥墩冷青石雕线
      ch.material.color.setHex(0x4e6078);
      ch.material.roughness = 0.32;
      ch.material.metalness = 0.20;
    }
    ch.material.needsUpdate = true;
  });
  group.add(bridge);

  // 桥基水下延伸石脚（与桥腹侧壁无缝衔接直抵河床，杜绝桥脚悬水）+ 桥端微斜平顺石门槛
  const bridgeFootingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x36465c,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.7, 0.7) } : {}),
    roughness: 0.34,
    metalness: 0.18,
  }));
  [[-3.88, -4.36], [4.48, 4.96]].forEach(([fx, tx]) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 1.44, bridgeWid + 0.02)), bridgeFootingMat);
    foot.position.set(fx, -1.48, 0.2);
    const thresh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.12, bridgeWid - 0.08)), bridgeFootingMat);
    thresh.position.set(tx, -0.055, 0.2);
    group.add(foot, thresh);
  });

  // 桥栏古青铜装饰压条、四角石墩颈环与拱心青铜徽扣（100% 贴合轮廓，零穿刺立柱）
  const halfBridgeL = bridgeLen * 0.5;
  const railZOff = bridgeWid * 0.5 - 0.14;
  for (const side of [-1, 1]) {
    const rz = 0.2 + side * railZOff;
    const railPts = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const rx = 0.3 + (t - 0.5) * (bridgeLen - 0.56);
      const ry = bridgeY + Math.sin(t * Math.PI) * bridgeArchH + 1.045;
      railPts.push(new THREE.Vector3(rx, ry, rz));
    }
    const bronzeRailTrim = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 24, 0.022, 6, false)),
      bronzeGoldMat
    );
    group.add(bronzeRailTrim);

    // 四角桥头石墩球饰颈部古青铜束环
    for (const sx of [-1, 1]) {
      const nx = 0.3 + sx * (halfBridgeL - 0.08);
      const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.022, 8, 18)), bronzeGoldMat);
      neckRing.rotation.x = Math.PI * 0.5;
      neckRing.position.set(nx, bridgeY + 1.22, rz);
      group.add(neckRing);
    }

    // 南北双侧桥拱锁心石青铜菱徽扣
    const keyBadge = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), bronzeGoldMat);
    keyBadge.scale.set(0.95, 1.35, 0.42);
    keyBadge.position.set(0.3, bridgeY + 0.26, 0.2 + side * (bridgeWid * 0.5 + 0.12));
    group.add(keyBadge);
  }

  // 1.4 绵延 42 米的哥特拱肋岩洞后壁、穹顶与远景暗河水洞
  const backWallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(18.0, 8.8, 1.2)), rockWallMat);
  backWallL.position.set(-13.6, 3.8, -3.7);
  const backWallR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.6, 8.8, 1.2)), rockWallMat);
  backWallR.position.set(13.9, 3.8, -3.7);
  // 后壁近地湿润渗水石勒脚
  const wallPlinthL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.8, 0.72, 1.48)), wetQuayStoneMat);
  wallPlinthL.position.set(-13.6, 0.36, -3.6);
  const wallPlinthR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.4, 0.72, 1.48)), wetQuayStoneMat);
  wallPlinthR.position.set(13.9, 0.36, -3.6);
  group.add(backWallL, backWallR, wallPlinthL, wallPlinthR);

  // 暗河后景深邃水洞侧壁与远景端岩壁（构成宏大纵深第三层）
  const cavernWallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.2, 9.2, 9.2)), darkRockMat);
  cavernWallL.position.set(-5.05, 3.6, -7.8);
  const cavernWallR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.2, 9.2, 9.2)), darkRockMat);
  cavernWallR.position.set(5.65, 3.6, -7.8);
  const cavernBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(12.2, 9.2, 1.2)), darkRockMat);
  cavernBack.position.set(0.3, 3.6, -12.1);
  group.add(cavernWallL, cavernWallR, cavernBack);

  // （暗河洞口统一由 near.js 单体连续倒角哥特石拱 riverMouthArch 框景，零 z=-4.2/-7.4/-10.4 积木叠拱穿模）

  // 地下弧形穹顶天花（保留原几何由 far.js 可逆替换高挑两翼拱顶与中央冰穹）
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(7.2, 7.2, 44.5, 22, 1, true, 0, Math.PI));
  vaultGeo.rotateZ(Math.PI * 0.5);
  vaultGeo.rotateX(-Math.PI * 0.5);
  const vaultRoof = new THREE.Mesh(vaultGeo, vaultRockMat);
  vaultRoof.position.set(0, 2.35, 0.3);
  vaultRoof.scale.set(1, 0.82, 0.78);
  group.add(vaultRoof);

  // 两翼高拱顶纵向石脊肋（仅置于东西两翼 x ∈ [-20.5, -5.0] 与 [+5.0, +20.5]，中央暗河上空 100% 留空！）
  const wingRidgeGeo = tracker.geo(new THREE.BoxGeometry(15.5, 0.34, 0.44));
  const wingRidgeL = new THREE.Mesh(wingRidgeGeo, archStoneMat);
  wingRidgeL.position.set(-12.75, 8.82, 0.35);
  const wingRidgeR = new THREE.Mesh(wingRidgeGeo, archStoneMat);
  wingRidgeR.position.set(12.75, 8.82, 0.35);
  group.add(wingRidgeL, wingRidgeR);

  // 8 座实心后壁哥特束柱扶壁墩（彻底移除 x=0.0 铡刀中拱！所有起拱石肋严格从后壁柱头向上贴合两翼穹顶且 z <= 1.85）
  const archXPositions = [-18.0, -13.5, -9.0, -4.5, 4.5, 9.0, 13.5, 18.0];
  const pilasterGeo = tracker.geo(new THREE.BoxGeometry(0.84, 5.55, 0.92));
  const pilShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 5.4, 8));
  const plinthGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.48, 1.22));

  // 预建单道由后壁柱头 (y=5.45, z=-3.02) 贴合两翼高拱顶升起至 (y=8.82, z=+1.75) 的连续实心石肋
  const wingVaultRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 5.45, -3.02),
    new THREE.Vector3(0, 7.15, -2.55),
    new THREE.Vector3(0, 8.38, -1.35),
    new THREE.Vector3(0, 8.88, 0.35),
    new THREE.Vector3(0, 8.78, 1.75),
  ]);
  const wingVaultRibGeo = tracker.geo(new THREE.TubeGeometry(wingVaultRibCurve, 22, 0.22, 8, false));

  archXPositions.forEach((ax, idx) => {
    // 贴合后壁扶壁柱头并顺高拱顶延伸的实心哥特肋拱（仅两翼外侧 6 根与河口柱侧起拱，绝不前垂至镜头前）
    const ribMesh = new THREE.Mesh(wingVaultRibGeo, archStoneMat);
    ribMesh.position.set(ax, 0, 0);
    group.add(ribMesh);

    // 仅在东西两翼实心后墙区间添加贴顶高拱斜撑肋（彻底跳过中央暗河跨度 [-4.5, +4.5]！）
    if (idx < archXPositions.length - 1) {
      const nextAx = archXPositions[idx + 1];
      const crossesRiver = ax < 0 && nextAx > 0;
      if (!crossesRiver) {
        const midX = (ax + nextAx) * 0.5;
        [-0.56, 0.56].forEach((rz) => {
          const diagRib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 0.16, 0.18)), voussoirAltMat);
          diagRib.position.set(midX, 8.28, -1.85);
          diagRib.rotation.set(0.36, rz, 0);
          group.add(diagRib);
        });
      }
    }

    // 后壁哥特束柱扶壁墩（阶梯湿石柱础 + 主墩身 + 双侧半圆附柱 + 多层柱头托座）
    const pil = new THREE.Mesh(pilasterGeo, archStoneMat);
    pil.position.set(ax, 2.78, -3.1);
    const pl = new THREE.Mesh(plinthGeo, wetQuayStoneMat);
    pl.position.set(ax, 0.24, -3.02);
    const plMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.0, 0.22, 1.06)), trimStoneMat);
    plMid.position.set(ax, 0.58, -3.04);
    const shaftL = new THREE.Mesh(pilShaftGeo, trimStoneMat);
    shaftL.position.set(ax - 0.44, 2.86, -2.74);
    const shaftR = new THREE.Mesh(pilShaftGeo, trimStoneMat);
    shaftR.position.set(ax + 0.44, 2.86, -2.74);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.36, 1.18)), trimStoneMat);
    cap.position.set(ax, 5.45, -3.02);
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.32, 0.96)), wetQuayStoneMat);
    corbel.position.set(ax, 5.14, -2.96);
    group.add(pil, pl, plMid, shaftL, shaftR, cap, corbel);
  });

  // 1.5 左侧出口实体（cellar · x = -16.8）：旋转移开的暗砖石阶入口、齿轮链条暗扣与立体石拱券
  const cellarExitGroup = new THREE.Group();
  cellarExitGroup.position.set(-18.6, 0, 0.2);
  // 门洞石拱框 + 密集楔形拱石
  const leftFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.7, 4.6, 0.75)), archStoneMat);
  leftFrameL.position.set(0.2, 2.3, -1.65);
  const leftFrameR = leftFrameL.clone();
  leftFrameR.position.z = 1.65;
  buildVoussoirArch({
    parent: cellarExitGroup,
    x: 0.24,
    y: 4.35,
    z: 0,
    radius: 1.72,
    scaleY: 1.0,
    rotY: Math.PI * 0.5,
    count: 13,
    blockRadial: 0.44,
    blockDepth: 0.78,
  });
  const leftArchTop = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.72, 0.36, 10, 20, Math.PI)),
    archStoneMat
  );
  leftArchTop.rotation.y = Math.PI * 0.5;
  leftArchTop.position.set(0.2, 4.35, 0);
  const leftBackHollow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.5, 5.8, 4.6)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x0b0f19 }))
  );
  leftBackHollow.position.set(-2.35, 2.7, 0);
  cellarExitGroup.add(leftFrameL, leftFrameR, leftArchTop, leftBackHollow);

  // 向酒窖延伸的 8 级凿石阶梯 + 顶部暖黄透光微晕
  for (let i = 0; i < 8; i++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.26, 2.65)), trimStoneMat);
    step.position.set(-0.2 - i * 0.26, 0.14 + i * 0.24, 0);
    cellarExitGroup.add(step);
  }
  const cellarGlow = new THREE.PointLight(0xf6c478, 1.35, 9, 1.7);
  cellarGlow.position.set(-1.3, 3.2, 0);
  cellarExitGroup.add(cellarGlow);

  // 旋转半移开的厚重暗砖石门扉（斜开 34°）
  const pivotStoneDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 4.1, 2.2)), rockWallMat);
  pivotStoneDoor.position.set(0.55, 2.05, -1.35);
  pivotStoneDoor.rotation.y = 0.58;
  // 门扉背面锻铁箍带
  for (const hy of [0.9, 2.05, 3.2]) {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.12, 2.24)), wroughtIronMat);
    band.position.set(0.55, hy, -1.35);
    band.rotation.y = 0.58;
    cellarExitGroup.add(band);
  }
  cellarExitGroup.add(pivotStoneDoor);

  // 齿轮链条暗扣机关（大小咬合齿轮 + 垂挂铁链环）
  const gearMain = new THREE.Group();
  gearMain.position.set(0.58, 3.55, 1.48);
  const gearWheel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 16)), wroughtIronMat);
  gearWheel.rotation.z = Math.PI * 0.5;
  gearMain.add(gearWheel);
  for (let t = 0; t < 10; t++) {
    const a = (t / 10) * Math.PI * 2;
    const tooth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.14, 0.16)), wroughtIronMat);
    tooth.position.set(0, Math.cos(a) * 0.56, Math.sin(a) * 0.56);
    tooth.rotation.x = a;
    gearMain.add(tooth);
  }
  const gearSub = new THREE.Group();
  gearSub.position.set(0.58, 2.75, 1.52);
  const gearSubWheel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 12)), bronzeGoldMat);
  gearSubWheel.rotation.z = Math.PI * 0.5;
  gearSub.add(gearSubWheel);
  cellarExitGroup.add(gearMain, gearSub);

  // 垂落粗铁链（9 环）
  for (let c = 0; c < 9; c++) {
    const link = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.028, 6, 12)), wroughtIronMat);
    link.position.set(0.58, 2.4 - c * 0.19, 1.74);
    link.rotation.y = (c % 2) * Math.PI * 0.5;
    cellarExitGroup.add(link);
  }
  group.add(cellarExitGroup);

  // 1.6 右侧出口实体（manor_escape_night · x = 16.8）：锈蚀哥特铁栅逃生门 + 蓝白风雪丁达尔体积光柱
  const escapeGateGroup = new THREE.Group();
  escapeGateGroup.position.set(18.6, 0, 0.2);

  // 哥特厚重石门框 + 立体楔形石拱券（Voussoirs）
  const rFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 4.9, 0.76)), archStoneMat);
  rFrameL.position.set(-0.2, 2.45, -1.85);
  const rFrameR = rFrameL.clone();
  rFrameR.position.z = 1.85;
  const rArch = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.9, 0.32, 10, 22, Math.PI)),
    archStoneMat
  );
  rArch.rotation.y = Math.PI * 0.5;
  rArch.position.set(-0.2, 4.65, 0);
  escapeGateGroup.add(rFrameL, rFrameR, rArch);
  buildVoussoirArch({
    parent: escapeGateGroup,
    x: -0.26,
    y: 4.65,
    z: 0,
    radius: 1.92,
    scaleY: 1.0,
    rotY: Math.PI * 0.5,
    count: 15,
    blockRadial: 0.46,
    blockDepth: 0.82,
  });

  // 门外冷冽雪夜背景透光面
  const snowNightBackMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbce6ff,
    transparent: true,
    opacity: 0.72,
  }));
  const snowBackPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.7, 5.8)), snowNightBackMat);
  snowBackPlane.rotation.y = -Math.PI * 0.5;
  snowBackPlane.position.set(0.65, 2.85, 0);
  escapeGateGroup.add(snowBackPlane);

  // 门外透过铁栅隐约可见的夜雪松林剪影（使用羽状叶卡告别低模圆锥）
  const pineCardTex = typeof worldTex?.foliageCluster === 'function' ? worldTex.foliageCluster('snowPine') : null;
  const outerPineMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: pineCardTex || null,
    color: 0x26446b,
    transparent: true,
    alphaTest: pineCardTex ? 0.28 : 0.0,
    opacity: 0.82,
    side: THREE.DoubleSide,
  }));
  [[-0.85, 1.0], [0.78, 0.88]].forEach(([pz, sc]) => {
    const trunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06 * sc, 0.11 * sc, 3.6 * sc, 6)), darkRockMat);
    trunk.position.set(0.48, 1.8 * sc, pz);
    escapeGateGroup.add(trunk);
    for (let t = 0; t < 4; t++) {
      const bough = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry((1.9 - t * 0.28) * sc, (1.15 - t * 0.08) * sc)), outerPineMat);
      bough.rotation.y = -Math.PI * 0.5 + (t % 2 === 0 ? 0.18 : -0.18);
      bough.position.set(0.45, (1.35 + t * 0.72) * sc, pz);
      escapeGateGroup.add(bough);
    }
  });

  // 锈蚀哥特铁栅双扇逃生门（右扇微启透出逃生缝隙）
  const buildIronGateLeaf = (isOpen) => {
    const leaf = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const bz = -0.76 + i * 0.38;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, 4.5, 8)), rustedIronMat);
      bar.position.set(0, 2.25, bz);
      const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.068, 0.28, 6)), rustedIronMat);
      spear.position.set(0, 4.62, bz);
      leaf.add(bar, spear);
    }
    [0.55, 2.15, 3.85].forEach((hy) => {
      const cross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.14, 1.66)), rustedIronMat);
      cross.position.set(0, hy, 0);
      leaf.add(cross);
    });
    // 哥特铁艺圆饰
    const ringOrn = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.035, 6, 16)), rustedIronMat);
    ringOrn.rotation.y = Math.PI * 0.5;
    ringOrn.position.set(0, 3.0, 0);
    leaf.add(ringOrn);
    if (isOpen) leaf.rotation.y = -0.44;
    return leaf;
  };
  const gateLeafA = buildIronGateLeaf(false);
  gateLeafA.position.set(-0.15, 0, -0.88);
  const gateLeafB = buildIronGateLeaf(true);
  gateLeafB.position.set(-0.35, 0, 0.92);
  escapeGateGroup.add(gateLeafA, gateLeafB);

  // 栅缝外斜射进暗道的凛冽蓝白风雪丁达尔体积光柱（双束叠加更有层次）
  const snowShaftMain = H.createVolumetricShaft(tracker, {
    topR: 0.72,
    botR: 2.85,
    height: 11.5,
    color: 0xcbeeff,
    opacity: 0.29,
  });
  snowShaftMain.mesh.position.set(-3.1, 2.5, 0.05);
  snowShaftMain.mesh.rotation.set(0.06, 0, -0.88);
  escapeGateGroup.add(snowShaftMain.mesh);

  const snowShaftSub = H.createVolumetricShaft(tracker, {
    topR: 0.45,
    botR: 1.9,
    height: 9.2,
    color: 0x93c5fd,
    opacity: 0.21,
  });
  snowShaftSub.mesh.position.set(-2.3, 1.85, 0.58);
  snowShaftSub.mesh.rotation.set(-0.12, 0, -0.78);
  escapeGateGroup.add(snowShaftSub.mesh);

  const gateSnowLight = new THREE.PointLight(0xbae6fd, 3.8, 16, 1.45);
  gateSnowLight.position.set(-0.6, 3.1, 0.15);
  escapeGateGroup.add(gateSnowLight);
  group.add(escapeGateGroup);

  // 1.7 通过 H.buildPortalsFromMeta 构建权威双出口与精准返回出生点
  const portalOverrides = {
    cellar: { x: -16.8, z: 0.2, spawnX: -14.6, spawnZ: 0.5, color: 0x93c5fd, radius: 2.2 },
    manor_escape_night: { x: 16.8, z: 0.2, spawnX: 14.6, spawnZ: 0.5, color: 0xbae6fd, radius: 2.2 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );

  // =========================================================================
  // PASS 2 · 再精细化：钟乳石群、荧光苔藓、幽蓝魔晶簇、6座魔导壁炬、石碑与补给箱
  // =========================================================================

  // 2.1 InstancedMesh：有机车床雕刻滴水钟乳石与石笋（100% 锚定真实拱顶与外角，绝不悬空、绝不刺穿中央桥梁视野）
  const stalGeo = createSculptedStalactiteGeo(THREE, tracker);
  const stalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x2c3b54,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.7, 0.7) } : {}),
    roughness: 0.28,
    metalness: 0.2,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
  }));
  const wetTipMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbbeeff,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.35,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));

  // 真实两翼高拱顶天花曲面（与 far.js vaultWingL/R: y0=6.35, z0=0.35, rz=5.304, ry=2.584 精确对齐）
  const getWingVaultCeilingY = (z) => {
    const nz = Math.min(0.96, Math.abs(z - 0.35) / 5.304);
    return 6.35 + 2.584 * Math.sqrt(Math.max(0.05, 1 - nz * nz));
  };
  // 真实河口哥特主拱内缘曲线（与 near.js riverMouthArch: cx=0.3, y=-0.25, w=10.4, h=11.2, fw=0.56 对齐）
  const getMouthArchInnerY = (x) => {
    const frac = Math.min(0.96, Math.abs(x - 0.3) / 5.2);
    const u = Math.sqrt(Math.max(0, 1 - frac));
    const ySpring = 6.694;
    const yCtrl = ySpring + 3.612 * 0.62;
    const yApex = 10.306;
    const om = 1 - u;
    return om * om * ySpring + 2 * om * u * yCtrl + u * u * yApex;
  };

  const stalCount = 46;
  const stalInst = new THREE.InstancedMesh(stalGeo, stalMat, stalCount);
  const dummy = new THREE.Object3D();
  const dripTips = [];
  for (let i = 0; i < stalCount; i++) {
    const isStalagmite = i >= 36;
    const sideSign = i % 2 === 0 ? -1 : 1;
    const scR = 0.52 + rng() * 0.72;
    const scH = 0.55 + rng() * 0.85;
    if (isStalagmite) {
      // 严禁落入中央河道与镜头正中 x ∈ [-7.8, +7.8]！仅点缀极外侧角落 |x| ∈ [8.4, 17.6]
      const sx = sideSign * (8.4 + rng() * 9.2);
      const sz = rng() > 0.5 ? (-3.02 + rng() * 0.24) : (3.42 + rng() * 0.55);
      // 翻转钟乳模型使扩口根裙深埋地底 (-0.08)，尖端自然朝上
      dummy.position.set(sx, -0.08, sz);
      dummy.rotation.set(Math.PI + (rng() - 0.5) * 0.08, rng() * Math.PI * 2, (rng() - 0.5) * 0.08);
    } else {
      // 仅紧贴左右两翼真实石拱天花（|x| ∈ [6.0, 18.2], z ∈ [-3.0, +1.5]），彻底告别中跨高穹下 4m 悬空！
      const sx = sideSign * (6.0 + rng() * 12.2);
      const sz = -3.0 + rng() * 4.5;
      const ceilY = getWingVaultCeilingY(sz);
      dummy.position.set(sx, ceilY + 0.16, sz);
      dummy.rotation.set((rng() - 0.5) * 0.06, rng() * Math.PI * 2, (rng() - 0.5) * 0.06);
      if (dripTips.length < 22 && Math.abs(sx) < 16.5) {
        dripTips.push({ x: sx, y: ceilY + 0.16 - 1.52 * scH, z: sz, isOverRiver: false });
      }
    }
    dummy.scale.set(scR, scH, scR);
    dummy.updateMatrix();
    stalInst.setMatrixAt(i, dummy.matrix);
  }
  stalInst.instanceMatrix.needsUpdate = true;
  group.add(stalInst);

  // 高精多节段钙华滴水钟乳（全部严格嵌入真实两翼拱顶或河口主拱内缘，零中跨浮空）
  const tipBeadGeo = tracker.geo(new THREE.SphereGeometry(0.052, 7, 6));
  const featuredDripCoords = [
    // 两翼真实拱顶滴水钟乳
    { x: -15.8, z: -2.45, sc: 0.92, mode: 'wing' },
    { x: -11.4, z: -2.15, sc: 1.02, mode: 'wing' },
    { x: -6.9,  z: -1.85, sc: 0.98, mode: 'wing' },
    { x: 6.9,   z: -1.95, sc: 0.96, mode: 'wing' },
    { x: 11.4,  z: -2.35, sc: 0.98, mode: 'wing' },
    { x: 15.6,  z: -2.05, sc: 0.90, mode: 'wing' },
    // 紧贴河口主拱内缘 (z = -3.85) 的 4 处暗河滴水主钟乳
    { x: -3.2,  z: -3.85, sc: 1.05, mode: 'arch' },
    { x: -1.5,  z: -3.85, sc: 1.08, mode: 'arch' },
    { x: 1.9,   z: -3.85, sc: 1.06, mode: 'arch' },
    { x: 3.6,   z: -3.85, sc: 1.02, mode: 'arch' },
  ];
  featuredDripCoords.forEach(({ x: dx, z: dz, sc, mode }) => {
    const anchorY = mode === 'arch' ? (getMouthArchInnerY(dx) + 0.16) : (getWingVaultCeilingY(dz) + 0.18);
    const fg = new THREE.Group();
    fg.position.set(dx, anchorY, dz);
    const body = new THREE.Mesh(stalGeo, stalMat);
    body.scale.set(0.86 * sc, 1.08 * sc, 0.86 * sc);
    const bead = new THREE.Mesh(tipBeadGeo, wetTipMat);
    bead.position.y = -1.66 * sc;
    bead.scale.set(0.85, 1.45, 0.85);
    fg.add(body, bead);
    group.add(fg);
    dripTips.push({ x: dx, y: anchorY - 1.66 * sc, z: dz, isOverRiver: mode === 'arch' });
  });

  // 暗河滴水落点微小循环涟漪环（精准位于 4 处真实河口主拱钟乳正下方水面）
  const dripRipples = [];
  const dripRippleGeo = tracker.geo(new THREE.RingGeometry(0.08, 0.16, 18));
  [[-3.2, -3.85], [-1.5, -3.85], [1.9, -3.85], [3.6, -3.85]].forEach(([rx, rz], ri) => {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const rMesh = new THREE.Mesh(dripRippleGeo, rMat);
    rMesh.rotation.x = -Math.PI * 0.5;
    rMesh.position.set(rx, -1.12, rz);
    group.add(rMesh);
    dripRipples.push({ mesh: rMesh, mat: rMat, phase: ri * 0.37 });
  });

  // 2.2 InstancedMesh：桥栏、驳岸水线与后壁砖缝青苔（保留供 near.js 可逆替换，严格避开 4 扇观河窗洞）
  const isInWindowOpening = (wx, wy) => {
    if (wy < 1.2) return false;
    return (
      (wx > -17.3 && wx < -14.2) ||
      (wx > -8.3 && wx < -5.2) ||
      (wx > 5.2 && wx < 8.3) ||
      (wx > 14.2 && wx < 17.3)
    );
  };
  const mossGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));
  const mossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22996e,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.52,
    roughness: 0.36,
    metalness: 0.12,
  }));
  const mossCount = 210;
  const mossInst = new THREE.InstancedMesh(mossGeo, mossMat, mossCount);
  const mCol = new THREE.Color();
  for (let i = 0; i < mossCount; i++) {
    let mx, my, mz;
    let isSeamMoss = false;
    if (i < 42) {
      const t = (i % 21) / 20;
      mx = -3.8 + t * 8.2 + (rng() - 0.5) * 0.22;
      const archY = Math.sin(t * Math.PI) * bridgeArchH + bridgeY;
      my = archY + 0.12 + rng() * 0.45;
      mz = (i < 21 ? -1.48 : 1.88) + (rng() - 0.5) * 0.14;
    } else if (i < 102) {
      const west = i < 72;
      mx = west ? (-4.32 + (rng() - 0.5) * 0.26) : (4.92 + (rng() - 0.5) * 0.26);
      my = -1.08 + rng() * 1.15;
      mz = -7.2 + rng() * 11.8;
    } else {
      isSeamMoss = true;
      const onLeft = i % 2 === 0;
      mx = onLeft ? (-17.8 + rng() * 12.6) : (5.8 + rng() * 12.2);
      const seamRow = Math.floor(rng() * 5);
      my = seamRow === 0 ? (0.04 + rng() * 0.14) : (0.55 + seamRow * 0.92 + (rng() - 0.5) * 0.18);
      if (isInWindowOpening(mx, my)) my = 0.22 + rng() * 0.72;
      mz = seamRow === 0 ? (-2.55 + (rng() - 0.5) * 0.3) : (-3.04 + (rng() - 0.5) * 0.12);
    }
    dummy.position.set(mx, my, mz);
    dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    const ms = isSeamMoss ? (0.48 + rng() * 0.95) : (0.62 + rng() * 1.18);
    dummy.scale.set(ms * (isSeamMoss ? 1.85 : 1.3), ms * 0.56, ms * 0.85);
    dummy.updateMatrix();
    mossInst.setMatrixAt(i, dummy.matrix);
    if (isSeamMoss) {
      mCol.setHex(rng() > 0.35 ? 0x1e6f4c : 0x2dd4bf);
    } else {
      mCol.setHex(rng() > 0.48 ? 0x38bdf8 : 0x16a34a);
    }
    mossInst.setColorAt(i, mCol);
  }
  mossInst.instanceMatrix.needsUpdate = true;
  if (mossInst.instanceColor) mossInst.instanceColor.needsUpdate = true;
  group.add(mossInst);

  // 后壁竖向渗水湿亮痕（严格落于实心石墙跨段或窗台下方，绝不悬空穿过 4 扇哥特窗洞！）
  const seepageMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x14263d,
    roughness: 0.08,
    metalness: 0.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.50,
  }));
  [
    { x: -19.1, h: 3.6, w: 0.46 },
    { x: -12.35, h: 3.8, w: 0.52 },
    { x: 11.75, h: 3.5, w: 0.48 },
    { x: 19.1, h: 3.4, w: 0.44 },
    // 观河透窗窗台下方实心石勒脚渗水痕（严控高度 y <= 1.15 < yBot）
    { x: -6.75, h: 0.98, w: 0.56 },
    { x: 6.75, h: 0.98, w: 0.56 },
  ].forEach(({ x: sx, h: streakH, w: streakW }) => {
    const streak = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(streakW, streakH)), seepageMat);
    streak.position.set(sx, streakH * 0.5 + 0.12, -3.07);
    group.add(streak);
  });

  // 2.3 岩壁与驳岸岩缝镶嵌的自发光幽蓝魔晶簇（彻底清除窗洞内悬空晶簇 + 为前景/地面晶簇加配寒岩基裙）
  const frostRockSkirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x25354c,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
    roughness: 0.74,
    metalness: 0.10,
    flatShading: true,
  }));
  const skirtRockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.46, 0));

  const crystalSpecs = [
    [-16.2, -0.02, -2.96, 0.88, 0x38bdf8, 0x0284c7, 0.12, 0.15, true],
    [-12.1, -0.02, -2.94, 1.00, 0x7dd3fc, 0x0284c7, 0.08, -0.1, true],
    [-8.4,  -0.02, -2.94, 0.84, 0x38bdf8, 0x0369a1, 0.14, 0.18, true],
    [-4.85, -0.55, -4.45, 1.12, 0x67e8f9, 0x0284c7, 0.24, -0.35, true],
    [-4.9,  -0.42, -3.3,  1.14, 0x38bdf8, 0x0284c7, 0.25, -0.35, true],
    [-4.6,  -0.8,  -6.4,  1.28, 0x7dd3fc, 0x0284c7, 0.22, -0.4, false],
    [5.1,   -0.7,  -6.1,  1.22, 0x67e8f9, 0x0369a1, 0.24, 0.42, false],
    [5.45,  -0.55, -4.45, 1.08, 0x67e8f9, 0x0284c7, 0.22, 0.36, true],
    [5.2,   -0.38, -3.2,  1.08, 0x38bdf8, 0x0284c7, 0.18, 0.35, true],
    [7.2,   -0.02, -2.96, 0.90, 0x7dd3fc, 0x0284c7, 0.1, -0.15, true],
    [11.4,  2.85,  -3.08, 0.78, 0x67e8f9, 0x0284c7, 0.74, -0.18, false],
    [12.3,  -0.02, -2.94, 1.02, 0x38bdf8, 0x0369a1, 0.12, 0.14, true],
    [15.4,  -0.02, -2.96, 0.88, 0xbae6fd, 0x0284c7, 0.08, -0.2, true],
    // 前景南侧自然嵌于石缝外沿，配寒岩碎石座裙（不再直刺平灰路缘石！）
    [-13.4, -0.06, 3.36,  0.84, 0x38bdf8, 0x0284c7, -0.16, 0.12, true],
    [-5.18, -0.42, 3.58,  0.98, 0x67e8f9, 0x0369a1, -0.20, -0.24, true],
    [5.78,  -0.40, 3.58,  0.94, 0x38bdf8, 0x0284c7, -0.20, 0.25, true],
    [13.2,  -0.06, 3.36,  0.82, 0x7dd3fc, 0x0284c7, -0.14, -0.15, true],
    [0.3,   -0.9,  -9.8,  1.42, 0x67e8f9, 0x0284c7, 0.12, 0.0, false],
  ];
  const crystals = [];
  crystalSpecs.forEach(([cx, cy, cz, sc, col, em, rx, rz, withSkirt], idx) => {
    const cr = H.createCrystalCluster(tracker, { scale: sc, color: col, emissive: em });
    cr.group.position.set(cx, cy, cz);
    cr.group.rotation.set(rx, idx * 0.9, rz);
    if (withSkirt) {
      for (let sk = 0; sk < 3; sk++) {
        const a = (sk / 3) * Math.PI * 2 + idx * 0.6;
        const rk = new THREE.Mesh(skirtRockGeo, frostRockSkirtMat);
        rk.position.set(Math.cos(a) * 0.34 * sc, 0.06 * sc, Math.sin(a) * 0.32 * sc);
        rk.rotation.set(sk * 0.7, a, 0.3);
        rk.scale.set((0.85 + sk * 0.18) * sc, (0.34 + (sk % 2) * 0.14) * sc, (0.78 + sk * 0.14) * sc);
        cr.group.add(rk);
      }
    }
    group.add(cr.group);
    crystals.push({ mat: cr.mat, phase: idx * 0.73 });
  });

  // 2.4 6 座冷蓝魔导壁炬（沿后壁等距安装：x = -13.5, -8.5, -3.5, 3.5, 8.5, 13.5）
  const torchXs = [-13.5, -8.5, -3.5, 3.5, 8.5, 13.5];
  const torches = [];
  const glowDiscShared = worldTex.glowDisc();

  torchXs.forEach((tx, idx) => {
    const tg = new THREE.Group();
    const isBridgeSide = Math.abs(tx) < 4.0;
    const tz = isBridgeSide ? -2.35 : -2.92;
    tg.position.set(tx, 0, tz);

    if (isBridgeSide) {
      // 暗河段壁炬采用精雕八角湿石柱墩 + 四向锻铁卷草托臂与护笼底座
      const basePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.38, 0.42, 8)), wetQuayStoneMat);
      basePlinth.position.set(0, 0.05, 0);
      const pillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.26, 2.55, 8)), archStoneMat);
      pillar.position.set(0, 1.25, 0);
      const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.048, 8, 16)), bronzeGoldMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(0, 2.42, 0);
      tg.add(basePlinth, pillar, collar);
      for (let c = 0; c < 4; c++) {
        const ca = (c / 4) * Math.PI * 2;
        const cScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.022, 6, 12, Math.PI * 1.25)), wroughtIronMat);
        cScroll.position.set(Math.cos(ca) * 0.24, 2.38, Math.sin(ca) * 0.24);
        cScroll.rotation.y = -ca;
        tg.add(cScroll);
      }
    } else {
      // 哥特锻铁壁挂火把架：尖顶盾形铆钉背板 + S形锻铁卷草悬臂 + 斜撑 + 底部锥饰
      const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.88, 0.1)), wroughtIronMat);
      plate.position.set(0, 2.52, -0.18);
      const plateTopTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.34, 4)), wroughtIronMat);
      plateTopTip.rotation.y = Math.PI * 0.25;
      plateTopTip.position.set(0, 3.12, -0.18);
      const plateBotTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.28, 4)), wroughtIronMat);
      plateBotTip.rotation.set(Math.PI, Math.PI * 0.25, 0);
      plateBotTip.position.set(0, 1.94, -0.18);
      const emblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), bronzeGoldMat);
      emblem.position.set(0, 2.74, -0.11);
      // 4 颗背板锻铁铆钉
      [[-0.15, 2.86], [0.15, 2.86], [-0.15, 2.18], [0.15, 2.18]].forEach(([rx, ry]) => {
        const rv = new THREE.Mesh(ringBoltGeo, bronzeGoldMat);
        rv.position.set(rx, ry, -0.12);
        tg.add(rv);
      });
      // S 形弧线悬臂主杆 + 下方涡卷斜撑 + 底部垂坠锥尖
      const bracketCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.12, -0.14),
        new THREE.Vector3(0, 2.28, 0.04),
        new THREE.Vector3(0, 2.48, 0.16),
        new THREE.Vector3(0, 2.54, 0.22),
      ]);
      const armCurve = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bracketCurve, 14, 0.036, 6, false)), wroughtIronMat);
      const brace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.56, 6)), wroughtIronMat);
      brace.rotation.x = Math.PI * 0.34;
      brace.position.set(0, 2.34, 0.04);
      const vineScrollA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.022, 6, 14, Math.PI * 1.45)), wroughtIronMat);
      vineScrollA.rotation.y = Math.PI * 0.5;
      vineScrollA.position.set(0, 2.24, -0.01);
      const vineScrollB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.018, 6, 12, Math.PI * 1.35)), wroughtIronMat);
      vineScrollB.rotation.set(0, Math.PI * 0.5, Math.PI);
      vineScrollB.position.set(0, 2.42, 0.12);
      const pendant = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.22, 6)), wroughtIronMat);
      pendant.rotation.x = Math.PI;
      pendant.position.set(0, 2.42, 0.22);
      tg.add(plate, plateTopTip, plateBotTip, emblem, armCurve, brace, vineScrollA, vineScrollB, pendant);
    }

    // 冰蓝晶碗 + 铜金双箍 + 6 爪立体锻铁护笼（Wrought-Iron Flame Cage）
    const bowlMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));
    const bowlZ = isBridgeSide ? 0 : 0.22;
    const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.25, 0.12, 0.24, 6)), bowlMat);
    bowl.position.set(0, 2.66, bowlZ);
    const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.028, 6, 12)), bronzeGoldMat);
    bowlRim.rotation.x = Math.PI * 0.5;
    bowlRim.position.set(0, 2.77, bowlZ);
    const cageUpperRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.3, 0.022, 6, 14)), wroughtIronMat);
    cageUpperRing.rotation.x = Math.PI * 0.5;
    cageUpperRing.position.set(0, 2.94, bowlZ);
    tg.add(bowl, bowlRim, cageUpperRing);
    for (let cg = 0; cg < 6; cg++) {
      const ca = (cg / 6) * Math.PI * 2;
      const ribBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.42, 5)), wroughtIronMat);
      ribBar.position.set(Math.cos(ca) * 0.25, 2.76, bowlZ + Math.sin(ca) * 0.25);
      ribBar.rotation.set(Math.sin(ca) * 0.28, 0, -Math.cos(ca) * 0.28);
      tg.add(ribBar);
    }

    // 三层冷青魔导火焰锥（外蓝、中青、内白）
    const fz = isBridgeSide ? 0 : 0.22;
    const outerMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0284c7, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const midMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x67e8f9, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe0f7ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const flameOuter = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.92, 8)), outerMat);
    flameOuter.position.set(0, 3.16, fz);
    const flameMid = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.72, 7)), midMat);
    flameMid.position.set(0, 3.08, fz);
    const flameCore = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.44, 6)), coreMat);
    flameCore.position.set(0, 2.96, fz);

    // 火焰克制柔光光晕 Sprite（严格控制 scale <= 1.0，柔和冷辉不过曝）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 3.08, fz);
    halo.scale.set(0.76, 0.76, 1);

    // 每盏壁炬独立动态 PointLight（初始微弱待燃）
    const light = new THREE.PointLight(0x38bdf8, 0.45, 13.5, 1.55);
    light.position.set(0, 3.15, fz + 0.45);

    tg.add(flameOuter, flameMid, flameCore, halo, light);
    group.add(tg);

    torches.push({
      idx,
      x: tx,
      y: 2.88,
      z: tz + fz,
      lit: false,
      level: 0.14,
      targetLevel: 0.14,
      burst: 0,
      bowlMat,
      flameOuter,
      flameMid,
      flameCore,
      halo,
      haloMat,
      light,
    });
  });

  // 2.5 初代公爵逃生密文碑壁（位于 x: -10.4, z: -2.9）
  const steleTex = createSteleTextures(THREE, tracker);
  const steleGroup = new THREE.Group();
  steleGroup.position.set(-10.4, 0, -2.92);

  const steleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.75, 0.34, 0.76)), trimStoneMat);
  steleBase.position.set(0, 0.17, 0.08);
  const steleBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 3.55, 0.36)), archStoneMat);
  steleBody.position.set(0, 2.08, -0.05);
  // 雪瓷镶边线脚与鎏金纹饰顶冠
  const porcelainTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe, roughness: 0.35, metalness: 0.18,
  }));
  const trimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 3.52, 0.42)), porcelainTrimMat);
  trimL.position.set(-1.14, 2.08, -0.02);
  const trimR = trimL.clone();
  trimR.position.x = 1.14;
  const trimTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.22, 0.48)), porcelainTrimMat);
  trimTop.position.set(0, 3.92, 0.02);
  const crestCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), bronzeGoldMat);
  crestCrown.position.set(0, 4.24, 0.06);

  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.32,
    roughness: 0.54,
    metalness: 0.18,
  }));
  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.06, 3.18)), steleFaceMat);
  steleFace.position.set(0, 2.08, 0.145);

  // 石碑拓印时的蓝金寒冰流光扫描 GLSL 贴层
  const steleScanMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: -1.0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        if (uProgress < 0.0 || uProgress > 1.3) discard;
        float band = exp(-pow((1.0 - vUv.y - uProgress) * 9.0, 2.0));
        float frost = 0.65 + 0.35 * sin(vUv.x * 32.0 + uTime * 7.0);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        vec3 col = mix(vec3(0.45, 0.84, 1.0), vec3(1.0, 0.88, 0.55), band);
        float alpha = band * frost * edge * (1.0 - smoothstep(0.95, 1.3, uProgress)) * 0.78;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const steleScanOverlay = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.08, 3.2)), steleScanMat);
  steleScanOverlay.position.set(0, 2.08, 0.16);

  const steleLight = new THREE.PointLight(0x7dd3fc, 0.35, 7.5, 1.7);
  steleLight.position.set(0, 2.2, 0.95);
  steleGroup.add(steleBase, steleBody, trimL, trimR, trimTop, crestCrown, steleFace, steleScanOverlay, steleLight);
  group.add(steleGroup);

  // 2.6 应急逃生行囊箱区（位于 x: 9.8, z: -2.4）：可掀开箱盖补给箱 + 叙事微道具
  const supplyGroup = new THREE.Group();
  supplyGroup.position.set(9.8, 0, -2.4);

  const chestBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.72, 0.88)), darkOakMat);
  chestBox.position.set(0, 0.36, 0);
  // 包铜加固角条与前锁扣
  for (const bx of [-0.74, 0, 0.74]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.74, 0.92)), bronzeGoldMat);
    strap.position.set(bx, 0.36, 0);
    supplyGroup.add(strap);
  }
  const lockPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.22, 0.06)), bronzeGoldMat);
  lockPlate.position.set(0, 0.62, 0.46);

  // 可平滑掀开的箱盖（铰链支点位于箱体后上沿）
  const chestLidPivot = new THREE.Group();
  chestLidPivot.position.set(0, 0.72, -0.44);
  const lidBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.22, 0.92)), darkOakMat);
  lidBody.position.set(0, 0.11, 0.44);
  const lidTrimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.24, 0.94)), bronzeGoldMat);
  lidTrimL.position.set(-0.74, 0.11, 0.44);
  const lidTrimR = lidTrimL.clone();
  lidTrimR.position.x = 0.74;
  chestLidPivot.add(lidBody, lidTrimL, lidTrimR);

  // 箱内精致陈列物（开启后清晰可见并亮起暖金微光）
  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.88 }));
  const woolCloak = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.16, 0.56)), velvetMat);
  woolCloak.position.set(-0.34, 0.64, 0.02);
  const coinPouch = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.16, 10, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb4863c, roughness: 0.62 }))
  );
  coinPouch.scale.set(1.15, 0.85, 1.0);
  coinPouch.position.set(0.38, 0.68, 0.12);
  const letterScroll = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4e8c8, roughness: 0.75 }))
  );
  letterScroll.rotation.z = Math.PI * 0.5;
  letterScroll.rotation.y = 0.28;
  letterScroll.position.set(0.18, 0.72, -0.15);
  const waxSeal = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4 }))
  );
  waxSeal.position.set(0.18, 0.76, -0.15);
  const spareCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 1.1, roughness: 0.15,
  }));
  const spareCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), spareCoreMat);
  spareCore.position.set(0.05, 0.74, 0.16);
  const chestInnerLight = new THREE.PointLight(0xfde68a, 0.0, 5.5, 1.6);
  chestInnerLight.position.set(0, 1.08, 0.08);
  supplyGroup.add(chestBox, lockPlate, chestLidPivot, woolCloak, coinPouch, letterScroll, waxSeal, spareCore, chestInnerLight);

  // 箱旁叙事微道具：帆布褶皱油布卷（含螺旋卷芯与三道麻绳束结）、倚墙备用法杖、干粮铁罐与旧油灯
  const tarpTex = createTarpCanvasTextures(THREE, tracker);
  const tarpSideMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x36475e,
    map: tarpTex.sideMap,
    bumpMap: tarpTex.sideBump,
    bumpScale: 0.022,
    roughness: 0.84,
    metalness: 0.04,
  }));
  const tarpEndMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a384a,
    map: tarpTex.endMap,
    roughness: 0.88,
    metalness: 0.03,
  }));
  const tarpRollGroup = new THREE.Group();
  tarpRollGroup.position.set(-1.18, 0.16, 0.18);
  tarpRollGroup.rotation.y = -0.32;
  const tarpRollGeo = tracker.geo(new THREE.CylinderGeometry(0.155, 0.162, 0.96, 14, 6));
  const tPos = tarpRollGeo.attributes.position;
  for (let vi = 0; vi < tPos.count; vi++) {
    const vx = tPos.getX(vi);
    const vy = tPos.getY(vi);
    const vz = tPos.getZ(vi);
    const r = Math.hypot(vx, vz);
    if (r > 0.02) {
      // 在三道束绳处略微勒细、中间自然微鼓，带布纹起伏
      const cinch = 1.0
        - 0.08 * Math.exp(-Math.pow((vy + 0.30) / 0.06, 2))
        - 0.08 * Math.exp(-Math.pow(vy / 0.06, 2))
        - 0.08 * Math.exp(-Math.pow((vy - 0.30) / 0.06, 2))
        + 0.025 * Math.sin(Math.atan2(vz, vx) * 5.0 + vy * 6.0);
      tPos.setX(vi, vx * cinch);
      tPos.setZ(vi, vz * cinch);
    }
  }
  tPos.needsUpdate = true;
  tarpRollGeo.computeVertexNormals();
  const tarpRoll = new THREE.Mesh(tarpRollGeo, [tarpSideMat, tarpEndMat, tarpEndMat]);
  tarpRoll.rotation.z = Math.PI * 0.5;
  tarpRollGroup.add(tarpRoll);
  // 三道粗麻捆扎绳圈与顶侧绳结
  [-0.30, 0.0, 0.30].forEach((tx) => {
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.152, 0.018, 7, 18)), wetRopeMat);
    tie.rotation.y = Math.PI * 0.5;
    tie.position.set(tx, 0, 0);
    const knot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 7, 6)), wetRopeMat);
    knot.scale.set(1.25, 0.85, 1.15);
    knot.position.set(tx, 0.154, 0.025);
    tarpRollGroup.add(tie, knot);
  });

  const staffPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 2.05, 8)), darkOakMat);
  staffPole.position.set(-1.30, 1.0, -0.52);
  staffPole.rotation.set(-0.14, 0, -0.18);
  const staffGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), spareCoreMat);
  staffGem.position.set(-1.48, 1.98, -0.66);
  const rationTinA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10)), rustedIronMat);
  rationTinA.position.set(1.06, 0.12, 0.16);
  const rationTinB = rationTinA.clone();
  rationTinB.position.set(1.26, 0.12, -0.06);
  const oldLanternBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.1, 0.13, 0.3, 6)), bronzeGoldMat);
  oldLanternBody.position.set(1.05, 0.15, -0.24);
  const oldLanternGlass = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.65 }))
  );
  oldLanternGlass.position.set(1.05, 0.2, -0.24);
  supplyGroup.add(tarpRollGroup, staffPole, staffGem, rationTinA, rationTinB, oldLanternBody, oldLanternGlass);
  group.add(supplyGroup);

  // 2.7 石板湿滑镜面积水洼、青铜水位标尺与前景景框暗岩
  const puddleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x0b2648,
    roughness: 0.04,
    metalness: 0.58,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.72,
  }));
  [[-12.2, 0.85, 1.4, 0.9], [-7.4, -0.45, 1.15, 0.72], [7.8, 0.62, 1.3, 0.85], [13.2, -0.28, 1.45, 0.92]].forEach(([px, pz, rx, rz]) => {
    const pud = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1, 24)), puddleMat);
    pud.rotation.x = -Math.PI * 0.5;
    pud.scale.set(rx, rz, 1);
    pud.position.set(px, 0.016, pz);
    group.add(pud);
  });

  // 桥畔驳岸青铜水位标尺（记录暗河枯汛水位）
  const gaugePost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.35, 0.08)), bronzeGoldMat);
  gaugePost.position.set(-4.35, -0.25, -1.78);
  group.add(gaugePost);

  // 暗河低空飘动的 3 层半透明寒雾薄纱（随 env.fogDensity 联动呼吸）
  const riverMistLayers = [];
  for (let m = 0; m < 3; m++) {
    const mMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: m === 1 ? 0x38bdf8 : 0x64748b,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mMat);
    sp.position.set(-1.4 + m * 1.8, -0.42 + m * 0.24, -4.2 - m * 2.1);
    sp.scale.set(9.5, 2.8, 1);
    group.add(sp);
    riverMistLayers.push({ sprite: sp, mat: mMat, baseX: sp.position.x, phase: m * 2.1 });
  }

  // 前景边缘低调暗岩柱景框剪影（增强镜头层次而不遮挡核心视线）
  [-15.8, 15.8].forEach((fx) => {
    const fgRock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(1.15, 0)), darkRockMat);
    fgRock.position.set(fx, 0.55, 4.4);
    fgRock.scale.set(0.85, 1.6, 0.75);
    group.add(fgRock);
  });

  // =========================================================================
  // PASS 3 · 高质量化：2 个定制 GLSL Shader + 4 套实时粒子系统
  // =========================================================================

  // 3.1 GLSL Shader 1：极光蓝廊穹顶光幕 & 暗河倒影极光（双层联动）
  const auroraUniforms = {
    uTime: { value: 0 },
    uActivation: { value: 0.0 },
    uWaveFront: { value: -24.0 },
  };
  const auroraVaultMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: auroraUniforms,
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
      uniform float uActivation;
      uniform float uWaveFront;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float waveRibbon(vec2 p, float t) {
        float w1 = sin(p.x * 5.2 + t * 0.95 + sin(p.y * 4.0 - t * 0.6));
        float w2 = cos(p.x * 11.4 - t * 1.35 + p.y * 6.5);
        float w3 = sin((p.x + p.y * 0.8) * 18.0 + t * 2.1) * 0.35;
        return smoothstep(-0.25, 0.95, (w1 * 0.55 + w2 * 0.35 + w3) * 0.5 + 0.5);
      }

      void main() {
        if (uActivation < 0.005) discard;
        float veil = waveRibbon(vUv, uTime);
        float curtain = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
        float endFade = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
        float shimmer = 0.72 + 0.28 * sin(vUv.x * 42.0 - uTime * 2.4 + vUv.y * 16.0);
        float spread = smoothstep(uWaveFront + 4.0, uWaveFront - 4.0, abs(vWorldPos.x + 6.0));
        vec3 colCyan = vec3(0.22, 0.84, 1.0);
        vec3 colIndigo = vec3(0.32, 0.42, 0.98);
        vec3 colMint = vec3(0.58, 0.96, 0.92);
        vec3 col = mix(colIndigo, colCyan, veil);
        col = mix(col, colMint, smoothstep(0.62, 0.96, veil) * shimmer);
        float alpha = veil * curtain * endFade * (0.35 + 0.65 * spread) * uActivation * 0.46;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 穹顶流光极光幕（弧形贴合拱顶内壁）
  const auroraVaultGeo = tracker.geo(new THREE.CylinderGeometry(5.6, 5.6, 38.0, 24, 1, true, 0.25, Math.PI - 0.5));
  auroraVaultGeo.rotateZ(Math.PI * 0.5);
  auroraVaultGeo.rotateX(-Math.PI * 0.5);
  const auroraVaultMesh = new THREE.Mesh(auroraVaultGeo, auroraVaultMat);
  auroraVaultMesh.position.set(0, 2.55, -0.2);
  auroraVaultMesh.scale.set(1, 0.72, 0.68);
  group.add(auroraVaultMesh);

  // 暗河水面上方极光蓝廊倒影光层
  const auroraReflectMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(10.2, 18.8)), auroraVaultMat);
  auroraReflectMesh.rotation.x = -Math.PI * 0.5;
  auroraReflectMesh.position.set(0.3, -1.13, -1.8);
  group.add(auroraReflectMesh);

  // 3.2 GLSL Shader 2：暗河多圈声呐回声水纹雷达 & 河底青铜徽章全息浮影
  const sonarMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPingTime: { value: -20.0 },
      uCenter: { value: new THREE.Vector2(0.5, 0.52) },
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
      uniform float uPingTime;
      uniform vec2 uCenter;
      varying vec2 vUv;

      void main() {
        float age = uTime - uPingTime;
        if (age < 0.0 || age > 7.5) discard;

        // 修正长宽比让雷达圆环为正圆
        vec2 delta = vUv - uCenter;
        delta.y *= 1.82;
        float dist = length(delta);
        float angle = atan(delta.y, delta.x);

        // 4 道间隔发射的多圈声呐回波
        float rings = 0.0;
        for (int i = 0; i < 4; i++) {
          float delay = float(i) * 0.42;
          float a = age - delay;
          if (a > 0.0 && a < 4.2) {
            float rad = a * 0.19;
            float width = 0.014 + a * 0.004;
            float ring = smoothstep(width, 0.0, abs(dist - rad));
            float tick = 0.72 + 0.28 * sin(angle * 24.0 + float(i) * 1.5);
            rings += ring * tick * (1.0 - a / 4.2);
          }
        }

        // 旋转声呐探测扫描扇区
        float sweepAngle = mod(age * 2.2, 6.283185) - 3.141592;
        float dAng = mod(angle - sweepAngle + 6.283185, 6.283185);
        float sector = smoothstep(0.85, 0.0, dAng) * smoothstep(0.55, 0.04, dist) * (1.0 - smoothstep(4.5, 7.5, age));

        // 中心落水符文十字脉冲
        float corePulse = exp(-dist * 18.0) * smoothstep(3.5, 0.0, age);
        float fadeOut = 1.0 - smoothstep(5.2, 7.5, age);

        vec3 col = mix(vec3(0.15, 0.72, 1.0), vec3(0.76, 0.98, 1.0), clamp(rings, 0.0, 1.0));
        float alpha = (rings * 0.95 + sector * 0.34 + corePulse * 0.7) * fadeOut;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, min(0.95, alpha));
      }
    `,
  }));
  const sonarPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(10.4, 19.2)), sonarMat);
  sonarPlane.rotation.x = -Math.PI * 0.5;
  sonarPlane.position.set(0.3, -1.11, -1.8);
  group.add(sonarPlane);

  // 水下青铜徽章升起的幽蓝全息浮影（GLSL 扫描线全息柱 + 悬浮旋转徽章圆盘）
  const holoUniforms = {
    uTime: { value: 0 },
    uStrength: { value: 0.0 },
    uMap: { value: crestTex.emissiveMap },
  };
  const holoDiscMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: holoUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      uniform sampler2D uMap;
      varying vec2 vUv;
      void main() {
        if (uStrength < 0.005) discard;
        vec3 tex = texture2D(uMap, vUv).rgb;
        float scan = 0.75 + 0.25 * sin(vUv.y * 88.0 - uTime * 7.5);
        float rad = length(vUv - 0.5);
        float rim = smoothstep(0.49, 0.44, rad) * smoothstep(0.35, 0.46, rad);
        vec3 col = mix(vec3(0.24, 0.8, 1.0), vec3(0.85, 0.97, 1.0), tex.b) * (tex.r + tex.g + tex.b + rim * 1.4);
        float alpha = (max(tex.b, rim * 0.85) * scan) * uStrength;
        gl_FragColor = vec4(col, min(0.92, alpha));
      }
    `,
  }));
  const holoBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: holoUniforms.uTime, uStrength: holoUniforms.uStrength },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        if (uStrength < 0.005) discard;
        float vFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float stripes = 0.55 + 0.45 * sin(vUv.x * 37.699 + uTime * 1.8);
        float scan = 0.78 + 0.22 * sin(vUv.y * 56.0 - uTime * 5.2);
        gl_FragColor = vec4(vec3(0.35, 0.86, 1.0), vFade * stripes * scan * uStrength * 0.34);
      }
    `,
  }));

  const holoGroup = new THREE.Group();
  holoGroup.position.set(0.3, -1.05, -2.2);
  const holoBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.75, 2.25, 3.6, 28, 1, true)), holoBeamMat);
  holoBeam.position.y = 1.65;
  const holoCrestDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.05, 36)), holoDiscMat);
  holoCrestDisc.position.y = 1.45;
  const holoCrestFlat = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.25, 36)), holoDiscMat);
  holoCrestFlat.rotation.x = -Math.PI * 0.5;
  holoCrestFlat.position.y = 0.05;
  holoGroup.add(holoBeam, holoCrestDisc, holoCrestFlat);
  group.add(holoGroup);

  // 投石抛物线飞行魔晶石本体 + 入水溅射水花粒子
  const stoneOrbGroup = new THREE.Group();
  stoneOrbGroup.visible = false;
  const stoneOrbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 2.2, roughness: 0.12,
  }));
  const stoneOrbMesh = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.11, 0)), stoneOrbMat);
  const stoneHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscShared, color: 0x67e8f9, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
  })));
  stoneHalo.scale.set(0.78, 0.78, 1);
  stoneOrbGroup.add(stoneOrbMesh, stoneHalo);
  group.add(stoneOrbGroup);

  // 3.3 实时粒子系统集合（洞顶滴水 + 壁炬火星/水花 + 东侧风雪斜吹 + 魔晶微尘）
  const snowSpriteShared = worldTex.leafSprite('snow');

  // (A) 洞顶钟乳石滴水粒子（28 颗加速垂落水珠）
  const dripCount = dripTips.length || 1;
  const dripPos = new Float32Array(dripCount * 3);
  const dripState = dripTips.map((tip) => ({
    x: tip.x,
    topY: tip.y,
    floorY: tip.isOverRiver ? -1.16 : 0.02,
    z: tip.z,
    y: tip.y,
    vy: 0,
    wait: rng() * 3.8,
  }));
  const dripGeo = tracker.geo(new THREE.BufferGeometry());
  dripGeo.setAttribute('position', new THREE.BufferAttribute(dripPos, 3));
  const dripPoints = new THREE.Points(dripGeo, tracker.mat(new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.14,
    map: glowDiscShared,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  group.add(dripPoints);

  // (B) 瞬态爆发粒子池（壁炬轰燃冰蓝火星 + 投石入水水花共 72 颗）
  const burstCount = 72;
  const burstPos = new Float32Array(burstCount * 3);
  const burstPool = Array.from({ length: burstCount }, () => ({
    active: false, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1,
  }));
  const spawnBurst = (ox, oy, oz, count, speedUp, spread) => {
    let spawned = 0;
    for (let i = 0; i < burstCount && spawned < count; i++) {
      const p = burstPool[i];
      if (!p.active) {
        p.active = true;
        p.x = ox + (Math.random() - 0.5) * 0.22;
        p.y = oy;
        p.z = oz + (Math.random() - 0.5) * 0.22;
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * spread;
        p.vx = Math.cos(a) * r;
        p.vy = speedUp * (0.55 + Math.random() * 0.75);
        p.vz = Math.sin(a) * r;
        p.life = 0;
        p.maxLife = 0.65 + Math.random() * 0.65;
        spawned++;
      }
    }
  };
  const burstGeo = tracker.geo(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstPoints = new THREE.Points(burstGeo, tracker.mat(new THREE.PointsMaterial({
    color: 0x99f6ff,
    size: 0.26,
    map: glowDiscShared,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  group.add(burstPoints);

  // (C) 右侧铁栅逃生门飘入暗道的冰寒雪屑（110 颗斜风飘落渐隐）
  const snowCount = 110;
  const snowPos = new Float32Array(snowCount * 3);
  const snowData = Array.from({ length: snowCount }, () => {
    const x = 11.2 + rng() * 7.6;
    const y = 0.15 + rng() * 4.8;
    const z = -1.9 + rng() * 4.1;
    return { x, y, z, vx: -(1.25 + rng() * 1.45), vy: -(0.55 + rng() * 0.75), phase: rng() * 6.28 };
  });
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(snowGeo, tracker.mat(new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.22,
    map: snowSpriteShared,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  group.add(snowPoints);

  // (D) 秘道悬浮魔晶星尘（130 颗随极光激活而提速闪烁）
  const moteCount = 130;
  const motePos = new Float32Array(moteCount * 3);
  const moteData = Array.from({ length: moteCount }, () => ({
    x: -17.5 + rng() * 35.0,
    y: 0.35 + rng() * 5.2,
    z: -3.1 + rng() * 5.6,
    spd: 0.18 + rng() * 0.35,
    ph: rng() * 6.28,
  }));
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = tracker.mat(new THREE.PointsMaterial({
    color: 0x7dd3fc,
    size: 0.18,
    map: glowDiscShared,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const motePoints = new THREE.Points(moteGeo, moteMat);
  group.add(motePoints);

  // =========================================================================
  // PASS 4 · 创意化：4 大高完成度微交互状态机（零 setTimeout，全由 update 精准驱动）
  // =========================================================================
  const scheduledEvents = []; // { at: elapsedTime, fn }
  let currentElapsed = 0;
  const scheduleAction = (delaySec, fn) => {
    scheduledEvents.push({ at: currentElapsed + delaySec, fn });
  };

  // 状态机变量
  let torchState = 'dormant'; // 'dormant' | 'igniting' | 'lit'
  let auroraTarget = 0.0;
  let auroraWaveTarget = -24.0;
  let stoneThrow = null; // { startTime, duration, api }
  let sonarCount = 0;
  let holoTargetStrength = 0.0;
  let holoExpireAt = -1;
  let chestOpen = false;
  let chestAngle = 0;
  let chestClueIdx = 0;
  let stelePulse = 0;
  let steleScanProgress = -1;
  let steleIdx = 0;

  // 为微交互与传送门配置距离渐显引导标（远离时 opacity=0、隐藏悬浮八面体菱晶，且严禁在拱桥桥面切出荧光环）
  const proximityMarkers = [];
  const registerProximityMarker = (mk, x, z, maxDist = 2.6, peakOp = 0.24, hideRingAlways = false) => {
    const ring = mk.group.children[0] || null;
    const gem = mk.group.children[1] || null;
    if (gem) gem.visible = false;
    if (ring) {
      ring.visible = false;
      if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
        ring.material.uniforms.uOpacity.value = 0;
      }
    }
    proximityMarkers.push({ mk, ring, gem, x, z, maxDist, peakOp, hideRingAlways });
  };

  for (let i = 0; i < markers.length; i++) {
    const pm = markers[i];
    registerProximityMarker(pm, pm.group.position.x, pm.group.position.z, 4.4, 0.26, false);
  }

  const addInteractMarker = (x, z, color, y = 0, hideRingAlways = false) => {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false, opacity: 0.22 });
    mk.group.position.set(x, y, z);
    group.add(mk.group);
    registerProximityMarker(mk, x, z, 2.5, 0.22, hideRingAlways);
  };
  addInteractMarker(-6.4, -0.6, 0x38bdf8, 0, false);
  addInteractMarker(0.4, 0.9, 0x67e8f9, 0.16, true); // 拱桥面禁贴扁平光环，彻底杜绝切片感
  addInteractMarker(9.8, -1.1, 0xd9b86c, 0, false);
  addInteractMarker(-10.4, -1.3, 0x93c5fd, 0, false);

  const torchInteractable = {
    id: 'crystal_torch_chain',
    label: '魔晶火把连锁引燃 · 极光蓝廊',
    prompt: '按 [E] 注入魔力 · 连锁引燃冷蓝魔导壁炬',
    x: -6.4,
    z: -0.6,
    radius: 2.5,
    onInteract(api) {
      if (torchState === 'igniting') {
        api.notify('魔力正沿壁炬锁链奔涌，整条秘道即将被尽数照亮……', 2200);
        return;
      }
      if (torchState === 'lit') {
        // 再次按 [E] 令火把沉眠熄暗以便前后对比赏景
        torchState = 'dormant';
        auroraTarget = 0.0;
        auroraWaveTarget = -24.0;
        torches.forEach((t) => { t.lit = false; t.targetLevel = 0.14; });
        torchInteractable.prompt = '按 [E] 注入魔力 · 重燃极光蓝廊壁炬';
        api.playSfx('wind');
        api.notify('希尔维亚轻敛指尖寒息，六盏魔导壁炬齐齐沉眠，极光隐入玄黑穹顶。再次触碰可令其重燃。', 4200);
        return;
      }

      // 启动多米诺骨牌式连锁引燃（从靠近玩家的壁炬向左右深处每隔 0.28s 接力轰燃）
      torchState = 'igniting';
      torchInteractable.prompt = '按 [E] 魔力连锁轰燃中……';
      const order = [1, 2, 0, 3, 4, 5]; // -8.5 → -3.5 → -13.5 → 3.5 → 8.5 → 13.5
      api.playSfx('magic');
      api.notify('希尔维亚将冰蓝魔力注入首个壁炬晶碗——冷青魔火顺着暗藏导魔脉络轰然接力！', 3400);

      order.forEach((tIdx, step) => {
        scheduleAction(step * 0.28, () => {
          const t = torches[tIdx];
          t.lit = true;
          t.targetLevel = 1.25;
          t.burst = 1.35;
          auroraWaveTarget = Math.max(auroraWaveTarget, Math.abs(t.x + 6.0) + 2.5);
          spawnBurst(t.x, t.y + 0.18, t.z, 12, 3.1, 1.4);
          api.playSfx(step % 2 === 0 ? 'fire' : 'magic');
          api.triggerAtmospherePulse({
            color: step % 2 === 0 ? 0x38bdf8 : 0x67e8f9,
            intensity: 3.4 + step * 0.45,
            x: t.x,
            y: 3.6,
            z: -1.6,
          });
        });
      });

      // 全部 6 盏引燃完毕瞬间：极光蓝廊盛大展开！
      scheduleAction(order.length * 0.28 + 0.12, () => {
        torchState = 'lit';
        auroraTarget = 1.0;
        auroraWaveTarget = 32.0;
        torchInteractable.prompt = '按 [E] 令魔晶火把沉眠 · 对比暗窟光影';
        api.playSfx('magic');
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 6.4, x: 0, y: 5.2, z: -1.0 });
        api.notify('六盏冷蓝壁炬尽数燃透！穹顶与暗河间绽放出流动的「极光蓝廊」，幽闭秘道恍若星海雪境。', 5200);
      });
    },
  };

  const riverSonarInteractable = {
    id: 'river_echo_sonar',
    label: '暗河投石 · 回声水纹雷达',
    prompt: '按 [E] 拾起发光魔晶石投入暗河 · 探测河底回声',
    x: 0.4,
    z: 0.9,
    radius: 2.5,
    onInteract(api) {
      if (stoneThrow) {
        api.notify('魔晶石正划破幽暗坠向暗河……', 1600);
        return;
      }
      sonarCount++;
      stoneThrow = { startTime: currentElapsed, duration: 0.62, api };
      stoneOrbGroup.visible = true;
      api.playSfx('paper');
    },
  };

  const supplyClues = [
    '箱内最上层压着父亲亲笔封蜡密信：「若雪夜变故来临，切勿回头，携两妹沿暗河出栅，直赴澄岚驿站。」',
    '翻开叠得一丝不苟的深蓝羊毛披风，底层整齐码着三袋无记名银币与高纯度备用冰晶核——父亲早在数年前便为她们留好了后路。',
    '备用法杖晶体旁附有一枚维斯特利亚旧印铜牌，背面刻着王都旧友商行的暗记。希尔维亚轻轻颔首，将线索收入心底。',
  ];
  const supplyInteractable = {
    id: 'emergency_supply_chest',
    label: '应急补给箱 · 开启获取逃生线索',
    prompt: '按 [E] 掀开包铜补给箱 · 查验公爵预留后手',
    x: 9.8,
    z: -1.1,
    radius: 2.3,
    onInteract(api) {
      if (!chestOpen) {
        chestOpen = true;
        supplyInteractable.prompt = '按 [E] 翻阅箱内其余逃生线索（再按可合上）';
        api.playSfx('wood');
        scheduleAction(0.24, () => api.playSfx('paper'));
      } else if (chestClueIdx >= supplyClues.length) {
        chestOpen = false;
        chestClueIdx = 0;
        supplyInteractable.prompt = '按 [E] 掀开包铜补给箱 · 查验公爵预留后手';
        api.playSfx('wood');
        api.notify('希尔维亚细致地将箱内干粮、披风与银币归位合盖，只待必要之夜再启封。', 3600);
        return;
      } else {
        api.playSfx('paper');
      }
      const msg = supplyClues[chestClueIdx % supplyClues.length];
      chestClueIdx++;
      if (chestClueIdx >= supplyClues.length) {
        supplyInteractable.prompt = '按 [E] 合上应急补给箱盖';
      }
      api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.2, x: 9.8, y: 1.5, z: -2.0 });
      api.notify(`【公爵的后手 ${chestClueIdx}/${supplyClues.length}】${msg}`, 5400);
    },
  };

  const steleReadings = [
    '寒冰微光拂过碑面，古银符文泛起蓝金流光——初代公爵训诫：「居安思危，冰棱藏锋；莫令维斯特利亚之血断于长夜。」',
    '碑中暗河水脉图次第亮起，标注着从酒窖第三排暗砖出发、跨过青铜徽章暗河、直通北境雪夜后径的整条秘道走向。',
    '流光汇集至石碑最末两行深镌铭文，希尔维亚轻声低诵那句庄严誓词——「雪尽之时，维斯特利亚必将归来。」',
  ];
  const steleInteractable = {
    id: 'founder_inscription_stele',
    label: '石壁密文 · 拓印初代公爵铭文',
    prompt: '按 [E] 以寒冰微光拂过石碑 · 拓印初代公爵铭文',
    x: -10.4,
    z: -1.3,
    radius: 2.3,
    onInteract(api) {
      stelePulse = 1.0;
      steleScanProgress = 0.0;
      const msg = steleReadings[steleIdx % steleReadings.length];
      steleIdx++;
      spawnBurst(-10.4, 2.0, -2.65, 10, 1.4, 0.85);
      api.playSfx('chime');
      api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -10.4, y: 2.4, z: -2.1 });
      api.notify(msg, 5200);
    },
  };

  const interactables = [
    torchInteractable,
    riverSonarInteractable,
    supplyInteractable,
    steleInteractable,
  ];

  // =========================================================================
  // 实时更新循环：光影联动、极光蓝廊、声呐投石、4 套粒子与全标记动画
  // =========================================================================
  const sonarLore = [
    '清脆的水滴回响在穹顶层层荡开！声呐波扫过河底，将沉没的维斯特利亚古青铜徽章唤醒——三百年前初代公爵正是借此暗河修筑逃生水道。',
    '幽蓝全息浮影自青铜徽章升起，水下石槽直通西林引水渠。希尔维亚凝望微光，静静记下了暗河的流向与潮汐刻度。',
    '回声水纹再次掠过冰冷河谷，沉睡百年的雪花盾徽在水中熠熠生辉，仿佛在默默守护着公爵府最后的退路。',
  ];

  function update(dt, elapsed, env) {
    currentElapsed = elapsed;
    const clampDt = Math.min(dt, 0.08);
    const lerpFast = 1 - Math.exp(-clampDt * 5.2);
    const lerpSlow = 1 - Math.exp(-clampDt * 2.2);

    // 1. 推进定时事件队列（无 setTimeout，切换场景自动安全中止）
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      if (elapsed >= scheduledEvents[i].at) {
        const ev = scheduledEvents.splice(i, 1)[0];
        ev.fn();
      }
    }

    // 2. 更新所有传送点与微交互地面光环（仅玩家临近时柔和渐显，远离完全透明，隐藏浮空菱晶）
    const pX = env && typeof env.playerX === 'number' ? env.playerX : null;
    const pZ = env && typeof env.playerZ === 'number' ? env.playerZ : null;
    for (let i = 0; i < proximityMarkers.length; i++) {
      const pm = proximityMarkers[i];
      pm.mk.update(elapsed);
      if (pm.gem) pm.gem.visible = false;
      if (!pm.ring) continue;
      if (pm.hideRingAlways || pX === null || pZ === null) {
        pm.ring.visible = false;
        if (pm.ring.material && pm.ring.material.uniforms && pm.ring.material.uniforms.uOpacity) {
          pm.ring.material.uniforms.uOpacity.value = 0;
        }
        continue;
      }
      const dist = Math.hypot(pX - pm.x, pZ - pm.z);
      const t = THREE.MathUtils.clamp(1.0 - (dist - 0.95) / Math.max(0.5, pm.maxDist - 0.95), 0, 1);
      const op = t * t * (3 - 2 * t) * pm.peakOp;
      pm.ring.visible = op > 0.004;
      if (pm.ring.material && pm.ring.material.uniforms && pm.ring.material.uniforms.uOpacity) {
        pm.ring.material.uniforms.uOpacity.value = op;
      }
    }

    // 3. 更新地下暗河水面（锁定洞窟幽蓝冷调避免户外太阳高光）与声呐/极光/全息 Shader uniforms
    water.update(elapsed, { ...(env || {}), sunFactor: 0.16, duskFactor: 0.0, nightFactor: 0.86 });
    auroraUniforms.uTime.value = elapsed;
    auroraUniforms.uActivation.value += (auroraTarget - auroraUniforms.uActivation.value) * lerpSlow;
    auroraUniforms.uWaveFront.value += (auroraWaveTarget - auroraUniforms.uWaveFront.value) * lerpSlow;
    sonarMat.uniforms.uTime.value = elapsed;
    holoUniforms.uTime.value = elapsed;

    // 4. 投石抛物线动画与入水触发回声雷达 + 水下青铜徽章全息投影
    if (stoneThrow) {
      const p = (elapsed - stoneThrow.startTime) / stoneThrow.duration;
      if (p < 1.0) {
        const sx = 0.4 + (0.3 - 0.4) * p;
        const sz = 0.62 + (-2.2 - 0.62) * p;
        const sy = 1.45 * (1 - p) + (-1.16) * p + Math.sin(p * Math.PI) * 1.48;
        stoneOrbGroup.position.set(sx, sy, sz);
        stoneOrbMesh.rotation.set(elapsed * 8, elapsed * 6, 0);
      } else {
        const api = stoneThrow.api;
        stoneThrow = null;
        stoneOrbGroup.visible = false;
        // 精准同步水面涟漪与自定义 GLSL 多圈声呐雷达
        water.triggerRipple(0.5, 0.52);
        sonarMat.uniforms.uPingTime.value = elapsed;
        spawnBurst(0.3, -1.08, -2.2, 16, 2.75, 1.35);
        api.playSfx('water');
        scheduleAction(0.18, () => api.playSfx('crystal'));
        api.triggerAtmospherePulse({ color: 0x67e8f9, intensity: 5.4, x: 0.3, y: 0.9, z: -1.8 });
        holoTargetStrength = 1.0;
        holoExpireAt = elapsed + 7.2;
        const text = sonarLore[(sonarCount - 1) % sonarLore.length];
        api.notify(text, 5400);
      }
    }

    // 河底古徽章自发光与全息浮影平滑淡入淡出
    if (holoExpireAt > 0 && elapsed > holoExpireAt) {
      holoTargetStrength = 0.0;
      holoExpireAt = -1;
    }
    holoUniforms.uStrength.value += (holoTargetStrength - holoUniforms.uStrength.value) * lerpSlow;
    const hStr = holoUniforms.uStrength.value;
    crestMat.emissiveIntensity = 0.22 + hStr * 2.15 + auroraUniforms.uActivation.value * 0.45;
    holoCrestDisc.rotation.z = elapsed * 0.35;
    holoCrestFlat.rotation.z = -elapsed * 0.28;
    holoCrestDisc.position.y = 1.42 + Math.sin(elapsed * 2.1) * 0.14;

    // 5. 6 座冷蓝魔导壁炬火焰跳动、晶碗发光与 PointLight 更新
    const auroraGlow = auroraUniforms.uActivation.value;
    for (let i = 0; i < torches.length; i++) {
      const t = torches[i];
      t.level += (t.targetLevel - t.level) * lerpFast;
      t.burst = Math.max(0, t.burst - clampDt * 2.4);
      const flk = 0.9 + 0.12 * Math.sin(elapsed * 11.5 + i * 2.3) + 0.06 * Math.cos(elapsed * 18.2 + i);
      const amp = (t.level + t.burst) * flk;
      t.flameOuter.scale.set(0.45 + amp * 0.65, 0.28 + amp * 0.95, 0.45 + amp * 0.65);
      t.flameMid.scale.set(0.42 + amp * 0.58, 0.26 + amp * 0.9, 0.42 + amp * 0.58);
      t.flameCore.scale.set(0.4 + amp * 0.52, 0.24 + amp * 0.85, 0.4 + amp * 0.52);
      t.flameOuter.rotation.y = elapsed * 1.6 + i;
      t.halo.scale.setScalar(Math.min(1.0, 0.56 + amp * 0.26));
      t.haloMat.opacity = Math.min(0.36, 0.12 + amp * 0.16);
      t.bowlMat.emissiveIntensity = 0.35 + amp * 1.15;
      t.light.intensity = 0.25 + amp * 2.85;
    }

    // 6. 岩壁魔晶簇与荧光苔藓共振呼吸（极光激活时共振增强）
    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i];
      c.mat.emissiveIntensity = 0.48 + 0.22 * Math.sin(elapsed * 1.9 + c.phase) + auroraGlow * 0.68;
    }
    mossMat.emissiveIntensity = 0.62 + 0.25 * Math.sin(elapsed * 2.4) + hStr * 0.55;
    riverUnderGlow.intensity = 2.0 + auroraGlow * 2.4 + hStr * 2.2 + Math.sin(elapsed * 1.7) * 0.3;

    // 7. 补给箱平滑掀盖动画与箱内晶核悬浮自转
    const targetLidAngle = chestOpen ? -(Math.PI * 75) / 180 : 0;
    chestAngle += (targetLidAngle - chestAngle) * lerpFast;
    chestLidPivot.rotation.x = chestAngle;
    chestInnerLight.intensity = Math.abs(chestAngle) * 1.9;
    spareCore.rotation.y = elapsed * 1.8;
    spareCore.position.y = 0.74 + (chestOpen ? 0.08 + Math.sin(elapsed * 3.2) * 0.04 : 0);

    // 8. 初代公爵石壁密文蓝金流光脉冲与酒窖齿轮细微机械张力
    stelePulse = Math.max(0, stelePulse - clampDt * 0.24);
    if (steleScanProgress >= 0 && steleScanProgress <= 1.35) {
      steleScanProgress += clampDt * 0.58;
    } else {
      steleScanProgress = -1;
    }
    steleScanMat.uniforms.uProgress.value = steleScanProgress;
    steleScanMat.uniforms.uTime.value = elapsed;
    const steleWave = stelePulse > 0.01 ? (0.55 + 0.45 * Math.sin(elapsed * 8.5)) : 0;
    steleFaceMat.emissiveIntensity = 0.3 + stelePulse * (1.85 + steleWave * 0.85) + auroraGlow * 0.32;
    steleLight.intensity = 0.35 + stelePulse * 2.8 + auroraGlow * 0.6;
    gearMain.rotation.x = Math.sin(elapsed * 0.45) * 0.04;
    gearSub.rotation.x = -Math.sin(elapsed * 0.45) * 0.07;

    // 暗河薄雾随雾气浓度漂浮呼吸 + 停泊逃生木舟随水轻轻摇曳 + 钟乳滴水水面微涟漪
    const fogLv = 0.1 + (env.fogDensity || 0.35) * 0.16 + auroraGlow * 0.08;
    for (let i = 0; i < riverMistLayers.length; i++) {
      const ml = riverMistLayers[i];
      ml.sprite.position.x = ml.baseX + Math.sin(elapsed * 0.35 + ml.phase) * 0.95;
      ml.mat.opacity = fogLv * (0.8 + 0.2 * Math.sin(elapsed * 0.9 + ml.phase));
    }
    dockSkiff.position.y = -1.13 + Math.sin(elapsed * 1.35) * 0.035;
    dockSkiff.rotation.z = Math.sin(elapsed * 1.1 + 0.6) * 0.045;
    dockSkiff.rotation.x = Math.cos(elapsed * 0.95) * 0.025;
    for (let i = 0; i < dripRipples.length; i++) {
      const dr = dripRipples[i];
      const cyc = (elapsed * 0.42 + dr.phase) % 1.0;
      dr.mesh.scale.setScalar(0.5 + cyc * 3.2);
      dr.mat.opacity = Math.sin(cyc * Math.PI) * (0.36 + auroraGlow * 0.22);
    }

    // 9. 右侧铁栅门外蓝白风雪体积光柱随天气/昼夜/雷电动态呼吸
    const fogBoost = 0.24 + (env.fogDensity || 0.35) * 0.14 + (env.lightningFlash || 0) * 0.25;
    const shaftCol = (env.duskFactor || 0) > 0.45 ? 0xdbeafe : 0xcbeeff;
    snowShaftMain.setState(shaftCol, fogBoost, elapsed);
    snowShaftSub.setState(0x93c5fd, fogBoost * 0.76, elapsed * 1.2);
    gateSnowLight.intensity = 3.4 + (env.windStrength || 0.3) * 1.2 + (env.lightningFlash || 0) * 3.5;

    // 10. 实时粒子更新：(A) 洞顶钟乳石滴水
    const dArr = dripGeo.attributes.position.array;
    for (let i = 0; i < dripState.length; i++) {
      const d = dripState[i];
      if (d.wait > 0) {
        d.wait -= clampDt;
        d.y = d.topY;
        d.vy = 0;
      } else {
        d.vy += 8.6 * clampDt;
        d.y -= d.vy * clampDt;
        if (d.y <= d.floorY) {
          d.y = d.topY;
          d.vy = 0;
          d.wait = 1.4 + (i % 5) * 0.65;
        }
      }
      dArr[i * 3] = d.x;
      dArr[i * 3 + 1] = d.y;
      dArr[i * 3 + 2] = d.z;
    }
    dripGeo.attributes.position.needsUpdate = true;

    // (B) 瞬态壁炬火星 & 入水水花
    const bArr = burstGeo.attributes.position.array;
    for (let i = 0; i < burstCount; i++) {
      const p = burstPool[i];
      if (p.active) {
        p.life += clampDt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.y = -50;
        } else {
          p.vy -= 4.2 * clampDt;
          p.x += p.vx * clampDt;
          p.y += p.vy * clampDt;
          p.z += p.vz * clampDt;
        }
      }
      bArr[i * 3] = p.x;
      bArr[i * 3 + 1] = p.y;
      bArr[i * 3 + 2] = p.z;
    }
    burstGeo.attributes.position.needsUpdate = true;

    // (C) 右侧铁栅门斜飘入暗道的风雪雪屑
    const windMult = 0.85 + (env.windStrength || 0.3) * 1.35;
    const sArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const s = snowData[i];
      s.x += s.vx * windMult * clampDt;
      s.y += (s.vy + Math.sin(elapsed * 2.6 + s.phase) * 0.22) * clampDt;
      s.z += Math.cos(elapsed * 2.1 + s.phase) * 0.28 * clampDt;
      if (s.x < 10.6 || s.y < 0.05) {
        s.x = 18.2 + (i % 7) * 0.12;
        s.y = 0.9 + ((i * 37) % 39) * 0.1;
        s.z = -1.6 + ((i * 53) % 34) * 0.1;
      }
      sArr[i * 3] = s.x;
      sArr[i * 3 + 1] = s.y;
      sArr[i * 3 + 2] = s.z;
    }
    snowGeo.attributes.position.needsUpdate = true;

    // (D) 秘道悬浮魔晶星尘
    const mArr = moteGeo.attributes.position.array;
    const moteBoost = 1.0 + auroraGlow * 1.5;
    moteMat.opacity = 0.44 + auroraGlow * 0.36;
    for (let i = 0; i < moteCount; i++) {
      const m = moteData[i];
      const my = m.y + Math.sin(elapsed * m.spd * moteBoost + m.ph) * 0.45;
      const mx = m.x + Math.cos(elapsed * m.spd * 0.7 + m.ph) * 0.35;
      mArr[i * 3] = mx;
      mArr[i * 3 + 1] = my;
      mArr[i * 3 + 2] = m.z;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  function dispose() {
    scheduledEvents.length = 0;
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["secret"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["secret"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/secret/far.js
 * 公爵府 · 地下秘道与暗河（secret）— 远景增强层
 *
 * 严格约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘地下冰晶拱洞暗河全景 assets/world3d/backdrops/secret_far.webp
 *   - 精准可逆掩隐原场景阻塞暗河视廊的封堵几何（vaultRoof / cavernBack / cavernWall / 矮圆管拱 / 实心后壁），
 *     重建高挑拱顶、喇叭口冰岩洞壁与 4 扇哥特观河透景拱窗（dispose() 100% 复原原场景一切改动）
 *   - 叠加多层幽蓝地下冷雾带、暗河延展星辉倒影波带、远处荧光冰晶星点与体积冷光尘
 *   - 零新增 PointLight；全部新建几何/材质/纹理交由 H.createTracker() 统一释放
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

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保多层远景冷雾在任意相机横移下永不相交穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 32, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 重映射 ShapeGeometry 平面 UV 至 [0..1]，使开孔后墙与原墙体贴图 1:1 无缝衔接
 */
function remapPlanarUv(geo, minX, width, minY, height) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
  }
  uv.needsUpdate = true;
}

/**
 * 绘制无缝水平循环的地下幽蓝冷雾薄纱贴图（低对比度柔和羽化，不遮蔽主体拱桥）
 */
function createSubterraneanMistTex(THREE, tracker, seed = 613, tone = 'cyan') {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 12;
  for (let cl = 0; cl < clusters; cl++) {
    const cx0 = (cl / clusters) * w + (rng() - 0.5) * 60;
    const cy0 = h * (0.42 + rng() * 0.32);
    const lobes = 4 + Math.floor(rng() * 4);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((cx0 + (rng() - 0.5) * 140) % w + w) % w,
        cy: cy0 + (rng() - 0.5) * 46,
        rx: 56 + rng() * 98,
        ry: 20 + rng() * 34,
        alpha: 0.14 + rng() * 0.22,
      });
    }
  }

  const colA = tone === 'deep' ? '92, 168, 232' : '152, 224, 255';
  const colB = tone === 'deep' ? '34, 88, 164' : '64, 164, 235';

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;
      ctx.save();
      ctx.translate(ox, p.cy);
      ctx.scale(1, p.ry / p.rx);
      const grad = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      grad.addColorStop(0.0, `rgba(${colA}, ${(p.alpha * 1.0).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${colB}, ${(p.alpha * 0.48).toFixed(3)})`);
      grad.addColorStop(1.0, `rgba(${colB}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（左右保持无缝循环）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.24, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.76, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 暗河远景荧光冰晶星点与圣殿水闸微辉层（GLSL Shader Points）
 * 严格遵循幽蓝冰晶 + 淡金微辉协调色系，零突兀杂色
 */
function createCavernCrystalStars(THREE, tracker, rng, densityScale = 1.0) {
  const clusters = [
    // 左远景冰岩魔晶崖（呼应 secret_far.webp 左侧发光晶崖）
    { cx: -11.5, cy: 1.8, cz: -18.6, sx: 4.2, sy: 2.2, sz: 2.4, count: 24, warmBias: 0.08 },
    { cx: -6.8,  cy: 6.4, cz: -19.2, sx: 3.6, sy: 2.6, sz: 2.0, count: 22, warmBias: 0.05 },
    // 中远景高架大石桥与钟乳冰穹
    { cx: 0.4,   cy: 7.4, cz: -20.2, sx: 6.2, sy: 2.4, sz: 1.8, count: 28, warmBias: 0.06 },
    // 远方圣殿水闸瀑布与暖金拱窗微光
    { cx: 5.2,   cy: 2.8, cz: -20.6, sx: 3.4, sy: 2.2, sz: 1.5, count: 24, warmBias: 0.34 },
    // 右远景冰晶岩岸与拱洞壁
    { cx: 11.4,  cy: 2.0, cz: -18.4, sx: 4.0, sy: 2.4, sz: 2.2, count: 22, warmBias: 0.08 },
    // 暗河低空冷辉反光微点
    { cx: 0.3,   cy: -0.35, cz: -16.8, sx: 8.6, sy: 0.65, sz: 4.0, count: 26, warmBias: 0.05 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) {
    total += Math.max(6, Math.round(clusters[i].count * densityScale));
  }

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const colIceCyan = new THREE.Color(0x7dd3fc);
  const colArcaneBlue = new THREE.Color(0x38bdf8);
  const colSnowWhite = new THREE.Color(0xe0f7ff);
  const colWarmGold = new THREE.Color(0xfde68a);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    const cnt = Math.max(6, Math.round(cl.count * densityScale));
    for (let k = 0; k < cnt; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = cl.cy + (rng() - 0.5) * 2.0 * cl.sy;
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < cl.warmBias) {
        tmpCol.copy(colWarmGold);
      } else if (pick < 0.48) {
        tmpCol.copy(colIceCyan);
      } else if (pick < 0.80) {
        tmpCol.copy(colArcaneBlue);
      } else {
        tmpCol.copy(colSnowWhite);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.5 + rng() * 9.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.0 + rng() * 2.2;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.88 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 0.43) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.30 * w1 + 0.14 * w2;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(8.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 24.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 28.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.46;
        float crossFlare = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 6.8) +
                            exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 6.8)) * 0.24;
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(0.92, 0.98, 1.0), core * 0.55);
        gl_FragColor = vec4(col * (0.95 + core * 0.38), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 暗河延伸荧光倒影波光带（GLSL Shader）
 * 位于 y = -1.158, z ∈ [-5.8, -22.8]，直接基于世界坐标 vWorldPos.z 在 z = -6..-11 区间与近河水体
 * 柔和互补交叉羽化，波频与深蓝冷调完全对齐 createWaterPlane，零硬边接缝、零塑料白斑。
 */
function createFarRiverExtensionBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(36.0, 17.0, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uAuroraBoost: { value: 0.0 },
      uWaterDeep: { value: new THREE.Color(0x05152e) },
      uWaterMid: { value: new THREE.Color(0x0c3d72) },
      uVeinGlow: { value: new THREE.Color(0x38bdf8) },
      uCrestGlow: { value: new THREE.Color(0x9dd8f8) },
      uOpacity: { value: 0.88 },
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
      uniform float uWind;
      uniform float uAuroraBoost;
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterMid;
      uniform vec3 uVeinGlow;
      uniform vec3 uCrestGlow;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        // 直接以世界 Z 坐标做精准互补交叉羽化（近河在 z=-6.2..-11.4 淡出，远河在 z=-5.8..-11.0 淡入）
        float frontFade = smoothstep(-5.8, -11.0, vWorldPos.z);
        float farFade = smoothstep(-22.8, -19.6, vWorldPos.z);
        float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

        // 与 createWaterPlane 保持一致的解析波纹频率与流速，确保交叉带波光自然连贯
        float spd = 0.72 + uWind * 0.55;
        vec2 wp = vWorldPos.xz;
        float w1 = sin(wp.x * 1.35 + wp.y * 0.55 + uTime * (1.55 * spd));
        float w2 = cos(wp.x * -0.78 + wp.y * 1.95 - uTime * (1.25 * spd));
        float w3 = sin(wp.x * 2.6 - wp.y * 2.2 + uTime * (1.9 * spd)) * 0.45;
        float ripple = 0.5 + 0.24 * w1 + 0.20 * w2 + 0.12 * w3;

        // 呼应 secret_far.webp 暗河水面的柔和冰蓝魔力水脉与洞深微光柱（避免过曝奶牛斑）
        float wx = wp.x + w1 * 0.28;
        float veinA = exp(-pow(sin(wx * 0.36 + wp.y * 0.24 + uTime * 0.18) * 3.4, 2.0));
        float veinB = exp(-pow(cos(wx * 0.24 - wp.y * 0.38 - uTime * 0.15) * 3.8, 2.0));
        float sluiceBeam = exp(-pow((wx - 3.6) * 0.20, 2.0)) * 0.58
                         + exp(-pow((wx + 0.6) * 0.16, 2.0)) * 0.46
                         + exp(-pow((wx + 7.8) * 0.20, 2.0)) * 0.34;

        float shimmer = smoothstep(0.58, 0.94, ripple) * sluiceBeam;
        float crystalVein = (veinA * 0.50 + veinB * 0.42) * (0.60 + 0.40 * ripple);

        float depthRatio = clamp((-vWorldPos.z - 6.0) / 16.0, 0.0, 1.0);
        vec3 col = mix(uWaterDeep, uWaterMid, 0.28 + 0.34 * depthRatio);
        col += uVeinGlow * (crystalVein * 0.36 + sluiceBeam * 0.16) * (1.0 + uAuroraBoost * 0.42);
        col += uCrestGlow * (shimmer * 0.38 + crystalVein * shimmer * 0.18);

        float alpha = frontFade * farFade * sideFade * clamp(uOpacity * (0.76 + crystalVein * 0.16 + shimmer * 0.12), 0.0, 0.94);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0.3, -1.158, -14.3);
  return { mesh, material: mat };
}

/**
 * 构建带哥特尖拱观河透窗的后壁 ShapeGeometry（无缝复用原石墙材质）
 */
function buildPiercedBackWall(THREE, tracker, { minX, maxX, minY, maxY, openings, zPos, material }) {
  const shape = new THREE.Shape();
  shape.moveTo(minX, minY);
  shape.lineTo(maxX, minY);
  shape.lineTo(maxX, maxY);
  shape.lineTo(minX, maxY);
  shape.closePath();

  for (let i = 0; i < openings.length; i++) {
    const op = openings[i];
    const hw = op.w * 0.5;
    const x0 = op.cx - hw;
    const x1 = op.cx + hw;
    const y0 = op.yBot;
    const springY = op.ySpring;
    const apexY = op.yTop;
    const rise = apexY - springY;

    const hole = new THREE.Path();
    hole.moveTo(x0, y0);
    hole.lineTo(x0, springY);
    hole.quadraticCurveTo(x0, springY + rise * 0.62, op.cx, apexY);
    hole.quadraticCurveTo(x1, springY + rise * 0.62, x1, springY);
    hole.lineTo(x1, y0);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = tracker.geo(new THREE.ShapeGeometry(shape, 18));
  remapPlanarUv(geo, minX, maxX - minX, minY, maxY - minY);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(0, 0, zPos);
  mesh.receiveShadow = true;
  return mesh;
}

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -13.0, maxX: 13.0 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'secret_layer_far';

  const rng = makeSeededRng(20261205);
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  /* ==========================================================================
   * 1. 探测 secret.js 既有封堵后壁/黑筒穹顶/暗河死端墙，执行无损可逆视廊解放
   * ========================================================================== */
  const found = {
    backWallL: null,
    backWallR: null,
    vaultRoof: null,
    cavernBack: null,
    cavernWallL: null,
    cavernWallR: null,
    caveArches: [],
    centerRibs: [],
    torchLights: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;
      if (obj.isPointLight) {
        obj.getWorldPosition(tmpPos);
        if (Math.abs(tmpPos.y - 3.15) < 0.35 && tmpPos.z < -1.5) {
          found.torchLights.push(obj);
        }
        return;
      }
      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpPos);

      // (a) 原场景误旋转成垂直阻挡幕墙的 vaultRoof（CylinderGeometry r=7.2, h=44.5, BackSide）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.radiusTop || 0) - 7.2) < 0.2 &&
        Math.abs((p.height || 0) - 44.5) < 0.5 &&
        obj.material && obj.material.side === THREE.BackSide
      ) {
        found.vaultRoof = obj;
        return;
      }

      // (b) 暗河水洞漆黑封死端壁 cavernBack（12.2 × 9.2 × 1.2 @ z=-12.1）
      if (
        gType === 'BoxGeometry' &&
        Math.abs((p.width || 0) - 12.2) < 0.2 &&
        Math.abs((p.height || 0) - 9.2) < 0.2 &&
        tmpPos.z < -10.5
      ) {
        found.cavernBack = obj;
        return;
      }

      // (c) 暗河水洞夹窄视野的直角侧壁 cavernWallL / cavernWallR（1.2 × 9.2 × 9.2 @ z=-7.8）
      if (
        gType === 'BoxGeometry' &&
        Math.abs((p.width || 0) - 1.2) < 0.15 &&
        Math.abs((p.height || 0) - 9.2) < 0.2 &&
        Math.abs((p.depth || 0) - 9.2) < 0.2 &&
        tmpPos.z < -6.0
      ) {
        if (tmpPos.x < 0) found.cavernWallL = obj;
        else found.cavernWallR = obj;
        return;
      }

      // (d) 暗河水洞 3 道偏矮圆管拱 caveArch（TorusGeometry tube≈0.46 @ z=-4.2/-7.4/-10.4）
      if (
        gType === 'TorusGeometry' &&
        Math.abs((p.tube || 0) - 0.46) < 0.06 &&
        tmpPos.z < -3.6 && tmpPos.z > -11.5
      ) {
        found.caveArches.push(obj);
        return;
      }

      // (d2) 横劈暗河正中画面 x=0.0 的悬浮中跨拱肋 rib + 锁心石 keystone（保留其余 8 道实心拱肋）
      if (
        Math.abs(tmpPos.x) < 0.25 &&
        Math.abs(tmpPos.z - 0.2) < 0.35 &&
        (
          (gType === 'TorusGeometry' && Math.abs((p.radius || 0) - 4.45) < 0.15) ||
          (gType === 'BoxGeometry' && Math.abs((p.width || 0) - 0.62) < 0.1 && tmpPos.y > 6.8)
        )
      ) {
        found.centerRibs.push(obj);
        return;
      }

      // (e) 左右主石壁 backWallL (18.0×8.8×1.2) 与 backWallR (17.6×8.8×1.2) @ z=-3.7
      if (
        gType === 'BoxGeometry' &&
        Math.abs((p.height || 0) - 8.8) < 0.15 &&
        Math.abs((p.depth || 0) - 1.2) < 0.15 &&
        Math.abs(tmpPos.z - (-3.7)) < 0.2
      ) {
        if (Math.abs((p.width || 0) - 18.0) < 0.2 && tmpPos.x < 0) {
          found.backWallL = obj;
        } else if (Math.abs((p.width || 0) - 17.6) < 0.2 && tmpPos.x > 0) {
          found.backWallR = obj;
        }
      }
    });
  }

  hideTemporarily(found.vaultRoof);
  hideTemporarily(found.cavernBack);
  hideTemporarily(found.cavernWallL);
  hideTemporarily(found.cavernWallR);
  for (let i = 0; i < found.caveArches.length; i++) {
    hideTemporarily(found.caveArches[i]);
  }
  for (let i = 0; i < found.centerRibs.length; i++) {
    hideTemporarily(found.centerRibs[i]);
  }

  // 共用地下青岩 PBR 材质（使用 worldTex.bumps/roughness，严禁把共享纹理放入 tracker.tex）
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;

  const cavernStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a263b,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.78,
    metalness: 0.10,
  }));
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263752,
    bumpMap: ashlarBump,
    bumpScale: 0.026,
    roughness: 0.68,
    metalness: 0.12,
    side: THREE.DoubleSide,
  }));
  const vaultDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x111a2b,
    roughness: 0.88,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const crystalAccentMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.58,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.86,
  }));

  /* ==========================================================================
   * 2. 左右主石壁精准开凿 4 扇哥特观河透景拱窗 + 深石窗洞内衬
   *    避开 -10.4 石碑跨、+9.8 补给箱跨、9 根扶壁柱与全部壁炬，零悬空零穿帮
   * ========================================================================== */
  const leftOpenings = [
    { cx: -15.75, w: 2.36, yBot: 1.55, ySpring: 4.35, yTop: 5.75 },
    { cx: -6.75,  w: 2.36, yBot: 1.35, ySpring: 4.45, yTop: 5.88 },
  ];
  const rightOpenings = [
    { cx: 6.75,   w: 2.36, yBot: 1.35, ySpring: 4.45, yTop: 5.88 },
    { cx: 15.75,  w: 2.36, yBot: 1.55, ySpring: 4.35, yTop: 5.75 },
  ];

  function addWindowReveals(openings) {
    const revDepth = 1.05;
    const revZ = -3.72;
    const revThick = 0.12;
    for (let i = 0; i < openings.length; i++) {
      const op = openings[i];
      const hw = op.w * 0.5;
      const sideH = op.ySpring - op.yBot + 0.12;

      const sideGeo = tracker.geo(new THREE.BoxGeometry(revThick, sideH, revDepth));
      const jL = new THREE.Mesh(sideGeo, revealStoneMat);
      jL.position.set(op.cx - hw - revThick * 0.4, (op.yBot + op.ySpring) * 0.5, revZ);
      const jR = new THREE.Mesh(sideGeo, revealStoneMat);
      jR.position.set(op.cx + hw + revThick * 0.4, (op.yBot + op.ySpring) * 0.5, revZ);

      // 厚石窗台 + 低矮古石透景护栏（赋予真实堡垒石墙厚度）
      const sill = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(op.w + 0.42, 0.22, revDepth + 0.24)),
        revealStoneMat
      );
      sill.position.set(op.cx, op.yBot - 0.08, revZ + 0.06);

      // 拱顶深石筒壁（面向洞内形成厚重石拱腹）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(hw, hw, revDepth, 16, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(op.cx, op.ySpring, revZ);
      soffit.scale.set(1.0, (op.yTop - op.ySpring) / Math.max(0.2, hw), 1.0);

      // 窗洞深处纤细古青铜哥特窗棂（2 根细棂 + 拱肩弧线，94% 透光赏景率，告别牢房铁栅感）
      const mullionMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x6b6048,
        roughness: 0.42,
        metalness: 0.72,
      }));
      const mullionGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.019, op.ySpring - op.yBot + 0.36, 6));
      for (const mx of [-hw * 0.38, hw * 0.38]) {
        const bar = new THREE.Mesh(mullionGeo, mullionMat);
        bar.position.set(op.cx + mx, (op.yBot + op.ySpring) * 0.5 + 0.14, revZ - 0.22);
        group.add(bar);
      }

      group.add(jL, jR, sill, soffit);
    }
  }

  if (found.backWallL) {
    hideTemporarily(found.backWallL);
    // 复用原墙体材质（不交 tracker.mat 托管，防止提前销毁原场景材质）
    const frontL = buildPiercedBackWall(THREE, tracker, {
      minX: -22.6, maxX: -4.6, minY: -0.6, maxY: 8.2,
      openings: leftOpenings, zPos: -3.12, material: found.backWallL.material,
    });
    const backL = buildPiercedBackWall(THREE, tracker, {
      minX: -22.6, maxX: -4.6, minY: -0.6, maxY: 8.2,
      openings: leftOpenings, zPos: -4.28, material: cavernStoneMat,
    });
    backL.rotation.y = Math.PI;
    // 修正反转后 X 坐标方向
    backL.scale.x = -1;
    group.add(frontL, backL);
    addWindowReveals(leftOpenings);
  }

  if (found.backWallR) {
    hideTemporarily(found.backWallR);
    const frontR = buildPiercedBackWall(THREE, tracker, {
      minX: 5.1, maxX: 22.7, minY: -0.6, maxY: 8.2,
      openings: rightOpenings, zPos: -3.12, material: found.backWallR.material,
    });
    const backR = buildPiercedBackWall(THREE, tracker, {
      minX: 5.1, maxX: 22.7, minY: -0.6, maxY: 8.2,
      openings: rightOpenings, zPos: -4.28, material: cavernStoneMat,
    });
    backR.rotation.y = Math.PI;
    backR.scale.x = -1;
    group.add(frontR, backR);
    addWindowReveals(rightOpenings);
  }

  /* ==========================================================================
   * 3. 重建高挑两翼岩窟穹顶与大阔口暗河冰洞天穹（彻底释放 hero/far 仰视视廊）
   * ========================================================================== */
  // 东西两翼通道高悬拱顶天花（y = 6.35，与后壁顶 y = 8.2 严密咬合并精确衔接 secret.js 实心拱肋与钟乳石）
  const wingVaultGeo = tracker.geo(new THREE.CylinderGeometry(6.8, 6.8, 17.6, 18, 1, true, 0, Math.PI));
  wingVaultGeo.rotateZ(Math.PI * 0.5);
  const vaultWingL = new THREE.Mesh(wingVaultGeo, vaultDarkMat);
  vaultWingL.position.set(-13.9, 6.35, 0.35);
  vaultWingL.scale.set(1.0, 0.38, 0.78);
  const vaultWingR = new THREE.Mesh(wingVaultGeo, vaultDarkMat);
  vaultWingR.position.set(14.5, 6.35, 0.35);
  vaultWingR.scale.set(1.0, 0.38, 0.78);
  // 中央暗河上空高挑天穹（顶高达 y = 13.8，给 far 机位留出壮阔无阻的荧光冰穹视野）
  const centerDomeGeo = tracker.geo(new THREE.CylinderGeometry(7.2, 7.2, 11.4, 18, 1, true, 0, Math.PI));
  centerDomeGeo.rotateZ(Math.PI * 0.5);
  const centerDome = new THREE.Mesh(centerDomeGeo, vaultDarkMat);
  centerDome.position.set(0.3, 11.2, 0.35);
  centerDome.scale.set(1.0, 0.36, 0.82);
  group.add(vaultWingL, vaultWingR, centerDome);

  // 暗河深处外张式多面冰岩洞壁（大幅外推至 |x| >= 19.2，使 4 扇观河哥特窗尽览 secret_far.webp 幽蓝冰窟纵深！）
  const wingWallGeo = tracker.geo(new THREE.BoxGeometry(1.4, 14.8, 13.2));
  const cavernFlankL = new THREE.Mesh(wingWallGeo, cavernStoneMat);
  cavernFlankL.position.set(-19.2, 4.8, -12.8);
  cavernFlankL.rotation.y = -0.34;
  const cavernFlankR = new THREE.Mesh(wingWallGeo, cavernStoneMat);
  cavernFlankR.position.set(19.8, 4.8, -12.8);
  cavernFlankR.rotation.y = 0.34;
  group.add(cavernFlankL, cavernFlankR);

  // 沿外张岩壁底部与实心拱缘点缀车床雕刻冰晶簇（严格根植于实体岩壁，零平底圆锥悬空！）
  const farIcicleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.08, 0.42),
    new THREE.Vector2(0.18, 1.05),
    new THREE.Vector2(0.28, 1.72),
    new THREE.Vector2(0.42, 2.25),
    new THREE.Vector2(0.002, 2.38),
  ];
  const farIcicleGeo = tracker.geo(new THREE.LatheGeometry(farIcicleProfile, 7));
  farIcicleGeo.translate(0, -2.25, 0);
  const farIcicleSpecs = [
    // 严格根植于远端外张冰岩洞壁脚（|x| >= 17.8，向上生长）
    [-18.0, -1.25, -13.2, 1.35, -1.15],
    [-17.4, -1.25, -16.4, 1.25, -1.05],
    [18.6,  -1.25, -13.0, 1.32, -1.12],
    [18.0,  -1.25, -16.2, 1.22, -1.02],
  ];
  const farIcicleInst = new THREE.InstancedMesh(farIcicleGeo, crystalAccentMat, farIcicleSpecs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < farIcicleSpecs.length; i++) {
    const [ix, iy, iz, sr, sh] = farIcicleSpecs[i];
    dummy.position.set(ix, iy, iz);
    dummy.rotation.set(sh < 0 ? Math.PI : 0, i * 0.9, (i % 2 === 0 ? 1 : -1) * 0.14);
    dummy.scale.set(sr, Math.abs(sh), sr);
    dummy.updateMatrix();
    farIcicleInst.setMatrixAt(i, dummy.matrix);
  }
  farIcicleInst.instanceMatrix.needsUpdate = true;
  group.add(farIcicleInst);

  /* ==========================================================================
   * 4. 高清手绘全景弧幕（assets/world3d/backdrops/secret_far.webp）
   *    基准：z = -23.0, ARC_CENTER_Z = 22.0 => curveRadius = 45.0
   *    width = 50.0, height = 24.5, y = 5.4 => y ∈ [-6.85, +17.65]
   *    画面水岸线 (v≈0.24) 精准落于 y = -0.97，无缝延展原暗河水面 (y=-1.16)
   *    上部荧光冰晶穹顶直抵 y=+17.65，完整铺满 hero 与 far 仰视机位天际
   * ========================================================================== */
  const ARC_CENTER_Z = 22.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0.3, 5.4, -23.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/secret_far.webp',
    fallbackType: 'cave',
    width: 50.0,
    height: 24.5,
    curveRadius: ARC_CENTER_Z - (-23.0),
    fog: false,
    opacity: 1.0,
    tint: 0xdff2ff,
    edgeFade: false,
    emissiveMap: null,
    emissiveIntensity: 0.78,
    parallax: 0.13,
    segsX: 38,
    segsY: 6,
    depthWrite: true,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 5. 暗河延伸荧光倒影波带（GLSL Shader，z ∈ [-10.0, -22.6], y = -1.145）
   * ========================================================================== */
  const farRiverBand = createFarRiverExtensionBand(THREE, tracker);
  group.add(farRiverBand.mesh);

  /* ==========================================================================
   * 6. 双层幽蓝地下冷雾带（同心弧幕 GLSL，水平缓行，通透烘托空间纵深）
   * ========================================================================== */
  const mistTexA = createSubterraneanMistTex(THREE, tracker, 613, 'cyan');
  const mistTexB = createSubterraneanMistTex(THREE, tracker, 887, 'deep');

  function buildMistBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 28, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0x7dd3fc) },
        uOpacity: { value: baseOpacity },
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
        uniform float uOffset;
        uniform float uRepeatX;
        uniform vec3 uTint;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec4 texel = texture2D(uMap, vec2(vUv.x * uRepeatX + uOffset, vUv.y));
          float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float vertFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(texel.rgb * uTint, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0.3, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const mistBands = [];
  if (mistTexA) {
    mistBands.push(buildMistBand({
      zPos: -19.2,
      yPos: 0.45,
      width: 42.0,
      height: 5.2,
      tex: mistTexA,
      repeatX: 1.45,
      speed: 0.006,
      baseOpacity: 0.26,
    }));
  }
  if (mistTexB) {
    mistBands.push(buildMistBand({
      zPos: -14.8,
      yPos: -0.15,
      width: 34.0,
      height: 3.8,
      tex: mistTexB,
      repeatX: 1.75,
      speed: -0.0085,
      baseOpacity: 0.22,
    }));
  }

  /* ==========================================================================
   * 7. 远景荧光冰晶星点与暗河纵深体积冷光尘（R7）
   * ========================================================================== */
  const densityScale = isSoftware ? 0.65 : 1.0;
  const crystalStars = createCavernCrystalStars(THREE, tracker, rng, densityScale);
  group.add(crystalStars.points);

  const farDustHandles = [];
  const farDustSpecs = [
    { x: 0.3, y: 2.6, z: -7.6, w: 9.8, h: 6.4, d: 4.8, count: 68, seed: 801 },
    { x: 0.3, y: 3.4, z: -13.8, w: 14.5, h: 7.2, d: 5.2, count: 76, seed: 809 },
  ];
  for (let i = 0; i < farDustSpecs.length; i++) {
    const ds = farDustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ds.count * densityScale),
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: [0x7dd3fc, 0xbae6fd, 0x38bdf8, 0xe0f7ff],
      size: 21,
      opacity: 0.56,
      speed: 0.24,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    farDustHandles.push(dm);
  }

  // 远景洞口深处柔和幽蓝大气背光（零 PointLight，纯加色精灵烘托空间空气透视）
  const glowDiscShared = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const cavernBackGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscShared,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const cavernBackGlow = new THREE.Sprite(cavernBackGlowMat);
  cavernBackGlow.position.set(2.4, 2.2, -18.2);
  cavernBackGlow.scale.set(18.0, 9.5, 1);
  group.add(cavernBackGlow);

  /* ==========================================================================
   * 8. 零每帧 GC 动态更新循环 update(dt, elapsed, env) 与无损释放 dispose()
   * ========================================================================== */
  const camMinX = Number.isFinite(camMeta.minX) ? camMeta.minX : -13.0;
  const camMaxX = Number.isFinite(camMeta.maxX) ? camMeta.maxX : 13.0;
  let smoothCamX = 0;
  let hasInitCam = false;

  const colDawnBackdrop = new THREE.Color(0xe6f5ff);
  const colDuskBackdrop = new THREE.Color(0xcce2ff);
  const colNightBackdrop = new THREE.Color(0xbce6ff);
  const colFlash = new THREE.Color(0xe8f9ff);

  const colMistBase = new THREE.Color(0x7dd3fc);
  const colMistAurora = new THREE.Color(0x99f6e4);
  const tmpColA = new THREE.Color();

  function sampleTorchAuroraLevel() {
    if (!found.torchLights.length) return 0;
    let sum = 0;
    for (let i = 0; i < found.torchLights.length; i++) {
      sum += found.torchLights[i].intensity || 0;
    }
    const avg = sum / found.torchLights.length;
    return THREE.MathUtils.clamp((avg - 0.65) / 2.6, 0, 1);
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength !== undefined ? e.windStrength : 0.30);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const aurora = sampleTorchAuroraLevel();

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 更新地下荧光冰晶大拱洞全景弧幕（始终保持幽蓝清透，不因地下夜晚过暗）
    backdropPivot.position.x = 0.3 + smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(colDawnBackdrop);
      if (dusk > 0.01) tmpColA.lerp(colDuskBackdrop, dusk * 0.55);
      if (night > 0.01) tmpColA.lerp(colNightBackdrop, night * 0.65);
      if (lightning > 0.01) tmpColA.lerp(colFlash, lightning * 0.42);
      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const pulse = 0.96 + 0.04 * Math.sin(elapsed * 1.45);
      const baseEmit = 0.72 + aurora * 0.24 - fog * 0.06 + lightning * 0.32;
      backdrop.material.emissiveIntensity = baseEmit * pulse;
    }

    // 2. 更新暗河延展镜面荧光波带
    const uRiv = farRiverBand.material.uniforms;
    uRiv.uTime.value = elapsed;
    uRiv.uWind.value = wind;
    uRiv.uAuroraBoost.value = aurora;
    uRiv.uOpacity.value = THREE.MathUtils.clamp(0.86 - fog * 0.14 + aurora * 0.08, 0.55, 0.94);

    // 3. 更新多层幽蓝冷雾带
    tmpColA.copy(colMistBase).lerp(colMistAurora, aurora * 0.55);
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      mb.offset = (mb.offset + safeDt * mb.speed * (0.75 + wind * 0.95)) % 1.0;
      mb.mat.uniforms.uOffset.value = mb.offset;
      mb.mat.uniforms.uTint.value.copy(tmpColA);
      mb.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(
        mb.baseOpacity * (0.85 + fog * 0.55 + aurora * 0.32),
        0.10,
        0.52
      );
      mb.mesh.position.x = 0.3 + smoothCamX * (0.16 - i * 0.05);
    }

    // 4. 更新远景荧光冰晶星点、冰棱自发光与深洞大气背光
    crystalStars.material.uniforms.uTime.value = elapsed;
    crystalStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      0.78 + night * 0.18 + aurora * 0.36 + lightning * 0.25 - fog * 0.16,
      0.42,
      1.35
    );
    crystalAccentMat.emissiveIntensity = 0.52 + 0.16 * Math.sin(elapsed * 1.8) + aurora * 0.55;
    cavernBackGlowMat.opacity = THREE.MathUtils.clamp(
      (0.18 + aurora * 0.16 + fog * 0.06) * (0.92 + 0.08 * Math.sin(elapsed * 1.2)),
      0.10,
      0.42
    );

    // 5. 更新暗河纵深体积冷光尘
    for (let i = 0; i < farDustHandles.length; i++) {
      farDustHandles[i].update(safeDt, elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    if (group.parent) group.parent.remove(group);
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
 * js/world3d/layers/secret/near.js
 * 公爵府 · 地下秘道与暗河（secret）— 前景框景与中景建筑/湿石地坪精修层
 *
 * 严格约束：
 *   - 零 import、零新增 PointLight、纯 LF、全部新建资源交由 H.createTracker() 托管
 *   - R2 前景湿滑滴水哥特石拱框景（z > walkBounds.maxZ），绝对留空中央步行通道及 hero/near/props/far 四机位视线
 *   - R3 中景暗河巨型哥特石洞主拱、4 扇观河透窗拱套、PBR bump/roughness 石壁扶壁柱精修、石桥修边；
 *        可逆隐藏原场景 6 座壁炬粗糙圆锥火焰与 84 簇低模十二面体苔藓占位物，替换为柔光魔晶冰焰与手绘湿苔叶簇
 *   - R4 4 处有机幽蓝倒影镜滩（H.createWetPuddleMirror，可逆替代平坦圆洼）+ 全场接触阴影贴花（去悬浮）
 *   - R6 褪色皇家蓝古纹章垂幔（H.createDrapedFabricBanner）+ R7 秘道体积冷光尘 + 滴水柱微涟漪
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const walkBounds = sceneMeta.walkBounds || { minX: -18, maxX: 18, minZ: -2.2, maxZ: 2.6 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'secret_layer_near';

  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  // 共用 PBR 纹理引用（严禁将共享 worldTex 贴图放进 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const roughCobble = (worldTex && worldTex.roughness && worldTex.roughness.cobble) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscShared = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 协调配色体系：幽冷青石 + 冰蓝魔晶 + 褪色皇家蓝 + 古青铜/黯金（严禁突兀荧光粉）
  const wetSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26344d,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughAshlar,
    roughness: 0.56,
    metalness: 0.14,
  }));
  const darkMasonryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2639,
    bumpMap: bumpCobble,
    bumpScale: 0.028,
    roughnessMap: roughCobble,
    roughness: 0.64,
    metalness: 0.12,
  }));
  const trimSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4d6b,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughness: 0.48,
    metalness: 0.18,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a659,
    roughness: 0.34,
    metalness: 0.84,
  }));
  const ironGrateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2230,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.42,
    metalness: 0.84,
  }));
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa5e4ff,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.82,
  }));

  // 雕刻有机渐变冰棱车床几何（根部扩口嵌合石拱腹，尖端自然收细，绝无平切圆锥悬空感）
  const sculptedIcicleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.18),
    new THREE.Vector2(0.052, 0.45),
    new THREE.Vector2(0.084, 0.74),
    new THREE.Vector2(0.125, 0.96),
    new THREE.Vector2(0.148, 1.06),
    new THREE.Vector2(0.002, 1.08),
  ];
  const sculptedIcicleGeo = tracker.geo(new THREE.LatheGeometry(sculptedIcicleProfile, 7));
  sculptedIcicleGeo.translate(0, -1.02, 0);

  // 柔和径向羽化湿洼透明遮罩（headless Node 安全）
  let puddleFeatherAlpha = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const fc = document.createElement('canvas');
    fc.width = 128;
    fc.height = 128;
    const fctx = fc.getContext('2d');
    if (fctx) {
      const grad = fctx.createRadialGradient(64, 64, 14, 64, 64, 62);
      grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      grad.addColorStop(0.58, 'rgba(220,220,220,0.88)');
      grad.addColorStop(0.84, 'rgba(110,110,110,0.42)');
      grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
      fctx.fillStyle = '#000000';
      fctx.fillRect(0, 0, 128, 128);
      fctx.fillStyle = grad;
      fctx.fillRect(0, 0, 128, 128);
      puddleFeatherAlpha = tracker.tex(new THREE.CanvasTexture(fc));
      puddleFeatherAlpha.needsUpdate = true;
    }
  }

  const foliageAnimators = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const crystalTorchUnits = [];

  /* ==========================================================================
   * 1. 扫描 built.group，可逆隐藏低模占位物：
   *    - 6 座魔导壁炬的 18 个硬圆锥火焰（替换为柔光魔晶焰芯 + GLSL 流焰，同步连锁引燃状态！）
   *    - 84 簇低模十二面体占位苔藓（替换为高精冷青湿苔叶簇）
   *    - 4 块平坦单色圆积水（替换为有机高反光 H.createWetPuddleMirror）
   *    - 2 块前景粗糙十二面体暗岩（替换为对称滴水哥特石拱框）
   * ========================================================================== */
  const torchGroupsFound = [];
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;
      // 探测 6 座壁炬容器 Group（直接包含 PointLight + 3 个 ConeGeometry 火焰）
      if (obj.isGroup && Array.isArray(obj.children) && obj.children.length >= 6) {
        let pLight = null;
        const cones = [];
        for (let i = 0; i < obj.children.length; i++) {
          const ch = obj.children[i];
          if (ch.isPointLight) pLight = ch;
          if (ch.isMesh && ch.geometry && ch.geometry.type === 'ConeGeometry') {
            const r = ch.geometry.parameters && ch.geometry.parameters.radius;
            if (r && r >= 0.07 && r <= 0.25) cones.push(ch);
          }
        }
        if (pLight && cones.length === 3) {
          obj.getWorldPosition(tmpW);
          if (Math.abs(tmpW.z) > 2.0 && Math.abs(tmpW.x) > 2.5 && Math.abs(tmpW.x) < 15.0) {
            torchGroupsFound.push({ grp: obj, light: pLight, cones, wx: tmpW.x, wz: tmpW.z });
          }
        }
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 低模 84 簇十二面体苔藓 InstancedMesh
      if (obj.isInstancedMesh && gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 0.11) < 0.02) {
        hideTemporarily(obj);
        return;
      }

      // 前景两侧粗糙十二面体暗岩 (x = ±15.8, z = 4.4)
      if (gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 1.15) < 0.1 && tmpW.z > 3.8) {
        hideTemporarily(obj);
        return;
      }

      // 4 块平坦简陋圆盘积水 (CircleGeometry r=1, y=0.015)
      if (gType === 'CircleGeometry' && Math.abs((p.radius || 0) - 1.0) < 0.05 && Math.abs(tmpW.y - 0.015) < 0.01) {
        hideTemporarily(obj);
      }
    });
  }

  /* ==========================================================================
   * 2. R2 电影级前景框景（z > walkBounds.maxZ = 2.6，严留中央通行与 4 机位零遮挡）
   *    主景双翼位于 x = -6.35 / +6.65, z = 4.35（距 near/props 视锥外缘 > 2.8m）
   *    东西远端双翼位于 x = -16.2 / +16.2, z = 4.35（替代旧十二面体暗岩）
   * ========================================================================== */
  const fgZ = Math.max((walkBounds.maxZ || 2.6) + 1.75, 4.35);
  const fgDripSources = [];

  function addForegroundStoneArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.55,
      height = 6.9,
      frameWidth = 0.44,
      depth = 0.54,
      icicleCount = 4,
      seed = 11,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.18, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.58,
      color: 0x26344d,
      accentColor: 0xc9a659,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 深入地下/暗河的实心潮湿石墩基座（绝对杜绝前景拱底悬空）
    const spanW = width + frameWidth * 2 + 0.52;
    const pier = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 1.45, depth + 0.56)),
      darkMasonryMat
    );
    pier.position.set(0, -0.70, 0);
    const pierCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.16, 0.18, depth + 0.68)),
      trimSlateMat
    );
    pierCap.position.set(0, 0.05, 0);
    wing.add(pier, pierCap);

    // 拱角垂挂有机车床雕刻透明冰晶钟乳棱（根部精准嵌入前景哥特拱腹内缘）
    const wSpring = height * 0.58;
    const wApex = height - frameWidth * 1.15;
    const wRise = wApex - wSpring;
    for (let i = 0; i < icicleCount; i++) {
      const t = (i + 0.5) / icicleCount;
      const ix = (t - 0.5) * width * 0.78;
      const u = Math.sqrt(Math.max(0.02, 1 - Math.abs(ix) / (width * 0.5)));
      const om = 1 - u;
      const archY = om * om * wSpring + 2 * om * u * (wSpring + wRise * 0.62) + u * u * wApex;
      const ih = 0.68 + (i % 2) * 0.36 + (1 - Math.abs(t - 0.5) * 2) * 0.28;
      const ic = new THREE.Mesh(sculptedIcicleGeo, icicleMat);
      ic.position.set(ix, archY + 0.12, (i % 2 === 0 ? 1 : -1) * 0.06);
      ic.scale.set(0.76 + (i % 2) * 0.22, ih, 0.76 + (i % 2) * 0.22);
      wing.add(ic);
    }

    // 拱顶内侧垂落幽青暗苔垂藤（统一冷青色调，零突兀杂色）
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: width * 0.86,
      height: 2.35,
      depth: 0.46,
      layers: 5,
      color: 0x5c96a8,
      swayAmp: 0.045,
      seed,
      withShadow: false,
    });
    vine.position.set(0, height * 0.84, 0.08);
    wing.add(vine);
    foliageAnimators.push(vine);

    // 拱脚潮湿低矮冰苔丛
    const footMoss = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 1.35,
      height: 0.78,
      depth: 0.95,
      layers: 5,
      color: 0x6ea8c4,
      swayAmp: 0.025,
      seed: seed + 17,
      withShadow: false,
    });
    footMoss.position.set(x < 0 ? width * 0.25 : -width * 0.25, 0.06, 0.05);
    wing.add(footMoss);
    foliageAnimators.push(footMoss);

    // 柱脚贴地接触阴影
    const sh = H.createContactShadowDecal(tracker, { w: spanW + 0.6, d: depth + 1.1, opacity: 0.48, y: 0.012, shape: 'rect' });
    sh.position.set(0, 0.19, 0);
    wing.add(sh);

    group.add(wing);

    // 记录前景滴水点（在世界坐标中定时落下细长水柱）
    const innerDir = x < 0 ? 1 : -1;
    fgDripSources.push({
      x: x + innerDir * 0.72,
      topY: height * 0.76,
      floorY: Math.abs(x) < 7.5 ? -1.14 : 0.02,
      z: z - 0.18,
    });
  }

  // 主画面左右对称前景滴水石拱（充分外拓至极左右画面外缘 x = -8.75 / +9.05，彻底敞开中景桥梁与暗河全景）
  addForegroundStoneArchWing(-8.75, fgZ + 0.22, 0.42, { width: 2.55, height: 7.2, seed: 21 });
  addForegroundStoneArchWing(9.05,  fgZ + 0.22, -0.42, { width: 2.55, height: 7.2, seed: 37 });
  // 东西远端收边滴水石拱（取代旧低模暗岩，贴靠极外缘）
  addForegroundStoneArchWing(-17.6, fgZ + 0.05, 0.42, { width: 2.35, height: 6.6, icicleCount: 3, seed: 53 });
  addForegroundStoneArchWing(17.6,  fgZ + 0.05, -0.42, { width: 2.35, height: 6.6, icicleCount: 3, seed: 69 });

  // 前景轻量动画滴水柱 + 落地水面微涟漪（零每帧 GC）
  const dripDropGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.022, 0.28, 6));
  const dripDropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dripRingGeo = tracker.geo(new THREE.RingGeometry(0.68, 1.0, 20));
  dripRingGeo.rotateX(-Math.PI * 0.5);

  const fgDrips = fgDripSources.map((src, i) => {
    const drop = new THREE.Mesh(dripDropGeo, dripDropMat);
    drop.position.set(src.x, src.topY, src.z);
    const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(dripRingGeo, ringMat);
    ring.position.set(src.x, src.floorY + 0.015, src.z);
    ring.scale.setScalar(0.06);
    group.add(drop, ring);
    return {
      src,
      drop,
      ring,
      ringMat,
      y: src.topY,
      vy: 0,
      wait: 0.6 + i * 0.92,
      rippleAge: 9.0,
    };
  });

  /* ==========================================================================
   * 3. R3 中景暗河大拱洞、4 扇观河透窗石框、扶壁柱精修与石桥防滑修边
   * ========================================================================== */

  // 3a. 暗河洞口巨型哥特石洞主拱（x = 0.3, z = -3.88，净宽 10.4m，高 11.2m，单体连续倒角拱框住 secret_far.webp）
  const riverMouthArch = H.createExtrudedGothicArch(tracker, {
    width: 10.4,
    height: 11.2,
    frameWidth: 0.56,
    depth: 0.86,
    springRatio: 0.62,
    color: 0x26364f,
    accentColor: 0xc9a659,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  riverMouthArch.position.set(0.3, -0.25, -3.88);
  group.add(riverMouthArch);

  // 主拱双脚深入驳岸水线的实心基墩（杜绝低机位拱脚悬空）
  const mouthFootingGeo = tracker.geo(new THREE.BoxGeometry(1.12, 1.85, 1.18));
  [-5.18, 5.78].forEach((fx) => {
    const mf = new THREE.Mesh(mouthFootingGeo, darkMasonryMat);
    mf.position.set(fx, -1.12, -3.88);
    group.add(mf);
  });

  // 暗河主拱内缘倒悬有机雕刻冰晶钟乳（8 根，100% 沿主拱真实二次贝塞尔拱腹嵌固，零悬空圆锥）
  const mSpringY = 6.694;
  const mApexY = 10.306;
  const mRise = mApexY - mSpringY;
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    const dx = (t - 0.5) * 8.4;
    const ix = 0.3 + dx;
    const u = Math.sqrt(Math.max(0.04, 1 - Math.abs(dx) / 5.2));
    const om = 1 - u;
    const archY = om * om * mSpringY + 2 * om * u * (mSpringY + mRise * 0.62) + u * u * mApexY;
    const len = 0.68 + (i % 3) * 0.28;
    const ic = new THREE.Mesh(sculptedIcicleGeo, icicleMat);
    ic.position.set(ix, archY + 0.14, -3.88 + (i % 2 === 0 ? 0.12 : -0.12));
    ic.scale.set(0.84 + (i % 2) * 0.22, len, 0.84 + (i % 2) * 0.22);
    group.add(ic);
  }

  // 3b. 后壁 4 扇观河透景哥特拱窗外框（精准贴合 far.js 开孔，消除平板石墙感）
  const windowArchSpecs = [
    { x: -15.75, y: 1.50, w: 2.38, h: 4.30 },
    { x: -6.75,  y: 1.30, w: 2.38, h: 4.62 },
    { x: 6.75,   y: 1.30, w: 2.38, h: 4.62 },
    { x: 15.75,  y: 1.50, w: 2.38, h: 4.30 },
  ];
  for (let i = 0; i < windowArchSpecs.length; i++) {
    const wa = windowArchSpecs[i];
    const wArch = H.createExtrudedGothicArch(tracker, {
      width: wa.w,
      height: wa.h,
      frameWidth: 0.24,
      depth: 0.34,
      springRatio: 0.66,
      color: 0x334563,
      accentColor: 0xc9a659,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wArch.position.set(wa.x, wa.y, -3.14);
    group.add(wArch);
  }

  // 3c. 后壁 8 根扶壁柱 PBR 浮雕线脚、湿润柱础与古青铜束环
  const pilasterXs = [-18.0, -13.5, -9.0, -4.5, 4.5, 9.0, 13.5, 18.0];
  const flutingGeo = tracker.geo(new THREE.BoxGeometry(0.16, 5.15, 0.22));
  const collarBandGeo = tracker.geo(new THREE.BoxGeometry(1.06, 0.10, 1.08));
  const baseWaterlineGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 1.20));
  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    for (const side of [-0.36, 0.36]) {
      const flute = new THREE.Mesh(flutingGeo, wetSlateMat);
      flute.position.set(px + side, 2.82, -2.70);
      group.add(flute);
    }
    const baseRim = new THREE.Mesh(baseWaterlineGeo, darkMasonryMat);
    baseRim.position.set(px, 0.12, -3.02);
    const bronzeBand = new THREE.Mesh(collarBandGeo, bronzeMat);
    bronzeBand.position.set(px, 5.26, -3.02);
    group.add(baseRim, bronzeBand);
  }

  // 3d. 石拱小桥南北两侧防滑条石压顶 + 东西石板通道防滑条石修边与排水格栅（InstancedMesh 合批）
  const trimStripGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.055, 0.22));
  const grateGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.032, 0.24));
  const tmpO = new THREE.Object3D();

  const trimCoords = [];
  for (let x = -17.2; x <= -5.0; x += 0.95) {
    trimCoords.push([x, -2.38], [x, 2.74]);
  }
  for (let x = 5.6; x <= 17.2; x += 0.95) {
    trimCoords.push([x, -2.38], [x, 2.74]);
  }
  const trimInst = new THREE.InstancedMesh(trimStripGeo, trimSlateMat, trimCoords.length);
  for (let i = 0; i < trimCoords.length; i++) {
    tmpO.position.set(trimCoords[i][0], 0.025, trimCoords[i][1]);
    tmpO.rotation.set(0, 0, 0);
    tmpO.scale.set(1, 1, 1);
    tmpO.updateMatrix();
    trimInst.setMatrixAt(i, tmpO.matrix);
  }
  trimInst.instanceMatrix.needsUpdate = true;
  group.add(trimInst);

  const grateXs = [-14.8, -11.2, -7.8, 7.8, 11.4, 14.8];
  const grateInst = new THREE.InstancedMesh(grateGeo, ironGrateMat, grateXs.length * 2);
  let gi = 0;
  for (let i = 0; i < grateXs.length; i++) {
    for (const gz of [-2.46, 2.82]) {
      tmpO.position.set(grateXs[i], 0.028, gz);
      tmpO.rotation.set(0, 0, 0);
      tmpO.scale.set(1, 1, 1);
      tmpO.updateMatrix();
      grateInst.setMatrixAt(gi++, tmpO.matrix);
    }
  }
  grateInst.instanceMatrix.needsUpdate = true;
  group.add(grateInst);

  /* ==========================================================================
   * 4. 可逆替换 6 座壁炬粗糙圆锥硬火焰 → 雕面魔晶冰焰芯 + 柔光 GLSL 冰焰光幕
   *    自动读取原壁炬 PointLight 强度，100% 同步「极光蓝廊」连锁引燃动画！
   * ========================================================================== */
  const flameCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const runeRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.012, 6, 20));
  const softFlamePlaneGeo = tracker.geo(new THREE.PlaneGeometry(0.76, 1.18));

  for (let i = 0; i < torchGroupsFound.length; i++) {
    const tf = torchGroupsFound[i];
    for (let c = 0; c < tf.cones.length; c++) {
      hideTemporarily(tf.cones[c]);
    }

    const isBridgeSide = Math.abs(tf.wx) < 4.0;
    const fz = isBridgeSide ? 0 : 0.22;

    const unit = new THREE.Group();
    unit.position.set(tf.wx, 2.86, tf.wz + fz);

    // 多面冰晶芯（中央自发光晶核）
    const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.2,
      roughness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    }));
    const coreCrystal = new THREE.Mesh(flameCrystalGeo, coreMat);
    coreCrystal.scale.set(0.85, 1.55, 0.85);
    coreCrystal.position.y = 0.14;

    // 旋转青铜微符文环
    const ring = new THREE.Mesh(runeRingGeo, bronzeMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.08;

    // 自定义 GLSL 柔光羽化流体魔焰光幕（双十字正交面，彻底消灭硬锥边！）
    const veilMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uLevel: { value: 0.25 },
        uPhase: { value: i * 1.37 },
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
        uniform float uLevel;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv;
          float sway = sin(p.y * 5.2 - uTime * 4.4 + uPhase) * 0.08 * p.y;
          float dx = abs(p.x - 0.5 + sway);
          float taper = mix(0.32, 0.04, pow(p.y, 0.85));
          float body = smoothstep(taper, 0.0, dx) * smoothstep(0.0, 0.18, p.y) * smoothstep(1.0, 0.22, p.y);
          float flicker = 0.84 + 0.16 * sin(uTime * 8.2 + p.y * 6.0 + uPhase);
          vec3 col = mix(vec3(0.08, 0.56, 0.96), vec3(0.75, 0.97, 1.0), smoothstep(0.08, 0.55, body));
          float alpha = body * flicker * clamp(0.28 + uLevel * 0.72, 0.22, 0.96);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (0.9 + uLevel * 0.45), alpha);
        }
      `,
    }));
    const veilA = new THREE.Mesh(softFlamePlaneGeo, veilMat);
    veilA.position.y = 0.36;
    const veilB = new THREE.Mesh(softFlamePlaneGeo, veilMat);
    veilB.position.y = 0.36;
    veilB.rotation.y = Math.PI * 0.5;

    unit.add(coreCrystal, ring, veilA, veilB);
    group.add(unit);

    crystalTorchUnits.push({
      light: tf.light,
      coreCrystal,
      coreMat,
      ring,
      veilA,
      veilB,
      veilMat,
      phase: i * 1.37,
    });
  }

  /* ==========================================================================
   * 5. 替换低模十二面体苔藓 → 手绘冷青湿苔叶簇（桥墩、桥栏根部与驳岸湿壁）
   * ========================================================================== */
  // 桥墩外侧石缝与驳岸湿壁冷青湿苔叶簇（避开桥头四角立柱正心，自然贴靠外侧砖石接缝）
  const mossSpots = [
    { x: -4.68, y: 0.02, z: -2.06, w: 0.92, h: 0.50, style: 'frostBloom', seed: 301 },
    { x: -4.68, y: 0.02, z: 2.38,  w: 0.92, h: 0.48, style: 'ivy',        seed: 302 },
    { x: 5.28,  y: 0.02, z: -2.06, w: 0.94, h: 0.50, style: 'ivy',        seed: 303 },
    { x: 5.28,  y: 0.02, z: 2.38,  w: 0.92, h: 0.48, style: 'frostBloom', seed: 304 },
    { x: -4.42, y: -0.58, z: -3.45, w: 1.40, h: 0.80, style: 'ivy',       seed: 305 },
    { x: 5.02,  y: -0.58, z: -3.45, w: 1.40, h: 0.80, style: 'ivy',       seed: 306 },
  ];
  for (let i = 0; i < mossSpots.length; i++) {
    const ms = mossSpots[i];
    const clump = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: ms.style,
      width: ms.w,
      height: ms.h,
      depth: 0.72,
      layers: 5,
      color: ms.style === 'ivy' ? 0x4b8796 : 0x62a8c9,
      swayAmp: 0.024,
      seed: ms.seed,
      withShadow: false,
    });
    clump.position.set(ms.x, ms.y, ms.z);
    group.add(clump);
    foliageAnimators.push(clump);
  }

  // 暗河驳岸两侧垂水冷青苔藤（向下轻拂水面）
  [
    { x: -4.32, y: 0.02, z: -2.45, seed: 321 },
    { x: -4.32, y: 0.02, z: 2.55,  seed: 322 },
    { x: 4.92,  y: 0.02, z: -2.45, seed: 323 },
    { x: 4.92,  y: 0.02, z: 2.55,  seed: 324 },
  ].forEach((vr) => {
    const v = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.15,
      height: 1.12,
      depth: 0.28,
      layers: 4,
      color: 0x4c8a9b,
      swayAmp: 0.036,
      seed: vr.seed,
      withShadow: false,
    });
    v.position.set(vr.x, vr.y, vr.z);
    v.rotation.y = vr.x < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(v);
    foliageAnimators.push(v);
  });

  /* ==========================================================================
   * 6. R4 地坪柔化冷青湿石镜滩（4 处，opacity <= 0.36、羽化湿边、冷石色系，自然融于地坪）
   * ========================================================================== */
  const puddleConfigs = [
    { x: -12.25, z: 0.85,  rx: 1.55, rz: 0.88, col: 0x1d314a, baseOp: 0.31, seed: 41 },
    { x: -7.15,  z: -0.45, rx: 1.24, rz: 0.74, col: 0x223854, baseOp: 0.29, seed: 47 },
    { x: 7.65,   z: 0.62,  rx: 1.40, rz: 0.82, col: 0x1d314a, baseOp: 0.31, seed: 53 },
    { x: 13.15,  z: -0.32, rx: 1.48, rz: 0.84, col: 0x223854, baseOp: 0.29, seed: 59 },
  ];
  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      lampColor: 0x38bdf8, // 地下魔晶冷蓝倒影，告别户外暖黄路灯反光
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: true, // 地下洞顶滴水轻漪常驻
      y: 0.016,
    });
    // 叠加径向羽化遮罩并调柔外圈湿边，消除生硬贴片边缘
    if (puddle.material && puddleFeatherAlpha) {
      puddle.material.alphaMap = puddleFeatherAlpha;
      puddle.material.roughness = 0.07;
      puddle.material.needsUpdate = true;
    }
    if (puddle.children && puddle.children[0] && puddle.children[0].material) {
      puddle.children[0].material.color.setHex(0x132032);
      puddle.children[0].material.opacity = 0.14;
      if (puddleFeatherAlpha) {
        puddle.children[0].material.alphaMap = puddleFeatherAlpha;
        puddle.children[0].material.needsUpdate = true;
      }
    }
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 全场所有柱脚、门框、铭文碑、箱柜、桥头墩与立柱火炬铺设贴地接触阴影（彻底去悬浮）
  function addShadow(x, z, w, d, opacity = 0.46, shape = 'oval', y = 0.010) {
    const sh = H.createContactShadowDecal(tracker, {
      w, d, opacity, y, shape, color: 0x060c18,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 8 根后壁扶壁柱脚
  for (let i = 0; i < pilasterXs.length; i++) {
    addShadow(pilasterXs[i], -2.85, 1.55, 1.45, 0.50, 'rect');
  }
  // 初代公爵密文碑底座 (-10.4, -2.92) & 应急逃生补给箱区 (9.8, -2.4)
  addShadow(-10.4, -2.68, 3.25, 1.35, 0.54, 'rect');
  addShadow(9.8,   -2.32, 3.35, 1.65, 0.52, 'rect');
  // 桥头 4 座冷青石桥头柱脚阴影（对齐实际桥头新石墩坐标）
  [[-4.22, -1.41], [-4.22, 1.81], [4.82, -1.41], [4.82, 1.81]].forEach(([bx, bz]) => {
    addShadow(bx, bz, 0.88, 0.88, 0.46, 'rect');
  });
  // 左右双出口石门框柱脚
  [[-18.3, -1.45], [-18.3, 1.85], [18.3, -1.65], [18.3, 2.05]].forEach(([ex, ez]) => {
    addShadow(ex, ez, 1.35, 1.35, 0.50, 'rect');
  });
  // 东侧逃生铁栅漏入的冷白风雪微光地映（零 PointLight）
  if (glowDiscShared) {
    const snowPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const snowPool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 4.2)), snowPoolMat);
    snowPool.rotation.x = -Math.PI * 0.5;
    snowPool.position.set(15.6, 0.015, 0.2);
    group.add(snowPool);
  }

  /* ==========================================================================
   * 7. R6 褪色皇家蓝维斯特利亚雪花纹章垂幔（严格低于柱头 y <= 4.92 并前移出石帽，统一 'snowflake' 族徽）
   * ========================================================================== */
  const bannerSpecs = [
    { x: -12.80, y: 4.88, z: -2.94, w: 0.82, h: 2.35, emblem: 'snowflake' },
    { x: -4.50,  y: 4.86, z: -2.38, w: 0.86, h: 2.65, emblem: 'snowflake' },
    { x: 4.50,   y: 4.86, z: -2.38, w: 0.86, h: 2.65, emblem: 'snowflake' },
    { x: 12.65,  y: 4.88, z: -2.94, w: 0.82, h: 2.35, emblem: 'snowflake' },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: '#193b82', // 地下岁月略微褪色的皇家深蓝
      accentColor: '#c9a659',  // 古青铜暗金滚边
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.4 });
  }

  /* ==========================================================================
   * 8. R7 秘道中景幽蓝荧光浮尘与东门冷风雪尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const densityScale = isSoftware ? 0.65 : 1.0;
  const nearDustSpecs = [
    { x: 0.3,   y: 2.4, z: -0.4, w: 8.6, h: 4.8, d: 4.4, colors: [0x7dd3fc, 0xbae6fd, 0x38bdf8, 0xe0f7ff], count: 66, seed: 701 },
    { x: -10.2, y: 2.3, z: -0.9, w: 6.4, h: 4.2, d: 3.6, colors: [0x7dd3fc, 0xfde68a, 0xbae6fd], count: 44, seed: 707 },
    { x: 14.8,  y: 2.6, z: 0.1,  w: 6.2, h: 4.4, d: 3.8, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd], count: 54, seed: 719 },
  ];
  for (let i = 0; i < nearDustSpecs.length; i++) {
    const ds = nearDustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ds.count * densityScale),
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: ds.colors,
      size: 19,
      opacity: 0.58,
      speed: 0.26,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 9. 动态更新循环 update(dt, elapsed, env) 与无损释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.26;
    const rain = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;
    const fog = typeof e.fogDensity === 'number' ? e.fogDensity : 0.3;

    // 1. 6 座壁炬柔光魔晶焰芯与 GLSL 冰焰光幕联动原场景连锁引燃状态
    let auroraSum = 0;
    for (let i = 0; i < crystalTorchUnits.length; i++) {
      const cu = crystalTorchUnits[i];
      const lightLv = THREE.MathUtils.clamp(((cu.light && cu.light.intensity) || 0.45) / 3.4, 0.12, 1.45);
      auroraSum += lightLv;
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 5.8 + cu.phase);
      cu.coreCrystal.rotation.y = elapsed * (0.9 + lightLv * 1.4) + cu.phase;
      cu.coreCrystal.position.y = 0.14 + Math.sin(elapsed * 2.8 + cu.phase) * 0.035;
      cu.coreMat.emissiveIntensity = (0.75 + lightLv * 1.65) * pulse;
      cu.ring.rotation.z = elapsed * (0.55 + lightLv * 0.95) * (i % 2 === 0 ? 1 : -1);
      const flameScaleY = 0.52 + lightLv * 0.65;
      cu.veilA.scale.set(0.72 + lightLv * 0.34, flameScaleY, 1);
      cu.veilB.scale.set(0.72 + lightLv * 0.34, flameScaleY, 1);
      cu.veilMat.uniforms.uTime.value = elapsed;
      cu.veilMat.uniforms.uLevel.value = lightLv;
    }
    const avgAurora = crystalTorchUnits.length ? THREE.MathUtils.clamp((auroraSum / crystalTorchUnits.length - 0.3) * 1.1, 0, 1) : 0;

    // 2. 前景冰棱与洞口冰晶共振自发光
    icicleMat.emissiveIntensity = 0.36 + 0.14 * Math.sin(elapsed * 1.9) + avgAurora * 0.45;

    // 3. 前景垂藤与驳岸湿苔微摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, e);
    }

    // 4. 褪色皇家蓝古垂幔随地下气流微摆
    const draftStrength = 0.35 + wind * 0.95 + avgAurora * 0.22;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, draftStrength);
    }

    // 5. 前景滴水柱落水与微圈动画
    for (let i = 0; i < fgDrips.length; i++) {
      const dr = fgDrips[i];
      if (dr.wait > 0) {
        dr.wait -= safeDt;
        dr.drop.visible = false;
      } else {
        dr.drop.visible = true;
        dr.vy += 9.2 * safeDt;
        dr.y -= dr.vy * safeDt;
        dr.drop.position.y = dr.y;
        if (dr.y <= dr.src.floorY) {
          dr.y = dr.src.topY;
          dr.vy = 0;
          dr.wait = 1.6 + (i % 3) * 0.85;
          dr.rippleAge = 0;
        }
      }
      if (dr.rippleAge < 1.25) {
        dr.rippleAge += safeDt;
        const t = Math.min(1, dr.rippleAge / 1.25);
        dr.ring.scale.setScalar(0.06 + t * 0.48);
        dr.ringMat.opacity = Math.pow(1 - t, 2) * 0.56;
      } else {
        dr.ringMat.opacity = 0;
      }
    }

    // 6. 4 处有机幽蓝倒影镜滩：联动主角踏水波纹 + 洞窟滴水轻漪
    const px = typeof e.playerX === 'number' ? e.playerX : null;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : null;
    const moved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, { ...e, duskFactor: 0, nightFactor: 0.82 });
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.36, pe.baseOp * (0.85 + rain * 0.14 + fog * 0.08 + avgAurora * 0.10));
      }
      if (pe.puddle.children && pe.puddle.children[0] && pe.puddle.children[0].material) {
        pe.puddle.children[0].material.opacity = 0.13 + rain * 0.05;
      }
      if (moved && (elapsed - pe.lastStepRipple) > 0.38) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.92) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 7. 秘道体积冷光尘
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    crystalTorchUnits.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/secret/props.js
 * 公爵府 · 地下秘道与暗河（secret）— 英雄级细致物品景与原著微交互层
 *
 * 严格约束：
 *   - 零 import、零新增 PointLight、纯 LF、headless Node 安全、全部资源经 H.createTracker() 托管
 *   - R5 三大英雄级物品景：
 *     1) 古族密文水晶灯台组（定制 LatheGeometry 黑曜青铜雕花座 + 多面幽蓝魔晶芯 + 双层反向符文环 + 低矮雕石水晶地灯 + 壁挂锻铁符文壁灯）
 *     2) 初代公爵应急秘藏与古纹章小界碑（定制 ExtrudeGeometry 斜角密文碑 + 高清手绘家徽/清点铭文 CanvasTexture + 铁箍木箱 + 防水火漆密卷 + H.createDetailedBookstack 封蜡旧账簿）
 *     3) 暗河系舟石桩与湿绳桨具（定制 LatheGeometry 系船石桩 + 铁环 + TubeGeometry 盘卷湿缆 + 平卧石面双桨 + 小型黄铜应急防风油灯）
 *   - R6 地面散落微细节（墙根不规则冷青碎岩片 + 幽青洞苔 + 散落清点纸页 + 冰晶碎屑）
 *   - R8 3 处原著轻小说质感 [E] 微交互（严避 secret.js 既有 4 处交互与 2 处出口，地标距离渐显无浮空菱晶）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 绘制初代公爵应急秘藏界碑正面贴图（漫反射 + 自发光符文遮罩）
 * 严格遵循幽青石 + 冰蓝雪晶 + 黯金纹章协调色调
 */
function createCacheSteleTextures(THREE, tracker) {
  const w = 384;
  const h = 512;
  const cMap = makeSafeCanvas(w, h);
  const cEm = makeSafeCanvas(w, h);
  if (!cMap || !cEm) return { map: null, emissiveMap: null };

  const ctx = cMap.getContext('2d');
  const ectx = cEm.getContext('2d');
  if (!ctx || !ectx) return { map: null, emissiveMap: null };

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2c3a52');
  bg.addColorStop(0.55, '#1e293d');
  bg.addColorStop(1, '#141c2b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 石面风化细纹与潮痕
  let seed = 7319;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(186,230,253,0.045)' : 'rgba(6,10,20,0.12)';
    ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2 + rnd() * 4);
  }

  // 双线黯金外框与哥特尖拱额线
  const drawFrame = (g, col, lw) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.strokeRect(20, 22, w - 40, h - 44);
    g.lineWidth = lw * 0.55;
    g.beginPath();
    g.moveTo(34, 128);
    g.quadraticCurveTo(w * 0.5, 32, w - 34, 128);
    g.lineTo(w - 34, h - 34);
    g.lineTo(34, h - 34);
    g.closePath();
    g.stroke();
  };
  drawFrame(ctx, '#c9a659', 5);
  drawFrame(ectx, '#38bdf8', 3);

  // 威斯特利亚初代六瓣雪花盾徽
  const drawCrest = (g, shieldCol, flakeCol) => {
    const cx = w * 0.5;
    const cy = 128;
    g.save();
    g.strokeStyle = shieldCol;
    g.lineWidth = 3.6;
    g.beginPath();
    g.moveTo(cx, 78);
    g.lineTo(cx + 42, 98);
    g.lineTo(cx + 36, 152);
    g.quadraticCurveTo(cx, 184, cx, 184);
    g.quadraticCurveTo(cx, 184, cx - 36, 152);
    g.lineTo(cx - 42, 98);
    g.closePath();
    g.stroke();

    g.strokeStyle = flakeCol;
    g.lineWidth = 2.8;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      g.stroke();
      const mx = cx + Math.cos(a) * 17;
      const my = cy + Math.sin(a) * 17;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(mx, my);
        g.lineTo(mx + Math.cos(a + s * 0.58) * 9, my + Math.sin(a + s * 0.58) * 9);
        g.stroke();
      }
    }
    g.restore();
  };
  drawCrest(ctx, '#d9b86c', '#dbeafe');
  drawCrest(ectx, '#fde68a', '#7dd3fc');

  // 秘藏界碑古铭与补给清单暗记
  const lines = [
    'VESTERIA · DEPOT III',
    '暗 河 东 岸 · 秘 藏 界 碑',
    '干 粮 三 匣 · 银 币 百 枚',
    '防 潮 封 蜡 · 五 载 一 换',
    '若 逢 长 夜 · 乘 舟 顺 流',
    '西 渠 出 林 · 切 莫 回 首',
  ];
  const drawLines = (g, mainCol, accentCol) => {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < lines.length; i++) {
      g.font = i === 0
        ? 'bold 17px Georgia, serif'
        : i === 1
          ? 'bold 20px "Microsoft YaHei", serif'
          : '17px "Microsoft YaHei", serif';
      g.fillStyle = i <= 1 ? accentCol : mainCol;
      g.fillText(lines[i], w * 0.5, 224 + i * 42);
    }
    g.restore();
  };
  drawLines(ctx, '#cbd5e1', '#e2c375');
  drawLines(ectx, '#7dd3fc', '#fde68a');

  const map = new THREE.CanvasTexture(cMap);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  map.needsUpdate = true;
  emissiveMap.needsUpdate = true;
  return {
    map: tracker.tex(map),
    emissiveMap: tracker.tex(emissiveMap),
  };
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {}, interactables: [] };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'secret_layer_props';

  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  function cloneTexRepeat(srcTex, rx, ry) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 共用 PBR 纹理（严禁将未克隆共享 worldTex 放入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscShared = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;
  const darkOakMap = (worldTex && typeof worldTex.woodPlanks === 'function')
    ? cloneTexRepeat(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;

  const obsidianMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161f30,
    bumpMap: bumpAshlar,
    bumpScale: 0.018,
    roughness: 0.36,
    metalness: 0.42,
  }));
  const stoneSteleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3852,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.66,
    metalness: 0.14,
  }));
  const agedBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a659,
    bumpMap: bumpIron,
    bumpScale: 0.012,
    roughness: 0.34,
    metalness: 0.86,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c2535,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.44,
    metalness: 0.84,
  }));
  const wetOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x473123,
    map: darkOakMap,
    bumpMap: bumpWood,
    bumpScale: 0.016,
    roughnessMap: roughWood,
    roughness: 0.68,
    metalness: 0.06,
  }));
  const oarWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x62442e,
    bumpMap: bumpWood,
    bumpScale: 0.014,
    roughness: 0.64,
    metalness: 0.05,
  }));
  const wetRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b6a4e,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xefe3c8,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const sealWaxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8f222c,
    roughness: 0.36,
    metalness: 0.12,
  }));

  const runeLanternUnits = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const crystalPedestals = [];

  /* ==========================================================================
   * 【一】R5 英雄级物品景 #1：古族密文水晶灯台组 + 地下雕石水晶地灯 + 锻铁符文壁灯
   *   - 主交互灯台：西侧南缘 (-7.35, 2.34)，配双层青铜符文环与地面幽蓝晕光贴花
   *   - 装饰副灯台：西桥头北缘 (-4.82, -1.78)，呼应 hero / props 机位桥头构图
   *   - 东桥南岸低矮雕石水晶地灯 (5.75, 2.18) + 两壁挂锻铁符文壁灯（零户外路灯、零新增 PointLight）
   * ========================================================================== */
  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.39, 0.12),
    new THREE.Vector2(0.28, 0.24),
    new THREE.Vector2(0.32, 0.32),
    new THREE.Vector2(0.18, 0.56),
    new THREE.Vector2(0.14, 0.94),
    new THREE.Vector2(0.22, 1.06),
    new THREE.Vector2(0.15, 1.18),
    new THREE.Vector2(0.28, 1.32),
    new THREE.Vector2(0.24, 1.40),
    new THREE.Vector2(0.002, 1.42),
  ];
  const pedestalGeo = tracker.geo(new THREE.LatheGeometry(pedestalProfile, 8));
  const crystalCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));
  const crystalShellGeo = tracker.geo(new THREE.OctahedronGeometry(0.28, 0));
  const outerRuneRingGeo = tracker.geo(new THREE.TorusGeometry(0.40, 0.016, 8, 28));
  const innerRuneRingGeo = tracker.geo(new THREE.TorusGeometry(0.31, 0.012, 6, 22));
  const glowPoolGeo = tracker.geo(new THREE.CircleGeometry(1.55, 24));
  glowPoolGeo.rotateX(-Math.PI * 0.5);

  function buildRuneCrystalPedestal(x, z, scale = 1.0, phase = 0) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);

    // 接触阴影贴地去悬浮
    pg.add(H.createContactShadowDecal(tracker, { w: 1.32, d: 1.32, opacity: 0.52, color: 0x050b16 }));

    // 黑曜石八棱雕花灯座
    const baseMesh = new THREE.Mesh(pedestalGeo, obsidianMat);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    pg.add(baseMesh);

    // 底座四向古铜爪撑与腰部青铜箍环
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const claw = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 0.08)), agedBronzeMat);
      claw.position.set(Math.cos(a) * 0.34, 0.08, Math.sin(a) * 0.34);
      claw.rotation.y = -a;
      pg.add(claw);
    }
    [0.32, 1.06, 1.34].forEach((ry, idx) => {
      const band = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(idx === 0 ? 0.32 : idx === 1 ? 0.225 : 0.285, 0.018, 6, 16)),
        agedBronzeMat
      );
      band.rotation.x = Math.PI * 0.5;
      band.position.y = ry;
      pg.add(band);
    });

    // 顶部四支护晶青铜曲爪
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const prong = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.022, 0.44, 6)), agedBronzeMat);
      prong.position.set(Math.cos(a) * 0.23, 1.56, Math.sin(a) * 0.23);
      prong.rotation.z = -Math.cos(a) * 0.22;
      prong.rotation.x = Math.sin(a) * 0.22;
      pg.add(prong);
    }

    // 悬浮幽蓝多面体魔晶芯 + 冰透外棱罩（靠自发光吃 Bloom，零新增 PointLight）
    const coreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0f7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.85,
      roughness: 0.12,
      metalness: 0.10,
    }));
    const shellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.46,
    }));
    const crystalPivot = new THREE.Group();
    crystalPivot.position.y = 1.76;
    const core = new THREE.Mesh(crystalCoreGeo, coreMat);
    core.scale.set(0.76, 1.42, 0.76);
    const shell = new THREE.Mesh(crystalShellGeo, shellMat);
    shell.scale.set(0.84, 1.48, 0.84);
    crystalPivot.add(core, shell);
    pg.add(crystalPivot);

    // 双层倾斜古族青铜符文环
    const ringOuter = new THREE.Mesh(outerRuneRingGeo, agedBronzeMat);
    ringOuter.position.y = 1.76;
    ringOuter.rotation.set(0.95, 0.3, 0);
    const ringInner = new THREE.Mesh(innerRuneRingGeo, agedBronzeMat);
    ringInner.position.y = 1.76;
    ringInner.rotation.set(-0.85, -0.4, 0);
    pg.add(ringOuter, ringInner);

    // 魔晶柔和光晕精灵 + 地面冰蓝晕光贴花
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.78;
    halo.scale.set(1.75, 1.75, 1);
    pg.add(halo);

    const floorPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const floorPool = new THREE.Mesh(glowPoolGeo, floorPoolMat);
    floorPool.position.y = 0.015;
    pg.add(floorPool);

    group.add(pg);
    const entry = {
      group: pg,
      crystalPivot,
      coreMat,
      shellMat,
      ringOuter,
      ringInner,
      haloMat,
      floorPoolMat,
      phase,
    };
    crystalPedestals.push(entry);
    return entry;
  }

  // 主交互水晶灯台（西侧南缘）+ 西桥头北岸观河副灯台（装饰对称）
  buildRuneCrystalPedestal(-7.35, 2.34, 1.0, 0.0);
  buildRuneCrystalPedestal(-4.82, -1.78, 0.92, 2.1);

  // 1) 东桥南侧低矮凿石哥特水晶地灯（替代违和户外维多利亚公园路灯，总高 1.32m，厚重接地）
  function buildStonePlinthLantern(x, z, phase = 0) {
    const lg = new THREE.Group();
    lg.position.set(x, 0, z);
    lg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.52, color: 0x050b16 }));

    const plinthProf = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.34, 0.0),
      new THREE.Vector2(0.32, 0.14),
      new THREE.Vector2(0.24, 0.24),
      new THREE.Vector2(0.21, 0.62),
      new THREE.Vector2(0.28, 0.72),
      new THREE.Vector2(0.26, 0.78),
      new THREE.Vector2(0.002, 0.80),
    ];
    const plinth = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plinthProf, 8)), stoneSteleMat);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    lg.add(plinth);

    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.02, 6, 16)), agedBronzeMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.74;
    lg.add(collar);

    // 4 根锻铁哥特护笼角柱 + 尖顶青铜灯冠
    const strutGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.42, 6));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const st = new THREE.Mesh(strutGeo, wroughtIronMat);
      st.position.set(Math.cos(a) * 0.16, 0.99, Math.sin(a) * 0.16);
      lg.add(st);
    }
    const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.25, 0.20, 4)), wroughtIronMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = 1.24;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), agedBronzeMat);
    finial.position.y = 1.38;
    lg.add(roof, finial);

    const prismMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdff7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.55,
      roughness: 0.14,
      metalness: 0.10,
    }));
    const prism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), prismMat);
    prism.scale.set(0.82, 1.45, 0.82);
    prism.position.y = 0.98;
    lg.add(prism);

    const sHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sHalo = new THREE.Sprite(sHaloMat);
    sHalo.position.y = 0.98;
    sHalo.scale.set(0.92, 0.92, 1);
    lg.add(sHalo);

    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(glowPoolGeo, pMat);
    pool.position.y = 0.015;
    pool.scale.setScalar(0.74);
    lg.add(pool);

    group.add(lg);
    runeLanternUnits.push({ prism, prismMat, haloMat: sHaloMat, poolMat: pMat, phase, baseY: 0.98 });
  }

  // 2) 北侧实心石墙锻铁壁挂符文提灯（紧贴 z = -3.08 实心砖壁，避开窗洞、垂幔与石碑）
  function buildWallRuneSconce(x, y, z, phase = 0) {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);

    // 盾形锻铁铆钉背板
    const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.56, 0.06)), wroughtIronMat);
    const tipTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.18, 4)), wroughtIronMat);
    tipTop.rotation.y = Math.PI * 0.25;
    tipTop.position.y = 0.36;
    const tipBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.16, 4)), wroughtIronMat);
    tipBot.rotation.set(Math.PI, Math.PI * 0.25, 0);
    tipBot.position.y = -0.35;
    sg.add(plate, tipTop, tipBot);

    [[-0.09, 0.20], [0.09, 0.20], [-0.09, -0.20], [0.09, -0.20]].forEach(([rx, ry]) => {
      const bolt = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 6, 5)), agedBronzeMat);
      bolt.position.set(rx, ry, 0.036);
      sg.add(bolt);
    });

    // 锻铁卷草弯臂 + 悬挂六角符文灯笼
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.14, 0.02),
      new THREE.Vector3(0, 0.04, 0.18),
      new THREE.Vector3(0, 0.18, 0.32),
      new THREE.Vector3(0, 0.16, 0.42),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.022, 6, false)), wroughtIronMat);
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.014, 6, 14, Math.PI * 1.4)), wroughtIronMat);
    scroll.rotation.y = Math.PI * 0.5;
    scroll.position.set(0, -0.02, 0.18);
    sg.add(arm, scroll);

    const cageY = -0.06;
    const cageZ = 0.42;
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.14, 6)), wroughtIronMat);
    cap.position.set(0, cageY + 0.18, cageZ);
    const botCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.06, 0.08, 6)), wroughtIronMat);
    botCup.position.set(0, cageY - 0.16, cageZ);
    const bronzeBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.012, 6, 12)), agedBronzeMat);
    bronzeBand.rotation.x = Math.PI * 0.5;
    bronzeBand.position.set(0, cageY + 0.10, cageZ);
    sg.add(cap, botCup, bronzeBand);

    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 5)), wroughtIronMat);
      bar.position.set(Math.cos(a) * 0.11, cageY, cageZ + Math.sin(a) * 0.11);
      sg.add(bar);
    }

    const prismMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdff7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.45,
      roughness: 0.14,
      metalness: 0.10,
    }));
    const prism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), prismMat);
    prism.scale.set(0.8, 1.38, 0.8);
    prism.position.set(0, cageY, cageZ);
    sg.add(prism);

    const sHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sHalo = new THREE.Sprite(sHaloMat);
    sHalo.position.set(0, cageY, cageZ);
    sHalo.scale.set(0.84, 0.84, 1);
    sg.add(sHalo);

    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(glowPoolGeo, pMat);
    pool.position.set(x, 0.014, z + 0.52);
    pool.scale.setScalar(0.68);
    group.add(sg, pool);

    runeLanternUnits.push({ prism, prismMat, haloMat: sHaloMat, poolMat: pMat, phase, baseY: cageY });
  }

  buildStonePlinthLantern(5.75, 2.18, 0.4);
  buildWallRuneSconce(-12.02, 2.28, -3.08, 1.9);
  buildWallRuneSconce(11.45, 2.28, -3.08, 3.4);

  /* ==========================================================================
   * 【二】R5 英雄级物品景 #2：初代公爵应急秘藏与古纹章小界碑组
   *   位置：东段北墙下 x = +12.95, z = -2.28（介于原补给箱 9.8 与东铁栅 16.8 之间）
   * ========================================================================== */
  const cacheGroup = new THREE.Group();
  cacheGroup.name = 'secret_founder_cache_group';
  cacheGroup.position.set(12.95, 0, -2.28);
  group.add(cacheGroup);

  // 整组底部大接触阴影（彻底去悬浮）
  cacheGroup.add(H.createContactShadowDecal(tracker, { w: 2.85, d: 1.48, opacity: 0.52, shape: 'rect', color: 0x050b16 }));

  // 1. 定制 ExtrudeGeometry 斜角哥特尖顶密文界碑
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.56, 0.0);
  steleShape.lineTo(0.56, 0.0);
  steleShape.lineTo(0.54, 1.38);
  steleShape.quadraticCurveTo(0.52, 1.72, 0.0, 2.02);
  steleShape.quadraticCurveTo(-0.52, 1.72, -0.54, 1.38);
  steleShape.closePath();

  const steleExtrudeGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  steleExtrudeGeo.translate(0, 0.22, -0.12);
  const steleStone = new THREE.Mesh(steleExtrudeGeo, stoneSteleMat);
  steleStone.position.set(-0.24, 0, -0.16);
  steleStone.castShadow = true;
  steleStone.receiveShadow = true;

  const stelePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.24, 0.56)), obsidianMat);
  stelePlinth.position.set(-0.24, 0.12, -0.14);
  const steleApexGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), agedBronzeMat);
  steleApexGem.position.set(-0.24, 2.34, -0.14);

  const cacheSteleTex = createCacheSteleTextures(THREE, tracker);
  const cacheSteleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cacheSteleTex.map,
    emissiveMap: cacheSteleTex.emissiveMap,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.32,
    roughness: 0.54,
    metalness: 0.16,
  }));
  const cacheSteleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.92, 1.24)), cacheSteleFaceMat);
  cacheSteleFace.position.set(-0.24, 1.04, 0.008);
  cacheGroup.add(stelePlinth, steleStone, steleApexGem, cacheSteleFace);

  // 2. 右侧铁箍双层深橡木秘藏补给箱 + 黄铜锁扣
  const crateLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.52, 0.62)), wetOakMat);
  crateLow.position.set(0.68, 0.26, 0.02);
  crateLow.rotation.y = -0.12;
  crateLow.castShadow = true;
  for (const bx of [-0.43, 0.43]) {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.54, 0.65)), wroughtIronMat);
    band.position.set(0.68 + bx * Math.cos(-0.12), 0.26, 0.02 - bx * Math.sin(-0.12));
    band.rotation.y = -0.12;
    cacheGroup.add(band);
  }
  const crateLock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.16, 0.05)), agedBronzeMat);
  crateLock.position.set(0.64, 0.36, 0.34);
  crateLock.rotation.y = -0.12;

  const crateTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.32, 0.44)), wetOakMat);
  crateTop.position.set(0.84, 0.68, -0.06);
  crateTop.rotation.y = 0.22;
  cacheGroup.add(crateLow, crateLock, crateTop);

  // 3. 防水火漆密卷筒（3 卷捆扎横陈于低箱前缘）
  for (let s = 0; s < 3; s++) {
    const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.36, 10)), parchmentMat);
    scroll.rotation.z = Math.PI * 0.5;
    scroll.rotation.y = 0.28 + s * 0.06;
    scroll.position.set(0.48 + (s - 1) * 0.03, 0.555 + (s === 2 ? 0.055 : 0), 0.16 + (s === 1 ? 0.07 : 0));
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 8)), sealWaxMat);
    wax.position.set(scroll.position.x, scroll.position.y + 0.036, scroll.position.z);
    cacheGroup.add(scroll, wax);
  }

  // 4. H.createDetailedBookstack 封蜡旧账簿与翻开的暗河水文手札（置石台右前）
  const ledgerBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 88,
    withShadow: true,
  });
  ledgerBooks.position.set(-0.88, 0.24, 0.08);
  ledgerBooks.rotation.y = 0.32;
  cacheGroup.add(ledgerBooks);

  /* ==========================================================================
   * 【三】R5 英雄级物品景 #3：暗河系舟石桩、盘卷湿缆、倚石双桨与应急防风油灯
   *   位置：东桥头北侧驳岸平台 x = +5.65, z = -1.75（黄金焦点，props/hero 同框）
   * ========================================================================== */
  const mooringGroup = new THREE.Group();
  mooringGroup.name = 'secret_river_mooring_group';
  mooringGroup.position.set(5.65, 0, -1.75);
  group.add(mooringGroup);

  mooringGroup.add(H.createContactShadowDecal(tracker, { w: 1.95, d: 1.42, opacity: 0.52, color: 0x050b16 }));

  // 1. 定制 LatheGeometry 风化玄石系船石桩 + 厚重锻铁大系缆环
  const bollardProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.18, 0.28),
    new THREE.Vector2(0.16, 0.62),
    new THREE.Vector2(0.21, 0.72),
    new THREE.Vector2(0.22, 0.80),
    new THREE.Vector2(0.16, 0.88),
    new THREE.Vector2(0.002, 0.90),
  ];
  const bollard = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bollardProfile, 12)), stoneSteleMat);
  bollard.castShadow = true;
  const ironCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.024, 8, 18)), wroughtIronMat);
  ironCollar.rotation.x = Math.PI * 0.5;
  ironCollar.position.y = 0.52;
  const mooringRingPivot = new THREE.Group();
  mooringRingPivot.position.set(-0.19, 0.52, 0.04);
  const mooringRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.022, 8, 16)), wroughtIronMat);
  mooringRing.position.set(-0.07, -0.05, 0);
  mooringRing.rotation.y = Math.PI * 0.42;
  mooringRingPivot.add(mooringRing);
  mooringGroup.add(bollard, ironCollar, mooringRingPivot);

  // 2. 沿石桩盘绕 3 圈并斜垂向暗河水面的湿麻缆绳（TubeGeometry + CatmullRomCurve3）
  const ropePts = [];
  for (let k = 0; k <= 24; k++) {
    const t = k / 24;
    const ang = t * Math.PI * 5.2;
    const r = 0.205 + Math.sin(t * Math.PI) * 0.015;
    ropePts.push(new THREE.Vector3(Math.cos(ang) * r, 0.34 + t * 0.28, Math.sin(ang) * r));
  }
  // 绳尾垂入暗河水面方向（-X 方向为暗河河槽）
  ropePts.push(
    new THREE.Vector3(-0.34, 0.36, -0.08),
    new THREE.Vector3(-0.56, 0.04, -0.18),
    new THREE.Vector3(-0.74, -0.45, -0.26),
    new THREE.Vector3(-0.88, -1.08, -0.32)
  );
  const ropeCurve = new THREE.CatmullRomCurve3(ropePts);
  const wetRopeMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ropeCurve, 44, 0.024, 7, false)), wetRopeMat);
  mooringGroup.add(wetRopeMesh);

  // 桩脚盘放的一圈备用湿缆卷
  for (let c = 0; c < 3; c++) {
    const coil = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20 + c * 0.042, 0.024, 7, 20)), wetRopeMat);
    coil.rotation.x = Math.PI * 0.5;
    coil.position.set(0.42, 0.03 + c * 0.016, 0.22);
    mooringGroup.add(coil);
  }

  // 3. 平卧于潮湿驳岸石面与缆卷旁的双支橡木铜箍暗河船桨（零悬空直立木桨！）
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.028, 0.0);
  bladeShape.lineTo(0.028, 0.0);
  bladeShape.quadraticCurveTo(0.095, 0.18, 0.088, 0.48);
  bladeShape.quadraticCurveTo(0.08, 0.58, 0.0, 0.60);
  bladeShape.quadraticCurveTo(-0.08, 0.58, -0.088, 0.48);
  bladeShape.quadraticCurveTo(-0.095, 0.18, -0.028, 0.0);
  bladeShape.closePath();
  const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  }));
  bladeGeo.translate(0, 0, -0.011);

  function buildRestingOar(px, py, pz, yaw, pitch = 0, roll = 0) {
    const og = new THREE.Group();
    og.position.set(px, py, pz);
    og.rotation.set(pitch, yaw, roll);
    // 沿局部 +X 轴水平伸展的木桨身与渐变桨叶，平贴石面
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 1.52, 8)), oarWoodMat);
    shaft.rotation.z = -Math.PI * 0.5;
    shaft.position.x = 0.76;
    const blade = new THREE.Mesh(bladeGeo, oarWoodMat);
    blade.rotation.set(Math.PI * 0.5, 0, -Math.PI * 0.5);
    blade.position.set(1.06, 0, 0);
    const tipBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.028, 0.145)), agedBronzeMat);
    tipBand.position.set(1.63, 0, 0);
    const gripBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 0.16, 8)), wroughtIronMat);
    gripBand.rotation.z = -Math.PI * 0.5;
    gripBand.position.x = 0.16;
    og.add(shaft, blade, tipBand, gripBand);
    return og;
  }
  // 两支木桨平放交叠在系缆桩东侧潮湿石板上（第二支桨柄轻压在第一支桨身与麻缆卷上，完全符合重力物理）
  mooringGroup.add(
    buildRestingOar(0.24, 0.030, -0.34, 0.24, 0.0, 0.0),
    buildRestingOar(0.18, 0.056, -0.10, -0.16, 0.0, -0.02)
  );

  // 4. 桩旁石面上搁置的小型黄铜防风应急油灯（自发光暖琥珀芯 + 柔和暖金地映，零 PointLight）
  const oilLampGroup = new THREE.Group();
  oilLampGroup.position.set(0.32, 0, 0.52);
  const lampBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.15, 0.11, 10)), agedBronzeMat);
  lampBase.position.y = 0.055;
  const lampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbd59),
    emissiveIntensity: 1.75,
    roughness: 0.15,
    transparent: true,
    opacity: 0.90,
  }));
  const lampGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 0.22, 8)), lampGlassMat);
  lampGlass.position.y = 0.22;
  const lampCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.11, 8)), agedBronzeMat);
  lampCap.position.y = 0.37;
  const lampHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.012, 6, 14, Math.PI)), agedBronzeMat);
  lampHandle.position.y = 0.42;

  const oilHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscShared,
    color: 0xffcf78,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const oilHalo = new THREE.Sprite(oilHaloMat);
  oilHalo.position.y = 0.24;
  oilHalo.scale.set(1.15, 1.15, 1);

  const oilFloorMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscShared,
    color: 0xffc66d,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const oilFloor = new THREE.Mesh(glowPoolGeo, oilFloorMat);
  oilFloor.position.y = 0.016;
  oilFloor.scale.setScalar(0.68);
  oilLampGroup.add(lampBase, lampGlass, lampCap, lampHandle, oilHalo, oilFloor);
  mooringGroup.add(oilLampGroup);

  /* ==========================================================================
   * 【四】R6 地面散落微细节：贴墙根冷青不规则碎岩片（无药丸状灰卵石）、冷青洞苔、清点纸页与冰晶碎屑
   * ========================================================================== */
  const scatterSpecs = [
    // 幽青冷苔斑（桥头与暗河石阶两侧）
    { x: -5.4,  z: 1.85,  opts: { type: 'moss', count: 14, radius: 1.45, scale: 0.75, color: 0x2a666b, seed: 411 } },
    { x: 5.9,   z: 1.65,  opts: { type: 'moss', count: 14, radius: 1.45, scale: 0.75, color: 0x2a666b, seed: 412 } },
    // 初代秘藏界碑与旧账簿旁散落的防潮清点羊皮纸页
    { x: 12.15, z: -1.68, opts: { type: 'papers', count: 5, radius: 0.85, scale: 0.84, color: 0x1e40af, y: 0.022, seed: 421 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, 0, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // 紧贴南北石壁勒脚与排水槽的不规则尖角冷青岩屑（平底削角八面体 + flatShading，彻底取代药丸状鹅卵石）
  const chipGeo = tracker.geo(new THREE.OctahedronGeometry(0.075, 0));
  const cPos = chipGeo.attributes.position;
  for (let vi = 0; vi < cPos.count; vi++) {
    const vx = cPos.getX(vi);
    const vy = cPos.getY(vi);
    const vz = cPos.getZ(vi);
    cPos.setXYZ(
      vi,
      vx * (1.28 + 0.25 * Math.sin(vi * 2.7)),
      vy < 0 ? vy * 0.22 : vy * (0.48 + 0.16 * Math.cos(vi * 3.1)),
      vz * (0.92 + 0.22 * Math.cos(vi * 1.9))
    );
  }
  cPos.needsUpdate = true;
  chipGeo.computeVertexNormals();
  const chipMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x243247,
    bumpMap: bumpAshlar,
    bumpScale: 0.016,
    roughness: 0.72,
    metalness: 0.12,
    flatShading: true,
  }));
  const chipCount = 68;
  const chipInst = new THREE.InstancedMesh(chipGeo, chipMat, chipCount);
  let chipSeed = 4091;
  const chipRnd = () => { chipSeed = (chipSeed * 1664525 + 1013904223) >>> 0; return chipSeed / 4294967296; };
  const cDummy = new THREE.Object3D();
  const cCol = new THREE.Color();
  for (let i = 0; i < chipCount; i++) {
    const onLeft = i % 2 === 0;
    const onNorth = (i >> 1) % 2 === 0;
    const cx = onLeft ? (-16.8 + chipRnd() * 11.4) : (5.8 + chipRnd() * 11.2);
    // 严格收拢紧贴北墙根 (-2.88..-2.58) 或南缘路牙缝 (2.78..3.04)，绝不散落步行道中央
    const cz = onNorth ? (-2.88 + chipRnd() * 0.30) : (2.78 + chipRnd() * 0.26);
    const sc = 0.55 + chipRnd() * 0.92;
    cDummy.position.set(cx, 0.014, cz);
    cDummy.rotation.set((chipRnd() - 0.5) * 0.18, chipRnd() * Math.PI * 2, (chipRnd() - 0.5) * 0.18);
    cDummy.scale.set(sc * (0.8 + chipRnd() * 0.6), sc * (0.55 + chipRnd() * 0.45), sc * (0.7 + chipRnd() * 0.5));
    cDummy.updateMatrix();
    chipInst.setMatrixAt(i, cDummy.matrix);
    const shade = 0.72 + chipRnd() * 0.34;
    cCol.setRGB(shade * 0.88, shade * 0.94, shade * 1.06);
    chipInst.setColorAt(i, cCol);
  }
  chipInst.instanceMatrix.needsUpdate = true;
  if (chipInst.instanceColor) chipInst.instanceColor.needsUpdate = true;
  group.add(chipInst);

  // 定制 InstancedMesh 地面微光冰晶碎屑（点缀湿石缝与桥头边缘，呼应暗河荧光主题）
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const shardMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.18,
  }));
  const shardSpots = [
    [-14.2, -2.02], [-13.6, -2.18], [-8.6, 2.22], [-6.2, 2.16], [-5.2, -2.14],
    [-4.7, 2.08], [5.3, -2.12], [6.4, 2.04], [8.8, -2.16], [11.6, 2.18], [14.4, -2.05], [15.1, 2.12],
  ];
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, shardSpots.length);
  const sDummy = new THREE.Object3D();
  for (let i = 0; i < shardSpots.length; i++) {
    const [sx, sz] = shardSpots[i];
    sDummy.position.set(sx, 0.04, sz);
    sDummy.rotation.set(0.3 + i * 0.4, i * 1.1, 0.25);
    const sc = 0.72 + (i % 3) * 0.34;
    sDummy.scale.set(sc * 0.7, sc * 1.45, sc * 0.7);
    sDummy.updateMatrix();
    shardInst.setMatrixAt(i, sDummy.matrix);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  group.add(shardInst);

  /* ==========================================================================
   * 【五】R8 新增 3 处原著轻小说质感 [E] 微交互（严避原场景 4 交互与 2 出口）
   *   1. secret_rune_crystal_lamp  @ (-7.35,  1.95) r=1.60（距原火把交互 2.72m）
   *   2. secret_river_mooring_oar  @ ( 5.85, -0.95) r=1.65（距原声呐 5.76m / 补给箱 3.95m）
   *   3. secret_founder_cache_stele @ (12.95, -1.25) r=1.65（距原补给箱 3.15m / 东门 4.11m）
   * ========================================================================== */
  const fxState = {
    lampPulse: 0,
    lampIdx: 0,
    mooringPulse: 0,
    mooringIdx: 0,
    cachePulse: 0,
    cacheIdx: 0,
  };

  const lampLines = [
    '黑曜石灯座内侧刻着一圈极细的防潮导魔阵，指尖刚送进一丝魔力，顶端的蓝晶便应声亮了起来。看来只有维斯特利亚直系的冰魔力能唤醒它。',
    '青铜符文环缓缓转了半圈，石壁缝里浮出一枚极淡的雪花箭头，正指着暗河东岸。……初代公爵修这条秘道时，大概真吃过摸黑撞墙的亏。',
    '冷蓝的晶光映在潮湿的石砖上，连水汽都跟着静了下来。比起大厅里晃眼的水晶吊灯，这盏藏在地下百年的灯台反而让人莫名踏实。',
  ];

  const mooringLines = [
    '系船铁环内侧磨得发亮，缠在石桩上的麻绳还带着淡淡的新松脂味。父亲每隔几年都会悄悄下来换缆绳吧，难怪他总说酒窖里湿气重、要亲自巡查。',
    '倚在石墩上的两支橡木桨裹着防滑旧鹿皮，旁边还留着一盏灌满灯油的小风灯。万一哪天夜里真得弃府而走，提上灯就能顺着暗河撑舟离岸。',
    '往暗河深处望去，冰晶映出的水脉一路向西林延伸。若真走水路，大概能神不知鬼不觉绕出利维莫尔领的岗哨。……但愿这双桨永远只用来积灰。',
  ];

  const cacheLines = [
    '翻开防水皮面旧账簿，最末一页的墨迹居然还不算陈旧：「霜月补换干粮三匣、无记名银币百枚、备用防风火折六枚。」字迹端方冷峻，是父亲亲手登的册。',
    '小界碑上的雪花盾徽被水汽浸出了斑驳的铜绿，底下的防水火漆密卷封口完好。表面上悠闲安稳的公爵府，地底竟把百年后的退路都算得滴水不漏。',
    '合上账簿时，铜书签在石台上轻轻碰出一声清响。希尔维亚默记下箱中补给的位置，微微抿唇——既然留了后手，那更得把前路走得漂漂亮亮才行。',
  ];

  function addPropMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.58, isPortal: false, opacity: 0.22 });
    mk.group.position.set(x, 0, z);
    const ring = mk.group.children[0] || null;
    const gem = mk.group.children[1] || null;
    if (gem) gem.visible = false;
    if (ring) {
      ring.visible = false;
      if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
        ring.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(mk.group);
    interactMarkers.push({ mk, ring, gem, x, z, maxDist: 2.45, peakOp: 0.22 });
  }
  addPropMarker(-7.35, 1.95, 0x38bdf8);
  addPropMarker(5.85, -0.95, 0xf5c872);
  addPropMarker(12.95, -1.25, 0x93c5fd);

  const interactables = [
    {
      id: 'secret_rune_crystal_lamp',
      label: '古族密文水晶灯台',
      prompt: '按 [E] 触碰古族密文水晶灯台 · 探察导魔符文',
      x: -7.35,
      z: 1.95,
      radius: 1.60,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.lampPulse = 1.0;
        playSfx('crystal');
        scheduleEvent(0.22, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0x67e8f9, intensity: 4.2, x: -7.35, y: 1.9, z: 2.34 });
        const msg = lampLines[fxState.lampIdx % lampLines.length];
        fxState.lampIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'secret_river_mooring_oar',
      label: '暗河系舟石桩与旧桨',
      prompt: '按 [E] 查看暗河系舟石桩 · 轻触湿缆与应急风灯',
      x: 5.85,
      z: -0.95,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.mooringPulse = 1.0;
        playSfx('water');
        scheduleEvent(0.20, () => playSfx('wood'));
        triggerAtmospherePulse({ color: 0xffd27d, intensity: 3.6, x: 5.95, y: 1.1, z: -1.35 });
        const msg = mooringLines[fxState.mooringIdx % mooringLines.length];
        fxState.mooringIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'secret_founder_cache_stele',
      label: '初代公爵秘藏界碑与旧账簿',
      prompt: '按 [E] 翻阅秘藏界碑旁的封蜡旧账簿 · 清点应急密藏',
      x: 12.95,
      z: -1.25,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.cachePulse = 1.0;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: 12.95, y: 1.5, z: -2.15 });
        const msg = cacheLines[fxState.cacheIdx % cacheLines.length];
        fxState.cacheIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【六】零每帧 GC 动态更新 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const e = env || {};
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互脉冲衰减
    fxState.lampPulse = Math.max(0, fxState.lampPulse - safeDt * 0.28);
    fxState.mooringPulse = Math.max(0, fxState.mooringPulse - safeDt * 0.28);
    fxState.cachePulse = Math.max(0, fxState.cachePulse - safeDt * 0.28);

    // 3. 古族密文水晶灯台组呼吸律动与符文环旋转
    for (let i = 0; i < crystalPedestals.length; i++) {
      const cp = crystalPedestals[i];
      const boost = i === 0 ? fxState.lampPulse : fxState.lampPulse * 0.45;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.6 + cp.phase);
      const speedMult = 1.0 + boost * 2.8;

      cp.crystalPivot.position.y = 1.76 + Math.sin(elapsed * 2.1 + cp.phase) * 0.045;
      cp.crystalPivot.rotation.y = elapsed * 0.72 * speedMult + cp.phase;
      cp.ringOuter.rotation.y = elapsed * 0.48 * speedMult + cp.phase;
      cp.ringOuter.rotation.z = elapsed * 0.26 * speedMult;
      cp.ringInner.rotation.y = -elapsed * 0.66 * speedMult - cp.phase;

      cp.coreMat.emissiveIntensity = (1.65 + night * 0.28 + boost * 1.85) * breath;
      cp.shellMat.emissiveIntensity = (0.42 + boost * 0.72) * breath;
      cp.haloMat.opacity = Math.min(0.88, (0.42 + fog * 0.14 + boost * 0.36) * breath);
      cp.floorPoolMat.opacity = Math.min(0.55, (0.20 + night * 0.06 + boost * 0.26) * breath);
    }

    // 4. 地下雕石水晶地灯与锻铁壁挂符文提灯轻柔呼吸律动
    for (let i = 0; i < runeLanternUnits.length; i++) {
      const rl = runeLanternUnits[i];
      const fl = 0.90 + 0.10 * Math.sin(elapsed * 3.6 + rl.phase);
      rl.prism.rotation.y = elapsed * 0.65 + rl.phase;
      rl.prism.position.y = rl.baseY + Math.sin(elapsed * 2.2 + rl.phase) * 0.015;
      rl.prismMat.emissiveIntensity = (1.35 + night * 0.25 + fxState.lampPulse * 0.55) * fl;
      rl.haloMat.opacity = Math.min(0.46, (0.28 + fog * 0.08) * fl);
      rl.poolMat.opacity = (0.14 + night * 0.05 + fog * 0.04) * fl;
    }

    // 5. 暗河系舟铁环轻摆与应急防风油灯暖光微颤
    const oilFlk = 0.91 + 0.09 * Math.sin(elapsed * 7.8) + 0.04 * Math.cos(elapsed * 13.2);
    const mBoost = fxState.mooringPulse;
    mooringRingPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.03 + Math.sin(elapsed * 8.0) * 0.18 * mBoost;
    lampGlassMat.emissiveIntensity = (1.55 + mBoost * 1.35) * oilFlk;
    oilHaloMat.opacity = Math.min(0.82, (0.42 + mBoost * 0.34) * oilFlk);
    oilFloorMat.opacity = Math.min(0.52, (0.22 + mBoost * 0.22) * oilFlk);

    // 6. 初代公爵秘藏界碑微光与旧账簿铜书签微动
    const cBoost = fxState.cachePulse;
    cacheSteleFaceMat.emissiveIntensity = 0.28 + 0.08 * Math.sin(elapsed * 1.9) + cBoost * 1.65;
    ledgerBooks.update(elapsed);

    // 7. 地面冰晶碎屑微光脉冲 & 散落微细节 & 微交互地面光环（距离渐显，隐藏浮空菱晶）
    shardMat.emissiveIntensity = 0.58 + 0.22 * Math.sin(elapsed * 2.1) + fxState.lampPulse * 0.55;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
    const pX = typeof e.playerX === 'number' ? e.playerX : null;
    const pZ = typeof e.playerZ === 'number' ? e.playerZ : null;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed);
      if (im.gem) im.gem.visible = false;
      if (!im.ring) continue;
      if (pX === null || pZ === null) {
        im.ring.visible = false;
        if (im.ring.material && im.ring.material.uniforms && im.ring.material.uniforms.uOpacity) {
          im.ring.material.uniforms.uOpacity.value = 0;
        }
        continue;
      }
      const dist = Math.hypot(pX - im.x, pZ - im.z);
      const t = THREE.MathUtils.clamp(1.0 - (dist - 0.90) / Math.max(0.5, im.maxDist - 0.90), 0, 1);
      const op = t * t * (3 - 2 * t) * im.peakOp;
      im.ring.visible = op > 0.004;
      if (im.ring.material && im.ring.material.uniforms && im.ring.material.uniforms.uOpacity) {
        im.ring.material.uniforms.uOpacity.value = op;
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    runeLanternUnits.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    crystalPedestals.length = 0;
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

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
