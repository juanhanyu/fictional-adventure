(function(global){
'use strict';
/**
 * requiem_basin.js
 * 终章 · 安魂之地（索尔希里奥多）
 * 100% 忠实原著终章史诗场景：深陷群山褶皱的幽暗冰原盆地、四面崖壁 34 组可逐层重燃极光的黯淡魔晶矿脉、
 * 盆地中央地脉裂口与诺曼底钉入冻土的军枪及冻硬深蓝战旗、古龙「叙拉古」蜕壳炸开的暗蓝寒雾冰甲山丘与倒刺晶柱阵、
 * 洁白雪堆中斜插的传世素白太阳纹章圣剑「索尔希里奥多」、赫兰守军残垣铁盾火油弩箭阵、东侧矿道坑口与守望的艾诺。
 * 终章精修增补：重塑自然连绵起伏的极北雪岭山脊轮廓（彻底淘汰 6 边圆锥路障）、升级盆地中央多阶倒角安魂石坛与纪念石环
 *               （含残缺凹槽古典断柱、浮雕石碑与摇曳锻铁风灯）、精雕战后木栅/旗杆与三层雪原碎石残岩，
 *               全面挂载 texLib?.iceCrystal / snowGround / courtyardStone / marble / darkBark 安全可选链 PBR 通道，
 *               保留 34 组魔晶矿脉基础自发光(>=0.42)、古龙冰丘、圣剑破暗与诺曼底军枪双高潮交互 100% 完整。
 */

const SCENE_META = {
  id: 'requiem_basin',
  walkBounds: { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 },
  camera: { height: 5.6, dist: 16.0, fov: 38, lookY: 2.5, minX: -12.0, maxX: 12.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '拔出圣剑·索尔希里奥多（实体太阳白光天柱劈开永夜黑云 + 四壁 34 组黯淡魔晶矿脉由近及远波次重燃幽蓝极光）',
    '加固诺曼底地脉军枪·冰霜封印（震颤冻硬深蓝战旗定桩凝霜 + 多层银蓝星霜冲击波与裂口封印光柱）',
  ],
};

function makeSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 1. 自定义冻裂冰原与战痕焦雪漫反射 + 粗糙度纹理 */
function createBasinFloorTextures(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rc = makeCanvas(sz, sz);
  const rctx = rc.getContext('2d');
  const rng = makeSeededRandom(90931);

  // 深蓝灰白极寒冻土底色
  const bg = ctx.createLinearGradient(0, 0, sz, sz);
  bg.addColorStop(0, '#2a374f');
  bg.addColorStop(0.5, '#3b4c68');
  bg.addColorStop(1, '#263248');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  rctx.fillStyle = '#a8a8a8';
  rctx.fillRect(0, 0, sz, sz);

  // 风蚀雪堆与灰白冰霜斑块
  for (let i = 0; i < 42; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rx = 28 + rng() * 88;
    const ry = 18 + rng() * 54;
    const isIce = rng() > 0.48;
    const g = ctx.createRadialGradient(px, py, 4, px, py, rx);
    if (isIce) {
      g.addColorStop(0, 'rgba(198,218,242,0.52)');
      g.addColorStop(0.65, 'rgba(130,158,195,0.22)');
      g.addColorStop(1, 'rgba(100,126,162,0)');
    } else {
      g.addColorStop(0, 'rgba(226,236,248,0.62)');
      g.addColorStop(0.6, 'rgba(165,185,212,0.25)');
      g.addColorStop(1, 'rgba(140,160,188,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    // 裸冰面反射更滑，粗糙度更低
    const rg = rctx.createRadialGradient(px, py, 3, px, py, rx * 0.85);
    rg.addColorStop(0, isIce ? 'rgba(35,35,35,0.85)' : 'rgba(220,220,220,0.75)');
    rg.addColorStop(1, 'rgba(150,150,150,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(px, py, rx * 0.85, 0, Math.PI * 2);
    rctx.fill();
  }

  // 战痕焦雪与碎石黑霜斑点
  for (let i = 0; i < 160; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    ctx.fillStyle = rng() > 0.3 ? 'rgba(16,22,36,0.34)' : 'rgba(225,238,255,0.26)';
    ctx.fillRect(sx, sy, 2 + rng() * 6, 2 + rng() * 4);
  }

  // 纵横冻土干裂纹路
  ctx.strokeStyle = 'rgba(12,18,32,0.72)';
  for (let i = 0; i < 24; i++) {
    let x = rng() * sz;
    let y = rng() * sz;
    ctx.lineWidth = 1.2 + rng() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rng() - 0.5) * 68;
      y += (rng() - 0.5) * 68;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(165,204,242,0.22)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(12,18,32,0.72)';
  }

  const map = tracker.tex(new THREE.CanvasTexture(c));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 3);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rc));
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 3);

  return { map, roughnessMap };
}

/** 2. 赫兰冻硬深蓝战旗 Canvas 纹理（霜冻铁片质感 + 北境双星枪徽） */
function createHelaBannerTexture(THREE, tracker) {
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(4421);

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#10244a');
  g.addColorStop(0.5, '#193b73');
  g.addColorStop(1, '#0d1d3a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 金属霜边金银双框
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 42);
  ctx.strokeStyle = '#dbeafe';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, w - 52, h - 66);

  // 赫兰北境凛霜长枪星徽
  const cx = w * 0.5, cy = h * 0.42;
  ctx.strokeStyle = '#e0f2fe';
  ctx.fillStyle = '#bae6fd';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 92);
  ctx.lineTo(cx + 16, cy - 18);
  ctx.lineTo(cx + 68, cy);
  ctx.lineTo(cx + 16, cy + 18);
  ctx.lineTo(cx, cy + 104);
  ctx.lineTo(cx - 16, cy + 18);
  ctx.lineTo(cx - 68, cy);
  ctx.lineTo(cx - 16, cy - 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 冻成硬铁片般的冰霜硬壳与战损裂痕
  for (let i = 0; i < 45; i++) {
    const fx = rng() * w;
    const fy = rng() * h;
    ctx.strokeStyle = `rgba(219,234,254,${0.18 + rng() * 0.35})`;
    ctx.lineWidth = 1 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + (rng() - 0.5) * 48, fy + (rng() - 0.5) * 56);
    ctx.stroke();
  }
  // 底部硬霜结冰
  const frost = ctx.createLinearGradient(0, h * 0.65, 0, h);
  frost.addColorStop(0, 'rgba(203,225,250,0)');
  frost.addColorStop(1, 'rgba(220,238,255,0.68)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, h * 0.65, w, h * 0.35);

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 3. 圣剑「索尔希里奥多」太阳纹章圣徽 Canvas 纹理 */
function createSunEmblemTexture(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 240);
  glow.addColorStop(0, 'rgba(255,255,248,1)');
  glow.addColorStop(0.32, 'rgba(254,243,199,0.72)');
  glow.addColorStop(0.65, 'rgba(251,191,36,0.22)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, sz, sz);

  // 古朴双重铭文圣环
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, 178, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 148, 0, Math.PI * 2); ctx.stroke();

  // 十二道锐利太阳圣芒
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rOut = i % 2 === 0 ? 236 : 196;
    const rIn = 62;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.lineTo(cx + Math.cos(a + 0.14) * rIn, cy + Math.sin(a + 0.14) * rIn);
    ctx.lineTo(cx + Math.cos(a - 0.14) * rIn, cy + Math.sin(a - 0.14) * rIn);
    ctx.closePath();
    ctx.fill();
  }

  // 核心日轮
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 5;
  ctx.stroke();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 4. 赫兰残破铁盾战痕 Canvas 纹理 */
function createBattleShieldTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(7331);

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, sz, sz);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(18, 18, sz - 36, sz - 36);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, sz - 24, sz - 24);

  // 盾心十字铆钉加强筋
  ctx.fillStyle = '#64748b';
  ctx.fillRect(sz * 0.5 - 8, 16, 16, sz - 32);
  ctx.fillRect(16, sz * 0.42, sz - 32, 14);

  // 狰狞古龙爪痕与冰棱斩痕
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(40 + i * 32, 46 + i * 16);
    ctx.lineTo(174 + i * 24, 186 + i * 14);
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3.5;
  }
  // 火油熏黑与霜斑
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(15,23,42,0.4)' : 'rgba(224,242,254,0.28)';
    ctx.beginPath();
    ctx.arc(rng() * sz, rng() * sz, 4 + rng() * 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 5. 干裂硬霜魔晶矿脉 Canvas 纹理 */
function createCrackedCrystalTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(5519);

  const g = ctx.createLinearGradient(0, 0, 0, sz);
  g.addColorStop(0, '#cfd8e3');
  g.addColorStop(0.45, '#7e8fa6');
  g.addColorStop(1, '#3b4a61');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 干裂硬霜网络
  for (let i = 0; i < 34; i++) {
    let x = rng() * sz, y = rng() * sz;
    ctx.strokeStyle = rng() > 0.4 ? 'rgba(241,245,249,0.65)' : 'rgba(15,23,42,0.55)';
    ctx.lineWidth = 1 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rng() - 0.5) * 52;
      y += (rng() - 0.5) * 52;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 安全克隆共享 PBR 纹理并独立设置平铺，绝不污染共享 texLib/worldTex 实例 */
function clonePbrTex(THREE, tracker, srcTex, rx = 1, ry = 1) {
  if (!srcTex || typeof srcTex.clone !== 'function') return null;
  const cloned = srcTex.clone();
  cloned.wrapS = THREE.RepeatWrapping;
  cloned.wrapT = THREE.RepeatWrapping;
  cloned.repeat.set(Math.max(0.01, rx), Math.max(0.01, ry));
  cloned.needsUpdate = true;
  return tracker.tex(cloned);
}

/** 6. 古典浮雕安魂石碑漫反射 + 浮雕凹凸 Canvas 纹理（哥特三叶尖拱框 + 太阳长枪浮雕徽 + 铭文） */
function createReliefSteleTextures(THREE, tracker) {
  const w = 384;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const ctx = diffC.getContext('2d');
  const bumpC = makeCanvas(w, h);
  const bctx = bumpC.getContext('2d');
  const rng = makeSeededRandom(88421);

  // 风化雪瓷灰白石底面 + 凹凸基准灰
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#d8e4f2');
  bg.addColorStop(0.55, '#b6c7dc');
  bg.addColorStop(1.0, '#8ca0ba');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#7c7c7c';
  bctx.fillRect(0, 0, w, h);

  // 石材风蚀斑点与微裂纹
  for (let i = 0; i < 420; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const pw = 2 + rng() * 5;
    const ph = 2 + rng() * 4;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(244,250,255,0.22)' : 'rgba(26,42,68,0.18)';
    ctx.fillRect(px, py, pw, ph);
    bctx.fillStyle = rng() > 0.5 ? 'rgba(160,160,160,0.25)' : 'rgba(55,55,55,0.25)';
    bctx.fillRect(px, py, pw, ph);
  }

  // 外层浮雕哥特尖拱龛框（双面同步绘制漫反射与高光凹凸）
  const drawGothicArchPath = (c2d, pad) => {
    const lx = pad;
    const rx = w - pad;
    const by = h - pad;
    const springY = h * 0.36;
    const apexY = pad + 18;
    c2d.beginPath();
    c2d.moveTo(lx, by);
    c2d.lineTo(lx, springY);
    c2d.quadraticCurveTo(lx + 10, apexY + 26, w * 0.5, apexY);
    c2d.quadraticCurveTo(rx - 10, apexY + 26, rx, springY);
    c2d.lineTo(rx, by);
    c2d.closePath();
  };

  // 内凹石龛底影
  drawGothicArchPath(ctx, 32);
  ctx.fillStyle = 'rgba(38, 56, 84, 0.24)';
  ctx.fill();
  drawGothicArchPath(bctx, 32);
  bctx.fillStyle = '#505050';
  bctx.fill();

  // 双层阳刻凸起石框线脚
  for (const [pad, lw, col, bcol] of [
    [20, 12, '#eef6ff', '#d8d8d8'],
    [34, 5, '#647b99', '#303030'],
    [42, 4, '#e2eefb', '#c6c6c6'],
  ]) {
    drawGothicArchPath(ctx, pad);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.stroke();
    drawGothicArchPath(bctx, pad);
    bctx.strokeStyle = bcol;
    bctx.lineWidth = lw;
    bctx.stroke();
  }

  // 中上部阳刻浮雕：赫兰太阳长枪与双翼霜桂浮雕纹章
  const cx = w * 0.5;
  const cy = h * 0.38;
  for (const [c2d, strokeC, fillC] of [
    [ctx, '#f4f9ff', '#ddeaf9'],
    [bctx, '#ececec', '#d2d2d2'],
  ]) {
    // 双翼桂枝月桂环
    c2d.strokeStyle = strokeC;
    c2d.lineWidth = 6;
    c2d.beginPath();
    c2d.arc(cx, cy, 74, Math.PI * 0.18, Math.PI * 0.82);
    c2d.stroke();
    c2d.beginPath();
    c2d.arc(cx, cy, 74, Math.PI * 1.18, Math.PI * 1.82);
    c2d.stroke();

    // 浮雕八芒日轮
    c2d.fillStyle = fillC;
    c2d.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? (i % 4 === 0 ? 58 : 42) : 18;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) c2d.moveTo(px, py);
      else c2d.lineTo(px, py);
    }
    c2d.closePath();
    c2d.fill();

    // 贯穿中心的竖直长枪浮雕脊
    c2d.fillRect(cx - 5, cy - 82, 10, 168);
    c2d.fillRect(cx - 28, cy - 10, 56, 8);
  }

  // 下半部阴刻古老安魂铭文横列
  for (let row = 0; row < 6; row++) {
    const ry = h * 0.61 + row * 24;
    const lineW = (row === 0 || row === 5) ? 148 : (184 - (row % 2) * 24);
    ctx.strokeStyle = 'rgba(32, 48, 74, 0.62)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - lineW * 0.5, ry);
    ctx.lineTo(cx + lineW * 0.5, ry);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 248, 255, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - lineW * 0.5, ry + 3);
    ctx.lineTo(cx + lineW * 0.5, ry + 3);
    ctx.stroke();

    bctx.strokeStyle = '#262626';
    bctx.lineWidth = 5;
    bctx.beginPath();
    bctx.moveTo(cx - lineW * 0.5, ry);
    bctx.lineTo(cx + lineW * 0.5, ry);
    bctx.stroke();
  }

  // 顶部积霜与底部雪渍
  const frostTop = ctx.createLinearGradient(0, 0, 0, 90);
  frostTop.addColorStop(0, 'rgba(244,250,255,0.68)');
  frostTop.addColorStop(1, 'rgba(244,250,255,0)');
  ctx.fillStyle = frostTop;
  ctx.fillRect(0, 0, w, 90);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = tracker.tex(new THREE.CanvasTexture(bumpC));
  return { map, bumpMap };
}

/** 构造自然连绵起伏的阿尔卑斯式雪岭山脊网格（彻底告别 6 边圆锥路障！含顶点雪线着色与冰川刃脊） */
function createAlpineRidgeGeometry(THREE, tracker, {
  arcHalfAngle = 1.32,
  radiusX = 28.0,
  radiusZ = 15.0,
  centerZ = -1.5,
  baseThickness = 11.5,
  minHeight = 4.2,
  maxHeight = 18.5,
  centerPassDip = 0.64, // 中央冰谷山口自然下凹系数，敞开远谷霞光与极光视野
  seed = 101,
  uSegs = 84,
  vSegs = 12,
  isFar = false,
} = {}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const vertCount = cols * rows;
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  const ridged = (x) => 1.0 - Math.abs(Math.sin(x));
  const fbmRidge = (u, s) => {
    const a = ridged(u * 5.2 + s * 1.1) * 0.50;
    const b = ridged(u * 11.4 - s * 2.3 + 0.7) * 0.28;
    const c = ridged(u * 23.0 + s * 3.7) * 0.14;
    const d = Math.sin(u * 3.1 + s * 0.5) * 0.08 + 0.08;
    return Math.max(0, Math.min(1.15, a + b + c + d));
  };

  // 颜色调色板：深蓝岩基 → 冷灰冰岩腹 → 银蓝雪脊 → 雪瓷冰白峰冠
  const rockCol = isFar ? [0.16, 0.25, 0.40] : [0.14, 0.21, 0.34];
  const slateCol = isFar ? [0.28, 0.42, 0.62] : [0.26, 0.39, 0.58];
  const snowCol = isFar ? [0.76, 0.88, 0.99] : [0.86, 0.94, 1.00];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = 盆地前沿山脚, 0.56 = 主雪岭刃脊峰线, 1.0 = 山背外坡
    // 山脊纵剖面：缓坡裙脚 → 险峻刃脊主峰 → 外侧雪脊回落
    let profileY;
    if (v <= 0.58) {
      const t = v / 0.58;
      profileY = Math.pow(t, 1.18);
    } else {
      const t = (v - 0.58) / 0.42;
      profileY = 1.0 - t * t * 0.82;
    }

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs; // 0..1 左翼 → 后中 → 右翼
      const ang = (u - 0.5) * 2.0 * arcHalfAngle; // -arcHalfAngle..+arcHalfAngle
      const radialOut = (v - 0.15) * baseThickness;

      // 局部刃脊次级山嘴前后起伏（消除机械平滑圆弧感！）
      const spurOffset = (Math.sin(u * 17.0 + seed) * 1.15 + Math.cos(u * 29.0 - seed * 1.4) * 0.55) * Math.sin(v * Math.PI);
      const rx = radiusX + radialOut + spurOffset * 0.55;
      const rz = radiusZ + radialOut + spurOffset * 0.72;

      const x = Math.sin(ang) * rx;
      const z = centerZ - Math.cos(ang) * rz;

      // 高度场：中央 U 型冰川山口自然低鞍 + 东西两翼连绵雄伟雪山群峰
      const distFromCenter = Math.abs(u - 0.5) * 2.0; // 0 在中央，1 在两翼
      const passEnvelope = 1.0 - centerPassDip * Math.exp(-Math.pow(distFromCenter / 0.34, 2.2));
      const wingTaper = 1.0 - 0.32 * Math.pow(Math.max(0, (distFromCenter - 0.72) / 0.28), 1.8);
      const ridgeNoise = fbmRidge(u * 2.8, seed);
      const crestH = (minHeight + (maxHeight - minHeight) * Math.pow(ridgeNoise, 1.25)) * passEnvelope * wingTaper;

      // 坡面冰川冲沟刻痕与二次台阶
      const gully = Math.sin(u * 38.0 + v * 5.2 + seed) * 0.55 * Math.sin(v * Math.PI) * (1.0 - Math.abs(v - 0.58));
      const y = -0.65 + crestH * profileY + gully;

      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = u * 10.0;
      uvs[idx * 2 + 1] = v * 3.0;

      // 按高程与刃脊雪线混合顶点色（山脚暗玄岩、中腹冰青岩、刃脊与缓雪坡自然积雪）
      const elevNorm = Math.max(0, Math.min(1, (y + 0.4) / Math.max(4.0, maxHeight * 0.85)));
      const snowLine = Math.max(0, Math.min(1, (profileY - 0.36) * 1.45 + (ridgeNoise - 0.45) * 0.32 + (v < 0.22 ? (0.22 - v) * 2.4 : 0)));
      const midBlend = Math.min(1, elevNorm * 1.35);
      const r0 = rockCol[0] + (slateCol[0] - rockCol[0]) * midBlend;
      const g0 = rockCol[1] + (slateCol[1] - rockCol[1]) * midBlend;
      const b0 = rockCol[2] + (slateCol[2] - rockCol[2]) * midBlend;

      const sMix = Math.max(0, Math.min(1, snowLine * 0.92));
      colors[idx * 3] = r0 + (snowCol[0] - r0) * sMix;
      colors[idx * 3 + 1] = g0 + (snowCol[1] - g0) * sMix;
      colors[idx * 3 + 2] = b0 + (snowCol[2] - b0) * sMix;
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 构造残缺凹槽古典断柱几何体（真实 16 道竖向凹槽 + 自然斜劈残断顶部，彻底告别平滑圆柱！） */
function createFlutedBrokenColumnGeo(THREE, tracker, radius, height, seed) {
  const segR = 32;
  const segH = 10;
  const geo = tracker.geo(new THREE.CylinderGeometry(
    Math.max(0.12, radius * 0.92),
    Math.max(0.14, radius),
    Math.max(0.5, height),
    segR,
    segH,
    false
  ));
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position;
  const breakTiltAngle = (seed % 7) * 0.85;
  const breakSlope = 0.24 + ((seed % 5) * 0.045);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const yn = Math.max(0, Math.min(1, y / Math.max(0.01, height)));
    const ang = Math.atan2(z, x);

    // 柱身雕刻 16 道经典古典凹槽（Fluting）
    if (r > radius * 0.35 && yn > 0.04 && yn < 0.96) {
      const fluteWave = Math.max(0, Math.sin(ang * 16.0));
      const groove = 1.0 - 0.078 * Math.pow(fluteWave, 1.35);
      // 柱腰微凸（古典收分 Entasis）
      const entasis = 1.0 + Math.sin(yn * Math.PI) * 0.03;
      x *= groove * entasis;
      z *= groove * entasis;
    }

    // 顶部残缺斜劈断口（非对称崩裂石茬，彻底告别机械平切！）
    if (yn > 0.72) {
      const topT = (yn - 0.72) / 0.28;
      const dirVal = Math.cos(ang - breakTiltAngle);
      const chip = Math.sin(ang * 5.0 + seed) * 0.075 + Math.cos(ang * 9.0 - seed) * 0.035;
      y += (dirVal * breakSlope + chip) * height * topT;
    }

    pos.setXYZ(i, x, Math.max(0, y), z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta, isSoftware } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeSeededRandom(20261205);

  // 预分配复用对象（杜绝 update 逐帧 GC）
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpColC = new THREE.Color();
  const deadCrystalCol = new THREE.Color(0x5c759e);
  const deadEmissiveCol = new THREE.Color(0x2858a8);
  const deadVioletEmissiveCol = new THREE.Color(0x4b348c);
  const surgeGoldCol = new THREE.Color(0xfff1c1);
  const auroraCyanCol = new THREE.Color(0x38bdf8);
  const auroraDeepCol = new THREE.Color(0x60a5fa);
  const bladeDormantCol = new THREE.Color(0xf8fafc);
  const bladeGoldCol = new THREE.Color(0xfef08a);
  const bladeSolarCol = new THREE.Color(0xffffff);
  const dummyObj = new THREE.Object3D();

  // 场景核心状态机
  const state = {
    swordDrawn: false,
    swordAnim: 0,           // 0..1 拔剑与天柱爆发进度
    swordWaveRadius: 0,     // 向四周崖壁席卷的矿脉点亮波半径
    spearReinforced: false,
    spearSealAnim: 0,       // 0..1 诺曼底军枪加固封印进度
    spearShockTime: -10,    // 最近一次冲击波爆发时间
    moltResonance: 0,       // 探查叙拉古冰丘时的剧烈低温共振衰减量
    brazierLit: false,
    brazierGlow: 0,         // 0..1 火油盆点亮渐变
    laojiInspected: false,
    tremorClock: 0,
    tremorStrength: 0,
    lastElapsed: 0,
  };

  // =========================================================================
  // 阶段 1 · 精制：盆地冻土冰原主舞台、三面环抱玄岩雪崖、出口锚点与地标
  // =========================================================================
  const floorTex = createBasinFloorTextures(THREE, tracker);
  const crystalCrackTex = createCrackedCrystalTexture(THREE, tracker);
  const bannerTex = createHelaBannerTexture(THREE, tracker);
  const sunEmblemTex = createSunEmblemTexture(THREE, tracker);
  const shieldTex = createBattleShieldTexture(THREE, tracker);
  const reliefSteleTex = createReliefSteleTextures(THREE, tracker);

  // 安全可选链读取全套雪原 / 冰晶 / 哥特石材 / 大理石 / 寒木 / 锻铁 PBR 通道
  const snowGroundNorm = clonePbrTex(THREE, tracker, texLib?.snowGround?.normalMap, 6, 4) || worldTex?.normals?.plaster || null;
  const snowGroundMap = clonePbrTex(THREE, tracker, texLib?.snowGround?.map, 4, 4);
  const snowGroundRough = clonePbrTex(THREE, tracker, texLib?.snowGround?.roughnessMap, 4, 4) || worldTex?.roughness?.plaster || null;

  const mountainNorm = clonePbrTex(THREE, tracker, texLib?.snowGround?.normalMap, 10, 4)
    || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.normalMap, 10, 4)
    || worldTex?.normals?.ashlar
    || null;
  const mountainRough = clonePbrTex(THREE, tracker, texLib?.snowGround?.roughnessMap, 10, 4)
    || worldTex?.roughness?.ashlar
    || null;

  const stonePbrMap = clonePbrTex(THREE, tracker, texLib?.courtyardStone?.map, 2.2, 2.2) || worldTex?.stoneWall?.('dark') || null;
  const stonePbrNorm = clonePbrTex(THREE, tracker, texLib?.courtyardStone?.normalMap, 2.2, 2.2) || worldTex?.normals?.ashlar || null;
  const stonePbrRough = clonePbrTex(THREE, tracker, texLib?.courtyardStone?.roughnessMap, 2.2, 2.2) || worldTex?.roughness?.ashlar || null;

  const marblePbrMap = clonePbrTex(THREE, tracker, texLib?.marble?.map, 1.8, 1.8) || stonePbrMap;
  const marblePbrNorm = clonePbrTex(THREE, tracker, texLib?.marble?.normalMap, 1.8, 1.8) || worldTex?.normals?.marble || null;
  const marblePbrRough = clonePbrTex(THREE, tracker, texLib?.marble?.roughnessMap, 1.8, 1.8) || worldTex?.roughness?.marble || null;

  const iceCrystalNorm = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.normalMap, 1.6, 2.0) || worldTex?.normals?.marble || null;
  const iceCrystalRough = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.roughnessMap, 1.6, 2.0) || worldTex?.roughness?.marble || null;
  const iceCrystalEmis = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.emissiveMap, 1.6, 2.0);

  const barkPbrNorm = clonePbrTex(THREE, tracker, texLib?.darkBark?.normalMap, 1.5, 2.2) || worldTex?.normals?.walnut || null;
  const barkPbrRough = clonePbrTex(THREE, tracker, texLib?.darkBark?.roughnessMap, 1.5, 2.2) || worldTex?.roughness?.walnut || null;
  const ironPbrNorm = worldTex?.normals?.iron || null;
  const ironPbrRough = worldTex?.roughness?.iron || null;

  // 主冰原冻土地面（宽广延伸至连绵群山脚下，叠加雪地 PBR 法线微起伏）
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: floorTex.map,
    normalMap: snowGroundNorm,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: floorTex.roughnessMap,
    color: 0xb8cae2,
    roughness: 0.72,
    metalness: 0.12,
  }));
  const ground = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(66, 36)), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.set(0, 0, -6.5);
  ground.receiveShadow = true;
  group.add(ground);

  // 自定义 GLSL 冰原地脉发光覆盖层（拔出圣剑后，千万赫兰人的心火温度顺地脉向圣剑奔涌！）
  const leyWebMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSwordPos: { value: new THREE.Vector2(4.8, -1.1) },
      uRiftPos: { value: new THREE.Vector2(-0.8, -1.8) },
      uWaveRadius: { value: 0 },
      uSwordActive: { value: 0 },
      uSealed: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uSwordPos;
      uniform vec2 uRiftPos;
      uniform float uWaveRadius;
      uniform float uSwordActive;
      uniform float uSealed;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 pos = vWorldPos.xz;
        float distSword = length(pos - uSwordPos);
        float distRift = length(pos - uRiftPos);

        // 放射状地脉裂纹网格
        float angleS = atan(pos.y - uSwordPos.y, pos.x - uSwordPos.x);
        float veins1 = abs(sin(angleS * 9.0 + noise(pos * 0.45) * 5.2));
        float veins2 = abs(sin(pos.x * 0.85 + pos.y * 0.65 + noise(pos * 0.7) * 4.5));
        float crack = smoothstep(0.11, 0.0, min(veins1, veins2));

        // 沿矿脉向圣剑奔涌的光流脉冲
        float flowIn = 0.5 + 0.5 * sin(distSword * 1.8 + uTime * 4.6);
        float waveMask = smoothstep(uWaveRadius + 2.5, uWaveRadius - 4.0, distSword) * uSwordActive;
        float waveFront = exp(-pow((distSword - uWaveRadius) * 0.55, 2.0)) * uSwordActive;

        vec3 dormantCol = vec3(0.08, 0.22, 0.45) * exp(-distRift * 0.24) * (0.35 + 0.25 * sin(uTime * 2.4));
        vec3 sealCol = vec3(0.45, 0.82, 1.0) * exp(-distRift * 0.28) * uSealed * 0.75;
        vec3 solarVeinCol = mix(vec3(0.32, 0.78, 1.0), vec3(1.0, 0.94, 0.72), flowIn * 0.65);

        vec3 col = dormantCol * crack + sealCol * crack;
        col += solarVeinCol * crack * waveMask * (0.75 + 0.45 * flowIn);
        col += vec3(1.0, 0.97, 0.86) * waveFront * (0.42 + crack * 0.95);

        // 边缘柔化防止硬边界
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                       * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        float alpha = clamp(length(col) * edgeFade * 0.88, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const leyWeb = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 24)), leyWebMat);
  leyWeb.rotation.x = -Math.PI * 0.5;
  leyWeb.position.set(0, 0.028, -3.6);
  group.add(leyWeb);

  // 共享岩石 / 冰岩 / 古典大理石 / 雪地 / 锻铁 PBR 材质库
  const basaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: stonePbrRough,
    color: 0x334766,
    emissive: new THREE.Color(0x112442),
    emissiveIntensity: 0.32,
    roughness: 0.84,
    metalness: 0.12,
    flatShading: true,
  }));
  const iceCliffMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: iceCrystalRough,
    color: 0x567ba8,
    emissive: new THREE.Color(0x1b3c6c),
    emissiveIntensity: 0.42,
    roughness: 0.36,
    metalness: 0.14,
    clearcoat: 0.72,
    flatShading: true,
  }));
  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: snowGroundMap,
    normalMap: snowGroundNorm,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: snowGroundRough,
    color: 0xe6f3ff,
    emissive: new THREE.Color(0x243f66),
    emissiveIntensity: 0.28,
    roughness: 0.64,
    metalness: 0.06,
  }));
  const altarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: stonePbrRough,
    color: 0xa3b7cf,
    emissive: new THREE.Color(0x182d4d),
    emissiveIntensity: 0.20,
    roughness: 0.74,
    metalness: 0.08,
  }));
  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: marblePbrMap,
    normalMap: marblePbrNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: marblePbrRough,
    color: 0xdbe9f8,
    emissive: new THREE.Color(0x1d3559),
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0.06,
  }));
  const reliefFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: reliefSteleTex.map,
    bumpMap: reliefSteleTex.bumpMap,
    bumpScale: 0.045,
    roughnessMap: marblePbrRough,
    color: 0xe8f2fc,
    emissive: new THREE.Color(0x1a3357),
    emissiveIntensity: 0.24,
    roughness: 0.54,
    metalness: 0.08,
  }));
  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: ironPbrRough,
    color: 0x263142,
    roughness: 0.38,
    metalness: 0.88,
  }));
  const warmBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xd4a962,
    emissive: new THREE.Color(0x4a310e),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.88,
  }));

  // 极北盆地冷蓝崖壁边缘天光（自群山斜后方勾勒雪岭、古龙肋骨与哥特安魂石环层次）
  const basinRimDirLight = new THREE.DirectionalLight(0x7cb8f8, 1.15);
  basinRimDirLight.position.set(-10, 18, -14);
  group.add(basinRimDirLight);
  const basinFillHemi = new THREE.HemisphereLight(0x5b95d8, 0x16243d, 0.55);
  group.add(basinFillHemi);

  // =========================================================================
  // 盆地四周自然宏伟的起伏连绵雪山轮廓（彻底告别 6 边圆锥路障！）
  // 双层环盆地冰川雪岭山脉 + 中央 U 型山口敞开远谷极光与晨曦视野
  // =========================================================================
  const innerRidgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: mountainNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: mountainRough,
    emissive: new THREE.Color(0x162e52),
    emissiveIntensity: 0.30,
    roughness: 0.72,
    metalness: 0.08,
    flatShading: true,
  }));
  const outerRidgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: mountainNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    emissive: new THREE.Color(0x1c3a68),
    emissiveIntensity: 0.34,
    roughness: 0.76,
    metalness: 0.06,
    flatShading: true,
  }));

  // 内环连绵盆地雪岭（弧形环抱盆地北/东/西三面，两翼雄峰 14..18m，中央温柔下凹为冰川山口 4..5.2m）
  const innerAlpineRidge = new THREE.Mesh(
    createAlpineRidgeGeometry(THREE, tracker, {
      arcHalfAngle: 1.46,
      radiusX: 25.5,
      radiusZ: 12.2,
      centerZ: 0.5,
      baseThickness: 10.5,
      minHeight: 4.4,
      maxHeight: 17.6,
      centerPassDip: 0.68,
      seed: 317,
      uSegs: 88,
      vSegs: 12,
      isFar: false,
    }),
    innerRidgeMat
  );
  innerAlpineRidge.receiveShadow = true;
  group.add(innerAlpineRidge);

  // 外环高耸连绵极北雪山山脉（纵深第二重天际雪岭轮廓，烘托浩瀚极北苍穹，绝无圆锥！）
  const outerAlpineRidge = new THREE.Mesh(
    createAlpineRidgeGeometry(THREE, tracker, {
      arcHalfAngle: 1.38,
      radiusX: 33.5,
      radiusZ: 18.8,
      centerZ: -1.8,
      baseThickness: 13.5,
      minHeight: 7.5,
      maxHeight: 24.5,
      centerPassDip: 0.58,
      seed: 719,
      uSegs: 92,
      vSegs: 12,
      isFar: true,
    }),
    outerRidgeMat
  );
  group.add(outerAlpineRidge);

  // 盆地东西两侧近景层理冰岩翼壁（自然斜坡与折理山嘴收束画面两缘，严格 z <= -0.8 零挡镜）
  const wingCragSpecs = [
    [-22.8, -3.2, 3.6, 8.8, 3.2, 0.35, 11],
    [-21.2, -7.8, 4.4, 11.2, 3.8, -0.25, 12],
    [22.4, -2.6, 3.8, 9.4, 3.3, -0.32, 13],
    [21.4, -7.4, 4.5, 11.8, 3.9, 0.28, 14],
  ];
  const cragRockGeo = tracker.geo(new THREE.DodecahedronGeometry(1.0, 1));
  wingCragSpecs.forEach(([wx, wz, sx, sy, sz, ry, sd]) => {
    const cg = new THREE.Group();
    cg.position.set(wx, -0.4, wz);
    cg.rotation.y = ry;
    const baseRock = new THREE.Mesh(cragRockGeo, sd % 2 === 0 ? iceCliffMat : basaltMat);
    baseRock.scale.set(sx, sy * 0.55, sz);
    baseRock.position.y = sy * 0.44;
    baseRock.receiveShadow = true;
    const shoulder = new THREE.Mesh(cragRockGeo, basaltMat);
    shoulder.scale.set(sx * 0.72, sy * 0.36, sz * 0.78);
    shoulder.position.set(wx < 0 ? sx * 0.38 : -sx * 0.38, sy * 0.24, sz * 0.32);
    shoulder.rotation.set(0.18, sd, -0.22);
    const snowCrest = new THREE.Mesh(cragRockGeo, snowCapMat);
    snowCrest.scale.set(sx * 0.68, sy * 0.14, sz * 0.64);
    snowCrest.position.set(0, sy * 0.88, 0.15);
    cg.add(baseRock, shoulder, snowCrest);
    group.add(cg);
  });

  // 前景多层嶙峋尖锐结晶浮冰台与碎冰岩簇（淘汰光滑椭圆饼，高度严格 <= 0.62m 绝不挡镜头！）
  const fgIceRockMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: crystalCrackTex,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: iceCrystalRough,
    color: 0x8eb8e5,
    emissive: new THREE.Color(0x1b3c6e),
    emissiveIntensity: 0.38,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.90,
    flatShading: true,
  }));
  const fgSharpIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: iceCrystalRough,
    emissiveMap: iceCrystalEmis,
    color: 0xbae6fd,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.36,
    roughness: 0.10,
    metalness: 0.14,
    ior: 1.31,
    transmission: isSoftware ? 0.0 : 0.32,
    thickness: 0.9,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
    flatShading: true,
  }));
  const fgFlatsGeo = tracker.geo(new THREE.CylinderGeometry(0.95, 1.35, 0.38, 6));
  const fgShardGeo = tracker.geo(new THREE.ConeGeometry(0.26, 0.92, 5));
  const fgRockGeo = tracker.geo(new THREE.OctahedronGeometry(0.58, 0));

  const fgMounds = [
    [-19.2, 3.6, 1.55, 0.95, 0.25],
    [-13.5, 4.1, 1.25, 0.78, -0.4],
    [-4.8,  4.3, 1.32, 0.72, 0.55],
    [3.2,   4.4, 1.28, 0.75, -0.35],
    [12.4,  4.1, 1.42, 0.85, 0.42],
    [19.0,  3.5, 1.62, 0.98, -0.28],
  ];
  fgMounds.forEach(([x, z, sx, sz, ry], idx) => {
    const floe = new THREE.Group();
    floe.position.set(x, 0, z);
    floe.rotation.y = ry;

    // 主尖棱六角切面浮冰块
    const slab = new THREE.Mesh(fgFlatsGeo, fgIceRockMat);
    slab.scale.set(sx, 0.85, sz);
    slab.position.set(0, 0.14, 0);
    floe.add(slab);

    // 二级错落斜切结晶岩块
    const subA = new THREE.Mesh(fgRockGeo, basaltMat);
    subA.scale.set(sx * 0.72, 0.48, sz * 0.65);
    subA.position.set(-sx * 0.48, 0.18, 0.16);
    subA.rotation.set(0.18, idx * 0.9, -0.24);
    const subB = new THREE.Mesh(fgRockGeo, fgIceRockMat);
    subB.scale.set(sx * 0.58, 0.42, sz * 0.55);
    subB.position.set(sx * 0.52, 0.16, -0.14);
    subB.rotation.set(-0.22, idx * 1.3, 0.28);
    floe.add(subA, subB);

    // 斜向刺出的 2-3 枚迷你尖锐冰棱刃
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(fgShardGeo, fgSharpIceMat);
      const side = s === 0 ? -1 : s === 1 ? 1 : 0;
      sp.position.set(side * sx * 0.42, 0.26, (s - 1) * 0.18);
      sp.scale.set(0.75, 0.52 + (s % 2) * 0.22, 0.75);
      sp.rotation.set((s - 1) * 0.25, s * 1.1, -side * 0.52);
      floe.add(sp);
    }
    group.add(floe);
  });

  // =========================================================================
  // 盆地中央古堡安魂圣所建筑构件工厂：多阶倒角石坛、残缺凹槽古典断柱、浮雕石碑、锻铁风灯
  // =========================================================================
  const stormLanterns = [];
  const battlePennants = [];

  /** 构造真正倒角（Bevel）八角/多边石坛阶台 */
  function createBeveledPolygonSlabGeo(sides, radius, height, bevel = 0.055) {
    const sh = new THREE.Shape();
    const n = Math.max(4, sides);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.06, height - bevel * 2),
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
    }));
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, bevel, 0);
    g.computeVertexNormals();
    return g;
  }

  /** 构造残缺凹槽古典断柱（含阿提卡古典柱基 + 16 凹槽断柱 + 顶部斜劈积雪与散落断鼓） */
  function buildBrokenFlutedColumn(parent, {
    x = 0,
    z = 0,
    radius = 0.34,
    height = 2.25,
    seed = 11,
    hasFallenDrum = false,
    drumDir = 1,
  } = {}) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);

    // 方石台座 + 古典双环柱础（Attic Base）
    const plinth = new THREE.Mesh(
      createBeveledPolygonSlabGeo(4, radius * 1.62, 0.22, 0.035),
      altarStoneMat
    );
    plinth.receiveShadow = true;
    const baseProfile = [
      new THREE.Vector2(0.01, 0.20),
      new THREE.Vector2(radius * 1.26, 0.20),
      new THREE.Vector2(radius * 1.32, 0.27),
      new THREE.Vector2(radius * 1.18, 0.34),
      new THREE.Vector2(radius * 1.06, 0.40),
      new THREE.Vector2(radius * 1.16, 0.46),
      new THREE.Vector2(radius * 1.02, 0.52),
    ];
    const atticBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 18)), carvedMarbleMat);
    atticBase.receiveShadow = true;

    // 16 凹槽残缺断柱主体
    const shaftH = Math.max(0.65, height - 0.50);
    const shaft = new THREE.Mesh(
      createFlutedBrokenColumnGeo(THREE, tracker, radius, shaftH, seed),
      carvedMarbleMat
    );
    shaft.position.y = 0.48;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    // 断口高缘微覆白雪与冰茬
    const breakSnow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 0.72, radius * 0.86, 0.12, 8)), snowCapMat);
    breakSnow.position.set(Math.cos((seed % 7) * 0.85) * radius * 0.18, height * 0.96, Math.sin((seed % 7) * 0.85) * radius * 0.18);
    breakSnow.rotation.set(0.18, seed, -0.15);
    cg.add(plinth, atticBase, shaft, breakSnow);

    // 可选：一截半埋在雪中的倾倒凹槽断柱鼓
    if (hasFallenDrum) {
      const drum = new THREE.Mesh(
        createFlutedBrokenColumnGeo(THREE, tracker, radius * 0.92, 0.95, seed + 29),
        carvedMarbleMat
      );
      drum.position.set(drumDir * (radius * 2.25), radius * 0.62, 0.42);
      drum.rotation.set(Math.PI * 0.48, drumDir * 0.42, drumDir * 0.72);
      drum.castShadow = true;
      drum.receiveShadow = true;
      cg.add(drum);
    }

    parent.add(cg);
    return cg;
  }

  /** 构造哥特浮雕纪念石碑（倒角台座 + 哥特三叶尖顶碑体 + 阳刻凹凸浮雕碑面 + 两侧雕花小柱） */
  function buildCarvedReliefStele(parent, { x = 0, z = 0, rotY = 0, scale = 1.0 } = {}) {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    sg.scale.setScalar(scale);

    // 两阶倒角碑座
    const baseLow = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.78, 0.22, 0.035), altarStoneMat);
    baseLow.scale.set(1.22, 1, 0.78);
    const baseMid = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.64, 0.20, 0.03), carvedMarbleMat);
    baseMid.scale.set(1.18, 1, 0.74);
    baseMid.position.y = 0.20;

    // 哥特尖顶倒角石碑廓形（ExtrudeGeometry）
    const sh = new THREE.Shape();
    sh.moveTo(-0.52, 0);
    sh.lineTo(-0.52, 1.38);
    sh.quadraticCurveTo(-0.46, 1.88, 0, 2.15);
    sh.quadraticCurveTo(0.46, 1.88, 0.52, 1.38);
    sh.lineTo(0.52, 0);
    sh.closePath();
    const slabGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: 0.24,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.045,
      bevelThickness: 0.04,
    }));
    slabGeo.translate(0, 0.38, -0.12);
    slabGeo.computeVertexNormals();
    const slabMesh = new THREE.Mesh(slabGeo, carvedMarbleMat);
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;

    // 阳刻凹凸浮雕碑面（正面）
    const reliefPlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.88, 1.48)), reliefFaceMat);
    reliefPlate.position.set(0, 1.18, 0.172);

    // 两侧微缩哥特壁柱与顶饰冰雪冠
    for (const sx of [-0.54, 0.54]) {
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.075, 1.46, 8)), altarStoneMat);
      col.position.set(sx, 1.12, 0.08);
      const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.095, 0.28, 4)), carvedMarbleMat);
      cap.rotation.y = Math.PI * 0.25;
      cap.position.set(sx, 1.98, 0.08);
      sg.add(col, cap);
    }
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), warmBrassMat);
    finial.scale.set(0.75, 1.45, 0.75);
    finial.position.set(0, 2.66, 0);

    sg.add(baseLow, baseMid, slabMesh, reliefPlate, finial);
    parent.add(sg);
    return sg;
  }

  /** 构造哥特锻铁风灯（八角石座 + 锻铁卷草弯臂 + 摇曳六面铁笼风灯 + 暖金冰辉玻璃，零额外 PointLight） */
  function buildWroughtIronStormLantern(parent, { x = 0, z = 0, height = 2.65, rotY = 0, warm = true } = {}) {
    const lg = new THREE.Group();
    lg.position.set(x, 0, z);
    lg.rotation.y = rotY;

    // 倒角石铁基墩 + 八棱锻铁立柱
    const plinth = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 0.28, 0.26, 0.03), altarStoneMat);
    const ironFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.19, 0.36, 8)), forgedIronMat);
    ironFoot.position.y = 0.42;
    const poleH = Math.max(1.4, height - 0.55);
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.068, poleH, 8)), forgedIronMat);
    pole.position.y = 0.55 + poleH * 0.5;
    pole.castShadow = true;

    const midCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.022, 6, 12)), warmBrassMat);
    midCollar.rotation.x = Math.PI * 0.5;
    midCollar.position.y = 0.55 + poleH * 0.62;

    // 锻铁鹅颈卷草挑臂（TubeGeometry 精准弯钩）
    const topY = 0.55 + poleH;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, topY - 0.32, 0),
      new THREE.Vector3(0.06, topY + 0.14, 0),
      new THREE.Vector3(0.32, topY + 0.28, 0),
      new THREE.Vector3(0.56, topY + 0.12, 0),
      new THREE.Vector3(0.58, topY - 0.04, 0),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.026, 6, false)), forgedIronMat);
    const scrollBrace = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 6, 14, Math.PI * 1.35)), forgedIronMat);
    scrollBrace.position.set(0.18, topY - 0.04, 0);
    scrollBrace.rotation.z = 0.45;
    const postFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.24, 4)), warmBrassMat);
    postFinial.position.set(0, topY + 0.14, 0);

    // 悬吊摇曳的六棱哥特锻铁笼式风灯本体
    const cagePivot = new THREE.Group();
    cagePivot.position.set(0.58, topY - 0.04, 0);
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6)), forgedIronMat);
    chain.position.y = -0.11;
    const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.22, 6)), forgedIronMat);
    hood.position.y = -0.28;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: warm ? 0xfff5d6 : 0xdbf4ff,
      emissive: new THREE.Color(warm ? 0xffa93a : 0x60a5fa),
      emissiveIntensity: 2.2,
      roughness: 0.16,
      metalness: 0.05,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.11, 0.34, 6)), glassMat);
    glass.position.y = -0.52;
    const bottomCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.16, 6)), forgedIronMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.y = -0.76;
    // 六根细锻铁风灯护棱
    const barGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 4));
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(barGeo, forgedIronMat);
      bar.position.set(Math.cos(a) * 0.155, -0.52, Math.sin(a) * 0.155);
      cagePivot.add(bar);
    }
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || texLib?.softGlowDisc || null,
      color: warm ? 0xffbe5c : 0x7dd3fc,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.52;
    halo.scale.set(1.85, 1.85, 1);

    cagePivot.add(chain, hood, glass, bottomCap, halo);
    lg.add(plinth, ironFoot, pole, midCollar, armMesh, scrollBrace, postFinial, cagePivot);
    parent.add(lg);
    stormLanterns.push({ pivot: cagePivot, glassMat, haloMat, phase: stormLanterns.length * 1.57, warm });
    return lg;
  }

  // =========================================================================
  // 中央安魂纪念石环（7 根残缺凹槽古典断柱 + 4 座浮雕石碑 + 5 盏锻铁风灯）
  // 精准落位于 z ∈ [-4.15, -1.55] 避开中央行道与 4 处水镜池，与 near.js 柱廊形成双层宏伟纵深！
  // =========================================================================
  const memorialRingGroup = new THREE.Group();
  group.add(memorialRingGroup);

  const brokenColSpecs = [
    { x: -4.15, z: -3.25, radius: 0.34, height: 2.65, seed: 11, hasFallenDrum: true, drumDir: -1 },
    { x: -2.45, z: -3.95, radius: 0.36, height: 2.35, seed: 23, hasFallenDrum: false, drumDir: 1 },
    { x: -0.65, z: -4.12, radius: 0.34, height: 1.58, seed: 37, hasFallenDrum: false, drumDir: 1 },
    { x: 1.25, z: -3.98, radius: 0.36, height: 2.20, seed: 49, hasFallenDrum: true, drumDir: 1 },
    { x: 2.95, z: -3.62, radius: 0.34, height: 2.48, seed: 61, hasFallenDrum: false, drumDir: 1 },
    { x: 6.45, z: -3.35, radius: 0.35, height: 2.55, seed: 73, hasFallenDrum: true, drumDir: 1 },
    { x: -3.45, z: -1.72, radius: 0.32, height: 1.68, seed: 85, hasFallenDrum: false, drumDir: -1 },
  ];
  brokenColSpecs.forEach((spec) => buildBrokenFlutedColumn(memorialRingGroup, spec));

  // 4 座古典浮雕安魂石碑（分守中央地脉纪念石环与圣剑祭坛两翼）
  const reliefSteleSpecs = [
    { x: -2.95, z: -2.88, rotY: 0.36, scale: 0.94 },
    { x: 1.88, z: -2.98, rotY: -0.34, scale: 0.92 },
    { x: 3.18, z: -2.38, rotY: 0.32, scale: 0.88 },
    { x: 6.72, z: -2.28, rotY: -0.38, scale: 0.90 },
  ];
  reliefSteleSpecs.forEach((sp) => buildCarvedReliefStele(memorialRingGroup, sp));

  // 5 盏锻铁风灯（暖金长明守魂光 + 极北霜蓝风灯，照耀多阶倒角石坛与战后防线）
  const stormLanternSpecs = [
    { x: -3.28, z: -0.88, height: 2.55, rotY: 0.55, warm: true },
    { x: 1.48, z: -2.42, height: 2.68, rotY: -2.25, warm: true },
    { x: 2.86, z: -1.86, height: 2.58, rotY: 0.42, warm: true },
    { x: 6.82, z: -1.62, height: 2.62, rotY: -2.55, warm: true },
    { x: -7.25, z: -1.58, height: 2.48, rotY: 0.72, warm: false },
  ];
  stormLanternSpecs.forEach((sp) => buildWroughtIronStormLantern(memorialRingGroup, sp));

  // =========================================================================
  // 阶段 1 & 3 · 嵌满四面崖壁的 34 组黯淡魔晶矿脉（拔剑后由近及远逐层重燃！）
  // =========================================================================
  const crystalGeoHex = tracker.geo(new THREE.CylinderGeometry(0.12, 0.42, 2.6, 6));
  crystalGeoHex.translate(0, 1.3, 0);
  const crystalSpireGeo = tracker.geo(new THREE.ConeGeometry(0.32, 2.1, 6));
  crystalSpireGeo.translate(0, 1.05, 0);
  const veinStripGeo = tracker.geo(new THREE.BoxGeometry(0.26, 3.8, 0.22));

  const cliffCrystalNodes = [];
  const crystalPositions = [
    // 后方中景崖壁（由左至右）
    [-19.5, 2.4, -7.2, 1.25, 0.35],
    [-17.2, 5.2, -9.0, 1.15, -0.2],
    [-14.6, 2.0, -9.2, 1.35, 0.25],
    [-12.2, 6.2, -10.5, 1.2, -0.35],
    [-10.4, 2.8, -10.2, 1.1, 0.18],
    [-8.2, 5.6, -11.4, 1.3, -0.25],
    [-5.6, 2.6, -11.2, 1.25, 0.32],
    [-3.4, 6.8, -12.0, 1.4, -0.18],
    [-1.2, 3.0, -11.8, 1.35, 0.22],
    [1.4, 6.4, -12.2, 1.45, -0.3],
    [3.8, 2.8, -11.6, 1.5, 0.16],
    [5.8, 7.2, -12.0, 1.4, -0.22],
    [7.8, 3.4, -11.2, 1.3, 0.28],
    [10.8, 6.6, -11.5, 1.45, -0.25],
    [13.4, 3.2, -10.4, 1.35, 0.35],
    [15.8, 6.0, -9.8, 1.25, -0.18],
    [18.4, 2.6, -8.2, 1.4, 0.22],
    [20.2, 5.5, -7.2, 1.3, -0.32],
    // 两侧近崖与低位矿脉簇
    [-20.8, 1.2, -3.2, 1.1, 0.45],
    [-18.8, 0.8, -4.8, 0.95, 0.3],
    [-13.0, 0.7, -7.4, 1.0, -0.28],
    [-7.8, 1.0, -8.6, 1.05, 0.25],
    [-3.2, 0.9, -9.2, 1.15, -0.22],
    [2.2, 1.1, -9.0, 1.2, 0.32],
    [6.6, 1.2, -8.8, 1.15, -0.26],
    [12.8, 0.9, -7.6, 1.1, 0.28],
    [16.8, 1.0, -5.8, 1.25, -0.34],
    [20.4, 1.4, -3.4, 1.2, -0.45],
    // 高崖远景巨型矿晶带（按 fov=38 视锥精确校准 y ∈ [6.8, 8.6] 完整入画）
    [-15.5, 7.0, -14.2, 1.75, 0.2],
    [-9.0, 7.8, -15.5, 1.85, -0.22],
    [-2.0, 8.3, -16.0, 1.9, 0.15],
    [5.2, 8.5, -16.2, 1.95, -0.18],
    [12.4, 7.6, -15.2, 1.8, 0.25],
    [18.8, 6.8, -13.6, 1.7, -0.28],
  ];

  crystalPositions.forEach(([x, y, z, sc, tilt], idx) => {
    const cg = new THREE.Group();
    const isVioletVein = idx % 3 === 1;
    const baseDormantEmissive = (isVioletVein ? deadVioletEmissiveCol : deadEmissiveCol).clone();
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      map: crystalCrackTex,
      normalMap: iceCrystalNorm,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: iceCrystalRough,
      color: deadCrystalCol.clone(),
      emissive: baseDormantEmissive,
      emissiveIntensity: 0.46,
      roughness: 0.26,
      metalness: 0.24,
      flatShading: true,
    }));

    const mainShard = new THREE.Mesh(crystalGeoHex, mat);
    mainShard.scale.setScalar(sc);
    mainShard.rotation.z = tilt;
    cg.add(mainShard);

    const sideA = new THREE.Mesh(crystalSpireGeo, mat);
    sideA.position.set(0.42 * sc, 0.1, 0.22 * sc);
    sideA.rotation.set(0.24, 0.4, tilt - 0.38);
    sideA.scale.setScalar(sc * 0.72);
    cg.add(sideA);

    const sideB = new THREE.Mesh(crystalSpireGeo, mat);
    sideB.position.set(-0.38 * sc, 0.05, -0.18 * sc);
    sideB.rotation.set(-0.2, -0.3, tilt + 0.44);
    sideB.scale.setScalar(sc * 0.64);
    cg.add(sideB);

    // 每隔一组加一条嵌入崖壁缝隙的延伸矿脉光条
    if (idx % 3 === 0) {
      const strip = new THREE.Mesh(veinStripGeo, mat);
      strip.position.set(0, 0.9 * sc, -0.25);
      strip.rotation.z = tilt * 1.4 + (idx % 2 === 0 ? 0.55 : -0.55);
      strip.scale.set(sc * 0.7, sc * 1.15, sc * 0.7);
      cg.add(strip);
    }

    cg.position.set(x, y, z);
    group.add(cg);

    const distFromSword = Math.hypot(x - 4.8, y - 1.5, z - (-1.1));
    cliffCrystalNodes.push({
      group: cg,
      mat,
      baseEmissive: baseDormantEmissive.clone(),
      distFromSword,
      phase: idx * 0.47,
      lit: 0,
    });
  });

  // 崖壁冷蓝盆地基础天光 + 矿脉重燃时照亮全场的极光补光灯（保持待机不死黑）
  const auroraFillLight = new THREE.PointLight(0x52a8f5, 2.2, 54, 1.25);
  auroraFillLight.position.set(0, 11.5, -5.5);
  group.add(auroraFillLight);

  // =========================================================================
  // 阶段 3 · 自定义 GLSL 天穹：压迫发黑风暴厚云（拔剑可劈开白金破晓云裂！）+ 极光垂幕
  // =========================================================================
  const stormCloudMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSplit: { value: 0 },
      uLightning: { value: 0 },
      uNightFactor: { value: 1 },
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
      uniform float uSplit;
      uniform float uLightning;
      uniform float uNightFactor;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float n1 = fbm(vec2(uv.x * 5.2 + uTime * 0.035, uv.y * 3.1 - uTime * 0.02));
        float n2 = fbm(vec2(uv.x * 10.0 - uTime * 0.05, uv.y * 6.0 + n1 * 1.4));
        float cloud = smoothstep(0.22, 0.85, n1 * 0.65 + n2 * 0.45);

        // 圣剑破暗时在 x ≈ 0.557（精确对齐圣剑 x=4.8）硬生生劈开一道贯穿云幕的炽白天光裂缝
        float seamX = 0.557 + (n1 - 0.5) * 0.042;
        float distSeam = abs(uv.x - seamX);
        float riftWidth = uSplit * 0.145;
        float riftClear = smoothstep(riftWidth * 0.25, riftWidth + 0.055, distSeam);
        float riftRim = exp(-pow((distSeam - riftWidth * 0.62) * 14.0, 2.0)) * uSplit;
        float coreSky = exp(-distSeam * distSeam * 110.0) * uSplit;

        vec3 darkCloud = mix(vec3(0.07, 0.10, 0.18), vec3(0.03, 0.04, 0.09), uNightFactor);
        vec3 rimCloud = vec3(0.18, 0.25, 0.38);
        vec3 col = mix(darkCloud, rimCloud, n2 * 0.65);

        // 闪电照亮云层
        col += vec3(0.45, 0.62, 0.92) * uLightning * (0.4 + n2 * 0.8);
        // 太阳白金裂云边缘灼光
        col += vec3(1.0, 0.95, 0.78) * riftRim * 1.65;
        col += vec3(1.0, 0.99, 0.94) * coreSky * 1.9;

        float edgeFade = smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.82, uv.y)
                       * smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x);
        float alpha = clamp(cloud * edgeFade * (0.86 * riftClear + riftRim * 0.65 + coreSky * 0.55), 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const stormCloudMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(84, 13, 1, 1)), stormCloudMat);
  stormCloudMesh.position.set(0, 9.6, -17.5);
  stormCloudMesh.rotation.x = 0.22;
  group.add(stormCloudMesh);

  // 圣剑破暗后在冰崖上空升起的幽蓝金白极光幕帘
  const auroraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.04 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(uv.x * 9.0) * 1.8;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float wave = sin(vUv.x * 16.0 + uTime * 0.8) * 0.5 + 0.5;
        float ribbon = sin(vUv.x * 34.0 - uTime * 1.35 + sin(vUv.y * 5.0)) * 0.5 + 0.5;
        float curtain = pow(ribbon, 1.8) * (0.45 + 0.55 * wave);
        float vMask = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float hMask = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        vec3 col = mix(vec3(0.15, 0.68, 1.0), vec3(0.68, 0.92, 1.0), vUv.y);
        col = mix(col, vec3(1.0, 0.96, 0.82), smoothstep(0.42, 0.62, vUv.x) * (1.0 - vUv.y) * 0.55);
        float alpha = curtain * vMask * hMask * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const auroraCurtain = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(64, 11, 42, 6)), auroraMat);
  auroraCurtain.position.set(0, 8.6, -21.5);
  group.add(auroraCurtain);

  // =========================================================================
  // 核心地标 1 · 盆地中央地脉裂口 + 诺曼底钉入冻土的军枪与冻硬深蓝战旗 (x: -0.8, z: -1.8)
  // =========================================================================
  const riftGroup = new THREE.Group();
  riftGroup.position.set(-0.8, 0, -1.8);
  group.add(riftGroup);

  // 锯齿崩裂地脉裂口自定义 GLSL Shader（暗蓝抽离涡旋 ↔ 银蓝星霜封印）
  const leyRiftMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSealed: { value: 0 },
      uTremor: { value: 0 },
      uSolar: { value: 0 },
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
      uniform float uSealed;
      uniform float uTremor;
      uniform float uSolar;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        // 锯齿撕裂形状
        float jag = sin(p.x * 11.0) * 0.08 + cos(p.x * 23.0) * 0.04;
        float fissure = abs(p.y - jag) * 2.1 + abs(p.x) * 0.58;
        float coreMask = 1.0 - smoothstep(0.28, 0.62, fissure);
        float rimGlow = exp(-pow((fissure - 0.44) * 5.8, 2.0));

        float drainPulse = 0.5 + 0.5 * sin(length(p) * 14.0 + uTime * (4.5 - uSealed * 2.6));
        vec3 abyssCol = vec3(0.02, 0.06, 0.14);
        vec3 drainCol = vec3(0.14, 0.42, 0.85) * (0.55 + drainPulse * 0.5 + uTremor * 1.2);
        vec3 sealCol = vec3(0.55, 0.88, 1.0) * (0.85 + 0.25 * sin(uTime * 3.0));
        vec3 solarCol = vec3(1.0, 0.94, 0.72) * uSolar * 0.8;

        vec3 glowCol = mix(drainCol, sealCol, uSealed) + solarCol;
        vec3 col = mix(abyssCol, glowCol, rimGlow * 0.95 + (1.0 - coreMask) * 0.35);
        col += glowCol * coreMask * (0.28 + uSealed * 0.45 + uTremor * 0.55);

        float outerFade = 1.0 - smoothstep(0.62, 1.0, length(p * vec2(0.85, 1.15)));
        float alpha = clamp((coreMask * 0.95 + rimGlow * 0.85) * outerFade, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const riftPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.8, 2.8)), leyRiftMat);
  riftPlane.rotation.x = -Math.PI * 0.5;
  riftPlane.position.y = 0.04;
  riftGroup.add(riftPlane);

  // 盆地中央地脉裂口外围：马蹄形多阶倒角安魂石坛缘石（北/东/西三面环抱，前缘敞开零阻行走且避开水镜池）
  const riftCurbArcSegs = 9;
  for (let i = 0; i < riftCurbArcSegs; i++) {
    const t = i / (riftCurbArcSegs - 1);
    const a = Math.PI * 0.96 + t * Math.PI * 1.08; // 环绕裂口西-北-东半环
    const rLow = 2.68;
    const rHigh = 2.28;
    const curbLow = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.52, 0.16, 0.028), altarStoneMat);
    curbLow.scale.set(1.22, 1, 0.66);
    curbLow.position.set(Math.cos(a) * rLow * 1.12, 0.0, Math.sin(a) * rLow * 0.72);
    curbLow.rotation.y = -a + Math.PI * 0.5;
    curbLow.receiveShadow = true;
    riftGroup.add(curbLow);

    if (i % 2 === 0 || (i > 1 && i < riftCurbArcSegs - 2)) {
      const curbTop = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.42, 0.14, 0.025), carvedMarbleMat);
      curbTop.scale.set(1.14, 1, 0.58);
      curbTop.position.set(Math.cos(a) * rHigh * 1.10, 0.14, Math.sin(a) * rHigh * 0.68);
      curbTop.rotation.y = -a + Math.PI * 0.5 + (i === 4 ? 0.08 : 0);
      curbTop.receiveShadow = true;
      riftGroup.add(curbTop);
    }
  }

  // 裂口周围崩裂翘起的冻土冰岩块与倒角断裂祭坛残石
  const riftRocks = [
    [-2.1, 0.16, 0.45, 0.72, 0.28, 0.45, 0.2],
    [-1.2, 0.22, -0.58, 0.85, 0.34, 0.52, -0.3],
    [0.9, 0.18, -0.62, 0.78, 0.30, 0.48, 0.35],
    [2.0, 0.15, 0.38, 0.68, 0.26, 0.44, -0.22],
    [0.2, 0.12, 0.68, 0.56, 0.20, 0.36, 0.15],
  ];
  riftRocks.forEach(([x, y, z, sx, sy, sz, rz]) => {
    const rk = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(1, 0)), basaltMat);
    rk.position.set(x, y, z);
    rk.scale.set(sx, sy, sz);
    rk.rotation.set(0.2, x, rz);
    riftGroup.add(rk);
  });

  // 裂口旁致敬老将诺曼底的半覆坚冰残披风与铁盔（克制庄重）
  const normandyCloakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.76,
    metalness: 0.12,
  }));
  const iceShellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.58,
  }));
  const memorialMound = new THREE.Group();
  memorialMound.position.set(-1.35, 0, -0.35);
  const cloakFold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.22, 0.62)), normandyCloakMat);
  cloakFold.position.set(0, 0.12, 0);
  cloakFold.rotation.set(0.08, 0.32, -0.06);
  const iceCrust = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.46, 1)), iceShellMat);
  iceCrust.scale.set(1.45, 0.48, 0.92);
  iceCrust.position.set(0.08, 0.18, 0.02);
  const helmMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.78 }));
  const normandyHelm = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65)), helmMat);
  normandyHelm.position.set(-0.42, 0.14, 0.16);
  normandyHelm.rotation.z = 0.55;
  memorialMound.add(cloakFold, iceCrust, normandyHelm);
  riftGroup.add(memorialMound);

  // 诺曼底钉入裂口核心的重铁军枪 + 冻成硬铁片状的深蓝战旗
  const spearPivot = new THREE.Group();
  spearPivot.position.set(0.15, 0.0, 0.0);
  spearPivot.rotation.set(0.08, 0.12, -0.18);
  riftGroup.add(spearPivot);

  const darkIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.85,
  }));
  const spearBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.18,
    roughness: 0.24,
    metalness: 0.92,
  }));

  const spearShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 4.95, 10)), forgedIronMat);
  spearShaft.position.y = 2.15;
  spearShaft.castShadow = true;
  spearPivot.add(spearShaft);

  // 钉入冻土的枪尖、精雕锻铁箍环、横桁旗杆挂臂与枪尾八面棱锤
  const spearTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.85, 4)), spearBladeMat);
  spearTip.rotation.x = Math.PI;
  spearTip.position.y = 0.05;
  spearPivot.add(spearTip);

  [1.2, 2.7, 4.25].forEach((ry) => {
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.025, 8, 16)), spearBladeMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = ry;
    spearPivot.add(collar);
  });
  // 军旗横桁与吊环（精雕细化旗杆结构）
  const bannerCrossArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 1.56, 8)), forgedIronMat);
  bannerCrossArm.rotation.z = Math.PI * 0.5;
  bannerCrossArm.position.set(0.76, 4.40, 0.02);
  const crossArmTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), warmBrassMat);
  crossArmTip.position.set(1.56, 4.40, 0.02);
  for (let r = 0; r < 4; r++) {
    const hangRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.012, 6, 12)), warmBrassMat);
    hangRing.position.set(0.22 + r * 0.36, 4.38, 0.02);
    spearPivot.add(hangRing);
  }
  const spearFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.15, 0)), spearBladeMat);
  spearFinial.scale.set(0.85, 1.55, 0.85);
  spearFinial.position.y = 4.72;
  spearPivot.add(bannerCrossArm, crossArmTip, spearFinial);

  // 冻成坚硬褶皱铁片状的深蓝战旗（弯曲硬片几何，随震动高频冷颤而不柔顺飘荡）
  const bannerGeo = tracker.geo(new THREE.PlaneGeometry(1.48, 2.55, 6, 10));
  const bPos = bannerGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    // 尖锐硬挺的冰冻铁片折皱
    const fold = Math.sin((bx + 0.74) * 4.4) * 0.16 + Math.cos(by * 2.6) * 0.08;
    const stiffnessFlare = ((bx + 0.74) / 1.48) * 0.22;
    bPos.setZ(i, fold + stiffnessFlare);
    // 底部破损锯齿
    if (by < -1.1) {
      bPos.setY(i, by + Math.abs(Math.sin(bx * 8.0)) * 0.24);
    }
  }
  bannerGeo.computeVertexNormals();
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.32,
    metalness: 0.36,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(0x0c2448),
    emissiveIntensity: 0.22,
  }));
  const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
  bannerMesh.position.set(0.76, 3.12, 0.02);
  bannerMesh.rotation.y = -0.22;
  bannerMesh.castShadow = true;
  spearPivot.add(bannerMesh);

  // 加固封印后浮现的霜晶护纹符环 + 封印光柱 + 多层扩散星霜冲击波
  const sealRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sealRingInner = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.82, 1.05, 32)), sealRingMat);
  sealRingInner.rotation.x = -Math.PI * 0.5;
  sealRingInner.position.set(0.15, 0.08, 0);
  const sealRingOuter = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.55, 1.72, 32)), sealRingMat);
  sealRingOuter.rotation.x = -Math.PI * 0.5;
  sealRingOuter.position.set(0.15, 0.09, 0);
  riftGroup.add(sealRingInner, sealRingOuter);

  const sealPillar = H.createVolumetricShaft(tracker, {
    topR: 0.35,
    botR: 1.05,
    height: 9.5,
    color: 0x60a5fa,
    opacity: 0.0,
  });
  sealPillar.mesh.position.set(0.15, 4.75, 0);
  riftGroup.add(sealPillar.mesh);

  // 3 层星霜扩散冲击波环（加固军枪瞬间从裂口向外横扫）
  const frostShockwaves = [];
  for (let i = 0; i < 3; i++) {
    const swMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i === 0 ? 0xe0f2fe : 0x60a5fa,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const swMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.6, 0.92, 36)), swMat);
    swMesh.rotation.x = -Math.PI * 0.5;
    swMesh.position.set(0.15, 0.1 + i * 0.03, 0);
    riftGroup.add(swMesh);
    frostShockwaves.push({ mesh: swMesh, mat: swMat, delay: i * 0.14 });
  }

  // 加固封印后环绕军枪与深蓝战旗慢旋的 6 枚星霜守护冰棱
  const sealRuneGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const sealRuneMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sealRunes = [];
  for (let i = 0; i < 6; i++) {
    const rn = new THREE.Mesh(sealRuneGeo, sealRuneMat);
    rn.scale.set(0.75, 1.9, 0.75);
    riftGroup.add(rn);
    sealRunes.push({ mesh: rn, angle: (i / 6) * Math.PI * 2, yOff: 1.2 + (i % 3) * 0.65 });
  }

  const riftLight = new THREE.PointLight(0x3b82f6, 1.4, 12, 1.6);
  riftLight.position.set(0.15, 1.2, 0.4);
  riftGroup.add(riftLight);

  // =========================================================================
  // 核心地标 2 · 传世圣剑「索尔希里奥多」（Sol-Heliodor）与雪堆神圣灵魂焦点 (x: 4.8, z: -1.1)
  // =========================================================================
  const swordShrineGroup = new THREE.Group();
  swordShrineGroup.position.set(4.8, 0, -1.1);
  group.add(swordShrineGroup);

  // 三阶倒角八角哥特安魂圣剑石坛（外径严控 <= 1.94m 避开前后冰镜水池，嵌香槟金线脚与洁白冻雪棱台！）
  const pureSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: snowGroundMap,
    normalMap: snowGroundNorm,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: snowGroundRough,
    color: 0xeaf4ff,
    emissive: new THREE.Color(0x28436b),
    emissiveIntensity: 0.24,
    roughness: 0.54,
    metalness: 0.08,
    flatShading: true,
  }));
  const daisTier1 = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 1.92, 0.20, 0.045), altarStoneMat);
  daisTier1.receiveShadow = true;
  const daisTier2 = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 1.54, 0.20, 0.042), carvedMarbleMat);
  daisTier2.position.y = 0.19;
  daisTier2.receiveShadow = true;
  const daisTier3 = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 1.16, 0.18, 0.038), carvedMarbleMat);
  daisTier3.position.y = 0.38;
  daisTier3.receiveShadow = true;
  const daisGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.14, 0.026, 6, 8)), warmBrassMat);
  daisGoldTrim.rotation.x = Math.PI * 0.5;
  daisGoldTrim.rotation.z = Math.PI / 8;
  daisGoldTrim.position.y = 0.54;
  // 圣剑坛顶积雪底座 + 6 枚倾斜结晶冰岩裙棱
  const snowCrown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.98, 0.34, 8)), pureSnowMat);
  snowCrown.position.set(0.04, 0.68, -0.02);
  snowCrown.rotation.y = 0.42;
  snowCrown.receiveShadow = true;
  swordShrineGroup.add(daisTier1, daisTier2, daisTier3, daisGoldTrim, snowCrown);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const ridge = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 0.78, 5)), i % 2 === 0 ? pureSnowMat : fgIceRockMat);
    ridge.position.set(Math.cos(a) * 1.02, 0.56, Math.sin(a) * 0.92);
    ridge.rotation.set(Math.sin(a) * 0.58, a, -Math.cos(a) * 0.58);
    swordShrineGroup.add(ridge);
  }

  // 圣剑「索尔希里奥多」精雕本体（斜插雪堆 → 拔剑激活后悬浮回正、炽白烈日燃亮！）
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, 0.72, 0);
  swordPivot.rotation.set(0.08, -0.18, 0.24);
  swordShrineGroup.add(swordPivot);

  // 通体雪白·哑光白银精钢混乳白原矿锻造剑身
  const bladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    emissive: new THREE.Color(0xe2e8f0),
    emissiveIntensity: 0.95,
    roughness: 0.14,
    metalness: 0.55,
    clearcoat: 1.0,
  }));
  const bladeCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
  }));
  const sunGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.88,
  }));
  const hiltSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: new THREE.Color(0x94a3b8),
    emissiveIntensity: 0.25,
    roughness: 0.32,
    metalness: 0.78,
  }));

  // 凌厉端方的双刃长剑身（向下插入雪堆，拔起后完整展现约 2.8m 神圣修长剑身）
  const bladeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 2.25, 0.048));
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.position.y = 0.35;
  bladeMesh.castShadow = true;
  swordPivot.add(bladeMesh);

  // 剑尖棱锥
  const bladeTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.125, 0.52, 4)), bladeMat);
  bladeTip.rotation.set(Math.PI, Math.PI * 0.25, 0);
  bladeTip.scale.set(1.0, 1.0, 0.32);
  bladeTip.position.y = -1.03;
  swordPivot.add(bladeTip);

  // 剑脊实体白光核心条
  const bladeRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 2.38, 0.068)), bladeCoreMat);
  bladeRidge.position.y = 0.26;
  swordPivot.add(bladeRidge);

  // 剑锷与护手：古朴金色与纯白放射状太阳纹章
  const crossguard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.13, 0.15)), sunGoldMat);
  crossguard.position.y = 1.50;
  swordPivot.add(crossguard);

  const sunDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 18)), sunGoldMat);
  sunDisc.rotation.x = Math.PI * 0.5;
  sunDisc.position.y = 1.52;
  swordPivot.add(sunDisc);

  // 护手两侧 8 道太阳放射锐芒
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.28, 4)), sunGoldMat);
    ray.position.set(Math.cos(a) * 0.32, 1.52 + Math.sin(a) * 0.32, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    swordPivot.add(ray);
  }

  // 缠绕银白圣纹的修长剑柄与太阳晶球剑首
  const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.68, 10)), hiltSilverMat);
  grip.position.y = 1.92;
  swordPivot.add(grip);
  for (let i = 0; i < 4; i++) {
    const wrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.015, 6, 14)), sunGoldMat);
    wrap.rotation.x = Math.PI * 0.5 + 0.18;
    wrap.position.y = 1.68 + i * 0.15;
    swordPivot.add(wrap);
  }
  const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.125, 1)), sunGoldMat);
  pommel.position.y = 2.34;
  swordPivot.add(pommel);

  // 圣剑太阳纹章实体旋转光轮（围绕护手）
  const sunEmblemMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sunEmblemTex,
    color: 0xfffef0,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const sunEmblemDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.6, 2.6)), sunEmblemMat);
  sunEmblemDisc.position.set(0, 1.52, -0.04);
  swordPivot.add(sunEmblemDisc);

  // 圣剑柔和光晕精灵
  const swordGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swordGlowSprite = new THREE.Sprite(swordGlowMat);
  swordGlowSprite.position.set(0, 1.25, 0.15);
  swordGlowSprite.scale.set(3.4, 4.4, 1);
  swordPivot.add(swordGlowSprite);

  // 直贯厚重黑云的三层实体太阳白光天柱（拔剑后震撼爆发！）
  const solarCoreBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const solarCoreBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.45, 0.72, 28, 18, 1, true)), solarCoreBeamMat);
  solarCoreBeam.position.set(0, 14.5, 0);
  swordShrineGroup.add(solarCoreBeam);

  const solarShaftInner = H.createVolumetricShaft(tracker, {
    topR: 1.25,
    botR: 2.35,
    height: 27,
    color: 0xfffef0,
    opacity: 0.0,
  });
  solarShaftInner.mesh.position.set(0, 13.8, 0);
  swordShrineGroup.add(solarShaftInner.mesh);

  const solarShaftOuter = H.createVolumetricShaft(tracker, {
    topR: 2.6,
    botR: 4.5,
    height: 26,
    color: 0xfde68a,
    opacity: 0.0,
  });
  solarShaftOuter.mesh.position.set(0, 13.2, 0);
  swordShrineGroup.add(solarShaftOuter.mesh);

  // 地面水平展开的太阳圣纹法阵光环
  const groundSolarRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sunEmblemTex,
    color: 0xfff7d6,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const groundSolarRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.2, 7.2)), groundSolarRingMat);
  groundSolarRing.rotation.x = -Math.PI * 0.5;
  groundSolarRing.position.set(0, 0.06, 0);
  swordShrineGroup.add(groundSolarRing);

  // 拔剑炽热气浪波纹环（3 道沿太阳白光天柱层层荡开的暖金炽白光环）
  const solarShockRings = [];
  const solarRingGeo = tracker.geo(new THREE.TorusGeometry(1.4, 0.055, 8, 36));
  for (let i = 0; i < 3; i++) {
    const srm = tracker.mat(new THREE.MeshBasicMaterial({
      color: i === 0 ? 0xffffff : 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sr = new THREE.Mesh(solarRingGeo, srm);
    sr.rotation.x = Math.PI * 0.5;
    sr.position.y = 1.5;
    swordShrineGroup.add(sr);
    solarShockRings.push({ mesh: sr, mat: srm, phase: i / 3 });
  }

  // 圣剑主光源（平时圣洁微光，拔剑后化身照亮整片安魂之地的烈日！）
  const swordPointLight = new THREE.PointLight(0xfffef0, 2.2, 22, 1.45);
  swordPointLight.position.set(0, 2.4, 0.6);
  swordShrineGroup.add(swordPointLight);

  const swordSkyLight = new THREE.PointLight(0xfff8dc, 0.0, 52, 1.2);
  swordSkyLight.position.set(0, 11.5, 1.5);
  swordShrineGroup.add(swordSkyLight);

  // =========================================================================
  // 核心地标 3 · 古龙「叙拉古」蜕壳炸开的暗蓝寒雾冰甲山丘与倒刺晶柱阵 (x: 9.2, z: -5.2)
  // =========================================================================
  const dragonMoltGroup = new THREE.Group();
  dragonMoltGroup.position.set(9.2, 0, -5.2);
  group.add(dragonMoltGroup);

  const moltBaseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x243857,
    emissive: new THREE.Color(0x12264a),
    emissiveIntensity: 0.36,
    roughness: 0.72,
    metalness: 0.22,
    flatShading: true,
  }));
  const dragonScaleIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: crystalCrackTex,
    color: 0x2563eb,
    emissive: new THREE.Color(0x173e8f),
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.28,
    clearcoat: 1.0,
    flatShading: true,
  }));
  const dragonBoneIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: crystalCrackTex,
    color: 0xcbe8ff,
    emissive: new THREE.Color(0x2d6fd6),
    emissiveIntensity: 0.54,
    roughness: 0.18,
    metalness: 0.24,
    clearcoat: 1.0,
    flatShading: true,
  }));
  const barbCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.65,
    roughness: 0.10,
    metalness: 0.24,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
    flatShading: true,
  }));

  // 多层嶙峋尖锐结晶冰岩块山丘集群（淘汰光滑圆球包，塑造震撼史诗古龙冰岩裂丘！）
  const hillCragSpecs = [
    [0.0,  1.25, -0.35, 3.3, 2.9, 2.7, 0.08, 0.2, 0.05, true],
    [-2.5, 0.95,  0.45, 2.2, 2.4, 1.9, 0.18, -0.5, 0.32, false],
    [2.6,  1.05,  0.35, 2.3, 2.6, 2.0, 0.15, 0.6, -0.34, false],
    [-1.4, 1.75, -1.55, 2.4, 3.6, 2.1, -0.22, -0.3, 0.22, true],
    [1.6,  1.95, -1.45, 2.5, 3.9, 2.1, -0.25, 0.4, -0.20, true],
    [-3.4, 0.55,  1.35, 1.6, 1.5, 1.4, 0.32, -0.8, 0.42, false],
    [3.5,  0.60,  1.25, 1.7, 1.6, 1.4, 0.28, 0.8, -0.40, false],
    [0.2,  0.75,  1.55, 2.1, 1.25, 1.5, 0.34, 0.1, 0.06, true],
  ];
  const cragGeo = tracker.geo(new THREE.ConeGeometry(1.0, 1.0, 5));
  hillCragSpecs.forEach(([cx, cy, cz, sx, sy, sz, rx, ry, rz, isIce]) => {
    const crag = new THREE.Mesh(cragGeo, isIce ? iceCliffMat : moltBaseMat);
    crag.position.set(cx, cy, cz);
    crag.scale.set(sx, sy, sz);
    crag.rotation.set(rx, ry, rz);
    crag.castShadow = true;
    crag.receiveShadow = true;
    dragonMoltGroup.add(crag);
  });

  // 半埋的古龙「叙拉古」寒冰脊椎骨节与 5 对巨大弧形冰肋轮廓（史诗地标灵魂！）
  const spineGeo = tracker.geo(new THREE.ConeGeometry(0.32, 1.45, 4));
  const vertebraGeo = tracker.geo(new THREE.OctahedronGeometry(0.46, 0));
  for (let v = 0; v < 7; v++) {
    const t = v / 6;
    const vx = -2.4 + t * 5.0;
    const vy = 1.65 + Math.sin(t * Math.PI) * 2.15;
    const vz = 0.65 - Math.sin(t * Math.PI) * 1.45;
    const vert = new THREE.Mesh(vertebraGeo, dragonBoneIceMat);
    vert.position.set(vx, vy, vz);
    vert.scale.set(1.15, 0.85, 0.95);
    vert.rotation.set(0.2, t * 1.2, (t - 0.5) * -0.5);
    const dorsal = new THREE.Mesh(spineGeo, dragonBoneIceMat);
    dorsal.position.set(vx, vy + 0.72, vz - 0.12);
    dorsal.rotation.set(-0.32, 0.25, (t - 0.5) * -0.48);
    dorsal.scale.set(0.85, 0.8 + Math.sin(t * Math.PI) * 0.55, 0.85);
    dragonMoltGroup.add(vert, dorsal);
  }
  // 5 对自冰丘破冰弯拱而出的巨大古龙寒冰肋骨（TubeGeometry 精准弯弓弧形骨棱）
  for (let r = 0; r < 5; r++) {
    const t = (r + 0.5) / 5;
    const rxBase = -2.0 + t * 4.2;
    const archH = 2.6 + Math.sin(t * Math.PI) * 1.85;
    for (const side of [-1, 1]) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rxBase, 0.35, side * 1.95 - 0.25),
        new THREE.Vector3(rxBase + side * 0.25, archH * 0.58, side * 2.45 - 0.35),
        new THREE.Vector3(rxBase + side * 0.12, archH, side * 1.25 - 0.55),
        new THREE.Vector3(rxBase - side * 0.08, archH * 0.88, side * 0.35 - 0.62),
      ]);
      const ribMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(ribCurve, 14, 0.16 - Math.abs(t - 0.5) * 0.06, 5, false)),
        dragonBoneIceMat
      );
      ribMesh.castShadow = true;
      dragonMoltGroup.add(ribMesh);
    }
  }

  // 轰然炸开的锋利尖棱古龙蜕壳冰甲巨鳞片（多棱尖锐爆裂翼板）
  const shellPieces = [];
  const shellSpecs = [
    [-2.5, 2.35, 0.75, 1.55, 3.3, 0.62, 0.28, -0.58, 0.45],
    [-1.2, 3.35, -1.65, 1.75, 4.0, 0.68, -0.36, -0.18, 0.20],
    [1.45, 3.55, -1.55, 1.85, 4.2, 0.72, -0.40, 0.30, -0.24],
    [2.75, 2.45, 0.68, 1.50, 3.4, 0.60, 0.30, 0.65, -0.48],
    [0.12, 2.95, -2.25, 1.70, 3.8, 0.65, -0.48, 0.04, 0.05],
    [-2.15, 1.55, 1.95, 1.25, 2.3, 0.52, 0.54, -0.82, 0.58],
    [2.25, 1.65, 1.85, 1.30, 2.5, 0.52, 0.50, 0.78, -0.54],
  ];
  const sharpScaleGeo = tracker.geo(new THREE.ConeGeometry(0.75, 1.0, 4));
  shellSpecs.forEach(([x, y, z, sx, sy, sz, rx, ry, rz]) => {
    const sh = new THREE.Mesh(sharpScaleGeo, dragonScaleIceMat);
    sh.position.set(x, y, z);
    sh.scale.set(sx, sy, sz);
    sh.rotation.set(rx, ry, rz);
    sh.castShadow = true;
    dragonMoltGroup.add(sh);
    shellPieces.push({ mesh: sh, basePos: new THREE.Vector3(x, y, z), baseRot: new THREE.Euler(rx, ry, rz) });
  });

  // 残壳深处若隐若现搏动的暗蓝冰核余芒
  const iceCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
  }));
  const iceCore = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.78, 1)), iceCoreMat);
  iceCore.position.set(0.05, 2.2, -0.25);
  dragonMoltGroup.add(iceCore);

  const iceCoreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x1d4ed8,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceCoreHalo = new THREE.Sprite(iceCoreHaloMat);
  iceCoreHalo.position.set(0.05, 2.2, -0.1);
  iceCoreHalo.scale.set(5.4, 5.4, 1);
  dragonMoltGroup.add(iceCoreHalo);

  // 16 根放射状破土倒刺而出的暗蓝狰狞冰晶巨柱阵（合拢晶网压迫感！）
  const barbSpikes = [];
  const barbGeo = tracker.geo(new THREE.ConeGeometry(0.34, 3.6, 5));
  barbGeo.translate(0, 1.8, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.12;
    const rad = 3.2 + (i % 3) * 1.05;
    const bx = Math.cos(a) * rad * 1.18;
    const bz = Math.sin(a) * rad * 0.86;
    // 避开正前方行走通道
    if (bz > 2.4 && Math.abs(bx) < 2.2) continue;
    const sp = new THREE.Mesh(barbGeo, barbCrystalMat);
    const sc = 0.75 + (i % 4) * 0.34;
    sp.scale.set(sc * 0.82, sc * 1.15, sc * 0.82);
    sp.position.set(bx, -0.1, bz);
    // 尖端向外张狂倒刺，略带弧度斜刺
    const tiltX = Math.sin(a) * (0.42 + (i % 2) * 0.18);
    const tiltZ = -Math.cos(a) * (0.42 + (i % 2) * 0.18);
    sp.rotation.set(tiltX, a, tiltZ);
    sp.castShadow = true;
    dragonMoltGroup.add(sp);
    barbSpikes.push({ mesh: sp, baseRotX: tiltX, baseRotZ: tiltZ, phase: i * 0.7 });
  }

  // 古龙蜕壳底部暗蓝超低温滚动寒雾 Shader 圆盘
  const dragonMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSurge: { value: 0 },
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
      uniform float uSurge;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float swirl = sin(a * 5.0 - r * 7.5 + uTime * (1.8 + uSurge * 3.5)) * 0.5 + 0.5;
        float swirl2 = cos(a * 3.0 + r * 5.2 - uTime * 1.3) * 0.5 + 0.5;
        float mist = (swirl * 0.6 + swirl2 * 0.4) * (1.0 - smoothstep(0.18, 0.98, r));
        vec3 col = mix(vec3(0.05, 0.18, 0.52), vec3(0.24, 0.58, 0.98), swirl + uSurge * 0.4);
        float alpha = mist * (0.42 + uSurge * 0.45);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const dragonMistDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(11.6, 9.6)), dragonMistMat);
  dragonMistDisc.rotation.x = -Math.PI * 0.5;
  dragonMistDisc.position.set(0, 0.14, 0.6);
  dragonMoltGroup.add(dragonMistDisc);

  // 低空翻涌暗蓝寒雾精灵
  const coldMistSprites = [];
  for (let i = 0; i < 12; i++) {
    const smMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i % 2 === 0 ? 0x1e40af : 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(smMat);
    const ang = (i / 12) * Math.PI * 2;
    const rad = 2.4 + (i % 3) * 1.3;
    sp.position.set(Math.cos(ang) * rad, 0.8 + (i % 3) * 0.55, Math.sin(ang) * rad * 0.72 + 0.6);
    sp.scale.set(4.2, 2.0, 1);
    dragonMoltGroup.add(sp);
    coldMistSprites.push({ sp, mat: smMat, ang, rad, baseY: sp.position.y, speed: 0.26 + (i % 4) * 0.08 });
  }

  const dragonLight = new THREE.PointLight(0x1d4ed8, 2.8, 18, 1.5);
  dragonLight.position.set(0, 2.6, 1.4);
  dragonMoltGroup.add(dragonLight);

  // =========================================================================
  // 核心地标 4 · 赫兰守军残垣、凹陷铁盾墙、火油重弩箭阵与引火盆 (x: -9.8, z: -1.8)
  // =========================================================================
  const defenseGroup = new THREE.Group();
  defenseGroup.position.set(-9.8, 0, -1.8);
  group.add(defenseGroup);

  const ruinStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: stonePbrRough,
    color: 0x8597b0,
    emissive: new THREE.Color(0x132642),
    emissiveIntensity: 0.18,
    roughness: 0.84,
  }));
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.woodPlanks?.('dark')?.map || texLib?.darkBark?.map || null,
    normalMap: barkPbrNorm,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: barkPbrRough,
    color: 0x5c3e2b,
    roughness: 0.82,
  }));
  const shieldFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shieldTex,
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: ironPbrRough,
    roughness: 0.42,
    metalness: 0.72,
  }));

  // 半塌哥特古堡寒石残垣（加装交错石隅石、倒角基脚与破损箭垛石齿）
  const ruinBlocks = [
    [-1.4, 0.75, -0.55, 2.3, 1.5, 0.55, 0.08],
    [0.85, 0.58, -0.7, 1.9, 1.16, 0.52, -0.14],
    [2.1, 0.42, -0.45, 1.1, 0.84, 0.48, 0.22],
    [-2.5, 0.92, -0.25, 0.55, 1.85, 0.55, -0.05],
  ];
  ruinBlocks.forEach(([x, y, z, w, h, d, ry], bi) => {
    const b = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), ruinStoneMat);
    b.position.set(x, y, z);
    b.rotation.y = ry;
    b.castShadow = true;
    b.receiveShadow = true;
    defenseGroup.add(b);
    // 残垣底脚石台与端角石隅块
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.16, 0.18, d + 0.16)), altarStoneMat);
    foot.position.set(x, 0.09, z);
    foot.rotation.y = ry;
    defenseGroup.add(foot);
    if (bi < 2) {
      const tooth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.34, d * 0.95)), carvedMarbleMat);
      tooth.position.set(x + (bi === 0 ? -0.62 : 0.48), h + 0.16, z);
      tooth.rotation.y = ry;
      defenseGroup.add(tooth);
    }
  });

  // 精雕战后木栅拒马阵（原木劈尖木桩 + 锻铁箍带与铆钉 + 断裂战损木茬 + 钉入木身的断箭！）
  function buildBattlePalisade(parent, x, z, rotY = 0, brokenIndex = 2) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.rotation.y = rotY;
    // 粗壮水平横梁 + 两侧锻铁加固抱箍
    const railLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 2.85, 8)), darkWoodMat);
    railLow.rotation.z = Math.PI * 0.5;
    railLow.position.set(0, 0.48, 0);
    const railHigh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, 2.72, 8)), darkWoodMat);
    railHigh.rotation.z = Math.PI * 0.5;
    railHigh.position.set(0, 1.06, -0.06);
    pg.add(railLow, railHigh);

    for (let i = -2; i <= 2; i++) {
      const isSnapped = i === brokenIndex - 2;
      const h = isSnapped ? 1.05 : (1.72 + ((i + 4) % 3) * 0.16);
      const sx = i * 0.56;
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.095, h, 7)), darkWoodMat);
      post.position.set(sx, h * 0.5, (i % 2) * 0.05);
      post.rotation.set(0.24 + (i % 2) * 0.06, i * 0.4, (i - 0.5) * 0.04);
      post.castShadow = true;
      post.receiveShadow = true;
      pg.add(post);

      // 削尖木桩顶或战损锯齿劈裂木茬
      const tip = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.072, isSnapped ? 0.16 : 0.34, 5)),
        darkWoodMat
      );
      tip.position.set(sx, h + (isSnapped ? 0.04 : 0.12), (i % 2) * 0.05 + 0.18);
      tip.rotation.x = 0.24 + (i % 2) * 0.06;
      pg.add(tip);

      // 铁艺紧固绑带与支腿
      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.016, 6, 10)), forgedIronMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(sx, 0.52, (i % 2) * 0.05 + 0.02);
      pg.add(band);

      if (i === -1 || i === 1) {
        const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.07, 1.45, 6)), darkWoodMat);
        strut.position.set(sx, 0.55, -0.52);
        strut.rotation.x = -0.62;
        pg.add(strut);
      }
    }
    // 战后残留斜插在木栅上的寒铁箭矢
    for (let a = 0; a < 2; a++) {
      const arrow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 5)), forgedIronMat);
      arrow.position.set(-0.45 + a * 0.92, 0.88 + a * 0.18, 0.28);
      arrow.rotation.set(1.12, 0.25 - a * 0.4, 0.18);
      pg.add(arrow);
    }
    parent.add(pg);
    return pg;
  }

  // 精雕战后倾颓赫兰军旗杆（八角锻铁基座 + 矛尖枪首 + 横桁铁环 + 冻硬战损深蓝燕尾旗）
  function buildWeatheredFlagpole(parent, { x = 0, z = 0, height = 4.65, tiltX = 0.08, tiltZ = -0.12, rotY = 0 } = {}) {
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    fg.rotation.set(tiltX, rotY, tiltZ);

    const sock = new THREE.Mesh(createBeveledPolygonSlabGeo(6, 0.24, 0.26, 0.03), altarStoneMat);
    const ironCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.13, 0.34, 8)), forgedIronMat);
    ironCollar.position.y = 0.36;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.062, height, 8)), forgedIronMat);
    pole.position.y = height * 0.5 + 0.2;
    pole.castShadow = true;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), warmBrassMat);
    finial.scale.set(0.75, 1.75, 0.75);
    finial.position.y = height + 0.36;
    const yardArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 1.18, 6)), forgedIronMat);
    yardArm.rotation.z = Math.PI * 0.5;
    yardArm.position.set(0.56, height - 0.12, 0);

    // 战损裂尾冻硬旗面（硬褶几何，随北风微颤）
    const pGeo = tracker.geo(new THREE.PlaneGeometry(1.06, 1.85, 5, 8));
    const pp = pGeo.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const px = pp.getX(i);
      const py = pp.getY(i);
      pp.setZ(i, Math.sin((px + 0.53) * 4.8) * 0.11 + Math.cos(py * 2.8) * 0.06);
      if (py < -0.78) pp.setY(i, py + Math.abs(Math.sin(px * 9.0)) * 0.22);
    }
    pGeo.computeVertexNormals();
    const pennant = new THREE.Mesh(pGeo, bannerMat);
    pennant.position.set(0.56, height - 1.06, 0.02);
    pennant.castShadow = true;

    fg.add(sock, ironCollar, pole, finial, yardArm, pennant);
    parent.add(fg);
    battlePennants.push({ mesh: pennant, baseRotY: 0, phase: battlePennants.length * 1.85 });
    return fg;
  }

  // 4 处战后精雕木栅防线 + 3 面倾颓战损赫兰军旗杆（精准布于盆地两侧防线，绝不阻挡行道与水镜）
  buildBattlePalisade(group, -13.4, -2.65, 0.24, 3);
  buildBattlePalisade(group, -6.5, -2.52, -0.14, 1);
  buildBattlePalisade(group, 11.8, -2.72, -0.26, 2);
  buildBattlePalisade(group, 15.8, -2.35, -0.38, 4);

  buildWeatheredFlagpole(group, { x: -12.6, z: -2.15, height: 4.55, tiltX: 0.06, tiltZ: 0.14, rotY: 0.28 });
  buildWeatheredFlagpole(group, { x: -8.1, z: -2.85, height: 4.25, tiltX: -0.05, tiltZ: -0.16, rotY: -0.22 });
  buildWeatheredFlagpole(group, { x: 13.1, z: -2.62, height: 4.35, tiltX: 0.08, tiltZ: -0.18, rotY: -0.42 });

  // 5 面列阵斜靠支撑的赫兰残破重装铁盾墙
  const shieldSpecs = [
    [-1.9, 0.58, 0.35, -0.18, 0.24, 0.08],
    [-0.92, 0.62, 0.52, -0.14, 0.08, -0.04],
    [0.08, 0.60, 0.56, -0.16, -0.05, 0.05],
    [1.06, 0.56, 0.45, -0.22, -0.18, -0.1],
    [1.92, 0.34, 0.68, -1.08, -0.35, 0.28], // 被晶柱掀翻倒地的一面盾
  ];
  shieldSpecs.forEach(([x, y, z, rx, ry, rz]) => {
    const sh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 1.24, 0.1)), shieldFaceMat);
    sh.position.set(x, y, z);
    sh.rotation.set(rx, ry, rz);
    sh.castShadow = true;
    defenseGroup.add(sh);
  });

  // 两座极北寒铁包边重型火油连发弩架 + 寒铁三棱破甲箭镞（融入极北寒铁史诗美学）
  const oilClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: new THREE.Color(0x9a5b1e),
    emissiveIntensity: 0.18,
    roughness: 0.36,
    metalness: 0.78,
  }));
  const frostSteelTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: new THREE.Color(0x1e3a5f),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.88,
  }));
  const boltEmissiveMats = [];
  [-0.85, 1.28].forEach((bx, bi) => {
    const bal = new THREE.Group();
    bal.position.set(bx, 0, -0.1);
    bal.rotation.y = bi === 0 ? -0.32 : -0.45; // 箭口朝向右后方古龙冰丘方向！

    const stand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.95, 0.55)), darkWoodMat);
    stand.position.y = 0.48;
    const standCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.14, 0.62)), frostSteelTrimMat);
    standCollar.position.y = 0.88;
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.16, 1.65)), darkWoodMat);
    rail.position.set(0, 1.02, 0.1);
    rail.rotation.x = -0.28;
    const bowArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.13, 0.13)), frostSteelTrimMat);
    bowArm.position.set(0, 1.15, 0.58);
    bal.add(stand, standCollar, rail, bowArm);

    // 3 支极北寒铁三棱破甲火油重弩箭（淘汰暗红圆球，改用精锻寒铁锋刃箭镞）
    const bm = oilClothMat.clone();
    tracker.mat(bm);
    boltEmissiveMats.push(bm);
    for (let k = -1; k <= 1; k++) {
      const bolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 6)), darkWoodMat);
      bolt.rotation.x = Math.PI * 0.5 - 0.28;
      bolt.position.set(k * 0.08, 1.12, 0.28);
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.22, 4)), bm);
      tip.rotation.x = Math.PI * 0.5 - 0.28;
      tip.position.set(k * 0.08, 1.31, 0.86);
      bal.add(bolt, tip);
    }
    defenseGroup.add(bal);
  });

  // 散落箭囊与断矛
  const quiver = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.13, 0.65, 8)), darkWoodMat);
  quiver.position.set(-2.35, 0.32, 0.55);
  quiver.rotation.z = 0.38;
  defenseGroup.add(quiver);

  // 极北寒铁烽火引火盆（冷锻三爪护栏炉座 + 沉稳余烬黑炭，重燃时腾起温暖战火）
  const brazierGroup = new THREE.Group();
  brazierGroup.position.set(0.15, 0, 1.08);
  defenseGroup.add(brazierGroup);
  const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.26, 0.38, 8)), darkIronMat);
  bowl.position.y = 0.44;
  const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.47, 0.042, 6, 16)), frostSteelTrimMat);
  bowlRim.rotation.x = Math.PI * 0.5;
  bowlRim.position.y = 0.62;
  const tripod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.38, 0.44, 6)), darkIronMat);
  tripod.position.y = 0.2;
  const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: new THREE.Color(0xc2691e),
    emissiveIntensity: 0.28,
    roughness: 0.78,
    flatShading: true,
  }));
  const coals = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32, 0)), coalMat);
  coals.scale.set(1.05, 0.38, 1.05);
  coals.position.y = 0.58;
  brazierGroup.add(tripod, bowl, bowlRim, coals);

  const brazierFlames = [];
  [0xea580c, 0xf97316, 0xfde047].forEach((fc, fi) => {
    const fm = tracker.mat(new THREE.MeshBasicMaterial({
      color: fc,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24 - fi * 0.055, 0.72 - fi * 0.12, 7)), fm);
    fl.position.set((fi - 1) * 0.08, 0.82, 0);
    brazierGroup.add(fl);
    brazierFlames.push({ mesh: fl, mat: fm });
  });
  const brazierLight = new THREE.PointLight(0xff7a2f, 0.35, 12, 1.6);
  brazierLight.position.set(0, 1.15, 0.2);
  brazierGroup.add(brazierLight);

  // =========================================================================
  // 核心地标 5 · 东侧昏暗矿道坑口（最左侧出口）& 后方风神云隙引路台（中央出口）& 右侧老霁崩口铁剑彩蛋
  // =========================================================================
  // 5A. 最左侧矿道坑口 (x: -17.4, z: -1.4) — 呼应 ice_canyon 出口
  const mineGroup = new THREE.Group();
  mineGroup.position.set(-17.6, 0, -1.5);
  mineGroup.rotation.y = 0.32;
  group.add(mineGroup);

  const caveVoidMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x050811 }));
  const caveMouth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.2, 3.6)), caveVoidMat);
  caveMouth.position.set(0, 1.8, -0.45);
  mineGroup.add(caveMouth);

  const frostTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.woodPlanks('dark').map,
    color: 0x6f5a4b,
    roughness: 0.86,
  }));
  // 3 进粗木矿井拱架
  for (let d = 0; d < 3; d++) {
    const oz = 0.45 - d * 0.65;
    const postL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 3.7, 0.32)), frostTimberMat);
    postL.position.set(-1.68, 1.85, oz);
    const postR = postL.clone();
    postR.position.x = 1.68;
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.0, 0.36, 0.38)), frostTimberMat);
    lintel.position.set(0, 3.72, oz);
    const braceL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.95, 0.22)), frostTimberMat);
    braceL.position.set(-1.32, 3.32, oz);
    braceL.rotation.z = -0.78;
    const braceR = braceL.clone();
    braceR.position.x = 1.32;
    braceR.rotation.z = 0.78;
    mineGroup.add(postL, postR, lintel, braceL, braceR);
  }
  // 坑口覆雪岩石拱顶
  const mineRoofRock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(2.8, 1)), basaltMat);
  mineRoofRock.scale.set(1.2, 0.62, 0.85);
  mineRoofRock.position.set(0, 4.45, -0.35);
  mineGroup.add(mineRoofRock);

  // 坑口垂挂的一盏孤零零摇晃暖黄矿灯
  const mineLanternPivot = new THREE.Group();
  mineLanternPivot.position.set(1.22, 3.52, 0.56);
  mineGroup.add(mineLanternPivot);
  const lanternChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.65, 6)), darkIronMat);
  lanternChain.position.y = -0.32;
  const lanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 2.3,
    roughness: 0.15,
  }));
  const lanternGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.11, 0.34, 6)), lanternGlassMat);
  lanternGlass.position.y = -0.82;
  const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.2, 0.16, 6)), darkIronMat);
  lanternCap.position.y = -0.60;
  const lanternHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.y = -0.82;
  lanternHalo.scale.set(2.4, 2.4, 1);
  const mineLampLight = new THREE.PointLight(0xffb84d, 2.5, 13, 1.6);
  mineLampLight.position.y = -0.85;
  mineLanternPivot.add(lanternChain, lanternCap, lanternGlass, lanternHalo, mineLampLight);

  // 5B. 中左仰望云巅风暴眼的「极北寒铁风神古碑星仪台」(x: -6.2, z: -3.7) — 呼应 wind_god_altar 出口
  const windAltarWay = new THREE.Group();
  windAltarWay.position.set(-6.2, 0, -3.7);
  group.add(windAltarWay);
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2 - s * 0.45, 0.24, 1.15)), ruinStoneMat);
    step.position.set(0, 0.12 + s * 0.24, 0.7 - s * 0.55);
    step.receiveShadow = true;
    windAltarWay.add(step);
  }
  // 寒铁包边八角霜纹石座与双翼铁爪（托抱星仪消除孤零零悬空感！）
  const windPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.74, 0.92, 8)), darkIronMat);
  windPlinth.position.set(0, 1.12, -0.55);
  const windStele = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.42, 2.25, 6)), iceCliffMat);
  windStele.position.set(0, 2.15, -0.55);
  windAltarWay.add(windPlinth, windStele);

  [-0.78, 0.78].forEach((cx) => {
    const claw = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.65, 0.24)), frostSteelTrimMat);
    claw.position.set(cx, 2.45, -0.55);
    claw.rotation.z = cx > 0 ? 0.22 : -0.22;
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 0.48, 4)), frostSteelTrimMat);
    tip.position.set(cx * 0.86, 3.35, -0.55);
    tip.rotation.z = cx > 0 ? 0.35 : -0.35;
    windAltarWay.add(claw, tip);
  });

  // 极北寒铁风轮双层星仪与核心风霜棱晶
  const windOuterIronRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.068, 8, 28)), frostSteelTrimMat);
  windOuterIronRing.position.set(0, 3.05, -0.55);
  const windRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const windWayRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.042, 8, 28)), windRingMat);
  windWayRing.position.set(0, 3.05, -0.55);
  const windCoreCrystal = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.26, 0)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.85,
      roughness: 0.1,
      clearcoat: 1.0,
    }))
  );
  windCoreCrystal.scale.set(0.8, 1.5, 0.8);
  windCoreCrystal.position.set(0, 3.05, -0.55);
  windAltarWay.add(windOuterIronRing, windWayRing, windCoreCrystal);

  // 5C. 右侧碎岩断晶柱旁 · 老霁的崩口普通铁剑与紫色剑穗（原著终章落泪情怀彩蛋 x: 14.2, z: -1.1）
  const laojiGroup = new THREE.Group();
  laojiGroup.position.set(14.2, 0, -1.1);
  group.add(laojiGroup);

  const brokenPillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.54, 1.9, 6)), iceCliffMat);
  brokenPillar.position.set(0.75, 0.85, -0.45);
  brokenPillar.rotation.z = -0.22;
  laojiGroup.add(brokenPillar);

  const smallSnow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.96, 0.38, 6)), pureSnowMat);
  smallSnow.position.y = 0.16;
  laojiGroup.add(smallSnow);

  // 微微弯曲的普通铁剑 + 紫色剑穗
  const ironSwordGroup = new THREE.Group();
  ironSwordGroup.position.set(-0.08, 0.45, 0.08);
  ironSwordGroup.rotation.set(0.16, 0.25, -0.32);
  const ironBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 1.15, 0.025)), helmMat);
  const ironGuard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.055, 0.06)), darkIronMat);
  ironGuard.position.y = 0.58;
  const ironGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.28, 6)), darkWoodMat);
  ironGrip.position.y = 0.74;
  const tasselMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7e22ce,
    emissive: new THREE.Color(0x581c87),
    emissiveIntensity: 0.35,
    roughness: 0.75,
  }));
  const purpleTassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.34, 6)), tasselMat);
  purpleTassel.position.set(0.06, 0.74, 0);
  purpleTassel.rotation.z = 0.48;
  ironSwordGroup.add(ironBlade, ironGuard, ironGrip, purpleTassel);
  laojiGroup.add(ironSwordGroup);

  // =========================================================================
  // 阶段 2 & 3 · 多套高性能粒子系统（崖壁簌簌坠冰、圣剑炽光星屑、火油火星）
  // =========================================================================
  // A. 崖壁随地底震动簌簌掉落的碎冰屑 + 军枪战旗抖落霜屑
  const iceFallCount = 110;
  const iceFallPos = new Float32Array(iceFallCount * 3);
  const iceFallVel = new Float32Array(iceFallCount);
  for (let i = 0; i < iceFallCount; i++) {
    const nearFlag = i < 24;
    iceFallPos[i * 3] = nearFlag ? (-0.8 + (rng() - 0.5) * 2.2) : ((rng() - 0.5) * 40);
    iceFallPos[i * 3 + 1] = nearFlag ? (1.2 + rng() * 3.2) : (2.5 + rng() * 11.5);
    iceFallPos[i * 3 + 2] = nearFlag ? (-1.8 + (rng() - 0.5) * 1.2) : (-6.5 - rng() * 6.5);
    iceFallVel[i] = 1.6 + rng() * 2.4;
  }
  const iceFallGeo = tracker.geo(new THREE.BufferGeometry());
  iceFallGeo.setAttribute('position', new THREE.BufferAttribute(iceFallPos, 3));
  const iceFallMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xdbeafe,
    size: 0.28,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  }));
  const iceFallPoints = new THREE.Points(iceFallGeo, iceFallMat);
  group.add(iceFallPoints);

  // B. 圣剑「索尔希里奥多」升腾的白金光尘与暖融雪水白汽粒子
  const sparkCount = 130;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkMeta = [];
  for (let i = 0; i < sparkCount; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 0.25 + rng() * 4.2;
    sparkPos[i * 3] = 4.8 + Math.cos(a) * rad;
    sparkPos[i * 3 + 1] = rng() * 14.0;
    sparkPos[i * 3 + 2] = -1.1 + Math.sin(a) * rad;
    sparkMeta.push({ a, rad, speed: 1.4 + rng() * 3.6, y: sparkPos[i * 3 + 1] });
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff8dc,
    size: 0.42,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const solarSparks = new THREE.Points(sparkGeo, sparkMat);
  group.add(solarSparks);

  // C. 火油引火盆升腾火星
  const emberCount = 32;
  const emberPos = new Float32Array(emberCount * 3);
  const emberSpd = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = -9.65 + (rng() - 0.5) * 0.65;
    emberPos[i * 3 + 1] = 0.6 + rng() * 2.4;
    emberPos[i * 3 + 2] = -0.72 + (rng() - 0.5) * 0.65;
    emberSpd[i] = 0.9 + rng() * 1.4;
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('ember'),
    color: 0xffa43b,
    size: 0.26,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  group.add(emberPoints);

  // D. 千万赫兰子民心火祈愿汇流粒子（拔剑时自四面崖壁矿脉与远方王城奔涌冲入「索尔希里奥多」！）
  const prayerCount = 72;
  const prayerPos = new Float32Array(prayerCount * 3);
  const prayerMeta = [];
  for (let i = 0; i < prayerCount; i++) {
    const ang = (i / prayerCount) * Math.PI * 2 + (rng() - 0.5) * 0.3;
    const dist = 10 + rng() * 14;
    const sx = 4.8 + Math.cos(ang) * dist;
    const sz = -1.1 + Math.sin(ang) * (dist * 0.45) - 2.2;
    const sy = 0.4 + rng() * 5.2;
    prayerPos[i * 3] = sx;
    prayerPos[i * 3 + 1] = sy;
    prayerPos[i * 3 + 2] = sz;
    prayerMeta.push({ sx, sy, sz, progress: rng(), speed: 0.34 + rng() * 0.38 });
  }
  const prayerGeo = tracker.geo(new THREE.BufferGeometry());
  prayerGeo.setAttribute('position', new THREE.BufferAttribute(prayerPos, 3));
  const prayerMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffe49e,
    size: 0.52,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prayerStreams = new THREE.Points(prayerGeo, prayerMat);
  group.add(prayerStreams);

  // 雪原碎石、哥特断砖与晶莹碎冰三层精雕散布（InstancedMesh 零性能损耗，避开中央行道与水镜池）
  const masonryCount = 44;
  const masonryGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.24, 0.34));
  const masonryMesh = new THREE.InstancedMesh(masonryGeo, altarStoneMat, masonryCount);
  for (let i = 0; i < masonryCount; i++) {
    const dx = (rng() - 0.5) * 35;
    const dz = -4.8 + rng() * 8.0;
    const inWalkCorridor = Math.abs(dz) < 1.35 && Math.abs(dx) < 15.5;
    if (inWalkCorridor) {
      dummyObj.position.set(dx, -2.5, dz);
      dummyObj.scale.setScalar(0.001);
    } else {
      const sc = 0.55 + rng() * 0.95;
      dummyObj.position.set(dx, sc * 0.09, dz);
      dummyObj.rotation.set((rng() - 0.5) * 0.45, rng() * Math.PI * 2, (rng() - 0.5) * 0.42);
      dummyObj.scale.set(sc * (0.85 + rng() * 0.5), sc * (0.6 + rng() * 0.45), sc * (0.8 + rng() * 0.45));
    }
    dummyObj.updateMatrix();
    masonryMesh.setMatrixAt(i, dummyObj.matrix);
  }
  masonryMesh.instanceMatrix.needsUpdate = true;
  masonryMesh.receiveShadow = true;
  group.add(masonryMesh);

  const gravelCount = 72;
  const gravelGeo = tracker.geo(new THREE.DodecahedronGeometry(0.19, 0));
  const gravelMesh = new THREE.InstancedMesh(gravelGeo, basaltMat, gravelCount);
  for (let i = 0; i < gravelCount; i++) {
    const dx = (rng() - 0.5) * 38;
    const dz = -5.2 + rng() * 9.0;
    const inWalkCenter = Math.abs(dz) < 1.15 && Math.abs(dx) < 14.0;
    if (inWalkCenter) {
      dummyObj.position.set(dx, -2.5, dz);
      dummyObj.scale.setScalar(0.001);
    } else {
      const sc = 0.42 + rng() * 1.05;
      dummyObj.position.set(dx, sc * 0.08, dz);
      dummyObj.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      dummyObj.scale.set(sc * 1.35, sc * 0.52, sc * 1.1);
    }
    dummyObj.updateMatrix();
    gravelMesh.setMatrixAt(i, dummyObj.matrix);
  }
  gravelMesh.instanceMatrix.needsUpdate = true;
  group.add(gravelMesh);

  const debrisCount = 38;
  const debrisGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const debrisMesh = new THREE.InstancedMesh(debrisGeo, fgSharpIceMat, debrisCount);
  for (let i = 0; i < debrisCount; i++) {
    const dx = (rng() - 0.5) * 36;
    const dz = -4.5 + rng() * 8.2;
    if (Math.abs(dz) < 1.3 && Math.abs(dx) < 12) {
      dummyObj.position.set(dx, -2, dz);
      dummyObj.scale.setScalar(0.001);
    } else {
      const sc = 0.45 + rng() * 1.08;
      dummyObj.position.set(dx, sc * 0.13, dz);
      dummyObj.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      dummyObj.scale.set(sc * 0.9, sc * 1.35, sc * 0.85);
    }
    dummyObj.updateMatrix();
    debrisMesh.setMatrixAt(i, dummyObj.matrix);
  }
  debrisMesh.instanceMatrix.needsUpdate = true;
  group.add(debrisMesh);

  // =========================================================================
  // 权威出口构建（严格对齐 world-map-registry.js）
  // =========================================================================
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      ice_canyon: { x: -17.2, z: -0.35, spawnX: -15.0, spawnZ: 0.55, radius: 2.3, color: 0xf59e0b },
      wind_god_altar: { x: -6.2, z: -2.05, spawnX: -6.2, spawnZ: -0.65, radius: 2.2, color: 0x38bdf8 },
    },
    SCENE_META.walkBounds
  );
  spawns.default = [-4.0, 1.05];

  // =========================================================================
  // 阶段 4 · 创意化：5 个高潮感与原著灵魂并存的微交互（含 2 项终章压轴创意亮点）
  // =========================================================================
  const interactMarkers = [];
  function registerInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.65, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push(mk);
  }

  registerInteractMarker(4.8, 0.4, 0xfff3b0);   // ① 圣剑索尔希里奥多
  registerInteractMarker(-0.8, 0.2, 0x60a5fa);  // ② 诺曼底地脉军枪
  registerInteractMarker(9.2, -1.2, 0x2563eb);  // ③ 叙拉古蜕壳冰丘
  registerInteractMarker(-9.5, -0.6, 0xf97316); // ④ 残垣铁盾火油弩箭阵
  registerInteractMarker(14.2, 0.6, 0xc084fc);  // ⑤ 老霁的崩口铁剑彩蛋

  const interactables = [
    {
      id: 'draw_solhiriodor',
      label: '拔出圣剑「索尔希里奥多」',
      prompt: '按 [E] 握住并唤醒素白圣剑「索尔希里奥多」',
      x: 4.8,
      z: 0.4,
      radius: 2.35,
      onInteract(actCtx) {
        state.swordDrawn = !state.swordDrawn;
        if (state.swordDrawn) {
          state.swordWaveRadius = 0.1;
          actCtx.playSfx('bell');
          actCtx.playSfx('magic');
          actCtx.playSfx('crystal');
          actCtx.triggerAtmospherePulse({ color: 0xfffef0, intensity: 10.0, x: 4.8, y: 4.2, z: -1.1 });
          actCtx.notify(
            '「Sol-Heliodor——！！！」千万赫兰子民的心火顺着矿脉奔涌汇入白剑！炽白太阳光柱撕裂永夜黑云，四壁死灰魔晶矿脉由近及远逐层重燃为璀璨幽蓝极光！',
            6400
          );
        } else {
          actCtx.playSfx('chime');
          actCtx.playSfx('crystal');
          actCtx.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.0, x: 4.8, y: 2.0, z: -1.1 });
          actCtx.notify(
            '烈光缓缓收拢归鞘，「索尔希里奥多」重新斜立于白雪之中，剑锋依旧凝着一束不熄的微白晨光。',
            4400
          );
        }
      },
    },
    {
      id: 'reinforce_normandy_spear',
      label: '加固诺曼底地脉军枪·冰霜封印',
      prompt: '按 [E] 压下并加固诺曼底钉入裂口的军枪',
      x: -0.8,
      z: 0.2,
      radius: 2.3,
      onInteract(actCtx) {
        state.spearReinforced = true;
        state.spearShockTime = state.lastElapsed;
        actCtx.playSfx('crystal');
        actCtx.playSfx('thunder');
        actCtx.triggerAtmospherePulse({ color: 0x60a5fa, intensity: 8.0, x: -0.8, y: 2.2, z: -1.8 });
        actCtx.notify(
          '你双手压住剧烈震颤的铁枪狠狠往下砸深一寸！冻硬的赫兰深蓝战旗霎时定桩，银蓝星霜冲击波横扫裂口，卡住了地底失控抽离的矿脉热流——「别让老诺曼底白死！」',
          5600
        );
      },
    },
    {
      id: 'inspect_syracuse_molt',
      label: '探查古龙「叙拉古」蜕壳冰丘',
      prompt: '按 [E] 逼近探查叙拉古蜕壳炸开的暗蓝冰甲山丘',
      x: 9.2,
      z: -1.2,
      radius: 2.45,
      onInteract(actCtx) {
        state.moltResonance = 1.0;
        actCtx.playSfx('thunder');
        actCtx.playSfx('wind');
        actCtx.triggerAtmospherePulse({ color: 0x1d4ed8, intensity: 7.2, x: 9.2, y: 2.8, z: -5.2 });
        actCtx.notify(
          '倒刺冰晶巨柱发出令人牙酸的低温共振，暗蓝超低温寒雾自残壳底轰然翻涌！仿佛仍有穿透冻土的古龙低吟在耳畔回响，将方圆百步的残温瞬间抽空……',
          5400
        );
      },
    },
    {
      id: 'inspect_shield_wall',
      label: '巡视残垣铁盾与火油弩箭阵',
      prompt: '按 [E] 检视赫兰守军铁盾墙并重燃火油引火盆',
      x: -9.5,
      z: -0.6,
      radius: 2.25,
      onInteract(actCtx) {
        state.brazierLit = !state.brazierLit;
        if (state.brazierLit) {
          actCtx.playSfx('fire');
          actCtx.playSfx('wood');
          actCtx.triggerAtmospherePulse({ color: 0xff7a2f, intensity: 5.5, x: -9.6, y: 1.3, z: -0.7 });
          actCtx.notify(
            '「举盾！火油！」余烬火油盆骤然腾起暖红火光，映亮重盾上深深的龙爪与冰棱斩痕——赫兰十余名浑身带伤的守军，正是死死顶在这里才护住了身后百姓。',
            5400
          );
        } else {
          actCtx.playSfx('wind');
          actCtx.notify(
            '寒风掠过火油引火盆，火星渐敛，只余炭床深处一点倔强未灭的暗红余温。',
            3800
          );
        }
      },
    },
    {
      id: 'inspect_laoji_sword',
      label: '检视雪坑中老霁的崩口铁剑',
      prompt: '按 [E] 凝望斜扎雪堆的崩口铁剑与紫色剑穗',
      x: 14.2,
      z: 0.6,
      radius: 2.2,
      onInteract(actCtx) {
        state.laojiInspected = true;
        actCtx.playSfx('chime');
        actCtx.triggerAtmospherePulse({ color: 0xc084fc, intensity: 3.6, x: 14.2, y: 1.2, z: -1.1 });
        actCtx.notify(
          '刃面崩出数道卷口、剑身微弯，沾满黑霜与雪泥……唯独剑柄上那条灰扑扑的紫色剑穗，结扣依然稳稳系在原处。「没事，回去找个铁匠还能敲直了修一修。」',
          5200
        );
      },
    },
  ];

  // 原著彩蛋 NPC：残垣旁戒备守望的艾诺（向右内移 2.1m 脱离最左画边，与残垣交互点间距 2.52m 零重叠）
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺',
      x: -10.5,
      z: 1.72,
      height: 2.38,
      facing: 1,
      greeting: '希尔维亚……它就在前面。把索尔希里奥多握紧，这一次，换我们把这片暗夜劈开！',
    },
  ];

  // =========================================================================
  // 实时帧循环（严格零分配，响应昼夜/天气/闪电/地底震动与两大史诗高潮状态）
  // =========================================================================
  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
    state.lastElapsed = elapsed;
    const wind = env.windStrength || 0.4;
    const flash = env.lightningFlash || 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1.0;

    // 1. 更新出口与微交互光环
    for (let i = 0; i < markers.length; i++) markers[i].update(elapsed);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed);

    // 2. 地底周期性沉闷震动（加固诺曼底军枪后震颤大幅减弱 80%）
    state.tremorClock += safeDt;
    const cyclePhase = state.tremorClock % 5.6;
    const rawPulse = cyclePhase < 1.35 ? Math.sin((cyclePhase / 1.35) * Math.PI) : 0;
    const sealDamp = 1.0 - state.spearSealAnim * 0.82;
    state.tremorStrength = rawPulse * sealDamp;

    // 3. 圣剑「索尔希里奥多」拔剑 / 归鞘平滑演进
    const targetSword = state.swordDrawn ? 1 : 0;
    state.swordAnim += (targetSword - state.swordAnim) * Math.min(1, safeDt * (state.swordDrawn ? 1.85 : 2.6));
    if (state.swordDrawn) {
      state.swordWaveRadius = Math.min(58, state.swordWaveRadius + safeDt * 18.5);
    } else {
      state.swordWaveRadius = Math.max(0, state.swordWaveRadius - safeDt * 24.0);
    }
    const sa = state.swordAnim;

    // 圣剑悬浮回正、由白→淡金→炽白烈日燃亮
    swordPivot.position.y = 0.72 + sa * 1.18 + Math.sin(elapsed * (2.2 + sa * 2.5)) * (0.04 + sa * 0.10);
    swordPivot.rotation.z = 0.24 * (1 - sa);
    swordPivot.rotation.x = 0.08 * (1 - sa);
    swordPivot.rotation.y = -0.18 * (1 - sa) + sa * Math.sin(elapsed * 0.8) * 0.14;

    // 剑身阶段色：先泛淡金，随即转为刺眼白热烈日
    if (sa < 0.45) {
      tmpColA.copy(bladeDormantCol).lerp(bladeGoldCol, sa / 0.45);
    } else {
      tmpColA.copy(bladeGoldCol).lerp(bladeSolarCol, (sa - 0.45) / 0.55);
    }
    bladeMat.emissive.copy(tmpColA);
    bladeMat.emissiveIntensity = 0.92 + sa * 5.2 + Math.sin(elapsed * 7.5) * 0.18 * sa;
    sunGoldMat.emissiveIntensity = 0.52 + sa * 3.4;

    // 护手太阳纹章光轮旋转爆发
    sunEmblemDisc.rotation.z = elapsed * (0.32 + sa * 1.65);
    const embScale = 0.85 + sa * 1.45 + Math.sin(elapsed * 4.2) * 0.06;
    sunEmblemDisc.scale.set(embScale, embScale, 1);
    sunEmblemMat.opacity = 0.36 + sa * 0.62;

    swordGlowMat.opacity = 0.55 + sa * 0.45;
    swordGlowSprite.scale.set(3.2 + sa * 4.4, 4.2 + sa * 5.5, 1);

    // 直贯厚云的 3 层实体太阳白光天柱
    const beamPulse = 0.92 + 0.08 * Math.sin(elapsed * 9.0);
    solarCoreBeamMat.opacity = sa * sa * 0.82 * beamPulse;
    solarCoreBeam.scale.set(0.35 + sa * 0.85, 1, 0.35 + sa * 0.85);
    solarShaftInner.setState(0xfffef4, sa * 0.52 * beamPulse, elapsed * 1.8);
    solarShaftOuter.setState(0xfde68a, sa * 0.32 * beamPulse, elapsed * 1.2);

    groundSolarRing.rotation.z = -elapsed * 0.55;
    groundSolarRingMat.opacity = sa * 0.72 * beamPulse;
    const grScale = 0.6 + sa * 0.85;
    groundSolarRing.scale.set(grScale, grScale, 1);

    // 炽热白金气浪波纹沿天柱向上及向外层层荡开
    for (let i = 0; i < solarShockRings.length; i++) {
      const sr = solarShockRings[i];
      const p = (elapsed * 0.52 + sr.phase) % 1.0;
      const sc = 0.55 + p * 2.85;
      sr.mesh.scale.set(sc, sc, 1);
      sr.mesh.position.y = 1.2 + p * 9.8;
      sr.mat.opacity = sa * Math.sin(p * Math.PI) * 0.68;
    }

    swordPointLight.intensity = 2.2 + sa * 11.5 * beamPulse;
    swordSkyLight.intensity = sa * 8.5 * beamPulse;
    pureSnowMat.emissive.setHex(sa > 0.2 ? 0x4b3f24 : 0x1e293b);
    pureSnowMat.emissiveIntensity = 0.08 + sa * 0.35;

    // 4. 34 组四壁魔晶矿脉波次重燃（由近及远：死灰 → 赫兰心火淡金瞬闪 → 璀璨幽蓝极光！）
    let litCountNorm = 0;
    for (let i = 0; i < cliffCrystalNodes.length; i++) {
      const node = cliffCrystalNodes[i];
      const waveDelta = state.swordWaveRadius - node.distFromSword;
      const targetLit = (state.swordDrawn && waveDelta > 0) ? Math.min(1, waveDelta / 5.5) : 0;
      node.lit += (targetLit - node.lit) * Math.min(1, safeDt * 3.8);
      litCountNorm += node.lit;

      // 波峰路过瞬间的炽白金心火闪亮
      const goldFlash = state.swordDrawn ? Math.exp(-Math.pow((waveDelta - 1.5) * 0.28, 2)) : 0;
      const auroraWave = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + node.phase);

      tmpColB.copy(auroraCyanCol).lerp(auroraDeepCol, auroraWave);
      tmpColC.copy(deadCrystalCol).lerp(tmpColB, node.lit).lerp(surgeGoldCol, goldFlash * 0.72);
      node.mat.color.copy(tmpColC);

      tmpColC.copy(node.baseEmissive).lerp(tmpColB, node.lit).lerp(surgeGoldCol, goldFlash * 0.85);
      node.mat.emissive.copy(tmpColC);
      // 保留低饱和幽蓝/深紫基础自发光（emissiveIntensity >= 0.42），彻底消除崖壁死黑！
      node.mat.emissiveIntensity = 0.42 + auroraWave * 0.14 + node.lit * (1.75 + auroraWave * 0.65) + goldFlash * 2.4 + flash * 0.6;
    }
    const avgLit = litCountNorm / Math.max(1, cliffCrystalNodes.length);
    auroraFillLight.intensity = 2.1 + avgLit * 5.8 + flash * 2.0;

    // 天穹黑云裂开 + 极光垂幕显现 + 冰原地脉网络 Shader 同步
    stormCloudMat.uniforms.uTime.value = elapsed;
    stormCloudMat.uniforms.uSplit.value = sa;
    stormCloudMat.uniforms.uLightning.value = flash;
    stormCloudMat.uniforms.uNightFactor.value = nightF;

    auroraMat.uniforms.uTime.value = elapsed;
    auroraMat.uniforms.uIntensity.value = 0.24 + avgLit * 0.68;

    leyWebMat.uniforms.uTime.value = elapsed;
    leyWebMat.uniforms.uWaveRadius.value = state.swordWaveRadius;
    leyWebMat.uniforms.uSwordActive.value = sa;
    leyWebMat.uniforms.uSealed.value = state.spearSealAnim;

    // 5. 诺曼底地脉军枪与冻硬深蓝战旗的高频震颤 & 冰霜封印演出
    const targetSeal = state.spearReinforced ? 1 : 0;
    state.spearSealAnim += (targetSeal - state.spearSealAnim) * Math.min(1, safeDt * 3.2);
    const sl = state.spearSealAnim;

    // 加固后军枪重重下沉定桩 0.34m，震颤大幅减缓
    const jitter = state.tremorStrength * 0.036;
    spearPivot.position.y = -sl * 0.34;
    spearPivot.rotation.z = -0.18 + Math.sin(elapsed * 46.0) * jitter;
    spearPivot.rotation.x = 0.08 + Math.cos(elapsed * 39.0) * jitter * 0.7;
    // 冻硬的深蓝战旗像铁片般高频冷颤（而不是柔顺飘扬）
    bannerMesh.rotation.y = -0.22 + Math.sin(elapsed * 34.0) * (0.014 + state.tremorStrength * 0.048);
    spearBladeMat.emissiveIntensity = 0.18 + sl * 1.45 + state.tremorStrength * 0.4;

    sealRingInner.rotation.z = elapsed * 0.9;
    sealRingOuter.rotation.z = -elapsed * 0.55;
    sealRingMat.opacity = sl * (0.58 + 0.18 * Math.sin(elapsed * 3.4));
    sealPillar.setState(0x7dd3fc, sl * 0.28, elapsed * 1.5);
    bannerMat.emissive.setHex(sl > 0.35 ? 0x2563eb : 0x0c2448);
    bannerMat.emissiveIntensity = 0.22 + sl * 0.62;
    sealRuneMat.opacity = sl * (0.72 + 0.22 * Math.sin(elapsed * 4.2));
    for (let i = 0; i < sealRunes.length; i++) {
      const rn = sealRunes[i];
      const a = rn.angle + elapsed * 1.15;
      rn.mesh.position.set(0.15 + Math.cos(a) * 1.28, rn.yOff + Math.sin(elapsed * 2.6 + i) * 0.16, Math.sin(a) * 0.96);
      rn.mesh.rotation.y = -a;
    }
    riftLight.intensity = 1.4 + state.tremorStrength * 2.2 + sl * 2.8;
    riftLight.color.setHex(sl > 0.4 ? 0x7dd3fc : 0x2563eb);

    leyRiftMat.uniforms.uTime.value = elapsed;
    leyRiftMat.uniforms.uSealed.value = sl;
    leyRiftMat.uniforms.uTremor.value = state.tremorStrength;
    leyRiftMat.uniforms.uSolar.value = sa;

    // 扩散星霜冲击波环
    const shockAge = elapsed - state.spearShockTime;
    for (let i = 0; i < frostShockwaves.length; i++) {
      const sw = frostShockwaves[i];
      const t = shockAge - sw.delay;
      if (t > 0 && t < 1.8) {
        const p = t / 1.8;
        const sc = 1.0 + p * 8.5;
        sw.mesh.scale.set(sc, sc, 1);
        sw.mat.opacity = (1.0 - p) * (1.0 - p) * 0.85;
      } else {
        sw.mat.opacity = 0;
      }
    }

    // 6. 古龙「叙拉古」蜕壳冰甲山丘共振与暗蓝寒雾滚涌
    state.moltResonance = Math.max(0, state.moltResonance - safeDt * 0.36);
    const mr = state.moltResonance;
    const corePulse = 0.5 + 0.5 * Math.sin(elapsed * (2.6 + mr * 8.0));
    const coreSuppress = 1.0 - sa * 0.55; // 圣剑拔出后，冰核余芒被炽光压制
    iceCore.rotation.y = elapsed * (0.7 + mr * 3.5);
    iceCore.scale.setScalar((0.88 + corePulse * 0.2 + mr * 0.35) * (0.75 + coreSuppress * 0.25));
    iceCoreMat.opacity = (0.52 + corePulse * 0.35 + mr * 0.3) * coreSuppress;
    iceCoreHaloMat.opacity = (0.48 + corePulse * 0.28 + mr * 0.4) * coreSuppress;
    dragonLight.intensity = (2.2 + corePulse * 1.2 + mr * 5.8) * coreSuppress;

    dragonMistMat.uniforms.uTime.value = elapsed;
    dragonMistMat.uniforms.uSurge.value = mr;

    for (let i = 0; i < barbSpikes.length; i++) {
      const b = barbSpikes[i];
      const vib = mr * 0.085 * Math.sin(elapsed * 32.0 + b.phase);
      b.mesh.rotation.x = b.baseRotX + vib;
      b.mesh.rotation.z = b.baseRotZ - vib;
    }
    for (let i = 0; i < shellPieces.length; i++) {
      const sh = shellPieces[i];
      const shVib = mr * 0.06 * Math.sin(elapsed * 26.0 + i * 1.4);
      sh.mesh.position.y = sh.basePos.y + shVib;
    }
    for (let i = 0; i < coldMistSprites.length; i++) {
      const cm = coldMistSprites[i];
      const a = cm.ang + elapsed * cm.speed * (1 + mr * 2.8);
      const r = cm.rad + mr * 1.4;
      cm.sp.position.x = Math.cos(a) * r;
      cm.sp.position.z = Math.sin(a) * r * 0.72 + 0.6;
      cm.sp.position.y = cm.baseY + Math.sin(elapsed * 1.8 + i) * 0.22;
      cm.mat.opacity = (0.18 + mr * 0.36) * coreSuppress;
    }

    // 7. 残垣引火盆、东侧矿灯、风崖石环、紫色剑穗微动
    const targetBraz = state.brazierLit ? 1 : 0;
    state.brazierGlow += (targetBraz - state.brazierGlow) * Math.min(1, safeDt * 3.5);
    const bg = state.brazierGlow;
    const flFlick = 0.88 + 0.14 * Math.sin(elapsed * 14.0);
    for (let i = 0; i < brazierFlames.length; i++) {
      const f = brazierFlames[i];
      f.mat.opacity = bg * 0.88;
      f.mesh.scale.set(
        0.9 + 0.15 * Math.sin(elapsed * 11.0 + i),
        (0.78 + 0.32 * Math.sin(elapsed * 15.0 + i * 1.7)) * Math.max(0.01, bg),
        0.9
      );
    }
    for (let i = 0; i < boltEmissiveMats.length; i++) {
      boltEmissiveMats[i].emissiveIntensity = 0.12 + bg * 1.35 * flFlick;
    }
    coalMat.emissiveIntensity = 0.24 + bg * 2.6 * flFlick;
    brazierLight.intensity = 0.25 + bg * 4.4 * flFlick;

    // 东侧坑口暖黄孤灯摇晃
    mineLanternPivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 1.5)) * (0.08 + wind * 0.08);
    mineLanternPivot.rotation.x = Math.cos(elapsed * 1.4) * 0.05;
    const lampFlick = 0.92 + 0.08 * Math.sin(elapsed * 8.4);
    mineLampLight.intensity = (2.1 + nightF * 1.2) * lampFlick;
    lanternHaloMat.opacity = (0.58 + nightF * 0.25) * lampFlick;

    // 后方极北寒铁风神星仪、右侧紫色剑穗、中央安魂石环锻铁风灯与战后旗杆轻晃（零 GC）
    windOuterIronRing.rotation.y = elapsed * 0.45;
    windWayRing.rotation.z = elapsed * 1.1;
    windWayRing.rotation.y = -elapsed * 0.7;
    windCoreCrystal.rotation.y = elapsed * 1.4;
    windCoreCrystal.position.y = 3.05 + Math.sin(elapsed * 2.2) * 0.08;
    purpleTassel.rotation.z = 0.48 + Math.sin(elapsed * (2.6 + wind * 2.2)) * 0.14;

    for (let i = 0; i < stormLanterns.length; i++) {
      const sln = stormLanterns[i];
      const swayAmp = 0.055 + wind * 0.085 + state.tremorStrength * 0.04;
      sln.pivot.rotation.z = Math.sin(elapsed * (1.9 + wind * 1.3) + sln.phase) * swayAmp;
      sln.pivot.rotation.x = Math.cos(elapsed * 1.45 + sln.phase) * swayAmp * 0.65;
      const flick = 0.90 + 0.12 * Math.sin(elapsed * 9.5 + sln.phase);
      sln.glassMat.emissiveIntensity = (1.95 + nightF * 0.65 + sa * 0.55) * flick;
      sln.haloMat.opacity = Math.min(0.88, (0.44 + nightF * 0.22 + sa * 0.18) * flick);
    }
    for (let i = 0; i < battlePennants.length; i++) {
      const bp = battlePennants[i];
      bp.mesh.rotation.y = bp.baseRotY + Math.sin(elapsed * (24.0 + wind * 10.0) + bp.phase) * (0.018 + wind * 0.032 + state.tremorStrength * 0.03);
    }

    // 8. 粒子更新（零新对象分配）
    // 8A. 崖壁簌簌坠冰 & 战旗抖落霜屑
    const icePosAttr = iceFallGeo.attributes.position;
    const fallBoost = 1.0 + state.tremorStrength * 2.4;
    for (let i = 0; i < iceFallCount; i++) {
      let y = icePosAttr.getY(i) - iceFallVel[i] * fallBoost * safeDt;
      if (y < 0.05) {
        y = i < 24 ? (2.2 + (i % 5) * 0.45) : (5.0 + (i % 9) * 1.1);
      }
      icePosAttr.setY(i, y);
    }
    icePosAttr.needsUpdate = true;
    iceFallMat.opacity = 0.35 + state.tremorStrength * 0.55;

    // 8B. 圣剑升腾白金炽光星屑 & 蒸腾白汽
    const spPosAttr = sparkGeo.attributes.position;
    for (let i = 0; i < sparkCount; i++) {
      const sm = sparkMeta[i];
      sm.y += sm.speed * (0.45 + sa * 2.6) * safeDt;
      if (sm.y > 16.5) sm.y = 0.15;
      const ang = sm.a + elapsed * (0.45 + sa * 1.1);
      const r = sm.rad * (0.45 + (1 - sa) * 0.55 + Math.sin(sm.y * 0.5) * 0.15);
      spPosAttr.setXYZ(i, 4.8 + Math.cos(ang) * r, sm.y, -1.1 + Math.sin(ang) * r);
    }
    spPosAttr.needsUpdate = true;
    sparkMat.opacity = 0.18 + sa * 0.78;
    sparkMat.size = 0.34 + sa * 0.32;

    // 8C. 火油引火盆火星
    emberMat.opacity = bg * 0.85;
    if (bg > 0.02) {
      const emPosAttr = emberGeo.attributes.position;
      for (let i = 0; i < emberCount; i++) {
        let ey = emPosAttr.getY(i) + emberSpd[i] * safeDt;
        if (ey > 3.4) ey = 0.65;
        const ex = -9.65 + Math.sin(elapsed * 3.0 + i * 1.3) * 0.34;
        emPosAttr.setXY(i, ex, ey);
      }
      emPosAttr.needsUpdate = true;
    }

    // 8D. 千万赫兰子民心火祈愿汇流粒子（向「索尔希里奥多」剑身弧线汇聚）
    prayerMat.opacity = sa * 0.88;
    if (sa > 0.02) {
      const prPosAttr = prayerGeo.attributes.position;
      const targetY = 1.85 + sa * 1.1;
      for (let i = 0; i < prayerCount; i++) {
        const pm = prayerMeta[i];
        pm.progress = (pm.progress + pm.speed * safeDt * (0.7 + sa * 0.9)) % 1.0;
        const t = pm.progress;
        const ease = t * t;
        const px = pm.sx + (4.8 - pm.sx) * ease;
        const py = pm.sy + (targetY - pm.sy) * ease + Math.sin(t * Math.PI) * 1.45;
        const pz = pm.sz + (-1.1 - pm.sz) * ease;
        prPosAttr.setXYZ(i, px, py, pz);
      }
      prPosAttr.needsUpdate = true;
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
global.__WORLD3D_SCENES__["requiem_basin"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["requiem_basin"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/requiem_basin/far.js
 * 终章 · 安魂之地（requiem_basin）— 远景全景精修层（R1 + R7）
 *
 * 主题意象：初雪放晴银蓝晨曦雪谷全景、暖金破冰高空云带、柔和银蓝雪谷层峦与天际微光星尘。
 * 规范约束：
 *   - 零 import 语句；通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载手绘全景弧幕 assets/world3d/backdrops/requiem_basin_far.webp（fallbackType: 'snow'）
 *   - 可逆掩隐与弧幕硬穿模的 6 座巨型低模远景雪锥山、压低中央 3 座遮挡视野的中后景锥峰并掩隐其悬空高位晶簇，
 *     可逆隐藏暗黑炭灰厚云平面并同步读取其 uSplit 响应圣剑破晓演出（dispose() 100% 完整复原）
 *   - 零新增 PointLight；绝不将共享 worldTex 贴图塞入 tracker.tex()；update 热循环零每帧 GC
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
 * 确保多层雪谷山脊、晨曦光幕与高空云带在任意相机横移下永不穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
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
 * 绘制明亮通透的银蓝 / 暖金初晴雪谷柔雾山脊贴图（中央豁口自然留白托举远谷晨曦全景）
 */
function createSnowValleyRidgeTex(THREE, tracker, {
  seed = 901,
  peaks = [],
  baseYRatio = 0.64,
  ridgeAmp = 0.24,
  valleyDipU = 0.54,
  valleyDipDepth = 0.22,
  ridgeColor = '#7ea6d8',
  snowCrestColor = '#f4f9ff',
  goldRimColor = '#fde68a',
  mistColor = '#d6e9fc',
  mistOpacity = 0.72,
  goldRimAlpha = 0.42,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.29) * 0.22 +
      Math.sin(u * Math.PI * 7.0 + seed * 0.87) * 0.12 +
      Math.cos(u * Math.PI * 15.0 + seed * 1.63) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    // 中央雪谷天然低矮山口豁口，让主视野远景破冰霞光壮阔舒展
    const dipDu = (u - valleyDipU) / 0.22;
    elev -= valleyDipDepth * Math.exp(-dipDu * dipDu * 2.4);

    const y = h * (baseYRatio - Math.max(-0.22, Math.min(0.46, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.14, Math.min(h * 0.88, y));
  }

  // 1. 山体雪雾渐变填充（上部银蓝覆雪，下部轻盈化入晨雾）
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.18, 0, h);
  bodyGrad.addColorStop(0.0, snowCrestColor);
  bodyGrad.addColorStop(0.24, ridgeColor);
  bodyGrad.addColorStop(0.72, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(214, 233, 252, 0.0)');
  ctx.globalAlpha = 0.60;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 向阳雪脊银白高光带 + 破冰暖金晨光镶边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x] + 1.5);
    else ctx.lineTo(x, ridgeYs[x] + 1.5);
  }
  ctx.strokeStyle = snowCrestColor;
  ctx.globalAlpha = 0.54;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0.0, 'rgba(214, 238, 255, 0.25)');
  rimGrad.addColorStop(0.38, goldRimColor);
  rimGrad.addColorStop(0.62, '#fff4cc');
  rimGrad.addColorStop(1.0, 'rgba(214, 238, 255, 0.25)');
  ctx.strokeStyle = rimGrad;
  ctx.globalAlpha = goldRimAlpha;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();

  // 3. 谷底漂浮的柔软银蓝融雪晨雾团
  for (let i = 0; i < 30; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.30);
    const rx = 74 + rng() * 155;
    const ry = 16 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(214, 233, 252, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. 四周柔和羽化遮罩（零矩形硬边）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.10, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.90, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.12, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.84, 'rgba(255,255,255,1)');
  maskY.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制无缝水平循环的初晴高空暖金透光云带贴图
 */
function createDawnCloudBandTex(THREE, tracker, seed = 937) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = 12;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 52;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 38,
        rx: 46 + rng() * 84,
        ry: 14 + rng() * 24,
        alpha: 0.16 + rng() * 0.24,
        warm: 0.45 + rng() * 0.55,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 雪白冰蓝透光云顶
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.18);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 253, 248, ${(p.alpha * 1.1).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(218, 238, 255, ${(p.alpha * 0.62).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(218, 238, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 破冰晨曦暖金受光云腹
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.94));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.94);
      gRim.addColorStop(0.0, `rgba(254, 236, 178, ${(p.alpha * p.warm * 0.85).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(253, 214, 152, ${(p.alpha * p.warm * 0.38).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(253, 214, 152, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.94, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.20, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.80, 'rgba(255,255,255,1)');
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
 * 构建远谷破冰霞光天际光幕（同心弧幕 GLSL，初晴银蓝与暖金晨曦在雪谷山口自然铺展）
 */
function createDawnHorizonVeil(THREE, tracker, arcCenterZ) {
  const zPos = -36.6;
  const geo = createConcentricArcGeo(THREE, tracker, 96, 22, arcCenterZ - zPos, 36, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.42 },
      uSwordSplit: { value: 0 },
      uWarmCol: { value: new THREE.Color(0xfde68a) },
      uSilverCol: { value: new THREE.Color(0xbae6fd) },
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
      uniform float uIntensity;
      uniform float uSwordSplit;
      uniform vec3 uWarmCol;
      uniform vec3 uSilverCol;
      varying vec2 vUv;
      void main() {
        // 中央偏右（u≈0.54，与索尔希里奥多和远谷山口对齐）的宽阔破晓霞光
        float cx = 0.54 + sin(uTime * 0.14) * 0.015;
        float dx = (vUv.x - cx) * 2.1;
        float dy = (vUv.y - 0.34) * 2.3;
        float sunGlow = exp(-(dx * dx * 1.4 + dy * dy * 2.8));

        // 温柔斜射的晨曦透光束（随时间轻缓流转）
        float angle = (vUv.x - cx) * 9.0 + (vUv.y - 0.25) * 2.2;
        float rays = 0.62 + 0.38 * sin(angle * 3.0 + uTime * 0.28) * cos(angle * 1.7 - uTime * 0.20);
        float horizonBand = exp(-pow((vUv.y - 0.30) * 3.8, 2.0));

        float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float vertFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.72, vUv.y);

        vec3 col = mix(uSilverCol, uWarmCol, clamp(sunGlow * 0.88 + 0.22 + uSwordSplit * 0.32, 0.0, 1.0));
        col += vec3(1.0, 0.98, 0.90) * sunGlow * uSwordSplit * 0.55;

        float strength = (sunGlow * (0.68 + rays * 0.32) + horizonBand * 0.34) * (1.0 + uSwordSplit * 0.65);
        float alpha = clamp(strength * sideFade * vertFade * uIntensity, 0.0, 0.88);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 7.8, zPos);
  return { mesh, material: mat };
}

/**
 * 构建远谷破冰霞光天际微粒（GLSL Shader Points：升腾的暖金、雪瓷白与冰青钻石星尘）
 */
function createFarHorizonMotes(THREE, tracker, rng) {
  const total = 180;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cGold = new THREE.Color(0xfde68a);
  const cPearl = new THREE.Color(0xf8fbff);
  const cIce = new THREE.Color(0xbae6fd);
  const cWarmPeach = new THREE.Color(0xffdfa8);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < total; i++) {
    // 沿整片雪谷宽阔地平线与山口高空自然分布（中央山口密度略高）
    const centered = i < 72;
    const x = centered
      ? (3.0 + (rng() - 0.5) * 28.0)
      : ((rng() - 0.5) * 68.0);
    const y = 1.6 + rng() * 14.5;
    const z = -23.5 - rng() * 10.5;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const pick = rng();
    if (pick < 0.40) tmpCol.copy(cGold);
    else if (pick < 0.68) tmpCol.copy(cIce);
    else if (pick < 0.88) tmpCol.copy(cPearl);
    else tmpCol.copy(cWarmPeach);

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;

    sizes[i] = 6.5 + rng() * 11.5;
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = 0.85 + rng() * 1.9;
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
      uIntensity: { value: 0.78 },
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
        vec3 p = position;
        // 缓慢向上轻盈飘升并循环，如初晴雪谷融冰光尘
        float rise = mod(uTime * (0.28 + aSpeed * 0.14) + aPhase * 2.1, 13.5);
        p.y = 1.6 + mod(position.y - 1.6 + rise, 14.5);
        p.x += sin(uTime * 0.42 + aPhase) * 0.65;

        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = cos(uTime * (aSpeed * 0.53) + aPhase * 1.7);
        vTwinkle = 0.56 + 0.30 * w1 + 0.14 * w2;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (40.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 26.0);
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
        float core = exp(-d * d * 24.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.48;
        float flare = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 7.0) +
                       exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 7.0)) * 0.24;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.52);
        gl_FragColor = vec4(col * (0.95 + core * 0.38), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 安魂之地远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'requiem_basin_far_layer';
  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆清理穿模/遮挡视野的低模雪锥占位山与暗炭云板（dispose 100% 复原）
   *    - 掩隐 z <= -17.5 的 6 座巨型圆锥远山（与全景弧幕硬穿模且堵死天际线）
   *    - 将正中 3 座中后景高锥山（x ∈ [-9.5, 9.5], z <= -12.5）柔和压低为低矮雪脊，
   *      并掩隐其上方悬空的高位晶簇，彻底释放主视野中央宽阔银蓝晨曦雪谷！
   *    - 可逆掩隐暗灰压顶的旧风暴云板，同时读取其 uSplit 联动圣剑拔剑破晓爆发！
   * ========================================================================== */
  const restoredVisibility = [];
  const restoredScales = [];
  let stormSplitUniform = null;

  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      // (a) 匹配 addCliffPeak 创建的双圆锥雪山 Group（y === -0.4, 2 个 ConeGeometry 子件）
      if (
        obj.isGroup &&
        obj.position &&
        Math.abs(obj.position.y - (-0.4)) < 0.05 &&
        Array.isArray(obj.children) &&
        obj.children.length === 2 &&
        obj.children[0] &&
        obj.children[0].geometry &&
        obj.children[0].geometry.type === 'ConeGeometry'
      ) {
        const radius = obj.children[0].geometry.parameters
          ? obj.children[0].geometry.parameters.radius
          : 0;
        if (obj.position.z <= -17.5 && radius >= 8.5) {
          restoredVisibility.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
          continue;
        }
        // 中央 3 座遮挡远谷破冰霞光的锥山：柔和压低至低矮雪脊（约 4m），保留雪崖层次不堵天际
        if (obj.position.z <= -12.5 && Math.abs(obj.position.x) <= 9.5 && radius >= 5.5) {
          restoredScales.push({ obj, prevY: obj.scale.y });
          obj.scale.y = obj.scale.y * 0.28;
          continue;
        }
      }

      // (b) 匹配原高位悬空魔晶簇（位于被压低中央雪脊上方的 y >= 5.0, z <= -10.2, |x| <= 11.5）
      if (
        obj.isGroup &&
        obj.position &&
        obj.position.y >= 5.0 &&
        obj.position.z <= -10.2 &&
        Math.abs(obj.position.x) <= 11.5 &&
        Array.isArray(obj.children) &&
        obj.children.length >= 3 &&
        obj.children[0] &&
        obj.children[0].geometry &&
        obj.children[0].geometry.type === 'CylinderGeometry'
      ) {
        restoredVisibility.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        continue;
      }

      // (c) 匹配压迫发黑的旧 stormCloudMesh（可逆隐藏并保留 uSplit 监听，让初晴雪谷明亮通透）
      if (
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'PlaneGeometry' &&
        obj.position &&
        Math.abs(obj.position.z - (-17.5)) < 0.25 &&
        obj.position.y > 8.5 &&
        obj.material &&
        obj.material.uniforms &&
        obj.material.uniforms.uSplit
      ) {
        stormSplitUniform = obj.material.uniforms.uSplit;
        restoredVisibility.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（assets/world3d/backdrops/requiem_basin_far.webp）
   *    共享同心弧心 ARC_CENTER_Z = 20.0；z = -39.0, curveRadius = 59.0
   *    y = 4.6, height = 38 → 初雪放晴银蓝晨曦雪谷地平线精确对齐盆地山口，
   *    在 hero / far 机位中壮阔铺陈，明亮通透绝不发黑。
   * ========================================================================== */
  const ARC_CENTER_Z = 20.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 4.6, -39.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/requiem_basin_far.webp',
    fallbackType: 'snow',
    width: 104,
    height: 38,
    curveRadius: ARC_CENTER_Z - (-39.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.88,
    parallax: 0.11,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 远谷破冰霞光天际光幕（银蓝 + 暖金晨曦，联动圣剑拔剑破晓）
   * ========================================================================== */
  const dawnVeil = createDawnHorizonVeil(THREE, tracker, ARC_CENTER_Z);
  group.add(dawnVeil.mesh);

  /* ==========================================================================
   * 4. 初晴高空暖金透光云带（2 层同心弧幕 GLSL，水平无缝漫游）
   * ========================================================================== */
  const cloudTexA = createDawnCloudBandTex(THREE, tracker, 937);
  const cloudTexB = createDawnCloudBandTex(THREE, tracker, 1453);

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xf6fbff) },
        uGlowTint: { value: new THREE.Color(0xfde68a) },
        uGlowMix: { value: 0.52 },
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
        uniform vec3 uGlowTint;
        uniform float uGlowMix;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
          vec3 col = mix(texel.rgb * uTint, texel.rgb * uGlowTint, (1.0 - vUv.y) * uGlowMix);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildCloudBand({
      zPos: -35.6,
      yPos: 17.6,
      width: 96,
      height: 11.2,
      tex: cloudTexA,
      repeatX: 1.50,
      speed: 0.0048,
      baseOpacity: 0.46,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -33.8,
      yPos: 13.2,
      width: 92,
      height: 8.6,
      tex: cloudTexB,
      repeatX: 1.80,
      speed: 0.0074,
      baseOpacity: 0.36,
    }));
  }

  /* ==========================================================================
   * 5. 三层柔和银蓝 / 暖金晨曦雪谷柔雾山脊（同心弧幕 z: -32.2 / -28.0 / -24.2）
   *    中央山口豁口刻意留低，令远方雪谷与霞光层层递进、轻盈通透
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -32.2,
      yPos: 3.3,
      width: 92,
      height: 11.8,
      baseOpacity: 0.30,
      parallaxFactor: 0.22,
      dayHex: 0xd8ecff,
      duskHex: 0xead4d8,
      nightHex: 0x89b3e6,
      texOpts: {
        seed: 901,
        baseYRatio: 0.62,
        ridgeAmp: 0.28,
        valleyDipU: 0.54,
        valleyDipDepth: 0.30,
        ridgeColor: '#7ca3d6',
        snowCrestColor: '#f6fbff',
        goldRimColor: '#fde68a',
        mistColor: '#d9ecff',
        mistOpacity: 0.68,
        goldRimAlpha: 0.48,
        peaks: [
          { u: 0.14, w: 0.14, h: 0.68 },
          { u: 0.32, w: 0.12, h: 0.44 },
          { u: 0.74, w: 0.13, h: 0.58 },
          { u: 0.89, w: 0.12, h: 0.66 },
        ],
      },
    },
    {
      zPos: -28.0,
      yPos: 2.0,
      width: 86,
      height: 8.6,
      baseOpacity: 0.26,
      parallaxFactor: 0.15,
      dayHex: 0xc2e0fb,
      duskHex: 0xdcc4d4,
      nightHex: 0x6f9ad4,
      texOpts: {
        seed: 1123,
        baseYRatio: 0.66,
        ridgeAmp: 0.22,
        valleyDipU: 0.53,
        valleyDipDepth: 0.26,
        ridgeColor: '#668ec4',
        snowCrestColor: '#eef7ff',
        goldRimColor: '#fef08a',
        mistColor: '#cbe4fc',
        mistOpacity: 0.74,
        goldRimAlpha: 0.38,
        peaks: [
          { u: 0.18, w: 0.14, h: 0.52 },
          { u: 0.80, w: 0.14, h: 0.56 },
        ],
      },
    },
    {
      zPos: -24.2,
      yPos: 0.9,
      width: 80,
      height: 5.8,
      baseOpacity: 0.24,
      parallaxFactor: 0.08,
      dayHex: 0xe4f2ff,
      duskHex: 0xf2dfd6,
      nightHex: 0x8eb8e8,
      texOpts: {
        seed: 1367,
        baseYRatio: 0.72,
        ridgeAmp: 0.14,
        valleyDipU: 0.52,
        valleyDipDepth: 0.18,
        ridgeColor: '#8eb6e0',
        snowCrestColor: '#f8fcff',
        goldRimColor: '#fde68a',
        mistColor: '#dff0ff',
        mistOpacity: 0.84,
        goldRimAlpha: 0.32,
        peaks: [
          { u: 0.12, w: 0.15, h: 0.30 },
          { u: 0.86, w: 0.14, h: 0.32 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createSnowValleyRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.dayHex),
      transparent: true,
      opacity: rc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, rc.yPos, rc.zPos);
    group.add(mesh);
    mistRidges.push({
      mesh,
      mat,
      baseY: rc.yPos,
      baseOpacity: rc.baseOpacity,
      parallaxFactor: rc.parallaxFactor,
      dayCol: new THREE.Color(rc.dayHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 1.85,
    });
  }

  /* ==========================================================================
   * 6. 远谷破冰霞光天际微粒（升腾的暖金与银蓝星尘）
   * ========================================================================== */
  const horizonMotes = createFarHorizonMotes(THREE, tracker, rng);
  group.add(horizonMotes.points);

  /* ==========================================================================
   * 7. 实时帧更新（零 GC 预分配色值，四档昼夜与暴雪/放晴皆明亮通透）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -12.0;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 12.0;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 明亮通透日系奇幻远景色板（即使在夜雪预设下仍保留清澈银蓝月曦与微金，永不死黑）
  const cDayBackdrop = new THREE.Color(0xf8fcff);
  const cDuskBackdrop = new THREE.Color(0xfff0dc);
  const cNightBackdrop = new THREE.Color(0x9bc4f2);
  const cSolarBackdrop = new THREE.Color(0xfffdf2);
  const cFogDay = new THREE.Color(0xe2f0ff);
  const cFogDusk = new THREE.Color(0xe6c8cc);
  const cFogNight = new THREE.Color(0x648cc4);
  const cFlash = new THREE.Color(0xe8f4ff);

  const cCloudDay = new THREE.Color(0xf7fbff);
  const cCloudDusk = new THREE.Color(0xf4e2e8);
  const cCloudNight = new THREE.Color(0x9fc4ee);
  const cCloudGlowDay = new THREE.Color(0xfff4cc);
  const cCloudGlowDusk = new THREE.Color(0xffd296);
  const cCloudGlowNight = new THREE.Color(0xdbeafe);

  const cVeilWarmDay = new THREE.Color(0xfde68a);
  const cVeilWarmNight = new THREE.Color(0xf6dfa4);
  const cVeilSilverDay = new THREE.Color(0xbae6fd);
  const cVeilSilverNight = new THREE.Color(0x7dd3fc);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.35);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const swordSplit = stormSplitUniform ? THREE.MathUtils.clamp(stormSplitUniform.value || 0, 0, 1) : 0;

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-dt * 5.0));
    }

    // 1. 全景弧幕更新与银蓝/暖金晨曦亮度保底（严禁灰暗发黑）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.65);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * (0.68 - swordSplit * 0.42));
      if (swordSplit > 0.01) tmpColA.lerp(cSolarBackdrop, swordSplit * 0.45);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.78);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.72);

      const hazeMix = Math.min(0.28, fog * 0.22 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.38);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayEmit = 0.88 + sun * 0.14;
      const duskEmit = 0.84;
      const nightEmit = 0.74 + swordSplit * 0.28;
      let emit = THREE.MathUtils.lerp(dayEmit, duskEmit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightEmit, night);
      emit *= (1.0 - fog * 0.10);
      backdrop.material.emissiveIntensity = emit + lightning * 0.32;
    }

    // 2. 远谷破冰霞光天际光幕
    const uVeil = dawnVeil.material.uniforms;
    uVeil.uTime.value = elapsed;
    uVeil.uSwordSplit.value = swordSplit;
    tmpColA.copy(cVeilWarmDay).lerp(cVeilWarmNight, night * 0.45);
    uVeil.uWarmCol.value.copy(tmpColA);
    tmpColB.copy(cVeilSilverDay).lerp(cVeilSilverNight, night * 0.45);
    uVeil.uSilverCol.value.copy(tmpColB);
    uVeil.uIntensity.value = THREE.MathUtils.clamp(
      0.34 + sun * 0.18 + dusk * 0.16 + swordSplit * 0.32 + lightning * 0.22 - fog * 0.08,
      0.22,
      0.85
    );
    dawnVeil.mesh.position.x = smoothCamX * 0.22;

    // 3. 初晴高空暖金透光云带
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.65);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * (0.65 - swordSplit * 0.35));
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.75);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * (0.58 - swordSplit * 0.42));

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.65 + wind * 1.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.44 + dusk * 0.32 + swordSplit * 0.24;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.66,
        cb.baseOpacity * (0.90 + fog * 0.22 + swordSplit * 0.16) + lightning * 0.14
      );
      cb.mesh.position.x = smoothCamX * (0.20 - i * 0.04);
    }

    // 4. 三层银蓝/暖金晨曦雪谷柔雾山脊
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.75);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * (0.72 - swordSplit * 0.38));
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.32);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.34 + mr.phase);
      mr.mat.opacity = Math.min(0.48, mr.baseOpacity * (0.88 + fog * 0.52) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.13 + mr.phase) * 0.38;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.20 + mr.phase) * 0.06;
    }

    // 5. 远谷破冰霞光天际微粒
    horizonMotes.material.uniforms.uTime.value = elapsed;
    const moteIntensity = (0.62 + sun * 0.24 + dusk * 0.22 + night * 0.18 + swordSplit * 0.45) * (1.0 - fog * 0.24);
    horizonMotes.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(moteIntensity, 0.35, 1.35);
    horizonMotes.points.position.x = smoothCamX * 0.12;
  }

  function dispose() {
    for (let i = 0; i < restoredVisibility.length; i++) {
      try {
        restoredVisibility[i].obj.visible = restoredVisibility[i].prevVisible;
      } catch (_) {}
    }
    restoredVisibility.length = 0;

    for (let i = 0; i < restoredScales.length; i++) {
      try {
        restoredScales[i].obj.scale.y = restoredScales[i].prevY;
      } catch (_) {}
    }
    restoredScales.length = 0;
    stormSplitUniform = null;

    if (group.parent) {
      group.parent.remove(group);
    }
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
 * js/world3d/layers/requiem_basin/near.js
 * 终章 · 安魂之地（requiem_basin）— 前景框景、中景圣所立面解积木化与安魂冰镜水池层（R2 + R3 + R4 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 绝不遮挡 walkBounds 中央视野与 hero/near/props/far 四机位及远谷破冰霞光全景主视野！
 *
 * 核心分层内容：
 *   - R2 前景电影级融雪冰棱与初春新生嫩枝框景（z > walkBounds.maxZ + 0.55 = 3.15，左右角自然探入，下沿低矮石沿花丛）
 *   - R3 中景哥特白石圣拱、低矮大理石碑廊压顶与破损雕柱、素雅银白/天蓝丝绸仪典垂旗（中央 y > 2.25m 全开放让远谷壮阔入画）
 *   - R4 4 处高透银蓝安魂冰镜水池（联动主角脚步与融水涟漪）+ 全场景既有地标与新增器物底部接触阴影贴花彻底去悬浮
 *   - R7 漫谷升腾的暖金/雪瓷白/冰青破冰光尘与融冰水滴微闪（update 热循环零每帧 GC）
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'requiem_basin_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds)
    || (meta && meta.walkBounds)
    || { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 };
  const fgEdgeZ = walkBounds.maxZ + 0.55; // 3.15

  // 引用共享 PBR 凹凸与粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpMarble = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const roughMarble = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const glowDiscTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 明亮通透的雪瓷白石、冰晶、香槟金与早春嫩枝材质（带柔和天光自发光保底，绝不灰暗发黑）
  const snowMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f6ff,
    emissive: new THREE.Color(0x28436c),
    emissiveIntensity: 0.24,
    bumpMap: bumpMarble,
    bumpScale: 0.018,
    roughnessMap: roughMarble,
    roughness: 0.42,
    metalness: 0.06,
  }));

  const ashlarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdde8f6,
    emissive: new THREE.Color(0x223b62),
    emissiveIntensity: 0.22,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.08,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d27f,
    emissive: new THREE.Color(0x6e5218),
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.86,
  }));

  const frostSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627a9c,
    emissive: new THREE.Color(0x1e3a5f),
    emissiveIntensity: 0.20,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughness: 0.36,
    metalness: 0.80,
  }));

  const frostBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c535a,
    emissive: new THREE.Color(0x1f2d42),
    emissiveIntensity: 0.22,
    bumpMap: bumpWalnut,
    bumpScale: 0.022,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const springTwigMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f8d72,
    emissive: new THREE.Color(0x1e4030),
    emissiveIntensity: 0.24,
    roughness: 0.66,
    metalness: 0.04,
  }));

  const springBudMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbbf7d0,
    emissive: new THREE.Color(0x34d399),
    emissiveIntensity: 0.30,
    roughness: 0.42,
    metalness: 0.04,
  }));

  const whitePetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fdff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.28,
    roughness: 0.36,
    metalness: 0.04,
  }));

  const meltingIcicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.30,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.82,
  }));

  const dropletMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf0faff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const mirrorGlints = [];
  const fallingDroplets = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【R2】前景电影级融雪冰棱与新生嫩枝框景（z > 3.15，严守外角与下沿，零遮挡 4 机位）
   * ========================================================================== */

  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.052, 1.0, 6));
  icicleGeo.rotateX(Math.PI); // 尖端朝下自然垂挂
  icicleGeo.translate(0, -0.5, 0);

  const budGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.036, 7, 6));
  const dropHaloGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.24));

  function addThawingCornerBough({
    rootX,
    rootY,
    rootZ,
    dirSign, // +1 左向内探入；-1 右向内探入
    reach = 2.85,
    seedBase = 101,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 主覆霜嫩枝（自画框外上角自然弯垂探入）
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.36, 0.22),
      new THREE.Vector3(dirSign * reach * 0.36, 0.04, 0.05),
      new THREE.Vector3(dirSign * reach * 0.72, -0.26, -0.14),
      new THREE.Vector3(dirSign * reach, -0.52, -0.28),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.072, 7, false)),
      frostBarkMat
    );
    pivot.add(mainBranch);

    // 破冰吐芽的初青次级嫩枝
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.34, 0.02, 0.04),
      new THREE.Vector3(dirSign * reach * 0.64, -0.48, -0.22),
      new THREE.Vector3(dirSign * reach * 0.90, -0.78, -0.34),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.040, 6, false)),
      springTwigMat
    );
    pivot.add(subBranch);

    // 枝底垂挂的 6 根晶莹半融冰棱 + 融冰滴落水珠微闪
    const icicleCount = 6;
    for (let i = 0; i < icicleCount; i++) {
      const t = 0.22 + (i / (icicleCount - 1)) * 0.74;
      const pt = mainCurve.getPoint(t);
      const icLen = 0.42 + ((i * 37 + seedBase) % 5) * 0.14;
      const ic = new THREE.Mesh(icicleGeo, meltingIcicleMat);
      ic.position.set(pt.x, pt.y - 0.03, pt.z);
      ic.scale.set(0.85 + (i % 2) * 0.24, icLen, 0.85 + (i % 2) * 0.24);
      pivot.add(ic);

      // 每隔一根冰棱垂落一颗周期微闪融冰水滴
      if (i % 2 === 1) {
        const dMesh = new THREE.Mesh(dropGeo, dropletMat);
        dMesh.scale.set(0.85, 1.45, 0.85);
        dMesh.position.set(pt.x, pt.y - icLen - 0.06, pt.z);
        pivot.add(dMesh);

        const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
          map: glowDiscTex,
          color: 0xfff5d6,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const glint = new THREE.Mesh(dropHaloGeo, glintMat);
        glint.position.set(pt.x, pt.y - icLen, pt.z + 0.04);
        pivot.add(glint);

        fallingDroplets.push({
          mesh: dMesh,
          glintMat,
          startX: pt.x,
          startY: pt.y - icLen - 0.04,
          startZ: pt.z,
          phase: (seedBase * 0.19 + i * 0.71) % 1.0,
          speed: 0.34 + (i % 3) * 0.08,
        });
      }
    }

    // 破冰抽芽的初青新芽与洁白冬花小蕾（点缀嫩枝末端）
    for (let b = 0; b < 7; b++) {
      const t = 0.28 + (b / 6) * 0.68;
      const pt = b % 2 === 0 ? mainCurve.getPoint(t) : subCurve.getPoint(t);
      const isFlower = b % 3 === 0;
      const bud = new THREE.Mesh(budGeo, isFlower ? whitePetalMat : springBudMat);
      bud.position.set(pt.x + dirSign * 0.06, pt.y + 0.09, pt.z + (b % 2 === 0 ? 0.06 : -0.05));
      bud.scale.set(0.9, 1.45, 0.75);
      bud.rotation.set(0.2, b * 0.9, -dirSign * 0.45);
      pivot.add(bud);
    }

    // 多层手绘雪白冬花簇（frostBloom 纯白雪晶色调）+ 垂挂初青新芽嫩藤
    const whiteCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 2.25,
      height: 1.38,
      depth: 1.28,
      layers: 8,
      color: 0xf6fbff,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    whiteCanopy.position.set(dirSign * reach * 0.76, -0.18, -0.16);
    pivot.add(whiteCanopy);
    foliageAnimators.push(whiteCanopy);

    const springVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.32,
      height: 1.62,
      depth: 0.42,
      layers: 5,
      color: 0xcffce0,
      swayAmp: 0.062,
      seed: seedBase + 2,
      withShadow: false,
    });
    springVine.position.set(dirSign * reach * 0.86, -0.22, -0.26);
    pivot.add(springVine);
    foliageAnimators.push(springVine);

    const frostVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'frostBloom',
      width: 1.12,
      height: 1.42,
      depth: 0.36,
      layers: 4,
      color: 0xf4fbff,
      swayAmp: 0.058,
      seed: seedBase + 3,
      withShadow: false,
    });
    frostVine.position.set(dirSign * reach * 0.50, -0.42, -0.30);
    pivot.add(frostVine);
    foliageAnimators.push(frostVine);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上/右上角融雪冰棱与早春嫩枝框景（z = 5.65，严格位于 |x| >= 4.95，零遮挡 4 机位！）
  addThawingCornerBough({ rootX: -7.85, rootY: 6.22, rootZ: fgEdgeZ + 2.50, dirSign: 1, reach: 2.85, seedBase: 101 });
  addThawingCornerBough({ rootX: 7.85, rootY: 6.22, rootZ: fgEdgeZ + 2.50, dirSign: -1, reach: 2.85, seedBase: 201 });

  // 东西两端漫游延续角枝（行至矿道或老霁铁剑时保持电影级前景框景）
  addThawingCornerBough({ rootX: -19.6, rootY: 5.95, rootZ: fgEdgeZ + 2.05, dirSign: 1, reach: 2.65, seedBase: 301 });
  addThawingCornerBough({ rootX: 19.6, rootY: 5.95, rootZ: fgEdgeZ + 2.05, dirSign: -1, reach: 2.65, seedBase: 401 });

  // 下沿低矮融雪白石沿与霜白早春花丛（z ∈ [3.55, 4.75]，总高 <= 0.65m 吃足移轴景深虚化，绝不挡视线）
  const curbBodyGeo = tracker.geo(new THREE.BoxGeometry(2.15, 0.28, 0.54));
  const curbCapGeo = tracker.geo(new THREE.BoxGeometry(2.28, 0.09, 0.64));
  const fgCurbSpots = [
    { x: -8.65, z: fgEdgeZ + 0.72, ry: 0.14 },
    { x: -1.15, z: fgEdgeZ + 0.96, ry: -0.06 },
    { x: 7.55, z: fgEdgeZ + 0.88, ry: -0.12 },
    { x: 15.65, z: fgEdgeZ + 0.68, ry: 0.16 },
  ];
  for (let i = 0; i < fgCurbSpots.length; i++) {
    const cs = fgCurbSpots[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.ry;

    const body = new THREE.Mesh(curbBodyGeo, ashlarStoneMat);
    body.position.y = 0.14;
    body.receiveShadow = true;
    const cap = new THREE.Mesh(curbCapGeo, snowMarbleMat);
    cap.position.y = 0.30;
    cap.receiveShadow = true;

    // 石沿上斜伏的两片融冰晶缘
    const iceLip = new THREE.Mesh(icicleGeo, meltingIcicleMat);
    iceLip.position.set(0.65, 0.29, 0.24);
    iceLip.rotation.z = 0.32;
    iceLip.scale.set(0.9, 0.34, 0.9);

    cg.add(
      body,
      cap,
      iceLip,
      H.createContactShadowDecal(tracker, { w: 2.55, d: 0.92, opacity: 0.38, shape: 'rect' })
    );
    group.add(cg);
  }

  // 下沿霜白冬花与嫩绿早春新芽丛（低矮贴地，柔和衔接前景浮冰台）
  const fgBloomSpots = [
    { x: -6.65, z: fgEdgeZ + 1.05, style: 'frostBloom', color: 0xf8fdff, w: 1.38, h: 0.56, seed: 511 },
    { x: -5.75, z: fgEdgeZ + 0.88, style: 'ivy', color: 0xcffce0, w: 0.92, h: 0.44, seed: 512 },
    { x: -1.65, z: fgEdgeZ + 1.15, style: 'frostBloom', color: 0xf4fbff, w: 1.18, h: 0.50, seed: 513 },
    { x: 5.55, z: fgEdgeZ + 1.08, style: 'frostBloom', color: 0xf8fdff, w: 1.36, h: 0.56, seed: 514 },
    { x: 6.42, z: fgEdgeZ + 0.90, style: 'ivy', color: 0xd1fae5, w: 0.96, h: 0.44, seed: 515 },
    { x: 14.35, z: fgEdgeZ + 0.86, style: 'frostBloom', color: 0xf6fbff, w: 1.24, h: 0.52, seed: 516 },
  ];
  for (let i = 0; i < fgBloomSpots.length; i++) {
    const fb = fgBloomSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: fb.style,
      width: fb.w,
      height: fb.h,
      depth: 0.84,
      layers: 6,
      color: fb.color,
      swayAmp: 0.036,
      seed: fb.seed,
      withShadow: false,
    });
    cluster.position.set(fb.x, -0.02, fb.z);
    group.add(cluster);
    foliageAnimators.push(cluster);
  }

  /* ==========================================================================
   * 【R3】中景安魂石碑、环池石沿与圣所遗柱立面解积木化
   * 重点：中央雪谷主视野（x ∈ [-4.5, +6.5], y > 2.25m）100% 开放，
   * 绝不挡死远谷破冰霞光全景；左右两翼设优雅通透雪瓷白石哥特圣拱与垂旗！
   * ========================================================================== */

  // 1. 两侧通透雪瓷白石哥特圣拱（无实心堵墙，透过尖拱框出远处雪峰与霞光！）
  const sanctuaryArches = [
    // (a) 左翼风神星仪台后方：雪瓷哥特圣所尖拱门廊（透空无遮挡，托举风神星仪）
    {
      x: -6.2, y: 0.0, z: -4.55, ry: 0.04,
      plinthW: 4.15, plinthD: 1.15,
      opts: {
        width: 3.10, height: 4.85, frameWidth: 0.28, depth: 0.42,
        springRatio: 0.62, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xecf4ff, accentColor: 0xefd07c, withShadow: true,
      },
    },
    // (b) 右翼老霁断晶柱后方：风蚀安魂白石哥特遗拱
    {
      x: 14.55, y: 0.0, z: -3.45, ry: -0.18,
      plinthW: 3.50, plinthD: 1.05,
      opts: {
        width: 2.55, height: 4.25, frameWidth: 0.24, depth: 0.36,
        springRatio: 0.60, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xe8f2fc, accentColor: 0xecc974, withShadow: true,
      },
    },
    // (c) 最左侧东矿道坑口外围：霜石哥特入口拱领（精修矿口木架边界）
    {
      x: -17.32, y: 0.0, z: -0.92, ry: 0.32,
      plinthW: 4.10, plinthD: 0.95,
      opts: {
        width: 3.25, height: 3.92, frameWidth: 0.26, depth: 0.34,
        springRatio: 0.66, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xd9e6f6, accentColor: 0xe2c374, withShadow: false,
      },
    },
  ];

  for (let i = 0; i < sanctuaryArches.length; i++) {
    const sa = sanctuaryArches[i];
    const ag = new THREE.Group();
    ag.position.set(sa.x, sa.y, sa.z);
    if (sa.ry) ag.rotation.y = sa.ry;

    // 阶梯状 PBR 大理石线脚压顶基座
    const stepLow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sa.plinthW + 0.34, 0.16, sa.plinthD + 0.26)),
      ashlarStoneMat
    );
    stepLow.position.y = 0.08;
    stepLow.receiveShadow = true;

    const stepTop = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sa.plinthW, 0.14, sa.plinthD)),
      snowMarbleMat
    );
    stepTop.position.y = 0.22;
    stepTop.receiveShadow = true;

    const archObj = H.createExtrudedGothicArch(tracker, sa.opts);
    archObj.position.y = 0.24;
    if (archObj.stoneMat) {
      archObj.stoneMat.emissive = new THREE.Color(0x263f66);
      archObj.stoneMat.emissiveIntensity = 0.24;
    }
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);

    ag.add(
      stepLow,
      stepTop,
      archObj,
      H.createContactShadowDecal(tracker, { w: sa.plinthW + 0.9, d: sa.plinthD + 0.9, opacity: 0.42, shape: 'rect' })
    );
    group.add(ag);
  }

  // 2. 中央圣所低矮精雕大理石矮栏压顶与风蚀柱廊遗柱（高度严格 <= 2.15m，绝不挡中央雪谷霞光！）
  const flutedColProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.14),
    new THREE.Vector2(0.22, 0.26),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.165, 1.48),
    new THREE.Vector2(0.22, 1.58),
    new THREE.Vector2(0.26, 1.68),
    new THREE.Vector2(0.18, 1.72),
    new THREE.Vector2(0.002, 1.74),
  ];
  const flutedColGeo = tracker.geo(new THREE.LatheGeometry(flutedColProfile, 12));
  const colGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.205, 0.018, 8, 18));

  const ruinedColonnade = [
    { x: -3.25, z: -4.95, hScale: 1.18, hasCapRing: true },
    { x: 1.55, z: -5.15, hScale: 0.92, hasCapRing: true },
    { x: 4.95, z: -4.85, hScale: 1.15, hasCapRing: true },
    { x: 6.45, z: -4.35, hScale: 0.84, hasCapRing: false },
  ];

  // 连接遗柱的低矮台阶石沿（高 0.48m，优雅勾勒安魂圣所弧形后沿）
  const lowWallSegs = [
    { x: -0.85, z: -5.12, w: 4.55, ry: -0.04 },
    { x: 3.25, z: -5.02, w: 3.30, ry: 0.09 },
  ];
  for (let i = 0; i < lowWallSegs.length; i++) {
    const ws = lowWallSegs[i];
    const wg = new THREE.Group();
    wg.position.set(ws.x, 0, ws.z);
    wg.rotation.y = ws.ry;

    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ws.w, 0.38, 0.56)), ashlarStoneMat);
    base.position.y = 0.19;
    base.receiveShadow = true;
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ws.w + 0.18, 0.12, 0.70)), snowMarbleMat);
    coping.position.y = 0.44;
    coping.receiveShadow = true;
    const goldInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ws.w - 0.14, 0.032, 0.58)), champagneGoldMat);
    goldInlay.position.y = 0.36;

    wg.add(
      base,
      coping,
      goldInlay,
      H.createContactShadowDecal(tracker, { w: ws.w + 0.65, d: 1.18, opacity: 0.38, shape: 'rect' })
    );
    group.add(wg);
  }

  for (let i = 0; i < ruinedColonnade.length; i++) {
    const rc = ruinedColonnade[i];
    const pg = new THREE.Group();
    pg.position.set(rc.x, 0, rc.z);

    const col = new THREE.Mesh(flutedColGeo, snowMarbleMat);
    col.scale.set(1, rc.hScale, 1);
    col.castShadow = true;
    col.receiveShadow = true;
    pg.add(col);

    if (rc.hasCapRing) {
      const ring = new THREE.Mesh(colGoldRingGeo, champagneGoldMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 1.56 * rc.hScale;
      pg.add(ring);

      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), meltingIcicleMat);
      finial.scale.set(0.85, 1.55, 0.85);
      finial.position.y = 1.88 * rc.hScale;
      pg.add(finial);
    }

    pg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.40 }));
    group.add(pg);
  }

  // 3. 赫兰守军残垣顶部 PBR 白石压顶线脚与精雕角柱（解积木化，不触碰铁盾/弩架/引火盆）
  const ruinCopings = [
    { x: -11.2, y: 1.52, z: -2.35, w: 2.46, d: 0.68, ry: 0.08 },
    { x: -8.95, y: 1.18, z: -2.50, w: 2.06, d: 0.64, ry: -0.14 },
    { x: -7.70, y: 0.86, z: -2.25, w: 1.24, d: 0.60, ry: 0.22 },
  ];
  for (let i = 0; i < ruinCopings.length; i++) {
    const c = ruinCopings[i];
    const slab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(c.w, 0.11, c.d)), snowMarbleMat);
    slab.position.set(c.x, c.y, c.z);
    slab.rotation.y = c.ry;
    slab.receiveShadow = true;
    group.add(slab);
  }

  // 4. 素雅银白与浅天蓝丝绸安魂仪典垂旗（H.createDrapedFabricBanner，柔和微风轻摆）
  const bannerSpecs = [
    // 左翼风神圣拱双侧银白/浅天蓝安魂仪典垂旗
    { x: -7.95, y: 3.65, z: -4.25, ry: 0.12, w: 0.72, h: 2.18, p: '#dcecff', a: '#e8c876', emblem: 'crystal' },
    { x: -4.45, y: 3.65, z: -4.25, ry: -0.08, w: 0.72, h: 2.18, p: '#93c5fd', a: '#f0d484', emblem: 'crystal' },
    // 中央低矮纪念柱廊间一对低垂素雅丝绸仪式旗（顶部 y = 1.98，绝不遮挡远谷）
    { x: -3.25, y: 1.96, z: -4.68, ry: 0.06, w: 0.52, h: 1.48, p: '#e8f3ff', a: '#e8c876', emblem: 'fleur' },
    { x: 4.95, y: 1.92, z: -4.58, ry: -0.10, w: 0.52, h: 1.48, p: '#bfdbfe', a: '#f0d484', emblem: 'crystal' },
    // 赫兰残垣西侧独立寒铁旗杆垂旗（纪念守军）
    { x: -12.35, y: 3.25, z: -2.25, ry: 0.24, w: 0.64, h: 1.88, p: '#7db4f0', a: '#f3d88c', emblem: 'crest', withPole: true },
    // 右翼老霁圣拱侧翼素白仪典垂旗
    { x: 15.95, y: 3.12, z: -3.12, ry: -0.22, w: 0.64, h: 1.86, p: '#e4f0ff', a: '#e8c876', emblem: 'crystal' },
  ];

  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.044, 3.55, 8));
  const poleBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 8));
  const poleTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.082, 0));

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    if (bs.withPole) {
      const pg = new THREE.Group();
      pg.position.set(bs.x, 0, bs.z);
      const pole = new THREE.Mesh(poleGeo, frostSteelMat);
      pole.position.y = 1.78;
      const base = new THREE.Mesh(poleBaseGeo, snowMarbleMat);
      base.position.y = 0.12;
      const tip = new THREE.Mesh(poleTipGeo, champagneGoldMat);
      tip.position.y = 3.62;
      pg.add(pole, base, tip, H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.36 }));
      group.add(pg);
    }

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.withPole ? bs.z + 0.12 : bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【R4】静谧安魂冰镜水池（4 处，高透银蓝倒影+细密水纹+脚步涟漪）与全场景接触阴影
   * ========================================================================== */

  const poolRimStoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.18, 0));
  const poolGlintGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  poolGlintGeo.rotateX(-Math.PI * 0.5);

  const mirrorPoolSpecs = [
    // ① 中央安魂圣池（位于诺曼底裂口与索尔希里奥多之间，hero / near / props 三机位核心镜面！）
    { x: 1.85, z: 0.72, rx: 2.02, rz: 1.06, col: 0xbce3ff, baseOp: 0.82, alwaysRipple: true, seed: 109 },
    // ② 西侧初晴天光反射池（位于默认出生点与风神圣拱前，映照白石画碑与雪峰）
    { x: -4.65, z: -0.55, rx: 1.65, rz: 0.88, col: 0xb4dcfb, baseOp: 0.78, alwaysRipple: true, seed: 211 },
    // ③ 圣剑融雪镜池（索尔希里奥多东南侧，承接白金剑光倒影）
    { x: 7.45, z: 1.12, rx: 1.72, rz: 0.90, col: 0xc8e7ff, baseOp: 0.80, alwaysRipple: true, seed: 317 },
    // ④ 东侧追忆静池（老霁崩口铁剑与古龙冰丘之间）
    { x: 12.15, z: -0.35, rx: 1.60, rz: 0.86, col: 0xb2d8f8, baseOp: 0.76, alwaysRipple: false, seed: 421 },
  ];

  for (let i = 0; i < mirrorPoolSpecs.length; i++) {
    const mp = mirrorPoolSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: mp.rx,
      radiusZ: mp.rz,
      color: mp.col,
      opacity: mp.baseOp,
      seed: mp.seed,
      ripples: true,
      alwaysRipple: mp.alwaysRipple,
      y: 0.034, // 精确高于 leyWeb (0.028)，零 Z-fighting
    });
    puddle.position.set(mp.x, 0, mp.z);
    group.add(puddle);

    // 池面柔和银蓝/暖金天光倒影泛光贴片（确保暗景下水镜依然晶莹通透）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: i === 0 || i === 2 ? 0xfff3d4 : 0xdbf0ff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glintMesh = new THREE.Mesh(poolGlintGeo, glintMat);
    glintMesh.scale.set(mp.rx * 0.92, 1, mp.rz * 0.86);
    glintMesh.position.set(mp.x, 0.039, mp.z);
    group.add(glintMesh);
    mirrorGlints.push({ mat: glintMat, phase: i * 1.6, baseOp: i === 0 ? 0.28 : 0.22 });

    // 水池北缘半环状低矮白石与融冰晶石镶边（不阻走路、不挡镜面）
    const rimCount = 7;
    for (let k = 0; k < rimCount; k++) {
      const ang = Math.PI * 1.12 + (k / (rimCount - 1)) * Math.PI * 0.76;
      const sx = mp.x + Math.cos(ang) * (mp.rx * 1.02);
      const sz = mp.z + Math.sin(ang) * (mp.rz * 1.02);
      const stone = new THREE.Mesh(poolRimStoneGeo, k % 2 === 0 ? snowMarbleMat : meltingIcicleMat);
      stone.position.set(sx, 0.055, sz);
      stone.scale.set(1.15 + (k % 3) * 0.22, 0.42, 0.85 + (k % 2) * 0.24);
      stone.rotation.set(0.12, ang, (k - 3) * 0.08);
      group.add(stone);
    }

    puddleEntries.push({
      puddle,
      x: mp.x,
      z: mp.z,
      rx: mp.rx,
      rz: mp.rz,
      baseOp: mp.baseOp,
      lastStepRipple: -10,
    });
  }

  // 全场景既有纪念石碑、冰晶柱、圣剑基座、古龙冰丘、残垣弩阵、矿口与前景浮冰接触阴影贴花（彻底去悬浮）
  function addShadow(x, z, w, d, opacity, shape = 'oval', y = 0.012) {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0d182b,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // (a) 核心地标底部接触阴影
  addShadow(-2.15, -2.15, 2.25, 1.55, 0.44, 'oval'); // 诺曼底半覆冰披风与铁盔丘
  addShadow(4.8, -1.1, 5.10, 4.40, 0.42, 'oval');    // 索尔希里奥多圣剑结晶雪台
  addShadow(9.2, -5.2, 8.80, 6.60, 0.44, 'oval');    // 古龙叙拉古蜕壳冰丘
  addShadow(-6.2, -3.7, 3.85, 2.95, 0.44, 'rect');   // 风神古碑星仪台阶
  addShadow(14.2, -1.1, 2.35, 1.95, 0.40, 'oval');   // 老霁崩口铁剑雪堆
  addShadow(14.95, -1.55, 1.55, 1.55, 0.42, 'oval'); // 右侧断晶柱
  // (b) 赫兰守军残垣、重盾、弩架与引火盆
  addShadow(-10.1, -2.35, 6.20, 1.85, 0.44, 'rect');
  addShadow(-9.65, -0.72, 1.38, 1.38, 0.44, 'oval'); // 火油引火盆
  addShadow(-10.65, -1.90, 1.25, 1.85, 0.38, 'rect'); // 左弩架
  addShadow(-8.52, -1.90, 1.25, 1.85, 0.38, 'rect');  // 右弩架
  // (c) 最左侧矿道木拱立柱
  addShadow(-18.85, -1.10, 1.25, 2.15, 0.44, 'rect');
  addShadow(-16.15, -1.85, 1.25, 2.15, 0.44, 'rect');
  // (d) 既有 6 组前景浮冰台
  [
    [-19.2, 3.6, 3.8, 2.5],
    [-13.5, 4.1, 3.1, 2.1],
    [-4.8, 4.3, 3.2, 2.0],
    [3.2, 4.4, 3.1, 2.0],
    [12.4, 4.1, 3.4, 2.2],
    [19.0, 3.5, 3.8, 2.5],
  ].forEach(([fx, fz, fw, fd]) => addShadow(fx, fz, fw, fd, 0.38, 'oval'));

  /* ==========================================================================
   * 【R7】漫谷飘散的暖金破冰光尘与冰青晨雾粒子（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustSpecs = [
    // 中央安魂冰镜水池与诺曼底裂口上空：暖金破冰光尘主光区
    {
      x: 1.2, y: 2.95, z: -0.65, rz: -0.14,
      opts: {
        count: 96, width: 10.6, height: 5.4, depth: 5.2,
        colors: [0xfde68a, 0xfff8e1, 0xf8fbff, 0xbae6fd],
        size: 22, opacity: 0.78, speed: 0.30, seed: 911,
      },
    },
    // 西侧风神圣拱与初晴镜池：银蓝晨光微尘
    {
      x: -5.8, y: 3.10, z: -1.85, rz: -0.18,
      opts: {
        count: 64, width: 7.4, height: 5.0, depth: 4.4,
        colors: [0xbae6fd, 0xf8fbff, 0xfde68a, 0x93c5fd],
        size: 20, opacity: 0.72, speed: 0.28, seed: 912,
      },
    },
    // 东侧索尔希里奥多圣剑与古龙融冰区：白金暖曦光尘
    {
      x: 8.2, y: 3.25, z: -1.45, rz: 0.14,
      opts: {
        count: 76, width: 9.2, height: 5.4, depth: 4.8,
        colors: [0xfde68a, 0xfffbeb, 0xbae6fd, 0xe0f2fe],
        size: 22, opacity: 0.76, speed: 0.32, seed: 913,
      },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    if (ds.rz) dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 动态实时更新循环 update(dt, elapsed, env)（零每帧对象分配）与完整释放
   * ========================================================================== */
  const cPoolDay = new THREE.Color(0xc8e7ff);
  const cPoolDusk = new THREE.Color(0xf8dcb8);
  const cPoolNight = new THREE.Color(0x96ccf8);
  const tmpPoolCol = new THREE.Color();

  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const sun = safeEnv.sunFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 融雪冰棱与早春嫩枝微风轻摆 + 融冰滴落水珠微闪
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.026;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.15) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.4;
    }

    for (let i = 0; i < fallingDroplets.length; i++) {
      const fd = fallingDroplets[i];
      const cyc = (elapsed * fd.speed + fd.phase) % 1.0;
      if (cyc < 0.38) {
        // 冰尖凝结水珠蓄光微颤
        const swell = cyc / 0.38;
        fd.mesh.position.set(fd.startX, fd.startY - swell * 0.05, fd.startZ);
        fd.mesh.scale.set(0.55 + swell * 0.55, 0.75 + swell * 0.95, 0.55 + swell * 0.55);
        fd.glintMat.opacity = 0.22 + swell * 0.52;
      } else {
        // 轻盈滴落微闪
        const fall = (cyc - 0.38) / 0.62;
        fd.mesh.position.set(fd.startX, fd.startY - 0.05 - fall * fall * 2.15, fd.startZ);
        const fade = Math.max(0.01, 1.0 - fall);
        fd.mesh.scale.set(0.75 * fade, 1.65 * fade, 0.75 * fade);
        fd.glintMat.opacity = 0.14 * fade;
      }
    }

    // 2. 素雅银白/天蓝安魂仪典垂旗随风舒展
    const bannerStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 3. 4 处静谧安魂冰镜水池：明亮银蓝倒影保底 + 脚步静谧涟漪 + 镜面天光微漾
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    tmpPoolCol.copy(cPoolDay);
    if (dusk > 0.01) tmpPoolCol.lerp(cPoolDusk, dusk * 0.42);
    if (night > 0.01) tmpPoolCol.lerp(cPoolNight, night * 0.55);

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        // 覆盖为更清澈明亮的银蓝冰镜色调，避免夜雪下发暗
        pe.puddle.material.color.copy(tmpPoolCol);
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.86 + rain * 0.22 + sun * 0.10));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.44) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 1.05) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    for (let i = 0; i < mirrorGlints.length; i++) {
      const mg = mirrorGlints[i];
      mg.mat.opacity = Math.min(
        0.52,
        mg.baseOp * (0.85 + 0.18 * Math.sin(elapsed * 1.4 + mg.phase) + sun * 0.22 + dusk * 0.18 + lightning * 0.45)
      );
    }

    // 4. 破冰光尘粒子与哥特拱光感同步
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    mirrorGlints.length = 0;
    fallingDroplets.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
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
 * js/world3d/layers/requiem_basin/props.js
 * 终章 · 安魂之地（requiem_basin）— 英雄级细致物品景、破冰生机微细节与终章温情微交互层（R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 全部 CanvasTexture 含安全 document 检查、update 热循环零每帧 GC、dispose() 100% 释放与复原。
 *
 * 核心分层内容：
 *   - 可逆替换原场景火油引火盆 3 枚硬圆锥火焰为柔和多层流体暖金长明焰（dispose 100% 复原）
 *   - R5 三组终章英雄级细致物品景：
 *       1) 4 处雪中白花簇与精雕白石融冰花坛（雪白冬花 + 初青嫩芽 + 3D 垂铃白花）
 *       2) 4 盏雪瓷淡金雕花安魂长明灯柱（withLight: false）+ 雪瓷清茶悼念茶席与翻开雪国手札
 *       3) 破冰终章圣像纪念画碑小亭（H.createOrnateFramePainting 晨曦雪谷画作 + 手刻白石安魂诗碑）
 *   - R6 次级破冰生机：破雪白花嫩草簇、散落纯白落瓣、透亮融冰碎晶、晨风微掀手札纸页、祈愿丝带石堆
 *   - R7 暖金破冰光尘、茶汽、烛火呼吸、丝带微摆（零每帧 GC）
 *   - R8 2 处原著终章克制温情 [E] 微交互（严避原场景 2 出口 / 5 交互 / 1 NPC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 绘制手刻雪瓷白石安魂诗碑 CanvasTexture（含安全 document 检查，由 tracker.tex 管理）
 */
function createRequiemVerseTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润雪瓷白大理石底面
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f6fafe');
  bg.addColorStop(0.55, '#ebf3fc');
  bg.addColorStop(1, '#dce9f7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 极淡大理石自然冰纹
  ctx.strokeStyle = 'rgba(148, 178, 214, 0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(20 + i * 55, 16);
    ctx.bezierCurveTo(60 + i * 42, 180, 140 + i * 24, 320, 350 - i * 32, 496);
    ctx.stroke();
  }

  // 香槟金双层哥特碑框与浅天蓝内线
  ctx.strokeStyle = '#d9b55c';
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 16, 352, 480);
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.36)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(26, 26, 332, 460);

  // 顶部银蓝与暖金破晓八芒星雪晶徽记
  const cx = 192;
  const cy = 94;
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
  halo.addColorStop(0, 'rgba(253, 230, 138, 0.55)');
  halo.addColorStop(0.6, 'rgba(186, 230, 253, 0.32)');
  halo.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#c9a145';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 40 : 24;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // 手刻碑文标题与克制终章铭句
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1e3a6d';
  ctx.font = 'bold 24px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('安 魂 铭 碑', 192, 162);

  ctx.fillStyle = '#6480a8';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('— SOL-HELIODOR · THAW OF HELA —', 192, 188);

  ctx.strokeStyle = 'rgba(201, 161, 69, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, 210);
  ctx.lineTo(320, 210);
  ctx.stroke();

  const verses = [
    '风雪已歇于群山之北，',
    '长夜尽处，冰镜初明。',
    '谨以温茶一盏、冬花一束，',
    '致曾钉枪守土的诸位姓名。',
    '愿寒渊静默，故人安眠，',
    '来日晴雪，归途犹暖。',
  ];
  ctx.fillStyle = '#2d4468';
  ctx.font = '18px "Microsoft YaHei", "PingFang SC", serif';
  for (let i = 0; i < verses.length; i++) {
    ctx.fillText(verses[i], 192, 248 + i * 32);
  }

  // 底部极细白花枝线描与北境历铭落款
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(96, 444);
  ctx.lineTo(288, 444);
  ctx.stroke();

  ctx.fillStyle = '#5a769e';
  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('赫兰北境 · 初晴晨记', 192, 468);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建柔和多层流体长明暖金火苗（可逆替代原场景硬圆锥引火盆火焰，零新增 PointLight）
 */
function createSoftBrazierFlame(THREE, tracker, glowDiscTex) {
  const g = new THREE.Group();
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uStrength: { value: 0.25 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 5.6 + uv.y * 5.2) * 0.065 * uv.y * (0.4 + uStrength * 0.8);
        p.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
        float wobble = sin(p.y * 7.5 - uTime * 8.2) * 0.16 * p.y;
        float width = mix(0.68, 0.04, pow(p.y, 0.78));
        float dist = abs(p.x - wobble) / max(0.05, width);
        float body = smoothstep(1.0, 0.15, dist) * smoothstep(0.0, 0.14, p.y) * smoothstep(1.0, 0.55, p.y);
        float core = exp(-dist * dist * 4.5) * smoothstep(0.68, 0.05, p.y);

        vec3 outerCol = vec3(0.98, 0.56, 0.18);
        vec3 midCol = vec3(1.0, 0.82, 0.42);
        vec3 coreCol = vec3(1.0, 0.97, 0.86);
        vec3 col = mix(outerCol, midCol, clamp(body * 1.1, 0.0, 1.0));
        col = mix(col, coreCol, clamp(core * 0.9, 0.0, 1.0));

        float alpha = clamp((body * 0.76 + core * 0.55) * uStrength, 0.0, 0.94);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const planeGeo = tracker.geo(new THREE.PlaneGeometry(0.62, 0.88, 6, 10));
  planeGeo.translate(0, 0.44, 0);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(planeGeo, mat);
    m.rotation.y = (i / 3) * Math.PI;
    g.add(m);
  }

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffd27d,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 0.28;
  halo.scale.set(1.45, 1.45, 1);
  g.add(halo);

  return { group: g, mat, haloMat };
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'requiem_basin_props_layer';

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零原生定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 引用共享 PBR 凹凸与粗糙度贴图（严禁将 worldTex 贴图塞入 tracker.tex()！）
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const glowDiscTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 明亮雪瓷、大理石、香槟金与融冰共用精制材质
  const snowPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf6faff,
    emissive: new THREE.Color(0x27426b),
    emissiveIntensity: 0.22,
    bumpMap: marbleBump,
    bumpScale: 0.014,
    roughnessMap: marbleRough,
    roughness: 0.26,
    metalness: 0.05,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  }));

  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6effa,
    emissive: new THREE.Color(0x223b62),
    emissiveIntensity: 0.22,
    bumpMap: ashlarBump,
    bumpScale: 0.020,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xefd07c,
    emissive: new THREE.Color(0x6e5218),
    emissiveIntensity: 0.24,
    roughness: 0.24,
    metalness: 0.88,
  }));

  const iceSlateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x567aa8,
    emissive: new THREE.Color(0x1e3a68),
    emissiveIntensity: 0.26,
    roughness: 0.44,
    metalness: 0.22,
  }));

  const clearIceRimMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdaf3ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  const whiteFlowerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.30,
    roughness: 0.34,
    metalness: 0.02,
  }));

  const springStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: new THREE.Color(0x166534),
    emissiveIntensity: 0.26,
    roughness: 0.54,
    metalness: 0.02,
  }));

  const goldStamenMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfef08a,
  }));

  const darkSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b485c,
    roughness: 0.90,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const prayerRibbons = [];
  const snowbellGroups = [];

  /* ==========================================================================
   * 【1080p 审图纠偏】可逆替换原场景火油引火盆 3 枚粗糙硬圆锥火焰为柔和流体暖金焰
   * （仅记录 prevVisible 于 dispose() 100% 复原，绝不触碰任何出口/交互/NPC）
   * ========================================================================== */
  const restoredCones = [];
  let brazierLightRef = null;
  if (built && built.group && Array.isArray(built.group.children)) {
    for (let i = 0; i < built.group.children.length; i++) {
      const child = built.group.children[i];
      if (
        child &&
        child.isGroup &&
        child.position &&
        Math.abs(child.position.x - (-9.8)) < 0.2 &&
        Math.abs(child.position.z - (-1.8)) < 0.2 &&
        Array.isArray(child.children)
      ) {
        for (let k = 0; k < child.children.length; k++) {
          const sub = child.children[k];
          if (
            sub &&
            sub.isGroup &&
            sub.position &&
            Math.abs(sub.position.x - 0.15) < 0.15 &&
            Math.abs(sub.position.z - 1.08) < 0.15 &&
            Array.isArray(sub.children)
          ) {
            for (let m = 0; m < sub.children.length; m++) {
              const item = sub.children[m];
              if (item && item.isPointLight) {
                brazierLightRef = item;
              } else if (
                item &&
                item.isMesh &&
                item.geometry &&
                item.geometry.type === 'ConeGeometry' &&
                item.material &&
                item.material.type === 'MeshBasicMaterial'
              ) {
                restoredCones.push({ obj: item, prevVisible: item.visible });
                item.visible = false;
              }
            }
          }
        }
      }
    }
  }

  const softBrazierFlame = createSoftBrazierFlame(THREE, tracker, glowDiscTex);
  softBrazierFlame.group.position.set(-9.65, 0.56, -0.72);
  group.add(softBrazierFlame.group);

  /* ==========================================================================
   * 【R5 · 英雄小景 1】雪中白花簇与精雕白石融冰花坛（4 处破雪白冬花与早春白铃）
   * ========================================================================== */
  const basinProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.38, 0.08),
    new THREE.Vector2(0.56, 0.22),
    new THREE.Vector2(0.62, 0.34),
    new THREE.Vector2(0.57, 0.36),
    new THREE.Vector2(0.48, 0.24),
    new THREE.Vector2(0.002, 0.24),
  ];
  const basinGeo = tracker.geo(new THREE.LatheGeometry(basinProfile, 12));
  const basinGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.60, 0.016, 8, 24));
  const basinSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.50, 0.44, 0.06, 12));
  const iceShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const bellPetalGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.095, 6, 1, true));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));

  function buildSnowbellSprig(height, leanAngle, rotY) {
    const sg = new THREE.Group();
    sg.rotation.y = rotY;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.32, height * 0.65, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.72, height, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.92, height * 0.88, 0),
    ]);
    const stem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.009, 5, false)),
      springStemMat
    );
    const tip = stemCurve.getPoint(1);
    const bell = new THREE.Mesh(bellPetalGeo, whiteFlowerMat);
    bell.position.set(tip.x, tip.y - 0.03, tip.z);
    bell.rotation.z = leanAngle * 0.35;
    const stamen = new THREE.Mesh(stamenGeo, goldStamenMat);
    stamen.position.set(tip.x, tip.y - 0.065, tip.z);
    sg.add(stem, bell, stamen);
    return sg;
  }

  function buildWhiteBlossomIcePlanter({ x, z, scale = 1.0, seed = 101 }) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);

    const basin = new THREE.Mesh(basinGeo, snowPorcelainMat);
    basin.castShadow = true;
    basin.receiveShadow = true;

    const goldRim = new THREE.Mesh(basinGoldRimGeo, champagneGoldMat);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.34;

    const soil = new THREE.Mesh(basinSoilGeo, darkSoilMat);
    soil.position.y = 0.27;

    pg.add(
      basin,
      goldRim,
      soil,
      H.createContactShadowDecal(tracker, { w: 1.56, d: 1.56, opacity: 0.42 })
    );

    // 盆沿透亮融冰边沿晶块
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed * 0.2;
      const shard = new THREE.Mesh(iceShardGeo, clearIceRimMat);
      shard.position.set(Math.cos(a) * 0.55, 0.31, Math.sin(a) * 0.55);
      shard.scale.set(1.2, 0.52, 0.72);
      shard.rotation.set(0.25, a, -0.35);
      pg.add(shard);
    }

    // 破雪盛放的纯白冬花主簇 + 初青嫩枝
    const whiteCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 1.08,
      height: 0.62,
      depth: 1.08,
      layers: 7,
      color: 0xf8fdff,
      seed,
      swayAmp: 0.042,
      withShadow: false,
    });
    whiteCluster.position.y = 0.28;

    const greenShoots = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'ivy',
      width: 0.86,
      height: 0.46,
      depth: 0.86,
      layers: 5,
      color: 0xd1fae5,
      seed: seed + 13,
      swayAmp: 0.038,
      withShadow: false,
    });
    greenShoots.position.y = 0.27;

    // 5 枝精雕 3D 早春白铃雪滴花探出花坛
    const bellHolder = new THREE.Group();
    bellHolder.position.y = 0.28;
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + seed * 0.3;
      const sprig = buildSnowbellSprig(0.42 + (b % 3) * 0.09, 0.42 + (b % 2) * 0.14, ang);
      sprig.position.set(Math.cos(ang) * 0.16, 0, Math.sin(ang) * 0.16);
      bellHolder.add(sprig);
    }
    snowbellGroups.push({ group: bellHolder, phase: seed * 0.43 });

    pg.add(whiteCluster, greenShoots, bellHolder);
    foliageItems.push(whiteCluster, greenShoots);
    group.add(pg);
  }

  // 4 处白石融冰白花坛（严避所有裂口、圣剑基座与出口，均衡勾勒安魂盆地节奏）
  buildWhiteBlossomIcePlanter({ x: 2.25, z: -2.25, scale: 1.04, seed: 201 });
  buildWhiteBlossomIcePlanter({ x: -0.55, z: 2.15, scale: 0.90, seed: 202 });
  buildWhiteBlossomIcePlanter({ x: 6.95, z: -2.22, scale: 0.98, seed: 203 });
  buildWhiteBlossomIcePlanter({ x: 12.65, z: 1.72, scale: 0.94, seed: 204 });

  /* ==========================================================================
   * 【R5 · 英雄小景 2A】4 盏雪瓷淡金雕花安魂长明灯柱（withLight: false 守住 PointLight 预算）
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: -5.45, z: -2.62, style: 'curved', height: 2.85, ry: 0.14, tag: 'pavilion' },
    { x: 1.92, z: -2.62, style: 'curved', height: 2.85, ry: Math.PI - 0.14, tag: 'mirror' },
    { x: -13.35, z: -2.25, style: 'standing', height: 3.15, ry: 0.0, tag: 'west' },
    { x: 11.85, z: -2.22, style: 'standing', height: 3.15, ry: 0.0, tag: 'east' },
  ];

  const carvedLanterns = [];
  const lanternPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.40, 0.22, 8));
  const lanternPoolGeo = tracker.geo(new THREE.CircleGeometry(1.48, 24));
  lanternPoolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < carvedLanternSpecs.length; i++) {
    const spec = carvedLanternSpecs[i];
    const plinth = new THREE.Mesh(lanternPlinthGeo, snowPorcelainMat);
    plinth.position.set(spec.x, 0.11, spec.z);
    plinth.receiveShadow = true;
    const plinthShadow = H.createContactShadowDecal(tracker, { w: 1.18, d: 1.18, opacity: 0.42 });
    plinthShadow.position.set(spec.x, 0.011, spec.z);
    group.add(plinth, plinthShadow);

    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xfde68a,
      ironColor: 0x4b6284, // 霜银冷钢配香槟金饰环，契合雪瓷圣地
      goldTrim: true,
      withLight: false,
      withShadow: false, // 接地阴影由下方贴地石座统一承载，避免随石座抬高悬空
      scale: 1.0,
    });
    post.position.set(spec.x, 0.20, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 地面暖金柔和光晕反光碟（零 PointLight 营造温柔长明灯氛围）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xfde68a,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(lanternPoolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.58 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.58 : 0;
    pool.position.set(spec.x + ox, 0.016, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: i * 1.52, tag: spec.tag });
  }

  /* ==========================================================================
   * 【R5 · 英雄小景 2B】素雅雪瓷祭茶席、悼念白花瓶与独立白石手札矮几（x: -2.65 ~ -1.85, z: 1.66 ~ 1.88）
   * 位于默认出生点 (-4.0, 1.05) 右前方与 props 机位清晰视野内，全件高度 <= 0.78m 绝不挡后景
   * ========================================================================== */
  const teaAltarGroup = new THREE.Group();
  teaAltarGroup.name = 'requiem_tea_altar';
  group.add(teaAltarGroup);

  const stoneTableGroup = new THREE.Group();
  stoneTableGroup.position.set(-2.65, 0, 1.86);
  const tableProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.07),
    new THREE.Vector2(0.14, 0.16),
    new THREE.Vector2(0.095, 0.28),
    new THREE.Vector2(0.115, 0.46),
    new THREE.Vector2(0.088, 0.62),
    new THREE.Vector2(0.18, 0.70),
    new THREE.Vector2(0.002, 0.71),
  ];
  const tablePedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(tableProfile, 16)), snowPorcelainMat);
  tablePedestal.castShadow = true;
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.58, 0.55, 0.055, 24)), snowPorcelainMat);
  tableTop.position.y = 0.73;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.575, 0.012, 8, 28)), champagneGoldMat);
  tableGoldRim.rotation.x = Math.PI * 0.5;
  tableGoldRim.position.y = 0.742;

  stoneTableGroup.add(
    tablePedestal,
    tableTop,
    tableGoldRim,
    H.createContactShadowDecal(tracker, { w: 1.56, d: 1.56, opacity: 0.44 })
  );
  teaAltarGroup.add(stoneTableGroup);

  // 素雅白金配色雪瓷清茶（居中稳放于雪瓷圆桌，两盏清茶：一盏敬故人，一盏伴晨曦）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.88,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fcff,
    goldColor: 0xefd07c,
    accentBlue: 0x3b82f6,
  });
  teaService.position.set(-2.68, 0.76, 1.88);
  teaService.rotation.y = 0.32;
  teaAltarGroup.add(teaService);

  // 桌缘雪瓷悼念小白花瓶与一束破雪白花（距桌心 0.40m，与茶盏零重叠）
  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(-2.36, 0.76, 1.56);
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.082, 0.08),
    new THREE.Vector2(0.064, 0.16),
    new THREE.Vector2(0.042, 0.21),
    new THREE.Vector2(0.056, 0.24),
  ];
  const vaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 14)), snowPorcelainMat);
  const vaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.006, 6, 16)), champagneGoldMat);
  vaseRing.rotation.x = Math.PI * 0.5;
  vaseRing.position.y = 0.14;
  vaseGroup.add(vaseMesh, vaseRing);
  for (let i = 0; i < 4; i++) {
    const sprig = buildSnowbellSprig(0.24 + (i % 2) * 0.06, 0.45, (i / 4) * Math.PI * 2 + 0.4);
    sprig.position.y = 0.20;
    vaseGroup.add(sprig);
  }
  teaAltarGroup.add(vaseGroup);
  snowbellGroups.push({ group: vaseGroup, phase: 3.14 });

  // 祭茶席东侧精雕白石手札矮几 + 翻开的雪国追忆手札（独立台面彻底杜绝悬边与穿模）
  const journalStandGroup = new THREE.Group();
  journalStandGroup.position.set(-1.82, 0, 1.66);
  journalStandGroup.rotation.y = -0.22;
  const jStandBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.52, 0.54)), carvedMarbleMat);
  jStandBody.position.y = 0.26;
  jStandBody.castShadow = true;
  jStandBody.receiveShadow = true;
  const jStandTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.055, 0.62)), snowPorcelainMat);
  jStandTop.position.y = 0.545;
  jStandTop.receiveShadow = true;
  const jStandTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.79, 0.025, 0.57)), champagneGoldMat);
  jStandTrim.position.y = 0.48;
  journalStandGroup.add(
    jStandBody,
    jStandTop,
    jStandTrim,
    H.createContactShadowDecal(tracker, { w: 1.04, d: 0.84, opacity: 0.42, shape: 'rect' })
  );
  teaAltarGroup.add(journalStandGroup);

  const memorialJournal = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.72,
    seed: 91,
    withShadow: true,
  });
  memorialJournal.position.set(-1.96, 0.576, 1.66);
  memorialJournal.rotation.y = -0.22;
  teaAltarGroup.add(memorialJournal);

  // 茶席西侧低矮雕花白石安魂长凳（高 0.48m，供旅人歇脚望晨曦）
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-3.75, 0, 2.08);
  benchGroup.rotation.y = 0.26;
  const benchTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.09, 0.46)), snowPorcelainMat);
  benchTop.position.y = 0.46;
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;
  const benchTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.025, 0.48)), champagneGoldMat);
  benchTrim.position.y = 0.42;
  const benchLegGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.42, 0.38));
  [-0.50, 0.50].forEach((lx) => {
    const leg = new THREE.Mesh(benchLegGeo, carvedMarbleMat);
    leg.position.set(lx, 0.21, 0);
    leg.castShadow = true;
    benchGroup.add(leg);
  });
  benchGroup.add(
    benchTop,
    benchTrim,
    H.createContactShadowDecal(tracker, { w: 1.72, d: 0.78, opacity: 0.40, shape: 'rect' })
  );
  teaAltarGroup.add(benchGroup);

  /* ==========================================================================
   * 【R5 · 英雄小景 3】破冰终章圣像纪念画碑白石小亭（x: -4.15, z: -2.42）
   * 位于西侧镜池后方，总高 2.38m 优雅精巧，绝不遮挡远方雪谷破冰霞光！
   * 左嵌 H.createOrnateFramePainting 晨曦雪谷画作，右嵌手刻白石安魂诗碑。
   * ========================================================================== */
  const pavilionGroup = new THREE.Group();
  pavilionGroup.name = 'requiem_memorial_pavilion';
  pavilionGroup.position.set(-4.15, 0, -2.42);
  pavilionGroup.rotation.y = 0.20;
  group.add(pavilionGroup);

  pavilionGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.52, d: 1.24, opacity: 0.44, shape: 'rect' })
  );

  // 阶梯大理石台基 + 车床旋削雪瓷白石立柱
  const pavBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.28, 0.20, 0.62)), carvedMarbleMat);
  pavBase.position.y = 0.10;
  pavBase.receiveShadow = true;
  const pavStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.10, 0.52)), snowPorcelainMat);
  pavStep.position.y = 0.24;
  pavilionGroup.add(pavBase, pavStep);

  const pavColProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.08, 0.14),
    new THREE.Vector2(0.068, 1.72),
    new THREE.Vector2(0.095, 1.84),
    new THREE.Vector2(0.11, 1.92),
  ];
  const pavColGeo = tracker.geo(new THREE.LatheGeometry(pavColProfile, 12));
  [-1.00, 1.00].forEach((cx) => {
    const col = new THREE.Mesh(pavColGeo, snowPorcelainMat);
    col.position.set(cx, 0.26, 0);
    col.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.013, 6, 16)), champagneGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(cx, 2.06, 0);
    pavilionGroup.add(col, collar);
  });

  // 雕花雪瓷背板与冰蓝双坡小亭檐（总高 2.38m）
  const pavBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 1.22, 0.085)), carvedMarbleMat);
  pavBack.position.set(0, 1.34, 0);
  pavBack.castShadow = true;
  pavBack.receiveShadow = true;
  const pavLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.08, 0.22)), snowPorcelainMat);
  pavLedge.position.set(0, 0.72, 0.05);
  const pavBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.09, 0.22)), snowPorcelainMat);
  pavBeam.position.set(0, 2.02, 0);
  pavilionGroup.add(pavBack, pavLedge, pavBeam);

  const roofFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.07, 0.50)), iceSlateRoofMat);
  roofFront.position.set(0, 2.24, 0.17);
  roofFront.rotation.x = 0.44;
  roofFront.castShadow = true;
  const roofBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.07, 0.48)), iceSlateRoofMat);
  roofBack.position.set(0, 2.24, -0.16);
  roofBack.rotation.x = -0.44;
  const roofRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.06, 0.08)), champagneGoldMat);
  roofRidge.position.set(0, 2.36, 0.01);
  const roofFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), champagneGoldMat);
  roofFinial.position.set(0, 2.48, 0.01);
  pavilionGroup.add(roofFront, roofBack, roofRidge, roofFinial);

  // 左半展板：H.createOrnateFramePainting 银蓝晨曦雪谷放晴画作（withPointLight: false）
  const dawnPainting = H.createOrnateFramePainting(tracker, {
    width: 1.04,
    height: 0.88,
    frameWidth: 0.082,
    subject: 'alpine',
    seed: 9,
    frameColor: 0xefd07c,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  dawnPainting.position.set(-0.36, 1.34, 0.055);
  pavilionGroup.add(dawnPainting);

  // 右半展板：CanvasTexture 手刻白石安魂诗碑（无 DOM 环境安全降级为洁白碑面）
  const verseTex = createRequiemVerseTex(THREE, tracker);
  const steleFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.92, 0.042)), champagneGoldMat);
  steleFrame.position.set(0.56, 1.34, 0.058);
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: verseTex,
    color: 0xffffff,
    emissive: new THREE.Color(0x28436b),
    emissiveIntensity: 0.22,
    roughness: 0.54,
    metalness: 0.05,
  }));
  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.65, 0.85)), steleFaceMat);
  steleFace.position.set(0.56, 1.34, 0.082);
  pavilionGroup.add(steleFrame, steleFace);

  // 画碑前低矮雪瓷白花槽
  const pavPlanter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.24, 0.32)), carvedMarbleMat);
  pavPlanter.position.set(0, 0.12, 0.34);
  const pavFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.36,
    height: 0.46,
    depth: 0.36,
    layers: 6,
    color: 0xf8fdff,
    seed: 309,
    swayAmp: 0.038,
    withShadow: false,
  });
  pavFlowers.position.set(0, 0.24, 0.34);
  pavilionGroup.add(pavPlanter, pavFlowers);
  foliageItems.push(pavFlowers);

  /* ==========================================================================
   * 【R6】次级微细节与破冰生机
   *   - 初雪消融处冒头的白花与嫩绿草叶
   *   - 石径边散落的纯白落瓣、透亮小冰晶、被晨风轻掀的手札纸页
   *   - 4 处迷你白石安魂祈愿石堆与晨风轻扬的银蓝祈愿丝带
   * ========================================================================== */

  // 1. 破雪而出的低矮白花与初青嫩草簇（点缀水镜边缘、圣剑外沿与风神石阶）
  const sproutSpots = [
    { x: 0.22, z: 1.15, style: 'frostBloom', color: 0xf8fdff, w: 0.88, h: 0.40, seed: 401 },
    { x: 3.45, z: 1.25, style: 'ivy', color: 0xcffce0, w: 0.78, h: 0.34, seed: 402 },
    { x: -5.65, z: -1.12, style: 'frostBloom', color: 0xf4fbff, w: 0.84, h: 0.38, seed: 403 },
    { x: -5.25, z: -1.35, style: 'ivy', color: 0xd1fae5, w: 0.68, h: 0.32, seed: 404 },
    { x: 6.22, z: 1.52, style: 'frostBloom', color: 0xf8fdff, w: 0.86, h: 0.40, seed: 405 },
    { x: 8.85, z: 1.38, style: 'ivy', color: 0xcffce0, w: 0.74, h: 0.34, seed: 406 },
    { x: 13.45, z: -0.65, style: 'frostBloom', color: 0xf6fbff, w: 0.82, h: 0.38, seed: 407 },
  ];
  for (let i = 0; i < sproutSpots.length; i++) {
    const sp = sproutSpots[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: sp.style,
      width: sp.w,
      height: sp.h,
      depth: sp.w * 0.88,
      layers: 5,
      color: sp.color,
      seed: sp.seed,
      swayAmp: 0.04,
      withShadow: false,
    });
    cl.position.set(sp.x, 0.0, sp.z);
    group.add(cl);
    foliageItems.push(cl);
  }

  // 2. 地面自然散落微细节（H.createGroundScatterCluster：纯白落瓣、融冰碎晶、微掀手札页、残雪块）
  const scatterSpecs = [
    // 纯白落瓣：环绕中央镜池、祭茶席、圣剑外沿与老霁剑旁
    { x: 1.85, z: 1.55, opts: { type: 'petals', count: 24, width: 3.8, depth: 1.5, scale: 0.96, color: 0xf8fcff, y: 0.036, seed: 501 } },
    { x: -2.45, z: 1.55, opts: { type: 'petals', count: 22, radius: 1.85, scale: 0.94, color: 0xf4fbff, y: 0.036, seed: 502 } },
    { x: 5.85, z: 0.85, opts: { type: 'petals', count: 20, radius: 2.2, scale: 0.92, color: 0xfffdf5, y: 0.036, seed: 503 } },
    { x: 13.45, z: 0.92, opts: { type: 'petals', count: 16, radius: 1.75, scale: 0.90, color: 0xf4fbff, y: 0.036, seed: 504 } },
    // 透亮融冰小冰晶石子：沿步道南北融雪边自然铺陈
    { x: -6.5, z: -2.18, opts: { type: 'pebbles', count: 24, width: 9.5, depth: 0.65, scale: 0.78, color: 0xbde0fe, seed: 601 } },
    { x: 5.5, z: 2.28, opts: { type: 'pebbles', count: 26, width: 12.0, depth: 0.58, scale: 0.76, color: 0xc8e7ff, seed: 602 } },
    // 晨风轻掀的追忆手札纸页：茶席与纪念画碑干燥石边
    { x: -2.15, z: 1.38, opts: { type: 'papers', count: 5, radius: 0.95, scale: 0.84, color: 0x3b82f6, y: 0.037, seed: 701 } },
    { x: -3.55, z: -1.78, opts: { type: 'papers', count: 5, radius: 0.88, scale: 0.82, color: 0x60a5fa, y: 0.037, seed: 702 } },
    // 步道边缘零星柔软融雪积块
    { x: -12.5, z: 2.12, opts: { type: 'snow', count: 10, width: 5.2, depth: 0.85, scale: 0.62, color: 0xf0f8ff, seed: 801 } },
    { x: 10.6, z: 2.08, opts: { type: 'snow', count: 10, width: 4.8, depth: 0.85, scale: 0.62, color: 0xf0f8ff, seed: 802 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // 3. 4 处迷你白石祈愿石堆与晨风轻拂的银蓝/雪白祈愿丝带
  const cairnStoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.14, 1));
  const ribbonMatBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.28,
    roughness: 0.52,
    side: THREE.DoubleSide,
  }));
  const ribbonMatWhite = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fdff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.26,
    roughness: 0.50,
    side: THREE.DoubleSide,
  }));

  const cairnSpecs = [
    { x: 3.42, z: 0.48, ry: -0.35, blue: true, phase: 0.4 },
    { x: -3.28, z: -0.95, ry: 0.42, blue: false, phase: 1.7 },
    { x: 8.65, z: 0.85, ry: -0.22, blue: true, phase: 3.0 },
    { x: 13.38, z: -0.28, ry: -0.50, blue: false, phase: 4.3 },
  ];

  for (let i = 0; i < cairnSpecs.length; i++) {
    const cs = cairnSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.ry;

    // 3 枚叠放圆润雪白鹅卵祈愿石
    for (let s = 0; s < 3; s++) {
      const st = new THREE.Mesh(cairnStoneGeo, s === 1 ? carvedMarbleMat : snowPorcelainMat);
      const rSc = 1.15 - s * 0.26;
      st.scale.set(rSc * 1.15, 0.52, rSc);
      st.position.set((s - 1) * 0.02, 0.06 + s * 0.11, 0);
      cg.add(st);
    }

    // 细长冰银立签与迎风轻扬丝带
    const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.015, 0.68, 6)), champagneGoldMat);
    stake.position.set(0.02, 0.36, 0);
    cg.add(stake);

    const ribGeo = tracker.geo(new THREE.PlaneGeometry(0.52, 0.085, 8, 1));
    ribGeo.translate(0.26, 0, 0);
    const ribPos = ribGeo.attributes.position;
    const ribRestZ = new Float32Array(ribPos.count);
    for (let v = 0; v < ribPos.count; v++) ribRestZ[v] = ribPos.getZ(v);

    const ribbon = new THREE.Mesh(ribGeo, cs.blue ? ribbonMatBlue : ribbonMatWhite);
    ribbon.position.set(0.02, 0.62, 0);
    cg.add(ribbon, H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.32 }));
    group.add(cg);

    prayerRibbons.push({ geo: ribGeo, restZ: ribRestZ, phase: cs.phase });
  }

  /* ==========================================================================
   * 【R7】小景局部暖金光尘（环绕祭茶席与纪念画碑轻盈上升）
   * ========================================================================== */
  const altarMotes = H.createSunbeamDustMotes(tracker, {
    count: 54,
    width: 5.4,
    height: 3.6,
    depth: 4.8,
    colors: [0xfde68a, 0xfffbeb, 0xf8fbff, 0xbae6fd],
    size: 19,
    opacity: 0.72,
    speed: 0.26,
    seed: 977,
  });
  altarMotes.position.set(-3.15, 1.85, -0.15);
  group.add(altarMotes);

  /* ==========================================================================
   * 【R8】新增 2 处原著终章「破冰终章·告别与新生」克制温情 [E] 微交互
   *   1) requiem_mirror_sky      @ (1.85, 1.52)   r = 1.55（中央安魂冰镜水池南缘）
   *   2) requiem_blossom_journal @ (-3.25, 1.38)  r = 1.55（祭茶席、安魂白花与追忆手札旁）
   *   均严格落在 walkBounds(x∈[-18.5,18.5], z∈[-2.5,2.6])内，
   *   与既有 2 出口、5 交互、1 NPC 间距均 > 2.7m，零冲突。
   * ========================================================================== */
  const fxState = {
    mirrorBurstTimer: 0,
    mirrorBurstTotal: 4.2,
    mirrorDialogIdx: 0,

    journalBurstTimer: 0,
    journalBurstTotal: 4.4,
    journalDialogIdx: 0,
  };

  const mirrorSkyLines = [
    '融雪汇成的浅池意外地平，连高空散开的淡金色云边都倒映得很清楚。冰面下还沉着几片细碎的雪壳，被风推得轻轻碰在一起，发出一声极轻的脆响。',
    '伸手拂过水面，凉意比先前淡了不少。刚才还让人喘不过气的凛风停了，山谷里安静得能听见远处冰棱融化、一滴一滴落进雪堆里的声音。',
    '水镜里映出的天色是干净的银蓝色。……等回到赫兰城，大概该先去买几条厚实些的披肩，再把艾诺和大家约出来，安安稳稳喝上一壶热茶。',
    '涟漪一圈圈荡到雪岸边就散了。漫长的冬天好像真的在不知不觉间退到了山脊后面，脚边湿润的碎石缝里，已经能闻到一点泥土和融雪混在一起的味道。',
  ];

  const blossomJournalLines = [
    '融冰沿边冒出了一簇细小的纯白冬花，花瓣上还挂着半化未化的晨露。石桌上的两只雪瓷茶杯里，清茶尚带余温，其中一只安静地朝向盆地深处。',
    '摊开的雪国手札用铜书签压住了被风掀起的纸页，墨迹很淡，只记着几段北境的日期与守军轮值的名字。……纸角沾了一点早已干透的雪水痕迹。',
    '指尖轻轻碰过花萼，几片素白花瓣被晨风带起，慢慢飘向远处的冰崖。不远处的石碑上刻着几行浅字，没有华丽的辞藻，只祝愿留在这里的人都能安稳睡去。',
    '暖金色的光尘在白花和茶盏之间缓缓浮起。把没合上的手札替主人理平压好后，忽然觉得往后的路，大概真的可以像从前想的那样，走得慢一点、悠闲一点了。',
  ];

  function addPropInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.60, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push(mk);
  }
  addPropInteractMarker(1.85, 1.52, 0xbae6fd);
  addPropInteractMarker(-3.25, 1.38, 0xfde68a);

  const interactables = [
    {
      id: 'requiem_mirror_sky',
      label: '驻足凝视冰镜水池中初晴的天光',
      prompt: '按 [E] 驻足凝视冰镜水池中初晴的天光',
      x: 1.85,
      z: 1.52,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.mirrorBurstTimer = fxState.mirrorBurstTotal;
        playSfx('water');
        scheduleEvent(0.28, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.2, x: 1.85, y: 1.25, z: 0.72 });

        const msg = mirrorSkyLines[fxState.mirrorDialogIdx % mirrorSkyLines.length];
        fxState.mirrorDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'requiem_blossom_journal',
      label: '轻触破雪盛放的安魂白花与手札',
      prompt: '按 [E] 轻触破雪盛放的安魂白花 · 翻看雪国手札',
      x: -3.25,
      z: 1.38,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.journalBurstTimer = fxState.journalBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.0, x: -2.55, y: 1.45, z: 1.85 });

        const msg = blossomJournalLines[fxState.journalDialogIdx % blossomJournalLines.length];
        fxState.journalDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 实时动态更新循环 update(dt, elapsed, env)（严格零每帧分配）与完整释放 dispose()
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.35 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.1);
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const rain = safeEnv.rainIntensity || 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟音效事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 微交互光效平滑衰减
    let mirrorBoost = 0;
    if (fxState.mirrorBurstTimer > 0) {
      fxState.mirrorBurstTimer = Math.max(0, fxState.mirrorBurstTimer - safeDt);
      mirrorBoost = Math.sin((1 - fxState.mirrorBurstTimer / fxState.mirrorBurstTotal) * Math.PI);
    }
    let journalBoost = 0;
    if (fxState.journalBurstTimer > 0) {
      fxState.journalBurstTimer = Math.max(0, fxState.journalBurstTimer - safeDt);
      journalBoost = Math.sin((1 - fxState.journalBurstTimer / fxState.journalBurstTotal) * Math.PI);
    }

    // 3. 柔和多层流体引火盆长明焰同步原引火盆开关光强
    const brazierInt = brazierLightRef ? brazierLightRef.intensity : 0.35;
    const flameLevel = THREE.MathUtils.clamp((brazierInt - 0.15) / 4.2, 0.16, 1.0);
    softBrazierFlame.mat.uniforms.uTime.value = elapsed;
    softBrazierFlame.mat.uniforms.uStrength.value = flameLevel;
    softBrazierFlame.haloMat.opacity = 0.18 + flameLevel * 0.44;
    const fSc = 0.62 + flameLevel * 0.56;
    softBrazierFlame.group.scale.set(fSc, 0.52 + flameLevel * 0.68, fSc);

    // 4. 4 盏雪瓷淡金安魂长明灯柱呼吸微光 + 地面暖金光池
    const lanternWarm = 0.42 + dusk * 0.55 + night * 0.85;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = (cl.tag === 'pavilion' ? journalBoost : cl.tag === 'mirror' ? mirrorBoost : 0);
      cl.post.setForcedOn(tagBoost > 0.10 || night > 0.35);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.0 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.56,
        (0.14 + lanternWarm * 0.16 + rain * 0.08 + tagBoost * 0.22) * breath
      );
    }

    // 5. 雪瓷清茶温热白汽、手札铜书签微动、圣像纪念画碑顶灯条呼吸
    steamClock += safeDt * (1.0 + journalBoost * 1.05);
    teaService.update(steamClock);
    memorialJournal.update(elapsed);
    dawnPainting.update(elapsed, safeEnv);
    if (dawnPainting.lampMat && journalBoost > 0.02) {
      dawnPainting.lampMat.emissiveIntensity += journalBoost * 1.45;
    }

    // 6. 雪中白花簇、3D 白铃雪滴花与祈愿丝带轻风柔摆
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const bellAmp = 0.03 + wind * 0.055;
    for (let i = 0; i < snowbellGroups.length; i++) {
      const sg = snowbellGroups[i];
      sg.group.rotation.z = Math.sin(elapsed * 1.9 + sg.phase) * bellAmp;
      sg.group.rotation.x = Math.cos(elapsed * 1.4 + sg.phase) * bellAmp * 0.6;
    }

    const ribAmp = 0.035 + wind * 0.075 + (mirrorBoost + journalBoost) * 0.03;
    for (let i = 0; i < prayerRibbons.length; i++) {
      const pr = prayerRibbons[i];
      const posAttr = pr.geo.attributes.position;
      for (let v = 0; v < posAttr.count; v++) {
        const vx = posAttr.getX(v);
        const weight = Math.max(0, Math.min(1, vx / 0.52));
        const wave = Math.sin(elapsed * (3.2 + wind * 2.4) - vx * 8.5 + pr.phase) * ribAmp * weight * weight;
        posAttr.setZ(v, pr.restZ[v] + wave);
      }
      posAttr.needsUpdate = true;
    }

    // 7. 地面落瓣与手札纸页随晨风轻掀（复用 flutterEnv 杜绝逐帧 GC）
    flutterEnv.windStrength = (mirrorBoost > 0.05 || journalBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 8. 局部暖金破冰光尘与交互提示光环
    altarMotes.update(safeDt, elapsed, safeEnv);
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = 0; i < restoredCones.length; i++) {
      try {
        restoredCones[i].obj.visible = restoredCones[i].prevVisible;
      } catch (_) {}
    }
    restoredCones.length = 0;
    brazierLightRef = null;

    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    prayerRibbons.length = 0;
    snowbellGroups.length = 0;
    carvedLanterns.length = 0;

    if (group.parent) {
      group.parent.remove(group);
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

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
