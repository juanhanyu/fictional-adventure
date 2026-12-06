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

/** 安全无缝 3x3 Sobel 切线空间法线生成器（含 headless mock Canvas 防护，登记 tracker） */
function createSobelNormalTex(THREE, tracker, heightCanvas, strength = 3.2, rx = 1, ry = 1) {
  if (!heightCanvas || !heightCanvas.width || !heightCanvas.height) return null;
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const sctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx || typeof sctx.getImageData !== 'function') return null;
  let src;
  try {
    const imgData = sctx.getImageData(0, 0, w, h);
    src = imgData && imgData.data;
  } catch (_) {
    return null;
  }
  if (!src || src.length < w * h * 4) return null;
  const out = makeCanvas(w, h);
  if (!out) return null;
  const octx = out.getContext('2d');
  if (!octx || typeof octx.createImageData !== 'function' || typeof octx.putImageData !== 'function') return null;

  const n = w * h;
  const hf = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    hf[i] = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
  }
  const img = octx.createImageData(w, h);
  const dst = img.data;
  const s = Number.isFinite(strength) ? Math.max(0.2, Math.min(8.0, strength)) : 3.2;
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
      const len = Math.hypot(nx, ny, nz);
      const inv = len > 1e-6 ? 1.0 / len : 1.0;
      const p = (y0 + x) * 4;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  const tex = tracker.tex(new THREE.CanvasTexture(out));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** 1. 自定义极北永夜月辉雪瓷冰原漫反射 + 同源 Sobel 法线 + 高反差粗糙度纹理（压暗惨白漫反射，强化风蚀雪浪/嵌入式古岩砾与冰脉凹凸） */
function createBasinFloorTextures(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rc = makeCanvas(sz, sz);
  const rctx = rc.getContext('2d');
  const hc = makeCanvas(sz, sz);
  const hctx = hc.getContext('2d');
  const rng = makeSeededRandom(90931);

  // 极北永夜月辉冷蓝雪原底色（告别惨白过曝，保持清透冰蓝雪质感）
  const bg = ctx.createLinearGradient(0, 0, sz, sz);
  bg.addColorStop(0, '#6e8ab0');
  bg.addColorStop(0.5, '#829fc2');
  bg.addColorStop(1, '#647fa4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 粗糙度底图：细雪哑光柔缎感 + 中灰高度基准面
  rctx.fillStyle = '#dcdcdc';
  rctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, sz, sz);

  // 风雪半掩的古战场嵌入式寒岩石板（深嵌砂浆沟 + 单板冷暖明暗微差 + 双阶倒角高差 + 0.68..0.90 哑光石面）
  for (let i = 0; i < 64; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rw = 18 + rng() * 36;
    const rh = 12 + rng() * 23;
    const rot = (rng() - 0.5) * 0.68;
    const shade = Math.round(74 + (rng() - 0.46) * 50); // 50..124 丰富单板明暗微差且防惨白
    const warmShift = Math.round((rng() - 0.5) * 14);
    const coolShift = Math.round(16 + rng() * 22);
    const blkRough = Math.round(174 + rng() * 56); // 0.68..0.90 哑光玄岩主面
    const rimRough = Math.min(240, blkRough + 18);
    const blkH = Math.round(140 + (rng() - 0.45) * 46);
    const bevelH = Math.max(72, blkH - 38);

    for (const ox of [-sz, 0, sz]) {
      for (const oy of [-sz, 0, sz]) {
        const wx = px + ox;
        const wy = py + oy;
        if (wx < -60 || wx > sz + 60 || wy < -60 || wy > sz + 60) continue;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(rot);
        ctx.fillStyle = 'rgba(11,20,38,0.68)';
        ctx.fillRect(-rw * 0.5 - 3.2, -rh * 0.5 - 3.2, rw + 6.4, rh + 6.4);
        const rCol = Math.max(44, Math.min(168, shade + warmShift));
        const gCol = Math.max(54, Math.min(176, shade + Math.round(coolShift * 0.48)));
        const bCol = Math.max(66, Math.min(198, shade + coolShift));
        ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, 0.78)`;
        ctx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
        ctx.fillStyle = (i & 1) ? 'rgba(196,224,248,0.14)' : 'rgba(12,24,46,0.18)';
        ctx.fillRect(-rw * 0.34, -rh * 0.28, rw * 0.54, rh * 0.44);
        ctx.fillStyle = 'rgba(204,228,250,0.24)';
        ctx.fillRect(-rw * 0.5, -rh * 0.5, rw, 2.2);
        ctx.fillStyle = 'rgba(8,16,32,0.46)';
        ctx.fillRect(-rw * 0.5, rh * 0.5 - 2.6, rw, 2.6);
        ctx.restore();

        hctx.save();
        hctx.translate(wx, wy);
        hctx.rotate(rot);
        hctx.fillStyle = '#181818';
        hctx.fillRect(-rw * 0.5 - 3.2, -rh * 0.5 - 3.2, rw + 6.4, rh + 6.4);
        hctx.fillStyle = `rgb(${bevelH},${bevelH},${bevelH})`;
        hctx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
        hctx.fillStyle = `rgb(${blkH},${blkH},${blkH})`;
        hctx.fillRect(-rw * 0.5 + 2.5, -rh * 0.5 + 2.5, Math.max(3, rw - 5), Math.max(3, rh - 5));
        hctx.restore();

        rctx.save();
        rctx.translate(wx, wy);
        rctx.rotate(rot);
        rctx.fillStyle = 'rgb(246,246,246)';
        rctx.fillRect(-rw * 0.5 - 3.2, -rh * 0.5 - 3.2, rw + 6.4, rh + 6.4);
        rctx.fillStyle = `rgb(${rimRough},${rimRough},${rimRough})`;
        rctx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
        rctx.fillStyle = `rgb(${blkRough},${blkRough},${blkRough})`;
        rctx.fillRect(-rw * 0.5 + 3, -rh * 0.5 + 3, Math.max(3, rw - 6), Math.max(3, rh - 6));
        if (i % 3 === 0) {
          rctx.fillStyle = 'rgb(48,48,48)';
          rctx.fillRect(-rw * 0.5, -rh * 0.5, rw * 0.64, 2.4);
        }
        rctx.restore();
      }
    }
  }

  // 风蚀雪丘波纹（Sastrugi 雪浪，柔和深蓝影谷与克制冷银雪脊，同步写入高度场形成真实斜光起伏）
  for (let i = 0; i < 44; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rx = 36 + rng() * 104;
    const ry = 14 + rng() * 34;
    const ang = -0.22 + (rng() - 0.5) * 0.42;
    const isIcePatch = rng() > 0.58;
    const g = ctx.createRadialGradient(px, py, 3, px, py, rx);
    if (isIcePatch) {
      g.addColorStop(0, 'rgba(54,96,146,0.52)');
      g.addColorStop(0.58, 'rgba(80,118,166,0.26)');
      g.addColorStop(1, 'rgba(98,132,172,0)');
    } else {
      g.addColorStop(0, 'rgba(176,204,232,0.36)');
      g.addColorStop(0.62, 'rgba(140,170,206,0.20)');
      g.addColorStop(1, 'rgba(112,142,180,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, ang, 0, Math.PI * 2);
    ctx.fill();

    // 高度场：雪脊微隆，暗蓝冰槽微凹
    const hg = hctx.createRadialGradient(px, py, 3, px, py, rx * 0.9);
    hg.addColorStop(0, isIcePatch ? 'rgba(48,48,48,0.72)' : 'rgba(206,206,206,0.62)');
    hg.addColorStop(1, 'rgba(128,128,128,0)');
    hctx.fillStyle = hg;
    hctx.beginPath();
    hctx.ellipse(px, py, rx * 0.9, ry * 0.9, ang, 0, Math.PI * 2);
    hctx.fill();

    // 冰脉露头低粗糙度（锐利冰镜微光 ~0.18..0.26），松雪高哑光（~0.92）
    const rg = rctx.createRadialGradient(px, py, 3, px, py, rx * 0.85);
    rg.addColorStop(0, isIcePatch ? 'rgba(48,48,48,0.88)' : 'rgba(238,238,238,0.82)');
    rg.addColorStop(1, 'rgba(196,196,196,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.ellipse(px, py, rx * 0.85, ry * 0.85, ang, 0, Math.PI * 2);
    rctx.fill();
  }

  // 柔和深蓝冰川阴影风痕带（增强永夜雪地微地形纵深与风蚀凹沟法线）
  for (let i = 0; i < 22; i++) {
    const sy = rng() * sz;
    const sx = rng() * sz;
    const len = 85 + rng() * 165;
    const cpY = sy - 10 + rng() * 20;
    const lw = 4 + rng() * 8;
    const grad = ctx.createLinearGradient(sx, sy, sx + len, sy + 18);
    grad.addColorStop(0, 'rgba(42,68,106,0)');
    grad.addColorStop(0.5, 'rgba(42,68,106,0.36)');
    grad.addColorStop(1, 'rgba(42,68,106,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + len * 0.5, cpY, sx + len, sy + 6);
    ctx.stroke();

    hctx.strokeStyle = 'rgba(44,44,44,0.48)';
    hctx.lineWidth = lw + 2;
    hctx.beginPath();
    hctx.moveTo(sx, sy);
    hctx.quadraticCurveTo(sx + len * 0.5, cpY, sx + len, sy + 6);
    hctx.stroke();
  }

  // 幽蓝冰川晶矿脉与锐利镜面霜脉网络（同步压深高度沟 + 0.16..0.24 高光反差霜脉 vs 0.68..0.90 哑光玄岩）
  for (let i = 0; i < 36; i++) {
    let x = rng() * sz;
    let y = rng() * sz;
    const pts = [[x, y]];
    for (let s = 0; s < 6; s++) {
      x += (rng() - 0.5) * 72;
      y += (rng() - 0.5) * 64;
      pts.push([x, y]);
    }
    const traceVein = (c2d, dx = 0, dy = 0) => {
      c2d.beginPath();
      pts.forEach(([px, py], pi) => (pi === 0 ? c2d.moveTo(px + dx, py + dy) : c2d.lineTo(px + dx, py + dy)));
      c2d.stroke();
    };
    ctx.strokeStyle = 'rgba(28,68,128,0.52)';
    ctx.lineWidth = 3.2 + rng() * 2.0;
    traceVein(ctx);
    ctx.strokeStyle = 'rgba(182,224,252,0.56)';
    ctx.lineWidth = 1.0 + rng() * 0.55;
    traceVein(ctx, 0.8, -0.7);

    hctx.strokeStyle = 'rgba(16,16,16,0.84)';
    hctx.lineWidth = 3.8;
    traceVein(hctx);
    hctx.strokeStyle = 'rgba(214,214,214,0.42)';
    hctx.lineWidth = 1.2;
    traceVein(hctx, 1.4, -1.1);

    rctx.strokeStyle = i % 2 === 0 ? 'rgba(40,40,40,0.90)' : 'rgba(60,60,60,0.84)';
    rctx.lineWidth = 4.4;
    traceVein(rctx);
  }

  // 细腻霜晶与冻岩微颗粒（同步写入高度场与粗糙度提升微凹凸颗粒感）
  for (let i = 0; i < 760; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    const r = 0.8 + rng() * 1.9;
    const hi = rng() > 0.44;
    ctx.fillStyle = hi ? 'rgba(198,226,248,0.28)' : 'rgba(46,74,114,0.32)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    hctx.fillStyle = hi ? 'rgba(220,220,220,0.42)' : 'rgba(46,46,46,0.48)';
    hctx.fillRect(sx, sy, r * 1.4, r * 1.4);
    rctx.fillStyle = hi ? 'rgba(226,226,226,0.30)' : 'rgba(176,176,176,0.28)';
    rctx.fillRect(sx, sy, r * 1.4, r * 1.4);
  }

  const map = tracker.tex(new THREE.CanvasTexture(c));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 3.6);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const normalMap = createSobelNormalTex(THREE, tracker, hc, 3.85, 6, 3.6);

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rc));
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 3.6);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, normalMap, roughnessMap };
}

/** 1b. 极北安魂遗迹手凿石坛/残垣砖石 PBR 三通道纹理（单砖随机明暗 + 深缝微凹凸颗粒，适配 ExtrudeGeometry 米制 UV，严防烧白） */
function createRequiemStoneTextures(THREE, tracker, rx = 0.85, ry = 0.85) {
  const sz = 512;
  const diffC = makeCanvas(sz, sz);
  const roughC = makeCanvas(sz, sz);
  const heightC = makeCanvas(sz, sz);
  if (!diffC || !roughC || !heightC) return { map: null, normalMap: null, roughnessMap: null };
  const dCtx = diffC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  if (!dCtx || !rCtx || !hCtx) return { map: null, normalMap: null, roughnessMap: null };
  const rng = makeSeededRandom(95137);

  // 深嵌寒影砂浆深缝底色 + 深凹高度槽 + 高哑光石缝粗糙度 (0.97)
  dCtx.fillStyle = '#111a2a';
  dCtx.fillRect(0, 0, sz, sz);
  hCtx.fillStyle = '#101010';
  hCtx.fillRect(0, 0, sz, sz);
  rCtx.fillStyle = 'rgb(248,248,248)';
  rCtx.fillRect(0, 0, sz, sz);

  const rows = 5;
  const rowH = sz / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rowH);
    const bhFull = Math.round(rowH);
    let x = -(r % 2) * 58 - Math.floor(rng() * 16);
    while (x < sz) {
      const bw = 92 + Math.floor(rng() * 66);
      const gap = 5.5;
      const bx = x + gap;
      const by = y0 + gap;
      const w = bw - gap * 2;
      const h = bhFull - gap * 2;

      // 强烈单砖随机明暗与极北冷暖玄岩微差（严控像素上限 <= 204 杜绝永夜/破晓下烧白）
      const lum = 120 + Math.round((rng() - 0.5) * 62); // 89..151
      const blueTint = Math.round(10 + (rng() - 0.35) * 24);
      const warmTint = Math.round((rng() - 0.5) * 18);
      const rC = Math.max(58, Math.min(192, lum + warmTint));
      const gC = Math.max(66, Math.min(198, lum + Math.round(blueTint * 0.45)));
      const bC = Math.max(78, Math.min(206, lum + blueTint + 10));

      const grad = dCtx.createLinearGradient(bx, by, bx + w * 0.25, by + h);
      grad.addColorStop(0.0, `rgb(${Math.min(202, rC + 14)}, ${Math.min(206, gC + 14)}, ${Math.min(212, bC + 14)})`);
      grad.addColorStop(0.55, `rgb(${rC}, ${gC}, ${bC})`);
      grad.addColorStop(1.0, `rgb(${Math.max(38, rC - 26)}, ${Math.max(44, gC - 24)}, ${Math.max(54, bC - 20)})`);
      dCtx.fillStyle = grad;
      dCtx.fillRect(bx, by, w, h);

      // 单砖高度差异 + 双阶倒角边缘落差
      const blockH = Math.round(154 + (rng() - 0.5) * 54);
      hCtx.fillStyle = `rgb(${Math.max(68, blockH - 48)}, ${Math.max(68, blockH - 48)}, ${Math.max(68, blockH - 48)})`;
      hCtx.fillRect(bx, by, w, h);
      hCtx.fillStyle = `rgb(${blockH}, ${blockH}, ${blockH})`;
      hCtx.fillRect(bx + 3.5, by + 3.5, Math.max(4, w - 7), Math.max(4, h - 7));

      // 单砖粗糙度分层（哑光玄岩主面 0.68..0.90 vs 粗凿边缘 0.86..0.95）
      const blockRough = Math.round(174 + rng() * 54);
      const edgeRough = Math.min(244, blockRough + 20);
      rCtx.fillStyle = `rgb(${edgeRough},${edgeRough},${edgeRough})`;
      rCtx.fillRect(bx, by, w, h);
      rCtx.fillStyle = `rgb(${blockRough},${blockRough},${blockRough})`;
      rCtx.fillRect(bx + 6, by + 5, Math.max(4, w - 12), Math.max(4, h - 10));

      // 手凿粗砺凹坑、矿物晶斑与风化砂粒微凹凸
      for (let k = 0; k < 24; k++) {
        const sx = bx + 4 + rng() * Math.max(2, w - 14);
        const sy = by + 4 + rng() * Math.max(2, h - 12);
        const sw = 4 + rng() * 18;
        const sh = 2 + rng() * 5.5;
        const hi = k % 3 === 0;
        dCtx.fillStyle = hi ? 'rgba(214,230,246,0.16)' : 'rgba(10,18,32,0.28)';
        dCtx.fillRect(sx, sy, sw, sh);
        const hp = hi ? Math.min(242, blockH + 32) : Math.max(46, blockH - 48);
        hCtx.fillStyle = `rgb(${hp},${hp},${hp})`;
        hCtx.fillRect(sx, sy, sw, sh);
        const rp = hi ? Math.max(156, blockRough - 18) : Math.min(246, blockRough + 20);
        rCtx.fillStyle = `rgb(${rp},${rp},${rp})`;
        rCtx.fillRect(sx, sy, sw, sh);
      }
      for (let g = 0; g < 32; g++) {
        const gx = bx + 2 + rng() * Math.max(2, w - 4);
        const gy = by + 2 + rng() * Math.max(2, h - 4);
        const gs = 1.4 + rng() * 2.6;
        const hi = g % 2 === 0;
        dCtx.fillStyle = hi ? 'rgba(210,226,244,0.15)' : 'rgba(10,18,30,0.26)';
        dCtx.fillRect(gx, gy, gs, gs);
        const hg = hi ? Math.min(242, blockH + 28) : Math.max(44, blockH - 40);
        hCtx.fillStyle = `rgb(${hg},${hg},${hg})`;
        hCtx.fillRect(gx, gy, gs, gs);
      }

      // 冻裂微纹 + 锐利凝霜反光脉
      if (rng() < 0.56) {
        let fx = bx + 10 + rng() * Math.max(2, w - 20);
        let fy = by + 4 + rng() * Math.max(2, h * 0.45);
        const pts = [[fx, fy]];
        for (let seg = 0; seg < 3; seg++) {
          fx += (rng() - 0.5) * 20;
          fy += 6 + rng() * 14;
          pts.push([fx, fy]);
        }
        const drawVein = (c2d) => {
          c2d.beginPath();
          for (let s = 0; s < pts.length; s++) {
            if (s === 0) c2d.moveTo(pts[s][0], pts[s][1]);
            else c2d.lineTo(pts[s][0], pts[s][1]);
          }
          c2d.stroke();
        };
        dCtx.strokeStyle = 'rgba(10,18,32,0.56)';
        dCtx.lineWidth = 1.4;
        drawVein(dCtx);
        dCtx.strokeStyle = 'rgba(186,228,255,0.48)';
        dCtx.lineWidth = 0.85;
        drawVein(dCtx);
        hCtx.strokeStyle = 'rgba(18,18,18,0.84)';
        hCtx.lineWidth = 1.9;
        drawVein(hCtx);
        rCtx.strokeStyle = 'rgba(50,50,50,0.84)';
        rCtx.lineWidth = 2.2;
        drawVein(rCtx);
      }

      // 上沿微倒角受光棱 + 下沿与右沿深缝压暗
      dCtx.fillStyle = 'rgba(218,236,250,0.24)';
      dCtx.fillRect(bx + 1, by + 1, w - 2, 3);
      dCtx.fillRect(bx + 1, by + 1, 2, h - 2);
      dCtx.fillStyle = 'rgba(6,12,22,0.64)';
      dCtx.fillRect(bx + 1, by + h - 4, w - 2, 4);
      dCtx.fillRect(bx + w - 4, by + 1, 4, h - 2);

      // 偶发缝角锐利冰霜反光脉（0.18..0.28 低粗糙度薄霜微光，与 0.68..0.90 岩面形成强对比）
      if (rng() < 0.34) {
        const fg = dCtx.createRadialGradient(bx + 5, by + 4, 1, bx + 5, by + 4, 16);
        fg.addColorStop(0, 'rgba(196,226,250,0.34)');
        fg.addColorStop(1, 'rgba(196,226,250,0)');
        dCtx.fillStyle = fg;
        dCtx.fillRect(bx - 10, by - 10, 32, 26);
        rCtx.fillStyle = 'rgba(52,52,52,0.74)';
        rCtx.fillRect(bx, by, 18, 6);
      }
      x += bw;
    }
  }

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const normalMap = createSobelNormalTex(THREE, tracker, heightC, 4.5, rx, ry);

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(roughC));
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

/** 1c. 风化雪瓷雕石 PBR 三通道纹理（供二阶石阶、柱基、冠檐与石碑雕框，杜绝塑料死白） */
function createCarvedFrostMarbleTextures(THREE, tracker, rx = 0.85, ry = 0.85) {
  const sz = 512;
  const diffC = makeCanvas(sz, sz);
  const roughC = makeCanvas(sz, sz);
  const heightC = makeCanvas(sz, sz);
  if (!diffC || !roughC || !heightC) return { map: null, normalMap: null, roughnessMap: null };
  const dCtx = diffC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  if (!dCtx || !rCtx || !hCtx) return { map: null, normalMap: null, roughnessMap: null };
  const rng = makeSeededRandom(97421);

  dCtx.fillStyle = '#2b394e';
  dCtx.fillRect(0, 0, sz, sz);
  hCtx.fillStyle = '#2c2c2c';
  hCtx.fillRect(0, 0, sz, sz);
  rCtx.fillStyle = 'rgb(242,242,242)';
  rCtx.fillRect(0, 0, sz, sz);

  const rows = 4;
  const rowH = sz / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rowH);
    const bhFull = Math.round(rowH);
    let x = -(r % 2) * 72;
    while (x < sz) {
      const bw = 124 + Math.floor(rng() * 76);
      const gap = 3;
      const bx = x + gap;
      const by = y0 + gap;
      const w = bw - gap * 2;
      const h = bhFull - gap * 2;

      // 冷月雪瓷灰白单块微差（最亮 <= 212 严防烧白）
      const lum = 166 + Math.round((rng() - 0.5) * 34);
      const rC = Math.max(122, Math.min(204, lum - 6));
      const gC = Math.max(130, Math.min(210, lum + 2));
      const bC = Math.max(142, Math.min(216, lum + 12));
      dCtx.fillStyle = `rgb(${rC},${gC},${bC})`;
      dCtx.fillRect(bx, by, w, h);

      const blockH = Math.round(168 + (rng() - 0.5) * 28);
      hCtx.fillStyle = `rgb(${blockH},${blockH},${blockH})`;
      hCtx.fillRect(bx + 2, by + 2, Math.max(4, w - 4), Math.max(4, h - 4));

      const blockRough = Math.round(154 + rng() * 44);
      rCtx.fillStyle = `rgb(${blockRough},${blockRough},${blockRough})`;
      rCtx.fillRect(bx, by, w, h);

      // 细腻斜向青灰天然大理石矿脉 + 轻微风蚀孔隙
      for (let v = 0; v < 3; v++) {
        let vx = bx + rng() * w;
        let vy = by + rng() * h * 0.4;
        dCtx.strokeStyle = v === 0 ? 'rgba(62,84,116,0.22)' : 'rgba(96,120,152,0.16)';
        dCtx.lineWidth = 1.2 + rng() * 1.8;
        dCtx.beginPath();
        dCtx.moveTo(vx, vy);
        for (let s = 0; s < 4; s++) {
          vx += 10 + rng() * 24;
          vy += 6 + rng() * 18;
          dCtx.lineTo(Math.min(bx + w - 2, vx), Math.min(by + h - 2, vy));
        }
        dCtx.stroke();
      }
      for (let g = 0; g < 26; g++) {
        const gx = bx + 3 + rng() * Math.max(2, w - 6);
        const gy = by + 3 + rng() * Math.max(2, h - 6);
        const gs = 1.3 + rng() * 2.2;
        const hi = g % 2 === 0;
        dCtx.fillStyle = hi ? 'rgba(226,238,250,0.16)' : 'rgba(32,48,72,0.18)';
        dCtx.fillRect(gx, gy, gs, gs);
        const hg = hi ? Math.min(234, blockH + 22) : Math.max(66, blockH - 34);
        hCtx.fillStyle = `rgb(${hg},${hg},${hg})`;
        hCtx.fillRect(gx, gy, gs, gs);
        const rg = hi ? Math.max(134, blockRough - 18) : Math.min(238, blockRough + 24);
        rCtx.fillStyle = `rgb(${rg},${rg},${rg})`;
        rCtx.fillRect(gx, gy, gs, gs);
      }
      dCtx.fillStyle = 'rgba(224,238,250,0.22)';
      dCtx.fillRect(bx + 1, by + 1, w - 2, 2.5);
      dCtx.fillStyle = 'rgba(18,28,44,0.38)';
      dCtx.fillRect(bx + 1, by + h - 3, w - 2, 3);

      x += bw;
    }
  }

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const normalMap = createSobelNormalTex(THREE, tracker, heightC, 2.8, rx, ry);

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(roughC));
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

/** 2. 赫兰冻硬深蓝战旗 Canvas 纹理（斜纹织布经纬 + 风化金银双绣纹章 + 真实燕尾残破撕裂底摆） */
function createHelaBannerTexture(THREE, tracker) {
  const w = 384, h = 768;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(4421);

  ctx.clearRect(0, 0, w, h);

  // 绘制战损燕尾旗廓形遮罩（顶部完整、下摆深 V 燕尾分叉 + 自然战损撕裂缺口）
  const hemY = (xNorm) => {
    const notch = 1.0 - Math.min(1, Math.abs(xNorm - 0.5) / 0.34);
    const swallowV = notch * 178;
    const tatter =
      Math.sin(xNorm * 29.0) * 14 +
      Math.cos(xNorm * 53.0 + 1.1) * 9 +
      Math.sin(xNorm * 87.0) * 5;
    return h - 18 - swallowV - Math.abs(tatter);
  };

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(6, 4);
  ctx.lineTo(w - 6, 4);
  ctx.lineTo(w - 6, hemY(1));
  for (let x = w - 6; x >= 6; x -= 4) {
    ctx.lineTo(x, hemY(x / w));
  }
  ctx.closePath();
  ctx.clip();

  // 深皇家靛蓝羊毛呢旗面底色（肩部风霜褪色，下部凝结深寒阴影）
  const g = ctx.createLinearGradient(0, 0, w * 0.25, h);
  g.addColorStop(0.0, '#22467c');
  g.addColorStop(0.32, '#17376b');
  g.addColorStop(0.70, '#102854');
  g.addColorStop(1.0, '#0a1b3a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 细腻斜纹厚织布经纬纹理（Twill weave + 竖向褶皱明暗）
  ctx.strokeStyle = 'rgba(210, 232, 255, 0.055)';
  ctx.lineWidth = 1;
  for (let y = -w; y < h + w; y += 5) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + w * 0.45);
    ctx.stroke();
  }
  for (let x = 0; x < w; x += 6) {
    const shade = Math.sin((x / w) * Math.PI * 5.0) * 0.5 + 0.5;
    ctx.fillStyle = shade > 0.5
      ? `rgba(186,220,255,${((shade - 0.5) * 0.14).toFixed(3)})`
      : `rgba(6,14,32,${((0.5 - shade) * 0.22).toFixed(3)})`;
    ctx.fillRect(x, 0, 6, h);
  }

  // 双层古银与褪色香槟金刺绣镶边 + 四角哥特结饰
  ctx.strokeStyle = 'rgba(226, 200, 134, 0.78)';
  ctx.lineWidth = 9;
  ctx.strokeRect(20, 20, w - 40, h - 180);
  ctx.strokeStyle = 'rgba(190, 224, 255, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, w - 68, h - 208);

  // 赫兰北境盾徽框与凛霜双星长枪刺绣纹章
  const cx = w * 0.5, cy = h * 0.38;
  // 外层银线桂冠环
  ctx.strokeStyle = 'rgba(224, 204, 146, 0.75)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 224, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.stroke();

  // 八芒霜星底徽
  ctx.fillStyle = 'rgba(186, 226, 255, 0.88)';
  ctx.strokeStyle = '#f8fbff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const rad = i % 2 === 0 ? (i % 4 === 0 ? 94 : 62) : 22;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 贯穿徽心的北境守军长枪纹
  ctx.fillStyle = '#f3d98c';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 138);
  ctx.lineTo(cx + 15, cy - 92);
  ctx.lineTo(cx + 6, cy - 84);
  ctx.lineTo(cx + 6, cy + 132);
  ctx.lineTo(cx - 6, cy + 132);
  ctx.lineTo(cx - 6, cy - 84);
  ctx.lineTo(cx - 15, cy - 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 34, cy - 12, 68, 7);

  // 战损焦痕、冻硬冰晶脉络与风雪积霜
  for (let i = 0; i < 42; i++) {
    const fx = rng() * w;
    const fy = rng() * h;
    ctx.strokeStyle = rng() > 0.35
      ? `rgba(226,240,255,${(0.14 + rng() * 0.28).toFixed(3)})`
      : `rgba(12,18,32,${(0.22 + rng() * 0.24).toFixed(3)})`;
    ctx.lineWidth = 1 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + (rng() - 0.5) * 62, fy + (rng() - 0.5) * 68);
    ctx.stroke();
  }

  // 底部燕尾冻霜结壳与磨损流苏质感
  const frost = ctx.createLinearGradient(0, h * 0.60, 0, h * 0.96);
  frost.addColorStop(0, 'rgba(214,234,255,0)');
  frost.addColorStop(0.65, 'rgba(220,238,255,0.42)');
  frost.addColorStop(1, 'rgba(242,249,255,0.78)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, h * 0.60, w, h * 0.40);
  ctx.restore();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 3. 圣剑「索尔希里奥多」空灵星象日轮丝光纹理（细腻羽化光环，杜绝硬边剪贴画靶盘！） */
function createSunEmblemTexture(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 极其柔和的中心羽化日冕光晕
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 246);
  glow.addColorStop(0.0, 'rgba(255,253,240,0.78)');
  glow.addColorStop(0.22, 'rgba(254,242,198,0.34)');
  glow.addColorStop(0.55, 'rgba(224,242,254,0.12)');
  glow.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, sz, sz);

  // 极细星仪同心铭环（低不透明度金银发丝线）
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.56)';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(cx, cy, 174, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, cy, 152, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.36)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.stroke();

  // 纤细羽化十字星芒与 12 道星仪丝线（平滑径向衰减）
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isCard = i % 3 === 0;
    const rOut = isCard ? 236 : 186;
    const rg = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    rg.addColorStop(0.0, isCard ? 'rgba(255,253,242,0.72)' : 'rgba(254,240,190,0.42)');
    rg.addColorStop(0.55, isCard ? 'rgba(253,230,138,0.28)' : 'rgba(186,230,253,0.18)');
    rg.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.strokeStyle = rg;
    ctx.lineWidth = isCard ? 3.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
    ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.stroke();
  }

  // 环周微小星尘点饰
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rr = i % 2 === 0 ? 174 : 152;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255,251,235,0.78)' : 'rgba(186,230,253,0.52)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, i % 4 === 0 ? 3.2 : 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 4. 赫兰曲面鸢尾骑士铁盾战痕 Canvas 纹理（锻铁铆边 + 赫兰霜星盾徽 + 战损劈痕 + 边缘结霜） */
function createBattleShieldTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(7331);

  // 深海靛蓝锻铁搪瓷基底
  const bg = ctx.createLinearGradient(0, 0, sz, sz);
  bg.addColorStop(0, '#233c66');
  bg.addColorStop(0.52, '#182c4e');
  bg.addColorStop(1, '#101d36');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 金属拉丝捶打微噪点
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(180,210,242,0.06)' : 'rgba(6,12,24,0.12)';
    ctx.fillRect(rng() * sz, rng() * sz, 2 + rng() * 14, 1 + rng() * 2);
  }

  // 赫兰守军双层人字霜纹与暗金细边
  ctx.strokeStyle = 'rgba(188, 214, 240, 0.52)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(18, sz * 0.60);
  ctx.lineTo(sz * 0.5, sz * 0.34);
  ctx.lineTo(sz - 18, sz * 0.60);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(212, 178, 108, 0.48)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, sz * 0.68);
  ctx.lineTo(sz * 0.5, sz * 0.44);
  ctx.lineTo(sz - 22, sz * 0.68);
  ctx.stroke();

  // 中心八芒北境星芒铁艺徽记
  const cx = sz * 0.5, cy = sz * 0.44;
  ctx.fillStyle = 'rgba(202, 224, 248, 0.42)';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 46 : 16;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // 十字锻铁加强筋
  ctx.fillStyle = '#4c607c';
  ctx.fillRect(sz * 0.5 - 6, 14, 12, sz - 28);
  ctx.fillRect(16, sz * 0.36, sz - 32, 9);

  // 锻铁包边与深浅铆钉阴影
  ctx.strokeStyle = '#6c82a0';
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, sz - 16, sz - 16);
  for (let i = 0; i < 8; i++) {
    const t = 24 + i * 30;
    for (const [rx, ry] of [[t, 12], [12, t], [sz - 12, t]]) {
      ctx.fillStyle = 'rgba(8,14,28,0.65)';
      ctx.beginPath(); ctx.arc(rx + 1.2, ry + 1.4, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c8d9ec';
      ctx.beginPath(); ctx.arc(rx, ry, 2.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 狰狞古龙三道斜劈爪痕（暗裂芯 + 冷钢翻边）
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = '#0a1120';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(42 + i * 28, 40 + i * 16);
    ctx.lineTo(182 + i * 22, 186 + i * 14);
    ctx.stroke();
    ctx.strokeStyle = '#bcd3ec';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(40 + i * 28, 42 + i * 16);
    ctx.lineTo(180 + i * 22, 188 + i * 14);
    ctx.stroke();
  }

  // 盾顶边缘霜雪覆冻与底部焦痕
  const topFrost = ctx.createLinearGradient(0, 0, 0, 54);
  topFrost.addColorStop(0, 'rgba(206,228,248,0.52)');
  topFrost.addColorStop(1, 'rgba(206,228,248,0)');
  ctx.fillStyle = topFrost;
  ctx.fillRect(0, 0, sz, 54);

  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = rng() > 0.45 ? 'rgba(196,220,245,0.22)' : 'rgba(10,16,32,0.36)';
    ctx.beginPath();
    ctx.arc(rng() * sz, rng() * sz, 3 + rng() * 12, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 4b. 圣剑「索尔希里奥多」冷钢拉丝剑刃纹理（赋予清晰立体剑脊与冷钢拉丝质感，告别塑料/死白！） */
function createBrushedSteelBladeTexture(THREE, tracker) {
  const w = 128, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(31907);

  // 左右四斜面冷钢明暗梯度（中央锋利脊线清晰分离）
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0.0, '#7c96b8');
  g.addColorStop(0.24, '#b8cde4');
  g.addColorStop(0.47, '#dbe9f7');
  g.addColorStop(0.50, '#eef6ff');
  g.addColorStop(0.53, '#8aa4c4');
  g.addColorStop(0.76, '#a9c2dc');
  g.addColorStop(1.0, '#6e88aa');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 纵向冷钢锻打拉丝细纹
  for (let i = 0; i < 180; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 28 + rng() * 120;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(235,246,255,0.22)' : 'rgba(34,54,84,0.18)';
    ctx.lineWidth = 0.8 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 1.2, y + len);
    ctx.stroke();
  }

  // 剑脊中央淡香槟金细铭纹
  ctx.strokeStyle = 'rgba(232, 206, 138, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 24);
  ctx.lineTo(w * 0.5, h * 0.72);
  ctx.stroke();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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

/** 6. 古典深雕安魂石碑漫反射 + 深浮雕凹凸 Canvas 纹理（哥特尖拱深龛 + 阴刻铭文 + 积霜风化） */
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
  bg.addColorStop(0.0, '#e2edf9');
  bg.addColorStop(0.55, '#c2d3e7');
  bg.addColorStop(1.0, '#99aec8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, w, h);

  // 石材风蚀斑点与微裂纹
  for (let i = 0; i < 420; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const pw = 2 + rng() * 5;
    const ph = 2 + rng() * 4;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(246,251,255,0.26)' : 'rgba(28,44,72,0.20)';
    ctx.fillRect(px, py, pw, ph);
    bctx.fillStyle = rng() > 0.5 ? 'rgba(175,175,175,0.28)' : 'rgba(42,42,42,0.28)';
    bctx.fillRect(px, py, pw, ph);
  }

  // 外层深雕哥特尖拱龛框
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

  // 内凹石龛深影
  drawGothicArchPath(ctx, 28);
  ctx.fillStyle = 'rgba(30, 48, 78, 0.34)';
  ctx.fill();
  drawGothicArchPath(bctx, 28);
  bctx.fillStyle = '#383838';
  bctx.fill();

  // 多层阳刻阶梯石框线脚（强烈凿刻明暗立体感）
  for (const [pad, lw, col, bcol] of [
    [16, 14, '#f2f8ff', '#e8e8e8'],
    [30, 6, '#486082', '#1c1c1c'],
    [40, 5, '#e8f3ff', '#d4d4d4'],
    [48, 3, '#587094', '#282828'],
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

  // 中上部阳刻浮雕：赫兰太阳长枪与双翼霜桂浮雕纹章（深凿阴底+受光白脊）
  const cx = w * 0.5;
  const cy = h * 0.37;
  // 暗影落差底
  ctx.save();
  ctx.translate(3, 4);
  ctx.fillStyle = 'rgba(22, 36, 60, 0.55)';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? (i % 4 === 0 ? 60 : 44) : 18;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  for (const [c2d, strokeC, fillC] of [
    [ctx, '#f8fbff', '#e4effb'],
    [bctx, '#f4f4f4', '#dcdcdc'],
  ]) {
    c2d.strokeStyle = strokeC;
    c2d.lineWidth = 6.5;
    c2d.beginPath();
    c2d.arc(cx, cy, 76, Math.PI * 0.16, Math.PI * 0.84);
    c2d.stroke();
    c2d.beginPath();
    c2d.arc(cx, cy, 76, Math.PI * 1.16, Math.PI * 1.84);
    c2d.stroke();

    c2d.fillStyle = fillC;
    c2d.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? (i % 4 === 0 ? 60 : 44) : 18;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) c2d.moveTo(px, py);
      else c2d.lineTo(px, py);
    }
    c2d.closePath();
    c2d.fill();

    c2d.fillRect(cx - 5, cy - 86, 10, 174);
    c2d.fillRect(cx - 30, cy - 10, 60, 8);
  }

  // 下半部深阴刻古老安魂铭文横列（凿刻高光下缘 + 深槽阴影）
  for (let row = 0; row < 6; row++) {
    const ry = h * 0.61 + row * 24;
    const lineW = (row === 0 || row === 5) ? 148 : (188 - (row % 2) * 24);
    ctx.strokeStyle = 'rgba(24, 38, 64, 0.78)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - lineW * 0.5, ry);
    ctx.lineTo(cx + lineW * 0.5, ry);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(246, 251, 255, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - lineW * 0.5, ry + 3.5);
    ctx.lineTo(cx + lineW * 0.5, ry + 3.5);
    ctx.stroke();

    bctx.strokeStyle = '#181818';
    bctx.lineWidth = 5.5;
    bctx.beginPath();
    bctx.moveTo(cx - lineW * 0.5, ry);
    bctx.lineTo(cx + lineW * 0.5, ry);
    bctx.stroke();
  }

  // 顶部积霜与底部雪渍
  const frostTop = ctx.createLinearGradient(0, 0, 0, 96);
  frostTop.addColorStop(0, 'rgba(248,252,255,0.74)');
  frostTop.addColorStop(1, 'rgba(248,252,255,0)');
  ctx.fillStyle = frostTop;
  ctx.fillRect(0, 0, w, 96);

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

/** 构造残缺凹槽古典断柱几何体（16 道古典凹槽 + 真实斜劈断裂面 + 顶点自然积雪着色，告别菠萝尖顶与悬浮雪盖！） */
function createFlutedBrokenColumnGeo(THREE, tracker, radius, height, seed) {
  const segR = 32;
  const segH = 12;
  const geo = tracker.geo(new THREE.CylinderGeometry(
    Math.max(0.12, radius * 0.93),
    Math.max(0.14, radius),
    Math.max(0.5, height),
    segR,
    segH,
    false
  ));
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const breakTiltAngle = (seed % 7) * 0.88 + 0.35;
  const cosA = Math.cos(breakTiltAngle);
  const sinA = Math.sin(breakTiltAngle);
  const breakSlope = 0.42 + ((seed % 5) * 0.065);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const yn = Math.max(0, Math.min(1, y / Math.max(0.01, height)));
    const ang = Math.atan2(z, x);

    // 柱身雕刻 16 道古典凹槽（Fluting）与柱腰收分（Entasis）
    let grooveDepth = 0;
    if (r > radius * 0.35 && yn > 0.03) {
      const fluteWave = Math.max(0, Math.sin(ang * 16.0));
      grooveDepth = Math.pow(fluteWave, 1.35);
      const groove = 1.0 - 0.072 * grooveDepth * (yn > 0.96 ? 0.5 : 1.0);
      const entasis = 1.0 + Math.sin(yn * Math.PI) * 0.028;
      x *= groove * entasis;
      z *= groove * entasis;
    }

    // 自然斜劈石材剪切平面（所有顶盖与上段点统一沿斜裂平面截切，仅外沿含轻微崩石微台阶）
    const proj = x * cosA + z * sinA;
    const edgeRim = Math.min(1, r / Math.max(0.05, radius));
    const microSpall = edgeRim * edgeRim * (Math.sin(ang * 3.0 + seed) * 0.024 + Math.cos(ang * 5.0 - seed) * 0.012);
    const shearPlaneY = height + proj * breakSlope + microSpall;

    let onTopFracture = 0;
    if (yn >= 0.995) {
      y = shearPlaneY;
      onTopFracture = 1.0;
    } else if (yn > 0.62) {
      const blend = (yn - 0.62) / 0.38;
      const linearY = y;
      const targetY = Math.min(shearPlaneY, linearY + (shearPlaneY - height) * blend * blend);
      y = targetY;
      if (y > shearPlaneY - 0.06) onTopFracture = 0.65;
    }

    pos.setXYZ(i, x, Math.max(0.0, y), z);

    // 顶点着色：凹槽冷灰蓝、迎风上沿与斜劈断口克制覆霜（严防断柱顶面过曝死白高光条！）
    const snowCap = Math.min(1, onTopFracture * 0.72 + Math.max(0, (yn - 0.86) / 0.14) * 0.30);
    const shade = 1.0 - grooveDepth * 0.18;
    const baseR = 0.56 * shade;
    const baseG = 0.64 * shade;
    const baseB = 0.76 * shade;
    colors[i * 3] = baseR + (0.76 - baseR) * snowCap;
    colors[i * 3 + 1] = baseG + (0.83 - baseG) * snowCap;
    colors[i * 3 + 2] = baseB + (0.92 - baseB) * snowCap;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造真实六面尖顶天然水晶柱几何体（六棱柱身 + 不对称六面金字塔尖晶冠，杜绝平顶圆柱断桩！） */
function createPointedCrystalSpireGeo(THREE, tracker, rBase = 0.38, rShoulder = 0.25, shaftH = 1.85, tipH = 0.82) {
  const sides = 6;
  const positions = [];
  const uvs = [];
  const indices = [];

  const ringBase = [];
  const ringMid = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const asym = 1.0 + Math.sin(i * 2.1 + 0.4) * 0.11;
    ringBase.push([Math.cos(a) * rBase * asym, 0, Math.sin(a) * rBase * asym]);
    const shY = shaftH * (0.94 + Math.cos(i * 1.7) * 0.06);
    ringMid.push([Math.cos(a) * rShoulder * asym, shY, Math.sin(a) * rShoulder * asym]);
  }
  const apex = [rShoulder * 0.08, shaftH + tipH, -rShoulder * 0.05];

  const pushTri = (a, b, c, ua, ub, uc) => {
    const baseIdx = positions.length / 3;
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    indices.push(baseIdx, baseIdx + 1, baseIdx + 2);
  };

  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const u0 = i / sides;
    const u1 = (i + 1) / sides;
    // 柱身六面（逆时针外法线）
    pushTri(ringBase[i], ringBase[j], ringMid[j], [u0, 0], [u1, 0], [u1, 0.72]);
    pushTri(ringBase[i], ringMid[j], ringMid[i], [u0, 0], [u1, 0.72], [u0, 0.72]);
    // 尖顶六面自然晶冠
    pushTri(ringMid[i], ringMid[j], apex, [u0, 0.72], [u1, 0.72], [(u0 + u1) * 0.5, 1.0]);
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 构造自然雕塑风蚀雪堆丘几何体（平滑细分有机雪坡，替代八角蛋糕圆台） */
function createSculptedSnowdriftDaisGeo(THREE, tracker, rx = 1.65, rz = 1.48, h = 0.78, seed = 42) {
  const segU = 32;
  const segV = 14;
  const geo = tracker.geo(new THREE.SphereGeometry(1, segU, segV, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const rad = Math.hypot(vx, vz);
    const driftWave =
      1.0 +
      Math.sin(ang * 2.0 + seed) * 0.14 * rad +
      Math.cos(ang * 3.0 - seed * 0.7) * 0.08 * rad +
      Math.sin(ang * 5.0 + seed * 1.3) * 0.04 * rad;
    const ridgeCrest = Math.pow(Math.max(0, vy), 0.78) * (1.0 + Math.sin(vx * 2.6 + vz * 1.8 + seed) * 0.08);
    const x = vx * rx * driftWave;
    const z = vz * rz * driftWave;
    const y = Math.max(-0.02, ridgeCrest * h);
    pos.setXYZ(i, x, y, z);

    const t = Math.min(1, y / Math.max(0.05, h));
    colors[i * 3] = 0.56 + t * 0.22;
    colors[i * 3 + 1] = 0.67 + t * 0.19;
    colors[i * 3 + 2] = 0.80 + t * 0.14;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造真正菱形剖面收窄大剑剑身几何体（独立锐利剑脊 + 四斜面冷钢利刃 + UV 映射 + 锋锐剑尖） */
function createSolHeliodorBladeGeo(THREE, tracker) {
  // 从护手下沿 y = 1.46 向下延伸至剑尖 y = -1.26（总长 2.72m）
  const sections = [
    { y: 1.46, v: 0.0,  hw: 0.118, spineZ: 0.048, fullerW: 0.022, fullerZ: 0.054 },
    { y: 1.18, v: 0.10, hw: 0.108, spineZ: 0.044, fullerW: 0.020, fullerZ: 0.050 },
    { y: 0.45, v: 0.37, hw: 0.096, spineZ: 0.039, fullerW: 0.017, fullerZ: 0.045 },
    { y: -0.35, v: 0.67, hw: 0.082, spineZ: 0.033, fullerW: 0.013, fullerZ: 0.039 },
    { y: -0.82, v: 0.84, hw: 0.062, spineZ: 0.025, fullerW: 0.008, fullerZ: 0.030 },
    { y: -1.26, v: 1.0,  hw: 0.003, spineZ: 0.003, fullerW: 0.001, fullerZ: 0.004 },
  ];
  // 中心凸起清晰立体剑脊（fullerZ > spineZ）+ 四斜面利刃，各面不共顶点保证锐利金属反光折线
  const ringPts = (s) => [
    [s.hw, s.y, 0],
    [s.fullerW, s.y, s.spineZ],
    [0, s.y, s.fullerZ],
    [-s.fullerW, s.y, s.spineZ],
    [-s.hw, s.y, 0],
    [-s.fullerW, s.y, -s.spineZ],
    [0, s.y, -s.fullerZ],
    [s.fullerW, s.y, -s.spineZ],
  ];
  const uList = [0.0, 0.38, 0.50, 0.62, 1.0, 0.62, 0.50, 0.38];
  const positions = [];
  const uvs = [];
  const indices = [];
  const pushTri = (a, b, c, ua, ub, uc) => {
    const idx = positions.length / 3;
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    indices.push(idx, idx + 1, idx + 2);
  };

  for (let s = 0; s < sections.length - 1; s++) {
    const sA = sections[s];
    const sB = sections[s + 1];
    const rA = ringPts(sA);
    const rB = ringPts(sB);
    for (let k = 0; k < 8; k++) {
      const kn = (k + 1) % 8;
      const u0 = uList[k];
      const u1 = uList[kn];
      pushTri(rA[k], rB[k], rB[kn], [u0, sA.v], [u0, sB.v], [u1, sB.v]);
      pushTri(rA[k], rB[kn], rA[kn], [u0, sA.v], [u1, sB.v], [u1, sA.v]);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 构造细分噪声雕刻冰川岩层与覆雪冰脊（深邃冰川幽蓝反差，烘托外层半透冰晶壳与古龙白骨轮廓） */
function createSculptedGlacialMoundGeo(THREE, tracker, {
  rx = 3.2,
  ry = 2.8,
  rz = 2.6,
  seed = 17,
  segU = 28,
  segV = 16,
} = {}) {
  const geo = tracker.geo(new THREE.SphereGeometry(1, segU, segV, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const r = Math.hypot(vx, vz);

    // 冰川层理台阶 + 风雕刃脊起伏
    const strata = Math.sin(vy * 14.0 + Math.sin(ang * 3.0 + seed) * 1.4) * 0.065 * r;
    const ridge = Math.sin(ang * 3.0 + seed) * 0.16 + Math.cos(ang * 5.0 - seed * 1.3) * 0.09;
    const flute = Math.cos(ang * 8.0 + vy * 4.0 + seed) * 0.045;
    const radialScale = 1.0 + ridge * (0.45 + 0.55 * r) + strata + flute;

    const x = vx * rx * radialScale;
    const z = vz * rz * radialScale;
    const peakShape = Math.pow(Math.max(0, vy), 0.86) * (1.0 + Math.sin(ang * 2.0 + seed * 0.7) * 0.12);
    const y = Math.max(-0.18, peakShape * ry + strata * 0.65);
    pos.setXYZ(i, x, y, z);

    // 深邃冰裂群青底 → 幽蓝寒冰腹 → 克制冷月霜脊（高反差衬托古龙寒冰龙骨剪影）
    const hNorm = Math.max(0, Math.min(1, y / Math.max(0.2, ry)));
    const snowBlend = Math.max(0, Math.min(1, (hNorm - 0.44) * 1.35 + Math.sin(ang * 4.0 + seed) * 0.12));
    const rBase = 0.10 + hNorm * 0.20;
    const gBase = 0.22 + hNorm * 0.28;
    const bBase = 0.44 + hNorm * 0.30;
    colors[i * 3] = rBase + (0.64 - rBase) * snowBlend;
    colors[i * 3 + 1] = gBase + (0.76 - gBase) * snowBlend;
    colors[i * 3 + 2] = bBase + (0.90 - bBase) * snowBlend;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造平滑 14 径向段锥度弯曲古龙寒冰肋骨（告别 5 边棱管！） */
function createTaperedCurvedRibGeo(THREE, tracker, curve, tubularSegs = 22, radialSegs = 14, rStart = 0.22, rEnd = 0.042) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const rad = rStart + (rEnd - rStart) * Math.pow(t, 0.78);
    // 椭圆骨节横截面（外宽内扁，真实肋骨骨骼廓形）
    const rx = rad * 1.18;
    const ry = rad * 0.74;
    for (let j = 0; j <= radialSegs; j++) {
      const phi = (j / radialSegs) * Math.PI * 2;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      v.copy(p)
        .addScaledVector(N, c * rx)
        .addScaledVector(B, s * ry);
      positions.push(v.x, v.y, v.z);
      uvs.push(j / radialSegs, t);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 构造有机覆雪冰川岩块几何体（替代六角蓝饼浮冰台与水泥挡车石） */
function createOrganicSnowRockGeo(THREE, tracker, sx = 1.2, sy = 0.42, sz = 0.85, seed = 11) {
  const geo = tracker.geo(new THREE.IcosahedronGeometry(1, 2));
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = Math.sin(vx * 3.1 + seed) * Math.cos(vz * 2.7 - seed * 0.6) * 0.22;
    const n2 = Math.sin((vx + vz) * 5.4 + vy * 3.2 + seed * 1.4) * 0.09;
    const scale = 1.0 + n1 + n2;
    const x = vx * sx * scale;
    const z = vz * sz * scale;
    const y = vy < 0 ? vy * sy * 0.35 : Math.pow(vy, 0.85) * sy * scale;
    pos.setXYZ(i, x, y, z);

    // 顶部朝天面自然覆霜，侧腹露出极夜深蓝灰板岩（防高光死白）
    const snowAmt = Math.max(0, Math.min(1, (vy - 0.16) * 1.9 + n1 * 0.40));
    const rockR = 0.18, rockG = 0.26, rockB = 0.38;
    colors[i * 3] = rockR + (0.72 - rockR) * snowAmt;
    colors[i * 3 + 1] = rockG + (0.80 - rockG) * snowAmt;
    colors[i * 3 + 2] = rockB + (0.90 - rockB) * snowAmt;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造真正曲面倒角哥特鸢尾骑士铁盾几何体（替代平板纸盒盾） */
function createCurvedHeaterShieldGeo(THREE, tracker) {
  const sh = new THREE.Shape();
  sh.moveTo(-0.42, 0.58);
  sh.quadraticCurveTo(0, 0.64, 0.42, 0.58);
  sh.lineTo(0.41, 0.12);
  sh.bezierCurveTo(0.40, -0.26, 0.20, -0.52, 0.0, -0.64);
  sh.bezierCurveTo(-0.20, -0.52, -0.40, -0.26, -0.41, 0.12);
  sh.closePath();

  const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  geo.translate(0, 0, -0.0275);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // 真实弧面盾体弯曲（向前凸弧）
    const curveZ = z + (0.095 - x * x * 0.52);
    pos.setZ(i, curveZ);
    uv.setXY(i, (x + 0.44) / 0.88, (y + 0.66) / 1.32);
  }
  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造层叠垂坠冰霜披风几何体（细腻放射褶皱 + 脊线覆霜顶点着色，彻底替代灰色方块土豆） */
function createDrapedCloakGeo(THREE, tracker) {
  const segX = 24;
  const segZ = 18;
  const geo = tracker.geo(new THREE.PlaneGeometry(1.48, 1.05, segX, segZ));
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / 0.74; // -1..1
    const nz = z / 0.525; // -1..1
    // 从左侧肩扣 (-0.36, -0.18) 向右下自然垂坠摊开的多重布褶
    const dx = x - (-0.32);
    const dz = z - (-0.12);
    const dist = Math.hypot(dx, dz);
    const ang = Math.atan2(dz, dx);

    const envelope = Math.exp(-(nx * nx * 0.92 + nz * nz * 1.15));
    const shoulderMound = Math.exp(-dist * dist * 2.8) * 0.24;
    const folds = (Math.sin(ang * 7.0 + dist * 2.4) * 0.5 + 0.5) * 0.095 * Math.min(1, dist * 1.8) * envelope;
    const hemCurl = Math.max(0, dist - 0.52) * Math.sin(ang * 11.0) * 0.04;
    const y = Math.max(0.015, envelope * 0.20 + shoulderMound + folds + hemCurl);

    // 边缘向内自然收拢呈披风廓形
    const radialWarp = 1.0 + Math.sin(ang * 3.0) * 0.14;
    pos.setXYZ(i, x * radialWarp, y, z * (0.94 + Math.cos(ang * 2.0) * 0.10));

    // 深蓝赫兰披风布料，褶皱高脊自然覆上一层冷白冻霜
    const frostRim = Math.max(0, Math.min(1, (folds / 0.085) * 0.55 + Math.max(0, (y - 0.24) * 2.4)));
    colors[i * 3] = 0.14 + (0.84 - 0.14) * frostRim;
    colors[i * 3 + 1] = 0.24 + (0.92 - 0.24) * frostRim;
    colors[i * 3 + 2] = 0.42 + (0.99 - 0.42) * frostRim;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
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
  const brushedBladeTex = createBrushedSteelBladeTexture(THREE, tracker);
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

  // 专属极北安魂遗迹手凿石板与风化雪瓷雕石 PBR 三通道（强化单砖随机明暗、深缝凹槽与粗颗粒微凹凸，安全回退共享贴图）
  const requiemStoneTex = createRequiemStoneTextures(THREE, tracker, 0.85, 0.85);
  const frostMarbleTex = createCarvedFrostMarbleTextures(THREE, tracker, 0.85, 0.85);

  const stonePbrMap = requiemStoneTex.map || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.map, 2.2, 2.2) || worldTex?.stoneWall?.('dark') || null;
  const stonePbrNorm = requiemStoneTex.normalMap || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.normalMap, 2.2, 2.2) || worldTex?.normals?.ashlar || null;
  const stonePbrRough = requiemStoneTex.roughnessMap || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.roughnessMap, 2.2, 2.2) || worldTex?.roughness?.ashlar || null;

  const ruinStoneMap = clonePbrTex(THREE, tracker, requiemStoneTex.map, 1.15, 1.15) || stonePbrMap;
  const ruinStoneNorm = clonePbrTex(THREE, tracker, requiemStoneTex.normalMap, 1.15, 1.15) || stonePbrNorm;
  const ruinStoneRough = clonePbrTex(THREE, tracker, requiemStoneTex.roughnessMap, 1.15, 1.15) || stonePbrRough;

  const marblePbrMap = frostMarbleTex.map || clonePbrTex(THREE, tracker, texLib?.marble?.map, 1.8, 1.8) || stonePbrMap;
  const marblePbrNorm = frostMarbleTex.normalMap || clonePbrTex(THREE, tracker, texLib?.marble?.normalMap, 1.8, 1.8) || worldTex?.normals?.marble || null;
  const marblePbrRough = frostMarbleTex.roughnessMap || clonePbrTex(THREE, tracker, texLib?.marble?.roughnessMap, 1.8, 1.8) || worldTex?.roughness?.marble || null;

  const iceCrystalNorm = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.normalMap, 1.6, 2.0) || worldTex?.normals?.marble || null;
  const iceCrystalRough = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.roughnessMap, 1.6, 2.0) || worldTex?.roughness?.marble || null;
  const iceCrystalEmis = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.emissiveMap, 1.6, 2.0);

  const barkPbrNorm = clonePbrTex(THREE, tracker, texLib?.darkBark?.normalMap, 1.5, 2.2) || worldTex?.normals?.walnut || null;
  const barkPbrRough = clonePbrTex(THREE, tracker, texLib?.darkBark?.roughnessMap, 1.5, 2.2) || worldTex?.roughness?.walnut || null;
  const ironPbrNorm = worldTex?.normals?.iron || null;
  const ironPbrRough = worldTex?.roughness?.iron || null;

  // 主雪瓷冰原地面（有机微起伏 + 后沿 z∈[-14.2,-24.2] 着色器雪雾平滑消融，同源 Sobel 法线 + 三段式粗糙度，永夜冷银压暗杜绝惨白过曝！）
  const groundHorizonUniforms = {
    uHorizonMistColor: { value: new THREE.Color(0x182b4d) },
  };
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: floorTex.map,
    normalMap: floorTex.normalMap || snowGroundNorm,
    normalScale: new THREE.Vector2(1.18, 1.18),
    roughnessMap: floorTex.roughnessMap,
    color: 0x9eb8d6,
    emissive: new THREE.Color(0x0d1e3b),
    emissiveIntensity: 0.13,
    roughness: 0.96,
    metalness: 0.04,
    transparent: true,
    depthWrite: true,
  }));
  groundMat.customProgramCacheKey = () => 'requiem_basin_ground_horizon_fade_v2';
  groundMat.onBeforeCompile = (shader) => {
    shader.uniforms.uHorizonMistColor = groundHorizonUniforms.uHorizonMistColor;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vGroundWorldPos;
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vGroundWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uHorizonMistColor;
        varying vec3 vGroundWorldPos;
        `
      )
      .replace(
        '#include <dithering_fragment>',
        /* glsl */ `
        float zWave = sin(vGroundWorldPos.x * 0.21) * 1.25 + cos(vGroundWorldPos.x * 0.53 + 1.1) * 0.65;
        float backFade = smoothstep(-24.2 + zWave * 0.45, -14.2 + zWave * 0.65, vGroundWorldPos.z);
        float sideFade = smoothstep(34.5, 25.0, abs(vGroundWorldPos.x));
        float mistBlend = smoothstep(0.0, 0.76, 1.0 - backFade);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uHorizonMistColor, mistBlend * 0.92);
        float horizonAlpha = smoothstep(0.0, 0.78, backFade) * sideFade;
        if (horizonAlpha < 0.005) discard;
        gl_FragColor.a *= horizonAlpha;
        #include <dithering_fragment>
        `
      );
  };

  const groundGeo = tracker.geo(new THREE.PlaneGeometry(70, 38, 48, 28));
  groundGeo.rotateX(-Math.PI * 0.5);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i);
    const gz = gPos.getZ(i) - 7.0; // world Z
    // 严格保持可走区域与核心地标区 (z ∈ [-6.5, 3.4]) 平整为 y=0，远后沿与前景边缘轻微雪浪起伏
    const backT = Math.max(0, Math.min(1, (-7.2 - gz) / 8.5));
    const frontT = Math.max(0, Math.min(1, (gz - 3.6) / 4.2));
    const driftH =
      backT * backT * (0.28 + Math.sin(gx * 0.24 + 0.7) * 0.24 + Math.cos(gx * 0.51 - gz * 0.18) * 0.14) +
      frontT * frontT * (Math.sin(gx * 0.35) * 0.12);
    gPos.setY(i, driftH);
  }
  gPos.needsUpdate = true;
  groundGeo.computeVertexNormals();

  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(0, 0, -7.0);
  ground.receiveShadow = true;
  ground.renderOrder = -5;
  ground.userData.keepInFarLayer = true;
  group.add(ground);

  // 显式接管并关闭雪原盆地上的城市砖缝/暖黄街灯 wetGroundOverlay（对齐 northforest.js 与 world-engine.js:1140/1157）
  const wetGroundDisabledSentinel = new THREE.Group();
  wetGroundDisabledSentinel.name = 'requiem_basin_disable_city_wet_overlay';
  wetGroundDisabledSentinel.visible = false;
  wetGroundDisabledSentinel.userData = {
    isWetGroundOverlay: true,
    isWetGroundSheenOverlay: true,
    keepInFarLayer: true,
    update: null,
  };
  group.add(wetGroundDisabledSentinel);

  // 专属无砖缝冰川雪原微霜闪光覆盖层（显式声明 isWetGroundSheenOverlay / isWetGroundOverlay，
  // 杜绝 world-engine.js 在高山雪原注入城市地砖雨格与白色圆圈雨点印！并在主角双靴周边衰减杜绝脚下椭圆亮斑！）
  const frostSheenMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSparkle: { value: 0.22 },
      uSolarWarm: { value: 0.0 },
      uPlayerPos: { value: new THREE.Vector2(-4.0, 1.05) },
      uTint: { value: new THREE.Color(0x7eb8ec) },
      uWarmTint: { value: new THREE.Color(0xf6dfaa) },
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
      uniform float uSparkle;
      uniform float uSolarWarm;
      uniform vec2 uPlayerPos;
      uniform vec3 uTint;
      uniform vec3 uWarmTint;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 wp = vWorldPos.xz;
        // 玩家脚下柔和压暗屏蔽（彻底消除希尔维亚双靴下方任何发白椭圆亮斑！）
        float playerClear = smoothstep(0.65, 2.25, length(wp - uPlayerPos));

        // 风雕雪原克制冷银月光冰晶微泽（零网格、零砖缝、零圆圈）
        float driftSheen = 0.5 + 0.5 * sin(wp.x * 0.48 + wp.y * 0.85 + sin(wp.x * 0.19) * 1.8);
        float icePatch = smoothstep(0.55, 0.98, driftSheen) * 0.065;

        // 细密钻石霜尘微闪
        vec2 cell = floor(wp * 4.5);
        vec2 f = fract(wp * 4.5) - 0.5;
        float rnd = hash21(cell);
        float tw = pow(0.5 + 0.5 * sin(uTime * (1.2 + rnd * 2.2) + rnd * 6.2831), 7.0);
        float dotGlint = smoothstep(0.22, 0.0, length(f)) * step(0.84, rnd) * tw * 0.34;

        float backFade = smoothstep(-14.5, -6.5, wp.y);
        float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float edgeZ = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float alpha = (icePatch + dotGlint) * uSparkle * backFade * edgeX * edgeZ * playerClear;
        if (alpha < 0.004) discard;

        vec3 col = mix(uTint, uWarmTint, clamp(uSolarWarm * 0.65 + dotGlint * 0.30, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.22));
      }
    `,
  }));
  const glacialFrostSheen = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(62, 22, 1, 1)), frostSheenMat);
  glacialFrostSheen.rotation.x = -Math.PI * 0.5;
  glacialFrostSheen.position.set(0, 0.020, -4.2);
  glacialFrostSheen.renderOrder = -1;
  glacialFrostSheen.name = 'requiem_glacial_frost_sheen';
  glacialFrostSheen.userData.isWetGroundSheen = true;
  glacialFrostSheen.userData.isWetGroundSheenOverlay = true;
  glacialFrostSheen.userData.isWetGroundOverlay = true;
  glacialFrostSheen.userData.keepInFarLayer = true;
  glacialFrostSheen.userData.update = null;
  group.add(glacialFrostSheen);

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

  // 共享岩石 / 冰岩 / 古典大理石 / 雪地 / 锻铁 PBR 材质库（极北永夜高反差调校，强化手凿石缝凹凸颗粒感并压制过曝烧白）
  const basaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(1.48, 1.48),
    roughnessMap: stonePbrRough,
    color: 0x2c405e,
    emissive: new THREE.Color(0x0a172e),
    emissiveIntensity: 0.16,
    roughness: 0.96,
    metalness: 0.06,
    flatShading: true,
  }));
  const iceCliffMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: iceCrystalRough,
    color: 0x3b608e,
    emissive: new THREE.Color(0x102a52),
    emissiveIntensity: 0.28,
    roughness: 0.38,
    metalness: 0.12,
    transmission: 0,
    clearcoat: 0.68,
    flatShading: true,
  }));
  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: snowGroundMap,
    normalMap: snowGroundNorm,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: snowGroundRough,
    color: 0xaac4e0,
    emissive: new THREE.Color(0x122645),
    emissiveIntensity: 0.14,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const altarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(1.48, 1.48),
    roughnessMap: stonePbrRough,
    color: 0x9cb2cc,
    emissive: new THREE.Color(0x0c1b34),
    emissiveIntensity: 0.11,
    roughness: 0.96,
    metalness: 0.05,
  }));
  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: marblePbrMap,
    normalMap: marblePbrNorm,
    normalScale: new THREE.Vector2(1.18, 1.18),
    roughnessMap: marblePbrRough,
    color: 0xb2c6de,
    emissive: new THREE.Color(0x10223e),
    emissiveIntensity: 0.11,
    roughness: 0.86,
    metalness: 0.05,
  }));
  const reliefFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: reliefSteleTex.map,
    bumpMap: reliefSteleTex.bumpMap,
    bumpScale: 0.045,
    roughnessMap: marblePbrRough,
    color: 0xb0c6e0,
    emissive: new THREE.Color(0x102442),
    emissiveIntensity: 0.14,
    roughness: 0.72,
    metalness: 0.05,
  }));
  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: ironPbrRough,
    color: 0x263347,
    roughness: 0.42,
    metalness: 0.86,
  }));
  const warmBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xc89d58,
    emissive: new THREE.Color(0x3a260c),
    emissiveIntensity: 0.16,
    roughness: 0.34,
    metalness: 0.86,
  }));

  // 极北风暴永夜冷银月光侧逆光 + 幽蓝深空半球光（告别双倍过曝白天雪地，拔剑后渐燃为破晓晨曦！）
  const basinRimDirLight = new THREE.DirectionalLight(0x7cb6f2, 0.56);
  basinRimDirLight.position.set(-10, 18, -14);
  group.add(basinRimDirLight);
  const basinFillHemi = new THREE.HemisphereLight(0x3a64a3, 0x0d182e, 0.28);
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

  // 前景有机覆雪冰川岩簇（彻底淘汰六角蓝饼浮冰台！分布于画面左右边缘，中央视野 100% 通透）
  // 纯 clearcoat 冰晶 PBR（严禁使用无保护 transmission 导致离屏重渲染/黑块失真）
  const fgSharpIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: iceCrystalRough,
    emissiveMap: iceCrystalEmis,
    color: 0xccecff,
    emissive: new THREE.Color(0x2864b8),
    emissiveIntensity: 0.30,
    roughness: 0.12,
    metalness: 0.10,
    transmission: 0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.86,
  }));
  const fgSnowRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: snowGroundRough,
    emissive: new THREE.Color(0x243e66),
    emissiveIntensity: 0.26,
    roughness: 0.68,
    metalness: 0.05,
  }));

  // 有机覆雪冰川巨岩（严守左右前景框景带，中央 x ∈ [-5.8, +5.8] 全敞开！）
  const fgRockSpots = [
    [-18.8, 3.65, 1.48, 0.52, 0.96, 0.24, 101],
    [-12.8, 4.15, 1.24, 0.44, 0.84, -0.36, 202],
    [-6.65, 4.35, 1.12, 0.38, 0.78, 0.48, 303],
    [6.55,  4.38, 1.16, 0.40, 0.80, -0.32, 404],
    [12.85, 4.12, 1.32, 0.46, 0.88, 0.38, 505],
    [18.75, 3.58, 1.52, 0.54, 0.98, -0.26, 606],
  ];
  const fgCrystalMiniGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.12, 0.08, 0.28, 0.16);
  fgRockSpots.forEach(([x, z, sx, sy, sz, ry, sd], idx) => {
    const outcrop = new THREE.Group();
    outcrop.position.set(x, 0, z);
    outcrop.rotation.y = ry;
    outcrop.userData.keepInFarLayer = true;

    const mainBoulder = new THREE.Mesh(
      createOrganicSnowRockGeo(THREE, tracker, sx, sy, sz, sd),
      fgSnowRockMat
    );
    mainBoulder.position.y = 0.02;
    mainBoulder.receiveShadow = true;
    outcrop.add(mainBoulder);

    const sideBoulder = new THREE.Mesh(
      createOrganicSnowRockGeo(THREE, tracker, sx * 0.62, sy * 0.68, sz * 0.64, sd + 19),
      fgSnowRockMat
    );
    sideBoulder.position.set((idx % 2 === 0 ? -1 : 1) * sx * 0.58, 0.0, 0.18);
    sideBoulder.rotation.y = sd * 0.4;
    sideBoulder.receiveShadow = true;
    outcrop.add(sideBoulder);

    // 岩缝间自然探出 1-2 枚细小尖顶冰晶簇
    const sp = new THREE.Mesh(fgCrystalMiniGeo, fgSharpIceMat);
    sp.position.set((idx % 2 === 0 ? 1 : -1) * sx * 0.34, sy * 0.38, -0.10);
    sp.rotation.set(0.18, sd * 0.7, (idx % 2 === 0 ? -0.32 : 0.32));
    outcrop.add(sp);

    group.add(outcrop);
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

  // 断柱专属顶点积雪大理石材质（断口斜劈面克制覆霜，严防局部死白高光条！）
  const flutedColumnMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: marblePbrMap,
    normalMap: marblePbrNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: marblePbrRough,
    color: 0xc2d4e8,
    emissive: new THREE.Color(0x102240),
    emissiveIntensity: 0.10,
    roughness: 0.74,
    metalness: 0.04,
  }));

  /** 构造残缺凹槽古典断柱（阿提卡柱基 + 16 凹槽自然斜劈断柱 + 顶点积雪 + 可选倾倒断鼓） */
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

    const shaftH = Math.max(0.65, height - 0.50);
    const shaft = new THREE.Mesh(
      createFlutedBrokenColumnGeo(THREE, tracker, radius, shaftH, seed),
      flutedColumnMat
    );
    shaft.position.y = 0.48;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    cg.add(plinth, atticBase, shaft);

    if (typeof H.createContactShadowDecal === 'function') {
      cg.add(H.createContactShadowDecal(tracker, {
        w: radius * 4.4,
        d: radius * 4.4,
        opacity: 0.40,
        y: 0.012,
        color: 0x0d182b,
        shape: 'rect',
      }));
    }

    if (hasFallenDrum) {
      const drum = new THREE.Mesh(
        createFlutedBrokenColumnGeo(THREE, tracker, radius * 0.90, 0.92, seed + 29),
        flutedColumnMat
      );
      drum.position.set(drumDir * (radius * 2.15), radius * 0.58, 0.38);
      drum.rotation.set(Math.PI * 0.48, drumDir * 0.42, drumDir * 0.72);
      drum.castShadow = true;
      drum.receiveShadow = true;
      cg.add(drum);
      if (typeof H.createContactShadowDecal === 'function') {
        const drumShadow = H.createContactShadowDecal(tracker, {
          w: 1.25,
          d: radius * 3.4,
          opacity: 0.36,
          y: 0.012,
          color: 0x0d182b,
          shape: 'oval',
        });
        drumShadow.position.set(drumDir * (radius * 2.15), 0.012, 0.38);
        drumShadow.rotation.y = drumDir * 0.42;
        cg.add(drumShadow);
      }
    }

    parent.add(cg);
    return cg;
  }

  /** 构造哥特深浮雕纪念石碑（倒角台座 + 真正内凹哥特尖拱深框 + 立体太阳长枪浮雕 + 阳刻铭文） */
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

    // 哥特尖顶实心背板（ExtrudeGeometry）
    const sh = new THREE.Shape();
    sh.moveTo(-0.54, 0);
    sh.lineTo(-0.54, 1.38);
    sh.quadraticCurveTo(-0.48, 1.90, 0, 2.18);
    sh.quadraticCurveTo(0.48, 1.90, 0.54, 1.38);
    sh.lineTo(0.54, 0);
    sh.closePath();
    const slabGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: 0.20,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.036,
    }));
    slabGeo.translate(0, 0.38, -0.14);
    slabGeo.computeVertexNormals();
    const slabMesh = new THREE.Mesh(slabGeo, carvedMarbleMat);
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;

    // 前凸 3D 哥特尖拱石龛深框（真实镂空拱洞形成物理立体进深与阴影！）
    const frameShape = new THREE.Shape();
    frameShape.moveTo(-0.53, 0.06);
    frameShape.lineTo(-0.53, 1.38);
    frameShape.quadraticCurveTo(-0.46, 1.88, 0, 2.14);
    frameShape.quadraticCurveTo(0.46, 1.88, 0.53, 1.38);
    frameShape.lineTo(0.53, 0.06);
    frameShape.closePath();
    const archHole = new THREE.Path();
    archHole.moveTo(-0.37, 0.18);
    archHole.lineTo(-0.37, 1.32);
    archHole.quadraticCurveTo(-0.31, 1.72, 0, 1.92);
    archHole.quadraticCurveTo(0.31, 1.72, 0.37, 1.32);
    archHole.lineTo(0.37, 0.18);
    archHole.closePath();
    frameShape.holes.push(archHole);
    const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.085,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.022,
      bevelThickness: 0.022,
    }));
    frameGeo.translate(0, 0.38, 0.055);
    frameGeo.computeVertexNormals();
    const frameMesh = new THREE.Mesh(frameGeo, altarStoneMat);
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;

    // 内凹碑面深浮雕铭板（嵌入石龛内部）
    const reliefPlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.84, 1.56)), reliefFaceMat);
    reliefPlate.position.set(0, 1.24, 0.082);

    // 龛内立体 3D 石雕日轮长枪浮雕凸饰
    const bossRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.022, 8, 20)), carvedMarbleMat);
    bossRing.position.set(0, 1.66, 0.105);
    const bossLance = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.44, 0.032)), carvedMarbleMat);
    bossLance.position.set(0, 1.64, 0.108);
    const bossCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.032, 0.030)), carvedMarbleMat);
    bossCross.position.set(0, 1.66, 0.108);

    // 两侧微缩哥特壁柱与尖塔饰冠
    for (const sx of [-0.56, 0.56]) {
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.072, 1.48, 10)), altarStoneMat);
      col.position.set(sx, 1.12, 0.09);
      const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.092, 0.28, 6)), carvedMarbleMat);
      cap.position.set(sx, 1.98, 0.09);
      sg.add(col, cap);
    }
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), warmBrassMat);
    finial.scale.set(0.75, 1.48, 0.75);
    finial.position.set(0, 2.66, 0);

    sg.add(baseLow, baseMid, slabMesh, frameMesh, reliefPlate, bossRing, bossLance, bossCross, finial);
    if (typeof H.createContactShadowDecal === 'function') {
      sg.add(H.createContactShadowDecal(tracker, {
        w: 2.15,
        d: 1.48,
        opacity: 0.40,
        y: 0.012,
        color: 0x0d182b,
        shape: 'rect',
      }));
    }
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
      emissiveIntensity: 1.08,
      roughness: 0.16,
      metalness: 0.05,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.11, 0.34, 6)), glassMat);
    glass.position.y = -0.52;
    const bottomCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.16, 6)), forgedIronMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.y = -0.76;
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
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.52;
    halo.scale.set(1.75, 1.75, 1);

    cagePivot.add(chain, hood, glass, bottomCap, halo);
    lg.add(plinth, ironFoot, pole, midCollar, armMesh, scrollBrace, postFinial, cagePivot);
    if (typeof H.createContactShadowDecal === 'function') {
      lg.add(H.createContactShadowDecal(tracker, {
        w: 0.96,
        d: 0.96,
        opacity: 0.38,
        y: 0.012,
        color: 0x0d182b,
        shape: 'oval',
      }));
    }
    parent.add(lg);
    stormLanterns.push({ pivot: cagePivot, glassMat, haloMat, phase: stormLanterns.length * 1.57, warm });
    return lg;
  }

  // =========================================================================
  // 中央安魂纪念石环（5 根残缺凹槽古典断柱 + 3 座深雕石碑 + 3 盏疏朗哥特风灯）
  // 彻底拉开右中与后弧全部石碑、断柱、铭碑与风灯安全间距（>= 1.6m 零互插！）
  // =========================================================================
  const memorialRingGroup = new THREE.Group();
  group.add(memorialRingGroup);

  const brokenColSpecs = [
    { x: -4.15, z: -4.55, radius: 0.34, height: 2.55, seed: 11, hasFallenDrum: true, drumDir: 1 },
    { x: -1.65, z: -4.72, radius: 0.36, height: 2.22, seed: 23, hasFallenDrum: false, drumDir: 1 },
    { x: 0.72,  z: -4.65, radius: 0.34, height: 1.58, seed: 37, hasFallenDrum: false, drumDir: 1 },
    { x: 3.65,  z: -4.38, radius: 0.35, height: 2.32, seed: 61, hasFallenDrum: true, drumDir: 1 },
    { x: 6.15,  z: -4.45, radius: 0.35, height: 2.46, seed: 73, hasFallenDrum: false, drumDir: 1 },
  ];
  brokenColSpecs.forEach((spec) => buildBrokenFlutedColumn(memorialRingGroup, spec));

  // 3 座哥特深浮雕安魂石碑（彻底拉开右中与 props 铭碑间距，零密集互插！）
  const reliefSteleSpecs = [
    { x: -2.85, z: -3.55, rotY: 0.30, scale: 0.88 },
    { x: 2.35,  z: -3.65, rotY: -0.24, scale: 0.88 },
    { x: 10.65, z: -3.05, rotY: -0.34, scale: 0.86 },
  ];
  reliefSteleSpecs.forEach((sp) => buildCarvedReliefStele(memorialRingGroup, sp));

  // 3 盏疏朗控曝欧式哥特圣所锻铁风灯（中右弯头路灯右移 +0.74m 至 x=1.66 且微调朝向，暖光灯头完整露于深蓝战旗外侧且避让右侧石碑！）
  const stormLanternSpecs = [
    { x: -8.35, z: -1.55, height: 2.65, rotY: 0.62, warm: true },
    { x: 1.66,  z: -2.98, height: 2.78, rotY: -2.10, warm: true },
    { x: 9.15,  z: -1.68, height: 2.68, rotY: -2.35, warm: true },
  ];
  stormLanternSpecs.forEach((sp) => buildWroughtIronStormLantern(memorialRingGroup, sp));

  // =========================================================================
  // 阶段 1 & 3 · 34 组天然尖顶多面魔晶矿脉（所有晶柱皆含六面锐尖晶冠；低位晶簇稳嵌雪岩底座；
  // 依赖远山崖壁的高位晶簇标 isCliffDependent，当 far.js 隐藏山墙时同步隐藏零悬浮！）
  // =========================================================================
  const crystalMainSpireGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.38, 0.25, 1.82, 0.88);
  const crystalSideSpireGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.28, 0.18, 1.25, 0.68);
  const crystalBaseRockGeo = createOrganicSnowRockGeo(THREE, tracker, 1.12, 0.52, 0.95, 77);

  const cliffCrystalNodes = [];
  const crystalPositions = [
    // 后方中景崖壁（依托 innerAlpineRidge，far.js 启用全景时自动可逆隐藏）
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
    // 贴地稳嵌实心覆雪岩座的 10 组真实低位魔晶矿簇（y = 0 接地零悬浮，全设真实尖晶顶）
    [-19.6, 0.0, -3.6, 1.05, 0.32],
    [-16.4, 0.0, -5.8, 0.96, 0.24],
    [-12.4, 0.0, -7.6, 1.02, -0.22],
    [-8.6,  0.0, -8.8, 1.04, 0.20],
    [-4.8,  0.0, -9.8, 0.94, -0.18],
    [4.2,   0.0, -9.6, 0.98, 0.22],
    [8.2,   0.0, -8.8, 1.06, -0.24],
    [12.8,  0.0, -7.2, 1.05, 0.24],
    [16.8,  0.0, -5.2, 1.15, -0.28],
    [19.8,  0.0, -3.4, 1.12, -0.34],
    // 高崖远景巨型矿晶带（依托 outerAlpineRidge，far.js 启用全景时自动可逆隐藏）
    [-15.5, 7.0, -14.2, 1.75, 0.2],
    [-9.0, 7.8, -15.5, 1.85, -0.22],
    [-2.0, 8.3, -16.0, 1.9, 0.15],
    [5.2, 8.5, -16.2, 1.95, -0.18],
    [12.4, 7.6, -15.2, 1.8, 0.25],
    [18.8, 6.8, -13.6, 1.7, -0.28],
  ];

  crystalPositions.forEach(([x, y, z, sc, tilt], idx) => {
    const cg = new THREE.Group();
    const isCliffDependent = y > 0.5;
    cg.userData.isCliffCrystal = true;
    cg.userData.isCliffDependent = isCliffDependent;

    const isVioletVein = idx % 3 === 1;
    const baseDormantEmissive = (isVioletVein ? deadVioletEmissiveCol : deadEmissiveCol).clone();
    const mat = tracker.mat(new THREE.MeshPhysicalMaterial({
      map: crystalCrackTex,
      normalMap: iceCrystalNorm,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: iceCrystalRough,
      color: deadCrystalCol.clone(),
      emissive: baseDormantEmissive,
      emissiveIntensity: 0.46,
      roughness: 0.20,
      metalness: 0.18,
      transmission: 0,
      clearcoat: 0.92,
      flatShading: true,
    }));

    // 贴地晶簇必须稳嵌于真实覆雪岩座之上（杜绝平底孤桩或悬空！）
    if (!isCliffDependent) {
      const rockBed = new THREE.Mesh(crystalBaseRockGeo, fgSnowRockMat);
      rockBed.scale.set(sc * 1.05, sc * 0.85, sc * 0.95);
      rockBed.position.set(0, 0.02, 0);
      rockBed.rotation.y = idx * 0.95;
      rockBed.receiveShadow = true;
      cg.add(rockBed);
    }

    const baseLift = isCliffDependent ? 0 : 0.18 * sc;
    const mainShard = new THREE.Mesh(crystalMainSpireGeo, mat);
    mainShard.position.y = baseLift;
    mainShard.scale.setScalar(sc);
    mainShard.rotation.set(0.06, idx * 0.7, tilt);
    cg.add(mainShard);

    const sideA = new THREE.Mesh(crystalSideSpireGeo, mat);
    sideA.position.set(0.34 * sc, baseLift + 0.04, 0.18 * sc);
    sideA.rotation.set(0.22, 0.5, tilt - 0.36);
    sideA.scale.setScalar(sc * 0.76);
    cg.add(sideA);

    const sideB = new THREE.Mesh(crystalSideSpireGeo, mat);
    sideB.position.set(-0.32 * sc, baseLift + 0.02, -0.14 * sc);
    sideB.rotation.set(-0.18, -0.4, tilt + 0.40);
    sideB.scale.setScalar(sc * 0.64);
    cg.add(sideB);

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

  // 崖壁幽蓝极光补光灯（永夜保持深邃冷调，拔剑后随 34 组矿脉波次重燃照亮全场）
  const auroraFillLight = new THREE.PointLight(0x3b8ce0, 0.95, 54, 1.35);
  auroraFillLight.position.set(0, 11.5, -5.5);
  group.add(auroraFillLight);

  // =========================================================================
  // 阶段 3 · 自定义 GLSL 天穹：极北永夜风暴深蓝黑云（拔剑劈开白金破晓云裂！）+ 幽蓝极光垂幕
  // =========================================================================
  const stormCloudMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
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
        float n1 = fbm(vec2(uv.x * 5.2 + uTime * 0.032, uv.y * 3.0 - uTime * 0.018));
        float n2 = fbm(vec2(uv.x * 10.2 - uTime * 0.048, uv.y * 5.8 + n1 * 1.4));
        float cloud = smoothstep(0.18, 0.84, n1 * 0.62 + n2 * 0.48);

        // 圣剑破暗时在 x ≈ 0.557（精确对齐圣剑 x=4.8）硬生生劈开一道贯穿云幕的炽白天光裂缝
        float seamX = 0.557 + (n1 - 0.5) * 0.042;
        float distSeam = abs(uv.x - seamX);
        float riftWidth = uSplit * 0.145;
        float riftClear = smoothstep(riftWidth * 0.25, riftWidth + 0.055, distSeam);
        float riftRim = exp(-pow((distSeam - riftWidth * 0.62) * 14.0, 2.0)) * uSplit;
        float coreSky = exp(-distSeam * distSeam * 110.0) * uSplit;

        // 真正极北永夜深蓝黑云 + 云底冷银月光与幽蓝极光折射边
        vec3 darkCloud = mix(vec3(0.05, 0.09, 0.18), vec3(0.025, 0.045, 0.105), uNightFactor);
        vec3 rimCloud = mix(vec3(0.16, 0.28, 0.46), vec3(0.10, 0.20, 0.38), uNightFactor);
        vec3 col = mix(darkCloud, rimCloud, n2 * 0.58);
        // 幽蓝极光渗透云隙微光
        float auroraSeep = smoothstep(0.56, 0.88, n1) * (1.0 - uv.y * 0.5) * uNightFactor;
        col += vec3(0.08, 0.26, 0.44) * auroraSeep * 0.42;

        // 闪电照亮云层
        col += vec3(0.42, 0.62, 0.94) * uLightning * (0.35 + n2 * 0.72);
        // 太阳白金裂云边缘灼光（仅拔剑破晓出现）
        col += vec3(0.98, 0.88, 0.68) * riftRim * 1.25;
        col += vec3(1.0, 0.96, 0.88) * coreSky * 1.45;

        float edgeFade = smoothstep(0.0, 0.26, uv.y) * smoothstep(1.0, 0.78, uv.y)
                       * smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x);
        float alpha = clamp(cloud * edgeFade * (0.78 * riftClear + riftRim * 0.58 + coreSky * 0.50) * (0.32 + 0.68 * uNightFactor), 0.0, 0.86);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const stormCloudMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(92, 16, 1, 1)), stormCloudMat);
  stormCloudMesh.position.set(0, 12.2, -24.5);
  stormCloudMesh.rotation.x = 0.18;
  stormCloudMesh.renderOrder = -6;
  stormCloudMesh.userData.keepInFarLayer = true;
  stormCloudMesh.userData.isStormCloud = true;
  group.add(stormCloudMesh);

  // 永夜苍穹飘逸幽蓝/冰青极光垂幕（夜风暴即现冷冽极光，拔剑破晓后跃升为璀璨神圣极光！）
  const auroraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.34 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(uv.x * 9.0) * 2.2;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float wave = sin(vUv.x * 14.0 + uTime * 0.55) * 0.5 + 0.5;
        float ribbon1 = sin(vUv.x * 28.0 - uTime * 0.85 + sin(vUv.y * 4.5 + vUv.x * 6.0)) * 0.5 + 0.5;
        float ribbon2 = cos(vUv.x * 19.0 + uTime * 0.42 - vUv.y * 3.2) * 0.5 + 0.5;
        float curtain = (pow(ribbon1, 2.2) * 0.65 + pow(ribbon2, 2.6) * 0.35) * (0.45 + 0.55 * wave);
        float vMask = smoothstep(0.0, 0.30, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
        float hMask = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        vec3 col = mix(vec3(0.08, 0.58, 0.92), vec3(0.24, 0.86, 0.94), smoothstep(0.1, 0.72, vUv.y));
        col = mix(col, vec3(0.55, 0.78, 1.0), smoothstep(0.55, 0.95, vUv.y) * 0.55);
        float alpha = clamp(curtain * vMask * hMask * uIntensity, 0.0, 0.72);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const auroraCurtain = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(76, 13, 46, 6)), auroraMat);
  auroraCurtain.position.set(0, 10.6, -26.5);
  auroraCurtain.renderOrder = -7;
  auroraCurtain.userData.keepInFarLayer = true;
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

  // 盆地中央地脉裂口外围：马蹄形多阶倒角安魂石坛缘石（北/东/西三面环抱 + 柔和融雪/冰霜过渡裙边！）
  const riftCurbArcSegs = 9;
  for (let i = 0; i < riftCurbArcSegs; i++) {
    const t = i / (riftCurbArcSegs - 1);
    const a = Math.PI * 0.96 + t * Math.PI * 1.08; // 环绕裂口西-北-东半环
    const rLow = 2.74;
    const rHigh = 2.34;
    const lx = Math.cos(a) * rLow * 1.12;
    const lz = Math.sin(a) * rLow * 0.72;
    const curbLow = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.50, 0.16, 0.028), altarStoneMat);
    curbLow.scale.set(1.18, 1, 0.64);
    curbLow.position.set(lx, 0.0, lz);
    curbLow.rotation.y = -a + Math.PI * 0.5;
    curbLow.receiveShadow = true;
    riftGroup.add(curbLow);

    // 残碑基座边缘柔和融雪/冰霜过渡裙边（消除石块与雪地生硬切线）
    const skirtDrift = new THREE.Mesh(
      createSculptedSnowdriftDaisGeo(THREE, tracker, 0.68, 0.44, 0.11, 140 + i * 13),
      snowCapMat
    );
    skirtDrift.position.set(lx * 1.06, -0.01, lz * 1.06);
    skirtDrift.rotation.y = -a + Math.PI * 0.5;
    skirtDrift.receiveShadow = true;
    riftGroup.add(skirtDrift);

    if (i % 2 === 0 || (i > 1 && i < riftCurbArcSegs - 2)) {
      const curbTop = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.40, 0.14, 0.025), carvedMarbleMat);
      curbTop.scale.set(1.12, 1, 0.56);
      curbTop.position.set(lx, 0.145, lz);
      curbTop.rotation.y = -a + Math.PI * 0.5 + (i === 4 ? 0.06 : 0);
      curbTop.receiveShadow = true;
      riftGroup.add(curbTop);
    }
  }

  // 裂口外缘崩裂玄岩块（严格拉开与灰白弧形残碑、诺曼底披风及军枪旗座的安全净距 >= 0.28m，零互插切入！）
  const riftRocks = [
    [-4.45, 0.02, 0.98, 0.58, 0.24, 0.42, 0.18],
    [-3.15, 0.02, -2.92, 0.64, 0.28, 0.44, -0.24],
    [3.15,  0.02, -2.88, 0.62, 0.26, 0.42, 0.26],
    [4.40,  0.02, 0.94, 0.56, 0.22, 0.40, -0.20],
  ];
  riftRocks.forEach(([x, y, z, sx, sy, sz, rz], ri) => {
    const rk = new THREE.Mesh(
      createOrganicSnowRockGeo(THREE, tracker, sx, sy, sz, 211 + ri * 17),
      basaltMat
    );
    rk.position.set(x, y, z);
    rk.rotation.set(0.08, x * 0.6, rz);
    rk.receiveShadow = true;
    riftGroup.add(rk);
  });

  // 裂口旁致敬老将诺曼底的层叠垂坠冻霜披风与可辨面甲骑士盔（远离残碑与黑岩，独享洁净雪坡）
  const normandyCloakMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0xd8e4f4,
    emissive: new THREE.Color(0x0d1d38),
    emissiveIntensity: 0.14,
    roughness: 0.82,
    metalness: 0.06,
  }));
  const iceShellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xaad6f8,
    roughness: 0.16,
    metalness: 0.08,
    transmission: 0,
    clearcoat: 0.92,
    transparent: true,
    opacity: 0.34,
  }));
  const memorialMound = new THREE.Group();
  memorialMound.position.set(-1.32, 0, -0.18);

  // 1) 多重垂坠褶皱冻霜披风主体 + 肩部暗金军徽披风扣
  const cloakMesh = new THREE.Mesh(createDrapedCloakGeo(THREE, tracker), normandyCloakMat);
  cloakMesh.position.set(0.06, 0.01, -0.02);
  cloakMesh.rotation.y = 0.28;
  cloakMesh.castShadow = true;
  cloakMesh.receiveShadow = true;

  const cloakClasp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.068, 0.024, 12)), warmBrassMat);
  cloakClasp.position.set(-0.22, 0.34, -0.14);
  cloakClasp.rotation.set(0.32, 0.18, -0.25);

  // 2) 紧贴迎风披风褶皱的薄层透冰霜壳（绝不堆成土豆块）
  const rimeVeil = new THREE.Mesh(createDrapedCloakGeo(THREE, tracker), iceShellMat);
  rimeVeil.position.set(0.10, 0.035, -0.04);
  rimeVeil.scale.set(0.76, 0.92, 0.72);
  rimeVeil.rotation.y = 0.28;

  // 3) 精雕可辨面甲骑士头盔（穹顶钢盔 + 脊冠 + 尖喙铰接面甲与深邃眼缝 + 护颈铁领）
  const helmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b8ea8,
    emissive: new THREE.Color(0x132440),
    emissiveIntensity: 0.14,
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: ironPbrRough,
    roughness: 0.38,
    metalness: 0.84,
  }));
  const visorSlitMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x050a14 }));
  const normandyHelm = new THREE.Group();
  normandyHelm.position.set(-0.46, 0.20, 0.20);
  normandyHelm.rotation.set(0.14, 0.62, 0.36);

  // 盔顶主壳（车床旋削萨莱特/闭盔轮廓）
  const helmProfile = [
    new THREE.Vector2(0.002, 0.24),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.185, 0.14),
    new THREE.Vector2(0.205, 0.03),
    new THREE.Vector2(0.195, -0.07),
    new THREE.Vector2(0.225, -0.14),
  ];
  const helmSkull = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(helmProfile, 18)), helmMat);
  helmSkull.castShadow = true;

  // 头盔中线锻钢脊冠（Comb）
  const combShape = new THREE.Shape();
  combShape.moveTo(-0.18, 0.02);
  combShape.quadraticCurveTo(0, 0.30, 0.18, 0.04);
  combShape.quadraticCurveTo(0, 0.22, -0.18, 0.02);
  const helmComb = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(combShape, { depth: 0.024, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 })),
    helmMat
  );
  helmComb.rotation.y = Math.PI * 0.5;
  helmComb.position.set(-0.012, 0.0, 0);

  // 尖喙前凸护面甲（Beaked Visor）+ 清晰黑暗眼缝（Ocularium）+ 眉箍黄铜饰带
  const visorGeo = tracker.geo(new THREE.ConeGeometry(0.17, 0.24, 6));
  visorGeo.rotateX(Math.PI * 0.5);
  const helmVisor = new THREE.Mesh(visorGeo, helmMat);
  helmVisor.scale.set(0.95, 0.68, 1.0);
  helmVisor.position.set(0, 0.015, 0.14);

  const eyeSlit = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.024, 0.08)), visorSlitMat);
  eyeSlit.position.set(0, 0.055, 0.175);

  const browBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.198, 0.011, 6, 20)), warmBrassMat);
  browBand.rotation.x = Math.PI * 0.5;
  browBand.position.y = 0.075;

  const gorgetRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.014, 6, 20)), warmBrassMat);
  gorgetRim.rotation.x = Math.PI * 0.5;
  gorgetRim.position.y = -0.135;

  normandyHelm.add(helmSkull, helmComb, helmVisor, eyeSlit, browBand, gorgetRim);
  memorialMound.add(cloakMesh, cloakClasp, rimeVeil, normandyHelm);
  riftGroup.add(memorialMound);

  // 诺曼底军枪八角石雕/冰铸基座（端正锚入裂口地脉，彻底消除青蓝旗杆套歪斜擦穿黑岩！）
  const spearSocketGroup = new THREE.Group();
  spearSocketGroup.position.set(0.15, 0, 0);
  const spearOctBase = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 0.44, 0.22, 0.032), altarStoneMat);
  spearOctBase.receiveShadow = true;
  const spearIceCap = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 0.32, 0.18, 0.026), iceCliffMat);
  spearIceCap.position.y = 0.20;
  const spearIronSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.16, 0.28, 8)), forgedIronMat);
  spearIronSleeve.position.y = 0.44;
  const spearGoldCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.018, 8, 16)), warmBrassMat);
  spearGoldCollar.rotation.x = Math.PI * 0.5;
  spearGoldCollar.position.y = 0.56;
  const spearFrostSkirt = new THREE.Mesh(createSculptedSnowdriftDaisGeo(THREE, tracker, 0.62, 0.58, 0.12, 307), snowCapMat);
  spearFrostSkirt.position.y = -0.01;
  spearSocketGroup.add(spearOctBase, spearIceCap, spearIronSleeve, spearGoldCollar, spearFrostSkirt);
  riftGroup.add(spearSocketGroup);

  // 诺曼底钉入八角石雕旗座的重铁军枪 + 冻成硬铁片状的深蓝燕尾战旗（端正威严，绝不歪斜穿岩！）
  const spearPivot = new THREE.Group();
  spearPivot.position.set(0.15, 0.0, 0.0);
  spearPivot.rotation.set(0.018, 0.10, -0.025);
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
  spearShaft.position.y = 2.35;
  spearShaft.castShadow = true;
  spearPivot.add(spearShaft);

  // 稳稳插入八角石雕旗座卡槽内的锻钢枪踵（不再露斜擦黑岩！）
  const spearTip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.056, 0.42, 8)), forgedIronMat);
  spearTip.position.y = 0.28;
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
    hangRing.rotation.y = Math.PI * 0.5;
    hangRing.position.set(0.22 + r * 0.36, 4.38, 0.02);
    spearPivot.add(hangRing);
  }
  const spearFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.15, 0)), spearBladeMat);
  spearFinial.scale.set(0.85, 1.55, 0.85);
  spearFinial.position.y = 4.72;
  spearPivot.add(bannerCrossArm, crossArmTip, spearFinial);

  // 冻成坚硬褶皱织布的深蓝战旗（升级接入 GPT 二次元 banner_wind_altar，保留硬折轮廓、高频冷颤与冰霜封印发光联动！）
  const windBannerArtTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('banner_wind_altar')
    : null;
  if (windBannerArtTex) {
    windBannerArtTex.wrapS = THREE.ClampToEdgeWrapping;
    windBannerArtTex.wrapT = THREE.ClampToEdgeWrapping;
    windBannerArtTex.repeat.set(1, 1);
    windBannerArtTex.offset.set(0, 0);
    windBannerArtTex.anisotropy = Math.max(windBannerArtTex.anisotropy || 1, 8);
  }
  const iceBannerArtTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('banner_asra_ice')
    : null;
  if (iceBannerArtTex) {
    iceBannerArtTex.wrapS = THREE.ClampToEdgeWrapping;
    iceBannerArtTex.wrapT = THREE.ClampToEdgeWrapping;
    iceBannerArtTex.repeat.set(1, 1);
    iceBannerArtTex.offset.set(0, 0);
    iceBannerArtTex.anisotropy = Math.max(iceBannerArtTex.anisotropy || 1, 8);
  }
  // 将旗面局部原点精确移至顶边套环中点（y ∈ [-2.72, 0]），顶边 vNorm=0 处 Z 偏移严格为 0，任意旋转帧锁死横杆！
  const bannerGeo = tracker.geo(new THREE.PlaneGeometry(1.40, 2.72, 12, 16));
  bannerGeo.translate(0, -1.36, 0);
  const bPos = bannerGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    const uNorm = (bx + 0.70) / 1.40;
    const vNorm = Math.max(0, Math.min(1, -by / 2.72)); // 0 top rod .. 1 bottom hem
    const pinEnv = Math.pow(vNorm, 1.15);
    const fold = (Math.sin(uNorm * Math.PI * 3.0) * 0.12 + Math.cos(by * 2.4) * 0.055) * pinEnv;
    const windBillow = (vNorm * vNorm * 0.22 + uNorm * 0.10 * vNorm) * pinEnv;
    bPos.setZ(i, fold + windBillow);
  }
  bannerGeo.computeVertexNormals();
  const mainBannerMap = windBannerArtTex || bannerTex;
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mainBannerMap,
    normalMap: (windBannerArtTex && windBannerArtTex.userData && windBannerArtTex.userData.normalMap) || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: (windBannerArtTex && windBannerArtTex.userData && windBannerArtTex.userData.roughnessMap) || null,
    alphaTest: windBannerArtTex ? 0 : 0.35,
    roughness: 0.56,
    metalness: 0.16,
    side: THREE.DoubleSide,
    emissiveMap: windBannerArtTex || null,
    emissive: new THREE.Color(0x102952),
    emissiveIntensity: 0.24,
  }));
  const iceFlagMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: iceBannerArtTex || bannerTex,
    normalMap: (iceBannerArtTex && iceBannerArtTex.userData && iceBannerArtTex.userData.normalMap) || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: (iceBannerArtTex && iceBannerArtTex.userData && iceBannerArtTex.userData.roughnessMap) || null,
    alphaTest: iceBannerArtTex ? 0 : 0.35,
    roughness: 0.60,
    metalness: 0.14,
    side: THREE.DoubleSide,
    emissiveMap: iceBannerArtTex || null,
    emissive: new THREE.Color(0x102952),
    emissiveIntensity: 0.16,
  }));
  const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
  bannerMesh.position.set(0.76, 4.38, 0.02);
  bannerMesh.rotation.set(0.06, 0, 0);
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

  // 自然风蚀雕塑雪丘祭台 + 半埋古代圆弧石环 + 六面尖顶冰晶簇 + 插雪处深蓝暗影凹坑与放射状冰裂纹！
  const pureSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: snowGroundMap,
    normalMap: snowGroundNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: snowGroundRough,
    color: 0xb8cee6,
    emissive: new THREE.Color(0x132645),
    emissiveIntensity: 0.14,
    roughness: 0.72,
    metalness: 0.04,
  }));
  // 半埋雪中的古老风化环形石坛边沿（单阶低矮圆弧，自然露出雪坡边缘）
  const buriedRing = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.42, 1.56, 0.22, 24)),
    altarStoneMat
  );
  buriedRing.position.set(0, 0.09, 0);
  buriedRing.receiveShadow = true;
  const daisGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.43, 0.018, 8, 32)), warmBrassMat);
  daisGoldTrim.rotation.x = Math.PI * 0.5;
  daisGoldTrim.position.y = 0.19;

  // 有机流畅的风雕雪堆主丘与二级雪丘（平滑顶点着色雪瓷高光）
  const snowDriftMain = new THREE.Mesh(
    createSculptedSnowdriftDaisGeo(THREE, tracker, 1.52, 1.36, 0.78, 42),
    pureSnowMat
  );
  snowDriftMain.position.set(0.02, 0.0, -0.02);
  snowDriftMain.receiveShadow = true;
  const snowDriftShoulder = new THREE.Mesh(
    createSculptedSnowdriftDaisGeo(THREE, tracker, 1.05, 0.92, 0.46, 89),
    pureSnowMat
  );
  snowDriftShoulder.position.set(-0.52, 0.0, 0.24);
  snowDriftShoulder.receiveShadow = true;
  swordShrineGroup.add(buriedRing, daisGoldTrim, snowDriftMain, snowDriftShoulder);

  // 圣剑插雪处：深蓝暗影凹坑与放射状冰裂纹贴合曲面（强化圣剑坠地扎雪的史诗重量感！）
  const impactCrackMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: {
      uGlow: { value: 0.35 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uGlow;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);

        // 中心剑孔深蓝暗影凹坑
        float pit = exp(-r * r * 11.5);
        // 9 道不规则放射状冰裂纹 + 次级岔裂
        float jag = sin(r * 18.0 + ang * 3.0) * 0.12 + cos(r * 28.0 - ang * 2.0) * 0.06;
        float spoke = abs(sin((ang + jag) * 4.5));
        float crackLine = smoothstep(0.11, 0.015, spoke) * smoothstep(0.08, 0.24, r) * (1.0 - smoothstep(0.58, 0.98, r));
        float ringFracture = exp(-pow((r - 0.38 - sin(ang * 5.0) * 0.04) * 14.0, 2.0)) * 0.65;
        float crack = clamp(crackLine + ringFracture, 0.0, 1.0);

        vec3 pitCol = vec3(0.03, 0.08, 0.20);
        vec3 crackDark = vec3(0.05, 0.16, 0.38);
        vec3 crackRim = vec3(0.42, 0.78, 0.98) * (0.65 + uGlow * 0.55);
        vec3 col = mix(pitCol, crackDark, crack * 0.7);
        col += crackRim * pow(crack, 2.2) * 0.65;

        float alpha = clamp(pit * 0.78 + crack * 0.74, 0.0, 0.88) * (1.0 - smoothstep(0.75, 1.0, r));
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const impactCrackGeo = tracker.geo(new THREE.CircleGeometry(0.92, 32));
  impactCrackGeo.rotateX(-Math.PI * 0.5);
  const icPos = impactCrackGeo.attributes.position;
  for (let i = 0; i < icPos.count; i++) {
    const ix = icPos.getX(i);
    const iz = icPos.getZ(i);
    const rr = Math.hypot(ix, iz);
    // 紧贴雪丘弧度下弯，中心略微下陷形成真实插雪凹坑
    const domeDrop = -rr * rr * 0.26 - Math.exp(-rr * rr * 14.0) * 0.05;
    icPos.setY(i, domeDrop);
  }
  icPos.needsUpdate = true;
  const impactCrackMesh = new THREE.Mesh(impactCrackGeo, impactCrackMat);
  impactCrackMesh.position.set(-0.08, 0.77, 0.02);
  impactCrackMesh.renderOrder = 3;
  swordShrineGroup.add(impactCrackMesh);

  // 7 枚天然六面锐尖透明冰晶簇环绕雪丘斜立（真尖晶冠，告别歪 5 边圆锥）
  const shrineCrystalGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.14, 0.095, 0.48, 0.30);
  const shrineCrystalSpecs = [
    [-0.92, 0.18, -0.42, 1.05, -0.22, 0.4, 0.36],
    [-0.58, 0.30, -0.78, 0.88, -0.35, 1.1, 0.22],
    [0.86,  0.22, -0.52, 1.12, -0.28, -0.6, -0.38],
    [0.98,  0.16, 0.32,  0.86, 0.22,  0.8, -0.44],
    [-0.84, 0.18, 0.46,  0.80, 0.26, -1.2, 0.42],
    [0.34,  0.42, -0.68, 0.72, -0.32, 0.2, -0.18],
    [-0.28, 0.44, 0.62,  0.66, 0.30,  2.1, 0.16],
  ];
  shrineCrystalSpecs.forEach(([cx, cy, cz, sc, rx, ry, rz]) => {
    const cr = new THREE.Mesh(shrineCrystalGeo, fgSharpIceMat);
    cr.position.set(cx, cy, cz);
    cr.scale.setScalar(sc);
    cr.rotation.set(rx, ry, rz);
    swordShrineGroup.add(cr);
  });

  // 圣剑「索尔希里奥多」精雕本体（冷钢拉丝立体剑脊 + 控曝 <= 0.82 告别死白 + 弯曲哥特圣翼护手 + 螺旋缠柄！）
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, 0.72, 0);
  swordPivot.rotation.set(0.08, -0.18, 0.24);
  swordShrineGroup.add(swordPivot);

  const bladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: brushedBladeTex,
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: ironPbrRough,
    color: 0xdce9f7,
    emissive: new THREE.Color(0x88b8ea),
    emissiveIntensity: 0.38,
    roughness: 0.24,
    metalness: 0.86,
    transmission: 0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  }));
  const bladeRidgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f2ff,
    emissive: new THREE.Color(0x7cb8f0),
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.92,
  }));
  const sunGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0be72,
    emissive: new THREE.Color(0x9a6d1a),
    emissiveIntensity: 0.26,
    roughness: 0.26,
    metalness: 0.90,
  }));
  const hiltSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x223456,
    emissive: new THREE.Color(0x0f1d38),
    emissiveIntensity: 0.16,
    roughness: 0.56,
    metalness: 0.28,
  }));
  const sunJewelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffeeb8,
    emissive: new THREE.Color(0xd99420),
    emissiveIntensity: 0.68,
    roughness: 0.08,
    metalness: 0.12,
    transmission: 0,
    clearcoat: 1.0,
  }));

  // 1) 菱形四斜面冷钢拉丝剑身（带清晰立体中央剑脊与锋利菱尖，告别过曝死白！）
  const bladeMesh = new THREE.Mesh(createSolHeliodorBladeGeo(THREE, tracker), bladeMat);
  bladeMesh.castShadow = true;
  swordPivot.add(bladeMesh);

  // 立体锐利冷钢剑脊加强棱（正反双面紧贴剑脊线，增强冷月下立体金属高光折线）
  for (const sideZ of [-1, 1]) {
    const ridgePrism = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.002, 2.18, 4)), bladeRidgeMat);
    ridgePrism.position.set(0, 0.32, sideZ * 0.044);
    ridgePrism.rotation.y = Math.PI * 0.25;
    swordPivot.add(ridgePrism);
  }

  // 2) 精雕弯曲哥特翼形太阳护手（ExtrudeGeometry 优雅上翘双翼 + 纤细卷草护翼，零曲棍球圆饼、零牙签！）
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.0, -0.09);
  wingShape.bezierCurveTo(0.16, -0.07, 0.34, -0.02, 0.56, 0.16);
  wingShape.quadraticCurveTo(0.47, 0.19, 0.37, 0.12);
  wingShape.quadraticCurveTo(0.45, 0.21, 0.50, 0.26);
  wingShape.bezierCurveTo(0.32, 0.21, 0.18, 0.14, 0.0, 0.11);
  wingShape.bezierCurveTo(-0.18, 0.14, -0.32, 0.21, -0.50, 0.26);
  wingShape.quadraticCurveTo(-0.45, 0.21, -0.37, 0.12);
  wingShape.quadraticCurveTo(-0.47, 0.19, -0.56, 0.16);
  wingShape.bezierCurveTo(-0.34, -0.02, -0.16, -0.07, 0.0, -0.09);
  wingShape.closePath();

  const crossguardGeo = tracker.geo(new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  crossguardGeo.translate(0, 1.48, -0.034);
  crossguardGeo.computeVertexNormals();
  const crossguard = new THREE.Mesh(crossguardGeo, sunGoldMat);
  crossguard.castShadow = true;
  swordPivot.add(crossguard);

  // 护手中央切面金框戒托（Bezel）+ 璀璨菱面圣阳晶石（替代厚黄色圆饼）
  const bezelShape = new THREE.Shape();
  bezelShape.moveTo(0, 0.155);
  bezelShape.lineTo(0.115, 0);
  bezelShape.lineTo(0, -0.155);
  bezelShape.lineTo(-0.115, 0);
  bezelShape.closePath();
  const bezelGeo = tracker.geo(new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.105,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  bezelGeo.translate(0, 1.50, -0.0525);
  const bezelMesh = new THREE.Mesh(bezelGeo, sunGoldMat);
  swordPivot.add(bezelMesh);

  const centerJewel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), sunJewelMat);
  centerJewel.scale.set(0.86, 1.24, 0.72);
  centerJewel.position.set(0, 1.50, 0);
  swordPivot.add(centerJewel);

  // 护手下沿细雕雨挡垂尖（Langet）
  const langet = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.24, 4)), sunGoldMat);
  langet.rotation.set(Math.PI, Math.PI * 0.25, 0);
  langet.scale.set(1.0, 1.0, 0.55);
  langet.position.set(0, 1.32, 0);
  swordPivot.add(langet);

  // 3) 束腰收窄缠皮剑柄（LatheGeometry）+ 螺旋金丝绞绳（TubeGeometry）+ 哥特水滴晶冠剑首
  const gripProfile = [
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.046, 0.10),
    new THREE.Vector2(0.038, 0.34),
    new THREE.Vector2(0.044, 0.56),
    new THREE.Vector2(0.052, 0.66),
  ];
  const grip = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(gripProfile, 14)), hiltSilverMat);
  grip.position.y = 1.60;
  swordPivot.add(grip);

  // 螺旋缠绕金丝线
  const wrapPts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const a = t * Math.PI * 2 * 5.0;
    const r = 0.046 - Math.sin(t * Math.PI) * 0.006;
    wrapPts.push(new THREE.Vector3(Math.cos(a) * r, 1.64 + t * 0.58, Math.sin(a) * r));
  }
  const wrapCurve = new THREE.CatmullRomCurve3(wrapPts);
  const wireWrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wrapCurve, 44, 0.0065, 5, false)), sunGoldMat);
  swordPivot.add(wireWrap);

  // 哥特花萼剑首托环 + 切面水滴晶石剑首
  const pommelProfile = [
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.082, 0.07),
    new THREE.Vector2(0.098, 0.15),
    new THREE.Vector2(0.068, 0.23),
    new THREE.Vector2(0.003, 0.29),
  ];
  const pommel = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pommelProfile, 10)), sunGoldMat);
  pommel.position.y = 2.24;
  const pommelGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), sunJewelMat);
  pommelGem.scale.set(0.75, 1.35, 0.75);
  pommelGem.position.y = 2.40;
  swordPivot.add(pommel, pommelGem);

  // 圣剑空灵星象丝光日轮（待机极其清透微弱，拔剑后渐放神圣烈日华轮！）
  const sunEmblemMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sunEmblemTex,
    color: 0xfffef4,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const sunEmblemDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 2.15)), sunEmblemMat);
  sunEmblemDisc.position.set(0, 1.50, -0.08);
  swordPivot.add(sunEmblemDisc);

  // 圣剑柔和光晕精灵
  const swordGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff8e2,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swordGlowSprite = new THREE.Sprite(swordGlowMat);
  swordGlowSprite.position.set(0, 1.25, 0.15);
  swordGlowSprite.scale.set(2.8, 3.8, 1);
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
  const swordPointLight = new THREE.PointLight(0xfffef0, 1.85, 22, 1.45);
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

  // 细分雕塑冰川岩层 + 外层半透明清漆冰晶鞘 + 高对比度古龙白骨轮廓（零 transmission，透润高反差！）
  const glacialStrataMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: iceCrystalRough,
    color: 0xc2daf4,
    emissive: new THREE.Color(0x0c2148),
    emissiveIntensity: 0.24,
    roughness: 0.36,
    metalness: 0.08,
    transmission: 0,
    clearcoat: 0.82,
    clearcoatRoughness: 0.16,
  }));
  const glacialOuterSheathMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.1, 1.1),
    color: 0x7bc2f5,
    emissive: new THREE.Color(0x164488),
    emissiveIntensity: 0.28,
    roughness: 0.09,
    metalness: 0.10,
    transmission: 0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  }));
  const dragonScaleIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: crystalCrackTex,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: iceCrystalRough,
    color: 0x6eb6ec,
    emissive: new THREE.Color(0x143c7a),
    emissiveIntensity: 0.34,
    roughness: 0.14,
    metalness: 0.14,
    transmission: 0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.78,
  }));
  const dragonBoneIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: crystalCrackTex,
    normalMap: marblePbrNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0xd4e8fc,
    emissive: new THREE.Color(0x24529a),
    emissiveIntensity: 0.32,
    roughness: 0.26,
    metalness: 0.12,
    transmission: 0,
    clearcoat: 0.85,
  }));
  const barbCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    color: 0x8cc8f8,
    emissive: new THREE.Color(0x1e56ae),
    emissiveIntensity: 0.38,
    roughness: 0.10,
    metalness: 0.12,
    transmission: 0,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.76,
    flatShading: true,
  }));

  // 5 座细分噪声雕刻层理冰川雪脊山丘 + 主体半透清漆冰晶外鞘
  const strataSpecs = [
    { x: 0.0,  y: -0.05, z: -0.45, rx: 3.45, ry: 2.55, rz: 2.65, ryRot: 0.15, seed: 17, hasSheath: true },
    { x: -2.4, y: -0.05, z: 0.35,  rx: 2.25, ry: 1.85, rz: 1.95, ryRot: -0.48, seed: 31, hasSheath: false },
    { x: 2.45, y: -0.05, z: 0.25,  rx: 2.35, ry: 2.05, rz: 2.05, ryRot: 0.56, seed: 47, hasSheath: false },
    { x: -1.25, y: 0.0,  z: -1.65, rx: 2.45, ry: 3.15, rz: 2.15, ryRot: -0.22, seed: 61, hasSheath: true },
    { x: 1.55, y: 0.0,   z: -1.55, rx: 2.55, ry: 3.35, rz: 2.20, ryRot: 0.32, seed: 79, hasSheath: true },
  ];
  strataSpecs.forEach((st) => {
    const moundGeo = createSculptedGlacialMoundGeo(THREE, tracker, { rx: st.rx, ry: st.ry, rz: st.rz, seed: st.seed });
    const mound = new THREE.Mesh(moundGeo, glacialStrataMat);
    mound.position.set(st.x, st.y, st.z);
    mound.rotation.y = st.ryRot;
    mound.castShadow = true;
    mound.receiveShadow = true;
    dragonMoltGroup.add(mound);
    if (st.hasSheath) {
      const sheath = new THREE.Mesh(moundGeo, glacialOuterSheathMat);
      sheath.position.set(st.x, st.y + 0.04, st.z);
      sheath.rotation.y = st.ryRot;
      sheath.scale.set(1.045, 1.055, 1.045);
      dragonMoltGroup.add(sheath);
    }
  });

  // 半埋的古龙「叙拉古」平滑雕刻冰晶脊椎骨节 + 5 对 14 径向段锥度弯曲古龙寒冰肋骨
  const vertebraProfile = [
    new THREE.Vector2(0.01, -0.34),
    new THREE.Vector2(0.32, -0.26),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.32, 0.26),
    new THREE.Vector2(0.01, 0.34),
  ];
  const vertebraGeo = tracker.geo(new THREE.LatheGeometry(vertebraProfile, 14));
  vertebraGeo.rotateZ(Math.PI * 0.5);

  const dorsalFinShape = new THREE.Shape();
  dorsalFinShape.moveTo(-0.22, 0);
  dorsalFinShape.quadraticCurveTo(-0.08, 0.65, 0.14, 1.12);
  dorsalFinShape.quadraticCurveTo(0.24, 0.48, 0.22, 0);
  dorsalFinShape.closePath();
  const dorsalFinGeo = tracker.geo(new THREE.ExtrudeGeometry(dorsalFinShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  dorsalFinGeo.translate(0, 0, -0.045);

  for (let v = 0; v < 7; v++) {
    const t = v / 6;
    const vx = -2.35 + t * 4.85;
    const vy = 1.62 + Math.sin(t * Math.PI) * 1.95;
    const vz = 0.52 - Math.sin(t * Math.PI) * 1.38;
    const vert = new THREE.Mesh(vertebraGeo, dragonBoneIceMat);
    vert.position.set(vx, vy, vz);
    vert.scale.setScalar(0.88 + Math.sin(t * Math.PI) * 0.30);
    vert.rotation.set(0.15, (t - 0.5) * 0.42, (t - 0.5) * -0.45);
    const dorsal = new THREE.Mesh(dorsalFinGeo, dragonBoneIceMat);
    dorsal.position.set(vx, vy + 0.16, vz - 0.08);
    dorsal.rotation.set(-0.24, 0.18, (t - 0.5) * -0.42);
    dorsal.scale.set(0.82, 0.72 + Math.sin(t * Math.PI) * 0.48, 0.85);
    dragonMoltGroup.add(vert, dorsal);
  }

  // 5 对自冰层破冰弯拱而出的 14 段光滑收尖古龙冰肋（彻底告别 5 边粗管！）
  for (let r = 0; r < 5; r++) {
    const t = (r + 0.5) / 5;
    const rxBase = -2.0 + t * 4.2;
    const archH = 2.45 + Math.sin(t * Math.PI) * 1.72;
    const rStart = 0.21 - Math.abs(t - 0.5) * 0.06;
    const rEnd = 0.042;
    for (const side of [-1, 1]) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rxBase, 0.22, side * 2.02 - 0.28),
        new THREE.Vector3(rxBase + side * 0.28, archH * 0.56, side * 2.48 - 0.36),
        new THREE.Vector3(rxBase + side * 0.14, archH, side * 1.32 - 0.54),
        new THREE.Vector3(rxBase - side * 0.08, archH * 0.90, side * 0.32 - 0.62),
      ]);
      const ribMesh = new THREE.Mesh(
        createTaperedCurvedRibGeo(THREE, tracker, ribCurve, 22, 14, rStart, rEnd),
        dragonBoneIceMat
      );
      ribMesh.castShadow = true;
      dragonMoltGroup.add(ribMesh);
    }
  }

  // 破冰剥落的曲面倒角古龙半透冰甲鳞片（优雅切面叶状龙甲，替代宝蓝四棱圆锥）
  const scalePlateShape = new THREE.Shape();
  scalePlateShape.moveTo(0, 0);
  scalePlateShape.bezierCurveTo(0.42, 0.22, 0.56, 0.88, 0.34, 1.56);
  scalePlateShape.quadraticCurveTo(0.16, 2.02, 0.0, 2.32);
  scalePlateShape.quadraticCurveTo(-0.16, 2.02, -0.34, 1.56);
  scalePlateShape.bezierCurveTo(-0.56, 0.88, -0.42, 0.22, 0, 0);
  scalePlateShape.closePath();
  const dragonPlateGeo = tracker.geo(new THREE.ExtrudeGeometry(scalePlateShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.055,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  dragonPlateGeo.translate(0, -0.35, -0.07);
  const dpPos = dragonPlateGeo.attributes.position;
  for (let i = 0; i < dpPos.count; i++) {
    const dx = dpPos.getX(i);
    const dy = dpPos.getY(i);
    const dz = dpPos.getZ(i);
    dpPos.setZ(i, dz - dx * dx * 0.35 - Math.max(0, dy) * 0.08);
  }
  dpPos.needsUpdate = true;
  dragonPlateGeo.computeVertexNormals();

  const shellPieces = [];
  const shellSpecs = [
    [-2.35, 1.45, 0.65, 1.15, 1.25, 0.95, 0.26, -0.58, 0.42],
    [-1.15, 2.25, -1.55, 1.25, 1.48, 1.05, -0.34, -0.18, 0.22],
    [1.38,  2.35, -1.45, 1.32, 1.54, 1.08, -0.38, 0.30, -0.24],
    [2.55,  1.52, 0.58, 1.12, 1.28, 0.92, 0.28, 0.62, -0.44],
    [0.10,  2.05, -2.05, 1.24, 1.42, 1.02, -0.46, 0.04, 0.05],
    [-1.95, 0.95, 1.72, 0.96, 0.92, 0.85, 0.48, -0.78, 0.52],
    [2.05,  1.02, 1.65, 0.98, 0.98, 0.85, 0.44, 0.74, -0.48],
  ];
  shellSpecs.forEach(([x, y, z, sx, sy, sz, rx, ry, rz]) => {
    const sh = new THREE.Mesh(dragonPlateGeo, dragonScaleIceMat);
    sh.position.set(x, y, z);
    sh.scale.set(sx, sy, sz);
    sh.rotation.set(rx, ry, rz);
    sh.castShadow = true;
    dragonMoltGroup.add(sh);
    shellPieces.push({ mesh: sh, basePos: new THREE.Vector3(x, y, z), baseRot: new THREE.Euler(rx, ry, rz) });
  });

  // 残壳深处若隐若现搏动的清透冰青冰核余芒
  const iceCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
  }));
  const iceCore = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.68, 2)), iceCoreMat);
  iceCore.position.set(0.05, 2.05, -0.25);
  dragonMoltGroup.add(iceCore);

  const iceCoreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceCoreHalo = new THREE.Sprite(iceCoreHaloMat);
  iceCoreHalo.position.set(0.05, 2.05, -0.1);
  iceCoreHalo.scale.set(4.8, 4.8, 1);
  dragonMoltGroup.add(iceCoreHalo);

  // 10 根错落破冰刺出的真实六面尖顶冰晶簇（替代 16 根宝蓝 5 边圆锥）
  const barbSpikes = [];
  const barbGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.28, 0.18, 2.15, 1.05);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.18;
    const rad = 3.15 + (i % 3) * 0.85;
    const bx = Math.cos(a) * rad * 1.15;
    const bz = Math.sin(a) * rad * 0.82;
    if (bz > 2.0 && Math.abs(bx) < 2.4) continue;
    const sp = new THREE.Mesh(barbGeo, barbCrystalMat);
    const sc = 0.68 + (i % 4) * 0.24;
    sp.scale.set(sc * 0.85, sc * 1.04, sc * 0.85);
    sp.position.set(bx, -0.14, bz);
    const tiltX = Math.sin(a) * (0.36 + (i % 2) * 0.15);
    const tiltZ = -Math.cos(a) * (0.36 + (i % 2) * 0.15);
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
    map: ruinStoneMap,
    normalMap: ruinStoneNorm,
    normalScale: new THREE.Vector2(1.48, 1.48),
    roughnessMap: ruinStoneRough,
    color: 0xa0b5ce,
    emissive: new THREE.Color(0x12233d),
    emissiveIntensity: 0.14,
    roughness: 0.96,
    metalness: 0.05,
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

  // P1 穿模清零：半塌哥特古堡风化砌石残垣后退至 local z = -1.65 / -1.78 / -1.56，彻底释放前方两架重型火油弩炮（z=-0.78）！
  const ruinCourses = [
    { x: -1.45, z: -1.65, w: 2.35, rows: 4, d: 0.56, ry: 0.08, seed: 11 },
    { x: 0.85,  z: -1.78, w: 1.92, rows: 3, d: 0.52, ry: -0.14, seed: 23 },
    { x: 2.05,  z: -1.56, w: 1.12, rows: 2, d: 0.48, ry: 0.22, seed: 37 },
  ];
  const createChamferBlockGeo = (bw, bh, bd) => {
    const sh = new THREE.Shape();
    const hw = bw * 0.5;
    const hh = bh * 0.5;
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.08, bd - 0.04),
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 1,
    }));
    g.translate(0, 0, -(bd - 0.04) * 0.5);
    return g;
  };
  const courseBlockGeo = createChamferBlockGeo(0.56, 0.34, 0.52);
  const halfBlockGeo = createChamferBlockGeo(0.36, 0.32, 0.50);

  ruinCourses.forEach((rc) => {
    const wg = new THREE.Group();
    wg.position.set(rc.x, 0, rc.z);
    wg.rotation.y = rc.ry;

    // 倒角基底石脚
    const foot = new THREE.Mesh(createChamferBlockGeo(rc.w + 0.18, 0.18, rc.d + 0.14), altarStoneMat);
    foot.position.y = 0.09;
    foot.receiveShadow = true;
    wg.add(foot);

    // 逐层错缝砌筑块石（顶层自然残缺断落，呈现沧桑古堡崩塌轮廓）
    const cols = Math.max(2, Math.round(rc.w / 0.56));
    for (let row = 0; row < rc.rows; row++) {
      const stagger = (row % 2) * 0.22;
      for (let col = 0; col < cols; col++) {
        // 顶层两端与局部自然崩缺
        if (row === rc.rows - 1 && ((col + rc.seed) % 3 === 0)) continue;
        if (row === rc.rows - 2 && col === cols - 1 && rc.rows >= 4) continue;
        const bx = -rc.w * 0.5 + 0.28 + col * (rc.w / cols) + (stagger - 0.11);
        if (Math.abs(bx) > rc.w * 0.52) continue;
        const isHalf = (col === 0 && row % 2 === 1);
        const stone = new THREE.Mesh(
          isHalf ? halfBlockGeo : courseBlockGeo,
          (col + row) % 3 === 0 ? carvedMarbleMat : ruinStoneMat
        );
        stone.position.set(
          bx,
          0.32 + row * 0.34 + ((col * 7 + row * 3 + rc.seed) % 5 - 2) * 0.008,
          ((col * 11 + row) % 3 - 1) * 0.015
        );
        stone.rotation.set(
          ((col + rc.seed) % 3 - 1) * 0.018,
          ((row + col) % 3 - 1) * 0.032,
          ((col * 5 + row) % 3 - 1) * 0.022
        );
        stone.castShadow = true;
        stone.receiveShadow = true;
        wg.add(stone);
      }
    }

    // 残墙断沿覆盖有机雪垫
    const wallSnow = new THREE.Mesh(
      createSculptedSnowdriftDaisGeo(THREE, tracker, rc.w * 0.36, rc.d * 0.55, 0.16, rc.seed + 5),
      pureSnowMat
    );
    wallSnow.position.set(-rc.w * 0.12, 0.14 + rc.rows * 0.32 - 0.14, 0.0);
    wg.add(wallSnow);
    defenseGroup.add(wg);
  });

  // 西端断角石墩（同步残垣后退至 local z = -1.36，自然收束左翼废墟轮廓零遮挡弩炮！）
  const cornerPier = new THREE.Mesh(createFlutedBrokenColumnGeo(THREE, tracker, 0.30, 1.55, 41), flutedColumnMat);
  cornerPier.position.set(-2.55, 0.16, -1.36);
  cornerPier.castShadow = true;
  const cornerPlinth = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.48, 0.18, 0.028), altarStoneMat);
  cornerPlinth.position.set(-2.55, 0, -1.36);
  defenseGroup.add(cornerPlinth, cornerPier);

  // 精雕战后木栅拒马阵（冷褐霜木圆桩 + 铁箍铆带 + 绳索绑结 + 底部雪垫覆霜，告别纯黑扁方块！）
  const frostTimberRailMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.woodPlanks?.('dark')?.map || texLib?.darkBark?.map || null,
    normalMap: barkPbrNorm,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: barkPbrRough,
    color: 0x6f5848,
    emissive: new THREE.Color(0x161c2c),
    emissiveIntensity: 0.16,
    roughness: 0.84,
  }));
  const ropeLashMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9c8b76,
    roughness: 0.90,
  }));
  function buildBattlePalisade(parent, x, z, rotY = 0, brokenIndex = 2) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.rotation.y = rotY;
    const railLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.084, 2.85, 10)), frostTimberRailMat);
    railLow.rotation.z = Math.PI * 0.5;
    railLow.position.set(0, 0.48, 0.04);
    const railHigh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.066, 0.076, 2.72, 10)), frostTimberRailMat);
    railHigh.rotation.z = Math.PI * 0.5;
    railHigh.position.set(0, 1.06, -0.02);
    // 顶部横梁薄雪脊
    const railSnow = new THREE.Mesh(createSculptedSnowdriftDaisGeo(THREE, tracker, 1.25, 0.12, 0.06, 311), snowCapMat);
    railSnow.position.set(0, 1.11, -0.02);
    pg.add(railLow, railHigh, railSnow);

    for (let i = -2; i <= 2; i++) {
      const isSnapped = i === brokenIndex - 2;
      const h = isSnapped ? 1.05 : (1.68 + ((i + 4) % 3) * 0.16);
      const sx = i * 0.56;
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.064, 0.092, h, 9)), frostTimberRailMat);
      post.position.set(sx, h * 0.5, (i % 2) * 0.04);
      post.rotation.set(0.18 + (i % 2) * 0.05, i * 0.4, (i - 0.5) * 0.035);
      post.castShadow = true;
      post.receiveShadow = true;

      // 尖顶 tip 与铁箍/绳结挂为 post 子节点，随木桩三轴倾斜严丝合缝零脱位
      const tipH = isSnapped ? 0.16 : 0.34;
      const tip = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.066, tipH, 8)),
        frostTimberRailMat
      );
      tip.position.set(0, h * 0.5 + tipH * 0.5 - 0.01, 0);
      tip.castShadow = true;
      tip.receiveShadow = true;
      post.add(tip);

      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.015, 6, 12)), forgedIronMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(0, 0.50 - h * 0.5, 0);
      post.add(band);

      const lash = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.014, 6, 12)), ropeLashMat);
      lash.rotation.set(Math.PI * 0.42, 0.25, 0.32);
      lash.position.set(0, Math.min(0.45, 1.04 - h * 0.5), 0);
      post.add(lash);

      pg.add(post);

      if (i === -1 || i === 1) {
        const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.068, 1.42, 8)), frostTimberRailMat);
        strut.position.set(sx, 0.55, -0.50);
        strut.rotation.x = -0.60;
        pg.add(strut);
      }
    }
    // 栅脚小积雪丘衔接雪地
    const baseSnow = new THREE.Mesh(createSculptedSnowdriftDaisGeo(THREE, tracker, 1.55, 0.42, 0.14, 319 + brokenIndex), snowCapMat);
    baseSnow.position.set(0, -0.01, 0.04);
    pg.add(baseSnow);

    for (let a = 0; a < 2; a++) {
      const arrow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 5)), forgedIronMat);
      arrow.position.set(-0.45 + a * 0.92, 0.88 + a * 0.18, 0.28);
      arrow.rotation.set(1.12, 0.25 - a * 0.4, 0.18);
      pg.add(arrow);
    }
    if (typeof H.createContactShadowDecal === 'function') {
      const palShadow = H.createContactShadowDecal(tracker, {
        w: 3.15,
        d: 1.45,
        opacity: 0.42,
        y: 0.012,
        color: 0x0a1324,
        shape: 'rect',
      });
      palShadow.position.set(0, 0.012, -0.18);
      pg.add(palShadow);
    }
    parent.add(pg);
    return pg;
  }

  // 精雕端正赫兰军旗杆（八角雕花石座 + 冰铸铁箍套筒 + 矛尖枪首 + 横桁铁环 + GPT 二次元战旗，绝不歪斜穿岩！）
  function buildWeatheredFlagpole(parent, { x = 0, z = 0, height = 4.65, tiltX = 0.02, tiltZ = -0.02, rotY = 0, flagMat = bannerMat } = {}) {
    const rootG = new THREE.Group();
    rootG.position.set(x, 0, z);
    rootG.rotation.y = rotY;

    // 端正扎地的八角石雕/冰铸旗座 + 底部积霜裙边
    const octPlinth = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 0.36, 0.24, 0.032), altarStoneMat);
    octPlinth.receiveShadow = true;
    const octIceCollar = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 0.26, 0.18, 0.024), iceCliffMat);
    octIceCollar.position.y = 0.22;
    const ironCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.145, 0.34, 8)), forgedIronMat);
    ironCollar.position.y = 0.46;
    const collarRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.016, 6, 16)), warmBrassMat);
    collarRim.rotation.x = Math.PI * 0.5;
    collarRim.position.y = 0.62;
    const frostSkirt = new THREE.Mesh(createSculptedSnowdriftDaisGeo(THREE, tracker, 0.52, 0.48, 0.10, Math.abs(Math.round(x * 13))), snowCapMat);
    frostSkirt.position.y = -0.01;
    rootG.add(octPlinth, octIceCollar, ironCollar, collarRim, frostSkirt);

    // 旗杆本体（极微风压倾角 <= 0.03，端正锚入旗座卡槽内）
    const fg = new THREE.Group();
    fg.rotation.set(tiltX, 0, tiltZ);
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.062, height, 8)), forgedIronMat);
    pole.position.y = height * 0.5 + 0.32;
    pole.castShadow = true;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), warmBrassMat);
    finial.scale.set(0.75, 1.75, 0.75);
    finial.position.y = height + 0.48;
    const yardArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 1.18, 6)), forgedIronMat);
    yardArm.rotation.z = Math.PI * 0.5;
    yardArm.position.set(0.56, height, 0);

    const pGeo = tracker.geo(new THREE.PlaneGeometry(1.00, 2.00, 10, 14));
    const pp = pGeo.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const px = pp.getX(i);
      const py = pp.getY(i);
      const uN = (px + 0.50) / 1.00;
      const vN = (1.00 - py) / 2.00;
      pp.setZ(i, (Math.sin(uN * Math.PI * 3.0) * 0.095 + Math.cos(py * 2.8) * 0.05) * (0.25 + 0.75 * vN) + vN * vN * 0.16);
    }
    pGeo.computeVertexNormals();
    const pennant = new THREE.Mesh(pGeo, flagMat);
    pennant.position.set(0.56, height - 1.00, 0.02);
    pennant.castShadow = true;

    fg.add(pole, finial, yardArm, pennant);
    rootG.add(fg);
    parent.add(rootG);
    if (typeof H.createContactShadowDecal === 'function') {
      const poleShadow = H.createContactShadowDecal(tracker, {
        w: 1.06,
        d: 1.06,
        opacity: 0.42,
        y: 0.012,
        color: 0x0a1324,
        shape: 'oval',
      });
      poleShadow.position.set(x, 0.012, z);
      parent.add(poleShadow);
    }
    battlePennants.push({ mesh: pennant, baseRotY: 0, phase: battlePennants.length * 1.85 });
    return rootG;
  }

  // P1 穿模清零：3 处外侧战后木栅防线 + 3 面端正八角座赫兰军旗杆（东拒马外移至 (17.40,-2.15,-0.45) 彻底避开右圣拱与垂旗，同步避开后退废墟残垣与东浮雕碑！）
  buildBattlePalisade(group, -14.65, -2.85, 0.24, 3);
  buildBattlePalisade(group, 16.95, -4.45, -0.32, 2);
  buildBattlePalisade(group, 17.40, -2.15, -0.45, 4);

  buildWeatheredFlagpole(group, { x: -13.10, z: -2.25, height: 4.55, tiltX: 0.015, tiltZ: 0.022, rotY: 0.24, flagMat: iceFlagMat });
  buildWeatheredFlagpole(group, { x: -12.95, z: -3.65, height: 4.25, tiltX: -0.015, tiltZ: -0.020, rotY: -0.14, flagMat: bannerMat });
  buildWeatheredFlagpole(group, { x: 12.25,  z: -2.65, height: 4.35, tiltX: 0.018, tiltZ: -0.022, rotY: -0.36, flagMat: iceFlagMat });

  // 4 面立盾 + 1 面右外侧自然倚地盾（清除左战旗下方穿插小蓝盾、消除斜倒盾互插、增补立体铁艺纹章浮雕、铆钉与覆霜！）
  const curvedShieldGeo = createCurvedHeaterShieldGeo(THREE, tracker);
  const bossProfile = [
    new THREE.Vector2(0.002, 0.088),
    new THREE.Vector2(0.068, 0.076),
    new THREE.Vector2(0.112, 0.032),
    new THREE.Vector2(0.142, 0.008),
    new THREE.Vector2(0.142, 0.0),
  ];
  const shieldBossGeo = tracker.geo(new THREE.LatheGeometry(bossProfile, 16));
  shieldBossGeo.rotateX(Math.PI * 0.5);
  const shieldRivetGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));
  const shieldRibVGeo = tracker.geo(new THREE.BoxGeometry(0.044, 0.96, 0.024));
  const shieldRibHGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.040, 0.024));
  const shieldCrestDiamondGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 0));

  const shieldSpecs = [
    // 4 面清晰错落立盾（与左战旗 -12.85 和后方重弩 z=-0.42 完全分离零穿插！）
    { x: -1.42, y: 0.64, z: 0.44, rx: -0.14, ry: 0.20, rz: 0.03, style: 0 },
    { x: -0.42, y: 0.66, z: 0.54, rx: -0.12, ry: 0.06, rz: -0.02, style: 1 },
    { x: 0.58,  y: 0.65, z: 0.56, rx: -0.14, ry: -0.06, rz: 0.03, style: 2 },
    { x: 1.56,  y: 0.62, z: 0.44, rx: -0.16, ry: -0.18, rz: -0.04, style: 0 },
    // 第 5 面自然倚靠地面/碎石的孤立战损盾（拉开距第 4 面盾 >= 0.48m 零互插！）
    { x: 2.52,  y: 0.44, z: 0.62, rx: -0.52, ry: -0.44, rz: 0.14, style: 1 },
  ];
  shieldSpecs.forEach((sp, si) => {
    const shGroup = new THREE.Group();
    shGroup.position.set(sp.x, sp.y, sp.z);
    shGroup.rotation.set(sp.rx, sp.ry, sp.rz);
    const body = new THREE.Mesh(curvedShieldGeo, shieldFaceMat);
    body.castShadow = true;
    body.receiveShadow = true;
    const boss = new THREE.Mesh(shieldBossGeo, forgedIronMat);
    boss.position.set(0, 0.08, 0.115);

    // 立体锻铁十字纹章加强筋（差异化装饰告别复制粘贴细金圈！）
    const ribV = new THREE.Mesh(shieldRibVGeo, forgedIronMat);
    ribV.position.set(0, -0.02, 0.112);
    const ribH = new THREE.Mesh(shieldRibHGeo, forgedIronMat);
    ribH.position.set(0, 0.18, 0.104);
    shGroup.add(body, boss, ribV, ribH);

    if (sp.style === 1) {
      const crest = new THREE.Mesh(shieldCrestDiamondGeo, warmBrassMat);
      crest.scale.set(0.75, 1.35, 0.28);
      crest.position.set(0, 0.08, 0.175);
      shGroup.add(crest);
    } else if (sp.style === 2) {
      const ironRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.015, 6, 16)), forgedIronMat);
      ironRing.position.set(0, 0.08, 0.120);
      shGroup.add(ironRing);
    }

    // 盾缘 6 枚立体锻铁铆钉 + 盾顶覆霜积雪帽
    const rivetCoords = [[-0.34, 0.50], [0.34, 0.50], [-0.35, 0.14], [0.35, 0.14], [-0.20, -0.32], [0.20, -0.32]];
    for (let r = 0; r < rivetCoords.length; r++) {
      const [rx, ry] = rivetCoords[r];
      const rv = new THREE.Mesh(shieldRivetGeo, forgedIronMat);
      rv.position.set(rx, ry, 0.105 - rx * rx * 0.50);
      shGroup.add(rv);
    }
    const topFrost = new THREE.Mesh(createSculptedSnowdriftDaisGeo(THREE, tracker, 0.36, 0.075, 0.055, 510 + si * 19), snowCapMat);
    topFrost.position.set(0, 0.60, 0.06);
    shGroup.add(topFrost);

    defenseGroup.add(shGroup);
  });

  // 两座极北寒铁包边重型火油连发弩架（后移至 z = -0.38 彻底远离前方盾牌！并把贯穿盾墙的灰蓝方梁升级为真实反曲弯弓！）
  const oilClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x52657c,
    emissive: new THREE.Color(0x9a4c14),
    emissiveIntensity: 0.16,
    roughness: 0.38,
    metalness: 0.78,
  }));
  const frostSteelTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627792,
    emissive: new THREE.Color(0x132642),
    emissiveIntensity: 0.14,
    roughness: 0.38,
    metalness: 0.84,
  }));
  const bowArcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.66, 0.02, -0.14),
    new THREE.Vector3(-0.36, 0.05, 0.06),
    new THREE.Vector3(0.0, 0.06, 0.12),
    new THREE.Vector3(0.36, 0.05, 0.06),
    new THREE.Vector3(0.66, 0.02, -0.14),
  ]);
  const bowArcGeo = tracker.geo(new THREE.TubeGeometry(bowArcCurve, 18, 0.042, 8, false));
  const bowStringGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 1.32, 5));
  bowStringGeo.rotateZ(Math.PI * 0.5);

  const boltEmissiveMats = [];
  [-0.95, 1.05].forEach((bx, bi) => {
    const bal = new THREE.Group();
    bal.position.set(bx, 0, -0.78);
    bal.rotation.y = bi === 0 ? -0.24 : -0.34;

    const stand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.34, 0.92, 8)), frostTimberRailMat);
    stand.position.y = 0.46;
    const standCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 8)), forgedIronMat);
    standCollar.position.y = 0.88;
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.13, 1.24)), frostTimberRailMat);
    rail.position.set(0, 1.04, 0.02);
    rail.rotation.x = -0.26;
    const bowArc = new THREE.Mesh(bowArcGeo, frostSteelTrimMat);
    bowArc.position.set(0, 1.14, 0.38);
    const bowStr = new THREE.Mesh(bowStringGeo, ropeLashMat);
    bowStr.position.set(0, 1.15, 0.24);
    bal.add(stand, standCollar, rail, bowArc, bowStr);

    // 3 支极北寒铁三棱破甲火油重弩箭（紧收于弓架内，绝不穿出前方盾牌！）
    const bm = oilClothMat.clone();
    tracker.mat(bm);
    boltEmissiveMats.push(bm);
    for (let k = -1; k <= 1; k++) {
      const bolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.98, 6)), frostTimberRailMat);
      bolt.rotation.x = Math.PI * 0.5 - 0.26;
      bolt.position.set(k * 0.075, 1.10, 0.14);
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.20, 4)), bm);
      tip.rotation.x = Math.PI * 0.5 - 0.26;
      tip.position.set(k * 0.075, 1.25, 0.60);
      bal.add(bolt, tip);
    }
    defenseGroup.add(bal);
  });

  // 散落箭囊（远离左战旗与石墩零穿插）
  const quiver = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.12, 0.62, 8)), frostTimberRailMat);
  quiver.position.set(-2.05, 0.30, 0.68);
  quiver.rotation.z = 0.36;
  defenseGroup.add(quiver);

  // 极北寒铁烽火引火盆（前移至 z = 1.66 彻底拉开与后方盾牌 >= 0.30m 净距！彻底删除土红裸四棱锥与 ConeGeometry，
  // 升级为三爪锻铁炉座 + 14 块深黑焦炭 + 5 根交错焦黑燃柴 + 柔边体积琥珀→暖金火焰，控曝 <= 0.85 零死白！）
  const brazierGroup = new THREE.Group();
  brazierGroup.name = 'requiem_iron_brazier';
  brazierGroup.position.set(0.20, 0, 1.66);
  defenseGroup.add(brazierGroup);

  const bowlProfile = [
    new THREE.Vector2(0.002, 0.26),
    new THREE.Vector2(0.20, 0.27),
    new THREE.Vector2(0.36, 0.36),
    new THREE.Vector2(0.48, 0.52),
    new THREE.Vector2(0.51, 0.62),
    new THREE.Vector2(0.45, 0.63),
    new THREE.Vector2(0.38, 0.44),
    new THREE.Vector2(0.002, 0.40),
  ];
  const bowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowlProfile, 16)), forgedIronMat);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.49, 0.036, 8, 20)), frostSteelTrimMat);
  bowlRim.rotation.x = Math.PI * 0.5;
  bowlRim.position.y = 0.62;
  const bowlBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.43, 0.022, 6, 18)), forgedIronMat);
  bowlBand.rotation.x = Math.PI * 0.5;
  bowlBand.position.y = 0.46;

  // 三爪外撇锻铁弧腿 + 环形底部撑圈
  const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.026, 6, 16)), forgedIronMat);
  footRing.rotation.x = Math.PI * 0.5;
  footRing.position.y = 0.14;
  for (let l = 0; l < 3; l++) {
    const la = (l / 3) * Math.PI * 2 + 0.3;
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(la) * 0.28, 0.48, Math.sin(la) * 0.28),
      new THREE.Vector3(Math.cos(la) * 0.38, 0.26, Math.sin(la) * 0.38),
      new THREE.Vector3(Math.cos(la) * 0.44, 0.02, Math.sin(la) * 0.44),
    ]);
    const legMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 10, 0.034, 7, false)), forgedIronMat);
    legMesh.castShadow = true;
    brazierGroup.add(legMesh);
  }
  brazierGroup.add(bowl, bowlRim, bowlBand, footRing);

  // 多层不规则深黑焦炭床 + 5 根交错燃柴堆（彻底替代土红裸四棱锥！）
  const charBlackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161a22,
    emissive: new THREE.Color(0x5c1f08),
    emissiveIntensity: 0.22,
    roughness: 0.94,
    metalness: 0.05,
    flatShading: true,
  }));
  const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f242e,
    emissive: new THREE.Color(0xd95614),
    emissiveIntensity: 0.52,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
  }));
  const charcoalRockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));
  const firewoodGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.048, 0.52, 7));

  // 深黑底层炭床（14 块错落不规则焦炭块，内层微亮暗橙余烬，外层深黑炭化）
  for (let c = 0; c < 14; c++) {
    const ca = (c / 14) * Math.PI * 2 + (c % 3) * 0.4;
    const cr = c < 5 ? (0.04 + (c % 3) * 0.07) : (0.18 + (c % 4) * 0.055);
    const isEmberCore = c < 7;
    const lump = new THREE.Mesh(charcoalRockGeo, isEmberCore ? coalMat : charBlackMat);
    const sx = 0.75 + ((c * 17) % 5) * 0.16;
    const sy = 0.46 + ((c * 11) % 4) * 0.12;
    const sz = 0.72 + ((c * 13) % 5) * 0.15;
    lump.scale.set(sx, sy, sz);
    lump.position.set(Math.cos(ca) * cr, 0.48 + (isEmberCore ? 0.06 : 0.02) + (c % 3) * 0.02, Math.sin(ca) * cr);
    lump.rotation.set(c * 0.7, c * 1.1, c * 0.5);
    brazierGroup.add(lump);
  }
  // 5 根交错斜架的炭化短圆木燃柴
  const logSpecs = [
    [-0.08, 0.57, 0.04, 1.18, 0.35, 0.28],
    [0.09,  0.58, -0.05, -1.12, 1.45, -0.22],
    [0.02,  0.56, 0.10, 1.24, 2.55, 0.30],
    [-0.10, 0.55, -0.09, -1.20, 3.65, -0.18],
    [0.05,  0.60, 0.01, 1.10, 4.85, 0.24],
  ];
  logSpecs.forEach(([lx, ly, lz, rx, ry, rz]) => {
    const logM = new THREE.Mesh(firewoodGeo, charBlackMat);
    logM.position.set(lx, ly, lz);
    logM.rotation.set(rx, ry, rz);
    brazierGroup.add(logM);
  });

  // 体积感柔边琥珀橙→暖金火焰 Shader（零 ConeGeometry、零羽毛纸片、严格控曝 <= 0.85 防死白！）
  const brazierVolFlameMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.42 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = clamp(uv.y, 0.0, 1.0);
        float swayX = sin(uTime * 5.2 + h * 5.5 + position.z * 6.0) * 0.055 * h * (0.5 + uIntensity * 0.6);
        float swayZ = cos(uTime * 4.4 + h * 4.8 + position.x * 6.0) * 0.042 * h * (0.5 + uIntensity * 0.6);
        p.x += swayX;
        p.z += swayZ;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float y = clamp(vUv.y, 0.0, 1.0);
        float n1 = vnoise(vec2(vUv.x * 5.0 + uTime * 0.45, y * 4.2 - uTime * 3.1));
        float n2 = vnoise(vec2(vUv.x * 9.0 - uTime * 0.7, y * 7.5 - uTime * 4.6));
        float turb = n1 * 0.62 + n2 * 0.38;

        // 柔边体视角羽化，杜绝边缘硬折线
        float fresnelSoft = pow(abs(dot(normalize(vNormalDir), normalize(vViewDir))), 0.72);
        float baseFade = smoothstep(0.0, 0.16, y);
        float tipErode = 1.0 - smoothstep(0.32 + turb * 0.46, 0.96, y);
        float shape = baseFade * tipErode * fresnelSoft * (0.65 + turb * 0.55);

        // 严格控曝暖色调：深焦橙 → 琥珀橙 → 暖金心（上限 < 0.88 零死白！）
        vec3 deepOrange = vec3(0.76, 0.24, 0.04);
        vec3 amberCol = vec3(0.92, 0.48, 0.11);
        vec3 warmGold = vec3(0.96, 0.74, 0.28);
        vec3 col = mix(deepOrange, amberCol, smoothstep(0.15, 0.62, shape));
        col = mix(col, warmGold, smoothstep(0.55, 0.95, shape) * (1.0 - y * 0.65));

        float alpha = clamp(shape * uIntensity * 0.82, 0.0, 0.76);
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col * 0.86, alpha);
      }
    `,
  }));
  // 2 层有机水滴曲面体积火焰体（LatheGeometry 柔和弧面，绝非 ConeGeometry 或纸片！）
  const flameShellProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.27, 0.18),
    new THREE.Vector2(0.20, 0.36),
    new THREE.Vector2(0.11, 0.54),
    new THREE.Vector2(0.04, 0.68),
    new THREE.Vector2(0.005, 0.78),
  ];
  const flameShellGeo = tracker.geo(new THREE.LatheGeometry(flameShellProfile, 16));
  const brazierFlames = [];
  [
    { x: 0.0, z: 0.0, sx: 1.0, sy: 1.0, sz: 1.0 },
    { x: -0.09, z: 0.05, sx: 0.66, sy: 0.76, sz: 0.66 },
    { x: 0.08, z: -0.06, sx: 0.62, sy: 0.72, sz: 0.62 },
  ].forEach((fls) => {
    const fl = new THREE.Mesh(flameShellGeo, brazierVolFlameMat);
    fl.position.set(fls.x, 0.56, fls.z);
    fl.scale.set(fls.sx, fls.sy, fls.sz);
    fl.userData.isVolumetricFlame = true;
    brazierGroup.add(fl);
    brazierFlames.push({ mesh: fl, mat: brazierVolFlameMat, baseScale: fls });
  });
  const brazierLight = new THREE.PointLight(0xff8432, 0.85, 11, 1.65);
  brazierLight.position.set(0, 1.12, 0.15);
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
    normalMap: barkPbrNorm,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: barkPbrRough,
    color: 0x766050,
    emissive: new THREE.Color(0x141c2c),
    emissiveIntensity: 0.16,
    roughness: 0.84,
  }));
  // 3 进粗木矿井拱架（带锻铁包箍、加强斜撑与梁顶积霜，告别纯黑扁方块）
  for (let d = 0; d < 3; d++) {
    const oz = 0.45 - d * 0.65;
    const postL = new THREE.Mesh(createChamferBlockGeo(0.32, 3.7, 0.32), frostTimberMat);
    postL.position.set(-1.68, 1.85, oz);
    const postR = new THREE.Mesh(createChamferBlockGeo(0.32, 3.7, 0.32), frostTimberMat);
    postR.position.set(1.68, 1.85, oz);
    const lintel = new THREE.Mesh(createChamferBlockGeo(4.0, 0.36, 0.38), frostTimberMat);
    lintel.position.set(0, 3.72, oz);
    const braceL = new THREE.Mesh(createChamferBlockGeo(0.22, 0.95, 0.22), frostTimberMat);
    braceL.position.set(-1.32, 3.32, oz);
    braceL.rotation.z = -0.78;
    const braceR = new THREE.Mesh(createChamferBlockGeo(0.22, 0.95, 0.22), frostTimberMat);
    braceR.position.set(1.32, 3.32, oz);
    braceR.rotation.z = 0.78;
    mineGroup.add(postL, postR, lintel, braceL, braceR);
    if (d === 0) {
      for (const bx of [-1.68, 1.68]) {
        const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.16, 0.38)), forgedIronMat);
        bracket.position.set(bx, 3.55, oz);
        mineGroup.add(bracket);
      }
      const beamSnow = new THREE.Mesh(createSculptedSnowdriftDaisGeo(THREE, tracker, 1.85, 0.24, 0.12, 412), snowCapMat);
      beamSnow.position.set(0, 3.88, oz);
      mineGroup.add(beamSnow);
    }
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
    emissiveIntensity: 1.10,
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
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.y = -0.82;
  lanternHalo.scale.set(2.4, 2.4, 1);
  const mineLampLight = new THREE.PointLight(0xffb84d, 1.18, 13, 1.6);
  mineLampLight.position.y = -0.85;
  mineLanternPivot.add(lanternChain, lanternCap, lanternGlass, lanternHalo, mineLampLight);

  // 5B. 中左仰望云巅风暴眼的「极北寒铁风神古碑星仪台」(x: -6.2, z: -3.7) — 呼应 wind_god_altar 出口
  // 彻底告别倒扣黑灰圆台压方块阶梯与斜柱穿环！采用三阶八角倒角雕花圣石台基 + 扶壁石座 + 宽距弧形护臂 + 加厚立体冰蓝符文环！
  const windAltarWay = new THREE.Group();
  windAltarWay.name = 'requiem_wind_obelisk_altar';
  windAltarWay.position.set(-6.2, 0, -3.7);
  group.add(windAltarWay);

  // 三阶八角倒角雕花石坛台基 + 边缘淡金线脚 + 阶脚融雪
  const daisRadii = [1.85, 1.48, 1.12];
  for (let s = 0; s < 3; s++) {
    const octStep = new THREE.Mesh(
      createBeveledPolygonSlabGeo(8, daisRadii[s], 0.24, 0.032),
      s === 1 ? carvedMarbleMat : altarStoneMat
    );
    octStep.position.set(0, s * 0.23, -0.35 - s * 0.08);
    octStep.receiveShadow = true;
    octStep.castShadow = true;
    windAltarWay.add(octStep);

    const stepTrim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(daisRadii[s] - 0.05, 0.014, 6, 8)),
      s === 2 ? warmBrassMat : forgedIronMat
    );
    stepTrim.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    stepTrim.position.set(0, s * 0.23 + 0.22, -0.35 - s * 0.08);
    windAltarWay.add(stepTrim);
  }
  const altarSnowFoot = new THREE.Mesh(createSculptedSnowdriftDaisGeo(THREE, tracker, 2.05, 1.85, 0.14, 612), snowCapMat);
  altarSnowFoot.position.set(0, -0.01, -0.25);
  windAltarWay.add(altarSnowFoot);

  // 雕花收腰石座（LatheGeometry 经典基墩 + 四向支撑扶壁柱，彻底淘汰倒扣黑灰圆台！）
  const obeliskBaseProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.72, 0.14),
    new THREE.Vector2(0.56, 0.26),
    new THREE.Vector2(0.48, 0.54),
    new THREE.Vector2(0.58, 0.70),
    new THREE.Vector2(0.50, 0.84),
    new THREE.Vector2(0.36, 0.92),
  ];
  const windPlinth = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(obeliskBaseProfile, 8)), carvedMarbleMat);
  windPlinth.position.set(0, 0.68, -0.52);
  windPlinth.castShadow = true;
  windPlinth.receiveShadow = true;
  windAltarWay.add(windPlinth);

  // 四向哥特阶梯扶壁翼（Buttresses）与锻铁束腰箍环
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const buttress = new THREE.Mesh(createChamferBlockGeo(0.20, 0.72, 0.32), altarStoneMat);
    buttress.position.set(Math.cos(ba) * 0.56, 1.04, -0.52 + Math.sin(ba) * 0.56);
    buttress.rotation.y = -ba + Math.PI * 0.5;
    buttress.castShadow = true;
    windAltarWay.add(buttress);
  }
  const plinthBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.026, 8, 16)), forgedIronMat);
  plinthBelt.rotation.x = Math.PI * 0.5;
  plinthBelt.position.set(0, 1.38, -0.52);
  const plinthGoldLine = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.016, 6, 16)), warmBrassMat);
  plinthGoldLine.rotation.x = Math.PI * 0.5;
  plinthGoldLine.position.set(0, 1.58, -0.52);
  windAltarWay.add(plinthBelt, plinthGoldLine);

  // 雕槽八棱锥台方尖碑身 + 碑顶冰晶托盏（收于 y = 2.66，与上方星仪环留出清晰呼吸空间）
  const windStele = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.36, 1.24, 8)), iceCliffMat);
  windStele.position.set(0, 2.12, -0.52);
  windStele.castShadow = true;
  const steleCrown = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 0.34, 0.14, 0.022), carvedMarbleMat);
  steleCrown.position.set(0, 2.66, -0.52);
  windAltarWay.add(windStele, steleCrown);

  // 两侧宽距哥特弧形锻铁护臂（向外扩开至 x = ±1.06，与中央星仪外环 r = 0.64 保持 >= 0.28m 净空，零交叉突刺！）
  [-1, 1].forEach((side) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.62, 1.25, -0.52),
      new THREE.Vector3(side * 1.04, 1.92, -0.52),
      new THREE.Vector3(side * 1.12, 2.86, -0.52),
      new THREE.Vector3(side * 0.96, 3.62, -0.52),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.055, 8, false)), forgedIronMat);
    armMesh.castShadow = true;
    const armCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.016, 6, 12)), warmBrassMat);
    armCollar.position.set(side * 1.11, 2.84, -0.52);
    armCollar.rotation.x = Math.PI * 0.5;
    const armFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), warmBrassMat);
    armFinial.scale.set(0.75, 1.45, 0.75);
    armFinial.position.set(side * 0.94, 3.74, -0.52);
    windAltarWay.add(armMesh, armCollar, armFinial);
  });

  // 顶端加厚立体冰蓝符文环（外锻钢厚框 + 加厚立体发光冰蓝符文环 + 8 枚立体符文晶钉 + 控曝核心晶石 <= 0.78！）
  const windOuterIronRing = new THREE.Group();
  windOuterIronRing.position.set(0, 3.48, -0.52);
  const outerRingBody = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.64, 0.056, 10, 32)), frostSteelTrimMat);
  const outerGoldBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.69, 0.015, 6, 32)), warmBrassMat);
  windOuterIronRing.add(outerRingBody, outerGoldBead);
  for (let n = 0; n < 8; n++) {
    const na = (n / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), warmBrassMat);
    stud.position.set(Math.cos(na) * 0.64, Math.sin(na) * 0.64, 0);
    windOuterIronRing.add(stud);
  }

  const windRingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x2898e8),
    emissiveIntensity: 0.68,
    roughness: 0.16,
    metalness: 0.25,
  }));
  const windWayRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.048, 10, 32)), windRingMat);
  windWayRing.position.set(0, 3.48, -0.52);

  const windCoreCrystal = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.22, 0)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9ad8fc,
      emissive: new THREE.Color(0x2896e4),
      emissiveIntensity: 0.74,
      roughness: 0.12,
      transmission: 0,
      clearcoat: 1.0,
    }))
  );
  windCoreCrystal.scale.set(0.82, 1.48, 0.82);
  windCoreCrystal.position.set(0, 3.48, -0.52);
  windAltarWay.add(windOuterIronRing, windWayRing, windCoreCrystal);

  // 5C. 右侧碎岩断晶柱旁 · 老霁的崩口普通铁剑与紫色剑穗（原著终章落泪情怀彩蛋 x: 14.2, z: -1.1）
  const laojiGroup = new THREE.Group();
  laojiGroup.position.set(14.2, 0, -1.1);
  group.add(laojiGroup);

  const brokenPillar = new THREE.Mesh(
    createPointedCrystalSpireGeo(THREE, tracker, 0.46, 0.32, 1.45, 0.62),
    iceCliffMat
  );
  brokenPillar.position.set(0.75, 0.0, -0.45);
  brokenPillar.rotation.set(0.08, 0.4, -0.20);
  laojiGroup.add(brokenPillar);

  const smallSnow = new THREE.Mesh(
    createSculptedSnowdriftDaisGeo(THREE, tracker, 0.96, 0.86, 0.38, 91),
    pureSnowMat
  );
  smallSnow.position.y = 0.0;
  smallSnow.receiveShadow = true;
  laojiGroup.add(smallSnow);

  // 精雕微微弯曲、刃面带真实崩口的普通铁剑 + 紫色丝绦剑穗（告别素方盒铁条！）
  const ironSwordGroup = new THREE.Group();
  ironSwordGroup.position.set(-0.08, 0.45, 0.08);
  ironSwordGroup.rotation.set(0.16, 0.25, -0.32);
  const chippedBladeShape = new THREE.Shape();
  chippedBladeShape.moveTo(0.0, -0.60);
  chippedBladeShape.lineTo(0.036, -0.38);
  chippedBladeShape.lineTo(0.044, -0.04);
  chippedBladeShape.lineTo(0.024, 0.02);  // 战损崩口 1
  chippedBladeShape.lineTo(0.046, 0.08);
  chippedBladeShape.lineTo(0.048, 0.28);
  chippedBladeShape.lineTo(0.032, 0.33);  // 战损崩口 2
  chippedBladeShape.lineTo(0.049, 0.38);
  chippedBladeShape.lineTo(0.050, 0.56);
  chippedBladeShape.lineTo(-0.050, 0.56);
  chippedBladeShape.lineTo(-0.047, 0.16);
  chippedBladeShape.lineTo(-0.034, 0.11); // 战损卷口 3
  chippedBladeShape.lineTo(-0.046, 0.05);
  chippedBladeShape.lineTo(-0.036, -0.38);
  chippedBladeShape.closePath();
  const ironBladeGeo = tracker.geo(new THREE.ExtrudeGeometry(chippedBladeShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  }));
  ironBladeGeo.translate(0, 0, -0.007);
  const ironBlade = new THREE.Mesh(ironBladeGeo, helmMat);
  ironBlade.castShadow = true;
  const ironGuard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.048, 0.062)), darkIronMat);
  ironGuard.position.y = 0.58;
  const ironGuardCapL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.030, 8, 6)), darkIronMat);
  ironGuardCapL.position.set(-0.17, 0.58, 0);
  const ironGuardCapR = ironGuardCapL.clone();
  ironGuardCapR.position.x = 0.17;
  const ironGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.28, 10)), darkWoodMat);
  ironGrip.position.y = 0.74;
  const ironPommel = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.042, 0)), darkIronMat);
  ironPommel.position.y = 0.90;
  const tasselMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7e22ce,
    emissive: new THREE.Color(0x581c87),
    emissiveIntensity: 0.35,
    roughness: 0.75,
  }));
  const purpleTassel = new THREE.Group();
  purpleTassel.position.set(0.035, 0.88, 0);
  purpleTassel.rotation.z = 0.48;
  const tasselKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 6)), tasselMat);
  const tasselSkirt = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.28, 10)), tasselMat);
  tasselSkirt.position.y = -0.15;
  purpleTassel.add(tasselKnot, tasselSkirt);
  ironSwordGroup.add(ironBlade, ironGuard, ironGuardCapL, ironGuardCapR, ironGrip, ironPommel, purpleTassel);
  laojiGroup.add(ironSwordGroup);

  // =========================================================================
  // 阶段 2 & 3 · 多套高性能粒子系统（细小柔和斜掠微雪粒、崖壁微冰屑、圣剑炽光星屑、火油细火星）
  // =========================================================================
  // 自制柔和圆形微雪粒贴图（彻底告别廉价 2D 纯白八芒星/米字雪花盖章贴片！）
  const softSnowDotCanvas = makeCanvas(64, 64);
  const sdCtx = softSnowDotCanvas.getContext('2d');
  const sdGrad = sdCtx.createRadialGradient(32, 32, 1, 32, 32, 28);
  sdGrad.addColorStop(0.0, 'rgba(244,250,255,0.95)');
  sdGrad.addColorStop(0.42, 'rgba(202,230,252,0.58)');
  sdGrad.addColorStop(0.78, 'rgba(156,204,244,0.16)');
  sdGrad.addColorStop(1.0, 'rgba(156,204,244,0)');
  sdCtx.fillStyle = sdGrad;
  sdCtx.fillRect(0, 0, 64, 64);
  const softSnowDotTex = tracker.tex(new THREE.CanvasTexture(softSnowDotCanvas));
  if ('SRGBColorSpace' in THREE) softSnowDotTex.colorSpace = THREE.SRGBColorSpace;

  // A0. 专属 3A 细小柔和极地斜掠微雪粒（260 颗细腻圆微雪粒，26° 斜风飘掠，零星芒盖章！）
  const fineSnowCount = isSoftware ? 140 : 260;
  const fineSnowPos = new Float32Array(fineSnowCount * 3);
  const fineSnowSize = new Float32Array(fineSnowCount);
  const fineSnowSpeed = new Float32Array(fineSnowCount);
  const fineSnowPhase = new Float32Array(fineSnowCount);
  for (let i = 0; i < fineSnowCount; i++) {
    fineSnowPos[i * 3] = (rng() - 0.5) * 44;
    fineSnowPos[i * 3 + 1] = 0.2 + rng() * 13.5;
    fineSnowPos[i * 3 + 2] = -9.5 + rng() * 17.5;
    fineSnowSize[i] = 2.4 + rng() * 3.8;
    fineSnowSpeed[i] = 1.4 + rng() * 1.9;
    fineSnowPhase[i] = rng() * Math.PI * 2;
  }
  const fineSnowGeo = tracker.geo(new THREE.BufferGeometry());
  fineSnowGeo.setAttribute('position', new THREE.BufferAttribute(fineSnowPos, 3));
  fineSnowGeo.setAttribute('aSize', new THREE.BufferAttribute(fineSnowSize, 1));
  fineSnowGeo.setAttribute('aPhase', new THREE.BufferAttribute(fineSnowPhase, 1));
  const fineSnowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.62 },
      uColor: { value: new THREE.Color(0xcde4fa) },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(3.5, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (14.0 / dist), 1.5, 7.5);
        vAlpha = smoothstep(2.2, 5.2, dist) * (0.65 + 0.35 * sin(uTime * 2.2 + aPhase));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.08, d);
        float a = soft * soft * vAlpha * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  }));
  const fineStormSnowPoints = new THREE.Points(fineSnowGeo, fineSnowMat);
  fineStormSnowPoints.name = 'requiem_fine_storm_snow';
  fineStormSnowPoints.frustumCulled = false;
  fineStormSnowPoints.renderOrder = 9;
  group.add(fineStormSnowPoints);

  // 可逆屏蔽引擎 weatherParticles 中的巨型 2D 米字/八芒星雪花 InstancedMesh（dispose 100% 复原！）
  const suppressedWeatherMeshes = [];
  const suppressedWeatherSet = new Set();

  // A. 崖壁随地底震动簌簌掉落的细微碎冰屑 + 军枪战旗抖落霜屑（柔圆微点，告别大号米字雪花贴片！）
  const iceFallCount = 96;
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
    map: softSnowDotTex,
    color: 0xc8e4fc,
    size: 0.11,
    transparent: true,
    opacity: 0.45,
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
    color: 0xffeec2,
    size: 0.30,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const solarSparks = new THREE.Points(sparkGeo, sparkMat);
  group.add(solarSparks);

  // C. 火油引火盆升腾克制细火星（精确对齐火盆新位置 (-9.60, ..., -0.14)！）
  const emberCount = 28;
  const emberPos = new Float32Array(emberCount * 3);
  const emberSpd = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = -9.60 + (rng() - 0.5) * 0.42;
    emberPos[i * 3 + 1] = 0.62 + rng() * 1.9;
    emberPos[i * 3 + 2] = -0.14 + (rng() - 0.5) * 0.42;
    emberSpd[i] = 0.75 + rng() * 1.15;
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: softSnowDotTex,
    color: 0xff9436,
    size: 0.11,
    transparent: true,
    opacity: 0.38,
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

  // 雪原碎石、哥特断砖与晶莹碎冰三层散布（严格避让全线开阔步道、4 处镜池、希尔维亚与圣坛！）
  const isClearWalkOrPool = (dx, dz) => {
    // 1) 开阔中央行道走廊（z ∈ [-2.35, 2.55] 内严禁乱石与碎晶阻脚）
    if (dz > -2.35 && dz < 2.55 && Math.abs(dx) < 16.2) return true;
    // 2) 4 处冰镜水池及其岸线缓冲区
    const poolZones = [
      [1.85, 0.72, 2.45, 1.42],
      [-4.65, -0.55, 2.05, 1.22],
      [7.45, 1.12, 2.15, 1.25],
      [12.15, -0.35, 2.05, 1.20],
    ];
    for (let p = 0; p < poolZones.length; p++) {
      const [px, pz, rx, rz] = poolZones[p];
      const lx = (dx - px) / rx;
      const lz = (dz - pz) / rz;
      if (lx * lx + lz * lz < 1.0) return true;
    }
    // 3) 核心地标近缘缓冲区（圣剑、诺曼底、祭坛长凳）
    if (Math.hypot(dx - 4.8, dz + 1.1) < 2.4) return true;
    if (Math.hypot(dx + 0.8, dz + 1.8) < 2.8) return true;
    if (Math.hypot(dx + 5.60, dz - 2.52) < 1.95) return true;
    return false;
  };

  const masonryCount = 44;
  // 倒角遗迹风化碎砖石板（告别素方盒块石，赋予真实粗糙凹凸质感！）
  const masonryGeo = createChamferBlockGeo(0.46, 0.22, 0.34);
  const masonryMesh = new THREE.InstancedMesh(masonryGeo, altarStoneMat, masonryCount);
  for (let i = 0; i < masonryCount; i++) {
    const dx = (rng() - 0.5) * 35;
    const dz = -5.4 + rng() * 9.2;
    if (isClearWalkOrPool(dx, dz)) {
      dummyObj.position.set(dx, -2.5, dz);
      dummyObj.scale.setScalar(0.001);
    } else {
      const sc = 0.55 + rng() * 0.85;
      dummyObj.position.set(dx, sc * 0.08, dz);
      dummyObj.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI * 2, (rng() - 0.5) * 0.32);
      dummyObj.scale.set(sc * (0.85 + rng() * 0.45), sc * (0.58 + rng() * 0.42), sc * (0.8 + rng() * 0.4));
    }
    dummyObj.updateMatrix();
    masonryMesh.setMatrixAt(i, dummyObj.matrix);
  }
  masonryMesh.instanceMatrix.needsUpdate = true;
  masonryMesh.receiveShadow = true;
  group.add(masonryMesh);

  const gravelCount = 72;
  const gravelGeo = createOrganicSnowRockGeo(THREE, tracker, 0.22, 0.13, 0.19, 33);
  const gravelMesh = new THREE.InstancedMesh(gravelGeo, fgSnowRockMat, gravelCount);
  for (let i = 0; i < gravelCount; i++) {
    const dx = (rng() - 0.5) * 38;
    const dz = -5.6 + rng() * 9.6;
    if (isClearWalkOrPool(dx, dz)) {
      dummyObj.position.set(dx, -2.5, dz);
      dummyObj.scale.setScalar(0.001);
    } else {
      const sc = 0.40 + rng() * 0.92;
      dummyObj.position.set(dx, sc * 0.07, dz);
      dummyObj.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      dummyObj.scale.set(sc * 1.30, sc * 0.46, sc * 1.05);
    }
    dummyObj.updateMatrix();
    gravelMesh.setMatrixAt(i, dummyObj.matrix);
  }
  gravelMesh.instanceMatrix.needsUpdate = true;
  group.add(gravelMesh);

  const debrisCount = 38;
  const debrisGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.14, 0.09, 0.26, 0.16);
  const debrisMesh = new THREE.InstancedMesh(debrisGeo, fgSharpIceMat, debrisCount);
  for (let i = 0; i < debrisCount; i++) {
    const dx = (rng() - 0.5) * 36;
    const dz = -5.2 + rng() * 9.0;
    if (isClearWalkOrPool(dx, dz)) {
      dummyObj.position.set(dx, -2, dz);
      dummyObj.scale.setScalar(0.001);
    } else {
      const sc = 0.45 + rng() * 0.85;
      dummyObj.position.set(dx, 0.02, dz);
      dummyObj.rotation.set((rng() - 0.5) * 0.65, rng() * Math.PI * 2, (rng() - 0.5) * 0.65);
      dummyObj.scale.setScalar(sc);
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
  // 阶段 4 · 创意化：5 个高潮感与原著灵魂并存的微交互（全地标光环走近显形 + 隐藏悬浮菱钻）
  // =========================================================================
  const proximityMarkers = [];
  function attachProximityFade(mk, x, z, isPortal) {
    if (!mk || !mk.group) return;
    const ringMesh = mk.group.children && mk.group.children[0];
    const gemMesh = mk.group.children && mk.group.children[1];
    // 隐藏所有悬浮半空菱钻，杜绝破坏写实氛围的浮空贴纸感
    if (gemMesh) gemMesh.visible = false;
    const ringMat = ringMesh && ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity
      ? ringMesh.material
      : null;
    const baseOp = ringMat ? ringMat.uniforms.uOpacity.value : (isPortal ? 0.30 : 0.26);
    proximityMarkers.push({
      mk,
      x,
      z,
      ringMat,
      baseOp,
      fadeStart: isPortal ? 3.2 : 2.8,
      fadeFull: isPortal ? 1.9 : 1.7,
    });
  }

  for (let i = 0; i < markers.length; i++) {
    const pPos = portals[i] || { x: markers[i].group.position.x, z: markers[i].group.position.z };
    attachProximityFade(markers[i], pPos.x, pPos.z, true);
  }

  const interactMarkers = [];
  function registerInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push(mk);
    attachProximityFade(mk, x, z, false);
  }

  registerInteractMarker(4.8, 0.65, 0xfff3b0);   // ① 圣剑索尔希里奥多（清晰避开雪丘底缘）
  registerInteractMarker(-0.8, 0.2, 0x60a5fa);   // ② 诺曼底地脉军枪
  registerInteractMarker(9.2, -1.2, 0x2563eb);   // ③ 叙拉古蜕壳冰丘
  registerInteractMarker(-9.5, 0.15, 0xf97316);  // ④ 残垣铁盾火油弩箭阵（清晰避开火盆基座）
  registerInteractMarker(14.2, 0.6, 0xc084fc);   // ⑤ 老霁的崩口铁剑彩蛋

  const interactables = [
    {
      id: 'draw_solhiriodor',
      label: '拔出圣剑「索尔希里奥多」',
      prompt: '按 [E] 握住并唤醒素白圣剑「索尔希里奥多」',
      x: 4.8,
      z: 0.65,
      radius: 2.35,
      onInteract(actCtx) {
        state.swordDrawn = !state.swordDrawn;
        if (state.swordDrawn) {
          state.swordWaveRadius = 0.1;
          actCtx.playSfx('bell');
          actCtx.playSfx('magic');
          actCtx.playSfx('crystal');
          actCtx.triggerAtmospherePulse({ color: 0xfffef0, intensity: 5.4, x: 4.8, y: 4.2, z: -1.1 });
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
      z: 0.15,
      radius: 2.35,
      onInteract(actCtx) {
        state.brazierLit = !state.brazierLit;
        if (state.brazierLit) {
          actCtx.playSfx('fire');
          actCtx.playSfx('wood');
          actCtx.triggerAtmospherePulse({ color: 0xff7a2f, intensity: 4.8, x: -9.6, y: 1.3, z: -0.14 });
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
      greeting: '渔……它就在前面。把索尔希里奥多握紧，这一次，换我们把这片暗夜劈开！',
    },
  ];

  // 预分配地平线雪雾融合与昼夜调色（严禁 update 逐帧 GC；永夜压深为极北深蓝冰雾！）
  const cMistNight = new THREE.Color(0x162748);
  const cMistDay = new THREE.Color(0xbcd8f4);
  const cMistDusk = new THREE.Color(0x7c6a84);
  const cMistSolar = new THREE.Color(0xdcc99c);
  const cRimNight = new THREE.Color(0x7bb4ee);
  const cRimSolar = new THREE.Color(0xf6dfaa);

  // =========================================================================
  // 实时帧循环（严格零分配，响应昼夜/天气/闪电/地底震动与两大史诗高潮状态）
  // =========================================================================
  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
    const safeEnv = env || {};
    state.lastElapsed = elapsed;
    const wind = safeEnv.windStrength || 0.4;
    const flash = safeEnv.lightningFlash || 0;
    const nightF = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 1.0;
    const duskF = safeEnv.duskFactor || 0;
    const sunF = safeEnv.sunFactor || 0;
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -4.0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.05;

    // 0. 可逆隐藏引擎 weatherParticles 中廉价 2D 巨型米字/八芒星雪花贴片 InstancedMesh（保留纤细斜雪丝，dispose 100% 复原！）
    if (group.parent && typeof group.parent.getObjectByName === 'function') {
      const wpGroup = group.parent.getObjectByName('weatherParticles');
      if (wpGroup && Array.isArray(wpGroup.children)) {
        for (let i = 0; i < wpGroup.children.length; i++) {
          const ch = wpGroup.children[i];
          if (ch && ch.isInstancedMesh) {
            if (!suppressedWeatherSet.has(ch)) {
              suppressedWeatherSet.add(ch);
              suppressedWeatherMeshes.push({ obj: ch, prevVisible: ch.visible });
            }
            ch.visible = false;
          }
        }
      }
    }

    // 1. 走近显形更新全部出口与 [E] 微交互地标光环（远离隐形、悬浮钻永久隐藏）
    for (let i = 0; i < proximityMarkers.length; i++) {
      const pm = proximityMarkers[i];
      const dist = Math.hypot(px - pm.x, pz - pm.z);
      const prox = THREE.MathUtils.clamp((pm.fadeStart - dist) / Math.max(0.2, pm.fadeStart - pm.fadeFull), 0, 1);
      const smoothProx = prox * prox * (3 - 2 * prox);
      pm.mk.group.visible = smoothProx > 0.015;
      if (pm.mk.group.visible) {
        pm.mk.update(elapsed);
        if (pm.ringMat) {
          pm.ringMat.uniforms.uOpacity.value = pm.baseOp * smoothProx;
        }
      }
    }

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

    // 同步前景雪原后沿雪雾色彩、冰霜微闪与冷银月光（永夜保持深邃蓝黑高反差，拔剑后渐燃晨曦！）
    tmpColA.copy(cMistDay);
    if (duskF > 0.01) tmpColA.lerp(cMistDusk, duskF * 0.75);
    if (nightF > 0.01) tmpColA.lerp(cMistNight, nightF * (0.94 - sa * 0.42));
    if (sa > 0.01) tmpColA.lerp(cMistSolar, sa * 0.36);
    groundHorizonUniforms.uHorizonMistColor.value.copy(tmpColA);
    groundMat.emissiveIntensity = 0.12 + sunF * 0.08 + sa * 0.14 + flash * 0.10;

    frostSheenMat.uniforms.uTime.value = elapsed;
    frostSheenMat.uniforms.uPlayerPos.value.set(px, pz);
    frostSheenMat.uniforms.uSparkle.value = 0.18 + sunF * 0.14 + sa * 0.28 + flash * 0.22;
    frostSheenMat.uniforms.uSolarWarm.value = Math.min(1, sa * 0.9 + duskF * 0.45);
    basinRimDirLight.color.copy(cRimNight).lerp(cRimSolar, sa * 0.65 + duskF * 0.30);
    basinRimDirLight.intensity = 0.56 + sa * 0.62 + sunF * 0.34;

    // 圣剑悬浮回正、冷钢拉丝质感控曝（严格 <= 0.82 告别死白！）
    swordPivot.position.y = 0.72 + sa * 1.18 + Math.sin(elapsed * (2.2 + sa * 2.5)) * (0.04 + sa * 0.10);
    swordPivot.rotation.z = 0.24 * (1 - sa);
    swordPivot.rotation.x = 0.08 * (1 - sa);
    swordPivot.rotation.y = -0.18 * (1 - sa) + sa * Math.sin(elapsed * 0.8) * 0.14;

    if (sa < 0.45) {
      tmpColA.copy(bladeDormantCol).lerp(bladeGoldCol, sa / 0.45);
    } else {
      tmpColA.copy(bladeGoldCol).lerp(bladeSolarCol, (sa - 0.45) / 0.55);
    }
    bladeMat.emissive.copy(tmpColA);
    bladeMat.emissiveIntensity = Math.min(0.82, 0.36 + sa * 0.42 + Math.sin(elapsed * 7.5) * 0.04 * sa);
    bladeRidgeMat.emissiveIntensity = Math.min(0.82, 0.40 + sa * 0.40);
    sunGoldMat.emissiveIntensity = Math.min(0.82, 0.26 + sa * 0.52);
    impactCrackMat.uniforms.uGlow.value = 0.35 + sa * 0.65;

    // 护手空灵星象光轮（待机极其清淡克制，拔剑后盛放为神圣烈日华轮）
    sunEmblemDisc.rotation.z = elapsed * (0.24 + sa * 1.65);
    const embScale = 0.68 + sa * 1.48 + Math.sin(elapsed * 3.6) * 0.04;
    sunEmblemDisc.scale.set(embScale, embScale, 1);
    sunEmblemMat.opacity = 0.10 + sa * 0.40;

    swordGlowMat.opacity = 0.16 + sa * 0.26;
    swordGlowSprite.scale.set(1.9 + sa * 2.6, 2.6 + sa * 3.2, 1);

    // 直贯厚云的 3 层实体太阳白光天柱（防过曝烧白，保持香槟金与雪瓷白高光层次）
    const beamPulse = 0.92 + 0.08 * Math.sin(elapsed * 9.0);
    solarCoreBeamMat.opacity = sa * sa * 0.42 * beamPulse;
    solarCoreBeam.scale.set(0.35 + sa * 0.85, 1, 0.35 + sa * 0.85);
    solarShaftInner.setState(0xfffef4, sa * 0.32 * beamPulse, elapsed * 1.8);
    solarShaftOuter.setState(0xfde68a, sa * 0.20 * beamPulse, elapsed * 1.2);

    groundSolarRing.rotation.z = -elapsed * 0.55;
    groundSolarRingMat.opacity = sa * 0.48 * beamPulse;
    const grScale = 0.6 + sa * 0.85;
    groundSolarRing.scale.set(grScale, grScale, 1);

    // 炽热白金气浪波纹沿天柱向上及向外层层荡开
    for (let i = 0; i < solarShockRings.length; i++) {
      const sr = solarShockRings[i];
      const p = (elapsed * 0.52 + sr.phase) % 1.0;
      const sc = 0.55 + p * 2.85;
      sr.mesh.scale.set(sc, sc, 1);
      sr.mesh.position.y = 1.2 + p * 9.8;
      sr.mat.opacity = sa * Math.sin(p * Math.PI) * 0.42;
    }

    swordPointLight.intensity = Math.min(4.2, 1.15 + sa * 2.85 * beamPulse);
    swordSkyLight.intensity = sa * 3.2 * beamPulse;
    pureSnowMat.emissive.setHex(sa > 0.2 ? 0x3b311c : 0x132645);
    pureSnowMat.emissiveIntensity = 0.13 + sa * 0.14;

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
      // 保留低饱和幽蓝/深紫基础自发光（emissiveIntensity >= 0.42）并硬顶 <= 1.85，彻底防过曝烧白！
      node.mat.emissiveIntensity = Math.min(
        1.85,
        0.42 + auroraWave * 0.12 + node.lit * (0.82 + auroraWave * 0.22) + goldFlash * 0.38 + flash * 0.22
      );
    }
    const avgLit = litCountNorm / Math.max(1, cliffCrystalNodes.length);
    auroraFillLight.intensity = 0.92 + avgLit * 2.2 + flash * 0.9;

    // 天穹黑云裂开 + 永夜幽蓝极光垂幕显现 + 冰原地脉网络 Shader 同步
    stormCloudMat.uniforms.uTime.value = elapsed;
    stormCloudMat.uniforms.uSplit.value = sa;
    stormCloudMat.uniforms.uLightning.value = flash;
    stormCloudMat.uniforms.uNightFactor.value = nightF;

    auroraMat.uniforms.uTime.value = elapsed;
    auroraMat.uniforms.uIntensity.value = (0.34 + avgLit * 0.48) * (0.35 + 0.65 * nightF);

    leyWebMat.uniforms.uTime.value = elapsed;
    leyWebMat.uniforms.uWaveRadius.value = state.swordWaveRadius;
    leyWebMat.uniforms.uSwordActive.value = sa;
    leyWebMat.uniforms.uSealed.value = state.spearSealAnim;

    // 5. 诺曼底地脉军枪与冻硬深蓝战旗的高频震颤 & 冰霜封印演出（端正锚入八角石座，绝不歪斜穿岩！）
    const targetSeal = state.spearReinforced ? 1 : 0;
    state.spearSealAnim += (targetSeal - state.spearSealAnim) * Math.min(1, safeDt * 3.2);
    const sl = state.spearSealAnim;

    const jitter = state.tremorStrength * 0.022;
    spearPivot.position.y = -sl * 0.26;
    spearPivot.rotation.z = -0.025 + Math.sin(elapsed * 46.0) * jitter;
    spearPivot.rotation.x = 0.018 + Math.cos(elapsed * 39.0) * jitter * 0.7;
    // 冻硬的深蓝战旗以横杆套环（局部 X 轴）为枢轴高频冷颤，任意动画帧顶边严格锁死横杆零脱离！
    bannerMesh.rotation.y = 0;
    bannerMesh.rotation.x = 0.06 + Math.sin(elapsed * 34.0) * (0.022 + state.tremorStrength * 0.065);
    spearBladeMat.emissiveIntensity = Math.min(0.85, 0.16 + sl * 0.62 + state.tremorStrength * 0.18);

    sealRingInner.rotation.z = elapsed * 0.9;
    sealRingOuter.rotation.z = -elapsed * 0.55;
    sealRingMat.opacity = sl * (0.58 + 0.18 * Math.sin(elapsed * 3.4));
    sealPillar.setState(0x7dd3fc, sl * 0.28, elapsed * 1.5);
    bannerMat.emissive.setHex(sl > 0.35 ? 0x1e4ea8 : 0x0a1c3b);
    bannerMat.emissiveIntensity = 0.18 + sl * 0.48;
    sealRuneMat.opacity = sl * (0.72 + 0.22 * Math.sin(elapsed * 4.2));
    for (let i = 0; i < sealRunes.length; i++) {
      const rn = sealRunes[i];
      const a = rn.angle + elapsed * 1.15;
      rn.mesh.position.set(0.15 + Math.cos(a) * 1.28, rn.yOff + Math.sin(elapsed * 2.6 + i) * 0.16, Math.sin(a) * 0.96);
      rn.mesh.rotation.y = -a;
    }
    riftLight.intensity = 1.15 + state.tremorStrength * 1.6 + sl * 2.2;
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
        sw.mat.opacity = (1.0 - p) * (1.0 - p) * 0.80;
      } else {
        sw.mat.opacity = 0;
      }
    }

    // 6. 古龙「叙拉古」蜕壳冰甲山丘共振与暗蓝寒雾滚涌
    state.moltResonance = Math.max(0, state.moltResonance - safeDt * 0.36);
    const mr = state.moltResonance;
    const corePulse = 0.5 + 0.5 * Math.sin(elapsed * (2.6 + mr * 8.0));
    const coreSuppress = 1.0 - sa * 0.55;
    iceCore.rotation.y = elapsed * (0.7 + mr * 3.5);
    iceCore.scale.setScalar((0.82 + corePulse * 0.18 + mr * 0.30) * (0.75 + coreSuppress * 0.25));
    iceCoreMat.opacity = (0.38 + corePulse * 0.24 + mr * 0.26) * coreSuppress;
    iceCoreHaloMat.opacity = (0.28 + corePulse * 0.18 + mr * 0.30) * coreSuppress;
    dragonLight.intensity = (1.85 + corePulse * 0.95 + mr * 4.6) * coreSuppress;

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
      cm.mat.opacity = (0.16 + mr * 0.32) * coreSuppress;
    }

    // 7. 残垣引火盆（焦炭燃柴+柔边体积琥珀焰控曝 <= 0.85！）、东侧矿灯、风崖星仪、紫色剑穗微动
    const targetBraz = state.brazierLit ? 1 : 0;
    state.brazierGlow += (targetBraz - state.brazierGlow) * Math.min(1, safeDt * 3.5);
    const bg = state.brazierGlow;
    const flFlick = 0.90 + 0.10 * Math.sin(elapsed * 11.5);
    brazierVolFlameMat.uniforms.uTime.value = elapsed;
    brazierVolFlameMat.uniforms.uIntensity.value = THREE.MathUtils.clamp((0.46 + bg * 0.42) * flFlick, 0.38, 0.86);
    for (let i = 0; i < brazierFlames.length; i++) {
      const f = brazierFlames[i];
      const bs = f.baseScale;
      const hLift = 0.62 + bg * 0.52;
      f.mesh.scale.set(
        bs.sx * (0.94 + 0.08 * Math.sin(elapsed * 9.0 + i)),
        bs.sy * hLift * (0.92 + 0.14 * Math.sin(elapsed * 12.5 + i * 1.7)),
        bs.sz * (0.94 + 0.08 * Math.cos(elapsed * 8.5 + i))
      );
    }
    for (let i = 0; i < boltEmissiveMats.length; i++) {
      boltEmissiveMats[i].emissiveIntensity = Math.min(0.84, 0.14 + bg * 0.66 * flFlick);
    }
    coalMat.emissiveIntensity = Math.min(0.84, (0.48 + bg * 0.34) * flFlick);
    brazierLight.intensity = (0.92 + bg * 1.85) * flFlick;

    // 东侧坑口暖黄孤灯摇晃（严格保留已获好评的控曝灯效）
    mineLanternPivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 1.5)) * (0.08 + wind * 0.08);
    mineLanternPivot.rotation.x = Math.cos(elapsed * 1.4) * 0.05;
    const lampFlick = 0.94 + 0.06 * Math.sin(elapsed * 8.4);
    lanternGlassMat.emissiveIntensity = THREE.MathUtils.clamp((0.98 + nightF * 0.14) * lampFlick, 0.90, 1.18);
    mineLampLight.intensity = THREE.MathUtils.clamp((1.04 + nightF * 0.18) * lampFlick, 0.92, 1.24);
    lanternHaloMat.opacity = Math.min(0.34, (0.24 + nightF * 0.08) * lampFlick);

    // 后方极北寒铁风神星仪、右侧紫色剑穗、中央安魂石环锻铁风灯与战后旗杆轻晃（零 GC）
    windOuterIronRing.rotation.y = elapsed * 0.45;
    windWayRing.rotation.z = elapsed * 1.1;
    windWayRing.rotation.y = -elapsed * 0.7;
    windCoreCrystal.rotation.y = elapsed * 1.4;
    windCoreCrystal.position.y = 3.48 + Math.sin(elapsed * 2.2) * 0.07;
    purpleTassel.rotation.z = 0.48 + Math.sin(elapsed * (2.6 + wind * 2.2)) * 0.14;

    for (let i = 0; i < stormLanterns.length; i++) {
      const sln = stormLanterns[i];
      const swayAmp = 0.055 + wind * 0.085 + state.tremorStrength * 0.04;
      sln.pivot.rotation.z = Math.sin(elapsed * (1.9 + wind * 1.3) + sln.phase) * swayAmp;
      sln.pivot.rotation.x = Math.cos(elapsed * 1.45 + sln.phase) * swayAmp * 0.65;
      const flick = 0.94 + 0.06 * Math.sin(elapsed * 9.5 + sln.phase);
      sln.glassMat.emissiveIntensity = THREE.MathUtils.clamp((0.96 + nightF * 0.14 + sa * 0.08) * flick, 0.90, 1.18);
      sln.haloMat.opacity = Math.min(0.34, (0.22 + nightF * 0.08 + sa * 0.05) * flick);
    }
    for (let i = 0; i < battlePennants.length; i++) {
      const bp = battlePennants[i];
      bp.mesh.rotation.y = bp.baseRotY + Math.sin(elapsed * (24.0 + wind * 10.0) + bp.phase) * (0.018 + wind * 0.032 + state.tremorStrength * 0.03);
    }

    // 8. 粒子更新（零新对象分配）
    // 8A0. 极北风暴斜掠细小柔和微雪粒（26° 斜风飘掠，彻底取代巨型 2D 八芒星雪花盖章！）
    fineSnowMat.uniforms.uTime.value = elapsed;
    const snowPosAttr = fineSnowGeo.attributes.position;
    const snowWindX = 1.55 + wind * 2.4;
    for (let i = 0; i < fineSnowCount; i++) {
      let sx = snowPosAttr.getX(i) - fineSnowSpeed[i] * 0.56 * snowWindX * safeDt + Math.sin(elapsed * 1.7 + fineSnowPhase[i]) * 0.25 * safeDt;
      let sy = snowPosAttr.getY(i) - fineSnowSpeed[i] * (0.95 + wind * 0.35) * safeDt;
      if (sy < 0.08 || sx < -23.0) {
        sx = -18.0 + ((i * 73.13 + elapsed * 7.0) % 44.0);
        sy = 12.2 + (i % 7) * 0.45;
      }
      snowPosAttr.setXY(i, sx, sy);
    }
    snowPosAttr.needsUpdate = true;
    fineSnowMat.uniforms.uOpacity.value = 0.48 + (safeEnv.rainIntensity || 0) * 0.22;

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
    iceFallMat.opacity = 0.28 + state.tremorStrength * 0.42;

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
    sparkMat.opacity = 0.14 + sa * 0.62;
    sparkMat.size = 0.26 + sa * 0.24;

    // 8C. 火油引火盆克制细火星（对齐 (-9.60, ..., -0.14)，常驻微飘，重燃时加密升腾）
    emberMat.opacity = 0.34 + bg * 0.46;
    const emPosAttr = emberGeo.attributes.position;
    for (let i = 0; i < emberCount; i++) {
      let ey = emPosAttr.getY(i) + emberSpd[i] * (0.65 + bg * 0.65) * safeDt;
      if (ey > 2.35 + bg * 0.85) ey = 0.62;
      const ex = -9.60 + Math.sin(elapsed * 2.8 + i * 1.3) * 0.24;
      const ez = -0.14 + Math.cos(elapsed * 2.3 + i * 1.7) * 0.20;
      emPosAttr.setXYZ(i, ex, ey, ez);
    }
    emPosAttr.needsUpdate = true;

    // 8D. 千万赫兰子民心火祈愿汇流粒子（向「索尔希里奥多」剑身弧线汇聚）
    prayerMat.opacity = sa * 0.78;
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
    for (let i = 0; i < suppressedWeatherMeshes.length; i++) {
      try {
        suppressedWeatherMeshes[i].obj.visible = suppressedWeatherMeshes[i].prevVisible;
      } catch (_) {}
    }
    suppressedWeatherMeshes.length = 0;
    suppressedWeatherSet.clear();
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
 * 终章 · 安魂之地（requiem_basin）— 远景全景精修层（R1 + R7 · R2 极北风暴永夜调光）
 *
 * 主题意象：极北风暴永夜深蓝黑云、幽蓝极光雪谷全景与冷银月辉层峦（拔出圣剑 swordSplit>0 后破冰绽放暖金晨曦）。
 * 规范约束：
 *   - 零 import 语句；通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载手绘全景弧幕 assets/world3d/backdrops/requiem_basin_far.webp（fallbackType: 'snow'），永夜深度冷蓝滤色彻底压制白天粉紫感
 *   - 可逆掩隐挡在弧幕前方的非 Cone 纯色远山墙（innerAlpineRidge / outerAlpineRidge）及旧版圆锥远山，
 *     保留并监听极北风暴黑云 stormCloudMesh 的 uSplit 响应圣剑破晓演出
 *     （dispose() 100% 完整复原，绝不误伤安魂石坛、残柱、石碑、圣剑、地脉军枪、低位矿晶与可走冰原地面）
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

      // 受光云腹（中性雪银冷灰基底，交由着色器 uGlowTint 精确区分永夜幽蓝极光与破晓暖金，杜绝永夜透出粉橘！）
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.94));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.94);
      gRim.addColorStop(0.0, `rgba(218, 236, 255, ${(p.alpha * p.warm * 0.85).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(176, 208, 242, ${(p.alpha * p.warm * 0.40).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(176, 208, 242, 0)');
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
 * 构建远谷天际极光/破晓光幕（默认夜雪为清透银蓝极光微芒，昼/黄昏或拔出圣剑 swordSplit>0 时绽放暖金晨曦！）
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
      uIntensity: { value: 0.18 },
      uWarmMix: { value: 0.05 },
      uSwordSplit: { value: 0 },
      uWarmCol: { value: new THREE.Color(0xfde68a) },
      uSilverCol: { value: new THREE.Color(0x9ad4fc) },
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
      uniform float uWarmMix;
      uniform float uSwordSplit;
      uniform vec3 uWarmCol;
      uniform vec3 uSilverCol;
      varying vec2 vUv;
      void main() {
        // 偏右雪谷山口核心（u≈0.61，对齐远谷山口；永夜呈现幽蓝极光垂幕丝波，破晓/拔剑呈暖金霞光）
        float cx = 0.61 + sin(uTime * 0.14) * 0.015;
        float dx = (vUv.x - cx) * 2.1;
        float dy = (vUv.y - 0.34) * 2.3;
        float sunGlow = exp(-(dx * dx * 1.4 + dy * dy * 2.8));

        // 永夜幽蓝极光竖向光幔折皱 + 斜射光束
        float auroraWave = 0.52 + 0.48 * sin(vUv.x * 22.0 + sin(vUv.x * 7.0 + uTime * 0.25) * 1.8 - uTime * 0.36);
        float auroraCurtain = auroraWave * smoothstep(0.18, 0.56, vUv.y) * smoothstep(0.98, 0.44, vUv.y);
        float angle = (vUv.x - cx) * 9.0 + (vUv.y - 0.25) * 2.2;
        float rays = 0.62 + 0.38 * sin(angle * 3.0 + uTime * 0.28) * cos(angle * 1.7 - uTime * 0.20);
        float horizonBand = exp(-pow((vUv.y - 0.26) * 4.2, 2.0));

        float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float vertFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.72, vUv.y);

        float warmT = clamp((sunGlow * 0.85 + 0.15) * uWarmMix + uSwordSplit * 0.60, 0.0, 1.0);
        vec3 col = mix(uSilverCol, uWarmCol, warmT);
        col += vec3(0.08, 0.36, 0.58) * auroraCurtain * (1.0 - warmT) * 0.55;
        col += vec3(1.0, 0.96, 0.84) * sunGlow * uSwordSplit * 0.58;

        float nightAurora = auroraCurtain * 0.72 * (1.0 - uWarmMix);
        float strength = (sunGlow * (0.30 + 0.68 * uWarmMix) * (0.68 + rays * 0.32) + horizonBand * 0.24 + nightAurora) * (1.0 + uSwordSplit * 0.82);
        float alpha = clamp(strength * sideFade * vertFade * uIntensity, 0.0, 0.78);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 8.2, zPos);
  mesh.renderOrder = -8;
  return { mesh, material: mat };
}

/**
 * 构建同心下缘大气雾融合幕（将冻土冰原后沿无缝化入远方冰湖雪谷全景与 scene.fog 雾色）
 */
function createHorizonFogVeil(THREE, tracker, arcCenterZ) {
  const zPos = -36.9;
  const geo = createConcentricArcGeo(THREE, tracker, 100, 14.5, arcCenterZ - zPos, 36, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uFogColor: { value: new THREE.Color(0x162748) },
      uWarmColor: { value: new THREE.Color(0xdcc28c) },
      uOpacity: { value: 0.42 },
      uWarmMix: { value: 0.03 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFogColor;
      uniform vec3 uWarmColor;
      uniform float uOpacity;
      uniform float uWarmMix;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        float bottomRise = smoothstep(0.0, 0.14, vUv.y);
        float vertical = exp(-pow(max(0.0, vUv.y - 0.14) * 2.45, 1.6)) * bottomRise;
        float sunZone = exp(-pow((vUv.x - 0.61) / 0.24, 2.0));
        vec3 col = mix(uFogColor, uWarmColor, sunZone * uWarmMix * (0.35 + 0.65 * vUv.y));
        float alpha = clamp(vertical * sideFade * uOpacity, 0.0, 0.72);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 1.4, zPos);
  mesh.renderOrder = -9;
  return { mesh, material: mat };
}

/**
 * 构建前推羽化高山雪雾地平线过渡带（跨越 z = -17..-25, y = -0.2..3.6，彻底消弭地面后沿桌边感，
 * 将前景雪原无缝融接进 requiem_basin_far.webp 明亮冰湖近岸！）
 */
function createForwardAlpineMistBand(THREE, tracker, {
  arcCenterZ,
  zPos = -18.8,
  yPos = 1.65,
  width = 76,
  height = 4.2,
  baseOpacity = 0.56,
  seed = 1.7,
  renderOrder = -4,
} = {}) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, arcCenterZ - zPos, 40, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x162748) },
      uCrestColor: { value: new THREE.Color(0x28436e) },
      uWarmColor: { value: new THREE.Color(0xead6a8) },
      uWarmMix: { value: 0.02 },
      uOpacity: { value: baseOpacity },
      uSeed: { value: seed },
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
      uniform vec3 uMistColor;
      uniform vec3 uCrestColor;
      uniform vec3 uWarmColor;
      uniform float uWarmMix;
      uniform float uOpacity;
      uniform float uSeed;
      varying vec2 vUv;

      void main() {
        float drift1 = sin(vUv.x * 13.0 + uTime * 0.16 + uSeed) * 0.5 + 0.5;
        float drift2 = cos(vUv.x * 27.0 - uTime * 0.22 + uSeed * 2.1) * 0.5 + 0.5;
        float wisp = 0.72 + 0.28 * (drift1 * 0.62 + drift2 * 0.38);

        // 底部平滑起雾遮蔽接缝，中部浓润羽化，上部轻柔散入冰湖与雪峰视野
        float botFeather = smoothstep(0.0, 0.24, vUv.y);
        float topFeather = exp(-pow(max(0.0, vUv.y - 0.28) * 2.35, 1.75));
        float sideFeather = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

        // 中央冰湖豁口处略减高雾，让湖面清澈倒影自然呼吸
        float centerDip = 1.0 - 0.20 * exp(-pow((vUv.x - 0.52) / 0.24, 2.0)) * smoothstep(0.32, 0.85, vUv.y);
        float sunZone = exp(-pow((vUv.x - 0.60) / 0.26, 2.0));

        vec3 col = mix(uMistColor, uCrestColor, smoothstep(0.10, 0.72, vUv.y) * 0.62 + drift1 * 0.18);
        col = mix(col, uWarmColor, sunZone * uWarmMix * (0.45 + 0.55 * vUv.y));

        float alpha = clamp(botFeather * topFeather * sideFeather * centerDip * wisp * uOpacity, 0.0, 0.78);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, yPos, zPos);
  mesh.renderOrder = renderOrder;
  return { mesh, material: mat, baseOpacity };
}

/**
 * 构建雕塑起伏低矮冰川雪堤脊（跨越 z = -15..-23，以有机三维雪丘折线彻底打破平直地平线边缘！）
 */
function createUndulatingSnowBerm(THREE, tracker, {
  width = 68,
  depth = 5.4,
  zCenter = -17.6,
  maxWingHeight = 2.4,
  centerHeight = 0.55,
  seed = 19,
  uSegs = 72,
  vSegs = 10,
} = {}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 front snow skirt .. 0.48 crest .. 1.0 back slope into lake mist
    const profile = v <= 0.48
      ? Math.pow(v / 0.48, 1.05)
      : Math.pow(1.0 - (v - 0.48) / 0.52, 1.35);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const x = (u - 0.5) * width;
      const edgeTaper = Math.sin(u * Math.PI);
      const wingFactor = Math.min(1, Math.pow(Math.abs(u - 0.52) / 0.38, 1.65));

      const waveZ =
        Math.sin(u * Math.PI * 5.0 + seed) * 1.35 +
        Math.cos(u * Math.PI * 11.0 - seed * 0.7) * 0.62;
      const z = zCenter + (v - 0.5) * depth + waveZ * Math.sin(v * Math.PI);

      const ridgeNoise =
        0.55 +
        0.26 * Math.sin(u * Math.PI * 7.0 + seed * 1.1) +
        0.16 * Math.cos(u * Math.PI * 15.0 - seed * 0.6) +
        0.08 * Math.sin(u * Math.PI * 29.0 + seed * 2.0);
      const targetH = (centerHeight + (maxWingHeight - centerHeight) * wingFactor) * Math.max(0.28, ridgeNoise) * Math.pow(edgeTaper, 0.35);
      const y = -0.18 + targetH * profile;

      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      // 雪堤顶点着色：永夜深蓝冰影底 → 冷银月光雪脊（压低过亮白底）
      const crest = Math.max(0, Math.min(1, profile * 0.90 + (1.0 - v) * 0.12));
      colors[idx * 3] = 0.34 + crest * 0.42;
      colors[idx * 3 + 1] = 0.48 + crest * 0.36;
      colors[idx * 3 + 2] = 0.68 + crest * 0.24;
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

  const mat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0x5c7ca4,
    emissive: new THREE.Color(0x0b1933),
    emissiveIntensity: 0.16,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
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

  const cGold = new THREE.Color(0xd8c996);
  const cPearl = new THREE.Color(0xdceeff);
  const cIce = new THREE.Color(0x68c4f4);
  const cAuroraCyan = new THREE.Color(0x38a3e8);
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
    if (pick < 0.44) tmpCol.copy(cIce);
    else if (pick < 0.72) tmpCol.copy(cAuroraCyan);
    else if (pick < 0.90) tmpCol.copy(cPearl);
    else tmpCol.copy(cGold);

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
   * 1. 可逆清理遮挡全景弧幕的非 Cone 纯色远山墙与暗炭云板（dispose 100% 复原）
   *    - 精准掩隐 innerAlpineRidge / outerAlpineRidge（vertexColors BufferGeometry 环盆地远山墙）
   *      及兼容旧版双圆锥远山，彻底释放初晴冰湖与破晓雪谷全景视野
   *    - 仅掩隐失去山体依托的高位/中央悬空崖壁魔晶簇，保留全部贴地低位魔晶、两翼岩壁、
   *      安魂石坛、7 根残缺凹槽断柱、4 座浮雕石碑、锻铁风灯、圣剑、军枪与可走冰原地面
   *    - 可逆掩隐暗灰压顶的旧风暴云板，同时读取其 uSplit 联动圣剑拔剑破晓爆发！
   * ========================================================================== */
  const restoredVisibility = [];
  const restoredScales = [];
  const seenHidden = new Set();
  const hideObj = (obj) => {
    if (!obj || seenHidden.has(obj)) return;
    seenHidden.add(obj);
    restoredVisibility.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
  };
  let stormSplitUniform = null;

  if (built && built.group && Array.isArray(built.group.children)) {
    try {
      built.group.updateMatrixWorld(true);
    } catch (_) {}

    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      // 先捕获极北风暴黑云 stormCloudMesh 的 uSplit（保留黑云实体不隐藏，确保永夜深蓝黑云史诗氛围！）
      if (
        obj.isMesh &&
        obj.material &&
        obj.material.uniforms &&
        obj.material.uniforms.uSplit &&
        ((obj.userData && obj.userData.isStormCloud) || (obj.position && obj.position.y > 8.5 && obj.position.z < -15.0))
      ) {
        stormSplitUniform = obj.material.uniforms.uSplit;
        continue;
      }

      if (obj.userData && obj.userData.keepInFarLayer) continue;

      // (a0) 精准识别非 Cone 纯色远山墙 innerAlpineRidge / outerAlpineRidge
      //      严格避开可走雪原地面 ground（已标 keepInFarLayer 且无 vertexColors）与所有中近景地标 Group
      if (
        obj.isMesh &&
        !obj.isPoints &&
        !obj.isInstancedMesh &&
        obj.material &&
        obj.material.vertexColors &&
        obj.geometry &&
        (obj.geometry.type === 'BufferGeometry' || obj.geometry.type === 'PlaneGeometry')
      ) {
        if (!obj.geometry.boundingBox && typeof obj.geometry.computeBoundingBox === 'function') {
          try { obj.geometry.computeBoundingBox(); } catch (_) {}
        }
        const bb = obj.geometry.boundingBox;
        const isAlpineWall = bb
          ? (bb.min.z <= -8.0 && (bb.max.x - bb.min.x) >= 30.0 && (bb.max.y - bb.min.y) >= 6.0)
          : !!(obj.geometry.attributes && obj.geometry.attributes.color);
        if (isAlpineWall) {
          hideObj(obj);
          continue;
        }
      }

      // (a1) 兼容旧版 addCliffPeak 创建的双圆锥雪山 Group（y === -0.4, 2 个 ConeGeometry 子件）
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
          hideObj(obj);
          continue;
        }
        if (obj.position.z <= -12.5 && Math.abs(obj.position.x) <= 9.5 && radius >= 5.5) {
          restoredScales.push({ obj, prevY: obj.scale.y });
          obj.scale.y = obj.scale.y * 0.28;
          continue;
        }
      }

      // (b) 彻底可逆隐藏所有依赖远山崖壁的悬空/孤立魔晶簇（含显式 isCliffDependent 标记与旧版兼容匹配）
      //     所有接地低位晶簇（y === 0 且稳嵌覆雪岩座）与地面地标 100% 保留
      if (obj.userData && obj.userData.isCliffDependent) {
        hideObj(obj);
        continue;
      }
      if (
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -6.0 &&
        obj.position.y >= 1.5 &&
        Array.isArray(obj.children) &&
        obj.children.length >= 2 &&
        obj.children[0] &&
        obj.children[0].geometry &&
        (obj.children[0].geometry.type === 'CylinderGeometry' || obj.children[0].geometry.type === 'BufferGeometry')
      ) {
        hideObj(obj);
        continue;
      }

      // (c) 旧版 stormCloudMesh 兼容捕获：仅监听 uSplit 联动拔剑破晓，绝不隐藏风暴黑云！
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
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（assets/world3d/backdrops/requiem_basin_far.webp）
   *    共享同心弧心 ARC_CENTER_Z = 20.0；z = -39.0, curveRadius = 59.0
   *    y = 4.4, height = 31 → 覆盖 y ∈ [-11.1, +19.9]：
   *    永夜下通过深冷靛蓝滤色压制原画日出粉紫亮色，仅保留雪峰与冰湖轮廓；拔剑破晓渐燃为暖金天光！
   * ========================================================================== */
  const ARC_CENTER_Z = 20.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 4.4, -39.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/requiem_basin_far.webp',
    fallbackType: 'snow',
    width: 104,
    height: 31,
    curveRadius: ARC_CENTER_Z - (-39.0),
    fog: false,
    opacity: 0.99,
    tint: 0x162b4d,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.28,
    parallax: 0.11,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 2.5 同心下缘大气雾融合幕（将盆地冻土边缘柔和融入远谷冰湖与 scene.fog 雾色）
   * ========================================================================== */
  const horizonFogVeil = createHorizonFogVeil(THREE, tracker, ARC_CENTER_Z);
  group.add(horizonFogVeil.mesh);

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
    mesh.renderOrder = -7;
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
      yPos: 2.2,
      width: 92,
      height: 10.0,
      baseOpacity: 0.28,
      parallaxFactor: 0.22,
      dayHex: 0xd8ecff,
      duskHex: 0x9aa4c2,
      nightHex: 0x1a2e52,
      texOpts: {
        seed: 901,
        baseYRatio: 0.62,
        ridgeAmp: 0.28,
        valleyDipU: 0.56,
        valleyDipDepth: 0.34,
        ridgeColor: '#4c72a4',
        snowCrestColor: '#c4def8',
        goldRimColor: '#a4cff6',
        mistColor: '#7ea6d4',
        mistOpacity: 0.64,
        goldRimAlpha: 0.22,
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
      yPos: 1.3,
      width: 86,
      height: 7.4,
      baseOpacity: 0.24,
      parallaxFactor: 0.15,
      dayHex: 0xc2e0fb,
      duskHex: 0x8692b6,
      nightHex: 0x142646,
      texOpts: {
        seed: 1123,
        baseYRatio: 0.66,
        ridgeAmp: 0.22,
        valleyDipU: 0.55,
        valleyDipDepth: 0.30,
        ridgeColor: '#3f6294',
        snowCrestColor: '#b4d2f2',
        goldRimColor: '#90c2f2',
        mistColor: '#6b94c4',
        mistOpacity: 0.70,
        goldRimAlpha: 0.18,
        peaks: [
          { u: 0.18, w: 0.14, h: 0.52 },
          { u: 0.80, w: 0.14, h: 0.56 },
        ],
      },
    },
    {
      zPos: -24.2,
      yPos: 0.5,
      width: 80,
      height: 5.2,
      baseOpacity: 0.26,
      parallaxFactor: 0.08,
      dayHex: 0xe4f2ff,
      duskHex: 0x9aa8c4,
      nightHex: 0x1c3258,
      texOpts: {
        seed: 1367,
        baseYRatio: 0.72,
        ridgeAmp: 0.14,
        valleyDipU: 0.54,
        valleyDipDepth: 0.22,
        ridgeColor: '#5278aa',
        snowCrestColor: '#c8e0f8',
        goldRimColor: '#a2ccf2',
        mistColor: '#82aad6',
        mistOpacity: 0.78,
        goldRimAlpha: 0.16,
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
    mesh.renderOrder = -6;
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
   * 5.5 雕塑起伏低矮冰川雪堤脊（z = -15..-23）+ 前推羽化高山雪雾过渡带（z = -17..-25, y = -0.2..3.6）
   *     彻底消除 z = -24.5 平直桌边截断，无缝衔接近景雪原与 requiem_basin_far.webp 明亮冰湖岸线！
   * ========================================================================== */
  const snowBermFront = createUndulatingSnowBerm(THREE, tracker, {
    width: 68,
    depth: 5.2,
    zCenter: -16.8,
    maxWingHeight: 2.35,
    centerHeight: 0.42,
    seed: 19,
  });
  const snowBermBack = createUndulatingSnowBerm(THREE, tracker, {
    width: 74,
    depth: 5.8,
    zCenter: -21.2,
    maxWingHeight: 3.10,
    centerHeight: 0.68,
    seed: 53,
  });
  group.add(snowBermFront.mesh, snowBermBack.mesh);

  const forwardMistBack = createForwardAlpineMistBand(THREE, tracker, {
    arcCenterZ: ARC_CENTER_Z,
    zPos: -23.4,
    yPos: 1.75,
    width: 82,
    height: 4.5,
    baseOpacity: 0.58,
    seed: 1.7,
    renderOrder: -4,
  });
  const forwardMistFront = createForwardAlpineMistBand(THREE, tracker, {
    arcCenterZ: ARC_CENTER_Z,
    zPos: -18.2,
    yPos: 1.55,
    width: 74,
    height: 3.9,
    baseOpacity: 0.44,
    seed: 4.3,
    renderOrder: -3,
  });
  group.add(forwardMistBack.mesh, forwardMistFront.mesh);

  /* ==========================================================================
   * 6. 远谷极光与破冰星尘微粒
   * ========================================================================== */
  const horizonMotes = createFarHorizonMotes(THREE, tracker, rng);
  horizonMotes.points.renderOrder = -2;
  group.add(horizonMotes.points);

  /* ==========================================================================
   * 7. 实时帧更新（零 GC 预分配色值；夜雪呈现月辉银蓝极光，破晓或拔剑 swordSplit>0 才绽放暖金朝阳！）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -12.0;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 12.0;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 极北风暴永夜深蓝黑云 + 幽蓝极光 + 冷银月光 ↔ 破晓暖金四时统一调色板（彻底压制永夜粉紫白天感！）
  const cDayBackdrop = new THREE.Color(0xe6f2ff);
  const cDuskBackdrop = new THREE.Color(0xc4b0c8);
  const cNightBackdrop = new THREE.Color(0x0b1c3c); // 极低红通道滤除底图日出粉紫，呈现纯粹极北永夜深蓝冰谷！
  const cSolarBackdrop = new THREE.Color(0xfff6dc);

  const cFogDay = new THREE.Color(0xd2e6fa);
  const cFogDusk = new THREE.Color(0x7c6a84);
  const cFogNight = new THREE.Color(0x162748); // 与前景 groundHorizonUniforms cMistNight 1:1 严丝合缝！
  const cFogCrestNight = new THREE.Color(0x28436e);
  const cFogCrestDay = new THREE.Color(0xeef6ff);
  const cFlash = new THREE.Color(0x9bc8f4);

  const cCloudDay = new THREE.Color(0xeef6ff);
  const cCloudDusk = new THREE.Color(0xb6a4bc);
  const cCloudNight = new THREE.Color(0x14223d); // 极北风暴黑蓝压顶云层
  const cCloudGlowDay = new THREE.Color(0xfff4cc);
  const cCloudGlowDusk = new THREE.Color(0xe8bd8c);
  const cCloudGlowNight = new THREE.Color(0x274d7e); // 幽蓝极光映亮风暴云腹

  const cVeilWarmDay = new THREE.Color(0xfde68a);
  const cVeilWarmNight = new THREE.Color(0xdcc28c);
  const cVeilSilverDay = new THREE.Color(0x9ad4fc);
  const cVeilSilverNight = new THREE.Color(0x34b6f4); // 幽蓝极光主色

  const cBermDay = new THREE.Color(0xdceaf8);
  const cBermNight = new THREE.Color(0x3a5680);
  const cBermEmisNight = new THREE.Color(0x0b1933);
  const cBermEmisSolar = new THREE.Color(0x5c4c34);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpColC = new THREE.Color();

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

    // 暖金朝阳仅在白昼/黄昏或拔剑破晓（swordSplit > 0）时绽放，默认极北风暴永夜保持深蓝黑云+幽蓝极光！
    const goldenDawnActive = THREE.MathUtils.clamp(
      sun * 0.85 + dusk * 0.65 + swordSplit * 1.15 - night * (0.95 - swordSplit * 0.95),
      0,
      1
    );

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

    // 1. 全景弧幕与前景永夜深蓝雪原统一明度/色温（压制底图白天粉紫，拔剑破晓后渐燃暖金！）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, null, smoothCamX);
    }

    tmpColB.copy(cFogDay);
    if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.78);
    if (night > 0.01) tmpColB.lerp(cFogNight, night * (0.96 - swordSplit * 0.48));
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.28);

    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.70);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * (0.96 - swordSplit * 0.68));
      if (swordSplit > 0.01) tmpColA.lerp(cSolarBackdrop, swordSplit * 0.56);

      const hazeMix = Math.min(0.42, 0.14 + fog * 0.22 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.26);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayEmit = 0.80 + sun * 0.14;
      const duskEmit = 0.62;
      const nightEmit = 0.26 + swordSplit * 0.54;
      let emit = THREE.MathUtils.lerp(dayEmit, duskEmit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightEmit, night);
      emit *= (1.0 - fog * 0.10);
      backdrop.material.emissiveIntensity = emit + lightning * 0.22;
    }

    // 1.5 同心下缘雾幕 + 前推雪雾过渡带 + 雕塑低矮冰川雪堤协同融合
    const uFogVeil = horizonFogVeil.material.uniforms;
    uFogVeil.uFogColor.value.copy(tmpColB);
    uFogVeil.uOpacity.value = THREE.MathUtils.clamp(
      0.34 + fog * 0.28 + rain * 0.08 - swordSplit * 0.06,
      0.24,
      0.68
    );
    uFogVeil.uWarmMix.value = THREE.MathUtils.clamp(
      0.01 + goldenDawnActive * 0.46,
      0.0,
      0.52
    );
    horizonFogVeil.mesh.position.x = smoothCamX * 0.20;

    tmpColC.copy(cFogCrestDay).lerp(cFogCrestNight, night * (0.94 - swordSplit * 0.55));
    const fmBackU = forwardMistBack.material.uniforms;
    fmBackU.uTime.value = elapsed;
    fmBackU.uMistColor.value.copy(tmpColB);
    fmBackU.uCrestColor.value.copy(tmpColC);
    fmBackU.uWarmMix.value = goldenDawnActive * 0.42;
    fmBackU.uOpacity.value = THREE.MathUtils.clamp(forwardMistBack.baseOpacity * (0.92 + fog * 0.24), 0.38, 0.74);
    forwardMistBack.mesh.position.x = smoothCamX * 0.12;

    const fmFrontU = forwardMistFront.material.uniforms;
    fmFrontU.uTime.value = elapsed;
    fmFrontU.uMistColor.value.copy(tmpColB);
    fmFrontU.uCrestColor.value.copy(tmpColC);
    fmFrontU.uWarmMix.value = goldenDawnActive * 0.36;
    fmFrontU.uOpacity.value = THREE.MathUtils.clamp(forwardMistFront.baseOpacity * (0.88 + fog * 0.24), 0.30, 0.62);
    forwardMistFront.mesh.position.x = smoothCamX * 0.06;

    // 雕塑雪堤色泽同步极北永夜高反差与拔剑暖光
    tmpColA.copy(cBermDay).lerp(cBermNight, night * (0.92 - swordSplit * 0.52));
    tmpColC.copy(cBermEmisNight).lerp(cBermEmisSolar, goldenDawnActive * 0.65);
    snowBermFront.material.color.copy(tmpColA);
    snowBermFront.material.emissive.copy(tmpColC);
    snowBermFront.material.emissiveIntensity = 0.16 + swordSplit * 0.26 + lightning * 0.14;
    snowBermBack.material.color.copy(tmpColA);
    snowBermBack.material.emissive.copy(tmpColC);
    snowBermBack.material.emissiveIntensity = 0.18 + swordSplit * 0.24 + lightning * 0.14;

    // 2. 远谷天际幽蓝极光/破晓光幕（永夜幽蓝极光垂幕，破晓/拔剑后绽放暖金朝阳！）
    const uVeil = dawnVeil.material.uniforms;
    uVeil.uTime.value = elapsed;
    uVeil.uSwordSplit.value = swordSplit;
    uVeil.uWarmMix.value = goldenDawnActive * 0.94;
    tmpColA.copy(cVeilWarmDay).lerp(cVeilWarmNight, night * 0.55);
    uVeil.uWarmCol.value.copy(tmpColA);
    tmpColB.copy(cVeilSilverDay).lerp(cVeilSilverNight, night * 0.88);
    uVeil.uSilverCol.value.copy(tmpColB);
    uVeil.uIntensity.value = THREE.MathUtils.clamp(
      0.24 + goldenDawnActive * 0.36 + swordSplit * 0.28 + lightning * 0.16 - fog * 0.04,
      0.16,
      0.78
    );
    dawnVeil.mesh.position.x = smoothCamX * 0.22;

    // 3. 高空风暴云带（永夜深蓝黑云 + 极光冷蓝底边，破晓/拔剑暖金受光）
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.72);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * (0.95 - swordSplit * 0.50));
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.34);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.74);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * (0.96 - swordSplit * 0.68));

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.65 + wind * 1.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.28 + goldenDawnActive * 0.38 + swordSplit * 0.22;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.68,
        cb.baseOpacity * (0.95 + fog * 0.22 + swordSplit * 0.14) + lightning * 0.10
      );
      cb.mesh.position.x = smoothCamX * (0.20 - i * 0.04);
    }

    // 4. 三层深蓝极夜雪谷柔雾山脊
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.74);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * (0.95 - swordSplit * 0.52));
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.24);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.34 + mr.phase);
      mr.mat.opacity = Math.min(0.52, mr.baseOpacity * (0.92 + fog * 0.45) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.13 + mr.phase) * 0.38;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.20 + mr.phase) * 0.06;
    }

    // 5. 远谷天际微粒
    horizonMotes.material.uniforms.uTime.value = elapsed;
    const moteIntensity = (0.34 + goldenDawnActive * 0.36 + swordSplit * 0.45) * (1.0 - fog * 0.20);
    horizonMotes.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(moteIntensity, 0.22, 1.20);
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
 * 终章 · 安魂之地（requiem_basin）— 前景低矮冰植、中景圣所立面解积木化、安魂冰镜水池与角色接地阴影层（R2 + R3 + R4 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 彻底清理浮空无根角枝与悬空冰锥，绝不遮挡 walkBounds 中央视野与 hero/near/props/far 四机位！
 *
 * 核心分层内容：
 *   - R2 前景外翼落地冻霜低矮耐寒冰植（零浮空树冠/零悬空冰锥/零薄荷绿灌木）
 *   - R3 中景哥特白石圣拱、低矮大理石碑廊压顶与破损雕柱、右翼仪典垂旗（防过曝压制砖缝高光，零左侧重旗撞模）
 *   - R4 4 处极夜深邃冰镜水池（联动主角脚步涟漪）+ 全场景地标、左侧 NPC 艾诺与主角双靴扎实接触 AO 阴影
 *   - R7 克制冷蓝月辉微尘（update 热循环零每帧 GC）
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

  // 极北风暴永夜调校雪瓷石、粗凿灰石、暗金与锻铁材质（压制高光砖缝与顶面死白！）
  const snowMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa6bbd4,
    emissive: new THREE.Color(0x10223d),
    emissiveIntensity: 0.10,
    bumpMap: bumpMarble,
    bumpScale: 0.018,
    roughnessMap: roughMarble,
    roughness: 0.68,
    metalness: 0.05,
  }));

  const ashlarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8398b4,
    emissive: new THREE.Color(0x0c1b33),
    emissiveIntensity: 0.10,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.80,
    metalness: 0.06,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4b468,
    emissive: new THREE.Color(0x4a3610),
    emissiveIntensity: 0.14,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const frostSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b6282,
    emissive: new THREE.Color(0x122642),
    emissiveIntensity: 0.12,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughness: 0.42,
    metalness: 0.80,
  }));

  const foliageAnimators = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const mirrorGlints = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【R2】前景外翼扎实接地耐寒冻霜冰植（已彻底清理 4 组脱离岩壁浮空漂浮的角枝、雪球树冠与悬空冰锥！）
   * ========================================================================== */

  // 前景外翼雪岩旁低调冷蓝冻霜耐寒冰植（紧贴雪面接地，低饱和零死白、零违和翠绿）
  const fgBloomSpots = [
    { x: -13.65, z: fgEdgeZ + 1.05, style: 'frostBloom', color: 0x8ea8c6, w: 1.12, h: 0.42, seed: 511 },
    { x: -7.45,  z: fgEdgeZ + 1.12, style: 'frostBloom', color: 0x829ebd, w: 1.02, h: 0.38, seed: 512 },
    { x: 7.35,   z: fgEdgeZ + 1.10, style: 'frostBloom', color: 0x8ba6c4, w: 1.08, h: 0.40, seed: 514 },
    { x: 13.75,  z: fgEdgeZ + 0.96, style: 'frostBloom', color: 0x809cb8, w: 1.12, h: 0.42, seed: 516 },
  ];
  for (let i = 0; i < fgBloomSpots.length; i++) {
    const fb = fgBloomSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: fb.style,
      width: fb.w,
      height: fb.h,
      depth: 0.76,
      layers: 5,
      color: fb.color,
      swayAmp: 0.032,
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

  // 1. 两侧通透雪瓷白石哥特圣拱（无实心堵墙，透过尖拱框出远处雪峰与霞光！
  //    左拱平移至风神星仪台阶左侧方平地避开全部 3 级石阶；已彻底移除与矿洞木框重叠的东矿口重复拱架）
  const sanctuaryArches = [
    // (a) 左翼风神星仪台阶左侧方平地：风蚀霜石哥特圣所尖拱门廊（零插穿石阶、连阴影贴花亦零交叠、脚踏 y=0 平地）
    {
      x: -11.40, y: 0.0, z: -5.50, ry: 0.20,
      plinthW: 4.15, plinthD: 1.15,
      opts: {
        width: 3.10, height: 4.85, frameWidth: 0.28, depth: 0.42,
        springRatio: 0.62, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xa4bad4, accentColor: 0xc9a85c, withShadow: true,
      },
    },
    // (b) 右翼老霁断晶柱后方：风蚀安魂霜石哥特遗拱
    {
      x: 14.55, y: 0.0, z: -3.45, ry: -0.18,
      plinthW: 3.50, plinthD: 1.05,
      opts: {
        width: 2.55, height: 4.25, frameWidth: 0.24, depth: 0.36,
        springRatio: 0.60, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0x9eb4ce, accentColor: 0xc6a456, withShadow: true,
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
      archObj.stoneMat.emissive = new THREE.Color(0x10223d);
      archObj.stoneMat.emissiveIntensity = 0.10;
      archObj.stoneMat.roughness = 0.74;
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
    { x: -3.55, z: -5.45, hScale: 1.08, hasCapRing: true },
    { x: 1.85,  z: -5.65, hScale: 0.86, hasCapRing: true },
    { x: 5.25,  z: -5.25, hScale: 1.04, hasCapRing: true },
  ];

  // 有机风化断续错缝低矮残石栏（替代笔直方盒条 lowWallSegs，自然断缺让远湖透入！）
  const makeMasonryStoneGeo = (bw, bh, bd) => {
    const sh = new THREE.Shape();
    sh.moveTo(-bw * 0.5, -bh * 0.5);
    sh.lineTo(bw * 0.5, -bh * 0.5);
    sh.lineTo(bw * 0.5, bh * 0.5);
    sh.lineTo(-bw * 0.5, bh * 0.5);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.08, bd - 0.04),
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 1,
    }));
    g.translate(0, 0, -(bd - 0.04) * 0.5);
    return g;
  };
  const parapetBlockGeo = makeMasonryStoneGeo(0.68, 0.26, 0.50);
  const parapetCapGeo = makeMasonryStoneGeo(0.76, 0.11, 0.58);

  const organicParapetArcs = [
    { startX: -3.15, endX: -1.10, zBase: -5.45, curveZ: -0.22, seed: 11 },
    { startX: 0.35,  endX: 1.65,  zBase: -5.58, curveZ: -0.14, seed: 29 },
    { startX: 2.85,  endX: 4.85,  zBase: -5.32, curveZ: 0.18,  seed: 47 },
  ];
  for (let a = 0; a < organicParapetArcs.length; a++) {
    const seg = organicParapetArcs[a];
    const span = seg.endX - seg.startX;
    const count = Math.max(2, Math.round(span / 0.72));
    for (let k = 0; k < count; k++) {
      const t = count === 1 ? 0.5 : k / (count - 1);
      const bx = seg.startX + t * span;
      const bz = seg.zBase + Math.sin(t * Math.PI) * seg.curveZ;
      const yaw = (t - 0.5) * -0.18 + ((k * 7 + seg.seed) % 5 - 2) * 0.024;
      const tiltZ = ((k * 3 + seg.seed) % 5 - 2) * 0.018;

      const bLow = new THREE.Mesh(parapetBlockGeo, ashlarStoneMat);
      bLow.position.set(bx, 0.13, bz);
      bLow.rotation.set(0.015, yaw, tiltZ);
      bLow.receiveShadow = true;
      group.add(bLow);

      // 第二层交错残石与自然缺失压顶（打破直尺轮廓）
      if ((k + seg.seed) % 3 !== 0) {
        const bMid = new THREE.Mesh(parapetBlockGeo, (k % 2 === 0) ? snowMarbleMat : ashlarStoneMat);
        bMid.position.set(bx + 0.06, 0.37, bz - 0.02);
        bMid.rotation.set(-0.015, yaw + 0.04, -tiltZ * 0.8);
        bMid.scale.set(0.92, 0.86, 0.96);
        bMid.receiveShadow = true;
        group.add(bMid);

        if ((k + seg.seed) % 2 === 0) {
          const cap = new THREE.Mesh(parapetCapGeo, snowMarbleMat);
          cap.position.set(bx + 0.05, 0.52, bz - 0.01);
          cap.rotation.set(0.02, yaw + 0.02, tiltZ * 1.1);
          cap.receiveShadow = true;
          group.add(cap);
        }
      }
    }
    const midX = (seg.startX + seg.endX) * 0.5;
    const shDecal = H.createContactShadowDecal(tracker, { w: span + 0.75, d: 1.05, opacity: 0.34, shape: 'rect' });
    shDecal.position.set(midX, 0.012, seg.zBase);
    group.add(shDecal);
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
    }

    pg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.38 }));
    group.add(pg);
  }

  // 4. 右翼 GPT 二次元冰晶纹章安魂仪典垂旗（banner_asra_ice 1:2 黄金比例零拉伸；
  //    精准内移至 sanctuaryArches[1] 右立柱直段 y=2.62 < springY=2.79 避让拱肩轮廓，横杆右端通过锻金壁挂悬臂铆接右立柱正面，零切穿、零向外悬空！）
  const bannerSpecs = [
    // 右翼老霁圣拱右柱内侧霜晶安魂仪典垂旗（严格对齐拱体 ry=-0.18，拱局部 x=+0.88, z=+0.29）
    { x: 15.364, y: 2.62, z: -3.007, ry: -0.18, w: 0.64, h: 1.28, key: 'banner_asra_ice' },
  ];

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.046,
          withRod: true,
          withFringe: true,
          withBrackets: false,
          goldColor: 0xd4b66e,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#a4bedc',
          accentColor: '#caa85c',
          emblem: 'crystal',
          swallowtail: false,
          fringe: true,
          withRod: true,
          anchor: 'top',
        });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    // 贴实铆接于 sanctuaryArches[1] 右立柱正面的香槟金壁挂托座与下斜撑悬臂架
    const wallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.30, 0.04)), champagneGoldMat);
    wallPlate.position.set(0.46, -0.04, -0.10);
    const armHoriz = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.12, 8)), champagneGoldMat);
    armHoriz.rotation.x = Math.PI * 0.5;
    armHoriz.position.set(0.46, 0.032, -0.05);
    const strutCurve = new THREE.LineCurve3(
      new THREE.Vector3(0.46, -0.16, -0.09),
      new THREE.Vector3(0.22, 0.018, 0.0)
    );
    const armStrut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strutCurve, 6, 0.014, 8, false)), champagneGoldMat);
    banner.add(wallPlate, armHoriz, armStrut);
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【R4】极北永夜静谧安魂冰镜水池（4 处深蓝冰镜+脚步涟漪）与全场景/NPC/主角扎实接触阴影
   * ========================================================================== */

  const poolGlintGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  poolGlintGeo.rotateX(-Math.PI * 0.5);

  // 自然羽化极夜冻霜薄冰岸线着色器（克制冰蓝亮度，零发白死白斑）
  const poolCrustPlaneGeo = tracker.geo(new THREE.PlaneGeometry(2.6, 2.6, 1, 1));
  poolCrustPlaneGeo.rotateX(-Math.PI * 0.5);

  function createSnowCrustRimMesh(seed) {
    const crustMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms: {
        uSeed: { value: seed * 0.37 },
        uCrustCol: { value: new THREE.Color(0x7ca0c8) },
        uIceCol: { value: new THREE.Color(0x3a6494) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uSeed;
        uniform vec3 uCrustCol;
        uniform vec3 uIceCol;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.4;
          float ang = atan(p.y, p.x);
          float organic = 1.0 + 0.14 * cos(2.0 * ang + uSeed) + 0.09 * sin(3.0 * ang - uSeed * 1.3) + 0.05 * cos(5.0 * ang + uSeed * 2.1);
          float r = length(p) / organic;
          // 紧贴冰镜水岸羽化的柔和薄雪冰壳边环（内沿清晰柔入深蓝水镜，外沿无缝融进永夜雪原）
          float ring = smoothstep(0.66, 0.88, r) * (1.0 - smoothstep(0.92, 1.18, r));
          float frostNoise = 0.68 + 0.32 * sin(ang * 9.0 + r * 14.0 + uSeed) * cos(ang * 5.0 - uSeed);
          float alpha = clamp(ring * frostNoise * 0.42, 0.0, 0.44);
          if (alpha < 0.005) discard;
          vec3 col = mix(uIceCol, uCrustCol, smoothstep(0.76, 1.02, r));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const m = new THREE.Mesh(poolCrustPlaneGeo, crustMat);
    m.renderOrder = 2;
    return m;
  }

  const mirrorPoolSpecs = [
    // ① 中央安魂圣池（位于诺曼底裂口与索尔希里奥多之间，深邃极夜冰镜！）
    { x: 1.85, z: 0.72, rx: 2.02, rz: 1.06, col: 0x3b679a, baseOp: 0.74, alwaysRipple: true, seed: 109 },
    // ② 西侧月影反射池（位于默认出生点与风神圣拱前）
    { x: -4.65, z: -0.55, rx: 1.65, rz: 0.88, col: 0x325b8c, baseOp: 0.70, alwaysRipple: true, seed: 211 },
    // ③ 圣剑融雪镜池（索尔希里奥多东南侧）
    { x: 7.45, z: 1.12, rx: 1.72, rz: 0.90, col: 0x426fa2, baseOp: 0.72, alwaysRipple: true, seed: 317 },
    // ④ 东侧追忆静池（老霁崩口铁剑与古龙冰丘之间）
    { x: 12.15, z: -0.35, rx: 1.60, rz: 0.86, col: 0x335d8c, baseOp: 0.68, alwaysRipple: false, seed: 421 },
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
    // 深冷冰蓝湿边，融入极夜雪原
    if (puddle.children && puddle.children[0] && puddle.children[0].material) {
      puddle.children[0].material.color.setHex(0x2c4e78);
      puddle.children[0].material.opacity = 0.22;
    }
    puddle.position.set(mp.x, 0, mp.z);
    group.add(puddle);

    // 柔和羽化融雪薄冰岸壳
    const crustRim = createSnowCrustRimMesh(mp.seed);
    crustRim.scale.set(mp.rx * 1.04, 1, mp.rz * 1.04);
    crustRim.position.set(mp.x, 0.036, mp.z);
    group.add(crustRim);

    // 克制冷银月光水面微漾（大幅压低叠加亮度，零发白光斑）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: i === 0 || i === 2 ? 0x6ea8e0 : 0x5c96d2,
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glintMesh = new THREE.Mesh(poolGlintGeo, glintMat);
    glintMesh.scale.set(mp.rx * 0.82, 1, mp.rz * 0.78);
    glintMesh.position.set(mp.x, 0.039, mp.z);
    group.add(glintMesh);
    mirrorGlints.push({ mat: glintMat, phase: i * 1.6, baseOp: i === 0 ? 0.10 : 0.08 });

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

  // 4 株岸缘多瓣晶莹冰莲花（双层弧形剔透冰晶花瓣 + 香槟金花蕊，零 transmission，点缀冰镜池岸！）
  const lotusPetalShape = new THREE.Shape();
  lotusPetalShape.moveTo(0, 0);
  lotusPetalShape.quadraticCurveTo(0.068, 0.06, 0.042, 0.145);
  lotusPetalShape.quadraticCurveTo(0.014, 0.185, 0, 0.205);
  lotusPetalShape.quadraticCurveTo(-0.014, 0.185, -0.042, 0.145);
  lotusPetalShape.quadraticCurveTo(-0.068, 0.06, 0, 0);
  const lotusPetalGeo = tracker.geo(new THREE.ExtrudeGeometry(lotusPetalShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 8,
  }));
  lotusPetalGeo.translate(0, 0, -0.005);
  const iceLotusPetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd4eeff,
    emissive: new THREE.Color(0x2868a8),
    emissiveIntensity: 0.26,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.96,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
  }));
  const lotusPadGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.16, 0.018, 12));
  const lotusCoreGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 8));
  [
    { x: 0.55,  z: 0.96, sc: 1.05, ry: 0.4 },
    { x: 3.12,  z: 0.42, sc: 0.92, ry: 1.7 },
    { x: -3.55, z: -0.22, sc: 0.96, ry: 2.5 },
    { x: 8.55,  z: 1.24, sc: 1.00, ry: 0.9 },
  ].forEach((lt) => {
    const lg = new THREE.Group();
    lg.position.set(lt.x, 0.032, lt.z);
    lg.rotation.y = lt.ry;
    lg.scale.setScalar(lt.sc);
    const pad = new THREE.Mesh(lotusPadGeo, frostSteelMat);
    pad.position.y = 0.009;
    lg.add(pad);
    // 外层 8 瓣舒展 + 内层 6 瓣微拢
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const pHolder = new THREE.Group();
      pHolder.rotation.y = a;
      const petal = new THREE.Mesh(lotusPetalGeo, iceLotusPetalMat);
      petal.rotation.x = 1.08;
      petal.position.set(0, 0.022, 0.035);
      pHolder.add(petal);
      lg.add(pHolder);
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.26;
      const pHolder = new THREE.Group();
      pHolder.rotation.y = a;
      const petal = new THREE.Mesh(lotusPetalGeo, iceLotusPetalMat);
      petal.scale.set(0.76, 0.78, 0.85);
      petal.rotation.x = 0.64;
      petal.position.set(0, 0.030, 0.022);
      pHolder.add(petal);
      lg.add(pHolder);
    }
    const core = new THREE.Mesh(lotusCoreGeo, champagneGoldMat);
    core.scale.set(1.0, 0.65, 1.0);
    core.position.y = 0.052;
    lg.add(core);
    group.add(lg);
  });

  // 全场景既有地标、NPC 与主角底部接触阴影贴花（彻底去悬浮）
  function addShadow(x, z, w, d, opacity, shape = 'oval', y = 0.012, color = 0x071022, name = '') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color,
    });
    sh.position.set(x, y, z);
    if (name) sh.name = name;
    group.add(sh);
    return sh;
  }

  // (a) 核心地标底部接触阴影
  addShadow(-2.15, -2.15, 2.15, 1.48, 0.46, 'oval'); // 诺曼底垂坠披风与骑士盔
  addShadow(4.8, -1.1, 4.10, 3.60, 0.42, 'oval');    // 索尔希里奥多自然雪丘祭台
  addShadow(9.2, -5.2, 8.60, 6.40, 0.48, 'oval');    // 古龙叙拉古蜕壳冰丘
  addShadow(-6.2, -3.7, 3.85, 2.95, 0.48, 'rect');   // 风神古碑星仪台阶
  addShadow(14.2, -1.1, 2.25, 1.85, 0.42, 'oval');   // 老霁崩口铁剑雪堆
  addShadow(14.95, -1.55, 1.45, 1.45, 0.44, 'oval'); // 右侧断晶柱
  // (b) 赫兰守军残垣（P1 同步后退至 z=-3.45 彻底让出两架重弩）、重盾、弩架与引火盆
  addShadow(-10.1, -3.45, 6.20, 1.85, 0.46, 'rect');
  addShadow(-9.60, -0.14, 1.46, 1.46, 0.52, 'oval'); // 火油引火盆
  addShadow(-10.75, -2.58, 1.25, 1.85, 0.42, 'rect'); // 左弩架
  addShadow(-8.75, -2.58, 1.25, 1.85, 0.42, 'rect');  // 右弩架
  // (c) 最左侧矿道木拱立柱
  addShadow(-18.85, -1.10, 1.25, 2.15, 0.48, 'rect');
  addShadow(-16.15, -1.85, 1.25, 2.15, 0.48, 'rect');
  // (d) 6 组前景有机覆雪冰川岩（对齐 fgRockSpots，中央视野完全洁净！）
  [
    [-18.8, 3.65, 3.4, 2.3],
    [-12.8, 4.15, 2.9, 1.9],
    [-6.65, 4.35, 2.6, 1.8],
    [6.55,  4.38, 2.7, 1.8],
    [12.85, 4.12, 3.1, 2.0],
    [18.75, 3.58, 3.5, 2.4],
  ].forEach(([fx, fz, fw, fd]) => addShadow(fx, fz, fw, fd, 0.40, 'oval'));

  // (e) FIX-06：左侧银发深蓝大衣 NPC 艾诺 (-10.5, 1.72) 双靴正下方扎实双层接触 AO 阴影（与希尔维亚齐平！）
  addShadow(-10.5, 1.72, 2.08, 0.96, 0.38, 'oval', 0.021, 0x081326, 'aino_boot_ao_penumbra');
  addShadow(-10.5, 1.72, 1.38, 0.54, 0.74, 'oval', 0.026, 0x040914, 'aino_boot_contact_shadow');

  // (f) FIX-06：主角希尔维亚动态跟随柔和接地 AO 阴影（柔化脚下任何亮斑并强化双靴踩雪接地感）
  const playerFootShadowOuter = addShadow(-4.0, 1.05, 1.86, 0.84, 0.28, 'oval', 0.020, 0x081326, 'sylvia_boot_ao_penumbra');
  const playerFootShadow = addShadow(-4.0, 1.05, 1.26, 0.50, 0.52, 'oval', 0.025, 0x050b18, 'sylvia_boot_contact_shadow');

  /* ==========================================================================
   * 【R7】极北永夜冷银与幽蓝极光微尘（克制不透明度，零白天强暖黄）
   * ========================================================================== */
  const dustSpecs = [
    // 中央安魂冰镜水池与诺曼底裂口上空：极光幽蓝冷银微尘
    {
      x: 1.2, y: 2.95, z: -0.65, rz: -0.14,
      opts: {
        count: 72, width: 10.6, height: 5.4, depth: 5.2,
        colors: [0x7cc8f8, 0xcce8ff, 0x5ea8e6, 0x94c4ec],
        size: 16, opacity: 0.46, speed: 0.28, seed: 911,
      },
    },
    // 西侧风神圣拱与镜池：冷月银蓝微尘
    {
      x: -5.8, y: 3.10, z: -1.85, rz: -0.18,
      opts: {
        count: 52, width: 7.4, height: 5.0, depth: 4.4,
        colors: [0x7ec4f4, 0xd4ecff, 0x62a4e2, 0x94c4ec],
        size: 15, opacity: 0.42, speed: 0.26, seed: 912,
      },
    },
    // 东侧索尔希里奥多圣剑与古龙融冰区：冷银淡金微尘
    {
      x: 8.2, y: 3.25, z: -1.45, rz: 0.14,
      opts: {
        count: 60, width: 9.2, height: 5.4, depth: 4.8,
        colors: [0x94d2fc, 0xdfeeff, 0xead8a4, 0x76b8ec],
        size: 16, opacity: 0.45, speed: 0.30, seed: 913,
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
  const cPoolDay = new THREE.Color(0x9ec6ea);
  const cPoolDusk = new THREE.Color(0x7c748c);
  const cPoolNight = new THREE.Color(0x234878);
  const tmpPoolCol = new THREE.Color();

  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 1.0;
    const sun = safeEnv.sunFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 落地耐寒冰植轻风微摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }

    // 2. 右翼安魂仪典垂旗随风舒展
    const bannerStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 3. 4 处极夜深邃冰镜水池：深蓝寒冰镜面 + 脚步涟漪 + 希尔维亚动态接地 AO 阴影同步
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    if (px !== null && pz !== null) {
      playerFootShadow.position.set(px, 0.025, pz);
      playerFootShadowOuter.position.set(px, 0.020, pz);
    }
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    tmpPoolCol.copy(cPoolDay);
    if (dusk > 0.01) tmpPoolCol.lerp(cPoolDusk, dusk * 0.65);
    if (night > 0.01) tmpPoolCol.lerp(cPoolNight, night * 0.90);

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.color.copy(tmpPoolCol);
        pe.puddle.material.opacity = Math.min(0.84, pe.baseOp * (0.86 + rain * 0.16 + sun * 0.08));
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
        0.24,
        mg.baseOp * (0.82 + 0.18 * Math.sin(elapsed * 1.4 + mg.phase) + sun * 0.25 + dusk * 0.15 + lightning * 0.35)
      );
    }

    // 4. 极夜冷蓝光尘粒子与哥特拱光感同步
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    mirrorGlints.length = 0;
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
 * 终章 · 安魂之地（requiem_basin）— 英雄级细致物品景、凿面风化石桌四件套与终章温情微交互层（R5 + R6 + R7 + R8 · R2 精修）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 全部 CanvasTexture 含安全 document 检查、update 热循环零每帧 GC、dispose() 100% 释放与复原。
 *
 * 核心分层内容：
 *   - 同步主场景重构后的立体焦炭体积焰铁火盆（彻底删除纸片交叉火焰平面，仅保留克制温润炉心余晖）
 *   - R5 三组终章英雄级细致物品景：
 *       1) 3 处凿面石雕融冰冰植花坛（外置镶金箍严避穿模 + 低饱和冻霜耐寒冰植 + 立体弯瓣冰百合）
 *       2) 前景核心凿面风化哥特石桌四件套（凿面石纹法线/积雪桌脚 + 立体多瓣半透冰百合花瓶 + 稳置桌内精装烫金古籍手记与鹅毛笔 + 零锯齿黑圈银瓷茶盘茶具）
 *       3) 右翼露天精雕哥特雪石安魂铭碑（拉开间距零互插 + 控曝冷月石材）
 *   - R6 次级耐寒冻霜冰植（零违和高饱和翠绿灌木）、散落落瓣/融冰碎晶/纸页、祈愿石堆丝带
 *   - R7 克制极夜微光尘、茶汽、丝带微摆（零每帧 GC）
 *   - R8 2 处原著终章克制温情 [E] 微交互（严避原场景 2 出口 / 5 交互 / 1 NPC，出生点零发光圈）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 绘制凿面风化北境寒石 PBR 纹理组（漫反射 + 凹凸 + 粗糙度，彻底告别塑料圆角白方块！）
 */
function createChiseledStoneTextures(THREE, tracker) {
  const w = 512;
  const h = 512;
  const diffC = makeSafeCanvas(w, h);
  const bumpC = makeSafeCanvas(w, h);
  const roughC = makeSafeCanvas(w, h);
  if (!diffC || !bumpC || !roughC) return { map: null, bumpMap: null, roughnessMap: null };

  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  if (!dCtx || !bCtx || !rCtx) return { map: null, bumpMap: null, roughnessMap: null };

  // 1. 冷灰蓝风化花岗石灰岩底色 + 边缘霜蚀过渡
  const baseGrad = dCtx.createLinearGradient(0, 0, w, h);
  baseGrad.addColorStop(0.0, '#8ea2ba');
  baseGrad.addColorStop(0.45, '#7c90aa');
  baseGrad.addColorStop(1.0, '#6a7e98');
  dCtx.fillStyle = baseGrad;
  dCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, w, h);

  // 确定性伪随机生成手工凿痕、风化孔蚀与冰霜细纹
  let s = 45091;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // 2. 块面风化色斑与暗石髓肌理
  for (let i = 0; i < 64; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 18 + rnd() * 52;
    const dark = rnd() > 0.45;
    const g = dCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, dark ? 'rgba(54, 70, 96, 0.24)' : 'rgba(186, 206, 228, 0.20)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    dCtx.fillStyle = g;
    dCtx.beginPath();
    dCtx.arc(x, y, r, 0, Math.PI * 2);
    dCtx.fill();

    bCtx.fillStyle = dark ? 'rgba(92, 92, 92, 0.24)' : 'rgba(164, 164, 164, 0.22)';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    bCtx.fill();
  }

  // 3. 密集斜向手工石匠凿痕（chisel tooling striations）
  for (let i = 0; i < 240; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 14 + rnd() * 34;
    const ang = -0.35 + (rnd() - 0.5) * 0.28;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;

    dCtx.strokeStyle = 'rgba(34, 48, 72, 0.34)';
    dCtx.lineWidth = 1.6 + rnd() * 1.4;
    dCtx.beginPath();
    dCtx.moveTo(x, y);
    dCtx.lineTo(x + dx, y + dy);
    dCtx.stroke();

    dCtx.strokeStyle = 'rgba(202, 222, 242, 0.24)';
    dCtx.lineWidth = 1.0;
    dCtx.beginPath();
    dCtx.moveTo(x + 1, y + 1.5);
    dCtx.lineTo(x + dx + 1, y + dy + 1.5);
    dCtx.stroke();

    bCtx.strokeStyle = 'rgba(42, 42, 42, 0.52)';
    bCtx.lineWidth = 2.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + dx, y + dy);
    bCtx.stroke();

    bCtx.strokeStyle = 'rgba(218, 218, 218, 0.35)';
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x + 1.2, y + 1.6);
    bCtx.lineTo(x + dx + 1.2, y + dy + 1.6);
    bCtx.stroke();
  }

  // 4. 霜蚀细裂隙与局部冻霜沉积
  for (let i = 0; i < 16; i++) {
    let cx = rnd() * w;
    let cy = rnd() * h;
    dCtx.beginPath();
    bCtx.beginPath();
    rCtx.beginPath();
    dCtx.moveTo(cx, cy);
    bCtx.moveTo(cx, cy);
    rCtx.moveTo(cx, cy);
    for (let k = 0; k < 6; k++) {
      cx += (rnd() - 0.5) * 58;
      cy += (rnd() - 0.5) * 58;
      dCtx.lineTo(cx, cy);
      bCtx.lineTo(cx, cy);
      rCtx.lineTo(cx, cy);
    }
    dCtx.strokeStyle = 'rgba(28, 42, 66, 0.48)';
    dCtx.lineWidth = 1.8;
    dCtx.stroke();
    bCtx.strokeStyle = 'rgba(24, 24, 24, 0.72)';
    bCtx.lineWidth = 2.4;
    bCtx.stroke();
    rCtx.strokeStyle = 'rgba(130, 130, 130, 0.65)';
    rCtx.lineWidth = 3.0;
    rCtx.stroke();
  }

  // 5. 微颗粒风化石砂孔洞
  for (let i = 0; i < 420; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const rad = 0.8 + rnd() * 2.2;
    dCtx.fillStyle = rnd() > 0.38 ? 'rgba(30, 44, 68, 0.34)' : 'rgba(208, 224, 242, 0.28)';
    dCtx.beginPath();
    dCtx.arc(x, y, rad, 0, Math.PI * 2);
    dCtx.fill();

    bCtx.fillStyle = rnd() > 0.42 ? 'rgba(46, 46, 46, 0.45)' : 'rgba(212, 212, 212, 0.36)';
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(diffC);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  return {
    map: tracker.tex(map),
    bumpMap: tracker.tex(bumpMap),
    roughnessMap: tracker.tex(roughnessMap),
  };
}

/**
 * 绘制精装烫金古籍手记翻开双页插画贴图（羊皮纸纹 + 烫金花体首字母 + 手写北境手札墨迹）
 */
function createManuscriptPageTex(THREE, tracker, isRightPage = false, H = null) {
  const c = makeSafeCanvas(256, 320);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润微旧羊皮纸底色（防夜间发白刺眼）
  const bg = ctx.createLinearGradient(isRightPage ? 0 : 256, 0, isRightPage ? 256 : 0, 0);
  bg.addColorStop(0.0, '#9d9382');
  bg.addColorStop(0.14, '#cfc5b2');
  bg.addColorStop(0.88, '#ddd4c2');
  bg.addColorStop(1.0, '#bfb39e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 320);

  // 极细暗金内页饰框
  ctx.strokeStyle = 'rgba(176, 134, 58, 0.58)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 220, 284);
  ctx.strokeStyle = 'rgba(42, 68, 112, 0.30)';
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, 208, 272);

  if (!isRightPage) {
    // 左页：枫丹/提瓦特风烫金深蓝星徽方饰 + 异世界花体行文（零英文字母）
    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(ctx, 34, 38, 186, 244, {
        size: 11,
        lineHeight: 19,
        lines: 11,
        color: 'rgba(40, 48, 66, 0.78)',
        titleColor: '#1f3664',
        accentColor: '#d4af5a',
        crestBg: '#1f3664',
        seed: 9601,
        withHeader: false,
        withDivider: false,
        withInitialCrest: true,
        withWaxSeal: false,
      });
    }
  } else {
    // 右页：北境冰百合素描图谱 + 提瓦特花体手记
    const cx = 128;
    const cy = 104;
    ctx.strokeStyle = 'rgba(44, 72, 118, 0.62)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#b48a3e';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19, 14, 6, a, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(ctx, 36, 170, 184, 112, {
        size: 10,
        lineHeight: 17,
        lines: 5,
        color: 'rgba(40, 48, 66, 0.74)',
        accentColor: '#b48a3e',
        seed: 9602,
        withHeader: false,
        withDivider: false,
        withWaxSeal: true,
        sealColor: '#264a84',
      });
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制古籍书页侧切面分层纹（体现书页厚度与叠页层次）
 */
function createPageEdgesTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 64);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#c8bea8';
  ctx.fillRect(0, 0, 128, 64);
  for (let y = 2; y < 64; y += 3) {
    ctx.fillStyle = (y % 6 === 0) ? 'rgba(92, 80, 62, 0.42)' : 'rgba(232, 224, 206, 0.35)';
    ctx.fillRect(0, y, 128, 1.3);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制手刻雪瓷白石安魂诗碑 CanvasTexture（含安全 document 检查，由 tracker.tex 管理）
 */
function createRequiemVerseTex(THREE, tracker, H = null) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 极北月辉温润冷瓷石底面（克制亮度防夜间刺白）
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#d8e4f2');
  bg.addColorStop(0.55, '#c6d6ea');
  bg.addColorStop(1, '#b2c6de');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 极淡大理石自然冰纹
  ctx.strokeStyle = 'rgba(116, 146, 184, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(20 + i * 55, 16);
    ctx.bezierCurveTo(60 + i * 42, 180, 140 + i * 24, 320, 350 - i * 32, 496);
    ctx.stroke();
  }

  // 香槟金双层哥特碑框与深皇家蓝内线
  ctx.strokeStyle = '#c5a04a';
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 16, 352, 480);
  ctx.strokeStyle = 'rgba(42, 86, 164, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(26, 26, 332, 460);

  // 顶部银蓝与暖金破晓八芒星雪晶徽记
  const cx = 192;
  const cy = 94;
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
  halo.addColorStop(0, 'rgba(236, 206, 128, 0.45)');
  halo.addColorStop(0.6, 'rgba(148, 198, 240, 0.28)');
  halo.addColorStop(1, 'rgba(148, 198, 240, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#b48c3a';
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
  ctx.fillStyle = '#e8dec2';
  ctx.beginPath();
  ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // 提瓦特/枫丹风纯矢量异世界花体安魂碑铭（深皇家蓝 + 香槟金星菱分隔线，零汉字/英文字母）
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 192, 162, 268, {
      size: 22, color: '#18305a', accentColor: '#c5a04a', align: 'center', seed: 9701, density: 0.76, withFlourish: true,
    });
    H.drawFantasyScript(ctx, 192, 189, 232, {
      size: 11, color: '#4e6a92', accentColor: '#b48c3a', align: 'center', seed: 9702, density: 0.74, withFlourish: true,
    });
  }

  ctx.strokeStyle = 'rgba(182, 142, 58, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, 212);
  ctx.lineTo(320, 212);
  ctx.stroke();

  if (H && typeof H.drawFantasyScript === 'function') {
    for (let i = 0; i < 6; i++) {
      H.drawFantasyScript(ctx, 192, 246 + i * 32, 276, {
        size: 16,
        color: '#243a5e',
        accentColor: '#b48c3a',
        align: 'center',
        seed: 9710 + i * 29,
        density: i === 5 ? 0.66 : 0.80,
      });
    }
  }

  // 底部极细白花枝分隔线与北境星铭落款
  ctx.strokeStyle = 'rgba(42, 86, 164, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(96, 444);
  ctx.lineTo(288, 444);
  ctx.stroke();

  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 192, 468, 212, {
      size: 12, color: '#4a648a', accentColor: '#c5a04a', align: 'center', seed: 9799, density: 0.74, withFlourish: true,
    });
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建克制炉心暖琥珀微光（主场景已直接构建多层体积车床火焰与黑焦炭柴堆，此处零交叉纸片平面、严控防过曝！）
 */
function createBrazierEmberAura(THREE, tracker, glowDiscTex) {
  const g = new THREE.Group();
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xf59e3d,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 0.24;
  halo.scale.set(1.12, 0.96, 1);
  g.add(halo);
  return { group: g, haloMat };
}

/**
 * 构建优雅弯曲单瓣冰百合/雪铃兰三维花瓣几何体（6x4 勺状弧面微卷瓣尖，彻底告别纯白折纸圆锥！）
 */
function createCurvedPetalGeo(THREE, tracker, length = 0.068, maxWidth = 0.026, cupDepth = 0.014) {
  const segsU = 4;
  const segsV = 6;
  const cols = segsU + 1;
  const rows = segsV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV; // 0 = 花托基部, 1 = 瓣尖
    // 纺锤形花瓣轮廓（基部窄、中腹饱满、尖端柔收）
    const widthProfile = Math.sin(Math.pow(v, 0.72) * Math.PI) * (1.0 - 0.12 * v);
    const halfW = maxWidth * 0.5 * Math.max(0.06, widthProfile);
    // 沿长度向外优雅弧垂并在瓣尖微微外翻
    const archY = -v * length * 0.92;
    const archZ = Math.sin(v * Math.PI * 0.85) * length * 0.42 + Math.pow(v, 2.4) * length * 0.24;

    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU; // 0..1
      const su = (u - 0.5) * 2.0; // -1..+1
      const x = su * halfW;
      // 勺状横截面内凹弧度
      const cup = (1.0 - su * su) * cupDepth * Math.sin(v * Math.PI);
      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = archY;
      positions[idx * 3 + 2] = archZ - cup;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建带中央叶脉折脊的弯曲狭长耐寒冰叶几何体（告别直棍绿叶）
 */
function createCurvedFrostLeafGeo(THREE, tracker, length = 0.14, maxWidth = 0.024) {
  const segsU = 2;
  const segsV = 5;
  const cols = segsU + 1;
  const rows = segsV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    const halfW = maxWidth * 0.5 * Math.sin(Math.pow(v, 0.78) * Math.PI);
    const y = Math.sin(v * Math.PI * 0.62) * length;
    const z = Math.pow(v, 1.55) * length * 0.65;
    for (let iu = 0; iu <= segsU; iu++) {
      const su = iu - 1; // -1, 0, +1
      const x = su * halfW;
      const fold = (1 - Math.abs(su)) * 0.005 * Math.sin(v * Math.PI);
      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y - fold;
      positions[idx * 3 + 2] = z + fold;
    }
  }
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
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

  // FIX-04：手工凿面风化北境寒石 PBR 材质（用于石桌本体、读经架与花坛石盆，彻底告别光滑塑料圆角方块！）
  const chiseledStoneTex = createChiseledStoneTextures(THREE, tracker);
  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chiseledStoneTex.map,
    bumpMap: chiseledStoneTex.bumpMap || ashlarBump,
    bumpScale: 0.036,
    roughnessMap: chiseledStoneTex.roughnessMap,
    color: 0x9cb0c8,
    emissive: new THREE.Color(0x0d1d35),
    emissiveIntensity: 0.10,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const chiseledDarkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chiseledStoneTex.map,
    bumpMap: chiseledStoneTex.bumpMap || ashlarBump,
    bumpScale: 0.040,
    roughnessMap: chiseledStoneTex.roughnessMap,
    color: 0x7488a2,
    emissive: new THREE.Color(0x0a162a),
    emissiveIntensity: 0.09,
    roughness: 0.88,
    metalness: 0.05,
  }));

  // P1 必清零项：为风雪积雪裙边挂载法线/凹凸与粗糙度 PBR 细节，彻底淘汰光滑哑光压扁圆球！
  const driftSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chiseledStoneTex.map,
    bumpMap: chiseledStoneTex.bumpMap || ashlarBump,
    bumpScale: 0.018,
    roughnessMap: chiseledStoneTex.roughnessMap || marbleRough,
    color: 0xaec6e2,
    emissive: new THREE.Color(0x10223e),
    emissiveIntensity: 0.11,
    roughness: 0.80,
    metalness: 0.03,
  }));

  // 温润冷瓷（仅用于茶具/花瓶/铭碑石龛，控曝防过白）
  const snowPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd4e2f2,
    emissive: new THREE.Color(0x132642),
    emissiveIntensity: 0.11,
    bumpMap: marbleBump,
    bumpScale: 0.010,
    roughnessMap: marbleRough,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.52,
    clearcoatRoughness: 0.22,
  }));

  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ab0ca,
    emissive: new THREE.Color(0x10223d),
    emissiveIntensity: 0.10,
    bumpMap: ashlarBump,
    bumpScale: 0.024,
    roughness: 0.76,
    metalness: 0.05,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4b264,
    emissive: new THREE.Color(0x4a3610),
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const coldSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaabed4,
    emissive: new THREE.Color(0x162944),
    emissiveIntensity: 0.10,
    roughness: 0.28,
    metalness: 0.84,
  }));

  const royalBlueGlazeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x22447c,
    emissive: new THREE.Color(0x0c1e3e),
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
  }));

  const clearIceRimMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9fd0f2,
    emissive: new THREE.Color(0x1c4a78),
    emissiveIntensity: 0.18,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.90,
    transparent: true,
    opacity: 0.72,
  }));

  // 半透冰瓷雪铃兰/冰百合立体花瓣材质（零 transmission，温柔冰瓷透感防死白！）
  const icePetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdceeff,
    emissive: new THREE.Color(0x284e7c),
    emissiveIntensity: 0.20,
    roughness: 0.26,
    metalness: 0.03,
    clearcoat: 0.70,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  }));

  // 低饱和冻霜灰蓝花茎与耐寒冰叶（彻底告别高饱和荧光薄荷绿 #6ee7b7！）
  const frostStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b6370,
    emissive: new THREE.Color(0x0d1b26),
    emissiveIntensity: 0.10,
    roughness: 0.74,
    metalness: 0.03,
  }));

  const frostLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x567080,
    emissive: new THREE.Color(0x0f202e),
    emissiveIntensity: 0.10,
    roughness: 0.68,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  const goldStamenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8cc7a,
    emissive: new THREE.Color(0x6e5418),
    emissiveIntensity: 0.28,
    roughness: 0.40,
  }));

  const darkSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263242,
    roughness: 0.94,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const prayerRibbons = [];
  const snowbellGroups = [];

  /* ==========================================================================
   * 【FIX-03】同步主场景重构后的立体焦炭体积焰铁火盆 @ (-9.60, 0, -0.32)
   * 彻底删除交叉纸片羽毛火苗，仅在兼容旧版时可逆隐藏旧 ConeGeometry 并叠加克制炉心暖辉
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
        Math.abs(child.position.x - (-9.8)) < 0.25 &&
        Math.abs(child.position.z - (-1.8)) < 0.25 &&
        Array.isArray(child.children)
      ) {
        for (let k = 0; k < child.children.length; k++) {
          const sub = child.children[k];
          const isNewBrazier = sub && sub.isGroup && (
            sub.name === 'requiem_iron_brazier' ||
            (sub.position && Math.abs(sub.position.x - 0.20) < 0.20 && Math.abs(sub.position.z - 1.48) < 0.25) ||
            (sub.position && Math.abs(sub.position.x - 0.15) < 0.15 && Math.abs(sub.position.z - 1.08) < 0.15)
          );
          if (isNewBrazier && Array.isArray(sub.children)) {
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

  const brazierEmberAura = createBrazierEmberAura(THREE, tracker, glowDiscTex);
  brazierEmberAura.group.position.set(-9.60, 0.56, -0.14);
  group.add(brazierEmberAura.group);

  /* ==========================================================================
   * 【R5 · FIX-04 英雄小景 1】凿面石雕融冰冰植花坛（外扩金箍严避穿模 + 零翠绿 + 立体弯瓣冰百合）
   * ========================================================================== */
  const basinProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.44, 0.0),
    new THREE.Vector2(0.40, 0.08),
    new THREE.Vector2(0.58, 0.22),
    new THREE.Vector2(0.64, 0.34),
    new THREE.Vector2(0.57, 0.37),
    new THREE.Vector2(0.48, 0.25),
    new THREE.Vector2(0.002, 0.25),
  ];
  const basinGeo = tracker.geo(new THREE.LatheGeometry(basinProfile, 16));
  // 扩径镶嵌在石盆外沿外壁（r=0.655 > 盆唇 0.64 > 内部冰植 r<=0.39），彻底杜绝细金圈穿插灌木！
  const basinGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.655, 0.015, 8, 28));
  const basinSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.46, 0.42, 0.05, 14));
  const iceShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));

  // 共享立体弯瓣冰百合/雪铃兰部件几何体（零 ConeGeometry 折纸圆锥！）
  const outerPetalGeo = createCurvedPetalGeo(THREE, tracker, 0.072, 0.028, 0.014);
  const innerPetalGeo = createCurvedPetalGeo(THREE, tracker, 0.058, 0.022, 0.012);
  const calyxGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 6, 6));
  const frostLeafGeo = createCurvedFrostLeafGeo(THREE, tracker, 0.13, 0.022);

  function buildSculptedIceLilySprig(height, leanAngle, rotY, flowerScale = 1.0) {
    const sg = new THREE.Group();
    sg.rotation.y = rotY;

    // 优雅弯曲的冻霜灰蓝花茎
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.26, height * 0.56, 0.012),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.66, height * 0.98, 0.006),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.88, height * 0.86, 0),
    ]);
    const stem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(stemCurve, 10, 0.0075, 6, false)),
      frostStemMat
    );
    sg.add(stem);

    // 2 片弯曲狭长耐寒冰叶自茎基舒展
    for (let li = 0; li < 2; li++) {
      const leaf = new THREE.Mesh(frostLeafGeo, frostLeafMat);
      leaf.position.set(0, height * (0.08 + li * 0.10), 0);
      leaf.rotation.set(0.18, li * 2.5 + 0.55, (li === 0 ? -0.25 : 0.22));
      leaf.scale.setScalar(0.85 * flowerScale);
      sg.add(leaf);
    }

    // 立体 6 瓣半透冰瓷雪铃兰/冰百合花冠（外层 3 瓣舒展 + 内层 3 瓣微拢 + 花萼 + 3 蕊心）
    const tip = stemCurve.getPoint(1);
    const blossom = new THREE.Group();
    blossom.position.set(tip.x, tip.y, tip.z);
    blossom.rotation.z = leanAngle * 0.42;
    blossom.scale.setScalar(flowerScale);

    const calyx = new THREE.Mesh(calyxGeo, frostStemMat);
    calyx.scale.set(1.0, 1.35, 1.0);
    blossom.add(calyx);

    for (let p = 0; p < 3; p++) {
      const outer = new THREE.Mesh(outerPetalGeo, icePetalMat);
      outer.rotation.y = (p / 3) * Math.PI * 2;
      outer.rotation.x = 0.22;
      blossom.add(outer);

      const inner = new THREE.Mesh(innerPetalGeo, icePetalMat);
      inner.rotation.y = ((p + 0.5) / 3) * Math.PI * 2;
      inner.rotation.x = 0.06;
      inner.position.y = -0.006;
      blossom.add(inner);

      const st = new THREE.Mesh(stamenGeo, goldStamenMat);
      const sa = (p / 3) * Math.PI * 2 + 0.3;
      st.position.set(Math.cos(sa) * 0.011, -0.044, Math.sin(sa) * 0.011);
      blossom.add(st);
    }

    sg.add(blossom);
    return sg;
  }

  function buildWhiteBlossomIcePlanter({ x, z, scale = 1.0, seed = 101 }) {
    const pg = new THREE.Group();
    pg.name = 'requiem_ice_planter';
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);

    const basin = new THREE.Mesh(basinGeo, weatheredStoneMat);
    basin.castShadow = true;
    basin.receiveShadow = true;

    const goldRim = new THREE.Mesh(basinGoldRimGeo, champagneGoldMat);
    goldRim.name = 'planter_outer_brass_band';
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.305;

    const soil = new THREE.Mesh(basinSoilGeo, darkSoilMat);
    soil.position.y = 0.27;

    pg.add(
      basin,
      goldRim,
      soil,
      H.createContactShadowDecal(tracker, { w: 1.66, d: 1.66, opacity: 0.48, color: 0x060d1c })
    );

    // 盆外缘低矮透亮融冰晶簇（贴靠外壁，不侵占内盆）
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed * 0.2;
      const shard = new THREE.Mesh(iceShardGeo, clearIceRimMat);
      shard.position.set(Math.cos(a) * 0.62, 0.25, Math.sin(a) * 0.62);
      shard.scale.set(1.05, 0.46, 0.65);
      shard.rotation.set(0.28, a, -0.32);
      pg.add(shard);
    }

    // 收束在石盆内径内的低饱和冻霜灰蓝耐寒冰植（严守 r <= 0.38 < 金箍 0.655，零翠绿、零穿箍！）
    const frostCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.74,
      height: 0.42,
      depth: 0.74,
      layers: 6,
      color: 0x8eaac6,
      seed,
      swayAmp: 0.036,
      withShadow: false,
    });
    frostCluster.position.y = 0.27;

    // 5 枝立体弯瓣半透冰百合自盆心优雅绽放
    const bellHolder = new THREE.Group();
    bellHolder.position.y = 0.28;
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + seed * 0.3;
      const sprig = buildSculptedIceLilySprig(0.38 + (b % 3) * 0.07, 0.34 + (b % 2) * 0.10, ang, 1.08);
      sprig.position.set(Math.cos(ang) * 0.12, 0, Math.sin(ang) * 0.12);
      bellHolder.add(sprig);
    }
    snowbellGroups.push({ group: bellHolder, phase: seed * 0.43 });

    pg.add(frostCluster, bellHolder);
    foliageItems.push(frostCluster);
    group.add(pg);
  }

  // 3 处外翼凿面石雕融冰冰植花坛（严避中央视觉走廊、所有裂口、圣剑基座与出口）
  buildWhiteBlossomIcePlanter({ x: -7.60, z: 2.12, scale: 0.94, seed: 201 });
  buildWhiteBlossomIcePlanter({ x: 0.45, z: 2.22, scale: 0.90, seed: 202 });
  buildWhiteBlossomIcePlanter({ x: 12.65, z: 1.72, scale: 0.94, seed: 204 });

  /* ==========================================================================
   * 【R5 · FIX-04 英雄小景 2】精雕凿面风化北境寒石安魂供奉石桌与四件套（x: -5.60, z: 2.52）
   * - 石桌本体：手工凿面风化石纹 PBR 法线 + 霜蚀倒角雕刻 + 桌脚积雪堆 + 扎实接地接触 AO 阴影（彻底告别光滑塑料圆角方块！）
   * - 花瓶白花：雪瓷皇家蓝釉花瓶 + 底座接触影 + 4 枝立体六瓣半透冰瓷雪铃兰/冰百合（告别折纸圆锥与薄荷绿棍）
   * - 手记书叠：精装烫金古籍双册 + 弧面翻页羊皮纸手札 + 桌内稳置墨水瓶与羽毛笔（全顶点严格收束于桌面内，零悬空探出！）
   * - 雪瓷茶具：3D 倒角冷银托盘 + 车床雪瓷茶壶双杯与软接触影 + 轻袅热茶白汽（零 laceDoily Alpha 锯齿黑点环！）
   * ========================================================================== */
  const teaAltarGroup = new THREE.Group();
  teaAltarGroup.name = 'requiem_tea_altar';
  teaAltarGroup.position.set(-5.60, 0, 2.52);
  teaAltarGroup.rotation.y = 0.10;
  group.add(teaAltarGroup);

  // 桌底扎实双层接地接触 AO 阴影
  const tableShadowOuter = H.createContactShadowDecal(tracker, { w: 2.86, d: 1.42, opacity: 0.28, shape: 'rect', color: 0x071022, y: 0.011 });
  const tableShadowInner = H.createContactShadowDecal(tracker, { w: 2.38, d: 1.04, opacity: 0.58, shape: 'rect', color: 0x040914, y: 0.015 });
  teaAltarGroup.add(tableShadowOuter, tableShadowInner);

  // 1) 凿面风化倒角八边石底台（ExtrudeGeometry 切角底台 + 边缘霜蚀线脚）
  const plinthShape = new THREE.Shape();
  const pw = 0.98, pd = 0.32, ch = 0.08;
  plinthShape.moveTo(-pw + ch, -pd);
  plinthShape.lineTo(pw - ch, -pd);
  plinthShape.lineTo(pw, -pd + ch);
  plinthShape.lineTo(pw, pd - ch);
  plinthShape.lineTo(pw - ch, pd);
  plinthShape.lineTo(-pw + ch, pd);
  plinthShape.lineTo(-pw, pd - ch);
  plinthShape.lineTo(-pw, -pd + ch);
  plinthShape.closePath();
  const altarPlinthGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  altarPlinthGeo.rotateX(-Math.PI * 0.5);
  altarPlinthGeo.translate(0, 0.024, 0);
  const altarPlinth = new THREE.Mesh(altarPlinthGeo, chiseledDarkStoneMat);
  altarPlinth.receiveShadow = true;
  teaAltarGroup.add(altarPlinth);

  // P1 穿模清零：彻底删除 5 个切穿石腿的压扁圆球，改用沿石底台外沿 (inner rx=1.01, rz=0.35 -> outer rx=1.42, rz=0.66)
  // 贴地环绕的带法线/凹凸纹理有机起伏薄雪片裙边，零切穿石基与哥特石腿！
  const buildOuterSnowSkirtGeo = () => {
    const segU = 40;
    const segV = 5;
    const cols = segU + 1;
    const rows = segV + 1;
    const pos = new Float32Array(cols * rows * 3);
    const uv = new Float32Array(cols * rows * 2);
    const idx = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = 紧贴石基外缘, 1 = 外沿平顺化入雪原 y=0
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const a = u * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        // 超椭圆圆角矩形外轮廓，严格包在八角石底台 (pw=0.98, pd=0.32) 外侧，绝不侵入石基与石腿！
        const sgnX = Math.sign(ca);
        const sgnZ = Math.sign(sa);
        const pxIn = sgnX * Math.pow(Math.abs(ca), 0.55) * 1.01;
        const pzIn = sgnZ * Math.pow(Math.abs(sa), 0.55) * 0.35;
        const driftWave = 1.0 + 0.16 * Math.sin(a * 3.0 + 0.7) + 0.09 * Math.cos(a * 5.0 - 0.4);
        const outDist = (0.34 + 0.14 * Math.abs(ca)) * driftWave;
        const x = pxIn + ca * outDist * v;
        const z = pzIn + sa * outDist * 0.78 * v;
        const ripple = 0.008 * Math.sin(a * 7.0 + v * 4.0) * (1.0 - v);
        // 内缘微微攀附石基底角 (0.055m)，向外平滑过渡至 0.004m 贴地融入雪原
        const h = (1.0 - v) * (1.0 - v) * (0.052 + 0.016 * Math.sin(a * 4.0 + 1.1)) + Math.max(0, ripple) + 0.004;
        const k = iv * cols + iu;
        pos[k * 3] = x;
        pos[k * 3 + 1] = h;
        pos[k * 3 + 2] = z;
        uv[k * 2] = u * 4.0;
        uv[k * 2 + 1] = v;
      }
    }
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * cols + iu;
        const b = a + 1;
        const c = (iv + 1) * cols + iu;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const tableOuterSnowSkirt = new THREE.Mesh(buildOuterSnowSkirtGeo(), driftSnowMat);
  tableOuterSnowSkirt.name = 'tea_table_outer_snow_skirt';
  tableOuterSnowSkirt.receiveShadow = true;
  teaAltarGroup.add(tableOuterSnowSkirt);

  // 2) 两座雕塑 S 形哥特卷涡凿面石腿（Curved Volute Legs + 侧肋凸雕）
  const voluteLegShape = new THREE.Shape();
  voluteLegShape.moveTo(-0.24, 0.0);
  voluteLegShape.bezierCurveTo(-0.25, 0.14, -0.14, 0.22, -0.18, 0.38);
  voluteLegShape.bezierCurveTo(-0.22, 0.46, -0.27, 0.50, -0.25, 0.54);
  voluteLegShape.lineTo(0.25, 0.54);
  voluteLegShape.bezierCurveTo(0.27, 0.50, 0.22, 0.46, 0.18, 0.38);
  voluteLegShape.bezierCurveTo(0.14, 0.22, 0.25, 0.14, 0.24, 0.0);
  voluteLegShape.closePath();
  const voluteLegGeo = tracker.geo(new THREE.ExtrudeGeometry(voluteLegShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  voluteLegGeo.rotateY(Math.PI * 0.5);
  voluteLegGeo.translate(-0.06, 0.10, 0);

  [-0.68, 0.68].forEach((lx) => {
    const leg = new THREE.Mesh(voluteLegGeo, weatheredStoneMat);
    leg.position.x = lx;
    leg.castShadow = true;
    leg.receiveShadow = true;
    teaAltarGroup.add(leg);
  });

  // 中央镂空哥特双尖拱凿石连梁
  const stretcherShape = new THREE.Shape();
  stretcherShape.moveTo(-0.62, 0.0);
  stretcherShape.lineTo(0.62, 0.0);
  stretcherShape.lineTo(0.62, 0.24);
  stretcherShape.lineTo(-0.62, 0.24);
  stretcherShape.closePath();
  [-0.28, 0.28].forEach((hx) => {
    const archH = new THREE.Path();
    archH.moveTo(hx - 0.18, 0.03);
    archH.lineTo(hx - 0.18, 0.11);
    archH.quadraticCurveTo(hx, 0.22, hx + 0.18, 0.11);
    archH.lineTo(hx + 0.18, 0.03);
    archH.closePath();
    stretcherShape.holes.push(archH);
  });
  const stretcherGeo = tracker.geo(new THREE.ExtrudeGeometry(stretcherShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  stretcherGeo.translate(0, 0.36, -0.04);
  const stretcher = new THREE.Mesh(stretcherGeo, chiseledDarkStoneMat);
  stretcher.castShadow = true;
  teaAltarGroup.add(stretcher);

  // 3) 多重霜蚀倒角凿面寒石桌面（Beveled Molded Chiseled Slab + 凹槽石檐 + 暗金细线）
  const topSlabShape = new THREE.Shape();
  const tw = 1.02, td = 0.34, tch = 0.07;
  topSlabShape.moveTo(-tw + tch, -td);
  topSlabShape.lineTo(tw - tch, -td);
  topSlabShape.lineTo(tw, -td + tch);
  topSlabShape.lineTo(tw, td - tch);
  topSlabShape.lineTo(tw - tch, td);
  topSlabShape.lineTo(-tw + tch, td);
  topSlabShape.lineTo(-tw, td - tch);
  topSlabShape.lineTo(-tw, -td + tch);
  topSlabShape.closePath();
  const topSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(topSlabShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  topSlabGeo.rotateX(-Math.PI * 0.5);
  topSlabGeo.translate(0, 0.64, 0);
  const topSlab = new THREE.Mesh(topSlabGeo, weatheredStoneMat);
  topSlab.name = 'stone_table_top_slab';
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  teaAltarGroup.add(topSlab);

  // 桌檐下方凿刻深石凹槽裙边 + 细暗金嵌条
  const apronMoldingGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.010,
    bevelSegments: 1,
  }));
  apronMoldingGeo.rotateX(-Math.PI * 0.5);
  apronMoldingGeo.translate(0, 0.600, 0);
  const apronMolding = new THREE.Mesh(apronMoldingGeo, chiseledDarkStoneMat);
  teaAltarGroup.add(apronMolding);

  const goldMoldingGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.012,
    bevelEnabled: false,
  }));
  goldMoldingGeo.rotateX(-Math.PI * 0.5);
  goldMoldingGeo.translate(0, 0.626, 0);
  const goldMolding = new THREE.Mesh(goldMoldingGeo, champagneGoldMat);
  teaAltarGroup.add(goldMolding);

  // 桌面后角薄霜风吹微雪片（贴面薄起伏片，告别光滑圆球！）
  const cornerFrostGeo = tracker.geo(new THREE.PlaneGeometry(0.26, 0.16, 6, 4));
  cornerFrostGeo.rotateX(-Math.PI * 0.5);
  {
    const cfPos = cornerFrostGeo.attributes.position;
    for (let i = 0; i < cfPos.count; i++) {
      const fx = cfPos.getX(i) / 0.13;
      const fz = cfPos.getZ(i) / 0.08;
      const r2 = fx * fx + fz * fz;
      const h = Math.max(0.002, Math.exp(-r2 * 1.65) * (0.016 + 0.004 * Math.sin(fx * 5.0 + fz * 4.0)));
      cfPos.setY(i, h);
    }
    cfPos.needsUpdate = true;
    cornerFrostGeo.computeVertexNormals();
  }
  [
    [-0.86, 0.730, -0.22, 0.18],
    [0.85,  0.730, -0.21, -0.22],
  ].forEach(([fx, fy, fz, ry]) => {
    const cf = new THREE.Mesh(cornerFrostGeo, driftSnowMat);
    cf.position.set(fx, fy, fz);
    cf.rotation.y = ry;
    cf.receiveShadow = true;
    teaAltarGroup.add(cf);
  });

  // 4) 东端一体凿石哥特手札斜坡读经架（严格收束在 x ∈ [0.23, 0.79], z ∈ [-0.19, +0.21]）
  const lecternSideShape = new THREE.Shape();
  lecternSideShape.moveTo(-0.17, 0);
  lecternSideShape.lineTo(0.18, 0);
  lecternSideShape.lineTo(0.17, 0.028);
  lecternSideShape.lineTo(-0.16, 0.125);
  lecternSideShape.closePath();
  const lecternSideGeo = tracker.geo(new THREE.ExtrudeGeometry(lecternSideShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  }));
  lecternSideGeo.rotateY(-Math.PI * 0.5);
  lecternSideGeo.translate(0.018, 0, 0);
  [0.29, 0.71].forEach((cx) => {
    const cheek = new THREE.Mesh(lecternSideGeo, chiseledDarkStoneMat);
    cheek.position.set(cx, 0.722, 0.0);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    teaAltarGroup.add(cheek);
  });
  const lecternBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.026, 0.38)), weatheredStoneMat);
  lecternBoard.position.set(0.50, 0.818, 0.01);
  lecternBoard.rotation.x = 0.28;
  lecternBoard.castShadow = true;
  lecternBoard.receiveShadow = true;
  teaAltarGroup.add(lecternBoard);

  // 桌面微接触影辅助器（严格贴桌面 y=0.7315 之上 0.001m，采用 polygonOffset 绝不穿出器物上方！）
  function addTabletopShadow(x, z, w, d, opacity = 0.48, y = 0.732) {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape: 'oval',
      color: 0x050a16,
    });
    sh.position.set(x, y, z);
    teaAltarGroup.add(sh);
    return sh;
  }
  addTabletopShadow(0.50, 0.01, 0.52, 0.38, 0.36, 0.7315);

  // 5) FIX-04 精装烫金古籍手记书叠 + 翻开羊皮纸手札 + 桌内稳置墨水瓶与鹅毛笔（零悬空探出桌沿！）
  const journalGroup = new THREE.Group();
  journalGroup.name = 'requiem_gilt_journal_set';
  journalGroup.position.set(0.50, 0.834, 0.01);
  journalGroup.rotation.x = 0.28;
  teaAltarGroup.add(journalGroup);

  const navyLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2e54,
    emissive: new THREE.Color(0x081328),
    emissiveIntensity: 0.12,
    bumpMap: marbleBump,
    bumpScale: 0.014,
    roughness: 0.64,
    metalness: 0.08,
  }));
  const burgundyLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4d1f30,
    emissive: new THREE.Color(0x16070d),
    emissiveIntensity: 0.10,
    bumpMap: marbleBump,
    bumpScale: 0.014,
    roughness: 0.66,
    metalness: 0.06,
  }));
  const pageEdgesTex = createPageEdgesTex(THREE, tracker);
  const pageEdgesMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: pageEdgesTex,
    color: 0xc8bea8,
    emissive: new THREE.Color(0x1e1a12),
    emissiveIntensity: 0.10,
    roughness: 0.86,
  }));
  const leftPageTex = createManuscriptPageTex(THREE, tracker, false, H);
  const rightPageTex = createManuscriptPageTex(THREE, tracker, true, H);
  const leftPageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leftPageTex,
    color: 0xd8d0be,
    emissive: new THREE.Color(0x201c14),
    emissiveIntensity: 0.12,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));
  const rightPageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: rightPageTex,
    color: 0xd8d0be,
    emissive: new THREE.Color(0x201c14),
    emissiveIntensity: 0.12,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));

  // 底层合拢精装古籍（皇家蓝压纹皮面 + 书页分层厚度 + 4 道烫金书脊凸肋 + 烫金四角包扣）
  const baseBook = new THREE.Group();
  baseBook.position.set(-0.02, 0.022, -0.015);
  baseBook.rotation.y = 0.06;
  const baseCoverBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.008, 0.21)), navyLeatherMat);
  baseCoverBot.position.y = -0.018;
  const basePages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.264, 0.032, 0.194)), pageEdgesMat);
  basePages.position.set(0.004, 0, 0);
  const baseCoverTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.008, 0.21)), navyLeatherMat);
  baseCoverTop.position.y = 0.018;
  const baseSpine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 10, 1, false, 0, Math.PI)), navyLeatherMat);
  baseSpine.rotation.x = Math.PI * 0.5;
  baseSpine.rotation.z = Math.PI * 0.5;
  baseSpine.position.set(-0.136, 0, 0);
  baseBook.add(baseCoverBot, basePages, baseCoverTop, baseSpine);
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.044, 0.008)), champagneGoldMat);
    rib.position.set(-0.144, 0, -0.072 + r * 0.048);
    baseBook.add(rib);
  }
  const coverCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), champagneGoldMat);
  coverCrest.scale.set(1.0, 0.14, 1.35);
  coverCrest.position.set(0.01, 0.023, 0);
  baseBook.add(coverCrest);
  journalGroup.add(baseBook);

  // 上层摊开的烫金手记（总展宽 0.36m, 深 0.23m，严格收束在读经台 0.54×0.38m 内部！）
  const openBook = new THREE.Group();
  openBook.position.set(0.01, 0.046, 0.01);
  openBook.rotation.y = -0.04;

  // 摊开的深酒红硬壳封底与金色书脊
  const openBoardL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.175, 0.007, 0.23)), burgundyLeatherMat);
  openBoardL.position.set(-0.092, 0.004, 0);
  openBoardL.rotation.z = -0.04;
  const openBoardR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.175, 0.007, 0.23)), burgundyLeatherMat);
  openBoardR.position.set(0.092, 0.004, 0);
  openBoardR.rotation.z = 0.04;
  const openSpineBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.009, 0.232)), champagneGoldMat);
  openSpineBar.position.y = 0.003;
  // 左右厚实书页分层块
  const openStackL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.162, 0.020, 0.214)), pageEdgesMat);
  openStackL.position.set(-0.086, 0.016, 0);
  openStackL.rotation.z = -0.04;
  const openStackR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.162, 0.020, 0.214)), pageEdgesMat);
  openStackR.position.set(0.086, 0.016, 0);
  openStackR.rotation.z = 0.04;
  openBook.add(openBoardL, openBoardR, openSpineBar, openStackL, openStackR);

  // 构造带自然中缝凹谷与微拱曲度的三维翻开羊皮纸页
  function createArchedPageGeo(sideSign) {
    const geo = tracker.geo(new THREE.PlaneGeometry(0.162, 0.212, 10, 4));
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i); // -0.081 .. +0.081
      const t = sideSign > 0 ? (vx + 0.081) / 0.162 : (0.081 - vx) / 0.162; // 0 在书脊，1 在外页缘
      const arch = Math.sin(t * Math.PI) * 0.014 + t * 0.004;
      pos.setY(i, arch);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }
  const pageL = new THREE.Mesh(createArchedPageGeo(-1), leftPageMat);
  pageL.position.set(-0.084, 0.026, 0);
  const pageR = new THREE.Mesh(createArchedPageGeo(1), rightPageMat);
  pageR.position.set(0.084, 0.026, 0);
  openBook.add(pageL, pageR);

  // 微风轻掀的半起内页（完全收于书页范围之内）
  const flutterPageGeo = createArchedPageGeo(1);
  flutterPageGeo.translate(0.081, 0, 0);
  const flutterPage = new THREE.Mesh(flutterPageGeo, rightPageMat);
  flutterPage.position.set(0.002, 0.028, 0);
  flutterPage.rotation.z = 0.14;
  openBook.add(flutterPage);

  // 压在书页中缝内的金色铜书签（严格止于书底边缘，绝不探出！）
  const bookmarkRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.002, 0.215)), champagneGoldMat);
  bookmarkRibbon.position.set(0.006, 0.029, 0.002);
  bookmarkRibbon.rotation.y = 0.08;
  openBook.add(bookmarkRibbon);
  journalGroup.add(openBook);

  // 紧靠读经台左侧的桌面墨水瓶与完全稳置桌面的鹅毛笔（localX ∈ [0.02, 0.24], localZ ∈ [0.02, 0.24]，零悬空出桌！）
  const inkwellGroup = new THREE.Group();
  inkwellGroup.name = 'requiem_inkwell_and_quill';
  inkwellGroup.position.set(0.14, 0.731, 0.14);
  teaAltarGroup.add(inkwellGroup);
  addTabletopShadow(0.14, 0.14, 0.09, 0.09, 0.50, 0.732);

  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.032, 0.048, 8)), royalBlueGlazeMat);
  inkBottle.position.y = 0.024;
  const inkCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.021, 0.016, 10)), champagneGoldMat);
  inkCollar.position.y = 0.054;
  inkwellGroup.add(inkBottle, inkCollar);

  // 优雅平置于石桌面上的冰银深蓝鹅毛笔（全长 0.21m，严格收束在桌面内！）
  const quillGroup = new THREE.Group();
  quillGroup.position.set(-0.02, 0.010, 0.035);
  quillGroup.rotation.y = 0.58;
  const quillCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, 0.002, 0.0),
    new THREE.Vector3(-0.01, 0.009, 0.004),
    new THREE.Vector3(0.06, 0.018, 0.002),
    new THREE.Vector3(0.11, 0.026, -0.004),
  ]);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(quillCurve, 10, 0.0032, 5, false)), coldSilverMat);
  const quillNib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0008, 0.0034, 0.018, 5)), champagneGoldMat);
  quillNib.rotation.z = Math.PI * 0.5;
  quillNib.position.set(-0.098, 0.002, 0);
  const featherVaneShape = new THREE.Shape();
  featherVaneShape.moveTo(-0.02, 0);
  featherVaneShape.quadraticCurveTo(0.04, 0.022, 0.115, 0.012);
  featherVaneShape.quadraticCurveTo(0.05, -0.016, -0.02, 0);
  const featherVaneGeo = tracker.geo(new THREE.ShapeGeometry(featherVaneShape, 8));
  featherVaneGeo.rotateX(-Math.PI * 0.44);
  const featherVane = new THREE.Mesh(featherVaneGeo, icePetalMat);
  featherVane.position.set(0.0, 0.014, 0);
  quillGroup.add(quillShaft, quillNib, featherVane);
  inkwellGroup.add(quillGroup);

  // 6) FIX-04 零锯齿黑点虚线环 · 3D 倒角冷银托盘与雪瓷清茶双杯（完全替代 laceDoily 贴片！）
  const teaTrayGroup = new THREE.Group();
  teaTrayGroup.name = 'requiem_porcelain_tea_service';
  teaTrayGroup.position.set(-0.56, 0.732, 0.02);
  teaTrayGroup.rotation.y = 0.16;
  teaAltarGroup.add(teaTrayGroup);

  // 托盘底部的柔和非裁切接触影（严格置于托盘之下，零锯齿、绝不浮到茶碟上方！）
  addTabletopShadow(-0.56, 0.02, 0.56, 0.36, 0.52, 0.7315);

  // 椭圆倒角冷银托盘 + 外沿立唇 + 双侧弧形鎏金提耳
  const trayBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.012, 24));
  trayBaseGeo.scale(1.12, 1.0, 0.70);
  const trayBase = new THREE.Mesh(trayBaseGeo, coldSilverMat);
  trayBase.position.y = 0.007;
  trayBase.receiveShadow = true;
  const trayRimGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.010, 8, 28));
  trayRimGeo.rotateX(Math.PI * 0.5);
  trayRimGeo.scale(1.12, 1.0, 0.70);
  const trayRim = new THREE.Mesh(trayRimGeo, champagneGoldMat);
  trayRim.position.y = 0.016;
  const trayInlayGeo = tracker.geo(new THREE.CylinderGeometry(0.215, 0.215, 0.004, 24));
  trayInlayGeo.scale(1.10, 1.0, 0.68);
  const trayInlay = new THREE.Mesh(trayInlayGeo, royalBlueGlazeMat);
  trayInlay.position.y = 0.013;
  teaTrayGroup.add(trayBase, trayRim, trayInlay);

  [-1, 1].forEach((s) => {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.255, 0.016, -0.045),
      new THREE.Vector3(s * 0.285, 0.032, 0),
      new THREE.Vector3(s * 0.255, 0.016, 0.045),
    ]);
    const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 8, 0.0055, 6, false)), champagneGoldMat);
    teaTrayGroup.add(handle);
  });

  // 车床精雕雪瓷茶壶（壶身 + 鎏金腰线 + 弯嘴 + 耳柄 + 壶盖珠钮）
  const teapotGroup = new THREE.Group();
  teapotGroup.position.set(-0.085, 0.015, -0.025);
  teapotGroup.rotation.y = 0.35;
  const potProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.068, 0.045),
    new THREE.Vector2(0.072, 0.088),
    new THREE.Vector2(0.048, 0.128),
    new THREE.Vector2(0.038, 0.140),
    new THREE.Vector2(0.044, 0.148),
    new THREE.Vector2(0.032, 0.162),
    new THREE.Vector2(0.002, 0.172),
  ];
  const potBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(potProfile, 16)), snowPorcelainMat);
  potBody.castShadow = true;
  const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.071, 0.0045, 6, 20)), champagneGoldMat);
  potBand.rotation.x = Math.PI * 0.5;
  potBand.position.y = 0.086;
  const potFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 6)), champagneGoldMat);
  potFinial.position.y = 0.180;
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.060, 0.062, 0),
    new THREE.Vector3(0.095, 0.088, 0),
    new THREE.Vector3(0.115, 0.132, 0),
  ]);
  const potSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 10, 0.0095, 6, false)), snowPorcelainMat);
  const potHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.056, 0.124, 0),
    new THREE.Vector3(-0.104, 0.118, 0),
    new THREE.Vector3(-0.106, 0.068, 0),
    new THREE.Vector3(-0.062, 0.046, 0),
  ]);
  const potHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(potHandleCurve, 12, 0.0075, 6, false)), champagneGoldMat);
  teapotGroup.add(potBody, potBand, potFinial, potSpout, potHandle);
  teaTrayGroup.add(teapotGroup);

  // 2 组车床雪瓷茶杯与实体倒角茶碟（零 alpha 锯齿黑圈、杯内温润琥珀茶汤）
  const teaLiquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9a5822,
    emissive: new THREE.Color(0x3a1c06),
    emissiveIntensity: 0.16,
    roughness: 0.14,
    clearcoat: 0.90,
  }));
  const saucerProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.058, 0.010),
    new THREE.Vector2(0.062, 0.015),
    new THREE.Vector2(0.056, 0.016),
    new THREE.Vector2(0.030, 0.007),
    new THREE.Vector2(0.002, 0.007),
  ];
  const saucerGeo = tracker.geo(new THREE.LatheGeometry(saucerProfile, 16));
  const cupProfile = [
    new THREE.Vector2(0.002, 0.007),
    new THREE.Vector2(0.022, 0.007),
    new THREE.Vector2(0.036, 0.036),
    new THREE.Vector2(0.042, 0.066),
    new THREE.Vector2(0.038, 0.066),
    new THREE.Vector2(0.031, 0.034),
    new THREE.Vector2(0.002, 0.014),
  ];
  const cupGeo = tracker.geo(new THREE.LatheGeometry(cupProfile, 14));
  const teaLiquidGeo = tracker.geo(new THREE.CircleGeometry(0.035, 14));
  teaLiquidGeo.rotateX(-Math.PI * 0.5);
  const cupRimGoldGeo = tracker.geo(new THREE.TorusGeometry(0.040, 0.0026, 6, 16));
  cupRimGoldGeo.rotateX(Math.PI * 0.5);
  const cupHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.038, 0.056, 0),
    new THREE.Vector3(0.058, 0.052, 0),
    new THREE.Vector3(0.056, 0.028, 0),
    new THREE.Vector3(0.031, 0.022, 0),
  ]);
  const cupHandleGeo = tracker.geo(new THREE.TubeGeometry(cupHandleCurve, 8, 0.0042, 5, false));

  [
    { x: 0.088, z: 0.042, ry: -0.45 },
    { x: 0.105, z: -0.062, ry: 2.35 },
  ].forEach((cSpec) => {
    const cg = new THREE.Group();
    cg.position.set(cSpec.x, 0.015, cSpec.z);
    cg.rotation.y = cSpec.ry;
    const saucer = new THREE.Mesh(saucerGeo, snowPorcelainMat);
    const saucerBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.059, 0.0024, 6, 18)), champagneGoldMat);
    saucerBand.rotation.x = Math.PI * 0.5;
    saucerBand.position.y = 0.015;
    const cup = new THREE.Mesh(cupGeo, snowPorcelainMat);
    const cupRim = new THREE.Mesh(cupRimGoldGeo, champagneGoldMat);
    cupRim.position.y = 0.065;
    const cupHandle = new THREE.Mesh(cupHandleGeo, champagneGoldMat);
    const liquid = new THREE.Mesh(teaLiquidGeo, teaLiquidMat);
    liquid.position.y = 0.054;
    cg.add(saucer, saucerBand, cup, cupRim, cupHandle, liquid);
    teaTrayGroup.add(cg);
  });

  // 轻袅上升的温茶白汽（3 缕柔和低不透明微雾，绝不发白过曝）
  const teaSteamWisps = [];
  const steamGeo = tracker.geo(new THREE.PlaneGeometry(0.09, 0.22));
  [
    { x: -0.02, z: -0.025, phase: 0.2 },
    { x: 0.088, z: 0.042, phase: 2.1 },
    { x: 0.105, z: -0.062, phase: 4.3 },
  ].forEach((st) => {
    const smat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xdceeff,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const sm = new THREE.Mesh(steamGeo, smat);
    sm.position.set(st.x, 0.16, st.z);
    teaTrayGroup.add(sm);
    teaSteamWisps.push({ mesh: sm, mat: smat, baseX: st.x, baseZ: st.z, phase: st.phase });
  });

  // 7) FIX-04 雪瓷皇家蓝釉小花瓶 + 底部接触影 + 4 枝立体弯瓣半透冰百合（告别纯白折纸圆锥与绿棍！）
  const vaseGroup = new THREE.Group();
  vaseGroup.name = 'requiem_ice_lily_vase';
  vaseGroup.position.set(-0.14, 0.731, -0.08);
  teaAltarGroup.add(vaseGroup);
  addTabletopShadow(-0.14, -0.08, 0.18, 0.18, 0.54, 0.7318);

  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.050, 0.0),
    new THREE.Vector2(0.076, 0.072),
    new THREE.Vector2(0.058, 0.148),
    new THREE.Vector2(0.039, 0.198),
    new THREE.Vector2(0.052, 0.228),
    new THREE.Vector2(0.045, 0.228),
    new THREE.Vector2(0.033, 0.194),
  ];
  const vaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 16)), snowPorcelainMat);
  vaseMesh.castShadow = true;
  const vaseBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.072, 0.038, 16)), royalBlueGlazeMat);
  vaseBlueBand.position.y = 0.112;
  const vaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.061, 0.0055, 6, 18)), champagneGoldMat);
  vaseRing.rotation.x = Math.PI * 0.5;
  vaseRing.position.y = 0.132;
  const vaseLipGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.049, 0.0042, 6, 18)), champagneGoldMat);
  vaseLipGold.rotation.x = Math.PI * 0.5;
  vaseLipGold.position.y = 0.226;
  vaseGroup.add(vaseMesh, vaseBlueBand, vaseRing, vaseLipGold);

  const vaseFlowersPivot = new THREE.Group();
  vaseFlowersPivot.position.y = 0.19;
  for (let i = 0; i < 4; i++) {
    const sprig = buildSculptedIceLilySprig(0.21 + (i % 2) * 0.055, 0.36 + (i % 2) * 0.08, (i / 4) * Math.PI * 2 + 0.45, 0.92);
    vaseFlowersPivot.add(sprig);
  }
  vaseGroup.add(vaseFlowersPivot);
  snowbellGroups.push({ group: vaseFlowersPivot, phase: 3.14 });

  /* ==========================================================================
   * 【R5 · FIX-05 英雄小景 3】露天精雕哥特雪石安魂铭碑（x: 7.65, z: -2.35，彻底拉开与周遭墓碑/灯柱间距！）
   * ========================================================================== */
  const pavilionGroup = new THREE.Group();
  pavilionGroup.name = 'requiem_memorial_pavilion';
  pavilionGroup.position.set(7.65, 0, -2.35);
  pavilionGroup.rotation.y = -0.32;
  group.add(pavilionGroup);

  pavilionGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.62, d: 1.24, opacity: 0.46, shape: 'rect', color: 0x060d1c })
  );

  // 两阶切角凿面雪石碑座
  const stBaseShape = new THREE.Shape();
  stBaseShape.moveTo(-0.56, -0.34);
  stBaseShape.lineTo(0.56, -0.34);
  stBaseShape.lineTo(0.64, -0.24);
  stBaseShape.lineTo(0.64, 0.24);
  stBaseShape.lineTo(0.56, 0.34);
  stBaseShape.lineTo(-0.56, 0.34);
  stBaseShape.lineTo(-0.64, 0.24);
  stBaseShape.lineTo(-0.64, -0.24);
  stBaseShape.closePath();
  const stBaseGeo = tracker.geo(new THREE.ExtrudeGeometry(stBaseShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  }));
  stBaseGeo.rotateX(-Math.PI * 0.5);
  stBaseGeo.translate(0, 0.025, 0);
  const stBase = new THREE.Mesh(stBaseGeo, weatheredStoneMat);
  stBase.receiveShadow = true;
  const stStep = new THREE.Mesh(stBaseGeo, carvedMarbleMat);
  stStep.scale.set(0.84, 0.72, 0.80);
  stStep.position.y = 0.18;
  pavilionGroup.add(stBase, stStep);

  // 露天哥特尖拱寒石铭碑本体（ExtrudeGeometry 优雅三叶尖拱 + 内凹浮雕框）
  const steleBodyShape = new THREE.Shape();
  steleBodyShape.moveTo(-0.48, 0);
  steleBodyShape.lineTo(-0.48, 1.32);
  steleBodyShape.quadraticCurveTo(-0.42, 1.78, 0, 2.04);
  steleBodyShape.quadraticCurveTo(0.42, 1.78, 0.48, 1.32);
  steleBodyShape.lineTo(0.48, 0);
  steleBodyShape.closePath();
  const steleBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(steleBodyShape, {
    depth: 0.20,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  steleBodyGeo.translate(0, 0.30, -0.10);
  const steleBody = new THREE.Mesh(steleBodyGeo, carvedMarbleMat);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  pavilionGroup.add(steleBody);

  // 立体镂空哥特石龛外框（包裹手刻白石安魂诗碑，深雕立体光影！）
  const nicheOuter = new THREE.Shape();
  nicheOuter.moveTo(-0.45, 0.10);
  nicheOuter.lineTo(-0.45, 1.30);
  nicheOuter.quadraticCurveTo(-0.38, 1.70, 0, 1.94);
  nicheOuter.quadraticCurveTo(0.38, 1.70, 0.45, 1.30);
  nicheOuter.lineTo(0.45, 0.10);
  nicheOuter.closePath();
  const nicheInner = new THREE.Path();
  nicheInner.moveTo(-0.33, 0.22);
  nicheInner.lineTo(-0.33, 1.24);
  nicheInner.quadraticCurveTo(-0.27, 1.56, 0, 1.75);
  nicheInner.quadraticCurveTo(0.27, 1.56, 0.33, 1.24);
  nicheInner.lineTo(0.33, 0.22);
  nicheInner.closePath();
  nicheOuter.holes.push(nicheInner);
  const nicheFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(nicheOuter, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  nicheFrameGeo.translate(0, 0.30, 0.08);
  const nicheFrame = new THREE.Mesh(nicheFrameGeo, weatheredStoneMat);
  nicheFrame.castShadow = true;
  pavilionGroup.add(nicheFrame);

  // 嵌入哥特石龛内的手刻寒石安魂铭碑浮雕面（控曝防夜间刺白）
  const verseTex = createRequiemVerseTex(THREE, tracker, H);
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: verseTex,
    color: 0xd0deee,
    emissive: new THREE.Color(0x112442),
    emissiveIntensity: 0.12,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 1.18)), steleFaceMat);
  steleFace.position.set(0, 1.16, 0.132);
  pavilionGroup.add(steleFace);

  // 碑顶暗金星芒尖饰 + 两侧哥特雕花护肩尖塔 + 碑前精雕车床雪石古籍读经台（高度精准 ~0.84m，告别素圆柱！）
  const steleFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), champagneGoldMat);
  steleFinial.scale.set(0.72, 1.48, 0.72);
  steleFinial.position.set(0, 2.46, 0);
  for (const sx of [-0.49, 0.49]) {
    const sidePil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.056, 1.30, 8)), weatheredStoneMat);
    sidePil.position.set(sx, 0.96, 0.06);
    const sideSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.068, 0.24, 6)), carvedMarbleMat);
    sideSpire.position.set(sx, 1.72, 0.06);
    pavilionGroup.add(sidePil, sideSpire);
  }
  const lecPedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.21, 0.08),
    new THREE.Vector2(0.14, 0.16),
    new THREE.Vector2(0.105, 0.64),
    new THREE.Vector2(0.155, 0.72),
    new THREE.Vector2(0.17, 0.78),
    new THREE.Vector2(0.002, 0.78),
  ];
  const lecternPed = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lecPedProfile, 14)), weatheredStoneMat);
  lecternPed.position.set(0, 0.0, 0.46);
  lecternPed.castShadow = true;
  lecternPed.receiveShadow = true;
  const lecternCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.014, 6, 18)), champagneGoldMat);
  lecternCollar.rotation.x = Math.PI * 0.5;
  lecternCollar.position.set(0, 0.74, 0.46);
  const lecternSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.036, 0.38)), carvedMarbleMat);
  lecternSlope.position.set(0, 0.82, 0.48);
  lecternSlope.rotation.x = 0.36;
  lecternSlope.castShadow = true;
  lecternSlope.receiveShadow = true;
  const lecternLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.028, 0.032)), champagneGoldMat);
  lecternLip.position.set(0, 0.768, 0.652);
  lecternLip.rotation.x = 0.36;
  pavilionGroup.add(steleFinial, lecternPed, lecternCollar, lecternSlope, lecternLip);

  [-0.46, 0.46].forEach((fx, fi) => {
    const pavFlowers = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.42,
      height: 0.34,
      depth: 0.32,
      layers: 5,
      color: 0x8ea8c6,
      seed: 309 + fi * 17,
      swayAmp: 0.034,
      withShadow: false,
    });
    pavFlowers.position.set(fx, 0.02, 0.50);
    pavilionGroup.add(pavFlowers);
    foliageItems.push(pavFlowers);
  });

  /* ==========================================================================
   * 【R6 · FIX-06】次级微细节与极北耐寒冻霜冰植
   *   - 全部 7 处地被均采用低饱和冻霜灰蓝耐寒冰植（彻底清除所有违和高饱和翠绿无雪 ivy 灌木球！）
   *   - 石径边散落的落瓣、透亮小冰晶、被风轻掀的手札纸页
   *   - 3 处外缘白石祈愿石堆与冷蓝/雪银祈愿丝带
   * ========================================================================== */

  // 1. 破雪而出的低饱和冻霜灰蓝耐寒冰植（零翠绿、零发白死白团！）
  const sproutSpots = [
    { x: 0.22,  z: 1.15,  style: 'frostBloom', color: 0x90acc8, w: 0.84, h: 0.36, seed: 401 },
    { x: 3.45,  z: 1.25,  style: 'frostBloom', color: 0x7692b0, w: 0.76, h: 0.32, seed: 402 },
    { x: -5.65, z: -1.12, style: 'frostBloom', color: 0x8aa6c4, w: 0.82, h: 0.34, seed: 403 },
    { x: -5.25, z: -1.35, style: 'frostBloom', color: 0x7c98b6, w: 0.68, h: 0.30, seed: 404 },
    { x: 6.22,  z: 1.52,  style: 'frostBloom', color: 0x8eaac6, w: 0.82, h: 0.36, seed: 405 },
    { x: 8.85,  z: 1.38,  style: 'frostBloom', color: 0x708ca8, w: 0.74, h: 0.32, seed: 406 },
    { x: 13.45, z: -0.65, style: 'frostBloom', color: 0x86a2be, w: 0.78, h: 0.34, seed: 407 },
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
      swayAmp: 0.036,
      withShadow: false,
    });
    cl.position.set(sp.x, 0.0, sp.z);
    group.add(cl);
    foliageItems.push(cl);
  }

  // 2. 地面自然散落微细节（严避 4 处冰镜水池与中央行道，极夜柔蓝调校防刺白）
  const scatterSpecs = [
    // 冷瓷落瓣：环绕祭坛长凳外缘、圣剑外沿与老霁剑旁
    { x: -5.60, z: 2.24, opts: { type: 'petals', count: 16, radius: 1.25, scale: 0.90, color: 0xc2d6ec, y: 0.036, seed: 502 } },
    { x: 5.95,  z: 2.28, opts: { type: 'petals', count: 14, radius: 1.45, scale: 0.88, color: 0xc6daef, y: 0.036, seed: 503 } },
    { x: 13.45, z: 1.45, opts: { type: 'petals', count: 14, radius: 1.35, scale: 0.88, color: 0xc0d4ea, y: 0.036, seed: 504 } },
    // 透亮融冰小冰晶石子：仅沿最外侧步道边缘散布，绝不散入中路与水池
    { x: -10.5, z: -2.42, opts: { type: 'pebbles', count: 16, width: 5.5, depth: 0.45, scale: 0.72, color: 0x7ea6cf, seed: 601 } },
    { x: 11.2,  z: 2.45,  opts: { type: 'pebbles', count: 16, width: 6.2, depth: 0.45, scale: 0.72, color: 0x86aed6, seed: 602 } },
    // 微风轻掀的追忆手札纸页：祭坛长凳干燥雪边与铭碑旁（对齐铭碑新坐标）
    { x: -5.05, z: 2.12,  opts: { type: 'papers', count: 4, radius: 0.65, scale: 0.82, color: 0x3b6cb4, y: 0.037, seed: 701 } },
    { x: 7.75,  z: -1.80, opts: { type: 'papers', count: 4, radius: 0.65, scale: 0.80, color: 0x4c7ec6, y: 0.037, seed: 702 } },
    // 步道最外缘零星柔软积雪块
    { x: -13.2, z: 2.38, opts: { type: 'snow', count: 8, width: 4.2, depth: 0.65, scale: 0.60, color: 0x9cb6d4, seed: 801 } },
    { x: 11.4,  z: 2.35, opts: { type: 'snow', count: 8, width: 4.2, depth: 0.65, scale: 0.60, color: 0x9cb6d4, seed: 802 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // 3. 3 处外缘白石祈愿石堆与寒风轻拂的银蓝/冷白祈愿丝带
  const cairnStoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.14, 1));
  const ribbonMatBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ea4de,
    emissive: new THREE.Color(0x1b467a),
    emissiveIntensity: 0.16,
    roughness: 0.56,
    side: THREE.DoubleSide,
  }));
  const ribbonMatWhite = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbfd4ea,
    emissive: new THREE.Color(0x223d64),
    emissiveIntensity: 0.14,
    roughness: 0.56,
    side: THREE.DoubleSide,
  }));

  const cairnSpecs = [
    { x: -8.65, z: 1.88, ry: 0.42, blue: false, phase: 0.4 },
    { x: 8.85,  z: 1.72, ry: -0.22, blue: true, phase: 2.1 },
    { x: 13.38, z: -0.28, ry: -0.50, blue: false, phase: 4.0 },
  ];

  for (let i = 0; i < cairnSpecs.length; i++) {
    const cs = cairnSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.ry;

    // 3 枚叠放圆润风化石祈愿石堆
    for (let s = 0; s < 3; s++) {
      const st = new THREE.Mesh(cairnStoneGeo, s === 1 ? weatheredStoneMat : carvedMarbleMat);
      const rSc = 1.15 - s * 0.26;
      st.scale.set(rSc * 1.15, 0.52, rSc);
      st.position.set((s - 1) * 0.02, 0.06 + s * 0.11, 0);
      cg.add(st);
    }

    // 细长暗金立签与迎风轻扬丝带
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
    cg.add(ribbon, H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.38, color: 0x060d1c }));
    group.add(cg);

    prayerRibbons.push({ geo: ribGeo, restZ: ribRestZ, phase: cs.phase });
  }

  /* ==========================================================================
   * 【R7】小景局部冷银极夜微尘（环绕祭茶席轻盈上升）
   * ========================================================================== */
  const altarMotes = H.createSunbeamDustMotes(tracker, {
    count: 42,
    width: 5.2,
    height: 3.4,
    depth: 4.4,
    colors: [0x86c8f6, 0xd0e8ff, 0xead69e, 0x6aa8e2],
    size: 15,
    opacity: 0.42,
    speed: 0.24,
    seed: 977,
  });
  altarMotes.position.set(-5.45, 1.85, 1.45);
  group.add(altarMotes);

  /* ==========================================================================
   * 【R8】新增 2 处原著终章「破冰终章·告别与新生」克制温情 [E] 微交互
   *   1) requiem_mirror_sky      @ (1.85, 1.92)   r = 1.55（中央安魂冰镜水池南缘）
   *   2) requiem_blossom_journal @ (-5.65, 1.78)  r = 1.55（西翼祭茶席、安魂白花与追忆手札正前方）
   *   均严格落在 walkBounds(x∈[-18.5,18.5], z∈[-2.5,2.6]) 内；
   *   默认出生点 (-4.0, 1.05) 处 100% 隐藏光环，走近 1.65m 内柔缓显现。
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

  // 走近显形交互地标光环（隐藏半空悬浮菱钻、绝不落于家具下方、出生点零显形！）
  function addPropInteractMarker(x, z, color, radius = 0.58) {
    const mk = H.createFloorMarker(tracker, { color, radius, isPortal: false });
    mk.group.position.set(x, 0, z);
    const ringMesh = mk.group.children && mk.group.children[0];
    const gemMesh = mk.group.children && mk.group.children[1];
    if (gemMesh) gemMesh.visible = false;
    const ringMat = ringMesh && ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity
      ? ringMesh.material
      : null;
    const baseOp = ringMat ? ringMat.uniforms.uOpacity.value : 0.24;
    mk.group.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x, z, ringMat, baseOp });
  }
  addPropInteractMarker(1.85, 1.92, 0xbae6fd, 0.58);   // 中央冰镜水池南岸干雪边
  addPropInteractMarker(-5.65, 1.78, 0xfde68a, 0.42);  // 西翼哥特安魂供奉石桌正前方（零穿家具、距出生点 1.80m 初始隐藏）

  const interactables = [
    {
      id: 'requiem_mirror_sky',
      label: '驻足凝视冰镜水池中初晴的天光',
      prompt: '按 [E] 驻足凝视冰镜水池中初晴的天光',
      x: 1.85,
      z: 1.92,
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
      x: -5.65,
      z: 1.78,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.journalBurstTimer = fxState.journalBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.0, x: -5.60, y: 1.35, z: 2.52 });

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

    // 3. 同步主场景体积火盆暖光呼吸（严控不透明度 <= 0.22 零过曝烧白）
    const brazierInt = brazierLightRef ? brazierLightRef.intensity : 0.45;
    const flameLevel = THREE.MathUtils.clamp((brazierInt - 0.15) / 3.8, 0.12, 1.0);
    brazierEmberAura.haloMat.opacity = Math.min(0.22, 0.08 + flameLevel * 0.14);
    const auraSc = 0.85 + flameLevel * 0.32 + Math.sin(elapsed * 6.4) * 0.03;
    brazierEmberAura.group.scale.set(auraSc, auraSc * 0.92, auraSc);

    // 4. 雪瓷清茶温热白汽与手札翻页微动
    steamClock += safeDt * (1.0 + journalBoost * 1.05);
    for (let i = 0; i < teaSteamWisps.length; i++) {
      const sw = teaSteamWisps[i];
      const cyc = (steamClock * 0.34 + sw.phase) % 1.0;
      sw.mesh.position.set(
        sw.baseX + Math.sin(steamClock * 1.6 + sw.phase) * 0.014,
        0.10 + cyc * 0.22,
        sw.baseZ + Math.cos(steamClock * 1.3 + sw.phase) * 0.010
      );
      const sc = 0.62 + cyc * 0.72;
      sw.mesh.scale.set(sc, 0.8 + cyc * 0.6, 1);
      sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.14 + journalBoost * 0.08);
    }
    flutterPage.rotation.z = 0.12 + Math.sin(elapsed * (1.8 + wind * 1.4)) * (0.04 + wind * 0.04 + journalBoost * 0.06);

    // 5. 耐寒冻霜冰植、立体冰百合与祈愿丝带轻风柔摆
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const bellAmp = 0.025 + wind * 0.042;
    for (let i = 0; i < snowbellGroups.length; i++) {
      const sg = snowbellGroups[i];
      sg.group.rotation.z = Math.sin(elapsed * 1.8 + sg.phase) * bellAmp;
      sg.group.rotation.x = Math.cos(elapsed * 1.3 + sg.phase) * bellAmp * 0.55;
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

    // 6. 地面落瓣与手札纸页随风轻掀（复用 flutterEnv 杜绝逐帧 GC）
    flutterEnv.windStrength = (mirrorBoost > 0.05 || journalBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 7. 局部微光尘与走近显形交互提示光环（出生点 (-4.0, 1.05) 零发光圈！）
    altarMotes.update(safeDt, elapsed, safeEnv);
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -4.0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.05;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(px - im.x, pz - im.z);
      const prox = THREE.MathUtils.clamp((1.65 - dist) / 0.65, 0, 1);
      const smoothProx = prox * prox * (3 - 2 * prox);
      im.mk.group.visible = smoothProx > 0.015;
      if (im.mk.group.visible) {
        im.mk.update(elapsed);
        if (im.ringMat) {
          im.ringMat.uniforms.uOpacity.value = im.baseOp * smoothProx;
        }
      }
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
    teaSteamWisps.length = 0;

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
