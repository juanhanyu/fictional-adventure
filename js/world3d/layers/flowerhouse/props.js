/**
 * js/world3d/layers/flowerhouse/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R5 / R7 / R8 叙事道具精修与氛围交互层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceProps(THREE, ctx, built)
 * - 全部自建资源归 H.createTracker() 托管；零每帧 GC；无 DOM（Node）安全回退
 * - 零新增 PointLight（0 盏）
 * - 严守冬日雪瓷配色（冷白/冰蓝/冷翠/香槟淡金，零亮粉/零粉色）；保留全部 2 处新增 [E] 交互
 *
 * R6 外科手术精修升级：
 * 1. 英雄玉瓷花台：彻底删除盆口内低模墨绿圆球团，替换为严密贴合白瓷内径（0 缝隙）的深棕褐颗粒营养土微隆基座
 *    （程序化颗粒土漫反射 + Sobel 法线/凹凸，roughness=0.95）、自然贴地低矮碎苔与三层加密宽叶；
 *    盆口外侧垂藤升级为 8 条 36 段平滑曲线细茎与高分段 3D 弯曲心形叶脉叶片；
 * 2. 地面交互光圈默认 100% 隐藏（visible=false, uOpacity=0），完整保留 [E] 交互功能，还大理石棋盘地砖洁净无圈；
 * 3. 完整保留 R5 标杆级艾诺修剪工作台、4 盏悬垂花篮、丁达尔光尘与轻薄水雾。
 */

const BELLFLOWER_PEDESTAL_NOTES = [
  '玉瓷台上的北极铃兰迎着晨光轻晃，清冷的雪松与薄荷冷香顺着鼻尖漾开，连指尖残留的魔力疲惫都散了大半。',
  '花瓣内侧凝着细小如星屑的晨霜水珠——艾诺今早刚用融雪井水替它们润过根，花铃才显得格外莹润通透。',
  '你凑近端详最上方那朵初绽的花铃，淡青色冰光随呼吸轻轻明灭，仿佛在安静回应你的冰系魔力。',
];

const AINO_TABLE_NOTES = [
  '修剪笔记的最新一页用工整字迹写着：「北极铃兰喜冷畏闷，晴日正午须轻启半格天窗，午后三时以雪水喷雾一次。」',
  '紫铜长嘴壶壁还留着微凉水汽，一旁的红茶尚有余温，书页夹着几枚压平的铃兰叶标本，标注着各株花期。',
  '玻璃标本罩下封存着一枝最完整的双生铃兰，底座贴着艾诺的小字便签：「留待希尔维亚小姐有空来画水彩」。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 玉瓷雕花花台表面冰纹大理石贴图 */
function makeSnowPorcelainTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#eff5fc';
  ctx.fillRect(0, 0, sz, sz);

  const g = ctx.createLinearGradient(0, 0, sz, sz);
  g.addColorStop(0, 'rgba(222,236,248,0.34)');
  g.addColorStop(0.5, 'rgba(248,252,255,0.16)');
  g.addColorStop(1, 'rgba(206,226,246,0.30)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  ctx.strokeStyle = 'rgba(156,184,214,0.22)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 24 + i * 40);
    ctx.bezierCurveTo(sz * 0.32, 10 + i * 42, sz * 0.68, 48 + i * 36, sz, 28 + i * 40);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 冰瓷淡蓝釉雕纹嵌带贴图（柔润天青冰瓷底釉 + 雪白卷草浮雕 + 淡金珠点纹） */
function makeIcePorcelainEnamelTex(THREE, tracker) {
  const w = 512;
  const h = 96;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#96bfe6');
  grad.addColorStop(0.28, '#b5d6f4');
  grad.addColorStop(0.55, '#c6e1f8');
  grad.addColorStop(0.82, '#a6cceF');
  grad.addColorStop(1.0, '#8db8e2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 上下精致雪瓷浮雕压边线
  ctx.strokeStyle = 'rgba(244, 250, 255, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 11); ctx.lineTo(w, 11);
  ctx.moveTo(0, h - 11); ctx.lineTo(w, h - 11);
  ctx.stroke();

  // 8 组重复西幻雪瓷浮雕卷草花环与淡金微珠
  const seg = w / 8;
  for (let i = 0; i < 8; i++) {
    const cx = (i + 0.5) * seg;
    const cy = h * 0.5;
    ctx.strokeStyle = 'rgba(246, 251, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(232, 245, 255, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - seg * 0.44, cy);
    ctx.bezierCurveTo(cx - seg * 0.28, cy - 22, cx - seg * 0.14, cy + 20, cx - 16, cy);
    ctx.moveTo(cx + 16, cy);
    ctx.bezierCurveTo(cx + seg * 0.14, cy - 20, cx + seg * 0.28, cy + 22, cx + seg * 0.44, cy);
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 252, 255, 0.90)';
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 4.2, 2.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(232, 206, 138, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔润丝绒苔藓垫贴图（哑光翡翠苔藓质感，彻底告别黑土饼与反光绿果冻） */
function makePedMossTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#336a47';
  ctx.fillRect(0, 0, sz, sz);

  let s = 44219;
  const nextRng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const cols = [
    'rgba(40, 88, 56, 0.56)',
    'rgba(62, 118, 78, 0.52)',
    'rgba(82, 146, 98, 0.44)',
    'rgba(104, 168, 116, 0.34)',
    'rgba(32, 72, 46, 0.50)',
  ];
  for (let i = 0; i < 320; i++) {
    const px = nextRng() * sz;
    const py = nextRng() * sz;
    const r = 4 + nextRng() * 14;
    const g = ctx.createRadialGradient(px, py, 0.5, px, py, r);
    g.addColorStop(0, cols[i % cols.length]);
    g.addColorStop(1, 'rgba(51, 106, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3D 绒感苔丘专用细密微颗粒凹凸贴图（彻底消灭光滑反光绿果冻感！） */
function makePedMossBumpTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, sz, sz);

  let s = 91827;
  const nextRng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 1600; i++) {
    const px = nextRng() * sz;
    const py = nextRng() * sz;
    const r = 1.2 + nextRng() * 4.5;
    const lum = Math.floor(45 + nextRng() * 195);
    ctx.fillStyle = `rgba(${lum},${lum},${lum},0.48)`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 焊接 LatheGeometry phi=0/2π 接缝法线并可选翻转 Math.PI 隐藏 UV 接缝 */
function weldLatheSeamNormals(geo, profileLen, segments, hideBack = true) {
  if (!geo || !geo.attributes || !geo.attributes.normal) return geo;
  const norm = geo.attributes.normal;
  if (norm.count >= (segments + 1) * profileLen) {
    const lastCol = segments * profileLen;
    for (let p = 0; p < profileLen; p++) {
      const i0 = p;
      const i1 = lastCol + p;
      let nx = norm.getX(i0) + norm.getX(i1);
      let ny = norm.getY(i0) + norm.getY(i1);
      let nz = norm.getZ(i0) + norm.getZ(i1);
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-6 && Number.isFinite(len)) {
        nx /= len; ny /= len; nz /= len;
      } else {
        nx = 0; ny = 1; nz = 0;
      }
      norm.setXYZ(i0, nx, ny, nz);
      norm.setXYZ(i1, nx, ny, nz);
    }
    norm.needsUpdate = true;
  }
  if (hideBack) geo.rotateY(Math.PI);
  return geo;
}

/** 深棕褐湿润颗粒营养土 PBR 程序化贴图（漫反射 + 高频颗粒凹凸 + Sobel 切线法线，roughness >= 0.94） */
function makeRichPottingSoilTextures(THREE, tracker) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  const hC = makeSafeCanvas(sz, sz);
  const nC = makeSafeCanvas(sz, sz);
  if (!c || !hC || !nC) return null;
  const ctx = c.getContext('2d');
  const hctx = hC.getContext('2d');
  const nctx = nC.getContext('2d');
  if (!ctx || !hctx || !nctx) return null;

  let s = 20261206;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // 深棕褐腐殖营养土底色 + 中灰高度场基底
  ctx.fillStyle = '#2d1f16';
  ctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#787878';
  hctx.fillRect(0, 0, sz, sz);

  // 1. 柔和湿润土块明暗底斑
  const soilWashes = [
    'rgba(34, 22, 15, 0.54)',
    'rgba(58, 39, 27, 0.48)',
    'rgba(72, 49, 34, 0.42)',
    'rgba(44, 30, 20, 0.50)',
  ];
  for (let i = 0; i < 180; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const r = 14 + rng() * 34;
    const g = ctx.createRadialGradient(px, py, 2, px, py, r);
    g.addColorStop(0, soilWashes[i % soilWashes.length]);
    g.addColorStop(1, 'rgba(45, 31, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    const hlum = Math.floor(82 + rng() * 88);
    const hg = hctx.createRadialGradient(px, py, 1, px, py, r * 0.85);
    hg.addColorStop(0, `rgba(${hlum},${hlum},${hlum},0.35)`);
    hg.addColorStop(1, 'rgba(120,120,120,0)');
    hctx.fillStyle = hg;
    hctx.beginPath();
    hctx.arc(px, py, r * 0.85, 0, Math.PI * 2);
    hctx.fill();
  }

  // 2. 1800 颗多尺度腐殖团粒、松软泥炭细块与微粒凹凸
  const clodPalette = ['#241710', '#332217', '#422c1e', '#523826', '#61432e', '#2b1d14'];
  for (let i = 0; i < 1800; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rx = 1.6 + rng() * 5.4;
    const ry = rx * (0.62 + rng() * 0.65);
    const rot = rng() * Math.PI;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.fillStyle = clodPalette[Math.floor(rng() * clodPalette.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const hVal = Math.floor(35 + rng() * 210);
    hctx.fillStyle = `rgba(${hVal},${hVal},${hVal},0.62)`;
    hctx.beginPath();
    hctx.ellipse(px, py, rx * 0.95, ry * 0.95, rot, 0, Math.PI * 2);
    hctx.fill();
  }

  // 3. 细碎泥炭植物根纤与极少量暖褐矿粒/珍珠岩微屑（让近景一眼读出真实园艺营养土！）
  ctx.lineCap = 'round';
  for (let i = 0; i < 160; i++) {
    const fx = rng() * sz;
    const fy = rng() * sz;
    const ang = rng() * Math.PI * 2;
    const len = 5 + rng() * 14;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 66, 46, 0.56)' : 'rgba(66, 46, 32, 0.62)';
    ctx.lineWidth = 1.0 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    ctx.stroke();
  }
  for (let i = 0; i < 240; i++) {
    const gx = rng() * sz;
    const gy = rng() * sz;
    const gr = 0.9 + rng() * 2.1;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(138, 118, 96, 0.58)' : 'rgba(112, 88, 66, 0.52)';
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    hctx.fillStyle = 'rgba(235,235,235,0.72)';
    hctx.beginPath();
    hctx.arc(gx, gy, gr, 0, Math.PI * 2);
    hctx.fill();
  }

  // 4. Sobel 梯度从高度场计算高频颗粒法线贴图（确保真凹凸立体颗粒感）
  const hData = hctx.getImageData(0, 0, sz, sz).data;
  const nImg = nctx.createImageData(sz, sz);
  const nd = nImg.data;
  const strength = 2.6;
  const sampleH = (x, y) => {
    const wx = ((x % sz) + sz) % sz;
    const wy = ((y % sz) + sz) % sz;
    return hData[(wy * sz + wx) * 4] / 255.0;
  };
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const tl = sampleH(x - 1, y - 1);
      const tc = sampleH(x,     y - 1);
      const tr = sampleH(x + 1, y - 1);
      const ml = sampleH(x - 1, y);
      const mr = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const bc = sampleH(x,     y + 1);
      const br = sampleH(x + 1, y + 1);
      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const idx = (y * sz + x) * 4;
      nd[idx]     = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
      nd[idx + 1] = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
      nd[idx + 2] = Math.max(0, Math.min(255, Math.round((nz * 0.5 + 0.5) * 255)));
      nd[idx + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.6, 1.6);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(hC);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.6, 1.6);
  bumpMap.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(nC);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(1.6, 1.6);
  normalMap.needsUpdate = true;

  return {
    map: tracker.tex(map),
    bumpMap: tracker.tex(bumpMap),
    normalMap: tracker.tex(normalMap),
  };
}

/** 垂藤用高精度自然心形/椭圆常春藤单叶贴图（细腻羽状叶脉 + 柔边翡翠渐变，告别纯色三角纸片！） */
function makeSingleHeartLeafTex(THREE, tracker) {
  const sz = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  ctx.save();
  ctx.beginPath();
  // 叶柄基部位于底部 (0.5, 0.94)，双侧圆润心形叶耳 -> 饱满椭圆叶腹 -> 优雅柔和叶尖 (0.5, 0.06)
  ctx.moveTo(sz * 0.50, sz * 0.90);
  ctx.bezierCurveTo(sz * 0.24, sz * 0.98, sz * 0.06, sz * 0.72, sz * 0.14, sz * 0.46);
  ctx.bezierCurveTo(sz * 0.20, sz * 0.26, sz * 0.36, sz * 0.14, sz * 0.50, sz * 0.05);
  ctx.bezierCurveTo(sz * 0.64, sz * 0.14, sz * 0.80, sz * 0.26, sz * 0.86, sz * 0.46);
  ctx.bezierCurveTo(sz * 0.94, sz * 0.72, sz * 0.76, sz * 0.98, sz * 0.50, sz * 0.90);
  ctx.closePath();
  ctx.clip();

  const grad = ctx.createLinearGradient(0, sz, 0, 0);
  grad.addColorStop(0.0, '#1f553b');
  grad.addColorStop(0.38, '#2d7250');
  grad.addColorStop(0.76, '#439268');
  grad.addColorStop(1.0, '#6db88e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 柔和中轴明暗折面模拟自然叶片微拱受光
  const foldGrad = ctx.createLinearGradient(0, 0, sz, 0);
  foldGrad.addColorStop(0.0, 'rgba(14, 42, 28, 0.26)');
  foldGrad.addColorStop(0.46, 'rgba(180, 238, 208, 0.16)');
  foldGrad.addColorStop(0.50, 'rgba(218, 250, 234, 0.30)');
  foldGrad.addColorStop(0.54, 'rgba(24, 64, 44, 0.16)');
  foldGrad.addColorStop(1.0, 'rgba(14, 42, 28, 0.26)');
  ctx.fillStyle = foldGrad;
  ctx.fillRect(0, 0, sz, sz);

  // 细腻羽状主脉与 4 对弧形侧脉
  ctx.strokeStyle = 'rgba(210, 246, 226, 0.52)';
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sz * 0.50, sz * 0.90);
  ctx.lineTo(sz * 0.50, sz * 0.10);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(196, 240, 218, 0.36)';
  ctx.lineWidth = 1.2;
  const ribs = [
    [0.74, 0.24, 0.62],
    [0.58, 0.20, 0.42],
    [0.42, 0.26, 0.26],
    [0.26, 0.34, 0.15],
  ];
  for (let i = 0; i < ribs.length; i++) {
    const [sy, ex, ey] = ribs[i];
    ctx.beginPath();
    ctx.moveTo(sz * 0.50, sz * sy);
    ctx.quadraticCurveTo(sz * (0.50 - (0.50 - ex) * 0.55), sz * (sy - 0.04), sz * ex, sz * ey);
    ctx.moveTo(sz * 0.50, sz * sy);
    ctx.quadraticCurveTo(sz * (0.50 + (0.50 - ex) * 0.55), sz * (sy - 0.04), sz * (1.0 - ex), sz * ey);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 构造高分段自然弯曲 3D 心形/椭圆垂藤叶片（8x10 细腻拱曲 + 浅 V 叶脉槽，彻底告别三角纸片！） */
function createNaturalHeartLeafGeo(THREE, tracker) {
  const geo = new THREE.PlaneGeometry(0.088, 0.100, 8, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i); // -0.044..0.044
    const rawY = pos.getY(i); // -0.050..0.050
    const u = rawX / 0.044;   // -1..1
    const t = Math.max(0, Math.min(1, (rawY + 0.050) / 0.100)); // 0 叶基 -> 1 叶尖

    // 饱满心形/卵圆宽度包络（基部圆润不捏尖，叶尖优雅收束）
    const env = Math.sin(Math.pow(t, 0.52) * Math.PI) * (0.94 + 0.14 * Math.sin(t * Math.PI));
    const baseNotch = (1.0 - Math.min(1, t * 4.5)) * (1.0 - u * u) * 0.008;
    const nx = rawX * Math.max(0.08, env);
    const along = t * 0.100 - baseNotch;
    // 沿叶长柔和下垂弧弯 + 沿叶宽浅 V 槽立体微翘
    const archOut = Math.sin(t * Math.PI * 0.80) * 0.020 - Math.pow(t, 2.3) * 0.015;
    const vCrease = (Math.abs(u) * 0.009 - (1.0 - u * u) * 0.004) * Math.sin(t * Math.PI);
    pos.setXYZ(i, nx, along, archOut + vCrease);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 构建严格贴合白瓷盆内径（零白壁缝隙！）的微隆圆盘营养土基座 + 贴地低矮自然碎苔（零低模墨绿圆球！） */
function createPottingSoilBedGeos(THREE, tracker, rimRadius = 0.456, domeRise = 0.036, skirtDepth = 0.085, seed = 4421) {
  let s = seed >>> 0;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // 1. 高分段微隆圆盘营养土基座（外缘严格锁在 r = rimRadius, y = 0，外带向下封闭裙边彻底密合盆内壁）
  const rings = 16;
  const segs = 40;
  const topVertCount = 1 + rings * segs;
  const skirtVertCount = segs * 2;
  const totalV = topVertCount + skirtVertCount;
  const sPos = new Float32Array(totalV * 3);
  const sUv = new Float32Array(totalV * 2);
  const sIdx = [];

  const soilSurfaceY = (x, z) => {
    const r = Math.hypot(x, z);
    const rn = Math.min(1, r / rimRadius);
    const baseDome = Math.cos(rn * Math.PI * 0.5) * domeRise;
    // 自然细腻土粒微起伏，边缘严格衰减至 0 确保 100% 密合白瓷壁
    const fadeEdge = Math.pow(Math.max(0, 1.0 - rn * rn), 1.25);
    const microRelief = (
      Math.sin(x * 22.0 + z * 17.0) * 0.0038 +
      Math.cos(x * 35.0 - z * 29.0) * 0.0026 +
      Math.sin((x + z) * 48.0) * 0.0014
    ) * fadeEdge;
    return Math.max(-0.002, baseDome + microRelief);
  };

  // 中心点
  sPos[0] = 0;
  sPos[1] = soilSurfaceY(0, 0);
  sPos[2] = 0;
  sUv[0] = 0.5;
  sUv[1] = 0.5;

  for (let ri = 1; ri <= rings; ri++) {
    const frac = ri / rings;
    const rad = rimRadius * frac;
    for (let si = 0; si < segs; si++) {
      const a = (si / segs) * Math.PI * 2;
      const vx = Math.cos(a) * rad;
      const vz = Math.sin(a) * rad;
      const vy = ri === rings ? 0.0 : soilSurfaceY(vx, vz);
      const vi = 1 + (ri - 1) * segs + si;
      sPos[vi * 3] = vx;
      sPos[vi * 3 + 1] = vy;
      sPos[vi * 3 + 2] = vz;
      sUv[vi * 2] = 0.5 + (vx / (rimRadius * 2.0));
      sUv[vi * 2 + 1] = 0.5 + (vz / (rimRadius * 2.0));
    }
  }

  // 顶面索引（法线严格朝上 +Y）
  for (let si = 0; si < segs; si++) {
    const next = (si + 1) % segs;
    sIdx.push(0, 1 + next, 1 + si);
  }
  for (let ri = 1; ri < rings; ri++) {
    const rowA = 1 + (ri - 1) * segs;
    const rowB = 1 + ri * segs;
    for (let si = 0; si < segs; si++) {
      const next = (si + 1) % segs;
      sIdx.push(rowA + si, rowA + next, rowB + next);
      sIdx.push(rowA + si, rowB + next, rowB + si);
    }
  }

  // 向下封闭圆盘裙边（杜绝斜视角看穿底缝）
  const skirtBase = topVertCount;
  for (let si = 0; si < segs; si++) {
    const a = (si / segs) * Math.PI * 2;
    const vx = Math.cos(a) * rimRadius;
    const vz = Math.sin(a) * rimRadius;
    const vt = skirtBase + si * 2;
    const vb = vt + 1;
    sPos[vt * 3] = vx; sPos[vt * 3 + 1] = 0.0;        sPos[vt * 3 + 2] = vz;
    sPos[vb * 3] = vx; sPos[vb * 3 + 1] = -skirtDepth; sPos[vb * 3 + 2] = vz;
    sUv[vt * 2] = si / segs; sUv[vt * 2 + 1] = 1.0;
    sUv[vb * 2] = si / segs; sUv[vb * 2 + 1] = 0.0;
  }
  for (let si = 0; si < segs; si++) {
    const next = (si + 1) % segs;
    const t0 = skirtBase + si * 2;
    const b0 = t0 + 1;
    const t1 = skirtBase + next * 2;
    const b1 = t1 + 1;
    sIdx.push(t0, t1, b1, t0, b1, b0);
  }

  const soilGeo = new THREE.BufferGeometry();
  soilGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  soilGeo.setAttribute('uv', new THREE.BufferAttribute(sUv, 2));
  soilGeo.setIndex(sIdx);
  soilGeo.computeVertexNormals();

  // 2. 低矮自然不规则碎苔薄斑（严格贴地 h <= 0.011m、绝非圆球！仅点缀土表约 30% 面积）
  const patchCount = 8;
  const pSegs = 14;
  const vPerP = 1 + pSegs;
  const pPos = new Float32Array(patchCount * vPerP * 3);
  const pCol = new Float32Array(patchCount * vPerP * 3);
  const pUv = new Float32Array(patchCount * vPerP * 2);
  const pIdx = [];
  const mossTones = [
    [0.25, 0.49, 0.34],
    [0.30, 0.55, 0.38],
    [0.22, 0.44, 0.31],
    [0.34, 0.58, 0.41],
  ];

  for (let p = 0; p < patchCount; p++) {
    const pa = p * 2.39996 + rng() * 0.5;
    const dist = rimRadius * (0.28 + rng() * 0.44);
    const pr = rimRadius * (0.14 + rng() * 0.11);
    const cx = Math.cos(pa) * Math.min(dist, rimRadius - pr - 0.012);
    const cz = Math.sin(pa) * Math.min(dist, rimRadius - pr - 0.012);
    const tone = mossTones[p % mossTones.length];
    const vOff = p * vPerP;
    const centerY = soilSurfaceY(cx, cz) + 0.0085 + rng() * 0.003;

    pPos[vOff * 3] = cx;
    pPos[vOff * 3 + 1] = centerY;
    pPos[vOff * 3 + 2] = cz;
    pCol[vOff * 3] = tone[0] * 1.08;
    pCol[vOff * 3 + 1] = tone[1] * 1.08;
    pCol[vOff * 3 + 2] = tone[2] * 1.08;
    pUv[vOff * 2] = 0.5;
    pUv[vOff * 2 + 1] = 0.5;

    for (let si = 0; si < pSegs; si++) {
      const a = (si / pSegs) * Math.PI * 2;
      const jag = 0.68 + 0.36 * Math.sin(a * 3.0 + p * 1.9) + 0.18 * Math.cos(a * 5.0 - p);
      let wx = cx + Math.cos(a) * pr * jag;
      let wz = cz + Math.sin(a) * pr * jag;
      const rCheck = Math.hypot(wx, wz);
      if (rCheck > rimRadius - 0.008) {
        const sc = (rimRadius - 0.008) / rCheck;
        wx *= sc;
        wz *= sc;
      }
      const wy = soilSurfaceY(wx, wz) + 0.0018;
      const vi = vOff + 1 + si;
      pPos[vi * 3] = wx;
      pPos[vi * 3 + 1] = wy;
      pPos[vi * 3 + 2] = wz;
      pCol[vi * 3] = tone[0] * 0.78;
      pCol[vi * 3 + 1] = tone[1] * 0.78;
      pCol[vi * 3 + 2] = tone[2] * 0.78;
      pUv[vi * 2] = 0.5 + Math.cos(a) * 0.45;
      pUv[vi * 2 + 1] = 0.5 + Math.sin(a) * 0.45;

      const next = (si + 1) % pSegs;
      pIdx.push(vOff, vOff + 1 + next, vOff + 1 + si);
    }
  }
  const mossPatchGeo = new THREE.BufferGeometry();
  mossPatchGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  mossPatchGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  mossPatchGeo.setAttribute('uv', new THREE.BufferAttribute(pUv, 2));
  mossPatchGeo.setIndex(pIdx);
  mossPatchGeo.computeVertexNormals();

  // 3. 56 簇超低矮细腻碎苔细草芽（点缀于深棕营养土与碎苔斑之间，自然蓬松零塑料球！）
  const tuftCount = 56;
  const bladesPerTuft = 3;
  const totalB = tuftCount * bladesPerTuft;
  const tPos = new Float32Array(totalB * 9);
  const tCol = new Float32Array(totalB * 9);
  let bi = 0;
  for (let t = 0; t < tuftCount; t++) {
    const a = t * 2.39996 + rng() * 0.55;
    const rad = Math.sqrt((t + 0.5) / tuftCount) * (rimRadius * 0.90);
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad;
    const ty = soilSurfaceY(tx, tz) + 0.002;
    for (let k = 0; k < bladesPerTuft; k++) {
      const ba = (k / bladesPerTuft) * Math.PI * 2 + rng() * 0.9;
      const bw = 0.005 + rng() * 0.004;
      const bh = 0.016 + rng() * 0.016;
      const lean = 0.008 + rng() * 0.011;
      const cx = Math.cos(ba), sz = Math.sin(ba);
      const px = -sz * bw, pz = cx * bw;
      const v0 = bi * 9;
      tPos[v0]     = tx - px;       tPos[v0 + 1] = ty;      tPos[v0 + 2] = tz - pz;
      tPos[v0 + 3] = tx + px;       tPos[v0 + 4] = ty;      tPos[v0 + 5] = tz + pz;
      tPos[v0 + 6] = tx + cx * lean; tPos[v0 + 7] = ty + bh; tPos[v0 + 8] = tz + sz * lean;

      tCol[v0]     = 0.16; tCol[v0 + 1] = 0.34; tCol[v0 + 2] = 0.23;
      tCol[v0 + 3] = 0.16; tCol[v0 + 4] = 0.34; tCol[v0 + 5] = 0.23;
      tCol[v0 + 6] = 0.32; tCol[v0 + 7] = 0.58; tCol[v0 + 8] = 0.40;
      bi++;
    }
  }
  const mossTuftGeo = new THREE.BufferGeometry();
  mossTuftGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  mossTuftGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  mossTuftGeo.computeVertexNormals();

  return {
    soilGeo: tracker.geo(soilGeo),
    mossPatchGeo: tracker.geo(mossPatchGeo),
    mossTuftGeo: tracker.geo(mossTuftGeo),
  };
}

/** 实体雪瓷/浮雕编织吊篮托碗贴图 */
function makeBasketPorcelainTex(THREE, tracker) {
  const w = 256;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#f3f8fd');
  g.addColorStop(0.55, '#e7f0f9');
  g.addColorStop(1.0, '#d7e4f2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 优雅菱格编织压纹与纵棱凹槽
  ctx.strokeStyle = 'rgba(156, 182, 210, 0.36)';
  ctx.lineWidth = 2.0;
  for (let x = 0; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(176, 198, 222, 0.30)';
  ctx.lineWidth = 1.6;
  for (let d = -h; d < w + h; d += 24) {
    ctx.beginPath();
    ctx.moveTo(d, 0); ctx.lineTo(d + h, h);
    ctx.moveTo(d, h); ctx.lineTo(d + h, 0);
    ctx.stroke();
  }
  // 碗口淡蓝冰瓷细釉带
  ctx.fillStyle = 'rgba(154, 196, 236, 0.42)';
  ctx.fillRect(0, 12, w, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 艾诺修剪工作台温润亚麻米白桌巾贴图（立体折角阴影 + 细密亚麻织纹 + 加倍清晰镂空蕾丝边） */
function makeAinoLinenRunnerTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  const bodyH = h - 54;
  // 温润米白亚麻底色（带上方折角柔暗阴影与柔和织物层次，彻底告别硬白纸板感！）
  const baseGrad = ctx.createLinearGradient(0, 0, 0, bodyH);
  baseGrad.addColorStop(0.00, '#dfd6c7');
  baseGrad.addColorStop(0.14, '#efe8dc');
  baseGrad.addColorStop(0.76, '#f3ede2');
  baseGrad.addColorStop(1.00, '#e8dfd1');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(8, 0, w - 16, bodyH);

  // 柔和垂褶明暗条带（模拟自然布料垂坠软阴影）
  for (let p = 0; p < 8; p++) {
    const px = 28 + p * ((w - 56) / 7);
    const foldGrad = ctx.createLinearGradient(px - 22, 0, px + 22, 0);
    foldGrad.addColorStop(0.0, 'rgba(138, 122, 102, 0.0)');
    foldGrad.addColorStop(0.5, 'rgba(138, 122, 102, 0.13)');
    foldGrad.addColorStop(1.0, 'rgba(138, 122, 102, 0.0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(px - 22, 0, 44, bodyH);
  }

  // 细密暖亚麻经纬织纹
  ctx.strokeStyle = 'rgba(164, 146, 120, 0.22)';
  ctx.lineWidth = 1;
  for (let x = 12; x < w - 12; x += 5) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, bodyH); ctx.stroke();
  }
  for (let y = 4; y < bodyH; y += 5) {
    ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(w - 8, y); ctx.stroke();
  }

  // 左右侧暗阴影折边
  const edgeShadowL = ctx.createLinearGradient(8, 0, 32, 0);
  edgeShadowL.addColorStop(0, 'rgba(130, 114, 94, 0.24)');
  edgeShadowL.addColorStop(1, 'rgba(130, 114, 94, 0)');
  ctx.fillStyle = edgeShadowL;
  ctx.fillRect(8, 0, 24, bodyH);
  const edgeShadowR = ctx.createLinearGradient(w - 32, 0, w - 8, 0);
  edgeShadowR.addColorStop(0, 'rgba(130, 114, 94, 0)');
  edgeShadowR.addColorStop(1, 'rgba(130, 114, 94, 0.24)');
  ctx.fillStyle = edgeShadowR;
  ctx.fillRect(w - 32, 0, 24, bodyH);

  // 下摆香槟淡金与冰蓝精致双线绣边 + 交叉细绣菱格
  ctx.strokeStyle = 'rgba(196, 162, 92, 0.86)';
  ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(14, bodyH - 22); ctx.lineTo(w - 14, bodyH - 22); ctx.stroke();
  ctx.strokeStyle = 'rgba(104, 156, 208, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(14, bodyH - 12); ctx.lineTo(w - 14, bodyH - 12); ctx.stroke();

  // 中央细小霜星十字绣纹
  const cx = w * 0.5;
  const cy = bodyH * 0.48;
  ctx.strokeStyle = 'rgba(122, 166, 210, 0.42)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 24 : 14;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }

  // 加倍清晰欧式双层镂空扇贝蕾丝边（54px 深镂空大花边 + 明显镂空花眼！）
  const scallops = 18;
  const step = (w - 16) / scallops;
  // 先画一层细蕾丝花桥镂空带
  ctx.strokeStyle = 'rgba(232, 224, 210, 0.92)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < scallops; i++) {
    const sx = 8 + (i + 0.5) * step;
    // 外层扇贝蕾丝拱环
    ctx.fillStyle = '#f4eee4';
    ctx.beginPath();
    ctx.arc(sx, bodyH + 4, step * 0.54, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(172, 156, 134, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 扇贝下缘三颗精巧蕾丝小珠点
    for (let k = -1; k <= 1; k++) {
      const ba = Math.PI * 0.5 + k * 0.46;
      const bx = sx + Math.cos(ba) * (step * 0.54);
      const by = bodyH + 4 + Math.sin(ba) * (step * 0.54);
      ctx.fillStyle = '#f6f1e8';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 主镂空大花眼 + 左右小镂空菱眼（真正通透可见木桌裙边！）
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(sx, bodyH + 14, step * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx - step * 0.34, bodyH + 6, step * 0.11, 0, Math.PI * 2);
    ctx.arc(sx + step * 0.34, bodyH + 6, step * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // 镂空花眼精致锁边丝线
    ctx.strokeStyle = 'rgba(182, 168, 146, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(sx, bodyH + 14, step * 0.24, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 精致北极铃兰平行叶脉渐变纹理（深翡翠叶基 -> 清润翠绿 -> 微霜柔尖） */
function makeBellflowerLeafTex(THREE, tracker) {
  const w = 128;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.99);
  ctx.bezierCurveTo(w * 0.14, h * 0.78, w * 0.08, h * 0.34, w * 0.5, h * 0.02);
  ctx.bezierCurveTo(w * 0.92, h * 0.34, w * 0.86, h * 0.78, w * 0.5, h * 0.99);
  ctx.closePath();
  ctx.clip();

  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0.0, '#1e5e41');
  g.addColorStop(0.35, '#2f8258');
  g.addColorStop(0.75, '#4da676');
  g.addColorStop(0.93, '#7ec89e');
  g.addColorStop(1.0, '#c8eedf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(206, 248, 230, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.98);
  ctx.lineTo(w * 0.5, h * 0.04);
  ctx.stroke();

  const offsets = [-0.26, -0.15, 0.15, 0.26];
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(190, 240, 218, 0.28)';
  for (let i = 0; i < offsets.length; i++) {
    const off = offsets[i];
    ctx.beginPath();
    ctx.moveTo(w * (0.5 + off * 0.16), h * 0.96);
    ctx.bezierCurveTo(w * (0.5 + off * 1.1), h * 0.66, w * (0.5 + off * 1.04), h * 0.32, w * (0.5 + off * 0.10), h * 0.05);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 吊篮与花台用高清叶脉常春藤/蕨叶羽化 alpha 贴图（彻底告别秃顶绿半球！） */
function makeBasketIvyClusterTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  function drawIvyLeaf(x, y, s, rot, colA, colB) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createLinearGradient(0, -s * 0.4, 0, s);
    g.addColorStop(0, colA);
    g.addColorStop(1, colB);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.36);
    ctx.bezierCurveTo(s * 0.58, -s * 0.54, s * 0.96, -s * 0.04, s * 0.52, s * 0.24);
    ctx.bezierCurveTo(s * 0.60, s * 0.56, s * 0.20, s * 0.78, 0, s * 1.0);
    ctx.bezierCurveTo(-s * 0.20, s * 0.78, -s * 0.60, s * 0.56, -s * 0.52, s * 0.24);
    ctx.bezierCurveTo(-s * 0.96, -s * 0.04, -s * 0.58, -s * 0.54, 0, -s * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 250, 232, 0.46)';
    ctx.lineWidth = Math.max(1.0, s * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22); ctx.lineTo(0, s * 0.84);
    ctx.moveTo(0, s * 0.08); ctx.lineTo(s * 0.38, s * 0.22);
    ctx.moveTo(0, s * 0.08); ctx.lineTo(-s * 0.38, s * 0.22);
    ctx.moveTo(0, s * 0.38); ctx.lineTo(s * 0.24, s * 0.54);
    ctx.moveTo(0, s * 0.38); ctx.lineTo(-s * 0.24, s * 0.54);
    ctx.stroke();
    ctx.restore();
  }

  // 优雅放射状枝茎
  ctx.strokeStyle = '#2d6847';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  const branchEnds = [[62, 168], [194, 168], [84, 92], [174, 92], [128, 42]];
  for (let i = 0; i < branchEnds.length; i++) {
    ctx.beginPath();
    ctx.moveTo(128, 244);
    ctx.quadraticCurveTo(128 + (branchEnds[i][0] - 128) * 0.4, 190, branchEnds[i][0], branchEnds[i][1]);
    ctx.stroke();
  }

  // 11 片错落深浅渐变叶脉常春藤叶
  const leaves = [
    [68, 174, 42, -1.05, '#256140', '#489d6c'],
    [188, 174, 42, 1.05, '#256140', '#489d6c'],
    [94, 152, 46, -0.55, '#2d724c', '#57b07c'],
    [162, 152, 46, 0.55, '#2d724c', '#57b07c'],
    [76, 102, 40, -0.78, '#368558', '#6ac18e'],
    [180, 102, 40, 0.78, '#368558', '#6ac18e'],
    [128, 134, 48, 0.02, '#2f7a50', '#5eb683'],
    [104, 72, 36, -0.34, '#449968', '#83d4a4'],
    [152, 72, 36, 0.34, '#449968', '#83d4a4'],
    [128, 42, 32, 0.0, '#55ac79', '#a6e4c0'],
    [128, 198, 44, -0.10, '#22593a', '#3d885c'],
  ];
  for (let i = 0; i < leaves.length; i++) {
    const [lx, ly, ls, lr, c1, c2] = leaves[i];
    drawIvyLeaf(lx, ly, ls, lr, c1, c2);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 吊篮溢垂细叶常春藤与小花蕾垂蔓 alpha 卡贴图 */
function makeBasketTrailSprayTex(THREE, tracker) {
  const w = 256;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const strands = [
    { x0: 84, cx: 64, x1: 96, y1: 348, count: 14 },
    { x0: 132, cx: 152, x1: 122, y1: 368, count: 16 },
    { x0: 178, cx: 192, x1: 168, y1: 318, count: 12 },
  ];
  const greens = ['#266241', '#337d53', '#449868', '#61b684', '#86d2a5'];

  for (let s = 0; s < strands.length; s++) {
    const st = strands[s];
    ctx.strokeStyle = '#2d6a48';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(st.x0, 6);
    ctx.quadraticCurveTo(st.cx, st.y1 * 0.5, st.x1, st.y1);
    ctx.stroke();

    for (let i = 0; i < st.count; i++) {
      const t = 0.06 + (i / st.count) * 0.90;
      const omt = 1 - t;
      const sx = omt * omt * st.x0 + 2 * omt * t * st.cx + t * t * st.x1;
      const sy = 6 * omt * omt + 2 * omt * t * (st.y1 * 0.5) + t * t * st.y1;
      const side = i % 2 === 0 ? -1 : 1;
      const sz = (19 - t * 9);
      const lx = sx + side * (11 - t * 4);
      const ly = sy + 4;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(side * 0.58);
      ctx.fillStyle = greens[Math.min(greens.length - 1, Math.floor(t * 3.5 + (i % 2)))];
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.35);
      ctx.bezierCurveTo(sz * 0.62, -sz * 0.48, sz * 0.92, -0.04 * sz, sz * 0.48, sz * 0.25);
      ctx.bezierCurveTo(sz * 0.56, s * 0.05 + sz * 0.55, sz * 0.18, sz * 0.78, 0, sz);
      ctx.bezierCurveTo(-sz * 0.18, sz * 0.78, -sz * 0.56, sz * 0.55, -sz * 0.48, sz * 0.25);
      ctx.bezierCurveTo(-sz * 0.92, -0.04 * sz, -sz * 0.62, -sz * 0.48, 0, -sz * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(218, 250, 232, 0.42)';
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(0, -sz * 0.18); ctx.lineTo(0, sz * 0.76); ctx.stroke();
      ctx.restore();

      if (i % 4 === 2) {
        ctx.fillStyle = 'rgba(234, 248, 255, 0.90)';
        ctx.beginPath();
        ctx.arc(lx + side * 4, ly + 7, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 将多个变换后的 BufferGeometry 安全合并为单个 BufferGeometry（零 NaN） */
function mergePlacedGeosSafe(THREE, baseGeo, matrices) {
  const srcPos = baseGeo.attributes.position;
  const srcNorm = baseGeo.attributes.normal;
  const srcIdx = baseGeo.index;
  const vCount = srcPos.count;
  const positions = new Float32Array(vCount * matrices.length * 3);
  const normals = new Float32Array(vCount * matrices.length * 3);
  const indices = [];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  for (let t = 0; t < matrices.length; t++) {
    const m = matrices[t];
    nMat.getNormalMatrix(m);
    const vOff = t * vCount;
    for (let i = 0; i < vCount; i++) {
      v.fromBufferAttribute(srcPos, i).applyMatrix4(m);
      positions[(vOff + i) * 3] = Number.isFinite(v.x) ? v.x : 0;
      positions[(vOff + i) * 3 + 1] = Number.isFinite(v.y) ? v.y : 0;
      positions[(vOff + i) * 3 + 2] = Number.isFinite(v.z) ? v.z : 0;
      if (srcNorm) {
        n.fromBufferAttribute(srcNorm, i).applyMatrix3(nMat);
        if (n.lengthSq() > 1e-8) n.normalize();
        else n.set(0, 1, 0);
      } else {
        n.set(0, 1, 0);
      }
      normals[(vOff + i) * 3] = n.x;
      normals[(vOff + i) * 3 + 1] = n.y;
      normals[(vOff + i) * 3 + 2] = n.z;
    }
    if (srcIdx) {
      for (let k = 0; k < srcIdx.count; k++) indices.push(srcIdx.getX(k) + vOff);
    } else {
      for (let k = 0; k < vCount; k++) indices.push(k + vOff);
    }
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setIndex(indices);
  if (!srcNorm) merged.computeVertexNormals();
  return merged;
}

/** 构造吊篮用真正多瓣雕塑白玫瑰（4 圈 17 片弯曲花瓣 + 暖珠光花心顶点着色层次，零扁平白棉球！） */
function createBasketRoseGeo(THREE, tracker) {
  const petal = new THREE.PlaneGeometry(0.092, 0.108, 3, 3);
  const pp = petal.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const y = pp.getY(i);
    const u = x / 0.046;
    const t = Math.max(0, Math.min(1, (y + 0.054) / 0.108));
    const width = Math.sin(Math.pow(Math.max(0, t), 0.58) * Math.PI) * (0.72 + 0.34 * t);
    const cup = (u * u) * 0.022 * (0.4 + 0.6 * t) - Math.pow(Math.max(0, t), 2.1) * 0.018;
    pp.setXYZ(i, x * width * 1.18, t * 0.11, cup);
  }
  petal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const tiers = [
    { count: 3, rad: 0.008, tilt: 0.14, sc: 0.50, yOff: 0.028, phase: 0.5 },
    { count: 4, rad: 0.018, tilt: 0.34, sc: 0.68, yOff: 0.020, phase: 0.2 },
    { count: 5, rad: 0.032, tilt: 0.64, sc: 0.90, yOff: 0.010, phase: 0.7 },
    { count: 5, rad: 0.048, tilt: 0.98, sc: 1.08, yOff: 0.000, phase: 0.1 },
  ];
  for (let ti = 0; ti < tiers.length; ti++) {
    const tr = tiers[ti];
    for (let k = 0; k < tr.count; k++) {
      const a = (k / tr.count) * Math.PI * 2 + tr.phase;
      dummy.position.set(Math.cos(a) * tr.rad, tr.yOff, Math.sin(a) * tr.rad);
      dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
      dummy.rotateX(tr.tilt);
      dummy.scale.setScalar(tr.sc);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  }
  const merged = mergePlacedGeosSafe(THREE, petal, mats);
  // 暖乳白/淡冰青花心顶点渐变，雕刻花瓣叠层立体感
  const mPos = merged.attributes.position;
  const cols = new Float32Array(mPos.count * 3);
  for (let i = 0; i < mPos.count; i++) {
    const rx = mPos.getX(i);
    const ry = mPos.getY(i);
    const rz = mPos.getZ(i);
    const radial = Math.min(1, Math.hypot(rx, rz) / 0.105);
    const tipT = Math.min(1, Math.max(0, ry / 0.10));
    const mixT = Math.min(1, radial * 0.72 + tipT * 0.38);
    cols[i * 3] = 0.85 + 0.15 * mixT;
    cols[i * 3 + 1] = 0.88 + 0.12 * mixT;
    cols[i * 3 + 2] = 0.93 + 0.07 * mixT;
  }
  merged.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  petal.dispose();
  return tracker.geo(merged);
}

/** 构造吊篮用真正多瓣冰蓝绣球花簇（5 朵 4 瓣小花 = 20 片精雕花瓣，彻底删除 DodecahedronGeometry！） */
function createBasketHydrangeaGeo(THREE, tracker) {
  const fPetal = new THREE.PlaneGeometry(0.048, 0.056, 2, 2);
  const fp = fPetal.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i);
    const y = fp.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.028) / 0.056));
    const w = Math.sin(Math.pow(Math.max(0, t), 0.64) * Math.PI);
    fp.setXYZ(i, x * w * 1.16, t * 0.056, Math.pow(Math.max(0, t), 1.5) * 0.011 + Math.abs(x) * 0.16);
  }
  fPetal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const florets = [
    [0, 0.040, 0, 0, 0, 0],
    [0.056, 0.012, 0.032, 0.34, 0.4, -0.42],
    [-0.054, 0.014, 0.036, 0.30, -0.48, 0.40],
    [0.032, 0.010, -0.054, -0.38, 0.25, -0.30],
    [-0.036, 0.012, -0.050, -0.35, -0.28, 0.34],
  ];
  for (let fi = 0; fi < florets.length; fi++) {
    const [ox, oy, oz, rx, ry, rz] = florets[fi];
    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * Math.PI * 2 + fi * 0.36;
      dummy.position.set(ox, oy, oz);
      dummy.rotation.set(rx, ry + pa, rz);
      dummy.rotateX(1.20);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  }
  const merged = mergePlacedGeosSafe(THREE, fPetal, mats);
  fPetal.dispose();
  return tracker.geo(merged);
}

/** 构造吊篮用弯曲叶脉常春藤/蕨叶叶簇卡几何（带自然拱曲防平面硬边） */
function createBasketFoliageCardGeo(THREE, tracker, w = 0.38, h = 0.40) {
  const geo = new THREE.PlaneGeometry(w, h, 3, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + h * 0.5) / h));
    const archZ = Math.pow(t, 1.65) * 0.12 + (x * x) * 0.55;
    pos.setXYZ(i, x, t * h, archZ);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 构造吊篮用自然下垂弧曲垂蔓卡几何 */
function createBasketTrailCardGeo(THREE, tracker, w = 0.40, h = 0.78) {
  const geo = new THREE.PlaneGeometry(w, h, 3, 5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const downT = Math.max(0, Math.min(1, 0.5 - y / h));
    const curveZ = Math.sin(downT * Math.PI) * 0.09 + Math.abs(x) * 0.10;
    const swayX = Math.sin(downT * Math.PI * 1.3) * 0.03;
    pos.setXYZ(i, x + swayX, -downT * h, curveZ);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

export function enhanceProps(THREE, ctx) {
  const { worldTex, H, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'flowerhouse_layer_props';

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const walnutBase = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm') : null;
  const walnutMap = walnutBase && walnutBase.map ? walnutBase.map : null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  const snowPorcelainTex = makeSnowPorcelainTex(THREE, tracker);
  const icePorcelainEnamelTex = makeIcePorcelainEnamelTex(THREE, tracker);
  const pedMossTex = makePedMossTex(THREE, tracker);
  const pedMossBumpTex = makePedMossBumpTex(THREE, tracker);
  const pottingSoilTex = makeRichPottingSoilTextures(THREE, tracker);
  const singleHeartLeafTex = makeSingleHeartLeafTex(THREE, tracker);
  const basketPorcelainTex = makeBasketPorcelainTex(THREE, tracker);
  const ainoRunnerTex = makeAinoLinenRunnerTex(THREE, tracker);
  const heroLeafTex = makeBellflowerLeafTex(THREE, tracker);
  const basketIvyCardTex = makeBasketIvyClusterTex(THREE, tracker);
  const basketTrailSprayTex = makeBasketTrailSprayTex(THREE, tracker);

  // 共享精细材质（全部归 tracker 托管，严格雪瓷冷白 × 冰青 × 淡金，零亮粉/零死白）
  const mats = {
    porcelainGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef5fc,
      map: snowPorcelainTex,
      bumpMap: marbleBump,
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })),
    porcelainInner: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e5f3,
      roughness: 0.36,
      metalness: 0.05,
    })),
    snowIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5eef8,
      roughness: 0.34,
      metalness: 0.28,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0c47e,
      roughness: 0.26,
      metalness: 0.88,
    })),
    royalEnamel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f3ff,
      ...(icePorcelainEnamelTex ? { map: icePorcelainEnamelTex } : { color: 0x9fc6eb }),
      roughness: 0.20,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    })),
    pedMossMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(pedMossTex ? { map: pedMossTex } : { color: 0x3b7a52 }),
      ...(pedMossBumpTex ? { bumpMap: pedMossBumpTex, bumpScale: 0.022 } : {}),
      roughness: 0.97,
      metalness: 0.0,
    })),
    pottingSoilMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: pottingSoilTex ? 0xffffff : 0x3a261a,
      ...(pottingSoilTex && pottingSoilTex.map ? { map: pottingSoilTex.map } : {}),
      ...(pottingSoilTex && pottingSoilTex.normalMap ? { normalMap: pottingSoilTex.normalMap, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
      ...(pottingSoilTex && pottingSoilTex.bumpMap ? { bumpMap: pottingSoilTex.bumpMap, bumpScale: 0.028 } : {}),
      roughness: 0.95,
      metalness: 0.0,
    })),
    mossPatchMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(pedMossBumpTex ? { bumpMap: pedMossBumpTex, bumpScale: 0.020 } : {}),
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
    })),
    velvetMossFuzzMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })),
    pedVineLeafMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: singleHeartLeafTex ? 0xffffff : 0x367d54,
      ...(singleHeartLeafTex ? { map: singleHeartLeafTex, transparent: true, alphaTest: 0.24 } : {}),
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    basketBowlPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf2f7fc,
      ...(basketPorcelainTex ? { map: basketPorcelainTex } : {}),
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.62,
      clearcoatRoughness: 0.20,
      side: THREE.DoubleSide,
    })),
    walnutWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x875f3e,
      map: walnutMap,
      roughness: 0.50,
      metalness: 0.05,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3c24,
      map: walnutMap,
      roughness: 0.56,
      metalness: 0.06,
    })),
    ivoryLacquer: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4eee4,
      roughness: 0.34,
      metalness: 0.03,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
    })),
    burnishedCopper: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc2764f,
      roughness: 0.22,
      metalness: 0.88,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    })),
    forgedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.92,
    })),
    clocheGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      emissive: new THREE.Color(0x68c4f0),
      emissiveIntensity: 0.04,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })),
    terracotta: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb97154,
      roughness: 0.76,
      metalness: 0.02,
    })),
    dampSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2d3f33,
      roughness: 0.96,
      metalness: 0.01,
    })),
    linenRunner: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf5ec,
      map: ainoRunnerTex,
      transparent: true,
      alphaTest: 0.22,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.DoubleSide,
    })),
    twine: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbb28b,
      roughness: 0.88,
    })),
    heroBellMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf5fbff,
      emissive: new THREE.Color(0x7fd4ff),
      emissiveIntensity: 0.26,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.94,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })),
    bellStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4aa572,
      roughness: 0.48,
    })),
    bellLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(heroLeafTex ? { map: heroLeafTex, transparent: true, alphaTest: 0.24 } : { color: 0x308256 }),
      roughness: 0.44,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    basketRoseMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbfdff,
      emissive: 0xe6f2ff,
      emissiveIntensity: 0.06,
      roughness: 0.36,
      vertexColors: true,
      side: THREE.DoubleSide,
    })),
    basketHydrangeaMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc4e8fe,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.12,
      roughness: 0.36,
      side: THREE.DoubleSide,
    })),
    basketIvyCardMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2fff8,
      ...(basketIvyCardTex ? { map: basketIvyCardTex, transparent: true, alphaTest: 0.22 } : { color: 0x3a8b5d }),
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    basketTrailCardMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2fff8,
      ...(basketTrailSprayTex ? { map: basketTrailSprayTex, transparent: true, alphaTest: 0.22 } : { color: 0x3a8b5d }),
      roughness: 0.50,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    stamen: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xeaf9ff,
    })),
  };

  // ===========================================================================
  // 共享精细 3D 北极铃兰几何（精缩小 16 边 6 瓣微卷口花冠 + 细长卷曲渐变叶脉叶）
  // ===========================================================================
  const bellCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.014, -0.007),
    new THREE.Vector2(0.030, -0.022),
    new THREE.Vector2(0.040, -0.046),
    new THREE.Vector2(0.044, -0.064),
    new THREE.Vector2(0.049, -0.078),
    new THREE.Vector2(0.042, -0.075),
  ], 16));
  {
    const bp = bellCupGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const bx = bp.getX(i);
      const by = bp.getY(i);
      const bz = bp.getZ(i);
      if (by < -0.056) {
        const ang = Math.atan2(bz, bx);
        const rimT = Math.min(1, (-by - 0.056) / 0.022);
        const flute = Math.cos(ang * 6.0);
        const rb = 1.0 + flute * 0.09 * rimT;
        bp.setXYZ(i, bx * rb, by - flute * 0.005 * rimT, bz * rb);
      }
    }
    bellCupGeo.computeVertexNormals();
  }
  const stamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.011, 0));

  // 纤细优雅外展 S 卷曲铃兰叶（保留完整 UV 贴合平行叶脉纹理，彻底告别宽大蒜叶）
  const lanceLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.115, 0.54, 4, 8));
  {
    const lp = lanceLeafGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const t = Math.max(0, Math.min(1, (ly + 0.27) / 0.54));
      const wProf = Math.sin(Math.pow(t, 0.68) * Math.PI) * (0.94 - 0.12 * t);
      const nx = lx * wProf * 1.06;
      const ny = t * 0.51 - Math.pow(t, 3.1) * 0.11;
      const nz = Math.pow(t, 1.75) * 0.28 + Math.abs(nx) * 0.15;
      lp.setXYZ(i, nx, ny, nz);
    }
    lanceLeafGeo.computeVertexNormals();
  }

  function buildBellflowerSprig(stemHeight = 0.60, arcReach = 0.28, bellCount = 6, bellScale = 1.0) {
    const sg = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.012, stemHeight * 0.34, arcReach * 0.12),
      new THREE.Vector3(0.018, stemHeight * 0.74, arcReach * 0.42),
      new THREE.Vector3(0.036, stemHeight * 0.98, arcReach * 0.78),
      new THREE.Vector3(0.044, stemHeight * 0.92, arcReach * 1.06),
    ]);
    const stemMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 16, 0.0068, 6, false)),
      mats.bellStem
    );
    sg.add(stemMesh);

    const pedicelGeo = tracker.geo(new THREE.CylinderGeometry(0.0022, 0.0022, 0.022, 5));
    for (let b = 0; b < bellCount; b++) {
      const u = 0.44 + (b / Math.max(1, bellCount - 1)) * 0.54;
      const pt = curve.getPoint(u);
      const sc = bellScale * (1.06 - b * 0.09);

      const ped = new THREE.Mesh(pedicelGeo, mats.bellStem);
      ped.position.set(pt.x, pt.y - 0.011, pt.z);
      sg.add(ped);

      const bell = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bell.position.set(pt.x, pt.y - 0.020, pt.z);
      bell.rotation.set(0.10 + b * 0.03, b * 0.8, -0.08);
      bell.scale.setScalar(sc);
      sg.add(bell);

      const st = new THREE.Mesh(stamenGeo, mats.stamen);
      st.position.set(pt.x, pt.y - 0.020 - 0.050 * sc, pt.z);
      st.scale.setScalar(sc);
      sg.add(st);
    }
    return sg;
  }

  // ===========================================================================
  // 1. 英雄道具 A：右侧前廊「玉瓷雕花发光北极铃兰花台」（R9 P1-F1：按 1.65m 主角比例缩放至 0.72 倍并微移 (3.05, 2.02)，盆口 0.83m / 花冠 1.26m 告别巨型花盆失真！）
  // ===========================================================================
  const bellflowerPedestal = new THREE.Group();
  bellflowerPedestal.name = 'hero_arctic_bellflower_pedestal';
  bellflowerPedestal.position.set(3.05, 0, 2.02);
  bellflowerPedestal.scale.setScalar(0.72);

  bellflowerPedestal.add(
    H.createContactShadowDecal(tracker, { w: 1.24, d: 1.24, opacity: 0.11, y: 0.009, color: 0x24384e })
  );

  // 八角阶梯雪瓷基座 + 车制凹槽细腰花柱 + 宽沿玉瓷承花钵
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.42, 0.07),
    new THREE.Vector2(0.36, 0.11),
    new THREE.Vector2(0.34, 0.16),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.20, 0.44),
    new THREE.Vector2(0.23, 0.50),
    new THREE.Vector2(0.19, 0.56),
    new THREE.Vector2(0.23, 0.72),
    new THREE.Vector2(0.35, 0.80),
    new THREE.Vector2(0.38, 0.86),
    new THREE.Vector2(0.28, 0.90),
    new THREE.Vector2(0.44, 1.00),
    new THREE.Vector2(0.50, 1.12),
    new THREE.Vector2(0.47, 1.15),
    new THREE.Vector2(0.41, 1.06),
    new THREE.Vector2(0.002, 1.03),
  ];
  const pedBodyGeo = new THREE.LatheGeometry(pedProfile, 28);
  pedBodyGeo.computeVertexNormals();
  weldLatheSeamNormals(pedBodyGeo, pedProfile.length, 28, true);
  const pedBody = new THREE.Mesh(
    tracker.geo(pedBodyGeo),
    mats.porcelainGlaze
  );
  pedBody.castShadow = true;
  pedBody.receiveShadow = true;
  bellflowerPedestal.add(pedBody);

  // 柱身香槟金箍环 + 中腰精工鎏金夹边皇家蓝釉嵌带（彻底告别蓝色橡皮筋！）
  const pedRings = [
    { y: 0.11, r: 0.365, mat: mats.champagneGold },
    { y: 0.86, r: 0.382, mat: mats.champagneGold },
    { y: 1.13, r: 0.495, mat: mats.champagneGold },
  ];
  for (let i = 0; i < pedRings.length; i++) {
    const rg = pedRings[i];
    const rMesh = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rg.r, 0.009, 8, 28)),
      rg.mat
    );
    rMesh.rotation.x = Math.PI * 0.5;
    rMesh.position.y = rg.y;
    bellflowerPedestal.add(rMesh);
  }
  // 冰瓷淡蓝釉雕纹嵌带（柔润天青冰瓷釉面 + 上下香槟金细压边 + 12 颗鎏金微珠饰）
  const enamelBand = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.228, 0.228, 0.056, 32, 1, true)),
    mats.royalEnamel
  );
  enamelBand.position.y = 0.50;
  const enamelGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.231, 0.0075, 8, 32));
  const enamelGoldTop = new THREE.Mesh(enamelGoldRimGeo, mats.champagneGold);
  enamelGoldTop.rotation.x = Math.PI * 0.5;
  enamelGoldTop.position.y = 0.530;
  const enamelGoldBot = new THREE.Mesh(enamelGoldRimGeo, mats.champagneGold);
  enamelGoldBot.rotation.x = Math.PI * 0.5;
  enamelGoldBot.position.y = 0.470;
  bellflowerPedestal.add(enamelBand, enamelGoldTop, enamelGoldBot);
  const studGeo = tracker.geo(new THREE.SphereGeometry(0.0072, 8, 6));
  for (let st = 0; st < 12; st++) {
    const sa = (st / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, mats.champagneGold);
    stud.position.set(Math.cos(sa) * 0.232, 0.50, Math.sin(sa) * 0.232);
    bellflowerPedestal.add(stud);
  }

  // 严格贴合白瓷盆内径（零白壁缝隙！）的微隆深棕褐颗粒营养土基座（roughness=0.95）+ 低矮贴地自然碎苔（彻底删除低模墨绿圆球团！）
  // 白瓷内壁线性插值：(r=0.41, y=1.06) -> (r=0.47, y=1.15)，在 y=1.115 处内壁精确半径 r=0.4467m、外壁 r=0.4975m
  // 营养土基座边缘设为 r=0.456m @ y=1.115（稳嵌入内壁 9mm 彻底零缝隙，且距外壁保留 41mm 绝不穿出），中心微隆至 y=1.151！
  const pedSoilGeos = createPottingSoilBedGeos(THREE, tracker, 0.456, 0.036, 0.085, 4421);
  const pedSoilMound = new THREE.Mesh(pedSoilGeos.soilGeo, mats.pottingSoilMat);
  pedSoilMound.name = 'pedestal_potting_soil_mound';
  pedSoilMound.position.y = 1.115;
  pedSoilMound.receiveShadow = true;
  pedSoilMound.userData = {
    isPottingSoil: true,
    rimRadius: 0.456,
    innerWallRadiusAtEdge: 0.4467,
    topEdgeY: 1.115,
    centerTopY: 1.151,
  };
  const pedMossPatches = new THREE.Mesh(pedSoilGeos.mossPatchGeo, mats.mossPatchMat);
  pedMossPatches.name = 'pedestal_moss_patches';
  pedMossPatches.position.y = 1.115;
  pedMossPatches.receiveShadow = true;
  const pedMossFuzz = new THREE.Mesh(pedSoilGeos.mossTuftGeo, mats.velvetMossFuzzMat);
  pedMossFuzz.name = 'pedestal_moss_tufts';
  pedMossFuzz.position.y = 1.115;
  bellflowerPedestal.add(pedSoilMound, pedMossPatches, pedMossFuzz);

  // 高拱喷泉弧线铃兰宽叶几何（陡峭高拱越过金边碗口 y=1.15/r=0.504，完全出沿后再优雅柔垂，0 顶点刺穿白瓷外壁！）
  const pedBroadLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.168, 0.62, 5, 11));
  {
    const blp = pedBroadLeafGeo.attributes.position;
    for (let i = 0; i < blp.count; i++) {
      const lx = blp.getX(i);
      const ly = blp.getY(i);
      const t = Math.max(0, Math.min(1, (ly + 0.31) / 0.62));
      const wProf = Math.sin(Math.pow(t, 0.60) * Math.PI) * (0.96 - 0.12 * t);
      const nx = lx * wProf * 1.05;
      const archY = 0.28 * Math.sin(Math.pow(t, 0.72) * Math.PI * 0.86) + 0.060 * t - 0.125 * Math.pow(t, 4.2);
      const reachZ = 0.46 * Math.pow(t, 1.18) + Math.abs(nx) * 0.12;
      blp.setXYZ(i, nx, archY, reachZ);
    }
    pedBroadLeafGeo.computeVertexNormals();
  }

  // 底层基部加密宽叶几何（紧凑托覆营养土与碗口内沿，叶基扎入土表并轻拱过金边，饱满自然零空洞）
  const pedCollarLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.152, 0.44, 5, 9));
  {
    const clp = pedCollarLeafGeo.attributes.position;
    for (let i = 0; i < clp.count; i++) {
      const lx = clp.getX(i);
      const ly = clp.getY(i);
      const t = Math.max(0, Math.min(1, (ly + 0.22) / 0.44));
      const wProf = Math.sin(Math.pow(t, 0.56) * Math.PI) * (0.98 - 0.10 * t);
      const nx = lx * wProf * 1.06;
      const archY = 0.16 * Math.sin(Math.pow(t, 0.70) * Math.PI * 0.88) + 0.032 * t - 0.085 * Math.pow(t, 4.0);
      const reachZ = 0.34 * Math.pow(t, 1.14) + Math.abs(nx) * 0.10;
      clp.setXYZ(i, nx, archY, reachZ);
    }
    pedCollarLeafGeo.computeVertexNormals();
  }

  // 底层 14 片紧贴土面的基部加密宽叶（形成饱满丰富的根冠层次，稳稳遮掩叶茎衔接处）
  for (let l = 0; l < 14; l++) {
    const a = (l / 14) * Math.PI * 2 + 0.19 + (l % 3) * 0.06;
    const rad = 0.185 + (l % 3) * 0.038;
    const collarLeaf = new THREE.Mesh(pedCollarLeafGeo, mats.bellLeaf);
    collarLeaf.position.set(Math.cos(a) * rad, 1.124 + (l % 2) * 0.008, Math.sin(a) * rad);
    collarLeaf.rotation.order = 'YXZ';
    collarLeaf.rotation.set(0.03 + (l % 3) * 0.035, -a + Math.PI * 0.5, (l % 2 === 0 ? 0.05 : -0.05));
    collarLeaf.scale.setScalar(0.88 + (l % 3) * 0.08);
    bellflowerPedestal.add(collarLeaf);
  }
  // 中圈 20 片高拱喷泉宽叶铃兰叶（叶基深植营养土，高拱越过金边碗口后轻垂于外侧，100% 零穿白瓷壁！）
  for (let l = 0; l < 20; l++) {
    const a = (l / 20) * Math.PI * 2 + (l % 2) * 0.09;
    const tilt = 0.03 + (l % 3) * 0.042;
    const rad = 0.125 + (l % 3) * 0.032;
    const leaf = new THREE.Mesh(pedBroadLeafGeo, mats.bellLeaf);
    leaf.position.set(Math.cos(a) * rad, 1.132 + (l % 2) * 0.010, Math.sin(a) * rad);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.set(tilt, -a + Math.PI * 0.5, (l % 2 === 0 ? 0.06 : -0.06));
    leaf.scale.setScalar(0.90 + (l % 3) * 0.08);
    bellflowerPedestal.add(leaf);
  }
  // 内圈 12 片高挺舒展护茎铃兰叶紧裹花茎，形成丰润立体叶冠
  for (let l = 0; l < 12; l++) {
    const a = (l / 12) * Math.PI * 2 + 0.24;
    const innerLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
    innerLeaf.position.set(Math.cos(a) * 0.078, 1.138, Math.sin(a) * 0.078);
    innerLeaf.rotation.order = 'YXZ';
    innerLeaf.rotation.set(0.10 + (l % 3) * 0.06, -a + Math.PI * 0.5, 0);
    innerLeaf.scale.setScalar(0.84 + (l % 2) * 0.10);
    bellflowerPedestal.add(innerLeaf);
  }

  // 8 条高分段平滑曲线垂藤（TubeGeometry 36 段 >= 24 段，centripetal 平滑曲线零折角）+ 8x10 3D 弯曲心形叶脉叶片（彻底消除折线与三角纸片！）
  const pedHeartLeafGeo = createNaturalHeartLeafGeo(THREE, tracker);
  const pedPetioleGeo = tracker.geo(new THREE.CylinderGeometry(0.0018, 0.0022, 0.022, 5));
  const pedBudGeo = tracker.geo(new THREE.SphereGeometry(0.011, 10, 8));
  const vineTangent = new THREE.Vector3();
  const vineOutDir = new THREE.Vector3();
  const vineSideDir = new THREE.Vector3();
  const vineBasisMat = new THREE.Matrix4();
  const vineQuat = new THREE.Quaternion();
  const vineLocalEuler = new THREE.Euler();
  const vineLocalQuat = new THREE.Quaternion();
  const vineDropSpecs = [0.34, 0.44, 0.28, 0.40, 0.32, 0.46, 0.30, 0.38];

  for (let tr = 0; tr < 8; tr++) {
    const ta = (tr / 8) * Math.PI * 2 + 0.22 + (tr % 2) * 0.08;
    const dropLen = vineDropSpecs[tr];
    const swaySign = tr % 2 === 0 ? 1 : -1;
    const trailPivot = new THREE.Group();
    trailPivot.name = `pedestal_trailing_vine_${tr}`;
    trailPivot.rotation.y = ta;

    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.28,  1.102, 0.000), // 根部深埋深棕营养土中
      new THREE.Vector3(0.39,  1.168, 0.004 * swaySign), // 破土平滑弧升
      new THREE.Vector3(0.492, 1.198, 0.010 * swaySign), // 丝滑高拱越过金边碗口 (y=1.15, r=0.504)
      new THREE.Vector3(0.546, 1.142, 0.015 * swaySign), // 圆润转出至瓷壁外侧（0 折角！）
      new THREE.Vector3(0.558, 1.035 - dropLen * 0.24, 0.024 * swaySign),
      new THREE.Vector3(0.548, 1.035 - dropLen * 0.62, -0.018 * swaySign),
      new THREE.Vector3(0.532, 1.035 - dropLen,        0.014 * swaySign),
    ], false, 'centripetal', 0.5);

    const vineStemGeo = tracker.geo(new THREE.TubeGeometry(vineCurve, 36, 0.0052, 8, false));
    const vineStem = new THREE.Mesh(vineStemGeo, mats.bellStem);
    vineStem.userData = { isPedestalTrailingVine: true, tubularSegments: 36 };
    trailPivot.add(vineStem);

    const leafCount = 9 + (tr % 2);
    for (let k = 0; k < leafCount; k++) {
      const u = 0.28 + (k / (leafCount - 1)) * 0.68;
      const pt = vineCurve.getPoint(u);
      vineCurve.getTangent(u, vineTangent).normalize();
      const side = k % 2 === 0 ? 1 : -1;

      // 基于曲线切线构造顺滑外展坐标系，使每片心形叶自然贴茎向瓷壁外侧优雅舒展
      vineOutDir.set(1, 0.16, side * 0.36).normalize();
      vineSideDir.crossVectors(vineTangent, vineOutDir).normalize();
      vineOutDir.crossVectors(vineSideDir, vineTangent).normalize();
      vineBasisMat.makeBasis(vineSideDir, vineTangent, vineOutDir);
      vineQuat.setFromRotationMatrix(vineBasisMat);

      const leafScale = (1.06 - (k / leafCount) * 0.42) * (0.94 + (tr % 3) * 0.05);
      const petiole = new THREE.Mesh(pedPetioleGeo, mats.bellStem);
      petiole.position.set(pt.x + 0.008, pt.y - 0.003, pt.z + side * 0.008);
      petiole.rotation.set(side * 0.65, 0, -0.78);
      trailPivot.add(petiole);

      const ivLeaf = new THREE.Mesh(pedHeartLeafGeo, mats.pedVineLeafMat);
      ivLeaf.position.set(pt.x + 0.015, pt.y - 0.005, pt.z + side * 0.015);
      vineLocalEuler.set(0.32 + (k % 3) * 0.10, side * 0.46, side * 0.28);
      vineLocalQuat.setFromEuler(vineLocalEuler);
      ivLeaf.quaternion.copy(vineQuat).multiply(vineLocalQuat);
      ivLeaf.scale.setScalar(leafScale);
      trailPivot.add(ivLeaf);

      if (k === 3 || k === leafCount - 2) {
        const bud = new THREE.Mesh(pedBudGeo, mats.heroBellMat);
        bud.position.set(pt.x + 0.022, pt.y - 0.014, pt.z + side * 0.020);
        trailPivot.add(bud);
      }
    }
    bellflowerPedestal.add(trailPivot);
  }

  // 7 枝高矮错落 S 型垂茎的晶莹北极铃兰（39 朵 16 边微卷口精致花铃，稳植于微隆营养土 y=1.132！）
  const heroStemPivots = [];
  const heroStemSpecs = [
    { x:  0.00, z:  0.00, yaw: 0.35, h: 0.64, r: 0.25, bells: 6, sc: 1.04 },
    { x: -0.14, z:  0.08, yaw: 1.25, h: 0.56, r: 0.28, bells: 6, sc: 0.96 },
    { x:  0.15, z:  0.09, yaw: 2.30, h: 0.58, r: 0.27, bells: 6, sc: 0.98 },
    { x: -0.15, z: -0.12, yaw: 3.35, h: 0.52, r: 0.26, bells: 5, sc: 0.92 },
    { x:  0.14, z: -0.11, yaw: 4.45, h: 0.54, r: 0.26, bells: 5, sc: 0.94 },
    { x:  0.02, z:  0.17, yaw: 5.45, h: 0.48, r: 0.24, bells: 5, sc: 0.90 },
    { x: -0.04, z: -0.16, yaw: 0.85, h: 0.60, r: 0.24, bells: 6, sc: 0.96 },
  ];
  for (let i = 0; i < heroStemSpecs.length; i++) {
    const hs = heroStemSpecs[i];
    const pivot = new THREE.Group();
    pivot.position.set(hs.x, 1.132, hs.z);
    pivot.rotation.y = hs.yaw;
    pivot.rotation.x = 0.08;
    pivot.add(buildBellflowerSprig(hs.h, hs.r, hs.bells, hs.sc));
    bellflowerPedestal.add(pivot);
    heroStemPivots.push({ pivot, baseRx: 0.08, phase: i * 0.92 });
  }

  // 极克制柔和的铃兰顶微光晕（交互轻嗅时脉冲亮起，默认不泛白雾）
  const pedHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xbaf2ff,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pedHalo = new THREE.Sprite(pedHaloMat);
  pedHalo.position.set(0, 1.56, 0);
  pedHalo.scale.set(1.15, 1.15, 1);
  bellflowerPedestal.add(pedHalo);

  group.add(bellflowerPedestal);

  // ===========================================================================
  // 2. 英雄道具 B：左侧前廊「艾诺的温室修剪工作台」（x: -2.35, z: 2.28）
  //    升级点：柔边扇贝蕾丝波浪垂布、下层 4 盆迷你育苗留足 >22cm 净空零穿模、
  //    紫铜水壶与低自发光玻璃罩错开且关半空茶雾，彻底消灭切穿铜壶嘴的淡蓝光圈！
  // ===========================================================================
  const ainoTable = new THREE.Group();
  ainoTable.name = 'hero_aino_pruning_table';
  ainoTable.position.set(-2.35, 0, 2.28);
  ainoTable.rotation.y = 0.16;

  ainoTable.add(
    H.createContactShadowDecal(tracker, { w: 2.28, d: 1.18, opacity: 0.11, shape: 'rect', y: 0.009, color: 0x24384e })
  );

  // 2a. R9 P2-F1 枫丹皇家植物学工作台：圆角倒角 ExtrudeGeometry 蜜糖胡桃木台面 + 雪瓷大理石嵌面 + 香槟金嵌丝边框 + 双面真凹框抽屉与黄铜圆环拉手 + 象牙白车削柱腿与卷草托臂 + 护栏格栅下层架！
  const tableW = 1.94;
  const tableD = 0.84;
  const tableH = 0.80;

  function makeBeveledTableShapeGeo(w, d, depth, bevel, cr = 0.08) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const r = Math.min(cr, hw * 0.45, hd * 0.45);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + r, -hd);
    sh.lineTo(hw - r, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + r);
    sh.lineTo(hw, hd - r);
    sh.quadraticCurveTo(hw, hd, hw - r, hd);
    sh.lineTo(-hw + r, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - r);
    sh.lineTo(-hw, -hd + r);
    sh.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 8,
    }));
    g.rotateX(Math.PI * 0.5);
    return g;
  }

  const topFrame = new THREE.Mesh(
    makeBeveledTableShapeGeo(tableW - 0.028, tableD - 0.028, 0.038, 0.014, 0.075),
    mats.walnutWood
  );
  topFrame.position.y = tableH - 0.010;
  topFrame.castShadow = true;
  topFrame.receiveShadow = true;

  const topGoldInlay = new THREE.Mesh(
    makeBeveledTableShapeGeo(tableW - 0.095, tableD - 0.095, 0.008, 0.003, 0.052),
    mats.champagneGold
  );
  topGoldInlay.position.y = tableH + 0.004;

  const topMarble = new THREE.Mesh(
    makeBeveledTableShapeGeo(tableW - 0.125, tableD - 0.125, 0.010, 0.003, 0.046),
    mats.porcelainGlaze
  );
  topMarble.position.y = tableH + 0.006;
  topMarble.receiveShadow = true;

  // 象牙白漆雕花围裙箱体 + 上下香槟金线脚压边
  const apron = new THREE.Mesh(
    makeBeveledTableShapeGeo(tableW - 0.19, tableD - 0.17, 0.105, 0.008, 0.042),
    mats.ivoryLacquer
  );
  apron.position.y = tableH - 0.048;
  const apronBotBead = new THREE.Mesh(
    makeBeveledTableShapeGeo(tableW - 0.165, tableD - 0.145, 0.012, 0.003, 0.046),
    mats.champagneGold
  );
  apronBotBead.position.y = tableH - 0.156;
  ainoTable.add(topFrame, topGoldInlay, topMarble, apron, apronBotBead);

  // 前后双面各 2 只真凹框雕花抽屉（胡桃木抽面 + 香槟金细嵌框 + 椭圆形鎏金盾牌底片 + 垂坠黄铜圆环拉手）
  const drawerFaceGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.078, 0.016));
  const drawerGoldFrameGeo = tracker.geo(new THREE.BoxGeometry(0.65, 0.088, 0.010));
  const drawerEscutcheonGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 14));
  drawerEscutcheonGeo.rotateX(Math.PI * 0.5);
  const drawerPullRingGeo = tracker.geo(new THREE.TorusGeometry(0.018, 0.0042, 8, 16));
  [-1, 1].forEach((zDir) => {
    const faceZ = zDir * (tableD * 0.5 - 0.082);
    [-0.43, 0.43].forEach((dx) => {
      const dGold = new THREE.Mesh(drawerGoldFrameGeo, mats.champagneGold);
      dGold.position.set(dx, tableH - 0.100, faceZ + zDir * 0.003);
      const dFace = new THREE.Mesh(drawerFaceGeo, mats.walnutWood);
      dFace.position.set(dx, tableH - 0.100, faceZ + zDir * 0.008);
      const esc = new THREE.Mesh(drawerEscutcheonGeo, mats.champagneGold);
      esc.scale.set(1.45, 0.78, 1.0);
      esc.position.set(dx, tableH - 0.100, faceZ + zDir * 0.018);
      const pull = new THREE.Mesh(drawerPullRingGeo, mats.champagneGold);
      pull.position.set(dx, tableH - 0.114, faceZ + zDir * 0.024);
      pull.rotation.x = zDir * 0.24;
      ainoTable.add(dGold, dFace, esc, pull);
    });
  });

  // 下层象牙白边框 + 蜜糖胡桃木透风格栅置物架 + 香槟金微型护栏杆
  const lowerShelf = new THREE.Mesh(
    makeBeveledTableShapeGeo(tableW - 0.24, tableD - 0.22, 0.024, 0.005, 0.036),
    mats.ivoryLacquer
  );
  lowerShelf.position.y = 0.232;
  lowerShelf.receiveShadow = true;
  ainoTable.add(lowerShelf);
  for (let sl = -0.70; sl <= 0.71; sl += 0.14) {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.086, 0.008, tableD - 0.30)), mats.walnutWood);
    slat.position.set(sl, 0.236, 0);
    ainoTable.add(slat);
  }
  // 四周优雅香槟金护栏细杆与立柱（环护下层 4 盆迷你育苗）
  const galW = tableW - 0.28;
  const galD = tableD - 0.26;
  const galBarFB = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.0055, galW, 8));
  galBarFB.rotateZ(Math.PI * 0.5);
  const galBarLR = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.0055, galD, 8));
  galBarLR.rotateX(Math.PI * 0.5);
  const galPostGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.008, 0.056, 8));
  [-galD * 0.5, galD * 0.5].forEach((gz) => {
    const bar = new THREE.Mesh(galBarFB, mats.champagneGold);
    bar.position.set(0, 0.282, gz);
    ainoTable.add(bar);
  });
  [-galW * 0.5, galW * 0.5].forEach((gx) => {
    const bar = new THREE.Mesh(galBarLR, mats.champagneGold);
    bar.position.set(gx, 0.282, 0);
    ainoTable.add(bar);
  });
  [[-galW * 0.5, -galD * 0.5], [galW * 0.5, -galD * 0.5], [-galW * 0.5, galD * 0.5], [galW * 0.5, galD * 0.5], [0, -galD * 0.5], [0, galD * 0.5]].forEach(([px, pz]) => {
    const gp = new THREE.Mesh(galPostGeo, mats.champagneGold);
    gp.position.set(px, 0.258, pz);
    ainoTable.add(gp);
  });

  // 四条枫丹象牙白漆精雕宝瓶车花桌腿 + 香槟金铜脚套 + 雕花卷草角托臂
  const legGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.025, 0.0),
    new THREE.Vector2(0.030, 0.055),
    new THREE.Vector2(0.021, 0.13),
    new THREE.Vector2(0.036, 0.23),
    new THREE.Vector2(0.025, 0.34),
    new THREE.Vector2(0.031, 0.50),
    new THREE.Vector2(0.044, 0.60),
    new THREE.Vector2(0.035, 0.68),
    new THREE.Vector2(0.042, 0.76),
  ], 18));
  const sabotGeo = tracker.geo(new THREE.CylinderGeometry(0.031, 0.027, 0.068, 14));
  const collarRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.0065, 8, 18));
  const cornerScrollGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.52, 0),
    new THREE.Vector3(0.072, 0.56, 0),
    new THREE.Vector3(0.115, 0.63, 0),
    new THREE.Vector3(0.142, 0.64, 0),
  ]), 12, 0.0085, 6, false));
  const legCapBlockGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.115, 0.088));

  [[-0.84, -0.30], [0.84, -0.30], [-0.84, 0.30], [0.84, 0.30]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.ivoryLacquer);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const capBlock = new THREE.Mesh(legCapBlockGeo, mats.walnutWood);
    capBlock.position.set(lx, tableH - 0.100, lz);
    const sabot = new THREE.Mesh(sabotGeo, mats.champagneGold);
    sabot.position.set(lx, 0.034, lz);
    const colA = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    colA.rotation.x = Math.PI * 0.5;
    colA.position.set(lx, 0.60, lz);
    const colB = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    colB.rotation.x = Math.PI * 0.5;
    colB.scale.setScalar(0.86);
    colB.position.set(lx, 0.23, lz);
    const scrollX = new THREE.Mesh(cornerScrollGeo, mats.champagneGold);
    scrollX.position.set(lx, 0, lz);
    scrollX.rotation.y = lx < 0 ? 0 : Math.PI;
    ainoTable.add(leg, capBlock, sabot, colA, colB, scrollX);
  });

  // 2b. 温润米白亚麻波浪垂坠蕾丝桌巾（圆润过桌沿折角 + 立体软褶 + 48 段波形几何清晰扇贝蕾丝边！）
  const runnerTop = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.16, tableD + 0.012)),
    mats.linenRunner
  );
  runnerTop.rotation.x = -Math.PI * 0.5;
  runnerTop.position.set(0.06, tableH + 0.012, 0);

  function createScallopedDropGeo(width, dropH) {
    const g = tracker.geo(new THREE.PlaneGeometry(width, dropH, 48, 8));
    const p = g.attributes.position;
    const scallopCount = 18;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const downT = Math.max(0, Math.min(1, 0.5 - y / dropH));
      const uNorm = Math.max(0, Math.min(1, (x + width * 0.5) / width));
      // 上端平滑包覆桌缘圆角，下摆自然柔波垂褶 + 真实 3D 扇贝波形蕾丝底边
      const rollover = -Math.pow(Math.max(0, 1.0 - downT * 5.0), 2.0) * 0.012;
      const ripple = Math.sin(x * 11.5) * 0.024 * downT * downT + Math.cos(x * 20.0) * 0.008 * downT;
      const hemMask = Math.max(0, (downT - 0.72) / 0.28);
      const scallopArch = Math.abs(Math.sin(uNorm * scallopCount * Math.PI));
      const scallopedY = y - scallopArch * 0.022 * hemMask + (1.0 - scallopArch) * 0.010 * hemMask;
      p.setXYZ(i, x, scallopedY, rollover + ripple + downT * 0.016);
    }
    g.computeVertexNormals();
    return g;
  }
  const runnerDropGeo = createScallopedDropGeo(1.16, 0.23);
  const runnerDropBack = new THREE.Mesh(runnerDropGeo, mats.linenRunner);
  runnerDropBack.position.set(0.06, tableH - 0.098, -(tableD * 0.5 + 0.012));
  runnerDropBack.rotation.y = Math.PI;
  const runnerDropFront = new THREE.Mesh(runnerDropGeo, mats.linenRunner);
  runnerDropFront.position.set(0.06, tableH - 0.098, tableD * 0.5 + 0.012);
  ainoTable.add(runnerTop, runnerDropBack, runnerDropFront);

  const surfaceY = tableH + 0.015;

  // 2c. 精致紫铜长嘴洒水壶（R9 P1-F2：缩放至 0.84 倍并顺转壶嘴向桌内前侧，彻底杜绝壶嘴探出桌左沿！）
  const copperCan = new THREE.Group();
  copperCan.position.set(-0.62, surfaceY, 0.06);
  copperCan.rotation.y = -Math.PI + 1.05;
  copperCan.scale.setScalar(0.84);

  const canBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.112, 0.0),
    new THREE.Vector2(0.126, 0.025),
    new THREE.Vector2(0.120, 0.15),
    new THREE.Vector2(0.104, 0.25),
    new THREE.Vector2(0.086, 0.28),
    new THREE.Vector2(0.094, 0.29),
    new THREE.Vector2(0.078, 0.29),
  ], 22));
  const canBodyMesh = new THREE.Mesh(canBodyGeo, mats.burnishedCopper);
  canBodyMesh.castShadow = true;
  const canRimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.090, 0.006, 8, 22)), mats.champagneGold);
  canRimRing.rotation.x = Math.PI * 0.5;
  canRimRing.position.y = 0.285;

  const canSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.092, 0.055, 0),
    new THREE.Vector3(0.20, 0.12, 0),
    new THREE.Vector3(0.31, 0.22, 0),
    new THREE.Vector3(0.39, 0.285, 0),
  ]);
  const canSpoutMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canSpoutCurve, 16, 0.013, 8, false)),
    mats.burnishedCopper
  );
  const canRose = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.012, 0.0),
      new THREE.Vector2(0.036, 0.032),
      new THREE.Vector2(0.034, 0.040),
      new THREE.Vector2(0.002, 0.042),
    ], 14)),
    mats.champagneGold
  );
  canRose.position.set(0.405, 0.296, 0);
  canRose.rotation.z = -0.82;

  const canHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.078, 0.27, 0),
    new THREE.Vector3(-0.17, 0.30, 0),
    new THREE.Vector3(-0.22, 0.18, 0),
    new THREE.Vector3(-0.17, 0.06, 0),
    new THREE.Vector3(-0.11, 0.035, 0),
  ]);
  const canHandleMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canHandleCurve, 16, 0.011, 8, false)),
    mats.burnishedCopper
  );
  const canTopHandle = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.27, 0),
      new THREE.Vector3(0.0, 0.39, 0),
      new THREE.Vector3(0.085, 0.27, 0),
    ]), 14, 0.009, 8, false)),
    mats.champagneGold
  );
  copperCan.add(
    canBodyMesh,
    canRimRing,
    canSpoutMesh,
    canRose,
    canHandleMesh,
    canTopHandle,
    H.createContactShadowDecal(tracker, { w: 0.32, d: 0.32, opacity: 0.10, y: 0.004, color: 0x24384e })
  );
  ainoTable.add(copperCan);

  // 2d. 锻钢园艺修枝剪 + 新剪北极铃兰嫩枝 + 麻绳线轴
  const shearsGroup = new THREE.Group();
  shearsGroup.position.set(-0.26, surfaceY + 0.006, 0.24);
  shearsGroup.rotation.y = 0.58;
  const bladeGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.006, 0.020));
  const bladeA = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeA.position.set(0.045, 0, 0.012);
  bladeA.rotation.y = -0.22;
  const bladeB = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeB.position.set(0.045, 0.004, -0.012);
  bladeB.rotation.y = 0.22;
  const pivotBolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 10)), mats.champagneGold);
  const gripLoopGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.006, 6, 16));
  const gripA = new THREE.Mesh(gripLoopGeo, mats.champagneGold);
  gripA.rotation.x = Math.PI * 0.5;
  gripA.position.set(-0.068, 0, 0.032);
  const gripB = new THREE.Mesh(gripLoopGeo, mats.champagneGold);
  gripB.rotation.x = Math.PI * 0.5;
  gripB.position.set(-0.068, 0.004, -0.032);
  shearsGroup.add(bladeA, bladeB, pivotBolt, gripA, gripB);
  ainoTable.add(shearsGroup);

  // 剪枝北极铃兰稳妥收回桌面内侧（z = 0.14，横斜平放 rotation.y = 1.15，全部顶点严格 z <= 0.36 100% 零穿桌布！）
  const clippedSprig = buildBellflowerSprig(0.24, 0.10, 3, 0.60);
  clippedSprig.position.set(-0.14, surfaceY + 0.036, 0.14);
  clippedSprig.rotation.order = 'YXZ';
  clippedSprig.rotation.set(0.06, 1.15, -Math.PI * 0.47);
  ainoTable.add(clippedSprig);

  const twineSpool = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.070, 14)),
    mats.twine
  );
  twineSpool.position.set(-0.52, surfaceY + 0.035, 0.24);
  ainoTable.add(twineSpool);

  // 2e. 透明玻璃铃兰标本罩（稳置 x=-0.30, z=-0.22，左避紫铜壶、右留白于修剪笔记！）
  const clocheGroup = new THREE.Group();
  clocheGroup.position.set(-0.30, surfaceY, -0.22);
  const clocheBase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.118, 0.128, 0.026, 20)),
    mats.walnutDark
  );
  clocheBase.position.y = 0.013;
  const clocheRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.005, 6, 22)), mats.champagneGold);
  clocheRimGold.rotation.x = Math.PI * 0.5;
  clocheRimGold.position.y = 0.026;
  const clocheDome = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.106, 0.025),
      new THREE.Vector2(0.106, 0.255),
      new THREE.Vector2(0.096, 0.312),
      new THREE.Vector2(0.068, 0.352),
      new THREE.Vector2(0.030, 0.368),
      new THREE.Vector2(0.010, 0.372),
      new THREE.Vector2(0.018, 0.392),
      new THREE.Vector2(0.002, 0.402),
    ], 22)),
    mats.clocheGlass
  );
  clocheDome.renderOrder = 5;

  const specStem = buildBellflowerSprig(0.25, 0.075, 4, 0.62);
  specStem.position.set(-0.018, 0.026, -0.01);
  const specLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
  specLeaf.position.set(0.015, 0.028, 0.01);
  specLeaf.scale.setScalar(0.38);
  specLeaf.rotation.set(0.16, 1.8, 0);

  clocheGroup.add(
    clocheBase,
    clocheRimGold,
    specStem,
    specLeaf,
    clocheDome,
    H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.10, y: 0.004, color: 0x24384e })
  );
  ainoTable.add(clocheGroup);

  // 2f. 艾诺的精装温室修剪笔记与植物图鉴叠书 + 精致白瓷茶具（茶碟与摊开书页严格净距 >= 13cm，彻底零重叠！）
  const ainoLedger = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    leaning: 0,
    bookmark: true,
    withShadow: false,
    scale: 0.60,
    seed: 604,
  });
  ainoLedger.position.set(-0.04, surfaceY, -0.02);
  ainoLedger.rotation.y = 0.06;
  ainoTable.add(ainoLedger);

  const conservatoryTea = H.createTeaServiceSet(tracker, {
    scale: 0.62,
    includeStand: false,
    cups: 2,
    laceDoily: false,
    withSteam: false,
    porcelainColor: 0xf4f9ff,
    goldColor: 0xe2c47c,
    accentBlue: 0x1658eb,
  });
  conservatoryTea.position.set(0.68, surfaceY, -0.04);
  conservatoryTea.rotation.y = 0.22;
  ainoTable.add(conservatoryTea);

  // 2g. 下层置物架 4 盆迷你铃兰小育苗（精细缩小至 sc 0.62~0.72，顶部距桌底裙边留足 > 23cm 清爽净空，100% 零穿模！）
  const seedlingPotGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.078, 0.13),
    new THREE.Vector2(0.086, 0.136),
    new THREE.Vector2(0.086, 0.155),
    new THREE.Vector2(0.072, 0.155),
  ], 14));
  const seedlingSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.070, 0.064, 0.018, 12));
  const seedlingSpecs = [
    { x: -0.58, z:  0.04, sc: 0.72 },
    { x: -0.24, z: -0.05, sc: 0.64 },
    { x:  0.22, z:  0.05, sc: 0.68 },
    { x:  0.54, z: -0.04, sc: 0.70 },
  ];
  for (let i = 0; i < seedlingSpecs.length; i++) {
    const sp = seedlingSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0.240, sp.z);
    pg.scale.setScalar(sp.sc);
    pg.add(new THREE.Mesh(seedlingPotGeo, mats.terracotta));
    const pSoil = new THREE.Mesh(seedlingSoilGeo, mats.dampSoil);
    pSoil.position.y = 0.135;
    pg.add(pSoil);
    // 2 片小巧嫩绿铃兰幼叶（总高严格 <= 0.24m，远离桌底裙边 0.66m！）
    for (let l = 0; l < 2; l++) {
      const sl = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      sl.position.y = 0.138;
      sl.rotation.set(0.24, l * Math.PI + i * 0.7, 0);
      sl.scale.setScalar(0.24);
      pg.add(sl);
    }
    ainoTable.add(pg);
  }

  // 查看艾诺工作台交互触发时的暖金微光晕（默认 opacity 0.0）
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.12, surfaceY + 0.34, 0.02);
  ledgerGlow.scale.set(1.25, 1.05, 1);
  ainoTable.add(ledgerGlow);

  group.add(ainoTable);
  updaters.push((dt, elapsed) => {
    conservatoryTea.update(elapsed);
    ainoLedger.update(elapsed);
  });

  // ===========================================================================
  // 3. 东西外翼对称白瓷铃兰花钵（焊缝转背 + 3D 绒感苔丘 + 高拱铃兰叶零穿瓷壁！）
  // ===========================================================================
  const wingUrnPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.13, 0.16),
    new THREE.Vector2(0.26, 0.34),
    new THREE.Vector2(0.32, 0.50),
    new THREE.Vector2(0.29, 0.53),
    new THREE.Vector2(0.24, 0.46),
  ];
  const wingUrnRaw = new THREE.LatheGeometry(wingUrnPts, 24);
  wingUrnRaw.computeVertexNormals();
  weldLatheSeamNormals(wingUrnRaw, wingUrnPts.length, 24, true);
  const wingUrnGeo = tracker.geo(wingUrnRaw);
  const wingSoilGeos = createPottingSoilBedGeos(THREE, tracker, 0.278, 0.022, 0.052, 7319);

  [-11.4, 11.4].forEach((wx, wi) => {
    const ug = new THREE.Group();
    ug.position.set(wx, 0, 2.34);
    ug.add(
      new THREE.Mesh(wingUrnGeo, mats.porcelainGlaze),
      H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.12, y: 0.009, color: 0x24384e })
    );
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.305, 0.010, 8, 26)), mats.champagneGold);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.51;
    ug.add(rim);

    const wSoil = new THREE.Mesh(wingSoilGeos.soilGeo, mats.pottingSoilMat);
    wSoil.position.y = 0.502;
    const wMossPatch = new THREE.Mesh(wingSoilGeos.mossPatchGeo, mats.mossPatchMat);
    wMossPatch.position.y = 0.502;
    const wMossFuzz = new THREE.Mesh(wingSoilGeos.mossTuftGeo, mats.velvetMossFuzzMat);
    wMossFuzz.position.y = 0.502;
    ug.add(wSoil, wMossPatch, wMossFuzz);

    // 钵内立体北极铃兰簇（高拱叶越过金边碗口，零穿瓷壁）
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2 + wi * 0.5;
      const sprig = buildBellflowerSprig(0.42, 0.22, 4, 0.85);
      sprig.position.set(Math.cos(sa) * 0.08, 0.514, Math.sin(sa) * 0.08);
      sprig.rotation.y = sa;
      ug.add(sprig);
      const lf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      lf.position.set(Math.cos(sa) * 0.08, 0.518, Math.sin(sa) * 0.08);
      lf.rotation.order = 'YXZ';
      lf.rotation.set(0.14, -sa + Math.PI * 0.5, 0);
      lf.scale.setScalar(0.62);
      ug.add(lf);
    }
    group.add(ug);
  });

  // ===========================================================================
  // 4. 4 盏悬垂花篮（左右外篮内收至 x=±7.0 并下沉至 y=5.20，彻底避开左右顶部 HUD 与吊灯细铜杆！）
  //    3 根吊链精确锚定篮口外缘 r=0.56, y=0.37 鎏金环并四元数精确汇聚于主链底端挂钩 y=1.18，100% 零穿模！
  // ===========================================================================
  const basketBowlPts = [
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.14, 0.015),
    new THREE.Vector2(0.30, 0.065),
    new THREE.Vector2(0.46, 0.18),
    new THREE.Vector2(0.55, 0.34),
    new THREE.Vector2(0.57, 0.38),
    new THREE.Vector2(0.52, 0.39),
    new THREE.Vector2(0.46, 0.24),
    new THREE.Vector2(0.002, 0.12),
  ];
  const basketBowlRaw = new THREE.LatheGeometry(basketBowlPts, 24);
  basketBowlRaw.computeVertexNormals();
  weldLatheSeamNormals(basketBowlRaw, basketBowlPts.length, 24, true);
  const basketBowlGeo = tracker.geo(basketBowlRaw);
  const basketMossFillGeo = tracker.geo(new THREE.SphereGeometry(0.51, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
  basketMossFillGeo.scale(1.0, 0.34, 1.0);
  const basketRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.02, 0.0),
    new THREE.Vector3(0.30, 0.05, 0.0),
    new THREE.Vector3(0.49, 0.19, 0.0),
    new THREE.Vector3(0.58, 0.37, 0.0),
  ]);
  const basketRibGeo = tracker.geo(new THREE.TubeGeometry(basketRibCurve, 12, 0.014, 6, false));
  const basketBottomFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.22),
    new THREE.Vector2(0.026, -0.14),
    new THREE.Vector2(0.058, -0.07),
    new THREE.Vector2(0.042, -0.02),
    new THREE.Vector2(0.076, 0.01),
  ], 12));

  // 对称弧形高差排布：外侧两篮内收至 x=±7.0, dropY=-5.25（篮底 y=5.20），彻底离开左右 HUD 与吊灯杆 >=15.6% 屏宽；
  // 内侧两篮位于 x=±3.5, dropY=-4.75（篮底 y=5.70），呼应玻璃穹顶拱弧；主链严格止于三链汇聚挂钩 y=1.18！
  const hookLocalY = 1.18;
  const rimAnchorR = 0.56;
  const rimAnchorY = 0.37;
  const hangerChainLen = Math.hypot(rimAnchorR, hookLocalY - rimAnchorY); // ~0.9847m

  const basketSpecs = [
    { x: -7.0, dropY: -5.25, z: -6.95 },
    { x: -3.5, dropY: -4.75, z: -6.95 },
    { x:  3.5, dropY: -4.75, z: -6.95 },
    { x:  7.0, dropY: -5.25, z: -6.95 },
  ];
  const chainGeoOuter = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, -(-5.25 + hookLocalY), 6));
  const chainGeoInner = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, -(-4.75 + hookLocalY), 6));
  const hangerChainGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, hangerChainLen, 6));
  const rimEyeletGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 12));
  const hookRingGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.011, 8, 16));
  const hookKnobGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 8));
  const basketRimGeo = tracker.geo(new THREE.TorusGeometry(0.57, 0.024, 8, 28));
  basketRimGeo.rotateX(Math.PI * 0.5);
  const basketMidBandGeo = tracker.geo(new THREE.TorusGeometry(0.47, 0.015, 6, 24));
  basketMidBandGeo.rotateX(Math.PI * 0.5);
  const basketLowerBandGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.013, 6, 20));
  basketLowerBandGeo.rotateX(Math.PI * 0.5);

  const basketRoseGeo = createBasketRoseGeo(THREE, tracker);
  const basketHydGeo = createBasketHydrangeaGeo(THREE, tracker);
  const basketFoliageCardGeo = createBasketFoliageCardGeo(THREE, tracker, 0.40, 0.44);
  const basketTrailCardGeo = createBasketTrailCardGeo(THREE, tracker, 0.38, 0.88);
  const upVec = new THREE.Vector3(0, 1, 0);
  const chainStart = new THREE.Vector3();
  const chainEnd = new THREE.Vector3(0, hookLocalY, 0);
  const chainDir = new THREE.Vector3();
  const chainMid = new THREE.Vector3();

  const hangingBaskets = [];
  for (let i = 0; i < basketSpecs.length; i++) {
    const bs = basketSpecs[i];
    const mainChainLen = -(bs.dropY + hookLocalY);
    const isOuter = i === 0 || i === basketSpecs.length - 1;
    const pivot = new THREE.Group();
    pivot.position.set(bs.x, 10.45, bs.z);

    // 顶部纵梁鎏金锚环 + 主悬链（严格止于三链汇聚挂钩节点！）
    const topAnchor = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.06, 0.014, 6, 14)), mats.champagneGold);
    const topChain = new THREE.Mesh(isOuter ? chainGeoOuter : chainGeoInner, mats.champagneGold);
    topChain.position.y = -mainChainLen * 0.5;
    pivot.add(topAnchor, topChain);

    const basketBody = new THREE.Group();
    basketBody.position.y = bs.dropY;

    // 实体雪瓷编织雕花托碗 + 内衬丝绒苔藓垫 + 12 肋雪白锻铁笼骨 + 三层鎏金箍环 + 底部鎏金花蕾尖饰
    basketBody.add(new THREE.Mesh(basketBowlGeo, mats.basketBowlPorcelain));
    const mossFill = new THREE.Mesh(basketMossFillGeo, mats.pedMossMat);
    mossFill.position.y = 0.33;
    basketBody.add(mossFill);
    for (let r = 0; r < 12; r++) {
      const rib = new THREE.Mesh(basketRibGeo, mats.snowIron);
      rib.rotation.y = (r / 12) * Math.PI * 2;
      basketBody.add(rib);
    }
    const bRim = new THREE.Mesh(basketRimGeo, mats.champagneGold);
    bRim.position.y = rimAnchorY;
    const bMid = new THREE.Mesh(basketMidBandGeo, mats.champagneGold);
    bMid.position.y = 0.19;
    const bLow = new THREE.Mesh(basketLowerBandGeo, mats.champagneGold);
    bLow.position.y = 0.075;
    const bFinial = new THREE.Mesh(basketBottomFinialGeo, mats.champagneGold);
    basketBody.add(bRim, bMid, bLow, bFinial);

    // 3 根吊链起点精确锁定于篮口外缘 r=0.56, y=0.37 鎏金小环，四元数精确汇聚于 y=1.18 挂钩节点
    const hookRing = new THREE.Mesh(hookRingGeo, mats.champagneGold);
    hookRing.position.set(0, hookLocalY, 0);
    const hookKnob = new THREE.Mesh(hookKnobGeo, mats.champagneGold);
    hookKnob.position.set(0, hookLocalY - 0.036, 0);
    basketBody.add(hookRing, hookKnob);

    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2 + Math.PI / 6;
      const sx = Math.cos(a) * rimAnchorR;
      const sz = Math.sin(a) * rimAnchorR;

      const eyelet = new THREE.Mesh(rimEyeletGeo, mats.champagneGold);
      eyelet.position.set(sx, rimAnchorY + 0.014, sz);
      eyelet.rotation.y = -a;
      basketBody.add(eyelet);

      chainStart.set(sx, rimAnchorY + 0.01, sz);
      chainDir.copy(chainEnd).sub(chainStart).normalize();
      chainMid.copy(chainStart).add(chainEnd).multiplyScalar(0.5);

      const hc = new THREE.Mesh(hangerChainGeo, mats.champagneGold);
      hc.position.copy(chainMid);
      hc.quaternion.setFromUnitVectors(upVec, chainDir);
      basketBody.add(hc);
    }

    // 满溢式饱满垂瀑花球：54 片叶脉弯曲叶满溢篮沿 + 18 朵雕塑白玫瑰 + 18 团多瓣冰蓝绣球 + 10 串繁密铃兰垂瀑
    const bouquetDome = new THREE.Group();
    bouquetDome.position.y = 0.35;

    // 外圈 22 片弯曲常春藤/蕨叶叶簇卡环绕篮沿蓬松溢满
    for (let f = 0; f < 22; f++) {
      const fa = (f / 22) * Math.PI * 2 + i * 0.25;
      const rad = 0.38 + (f % 3) * 0.075;
      const card = new THREE.Mesh(basketFoliageCardGeo, mats.basketIvyCardMat);
      card.position.set(Math.cos(fa) * rad, -0.02 + (f % 2) * 0.06, Math.sin(fa) * rad);
      card.rotation.set(0.42 + (f % 3) * 0.16, -fa + Math.PI * 0.5, (f % 2 === 0 ? 0.12 : -0.12));
      card.scale.setScalar(0.92 + (f % 3) * 0.14);
      bouquetDome.add(card);
    }
    // 中内圈 16 片常春藤叶簇卡 + 16 片细长平行叶脉铃兰叶向上放射舒展
    for (let f = 0; f < 16; f++) {
      const fa = (f / 16) * Math.PI * 2 + 0.22 + i * 0.3;
      const rad = 0.16 + (f % 2) * 0.12;
      const card = new THREE.Mesh(basketFoliageCardGeo, mats.basketIvyCardMat);
      card.position.set(Math.cos(fa) * rad, 0.10 + (f % 3) * 0.055, Math.sin(fa) * rad);
      card.rotation.set(-0.06 + (f % 3) * 0.14, -fa + Math.PI * 0.5, 0);
      card.scale.setScalar(0.80 + (f % 2) * 0.14);
      bouquetDome.add(card);
    }
    for (let lf = 0; lf < 16; lf++) {
      const la = (lf / 16) * Math.PI * 2 + i * 0.4;
      const rad = 0.18 + (lf % 3) * 0.11;
      const bLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      bLeaf.position.set(Math.cos(la) * rad, 0.06, Math.sin(la) * rad);
      bLeaf.rotation.set(0.28 + (lf % 3) * 0.14, -la + Math.PI * 0.5, 0);
      bLeaf.scale.setScalar(0.86 + (lf % 3) * 0.10);
      bouquetDome.add(bLeaf);
    }

    // 18 朵多瓣雕塑暖心雪白玫瑰饱满簇拥盛放
    for (let r = 0; r < 18; r++) {
      const phi = r < 5 ? 0.32 : (r < 11 ? 0.78 : 1.18);
      const theta = r * 2.39996 + i * 0.7;
      const rad = 0.52;
      const rose = new THREE.Mesh(basketRoseGeo, mats.basketRoseMat);
      rose.position.set(
        Math.sin(phi) * Math.cos(theta) * rad * 1.14,
        Math.cos(phi) * rad * 0.76 + 0.10,
        Math.sin(phi) * Math.sin(theta) * rad * 1.14
      );
      rose.lookAt(rose.position.x * 2.2, rose.position.y * 2.2 + 0.35, rose.position.z * 2.2);
      rose.scale.setScalar(1.12 + (r % 3) * 0.16);
      bouquetDome.add(rose);
    }

    // 18 团真正多瓣冰蓝绣球花簇从篮沿与花冠间轻盈溢垂
    for (let h = 0; h < 18; h++) {
      const phi = 0.44 + (h % 3) * 0.32;
      const theta = h * 1.92 + 0.5 + i * 0.6;
      const rad = 0.51;
      const hyd = new THREE.Mesh(basketHydGeo, mats.basketHydrangeaMat);
      hyd.position.set(
        Math.sin(phi) * Math.cos(theta) * rad * 1.16,
        Math.cos(phi) * rad * 0.72 + 0.06,
        Math.sin(phi) * Math.sin(theta) * rad * 1.16
      );
      hyd.lookAt(hyd.position.x * 2, hyd.position.y * 2 + 0.3, hyd.position.z * 2);
      hyd.scale.setScalar(1.08 + (h % 3) * 0.18);
      bouquetDome.add(hyd);
    }

    // 10 串繁密多叶常春藤垂瀑 + 晶莹北极铃兰花铃沿篮沿自然垂落
    for (let t = 0; t < 10; t++) {
      const ta = (t / 10) * Math.PI * 2 + i * 0.42;
      const trailGroup = new THREE.Group();
      trailGroup.position.set(Math.cos(ta) * 0.55, 0.04, Math.sin(ta) * 0.55);
      trailGroup.rotation.y = -ta + Math.PI * 0.5;
      const tCard = new THREE.Mesh(basketTrailCardGeo, mats.basketTrailCardMat);
      tCard.rotation.x = 0.08 + (t % 2) * 0.08;
      tCard.scale.setScalar(0.92 + (t % 3) * 0.12);
      trailGroup.add(tCard);

      const bellA = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bellA.position.set(0.04, -0.26, 0.08);
      bellA.scale.setScalar(1.22);
      const bellB = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bellB.position.set(-0.04, -0.46, 0.09);
      bellB.scale.setScalar(1.08);
      trailGroup.add(bellA, bellB);
      if (t % 2 === 0) {
        const bellC = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
        bellC.position.set(0.02, -0.64, 0.08);
        bellC.scale.setScalar(0.94);
        trailGroup.add(bellC);
      }
      bouquetDome.add(trailGroup);
    }

    basketBody.add(bouquetDome);
    pivot.add(basketBody);
    group.add(pivot);
    hangingBaskets.push({ pivot, phase: i * 1.45 });
  }

  // ===========================================================================
  // 5. R7 左上->右下斜射细腻丁达尔光尘（缩小微尘尺寸告别大雪球）+ 极轻薄喷泉水汽薄纱
  // ===========================================================================
  const sunbeamMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const beamConfigs = [
    { x: -5.6, y: 3.85, z: -1.85, w: 4.2, h: 5.2, d: 3.4, count: 38, rz: 0.41, seed: 911 },
    { x:  0.2, y: 4.00, z: -1.65, w: 4.6, h: 5.4, d: 3.8, count: 44, rz: 0.39, seed: 937 },
    { x:  5.8, y: 3.85, z: -1.85, w: 4.2, h: 5.2, d: 3.4, count: 38, rz: 0.41, seed: 967 },
  ];
  for (let i = 0; i < beamConfigs.length; i++) {
    const bc = beamConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(bc.count * moteDensity),
      width: bc.w,
      height: bc.h,
      depth: bc.d,
      colors: [0xeaf5ff, 0xa8dcfa, 0xfcf0c2, 0xd4e8fc],
      size: 8.5,
      opacity: 0.24,
      speed: 0.22,
      seed: bc.seed,
    });
    dm.position.set(bc.x, bc.y, bc.z);
    dm.rotation.set(0.15, 0, bc.rz);
    group.add(dm);
    sunbeamMotes.push(dm);
  }

  // 喷泉周围极轻薄 NormalBlending 水雾薄纱（绝不把喷泉叠白！）
  const mistVeils = [];
  if (glowTex) {
    const veilCount = isSoftware ? 8 : 12;
    for (let i = 0; i < veilCount; i++) {
      const vMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 2 === 0 ? 0xd2f0fc : 0xe2f5ff,
        transparent: true,
        opacity: 0.06,
        blending: THREE.NormalBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(vMat);
      const ang = (i / veilCount) * Math.PI * 2;
      const rad = 0.72 + (i % 4) * 0.36;
      sp.position.set(Math.cos(ang) * rad, 0.75, -3.2 + Math.sin(ang) * rad * 0.78);
      sp.scale.set(0.82, 0.64, 1);
      sp.renderOrder = 4;
      group.add(sp);
      mistVeils.push({
        sp,
        mat: vMat,
        ang,
        rad,
        phase: (i / veilCount) + (i % 3) * 0.17,
        speed: 0.16 + (i % 5) * 0.025,
        baseScale: 0.62 + (i % 4) * 0.16,
      });
    }
  }

  // ===========================================================================
  // 6. R8 新增 2 处原著感 [E] 微交互（全部严格保留，地标雅致克制且零遮挡铜壶嘴）
  // ===========================================================================
  const state = {
    pedestalIdx: 0,
    pedestalPulse: 0,
    ainoIdx: 0,
    ainoPulse: 0,
  };

  const interactDefs = [
    {
      id: 'arctic_bellflower_pedestal',
      label: '轻嗅玉瓷台上的北极铃兰',
      prompt: '按 [E] 轻嗅成簇发光的北极铃兰花台',
      x: 2.85,
      z: 0.95,
      radius: 1.65,
      markerColor: 0xbae6fd,
      onInteract(api) {
        const msg = BELLFLOWER_PEDESTAL_NOTES[state.pedestalIdx % BELLFLOWER_PEDESTAL_NOTES.length];
        state.pedestalIdx++;
        state.pedestalPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbaf2ff, intensity: 4.4, x: 3.05, y: 1.15, z: 2.02 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'aino_pruning_table',
      label: '查看艾诺的修剪工作台',
      prompt: '按 [E] 查看艾诺留在木台上的铜水壶与修剪笔记',
      x: -1.60,
      z: 1.02,
      radius: 1.75,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = AINO_TABLE_NOTES[state.ainoIdx % AINO_TABLE_NOTES.length];
        state.ainoIdx++;
        state.ainoPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 3.8, x: -2.35, y: 1.25, z: 2.28 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  // P0-1: 全部地面交互指示光圈默认 100% 隐藏（visible=false, uOpacity=0），完整保留 [E] 交互功能，还大理石棋盘地砖洁净无圈！
  const interactMarkers = [];
  function hideFloorMarker(mk) {
    if (!mk) return;
    if (mk.group) {
      mk.group.visible = false;
      mk.group.userData.isFloorMarker = true;
    }
    if (mk.ring) {
      mk.ring.visible = false;
      if (mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
        mk.ring.material.uniforms.uOpacity.value = 0;
      }
    }
    if (mk.gem) mk.gem.visible = false;
  }

  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.54,
      isPortal: false,
      opacity: 0,
    });
    mk.group.position.set(d.x, 0, d.z);
    hideFloorMarker(mk);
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

  // ===========================================================================
  // 7. 零 GC 实时帧更新
  // ===========================================================================
  const defaultEnv = {
    sunFactor: 0.8,
    duskFactor: 0.10,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.22,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || defaultEnv;
    const windS = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const nightF = e.nightFactor || 0;
    const duskF = e.duskFactor || 0;

    // 7b. 英雄铃兰花台花茎微颤与冰光脉动
    if (state.pedestalPulse > 0.001) {
      state.pedestalPulse = Math.max(0, state.pedestalPulse - safeDt * 0.62);
    }
    const pedWave = Math.sin(state.pedestalPulse * Math.PI);
    const swayAmt = 0.020 + windS * 0.024 + pedWave * 0.060;
    for (let i = 0; i < heroStemPivots.length; i++) {
      const hs = heroStemPivots[i];
      hs.pivot.rotation.x = hs.baseRx + Math.sin(elapsed * 1.65 + hs.phase) * swayAmt;
      hs.pivot.rotation.z = Math.cos(elapsed * 1.35 + hs.phase) * swayAmt * 0.72;
    }

    const bellShimmer = 0.92 + 0.08 * Math.sin(elapsed * 2.5);
    mats.heroBellMat.emissiveIntensity = (0.24 + nightF * 0.44 + duskF * 0.14 + pedWave * 1.15) * bellShimmer;
    pedHaloMat.opacity = Math.min(0.62, (0.07 + nightF * 0.16 + pedWave * 0.40) * bellShimmer);
    const haloSc = 1.15 + pedWave * 0.48;
    pedHalo.scale.set(haloSc, haloSc, 1);

    // 7c. 艾诺工作台交互暖金微光与玻璃罩极克制微反光
    if (state.ainoPulse > 0.001) {
      state.ainoPulse = Math.max(0, state.ainoPulse - safeDt * 0.72);
      const aWave = Math.sin(state.ainoPulse * Math.PI);
      ledgerGlowMat.opacity = aWave * 0.42;
      const lSc = 1.18 + (1.0 - state.ainoPulse) * 0.36;
      ledgerGlow.scale.set(lSc, lSc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
    }
    mats.clocheGlass.emissiveIntensity = 0.03 + nightF * 0.10 + 0.015 * Math.sin(elapsed * 1.9);

    // 7d. 4 盏饱满铸铁立体花球吊篮舒缓摇摆
    const basketAmp = 0.014 + windS * 0.022;
    for (let i = 0; i < hangingBaskets.length; i++) {
      const hb = hangingBaskets[i];
      hb.pivot.rotation.z = Math.sin(elapsed * 0.92 + hb.phase) * basketAmp;
      hb.pivot.rotation.x = Math.cos(elapsed * 0.74 + hb.phase) * basketAmp * 0.55;
    }

    // 7e. 丁达尔光尘与轻薄喷泉水雾
    for (let i = 0; i < sunbeamMotes.length; i++) {
      sunbeamMotes[i].update(safeDt, elapsed, e);
    }
    const veilAlphaBase = 0.05 + (e.sunFactor || 0) * 0.02 + nightF * 0.03 + (e.fogDensity || 0) * 0.05;
    for (let i = 0; i < mistVeils.length; i++) {
      const mv = mistVeils[i];
      const cyc = (elapsed * mv.speed + mv.phase) % 1.0;
      const spread = mv.rad * (0.78 + cyc * 0.52);
      const a = mv.ang + elapsed * 0.14;
      mv.sp.position.set(
        Math.cos(a) * spread,
        0.58 + cyc * 1.95,
        -3.2 + Math.sin(a) * spread * 0.78
      );
      const sc = mv.baseScale * (0.68 + cyc * 0.78);
      mv.sp.scale.set(sc, sc * 0.76, 1);
      mv.mat.opacity = Math.sin(cyc * Math.PI) * veilAlphaBase;
    }

    // 7f. 茶具、手札更新；地面光圈严格维持默认 100% 隐藏（保留 [E] 交互触发）
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      hideFloorMarker(interactMarkers[i]);
    }
  }

  function dispose() {
    updaters.length = 0;
    heroStemPivots.length = 0;
    hangingBaskets.length = 0;
    sunbeamMotes.length = 0;
    mistVeils.length = 0;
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
