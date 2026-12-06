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

export const SCENE_META = {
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

export function buildScene(THREE, ctx) {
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
