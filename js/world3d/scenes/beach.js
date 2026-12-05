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

export const SCENE_META = {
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
export function buildScene(THREE, ctx) {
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
