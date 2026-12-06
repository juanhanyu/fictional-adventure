/**
 * js/world3d/layers/manor_escape_night/props.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 英雄道具小景与原著微交互层（R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与 headless Node 安全退化铁律：
 *   - R5 英雄级核心细致物品景：
 *       1) 仓促逃亡行囊遗迹组（-5.75, -1.68）：倒伏雪松断木、半埋马鞍棕缝线皮行囊、维斯特利亚银质斗篷扣、
 *          倾倒微亮黄铜防风提灯（withLight: false，残焰颤动 + 雪面暖晕）、火漆折地图、匆忙捆扎的账簿契据；
 *       2) 风雪界碑与倾斜守夜灯柱（-11.80, -2.18）：退让至北侧雪径边缘（彻底清出主角正面视线），
 *          定制 ExtrudeGeometry 哥特斜角刻字里程界碑 + 贴檐垂雪帽 + 微倾 H.createCarvedLanternPost；
 *       3) 深雪车辙与断辕木轮残痕（2.72, 2.12）：高抬清晰辨识的铁箍马车断轮、劈裂板根树桩与残破辕木。
 *   - R6 次级微细节：焦黑飘灰羊皮纸残片、哑光风蚀贴地雪脊、断松枝、冻土碎石与覆雪矮冷杉灌丛。
 *   - R8 3 处克制催泪的原著转折点 [E] 微交互（近距离渐显霜环、待机零黄环零浮菱，与出口/原交互零重叠）。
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

function sampleGroundY(wx, wz) {
  let y = 0;
  if (wz < -2.65) {
    const d = -2.65 - wz;
    const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
    y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
    if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
  } else if (wz > 3.25) {
    y += Math.min(1.4, (wz - 3.25) * 0.22);
  }
  if (wx < -19.6) {
    y += Math.min(3.8, (-19.6 - wx) * 0.42);
  }
  const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
  y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
  return y;
}

/**
 * P1-4：绘制 768x1024 超高清风化刻字里程界碑贴图：「维斯特利亚公爵领 · 往北境官道」
 */
function createMilestoneInscriptionTex(THREE, tracker, helpers = null) {
  const W = 768;
  const H = 1024;
  const c = makeSafeCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(7741);

  // 风化花岗青灰石面底色
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0.0, '#6a7992');
  bg.addColorStop(0.48, '#53627a');
  bg.addColorStop(1.0, '#3a465c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 石材风化斑驳颗粒与自然凿痕裂纹
  for (let i = 0; i < 1600; i++) {
    const px = rng() * W;
    const py = rng() * H;
    const sz = 2.0 + rng() * 6.5;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(220,236,255,0.08)' : 'rgba(14,20,34,0.13)';
    ctx.fillRect(px, py, sz, sz);
  }
  ctx.strokeStyle = 'rgba(18, 25, 40, 0.28)';
  ctx.lineWidth = 2.4;
  for (let k = 0; k < 8; k++) {
    let lx = 60 + rng() * (W - 120);
    let ly = 80 + rng() * (H - 160);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    for (let s = 0; s < 4; s++) {
      lx += (rng() - 0.5) * 65;
      ly += (rng() - 0.5) * 55;
      ctx.lineTo(lx, ly);
    }
    ctx.stroke();
  }

  // 双层深凿石框线与高光内槽
  ctx.strokeStyle = 'rgba(18, 26, 42, 0.80)';
  ctx.lineWidth = 12;
  ctx.strokeRect(38, 42, W - 76, H - 84);
  ctx.strokeStyle = 'rgba(222, 238, 255, 0.44)';
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 58, W - 108, H - 116);

  // 顶部维斯特利亚八芒冰晶纹章深浮雕
  const cx = W * 0.5;
  const cy = 206;
  ctx.strokeStyle = 'rgba(14, 22, 38, 0.82)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx - 2, cy - 2, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e2effe';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 96 : 58;
    ctx.strokeStyle = 'rgba(14, 22, 38, 0.72)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 2);
    ctx.lineTo(cx - 2 + Math.cos(a) * len, cy - 2 + Math.sin(a) * len);
    ctx.stroke();
    ctx.strokeStyle = i % 2 === 0 ? '#eef7ff' : '#bae0ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e5c678';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 石刻深槽暗影 + 提瓦特/枫丹风纯矢量石刻花体铭文与双线石箭标（零中英文/数字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    const drawChiseledFantasy = (cy, maxW, { size, seed, density = 0.76, withFlourish = true }) => {
      const lw = Math.max(4.0, size * 0.12);
      helpers.drawFantasyScript(ctx, cx - 3, cy - 3, maxW, {
        size,
        color: 'rgba(10, 16, 30, 0.92)',
        accentColor: 'rgba(10, 16, 30, 0.92)',
        align: 'center',
        seed,
        density,
        weight: lw + 2.4,
        withFlourish,
      });
      helpers.drawFantasyScript(ctx, cx + 2, cy + 3, maxW, {
        size,
        color: 'rgba(10, 16, 30, 0.85)',
        accentColor: 'rgba(10, 16, 30, 0.85)',
        align: 'center',
        seed,
        density,
        weight: lw + 1.6,
        withFlourish,
      });
      helpers.drawFantasyScript(ctx, cx, cy, maxW, {
        size,
        color: '#f2f8ff',
        accentColor: '#bae0ff',
        align: 'center',
        seed,
        density,
        weight: lw,
        withFlourish,
      });
    };

    // 上段：公爵领界碑主铭文
    drawChiseledFantasy(392, 560, { size: 50, seed: 7743, density: 0.76, withFlourish: true });

    // 中横石刻分隔线
    ctx.strokeStyle = 'rgba(18, 26, 42, 0.78)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(104, 466);
    ctx.lineTo(W - 104, 466);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(104, 470);
    ctx.lineTo(W - 104, 470);
    ctx.stroke();

    // 中段：主副两行北境官道古铭
    drawChiseledFantasy(568, 540, { size: 56, seed: 7789, density: 0.72, withFlourish: true });
    drawChiseledFantasy(668, 520, { size: 32, seed: 7823, density: 0.74, withFlourish: true });
  } else {
    ctx.strokeStyle = '#e6f2ff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(118, 412);
    ctx.quadraticCurveTo(cx, 330, W - 118, 412);
    ctx.stroke();
  }

  // 指向东侧官道的深凿双线纯几何石箭标
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(10, 16, 30, 0.85)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(170, 782);
  ctx.lineTo(574, 782);
  ctx.moveTo(492, 730);
  ctx.lineTo(582, 782);
  ctx.lineTo(492, 834);
  ctx.stroke();

  ctx.strokeStyle = '#eef8ff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(174, 786);
  ctx.lineTo(578, 786);
  ctx.moveTo(496, 734);
  ctx.lineTo(586, 786);
  ctx.lineTo(496, 838);
  ctx.stroke();

  // 底部里程花体古铭（替代原里程文字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    helpers.drawFantasyScript(ctx, cx - 2.5, 893.5, 500, {
      size: 34,
      color: 'rgba(10, 16, 30, 0.90)',
      accentColor: 'rgba(10, 16, 30, 0.90)',
      align: 'center',
      seed: 7877,
      density: 0.68,
      weight: 5.5,
      withFlourish: true,
    });
    helpers.drawFantasyScript(ctx, cx, 896, 500, {
      size: 34,
      color: '#e8f4ff',
      accentColor: '#bae0ff',
      align: 'center',
      seed: 7877,
      density: 0.68,
      weight: 4.0,
      withFlourish: true,
    });
  }

  // 顶部积雪挂霜覆盖与石缝雪痕
  const frostTop = ctx.createLinearGradient(0, 0, 0, 136);
  frostTop.addColorStop(0.0, 'rgba(236, 246, 255, 0.82)');
  frostTop.addColorStop(0.55, 'rgba(220, 238, 255, 0.28)');
  frostTop.addColorStop(1.0, 'rgba(220, 238, 255, 0.0)');
  ctx.fillStyle = frostTop;
  ctx.fillRect(0, 0, W, 136);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * P0-4 #5：绘制带绯红火漆蜡封的高精羊皮纸逃亡信笺贴图（512x384）
 */
function createWaxSealedLetterTex(THREE, tracker, variant = 0, helpers = null) {
  const c = makeSafeCanvas(512, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(variant === 0 ? 9421 : 9817);

  const bg = ctx.createLinearGradient(0, 0, 512, 384);
  bg.addColorStop(0.0, '#f4ead2');
  bg.addColorStop(0.55, '#e8d8b7');
  bg.addColorStop(1.0, '#d6c198');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 384);

  // 纸面微妙肌理与纸角焦痕
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(120,90,54,0.06)' : 'rgba(255,250,236,0.08)';
    ctx.fillRect(rng() * 512, rng() * 384, 2 + rng() * 5, 2 + rng() * 4);
  }
  const burnX = variant === 0 ? 44 : 466;
  const burnG = ctx.createRadialGradient(burnX, 34, 6, burnX, 34, 96);
  burnG.addColorStop(0.0, 'rgba(26, 14, 8, 0.72)');
  burnG.addColorStop(0.5, 'rgba(110, 48, 18, 0.28)');
  burnG.addColorStop(1.0, 'rgba(110, 48, 18, 0)');
  ctx.fillStyle = burnG;
  ctx.fillRect(0, 0, 512, 160);

  // 淡金贵族信笺内框与折痕
  ctx.strokeStyle = 'rgba(126, 98, 56, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 464, 336);
  ctx.strokeStyle = 'rgba(92, 68, 42, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 192);
  ctx.lineTo(512, 192);
  ctx.stroke();

  // 枫丹贵族信笺提瓦特风手写花体段落（零中英文/数字，保留右下大绯红火漆章）
  if (typeof helpers?.drawFantasyGlyphBlock === 'function') {
    helpers.drawFantasyGlyphBlock(ctx, 50, 46, 396, 274, {
      size: 16,
      lineHeight: 32,
      lines: 6,
      color: 'rgba(38, 28, 22, 0.84)',
      titleColor: '#1e3562',
      accentColor: '#b58d42',
      seed: variant === 0 ? 9431 : 9829,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      withWaxSeal: false,
    });
  } else {
    ctx.strokeStyle = 'rgba(38, 28, 22, 0.76)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let row = 0; row < 6; row++) {
      const ry = 76 + row * 40;
      const xEnd = row === 5 ? 290 : (360 + (row % 2) * 58);
      ctx.beginPath();
      ctx.moveTo(58, ry);
      for (let x = 78; x < xEnd; x += 26) {
        ctx.quadraticCurveTo(x - 10, ry + (rng() - 0.5) * 9, x, ry + (rng() - 0.5) * 4);
      }
      ctx.stroke();
    }
  }

  // 醒目绯红火漆蜡封章（立体高光与浮雕环）
  const wx = variant === 0 ? 396 : 382;
  const wy = variant === 0 ? 296 : 284;
  ctx.fillStyle = 'rgba(42, 10, 12, 0.42)';
  ctx.beginPath();
  ctx.arc(wx + 4, wy + 5, 42, 0, Math.PI * 2);
  ctx.fill();

  const sealG = ctx.createRadialGradient(wx - 10, wy - 10, 4, wx, wy, 40);
  sealG.addColorStop(0.0, '#e11d48');
  sealG.addColorStop(0.55, '#9f1239');
  sealG.addColorStop(1.0, '#6b0b22');
  ctx.fillStyle = sealG;
  ctx.beginPath();
  ctx.arc(wx, wy, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 212, 192, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(wx, wy, 25, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建带柔和四角微卷折弧度的贴地信纸几何（确保边缘微微自然翘起、主体贴雪 y = groundY + 0.008）
 */
function createCurledLetterGeo(THREE, w = 0.36, d = 0.27, curlAmp = 0.014, seed = 1.0) {
  const geo = new THREE.PlaneGeometry(w, d, 8, 6);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const hw = w * 0.5;
  const hd = d * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / hw;
    const nz = z / hd;
    // 柔和中拱 + 边角自然轻微上卷（最大 <= 1.6cm，视觉清晰且绝不悬空）
    const cornerCurl = Math.pow(Math.max(0, nx * nx + nz * nz - 0.35), 1.45) * curlAmp;
    const wave = Math.sin(nx * 2.6 + seed) * Math.cos(nz * 2.2 - seed) * (curlAmp * 0.24);
    pos.setY(i, Math.max(0, cornerCurl + wave));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制散开一角的火漆折地图贴图（公爵府、西林引水渠与北境官道炭笔急圈路线）
 */
function createEscapeMapTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 旧羊皮纸折痕基底
  const bg = ctx.createLinearGradient(0, 0, 384, 256);
  bg.addColorStop(0.0, '#efe3c6');
  bg.addColorStop(0.5, '#e2d1ae');
  bg.addColorStop(1.0, '#cab58d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 256);

  // 纸边火燎焦黑痕
  const charGrad = ctx.createRadialGradient(34, 28, 4, 34, 28, 72);
  charGrad.addColorStop(0.0, 'rgba(24, 14, 10, 0.82)');
  charGrad.addColorStop(0.55, 'rgba(92, 42, 18, 0.35)');
  charGrad.addColorStop(1.0, 'rgba(92, 42, 18, 0)');
  ctx.fillStyle = charGrad;
  ctx.fillRect(0, 0, 120, 110);

  // 十字折痕阴影
  ctx.strokeStyle = 'rgba(84, 62, 38, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(192, 0); ctx.lineTo(192, 256);
  ctx.moveTo(0, 128); ctx.lineTo(384, 128);
  ctx.stroke();

  // 手绘等高线、河谷与北境官道路线
  ctx.strokeStyle = 'rgba(66, 52, 36, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 178);
  ctx.bezierCurveTo(118, 160, 176, 112, 246, 108);
  ctx.bezierCurveTo(290, 104, 326, 78, 356, 58);
  ctx.stroke();

  // 炭笔匆忙画出的双圈与逃亡虚线
  ctx.strokeStyle = '#8b1e24';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(74, 168);
  ctx.quadraticCurveTo(190, 144, 322, 74);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(322, 74, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(322, 74, 16, 0, Math.PI * 2);
  ctx.stroke();

  // 右下角裂开的绯红维斯特利亚火漆印
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(324, 206, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 180, 0.52)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(324, 206, 15, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制可读性极佳的做旧马鞍棕缝线皮革纹理（P1-4）
 */
function createSaddleLeatherTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(4109);

  const bg = ctx.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0.0, '#9a603a');
  bg.addColorStop(0.5, '#834e2c');
  bg.addColorStop(1.0, '#6b3e22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // 皮革细微颗粒与折痕擦亮痕迹
  for (let i = 0; i < 420; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const sz = 1.2 + rng() * 3.2;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(205,152,104,0.12)' : 'rgba(42,20,10,0.14)';
    ctx.fillRect(x, y, sz, sz);
  }
  // 边缘旧化磨亮浅棕高光
  ctx.strokeStyle = 'rgba(210,162,112,0.36)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  // 精细米白马鞍双道锁边车线（Saddle Stitching）
  ctx.strokeStyle = 'rgba(244,228,198,0.82)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(16, 16, 224, 224);
  ctx.strokeRect(24, 24, 208, 208);
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * R3 P1-2：绘制破损皇家蓝漆木马车厢残板高清拼缝、剥漆露木纹与风霜烟熏贴图（512x384）
 */
function createBrokenCoachPlankTex(THREE, tracker) {
  const W = 512;
  const H = 384;
  const c = makeSafeCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(6519);

  // 皇家蓝旧漆木底色（暗沉稳重，告别高饱和平涂蓝方块）
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0.0, '#183260');
  bg.addColorStop(0.5, '#1e3c72');
  bg.addColorStop(1.0, '#14284e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 细密纵向木纤维与风化漆纹
  for (let i = 0; i < 240; i++) {
    const y = rng() * H;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(10, 18, 38, 0.22)' : 'rgba(128, 166, 224, 0.08)';
    ctx.fillRect(0, y, W, 1.2 + rng() * 2.8);
  }

  // 3 道深凿清晰木板水平拼缝沟槽（深色阴缝 + 边缘磨损亮边）
  const seamYs = [96, 192, 288];
  for (let s = 0; s < seamYs.length; s++) {
    const sy = seamYs[s];
    ctx.fillStyle = 'rgba(8, 12, 22, 0.88)';
    ctx.fillRect(0, sy - 3, W, 6);
    ctx.fillStyle = 'rgba(148, 118, 84, 0.34)';
    ctx.fillRect(0, sy + 3, W, 2.5);
  }

  // 局部剥漆露出的浅褐原生旧橡木擦痕与断裂端木纹
  for (let p = 0; p < 22; p++) {
    const px = 40 + rng() * (W - 60);
    const py = 12 + rng() * (H - 24);
    const pw = 24 + rng() * 78;
    const ph = 5 + rng() * 14;
    ctx.fillStyle = `rgba(116, 84, 54, ${(0.24 + rng() * 0.32).toFixed(3)})`;
    ctx.fillRect(px, py, pw, ph);
  }
  const splitFade = ctx.createLinearGradient(W * 0.72, 0, W, 0);
  splitFade.addColorStop(0.0, 'rgba(118, 86, 54, 0.0)');
  splitFade.addColorStop(0.65, 'rgba(104, 74, 46, 0.46)');
  splitFade.addColorStop(1.0, 'rgba(86, 58, 36, 0.78)');
  ctx.fillStyle = splitFade;
  ctx.fillRect(W * 0.72, 0, W * 0.28, H);

  // 残缺做旧香槟金车厢装饰细双线框（磨损不连续）
  ctx.strokeStyle = 'rgba(196, 164, 102, 0.52)';
  ctx.lineWidth = 4;
  ctx.setLineDash([42, 10, 26, 14]);
  ctx.strokeRect(26, 26, W - 92, H - 52);
  ctx.setLineDash([]);

  // 边缘轻度焦黑火熏 + 角落雪霜
  const charG = ctx.createRadialGradient(W * 0.84, H * 0.22, 12, W * 0.84, H * 0.22, 150);
  charG.addColorStop(0.0, 'rgba(16, 12, 10, 0.62)');
  charG.addColorStop(0.6, 'rgba(32, 22, 16, 0.22)');
  charG.addColorStop(1.0, 'rgba(32, 22, 16, 0)');
  ctx.fillStyle = charG;
  ctx.fillRect(0, 0, W, H);

  const frostG = ctx.createRadialGradient(64, H - 54, 10, 64, H - 54, 130);
  frostG.addColorStop(0.0, 'rgba(222, 238, 255, 0.42)');
  frostG.addColorStop(1.0, 'rgba(222, 238, 255, 0)');
  ctx.fillStyle = frostG;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建贴地柔和风蚀哑光雪脊几何（四周平滑压入地面，零光滑肥皂蛋）
 */
function createWindDriftSnowGeo(THREE, width, depth, height, seed = 1.0, worldX = null, worldZ = null) {
  const geo = new THREE.PlaneGeometry(width, depth, 20, 10);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const baseGroundY = (worldX !== null && worldZ !== null) ? sampleGroundY(worldX, worldZ) : 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / hw;
    const nz = z / hd;
    const r2 = nx * nx + nz * nz;
    const wave = 1.0 + 0.16 * Math.sin(nx * 3.2 + seed) + 0.10 * Math.cos(nz * 2.8 - seed * 1.3);
    const env = Math.max(0, 1.0 - r2 / (wave * wave));
    const ridge = Math.pow(env, 1.7) * height * (0.82 + 0.18 * Math.sin(nx * 5.2 + seed * 2.1));
    const terrainDelta = (worldX !== null && worldZ !== null)
      ? (sampleGroundY(worldX + x, worldZ + z) - baseGroundY)
      : 0;
    pos.setY(i, terrainDelta - 0.022 + ridge);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建贴合哥特尖顶界碑轮廓的外垂 sculpted 雪帽（彻底取代圆面包球）
 */
function createFittedGothicSteleSnowCapGeo(THREE) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.37, 0.90);
  shape.quadraticCurveTo(-0.31, 1.21, 0, 1.38);
  shape.quadraticCurveTo(0.31, 1.21, 0.37, 0.90);
  shape.lineTo(0.31, 0.87);
  shape.quadraticCurveTo(0.24, 1.12, 0, 1.26);
  shape.quadraticCurveTo(-0.24, 1.12, -0.31, 0.87);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0.34, -0.16);
  return geo;
}

/**
 * 构建带板根扩张与锯齿劈裂茬口的自然断树桩（彻底消除圆柱+圆球蘑菇造型）
 */
function createSplitTreeStumpGeo(THREE, seed = 7.3) {
  const rSegs = 16;
  const hSegs = 8;
  const ringVerts = rSegs + 1;
  const positions = new Float32Array(((hSegs + 1) * ringVerts + 1) * 3);
  const uvs = new Float32Array(((hSegs + 1) * ringVerts + 1) * 2);
  const indices = [];

  for (let i = 0; i <= hSegs; i++) {
    const t = i / hSegs;
    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      // 底部 4 条强壮伸展板根（buttress root flare）
      const rootWave = 0.5 + 0.5 * Math.cos(theta * 4.0 + seed);
      const flare = Math.pow(1.0 - t, 2.4) * (0.09 + 0.16 * Math.pow(rootWave, 1.6));
      const baseR = 0.175 - t * 0.028 + flare + Math.sin(theta * 7.0 + seed) * 0.008;
      // 顶部参差锯齿劈裂高度（一侧劈高、一侧斜裂低凹）
      const splitH = 0.42 + 0.17 * Math.sin(theta + 0.6) + 0.065 * Math.cos(theta * 3.0 - seed) + 0.035 * Math.sin(theta * 5.0);
      const y = -0.06 + t * splitH;
      const vi = i * ringVerts + j;
      positions[vi * 3] = Math.cos(theta) * baseR;
      positions[vi * 3 + 1] = y;
      positions[vi * 3 + 2] = Math.sin(theta) * baseR;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t;
    }
  }
  for (let i = 0; i < hSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  // 凹陷劈裂心材顶面
  const centerIdx = (hSegs + 1) * ringVerts;
  positions[centerIdx * 3] = 0;
  positions[centerIdx * 3 + 1] = 0.34;
  positions[centerIdx * 3 + 2] = 0;
  uvs[centerIdx * 2] = 0.5;
  uvs[centerIdx * 2 + 1] = 0.5;
  const topStart = hSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(topStart + j, centerIdx, topStart + j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建带凹凸树皮纵沟置换、粗细渐细与锯齿裂茬断面的雕塑倒伏枯松干（彻底取代光滑裸圆柱！）
 */
function createSculptedFallenLogGeo(THREE, len = 1.85, rTop = 0.135, rBot = 0.195, seed = 17.3) {
  const hSegs = 18;
  const rSegs = 16;
  const ringVerts = rSegs + 1;
  const positions = new Float32Array(((hSegs + 1) * ringVerts + 2) * 3);
  const uvs = new Float32Array(((hSegs + 1) * ringVerts + 2) * 2);
  const indices = [];

  for (let i = 0; i <= hSegs; i++) {
    const t = i / hSegs; // 0 = 根端(-len/2), 1 = 断梢端(+len/2)
    const baseY = (t - 0.5) * len;
    const baseR = rBot * (1 - t) + rTop * t;
    // 轻微自然弯弓 + 根端板根微胀
    const bendX = Math.sin(t * Math.PI) * 0.045;
    const bendZ = Math.cos(t * Math.PI * 1.15 + seed) * 0.025;
    const rootFlare = t < 0.18 ? (1.0 - t / 0.18) * 0.14 : 0;

    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      const ridge = Math.sin(theta * 7.0 + t * 2.8 + seed) * 0.085
        + Math.cos(theta * 11.0 - t * 4.2 + seed * 1.7) * 0.045;
      const knot = Math.exp(-Math.pow(t - 0.62, 2) * 55) * Math.exp(-Math.pow(Math.sin(theta - 0.9), 2) * 14) * 0.16;
      const rad = Math.max(0.05, baseR * (1.0 + ridge + rootFlare * (0.4 + 0.6 * Math.cos(theta * 5.0 + seed)) + knot));

      // 两端锯齿状自然劈裂断茬边缘
      let endJagged = 0;
      if (i === 0) {
        endJagged = -(0.03 + 0.045 * Math.sin(theta * 3.0 + seed) + 0.025 * Math.cos(theta * 5.0 - seed));
      } else if (i === hSegs) {
        endJagged = 0.04 + 0.065 * Math.sin(theta * 3.0 + seed * 1.4) + 0.035 * Math.cos(theta * 7.0 + seed);
      }

      const vi = i * ringVerts + j;
      positions[vi * 3] = bendX + Math.cos(theta) * rad;
      positions[vi * 3 + 1] = baseY + endJagged;
      positions[vi * 3 + 2] = bendZ + Math.sin(theta) * rad;
      uvs[vi * 2] = u * 2.0;
      uvs[vi * 2 + 1] = t * 3.2;
    }
  }

  for (let i = 0; i < hSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  // 两端略凹陷的断裂心材封口
  const botCenter = (hSegs + 1) * ringVerts;
  const topCenter = botCenter + 1;
  positions[botCenter * 3] = 0;
  positions[botCenter * 3 + 1] = -len * 0.5 - 0.015;
  positions[botCenter * 3 + 2] = 0;
  uvs[botCenter * 2] = 0.5;
  uvs[botCenter * 2 + 1] = 0.5;

  positions[topCenter * 3] = 0;
  positions[topCenter * 3 + 1] = len * 0.5 + 0.02;
  positions[topCenter * 3 + 2] = 0;
  uvs[topCenter * 2] = 0.5;
  uvs[topCenter * 2 + 1] = 0.5;

  const topStart = hSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(botCenter, j, j + 1);
    indices.push(topStart + j, topCenter, topStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createChamferedPlinthGeo(THREE, w, h, d, bevel = 0.024) {
  const b = Math.min(bevel, w * 0.22, h * 0.22, d * 0.22);
  const iw = Math.max(0.01, w - b * 2);
  const ih = Math.max(0.01, h - b * 2);
  const id = Math.max(0.01, d - b * 2);
  const hw = iw * 0.5;
  const hh = ih * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -id * 0.5);
  geo.computeVertexNormals();
  return geo;
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_props_layer';
  const rng = makeSeededRng(20261255);

  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 精制材质库
  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c4232,
    bumpMap: bumpWood,
    bumpScale: 0.026,
    roughnessMap: roughWood,
    roughness: 0.86,
  }));

  const splinterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b744f,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.80,
  }));

  const charredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a1f1c,
    bumpMap: bumpWood,
    bumpScale: 0.02,
    roughness: 0.92,
  }));

  // P1-4：可读马鞍棕做旧缝线皮革材质（彻底告别漆黑难辨行囊）
  const saddleLeatherTex = createSaddleLeatherTex(THREE, tracker);
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: saddleLeatherTex ? 0xffffff : 0x8e5734,
    ...(saddleLeatherTex ? { map: saddleLeatherTex } : {}),
    bumpMap: bumpWood,
    bumpScale: 0.010,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const leatherDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5e371f,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const silverMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6effa,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.24,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 1.0,
  }));

  const royalEnamelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 1.0,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4a652,
    bumpMap: bumpIron,
    bumpScale: 0.010,
    roughness: 0.30,
    metalness: 0.88,
  }));

  // R3 P1-2：做旧古铜包角材质（温润哑光古铜，取代刺眼亮黄纯金条）
  const agedBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8d6a3e,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.48,
    metalness: 0.78,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.40,
    metalness: 0.84,
  }));

  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x71819a,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.07,
  }));

  // P0-3：纯粹哑光自然风雪材质（roughness 0.90 >= 0.82，极低镜面高光，彻底消灭肥皂塑料感）
  const snowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3effc,
    roughness: 0.90,
    metalness: 0.01,
  }));

  // P1-2：晶莹纤细半透明冰凌材质
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe2f5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.10,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const watchLanterns = [];

  /* ==========================================================================
   * 【一】R5 英雄景 1：仓促逃亡行囊遗迹组（x: -5.75, z: -1.68）
   *   倒伏雪松旁半埋雪中的皮质行囊、维斯特利亚银质斗篷扣、倾倒微亮黄铜防风提灯(withLight: false)、
   *   散开一角的火漆折地图、匆忙捆扎的账簿契据（H.createDetailedBookstack）
   * ========================================================================== */
  const satchelGroup = new THREE.Group();
  satchelGroup.name = 'escape_satchel_vignette';
  const satchelY = sampleGroundY(-5.75, -1.68);
  satchelGroup.position.set(-5.75, satchelY, -1.68);
  group.add(satchelGroup);

  satchelGroup.add(H.createContactShadowDecal(tracker, { w: 2.85, d: 2.05, opacity: 0.46, y: 0.016 }));

  // 1. 精雕凹凸树皮倒伏雪松残干（缩至 1.85m + 树皮纵沟置换 + 两端锯齿木心裂茬 + 短残枝节，彻底告别光滑裸圆柱并远离西侧灌木零穿插！）
  const logGroup = new THREE.Group();
  logGroup.position.set(-0.18, 0.185, -0.78);
  logGroup.rotation.set(0.05, 0.22, Math.PI * 0.48);
  const logBody = new THREE.Mesh(tracker.geo(createSculptedFallenLogGeo(THREE, 1.85, 0.132, 0.192, 17.3)), darkBarkMat);
  logBody.castShadow = true;
  logBody.receiveShadow = true;
  // 断梢与根端外露的浅棕劈裂心材锯齿木茬
  for (let s = 0; s < 3; s++) {
    const shLen = 0.14 + s * 0.045;
    const topShard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, shLen, 5)), splinterWoodMat);
    topShard.position.set((s - 1) * 0.042, 0.94 + shLen * 0.28, (s === 1 ? 0.04 : -0.03));
    topShard.rotation.set((s - 1) * 0.14, s * 1.1, (s - 1) * 0.16);
    logGroup.add(topShard);
  }
  for (let s = 0; s < 2; s++) {
    const botShard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.15 + s * 0.04, 5)), splinterWoodMat);
    botShard.position.set((s === 0 ? -0.04 : 0.045), -0.95, (s === 0 ? 0.035 : -0.04));
    botShard.rotation.set(Math.PI + (s === 0 ? 0.12 : -0.14), s * 1.5, 0.15);
    logGroup.add(botShard);
  }
  // 一截斜生断裂的残枝短节（增加真实枯木轮廓细节）
  const stubBranch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.054, 0.36, 7)), darkBarkMat);
  stubBranch.position.set(0.11, 0.22, 0.14);
  stubBranch.rotation.set(0.75, 0.25, -0.58);
  const stubTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.10, 5)), splinterWoodMat);
  stubTip.position.set(0.19, 0.34, 0.25);
  stubTip.rotation.set(0.75, 0.25, -0.58);
  // 贴附枯木向风上侧的柔和起伏薄雪带
  const logSnow = new THREE.Mesh(tracker.geo(createWindDriftSnowGeo(THREE, 1.54, 0.26, 0.068, 41.2)), snowMat);
  logSnow.rotation.z = -Math.PI * 0.5;
  logSnow.position.set(-0.155, -0.02, 0.015);
  logGroup.add(logBody, stubBranch, stubTip, logSnow);
  satchelGroup.add(logGroup);

  // 2. 半埋积雪的皮质逃亡行囊（增加做旧黄铜护角铆钉、侧口袋与搭扣精雕，前移至 z = 0.22 彻底远离枯木！）
  const bagGroup = new THREE.Group();
  bagGroup.position.set(-0.34, 0.015, 0.22);
  bagGroup.rotation.set(0.08, 0.40, -0.14);

  const bagShape = new THREE.Shape();
  bagShape.moveTo(-0.28, 0);
  bagShape.lineTo(0.28, 0);
  bagShape.quadraticCurveTo(0.34, 0.02, 0.33, 0.12);
  bagShape.lineTo(0.30, 0.34);
  bagShape.quadraticCurveTo(0.28, 0.42, 0.20, 0.43);
  bagShape.lineTo(-0.20, 0.43);
  bagShape.quadraticCurveTo(-0.28, 0.42, -0.30, 0.34);
  bagShape.lineTo(-0.33, 0.12);
  bagShape.quadraticCurveTo(-0.34, 0.02, -0.28, 0);
  const bagGeo = tracker.geo(new THREE.ExtrudeGeometry(bagShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  }));
  bagGeo.translate(0, 0, -0.12);
  const bagBody = new THREE.Mesh(bagGeo, leatherMat);
  bagBody.castShadow = true;

  // 敞开半掀的倒角皮质翻盖、双道皮扣带、侧方小副袋与做旧黄铜包角
  const bagFlap = new THREE.Mesh(tracker.geo(createChamferedPlinthGeo(THREE, 0.60, 0.036, 0.30, 0.010)), leatherDarkMat);
  bagFlap.position.set(0, 0.44, 0.08);
  bagFlap.rotation.x = 0.52;
  const bagHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.013, 6, 14, Math.PI)), leatherDarkMat);
  bagHandle.position.set(0, 0.45, -0.02);
  bagGroup.add(bagHandle);
  for (const sx of [-0.16, 0.16]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.32, 0.022)), leatherDarkMat);
    strap.position.set(sx, 0.22, 0.145);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), brassMat);
    buckle.position.set(sx, 0.18, 0.16);
    const tongue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.034, 5)), brassMat);
    tongue.position.set(sx, 0.18, 0.165);
    const cornerStud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 6, 5)), brassMat);
    cornerStud.position.set(sx * 1.85, 0.075, 0.142);
    bagGroup.add(strap, buckle, tongue, cornerStud);
  }
  const sidePouch = new THREE.Mesh(tracker.geo(createChamferedPlinthGeo(THREE, 0.08, 0.20, 0.16, 0.014)), leatherDarkMat);
  sidePouch.position.set(0.34, 0.18, 0);
  const sideBuckle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.005, 5, 10)), brassMat);
  sideBuckle.rotation.y = Math.PI * 0.5;
  sideBuckle.position.set(0.382, 0.19, 0);
  bagGroup.add(sidePouch, sideBuckle);
  // 贴地铺展于雪面的皮肩带（挂在 satchelGroup 地面坐标系中，100% 紧贴雪面零悬浮！）
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.60, 0.28, 0.12),
    new THREE.Vector3(-0.76, 0.11, 0.26),
    new THREE.Vector3(-0.84, 0.020, 0.44),
    new THREE.Vector3(-0.64, 0.016, 0.64),
    new THREE.Vector3(-0.40, 0.016, 0.68),
  ]);
  const shoulderStrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurve, 18, 0.017, 6, false)), leatherDarkMat);
  const bagSnowPile = new THREE.Mesh(
    tracker.geo(createWindDriftSnowGeo(THREE, 0.92, 0.68, 0.11, 11.4)),
    snowMat
  );
  bagSnowPile.position.set(-0.56, 0.008, 0.04);
  bagGroup.add(bagBody, bagFlap);
  satchelGroup.add(bagGroup, shoulderStrap, bagSnowPile);

  // 3. 滑落雪面的维斯特利亚银质斗篷扣（八角银徽 + 平滑蛋面蓝宝石珐琅芯 + 冷银微闪）
  const claspGroup = new THREE.Group();
  claspGroup.position.set(0.32, 0.036, 0.56);
  claspGroup.rotation.set(0.10, -0.35, 0.06);
  const claspRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.105, 0.022, 8)), silverMat);
  const claspGem = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 14, 10)), royalEnamelMat);
  claspGem.scale.set(1.0, 0.36, 1.0);
  claspGem.position.y = 0.014;
  const claspPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6)), silverMat);
  claspPin.rotation.z = Math.PI * 0.5;
  claspPin.position.set(0.02, 0.005, 0.04);
  claspGroup.add(claspRim, claspGem, claspPin);
  satchelGroup.add(claspGroup);

  // 4. R3 P0-C / P1：倾倒微亮的黄铜防风提灯（平移至远离希尔维亚站位 (-3.6, 0.75) 达 3.30m 的开阔纯雪地 (-6.73, -0.30)，
  //    彻底避开主角左裙摆剪影，灯体自然贴实雪面 + 双层椭圆落地接触阴影绝不显浮空！）
  const tlLocalX = -0.98;
  const tlLocalZ = 1.38;
  const tlLocalGroundY = sampleGroundY(-5.75 + tlLocalX, -1.68 + tlLocalZ) - satchelY;
  const tippedLantern = new THREE.Group();
  tippedLantern.name = 'satchel_tipped_lantern';
  tippedLantern.position.set(tlLocalX, tlLocalGroundY + 0.102, tlLocalZ);
  tippedLantern.rotation.set(0.06, 0.36, -1.48);

  const tlBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.12, 0),
    new THREE.Vector2(0.13, 0.04),
    new THREE.Vector2(0.095, 0.08),
  ], 8)), brassMat);
  const tlGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0cfa2,
    emissive: new THREE.Color(0xff9a2e),
    emissiveIntensity: 0.68,
    roughness: 0.20,
    clearcoat: 0.6,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  }));
  const tlGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.088, 0.26, 6)), tlGlassMat);
  tlGlass.position.y = 0.20;
  const tlHood = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.10, 0.07),
    new THREE.Vector2(0.035, 0.15),
    new THREE.Vector2(0.002, 0.18),
  ], 6)), brassMat);
  tlHood.position.y = 0.33;
  const tlFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0.85 }));
  const tlFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.030, 0.090, 6)), tlFlameMat);
  tlFlame.position.y = 0.19;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 5)), ironMat);
    rib.position.set(Math.cos(a) * 0.10, 0.20, Math.sin(a) * 0.10);
    tippedLantern.add(rib);
  }
  tippedLantern.add(tlBase, tlGlass, tlHood, tlFlame);
  // 贴实卧倒灯体正下方的双层自然椭圆落地接触阴影（外圈柔散雪影 + 内核紧贴底缘暗影，彻底去浮空）
  const tlShadow = H.createContactShadowDecal(tracker, { w: 0.78, d: 0.42, opacity: 0.56, y: tlLocalGroundY + 0.008, color: 0x0b152c });
  tlShadow.position.set(tlLocalX + 0.21, tlLocalGroundY + 0.008, tlLocalZ - 0.08);
  tlShadow.rotation.y = 0.36;
  const tlShadowCore = H.createContactShadowDecal(tracker, { w: 0.52, d: 0.24, opacity: 0.68, y: tlLocalGroundY + 0.010, color: 0x070d1c });
  tlShadowCore.position.set(tlLocalX + 0.21, tlLocalGroundY + 0.010, tlLocalZ - 0.08);
  tlShadowCore.rotation.y = 0.36;
  satchelGroup.add(tlShadow, tlShadowCore, tippedLantern);

  // 倒地提灯雪面柔和暖橙晕（同步对齐移位后提灯罩正下方，严控 <= 0.24 防过曝）
  let tippedGlowMat = null;
  if (glowTex) {
    tippedGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffa43b,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowPlane = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.05, 22)), tippedGlowMat);
    glowPlane.rotation.x = -Math.PI * 0.5;
    glowPlane.position.set(tlLocalX + 0.20, tlLocalGroundY + 0.016, tlLocalZ - 0.07);
    satchelGroup.add(glowPlane);
  }

  // 5. 散开一角的火漆折地图（精准贴雪 y = groundY + 0.008，柔和微卷折 + 独立接触阴影）
  const escapeMapTex = createEscapeMapTex(THREE, tracker);
  const mapGeo = tracker.geo(createCurledLetterGeo(THREE, 0.58, 0.42, 0.015, 2.3));
  const mapMesh = new THREE.Mesh(mapGeo, tracker.mat(new THREE.MeshStandardMaterial({
    map: escapeMapTex,
    roughness: 0.88,
    side: THREE.DoubleSide,
  })));
  const mapWx = -5.75 - 0.02;
  const mapWz = -1.68 + 0.64;
  const mapLocalY = sampleGroundY(mapWx, mapWz) - satchelY;
  mapMesh.position.set(-0.02, mapLocalY + 0.008, 0.64);
  mapMesh.rotation.y = 0.28;
  const mapShadow = H.createContactShadowDecal(tracker, { w: 0.64, d: 0.48, opacity: 0.34, y: mapLocalY + 0.004, shape: 'rect' });
  mapShadow.position.set(-0.02, mapLocalY + 0.004, 0.64);
  mapShadow.rotation.y = 0.28;
  satchelGroup.add(mapShadow, mapMesh);

  // 6. P0-4 #5：两张英雄级带红蜡封的逃亡信纸（紧贴雪面 y = groundY + 0.008 + 柔和微卷折 + 立体红蜡封 + 接触阴影）
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa6152f,
    roughness: 0.42,
    metalness: 0.08,
  }));
  const letterTexA = createWaxSealedLetterTex(THREE, tracker, 0, H);
  const letterTexB = createWaxSealedLetterTex(THREE, tracker, 1, H);
  const heroLetters = [
    { wx: -5.32, wz: -0.96, w: 0.38, d: 0.28, ry: 0.46, tex: letterTexA, sealOff: [0.10, 0.075], seed: 3.1 },
    { wx: -4.92, wz: -0.98, w: 0.36, d: 0.27, ry: -0.62, tex: letterTexB, sealOff: [0.09, 0.068], seed: 7.4 },
  ];
  heroLetters.forEach((hl) => {
    const gy = sampleGroundY(hl.wx, hl.wz);
    const lg = new THREE.Group();
    lg.position.set(hl.wx, gy, hl.wz);
    lg.rotation.y = hl.ry;
    const lSh = H.createContactShadowDecal(tracker, { w: hl.w * 1.18, d: hl.d * 1.18, opacity: 0.38, y: 0.004, shape: 'rect' });
    const lMesh = new THREE.Mesh(
      tracker.geo(createCurledLetterGeo(THREE, hl.w, hl.d, 0.013, hl.seed)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: hl.tex,
        roughness: 0.88,
        side: THREE.DoubleSide,
      }))
    );
    lMesh.position.y = 0.008;
    const waxBtn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.009, 12)), waxSealMat);
    waxBtn.position.set(hl.sealOff[0], 0.014, hl.sealOff[1]);
    lg.add(lSh, lMesh, waxBtn);
    group.add(lg);
  });

  // 7. 匆忙捆扎的账簿契据（稳放于倒木与行囊之间清爽位置，与右侧倒地提灯保持 >= 0.32m Box3 净距，彻底零穿模）
  const deedBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 29,
    withShadow: true,
  });
  deedBooks.name = 'satchel_deed_books';
  deedBooks.position.set(0.34, 0.012, -0.24);
  deedBooks.rotation.y = -0.38;
  satchelGroup.add(deedBooks);

  /* ==========================================================================
   * 【二】R5 英雄景 2：风雪里程界碑与倾斜守夜灯柱（P0-1：迁移至北侧雪径 (-11.80, -2.18)）
   *   彻底退让出希尔维亚正面视线通道 x ∈ [-6.5, -1.5], z > 0.8，同步 [E] 交互与守夜灯柱！
   * ========================================================================== */
  const milestoneGroup = new THREE.Group();
  milestoneGroup.name = 'northern_milestone_vignette';
  const MILE_X = -11.80;
  const MILE_Z = -2.18;
  const mileY = sampleGroundY(MILE_X, MILE_Z);
  milestoneGroup.position.set(MILE_X, mileY, MILE_Z);
  milestoneGroup.rotation.y = 0.22;
  group.add(milestoneGroup);

  milestoneGroup.add(H.createContactShadowDecal(tracker, { w: 1.55, d: 1.25, opacity: 0.46, y: 0.014, shape: 'rect' }));

  // 精雕倒角双层风化基座 + 碑侧哥特小壁柱线脚
  const steleBase1 = new THREE.Mesh(tracker.geo(createChamferedPlinthGeo(THREE, 0.96, 0.22, 0.62, 0.028)), stoneMat);
  steleBase1.position.y = 0.11;
  steleBase1.castShadow = true;
  steleBase1.receiveShadow = true;
  const steleBase2 = new THREE.Mesh(tracker.geo(createChamferedPlinthGeo(THREE, 0.80, 0.16, 0.48, 0.024)), stoneMat);
  steleBase2.position.y = 0.29;
  steleBase2.castShadow = true;
  steleBase2.receiveShadow = true;
  for (const side of [-1, 1]) {
    const sideCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.90, 8)), stoneMat);
    sideCol.position.set(side * 0.355, 0.82, 0);
    const sideCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.034, 0.06, 8)), stoneMat);
    sideCap.position.set(side * 0.355, 1.29, 0);
    milestoneGroup.add(sideCol, sideCap);
  }
  milestoneGroup.add(steleBase1, steleBase2);

  // 定制 ExtrudeGeometry 哥特尖顶风化界碑石身
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.34, 0);
  steleShape.lineTo(0.34, 0);
  steleShape.lineTo(0.32, 0.92);
  steleShape.quadraticCurveTo(0.28, 1.18, 0, 1.32);
  steleShape.quadraticCurveTo(-0.28, 1.18, -0.32, 0.92);
  steleShape.closePath();

  const steleGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  steleGeo.translate(0, 0.34, -0.12);
  const steleBody = new THREE.Mesh(steleGeo, stoneMat);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  milestoneGroup.add(steleBody);

  // 高清 CanvasTexture 石刻铭文面（「维斯特利亚公爵领 · 往北境官道」）
  const mileTex = createMilestoneInscriptionTex(THREE, tracker, H);
  const milePlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mileTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.014,
    roughness: 0.74,
    metalness: 0.05,
  }));
  const mileFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.84)), milePlateMat);
  mileFront.position.set(0, 0.88, 0.156);
  const mileBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.84)), milePlateMat);
  mileBack.position.set(0, 0.88, -0.156);
  mileBack.rotation.y = Math.PI;
  milestoneGroup.add(mileFront, mileBack);

  // P0-5：贴合哥特尖顶轮廓的外垂哑光风雪帽（彻底取代圆面包球）+ 纤细晶透冰凌
  const steleSnow = new THREE.Mesh(tracker.geo(createFittedGothicSteleSnowCapGeo(THREE)), snowMat);
  milestoneGroup.add(steleSnow);

  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.013, 1.0, 6));
  icicleGeo.rotateX(Math.PI);
  for (let i = 0; i < 5; i++) {
    const len = 0.12 + rng() * 0.18;
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    const ix = -0.22 + i * 0.11;
    const archY = 1.56 - Math.abs(ix) * 0.65;
    ic.position.set(ix, archY - len * 0.45, 0.15);
    ic.scale.set(0.75, len, 0.75);
    milestoneGroup.add(ic);
  }

  // 倾斜守夜灯柱（H.createCarvedLanternPost withLight: false + 纤细挂冰凌 + 雪面暖橙反光池）
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  function addWatchmanLanternPost(x, z, ry, tiltZ, height = 2.55, tag = 'mile') {
    const gy = sampleGroundY(x, z);
    const post = H.createCarvedLanternPost(tracker, {
      height,
      style: 'curved',
      color: 0xffb347,
      ironColor: 0x1b2230,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(x, gy, z);
    post.rotation.set(0.04, ry, tiltZ);

    // 3 根纤细迷你冰凌严密挂在弧形灯帽下沿实位（同步 world-helpers Bug #5 修复后的灯帽底檐高：armEndY(h+0.18) - headTopRingY(0.965) + hoodY(0.52) = h - 0.265）
    const lanternH = Math.max(1.8, height);
    const hoodEaveY = lanternH - 0.265;
    for (let k = 0; k < 3; k++) {
      const len = 0.11 + k * 0.035;
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      const ix = 0.68 + (k - 1) * 0.10;
      const iz = k === 1 ? 0.215 : 0.162;
      ic.position.set(ix, hoodEaveY - len * 0.5 + 0.008, iz);
      ic.scale.set(0.68, len, 0.68);
      post.add(ic);
    }
    group.add(post);

    let poolMat = null;
    if (glowTex) {
      poolMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xffb454,
        transparent: true,
        opacity: 0.20,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const poolX = x + Math.cos(ry) * 0.62;
      const poolZ = z - Math.sin(ry) * 0.62;
      const pool = new THREE.Mesh(poolGeo, poolMat);
      pool.position.set(poolX, sampleGroundY(poolX, poolZ) + 0.018, poolZ);
      group.add(pool);
    }
    watchLanterns.push({ post, poolMat, baseTiltZ: tiltZ, phase: x * 0.37, tag });
  }

  // P0-1：主界碑旁西侧守夜灯柱西移至 (-13.50, -2.26) 彻底避开界碑 (-11.80, -2.18) 顶部压切与底座投影 + 东侧北境官道入口呼应守夜灯柱 (16.10, -1.68)
  addWatchmanLanternPost(-13.50, -2.26, -0.32, -0.09, 2.55, 'mile');
  addWatchmanLanternPost(16.10, -1.68, -2.55, 0.10, 2.75, 'east');

  /* ==========================================================================
   * 【三】R5 英雄景 3：深雪车辙与厚实包铁断车轮、断轴、车厢残板残痕（x: 2.72, z: 2.12，P1-4）
   * ========================================================================== */
  const debrisGroup = new THREE.Group();
  debrisGroup.name = 'snow_wheel_debris_vignette';
  const debY = sampleGroundY(2.72, 2.12);
  debrisGroup.position.set(2.72, debY, 2.12);
  debrisGroup.rotation.y = -0.32;
  group.add(debrisGroup);

  debrisGroup.add(H.createContactShadowDecal(tracker, { w: 2.85, d: 1.95, opacity: 0.44, y: 0.012 }));

  // 退居车轮后方的低矮哑光风雪脊（绝不淹没木轮辐条与厚实铁箍）
  const debSnow = new THREE.Mesh(
    tracker.geo(createWindDriftSnowGeo(THREE, 2.25, 1.38, 0.13, 22.8)),
    snowMat
  );
  debSnow.position.set(0.18, 0.005, 0.28);
  debrisGroup.add(debSnow);

  // P1-4：厚实双层包铁木辋崩断马车轮（加粗木辋 + 铁箍外圈 + 内铁圈 + 锻铁铆钉夹片 + 劈裂辐条）
  const wheelFrag = new THREE.Group();
  wheelFrag.position.set(-0.28, 0.48, -0.06);
  wheelFrag.rotation.set(0.32, 0.34, -0.20);
  const wWoodRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.072, 10, 26, Math.PI * 1.42)), darkBarkMat);
  const wIronTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.635, 0.028, 8, 26, Math.PI * 1.42)), ironMat);
  const wInnerTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.525, 0.015, 6, 26, Math.PI * 1.42)), ironMat);
  const wHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.118, 0.138, 0.28, 12)), ironMat);
  wHub.rotation.x = Math.PI * 0.5;
  const wHubBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.130, 0.018, 6, 16)), brassMat);
  const wHubCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.096, 0.32, 10)), brassMat);
  wHubCap.rotation.x = Math.PI * 0.5;
  wheelFrag.add(wWoodRim, wIronTire, wInnerTire, wHub, wHubBand, wHubCap);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 1.56;
    const isSnapped = k === 6 || k === 7;
    const len = isSnapped ? (k === 6 ? 0.34 : 0.24) : 0.56;
    const spoke = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, len, 7)),
      isSnapped ? splinterWoodMat : darkBarkMat
    );
    spoke.position.set(Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    wheelFrag.add(spoke);
    if (!isSnapped && k % 2 === 0) {
      const tireClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.11, 0.095)), ironMat);
      tireClamp.position.set(Math.cos(a) * 0.60, Math.sin(a) * 0.60, 0);
      tireClamp.rotation.z = a;
      wheelFrag.add(tireClamp);
    }
  }
  debrisGroup.add(wheelFrag);

  // P1-4：粗壮崩断车轴（带铁轴套、铁插销与劈裂木茬，一端紧接轮毂方向、另一端稳扎雪地）
  const snappedAxle = new THREE.Group();
  snappedAxle.position.set(0.32, 0.16, -0.26);
  snappedAxle.rotation.set(0.06, 0.46, -0.15);
  const axleMain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.105, 0.11)), darkBarkMat);
  const axleSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.22, 8)), ironMat);
  axleSleeve.rotation.z = Math.PI * 0.5;
  axleSleeve.position.x = -0.52;
  const axleShard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.24, 5)), splinterWoodMat);
  axleShard.rotation.z = -Math.PI * 0.5;
  axleShard.position.x = 0.80;
  snappedAxle.add(axleMain, axleSleeve, axleShard);

  // R3 P1-2：右下角断车轮旁的破损马车厢残板（清晰木板拼缝纹理 + 4 条独立参差断裂拼板 + 断裂浅棕木茬 + 做旧古铜折角包角与铆钉 + 局部覆雪，彻底告别蓝面金边平板方块！）
  const brokenCoachTex = createBrokenCoachPlankTex(THREE, tracker);
  const coachPanelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: brokenCoachTex ? 0xffffff : 0x1b3768,
    ...(brokenCoachTex ? { map: brokenCoachTex } : {}),
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughnessMap: roughWood,
    roughness: 0.80,
    metalness: 0.06,
  }));
  const coachPanel = new THREE.Group();
  coachPanel.name = 'broken_carriage_door_panel';
  coachPanel.position.set(-1.10, 0.075, 0.38);
  coachPanel.rotation.set(0.14, 0.38, -0.15);

  // 1. 4 块真实独立分离的参差断裂皇家蓝漆木条（清晰拼缝间距 0.014m + 断裂端参差长短）
  const plankSlats = [
    { len: 0.94, z: -0.20, dy: 0.002, rz: 0.012, splinters: [0.14, 0.19] },
    { len: 0.82, z: -0.068, dy: -0.003, rz: -0.018, splinters: [0.17, 0.11] },
    { len: 0.72, z: 0.064, dy: 0.004, rz: 0.022, splinters: [0.21, 0.13] },
    { len: 0.87, z: 0.196, dy: -0.002, rz: -0.014, splinters: [0.15, 0.18] },
  ];
  plankSlats.forEach((ps, pi) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.len, 0.042, 0.118)), coachPanelMat);
    slat.position.set(-0.46 + ps.len * 0.5, ps.dy, ps.z);
    slat.rotation.z = ps.rz;
    slat.castShadow = true;
    slat.receiveShadow = true;
    coachPanel.add(slat);

    // 断裂端参差劈裂的浅棕心材木茬（打破一切规整直边方块轮廓！）
    for (let si = 0; si < ps.splinters.length; si++) {
      const sLen = ps.splinters[si];
      const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.020 + si * 0.005, sLen, 5)), splinterWoodMat);
      shard.rotation.set((si === 0 ? 0.16 : -0.18), (pi - 1.5) * 0.12, -Math.PI * 0.5 + ps.rz + (si === 0 ? 0.08 : -0.10));
      shard.position.set(
        -0.46 + ps.len + sLen * 0.34,
        ps.dy + (si === 0 ? 0.004 : -0.006),
        ps.z + (si === 0 ? -0.028 : 0.030)
      );
      coachPanel.add(shard);
    }
  });

  // 2. 背面双道横向深色橡木加强背楞（Batten）+ 断裂端外露木筋
  for (const bx of [-0.34, 0.08]) {
    const batten = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.032, 0.50)), darkBarkMat);
    batten.position.set(bx, -0.028, -0.002);
    coachPanel.add(batten);
  }
  const crackedFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.048, 0.044)), darkBarkMat);
  crackedFrame.position.set(-0.12, 0.004, 0.268);
  coachPanel.add(crackedFrame);

  // 3. 做旧古铜折角包角铁皮 + 细窄古铜边条 + 8 颗精致圆头古铜铆钉（彻底取代刺眼大金条！）
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 6, 5));
  const leftBronzeRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, 0.052, 0.54)), agedBronzeMat);
  leftBronzeRail.position.set(-0.465, 0.003, -0.002);
  coachPanel.add(leftBronzeRail);

  const cornerSpecs = [
    { zSign: -1, armX: 0.21, armZ: 0.18 },
    { zSign: 1, armX: 0.24, armZ: 0.18 },
  ];
  cornerSpecs.forEach(({ zSign, armX, armZ }) => {
    const cArmX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armX, 0.054, 0.050)), agedBronzeMat);
    cArmX.position.set(-0.465 + armX * 0.5, 0.004, zSign * 0.245);
    const cArmZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.054, armZ)), agedBronzeMat);
    cArmZ.position.set(-0.465, 0.004, zSign * (0.270 - armZ * 0.5));
    coachPanel.add(cArmX, cArmZ);
    // 每只古铜包角钉 4 颗细圆头铆钉
    for (const [rx, rz] of [[-0.455, zSign * 0.242], [-0.39, zSign * 0.245], [-0.31, zSign * 0.245], [-0.462, zSign * 0.15]]) {
      const rv = new THREE.Mesh(rivetGeo, agedBronzeMat);
      rv.position.set(rx, 0.032, rz);
      coachPanel.add(rv);
    }
  });
  // 断裂边缘一处半掀歪斜的古铜残扣片
  const bentCorner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.046, 0.052)), agedBronzeMat);
  bentCorner.position.set(0.32, 0.010, -0.22);
  bentCorner.rotation.set(0.08, -0.32, 0.18);
  coachPanel.add(bentCorner);

  // 4. 残板左下方一角自然积覆的哑光薄雪，无缝衔接雪地
  const panelSnow = new THREE.Mesh(tracker.geo(createWindDriftSnowGeo(THREE, 0.36, 0.24, 0.045, 31.7)), snowMat);
  panelSnow.position.set(-0.30, 0.024, 0.14);
  coachPanel.add(panelSnow);

  const stumpGroup = new THREE.Group();
  stumpGroup.position.set(0.92, 0.0, 0.22);
  const stumpOuter = new THREE.Mesh(tracker.geo(createSplitTreeStumpGeo(THREE, 7.3)), darkBarkMat);
  stumpOuter.castShadow = true;
  stumpOuter.receiveShadow = true;
  // 劈裂豁口内露出的浅棕心材尖木茬
  for (let sp = 0; sp < 3; sp++) {
    const sh = 0.16 + sp * 0.06;
    const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, sh, 5)), splinterWoodMat);
    shard.position.set(-0.04 + sp * 0.055, 0.38 + sh * 0.38, (sp - 1) * 0.04);
    shard.rotation.set((sp - 1) * 0.14, sp * 1.2, (sp - 1) * 0.22);
    stumpGroup.add(shard);
  }
  const stumpSnow = new THREE.Mesh(tracker.geo(createWindDriftSnowGeo(THREE, 0.32, 0.26, 0.060, 9.1)), snowMat);
  stumpSnow.position.set(-0.02, 0.39, 0.02);
  stumpSnow.rotation.z = 0.24;
  stumpGroup.add(stumpOuter, stumpSnow);
  debrisGroup.add(snappedAxle, coachPanel, stumpGroup);

  // P1-4：从断车轮延伸向东的双道深陷逃亡雪辙贴片（逐顶点精准贴合雪坡起伏）
  const spurRutCanvas = makeSafeCanvas(512, 128);
  if (spurRutCanvas) {
    const srCtx = spurRutCanvas.getContext('2d');
    srCtx.clearRect(0, 0, 512, 128);
    for (const ry of [38, 90]) {
      for (let rx = 18; rx <= 494; rx += 5) {
        const yOff = Math.sin(rx * 0.022) * 5.0;
        const fade = Math.min(1, (rx - 18) / 72, (494 - rx) / 72);
        const g = srCtx.createRadialGradient(rx, ry + yOff, 1, rx, ry + yOff, 11);
        g.addColorStop(0.0, `rgba(28, 42, 68, ${(0.42 * fade).toFixed(3)})`);
        g.addColorStop(0.6, `rgba(48, 70, 104, ${(0.22 * fade).toFixed(3)})`);
        g.addColorStop(1.0, 'rgba(48, 70, 104, 0)');
        srCtx.fillStyle = g;
        srCtx.beginPath();
        srCtx.arc(rx, ry + yOff, 11, 0, Math.PI * 2);
        srCtx.fill();
      }
    }
    const spurRutTex = tracker.tex(new THREE.CanvasTexture(spurRutCanvas));
    if ('SRGBColorSpace' in THREE) spurRutTex.colorSpace = THREE.SRGBColorSpace;
    spurRutTex.needsUpdate = true;
    const spurGeo = tracker.geo(new THREE.PlaneGeometry(6.8, 1.55, 20, 6));
    spurGeo.rotateX(-Math.PI * 0.5);
    const spPos = spurGeo.attributes.position;
    for (let i = 0; i < spPos.count; i++) {
      const lx = spPos.getX(i);
      const lz = spPos.getZ(i);
      spPos.setY(i, sampleGroundY(5.6 + lx, 1.45 + lz) + 0.015);
    }
    spPos.needsUpdate = true;
    spurGeo.computeVertexNormals();
    const spurMesh = new THREE.Mesh(
      spurGeo,
      tracker.mat(new THREE.MeshStandardMaterial({
        map: spurRutTex,
        transparent: true,
        opacity: 0.86,
        roughness: 0.90,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }))
    );
    spurMesh.position.set(5.6, 0, 1.45);
    spurMesh.rotation.y = 0.24;
    group.add(spurMesh);
  }

  /* ==========================================================================
   * 【四】黑冰水洼边沿互动视觉点缀（-0.85, 1.65）+ R6 次级微细节（零肥皂蛋零鲨鱼鳍）
   * ========================================================================== */
  const puddleFxGroup = new THREE.Group();
  puddleFxGroup.position.set(-0.85, sampleGroundY(-0.85, 1.65) + 0.032, 1.65);
  const iceBurstRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffb454,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceBurstRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.68, 0.86, 28)), iceBurstRingMat);
  iceBurstRing.rotation.x = -Math.PI * 0.5;
  const iceBurstBlueMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceBurstBlue = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.42, 0.54, 24)), iceBurstBlueMat);
  iceBurstBlue.rotation.x = -Math.PI * 0.5;

  // P0-5：平贴水洼冰岸的薄霜结冰冰膜片（彻底删除凸起鲨鱼鳍圆锥）
  const rimePatchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.32,
    metalness: 0.04,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));
  [
    [-1.46, 0.005, 0.36, 0.32, 0.16, 0.42],
    [-1.18, 0.005, 0.56, 0.26, 0.14, -0.35],
    [1.38, 0.005, -0.32, 0.30, 0.15, 0.65],
  ].forEach(([sx, sy, sz, rx, rz, ry]) => {
    const patch = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1, 14)), rimePatchMat);
    patch.rotation.set(-Math.PI * 0.5, 0, ry);
    patch.scale.set(rx, rz, 1);
    patch.position.set(sx, sy, sz);
    puddleFxGroup.add(patch);
  });
  const wetScrap = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.24, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: escapeMapTex, color: 0xb8c4d8, roughness: 0.42, side: THREE.DoubleSide }))
  );
  wetScrap.rotation.set(-Math.PI * 0.5, 0.48, 0);
  wetScrap.position.set(-0.92, 0.008, 0.62);
  puddleFxGroup.add(iceBurstRing, iceBurstBlue, wetScrap);
  group.add(puddleFxGroup);

  // P0-3 + P0-4 #5：彻底移除浮空 papers 散片与均匀黑豆 pebbles！改用 4 片逐片精确贴地 (y = groundY + 0.008) 的焦边羊皮纸残页 + 接触阴影
  const looseParchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: escapeMapTex,
    color: 0xd8cdb6,
    roughness: 0.88,
    side: THREE.DoubleSide,
  }));
  const loosePapers = [
    { x: -6.15, z: -1.18, w: 0.24, d: 0.18, ry: 0.82, seed: 11.2 },
    { x: -4.26, z: -1.86, w: 0.22, d: 0.16, ry: -0.45, seed: 19.6 },
    { x: 2.38, z: 1.62, w: 0.25, d: 0.19, ry: 0.34, seed: 27.3 },
    { x: 3.18, z: 1.88, w: 0.21, d: 0.16, ry: -0.92, seed: 35.8 },
  ];
  loosePapers.forEach((lp) => {
    const gy = sampleGroundY(lp.x, lp.z);
    const pg = new THREE.Group();
    pg.position.set(lp.x, gy, lp.z);
    pg.rotation.y = lp.ry;
    const pSh = H.createContactShadowDecal(tracker, { w: lp.w * 1.16, d: lp.d * 1.16, opacity: 0.30, y: 0.004, shape: 'rect' });
    const pMesh = new THREE.Mesh(tracker.geo(createCurledLetterGeo(THREE, lp.w, lp.d, 0.011, lp.seed)), looseParchmentMat);
    pMesh.position.y = 0.008;
    pg.add(pSh, pMesh);
    group.add(pg);
  });

  // P0-5：贴合地形的低矮哑光风蚀雪脊（完全避开全部 4 处黑冰水洼与希尔维亚正面视线）
  const snowDriftRidges = [
    { x: -10.8, z: -2.55, w: 6.2, d: 1.55, h: 0.14, ry: 0.06, seed: 601 },
    { x: -14.2, z: 2.85, w: 5.4, d: 1.45, h: 0.13, ry: -0.05, seed: 602 },
    { x: 9.8, z: 2.65, w: 7.4, d: 1.55, h: 0.14, ry: 0.04, seed: 603 },
    { x: 14.6, z: -2.45, w: 6.4, d: 1.50, h: 0.13, ry: -0.06, seed: 604 },
  ];
  for (let i = 0; i < snowDriftRidges.length; i++) {
    const dr = snowDriftRidges[i];
    const drift = new THREE.Mesh(
      tracker.geo(createWindDriftSnowGeo(THREE, dr.w, dr.d, dr.h, dr.seed, dr.x, dr.z)),
      snowMat
    );
    drift.position.set(dr.x, sampleGroundY(dr.x, dr.z), dr.z);
    drift.rotation.y = dr.ry;
    drift.receiveShadow = true;
    group.add(drift);
  }

  // P0-4 #6：稀疏贴地断松枝（彻底避开木桩周边 [-12.5, -7.2]、破马车残轮上方雪地与主角正面通道，零孤立细木条！）
  const twigCoords = [
    [-16.2, -1.95], [-15.1, 2.55], [-13.4, 2.72],
    [6.8, 2.45], [8.9, -2.12],
    [11.4, 2.52], [13.2, -2.02], [15.4, 2.48], [16.8, -1.98],
  ];
  const twigGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.026, 0.62, 5));
  twigGeo.rotateZ(Math.PI * 0.5);
  const twigInst = new THREE.InstancedMesh(twigGeo, darkBarkMat, twigCoords.length);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < twigCoords.length; i++) {
    const [tx, tz] = twigCoords[i];
    tmpDummy.position.set(tx, sampleGroundY(tx, tz) + 0.014, tz);
    tmpDummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const sc = 0.72 + rng() * 0.52;
    tmpDummy.scale.set(sc, sc, sc);
    tmpDummy.updateMatrix();
    twigInst.setMatrixAt(i, tmpDummy.matrix);
  }
  twigInst.instanceMatrix.needsUpdate = true;
  group.add(twigInst);

  // R6 道具旁低矮覆雪冷杉灌丛点缀（与倒伏枯松干、北境界碑及断轮树桩保持 >= 0.72m 清晰净距，零穿模！）
  [
    [-7.55, -2.25, 1.24, 0.80, 701],
    [-10.25, -2.72, 1.22, 0.76, 702],
    [4.95, 2.82, 1.24, 0.78, 703],
  ].forEach(([bx, bz, bw, bh, sd]) => {
    const b = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: bw,
      height: bh,
      depth: bw * 0.8,
      layers: 5,
      swayAmp: 0.05,
      seed: sd,
      withShadow: true,
    });
    b.position.set(bx, sampleGroundY(bx, bz) - 0.04, bz);
    group.add(b);
    foliageItems.push(b);
  });

  /* ==========================================================================
   * 【五】R8 3 处克制催泪的原著转折点 [E] 微交互（与既有出口/交互严格零重叠）
   *   1. escape_satchel_clasp       @ (-5.55, -1.05) r=1.45
   *   2. northern_milestone_stele   @ (-3.95,  1.68) r=1.35
   *   3. black_ice_fire_reflection  @ (-0.92,  1.98) r=1.32
   * ========================================================================== */
  const fxState = {
    satchelTimer: 0,
    satchelIdx: 0,
    mileTimer: 0,
    mileIdx: 0,
    iceTimer: 0,
    iceIdx: 0,
  };

  const satchelLines = [
    '半埋在积雪里的皮行囊没来得及系紧，敞开的夹层滚出几册捆得匆忙的领地契据。旁边落着一枚磨亮的维斯特利亚银扣，扣背还沾着一点没来得及擦净的炉灰。',
    '倒在雪里的黄铜风灯只剩一点将熄未熄的灯芯。大概是有人匆忙换马时绊到了树根，连捡起斗篷扣的半息工夫都没敢耽搁。',
    '折开一角的羊皮地图上，通往北境官道的驿站被炭笔急急圈了两道。火漆压得歪斜，却把每一处能避开大路追骑的岔口都标了出来。',
  ];

  const milestoneLines = [
    '指尖扫去石槽里的冻雪，「维斯特利亚公爵领 · 往北境官道」的刻字在远火微光里显出轮廓。往常坐马车出远门时，这块界碑总是在打盹间一晃而过。',
    '碑顶结了一排细长冰凌，在夜风里被远处火光映得发红。跨过这条界线，身后便不再是能安心喝茶看书的领地，而是一路向北的漫长冬途。',
    '倾斜的铁艺灯柱在暴雪里咯吱作响，灯罩结着薄霜却仍稳稳亮着微光。希尔维亚把领口拢紧了些：「至少风雪还没把北上的路彻底封死。」',
  ];

  const blackIceLines = [
    '车辙碾出的浅洼结了半层薄黑冰，冰下残水里同时映着两片天——左侧是吞没公爵府西翼的赤红火云，右侧却悬着一轮冷得发白的圆月。',
    '一枚飘落的余烬坠在黑冰边缘，「嗤」地化开一小圈水汽便熄了。冰面微微颤动，把火光与雪影揉成细碎的橘蓝波纹。',
    '水洼映出她被冷风吹乱的银发。希尔维亚站起身，没有再多看那片摇晃的红光：「等走过这个冬天，总会有重新安稳下来的一天。」',
  ];

  // P1-4：隐藏所有悬浮 Octahedron 菱形宝石并近距离淡入地面环（待机零黄色调试光环！）
  function addInteractMarker(x, z, color, fadeOuter = 1.92, fadeInner = 1.05, maxOpacity = 0.24) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false, opacity: 0 });
    m.group.position.set(x, sampleGroundY(x, z) + 0.02, z);
    let ringMesh = null;
    m.group.traverse((ch) => {
      if (!ch || !ch.isMesh) return;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
      } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ringMesh = ch;
        ch.material.uniforms.uOpacity.value = 0;
        ch.visible = false;
      }
    });
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMesh, mx: x, mz: z, fadeOuter, fadeInner, maxOpacity });
  }
  // escape_satchel_clasp 距初始点(-4.2, 0.8)约 2.29m，设定 fadeOuter = 1.92 确保待机 100% 隐藏零黄环
  addInteractMarker(-5.55, -1.05, 0xfbbf24, 1.92, 1.05, 0.24);
  addInteractMarker(-11.75, -1.55, 0x93c5fd, 2.25, 1.20, 0.24);
  addInteractMarker(-0.92, 1.98, 0x7dd3fc, 2.20, 1.15, 0.24);

  const interactables = [
    {
      id: 'escape_satchel_clasp',
      label: '雪中遗落的银扣与皮行囊',
      prompt: '按 [E] 拾看雪中银质斗篷扣与散落行囊',
      x: -5.55,
      z: -1.05,
      radius: 1.45,
      onInteract(api) {
        fxState.satchelTimer = 4.2;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          scheduleEvent(0.24, () => api.playSfx('chime'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffb454, intensity: 4.0, x: -5.75, y: 1.3, z: -1.68 });
        }
        const msg = satchelLines[fxState.satchelIdx % satchelLines.length];
        fxState.satchelIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
    {
      id: 'northern_milestone_stele',
      label: '映着远火的北境里程界碑',
      prompt: '按 [E] 拂去界碑积雪 · 辨认刻铭与路标',
      x: -11.75,
      z: -1.55,
      radius: 1.45,
      onInteract(api) {
        fxState.mileTimer = 4.4;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('step');
          scheduleEvent(0.22, () => api.playSfx('wind'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: MILE_X, y: 1.7, z: MILE_Z });
        }
        const msg = milestoneLines[fxState.mileIdx % milestoneLines.length];
        fxState.mileIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
    {
      id: 'black_ice_fire_reflection',
      label: '半冻黑冰水洼中的火光倒影',
      prompt: '按 [E] 俯看半冻黑冰水洼 · 映照火光与月影',
      x: -0.92,
      z: 1.98,
      radius: 1.32,
      onInteract(api) {
        fxState.iceTimer = 3.8;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          scheduleEvent(0.20, () => api.playSfx('fire'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xff8c38, intensity: 4.2, x: -0.85, y: 0.9, z: 1.65 });
        }
        const msg = blackIceLines[fxState.iceIdx % blackIceLines.length];
        fxState.iceIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧实时动画与资源回收（零每帧 GC）
   * ========================================================================== */
  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = Math.max(0.25, typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72);
    const night = THREE.MathUtils.clamp(safeEnv.nightFactor ?? 0.85, 0, 1);
    const dusk = THREE.MathUtils.clamp(safeEnv.duskFactor || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 1. 驱动延迟音效事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互视觉脉冲衰减
    let satchelBoost = 0;
    if (fxState.satchelTimer > 0) {
      fxState.satchelTimer = Math.max(0, fxState.satchelTimer - safeDt);
      satchelBoost = Math.sin((1 - fxState.satchelTimer / 4.2) * Math.PI);
    }
    let mileBoost = 0;
    if (fxState.mileTimer > 0) {
      fxState.mileTimer = Math.max(0, fxState.mileTimer - safeDt);
      mileBoost = Math.sin((1 - fxState.mileTimer / 4.4) * Math.PI);
    }
    if (fxState.iceTimer > 0) {
      fxState.iceTimer = Math.max(0, fxState.iceTimer - safeDt);
      const p = 1 - fxState.iceTimer / 3.8;
      const envFade = Math.sin(p * Math.PI);
      iceBurstRingMat.opacity = envFade * 0.62;
      iceBurstRing.scale.setScalar(0.65 + p * 1.15);
      iceBurstBlueMat.opacity = envFade * 0.56;
      iceBurstBlue.scale.setScalar(0.55 + p * 1.35);
    } else {
      iceBurstRingMat.opacity = 0;
      iceBurstBlueMat.opacity = 0;
    }

    // 3. 倒地黄铜风灯残焰颤动（严控玻璃 emissiveIntensity <= 0.86 防过曝）+ 维斯特利亚银扣微闪
    const wickJitter = 0.80 + 0.12 * Math.sin(elapsed * 12.6) + 0.08 * Math.cos(elapsed * 21.3);
    const warmBase = 0.56 + night * 0.28 + dusk * 0.12 + satchelBoost * 0.20;
    tlGlassMat.emissiveIntensity = Math.min(0.86, 0.74 * warmBase * wickJitter);
    tlFlame.scale.set(0.9 + 0.14 * Math.sin(elapsed * 15.0), (0.78 + 0.28 * wickJitter) * (1 + satchelBoost * 0.34), 0.9);
    tlFlameMat.opacity = Math.min(0.88, 0.76 * wickJitter + satchelBoost * 0.12);
    if (tippedGlowMat) {
      tippedGlowMat.opacity = Math.min(0.26, (0.14 + night * 0.08 + satchelBoost * 0.08) * wickJitter);
    }
    silverMat.emissiveIntensity = 0.20 + 0.12 * Math.sin(elapsed * 2.9) + satchelBoost * 0.55;
    royalEnamelMat.emissiveIntensity = 0.36 + 0.16 * Math.cos(elapsed * 2.4) + satchelBoost * 0.62;

    // 4. 倾斜守夜灯柱随暴雪微晃 + 柔和暖晕呼吸（控曝）
    for (let i = 0; i < watchLanterns.length; i++) {
      const wl = watchLanterns[i];
      const boost = wl.tag === 'mile' ? mileBoost : 0;
      wl.post.setForcedOn(boost > 0.12);
      wl.post.update(elapsed, safeEnv);
      wl.post.rotation.z = wl.baseTiltZ + Math.sin(elapsed * (2.2 + wind * 1.8) + wl.phase) * (0.012 + wind * 0.016);
      if (wl.poolMat) {
        const br = 0.86 + 0.14 * Math.sin(elapsed * 5.8 + wl.phase);
        wl.poolMat.opacity = Math.min(0.26, (0.13 + night * 0.09 + dusk * 0.05 + boost * 0.10) * br);
      }
    }

    // 5. 账簿铜书签微动、覆雪灌丛与散落纸页风拂、交互地标近距离渐显（待机零黄环，默认出生点同步 (-3.6, 0.75)）
    deedBooks.update(elapsed);
    for (let i = 0; i < foliageItems.length; i++) foliageItems[i].update(elapsed, safeEnv);
    for (let i = 0; i < scatterClusters.length; i++) scatterClusters[i].update(elapsed, safeEnv);
    const pX = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -3.6;
    const pZ = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.75;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(pX - im.mx, pZ - im.mz);
      if (dist >= im.fadeOuter) {
        if (im.ringMesh) {
          im.ringMesh.visible = false;
          im.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        im.marker.update(elapsed);
        const fade = THREE.MathUtils.smoothstep(im.fadeOuter - dist, 0, im.fadeOuter - im.fadeInner);
        if (im.ringMesh) {
          im.ringMesh.visible = fade > 0.01;
          im.ringMesh.material.uniforms.uOpacity.value = im.maxOpacity * fade;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    watchLanterns.length = 0;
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
