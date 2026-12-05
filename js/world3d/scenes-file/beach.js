(function(global){
'use strict';
/**
 * scenes/beach.js
 * 《转生千金～到了异世界就要悠闲地生活》 Squad 4 旗舰标杆场景
 * 领地海崖 · 海滨别墅与月虹灯塔 (Vesteria Coastal Cliff · Seaside Villa & Moonbow Lighthouse)
 *
 * 五阶段电影级打磨：
 *  1. 精制：无垠镜面月海、层理海蚀悬崖与天然拱门海蚀岩崖群、西/中/东全景海崖长卷与权威出口
 *  2. 再精细化：雪白科林斯海滨别墅露台、温暖浅木白石观贝栈台与白沙贝壳湾、720株金蓝野花草甸与浅橡木栏、右侧黄金位白蓝条纹月虹灯塔、5张自绘专属Canvas纹理
 *  3. 高质量化：雨天石板湿润PBR动态反光、全量昼夜与雷暴响应、自定义GLSL拍岸白沫/压实银白月光海道/银蓝月光轮廓海蚀岩崖/旋转体积光束/月虹海面极光带、6盏PointLight精准控算
 *  4. 创意化：5大高质感微交互（灯塔旋转体积光束3频调频、5枚月虹螺凌空汇入3D星链、崖边凭风唤浪与海鸥俯冲、露台晚宴6风灯级联点亮、双石灯笼祈风花瓣海风）+ 艾丽丝彩蛋
 *  5. 检查：1920×1080 黄金构图精修（开局灯塔与旋转光束壮丽入镜、观贝栈台去黑提暖、海蚀岩崖月光轮廓升级、清退杂乱支架与巨大花瓣）、全资源 tracker 严格托管与释放，node --check 零语法错误
 */

const SCENE_META = {
  id: 'beach',
  leafType: 'crystal',
  walkBounds: { minX: -22.5, maxX: 22.5, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 5.2, dist: 16.2, fov: 40, lookY: 2.9, minX: -16.8, maxX: 16.8 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['海崖灯塔·旋转体积光束调频', '月虹螺贝壳拾遗星链'],
};

/* ============================================================================
 * 确定性伪随机数与专属 Canvas PBR 纹理绘制器（严格仅将自建纹理纳入 tracker）
 * ============================================================================ */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCustomTex(THREE, tracker, canvas, { rx = 1, ry = 1, repeat = true, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if (srgb && 'SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 1. 海崖青翠草甸肌理（苔藓、草叶纤维与细碎花斑） */
function createCliffGrassTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(80411);

  ctx.fillStyle = '#2d5c37';
  ctx.fillRect(0, 0, sz, sz);

  // 柔和苔藓与海风草斑块
  for (let i = 0; i < 160; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 18 + rng() * 54;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const tone = rng();
    if (tone < 0.45) {
      g.addColorStop(0, 'rgba(66, 134, 72, 0.45)');
    } else if (tone < 0.8) {
      g.addColorStop(0, 'rgba(34, 76, 46, 0.45)');
    } else {
      g.addColorStop(0, 'rgba(98, 136, 78, 0.34)');
    }
    g.addColorStop(1, 'rgba(45, 92, 55, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细密草茎笔触
  for (let i = 0; i < 2400; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const len = 5 + rng() * 11;
    const ang = -Math.PI * 0.5 + (rng() - 0.5) * 0.7;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(94, 164, 90, 0.35)' : 'rgba(24, 58, 34, 0.38)';
    ctx.lineWidth = 1.2 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 点缀细碎金黄与天蓝野花底点
  const dots = ['#fef08a', '#7dd3fc', '#fde047', '#e0f2fe'];
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = dots[Math.floor(rng() * dots.length)];
    ctx.globalAlpha = 0.45 + rng() * 0.4;
    ctx.beginPath();
    ctx.arc(rng() * sz, rng() * sz, 1.5 + rng() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return finalizeCustomTex(THREE, tracker, c, { rx: 6, ry: 3 });
}

/** 2. 细腻淡金白沙贝壳滩肌理（潮汐沙纹与珠母细砂） */
function createShellSandTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(21977);

  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0, '#cfc2ab');
  grad.addColorStop(0.5, '#e6dcc8');
  grad.addColorStop(1, '#ede5d5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 风吹潮汐柔波纹
  for (let y = 0; y < sz; y += 14) {
    ctx.strokeStyle = 'rgba(170, 152, 126, 0.22)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let x = 0; x <= sz; x += 24) {
      const wy = y + Math.sin((x / sz) * Math.PI * 4 + y * 0.05) * 4.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // 细砂颗粒与珍珠贝母反光微粒
  for (let i = 0; i < 3600; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const v = rng();
    ctx.fillStyle = v > 0.85
      ? 'rgba(255, 252, 245, 0.55)'
      : v > 0.4
        ? 'rgba(190, 174, 146, 0.3)'
        : 'rgba(136, 124, 106, 0.24)';
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeCustomTex(THREE, tracker, c, { rx: 3, ry: 2 });
}

/** 3. 玄武岩层理海蚀悬崖纹理（岩层节理、海盐白霜与崖苔） */
function createBasaltCliffTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(55903);

  ctx.fillStyle = '#404856';
  ctx.fillRect(0, 0, sz, sz);

  // 水平层理岩带
  for (let y = 0; y < sz; y += 16) {
    const h = 10 + rng() * 14;
    const tone = 54 + Math.floor((rng() - 0.5) * 28);
    ctx.fillStyle = `rgb(${tone + 4}, ${tone + 8}, ${tone + 18})`;
    ctx.fillRect(0, y, sz, h);
    ctx.fillStyle = 'rgba(15, 20, 30, 0.42)';
    ctx.fillRect(0, y + h - 2, sz, 2.5);
  }

  // 垂直玄武岩柱状裂隙
  for (let i = 0; i < 48; i++) {
    const x = rng() * sz;
    ctx.strokeStyle = 'rgba(18, 24, 34, 0.52)';
    ctx.lineWidth = 1.5 + rng() * 2.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    let cx = x;
    for (let y = 0; y <= sz; y += 32) {
      cx += (rng() - 0.5) * 9;
      ctx.lineTo(cx, y);
    }
    ctx.stroke();
  }

  // 海风盐霜高光与顶部翠苔渗透
  for (let i = 0; i < 900; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    ctx.fillStyle = y < sz * 0.24
      ? 'rgba(72, 118, 76, 0.28)'
      : 'rgba(205, 218, 235, 0.12)';
    ctx.fillRect(x, y, 4 + rng() * 8, 2 + rng() * 4);
  }

  return finalizeCustomTex(THREE, tracker, c, { rx: 5, ry: 2 });
}

/** 局部无缝 3×3 Sobel 切线空间法线贴图生成器（严格由场景 tracker 托管释放） */
function createSobelNormalTex(THREE, tracker, heightCanvas, strength = 2.0, { rx = 1, ry = 1 } = {}) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const sctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  const src = sctx.getImageData(0, 0, w, h).data;
  const n = w * h;
  const hf = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    hf[i] = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
  }
  const out = createCanvas(w, h);
  const octx = out.getContext('2d');
  const outImg = octx.createImageData(w, h);
  const dst = outImg.data;
  const s = Math.max(0.2, Math.min(8.0, strength));
  for (let y = 0; y < h; y++) {
    const ym = ((y - 1 + h) % h) * w;
    const y0 = y * w;
    const yp = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const dX = (hf[ym + xp] + 2 * hf[y0 + xp] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[y0 + xm] + hf[yp + xm]);
      const dY = (hf[yp + xm] + 2 * hf[yp + x] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[ym + x] + hf[ym + xp]);
      const nx = -dX * s;
      const ny = dY * s;
      const nz = 1.0;
      const inv = 1.0 / Math.hypot(nx, ny, nz);
      const p = (y0 + x) * 4;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  octx.putImageData(outImg, 0, 0);
  const tex = finalizeCustomTex(THREE, tracker, out, { rx, ry, repeat: true, srgb: false });
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** 4. 经典海崖灯塔白蓝条纹石砌纹理（雪白石灰岩与海皇蓝石材环带 + 配套石缝法线/粗糙度） */
function createLighthouseStripeTex(THREE, tracker) {
  const w = 512;
  const h = 512;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');
  const hc = createCanvas(w, h);
  const hctx = hc.getContext('2d');
  const rc = createCanvas(w, h);
  const rctx = rc.getContext('2d');
  const rng = makeRng(77123);

  hctx.fillStyle = '#202020';
  hctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#dcdcdc';
  rctx.fillRect(0, 0, w, h);

  // 5 条水平环带：白 - 深海蓝 - 白 - 深海蓝 - 白
  const bands = [
    { y0: 0, y1: 112, col: [232, 238, 246] },
    { y0: 112, y1: 214, col: [33, 76, 134] },
    { y0: 214, y1: 316, col: [230, 236, 244] },
    { y0: 316, y1: 416, col: [30, 68, 122] },
    { y0: 416, y1: 512, col: [222, 230, 240] },
  ];

  const rows = 20;
  const rh = h / rows;
  const cols = 10;
  const cw = w / cols;

  for (let r = 0; r < rows; r++) {
    const ry = r * rh;
    const midY = ry + rh * 0.5;
    const band = bands.find((b) => midY >= b.y0 && midY <= b.y1) || bands[0];
    const off = (r % 2) * cw * 0.5;
    for (let k = -1; k <= cols; k++) {
      const jitter = (rng() - 0.5) * 18;
      const rr = Math.min(250, Math.max(16, band.col[0] + jitter));
      const gg = Math.min(250, Math.max(24, band.col[1] + jitter));
      const bb = Math.min(255, Math.max(42, band.col[2] + jitter));
      const bx = k * cw + off + 1.5;
      const by = ry + 1.5;
      const bw = cw - 3;
      const bh = rh - 3;
      ctx.fillStyle = `rgb(${rr}, ${gg}, ${bb})`;
      ctx.fillRect(bx, by, bw, bh);
      // 块石微高光与深石缝
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(bx + 1, by + 1, bw - 2, 2.5);
      ctx.strokeStyle = 'rgba(20, 30, 48, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(k * cw + off + 1, ry + 1, cw - 2, rh - 2);

      const hv = 178 + Math.floor((rng() - 0.5) * 34);
      hctx.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
      hctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
      const rv = 138 + Math.floor(rng() * 54);
      rctx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rctx.fillRect(bx, by, bw, bh);
    }
  }

  // 海盐风化微斑
  for (let i = 0; i < 650; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    const sw = 3 + rng() * 9;
    const sh = 2 + rng() * 5;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(18, 32, 54, 0.09)';
    ctx.fillRect(sx, sy, sw, sh);
    hctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.09)';
    hctx.fillRect(sx, sy, sw, sh);
  }

  const tex = finalizeCustomTex(THREE, tracker, c, { rx: 2, ry: 1 });
  const roughTex = finalizeCustomTex(THREE, tracker, rc, { rx: 2, ry: 1, repeat: true, srgb: false });
  if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
  tex.userData = {
    normalMap: createSobelNormalTex(THREE, tracker, hc, 2.2, { rx: 2, ry: 1 }),
    roughnessMap: roughTex,
  };
  return tex;
}

/** 4b. 诺曼底欧式压茬石板瓦纹理（叠瓦错缝、滴水檐边高光 + 配套 PBR 法线与粗糙度） */
function createEuroSlateRoofTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const hc = createCanvas(sz, sz);
  const hctx = hc.getContext('2d');
  const rc = createCanvas(sz, sz);
  const rctx = rc.getContext('2d');
  const rng = makeRng(91247);

  ctx.fillStyle = '#172e54';
  ctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#181818';
  hctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#c4c4c4';
  rctx.fillRect(0, 0, sz, sz);

  const rows = 12;
  const cols = 10;
  const rh = sz / rows;
  const cw = sz / cols;

  for (let r = 0; r < rows; r++) {
    const ry = r * rh;
    const off = (r % 2) * cw * 0.5;
    for (let k = -1; k <= cols; k++) {
      const tx = k * cw + off;
      const tone = (rng() - 0.5) * 26;
      const baseR = Math.max(18, Math.min(92, 34 + tone * 0.7));
      const baseG = Math.max(38, Math.min(132, 66 + tone * 0.9));
      const baseB = Math.max(76, Math.min(182, 118 + tone * 1.15));

      // 瓦片由上到下压茬渐变（上端受上层瓦投影略暗，下端滴水棱受月光/海光略亮）
      const g = ctx.createLinearGradient(0, ry, 0, ry + rh);
      g.addColorStop(0.0, `rgb(${Math.max(10, baseR - 14)}, ${Math.max(20, baseG - 18)}, ${Math.max(44, baseB - 24)})`);
      g.addColorStop(0.42, `rgb(${baseR}, ${baseG}, ${baseB})`);
      g.addColorStop(0.88, `rgb(${Math.min(165, baseR + 22)}, ${Math.min(198, baseG + 28)}, ${Math.min(238, baseB + 32)})`);
      g.addColorStop(1.0, 'rgba(10, 18, 36, 0.92)');

      ctx.fillStyle = g;
      ctx.fillRect(tx + 1.5, ry + 1, cw - 3, rh - 1.5);

      // 欧式微切角底缘亮线（凸显叠压厚度）
      ctx.fillStyle = 'rgba(196, 224, 255, 0.24)';
      ctx.fillRect(tx + 3, ry + rh - 5.5, cw - 6, 2.2);
      // 瓦缝深色阴影
      ctx.fillStyle = 'rgba(8, 14, 28, 0.78)';
      ctx.fillRect(tx, ry, 2.2, rh);
      ctx.fillRect(tx, ry + rh - 2.6, cw, 2.6);

      // 高度图：自上而下倾斜抬升形成真实阶梯压茬斜坡
      const hg = hctx.createLinearGradient(0, ry, 0, ry + rh);
      const hJit = (rng() - 0.5) * 24;
      hg.addColorStop(0.0, `rgb(${Math.max(30, 82 + hJit)}, ${Math.max(30, 82 + hJit)}, ${Math.max(30, 82 + hJit)})`);
      hg.addColorStop(0.84, `rgb(${Math.min(248, 214 + hJit)}, ${Math.min(248, 214 + hJit)}, ${Math.min(248, 214 + hJit)})`);
      hg.addColorStop(0.93, 'rgb(28, 28, 28)');
      hg.addColorStop(1.0, 'rgb(18, 18, 18)');
      hctx.fillStyle = hg;
      hctx.fillRect(tx + 1.5, ry + 1, cw - 3, rh - 1);

      // 粗糙度图：天然石板瓦含微晶岩理变化
      const rv = 112 + Math.floor(rng() * 78);
      rctx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rctx.fillRect(tx + 1.5, ry + 1, cw - 3, rh - 2);
    }
  }

  // 细微石板纵裂纹与海盐微霜
  for (let i = 0; i < 420; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    ctx.fillStyle = rng() > 0.55 ? 'rgba(215, 234, 255, 0.08)' : 'rgba(12, 22, 42, 0.12)';
    ctx.fillRect(sx, sy, 1.5 + rng() * 3, 6 + rng() * 14);
    rctx.fillStyle = rng() > 0.5 ? 'rgba(72, 72, 72, 0.22)' : 'rgba(205, 205, 205, 0.16)';
    rctx.fillRect(sx, sy, 2 + rng() * 4, 5 + rng() * 12);
  }

  const tex = finalizeCustomTex(THREE, tracker, c, { rx: 4, ry: 2 });
  const roughTex = finalizeCustomTex(THREE, tracker, rc, { rx: 4, ry: 2, repeat: true, srgb: false });
  if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
  tex.userData = {
    normalMap: createSobelNormalTex(THREE, tracker, hc, 2.8, { rx: 4, ry: 2 }),
    roughnessMap: roughTex,
  };
  return tex;
}

/** 5. 维斯特利亚公爵府冰蓝海浪家徽挂旗纹理 */
function createCrestBannerTex(THREE, tracker) {
  const w = 256;
  const h = 512;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#163c78');
  bg.addColorStop(0.55, '#1e539e');
  bg.addColorStop(1, '#102a56');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 香槟金双线边框
  ctx.strokeStyle = '#ebd082';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // 中央雪瓷六芒星冰晶纹章
  const cx = w * 0.5;
  const cy = h * 0.42;
  ctx.strokeStyle = '#dbeafe';
  ctx.lineWidth = 6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 66, cy + Math.sin(a) * 66);
    ctx.stroke();
  }
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5d67e';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 下方海浪金饰线
  ctx.strokeStyle = '#f5d67e';
  ctx.lineWidth = 4;
  for (let row = 0; row < 2; row++) {
    const baseY = 345 + row * 28;
    ctx.beginPath();
    for (let x = 44; x <= w - 44; x += 8) {
      const y = baseY + Math.sin((x - 44) * 0.12) * 8;
      if (x === 44) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return finalizeCustomTex(THREE, tracker, c, { repeat: false });
}

/* ============================================================================
 * 精雕螺旋月虹螺 3D 构造器（用于沙滩拾遗与半空星链纪念品）
 * ============================================================================ */
function createConchShellMesh(THREE, tracker, { scale = 1.0, tint = 0xfef3c7, emissive = 0x7dd3fc } = {}) {
  const g = new THREE.Group();
  const shellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: tint,
    emissive,
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  }));

  // 逐级收窄的 5 层螺旋贝壳涡旋，立体感细腻
  const whorls = [
    [0.0, 0.0, 0.22, 0.24],
    [0.14, 0.04, 0.16, 0.18],
    [0.25, 0.07, 0.11, 0.14],
    [0.33, 0.09, 0.075, 0.11],
    [0.39, 0.10, 0.045, 0.09],
  ];
  whorls.forEach(([ox, oy, r, len], idx) => {
    const seg = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(r, 12, 10)),
      shellMat
    );
    seg.scale.set(1.25, 0.92, 0.96);
    seg.position.set(ox, oy, 0);
    seg.rotation.z = idx * 0.18;
    g.add(seg);

    // 壳唇金色旋脊环
    if (idx < 3) {
      const ridge = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(r * 0.96, 0.018, 6, 14)),
        shellMat
      );
      ridge.position.set(ox - len * 0.18, oy, 0);
      ridge.rotation.y = Math.PI * 0.5;
      g.add(ridge);
    }
  });

  // 贝壳螺口内腔珠母光泽唇片
  const lip = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.18, 0.3, 10)),
    shellMat
  );
  lip.rotation.z = Math.PI * 0.52;
  lip.position.set(-0.18, -0.02, 0.02);
  g.add(lip);

  g.scale.setScalar(scale);
  return { group: g, mat: shellMat };
}

/* ============================================================================
 * 优雅双翼 3D 海鸥构造器
 * ============================================================================ */
function createSeagull(THREE, tracker, scale = 1.0) {
  const g = new THREE.Group();
  const whiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0x3b5984,
    emissiveIntensity: 0.22,
    roughness: 0.55,
  }));
  const tipMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
  }));

  const body = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.56, 6)), whiteMat);
  body.rotation.x = Math.PI * 0.5;
  g.add(body);

  const wingGeoInner = tracker.geo(new THREE.BoxGeometry(0.46, 0.035, 0.18));
  const wingGeoOuter = tracker.geo(new THREE.BoxGeometry(0.32, 0.028, 0.12));

  const leftPivot = new THREE.Group();
  leftPivot.position.set(-0.06, 0.02, 0);
  const lIn = new THREE.Mesh(wingGeoInner, whiteMat);
  lIn.position.x = -0.22;
  const lOut = new THREE.Mesh(wingGeoOuter, tipMat);
  lOut.position.set(-0.56, -0.02, 0.03);
  lOut.rotation.z = -0.18;
  leftPivot.add(lIn, lOut);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(0.06, 0.02, 0);
  const rIn = new THREE.Mesh(wingGeoInner, whiteMat);
  rIn.position.x = 0.22;
  const rOut = new THREE.Mesh(wingGeoOuter, tipMat);
  rOut.position.set(0.56, -0.02, 0.03);
  rOut.rotation.z = 0.18;
  rightPivot.add(rIn, rOut);

  g.add(leftPivot, rightPivot);
  g.scale.setScalar(scale);
  return { group: g, leftPivot, rightPivot };
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 安全克隆 worldTex 共享贴图以设置独立 repeat（严禁把原始 worldTex 直接加入 tracker.tex）
  const cloneWorldTex = (baseTex, rx = 1, ry = 1) => {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };
  const cloneOptTex = (baseTex, rx = 1, ry = 1) => {
    if (!baseTex) return null;
    return cloneWorldTex(baseTex, rx, ry);
  };

  // 动态响应集合
  const rainReactiveMats = []; // 雨天石板/露台/瓦顶粗糙度响应
  const customUpdaters = [];
  const floorMarkers = [];

  // 自绘 6 张高精细专属纹理（含石板瓦与灯塔砌石 PBR 法线/粗糙度通道）
  const cliffGrassTex = createCliffGrassTex(THREE, tracker);
  const shellSandTex = createShellSandTex(THREE, tracker);
  const basaltCliffTex = createBasaltCliffTex(THREE, tracker);
  const lighthouseStripeTex = createLighthouseStripeTex(THREE, tracker);
  const euroSlateRoofTex = createEuroSlateRoofTex(THREE, tracker);
  const crestBannerTex = createCrestBannerTex(THREE, tracker);

  // 共享复用材质（全数经由 tracker.mat 托管，PBR 通道统一安全可选链挂载）
  const stoneWallBaseTex = worldTex.stoneWall('porcelain');
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(stoneWallBaseTex, 3, 2),
    normalMap: cloneOptTex(stoneWallBaseTex?.userData?.normalMap || worldTex.normals?.ashlar, 3, 2),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: cloneOptTex(stoneWallBaseTex?.userData?.roughnessMap || worldTex.roughness?.ashlar, 3, 2),
    color: 0xf4f8ff,
    roughness: 0.66,
    metalness: 0.05,
  }));
  const porcelainTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.marble || worldTex.normals?.ashlar, 2, 2),
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: cloneOptTex(worldTex.roughness?.marble || worldTex.roughness?.ashlar, 2, 2),
    color: 0xeef4fc,
    roughness: 0.48,
    metalness: 0.08,
  }));
  const porcelainQuoinMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.ashlar, 2, 2),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: cloneOptTex(worldTex.roughness?.ashlar, 2, 2),
    color: 0xe2ebf7,
    roughness: 0.58,
    metalness: 0.06,
  }));
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: euroSlateRoofTex,
    normalMap: euroSlateRoofTex?.userData?.normalMap || cloneOptTex(worldTex.normals?.ashlar, 4, 2),
    normalScale: new THREE.Vector2(0.92, 0.92),
    roughnessMap: euroSlateRoofTex?.userData?.roughnessMap || cloneOptTex(worldTex.roughness?.ashlar, 4, 2),
    color: 0xd0e2fb,
    roughness: 0.58,
    metalness: 0.18,
  }));
  rainReactiveMats.push({ mat: slateRoofMat, dryR: 0.58, wetR: 0.20 });

  const basaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: basaltCliffTex,
    normalMap: cloneOptTex(basaltCliffTex?.userData?.normalMap || worldTex.normals?.ashlar, 3, 2),
    normalScale: new THREE.Vector2(0.68, 0.68),
    color: 0x8ea2be,
    emissive: 0x16243b,
    emissiveIntensity: 0.24,
    roughness: 0.84,
    metalness: 0.08,
  }));
  const warmWoodBase = worldTex.woodPlanks('warm');
  const weatheredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(warmWoodBase.map, 2, 1),
    normalMap: cloneOptTex(warmWoodBase?.map?.userData?.normalMap || worldTex.normals?.walnut, 2, 1),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: cloneOptTex(warmWoodBase?.map?.userData?.roughnessMap || worldTex.roughness?.walnut, 2, 1),
    color: 0xcbb69e,
    emissive: 0x2b2117,
    emissiveIntensity: 0.16,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const warmBoardwalkMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(warmWoodBase.map, 3, 2),
    normalMap: cloneOptTex(warmWoodBase?.map?.userData?.normalMap || worldTex.normals?.walnut, 3, 2),
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: cloneOptTex(warmWoodBase?.map?.userData?.roughnessMap || worldTex.roughness?.walnut, 3, 2),
    color: 0xe6cda8,
    emissive: 0x42301b,
    emissiveIntensity: 0.22,
    roughness: 0.68,
    metalness: 0.05,
  }));
  rainReactiveMats.push({ mat: warmBoardwalkMat, dryR: 0.68, wetR: 0.24 });

  // 欧式诺曼底海滨别墅精雕辅材（百叶蓝木、挑檐橡木椽、雪瓷木窗格、陶土烟囱花槽、锌铅屋脊）
  const shutterBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.walnut, 2, 3),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: cloneOptTex(worldTex.roughness?.walnut, 2, 3),
    color: 0x4878ab,
    emissive: 0x10233d,
    emissiveIntensity: 0.16,
    roughness: 0.56,
    metalness: 0.08,
  }));
  const rafterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.walnut, 2, 1),
    normalScale: new THREE.Vector2(0.45, 0.45),
    color: 0x6f533c,
    emissive: 0x1f150d,
    emissiveIntensity: 0.14,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const whiteTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.plaster || worldTex.normals?.walnut, 2, 2),
    normalScale: new THREE.Vector2(0.18, 0.18),
    color: 0xf7fbff,
    emissive: 0x223654,
    emissiveIntensity: 0.10,
    roughness: 0.46,
    metalness: 0.05,
  }));
  const terracottaMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.plaster || worldTex.normals?.ashlar, 2, 2),
    normalScale: new THREE.Vector2(0.38, 0.38),
    color: 0xc28162,
    emissive: 0x2a1810,
    emissiveIntensity: 0.14,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const leadZincMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.iron, 2, 2),
    normalScale: new THREE.Vector2(0.28, 0.28),
    color: 0x627792,
    roughness: 0.42,
    metalness: 0.68,
  }));

  // 银蓝月光轮廓边缘光自然海蚀礁岩材质（含层状岩缝苔藓渗透，消除死黑烟囱与绿煎饼）
  const moonlitReefMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: basaltCliffTex },
      uTime: { value: 0 },
      uNight: { value: 1.0 },
      uDusk: { value: 0.0 },
      uSun: { value: 0.0 },
      uFlash: { value: 0.0 },
      uRimColor: { value: new THREE.Color(0x93c5fd) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 mv = viewMatrix * wp;
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uNight;
      uniform float uDusk;
      uniform float uSun;
      uniform float uFlash;
      uniform vec3 uRimColor;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewPos);
        vec3 texCol = texture2D(uMap, vUv * vec2(1.55, 1.35)).rgb;

        // 柔和多方向受光：右上后月光主照 + 暖海天漫反射，杜绝发黑死块
        vec3 moonDir = normalize(vec3(0.42, 0.76, -0.48));
        float ndl = max(0.0, dot(N, moonDir));
        float upFace = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
        float wetBand = 1.0 - smoothstep(-3.4, -1.55, vWorldPos.y);
        float strataA = sin(vWorldPos.y * 4.4 + vWorldPos.x * 0.35 + sin(vWorldPos.z * 0.65) * 0.8);
        float strata = 0.86 + 0.14 * strataA;

        vec3 nightBase = mix(vec3(0.16, 0.23, 0.36), vec3(0.32, 0.44, 0.62), upFace * 0.72 + ndl * 0.48);
        vec3 duskBase = mix(vec3(0.28, 0.24, 0.34), vec3(0.64, 0.46, 0.44), upFace * 0.65 + ndl * 0.5);
        vec3 dayBase = mix(vec3(0.34, 0.41, 0.49), vec3(0.66, 0.72, 0.78), upFace * 0.7 + ndl * 0.5);
        vec3 litBase = nightBase * uNight + duskBase * uDusk + dayBase * uSun;
        litBase = mix(litBase, nightBase, clamp(1.0 - (uNight + uDusk + uSun), 0.0, 1.0));

        vec3 col = mix(texCol * 0.95, texCol * litBase * 2.15, 0.84) * strata;

        // 自然岩缝苔藓与高崖海风植被渗透（仅附着于高位层理平台与岩缝，绝无悬浮绿块）
        float creviceNoise = 0.5 + 0.5 * sin(vWorldPos.x * 2.3 + vWorldPos.z * 1.9 + strataA * 1.6)
          * cos(vWorldPos.x * 1.15 - vWorldPos.y * 2.8);
        float ledgeUp = smoothstep(0.56, 0.88, N.y);
        float dryElev = smoothstep(-0.35, 1.25, vWorldPos.y);
        float mossMask = ledgeUp * dryElev * smoothstep(0.34, 0.78, creviceNoise) * 0.72;
        vec3 mossNight = vec3(0.16, 0.36, 0.30);
        vec3 mossDusk = vec3(0.28, 0.38, 0.26);
        vec3 mossDay = vec3(0.24, 0.48, 0.31);
        vec3 mossCol = mossNight * uNight + mossDusk * uDusk + mossDay * uSun;
        mossCol = mix(mossCol, mossNight, clamp(1.0 - (uNight + uDusk + uSun), 0.0, 1.0));
        col = mix(col, mossCol * (0.78 + ndl * 0.55), mossMask);

        // 潮湿礁底加深微带水光 + 盐霜微带
        col *= (1.0 - wetBand * 0.26);
        float saltLine = exp(-pow((vWorldPos.y + 2.1) * 3.0, 2.0)) * 0.10;
        col += vec3(0.75, 0.86, 0.96) * saltLine;

        // 顶部自然银蓝月光轮廓边缘光（Fresnel Rim + 顶面月华高光）
        float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.25);
        float topRim = smoothstep(-2.4, 3.0, vWorldPos.y) * (0.45 + 0.55 * upFace);
        vec3 rimTint = mix(uRimColor, vec3(1.0, 0.84, 0.66), uDusk * 0.75);
        col += rimTint * (fresnel * 0.72 + pow(max(0.0, dot(N, moonDir)), 2.6) * 0.34) * topRim;

        // 远景薄雾轻度融和与闪电提亮
        float distFade = clamp((-vWorldPos.z - 12.0) / 48.0, 0.0, 0.52);
        vec3 fogTint = mix(vec3(0.11, 0.18, 0.33), vec3(0.65, 0.48, 0.5), uDusk * 0.65);
        col = mix(col, fogTint, distFade);
        col += vec3(0.65, 0.78, 1.0) * uFlash * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.iron, 2, 2),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: cloneOptTex(worldTex.roughness?.iron, 2, 2),
    color: 0x1b2332,
    roughness: 0.38,
    metalness: 0.84,
  }));
  const verdigrisMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.iron, 2, 2),
    normalScale: new THREE.Vector2(0.28, 0.28),
    color: 0x2a6966,
    roughness: 0.42,
    metalness: 0.54,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.26,
    metalness: 0.86,
  }));
  const wetCobbleBase = worldTex.wetCobble();
  const wetStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(wetCobbleBase.map, 4, 2),
    normalMap: cloneOptTex(wetCobbleBase?.map?.userData?.normalMap || worldTex.normals?.cobble, 4, 2),
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughnessMap: cloneWorldTex(wetCobbleBase.roughnessMap, 4, 2),
    color: 0xdce6f5,
    roughness: 0.72,
    metalness: 0.12,
  }));
  rainReactiveMats.push({ mat: wetStoneMat, dryR: 0.74, wetR: 0.16 });

  const pathSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.cobble || worldTex.normals?.ashlar, 2, 2),
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: 0xc2cedd,
    roughness: 0.78,
    metalness: 0.08,
  }));
  rainReactiveMats.push({ mat: pathSlateMat, dryR: 0.78, wetR: 0.18 });

  /* ==========================================================================
   * 阶段一 · 精制：无垠镜面月海、拍岸白沫 Shader、海蚀悬崖与海蚀拱门礁石群
   * ========================================================================== */

  // 1.1 宏大动态镜面月光大海（铺展在悬崖北侧 z: -4 ~ -70, y: -3.4）
  const water = H.createWaterPlane(tracker, {
    width: 122,
    depth: 66,
    deepColor: 0x051633,
    shallowColor: 0x13427a,
    moonPath: false,
  });
  water.mesh.position.set(0, -3.4, -37.2);
  group.add(water.mesh);

  // 1.1b 压实波光粼粼的银白月光海道（自定义高精碎银波光 Shader，精准衔接明月与海浪）
  const moonRoadMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.92 },
      uColorCore: { value: new THREE.Color(0xf4f9ff) },
      uColorEdge: { value: new THREE.Color(0x93c5fd) },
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
      uniform vec3 uColorCore;
      uniform vec3 uColorEdge;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      void main() {
        // vUv.y: 0 近海 -> 1 远海，月道由远及近自然收束再轻柔散开
        float y = vUv.y;
        float centerShift = sin(y * 14.0 - uTime * 1.1) * 0.018 + (y - 0.5) * 0.14;
        float halfW = mix(0.24, 0.085, smoothstep(0.0, 0.92, y));
        float dx = abs(vUv.x - 0.5 - centerShift) / halfW;

        // 压实核心银白光带 + 细腻横向碎银浪鳞
        float envelope = exp(-dx * dx * 2.65);
        float coreBand = exp(-dx * dx * 8.5);
        float waveA = sin(y * 140.0 - uTime * 3.8 + sin(vUv.x * 26.0 + uTime * 1.4) * 1.6) * 0.5 + 0.5;
        float waveB = sin(y * 230.0 - uTime * 5.2 - vUv.x * 18.0) * 0.5 + 0.5;
        float ripples = pow(waveA * 0.62 + waveB * 0.38, 2.35);

        // 零星跳跃的碎银高光微点
        vec2 cell = floor(vec2(vUv.x * 64.0, y * 130.0 - uTime * 2.6));
        float sp = step(0.86, hash(cell)) * pow(waveA, 1.6) * envelope;

        float fadeY = smoothstep(0.0, 0.14, y) * smoothstep(1.0, 0.86, y);
        vec3 col = mix(uColorEdge, uColorCore, clamp(coreBand * 0.85 + ripples * 0.35, 0.0, 1.0));
        float alpha = (envelope * (0.16 + ripples * 0.68) + coreBand * 0.24 + sp * 0.55) * fadeY * uIntensity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
  }));
  const moonRoadGeo = tracker.geo(new THREE.PlaneGeometry(24, 56, 8, 24));
  moonRoadGeo.rotateX(-Math.PI * 0.5);
  const moonRoadMesh = new THREE.Mesh(moonRoadGeo, moonRoadMat);
  moonRoadMesh.position.set(5.4, -3.28, -36.5);
  group.add(moonRoadMesh);

  // 1.2 海岸线动态拍岸白沫波浪带（自定义 GLSL Shader，呼吸涌动轻拍礁底）
  const foamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.25 },
      uColor: { value: new THREE.Color(0xcceeff) },
      uOpacity: { value: 0.56 },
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
      uniform float uWind;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float speed = 1.25 + uWind * 1.6;
        float surge = sin(vUv.x * 26.0 + uTime * speed) * 0.12 + cos(vUv.x * 13.0 - uTime * 0.9) * 0.09;
        float band1 = exp(-pow((vUv.y - (0.32 + surge)) * 6.5, 2.0));
        float band2 = exp(-pow((vUv.y - (0.68 - surge * 0.8)) * 5.2, 2.0)) * 0.72;
        float lace = 0.62 + 0.38 * sin(vUv.x * 84.0 - uTime * 2.6) * cos(vUv.y * 28.0 + uTime * 1.9);
        float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float alpha = (band1 + band2) * lace * edgeX * uOpacity;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.9));
      }
    `,
  }));
  const coastFoamGeo = tracker.geo(new THREE.PlaneGeometry(58, 7.6, 32, 4));
  coastFoamGeo.rotateX(-Math.PI * 0.5);
  const coastFoam = new THREE.Mesh(coastFoamGeo, foamMat);
  coastFoam.position.set(1.5, -3.26, -8.4);
  group.add(coastFoam);

  // 1.3 远海水平线月虹极光倒影带（灯塔魔导调频后点亮天海辉映！）
  const horizonAuroraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.14 },
      uColA: { value: new THREE.Color(0x38bdf8) },
      uColB: { value: new THREE.Color(0xa78bfa) },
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
      uniform vec3 uColA;
      uniform vec3 uColB;
      varying vec2 vUv;
      void main() {
        float xFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float yFade = exp(-pow((vUv.y - 0.5) * 3.8, 2.0));
        float wave = 0.5 + 0.5 * sin(vUv.x * 22.0 - uTime * 1.4 + sin(vUv.x * 7.0 + uTime * 0.6));
        float shimmer = 0.72 + 0.28 * sin(vUv.x * 64.0 + uTime * 3.2);
        vec3 col = mix(uColA, uColB, 0.35 + 0.45 * sin(vUv.x * 8.0 + uTime * 0.7));
        float alpha = xFade * yFade * wave * shimmer * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const horizonAuroraGeo = tracker.geo(new THREE.PlaneGeometry(92, 11));
  horizonAuroraGeo.rotateX(-Math.PI * 0.5);
  const horizonAurora = new THREE.Mesh(horizonAuroraGeo, horizonAuroraMat);
  horizonAurora.position.set(2, -3.22, -46);
  group.add(horizonAurora);

  // 1.4 柔美连绵的多层海岸岬角与远山山脊（自然弧度起伏 + 大气透视渐变，彻底告别平面三角剪纸山）
  const coastalRidgeMats = [];
  const createCoastalRidgeGeo = ({
    xMin,
    xMax,
    zBase,
    bayCurve = 0.0045,
    baseY = -3.72,
    depth = 10.5,
    segsX = 48,
    segsZ = 6,
    profileFn,
  }) => {
    const geo = new THREE.PlaneGeometry(1, 1, segsX, segsZ);
    const pos = geo.attributes.position;
    const uvs = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = uvs.getX(i); // 0..1 沿海岸线横跨
      const v = uvs.getY(i); // 0 前坡入海 -> 0.52 山脊线 -> 1 后坡渐隐
      const wx = THREE.MathUtils.lerp(xMin, xMax, u);
      const ridgeH = Math.max(0, profileFn(u, wx));
      // 柔和的海岸岬角横断面：前坡舒缓入海，脊顶圆润自然，后坡顺滑收尾
      const crossEnv = Math.sin(Math.pow(v, 0.85) * Math.PI);
      const shoulder = 0.14 * Math.sin(v * Math.PI * 2.0) * (1.0 - v) * ridgeH;
      const microUndul = (Math.sin(wx * 0.18 + v * 3.1) * 0.16 + Math.cos(wx * 0.37 - v * 2.2) * 0.09) * crossEnv;
      const wy = baseY + ridgeH * Math.pow(crossEnv, 0.78) + shoulder + microUndul;
      // 沿大弧度海湾微微前弯，形成环抱海景构图
      const arcZ = zBase + (wx * wx) * bayCurve - (v - 0.35) * depth;
      pos.setXYZ(i, wx, wy, arcZ);
    }
    geo.computeVertexNormals();
    return tracker.geo(geo);
  };

  const makeCoastalRidgeMat = (layerDepth) => {
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uNight: { value: 1.0 },
        uDusk: { value: 0.0 },
        uSun: { value: 0.0 },
        uFog: { value: 0.0 },
        uFlash: { value: 0.0 },
        uLayerDepth: { value: layerDepth }, // 0 近岬 -> 1 远山
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        uniform float uDusk;
        uniform float uSun;
        uniform float uFog;
        uniform float uFlash;
        uniform float uLayerDepth;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vNormalW);
          vec3 lightDir = normalize(vec3(0.42, 0.72, -0.52));
          float ndl = clamp(dot(N, lightDir) * 0.5 + 0.5, 0.0, 1.0);
          float elev = smoothstep(-3.45, 3.8, vWorldPos.y);
          float ridgeCrest = smoothstep(0.32, 0.78, vUv.y) * smoothstep(0.95, 0.58, vUv.y);

          // 三时段空气透视色板（由近岬深邃青靛渐变至远山柔雾冰蓝）
          vec3 nightNear = mix(vec3(0.08, 0.14, 0.28), vec3(0.18, 0.29, 0.48), elev * 0.7 + ndl * 0.35);
          vec3 nightFar  = mix(vec3(0.13, 0.21, 0.38), vec3(0.28, 0.42, 0.64), elev * 0.75 + ndl * 0.25);
          vec3 duskNear  = mix(vec3(0.20, 0.17, 0.30), vec3(0.48, 0.35, 0.42), elev * 0.68 + ndl * 0.35);
          vec3 duskFar   = mix(vec3(0.34, 0.28, 0.42), vec3(0.72, 0.52, 0.50), elev * 0.72 + ndl * 0.30);
          vec3 dayNear   = mix(vec3(0.22, 0.35, 0.50), vec3(0.40, 0.56, 0.72), elev * 0.65 + ndl * 0.38);
          vec3 dayFar    = mix(vec3(0.46, 0.62, 0.80), vec3(0.68, 0.81, 0.93), elev * 0.72 + ndl * 0.25);

          vec3 cNight = mix(nightNear, nightFar, uLayerDepth);
          vec3 cDusk  = mix(duskNear, duskFar, uLayerDepth);
          vec3 cDay   = mix(dayNear, dayFar, uLayerDepth);

          float wSum = max(0.001, uNight + uDusk + uSun);
          vec3 col = (cNight * uNight + cDusk * uDusk + cDay * uSun) / wSum;

          // 柔和月光/霞光脊线轮廓微光
          vec3 rimNight = vec3(0.56, 0.76, 0.98);
          vec3 rimDusk  = vec3(0.98, 0.74, 0.56);
          vec3 rimDay   = vec3(0.86, 0.94, 1.00);
          vec3 rimCol = (rimNight * uNight + rimDusk * uDusk + rimDay * uSun) / wSum;
          col += rimCol * ridgeCrest * (0.14 + (1.0 - uLayerDepth) * 0.14) * (0.55 + ndl * 0.45);

          // 山脚海雾平滑过渡 + 大气透视薄雾叠加
          float mistBase = 1.0 - smoothstep(-3.45, -1.25, vWorldPos.y);
          vec3 mistCol = (vec3(0.14, 0.23, 0.40) * uNight + vec3(0.60, 0.44, 0.48) * uDusk + vec3(0.72, 0.84, 0.96) * uSun) / wSum;
          col = mix(col, mistCol, clamp(mistBase * 0.68 + uLayerDepth * 0.28 + uFog * 0.36, 0.0, 0.88));
          col += vec3(0.58, 0.74, 1.0) * uFlash * 0.38;

          // 两侧翼端与贴水底缘柔化羽化，绝无生硬剪纸边
          float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
          float alpha = sideFade * mix(0.96, 0.68, uLayerDepth);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    coastalRidgeMats.push(mat);
    return mat;
  };

  // 三层左右对称舒展的连绵海湾岬角与远山（中央开阔海道与月虹地平线 100% 留白）
  const coastalRidgeSpecs = [
    // 层1 · 西侧中远海岬（起伏圆润双肩岬角，坡脚优雅伸入海面）
    {
      layerDepth: 0.18,
      xMin: -58, xMax: -14.5, zBase: -49.5, depth: 9.5, bayCurve: 0.0038,
      profileFn: (u) => {
        const env = Math.sin(u * Math.PI);
        const h1 = 4.6 * Math.exp(-Math.pow((u - 0.42) / 0.24, 2));
        const h2 = 3.2 * Math.exp(-Math.pow((u - 0.72) / 0.18, 2));
        const h3 = 2.6 * Math.exp(-Math.pow((u - 0.18) / 0.16, 2));
        return (h1 + h2 + h3) * Math.pow(env, 0.55);
      },
    },
    // 层1 · 东侧灯塔外海岬角（层峦低伏衬托灯塔与旋转体积光束，零遮挡）
    {
      layerDepth: 0.22,
      xMin: 18.5, xMax: 60, zBase: -48.8, depth: 9.8, bayCurve: 0.0036,
      profileFn: (u) => {
        const env = Math.sin(u * Math.PI);
        const h1 = 4.9 * Math.exp(-Math.pow((u - 0.54) / 0.26, 2));
        const h2 = 3.1 * Math.exp(-Math.pow((u - 0.26) / 0.19, 2));
        const h3 = 3.4 * Math.exp(-Math.pow((u - 0.80) / 0.17, 2));
        return (h1 + h2 + h3) * Math.pow(env, 0.55);
      },
    },
    // 层2 · 西侧远景连绵山脉脊（高一级柔和弧度山岭，与层1形成空气透视叠影）
    {
      layerDepth: 0.58,
      xMin: -66, xMax: -8.5, zBase: -56.5, depth: 11.0, bayCurve: 0.0028,
      profileFn: (u) => {
        const env = Math.sin(u * Math.PI);
        const h1 = 6.8 * Math.exp(-Math.pow((u - 0.34) / 0.28, 2));
        const h2 = 4.8 * Math.exp(-Math.pow((u - 0.64) / 0.22, 2));
        const h3 = 2.2 * Math.exp(-Math.pow((u - 0.84) / 0.14, 2));
        return (h1 + h2 + h3) * Math.pow(env, 0.6);
      },
    },
    // 层2 · 东侧远景连绵海岸山岭
    {
      layerDepth: 0.62,
      xMin: 13.0, xMax: 68, zBase: -57.2, depth: 11.2, bayCurve: 0.0028,
      profileFn: (u) => {
        const env = Math.sin(u * Math.PI);
        const h1 = 7.2 * Math.exp(-Math.pow((u - 0.62) / 0.27, 2));
        const h2 = 4.6 * Math.exp(-Math.pow((u - 0.34) / 0.21, 2));
        const h3 = 2.6 * Math.exp(-Math.pow((u - 0.16) / 0.14, 2));
        return (h1 + h2 + h3) * Math.pow(env, 0.6);
      },
    },
    // 层3 · 极远海天烟波低山剪影（淡雾微蓝柔线，自然过渡至全景海天）
    {
      layerDepth: 0.92,
      xMin: -70, xMax: -4.0, zBase: -62.8, depth: 9.0, bayCurve: 0.0018,
      profileFn: (u) => Math.sin(u * Math.PI) * (3.6 + 2.8 * Math.sin(u * Math.PI * 2.4 + 0.5) * 0.5 + 1.8 * Math.exp(-Math.pow((u - 0.52) / 0.24, 2))),
    },
    {
      layerDepth: 0.94,
      xMin: 10.5, xMax: 72, zBase: -63.0, depth: 9.0, bayCurve: 0.0018,
      profileFn: (u) => Math.sin(u * Math.PI) * (3.8 + 2.6 * Math.cos(u * Math.PI * 2.2 - 0.4) * 0.5 + 2.1 * Math.exp(-Math.pow((u - 0.46) / 0.24, 2))),
    },
  ];
  const coastalRidgeGroup = new THREE.Group();
  coastalRidgeGroup.name = 'coastal_mountain_ridges';
  coastalRidgeSpecs.forEach((spec) => {
    const geo = createCoastalRidgeGeo(spec);
    const mat = makeCoastalRidgeMat(spec.layerDepth);
    const mesh = new THREE.Mesh(geo, mat);
    coastalRidgeGroup.add(mesh);
  });
  group.add(coastalRidgeGroup);

  // 远航孤帆剪影（带暖黄桅灯缓慢滑过远海）
  const shipGroup = new THREE.Group();
  const hull = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.6, 0.55, 0.85)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a2236, roughness: 0.85 }))
  );
  const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.05, 2.7, 6)), weatheredWoodMat);
  mast.position.y = 1.45;
  const sail = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.5, 2.0)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbe6f6, side: THREE.DoubleSide, roughness: 0.78 }))
  );
  sail.position.set(0.15, 1.55, 0.06);
  const mastLampMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd27d,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mastLamp = new THREE.Sprite(mastLampMat);
  mastLamp.position.set(0, 2.75, 0);
  mastLamp.scale.set(1.25, 1.25, 1);
  shipGroup.add(hull, mast, sail, mastLamp);
  shipGroup.position.set(-14, -3.1, -38);
  group.add(shipGroup);

  // 1.5 自然起伏海蚀岩崖与礁石群（带银蓝月光轮廓边缘光、层次岩岭、天然海蚀穹门与浪花光环）
  const seaStacksGroup = new THREE.Group();
  const reefHaloMats = [];
  const createReefHalo = (x, z, scaleX, scaleZ) => {
    const m = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xcbe9ff,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.75, 1.25, 24)), m);
    ring.rotation.x = -Math.PI * 0.5;
    ring.scale.set(scaleX, scaleZ, 1);
    ring.position.set(x, -3.27, z);
    seaStacksGroup.add(ring);
    reefHaloMats.push({ mat: m, mesh: ring, baseSX: scaleX, baseSZ: scaleZ, phase: x * 0.7 });
  };

  // 有机多面层理海蚀礁岩几何构造器（层状岩阶与节理棱面，彻底告别圆锥/方盒与平扁绿煎饼）
  const makeSculptedRockGeo = (rx, ry, rz, seed, strataAmp = 0.16) => {
    const geo = new THREE.IcosahedronGeometry(1.0, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      // 阶梯状沉积/玄武岩水平层理 + 垂直海蚀裂隙
      const stepStrata = Math.sin(y * 8.6 + seed) * strataAmp + Math.sin(y * 16.5 + seed * 1.9) * (strataAmp * 0.35);
      const strata = 1.0 + stepStrata + 0.11 * Math.cos(x * 4.8 - z * 4.1 + seed * 1.7);
      const crag = 1.0 + 0.13 * Math.sin((x * 1.3 + z) * 5.6 + seed * 2.3);
      // 底部宽稳入海，顶部形成自然微阶岩冠
      const taper = y > 0 ? (1.0 - y * 0.24) : (1.0 + Math.abs(y) * 0.24);
      x *= rx * strata * taper;
      y *= ry * (y < 0 ? 0.72 : 1.0) * crag;
      z *= rz * strata * taper;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return tracker.geo(geo);
  };

  // 层状海蚀冠岩块构造器（自然起伏岩台与风化岩片，替代海蚀拱门顶部的平扁绿煎饼）
  const makeStratifiedLedgeGeo = (rx, ry, rz, seed) => {
    const geo = new THREE.IcosahedronGeometry(1.0, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      // 阶梯层理削切，塑造真实海蚀沉积岩板质感
      const shelf = Math.tanh(y * 2.4) * 0.55 + y * 0.45;
      const chip = 1.0 + 0.18 * Math.sin(x * 5.8 + z * 4.2 + seed) + 0.12 * Math.cos(y * 9.5 + seed * 1.4);
      const crestLift = y > 0.1 ? (0.82 + 0.28 * Math.sin(x * 3.1 + seed * 2.1)) : 1.0;
      pos.setXYZ(i, x * rx * chip, shelf * ry * crestLift, z * rz * chip);
    }
    geo.computeVertexNormals();
    return tracker.geo(geo);
  };

  // 岩缝苔藓与细密海风灌木簇构造器（贴嵌岩缝生长，零平扁塑料绿饼）
  const reefFloraAnimators = [];
  const reefCreviceGrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b7654,
    emissive: 0x16382b,
    emissiveIntensity: 0.26,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));
  const reefCreviceBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbfe3ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.28,
    roughness: 0.65,
  }));
  const addReefCreviceFlora = (parent, spots, seedBase = 710) => {
    spots.forEach(([fx, fy, fz, scale, style], idx) => {
      // 1. 贴合岩缝的精细多层手绘海风灌木簇（优先调用 H.createLayeredFoliageCluster）
      if (typeof H.createLayeredFoliageCluster === 'function') {
        const shrub = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: style || (idx % 2 === 0 ? 'ivy' : 'frostBloom'),
          width: 0.88 * scale,
          height: 0.56 * scale,
          depth: 0.72 * scale,
          layers: 5,
          swayAmp: 0.062,
          seed: seedBase + idx * 17,
          withShadow: false,
        });
        shrub.position.set(fx, fy - 0.08, fz);
        shrub.rotation.z = -0.10; // 顺海风略倾
        parent.add(shrub);
        reefFloraAnimators.push(shrub);
      }
      // 2. 簇生细密弯折海风草叶与零星海岸小白花（增强近中景岩缝植被轮廓剪影）
      const tuftGroup = new THREE.Group();
      tuftGroup.position.set(fx, fy - 0.05, fz);
      const rngT = makeRng(seedBase * 13 + idx * 97);
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2 + rngT() * 0.5;
        const bh = (0.34 + rngT() * 0.28) * scale;
        const blade = new THREE.Mesh(
          tracker.geo(new THREE.PlaneGeometry(0.16 * scale, bh, 1, 2)),
          reefCreviceGrassMat
        );
        blade.position.set(Math.cos(a) * 0.14 * scale, bh * 0.42, Math.sin(a) * 0.11 * scale);
        blade.rotation.set((rngT() - 0.5) * 0.35, a, -0.18 + (rngT() - 0.5) * 0.25);
        tuftGroup.add(blade);
      }
      if (idx % 2 === 1) {
        for (let fl = 0; fl < 3; fl++) {
          const dot = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055 * scale, 0)), reefCreviceBloomMat);
          dot.position.set((rngT() - 0.5) * 0.34 * scale, (0.24 + rngT() * 0.18) * scale, (rngT() - 0.5) * 0.26 * scale);
          tuftGroup.add(dot);
        }
      }
      parent.add(tuftGroup);
    });
  };

  // (a) 优雅的天然海蚀穹门礁崖（弧形连贯层状石拱 + 自然起伏海蚀冠岩块 + 岩缝细密海风灌木簇）
  const archReef = new THREE.Group();
  archReef.position.set(1.6, -3.45, -21.8);
  const archNodes = [
    { x: -3.2, y: 1.5, z: 0.35, rx: 2.35, ry: 2.25, rz: 1.85, s: 1.1 },
    { x: -2.55, y: 3.35, z: 0.1, rx: 1.65, ry: 2.1, rz: 1.45, s: 2.4 },
    { x: -1.35, y: 4.85, z: -0.05, rx: 1.65, ry: 1.25, rz: 1.35, s: 3.7 },
    { x: 0.15, y: 5.35, z: -0.1, rx: 1.95, ry: 1.12, rz: 1.38, s: 4.9 },
    { x: 1.65, y: 4.65, z: -0.18, rx: 1.6, ry: 1.35, rz: 1.35, s: 6.2 },
    { x: 2.75, y: 3.05, z: -0.25, rx: 1.85, ry: 2.25, rz: 1.55, s: 7.5 },
    { x: 3.8, y: 1.35, z: -0.35, rx: 2.65, ry: 2.15, rz: 2.05, s: 8.8 },
    // 两侧低矮伸入海面的斜卧礁尾与浪蚀岩台
    { x: -5.3, y: 0.65, z: 0.75, rx: 2.15, ry: 1.05, rz: 1.55, s: 9.4 },
    { x: 6.1, y: 0.72, z: -0.65, rx: 2.45, ry: 1.18, rz: 1.75, s: 10.6 },
  ];
  archNodes.forEach((n) => {
    const rock = new THREE.Mesh(makeSculptedRockGeo(n.rx, n.ry, n.rz, n.s), moonlitReefMat);
    rock.position.set(n.x, n.y, n.z);
    archReef.add(rock);
  });
  // 自然起伏的层状海蚀冠岩块与侧肩悬岩片（彻底取代原先 3 块平扁绿色煎饼！）
  const archCrownSlabs = [
    [-1.75, 5.45, 0.08, 1.32, 0.62, 0.98, 14.2, 0.16],
    [-0.45, 5.95, -0.04, 1.48, 0.74, 1.06, 17.5, -0.08],
    [0.92, 5.72, -0.12, 1.36, 0.64, 0.96, 20.8, -0.18],
    [2.18, 4.92, -0.18, 1.18, 0.56, 0.92, 23.4, -0.26],
    [-3.45, 2.72, 0.42, 1.15, 0.48, 0.88, 26.1, 0.24],
    [4.45, 2.25, -0.42, 1.28, 0.52, 0.95, 28.9, -0.22],
  ];
  archCrownSlabs.forEach(([sx, sy, sz, rx, ry, rz, sd, rzTilt]) => {
    const slab = new THREE.Mesh(makeStratifiedLedgeGeo(rx, ry, rz, sd), moonlitReefMat);
    slab.position.set(sx, sy, sz);
    slab.rotation.z = rzTilt;
    archReef.add(slab);
  });
  // 贴嵌于海蚀拱门岩缝中的细密海风灌木簇与微光海苔花丛
  addReefCreviceFlora(archReef, [
    [-1.65, 5.78, 0.12, 0.92, 'ivy'],
    [-0.38, 6.28, -0.02, 1.05, 'oak'],
    [0.78, 6.04, -0.10, 0.88, 'frostBloom'],
    [2.05, 5.22, -0.16, 0.78, 'ivy'],
    [-2.75, 4.22, 0.22, 0.74, 'frostBloom'],
  ], 710);
  seaStacksGroup.add(archReef);
  createReefHalo(1.6, -21.8, 6.4, 3.2);

  // (b) 错落起伏的自然海蚀岩崖与礁石群（层状岩台 + 岩缝海风灌木，零绿色煎饼）
  const reefClusterSpecs = [
    // 左侧远海低伏层叠海蚀岩岬
    {
      x: -11.4, z: -20.5, haloX: 5.4, haloZ: 3.1,
      parts: [
        [0.0, 1.5, 0.0, 3.1, 2.35, 2.1, 12.1],
        [-2.2, 2.4, -0.35, 2.1, 2.55, 1.65, 13.7],
        [2.4, 0.95, 0.45, 2.25, 1.35, 1.55, 15.2],
        [-4.2, 0.72, 0.25, 1.9, 1.15, 1.4, 16.8],
      ],
      ledges: [
        [-2.15, 4.08, -0.28, 1.18, 0.56, 0.88, 18.2],
        [0.15, 3.05, 0.06, 1.32, 0.52, 0.94, 19.6],
      ],
      flora: [
        [-2.05, 4.34, -0.24, 0.86, 'ivy'],
        [0.25, 3.30, 0.08, 0.82, 'frostBloom'],
      ],
    },
    // 中左深海月影双峰礁岭
    {
      x: -5.2, z: -29.2, haloX: 4.8, haloZ: 2.6,
      parts: [
        [0.0, 2.1, 0.0, 3.4, 3.05, 2.2, 21.4],
        [2.7, 1.2, 0.3, 2.4, 1.85, 1.75, 22.9],
        [-2.8, 0.85, -0.2, 2.1, 1.35, 1.65, 24.3],
      ],
      ledges: [
        [-0.08, 4.26, 0.02, 1.26, 0.60, 0.90, 25.8],
        [2.45, 2.42, 0.25, 1.05, 0.44, 0.82, 27.1],
      ],
      flora: [
        [0.02, 4.56, 0.04, 0.84, 'oak'],
      ],
    },
    // 右侧灯塔外海低伏伴礁群（衬托灯塔海角，不遮挡灯塔与旋转光束）
    {
      x: 18.8, z: -24.8, haloX: 4.6, haloZ: 2.5,
      parts: [
        [0.0, 1.4, 0.0, 3.0, 2.2, 2.0, 31.2],
        [2.4, 2.0, -0.4, 2.1, 2.45, 1.65, 32.8],
        [-2.5, 0.7, 0.4, 2.0, 1.15, 1.5, 34.1],
      ],
      ledges: [
        [2.32, 3.62, -0.36, 1.16, 0.54, 0.84, 35.5],
      ],
      flora: [
        [2.28, 3.88, -0.34, 0.80, 'ivy'],
      ],
    },
    // 近海零星卧礁（增加前景-中景海面节奏感）
    {
      x: -3.2, z: -13.6, haloX: 2.8, haloZ: 1.8,
      parts: [
        [0.0, 0.42, 0.0, 1.65, 0.82, 1.2, 41.5],
        [1.25, 0.25, 0.25, 1.05, 0.55, 0.9, 43.1],
      ],
      ledges: [],
      flora: [],
    },
  ];

  reefClusterSpecs.forEach((rc, rci) => {
    const cg = new THREE.Group();
    cg.position.set(rc.x, -3.45, rc.z);
    rc.parts.forEach(([px, py, pz, rx, ry, rz, sd]) => {
      const mesh = new THREE.Mesh(makeSculptedRockGeo(rx, ry, rz, sd), moonlitReefMat);
      mesh.position.set(px, py, pz);
      cg.add(mesh);
    });
    rc.ledges.forEach(([lx, ly, lz, rx, ry, rz, sd]) => {
      const slab = new THREE.Mesh(makeStratifiedLedgeGeo(rx, ry, rz, sd), moonlitReefMat);
      slab.position.set(lx, ly, lz);
      cg.add(slab);
    });
    if (rc.flora.length) {
      addReefCreviceFlora(cg, rc.flora, 780 + rci * 37);
    }
    seaStacksGroup.add(cg);
    createReefHalo(rc.x, rc.z, rc.haloX, rc.haloZ);
  });

  if (reefFloraAnimators.length) {
    customUpdaters.push((dt, elapsed, env) => {
      for (let i = 0; i < reefFloraAnimators.length; i++) {
        reefFloraAnimators[i].update(elapsed, env);
      }
    });
  }

  // (c) 右侧中远景灯塔专属玄武岩海角岬岩（x: 12.4, z: -12.6，拔海而起稳稳托举月虹灯塔）
  const headlandGroup = new THREE.Group();
  headlandGroup.position.set(12.4, -3.45, -12.6);
  const headlandParts = [
    [0.0, 1.35, 0.0, 4.4, 2.55, 4.1, 51.2],
    [-3.1, 0.95, 1.6, 2.75, 1.95, 2.45, 52.8],
    [3.2, 0.85, 0.85, 2.85, 1.85, 2.4, 54.4],
    [0.4, 0.72, -3.1, 3.1, 1.65, 2.2, 56.1],
    [-1.4, 1.65, 2.8, 2.35, 2.15, 2.25, 57.6],
  ];
  headlandParts.forEach(([px, py, pz, rx, ry, rz, sd]) => {
    const rock = new THREE.Mesh(makeSculptedRockGeo(rx, ry, rz, sd), moonlitReefMat);
    rock.position.set(px, py, pz);
    headlandGroup.add(rock);
  });
  seaStacksGroup.add(headlandGroup);
  createReefHalo(12.4, -12.6, 5.8, 5.2);

  group.add(seaStacksGroup);

  // 1.6 悬崖主体地形与绝壁岩体（贯穿全长 x: -25 ~ +26）
  const grassGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cliffGrassTex,
    color: 0xa2cfa4,
    roughness: 0.88,
    metalness: 0.02,
  }));
  // 主可行走草甸悬崖顶面
  const cliffTopGeo = tracker.geo(new THREE.PlaneGeometry(54, 13.5, 28, 8));
  cliffTopGeo.rotateX(-Math.PI * 0.5);
  const posAttr = cliffTopGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    // 中段花海与北缘微起伏，步行主道区域保持平坦顺滑便于角色站立
    const walkZone = Math.abs(vz - 0.2) < 2.2 ? 0 : 1;
    const hill = Math.sin(vx * 0.22) * 0.18 + Math.cos(vz * 0.45) * 0.12;
    const eastRise = vx > 15.5 && vz < -3.2 ? (vx - 15.5) * 0.08 : 0;
    posAttr.setY(i, hill * walkZone * 0.7 + eastRise - 0.04);
  }
  cliffTopGeo.computeVertexNormals();
  const cliffTopMesh = new THREE.Mesh(cliffTopGeo, grassGroundMat);
  cliffTopMesh.position.set(0.5, 0, -0.3);
  cliffTopMesh.receiveShadow = true;
  group.add(cliffTopMesh);

  // 北侧直坠入海的玄武岩峭壁裙体（严格藏于草坪之下 y <= -0.22，杜绝刺穿地表黑方块）
  const cliffBlocks = [
    [-20.5, -2.4, -5.6, 10.5, 4.1, 4.4],
    [-11.5, -2.5, -5.9, 8.8, 4.2, 4.2],
    [-2.5, -2.45, -5.8, 10.6, 4.2, 4.4],
    [6.8, -2.45, -5.8, 9.8, 4.2, 4.4],
    [16.8, -2.35, -6.2, 12.6, 4.2, 5.2],
    [24.2, -2.4, -5.2, 6.8, 4.2, 6.2],
  ];
  cliffBlocks.forEach(([x, y, z, w, h, d], idx) => {
    const block = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), moonlitReefMat);
    block.position.set(x, y, z);
    block.rotation.y = ((idx % 3) - 1) * 0.04;
    block.receiveShadow = true;
    group.add(block);
    // 崖面突出棱岩装饰
    const crag = new THREE.Mesh(makeSculptedRockGeo(2.3, 1.4, 1.2, 60 + idx * 3.1), moonlitReefMat);
    crag.position.set(x + (idx % 2 === 0 ? -1.4 : 1.5), -2.05, z - d * 0.42);
    group.add(crag);
  });

  // 1.7 盘旋海鸥群（7只可扇翼滑翔 3D 海鸥，支持眺望交互触发低飞掠海！）
  const seagulls = [];
  let gullSwoopTimer = 0;
  for (let i = 0; i < 7; i++) {
    const gull = createSeagull(THREE, tracker, 0.78 + (i % 3) * 0.14);
    const orbit = {
      gull,
      cx: -3 + (i % 4) * 5.8,
      cz: -16 - (i % 3) * 4.5,
      rx: 6.2 + (i % 3) * 3.1,
      rz: 3.4 + (i % 2) * 2.2,
      baseY: 5.4 + (i % 4) * 1.65,
      speed: 0.34 + (i % 3) * 0.09,
      phase: (i / 7) * Math.PI * 2,
      flapSpeed: 5.8 + (i % 3) * 1.1,
    };
    group.add(gull.group);
    seagulls.push(orbit);
  }

  /* ==========================================================================
   * 阶段二 · 再精细化（西段）：维斯特利亚雪白海滨别墅露台 & 白沙贝壳湾
   * ========================================================================== */

  // 2.1 诺曼底/地中海风格雪白石砌海滨别墅（转角石隅石 + 勒脚腰线檐口 + 真3D凹进法式百叶落地窗 + 压茬石板瓦老虎窗烟囱风标屋顶 + 古典柱与白色木栏杆）
  const villaGroup = new THREE.Group();
  villaGroup.position.set(-16.8, 0, -4.9);

  // (a) 两阶石材台基与粗石勒脚（Rusticated Stone Plinth & Dado）
  const villaPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.48, 0.52, 4.92)), porcelainTrimMat);
  villaPlinth.position.set(0, 0.26, 0.02);
  villaPlinth.receiveShadow = true;
  const plinthWaterTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.66, 0.11, 5.06)), porcelainQuoinMat);
  plinthWaterTable.position.set(0, 0.55, 0.02);
  const villaDado = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.74, 0.42, 3.92)), porcelainQuoinMat);
  villaDado.position.set(0, 0.72, -0.44);
  const villaDadoCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.86, 0.09, 4.02)), porcelainTrimMat);
  villaDadoCap.position.set(0, 0.94, -0.44);
  villaGroup.add(villaPlinth, plinthWaterTable, villaDado, villaDadoCap);

  // (b) 真 3D 凹进窗洞的主楼砌石墙体（后主墙 + 4 根正面窗间壁墩 + 窗下裙墙 + 窗上拱楣墙，形成 0.36m 真实窗洞纵深）
  const villaBackBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.6, 5.18, 3.45)), porcelainStoneMat);
  villaBackBody.position.set(0, 3.16, -0.60); // 前内面 z = +1.125
  villaBackBody.castShadow = true;
  villaBackBody.receiveShadow = true;
  villaGroup.add(villaBackBody);

  // 正面 4 道窗间实心石壁墩（z: +1.125 ~ +1.48，厚 0.355m）
  [
    [-4.72, 1.16],
    [-1.65, 1.62],
    [1.65, 1.62],
    [4.72, 1.16],
  ].forEach(([px, pw]) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, 5.12, 0.36)), porcelainStoneMat);
    pier.position.set(px, 3.12, 1.30);
    pier.castShadow = true;
    pier.receiveShadow = true;
    villaGroup.add(pier);
  });
  // 窗下裙墙与窗上眉墙（完整围合 3 处真 3D 凹进法式落地窗洞）
  const frontApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.6, 0.40, 0.36)), porcelainStoneMat);
  frontApron.position.set(0, 0.72, 1.30);
  const frontHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.6, 1.12, 0.36)), porcelainStoneMat);
  frontHeader.position.set(0, 5.14, 1.30);
  villaGroup.add(frontApron, frontHeader);

  // (c) 立体转角石隅石（Corner Quoins · 四角交错长短雕石，强化法式滨海庄园轮廓）
  const quoinLongGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.34, 0.32));
  const quoinShortGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.34, 0.54));
  const cornerCoords = [
    [-5.26, 1.44, -1, 1],
    [5.26, 1.44, 1, 1],
    [-5.26, -2.28, -1, -1],
    [5.26, -2.28, 1, -1],
  ];
  for (let row = 0; row < 11; row++) {
    const qy = 1.12 + row * 0.40;
    const isLongX = row % 2 === 0;
    cornerCoords.forEach(([cx, cz, sx, sz]) => {
      const q = new THREE.Mesh(isLongX ? quoinLongGeo : quoinShortGeo, porcelainQuoinMat);
      q.position.set(
        cx + sx * (isLongX ? -0.14 : -0.02),
        qy,
        cz + sz * (isLongX ? -0.02 : -0.14)
      );
      q.castShadow = true;
      villaGroup.add(q);
    });
  }

  // (d) 雕花腰线与多阶齿饰古典檐口（Belt Course + Classical Entablature & Dentils）
  const beltSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 4.02)), porcelainTrimMat);
  beltSideL.position.set(-5.34, 3.86, -0.42);
  const beltSideR = beltSideL.clone();
  beltSideR.position.x = 5.34;
  const beltBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.84, 0.16, 0.16)), porcelainTrimMat);
  beltBack.position.set(0, 3.86, -2.36);
  villaGroup.add(beltSideL, beltSideR, beltBack);
  // 正面窗间腰线（精准断开于 3 扇落地窗洞外）
  [[-4.72, 1.24], [-1.65, 1.66], [1.65, 1.66], [4.72, 1.24]].forEach(([px, pw]) => {
    const bSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, 0.16, 0.14)), porcelainTrimMat);
    bSeg.position.set(px, 3.86, 1.50);
    villaGroup.add(bSeg);
  });

  const architrave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.16, 0.18, 4.56)), porcelainTrimMat);
  architrave.position.set(0, 5.56, 0.04);
  const frieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.94, 0.22, 4.38)), brassMat);
  frieze.position.set(0, 5.74, 0.04);
  const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.62, 0.22, 4.92)), porcelainTrimMat);
  cornice.position.set(0, 5.99, 0.04);
  villaGroup.add(architrave, frieze, cornice);

  // 檐口底缘 3D 齿饰列（Front + East/West Dentil Blocks）
  const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.12, 0.16));
  for (let i = 0; i < 24; i++) {
    const dx = -5.45 + (i / 23) * 10.90;
    const d = new THREE.Mesh(dentilGeo, porcelainTrimMat);
    d.position.set(dx, 5.87, 2.34);
    villaGroup.add(d);
  }
  for (let i = 0; i < 10; i++) {
    const dz = -2.18 + (i / 9) * 4.44;
    [-5.64, 5.64].forEach((dx) => {
      const d = new THREE.Mesh(dentilGeo, porcelainTrimMat);
      d.position.set(dx, 5.87, dz);
      villaGroup.add(d);
    });
  }

  // (e) 欧式海滨别墅屋顶：真四坡压茬石板瓦 + 外露挑檐木椽头 + 金属斜脊花脊 + 3 座海景老虎窗 + 石砌壁炉烟囱 + 金属屋脊风标
  const roofZCenter = -0.15;
  const roofY0 = 6.10;
  const roofY1 = 9.28;
  const roofHX = 6.18;
  const roofHZ = 2.84;
  const ridgeRX = 3.36;

  // 构建四坡梯形屋面 BufferGeometry（每坡水平铺瓦 UV，零穿帮零翻转）
  const createHippedRoofGeo = () => {
    const fl = [-roofHX, roofY0, roofZCenter + roofHZ];
    const fr = [roofHX, roofY0, roofZCenter + roofHZ];
    const br = [roofHX, roofY0, roofZCenter - roofHZ];
    const bl = [-roofHX, roofY0, roofZCenter - roofHZ];
    const rl = [-ridgeRX, roofY1, roofZCenter];
    const rr = [ridgeRX, roofY1, roofZCenter];
    const slopeLen = Math.hypot(roofY1 - roofY0, roofHZ);
    const hipSlopeLen = Math.hypot(roofY1 - roofY0, roofHX - ridgeRX);

    const verts = [];
    const uvs = [];
    const pushTri = (a, b, c, ua, ub, uc) => {
      verts.push(...a, ...b, ...c);
      uvs.push(...ua, ...ub, ...uc);
    };
    // 前坡 (+Z)
    pushTri(fl, fr, rr, [0, 0], [roofHX * 0.5, 0], [(roofHX + ridgeRX) * 0.25, slopeLen * 0.42]);
    pushTri(fl, rr, rl, [0, 0], [(roofHX + ridgeRX) * 0.25, slopeLen * 0.42], [(roofHX - ridgeRX) * 0.25, slopeLen * 0.42]);
    // 后坡 (-Z)
    pushTri(br, bl, rl, [0, 0], [roofHX * 0.5, 0], [(roofHX + ridgeRX) * 0.25, slopeLen * 0.42]);
    pushTri(br, rl, rr, [0, 0], [(roofHX + ridgeRX) * 0.25, slopeLen * 0.42], [(roofHX - ridgeRX) * 0.25, slopeLen * 0.42]);
    // 东斜坡 (+X)
    pushTri(fr, br, rr, [0, 0], [roofHZ * 0.5, 0], [roofHZ * 0.25, hipSlopeLen * 0.42]);
    // 西斜坡 (-X)
    pushTri(bl, fl, rl, [0, 0], [roofHZ * 0.5, 0], [roofHZ * 0.25, hipSlopeLen * 0.42]);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return tracker.geo(g);
  };

  const villaRoof = new THREE.Mesh(createHippedRoofGeo(), slateRoofMat);
  villaRoof.castShadow = true;
  villaRoof.receiveShadow = true;
  villaGroup.add(villaRoof);

  // 挑檐底部木封檐板与四周半圆锌铅檐沟（Soffit + Fascia + Gutters）
  const roofSoffit = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofHX * 2 - 0.14, 0.08, roofHZ * 2 - 0.14)), rafterWoodMat);
  roofSoffit.position.set(0, roofY0 - 0.04, roofZCenter);
  const gutterFront = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, roofHX * 2 + 0.08, 8)), leadZincMat);
  gutterFront.rotation.z = Math.PI * 0.5;
  gutterFront.position.set(0, roofY0 - 0.02, roofZCenter + roofHZ + 0.05);
  const gutterBack = gutterFront.clone();
  gutterBack.position.z = roofZCenter - roofHZ - 0.05;
  const gutterEast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, roofHZ * 2 + 0.08, 8)), leadZincMat);
  gutterEast.rotation.x = Math.PI * 0.5;
  gutterEast.position.set(roofHX + 0.05, roofY0 - 0.02, roofZCenter);
  const gutterWest = gutterEast.clone();
  gutterWest.position.x = -roofHX - 0.05;
  villaGroup.add(roofSoffit, gutterFront, gutterBack, gutterEast, gutterWest);

  // 外露挑檐木椽头（Exposed Wooden Rafter Tails · 前后各 22 根、左右各 10 根）
  const rafterFrontGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.13, 0.56));
  for (let i = 0; i < 22; i++) {
    const rx = -5.78 + (i / 21) * 11.56;
    const rfF = new THREE.Mesh(rafterFrontGeo, rafterWoodMat);
    rfF.position.set(rx, roofY0 - 0.11, roofZCenter + roofHZ - 0.18);
    rfF.rotation.x = 0.22;
    const rfB = new THREE.Mesh(rafterFrontGeo, rafterWoodMat);
    rfB.position.set(rx, roofY0 - 0.11, roofZCenter - roofHZ + 0.18);
    rfB.rotation.x = -0.22;
    villaGroup.add(rfF, rfB);
  }
  const rafterSideGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.13, 0.095));
  for (let i = 0; i < 10; i++) {
    const rz = roofZCenter - 2.38 + (i / 9) * 4.76;
    const rfE = new THREE.Mesh(rafterSideGeo, rafterWoodMat);
    rfE.position.set(roofHX - 0.18, roofY0 - 0.11, rz);
    rfE.rotation.z = -0.22;
    const rfW = new THREE.Mesh(rafterSideGeo, rafterWoodMat);
    rfW.position.set(-roofHX + 0.18, roofY0 - 0.11, rz);
    rfW.rotation.z = 0.22;
    villaGroup.add(rfE, rfW);
  }

  // 压茬斜坡石板瓦 3D 阶梯瓦垄棱线（6 层水平叠压瓦棱，月光下立体层次分明）
  for (let c = 1; c <= 6; c++) {
    const f = c / 7;
    const cy = roofY0 + (roofY1 - roofY0) * f;
    const cxH = roofHX + (ridgeRX - roofHX) * f;
    const czH = roofHZ * (1 - f);
    const frontLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cxH * 2, 0.055, 0.08)), slateRoofMat);
    frontLedge.position.set(0, cy, roofZCenter + czH + 0.015);
    frontLedge.rotation.x = 0.25;
    const backLedge = frontLedge.clone();
    backLedge.position.z = roofZCenter - czH - 0.015;
    backLedge.rotation.x = -0.25;
    const eastLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.055, czH * 2)), slateRoofMat);
    eastLedge.position.set(cxH + 0.015, cy, roofZCenter);
    eastLedge.rotation.z = -0.25;
    const westLedge = eastLedge.clone();
    westLedge.position.x = -cxH - 0.015;
    westLedge.rotation.z = 0.25;
    villaGroup.add(frontLedge, backLedge, eastLedge, westLedge);
  }

  // 四道锌铅斜脊瓦扣（Hip Ridge Roll Caps）+ 主脊锌铅扣瓦与雕花金属花脊（Cresting）
  const hipUp = new THREE.Vector3(0, 1, 0);
  [
    [[-roofHX, roofY0, roofZCenter + roofHZ], [-ridgeRX, roofY1, roofZCenter]],
    [[roofHX, roofY0, roofZCenter + roofHZ], [ridgeRX, roofY1, roofZCenter]],
    [[roofHX, roofY0, roofZCenter - roofHZ], [ridgeRX, roofY1, roofZCenter]],
    [[-roofHX, roofY0, roofZCenter - roofHZ], [-ridgeRX, roofY1, roofZCenter]],
  ].forEach(([pA, pB]) => {
    const vA = new THREE.Vector3(...pA);
    const vB = new THREE.Vector3(...pB);
    const dir = vB.clone().sub(vA);
    const len = dir.length();
    const roll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, len, 8)), leadZincMat);
    roll.position.copy(vA).add(vB).multiplyScalar(0.5);
    roll.quaternion.setFromUnitVectors(hipUp, dir.normalize());
    villaGroup.add(roll);
  });

  const ridgeCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, ridgeRX * 2 + 0.16, 8)), leadZincMat);
  ridgeCap.rotation.z = Math.PI * 0.5;
  ridgeCap.position.set(0, roofY1 + 0.03, roofZCenter);
  const ridgeRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ridgeRX * 2 - 0.2, 0.04, 0.04)), brassMat);
  ridgeRail.position.set(0, roofY1 + 0.26, roofZCenter);
  villaGroup.add(ridgeCap, ridgeRail);
  for (let i = 0; i < 13; i++) {
    const fx = -ridgeRX + 0.25 + (i / 12) * (ridgeRX * 2 - 0.5);
    const spike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.26, 5)), brassMat);
    spike.position.set(fx, roofY1 + 0.26, roofZCenter);
    villaGroup.add(spike);
  }

  // 西端屋脊金色宝顶
  const westFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.72, 6)), brassMat);
  westFinial.position.set(-ridgeRX, roofY1 + 0.42, roofZCenter);
  villaGroup.add(westFinial);

  // 金属屋脊风标（Metal Roof-Ridge Weathervane · 矗立东侧屋脊尖，迎海风轻摆！）
  const villaWeathervanePivot = new THREE.Group();
  const vBase = new THREE.Group();
  vBase.position.set(ridgeRX, roofY1 + 0.06, roofZCenter);
  const vOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), brassMat);
  vOrb.position.y = 0.16;
  const vMast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.038, 1.38, 8)), wroughtIronMat);
  vMast.position.y = 0.72;
  // 四向罗盘方位交叉针（N/E/S/W）
  const vCrossX = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 6)), brassMat);
  vCrossX.rotation.z = Math.PI * 0.5;
  vCrossX.position.y = 0.96;
  const vCrossZ = vCrossX.clone();
  vCrossZ.rotation.set(Math.PI * 0.5, 0, 0);
  // 可转动镀金海箭/月牙风标指针
  villaWeathervanePivot.position.y = 1.24;
  const vArrowShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.92, 6)), brassMat);
  vArrowShaft.rotation.z = Math.PI * 0.5;
  const vArrowHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.085, 0.26, 4)), brassMat);
  vArrowHead.rotation.z = -Math.PI * 0.5;
  vArrowHead.position.x = 0.48;
  const vArrowTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.22, 0.025)), brassMat);
  vArrowTail.position.x = -0.38;
  const vArrowScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.015, 6, 12)), brassMat);
  vArrowScroll.position.set(0.06, 0.07, 0);
  villaWeathervanePivot.add(vArrowShaft, vArrowHead, vArrowTail, vArrowScroll);
  const vTopSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.24, 6)), brassMat);
  vTopSpire.position.y = 1.48;
  vBase.add(vOrb, vMast, vCrossX, vCrossZ, villaWeathervanePivot, vTopSpire);
  villaGroup.add(vBase);

  // 正面对称古典三角山花楣（带斜檐饰边、凹陷山花芯与威斯特利亚金色徽章）
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-2.45, 0);
  pedShape.lineTo(2.45, 0);
  pedShape.lineTo(0, 1.12);
  pedShape.closePath();
  const pediment = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(pedShape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 })),
    porcelainTrimMat
  );
  pediment.position.set(0, 6.08, 2.04);
  const pedMedallion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 16)), brassMat);
  pedMedallion.rotation.x = Math.PI * 0.5;
  pedMedallion.position.set(0, 6.46, 2.42);
  const pedRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.032, 8, 20)), brassMat);
  pedRing.position.set(0, 6.46, 2.42);
  villaGroup.add(pediment, pedMedallion, pedRing);

  // 石砌壁炉烟囱（Stone Fireplace Chimney · 西后屋坡破顶而出，含防水铅裙、隅石、双阶石冠与双陶土烟罐）
  const chimneyGroup = new THREE.Group();
  chimneyGroup.position.set(-4.10, 6.42, -1.22);
  const chimFlashing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.26, 1.12)), leadZincMat);
  chimFlashing.position.y = 0.85;
  const chimStack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 3.62, 0.88)), porcelainStoneMat);
  chimStack.position.y = 1.92;
  chimStack.castShadow = true;
  // 烟囱四角微型石隅石
  for (let cr = 0; cr < 5; cr++) {
    const cy = 1.65 + cr * 0.38;
    [[-0.56, 0.44], [0.56, 0.44], [-0.56, -0.44], [0.56, -0.44]].forEach(([qx, qz]) => {
      const cq = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.26, 0.16)), porcelainQuoinMat);
      cq.position.set(qx, cy, qz);
      chimneyGroup.add(cq);
    });
  }
  const chimNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.14, 1.00)), porcelainTrimMat);
  chimNeck.position.y = 3.68;
  const chimCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.18, 1.12)), porcelainTrimMat);
  chimCrown.position.y = 3.84;
  // 双只八角陶土烟囱罐与防雨铁罩
  [-0.28, 0.28].forEach((px) => {
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.16, 0.56, 8)), terracottaMat);
    pot.position.set(px, 4.18, 0);
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.025, 6, 10)), terracottaMat);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.set(px, 4.44, 0);
    const cowl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.17, 0.14, 8)), wroughtIronMat);
    cowl.position.set(px, 4.58, 0);
    chimneyGroup.add(pot, potRim, cowl);
  });
  chimneyGroup.add(chimFlashing, chimStack, chimNeck, chimCrown);
  villaGroup.add(chimneyGroup);

  // 窗户全局管理数组（同步响应晚宴风灯联动）
  const villaWindowMats = [];
  const villaWindowHalos = [];
  const sharedWinTex = worldTex.windowPanes(true);

  // 3 座海景老虎窗（Ocean-View Dormers：正面左右 2 座 + 面向海滩/灯塔的东坡 1 座）
  const buildDormer = ({ x, y, z, rotY = 0, depth = 1.56, width = 1.24 }) => {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    dg.rotation.y = rotY;

    // 老虎窗颊墙与白石框体（向后延伸深入主坡瓦顶，彻底杜绝缝隙）
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 1.12, depth)), porcelainStoneMat);
    body.position.set(0, 0.56, -depth * 0.5);
    body.castShadow = true;
    // 老虎窗人字石板瓦双坡屋顶
    const dRoofShape = new THREE.Shape();
    dRoofShape.moveTo(-width * 0.64, 0);
    dRoofShape.lineTo(width * 0.64, 0);
    dRoofShape.lineTo(0, 0.58);
    dRoofShape.closePath();
    const dGable = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(dRoofShape, { depth: depth + 0.24, bevelEnabled: false })),
      porcelainTrimMat
    );
    dGable.position.set(0, 1.10, -depth - 0.06);
    const roofPitchW = Math.hypot(width * 0.68, 0.62);
    const pitchAng = Math.atan2(0.62, width * 0.68);
    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofPitchW, 0.09, depth + 0.36)), slateRoofMat);
      slope.position.set(side * width * 0.34, 1.42, -depth * 0.5 + 0.06);
      slope.rotation.z = -side * pitchAng;
      dg.add(slope);
    });
    const dRidge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, depth + 0.40, 6)), leadZincMat);
    dRidge.rotation.x = Math.PI * 0.5;
    dRidge.position.set(0, 1.72, -depth * 0.5 + 0.06);
    const dSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.34, 6)), brassMat);
    dSpire.position.set(0, 1.90, 0.20);

    // 凹进式温暖法式多格老虎窗 + 两侧迷你蓝色百叶窗 + 窗台线脚
    const dRecess = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width * 0.72, 0.86, 0.14)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b2434, roughness: 0.9 }))
    );
    dRecess.position.set(0, 0.56, -0.02);
    const dWinMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: sharedWinTex,
      emissiveMap: sharedWinTex,
      emissive: new THREE.Color(0xffc970),
      emissiveIntensity: 0.82,
      roughness: 0.16,
    }));
    const dPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width * 0.64, 0.78)), dWinMat);
    dPane.position.set(0, 0.56, 0.055);
    const dMullV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.80, 0.04)), whiteTimberMat);
    dMullV.position.set(0, 0.56, 0.075);
    const dMullH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.66, 0.04, 0.04)), whiteTimberMat);
    dMullH.position.set(0, 0.56, 0.075);
    const dSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.92, 0.09, 0.22)), porcelainTrimMat);
    dSill.position.set(0, 0.12, 0.06);
    // 迷你双开蓝百叶
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.76, 0.04)), shutterBlueMat);
      sh.position.set(side * (width * 0.44), 0.56, 0.08);
      sh.rotation.y = side * -0.25;
      dg.add(sh);
    });
    const dHaloM = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffca72,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const dHalo = new THREE.Sprite(dHaloM);
    dHalo.position.set(0, 0.56, 0.24);
    dHalo.scale.set(1.85, 1.85, 1);

    dg.add(body, dGable, dRidge, dSpire, dRecess, dPane, dMullV, dMullH, dSill, dHalo);
    villaGroup.add(dg);
    villaWindowMats.push(dWinMat);
    villaWindowHalos.push(dHaloM);
  };
  buildDormer({ x: -3.35, y: 6.88, z: 2.04, rotY: 0, depth: 1.56, width: 1.24 });
  buildDormer({ x: 3.35, y: 6.88, z: 2.04, rotY: 0, depth: 1.56, width: 1.24 });
  buildDormer({ x: 5.42, y: 6.94, z: roofZCenter, rotY: Math.PI * 0.5, depth: 1.58, width: 1.14 });

  // (f) 5 根带古典阿提卡柱础、细槽柱身与科林斯涡卷柱头的雪白外廊柱（精确保持 x = [-4.9, -2.45, 0, 2.45, 4.9], z = 2.02）
  const atticBaseProfile = [
    new THREE.Vector2(0.32, 0.00),
    new THREE.Vector2(0.32, 0.07),
    new THREE.Vector2(0.28, 0.12),
    new THREE.Vector2(0.23, 0.18),
    new THREE.Vector2(0.27, 0.23),
    new THREE.Vector2(0.235, 0.28),
  ];
  const atticBaseGeo = tracker.geo(new THREE.LatheGeometry(atticBaseProfile, 16));
  const colCapProfile = [
    new THREE.Vector2(0.205, 0.00),
    new THREE.Vector2(0.235, 0.04),
    new THREE.Vector2(0.215, 0.09),
    new THREE.Vector2(0.255, 0.22),
    new THREE.Vector2(0.315, 0.34),
    new THREE.Vector2(0.335, 0.38),
  ];
  const colCapGeo = tracker.geo(new THREE.LatheGeometry(colCapProfile, 16));
  const fluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 4.18, 5));
  const voluteGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.022, 6, 12));

  const colXs = [-4.9, -2.45, 0, 2.45, 4.9];
  colXs.forEach((cx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.52, 2.02);
    // 柱础方座 + 车床圆盘叠线
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.16, 0.68)), porcelainTrimMat);
    plinth.position.y = 0.08;
    const attic = new THREE.Mesh(atticBaseGeo, porcelainTrimMat);
    attic.position.y = 0.16;
    // 微收分古典柱身 + 8 道竖向细棱凹槽纹理感
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.235, 4.22, 16)), porcelainTrimMat);
    shaft.position.y = 2.54;
    shaft.castShadow = true;
    for (let fl = 0; fl < 8; fl++) {
      const a = (fl / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(fluteRibGeo, porcelainQuoinMat);
      rib.position.set(Math.cos(a) * 0.205, 2.54, Math.sin(a) * 0.205);
      cg.add(rib);
    }
    // 柱颈金环 + 科林斯花萼柱头 + 四角淡金涡卷 + 顶冠方板
    const neckGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.022, 6, 16)), brassMat);
    neckGold.rotation.x = Math.PI * 0.5;
    neckGold.position.y = 4.62;
    const capBell = new THREE.Mesh(colCapGeo, porcelainTrimMat);
    capBell.position.y = 4.64;
    [0, 1, 2, 3].forEach((vi) => {
      const va = vi * Math.PI * 0.5 + Math.PI * 0.25;
      const vol = new THREE.Mesh(voluteGeo, brassMat);
      vol.position.set(Math.cos(va) * 0.27, 4.92, Math.sin(va) * 0.27);
      vol.rotation.y = -va + Math.PI * 0.5;
      cg.add(vol);
    });
    const abacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.14, 0.72)), porcelainTrimMat);
    abacus.position.y = 5.04;

    cg.add(plinth, attic, shaft, neckGold, capBell, abacus);
    villaGroup.add(cg);
  });

  // (g) 精致白色木栏杆（White Coastal Verandah Railings · 装设于左右两跨外廊及东西廊侧，中央两跨敞开通往露台）
  const addWhitePorticoRailing = (x0, z0, x1, z1, panels = 2) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(z1 - z0, x1 - x0);
    const rg = new THREE.Group();
    rg.position.set((x0 + x1) * 0.5, 0.52, (z0 + z1) * 0.5);
    rg.rotation.y = -ang;

    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.075, 0.11)), whiteTimberMat);
    topRail.position.y = 0.86;
    const subRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.045, 0.07)), whiteTimberMat);
    subRail.position.y = 0.72;
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.065, 0.09)), whiteTimberMat);
    botRail.position.y = 0.12;
    rg.add(topRail, subRail, botRail);

    // 细密白色车木竖栏杆 + 欧式海滨别墅经典 X 字交叉木格
    const segLen = len / panels;
    const picketCount = Math.max(4, Math.round(len / 0.18));
    const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.62, 6));
    for (let i = 1; i < picketCount; i++) {
      const px = -len * 0.5 + (i / picketCount) * len;
      const pk = new THREE.Mesh(picketGeo, whiteTimberMat);
      pk.position.set(px, 0.43, 0);
      rg.add(pk);
    }
    for (let p = 0; p < panels; p++) {
      const pcx = -len * 0.5 + (p + 0.5) * segLen;
      const diagLen = Math.hypot(segLen - 0.16, 0.56);
      const diagAng = Math.atan2(0.56, segLen - 0.16);
      [-1, 1].forEach((sgn) => {
        const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(diagLen, 0.032, 0.036)), whiteTimberMat);
        brace.position.set(pcx, 0.43, 0);
        brace.rotation.z = sgn * diagAng;
        rg.add(brace);
      });
      // 中柱与黄铜微钉饰
      if (p < panels - 1) {
        const midPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.88, 0.08)), whiteTimberMat);
        midPost.position.set(-len * 0.5 + (p + 1) * segLen, 0.45, 0);
        rg.add(midPost);
      }
    }
    villaGroup.add(rg);
  };
  addWhitePorticoRailing(-4.58, 2.02, -2.77, 2.02, 2);
  addWhitePorticoRailing(2.77, 2.02, 4.58, 2.02, 2);
  addWhitePorticoRailing(-4.90, 1.50, -4.90, 1.72, 1);
  addWhitePorticoRailing(4.90, 1.50, 4.90, 1.72, 1);

  // 4 幅随海风轻拂的轻盈白纱幔（收束于柱侧，绝不遮挡法式百叶窗与花槽！）
  const villaCurtains = [];
  const curtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    emissive: 0x3b5a8a,
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    roughness: 0.5,
  }));
  [-4.46, -2.04, 2.04, 4.46].forEach((cx, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(cx, 5.38, 1.96);
    const drape = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.56, 3.65, 2, 6)), curtainMat);
    drape.position.y = -1.82;
    pivot.add(drape);
    villaGroup.add(pivot);
    villaCurtains.push({ pivot, phase: idx * 1.15 });
  });

  // (h) 真 3D 凹进法式多格落地窗 + 双开木百叶窗扇 + 窗台石托与繁花槽构造器
  const recessRevealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8ea,
    roughness: 0.78,
  }));
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.95 }));
  const boxLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3a7a4f, roughness: 0.76, side: THREE.DoubleSide }));
  const boxFlowerMats = [
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x1d4ed8, emissiveIntensity: 0.24, roughness: 0.45 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xd97706, emissiveIntensity: 0.20, roughness: 0.45 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x93c5fd, emissiveIntensity: 0.22, roughness: 0.42 })),
  ];

  // 窗台雕花卷涡石托几何（ExtrudeGeometry）
  const sillCorbelShape = new THREE.Shape();
  sillCorbelShape.moveTo(0, 0);
  sillCorbelShape.lineTo(0.32, 0);
  sillCorbelShape.lineTo(0.32, -0.10);
  sillCorbelShape.quadraticCurveTo(0.18, -0.16, 0.16, -0.34);
  sillCorbelShape.lineTo(0.0, -0.40);
  sillCorbelShape.closePath();
  const sillCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(sillCorbelShape, { depth: 0.14, bevelEnabled: false }));
  sillCorbelGeo.translate(0, 0, -0.07);

  // 构造单扇带真实斜板百叶的木百叶窗扇
  const buildLouverShutter = (w, h) => {
    const sg = new THREE.Group();
    const stileW = 0.065;
    const depth = 0.048;
    // 左右竖框 + 上中下横框
    const leftStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stileW, h, depth)), shutterBlueMat);
    leftStile.position.set(stileW * 0.5, 0, 0);
    const rightStile = leftStile.clone();
    rightStile.position.x = w - stileW * 0.5;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.09, depth)), shutterBlueMat);
    topRail.position.set(w * 0.5, h * 0.5 - 0.045, 0);
    const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.09, depth)), shutterBlueMat);
    midRail.position.set(w * 0.5, -0.04, 0);
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.10, depth)), shutterBlueMat);
    botRail.position.set(w * 0.5, -h * 0.5 + 0.05, 0);
    sg.add(leftStile, rightStile, topRail, midRail, botRail);

    // 14 片真实 3D 倾斜木百叶板（上下两段）
    const innerW = w - stileW * 2 + 0.01;
    const slatGeo = tracker.geo(new THREE.BoxGeometry(innerW, 0.022, 0.056));
    for (let i = 0; i < 7; i++) {
      const syTop = 0.10 + i * ((h * 0.45 - 0.18) / 6);
      const sl1 = new THREE.Mesh(slatGeo, shutterBlueMat);
      sl1.position.set(w * 0.5, syTop, 0);
      sl1.rotation.x = 0.46;
      const syBot = -h * 0.45 + 0.10 + i * ((h * 0.45 - 0.18) / 6);
      const sl2 = new THREE.Mesh(slatGeo, shutterBlueMat);
      sl2.position.set(w * 0.5, syBot, 0);
      sl2.rotation.x = 0.46;
      sg.add(sl1, sl2);
    }
    // 两道锻铁长合页带 + 底端百叶锁钩
    [h * 0.34, -h * 0.34].forEach((hy) => {
      const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.042, 0.058)), wroughtIronMat);
      hinge.position.set(0.09, hy, 0.008);
      sg.add(hinge);
    });
    return sg;
  };

  // 构造真 3D 凹进法式多格落地窗（正面 3 扇 + 东立面 1 扇）
  const buildFrenchWindow = ({ x, y, z, rotY = 0, w = 1.66, h = 3.58, shutterW = 0.46, withFlowerBox = true, seed = 10 }) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    // 1. 窗洞两侧与顶底 0.34m 真实石材凹进面（Window Jamb Reveals）
    const jambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, h + 0.16, 0.34)), recessRevealMat);
    jambL.position.set(-w * 0.5, h * 0.5, -0.17);
    const jambR = jambL.clone();
    jambR.position.x = w * 0.5;
    const soffit = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.08, 0.06, 0.34)), recessRevealMat);
    soffit.position.set(0, h + 0.04, -0.17);
    wg.add(jambL, jambR, soffit);

    // 2. 凹进深处的温暖发光法式玻璃背板 + 上部半圆拱形亮子玻璃
    const wMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: sharedWinTex,
      emissiveMap: sharedWinTex,
      emissive: new THREE.Color(0xffc970),
      emissiveIntensity: 0.78,
      roughness: 0.16,
    }));
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w - 0.04, h - 0.06)), wMat);
    pane.position.set(0, h * 0.5, -0.30);
    const fanGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(w * 0.48, 16, 0, Math.PI)), wMat);
    fanGlass.position.set(0, h - 0.06, -0.29);
    wg.add(pane, fanGlass);

    // 3. 3D 白色法式多格窗棂（双开中梃 + 4×4 窗格 + 上拱放射状太阳花亮子 + 黄铜执手）
    const fZ = -0.19;
    const outerFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, h, 0.08)), whiteTimberMat);
    outerFrameL.position.set(-w * 0.5 + 0.035, h * 0.5, fZ);
    const outerFrameR = outerFrameL.clone();
    outerFrameR.position.x = w * 0.5 - 0.035;
    const centerAstragal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, h - 0.62, 0.09)), whiteTimberMat);
    centerAstragal.position.set(0, (h - 0.62) * 0.5, fZ + 0.01);
    const transomBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.085, 0.09)), whiteTimberMat);
    transomBar.position.set(0, h - 0.62, fZ + 0.01);
    wg.add(outerFrameL, outerFrameR, centerAstragal, transomBar);

    // 左右扇各一道细竖棂 + 4 道细横棂
    [-w * 0.25, w * 0.25].forEach((mx) => {
      const subV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, h - 0.68, 0.05)), whiteTimberMat);
      subV.position.set(mx, (h - 0.68) * 0.5, fZ);
      wg.add(subV);
    });
    for (let r = 1; r <= 4; r++) {
      const my = (r / 5) * (h - 0.66);
      const subH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.08, 0.032, 0.05)), whiteTimberMat);
      subH.position.set(0, my, fZ);
      wg.add(subH);
    }
    // 拱顶半圆放射状窗格（Sunburst Fanlight）
    const fanRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(w * 0.47, 0.038, 6, 18, Math.PI)), whiteTimberMat);
    fanRim.position.set(0, h - 0.60, fZ + 0.01);
    const fanInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(w * 0.22, 0.024, 6, 14, Math.PI)), whiteTimberMat);
    fanInner.position.set(0, h - 0.60, fZ + 0.01);
    wg.add(fanRim, fanInner);
    for (let sp = 1; sp <= 5; sp++) {
      const a = (sp / 6) * Math.PI;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.46, 0.024, 0.04)), whiteTimberMat);
      spoke.position.set(Math.cos(a) * w * 0.23, h - 0.60 + Math.sin(a) * w * 0.23, fZ);
      spoke.rotation.z = a;
      wg.add(spoke);
    }
    // 双开门黄铜执手
    [-0.06, 0.06].forEach((hx) => {
      const handle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.14, 0.05)), brassMat);
      handle.position.set(hx, 1.18, fZ + 0.05);
      wg.add(handle);
    });

    // 4. 外拱石券套与双开木百叶窗扇（置于外石窗框两侧，微张迎海风，与 near.js 拱框零穿模）
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(w * 0.53, 0.10, 8, 18, Math.PI)), porcelainTrimMat);
    archTrim.position.set(0, h - 0.02, 0.02);
    const archKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.30, 0.20)), porcelainQuoinMat);
    archKey.position.set(0, h + w * 0.53, 0.05);
    wg.add(archTrim, archKey);

    const shutterH = h - 0.56;
    const leftShutterPivot = new THREE.Group();
    leftShutterPivot.position.set(-w * 0.5 - 0.21, shutterH * 0.5 + 0.08, 0.08);
    leftShutterPivot.rotation.y = Math.PI - 0.28; // 向左外敞开
    leftShutterPivot.add(buildLouverShutter(shutterW, shutterH));

    const rightShutterPivot = new THREE.Group();
    rightShutterPivot.position.set(w * 0.5 + 0.21, shutterH * 0.5 + 0.08, 0.08);
    rightShutterPivot.rotation.y = 0.28; // 向右外敞开
    rightShutterPivot.add(buildLouverShutter(shutterW, shutterH));
    wg.add(leftShutterPivot, rightShutterPivot);

    // 5. 挑出雕花石窗台 + 双雕花卷涡石托（Sill Corbel Brackets）+ 繁花窗台花槽（Window Flower Box）
    const sillTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.54, 0.14, 0.44)), porcelainTrimMat);
    sillTop.position.set(0, -0.04, 0.12);
    const sillLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.42, 0.07, 0.36)), porcelainQuoinMat);
    sillLip.position.set(0, -0.14, 0.09);
    wg.add(sillTop, sillLip);

    [-w * 0.46, w * 0.46].forEach((cx) => {
      const corbel = new THREE.Mesh(sillCorbelGeo, porcelainQuoinMat);
      corbel.position.set(cx, -0.16, 0.02);
      corbel.rotation.y = -Math.PI * 0.5;
      wg.add(corbel);
    });

    if (withFlowerBox) {
      const fBoxW = w * 0.86;
      const fbGroup = new THREE.Group();
      fbGroup.position.set(0, 0.04, 0.20);
      const trough = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fBoxW, 0.24, 0.26)), terracottaMat);
      trough.position.y = 0.12;
      const troughRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fBoxW + 0.06, 0.055, 0.30)), porcelainTrimMat);
      troughRim.position.y = 0.24;
      const soil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fBoxW - 0.08, 0.04, 0.20)), soilMat);
      soil.position.y = 0.23;
      fbGroup.add(trough, troughRim, soil);

      // 细密海崖蓝绣球/金盏/垂坠常春藤花叶（零粗大球块）
      const rngF = makeRng(seed * 211 + 73);
      for (let k = 0; k < 14; k++) {
        const fx = -fBoxW * 0.42 + (k / 13) * (fBoxW * 0.84) + (rngF() - 0.5) * 0.06;
        const fz = (rngF() - 0.5) * 0.12;
        const leaf = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.14, 0.20)), boxLeafMat);
        leaf.position.set(fx, 0.32 + rngF() * 0.08, fz + 0.04);
        leaf.rotation.set(0.35 + rngF() * 0.35, (rngF() - 0.5) * 1.4, (rngF() - 0.5) * 0.4);
        fbGroup.add(leaf);
        if (k % 2 === 0) {
          const bloom = new THREE.Mesh(
            tracker.geo(new THREE.DodecahedronGeometry(0.062 + rngF() * 0.025, 0)),
            boxFlowerMats[k % boxFlowerMats.length]
          );
          bloom.position.set(fx, 0.37 + rngF() * 0.09, fz + 0.05);
          fbGroup.add(bloom);
        }
        // 垂坠常春藤叶蔓
        if (k % 3 === 0) {
          const trail = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.11, 0.26)), boxLeafMat);
          trail.position.set(fx, 0.12, 0.16);
          trail.rotation.set(-0.22, (rngF() - 0.5) * 0.5, (rngF() - 0.5) * 0.3);
          fbGroup.add(trail);
        }
      }
      wg.add(fbGroup);
    }

    // 柔和暖橘窗光晕
    const haloM = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc66e,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloM);
    halo.position.set(0, h * 0.5, 0.22);
    halo.scale.set(3.2, 4.0, 1);
    wg.add(halo);

    villaGroup.add(wg);
    villaWindowMats.push(wMat);
    villaWindowHalos.push(haloM);
  };

  // 正面 3 扇真 3D 凹进法式多格落地窗（精确对齐 near.js 拱框中心 x = -3.3, 0, +3.3）
  [-3.3, 0, 3.3].forEach((wx, idx) => {
    buildFrenchWindow({ x: wx, y: 0.90, z: 1.48, rotY: 0, w: 1.66, h: 3.58, shutterW: 0.46, withFlowerBox: true, seed: 30 + idx });
  });
  // 东立面（面向海崖与开局视角的侧墙）增设 1 扇外挑真 3D 凹进石套观海法式百叶窗与花槽，消除侧面光秃墙面且绝不被主墙遮挡
  const eastBayBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 3.36, 1.78)), porcelainTrimMat);
  eastBayBack.position.set(5.31, 3.06, -0.58);
  const eastBayCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.14, 1.94)), porcelainQuoinMat);
  eastBayCap.position.set(5.48, 4.78, -0.58);
  villaGroup.add(eastBayBack, eastBayCap);
  buildFrenchWindow({ x: 5.64, y: 1.55, z: -0.58, rotY: Math.PI * 0.5, w: 1.38, h: 2.72, shutterW: 0.42, withFlowerBox: true, seed: 77 });

  // 别墅两侧悬挂维斯特利亚海浪家徽挂旗
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestBannerTex,
    roughness: 0.65,
    side: THREE.DoubleSide,
  }));
  const villaBanners = [];
  [-5.25, 5.25].forEach((bx, idx) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 6)), brassMat);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(bx, 5.2, 2.18);
    const bp = new THREE.Group();
    bp.position.set(bx, 5.18, 2.18);
    const flag = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.95, 2.1)), bannerMat);
    flag.position.y = -1.08;
    bp.add(flag);
    villaGroup.add(rod, bp);
    villaBanners.push({ pivot: bp, phase: idx * 1.7 });
  });
  group.add(villaGroup);

  // 2.2 白石雕花护栏露台地坪 + 贵族晚宴圆桌 + 6盏锻铁晚宴风灯（可级联点亮！）
  const terraceGroup = new THREE.Group();
  const terraceDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.8, 0.22, 4.2)), wetStoneMat);
  terraceDeck.position.set(-15.5, 0.04, -1.1);
  terraceDeck.receiveShadow = true;
  terraceGroup.add(terraceDeck);

  // 露台石阶（向下连往白沙贝壳湾）
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.14, 2.5)), porcelainTrimMat);
    step.position.set(-10.1 + s * 0.42, 0.06 - s * 0.05, -0.4);
    step.receiveShadow = true;
    terraceGroup.add(step);
  }

  // 白石车床古典宝瓶雕花栏杆（露台前缘西半部 & 东侧转角，升级 LatheGeometry 宝瓶柱与柱顶饰球）
  const terraceBalusterProfile = [
    new THREE.Vector2(0.075, 0.00),
    new THREE.Vector2(0.072, 0.07),
    new THREE.Vector2(0.046, 0.14),
    new THREE.Vector2(0.088, 0.27),
    new THREE.Vector2(0.068, 0.42),
    new THREE.Vector2(0.042, 0.54),
    new THREE.Vector2(0.072, 0.62),
    new THREE.Vector2(0.076, 0.66),
  ];
  const terraceBalusterGeo = tracker.geo(new THREE.LatheGeometry(terraceBalusterProfile, 12));
  const addBalustrade = (x0, z0, x1, z1, count) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(z1 - z0, x1 - x0);
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.11, 0.22)), porcelainTrimMat);
    rail.position.set((x0 + x1) * 0.5, 0.92, (z0 + z1) * 0.5);
    rail.rotation.y = -ang;
    const railCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.04, 0.045, 0.26)), whiteTimberMat);
    railCap.position.set((x0 + x1) * 0.5, 0.99, (z0 + z1) * 0.5);
    railCap.rotation.y = -ang;
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.14, 0.24)), porcelainTrimMat);
    base.position.set((x0 + x1) * 0.5, 0.2, (z0 + z1) * 0.5);
    base.rotation.y = -ang;
    terraceGroup.add(rail, railCap, base);
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      const bx = x0 + (x1 - x0) * f;
      const bz = z0 + (z1 - z0) * f;
      const baluster = new THREE.Mesh(terraceBalusterGeo, porcelainTrimMat);
      baluster.position.set(bx, 0.24, bz);
      terraceGroup.add(baluster);
    }
  };
  addBalustrade(-20.7, 0.9, -16.8, 0.9, 7);
  addBalustrade(-13.4, 0.9, -10.3, 0.9, 6);
  addBalustrade(-20.7, -2.9, -20.7, 0.9, 7);

  // 贵族星夜晚宴圆桌（x: -14.8, z: -1.35）
  const banquetGroup = new THREE.Group();
  banquetGroup.position.set(-14.8, 0.15, -1.35);
  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const tableCloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.28, 0.82, 20)), clothMat);
  tableCloth.position.y = 0.42;
  tableCloth.castShadow = true;
  const tableRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.19, 0.025, 8, 28)), brassMat);
  tableRimGold.rotation.x = Math.PI * 0.5;
  tableRimGold.position.y = 0.82;
  banquetGroup.add(tableCloth, tableRimGold);

  // 银质茶具、双层点心塔与中央三头烛台
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.92,
  }));
  const teapot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 12, 10)), silverMat);
  teapot.position.set(-0.36, 0.96, 0.2);
  const trayLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.04, 14)), silverMat);
  trayLow.position.set(0.38, 0.92, 0.16);
  const trayHigh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.15, 0.04, 14)), silverMat);
  trayHigh.position.set(0.38, 1.14, 0.16);
  const trayStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.04, 0.28, 8)), silverMat);
  trayStem.position.set(0.38, 0.98, 0.16);
  // 中央黄铜三支烛台
  const candStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.08, 0.34, 8)), brassMat);
  candStem.position.set(0, 1.0, -0.05);
  const tableFlames = [];
  [-0.14, 0, 0.14].forEach((cx, ci) => {
    const wax = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.18 + (ci === 1 ? 0.06 : 0), 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }))
    );
    wax.position.set(cx, 1.24, -0.05);
    const flMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe082, transparent: true, opacity: 0.95 }));
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.11, 6)), flMat);
    fl.position.set(cx, 1.38 + (ci === 1 ? 0.04 : 0), -0.05);
    banquetGroup.add(wax, fl);
    tableFlames.push(fl);
  });
  banquetGroup.add(teapot, trayLow, trayHigh, trayStem, candStem);

  // 4 把锻铁高背晚宴椅
  [0.5, 2.1, 3.6, 5.2].forEach((ang) => {
    const ch = new THREE.Group();
    ch.position.set(Math.cos(ang) * 1.56, 0, Math.sin(ang) * 1.56);
    ch.rotation.y = -ang - Math.PI * 0.5;
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12)), clothMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.56, 0.05)), wroughtIronMat);
    back.position.set(0, 0.78, -0.24);
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.18, 0.46, 6)), wroughtIronMat);
    leg.position.y = 0.23;
    ch.add(seat, back, leg);
    banquetGroup.add(ch);
  });
  terraceGroup.add(banquetGroup);

  // 6 盏可级联点亮的锻铁晚宴风灯（不耗额外 PointLight，由 1 盏露台主 PointLight + 自发光 + 光晕驱动）
  const villaLanterns = [];
  const lanternCoords = [
    [-20.4, 1.05, 0.85],
    [-16.9, 1.05, 0.85],
    [-13.4, 1.05, 0.85],
    [-10.4, 1.05, 0.85],
    [-18.8, 3.25, -2.75],
    [-12.6, 3.25, -2.75],
  ];
  lanternCoords.forEach(([lx, ly, lz], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const postCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.16, 0.32)), porcelainTrimMat);
    postCap.position.y = -0.06;
    const frame = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.11, 0.44, 6)), wroughtIronMat);
    frame.position.y = 0.24;
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.2, 6)), wroughtIronMat);
    cap.position.y = 0.54;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(0xffb44c),
      emissiveIntensity: 0.45,
      roughness: 0.15,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.09, 0.34, 6)), glassMat);
    glass.position.y = 0.24;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffb85c,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.26;
    halo.scale.set(2.2, 2.2, 1);
    lg.add(postCap, frame, cap, glass, halo);
    terraceGroup.add(lg);
    villaLanterns.push({
      group: lg,
      glassMat,
      haloMat,
      halo,
      litAmount: 0.25,
      delay: idx * 0.16,
    });
  });

  // [PointLight #1] 露台晚宴中心暖光主灯
  const terraceLight = new THREE.PointLight(0xffbe68, 1.35, 16, 1.65);
  terraceLight.position.set(-14.8, 2.5, -1.25);
  terraceGroup.add(terraceLight);

  // 晚宴暖橘荧光升腾微粒（24 枚）
  const banquetEmberCount = 24;
  const banquetEmberPos = new Float32Array(banquetEmberCount * 3);
  const banquetEmberMeta = [];
  for (let i = 0; i < banquetEmberCount; i++) {
    const a = (i / banquetEmberCount) * Math.PI * 2;
    const r = 0.4 + (i % 5) * 0.62;
    banquetEmberMeta.push({
      bx: -14.8 + Math.cos(a) * r,
      bz: -1.2 + Math.sin(a) * r,
      y: 0.5 + (i % 7) * 0.42,
      speed: 0.32 + (i % 4) * 0.12,
      phase: i * 0.83,
    });
    banquetEmberPos[i * 3] = banquetEmberMeta[i].bx;
    banquetEmberPos[i * 3 + 1] = banquetEmberMeta[i].y;
    banquetEmberPos[i * 3 + 2] = banquetEmberMeta[i].bz;
  }
  const banquetEmberGeo = tracker.geo(new THREE.BufferGeometry());
  banquetEmberGeo.setAttribute('position', new THREE.BufferAttribute(banquetEmberPos, 3));
  const banquetEmberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc870,
    size: 0.36,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const banquetEmbers = new THREE.Points(banquetEmberGeo, banquetEmberMat);
  terraceGroup.add(banquetEmbers);
  group.add(terraceGroup);

  // 2.3 白沙贝壳湾与木质观海礁石阶梯（x: -10.8 ~ -4.4, z: -2.6 ~ 3.2）
  const coveGroup = new THREE.Group();
  const sandMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shellSandTex,
    color: 0xf4ead8,
    roughness: 0.88,
    metalness: 0.04,
  }));
  rainReactiveMats.push({ mat: sandMat, dryR: 0.88, wetR: 0.36 });

  const sandCove = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.1, 4.4, 0.1, 24)), sandMat);
  sandCove.scale.set(1.05, 1, 0.72);
  sandCove.position.set(-7.3, 0.01, 0.45);
  sandCove.receiveShadow = true;
  coveGroup.add(sandCove);

  // 温暖浅木质海滨栈桥 / 白石观贝台（彻底替换黑方块，加入白石雕花底座、浅雪松木板、四隅暖贝微灯与木阶）
  const jettyGroup = new THREE.Group();
  jettyGroup.position.set(-6.8, 0, -1.55);
  const jettyPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.0, 0.16, 2.55)), porcelainTrimMat);
  jettyPlinth.position.set(0, 0.08, 0);
  jettyPlinth.receiveShadow = true;
  const jettyDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.12, 2.3)), warmBoardwalkMat);
  jettyDeck.position.set(0, 0.19, 0);
  jettyDeck.receiveShadow = true;
  jettyGroup.add(jettyPlinth, jettyDeck);

  // 浅木板拼缝饰条，增加精致近景质感
  for (let p = -3; p <= 3; p++) {
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 0.03, 0.26)), warmBoardwalkMat);
    plank.position.set(0, 0.255, p * 0.31);
    plank.receiveShadow = true;
    jettyGroup.add(plank);
  }
  // 四角白石矮柱与柔和暖金贝壳小地灯
  const shellLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffca74,
    emissiveIntensity: 1.55,
    roughness: 0.22,
  }));
  [[-1.32, 1.08], [1.32, 1.08], [-1.32, -1.08], [1.32, -1.08]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.11, 0.56, 8)), porcelainTrimMat);
    post.position.set(px, 0.42, pz);
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 10, 8)), shellLampMat);
    cap.position.set(px, 0.72, pz);
    const sp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd288,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    sp.position.set(px, 0.72, pz);
    sp.scale.set(1.05, 1.05, 1);
    jettyGroup.add(post, cap, sp);
  });
  // 两侧白石轻扶手横木
  [-1.32, 1.32].forEach((px) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.07, 2.16)), porcelainTrimMat);
    rail.position.set(px, 0.58, 0);
    jettyGroup.add(rail);
  });
  // 面向白沙湾的一级白石踏步与面向海崖的浅木观海阶梯
  const frontStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.1, 0.46)), porcelainTrimMat);
  frontStep.position.set(0, 0.07, 1.44);
  frontStep.receiveShadow = true;
  jettyGroup.add(frontStep);
  for (let i = 0; i < 4; i++) {
    const stair = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.12, 0.42)), warmBoardwalkMat);
    stair.position.set(0, 0.08 - i * 0.24, -1.35 - i * 0.46);
    stair.receiveShadow = true;
    jettyGroup.add(stair);
  }
  coveGroup.add(jettyGroup);

  // 沙滩风化鹅卵石、2枚珊瑚色海星、旧浮木与 4 簇低矮柔美滨海草丛（远离沙滩中心，彻底清除突兀三角细矛支架）
  const starfishMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.65 }));
  [[-8.9, 1.3], [-5.4, 1.95]].forEach(([sx, sz], si) => {
    const sf = new THREE.Group();
    sf.position.set(sx, 0.08, sz);
    sf.rotation.y = si * 1.1;
    for (let arm = 0; arm < 5; arm++) {
      const a = (arm / 5) * Math.PI * 2;
      const limb = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.26, 5)), starfishMat);
      limb.rotation.z = -Math.PI * 0.5;
      limb.rotation.y = a;
      limb.position.set(Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11);
      sf.add(limb);
    }
    coveGroup.add(sf);
  });

  const driftwood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.14, 1.75, 7)), warmBoardwalkMat);
  driftwood.rotation.z = Math.PI * 0.48;
  driftwood.rotation.y = 0.42;
  driftwood.position.set(-9.4, 0.12, 1.95);
  coveGroup.add(driftwood);

  // 低矮柔和的滨海海草软叶簇（圆润自然、外移至崖缘与沙湾外侧，绝不形成尖锐细矛三角支架）
  const reedPivots = [];
  const reedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c8f68,
    emissive: 0x1a382b,
    emissiveIntensity: 0.22,
    roughness: 0.8,
  }));
  const plumeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6dec8,
    emissive: 0x3b3830,
    emissiveIntensity: 0.18,
    roughness: 0.72,
  }));
  [[-10.3, 2.35], [-10.1, -2.35], [-4.1, -2.55], [-4.8, 2.75]].forEach(([rx, rz], ri) => {
    const rp = new THREE.Group();
    rp.position.set(rx, 0.02, rz);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + ri * 0.7;
      const tuft = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.24 + (k % 2) * 0.07, 1)), reedMat);
      tuft.scale.set(1.25, 0.62, 1.15);
      tuft.position.set(Math.cos(a) * 0.22, 0.15, Math.sin(a) * 0.18);
      rp.add(tuft);
    }
    const softPlume = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 8, 6)), plumeMat);
    softPlume.scale.set(1.15, 0.78, 1.15);
    softPlume.position.set(0.06, 0.34, 0);
    rp.add(softPlume);
    coveGroup.add(rp);
    reedPivots.push({ group: rp, phase: ri * 1.3 });
  });

  // 2.4 【创意亮点②】月虹螺贝壳拾遗星链（沙滩 5 枚螺旋贝壳 + 半空悬浮星链纪念品）
  const shellPalette = [
    { tint: 0xfef3c7, emissive: 0x38bdf8, name: '潮汐初光螺' },
    { tint: 0xfce7f3, emissive: 0xf472b6, name: '暮霞珠母螺' },
    { tint: 0xe0f2fe, emissive: 0x60a5fa, name: '月影冰蓝螺' },
    { tint: 0xede9fe, emissive: 0xa78bfa, name: '星汐紫虹螺' },
    { tint: 0xffffff, emissive: 0x7dd3fc, name: '维斯特利亚月虹王螺' },
  ];

  // 半空星链展示区中心（位于贝壳湾木栈台旁）
  const starChainCenter = new THREE.Vector3(-6.8, 2.08, 0.45);
  const starChainGroup = new THREE.Group();
  starChainGroup.position.copy(starChainCenter);
  coveGroup.add(starChainGroup);

  // 发光弧形星丝骨架（随收集数量逐步提亮）
  const starWireMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starWireArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.018, 8, 42)), starWireMat);
  starWireArc.rotation.x = Math.PI * 0.18;
  starChainGroup.add(starWireArc);

  // 集齐 5 枚解锁的璀璨珍珠虹环
  const rainbowRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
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
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float ring = exp(-pow((r - 0.72) * 9.5, 2.0)) + exp(-pow((r - 0.46) * 12.0, 2.0)) * 0.55;
        vec3 col = 0.55 + 0.45 * cos(ang * 2.0 + uTime * 2.2 + vec3(0.0, 2.1, 4.2));
        float sparkle = 0.75 + 0.25 * sin(ang * 10.0 - uTime * 4.5);
        gl_FragColor = vec4(col * 1.3, ring * sparkle * uOpacity);
      }
    `,
  }));
  const rainbowRingMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 3.4)), rainbowRingMat);
  starChainGroup.add(rainbowRingMesh);

  // [PointLight #4] 月虹贝壳星链局部虹光（随收集数增强）
  const shellChainLight = new THREE.PointLight(0x93c5fd, 0.25, 8.5, 1.7);
  shellChainLight.position.copy(starChainCenter);
  coveGroup.add(shellChainLight);

  // 沙滩 5 枚实景月虹螺 + 飞行动画状态 + 半空星链镶嵌槽
  const beachShellPositions = [
    new THREE.Vector3(-8.2, 0.14, 1.55),
    new THREE.Vector3(-6.1, 0.14, 2.05),
    new THREE.Vector3(-7.4, 0.14, 0.95),
    new THREE.Vector3(-5.6, 0.14, 0.82),
    new THREE.Vector3(-8.4, 0.14, -0.35),
  ];
  const shellItems = [];
  for (let i = 0; i < 5; i++) {
    const pal = shellPalette[i];
    const conch = createConchShellMesh(THREE, tracker, { scale: 0.78, tint: pal.tint, emissive: pal.emissive });
    conch.group.position.copy(beachShellPositions[i]);
    conch.group.rotation.set(0.15, i * 1.25, 0.1);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: pal.emissive,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(0.82, 0.82, 1);
    conch.group.add(halo);
    coveGroup.add(conch.group);

    // 对应星链上的 5 个轨道挂点
    const ang = (i / 5) * Math.PI * 2 - Math.PI * 0.5;
    const targetLocal = new THREE.Vector3(Math.cos(ang) * 1.12, Math.sin(ang) * 0.85, Math.sin(ang) * 0.36);

    shellItems.push({
      idx: i,
      name: pal.name,
      conch,
      haloMat,
      startPos: beachShellPositions[i].clone(),
      targetLocal,
      state: 'ground', // 'ground' | 'flying' | 'orbit'
      flyT: 0,
    });
  }

  // 月虹螺拾取星尘爆裂粒子（32枚）
  const shellBurstCount = 32;
  const shellBurstPos = new Float32Array(shellBurstCount * 3);
  const shellBurstVel = [];
  let shellBurstLife = 0;
  for (let i = 0; i < shellBurstCount; i++) {
    shellBurstVel.push({ vx: 0, vy: 0, vz: 0 });
    shellBurstPos[i * 3] = starChainCenter.x;
    shellBurstPos[i * 3 + 1] = starChainCenter.y;
    shellBurstPos[i * 3 + 2] = starChainCenter.z;
  }
  const shellBurstGeo = tracker.geo(new THREE.BufferGeometry());
  shellBurstGeo.setAttribute('position', new THREE.BufferAttribute(shellBurstPos, 3));
  const shellBurstMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xe0f2fe,
    size: 0.42,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const shellBurstPoints = new THREE.Points(shellBurstGeo, shellBurstMat);
  coveGroup.add(shellBurstPoints);

  function triggerShellBurst(originVec, hexColor = 0xe0f2fe) {
    shellBurstLife = 1.0;
    shellBurstMat.color.setHex(hexColor);
    const arr = shellBurstGeo.attributes.position.array;
    for (let i = 0; i < shellBurstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.2) * 2.2;
      const spd = 1.2 + Math.random() * 2.4;
      shellBurstVel[i].vx = Math.cos(a) * spd;
      shellBurstVel[i].vy = 0.8 + elev;
      shellBurstVel[i].vz = Math.sin(a) * spd;
      arr[i * 3] = originVec.x;
      arr[i * 3 + 1] = originVec.y;
      arr[i * 3 + 2] = originVec.z;
    }
    shellBurstGeo.attributes.position.needsUpdate = true;
  }

  group.add(coveGroup);

  // 西端通往利维莫尔镇的滨海木牌指路柱（x: -20.5, z: -1.4）
  const signGroup = new THREE.Group();
  signGroup.position.set(-20.4, 0, -1.65);
  const signPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 2.25, 7)), weatheredWoodMat);
  signPost.position.y = 1.12;
  const signBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.32, 0.09)), weatheredWoodMat);
  signBoard.position.set(-0.22, 1.82, 0);
  signBoard.rotation.y = 0.18;
  signGroup.add(signPost, signBoard);
  group.add(signGroup);

  /* ==========================================================================
   * 阶段二 · 再精细化（中段）：金蓝野花草甸小径、风化旧木栏杆与双雕花石灯笼
   * ========================================================================== */

  // 3.1 蜿蜒石板与细沙崖顶小径（x: -10.5 ~ +14.8）
  const pathCenterZ = (x) => 0.25 + Math.sin(x * 0.23) * 0.68;
  const pathGroup = new THREE.Group();
  const rngPath = makeRng(44192);
  for (let i = 0; i < 44; i++) {
    const px = -10.2 + i * 0.58;
    const pz = pathCenterZ(px) + (rngPath() - 0.5) * 0.42;
    const rad = 0.32 + rngPath() * 0.22;
    const slab = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(rad, rad * 1.08, 0.07, 7)),
      pathSlateMat
    );
    slab.scale.set(1.25, 1, 0.88);
    slab.position.set(px, 0.02, pz);
    slab.rotation.y = rngPath() * Math.PI;
    slab.receiveShadow = true;
    pathGroup.add(slab);
  }
  group.add(pathGroup);

  // 3.2 满坡金黄与天蓝野花草甸（720 株，严格配置野餐毯有向净空排除圈与景观避让区，杜绝野花穿透毯面！）
  const PICNIC_EX = { cx: -2.95, cz: 1.95, cos: Math.cos(0.16), sin: Math.sin(0.16), halfW: 1.19, halfD: 0.89, margin: 0.92 };
  const isExcludedFromMeadow = (x, z) => {
    // 1. 避开蜿蜒崖顶石板小径
    if (Math.abs(z - pathCenterZ(x)) < 1.15) return true;
    // 2. 精确避开海崖雪瓷野餐毯（有向圆角包围盒 SDF，覆盖 2.38×1.78m 毯面 + 0.92m 草簇最大冠宽与风摆净空）
    const pdx = x - PICNIC_EX.cx;
    const pdz = z - PICNIC_EX.cz;
    const plx = pdx * PICNIC_EX.cos - pdz * PICNIC_EX.sin;
    const plz = pdx * PICNIC_EX.sin + pdz * PICNIC_EX.cos;
    const pqx = Math.max(0, Math.abs(plx) - PICNIC_EX.halfW);
    const pqz = Math.max(0, Math.abs(plz) - PICNIC_EX.halfD);
    if (Math.hypot(pqx, pqz) < PICNIC_EX.margin) return true;
    // 3. 避开西侧别墅露台、白沙贝壳湾与木栈观贝台
    if (x < -10.0 && z < 1.3) return true;
    if (Math.hypot((x + 7.3) / 4.55, (z - 0.45) / 3.15) < 1.0) return true;
    if (Math.abs(x + 6.8) < 2.05 && Math.abs(z + 1.55) < 1.80) return true;
    // 4. 避开潮石标本、野餐灯柱、观海长椅、写生画架/圆凳、双石灯笼与调频石碑
    if (Math.hypot(x + 4.35, z + 0.78) < 1.45) return true;
    if (Math.hypot(x + 4.65, z - 2.08) < 0.88) return true;
    if (Math.abs(x - 3.8) < 1.55 && Math.abs(z + 2.05) < 1.05) return true;
    if (Math.hypot((x - 5.72) / 1.75, (z + 1.38) / 1.35) < 1.0) return true;
    if (Math.hypot(x + 1.4, z + 2.65) < 0.85) return true;
    if (Math.hypot(x - 8.6, z + 2.45) < 0.85) return true;
    if (Math.hypot(x - 13.4, z + 0.95) < 0.88) return true;
    return false;
  };
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -12,
    maxX: 14,
    minZ: -5.2,
    maxZ: 3.6,
    count: 720,
    grassColor: 0x357a44,
    flowerColors: [0xfef08a, 0xfde047, 0x7dd3fc, 0x93c5fd, 0xffffff],
    excludePath: isExcludedFromMeadow,
  });
  group.add(meadow.group);

  // 3.3 悬崖北缘饱经海风的旧木栏杆（13 根微倾木柱 + 双层横木 + 麻绳缠绕）
  const fenceGroup = new THREE.Group();
  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc8b08a, roughness: 0.92 }));
  const fencePts = [];
  const rngFence = makeRng(33018);
  for (let i = 0; i < 13; i++) {
    const fx = -5.2 + i * 1.4;
    const fz = -3.22 + Math.sin(i * 0.65) * 0.22;
    const tiltZ = (rngFence() - 0.5) * 0.14;
    const tiltX = -0.05 + (rngFence() - 0.5) * 0.08;
    const h = 1.06 + (rngFence() - 0.5) * 0.14;
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, h, 7)), weatheredWoodMat);
    post.position.set(fx, h * 0.48, fz);
    post.rotation.set(tiltX, rngFence() * 2, tiltZ);
    post.castShadow = true;
    fenceGroup.add(post);

    // 缠绕木柱的粗麻绳结环
    [0.74, 0.38].forEach((ry) => {
      const rope = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.022, 6, 10)), ropeMat);
      rope.rotation.x = Math.PI * 0.5 + 0.15;
      rope.position.set(fx, ry, fz);
      fenceGroup.add(rope);
    });
    fencePts.push(new THREE.Vector3(fx, h * 0.8, fz));
  }
  for (let i = 0; i < fencePts.length - 1; i++) {
    const a = fencePts[i];
    const b = fencePts[i + 1];
    const len = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const angY = Math.atan2(b.z - a.z, b.x - a.x);
    [0.0, -0.36].forEach((dy) => {
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.08, 0.075, 0.065)), weatheredWoodMat);
      rail.position.set(mid.x, mid.y + dy, mid.z);
      rail.rotation.y = -angY;
      fenceGroup.add(rail);
    });
  }
  group.add(fenceGroup);

  // 3.4 崖边观海木长椅（面向海蚀拱门与无垠大海）
  const cliffBench = H.createWoodenBench(tracker, { scale: 0.94 });
  cliffBench.position.set(3.8, 0.02, -2.05);
  cliffBench.rotation.y = Math.PI; // 面朝大海
  group.add(cliffBench);

  // 3.5 一对暖光雕花石灯笼（[PointLight #2 & #3] 暖金灯火与冰蓝月海惊艳冷暖对比！）
  const stoneLanternW = H.createStoneLantern(tracker, { height: 1.85, color: 0xffd27d, withLight: true });
  stoneLanternW.group.position.set(-1.4, 0.02, -2.65);
  const stoneLanternE = H.createStoneLantern(tracker, { height: 1.85, color: 0xffd27d, withLight: true });
  stoneLanternE.group.position.set(8.6, 0.02, -2.45);
  group.add(stoneLanternW.group, stoneLanternE.group);

  // 祈风石灯笼额外脉动强化光晕
  const lanternPulseHalos = [stoneLanternW.group, stoneLanternE.group].map((lg) => {
    const pm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe08a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(pm);
    sp.position.set(0, 1.52, 0);
    sp.scale.set(4.2, 4.2, 1);
    lg.add(sp);
    return { mat: pm, sprite: sp };
  });

  // 祈风金蓝微光海风星尘旋流粒子（48 枚，纤细轻盈柔和微光，彻底杜绝突兀大粉红花瓣）
  const windPetalCount = 48;
  const windPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.11, 0.11));
  const windPetalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const windPetalInst = new THREE.InstancedMesh(windPetalGeo, windPetalMat, windPetalCount);
  const windPetalData = [];
  const petalDummy = new THREE.Object3D();
  const petalColor = new THREE.Color();
  for (let i = 0; i < windPetalCount; i++) {
    windPetalData.push({
      x: -10 + Math.random() * 24,
      y: 0.45 + Math.random() * 3.4,
      z: -3.6 + Math.random() * 4.0,
      vx: -0.9 - Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      scale: 0.45 + Math.random() * 0.55,
    });
    petalColor.setHex(i % 2 === 0 ? 0xfef08a : 0x7dd3fc);
    windPetalInst.setColorAt(i, petalColor);
  }
  if (windPetalInst.instanceColor) windPetalInst.instanceColor.needsUpdate = true;
  group.add(windPetalInst);

  /* ==========================================================================
   * 阶段二 & 三（东段中远景黄金构图）：巍峨白石月虹灯塔 & 壮丽旋转体积光束
   * ========================================================================== */

  const lighthouseRoot = new THREE.Group();
  // 精准落位于默认开局视角右侧中远景黄金分割处 (x ≈ 12.4, z ≈ -12.6)，灯室与旋转光束壮丽入镜
  lighthouseRoot.position.set(12.4, -1.0, -12.6);
  lighthouseRoot.scale.setScalar(0.56);

  // 4.1 登塔观景石平台与向下深入岬岩的厚实石裙
  const lhSubBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.6, 5.8, 3.2, 12)), porcelainStoneMat);
  lhSubBase.position.set(0, -1.55, 0);
  const lhTerrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.8, 5.4, 0.52, 16)), wetStoneMat);
  lhTerrace.position.set(-0.3, 0.22, 0.6);
  lhTerrace.receiveShadow = true;
  lighthouseRoot.add(lhSubBase, lhTerrace);

  // 低矮海崖石砌矮墙垛口
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 0.18 + (i / 7) * Math.PI * 0.82;
    const merlon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.72, 0.36)), porcelainStoneMat);
    merlon.position.set(-0.3 + Math.cos(a) * 4.55, 0.78, 0.6 - Math.sin(a) * 4.55);
    merlon.rotation.y = a + Math.PI * 0.5;
    lighthouseRoot.add(merlon);
  }

  // 4.1b 从主海崖东端连向灯塔海角的优雅雪白石砌栈桥（形成绝美中远景空间引导线）
  const causewayGroup = new THREE.Group();
  for (let s = 0; s < 5; s++) {
    const t = s / 4;
    const cx = THREE.MathUtils.lerp(13.2, 12.4, t);
    const cz = THREE.MathUtils.lerp(-3.2, -10.2, t);
    const cy = THREE.MathUtils.lerp(-0.08, -0.82, t);
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 3.2, 0.68)), porcelainStoneMat);
    pier.position.set(cx, cy - 1.6, cz);
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.22, 1.85)), porcelainTrimMat);
    deck.position.set(cx, cy, cz);
    const postL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.62, 6)), porcelainTrimMat);
    postL.position.set(cx - 0.84, cy + 0.36, cz);
    const postR = postL.clone();
    postR.position.x = cx + 0.84;
    causewayGroup.add(pier, deck, postL, postR);
  }
  group.add(causewayGroup);

  // 4.2 古老白蓝条纹石砌塔身（三阶石座 + 立体石拱套门洞 + 16放射石牛腿 + 24细柱锻铁回廊 + 黄铜多层菲涅尔透镜 + 通气穹顶与避雷风标）
  // 底部三阶八角收分石座 (y: 0 ~ 2.62)
  const lhBaseStep1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(3.22, 3.46, 0.48, 8)), porcelainQuoinMat);
  lhBaseStep1.position.y = 0.24;
  lhBaseStep1.receiveShadow = true;
  const lhBaseStep2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.94, 3.12, 0.56, 8)), porcelainStoneMat);
  lhBaseStep2.position.y = 0.76;
  lhBaseStep2.receiveShadow = true;
  const lhBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.54, 2.86, 1.50, 8)), porcelainStoneMat);
  lhBase.position.y = 1.78;
  lhBase.castShadow = true;
  lhBase.receiveShadow = true;
  const lhBaseCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.66, 2.74, 0.26, 16)), porcelainTrimMat);
  lhBaseCap.position.y = 2.58;
  const lhBaseTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.54, 0.08, 8, 24)), porcelainQuoinMat);
  lhBaseTorus.rotation.x = Math.PI * 0.5;
  lhBaseTorus.position.y = 2.72;
  lighthouseRoot.add(lhBaseStep1, lhBaseStep2, lhBase, lhBaseCap, lhBaseTorus);

  // 八角底座棱角竖向隅石扶壁
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const pilaster = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 1.56, 0.28)), porcelainQuoinMat);
    pilaster.position.set(Math.cos(a) * 2.62, 1.76, Math.sin(a) * 2.62);
    pilaster.rotation.y = -a;
    lighthouseRoot.add(pilaster);
  }

  // 灯塔立体石拱套门洞与复古门前悬灯（朝向左前方观景台）
  const doorPivot = new THREE.Group();
  doorPivot.rotation.y = -0.62;
  // 门前三级弧石踏步
  for (let st = 0; st < 3; st++) {
    const dStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92 + st * 0.26, 0.16, 0.34)), porcelainTrimMat);
    dStep.position.set(0, 0.40 - st * 0.14, 2.92 + st * 0.28);
    doorPivot.add(dStep);
  }
  // 门洞两侧石壁柱与柱础柱头
  [-0.74, 0.74].forEach((jx) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 1.78, 0.62)), porcelainTrimMat);
    jamb.position.set(jx, 1.32, 2.56);
    const jambCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.14, 0.70)), porcelainQuoinMat);
    jambCap.position.set(jx, 2.22, 2.58);
    doorPivot.add(jamb, jambCap);
  });
  // 9 块放射状立体拱券石（Voussoirs）+ 突出雕花拱心石（Keystone）
  for (let v = 0; v < 9; v++) {
    const a = (v / 8) * Math.PI;
    const isKey = v === 4;
    const voussoir = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(isKey ? 0.34 : 0.26, isKey ? 0.42 : 0.32, isKey ? 0.72 : 0.64)),
      isKey ? porcelainQuoinMat : porcelainTrimMat
    );
    voussoir.position.set(Math.cos(a) * 0.74, 2.22 + Math.sin(a) * 0.74, 2.58);
    voussoir.rotation.z = a - Math.PI * 0.5;
    doorPivot.add(voussoir);
  }
  // 门顶人字石雨檐（Hood Mould）
  const doorHoodL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.12, 0.76)), porcelainQuoinMat);
  doorHoodL.position.set(-0.46, 3.04, 2.62);
  doorHoodL.rotation.z = 0.42;
  const doorHoodR = doorHoodL.clone();
  doorHoodR.position.x = 0.46;
  doorHoodR.rotation.z = -0.42;
  doorPivot.add(doorHoodL, doorHoodR);

  // 凹进拱形深蓝木门 + 锻铁门带合页 + 黄铜门环 + 暖光小铁格窗
  const doorWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.walnut, 1, 2),
    normalScale: new THREE.Vector2(0.4, 0.4),
    color: 0x1e3554,
    roughness: 0.72,
  }));
  const doorWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 1.80, 0.16)), doorWoodMat);
  doorWood.position.set(0, 1.32, 2.66);
  const doorArchTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.57, 0.57, 0.16, 14, 1, false, 0, Math.PI)), doorWoodMat);
  doorArchTop.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.5);
  doorArchTop.position.set(0, 2.20, 2.66);
  // 锻铁合页带与门环
  [0.92, 1.72].forEach((hy) => {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.08, 0.04)), wroughtIronMat);
    strap.position.set(0, hy, 2.75);
    doorPivot.add(strap);
  });
  const doorKnocker = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.018, 6, 12)), brassMat);
  doorKnocker.position.set(0.32, 1.32, 2.77);
  const doorPeep = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.32, 0.36)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffc864, emissiveIntensity: 1.5 }))
  );
  doorPeep.position.set(0, 1.98, 2.75);
  // 锻铁卷曲灯架与门前迎宾暖灯
  const lampArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.06, 0.42)), wroughtIronMat);
  lampArm.position.set(0, 2.94, 2.86);
  const doorLampCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.20, 0.18, 6)), wroughtIronMat);
  doorLampCap.position.set(0, 2.86, 3.04);
  const doorLampGlass = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.14, 10, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffc864, emissiveIntensity: 2.2 }))
  );
  doorLampGlass.position.set(0, 2.68, 3.04);
  const doorHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcb74,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  doorHalo.position.set(0, 2.68, 3.08);
  doorHalo.scale.set(2.1, 2.1, 1);
  doorPivot.add(doorWood, doorArchTop, doorKnocker, doorPeep, lampArm, doorLampCap, doorLampGlass, doorHalo);
  lighthouseRoot.add(doorPivot);

  // [PointLight #6] 灯塔底层拱门迎宾暖灯
  const lhDoorLight = new THREE.PointLight(0xffcb78, 2.4, 14, 1.55);
  lhDoorLight.position.set(11.6, 1.5, -10.5);
  group.add(lhDoorLight);

  // 主塔身微收分圆柱（y: 2.6 ~ 14.0），贴自绘白蓝条纹石砌纹理 + 安全可选链石缝 PBR 法线/粗糙度
  const lhShaftMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: lighthouseStripeTex,
    normalMap: lighthouseStripeTex?.userData?.normalMap || cloneOptTex(worldTex.normals?.ashlar, 2, 1),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: lighthouseStripeTex?.userData?.roughnessMap || cloneOptTex(worldTex.roughness?.ashlar, 2, 1),
    color: 0xffffff,
    emissive: 0x3b5984,
    emissiveIntensity: 0.34,
    roughness: 0.58,
    metalness: 0.08,
  }));
  const lhShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.56, 2.38, 11.4, 24)), lhShaftMat);
  lhShaft.position.y = 8.3;
  lhShaft.castShadow = true;
  lhShaft.receiveShadow = true;
  lighthouseRoot.add(lhShaft);

  // 4 圈外凸石雕腰线饰环
  [4.8, 7.6, 10.4, 13.1].forEach((ry, idx) => {
    const r = 2.26 - idx * 0.21;
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.09, 8, 24)), porcelainTrimMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = ry;
    lighthouseRoot.add(band);
  });

  // 螺旋攀升的 6 扇精雕石框发光舷窗（带挑出石窗台、窗楣与十字窗棂）
  const portholeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  }));
  for (let i = 0; i < 6; i++) {
    const wy = 4.0 + i * 1.68;
    const ang = -0.35 + i * 0.95;
    const r = 2.25 - (i / 6) * 0.62;
    const pw = new THREE.Group();
    pw.position.set(Math.sin(ang) * r, wy, Math.cos(ang) * r);
    pw.rotation.y = ang;
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.76, 0.22)), porcelainTrimMat);
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.09, 0.32)), porcelainQuoinMat);
    sill.position.set(0, -0.39, 0.04);
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.11, 0.28)), porcelainQuoinMat);
    lintel.position.set(0, 0.40, 0.03);
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.28, 0.54)), portholeMat);
    pane.position.z = 0.115;
    const barV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.54, 0.03)), whiteTimberMat);
    barV.position.z = 0.125;
    const barH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.03, 0.03)), whiteTimberMat);
    barH.position.z = 0.125;
    pw.add(frame, sill, lintel, pane, barV, barH);
    lighthouseRoot.add(pw);
  }

  // (a) 观景平台底部一圈 16 枚放射状雕花石材牛腿托架（Radial Stone Corbel Brackets）+ 托檐石环
  const corbelCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.60, 0.11, 8, 24)), porcelainQuoinMat);
  corbelCollar.rotation.x = Math.PI * 0.5;
  corbelCollar.position.y = 13.56;
  const corbelRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.34, 1.58, 0.84, 24)), porcelainStoneMat);
  corbelRing.position.y = 14.04;
  const galleryDeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.54, 2.44, 0.26, 24)), porcelainTrimMat);
  galleryDeck.position.y = 14.56;
  const galleryCurb = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.42, 0.08, 8, 32)), porcelainQuoinMat);
  galleryCurb.rotation.x = Math.PI * 0.5;
  galleryCurb.position.y = 14.70;
  lighthouseRoot.add(corbelCollar, corbelRing, galleryDeck, galleryCurb);

  // 三阶 S 形雕花石牛腿轮廓（ExtrudeGeometry，沿径向由 r=1.55 托挑至 r=2.48）
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0.0, 0.0);
  corbelShape.lineTo(0.92, 0.0);
  corbelShape.lineTo(0.92, -0.18);
  corbelShape.lineTo(0.68, -0.26);
  corbelShape.quadraticCurveTo(0.46, -0.36, 0.42, -0.58);
  corbelShape.lineTo(0.22, -0.74);
  corbelShape.lineTo(0.0, -0.92);
  corbelShape.closePath();
  const lhCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, { depth: 0.20, bevelEnabled: false }));
  lhCorbelGeo.translate(0, 0, -0.10);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bracket = new THREE.Mesh(lhCorbelGeo, porcelainTrimMat);
    bracket.position.set(Math.cos(a) * 1.54, 14.46, Math.sin(a) * 1.54);
    bracket.rotation.y = -a;
    lighthouseRoot.add(bracket);
    // 牛腿之间承重微弧连券装饰（Corbel Table Archlets）
    const midA = ((i + 0.5) / 16) * Math.PI * 2;
    const archlet = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.055, 6, 10, Math.PI)), porcelainQuoinMat);
    archlet.position.set(Math.cos(midA) * 2.28, 14.22, Math.sin(midA) * 2.28);
    archlet.rotation.y = -midA + Math.PI * 0.5;
    lighthouseRoot.add(archlet);
  }

  // (b) 灯塔回廊精细锻铁围栏（上下扶手环 + 中腰装饰环 + 24 根竖直细栏杆 + 8 根主立柱与黄铜立柱帽）
  const railRadius = 2.40;
  const botRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(railRadius, 0.042, 8, 32)), wroughtIronMat);
  botRail.rotation.x = Math.PI * 0.5;
  botRail.position.y = 14.80;
  const midRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(railRadius, 0.036, 8, 32)), wroughtIronMat);
  midRail.rotation.x = Math.PI * 0.5;
  midRail.position.y = 15.26;
  const topRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(railRadius, 0.058, 10, 32)), wroughtIronMat);
  topRail.rotation.x = Math.PI * 0.5;
  topRail.position.y = 15.58;
  lighthouseRoot.add(botRail, midRail, topRail);

  const fineBalusterGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.82, 6));
  const newelPostGeo = tracker.geo(new THREE.CylinderGeometry(0.045, 0.052, 0.96, 8));
  const postCapBallGeo = tracker.geo(new THREE.SphereGeometry(0.075, 8, 6));
  const postCapTipGeo = tracker.geo(new THREE.ConeGeometry(0.045, 0.11, 6));
  const friezeRingGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.018, 6, 12));

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = Math.cos(a) * railRadius;
    const rz = Math.sin(a) * railRadius;
    const isNewel = i % 3 === 0;
    const bar = new THREE.Mesh(isNewel ? newelPostGeo : fineBalusterGeo, wroughtIronMat);
    bar.position.set(rx, isNewel ? 15.14 : 15.16, rz);
    lighthouseRoot.add(bar);

    if (isNewel) {
      // 主立柱黄铜球形立柱帽（Post Cap Finials）
      const capBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.056, 0.06, 8)), wroughtIronMat);
      capBase.position.set(rx, 15.64, rz);
      const capBall = new THREE.Mesh(postCapBallGeo, brassMat);
      capBall.position.set(rx, 15.72, rz);
      const capTip = new THREE.Mesh(postCapTipGeo, brassMat);
      capTip.position.set(rx, 15.82, rz);
      lighthouseRoot.add(capBase, capBall, capTip);
    } else if (i % 2 === 1) {
      // 细栏杆中段锻铁饰环
      const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.012, 6, 8)), brassMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(rx, 15.04, rz);
      lighthouseRoot.add(collar);
    }

    // 上部栏杆饰带圆形锻铁卷花环（位于中环与顶扶手环之间）
    const midA = ((i + 0.5) / 24) * Math.PI * 2;
    const scroll = new THREE.Mesh(friezeRingGeo, wroughtIronMat);
    scroll.position.set(Math.cos(midA) * railRadius, 15.42, Math.sin(midA) * railRadius);
    scroll.rotation.y = -midA + Math.PI * 0.5;
    lighthouseRoot.add(scroll);
  }

  // (c) 八角铜绿灯笼室 + 菱形交叉斜框窗棂 + 通气穹顶 + 避雷风标（y: 14.7 ~ 20.68）
  const lanternFloor = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.58, 1.62, 0.54, 8)), verdigrisMat);
  lanternFloor.position.y = 14.95;
  const lanternParapetRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.58, 0.055, 8, 24)), brassMat);
  lanternParapetRim.rotation.x = Math.PI * 0.5;
  lanternParapetRim.position.y = 15.22;
  const glassRoomMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.16,
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.30,
  }));
  const glassRoom = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.48, 1.48, 2.02, 16, 1, true)), glassRoomMat);
  glassRoom.position.y = 16.20;
  const lanternTopCornice = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.72, 1.56, 0.22, 16)), verdigrisMat);
  lanternTopCornice.position.y = 17.24;
  lighthouseRoot.add(lanternFloor, lanternParapetRim, glassRoom, lanternTopCornice);

  // 8 根竖向铜绿窗梃 + 16 根菱形交叉黄铜斜撑窗框（经典诺曼底灯塔螺旋斜棂）
  const diagBarGeo = tracker.geo(new THREE.BoxGeometry(0.042, 2.38, 0.042));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 2.15, 0.085)), verdigrisMat);
    mullion.position.set(Math.cos(a) * 1.52, 16.20, Math.sin(a) * 1.52);
    mullion.rotation.y = -a;
    // 顶部檐口小型黄铜排水饰钉
    const spout = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.22, 6)), brassMat);
    spout.rotation.z = -Math.PI * 0.5;
    spout.rotation.y = -a;
    spout.position.set(Math.cos(a) * 1.76, 17.26, Math.sin(a) * 1.76);
    lighthouseRoot.add(mullion, spout);

    // 菱形交叉斜框
    const midA = ((i + 0.5) / 8) * Math.PI * 2;
    [-1, 1].forEach((sgn) => {
      const diag = new THREE.Mesh(diagBarGeo, brassMat);
      diag.position.set(Math.cos(midA) * 1.50, 16.20, Math.sin(midA) * 1.50);
      diag.rotation.y = -midA + Math.PI * 0.5;
      diag.rotation.z = sgn * 0.48;
      lighthouseRoot.add(diag);
    });
  }

  // 铜绿立缝弧形主穹顶（配 8 道外凸黄铜立缝穹顶肋）
  const domeRoof = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1.62, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)), verdigrisMat);
  domeRoof.position.y = 17.24;
  lighthouseRoot.add(domeRoof);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.63, 0.036, 6, 12, Math.PI * 0.48)), brassMat);
    rib.position.y = 17.24;
    rib.rotation.y = a;
    lighthouseRoot.add(rib);
  }

  // 顶部通气穹顶（Slatted Bronze Ventilator Cupola · y: 18.72 ~ 19.44）
  const cupolaBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.64, 0.18, 12)), brassMat);
  cupolaBase.position.y = 18.78;
  const cupolaVentCore = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.38, 0.38, 0.36, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffe4a0, emissive: 0xffc864, emissiveIntensity: 0.9, roughness: 0.3 }))
  );
  cupolaVentCore.position.y = 19.04;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const louverCol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.38, 0.08)), verdigrisMat);
    louverCol.position.set(Math.cos(a) * 0.48, 19.04, Math.sin(a) * 0.48);
    louverCol.rotation.y = -a;
    lighthouseRoot.add(louverCol);
  }
  const cupolaCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.56, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)), verdigrisMat);
  cupolaCap.position.y = 19.22;
  const domeVent = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 12, 10)), brassMat);
  domeVent.position.y = 19.80;
  const spireRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.052, 1.12, 6)), brassMat);
  spireRod.position.y = 20.32;

  // 避雷风标（Lightning Rod & Rotating Coastal Weathervane · y = 20.18）
  const lhCompassX = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 6)), brassMat);
  lhCompassX.rotation.z = Math.PI * 0.5;
  lhCompassX.position.y = 20.12;
  const lhCompassZ = lhCompassX.clone();
  lhCompassZ.rotation.set(Math.PI * 0.5, 0, 0);
  const lhWeathervanePivot = new THREE.Group();
  lhWeathervanePivot.position.y = 20.38;
  const lhVaneShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 6)), brassMat);
  lhVaneShaft.rotation.z = Math.PI * 0.5;
  const lhVaneHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.32, 4)), brassMat);
  lhVaneHead.rotation.z = -Math.PI * 0.5;
  lhVaneHead.position.x = 0.62;
  const lhVaneTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.28, 0.03)), brassMat);
  lhVaneTail.position.x = -0.48;
  lhWeathervanePivot.add(lhVaneShaft, lhVaneHead, lhVaneTail);

  const beaconTipMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde047,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const beaconTip = new THREE.Sprite(beaconTipMat);
  beaconTip.position.y = 20.92;
  beaconTip.scale.set(0.95, 0.95, 1);
  lighthouseRoot.add(cupolaBase, cupolaVentCore, cupolaCap, domeVent, spireRod, lhCompassX, lhCompassZ, lhWeathervanePivot, beaconTip);

  // 4.3 【创意亮点①】灯室黄铜多层菲涅尔透镜棱镜环架 + 34 米双向旋转体积光束 Shader + 魔导调频星环
  const beaconRotor = new THREE.Group();
  beaconRotor.position.y = 16.20;
  // 初始朝向直接斜掠月光海面与野花悬崖，入场第一帧即呈现震撼体积光束！
  beaconRotor.rotation.y = -Math.PI * 0.58;
  lighthouseRoot.add(beaconRotor);

  // 黄铜时钟齿轮旋转底座 + 多面菲涅尔水晶核心 + 5 层折射棱镜环架 + 双侧牛眼聚光镜
  const lensCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffe0a3),
    emissiveIntensity: 3.4,
    roughness: 0.06,
    metalness: 0.15,
  }));
  const fresnelCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 1.55,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const lensCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.46, 1)), lensCoreMat);
  lensCore.scale.set(1, 1.38, 1);
  const lensRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.055, 8, 24)), brassMat);
  lensRingA.rotation.x = Math.PI * 0.5;
  const lensRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.038, 8, 20)), lensCoreMat);
  beaconRotor.add(lensCore, lensRingA, lensRingB);

  // 黄铜旋转齿轮台座
  const lensPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.02, 1.12, 0.18, 16)), brassMat);
  lensPedestal.position.y = -0.84;
  const lensCrown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.66, 0.78, 0.12, 16)), brassMat);
  lensCrown.position.y = 0.82;
  beaconRotor.add(lensPedestal, lensCrown);

  // 5 层同心阶梯水晶菲涅尔折射棱镜环（Catadioptric Prism Tiers）+ 黄铜压环
  [
    [-0.58, 0.72, 0.068],
    [-0.32, 0.88, 0.072],
    [0.00, 0.96, 0.080],
    [0.32, 0.88, 0.072],
    [0.58, 0.72, 0.068],
  ].forEach(([ty, tr, tube]) => {
    const prismRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(tr, tube, 8, 24)), fresnelCrystalMat);
    prismRing.rotation.x = Math.PI * 0.5;
    prismRing.position.y = ty;
    const brassClamp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(tr + tube * 0.55, 0.026, 6, 24)), brassMat);
    brassClamp.rotation.x = Math.PI * 0.5;
    brassClamp.position.y = ty + tube * 0.72;
    beaconRotor.add(prismRing, brassClamp);
  });

  // 8 道弧形黄铜子午线棱镜笼骨架（Meridian Brass Frame Ribs）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ribArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.034, 6, 14, Math.PI * 0.62)), brassMat);
    ribArc.rotation.y = a;
    ribArc.rotation.z = -Math.PI * 0.31;
    beaconRotor.add(ribArc);
  }

  // 对向双组第一阶菲涅尔牛眼聚光透镜（沿 +Z 主光束与 -Z 副光束正对出光）
  [-1, 1].forEach((dirZ) => {
    const bullGroup = new THREE.Group();
    bullGroup.position.set(0, 0, dirZ * 0.96);
    [
      [0.44, 0.042],
      [0.30, 0.036],
      [0.16, 0.032],
    ].forEach(([br, bt]) => {
      const bRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(br, bt, 8, 18)), brassMat);
      const cRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(br - 0.045, bt * 0.85, 8, 18)), fresnelCrystalMat);
      bullGroup.add(bRing, cRing);
    });
    const eye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 8)), lensCoreMat);
    eye.scale.set(1, 1, 0.55);
    bullGroup.add(eye);
    beaconRotor.add(bullGroup);
  });

  // 调频激活时绽放的外围魔导星环（双层悬浮光环）
  const prismRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismRingOuter = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(2.15, 2.45, 36)), prismRingMat);
  prismRingOuter.rotation.x = Math.PI * 0.5;
  const prismRingInner = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.72, 1.86, 36)), prismRingMat);
  prismRingInner.rotation.x = Math.PI * 0.35;
  beaconRotor.add(prismRingOuter, prismRingInner);

  // 灯室中心柔和爆发光晕
  const beaconHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffe2a8,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const beaconHalo = new THREE.Sprite(beaconHaloMat);
  beaconHalo.scale.set(5.4, 5.4, 1);
  beaconRotor.add(beaconHalo);

  // [PointLight #5] 灯塔魔导核心主灯
  const beaconLight = new THREE.PointLight(0xffdf9e, 4.2, 34, 1.45);
  beaconLight.position.set(0, 0, 0);
  beaconRotor.add(beaconLight);

  // 创建双向 34 米旋转体积光锥（自定义 GLSL Fresnel + 微尘丝缕 + 双频极光混色 Shader）
  function createLighthouseBeam(length, nearR, farR) {
    const geo = tracker.geo(new THREE.CylinderGeometry(nearR, farR, length, 24, 1, true));
    // 将圆柱沿 +Z 方向平铺，近端位于原点 (0,0,0)
    geo.translate(0, -length * 0.5, 0);
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColA: { value: new THREE.Color(0xffe1a0) },
        uColB: { value: new THREE.Color(0xfff5d6) },
        uOpacity: { value: 0.32 },
        uAuroraMix: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColA;
        uniform vec3 uColB;
        uniform float uOpacity;
        uniform float uAuroraMix;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vec3 V = normalize(vViewPos);
          float fresnel = pow(abs(dot(normalize(vNormalV), V)), 1.55);
          // vUv.y = 1 在灯室近端，0 在 34 米远端
          float distFade = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
          float coreHot = pow(vUv.y, 2.2) * 0.55;
          float rays = 0.72 + 0.28 * sin(vUv.x * 37.699 + uTime * 1.1) * cos(vUv.y * 16.0 - uTime * 1.8);
          float dust = 0.82 + 0.18 * sin(vUv.y * 28.0 - uTime * 2.4 + vUv.x * 18.84);
          float ribbon = 0.5 + 0.5 * sin(vUv.x * 12.566 + vUv.y * 10.0 - uTime * 2.6);
          vec3 col = mix(uColA, uColB, ribbon * (0.35 + uAuroraMix * 0.65));
          float alpha = fresnel * (distFade + coreHot) * rays * dust * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
        }
      `,
    }));
    return { mesh: new THREE.Mesh(geo, mat), mat };
  }

  // 主光束（局部56m ≈ 世界31m，微微俯倾横扫夜海月道与海蚀岩崖）+ 对向副光束（局部46m ≈ 世界26m，平扫远海星穹）
  const mainBeam = createLighthouseBeam(56.0, 0.78, 6.8);
  mainBeam.mesh.rotation.x = 0.22; // 向下微倾扫过海面与礁崖
  const secondaryBeam = createLighthouseBeam(46.0, 0.68, 5.6);
  secondaryBeam.mesh.rotation.y = Math.PI;
  secondaryBeam.mesh.rotation.x = 0.06;
  beaconRotor.add(mainBeam.mesh, secondaryBeam.mesh);

  // 灯塔调频魔导底座石碑（位于观塔连桥入口交互点 x: 13.4, z: -0.95）
  const prismPedestal = new THREE.Group();
  prismPedestal.position.set(13.4, 0.02, -0.95);
  const pedStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.44, 1.05, 8)), porcelainStoneMat);
  pedStone.position.y = 0.52;
  const pedCrystal = H.createCrystalCluster(tracker, { scale: 0.46, color: 0x7dd3fc, emissive: 0x0284c7 });
  pedCrystal.group.position.y = 1.02;
  prismPedestal.add(pedStone, pedCrystal.group);
  group.add(prismPedestal);

  group.add(lighthouseRoot);

  /* ==========================================================================
   * 阶段二 · 前景纵深取景框（左/右海风斜树、前景风化礁石与近景花丛）
   * ========================================================================== */
  const fgTreeL = H.createStylizedTree(tracker, { style: 'mapleBlue', scale: 1.08, seed: 5 });
  fgTreeL.group.position.set(-19.8, -0.1, 4.4);
  fgTreeL.group.rotation.z = -0.12; // 海风向陆地吹斜
  const fgTreeR = H.createStylizedTree(tracker, { style: 'oak', scale: 0.96, seed: 17 });
  fgTreeR.group.position.set(20.6, -0.1, 4.2);
  fgTreeR.group.rotation.z = -0.16;
  const midBackTree = H.createStylizedTree(tracker, { style: 'mapleBlue', scale: 0.82, seed: 29 });
  midBackTree.group.position.set(-22.2, 0, -2.5);
  group.add(fgTreeL.group, fgTreeR.group, midBackTree.group);
  customUpdaters.push((dt, elapsed, env) => {
    fgTreeL.update(elapsed, env);
    fgTreeR.update(elapsed, env);
    midBackTree.update(elapsed, env);
  });

  // 前景左右风化海礁剪影
  [[-15.2, 0.25, 4.3, 1.3, 0.7, 0.9], [14.2, 0.2, 4.5, 1.4, 0.8, 1.0], [21.8, 0.4, 1.2, 1.6, 1.1, 1.2]].forEach(([x, y, z, sx, sy, sz]) => {
    const rock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.95, 0)), basaltMat);
    rock.scale.set(sx, sy, sz);
    rock.position.set(x, y, z);
    group.add(rock);
  });

  /* ==========================================================================
   * 权威出口构建（buildPortalsFromMeta · 100% 匹配 meta.connections）
   * ========================================================================== */
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      town: { x: -21.2, z: 0.6, spawnX: -19.0, spawnZ: 0.6, color: 0x60a5fa },
    },
    SCENE_META.walkBounds
  );
  // 设置场景默认出生点：中段黄金观景位，左侧观贝栈台、中景银白月道与海蚀岩崖、右侧月虹灯塔与旋转光束全景同框
  spawns.default = [-1.6, 0.7];
  portalMarkers.forEach((m) => floorMarkers.push(m));

  /* ==========================================================================
   * 阶段四 · 创意化：5 大高质感微交互状态与地面提示符
   * ========================================================================== */
  // 交互①：灯塔调频模式（0 = 暖琥珀海航光 | 1 = 冰蓝月虹极光频 | 2 = 双色星辰谐振频）
  const LIGHTHOUSE_MODES = [
    {
      label: '暖琥珀海航光',
      colA: 0xffe09c,
      colB: 0xbae6fd,
      secColA: 0xffd27d,
      secColB: 0xe0f2fe,
      lightCol: 0xffdf9e,
      pulseCol: 0xffcb74,
      auroraMix: 0.25,
      auroraHorizon: 0.22,
      speed: 0.34,
      beamOp: 0.48,
      haloScale: 6.2,
      ringOp: 0.18,
      msg: '灯塔棱镜回归「暖琥珀海航光」，温暖的航标长柱稳稳拂过辽阔月海，为夜航渔船指引归途。',
    },
    {
      label: '冰蓝月虹极光频',
      colA: 0x38bdf8,
      colB: 0xc4b5fd,
      secColA: 0x7dd3fc,
      secColB: 0xe0f2fe,
      lightCol: 0x7dd3fc,
      pulseCol: 0x38bdf8,
      auroraMix: 1.0,
      auroraHorizon: 0.68,
      speed: 0.92,
      beamOp: 0.48,
      haloScale: 7.4,
      ringOp: 0.72,
      msg: '魔导棱镜共振成功！旋转体积光束瞬间化作「冰蓝月虹极光频」，天海尽头亮起横贯海平线的冰蓝月虹倒影！',
    },
    {
      label: '双色星辰谐振频',
      colA: 0x60a5fa,
      colB: 0xfde047,
      secColA: 0xf472b6,
      secColB: 0x7dd3fc,
      lightCol: 0xbae6fd,
      pulseCol: 0xa78bfa,
      auroraMix: 0.85,
      auroraHorizon: 0.82,
      speed: 1.18,
      beamOp: 0.52,
      haloScale: 8.1,
      ringOp: 0.92,
      msg: '菲涅尔透镜进入「双色星辰谐振频」——冰蓝月虹与香槟星芒交错旋转，整片东境海崖仿佛置身星辰之海！',
    },
  ];
  let lighthouseModeIdx = 0;
  let lighthouseBoost = 0;

  // 交互②：月虹螺拾遗星链状态（0 ~ 5 枚）
  let collectedShells = 0;
  let rainbowRingPulse = 0;

  // 交互③：崖边眺望海蚀柱状态
  let overlookCount = 0;
  const rippleQueue = []; // { atElapsed, u, v }

  // 交互④：露台晚宴 6 风灯级联点亮状态
  let villaBanquetLit = false;
  let villaCascadeClock = 0;

  // 交互⑤：双石灯笼祈风花瓣海风状态
  let prayerWindBoost = 0;

  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    mk.group.position.set(x, 0.02, z);
    group.add(mk.group);
    floorMarkers.push(mk);
    return mk;
  }

  addInteractMarker(13.4, -0.6, 0x38bdf8);
  addInteractMarker(-6.8, 1.5, 0xf9a8d4);
  addInteractMarker(2.2, -1.9, 0x7dd3fc);
  addInteractMarker(-14.8, -1.1, 0xfbbf24);
  addInteractMarker(8.6, -1.5, 0xfde68a);

  let currentElapsedRef = 0;

  const interactables = [
    {
      id: 'lighthouse_prism',
      label: '调频海崖灯塔魔导棱镜',
      prompt: '按 [E] 调频灯塔旋转体积光束',
      x: 13.4,
      z: -0.6,
      radius: 2.35,
      onInteract() {
        lighthouseModeIdx = (lighthouseModeIdx + 1) % LIGHTHOUSE_MODES.length;
        lighthouseBoost = 1.0;
        const m = LIGHTHOUSE_MODES[lighthouseModeIdx];
        playSfx('crystal');
        playSfx('magic');
        triggerAtmospherePulse({ color: m.pulseCol, intensity: 7.5, x: 12.4, y: 8.5, z: -10 });
        water.triggerRipple(0.66, 0.44);
        notify(`✦ 灯塔棱镜调频 · 【${m.label}】——${m.msg}`, 4600);
      },
    },
    {
      id: 'moonbow_shells',
      label: '拾取白沙湾月虹螺',
      prompt: '按 [E] 拾取散发虹彩的月虹螺',
      x: -6.8,
      z: 1.5,
      radius: 2.35,
      onInteract() {
        if (collectedShells < 5) {
          const item = shellItems[collectedShells];
          item.state = 'flying';
          item.flyT = 0;
          collectedShells += 1;
          const pal = shellPalette[item.idx];
          playSfx('chime');
          if (collectedShells === 5) {
            playSfx('magic');
            rainbowRingPulse = 1.0;
          }
          triggerShellBurst(item.startPos, pal.emissive);
          triggerAtmospherePulse({
            color: pal.emissive,
            intensity: collectedShells === 5 ? 7.2 : 4.6,
            x: -6.8,
            y: 2.4,
            z: 0.6,
          });
          const lines = [
            `拾得第 1/5 枚「${item.name}」！微凉的螺壳凌空浮起，在星丝间缀下第一缕海潮微光。`,
            `拾得第 2/5 枚「${item.name}」！海浪曾把它轻推到脚边，如今它化作星链上的霞色珠辉。`,
            `拾得第 3/5 枚「${item.name}」！凑近聆听，螺壳深处仍留着维斯特利亚海岸悠长的潮汐声。`,
            `拾得第 4/5 枚「${item.name}」！四枚月虹螺彼此呼应，淡紫星链在白沙湾上空轻柔旋转。`,
            `✦ 集齐全部 5/5 枚「${item.name}」！五枚月虹螺连成璀璨的「月虹贝壳星链」，珍珠虹环在海风中盛放——这是只属于《海与贝壳》之夜的珍贵纪念。`,
          ];
          notify(lines[collectedShells - 1], collectedShells === 5 ? 5200 : 4000);
        } else {
          rainbowRingPulse = 1.0;
          playSfx('chime');
          playSfx('crystal');
          triggerShellBurst(starChainCenter, 0x93c5fd);
          triggerAtmospherePulse({ color: 0xa78bfa, intensity: 5.8, x: -6.8, y: 2.5, z: 0.5 });
          notify('轻触半空旋转的「月虹贝壳星链」，五枚月虹螺齐声清鸣，折射出如梦似幻的珍珠虹环。', 4000);
        }
      },
    },
    {
      id: 'cliff_overlook',
      label: '倚栏远眺海蚀柱与月海',
      prompt: '按 [E] 倚靠旧木栏眺望海蚀柱与月海',
      x: 2.2,
      z: -1.9,
      radius: 2.2,
      onInteract() {
        overlookCount += 1;
        gullSwoopTimer = 4.6;
        playSfx('wind');
        playSfx('water');
        // 连续调度 3 圈远海发光浪花涟漪
        water.triggerRipple(0.52, 0.28);
        rippleQueue.push(
          { at: currentElapsedRef + 0.45, u: 0.44, v: 0.38 },
          { at: currentElapsedRef + 0.95, u: 0.60, v: 0.34 }
        );
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.5, x: 3.4, y: 2.5, z: -8.0 });
        const monologues = [
          '咸润的海风拂起银发，三圈月光浪花在海蚀石拱门下荡开，海鸥振翅掠过波光银道——真想一直这样悠闲地看下去。',
          '潮声一波叠着一波轻拍玄武岩礁底，远方的孤帆与灯塔长光交错，连前世累积的疲惫都随夜潮散去了。',
          '草甸上的金黄与天蓝野花随海风伏低又扬起。原来不用追赶任何人，光是站在这片海崖吹风就足够幸福。',
        ];
        notify(monologues[(overlookCount - 1) % monologues.length], 4400);
      },
    },
    {
      id: 'villa_lanterns',
      label: '点亮海滨别墅露台晚宴风灯',
      prompt: '按 [E] 点亮 / 调暖露台晚宴风灯',
      x: -14.8,
      z: -1.1,
      radius: 2.35,
      onInteract() {
        villaBanquetLit = !villaBanquetLit;
        villaCascadeClock = 0;
        playSfx('fire');
        playSfx('chime');
        triggerAtmospherePulse({
          color: villaBanquetLit ? 0xffb347 : 0x93c5fd,
          intensity: villaBanquetLit ? 6.2 : 3.2,
          x: -14.8,
          y: 3.2,
          z: -1.4,
        });
        notify(
          villaBanquetLit
            ? '六盏锻铁风灯沿白石露台依次点亮！暖橘烛火与法式落地窗辉光交织，海滨露台化作星夜红茶晚宴。'
            : '轻手将露台风灯调为柔和微光，把星河与银色月海的静谧还给海滨别墅外廊。',
          4200
        );
      },
    },
    {
      id: 'stone_lanterns_prayer',
      label: '海崖双石灯笼祈风',
      prompt: '按 [E] 轻抚雕花石灯笼·祈愿花海微风',
      x: 8.6,
      z: -1.5,
      radius: 2.25,
      onInteract() {
        prayerWindBoost = 1.0;
        playSfx('chime');
        playSfx('wind');
        triggerAtmospherePulse({ color: 0xffe082, intensity: 6.4, x: 3.6, y: 2.6, z: -2.4 });
        notify('轻抚雕花石灯笼拂去海雾，东西两盏暖灯同步绽放温润金芒，满载金蓝荧光花瓣的柔和海风拂过整片草甸！', 4300);
      },
    },
  ];

  /* ==========================================================================
   * 可选 NPC 彩蛋：艾丽丝在白石露台旁眺望月海
   * ========================================================================== */
  const npcs = [
    {
      spriteId: 'alice',
      name: '艾丽丝',
      x: -12.2,
      z: 0.4,
      height: 2.35,
      facing: 1,
      greeting: '海风把烦心事都吹散了呢。姐姐，今晚的月光在海面上铺得好长，一起去灯塔下面走走吗？',
    },
  ];

  /* ==========================================================================
   * 实时动态帧更新 update(dt, elapsed, env)
   * ========================================================================== */
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpSecA = new THREE.Color();
  const tmpSecB = new THREE.Color();
  const tmpLightC = new THREE.Color();
  const UP_AXIS = new THREE.Vector3(0, 1, 0);
  const tmpShellTarget = new THREE.Vector3();
  const boostWindEnv = { windStrength: 0.25 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(dt, 0.08);
    currentElapsedRef = elapsed;

    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const rain = env.rainIntensity || 0;
    const fog = env.fogDensity || 0;
    const wind = env.windStrength || 0.25;
    const flash = env.lightningFlash || 0;

    // 1. 无垠大海、银白月光海道、月光轮廓海蚀岩崖与拍岸白沫 Shader 更新
    water.update(elapsed, env);
    moonRoadMat.uniforms.uTime.value = elapsed;
    moonRoadMat.uniforms.uIntensity.value = Math.max(0.28, (0.32 + nightF * 0.72 + duskF * 0.46) * (1.0 - fog * 0.48));
    moonRoadMat.uniforms.uColorCore.value.setHex(duskF > 0.45 ? 0xffe4bc : sunF > 0.5 ? 0xfff8e6 : 0xf4f9ff);
    moonRoadMat.uniforms.uColorEdge.value.setHex(duskF > 0.45 ? 0xfca5a5 : sunF > 0.5 ? 0xbae6fd : 0x93c5fd);

    moonlitReefMat.uniforms.uTime.value = elapsed;
    moonlitReefMat.uniforms.uNight.value = nightF;
    moonlitReefMat.uniforms.uDusk.value = duskF;
    moonlitReefMat.uniforms.uSun.value = sunF;
    moonlitReefMat.uniforms.uFlash.value = flash;

    // 远景海岸岬角与山脊大气透视同步昼夜/薄雾/闪电
    for (let i = 0; i < coastalRidgeMats.length; i++) {
      const cu = coastalRidgeMats[i].uniforms;
      cu.uNight.value = nightF;
      cu.uDusk.value = duskF;
      cu.uSun.value = sunF;
      cu.uFog.value = fog;
      cu.uFlash.value = flash;
    }

    for (let i = rippleQueue.length - 1; i >= 0; i--) {
      if (elapsed >= rippleQueue[i].at) {
        water.triggerRipple(rippleQueue[i].u, rippleQueue[i].v);
        rippleQueue.splice(i, 1);
      }
    }
    foamMat.uniforms.uTime.value = elapsed;
    foamMat.uniforms.uWind.value = wind + rain * 0.45;
    foamMat.uniforms.uOpacity.value = 0.44 + sunF * 0.14 + nightF * 0.16 + wind * 0.16 + flash * 0.35;
    foamMat.uniforms.uColor.value.setHex(duskF > 0.45 ? 0xffdfc4 : sunF > 0.5 ? 0xf0f9ff : 0xcceeff);

    // 礁石拍岸白环呼吸
    for (const rh of reefHaloMats) {
      const pulse = 1.0 + Math.sin(elapsed * 2.1 + rh.phase) * 0.12;
      rh.mesh.scale.set(rh.baseSX * pulse, rh.baseSZ * pulse, 1);
      rh.mat.opacity = (0.24 + 0.14 * Math.sin(elapsed * 2.1 + rh.phase)) * (0.8 + wind * 0.4 + sunF * 0.15);
    }

    // 远航孤帆缓慢巡航与轻微颠簸
    shipGroup.position.x = ((elapsed * 0.45 + 24) % 72) - 36;
    shipGroup.position.y = -3.12 + Math.sin(elapsed * 1.9) * 0.08;
    shipGroup.rotation.z = Math.sin(elapsed * 1.5) * 0.06;
    mastLampMat.opacity = 0.32 + nightF * 0.56 + duskF * 0.38;

    // 2. 雨天 PBR 湿润反光响应
    for (const entry of rainReactiveMats) {
      entry.mat.roughness = THREE.MathUtils.lerp(entry.dryR, entry.wetR, Math.min(1, rain * 1.2));
    }

    // 3. 野花草甸、海岸蒲苇、别墅纱幔与纹章旗迎海风飘拂（自大海 -Z 吹向露台 +Z，绝不穿墙）
    if (prayerWindBoost > 0.01) {
      boostWindEnv.windStrength = Math.min(1.4, wind + prayerWindBoost * 0.9);
      meadow.update(elapsed, boostWindEnv);
    } else {
      meadow.update(elapsed, env);
    }
    for (const r of reedPivots) {
      const sway = (0.06 + wind * 0.14 + prayerWindBoost * 0.15) * Math.sin(elapsed * 2.4 + r.phase);
      r.group.rotation.z = sway;
    }
    for (const c of villaCurtains) {
      c.pivot.rotation.x = -(0.1 + Math.abs(Math.sin(elapsed * (1.5 + wind * 1.8) + c.phase)) * (0.08 + wind * 0.16));
      c.pivot.rotation.z = Math.cos(elapsed * 1.3 + c.phase) * 0.05;
    }
    for (const b of villaBanners) {
      b.pivot.rotation.x = -(0.08 + Math.abs(Math.sin(elapsed * (1.8 + wind * 2.0) + b.phase)) * (0.09 + wind * 0.17));
    }
    // 别墅屋脊金属风标与灯塔避雷风标随海风微偏转向
    const vaneWave = Math.sin(elapsed * (0.85 + wind * 1.1)) * (0.24 + wind * 0.32);
    villaWeathervanePivot.rotation.y = 0.35 + vaneWave;
    lhWeathervanePivot.rotation.y = -0.25 + vaneWave * 1.15;

    // 4. 盘旋海鸥群（含眺望交互触发的掠海俯冲演出）
    if (gullSwoopTimer > 0) gullSwoopTimer = Math.max(0, gullSwoopTimer - safeDt);
    const swoopFactor = Math.sin(Math.min(1, gullSwoopTimer / 4.6) * Math.PI);
    for (const o of seagulls) {
      const ang = elapsed * (o.speed + swoopFactor * 0.55) + o.phase;
      const gx = o.cx + Math.cos(ang) * o.rx;
      const gz = o.cz + Math.sin(ang) * o.rz + swoopFactor * 4.2;
      const gy = o.baseY - swoopFactor * 3.1 + Math.sin(elapsed * 1.7 + o.phase) * 0.55;
      o.gull.group.position.set(gx, gy, gz);
      // 朝向运动切线方向
      const dx = -Math.sin(ang) * o.rx;
      const dz = Math.cos(ang) * o.rz;
      o.gull.group.rotation.y = Math.atan2(dx, dz);
      o.gull.group.rotation.z = -0.22 - swoopFactor * 0.2;
      const flap = Math.sin(elapsed * (o.flapSpeed + swoopFactor * 4.5) + o.phase * 2.0) * 0.52;
      o.gull.leftPivot.rotation.z = flap;
      o.gull.rightPivot.rotation.z = -flap;
    }

    // 5. 灯塔旋转体积光束 & 魔导棱镜 3 频调频演出
    const mode = LIGHTHOUSE_MODES[lighthouseModeIdx];
    lighthouseBoost = Math.max(0, lighthouseBoost - safeDt * 0.85);
    const smoothK = 1 - Math.exp(-safeDt * 3.6);

    beaconRotor.rotation.y += safeDt * (mode.speed + lighthouseBoost * 1.2);
    lensCore.rotation.y -= safeDt * 1.6;
    lensRingB.rotation.x = elapsed * 1.4;
    lensRingB.rotation.y = elapsed * 0.9;
    prismRingOuter.rotation.z = elapsed * 0.75;
    prismRingInner.rotation.z = -elapsed * 1.25;

    tmpColA.setHex(mode.colA);
    tmpColB.setHex(mode.colB);
    tmpSecA.setHex(mode.secColA);
    tmpSecB.setHex(mode.secColB);
    tmpLightC.setHex(mode.lightCol);

    mainBeam.mat.uniforms.uTime.value = elapsed;
    mainBeam.mat.uniforms.uColA.value.lerp(tmpColA, smoothK);
    mainBeam.mat.uniforms.uColB.value.lerp(tmpColB, smoothK);
    mainBeam.mat.uniforms.uAuroraMix.value += (mode.auroraMix - mainBeam.mat.uniforms.uAuroraMix.value) * smoothK;

    secondaryBeam.mat.uniforms.uTime.value = elapsed;
    secondaryBeam.mat.uniforms.uColA.value.lerp(tmpSecA, smoothK);
    secondaryBeam.mat.uniforms.uColB.value.lerp(tmpSecB, smoothK);
    secondaryBeam.mat.uniforms.uAuroraMix.value += (mode.auroraMix - secondaryBeam.mat.uniforms.uAuroraMix.value) * smoothK;

    // 昼夜与大雾对体积光束穿透度的影响：夜晚与海雾中光柱尤为壮观
    const envBeamMult = 0.55 + duskF * 0.45 + nightF * 0.78 + fog * 0.32 + lighthouseBoost * 0.45;
    mainBeam.mat.uniforms.uOpacity.value = mode.beamOp * envBeamMult;
    secondaryBeam.mat.uniforms.uOpacity.value = mode.beamOp * 0.85 * envBeamMult;

    lensCoreMat.emissive.lerp(tmpLightC, smoothK);
    lensCoreMat.emissiveIntensity = (2.6 + nightF * 1.2 + lighthouseBoost * 2.2);
    fresnelCrystalMat.emissive.lerp(tmpLightC, smoothK);
    fresnelCrystalMat.emissiveIntensity = (1.15 + nightF * 0.65 + lighthouseBoost * 1.35);
    beaconLight.color.lerp(tmpLightC, smoothK);
    beaconLight.intensity = (2.4 + nightF * 2.2 + duskF * 1.2 + lighthouseBoost * 4.5 + flash * 1.5);
    beaconHaloMat.color.lerp(tmpLightC, smoothK);
    const targetHaloSc = (mode.haloScale + lighthouseBoost * 2.2) * (0.94 + 0.06 * Math.sin(elapsed * 4.2));
    beaconHalo.scale.set(targetHaloSc, targetHaloSc, 1);
    beaconHaloMat.opacity = Math.min(0.98, (0.55 + nightF * 0.38 + lighthouseBoost * 0.3));

    prismRingMat.color.lerp(tmpColA, smoothK);
    prismRingMat.opacity += ((mode.ringOp + lighthouseBoost * 0.4) - prismRingMat.opacity) * smoothK;
    pedCrystal.mat.emissive.lerp(tmpColA, smoothK);
    pedCrystal.mat.emissiveIntensity = 0.55 + mode.auroraMix * 0.65 + lighthouseBoost * 1.4;
    beaconTipMat.opacity = 0.45 + 0.45 * Math.sin(elapsed * 3.0);

    // 远海水平线月虹极光倒影带联动
    horizonAuroraMat.uniforms.uTime.value = elapsed;
    horizonAuroraMat.uniforms.uColA.value.lerp(tmpColA, smoothK);
    horizonAuroraMat.uniforms.uColB.value.lerp(tmpColB, smoothK);
    const targetHorizonInt = mode.auroraHorizon * (0.35 + nightF * 0.78 + duskF * 0.35) + lighthouseBoost * 0.32;
    horizonAuroraMat.uniforms.uIntensity.value += (targetHorizonInt - horizonAuroraMat.uniforms.uIntensity.value) * smoothK;

    lhDoorLight.intensity = (0.7 + duskF * 1.1 + nightF * 1.5) * (0.95 + 0.05 * Math.sin(elapsed * 6.1));

    // 6. 【创意亮点②】月虹螺飞行入链动画、半空星链旋转与珍珠虹环绽放
    starChainGroup.rotation.y = elapsed * 0.55;
    starChainGroup.position.y = starChainCenter.y + Math.sin(elapsed * 1.8) * 0.1;
    const targetWireOp = collectedShells > 0 ? (0.28 + collectedShells * 0.12) : 0.06;
    starWireMat.opacity += (targetWireOp - starWireMat.opacity) * smoothK;
    shellChainLight.intensity += ((0.2 + collectedShells * 0.46 + rainbowRingPulse * 2.4) - shellChainLight.intensity) * smoothK;

    if (rainbowRingPulse > 0) rainbowRingPulse = Math.max(0, rainbowRingPulse - safeDt * 0.35);
    rainbowRingMat.uniforms.uTime.value = elapsed;
    const targetRingOp = collectedShells >= 5 ? (0.48 + rainbowRingPulse * 0.52) : rainbowRingPulse * 0.45;
    rainbowRingMat.uniforms.uOpacity.value += (targetRingOp - rainbowRingMat.uniforms.uOpacity.value) * smoothK;
    rainbowRingMesh.rotation.z = -elapsed * 0.35;

    for (const s of shellItems) {
      if (s.state === 'ground') {
        s.conch.group.position.y = s.startPos.y + Math.sin(elapsed * 2.5 + s.idx) * 0.03;
        s.haloMat.opacity = 0.32 + 0.25 * Math.sin(elapsed * 3.2 + s.idx);
      } else if (s.state === 'flying') {
        s.flyT = Math.min(1, s.flyT + safeDt * 0.92);
        const ease = 1 - Math.pow(1 - s.flyT, 3);
        tmpShellTarget.copy(s.targetLocal).applyAxisAngle(UP_AXIS, starChainGroup.rotation.y).add(starChainGroup.position);
        s.conch.group.position.lerpVectors(s.startPos, tmpShellTarget, ease);
        // 螺旋抛物抬升弧线
        s.conch.group.position.y += Math.sin(ease * Math.PI) * 1.35;
        s.conch.group.rotation.y += safeDt * 5.2;
        s.haloMat.opacity = 0.85;
        if (s.flyT >= 1) {
          s.state = 'orbit';
          coveGroup.remove(s.conch.group);
          starChainGroup.add(s.conch.group);
          s.conch.group.position.copy(s.targetLocal);
          s.conch.group.scale.setScalar(0.92);
          triggerShellBurst(tmpShellTarget, shellPalette[s.idx].emissive);
        }
      } else if (s.state === 'orbit') {
        s.conch.group.rotation.y = elapsed * 1.2 + s.idx;
        s.conch.group.rotation.x = Math.sin(elapsed * 1.9 + s.idx) * 0.25;
        s.haloMat.opacity = 0.55 + 0.3 * Math.sin(elapsed * 3.8 + s.idx);
      }
    }

    // 月虹螺星尘爆裂粒子更新
    if (shellBurstLife > 0) {
      shellBurstLife = Math.max(0, shellBurstLife - safeDt * 0.88);
      shellBurstMat.opacity = shellBurstLife * 0.92;
      const arr = shellBurstGeo.attributes.position.array;
      for (let i = 0; i < shellBurstCount; i++) {
        arr[i * 3] += shellBurstVel[i].vx * safeDt;
        arr[i * 3 + 1] += shellBurstVel[i].vy * safeDt;
        arr[i * 3 + 2] += shellBurstVel[i].vz * safeDt;
        shellBurstVel[i].vy -= safeDt * 1.35;
      }
      shellBurstGeo.attributes.position.needsUpdate = true;
    } else {
      shellBurstMat.opacity = 0;
    }

    // 7. 露台晚宴 6 盏风灯级联点亮 & 别墅落地窗烛光呼应
    villaCascadeClock += safeDt;
    const baseVillaLevel = 0.22 + duskF * 0.45 + nightF * 0.52;
    let avgLantern = 0;
    for (const ln of villaLanterns) {
      const target = villaBanquetLit
        ? (villaCascadeClock >= ln.delay ? 1.55 : baseVillaLevel)
        : baseVillaLevel * 0.72;
      ln.litAmount += (target - ln.litAmount) * (1 - Math.exp(-safeDt * 4.5));
      const flk = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + ln.delay * 9.0);
      ln.glassMat.emissiveIntensity = ln.litAmount * 2.1 * flk;
      ln.haloMat.opacity = Math.min(0.95, ln.litAmount * 0.52 * flk);
      const hs = 1.65 + ln.litAmount * 0.95;
      ln.halo.scale.set(hs, hs, 1);
      avgLantern += ln.litAmount;
    }
    avgLantern /= villaLanterns.length;
    terraceLight.intensity = (0.7 + avgLantern * 2.45) * (0.94 + 0.06 * Math.sin(elapsed * 8.4));

    const winLevel = 0.55 + avgLantern * 0.85 + duskF * 0.25 + nightF * 0.35;
    for (let i = 0; i < villaWindowMats.length; i++) {
      villaWindowMats[i].emissiveIntensity = winLevel;
      if (villaWindowHalos[i]) {
        villaWindowHalos[i].opacity = Math.min(0.72, 0.16 + avgLantern * 0.34);
      }
    }
    tableFlames.forEach((f, idx) => {
      const sc = (villaBanquetLit ? 1.35 : 0.75) * (0.88 + 0.22 * Math.sin(elapsed * 11 + idx * 1.9));
      f.scale.set(1, sc, 1);
    });

    // 晚宴暖橘荧光微粒袅袅升腾
    const emberTargetOp = villaBanquetLit ? 0.78 : 0.12;
    banquetEmberMat.opacity += (emberTargetOp - banquetEmberMat.opacity) * smoothK;
    const eArr = banquetEmberGeo.attributes.position.array;
    for (let i = 0; i < banquetEmberCount; i++) {
      const m = banquetEmberMeta[i];
      m.y += safeDt * m.speed * (villaBanquetLit ? 1.45 : 0.55);
      if (m.y > 3.8) m.y = 0.55;
      eArr[i * 3] = m.bx + Math.sin(elapsed * 1.4 + m.phase) * 0.22;
      eArr[i * 3 + 1] = m.y;
      eArr[i * 3 + 2] = m.bz + Math.cos(elapsed * 1.2 + m.phase) * 0.22;
    }
    banquetEmberGeo.attributes.position.needsUpdate = true;

    // 8. 崖边双石灯笼更新与祈风金蓝荧光花瓣海风旋流
    stoneLanternW.update(elapsed, env);
    stoneLanternE.update(elapsed, env);
    if (prayerWindBoost > 0) prayerWindBoost = Math.max(0, prayerWindBoost - safeDt * 0.22);
    for (const lp of lanternPulseHalos) {
      lp.mat.opacity = prayerWindBoost * 0.82 * (0.9 + 0.1 * Math.sin(elapsed * 10));
      const sc = 3.2 + prayerWindBoost * 2.6;
      lp.sprite.scale.set(sc, sc, 1);
    }

    const petalOp = Math.min(0.95, 0.26 + nightF * 0.28 + prayerWindBoost * 0.65);
    windPetalMat.opacity = petalOp;
    const petalSpd = 0.65 + wind * 1.6 + prayerWindBoost * 3.4;
    for (let i = 0; i < windPetalCount; i++) {
      const p = windPetalData[i];
      p.x += p.vx * petalSpd * safeDt;
      p.y += Math.sin(elapsed * 2.2 + p.phase) * safeDt * (0.45 + prayerWindBoost * 1.1);
      p.z += Math.cos(elapsed * 1.5 + p.phase) * safeDt * 0.38;
      if (p.x < -12) {
        p.x = 15 + Math.random() * 4;
        p.y = 0.45 + Math.random() * 3.2;
        p.z = -3.6 + Math.random() * 4.0;
      }
      petalDummy.position.set(p.x, Math.max(0.25, p.y), p.z);
      petalDummy.rotation.set(elapsed * 1.7 + p.phase, elapsed * 2.3 + p.phase, elapsed * 1.2);
      petalDummy.scale.setScalar(p.scale * (0.85 + prayerWindBoost * 0.55));
      petalDummy.updateMatrix();
      windPetalInst.setMatrixAt(i, petalDummy.matrix);
    }
    windPetalInst.instanceMatrix.needsUpdate = true;

    // 9. 树木与地面交互/传送提示符更新
    for (const fn of customUpdaters) fn(safeDt, elapsed, env);
    for (const mk of floorMarkers) mk.update(elapsed);
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["beach"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["beach"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/beach/far.js
 * 领地海崖 · 海滨别墅与月虹灯塔（beach）— R1/R7 远景全景与海天星辉增强层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、全资源 tracker 托管规范：
 *   1. 精确可逆掩隐 scenes/beach.js 中 z <= -50 的 4 座低模七面圆锥远海占位岛（dispose 完整还原，
 *      绝不触碰灯塔主体、海滨别墅露台、海蚀礁崖群、巡航孤帆、出口与交互）
 *   2. 挂载高清手绘全景弧幕 assets/world3d/backdrops/beach_far.webp（同心弧幕宽 186 × 高 68，
 *      中心抬升兼顾中景海滨别墅与灯塔剪影，地平海线自然衔接 3D 海面，绝不悬空或被中景墙体挡死）
 *   3. 叠加海面月虹星辉延伸波光带（GLSL Shader，金色与冰青月光海道随风浪与昼夜流动闪烁）
 *   4. 2 层高空无缝漫游海云带（GLSL 同心弧幕，晨/暮/夜/雾/闪电平滑响应）
 *   5. 2 层低对比远海礁岩与薄海雾弧层（柔和融合 3D 水岸与手绘海天交界）
 *   6. 夜空微闪烁星座与海际星辉光点（GLSL Points，含威斯特利亚星冠星群与海际灯火微芒）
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
 * 确保多层远景在任意横移视差与机位下绝不穿模或互相相交。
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
 * 绘制无缝水平循环的高空滨海云带贴图（供 GLSL 弧幕平滑漫游）
 */
function createCoastalCloudBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 10;
  for (let cl = 0; cl < clusters; cl++) {
    const baseCx = (cl / clusters) * w + (rng() - 0.5) * 66;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 140) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 44,
        rx: 48 + rng() * 88,
        ry: 16 + rng() * 28,
        alpha: 0.14 + rng() * 0.22,
        rim: 0.32 + rng() * 0.62,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶银白/雪瓷微光层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.22);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(246, 251, 255, ${(p.alpha * 1.05).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(196, 224, 252, ${(p.alpha * 0.56).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(196, 224, 252, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云底海面折射银金镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.32);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 232, 198, ${(p.alpha * p.rim * 0.66).toFixed(3)})`);
      gRim.addColorStop(0.60, `rgba(182, 212, 246, ${(p.alpha * p.rim * 0.30).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(182, 212, 246, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下边缘柔雾羽化（左右保持无缝循环）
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
 * 绘制低对比远海礁石轮廓与柔和海雾弧层贴图（平滑衔接 3D 海面与全景弧幕）
 */
function createSeaMistHorizonTex(THREE, tracker, {
  seed = 307,
  reefs = [],
  baseYRatio = 0.64,
  reefColor = '#446394',
  mistColor = '#a8ccf0',
  rimColor = '#d8eeff',
  mistOpacity = 0.68,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 低伏远海礁屿剪影轮廓（刻意避开中央海平线通道，只在左右外海点缀层次）
  const silhouetteYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev = Math.sin(u * Math.PI * 5.0 + seed * 0.4) * 0.035;
    for (let r = 0; r < reefs.length; r++) {
      const rf = reefs[r];
      const du = (u - rf.u) / rf.w;
      elev += rf.h * Math.exp(-du * du * 3.1);
    }
    const y = h * (baseYRatio - Math.max(-0.04, Math.min(0.42, elev)));
    silhouetteYs[x] = Math.max(h * 0.20, Math.min(h * 0.82, y));
  }

  // 1. 低对比远海岩岬剪影
  if (reefs.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x < w; x += 2) {
      ctx.lineTo(x, silhouetteYs[x]);
    }
    ctx.lineTo(w, silhouetteYs[w - 1]);
    ctx.lineTo(w, h);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(0, h * 0.24, 0, h * 0.92);
    bodyGrad.addColorStop(0.0, reefColor);
    bodyGrad.addColorStop(0.55, reefColor);
    bodyGrad.addColorStop(0.86, mistColor);
    bodyGrad.addColorStop(1.0, 'rgba(168, 204, 240, 0)');
    ctx.globalAlpha = 0.52;
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // 月光微亮海脊轮廓线
    ctx.beginPath();
    for (let x = 0; x < w; x += 3) {
      if (x === 0) ctx.moveTo(x, silhouetteYs[x]);
      else ctx.lineTo(x, silhouetteYs[x]);
    }
    ctx.strokeStyle = rimColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  // 2. 横向延展的柔和海平线薄雾带（隐去水面与远景弧幕接缝）
  for (let i = 0; i < 34; i++) {
    const cx = rng() * w;
    const cy = h * (0.48 + rng() * 0.34);
    const rx = 85 + rng() * 170;
    const ry = 18 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.12, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(168, 204, 240, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.16);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. 四周柔和羽化遮罩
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
  maskY.addColorStop(0.18, 'rgba(255,255,255,1)');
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
 * 构建海面月虹星辉延伸波光带（GLSL Shader）
 * 铺展在 y = -3.23, z: -15.5 ~ -69.5，与 scenes/beach.js 银白月道互补：
 * 在广阔海面上织出金色与冰青交织的月虹碎光、远海波鳞与星辉海道。
 */
function createMoonbowSeaShimmerBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(114, 54, 12, 24));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.30 },
      uIntensity: { value: 0.78 },
      uGoldColor: { value: new THREE.Color(0xffe19c) },
      uCyanColor: { value: new THREE.Color(0x7dd3fc) },
      uIrisColor: { value: new THREE.Color(0xc4b5fd) },
      uFlash: { value: 0 },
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
      uniform float uIntensity;
      uniform vec3 uGoldColor;
      uniform vec3 uCyanColor;
      uniform vec3 uIrisColor;
      uniform float uFlash;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        // vUv.y: 0 远海平线(z=-69.5) -> 1 近海(z=-15.5)
        float distFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
        float sideFade = smoothstep(0.0, 0.11, vUv.x) * smoothstep(1.0, 0.89, vUv.x);

        float spd = 0.85 + uWind * 1.35;
        float sway = sin(vWorldPos.z * 0.14 - uTime * (0.9 * spd)) * 1.4;

        // 两条交织的光道：中右主月虹海道（呼应 beach_far.webp 波光）+ 东侧灯塔映水金辉
        float dMain = abs(vWorldPos.x - 4.8 + sway) / mix(19.0, 9.5, 1.0 - vUv.y);
        float dTower = abs(vWorldPos.x - 16.5 - sway * 0.6) / mix(12.0, 6.5, 1.0 - vUv.y);
        float dWest = abs(vWorldPos.x + 15.5 + sway * 0.5) / 14.0;

        float mainEnv = exp(-dMain * dMain * 1.75);
        float towerEnv = exp(-dTower * dTower * 2.1) * 0.68;
        float westEnv = exp(-dWest * dWest * 2.4) * 0.34;
        float horizonGlow = exp(-pow((vUv.y - 0.16) * 4.6, 2.0)) * 0.52;

        // 多频海浪波鳞与横向破碎光带
        float w1 = sin(vWorldPos.z * 2.4 - uTime * (2.6 * spd) + sin(vWorldPos.x * 0.35 + uTime * 0.9) * 1.5);
        float w2 = cos(vWorldPos.z * 4.9 - uTime * (3.8 * spd) - vWorldPos.x * 0.52);
        float w3 = sin(vWorldPos.z * 8.6 + uTime * (4.4 * spd) + vWorldPos.x * 0.88);
        float crest = pow(clamp(0.5 + 0.28 * w1 + 0.15 * w2 + 0.10 * w3, 0.0, 1.0), 2.8);

        // 零星跳跃的碎金/冰青星辉高光微粒
        vec2 glintCell = floor(vec2(vWorldPos.x * 1.45, vWorldPos.z * 2.1 - uTime * (2.2 * spd)));
        float glint = step(0.84, hash21(glintCell)) * pow(max(0.0, w1 * 0.5 + 0.5), 1.8);

        // 冰青 + 暖金 + 淡紫月虹色带交错
        float rainbowWave = 0.5 + 0.5 * sin(vWorldPos.x * 0.14 + vWorldPos.z * 0.09 - uTime * 0.8);
        vec3 roadCol = mix(uCyanColor, uGoldColor, clamp(towerEnv * 0.9 + rainbowWave * 0.48, 0.0, 1.0));
        roadCol = mix(roadCol, uIrisColor, smoothstep(0.10, 0.45, 1.0 - vUv.y) * 0.28 * (1.0 - rainbowWave));
        roadCol += vec3(0.75, 0.88, 1.0) * uFlash * 0.45;

        float roadWeight = mainEnv + towerEnv + westEnv;
        float alpha = (roadWeight * (0.14 + crest * 0.72 + glint * 0.55) + horizonGlow * (0.35 + crest * 0.45))
          * distFade * sideFade * uIntensity;
        gl_FragColor = vec4(roadCol * (0.85 + glint * 0.65), clamp(alpha, 0.0, 0.78));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -3.23, -42.5);
  return { mesh, material: mat };
}

/**
 * 构建夜空微闪烁星座与远海星芒光点层（GLSL Shader Points）
 * 包含高空星穹散星、中右天际「威斯特利亚星冠」星座亮星与远岸孤灯微点。
 */
function createConstellationStars(THREE, tracker, rng) {
  // 精选 12 颗「威斯特利亚星冠与海航南十字」特征亮星（弧面分布于海天之上）
  const constellationPts = [
    // 中右主星座（海崖灯塔斜上方夜空）
    { x: 6.5, y: 20.5, z: -63.0, size: 15.5, col: 0xfff5d6 },
    { x: 12.2, y: 23.8, z: -63.8, size: 17.5, col: 0xbae6fd },
    { x: 18.8, y: 21.4, z: -62.4, size: 14.5, col: 0xe0f2fe },
    { x: 24.4, y: 24.6, z: -60.5, size: 16.0, col: 0xfde68a },
    { x: 15.6, y: 17.2, z: -63.2, size: 13.5, col: 0x93c5fd },
    { x: 10.4, y: 14.8, z: -63.5, size: 12.5, col: 0xfef3c7 },
    // 中左星弧（海滨别墅上空夜空）
    { x: -18.5, y: 22.8, z: -62.0, size: 16.5, col: 0xe0f2fe },
    { x: -11.4, y: 25.4, z: -63.4, size: 15.0, col: 0xfde68a },
    { x: -4.2, y: 21.6, z: -64.0, size: 14.0, col: 0xbae6fd },
    { x: -9.6, y: 17.8, z: -63.6, size: 13.0, col: 0xc4b5fd },
    // 东西远海航标微星
    { x: -34.0, y: 19.5, z: -57.5, size: 14.5, col: 0xbae6fd },
    { x: 35.5, y: 19.8, z: -57.0, size: 15.0, col: 0xfff1cc },
  ];

  const scatterSkyCount = 188;
  const horizonGlimmerCount = 32;
  const total = constellationPts.length + scatterSkyCount + horizonGlimmerCount;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cIceWhite = new THREE.Color(0xf0f9ff);
  const cSapphire = new THREE.Color(0x93c5fd);
  const cGoldStar = new THREE.Color(0xffe7a8);
  const cLilacStar = new THREE.Color(0xd8b4fe);
  const tmpCol = new THREE.Color();

  let idx = 0;

  // 1. 特征星座亮星
  for (let i = 0; i < constellationPts.length; i++) {
    const pt = constellationPts[i];
    positions[idx * 3] = pt.x;
    positions[idx * 3 + 1] = pt.y;
    positions[idx * 3 + 2] = pt.z;
    tmpCol.setHex(pt.col);
    colors[idx * 3] = tmpCol.r;
    colors[idx * 3 + 1] = tmpCol.g;
    colors[idx * 3 + 2] = tmpCol.b;
    sizes[idx] = pt.size;
    phases[idx] = rng() * Math.PI * 2;
    speeds[idx] = 1.2 + rng() * 1.4;
    idx++;
  }

  // 2. 广域高空星辰散点（沿同心大弧铺陈，y: 9.5 ~ 37.5）
  for (let i = 0; i < scatterSkyCount; i++) {
    const theta = (rng() - 0.5) * 1.85;
    const rad = 112 + (rng() - 0.5) * 14;
    const px = Math.sin(theta) * rad;
    const pz = 52.0 - Math.cos(theta) * rad;
    const py = 9.2 + Math.pow(rng(), 0.85) * 28.5;

    positions[idx * 3] = px;
    positions[idx * 3 + 1] = py;
    positions[idx * 3 + 2] = pz;

    const pick = rng();
    if (pick < 0.48) tmpCol.copy(cIceWhite);
    else if (pick < 0.74) tmpCol.copy(cSapphire);
    else if (pick < 0.90) tmpCol.copy(cGoldStar);
    else tmpCol.copy(cLilacStar);

    colors[idx * 3] = tmpCol.r;
    colors[idx * 3 + 1] = tmpCol.g;
    colors[idx * 3 + 2] = tmpCol.b;
    sizes[idx] = 5.0 + rng() * 8.8;
    phases[idx] = rng() * Math.PI * 2;
    speeds[idx] = 1.0 + rng() * 2.6;
    idx++;
  }

  // 3. 远海弧岸零星渔灯与彼岸灯塔微芒（贴近海平线 y: -1.8 ~ +5.4）
  for (let i = 0; i < horizonGlimmerCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = side * (16.0 + rng() * 48.0);
    const py = -1.6 + rng() * 6.8;
    const pz = -62.5 + Math.abs(px) * 0.24 + (rng() - 0.5) * 3.0;

    positions[idx * 3] = px;
    positions[idx * 3 + 1] = py;
    positions[idx * 3 + 2] = pz;

    if (rng() < 0.75) tmpCol.copy(cGoldStar);
    else tmpCol.copy(cSapphire);
    colors[idx * 3] = tmpCol.r;
    colors[idx * 3 + 1] = tmpCol.g;
    colors[idx * 3 + 2] = tmpCol.b;
    sizes[idx] = 6.5 + rng() * 6.5;
    phases[idx] = rng() * Math.PI * 2;
    speeds[idx] = 1.6 + rng() * 2.2;
    idx++;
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
      uIntensity: { value: 0.92 },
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
        float wA = sin(uTime * aSpeed + aPhase);
        float wB = cos(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.28 * wA + 0.16 * wB;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(18.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (68.0 / dist) * (0.88 + 0.18 * vTwinkle), 2.0, 24.0);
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
        float core = exp(-d * d * 30.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.36;
        float crossFlare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 6.0) +
                            exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 6.0)) * 0.34;
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.96), core * 0.62);
        gl_FragColor = vec4(col * (0.95 + core * 0.45), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 领地海崖远景增强层入口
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
  group.name = 'beach_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐 scenes/beach.js 中 z <= -50 的 4 座低模七面圆锥远海占位岛
   *    （严格按几何参数精确匹配，绝不触碰灯塔主体、海滨别墅、海蚀礁崖群与孤帆）
   * ========================================================================== */
  const maskedFarIslands = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radialSegments === 7 &&
        obj.position &&
        obj.position.z <= -50 &&
        obj.scale &&
        obj.scale.x >= 10
      ) {
        maskedFarIslands.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕（assets/world3d/backdrops/beach_far.webp）
   *    基准：z = -71.0, curveRadius = 132（共享同心弧心 ARC_CENTER_Z = +61.0）
   *    宽 186 × 高 68, y = -1.4：
   *      - 3D 海面后缘（y = -3.4, z = -70.2）衔接弧幕 v ≈ 0.47 处碧海波涛，零悬空零裂隙；
   *      - 画中海平线（v ≈ 0.575）落于 y ≈ +3.7（严低于主相机眼高 5.2，透视自然无上翘）；
   *      - 弧幕顶缘延伸至 y = +32.6，充分放宽抬升，在别墅与灯塔间与上方大气展露辽阔海天与云岚。
   * ========================================================================== */
  const ARC_CENTER_Z = 61.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, -1.4, -71.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/beach_far.webp',
    fallbackType: 'beach',
    width: 186,
    height: 68,
    curveRadius: ARC_CENTER_Z - (-71.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.62,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 2 层高空无缝漫游海云带（GLSL 同心弧幕，随风速平滑漂移、昼夜/闪电联动）
   * ========================================================================== */
  const cloudTexHigh = createCoastalCloudBandTex(THREE, tracker, 613);
  const cloudTexLow = createCoastalCloudBandTex(THREE, tracker, 947);

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 36, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xdcecff) },
        uGlowTint: { value: new THREE.Color(0x9bc5f8) },
        uGlowMix: { value: 0.42 },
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
          float sideFade = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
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
  if (cloudTexHigh) {
    cloudBands.push(buildCloudBand({
      zPos: -64.8,
      yPos: 23.2,
      width: 170,
      height: 17.5,
      tex: cloudTexHigh,
      repeatX: 1.45,
      speed: 0.0052,
      baseOpacity: 0.38,
    }));
  }
  if (cloudTexLow) {
    cloudBands.push(buildCloudBand({
      zPos: -61.4,
      yPos: 14.2,
      width: 162,
      height: 12.2,
      tex: cloudTexLow,
      repeatX: 1.78,
      speed: 0.0084,
      baseOpacity: 0.30,
    }));
  }

  /* ==========================================================================
   * 4. 远海礁石轮廓与低对比海雾弧层（2 层同心薄雾，柔化 3D 水面与弧幕地平线）
   * ========================================================================== */
  const mistArcConfigs = [
    {
      zPos: -57.8,
      yPos: -0.6,
      width: 158,
      height: 12.5,
      baseOpacity: 0.30,
      parallaxFactor: 0.22,
      dayHex: 0xcbe4fc,
      duskHex: 0xb695b8,
      nightHex: 0x2d4a7c,
      texOpts: {
        seed: 307,
        baseYRatio: 0.62,
        reefColor: '#486694',
        mistColor: '#b8daf7',
        rimColor: '#e4f3ff',
        mistOpacity: 0.72,
        reefs: [
          { u: 0.14, w: 0.10, h: 0.24 },
          { u: 0.26, w: 0.08, h: 0.14 },
          { u: 0.78, w: 0.11, h: 0.22 },
          { u: 0.90, w: 0.09, h: 0.18 },
        ],
      },
    },
    {
      zPos: -49.5,
      yPos: -2.0,
      width: 144,
      height: 8.6,
      baseOpacity: 0.25,
      parallaxFactor: 0.14,
      dayHex: 0xd8ecff,
      duskHex: 0xb896aa,
      nightHex: 0x25406e,
      texOpts: {
        seed: 541,
        baseYRatio: 0.68,
        reefColor: '#3f5b86',
        mistColor: '#c2e2fc',
        rimColor: '#edf7ff',
        mistOpacity: 0.78,
        reefs: [
          { u: 0.10, w: 0.10, h: 0.14 },
          { u: 0.88, w: 0.10, h: 0.15 },
        ],
      },
    },
  ];

  const seaMistArcs = [];
  for (let i = 0; i < mistArcConfigs.length; i++) {
    const mc = mistArcConfigs[i];
    const tex = createSeaMistHorizonTex(THREE, tracker, mc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, mc.width, mc.height, ARC_CENTER_Z - mc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(mc.nightHex),
      transparent: true,
      opacity: mc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, mc.yPos, mc.zPos);
    group.add(mesh);
    seaMistArcs.push({
      mesh,
      mat,
      baseY: mc.yPos,
      baseOpacity: mc.baseOpacity,
      parallaxFactor: mc.parallaxFactor,
      dayCol: new THREE.Color(mc.dayHex),
      duskCol: new THREE.Color(mc.duskHex),
      nightCol: new THREE.Color(mc.nightHex),
      phase: i * 2.1,
    });
  }

  /* ==========================================================================
   * 5. 海面月虹星辉延伸波光带（GLSL Shader）与夜空星座闪烁光点（GLSL Points）
   * ========================================================================== */
  const moonbowSea = createMoonbowSeaShimmerBand(THREE, tracker);
  group.add(moonbowSea.mesh);

  const constellationStars = createConstellationStars(THREE, tracker, rng);
  group.add(constellationStars.points);

  /* ==========================================================================
   * 6. 动态更新循环 update(dt, elapsed, env) — 预分配颜色复用，每帧零 GC
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -16.8;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 16.8;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（热路径严格零 new THREE.Color）
  const cDayBackdrop = new THREE.Color(0xf7fbff);
  const cDuskBackdrop = new THREE.Color(0xffdfc4);
  const cNightBackdrop = new THREE.Color(0x688ec9);
  const cFogDay = new THREE.Color(0xdbe9fa);
  const cFogDusk = new THREE.Color(0xc48f94);
  const cFogNight = new THREE.Color(0x223b68);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0xf5faff);
  const cCloudDusk = new THREE.Color(0xdecce6);
  const cCloudNight = new THREE.Color(0x5a7db8);
  const cCloudGlowDay = new THREE.Color(0xfff5e0);
  const cCloudGlowDusk = new THREE.Color(0xffc088);
  const cCloudGlowNight = new THREE.Color(0x90c0f8);

  const cSeaGoldDay = new THREE.Color(0xfff1c4);
  const cSeaGoldDusk = new THREE.Color(0xffba7a);
  const cSeaGoldNight = new THREE.Color(0xffe19c);
  const cSeaCyanDay = new THREE.Color(0x9ee2ff);
  const cSeaCyanDusk = new THREE.Color(0xf9a8d4);
  const cSeaCyanNight = new THREE.Color(0x7dd3fc);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor !== undefined ? e.nightFactor : 0.85, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.30);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 同步横移视差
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

    // 1. 全景弧幕色彩、自发光亮度与大气雾融
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.74);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.82);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.84);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.40, fog * 0.32 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.48);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.72 + sun * 0.14;
      const duskLit = 0.68;
      const nightLit = 0.50;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.15);
      backdrop.material.emissiveIntensity = emit + lightning * 0.52;
    }

    // 2. 高空无缝漫游海云带更新
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.80);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.84);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.52);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.86);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.72 + wind * 1.55)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.28 + dusk * 0.52 + night * 0.26;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.68,
        cb.baseOpacity * (0.86 + fog * 0.34 + rain * 0.18) * (1.0 - night * 0.20) + lightning * 0.18
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 远海礁石与海雾弧层更新
    for (let i = 0; i < seaMistArcs.length; i++) {
      const sm = seaMistArcs[i];
      tmpColA.copy(sm.dayCol);
      if (dusk > 0.01) tmpColA.lerp(sm.duskCol, dusk * 0.86);
      if (night > 0.01) tmpColA.lerp(sm.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.40);
      sm.mat.color.copy(tmpColA);

      const breathe = 0.93 + 0.07 * Math.sin(elapsed * 0.42 + sm.phase);
      sm.mat.opacity = Math.min(0.62, sm.baseOpacity * (0.84 + fog * 0.78 + rain * 0.22) * breathe);
      sm.mesh.position.x = smoothCamX * sm.parallaxFactor + Math.sin(elapsed * 0.16 + sm.phase) * 0.55;
      sm.mesh.position.y = sm.baseY + Math.cos(elapsed * 0.25 + sm.phase) * 0.09;
    }

    // 4. 海面月虹星辉波光带更新
    const uSea = moonbowSea.material.uniforms;
    uSea.uTime.value = elapsed;
    uSea.uWind.value = wind + rain * 0.45;
    uSea.uFlash.value = lightning;

    tmpColA.copy(cSeaGoldDay);
    if (dusk > 0.01) tmpColA.lerp(cSeaGoldDusk, dusk * 0.88);
    if (night > 0.01) tmpColA.lerp(cSeaGoldNight, night * 0.90);
    uSea.uGoldColor.value.copy(tmpColA);

    tmpColB.copy(cSeaCyanDay);
    if (dusk > 0.01) tmpColB.lerp(cSeaCyanDusk, dusk * 0.75);
    if (night > 0.01) tmpColB.lerp(cSeaCyanNight, night * 0.92);
    uSea.uCyanColor.value.copy(tmpColB);

    const seaGlow = (0.34 + sun * 0.36 + dusk * 0.44 + night * 0.62) * (1.0 - fog * 0.44);
    uSea.uIntensity.value = THREE.MathUtils.clamp(seaGlow + lightning * 0.28, 0.16, 0.96);

    // 5. 夜空微闪烁星座光点更新
    const uStar = constellationStars.material.uniforms;
    uStar.uTime.value = elapsed;
    const starVis = (0.04 + dusk * 0.56 + night * 1.05) * (1.0 - fog * 0.58 - rain * 0.25);
    uStar.uIntensity.value = THREE.MathUtils.clamp(starVis, 0.0, 1.25);
    constellationStars.points.position.x = smoothCamX * 0.16;
  }

  function dispose() {
    for (let i = 0; i < maskedFarIslands.length; i++) {
      try {
        maskedFarIslands[i].obj.visible = maskedFarIslands[i].prevVisible;
      } catch (_) {}
    }
    maskedFarIslands.length = 0;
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
 * js/world3d/layers/beach/near.js
 * 领地海崖 · 海滨别墅与月虹灯塔（beach）— R2/R3/R4/R6/R7 前景框景、中景立面与潮池镜滩层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、全资源 tracker 托管规范：
 *   1. 清剿低模塑料绿球（可逆隐藏 scenes/beach.js 白沙湾 4 处低模二十面体绿球+米色球丛，
 *      并在原位替换为细腻多层 H.createLayeredFoliageCluster 滨海野花/冰花灌丛，dispose 完整还原）
 *   2. R2 电影级前景框景（z > walkBounds.maxZ = 2.8，严格留空中央步道与 hero/near/props/far 4 机位）：
 *      - 左右上角海风弯曲古松枝桠与垂花藤（TubeGeometry + snowPine/oak/frostBloom/ivy + 风摆）
 *      - 前景左右底角层理海蚀礁石与白石观海低栏柱（严格退守中央视野外缘，零遮挡灯塔与主道）
 *   3. R3 中景海滨别墅露台与灯塔连桥解积木化：
 *      - 别墅外廊 4 跨斜角哥特石拱券 + 3 扇法式落地窗凹拱石框 + 灯塔石栈桥头白石拱门
 *        （H.createExtrudedGothicArch + worldTex.bumps.ashlar / roughness PBR 凹凸肌理）
 *      - 海风轻扬的雪瓷白半透露台帷幔与皇家蓝威斯特利亚纹章旗（H.createDrapedFabricBanner）
 *   4. R4 5 处高反光潮汐镜面水洼（H.createWetPuddleMirror，联动雨风与主角踏水涟漪）+
 *      全员接触阴影贴花（H.createContactShadowDecal 覆盖柱脚/石阶/晚宴桌椅/栈台/长椅/灯柱/栏柱/礁石）
 *   5. R7 海雾月光微尘与滨海星萤（H.createSunbeamDustMotes，冰青/月白/淡金柔和渐变）
 */

function createSculptedCoastalRockGeo(THREE, tracker, rx, ry, rz, seed) {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const strata = 1.0 + 0.13 * Math.sin(y * 7.4 + seed) + 0.09 * Math.cos(x * 4.2 - z * 3.9 + seed * 1.6);
    const flatTop = y > 0.35 ? (0.35 + (y - 0.35) * 0.42) : y;
    const baseFlare = y < 0 ? (1.0 + Math.abs(y) * 0.24) : (1.0 - y * 0.18);
    x *= rx * strata * baseFlare;
    y = flatTop * ry * (y < 0 ? 0.52 : 1.0);
    z *= rz * strata * baseFlare;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'beach_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -22.5,
    maxX: 22.5,
    minZ: -2.4,
    maxZ: 2.8,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.72; // 3.52（严守步行南界之外）

  // 共享 PBR 凹凸与粗糙度贴图（严禁把 worldTex 共享贴图塞入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;

  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xecf3fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.06,
  }));

  const coastalReefMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5d6e87,
    emissive: 0x16243d,
    emissiveIntensity: 0.24,
    bumpMap: bumpAshlar,
    bumpScale: 0.036,
    roughnessMap: roughAshlar,
    roughness: 0.82,
    metalness: 0.08,
  }));

  const seaPineBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a2c22,
    bumpMap: bumpWood,
    bumpScale: 0.028,
    roughnessMap: roughWood,
    roughness: 0.88,
    metalness: 0.03,
  }));

  const goldAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c46e,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2636,
    bumpMap: bumpIron,
    bumpScale: 0.015,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const seaGlowJewelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.25,
    roughness: 0.14,
    metalness: 0.18,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const rainReactiveMats = [
    { mat: whiteStoneMat, dryR: 0.62, wetR: 0.22 },
    { mat: coastalReefMat, dryR: 0.82, wetR: 0.30 },
  ];

  /* ==========================================================================
   * 【〇】清剿低模塑料绿球（全局审图铁律）：
   *    精确匹配并可逆隐藏 scenes/beach.js 白沙湾边缘 4 处低模二十面体绿球+球体蒲苇丛
   *    ([-10.3, 2.35], [-10.1, -2.35], [-4.1, -2.55], [-4.8, 2.75])，
   *    在原位换装细腻多层 H.createLayeredFoliageCluster 滨海野花/常春藤灌丛。
   * ========================================================================== */
  const maskedGreenBlobs = [];
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.traverse((obj) => {
      if (
        obj &&
        obj.isGroup &&
        obj.children &&
        obj.children.length === 5 &&
        obj.position &&
        obj.position.y > 0.005 &&
        obj.position.y < 0.06
      ) {
        const c0 = obj.children[0];
        const c4 = obj.children[4];
        const firstIsGreenIco =
          c0 &&
          c0.isMesh &&
          c0.geometry &&
          c0.geometry.type === 'IcosahedronGeometry' &&
          c0.material &&
          c0.material.color &&
          c0.material.color.getHex() === 0x5c8f68;
        const lastIsPlumeSphere =
          c4 &&
          c4.isMesh &&
          c4.geometry &&
          c4.geometry.type === 'SphereGeometry' &&
          c4.material &&
          c4.material.color &&
          c4.material.color.getHex() === 0xe6dec8;
        if (firstIsGreenIco && lastIsPlumeSphere) {
          maskedGreenBlobs.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      }
    });
  }

  // 在原 4 处坐标换装细腻手绘多层滨海冰花/蔷薇/常春藤灌丛 + 接触阴影（精确贴合白沙湾 y=0.06 与崖草 y=0.02 标高）
  const replacedCoveClumps = [
    { x: -10.3, y: 0.062, z: 2.35, styleA: 'frostBloom', styleB: 'ivy', w: 1.38, h: 0.92, seed: 811 },
    { x: -10.1, y: 0.018, z: -2.35, styleA: 'ivy', styleB: 'frostBloom', w: 1.32, h: 0.88, seed: 812 },
    { x: -4.1, y: 0.018, z: -2.55, styleA: 'frostBloom', styleB: 'rose', w: 1.28, h: 0.86, seed: 813 },
    { x: -4.8, y: 0.062, z: 2.75, styleA: 'rose', styleB: 'frostBloom', w: 1.36, h: 0.90, seed: 814 },
  ];
  for (let i = 0; i < replacedCoveClumps.length; i++) {
    const rc = replacedCoveClumps[i];
    const bushMain = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: rc.styleA,
      width: rc.w,
      height: rc.h,
      depth: rc.w * 0.85,
      layers: 7,
      swayAmp: 0.048,
      seed: rc.seed,
      withShadow: true,
    });
    bushMain.position.set(rc.x, rc.y, rc.z);
    group.add(bushMain);
    foliageAnimators.push(bushMain);

    const bushAccent = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: rc.styleB,
      width: rc.w * 0.78,
      height: rc.h * 0.72,
      depth: rc.w * 0.70,
      layers: 5,
      swayAmp: 0.052,
      seed: rc.seed + 29,
      withShadow: false,
    });
    bushAccent.position.set(rc.x + (i % 2 === 0 ? 0.28 : -0.26), rc.y, rc.z + 0.14);
    group.add(bushAccent);
    foliageAnimators.push(bushAccent);
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z >= fgEdgeZ = 3.52，严格留空中央视野与 4 机位）
   * ========================================================================== */

  // 1. 左右上角探入画面的海风弯曲古松枝桠与垂花藤
  //    右侧锚点刻意让开月虹灯塔投影区间（x_proj ≈ +3.7），完整守护灯塔旋转光束与穹顶！
  function addCoastalPineBough({
    rootX,
    rootY,
    rootZ,
    dirSign, // +1 从左向右探入 | -1 从右向左探入
    canopyStyleA,
    canopyStyleB,
    vineStyleA,
    vineStyleB,
    seedBase,
    reach = 3.0,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 饱经海风吹弯的沧桑古松主干斜枝（TubeGeometry）
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.52, 0.30),
      new THREE.Vector3(dirSign * reach * 0.35, 0.16, 0.08),
      new THREE.Vector3(dirSign * reach * 0.70, -0.26, -0.18),
      new THREE.Vector3(dirSign * reach, -0.42, -0.36),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 16, 0.105, 7, false)),
      seaPineBarkMat
    );
    pivot.add(mainBranch);

    // 下探副枝（模拟海崖悬松枝节）
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.30, 0.12, 0.06),
      new THREE.Vector3(dirSign * reach * 0.58, -0.56, -0.32),
      new THREE.Vector3(dirSign * reach * 0.84, -0.84, -0.48),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 12, 0.060, 6, false)),
      seaPineBarkMat
    );
    pivot.add(subBranch);

    // 上扬梢枝
    const twigCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.58, -0.14, -0.12),
      new THREE.Vector3(dirSign * reach * 0.82, 0.10, -0.24),
      new THREE.Vector3(dirSign * reach * 1.04, 0.02, -0.34),
    ]);
    const twigBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(twigCurve, 10, 0.036, 6, false)),
      seaPineBarkMat
    );
    pivot.add(twigBranch);

    // 主层古松/苍翠叶冠（snowPine / oak）
    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleA,
      width: 2.75,
      height: 1.65,
      depth: 1.55,
      layers: 9,
      swayAmp: 0.055,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.78, -0.18, -0.22);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    // 次层交错叶簇（营造海风压低的层次针叶轮廓）
    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleB,
      width: 2.15,
      height: 1.38,
      depth: 1.32,
      layers: 7,
      swayAmp: 0.060,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.44, -0.62, -0.40);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    // 垂落海崖冰花藤与常春藤（vine）
    const vineA = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleA,
      width: 1.42,
      height: 2.05,
      depth: 0.46,
      layers: 6,
      swayAmp: 0.072,
      seed: seedBase + 3,
      withShadow: false,
    });
    vineA.position.set(dirSign * reach * 0.86, -0.26, -0.34);
    pivot.add(vineA);
    foliageAnimators.push(vineA);

    const vineB = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleB,
      width: 1.15,
      height: 1.78,
      depth: 0.38,
      layers: 5,
      swayAmp: 0.068,
      seed: seedBase + 4,
      withShadow: false,
    });
    vineB.position.set(dirSign * reach * 0.50, -0.64, -0.46);
    pivot.add(vineB);
    foliageAnimators.push(vineB);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.61, dirSign });
  }

  // 主画面左上角与右上角海风古松探枝（精准收束于极外上角，hero/near/props/far 四机位均零遮挡中央与灯塔）
  addCoastalPineBough({
    rootX: -11.2,
    rootY: 7.75,
    rootZ: fgEdgeZ + 3.05,
    dirSign: 1,
    canopyStyleA: 'snowPine',
    canopyStyleB: 'oak',
    vineStyleA: 'frostBloom',
    vineStyleB: 'ivy',
    seedBase: 111,
    reach: 3.05,
  });
  addCoastalPineBough({
    rootX: 8.65,
    rootY: 7.95,
    rootZ: fgEdgeZ + 3.08,
    dirSign: -1,
    canopyStyleA: 'snowPine',
    canopyStyleB: 'oak',
    vineStyleA: 'ivy',
    vineStyleB: 'frostBloom',
    seedBase: 211,
    reach: 2.55,
  });

  // 漫游至西侧海滨别墅与东侧灯塔远端时的呼应海松探枝
  addCoastalPineBough({
    rootX: -24.4,
    rootY: 7.55,
    rootZ: fgEdgeZ + 2.45,
    dirSign: 1,
    canopyStyleA: 'oak',
    canopyStyleB: 'snowPine',
    vineStyleA: 'wisteria',
    vineStyleB: 'ivy',
    seedBase: 311,
    reach: 2.65,
  });
  addCoastalPineBough({
    rootX: 24.4,
    rootY: 7.55,
    rootZ: fgEdgeZ + 2.45,
    dirSign: -1,
    canopyStyleA: 'snowPine',
    canopyStyleB: 'oak',
    vineStyleA: 'frostBloom',
    vineStyleB: 'ivy',
    seedBase: 411,
    reach: 2.65,
  });

  // 2. 前景左右底角海蚀礁石群与白石观海低栏柱（严格退守左右底角，高度 <= 0.85m，彻底留空中央视野）
  const fgRockSpecs = [
    { x: -10.25, y: 0.10, z: fgEdgeZ + 0.96, rx: 1.38, ry: 0.72, rz: 1.02, s: 11.4, bush: 'frostBloom' },
    { x: -8.55, y: 0.04, z: fgEdgeZ + 0.72, rx: 0.92, ry: 0.48, rz: 0.76, s: 14.8, bush: null },
    { x: 7.85, y: 0.06, z: fgEdgeZ + 0.82, rx: 1.08, ry: 0.56, rz: 0.84, s: 21.6, bush: 'rose' },
    { x: 16.85, y: 0.12, z: fgEdgeZ + 0.94, rx: 1.44, ry: 0.74, rz: 1.04, s: 26.2, bush: 'frostBloom' },
  ];
  for (let i = 0; i < fgRockSpecs.length; i++) {
    const rk = fgRockSpecs[i];
    const rockMesh = new THREE.Mesh(
      createSculptedCoastalRockGeo(THREE, tracker, rk.rx, rk.ry, rk.rz, rk.s),
      coastalReefMat
    );
    rockMesh.position.set(rk.x, rk.y, rk.z);
    rockMesh.receiveShadow = true;
    group.add(rockMesh);

    const sh = H.createContactShadowDecal(tracker, {
      w: rk.rx * 2.35,
      d: rk.rz * 2.35,
      opacity: 0.42,
      y: 0.012,
    });
    sh.position.set(rk.x, 0.012, rk.z);
    group.add(sh);

    if (rk.bush) {
      const crevice = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: rk.bush,
        width: 1.24,
        height: 0.78,
        depth: 0.96,
        layers: 6,
        swayAmp: 0.042,
        seed: 510 + i * 19,
        withShadow: false,
      });
      crevice.position.set(rk.x + (rk.x < 0 ? 0.65 : -0.65), -0.02, rk.z - 0.18);
      group.add(crevice);
      foliageAnimators.push(crevice);
    }
  }

  // 前景南侧两翼白石观海低栏柱与绳索护栏段（中央 [-10.8, +7.2] 彻底敞开供野花坡与 4 机位通透取景）
  const lowParapetSegments = [
    [-17.4, -10.8],
    [7.4, 12.6],
    [15.8, 19.6],
  ];
  const bollardProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.18, 0.10),
    new THREE.Vector2(0.125, 0.18),
    new THREE.Vector2(0.14, 0.36),
    new THREE.Vector2(0.105, 0.62),
    new THREE.Vector2(0.145, 0.72),
    new THREE.Vector2(0.135, 0.80),
    new THREE.Vector2(0.075, 0.88),
    new THREE.Vector2(0.002, 0.92),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 12));
  const bollardCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const curbGeo = tracker.geo(new THREE.BoxGeometry(1, 0.14, 0.24));
  const railBarGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 1, 8));
  railBarGeo.rotateZ(Math.PI * 0.5);

  const bollardCoords = [];
  const curbSpecs = [];
  const railZ = fgEdgeZ + 0.08; // 3.60

  for (let s = 0; s < lowParapetSegments.length; s++) {
    const [x0, x1] = lowParapetSegments[s];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;
    curbSpecs.push({ x: mid, len });
    const count = Math.max(3, Math.round(len / 1.85) + 1);
    for (let k = 0; k < count; k++) {
      const bx = x0 + (k / (count - 1)) * len;
      bollardCoords.push(bx);
    }
  }

  const tmpObj = new THREE.Object3D();
  const bollardInst = new THREE.InstancedMesh(bollardGeo, whiteStoneMat, bollardCoords.length);
  const capInst = new THREE.InstancedMesh(bollardCapGeo, goldAccentMat, bollardCoords.length);
  for (let i = 0; i < bollardCoords.length; i++) {
    const bx = bollardCoords[i];
    tmpObj.position.set(bx, 0, railZ);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    bollardInst.setMatrixAt(i, tmpObj.matrix);

    tmpObj.position.set(bx, 0.96, railZ);
    tmpObj.updateMatrix();
    capInst.setMatrixAt(i, tmpObj.matrix);

    const bsh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.36, y: 0.011 });
    bsh.position.set(bx, 0.011, railZ);
    group.add(bsh);
  }
  bollardInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  group.add(bollardInst, capInst);

  for (let i = 0; i < curbSpecs.length; i++) {
    const cs = curbSpecs[i];
    const curb = new THREE.Mesh(curbGeo, whiteStoneMat);
    curb.scale.set(cs.len + 0.25, 1, 1);
    curb.position.set(cs.x, 0.07, railZ);
    curb.receiveShadow = true;

    const topRail = new THREE.Mesh(railBarGeo, goldAccentMat);
    topRail.scale.set(cs.len, 1, 1);
    topRail.position.set(cs.x, 0.72, railZ);
    group.add(curb, topRail);
  }

  /* ==========================================================================
   * 【二】R3 中景海滨别墅露台、观海拱窗与灯塔石桥拱门解积木化
   * ========================================================================== */

  // 1. 别墅外廊 4 跨斜角尖拱石券（衔接 5 根科林斯白柱，坐标精确匹配 scenes/beach.js villaGroup @ (-16.8, 0, -4.9)）
  const villaPorticoBays = [-20.475, -18.025, -15.575, -13.125];
  for (let i = 0; i < villaPorticoBays.length; i++) {
    const arch = H.createExtrudedGothicArch(tracker, {
      width: 1.90,
      height: 4.90,
      frameWidth: 0.24,
      depth: 0.36,
      springRatio: 0.78,
      color: 0xf1f6fd,
      accentColor: 0xe8c776,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    arch.position.set(villaPorticoBays[i], 0.52, -2.88);
    group.add(arch);
  }

  // 2. 别墅 3 扇法式落地拱窗外重精雕斜角石窗框（外包既有窗洞 x = -20.1, -16.8, -13.5, z = -3.42）
  const villaWindowXs = [-20.1, -16.8, -13.5];
  for (let i = 0; i < villaWindowXs.length; i++) {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 1.78,
      height: 4.44,
      frameWidth: 0.18,
      depth: 0.26,
      springRatio: 0.72,
      color: 0xf5f9ff,
      accentColor: 0xe8c776,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    winArch.position.set(villaWindowXs[i], 0.90, -3.32);
    group.add(winArch);
  }

  // 3. 灯塔雪白石栈桥入口观海哥特白石拱门（跨立于 causewayGroup 起点 (13.2, -0.04, -3.15)，零挡路零重叠）
  const causewayArchGroup = new THREE.Group();
  causewayArchGroup.position.set(13.2, -0.04, -3.15);
  const causewayArch = H.createExtrudedGothicArch(tracker, {
    width: 2.34,
    height: 4.18,
    frameWidth: 0.28,
    depth: 0.38,
    springRatio: 0.64,
    color: 0xedf4fc,
    accentColor: 0xe8c776,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: true,
  });
  causewayArchGroup.add(causewayArch);

  // 拱顶星盘指南冠饰与冰晶自发光宝珠（零 PointLight）
  const compassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.025, 8, 22)), goldAccentMat);
  compassRing.position.set(0, 4.46, 0);
  const compassGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), seaGlowJewelMat);
  compassGem.position.set(0, 4.46, 0);
  const compassSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.34, 6)), goldAccentMat);
  compassSpire.position.set(0, 4.86, 0);
  causewayArchGroup.add(compassRing, compassGem, compassSpire);
  group.add(causewayArchGroup);

  // 4. 海风轻扬的雪瓷白半透露台帷幔与皇家蓝威斯特利亚领地纹章旗（H.createDrapedFabricBanner）
  //    (a) 别墅外廊 4 幅雪瓷半透束腰海风帷幔
  const curtainXs = [-21.25, -19.55, -14.05, -12.35];
  for (let i = 0; i < curtainXs.length; i++) {
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.88,
      height: 4.42,
      primaryColor: '#eef6ff',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.12,
      swallowtail: false,
      tieBack: true,
      fringe: false,
      withRod: true,
      anchor: 'top',
    });
    if (drape.clothMesh && drape.clothMesh.material) {
      drape.clothMesh.material.transparent = true;
      drape.clothMesh.material.opacity = 0.82;
    }
    drape.position.set(curtainXs[i], 5.36, -2.68);
    group.add(drape);
    bannerAnimators.push({ banner: drape, phase: i * 1.15, mult: 1.12 });
  }

  //    (b) 灯塔石桥拱门双侧皇家蓝冰晶纹章燕尾垂旗
  const archBannerSpecs = [
    { x: 11.72, y: 3.64, z: -2.92, ry: -0.10, emblem: 'crystal' },
    { x: 14.68, y: 3.64, z: -2.92, ry: 0.10, emblem: 'crystal' },
  ];
  for (let i = 0; i < archBannerSpecs.length; i++) {
    const ab = archBannerSpecs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.66,
      height: 2.04,
      primaryColor: '#1658eb',
      accentColor: '#e8c776',
      emblem: ab.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(ab.x, ab.y, ab.z);
    b.rotation.y = ab.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: 4.2 + i * 1.35, mult: 1.0 });
  }

  //    (c) 露台石阶北端 & 东海崖观景段两根独立雕花白石旗柱 + 迎海风纹章旗
  const standardPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.052, 3.85, 8));
  const standardBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 8));
  const standardFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));
  const coastalStandards = [
    { x: -10.55, z: -2.65, primary: '#1658eb', accent: '#e8c776', emblem: 'crest' },
    { x: 16.25, z: -2.15, primary: '#1e40af', accent: '#f3d27a', emblem: 'fleur' },
  ];
  for (let i = 0; i < coastalStandards.length; i++) {
    const cs = coastalStandards[i];
    const sg = new THREE.Group();
    sg.position.set(cs.x, 0, cs.z);
    const base = new THREE.Mesh(standardBaseGeo, whiteStoneMat);
    base.position.y = 0.17;
    const pole = new THREE.Mesh(standardPoleGeo, forgedIronMat);
    pole.position.y = 1.98;
    const finial = new THREE.Mesh(standardFinialGeo, goldAccentMat);
    finial.position.y = 3.98;
    sg.add(base, pole, finial);

    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.68,
      height: 1.92,
      primaryColor: cs.primary,
      accentColor: cs.accent,
      emblem: cs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(0, 3.66, 0.12);
    sg.add(b);
    sg.add(H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.38, y: 0.011 }));
    group.add(sg);
    bannerAnimators.push({ banner: b, phase: 7.4 + i * 1.6, mult: 1.18 });
  }

  /* ==========================================================================
   * 【三】R4 5 处高反光潮汐镜面水洼（H.createWetPuddleMirror）+ 全员接触阴影去悬浮
   * ========================================================================== */

  // 1. 5 处潮池 / 露台雨光镜面水洼（精准匹配局部地表标高，绝无 Z-fighting）
  const puddleConfigs = [
    // 白沙湾西侧潮池（sandCove 顶面 y = 0.06）
    { x: -8.55, y: 0.068, z: 0.85, rx: 1.66, rz: 1.02, col: 0x8cc9f5, baseOp: 0.74, alwaysRipple: true, seed: 31 },
    // 白沙湾东侧浅潮池（紧邻潮石标本与月光漂流瓶）
    { x: -5.25, y: 0.068, z: 0.55, rx: 1.36, rz: 0.84, col: 0x98cdf8, baseOp: 0.72, alwaysRipple: true, seed: 47 },
    // 海滨别墅白石露台微湿镜面（terraceDeck 顶面 y = 0.15）
    { x: -17.85, y: 0.162, z: -0.55, rx: 1.48, rz: 0.90, col: 0xa6cef5, baseOp: 0.68, alwaysRipple: false, seed: 63 },
    // 崖顶石板小径中央潮露镜洼（主道旁，呼应月光与主角踏水涟漪）
    { x: 0.65, y: 0.022, z: 0.88, rx: 1.58, rz: 0.92, col: 0x92c5f4, baseOp: 0.68, alwaysRipple: false, seed: 79 },
    // 东段灯塔观景步道湿润洼地（倒映旋转灯塔长光）
    { x: 10.55, y: 0.022, z: -0.75, rx: 1.56, rz: 0.94, col: 0x88c4f4, baseOp: 0.70, alwaysRipple: false, seed: 97 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: pc.alwaysRipple,
      y: pc.y,
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      alwaysRipple: pc.alwaysRipple,
      lastStepRipple: -10,
    });
  }

  // 2. 全员扎根接触阴影贴花（H.createContactShadowDecal）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0d1728,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // (a) 别墅 5 根外廊立柱柱础阴影（台基顶面 y = 0.52）
  const villaColXs = [-21.7, -19.25, -16.8, -14.35, -11.9];
  for (let i = 0; i < villaColXs.length; i++) {
    addShadow(villaColXs[i], 0.532, -2.88, 1.15, 1.15, 0.42, 'rect');
  }

  // (b) 别墅石砌露台边缘、石阶与星夜晚宴圆桌 + 4 把晚宴椅（露台顶面 y = 0.15）
  addShadow(-15.5, 0.012, 1.05, 11.4, 1.10, 0.36, 'rect'); // 露台前缘
  addShadow(-9.68, 0.012, -0.40, 1.85, 2.85, 0.38, 'rect'); // 露台石阶
  addShadow(-14.8, 0.160, -1.35, 3.05, 3.05, 0.44, 'oval'); // 晚宴圆桌
  const banquetChairAngles = [0.5, 2.1, 3.6, 5.2];
  for (let i = 0; i < banquetChairAngles.length; i++) {
    const a = banquetChairAngles[i];
    addShadow(-14.8 + Math.cos(a) * 1.56, 0.160, -1.35 + Math.sin(a) * 1.56, 0.88, 0.88, 0.36, 'oval');
  }

  // (c) 观贝白石浅木栈台、石踏步、旧浮木与西端滨海指路木牌
  addShadow(-6.8, 0.014, -1.55, 3.55, 3.05, 0.42, 'rect');
  addShadow(-6.8, 0.068, -0.11, 2.25, 0.78, 0.36, 'rect');
  addShadow(-9.4, 0.068, 1.95, 1.95, 0.62, 0.36, 'oval');
  addShadow(-20.4, 0.012, -1.65, 0.82, 0.82, 0.38, 'oval');

  // (d) 崖边观海木长椅、东西双雕花石灯笼、灯塔调频水晶石碑
  addShadow(3.8, 0.012, -2.05, 2.35, 1.12, 0.42, 'rect');
  addShadow(-1.4, 0.012, -2.65, 1.38, 1.38, 0.42, 'oval');
  addShadow(8.6, 0.012, -2.45, 1.38, 1.38, 0.42, 'oval');
  addShadow(13.4, 0.012, -0.95, 1.32, 1.32, 0.42, 'oval');

  // (e) 悬崖北缘 13 根风化旧木栏柱脚接触阴影
  for (let i = 0; i < 13; i++) {
    const fx = -5.2 + i * 1.4;
    const fz = -3.22 + Math.sin(i * 0.65) * 0.22;
    addShadow(fx, 0.012, fz, 0.56, 0.56, 0.34, 'oval');
  }

  // (f) 既有前景风化海礁与斜风海树底部接触阴影
  const existingFgGrounds = [
    [-19.8, 4.4, 2.6, 2.4, 0.38],
    [20.6, 4.2, 2.4, 2.2, 0.38],
    [-22.2, -2.5, 2.1, 2.0, 0.38],
    [-15.2, 4.3, 2.8, 2.1, 0.40],
    [14.2, 4.5, 3.0, 2.2, 0.40],
    [21.8, 1.2, 3.2, 2.5, 0.40],
  ];
  for (let i = 0; i < existingFgGrounds.length; i++) {
    const [gx, gz, gw, gd, op] = existingFgGrounds[i];
    addShadow(gx, 0.012, gz, gw, gd, op, 'oval');
  }

  /* ==========================================================================
   * 【四】R7 海雾月光微尘与滨海星萤粒子（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 中央花海与崖顶海风月光微尘
    {
      x: 0.8, y: 2.75, z: -1.15, rz: -0.14,
      opts: {
        count: 84,
        width: 11.5,
        height: 4.8,
        depth: 5.2,
        colors: [0x7dd3fc, 0xf0f9ff, 0xffe9a8, 0xbae6fd],
        size: 21,
        opacity: 0.72,
        speed: 0.34,
        seed: 701,
      },
    },
    // 白沙贝壳湾潮池星萤
    {
      x: -7.1, y: 2.15, z: 0.25, rz: -0.10,
      opts: {
        count: 64,
        width: 7.4,
        height: 4.2,
        depth: 4.8,
        colors: [0x93c5fd, 0xe0f2fe, 0xfde68a, 0xc4b5fd],
        size: 20,
        opacity: 0.68,
        speed: 0.30,
        seed: 702,
      },
    },
    // 海滨别墅露台暖冷光尘交融带
    {
      x: -14.8, y: 2.95, z: -1.55, rz: 0.12,
      opts: {
        count: 56,
        width: 7.8,
        height: 4.6,
        depth: 4.2,
        colors: [0xffe4a8, 0xfff8e6, 0xbae6fd, 0x7dd3fc],
        size: 19,
        opacity: 0.64,
        speed: 0.28,
        seed: 703,
      },
    },
    // 东段灯塔石桥与月虹海雾微尘
    {
      x: 12.8, y: 3.10, z: -2.10, rz: -0.18,
      opts: {
        count: 68,
        width: 8.2,
        height: 5.2,
        depth: 4.6,
        colors: [0x7dd3fc, 0xffe9a8, 0xf0f9ff, 0x93c5fd],
        size: 22,
        opacity: 0.74,
        speed: 0.36,
        seed: 704,
      },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 0.85;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 拱门星盘冰晶微芒与雨天石材湿润 PBR 响应
    seaGlowJewelMat.emissiveIntensity = 0.72 + dusk * 0.55 + night * 0.95 + lightning * 1.1
      + Math.sin(elapsed * 2.6) * 0.18;
    compassGem.rotation.y = elapsed * 0.65;

    const wetT = Math.min(1, rain * 1.15);
    for (let i = 0; i < rainReactiveMats.length; i++) {
      const rm = rainReactiveMats[i];
      rm.mat.roughness = THREE.MathUtils.lerp(rm.dryR, rm.wetR, wetT);
    }

    // 2. 前景海松枝桠、垂花藤与替换后的滨海灌丛随海风摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.016 + wind * 0.036;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.22 + wind * 1.45) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.88 + bs.seed) * boughAmp * 0.45;
    }

    // 3. 别墅半透露台帷幔与领地皇家蓝纹章旗随海风轻拂
    const baseBannerStrength = 0.52 + wind * 1.65;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, baseBannerStrength * ba.mult);
    }

    // 4. 5 处潮汐水镜与露台湿石镜面：联动雨风波动 + 主角踏水微涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        const tideBonus = pe.alwaysRipple ? 0.14 : 0;
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.68 + tideBonus + rain * 0.42));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 海雾月光微尘与滨海星萤粒子漂浮
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedGreenBlobs.length; i++) {
      try {
        maskedGreenBlobs[i].obj.visible = maskedGreenBlobs[i].prevVisible;
      } catch (_) {}
    }
    maskedGreenBlobs.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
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
 * js/world3d/layers/beach/props.js
 * 领地海崖 · 海滨别墅与月虹灯塔（beach）— R5/R6/R8 英雄级《海与贝壳》精致道具景与原著微交互层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、全资源 tracker 托管规范：
 *   1. 英雄道具组 A【海崖雪瓷野餐茶歇席】@ (-2.95, 0, 1.95)：
 *      - 顶点褶皱亚麻野餐毯（自绘皇家蓝格纹与香槟金蕾丝边纹理）+ 低矮藤编野餐匣（黄铜扣/皮带/毛毯）
 *      - H.createTeaServiceSet 雪瓷三层茶具（热气袅袅）+ H.createDetailedBookstack 素描本与海风丝带书签
 *      - 冰蓝刺绣软垫与雪瓷花瓶，全员配接触阴影
 *   2. 英雄道具组 B【潮池贝壳标本与月光漂流瓶】@ (-4.35, 0, -0.78)：
 *      - 湿润扁平玄武岩潮石台座 + 定制 LatheGeometry 透明软木塞玻璃漂流瓶（内嵌卷起羊皮纸信笺与微弱星芒自发光，零 PointLight）
 *      - 定制 LatheGeometry 螺旋海螺 + 珠母扇贝标本 + 敞盖木标本盒与黄铜小放大镜
 *   3. 英雄道具组 C【海崖雕花观景灯柱与海景画架】@ (5.35, 0, -1.42)：
 *      - 3 盏 H.createCarvedLanternPost（withLight: false，防风暖金玻璃罩 + 地面微光碟片）
 *      - 核桃木写生画架 + H.createOrnateFramePainting（subject: 'seascape', withPointLight: false）
 *      - 旋木圆凳 + ExtrudeGeometry 调色盘与六色油彩 + LatheGeometry 松节油瓶与画笔
 *   4. R6 海崖野花丛（H.createLayeredFoliageCluster frostBloom/rose/wisteria）与贝砾/落瓣/风吹素描纸散落
 *   5. R8 3 处克制西幻轻小说《海与贝壳》口吻 [E] 微交互（与既有出口/交互/NPC 全程间距 >= 2.2m，配 H.createFloorMarker）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 自绘雪瓷亚麻野餐毯 CanvasTexture（皇家蓝格纹边框 + 香槟金蕾丝花边 + 四角冰晶暗纹） */
function createPicnicLinenTex(THREE, tracker) {
  const w = 512;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 雪瓷暖白亚麻底布
  ctx.fillStyle = '#f6f8fc';
  ctx.fillRect(0, 0, w, h);

  // 细密亚麻经纬织纹
  ctx.strokeStyle = 'rgba(186, 206, 232, 0.24)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // 柔和冰蓝菱格暗纹（中央主区）
  ctx.strokeStyle = 'rgba(125, 178, 240, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 56; x <= w - 56; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 48);
    ctx.lineTo(x, h - 48);
    ctx.stroke();
  }
  for (let y = 48; y <= h - 48; y += 36) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(w - 56, y);
    ctx.stroke();
  }

  // 皇家蓝外缘双织带
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 14;
  ctx.strokeRect(26, 24, w - 52, h - 48);
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 40, w - 84, h - 80);

  // 香槟金细绣线与外缘蕾丝波浪金边
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(34, 32, w - 68, h - 64);

  ctx.fillStyle = '#f3d482';
  for (let x = 14; x < w - 10; x += 14) {
    ctx.beginPath();
    ctx.arc(x, 9, 4.2, 0, Math.PI * 2);
    ctx.arc(x, h - 9, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 14; y < h - 10; y += 14) {
    ctx.beginPath();
    ctx.arc(9, y, 4.2, 0, Math.PI * 2);
    ctx.arc(w - 9, y, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 四角小型威斯特利亚雪晶刺绣角徽
  const corners = [[68, 62], [w - 68, 62], [68, h - 62], [w - 68, h - 62]];
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy] = corners[i];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#e5c16b';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 自绘藤编野餐匣编织纹理 CanvasTexture */
function createWickerWeaveTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#9a7144';
  ctx.fillRect(0, 0, sz, sz);

  const cell = 16;
  for (let y = 0; y < sz; y += cell) {
    for (let x = 0; x < sz; x += cell) {
      const alt = ((x / cell) + (y / cell)) % 2 === 0;
      const grad = alt
        ? ctx.createLinearGradient(x, y, x + cell, y)
        : ctx.createLinearGradient(x, y, x, y + cell);
      grad.addColorStop(0.0, '#78522d');
      grad.addColorStop(0.45, '#c49660');
      grad.addColorStop(0.55, '#d1a46d');
      grad.addColorStop(1.0, '#734d28');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      ctx.strokeStyle = 'rgba(42, 24, 10, 0.36)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 1.4);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制 LatheGeometry 优雅螺旋尖塔海螺（与扇贝组成潮池贝壳标本组） */
function createLatheSpiralConch(THREE, tracker, mat, goldRimMat) {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.018, 0.03),
    new THREE.Vector2(0.032, 0.06),
    new THREE.Vector2(0.028, 0.075),
    new THREE.Vector2(0.052, 0.115),
    new THREE.Vector2(0.044, 0.132),
    new THREE.Vector2(0.076, 0.180),
    new THREE.Vector2(0.066, 0.198),
    new THREE.Vector2(0.104, 0.255),
    new THREE.Vector2(0.116, 0.310),
    new THREE.Vector2(0.092, 0.365),
    new THREE.Vector2(0.048, 0.405),
    new THREE.Vector2(0.002, 0.422),
  ];
  const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(profile, 22)), mat);
  body.rotation.z = -Math.PI * 0.44;
  body.castShadow = true;
  g.add(body);

  // 螺旋壳脊珍珠细棱环
  const ridgeYs = [0.068, 0.125, 0.190, 0.268];
  const ridgeRs = [0.031, 0.051, 0.075, 0.106];
  for (let i = 0; i < ridgeYs.length; i++) {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ridgeRs[i], 0.0065, 6, 18)),
      goldRimMat
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ridgeYs[i];
    body.add(ring);
  }
  return g;
}

/** 定制浮雕波纹扇贝壳（ExtrudeGeometry 扇形贝体 + 放射状珠母肋脊） */
function createFlutedScallopShell(THREE, tracker, mat) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const ribs = 9;
  const rOut = 0.145;
  for (let i = 0; i <= ribs * 2; i++) {
    const t = i / (ribs * 2);
    const a = -Math.PI * 0.42 + t * Math.PI * 0.84;
    const rad = i % 2 === 0 ? rOut : rOut * 0.90;
    shape.lineTo(Math.sin(a) * rad, Math.cos(a) * rad);
  }
  shape.closePath();

  const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  geo.rotateX(-Math.PI * 0.5);
  const shell = new THREE.Mesh(geo, mat);
  shell.castShadow = true;
  g.add(shell);

  // 放射状贝壳肋线
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.006, 0.125, 5));
  ribGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < 5; i++) {
    const a = -0.58 + (i / 4) * 1.16;
    const rib = new THREE.Mesh(ribGeo, mat);
    rib.position.set(Math.sin(a) * 0.068, 0.022, -Math.cos(a) * 0.068);
    rib.rotation.y = -a;
    g.add(rib);
  }
  return g;
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'beach_props_layer';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共用 PBR 贴图引用（绝不把共享 worldTex 贴图放进 tracker.tex）
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const tapestryBump = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  // 共享精细材质
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3221,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8a5e3c,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3bf68,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c2e1c,
    roughness: 0.56,
    metalness: 0.08,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf6faff,
    roughness: 0.16,
    metalness: 0.05,
    clearcoat: 0.88,
    clearcoatRoughness: 0.10,
  }));

  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.46,
    metalness: 0.12,
  }));

  const iceCushionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    bumpMap: tapestryBump,
    bumpScale: 0.012,
    roughness: 0.84,
    metalness: 0.02,
  }));

  const creamThrowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    bumpMap: tapestryBump,
    bumpScale: 0.014,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const wetTideRockMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3b485e,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.26,
    metalness: 0.10,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  }));

  const rainWetMats = [
    { mat: walnutMat, dryR: 0.72, wetR: 0.30 },
    { mat: honeyOakMat, dryR: 0.68, wetR: 0.28 },
  ];

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  // 0. 可逆清理落在野餐毯保护区内的基底野花草甸实例（scenes/beach.js meadow InstancedMesh），
  //    杜绝高草叶片捅穿野餐布面，dispose() 时 100% 恢复原矩阵
  const meadowRestorers = [];
  const PICNIC_CX = -2.95;
  const PICNIC_CZ = 1.95;
  const PICNIC_ROT_Y = 0.16;
  const PICNIC_COS = Math.cos(-PICNIC_ROT_Y);
  const PICNIC_SIN = Math.sin(-PICNIC_ROT_Y);
  // 毯面尺寸 2.38 × 1.78（半宽 1.19, 半深 0.89），外扩 ~0.38m 防止风摆草卡片斜插边缘
  const CLEAR_HALF_X = 1.58;
  const CLEAR_HALF_Z = 1.26;

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpInstMat = new THREE.Matrix4();
    const tmpWorldMat = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpHideMat = new THREE.Matrix4().compose(
      new THREE.Vector3(0, -12, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(0, 0, 0)
    );

    built.group.traverse((obj) => {
      if (!obj || !obj.isInstancedMesh || !obj.count) return;
      const isMeadow =
        (obj.parent && obj.parent.userData && obj.parent.userData.isWildflowerMeadow) ||
        (obj.userData && obj.userData.isWildflowerMeadow);
      if (!isMeadow) return;

      const savedEntries = [];
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, tmpInstMat);
        tmpWorldMat.multiplyMatrices(obj.matrixWorld, tmpInstMat);
        tmpPos.setFromMatrixPosition(tmpWorldMat);
        const dx = tmpPos.x - PICNIC_CX;
        const dz = tmpPos.z - PICNIC_CZ;
        // 将草簇坐标旋入野餐毯局部坐标系（逆绕 Y 轴旋转 -PICNIC_ROT_Y）
        const lx = dx * PICNIC_COS - dz * PICNIC_SIN;
        const lz = dx * PICNIC_SIN + dz * PICNIC_COS;
        if (Math.abs(lx) < CLEAR_HALF_X && Math.abs(lz) < CLEAR_HALF_Z) {
          savedEntries.push({ idx: i, mat: tmpInstMat.clone() });
          obj.setMatrixAt(i, tmpHideMat);
        }
      }
      if (savedEntries.length > 0) {
        obj.instanceMatrix.needsUpdate = true;
        meadowRestorers.push(() => {
          for (let k = 0; k < savedEntries.length; k++) {
            obj.setMatrixAt(savedEntries[k].idx, savedEntries[k].mat);
          }
          obj.instanceMatrix.needsUpdate = true;
        });
      }
    });
  }

  /* ==========================================================================
   * 【一】英雄道具组 A：海崖雪瓷野餐茶歇席 @ (-2.95, 0, 1.95)
   *    坐落于主道南侧野花草甸，避开蜿蜒石径与默认出生点 (-1.6, 0.7)，
   *    在 hero 与 props 镜头中呈现极高质感《海与贝壳》贵族悠闲野餐小景。
   * ========================================================================== */
  const picnicGroup = new THREE.Group();
  picnicGroup.name = 'beach_picnic_spread';
  picnicGroup.position.set(PICNIC_CX, 0, PICNIC_CZ);
  picnicGroup.rotation.y = PICNIC_ROT_Y;
  group.add(picnicGroup);

  // 1. 厚实绗缝内衬垫层 + 顶点褶皱精织亚麻野餐毯（高出相邻白沙湾顶面 y=0.06，边缘柔和垂折贴地，零穿模）
  const BLANKET_TOP_Y = 0.076;
  const padShape = new THREE.Shape();
  const pw = 1.12;
  const pd = 0.82;
  const pr = 0.08;
  padShape.moveTo(-pw + pr, -pd);
  padShape.lineTo(pw - pr, -pd);
  padShape.quadraticCurveTo(pw, -pd, pw, -pd + pr);
  padShape.lineTo(pw, pd - pr);
  padShape.quadraticCurveTo(pw, pd, pw - pr, pd);
  padShape.lineTo(-pw + pr, pd);
  padShape.quadraticCurveTo(-pw, pd, -pw, pd - pr);
  padShape.lineTo(-pw, -pd + pr);
  padShape.quadraticCurveTo(-pw, -pd, -pw + pr, -pd);
  const blanketPadGeo = tracker.geo(new THREE.ExtrudeGeometry(padShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  blanketPadGeo.rotateX(-Math.PI * 0.5);
  const blanketPadMesh = new THREE.Mesh(blanketPadGeo, creamThrowMat);
  blanketPadMesh.position.y = 0.014; // 顶面 y = 0.070，稳居主布面 y = 0.076 之下形成柔和绗缝厚边，零穿面
  blanketPadMesh.castShadow = true;
  blanketPadMesh.receiveShadow = true;

  const linenTex = createPicnicLinenTex(THREE, tracker);
  const blanketGeo = tracker.geo(new THREE.PlaneGeometry(2.42, 1.82, 28, 22));
  blanketGeo.rotateX(-Math.PI * 0.5);
  const bPos = blanketGeo.attributes.position;
  const blanketRestY = new Float32Array(bPos.count);
  const blanketEdgeWeight = new Float32Array(bPos.count);
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i);
    const vz = bPos.getZ(i);
    const nx = Math.abs(vx) / 1.21;
    const nz = Math.abs(vz) / 0.91;
    const edgeMetric = Math.max(nx, nz);
    const edge = Math.max(0, edgeMetric - 0.68) / 0.32;
    const cornerBoost = Math.max(0, nx * nz - 0.58) * 1.4;
    const ripple = (Math.sin(vx * 5.0 + vz * 3.1) * 0.008 + Math.cos(vx * 8.2 - vz * 6.0) * 0.005) * (0.24 + edge * 1.1);
    // 中心平整微鼓在 y=0.076..0.084，最外缘自然垂折形成立体裙边褶皱，四角略轻扬
    const drapeDrop = edgeMetric > 0.92 ? ((edgeMetric - 0.92) / 0.08) * 0.026 : 0;
    const py = BLANKET_TOP_Y + Math.max(-0.002, ripple) + cornerBoost * 0.014 - drapeDrop;
    bPos.setY(i, py);
    blanketRestY[i] = py;
    blanketEdgeWeight[i] = edge * edge;
  }
  bPos.needsUpdate = true;
  blanketGeo.computeVertexNormals();

  const blanketMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: linenTex,
    color: 0xffffff,
    bumpMap: tapestryBump,
    bumpScale: 0.012,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const blanketMesh = new THREE.Mesh(blanketGeo, blanketMat);
  blanketMesh.receiveShadow = true;
  blanketMesh.castShadow = true;
  picnicGroup.add(
    blanketPadMesh,
    blanketMesh,
    H.createContactShadowDecal(tracker, { w: 2.74, d: 2.12, opacity: 0.38, y: 0.014, shape: 'rect' })
  );

  // 2. 低矮藤编野餐匣（压住亚麻毯左后角：藤编箱体 + 微掀盖板 + 皮革扣带 + 黄铜锁扣 + 弧形提手 + 卷毯）
  const hamperGroup = new THREE.Group();
  hamperGroup.position.set(-0.66, 0.078, -0.44);
  hamperGroup.rotation.y = 0.24;

  const wickerTex = createWickerWeaveTex(THREE, tracker);
  const wickerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wickerTex,
    color: 0xe6cda6,
    bumpMap: woodBump,
    bumpScale: 0.022,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const hamperBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.32, 0.42)), wickerMat);
  hamperBody.position.y = 0.16;
  hamperBody.castShadow = true;
  hamperBody.receiveShadow = true;

  // 微微掀开的野餐匣上盖（露出折叠的奶白毛毯）
  const hamperLidPivot = new THREE.Group();
  hamperLidPivot.position.set(0, 0.32, -0.21);
  hamperLidPivot.rotation.x = -0.18;
  const hamperLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.055, 0.46)), wickerMat);
  hamperLid.position.set(0, 0.028, 0.21);
  hamperLid.castShadow = true;
  hamperLidPivot.add(hamperLid);

  // 两条棕皮绑带与前侧黄铜插扣
  [-0.17, 0.17].forEach((sx) => {
    const strapFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.33, 0.016)), leatherMat);
    strapFront.position.set(sx, 0.165, 0.214);
    const strapTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.016, 0.46)), leatherMat);
    strapTop.position.set(sx, 0.06, 0.21);
    const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.052, 0.026)), brassMat);
    clasp.position.set(sx, 0.27, 0.222);
    hamperGroup.add(strapFront, clasp);
    hamperLidPivot.add(strapTop);
  });

  // 弧形藤编/黄铜提手
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 0.058, 0.22),
    new THREE.Vector3(-0.11, 0.145, 0.22),
    new THREE.Vector3(0.0, 0.172, 0.22),
    new THREE.Vector3(0.11, 0.145, 0.22),
    new THREE.Vector3(0.15, 0.058, 0.22),
  ]);
  const hamperHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 14, 0.014, 7, false)), leatherMat);
  hamperLidPivot.add(hamperHandle);

  // 匣口隐约露出的折叠浅奶白防风披肩卷
  const rolledThrow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.48, 12)), creamThrowMat);
  rolledThrow.rotation.z = Math.PI * 0.5;
  rolledThrow.position.set(0, 0.29, 0.06);

  hamperGroup.add(
    hamperBody,
    hamperLidPivot,
    rolledThrow,
    H.createContactShadowDecal(tracker, { w: 0.86, d: 0.66, opacity: 0.42, y: 0.008, shape: 'rect' })
  );
  picnicGroup.add(hamperGroup);

  // 3. 雕花矮茶托盘 + H.createTeaServiceSet（雪瓷三层点心架 + 天鹅颈茶壶 + 三瓷杯 + 热气微升）
  const trayGroup = new THREE.Group();
  trayGroup.position.set(0.24, 0.078, -0.06);
  trayGroup.rotation.y = -0.18;
  const trayBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.036, 0.72)), honeyOakMat);
  trayBase.position.y = 0.042;
  trayBase.castShadow = true;
  trayBase.receiveShadow = true;
  // 托盘四矮脚 + 黄铜护边
  [[-0.42, -0.30], [0.42, -0.30], [-0.42, 0.30], [0.42, 0.30]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.018, 0.036, 8)), brassMat);
    foot.position.set(fx, 0.018, fz);
    trayGroup.add(foot);
  });
  const trayRimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.022, 0.022)), brassMat);
  trayRimL.position.set(0, 0.064, -0.35);
  const trayRimR = trayRimL.clone();
  trayRimR.position.z = 0.35;
  trayGroup.add(
    trayBase,
    trayRimL,
    trayRimR,
    H.createContactShadowDecal(tracker, { w: 1.12, d: 0.86, opacity: 0.38, y: 0.006, shape: 'rect' })
  );

  const picnicTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.90,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  picnicTeaSet.position.set(0, 0.062, 0);
  trayGroup.add(picnicTeaSet);
  picnicGroup.add(trayGroup);

  // 4. H.createDetailedBookstack（摊开的滨海素描本 + 海风丝带书签 + 黄铜蘸水笔）
  const picnicBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.78,
    seed: 29,
    withShadow: true,
  });
  picnicBooks.position.set(-0.36, 0.084, 0.38);
  picnicBooks.rotation.y = 0.38;
  picnicGroup.add(picnicBooks);

  // 素描本旁精致黄铜墨水笔
  const penShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.009, 0.22, 8)), brassMat);
  penShaft.rotation.z = Math.PI * 0.5;
  penShaft.rotation.y = 0.62;
  penShaft.position.set(0.18, 0.094, 0.48);
  picnicGroup.add(penShaft);

  // 5. 两只冰蓝/雪白刺绣坐垫 + 车床雪瓷小花瓶（插海崖野花）
  const cushionGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.11, 0.44));
  const c1 = new THREE.Mesh(cushionGeo, iceCushionMat);
  c1.position.set(-0.82, 0.132, 0.34);
  c1.rotation.y = 0.34;
  c1.scale.set(1.0, 0.92, 1.0);
  const c2 = new THREE.Mesh(cushionGeo, creamThrowMat);
  c2.position.set(0.76, 0.132, 0.42);
  c2.rotation.y = -0.45;
  picnicGroup.add(c1, c2);

  // 车床雪瓷细颈小花瓶
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.082, 0.075),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.036, 0.205),
    new THREE.Vector2(0.050, 0.235),
    new THREE.Vector2(0.042, 0.240),
  ];
  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(0.84, 0.080, -0.38);
  const vaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 16)), porcelainMat);
  const vaseBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.005, 6, 18)), royalBlueMat);
  vaseBand.rotation.x = Math.PI * 0.5;
  vaseBand.position.y = 0.115;
  const vaseFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.34,
    height: 0.30,
    depth: 0.34,
    layers: 4,
    seed: 404,
    swayAmp: 0.055,
    withShadow: false,
  });
  vaseFlowers.position.y = 0.21;
  vaseGroup.add(
    vaseMesh,
    vaseBand,
    vaseFlowers,
    H.createContactShadowDecal(tracker, { w: 0.26, d: 0.26, opacity: 0.36, y: 0.006 })
  );
  foliageItems.push(vaseFlowers);
  picnicGroup.add(vaseGroup);

  /* ==========================================================================
   * 【二】英雄道具组 B：潮池贝壳标本与月光漂流瓶 @ (-4.35, 0, -0.78)
   *    坐落于白沙湾东侧浅潮池旁的湿润扁平玄武岩潮石上，避开观贝栈台与既有 5 枚月虹螺，
   *    完全以定制 LatheGeometry / ExtrudeGeometry 打造，零 PointLight。
   * ========================================================================== */
  const tidalGroup = new THREE.Group();
  tidalGroup.name = 'beach_tidal_bottle_specimens';
  tidalGroup.position.set(-4.35, 0.06, -0.78); // 精准坐落于白沙湾 sandCove 顶面 y = 0.06，零埋入零悬空
  tidalGroup.rotation.y = 0.28;
  group.add(tidalGroup);

  // 1. 湿润扁平潮石底座（顶面 y ≈ 0.30，带高光潮湿岩面与厚实接触阴影）
  const slabGeo = tracker.geo(new THREE.CylinderGeometry(0.76, 0.96, 0.30, 14, 3));
  const slPos = slabGeo.attributes.position;
  for (let i = 0; i < slPos.count; i++) {
    const sx = slPos.getX(i);
    const sy = slPos.getY(i);
    const sz = slPos.getZ(i);
    const a = Math.atan2(sz, sx);
    const mod = 1.0 + 0.14 * Math.sin(a * 3.0 + 0.8) + 0.08 * Math.cos(a * 5.0 - 0.4);
    slPos.setXYZ(i, sx * mod * 1.16, sy, sz * mod * 0.86);
  }
  slabGeo.computeVertexNormals();
  const tidalSlab = new THREE.Mesh(slabGeo, wetTideRockMat);
  tidalSlab.position.y = 0.15;
  tidalSlab.receiveShadow = true;
  tidalSlab.castShadow = true;
  tidalGroup.add(
    tidalSlab,
    H.createContactShadowDecal(tracker, { w: 2.38, d: 1.88, opacity: 0.46, y: 0.014 })
  );

  // 2. 定制 LatheGeometry 透明软木塞月光漂流瓶（斜卧潮石中央偏左，内嵌卷起羊皮纸信笺与星芒微光）
  const bottlePivot = new THREE.Group();
  bottlePivot.position.set(-0.22, 0.38, 0.06);
  bottlePivot.rotation.set(0.14, 0.32, -0.96);

  const bottleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.118, 0.025),
    new THREE.Vector2(0.128, 0.120),
    new THREE.Vector2(0.122, 0.220),
    new THREE.Vector2(0.088, 0.275),
    new THREE.Vector2(0.046, 0.315),
    new THREE.Vector2(0.044, 0.405),
    new THREE.Vector2(0.056, 0.420),
    new THREE.Vector2(0.046, 0.432),
  ];
  const seaGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbef0ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.26,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  }));
  const bottleMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bottleProfile, 24)), seaGlassMat);
  bottleMesh.renderOrder = 4;

  // 定制 LatheGeometry 软木塞 + 瓶颈麻绳缠环 + 暗红火漆印
  const corkProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.044, 0.062),
    new THREE.Vector2(0.048, 0.095),
    new THREE.Vector2(0.002, 0.098),
  ];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb68b5d,
    bumpMap: woodBump,
    bumpScale: 0.024,
    roughness: 0.90,
  }));
  const corkMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(corkProfile, 14)), corkMat);
  corkMesh.position.y = 0.388;

  const twineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4be98, roughness: 0.92 }));
  for (let t = 0; t < 3; t++) {
    const neckWrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.049, 0.006, 6, 16)), twineMat);
    neckWrap.rotation.x = Math.PI * 0.5;
    neckWrap.position.y = 0.365 + t * 0.012;
    bottlePivot.add(neckWrap);
  }

  // 瓶内卷起的羊皮纸信笺 + 皇家蓝细丝带结 + 微弱星芒核心（零 PointLight）
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7ecd4,
    emissive: new THREE.Color(0xffe6a6),
    emissiveIntensity: 0.36,
    roughness: 0.76,
  }));
  const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.21, 14)), scrollMat);
  scrollMesh.position.set(0.012, 0.148, 0.006);
  scrollMesh.rotation.z = 0.14;
  const scrollTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.037, 0.005, 6, 16)), royalBlueMat);
  scrollTie.rotation.x = Math.PI * 0.5;
  scrollTie.position.copy(scrollMesh.position);

  const bottleCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bottleStarCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.034, 0)), bottleCoreMat);
  bottleStarCore.position.set(-0.018, 0.175, 0.0);

  const bottleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bottleHalo = new THREE.Sprite(bottleHaloMat);
  bottleHalo.position.set(0, 0.17, 0);
  bottleHalo.scale.set(0.76, 0.76, 1);

  bottlePivot.add(scrollMesh, scrollTie, bottleStarCore, bottleMesh, corkMesh, bottleHalo);
  tidalGroup.add(bottlePivot);

  // 瓶周 6 枚漂浮星芒微粒（在潮石上方缓缓旋浮，交互时瞬时提亮）
  const bottleSparkles = [];
  const sparkleGeo = tracker.geo(new THREE.OctahedronGeometry(0.016, 0));
  const bottleSparkleMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(sparkleGeo, bottleSparkleMat);
    tidalGroup.add(sp);
    bottleSparkles.push({
      mesh: sp,
      ang: (i / 6) * Math.PI * 2,
      rad: 0.18 + (i % 3) * 0.08,
      baseY: 0.42 + (i % 3) * 0.10,
      phase: i * 1.15,
    });
  }

  // 3. 定制 LatheGeometry 螺旋海螺与珠母扇贝标本组
  const pearlConchMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfdf2e4,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.18,
    roughness: 0.16,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));
  const scallopPinkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfce1ec,
    emissive: new THREE.Color(0xf472b6),
    emissiveIntensity: 0.14,
    roughness: 0.18,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.10,
  }));
  const scallopBlueMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.18,
    roughness: 0.16,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));

  const spiralConch = createLatheSpiralConch(THREE, tracker, pearlConchMat, brassMat);
  spiralConch.position.set(0.26, 0.34, 0.18);
  spiralConch.rotation.y = -0.55;
  spiralConch.scale.setScalar(0.92);

  const scallopA = createFlutedScallopShell(THREE, tracker, scallopPinkMat);
  scallopA.position.set(0.18, 0.305, -0.22);
  scallopA.rotation.y = 0.62;

  const scallopB = createFlutedScallopShell(THREE, tracker, scallopBlueMat);
  scallopB.position.set(0.42, 0.305, -0.08);
  scallopB.rotation.y = -0.84;
  scallopB.scale.setScalar(0.84);

  tidalGroup.add(spiralConch, scallopA, scallopB);

  // 4. 敞盖迷你木质标本匣 + 绒布垫层 + 黄铜袖珍放大镜
  const specBox = new THREE.Group();
  specBox.position.set(-0.34, 0.302, -0.26);
  specBox.rotation.y = 0.42;
  const sbBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.065, 0.22)), walnutMat);
  sbBase.position.y = 0.032;
  const sbVelvet = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, 0.016, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a366b, roughness: 0.90 }))
  );
  sbVelvet.position.y = 0.062;
  const sbLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.022, 0.22)), honeyOakMat);
  sbLid.position.set(0, 0.145, -0.145);
  sbLid.rotation.x = -1.18;
  // 迷你黄铜放大镜斜靠匣沿
  const loupeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.006, 8, 18)), brassMat);
  loupeRim.rotation.x = Math.PI * 0.42;
  loupeRim.position.set(0.10, 0.086, 0.06);
  const loupeHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.09, 6)), walnutMat);
  loupeHandle.rotation.z = Math.PI * 0.45;
  loupeHandle.position.set(0.16, 0.072, 0.08);
  specBox.add(sbBase, sbVelvet, sbLid, loupeRim, loupeHandle);
  tidalGroup.add(specBox);

  /* ==========================================================================
   * 【三】英雄道具组 C：海崖雕花观景灯柱（3 盏）与海景写生画架 @ (5.35, 0, -1.42)
   *    所有灯柱严格 withLight: false、画架 withPointLight: false，零新增 PointLight！
   * ========================================================================== */

  // 1. 3 盏海崖防风雕花观景灯柱（H.createCarvedLanternPost + 地面暖金微光碟片；精确匹配白沙湾 y=0.06 与崖草 y=0.0 标高）
  const lanternSpecs = [
    { x: 4.55, y: 0.0, z: -2.35, style: 'curved', height: 2.95, ry: -0.45, tag: 'easel' },
    { x: -4.65, y: 0.06, z: 2.08, style: 'curved', height: 2.95, ry: 0.25, tag: 'picnic' },
    { x: 15.25, y: 0.0, z: -1.65, style: 'standing', height: 3.15, ry: 0.0, tag: 'east' },
  ];
  const carvedLanterns = [];
  const glowPoolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  glowPoolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: ls.style,
      color: 0xffcf78,
      ironColor: 0x1d2534,
      goldTrim: true,
      withLight: false, // 严格零新增 PointLight
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(ls.x, ls.y, ls.z);
    post.rotation.y = ls.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffd282,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(glowPoolGeo, poolMat);
    const ox = ls.style === 'curved' ? Math.cos(ls.ry) * 0.62 : 0;
    const oz = ls.style === 'curved' ? -Math.sin(ls.ry) * 0.62 : 0;
    pool.position.set(ls.x + ox, ls.y + 0.015, ls.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: i * 1.55, tag: ls.tag });
  }

  // 2. 海崖写生木质画架 + H.createOrnateFramePainting（subject: 'seascape'）
  const easelGroup = new THREE.Group();
  easelGroup.name = 'beach_seascape_easel';
  easelGroup.position.set(5.35, 0, -1.42);
  easelGroup.rotation.y = -0.34;
  group.add(easelGroup);

  // 人字核桃木前双腿 + 后倾撑腿 + 横向托板
  const easelLegGeo = tracker.geo(new THREE.BoxGeometry(0.062, 1.98, 0.056));
  [-0.36, 0.36].forEach((lx) => {
    const leg = new THREE.Mesh(easelLegGeo, walnutMat);
    leg.position.set(lx, 0.94, 0.10);
    leg.rotation.x = -0.15;
    leg.rotation.z = lx < 0 ? -0.10 : 0.10;
    leg.castShadow = true;
    easelGroup.add(leg);
  });
  const rearLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 1.92, 0.056)), walnutMat);
  rearLeg.position.set(0, 0.90, -0.44);
  rearLeg.rotation.x = 0.36;
  rearLeg.castShadow = true;
  const centerSpine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 1.66, 0.048)), honeyOakMat);
  centerSpine.position.set(0, 1.12, -0.02);
  centerSpine.rotation.x = -0.15;

  const paintLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.055, 0.18)), honeyOakMat);
  paintLedge.position.set(0, 0.88, 0.16);
  paintLedge.castShadow = true;
  const crossBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.05, 0.045)), walnutMat);
  crossBrace.position.set(0, 0.42, 0.16);
  const topClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.075, 0.10)), brassMat);
  topClamp.position.set(0, 1.84, -0.04);

  easelGroup.add(
    rearLeg,
    centerSpine,
    paintLedge,
    crossBrace,
    topClamp,
    H.createContactShadowDecal(tracker, { w: 1.48, d: 1.24, opacity: 0.44, y: 0.012, shape: 'rect' })
  );

  // H.createOrnateFramePainting 海景油画（附带顶灯条，严格 withPointLight: false）
  const seascapePainting = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 0.90,
    frameWidth: 0.082,
    subject: 'seascape',
    seed: 12,
    frameColor: 0xdcb45c,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  seascapePainting.position.set(0, 1.36, 0.09);
  seascapePainting.rotation.x = -0.15;
  easelGroup.add(seascapePainting);

  // 托板上的颜料锡管与拭笔布
  const tubeColors = [0x1658eb, 0xfef08a, 0xf8fafc, 0x38bdf8];
  for (let i = 0; i < tubeColors.length; i++) {
    const tMat = tracker.mat(new THREE.MeshStandardMaterial({ color: tubeColors[i], roughness: 0.35, metalness: 0.42 }));
    const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.013, 0.085, 7)), tMat);
    tube.rotation.z = Math.PI * 0.5;
    tube.rotation.y = (i - 1.5) * 0.18;
    tube.position.set(-0.32 + i * 0.11, 0.922, 0.21);
    easelGroup.add(tube);
  }

  // 3. 画架旁旋木写生圆凳 + ExtrudeGeometry 调色盘与六色油彩 + LatheGeometry 松节油瓶与画笔
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(6.18, 0, -1.32);
  stoolGroup.rotation.y = 0.22;
  group.add(stoolGroup);

  const stoolTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.045, 18)), honeyOakMat);
  stoolTop.position.y = 0.50;
  stoolTop.castShadow = true;
  stoolTop.receiveShadow = true;
  const stoolLegGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.024, 0.52, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const leg = new THREE.Mesh(stoolLegGeo, walnutMat);
    leg.position.set(Math.cos(a) * 0.14, 0.25, Math.sin(a) * 0.14);
    leg.rotation.z = -Math.cos(a) * 0.14;
    leg.rotation.x = Math.sin(a) * 0.14;
    stoolGroup.add(leg);
  }
  const stoolRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.012, 6, 16)), walnutMat);
  stoolRing.rotation.x = Math.PI * 0.5;
  stoolRing.position.y = 0.22;

  // ExtrudeGeometry 肾形木质调色盘 + 6 处油画颜料点
  const palShape = new THREE.Shape();
  palShape.absellipse(0, 0, 0.165, 0.125, 0, Math.PI * 2, false, 0);
  const thumbHole = new THREE.Path();
  thumbHole.absarc(-0.085, -0.025, 0.022, 0, Math.PI * 2, true);
  palShape.holes.push(thumbHole);
  const palGeo = tracker.geo(new THREE.ExtrudeGeometry(palShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  }));
  palGeo.rotateX(-Math.PI * 0.5);
  const paletteMesh = new THREE.Mesh(palGeo, honeyOakMat);
  paletteMesh.position.set(-0.04, 0.525, 0.03);
  paletteMesh.rotation.y = 0.35;
  stoolGroup.add(paletteMesh);

  const dabColors = [0x1658eb, 0x38bdf8, 0xf8fafc, 0xfde047, 0xf472b6, 0x2d7a5e];
  const dabGeo = tracker.geo(new THREE.SphereGeometry(0.017, 8, 6));
  dabGeo.scale(1.15, 0.35, 1.0);
  for (let i = 0; i < dabColors.length; i++) {
    const a = -0.35 + (i / (dabColors.length - 1)) * 2.55;
    const dabMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: dabColors[i],
      roughness: 0.22,
      clearcoat: 0.85,
    }));
    const dab = new THREE.Mesh(dabGeo, dabMat);
    dab.position.set(Math.cos(a) * 0.105, 0.015, Math.sin(a) * 0.078);
    paletteMesh.add(dab);
  }

  // LatheGeometry 玻璃松节油瓶 + 3 支斜插画笔
  const jarProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.046, 0.085),
    new THREE.Vector2(0.032, 0.115),
    new THREE.Vector2(0.036, 0.132),
  ];
  const jarMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(jarProfile, 14)), seaGlassMat);
  jarMesh.position.set(0.11, 0.524, -0.07);
  stoolGroup.add(jarMesh);

  const brushHandleGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.24, 6));
  const brushTipGeo = tracker.geo(new THREE.ConeGeometry(0.008, 0.032, 6));
  const brushTipColors = [0x1658eb, 0xfef3c7, 0x38bdf8];
  for (let i = 0; i < 3; i++) {
    const bg = new THREE.Group();
    bg.position.set(0.11, 0.58, -0.07);
    bg.rotation.set(-0.18 + i * 0.14, i * 1.15, 0.16 - i * 0.12);
    const stick = new THREE.Mesh(brushHandleGeo, i === 1 ? honeyOakMat : walnutMat);
    stick.position.y = 0.06;
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.022, 6)), brassMat);
    ferrule.position.y = 0.185;
    const tip = new THREE.Mesh(
      brushTipGeo,
      tracker.mat(new THREE.MeshStandardMaterial({ color: brushTipColors[i], roughness: 0.65 }))
    );
    tip.position.y = 0.21;
    bg.add(stick, ferrule, tip);
    stoolGroup.add(bg);
  }

  stoolGroup.add(
    stoolTop,
    stoolRing,
    H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.40, y: 0.012 })
  );

  /* ==========================================================================
   * 【四】R6 次级微细节：海崖野花丛（frostBloom/rose/wisteria）与地面自然散落物
   * ========================================================================== */

  const coastalFlowerSpecs = [
    // 外移至野餐毯左外侧干净草坡，与野餐毯左缘保持 >= 0.25m 净距，杜绝花叶插进毯面与坐垫
    { x: -4.92, y: 0.062, z: 2.52, variant: 'flowerbed', style: 'frostBloom', w: 1.16, h: 0.58, d: 0.78, seed: 501 },
    { x: 6.72, y: 0.012, z: -2.28, variant: 'flowerbed', style: 'rose', w: 1.38, h: 0.64, d: 0.82, seed: 502 },
    { x: -10.15, y: 0.012, z: 0.92, variant: 'bush', style: 'wisteria', w: 1.18, h: 0.74, d: 0.88, seed: 503 },
    { x: 15.85, y: 0.012, z: -2.48, variant: 'flowerbed', style: 'frostBloom', w: 1.48, h: 0.68, d: 0.90, seed: 504 },
  ];
  for (let i = 0; i < coastalFlowerSpecs.length; i++) {
    const cf = coastalFlowerSpecs[i];
    const fc = H.createLayeredFoliageCluster(tracker, {
      variant: cf.variant,
      style: cf.style,
      width: cf.w,
      height: cf.h,
      depth: cf.d,
      layers: 6,
      swayAmp: 0.048,
      seed: cf.seed,
      withShadow: true,
    });
    fc.position.set(cf.x, cf.y, cf.z);
    group.add(fc);
    foliageItems.push(fc);
  }

  // 地面自然散落微细节（H.createGroundScatterCluster：贝砾、落瓣、风吹素描纸页；严格避让野餐毯布面）
  const scatterSpecs = [
    // 白沙贝壳湾边缘细碎贝砾与海石
    { x: -5.85, z: 0.42, opts: { type: 'pebbles', count: 28, radius: 2.4, scale: 0.78, color: 0xcbd5e1, y: 0.064, seed: 601 } },
    { x: -8.65, z: 1.15, opts: { type: 'pebbles', count: 24, radius: 2.0, scale: 0.74, color: 0xd8e1ec, y: 0.064, seed: 602 } },
    // 崖顶蜿蜒小径两侧海石碎砾
    { x: 2.4, z: -0.65, opts: { type: 'pebbles', count: 26, width: 9.6, depth: 1.1, scale: 0.72, color: 0x8ea0b8, y: 0.018, seed: 603 } },
    // 野餐毯外缘草坡、别墅石阶与观海长椅周边落瓣（避开野餐毯布面）
    { x: -0.52, z: 2.24, opts: { type: 'petals', count: 22, radius: 0.95, scale: 0.94, y: 0.020, seed: 604 } },
    { x: -10.2, z: 0.15, opts: { type: 'petals', count: 20, radius: 1.8, scale: 0.92, y: 0.016, seed: 605 } },
    { x: 4.95, z: -1.65, opts: { type: 'petals', count: 22, radius: 2.0, scale: 0.94, y: 0.016, seed: 606 } },
    // 风吹海崖写生草图纸页（落于画架旁与野餐毯右前外侧草缘，零穿模）
    { x: 5.55, z: -0.92, opts: { type: 'papers', count: 5, radius: 0.98, scale: 0.88, color: 0x1658eb, y: 0.022, seed: 607 } },
    { x: -1.08, z: 2.52, opts: { type: 'papers', count: 4, radius: 0.50, scale: 0.82, color: 0x1e40af, y: 0.024, seed: 608 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, 0, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  /* ==========================================================================
   * 【五】R8 新增 3 处克制西幻轻小说《海与贝壳》氛围 [E] 微交互
   *    所有坐标严格与 scenes/beach.js 既有出口/交互/NPC 及彼此保持 >= 2.2m 间距：
   *      1. beach_tidal_bottle  @ (-4.15, -0.35) r=1.65
   *      2. beach_cliff_picnic  @ (-2.15,  1.55) r=1.65
   *      3. beach_seascape_easel @ ( 5.45, -0.78) r=1.65
   * ========================================================================== */
  const fxState = {
    bottleTimer: 0,
    bottleTotal: 4.4,
    bottleIdx: 0,

    picnicTimer: 0,
    picnicTotal: 4.2,
    picnicIdx: 0,

    easelTimer: 0,
    easelTotal: 4.0,
    easelIdx: 0,
  };

  const bottleLines = [
    '软木塞被海盐泡得发白，玻璃瓶里卷着一张裁齐的羊皮纸，没写收信人，只画了半截歪歪扭扭的灯塔和一只海螺。……大概是领地里哪个孩子趁退潮丢进海里的。',
    '潮石上的扇贝壳还带着凉意，内壁泛着极浅的珠母蓝。艾丽丝以前总说，把耳朵贴在海螺口上能听见远海的潮声——其实凑近了，多半只是海风灌进壳缝的回响。',
    '浅水洼映着半片夜空，漂流瓶肚底积着一点细沙。难得来到海边，不必急着拆开别人的秘密，就让它在这块礁石上多晒一会儿月光好了。',
    '翻开旁边的木标本盒，夹层里夹着几枝风干的海滨薰衣草。海风把纸页吹得微微作响，咸润的气息里竟然还留着一点淡淡的花香。',
  ];

  const picnicLines = [
    '亚麻毯的边角被海风掀起来一点，又被藤编野餐匣稳稳压住。管家明明听说只是来吹吹海风，还是按公爵府下午茶的规格备齐了三层点心架。',
    '雪瓷茶壶摸上去还是温热的，红茶里添了一点橙皮与薄荷。坐在草甸上听浪声喝茶，比在王都的沙龙里端着茶杯听人寒暄自在多了。',
    '摊在毯子上的素描本夹着一条蓝丝带书签，翻开的那一页只勾了半道悬崖轮廓和几笔海鸥，墨迹早已被海风吹干。',
    '盘子最上层还剩两枚淡蓝糖霜马卡龙。……要是再晚一会儿回去，大概又要被艾丽丝笑着问是不是偷偷在海边加餐了。',
  ];

  const easelLines = [
    '画布上调的是钴蓝与浅金，远处灯塔的轮廓勾得很利落，唯独海面那道月光涂改过好几遍——大概不管用多少颜料，都很难把会流动的波光真正留下来。',
    '木凳上的调色盘边缘还留着未干的群青和铅白，几支细画笔泡在玻璃松节油瓶里。海风一吹，挂在画架顶上的黄铜小灯微微晃出暖光。',
    '顺着画框的角度望过去，正好能把白石露台、海蚀石拱和远处的灯塔一并收进视线里。挑在这里支画架的人，眼光确实不错。',
    '画架脚边被风吹落了几页草图，背面零散记着潮汐涨落的时辰。在这片海崖待久了，连时间好像都跟着潮水慢了下来。',
  ];

  function addPropMarker(x, y, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    mk.group.position.set(x, y, z);
    group.add(mk.group);
    interactMarkers.push(mk);
  }
  addPropMarker(-4.15, 0.072, -0.35, 0x7dd3fc); // 精准贴于白沙湾 sandCove 顶面 y = 0.06 之上
  addPropMarker(-2.15, 0.022, 1.55, 0xfde68a);
  addPropMarker(5.45, 0.022, -0.78, 0x93c5fd);

  const interactables = [
    {
      id: 'beach_tidal_bottle',
      label: '查看潮池贝壳标本与月光漂流瓶',
      prompt: '按 [E] 查看潮石上的贝壳标本与月光漂流瓶',
      x: -4.15,
      z: -0.35,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse } = {}) {
        fxState.bottleTimer = fxState.bottleTotal;
        if (typeof playSfx === 'function') {
          playSfx('water');
          scheduleEvent(0.24, () => playSfx('chime'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.0, x: -4.35, y: 1.1, z: -0.78 });
        }
        const msg = bottleLines[fxState.bottleIdx % bottleLines.length];
        fxState.bottleIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'beach_cliff_picnic',
      label: '小憩海崖雪瓷野餐茶歇席',
      prompt: '按 [E] 查看海崖野餐茶匣与雪瓷点心架',
      x: -2.15,
      z: 1.55,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse } = {}) {
        fxState.picnicTimer = fxState.picnicTotal;
        if (typeof playSfx === 'function') {
          playSfx('chime');
          scheduleEvent(0.22, () => playSfx('paper'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.8, x: -2.95, y: 1.2, z: 1.95 });
        }
        const msg = picnicLines[fxState.picnicIdx % picnicLines.length];
        fxState.picnicIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'beach_seascape_easel',
      label: '端详海崖写生画架与海景油画',
      prompt: '按 [E] 端详海崖写生画架与海景油画',
      x: 5.45,
      z: -0.78,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse } = {}) {
        fxState.easelTimer = fxState.easelTotal;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.26, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: 5.35, y: 1.8, z: -1.42 });
        }
        const msg = easelLines[fxState.easelIdx % easelLines.length];
        fxState.easelIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧动态更新 update(dt, elapsed, env)（零 GC 复用）与资源清理 dispose()
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.35 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 0.85;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 3 处微交互柔和光效衰减曲线
    let bottleBoost = 0;
    if (fxState.bottleTimer > 0) {
      fxState.bottleTimer = Math.max(0, fxState.bottleTimer - safeDt);
      bottleBoost = Math.sin((1 - fxState.bottleTimer / fxState.bottleTotal) * Math.PI);
    }
    let picnicBoost = 0;
    if (fxState.picnicTimer > 0) {
      fxState.picnicTimer = Math.max(0, fxState.picnicTimer - safeDt);
      picnicBoost = Math.sin((1 - fxState.picnicTimer / fxState.picnicTotal) * Math.PI);
    }
    let easelBoost = 0;
    if (fxState.easelTimer > 0) {
      fxState.easelTimer = Math.max(0, fxState.easelTimer - safeDt);
      easelBoost = Math.sin((1 - fxState.easelTimer / fxState.easelTotal) * Math.PI);
    }

    // 3. 雨天露天木器湿润反光
    const wetT = Math.min(1, rain * 1.15);
    for (let i = 0; i < rainWetMats.length; i++) {
      const rw = rainWetMats[i];
      rw.mat.roughness = THREE.MathUtils.lerp(rw.dryR, rw.wetR, wetT);
    }

    // 4. 亚麻野餐毯边角随海风轻拂（零分配原地更新顶点）
    const blanketAmp = (0.006 + wind * 0.015 + picnicBoost * 0.012);
    for (let i = 0; i < bPos.count; i++) {
      const ew = blanketEdgeWeight[i];
      if (ew > 0.001) {
        const vx = bPos.getX(i);
        const vz = bPos.getZ(i);
        const flutter = Math.sin(elapsed * (2.6 + wind * 2.2) + vx * 2.8 + vz * 2.4) * blanketAmp * ew;
        bPos.setY(i, blanketRestY[i] + Math.max(-0.005, flutter));
      }
    }
    bPos.needsUpdate = true;

    // 5. 月光漂流瓶微弱星芒自发光呼吸与 6 枚星粒旋浮
    const bottleGlowLevel = 0.42 + dusk * 0.35 + night * 0.65 + bottleBoost * 1.15;
    seaGlassMat.emissiveIntensity = 0.22 + bottleGlowLevel * 0.28;
    bottleCoreMat.opacity = Math.min(0.98, 0.55 + bottleGlowLevel * 0.32);
    bottleStarCore.rotation.y = elapsed * 1.4;
    bottleStarCore.rotation.x = elapsed * 0.9;
    bottleHaloMat.opacity = Math.min(0.92, (0.34 + night * 0.24 + bottleBoost * 0.38) * (0.90 + 0.10 * Math.sin(elapsed * 3.4)));
    const hSc = 0.68 + bottleBoost * 0.38 + Math.sin(elapsed * 2.8) * 0.06;
    bottleHalo.scale.set(hSc, hSc, 1);

    bottleSparkleMat.opacity = Math.min(0.95, 0.28 + night * 0.38 + bottleBoost * 0.52);
    for (let i = 0; i < bottleSparkles.length; i++) {
      const sp = bottleSparkles[i];
      const a = sp.ang + elapsed * (0.65 + bottleBoost * 1.2);
      const r = sp.rad + Math.sin(elapsed * 1.8 + sp.phase) * 0.03;
      sp.mesh.position.set(
        -0.22 + Math.cos(a) * r,
        sp.baseY + Math.sin(elapsed * 2.2 + sp.phase) * 0.06 + bottleBoost * 0.14,
        0.06 + Math.sin(a) * r
      );
      sp.mesh.rotation.y = elapsed * 2.4 + sp.phase;
    }

    // 6. 3 盏海崖防风观景灯柱呼吸与地面暖光碟片
    const nightWarm = 0.30 + dusk * 0.65 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'easel' ? easelBoost : cl.tag === 'picnic' ? picnicBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      const breath = 0.89 + 0.11 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.56,
        (0.11 + nightWarm * 0.16 + rain * 0.10 + tagBoost * 0.20) * breath
      );
    }

    // 7. 雪瓷茶具热气（单调时钟）、素描本书签微动、海景油画顶灯条联动
    steamClock += safeDt * (1.0 + picnicBoost * 0.95);
    picnicTeaSet.update(steamClock);
    picnicBooks.update(elapsed);
    seascapePainting.update(elapsed, safeEnv);
    if (seascapePainting.lampMat && easelBoost > 0.02) {
      seascapePainting.lampMat.emissiveIntensity += easelBoost * 1.5;
    }

    // 8. 海崖野花丛与地面落瓣/草图纸页随海风呼吸（复用预分配 flutterEnv，每帧零 GC）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = (picnicBoost > 0.05 || easelBoost > 0.05)
      ? Math.max(wind, 0.58)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 9. 微交互地面光环更新
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    for (let i = meadowRestorers.length - 1; i >= 0; i--) {
      try { meadowRestorers[i](); } catch (_) {}
    }
    meadowRestorers.length = 0;
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    bottleSparkles.length = 0;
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
