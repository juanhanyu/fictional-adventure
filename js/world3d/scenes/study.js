/**
 * scenes/study.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景模块
 * 场景：公爵府 · 三千册图书室（Vesteria Duke's Three-Thousand-Volume Library）
 *
 * 五阶段匠心精雕：
 *   1. 精制：凡尔赛橡木拼花地板、双层挑高 15 组橡木书墙、二楼雕花木回廊、拱形橡木梁穹顶、三大实体出口架构
 *   2. 再精细化：程序化高精 Canvas 贴图（木地板/星盘圆毯/黄道刻度/魔导古籍/秘典封皮/家族挂毯）、公爵书案静物、石壁炉、祖先肖像、落地盆栽、待阅书摞
 *   3. 高质量化：双哥特彩绘花窗与丁达尔书尘光柱、室内金色浮尘粒子、冲天冰蓝光柱与冰晶螺旋粒子、星夜高窗门动态外景 Shader、全昼夜天气响应光源
 *   4. 创意化：
 *      - 创意亮点①：可旋转黄铜天球仪 + 4.2m 宏伟 3D 全息星座星穹投影（北境星冕 / 阿斯拉黄道星轨 / 收束待机三态切换）
 *      - 创意亮点②：抛光黄铜滑轨复古书梯 + 实心滚轮滑行 + 秘藏手稿《初级魔力通论》等三部藏书飞落展示与原著彩蛋
 *      - 微交互③：霜纹古籍阅览台 · 冲天冰蓝光柱共鸣与螺旋冰晶升腾
 *      - 微交互④：公爵书案绯红火漆密信（3 封原著伏笔密信轮换 + 台灯暖光聚焦 + 信笺悬展）
 *      - 微交互⑤：西侧雕花石壁炉拨火增暖（火星升腾 + 暖光扩散）
 *   5. 检查：全资源 tracker 严格托管、零共享纹理误销毁、零语法错误、玩家动线与交互半径无冲突
 */

export const SCENE_META = {
  id: 'study',
  name: '公爵府 · 三千册图书室',
  subtitle: '双层挑高橡木书墙、滑动木梯与天球仪',
  isInterior: true,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'petal',
  walkBounds: { minX: -16.0, maxX: 16.0, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 4.35, dist: 15.8, fov: 41, lookY: 3.35, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['可旋转黄铜天球仪星穹投影', '滑动书梯与秘藏《初级魔力通论》'],
};

/* ============================================================================
 * 程序化高精 Canvas 贴图工坊（所有新建 CanvasTexture 统一登记进 tracker）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function registerCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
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

/** 凡尔赛几何拼花深橡木地板 PBR 套件（4x4=16 块独立拼花 + 块板明暗微差 + 对齐 Sobel 法线槽 + 丝缎木蜡粗糙度层次） */
function buildVersaillesParquetTex(THREE, tracker) {
  const sz = 1024;
  const gridN = 4; // 4x4 = 16 unique Versailles panels per repeat (zero visible tiling grid)
  const cell = sz / gridN; // 256px per 1.2m Versailles panel
  const railPx = 22;
  const railU = railPx / cell; // 0.0859375 exact shared geometry with height/roughness grid
  const gapPx = 2;
  const gapU = gapPx / cell;
  const stripPx = 28;
  const stripU = stripPx / cell; // 0.109375 exact shared 45-deg basketweave slat width
  const rx = 7.5;
  const ry = 3.0; // 36.0/(7.5*4)=1.20m x 14.5/(3.0*4)=1.208m -> true 1:1 royal Versailles squares

  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const makePeriodicNoise = (px, py, seed) => {
    const stride = px + 1;
    const tbl = new Float32Array(stride * (py + 1));
    for (let y = 0; y < py; y++) {
      for (let x = 0; x < px; x++) tbl[y * stride + x] = hash2i(x, y, seed);
      tbl[y * stride + px] = tbl[y * stride];
    }
    for (let x = 0; x <= px; x++) tbl[py * stride + x] = tbl[x];
    const mx = px - 1;
    const my = py - 1;
    return (u, v) => {
      const fx0 = u * px;
      const fy0 = v * py;
      const ix0 = Math.floor(fx0);
      const iy0 = Math.floor(fy0);
      const fx = fx0 - ix0;
      const fy = fy0 - iy0;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const idx = (iy0 & my) * stride + (ix0 & mx);
      const a = tbl[idx] + (tbl[idx + 1] - tbl[idx]) * sx;
      const b = tbl[idx + stride] + (tbl[idx + stride + 1] - tbl[idx + stride]) * sx;
      return a + (b - a) * sy;
    };
  };

  let seed = 41927;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Precomputed per-panel properties shared between diffuse and PBR height/roughness fields
  const panelCount = gridN * gridN;
  const panelLum = new Float32Array(panelCount);
  const panelWarm = new Float32Array(panelCount);
  const panelElev = new Float32Array(panelCount);
  const panelWax = new Float32Array(panelCount);
  for (let i = 0; i < panelCount; i++) {
    panelLum[i] = 0.92 + rand() * 0.16; // +/- 8% per-panel luminance micro-variation
    panelWarm[i] = (rand() - 0.5) * 10.0;
    panelElev[i] = (rand() - 0.5) * 0.056;
    panelWax[i] = (rand() - 0.5) * 0.072;
  }

  // Helper to paint directional oak fibers & open pores along either horizontal or vertical axis
  const drawOakWoodGrain = (x, y, w, h, horizontal, baseR, baseG, baseB) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const grad = horizontal
      ? ctx.createLinearGradient(x, y, x, y + h)
      : ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0.0, `rgb(${clamp(baseR - 8, 28, 150)},${clamp(baseG - 6, 18, 108)},${clamp(baseB - 4, 10, 74)})`);
    grad.addColorStop(0.24, `rgb(${clamp(baseR + 5, 32, 160)},${clamp(baseG + 3, 22, 116)},${clamp(baseB + 2, 12, 80)})`);
    grad.addColorStop(0.76, `rgb(${baseR},${baseG},${baseB})`);
    grad.addColorStop(1.0, `rgb(${clamp(baseR - 10, 26, 146)},${clamp(baseG - 7, 16, 104)},${clamp(baseB - 5, 9, 70)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Warm dark oak cathedral grain lines & micro open-pore streaks (strictly zero bright plastic streaks)
    const span = horizontal ? h : w;
    const len = horizontal ? w : h;
    const lines = Math.max(3, Math.floor(span / 4.2));
    for (let k = 0; k < lines; k++) {
      const off = (k + 0.35 + rand() * 0.45) * (span / lines);
      const isDarkPore = k % 3 === 0;
      ctx.strokeStyle = isDarkPore ? 'rgba(30, 16, 8, 0.24)' : 'rgba(56, 33, 18, 0.16)';
      ctx.lineWidth = isDarkPore ? (0.75 + rand() * 0.6) : (1.1 + rand() * 0.9);
      ctx.beginPath();
      const waveAmp = 0.8 + rand() * 1.4;
      const wavePhase = rand() * Math.PI * 2;
      if (horizontal) {
        ctx.moveTo(x, y + off);
        ctx.quadraticCurveTo(x + len * 0.5, y + off + Math.sin(wavePhase) * waveAmp, x + len, y + off + Math.cos(wavePhase) * waveAmp * 0.6);
      } else {
        ctx.moveTo(x + off, y);
        ctx.quadraticCurveTo(x + off + Math.sin(wavePhase) * waveAmp, y + len * 0.5, x + off + Math.cos(wavePhase) * waveAmp * 0.6, y + len);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  if (ctx) {
    // Deep warm-umber recessed carpentry V-groove background
    ctx.fillStyle = '#201209';
    ctx.fillRect(0, 0, sz, sz);

    for (let gy = 0; gy < gridN; gy++) {
      for (let gx = 0; gx < gridN; gx++) {
        const pid = gy * gridN + gx;
        const ox = gx * cell;
        const oy = gy * cell;
        const pLm = panelLum[pid];
        const pWm = panelWarm[pid];

        ctx.save();
        ctx.translate(ox, oy);

        // 1. Four individually shaded mitered oak border rails (horizontal top/bottom, vertical left/right)
        const railPolys = [
          { pts: [[gapPx, gapPx], [cell - gapPx, gapPx], [cell - railPx, railPx], [railPx, railPx]], horiz: true, bx: gapPx, by: gapPx, bw: cell - gapPx * 2, bh: railPx - gapPx },
          { pts: [[railPx, cell - railPx], [cell - railPx, cell - railPx], [cell - gapPx, cell - gapPx], [gapPx, cell - gapPx]], horiz: true, bx: gapPx, by: cell - railPx, bw: cell - gapPx * 2, bh: railPx - gapPx },
          { pts: [[gapPx, gapPx], [railPx, railPx], [railPx, cell - railPx], [gapPx, cell - gapPx]], horiz: false, bx: gapPx, by: gapPx, bw: railPx - gapPx, bh: cell - gapPx * 2 },
          { pts: [[cell - railPx, railPx], [cell - gapPx, gapPx], [cell - gapPx, cell - gapPx], [cell - railPx, cell - railPx]], horiz: false, bx: cell - railPx, by: gapPx, bw: railPx - gapPx, bh: cell - gapPx * 2 },
        ];
        for (let rIdx = 0; rIdx < 4; rIdx++) {
          const rp = railPolys[rIdx];
          const railShift = 0.91 + hash2i(gx * 5 + rIdx, gy * 7 + rIdx, 5011) * 0.18;
          const rr = clamp(Math.round(92 * pLm * railShift + pWm * 0.65), 62, 134);
          const rg = clamp(Math.round(58 * pLm * railShift + pWm * 0.32), 38, 88);
          const rb = clamp(Math.round(35 * pLm * railShift - pWm * 0.15), 22, 58);

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(rp.pts[0][0], rp.pts[0][1]);
          for (let q = 1; q < 4; q++) ctx.lineTo(rp.pts[q][0], rp.pts[q][1]);
          ctx.closePath();
          ctx.clip();
          drawOakWoodGrain(rp.bx, rp.by, rp.bw, rp.bh, rp.horiz, rr, rg, rb);
          ctx.restore();
        }

        // Crisp dark 45-degree corner miter seams & mortise dowel pegs
        ctx.strokeStyle = 'rgba(26, 14, 7, 0.78)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(gapPx, gapPx); ctx.lineTo(railPx, railPx);
        ctx.moveTo(cell - gapPx, gapPx); ctx.lineTo(cell - railPx, railPx);
        ctx.moveTo(gapPx, cell - gapPx); ctx.lineTo(railPx, cell - railPx);
        ctx.moveTo(cell - gapPx, cell - gapPx); ctx.lineTo(cell - railPx, cell - railPx);
        ctx.stroke();

        // Outer panel dark V-groove perimeter shadow
        ctx.strokeStyle = '#1d1008';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(gapPx, gapPx, cell - gapPx * 2, cell - gapPx * 2);

        // Subtle wooden corner joinery dowels
        ctx.fillStyle = '#361f11';
        const dowelOff = railPx * 0.56;
        const dowelPts = [
          [dowelOff + 6, dowelOff], [dowelOff, dowelOff + 6],
          [cell - dowelOff - 6, dowelOff], [cell - dowelOff, dowelOff + 6],
          [dowelOff + 6, cell - dowelOff], [dowelOff, cell - dowelOff - 6],
          [cell - dowelOff - 6, cell - dowelOff], [cell - dowelOff, cell - dowelOff - 6],
        ];
        for (let d = 0; d < dowelPts.length; d++) {
          ctx.beginPath();
          ctx.arc(dowelPts[d][0], dowelPts[d][1], 1.7, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Interior 45-degree woven Versailles oak basketweave slats
        ctx.save();
        ctx.beginPath();
        ctx.rect(railPx, railPx, cell - railPx * 2, cell - railPx * 2);
        ctx.clip();

        ctx.fillStyle = '#201109';
        ctx.fillRect(railPx, railPx, cell - railPx * 2, cell - railPx * 2);

        ctx.translate(cell * 0.5, cell * 0.5);
        ctx.rotate(Math.PI * 0.25);
        for (let i = -6; i <= 6; i++) {
          for (let j = -6; j <= 6; j++) {
            const hSlat = hash2i(gx * 17 + i + 32, gy * 19 + j + 32, 6131);
            const hTone = hash2i(gx * 23 + i + 64, gy * 29 + j + 64, 6277);
            const slatMul = 0.88 + hSlat * 0.24; // rich individual oak slat variation
            const warmMod = (hTone - 0.5) * 14.0 + pWm * 0.5;
            const sr = clamp(Math.round(98 * pLm * slatMul + warmMod * 0.72), 62, 144);
            const sg = clamp(Math.round(62 * pLm * slatMul + warmMod * 0.36), 38, 94);
            const sb = clamp(Math.round(37 * pLm * slatMul - warmMod * 0.14), 22, 60);

            const sx = i * stripPx + 1;
            const sy = j * stripPx + 1;
            const sw = stripPx - 2;
            const sh = stripPx - 2;
            const grainHoriz = ((i + j) & 1) === 0;
            drawOakWoodGrain(sx, sy, sw, sh, grainHoriz, sr, sg, sb);

            // Soft slat-edge chamfer AO (deepens wood seam without stark white edges)
            ctx.strokeStyle = 'rgba(26, 14, 7, 0.42)';
            ctx.lineWidth = 1.0;
            ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
          }
        }
        ctx.restore();

        // Inner recessed frame groove + subtle inner AO shadow around basketweave
        ctx.strokeStyle = '#1f1108';
        ctx.lineWidth = 2.6;
        ctx.strokeRect(railPx, railPx, cell - railPx * 2, cell - railPx * 2);
        ctx.strokeStyle = 'rgba(22, 12, 6, 0.34)';
        ctx.lineWidth = 5.0;
        ctx.strokeRect(railPx + 2.5, railPx + 2.5, cell - railPx * 2 - 5, cell - railPx * 2 - 5);

        ctx.restore();
      }
    }
  }

  // Pixel-aligned 512x512 Heightfield -> 3x3 Sobel NormalMap + Satin Beeswax RoughnessMap
  const nSz = 512;
  const invN = 1.0 / nSz;
  const hGrid = new Float32Array(nSz * nSz);
  const rGrid = new Float32Array(nSz * nSz);

  const nGrainX = makePeriodicNoise(16, 128, 7019);
  const nGrainY = makePeriodicNoise(128, 16, 7127);
  const nMacroWax = makePeriodicNoise(8, 8, 7243);
  const nTrafficWear = makePeriodicNoise(4, 4, 7507);
  const nPore = makePeriodicNoise(64, 64, 7351);
  const SQRT1_2 = Math.SQRT1_2;

  for (let y = 0; y < nSz; y++) {
    const v = y * invN;
    const vScaled = v * gridN;
    const gy = Math.floor(vScaled) & (gridN - 1);
    const lv = vScaled - Math.floor(vScaled);
    const rowOff = y * nSz;

    for (let x = 0; x < nSz; x++) {
      const u = x * invN;
      const uScaled = u * gridN;
      const gx = Math.floor(uScaled) & (gridN - 1);
      const lu = uScaled - Math.floor(uScaled);
      const pid = gy * gridN + gx;

      const distOuterX = lu < 0.5 ? lu : 1.0 - lu;
      const distOuterY = lv < 0.5 ? lv : 1.0 - lv;
      const distOuter = distOuterX < distOuterY ? distOuterX : distOuterY;

      const outerGroove = smoothstep(gapU * 0.72, gapU + 0.015, distOuter);
      const innerEdgeDist = Math.abs(distOuter - railU);
      const innerGroove = smoothstep(0.0055, 0.018, innerEdgeDist);

      const wearShift = (nTrafficWear(u, v) - 0.5) * 0.09;
      let woodH = 0.74 + panelElev[pid];
      let woodRough = 0.685 + panelWax[pid] + wearShift + (nMacroWax(u, v) - 0.5) * 0.085;
      let grooveMask = outerGroove * innerGroove;

      if (distOuter < railU) {
        // Outer mitered oak border rail
        const onTopBot = distOuterY < distOuterX;
        const rIdx = onTopBot ? (lv < 0.5 ? 0 : 1) : (lu < 0.5 ? 2 : 3);
        const railVar = hash2i(gx * 5 + rIdx, gy * 7 + rIdx, 5011);
        const miterDist = Math.min(Math.abs(lu - lv), Math.abs(lu - (1.0 - lv)));
        const miterGroove = smoothstep(0.0045, 0.015, miterDist);
        grooveMask *= miterGroove;

        const gNoise = onTopBot ? nGrainX(u, v) : nGrainY(u, v);
        const pore = nPore(u, v);
        const poreDip = pore < 0.21 ? (0.21 - pore) * 3.9 : 0.0;
        woodH += (railVar - 0.5) * 0.044 + (gNoise - 0.5) * 0.052 - poreDip * 0.036;
        woodRough += (railVar - 0.5) * 0.082 + (1.0 - gNoise) * 0.115 + poreDip * 0.125;
      } else {
        // Interior 45-degree woven Versailles oak basketweave slats
        const dx = lu - 0.5;
        const dy = lv - 0.5;
        const lx = dx * SQRT1_2 + dy * SQRT1_2;
        const ly = -dx * SQRT1_2 + dy * SQRT1_2;
        const si = Math.floor(lx / stripU);
        const sj = Math.floor(ly / stripU);
        const flx = (lx / stripU) - si;
        const fly = (ly / stripU) - sj;
        const distSlatX = flx < 0.5 ? flx : 1.0 - flx;
        const distSlatY = fly < 0.5 ? fly : 1.0 - fly;
        const slatEdge = distSlatX < distSlatY ? distSlatX : distSlatY;
        const slatGroove = smoothstep(0.038, 0.122, slatEdge);
        grooveMask *= slatGroove;

        const hSlat = hash2i(gx * 17 + si + 32, gy * 19 + sj + 32, 6131);
        const grainHoriz = ((si + sj) & 1) === 0;
        const along = grainHoriz ? lx : ly;
        const across = grainHoriz ? ly : lx;
        const ringWave = Math.sin(across * 96.0 + Math.sin(along * 18.0 + hSlat * 6.28) * 1.65);
        const ringBand = smoothstep(-0.32, 0.74, ringWave);
        const pore = nPore(u, v);
        const poreDip = pore < 0.22 ? (0.22 - pore) * 3.8 : 0.0;

        woodH += (hSlat - 0.5) * 0.052 + (ringBand - 0.5) * 0.046 - poreDip * 0.040;
        woodRough += (hSlat - 0.5) * 0.098 + (1.0 - ringBand) * 0.118 + poreDip * 0.132;
      }

      // Satin-to-matte beeswax oak breakup: zero plastic shine (<0.58), deep dead-matte grooves (0.95+)
      const clampedFaceR = clamp(woodRough, 0.58, 0.84);
      const bevelH = lerp(0.12, woodH, Math.sqrt(clamp01(grooveMask)));
      const fineSpeck = (hash2i(x, y, 7487) - 0.5) * 0.022;
      hGrid[rowOff + x] = clamp01(bevelH + fineSpeck * 0.5);
      rGrid[rowOff + x] = clamp(lerp(0.955, clampedFaceR, grooveMask) + fineSpeck, 0.58, 0.97);
    }
  }

  // Pack 3x3 periodic Sobel NormalMap + Satin Wax RoughnessMap (outY = nSz - 1 - y matches CanvasTexture flipY=true)
  const normBytes = new Uint8Array(nSz * nSz * 4);
  const roughBytes = new Uint8Array(nSz * nSz * 4);
  const sobelScale = 0.80;
  const nMask = nSz - 1;

  for (let y = 0; y < nSz; y++) {
    const ym = (y - 1) & nMask;
    const yp = (y + 1) & nMask;
    const rowM = ym * nSz;
    const rowC = y * nSz;
    const rowP = yp * nSz;
    const outRow = (nSz - 1 - y) * nSz;

    for (let x = 0; x < nSz; x++) {
      const xm = (x - 1) & nMask;
      const xp = (x + 1) & nMask;

      const tl = hGrid[rowM + xm];
      const tm = hGrid[rowM + x];
      const tr = hGrid[rowM + xp];
      const ml = hGrid[rowC + xm];
      const mr = hGrid[rowC + xp];
      const bl = hGrid[rowP + xm];
      const bm = hGrid[rowP + x];
      const br = hGrid[rowP + xp];

      const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const gy = (bl + 2 * bm + br) - (tl + 2 * tm + tr);
      let nx = -gx * sobelScale;
      let ny = gy * sobelScale;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const p = (outRow + x) << 2;
      normBytes[p] = clamp((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      normBytes[p + 1] = clamp((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      normBytes[p + 2] = clamp((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      normBytes[p + 3] = 255;

      const rb = clamp((rGrid[rowC + x] * 255 + 0.5) | 0, 0, 255);
      roughBytes[p] = rb;
      roughBytes[p + 1] = rb;
      roughBytes[p + 2] = rb;
      roughBytes[p + 3] = 255;
    }
  }

  const map = registerCanvasTex(THREE, tracker, c, { repeat: true, rx, ry, srgb: true });
  map.anisotropy = 8;

  const normalMap = tracker.tex(new THREE.DataTexture(normBytes, nSz, nSz, THREE.RGBAFormat));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry);
  normalMap.minFilter = THREE.LinearMipmapLinearFilter;
  normalMap.magFilter = THREE.LinearFilter;
  normalMap.generateMipmaps = true;
  normalMap.anisotropy = 8;
  if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.needsUpdate = true;

  const roughnessMap = tracker.tex(new THREE.DataTexture(roughBytes, nSz, nSz, THREE.RGBAFormat));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.magFilter = THREE.LinearFilter;
  roughnessMap.generateMipmaps = true;
  roughnessMap.anisotropy = 8;
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

/** 雕花暖石壁炉石材 PBR 套件（微凿痕+矿物颗粒+灰缝哑光-微缎面粗糙度分布，杜绝塑料光滑与强光过曝） */
function buildHearthStonePbr(THREE, tracker) {
  const sz = 256;
  const mask = sz - 1;
  const invSz = 1.0 / sz;
  const hGrid = new Float32Array(sz * sz);
  const rGrid = new Float32Array(sz * sz);

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const makeNoise = (px, py, seed) => {
    const stride = px + 1;
    const tbl = new Float32Array(stride * (py + 1));
    for (let y = 0; y < py; y++) {
      for (let x = 0; x < px; x++) tbl[y * stride + x] = hash2i(x, y, seed);
      tbl[y * stride + px] = tbl[y * stride];
    }
    for (let x = 0; x <= px; x++) tbl[py * stride + x] = tbl[x];
    const mx = px - 1;
    const my = py - 1;
    return (u, v) => {
      const fx0 = u * px;
      const fy0 = v * py;
      const ix0 = Math.floor(fx0);
      const iy0 = Math.floor(fy0);
      const fx = fx0 - ix0;
      const fy = fy0 - iy0;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const idx = (iy0 & my) * stride + (ix0 & mx);
      const a = tbl[idx] + (tbl[idx + 1] - tbl[idx]) * sx;
      const b = tbl[idx + stride] + (tbl[idx + stride + 1] - tbl[idx + stride]) * sx;
      return a + (b - a) * sy;
    };
  };

  const nMacro = makeNoise(6, 6, 8111);
  const nGrain = makeNoise(24, 24, 8237);
  const nChisel = makeNoise(48, 12, 8369);
  const nPit = makeNoise(64, 64, 8443);

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const rowOff = y * sz;
    const course = Math.floor(v * 4.0);
    const cv = (v * 4.0) - course;
    const hJoint = Math.min(cv, 1.0 - cv);

    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const stagger = (course & 1) ? 0.5 : 0.0;
      const cu = ((u * 2.0 + stagger) % 1.0 + 1.0) % 1.0;
      const vJoint = Math.min(cu, 1.0 - cu);
      const blockId = hash2i(Math.floor(u * 2.0 + stagger) & 1, course & 3, 8597);

      const seamH = clamp((hJoint - 0.018) / 0.032, 0, 1);
      const seamV = clamp((vJoint - 0.012) / 0.024, 0, 1);
      const seamMask = seamH * seamV;

      const macro = nMacro(u, v);
      const grain = nGrain(u, v);
      const chisel = nChisel(u, v);
      const pit = nPit(u, v);
      const pitDip = pit < 0.16 ? (0.16 - pit) * 3.2 : 0.0;

      const stoneH = 0.72 + (blockId - 0.5) * 0.05 + (macro - 0.5) * 0.08 + (grain - 0.5) * 0.055 + (chisel - 0.5) * 0.035 - pitDip * 0.07;
      const faceR = clamp(0.66 + (blockId - 0.5) * 0.08 + (macro - 0.5) * 0.11 + (1.0 - grain) * 0.09 + pitDip * 0.14, 0.62, 0.86);
      const speck = (hash2i(x, y, 8713) - 0.5) * 0.024;

      hGrid[rowOff + x] = clamp(0.18 + (stoneH - 0.18) * seamMask + speck * 0.4, 0, 1);
      rGrid[rowOff + x] = clamp(0.955 + (faceR - 0.955) * seamMask + speck, 0.62, 0.97);
    }
  }

  const normBytes = new Uint8Array(sz * sz * 4);
  const roughBytes = new Uint8Array(sz * sz * 4);
  const sobelScale = 0.78;

  for (let y = 0; y < sz; y++) {
    const ym = (y - 1) & mask;
    const yp = (y + 1) & mask;
    const rowM = ym * sz;
    const rowC = y * sz;
    const rowP = yp * sz;
    const outRow = (sz - 1 - y) * sz;

    for (let x = 0; x < sz; x++) {
      const xm = (x - 1) & mask;
      const xp = (x + 1) & mask;
      const gx = (hGrid[rowM + xp] + 2 * hGrid[rowC + xp] + hGrid[rowP + xp]) - (hGrid[rowM + xm] + 2 * hGrid[rowC + xm] + hGrid[rowP + xm]);
      const gy = (hGrid[rowP + xm] + 2 * hGrid[rowP + x] + hGrid[rowP + xp]) - (hGrid[rowM + xm] + 2 * hGrid[rowM + x] + hGrid[rowM + xp]);
      let nx = -gx * sobelScale;
      let ny = gy * sobelScale;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen; ny *= invLen; nz *= invLen;

      const p = (outRow + x) << 2;
      normBytes[p] = clamp((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      normBytes[p + 1] = clamp((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      normBytes[p + 2] = clamp((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      normBytes[p + 3] = 255;

      const rb = clamp((rGrid[rowC + x] * 255 + 0.5) | 0, 0, 255);
      roughBytes[p] = rb;
      roughBytes[p + 1] = rb;
      roughBytes[p + 2] = rb;
      roughBytes[p + 3] = 255;
    }
  }

  const normalMap = tracker.tex(new THREE.DataTexture(normBytes, sz, sz, THREE.RGBAFormat));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2.0, 2.0);
  normalMap.minFilter = THREE.LinearMipmapLinearFilter;
  normalMap.magFilter = THREE.LinearFilter;
  normalMap.generateMipmaps = true;
  if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.needsUpdate = true;

  const roughnessMap = tracker.tex(new THREE.DataTexture(roughBytes, sz, sz, THREE.RGBAFormat));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2.0, 2.0);
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.magFilter = THREE.LinearFilter;
  roughnessMap.generateMipmaps = true;
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

/** 维斯特利亚公爵纹章深蓝金绣挂毯 */
function buildCrestTapestryTex(THREE, tracker) {
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#132147');
  bg.addColorStop(0.55, '#1b3166');
  bg.addColorStop(1, '#0f1a38');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 金线锦缎边框
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  // 顶部星冠
  ctx.fillStyle = '#f3d485';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 38, 108);
  ctx.lineTo(w * 0.5 - 28, 72);
  ctx.lineTo(w * 0.5 - 10, 94);
  ctx.lineTo(w * 0.5, 62);
  ctx.lineTo(w * 0.5 + 10, 94);
  ctx.lineTo(w * 0.5 + 28, 72);
  ctx.lineTo(w * 0.5 + 38, 108);
  ctx.closePath();
  ctx.fill();

  // 中央盾徽与冰蓝六芒星霜花
  ctx.fillStyle = '#0c1836';
  ctx.strokeStyle = '#f0cc75';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 58, 134);
  ctx.lineTo(w * 0.5 + 58, 134);
  ctx.lineTo(w * 0.5 + 52, 240);
  ctx.quadraticCurveTo(w * 0.5, 294, w * 0.5, 294);
  ctx.quadraticCurveTo(w * 0.5, 294, w * 0.5 - 52, 240);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 盾内雪花圣徽
  const cx = w * 0.5, cy = 205;
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
    ctx.stroke();
    const mx = cx + Math.cos(a) * 26;
    const my = cy + Math.sin(a) * 26;
    ctx.beginPath();
    ctx.moveTo(mx + Math.cos(a + 0.7) * 10, my + Math.sin(a + 0.7) * 10);
    ctx.lineTo(mx, my);
    ctx.lineTo(mx + Math.cos(a - 0.7) * 10, my + Math.sin(a - 0.7) * 10);
    ctx.stroke();
  }

  // 下方金色藤蔓卷草与三颗星辰（象征公爵府三姐妹）
  ctx.fillStyle = '#bae6fd';
  [-34, 0, 34].forEach((dx, idx) => {
    const sy = idx === 1 ? 350 : 362;
    ctx.beginPath();
    ctx.arc(w * 0.5 + dx, sy, idx === 1 ? 9 : 6.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 412);
  ctx.quadraticCurveTo(w * 0.5, 448, w - 48, 412);
  ctx.stroke();

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 霜纹魔导古籍翻开羊皮烫金书页贴图 */
function buildFrostGrimoirePageTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  // 典雅做旧象牙羊皮纸温润底色
  const g = ctx.createRadialGradient(sz * 0.5, sz * 0.5, 24, sz * 0.5, sz * 0.5, 320);
  g.addColorStop(0, '#fcf6e6');
  g.addColorStop(0.68, '#f0e2c3');
  g.addColorStop(1, '#d8c39b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 烫金双线泥金花框
  ctx.strokeStyle = '#c59638';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, sz - 40, sz - 40);
  ctx.strokeStyle = '#1e4fa8';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(32, 32, sz - 64, sz - 64);

  // 四角烫金泥金卷草饰纹
  ctx.fillStyle = '#c99b3d';
  [[38, 38], [sz - 38, 38], [38, sz - 38], [sz - 38, sz - 38]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // 中心烫金与冰蓝霜纹六芒魔法阵
  const cx = sz * 0.5, cy = sz * 0.42;
  ctx.strokeStyle = '#c59638';
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(cx, cy, 122, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#1d6fd8';
  ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(cx, cy, 102, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2); ctx.stroke();

  // 六芒星霜花符文
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + pass * Math.PI / 3 - Math.PI / 2;
      const x = cx + Math.cos(a) * 100;
      const y = cy + Math.sin(a) * 100;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  // 环周烫金符文刻点
  ctx.fillStyle = '#b88628';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 下方泥金首字母与手写体古籍咒文行
  ctx.fillStyle = '#9b2c2c';
  ctx.fillRect(66, 358, 34, 34);
  ctx.strokeStyle = '#c59638';
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 358, 34, 34);
  ctx.fillStyle = '#2d241b';
  for (let r = 0; r < 6; r++) {
    const y = 362 + r * 18;
    const sx = r < 2 ? 112 : 66;
    const len = (r < 2 ? 326 : 374) - (r % 3) * 28;
    ctx.fillRect(sx, y, len, 3.4);
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 地面冰霜星芒共鸣法阵 + 星盘地毯通用贴图生成器 */
function buildCelestialRugTex(THREE, tracker, mode = 'armillary') {
  const sz = 512, cx = 256, cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  if (mode === 'frostSigil') {
    ctx.clearRect(0, 0, sz, sz);
    const rg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240);
    rg.addColorStop(0, 'rgba(186, 230, 253, 0.72)');
    rg.addColorStop(0.55, 'rgba(56, 189, 248, 0.34)');
    rg.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, 240, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy, 224, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 188, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2); ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118);
      ctx.lineTo(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224);
      ctx.stroke();
    }
    return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
  }

  // 天球仪下方深靛蓝星盘绒毯
  ctx.clearRect(0, 0, sz, sz);
  const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, 248);
  g.addColorStop(0, '#1e3a6d');
  g.addColorStop(0.75, '#132245');
  g.addColorStop(1, '#0b132b');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 248, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(cx, cy, 236, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 206, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 140, 0, Math.PI * 2); ctx.stroke();

  // 12宫黄道放射金丝
  ctx.strokeStyle = 'rgba(229, 193, 107, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
    ctx.lineTo(cx + Math.cos(a) * 206, cy + Math.sin(a) * 206);
    ctx.stroke();
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 全息星穹旋转刻度环纹理 */
function buildHoloRingTex(THREE, tracker) {
  const w = 1024, h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(147, 213, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 22); ctx.lineTo(w, 22);
  ctx.moveTo(0, h - 22); ctx.lineTo(w, h - 22);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
  for (let i = 0; i < 96; i++) {
    const x = (i / 96) * w;
    const major = i % 8 === 0;
    ctx.lineWidth = major ? 3 : 1.4;
    ctx.beginPath();
    ctx.moveTo(x, major ? 24 : 34);
    ctx.lineTo(x, major ? h - 24 : h - 34);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(x + 22, h * 0.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1, srgb: true });
}

/** 秘藏古籍古典皮面鎏金压花封皮贴图（枫丹纯矢量花体题签，严格零汉字/英文/fillText） */
function buildTomeCoverTex(THREE, tracker, H, bgHex = '#233554', seed = 801) {
  const w = 256, h = 360;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 做旧牛皮压花渐变基底
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 22, w * 0.5, h * 0.5, 230);
  bg.addColorStop(0, bgHex);
  bg.addColorStop(1, '#121826');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 古典烫金花边与四角铜包角
  ctx.strokeStyle = '#cfa95a';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(207, 169, 90, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 中央细雕星盘徽记
  ctx.strokeStyle = '#d9b566';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(w * 0.5, 134, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(w * 0.5, 134, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 40 : 16;
    const x = w * 0.5 + Math.cos(a) * r;
    const y = 134 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  // 烫金压印提瓦特/枫丹风花体题签
  ctx.fillStyle = 'rgba(20, 14, 10, 0.52)';
  ctx.fillRect(36, 220, w - 72, 54);
  ctx.strokeStyle = '#cfa95a';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(36, 220, w - 72, 54);

  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, w * 0.5, 247, w - 92, {
      size: 17,
      color: '#f3e3bd',
      accentColor: '#e5c16b',
      align: 'center',
      seed,
      density: 0.78,
      withFlourish: true,
      glowColor: 'rgba(235, 198, 108, 0.45)',
    });
  } else {
    ctx.strokeStyle = '#f3e3bd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(58, 247);
    ctx.lineTo(w - 58, 247);
    ctx.stroke();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 天球仪中心深皇家蓝釉面鎏金星图球贴图（替代粗糙白色线框球） */
function buildCelestialEnamelGlobeTex(THREE, tracker) {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 深邃皇家蓝珐琅釉面渐变
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#071436');
  g.addColorStop(0.24, '#0f2863');
  g.addColorStop(0.5, '#163c8a');
  g.addColorStop(0.76, '#0f2863');
  g.addColorStop(1.0, '#071436');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 细腻星云辉晕
  let seed = 73519;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let n = 0; n < 14; n++) {
    const nx = rand() * w;
    const ny = 28 + rand() * (h - 56);
    const nr = 24 + rand() * 52;
    const ng = ctx.createRadialGradient(nx, ny, 2, nx, ny, nr);
    ng.addColorStop(0, 'rgba(96, 180, 255, 0.22)');
    ng.addColorStop(1, 'rgba(96, 180, 255, 0)');
    ctx.fillStyle = ng;
    ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
  }

  // 精细鎏金经纬线与黄道带
  ctx.strokeStyle = 'rgba(232, 196, 114, 0.34)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * w;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let j = 1; j < 6; j++) {
    const y = (j / 6) * h;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // 鎏金赤道与正弦黄道大圆
  ctx.strokeStyle = 'rgba(244, 212, 130, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 6) {
    const y = h * 0.5 + Math.sin((x / w) * Math.PI * 2) * (h * 0.25);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // 手绘鎏金星座连线与璀璨星辰
  const chains = [
    [[42, 74], [78, 56], [116, 68], [148, 48], [182, 78]],
    [[218, 92], [254, 72], [292, 94], [326, 70], [362, 102], [292, 94]],
    [[392, 152], [430, 134], [468, 158], [448, 192], [404, 184]],
    [[96, 162], [144, 146], [192, 174], [242, 158], [216, 198]],
  ];
  ctx.strokeStyle = 'rgba(248, 224, 154, 0.72)';
  ctx.lineWidth = 1.6;
  chains.forEach((pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    pts.forEach(([x, y]) => {
      ctx.fillStyle = '#fff5d6';
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    });
  });

  // 散落细碎星辉点
  for (let i = 0; i < 160; i++) {
    const sx = rand() * w;
    const sy = 14 + rand() * (h - 28);
    const sr = 0.8 + rand() * 1.8;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(255, 244, 210, 0.82)' : 'rgba(186, 230, 253, 0.86)';
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1, srgb: true });
}

/** 黄铜天球仪子午环与黄道环精细刻度铭文贴图 */
function buildBrassScaleTex(THREE, tracker) {
  const w = 512, h = 64;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#dcb55a';
  ctx.fillRect(0, 0, w, h);

  // 上下暗金浮雕边线
  ctx.fillStyle = '#7c5a18';
  ctx.fillRect(0, 0, w, 6);
  ctx.fillRect(0, h - 6, w, 6);

  // 精细角度刻度与十二宫星符点
  ctx.strokeStyle = '#3d2807';
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    ctx.lineWidth = major ? 2.4 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x, 8);
    ctx.lineTo(x, major ? 26 : 18);
    ctx.moveTo(x, h - 8);
    ctx.lineTo(x, major ? h - 26 : h - 18);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = '#4a310a';
      ctx.beginPath();
      ctx.arc(x + 18, h * 0.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 3, ry: 1, srgb: true });
}

/** 公爵书桌翡翠绿压花皮面镶金桌垫贴图 */
function buildGildedLeatherPadTex(THREE, tracker) {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 深翡翠绿渐变牛皮基底
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, 310);
  bg.addColorStop(0, '#1c5442');
  bg.addColorStop(0.7, '#143f31');
  bg.addColorStop(1, '#0d2b22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 细腻荔枝皮纹噪点
  let seed = 91823;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 3400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // 双道烫金外框与法式回纹点饰
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(21, 21, w - 42, h - 42);

  // 四角烫金卷草冰莲角花
  ctx.strokeStyle = '#f2d382';
  ctx.fillStyle = '#e5c16b';
  [[26, 26, 1, 1], [w - 26, 26, -1, 1], [26, h - 26, 1, -1], [w - 26, h - 26, -1, -1]].forEach(([cx, cy, sx, sy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.quadraticCurveTo(6, 6, 32, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 桌上黄铜地球仪古旧羊皮航海经纬图贴图 */
function buildAntiqueGlobeTex(THREE, tracker) {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 古旧海蓝与羊皮纸晕染海洋
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#c8d6d8');
  bg.addColorStop(0.22, '#698fa3');
  bg.addColorStop(0.5, '#557b91');
  bg.addColorStop(0.78, '#698fa3');
  bg.addColorStop(1, '#d3dedf');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 异世界古典大陆轮廓（暖羊皮褐金镶边）
  const continents = [
    [[65, 58], [132, 46], [176, 82], [154, 134], [108, 152], [72, 118]],
    [[218, 66], [304, 52], [358, 92], [340, 146], [278, 168], [230, 126]],
    [[388, 108], [462, 96], [486, 148], [442, 186], [392, 164]],
    [[148, 166], [206, 158], [220, 206], [174, 218]],
  ];
  ctx.fillStyle = '#d9bf8e';
  ctx.strokeStyle = '#734f24';
  ctx.lineWidth = 2.4;
  continents.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // 精细经纬线与鎏金赤道/黄道大圆
  ctx.strokeStyle = 'rgba(65, 44, 18, 0.36)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 12; i++) {
    const x = (i / 12) * w;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let j = 1; j < 6; j++) {
    const y = (j / 6) * h;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // 烫金赤道与倾斜黄道弧
  ctx.strokeStyle = '#eab955';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 8) {
    const y = h * 0.5 + Math.sin((x / w) * Math.PI * 2) * (h * 0.22);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1, srgb: true });
}

/** 无缝通长走廊地毯纹理（仅沿上下长边绘制连续烫金卷草边与柔织菱纹，彻底消除横向截断竖金缝） */
function buildSeamlessRunnerCarpetTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 皇家蓝毛绒底色
  ctx.fillStyle = '#22315c';
  ctx.fillRect(0, 0, w, h);

  // 水平无缝细腻经纬织纹
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = (y % 6 === 0) ? 'rgba(255, 246, 228, 0.04)' : 'rgba(6, 10, 24, 0.07)';
    ctx.fillRect(0, y, w, 1.5);
  }

  // 上下长边深宝蓝暗底镶边带（仅水平贯通，左右两端零截断）
  ctx.fillStyle = '#15203f';
  ctx.fillRect(0, 12, w, 28);
  ctx.fillRect(0, h - 40, w, 28);

  // 连续双线烫金长边（外粗内细，零竖向接缝）
  ctx.fillStyle = '#e5c16b';
  ctx.fillRect(0, 9, w, 4.5);
  ctx.fillRect(0, h - 13.5, w, 4.5);
  ctx.fillStyle = 'rgba(229, 193, 107, 0.85)';
  ctx.fillRect(0, 40, w, 2.2);
  ctx.fillRect(0, h - 42.2, w, 2.2);

  // 上下边带内连续烫金卷草波浪纹（精确 8 个 64px 整数周期，x=0 与 x=512 严丝合缝）
  const drawScrollBand = (cy, flip) => {
    ctx.strokeStyle = 'rgba(235, 202, 118, 0.78)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const sy = cy + Math.sin((x / 64) * Math.PI * 2) * 6.5 * flip;
      if (x === 0) ctx.moveTo(x, sy);
      else ctx.lineTo(x, sy);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(242, 214, 138, 0.72)';
    for (let i = 0; i < 8; i++) {
      const bx = i * 64;
      // 波峰与波谷两侧小金叶点缀
      ctx.beginPath();
      ctx.arc(bx + 16, cy - 3.5 * flip, 2.4, 0, Math.PI * 2);
      ctx.arc(bx + 48, cy + 3.5 * flip, 2.4, 0, Math.PI * 2);
      ctx.fill();
      // 轻巧卷须短弧
      ctx.strokeStyle = 'rgba(229, 193, 107, 0.56)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx + 8, cy + 2 * flip);
      ctx.quadraticCurveTo(bx + 16, cy + 9 * flip, bx + 24, cy + 4 * flip);
      ctx.moveTo(bx + 40, cy - 2 * flip);
      ctx.quadraticCurveTo(bx + 48, cy - 9 * flip, bx + 56, cy - 4 * flip);
      ctx.stroke();
    }
  };
  drawScrollBand(26, 1);
  drawScrollBand(h - 26, -1);

  // 中央通长织锦菱花暗纹（整数周期 128px，周期无缝衔接）
  const drawMedallion = (cx, cy, r, alpha) => {
    ctx.strokeStyle = `rgba(235, 206, 136, ${alpha})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.42, cy - r * 0.42, cx + r, cy);
    ctx.quadraticCurveTo(cx + r * 0.42, cy + r * 0.42, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.42, cy + r * 0.42, cx - r, cy);
    ctx.quadraticCurveTo(cx - r * 0.42, cy - r * 0.42, cx, cy - r);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = `rgba(235, 206, 136, ${alpha * 0.65})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let gx = 64; gx < w; gx += 128) {
    drawMedallion(gx, h * 0.5, 24, 0.30);
    drawMedallion(gx, h * 0.5, 11, 0.22);
  }
  for (let gx = 0; gx <= w; gx += 128) {
    drawMedallion(gx, h * 0.5 - 46, 14, 0.22);
    drawMedallion(gx, h * 0.5 + 46, 14, 0.22);
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 10, ry: 1, srgb: true });
}

/* ============================================================================
 * 主场景构建器 buildScene(THREE, ctx)
 * ============================================================================ */

export function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_study';

  // 共享材质库（全部登记 tracker，严禁传入共享缓存纹理至 tracker.tex）
  const parquetSuite = buildVersaillesParquetTex(THREE, tracker);
  // 维斯特利亚公爵书房学术版分支纹章（母徽叠羽毛笔与黄铜星盘）
  const studyCrestRaw = typeof worldTex?.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('crest_vesteria_study')
    : worldTex?.artTexture?.('crest_vesteria_study');
  const studyCrestTex = studyCrestRaw?.isTexture ? studyCrestRaw : (studyCrestRaw?.map || null);
  const grimoirePageTex = buildFrostGrimoirePageTex(THREE, tracker);
  const frostSigilTex = buildCelestialRugTex(THREE, tracker, 'frostSigil');
  const armillaryRugTex = buildCelestialRugTex(THREE, tracker, 'armillary');
  const holoRingTex = buildHoloRingTex(THREE, tracker);
  const brassScaleTex = buildBrassScaleTex(THREE, tracker);
  const gildedLeatherTex = buildGildedLeatherPadTex(THREE, tracker);
  const antiqueGlobeTex = buildAntiqueGlobeTex(THREE, tracker);
  const celestialEnamelTex = buildCelestialEnamelGlobeTex(THREE, tracker);

  // 克隆共享纹理以独立配置 repeat，确保不污染其他场景（异步图片纹理直接复用）
  const cloneRepeatTex = (srcTex, rx, ry) => {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    if (srcTex.userData?.url) return srcTex;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };

  // 安全可选链 PBR 法线/粗糙度/凹凸通道装填
  const safePbr = (kind, rx = 1, ry = 1, normalScaleVal = 0.8) => {
    const out = {};
    try {
      const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
      const nSrc = maps?.normalMap || worldTex?.normals?.[kind] || null;
      const rSrc = maps?.roughnessMap || worldTex?.roughness?.[kind] || null;
      const bSrc = maps?.bumpMap || worldTex?.bumps?.[kind] || null;
      const nTex = cloneRepeatTex(nSrc, rx, ry);
      const rTex = cloneRepeatTex(rSrc, rx, ry);
      if (nTex) {
        out.normalMap = nTex;
        out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
      } else {
        const bTex = cloneRepeatTex(bSrc, rx, ry);
        if (bTex) {
          out.bumpMap = bTex;
          out.bumpScale = 0.024 * normalScaleVal;
        }
      }
      if (rTex) out.roughnessMap = rTex;
    } catch (_) {}
    return out;
  };

  const safeNormalFromTex = (srcTex, strength = 1.6, rx = 1, ry = 1, normalScaleVal = 0.6) => {
    const out = {};
    try {
      if (srcTex && typeof worldTex?.createNormalFromCanvas === 'function') {
        const nTex = worldTex.createNormalFromCanvas(srcTex, strength, { repeat: true, rx, ry });
        if (nTex) {
          tracker.tex(nTex);
          out.normalMap = nTex;
          out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
        }
      }
    } catch (_) {}
    return out;
  };

  // 安全 LatheGeometry 构造器（防零半径与重合点产生 NaN 法线）
  const makeSafeLathe = (pairs, segments = 16) => {
    const pts = [];
    for (let i = 0; i < pairs.length; i++) {
      const rx = Math.max(0.002, Number(pairs[i][0]) || 0.002);
      const ry = Number(pairs[i][1]) || 0;
      if (pts.length > 0) {
        const prev = pts[pts.length - 1];
        if (Math.hypot(rx - prev.x, ry - prev.y) < 1e-4) continue;
      }
      pts.push(new THREE.Vector2(rx, ry));
    }
    return tracker.geo(new THREE.LatheGeometry(pts, Math.max(6, segments)));
  };

  // 精细暗纹丝绒大马士革壁纸（26×9 高密细纹 + 低反差深蓝基调，彻底消除挂钟背后大块“倒鸡爪”亮斑）
  const wallDamaskTex = cloneRepeatTex(worldTex?.damaskWallpaper?.('#172238', '#223152'), 26, 9);
  const shrineVelvetTex = cloneRepeatTex(worldTex?.damaskWallpaper?.('#0c1e54', '#163585'), 2.2, 4.8)
    || buildCrestTapestryTex(THREE, tracker);
  const darkWoodTex = cloneRepeatTex(worldTex?.woodPlanks?.('dark')?.map, 6, 2);
  const royalCarpetDeskTex = cloneRepeatTex(worldTex?.royalCarpet?.('#1e2f5e', '#e5c16b'), 1, 1);
  const runnerCarpetTex = buildSeamlessRunnerCarpetTex(THREE, tracker);

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: parquetSuite.map,
    normalMap: parquetSuite.normalMap,
    normalScale: new THREE.Vector2(0.76, 0.76),
    roughnessMap: parquetSuite.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.56,
  }));
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f2617,
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...safePbr('walnut', 4.0, 2.0, 0.78),
    roughness: 0.64,
    metalness: 0.06,
  }));
  const warmOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3923,
    ...safePbr('walnut', 3.0, 2.0, 0.68),
    roughness: 0.58,
    metalness: 0.06,
  }));
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x331d12,
    ...safePbr('walnut', 3.4, 2.2, 0.78),
    roughness: 0.52,
    metalness: 0.08,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.22),
    color: 0xe3be67,
    roughness: 0.24,
    metalness: 0.88,
  }));
  const antiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.3),
    color: 0xb99142,
    roughness: 0.34,
    metalness: 0.82,
  }));
  const carvedMarbleRaw = worldTex?.carvedMarble?.();
  const carvedMarbleBase = carvedMarbleRaw?.isTexture ? carvedMarbleRaw : (carvedMarbleRaw?.map || texLib?.marble?.map || null);
  const carvedMarbleTex = cloneRepeatTex(carvedMarbleBase, 1.5, 2.0);
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f5fa,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...(texLib?.marble?.normalMap ? { normalMap: texLib.marble.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : safePbr('marble', 1.6, 1.6, 0.42)),
    ...(texLib?.marble?.roughnessMap ? { roughnessMap: texLib.marble.roughnessMap } : {}),
    roughness: 0.35,
    metalness: 0.06,
  }));
  const carvedStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...safePbr('marble', 1.8, 2.2, 0.46),
    color: 0xe4ebf5,
    roughness: 0.42,
    metalness: 0.06,
  }));
  const wallMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(wallDamaskTex ? { map: wallDamaskTex } : {}),
    ...safePbr('tapestry', 22, 8, 0.36),
    roughness: 0.82,
    metalness: 0.03,
  }));
  const velvetBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3.6, 3.6, 0.58),
    color: 0x1b3670,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const velvetCurtainDeepMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3.2, 4.2, 0.62),
    color: 0x132856,
    roughness: 0.86,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const greenLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: gildedLeatherTex,
    ...safePbr('plaster', 5, 5, 0.24),
    roughness: 0.44,
    metalness: 0.1,
  }));
  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('plaster', 2, 2, 0.16),
    color: 0xf5ebd6,
    roughness: 0.76,
    metalness: 0.02,
  }));

  /* ==========================================================================
   * 阶段 1 [精制]：宏伟三层纵深空间架构、双层挑高橡木书墙、二楼回廊与穹顶
   * ========================================================================== */

  // 1.1 主地板、踢脚线与三条贵族地毯
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36.0, 14.5)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.8);
  floor.receiveShadow = true;
  root.add(floor);

  // 横向通行皇家长毯（z ∈ [0.22, 1.62]，与后侧三张独立地毯严格保留 >= 0.52m 凡尔赛木地板净缝，零重叠！）
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({ map: runnerCarpetTex, roughness: 0.88 }));
  const runnerCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(29.0, 1.4)), runnerMat);
  runnerCarpet.rotation.x = -Math.PI * 0.5;
  runnerCarpet.position.set(0, 0.012, 0.92);
  runnerCarpet.receiveShadow = true;
  root.add(runnerCarpet);

  // 公爵书案区皇家蓝金边地毯（x ∈ [-9.0, -3.8], z ∈ [-4.45, -0.65]，零叠压）
  const deskCarpetMat = tracker.mat(new THREE.MeshStandardMaterial({ map: royalCarpetDeskTex, roughness: 0.88 }));
  const deskCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.2, 3.8)), deskCarpetMat);
  deskCarpet.rotation.x = -Math.PI * 0.5;
  deskCarpet.position.set(-6.4, 0.016, -2.55);
  deskCarpet.receiveShadow = true;
  root.add(deskCarpet);

  // 天球仪下方星盘圆毯（r = 2.25, z ∈ [-4.80, -0.30]，零叠压）
  const armRugMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: armillaryRugTex,
    transparent: true,
    roughness: 0.85,
  }));
  const armRug = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.25, 64)), armRugMat);
  armRug.rotation.x = -Math.PI * 0.5;
  armRug.position.set(6.2, 0.018, -2.55);
  armRug.receiveShadow = true;
  root.add(armRug);

  // 中央阅览台皇家蓝金边方毯（x ∈ [-1.9, +1.9], z ∈ [-4.20, -0.60]，与长毯及左右毯零叠压）
  const centerCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 3.6)), deskCarpetMat);
  centerCarpet.rotation.x = -Math.PI * 0.5;
  centerCarpet.position.set(0, 0.015, -2.4);
  centerCarpet.receiveShadow = true;
  root.add(centerCarpet);

  // 1.2 宏伟后墙、左右侧墙、护墙板与踢脚线
  const backWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36.0, 11.4)), wallMat);
  backWall.position.set(0, 5.7, -5.55);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(14.5, 11.4)), wallMat);
  leftWall.rotation.y = Math.PI * 0.5;
  leftWall.position.set(-17.15, 5.7, 1.0);
  root.add(leftWall);

  const rightWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(14.5, 11.4)), wallMat);
  rightWall.rotation.y = -Math.PI * 0.5;
  rightWall.position.set(17.15, 5.7, 1.0);
  root.add(rightWall);

  // 踢脚线 + 3D 胡桃木立体凹框护墙板（后墙与东西侧墙全覆盖，严格避开门洞与花窗）
  const baseBoardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.34, 0.24)), walnutMat);
  baseBoardBack.position.set(0, 0.17, -5.42);
  root.add(baseBoardBack);
  const baseGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.042, 0.27)), brassMat);
  baseGoldTrim.position.set(0, 0.35, -5.41);
  root.add(baseGoldTrim);

  // 胡桃木 3D 凹框护墙板构造器（含哥特盲尖拱木雕线脚、立体凹框、鎏金细珠与双阶腰线）
  function buildWalnutWainscoting(width, xPos, zPos, rotY, dadoH = 1.88) {
    const wg = new THREE.Group();
    const backPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, dadoH, 0.14)), walnutMat);
    backPanel.position.set(0, dadoH * 0.5, 0);
    backPanel.receiveShadow = true;
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.28, 0.22)), walnutMat);
    basePlinth.position.set(0, 0.14, 0.03);
    const dadoRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.12, 0.26)), darkOakMat);
    dadoRail.position.set(0, dadoH + 0.04, 0.05);
    const dadoGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.09, 0.034, 0.28)), antiqueBrassMat);
    dadoGold.position.set(0, dadoH + 0.11, 0.06);
    wg.add(backPanel, basePlinth, dadoRail, dadoGold);

    const panels = Math.max(1, Math.floor(width / 1.45));
    const pw = (width - 0.3) / panels;
    const bw = Math.max(0.42, pw * 0.8);
    const bh = dadoH - 0.62;
    const fT = 0.075;
    const fHGeo = tracker.geo(new THREE.BoxGeometry(bw, fT, 0.055));
    const fVGeo = tracker.geo(new THREE.BoxGeometry(fT, bh - fT * 2, 0.055));
    const coreGeo = tracker.geo(new THREE.BoxGeometry(bw - fT * 2.1, bh - fT * 2.1, 0.032));
    const beadGeo = tracker.geo(new THREE.BoxGeometry(bw - fT * 1.6, 0.02, 0.048));
    const archGeo = tracker.geo(new THREE.TorusGeometry((bw - fT * 2.4) * 0.44, 0.018, 6, 14, Math.PI));

    for (let i = 0; i < panels; i++) {
      const px = -width * 0.5 + 0.15 + (i + 0.5) * pw;
      const cy = 0.34 + bh * 0.5;
      const core = new THREE.Mesh(coreGeo, darkOakMat);
      core.position.set(px, cy, 0.082);
      const top = new THREE.Mesh(fHGeo, walnutMat);
      top.position.set(px, cy + bh * 0.5 - fT * 0.5, 0.092);
      const bot = new THREE.Mesh(fHGeo, walnutMat);
      bot.position.set(px, cy - bh * 0.5 + fT * 0.5, 0.092);
      const lf = new THREE.Mesh(fVGeo, walnutMat);
      lf.position.set(px - bw * 0.5 + fT * 0.5, cy, 0.092);
      const rt = new THREE.Mesh(fVGeo, walnutMat);
      rt.position.set(px + bw * 0.5 - fT * 0.5, cy, 0.092);
      const gTop = new THREE.Mesh(beadGeo, antiqueBrassMat);
      gTop.position.set(px, cy + bh * 0.5 - fT - 0.012, 0.095);
      const gBot = new THREE.Mesh(beadGeo, antiqueBrassMat);
      gBot.position.set(px, cy - bh * 0.5 + fT + 0.012, 0.095);
      // 护墙板内置哥特盲拱木雕线脚
      const blindArch = new THREE.Mesh(archGeo, warmOakMat);
      blindArch.position.set(px, cy + bh * 0.14, 0.098);
      wg.add(core, top, bot, lf, rt, gTop, gBot, blindArch);
    }

    wg.position.set(xPos, 0, zPos);
    wg.rotation.y = rotY;
    root.add(wg);
  }

  // 东西侧墙全段胡桃木护墙板（精准让开西门 z ∈ [-1.2, 2.0] 与东露台拱门 z ∈ [-1.35, 2.15]）
  buildWalnutWainscoting(4.5, -17.02, -3.55, Math.PI * 0.5, 2.05);
  buildWalnutWainscoting(4.2, -17.02, 4.35, Math.PI * 0.5, 2.05);
  buildWalnutWainscoting(4.3, 17.02, -3.65, -Math.PI * 0.5, 2.05);
  buildWalnutWainscoting(4.0, 17.02, 4.45, -Math.PI * 0.5, 2.05);
  // （中央 x ∈ [-0.82, 0.82] 完整留空给维斯特利亚纹章挂毯神龛，彻底杜绝护墙板腰线穿模挂毯！）

  // 1.3 双层挑高橡木书墙（下层 7 组 + 上层 8 组 = 15 组各具差异化藏书排布与黄铜摆件的藏书架）
  const lowerShelfXs = [-14.75, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];
  const upperShelfXs = [-14.75, -11.55, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];

  // 微调宽/高/深（±2.5cm，视觉严丝合缝）为 15 组书架生成 15 个完全独立的内部随机种子，彻底打破橡皮图章复制！
  const lowerShelfDims = [
    { w: 2.76, h: 4.38, d: 0.73 },
    { w: 2.78, h: 4.39, d: 0.76 },
    { w: 2.81, h: 4.41, d: 0.74 },
    { w: 2.79, h: 4.37, d: 0.77 },
    { w: 2.82, h: 4.40, d: 0.73 },
    { w: 2.77, h: 4.42, d: 0.75 },
    { w: 2.80, h: 4.38, d: 0.76 },
  ];
  const upperShelfDims = [
    { w: 2.77, h: 4.41, d: 0.77 },
    { w: 2.82, h: 4.37, d: 0.74 },
    { w: 2.76, h: 4.42, d: 0.75 },
    { w: 2.81, h: 4.38, d: 0.72 },
    { w: 2.79, h: 4.42, d: 0.76 },
    { w: 2.83, h: 4.39, d: 0.73 },
    { w: 2.78, h: 4.40, d: 0.77 },
    { w: 2.80, h: 4.41, d: 0.74 },
  ];

  // 去除 H.createBookshelf 内部生成的惨白卷轴/白烛端面碎块（避免远中景在书脊前沿形成突兀白色低模三角碎块）
  const stripShelfWhiteCurios = (shelfGroup) => {
    if (!shelfGroup) return;
    shelfGroup.traverse((child) => {
      if (!child || !child.isMesh || child.isInstancedMesh || !child.material) return;
      const col = child.material.color;
      if (col && col.isColor) {
        const hex = col.getHex();
        // 精准命中 helper 内置 parchmentMat (0xf4e8cc) 或任意高亮度浅灰白碎块
        if (hex === 0xf4e8cc || (col.r > 0.85 && col.g > 0.80 && col.b > 0.70)) {
          child.visible = false;
        }
      }
    });
  };

  // 做旧暗羊皮页边材质（温润哑光，严格内缩于精装书封皮内，绝不发白抢戏）
  const agedPageEdgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbda782,
    roughness: 0.88,
    metalness: 0.0,
  }));

  lowerShelfXs.forEach((sx, sIdx) => {
    const dim = lowerShelfDims[sIdx % lowerShelfDims.length];
    const shelf = H.createBookshelf(tracker, { width: dim.w, height: dim.h, depth: dim.d });
    stripShelfWhiteCurios(shelf);
    shelf.position.set(sx, 0, -5.02);
    root.add(shelf);

    // 书架精修：为下层藏书架补建暗金平放精装古籍、精致黄铜小书立、胡桃木铜盖卷轴盒与错落典籍（零白色三角碎块）
    const dressGroup = new THREE.Group();
    dressGroup.position.set(sx, 0, -5.02);
    const mutedLeatherPalette = [0x4c2422, 0x223452, 0x263c2e, 0x523925, 0x3f342c, 0x5f4b34];
    const shelfLedgeYs = [1.06, 1.88, 2.7, 3.52];
    shelfLedgeYs.forEach((ly, rowIdx) => {
      const seedK = sIdx * 7 + rowIdx * 3;
      const mode = seedK % 3;
      const baseX = ((seedK % 5) - 2) * 0.42;

      if (mode === 0) {
        // 暗金压花平放精装古籍 + 精致黄铜雕花小书立（页边严格内缩，绝不旋转穿出白角）
        let hy = ly + 0.02;
        for (let b = 0; b < 3; b++) {
          const bw = 0.34 - b * 0.03;
          const bh = 0.052;
          const bd = 0.27 - b * 0.015;
          const bMat = tracker.mat(new THREE.MeshStandardMaterial({
            color: mutedLeatherPalette[(seedK + b) % mutedLeatherPalette.length],
            roughness: 0.68,
            metalness: 0.06,
          }));
          const bookGrp = new THREE.Group();
          bookGrp.position.set(baseX, hy + bh * 0.5, 0.26 + (b % 2) * 0.018);
          bookGrp.rotation.y = (b - 1) * 0.07;
          const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, bh, bd)), bMat);
          const goldRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw + 0.004, 0.010, bd + 0.004)), antiqueBrassMat);
          goldRim.position.y = bh * 0.34;
          const pgEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.044, bh * 0.54, bd - 0.036)), agedPageEdgeMat);
          pgEdge.position.set(0.006, 0, 0.004);
          bookGrp.add(bk, goldRim, pgEdge);
          dressGroup.add(bookGrp);
          hy += bh;
        }
        // 精致 L 型黄铜雕花小书立（底座 + 弧顶立板 + 鎏金星徽顶珠）
        const beBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.022, 0.16)), antiqueBrassMat);
        beBase.position.set(baseX + 0.26, ly + 0.031, 0.27);
        const beV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.21, 0.15)), antiqueBrassMat);
        beV.position.set(baseX + 0.215, ly + 0.128, 0.27);
        const beCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), brassMat);
        beCrest.scale.set(0.55, 1.25, 0.9);
        beCrest.position.set(baseX + 0.245, ly + 0.15, 0.32);
        dressGroup.add(beBase, beV, beCrest);
      } else if (mode === 1) {
        // 胡桃木包铜卷轴盒（成对横置，深胡桃木与古铜盖反光点缀深色书格）
        for (let sc = 0; sc < 2; sc++) {
          const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.040, 0.040, 0.40, 12)), walnutMat);
          tube.rotation.z = Math.PI * 0.5;
          tube.rotation.y = 0.07 * (sc === 0 ? 1 : -1);
          tube.position.set(baseX, ly + 0.062 + sc * 0.068, 0.27 + sc * 0.015);
          const capL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.038, 12)), antiqueBrassMat);
          capL.rotation.copy(tube.rotation);
          capL.position.set(baseX - 0.18, tube.position.y, tube.position.z + 0.012);
          const capR = capL.clone();
          capR.position.set(baseX + 0.18, tube.position.y, tube.position.z - 0.012);
          dressGroup.add(tube, capL, capR);
        }
      } else {
        // Z 轴前后错落抽出的精装大开本（零倾斜穿模，带暗金书脊腰线）
        for (let v = 0; v < 4; v++) {
          const vh = 0.34 + (v % 2) * 0.065;
          const vw = 0.048 + (v % 3) * 0.01;
          const vMat = tracker.mat(new THREE.MeshStandardMaterial({
            color: mutedLeatherPalette[(seedK + v * 2) % mutedLeatherPalette.length],
            roughness: 0.68,
            metalness: 0.05,
          }));
          const vol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(vw, vh, 0.27)), vMat);
          const pullZ = 0.24 + (v === 1 ? 0.058 : v === 3 ? 0.038 : 0.012);
          vol.position.set(baseX - 0.1 + v * 0.062, ly + 0.02 + vh * 0.5, pullZ);
          const spineGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(vw * 0.88, 0.014, 0.01)), antiqueBrassMat);
          spineGoldBand.position.set(vol.position.x, vol.position.y + vh * 0.24, pullZ + 0.136);
          const spineGoldBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(vw * 0.88, 0.012, 0.01)), antiqueBrassMat);
          spineGoldBot.position.set(vol.position.x, vol.position.y - vh * 0.26, pullZ + 0.136);
          dressGroup.add(vol, spineGoldBand, spineGoldBot);
        }
      }
    });
    root.add(dressGroup);
  });

  const upperCurioUrnGeo = makeSafeLathe([
    [0.002, 0.0], [0.065, 0.0], [0.055, 0.028], [0.092, 0.11], [0.072, 0.19], [0.045, 0.24], [0.062, 0.27], [0.002, 0.26],
  ], 14);
  upperShelfXs.forEach((sx, uIdx) => {
    const dim = upperShelfDims[uIdx % upperShelfDims.length];
    const shelf = H.createBookshelf(tracker, { width: dim.w, height: dim.h, depth: dim.d });
    stripShelfWhiteCurios(shelf);
    shelf.position.set(sx, 4.72, -5.02);
    root.add(shelf);

    // 上层书架间隔点缀古典黄铜摆件（铜瓶/黄铜浑仪球/横叠大开本），令二楼书墙富有节奏变化
    const curioG = new THREE.Group();
    curioG.position.set(sx, 4.72, -5.02);
    const curioY = uIdx % 2 === 0 ? 1.88 : 2.70;
    const curioX = ((uIdx * 3) % 5 - 2) * 0.36;
    if (uIdx % 3 === 0) {
      const urn = new THREE.Mesh(upperCurioUrnGeo, antiqueBrassMat);
      urn.position.set(curioX, curioY + 0.02, 0.27);
      curioG.add(urn);
    } else if (uIdx % 3 === 1) {
      const orbBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.072, 0.06, 10)), antiqueBrassMat);
      orbBase.position.set(curioX, curioY + 0.05, 0.27);
      const orbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.012, 6, 18)), brassMat);
      orbRing.position.set(curioX, curioY + 0.19, 0.27);
      const orbCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 8)), antiqueBrassMat);
      orbCore.position.set(curioX, curioY + 0.19, 0.27);
      curioG.add(orbBase, orbRing, orbCore);
    } else {
      for (let b = 0; b < 2; b++) {
        const bk = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.32 - b * 0.04, 0.055, 0.26)),
          b === 0 ? darkOakMat : velvetBlueMat
        );
        bk.position.set(curioX, curioY + 0.048 + b * 0.056, 0.27);
        bk.rotation.y = (b - 0.5) * 0.16;
        curioG.add(bk);
      }
    }
    root.add(curioG);
  });

  // 12 根贯通上下两层的哥特木雕簇柱壁柱（胡桃木倒角雕花踢脚柱础 + 附柱簇 + 哥特雕花柱头与金箍，零裸白方块）
  const pilasterXs = [-16.3, -13.15, -9.95, -6.78, -3.9, -0.82, 0.82, 3.9, 6.78, 9.95, 13.15, 16.3];
  const pilFootMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26150d,
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...safePbr('walnut', 2.4, 1.4, 0.82),
    roughness: 0.68,
    metalness: 0.04,
  }));
  const pilPlinthLowGeo = tracker.geo(new THREE.BoxGeometry(0.52, 0.14, 0.62));
  const pilPlinthBevelGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.37, 0.11, 4));
  const pilPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.45, 0.22, 0.54));
  const pilPlinthTrimGeo = tracker.geo(new THREE.BoxGeometry(0.49, 0.032, 0.58));
  const pilLatheBaseGeo = makeSafeLathe([
    [0.23, 0.0], [0.23, 0.06], [0.19, 0.12], [0.21, 0.18], [0.16, 0.25],
  ], 12);
  const pilMainGeo = tracker.geo(new THREE.BoxGeometry(0.32, 9.0, 0.4));
  const pilFluteGeo = tracker.geo(new THREE.BoxGeometry(0.14, 8.4, 0.08));
  const pilColonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 9.0, 10));
  const pilRingBandGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.075, 0.52));
  const pilCapBellGeo = makeSafeLathe([
    [0.16, 0.0], [0.21, 0.14], [0.26, 0.28], [0.28, 0.36],
  ], 10);
  const pilCapAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.18, 0.62));
  const pilDiamondStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));

  pilasterXs.forEach((px) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, -4.78);

    // 阶梯倒角雕花胡桃木踢脚柱础（底部深橡木宽台 + 45° 倒角斜面 + 古铜压边 + 上段木础）
    const plinthLow = new THREE.Mesh(pilPlinthLowGeo, pilFootMat);
    plinthLow.position.set(0, 0.07, 0.01);
    const plinthBevel = new THREE.Mesh(pilPlinthBevelGeo, walnutMat);
    plinthBevel.rotation.y = Math.PI * 0.25;
    plinthBevel.scale.set(1.0, 1.0, 1.15);
    plinthBevel.position.set(0, 0.195, 0.01);
    const plinth = new THREE.Mesh(pilPlinthGeo, walnutMat);
    plinth.position.set(0, 0.34, 0.0);
    const plinthTrim = new THREE.Mesh(pilPlinthTrimGeo, antiqueBrassMat);
    plinthTrim.position.set(0, 0.15, 0.01);
    const baseLathe = new THREE.Mesh(pilLatheBaseGeo, warmOakMat);
    baseLathe.position.set(0, 0.45, 0.04);
    baseLathe.rotation.y = Math.PI / 8;

    const mainShaft = new THREE.Mesh(pilMainGeo, walnutMat);
    mainShaft.position.y = 5.05;
    mainShaft.castShadow = true;
    // 正面中心凹槽雕花竖筋
    const fluteRib = new THREE.Mesh(pilFluteGeo, darkOakMat);
    fluteRib.position.set(0, 5.05, 0.19);
    // 左右双根哥特木雕半圆附柱（Gothic Colonnettes）
    [-0.155, 0.155].forEach((ox) => {
      const col = new THREE.Mesh(pilColonnetteGeo, warmOakMat);
      col.position.set(ox, 5.05, 0.18);
      pg.add(col);
    });
    // 壁柱中上段克制鎏金菱形雕花纽（移除旧版孤立小半圆环）
    [3.92, 8.76].forEach((ay) => {
      const stud = new THREE.Mesh(pilDiamondStudGeo, antiqueBrassMat);
      stud.scale.set(0.85, 1.35, 0.4);
      stud.position.set(0, ay, 0.235);
      pg.add(stud);
    });
    // 鎏金束腰木箍
    [0.72, 2.65, 4.48, 6.95, 9.18].forEach((ry) => {
      const band = new THREE.Mesh(pilRingBandGeo, ry === 4.48 || ry === 9.18 ? antiqueBrassMat : warmOakMat);
      band.position.set(0, ry, 0.04);
      pg.add(band);
    });
    // 回廊中层柱头与穹顶顶层哥特雕花柱头
    const capMid = new THREE.Mesh(pilCapAbacusGeo, warmOakMat);
    capMid.position.set(0, 4.64, 0.06);
    const capTopBell = new THREE.Mesh(pilCapBellGeo, warmOakMat);
    capTopBell.position.set(0, 9.22, 0.05);
    capTopBell.rotation.y = Math.PI / 8;
    const capTopAbacus = new THREE.Mesh(pilCapAbacusGeo, antiqueBrassMat);
    capTopAbacus.position.set(0, 9.62, 0.06);
    pg.add(plinthLow, plinthBevel, plinth, plinthTrim, baseLathe, mainShaft, fluteRib, capMid, capTopBell, capTopAbacus);

    root.add(pg);
  });

  // 正中央维斯特利亚书房分支纹章挂毯神龛（x = 0：柔褶皇家蓝锦缎挂毯 + 1:1 精雕鎏金画框搭载 crest_vesteria_study）
  const shrineNicheBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.66, 4.24, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b110b, roughness: 0.9 }))
  );
  shrineNicheBack.position.set(0, 2.42, -5.46);
  const tapestryFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.5, 4.06, 0.12)), walnutMat);
  tapestryFrame.position.set(0, 2.38, -5.38);
  // 柔和深凹侧壁与暖金微辉暗槽（柔化中央拱门纵深层次）
  [-0.79, 0.79].forEach((nx) => {
    const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 4.2, 0.34)), darkOakMat);
    cheek.position.set(nx, 2.4, -5.28);
    const fillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 3.96, 0.04)), antiqueBrassMat);
    fillet.position.set(nx * 0.92, 2.38, -5.24);
    root.add(cheek, fillet);
  });
  // 背景礼仪皇家蓝锦缎垂褶挂毯（与 crest_vesteria_study 蓝锦底色无缝呼应，垂感柔褶 + 鎏金穗边）
  const tapestryMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shrineVelvetTex,
    ...safePbr('tapestry', 2.0, 3.6, 0.44),
    color: 0xeef3ff,
    roughness: 0.80,
    metalness: 0.08,
  }));
  const tapestryGeo = tracker.geo(new THREE.PlaneGeometry(1.28, 2.86, 16, 12));
  const tPos = tapestryGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const tx = tPos.getX(i);
    const ty = tPos.getY(i);
    const u = tx / 1.28 + 0.5;
    const downT = Math.max(0, Math.min(1, 0.5 - ty / 2.86));
    const pleatZ = Math.sin(u * 4 * Math.PI * 2) * 0.014 * (0.18 + 0.82 * downT);
    tPos.setZ(i, pleatZ);
  }
  tPos.needsUpdate = true;
  tapestryGeo.computeVertexNormals();
  // 挂毯精准悬挂于神龛尖拱起拱线（y=3.39）之内，横杆收窄至 1.42m 绝不插穿拱肩，且前置于护墙板平面零穿模
  const tapestryPlane = new THREE.Mesh(tapestryGeo, tapestryMat);
  tapestryPlane.position.set(0, 1.91, -5.25);
  const tapestryRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.42, 12)), brassMat);
  tapestryRod.rotation.z = Math.PI * 0.5;
  tapestryRod.position.set(0, 3.36, -5.21);
  [-0.71, 0.71].forEach((rx) => {
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.046, 10, 10)), antiqueBrassMat);
    cap.position.set(rx, 3.36, -5.21);
    root.add(cap);
  });
  // 挂毯左右鎏金编织镶边与底端金穗（严格高出踢脚线 y=0.35）
  [-0.632, 0.632].forEach((bx) => {
    const braid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 2.84, 0.018)), antiqueBrassMat);
    braid.position.set(bx, 1.91, -5.242);
    root.add(braid);
  });
  const hemBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.044, 0.022)), antiqueBrassMat);
  hemBar.position.set(0, 0.50, -5.24);
  const tasselCount = 21;
  const tasselGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.010, 0.092, 6));
  const tasselInst = new THREE.InstancedMesh(tasselGeo, brassMat, tasselCount);
  const tasselDummy = new THREE.Object3D();
  for (let i = 0; i < tasselCount; i++) {
    const u = i / (tasselCount - 1);
    tasselDummy.position.set((u - 0.5) * 1.20, 0.435, -5.24 + Math.sin(u * 4 * Math.PI * 2) * 0.012);
    tasselDummy.updateMatrix();
    tasselInst.setMatrixAt(i, tasselDummy.matrix);
  }
  tasselInst.instanceMatrix.needsUpdate = true;

  // 正中焦点：维斯特利亚公爵书房学术版纯图案家徽（crest_vesteria_study · 1:1 精雕鎏金框装裱，无缝承接双吊杆）
  const studyCrestGroup = new THREE.Group();
  studyCrestGroup.name = 'study_vesteria_academic_crest';
  {
    const crestFrameW = 1.24;
    const crestFrameH = 1.24;
    const crestOuter = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(crestFrameW, crestFrameH, 0.068)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xdcb866,
        roughness: 0.30,
        metalness: 0.78,
      }))
    );
    crestOuter.position.set(0, 2.34, -5.18);
    const crestInnerTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(crestFrameW - 0.12, crestFrameH - 0.12, 0.074)),
      walnutMat
    );
    crestInnerTrim.position.set(0, 2.34, -5.18);
    const crestArtMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: studyCrestTex || shrineVelvetTex,
      emissiveMap: studyCrestTex || shrineVelvetTex,
      emissive: new THREE.Color(0x3a3832),
      emissiveIntensity: 0.20,
      roughness: 0.44,
      metalness: 0.10,
    }));
    const crestArtPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.04, 1.04)), crestArtMat);
    crestArtPlane.position.set(0, 2.34, -5.140);
    studyCrestGroup.add(crestOuter, crestInnerTrim, crestArtPlane);
  }
  // 双股锻造黄铜吊杆 + 挂环将纹章框稳固悬接至神龛横杆，顶冠镶冰蓝徽钻呼应公爵纹章
  const hangerRodGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.41, 8));
  const hangerRingGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 12));
  const hangerBossGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 8));
  [-0.44, 0.44].forEach((hx) => {
    const hRod = new THREE.Mesh(hangerRodGeo, antiqueBrassMat);
    hRod.position.set(hx, 3.16, -5.195);
    hRod.rotation.x = -0.075;
    const topRing = new THREE.Mesh(hangerRingGeo, brassMat);
    topRing.rotation.y = Math.PI * 0.5;
    topRing.position.set(hx, 3.36, -5.21);
    const frameBoss = new THREE.Mesh(hangerBossGeo, brassMat);
    frameBoss.position.set(hx, 2.96, -5.172);
    studyCrestGroup.add(hRod, topRing, frameBoss);
  });
  const crestTopFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.064, 0)), brassMat);
  crestTopFinial.scale.set(1.1, 1.48, 0.42);
  crestTopFinial.position.set(0, 3.02, -5.15);
  const crestTopGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.032, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x2563eb,
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.25,
    }))
  );
  crestTopGem.scale.set(0.95, 1.35, 0.45);
  crestTopGem.position.set(0, 3.02, -5.125);
  studyCrestGroup.add(crestTopFinial, crestTopGem);
  root.add(shrineNicheBack, tapestryFrame, tapestryPlane, tapestryRod, hemBar, tasselInst, studyCrestGroup);

  // 二楼正中央雕花巴洛克大挂钟（抬升至 y = 7.22 并略收短摆杆，钟摆底缘清晰高出二楼扶手透视切线！）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, 7.22, -5.26);
  root.add(clockGroup);

  // 雕花胡桃木钟壳底板与哥特山形顶冠
  const clockCaseBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.84, 0.14, 36)), walnutMat);
  clockCaseBack.rotation.x = Math.PI * 0.5;
  clockCaseBack.position.z = -0.06;
  const clockCarvedRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.81, 0.07, 12, 40)), darkOakMat);
  clockCarvedRim.position.z = -0.01;
  const clockRimOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.73, 0.048, 12, 40)), brassMat);
  clockRimOuter.position.z = 0.03;
  const clockRimInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.67, 0.018, 8, 36)), antiqueBrassMat);
  clockRimInner.position.z = 0.045;

  // 巴洛克雕花胡桃木钟顶山花、左右涡卷耳饰与黄铜冠尖
  const clockCrestBack = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.42, 0.42, 6)),
    walnutMat
  );
  clockCrestBack.scale.set(1.35, 1.0, 0.28);
  clockCrestBack.position.set(0, 0.98, -0.04);
  const clockFinial = new THREE.Mesh(
    makeSafeLathe([[0.002, 0], [0.065, 0.04], [0.045, 0.11], [0.075, 0.18], [0.022, 0.3], [0.002, 0.36]], 14),
    brassMat
  );
  clockFinial.position.set(0, 1.06, -0.01);
  [-1, 1].forEach((side) => {
    const volute = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.034, 8, 18, Math.PI * 1.4)), walnutMat);
    volute.position.set(side * 0.42, 0.78, -0.02);
    volute.rotation.z = side * 0.55;
    const volBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 10, 10)), brassMat);
    volBoss.position.set(side * 0.42, 0.78, 0.02);
    clockGroup.add(volute, volBoss);
  });

  // 钟壳下垂雕花木托与缓缓摆动的黄铜钟摆（高程完整避让二楼护栏透视切线）
  const clockApron = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.34, 0.38, 6)), walnutMat);
  clockApron.rotation.z = Math.PI;
  clockApron.scale.set(1.2, 1.0, 0.25);
  clockApron.position.set(0, -0.92, -0.05);
  const clockPendulumGroup = new THREE.Group();
  clockPendulumGroup.position.set(0, -0.72, 0.02);
  const pendRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 8)), antiqueBrassMat);
  pendRod.position.y = -0.19;
  const pendBob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.088, 0.032, 20)), brassMat);
  pendBob.rotation.x = Math.PI * 0.5;
  pendBob.position.y = -0.38;
  clockPendulumGroup.add(pendRod, pendBob);

  const clockFaceTex = worldTex.clockFace();
  const clockDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: clockFaceTex,
    emissiveMap: clockFaceTex,
    emissive: new THREE.Color(0xfff1d0),
    emissiveIntensity: 0.14,
    roughness: 0.36,
    metalness: 0.08,
  }));
  const libraryClock = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.68, 36)), clockDialMat);
  libraryClock.position.set(0, 0, 0.02);
  const clockHandHGeo = tracker.geo(new THREE.BoxGeometry(0.038, 0.36, 0.024));
  clockHandHGeo.translate(0, 0.14, 0);
  const clockHandH = new THREE.Mesh(clockHandHGeo, walnutMat);
  clockHandH.position.set(0, 0, 0.052);
  clockHandH.rotation.z = 0.72; // 初始指向 10 点 10 分优雅黄金夹角，100% 让出 XII
  const clockHandMGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.5, 0.024));
  clockHandMGeo.translate(0, 0.21, 0);
  const clockHandM = new THREE.Mesh(clockHandMGeo, walnutMat);
  clockHandM.position.set(0, 0, 0.062);
  clockHandM.rotation.z = -0.78;
  const clockPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.046, 12, 12)), brassMat);
  clockPin.position.set(0, 0, 0.076);
  clockGroup.add(
    clockCaseBack, clockCarvedRim, clockRimOuter, clockRimInner,
    clockCrestBack, clockFinial, clockApron, clockPendulumGroup,
    libraryClock, clockHandH, clockHandM, clockPin
  );

  // 1.4 二楼雕花深橡木回廊（y = 4.60：廊板、精致木栏杆、立柱、底部承托牛腿与 6 盏黄铜雕花双臂烛台壁灯）
  const galleryGroup = new THREE.Group();
  root.add(galleryGroup);

  // 主回廊平台（在两扇花窗处缩窄为优雅通透的观景栈桥，前沿平滑对齐护栏 z=-3.56）
  const deckSegments = [
    { x: -11.65, w: 9.7, d: 1.35, z: -4.18 },
    { x: -5.35, w: 2.9, d: 0.78, z: -3.92 }, // 花窗前纤细通透栈桥，紧贴护栏零悬空缝
    { x: 0.0, w: 7.8, d: 1.35, z: -4.18 },
    { x: 5.35, w: 2.9, d: 0.78, z: -3.92 },  // 花窗前纤细通透栈桥，紧贴护栏零悬空缝
    { x: 11.65, w: 9.7, d: 1.35, z: -4.18 },
  ];
  deckSegments.forEach((seg) => {
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(seg.w, 0.24, seg.d)), darkOakMat);
    deck.position.set(seg.x, 4.6, seg.z);
    deck.castShadow = true;
    deck.receiveShadow = true;
    galleryGroup.add(deck);

    // 金色前沿装饰嵌条
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(seg.w, 0.045, 0.06)), antiqueBrassMat);
    trim.position.set(seg.x, 4.68, seg.z + seg.d * 0.5 + 0.01);
    galleryGroup.add(trim);
  });

  // 回廊顶部木扶手与中腰线（高粗糙度哑光手擦胡桃木，彻底杜绝左/右木栏杆被吊灯打出死白高光点）
  const galleryRailMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x351f13,
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...safePbr('walnut', 6.0, 1.2, 0.56),
    roughness: 0.78,
    metalness: 0.02,
  }));
  const galleryBalusterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x52331f,
    ...safePbr('walnut', 2.0, 2.0, 0.52),
    roughness: 0.76,
    metalness: 0.02,
  }));
  const galleryFinialMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb28a40,
    roughness: 0.52,
    metalness: 0.64,
  }));
  const railZ = -3.56;
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.2, 0.11, 0.14)), galleryRailMat);
  topRail.position.set(0, 5.62, railZ);
  const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.2, 0.08, 0.11)), galleryRailMat);
  botRail.position.set(0, 4.78, railZ);
  galleryGroup.add(topRail, botRail);

  // 密集车旋细木栏杆柱（InstancedMesh 高性能精制）
  const balusterCount = 84;
  const balGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.034, 0.84, 8));
  const balInst = new THREE.InstancedMesh(balGeo, galleryBalusterMat, balusterCount);
  const tmpObj = new THREE.Object3D();
  for (let i = 0; i < balusterCount; i++) {
    const bx = -16.2 + (i / (balusterCount - 1)) * 32.4;
    tmpObj.position.set(bx, 5.2, railZ);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    balInst.setMatrixAt(i, tmpObj.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  galleryGroup.add(balInst);

  // 回廊栏杆角柱（带哑光古铜球顶）与底部雕花承托牛腿
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.56, 0.72));
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.16, 1.02, 0.16));
  const finialGeo = tracker.geo(new THREE.SphereGeometry(0.082, 12, 10));
  pilasterXs.forEach((px) => {
    const post = new THREE.Mesh(postGeo, galleryRailMat);
    post.position.set(px, 5.2, railZ);
    const fin = new THREE.Mesh(finialGeo, galleryFinialMat);
    fin.position.set(px, 5.76, railZ);
    galleryGroup.add(post, fin);

    // 底部承托牛腿
    const corbel = new THREE.Mesh(corbelGeo, darkOakMat);
    corbel.position.set(px, 4.24, -4.25);
    corbel.rotation.x = 0.26;
    galleryGroup.add(corbel);
  });

  // 6 盏二楼回廊黄铜雕花双臂烛台壁灯（雕花纹章背板 + 双弯臂 + 半透琥珀磨砂灯罩 + LatheGeometry 双层水滴柔焰）
  const sconceGlowMats = [];
  const sconceHaloMats = [];
  const sconceFlames = [];
  const sconceXs = [-13.15, -9.95, -0.82, 0.82, 9.95, 13.15];

  const sconcePlateShape = new THREE.Shape();
  sconcePlateShape.moveTo(0, 0.24);
  sconcePlateShape.quadraticCurveTo(0.11, 0.18, 0.095, 0.04);
  sconcePlateShape.quadraticCurveTo(0.08, -0.14, 0, -0.24);
  sconcePlateShape.quadraticCurveTo(-0.08, -0.14, -0.095, 0.04);
  sconcePlateShape.quadraticCurveTo(-0.11, 0.18, 0, 0.24);
  sconcePlateShape.closePath();
  const sconcePlateGeo = tracker.geo(new THREE.ExtrudeGeometry(sconcePlateShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const sconceArmGeos = [-1, 1].map((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, 0.03),
      new THREE.Vector3(side * 0.08, -0.12, 0.12),
      new THREE.Vector3(side * 0.16, -0.08, 0.2),
      new THREE.Vector3(side * 0.18, 0.04, 0.22),
    ]);
    return tracker.geo(new THREE.TubeGeometry(curve, 14, 0.014, 7, false));
  });
  const sconceCupGeo = makeSafeLathe([
    [0.018, 0], [0.056, 0.015], [0.064, 0.034], [0.032, 0.044],
  ], 14);
  const sconceShadeGeo = makeSafeLathe([
    [0.038, 0.0], [0.058, 0.045], [0.072, 0.11], [0.082, 0.175], [0.078, 0.185],
  ], 16);
  const sconceCandleGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.02, 0.11, 8));
  // LatheGeometry 柔和渐变水滴双层烛焰（彻底替换尖锐硬边圆锥火焰）
  const sconceFlameInnerGeo = makeSafeLathe([
    [0.002, 0.0], [0.011, 0.010], [0.013, 0.024], [0.007, 0.044], [0.002, 0.058],
  ], 12);
  const sconceFlameOuterGeo = makeSafeLathe([
    [0.002, -0.004], [0.018, 0.012], [0.021, 0.030], [0.012, 0.056], [0.002, 0.076],
  ], 12);
  const sconceWaxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf0d4, roughness: 0.68 }));
  const sconceFlameInnerMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf8e }));
  const sconceFlameOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xea7e24,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));

  sconceXs.forEach((sx) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 6.46, -4.55);

    const plate = new THREE.Mesh(sconcePlateGeo, antiqueBrassMat);
    const boss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 10, 10)), brassMat);
    boss.position.set(0, 0.0, 0.045);
    sg.add(plate, boss);

    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe29d48,
      emissive: new THREE.Color(0xc2650c),
      emissiveIntensity: 0.30,
      roughness: 0.46,
      metalness: 0.03,
      transparent: true,
      opacity: 0.76,
      side: THREE.DoubleSide,
    }));
    sconceGlowMats.push(shadeMat);

    [-1, 1].forEach((side, idx) => {
      const arm = new THREE.Mesh(sconceArmGeos[idx], brassMat);
      const cup = new THREE.Mesh(sconceCupGeo, brassMat);
      cup.position.set(side * 0.18, 0.035, 0.22);
      const candle = new THREE.Mesh(sconceCandleGeo, sconceWaxMat);
      candle.position.set(side * 0.18, 0.11, 0.22);
      const flameGroup = new THREE.Group();
      flameGroup.position.set(side * 0.18, 0.165, 0.22);
      const flIn = new THREE.Mesh(sconceFlameInnerGeo, sconceFlameInnerMat);
      const flOut = new THREE.Mesh(sconceFlameOuterGeo, sconceFlameOuterMat);
      flameGroup.add(flOut, flIn);
      const shade = new THREE.Mesh(sconceShadeGeo, shadeMat);
      shade.position.set(side * 0.18, 0.068, 0.22);
      sg.add(arm, cup, candle, flameGroup, shade);
      sconceFlames.push(flameGroup);
    });

    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xeaa24e,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    sconceHaloMats.push(spMat);
    const halo = new THREE.Sprite(spMat);
    halo.position.set(0, 0.14, 0.26);
    halo.scale.set(0.76, 0.60, 1);
    sg.add(halo);

    galleryGroup.add(sg);
  });

  // 1.5 高耸天花木雕藻井横梁（胡桃木藻井格 + 哥特弧形大木拱肋 + 垂柱吊坠）+ 天顶星环穹眼
  const ceilingMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 8, 4, 0.72),
    color: 0x24160e,
    roughness: 0.78,
  }));
  const ceiling = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36.0, 14.5)), ceilingMat);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(0, 10.12, 0.8);
  root.add(ceiling);

  // 8 道跨厅巨型胡桃木承重主横梁 + 哥特弧形大木拱托（严格对齐实体壁柱坐标，100% 避开彩窗 ±5.35 与大挂钟 x=0！）
  const beamXs = [-13.15, -9.95, -6.78, -3.9, 3.9, 6.78, 9.95, 13.15];
  const mainBeamGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.52, 14.0));
  const mainBeamCapGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.1, 14.0));
  const mainBeamGoldGeo = tracker.geo(new THREE.BoxGeometry(0.5, 0.042, 14.0));
  const pendantFinialGeo = makeSafeLathe([
    [0.014, -0.44], [0.068, -0.34], [0.045, -0.24], [0.115, -0.14], [0.095, -0.04], [0.13, 0.0],
  ], 12);
  const spandrelRingGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.042, 8, 18));

  // 弧形哥特木雕大拱肋曲线（自后墙壁柱优雅拱向主梁底面，绝不穿窗、绝不挡钟）
  const archBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.65, -4.84),
    new THREE.Vector3(0, 8.65, -4.42),
    new THREE.Vector3(0, 9.25, -3.5),
    new THREE.Vector3(0, 9.48, -2.05),
  ]);
  const archBraceGeo = tracker.geo(new THREE.TubeGeometry(archBraceCurve, 18, 0.13, 8, false));
  const archBraceGoldGeo = tracker.geo(new THREE.TubeGeometry(archBraceCurve, 16, 0.032, 6, false));

  beamXs.forEach((bx) => {
    const beam = new THREE.Mesh(mainBeamGeo, walnutMat);
    beam.position.set(bx, 9.72, 0.4);
    const beamCap = new THREE.Mesh(mainBeamCapGeo, darkOakMat);
    beamCap.position.set(bx, 9.44, 0.4);
    const beamGold = new THREE.Mesh(mainBeamGoldGeo, antiqueBrassMat);
    beamGold.position.set(bx, 9.38, 0.4);
    // 哥特弧形大木拱托与拱肩镂空木雕圆环
    const braceArch = new THREE.Mesh(archBraceGeo, walnutMat);
    braceArch.position.x = bx;
    const braceGold = new THREE.Mesh(archBraceGoldGeo, antiqueBrassMat);
    braceGold.position.set(bx, -0.11, 0.05);
    const spandrelRing = new THREE.Mesh(spandrelRingGeo, warmOakMat);
    spandrelRing.rotation.y = Math.PI * 0.5;
    spandrelRing.position.set(bx, 9.06, -4.38);
    // 梁底悬垂车花胡桃木鎏金吊柱（Pendant Finials）与锻铁包箍
    [-3.1, 1.4].forEach((pz) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.58, 0.22)), antiqueBrassMat);
      band.position.set(bx, 9.7, pz);
      const pend = new THREE.Mesh(pendantFinialGeo, warmOakMat);
      pend.position.set(bx, 9.38, pz);
      const pendTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), brassMat);
      pendTip.position.set(bx, 8.92, pz);
      root.add(band, pend, pendTip);
    });
    root.add(beam, beamCap, beamGold, braceArch, braceGold, spandrelRing);
  });

  // 4 道纵向木雕藻井次梁，与 8 道横向主梁交织成规整深凹藻井网格
  const cofferZs = [-4.6, -1.65, 1.45, 4.55];
  cofferZs.forEach((cz) => {
    const purlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.38, 0.42)), walnutMat);
    purlin.position.set(0, 9.8, cz);
    const purlinGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.04, 0.46)), antiqueBrassMat);
    purlinGold.position.set(0, 9.6, cz);
    root.add(purlin, purlinGold);
  });

  // 藻井天花格内嵌双阶木雕凹框与中心八瓣鎏金玫瑰花结（避开中央 x=0, z=-2.85 的穹眼星环）
  const cofferRosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 8));
  const cofferBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  for (let ix = 0; ix < beamXs.length - 1; ix++) {
    const cx = (beamXs[ix] + beamXs[ix + 1]) * 0.5;
    const cw = beamXs[ix + 1] - beamXs[ix] - 0.72;
    if (cw < 0.85) continue;
    for (let iz = 0; iz < cofferZs.length - 1; iz++) {
      const cz = (cofferZs[iz] + cofferZs[iz + 1]) * 0.5;
      const cd = cofferZs[iz + 1] - cofferZs[iz] - 0.72;
      if (Math.abs(cx) < 2.6 && Math.abs(cz - (-3.125)) < 1.2) continue; // 留空中央藻井格给八角星穹天窗
      const stepFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cw, 0.14, cd)), darkOakMat);
      stepFrame.position.set(cx, 10.02, cz);
      const innerGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cw - 0.42, 0.04, cd - 0.42)), antiqueBrassMat);
      innerGold.position.set(cx, 9.94, cz);
      const innerRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cw - 0.58, 0.06, cd - 0.58)), walnutMat);
      innerRecess.position.set(cx, 9.95, cz);
      const rosette = new THREE.Mesh(cofferRosetteGeo, warmOakMat);
      rosette.position.set(cx, 9.91, cz);
      const boss = new THREE.Mesh(cofferBossGeo, brassMat);
      boss.scale.set(1, 0.55, 1);
      boss.position.set(cx, 9.85, cz);
      root.add(stepFrame, innerGold, innerRecess, rosette, boss);
    }
  }

  // 中央藻井格内嵌八角星穹天窗与承光金环（精准居中 z = -3.125、半径 1.04，完全避开 cz=-4.6/-1.65 纵梁！）
  const oculusZ = -3.125;
  const oculusFrescoTex = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = makeCanvas(sz, sz);
    const g = c.getContext('2d');
    if (!g) return null;
    const grd = g.createRadialGradient(sz * 0.5, sz * 0.5, 10, sz * 0.5, sz * 0.5, sz * 0.5);
    grd.addColorStop(0.0, '#173672');
    grd.addColorStop(0.58, '#0c1d45');
    grd.addColorStop(1.0, '#071128');
    g.fillStyle = grd;
    g.fillRect(0, 0, sz, sz);
    // 八芒金星穹罗盘与细腻星辰
    const cx = sz * 0.5, cy = sz * 0.5;
    g.strokeStyle = 'rgba(229, 193, 107, 0.55)';
    g.lineWidth = 2.0;
    g.beginPath(); g.arc(cx, cy, 98, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 62, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
      g.lineTo(cx + Math.cos(a) * 96, cy + Math.sin(a) * 96);
      g.stroke();
    }
    g.fillStyle = '#e0f2fe';
    for (let s = 0; s < 36; s++) {
      const ang = s * 2.39996;
      const rad = 16 + ((s * 17) % 88);
      g.beginPath();
      g.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, (s % 3 === 0) ? 2.4 : 1.3, 0, Math.PI * 2);
      g.fill();
    }
    return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
  })();
  // 八角胡桃木藻井窗框（内嵌于 y=9.96..10.08，绝不突兀下垂或被横梁切割）
  const oculusOctFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.11, 0.075, 8, 8)), walnutMat);
  oculusOctFrame.rotation.x = Math.PI * 0.5;
  oculusOctFrame.rotation.z = Math.PI / 8;
  oculusOctFrame.position.set(0, 9.97, oculusZ);
  const oculusRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.02, 0.048, 10, 32)), antiqueBrassMat);
  oculusRim.rotation.x = Math.PI * 0.5;
  oculusRim.position.set(0, 9.94, oculusZ);
  // 实体不透明深邃星穹顶画（彻底隔绝上方天花板木纹透底！）
  const oculusFrescoMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(oculusFrescoTex ? { map: oculusFrescoTex, emissiveMap: oculusFrescoTex } : {}),
    emissive: new THREE.Color(0x28549c),
    emissiveIntensity: 0.32,
    roughness: 0.55,
    metalness: 0.12,
  }));
  const oculusFresco = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.04, 28)), oculusFrescoMat);
  oculusFresco.rotation.x = Math.PI * 0.5;
  oculusFresco.position.set(0, 10.03, oculusZ);
  // 仅共鸣爆发时亮起的冰蓝承光叠层
  const oculusGlassMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.05,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const oculusDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.98, 28)), oculusGlassMat);
  oculusDisc.rotation.x = Math.PI * 0.5;
  oculusDisc.position.set(0, 9.96, oculusZ);
  root.add(oculusOctFrame, oculusRim, oculusFresco, oculusDisc);

  // 2 盏华丽大型水晶烛台吊灯（微前移至 z=-1.28 避免直烤二层栏杆，防死白精细多棱面冰蓝折射底坠 + 柔光控制）
  const buildSculptedChandelierDropGeo = (radius = 0.115, topH = 0.15, botH = 0.25, girdleH = 0.044) => {
    const sides = 16;
    const upperRing = [];
    const midRing = [];
    const lowerRing = [];
    const hg = girdleH * 0.5;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const rMod = radius * (i % 2 === 0 ? 1.035 : 0.965);
      upperRing.push([Math.cos(a) * rMod * 0.86, hg + topH * 0.28, Math.sin(a) * rMod * 0.86]);
      midRing.push([Math.cos(a) * rMod, 0, Math.sin(a) * rMod]);
      lowerRing.push([Math.cos(a) * rMod * 0.82, -hg - botH * 0.24, Math.sin(a) * rMod * 0.82]);
    }
    const topApex = [0, hg + topH, 0];
    const botApex = [0, -hg - botH, 0];
    const pos = [];
    const pushTri = (a, b, c) => {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };
    for (let i = 0; i < sides; i++) {
      const ni = (i + 1) % sides;
      pushTri(upperRing[i], upperRing[ni], topApex);
      pushTri(midRing[i], midRing[ni], upperRing[ni]);
      pushTri(midRing[i], upperRing[ni], upperRing[i]);
      pushTri(lowerRing[i], lowerRing[ni], midRing[ni]);
      pushTri(lowerRing[i], midRing[ni], midRing[i]);
      pushTri(lowerRing[ni], lowerRing[i], botApex);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.computeVertexNormals();
    return tracker.geo(geo);
  };
  const chandelierDropGeo = buildSculptedChandelierDropGeo(0.115, 0.145, 0.255, 0.042);
  const chandelierDropMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDeepCol: { value: new THREE.Color(0x164498) },
      uMidCol: { value: new THREE.Color(0x3a94dc) },
      uRimCol: { value: new THREE.Color(0xbce8ff) },
      uWarmCol: { value: new THREE.Color(0xf2cf8a) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepCol;
      uniform vec3 uMidCol;
      uniform vec3 uRimCol;
      uniform vec3 uWarmCol;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vec3 N = normalize(vNormalV);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewPos);
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.15);
        float hGrad = clamp((vLocalPos.y + 0.28) / 0.45, 0.0, 1.0);
        float facetBand = 0.5 + 0.5 * sin(atan(N.z, N.x) * 8.0 + vLocalPos.y * 16.0 + uTime * 0.4);
        // 中心澄澈深冰蓝，棱脊柔和冰青折射渐变，绝无过曝死白核
        vec3 col = mix(uDeepCol, uMidCol, clamp(hGrad * 0.65 + facetBand * 0.28, 0.0, 1.0));
        col = mix(col, uRimCol, clamp(fresnel * 0.72, 0.0, 0.76));
        vec3 Hwarm = normalize(normalize(vec3(0.38, 0.58, 0.72)) + V);
        float spec = pow(max(dot(N, Hwarm), 0.0), 36.0) * 0.42;
        col += uWarmCol * spec;
        col = min(col, vec3(0.84, 0.93, 0.99));
        float alpha = clamp(0.46 + fresnel * 0.42 + spec * 0.25, 0.36, 0.88);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  const chandelierDropCupGeo = makeSafeLathe([
    [0.002, 0.0], [0.064, 0.012], [0.052, 0.036], [0.082, 0.056], [0.032, 0.082], [0.002, 0.088],
  ], 16);
  const chandelierDropCollarGeo = tracker.geo(new THREE.TorusGeometry(0.118, 0.009, 8, 28));
  chandelierDropCollarGeo.rotateX(Math.PI * 0.5);

  const chandelierLights = [];
  const refineChandelierCrystals = (ch) => {
    if (!ch || !ch.group) return;
    // 调柔主吊灯内置冰晶 ShaderMaterial（真正命中 ShaderMaterial，彻底防死白！）
    if (ch.crystalMat && ch.crystalMat.uniforms) {
      if (ch.crystalMat.uniforms.uCoreColor) ch.crystalMat.uniforms.uCoreColor.value.setHex(0x1b52b4);
      if (ch.crystalMat.uniforms.uVioletTint) ch.crystalMat.uniforms.uVioletTint.value.setHex(0x5264be);
      if (ch.crystalMat.uniforms.uRimColor) ch.crystalMat.uniforms.uRimColor.value.setHex(0x9bd6f6);
      if (ch.crystalMat.uniforms.uWarmGlint) ch.crystalMat.uniforms.uWarmGlint.value.setHex(0xdcb064);
      if (ch.crystalMat.uniforms.uOpacity) ch.crystalMat.uniforms.uOpacity.value = 0.72;
    }
    const tmpM = new THREE.Matrix4();
    const tmpP = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();
    const tmpS = new THREE.Vector3();
    ch.group.traverse((obj) => {
      if (obj.isPointLight) {
        obj.color.setHex(0xffc770);
        obj.distance = 16.0;
        obj.decay = 1.7;
        obj.position.y = -0.45;
        chandelierLights.push(obj);
      }
      // 隐藏原粗大 8 棱底坠实例（y ≈ -0.74），改以 16 棱精细切割冰晶底坠替换
      if (obj.isInstancedMesh && obj.material === ch.crystalMat && obj.count > 0) {
        for (let idx = 0; idx < obj.count; idx++) {
          obj.getMatrixAt(idx, tmpM);
          tmpM.decompose(tmpP, tmpQ, tmpS);
          if (tmpP.y < -0.62 && Math.hypot(tmpP.x, tmpP.z) < 0.08) {
            tmpS.set(0.0001, 0.0001, 0.0001);
            tmpM.compose(tmpP, tmpQ, tmpS);
            obj.setMatrixAt(idx, tmpM);
          }
        }
        obj.instanceMatrix.needsUpdate = true;
      }
      if (!obj.material) return;
      if (obj.material.isMeshBasicMaterial) {
        if (obj.material.blending === THREE.AdditiveBlending) {
          obj.material.color.setHex(0xeb9234);
          obj.material.opacity = 0.28;
          obj.material.needsUpdate = true;
        } else {
          obj.material.toneMapped = true;
          obj.material.color.setHex(0xffe4a0);
          obj.material.needsUpdate = true;
        }
      }
    });
    // 装配主吊灯底部 16 棱面精细切割冰蓝棱锥挂坠 + 黄铜雕花爪托与腰环
    const dropGroup = new THREE.Group();
    dropGroup.position.set(0, -0.74, 0);
    const dropCup = new THREE.Mesh(chandelierDropCupGeo, antiqueBrassMat);
    dropCup.position.y = 0.14;
    const dropPrism = new THREE.Mesh(chandelierDropGeo, chandelierDropMat);
    dropPrism.renderOrder = 3;
    const dropCollar = new THREE.Mesh(chandelierDropCollarGeo, brassMat);
    dropCollar.position.y = 0.015;
    dropGroup.add(dropCup, dropPrism, dropCollar);
    ch.group.add(dropGroup);
  };
  const chanL = H.createChandelier(tracker, { radius: 1.08, candles: 8, withLight: true });
  chanL.group.position.set(-7.38, 6.08, -1.28);
  refineChandelierCrystals(chanL);
  const chanR = H.createChandelier(tracker, { radius: 1.08, candles: 8, withLight: true });
  chanR.group.position.set(7.38, 6.08, -1.28);
  refineChandelierCrystals(chanR);
  root.add(chanL.group, chanR.group);

  // 1.6 两扇单层完整哥特尖拱彩绘主窗（y = 1.56..8.77）+ 落地垂褶皇家蓝丝绒长帘
  //     严格遵循维斯特利亚家族私堂彩窗规范：绑定 stained_lancet_family_chapel（霜雪银百合+冰晶剑+公爵星冠蓝紫银彩窗），
  //     以饱和深蓝紫釉色与克制自发光（color 0xcbdaf2, emissive 0x9ab8f5, emissiveIntensity 0.34, opacity 0.84, 零物理透射）
  //     保留宝石质感与微透黄昏背光，彻底杜绝 #FFFFFF 高光烧白！
  const familyChapelGlassTex =
    (typeof worldTex?.stainedGlass === 'function' ? worldTex.stainedGlass('family_chapel') : null) ||
    (typeof worldTex?.artTexture === 'function' ? worldTex.artTexture('stained_lancet_family_chapel') : null);
  const winL = H.createGothicWindow(tracker, {
    width: 2.4,
    height: 6.2,
    theme: 'family_chapel',
    shaft: true,
    shaftAngleX: -0.42,
    shaftAngleZ: 0.12,
    frameColor: 0xd9d2c5,
  });
  winL.group.position.set(-5.35, 4.66, -5.22);
  root.add(winL.group);

  const winR = H.createGothicWindow(tracker, {
    width: 2.4,
    height: 6.2,
    theme: 'family_chapel',
    shaft: true,
    shaftAngleX: -0.42,
    shaftAngleZ: -0.12,
    frameColor: 0xd9d2c5,
  });
  winR.group.position.set(5.35, 4.66, -5.22);
  root.add(winR.group);

  // 校准家族私堂彩窗 PBR 通道（0.76–0.92 宝石蓝紫霜银通透发光）、#1E2538 立体铅条窗肋与柔和零硬边斜射光束
  const leadCameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    emissive: new THREE.Color(0x0c111d),
    emissiveIntensity: 0.08,
    roughness: 0.42,
    metalness: 0.68,
  }));
  const addGothicLeadwork = (winHandle) => {
    if (!winHandle || !winHandle.group) return;
    const lg = new THREE.Group();
    lg.name = 'study_stained_glass_lead_cames';
    const wHalf = 1.20;
    const botY = -3.10;
    const sprY = 2.24;
    const riseH = 1.87;
    const apexY = sprY + riseH;
    const zLead = -0.022;
    // 尖拱内缘 #1E2538 立体铅条压框（紧贴彩玻正前方零穿模）
    const archPts = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const omt = 1 - t;
      const px = omt * omt * (-wHalf) + 2 * omt * t * (-wHalf) + t * t * 0;
      const py = omt * omt * sprY + 2 * omt * t * (sprY + riseH * 0.62) + t * t * apexY;
      archPts.push(new THREE.Vector3(px, py, zLead));
    }
    for (let s = 1; s <= 12; s++) {
      const t = s / 12;
      const omt = 1 - t;
      const px = omt * omt * 0 + 2 * omt * t * wHalf + t * t * wHalf;
      const py = omt * omt * apexY + 2 * omt * t * (sprY + riseH * 0.62) + t * t * sprY;
      archPts.push(new THREE.Vector3(px, py, zLead));
    }
    const leadArchMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 28, 0.017, 6, false)),
      leadCameMat
    );
    leadArchMesh.renderOrder = 3;
    lg.add(leadArchMesh);
    // 左右分格铅条竖棂（对齐 family_chapel 彩窗 25%/75% 竖柱，完整避让中央银百合、冰晶剑与公爵星冠！）
    const vLen = sprY - botY + 0.56;
    const vBarGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, vLen, 6));
    [-0.58, 0.58].forEach((lx) => {
      const vb = new THREE.Mesh(vBarGeo, leadCameMat);
      vb.position.set(lx, botY + vLen * 0.5, zLead);
      vb.renderOrder = 3;
      lg.add(vb);
    });
    // 四道水平锻铁铅条横档（ferramenta）+ 起拱铅条横梁
    const hBarGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, wHalf * 2 - 0.03, 6));
    hBarGeo.rotateZ(Math.PI * 0.5);
    [-2.02, -0.86, 0.30, 1.44, sprY].forEach((hy, hi) => {
      const hb = new THREE.Mesh(hBarGeo, leadCameMat);
      if (hi === 4) hb.scale.set(1, 1.35, 1.35);
      hb.position.set(0, hy, zLead);
      hb.renderOrder = 3;
      lg.add(hb);
    });
    winHandle.group.add(lg);
  };
  const tameWindowGlare = (winHandle, sideSign) => {
    if (winHandle.glassMat) {
      if (familyChapelGlassTex) {
        const ud = familyChapelGlassTex.userData || {};
        winHandle.glassMat.map = familyChapelGlassTex;
        winHandle.glassMat.emissiveMap = ud.emissiveMap || familyChapelGlassTex;
        if (ud.normalMap) {
          winHandle.glassMat.normalMap = ud.normalMap;
          winHandle.glassMat.normalScale = new THREE.Vector2(0.62, 0.62);
        }
        if (ud.roughnessMap) {
          winHandle.glassMat.roughnessMap = ud.roughnessMap;
        }
      }
      winHandle.glassMat.color = new THREE.Color(0xf0f4ff);
      winHandle.glassMat.emissive = new THREE.Color(0xeaf0ff);
      winHandle.glassMat.emissiveIntensity = 0.82;
      winHandle.glassMat.transparent = true;
      winHandle.glassMat.opacity = 0.86;
      winHandle.glassMat.depthWrite = false;
      winHandle.glassMat.roughness = 0.22;
      winHandle.glassMat.metalness = 0.04;
      winHandle.glassMat.envMapIntensity = 0.45;
      winHandle.glassMat.needsUpdate = true;
    }
    if (winHandle.group) {
      winHandle.group.traverse((child) => {
        if (child && child.isMesh && child.material === winHandle.glassMat) {
          child.name = 'study_gothic_window_pane';
          child.renderOrder = 2;
        }
      });
    }
    addGothicLeadwork(winHandle);
    if (winHandle.shaft && winHandle.shaft.mesh) {
      const rz = sideSign * 0.12;
      winHandle.shaft.mesh.scale.set(0.81, 0.82, 0.81);
      winHandle.shaft.mesh.rotation.set(-0.42, 0, rz);
      winHandle.shaft.mesh.position.set(Math.sin(rz) * 5.15, -2.18, 2.37);
    }
    if (winHandle.shaft && winHandle.shaft.material && winHandle.shaft.material.uniforms) {
      winHandle.shaft.material.uniforms.uOpacity.value = 0.108;
      winHandle.shaft.material.uniforms.uReadability.value = 0.66;
      if (winHandle.shaft.material.uniforms.uStreakIntensity) {
        winHandle.shaft.material.uniforms.uStreakIntensity.value = 0.88;
      }
    }
  };
  tameWindowGlare(winL, 1);
  tameWindowGlare(winR, -1);

  // 1.6b 公爵府书房木地板与蓝金地毯上家族私堂霜雪百合彩玻焦散光斑（family_chapel，renderOrder=2 严密让位于角色四层靴影）
  const studyCaustics = [];
  if (typeof H.createStainedGlassCaustics === 'function') {
    [
      { x: -4.45, z: -0.25, skewX:  0.26 },
      { x:  4.45, z: -0.25, skewX: -0.26 },
    ].forEach((cs) => {
      const caustic = H.createStainedGlassCaustics(tracker, {
        palette: 'family_chapel',
        width: 4.2,
        length: 5.2,
        skewX: cs.skewX,
        opacity: 0.28,
        windowCount: 1,
        elevation: 0.019,
      });
      caustic.position.set(cs.x, 0, cs.z);
      caustic.traverse((obj) => {
        if (obj && obj.isMesh) obj.renderOrder = 2;
      });
      root.add(caustic);
      studyCaustics.push(caustic);
    });
  }

  // 构建窗洞内框重磅垂褶丝绒帘（顶部收口于二层回廊楼板底面 y=4.48 下方，底部轻拂窗台/飘窗软垫，严密退贴窗洞内框零穿柱零穿板！）
  function buildVelvetCurtainSide(sideSign) {
    const cg = new THREE.Group();
    const cH = 2.82;
    const cW = 0.42;
    const geo = tracker.geo(new THREE.PlaneGeometry(cW, cH, 14, 24));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x + cW * 0.5) / cW;
      const v = (cH * 0.5 - y) / cH; // 0 top (y=4.34) -> 1 sill (y=1.52)
      // 在下腰部 v ≈ 0.62 向窗外侧优雅束拢，严守窗洞石框 ±1.20m 净空内
      const cinch = Math.exp(-Math.pow((v - 0.62) * 4.8, 2.0));
      const sillSpread = Math.max(0, (v - 0.90) / 0.10);
      const narrowedX = x * (1.0 - cinch * 0.36 + sillSpread * 0.08) + sideSign * cinch * 0.065;
      const pleat = Math.sin(u * Math.PI * 5.0) * (0.032 - cinch * 0.012) + Math.cos(u * Math.PI * 9.0) * 0.009;
      const depthLift = cinch * 0.024 + v * 0.015;
      pos.setX(i, narrowedX);
      pos.setZ(i, pleat + depthLift);
    }
    geo.computeVertexNormals();
    const drapeMesh = new THREE.Mesh(geo, velvetCurtainDeepMat);
    drapeMesh.position.y = -cH * 0.5;
    drapeMesh.castShadow = true;

    // 窗帘内侧香槟金滚边垂条
    const hemTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, cH * 0.98, 0.024)), brassMat);
    hemTrim.position.set(-sideSign * (cW * 0.44), -cH * 0.49, 0.034);
    // 紧贴布面腰部收褶的椭圆鎏金编织束带环与垂坠流苏
    const tieY = -cH * 0.62;
    const tieLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.013, 8, 20)), brassMat);
    tieLoop.rotation.x = Math.PI * 0.5;
    tieLoop.scale.set(1.06, 0.44, 1.0);
    tieLoop.position.set(sideSign * 0.065, tieY, 0.036);
    const tasselCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6)), brassMat);
    tasselCord.position.set(sideSign * 0.015, tieY - 0.085, 0.072);
    const tasselCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.11, 8)), brassMat);
    tasselCone.position.set(sideSign * 0.015, tieY - 0.19, 0.072);
    cg.add(drapeMesh, hemTrim, tieLoop, tasselCord, tasselCone);
    return cg;
  }

  const rodFinialGeo = makeSafeLathe([
    [0.026, 0.0], [0.072, 0.045], [0.055, 0.095], [0.078, 0.15], [0.016, 0.24],
  ], 12);
  const winCurtainRingGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.007, 6, 12));

  // 为左右两扇单层哥特彩窗装配贴墙窗顶檐口与二层楼板下方窗洞内框垂褶丝绒帘（零穿楼板、零穿壁柱、零离墙浮空！）
  [-5.35, 5.35].forEach((wx) => {
    const winAcc = new THREE.Group();
    winAcc.position.set(wx, 0, -5.2);

    // 尖拱顶点之上（y = 9.28）的贴墙胡桃木鎏金檐口，宽度收至 2.30m 避开两侧壁柱柱头、后端抵紧 z=-5.55 后墙
    const headerCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.30, 0.22, 0.40)), walnutMat);
    headerCornice.position.set(0, 9.28, -0.15);
    const headerGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.048, 0.42)), antiqueBrassMat);
    headerGold.position.set(0, 9.15, -0.14);
    winAcc.add(headerCornice, headerGold);

    // 二层回廊楼板（y=4.48..4.72）下方收口（y=4.34），退贴窗洞石内框（世界 z=-5.19，含直插后墙 z=-5.55 的深延壁托架）
    const rodY = 4.34;
    const rodZ = 0.01;
    [-1, 1].forEach((side) => {
      const shortRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 10)), brassMat);
      shortRod.rotation.z = Math.PI * 0.5;
      shortRod.position.set(side * 0.95, rodY, rodZ);
      const fin = new THREE.Mesh(rodFinialGeo, brassMat);
      fin.rotation.z = side * Math.PI * 0.5;
      fin.scale.set(0.56, 0.38, 0.56);
      fin.position.set(side * 0.71, rodY, rodZ);
      // 外端黄铜法兰底座紧贴窗洞石侧壁（|localX|=1.20）
      const med = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.036, 14)), antiqueBrassMat);
      med.rotation.z = Math.PI * 0.5;
      med.position.set(side * 1.19, rodY, rodZ);
      // 深延后插黄铜壁托支架：自挂杆（z=-5.19）直锚至后墙实面（z=-5.55），彻底消除浮空
      const wallBracket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.36, 8)), antiqueBrassMat);
      wallBracket.rotation.x = Math.PI * 0.5;
      wallBracket.position.set(side * 1.12, rodY, rodZ - 0.18);
      const wallBasePlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.026, 12)), brassMat);
      wallBasePlate.rotation.x = Math.PI * 0.5;
      wallBasePlate.position.set(side * 1.12, rodY, -0.34);
      winAcc.add(shortRod, fin, med, wallBracket, wallBasePlate);

      for (let ri = 0; ri < 3; ri++) {
        const ring = new THREE.Mesh(winCurtainRingGeo, brassMat);
        ring.rotation.y = Math.PI * 0.5;
        ring.position.set(side * (0.80 + ri * 0.16), rodY - 0.012, rodZ);
        winAcc.add(ring);
      }

      const curt = buildVelvetCurtainSide(side);
      curt.position.set(side * 0.96, rodY, rodZ);
      winAcc.add(curt);
    });

    root.add(winAcc);

    // 花窗下方雕花矮书柜与皇家蓝丝绒飘窗软垫（宽度精收至 2.34m，左右两侧完整让出落地长帘垂落空间）
    const lowCab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 1.32, 0.72)), darkOakMat);
    lowCab.position.set(wx, 0.66, -5.04);
    const lowCabGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.96, 0.04)), antiqueBrassMat);
    lowCabGold.position.set(wx, 0.66, -4.67);
    const lowCabInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.02, 0.84, 0.05)), walnutMat);
    lowCabInset.position.set(wx, 0.66, -4.66);
    const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.16, 0.64)), velvetBlueMat);
    cushion.position.set(wx, 1.39, -5.0);
    root.add(lowCab, lowCabGold, lowCabInset, cushion);
  });

  /* ==========================================================================
   * 阶段 1.7：三大实体出口建筑（严格对应 world-map-registry.js connections）
   * ========================================================================== */

  // 出口 A [left -> hallway]：高大胡桃木雕花双开大门 + 黄铜门环与纹章门楣
  const doorGroup = new THREE.Group();
  doorGroup.position.set(-16.95, 0, 0.4);
  doorGroup.rotation.y = Math.PI * 0.5;
  root.add(doorGroup);

  const doorFrameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.35, 0.44, 0.48)), walnutMat);
  doorFrameTop.position.set(0, 4.95, 0);
  const doorFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 5.0, 0.42)), walnutMat);
  doorFrameL.position.set(-1.52, 2.5, 0);
  const doorFrameR = doorFrameL.clone();
  doorFrameR.position.x = 1.52;
  const doorStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.12, 0.85)), porcelainMat);
  doorStep.position.set(0, 0.06, 0.25);
  doorGroup.add(doorFrameTop, doorFrameL, doorFrameR, doorStep);

  // 双开门扇 + 凹凸雕花框 + 黄铜门环
  [-0.66, 0.66].forEach((dx) => {
    const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 4.72, 0.16)), darkOakMat);
    leaf.position.set(dx, 2.38, -0.04);
    doorGroup.add(leaf);

    [1.25, 3.35].forEach((py) => {
      const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 1.48, 0.06)), warmOakMat);
      panel.position.set(dx, py, 0.06);
      const goldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 1.54, 0.03)), antiqueBrassMat);
      goldEdge.position.set(dx, py, 0.045);
      doorGroup.add(panel, goldEdge);
    });

    const ringX = dx < 0 ? -0.18 : 0.18;
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12)), brassMat);
    plate.rotation.x = Math.PI * 0.5;
    plate.position.set(ringX, 2.1, 0.08);
    const knocker = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 8, 18)), brassMat);
    knocker.position.set(ringX, 1.98, 0.12);
    doorGroup.add(plate, knocker);
  });

  // 门楣山形饰
  const pediment = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.9, 0.95, 4)), walnutMat);
  pediment.rotation.y = Math.PI * 0.25;
  pediment.scale.set(1.2, 1.0, 0.22);
  pediment.position.set(0, 5.56, 0.04);
  doorGroup.add(pediment);

  // 西侧大门保留温暖微光晕精灵（削减冗余 PointLight，全场景严格控灯 <= 7 盏）
  const doorLampHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc672,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const doorLampHalo = new THREE.Sprite(doorLampHaloMat);
  doorLampHalo.position.set(0, 4.1, 0.55);
  doorLampHalo.scale.set(2.2, 1.6, 1);
  doorGroup.add(doorLampHalo);

  // 出口 B [center -> ice_palace_mind]：深胡桃木镶暖金与深皇家蓝大理石嵌心「霜纹古籍阅览台」（高粗糙度哑光胡桃木座去塑料高光）
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(0, 0, -2.85);
  root.add(lecternGroup);

  const lecternWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x351e13,
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...safePbr('walnut', 3.4, 2.2, 0.68),
    roughness: 0.72,
    metalness: 0.03,
  }));
  const royalMarbleInlayMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x172c56,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...safePbr('marble', 1.6, 1.6, 0.34),
    roughness: 0.50,
    metalness: 0.06,
  }));

  // 高细分（52 段）雕花深胡桃木底座与凹槽古典立柱（校准高度匹配 1.65m 主角，温润哑光木座彻底告别塑料高光）
  const daisLatheGeo = makeSafeLathe([
    [0.90, 0.0], [0.90, 0.055], [0.85, 0.10], [0.81, 0.13], [0.81, 0.165],
    [0.70, 0.185], [0.68, 0.23], [0.44, 0.25], [0.36, 0.32], [0.31, 0.40],
    [0.255, 0.49], [0.24, 0.90], [0.295, 1.01], [0.38, 1.10], [0.42, 1.15], [0.36, 1.18], [0.002, 1.18],
  ], 52);
  const daisMesh = new THREE.Mesh(daisLatheGeo, lecternWalnutMat);
  daisMesh.castShadow = true;
  daisMesh.receiveShadow = true;
  lecternGroup.add(daisMesh);

  // 台阶顶面深皇家蓝大理石嵌心圆盘
  const royalInlayDeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.67, 0.69, 0.036, 52)), royalMarbleInlayMat);
  royalInlayDeck.position.y = 0.235;
  royalInlayDeck.receiveShadow = true;
  lecternGroup.add(royalInlayDeck);

  // 多阶圆台香槟金嵌环与立柱竖向凹槽浮雕肋
  const goldStepRing1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.83, 0.017, 10, 52)), antiqueBrassMat);
  goldStepRing1.rotation.x = Math.PI * 0.5;
  goldStepRing1.position.y = 0.152;
  const goldStepRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.685, 0.019, 10, 48)), brassMat);
  goldStepRing2.rotation.x = Math.PI * 0.5;
  goldStepRing2.position.y = 0.248;
  const pedWaistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.305, 0.019, 10, 40)), brassMat);
  pedWaistRing.rotation.x = Math.PI * 0.5;
  pedWaistRing.position.y = 0.42;
  const pedCapRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.405, 0.019, 10, 40)), brassMat);
  pedCapRing.rotation.x = Math.PI * 0.5;
  pedCapRing.position.y = 1.12;
  lecternGroup.add(goldStepRing1, goldStepRing2, pedWaistRing, pedCapRing);

  const daisFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.017, 0.44, 8));
  for (let f = 0; f < 12; f++) {
    const a = (f / 12) * Math.PI * 2;
    const fl = new THREE.Mesh(daisFluteGeo, galleryBalusterMat);
    fl.position.set(Math.cos(a) * 0.255, 0.70, Math.sin(a) * 0.255);
    lecternGroup.add(fl);
  }

  // 深皇家蓝大理石嵌心与倒角雕花胡桃木镶金斜置书案台面
  const pedDesk = new THREE.Group();
  pedDesk.position.set(0, 1.22, 0.04);
  pedDesk.rotation.x = 0.26;
  const pedTopShape = new THREE.Shape();
  pedTopShape.moveTo(-0.48, -0.32);
  pedTopShape.lineTo(0.48, -0.32);
  pedTopShape.quadraticCurveTo(0.52, -0.32, 0.52, -0.28);
  pedTopShape.lineTo(0.52, 0.28);
  pedTopShape.quadraticCurveTo(0.52, 0.32, 0.48, 0.32);
  pedTopShape.lineTo(-0.48, 0.32);
  pedTopShape.quadraticCurveTo(-0.52, 0.32, -0.52, 0.28);
  pedTopShape.lineTo(-0.52, -0.28);
  pedTopShape.quadraticCurveTo(-0.52, -0.32, -0.48, -0.32);
  const pedTopGeo = tracker.geo(new THREE.ExtrudeGeometry(pedTopShape, {
    depth: 0.064,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 10,
  }));
  pedTopGeo.rotateX(Math.PI * 0.5);
  pedTopGeo.translate(0, 0.032, 0);
  const pedTopBase = new THREE.Mesh(pedTopGeo, lecternWalnutMat);
  const pedTopBlueInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.028, 0.58)), royalMarbleInlayMat);
  pedTopBlueInlay.position.y = 0.044;
  const pedTopGoldBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.018, 0.62)), antiqueBrassMat);
  pedTopGoldBorder.position.y = 0.040;
  const pedTopLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.046, 0.030)), brassMat);
  pedTopLip.position.set(0, 0.066, 0.305);
  // 书案四角古铜梅花雕钉
  const pedBossGeo = tracker.geo(new THREE.SphereGeometry(0.018, 10, 8));
  [[-0.45, -0.27], [0.45, -0.27], [-0.45, 0.27], [0.45, 0.27]].forEach(([bx, bz]) => {
    const boss = new THREE.Mesh(pedBossGeo, brassMat);
    boss.scale.set(1.2, 0.45, 1.2);
    boss.position.set(bx, 0.052, bz);
    pedDesk.add(boss);
  });
  pedDesk.add(pedTopBase, pedTopGoldBorder, pedTopBlueInlay, pedTopLip);
  lecternGroup.add(pedDesk);

  // 摊开的魔导古籍（温润羊皮纸克制微辉 emissiveIntensity <= 0.14，绝不刺白糊脸）
  const grimoireGroup = new THREE.Group();
  grimoireGroup.position.set(0, 1.32, 0.06);
  grimoireGroup.rotation.x = 0.26;
  lecternGroup.add(grimoireGroup);

  const grimoireCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x163468,
    roughness: 0.42,
    metalness: 0.26,
  }));
  const grimoirePageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: grimoirePageTex,
    emissiveMap: grimoirePageTex,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.10,
    roughness: 0.66,
    side: THREE.DoubleSide,
  }));

  const coverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.026, 0.58)), grimoireCoverMat);
  coverL.position.set(-0.225, 0, 0);
  coverL.rotation.z = 0.1;
  const coverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.026, 0.58)), grimoireCoverMat);
  coverR.position.set(0.225, 0, 0);
  coverR.rotation.z = -0.1;

  // 书页底层厚实切口块 + 上层真实自然弧形翻页曲面
  const pageBlockL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.030, 0.53)), parchmentMat);
  pageBlockL.position.set(-0.21, 0.025, 0);
  pageBlockL.rotation.z = 0.1;
  const pageBlockR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.030, 0.53)), parchmentMat);
  pageBlockR.position.set(0.21, 0.025, 0);
  pageBlockR.rotation.z = -0.1;

  const buildCurvedPageGeo = (sideSign) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(0.40, 0.52, 14, 6));
    geo.rotateX(-Math.PI * 0.5);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const lz = p.getZ(i);
      const t = sideSign < 0 ? (0.20 - lx) / 0.40 : (lx + 0.20) / 0.40;
      const arch = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 0.04;
      const cornerLift = Math.pow(Math.max(0, t - 0.65) / 0.35, 2) * (0.012 + Math.max(0, lz) * 0.026);
      p.setY(i, 0.04 + arch + cornerLift - t * 0.016);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  };
  const pageL = new THREE.Mesh(buildCurvedPageGeo(-1), grimoirePageMat);
  pageL.position.set(-0.205, 0.012, 0);
  const pageR = new THREE.Mesh(buildCurvedPageGeo(1), grimoirePageMat);
  pageR.position.set(0.205, 0.012, 0);
  const spineGold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.59, 12)), brassMat);
  spineGold.rotation.x = Math.PI * 0.5;
  const bookmarkSilk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.005, 0.38)), velvetBlueMat);
  bookmarkSilk.position.set(0.045, 0.068, 0.19);
  bookmarkSilk.rotation.y = 0.14;
  grimoireGroup.add(coverL, coverR, pageBlockL, pageBlockR, pageL, pageR, spineGold, bookmarkSilk);

  // 紧贴阅览台底座两侧的精雕黄铜承托水晶底座簇（平时幽蓝澄澈克制柔和不爆白，交互共鸣时轻盈升腾）
  const frostFresnelMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uCoreColor: { value: new THREE.Color(0x1b4ca8) },
      uRimColor: { value: new THREE.Color(0x8cd4f8) },
      uBoost: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying float vH;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        vH = clamp(position.y * 1.4, 0.0, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCoreColor;
      uniform vec3 uRimColor;
      uniform float uBoost;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying float vH;
      void main() {
        float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndv, 2.35);
        vec3 col = mix(uCoreColor, uRimColor, clamp(fresnel * 0.68 + vH * 0.22, 0.0, 0.85));
        col *= (0.68 + uBoost * 0.42);
        col = min(col, vec3(0.82, 0.92, 0.98));
        float alpha = clamp(0.24 + fresnel * 0.36 + uBoost * 0.16, 0.0, 0.72);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  function buildPureFresnelIceCluster(scale = 0.34) {
    const cg = new THREE.Group();
    const shards = [
      [0.0, 0.0, 0.0, 0.13, 0.78, 0.0, 0.0],
      [-0.11, -0.01, 0.04, 0.088, 0.54, 0.12, 0.24],
      [0.11, -0.01, -0.04, 0.092, 0.58, -0.10, -0.22],
      [0.02, -0.02, 0.095, 0.072, 0.42, 0.22, 0.07],
      [-0.05, -0.02, -0.085, 0.072, 0.44, -0.20, 0.11],
    ];
    shards.forEach(([sx, sy, sz, rad, h, rx, rz]) => {
      const sg = new THREE.Group();
      sg.position.set(sx * scale, sy * scale, sz * scale);
      sg.rotation.set(rx, sx * 3.1, rz);
      const r = rad * scale;
      const hh = h * scale;
      // 六方天然双尖晶柱（柱身 + 倒角六棱锥顶，彻底取代低模尖圆锥！）
      const crystalPrismGeo = makeSafeLathe([
        [0.002, 0.0],
        [r * 0.72, hh * 0.08],
        [r * 1.0, hh * 0.24],
        [r * 0.94, hh * 0.68],
        [r * 0.56, hh * 0.86],
        [0.002, hh],
      ], 6);
      const prism = new THREE.Mesh(crystalPrismGeo, frostFresnelMat);
      sg.add(prism);
      cg.add(sg);
    });
    return cg;
  }

  const crystalCupGeo = makeSafeLathe([
    [0.002, 0.0], [0.125, 0.0], [0.115, 0.032], [0.076, 0.068], [0.108, 0.11], [0.092, 0.125], [0.002, 0.082],
  ], 16);
  const clawProngCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.082, 0.095, 0),
    new THREE.Vector3(0.112, 0.155, 0),
    new THREE.Vector3(0.084, 0.215, 0),
  ]);
  const clawProngGeo = tracker.geo(new THREE.TubeGeometry(clawProngCurve, 8, 0.009, 6, false));
  const lecternCrystals = [];
  const crystalAnchors = [
    { x: -0.59, y: 0.25, z: 0.11, tiltZ: 0.08, sc: 0.34, phase: 0.0 },
    { x:  0.59, y: 0.25, z: 0.11, tiltZ: -0.08, sc: 0.34, phase: 3.1 },
    { x: -0.50, y: 0.25, z: -0.32, tiltZ: 0.06, sc: 0.27, phase: 1.55 },
    { x:  0.50, y: 0.25, z: -0.32, tiltZ: -0.06, sc: 0.27, phase: 4.65 },
  ];
  crystalAnchors.forEach((ca) => {
    const cupGroup = new THREE.Group();
    cupGroup.position.set(ca.x, ca.y, ca.z);
    cupGroup.scale.setScalar(ca.sc / 0.34);
    const cup = new THREE.Mesh(crystalCupGeo, antiqueBrassMat);
    cupGroup.add(cup);
    // 4 枚精雕花丝铜爪环抱水晶晶簇
    for (let ci = 0; ci < 4; ci++) {
      const prong = new THREE.Mesh(clawProngGeo, brassMat);
      prong.rotation.y = (ci / 4) * Math.PI * 2 + Math.PI * 0.25;
      cupGroup.add(prong);
    }
    lecternGroup.add(cupGroup);

    const cg = buildPureFresnelIceCluster(ca.sc);
    cg.position.set(ca.x, ca.y + 0.065, ca.z);
    cg.rotation.z = ca.tiltZ;
    lecternGroup.add(cg);
    lecternCrystals.push({ obj: cg, baseX: ca.x, baseY: ca.y + 0.065, baseZ: ca.z, phase: ca.phase });
  });

  // 符文光环待机彻底隐藏（避免侧视变脏条），仅在点击共鸣爆发时华丽展开！
  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: holoRingTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const runeRing1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.86, 0.14, 36, 1, true)), runeRingMat);
  runeRing1.position.y = 2.28;
  runeRing1.visible = false;
  const runeRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.06, 0.015, 8, 40)), runeRingMat);
  runeRing2.rotation.x = Math.PI * 0.44;
  runeRing2.position.y = 2.32;
  runeRing2.visible = false;
  lecternGroup.add(runeRing1, runeRing2);

  const frostFloorMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: frostSigilTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const frostFloorDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.8, 2.8)), frostFloorMat);
  frostFloorDecal.rotation.x = -Math.PI * 0.5;
  frostFloorDecal.position.set(0, 0.017, 0.1);
  lecternGroup.add(frostFloorDecal);

  const lecternLight = new THREE.PointLight(0x7dd3fc, 0.95, 8.5, 1.6);
  lecternLight.position.set(0, 2.25, 0.4);
  lecternGroup.add(lecternLight);

  // 霜纹典籍冲天冰蓝魔力光柱（平时微弱待机，交互后震撼爆发直贯穹顶！）
  const resonancePillar = H.createVolumetricShaft(tracker, {
    topR: 0.68,
    botR: 1.05,
    height: 8.8,
    color: 0x7dd3fc,
    opacity: 0.0,
  });
  resonancePillar.mesh.position.set(0, 5.4, -2.85);
  root.add(resonancePillar.mesh);

  // 光柱螺旋上升冰晶粒子（120 颗）
  const icePartCount = 120;
  const icePosArr = new Float32Array(icePartCount * 3);
  const iceMeta = [];
  for (let i = 0; i < icePartCount; i++) {
    const ang = (i / icePartCount) * Math.PI * 12;
    const rad = 0.25 + Math.random() * 0.85;
    const h = Math.random() * 8.4;
    icePosArr[i * 3] = Math.cos(ang) * rad;
    icePosArr[i * 3 + 1] = 1.4 + h;
    icePosArr[i * 3 + 2] = -2.85 + Math.sin(ang) * rad;
    iceMeta.push({ ang, rad, h, spd: 1.3 + Math.random() * 2.2 });
  }
  const icePartGeo = tracker.geo(new THREE.BufferGeometry());
  icePartGeo.setAttribute('position', new THREE.BufferAttribute(icePosArr, 3));
  const icePartMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    size: 0.34,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceParticles = new THREE.Points(icePartGeo, icePartMat);
  root.add(iceParticles);

  // 出口 C [right -> balcony]：高挑落地格栅雕花高窗门 + 星月夜蓝辉光景深 + 薄纱轻幔
  const balconyDoorGroup = new THREE.Group();
  balconyDoorGroup.position.set(16.95, 0, 0.4);
  balconyDoorGroup.rotation.y = -Math.PI * 0.5;
  root.add(balconyDoorGroup);

  // 窗外星月动态 Shader 景深面板（响应清晨/黄昏/夜晚与闪电！）
  const balconySkyMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopCol: { value: new THREE.Color(0x0d1b44) },
      uBotCol: { value: new THREE.Color(0x3b6cb5) },
      uNight: { value: 0.7 },
      uFlash: { value: 0.0 },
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
      uniform vec3 uTopCol;
      uniform vec3 uBotCol;
      uniform float uNight;
      uniform float uFlash;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      void main() {
        vec3 col = mix(uBotCol, uTopCol, smoothstep(0.0, 1.0, vUv.y));
        // 月盘辉光
        vec2 mp = vUv - vec2(0.68, 0.76);
        float mr = length(mp * vec2(1.0, 1.55));
        float moon = (1.0 - smoothstep(0.08, 0.11, mr)) * 0.95 + exp(-mr * mr * 16.0) * 0.55;
        col += vec3(0.85, 0.94, 1.0) * moon * (0.35 + uNight * 0.75);
        // 闪烁繁星
        vec2 grid = floor(vUv * vec2(22.0, 34.0));
        float h = hash(grid);
        if (h > 0.93) {
          float tw = 0.55 + 0.45 * sin(uTime * 3.2 + h * 40.0);
          col += vec3(0.9, 0.96, 1.0) * tw * (0.25 + uNight * 0.85);
        }
        col += vec3(0.75, 0.88, 1.0) * uFlash * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const balconySkyPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.1, 5.4)), balconySkyMat);
  balconySkyPane.position.set(0, 2.72, -0.14);
  balconyDoorGroup.add(balconySkyPane);

  // 高窗门雪瓷白石雕花外框 + 细密欧式格栅
  const bFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 5.6, 0.44)), porcelainMat);
  bFrameL.position.set(-1.62, 2.8, 0);
  const bFrameR = bFrameL.clone();
  bFrameR.position.x = 1.62;
  const bFrameArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.62, 0.18, 10, 24, Math.PI)), porcelainMat);
  bFrameArch.position.set(0, 5.45, 0.04);
  const bThreshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.45, 0.14, 0.82)), porcelainMat);
  bThreshold.position.set(0, 0.07, 0.2);
  balconyDoorGroup.add(bFrameL, bFrameR, bFrameArch, bThreshold);

  // 垂直与水平格栅条
  [-0.75, 0, 0.75].forEach((gx) => {
    const vBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(gx === 0 ? 0.1 : 0.05, 5.45, 0.08)), porcelainMat);
    vBar.position.set(gx, 2.75, -0.02);
    balconyDoorGroup.add(vBar);
  });
  [1.0, 2.1, 3.2, 4.3, 5.35].forEach((gy) => {
    const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.05, 0.055, 0.08)), porcelainMat);
    hBar.position.set(0, gy, -0.02);
    balconyDoorGroup.add(hBar);
  });

  // 两侧飘逸薄纱轻幔（内收贴门框 + 贯通黄铜挂杆与法兰托座 + 挂环，零悬空！）
  const sheerRodY = 5.32;
  const sheerRodZ = 0.10;
  const balconyCurtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 3.04, 12)), brassMat);
  balconyCurtainRod.rotation.z = Math.PI * 0.5;
  balconyCurtainRod.position.set(0, sheerRodY, sheerRodZ);
  balconyDoorGroup.add(balconyCurtainRod);
  [-1.48, 1.48].forEach((rx) => {
    const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.036, 12)), antiqueBrassMat);
    flange.rotation.z = Math.PI * 0.5;
    flange.position.set(rx, sheerRodY, sheerRodZ);
    balconyDoorGroup.add(flange);
  });
  const sheerRingGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.0065, 6, 12));
  const sheerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f0ff,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    roughness: 0.5,
  }));
  const sheerCurtains = [];
  [-1.10, 1.10].forEach((cx, idx) => {
    const sign = idx === 0 ? -1 : 1;
    for (let ri = 0; ri < 4; ri++) {
      const ring = new THREE.Mesh(sheerRingGeo, brassMat);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(sign * (0.78 + ri * 0.21), sheerRodY - 0.012, sheerRodZ);
      balconyDoorGroup.add(ring);
    }
    const curt = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.76, 5.16, 4, 12)), sheerMat);
    curt.position.set(cx, 2.73, sheerRodZ);
    curt.rotation.y = idx === 0 ? 0.11 : -0.11;
    balconyDoorGroup.add(curt);
    sheerCurtains.push({ mesh: curt, sign: idx === 0 ? 1 : -1 });
  });

  // 窗门透入室内的星月体积光束 + 冷蓝点光源（窄端由高窗门上部射出，宽端斜落室内地面）
  const balconyShaft = H.createVolumetricShaft(tracker, {
    topR: 1.05,
    botR: 2.05,
    height: 7.4,
    color: 0x93c5fd,
    opacity: 0.2,
  });
  balconyShaft.mesh.position.set(0, 2.35, 3.1);
  balconyShaft.mesh.rotation.set(-1.05, 0, 0);
  balconyDoorGroup.add(balconyShaft.mesh);

  const balconyLight = new THREE.PointLight(0x7eb8ff, 1.65, 12.5, 1.6);
  balconyLight.position.set(0, 3.2, 1.4);
  balconyDoorGroup.add(balconyLight);

  /* ==========================================================================
   * 阶段 2 & 4 [再精细化 & 创意化]：核心家具、两大独家奇观与丰富细节道具
   * ========================================================================== */

  // --------------------------------------------------------------------------
  // 2.1 创意亮点②：分段式书架黄铜滑轨（严格截断于书架立柱之间，绝不横切左右彩绘玻璃窗！）
  // --------------------------------------------------------------------------
  const railSpans = [
    { x0: -16.25, x1: -6.82, brkXs: [-15.4, -12.6, -9.8, -7.2] },
    { x0: -3.86,  x1:  3.86, brkXs: [-3.5, -1.1, 1.1, 3.5] },
    { x0:  6.82,  x1: 16.25, brkXs: [7.2, 9.8, 12.6, 15.4] },
  ];
  const railEndCapGeo = tracker.geo(new THREE.SphereGeometry(0.056, 10, 10));
  const railBrkGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.11, 0.42));
  railSpans.forEach((sp) => {
    const len = sp.x1 - sp.x0;
    const cx = (sp.x0 + sp.x1) * 0.5;
    const segBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, len, 12)), brassMat);
    segBar.rotation.z = Math.PI * 0.5;
    segBar.position.set(cx, 4.28, -4.08);
    const capL = new THREE.Mesh(railEndCapGeo, brassMat);
    capL.position.set(sp.x0, 4.28, -4.08);
    const capR = new THREE.Mesh(railEndCapGeo, brassMat);
    capR.position.set(sp.x1, 4.28, -4.08);
    root.add(segBar, capL, capR);
    sp.brkXs.forEach((bx) => {
      const brk = new THREE.Mesh(railBrkGeo, antiqueBrassMat);
      brk.position.set(bx, 4.28, -4.3);
      root.add(brk);
    });
  });

  // 滑动木书梯（整体挂于滑轨，z = -3.48 搭配 -0.14 rad 倾角精准咬合 z = -4.08 的黄铜圆杆）
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(-2.6, 0, -3.48);
  root.add(ladderGroup);

  const ladderTilt = new THREE.Group();
  ladderTilt.rotation.x = -0.14; // 上端向 -z 书架微倾靠在滑轨上
  ladderGroup.add(ladderTilt);

  const ladderRailGeo = tracker.geo(new THREE.BoxGeometry(0.065, 4.38, 0.11));
  const hookGeo = tracker.geo(new THREE.TorusGeometry(0.058, 0.018, 8, 18, Math.PI * 1.45));
  const carriageGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.14, 0.135));
  const rollerGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.062, 12));
  rollerGeo.rotateZ(Math.PI * 0.5);
  [-0.31, 0.31].forEach((lx) => {
    const sideRail = new THREE.Mesh(ladderRailGeo, warmOakMat);
    sideRail.position.set(lx, 2.24, 0);
    sideRail.castShadow = true;
    ladderTilt.add(sideRail);

    // 顶部精工黄铜滑轮挂钩车架（经倾角 -0.14 rad 几何反解，圆心精准同轴锁定滑轨 y=4.28, z=-4.08 零悬空！）
    const carriage = new THREE.Mesh(carriageGeo, antiqueBrassMat);
    carriage.position.set(lx, 4.26, 0.005);
    const hook = new THREE.Mesh(hookGeo, brassMat);
    hook.rotation.y = Math.PI * 0.5;
    hook.rotation.z = -0.25;
    hook.position.set(lx, 4.322, 0.014);
    const topRoller = new THREE.Mesh(rollerGeo, brassMat);
    topRoller.position.set(lx, 4.355, 0.014);
    ladderTilt.add(carriage, hook, topRoller);

    // 优雅铜质侧扶手 + 3 对横向黄铜支脚严密焊固于梯柱（彻底告别悬空扶手杆！）
    const gripX = lx * 1.18;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 2.58, 8)), brassMat);
    grip.position.set(gripX, 2.35, 0.12);
    ladderTilt.add(grip);
    [1.06, 3.64].forEach((ey) => {
      const endBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), antiqueBrassMat);
      endBall.position.set(gripX, ey, 0.12);
      ladderTilt.add(endBall);
    });
    const dxGrip = gripX - lx;
    const dzGrip = 0.105;
    const brkLen = Math.hypot(dxGrip, dzGrip);
    const brkYaw = Math.atan2(dxGrip, dzGrip);
    [1.18, 2.35, 3.52].forEach((by) => {
      const standoff = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.012, brkLen, 8)), antiqueBrassMat);
      standoff.rotation.x = Math.PI * 0.5;
      standoff.rotation.z = -brkYaw;
      standoff.position.set((lx + gripX) * 0.5, by, 0.068);
      const railCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.036, 8)), brassMat);
      railCollar.rotation.x = Math.PI * 0.5;
      railCollar.position.set(lx, by, 0.052);
      const gripCollar = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.021, 8, 8)), brassMat);
      gripCollar.position.set(gripX, by, 0.12);
      ladderTilt.add(standoff, railCollar, gripCollar);
    });
  });

  // 10 级加厚橡木踏板 + 黄铜防滑前缘条
  const stepGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.045, 0.15));
  const stepBrassGeo = tracker.geo(new THREE.BoxGeometry(0.6, 0.018, 0.022));
  for (let s = 0; s < 10; s++) {
    const sy = 0.42 + s * 0.39;
    const step = new THREE.Mesh(stepGeo, warmOakMat);
    step.position.set(0, sy, 0.01);
    const edge = new THREE.Mesh(stepBrassGeo, brassMat);
    edge.position.set(0, sy + 0.02, 0.082);
    ladderTilt.add(step, edge);
  }

  // 底部双实心黄铜滚轮（精准位于梯脚落地支点，滑行时同步转动！）
  const ladderWheels = [];
  const wheelGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.055, 14));
  wheelGeo.rotateX(Math.PI * 0.5);
  [-0.31, 0.31].forEach((wx) => {
    const axle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.16, 0.14)), antiqueBrassMat);
    axle.position.set(wx, 0.14, 0.02);
    const wheel = new THREE.Mesh(wheelGeo, brassMat);
    wheel.position.set(wx, 0.085, 0.02);
    const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.02, 0.065)), walnutMat);
    wheel.add(spoke);
    ladderGroup.add(axle, wheel);
    ladderWheels.push(wheel);
  });

  // 秘藏高格古典典籍《初级魔力通论》等三部藏书（平时隐于高架，以精致黄铜书格铭牌+柔和星芒微粒提示，告别现代蓝底白框小方牌！）
  const secretTomes = [
    {
      title: '初级魔力通论',
      ladderX: -2.05,
      shelfPos: new THREE.Vector3(-2.05, 3.65, -4.64),
      bg: '#1c3259',
      haloCol: 0xe5c16b,
      story: '木梯轻滚至秘藏格，蓝金皮面封皮的《初级魔力通论》泛着微光缓缓飞落。希尔维亚记得幼年时总偷偷踩着这架书梯翻阅它——“魔力并非凭空呼唤，而是与水流同频的呼吸。”',
    },
    {
      title: '北境雪原星志',
      ladderX: 2.35,
      shelfPos: new THREE.Vector3(2.35, 3.82, -4.64),
      bg: '#233f4f',
      haloCol: 0x7dd3fc,
      story: '书梯沿黄铜滑轨滑向东侧秘格，一本银蓝羊皮《北境雪原星志》轻盈飘下，夹页中记录着极北赫兰的冰原古道与“七座山”的传说手绘。',
    },
    {
      title: '维斯特利亚家史',
      ladderX: -3.15,
      shelfPos: new THREE.Vector3(-3.15, 3.55, -4.64),
      bg: '#4e1f2b',
      haloCol: 0xf0c26e,
      story: '木轮轻响滑至中厅西侧高架，深绯鎏金封皮的《维斯特利亚家史》展翼浮落，卷首写着初代公爵留给后人的家训：“守土以仁，藏锋以静，纵遇风雪不折其志。”',
    },
  ];

  const tomeCoverTexList = secretTomes.map((t, idx) => buildTomeCoverTex(THREE, tracker, H, t.bg, 801 + idx * 43));
  const floatingTomeGroup = new THREE.Group();
  floatingTomeGroup.position.copy(secretTomes[0].shelfPos);
  floatingTomeGroup.visible = false; // 平时静卧书格内，绝不化作贴在书架上的“蓝底现代方牌”！
  root.add(floatingTomeGroup);

  const tomeFrontMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tomeCoverTexList[0],
    emissiveMap: tomeCoverTexList[0],
    emissive: new THREE.Color(0xf0d28c),
    emissiveIntensity: 0.28,
    roughness: 0.44,
    metalness: 0.16,
  }));
  const tomeBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.56, 0.088)), tomeFrontMat);
  const tomeSpine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.56, 12)), walnutMat);
  tomeSpine.position.x = -0.21;
  const tomePages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.39, 0.52, 0.068)), parchmentMat);
  tomePages.position.x = 0.02;
  const tomeClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.08, 0.098)), brassMat);
  tomeClasp.position.set(0.21, 0, 0);
  const tomeHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde68a,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tomeHalo = new THREE.Sprite(tomeHaloMat);
  tomeHalo.scale.set(1.25, 1.25, 1);
  const tomeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tomeAuraRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.38, 0.48, 32)), tomeRingMat);
  floatingTomeGroup.add(tomeBody, tomeSpine, tomePages, tomeClasp, tomeHalo, tomeAuraRing);

  // 为 3 处高架秘藏格保留微弱星芒微粒提示（已移除一切铭牌方板）
  const shelfSparkMats = [];
  secretTomes.forEach((t) => {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: t.haloCol,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(t.shelfPos.x, t.shelfPos.y + 0.02, -4.58);
    sp.scale.set(0.36, 0.36, 1);
    root.add(sp);
    shelfSparkMats.push(sm);
  });

  // --------------------------------------------------------------------------
  // 2.2 创意亮点①：200+ 精雕部件巴洛克精密机械浑天仪 + 4.2m 宏伟 3D 全息蓝色星座星穹投影
  //     深枪灰钢(#232D3F)+拉丝钢领+拉丝古黄铜(#C2A054)六角螺栓阶梯底座、3 枚啮合倒角直齿轮
  //     (ExtrudeGeometry 倒角+减重圆孔+实时反向啮合)、黄铜/蓝钢交替带刻度凸齿常平环与轴销、
  //     弧形蓝钢托臂、暖金辉光太阳球+深金属测地线框笼+发丝级行星轨与黄铜行星！
  // --------------------------------------------------------------------------
  const armillaryRoot = new THREE.Group();
  armillaryRoot.name = 'study_hero_precision_orrery';
  armillaryRoot.position.set(6.2, 0, -2.65);
  root.add(armillaryRoot);

  // 精密机械浑天仪专属 PBR 金属材质库（高对比拉丝古铜 / 深枪灰蓝钢 / 精车亮钢 / 辉金太阳核，防背光变黑低阈值自发光提亮）
  const orreryGunmetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 3.0, 3.0, 0.28),
    color: 0x263246,
    emissive: new THREE.Color(0x162238),
    emissiveIntensity: 0.16,
    roughness: 0.32,
    metalness: 0.84,
    envMapIntensity: 1.24,
  }));
  const orreryBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.4, 2.4, 0.24),
    color: 0x2f4b76,
    emissive: new THREE.Color(0x224a82),
    emissiveIntensity: 0.22,
    roughness: 0.23,
    metalness: 0.89,
    envMapIntensity: 1.53,
  }));
  const orrerySteelCollarMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.2, 2.2, 0.20),
    color: 0xa6bed8,
    emissive: new THREE.Color(0x284770),
    emissiveIntensity: 0.17,
    roughness: 0.22,
    metalness: 0.88,
    envMapIntensity: 1.48,
  }));
  const orreryBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.6, 2.6, 0.24),
    color: 0xc8a556,
    emissive: new THREE.Color(0x5c4218),
    emissiveIntensity: 0.20,
    roughness: 0.27,
    metalness: 0.86,
    envMapIntensity: 1.32,
  }));
  const scaledBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: brassScaleTex,
    ...safePbr('iron', 2.0, 2.0, 0.22),
    color: 0xcead60,
    emissive: new THREE.Color(0x5c4218),
    emissiveIntensity: 0.20,
    roughness: 0.26,
    metalness: 0.86,
    envMapIntensity: 1.30,
  }));
  const orreryBrightBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.18),
    color: 0xe4c67c,
    emissive: new THREE.Color(0x5c4218),
    emissiveIntensity: 0.24,
    roughness: 0.20,
    metalness: 0.90,
    envMapIntensity: 1.36,
  }));
  const orreryCageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e293c,
    emissive: new THREE.Color(0x162238),
    emissiveIntensity: 0.15,
    roughness: 0.29,
    metalness: 0.85,
    envMapIntensity: 1.24,
  }));

  // 精密倒角直齿轮几何构造器（标准模数齿形 + 中心轴孔 + 对称圆形减重镂空孔，零自交零 NaN）
  const buildBeveledSpurGearGeo = (teeth, mod, thickness, webHoleCount, boreR) => {
    const rp = (mod * teeth) * 0.5;
    const ra = rp + mod * 0.82;
    const rf = Math.max(boreR + mod * 0.8, rp - mod * 1.02);
    const step = (Math.PI * 2) / teeth;
    const shape = new THREE.Shape();
    for (let i = 0; i < teeth; i++) {
      const base = i * step;
      const a0 = base - step * 0.35;
      const a1 = base - step * 0.165;
      const a2 = base + step * 0.165;
      const a3 = base + step * 0.35;
      const x0 = Math.cos(a0) * rf, y0 = Math.sin(a0) * rf;
      if (i === 0) shape.moveTo(x0, y0);
      else shape.lineTo(x0, y0);
      shape.lineTo(Math.cos(a1) * ra, Math.sin(a1) * ra);
      shape.lineTo(Math.cos(a2) * ra, Math.sin(a2) * ra);
      shape.lineTo(Math.cos(a3) * rf, Math.sin(a3) * rf);
    }
    shape.closePath();

    const addCwCircleHole = (cx, cy, rad, segs = 18) => {
      const hole = new THREE.Path();
      for (let k = 0; k < segs; k++) {
        const ang = -(k / segs) * Math.PI * 2;
        const hx = cx + Math.cos(ang) * rad;
        const hy = cy + Math.sin(ang) * rad;
        if (k === 0) hole.moveTo(hx, hy);
        else hole.lineTo(hx, hy);
      }
      hole.closePath();
      shape.holes.push(hole);
    };

    if (boreR > 0.004) addCwCircleHole(0, 0, boreR, 18);
    if (webHoleCount > 0) {
      const holeRingR = boreR + (rf - boreR) * 0.54;
      const maxRadial = Math.min(holeRingR - boreR - mod * 0.65, rf - holeRingR - mod * 0.72);
      const maxChord = holeRingR * Math.sin(Math.PI / webHoleCount) * 0.60;
      const holeR = Math.min(maxRadial, maxChord);
      if (holeR > 0.012) {
        for (let h = 0; h < webHoleCount; h++) {
          const ha = (h / webHoleCount) * Math.PI * 2 + Math.PI / webHoleCount;
          addCwCircleHole(Math.cos(ha) * holeRingR, Math.sin(ha) * holeRingR, holeR, 16);
        }
      }
    }

    const bev = Math.min(mod * 0.14, thickness * 0.16);
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
      curveSegments: 12,
    }));
    geo.translate(0, 0, -thickness * 0.5);
    geo.rotateX(-Math.PI * 0.5);
    return geo;
  };

  // 带外缘径向分度凸齿与倒角带面的精密常平环构造器（ExtrudeGeometry 扁环 + InstancedMesh 刻度凸齿）
  const buildGraduatedRing = (outerR, innerR, depth, bandMat, tickMat, tickCount, majorEvery = 4, segs = 64) => {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const px = Math.cos(a) * outerR, py = Math.sin(a) * outerR;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    shape.closePath();
    const hole = new THREE.Path();
    for (let i = 0; i < segs; i++) {
      const a = -(i / segs) * Math.PI * 2;
      const px = Math.cos(a) * innerR, py = Math.sin(a) * innerR;
      if (i === 0) hole.moveTo(px, py);
      else hole.lineTo(px, py);
    }
    hole.closePath();
    shape.holes.push(hole);

    const bandWidth = outerR - innerR;
    const bev = Math.min(0.0045, bandWidth * 0.12, depth * 0.18);
    const bandGeo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    bandGeo.translate(0, 0, -depth * 0.5);
    const bandMesh = new THREE.Mesh(bandGeo, bandMat);
    bandMesh.castShadow = true;
    bandMesh.receiveShadow = true;
    g.add(bandMesh);

    // 径向外伸精密刻度凸齿（主/次分度高度差，1 个 InstancedMesh 零 drawcall 膨胀）
    const tickGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
    const tickInst = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const isMajor = (i % majorEvery) === 0;
      const lugLen = isMajor ? bandWidth * 0.62 : bandWidth * 0.36;
      const lugW = isMajor ? Math.max(0.014, outerR * 0.022) : Math.max(0.009, outerR * 0.013);
      const lugD = isMajor ? depth * 0.92 : depth * 0.68;
      const rMid = outerR + lugLen * 0.44;
      dummy.position.set(Math.cos(a) * rMid, Math.sin(a) * rMid, 0);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(lugLen, lugW, lugD);
      dummy.updateMatrix();
      tickInst.setMatrixAt(i, dummy.matrix);
    }
    tickInst.instanceMatrix.needsUpdate = true;
    g.add(tickInst);

    // 内缘细倒角压线环
    const innerTrim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(innerR + 0.004, Math.max(0.0045, depth * 0.14), 8, segs)),
      orreryBrightBrassMat
    );
    g.add(innerTrim);
    return g;
  };

  // 真 3D 金属柱杆测地线框笼（由 detail=1 正二十面体去重提取 120 根真实圆柱杆 + 42 颗节点铆钉）
  const buildGeodesicCage = (cageR, strutR, strutMat, nodeMat) => {
    const cg = new THREE.Group();
    const ico = new THREE.IcosahedronGeometry(cageR, 1);
    const pos = ico.attributes.position;
    const vertMap = new Map();
    const uniqueVerts = [];
    const edgeSet = new Set();
    const edges = [];

    const getVertIdx = (vx, vy, vz) => {
      const key = `${Math.round(vx * 10000)}_${Math.round(vy * 10000)}_${Math.round(vz * 10000)}`;
      let idx = vertMap.get(key);
      if (idx === undefined) {
        idx = uniqueVerts.length;
        vertMap.set(key, idx);
        uniqueVerts.push(new THREE.Vector3(vx, vy, vz));
      }
      return idx;
    };

    const addEdge = (ia, ib) => {
      const lo = ia < ib ? ia : ib;
      const hi = ia < ib ? ib : ia;
      const ek = `${lo}_${hi}`;
      if (!edgeSet.has(ek)) {
        edgeSet.add(ek);
        edges.push([lo, hi]);
      }
    };

    for (let i = 0; i < pos.count; i += 3) {
      const i0 = getVertIdx(pos.getX(i), pos.getY(i), pos.getZ(i));
      const i1 = getVertIdx(pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1));
      const i2 = getVertIdx(pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
      addEdge(i0, i1);
      addEdge(i1, i2);
      addEdge(i2, i0);
    }
    ico.dispose();

    const strutGeo = tracker.geo(new THREE.CylinderGeometry(strutR, strutR, 1.0, 6));
    const strutInst = new THREE.InstancedMesh(strutGeo, strutMat, edges.length);
    const upVec = new THREE.Vector3(0, 1, 0);
    const midVec = new THREE.Vector3();
    const dirVec = new THREE.Vector3();
    const dummy = new THREE.Object3D();

    for (let e = 0; e < edges.length; e++) {
      const va = uniqueVerts[edges[e][0]];
      const vb = uniqueVerts[edges[e][1]];
      midVec.addVectors(va, vb).multiplyScalar(0.5);
      dirVec.subVectors(vb, va);
      const len = dirVec.length();
      if (len < 1e-5) continue;
      dirVec.multiplyScalar(1.0 / len);
      dummy.position.copy(midVec);
      dummy.quaternion.setFromUnitVectors(upVec, dirVec);
      dummy.scale.set(1, len, 1);
      dummy.updateMatrix();
      strutInst.setMatrixAt(e, dummy.matrix);
    }
    strutInst.instanceMatrix.needsUpdate = true;

    const nodeGeo = tracker.geo(new THREE.SphereGeometry(strutR * 1.55, 8, 6));
    const nodeInst = new THREE.InstancedMesh(nodeGeo, nodeMat, uniqueVerts.length);
    for (let v = 0; v < uniqueVerts.length; v++) {
      dummy.position.copy(uniqueVerts[v]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      nodeInst.setMatrixAt(v, dummy.matrix);
    }
    nodeInst.instanceMatrix.needsUpdate = true;

    cg.add(strutInst, nodeInst);
    return cg;
  };

  // 1) 巴洛克深枪灰钢 + 胡桃木凹槽柱身 + 拉丝钢领 + 古黄铜六角螺栓阶梯精密机械底座（y = 0 -> 1.38）
  const armBaseLatheGeo = makeSafeLathe([
    [1.00, 0.0], [1.00, 0.06], [0.94, 0.12], [0.87, 0.17], [0.86, 0.24],
    [0.72, 0.28], [0.62, 0.36], [0.54, 0.44], [0.46, 0.50],
    [0.44, 0.94], [0.52, 1.02], [0.68, 1.10], [0.82, 1.15], [0.95, 1.18], [0.002, 1.18],
  ], 64);
  const armPedMesh = new THREE.Mesh(armBaseLatheGeo, orreryGunmetalMat);
  armPedMesh.castShadow = true;
  armPedMesh.receiveShadow = true;
  armillaryRoot.add(armPedMesh);

  // 仪座下层胡桃木鼓身、黄铜星座腰箍与 16 道古典凹槽柱肋（呼应图书室胡桃木建筑语言）
  const armWalnutDrum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.75, 0.82, 0.14, 56)), walnutMat);
  armWalnutDrum.position.y = 0.23;
  const armZodiacBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.486, 0.486, 0.15, 56, 1, true)), scaledBrassMat);
  armZodiacBelt.position.y = 0.72;
  const armBeltTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.492, 0.018, 12, 56)), orreryBrightBrassMat);
  armBeltTop.rotation.x = Math.PI * 0.5;
  armBeltTop.position.y = 0.795;
  const armBeltBot = armBeltTop.clone();
  armBeltBot.position.y = 0.645;
  const armBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.90, 0.022, 12, 64)), orreryBrassMat);
  armBaseGold.rotation.x = Math.PI * 0.5;
  armBaseGold.position.y = 0.15;
  armillaryRoot.add(armWalnutDrum, armZodiacBelt, armBeltTop, armBeltBot, armBaseGold);

  const armFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.021, 0.46, 8));
  const armFluteInst = new THREE.InstancedMesh(armFluteGeo, orreryBrassMat, 16);
  const orrDummy = new THREE.Object3D();
  for (let f = 0; f < 16; f++) {
    const a = (f / 16) * Math.PI * 2;
    orrDummy.position.set(Math.cos(a) * 0.454, 0.72, Math.sin(a) * 0.454);
    orrDummy.rotation.set(0, 0, 0);
    orrDummy.scale.setScalar(1);
    orrDummy.updateMatrix();
    armFluteInst.setMatrixAt(f, orrDummy.matrix);
  }
  armFluteInst.instanceMatrix.needsUpdate = true;
  armillaryRoot.add(armFluteInst);

  // 顶层精密机械三阶盘台：深枪灰钢底座盘(y=1.18..1.25) -> 精车拉丝钢过渡领(y=1.25..1.31) -> 拉丝古黄铜齿轮台面(y=1.31..1.38)
  const gunmetalDeck = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.93, 0.96, 0.075, 64)),
    orreryGunmetalMat
  );
  gunmetalDeck.position.y = 1.218;
  gunmetalDeck.castShadow = true;
  gunmetalDeck.receiveShadow = true;

  const steelStepCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.84, 0.87, 0.062, 64)),
    orrerySteelCollarMat
  );
  steelStepCollar.position.y = 1.286;
  steelStepCollar.receiveShadow = true;

  const brassGearPlate = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.77, 0.80, 0.068, 64)),
    orreryBrassMat
  );
  brassGearPlate.position.y = 1.350;
  brassGearPlate.castShadow = true;
  brassGearPlate.receiveShadow = true;

  const brassPlateBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.775, 0.015, 10, 64)), orreryBrightBrassMat);
  brassPlateBead.rotation.x = Math.PI * 0.5;
  brassPlateBead.position.y = 1.384;

  // 中心深枪灰钢立轴套筒（从黄铜齿轮盘升起，托持中央极轴）
  const centerShaftColumn = new THREE.Mesh(
    makeSafeLathe([
      [0.002, 1.38], [0.135, 1.38], [0.132, 1.43], [0.095, 1.46],
      [0.088, 1.72], [0.102, 1.75], [0.068, 1.79], [0.002, 1.79],
    ], 32),
    orreryGunmetalMat
  );
  const centerShaftCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.012, 8, 28)), orrerySteelCollarMat);
  centerShaftCollar.rotation.x = Math.PI * 0.5;
  centerShaftCollar.position.y = 1.755;

  armillaryRoot.add(gunmetalDeck, steelStepCollar, brassGearPlate, brassPlateBead, centerShaftColumn, centerShaftCollar);

  // 20 颗六角精密机械螺栓（上层枪灰台缘 12 颗 + 下层地脚法兰 8 颗，真实六棱柱头+钢垫片）
  const hexBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 6));
  const hexWasherGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.009, 12));
  const hexBoltInst = new THREE.InstancedMesh(hexBoltGeo, orreryBrightBrassMat, 20);
  const hexWasherInst = new THREE.InstancedMesh(hexWasherGeo, orrerySteelCollarMat, 20);
  let boltIdx = 0;
  for (let b = 0; b < 12; b++) {
    const a = (b / 12) * Math.PI * 2 + 0.12;
    const bx = Math.cos(a) * 0.892;
    const bz = Math.sin(a) * 0.892;
    orrDummy.position.set(bx, 1.268, bz);
    orrDummy.rotation.set(0, a, 0);
    orrDummy.scale.setScalar(1);
    orrDummy.updateMatrix();
    hexBoltInst.setMatrixAt(boltIdx, orrDummy.matrix);
    orrDummy.position.set(bx, 1.258, bz);
    orrDummy.updateMatrix();
    hexWasherInst.setMatrixAt(boltIdx, orrDummy.matrix);
    boltIdx++;
  }
  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2 + Math.PI * 0.125;
    const bx = Math.cos(a) * 0.945;
    const bz = Math.sin(a) * 0.945;
    orrDummy.position.set(bx, 0.078, bz);
    orrDummy.rotation.set(0, a, 0);
    orrDummy.scale.set(1.15, 1.0, 1.15);
    orrDummy.updateMatrix();
    hexBoltInst.setMatrixAt(boltIdx, orrDummy.matrix);
    orrDummy.position.set(bx, 0.066, bz);
    orrDummy.updateMatrix();
    hexWasherInst.setMatrixAt(boltIdx, orrDummy.matrix);
    boltIdx++;
  }
  hexBoltInst.instanceMatrix.needsUpdate = true;
  hexWasherInst.instanceMatrix.needsUpdate = true;
  armillaryRoot.add(hexBoltInst, hexWasherInst);

  // 2) 3 枚精确啮合倒角直齿轮传动组（模数 m=0.036，齿数 24 / 14 / 12 + 上阶精钢副小齿轮，update() 严格反向啮合）
  const gearMod = 0.036;
  const gearDeckY = 1.432;
  const zMain = 24;
  const zLeft = 14;
  const zRight = 12;
  const rpMain = (gearMod * zMain) * 0.5;
  const rpLeft = (gearMod * zLeft) * 0.5;
  const rpRight = (gearMod * zRight) * 0.5;
  const distLeft = rpMain + rpLeft;
  const distRight = rpMain + rpRight;
  const alphaLeft = -2.22;  // 前左显眼视角 (x < 0, z > 0)
  const alphaRight = -0.52; // 前右显眼视角 (x > 0, z > 0)
  const phaseLeft0 = alphaLeft + Math.PI + (zMain * alphaLeft - Math.PI) / zLeft;
  const phaseRight0 = alphaRight + Math.PI + (zMain * alphaRight - Math.PI) / zRight;

  const heroGearMain = new THREE.Mesh(
    buildBeveledSpurGearGeo(zMain, gearMod, 0.056, 6, 0.105),
    orreryBrassMat
  );
  heroGearMain.position.set(0, gearDeckY, 0);
  heroGearMain.castShadow = true;
  heroGearMain.receiveShadow = true;

  const heroGearLeft = new THREE.Mesh(
    buildBeveledSpurGearGeo(zLeft, gearMod, 0.054, 5, 0.048),
    orreryBrightBrassMat
  );
  heroGearLeft.position.set(Math.cos(alphaLeft) * distLeft, gearDeckY, -Math.sin(alphaLeft) * distLeft);
  heroGearLeft.rotation.y = phaseLeft0;
  heroGearLeft.castShadow = true;
  heroGearLeft.receiveShadow = true;

  const heroGearRight = new THREE.Mesh(
    buildBeveledSpurGearGeo(zRight, gearMod, 0.054, 4, 0.044),
    orreryBrightBrassMat
  );
  heroGearRight.position.set(Math.cos(alphaRight) * distRight, gearDeckY, -Math.sin(alphaRight) * distRight);
  heroGearRight.rotation.y = phaseRight0;
  heroGearRight.castShadow = true;
  heroGearRight.receiveShadow = true;

  const heroGearPinion = new THREE.Mesh(
    buildBeveledSpurGearGeo(10, 0.024, 0.036, 0, 0.056),
    orrerySteelCollarMat
  );
  heroGearPinion.position.set(0, gearDeckY + 0.068, 0);

  armillaryRoot.add(heroGearMain, heroGearLeft, heroGearRight, heroGearPinion);

  // 左右从动齿轮的深枪灰钢承重轴墩、精钢心轴与六角锁紧螺帽
  [
    { x: heroGearLeft.position.x, z: heroGearLeft.position.z },
    { x: heroGearRight.position.x, z: heroGearRight.position.z },
  ].forEach((gp) => {
    const boss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.084, 0.16, 18)), orreryGunmetalMat);
    boss.position.set(gp.x, 1.335, gp.z);
    const axle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, 0.13, 16)), orrerySteelCollarMat);
    axle.position.set(gp.x, gearDeckY + 0.015, gp.z);
    const capNut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.028, 6)), orreryGunmetalMat);
    capNut.position.set(gp.x, gearDeckY + 0.056, gp.z);
    armillaryRoot.add(boss, axle, capNut);
  });

  const orreryGears = [
    { mesh: heroGearMain, ratio: 1.0, phase0: 0.0 },
    { mesh: heroGearLeft, ratio: -(zMain / zLeft), phase0: phaseLeft0 },
    { mesh: heroGearRight, ratio: -(zMain / zRight), phase0: phaseRight0 },
    { mesh: heroGearPinion, ratio: 1.5, phase0: 0.0 },
  ];

  // 3) 弧形深蓝钢主承托臂（正面经典 U/C 形弯曲蓝钢托臂 + 后侧对称平衡托臂 + 螺栓支架与黄铜抱箍）
  const armCenterY = 2.28;
  const buildCradleArm = (angleRad) => {
    const ca = Math.cos(angleRad);
    const sa = Math.sin(angleRad);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.64, 1.38, sa * 0.64),
      new THREE.Vector3(ca * 0.88, 1.34, sa * 0.88),
      new THREE.Vector3(ca * 1.04, 1.62, sa * 1.04),
      new THREE.Vector3(ca * 1.05, 2.02, sa * 1.05),
      new THREE.Vector3(ca * 0.99, armCenterY, sa * 0.99),
      new THREE.Vector3(ca * 0.86, armCenterY + 0.56, sa * 0.86),
      new THREE.Vector3(ca * 0.36, armCenterY + 0.92, sa * 0.36),
    ]);
    const armTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 30, 0.036, 14, false)), orreryBluedSteelMat);
    armTube.castShadow = true;
    // 底座螺栓法兰座与外环抱箍节点
    const footBracket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.082, 0.07, 16)), orreryGunmetalMat);
    footBracket.position.set(ca * 0.64, 1.40, sa * 0.64);
    const midClamp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 14, 12)), orreryBrightBrassMat);
    midClamp.position.set(ca * 0.99, armCenterY, sa * 0.99);
    const pinBolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.14, 10)), orrerySteelCollarMat);
    pinBolt.position.set(ca * 0.95, armCenterY, sa * 0.95);
    pinBolt.rotation.z = Math.PI * 0.5;
    pinBolt.rotation.y = -angleRad;
    armillaryRoot.add(armTube, footBracket, midClamp, pinBolt);
  };
  // 正前偏中经典弯曲蓝钢托臂 + 后侧对称蓝钢托臂，完整让出前左右啮合齿轮视野！
  buildCradleArm(Math.PI * 0.48);
  buildCradleArm(-Math.PI * 0.52);

  // 辅助两侧稳固黄铜卷草斜撑（从枪灰台座托接至水平刻度外环）
  [Math.PI * 0.04, Math.PI * 0.96].forEach((ang) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.72, 1.38, sa * 0.72),
      new THREE.Vector3(ca * 0.96, 1.72, sa * 0.96),
      new THREE.Vector3(ca * 0.94, armCenterY - 0.03, sa * 0.94),
    ]);
    const braceMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 18, 0.022, 10, false)), orreryBrassMat);
    const braceCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 0.052, 12)), orreryGunmetalMat);
    braceCap.position.set(ca * 0.94, armCenterY - 0.02, sa * 0.94);
    armillaryRoot.add(braceMesh, braceCap);
  });

  // 4) 中央垂直精车黄铜极轴 + 6 处阶梯蓝钢/黄铜轴承套环 + 车花北极星顶冠
  const polarAxisGroup = new THREE.Group();
  polarAxisGroup.position.y = armCenterY;
  const polarRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.88, 14)), orreryBrightBrassMat);
  polarRod.position.y = 0.02;
  const polarSleeveGeo = makeSafeLathe([
    [0.017, -0.048], [0.038, -0.040], [0.052, -0.022], [0.042, -0.008],
    [0.054, 0.0], [0.042, 0.008], [0.052, 0.022], [0.038, 0.040], [0.017, 0.048],
  ], 18);
  const polarCollarRingGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.008, 8, 22));
  polarCollarRingGeo.rotateX(Math.PI * 0.5);
  [-0.81, -0.56, -0.32, 0.32, 0.56, 0.81].forEach((py, idx) => {
    const sleeve = new THREE.Mesh(polarSleeveGeo, idx % 2 === 0 ? orreryGunmetalMat : orreryBrassMat);
    const sc = (idx === 0 || idx === 5) ? 1.12 : (idx === 2 || idx === 3 ? 0.82 : 0.96);
    sleeve.scale.setScalar(sc);
    sleeve.position.y = py;
    const collar = new THREE.Mesh(polarCollarRingGeo, orrerySteelCollarMat);
    collar.scale.setScalar(sc);
    collar.position.y = py;
    polarAxisGroup.add(sleeve, collar);
  });
  const northBearing = new THREE.Mesh(
    makeSafeLathe([[0.015, 0], [0.064, 0.028], [0.046, 0.072], [0.068, 0.118], [0.014, 0.24], [0.002, 0.29]], 18),
    orreryBrightBrassMat
  );
  northBearing.position.y = 0.85;
  const southBearing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.042, 0.10, 18)), orreryGunmetalMat);
  southBearing.position.y = -0.84;
  polarAxisGroup.add(polarRod, northBearing, southBearing);
  armillaryRoot.add(polarAxisGroup);

  // 5) 5 层黄铜与深蓝钢交替精密带刻度凸齿常平环（含径向分度齿 + 环间连接轴销与轴承套）
  // Ring 0：固定外水平古黄铜大刻度环（48 刻度凸齿）
  const horizonRing = buildGraduatedRing(0.95, 0.865, 0.042, scaledBrassMat, orreryBrightBrassMat, 48, 4, 64);
  horizonRing.rotation.x = Math.PI * 0.5;
  horizonRing.position.y = armCenterY;
  armillaryRoot.add(horizonRing);

  // Ring 1：外层深蓝钢垂直子午常平环（48 刻度凸齿 + 水平黄铜轴销）
  const ringOuterGroup = new THREE.Group();
  ringOuterGroup.position.y = armCenterY;
  armillaryRoot.add(ringOuterGroup);
  const ringOuter = buildGraduatedRing(0.835, 0.760, 0.040, orreryBluedSteelMat, orrerySteelCollarMat, 48, 4, 60);
  ringOuterGroup.add(ringOuter);

  const addGimbalAxlePair = (parent, rInner, rOuter, axis, pinMat, collarMat) => {
    const len = (rOuter - rInner) + 0.045;
    const mid = (rInner + rOuter) * 0.5;
    const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, len, 10));
    const colGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.028, 12));
    [-1, 1].forEach((sgn) => {
      const pin = new THREE.Mesh(pinGeo, pinMat);
      const col = new THREE.Mesh(colGeo, collarMat);
      if (axis === 'x') {
        pin.rotation.z = Math.PI * 0.5;
        col.rotation.z = Math.PI * 0.5;
        pin.position.set(sgn * mid, 0, 0);
        col.position.set(sgn * rOuter, 0, 0);
      } else {
        pin.position.set(0, sgn * mid, 0);
        col.position.set(0, sgn * rOuter, 0);
      }
      parent.add(pin, col);
    });
  };
  addGimbalAxlePair(ringOuterGroup, 0.725, 0.785, 'x', orreryBrightBrassMat, orreryGunmetalMat);

  // Ring 2：中层拉丝古黄铜倾斜黄道刻度环（36 刻度凸齿 + 12 鎏金黄道星钉 + 精钢轴销）
  const ringMidGroup = new THREE.Group();
  ringMidGroup.rotation.z = 0.42;
  ringOuterGroup.add(ringMidGroup);
  const ringMid = buildGraduatedRing(0.725, 0.655, 0.036, scaledBrassMat, orreryBrightBrassMat, 36, 3, 56);
  ringMid.rotation.x = Math.PI * 0.5;
  ringMidGroup.add(ringMid);
  addGimbalAxlePair(ringMidGroup, 0.615, 0.675, 'y', orrerySteelCollarMat, orreryBrightBrassMat);

  const zodiacPinGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.048, 8));
  const zodiacPinInst = new THREE.InstancedMesh(zodiacPinGeo, orreryBrightBrassMat, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    orrDummy.position.set(Math.cos(a) * 0.690, 0, Math.sin(a) * 0.690);
    orrDummy.rotation.set(0, 0, 0);
    orrDummy.scale.setScalar(1);
    orrDummy.updateMatrix();
    zodiacPinInst.setMatrixAt(i, orrDummy.matrix);
  }
  zodiacPinInst.instanceMatrix.needsUpdate = true;
  ringMidGroup.add(zodiacPinInst);

  // Ring 3：内层深蓝钢赤纬常平环（36 刻度凸齿 + 精铜轴销）
  const ringInnerGroup = new THREE.Group();
  ringInnerGroup.rotation.x = 0.55;
  ringMidGroup.add(ringInnerGroup);
  const ringInner = buildGraduatedRing(0.615, 0.555, 0.030, orreryBluedSteelMat, orrerySteelCollarMat, 36, 3, 48);
  ringInnerGroup.add(ringInner);
  addGimbalAxlePair(ringInnerGroup, 0.515, 0.568, 'x', orreryBrightBrassMat, orrerySteelCollarMat);

  // Ring 4：最内层精致香槟黄铜分度导向环（24 细刻度齿）
  const ringCoreGuide = buildGraduatedRing(0.515, 0.478, 0.020, orreryBrightBrassMat, orreryBrassMat, 24, 4, 44);
  ringCoreGuide.rotation.y = Math.PI * 0.5;
  ringInnerGroup.add(ringCoreGuide);

  // 6) 发丝级多层倾斜精钢行星轨道 + 抛光黄铜行星组（含土星环行星、伴月行星与北境星图釉面行星）
  const orbitPlanets = [];
  const planetEnamelMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: celestialEnamelTex,
    emissiveMap: celestialEnamelTex,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.25,
  }));
  const orbitSpecs = [
    { r: 0.335, pR: 0.030, rx: 0.28, rz: -0.22, spd: 1.05, kind: 'brass' },
    { r: 0.398, pR: 0.042, rx: -0.34, rz: 0.30, spd: 0.76, kind: 'saturn' },
    { r: 0.462, pR: 0.038, rx: 0.46, rz: 0.18, spd: 0.58, kind: 'enamel' },
    { r: 0.528, pR: 0.034, rx: -0.22, rz: -0.44, spd: 0.42, kind: 'moon' },
  ];
  orbitSpecs.forEach((spec, idx) => {
    const railTilt = new THREE.Group();
    railTilt.position.y = armCenterY;
    railTilt.rotation.set(spec.rx, idx * 0.9, spec.rz);
    armillaryRoot.add(railTilt);

    // 发丝级精钢/香槟金轨道细丝环
    const rail = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(spec.r, 0.0044, 8, 64)),
      idx % 2 === 0 ? orrerySteelCollarMat : orreryBrightBrassMat
    );
    rail.rotation.x = Math.PI * 0.5;
    railTilt.add(rail);

    const pOrb = new THREE.Group();
    const pMat = spec.kind === 'enamel' ? planetEnamelMat : (idx % 2 === 0 ? orreryBrightBrassMat : orreryBrassMat);
    const sphere = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(spec.pR, 18, 14)), pMat);
    sphere.position.set(spec.r, 0, 0);
    sphere.castShadow = true;
    pOrb.add(sphere);

    if (spec.kind === 'saturn') {
      const satRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(spec.pR * 1.62, 0.006, 6, 28)), orreryBrightBrassMat);
      satRing.rotation.set(Math.PI * 0.5 + 0.32, 0, 0.18);
      satRing.position.copy(sphere.position);
      pOrb.add(satRing);
    } else if (spec.kind === 'moon') {
      const moon = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 10, 8)), orrerySteelCollarMat);
      moon.position.set(spec.r + 0.062, 0.018, 0.022);
      pOrb.add(moon);
    }
    railTilt.add(pOrb);
    orbitPlanets.push({ group: pOrb, spd: spec.spd });
  });

  // 7) 中央暖金辉光太阳核（0.50–0.62 温润通透不吞噬测地笼）+ 深金属 120 杆测地线框笼
  const earthCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.56,
    roughness: 0.24,
    metalness: 0.18,
    envMapIntensity: 0.85,
  }));
  const earthCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.215, 36, 24)), earthCoreMat);
  earthCore.position.y = armCenterY;

  const crystalShellGroup = buildGeodesicCage(0.258, 0.0048, orreryCageMat, orreryGunmetalMat);
  crystalShellGroup.position.y = armCenterY;

  // 保留原有单盏 PointLight，重定位于前右斜掠射位（柔和暖金掠射直亮倒角齿轮与常平刻度环，严格零新增点光源！）
  const armLight = new THREE.PointLight(0xffe0a3, 1.45, 8.0, 1.65);
  armLight.position.set(0.48, 2.18, 1.05);
  armillaryRoot.add(earthCore, crystalShellGroup, armLight);

  // 宏伟 3D 全息蓝色星座星穹投影系统（半径 4.2m，悬浮于图书室中上空！）
  const holoRoot = new THREE.Group();
  holoRoot.position.set(6.2, 4.9, -2.35);
  root.add(holoRoot);

  // 底部向上投射的全息光锥
  const holoConeMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0x60a5fa) },
      uAlpha: { value: 0.08 },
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
      uniform vec3 uColor;
      uniform float uAlpha;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float scan = 0.72 + 0.28 * sin(vUv.y * 42.0 - uTime * 3.8);
        float fade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        gl_FragColor = vec4(uColor, fade * scan * uAlpha);
      }
    `,
  }));
  const holoCone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.8, 0.24, 2.8, 28, 1, true)), holoConeMat);
  holoCone.position.y = -1.35;
  holoRoot.add(holoCone);

  // 3 层宏大旋转刻度星环（最外环半径达 4.2 米！）
  const holoRingMats = [];
  const holoRingSpecs = [
    { r: 4.2, h: 0.34, rx: 0.18, rz: -0.14, col: 0x60a5fa, spd: 0.24 },
    { r: 3.15, h: 0.26, rx: -0.34, rz: 0.28, col: 0x93c5fd, spd: -0.36 },
    { r: 2.05, h: 0.22, rx: 0.48, rz: 0.12, col: 0xfde68a, spd: 0.52 },
  ];
  const holoRings = holoRingSpecs.map((spec) => {
    const m = tracker.mat(new THREE.MeshBasicMaterial({
      map: holoRingTex,
      color: spec.col,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    holoRingMats.push(m);
    const cyl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(spec.r, spec.r, spec.h, 48, 1, true)), m);
    cyl.rotation.set(spec.rx, 0, spec.rz);
    holoRoot.add(cyl);
    return { mesh: cyl, spd: spec.spd };
  });

  // 2 套真实 3D 星座连线图谱（THREE.LineSegments）：北境星冕 & 阿斯拉黄道星阵
  function buildConstellationLines(pointsArray, colorHex) {
    const verts = [];
    for (let i = 0; i < pointsArray.length; i++) {
      const chain = pointsArray[i];
      for (let k = 0; k < chain.length - 1; k++) {
        verts.push(...chain[k], ...chain[k + 1]);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const mat = tracker.mat(new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lines = new THREE.LineSegments(geo, mat);
    return { lines, mat };
  }

  // 模式 1：北境星冕（七座山星冠 + 北斗冰匙 + 天鹅星翼）
  const constNorth = buildConstellationLines([
    [[-3.1, 0.9, 0.4], [-2.1, 1.45, -0.3], [-1.05, 1.25, 0.5], [0.0, 1.85, 0.0], [1.1, 1.3, -0.4], [2.25, 1.5, 0.35], [3.2, 0.85, -0.25]],
    [[-2.4, -0.7, 1.1], [-1.4, -0.35, 1.4], [-0.3, -0.6, 1.2], [0.7, -0.2, 1.5], [1.65, -0.75, 1.05], [0.95, -1.2, 0.75], [-0.3, -0.6, 1.2]],
    [[-1.8, 0.3, -1.7], [0.0, 0.75, -1.9], [1.9, 0.25, -1.6], [0.0, 0.75, -1.9], [0.0, -0.85, -1.55]],
  ], 0x7dd3fc);
  holoRoot.add(constNorth.lines);

  // 模式 2：阿斯拉星轨（八芒星黄金几何阵列 + 斜交星弧）
  const asraChains = [];
  const octA = [];
  const octB = [];
  for (let i = 0; i <= 4; i++) {
    const a1 = (i / 4) * Math.PI * 2;
    const a2 = a1 + Math.PI * 0.25;
    octA.push([Math.cos(a1) * 3.4, Math.sin(a1) * 1.55, Math.sin(a1 * 2) * 1.1]);
    octB.push([Math.cos(a2) * 3.4, Math.sin(a2) * 1.55, -Math.sin(a2 * 2) * 1.1]);
  }
  asraChains.push(octA, octB, [[-3.8, 0, 0], [0, 1.9, 0], [3.8, 0, 0], [0, -1.6, 0], [-3.8, 0, 0]]);
  const constAsra = buildConstellationLines(asraChains, 0xfde68a);
  constAsra.mat.opacity = 0.0;
  holoRoot.add(constAsra.lines);

  // 260 颗动态闪烁 3D 星辰点群（围绕全息星穹球壳）
  const holoStarCount = 260;
  const holoStarPos = new Float32Array(holoStarCount * 3);
  const holoStarCol = new Float32Array(holoStarCount * 3);
  const paletteStars = [new THREE.Color(0xe0f2fe), new THREE.Color(0x60a5fa), new THREE.Color(0xfde68a)];
  for (let i = 0; i < holoStarCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = (Math.random() - 0.5) * Math.PI * 0.72;
    const rad = 1.2 + Math.random() * 3.15;
    holoStarPos[i * 3] = Math.cos(phi) * Math.cos(theta) * rad;
    holoStarPos[i * 3 + 1] = Math.sin(phi) * rad * 0.55;
    holoStarPos[i * 3 + 2] = Math.cos(phi) * Math.sin(theta) * rad;
    const sc = paletteStars[i % paletteStars.length];
    holoStarCol[i * 3] = sc.r;
    holoStarCol[i * 3 + 1] = sc.g;
    holoStarCol[i * 3 + 2] = sc.b;
  }
  const holoStarGeo = tracker.geo(new THREE.BufferGeometry());
  holoStarGeo.setAttribute('position', new THREE.BufferAttribute(holoStarPos, 3));
  holoStarGeo.setAttribute('color', new THREE.BufferAttribute(holoStarCol, 3));
  const holoStarMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    size: 0.28,
    vertexColors: true,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const holoStars = new THREE.Points(holoStarGeo, holoStarMat);
  holoRoot.add(holoStars);

  // --------------------------------------------------------------------------
  // 2.3 宏伟公爵书桌（雕花侧板与前挡板 + 压花皮面镶金桌垫 + 桌上黄铜地球仪/浑天仪 + 雕花羽毛笔墨水瓶）
  // --------------------------------------------------------------------------
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-6.4, 0, -2.65);
  root.add(deskGroup);

  // 三阶斜角雕花胡桃木桌面（校准高度 top=0.855m 契合 1.65m 角色比例）+ 翡翠绿压花皮面镶金桌垫 + 四角古铜包角
  const deskTopShape = new THREE.Shape();
  deskTopShape.moveTo(-1.64, -0.68);
  deskTopShape.lineTo(1.64, -0.68);
  deskTopShape.quadraticCurveTo(1.68, -0.68, 1.68, -0.64);
  deskTopShape.lineTo(1.68, 0.64);
  deskTopShape.quadraticCurveTo(1.68, 0.68, 1.64, 0.68);
  deskTopShape.lineTo(-1.64, 0.68);
  deskTopShape.quadraticCurveTo(-1.68, 0.68, -1.68, 0.64);
  deskTopShape.lineTo(-1.68, -0.64);
  deskTopShape.quadraticCurveTo(-1.68, -0.68, -1.64, -0.68);
  const deskTopGeo = tracker.geo(new THREE.ExtrudeGeometry(deskTopShape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 10,
  }));
  deskTopGeo.rotateX(Math.PI * 0.5);
  deskTopGeo.translate(0, 0.036, 0);
  const deskTop = new THREE.Mesh(deskTopGeo, walnutMat);
  deskTop.position.y = 0.80;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  const deskEdgeSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.048, 1.32)), darkOakMat);
  deskEdgeSub.position.y = 0.728;
  const deskEdgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.30, 0.018, 1.36)), antiqueBrassMat);
  deskEdgeGold.position.y = 0.755;
  const leatherInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.020, 1.02)), greenLeatherMat);
  leatherInlay.position.y = 0.862;
  leatherInlay.receiveShadow = true;
  const goldTrimDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.82, 0.016, 1.09)), brassMat);
  goldTrimDesk.position.y = 0.856;
  deskGroup.add(deskTop, deskEdgeSub, deskEdgeGold, leatherInlay, goldTrimDesk);

  // 桌面四角古铜护角饰件
  const deskCornerGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.108, 0.18));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const cg = new THREE.Mesh(deskCornerGeo, antiqueBrassMat);
    cg.position.set(sx * 1.61, 0.80, sz * 0.64);
    deskGroup.add(cg);
  });

  // 正面面向玩家的宏伟雕花前挡板（Modesty Front Panel：3 格拱顶雕花凹框 + 竖向凹槽细柱 + 公爵府鎏金盾徽）
  const modestyBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.64, 0.09)), walnutMat);
  modestyBack.position.set(0, 0.40, 0.44);
  const modestyPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.10, 0.14)), darkOakMat);
  modestyPlinth.position.set(0, 0.055, 0.46);
  const modestyCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.54, 0.042, 0.125)), antiqueBrassMat);
  modestyCap.position.set(0, 0.70, 0.455);
  deskGroup.add(modestyBack, modestyPlinth, modestyCap);
  const makeArchFrameGeo = (pw, ph) => {
    const outer = new THREE.Shape();
    const hw = pw * 0.5, hh = ph * 0.5;
    outer.moveTo(-hw, -hh);
    outer.lineTo(hw, -hh);
    outer.lineTo(hw, hh - 0.09);
    outer.quadraticCurveTo(hw, hh, 0, hh + 0.03);
    outer.quadraticCurveTo(-hw, hh, -hw, hh - 0.09);
    outer.closePath();
    const hole = new THREE.Path();
    const iw = hw - 0.036, ih = hh - 0.036;
    hole.moveTo(-iw, -ih);
    hole.lineTo(iw, -ih);
    hole.lineTo(iw, ih - 0.075);
    hole.quadraticCurveTo(iw, ih - 0.008, 0, ih + 0.008);
    hole.quadraticCurveTo(-iw, ih - 0.008, -iw, ih - 0.075);
    hole.closePath();
    outer.holes.push(hole);
    return tracker.geo(new THREE.ExtrudeGeometry(outer, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 14,
    }));
  };
  [-0.48, 0, 0.48].forEach((mx, mIdx) => {
    const pw = mIdx === 1 ? 0.48 : 0.36;
    const pFrame = new THREE.Mesh(makeArchFrameGeo(pw + 0.04, 0.46), antiqueBrassMat);
    pFrame.position.set(mx, 0.40, 0.485);
    const pRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw - 0.02, 0.41, 0.026)), darkOakMat);
    pRecess.position.set(mx, 0.395, 0.488);
    deskGroup.add(pFrame, pRecess);
  });
  [-0.255, 0.255].forEach((px) => {
    const dividerFlute = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.56, 10)), warmOakMat);
    dividerFlute.position.set(px, 0.40, 0.495);
    deskGroup.add(dividerFlute);
  });
  const deskFrontShield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.075, 0.045, 6)), brassMat);
  deskFrontShield.rotation.x = Math.PI * 0.5;
  deskFrontShield.position.set(0, 0.41, 0.515);
  const deskFrontGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.060, 0)), velvetBlueMat);
  deskFrontGem.scale.set(1, 1.25, 0.45);
  deskFrontGem.position.set(0, 0.41, 0.542);
  deskGroup.add(deskFrontShield, deskFrontGem);

  // 两侧雕花抽屉柜 + 8 根 Lathe 车花角柱 + 3D 雕花侧板 + 阶梯底座 + 古铜提环拉手
  const deskMiniPilGeo = makeSafeLathe([
    [0.036, 0.0], [0.046, 0.06], [0.032, 0.16], [0.042, 0.34], [0.032, 0.52], [0.050, 0.64],
  ], 10);
  const bailPullGeo = tracker.geo(new THREE.TorusGeometry(0.062, 0.012, 6, 12, Math.PI));
  [-1.14, 1.14].forEach((dx) => {
    const sign = dx > 0 ? 1 : -1;
    const cab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.9, 0.66, 1.22)), darkOakMat);
    cab.position.set(dx, 0.40, 0);
    cab.castShadow = true;
    const pedFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.0, 0.10, 1.32)), walnutMat);
    pedFoot.position.set(dx, 0.05, 0);
    deskGroup.add(cab, pedFoot);

    // 两侧外露雕花侧板（3D 凹框 + 金珠线）
    const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.035, 0.46, 0.96)), antiqueBrassMat);
    sideGold.position.set(dx + sign * 0.455, 0.41, 0);
    const sideInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.39, 0.88)), walnutMat);
    sideInset.position.set(dx + sign * 0.462, 0.41, 0);
    deskGroup.add(sideGold, sideInset);

    // 抽屉柜四角车花胡桃木细壁柱
    [[-0.43, -0.59], [0.43, -0.59], [-0.43, 0.59], [0.43, 0.59]].forEach(([ox, oz]) => {
      const mp = new THREE.Mesh(deskMiniPilGeo, warmOakMat);
      mp.position.set(dx + ox, 0.09, oz);
      deskGroup.add(mp);
    });

    // 正面 3 层雕花抽屉面板 + 鎏金镶边 + 弧形古铜提环拉手
    [0.21, 0.415, 0.62].forEach((hy) => {
      const dTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.155, 0.03)), antiqueBrassMat);
      dTrim.position.set(dx, hy, 0.612);
      const dFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.125, 0.04)), walnutMat);
      dFace.position.set(dx, hy, 0.62);
      const escutcheon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.052, 0.014)), brassMat);
      escutcheon.position.set(dx, hy, 0.644);
      const bail = new THREE.Mesh(bailPullGeo, brassMat);
      bail.rotation.z = Math.PI;
      bail.rotation.x = 0.35;
      bail.position.set(dx, hy - 0.005, 0.654);
      deskGroup.add(dTrim, dFace, escutcheon, bail);
    });
  });

  // 桌面细节①：精工黄铜祖母绿套料玻璃罩银行家台灯（双叉铜臂 + 梯弧绿玻璃罩 + 暖白内衬 + 铜拉链开关）
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.98, 0.86, -0.26);
  deskGroup.add(lampGroup);

  const lampFoot = new THREE.Mesh(
    makeSafeLathe([
      [0.175, 0], [0.175, 0.024], [0.148, 0.042], [0.125, 0.056],
      [0.068, 0.088], [0.036, 0.128], [0.048, 0.145], [0.03, 0.165],
    ], 24),
    antiqueBrassMat
  );
  const lampStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.028, 0.38, 14)), brassMat);
  lampStem.position.y = 0.33;
  // 双叉弯臂支架与调节旋钮
  [-0.17, 0.17].forEach((sideX) => {
    const yoke = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.44, 0),
      new THREE.Vector3(sideX * 0.65, 0.49, 0.02),
      new THREE.Vector3(sideX, 0.56, 0.055),
    ]);
    const yMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(yoke, 12, 0.011, 8, false)), brassMat);
    const knob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 10)), antiqueBrassMat);
    knob.rotation.z = Math.PI * 0.5;
    knob.position.set(sideX * 1.08, 0.56, 0.055);
    lampGroup.add(yMesh, knob);
  });
  // 真实梯弧形深祖母绿套料玻璃罩（ExtrudeGeometry）+ 暖象牙内反射面
  const shadeShape = new THREE.Shape();
  shadeShape.moveTo(-0.13, -0.05);
  shadeShape.quadraticCurveTo(-0.11, 0.085, 0.0, 0.095);
  shadeShape.quadraticCurveTo(0.11, 0.085, 0.13, -0.05);
  shadeShape.lineTo(0.11, -0.05);
  shadeShape.quadraticCurveTo(0.092, 0.064, 0.0, 0.074);
  shadeShape.quadraticCurveTo(-0.092, 0.064, -0.11, -0.05);
  shadeShape.closePath();
  const bankerShadeGeo = tracker.geo(new THREE.ExtrudeGeometry(shadeShape, {
    depth: 0.33,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  bankerShadeGeo.rotateY(Math.PI * 0.5);
  bankerShadeGeo.translate(-0.165, 0, 0);
  const lampShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x0f5c3a,
    emissive: 0x157347,
    emissiveIntensity: 0.34,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  }));
  const lampShade = new THREE.Mesh(bankerShadeGeo, lampShadeMat);
  lampShade.rotation.x = 0.22;
  lampShade.position.set(0.0, 0.57, 0.06);
  const lampInnerGlow = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe8b0 }))
  );
  lampInnerGlow.rotation.z = Math.PI * 0.5;
  lampInnerGlow.position.set(0.0, 0.545, 0.068);
  // 下垂细铜珠拉链与橡果坠
  const pullChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6)), brassMat);
  pullChain.position.set(0.07, 0.45, 0.05);
  const pullAcorn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 8)), brassMat);
  pullAcorn.scale.set(0.85, 1.35, 0.85);
  pullAcorn.position.set(0.07, 0.375, 0.05);
  const deskLampLight = new THREE.PointLight(0xffcf78, 1.25, 8.5, 1.6);
  deskLampLight.position.set(0.12, 0.62, 0.18);
  lampGroup.add(lampFoot, lampStem, lampShade, lampInnerGlow, pullChain, pullAcorn, deskLampLight);

  // 桌面细节②：绯红火漆密信（3 封信笺 + 立体火漆印，交互时信笺悬展）
  const letterHeroGroup = new THREE.Group();
  letterHeroGroup.position.set(-0.04, 0.876, 0.14);
  deskGroup.add(letterHeroGroup);

  const heroLetterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf2dc,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.05,
    roughness: 0.72,
  }));
  const heroLetter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.014, 0.3)), heroLetterMat);
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.25,
    roughness: 0.28,
  }));
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 0.022, 12)), waxSealMat);
  waxSeal.position.set(0.0, 0.015, 0.03);
  letterHeroGroup.add(heroLetter, waxSeal);

  // 旁侧两封叠加信封与黄铜火漆印章
  [-0.36, 0.3].forEach((lx, i) => {
    const envMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.016, 0.22)), parchmentMat);
    envMesh.position.set(lx, 0.872, -0.08 + i * 0.14);
    envMesh.rotation.y = (i - 0.5) * 0.32;
    const dot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.035, 0.018, 10)), waxSealMat);
    dot.position.set(lx, 0.884, -0.08 + i * 0.14);
    deskGroup.add(envMesh, dot);
  });

  // 桌面细节③：雕花黄铜墨水砚台 + Lathe 多面切晶蓝墨水瓶 + 弯曲真羽翎雪白鹅毛笔
  const inkstandGroup = new THREE.Group();
  inkstandGroup.position.set(0.52, 0.865, -0.24);
  deskGroup.add(inkstandGroup);

  const inkTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.028, 0.22)), antiqueBrassMat);
  inkTray.position.y = 0.014;
  const inkTrayInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.33, 0.032, 0.17)), walnutMat);
  inkTrayInset.position.y = 0.016;
  const inkBottleGeo = makeSafeLathe([
    [0.058, 0.0], [0.064, 0.022], [0.06, 0.072], [0.032, 0.098], [0.036, 0.12], [0.026, 0.128],
  ], 10);
  const inkBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x0f2147,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  }));
  const inkwell = new THREE.Mesh(inkBottleGeo, inkBottleMat);
  inkwell.position.set(-0.07, 0.028, -0.01);
  const inkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.008, 6, 12)), brassMat);
  inkCollar.rotation.x = Math.PI * 0.5;
  inkCollar.position.set(-0.07, 0.138, -0.01);
  const inkLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 10)), brassMat);
  inkLid.position.set(-0.105, 0.155, -0.01);
  inkLid.rotation.z = 1.05; // 优雅掀开的小铜盖
  // 配套黄铜火漆印章座
  const sealHandle = new THREE.Mesh(
    makeSafeLathe([[0.036, 0], [0.032, 0.02], [0.018, 0.06], [0.03, 0.105], [0.014, 0.135]], 10),
    brassMat
  );
  sealHandle.position.set(0.095, 0.028, 0.01);
  inkstandGroup.add(inkTray, inkTrayInset, inkwell, inkCollar, inkLid, sealHandle);

  // 弯曲笔杆 + 镀金笔尖 + 真实弧形羽片雪白鹅毛笔
  const quillGroup = new THREE.Group();
  quillGroup.position.set(-0.07, 0.125, -0.01);
  quillGroup.rotation.set(0.12, 0.24, -0.34);
  const quillSpineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0),
    new THREE.Vector3(0.008, 0.12, 0),
    new THREE.Vector3(0.042, 0.28, 0.01),
    new THREE.Vector3(0.11, 0.44, 0.02),
  ]);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(quillSpineCurve, 14, 0.007, 6, false)), parchmentMat);
  const quillNib = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.011, 0.052, 6)), brassMat);
  quillNib.rotation.x = Math.PI;
  quillNib.position.y = -0.035;
  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(0.01, 0.12);
  vaneShape.quadraticCurveTo(-0.055, 0.22, -0.022, 0.34);
  vaneShape.quadraticCurveTo(0.04, 0.45, 0.12, 0.47);
  vaneShape.quadraticCurveTo(0.135, 0.36, 0.09, 0.26);
  vaneShape.lineTo(0.065, 0.25);
  vaneShape.lineTo(0.082, 0.22);
  vaneShape.quadraticCurveTo(0.045, 0.15, 0.01, 0.12);
  vaneShape.closePath();
  const quillVane = new THREE.Mesh(
    tracker.geo(new THREE.ShapeGeometry(vaneShape, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, side: THREE.DoubleSide }))
  );
  quillGroup.add(quillShaft, quillNib, quillVane);
  inkstandGroup.add(quillGroup);

  // 桌面细节④：精雕桌上黄铜地球仪 / 迷你浑天仪（Lathe 铜座 + 子午环 + 黄道刻度圈 + 缓慢自转古旧地球仪）
  const deskGlobeRoot = new THREE.Group();
  deskGlobeRoot.position.set(1.06, 0.862, 0.24);
  deskGroup.add(deskGlobeRoot);

  const globeBaseGeo = makeSafeLathe([
    [0.145, 0.0], [0.145, 0.02], [0.115, 0.04], [0.055, 0.068], [0.034, 0.135], [0.056, 0.17], [0.036, 0.195],
  ], 16);
  const globeStand = new THREE.Mesh(globeBaseGeo, brassMat);
  const globeMeridian = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.016, 8, 28)), brassMat);
  globeMeridian.position.y = 0.43;
  const globeHorizon = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.018, 8, 28)), antiqueBrassMat);
  globeHorizon.rotation.x = Math.PI * 0.5;
  globeHorizon.position.y = 0.43;
  // 4 根黄铜曲臂托承地平刻度环
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.012, 0.3, 6)), brassMat);
    arm.position.set(Math.cos(a) * 0.15, 0.31, Math.sin(a) * 0.15);
    arm.rotation.z = -Math.cos(a) * 0.72;
    arm.rotation.x = Math.sin(a) * 0.72;
    deskGlobeRoot.add(arm);
  }
  const globeTiltGroup = new THREE.Group();
  globeTiltGroup.position.y = 0.43;
  globeTiltGroup.rotation.z = -0.41; // 真实 23.5° 黄赤交角
  const globeAxis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.52, 8)), brassMat);
  const deskGlobeMesh = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.205, 22, 18)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: antiqueGlobeTex,
      roughness: 0.36,
      metalness: 0.12,
    }))
  );
  const globeEcliptic = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.222, 0.009, 6, 24)), brassMat);
  globeEcliptic.rotation.x = Math.PI * 0.5 + 0.35;
  globeTiltGroup.add(globeAxis, deskGlobeMesh, globeEcliptic);
  deskGlobeRoot.add(globeStand, globeMeridian, globeHorizon, globeTiltGroup);

  // 小型青铜星砂沙漏与银质拆信刀
  const hourglass = new THREE.Group();
  hourglass.position.set(0.6, 0.86, 0.34);
  const hgCapB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.072, 0.025, 10)), antiqueBrassMat);
  hgCapB.position.y = 0.014;
  const hgCapT = hgCapB.clone();
  hgCapT.position.y = 0.26;
  const hgGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.2,
    roughness: 0.1,
    transparent: true,
    opacity: 0.72,
  }));
  const hgConeB = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.12, 10)), hgGlassMat);
  hgConeB.position.y = 0.08;
  const hgConeT = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.12, 10)), hgGlassMat);
  hgConeT.rotation.x = Math.PI;
  hgConeT.position.y = 0.195;
  // 补建 3 根纤细黄铜沙漏立柱，消除顶底盖悬空
  const hgPillarGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.246, 6));
  for (let hp = 0; hp < 3; hp++) {
    const ha = (hp / 3) * Math.PI * 2;
    const pil = new THREE.Mesh(hgPillarGeo, brassMat);
    pil.position.set(Math.cos(ha) * 0.056, 0.137, Math.sin(ha) * 0.056);
    hourglass.add(pil);
  }
  hourglass.add(hgCapB, hgCapT, hgConeB, hgConeT);
  const letterOpener = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, 0.012, 0.028)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.9 }))
  );
  letterOpener.position.set(0.26, 0.872, 0.36);
  letterOpener.rotation.y = -0.35;
  deskGroup.add(hourglass, letterOpener);

  // 典雅低饱和古籍精装构造器（覆皮硬壳 + 内凹羊皮书页 + 圆脊 + 烫金脊棱，绝非高饱和乐高方块！）
  function buildHeirloomFolio(w, h, d, colHex) {
    const fg = new THREE.Group();
    const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: colHex,
      roughness: 0.66,
      metalness: 0.05,
    }));
    const boardT = Math.min(0.012, h * 0.18);
    const botCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, boardT, d)), coverMat);
    botCover.position.y = boardT * 0.5;
    const topCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, boardT, d)), coverMat);
    topCover.position.y = h - boardT * 0.5;
    const pageBlk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.02, h - boardT * 1.9, d - 0.024)), parchmentMat);
    pageBlk.position.set(0.006, h * 0.5, 0);
    const spine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(h * 0.5, h * 0.5, d, 10)), coverMat);
    spine.rotation.x = Math.PI * 0.5;
    spine.position.set(-w * 0.5, h * 0.5, 0);
    fg.add(botCover, topCover, pageBlk, spine);
    // 书脊 3 道微凸古铜烫金脊环
    [-d * 0.3, 0, d * 0.3].forEach((sz) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(h * 0.505, 0.004, 6, 12, Math.PI)), antiqueBrassMat);
      band.rotation.z = Math.PI * 0.5;
      band.position.set(-w * 0.5, h * 0.5, sz);
      fg.add(band);
    });
    return fg;
  }

  // 书案右后典雅精装法典摞 + 绑红带羊皮卷轴
  const deskBookCols = [0x243656, 0x522528, 0x263f31];
  let deskStackY = 0.862;
  deskBookCols.forEach((col, i) => {
    const bh = 0.068 - i * 0.005;
    const bk = buildHeirloomFolio(0.44 - i * 0.03, bh, 0.32 - i * 0.015, col);
    bk.position.set(1.12, deskStackY, -0.26);
    bk.rotation.y = 0.14 * (i - 1);
    deskGroup.add(bk);
    deskStackY += bh;
  });
  // 精巧细羊皮卷轴（收细直径至 0.024m 搭配暗红丝带与胡桃木轴端，告别粗白擀面杖）
  const agedScrollMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d6b4,
    roughness: 0.84,
    metalness: 0.02,
  }));
  for (let r = 0; r < 2; r++) {
    const scrollG = new THREE.Group();
    scrollG.position.set(-0.62, 0.888 + r * 0.044, 0.24 - r * 0.075);
    scrollG.rotation.y = 0.25 + r * 0.18;
    const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 12)), agedScrollMat);
    scroll.rotation.z = Math.PI * 0.5;
    const ribbon = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.027, 0.027, 0.034, 12)), waxSealMat);
    ribbon.rotation.z = Math.PI * 0.5;
    [-0.185, 0.185].forEach((ex) => {
      const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), antiqueBrassMat);
      cap.position.x = ex;
      scrollG.add(cap);
    });
    scrollG.add(scroll, ribbon);
    deskGroup.add(scrollG);
  }

  // 公爵深蓝真皮/丝绒菱格拉扣高背扶手椅（精确后退至 z=-3.76 并按 0.92×0.86×0.92 校准人体工学比例，彻底消灭扶手扎穿书桌前裙！）
  const chairVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3.6, 3.6, 0.42),
    color: 0x152b59,
    roughness: 0.86,
    metalness: 0.02,
  }));
  const chairBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8c6c34,
    roughness: 0.56,
    metalness: 0.52,
  }));
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-6.4, 0, -3.76);
  chairGroup.scale.set(0.92, 0.86, 0.92);
  root.add(chairGroup);
  const cSeatFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.14, 0.90)), walnutMat);
  cSeatFrame.position.y = 0.46;
  // 饱满微鼓座垫
  const cSeatGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.18, 0.82, 8, 4, 8));
  {
    const sp = cSeatGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const sx = sp.getX(i), sy = sp.getY(i), sz = sp.getZ(i);
      if (sy > 0) {
        const u = Math.max(0, 1 - Math.pow(sx / 0.46, 2));
        const v = Math.max(0, 1 - Math.pow(sz / 0.41, 2));
        sp.setY(i, sy + u * v * 0.045);
      }
    }
    sp.needsUpdate = true;
    cSeatGeo.computeVertexNormals();
  }
  const cSeat = new THREE.Mesh(cSeatGeo, chairVelvetMat);
  cSeat.position.y = 0.56;

  // 真皮软包立体鼓包靠背（总厚 0.24m，正面饱满枕形鼓胀 + 10 处拉扣微凹褶皱，侧视/斜视皆厚实丰满！）
  const cBackGeo = tracker.geo(new THREE.BoxGeometry(0.88, 1.24, 0.20, 14, 18, 4));
  {
    const bp = cBackGeo.attributes.position;
    const tuftCoords = [
      [-0.26, -0.36], [0, -0.36], [0.26, -0.36],
      [-0.14, -0.12], [0.14, -0.12],
      [-0.26, 0.12], [0, 0.12], [0.26, 0.12],
      [-0.14, 0.36], [0.14, 0.36],
    ];
    for (let i = 0; i < bp.count; i++) {
      const bx = bp.getX(i), by = bp.getY(i), bz = bp.getZ(i);
      const u = Math.cos((bx / 0.44) * Math.PI * 0.5);
      const v = Math.cos((by / 0.62) * Math.PI * 0.5);
      if (bz > 0.02) {
        let dimple = 0;
        for (let t = 0; t < tuftCoords.length; t++) {
          const dist = Math.hypot(bx - tuftCoords[t][0], by - tuftCoords[t][1]);
          dimple += Math.exp(-(dist * dist) / 0.0085) * 0.028;
        }
        bp.setZ(i, bz + Math.max(0, u * v) * 0.088 - dimple);
      } else if (bz < -0.02) {
        bp.setZ(i, bz - Math.max(0, u * v) * 0.022);
      }
    }
    bp.needsUpdate = true;
    cBackGeo.computeVertexNormals();
  }
  const cBack = new THREE.Mesh(cBackGeo, chairVelvetMat);
  cBack.position.set(0, 1.22, -0.34);
  cBack.castShadow = true;

  // 立体雕刻厚胡桃木外框（左右厚立柱 + 上下实体横枋 + 背面立体凹凸木雕板 + 双层倒角巴洛克波浪拱冠）
  const cBackWoodGroup = new THREE.Group();
  cBackWoodGroup.position.set(0, 0, -0.40);
  const cBackPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.32, 0.085)), walnutMat);
  cBackPanel.position.set(0, 1.22, -0.045);
  const cBackPanelInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 1.08, 0.045)), darkOakMat);
  cBackPanelInset.position.set(0, 1.22, -0.088);
  const cBackStileGeo = tracker.geo(new THREE.BoxGeometry(0.115, 1.44, 0.165));
  const cBackStileBeadGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.040, 1.38, 10));
  [-0.48, 0.48].forEach((sx) => {
    const stile = new THREE.Mesh(cBackStileGeo, walnutMat);
    stile.position.set(sx, 1.24, 0.01);
    const bead = new THREE.Mesh(cBackStileBeadGeo, warmOakMat);
    bead.position.set(sx * 1.04, 1.24, 0.085);
    cBackWoodGroup.add(stile, bead);
  });
  const cBackTopRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.125, 0.175)), walnutMat);
  cBackTopRail.position.set(0, 1.90, 0.01);
  const cBackBotRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.11, 0.16)), walnutMat);
  cBackBotRail.position.set(0, 0.58, 0.01);
  const cBackGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 1.26, 0.038)), chairBronzeMat);
  cBackGoldTrim.position.set(0, 1.22, 0.068);
  cBackWoodGroup.add(cBackPanel, cBackPanelInset, cBackTopRail, cBackBotRail, cBackGoldTrim);

  // 靠背 10 颗切斯特菲尔德深陷拉扣 + 哑光古铜泡钉装饰（严格贴合鼓包靠背曲率）
  const tuftButtonGeo = tracker.geo(new THREE.SphereGeometry(0.019, 10, 8));
  const tuftRingGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.007, 6, 12));
  const nailStudGeo = tracker.geo(new THREE.SphereGeometry(0.010, 6, 6));
  const tuftRows = [0.86, 1.10, 1.34, 1.58];
  tuftRows.forEach((ty, rIdx) => {
    const xs = rIdx % 2 === 0 ? [-0.26, 0, 0.26] : [-0.14, 0.14];
    xs.forEach((tx) => {
      const u = Math.cos((tx / 0.44) * Math.PI * 0.5);
      const v = Math.cos(((ty - 1.22) / 0.62) * Math.PI * 0.5);
      const zSurf = -0.24 + Math.max(0, u * v) * 0.088 - 0.022;
      const btn = new THREE.Mesh(tuftButtonGeo, chairBronzeMat);
      btn.scale.set(1, 1, 0.55);
      btn.position.set(tx, ty, zSurf);
      const ring = new THREE.Mesh(tuftRingGeo, velvetCurtainDeepMat);
      ring.position.set(tx, ty, zSurf - 0.005);
      chairGroup.add(btn, ring);
    });
  });
  for (let n = 0; n < 10; n++) {
    const ny = 0.70 + n * 0.115;
    [-0.435, 0.435].forEach((nx) => {
      const stud = new THREE.Mesh(nailStudGeo, chairBronzeMat);
      stud.position.set(nx, ny, -0.245);
      chairGroup.add(stud);
    });
  }

  // 实体立体雕刻巴洛克弓形木冠顶（ExtrudeGeometry 带倒角厚冠 + 鎏金拱肋 + 车花顶珠）
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-0.52, 0.0);
  crownShape.quadraticCurveTo(-0.46, 0.28, -0.22, 0.36);
  crownShape.quadraticCurveTo(0.0, 0.48, 0.22, 0.36);
  crownShape.quadraticCurveTo(0.46, 0.28, 0.52, 0.0);
  crownShape.closePath();
  const cCrownGeo = tracker.geo(new THREE.ExtrudeGeometry(crownShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 3,
    curveSegments: 20,
  }));
  cCrownGeo.translate(0, 0, -0.065);
  const cCrownMesh = new THREE.Mesh(cCrownGeo, walnutMat);
  cCrownMesh.position.set(0, 1.90, -0.39);
  const cArchGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.018, 8, 26, Math.PI)), chairBronzeMat);
  cArchGold.position.set(0, 1.88, -0.31);
  const cCrestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), chairBronzeMat);
  cCrestGem.scale.set(1.0, 1.25, 0.48);
  cCrestGem.position.set(0, 2.40, -0.36);
  [-0.51, 0.51].forEach((fx) => {
    const fin = new THREE.Mesh(
      makeSafeLathe([[0.044, 0], [0.060, 0.05], [0.036, 0.11], [0.056, 0.16], [0.008, 0.24]], 12),
      walnutMat
    );
    fin.position.set(fx, 1.94, -0.39);
    chairGroup.add(fin);
  });
  chairGroup.add(cSeatFrame, cSeat, cBack, cBackWoodGroup, cCrownMesh, cArchGold, cCrestGem);

  const dukeChairLegGeo = makeSafeLathe([
    [0.024, 0], [0.042, 0.05], [0.028, 0.15], [0.046, 0.28], [0.032, 0.42], [0.04, 0.46],
  ], 12);
  [-0.45, 0.45].forEach((cx) => {
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.095, 0.8)), walnutMat);
    arm.position.set(cx, 0.82, -0.02);
    const armPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.05, 0.56)), chairVelvetMat);
    armPad.position.set(cx, 0.88, -0.02);
    const armScroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 0.11, 12)), walnutMat);
    armScroll.rotation.z = Math.PI * 0.5;
    armScroll.position.set(cx, 0.82, 0.39);
    const armSup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.038, 0.34, 10)), warmOakMat);
    armSup.position.set(cx, 0.65, 0.3);
    const legF = new THREE.Mesh(dukeChairLegGeo, walnutMat);
    legF.position.set(cx, 0, 0.34);
    const legB = legF.clone(); legB.position.z = -0.34;
    chairGroup.add(arm, armPad, armScroll, armSup, legF, legB);
  });

  // --------------------------------------------------------------------------
  // 2.4 西侧雕花暖石壁炉（x = -11.55, z = -4.82）+ 初代公爵油画肖像 + 壁炉茶几
  //     接入凿石 PBR 粗糙度/法线微差（face 0.62..0.86 / 灰缝 0.96 哑光）彻底去塑料反光与死白烧穿！
  // --------------------------------------------------------------------------
  const hearthStonePbr = buildHearthStonePbr(THREE, tracker);
  const fireplace = H.createFireplace(tracker, { width: 2.5, height: 2.15, color: 0xc6beb2 });
  fireplace.group.position.set(-11.55, 0, -4.82);
  let fireplaceLight = null;
  let fireplaceEmberMat = null;
  fireplace.group.traverse((obj) => {
    if (obj.isPointLight) {
      fireplaceLight = obj;
      obj.color.setHex(0xff7a2a);
      obj.distance = 11.5;
      obj.decay = 1.8;
      obj.intensity = 1.65;
      obj.position.set(0, 0.78, 0.62);
    } else if (obj.isMesh && obj.material) {
      const m = obj.material;
      if (m.isMeshStandardMaterial) {
        if (m.emissive && m.emissive.getHex() === 0xff4500) {
          fireplaceEmberMat = m;
          m.emissiveIntensity = 1.05;
        } else if (m.metalness < 0.25 && m.color && (m.color.r + m.color.g + m.color.b) > 1.35) {
          // 暖石壁炉本体绑定凿石法线与哑光-微缎面粗糙度分布（杜绝均匀塑料感与火光打穿）
          m.normalMap = hearthStonePbr.normalMap;
          m.normalScale = new THREE.Vector2(0.48, 0.48);
          m.roughnessMap = hearthStonePbr.roughnessMap;
          m.roughness = 1.0;
          m.metalness = 0.02;
          m.envMapIntensity = 0.46;
          m.needsUpdate = true;
        } else if (m.metalness > 0.7) {
          m.roughness = Math.max(0.42, m.roughness || 0.42);
        }
      } else if (m.isMeshBasicMaterial && m.blending === THREE.AdditiveBlending) {
        // 压实自带火焰层次（兼容单跑不烧白）
        if (m.color && m.color.getHex() === 0xffe48a) {
          m.color.setHex(0xffb84d);
          m.opacity = 0.62;
        } else {
          m.opacity = Math.min(0.68, m.opacity || 0.68);
        }
      }
    }
  });
  root.add(fireplace.group);

  // 壁炉火星飞舞粒子（48 颗，拨火时瞬间爆发！）
  const emberCount = 48;
  const emberPosArr = new Float32Array(emberCount * 3);
  const emberData = [];
  for (let i = 0; i < emberCount; i++) {
    emberPosArr[i * 3] = -11.55 + (Math.random() - 0.5) * 1.1;
    emberPosArr[i * 3 + 1] = 0.4 + Math.random() * 1.6;
    emberPosArr[i * 3 + 2] = -4.5 + (Math.random() - 0.5) * 0.4;
    emberData.push({ spd: 0.45 + Math.random() * 0.9, phase: Math.random() * Math.PI * 2 });
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPosArr, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffa94d,
    size: 0.16,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  root.add(emberPoints);

  // 壁炉上方祖先大幅油画（初代维斯特利亚公爵，专用沉稳哑光古铜框彻底防底部正中死白烧穿）+ 两侧祖先肖像画
  const hearthPortraitFrameMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.28),
    color: 0x9b773c,
    roughness: 0.54,
    metalness: 0.58,
  }));
  function createFramedPortrait(seed, w, h, frameMat = antiqueBrassMat) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.24, h + 0.24, 0.1)), frameMat);
    const pTex = worldTex.portraitCanvas(seed);
    const canvasMesh = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(w, h)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: pTex,
        ...(pTex?.userData?.normalMap
          ? { normalMap: pTex.userData.normalMap, normalScale: new THREE.Vector2(0.18, 0.18) }
          : safePbr('tapestry', 4.0, 5.2, 0.16)),
        color: 0xffffff,
        roughness: 0.58,
        metalness: 0.03,
      }))
    );
    canvasMesh.position.z = 0.06;
    g.add(frame, canvasMesh);
    return g;
  }

  const heroPortrait = createFramedPortrait(1, 1.35, 1.75, hearthPortraitFrameMat);
  heroPortrait.position.set(-11.55, 3.35, -5.25);
  root.add(heroPortrait);

  const sidePortraitL = createFramedPortrait(2, 1.05, 1.38);
  sidePortraitL.position.set(-16.95, 3.25, -2.5);
  sidePortraitL.rotation.y = Math.PI * 0.5;
  const sidePortraitR = createFramedPortrait(3, 1.05, 1.38);
  sidePortraitR.position.set(16.95, 3.25, -2.5);
  sidePortraitR.rotation.y = -Math.PI * 0.5;
  root.add(sidePortraitL, sidePortraitR);

  // 壁炉前精雕圆茶几与纯银雕花茶具组（微外移至 -12.25, -2.85 与左蒂芙尼落地灯罩拉出清晰呼吸间距！）
  const teaTable = new THREE.Group();
  teaTable.position.set(-12.25, 0, -2.85);
  root.add(teaTable);
  const ttTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.52, 0.07, 22)), walnutMat);
  ttTop.position.y = 0.66;
  const ttRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.012, 8, 28)), antiqueBrassMat);
  ttRim.rotation.x = Math.PI * 0.5;
  ttRim.position.y = 0.692;
  const ttStem = new THREE.Mesh(makeSafeLathe([
    [0.002, 0.0], [0.34, 0.0], [0.32, 0.04], [0.16, 0.09], [0.085, 0.24], [0.115, 0.34], [0.072, 0.46], [0.095, 0.63],
  ], 18), walnutMat);
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    roughness: 0.2,
    metalness: 0.88,
  }));
  const teaLiquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9a4814,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const salverTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.31, 0.014, 24)), silverMat);
  salverTray.position.set(0.0, 0.702, 0.02);
  const salverRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.335, 0.008, 6, 28)), antiqueBrassMat);
  salverRim.rotation.x = Math.PI * 0.5;
  salverRim.position.set(0.0, 0.71, 0.02);

  // 精雕纯银梨形茶壶（Lathe 壶身与壶盖 + 鹅颈壶嘴 + 卷耳把手 + 顶钮）
  const silverTeapot = new THREE.Group();
  silverTeapot.position.set(-0.11, 0.709, -0.01);
  silverTeapot.rotation.y = 0.38;
  const spBody = new THREE.Mesh(makeSafeLathe([
    [0.002, 0.0], [0.062, 0.0], [0.056, 0.016], [0.105, 0.055], [0.116, 0.102],
    [0.095, 0.148], [0.062, 0.174], [0.070, 0.186], [0.058, 0.194],
  ], 22), silverMat);
  const spLid = new THREE.Mesh(makeSafeLathe([
    [0.060, 0.188], [0.052, 0.212], [0.024, 0.228], [0.002, 0.232],
  ], 18), silverMat);
  const spFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 10, 10)), brassMat);
  spFinial.position.y = 0.244;
  const spBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.0045, 8, 24)), brassMat);
  spBand.rotation.x = Math.PI * 0.5;
  spBand.position.y = 0.102;
  const spSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.088, 0.062, 0),
    new THREE.Vector3(0.142, 0.084, 0),
    new THREE.Vector3(0.162, 0.148, 0),
    new THREE.Vector3(0.192, 0.182, 0),
  ]);
  const spSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spSpoutCurve, 16, 0.012, 10, false)), silverMat);
  const spHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, 0.166, 0),
    new THREE.Vector3(-0.148, 0.178, 0),
    new THREE.Vector3(-0.168, 0.114, 0),
    new THREE.Vector3(-0.136, 0.060, 0),
    new THREE.Vector3(-0.090, 0.054, 0),
  ]);
  const spHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spHandleCurve, 18, 0.0095, 8, false)), silverMat);
  silverTeapot.add(spBody, spLid, spFinial, spBand, spSpout, spHandle);

  // 配套雪瓷红茶杯与杯碟
  const teacupGroup = new THREE.Group();
  teacupGroup.position.set(0.15, 0.709, 0.09);
  const saucer = new THREE.Mesh(makeSafeLathe([
    [0.002, 0.0], [0.044, 0.0], [0.072, 0.009], [0.078, 0.015], [0.072, 0.017], [0.036, 0.006], [0.002, 0.005],
  ], 18), porcelainMat);
  const cupBody = new THREE.Mesh(makeSafeLathe([
    [0.002, 0.008], [0.032, 0.008], [0.044, 0.036], [0.052, 0.070], [0.048, 0.072], [0.042, 0.060], [0.002, 0.014],
  ], 16), porcelainMat);
  const cupTea = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.044, 14)), teaLiquidMat);
  cupTea.rotation.x = -Math.PI * 0.5;
  cupTea.position.y = 0.058;
  const cupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.050, 0.003, 6, 18)), brassMat);
  cupRim.rotation.x = Math.PI * 0.5;
  cupRim.position.y = 0.070;
  const cupEarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.048, 0.062, 0),
    new THREE.Vector3(0.074, 0.058, 0),
    new THREE.Vector3(0.072, 0.034, 0),
    new THREE.Vector3(0.042, 0.028, 0),
  ]);
  const cupEar = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cupEarCurve, 10, 0.0045, 6, false)), porcelainMat);
  teacupGroup.add(saucer, cupBody, cupTea, cupRim, cupEar);
  teaTable.add(ttTop, ttRim, ttStem, salverTray, salverRim, silverTeapot, teacupGroup);

  // --------------------------------------------------------------------------
  // 2.5 落地古典雪瓷花盆多分支室内观赏树、低饱和典雅古籍书摞、巴洛克弯臂多头黄铜烛台与前景低矮装饰
  //     彻底废除粗糙多面体西兰花球+直木棍，升级为多分支立体枝干 + H.createLayeredFoliageCluster 体积叶簇 + 腐殖土！
  // --------------------------------------------------------------------------
  const urnPotGeo = makeSafeLathe([
    [0.002, 0.0], [0.24, 0.0], [0.23, 0.05], [0.17, 0.11], [0.28, 0.24],
    [0.34, 0.38], [0.31, 0.48], [0.36, 0.55], [0.32, 0.58], [0.305, 0.50], [0.002, 0.50],
  ], 28);
  const wideBasinPotGeo = makeSafeLathe([
    [0.002, 0.0], [0.26, 0.0], [0.25, 0.06], [0.29, 0.16], [0.36, 0.30],
    [0.39, 0.42], [0.37, 0.48], [0.40, 0.52], [0.36, 0.54], [0.34, 0.47], [0.002, 0.47],
  ], 28);
  const urnSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a1b11,
    ...safePbr('walnut', 4.0, 4.0, 0.72),
    roughness: 0.96,
    metalness: 0.0,
  }));
  const mossClumpMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x35532c, roughness: 0.92 }));
  const plantBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x452d1d,
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...safePbr('walnut', 2.0, 4.0, 0.85),
    roughness: 0.86,
    metalness: 0.02,
  }));
  const oliveBloomMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.46 }));
  const studyUrnGlazeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6dfd2,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...safePbr('marble', 2.0, 2.0, 0.28),
    roughness: 0.36,
    metalness: 0.05,
  }));
  const urnSoilMoundGeo = makeSafeLathe([
    [0.32, 0.0], [0.30, 0.026], [0.21, 0.048], [0.10, 0.062], [0.002, 0.066],
  ], 22);
  const indoorPlantHandles = [];

  function createPottedPlant({
    scale = 1.0,
    variant = 'fiddle_oak',
    seed = 401,
    rotY = 0,
  } = {}) {
    const g = new THREE.Group();
    const isOlive = variant === 'olive_laurel';

    // 1) 差异化古典花盆：左侧采用经典高足温润奶釉瓷瓮+胡桃木雕花座，右侧采用宽腹矮脚古铜环托花钵
    if (isOlive) {
      const brassStandRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.022, 8, 28)), antiqueBrassMat);
      brassStandRing.rotation.x = Math.PI * 0.5;
      brassStandRing.position.y = 0.05;
      const pot = new THREE.Mesh(wideBasinPotGeo, carvedStoneMat);
      pot.position.y = 0.03;
      pot.castShadow = true;
      const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.382, 0.022, 8, 28)), antiqueBrassMat);
      potRim.rotation.x = Math.PI * 0.5;
      potRim.position.y = 0.54;
      const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.365, 0.014, 8, 28)), brassMat);
      potBand.rotation.x = Math.PI * 0.5;
      potBand.position.y = 0.34;
      g.add(brassStandRing, pot, potRim, potBand);
    } else {
      const woodPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.295, 0.06, 24)), walnutMat);
      woodPlinth.position.y = 0.03;
      const pot = new THREE.Mesh(urnPotGeo, studyUrnGlazeMat);
      pot.position.y = 0.05;
      pot.castShadow = true;
      const potFootRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.238, 0.018, 8, 28)), antiqueBrassMat);
      potFootRing.rotation.x = Math.PI * 0.5;
      potFootRing.position.y = 0.095;
      const potWaistBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.326, 0.012, 8, 28)), antiqueBrassMat);
      potWaistBand.rotation.x = Math.PI * 0.5;
      potWaistBand.position.y = 0.36;
      const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.348, 0.024, 8, 28)), brassMat);
      potRim.rotation.x = Math.PI * 0.5;
      potRim.position.y = 0.60;
      g.add(woodPlinth, pot, potFootRing, potWaistBand, potRim);
    }

    // 2) 有机腐殖土盆土隆丘 + 零星土壤颗粒与暗绿苔藓点缀
    const soilY = isOlive ? 0.49 : 0.54;
    const potSoil = new THREE.Mesh(urnSoilMoundGeo, urnSoilMat);
    potSoil.position.y = soilY;
    potSoil.scale.set(isOlive ? 1.06 : 0.96, 1.0, isOlive ? 1.06 : 0.96);
    g.add(potSoil);
    for (let m = 0; m < 7; m++) {
      const ma = (m / 7) * Math.PI * 2 + seed * 0.3;
      const mr = 0.08 + (m % 3) * 0.072;
      const clod = new THREE.Mesh(
        tracker.geo(new THREE.DodecahedronGeometry(0.024 + (m % 2) * 0.01, 0)),
        m % 3 === 0 ? mossClumpMat : urnSoilMat
      );
      clod.scale.set(1.25, 0.55, 1.15);
      clod.position.set(Math.cos(ma) * mr, soilY + 0.038 - mr * 0.08, Math.sin(ma) * mr);
      g.add(clod);
    }

    // 3) 多分支立体弯曲木质枝干（CatmullRomCurve3 + TubeGeometry，彻底取代直杆；收束右侧橄榄月桂左探半径防与烛台互插）
    const branchSpecs = isOlive
      ? [
          {
            pts: [[0, soilY + 0.03, 0], [0.05, 0.96, 0.03], [-0.02, 1.46, -0.02], [-0.08, 1.94, 0.04]],
            r: 0.046,
            canopy: { x: -0.08, y: 1.98, z: 0.04, w: 0.92, h: 0.84, d: 0.86, col: 0xb2d4bc, style: 'oak' },
          },
          {
            pts: [[0.04, 0.92, 0.02], [0.20, 1.24, 0.10], [0.36, 1.58, 0.14]],
            r: 0.030,
            canopy: { x: 0.38, y: 1.62, z: 0.14, w: 0.80, h: 0.70, d: 0.76, col: 0xc0dec8, style: 'oak' },
          },
          {
            pts: [[-0.02, 1.12, -0.02], [-0.16, 1.38, -0.14], [-0.24, 1.60, -0.18]],
            r: 0.026,
            canopy: { x: -0.26, y: 1.64, z: -0.18, w: 0.68, h: 0.62, d: 0.66, col: 0xa6cbb2, style: 'oak' },
          },
          {
            pts: [[0.01, 1.28, 0.0], [0.15, 1.64, -0.16], [0.22, 1.88, -0.20]],
            r: 0.022,
            canopy: { x: 0.24, y: 1.90, z: -0.20, w: 0.70, h: 0.60, d: 0.66, col: 0xbcdbc6, style: 'oak' },
          },
        ]
      : [
          {
            pts: [[0, soilY + 0.03, 0], [-0.04, 0.98, 0.02], [0.03, 1.48, -0.03], [0.07, 1.96, 0.02]],
            r: 0.048,
            canopy: { x: 0.08, y: 2.00, z: 0.02, w: 0.94, h: 0.80, d: 0.88, col: 0x9ec8a4, style: 'oak' },
          },
          {
            pts: [[-0.03, 1.02, 0.02], [-0.20, 1.32, 0.12], [-0.32, 1.58, 0.16]],
            r: 0.029,
            canopy: { x: -0.34, y: 1.62, z: 0.17, w: 0.74, h: 0.64, d: 0.70, col: 0x8eb995, style: 'oak' },
          },
          {
            pts: [[0.02, 1.16, -0.02], [0.19, 1.44, 0.10], [0.31, 1.68, 0.14]],
            r: 0.027,
            canopy: { x: 0.33, y: 1.70, z: 0.14, w: 0.72, h: 0.62, d: 0.68, col: 0xaad2ae, style: 'oak' },
          },
          {
            pts: [[0.0, 1.38, -0.02], [-0.14, 1.66, -0.16], [-0.21, 1.84, -0.22]],
            r: 0.022,
            canopy: { x: -0.22, y: 1.86, z: -0.22, w: 0.68, h: 0.58, d: 0.64, col: 0x94bf9b, style: 'oak' },
          },
        ];

    branchSpecs.forEach((bs, bIdx) => {
      const curve = new THREE.CatmullRomCurve3(bs.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const branchMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 14, bs.r, 8, false)), plantBarkMat);
      branchMesh.castShadow = true;
      g.add(branchMesh);

      // 每条分枝末梢挂载 H.createLayeredFoliageCluster 体积叶簇（丰满立体绝无西兰花球感）
      if (typeof H.createLayeredFoliageCluster === 'function') {
        const fc = H.createLayeredFoliageCluster(tracker, {
          variant: 'canopy',
          style: bs.canopy.style,
          width: bs.canopy.w,
          height: bs.canopy.h,
          depth: bs.canopy.d,
          layers: 7,
          color: bs.canopy.col,
          swayAmp: 0.015,
          withShadow: false,
          seed: seed + bIdx * 17,
        });
        fc.position.set(bs.canopy.x, bs.canopy.y, bs.canopy.z);
        g.add(fc);
        indoorPlantHandles.push({ handle: fc, phase: seed * 0.07 + bIdx * 1.1 });
      }
    });

    // 右侧橄榄月桂点缀数簇清雅雪白小花苞，左侧盆口添少量垂坠小叶，强化左右差异
    if (isOlive) {
      const bloomPts = [[-0.12, 2.04, 0.22], [0.38, 1.70, 0.28], [-0.24, 1.72, -0.04], [0.22, 1.96, -0.02]];
      const bloomGeo = tracker.geo(new THREE.SphereGeometry(0.032, 7, 6));
      bloomPts.forEach(([bx, by, bz]) => {
        const bl = new THREE.Mesh(bloomGeo, oliveBloomMat);
        bl.position.set(bx, by, bz);
        g.add(bl);
      });
    } else if (typeof H.createLayeredFoliageCluster === 'function') {
      const rimIvy = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'ivy',
        width: 0.56,
        height: 0.24,
        depth: 0.54,
        layers: 4,
        color: 0x9ac6a0,
        swayAmp: 0.010,
        withShadow: false,
        seed: seed + 99,
      });
      rimIvy.position.set(0.0, soilY + 0.02, 0.04);
      g.add(rimIvy);
      indoorPlantHandles.push({ handle: rimIvy, phase: seed * 0.11 });
    }

    g.rotation.y = rotY;
    g.scale.setScalar(scale);
    return g;
  }

  [
    { name: 'study_potted_plant_far_left', x: -15.22, z: -3.45, scale: 0.94, variant: 'fiddle_oak', seed: 401, rotY: 0.35 },
    // 中左观赏树收紧冠幅并移至 (-9.15, 0, -3.55) scale 0.86，彻底避开壁炉台(-9.95)、后墙书柜(-4.64)与书桌(-8.09)！
    { name: 'study_potted_plant_mid_left', x: -9.15, z: -3.55, scale: 0.86, variant: 'fiddle_oak', seed: 419, rotY: 0.52 },
    // R8：右景大盆栽向 +Z 微移（-3.85 -> -3.73, +0.12m），确保距后方书架（z=-4.48）留出 ~0.20m 呼吸净距，同时与右景三头黄铜烛台（x=9.86, z=-2.38）保持 >1.0m 安全距离，零穿模零烤叶！
    { name: 'study_potted_plant_right', x: 11.72, z: -3.73, scale: 0.86, variant: 'olive_laurel', seed: 433, rotY: -0.22 },
    // R8：最右侧大盆栽向 +Z 微移（-3.50 -> -3.40, +0.10m），确保距右后方书架与壁柱留出 >=0.27m 舒适空隙，0 贴擦！
    { name: 'study_potted_plant_far_right', x: 15.2, z: -3.40, scale: 1.00, variant: 'olive_laurel', seed: 449, rotY: 1.15 },
  ].forEach((cfg) => {
    const plant = createPottedPlant(cfg);
    plant.name = cfg.name;
    plant.position.set(cfg.x, 0, cfg.z);
    root.add(plant);
  });

  // 地面堆叠的低饱和典雅古籍书摞（覆皮硬壳 + 羊皮页边 + 圆脊烫金，告别墙角高饱和乐高书堆！）
  function createBookStack(count = 5, seed = 1) {
    const g = new THREE.Group();
    const cols = [0x4c2424, 0x243452, 0x273e30, 0x523925, 0x3f342c, 0x614c35];
    let accY = 0;
    for (let i = 0; i < count; i++) {
      const w = 0.44 - i * 0.02;
      const d = 0.32 - i * 0.012;
      const bh = 0.068 + ((i + seed) % 3) * 0.008;
      const bk = buildHeirloomFolio(w, bh, d, cols[(i + seed) % cols.length]);
      bk.position.set(Math.sin(i * 1.9 + seed) * 0.028, accY, Math.cos(i * 1.3 + seed) * 0.022);
      bk.rotation.y = (i * 0.24 + seed) % Math.PI;
      g.add(bk);
      accY += bh;
    }
    return g;
  }

  [
    [-13.6, -2.9, 6, 1],
    [-8.6, -3.4, 5, 2],
    [-3.7, -3.45, 7, 3],
    [3.8, -3.45, 6, 4],
    // 右景画架下方/斜后腿旁精装书堆向外挪离至 [10.02, -3.72]，与画架三角斜木腿留出清爽呼吸空间
    [10.02, -3.72, 5, 5],
    [12.88, -3.18, 7, 6],
    // 前景低矮装饰古籍书摞（z = 3.7..4.2 营造 HD-2D 景深，绝不挡玩家与镜头）
    [-12.2, 3.85, 5, 7],
    [12.2, 3.85, 6, 8],
  ].forEach(([bx, bz, cnt, sd]) => {
    const st = createBookStack(cnt, sd);
    st.position.set(bx, 0, bz);
    root.add(st);
  });

  // 2 座巴洛克车花弯臂多头黄铜落地烛台（右侧移至 x=9.86, z=-2.38，3 根蜡烛及火苗在 hero 视角下完整独立露出，与右盆栽净距 >=0.25m！）
  const candelabraFlames = [];
  const candPedGeo = makeSafeLathe([
    [0.002, 0.0], [0.27, 0.0], [0.26, 0.04], [0.19, 0.09], [0.11, 0.18],
    [0.056, 0.36], [0.088, 0.44], [0.044, 0.56], [0.038, 1.25], [0.075, 1.35],
    [0.04, 1.48], [0.036, 1.72], [0.085, 1.78], [0.045, 1.82],
  ], 20);
  const candBranchGeos = [-1, 1].map((side) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.56, 0),
      new THREE.Vector3(side * 0.14, 1.48, 0),
      new THREE.Vector3(side * 0.25, 1.62, 0),
      new THREE.Vector3(side * 0.24, 1.76, 0),
    ]);
    return tracker.geo(new THREE.TubeGeometry(c, 16, 0.018, 8, false));
  });
  const candCupGeo = makeSafeLathe([[0.016, 0], [0.068, 0.02], [0.076, 0.045], [0.036, 0.052]], 14);
  const candInnerFlameGeo = makeSafeLathe([
    [0.002, 0.0], [0.013, 0.014], [0.016, 0.034], [0.009, 0.060], [0.002, 0.078],
  ], 14);
  const candOuterFlameGeo = makeSafeLathe([
    [0.002, -0.005], [0.023, 0.014], [0.027, 0.040], [0.016, 0.078], [0.002, 0.106],
  ], 14);
  const candInnerFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe296 }));
  const candOuterFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xea7e24,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  }));
  const candHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf0a64c,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const candWaxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.64 }));

  [
    { name: 'study_candelabra_left', x: -13.4, z: -2.5 },
    { name: 'study_candelabra_right', x: 9.86, z: -2.38 },
  ].forEach(({ name: candName, x: cx, z: cz }) => {
    const cg = new THREE.Group();
    cg.name = candName;
    cg.position.set(cx, 0, cz);
    const ped = new THREE.Mesh(candPedGeo, antiqueBrassMat);
    const armL = new THREE.Mesh(candBranchGeos[0], brassMat);
    const armR = new THREE.Mesh(candBranchGeos[1], brassMat);
    cg.add(ped, armL, armR);

    [[-0.24, 1.76], [0, 1.82], [0.24, 1.76]].forEach(([ox, cy]) => {
      const cup = new THREE.Mesh(candCupGeo, brassMat);
      cup.position.set(ox, cy, 0);
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.22, 10)), candWaxMat);
      wax.position.set(ox, cy + 0.15, 0);
      const flGroup = new THREE.Group();
      flGroup.position.set(ox, cy + 0.26, 0);
      const flIn = new THREE.Mesh(candInnerFlameGeo, candInnerFlameMat);
      const flOut = new THREE.Mesh(candOuterFlameGeo, candOuterFlameMat);
      const flHalo = new THREE.Sprite(candHaloMat);
      flHalo.position.y = 0.045;
      flHalo.scale.set(0.24, 0.28, 1);
      flGroup.add(flOut, flIn, flHalo);
      cg.add(cup, wax, flGroup);
      candelabraFlames.push(flGroup);
    });
    root.add(cg);
  });

  // 前景两侧低矮雕花阅览脚凳与角柱（z = 4.1 两侧边缘，提升画面层次）
  [-15.2, 15.2].forEach((fx) => {
    const bench = H.createWoodenBench(tracker, { scale: 0.72 });
    bench.position.set(fx * 0.72, 0, 4.15);
    bench.rotation.y = fx < 0 ? 2.8 : -2.8;
    root.add(bench);
  });

  /* ==========================================================================
   * 阶段 3 [高质量化]：室内金色漂浮书尘粒子（240 颗）与氛围补光
   * ========================================================================== */
  const dustCount = 240;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = [];
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 30.0;
    dustPos[i * 3 + 1] = 0.5 + Math.random() * 8.2;
    dustPos[i * 3 + 2] = -4.2 + Math.random() * 7.4;
    dustSeed.push({
      baseX: dustPos[i * 3],
      baseY: dustPos[i * 3 + 1],
      spd: 0.18 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffdf99,
    size: 0.14,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  root.add(dustPoints);

  /* ==========================================================================
   * 权威出口传送门（严格对齐 world-map-registry.js connections）
   * ========================================================================== */
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    {
      hallway: { x: -14.6, z: 0.4, spawnX: -12.6, spawnZ: 0.5, radius: 2.1, color: 0xe5c16b },
      ice_palace_mind: { x: 0.0, z: -1.95, spawnX: -0.9, spawnZ: 1.35, radius: 1.28, color: 0x38bdf8 },
      balcony: { x: 14.6, z: 0.4, spawnX: 12.6, spawnZ: 0.5, radius: 2.1, color: 0x93c5fd },
    },
    SCENE_META.walkBounds
  );
  // 默认出生点微错至 [-0.90, 1.35]，让出中央阅览台轮廓，令希尔维亚银发白袖背靠深沉胡桃木/书墙暗底！
  spawns.default = [-0.90, 1.35];

  // 隐藏全部地板标记的悬浮八面体，并按玩家距离平滑渐显（远离彻底隐藏，绝不踩在出生点鞋底）
  function wrapProximityMarker(mk, x, z, isPortal) {
    let ringMat = null;
    mk.group.traverse((child) => {
      if (child.isMesh && child.geometry) {
        if (child.geometry.type === 'OctahedronGeometry') {
          child.visible = false;
        } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
          ringMat = child.material;
        }
      }
    });
    mk.group.visible = false;
    return {
      mk,
      x,
      z,
      ringMat,
      fadeStart: isPortal ? 2.8 : 2.2,
      fadeFull: isPortal ? 1.4 : 1.1,
    };
  }
  const portalMarkerItems = markers.map((mk, idx) => {
    const p = portals[idx] || { x: mk.group.position.x, z: mk.group.position.z };
    return wrapProximityMarker(mk, p.x, p.z, true);
  });

  /* ==========================================================================
   * 阶段 4 [创意化]：5 个高表现力微交互（含 2 项独家震撼机关奇观）
   * ========================================================================== */
  const interactMarkers = [];
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    mk.group.position.set(x, 0, z);
    root.add(mk.group);
    interactMarkers.push(wrapProximityMarker(mk, x, z, false));
  }

  // 实时机关动画状态机
  const anim = {
    // 1. 精密机械浑天仪 · 3D 全息星座星穹投影
    holoMode: 0, // 0=微弱待机, 1=北境星冕, 2=阿斯拉黄金星轨
    holoBlend: 0.0,
    holoAsraBlend: 0.0,
    armSpinBoost: 0.0,
    orreryGearAngle: 0.0,

    // 2. 滑动书梯 + 秘藏古籍飞落
    tomeIdx: -1, // -1=归位, 0..2=对应三部秘典
    ladderCurX: -2.6,
    ladderTargetX: -2.6,
    tomeFlyProg: 0.0, // 0=书架格内, 1=中空悬浮展示

    // 3. 霜纹古籍冰蓝光柱共鸣
    resonanceEnergy: 0.0,

    // 4. 公爵书案火漆密信
    letterIdx: 0,
    letterLift: 0.0,
    lampFocusBoost: 0.0,

    // 5. 壁炉炭火增暖
    emberBurst: 0.0,
  };

  const secretLetters = [
    '【王都来函 · 绯红火漆】「……财政大臣于议会再提北境军费分摊一事。公爵阁下，王都近来风向微妙，还请留意领地商队与贵族院动向。」——公爵在旁批注：“静观其变，先护领民。”',
    '【利维莫尔领地税簿密报】「今秋东郊丰收，西林水渠修缮已毕。依阁下吩咐，受早霜波及之三处村落已免除三成赋税，民众感念维斯特利亚家恩德。」——纸页边还沾着一点红茶渍。',
    '【极北边境加急密信】「赫兰防线回报：入冬前寒潮异动提前，雪原深处似有高阶魔兽迁徙迹象，亦有不明黑衣商旅借道北行。请公爵府暗中备好越冬魔晶与药剂。」——落款盖有霜鹰暗纹。',
  ];

  const interactables = [
    // 创意亮点①：可旋转黄铜天球仪 · 星穹投影
    {
      id: 'armillary_holo_projection',
      label: '旋转黄铜天球仪',
      prompt: '按 [E] 拨动黄铜天球仪 · 展开星穹投影',
      x: 6.2,
      z: -1.15,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        anim.holoMode = (anim.holoMode + 1) % 3;
        anim.armSpinBoost = 4.6;
        if (anim.holoMode === 1) {
          playSfx('magic');
          triggerAtmospherePulse({ color: 0x60a5fa, intensity: 6.0, x: 6.2, y: 4.5, z: -2.0 });
          notify('黄铜子午环铿然加速！冰蓝星辉自地球核涌出，宏伟的「北境星冕 · 七座山星图」在图书室半空绚丽绽放！', 4600);
        } else if (anim.holoMode === 2) {
          playSfx('magic');
          playSfx('crystal');
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 6.2, x: 6.2, y: 4.8, z: -2.0 });
          notify('三层星环共振换轨！冰蓝与流金交织的「阿斯拉星轨 · 黄道阵列」在穹顶下缓缓旋转，星辰触手可及。', 4600);
        } else {
          playSfx('chime');
          notify('你轻按铜环制动栓，漫天旋转的星图收束成一缕微光，缓缓归回蓝晶地球核之中。', 3600);
        }
      },
    },

    // 创意亮点②：滑动书梯与秘藏手稿《初级魔力通论》
    {
      id: 'sliding_ladder_tome',
      label: '推动滑动书梯',
      prompt: '按 [E] 推动滑动书梯 · 取阅高架秘典',
      x: -2.4,
      z: -1.55,
      radius: 2.1,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        anim.tomeIdx = anim.tomeIdx >= secretTomes.length - 1 ? -1 : anim.tomeIdx + 1;
        playSfx('wood');
        if (anim.tomeIdx === -1) {
          anim.ladderTargetX = -2.6;
          playSfx('paper');
          notify('秘典沿着金色弧光优雅飞回高格，橡木书梯顺着黄铜滑轨平稳滑回原位。', 3600);
        } else {
          const t = secretTomes[anim.tomeIdx];
          anim.ladderTargetX = t.ladderX;
          tomeFrontMat.map = tomeCoverTexList[anim.tomeIdx];
          tomeFrontMat.emissiveMap = tomeCoverTexList[anim.tomeIdx];
          tomeFrontMat.emissive.setHex(t.haloCol);
          tomeFrontMat.needsUpdate = true;
          tomeHaloMat.color.setHex(t.haloCol);
          playSfx('chime');
          triggerAtmospherePulse({ color: t.haloCol, intensity: 4.8, x: t.ladderX, y: 3.4, z: -3.2 });
          notify(t.story, 5200);
        }
      },
    },

    // 微交互③：触碰霜纹典籍 · 冰蓝光柱共鸣（移开出生点鞋底至 z = -0.75，靠近渐显星环）
    {
      id: 'frost_grimoire_resonance',
      label: '共鸣霜纹典籍',
      prompt: '按 [E] 轻触霜纹典籍 · 唤起冰蓝光柱共鸣',
      x: 0.0,
      z: -0.75,
      radius: 1.3,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        anim.resonanceEnergy = 1.0;
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.5, x: 0, y: 3.5, z: -2.2 });
        notify('指尖轻触霜纹古籍，冰蓝符文骤然绽放，一道澄澈光柱挟着螺旋冰晶直贯橡木穹顶！再向前一步，便能由此踏入意识深处的冰晶宫殿。', 4800);
      },
    },

    // 微交互④：翻查公爵书案火漆密信
    {
      id: 'duke_desk_sealed_letters',
      label: '翻查火漆密信',
      prompt: '按 [E] 翻阅公爵书案上的绯红火漆密信',
      x: -6.4,
      z: -1.1,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = secretLetters[anim.letterIdx];
        anim.letterIdx = (anim.letterIdx + 1) % secretLetters.length;
        anim.letterLift = 1.0;
        anim.lampFocusBoost = 1.0;
        playSfx('paper');
        triggerAtmospherePulse({ color: 0xffcf78, intensity: 3.6, x: -6.4, y: 1.8, z: -2.5 });
        notify(msg, 5600);
      },
    },

    // 微交互⑤：西侧雕花石壁炉拨火增暖
    {
      id: 'study_fireplace_stoke',
      label: '拨旺壁炉暖火',
      prompt: '按 [E] 拨动壁炉木炭 · 添一缕冬日书香暖意',
      x: -11.55,
      z: -1.45,
      radius: 2.05,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fireplace.stoke(1.9);
        anim.emberBurst = 1.0;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xff943d, intensity: 4.8, x: -11.55, y: 1.9, z: -3.6 });
        notify('你用黄铜火钳轻轻拨开橡木炭，橘金火舌欢快跃起，火星伴着红茶与旧纸的香气暖遍西翼书墙——真适合赖在这里读一整个下午的闲书。', 4600);
      },
    },
  ];

  // 为每个微交互配置地板微光符文标记（靠近渐显、远离隐去，无悬浮八面体）
  addInteractMarker(6.2, -1.15, 0x60a5fa);
  addInteractMarker(-2.4, -1.55, 0xfbbf24);
  addInteractMarker(0.0, -0.75, 0x7dd3fc);
  addInteractMarker(-6.4, -1.1, 0xf59e0b);
  addInteractMarker(-11.55, -1.45, 0xfb923c);

  /* ==========================================================================
   * 实时驱动 update(dt, elapsed, env)
   * ========================================================================== */
  const tmpColor = new THREE.Color();
  const winDuskTint = new THREE.Color(0xffe8d2);
  const winNightTint = new THREE.Color(0xcce0ff);
  const holoGoldTint = new THREE.Color(0xfde68a);
  const armWarmGrazingTint = new THREE.Color(0xffe0a3);
  const tomeDisplayPos = new THREE.Vector3();

  function update(dt, elapsed, env) {
    const cdt = Math.min(dt, 0.08);
    const px = typeof env.playerX === 'number' ? env.playerX : -0.90;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 1.35;

    // 1. 按玩家近距平滑驱动传送门与微交互地板星环（远离隐藏，绝不破坏古雅宫廷地面）
    for (let i = 0; i < portalMarkerItems.length; i++) {
      const item = portalMarkerItems[i];
      const dist = Math.hypot(px - item.x, pz - item.z);
      const fade = Math.max(0, Math.min(1, (item.fadeStart - dist) / (item.fadeStart - item.fadeFull)));
      item.mk.group.visible = fade > 0.01;
      if (fade > 0.01) {
        item.mk.update(elapsed);
        if (item.ringMat && item.ringMat.uniforms && item.ringMat.uniforms.uOpacity) {
          item.ringMat.uniforms.uOpacity.value *= fade;
        }
      }
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const item = interactMarkers[i];
      const dist = Math.hypot(px - item.x, pz - item.z);
      const fade = Math.max(0, Math.min(1, (item.fadeStart - dist) / (item.fadeStart - item.fadeFull)));
      item.mk.group.visible = fade > 0.01;
      if (fade > 0.01) {
        item.mk.update(elapsed);
        if (item.ringMat && item.ringMat.uniforms && item.ringMat.uniforms.uOpacity) {
          item.ringMat.uniforms.uOpacity.value *= fade;
        }
      }
    }

    // 2. 维斯特利亚家族私堂彩窗与丁达尔书尘光柱随昼夜/闪电呼吸（0.76–0.92 宝石蓝紫通透发光，斜射光束零硬边不过曝）
    winL.update(elapsed, env);
    winR.update(elapsed, env);
    const cappedWinEmissive = Math.min(0.92, Math.max(0.76, 0.78 + (env.sunFactor || 0) * 0.08 + (env.duskFactor || 0) * 0.06 + (env.lightningFlash || 0) * 0.08));
    tmpColor.setHex(0xf2f6ff);
    if (env.duskFactor > 0.01) {
      tmpColor.lerp(winDuskTint, Math.min(1, env.duskFactor * 0.22));
    }
    if (env.nightFactor > 0.01) {
      tmpColor.lerp(winNightTint, Math.min(1, env.nightFactor * 0.34));
    }
    if (winL.glassMat) {
      winL.glassMat.emissive.copy(tmpColor);
      winL.glassMat.emissiveIntensity = cappedWinEmissive;
    }
    if (winR.glassMat) {
      winR.glassMat.emissive.copy(tmpColor);
      winR.glassMat.emissiveIntensity = cappedWinEmissive;
    }
    const softShaftOp = Math.min(0.140, 0.100 + (env.sunFactor || 0) * 0.027 + (env.duskFactor || 0) * 0.022);
    if (winL.shaft?.material?.uniforms?.uOpacity) {
      winL.shaft.material.uniforms.uOpacity.value = softShaftOp;
    }
    if (winL.shaft?.material?.uniforms?.uReadability) {
      winL.shaft.material.uniforms.uReadability.value = 0.66;
    }
    if (winR.shaft?.material?.uniforms?.uOpacity) {
      winR.shaft.material.uniforms.uOpacity.value = softShaftOp;
    }
    if (winR.shaft?.material?.uniforms?.uReadability) {
      winR.shaft.material.uniforms.uReadability.value = 0.66;
    }
    for (let i = 0; i < studyCaustics.length; i++) {
      studyCaustics[i].update(elapsed, env);
    }

    // 3. 吊灯、壁炉、双臂壁灯与落地烛台暖光律动（严格钳制上限防壁炉转角、肖像金框与二层栏杆死白过曝）
    const warmEnv = 0.72 + env.duskFactor * 0.34 + env.nightFactor * 0.46;
    chanL.setBoost(warmEnv * 0.76);
    chanR.setBoost(warmEnv * 0.76);
    chanL.update(elapsed);
    chanR.update(elapsed);
    chandelierDropMat.uniforms.uTime.value = elapsed;
    for (let i = 0; i < chandelierLights.length; i++) {
      chandelierLights[i].intensity = Math.min(1.88, chandelierLights[i].intensity * 0.68);
    }
    fireplace.update(elapsed);
    if (fireplaceLight) {
      fireplaceLight.intensity = Math.min(2.35, fireplaceLight.intensity * 0.46);
    }
    if (fireplaceEmberMat) {
      fireplaceEmberMat.emissiveIntensity = Math.min(1.18, fireplaceEmberMat.emissiveIntensity * 0.72);
    }

    // 玩家靠近壁炉自动微增暖意
    const distFire = Math.hypot(px - (-11.55), pz - (-1.8));
    if (distFire < 3.6 && Math.sin(elapsed * 2.5) > 0.96) {
      fireplace.stoke(1.18);
    }

    for (let i = 0; i < sconceGlowMats.length; i++) {
      const fl = 0.92 + 0.08 * Math.sin(elapsed * 6.5 + i * 1.4);
      sconceGlowMats[i].emissiveIntensity = Math.min(0.42, 0.28 * warmEnv * fl);
      sconceHaloMats[i].opacity = Math.min(0.18, 0.13 * warmEnv * fl);
    }
    for (let i = 0; i < sconceFlames.length; i++) {
      sconceFlames[i].scale.y = 0.88 + 0.16 * Math.sin(elapsed * 9.5 + i * 1.6);
    }
    for (let i = 0; i < candelabraFlames.length; i++) {
      candelabraFlames[i].scale.y = 0.86 + 0.20 * Math.sin(elapsed * 10.2 + i * 1.8);
    }
    doorLampHaloMat.opacity = Math.min(0.28, 0.18 * warmEnv);
    for (let i = 0; i < indoorPlantHandles.length; i++) {
      const ip = indoorPlantHandles[i];
      if (ip.handle && typeof ip.handle.sway === 'function') {
        ip.handle.sway(elapsed + ip.phase, 0.36 + (env.windStrength || 0.2) * 0.45);
      }
    }

    // 4. 右出口露台高窗门外景、薄纱风动与月光束
    balconySkyMat.uniforms.uTime.value = elapsed;
    balconySkyMat.uniforms.uNight.value = env.nightFactor + env.duskFactor * 0.45;
    balconySkyMat.uniforms.uFlash.value = env.lightningFlash || 0;
    if (env.duskFactor > 0.45) {
      balconySkyMat.uniforms.uTopCol.value.setHex(0x1f2254);
      balconySkyMat.uniforms.uBotCol.value.setHex(0xe07a5f);
      balconyShaft.setState(0xffc288, 0.22, elapsed);
      balconyLight.color.setHex(0xffb878);
    } else if (env.nightFactor > 0.45) {
      balconySkyMat.uniforms.uTopCol.value.setHex(0x071029);
      balconySkyMat.uniforms.uBotCol.value.setHex(0x284d8f);
      balconyShaft.setState(0x7dd3fc, 0.24, elapsed);
      balconyLight.color.setHex(0x7eb8ff);
    } else {
      balconySkyMat.uniforms.uTopCol.value.setHex(0x3b82f6);
      balconySkyMat.uniforms.uBotCol.value.setHex(0xe0f2fe);
      balconyShaft.setState(0xfff4d6, 0.2, elapsed);
      balconyLight.color.setHex(0xfff2d6);
    }
    const windAmp = 0.05 + (env.windStrength || 0.25) * 0.16;
    for (let i = 0; i < sheerCurtains.length; i++) {
      const sc = sheerCurtains[i];
      sc.mesh.rotation.y = sc.sign * 0.11 + Math.sin(elapsed * (1.8 + (env.windStrength || 0.2) * 3.0) + i) * windAmp * 0.55;
      sc.mesh.position.z = 0.10 + Math.sin(elapsed * 1.5 + i) * windAmp * 0.12;
    }

    // 5. 创意亮点①：精密机械浑天仪三齿轮实时反向啮合 + 常平环/测地笼/行星轨 + 4.2m 3D 全息星穹投影
    const distArm = Math.hypot(px - 6.2, pz - (-1.4));
    const nearArmBoost = Math.max(0, 1.0 - distArm / 4.5);
    anim.armSpinBoost = Math.max(0, anim.armSpinBoost - cdt * 1.35);

    const spinRate = 0.38 + nearArmBoost * 0.55 + (anim.holoMode > 0 ? 0.95 : 0) + anim.armSpinBoost;
    anim.orreryGearAngle += cdt * spinRate * 0.58;
    for (let g = 0; g < orreryGears.length; g++) {
      const gr = orreryGears[g];
      gr.mesh.rotation.y = gr.phase0 + anim.orreryGearAngle * gr.ratio;
    }
    ringOuterGroup.rotation.y += cdt * spinRate * 0.56;
    ringMidGroup.rotation.y -= cdt * spinRate * 0.84;
    ringMidGroup.rotation.x = 0.22 * Math.sin(elapsed * 0.7);
    ringInnerGroup.rotation.z += cdt * spinRate * 1.16;
    earthCore.rotation.y += cdt * (0.45 + spinRate * 0.35);
    crystalShellGroup.rotation.y -= cdt * (0.30 + spinRate * 0.24);
    crystalShellGroup.rotation.x = Math.sin(elapsed * 0.45) * 0.14;
    for (let i = 0; i < orbitPlanets.length; i++) {
      orbitPlanets[i].group.rotation.y += cdt * orbitPlanets[i].spd * (1 + spinRate * 0.48);
    }

    const targetHolo = anim.holoMode === 0 ? 0.0 : 1.0;
    const targetAsra = anim.holoMode === 2 ? 1.0 : 0.0;
    anim.holoBlend += (targetHolo - anim.holoBlend) * (1 - Math.exp(-cdt * 3.6));
    anim.holoAsraBlend += (targetAsra - anim.holoAsraBlend) * (1 - Math.exp(-cdt * 3.8));

    const holoScale = 0.38 + anim.holoBlend * 0.62;
    holoRoot.scale.setScalar(holoScale);
    holoRoot.position.y = 3.85 + anim.holoBlend * 1.08 + Math.sin(elapsed * 1.2) * 0.08;

    holoConeMat.uniforms.uTime.value = elapsed;
    holoConeMat.uniforms.uAlpha.value = 0.04 + nearArmBoost * 0.04 + anim.holoBlend * 0.24;
    tmpColor.setHex(0x60a5fa).lerp(holoGoldTint, anim.holoAsraBlend * 0.55);
    holoConeMat.uniforms.uColor.value.copy(tmpColor);

    for (let i = 0; i < holoRings.length; i++) {
      holoRings[i].mesh.rotation.y += cdt * holoRings[i].spd * (1 + anim.holoBlend * 1.45);
      holoRingMats[i].opacity = 0.08 + nearArmBoost * 0.06 + anim.holoBlend * 0.64;
    }

    constNorth.lines.rotation.y += cdt * (0.14 + anim.holoBlend * 0.22);
    constAsra.lines.rotation.y -= cdt * (0.18 + anim.holoBlend * 0.28);
    constNorth.mat.opacity = (0.06 + anim.holoBlend * 0.78) * (1.0 - anim.holoAsraBlend * 0.65);
    constAsra.mat.opacity = anim.holoBlend * anim.holoAsraBlend * 0.85;

    holoStars.rotation.y += cdt * (0.08 + anim.holoBlend * 0.16);
    holoStarMat.opacity = 0.12 + nearArmBoost * 0.1 + anim.holoBlend * 0.78 * (0.85 + 0.15 * Math.sin(elapsed * 3.4));

    earthCoreMat.emissiveIntensity = Math.min(0.92, 0.52 + nearArmBoost * 0.10 + anim.holoBlend * 0.30);
    armLight.intensity = 1.45 + nearArmBoost * 0.35 + anim.holoBlend * 1.15;
    armLight.color.copy(armWarmGrazingTint).lerp(tmpColor, anim.holoBlend * 0.85);

    // 6. 创意亮点②：复古书梯沿黄铜滑轨平滑滑行 + 滚轮转动 + 秘典飞落展示
    const prevX = anim.ladderCurX;
    anim.ladderCurX += (anim.ladderTargetX - anim.ladderCurX) * (1 - Math.exp(-cdt * 3.2));
    const dxLadder = anim.ladderCurX - prevX;
    ladderGroup.position.x = anim.ladderCurX;
    if (Math.abs(dxLadder) > 0.0001) {
      const wheelRot = -dxLadder / 0.085;
      for (let i = 0; i < ladderWheels.length; i++) {
        ladderWheels[i].rotation.z += wheelRot;
      }
    }

    const activeTome = anim.tomeIdx >= 0 ? secretTomes[anim.tomeIdx] : secretTomes[0];
    const targetFly = anim.tomeIdx >= 0 ? 1.0 : 0.0;
    anim.tomeFlyProg += (targetFly - anim.tomeFlyProg) * (1 - Math.exp(-cdt * 2.8));

    floatingTomeGroup.visible = anim.tomeFlyProg > 0.025;
    if (floatingTomeGroup.visible) {
      tomeDisplayPos.set(activeTome.ladderX, 2.25 + Math.sin(elapsed * 2.4) * 0.12, -2.55);
      floatingTomeGroup.position.lerpVectors(activeTome.shelfPos, tomeDisplayPos, anim.tomeFlyProg);
      floatingTomeGroup.rotation.y = anim.tomeFlyProg * (Math.sin(elapsed * 1.4) * 0.45);
      floatingTomeGroup.rotation.x = anim.tomeFlyProg * 0.18;
      tomeFrontMat.emissiveIntensity = 0.24 + anim.tomeFlyProg * 0.55 + 0.08 * Math.sin(elapsed * 4.0);
      tomeHaloMat.opacity = anim.tomeFlyProg * 0.52;
      tomeRingMat.opacity = anim.tomeFlyProg * (0.42 + 0.18 * Math.sin(elapsed * 3.5));
      tomeAuraRing.rotation.z = elapsed * 1.2;
    }
    const distLadder = Math.hypot(px - (-2.4), pz - (-1.55));
    const nearLadder = Math.max(0, 1.0 - distLadder / 3.8);
    for (let i = 0; i < shelfSparkMats.length; i++) {
      shelfSparkMats[i].opacity = 0.18 + nearLadder * 0.18 + 0.12 * Math.sin(elapsed * 2.8 + i * 2.1);
    }

    // 7. 微交互③：霜纹古籍阅览台呼吸 + 共鸣爆发光柱与底座水晶簇（待机克制优雅，绝无脏环与浮刺）
    const distLectern = Math.hypot(px, pz - (-1.6));
    const nearLectern = Math.max(0, 1.0 - distLectern / 3.4);
    anim.resonanceEnergy = Math.max(0, anim.resonanceEnergy - cdt * 0.19);

    grimoireGroup.position.y = 1.32 + Math.sin(elapsed * 2.0) * 0.018 + nearLectern * 0.04 + anim.resonanceEnergy * 0.24;
    grimoirePageMat.emissiveIntensity = 0.10 + nearLectern * 0.04 + anim.resonanceEnergy * 0.58;
    const showResRings = anim.resonanceEnergy > 0.015;
    runeRing1.visible = showResRings;
    runeRing2.visible = showResRings;
    if (showResRings) {
      runeRing1.rotation.y = elapsed * (0.48 + anim.resonanceEnergy * 2.0);
      runeRing2.rotation.z = -elapsed * (0.64 + anim.resonanceEnergy * 2.4);
      runeRingMat.opacity = Math.min(0.66, anim.resonanceEnergy * 0.72);
    }
    frostFloorDecal.rotation.z = elapsed * (0.18 + anim.resonanceEnergy * 1.0);
    frostFloorMat.opacity = 0.07 + nearLectern * 0.10 + anim.resonanceEnergy * 0.36;
    oculusGlassMat.opacity = 0.05 + anim.resonanceEnergy * 0.52;
    lecternLight.intensity = 0.92 + nearLectern * 0.36 + anim.resonanceEnergy * 1.85;

    frostFresnelMat.uniforms.uBoost.value = nearLectern * 0.18 + anim.resonanceEnergy * 0.88;
    for (let i = 0; i < lecternCrystals.length; i++) {
      const c = lecternCrystals[i];
      const liftY = anim.resonanceEnergy > 0.01
        ? anim.resonanceEnergy * 0.42 + Math.sin(elapsed * 2.4 + c.phase) * 0.04 * anim.resonanceEnergy
        : 0.0;
      c.obj.position.set(c.baseX, c.baseY + liftY, c.baseZ);
      c.obj.rotation.y = c.phase + anim.resonanceEnergy * elapsed * 0.9;
    }

    const pillarOp = anim.resonanceEnergy * 0.44;
    resonancePillar.setState(0x7dd3fc, pillarOp, elapsed);

    const iceArr = icePartGeo.attributes.position.array;
    const iceSpeedMul = 0.45 + anim.resonanceEnergy * 2.4;
    for (let i = 0; i < icePartCount; i++) {
      const im = iceMeta[i];
      im.h = (im.h + cdt * im.spd * iceSpeedMul) % 8.4;
      const a = im.ang + elapsed * (0.7 + anim.resonanceEnergy * 2.0);
      iceArr[i * 3] = Math.cos(a) * im.rad;
      iceArr[i * 3 + 1] = 1.45 + im.h;
      iceArr[i * 3 + 2] = -2.85 + Math.sin(a) * im.rad;
    }
    icePartGeo.attributes.position.needsUpdate = true;
    icePartMat.opacity = 0.02 + nearLectern * 0.08 + anim.resonanceEnergy * 0.65;

    // 8. 微交互④：公爵书案火漆密信悬展、桌上黄铜地球仪悠然自转与翡翠绿罩台灯呼吸聚焦
    anim.letterLift = Math.max(0, anim.letterLift - cdt * 0.28);
    anim.lampFocusBoost = Math.max(0, anim.lampFocusBoost - cdt * 0.32);

    letterHeroGroup.position.y = 0.876 + anim.letterLift * 0.34 + Math.sin(elapsed * 3.0) * anim.letterLift * 0.03;
    letterHeroGroup.rotation.x = anim.letterLift * 0.48;
    heroLetterMat.emissiveIntensity = 0.04 + anim.letterLift * 0.42;
    deskGlobeMesh.rotation.y += cdt * (0.26 + anim.lampFocusBoost * 0.9);
    const lampBreath = 0.94 + 0.06 * Math.sin(elapsed * 2.6);
    deskLampLight.intensity = (1.22 * warmEnv + anim.lampFocusBoost * 1.45) * lampBreath;
    lampShadeMat.emissiveIntensity = 0.26 + anim.lampFocusBoost * 0.42;

    // 9. 微交互⑤：壁炉火星飞舞动画
    anim.emberBurst = Math.max(0, anim.emberBurst - cdt * 0.45);
    const eArr = emberGeo.attributes.position.array;
    for (let i = 0; i < emberCount; i++) {
      const ed = emberData[i];
      eArr[i * 3 + 1] += cdt * ed.spd * (1.0 + anim.emberBurst * 2.6);
      eArr[i * 3] += Math.sin(elapsed * 3.2 + ed.phase) * cdt * 0.18;
      if (eArr[i * 3 + 1] > 2.2 + anim.emberBurst * 1.6) {
        eArr[i * 3] = -11.55 + (Math.random() - 0.5) * 1.1;
        eArr[i * 3 + 1] = 0.35 + Math.random() * 0.25;
        eArr[i * 3 + 2] = -4.52 + (Math.random() - 0.5) * 0.36;
      }
    }
    emberGeo.attributes.position.needsUpdate = true;
    emberMat.opacity = 0.5 + anim.emberBurst * 0.45;

    // 10. 室内金色丁达尔浮尘微粒（随昼夜平滑变色）
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const ds = dustSeed[i];
      dArr[i * 3] = ds.baseX + Math.sin(elapsed * ds.spd + ds.phase) * 0.65;
      dArr[i * 3 + 1] = ds.baseY + Math.cos(elapsed * ds.spd * 0.8 + ds.phase) * 0.38;
    }
    dustGeo.attributes.position.needsUpdate = true;
    const dustHex = env.duskFactor > 0.45 ? 0xffcf7a : env.nightFactor > 0.45 ? 0xb8dcff : 0xfff3cc;
    dustMat.color.setHex(dustHex);
    dustMat.opacity = 0.42 + env.duskFactor * 0.24 + env.sunFactor * 0.16;

    // 11. 时钟指针缓慢走动与黄铜钟摆轻晃（基准避开 XII）
    clockHandM.rotation.z = -0.78 - elapsed * 0.06;
    clockHandH.rotation.z = 0.72 - elapsed * 0.005;
    clockPendulumGroup.rotation.z = Math.sin(elapsed * 2.2) * 0.14;
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      studyCaustics.length = 0;
      indoorPlantHandles.length = 0;
      chandelierLights.length = 0;
      tracker.dispose();
    },
  };
}
