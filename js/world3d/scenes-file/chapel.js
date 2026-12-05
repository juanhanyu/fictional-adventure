(function(global){
'use strict';
/**
 * chapel.js
 * 公爵府 · 冰蓝彩窗小礼拜堂（哥特教堂终极标杆 HD-2D 3D 场景）
 * 标杆：巴黎圣礼拜堂（Sainte-Chapelle）+ 格洛斯特大教堂扇形肋拱 + Cathedral 架构
 * 严格遵循 5 阶段只增不减创作法：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查
 */

const SCENE_META = {
  id: 'chapel',
  name: '公爵府 · 冰蓝彩窗小礼拜堂',
  subtitle: '哥特尖拱、丁达尔圣光、玫瑰彩窗与管风琴',
  isInterior: true,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'petal',
  walkBounds: { minX: -16.5, maxX: 16.5, minZ: -2.2, maxZ: 2.8 },
  camera: { height: 5.5, dist: 15.6, fov: 39, lookY: 3.35, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '巨型黄铜管风琴·圣光演奏律动',
    '圣坛百烛祈愿阵·星瀑圣尘',
  ],
};

/* ============================================================================
 * 本场景专属程序化 Canvas 贴图与 PBR 法线/粗糙度工坊（全归 tracker.tex 托管）
 * ============================================================================ */

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 将灰度高度画布转为标准切线空间法线贴图（安全零依赖 Sobel 差分） */
function makeNormalTexFromHeight(THREE, tracker, heightCanvas, strength = 2.2, rx = 1, ry = 1) {
  if (!heightCanvas) return null;
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const sctx = heightCanvas.getContext('2d');
  if (!sctx) return null;
  const src = sctx.getImageData(0, 0, w, h).data;
  const out = makeCanvas(w, h);
  if (!out) return null;
  const octx = out.getContext('2d');
  const img = octx.createImageData(w, h);
  const dst = img.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const tc = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const ml = sample(x - 1, y);
      const mr = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const bc = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.max(0, Math.min(255, Math.round((nx * invLen * 0.5 + 0.5) * 255)));
      dst[idx + 1] = Math.max(0, Math.min(255, Math.round((ny * invLen * 0.5 + 0.5) * 255)));
      dst[idx + 2] = Math.max(0, Math.min(255, Math.round((nz * invLen * 0.5 + 0.5) * 255)));
      dst[idx + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);

  const tex = tracker.tex(new THREE.CanvasTexture(out));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  return tex;
}

/** 安全克隆并设置 repeat 的 PBR 辅助贴图 */
function cloneRepeatPbr(THREE, tracker, tex, rx, ry) {
  if (!tex || typeof tex.clone !== 'function') return null;
  const c = tex.clone();
  c.wrapS = THREE.RepeatWrapping;
  c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return tracker.tex(c);
}

/** 抛光雪瓷大理石拼花石板（冷银大理石纹 + 深钴蓝与香槟金几何镶边 + 配套法线/粗糙度贴图） */
function createChapelMarbleTextures(THREE, tracker) {
  const sz = 512;
  const diff = makeCanvas(sz, sz);
  const rough = makeCanvas(sz, sz);
  const height = makeCanvas(sz, sz);
  if (!diff || !rough || !height) return { map: null, roughnessMap: null, normalMap: null };
  const ctx = diff.getContext('2d');
  const rctx = rough.getContext('2d');
  const hctx = height.getContext('2d');

  ctx.fillStyle = '#dde7f4';
  ctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#3c3c3c';
  rctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#d4d4d4';
  hctx.fillRect(0, 0, sz, sz);

  let seed = 73856093;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const cells = 4;
  const step = sz / cells;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x = col * step;
      const y = row * step;
      const alt = (row + col) % 2 === 0;
      const tone = alt ? 226 : 208;
      const shift = Math.floor((rnd() - 0.5) * 10);
      ctx.fillStyle = `rgb(${tone + shift - 4}, ${tone + shift + 2}, ${Math.min(250, tone + shift + 14)})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // 内嵌倒角石板高度
      hctx.fillStyle = alt ? '#e2e2e2' : '#d6d6d6';
      hctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      hctx.strokeStyle = '#383838';
      hctx.lineWidth = 4;
      hctx.strokeRect(x, y, step, step);

      // 石板内圈极细深钴蓝几何框线
      ctx.strokeStyle = alt ? 'rgba(26, 62, 152, 0.36)' : 'rgba(20, 46, 118, 0.48)';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x + 8, y + 8, step - 16, step - 16);
      hctx.strokeStyle = '#9e9e9e';
      hctx.lineWidth = 2;
      hctx.strokeRect(x + 8, y + 8, step - 16, step - 16);

      // 中心菱形深钴蓝镶嵌与香槟金边
      const cx = x + step * 0.5;
      const cy = y + step * 0.5;
      const dr = alt ? 16 : 22;
      ctx.fillStyle = alt ? 'rgba(34, 74, 174, 0.30)' : 'rgba(22, 50, 126, 0.54)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - dr);
      ctx.lineTo(cx + dr, cy);
      ctx.lineTo(cx, cy + dr);
      ctx.lineTo(cx - dr, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(218, 182, 102, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      hctx.strokeStyle = '#707070';
      hctx.lineWidth = 2;
      hctx.beginPath();
      hctx.moveTo(cx, cy - dr);
      hctx.lineTo(cx + dr, cy);
      hctx.lineTo(cx, cy + dr);
      hctx.lineTo(cx - dr, cy);
      hctx.closePath();
      hctx.stroke();

      // 大理石柔和银蓝脉络
      for (let v = 0; v < 5; v++) {
        ctx.strokeStyle = `rgba(112, 134, 170, ${0.12 + rnd() * 0.14})`;
        ctx.lineWidth = 1 + rnd() * 1.8;
        ctx.beginPath();
        let vx = x + rnd() * step;
        let vy = y + rnd() * step;
        ctx.moveTo(vx, vy);
        for (let s = 0; s < 4; s++) {
          vx += (rnd() - 0.5) * 44;
          vy += (rnd() - 0.5) * 44;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }

      const rv = alt ? 48 : 66;
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      rctx.strokeStyle = '#c4c4c4';
      rctx.lineWidth = 4;
      rctx.strokeRect(x, y, step, step);
    }
  }

  // 接缝香槟金暗钉点缀
  ctx.fillStyle = 'rgba(214, 178, 98, 0.78)';
  hctx.fillStyle = '#f8f8f8';
  for (let row = 0; row <= cells; row++) {
    for (let col = 0; col <= cells; col++) {
      ctx.beginPath();
      ctx.arc(col * step, row * step, 4.2, 0, Math.PI * 2);
      ctx.fill();
      hctx.beginPath();
      hctx.arc(col * step, row * step, 4.2, 0, Math.PI * 2);
      hctx.fill();
    }
  }

  const map = tracker.tex(new THREE.CanvasTexture(diff));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 4);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rough));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 4);
  roughnessMap.anisotropy = 4;

  const normalMap = makeNormalTexFromHeight(THREE, tracker, height, 2.0, 9, 4);
  map.userData = Object.assign(map.userData || {}, { normalMap, roughnessMap });

  return { map, roughnessMap, normalMap };
}

/** 巴黎圣礼拜堂级 1024×1024 宝石蓝/琥珀金/冰晶青玫瑰彩窗贴图（严禁中心白化，深铅条清晰） */
function createSainteChapelleRoseTex(THREE, tracker) {
  const sz = 1024;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // 深铅石基底
  ctx.fillStyle = '#070c18';
  ctx.fillRect(0, 0, sz, sz);

  let seed = 918273;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 外缘深石环底
  const outerGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 496);
  outerGrad.addColorStop(0.0, '#102458');
  outerGrad.addColorStop(0.45, '#0b1d4d');
  outerGrad.addColorStop(0.85, '#09153a');
  outerGrad.addColorStop(1.0, '#050914');
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 496, 0, Math.PI * 2);
  ctx.fill();

  const drawJewelWedge = (rIn, rOut, a0, a1, colInner, colMid, colOuter, leadW = 6) => {
    const midA = (a0 + a1) * 0.5;
    const gx0 = cx + Math.cos(midA) * rIn;
    const gy0 = cy + Math.sin(midA) * rIn;
    const gx1 = cx + Math.cos(midA) * rOut;
    const gy1 = cy + Math.sin(midA) * rOut;
    const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
    g.addColorStop(0, colInner);
    g.addColorStop(0.55, colMid);
    g.addColorStop(1, colOuter);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rOut, a0, a1);
    ctx.arc(cx, cy, rIn, a1, a0, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#060a14';
    ctx.lineWidth = leadW;
    ctx.stroke();
  };

  // 第 4 圈（最外圈 r=338..478）：24 瓣宝石蓝/冰晶青/琥珀金/红宝紫交错尖拱花瓣
  const outerPal = [
    ['#1d4ed8', '#2563eb', '#0f286e'],
    ['#0284c7', '#38bdf8', '#0c4a6e'],
    ['#b45309', '#f59e0b', '#78350f'],
    ['#1e40af', '#3b82f6', '#0f225c'],
    ['#4f46e5', '#6366f1', '#1e1b4b'],
    ['#0369a1', '#22d3ee', '#0e3a5c'],
  ];
  for (let i = 0; i < 24; i++) {
    const a0 = (i / 24) * Math.PI * 2;
    const a1 = ((i + 1) / 24) * Math.PI * 2;
    const p = outerPal[i % outerPal.length];
    drawJewelWedge(338, 478, a0, a1, p[1], p[0], p[2], 7);

    // 瓣内哥特小尖拱铅纹与金星点缀
    const am = (a0 + a1) * 0.5;
    const mx = cx + Math.cos(am) * 412;
    const my = cy + Math.sin(am) * 412;
    ctx.fillStyle = i % 2 === 0 ? '#fcd34d' : '#7dd3fc';
    ctx.beginPath();
    ctx.arc(mx, my, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#070b16';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // 第 3 圈（中大圆纹环 r=212..336）：12 枚圣礼拜堂级四叶玫瑰彩窗大圆徽
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;

    // 扇区底色（深蓝宝石底）
    drawJewelWedge(212, 336, a0, a1, '#173896', '#112a75', '#0b1c52', 7);

    // 12 枚大型四叶彩窗圆徽
    const rx = cx + Math.cos(am) * 274;
    const ry = cy + Math.sin(am) * 274;
    const rr = 52;
    const rg = ctx.createRadialGradient(rx, ry, 5, rx, ry, rr);
    if (i % 3 === 0) {
      rg.addColorStop(0, '#fde68a');
      rg.addColorStop(0.42, '#d97706');
      rg.addColorStop(0.82, '#1d4ed8');
      rg.addColorStop(1, '#0c1d54');
    } else if (i % 3 === 1) {
      rg.addColorStop(0, '#bae6fd');
      rg.addColorStop(0.45, '#0284c7');
      rg.addColorStop(0.85, '#1e3a8a');
      rg.addColorStop(1, '#091538');
    } else {
      rg.addColorStop(0, '#fcd34d');
      rg.addColorStop(0.38, '#7c3aed');
      rg.addColorStop(0.82, '#1e40af');
      rg.addColorStop(1, '#0b1945');
    }
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#070c18';
    ctx.lineWidth = 7;
    ctx.stroke();

    // 圆徽内四叶铅花（Quatrefoil）
    for (let q = 0; q < 4; q++) {
      const qa = am + (q * Math.PI) * 0.5;
      const qx = rx + Math.cos(qa) * 21;
      const qy = ry + Math.sin(qa) * 21;
      ctx.fillStyle = (i + q) % 2 === 0 ? '#38bdf8' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(qx, qy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#070c18';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    // 圆徽芯宝石
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(rx, ry, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#070c18';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // 第 2 圈（放射尖拱长窗环 r=104..210）：12 道精致放射彩窗尖拱小窗
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2;
    const isGold = i % 2 === 0;
    drawJewelWedge(
      104,
      210,
      a0,
      a1,
      isGold ? '#f59e0b' : '#38bdf8',
      isGold ? '#1d4ed8' : '#0284c7',
      isGold ? '#102460' : '#0b2559',
      7
    );

    // 尖拱内菱形冰晶/琥珀格纹
    const am = (a0 + a1) * 0.5;
    const px = cx + Math.cos(am) * 158;
    const py = cy + Math.sin(am) * 158;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(am);
    ctx.fillStyle = isGold ? '#fcd34d' : '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-32, 0);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#070c18';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // 第 1 圈（中心星徽芯 r=0..104）：宝石蓝与暖琥珀十二芒圣星（克制亮度，绝不纯白过曝）
  const centerG = ctx.createRadialGradient(cx, cy, 4, cx, cy, 104);
  centerG.addColorStop(0.0, '#fde68a');
  centerG.addColorStop(0.28, '#f59e0b');
  centerG.addColorStop(0.62, '#1d4ed8');
  centerG.addColorStop(1.0, '#0f2361');
  ctx.fillStyle = centerG;
  ctx.beginPath();
  ctx.arc(cx, cy, 104, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#060a14';
  ctx.lineWidth = 8;
  ctx.stroke();

  // 中心 12 芒圣星花瓣与铅线
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? '#7dd3fc' : '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(54, 11);
    ctx.lineTo(94, 0);
    ctx.lineTo(54, -11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#070c18';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // 古法手工吹制彩绘玻璃微粒质感（打破塑料平滑感）
  for (let i = 0; i < 900; i++) {
    const ang = rnd() * Math.PI * 2;
    const dist = Math.sqrt(rnd()) * 475;
    const gx = cx + Math.cos(ang) * dist;
    const gy = cy + Math.sin(ang) * dist;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(6,12,28,0.12)';
    ctx.fillRect(gx, gy, 3 + rnd() * 6, 3 + rnd() * 6);
  }

  // 厚重石棂与辐射主铅骨叠层（保证任何曝光下都清晰锐利）
  ctx.strokeStyle = '#060a14';
  ctx.lineWidth = 11;
  [104, 212, 338, 480].forEach((rr) => {
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.lineWidth = 9;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 104, cy + Math.sin(a) * 104);
    ctx.lineTo(cx + Math.cos(a) * 480, cy + Math.sin(a) * 480);
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** 巴黎圣礼拜堂级 512×1024 尖拱彩窗叙事圆徽贴图（cobalt / frost 双配） */
function createSainteChapelleLancetTex(THREE, tracker, theme = 'cobalt') {
  const w = 512;
  const h = 1024;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');

  const isFrost = theme === 'frost';
  const pal = isFrost
    ? ['#0c4a6e', '#0369a1', '#0284c7', '#38bdf8', '#7dd3fc', '#f59e0b', '#312e81']
    : ['#102566', '#1e3a8a', '#1d4ed8', '#2563eb', '#38bdf8', '#d97706', '#6d28d9'];

  let seed = isFrost ? 44123 : 88721;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  ctx.fillStyle = '#070c18';
  ctx.fillRect(0, 0, w, h);

  // 1. 深钴/冰青菱格铅条玻璃马赛克底纹
  const step = 34;
  for (let y = 0; y < h + step; y += step) {
    for (let x = -step; x < w + step; x += step) {
      const cx = x + ((Math.floor(y / step) % 2) * step) * 0.5;
      const col = pal[Math.floor(rnd() * 5)];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx, y - step * 0.54);
      ctx.lineTo(cx + step * 0.54, y);
      ctx.lineTo(cx, y + step * 0.54);
      ctx.lineTo(cx - step * 0.54, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#070b16';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }
  }

  // 2. 两侧圣礼拜堂式琥珀金/深蓝装饰花边纵带
  [26, w - 26].forEach((bx) => {
    ctx.fillStyle = '#0c1c4e';
    ctx.fillRect(bx - 22, 160, 44, h - 170);
    ctx.strokeStyle = '#060a14';
    ctx.lineWidth = 5;
    ctx.strokeRect(bx - 22, 160, 44, h - 170);
    for (let y = 186; y < h - 24; y += 44) {
      ctx.fillStyle = (Math.floor(y / 44) % 2 === 0) ? '#f59e0b' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(bx, y - 14);
      ctx.lineTo(bx + 12, y);
      ctx.lineTo(bx, y + 14);
      ctx.lineTo(bx - 12, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#060a14';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  });

  // 3. 纵向 4 枚圣礼拜堂四叶宝石圆徽（Quatrefoil Medallions）
  const medYs = [335, 515, 695, 875];
  medYs.forEach((my, mi) => {
    const mx = w * 0.5;
    const mr = 76;
    // 外菱形金框
    ctx.fillStyle = mi % 2 === 0 ? '#b45309' : '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(mx, my - mr - 16);
    ctx.lineTo(mx + mr + 16, my);
    ctx.lineTo(mx, my + mr + 16);
    ctx.lineTo(mx - mr - 16, my);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#060a14';
    ctx.lineWidth = 6;
    ctx.stroke();

    // 圆形宝石心
    const mg = ctx.createRadialGradient(mx, my, 6, mx, my, mr);
    mg.addColorStop(0.0, isFrost ? '#bae6fd' : '#fde68a');
    mg.addColorStop(0.38, mi % 2 === 0 ? '#f59e0b' : '#38bdf8');
    mg.addColorStop(0.78, pal[2]);
    mg.addColorStop(1.0, pal[0]);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#060a14';
    ctx.lineWidth = 6;
    ctx.stroke();

    // 内部八芒雪星/百合圣纹
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(a);
      ctx.fillStyle = k % 2 === 0 ? '#7dd3fc' : '#fcd34d';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(32, 9);
      ctx.lineTo(54, 0);
      ctx.lineTo(32, -9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#070b16';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();
    }
  });

  // 4. 顶部尖拱小玫瑰圆窗（y ≈ 116）
  const rcx = w * 0.5;
  const rcy = 122;
  const rRad = 86;
  const rg = ctx.createRadialGradient(rcx, rcy, 6, rcx, rcy, rRad);
  rg.addColorStop(0, '#fde68a');
  rg.addColorStop(0.4, isFrost ? '#38bdf8' : '#f59e0b');
  rg.addColorStop(0.8, '#1d4ed8');
  rg.addColorStop(1, '#0b1c50');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(rcx, rcy, rRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#060a14';
  ctx.lineWidth = 9;
  ctx.stroke();

  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    ctx.strokeStyle = '#060a14';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(rcx + Math.cos(a) * 20, rcy + Math.sin(a) * 20);
    ctx.lineTo(rcx + Math.cos(a) * rRad, rcy + Math.sin(a) * rRad);
    ctx.stroke();
  }

  // 主中柱与横档深铅条
  ctx.strokeStyle = '#060a14';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 212);
  ctx.lineTo(w * 0.5, h);
  ctx.stroke();
  [244, 425, 605, 785].forEach((ty) => {
    ctx.beginPath();
    ctx.moveTo(0, ty);
    ctx.lineTo(w, ty);
    ctx.stroke();
  });

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** 巴黎圣礼拜堂式深青金星穹顶石砌纹理（深青金蓝石拱腹 + 烫金八芒星群） */
function createStarVaultTextures(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, sz);
  g.addColorStop(0, '#132145');
  g.addColorStop(0.5, '#1b2e5e');
  g.addColorStop(1, '#142248');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 隐约石砌灰缝
  ctx.strokeStyle = 'rgba(8, 14, 32, 0.36)';
  ctx.lineWidth = 2;
  const rows = 8;
  const rh = sz / rows;
  for (let r = 0; r < rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(sz, r * rh);
    ctx.stroke();
    const off = (r % 2) * 42;
    for (let x = off; x < sz; x += 84) {
      ctx.beginPath();
      ctx.moveTo(x, r * rh);
      ctx.lineTo(x, (r + 1) * rh);
      ctx.stroke();
    }
  }

  // 圣礼拜堂标志性烫金八芒星群
  let seed = 202607;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 42; i++) {
    const sx = 24 + rnd() * (sz - 48);
    const sy = 24 + rnd() * (sz - 48);
    const sr = 5 + rnd() * 7;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(240, 206, 120, 0.72)' : 'rgba(216, 182, 98, 0.50)';
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI * 0.25);
      ctx.beginPath();
      ctx.moveTo(0, -sr);
      ctx.lineTo(sr * 0.22, 0);
      ctx.lineTo(0, sr);
      ctx.lineTo(-sr * 0.22, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 哥特雕刻橡木亚麻褶饰板（Linenfold Paneling）高精度 PBR 贴图（漫反射 + 法线 + 粗糙度） */
function createGothicOakPewTextures(THREE, tracker) {
  const sz = 512;
  const diff = makeCanvas(sz, sz);
  const height = makeCanvas(sz, sz);
  const rough = makeCanvas(sz, sz);
  if (!diff || !height || !rough) return { map: null, normalMap: null, roughnessMap: null };

  const ctx = diff.getContext('2d');
  const hctx = height.getContext('2d');
  const rctx = rough.getContext('2d');

  // 温暖醇厚大教堂陈年橡木底色
  ctx.fillStyle = '#5a3820';
  ctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#606060';
  hctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#929292';
  rctx.fillRect(0, 0, sz, sz);

  let seed = 31991;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 细腻橡木竖向木纹
  for (let i = 0; i < 180; i++) {
    const gx = rnd() * sz;
    ctx.strokeStyle = rnd() > 0.45 ? 'rgba(120, 78, 44, 0.26)' : 'rgba(38, 22, 12, 0.30)';
    ctx.lineWidth = 1 + rnd() * 2.4;
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.bezierCurveTo(gx + (rnd() - 0.5) * 14, sz * 0.33, gx + (rnd() - 0.5) * 14, sz * 0.66, gx, sz);
    ctx.stroke();
  }

  // 4 格凹框哥特亚麻褶饰板（Linenfold Panels）
  const panels = 4;
  const pw = sz / panels;
  for (let p = 0; p < panels; p++) {
    const x0 = p * pw;
    const pad = 12;
    const ix = x0 + pad;
    const iy = 22;
    const iw = pw - pad * 2;
    const ih = sz - 44;

    // 外凹框深阴影槽
    ctx.fillStyle = '#2d1a0d';
    ctx.fillRect(ix - 4, iy - 4, iw + 8, ih + 8);
    hctx.fillStyle = '#242424';
    hctx.fillRect(ix - 4, iy - 4, iw + 8, ih + 8);

    // 凹框内斜角木框
    ctx.fillStyle = '#4e2f1a';
    ctx.fillRect(ix, iy, iw, ih);
    hctx.fillStyle = '#787878';
    hctx.fillRect(ix, iy, iw, ih);

    // 亚麻褶饰（3 道立体垂直卷轴褶皱）
    const folds = 3;
    const fw = (iw - 14) / folds;
    for (let f = 0; f < folds; f++) {
      const fx = ix + 7 + f * fw;
      const fg = ctx.createLinearGradient(fx, 0, fx + fw, 0);
      fg.addColorStop(0.0, '#2e1b0e');
      fg.addColorStop(0.24, '#7c5030');
      fg.addColorStop(0.50, '#96653e');
      fg.addColorStop(0.76, '#653e23');
      fg.addColorStop(1.0, '#2b180c');
      ctx.fillStyle = fg;
      ctx.fillRect(fx, iy + 28, fw, ih - 56);

      const hg = hctx.createLinearGradient(fx, 0, fx + fw, 0);
      hg.addColorStop(0.0, '#282828');
      hg.addColorStop(0.50, '#eaeaea');
      hg.addColorStop(1.0, '#282828');
      hctx.fillStyle = hg;
      hctx.fillRect(fx, iy + 28, fw, ih - 56);

      const rg = rctx.createLinearGradient(fx, 0, fx + fw, 0);
      rg.addColorStop(0.0, '#b8b8b8');
      rg.addColorStop(0.50, '#626262');
      rg.addColorStop(1.0, '#b8b8b8');
      rctx.fillStyle = rg;
      rctx.fillRect(fx, iy + 28, fw, ih - 56);

      // 上下卷褶弧顶（Linenfold scroll ends）
      [iy + 28, iy + ih - 28].forEach((ey, ei) => {
        ctx.strokeStyle = '#9e6c44';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(fx + fw * 0.5, ey, fw * 0.44, ei === 0 ? Math.PI : 0, ei === 0 ? 0 : Math.PI);
        ctx.stroke();
        hctx.strokeStyle = '#d8d8d8';
        hctx.lineWidth = 3;
        hctx.beginPath();
        hctx.arc(fx + fw * 0.5, ey, fw * 0.44, ei === 0 ? Math.PI : 0, ei === 0 ? 0 : Math.PI);
        hctx.stroke();
      });
    }

    // 框顶小哥特尖拱浮雕金线
    ctx.strokeStyle = 'rgba(218, 178, 96, 0.46)';
    ctx.lineWidth = 2;
    ctx.strokeRect(ix + 3, iy + 3, iw - 6, ih - 6);
  }

  const map = tracker.tex(new THREE.CanvasTexture(diff));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rough));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  const normalMap = makeNormalTexFromHeight(THREE, tracker, height, 2.8, 1, 1);
  map.userData = Object.assign(map.userData || {}, { normalMap, roughnessMap });

  return { map, normalMap, roughnessMap };
}

/** 垂坠刺绣皇家蓝金圣坛桌布高清贴图（含星晶家族纹章、金丝卷草边框与流苏） */
function createAltarClothTexture(THREE, tracker) {
  const sz = 512;
  const diff = makeCanvas(sz, sz);
  const height = makeCanvas(sz, sz);
  const rough = makeCanvas(sz, sz);
  if (!diff || !height || !rough) return { map: null, normalMap: null, roughnessMap: null };

  const ctx = diff.getContext('2d');
  const hctx = height.getContext('2d');
  const rctx = rough.getContext('2d');

  // 皇家蓝丝绒织锦底 + 柔和垂褶明暗
  const bg = ctx.createLinearGradient(0, 0, sz, 0);
  bg.addColorStop(0.0, '#0e2d78');
  bg.addColorStop(0.18, '#1649bd');
  bg.addColorStop(0.36, '#123a9e');
  bg.addColorStop(0.50, '#1b56dc');
  bg.addColorStop(0.64, '#123a9e');
  bg.addColorStop(0.82, '#1649bd');
  bg.addColorStop(1.0, '#0e2d78');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  hctx.fillStyle = '#707070';
  hctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, sz, sz);

  // 织锦暗纹斜格
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = -sz; i < sz * 2; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + sz, sz);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + sz, 0);
    ctx.lineTo(i, sz);
    ctx.stroke();
  }

  // 外圈双层香槟金丝刺绣花边
  ctx.strokeStyle = '#e5be62';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, sz - 40, sz - 64);
  ctx.strokeStyle = '#f8df96';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, sz - 68, sz - 92);

  hctx.strokeStyle = '#e8e8e8';
  hctx.lineWidth = 10;
  hctx.strokeRect(20, 20, sz - 40, sz - 64);
  rctx.strokeStyle = '#4a4a4a';
  rctx.lineWidth = 12;
  rctx.strokeRect(20, 20, sz - 40, sz - 64);

  // 中央刺绣「维斯特利亚八芒霜星与圣杯桂冠」金蓝徽章
  const cx = sz * 0.5;
  const cy = sz * 0.46;
  // 外桂冠金环
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 126, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 112, 0, Math.PI * 2);
  ctx.stroke();

  // 12 枚金叶桂冠刺绣点缀
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 126, cy + Math.sin(a) * 126);
    ctx.rotate(a + Math.PI * 0.5);
    ctx.fillStyle = '#f6dc8d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 中心八芒霜星金银刺绣
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const len = k % 2 === 0 ? 96 : 64;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = k % 2 === 0 ? '#f6dc8d' : '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(13, -18);
    ctx.lineTo(0, 0);
    ctx.lineTo(-13, -18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    hctx.save();
    hctx.translate(cx, cy);
    hctx.rotate(a);
    hctx.fillStyle = '#f0f0f0';
    hctx.beginPath();
    hctx.moveTo(0, -len);
    hctx.lineTo(13, -18);
    hctx.lineTo(0, 0);
    hctx.lineTo(-13, -18);
    hctx.closePath();
    hctx.fill();
    hctx.restore();
  }

  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f8df96';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 底部金丝垂坠流苏带
  for (let x = 10; x < sz - 10; x += 8) {
    ctx.fillStyle = (Math.floor(x / 8) % 2 === 0) ? '#e5be62' : '#c99d3f';
    ctx.fillRect(x, sz - 42, 5, 42);
    hctx.fillStyle = '#d4d4d4';
    hctx.fillRect(x, sz - 42, 5, 42);
    rctx.fillStyle = '#484848';
    rctx.fillRect(x, sz - 42, 5, 42);
  }

  const map = tracker.tex(new THREE.CanvasTexture(diff));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rough));
  const normalMap = makeNormalTexFromHeight(THREE, tracker, height, 2.2, 1, 1);
  map.userData = Object.assign(map.userData || {}, { normalMap, roughnessMap });

  return { map, normalMap, roughnessMap };
}

/** 神圣星月 / 雪瓷徽章高精度 512×640 Canvas2D 圣坛油画纹理（彻底取代几何三角画） */
function createSacredPaintingTex(THREE, tracker, variant = 'celestial_moon') {
  const w = 512;
  const h = 640;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');

  let seed = variant === 'celestial_moon' ? 60411 : 78317;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const cx = w * 0.5;

  if (variant === 'celestial_moon') {
    // 《星月冰莲圣咏图》：深青金夜穹 + 鎏金星轮光环 + 银辉弯月 + 水面雪瓷冰莲
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0.0, '#091536');
    sky.addColorStop(0.38, '#132d6e');
    sky.addColorStop(0.68, '#1b4499');
    sky.addColorStop(0.84, '#102960');
    sky.addColorStop(1.0, '#07122b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 柔和月晕星雾
    const moonY = 215;
    const halo = ctx.createRadialGradient(cx, moonY, 12, cx, moonY, 210);
    halo.addColorStop(0.0, 'rgba(254, 243, 199, 0.55)');
    halo.addColorStop(0.35, 'rgba(125, 211, 252, 0.28)');
    halo.addColorStop(0.75, 'rgba(37, 99, 235, 0.10)');
    halo.addColorStop(1.0, 'rgba(9, 21, 54, 0.0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    // 巴洛克神圣金色星芒射线
    ctx.save();
    ctx.translate(cx, moonY);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const len = i % 2 === 0 ? 175 : 118;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(245, 208, 118, 0.42)' : 'rgba(186, 230, 253, 0.26)';
      ctx.lineWidth = i % 2 === 0 ? 3.0 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 48, Math.sin(a) * 48);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    // 双层天文黄道金环
    ctx.strokeStyle = 'rgba(232, 194, 102, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 146, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 精致银白香槟新月（Crescent Moon）
    ctx.save();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(cx, moonY, 64, 0, Math.PI * 2);
    ctx.fill();
    // 以底色巧妙削出新月弧
    ctx.fillStyle = '#112a68';
    ctx.beginPath();
    ctx.arc(cx + 26, moonY - 12, 54, 0, Math.PI * 2);
    ctx.fill();
    // 弯月环抱的一枚鎏金八芒晨星
    const stX = cx + 18;
    const stY = moonY - 8;
    ctx.translate(stX, stY);
    ctx.fillStyle = '#fde68a';
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI * 0.25);
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(0, 24);
      ctx.lineTo(-4.5, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 星穹碎钻星群
    for (let i = 0; i < 75; i++) {
      const sx = 32 + rnd() * (w - 64);
      const sy = 36 + rnd() * 390;
      const sr = 1.2 + rnd() * 2.6;
      ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#e0f2fe';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 下方圣湖水波与晶莹雪瓷冰莲
    const waterY = 448;
    const wg = ctx.createLinearGradient(0, waterY, 0, h);
    wg.addColorStop(0, '#1e4ea8');
    wg.addColorStop(0.45, '#123073');
    wg.addColorStop(1, '#081636');
    ctx.fillStyle = wg;
    ctx.fillRect(0, waterY, w, h - waterY);

    // 水面星辉涟漪
    for (let r = 0; r < 14; r++) {
      ctx.strokeStyle = `rgba(186, 230, 253, ${0.34 - r * 0.02})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, waterY + 62 + r * 9, 48 + r * 14, 12 + r * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 盛开的九瓣雪瓷冰莲（立体分层花瓣）
    const lx = cx;
    const ly = waterY + 54;
    const petalAngles = [-1.15, -0.78, -0.40, 0, 0.40, 0.78, 1.15];
    petalAngles.forEach((ang, idx) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      const pg = ctx.createLinearGradient(0, 0, 0, -92);
      pg.addColorStop(0, '#1d4ed8');
      pg.addColorStop(0.45, '#93c5fd');
      pg.addColorStop(1, '#f8fbff');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(22, -38, 0, -86 + Math.abs(idx - 3) * 10);
      ctx.quadraticCurveTo(-22, -38, 0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(229, 190, 98, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    });
    // 莲心金露
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(lx, ly - 16, 12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 《雪瓷霜星徽章颂》：皇家蓝丝绒底 + 巴洛克金纹四叶开窗 + 维斯特利亚雪瓷霜星盾徽 + 圣洁白百合
    const bg = ctx.createRadialGradient(cx, h * 0.46, 30, cx, h * 0.5, 420);
    bg.addColorStop(0.0, '#1c4ec4');
    bg.addColorStop(0.45, '#13358b');
    bg.addColorStop(0.82, '#0c2058');
    bg.addColorStop(1.0, '#071234');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 暗金大马士革织锦底纹
    ctx.strokeStyle = 'rgba(229, 190, 98, 0.14)';
    ctx.lineWidth = 2;
    for (let y = 32; y < h; y += 64) {
      for (let x = 32; x < w; x += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 哥特尖拱金线内开窗（Painted Arch Frame）
    ctx.strokeStyle = '#e5be62';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(48, h - 54);
    ctx.lineTo(48, 220);
    ctx.quadraticCurveTo(48, 72, cx, 46);
    ctx.quadraticCurveTo(w - 48, 72, w - 48, 220);
    ctx.lineTo(w - 48, h - 54);
    ctx.closePath();
    ctx.stroke();

    // 徽章背后散射香槟金辉
    const cy = 322;
    const aura = ctx.createRadialGradient(cx, cy, 18, cx, cy, 195);
    aura.addColorStop(0.0, 'rgba(254, 240, 180, 0.50)');
    aura.addColorStop(0.45, 'rgba(125, 211, 252, 0.24)');
    aura.addColorStop(1.0, 'rgba(12, 32, 88, 0.0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    // 顶部公爵鎏金星冠（Ducal Coronet）
    ctx.fillStyle = '#e8c266';
    ctx.strokeStyle = '#8a621c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 58, 178);
    ctx.lineTo(cx - 72, 128);
    ctx.lineTo(cx - 34, 152);
    ctx.lineTo(cx, 108);
    ctx.lineTo(cx + 34, 152);
    ctx.lineTo(cx + 72, 128);
    ctx.lineTo(cx + 58, 178);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    [-72, 0, 72].forEach((ox, idx) => {
      ctx.fillStyle = idx === 1 ? '#bae6fd' : '#fef3c7';
      ctx.beginPath();
      ctx.arc(cx + ox, idx === 1 ? 104 : 124, 7.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 中央雪瓷盾徽主体（Escutcheon Shield）
    const shGrad = ctx.createLinearGradient(cx - 110, 198, cx + 110, 488);
    shGrad.addColorStop(0.0, '#f8fbff');
    shGrad.addColorStop(0.48, '#dbeafe');
    shGrad.addColorStop(1.0, '#93c5fd');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 112, 202);
    ctx.lineTo(cx + 112, 202);
    ctx.lineTo(cx + 106, 338);
    ctx.quadraticCurveTo(cx + 96, 434, cx, 482);
    ctx.quadraticCurveTo(cx - 96, 434, cx - 106, 338);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e5be62';
    ctx.lineWidth = 10;
    ctx.stroke();

    // 盾内皇家蓝菱形徽心
    ctx.fillStyle = '#1649bd';
    ctx.beginPath();
    ctx.moveTo(cx, 232);
    ctx.lineTo(cx + 76, 324);
    ctx.lineTo(cx, 436);
    ctx.lineTo(cx - 76, 324);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f6dc8d';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 盾心八芒冰晶霜星十字
    ctx.save();
    ctx.translate(cx, 324);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const len = k % 2 === 0 ? 66 : 42;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = k % 2 === 0 ? '#f0f9ff' : '#fde68a';
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(10, -14);
      ctx.lineTo(0, 0);
      ctx.lineTo(-10, -14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // 盾下左右舒展鎏金月桂枝与雪白百合
    [-1, 1].forEach((side) => {
      ctx.strokeStyle = '#e8c468';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, 502);
      ctx.quadraticCurveTo(cx + side * 86, 514, cx + side * 144, 444);
      ctx.stroke();
      for (let lf = 0; lf < 5; lf++) {
        const t = (lf + 1) / 5.5;
        const lx = cx + side * (28 + t * 112);
        const ly = 502 - t * t * 56;
        ctx.fillStyle = lf % 2 === 0 ? '#f6dc8d' : '#e0f2fe';
        ctx.beginPath();
        ctx.ellipse(lx, ly - 8, 14, 6, side * (-0.5 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // 四角巴洛克金箔卷花内框
  ctx.strokeStyle = 'rgba(232, 194, 102, 0.82)';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(248, 226, 156, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 古典油画厚涂笔触与油润罩染光泽
  for (let i = 0; i < 360; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(8,14,32,0.045)';
    ctx.fillRect(rnd() * w, rnd() * h, 8 + rnd() * 20, 2 + rnd() * 3.5);
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 彩窗投射于大理石地面的彩色玻璃折射光斑贴图 */
function createStainedFloorPoolTex(THREE, tracker, mode = 'lancet') {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  const cx = sz * 0.5;
  const cy = sz * 0.5;

  if (mode === 'rose') {
    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 118);
    bg.addColorStop(0, 'rgba(252, 232, 178, 0.72)');
    bg.addColorStop(0.35, 'rgba(59, 130, 246, 0.55)');
    bg.addColorStop(0.7, 'rgba(99, 102, 241, 0.30)');
    bg.addColorStop(1, 'rgba(30, 64, 175, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.fill();

    const pal = ['#3b82f6', '#f59e0b', '#38bdf8', '#818cf8', '#7dd3fc', '#fbbf24'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = pal[i % pal.length];
      ctx.globalAlpha = 0.52;
      ctx.beginPath();
      ctx.ellipse(58, 0, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(10, 18, 40, 0.48)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120);
    g.addColorStop(0, 'rgba(147, 197, 253, 0.74)');
    g.addColorStop(0.42, 'rgba(59, 130, 246, 0.48)');
    g.addColorStop(0.75, 'rgba(245, 196, 98, 0.24)');
    g.addColorStop(1, 'rgba(30, 58, 138, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);

    const cols = ['#38bdf8', '#6366f1', '#fbbf24', '#60a5fa', '#2563eb'];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, 16);
    ctx.quadraticCurveTo(sz - 28, 66, sz - 34, sz - 24);
    ctx.lineTo(34, sz - 24);
    ctx.quadraticCurveTo(28, 66, cx, 16);
    ctx.closePath();
    ctx.clip();

    const step = 32;
    for (let y = 16; y < sz - 16; y += step) {
      for (let x = 24; x < sz - 24; x += step) {
        const idx = (Math.floor(x / step) + Math.floor(y / step)) % cols.length;
        ctx.fillStyle = cols[idx];
        ctx.globalAlpha = 0.50;
        ctx.beginPath();
        ctx.moveTo(x + step * 0.5, y);
        ctx.lineTo(x + step, y + step * 0.5);
        ctx.lineTo(x + step * 0.5, y + step);
        ctx.lineTo(x, y + step * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, 16);
    ctx.lineTo(cx, sz - 24);
    ctx.stroke();
    ctx.restore();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 手抄金箔圣诗乐谱（用于管风琴谱架与圣坛圣典） */
function createHymnScoreTex(THREE, tracker) {
  const c = makeCanvas(256, 192);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6ebd2';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#c89e48';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 180);
  ctx.fillStyle = 'rgba(72, 46, 22, 0.24)';
  ctx.fillRect(125, 6, 6, 180);
  [18, 140].forEach((px) => {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(px, 20, 22, 22);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, 20, 22, 22);
    ctx.strokeStyle = '#473628';
    ctx.lineWidth = 1.2;
    for (let stave = 0; stave < 4; stave++) {
      const sy = 56 + stave * 30;
      for (let ln = 0; ln < 5; ln++) {
        ctx.beginPath();
        ctx.moveTo(px, sy + ln * 3.5);
        ctx.lineTo(px + 96, sy + ln * 3.5);
        ctx.stroke();
      }
      ctx.fillStyle = '#241911';
      for (let n = 0; n < 7; n++) {
        ctx.beginPath();
        ctx.arc(px + 10 + n * 13, sy + ((n * 3 + stave * 2) % 5) * 3.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * 正统哥特建筑构件工坊（簇柱、卷叶柱头、贝塞尔肋拱、玫瑰窗、橡木长椅、巴洛克圣画）
 * ============================================================================ */

/** 创建共享哥特簇柱高精度几何原件（一次构建，全堂 12 根束柱复用零冗余） */
function createClusteredPierAssets(THREE, tracker) {
  // 1. 线脚环箍（Shaft Ring / Annulet — LatheGeometry 凹凸经典哥特线脚）
  const shaftRingGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.46, 0.00),
    new THREE.Vector2(0.55, 0.025),
    new THREE.Vector2(0.51, 0.055),
    new THREE.Vector2(0.58, 0.105),
    new THREE.Vector2(0.58, 0.145),
    new THREE.Vector2(0.51, 0.195),
    new THREE.Vector2(0.55, 0.225),
    new THREE.Vector2(0.46, 0.250),
  ], 16));

  // 2. 阶梯阿提卡线脚柱础（Attic Torus-Scotia-Torus Moulded Base）
  const atticBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.68, 0.00),
    new THREE.Vector2(0.66, 0.07),
    new THREE.Vector2(0.56, 0.13),
    new THREE.Vector2(0.60, 0.20),
    new THREE.Vector2(0.50, 0.28),
    new THREE.Vector2(0.53, 0.34),
    new THREE.Vector2(0.45, 0.39),
  ], 16));

  // 3. 雕刻钟形柱头芯（Lathe Flared Calathus Bell Capital）
  const capitalBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.44, 0.00),
    new THREE.Vector2(0.51, 0.045),
    new THREE.Vector2(0.46, 0.095),
    new THREE.Vector2(0.49, 0.24),
    new THREE.Vector2(0.58, 0.42),
    new THREE.Vector2(0.71, 0.58),
    new THREE.Vector2(0.75, 0.64),
    new THREE.Vector2(0.69, 0.68),
  ], 16));

  // 4. 立体卷叶柱头叶片（Acanthus Leaf with Curled Crocket Tip）
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.115, 0.10, 0.095, 0.24);
  leafShape.quadraticCurveTo(0.13, 0.34, 0.058, 0.45);
  leafShape.quadraticCurveTo(0.0, 0.51, -0.058, 0.45);
  leafShape.quadraticCurveTo(-0.13, 0.34, -0.095, 0.24);
  leafShape.quadraticCurveTo(-0.115, 0.10, 0, 0);
  leafShape.closePath();

  const acanthusLeafGeo = tracker.geo(new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  acanthusLeafGeo.translate(0, 0, -0.022);

  // 叶片顶端卷涡苞珠（Volute Crocket Knob）
  const crocketGeo = tracker.geo(new THREE.DodecahedronGeometry(0.052, 0));

  return {
    shaftRingGeo,
    atticBaseGeo,
    capitalBellGeo,
    acanthusLeafGeo,
    crocketGeo,
  };
}

/** 在指定高度构建一组完整雕刻卷叶哥特柱头（Lathe 钟形核 + 双层 16 片卷叶 + 八角斜边冠板） */
function createCarvedFoliateCapital(THREE, tracker, assets, { scale = 1.0, stoneMat, accentMat, goldMat }) {
  const cg = new THREE.Group();

  const bell = new THREE.Mesh(assets.capitalBellGeo, stoneMat);
  bell.castShadow = true;
  cg.add(bell);

  // 下层 8 片宽大卷叶 + 上层 8 片错位高耸卷叶（Acanthus Leaves）
  for (let tier = 0; tier < 2; tier++) {
    const count = 8;
    const baseR = tier === 0 ? 0.47 : 0.53;
    const baseY = tier === 0 ? 0.06 : 0.16;
    const tilt = tier === 0 ? 0.24 : 0.34;
    const lfScale = tier === 0 ? 0.84 : 1.04;
    const phase = tier === 0 ? 0 : Math.PI / count;

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + phase;
      const leafWrap = new THREE.Group();
      leafWrap.position.set(Math.cos(a) * baseR, baseY, Math.sin(a) * baseR);
      leafWrap.rotation.y = -a + Math.PI * 0.5;

      const leaf = new THREE.Mesh(assets.acanthusLeafGeo, tier === 1 ? accentMat : stoneMat);
      leaf.rotation.x = tilt;
      leaf.scale.setScalar(lfScale);
      leafWrap.add(leaf);

      // 卷叶顶端的鎏金/雪瓷卷涡花蕾
      const tip = new THREE.Mesh(assets.crocketGeo, tier === 1 && i % 2 === 0 ? goldMat : accentMat);
      tip.position.set(0, 0.45 * lfScale, 0.17 * lfScale);
      leafWrap.add(tip);

      cg.add(leafWrap);
    }
  }

  // 双层倒角八角冠板（Moulded Octagonal Abacus）+ 香槟金柱头压线
  const abacusLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.74, 0.14, 8)), stoneMat);
  abacusLower.position.y = 0.72;
  const abacusGold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.86, 0.045, 8)), goldMat);
  abacusGold.position.y = 0.80;
  const abacusTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.90, 0.86, 0.14, 8)), accentMat);
  abacusTop.position.y = 0.88;
  cg.add(abacusLower, abacusGold, abacusTop);

  if (scale !== 1.0) cg.scale.setScalar(scale);
  return cg;
}

/**
 * 正统哥特簇柱（Clustered Gothic Pier）：
 * 八角阶梯石座 + 深凹槽核心石柱 + 4 根修长主附柱 + 4 根斜角细柱 + 线脚环箍 + 雕刻卷叶柱头
 */
function createClusteredPier(THREE, tracker, assets, {
  height = 10.2,
  lowerCapY = 6.42,
  scale = 1.0,
  stoneMat,
  accentMat,
  darkRecessMat,
  goldMat,
}) {
  const g = new THREE.Group();

  // 1. 三级八角阶梯石座 + 线脚阿提卡柱础
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.82, 0.88, 0.24, 8)), stoneMat);
  plinthA.position.y = 0.12;
  plinthA.receiveShadow = true;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.70, 0.78, 0.26, 8)), accentMat);
  plinthB.position.y = 0.37;
  const atticBase = new THREE.Mesh(assets.atticBaseGeo, stoneMat);
  atticBase.position.y = 0.50;
  const baseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.032, 8, 18)), goldMat);
  baseGold.rotation.x = Math.PI * 0.5;
  baseGold.position.y = 0.86;
  g.add(plinthA, plinthB, atticBase, baseGold);

  // 2. 凹槽核心石柱（Fluted Core）+ 8 道深石影凹槽立棱
  const lowerShaftH = lowerCapY - 0.88 - 0.54;
  const lowerCoreY = 0.88 + lowerShaftH * 0.5;
  const coreLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.41, 0.44, lowerShaftH, 16)), stoneMat);
  coreLower.position.y = lowerCoreY;
  coreLower.castShadow = true;
  coreLower.receiveShadow = true;
  g.add(coreLower);

  // 上段廊柱（lowerCapY + 0.90 -> height - 0.85）
  const upperStartY = lowerCapY + 0.36;
  const upperShaftH = Math.max(1.2, height - 0.88 - upperStartY);
  const upperCoreY = upperStartY + upperShaftH * 0.5;
  const coreUpper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.35, 0.38, upperShaftH, 12)), stoneMat);
  coreUpper.position.y = upperCoreY;
  coreUpper.castShadow = true;
  g.add(coreUpper);

  // 8 条纵向凹槽深石阴纹与浮雕棱线（彻底消除素色光杆感）
  const fluteGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, lowerShaftH, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const groove = new THREE.Mesh(fluteGeo, darkRecessMat);
    groove.position.set(Math.cos(a) * 0.415, lowerCoreY, Math.sin(a) * 0.415);
    g.add(groove);
  }

  // 3. 4 根修长正交主附柱（Cardinal Colonnettes）+ 独立小八角础 + 4 根斜角细附柱（Nook-shafts）
  const mainColGeo = tracker.geo(new THREE.CylinderGeometry(0.132, 0.142, lowerShaftH + 0.08, 12));
  const upperColGeo = tracker.geo(new THREE.CylinderGeometry(0.105, 0.112, upperShaftH + 0.06, 10));
  const colPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.175, 0.205, 0.42, 8));
  const colNeckGeo = tracker.geo(new THREE.TorusGeometry(0.148, 0.022, 6, 14));
  colNeckGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const cx = Math.cos(a) * 0.445;
    const cz = Math.sin(a) * 0.445;

    const cPlinth = new THREE.Mesh(colPlinthGeo, stoneMat);
    cPlinth.position.set(cx, 0.68, cz);
    const cShaft = new THREE.Mesh(mainColGeo, accentMat);
    cShaft.position.set(cx, lowerCoreY, cz);
    cShaft.castShadow = true;
    const cNeck = new THREE.Mesh(colNeckGeo, goldMat);
    cNeck.position.set(cx, 0.90, cz);
    const cUpper = new THREE.Mesh(upperColGeo, accentMat);
    cUpper.position.set(Math.cos(a) * 0.37, upperCoreY, Math.sin(a) * 0.37);
    g.add(cPlinth, cShaft, cNeck, cUpper);
  }

  // 4 根修长斜角细附柱
  const nookGeo = tracker.geo(new THREE.CylinderGeometry(0.078, 0.084, lowerShaftH + 0.04, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const nook = new THREE.Mesh(nookGeo, stoneMat);
    nook.position.set(Math.cos(a) * 0.42, lowerCoreY, Math.sin(a) * 0.42);
    g.add(nook);
  }

  // 4. 三道立体线脚环箍（Shaft Rings / Annulets，LatheGeometry）+ 上段环箍
  const goldBeadGeo = tracker.geo(new THREE.TorusGeometry(0.585, 0.018, 6, 20));
  goldBeadGeo.rotateX(Math.PI * 0.5);
  [2.12, 4.02, lowerCapY - 0.72].forEach((ry) => {
    const ring = new THREE.Mesh(assets.shaftRingGeo, stoneMat);
    ring.position.y = ry;
    const bead = new THREE.Mesh(goldBeadGeo, goldMat);
    bead.position.y = ry + 0.125;
    g.add(ring, bead);
  });

  // 上段细束柱环箍
  const upRing = new THREE.Mesh(assets.shaftRingGeo, stoneMat);
  upRing.scale.set(0.84, 0.78, 0.84);
  upRing.position.y = upperStartY + upperShaftH * 0.48;
  g.add(upRing);

  // 5. 主起拱雕刻卷叶柱头（y ≈ 5.88..6.80，主镜头上三分之一黄金位纤毫毕现）
  const mainCapital = createCarvedFoliateCapital(THREE, tracker, assets, {
    scale: 1.0,
    stoneMat,
    accentMat,
    goldMat,
  });
  mainCapital.position.y = lowerCapY - 0.54;
  g.add(mainCapital);

  // 6. 高层穹顶雕刻卷叶柱头（承接高层尖拱肋）
  const topCapital = createCarvedFoliateCapital(THREE, tracker, assets, {
    scale: 0.88,
    stoneMat,
    accentMat,
    goldMat,
  });
  topCapital.position.y = height - 0.86;
  g.add(topCapital);

  if (scale !== 1.0) g.scale.setScalar(scale);
  return g;
}

/**
 * 真正立体贝塞尔曲线哥特尖拱肋条（双对称 CubicBezierCurve3 + TubeGeometry，顶端成锐利哥特尖拱！）
 */
function createGothicBezierRib(THREE, tracker, pA, pB, apexY, radius, mat, {
  goldFilletMat = null,
  verticalPull = 0.66,
  inwardPull = 0.34,
  segments = 16,
} = {}) {
  const g = new THREE.Group();
  const apex = new THREE.Vector3((pA.x + pB.x) * 0.5, apexY, (pA.z + pB.z) * 0.5);

  const buildHalf = (start) => {
    const rise = Math.max(0.4, apex.y - start.y);
    const c1 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, apex.x, 0.14),
      start.y + rise * verticalPull,
      THREE.MathUtils.lerp(start.z, apex.z, 0.14)
    );
    const c2 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, apex.x, 1.0 - inwardPull),
      apex.y - rise * 0.08,
      THREE.MathUtils.lerp(start.z, apex.z, 1.0 - inwardPull)
    );
    return new THREE.CubicBezierCurve3(start, c1, c2, apex);
  };

  const curveL = buildHalf(pA);
  const curveR = buildHalf(pB);
  const tubeL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curveL, segments, radius, 8, false)), mat);
  const tubeR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curveR, segments, radius, 8, false)), mat);
  g.add(tubeL, tubeR);

  if (goldFilletMat) {
    const off = new THREE.Vector3(0, -radius * 0.78, 0);
    const filletL = new THREE.CubicBezierCurve3(
      pA.clone().add(off),
      curveL.v1.clone().add(off),
      curveL.v2.clone().add(off),
      apex.clone().add(off)
    );
    const filletR = new THREE.CubicBezierCurve3(
      pB.clone().add(off),
      curveR.v1.clone().add(off),
      curveR.v2.clone().add(off),
      apex.clone().add(off)
    );
    const fRad = Math.max(0.022, radius * 0.25);
    g.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(filletL, 12, fRad, 6, false)), goldFilletMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(filletR, 12, fRad, 6, false)), goldFilletMat)
    );
  }

  return g;
}

/** 单支贝塞尔扇形副肋（Tierceron Fan Rib：从柱头优雅弧起直汇拱心金结） */
function createSingleBezierRib(THREE, tracker, pStart, pEnd, radius, mat, { verticalPull = 0.68, segments = 14 } = {}) {
  const rise = Math.max(0.3, pEnd.y - pStart.y);
  const c1 = new THREE.Vector3(
    THREE.MathUtils.lerp(pStart.x, pEnd.x, 0.12),
    pStart.y + rise * verticalPull,
    THREE.MathUtils.lerp(pStart.z, pEnd.z, 0.12)
  );
  const c2 = new THREE.Vector3(
    THREE.MathUtils.lerp(pStart.x, pEnd.x, 0.66),
    pEnd.y - rise * 0.05,
    THREE.MathUtils.lerp(pStart.z, pEnd.z, 0.66)
  );
  const curve = new THREE.CubicBezierCurve3(pStart, c1, c2, pEnd);
  return new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, segments, radius, 8, false)), mat);
}

/** 交叉拱心雕花金结（Carved Gilded Foliate Vault Boss） */
function createVaultBoss(THREE, tracker, { scale = 1.0, stoneMat, goldMat, accentMat }) {
  const bg = new THREE.Group();

  // 石雕托盘与外金环
  const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.28, 0.16, 12)), stoneMat);
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.045, 8, 20)), goldMat);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = -0.06;
  bg.add(dish, ring);

  // 8 瓣放射雕花金莲叶
  const petGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(petGeo, i % 2 === 0 ? goldMat : accentMat);
    pet.scale.set(0.65, 0.45, 1.45);
    pet.position.set(Math.cos(a) * 0.22, -0.09, Math.sin(a) * 0.22);
    pet.rotation.y = -a + Math.PI * 0.5;
    bg.add(pet);
  }

  // 向下悬垂的雕花金结尖坠
  const drop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), goldMat);
  drop.scale.set(0.82, 1.35, 0.82);
  drop.position.y = -0.19;
  bg.add(drop);

  if (scale !== 1.0) bg.scale.setScalar(scale);
  return bg;
}

/**
 * 巴黎圣礼拜堂级中央玫瑰彩窗（防过曝精准自发光 + 立体深石雕 12 辐放射棂条 + 12 枚四叶石环）
 */
function createSainteChapelleRoseWindow(THREE, tracker, {
  radius = 2.66,
  roseTex,
  traceryStoneMat,
  outerStoneMat,
  goldMat,
}) {
  const g = new THREE.Group();

  // 1. 宝石质感彩绘玻璃芯（radius=2.66 精准避开远景层半透覆写，opacity=0.92 杜绝背后光晕爆白）
  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f0ff,
    map: roseTex,
    emissiveMap: roseTex,
    emissive: new THREE.Color(0xfff5e4),
    emissiveIntensity: 0.86,
    transparent: true,
    opacity: 0.92,
    roughness: 0.18,
    metalness: 0.04,
  }));
  const glassDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(radius, 48)), glassMat);
  g.add(glassDisc);

  // 2. 立体外层多层斜角石雕窗框（完全覆盖 r=2.44..2.98，与墙洞严丝合缝）
  const outerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.74, 0.22, 14, 48)), outerStoneMat);
  outerRim.position.z = 0.06;
  const innerChamfer = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.54, 0.095, 12, 48)), traceryStoneMat);
  innerChamfer.position.z = 0.11;
  const goldBeadOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.63, 0.024, 8, 48)), goldMat);
  goldBeadOuter.position.z = 0.18;
  g.add(outerRim, innerChamfer, goldBeadOuter);

  // 3. 深石雕立体放射棂条组（置于彩窗前侧 z = +0.08..+0.20，强逆光下呈现刀刻般哥特剪影！）
  const midWheelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.66, 0.068, 10, 40)), traceryStoneMat);
  midWheelRing.position.z = 0.11;
  const innerWheelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.068, 10, 32)), traceryStoneMat);
  innerWheelRing.position.z = 0.12;
  const innerGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.02, 6, 32)), goldMat);
  innerGoldRing.position.z = 0.175;
  g.add(midWheelRing, innerWheelRing, innerGoldRing);

  // 12 根立体放射哥特石雕小柱辐条 + 小柱头 + 12 枚外圈石雕圆环 + 12 枚内圈小尖拱瓣
  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 1.80, 8));
  const spokeCapGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.042, 0.10, 8));
  const oculusRingGeo = tracker.geo(new THREE.TorusGeometry(0.285, 0.042, 8, 20));
  const cuspArchGeo = tracker.geo(new THREE.TorusGeometry(0.21, 0.036, 8, 14, Math.PI));

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const am = ((i + 0.5) / 12) * Math.PI * 2;

    // 放射石柱辐条
    const spk = new THREE.Mesh(spokeGeo, traceryStoneMat);
    spk.position.set(Math.cos(a) * 1.65, Math.sin(a) * 1.65, 0.11);
    spk.rotation.z = a - Math.PI * 0.5;
    g.add(spk);

    // 辐条中环小雕柱头
    const cap = new THREE.Mesh(spokeCapGeo, outerStoneMat);
    cap.position.set(Math.cos(a) * 1.60, Math.sin(a) * 1.60, 0.13);
    cap.rotation.z = a - Math.PI * 0.5;
    g.add(cap);

    // 辐条间外圈 12 枚立体石雕玫瑰小圆环
    const oculus = new THREE.Mesh(oculusRingGeo, traceryStoneMat);
    oculus.position.set(Math.cos(am) * 2.11, Math.sin(am) * 2.11, 0.115);
    g.add(oculus);

    // 内圈 12 枚放射尖拱瓣石肋
    const cusp = new THREE.Mesh(cuspArchGeo, traceryStoneMat);
    cusp.position.set(Math.cos(am) * 1.38, Math.sin(am) * 1.38, 0.11);
    cusp.rotation.z = am - Math.PI * 0.5;
    g.add(cusp);
  }

  // 中心立体石雕星徽芯结（杜绝中心过白空洞）
  const centerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.048, 8, 20)), traceryStoneMat);
  centerRing.position.z = 0.13;
  const centerGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), goldMat);
  centerGem.scale.set(1.0, 1.0, 0.45);
  centerGem.position.z = 0.15;
  g.add(centerRing, centerGem);

  return {
    group: g,
    glassMat,
  };
}

/**
 * 巴黎圣礼拜堂级尖拱侧彩窗（真实尖拱 ShapeGeometry 玻璃 + 立体深石棂柱/横档/顶花窗 + 克制丁达尔光束）
 */
function createSainteChapelleLancetWindow(THREE, tracker, H, {
  width = 2.76,
  yBotOffset = -3.69,
  ySpringOffset = 3.67,
  theme = 'cobalt',
  lancetTex,
  traceryStoneMat,
  outerStoneMat,
  goldMat,
  shaftAngleX = 0.50,
  shaftAngleZ = 0.14,
}) {
  const g = new THREE.Group();
  const hw = width * 0.5;
  const archR = hw;
  const yTopOffset = ySpringOffset + archR;
  const totalH = yTopOffset - yBotOffset;

  // 1. 真实半圆/哥特拱顶彩窗 ShapeGeometry（规范化 UV 到 [0, 1]×[0, 1]）
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-hw, yBotOffset);
  glassShape.lineTo(-hw, ySpringOffset);
  glassShape.absarc(0, ySpringOffset, archR, Math.PI, 0, true);
  glassShape.lineTo(hw, yBotOffset);
  glassShape.closePath();

  const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 24));
  const posAttr = glassGeo.attributes.position;
  const uvAttr = glassGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    uvAttr.setXY(i, (px + hw) / width, (py - yBotOffset) / totalH);
  }
  uvAttr.needsUpdate = true;

  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f0ff,
    map: lancetTex,
    emissiveMap: lancetTex,
    emissive: new THREE.Color(0xf8fbff),
    emissiveIntensity: 0.84,
    transparent: true,
    opacity: 0.88,
    roughness: 0.18,
    metalness: 0.04,
  }));
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  g.add(glassMesh);

  // 2. 立体深石雕窗棂框架（前置 z = +0.08..+0.15，清晰勾勒双细窗与顶玫瑰圆窗）
  const jambH = ySpringOffset - yBotOffset + 0.15;
  const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, jambH, 0.34));
  [-hw - 0.10, hw + 0.10].forEach((jx) => {
    const j = new THREE.Mesh(jambGeo, outerStoneMat);
    j.position.set(jx, (yBotOffset + ySpringOffset) * 0.5, 0.08);
    g.add(j);
  });

  // 顶部立体拱券石框
  const archRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(archR + 0.08, 0.15, 10, 24, Math.PI)),
    outerStoneMat
  );
  archRim.position.set(0, ySpringOffset, 0.10);
  g.add(archRim);

  // 中央主石棂 + 左右细石棂 + 3 道雕花石横档
  const mainMullionH = ySpringOffset - yBotOffset - 0.12;
  const mainMullion = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.052, 0.056, mainMullionH, 8)),
    traceryStoneMat
  );
  mainMullion.position.set(0, yBotOffset + mainMullionH * 0.5, 0.10);
  g.add(mainMullion);

  const subMullionGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, mainMullionH - 0.35, 6));
  [-hw * 0.5, hw * 0.5].forEach((mx) => {
    const sm = new THREE.Mesh(subMullionGeo, traceryStoneMat);
    sm.position.set(mx, yBotOffset + (mainMullionH - 0.35) * 0.5, 0.09);
    g.add(sm);
  });

  const transomGeo = tracker.geo(new THREE.BoxGeometry(width - 0.06, 0.075, 0.12));
  [-1.65, 0.45, 2.55].forEach((ty) => {
    const tr = new THREE.Mesh(transomGeo, traceryStoneMat);
    tr.position.set(0, ty, 0.095);
    g.add(tr);
  });

  // 窗顶哥特双小尖拱 + 6 辐顶部石雕小玫瑰窗棂
  [-hw * 0.48, hw * 0.48].forEach((ax) => {
    const subArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(hw * 0.46, 0.044, 8, 16, Math.PI)),
      traceryStoneMat
    );
    subArch.position.set(ax, ySpringOffset - 0.32, 0.10);
    g.add(subArch);
  });

  const topOculusY = ySpringOffset + 0.56;
  const topOculus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.055, 8, 22)), traceryStoneMat);
  topOculus.position.set(0, topOculusY, 0.11);
  const topGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.016, 6, 22)), goldMat);
  topGoldRing.position.set(0, topOculusY, 0.155);
  g.add(topOculus, topGoldRing);

  const oSpokeGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.88, 6));
  for (let s = 0; s < 3; s++) {
    const sp = new THREE.Mesh(oSpokeGeo, traceryStoneMat);
    sp.position.set(0, topOculusY, 0.105);
    sp.rotation.z = (s / 3) * Math.PI;
    g.add(sp);
  }

  // 3. 克制清透的斜泻丁达尔体积光束（避免发白洗色，保留彩窗清晰细节）
  const shaft = H.createVolumetricShaft(tracker, {
    topR: width * 0.38,
    botR: width * 0.96,
    height: 14.2,
    color: theme === 'frost' ? 0x93c5fd : 0x7db3ff,
    opacity: 0.11,
    readabilityBoost: 0.85,
    tintWeight: theme === 'frost' ? 0.20 : 0.14,
  });
  shaft.mesh.position.set(Math.sin(shaftAngleZ) * 2.5, -2.55, 4.45);
  shaft.mesh.rotation.set(shaftAngleX, 0, shaftAngleZ);
  g.add(shaft.mesh);

  return {
    group: g,
    glassMat,
    shaft,
  };
}

/**
 * 哥特雕刻橡木祈祷长椅（Carved Gothic Oak Pew）：
 * 三叶尖顶雕花端板（Poppyhead Ends）+ 凹框亚麻褶饰板（Linenfold）+ 斜坡圣经书架 + 深红丝绒跪垫与黄铜边饰
 */
function createPrayerPew(THREE, tracker, {
  length = 4.6,
  oakLinenMat,
  woodMat,
  darkWoodMat,
  velvetMat,
  goldMat,
  scoreMat,
}) {
  const g = new THREE.Group();

  // 1. 橡木座板 + 下沿哥特尖拱裙板（Modesty Apron）
  const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length, 0.075, 0.48)), woodMat);
  seat.position.set(0, 0.46, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;

  const frontBullnose = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, length, 8)), darkWoodMat);
  frontBullnose.rotation.z = Math.PI * 0.5;
  frontBullnose.position.set(0, 0.46, -0.24);

  const seatBrassTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.12, 0.022, 0.028)), goldMat);
  seatBrassTrim.position.set(0, 0.495, -0.245);

  const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.18, 0.16, 0.05)), darkWoodMat);
  apron.position.set(0, 0.35, -0.18);
  g.add(seat, frontBullnose, seatBrassTrim, apron);

  // 2. 凹框亚麻褶饰板（Linenfold Paneling）雕花高靠背 + 竖向哥特立梃与尖拱线脚
  const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.10, 0.66, 0.075)), oakLinenMat);
  back.position.set(0, 0.80, 0.22);
  back.rotation.x = 0.08;
  back.castShadow = true;
  back.receiveShadow = true;
  g.add(back);

  // 靠背分格雕花竖梃与哥特小尖拱额饰（4 格）
  const bayCount = 4;
  const bayW = (length - 0.26) / bayCount;
  const stileGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.67, 0.095));
  const bayArchGeo = tracker.geo(new THREE.TorusGeometry(bayW * 0.34, 0.018, 6, 14, Math.PI));
  for (let b = 0; b <= bayCount; b++) {
    const sx = -length * 0.5 + 0.13 + b * bayW;
    const stile = new THREE.Mesh(stileGeo, darkWoodMat);
    stile.position.set(sx, 0.80, 0.22);
    stile.rotation.x = 0.08;
    g.add(stile);
    if (b < bayCount) {
      const arch = new THREE.Mesh(bayArchGeo, goldMat);
      arch.position.set(sx + bayW * 0.5, 0.94, 0.18);
      g.add(arch);
    }
  }

  // 顶部雕花圆滚扶手冠木 + 黄铜镶嵌饰条
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length + 0.04, 0.095, 0.14)), darkWoodMat);
  topRail.position.set(0, 1.15, 0.255);
  const topCrestBead = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, length + 0.02, 8)), woodMat);
  topCrestBead.rotation.z = Math.PI * 0.5;
  topCrestBead.position.set(0, 1.205, 0.255);
  const trimBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.16, 0.026, 0.098)), goldMat);
  trimBar.position.set(0, 1.09, 0.235);
  g.add(topRail, topCrestBead, trimBar);

  // 3. 深红丝绒座垫（含黄铜压边）+ 可翻折深红丝绒跪垫（Kneeler）与铜钉装饰
  const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.18, 0.056, 0.38)), velvetMat);
  cushion.position.set(0, 0.522, -0.01);

  const kneelerBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.24, 0.05, 0.22)), darkWoodMat);
  kneelerBoard.position.set(0, 0.16, -0.36);
  const kneelerPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.30, 0.052, 0.18)), velvetMat);
  kneelerPad.position.set(0, 0.205, -0.36);
  const kneelerBrassEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.28, 0.018, 0.022)), goldMat);
  kneelerBrassEdge.position.set(0, 0.185, -0.455);
  g.add(cushion, kneelerBoard, kneelerPad, kneelerBrassEdge);

  // 跪垫下方雕花木腿支架 + 铜铆钉点缀
  const kLegGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.16, 0.16));
  const studGeo = tracker.geo(new THREE.SphereGeometry(0.013, 6, 6));
  [-length * 0.36, 0, length * 0.36].forEach((kx) => {
    const kl = new THREE.Mesh(kLegGeo, darkWoodMat);
    kl.position.set(kx, 0.08, -0.36);
    g.add(kl);
  });
  for (let s = -4; s <= 4; s++) {
    const st = new THREE.Mesh(studGeo, goldMat);
    st.position.set(s * ((length - 0.5) / 8), 0.195, -0.455);
    g.add(st);
  }

  // 4. 后侧斜坡圣经书架（Sloped Bible / Hymnal Rack）+ 黄铜挡书杆 + 雕花牛腿托架 + 摊开圣诗册
  const bookSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.36, 0.036, 0.18)), woodMat);
  bookSlope.position.set(0, 0.87, 0.33);
  bookSlope.rotation.x = 0.28;
  const bookLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.34, 0.038, 0.028)), goldMat);
  bookLip.position.set(0, 0.845, 0.415);
  g.add(bookSlope, bookLip);

  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.14, 0.14));
  [-length * 0.34, 0, length * 0.34].forEach((cx) => {
    const corbel = new THREE.Mesh(corbelGeo, darkWoodMat);
    corbel.position.set(cx, 0.78, 0.31);
    g.add(corbel);
  });

  [-length * 0.25, length * 0.25].forEach((bx) => {
    const book = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.028, 0.23)), scoreMat);
    book.position.set(bx, 0.905, 0.33);
    book.rotation.x = 0.28;
    g.add(book);
  });

  // 5. 两侧三叶尖顶雕花端板（Poppyhead Bench Ends — ExtrudeGeometry 真实哥特三叶鸢尾尖顶轮廓）
  const endShape = new THREE.Shape();
  // 在 (z, y) 平面绘制端板剪影，稍后绕 Y 轴旋转成垂直侧面
  endShape.moveTo(-0.34, 0.0);
  endShape.lineTo(0.34, 0.0);
  endShape.lineTo(0.32, 0.12);
  endShape.lineTo(0.28, 0.16);
  endShape.lineTo(0.29, 1.08);
  // 顶部三叶花（Poppyhead Fleur-de-lis Finial）偏后方与靠背优雅融合（避让过道烛台 z+0.18）
  endShape.quadraticCurveTo(0.24, 1.22, 0.14, 1.24);
  endShape.quadraticCurveTo(0.22, 1.32, 0.10, 1.38);
  endShape.quadraticCurveTo(0.04, 1.50, -0.02, 1.54); // 中央三叶尖顶
  endShape.quadraticCurveTo(-0.08, 1.50, -0.14, 1.38);
  endShape.quadraticCurveTo(-0.24, 1.32, -0.16, 1.22);
  endShape.quadraticCurveTo(-0.26, 1.10, -0.26, 0.86);
  // 舒适前倾扶手弧度
  endShape.quadraticCurveTo(-0.32, 0.62, -0.32, 0.16);
  endShape.lineTo(-0.34, 0.12);
  endShape.closePath();

  const endGeo = tracker.geo(new THREE.ExtrudeGeometry(endShape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  endGeo.translate(0, 0, -0.0475);
  endGeo.rotateY(Math.PI * 0.5);

  const endArchGeo = tracker.geo(new THREE.TorusGeometry(0.17, 0.018, 6, 14, Math.PI));
  const endRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));

  [-length * 0.5, length * 0.5].forEach((sx) => {
    const panel = new THREE.Mesh(endGeo, darkWoodMat);
    panel.position.set(sx, 0, 0.02);
    panel.castShadow = true;
    panel.receiveShadow = true;
    g.add(panel);

    const outDir = sx > 0 ? 1 : -1;
    // 外侧面哥特尖拱金线浮雕 + 三叶中心鎏金花结 + 扶手铜铆
    const archTrim = new THREE.Mesh(endArchGeo, goldMat);
    archTrim.rotation.y = Math.PI * 0.5;
    archTrim.position.set(sx + outDir * 0.068, 0.72, 0.02);

    const verticalFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.52, 0.022)), goldMat);
    verticalFillet.position.set(sx + outDir * 0.068, 0.46, -0.15);
    const verticalFilletB = verticalFillet.clone();
    verticalFilletB.position.z = 0.19;

    const poppyRosette = new THREE.Mesh(endRosetteGeo, goldMat);
    poppyRosette.scale.set(0.55, 1.15, 1.15);
    poppyRosette.position.set(sx + outDir * 0.068, 1.34, 0.04);

    const footPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.08, 0.74)), darkWoodMat);
    footPlinth.position.set(sx, 0.04, 0.02);

    g.add(archTrim, verticalFillet, verticalFilletB, poppyRosette, footPlinth);
  });

  return g;
}

/**
 * 巴洛克镀金多层雕框 + 高精 Canvas2D 神圣星月/雪瓷徽章圣坛油画（含雕花胡桃木圣画架）
 */
function createBaroqueSacredEaselPainting(THREE, tracker, {
  width = 1.24,
  height = 1.54,
  artTex,
  goldMat,
  antiqueGoldMat,
  woodMat,
  darkWoodMat,
  canvasNormalMap,
  glowTex,
}) {
  const eg = new THREE.Group();

  // 1. 精雕哥特胡桃木圣画架（含斜柱、黄铜托钉与稳固后撑）
  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.x = -0.10;
  [-0.38, 0.38].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.062, 2.38, 0.066)), darkWoodMat);
    leg.position.set(lx * 0.72, 1.18, 0);
    leg.rotation.z = lx > 0 ? 0.11 : -0.11;
    leg.castShadow = true;
    tiltGroup.add(leg);
  });
  const lowerBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.055, 0.06)), darkWoodMat);
  lowerBar.position.set(0, 0.42, 0);
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.082, 0.18)), woodMat);
  ledge.position.set(0, 0.90, 0.075);
  const ledgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.024, 0.03)), goldMat);
  ledgeGold.position.set(0, 0.90, 0.168);
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 2.25, 0.062)), darkWoodMat);
  backLeg.position.set(0, 1.08, -0.35);
  backLeg.rotation.x = 0.27;
  tiltGroup.add(lowerBar, ledge, ledgeGold);
  eg.add(backLeg, tiltGroup);

  // 2. 巴洛克多层镀金雕刻画框（三层斜角金框 + 奶油丝绒内衬 + 四角雕花涡卷 + 断山花金冠）
  const frameGroup = new THREE.Group();
  frameGroup.position.set(0, 1.72, 0.065);
  tiltGroup.add(frameGroup);

  const hw = width * 0.5;
  const hh = height * 0.5;
  const makeRectFrameGeo = (ow, oh, iw, ih, depth, bevel) => {
    const sh = new THREE.Shape();
    sh.moveTo(-ow, -oh);
    sh.lineTo(ow, -oh);
    sh.lineTo(ow, oh);
    sh.lineTo(-ow, oh);
    sh.closePath();
    const hl = new THREE.Path();
    hl.moveTo(-iw, -ih);
    hl.lineTo(iw, -ih);
    hl.lineTo(iw, ih);
    hl.lineTo(-iw, ih);
    hl.closePath();
    sh.holes.push(hl);
    return tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.9,
      bevelSegments: 2,
    }));
  };

  // 外层宽大巴洛克镀金雕框
  const outerFrame = new THREE.Mesh(makeRectFrameGeo(hw, hh, hw - 0.11, hh - 0.11, 0.072, 0.032), goldMat);
  outerFrame.castShadow = true;
  // 中层古铜金深凹线脚框
  const midFrame = new THREE.Mesh(makeRectFrameGeo(hw - 0.095, hh - 0.095, hw - 0.155, hh - 0.155, 0.052, 0.018), antiqueGoldMat);
  midFrame.position.z = 0.022;
  // 内层细金珠线脚
  const innerFillet = new THREE.Mesh(makeRectFrameGeo(hw - 0.145, hh - 0.145, hw - 0.18, hh - 0.18, 0.034, 0.012), goldMat);
  innerFillet.position.z = 0.034;
  frameGroup.add(outerFrame, midFrame, innerFillet);

  // 四角巴洛克涡卷雕花花结（Acanthus Corner Cartouches）
  const cornerGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 1));
  const cornerRingGeo = tracker.geo(new THREE.TorusGeometry(0.072, 0.016, 6, 14));
  [[-hw + 0.05, -hh + 0.05], [hw - 0.05, -hh + 0.05], [-hw + 0.05, hh - 0.05], [hw - 0.05, hh - 0.05]].forEach(([cx, cy]) => {
    const r = new THREE.Mesh(cornerGeo, goldMat);
    r.scale.set(1.1, 1.1, 0.42);
    r.position.set(cx, cy, 0.095);
    const cr = new THREE.Mesh(cornerRingGeo, antiqueGoldMat);
    cr.position.set(cx, cy, 0.092);
    frameGroup.add(r, cr);
  });

  // 顶冠巴洛克涡卷山花与镀金圣徽星冠（Baroque Scrolled Pediment Crown）
  const crownArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.032, 8, 18, Math.PI)), goldMat);
  crownArch.position.set(0, hh - 0.02, 0.068);
  const crownStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), goldMat);
  crownStar.scale.set(0.9, 1.45, 0.42);
  crownStar.position.set(0, hh + 0.24, 0.075);
  [-0.24, 0.24].forEach((sx) => {
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.022, 6, 14)), antiqueGoldMat);
    scroll.position.set(sx, hh + 0.06, 0.072);
    frameGroup.add(scroll);
  });
  frameGroup.add(crownArch, crownStar);

  // 3. 高精 Canvas2D 圣坛油画画芯（带细腻画布法线与温润罩光）
  const artMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: artTex,
    normalMap: canvasNormalMap || null,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.42,
    metalness: 0.06,
  }));
  const canvasMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry((hw - 0.175) * 2.04, (hh - 0.175) * 2.04)), artMat);
  canvasMesh.position.z = 0.044;
  frameGroup.add(canvasMesh);

  // 画框背面暗木背板
  const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.04, height - 0.04, 0.025)), darkWoodMat);
  backBoard.position.z = -0.015;
  frameGroup.add(backBoard);

  // 顶部黄铜美术馆柔和画灯条
  const lampHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 10)), goldMat);
  lampHood.rotation.z = Math.PI * 0.5;
  lampHood.position.set(0, hh + 0.16, 0.30);
  const lampGlow = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a8,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  lampGlow.position.set(0, hh - 0.04, 0.22);
  lampGlow.scale.set(1.05, 0.52, 1);
  frameGroup.add(lampHood, lampGlow);

  return eg;
}

/** 左侧/右侧宏伟哥特尖拱出口门廊 */
function createGothicPortalArch(THREE, tracker, {
  side = 'left',
  stoneMat,
  darkWoodMat,
  goldMat,
  bannerMat,
  glassTex = null,
  glowTex,
}) {
  const g = new THREE.Group();
  const isRight = side === 'right';

  const jambGeo = tracker.geo(new THREE.BoxGeometry(0.55, 4.4, 0.95));
  [-1.55, 1.55].forEach((ox) => {
    const j = new THREE.Mesh(jambGeo, stoneMat);
    j.position.set(ox, 2.2, 0);
    g.add(j);
  });

  const archOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.62, 0.26, 10, 24, Math.PI)), stoneMat);
  archOuter.position.set(0, 4.25, 0.06);
  const archGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.055, 8, 22, Math.PI)), goldMat);
  archGold.position.set(0, 4.25, 0.24);
  const keystone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), goldMat);
  keystone.position.set(0, 5.88, 0.22);
  g.add(archOuter, archGold, keystone);

  const doorBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.65, 4.25, 0.22)), darkWoodMat);
  doorBack.position.set(0, 2.12, -0.18);
  g.add(doorBack);

  let doorGlassMat = null;
  let portalGlowMat = null;

  if (isRight && glassTex) {
    doorGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: glassTex,
      emissiveMap: glassTex,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.88,
      roughness: 0.16,
      metalness: 0.06,
    }));
    const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 3.65)), doorGlassMat);
    glassPane.position.set(0, 2.35, -0.05);
    g.add(glassPane);

    const fanPane = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.32, 20, 0, Math.PI)), doorGlassMat);
    fanPane.position.set(0, 4.25, -0.06);
    g.add(fanPane);

    portalGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(portalGlowMat);
    sp.position.set(0, 2.4, 0.45);
    sp.scale.set(3.4, 4.8, 1);
    g.add(sp);
  } else {
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 4.25, 0.28)), goldMat);
    mullion.position.set(0, 2.12, -0.08);
    g.add(mullion);
    [-0.36, 0.36].forEach((rx) => {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.025, 8, 16)), goldMat);
      ring.position.set(rx, 1.85, -0.03);
      g.add(ring);
    });
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 8)), goldMat);
    pole.rotation.z = Math.PI * 0.5;
    pole.position.set(-2.25, 5.25, 0.25);
    const flag = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.08, 3.1)), bannerMat);
    flag.position.set(-2.25, 3.65, 0.24);
    g.add(pole, flag);
  }

  const sconceFlames = [];
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf80 }));
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffcf70,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  [-1.95, 1.95].forEach((sx) => {
    const holder = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.04, 0.42, 8)), goldMat);
    holder.position.set(sx, 2.85, 0.42);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.065, 0.22, 6)), flameMat);
    fl.position.set(sx, 3.16, 0.42);
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(sx, 3.16, 0.45);
    halo.scale.set(0.95, 0.95, 1);
    g.add(holder, fl, halo);
    sconceFlames.push(fl);
  });

  const sconceLight = new THREE.PointLight(isRight ? 0xbae6fd : 0xffcb78, 1.25, 10, 1.6);
  sconceLight.position.set(0, 3.2, 1.1);
  g.add(sconceLight);

  return {
    group: g,
    update(elapsed, env) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 8.2 + (isRight ? 1.7 : 0));
      for (let i = 0; i < sconceFlames.length; i++) {
        sconceFlames[i].scale.y = 0.9 + 0.2 * Math.sin(elapsed * 10.5 + i * 2.1);
      }
      if (doorGlassMat) {
        doorGlassMat.emissiveIntensity = Math.min(1.05, 0.72 + (env.sunFactor || 0) * 0.20 + (env.duskFactor || 0) * 0.14 + (env.lightningFlash || 0) * 0.35);
      }
      if (portalGlowMat) {
        portalGlowMat.opacity = (0.16 + (env.sunFactor || 0) * 0.16 + (env.duskFactor || 0) * 0.14 + (env.lightningFlash || 0) * 0.24) * flk;
      }
      sconceLight.intensity = (0.95 + (env.duskFactor || 0) * 0.40 + (env.nightFactor || 0) * 0.65) * flk;
    },
  };
}

/**
 * 创意奇观① · 宏伟直通穹顶的黄铜管风琴（升级：阶梯风箱木雕框 + 25 根镀金音管唇口 + 哥特尖饰冠顶）
 */
function createGrandPipeOrgan(THREE, tracker, {
  oakLinenMat,
  woodMat,
  darkWoodMat,
  goldMat,
  antiqueGoldMat,
  velvetMat,
  scoreMat,
  glowTex,
}) {
  const g = new THREE.Group();

  // 1. 双层哥特雕花胡桃木底座 + 亚麻褶饰护墙风琴匣
  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.8, 0.34, 2.45)), darkWoodMat);
  plinth.position.set(0, 0.17, 0);
  const lowerCase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.15, 2.75, 1.85)), oakLinenMat);
  lowerCase.position.set(0, 1.72, -0.1);
  lowerCase.castShadow = true;
  lowerCase.receiveShadow = true;
  g.add(plinth, lowerCase);

  // 2. 阶梯风箱木雕悬挑框（Stepped Corbelled Windchest Overhang + 6 枚 S 曲线牛腿托架）
  const chestStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.48, 0.24, 2.08)), darkWoodMat);
  chestStep1.position.set(0, 3.16, -0.04);
  const chestStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.82, 0.28, 2.26)), woodMat);
  chestStep2.position.set(0, 3.40, 0.02);
  const goldCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.90, 0.075, 2.32)), goldMat);
  goldCornice.position.set(0, 3.56, 0.02);
  const lowerGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.54, 0.055, 2.14)), antiqueGoldMat);
  lowerGoldTrim.position.set(0, 3.04, -0.04);
  g.add(chestStep1, chestStep2, goldCornice, lowerGoldTrim);

  // 6 枚阶梯风箱雕花木托架（Carved S-Corbels）
  const corbelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.35, 0.84),
    new THREE.Vector3(0, 2.68, 0.94),
    new THREE.Vector3(0, 2.98, 1.06),
    new THREE.Vector3(0, 3.24, 1.14),
  ]);
  const corbelGeo = tracker.geo(new THREE.TubeGeometry(corbelCurve, 10, 0.085, 6, false));
  [-2.48, -1.52, -0.78, 0.78, 1.52, 2.48].forEach((cx) => {
    const cb = new THREE.Mesh(corbelGeo, darkWoodMat);
    cb.position.x = cx;
    const boss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.058, 8, 8)), goldMat);
    boss.position.set(cx, 3.02, 1.08);
    g.add(cb, boss);
  });

  // 3. 三塔两翼阶梯风箱木雕音管框（Outer Towers ±2.52, Inner Pilasters ±0.86, Central Crown）+ 哥特尖饰冠顶
  const towerPilasters = [
    { x: -2.56, h: 7.25, spireH: 1.55, isOuter: true },
    { x: -1.48, h: 5.55, spireH: 1.05, isOuter: false },
    { x: -0.78, h: 6.45, spireH: 1.32, isOuter: false },
    { x: 0.78, h: 6.45, spireH: 1.32, isOuter: false },
    { x: 1.48, h: 5.55, spireH: 1.05, isOuter: false },
    { x: 2.56, h: 7.25, spireH: 1.55, isOuter: true },
  ];

  const finialRingGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.024, 6, 14));
  finialRingGeo.rotateX(Math.PI * 0.5);
  const crocketDotGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));

  towerPilasters.forEach((tp) => {
    const w = tp.isOuter ? 0.30 : 0.22;
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, tp.h, 0.34)), darkWoodMat);
    pil.position.set(tp.x, 3.45 + tp.h * 0.5, 0.78);
    pil.castShadow = true;

    // 柱身鎏金竖饰线脚
    const pilTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, tp.h - 0.3, 0.06)), goldMat);
    pilTrim.position.set(tp.x, 3.45 + tp.h * 0.5, 0.96);

    // 哥特尖塔冠顶（八棱尖塔 + 卷叶锯齿 crockets + 十字金花顶饰）
    const topY = 3.45 + tp.h;
    const crownCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(w * 0.85, w * 0.65, 0.24, 8)), woodMat);
    crownCap.position.set(tp.x, topY + 0.12, 0.78);
    const collar = new THREE.Mesh(finialRingGeo, goldMat);
    collar.position.set(tp.x, topY + 0.24, 0.78);
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(w * 0.68, tp.spireH, 6)), goldMat);
    spire.position.set(tp.x, topY + 0.24 + tp.spireH * 0.5, 0.78);
    const fleuron = new THREE.Mesh(crocketDotGeo, goldMat);
    fleuron.scale.set(0.9, 1.8, 0.9);
    fleuron.position.set(tp.x, topY + 0.28 + tp.spireH, 0.78);
    g.add(pil, pilTrim, crownCap, collar, spire, fleuron);

    // 尖塔棱边 3 对哥特卷叶齿饰（Crockets）
    for (let c = 0; c < 3; c++) {
      const cy = topY + 0.42 + c * (tp.spireH * 0.26);
      const cr = (w * 0.62) * (1 - c * 0.24);
      [-cr, cr].forEach((ox) => {
        const crk = new THREE.Mesh(crocketDotGeo, antiqueGoldMat);
        crk.position.set(tp.x + ox, cy, 0.78);
        g.add(crk);
      });
    }
  });

  // 阶梯管塔镂空哥特木雕垂花饰板（Pipe Shades）+ 阶梯横冠梁
  const pipeBays = [
    { x: -2.02, w: 1.06, topY: 9.85, gableH: 0.72 },
    { x: -1.13, w: 0.68, topY: 8.65, gableH: 0.46 },
    { x: 0.0, w: 1.54, topY: 9.72, gableH: 0.98 },
    { x: 1.13, w: 0.68, topY: 8.65, gableH: 0.46 },
    { x: 2.02, w: 1.06, topY: 9.85, gableH: 0.72 },
  ];

  pipeBays.forEach((bay) => {
    // 阶梯顶木雕横梁
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bay.w + 0.14, 0.22, 0.36)), darkWoodMat);
    beam.position.set(bay.x, bay.topY, 0.74);
    const beamGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bay.w + 0.18, 0.055, 0.40)), goldMat);
    beamGold.position.set(bay.x, bay.topY + 0.13, 0.74);

    // 垂花尖拱雕花管罩（Pipe Shade Arch）
    const shadeArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(bay.w * 0.42, 0.038, 6, 16, Math.PI)),
      goldMat
    );
    shadeArch.position.set(bay.x, bay.topY - 0.46, 0.78);

    // 顶部哥特人字山花冠顶（Gabled Wimperg Crown）
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-bay.w * 0.48, 0);
    gableShape.lineTo(0, bay.gableH);
    gableShape.lineTo(bay.w * 0.48, 0);
    gableShape.lineTo(bay.w * 0.34, 0);
    gableShape.lineTo(0, bay.gableH * 0.70);
    gableShape.lineTo(-bay.w * 0.34, 0);
    gableShape.closePath();
    const gableGeo = tracker.geo(new THREE.ExtrudeGeometry(gableShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 1,
    }));
    const gable = new THREE.Mesh(gableGeo, goldMat);
    gable.position.set(bay.x, bay.topY + 0.12, 0.72);

    // 山花中央哥特圆玫瑰与尖顶花蕾
    const gRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bay.gableH * 0.22, 0.022, 6, 14)), antiqueGoldMat);
    gRing.position.set(bay.x, bay.topY + 0.12 + bay.gableH * 0.36, 0.78);
    const gTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.42, 6)), goldMat);
    gTip.position.set(bay.x, bay.topY + 0.32 + bay.gableH, 0.76);

    g.add(beam, beamGold, shadeArch, gable, gRing, gTip);
  });

  // 上层音管横梁护栏（拉紧 25 根黄铜音管）
  [5.4, 7.6].forEach((ry) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 0.12, 0.12)), goldMat);
    rail.position.set(0, ry, 0.65);
    g.add(rail);
  });

  // 4. 三层象牙白键 / 乌木黑键演奏台（Console）+ 音栓 + 乐谱架 + 红绒琴凳 + 脚踏低音键阵
  const consoleBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 1.28, 0.96)), darkWoodMat);
  consoleBody.position.set(0, 0.88, 1.08);
  g.add(consoleBody);

  const ivoryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.26, metalness: 0.04 }));
  const ebonyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.32, metalness: 0.12 }));

  for (let manual = 0; manual < 3; manual++) {
    const ky = 1.06 + manual * 0.145;
    const kz = 1.46 - manual * 0.14;
    const whiteBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.05, 0.20)), ivoryMat);
    whiteBed.position.set(0, ky, kz);
    g.add(whiteBed);
    for (let k = -6; k <= 6; k++) {
      if (k === 0 || k === -3 || k === 4) continue;
      const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.042, 0.12)), ebonyMat);
      bk.position.set(k * 0.125, ky + 0.036, kz - 0.03);
      g.add(bk);
    }
  }

  [-1.02, 1.02].forEach((sx) => {
    for (let row = 0; row < 3; row++) {
      const knob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 8)), goldMat);
      knob.rotation.x = Math.PI * 0.5;
      knob.position.set(sx, 1.15 + row * 0.13, 1.56);
      g.add(knob);
    }
  });

  const rack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.56, 0.04)), scoreMat);
  rack.position.set(0, 1.78, 1.14);
  rack.rotation.x = -0.26;
  const benchSeat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.09, 0.44)), velvetMat);
  benchSeat.position.set(0, 0.64, 2.02);
  [-0.66, 0.66].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.62, 0.42)), darkWoodMat);
    leg.position.set(lx, 0.31, 2.02);
    g.add(leg);
  });
  for (let p = -6; p <= 6; p++) {
    const pedal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.04, 0.58)), woodMat);
    pedal.position.set(p * 0.11, 0.05, 1.58);
    g.add(pedal);
  }
  g.add(rack, benchSeat);

  // 5. 25 根独立可点亮律动的闪耀黄铜音管 + 立体镀金音管唇口（Labium）+ 调音冠环
  const pipes = [];
  const pipeCount = 25;
  const ringGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.022, 6, 14));
  const mouthCavityGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.14, 0.045));
  const upperLipGeo = tracker.geo(new THREE.ConeGeometry(0.072, 0.20, 4));
  const lowerLipGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.036, 0.055));
  const crownFlareGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.098, 0.14, 10));

  for (let i = 0; i < pipeCount; i++) {
    const u = (i / (pipeCount - 1)) * 2 - 1;
    const absU = Math.abs(u);
    const twinWing = Math.pow(absU, 1.35) * 3.15;
    const centerCrown = Math.exp(-u * u * 7.5) * 2.55;
    const pipeH = 3.25 + twinWing + centerCrown;
    const pipeR = 0.058 + (pipeH - 3.2) * 0.011;
    const px = u * 2.34;
    const pz = 0.34 - Math.cos(absU * Math.PI * 1.5) * 0.16;

    const pipeMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c166,
      emissive: new THREE.Color(0xfde68a),
      emissiveIntensity: 0.07,
      roughness: 0.22,
      metalness: 0.90,
    }));

    const pipeGroup = new THREE.Group();
    pipeGroup.position.set(px, 3.48, pz);

    const footH = 0.56;
    const foot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(pipeR, footH, 10)), pipeMat);
    foot.rotation.x = Math.PI;
    foot.position.y = footH * 0.5;

    const bodyH = pipeH - footH;
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(pipeR, pipeR * 0.96, bodyH, 10)), pipeMat);
    body.position.y = footH + bodyH * 0.5;
    body.castShadow = true;

    // 镀金音管唇口（Gilded Pipe Mouth / Labium：暗音孔 + 镀金尖瓣上唇 + 凸出下唇线）
    const rScale = pipeR / 0.088;
    const mouthCavity = new THREE.Mesh(mouthCavityGeo, ebonyMat);
    mouthCavity.scale.set(rScale * 0.85, rScale * 0.88, rScale);
    mouthCavity.position.set(0, footH + 0.07 * rScale, pipeR * 0.82);

    const upperLip = new THREE.Mesh(upperLipGeo, goldMat);
    upperLip.rotation.y = Math.PI * 0.25;
    upperLip.scale.set(rScale * 0.96, rScale * 1.1, rScale * 0.45);
    upperLip.position.set(0, footH + 0.21 * rScale, pipeR * 0.92);

    const lowerLip = new THREE.Mesh(lowerLipGeo, goldMat);
    lowerLip.scale.set(rScale, rScale, rScale);
    lowerLip.position.set(0, footH - 0.01, pipeR * 0.92);

    // 音管顶部镀金喇叭调音口
    const topCrown = new THREE.Mesh(crownFlareGeo, goldMat);
    topCrown.scale.set(rScale * 0.94, 1.0, rScale * 0.94);
    topCrown.position.y = pipeH - 0.03;

    // 唇槽反光金环（演奏时从唇口亮起波浪金辉）
    const lipRingMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lipRing = new THREE.Mesh(ringGeo, lipRingMat);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.scale.setScalar(pipeR / 0.085);
    lipRing.position.y = footH + 0.06;

    const topGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const topGlow = new THREE.Sprite(topGlowMat);
    topGlow.position.y = pipeH + 0.12;
    topGlow.scale.set(0.58, 0.58, 1);

    pipeGroup.add(foot, body, mouthCavity, upperLip, lowerLip, topCrown, lipRing, topGlow);
    g.add(pipeGroup);

    pipes.push({
      group: pipeGroup,
      baseY: 3.48,
      pipeH,
      mat: pipeMat,
      lipRingMat,
      topGlowMat,
      topGlow,
      idx: i,
      u,
    });
  }

  const organLight = new THREE.PointLight(0xfde68a, 0.7, 15, 1.6);
  organLight.position.set(0, 6.2, 1.6);
  g.add(organLight);

  return {
    group: g,
    pipes,
    organLight,
  };
}

/* ============================================================================
 * 场景主构建入口
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();

  // 共享高精度 PBR 材质库（全面安全挂载 normalMap / roughnessMap，统一安全可选链）
  const stoneTex = worldTex.stoneWall('porcelain').clone();
  stoneTex.wrapS = THREE.RepeatWrapping;
  stoneTex.wrapT = THREE.RepeatWrapping;
  stoneTex.repeat.set(6, 3);
  stoneTex.needsUpdate = true;
  tracker.tex(stoneTex);

  const ashlarNorm6x3 = cloneRepeatPbr(THREE, tracker, stoneTex?.userData?.normalMap || worldTex?.normals?.ashlar, 6, 3);
  const ashlarRough6x3 = cloneRepeatPbr(THREE, tracker, stoneTex?.userData?.roughnessMap || worldTex?.roughness?.ashlar, 6, 3);

  const stoneWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e3f2,
    map: stoneTex,
    normalMap: ashlarNorm6x3,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: ashlarRough6x3,
    roughness: 0.70,
    metalness: 0.06,
  }));

  const pierStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4edf9,
    map: texLib?.marble?.map || null,
    normalMap: texLib?.marble?.map?.userData?.normalMap || worldTex?.normals?.ashlar || texLib?.marble?.normalMap || null,
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: texLib?.marble?.map?.userData?.roughnessMap || worldTex?.roughness?.ashlar || texLib?.marble?.roughnessMap || null,
    roughness: 0.46,
    metalness: 0.07,
  }));

  const pierAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f6fe,
    normalMap: texLib?.marble?.map?.userData?.normalMap || worldTex?.normals?.marble || texLib?.marble?.normalMap || null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: texLib?.marble?.map?.userData?.roughnessMap || worldTex?.roughness?.marble || null,
    roughness: 0.36,
    metalness: 0.09,
  }));

  const darkRecessMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x526482,
    normalMap: worldTex?.normals?.ashlar || null,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: worldTex?.roughness?.ashlar || null,
    roughness: 0.76,
    metalness: 0.08,
  }));

  // 立体深石雕玫瑰窗与尖拱窗棂材质（逆光下保持清晰暗石轮廓，绝不发白）
  const traceryStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x33435e,
    normalMap: worldTex?.normals?.ashlar || null,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: worldTex?.roughness?.ashlar || null,
    roughness: 0.74,
    metalness: 0.10,
  }));

  // 圣礼拜堂式深青金星穹顶材质
  const starVaultTex = createStarVaultTextures(THREE, tracker);
  const darkVaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8f6,
    map: starVaultTex,
    normalMap: cloneRepeatPbr(THREE, tracker, starVaultTex?.userData?.normalMap || worldTex?.normals?.ashlar, 8, 3),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: cloneRepeatPbr(THREE, tracker, starVaultTex?.userData?.roughnessMap || worldTex?.roughness?.ashlar, 8, 3),
    roughness: 0.78,
    metalness: 0.14,
    side: THREE.BackSide,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5be68,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: worldTex?.roughness?.iron || null,
    roughness: 0.25,
    metalness: 0.88,
  }));

  const antiqueGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29542,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: worldTex?.roughness?.iron || null,
    roughness: 0.34,
    metalness: 0.84,
  }));

  const darkWoodTex = worldTex.woodPlanks('dark').map;
  const walnutNorm = darkWoodTex?.userData?.normalMap || worldTex?.normals?.walnut || null;
  const walnutRough = darkWoodTex?.userData?.roughnessMap || worldTex?.roughness?.walnut || null;

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6c4529,
    map: darkWoodTex,
    normalMap: walnutNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: walnutRough,
    roughness: 0.54,
    metalness: 0.06,
  }));
  const darkWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x452a18,
    map: darkWoodTex,
    normalMap: walnutNorm,
    normalScale: new THREE.Vector2(0.60, 0.60),
    roughnessMap: walnutRough,
    roughness: 0.58,
    metalness: 0.08,
  }));

  // 哥特雕刻亚麻褶饰橡木材质（长椅靠背与管风琴木匣）
  const oakLinenTex = createGothicOakPewTextures(THREE, tracker);
  const oakLinenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakLinenTex.map,
    normalMap: oakLinenTex.map?.userData?.normalMap || oakLinenTex.normalMap || worldTex?.normals?.walnut || null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: oakLinenTex.map?.userData?.roughnessMap || oakLinenTex.roughnessMap || worldTex?.roughness?.walnut || null,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const velvetCrimsonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x861e34,
    normalMap: worldTex?.normals?.tapestry || null,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: worldTex?.roughness?.tapestry || null,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const royalBannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: texLib?.bannerFabric?.map || null,
    normalMap: texLib?.bannerFabric?.map?.userData?.normalMap || texLib?.bannerFabric?.normalMap || worldTex?.normals?.tapestry || null,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: worldTex?.roughness?.tapestry || null,
    roughness: 0.78,
    metalness: 0.1,
    side: THREE.DoubleSide,
  }));

  // 垂坠刺绣皇家蓝金圣坛桌布材质
  const altarClothTex = createAltarClothTexture(THREE, tracker);
  const altarClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: altarClothTex.map,
    normalMap: altarClothTex.map?.userData?.normalMap || altarClothTex.normalMap || worldTex?.normals?.tapestry || null,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: altarClothTex.map?.userData?.roughnessMap || altarClothTex.roughnessMap || worldTex?.roughness?.tapestry || null,
    roughness: 0.68,
    metalness: 0.16,
    side: THREE.DoubleSide,
  }));

  const altarLinenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    normalMap: worldTex?.normals?.tapestry || null,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));

  const hymnScoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createHymnScoreTex(THREE, tracker),
    roughness: 0.72,
  }));

  const glowTex = worldTex.glowDisc();

  /* ==========================================================================
   * 阶段 1 · 精制：雪瓷大理石拼花地面、绯红金边长毯、哥特簇柱与贝塞尔四分肋拱穹顶
   * ========================================================================== */

  // 1.1 抛光雪瓷大理石拼花地面（完整挂载法线 + 粗糙度 PBR 通道）
  const marbleFloorTex = createChapelMarbleTextures(THREE, tracker);
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2f7ff,
    map: marbleFloorTex.map,
    roughnessMap: marbleFloorTex.map?.userData?.roughnessMap || marbleFloorTex.roughnessMap || worldTex?.roughness?.marble || null,
    normalMap: marbleFloorTex.map?.userData?.normalMap || marbleFloorTex.normalMap || worldTex?.normals?.marble || texLib?.marble?.normalMap || null,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: 0.28,
    metalness: 0.08,
  }));
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 20)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.4);
  floor.receiveShadow = true;
  root.add(floor);

  // 1.2 贯穿东西两门的主绯红金边织锦长毯 + 通往圣坛的中轴圣毯
  const carpetTex = worldTex.royalCarpet('#7a1c2e', '#f0cf7b').clone();
  carpetTex.wrapS = THREE.RepeatWrapping;
  carpetTex.wrapT = THREE.RepeatWrapping;
  carpetTex.repeat.set(8, 1);
  carpetTex.needsUpdate = true;
  tracker.tex(carpetTex);
  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    normalMap: cloneRepeatPbr(THREE, tracker, carpetTex?.userData?.normalMap || worldTex?.normals?.tapestry, 8, 1),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: cloneRepeatPbr(THREE, tracker, carpetTex?.userData?.roughnessMap || worldTex?.roughness?.tapestry, 8, 1),
    roughness: 0.78,
    metalness: 0.08,
  }));
  const mainCarpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.6, 0.025, 2.35)), carpetMat);
  mainCarpet.position.set(0, 0.013, 0.4);
  mainCarpet.receiveShadow = true;
  root.add(mainCarpet);

  [-0.78, 1.58].forEach((cz) => {
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.7, 0.032, 0.09)), goldMat);
    trim.position.set(0, 0.016, cz);
    root.add(trim);
  });

  const altarCarpetTex = worldTex.royalCarpet('#7a1c2e', '#f0cf7b').clone();
  altarCarpetTex.wrapS = THREE.RepeatWrapping;
  altarCarpetTex.wrapT = THREE.RepeatWrapping;
  altarCarpetTex.repeat.set(1, 1.4);
  altarCarpetTex.needsUpdate = true;
  tracker.tex(altarCarpetTex);
  const altarCarpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: altarCarpetTex,
    normalMap: cloneRepeatPbr(THREE, tracker, altarCarpetTex?.userData?.normalMap || worldTex?.normals?.tapestry, 1, 2),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: cloneRepeatPbr(THREE, tracker, altarCarpetTex?.userData?.roughnessMap || worldTex?.roughness?.tapestry, 1, 2),
    roughness: 0.78,
    metalness: 0.08,
  }));
  const altarRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.028, 3.6)), altarCarpetMat);
  altarRunner.position.set(0, 0.015, -1.65);
  altarRunner.receiveShadow = true;
  root.add(altarRunner);

  // 1.3 后墙、两侧端墙与护墙板（保留 backWall 与 midStringcourse 精确尺寸以便 far.js 开凿真实透窗石洞）
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38, 14.2, 0.8)), stoneWallMat);
  backWall.position.set(0, 7.1, -6.75);
  backWall.receiveShadow = true;
  root.add(backWall);

  [-17.8, 17.8].forEach((wx) => {
    const sideWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.8, 14.2, 18.5)), stoneWallMat);
    sideWall.position.set(wx, 7.1, 0.8);
    sideWall.receiveShadow = true;
    root.add(sideWall);
  });

  const wainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.6, 1.28, 0.22)), darkWalnutMat);
  wainscot.position.set(0, 0.64, -6.28);
  const dadoRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.8, 0.14, 0.30)), goldMat);
  dadoRail.position.set(0, 1.32, -6.25);
  const midStringcourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.8, 0.24, 0.32)), pierStoneMat);
  midStringcourse.position.set(0, 9.55, -6.25);
  root.add(wainscot, dadoRail, midStringcourse);

  // 中央圣坛后墙深凹三层递进哥特尖拱拱券（Recessed Multi-Order Pointed Sanctuary Archivolts）
  // 取代原素色方柱 + 半圆环，形成庄严深邃的圣殿尖拱框景
  const sanctuaryOrders = [
    { halfW: 3.55, z: -5.78, apexY: 10.35, rad: 0.20, jambR: 0.16, mat: pierStoneMat, gold: true },
    { halfW: 3.32, z: -5.98, apexY: 10.14, rad: 0.16, jambR: 0.13, mat: pierAccentMat, gold: false },
    { halfW: 3.12, z: -6.14, apexY: 9.94, rad: 0.125, jambR: 0.10, mat: traceryStoneMat, gold: true },
  ];
  sanctuaryOrders.forEach((ord) => {
    const springY = 6.42;
    const pL = new THREE.Vector3(-ord.halfW, springY, ord.z);
    const pR = new THREE.Vector3(ord.halfW, springY, ord.z);
    root.add(createGothicBezierRib(THREE, tracker, pL, pR, ord.apexY, ord.rad, ord.mat, {
      goldFilletMat: ord.gold ? goldMat : null,
      verticalPull: 0.68,
      inwardPull: 0.32,
      segments: 20,
    }));
    // 深凹递进拱柱细附柱与柱头线脚
    const jGeo = tracker.geo(new THREE.CylinderGeometry(ord.jambR, ord.jambR * 1.06, springY - 0.66, 10));
    const jCapGeo = tracker.geo(new THREE.CylinderGeometry(ord.jambR * 1.65, ord.jambR * 1.15, 0.22, 8));
    [-ord.halfW, ord.halfW].forEach((jx) => {
      const jm = new THREE.Mesh(jGeo, ord.mat);
      jm.position.set(jx, 0.66 + (springY - 0.66) * 0.5, ord.z);
      const jc = new THREE.Mesh(jCapGeo, goldMat);
      jc.position.set(jx, springY - 0.04, ord.z);
      root.add(jm, jc);
    });
  });

  // 1.4 12 根正统哥特簇柱（6 根后排中景 + 6 根前排含主镜头左右 ±6.12 英雄前景大簇柱！）
  const pierAssets = createClusteredPierAssets(THREE, tracker);
  const backPierXs = [-14.6, -8.65, -3.25, 3.25, 8.65, 14.6];
  const frontPierXs = [-14.6, -8.65, -6.12, 6.12, 8.65, 14.6];
  const pierH = 10.2;
  const lowerCapY = 6.42;

  backPierXs.forEach((px) => {
    const pier = createClusteredPier(THREE, tracker, pierAssets, {
      height: pierH,
      lowerCapY,
      scale: 1.0,
      stoneMat: pierStoneMat,
      accentMat: pierAccentMat,
      darkRecessMat,
      goldMat,
    });
    pier.position.set(px, 0, -5.55);
    root.add(pier);
  });

  // 前排 6 根高耸簇柱（±6.12 精准包覆并彻底升级主画面左右两根纯平素色前景大方柱！）
  frontPierXs.forEach((px) => {
    const isHeroPair = Math.abs(Math.abs(px) - 6.12) < 0.2;
    const pier = createClusteredPier(THREE, tracker, pierAssets, {
      height: pierH,
      lowerCapY,
      scale: isHeroPair ? 1.08 : 1.0,
      stoneMat: pierStoneMat,
      accentMat: pierAccentMat,
      darkRecessMat,
      goldMat,
    });
    pier.position.set(px, 0, 4.55);
    root.add(pier);
  });

  // 1.5 双层立体贝塞尔曲线四分肋拱 + 格洛斯特扇形副肋（Tiercerons）+ 交叉拱心雕花金结（Vault Bosses）
  const vaultGroup = new THREE.Group();
  vaultGroup.name = 'chapel_gothic_ribbed_vaults';
  root.add(vaultGroup);

  const springY = lowerCapY + 0.24; // 6.66m —— 直接从雕刻卷叶柱头冠板起拱，主镜头高挑震撼可见！

  // A. 中央圣殿主跨四分交叉肋 + 格洛斯特扇形肋（严格避开玫瑰窗顶部视线，拱心金结位于 (0, 9.38, -2.95)）
  {
    const pBL = new THREE.Vector3(-3.25, springY, -5.55);
    const pBR = new THREE.Vector3(3.25, springY, -5.55);
    const pFL = new THREE.Vector3(-6.12, springY, 4.55);
    const pFR = new THREE.Vector3(6.12, springY, 4.55);

    // 主拱心雕花金结
    const centerBossPos = new THREE.Vector3(0, 9.38, -2.95);
    const frontBossPos = new THREE.Vector3(0, 9.95, 1.35);
    const rearApexPos = new THREE.Vector3(0, 10.32, -5.55);

    // 4 道宏伟对角四分肋汇于中央拱心金结
    [pBL, pBR, pFL, pFR].forEach((p) => {
      vaultGroup.add(createSingleBezierRib(THREE, tracker, p, centerBossPos, 0.165, pierStoneMat, { verticalPull: 0.70 }));
    });
    // 格洛斯特风格二级扇形副肋（Tiercerons）连向前后脊点与左右侧脊点
    const leftRidgePos = new THREE.Vector3(-4.68, 9.20, -0.55);
    const rightRidgePos = new THREE.Vector3(4.68, 9.20, -0.55);
    vaultGroup.add(
      createSingleBezierRib(THREE, tracker, pBL, leftRidgePos, 0.125, pierAccentMat),
      createSingleBezierRib(THREE, tracker, pFL, leftRidgePos, 0.125, pierAccentMat),
      createSingleBezierRib(THREE, tracker, pBR, rightRidgePos, 0.125, pierAccentMat),
      createSingleBezierRib(THREE, tracker, pFR, rightRidgePos, 0.125, pierAccentMat),
      createSingleBezierRib(THREE, tracker, pFL, frontBossPos, 0.145, pierAccentMat),
      createSingleBezierRib(THREE, tracker, pFR, frontBossPos, 0.145, pierAccentMat),
      createSingleBezierRib(THREE, tracker, pBL, rearApexPos, 0.145, pierAccentMat),
      createSingleBezierRib(THREE, tracker, pBR, rearApexPos, 0.145, pierAccentMat)
    );
    // 纵贯主脊镀金连肋（Lierne / Ridge Rib）
    const ridgeCurve = new THREE.CatmullRomCurve3([rearApexPos, centerBossPos, frontBossPos]);
    vaultGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ridgeCurve, 16, 0.085, 8, false)), goldMat));

    const cBoss = createVaultBoss(THREE, tracker, { scale: 1.15, stoneMat: pierStoneMat, goldMat, accentMat: pierAccentMat });
    cBoss.position.copy(centerBossPos);
    const fBoss = createVaultBoss(THREE, tracker, { scale: 1.0, stoneMat: pierStoneMat, goldMat, accentMat: pierAccentMat });
    fBoss.position.copy(frontBossPos);
    const lBoss = createVaultBoss(THREE, tracker, { scale: 0.85, stoneMat: pierStoneMat, goldMat, accentMat: pierAccentMat });
    lBoss.position.copy(leftRidgePos);
    const rBoss = createVaultBoss(THREE, tracker, { scale: 0.85, stoneMat: pierStoneMat, goldMat, accentMat: pierAccentMat });
    rBoss.position.copy(rightRidgePos);
    vaultGroup.add(cBoss, fBoss, lBoss, rBoss);
  }

  // B. 左右对称四跨主廊四分肋拱（Quadripartite Bays：主视野两侧翼 + 东西尽端）
  const lowerBays = [
    { bL: -8.65, bR: -3.25, fL: -8.65, fR: -6.12, bossX: -6.25, bossY: 9.12, bossZ: -0.95 },
    { bL: 3.25, bR: 8.65, fL: 6.12, fR: 8.65, bossX: 6.25, bossY: 9.12, bossZ: -0.95 },
    { bL: -14.6, bR: -8.65, fL: -14.6, fR: -8.65, bossX: -11.62, bossY: 9.22, bossZ: -0.55 },
    { bL: 8.65, bR: 14.6, fL: 8.65, fR: 14.6, bossX: 11.62, bossY: 9.22, bossZ: -0.55 },
  ];

  lowerBays.forEach((bay) => {
    const pBL = new THREE.Vector3(bay.bL, springY, -5.55);
    const pBR = new THREE.Vector3(bay.bR, springY, -5.55);
    const pFL = new THREE.Vector3(bay.fL, springY, 4.55);
    const pFR = new THREE.Vector3(bay.fR, springY, 4.55);
    const bossPos = new THREE.Vector3(bay.bossX, bay.bossY, bay.bossZ);

    // 后墙尖拱（Formeret Rib，框护每扇哥特尖拱彩窗）
    vaultGroup.add(createGothicBezierRib(THREE, tracker, pBL, pBR, 10.18, 0.16, pierStoneMat, {
      goldFilletMat: goldMat,
      verticalPull: 0.72,
    }));
    // 四分交叉对角肋直汇拱心金结
    [pBL, pBR, pFL, pFR].forEach((p) => {
      vaultGroup.add(createSingleBezierRib(THREE, tracker, p, bossPos, 0.14, pierAccentMat, { verticalPull: 0.70 }));
    });
    // 横向跨堂主肋（仅在外侧柱列补充，避免重复）
    vaultGroup.add(createGothicBezierRib(THREE, tracker, pBL, pFL, 9.65, 0.155, pierStoneMat, { verticalPull: 0.68 }));

    const boss = createVaultBoss(THREE, tracker, { scale: 0.95, stoneMat: pierStoneMat, goldMat, accentMat: pierAccentMat });
    boss.position.copy(bossPos);
    vaultGroup.add(boss);
  });

  // 最右端纵向横向收边主肋
  vaultGroup.add(
    createGothicBezierRib(
      THREE,
      tracker,
      new THREE.Vector3(14.6, springY, -5.55),
      new THREE.Vector3(14.6, springY, 4.55),
      9.65,
      0.155,
      pierStoneMat,
      { verticalPull: 0.68 }
    )
  );

  // C. 高层天顶哥特四分肋拱（从 y = 9.95 上柱头直抵 y = 13.35 深青金星穹顶，仰视视角气势磅礴）
  const upperRibTopY = 13.35;
  const upperSideApexY = 12.15;
  const upperSpanXs = [-14.6, -8.65, -3.25, 3.25, 8.65, 14.6];
  upperSpanXs.forEach((sx) => {
    const pBack = new THREE.Vector3(sx, pierH - 0.15, -5.55);
    const pFront = new THREE.Vector3(sx, pierH - 0.15, 4.55);
    vaultGroup.add(createGothicBezierRib(THREE, tracker, pBack, pFront, upperRibTopY, 0.19, pierStoneMat, {
      goldFilletMat: goldMat,
      segments: 14,
    }));
  });

  for (let i = 0; i < upperSpanXs.length - 1; i++) {
    const x0 = upperSpanXs[i];
    const x1 = upperSpanXs[i + 1];
    const pBL = new THREE.Vector3(x0, pierH - 0.15, -5.55);
    const pBR = new THREE.Vector3(x1, pierH - 0.15, -5.55);
    const pFL = new THREE.Vector3(x0, pierH - 0.15, 4.55);
    const pFR = new THREE.Vector3(x1, pierH - 0.15, 4.55);

    vaultGroup.add(
      createGothicBezierRib(THREE, tracker, pBL, pBR, upperSideApexY, 0.15, pierStoneMat, { segments: 12 }),
      createGothicBezierRib(THREE, tracker, pFL, pFR, upperSideApexY, 0.15, pierStoneMat, { segments: 12 }),
      createGothicBezierRib(THREE, tracker, pBL, pFR, upperRibTopY, 0.135, pierAccentMat, { segments: 12 }),
      createGothicBezierRib(THREE, tracker, pBR, pFL, upperRibTopY, 0.135, pierAccentMat, { segments: 12 })
    );

    const hiBoss = createVaultBoss(THREE, tracker, { scale: 1.05, stoneMat: pierStoneMat, goldMat, accentMat: pierAccentMat });
    hiBoss.position.set((x0 + x1) * 0.5, upperRibTopY - 0.04, -0.5);
    vaultGroup.add(hiBoss);
  }

  // 穹顶纵贯中央镀金脊肋（Ridge Rib）
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.13, 34, 8)), goldMat);
  ridgeBeam.rotation.z = Math.PI * 0.5;
  ridgeBeam.position.set(0, upperRibTopY + 0.04, -0.5);
  vaultGroup.add(ridgeBeam);

  // 高耸深青金星石砌穹顶天棚（沿 X 轴完整覆顶 y = 8.2..14.6）
  const vaultCeiling = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(6.4, 6.4, 38, 24, 1, true, 0, Math.PI)),
    darkVaultMat
  );
  vaultCeiling.rotation.z = Math.PI * 0.5;
  vaultCeiling.position.set(0, 8.2, -0.5);
  root.add(vaultCeiling);

  // 1.6 严格通过 H.buildPortalsFromMeta 生成出口 + 双侧宏伟哥特门廊实体建筑
  const portalPositionOverrides = {
    hallway: { x: -15.2, z: 0.4, spawnX: -13.1, spawnZ: 0.55, radius: 2.3, color: 0xf5c86b },
    garden: { x: 15.2, z: 0.4, spawnX: 13.1, spawnZ: 0.55, radius: 2.3, color: 0x7dd3fc },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    portalPositionOverrides,
    SCENE_META.walkBounds
  );

  const leftDoorArch = createGothicPortalArch(THREE, tracker, {
    side: 'left',
    stoneMat: pierStoneMat,
    darkWoodMat: darkWalnutMat,
    goldMat,
    bannerMat: royalBannerMat,
    glowTex,
  });
  leftDoorArch.group.position.set(-17.15, 0, 0.4);
  leftDoorArch.group.rotation.y = Math.PI * 0.5;
  root.add(leftDoorArch.group);

  const rightDoorArch = createGothicPortalArch(THREE, tracker, {
    side: 'right',
    stoneMat: pierStoneMat,
    darkWoodMat: darkWalnutMat,
    goldMat,
    bannerMat: royalBannerMat,
    glassTex: worldTex.stainedGlass('frost'),
    glowTex,
  });
  rightDoorArch.group.position.set(17.15, 0, 0.4);
  rightDoorArch.group.rotation.y = -Math.PI * 0.5;
  root.add(rightDoorArch.group);

  // 右侧花园门廊缠绕的常春藤与冰晶玫瑰占位（兼容 props.js 无损替换）
  const vineLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d6a62, roughness: 0.72 }));
  const roseBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.42,
    roughness: 0.25,
  }));
  const vineLeafGeo = tracker.geo(new THREE.DodecahedronGeometry(0.16, 0));
  const roseBloomGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 1));
  for (let v = 0; v < 10; v++) {
    const t = v / 9;
    const vy = 0.85 + t * 4.4;
    const vz = 0.4 + (v % 2 === 0 ? -1.72 : 1.72) * (1 - t * 0.22);
    const leaf = new THREE.Mesh(vineLeafGeo, vineLeafMat);
    leaf.position.set(16.72, vy, vz);
    leaf.scale.set(0.8, 1.25, 0.9);
    root.add(leaf);
    if (v % 2 === 1) {
      const bloom = new THREE.Mesh(roseBloomGeo, roseBloomMat);
      bloom.position.set(16.58, vy + 0.08, vz);
      root.add(bloom);
    }
  }

  /* ==========================================================================
   * 阶段 2 · 再精细化：圣礼拜堂级彩窗群、玫瑰彩窗、吊灯、圣坛围栏、橡木长椅与管风琴
   * ========================================================================== */

  // 2.1 背面 4 扇圣礼拜堂级宝石彩窗 + 立体深石棂 + 克制丁达尔光束 + 地板折射光斑
  const lancetCobaltTex = createSainteChapelleLancetTex(THREE, tracker, 'cobalt');
  const lancetFrostTex = createSainteChapelleLancetTex(THREE, tracker, 'frost');

  const lancetSpecs = [
    { x: -11.5, theme: 'cobalt', tex: lancetCobaltTex, shaftAngleZ: 0.16, poolColor: 0x60a5fa },
    { x: -5.8, theme: 'frost', tex: lancetFrostTex, shaftAngleZ: 0.14, poolColor: 0x7dd3fc },
    { x: 5.8, theme: 'frost', tex: lancetFrostTex, shaftAngleZ: 0.12, poolColor: 0x7dd3fc },
    { x: 11.5, theme: 'cobalt', tex: lancetCobaltTex, shaftAngleZ: 0.10, poolColor: 0x60a5fa },
  ];

  const lancetPoolTex = createStainedFloorPoolTex(THREE, tracker, 'lancet');
  const rosePoolTex = createStainedFloorPoolTex(THREE, tracker, 'rose');

  const gothicWindows = [];
  const floorLightPools = [];

  lancetSpecs.forEach((spec) => {
    const win = createSainteChapelleLancetWindow(THREE, tracker, H, {
      width: 2.76,
      yBotOffset: -3.69,
      ySpringOffset: 3.67,
      theme: spec.theme,
      lancetTex: spec.tex,
      traceryStoneMat,
      outerStoneMat: pierStoneMat,
      goldMat,
      shaftAngleX: 0.50,
      shaftAngleZ: spec.shaftAngleZ,
    });
    win.group.position.set(spec.x, 5.05, -6.16);
    root.add(win.group);

    // 窗顶哥特雕花尖塔帽饰（Pinnacle Finial）
    const finial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.20, 0.82, 6)), goldMat);
    finial.position.set(spec.x, 10.18, -6.04);
    root.add(finial);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: lancetPoolTex,
      color: spec.poolColor,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 5.4)), poolMat);
    pool.rotation.x = -Math.PI * 0.5;
    pool.rotation.z = -spec.shaftAngleZ * 0.65;
    pool.position.set(spec.x + Math.sin(spec.shaftAngleZ) * 2.4, 0.026, -0.85);
    root.add(pool);

    gothicWindows.push({ win, spec, poolMat });
    floorLightPools.push({ mat: poolMat, baseColor: new THREE.Color(spec.poolColor), isRose: false });
  });

  // 2.2 中央圣坛正上方圣礼拜堂级巨型玫瑰彩窗（精准控曝 0.75-1.05 + 立体深石雕放射棂条）
  const roseTex = createSainteChapelleRoseTex(THREE, tracker);
  const roseWindow = createSainteChapelleRoseWindow(THREE, tracker, {
    radius: 2.66,
    roseTex,
    traceryStoneMat,
    outerStoneMat: pierStoneMat,
    goldMat,
  });
  roseWindow.group.position.set(0, 6.95, -6.16);
  root.add(roseWindow.group);

  // 玫瑰彩窗外圈 16 枚鎏金星珠
  const roseJewelGeo = tracker.geo(new THREE.OctahedronGeometry(0.10, 0));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const j = new THREE.Mesh(roseJewelGeo, goldMat);
    j.position.set(Math.cos(a) * 3.12, 6.95 + Math.sin(a) * 3.12, -5.96);
    root.add(j);
  }

  // 唯一一条精准校准的玫瑰圣光丁达尔光束（起点微前移下沉，绝不把玫瑰窗画芯冲白）
  const roseOrganShaft = H.createVolumetricShaft(tracker, {
    topR: 1.25,
    botR: 3.35,
    height: 13.8,
    color: 0x93c5fd,
    opacity: 0.095,
    readabilityBoost: 0.82,
    tintWeight: 0.16,
  });
  roseOrganShaft.mesh.position.set(0, 3.05, -0.35);
  roseOrganShaft.mesh.rotation.set(0.54, 0, -0.04);
  root.add(roseOrganShaft.mesh);

  // 玫瑰彩窗地板星花折射光斑
  const rosePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: rosePoolTex,
    color: 0xa5b4fc,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const rosePool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 5.6)), rosePoolMat);
  rosePool.rotation.x = -Math.PI * 0.5;
  rosePool.position.set(0, 0.029, 0.25);
  root.add(rosePool);
  floorLightPools.push({ mat: rosePoolMat, baseColor: new THREE.Color(0xa5b4fc), isRose: true });

  // 2.3 三盏宏伟悬垂鎏金烛火环吊灯（中央吊灯优雅抬升至 y = 7.92 彻底避让玫瑰彩窗画芯，并精准控光防爆白）
  const chandeliers = [];
  const crystalDropMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.30,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.86,
  }));
  const dropGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));
  const upperChainGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.8, 6));
  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.45, 5));

  [
    { x: -8.5, y: 7.05, z: -1.6 },
    { x: 0.0, y: 7.92, z: -1.35 },
    { x: 8.5, y: 7.05, z: -1.6 },
  ].forEach((cc) => {
    const ch = H.createChandelier(tracker, { radius: 1.72, candles: 12, withLight: true });
    ch.group.position.set(cc.x, cc.y, cc.z);

    const upperChain = new THREE.Mesh(upperChainGeo, goldMat);
    upperChain.position.y = 4.9;
    ch.group.add(upperChain);

    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, goldMat);
      spoke.position.set(Math.cos(a) * 0.86, 0.92, Math.sin(a) * 0.86);
      spoke.rotation.z = Math.cos(a) * 0.72;
      spoke.rotation.x = -Math.sin(a) * 0.72;
      ch.group.add(spoke);
    }

    for (let d = 0; d < 6; d++) {
      const a = (d / 6) * Math.PI * 2 + 0.26;
      const drop = new THREE.Mesh(dropGeo, crystalDropMat);
      drop.scale.set(0.7, 1.85, 0.7);
      drop.position.set(Math.cos(a) * 1.70, -0.26, Math.sin(a) * 1.70);
      ch.group.add(drop);
    }

    root.add(ch.group);
    chandeliers.push(ch);
  });

  // 2.4 铺刺绣蓝金桌布与精细大理石柱列栏杆的烛火圣坛（居中 x = 0, z = -4.25）
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0, -4.25);
  root.add(altarGroup);

  // 三层雪瓷白大理石广阶 + 金边镶条（保留精确坐标兼容 near.js）
  const stepSpecs = [
    { w: 6.8, d: 3.1, h: 0.22, y: 0.11, z: 0.35 },
    { w: 5.8, d: 2.55, h: 0.22, y: 0.33, z: 0.12 },
    { w: 4.8, d: 2.0, h: 0.22, y: 0.55, z: -0.10 },
  ];
  stepSpecs.forEach((st) => {
    const stepMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(st.w, st.h, st.d)), pierStoneMat);
    stepMesh.position.set(0, st.y, st.z);
    stepMesh.receiveShadow = true;
    const edgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(st.w + 0.04, 0.036, 0.05)), goldMat);
    edgeGold.position.set(0, st.y + st.h * 0.5 - 0.01, st.z + st.d * 0.5 + 0.01);
    altarGroup.add(stepMesh, edgeGold);
  });

  // 雕花大理石圣坛主台（底高 0.66，台面高 1.86）+ 正面三联哥特盲拱石雕浮雕
  const altarBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.45, 1.12, 1.32)), pierStoneMat);
  altarBase.position.set(0, 1.22, -0.22);
  altarBase.castShadow = true;
  altarBase.receiveShadow = true;
  const altarPlinthMould = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.62, 0.14, 1.46)), pierAccentMat);
  altarPlinthMould.position.set(0, 0.73, -0.22);
  const altarMensae = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.80, 0.16, 1.56)), pierAccentMat);
  altarMensae.position.set(0, 1.86, -0.22);
  const altarGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.84, 0.055, 1.60)), goldMat);
  altarGoldTrim.position.set(0, 1.76, -0.22);
  altarGroup.add(altarBase, altarPlinthMould, altarMensae, altarGoldTrim);

  // 圣坛正面左右两侧哥特石雕盲拱与小附柱（框护中央刺绣蓝金桌布）
  const miniColGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.86, 10));
  const miniArchGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.036, 8, 16, Math.PI));
  [-1.56, -0.92, 0.92, 1.56].forEach((mx) => {
    const mc = new THREE.Mesh(miniColGeo, pierAccentMat);
    mc.position.set(mx, 1.24, 0.45);
    const mCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.055, 0.09, 8)), goldMat);
    mCap.position.set(mx, 1.68, 0.45);
    altarGroup.add(mc, mCap);
  });
  [-1.24, 1.24].forEach((ax) => {
    const ma = new THREE.Mesh(miniArchGeo, goldMat);
    ma.position.set(ax, 1.38, 0.46);
    const med = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), goldMat);
    med.scale.set(0.9, 1.15, 0.35);
    med.position.set(ax, 1.18, 0.47);
    altarGroup.add(ma, med);
  });

  // 垂坠立体褶皱刺绣蓝金圣坛桌布（Antependium + 洁白雪瓷花边盖布 + 立体鎏金流苏）
  const clothGeo = tracker.geo(new THREE.PlaneGeometry(1.86, 1.18, 18, 6));
  const cPos = clothGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    const py = cPos.getY(i);
    const dropFactor = THREE.MathUtils.clamp((0.59 - py) / 1.18, 0, 1);
    const pleatZ = Math.sin(px * 9.5) * 0.032 * dropFactor + dropFactor * 0.028;
    cPos.setZ(i, pleatZ);
  }
  clothGeo.computeVertexNormals();
  const altarClothFront = new THREE.Mesh(clothGeo, altarClothMat);
  altarClothFront.position.set(0, 1.27, 0.565);

  const altarClothTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.032, 1.60)), altarClothMat);
  altarClothTop.position.set(0, 1.95, -0.22);

  // 两侧悬垂洁白刺绣祭坛礼仪布（Fair Linen Side Drops）
  const sideDropGeo = tracker.geo(new THREE.PlaneGeometry(1.56, 0.56, 8, 4));
  const sdPos = sideDropGeo.attributes.position;
  for (let i = 0; i < sdPos.count; i++) {
    const px = sdPos.getX(i);
    const py = sdPos.getY(i);
    const df = THREE.MathUtils.clamp((0.28 - py) / 0.56, 0, 1);
    sdPos.setZ(i, Math.sin(px * 8.0) * 0.022 * df);
  }
  sideDropGeo.computeVertexNormals();
  [-1.92, 1.92].forEach((sx) => {
    const sd = new THREE.Mesh(sideDropGeo, altarLinenMat);
    sd.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sd.position.set(sx, 1.68, -0.22);
    const sGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.025, 0.04, 1.56)), goldMat);
    sGold.position.set(sx + (sx > 0 ? 0.01 : -0.01), 1.41, -0.22);
    altarGroup.add(sd, sGold);
  });

  // 桌布底边立体鎏金穗球流苏排
  const clothTassel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.05, 0.045)), goldMat);
  clothTassel.position.set(0, 0.69, 0.59);
  const tasselDropGeo = tracker.geo(new THREE.ConeGeometry(0.022, 0.095, 6));
  for (let t = -8; t <= 8; t++) {
    const td = new THREE.Mesh(tasselDropGeo, antiqueGoldMat);
    td.position.set(t * 0.108, 0.64, 0.595);
    altarGroup.add(td);
  }
  altarGroup.add(altarClothFront, altarClothTop, clothTassel);

  // 精细大理石柱列圣坛围栏（Sanctuary Marble Colonnette Balustrade，位于 local z = 1.96 即 world z = -2.29，中央留出 2.30m 圣道入口）
  const balusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.072, 0.00),
    new THREE.Vector2(0.068, 0.04),
    new THREE.Vector2(0.040, 0.09),
    new THREE.Vector2(0.064, 0.19),
    new THREE.Vector2(0.074, 0.28),
    new THREE.Vector2(0.056, 0.39),
    new THREE.Vector2(0.036, 0.47),
    new THREE.Vector2(0.058, 0.53),
    new THREE.Vector2(0.068, 0.58),
    new THREE.Vector2(0.002, 0.58),
  ], 14));
  const railSpandrelGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.014, 6, 12, Math.PI));
  const railNewelGeo = tracker.geo(new THREE.CylinderGeometry(0.105, 0.125, 0.78, 8));
  const railCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.36,
    roughness: 0.10,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));

  [-1, 1].forEach((side) => {
    const wingLen = 1.96; // |x| = 1.15 .. 3.11
    const midX = side * 2.13;
    const rz = 1.96;

    // 底部大理石线脚基座 + 顶层抛光雪瓷扶手 + 深红丝绒跪领条
    const rBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wingLen + 0.12, 0.14, 0.26)), pierStoneMat);
    rBase.position.set(midX, 0.07, rz);
    const rBaseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wingLen + 0.14, 0.026, 0.28)), goldMat);
    rBaseGold.position.set(midX, 0.145, rz);
    const rHandrail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wingLen + 0.16, 0.10, 0.28)), pierAccentMat);
    rHandrail.position.set(midX, 0.76, rz);
    rHandrail.castShadow = true;
    const rVelvetTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wingLen - 0.16, 0.042, 0.18)), velvetCrimsonMat);
    rVelvetTop.position.set(midX, 0.825, rz);
    const rGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wingLen + 0.14, 0.025, 0.30)), goldMat);
    rGoldLine.position.set(midX, 0.71, rz);
    altarGroup.add(rBase, rBaseGold, rHandrail, rVelvetTop, rGoldLine);

    // 6 根车制大理石细柱 + 柱间哥特鎏金小尖拱连花
    const bCount = 6;
    for (let b = 0; b < bCount; b++) {
      const bx = side * (1.36 + b * 0.305);
      const bal = new THREE.Mesh(balusterGeo, pierAccentMat);
      bal.position.set(bx, 0.14, rz);
      bal.castShadow = true;
      altarGroup.add(bal);
      if (b < bCount - 1) {
        const sp = new THREE.Mesh(railSpandrelGeo, goldMat);
        sp.position.set(bx + side * 0.1525, 0.54, rz);
        altarGroup.add(sp);
      }
    }

    // 围栏内/外两端八角大理石望柱 + 鎏金领环 + 冰晶菱钻顶饰
    [1.15, 3.11].forEach((nx) => {
      const newel = new THREE.Mesh(railNewelGeo, pierStoneMat);
      newel.position.set(side * nx, 0.39, rz);
      const nCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.11, 0.08, 8)), goldMat);
      nCap.position.set(side * nx, 0.82, rz);
      const nGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), railCrystalMat);
      nGem.scale.set(0.85, 1.38, 0.85);
      nGem.position.set(side * nx, 0.96, rz);
      altarGroup.add(newel, nCap, nGem);
    });
  });

  // 中央「维斯特利亚 · 银蓝冰晶十字星徽」圣徽（精准控光，剔透立挺不爆白）
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 2.86, -0.26);
  altarGroup.add(crestGroup);

  const crestPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.34, 0.24, 8)), goldMat);
  crestPedestal.position.y = -0.78;
  crestGroup.add(crestPedestal);

  const crestCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa5f3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.54,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const crossV = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), crestCrystalMat);
  crossV.scale.set(0.55, 2.65, 0.42);
  const crossH = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), crestCrystalMat);
  crossH.scale.set(1.85, 0.52, 0.42);
  crossH.position.y = 0.12;
  const starHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.036, 8, 28)), goldMat);
  starHalo.position.y = 0.08;
  const starInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.02, 6, 6)), goldMat);
  starInner.position.y = 0.08;

  const crestGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestGlow = new THREE.Sprite(crestGlowMat);
  crestGlow.position.y = 0.08;
  crestGlow.scale.set(1.55, 1.55, 1);
  crestGroup.add(crossV, crossH, starHalo, starInner, crestGlow);

  // 圣坛台面翻开的金边羊皮圣典与鎏金圣杯（保留原位兼容 props.js 精修替换）
  const altarBible = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.08, 0.38)), hymnScoreMat);
  altarBible.position.set(-0.76, 1.99, 0.06);
  altarBible.rotation.y = 0.18;
  const chaliceCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.06, 0.22, 12)), goldMat);
  chaliceCup.position.set(0.76, 2.18, 0.06);
  const chaliceStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.10, 0.20, 10)), goldMat);
  chaliceStem.position.set(0.76, 2.02, 0.06);
  altarGroup.add(altarBible, chaliceCup, chaliceStem);

  // 左右两座立体雕花车制黄铜多叉落地圣烛台（Lathe 雕花柱身 + S 卷曲线枝臂 + 雕花蜡盘）
  const candelabraFlames = [];
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.56 }));
  const candFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf80 }));

  const candStemGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.28, 0.07),
    new THREE.Vector2(0.18, 0.16),
    new THREE.Vector2(0.11, 0.32),
    new THREE.Vector2(0.15, 0.44),
    new THREE.Vector2(0.075, 0.56),
    new THREE.Vector2(0.065, 1.15),
    new THREE.Vector2(0.125, 1.26),
    new THREE.Vector2(0.065, 1.38),
    new THREE.Vector2(0.055, 1.88),
    new THREE.Vector2(0.11, 1.98),
    new THREE.Vector2(0.08, 2.14),
  ], 16));
  const dripPanGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.045, 0.012),
    new THREE.Vector2(0.098, 0.052),
    new THREE.Vector2(0.090, 0.068),
    new THREE.Vector2(0.042, 0.042),
  ], 12));

  [-2.18, 2.18].forEach((cx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.66, -0.25);

    const stem = new THREE.Mesh(candStemGeo, goldMat);
    stem.castShadow = true;
    cg.add(stem);

    // 三足卷草铜脚
    for (let f = 0; f < 3; f++) {
      const a = (f / 3) * Math.PI * 2;
      const footCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.16, 0.24, Math.sin(a) * 0.16),
        new THREE.Vector3(Math.cos(a) * 0.28, 0.14, Math.sin(a) * 0.28),
        new THREE.Vector3(Math.cos(a) * 0.34, 0.02, Math.sin(a) * 0.34),
      ]);
      cg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 8, 0.032, 6, false)), antiqueGoldMat));
    }

    // 两层对称巴洛克 S 卷枝臂（TubeGeometry）
    [
      { span: 0.46, yTop: 1.94, yJoin: 1.56 },
      { span: 0.23, yTop: 2.04, yJoin: 1.72 },
    ].forEach((arm) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-arm.span, arm.yTop, 0),
        new THREE.Vector3(-arm.span * 0.72, arm.yJoin - 0.08, 0),
        new THREE.Vector3(0, arm.yJoin + 0.04, 0),
        new THREE.Vector3(arm.span * 0.72, arm.yJoin - 0.08, 0),
        new THREE.Vector3(arm.span, arm.yTop, 0),
      ]);
      cg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 18, 0.024, 8, false)), goldMat));
    });

    [-0.46, -0.23, 0, 0.23, 0.46].forEach((bx, bi) => {
      const by = 1.94 + (bi === 2 ? 0.22 : Math.abs(bi - 2) === 1 ? 0.10 : 0);
      const pan = new THREE.Mesh(dripPanGeo, antiqueGoldMat);
      pan.position.set(bx, by - 0.03, 0);
      const cw = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.04, 0.28, 8)), waxMat);
      cw.position.set(bx, by + 0.14, 0);
      // 保持 ConeGeometry(0.042, 0.15, 6) 与世界坐标兼容 props.js 柔焰替换
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.15, 6)), candFlameMat);
      fl.position.set(bx, by + 0.34, 0);
      cg.add(pan, cw, fl);
      candelabraFlames.push(fl);
    });
    altarGroup.add(cg);
  });

  // 圣坛前 18 支可分批次炽燃的祈愿蜡烛阵列（升级为双阶雕花锻铜哥特祈愿烛架）
  const votiveCandles = [];
  const votiveHolderMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b7a38,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.34,
    metalness: 0.84,
  }));

  [-1, 1].forEach((side) => {
    const rackGroup = new THREE.Group();
    rackGroup.position.set(side * 1.58, 0.22, 1.32);
    rackGroup.rotation.y = side < 0 ? 0.18 : -0.18;

    const frontTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.06, 0.22)), votiveHolderMat);
    frontTray.position.set(0, 0.30, 0.10);
    const backTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.06, 0.22)), votiveHolderMat);
    backTray.position.set(0, 0.38, -0.10);
    const frontRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.025, 0.025)), goldMat);
    frontRim.position.set(0, 0.335, 0.21);
    rackGroup.add(frontTray, backTray, frontRim);

    // 雕花锻铁腿与哥特连拱架框
    [-1.08, 0, 1.08].forEach((lx) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.042, 0.34, 8)), votiveHolderMat);
      leg.position.set(lx, 0.17, 0);
      rackGroup.add(leg);
    });
    [-0.54, 0.54].forEach((ax) => {
      const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.018, 6, 14, Math.PI)), goldMat);
      arch.position.set(ax, 0.04, 0.12);
      rackGroup.add(arch);
    });

    altarGroup.add(rackGroup);
  });

  const votiveCupGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.042, 0.032, 8));
  for (let i = 0; i < 18; i++) {
    const side = i < 9 ? -1 : 1;
    const localIdx = i < 9 ? i : i - 9;
    const row = localIdx % 2;
    const distFromCenter = Math.abs(localIdx - 4) + (row === 1 ? 0.3 : 0);
    const baseOff = 0.62 + localIdx * 0.245;
    const vx = side * baseOff;
    const vz = 1.46 - row * 0.18 - baseOff * 0.14;
    const vy = 0.54 + row * 0.08;
    const candleH = 0.22 + ((i * 7) % 5) * 0.045;

    const cup = new THREE.Mesh(votiveCupGeo, goldMat);
    cup.position.set(vx, vy + 0.01, vz);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, candleH, 8)), waxMat);
    wax.position.set(vx, vy + candleH * 0.5, vz);
    altarGroup.add(cup, wax);

    const fMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0.95,
    }));
    const flame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.16, 6)), fMat);
    flame.position.set(vx, vy + candleH + 0.09, vz);
    altarGroup.add(flame);

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc864,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.set(vx, vy + candleH + 0.12, vz);
    halo.scale.set(0.56, 0.56, 1);
    altarGroup.add(halo);

    const initiallyLit = localIdx <= 2;
    votiveCandles.push({
      flame,
      fMat,
      halo,
      hMat,
      initiallyLit,
      orderRank: localIdx,
      phase: i * 1.17 + distFromCenter,
      litAmount: initiallyLit ? 0.72 : 0.0,
    });
  }

  // 圣坛暖金核心补光灯（精准控光 1.45 基准，不冲白大理石与玫瑰窗）
  const altarLight = new THREE.PointLight(0xffcf7a, 1.45, 14, 1.6);
  altarLight.position.set(0, 2.5, -2.55);
  root.add(altarLight);

  // 2.5 圣坛两翼巴洛克镀金多层雕框 + 高精 Canvas2D 神圣星月/雪瓷徽章油画（彻底取代两侧灰色几何三角画！）
  const sacredMoonArtTex = createSacredPaintingTex(THREE, tracker, 'celestial_moon');
  const sacredCrestArtTex = createSacredPaintingTex(THREE, tracker, 'porcelain_crest');
  const canvasNormal = worldTex?.normals?.tapestry || null;

  [
    { x: -4.55, z: -5.25, rotY: 0.28, tex: sacredMoonArtTex },
    { x: 4.55, z: -5.25, rotY: -0.28, tex: sacredCrestArtTex },
  ].forEach((ep) => {
    const easel = createBaroqueSacredEaselPainting(THREE, tracker, {
      width: 1.24,
      height: 1.54,
      artTex: ep.tex,
      goldMat,
      antiqueGoldMat,
      woodMat: walnutMat,
      darkWoodMat: darkWalnutMat,
      canvasNormalMap: canvasNormal,
      glowTex,
    });
    easel.position.set(ep.x, 0, ep.z);
    easel.rotation.y = ep.rotY;
    root.add(easel);
  });

  // 2.6 哥特雕刻橡木祈祷长椅阵列（三叶尖顶端板 + 亚麻褶饰板 + 斜坡书架 + 丝绒跪垫与黄铜边饰）
  const pewPositions = [
    { x: -6.4, z: -3.55, len: 4.9 },
    { x: -6.4, z: -2.42, len: 4.9 },
    { x: 6.1, z: -3.55, len: 4.5 },
    { x: 6.1, z: -2.42, len: 4.5 },
  ];
  pewPositions.forEach((p) => {
    const pew = createPrayerPew(THREE, tracker, {
      length: p.len,
      oakLinenMat,
      woodMat: walnutMat,
      darkWoodMat: darkWalnutMat,
      velvetMat: velvetCrimsonMat,
      goldMat,
      scoreMat: hymnScoreMat,
    });
    pew.position.set(p.x, 0, p.z);
    root.add(pew);
  });

  // 2.7 右侧直通穹顶的宏伟黄铜管风琴（阶梯风箱木雕框 + 镀金音管唇口 + 哥特尖饰冠顶）
  const pipeOrgan = createGrandPipeOrgan(THREE, tracker, {
    oakLinenMat,
    woodMat: walnutMat,
    darkWoodMat: darkWalnutMat,
    goldMat,
    antiqueGoldMat,
    velvetMat: velvetCrimsonMat,
    scoreMat: hymnScoreMat,
    glowTex,
  });
  pipeOrgan.group.position.set(11.5, 0, -4.15);
  pipeOrgan.group.rotation.y = -0.34;
  root.add(pipeOrgan.group);

  // 管风琴演奏专属 36 粒圣光音符喷泉
  const organNoteCount = 36;
  const organNotes = [];
  const organNoteMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const organNoteGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < organNoteCount; i++) {
    const srcPipe = pipeOrgan.pipes[i % pipeOrgan.pipes.length];
    const m = new THREE.Mesh(organNoteGeo, organNoteMat);
    m.visible = false;
    pipeOrgan.group.add(m);
    organNotes.push({
      mesh: m,
      baseX: srcPipe.group.position.x,
      baseY: srcPipe.baseY + srcPipe.pipeH + 0.1,
      baseZ: srcPipe.group.position.z + 0.12,
      phase: (i / organNoteCount) * Math.PI * 2,
      speed: 1.45 + (i % 5) * 0.28,
    });
  }

  // 2.8 皇家蓝金线垂旗、雕花雪瓷圣水盆、花瓶供台与前景雕花低矮石栏（完整兼容 near.js / props.js 精修挂点）
  const wallBanners = [];
  [-14.6, -8.65, 8.65, 14.6].forEach((bx, idx) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 1.48, 8)), goldMat);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(bx, 7.65, -4.92);
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.22, 3.65, 4, 8)), royalBannerMat);
    cloth.position.set(bx, 5.80, -4.94);
    root.add(rod, cloth);
    wallBanners.push({ cloth, phase: idx * 1.35 });
  });

  const fontGroup = new THREE.Group();
  fontGroup.position.set(-12.2, 0, -2.55);
  const fontPed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.36, 0.96, 8)), pierStoneMat);
  fontPed.position.y = 0.48;
  const fontBasin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.24, 0.34, 12)), pierStoneMat);
  fontBasin.position.y = 1.08;
  const holyWaterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.2,
  }));
  const holyWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.46, 16)), holyWaterMat);
  holyWater.rotation.x = -Math.PI * 0.5;
  holyWater.position.y = 1.24;
  fontGroup.add(fontPed, fontBasin, holyWater);
  root.add(fontGroup);

  [-3.85, 3.85].forEach((vx) => {
    const vase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.26, 0.82, 10)), goldMat);
    vase.position.set(vx, 0.41, -4.75);
    const crystalBouquet = H.createCrystalCluster(tracker, { scale: 0.56, color: 0xbae6fd, emissive: 0x0284c7 });
    crystalBouquet.group.position.set(vx, 0.78, -4.75);
    root.add(vase, crystalBouquet.group);
  });

  // 前景左右翼低矮车制大理石柱列栏杆（位于 z = 4.35，高度 0.72 绝不遮挡视角）
  [-11.6, 11.6].forEach((fx) => {
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.10, 0.24)), pierAccentMat);
    railTop.position.set(fx, 0.68, 4.35);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.14, 0.32)), pierStoneMat);
    railBot.position.set(fx, 0.07, 4.35);
    root.add(railTop, railBot);
    for (let b = -2; b <= 2; b++) {
      const bal = new THREE.Mesh(balusterGeo, pierAccentMat);
      bal.scale.set(1.0, 0.96, 1.0);
      bal.position.set(fx + b * 1.15, 0.12, 4.35);
      root.add(bal);
    }
  });

  /* ==========================================================================
   * 阶段 3 · 高质量化：260 粒神圣微尘星瀑系统、霜蓝祝福 GLSL 魔法阵与冰晶微粒环
   * ========================================================================== */

  const moteCount = 260;
  const motePos = new Float32Array(moteCount * 3);
  const moteColor = new Float32Array(moteCount * 3);
  const moteData = [];
  const goldCol = new THREE.Color(0xffe082);
  const iceCol = new THREE.Color(0x7dd3fc);
  const violetCol = new THREE.Color(0xc4b5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < moteCount; i++) {
    const mx = (Math.random() - 0.5) * 32;
    const my = 0.4 + Math.random() * 10.6;
    const mz = -5.6 + Math.random() * 9.2;
    motePos[i * 3] = mx;
    motePos[i * 3 + 1] = my;
    motePos[i * 3 + 2] = mz;

    const isIce = i % 3 === 0;
    tmpCol.copy(isIce ? iceCol : goldCol);
    moteColor[i * 3] = tmpCol.r;
    moteColor[i * 3 + 1] = tmpCol.g;
    moteColor[i * 3 + 2] = tmpCol.b;

    moteData.push({
      baseX: mx,
      x: mx,
      y: my,
      z: mz,
      speedY: 0.16 + Math.random() * 0.28,
      driftR: 0.35 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      isIce,
    });
  }
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(moteColor, 3));
  const moteMat = tracker.mat(new THREE.PointsMaterial({
    map: glowTex,
    size: 0.30,
    vertexColors: true,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sacredMotes = new THREE.Points(moteGeo, moteMat);
  root.add(sacredMotes);

  // 左侧霜蓝彩窗光柱落地处的「霜蓝祝福魔法纹环」
  const frostSpot = { x: -5.8, z: -0.7 };
  const frostCircleGroup = new THREE.Group();
  frostCircleGroup.position.set(frostSpot.x, 0.036, frostSpot.z);
  root.add(frostCircleGroup);

  const frostDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: texLib.arcaneFloorDecal,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const frostDecalMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 4.2)), frostDecalMat);
  frostDecalMesh.rotation.x = -Math.PI * 0.5;
  frostCircleGroup.add(frostDecalMesh);

  const frostRingShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0.15 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xe0f2fe) },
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
      uniform float uPower;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float outerRing = exp(-pow((r - 0.82) * 18.0, 2.0));
        float innerRing = exp(-pow((r - 0.54) * 22.0, 2.0));
        float petals = 0.55 + 0.45 * sin(a * 12.0 + uTime * 2.4);
        float wave = exp(-pow((r - fract(uTime * 0.35) * 0.92) * 14.0, 2.0)) * (1.0 - r);
        float glow = (outerRing * petals + innerRing * 0.8 + wave * 0.65) * smoothstep(1.0, 0.86, r);
        vec3 col = mix(uColorA, uColorB, innerRing + wave * 0.6);
        gl_FragColor = vec4(col, glow * uPower);
      }
    `,
  }));
  const frostRingMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.8, 4.8)), frostRingShaderMat);
  frostRingMesh.rotation.x = -Math.PI * 0.5;
  frostRingMesh.position.y = 0.008;
  frostCircleGroup.add(frostRingMesh);

  const frostSparkCount = 24;
  const frostSparks = [];
  const frostSparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));
  for (let i = 0; i < frostSparkCount; i++) {
    const sp = new THREE.Mesh(sparkGeo, frostSparkMat);
    frostCircleGroup.add(sp);
    frostSparks.push({
      mesh: sp,
      angle: (i / frostSparkCount) * Math.PI * 2,
      radius: 0.9 + (i % 3) * 0.45,
      offset: i * 0.31,
    });
  }
  const frostSpotLight = new THREE.PointLight(0x7dd3fc, 0.0, 11, 1.6);
  frostSpotLight.position.set(frostSpot.x, 1.8, frostSpot.z);
  root.add(frostSpotLight);

  /* ==========================================================================
   * 阶段 4 · 创意化：4 大核心微交互 + 2 项震撼机关奇观（合 props.js 共 6 处 [E] 完整保留）
   * ========================================================================== */

  const state = {
    organTimer: 0,
    organDuration: 6.5,
    organSongIdx: 0,
    organEncoreFired: false,

    prayerTimer: 0,
    prayerDuration: 8.0,
    prayerCount: 0,
    allCandlesLit: false,
    chandelierBoost: 0.62,

    frostProximity: 0,
    frostBurstTimer: 0,

    pewMeditateIdx: 0,
    pewEchoTimer: 0,
  };

  const organPalette = [
    new THREE.Color(0x60a5fa),
    new THREE.Color(0xfbbf24),
    new THREE.Color(0xc084fc),
    new THREE.Color(0x67e8f9),
  ];
  const organCurrentCol = new THREE.Color(0x60a5fa);

  const organSongs = [
    '指尖轻压象牙键，25 根黄铜音管轰然共振！《维斯特利亚霜星颂》响彻尖拱穹顶，四扇彩窗的丁达尔圣光随乐声流转出钴蓝与金琥珀的华彩。',
    '三层键盘齐鸣低沉圣咏——《暮光玫瑰圣咏》如光瀑倾泻，玫瑰彩窗的圣辉随之变幻成深邃圣紫与冰青，整座小礼拜堂宛若悬浮于星海之间。',
    '希尔维亚轻踩低音踏板，奏起温柔的《致银发远行者的安眠曲》；黄铜管壁金光涟漪荡漾，连穹顶最幽暗的肋拱也温柔地回响起来。',
  ];

  const prayerWhispers = [
    '十八支祈愿圣烛由内向外依次炽燃！三盏巨型鎏金吊灯瞬间升辉，满堂金蓝圣尘化作星瀑涌向玫瑰彩窗——愿维斯特利亚公爵府的安宁岁月永不褪色。',
    '烛火连成金色涟漪，圣坛中央的银蓝冰晶星徽旋转放光。希尔维亚合十双掌轻声祈愿：「不求惊天动地的荣光，只愿红茶常暖、家人平安，悠闲度日便好。」',
  ];

  const pewEchoes = [
    '你在深胡桃木祈祷长椅上安静落座。高耸的哥特肋拱将微风与远处庭院的鸟鸣拢成悠远回声——小时候为了躲开枯燥的宫廷礼仪课，你总爱偷偷溜来这里发呆。',
    '穹顶间垂落的暖金烛光微微摇曳，彩窗斜射的光柱在雪瓷大理石上缓慢移动。你闭上眼，仿佛听见历代先祖在静谧石廊间留下的温和祝福。',
    '长椅木纹里沁着淡淡的松香与旧羊皮纸气息。在一切命运的风暴尚未叩门之前，这一刻的宁静与微光，是你最想私藏的珍宝。',
  ];

  const interactMarkers = [];
  const addInteractMarker = (x, z, color) => {
    const m = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    m.group.position.set(x, 0, z);
    root.add(m.group);
    interactMarkers.push(m);
  };

  const interactables = [
    {
      id: 'organ_play',
      label: '演奏巨型黄铜管风琴',
      prompt: '按 [E] 奏响巨型黄铜管风琴·圣光演奏',
      x: 10.4,
      z: -1.2,
      radius: 2.35,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.organTimer = state.organDuration;
        state.organEncoreFired = false;
        const msg = organSongs[state.organSongIdx % organSongs.length];
        state.organSongIdx++;
        playSfx('organ');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 5.2, x: 10.4, y: 5.5, z: -3.0 });
        notify(msg, 5200);
      },
    },
    {
      id: 'altar_candles',
      label: '点燃圣坛百烛祈愿阵',
      prompt: '按 [E] 点燃圣坛百烛祈愿阵·星瀑圣尘',
      x: 0.0,
      z: -1.45,
      radius: 2.35,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.prayerTimer = state.prayerDuration;
        state.allCandlesLit = true;
        state.chandelierBoost = 1.18;
        const msg = prayerWhispers[state.prayerCount % prayerWhispers.length];
        state.prayerCount++;
        playSfx('bell');
        playSfx('magic');
        triggerAtmospherePulse({ color: 0xffd580, intensity: 5.4, x: 0, y: 4.2, z: -2.0 });
        notify(msg, 5200);
      },
    },
    {
      id: 'frost_beam_blessing',
      label: '沐浴彩窗霜蓝光柱祈福',
      prompt: '按 [E] 沐浴彩窗霜蓝光柱·唤醒冰晶祝福',
      x: frostSpot.x,
      z: frostSpot.z,
      radius: 2.25,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.frostBurstTimer = 4.6;
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 5.0, x: frostSpot.x, y: 4.2, z: frostSpot.z });
        notify(
          '你步入冰蓝尖拱彩窗倾泻的丁达尔光柱，脚下霜蓝星纹随魔力共鸣轰然绽放！清冽冰晶如羽翼般环绕银发升起，仿佛在回应体内沉睡的寒霜血脉。',
          4800
        );
      },
    },
    {
      id: 'pew_meditate',
      label: '在祈祷长椅静坐聆听回声',
      prompt: '按 [E] 于祈祷长椅静坐·聆听穹顶回声',
      x: -4.8,
      z: 0.6,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.pewEchoTimer = 4.2;
        const msg = pewEchoes[state.pewMeditateIdx % pewEchoes.length];
        state.pewMeditateIdx++;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xffe4b5, intensity: 3.6, x: -4.8, y: 3.4, z: -1.5 });
        notify(msg, 5000);
      },
    },
  ];

  addInteractMarker(10.4, -1.2, 0xfbbf24);
  addInteractMarker(0.0, -1.45, 0xffd580);
  addInteractMarker(frostSpot.x, frostSpot.z, 0x7dd3fc);
  addInteractMarker(-4.8, 0.6, 0xc4b5fd);

  /* ==========================================================================
   * 与三层挂件（far / near / props）无损协同：隐藏被精雕取代的素色方柱拼缝与灰色三角画
   * （仅运行一次，并在 dispose() 中 100% 复原，严禁修改任何其他文件）
   * ========================================================================== */

  let layerHarmonySynced = false;
  const harmonyRestorers = [];
  const tmpHarmonyPos = new THREE.Vector3();

  function syncLayerHarmony() {
    if (layerHarmonySynced) return;
    layerHarmonySynced = true;

    root.updateMatrixWorld(true);

    // 1. 协同 chapel_layer_near：隐藏 ±6.20, z=4.55 处已被英雄哥特簇柱完全取代的素色方盒接缝件
    const nearLayer = root.getObjectByName('chapel_layer_near');
    if (nearLayer) {
      nearLayer.traverse((obj) => {
        if (!obj || !obj.isMesh || !obj.geometry || obj.geometry.type !== 'BoxGeometry') return;
        const p = obj.geometry.parameters || {};
        obj.getWorldPosition(tmpHarmonyPos);
        if (Math.abs(Math.abs(tmpHarmonyPos.x) - 6.20) < 0.25 && Math.abs(tmpHarmonyPos.z - 4.55) < 0.35) {
          const isSeamPart =
            (Math.abs((p.width || 0) - 0.22) < 0.05 && Math.abs((p.height || 0) - 6.22) < 0.2) ||
            (Math.abs((p.width || 0) - 1.32) < 0.08 && Math.abs((p.height || 0) - 0.26) < 0.05) ||
            (Math.abs((p.width || 0) - 1.38) < 0.08 && Math.abs((p.height || 0) - 0.28) < 0.05) ||
            (Math.abs((p.width || 0) - 1.44) < 0.08 && Math.abs((p.height || 0) - 0.075) < 0.03);
          if (isSeamPart) {
            const prevVis = obj.visible;
            obj.visible = false;
            harmonyRestorers.push(() => { obj.visible = prevVis; });
          }
        }
      });
    }

    // 2. 协同 chapel_layer_props：
    //    (a) 隐藏 ±4.55, -5.25 处重复的旧三角画架（由本场景巴洛克多层镀金雕框圣画架接管）；
    //    (b) 将东西侧墙 4 幅挂画的画芯纹理平滑升级为高精神圣星月 / 雪瓷徽章油画！
    const propsLayer = root.getObjectByName('chapel_layer_props');
    if (propsLayer) {
      for (let i = 0; i < propsLayer.children.length; i++) {
        const ch = propsLayer.children[i];
        if (!ch) continue;
        if (Math.abs(Math.abs(ch.position.x) - 4.55) < 0.2 && Math.abs(ch.position.z - (-5.25)) < 0.2) {
          const prevVis = ch.visible;
          ch.visible = false;
          harmonyRestorers.push(() => { ch.visible = prevVis; });
        }
      }

      let wallArtIdx = 0;
      propsLayer.traverse((obj) => {
        if (!obj || !obj.isMesh || !obj.geometry || obj.geometry.type !== 'PlaneGeometry') return;
        if (!obj.material || !obj.material.map) return;
        obj.getWorldPosition(tmpHarmonyPos);
        if (Math.abs(Math.abs(tmpHarmonyPos.x) - 17.30) < 0.35 && Math.abs(tmpHarmonyPos.y - 3.65) < 0.45) {
          const prevMap = obj.material.map;
          obj.material.map = wallArtIdx % 2 === 0 ? sacredMoonArtTex : sacredCrestArtTex;
          obj.material.needsUpdate = true;
          wallArtIdx++;
          harmonyRestorers.push(() => {
            obj.material.map = prevMap;
            obj.material.needsUpdate = true;
          });
        }
      });
    }
  }

  /* ==========================================================================
   * 实时驱动循环 update(dt, elapsed, env)
   * ========================================================================== */

  const roseWarmWhite = new THREE.Color(0xfff5e4);
  const lancetCoolWhite = new THREE.Color(0xf8fbff);

  function update(dt, elapsed, env) {
    if (!layerHarmonySynced) syncLayerHarmony();

    const clampDt = Math.min(dt, 0.08);
    const sun = env.sunFactor || 0;
    const dusk = env.duskFactor || 0;
    const night = env.nightFactor || 0;
    const lightning = env.lightningFlash || 0;

    // 1. 更新全部出口与交互地面标记、双侧出口门廊火炬
    for (let i = 0; i < portalMarkers.length; i++) portalMarkers[i].update(elapsed);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed);
    leftDoorArch.update(elapsed, env);
    rightDoorArch.update(elapsed, env);

    // 2. 管风琴演奏奇观驱动（25 根黄铜音管唇口波浪炽亮 + 高频震颤 + 四色圣光律动）
    let organIntensity = 0;
    if (state.organTimer > 0) {
      state.organTimer = Math.max(0, state.organTimer - clampDt);
      const prog = 1 - state.organTimer / state.organDuration;
      const fadeIn = Math.min(1, prog * 5.0);
      const fadeOut = Math.min(1, state.organTimer * 1.15);
      organIntensity = fadeIn * fadeOut;

      if (!state.organEncoreFired && prog > 0.45) {
        state.organEncoreFired = true;
        if (typeof ctx.playSfx === 'function') ctx.playSfx('organ');
      }

      const colorPhase = (prog * 3.8 + elapsed * 0.45) % organPalette.length;
      const idxA = Math.floor(colorPhase) % organPalette.length;
      const idxB = (idxA + 1) % organPalette.length;
      const frac = colorPhase - Math.floor(colorPhase);
      organCurrentCol.copy(organPalette[idxA]).lerp(organPalette[idxB], frac);
    }

    for (let i = 0; i < pipeOrgan.pipes.length; i++) {
      const p = pipeOrgan.pipes[i];
      if (organIntensity > 0.01) {
        const sweep = 0.5 + 0.5 * Math.sin(elapsed * 8.2 - Math.abs(p.u) * 7.5);
        const arpeggio = 0.5 + 0.5 * Math.sin(elapsed * 12.6 + p.idx * 0.65);
        const noteEnergy = (sweep * 0.6 + arpeggio * 0.4) * organIntensity;

        p.mat.emissive.copy(organCurrentCol);
        p.mat.emissiveIntensity = 0.14 + noteEnergy * 1.85;
        p.lipRingMat.color.copy(organCurrentCol);
        p.lipRingMat.opacity = 0.16 + noteEnergy * 0.72;
        p.topGlowMat.color.copy(organCurrentCol);
        p.topGlowMat.opacity = noteEnergy * 0.80;
        const glowScale = 0.46 + noteEnergy * 0.76;
        p.topGlow.scale.set(glowScale, glowScale, 1);

        const vib = Math.sin(elapsed * 46.0 + p.idx * 1.7) * 0.015 * noteEnergy;
        p.group.position.y = p.baseY + vib;
        p.group.scale.set(1 + noteEnergy * 0.036, 1 + noteEnergy * 0.012, 1 + noteEnergy * 0.036);
      } else {
        p.mat.emissive.setHex(0xfde68a);
        p.mat.emissiveIntensity = 0.06 + dusk * 0.04;
        p.lipRingMat.opacity = 0.08;
        p.topGlowMat.opacity = 0.0;
        p.group.position.y = p.baseY;
        p.group.scale.set(1, 1, 1);
      }
    }
    pipeOrgan.organLight.color.copy(organIntensity > 0.01 ? organCurrentCol : goldCol);
    pipeOrgan.organLight.intensity = 0.55 + dusk * 0.35 + organIntensity * 3.4;

    const showNotes = organIntensity > 0.02;
    organNoteMat.color.copy(organCurrentCol);
    organNoteMat.opacity = organIntensity * 0.88;
    for (let i = 0; i < organNotes.length; i++) {
      const n = organNotes[i];
      n.mesh.visible = showNotes;
      if (showNotes) {
        const life = (elapsed * n.speed * 0.55 + n.phase) % 1.0;
        n.mesh.position.set(
          n.baseX + Math.sin(elapsed * 4.2 + n.phase) * 0.32 * life,
          n.baseY + life * 3.1,
          n.baseZ + life * 0.55
        );
        n.mesh.rotation.set(elapsed * 3.0, elapsed * 2.4 + n.phase, elapsed * 1.8);
        const sc = Math.sin(life * Math.PI) * (0.65 + organIntensity * 0.72);
        n.mesh.scale.set(sc * 0.75, sc * 1.45, sc * 0.75);
      }
    }

    // 3. 圣礼拜堂彩窗群 & 中央玫瑰彩窗精准控曝更新（严格锁在 0.75..1.05 区间，宝石色彩与石棂永不冲白！）
    const beatPulse = organIntensity > 0.01 ? (0.88 + 0.24 * Math.sin(elapsed * 9.0)) : 1.0;
    const prayerEnergy = state.prayerTimer > 0 ? Math.min(1, state.prayerTimer / 1.5) : 0;

    const lancetEmissive = THREE.MathUtils.clamp(
      0.75 + sun * 0.14 + dusk * 0.10 + night * 0.05 + lightning * 0.26 + organIntensity * 0.15 * beatPulse,
      0.75,
      1.04
    );

    for (let i = 0; i < gothicWindows.length; i++) {
      const item = gothicWindows[i];
      item.win.glassMat.emissiveIntensity = lancetEmissive;
      if (organIntensity > 0.01) {
        item.win.glassMat.emissive.copy(lancetCoolWhite).lerp(organCurrentCol, organIntensity * 0.45);
        const beatOp = (0.14 + 0.08 * organIntensity) * beatPulse;
        item.win.shaft.setState(organCurrentCol.getHex(), beatOp, elapsed);
      } else {
        item.win.glassMat.emissive.copy(lancetCoolWhite);
        const baseShOp = THREE.MathUtils.clamp(
          0.095 + sun * 0.025 + dusk * 0.028 + night * 0.012 + lightning * 0.10,
          0.08,
          0.22
        );
        const shCol = dusk > 0.45
          ? (item.spec.theme === 'frost' ? 0xb6dcff : 0x9ac4ff)
          : night > 0.5
            ? 0x6ea8ff
            : 0x93c5fd;
        item.win.shaft.setState(shCol, baseShOp, elapsed);
      }
    }

    // 中央玫瑰彩窗精准自发光（黄昏默认 ≈ 0.89，绝不超过 1.05，确保宝石蓝/琥珀金/深石棂清晰璀璨）
    const roseEmissive = THREE.MathUtils.clamp(
      0.75 + sun * 0.14 + dusk * 0.10 + night * 0.05 + lightning * 0.24 + organIntensity * 0.14 * beatPulse + prayerEnergy * 0.06,
      0.75,
      1.05
    );
    roseWindow.glassMat.emissiveIntensity = roseEmissive;
    if (organIntensity > 0.01) {
      roseWindow.glassMat.emissive.copy(roseWarmWhite).lerp(organCurrentCol, organIntensity * 0.42);
    } else {
      roseWindow.glassMat.emissive.copy(roseWarmWhite);
    }

    const roseShaftCol = organIntensity > 0.01
      ? organCurrentCol.getHex()
      : prayerEnergy > 0.05
        ? 0xfcd378
        : dusk > 0.4
          ? 0xf5c892
          : night > 0.5
            ? 0x7dd3fc
            : 0xaecbfa;
    const roseShaftOp = THREE.MathUtils.clamp(
      0.082 + dusk * 0.026 + sun * 0.024 + lightning * 0.10 + organIntensity * 0.10 * beatPulse + prayerEnergy * 0.075,
      0.07,
      0.24
    );
    roseOrganShaft.setState(roseShaftCol, roseShaftOp, elapsed);

    const envBeamMult = 0.72 + sun * 0.32 + dusk * 0.36 + night * 0.22 + lightning * 0.65;
    for (let i = 0; i < floorLightPools.length; i++) {
      const fp = floorLightPools[i];
      if (organIntensity > 0.01) {
        fp.mat.color.copy(fp.baseColor).lerp(organCurrentCol, organIntensity * 0.80);
        fp.mat.opacity = Math.min(0.56, (0.30 + organIntensity * 0.18) * beatPulse);
      } else {
        fp.mat.color.copy(fp.baseColor);
        if (dusk > 0.45 && fp.isRose) fp.mat.color.lerp(goldCol, 0.30);
        fp.mat.opacity = Math.min(0.46, (fp.isRose ? 0.26 : 0.22) * envBeamMult + prayerEnergy * 0.10);
      }
    }

    // 4. 圣坛百烛祈愿阵 + 三盏巨型鎏金吊灯（精准控光）+ 银蓝冰晶家族星徽动态呼吸
    if (state.prayerTimer > 0) {
      state.prayerTimer = Math.max(0, state.prayerTimer - clampDt);
    }
    if (state.pewEchoTimer > 0) {
      state.pewEchoTimer = Math.max(0, state.pewEchoTimer - clampDt);
    }

    // 吊灯柔和烛火基准（黄昏 0.62 -> 点光 ~1.72 绝不冲白，祈愿爆发平滑升至 1.18）
    const targetBoost = state.prayerTimer > 0
      ? 1.18
      : state.pewEchoTimer > 0
        ? 0.74 + 0.05 * Math.sin(elapsed * 3.2)
        : (0.54 + dusk * 0.08 + night * 0.16);
    state.chandelierBoost += (targetBoost - state.chandelierBoost) * (1 - Math.exp(-clampDt * 3.6));
    for (let i = 0; i < chandeliers.length; i++) {
      chandeliers[i].setBoost(state.chandelierBoost);
      chandeliers[i].update(elapsed);
    }

    for (let i = 0; i < candelabraFlames.length; i++) {
      candelabraFlames[i].scale.y = (0.88 + 0.22 * Math.sin(elapsed * 10.2 + i * 1.5)) * (1 + prayerEnergy * 0.42);
    }

    const prayerElapsed = state.prayerDuration - state.prayerTimer;
    for (let i = 0; i < votiveCandles.length; i++) {
      const vc = votiveCandles[i];
      let targetLit = vc.initiallyLit ? 0.72 : (state.allCandlesLit ? 0.58 : 0.0);
      if (state.prayerTimer > 0) {
        const delay = vc.orderRank * 0.095;
        if (prayerElapsed >= delay) {
          targetLit = 1.28;
        }
      }
      vc.litAmount += (targetLit - vc.litAmount) * (1 - Math.exp(-clampDt * 6.5));
      const vis = vc.litAmount > 0.03;
      vc.flame.visible = vis;
      vc.halo.visible = vis;
      if (vis) {
        const flk = 0.88 + 0.18 * Math.sin(elapsed * 11.4 + vc.phase);
        vc.flame.scale.set(
          Math.min(1.25, 0.75 + vc.litAmount * 0.32),
          vc.litAmount * flk,
          Math.min(1.25, 0.75 + vc.litAmount * 0.32)
        );
        vc.hMat.opacity = Math.min(0.76, vc.litAmount * 0.42 * flk);
        const hs = 0.40 + vc.litAmount * 0.30 * flk;
        vc.halo.scale.set(hs, hs, 1);
      }
    }

    // 圣坛中央银蓝冰晶家族星徽悬浮律动（克制光晕，清晰呈现晶面折射）
    const crestBoost = 1 + prayerEnergy * 0.72 + organIntensity * 0.32;
    crestGroup.position.y = 2.86 + Math.sin(elapsed * 2.1) * 0.06 + prayerEnergy * 0.14;
    starInner.rotation.z = elapsed * (0.45 + prayerEnergy * 2.2);
    starHalo.rotation.z = -elapsed * (0.22 + prayerEnergy * 1.1);
    crestCrystalMat.emissiveIntensity = Math.min(1.05, (0.50 + 0.16 * Math.sin(elapsed * 2.8)) * crestBoost);
    crestGlowMat.opacity = Math.min(0.62, 0.24 + prayerEnergy * 0.28 + organIntensity * 0.12);
    const cgScale = 1.50 + prayerEnergy * 0.85 + Math.sin(elapsed * 2.6) * 0.10;
    crestGlow.scale.set(cgScale, cgScale, 1);
    altarLight.intensity = 1.05 + dusk * 0.40 + night * 0.55 + prayerEnergy * 1.85;

    for (let i = 0; i < wallBanners.length; i++) {
      const b = wallBanners[i];
      b.cloth.rotation.x = Math.sin(elapsed * 1.2 + b.phase) * (0.018 + (env.windStrength || 0.2) * 0.025);
    }

    // 5. 步入彩窗光柱：玩家靠近自动霜蓝祝福光晕响应 + 主动祈福冰晶爆发
    const distFrost = Math.hypot((env.playerX || 0) - frostSpot.x, (env.playerZ || 0) - frostSpot.z);
    const targetProx = distFrost < 2.65 ? (1.0 - distFrost / 2.65) : 0.0;
    state.frostProximity += (targetProx - state.frostProximity) * (1 - Math.exp(-clampDt * 5.2));
    if (state.frostBurstTimer > 0) {
      state.frostBurstTimer = Math.max(0, state.frostBurstTimer - clampDt);
    }
    const burstPower = state.frostBurstTimer > 0 ? Math.min(1, state.frostBurstTimer * 0.85) : 0;
    const frostPower = Math.min(1.3, state.frostProximity * 0.90 + burstPower * 1.15);

    frostDecalMesh.rotation.z = elapsed * (0.28 + frostPower * 1.35);
    frostDecalMat.opacity = 0.08 + frostPower * 0.56;
    const decalScale = 0.76 + Math.min(1.05, frostPower * 0.40);
    frostDecalMesh.scale.setScalar(decalScale);

    frostRingShaderMat.uniforms.uTime.value = elapsed;
    frostRingShaderMat.uniforms.uPower.value = 0.12 + frostPower * 0.78;
    frostSpotLight.intensity = frostPower * 2.4;

    frostSparkMat.opacity = Math.min(0.90, frostPower * 0.82);
    const sparkVis = frostPower > 0.06;
    for (let i = 0; i < frostSparks.length; i++) {
      const sp = frostSparks[i];
      sp.mesh.visible = sparkVis;
      if (sparkVis) {
        const ang = sp.angle + elapsed * (0.9 + frostPower * 1.6);
        const h = ((elapsed * (0.65 + frostPower * 0.9) + sp.offset) % 3.6);
        const r = sp.radius * (1.0 - h * 0.08);
        sp.mesh.position.set(Math.cos(ang) * r, h + 0.15, Math.sin(ang) * r);
        sp.mesh.rotation.set(elapsed * 2.0, ang, elapsed * 1.5);
        const sc = (0.55 + frostPower * 0.62) * Math.sin((h / 3.6) * Math.PI);
        sp.mesh.scale.setScalar(Math.max(0.05, sc));
      }
    }

    // 6. 260 粒神圣光尘粒子系统更新（百烛祈愿时加速升腾旋转如星瀑！）
    const posArr = moteGeo.attributes.position.array;
    const colArr = moteGeo.attributes.color.array;
    const starfall = prayerEnergy;
    for (let i = 0; i < moteCount; i++) {
      const m = moteData[i];
      const idx = i * 3;
      const spdMult = 1.0 + starfall * 4.2 + organIntensity * 1.5;
      m.y += m.speedY * spdMult * clampDt;

      if (starfall > 0.08) {
        const dx = 0 - m.x;
        const dz = -3.6 - m.z;
        const pull = clampDt * starfall * 0.72;
        const swirl = clampDt * starfall * 1.65;
        m.x += dx * pull - dz * swirl * 0.28;
        m.z += dz * pull + dx * swirl * 0.28;
      } else {
        m.x += (m.baseX + Math.sin(elapsed * 0.55 + m.phase) * m.driftR - m.x) * clampDt * 1.4;
      }

      if (m.y > 11.4) {
        m.y = 0.35 + Math.random() * 0.6;
        m.x = starfall > 0.2 ? (Math.random() - 0.5) * 20 : m.baseX;
        m.z = -5.4 + Math.random() * 8.6;
      }

      posArr[idx] = m.x;
      posArr[idx + 1] = m.y;
      posArr[idx + 2] = m.z;

      if (organIntensity > 0.05) {
        tmpCol.copy(m.isIce ? iceCol : goldCol).lerp(organCurrentCol, organIntensity * 0.75);
      } else if (starfall > 0.1) {
        tmpCol.copy(m.isIce ? violetCol : goldCol).lerp(goldCol, starfall * 0.65);
      } else {
        tmpCol.copy(m.isIce ? iceCol : goldCol);
      }
      colArr[idx] = tmpCol.r;
      colArr[idx + 1] = tmpCol.g;
      colArr[idx + 2] = tmpCol.b;
    }
    moteGeo.attributes.position.needsUpdate = true;
    moteGeo.attributes.color.needsUpdate = true;
    moteMat.size = 0.28 + starfall * 0.20 + organIntensity * 0.12;
    moteMat.opacity = Math.min(0.88, 0.54 + dusk * 0.14 + starfall * 0.24 + organIntensity * 0.18);
  }

  function dispose() {
    for (let i = harmonyRestorers.length - 1; i >= 0; i--) {
      try { harmonyRestorers[i](); } catch (_) {}
    }
    harmonyRestorers.length = 0;
    tracker.dispose();
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["chapel"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["chapel"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/chapel/far.js
 * 冰蓝彩窗小礼拜堂（chapel）远景与圣光透窗层
 *
 * 严格零外部模块引入约束：全部依赖从 (THREE, ctx, built) 获取，资源全由 H.createTracker() 托管。
 * 核心层次：
 * 1. 可逆探测并透窗改造后墙（backWall）与高墙横带（midStringcourse）：
 *    精准开凿中央巨型玫瑰彩窗圆洞 + 四扇哥特尖拱彩窗洞，并补筑厚石窗洞内衬与外层石棂，
 *    将 5 扇彩绘玻璃融合为半透晶璃，让窗外圣洁蓝银圣殿远景透洒入堂（dispose 100% 复原）。
 * 2. 窗外严守 z < backWallZ - 1.2 挂载微弧全景画幅 chapel_far.webp，精确对齐玫瑰彩窗地平线与视差。
 * 3. 双层远景冰蓝极光/云霞神光雾幕、窗外高空星光微尘、斜泻入殿的 5 道丁达尔圣尘光柱与彩窗圣晕。
 * 4. 实时响应昼夜（dawn/dusk/night）、雾效、雷电与相机视差，零额外 PointLight、零每帧 GC。
 */

const BACK_WALL_Z = -6.75;
const BACK_WALL_FRONT_Z = -6.35;

// 与 chapel.js 完全对齐的 4 扇钴蓝/冰晶尖拱彩窗与中央巨型玫瑰彩窗坐标
const LANCET_WINDOWS = [
  { x: -11.5, y: 5.05, w: 2.8, h: 7.4, theme: 'cobalt', az: 0.16 },
  { x: -5.8, y: 5.05, w: 2.8, h: 7.4, theme: 'frost', az: 0.14 },
  { x: 5.8, y: 5.05, w: 2.8, h: 7.4, theme: 'frost', az: 0.12 },
  { x: 11.5, y: 5.05, w: 2.8, h: 7.4, theme: 'cobalt', az: 0.10 },
];

const ROSE_WINDOW = {
  x: 0.0,
  y: 6.95,
  radius: 2.85,
  holeRadius: 2.74,
};

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_far';

  // 用于 dispose() 时 100% 无损恢复 chapel.js 原始网格可见性与材质状态
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // ---------------------------------------------------------------------------
  // 1. 探测 chapel.js 既有后墙、高墙水平石带、4 扇尖拱彩窗与中央玫瑰彩窗
  // ---------------------------------------------------------------------------
  const found = {
    backWall: null,
    midStringcourse: null,
    lancetPanes: [],
    roseDisc: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpPos);

      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 38) < 0.2 &&
        Math.abs((params.height || 0) - 14.2) < 0.2 &&
        Math.abs(tmpPos.z - BACK_WALL_Z) < 0.25
      ) {
        found.backWall = obj;
        return;
      }

      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 35.8) < 0.2 &&
        Math.abs((params.height || 0) - 0.24) < 0.06 &&
        Math.abs(tmpPos.y - 9.55) < 0.15 &&
        Math.abs(tmpPos.z - (-6.25)) < 0.2
      ) {
        found.midStringcourse = obj;
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.8) < 0.15 &&
        Math.abs((params.height || 0) - 7.4) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpPos.z - (-6.18)) < 0.25
      ) {
        found.lancetPanes.push(obj);
        return;
      }

      if (
        gType === 'CircleGeometry' &&
        Math.abs((params.radius || 0) - ROSE_WINDOW.radius) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpPos.x - ROSE_WINDOW.x) < 0.2 &&
        Math.abs(tmpPos.y - ROSE_WINDOW.y) < 0.25 &&
        Math.abs(tmpPos.z - (-6.18)) < 0.25
      ) {
        found.roseDisc = obj;
      }
    });
  }

  // 深石窗洞内衬与外层石棂共享 PBR 材质（仅由 tracker 托管，绝不触碰 built 材质）
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd5e2f2,
    bumpMap: ashlarBump,
    bumpScale: 0.028,
    roughnessMap: ashlarRough,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4c26f,
    roughness: 0.28,
    metalness: 0.86,
  }));

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 可逆替换后墙：精准开凿中央玫瑰窗圆洞 + 4 扇高耸尖拱彩窗洞，并补全厚石窗洞内壁
  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallMinX = -19.0;
    const wallWidth = 38.0;
    const wallMinY = 0.0;
    const wallHeight = 14.2;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    wallShape.lineTo(wallMinX, wallMinY + wallHeight);
    wallShape.closePath();

    const revealDepth = 0.82;
    const revealCenterZ = BACK_WALL_Z;
    const revealThick = 0.09;

    // 4 扇哥特尖拱彩窗开孔（严格内缩 0.06m 藏于石窗框与尖拱内沿，零漏缝）
    for (let i = 0; i < LANCET_WINDOWS.length; i++) {
      const lw = LANCET_WINDOWS[i];
      const hw = lw.w * 0.5 - 0.06; // 1.34
      const yBot = lw.y - lw.h * 0.5 + 0.07; // 1.42
      const ySpring = lw.y + lw.h * 0.5 - 0.04; // 8.71
      const archR = hw;

      const hole = new THREE.Path();
      hole.moveTo(lw.x - hw, yBot);
      hole.lineTo(lw.x - hw, ySpring);
      hole.absarc(lw.x, ySpring, archR, Math.PI, 0, true);
      hole.lineTo(lw.x + hw, yBot);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚墙左右窗洞内壁、窗台内衬与顶部半圆石拱券筒壁
      const sideH = ySpring - yBot;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, sideH + 0.06, revealDepth));
      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(lw.x - hw - revealThick * 0.44, (yBot + ySpring) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(lw.x + hw + revealThick * 0.44, (yBot + ySpring) * 0.5, revealCenterZ);

      const sillRev = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.18, revealThick, revealDepth)),
        revealStoneMat
      );
      sillRev.position.set(lw.x, yBot - revealThick * 0.44, revealCenterZ);

      // 顶部石拱筒壁（rotateX(-PI/2) 使半圆柱弧顶朝向 +Y，沿 Z 贯通墙厚）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(archR + 0.02, archR + 0.02, revealDepth, 20, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(lw.x, ySpring, revealCenterZ);

      // 窗洞深处外层哥特细石棂与鎏金横档（营造双层景深视差）
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.065, sideH + archR * 0.92, 0.08)),
        revealStoneMat
      );
      outerMullion.position.set(lw.x, yBot + (sideH + archR * 0.92) * 0.5, BACK_WALL_Z - 0.30);

      const outerTransomA = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.0, 0.06, 0.08)),
        revealStoneMat
      );
      outerTransomA.position.set(lw.x, yBot + sideH * 0.46, BACK_WALL_Z - 0.30);

      const outerTransomB = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.0, 0.032, 0.09)),
        revealGoldMat
      );
      outerTransomB.position.set(lw.x, ySpring - 0.04, BACK_WALL_Z - 0.27);

      group.add(leftRev, rightRev, sillRev, soffit, outerMullion, outerTransomA, outerTransomB);
    }

    // 中央巨型玫瑰彩窗圆形开孔（内缩藏于石雕圆环后）
    const roseHole = new THREE.Path();
    roseHole.absarc(ROSE_WINDOW.x, ROSE_WINDOW.y, ROSE_WINDOW.holeRadius, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    // 玫瑰窗深墙圆形石鼓内衬 + 外侧 12 辐哥特星轮石棂
    const roseDrumGeo = tracker.geo(
      new THREE.CylinderGeometry(ROSE_WINDOW.holeRadius + 0.02, ROSE_WINDOW.holeRadius + 0.02, revealDepth, 36, 1, true)
    );
    roseDrumGeo.rotateX(Math.PI * 0.5);
    const roseDrum = new THREE.Mesh(roseDrumGeo, revealStoneMat);
    roseDrum.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, revealCenterZ);

    const roseOuterWheel = new THREE.Group();
    roseOuterWheel.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, BACK_WALL_Z - 0.30);
    const roseInnerRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(1.18, 0.048, 8, 28)),
      revealStoneMat
    );
    const roseMidGold = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(1.96, 0.03, 6, 32)),
      revealGoldMat
    );
    roseOuterWheel.add(roseInnerRing, roseMidGold);
    const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.048, ROSE_WINDOW.holeRadius * 1.96, 0.065));
    for (let s = 0; s < 6; s++) {
      const spk = new THREE.Mesh(spokeGeo, revealStoneMat);
      spk.rotation.z = (s / 6) * Math.PI;
      roseOuterWheel.add(spk);
    }
    group.add(roseDrum, roseOuterWheel);

    // 替换后墙正面网格（严格复用原材质，不放入 tracker.mat 避免误释放）
    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 24));
    remapWallUv(wallGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    const wallMesh = new THREE.Mesh(wallGeo, found.backWall.material);
    wallMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    wallMesh.receiveShadow = true;
    group.add(wallMesh);
  }

  // 1b. 可逆拆分高墙水平石带 midStringcourse（避免横条拦腰穿过玫瑰彩窗顶部与 4 扇尖拱窗冠）
  if (found.midStringcourse) {
    hideTemporarily(found.midStringcourse);
    const spans = [
      [-17.9, -12.98],
      [-10.02, -7.28],
      [-4.32, -3.18],
      [3.18, 4.32],
      [7.28, 10.02],
      [12.98, 17.9],
    ];
    for (let i = 0; i < spans.length; i++) {
      const [x0, x1] = spans[i];
      const seg = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(x1 - x0, 0.24, 0.32)),
        found.midStringcourse.material
      );
      seg.position.set((x0 + x1) * 0.5, 9.55, -6.25);
      group.add(seg);
    }
  }

  // 1c. 彩绘玻璃与玫瑰彩窗可逆半透琉璃融合改造（既保留冰蓝彩绘纹样又清晰透显窗外圣殿神光）
  const translucentLancets = [];
  for (let i = 0; i < found.lancetPanes.length; i++) {
    const mat = found.lancetPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.32;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentLancets.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  let roseGlassMat = null;
  if (found.roseDisc && found.roseDisc.material) {
    const rMat = found.roseDisc.material;
    const prev = {
      transparent: rMat.transparent,
      opacity: rMat.opacity,
      depthWrite: rMat.depthWrite,
    };
    rMat.transparent = true;
    rMat.opacity = 0.38;
    rMat.depthWrite = false;
    rMat.needsUpdate = true;
    roseGlassMat = rMat;
    restorers.push(() => {
      rMat.transparent = prev.transparent;
      rMat.opacity = prev.opacity;
      rMat.depthWrite = prev.depthWrite;
      rMat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外圣洁蓝银远景全景弧幕 chapel_far.webp（全弧严格 z < backWallZ - 1.2 = -7.95）
  // ---------------------------------------------------------------------------
  // 几何校验：width=58, curveRadius=110 => thetaMax=0.2636 rad =>
  // 弧端前凸 deltaZ = (1 - cos(0.2636)) * 110 = 3.80m；弧心放 z = -14.2 =>
  // 弧端最前处 z = -10.40 < -7.95（余量 2.45m），零穿墙、零漏边；
  // height=22 居 y=3.0（覆盖 y∈[-8.0, +14.0]），令画幅圣光玫瑰窗（v≈0.72 → y≈7.8）与 3D 玫瑰彩窗精准同轴！
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/chapel_far.webp',
    fallbackType: 'cathedral',
    width: 58,
    height: 22,
    curveRadius: 110,
    fog: true,
    opacity: 1.0,
    tint: 0xf4f9ff,
    edgeFade: false,
    emissiveIntensity: 0.78,
    parallax: 0.09,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 3.0, -14.2);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 3. 窗外双层圣洁冰蓝极光/云霞微雾光幕 + 高空彩窗神光晕（均严格在 z < -7.95）
  // ---------------------------------------------------------------------------
  function createCelestialMistLayer({ zPos, width, height, baseOpacity, speed, freqX }) {
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0x93c5fd) },
        uColorB: { value: new THREE.Color(0xe0f2fe) },
        uOpacity: { value: baseOpacity },
        uLightning: { value: 0 },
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
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        uniform float uLightning;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          float n1 = noise(vec2(vUv.x * ${freqX.toFixed(1)} + uTime * ${speed.toFixed(3)}, vUv.y * 3.1));
          float n2 = noise(vec2(vUv.x * ${(freqX * 2.1).toFixed(1)} - uTime * ${(speed * 1.4).toFixed(3)}, vUv.y * 5.2 + 2.3));
          float veil = n1 * 0.62 + n2 * 0.38;
          // 柔和垂向云雾丝带与高空极光光缕
          float aurora = smoothstep(0.32, 0.88, vUv.y) * (0.5 + 0.5 * sin(vUv.x * 16.0 + veil * 4.2 + uTime * 0.45));
          float lowerMist = smoothstep(0.68, 0.06, vUv.y) * (0.55 + 0.45 * veil);
          float mask = clamp(lowerMist * 0.68 + aurora * 0.48, 0.0, 1.0);
          vec3 col = mix(uColorA, uColorB, clamp(aurora * 0.8 + veil * 0.35, 0.0, 1.0));
          col += vec3(0.86, 0.94, 1.0) * uLightning * 0.55;
          float alpha = mask * (uOpacity + uLightning * 0.16);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height)), mat);
    mesh.position.set(0, 5.8, zPos);
    group.add(mesh);
    return { mesh, mat, baseOpacity };
  }

  const mistLayers = [
    createCelestialMistLayer({ zPos: -11.6, width: 48, height: 18, baseOpacity: 0.16, speed: 0.055, freqX: 4.5 }),
    createCelestialMistLayer({ zPos: -8.9, width: 42, height: 15, baseOpacity: 0.13, speed: -0.075, freqX: 6.2 }),
  ];

  // 高空圣洁冰蓝光晕精灵（位于玫瑰窗与 4 扇高窗外侧 z = -8.25，柔和溢入堂内，零额外 PointLight）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const celestialHalos = [];
  const haloSpecs = [
    { x: 0.0, y: 7.05, z: -8.25, sx: 11.5, sy: 10.2, op: 0.42, col: 0xbae6fd, isRose: true },
    { x: -11.5, y: 5.5, z: -8.25, sx: 6.2, sy: 9.8, op: 0.28, col: 0x93c5fd, isRose: false },
    { x: -5.8, y: 5.5, z: -8.25, sx: 6.4, sy: 9.8, op: 0.30, col: 0xbae6fd, isRose: false },
    { x: 5.8, y: 5.5, z: -8.25, sx: 6.4, sy: 9.8, op: 0.30, col: 0xbae6fd, isRose: false },
    { x: 11.5, y: 5.5, z: -8.25, sx: 6.2, sy: 9.8, op: 0.28, col: 0x93c5fd, isRose: false },
  ];
  for (let i = 0; i < haloSpecs.length; i++) {
    const hs = haloSpecs[i];
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: hs.col,
      transparent: true,
      opacity: hs.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(hMat);
    sp.position.set(hs.x, hs.y, hs.z);
    sp.scale.set(hs.sx, hs.sy, 1);
    group.add(sp);
    celestialHalos.push({ mat: hMat, sprite: sp, baseOp: hs.op, sx: hs.sx, sy: hs.sy, isRose: hs.isRose, phase: i * 1.25 });
  }

  // ---------------------------------------------------------------------------
  // 4. R7 体积光尘：玫瑰窗与四扇高窗斜泻的冰蓝/淡金丁达尔圣尘柱 + 窗外远景星光微尘
  // ---------------------------------------------------------------------------
  const moteDensityScale = isSoftware ? 0.62 : 1.0;
  const moteGroups = [];

  // 4a. 玫瑰彩窗斜泻入圣坛与中殿的圣洁蓝金丁达尔光尘柱
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(76 * moteDensityScale),
    width: 4.4,
    height: 8.6,
    depth: 3.6,
    colors: [0xbae6fd, 0xe0f2fe, 0xffe9a8, 0x93c5fd, 0xfff8e6],
    size: 24,
    opacity: 0.72,
    speed: 0.26,
    seed: 107,
  });
  roseMotes.group.position.set(0.0, 4.15, -2.55);
  roseMotes.group.rotation.set(0.50, 0, -0.04);
  group.add(roseMotes.group);
  moteGroups.push({ handle: roseMotes, baseOp: 0.72, kind: 'interior' });

  // 4b. 四扇哥特尖拱彩窗斜泻入堂的冰蓝/淡金体积光尘柱
  for (let i = 0; i < LANCET_WINDOWS.length; i++) {
    const lw = LANCET_WINDOWS[i];
    const colors = lw.theme === 'frost'
      ? [0xbae6fd, 0xe0f2fe, 0x7dd3fc, 0xfff3cc]
      : [0x93c5fd, 0xc7d2fe, 0xffe8a8, 0xe0f2fe];
    const bm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(44 * moteDensityScale),
      width: 2.55,
      height: 7.4,
      depth: 2.8,
      colors,
      size: 20,
      opacity: 0.64,
      speed: 0.24,
      seed: 211 + i * 37,
    });
    bm.group.position.set(lw.x + Math.sin(lw.az) * 1.45, 3.65, -3.15);
    bm.group.rotation.set(0.48, 0, lw.az);
    group.add(bm.group);
    moteGroups.push({ handle: bm, baseOp: 0.64, kind: 'interior' });
  }

  // 4c. 窗外远景高空神圣星尘漂浮层（z = -9.9，透过玫瑰窗与四扇彩窗清晰可见）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(96 * moteDensityScale),
    width: 34,
    height: 11.5,
    depth: 3.2,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff5d6, 0xc7d2fe],
    size: 26,
    opacity: 0.70,
    speed: 0.17,
    seed: 409,
  });
  extStarMotes.group.position.set(0, 6.2, -9.9);
  group.add(extStarMotes.group);
  moteGroups.push({ handle: extStarMotes, baseOp: 0.70, kind: 'exterior' });

  // ---------------------------------------------------------------------------
  // 5. 零 GC 帧更新
  // ---------------------------------------------------------------------------
  const colMistDawnA = new THREE.Color(0x93c5fd);
  const colMistDawnB = new THREE.Color(0xf0f9ff);
  const colMistDuskA = new THREE.Color(0x96b4ec);
  const colMistDuskB = new THREE.Color(0xffe1c2);
  const colMistNightA = new THREE.Color(0x3b76c8);
  const colMistNightB = new THREE.Color(0x93c5fd);

  const colHaloIce = new THREE.Color(0xbae6fd);
  const colHaloDusk = new THREE.Color(0xffdba8);
  const colHaloNight = new THREE.Color(0x7dd3fc);

  const colBackdropEmDawn = new THREE.Color(0xdbeeff);
  const colBackdropEmDusk = new THREE.Color(0xe6e0f8);
  const colBackdropEmNight = new THREE.Color(0x7cb8ff);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新窗外圣洁远景弧幕与视差
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpColA.copy(colBackdropEmDawn);
      if (dusk > 0.01) tmpColA.lerp(colBackdropEmDusk, dusk * 0.55);
      if (night > 0.01) tmpColA.lerp(colBackdropEmNight, night * 0.72);
      backdrop.material.emissive.copy(tmpColA);
      backdrop.material.emissiveIntensity =
        0.68 + sun * 0.28 + dusk * 0.24 + night * 0.26 + lightning * 0.60;
    }

    // 5b. 彩窗半透融合度随昼夜微调（保持琉璃纹样与窗外蓝银圣殿全景清晰融合）
    const lancetOp = 0.30 + sun * 0.05 + dusk * 0.04 - night * 0.03;
    for (let i = 0; i < translucentLancets.length; i++) {
      translucentLancets[i].opacity = lancetOp;
    }
    if (roseGlassMat) {
      roseGlassMat.opacity = 0.36 + sun * 0.05 + dusk * 0.04 - night * 0.03;
    }

    // 5c. 窗外双层极光/云霞神光雾幕
    tmpColA.copy(colMistDawnA);
    tmpColB.copy(colMistDawnB);
    if (dusk > 0.01) {
      tmpColA.lerp(colMistDuskA, dusk * 0.65);
      tmpColB.lerp(colMistDuskB, dusk * 0.52);
    }
    if (night > 0.01) {
      tmpColA.lerp(colMistNightA, night * 0.78);
      tmpColB.lerp(colMistNightB, night * 0.70);
    }
    for (let i = 0; i < mistLayers.length; i++) {
      const ml = mistLayers[i];
      ml.mat.uniforms.uTime.value = elapsed;
      ml.mat.uniforms.uColorA.value.copy(tmpColA);
      ml.mat.uniforms.uColorB.value.copy(tmpColB);
      ml.mat.uniforms.uOpacity.value = ml.baseOpacity + fog * 0.16 + dusk * 0.05 + night * 0.08;
      ml.mat.uniforms.uLightning.value = lightning;
    }

    // 5d. 高空彩窗冰蓝神光晕柔和呼吸
    tmpColA.copy(colHaloIce);
    if (dusk > 0.01) tmpColA.lerp(colHaloDusk, dusk * 0.32);
    if (night > 0.01) tmpColA.lerp(colHaloNight, night * 0.55);
    const haloBoost = 0.78 + sun * 0.28 + dusk * 0.26 + night * 0.22 + lightning * 0.55;
    for (let i = 0; i < celestialHalos.length; i++) {
      const ch = celestialHalos[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 1.45 + ch.phase);
      ch.mat.color.copy(tmpColA);
      ch.mat.opacity = Math.min(0.82, ch.baseOp * haloBoost * breathe);
      const sc = 0.97 + 0.04 * Math.sin(elapsed * 1.1 + ch.phase);
      ch.sprite.scale.set(ch.sx * sc, ch.sy * sc, 1);
    }

    // 5e. 室内外体积光尘更新
    for (let i = 0; i < moteGroups.length; i++) {
      const mg = moteGroups[i];
      mg.handle.update(safeDt, elapsed, e);
      if (mg.kind === 'exterior' && mg.handle.material && mg.handle.material.uniforms && mg.handle.material.uniforms.uOpacity) {
        const extBoost = 0.76 + night * 0.36 + dusk * 0.24 + sun * 0.14;
        mg.handle.material.uniforms.uOpacity.value = Math.min(0.92, mg.baseOp * extBoost);
      }
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
 * js/world3d/layers/chapel/near.js
 * 冰蓝彩窗小礼拜堂（chapel）近景框景、中景建筑解积木化与地坪扎根层
 *
 * 严格零外部模块引入约束：仅导出 enhanceNear(THREE, ctx, built)，资源全归 H.createTracker() 托管。
 * 核心层次：
 * 1. R2 前景电影级哥特框景（严格 z = 4.55 > walkBounds.maxZ + 0.5，中央 11.4m 净空确保四机位零遮挡）：
 *    五跨连续斜角哥特尖拱廊 + 皇家蓝银霜刺绣圣仪垂幡/束腰帷幕 + 拱沿冰晶垂饰，吃足移轴景深虚化。
 * 2. R3 中景建筑解积木化与 PBR 浮雕精修（worldTex.bumps.marble / ashlar / walnut）：
 *    四扇高窗斜角尖拱石框与四叶草窗肋 + 圣坛大尖拱框与玫瑰窗石瓣环 + 束柱大理石柱础/柱头 +
 *    高墙齿饰檐口 + 三级雪瓷祭坛石阶镶金压边 + 管风琴胡桃木阁哥特浮雕 + 4 面墙旗可逆立体布艺替换。
 * 3. R4 地坪微镜倒影、圣道毯压毯金铜五金与全场景柱脚/长椅/祭坛/管风琴/烛台接触阴影全覆盖。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_near';

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prev = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prev; });
  }

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16.5,
    maxX: 16.5,
    minZ: -2.2,
    maxZ: 2.8,
  };
  // 严格置于可行走区前缘外侧（z = 4.55 > walkBounds.maxZ + 0.5 = 3.3），与既有前排束柱精确共面
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.75, 4.55);

  // 安全克隆共享 PBR 纹理以配置独立 repeat，绝不污染 worldTex 全局缓存
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const bumps = (worldTex && worldTex.bumps) || {};
  const roughs = (worldTex && worldTex.roughness) || {};

  // =========================================================================
  // 共享 PBR 微浮雕材质库（仅用允许的 marble / ashlar / walnut / iron 键）
  // =========================================================================
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3ecf7,
      bumpMap: bumps.ashlar || null,
      bumpScale: 0.032,
      roughnessMap: roughs.ashlar || null,
      roughness: 0.62,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2e0f0,
      bumpMap: bumps.ashlar || null,
      bumpScale: 0.036,
      roughnessMap: roughs.ashlar || null,
      roughness: 0.56,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f5,
      bumpMap: cloneRepeatMap(bumps.ashlar, 14, 1),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(roughs.ashlar, 14, 1),
      roughness: 0.60,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      bumpMap: bumps.marble || null,
      bumpScale: 0.022,
      roughnessMap: roughs.marble || null,
      roughness: 0.26,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      bumpMap: bumps.marble || null,
      bumpScale: 0.026,
      roughnessMap: roughs.marble || null,
      roughness: 0.34,
      metalness: 0.07,
    })),
    walnutRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2e1d,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.028,
      roughnessMap: roughs.walnut || null,
      roughness: 0.58,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x351f13,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.024,
      roughnessMap: roughs.walnut || null,
      roughness: 0.62,
      metalness: 0.08,
    })),
    royalCeramic: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      roughness: 0.22,
      metalness: 0.14,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xead086,
      roughness: 0.24,
      metalness: 0.88,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4aa52,
      roughness: 0.28,
      metalness: 0.86,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x866332,
      roughness: 0.38,
      metalness: 0.82,
    })),
    iceSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.20,
      metalness: 0.88,
    })),
    crystalPendant: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf4ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.38,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
  };

  // 收集全部布艺句柄用于柔和微风动画
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0f182a } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级哥特框景（z = 4.55，中央净宽 11.4m 确保 hero/near/props/far 零遮挡）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'chapel_near_foreground_framing';
  group.add(fgGroup);

  // 五跨连续斜角哥特尖拱廊：中央主跨（±5.70 净空）+ 左右细长尖拱侧廊 + 外翼大跨（承接既有 ±8.65 / ±14.6 束柱）
  const frontArchSpecs = [
    { x: -11.625, width: 4.65, height: 9.95, frameWidth: 0.44, depth: 0.48, springRatio: 0.64, tracery: false, bases: false, shadow: false },
    { x: -7.26, width: 1.48, height: 9.95, frameWidth: 0.34, depth: 0.46, springRatio: 0.65, tracery: true, bases: true, shadow: true },
    { x: 0.0, width: 11.4, height: 10.1, frameWidth: 0.56, depth: 0.54, springRatio: 0.64, tracery: false, bases: true, shadow: true },
    { x: 7.26, width: 1.48, height: 9.95, frameWidth: 0.34, depth: 0.46, springRatio: 0.65, tracery: true, bases: true, shadow: true },
    { x: 11.625, width: 4.65, height: 9.95, frameWidth: 0.44, depth: 0.48, springRatio: 0.64, tracery: false, bases: false, shadow: false },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: spec.height,
      frameWidth: spec.frameWidth,
      depth: spec.depth,
      springRatio: spec.springRatio,
      color: 0xe0eaf7,
      accentColor: 0xe6c776,
      tracery: spec.tracery,
      pillarBases: spec.bases,
      withShadow: spec.shadow,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景双联主柱接缝（±6.20）补建雪瓷大理石半圆线脚、鎏金盾徽与拱肩冰晶浮雕
  const fgSeamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.22, 6.22, 0.72));
  const fgSeamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.26, 0.84));
  const fgSeamCapGeo = tracker.geo(new THREE.BoxGeometry(1.38, 0.28, 0.84));
  const fgSeamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.075, 0.88));
  const fgBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));

  [-6.20, 6.20].forEach((px) => {
    const shaft = new THREE.Mesh(fgSeamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 3.11, frontArchZ);
    const base = new THREE.Mesh(fgSeamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.13, frontArchZ);
    const cap = new THREE.Mesh(fgSeamCapGeo, mats.ashlarTrim);
    cap.position.set(px, 6.32, frontArchZ);
    const gold = new THREE.Mesh(fgSeamGoldGeo, mats.champagneGold);
    gold.position.set(px, 6.48, frontArchZ);
    const boss = new THREE.Mesh(fgBossGeo, mats.iceSilver);
    boss.scale.set(0.82, 1.35, 0.45);
    boss.position.set(px, 8.75, frontArchZ + 0.34);
    fgGroup.add(shaft, base, cap, gold, boss);
  });

  // 前景连续拱肩檐口横梁（y = 9.95..10.52，严丝合缝衔入拱顶肋拱下方，绝不穿出穹顶天棚）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(30.8, 0.48, 0.64)), mats.ashlarFrieze);
  fgFrieze.position.set(0, 10.22, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.0, 0.075, 0.70)), mats.champagneGold);
  fgGoldLine.position.set(0, 9.96, frontArchZ);
  const fgTopCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.2, 0.16, 0.78)), mats.ashlarTrim);
  fgTopCornice.position.set(0, 10.50, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgTopCornice);

  // 前景皇家蓝银霜刺绣圣仪束腰帷幕（内缘 ±5.01，完整留出 10m 中央圣坛与四机位视野）
  const fgCurtainZ = frontArchZ - 0.46; // 4.09，远大于 walkBounds.maxZ(2.8)
  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.024, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.044, 0.22, 8));

  [
    { x: -5.48, side: -1, phase: 0.5 },
    { x: 5.48, side: 1, phase: 2.1 },
    { x: -9.45, side: -1, phase: 3.4 },
    { x: 9.45, side: 1, phase: 4.8 },
  ].forEach((cc) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.94,
      height: 5.85,
      primaryColor: '#133e99',
      accentColor: '#dceeff',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.16, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.65);

    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.18, 0.56, 1.0);
    tieRing.position.set(cc.x, 2.38, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.32, 2.38, fgCurtainZ + 0.06);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.32, 2.18, fgCurtainZ + 0.06);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  });

  // 前景高柱圣仪垂幡（皇家蓝银霜雪晶/盾徽刺绣，挂于 ±6.20 与 ±8.65 高处，丝毫不遮挡中轴）
  [
    { x: -6.20, y: 7.45, z: frontArchZ - 0.52, emblem: 'crystal', phase: 0.8 },
    { x: 6.20, y: 7.45, z: frontArchZ - 0.52, emblem: 'crystal', phase: 1.9 },
    { x: -8.65, y: 7.35, z: frontArchZ - 0.62, emblem: 'crest', phase: 2.8 },
    { x: 8.65, y: 7.35, z: frontArchZ - 0.62, emblem: 'crest', phase: 4.1 },
  ].forEach((fb) => {
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.72,
      height: 2.15,
      primaryColor: '#1658eb',
      accentColor: '#e2efff',
      emblem: fb.emblem,
      pleats: 3,
      foldDepth: 0.065,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    banner.position.set(fb.x, fb.y, fb.z);
    fgGroup.add(banner);
    registerFabric(banner, fb.phase, 0.58);
  });

  // 前景中央拱券左右上沿悬垂冰晶棱镜吊饰（点缀左上/右上移轴景深角，绝不入中央视野）
  const fgPendants = [];
  const pChainGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 6));
  const pPrismGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const pRingGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.014, 6, 16));
  [
    { x: -4.75, y: 7.65, len: 0.78, phase: 0.3 },
    { x: -3.85, y: 8.32, len: 0.62, phase: 1.4 },
    { x: 3.85, y: 8.32, len: 0.62, phase: 2.6 },
    { x: 4.75, y: 7.65, len: 0.78, phase: 3.8 },
  ].forEach((pd) => {
    const pg = new THREE.Group();
    pg.position.set(pd.x, pd.y, frontArchZ - 0.28);
    const chain = new THREE.Mesh(pChainGeo, mats.iceSilver);
    chain.scale.y = pd.len / 0.72;
    chain.position.y = pd.len * 0.5;
    const ring = new THREE.Mesh(pRingGeo, mats.champagneGold);
    ring.rotation.x = Math.PI * 0.5;
    const prism = new THREE.Mesh(pPrismGeo, mats.crystalPendant);
    prism.scale.set(0.76, 1.95, 0.76);
    prism.position.y = -0.22;
    pg.add(chain, ring, prism);
    fgGroup.add(pg);
    fgPendants.push({ group: pg, phase: pd.phase });
  });

  // =========================================================================
  // 2. R3 中景礼拜堂立面解积木化（斜角哥特拱框 + PBR 浮雕束柱/阶梯/护墙/管风琴阁）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'chapel_near_midground_facade';
  group.add(midGroup);

  // 2a. 四扇后墙哥特彩窗增设精致斜角尖拱石框与四叶草窗肋（z = -5.94，立体包覆彩璃）
  [-11.5, -5.8, 5.8, 11.5].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.74,
      height: 8.48,
      frameWidth: 0.22,
      depth: 0.24,
      springRatio: 0.72,
      color: 0xe2ecf8,
      accentColor: 0xe6c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.38, -5.94);
    midGroup.add(winArch);

    // 雕花雪瓷窗台滴水线与鎏金托条
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.48, 0.14, 0.42)), mats.marblePlinth);
    sill.position.set(wx, 1.32, -5.96);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.56, 0.042, 0.46)), mats.champagneGold);
    sillGold.position.set(wx, 1.24, -5.94);
    midGroup.add(sill, sillGold);
  });

  // 2b. 中央圣坛后墙大尖拱框与玫瑰彩窗外圈十二叶石雕饰环
  const sanctuaryGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 6.52,
    height: 10.12,
    frameWidth: 0.34,
    depth: 0.36,
    springRatio: 0.64,
    color: 0xe6effa,
    accentColor: 0xe8c978,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  sanctuaryGothicArch.position.set(0, 0.66, -5.82);
  midGroup.add(sanctuaryGothicArch);

  const roseCuspGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.048, 8, 16));
  const roseOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.26, 0.085, 10, 40)), mats.ashlarRelief);
  roseOuterRing.position.set(0, 6.95, -5.92);
  midGroup.add(roseOuterRing);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cusp = new THREE.Mesh(roseCuspGeo, mats.ashlarTrim);
    cusp.position.set(Math.cos(a) * 3.12, 6.95 + Math.sin(a) * 3.12, -5.93);
    midGroup.add(cusp);
  }

  // 2c. 后墙东西两端盲拱间增补斜角哥特盲窗石肋（x = ±16.05，打破左右端面空白平板感）
  [-16.05, 16.05].forEach((bx) => {
    const blindArch = H.createExtrudedGothicArch(tracker, {
      width: 1.66,
      height: 6.75,
      frameWidth: 0.18,
      depth: 0.14,
      springRatio: 0.68,
      color: 0xd6e2f1,
      accentColor: 0xdfb968,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    blindArch.position.set(bx, 1.38, -6.22);
    midGroup.add(blindArch);
  });

  // 2d. 高墙石带下沿哥特石雕齿饰（ashlar PBR 浮雕 InstancedMesh，精准避开 5 处彩窗洞口）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentilXs = [];
    for (let dx = -17.4; dx <= 17.41; dx += 0.56) {
      if (Math.abs(dx) < 3.45) continue;
      if (Math.abs(Math.abs(dx) - 5.8) < 1.65) continue;
      if (Math.abs(Math.abs(dx) - 11.5) < 1.65) continue;
      dentilXs.push(dx);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, dentilXs.length);
    const dDummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dDummy.position.set(dentilXs[i], 9.35, -6.12);
      dDummy.updateMatrix();
      dentilInst.setMatrixAt(i, dDummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2e. 全部 10 根哥特束柱（6 后 + 4 前）强化大理石柱础线脚、鎏金柱头箍环与拱肩石托
  const pierCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.76, 0.84, 0.14, 8));
  const pierCapFriezeGeo = tracker.geo(new THREE.CylinderGeometry(0.74, 0.64, 0.16, 8));
  const pierCapGoldGeo = tracker.geo(new THREE.TorusGeometry(0.68, 0.036, 8, 16));
  pierCapGoldGeo.rotateX(Math.PI * 0.5);

  const allPierCoords = [
    [-14.6, -5.55], [-8.65, -5.55], [-3.25, -5.55], [3.25, -5.55], [8.65, -5.55], [14.6, -5.55],
    [-14.6, 4.55], [-8.65, 4.55], [8.65, 4.55], [14.6, 4.55],
  ];
  for (let i = 0; i < allPierCoords.length; i++) {
    const [px, pz] = allPierCoords[i];
    const collar = new THREE.Mesh(pierCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.07, pz);
    const capFrieze = new THREE.Mesh(pierCapFriezeGeo, mats.ashlarRelief);
    capFrieze.position.set(px, 9.72, pz);
    const capRing = new THREE.Mesh(pierCapGoldGeo, mats.champagneGold);
    capRing.position.set(px, 9.58, pz);
    midGroup.add(collar, capFrieze, capRing);
  }

  // 2f. 后墙深胡桃木护墙板 PBR 木雕嵌框（避开中央圣坛基座 x∈[-3.6, +3.6]）
  const dadoPanelXs = [-16.05, -13.0, -10.1, -7.2, -4.5, 4.5, 7.2, 10.1, 13.0, 16.05];
  const dadoOuterGeo = tracker.geo(new THREE.BoxGeometry(1.72, 0.86, 0.048));
  const dadoInnerGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.66, 0.062));
  const dadoStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < dadoPanelXs.length; i++) {
    const dx = dadoPanelXs[i];
    const outer = new THREE.Mesh(dadoOuterGeo, mats.walnutDark);
    outer.position.set(dx, 0.66, -6.16);
    const inner = new THREE.Mesh(dadoInnerGeo, mats.walnutRelief);
    inner.position.set(dx, 0.66, -6.15);
    midGroup.add(outer, inner);
    [-0.62, 0.62].forEach((ox) => {
      const stud = new THREE.Mesh(dadoStudGeo, mats.champagneGold);
      stud.position.set(dx + ox, 0.66, -6.112);
      midGroup.add(stud);
    });
  }

  // 2g. 三级雪瓷祭坛石阶 PBR 大理石镶边、皇家蓝陶瓷嵌带与香槟金转角压条
  const altarStepGroup = new THREE.Group();
  altarStepGroup.position.set(0, 0, -4.25);
  const tierDefs = [
    { w: 6.8, d: 3.1, yTop: 0.22, z: 0.35 },
    { w: 5.8, d: 2.55, yTop: 0.44, z: 0.12 },
    { w: 4.8, d: 2.0, yTop: 0.66, z: -0.10 },
  ];
  for (let i = 0; i < tierDefs.length; i++) {
    const td = tierDefs[i];
    const frontZ = td.z + td.d * 0.5 + 0.014;
    // 抛光雪瓷斜角踏沿与皇家蓝饰带
    const riserMarble = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(td.w + 0.06, 0.17, 0.032)), mats.marbleRelief);
    riserMarble.position.set(0, td.yTop - 0.11, frontZ);
    const blueStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(td.w - 0.18, 0.042, 0.038)), mats.royalCeramic);
    blueStrip.position.set(0, td.yTop - 0.11, frontZ + 0.004);
    altarStepGroup.add(riserMarble, blueStrip);
    // 左右两端香槟金折角护边与侧面收边金条
    for (const side of [-1, 1]) {
      const cornerCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.22, 0.11)), mats.champagneGold);
      cornerCap.position.set(side * (td.w * 0.5 + 0.01), td.yTop - 0.11, frontZ);
      const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.038, td.d + 0.04)), mats.champagneGold);
      sideGold.position.set(side * (td.w * 0.5 + 0.015), td.yTop - 0.015, td.z);
      altarStepGroup.add(cornerCap, sideGold);
    }
  }
  midGroup.add(altarStepGroup);

  // 2h. 黄铜管风琴胡桃木阁哥特浮雕框线、鎏金玫瑰花结与声学顶冠
  const organReliefGroup = new THREE.Group();
  organReliefGroup.position.set(11.5, 0, -4.15);
  organReliefGroup.rotation.y = -0.34;
  const organPanelGeo = tracker.geo(new THREE.BoxGeometry(1.18, 1.95, 0.055));
  const organRosetteGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.022, 6, 14));
  [-1.68, 1.68].forEach((ox) => {
    const pan = new THREE.Mesh(organPanelGeo, mats.walnutRelief);
    pan.position.set(ox, 1.76, 0.855);
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.024, 6, 16, Math.PI)), mats.champagneGold);
    archTrim.position.set(ox, 2.24, 0.89);
    const ros = new THREE.Mesh(organRosetteGeo, mats.gildedBrass);
    ros.position.set(ox, 1.72, 0.89);
    organReliefGroup.add(pan, archTrim, ros);
  });
  const organPediment = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), mats.champagneGold);
  organPediment.scale.set(0.85, 1.65, 0.55);
  organPediment.position.set(0, 10.65, 0.32);
  organReliefGroup.add(organPediment);
  midGroup.add(organReliefGroup);

  // 2i. 可逆升级原场景 4 面平面垂旗（PlaneGeometry(1.22, 3.65) -> 立体褶皱威斯特利亚蓝银圣仪垂旗）
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpP = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpP);
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 1.22) < 0.08 &&
        Math.abs((p.height || 0) - 3.65) < 0.08 &&
        Math.abs(tmpP.z - (-4.94)) < 0.25
      ) {
        hideTemporarily(obj);
      }
    });
  }
  [-14.6, -8.65, 8.65, 14.6].forEach((bx, idx) => {
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 1.22,
      height: 3.62,
      primaryColor: '#1658eb',
      accentColor: idx === 1 || idx === 2 ? '#e2f0ff' : '#e8c776',
      emblem: idx === 1 || idx === 2 ? 'crystal' : 'crest',
      pleats: 4,
      foldDepth: 0.085,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: false, // 沿用 chapel.js 既有鎏金横杆
      anchor: 'center',
    });
    banner.position.set(bx, 5.82, -4.92);
    midGroup.add(banner);
    registerFabric(banner, idx * 1.35 + 0.4, 0.52);
  });

  // =========================================================================
  // 3. R4 大理石中殿镜面微光反射、圣道毯压毯金铜五金与全场景接触阴影扎根
  // =========================================================================
  const mirrorHandles = [];
  // 3a. 克制高雅的雪瓷镜面微光倒影（中央玫瑰圣光反射晕 + 西圣水盆畔微澜 + 东花园门廊露水微光）
  const mirrorSpecs = [
    { x: 0.0, z: 0.42, rx: 2.35, rz: 1.45, color: 0xb8d8fa, opacity: 0.20, ripples: false, seed: 11 },
    { x: -12.2, z: -2.55, rx: 0.78, rz: 0.68, color: 0x93c5fd, opacity: 0.30, ripples: false, seed: 23 },
    { x: 15.35, z: 0.40, rx: 1.15, rz: 0.85, color: 0xaad2f5, opacity: 0.26, ripples: true, seed: 37 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      seed: ms.seed,
      ripples: ms.ripples,
      alwaysRipple: false,
      y: 0.011,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    mirrorHandles.push(m);
  }

  // 3b. 红蓝圣道毯压毯金铜杆、青铜地锚与车制橡果尾饰（总高 <= 0.055m，绝不绊脚挡路）
  const rodGroup = new THREE.Group();
  rodGroup.name = 'chapel_near_carpet_brass_rods';
  group.add(rodGroup);

  const mainRodXs = [-15.2, -13.1, -11.0, -8.9, -6.8, -4.7, -2.6, 0.0, 2.6, 4.7, 6.8, 8.9, 11.0, 13.1, 15.2];
  const altarRodZs = [-3.25, -2.35, -1.45, -0.55];

  const mainBarGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 2.52, 10));
  mainBarGeo.rotateX(Math.PI * 0.5);
  const altarBarGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 3.36, 10));
  altarBarGeo.rotateZ(Math.PI * 0.5);
  const bracketGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.024, 0.12));
  const eyeGeo = tracker.geo(new THREE.TorusGeometry(0.029, 0.009, 6, 12));
  const finialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.015),
    new THREE.Vector2(0.036, 0.038),
    new THREE.Vector2(0.028, 0.068),
    new THREE.Vector2(0.012, 0.095),
    new THREE.Vector2(0.002, 0.112),
  ], 10));

  const mainBarInst = new THREE.InstancedMesh(mainBarGeo, mats.gildedBrass, mainRodXs.length);
  const altarBarInst = new THREE.InstancedMesh(altarBarGeo, mats.gildedBrass, altarRodZs.length);
  const totalEnds = (mainRodXs.length + altarRodZs.length) * 2;
  const bracketInst = new THREE.InstancedMesh(bracketGeo, mats.antiqueBronze, totalEnds);
  const eyeInst = new THREE.InstancedMesh(eyeGeo, mats.champagneGold, totalEnds);
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, totalEnds);

  const dummy = new THREE.Object3D();
  let eIdx = 0;

  for (let i = 0; i < mainRodXs.length; i++) {
    const rx = mainRodXs[i];
    dummy.position.set(rx, 0.033, 0.40);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mainBarInst.setMatrixAt(i, dummy.matrix);

    [-0.84, 1.64].forEach((cz, si) => {
      const sign = si === 0 ? -1 : 1;
      dummy.position.set(rx, 0.013, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bracketInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(rx, 0.034, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      eyeInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(rx, 0.033, cz + sign * 0.055);
      dummy.rotation.set(sign * Math.PI * 0.5, 0, 0);
      dummy.updateMatrix();
      finialInst.setMatrixAt(eIdx, dummy.matrix);
      eIdx++;
    });
  }

  for (let i = 0; i < altarRodZs.length; i++) {
    const rz = altarRodZs[i];
    dummy.position.set(0, 0.036, rz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    altarBarInst.setMatrixAt(i, dummy.matrix);

    [-1.66, 1.66].forEach((cx, si) => {
      const sign = si === 0 ? -1 : 1;
      dummy.position.set(cx, 0.014, rz);
      dummy.rotation.set(0, Math.PI * 0.5, 0);
      dummy.updateMatrix();
      bracketInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(cx, 0.036, rz);
      dummy.rotation.set(0, Math.PI * 0.5, 0);
      dummy.updateMatrix();
      eyeInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(cx + sign * 0.055, 0.036, rz);
      dummy.rotation.set(0, 0, -sign * Math.PI * 0.5);
      dummy.updateMatrix();
      finialInst.setMatrixAt(eIdx, dummy.matrix);
      eIdx++;
    });
  }

  mainBarInst.instanceMatrix.needsUpdate = true;
  altarBarInst.instanceMatrix.needsUpdate = true;
  bracketInst.instanceMatrix.needsUpdate = true;
  eyeInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  rodGroup.add(mainBarInst, altarBarInst, bracketInst, eyeInst, finialInst);

  // 3c. 全场景接触阴影扎根（彻底消除柱脚/长椅/祭坛/管风琴/烛台/圣水盆漂浮感）
  // 全部 10 根前后哥特束柱
  for (let i = 0; i < allPierCoords.length; i++) {
    const [px, pz] = allPierCoords[i];
    addContactShadow(px, pz, 2.05, 2.05, 0.46, { shape: 'oval', y: 0.009 });
  }
  // 前景双联主拱柱与低矮雕花石栏
  [-6.20, 6.20].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.85, 1.25, 0.44, { shape: 'rect', y: 0.009 });
  });
  [-11.6, 11.6].forEach((fx) => {
    addContactShadow(fx, 4.35, 6.05, 0.82, 0.38, { shape: 'rect', y: 0.009 });
  });

  // 4 排核桃木祈祷长椅（外圈柔和接地影 + 侧板咬地深影）
  [
    { x: -6.4, z: -3.55, len: 4.9 },
    { x: -6.4, z: -2.42, len: 4.9 },
    { x: 6.1, z: -3.55, len: 4.5 },
    { x: 6.1, z: -2.42, len: 4.5 },
  ].forEach((pew) => {
    addContactShadow(pew.x, pew.z - 0.06, pew.len + 0.55, 1.32, 0.46, { shape: 'rect', y: 0.009 });
  });

  // 水晶祭坛三级基座、祭坛主台、左右多叉烛台、百烛祈愿架与两侧供瓶
  addContactShadow(0, -3.90, 7.45, 3.65, 0.48, { shape: 'rect', y: 0.008 });
  addContactShadow(0, -4.47, 3.92, 1.72, 0.42, { shape: 'rect', y: 0.668 });
  [-2.18, 2.18].forEach((cx) => {
    addContactShadow(cx, -4.50, 0.78, 0.78, 0.40, { shape: 'oval', y: 0.668 });
  });
  [-1.58, 1.58].forEach((vx) => {
    addContactShadow(vx, -2.93, 2.65, 0.88, 0.42, { shape: 'rect', y: 0.228, rotY: vx < 0 ? 0.18 : -0.18 });
  });
  [-3.85, 3.85].forEach((vx) => {
    addContactShadow(vx, -4.75, 0.96, 0.96, 0.44, { shape: 'oval', y: 0.009 });
  });

  // 巨型黄铜管风琴底座与红绒琴凳（与 -0.34 偏角精确对齐）
  addContactShadow(11.5, -4.15, 6.25, 3.05, 0.48, { shape: 'rect', y: 0.009, rotY: -0.34 });
  addContactShadow(10.83, -2.25, 1.98, 0.88, 0.42, { shape: 'rect', y: 0.009, rotY: -0.34 });

  // 西侧圣水盆与东西双侧哥特门廊柱脚
  addContactShadow(-12.2, -2.55, 1.24, 1.24, 0.45, { shape: 'oval', y: 0.009 });
  [-16.95, 16.95].forEach((dx) => {
    [-1.15, 1.95].forEach((dz) => {
      addContactShadow(dx, dz, 1.28, 0.96, 0.42, { shape: 'rect', y: 0.009 });
    });
  });

  // 主长毯两侧与后墙护墙板踢脚线柔和咬地影带
  for (let i = 0; i < 6; i++) {
    const sx = -13.0 + i * 5.2;
    addContactShadow(sx, -0.84, 5.6, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, 1.64, 5.6, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, -6.12, 5.8, 0.42, 0.30, { shape: 'rect', y: 0.007 });
  }

  // =========================================================================
  // 帧更新（零每帧 GC：室内气流帷幕垂幡轻摆 + 拱沿冰晶吊饰微摇 + 微镜水波）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;
    const n = swayingFabrics.length;
    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    for (let i = 0; i < fgPendants.length; i++) {
      const pd = fgPendants[i];
      pd.group.rotation.z = Math.sin(elapsed * 0.95 + pd.phase) * (0.02 + rawWind * 0.03);
      pd.group.rotation.y = elapsed * 0.35 + pd.phase;
    }

    for (let i = 0; i < mirrorHandles.length; i++) {
      mirrorHandles[i].update(elapsed, env);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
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
 * js/world3d/layers/chapel/props.js
 * 冰蓝彩窗小礼拜堂（chapel）英雄级礼仪细景、植物花艺、动态烛雾与原著微交互层
 *
 * 严格零外部模块引入约束：仅导出 enhanceProps(THREE, ctx, built)，资源全归 H.createTracker() 托管。
 * 预算铁律：全三层合计新增 PointLight <= 2（本层仅在 !isSoftware 时于圣坛双侧礼仪烛柱配置 2 盏，isSoftware 下为 0）。
 * 色彩协调：雪瓷冰白 + 皇家蓝 + 冰青银辉 + 香槟暖金，零荧光粉叶团。
 */

const PRAYERBOOK_NOTES = [
  '翻开烫银封面的《维斯特利亚圣霜祷文》，扉页上以银青墨水工整誊着先祖祝词：“愿霜雪止于北境，愿灯火常驻檐下。”读到最后一行，倒觉得历代公爵的心愿都挺朴实。',
  '书页间夹着一枚压平的干枯白玫瑰书签，页脚还留着年幼时歪歪扭扭的铅笔小字：“希望明天的宫廷礼仪课因为下雪取消，改在暖炉旁喝热可可。”',
  '指腹轻抚书脊上的冰晶纹章，羊皮纸残存的淡雅冷香与微弱水元素轻轻荡开——比起祈求显赫功业，还是祝愿家人平安、午后红茶常暖更合心意。',
];

const HOLY_FONT_NOTES = [
  '指尖轻触微凉的圣水，雪瓷钵面随即漾开一圈淡银涟漪。清冽的水元素顺着腕脉漫开，把方才在画廊里积攒的那点倦意涤得干干净净。',
  '钵心静得像一面冰蓝小镜，倒映着穹顶垂落的烛火与玫瑰彩窗的碎光。微微拨动水面，浮在中央的那朵冰晶白莲便慢悠悠地转了半圈。',
  '礼拜堂的圣水里融了北境雪泉与宁神魔纹，触手沁凉却不刺骨——要是盛夏能借一捧去冰镇果茶，大概会被神父兼礼拜堂管事念叨一整周吧。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_props';

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prev = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prev; });
  }

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const bumps = (worldTex && worldTex.bumps) || {};
  const roughs = (worldTex && worldTex.roughness) || {};

  // =========================================================================
  // 共享程序化雪瓷钴青纹饰贴图（带无 DOM 防护，Node 环境安全降级）
  // =========================================================================
  function makeSacredPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f9fcff');
    bg.addColorStop(0.5, '#eef5fd');
    bg.addColorStop(1.0, '#dae8f8');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 皇家蓝与香槟金圣礼纹带
    g.fillStyle = '#1658eb';
    g.fillRect(0, 14, 256, 9);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e5c16b';
    g.fillRect(0, 25, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 八瓣冰莲与雪晶连纹
    g.strokeStyle = '#1d4fc4';
    g.lineWidth = 2.0;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 128;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.74)' : 'rgba(96,165,250,0.52)';
        g.beginPath();
        g.ellipse(0, -18, 4.2, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 4.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    // 菱格星纹边饰
    g.strokeStyle = 'rgba(22,88,235,0.42)';
    g.lineWidth = 1.5;
    for (let x = 8; x < 256; x += 16) {
      g.beginPath();
      g.moveTo(x, 58);
      g.lineTo(x + 8, 67);
      g.lineTo(x, 76);
      g.lineTo(x - 8, 67);
      g.closePath();
      g.stroke();

      g.beginPath();
      g.moveTo(x, 180);
      g.lineTo(x + 8, 189);
      g.lineTo(x, 198);
      g.lineTo(x - 8, 189);
      g.closePath();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const sacredPorcelainTex = makeSacredPorcelainTex();

  const mats = {
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: sacredPorcelainTex,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    snowPorcelainPure: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: bumps.marble || null,
      bumpScale: 0.012,
      roughnessMap: roughs.marble || null,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.10,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ecf8,
      roughness: 0.18,
      metalness: 0.92,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.88,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc89e48,
      roughness: 0.34,
      metalness: 0.84,
    })),
    crystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdcf4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.42,
      roughness: 0.07,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4d301e,
      map: darkWoodMap || null,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.022,
      roughnessMap: roughs.walnut || null,
      roughness: 0.48,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x351f13,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.020,
      roughness: 0.44,
      metalness: 0.08,
    })),
    velvetRoyalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x163d94,
      bumpMap: bumps.tapestry || null,
      bumpScale: 0.014,
      roughnessMap: roughs.tapestry || null,
      roughness: 0.84,
      metalness: 0.05,
    })),
    beeswax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdf5e0,
      roughness: 0.56,
      metalness: 0.02,
    })),
    flameOuter: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffd97d,
      transparent: true,
      opacity: 0.92,
    })),
    flameCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
    })),
    emberGlow: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffb347,
    })),
    whiteLily: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfcfdff,
      emissive: new THREE.Color(0xe0f2fe),
      emissiveIntensity: 0.12,
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    iceLotus: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf3ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.24,
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc5dced,
      roughness: 0.48,
      metalness: 0.14,
      side: THREE.DoubleSide,
    })),
  };

  // =========================================================================
  // 共用精雕几何原件：柔美泪滴烛焰、圣杯、白百合花冠与冰莲花瓮
  // =========================================================================
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.024, 0.026),
    new THREE.Vector2(0.028, 0.055),
    new THREE.Vector2(0.018, 0.095),
    new THREE.Vector2(0.007, 0.132),
    new THREE.Vector2(0.001, 0.155),
  ], 10));
  const teardropCoreGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.012),
    new THREE.Vector2(0.013, 0.036),
    new THREE.Vector2(0.009, 0.072),
    new THREE.Vector2(0.001, 0.098),
  ], 8));

  const animatedFlames = [];
  function createSoftCandleFlame(parent, x, y, z, { scale = 1.0, haloScale = 0.56, haloColor = 0xffd27a, phase = 0 } = {}) {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    const outer = new THREE.Mesh(teardropGeo, mats.flameOuter);
    const core = new THREE.Mesh(teardropCoreGeo, mats.flameCore);
    outer.scale.setScalar(scale);
    core.scale.setScalar(scale);
    fg.add(outer, core);

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: haloColor,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.y = 0.075 * scale;
    halo.scale.set(haloScale, haloScale, 1);
    fg.add(halo);

    parent.add(fg);
    animatedFlames.push({ outer, core, halo, hMat, baseScale: scale, baseHalo: haloScale, phase });
    return fg;
  }

  // 车制雪瓷花瓮轮廓 + 纯洁白百合与冰莲花簇（零粉红，严格雪瓷冰蓝调性）
  const urnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.17, 0.05),
    new THREE.Vector2(0.10, 0.12),
    new THREE.Vector2(0.095, 0.22),
    new THREE.Vector2(0.19, 0.36),
    new THREE.Vector2(0.24, 0.52),
    new THREE.Vector2(0.21, 0.66),
    new THREE.Vector2(0.15, 0.75),
    new THREE.Vector2(0.22, 0.82),
    new THREE.Vector2(0.20, 0.84),
    new THREE.Vector2(0.13, 0.74),
  ], 22));
  const lilyTrumpetGeo = tracker.geo(new THREE.ConeGeometry(0.058, 0.145, 6, 1, true));
  const lotusPetalGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));
  const frondGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.24, 5));

  function createSacredLilyUrn({ scale = 1.0, seed = 13, withShadow = true } = {}) {
    const ug = new THREE.Group();
    const body = new THREE.Mesh(urnGeo, mats.porcelain);
    body.castShadow = true;
    body.receiveShadow = true;
    ug.add(body);

    const lip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.012, 8, 22)), mats.gold);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.y = 0.828;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.176, 0.012, 8, 22)), mats.silver);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.028;
    ug.add(lip, footRing);

    // 底层冰蓝叶簇（H.createLayeredFoliageCluster，纯净冰白/浅蓝调）
    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.76,
      height: 0.56,
      depth: 0.76,
      layers: 6,
      color: 0xf2f9ff,
      swayAmp: 0.015,
      withShadow: false,
      seed,
    });
    foliage.position.y = 0.76;
    ug.add(foliage);

    // 顶层舒展雪白百合与冰莲花苞
    const crown = new THREE.Group();
    crown.position.y = 0.86;
    const lilySpots = [
      [0.0, 0.28, 0.0, 0.0, 0.0, 1.15],
      [-0.14, 0.21, 0.11, 0.38, 0.45, 1.0],
      [0.15, 0.22, 0.10, 0.34, -0.48, 1.02],
      [-0.12, 0.18, -0.14, -0.42, 0.36, 0.94],
      [0.14, 0.19, -0.12, -0.38, -0.36, 0.96],
      [0.0, 0.15, 0.19, 0.52, 0.0, 0.90],
    ];
    for (let i = 0; i < lilySpots.length; i++) {
      const [lx, ly, lz, rx, rz, ls] = lilySpots[i];
      const lily = new THREE.Mesh(lilyTrumpetGeo, i % 2 === 0 ? mats.whiteLily : mats.iceLotus);
      lily.position.set(lx, ly, lz);
      lily.rotation.set(Math.PI + rx, i * 0.9, rz);
      lily.scale.setScalar(ls);
      const stamen = new THREE.Mesh(lotusPetalGeo, mats.gold);
      stamen.position.set(lx, ly + 0.025, lz);
      stamen.scale.set(0.32, 0.75, 0.32);
      crown.add(lily, stamen);
    }
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2 + 0.25;
      const leaf = new THREE.Mesh(frondGeo, mats.silverLeaf);
      leaf.position.set(Math.cos(a) * 0.21, 0.08, Math.sin(a) * 0.21);
      leaf.rotation.set(Math.sin(a) * 0.82, a, -Math.cos(a) * 0.82);
      leaf.scale.set(1.0, 1.0, 0.32);
      crown.add(leaf);
    }
    ug.add(crown);

    if (withShadow) {
      ug.add(H.createContactShadowDecal(tracker, { w: 0.76, d: 0.76, opacity: 0.42, y: 0.009 }));
    }
    if (scale !== 1.0) ug.scale.setScalar(scale);

    updaters.push((dt, elapsed) => {
      foliage.sway(elapsed, 0.32);
      crown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.014;
    });
    return ug;
  }

  // 车制银金七枝圣烛台（LatheGeometry 柱身 + TubeGeometry 弧臂 + 7 支柔光泪滴圣烛）
  const candBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.135, 0.028),
    new THREE.Vector2(0.075, 0.068),
    new THREE.Vector2(0.042, 0.14),
    new THREE.Vector2(0.056, 0.19),
    new THREE.Vector2(0.028, 0.24),
    new THREE.Vector2(0.024, 0.56),
    new THREE.Vector2(0.048, 0.60),
    new THREE.Vector2(0.032, 0.64),
  ], 16));
  const candCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.024, 0.005),
    new THREE.Vector2(0.046, 0.026),
    new THREE.Vector2(0.042, 0.034),
  ], 12));
  const altarWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.020, 0.24, 8));

  function createSevenBranchCandelabra(seedPhase = 0) {
    const cg = new THREE.Group();
    cg.add(new THREE.Mesh(candBaseGeo, mats.silver));

    const midCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.008, 6, 16)), mats.gold);
    midCollar.rotation.x = Math.PI * 0.5;
    midCollar.position.y = 0.38;
    cg.add(midCollar);

    // 3 对对称拱形银金枝臂 + 中央主烛
    const branchSpecs = [
      { x: 0.0, y: 0.64, h: 0.28 },
      { x: -0.11, y: 0.59, h: 0.25 },
      { x: 0.11, y: 0.59, h: 0.25 },
      { x: -0.22, y: 0.54, h: 0.23 },
      { x: 0.22, y: 0.54, h: 0.23 },
      { x: -0.32, y: 0.48, h: 0.21 },
      { x: 0.32, y: 0.48, h: 0.21 },
    ];
    [0.11, 0.22, 0.32].forEach((span, bi) => {
      const yTop = 0.59 - bi * 0.055;
      const yJoin = 0.44 - bi * 0.055;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-span, yTop, 0),
        new THREE.Vector3(-span * 0.68, yJoin - 0.03, 0),
        new THREE.Vector3(0, yJoin, 0),
        new THREE.Vector3(span * 0.68, yJoin - 0.03, 0),
        new THREE.Vector3(span, yTop, 0),
      ]);
      cg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 18, 0.010, 6, false)), bi === 1 ? mats.gold : mats.silver));
    });

    for (let i = 0; i < branchSpecs.length; i++) {
      const bs = branchSpecs[i];
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(bs.x, bs.y, 0);
      const wax = new THREE.Mesh(altarWaxGeo, mats.beeswax);
      wax.scale.y = bs.h / 0.24;
      wax.position.set(bs.x, bs.y + 0.02 + bs.h * 0.5, 0);
      cg.add(cup, wax);
      createSoftCandleFlame(cg, bs.x, bs.y + 0.02 + bs.h, 0, {
        scale: 0.58,
        haloScale: 0.36,
        haloColor: 0xffd98a,
        phase: seedPhase + i * 0.85,
      });
    }

    cg.add(H.createContactShadowDecal(tracker, { w: 0.36, d: 0.34, opacity: 0.36, y: 0.004 }));
    return cg;
  }

  // 车制精细雪瓷圣水钵构建器（用于入口英雄圣水钵与西门圣水盆可逆精修）
  const fontPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.07),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.16, 0.26),
    new THREE.Vector2(0.13, 0.52),
    new THREE.Vector2(0.18, 0.62),
    new THREE.Vector2(0.14, 0.70),
    new THREE.Vector2(0.28, 0.82),
    new THREE.Vector2(0.47, 0.98),
    new THREE.Vector2(0.50, 1.08),
    new THREE.Vector2(0.45, 1.11),
    new THREE.Vector2(0.41, 1.04),
    new THREE.Vector2(0.26, 0.94),
    new THREE.Vector2(0.002, 0.92),
  ], 28));

  function createPorcelainHolyWaterFont({ interactive = false, scale = 1.0 } = {}) {
    const fg = new THREE.Group();
    const body = new THREE.Mesh(fontPedGeo, mats.porcelain);
    body.castShadow = true;
    body.receiveShadow = true;
    fg.add(body);

    // 钵沿香槟金箍环、银色束腰环与 4 道哥特细卷扶肋
    const topRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.475, 0.018, 8, 28)), mats.gold);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 1.095;
    const waistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.016, 8, 20)), mats.silver);
    waistRing.rotation.x = Math.PI * 0.5;
    waistRing.position.y = 0.62;
    const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.345, 0.016, 8, 24)), mats.gold);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.05;
    fg.add(topRim, waistRing, baseRing);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.25, 0.14, Math.sin(a) * 0.25),
        new THREE.Vector3(Math.cos(a) * 0.19, 0.45, Math.sin(a) * 0.19),
        new THREE.Vector3(Math.cos(a) * 0.24, 0.72, Math.sin(a) * 0.24),
        new THREE.Vector3(Math.cos(a) * 0.44, 0.96, Math.sin(a) * 0.44),
      ]);
      fg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.018, 6, false)), mats.snowPorcelainPure));
    }

    // GLSL 清澈冰蓝圣水微澜镜面（支持交互触发扩圈魔力涟漪）
    const waterMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uRippleTime: { value: -10.0 },
        uPulse: { value: 0.0 },
        uDeepCol: { value: new THREE.Color(0x1658eb) },
        uGlowCol: { value: new THREE.Color(0xbae6fd) },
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
        uniform float uRippleTime;
        uniform float uPulse;
        uniform vec3 uDeepCol;
        uniform vec3 uGlowCol;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float shimmer = 0.5 + 0.5 * sin(r * 16.0 - uTime * 2.2) * cos(atan(p.y, p.x) * 4.0 + uTime * 0.8);
          float age = uTime - uRippleTime;
          float wave = 0.0;
          if (age > 0.0 && age < 2.8) {
            float rad1 = age * 0.42;
            float rad2 = max(0.0, age - 0.35) * 0.40;
            float fade = 1.0 - age / 2.8;
            wave += smoothstep(0.09, 0.0, abs(r - rad1)) * fade;
            wave += smoothstep(0.08, 0.0, abs(r - rad2)) * fade * 0.7;
          }
          vec3 col = mix(uDeepCol, uGlowCol, 0.45 + shimmer * 0.28 + (1.0 - r) * 0.22);
          col += vec3(0.92, 0.98, 1.0) * (wave * 0.85 + uPulse * 0.35);
          float alpha = 0.84 + wave * 0.14;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const waterDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.415, 28)), waterMat);
    waterDisc.rotation.x = -Math.PI * 0.5;
    waterDisc.position.y = 1.045;
    fg.add(waterDisc);

    // 浮于圣水中央的晶莹冰莲花朵
    const lotusGroup = new THREE.Group();
    lotusGroup.position.y = 1.055;
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const pet = new THREE.Mesh(lotusPetalGeo, p % 2 === 0 ? mats.whiteLily : mats.iceLotus);
      pet.position.set(Math.cos(a) * 0.068, 0.015, Math.sin(a) * 0.068);
      pet.scale.set(0.95, 0.36, 1.55);
      pet.rotation.y = -a + Math.PI * 0.5;
      lotusGroup.add(pet);
    }
    const lotusGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.crystal);
    lotusGem.position.y = 0.035;
    lotusGroup.add(lotusGem);
    fg.add(lotusGroup);

    // 圣水钵上方柔和冰蓝水波光晕精灵（交互时膨胀绽辉）
    const auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: interactive ? 0.24 : 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.y = 1.24;
    aura.scale.set(1.05, 0.85, 1);
    fg.add(aura);

    fg.add(H.createContactShadowDecal(tracker, { w: 1.18, d: 1.18, opacity: 0.46, y: 0.009 }));
    if (scale !== 1.0) fg.scale.setScalar(scale);

    return { group: fg, waterMat, lotusGroup, aura, auraMat };
  }

  // =========================================================================
  // 1. 可逆精修原场景粗糙低模占位物（严格保留所有交互与出口，dispose 100% 还原）
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let flameIdx = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 1a. 可逆替换祭坛双侧多叉烛台与东西门廊壁挂火炬的硬边 6 棱锥烛焰
      if (
        gType === 'ConeGeometry' &&
        (p.radialSegments || 0) <= 6 &&
        obj.material &&
        obj.material.isMeshBasicMaterial
      ) {
        const isCandelabraFlame =
          Math.abs((p.radius || 0) - 0.042) < 0.008 &&
          Math.abs((p.height || 0) - 0.15) < 0.015 &&
          tmpW.y > 2.4 &&
          Math.abs(tmpW.z - (-4.5)) < 0.6;
        const isSconceFlame =
          Math.abs((p.radius || 0) - 0.065) < 0.008 &&
          Math.abs((p.height || 0) - 0.22) < 0.015 &&
          Math.abs(tmpW.x) > 16.0;

        if (isCandelabraFlame || isSconceFlame) {
          hideTemporarily(obj);
          createSoftCandleFlame(group, tmpW.x, tmpW.y - (isSconceFlame ? 0.09 : 0.06), tmpW.z, {
            scale: isSconceFlame ? 1.25 : 0.88,
            haloScale: isSconceFlame ? 0.78 : 0.48,
            haloColor: 0xffd580,
            phase: flameIdx++ * 1.13,
          });
          return;
        }
      }

      // 1b. 可逆替换右侧花园门廊粗糙 12 面体藤蔓叶片与八面体花块
      if (
        tmpW.x > 16.35 &&
        tmpW.x < 17.0 &&
        tmpW.y > 0.6 &&
        tmpW.y < 5.6 &&
        ((gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 0.16) < 0.03) ||
          (gType === 'OctahedronGeometry' && Math.abs((p.radius || 0) - 0.11) < 0.03))
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1c. 可逆替换祭坛两侧简陋圆柱供瓶（±3.85, 0.41, -4.75）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.height || 0) - 0.82) < 0.06 &&
        Math.abs(Math.abs(tmpW.x) - 3.85) < 0.25 &&
        Math.abs(tmpW.z - (-4.75)) < 0.25
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1d. 可逆替换西门旁粗糙 8/12 棱柱圣水盆（-12.2, 0, -2.55）
      if (
        Math.abs(tmpW.x - (-12.2)) < 0.3 &&
        Math.abs(tmpW.z - (-2.55)) < 0.3 &&
        ((gType === 'CylinderGeometry' && (Math.abs((p.height || 0) - 0.96) < 0.06 || Math.abs((p.height || 0) - 0.34) < 0.06)) ||
          (gType === 'CircleGeometry' && Math.abs((p.radius || 0) - 0.46) < 0.06))
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1e. 可逆替换祭坛台面简陋圆柱圣杯（0.76, 2.02..2.18, -4.19）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs(tmpW.x - 0.76) < 0.15 &&
        Math.abs(tmpW.z - (-4.19)) < 0.20 &&
        tmpW.y > 1.9 &&
        tmpW.y < 2.35
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // 右侧花园门廊补建细腻垂藤与雪白冰莲花环（替换低模十二面体）
  const gardenVines = [];
  [-1.58, 1.58].forEach((oz, vi) => {
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vi === 0 ? 'ivy' : 'frostBloom',
      width: 0.82,
      height: 3.45,
      depth: 0.45,
      layers: 5,
      color: vi === 0 ? 0xdbeee8 : 0xeaf6ff,
      swayAmp: 0.025,
      withShadow: false,
      seed: 61 + vi * 17,
    });
    vine.position.set(16.72, 4.95, 0.4 + oz);
    vine.rotation.y = -Math.PI * 0.5;
    group.add(vine);
    gardenVines.push(vine);
  });

  // 西门精雕雪瓷圣水盆（原位 -12.2, 0, -2.55 升级）
  const westFont = createPorcelainHolyWaterFont({ interactive: false, scale: 1.08 });
  westFont.group.position.set(-12.2, 0, -2.55);
  group.add(westFont.group);

  // =========================================================================
  // 2. R5 ① 水晶祭坛圣烛与圣器礼仪组（七枝银金圣烛台 + 水晶圣杯 + 鎏金香炉 + 入口雪瓷圣水钵）
  // =========================================================================
  const altarSurfaceY = 1.966;

  // 双侧车制银金七枝圣烛台（坐落于祭坛台面 ±1.42, 1.966, -4.56）
  [-1.42, 1.42].forEach((cx, ci) => {
    const menorah = createSevenBranchCandelabra(ci * 3.1 + 0.5);
    menorah.position.set(cx, altarSurfaceY, -4.56);
    menorah.rotation.y = ci === 0 ? 0.16 : -0.16;
    group.add(menorah);
  });

  // 原位升级车制银金水晶圣杯与圣盘（0.76, 1.966, -4.19）
  const chaliceProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.080, 0.018),
    new THREE.Vector2(0.032, 0.048),
    new THREE.Vector2(0.022, 0.115),
    new THREE.Vector2(0.042, 0.142),
    new THREE.Vector2(0.022, 0.165),
    new THREE.Vector2(0.072, 0.215),
    new THREE.Vector2(0.098, 0.305),
    new THREE.Vector2(0.108, 0.335),
    new THREE.Vector2(0.096, 0.335),
    new THREE.Vector2(0.068, 0.228),
    new THREE.Vector2(0.002, 0.205),
  ];
  const chaliceGeo = tracker.geo(new THREE.LatheGeometry(chaliceProfile, 22));

  const sacredChalice = new THREE.Group();
  sacredChalice.position.set(0.76, altarSurfaceY, -4.19);
  sacredChalice.add(new THREE.Mesh(chaliceGeo, mats.gold));
  const chaliceGemBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.008, 6, 20)), mats.crystal);
  chaliceGemBand.rotation.x = Math.PI * 0.5;
  chaliceGemBand.position.y = 0.292;
  const patenDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.112, 0.012, 20)), mats.silver);
  patenDisc.position.set(0.22, 0.006, 0.05);
  sacredChalice.add(chaliceGemBand, patenDisc, H.createContactShadowDecal(tracker, { w: 0.26, d: 0.26, opacity: 0.34, y: 0.004 }));
  group.add(sacredChalice);

  // 左侧水晶圣杯与银边圣油瓶（-1.16, 1.966, -4.08）
  const crystalChalice = new THREE.Group();
  crystalChalice.position.set(-1.16, altarSurfaceY, -4.08);
  const cCup = new THREE.Mesh(chaliceGeo, mats.crystal);
  cCup.scale.setScalar(0.86);
  const cRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.006, 6, 18)), mats.silver);
  cRim.rotation.x = Math.PI * 0.5;
  cRim.position.y = 0.288;
  crystalChalice.add(cCup, cRim, H.createContactShadowDecal(tracker, { w: 0.22, d: 0.22, opacity: 0.32, y: 0.004 }));
  group.add(crystalChalice);

  // 右侧鎏金雕花三足香炉 + 袅袅升腾银雾（+1.16, 1.966, -4.08）
  const censerGroup = new THREE.Group();
  censerGroup.position.set(1.16, altarSurfaceY, -4.08);
  const censerBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.04),
    new THREE.Vector2(0.095, 0.06),
    new THREE.Vector2(0.122, 0.12),
    new THREE.Vector2(0.105, 0.17),
    new THREE.Vector2(0.116, 0.185),
    new THREE.Vector2(0.088, 0.22),
    new THREE.Vector2(0.045, 0.27),
    new THREE.Vector2(0.016, 0.31),
    new THREE.Vector2(0.002, 0.33),
  ], 18));
  censerGroup.add(new THREE.Mesh(censerBodyGeo, mats.gold));
  for (let l = 0; l < 3; l++) {
    const a = (l / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.08, 6)), mats.antiqueGold);
    leg.position.set(Math.cos(a) * 0.078, 0.04, Math.sin(a) * 0.078);
    censerGroup.add(leg);
  }
  const ember = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), mats.emberGlow);
  ember.position.y = 0.175;
  censerGroup.add(ember, H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: 0.004 }));

  // 香炉袅袅银雾粒子（5 枚缓慢旋升消散的柔光雾团，R7 呼吸感）
  const incenseWisps = [];
  for (let i = 0; i < 5; i++) {
    const wm = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(wm);
    sp.position.set(0, 0.34 + i * 0.16, 0);
    sp.scale.set(0.22, 0.28, 1);
    censerGroup.add(sp);
    incenseWisps.push({ sprite: sp, mat: wm, phase: i * 1.25 });
  }
  group.add(censerGroup);

  // 入口英雄级雪瓷圣水钵（位于南侧中殿入口黄金构图位 2.55, 0, 2.35，hero/near/props 三机位清晰呈现）
  const heroFont = createPorcelainHolyWaterFont({ interactive: true, scale: 1.0 });
  heroFont.group.position.set(2.55, 0, 2.35);
  group.add(heroFont.group);

  // =========================================================================
  // 3. R5 ② 礼拜长椅细节精修、胡桃木赞美诗诵经谱架与圣器侧供桌
  // =========================================================================

  // 3a. 英雄级胡桃木雕花赞美诗诵经谱架 + 烫银《维斯特利亚圣霜祷文》（位于 3.45, 0, -1.78，紧邻右前长椅扶手旁）
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(3.45, 0, -1.78);
  lecternGroup.rotation.y = -0.34;

  const lecternPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.055),
    new THREE.Vector2(0.16, 0.11),
    new THREE.Vector2(0.085, 0.22),
    new THREE.Vector2(0.068, 0.56),
    new THREE.Vector2(0.095, 0.62),
    new THREE.Vector2(0.062, 0.68),
    new THREE.Vector2(0.058, 0.96),
    new THREE.Vector2(0.11, 1.02),
    new THREE.Vector2(0.002, 1.05),
  ], 16));
  const lecternPed = new THREE.Mesh(lecternPedGeo, mats.walnut);
  lecternPed.castShadow = true;
  lecternGroup.add(lecternPed);

  const lecternCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.012, 8, 18)), mats.gold);
  lecternCollar.rotation.x = Math.PI * 0.5;
  lecternCollar.position.y = 0.62;
  lecternGroup.add(lecternCollar);

  // 倾斜雕花诵经台板 + 皇家蓝金边垂布 + 鎏金托书挡条
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.08, 0.02);
  deskGroup.rotation.x = 0.26;
  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.52)), mats.walnutDark);
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.048, 0.035)), mats.gold);
  deskLip.position.set(0, 0.032, 0.25);
  const deskCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.052, 0.54)), mats.velvetRoyalBlue);
  deskCloth.position.set(0, 0.002, 0);
  const deskDrop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.36, 0.022)), mats.velvetRoyalBlue);
  deskDrop.position.set(0, -0.18, -0.265);
  const deskDropGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.032, 0.028)), mats.gold);
  deskDropGold.position.set(0, -0.35, -0.265);
  deskGroup.add(deskBoard, deskLip, deskCloth, deskDrop, deskDropGold);

  // 谱架上摊开的烫银《维斯特利亚圣霜祷文》（H.createDetailedBookstack）
  const prayerBookStack = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.72,
    seed: 42,
    withShadow: true,
  });
  prayerBookStack.position.set(0, 0.026, -0.02);
  deskGroup.add(prayerBookStack);
  lecternGroup.add(deskGroup);

  // 翻开祷文交互时的冰银柔光脉动精灵
  const prayerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prayerGlow = new THREE.Sprite(prayerGlowMat);
  prayerGlow.position.set(0, 1.38, 0.08);
  prayerGlow.scale.set(1.25, 1.05, 1);
  lecternGroup.add(prayerGlow);

  lecternGroup.add(H.createContactShadowDecal(tracker, { w: 0.88, d: 0.88, opacity: 0.44, y: 0.009 }));
  group.add(lecternGroup);
  updaters.push((dt, elapsed) => { prayerBookStack.update(elapsed); });

  // 3b. 4 排礼拜长椅细节精修：皇家蓝丝绒祈祷软垫、烫银《圣霜颂歌集》书叠与椅端细铜烛柱
  const pewCoords = [
    { x: -6.4, z: -3.55, len: 4.9, aisleEnd: -3.88, seed: 12 },
    { x: -6.4, z: -2.42, len: 4.9, aisleEnd: -3.88, seed: 24 },
    { x: 6.1, z: -3.55, len: 4.5, aisleEnd: 3.78, seed: 36 },
    { x: 6.1, z: -2.42, len: 4.5, aisleEnd: 3.78, seed: 48 },
  ];
  const cushionGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.34));
  const tasselDotGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));
  const pewStemGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.024, 0.34, 8));
  const pewWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.16, 7));

  for (let i = 0; i < pewCoords.length; i++) {
    const pw = pewCoords[i];
    // 椅面整齐摆放 3 枚皇家蓝丝绒祈祷软垫 + 香槟金四角软穗
    [-pw.len * 0.32, 0.0, pw.len * 0.32].forEach((ox) => {
      const pad = new THREE.Mesh(cushionGeo, mats.velvetRoyalBlue);
      pad.position.set(pw.x + ox, 0.565, pw.z - 0.01);
      group.add(pad);
      [[-0.36, -0.15], [0.36, -0.15], [-0.36, 0.15], [0.36, 0.15]].forEach(([tx, tz]) => {
        const ts = new THREE.Mesh(tasselDotGeo, mats.gold);
        ts.position.set(pw.x + ox + tx, 0.568, pw.z - 0.01 + tz);
        group.add(ts);
      });
    });

    // 长椅坐席侧端陈列烫银《圣霜颂歌集》书叠（H.createDetailedBookstack）
    const hymnal = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: i % 2 === 1,
      openLayout: 'top',
      bookmark: true,
      leaning: 0,
      scale: 0.44,
      seed: pw.seed,
      withShadow: true,
    });
    const hx = pw.x + (pw.x < 0 ? pw.len * 0.38 : -pw.len * 0.38);
    hymnal.position.set(hx, 0.555, pw.z + 0.02);
    hymnal.rotation.y = pw.x < 0 ? 0.24 : -0.24;
    group.add(hymnal);
    updaters.push((dt, elapsed) => { hymnal.update(elapsed); });

    // 长椅靠过道一侧精致细铜小烛架 + 柔光泪滴圣烛（零额外 PointLight）
    const stem = new THREE.Mesh(pewStemGeo, mats.gold);
    stem.position.set(pw.aisleEnd, 1.38, pw.z + 0.18);
    const cup = new THREE.Mesh(candCupGeo, mats.gold);
    cup.position.set(pw.aisleEnd, 1.54, pw.z + 0.18);
    const wax = new THREE.Mesh(pewWaxGeo, mats.beeswax);
    wax.position.set(pw.aisleEnd, 1.63, pw.z + 0.18);
    group.add(stem, cup, wax);
    createSoftCandleFlame(group, pw.aisleEnd, 1.71, pw.z + 0.18, {
      scale: 0.62,
      haloScale: 0.42,
      haloColor: 0xffd888,
      phase: i * 1.7 + 0.3,
    });
  }

  // 3c. 左侧南缘静谧胡桃木圣器侧供桌（-2.55, 0, 2.35，与右侧雪瓷圣水钵对称框住前景）
  // 桌上摆放一册银装礼仪诗篇与一盏雪瓷银边温热薄荷红茶（呼应原著希尔维亚躲避礼仪课来此发呆的静谧习惯）
  const credenceGroup = new THREE.Group();
  credenceGroup.position.set(-2.55, 0, 2.35);

  const credTopShape = new THREE.Shape();
  const cHw = 0.72, cHd = 0.34, cRad = 0.18;
  credTopShape.moveTo(-cHw + cRad, -cHd);
  credTopShape.lineTo(cHw - cRad, -cHd);
  credTopShape.quadraticCurveTo(cHw, -cHd, cHw, -cHd + cRad);
  credTopShape.lineTo(cHw, cHd - cRad);
  credTopShape.quadraticCurveTo(cHw, cHd, cHw - cRad, cHd);
  credTopShape.lineTo(-cHw + cRad, cHd);
  credTopShape.quadraticCurveTo(-cHw, cHd, -cHw, cHd - cRad);
  credTopShape.lineTo(-cHw, -cHd + cRad);
  credTopShape.quadraticCurveTo(-cHw, -cHd, -cHw + cRad, -cHd);
  credTopShape.closePath();

  const credTopGeo = tracker.geo(new THREE.ExtrudeGeometry(credTopShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  credTopGeo.rotateX(Math.PI * 0.5);
  const credTop = new THREE.Mesh(credTopGeo, mats.walnut);
  credTop.position.y = 0.80;
  credTop.castShadow = true;
  credTop.receiveShadow = true;

  const credMarble = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.016, 0.56)), mats.snowPorcelainPure);
  credMarble.position.y = 0.816;
  const credShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.028, 0.48)), mats.walnutDark);
  credShelf.position.y = 0.22;
  credenceGroup.add(credTop, credMarble, credShelf);

  const credLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.038, 0.05),
    new THREE.Vector2(0.026, 0.14),
    new THREE.Vector2(0.040, 0.24),
    new THREE.Vector2(0.028, 0.34),
    new THREE.Vector2(0.036, 0.68),
    new THREE.Vector2(0.046, 0.76),
  ], 10));
  [[-0.54, -0.22], [0.54, -0.22], [-0.54, 0.22], [0.54, 0.22]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(credLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.006, 6, 12)), mats.gold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(lx, 0.06, lz);
    credenceGroup.add(leg, collar);
  });

  const quietTea = H.createTeaServiceSet(tracker, {
    scale: 0.62,
    includeStand: false,
    cups: 1,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdbe6f6,
    accentBlue: 0x1658eb,
  });
  quietTea.position.set(-0.24, 0.825, 0.02);
  credenceGroup.add(quietTea);

  const psalterStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.54,
    seed: 73,
    withShadow: true,
  });
  psalterStack.position.set(0.36, 0.825, 0.0);
  psalterStack.rotation.y = -0.28;
  credenceGroup.add(psalterStack);

  credenceGroup.add(H.createContactShadowDecal(tracker, { w: 1.72, d: 0.96, opacity: 0.45, y: 0.009 }));
  group.add(credenceGroup);
  updaters.push((dt, elapsed) => {
    quietTea.update(elapsed);
    psalterStack.update(elapsed);
  });

  // =========================================================================
  // 4. R5 ③ 礼拜堂侧廊圣画（H.createOrnateFramePainting）与哥特礼仪烛柱（H.createCarvedLanternPost）
  // =========================================================================
  const paintings = [];

  // 4a. 东西两侧端墙 4 幅大幅描金圣画（北境雪峰 / 星夜圣穹，withPointLight: false 省光预算）
  [
    { x: -17.30, y: 3.65, z: -2.65, rotY: Math.PI * 0.5, subject: 'alpine', seed: 11 },
    { x: -17.30, y: 3.65, z: 3.35, rotY: Math.PI * 0.5, subject: 'starry', seed: 19 },
    { x: 17.30, y: 3.65, z: -2.65, rotY: -Math.PI * 0.5, subject: 'starry', seed: 23 },
    { x: 17.30, y: 3.65, z: 3.35, rotY: -Math.PI * 0.5, subject: 'alpine', seed: 29 },
  ].forEach((ps) => {
    const p = H.createOrnateFramePainting(tracker, {
      width: 1.75,
      height: 2.15,
      frameWidth: 0.13,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe3be67,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  });

  // 4b. 圣坛两翼雕花胡桃木立式圣画架（±4.55, 0, -5.25，面向中殿三分构图，hero/near 可见）
  [
    { x: -4.55, z: -5.25, rotY: 0.28, subject: 'alpine', seed: 37 },
    { x: 4.55, z: -5.25, rotY: -0.28, subject: 'starry', seed: 41 },
  ].forEach((ep) => {
    const eg = new THREE.Group();
    eg.position.set(ep.x, 0, ep.z);
    eg.rotation.y = ep.rotY;

    const frame = new THREE.Group();
    frame.rotation.x = -0.10;
    [-0.36, 0.36].forEach((lx) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 2.25, 0.06)), mats.walnut);
      leg.position.set(lx * 0.72, 1.12, 0);
      leg.rotation.z = lx > 0 ? 0.12 : -0.12;
      frame.add(leg);
    });
    const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.068, 0.16)), mats.walnutDark);
    ledge.position.set(0, 0.92, 0.065);
    const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 2.15, 0.056)), mats.walnut);
    backLeg.position.set(0, 1.05, -0.32);
    backLeg.rotation.x = 0.26;
    frame.add(ledge);
    eg.add(backLeg);

    const art = H.createOrnateFramePainting(tracker, {
      width: 1.12,
      height: 1.38,
      frameWidth: 0.10,
      subject: ep.subject,
      seed: ep.seed,
      frameColor: 0xe3be67,
      withLightBar: true,
      withPointLight: false,
    });
    art.position.set(0, 1.65, 0.055);
    frame.add(art);
    paintings.push(art);

    eg.add(frame, H.createContactShadowDecal(tracker, { w: 1.35, d: 1.18, opacity: 0.44, y: 0.009 }));
    group.add(eg);
  });

  // 4c. 4 盏哥特礼仪烛柱（H.createCarvedLanternPost）
  // 严格控制全三层总新增 PointLight <= 2（仅内殿双柱在 !isSoftware 下启用，isSoftware 下为 0）
  const lanternPosts = [];
  [
    { x: -3.78, z: -3.45, h: 2.85, col: 0x93c5fd, withLight: !isSoftware },
    { x: 3.78, z: -3.45, h: 2.85, col: 0xffd98a, withLight: !isSoftware },
    { x: -10.2, z: 2.45, h: 2.65, col: 0xffd584, withLight: false },
    { x: 10.2, z: 2.45, h: 2.65, col: 0xffd584, withLight: false },
  ].forEach((ls) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.h,
      style: 'standing',
      color: ls.col,
      ironColor: 0x242c3e,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  });

  // =========================================================================
  // 5. R6 次级微细节：雪白百合与冰莲盆花、圣坛主柱垂旗与洁白礼仪花瓣微屑
  // =========================================================================
  // 祭坛阶前双侧与原位升级花瓮（±3.32, -2.55 + ±3.85, -4.75 + ±8.65, -4.65）
  [
    { x: -3.32, z: -2.55, s: 0.94, seed: 15 },
    { x: 3.32, z: -2.55, s: 0.94, seed: 25 },
    { x: -3.85, z: -4.75, s: 1.05, seed: 35 },
    { x: 3.85, z: -4.75, s: 1.05, seed: 45 },
    { x: -8.65, z: -4.65, s: 0.90, seed: 55 },
    { x: 8.65, z: -4.65, s: 0.90, seed: 65 },
  ].forEach((us) => {
    const urn = createSacredLilyUrn({ scale: us.s, seed: us.seed, withShadow: true });
    urn.position.set(us.x, 0, us.z);
    group.add(urn);
  });

  // 圣坛两侧核心束柱（±3.25）垂挂皇家蓝银霜雪晶圣仪长旗
  const sanctuaryBanners = [];
  [-3.25, 3.25].forEach((bx, bi) => {
    const sb = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.78,
      height: 2.55,
      primaryColor: '#1658eb',
      accentColor: '#e2f0ff',
      emblem: 'crystal',
      pleats: 3,
      foldDepth: 0.065,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    sb.position.set(bx, 6.85, -4.92);
    group.add(sb);
    sanctuaryBanners.push({ handle: sb, phase: bi * 1.8 + 0.6 });
  });

  // 中殿大理石砖畔极少许洁白礼仪花瓣微屑（显式覆写为纯雪白/冰蓝，绝无粉红杂色）
  const petalClusters = [];
  const pureWhitePalette = [0xffffff, 0xf4f9ff, 0xe0f2fe, 0xf8fafc];
  const tmpPetalCol = new THREE.Color();
  [
    { x: -2.55, z: -2.05, w: 1.55, d: 0.75, count: 9, seed: 71 },
    { x: 2.55, z: -2.05, w: 1.55, d: 0.75, count: 9, seed: 82 },
    { x: -1.65, z: 1.92, w: 1.75, d: 0.68, count: 8, seed: 93 },
    { x: 1.65, z: 1.92, w: 1.75, d: 0.68, count: 8, seed: 104 },
  ].forEach((ps) => {
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.68,
      color: 0xffffff,
      y: 0.015,
      seed: ps.seed,
    });
    if (pc.mesh && typeof pc.mesh.setColorAt === 'function') {
      for (let k = 0; k < ps.count; k++) {
        tmpPetalCol.setHex(pureWhitePalette[(k + ps.seed) % pureWhitePalette.length]);
        pc.mesh.setColorAt(k, tmpPetalCol);
      }
      if (pc.mesh.instanceColor) pc.mesh.instanceColor.needsUpdate = true;
    }
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    petalClusters.push(pc);
  });

  // R7 低空圣坛与雪瓷圣水钵细碎星尘微光（H.createSunbeamDustMotes）
  const localMotes = [];
  const moteScale = isSoftware ? 0.62 : 1.0;
  [
    { x: 0.0, y: 2.45, z: -3.55, w: 3.8, h: 3.2, d: 2.6, count: 44, seed: 311 },
    { x: 2.55, y: 1.45, z: 2.35, w: 1.8, h: 2.0, d: 1.8, count: 24, seed: 353 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteScale),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xe0f2fe, 0xbae6fd, 0xfff3cc, 0x93c5fd],
      size: 18,
      opacity: 0.64,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    localMotes.push(dm);
  });

  // =========================================================================
  // 6. R8 原著剧情 [E] 微交互（2 处，坐标严格避开全部既有交互与出口半径）
  // =========================================================================
  const state = {
    prayerIdx: 0,
    prayerPulse: 0,
    fontIdx: 0,
    fontPulse: 0,
    lastElapsed: 0,
  };

  const interactDefs = [
    {
      id: 'chapel_frost_prayerbook',
      label: '翻开长椅上的《维斯特利亚圣霜祷文》',
      prompt: '按 [E] 翻开长椅上的《维斯特利亚圣霜祷文》',
      x: 4.10,
      z: -1.05,
      radius: 1.50,
      markerColor: 0xbae6fd,
      onInteract(api) {
        const msg = PRAYERBOOK_NOTES[state.prayerIdx % PRAYERBOOK_NOTES.length];
        state.prayerIdx++;
        state.prayerPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.6, x: 3.45, y: 1.55, z: -1.78 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
    {
      id: 'chapel_holy_water_font',
      label: '轻触礼拜堂入口的雪瓷圣水钵',
      prompt: '按 [E] 轻触礼拜堂入口的雪瓷圣水钵',
      x: 2.55,
      z: 1.85,
      radius: 1.45,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = HOLY_FONT_NOTES[state.fontIdx % HOLY_FONT_NOTES.length];
        state.fontIdx++;
        state.fontPulse = 1.0;
        heroFont.waterMat.uniforms.uRippleTime.value = state.lastElapsed;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('water');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.8, x: 2.55, y: 1.35, z: 2.35 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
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

  // =========================================================================
  // 7. 零 GC 实时帧更新
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.55,
    duskFactor: 0.42,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.16,
  };
  const draftEnv = { windStrength: 0.18 };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    state.lastElapsed = elapsed;
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.42);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.16;

    // 7a. 柔美泪滴烛焰微颤
    for (let i = 0; i < animatedFlames.length; i++) {
      const f = animatedFlames[i];
      const swayX = Math.sin(elapsed * 8.4 + f.phase) * 0.06;
      const stretchY = 0.90 + 0.18 * Math.sin(elapsed * 10.6 + f.phase * 1.4);
      const pulseW = 0.94 + 0.07 * Math.cos(elapsed * 7.5 + f.phase);
      f.outer.scale.set(f.baseScale * pulseW, f.baseScale * stretchY, f.baseScale * pulseW);
      f.outer.rotation.z = swayX;
      f.core.scale.set(f.baseScale * pulseW, f.baseScale * (0.94 + 0.12 * stretchY), f.baseScale * pulseW);
      const hPulse = 0.88 + 0.14 * Math.sin(elapsed * 9.2 + f.phase);
      f.hMat.opacity = Math.min(0.78, 0.46 * hPulse + indoorEnv.nightFactor * 0.14);
      const hs = f.baseHalo * (0.94 + 0.08 * hPulse);
      f.halo.scale.set(hs, hs, 1);
    }

    // 7b. 香炉袅袅银雾缓慢旋升
    for (let i = 0; i < incenseWisps.length; i++) {
      const w = incenseWisps[i];
      const life = ((elapsed * 0.24 + w.phase * 0.2) % 1.0);
      w.sprite.position.set(
        Math.sin(elapsed * 1.25 + w.phase) * (0.04 + life * 0.12),
        0.33 + life * 0.92,
        Math.cos(elapsed * 0.95 + w.phase) * (0.03 + life * 0.08)
      );
      const sc = 0.14 + life * 0.34;
      w.sprite.scale.set(sc, sc * 1.25, 1);
      w.mat.opacity = Math.sin(life * Math.PI) * 0.24;
    }

    // 7c. 双圣水钵镜面水波与冰莲轻旋
    westFont.waterMat.uniforms.uTime.value = elapsed;
    westFont.lotusGroup.rotation.y = elapsed * 0.18;
    heroFont.waterMat.uniforms.uTime.value = elapsed;
    heroFont.lotusGroup.rotation.y = elapsed * (0.20 + state.fontPulse * 1.4);

    if (state.fontPulse > 0.001) {
      state.fontPulse = Math.max(0, state.fontPulse - safeDt * 0.58);
      const p = Math.sin(state.fontPulse * Math.PI);
      heroFont.waterMat.uniforms.uPulse.value = p;
      heroFont.auraMat.opacity = 0.24 + p * 0.48;
      const sc = 1.05 + p * 0.65;
      heroFont.aura.scale.set(sc, sc * 0.82, 1);
    } else {
      heroFont.waterMat.uniforms.uPulse.value = 0;
      heroFont.auraMat.opacity = 0.22 + 0.05 * Math.sin(elapsed * 1.8);
      heroFont.aura.scale.set(1.05, 0.85, 1);
    }

    // 7d. 祷文谱架交互冰银光晕衰减
    if (state.prayerPulse > 0.001) {
      state.prayerPulse = Math.max(0, state.prayerPulse - safeDt * 0.62);
      const p = Math.sin(state.prayerPulse * Math.PI);
      prayerGlowMat.opacity = p * 0.52;
      const sc = 1.15 + (1.0 - state.prayerPulse) * 0.48;
      prayerGlow.scale.set(sc, sc * 0.86, 1);
    } else if (prayerGlowMat.opacity > 0) {
      prayerGlowMat.opacity = 0;
    }

    // 7e. 圣画灯条、礼仪烛柱、垂旗、花藤、星尘、花瓣与交互光印更新
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.55, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.85, indoorEnv);
    }
    draftEnv.windStrength = 0.14 + indoorEnv.windStrength * 0.36;
    for (let i = 0; i < sanctuaryBanners.length; i++) {
      sanctuaryBanners[i].handle.update(elapsed + sanctuaryBanners[i].phase, draftEnv);
    }
    for (let i = 0; i < gardenVines.length; i++) {
      gardenVines[i].update(elapsed + i * 0.9, indoorEnv);
    }
    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
