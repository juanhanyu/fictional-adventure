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
  camera: { height: 5.10, dist: 17.2, fov: 47, lookY: 3.85, minX: -10.5, maxX: 10.5 },
  inspectCameras: {
    hero: { pos: [0.0, 5.10, 17.2], look: [0.0, 3.85, 0.0], fov: 47, relativeX: false },
    near: { pos: [0.0, 2.95, 7.6], look: [0.0, 3.05, -4.5], fov: 40, relativeX: false },
    props: { pos: [4.2, 3.85, 6.2], look: [2.2, 1.35, -1.8], fov: 36, relativeX: false },
    far: { pos: [0.0, 3.35, 16.2], look: [0.0, 7.25, -5.8], fov: 50, relativeX: false },
  },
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

/** 礼拜堂细腻微磨雪瓷石板拼花 PBR 贴图套件（1024×1024 像素级单砖随机明暗 Anti-Tiling + 深陷砖缝 AO + 微磨损倒角 + 高对比颗粒粗糙度与 Sobel 切线法线） */
function createChapelMarbleTextures(THREE, tracker) {
  const sz = 1024;
  const diff = makeCanvas(sz, sz);
  const rough = makeCanvas(sz, sz);
  const norm = makeCanvas(sz, sz);
  if (!diff || !rough || !norm) return { map: null, roughnessMap: null, normalMap: null };
  const ctx = diff.getContext('2d');
  const rctx = rough.getContext('2d');
  const nctx = norm.getContext('2d');
  if (!ctx || !rctx || !nctx) return { map: null, roughnessMap: null, normalMap: null };

  const clampVal = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const smooth = (e0, e1, x) => {
    const t = clampVal((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const makePeriodicNoise = (p, seed) => {
    const stride = p + 1;
    const tbl = new Float32Array(stride * stride);
    for (let y = 0; y < p; y++) {
      const ro = y * stride;
      for (let x = 0; x < p; x++) tbl[ro + x] = hash2i(x, y, seed);
      tbl[ro + p] = tbl[ro];
    }
    const last = p * stride;
    for (let x = 0; x <= p; x++) tbl[last + x] = tbl[x];
    const mask = p - 1;
    return (u, v) => {
      const fx = u * p;
      const fy = v * p;
      const x0 = fx | 0;
      const y0 = fy | 0;
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * tx * (tx * (tx * 6 - 15) + 10);
      const sy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
      const idx = (y0 & mask) * stride + (x0 & mask);
      const a = tbl[idx] + (tbl[idx + 1] - tbl[idx]) * sx;
      const b = tbl[idx + stride] + (tbl[idx + stride + 1] - tbl[idx + stride]) * sx;
      return a + (b - a) * sy;
    };
  };

  const nMacro = makePeriodicNoise(8, 73856);
  const nMid = makePeriodicNoise(32, 73909);
  const nFine = makePeriodicNoise(128, 73973);

  // 8×8 = 64 块独立哈希雪瓷/银灰微磨大石板（配合 repeat(4,2) 映射 40×20m -> 1.25m×1.25m 宏伟教堂地砖，Anti-Tiling 周期放大 4 倍）
  const cells = 8;
  const step = sz / cells; // 128px
  const tiles = new Array(cells * cells);
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const alt = ((row + col) & 1) === 0;
      const hLum = hash2i(col, row, 74017);
      const hTemp = hash2i(col, row, 74051);
      const hElev = hash2i(col, row, 74093);
      const hRough = hash2i(col, row, 74131);
      const hTiltX = hash2i(col, row, 74167) - 0.5;
      const hTiltY = hash2i(col, row, 74197) - 0.5;

      // 单砖 ±8.5% 亮度偏移 + 微妙冷银/暖象牙色相微差，彻底消除均一平铺塑料感
      const lumMul = 1.0 + (hLum - 0.5) * 0.17;
      const warm = (hTemp - 0.5) * 14.0;
      const baseR = (alt ? 218 : 199) * lumMul + warm * 0.72;
      const baseG = (alt ? 226 : 210) * lumMul + warm * 0.24;
      const baseB = (alt ? 238 : 226) * lumMul - warm * 0.54;

      tiles[row * cells + col] = {
        alt,
        r: clampVal(baseR, 152, 238),
        g: clampVal(baseG, 160, 244),
        b: clampVal(baseB, 174, 250),
        elev: 0.76 + (hElev - 0.5) * 0.06,
        roughBase: (alt ? 0.43 : 0.48) + (hRough - 0.5) * 0.055,
        tiltX: hTiltX * 11.0,
        tiltY: hTiltY * 11.0,
        diamondR: alt ? 16.5 : 21.5,
      };
    }
  }

  const diffImg = ctx.createImageData(sz, sz);
  const roughImg = rctx.createImageData(sz, sz);
  const dDst = diffImg.data;
  const rDst = roughImg.data;
  const heightField = new Float32Array(sz * sz);
  const invSz = 1 / sz;
  const halfStep = step * 0.5;
  const groutHalf = 2.05;
  const bevelW = 5.8;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const row = y >> 7;
    const ly = y & 127;
    const distY = ly < 64 ? ly : 127 - ly;
    const dyC = ly - (halfStep - 0.5);
    const cornerY = ly < 64 ? ly : 128 - ly;
    const rowOff = y * sz;

    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const col = x >> 7;
      const lx = x & 127;
      const tile = tiles[row * cells + col];

      const mac = nMacro(u, v);
      const mid = nMid(u, v);
      const fin = nFine(u, v);
      const spk = hash2i(x, y, 74257);

      const distX = lx < 64 ? lx : 127 - lx;
      const rawEdge = distX < distY ? distX : distY;
      // 微磨损不规则砖缘扰动 + 偶发细微崩缺
      const chip = (mid > 0.75 && fin < 0.27) ? (mid - 0.75) * 4.4 : 0.0;
      const edgeWobble = (mid - 0.5) * 1.45 + (fin - 0.5) * 0.85 - chip;
      const dEdge = rawEdge - groutHalf + edgeWobble;
      const slabMask = smooth(-0.75, 0.75, dEdge);

      // 深陷砖缝灰浆色与极哑光粗糙度（0.93~0.98）
      const groutDepth = smooth(-groutHalf, 0.2, dEdge);
      const gShade = 0.76 + groutDepth * 0.18;
      const gGrit = (fin - 0.5) * 20.0 + (spk - 0.5) * 15.0;
      const mr = clampVal(104 * gShade + gGrit, 52, 146);
      const mg = clampVal(115 * gShade + gGrit, 60, 158);
      const mb = clampVal(136 * gShade + gGrit, 74, 178);
      const mH = 0.08 + groutDepth * 0.10 + (fin - 0.5) * 0.045;
      const mRough = clampVal(0.88 + (fin - 0.5) * 0.05 + (spk - 0.5) * 0.025, 0.84, 0.92);

      // 石板主体：砖缘微磨损倒角 + 深缝接触 AO + 细微矿物颗粒与磨损斑驳
      const dxC = lx - (halfStep - 0.5);
      const bevelT = smooth(0.0, bevelW, dEdge);
      const seamAO = 0.77 + 0.23 * smooth(0.0, 8.8, dEdge);
      const rimGlow = Math.sin(bevelT * Math.PI) * 7.5 * (0.6 + 0.4 * fin);
      const pit = spk < 0.075 ? -1.0 : (spk > 0.945 ? 0.55 : 0.0);
      const grainCol = (mac - 0.5) * 14.0 + (mid - 0.5) * 10.5 + (fin - 0.5) * 12.5 + pit * 15.0;
      const tiltCol = (dxC / halfStep) * tile.tiltX + (dyC / halfStep) * tile.tiltY;

      let sr = (tile.r + grainCol + tiltCol + rimGlow) * seamAO;
      let sg = (tile.g + grainCol + tiltCol + rimGlow) * seamAO;
      let sb = (tile.b + grainCol * 0.92 + tiltCol + rimGlow) * seamAO;
      let sH = tile.elev - (1.0 - bevelT) * 0.30 + (mid - 0.5) * 0.055 + (fin - 0.5) * 0.04 + pit * 0.085;

      const rad = Math.hypot(dxC, dyC) / halfStep;
      let sRough = clampVal(
        tile.roughBase
        + (1.0 - bevelT) * 0.09
        + (rad - 0.52) * 0.040
        + (mid - 0.5) * 0.050
        + (fin - 0.5) * 0.055
        + (pit < 0 ? 0.07 : (pit > 0 ? -0.025 : 0)),
        0.39,
        0.52
      );

      // 石板内圈微刻深钴蓝几何细框线（保留礼拜堂皇室嵌石韵味，带真实刻槽法线）
      const frameDist = Math.abs(rawEdge - 10.5);
      if (frameDist < 1.55) {
        const ft = 1.0 - smooth(0.55, 1.55, frameDist);
        const fAlpha = (tile.alt ? 0.28 : 0.36) * ft;
        sr = sr * (1.0 - fAlpha) + 34.0 * fAlpha;
        sg = sg * (1.0 - fAlpha) + 64.0 * fAlpha;
        sb = sb * (1.0 - fAlpha) + 146.0 * fAlpha;
        sH -= 0.07 * ft;
        sRough = sRough * (1.0 - ft * 0.45) + 0.84 * (ft * 0.45);
      }

      // 中心菱形深钴蓝石材镶嵌与香槟金细边（像素级同步漫反射、法线凹槽与金属/石面粗糙度）
      const manh = Math.abs(dxC) + Math.abs(dyC);
      const dr = tile.diamondR;
      if (manh < dr + 2.2) {
        if (manh < dr - 1.2) {
          const dt = 1.0 - smooth(dr - 2.6, dr - 1.2, manh);
          const dAlpha = (tile.alt ? 0.28 : 0.44) * dt;
          sr = sr * (1.0 - dAlpha) + 30.0 * dAlpha;
          sg = sg * (1.0 - dAlpha) + 62.0 * dAlpha;
          sb = sb * (1.0 - dAlpha) + 148.0 * dAlpha;
          sH -= 0.025 * dt;
          sRough = clampVal(sRough - 0.03 * dt, 0.39, 0.52);
        } else {
          const gt = 1.0 - smooth(0.3, 1.85, Math.abs(manh - dr));
          const goldAlpha = 0.72 * gt;
          sr = sr * (1.0 - goldAlpha) + 208.0 * goldAlpha;
          sg = sg * (1.0 - goldAlpha) + 172.0 * goldAlpha;
          sb = sb * (1.0 - goldAlpha) + 94.0 * goldAlpha;
          sH -= 0.05 * gt;
          sRough = sRough * (1.0 - goldAlpha) + 0.38 * goldAlpha;
        }
      }

      let fr = mr + (sr - mr) * slabMask;
      let fg = mg + (sg - mg) * slabMask;
      let fb = mb + (sb - mb) * slabMask;
      let fH = mH + (sH - mH) * slabMask;
      let fRough = mRough + (sRough - mRough) * slabMask;

      // 四角砖缝交汇处微凸香槟金暗钉（100% 周期无缝衔接）
      const cornerX = lx < 64 ? lx : 128 - lx;
      const cDist = Math.hypot(cornerX, cornerY);
      if (cDist < 4.4) {
        const st = 1.0 - smooth(2.6, 4.4, cDist);
        const dome = Math.sqrt(Math.max(0, 1.0 - (cDist / 4.4) * (cDist / 4.4)));
        const br = 196 + dome * 28 + (fin - 0.5) * 14;
        const bg = 162 + dome * 24 + (fin - 0.5) * 12;
        const bb = 88 + dome * 16 + (fin - 0.5) * 10;
        fr = fr * (1.0 - st) + br * st;
        fg = fg * (1.0 - st) + bg * st;
        fb = fb * (1.0 - st) + bb * st;
        fH = fH * (1.0 - st) + (0.78 + dome * 0.14) * st;
        fRough = fRough * (1.0 - st) + 0.36 * st;
      }

      const idx = rowOff + x;
      const p = idx << 2;
      dDst[p] = clampVal(fr, 0, 255) | 0;
      dDst[p + 1] = clampVal(fg, 0, 255) | 0;
      dDst[p + 2] = clampVal(fb, 0, 255) | 0;
      dDst[p + 3] = 255;

      const rb = clampVal(Math.round(fRough * 255), 0, 255);
      rDst[p] = rb;
      rDst[p + 1] = rb;
      rDst[p + 2] = rb;
      rDst[p + 3] = 255;

      heightField[idx] = clampVal(fH, 0.0, 1.0);
    }
  }

  ctx.putImageData(diffImg, 0, 0);
  rctx.putImageData(roughImg, 0, 0);

  // 叠加柔和自然银蓝石脉（仅在石板内部，绝不抹花深陷砖缝）
  let vSeed = 73856093;
  const vRnd = () => {
    vSeed = (vSeed * 1664525 + 1013904223) >>> 0;
    return vSeed / 4294967296;
  };
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const bx = col * step;
      const by = row * step;
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx + 4, by + 4, step - 8, step - 8);
      ctx.clip();
      for (let v = 0; v < 3; v++) {
        ctx.strokeStyle = `rgba(104, 126, 160, ${0.07 + vRnd() * 0.09})`;
        ctx.lineWidth = 0.9 + vRnd() * 1.4;
        ctx.beginPath();
        let vx = bx + vRnd() * step;
        let vy = by + vRnd() * step;
        ctx.moveTo(vx, vy);
        for (let s = 0; s < 4; s++) {
          vx += (vRnd() - 0.5) * 42;
          vy += (vRnd() - 0.5) * 42;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 直接从连续 Float32Array 高度场构建无台阶伪影 OpenGL 切线空间 Sobel 法线贴图
  const normImg = nctx.createImageData(sz, sz);
  const nDst = normImg.data;
  const nScale = 2.65 * 0.25;
  for (let y = 0; y < sz; y++) {
    const ym = y === 0 ? sz - 1 : y - 1;
    const yp = y === sz - 1 ? 0 : y + 1;
    const rM = ym * sz;
    const rC = y * sz;
    const rP = yp * sz;
    for (let x = 0; x < sz; x++) {
      const xm = x === 0 ? sz - 1 : x - 1;
      const xp = x === sz - 1 ? 0 : x + 1;
      const gx = (heightField[rM + xp] + 2 * heightField[rC + xp] + heightField[rP + xp])
        - (heightField[rM + xm] + 2 * heightField[rC + xm] + heightField[rP + xm]);
      const gy = (heightField[rP + xm] + 2 * heightField[rP + x] + heightField[rP + xp])
        - (heightField[rM + xm] + 2 * heightField[rM + x] + heightField[rM + xp]);
      let nx = -gx * nScale;
      let ny = gy * nScale;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const p = (rC + x) << 2;
      nDst[p] = clampVal((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 1] = clampVal((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 2] = clampVal((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 3] = 255;
    }
  }
  nctx.putImageData(normImg, 0, 0);

  const map = tracker.tex(new THREE.CanvasTexture(diff));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 2);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rough));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 2);
  roughnessMap.anisotropy = 4;

  const normalMap = tracker.tex(new THREE.CanvasTexture(norm));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(4, 2);
  normalMap.anisotropy = 4;

  map.userData = Object.assign(map.userData || {}, { normalMap, roughnessMap });

  return { map, roughnessMap, normalMap };
}

/* 彩绘玻璃贴图全面接入 worldTex.artTexture?.('stained_rose_sapphire' / 'stained_lancet_sapphire')（附暗铅 emissiveMap） */

/** 巴黎圣礼拜堂式皇家群青星穹顶石砌纹理（#1b3570~#24458a 群青蓝底 + 细腻香槟金八芒星纹与星穹金线网格，绝不死黑） */
function createStarVaultTextures(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // 圣礼拜堂经典皇家群青蓝渐变（#1b3570 ~ #24458a ~ #2a4f9c）
  const g = ctx.createLinearGradient(0, 0, 0, sz);
  g.addColorStop(0.0, '#1b3570');
  g.addColorStop(0.32, '#224184');
  g.addColorStop(0.55, '#274a96');
  g.addColorStop(0.82, '#203d7e');
  g.addColorStop(1.0, '#1b3570');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 细腻星穹香槟金线菱格网（Celestial Gold Diamond Lattice）
  ctx.strokeStyle = 'rgba(232, 198, 118, 0.24)';
  ctx.lineWidth = 1.4;
  const gridStep = 64;
  for (let i = -sz; i <= sz * 2; i += gridStep) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + sz, sz);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + sz, 0);
    ctx.lineTo(i, sz);
    ctx.stroke();
  }
  // 极淡天穹纬度金细线
  ctx.strokeStyle = 'rgba(220, 186, 108, 0.14)';
  ctx.lineWidth = 1.0;
  for (let y = 32; y < sz; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(sz, y);
    ctx.stroke();
  }

  // 网格交点规则排布的圣礼拜堂标志性香槟金八芒星纹
  const drawEightStar = (sx, sy, sr, alpha, withHalo) => {
    ctx.save();
    ctx.translate(sx, sy);
    if (withHalo) {
      const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, sr * 1.9);
      hg.addColorStop(0, `rgba(254, 238, 178, ${alpha * 0.42})`);
      hg.addColorStop(1, 'rgba(254, 238, 178, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, sr * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(246, 214, 132, ${alpha})`;
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI * 0.25);
      const len = k % 2 === 0 ? sr : sr * 0.68;
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(len * 0.20, 0);
      ctx.lineTo(0, len);
      ctx.lineTo(-len * 0.20, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = `rgba(255, 248, 220, ${Math.min(1, alpha + 0.15)})`;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.4, sr * 0.18), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  for (let gy = 32; gy < sz; gy += gridStep) {
    for (let gx = 32; gx < sz; gx += gridStep) {
      const major = ((Math.floor(gx / gridStep) + Math.floor(gy / gridStep)) % 2) === 0;
      drawEightStar(gx, gy, major ? 10.5 : 6.8, major ? 0.90 : 0.72, major);
    }
  }

  // 散落细腻金星碎点增强夜穹纵深
  let seed = 202607;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 64; i++) {
    const sx = 12 + rnd() * (sz - 24);
    const sy = 12 + rnd() * (sz - 24);
    const sr = 1.4 + rnd() * 2.2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 178, 0.78)' : 'rgba(186, 230, 253, 0.56)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 3);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 希尔维亚双靴高清 256×256 平滑高斯径向渐变接触阴影贴图（纯白 RGB + 柔滑双瓣高斯 Alpha，由材质 color:#1c2233 着色，零纯黑锯齿与硬边） */
function createBootContactShadowTex(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(sz, sz);
  const data = img.data;

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let py = 0; py < sz; py++) {
    const ny = ((py + 0.5) / sz) * 2.0 - 1.0; // -1..1
    for (let px = 0; px < sz; px++) {
      const nx = ((px + 0.5) / sz) * 2.0 - 1.0; // -1..1

      // 左右双靴鞋底对称柔和椭圆高斯核（避免塌成细铁丝，也避免纯黑硬块）
      const dxL = (nx + 0.27) / 0.34;
      const dyL = (ny - 0.02) / 0.44;
      const lobeL = Math.exp(-(dxL * dxL + dyL * dyL) * 2.35);

      const dxR = (nx - 0.27) / 0.34;
      const dyR = (ny - 0.02) / 0.44;
      const lobeR = Math.exp(-(dxR * dxR + dyR * dyR) * 2.35);

      // 中央柔和整体足底衔接外晕
      const dxB = nx / 0.76;
      const dyB = (ny - 0.02) / 0.64;
      const baseHalo = 0.48 * Math.exp(-(dxB * dxB + dyB * dyB) * 2.15);

      // 边缘柔滑归零包络，彻底杜绝任何矩形边框或锯齿毛刺
      const edgeR = Math.hypot(nx, ny);
      const edgeFade = 1.0 - smoothstep(0.76, 0.99, edgeR);

      const combined = Math.min(1.0, Math.max(lobeL, lobeR) * 0.78 + baseHalo * 0.52);
      const alpha = Math.max(0, Math.min(1, combined * edgeFade));

      const idx = (py * sz + px) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** 白色矮护栏底座与两端望柱连体柔和羽化 Contact AO 贴图（256×128 逐像素高斯平滑衰减，纯白 RGB + Alpha） */
function createRailContactAoTex(THREE, tracker) {
  const w = 256;
  const h = 128;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(w, h);
  const data = img.data;

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let py = 0; py < h; py++) {
    const ny = ((py + 0.5) / h) * 2.0 - 1.0; // -1..1 (沿深度 Z)
    for (let px = 0; px < w; px++) {
      const nx = ((px + 0.5) / w) * 2.0 - 1.0; // -1..1 (沿护栏长度 X)

      // 护栏长条底座平滑高斯圆角矩形阴影条（|nx|<=0.78, |ny|<=0.34 稳固承托，外围丝滑羽化）
      const qx = Math.max(0, Math.abs(nx) - 0.76);
      const qy = Math.max(0, Math.abs(ny) - 0.24);
      const barDist = Math.hypot(qx / 0.22, qy / 0.68);
      const barAo = Math.exp(-barDist * barDist * 2.45);

      // 左右两端望柱柱脚局部柔和加强圆晕（±0.76 处）
      const postL = Math.exp(-(Math.pow((nx + 0.76) / 0.16, 2) + Math.pow(ny / 0.56, 2)) * 2.2);
      const postR = Math.exp(-(Math.pow((nx - 0.76) / 0.16, 2) + Math.pow(ny / 0.56, 2)) * 2.2);

      const borderFade =
        (1.0 - smoothstep(0.84, 0.99, Math.abs(nx))) *
        (1.0 - smoothstep(0.76, 0.99, Math.abs(ny)));

      const alpha = Math.max(0, Math.min(1, Math.min(1.0, barAo * 0.86 + Math.max(postL, postR) * 0.34) * borderFade));
      const idx = (py * w + px) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** 柔化丁达尔体积光束底端与柱侧边缘衰减（拓展消散区间与 ndotv 羽化，彻底消除硬筒边，令白石柱凹槽、显供台与烛台保持清透立体） */
function softenShaftBottomFade(shaft) {
  const mat = shaft && shaft.mesh && shaft.mesh.material;
  if (!mat || typeof mat.fragmentShader !== 'string') return shaft;
  const origLine = 'float botRaw = smoothstep(0.0, 0.38, vUv.y);';
  const origFade = 'float botFade = botRaw * botRaw * (1.32 - 0.32 * botRaw);';
  const origEdge = 'smoothstep(0.0, 0.20, ndotv)';
  let fs = mat.fragmentShader;
  let changed = false;
  if (fs.includes(origLine)) {
    fs = fs.replace(origLine, 'float botRaw = smoothstep(0.06, 0.58, vUv.y);');
    changed = true;
  }
  if (fs.includes(origFade)) {
    fs = fs.replace(origFade, 'float botFade = botRaw * botRaw * botRaw * (1.15 - 0.15 * botRaw);');
    changed = true;
  }
  if (fs.includes(origEdge)) {
    fs = fs.replace(origEdge, 'smoothstep(0.0, 0.32, ndotv)');
    changed = true;
  }
  if (changed) {
    mat.fragmentShader = fs;
    mat.needsUpdate = true;
  }
  return shaft;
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

  // 温暖醇厚提亮大教堂雕刻胡桃橡木底色（清晰呈现亚麻褶浮雕纹路）
  ctx.fillStyle = '#7c4f2e';
  ctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#606060';
  hctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#888888';
  rctx.fillRect(0, 0, sz, sz);

  let seed = 31991;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 细腻橡木竖向木纹
  for (let i = 0; i < 180; i++) {
    const gx = rnd() * sz;
    ctx.strokeStyle = rnd() > 0.45 ? 'rgba(176, 122, 74, 0.30)' : 'rgba(58, 34, 18, 0.28)';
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
    ctx.fillStyle = '#442815';
    ctx.fillRect(ix - 4, iy - 4, iw + 8, ih + 8);
    hctx.fillStyle = '#242424';
    hctx.fillRect(ix - 4, iy - 4, iw + 8, ih + 8);

    // 凹框内斜角木框
    ctx.fillStyle = '#6c4224';
    ctx.fillRect(ix, iy, iw, ih);
    hctx.fillStyle = '#787878';
    hctx.fillRect(ix, iy, iw, ih);

    // 亚麻褶饰（3 道立体垂直卷轴褶皱）
    const folds = 3;
    const fw = (iw - 14) / folds;
    for (let f = 0; f < folds; f++) {
      const fx = ix + 7 + f * fw;
      const fg = ctx.createLinearGradient(fx, 0, fx + fw, 0);
      fg.addColorStop(0.0, '#462a16');
      fg.addColorStop(0.24, '#a46e42');
      fg.addColorStop(0.50, '#c28b5a');
      fg.addColorStop(0.76, '#875732');
      fg.addColorStop(1.0, '#422613');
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
    // 《星月冰莲圣咏图》：加深暗夜群青明暗对比 + 锐利鎏金星轮 + 银辉弯月 + 晶莹雪瓷冰莲
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0.0, '#050c24');
    sky.addColorStop(0.38, '#0c1f54');
    sky.addColorStop(0.68, '#153988');
    sky.addColorStop(0.84, '#0b1e4c');
    sky.addColorStop(1.0, '#040a1d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 清晰锐利月晕星雾
    const moonY = 215;
    const halo = ctx.createRadialGradient(cx, moonY, 10, cx, moonY, 215);
    halo.addColorStop(0.0, 'rgba(255, 248, 214, 0.72)');
    halo.addColorStop(0.32, 'rgba(125, 211, 252, 0.36)');
    halo.addColorStop(0.72, 'rgba(29, 78, 216, 0.12)');
    halo.addColorStop(1.0, 'rgba(5, 12, 36, 0.0)');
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
    ctx.strokeStyle = 'rgba(30, 37, 56, 0.56)';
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
    ctx.globalAlpha = 0.48;
    ctx.strokeStyle = '#1e2538';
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

/** 手抄金箔圣诗乐谱（用于管风琴谱架与圣坛圣典，融合提瓦特/枫丹风花体眉题与五线音符） */
function createHymnScoreTex(THREE, tracker, helpers = null) {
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
  [18, 140].forEach((px, pIdx) => {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(px, 20, 22, 22);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, 20, 22, 22);
    if (typeof helpers?.drawFantasyScript === 'function') {
      helpers.drawFantasyScript(ctx, px + 28, 27, 68, {
        size: 9,
        color: '#2d2318',
        accentColor: '#c89e48',
        align: 'left',
        seed: 4101 + pIdx * 53,
        density: 0.88,
      });
      helpers.drawFantasyScript(ctx, px + 28, 39, 64, {
        size: 7,
        color: '#1e3a8a',
        accentColor: '#c89e48',
        align: 'left',
        seed: 4187 + pIdx * 53,
        density: 0.72,
      });
    }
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

/** 创建共享哥特簇柱高精度几何原件（32 段实心大理石线脚与优雅哥特钟形柱头，零空缝、零片状假叶） */
function createClusteredPierAssets(THREE, tracker, H) {
  const bakeStoneAO = (geo, opts) => {
    if (H && typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(geo, opts);
    }
    return geo;
  };

  // 1. 线脚环箍（Shaft Ring / Annulet — 32 段车制雪瓷线脚，严密束紧实心咬合簇柱）
  const shaftRingGeo = bakeStoneAO(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.42, 0.00),
    new THREE.Vector2(0.56, 0.022),
    new THREE.Vector2(0.54, 0.052),
    new THREE.Vector2(0.605, 0.095),
    new THREE.Vector2(0.615, 0.125),
    new THREE.Vector2(0.605, 0.155),
    new THREE.Vector2(0.54, 0.198),
    new THREE.Vector2(0.56, 0.228),
    new THREE.Vector2(0.42, 0.250),
  ], 32)), {
    shadowColor: 0x566c94,
    bottomBand: 0.28,
    bottomStrength: 0.22,
    topBand: 0.22,
    topStrength: 0.14,
    downwardStrength: 0.22,
    maxDarken: 0.30,
  });

  // 2. 阶梯阿提卡线脚柱础（Attic Torus-Scotia-Torus Moulded Base — 32 段柔和弧面 + 接缝顶点 AO）
  const atticBaseGeo = bakeStoneAO(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.70, 0.00),
    new THREE.Vector2(0.68, 0.065),
    new THREE.Vector2(0.58, 0.125),
    new THREE.Vector2(0.625, 0.195),
    new THREE.Vector2(0.555, 0.275),
    new THREE.Vector2(0.58, 0.335),
    new THREE.Vector2(0.52, 0.395),
  ], 32)), {
    shadowColor: 0x526890,
    bottomBand: 0.34,
    bottomStrength: 0.26,
    topBand: 0.16,
    topStrength: 0.14,
    downwardStrength: 0.20,
    cavityBands: [{ y: 0.125, halfSpan: 0.06, strength: 0.16 }, { y: 0.275, halfSpan: 0.055, strength: 0.14 }],
    maxDarken: 0.34,
  });

  // 3. 流畅连续 40 段多阶哥特模压柱头（收颈线脚 Astragal → 优雅光滑倒钟形弧面 Calathus → 中腰微阶 → 饱满卷涡线脚 Echinus，100% 零离散浮贴片 + 柱头沟槽顶点 AO！）
  const capitalBellGeo = bakeStoneAO(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.450, 0.000),
    new THREE.Vector2(0.538, 0.020),
    new THREE.Vector2(0.568, 0.044),
    new THREE.Vector2(0.538, 0.068),
    new THREE.Vector2(0.486, 0.098),
    new THREE.Vector2(0.492, 0.170),
    new THREE.Vector2(0.522, 0.245),
    new THREE.Vector2(0.578, 0.295),
    new THREE.Vector2(0.598, 0.315),
    new THREE.Vector2(0.575, 0.338),
    new THREE.Vector2(0.608, 0.415),
    new THREE.Vector2(0.672, 0.500),
    new THREE.Vector2(0.742, 0.568),
    new THREE.Vector2(0.778, 0.608),
    new THREE.Vector2(0.750, 0.642),
    new THREE.Vector2(0.798, 0.676),
    new THREE.Vector2(0.772, 0.706),
  ], 40)), {
    shadowColor: 0x506690,
    bottomBand: 0.20,
    bottomStrength: 0.24,
    topBand: 0.16,
    topStrength: 0.18,
    downwardStrength: 0.26,
    cavityBands: [{ y: 0.098, halfSpan: 0.065, strength: 0.18 }, { y: 0.338, halfSpan: 0.06, strength: 0.14 }],
    maxDarken: 0.35,
  });

  // 4. 精巧流畅卷涡过渡环箍（40 段连续圆弧线脚 + 顶点接缝 AO）
  const voluteCollarGeo = bakeStoneAO(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.705, 0.000),
    new THREE.Vector2(0.778, 0.024),
    new THREE.Vector2(0.816, 0.056),
    new THREE.Vector2(0.790, 0.090),
    new THREE.Vector2(0.735, 0.114),
  ], 40)), {
    shadowColor: 0x526890,
    bottomBand: 0.32,
    bottomStrength: 0.22,
    topBand: 0.22,
    topStrength: 0.14,
    downwardStrength: 0.24,
    maxDarken: 0.32,
  });

  const astragalGoldGeo = tracker.geo(new THREE.TorusGeometry(0.562, 0.017, 10, 40));
  astragalGoldGeo.rotateX(Math.PI * 0.5);

  const midBellGoldGeo = tracker.geo(new THREE.TorusGeometry(0.595, 0.012, 8, 40));
  midBellGoldGeo.rotateX(Math.PI * 0.5);

  const voluteGoldGeo = tracker.geo(new THREE.TorusGeometry(0.808, 0.014, 8, 40));
  voluteGoldGeo.rotateX(Math.PI * 0.5);

  // 双层斜角八角挑出冠板 + 细金线压边（精确旋转 π/8 对齐正交立面，总顶面严格齐平于 local y = 0.98 + 底沿阴影 AO）
  const abacusLowerGeo = tracker.geo(new THREE.CylinderGeometry(0.862, 0.768, 0.126, 8));
  abacusLowerGeo.rotateY(Math.PI / 8);
  bakeStoneAO(abacusLowerGeo, {
    shadowColor: 0x506690,
    bottomBand: 0.35,
    bottomStrength: 0.24,
    topBand: 0.18,
    topStrength: 0.12,
    downwardStrength: 0.26,
    maxDarken: 0.34,
  });
  const abacusGoldGeo = tracker.geo(new THREE.CylinderGeometry(0.884, 0.874, 0.032, 8));
  abacusGoldGeo.rotateY(Math.PI / 8);
  const abacusTopGeo = tracker.geo(new THREE.CylinderGeometry(0.946, 0.874, 0.136, 8));
  abacusTopGeo.rotateY(Math.PI / 8);
  bakeStoneAO(abacusTopGeo, {
    shadowColor: 0x526890,
    bottomBand: 0.35,
    bottomStrength: 0.22,
    topBand: 0.12,
    topStrength: 0.08,
    downwardStrength: 0.26,
    maxDarken: 0.32,
  });
  const abacusRimGoldGeo = tracker.geo(new THREE.CylinderGeometry(0.954, 0.948, 0.018, 8));
  abacusRimGoldGeo.rotateY(Math.PI / 8);

  // 5. 后排高耸壁柱专用精致哥特束柱腰箍（Compact Shaft Annulet，外径 0.625m <= 0.66m，优雅收束下柱至上柱，彻底释放玫瑰窗石框净空！）
  const waistAnnuletGeo = bakeStoneAO(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.45, 0.00),
    new THREE.Vector2(0.565, 0.03),
    new THREE.Vector2(0.625, 0.095),
    new THREE.Vector2(0.625, 0.145),
    new THREE.Vector2(0.565, 0.205),
    new THREE.Vector2(0.545, 0.255),
    new THREE.Vector2(0.585, 0.300),
    new THREE.Vector2(0.540, 0.345),
    new THREE.Vector2(0.465, 0.400),
  ], 32)), {
    shadowColor: 0x4d638c,
    bottomBand: 0.28,
    bottomStrength: 0.26,
    topBand: 0.22,
    topStrength: 0.18,
    downwardStrength: 0.26,
    cavityBands: [{ y: 0.255, halfSpan: 0.055, strength: 0.20 }],
    maxDarken: 0.38,
  });
  const waistGoldMajorGeo = tracker.geo(new THREE.TorusGeometry(0.626, 0.014, 8, 32));
  waistGoldMajorGeo.rotateX(Math.PI * 0.5);
  const waistGoldMinorGeo = tracker.geo(new THREE.TorusGeometry(0.586, 0.011, 8, 32));
  waistGoldMinorGeo.rotateX(Math.PI * 0.5);

  return {
    shaftRingGeo,
    atticBaseGeo,
    capitalBellGeo,
    voluteCollarGeo,
    astragalGoldGeo,
    midBellGoldGeo,
    voluteGoldGeo,
    abacusLowerGeo,
    abacusGoldGeo,
    abacusTopGeo,
    abacusRimGoldGeo,
    waistAnnuletGeo,
    waistGoldMajorGeo,
    waistGoldMinorGeo,
  };
}

/** 流畅连续多阶哥特模压柱头（收颈金箍 + 光滑倒钟形弧面 + 中腰金丝 + 双层斜角八角冠板 + 细金线压边，100% 零离散浮贴片！） */
function createCarvedFoliateCapital(THREE, tracker, assets, { scale = 1.0, stoneMat, accentMat, goldMat }) {
  const cg = new THREE.Group();

  const bell = new THREE.Mesh(assets.capitalBellGeo, stoneMat);
  bell.castShadow = true;
  bell.receiveShadow = true;
  cg.add(bell);

  const astragalGold = new THREE.Mesh(assets.astragalGoldGeo, goldMat);
  astragalGold.position.y = 0.044;

  const midBellGold = new THREE.Mesh(assets.midBellGoldGeo, goldMat);
  midBellGold.position.y = 0.315;

  const voluteCollar = new THREE.Mesh(assets.voluteCollarGeo, accentMat);
  voluteCollar.position.y = 0.588;
  const voluteGold = new THREE.Mesh(assets.voluteGoldGeo, goldMat);
  voluteGold.position.y = 0.644;

  const abacusLower = new THREE.Mesh(assets.abacusLowerGeo, stoneMat);
  abacusLower.position.y = 0.745;
  const abacusGold = new THREE.Mesh(assets.abacusGoldGeo, goldMat);
  abacusGold.position.y = 0.822;
  const abacusTop = new THREE.Mesh(assets.abacusTopGeo, accentMat);
  abacusTop.position.y = 0.904;
  const abacusRimGold = new THREE.Mesh(assets.abacusRimGoldGeo, goldMat);
  abacusRimGold.position.y = 0.971;

  cg.add(astragalGold, midBellGold, voluteCollar, voluteGold, abacusLower, abacusGold, abacusTop, abacusRimGold);

  if (scale !== 1.0) cg.scale.setScalar(scale);
  return cg;
}

/**
 * 巴黎圣礼拜堂级零空缝实心咬合哥特簇柱（Solid Engaged Clustered Gothic Pier）：
 * 八角阶梯大理石座 + 实心石核（coreR=0.44）+ 4 根主附柱与 4 根对角细附柱深嵌咬合 + 32 段线脚环箍与钟形柱头
 */
function createClusteredPier(THREE, tracker, assets, {
  height = 10.2,
  lowerCapY = 6.42,
  withWaistCapital = true,
  scale = 1.0,
  stoneMat,
  accentMat,
  goldMat,
  H = null,
}) {
  const g = new THREE.Group();
  const bakePierAO = (geo, opts) => {
    if (H && typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(geo, opts);
    }
    return geo;
  };

  // 1. 三级八角阶梯雪瓷石座 + 32 段线脚阿提卡柱础（对齐正交立面 + 柱基接缝顶点 AO）
  const plinthAGeo = tracker.geo(new THREE.CylinderGeometry(0.82, 0.88, 0.24, 8));
  plinthAGeo.rotateY(Math.PI / 8);
  bakePierAO(plinthAGeo, {
    shadowColor: 0x4b608a,
    bottomBand: 0.44,
    bottomStrength: 0.32,
    topBand: 0.16,
    topStrength: 0.14,
    downwardStrength: 0.22,
    maxDarken: 0.38,
  });
  const plinthA = new THREE.Mesh(plinthAGeo, stoneMat);
  plinthA.position.y = 0.12;
  plinthA.receiveShadow = true;

  const plinthBGeo = tracker.geo(new THREE.CylinderGeometry(0.71, 0.78, 0.26, 8));
  plinthBGeo.rotateY(Math.PI / 8);
  bakePierAO(plinthBGeo, {
    shadowColor: 0x4e648e,
    bottomBand: 0.40,
    bottomStrength: 0.28,
    topBand: 0.18,
    topStrength: 0.15,
    downwardStrength: 0.20,
    maxDarken: 0.36,
  });
  const plinthB = new THREE.Mesh(plinthBGeo, accentMat);
  plinthB.position.y = 0.37;

  const atticBase = new THREE.Mesh(assets.atticBaseGeo, stoneMat);
  atticBase.position.y = 0.50;

  const baseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.575, 0.024, 10, 32)), goldMat);
  baseGold.rotation.x = Math.PI * 0.5;
  baseGold.position.y = 0.865;
  g.add(plinthA, plinthB, atticBase, baseGold);

  // 2. 实心雪瓷石核（coreR = 0.44，后排壁柱改紧凑腰箍无缝衔接，前排承重柱保留大柱头承托前景拱）
  const coreR = 0.44;
  const lowerShaftTopY = withWaistCapital ? (lowerCapY - 0.54) : (lowerCapY - 0.26);
  const lowerShaftH = lowerShaftTopY - 0.88;
  const lowerCoreY = 0.88 + lowerShaftH * 0.5;
  const coreLowerGeo = bakePierAO(
    tracker.geo(new THREE.CylinderGeometry(coreR - 0.008, coreR, lowerShaftH + 0.04, 28, 8)),
    {
      shadowColor: 0x4f6690,
      bottomBand: 0.15,
      bottomStrength: 0.28,
      topBand: 0.15,
      topStrength: 0.26,
      downwardStrength: 0.14,
      cavityBands: [
        { y: 2.28 - lowerCoreY, halfSpan: 0.24, strength: 0.20 },
        { y: 4.20 - lowerCoreY, halfSpan: 0.24, strength: 0.20 },
      ],
      maxDarken: 0.38,
    }
  );
  const coreLower = new THREE.Mesh(coreLowerGeo, stoneMat);
  coreLower.position.y = lowerCoreY;
  coreLower.castShadow = true;
  coreLower.receiveShadow = true;
  g.add(coreLower);

  // 上段廊柱实心核心（无缝对接腰部柱头或紧凑哥特束箍）
  const upperStartY = withWaistCapital ? (lowerCapY + 0.36) : (lowerCapY - 0.04);
  const upperShaftH = Math.max(1.2, height - 0.88 - upperStartY);
  const upperCoreY = upperStartY + upperShaftH * 0.5;
  const coreUpperGeo = bakePierAO(
    tracker.geo(new THREE.CylinderGeometry(0.365, 0.38, upperShaftH + 0.04, 24, 6)),
    {
      shadowColor: 0x4f6690,
      bottomBand: 0.18,
      bottomStrength: 0.26,
      topBand: 0.18,
      topStrength: 0.24,
      downwardStrength: 0.14,
      maxDarken: 0.36,
    }
  );
  const coreUpper = new THREE.Mesh(coreUpperGeo, stoneMat);
  coreUpper.position.y = upperCoreY;
  coreUpper.castShadow = true;
  g.add(coreUpper);

  // 3. 4 根正交主附柱（mainR = 0.14）与 4 根对角细附柱（diagR = 0.095）深嵌咬合进实心石核（零空缝/零鸟笼感）
  const mainR = 0.14;
  const diagR = 0.095;
  const mainOffset = 0.41;
  const diagOffset = 0.405;

  const mainColGeo = bakePierAO(
    tracker.geo(new THREE.CylinderGeometry(mainR * 0.96, mainR, lowerShaftH + 0.06, 16, 6)),
    {
      shadowColor: 0x4f6690,
      bottomBand: 0.15,
      bottomStrength: 0.26,
      topBand: 0.15,
      topStrength: 0.24,
      downwardStrength: 0.14,
      maxDarken: 0.36,
    }
  );
  const upperColGeo = bakePierAO(
    tracker.geo(new THREE.CylinderGeometry(0.105, 0.112, upperShaftH + 0.06, 14, 4)),
    {
      shadowColor: 0x4f6690,
      bottomBand: 0.18,
      bottomStrength: 0.24,
      topBand: 0.18,
      topStrength: 0.22,
      maxDarken: 0.34,
    }
  );
  const colPlinthGeo = bakePierAO(
    tracker.geo(new THREE.CylinderGeometry(0.165, 0.192, 0.40, 14)),
    {
      shadowColor: 0x4b608a,
      bottomBand: 0.40,
      bottomStrength: 0.30,
      topBand: 0.18,
      topStrength: 0.14,
      downwardStrength: 0.22,
      maxDarken: 0.38,
    }
  );
  const nookGeo = bakePierAO(
    tracker.geo(new THREE.CylinderGeometry(diagR * 0.96, diagR, lowerShaftH + 0.04, 14, 6)),
    {
      shadowColor: 0x4b608a,
      bottomBand: 0.16,
      bottomStrength: 0.28,
      topBand: 0.16,
      topStrength: 0.26,
      maxDarken: 0.38,
    }
  );
  const upperNookGeo = bakePierAO(
    tracker.geo(new THREE.CylinderGeometry(0.072, 0.078, upperShaftH + 0.04, 12, 4)),
    {
      shadowColor: 0x4b608a,
      bottomBand: 0.18,
      bottomStrength: 0.24,
      topBand: 0.18,
      topStrength: 0.22,
      maxDarken: 0.34,
    }
  );

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const cx = Math.cos(a) * mainOffset;
    const cz = Math.sin(a) * mainOffset;

    const cPlinth = new THREE.Mesh(colPlinthGeo, stoneMat);
    cPlinth.position.set(cx, 0.69, cz);
    const cShaft = new THREE.Mesh(mainColGeo, accentMat);
    cShaft.position.set(cx, lowerCoreY, cz);
    cShaft.castShadow = true;
    cShaft.receiveShadow = true;

    const cUpper = new THREE.Mesh(upperColGeo, accentMat);
    cUpper.position.set(Math.cos(a) * 0.345, upperCoreY, Math.sin(a) * 0.345);
    g.add(cPlinth, cShaft, cUpper);
  }

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const nook = new THREE.Mesh(nookGeo, stoneMat);
    nook.position.set(Math.cos(a) * diagOffset, lowerCoreY, Math.sin(a) * diagOffset);
    const upNook = new THREE.Mesh(upperNookGeo, stoneMat);
    upNook.position.set(Math.cos(a) * 0.34, upperCoreY, Math.sin(a) * 0.34);
    g.add(nook, upNook);
  }

  // 4. 雪瓷立体线脚环箍（Shaft Rings / Annulets）+ 鎏金细珠线
  const goldBeadGeo = tracker.geo(new THREE.TorusGeometry(0.612, 0.015, 8, 32));
  goldBeadGeo.rotateX(Math.PI * 0.5);
  const ringYs = withWaistCapital ? [2.16, 4.08, lowerCapY - 0.72] : [2.16, 4.08];
  ringYs.forEach((ry) => {
    const ring = new THREE.Mesh(assets.shaftRingGeo, stoneMat);
    ring.position.y = ry;
    const bead = new THREE.Mesh(goldBeadGeo, goldMat);
    bead.position.y = ry + 0.125;
    g.add(ring, bead);
  });

  // 上段细束柱环箍
  const upRing = new THREE.Mesh(assets.shaftRingGeo, stoneMat);
  upRing.scale.set(0.79, 0.76, 0.79);
  upRing.position.y = upperStartY + upperShaftH * 0.48;
  g.add(upRing);

  // 5. 前排柱保留主起拱钟形柱头承托前景大拱；后排 6 根壁柱改精致紧凑哥特束柱腰箍（外径 0.625m <= 0.66m，彻底释放玫瑰窗左右呼吸净空！）
  if (withWaistCapital) {
    const mainCapital = createCarvedFoliateCapital(THREE, tracker, assets, {
      scale: 1.0,
      stoneMat,
      accentMat,
      goldMat,
    });
    mainCapital.position.y = lowerCapY - 0.54;
    g.add(mainCapital);
  } else {
    const waistY = lowerCapY - 0.38;
    const waistAnnulet = new THREE.Mesh(assets.waistAnnuletGeo, stoneMat);
    waistAnnulet.position.y = waistY;
    waistAnnulet.castShadow = true;
    waistAnnulet.receiveShadow = true;
    const waistGoldA = new THREE.Mesh(assets.waistGoldMajorGeo, goldMat);
    waistGoldA.position.y = waistY + 0.12;
    const waistGoldB = new THREE.Mesh(assets.waistGoldMinorGeo, goldMat);
    waistGoldB.position.y = waistY + 0.30;
    g.add(waistAnnulet, waistGoldA, waistGoldB);
  }

  // 6. 高层穹顶钟形柱头（承接高层尖拱肋）
  const topCapital = createCarvedFoliateCapital(THREE, tracker, assets, {
    scale: 0.86,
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
 * 巴黎圣礼拜堂级中央玫瑰彩窗（单一完整 1:1 映射 stained_rose_sapphire，100% 不透明无透底重影 +
 * 精致 3D 哥特 12 道辐射石质花窗棂 + 中心环 + 外圈三叶尖拱雕饰 + 多层阶梯雪瓷石框 archivolt）
 */
function createSainteChapelleRoseWindow(THREE, tracker, {
  radius = 2.74,
  roseTex,
  traceryStoneMat,
  outerStoneMat,
  accentStoneMat,
  goldMat,
}) {
  const g = new THREE.Group();

  // 1. 单一完整玫瑰彩窗画芯：严格 1:1 归一化圆内 UV（r=0.482 精准展示外圈 12 瓣花冠且零四角暗边，transparent: false 杜绝背景透底寄生重影！）
  const discGeo = tracker.geo(new THREE.CircleGeometry(radius, 64));
  const dPos = discGeo.attributes.position;
  const dUv = discGeo.attributes.uv;
  const uvScale = 0.482;
  for (let i = 0; i < dPos.count; i++) {
    const nx = dPos.getX(i) / radius;
    const ny = dPos.getY(i) / radius;
    dUv.setXY(i, 0.5 + nx * uvScale, 0.5 + ny * uvScale);
  }
  dUv.needsUpdate = true;

  const roseEmissiveMap = roseTex?.userData?.emissiveMap || roseTex;
  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc6cff0,
    map: roseTex,
    emissiveMap: roseEmissiveMap,
    emissive: new THREE.Color(0xd2ccff),
    emissiveIntensity: 0.78,
    normalMap: roseTex?.userData?.normalMap || null,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: roseTex?.userData?.roughnessMap || null,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    roughness: 0.24,
    metalness: 0.03,
    envMapIntensity: 0.34,
  }));
  const glassDisc = new THREE.Mesh(discGeo, glassMat);
  g.add(glassDisc);

  // 2. 正面叠加精致 3D 哥特辐射 #1E2538 铅条花窗棂（严格对齐 12 瓣彩璃轮辐间隙 (k+0.5)*π/6，不切花芯！）
  const traceryGroup = new THREE.Group();
  traceryGroup.position.z = 0.048;

  // 中心环 + 内瓣铅条环 + 中圈环 + 鎏金细圈线
  const centerOculusRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.040, 10, 48)), traceryStoneMat);
  const centerGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.015, 6, 48)), goldMat);
  centerGoldRing.position.z = 0.032;
  const innerLeadRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.24, 0.016, 8, 56)), traceryStoneMat);
  innerLeadRing.position.z = -0.002;
  const midTraceryRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.88, 0.028, 8, 64)), traceryStoneMat);
  const midGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.88, 0.011, 6, 64)), goldMat);
  midGoldRing.position.z = 0.024;
  traceryGroup.add(centerOculusRing, centerGoldRing, innerLeadRing, midTraceryRing, midGoldRing);

  // 12 道细长 3D 放射石肋（r = 0.58 -> 2.58）+ 外圈 12 组三叶尖拱雕饰（Trefoil Pointed Hood Arches）
  const spokeLen = 2.00;
  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.030, spokeLen, 8));
  const spokeGoldGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.011, spokeLen - 0.06, 6));
  const cuspBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.034, 0));

  for (let k = 0; k < 12; k++) {
    // 12 道石肋精确落在每两瓣花瓣的间隙 (k + 0.5) * 30°
    const spokeAng = (k + 0.5) * (Math.PI / 6);
    const spokeHolder = new THREE.Group();
    spokeHolder.rotation.z = spokeAng;
    const rib = new THREE.Mesh(spokeGeo, traceryStoneMat);
    rib.position.y = 0.58 + spokeLen * 0.5;
    const ribGold = new THREE.Mesh(spokeGoldGeo, goldMat);
    ribGold.position.set(0, 0.58 + spokeLen * 0.5, 0.022);
    spokeHolder.add(rib, ribGold);
    traceryGroup.add(spokeHolder);

    // 每瓣外圈三叶尖拱雕饰（位于 k * 30°，r = 1.90 .. 2.56）
    const petalAng = k * (Math.PI / 6);
    const petalHolder = new THREE.Group();
    petalHolder.rotation.z = petalAng;
    const halfSpread = 0.46;
    const yBase = 1.90;
    const yPeak = 2.55;
    [-1, 1].forEach((s) => {
      const archCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(s * halfSpread, yBase, 0.0),
        new THREE.Vector3(s * halfSpread * 0.85, yBase + (yPeak - yBase) * 0.65, 0.01),
        new THREE.Vector3(0, yPeak, 0.015)
      );
      petalHolder.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 10, 0.022, 6, false)), traceryStoneMat));
      // 尖拱内侧三叶小卷叶尖（cusp）
      const cusp = new THREE.Mesh(cuspBossGeo, goldMat);
      cusp.position.set(s * 0.24, 2.24, 0.024);
      petalHolder.add(cusp);
    });
    const apexBoss = new THREE.Mesh(cuspBossGeo, goldMat);
    apexBoss.scale.set(1.1, 1.35, 0.7);
    apexBoss.position.set(0, yPeak, 0.028);
    petalHolder.add(apexBoss);
    traceryGroup.add(petalHolder);
  }
  g.add(traceryGroup);

  // 3. 深凹四阶精雕雪瓷大理石阶梯石框（Multi-Order Stepped Archivolt，完整包覆 r=2.54..3.12 零漏缝！）
  const stepArch0 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.98, 0.16, 14, 64)), outerStoneMat);
  stepArch0.position.z = 0.14;
  const outerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.82, 0.17, 16, 64)), accentStoneMat || outerStoneMat);
  outerRim.position.z = 0.10;
  const midChamfer = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.68, 0.10, 12, 64)), outerStoneMat);
  midChamfer.position.z = 0.16;
  const innerBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.58, 0.068, 12, 64)), traceryStoneMat);
  innerBezel.position.z = 0.11;
  const goldBeadOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.75, 0.024, 8, 64)), goldMat);
  goldBeadOuter.position.z = 0.23;
  const goldBeadInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.61, 0.018, 8, 64)), goldMat);
  goldBeadInner.position.z = 0.18;
  g.add(stepArch0, outerRim, midChamfer, innerBezel, goldBeadOuter, goldBeadInner);

  return {
    group: g,
    glassMat,
  };
}

/**
 * 巴黎圣礼拜堂级尖拱侧彩窗（100% 密封不透明哥特尖拱 ShapeGeometry + 动态校准 WebP/Fallback 精确 UV 裁切 +
 * 细长 3D 哥特竖向石中棂 mullions + 5 道横铁筋 saddle bars + 双色冰蓝/圣金交织丁达尔光束）
 */
function createSainteChapelleLancetWindow(THREE, tracker, H, {
  width = 2.88,
  yBotOffset = -3.72,
  ySpringOffset = 2.63,
  yApexOffset = 4.88,
  theme = 'cobalt',
  artVariant = 'sapphire', // 'sapphire' | 'royal'
  lancetTex,
  traceryStoneMat,
  outerStoneMat,
  goldMat,
  shaftAngleX = -0.58,
  shaftAngleZ = 0.18,
}) {
  const g = new THREE.Group();
  const hw = width * 0.5;
  const rise = Math.max(0.6, yApexOffset - ySpringOffset);
  const totalH = yApexOffset - yBotOffset;

  // 1. 严格略大于石窗洞 (+0.12m 嵌入石槽) 的尖拱 ShapeGeometry，彻底封死左右两侧漏天大缝与顶角黑洞！
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-hw, yBotOffset);
  glassShape.lineTo(-hw, ySpringOffset);
  glassShape.quadraticCurveTo(-hw, ySpringOffset + rise * 0.62, 0, yApexOffset);
  glassShape.quadraticCurveTo(hw, ySpringOffset + rise * 0.62, hw, ySpringOffset);
  glassShape.lineTo(hw, yBotOffset);
  glassShape.closePath();

  const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 32));
  const posAttr = glassGeo.attributes.position;
  const uvAttr = glassGeo.attributes.uv;
  const normU = new Float32Array(posAttr.count);
  const normV = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    normU[i] = (posAttr.getX(i) + hw) / width;
    normV[i] = (posAttr.getY(i) - yBotOffset) / totalH;
  }

  // 动态按贴图真实有效彩璃区裁切 UV：family_chapel 1:1 全幅防黑边微裁，旧版 sapphire/royal 保留侧边留白裁切，兼容 file:// 降级贴图
  function applyUvCrop(isWebpLoaded) {
    let uMin = 0.014;
    let uMax = 0.986;
    let vMin = 0.012;
    let vMax = 0.988;
    if (artVariant === 'family_chapel') {
      uMin = 0.014;
      uMax = 0.986;
      vMin = 0.012;
      vMax = 0.988;
    } else if (isWebpLoaded) {
      if (artVariant === 'royal') {
        uMin = 0.194;
        uMax = 0.806;
        vMin = 0.018;
        vMax = 0.978;
      } else {
        uMin = 0.232;
        uMax = 0.762;
        vMin = 0.018;
        vMax = 0.978;
      }
    } else {
      uMin = 0.04;
      uMax = 0.96;
      vMin = 0.02;
      vMax = 0.98;
    }
    const uSpan = uMax - uMin;
    const vSpan = vMax - vMin;
    for (let i = 0; i < posAttr.count; i++) {
      uvAttr.setXY(i, uMin + normU[i] * uSpan, vMin + normV[i] * vSpan);
    }
    uvAttr.needsUpdate = true;
  }

  let appliedWebpState = !!(lancetTex && lancetTex.userData && lancetTex.userData.loaded);
  applyUvCrop(appliedWebpState);

  const lancetEmissiveMap = lancetTex?.userData?.emissiveMap || lancetTex;
  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: artVariant === 'family_chapel' ? 0xcad6f2 : (theme === 'frost' ? 0xcde0f8 : 0xc6d4f4),
    map: lancetTex,
    emissiveMap: lancetEmissiveMap,
    emissive: new THREE.Color(artVariant === 'family_chapel' ? 0xd4e2ff : 0xd6e6ff),
    emissiveIntensity: 0.82,
    normalMap: lancetTex?.userData?.normalMap || null,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: lancetTex?.userData?.roughnessMap || null,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    roughness: 0.24,
    metalness: 0.03,
    envMapIntensity: 0.34,
  }));
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  g.add(glassMesh);

  // 2. 深凹雪瓷尖拱外石框 + 贴边深石铅槽内嵌框（内口 2.66m 紧咬 2.88m 玻璃边沿，绝对零漏缝）
  const innerHw = hw - 0.11; // 1.33
  const jambH = ySpringOffset - yBotOffset + 0.08;
  const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, jambH, 0.30));
  [-innerHw - 0.11, innerHw + 0.11].forEach((jx) => {
    const j = new THREE.Mesh(jambGeo, outerStoneMat);
    j.position.set(jx, (yBotOffset + ySpringOffset) * 0.5, 0.08);
    g.add(j);
  });

  const makeArchCurve = (sign, rPad, zOff) => new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(sign * (innerHw + rPad), ySpringOffset, zOff),
    new THREE.Vector3(sign * (innerHw + rPad), ySpringOffset + (rise + rPad) * 0.62, zOff),
    new THREE.Vector3(0, yApexOffset - 0.04 + rPad * 1.10, zOff)
  );
  [-1, 1].forEach((sign) => {
    const innerLeadCurve = makeArchCurve(sign, -0.02, 0.065);
    const outerMouldCurve = makeArchCurve(sign, 0.10, 0.115);
    const goldFilletCurve = makeArchCurve(sign, 0.052, 0.152);
    g.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerLeadCurve, 18, 0.048, 8, false)), traceryStoneMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerMouldCurve, 20, 0.120, 10, false)), outerStoneMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldFilletCurve, 18, 0.018, 6, false)), goldMat)
    );
    const sideLead = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, jambH, 8)),
      traceryStoneMat
    );
    sideLead.position.set(sign * (innerHw - 0.01), (yBotOffset + ySpringOffset) * 0.5, 0.062);
    g.add(sideLead);
  });

  // 底部深石收边压条
  const botLead = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(innerHw * 2 + 0.12, 0.08, 0.12)),
    traceryStoneMat
  );
  botLead.position.set(0, yBotOffset + 0.06, 0.062);
  g.add(botLead);

  // 3. 正面叠加细长 3D 哥特竖向石中棂（精准对齐 family_chapel 彩窗双金石柱 u≈0.24/0.76，完整释放中央银百合/冰剑/星冠！）与 5 道纤细横铁筋
  const mullionRatio = artVariant === 'family_chapel' ? 0.58 : 0.64;
  const mullionXs = [-innerHw * mullionRatio, innerHw * mullionRatio];
  const mullionH = ySpringOffset - yBotOffset - 0.04;
  const mullionGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, mullionH, 8));
  const mullionGoldGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.010, mullionH, 6));
  mullionXs.forEach((mx) => {
    const m = new THREE.Mesh(mullionGeo, outerStoneMat);
    m.position.set(mx, (yBotOffset + ySpringOffset) * 0.5, 0.056);
    const mg = new THREE.Mesh(mullionGoldGeo, goldMat);
    mg.position.set(mx, (yBotOffset + ySpringOffset) * 0.5, 0.078);
    g.add(m, mg);

    // 竖中棂在起拱线处顺沿中央尖拱优雅合拢至拱顶（绝不切过五芒星冠！）
    const sign = mx < 0 ? -1 : 1;
    const forkCurve = artVariant === 'family_chapel'
      ? new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(mx, ySpringOffset, 0.056),
          new THREE.Vector3(mx * 0.82, ySpringOffset + rise * 0.56, 0.056),
          new THREE.Vector3(0, yApexOffset - 0.14, 0.056)
        )
      : new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(mx, ySpringOffset, 0.056),
          new THREE.Vector3(mx * 0.65, ySpringOffset + rise * 0.44, 0.056),
          new THREE.Vector3(0, ySpringOffset + rise * 0.58, 0.056)
        );
    const outerForkCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(mx, ySpringOffset, 0.056),
      new THREE.Vector3(sign * (innerHw * 0.84), ySpringOffset + rise * 0.24, 0.056),
      new THREE.Vector3(sign * (innerHw * 0.64), ySpringOffset + rise * 0.58, 0.056)
    );
    g.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(forkCurve, 14, 0.021, 6, false)), outerStoneMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerForkCurve, 10, 0.019, 6, false)), outerStoneMat)
    );
  });

  // 5 道利落 #1E2538 铅条横铁筋（Saddle Bars）与贴近竖中棂内沿的细铅条衬线，勾勒宝石玻璃层次且绝不遮挡银百合/冰剑/星冠
  const saddleBarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    roughness: 0.54,
    metalness: 0.38,
    envMapIntensity: 0.42,
  }));
  const saddleBarGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, innerHw * 2.0, 6));
  saddleBarGeo.rotateZ(Math.PI * 0.5);
  for (let b = 0; b < 5; b++) {
    const sy = yBotOffset + 0.95 + b * ((ySpringOffset - yBotOffset - 1.25) / 4);
    const bar = new THREE.Mesh(saddleBarGeo, saddleBarMat);
    bar.position.set(0, sy, 0.044);
    g.add(bar);
  }
  const innerLeadStileGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, mullionH, 6));
  mullionXs.forEach((mx) => {
    const leadStile = new THREE.Mesh(innerLeadStileGeo, saddleBarMat);
    leadStile.position.set(mx, (yBotOffset + ySpringOffset) * 0.5, 0.036);
    g.add(leadStile);
  });

  // 4. 家族礼拜堂冰蓝紫与柔金交织的 35° 斜射体积丁达尔光束（真实自彩窗高处向前下倾泻，opacity 0.12–0.16，羽化无硬筒边）
  const shaft = softenShaftBottomFade(H.createVolumetricShaft(tracker, {
    topR: width * 0.36,
    botR: width * 0.96,
    height: 10.6,
    color: artVariant === 'family_chapel' ? (theme === 'frost' ? 0x9cc8ff : 0xa4b0ff) : (theme === 'frost' ? 0x8ecaff : 0x7ab4ff),
    opacity: 0.135,
    readabilityBoost: 0.72,
    streakIntensity: 0.74,
    tintWeight: theme === 'frost' ? 0.28 : 0.24,
  }));
  shaft.mesh.position.set(1.05, -1.25, 3.10);
  shaft.mesh.rotation.set(shaftAngleX, 0, shaftAngleZ);
  g.add(shaft.mesh);

  const goldRibbon = softenShaftBottomFade(H.createVolumetricShaft(tracker, {
    topR: width * 0.20,
    botR: width * 0.56,
    height: 10.2,
    color: 0xf8e2b2,
    opacity: 0.052,
    readabilityBoost: 0.66,
    streakIntensity: 0.72,
    tintWeight: 0.22,
  }));
  goldRibbon.mesh.position.set(1.18, -1.20, 3.00);
  goldRibbon.mesh.rotation.set(shaftAngleX, 0, shaftAngleZ + 0.02);
  g.add(goldRibbon.mesh);

  return {
    group: g,
    glassMat,
    shaft,
    goldRibbon,
    syncUv() {
      const nowLoaded = !!(lancetTex && lancetTex.userData && lancetTex.userData.loaded);
      if (nowLoaded !== appliedWebpState) {
        appliedWebpState = nowLoaded;
        applyUvCrop(nowLoaded);
      }
    },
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
  H = null,
}) {
  const g = new THREE.Group();
  const bakeWoodAO = (geo, opts = {}) => {
    if (H && typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(geo, Object.assign({
        shadowColor: 0x2b180c,
        bottomBand: 0.24,
        bottomStrength: 0.24,
        topBand: 0.14,
        topStrength: 0.12,
        downwardStrength: 0.24,
        maxDarken: 0.36,
      }, opts));
    }
    return geo;
  };

  // 1. 橡木座板 + 下沿哥特尖拱裙板（Modesty Apron，含木构接缝顶点 AO）
  const seat = new THREE.Mesh(bakeWoodAO(tracker.geo(new THREE.BoxGeometry(length, 0.075, 0.48, 4, 2, 2)), {
    bottomBand: 0.42,
    bottomStrength: 0.24,
    downwardStrength: 0.28,
  }), woodMat);
  seat.position.set(0, 0.46, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;

  const frontBullnoseGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, length, 8));
  bakeWoodAO(frontBullnoseGeo, { bottomBand: 0.22, bottomStrength: 0.16, downwardStrength: 0.22 });
  const frontBullnose = new THREE.Mesh(frontBullnoseGeo, darkWoodMat);
  frontBullnose.rotation.z = Math.PI * 0.5;
  frontBullnose.position.set(0, 0.46, -0.24);

  const seatBrassTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.12, 0.022, 0.028)), goldMat);
  seatBrassTrim.position.set(0, 0.495, -0.245);

  const apron = new THREE.Mesh(bakeWoodAO(tracker.geo(new THREE.BoxGeometry(length - 0.18, 0.16, 0.05, 4, 2, 1)), {
    bottomBand: 0.35,
    bottomStrength: 0.22,
    topBand: 0.30,
    topStrength: 0.24,
  }), darkWoodMat);
  apron.position.set(0, 0.35, -0.18);
  g.add(seat, frontBullnose, seatBrassTrim, apron);

  // 2. 凹框亚麻褶饰板（Linenfold Paneling）雕花高靠背 + 竖向哥特立梃与尖拱线脚（座背交界与顶轨下沿接缝 AO）
  const back = new THREE.Mesh(bakeWoodAO(tracker.geo(new THREE.BoxGeometry(length - 0.10, 0.66, 0.075, 4, 4, 1)), {
    bottomBand: 0.22,
    bottomStrength: 0.26,
    topBand: 0.18,
    topStrength: 0.20,
    downwardStrength: 0.18,
  }), oakLinenMat);
  back.position.set(0, 0.80, 0.22);
  back.rotation.x = 0.08;
  back.castShadow = true;
  back.receiveShadow = true;
  g.add(back);

  // 靠背分格雕花竖梃与哥特小尖拱额饰（4 格）
  const bayCount = 4;
  const bayW = (length - 0.26) / bayCount;
  const stileGeo = bakeWoodAO(tracker.geo(new THREE.BoxGeometry(0.075, 0.67, 0.095, 1, 4, 1)), {
    bottomBand: 0.22,
    bottomStrength: 0.24,
    topBand: 0.18,
    topStrength: 0.18,
  });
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
  const topRail = new THREE.Mesh(bakeWoodAO(tracker.geo(new THREE.BoxGeometry(length + 0.04, 0.095, 0.14)), {
    bottomBand: 0.36,
    bottomStrength: 0.22,
    downwardStrength: 0.26,
  }), darkWoodMat);
  topRail.position.set(0, 1.15, 0.255);
  const topCrestBead = new THREE.Mesh(bakeWoodAO(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, length + 0.02, 8)), {
    bottomBand: 0.20,
    bottomStrength: 0.16,
    downwardStrength: 0.20,
  }), woodMat);
  topCrestBead.rotation.z = Math.PI * 0.5;
  topCrestBead.position.set(0, 1.205, 0.255);
  const trimBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.16, 0.026, 0.098)), goldMat);
  trimBar.position.set(0, 1.09, 0.235);
  g.add(topRail, topCrestBead, trimBar);

  // 3. 深红丝绒座垫（含黄铜压边）+ 可翻折深红丝绒跪垫（Kneeler）与铜钉装饰
  const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.18, 0.056, 0.38)), velvetMat);
  cushion.position.set(0, 0.522, -0.01);

  const kneelerBoard = new THREE.Mesh(bakeWoodAO(tracker.geo(new THREE.BoxGeometry(length - 0.24, 0.05, 0.22)), {
    bottomBand: 0.40,
    bottomStrength: 0.24,
    downwardStrength: 0.26,
  }), darkWoodMat);
  kneelerBoard.position.set(0, 0.16, -0.36);
  const kneelerPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.30, 0.052, 0.18)), velvetMat);
  kneelerPad.position.set(0, 0.205, -0.36);
  const kneelerBrassEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.28, 0.018, 0.022)), goldMat);
  kneelerBrassEdge.position.set(0, 0.185, -0.455);
  g.add(cushion, kneelerBoard, kneelerPad, kneelerBrassEdge);

  // 跪垫下方雕花木腿支架 + 铜铆钉点缀
  const kLegGeo = bakeWoodAO(tracker.geo(new THREE.BoxGeometry(0.075, 0.16, 0.16)), {
    bottomBand: 0.42,
    bottomStrength: 0.28,
    topBand: 0.22,
    topStrength: 0.18,
  });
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
  const bookSlope = new THREE.Mesh(bakeWoodAO(tracker.geo(new THREE.BoxGeometry(length - 0.36, 0.036, 0.18)), {
    bottomBand: 0.40,
    bottomStrength: 0.20,
    downwardStrength: 0.26,
  }), woodMat);
  bookSlope.position.set(0, 0.87, 0.33);
  bookSlope.rotation.x = 0.28;
  const bookLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.34, 0.038, 0.028)), goldMat);
  bookLip.position.set(0, 0.845, 0.415);
  g.add(bookSlope, bookLip);

  const corbelGeo = bakeWoodAO(tracker.geo(new THREE.BoxGeometry(0.055, 0.14, 0.14)), {
    bottomBand: 0.35,
    bottomStrength: 0.24,
    downwardStrength: 0.24,
  });
  [-length * 0.34, 0, length * 0.34].forEach((cx) => {
    const corbel = new THREE.Mesh(corbelGeo, darkWoodMat);
    corbel.position.set(cx, 0.78, 0.31);
    g.add(corbel);
  });

  // 3D 精装硬壳封面赞美诗集（皇家蓝/酒红压花精装封皮 + 鎏金书页切口 + 书脊筋纹 + 丝带书签）
  const hymnalCoverBlue = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1649bd, roughness: 0.42, metalness: 0.14 }));
  const hymnalCoverCrimson = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8b1e36, roughness: 0.44, metalness: 0.12 }));
  const hymnalPageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf0d8, roughness: 0.62 }));
  [-length * 0.25, length * 0.25].forEach((bx, bi) => {
    const bookG = new THREE.Group();
    bookG.position.set(bx, 0.915, 0.33);
    bookG.rotation.x = 0.28;
    bookG.rotation.y = bi === 0 ? 0.06 : -0.08;
    const coverMat = bi === 0 ? hymnalCoverBlue : hymnalCoverCrimson;
    const coverBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.010, 0.23)), coverMat);
    coverBot.position.y = -0.016;
    const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.026, 0.215)), hymnalPageMat);
    const coverTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.010, 0.23)), coverMat);
    coverTop.position.y = 0.016;
    const spine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.044, 0.232)), coverMat);
    spine.position.x = -0.155;
    const goldEmblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), goldMat);
    goldEmblem.scale.set(0.9, 0.22, 1.15);
    goldEmblem.position.set(0.01, 0.024, 0);
    const goldTrimFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.25, 0.004, 0.175)), goldMat);
    goldTrimFrame.position.set(0.01, 0.022, 0);
    const ribbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.004, 0.095)), goldMat);
    ribbon.position.set(0.06, 0.002, 0.145);
    bookG.add(coverBot, pages, coverTop, spine, goldTrimFrame, goldEmblem, ribbon);
    g.add(bookG);
  });

  // 5. 两侧三叶尖顶雕花端板（Poppyhead Bench Ends — 哥特尖拱镂空木雕 + 三叶鸢尾尖顶轮廓 + 底座精确贴地 y>=0！）
  const endShape = new THREE.Shape();
  // 在 (z, y) 平面绘制端板剪影，稍后绕 Y 轴旋转成垂直侧面
  endShape.moveTo(-0.34, 0.0);
  endShape.lineTo(0.34, 0.0);
  endShape.lineTo(0.32, 0.12);
  endShape.lineTo(0.28, 0.16);
  endShape.lineTo(0.29, 1.08);
  // 顶部三叶花（Poppyhead Fleur-de-lis Finial）偏后方与靠背优雅融合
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

  // 3A 哥特尖拱镂空木雕窗洞（双联窄尖拱 + 上部四叶玫瑰窗洞，彻底告别实心平板木块！）
  [-0.085, 0.085].forEach((hx) => {
    const lancetHole = new THREE.Path();
    lancetHole.moveTo(hx - 0.056, 0.24);
    lancetHole.lineTo(hx + 0.056, 0.24);
    lancetHole.lineTo(hx + 0.056, 0.64);
    lancetHole.quadraticCurveTo(hx + 0.056, 0.74, hx, 0.80);
    lancetHole.quadraticCurveTo(hx - 0.056, 0.74, hx - 0.056, 0.64);
    lancetHole.closePath();
    endShape.holes.push(lancetHole);
  });
  const roseHole = new THREE.Path();
  roseHole.absarc(0.0, 0.96, 0.085, 0, Math.PI * 2, true);
  endShape.holes.push(roseHole);

  const endGeo = tracker.geo(new THREE.ExtrudeGeometry(endShape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  // 补偿 bevelSize=0.016 向下扩张量，确保端板底面严格贴合地板 y = 0.000 零埋地！
  endGeo.translate(0, 0.016, -0.0475);
  endGeo.rotateY(Math.PI * 0.5);
  bakeWoodAO(endGeo, {
    bottomBand: 0.22,
    bottomStrength: 0.28,
    topBand: 0.10,
    topStrength: 0.10,
    downwardStrength: 0.24,
    cavityBands: [{ y: 0.46, halfSpan: 0.10, strength: 0.14 }],
    maxDarken: 0.36,
  });

  const endArchGeo = tracker.geo(new THREE.TorusGeometry(0.175, 0.016, 6, 16, Math.PI));
  const endRoseTrimGeo = tracker.geo(new THREE.TorusGeometry(0.092, 0.012, 6, 16));
  const endRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  const armRestPadGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.44, 10));
  armRestPadGeo.rotateX(Math.PI * 0.5);
  const footPlinthGeo = bakeWoodAO(tracker.geo(new THREE.BoxGeometry(0.16, 0.08, 0.74)), {
    bottomBand: 0.48,
    bottomStrength: 0.30,
    topBand: 0.18,
    topStrength: 0.12,
  });

  [-length * 0.5, length * 0.5].forEach((sx) => {
    const panel = new THREE.Mesh(endGeo, darkWoodMat);
    panel.position.set(sx, 0, 0.02);
    panel.castShadow = true;
    panel.receiveShadow = true;
    g.add(panel);

    const outDir = sx > 0 ? 1 : -1;
    // 外侧面哥特尖拱金线浮雕 + 镂空玫瑰窗金框 + 三叶中心鎏金花结 + 圆润胡桃木扶手圆垫
    const archTrim = new THREE.Mesh(endArchGeo, goldMat);
    archTrim.rotation.y = Math.PI * 0.5;
    archTrim.position.set(sx + outDir * 0.068, 0.74, 0.02);

    const roseTrim = new THREE.Mesh(endRoseTrimGeo, goldMat);
    roseTrim.rotation.y = Math.PI * 0.5;
    roseTrim.position.set(sx + outDir * 0.068, 0.976, 0.02);

    const verticalFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.52, 0.020)), goldMat);
    verticalFillet.position.set(sx + outDir * 0.068, 0.48, -0.155);
    const verticalFilletB = verticalFillet.clone();
    verticalFilletB.position.z = 0.195;
    const centerMullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.58, 0.024)), goldMat);
    centerMullion.position.set(sx + outDir * 0.056, 0.54, 0.02);

    const poppyRosette = new THREE.Mesh(endRosetteGeo, goldMat);
    poppyRosette.scale.set(0.55, 1.15, 1.15);
    poppyRosette.position.set(sx + outDir * 0.068, 1.36, 0.04);

    const armRest = new THREE.Mesh(armRestPadGeo, woodMat);
    armRest.position.set(sx, 0.74, -0.10);

    const footPlinth = new THREE.Mesh(footPlinthGeo, darkWoodMat);
    footPlinth.position.set(sx, 0.04, 0.02);

    g.add(archTrim, roseTrim, verticalFillet, verticalFilletB, centerMullion, poppyRosette, armRest, footPlinth);
  });

  return g;
}

/**
 * 巴洛克镀金多层雕框 + GPT 博物馆级圣坛油画（painting_chapel_sacred_1 / 2，明亮清晰自发光辅助 + 后撑腿严密退后杜绝穿画！）
 */
function createBaroqueSacredEaselPainting(THREE, tracker, {
  width = 1.14,
  height = 1.56,
  artTex,
  goldMat,
  antiqueGoldMat,
  woodMat,
  darkWoodMat,
  canvasNormalMap,
  glowTex,
  enhanceContrast = false,
}) {
  const eg = new THREE.Group();

  // 按 1.65m 主角黄金美术馆比例精修落地画架（画幅 1.14×1.56m、托画横档 y=0.78m、总高约 2.58m，三足鎏金脚套严格贴合地板 y=0.000 零下陷！）
  const hw = width * 0.5;
  const hh = height * 0.5;
  const ledgeY = 0.78;
  const frameCenterY = ledgeY + hh + 0.05;
  const legSpread = Math.max(0.32, width * 0.31);
  const legH = Math.max(2.05, frameCenterY + hh * 0.36);

  // 1. 精雕哥特胡桃木落地画架（tiltGroup 绕 y=0.055 旋转并令脚套独立锚定地板 y=0.000，杜绝任何负 Y 穿地！）
  const tiltGroup = new THREE.Group();
  tiltGroup.position.set(0, 0.055, 0);
  tiltGroup.rotation.x = -0.085;
  [-legSpread, legSpread].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, legH - 0.06, 0.064)), woodMat);
    leg.position.set(lx * 0.80, (legH - 0.06) * 0.5 + 0.02, -0.02);
    leg.rotation.z = lx > 0 ? 0.095 : -0.095;
    leg.castShadow = true;
    tiltGroup.add(leg);
    // 独立水平接地鎏金脚套（严格 y∈[0.000, 0.095]，零倾斜穿地！）
    const brassShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.084, 0.095, 0.086)), goldMat);
    brassShoe.position.set(lx * 1.04, 0.0475, -0.018);
    eg.add(brassShoe);
  });
  const lowerBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.78, 0.058, 0.054)), darkWoodMat);
  lowerBar.position.set(0, 0.32, -0.018);
  const lowerGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.70, 0.018, 0.062)), goldMat);
  lowerGoldLine.position.set(0, 0.32, -0.018);
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.14, 0.076, 0.18)), woodMat);
  ledge.position.set(0, ledgeY - 0.055, 0.070);
  const ledgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.16, 0.024, 0.028)), goldMat);
  ledgeGold.position.set(0, ledgeY - 0.055, 0.160);

  // 后撑腿：紧凑稳固且严密退居画框之后，脚套精准 y=0.045 贴地零埋入
  const backLegH = Math.max(1.78, frameCenterY + 0.14);
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, backLegH, 0.058)), darkWoodMat);
  backLeg.position.set(0, backLegH * 0.49 + 0.04, -0.44);
  backLeg.rotation.x = 0.21;
  const backShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.074, 0.090, 0.078)), antiqueGoldMat);
  backShoe.position.set(0, 0.045, -0.62);
  const backStrut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.048, 0.24)), darkWoodMat);
  backStrut.position.set(0, backLegH * 0.86, -0.22);
  tiltGroup.add(lowerBar, lowerGoldLine, ledge, ledgeGold);
  eg.add(backLeg, backShoe, backStrut, tiltGroup);

  // 2. 巴洛克多层镀金雕刻画框（三层斜角金框 + 四角雕花涡卷 + 断山花金冠）
  const frameGroup = new THREE.Group();
  frameGroup.position.set(0, frameCenterY - 0.055, 0.064);
  tiltGroup.add(frameGroup);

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

  const outerFrame = new THREE.Mesh(makeRectFrameGeo(hw, hh, hw - 0.10, hh - 0.10, 0.072, 0.030), goldMat);
  outerFrame.castShadow = true;
  const midFrame = new THREE.Mesh(makeRectFrameGeo(hw - 0.088, hh - 0.088, hw - 0.145, hh - 0.145, 0.052, 0.016), antiqueGoldMat);
  midFrame.position.z = 0.022;
  const innerFillet = new THREE.Mesh(makeRectFrameGeo(hw - 0.138, hh - 0.138, hw - 0.168, hh - 0.168, 0.034, 0.010), goldMat);
  innerFillet.position.z = 0.034;
  frameGroup.add(outerFrame, midFrame, innerFillet);

  const cornerGeo = tracker.geo(new THREE.OctahedronGeometry(0.082, 1));
  const cornerRingGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.015, 6, 14));
  [[-hw + 0.05, -hh + 0.05], [hw - 0.05, -hh + 0.05], [-hw + 0.05, hh - 0.05], [hw - 0.05, hh - 0.05]].forEach(([cx, cy]) => {
    const r = new THREE.Mesh(cornerGeo, goldMat);
    r.scale.set(1.1, 1.1, 0.42);
    r.position.set(cx, cy, 0.095);
    const cr = new THREE.Mesh(cornerRingGeo, antiqueGoldMat);
    cr.position.set(cx, cy, 0.092);
    frameGroup.add(r, cr);
  });

  const crownArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.030, 8, 18, Math.PI)), goldMat);
  crownArch.position.set(0, hh - 0.02, 0.068);
  const crownStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.090, 0)), goldMat);
  crownStar.scale.set(0.9, 1.45, 0.42);
  crownStar.position.set(0, hh + 0.24, 0.075);
  [-0.24, 0.24].forEach((sx) => {
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.020, 6, 14)), antiqueGoldMat);
    scroll.position.set(sx, hh + 0.06, 0.072);
    frameGroup.add(scroll);
  });
  frameGroup.add(crownArch, crownStar);

  // 3. 博物馆级高清油画材质（双圣画统一提亮 emissiveIntensity: 0.40 + 高各向异性锐度，纤毫毕现！）
  if (artTex && typeof artTex.anisotropy === 'number') {
    artTex.anisotropy = Math.max(artTex.anisotropy, 8);
  }
  const artMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: enhanceContrast ? 0xe6f0fc : 0xf6f9ff,
    map: artTex,
    emissiveMap: artTex,
    emissive: new THREE.Color(enhanceContrast ? 0xfffdf8 : 0xf8fbff),
    emissiveIntensity: 0.40,
    normalMap: enhanceContrast ? null : (artTex?.userData?.normalMap || canvasNormalMap || null),
    normalScale: new THREE.Vector2(0.08, 0.08),
    roughness: enhanceContrast ? 0.34 : 0.42,
    metalness: 0.04,
  }));
  const canvasMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry((hw - 0.162) * 2.02, (hh - 0.162) * 2.02)), artMat);
  canvasMesh.name = 'chapel_easel_painting_canvas';
  canvasMesh.userData.isSacredEaselCanvas = true;
  canvasMesh.position.z = 0.052;
  frameGroup.add(canvasMesh);

  // 画框背面暗木背板（紧贴画布后方 z = -0.015）
  const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.04, height - 0.04, 0.025)), darkWoodMat);
  backBoard.position.z = -0.015;
  frameGroup.add(backBoard);

  // 顶部精巧黄铜画灯罩 + 对称弧形鹅颈双铜臂（避开中央断山花金冠，牢牢锚入画框顶框实体零悬空！）
  const lampHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 10)), goldMat);
  lampHood.rotation.z = Math.PI * 0.5;
  lampHood.position.set(0, hh + 0.15, 0.28);
  const lampMountGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.070, 0.045));
  const lampCapGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 6));
  [-0.28, 0.28].forEach((lx) => {
    const mountPlate = new THREE.Mesh(lampMountGeo, antiqueGoldMat);
    mountPlate.position.set(lx, hh - 0.035, 0.022);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, hh - 0.02, 0.022),
      new THREE.Vector3(lx, hh + 0.14, 0.055),
      new THREE.Vector3(lx, hh + 0.21, 0.185),
      new THREE.Vector3(lx, hh + 0.155, 0.275),
    ]);
    const armTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.011, 8, false)), goldMat);
    const endCap = new THREE.Mesh(lampCapGeo, antiqueGoldMat);
    endCap.position.set(lx > 0 ? 0.31 : -0.31, hh + 0.15, 0.28);
    frameGroup.add(mountPlate, armTube, endCap);
  });
  frameGroup.add(lampHood);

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
      color: 0xcad6f2,
      map: glassTex,
      emissiveMap: glassTex?.userData?.emissiveMap || glassTex,
      emissive: new THREE.Color(0xd0e0ff),
      emissiveIntensity: 0.78,
      normalMap: glassTex?.userData?.normalMap || null,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: glassTex?.userData?.roughnessMap || null,
      roughness: 0.24,
      metalness: 0.03,
      envMapIntensity: 0.34,
    }));
    const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 3.65)), doorGlassMat);
    glassPane.position.set(0, 2.35, -0.05);
    g.add(glassPane);

    const fanPane = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.32, 20, 0, Math.PI)), doorGlassMat);
    fanPane.position.set(0, 4.25, -0.06);
    g.add(fanPane);

    // 东门彩窗精致 #1E2538 铅条格栅与拱顶放射铅条
    const doorLeadMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2538,
      roughness: 0.54,
      metalness: 0.38,
      envMapIntensity: 0.42,
    }));
    const doorLeadVertGeo = tracker.geo(new THREE.BoxGeometry(0.022, 3.65, 0.018));
    [-0.64, 0, 0.64].forEach((lx) => {
      const lv = new THREE.Mesh(doorLeadVertGeo, doorLeadMat);
      lv.position.set(lx, 2.35, -0.036);
      g.add(lv);
    });
    const doorLeadHorzGeo = tracker.geo(new THREE.BoxGeometry(2.15, 0.020, 0.018));
    [1.08, 1.92, 2.76, 3.60].forEach((ly) => {
      const lh = new THREE.Mesh(doorLeadHorzGeo, doorLeadMat);
      lh.position.set(0, ly, -0.036);
      g.add(lh);
    });
    const fanRimLead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.30, 0.018, 6, 24, Math.PI)), doorLeadMat);
    fanRimLead.position.set(0, 4.25, -0.044);
    g.add(fanRimLead);
    const fanSpokeGeo = tracker.geo(new THREE.BoxGeometry(0.018, 1.30, 0.016));
    for (let fk = 1; fk <= 5; fk++) {
      const fa = (fk / 6) * Math.PI;
      const fs = new THREE.Mesh(fanSpokeGeo, doorLeadMat);
      fs.position.set(Math.cos(fa) * 0.65, 4.25 + Math.sin(fa) * 0.65, -0.044);
      fs.rotation.z = fa - Math.PI * 0.5;
      g.add(fs);
    }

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
    // 左门侧西墙皇家仪仗垂旗：退贴西墙内面（局部 z = -0.25）并移至北侧空墙段（局部 x = 5.05 -> 世界 z = -4.65，避开西墙双圣画与门柱）+ 双锻金墙壁托架与背板零浮空！
    const flagLocalX = 5.05;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 8)), goldMat);
    pole.rotation.z = Math.PI * 0.5;
    pole.position.set(flagLocalX, 5.25, -0.11);
    const flag = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.08, 3.1)), bannerMat);
    flag.position.set(flagLocalX, 3.65, -0.12);
    const poleFinialGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.12, 8));
    const flagBracketGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.18, 8));
    flagBracketGeo.rotateX(Math.PI * 0.5);
    const flagPlateGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.24, 0.032));
    [-1, 1].forEach((sgn) => {
      const fin = new THREE.Mesh(poleFinialGeo, goldMat);
      fin.rotation.z = -sgn * Math.PI * 0.5;
      fin.position.set(flagLocalX + sgn * 0.68, 5.25, -0.11);
      const arm = new THREE.Mesh(flagBracketGeo, goldMat);
      arm.position.set(flagLocalX + sgn * 0.46, 5.25, -0.19);
      const plate = new THREE.Mesh(flagPlateGeo, goldMat);
      plate.position.set(flagLocalX + sgn * 0.46, 5.19, -0.245);
      g.add(fin, arm, plate);
    });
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
  // 门柱正面火把壁灯：内收居中贴合实心门柱 jamb（x = ±1.55, z = +0.475），补壁座背板、横托臂与斜撑（彻底消除门柱外 12.5cm 悬空！）
  const torchPlateGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.34, 0.05));
  const torchArmGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.045, 0.22));
  const torchBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.22, 6));
  [-1.55, 1.55].forEach((sx) => {
    const plate = new THREE.Mesh(torchPlateGeo, goldMat);
    plate.position.set(sx, 2.74, 0.475);
    const arm = new THREE.Mesh(torchArmGeo, goldMat);
    arm.position.set(sx, 2.74, 0.56);
    const brace = new THREE.Mesh(torchBraceGeo, goldMat);
    brace.position.set(sx, 2.66, 0.55);
    brace.rotation.x = 0.78;
    const holder = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.04, 0.42, 8)), goldMat);
    holder.position.set(sx, 2.86, 0.64);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.065, 0.22, 6)), flameMat);
    fl.position.set(sx, 3.17, 0.64);
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(sx, 3.17, 0.67);
    halo.scale.set(0.95, 0.95, 1);
    g.add(plate, arm, brace, holder, fl, halo);
    sconceFlames.push(fl);
  });

  const sconceLight = new THREE.PointLight(isRight ? 0xbae6fd : 0xffcb78, 0.68, 9, 1.8);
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
        doorGlassMat.emissiveIntensity = THREE.MathUtils.clamp(
          0.74 + (env.sunFactor || 0) * 0.07 + (env.duskFactor || 0) * 0.05 + (env.lightningFlash || 0) * 0.08,
          0.72,
          0.88
        );
      }
      if (portalGlowMat) {
        portalGlowMat.opacity = (0.10 + (env.sunFactor || 0) * 0.10 + (env.duskFactor || 0) * 0.10 + (env.lightningFlash || 0) * 0.18) * flk;
      }
      sconceLight.intensity = (0.56 + (env.duskFactor || 0) * 0.24 + (env.nightFactor || 0) * 0.42) * flk;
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

  // 4 枚优雅哥特雕花 S 卷胡桃木牛腿托架（ExtrudeGeometry 巴洛克涡卷轮廓 + 鎏金卷草花结，彻底取代直愣黑木撑条，精确避开 ±1.88 面板金框！）
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0.0, 0.0);
  corbelShape.lineTo(0.0, 0.96);
  corbelShape.lineTo(0.42, 0.96);
  corbelShape.lineTo(0.42, 0.84);
  corbelShape.bezierCurveTo(0.42, 0.62, 0.26, 0.56, 0.22, 0.42);
  corbelShape.bezierCurveTo(0.18, 0.28, 0.14, 0.14, 0.04, 0.0);
  corbelShape.closePath();
  const corbelVoluteGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 16,
  }));
  corbelVoluteGeo.translate(0, 0, -0.07);
  corbelVoluteGeo.rotateY(-Math.PI * 0.5);

  const corbelScrollGeo = tracker.geo(new THREE.TorusGeometry(0.072, 0.018, 8, 16));
  corbelScrollGeo.rotateY(Math.PI * 0.5);
  [-2.48, -1.26, 1.26, 2.48].forEach((cx) => {
    const cb = new THREE.Mesh(corbelVoluteGeo, woodMat);
    cb.position.set(cx, 2.34, 0.80);
    cb.castShadow = true;
    const capPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.065, 0.46)), goldMat);
    capPad.position.set(cx, 3.29, 1.00);
    const upperCurl = new THREE.Mesh(corbelScrollGeo, goldMat);
    upperCurl.position.set(cx, 3.06, 1.12);
    const lowerCurl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 10, 10)), antiqueGoldMat);
    lowerCurl.position.set(cx, 2.54, 0.92);
    g.add(cb, capPad, upperCurl, lowerCurl);
  });

  // 3. 三塔两翼阶梯风箱木雕音管框（精控塔尖高度，配合 scaleY=0.74 确保全部塔尖与高音管 100% 低于拱肋与前景大拱！）
  const towerPilasters = [
    { x: -2.56, h: 6.55, spireH: 1.18, isOuter: true },
    { x: -1.48, h: 5.25, spireH: 0.90, isOuter: false },
    { x: -0.78, h: 6.05, spireH: 1.08, isOuter: false },
    { x: 0.78, h: 6.05, spireH: 1.08, isOuter: false },
    { x: 1.48, h: 5.25, spireH: 0.90, isOuter: false },
    { x: 2.56, h: 6.55, spireH: 1.18, isOuter: true },
  ];

  const finialRingGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.024, 6, 14));
  finialRingGeo.rotateX(Math.PI * 0.5);
  const crocketDotGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));

  towerPilasters.forEach((tp) => {
    const w = tp.isOuter ? 0.30 : 0.22;
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, tp.h, 0.34)), darkWoodMat);
    pil.position.set(tp.x, 3.45 + tp.h * 0.5, 0.78);
    pil.castShadow = true;

    const pilTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, tp.h - 0.3, 0.06)), goldMat);
    pilTrim.position.set(tp.x, 3.45 + tp.h * 0.5, 0.96);

    const topY = 3.45 + tp.h;
    const crownCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(w * 0.85, w * 0.65, 0.24, 8)), woodMat);
    crownCap.position.set(tp.x, topY + 0.12, 0.78);
    const collar = new THREE.Mesh(finialRingGeo, goldMat);
    collar.position.set(tp.x, topY + 0.24, 0.78);
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(w * 0.66, tp.spireH, 6)), goldMat);
    spire.position.set(tp.x, topY + 0.24 + tp.spireH * 0.5, 0.78);
    const fleuron = new THREE.Mesh(crocketDotGeo, goldMat);
    fleuron.scale.set(0.9, 1.7, 0.9);
    fleuron.position.set(tp.x, topY + 0.26 + tp.spireH, 0.78);
    g.add(pil, pilTrim, crownCap, collar, spire, fleuron);

    for (let c = 0; c < 3; c++) {
      const cy = topY + 0.38 + c * (tp.spireH * 0.25);
      const cr = (w * 0.60) * (1 - c * 0.24);
      [-cr, cr].forEach((ox) => {
        const crk = new THREE.Mesh(crocketDotGeo, antiqueGoldMat);
        crk.position.set(tp.x + ox, cy, 0.78);
        g.add(crk);
      });
    }
  });

  // 阶梯管塔镂空哥特木雕垂花饰板（Pipe Shades）+ 阶梯横冠梁
  const pipeBays = [
    { x: -2.02, w: 1.06, topY: 9.25, gableH: 0.64 },
    { x: -1.13, w: 0.68, topY: 8.35, gableH: 0.42 },
    { x: 0.0, w: 1.54, topY: 9.35, gableH: 0.86 },
    { x: 1.13, w: 0.68, topY: 8.35, gableH: 0.42 },
    { x: 2.02, w: 1.06, topY: 9.25, gableH: 0.64 },
  ];

  pipeBays.forEach((bay) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bay.w + 0.14, 0.22, 0.36)), darkWoodMat);
    beam.position.set(bay.x, bay.topY, 0.74);
    const beamGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bay.w + 0.18, 0.055, 0.40)), goldMat);
    beamGold.position.set(bay.x, bay.topY + 0.13, 0.74);

    const shadeArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(bay.w * 0.42, 0.038, 6, 16, Math.PI)),
      goldMat
    );
    shadeArch.position.set(bay.x, bay.topY - 0.46, 0.78);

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

    const gRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bay.gableH * 0.22, 0.022, 6, 14)), antiqueGoldMat);
    gRing.position.set(bay.x, bay.topY + 0.12 + bay.gableH * 0.36, 0.78);
    const gTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.075, 0.36, 6)), goldMat);
    gTip.position.set(bay.x, bay.topY + 0.28 + bay.gableH, 0.76);

    g.add(beam, beamGold, shadeArch, gable, gRing, gTip);
  });

  // 上层音管横梁护栏（拉紧 25 根黄铜音管）
  [5.25, 7.25].forEach((ry) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 0.11, 0.11)), goldMat);
    rail.position.set(0, ry, 0.65);
    g.add(rail);
  });

  // 4. 精雕三层阶梯黑白键演奏台（Console）+ 左右斜置音栓排 + 哥特雕花谱架 + 车削雕花腿红绒长琴凳 + 低音踏板
  const consoleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.94, 0.96)), woodMat);
  consoleBase.position.set(0, 0.54, 1.06);
  consoleBase.castShadow = true;
  const consoleBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.54, 1.62, 0.42)), darkWoodMat);
  consoleBack.position.set(0, 0.88, 0.84);
  const consoleTopCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.07, 0.50)), goldMat);
  consoleTopCornice.position.set(0, 1.70, 0.86);
  // 阶梯状两侧雕花木颊板（Key Cheeks）
  [-1.24, 1.24].forEach((cx) => {
    const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.74, 0.82)), woodMat);
    cheek.position.set(cx, 1.28, 1.18);
    const cheekTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.125, 0.035, 0.84)), goldMat);
    cheekTrim.position.set(cx, 1.66, 1.18);
    g.add(cheek, cheekTrim);
  });
  g.add(consoleBase, consoleBack, consoleTopCornice);

  // 高对比象牙白键（微暖光泽保证暮色清晰可读）与乌木黑键
  const ivoryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffef2,
    emissive: new THREE.Color(0xfff6d8),
    emissiveIntensity: 0.14,
    roughness: 0.22,
    metalness: 0.04,
  }));
  const ebonyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x111218, roughness: 0.26, metalness: 0.16 }));
  const keySlotMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.75 }));
  const ivoryCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffbe6,
    emissive: new THREE.Color(0xffeeb8),
    emissiveIntensity: 0.16,
    roughness: 0.24,
  }));

  // 三层阶梯式黑白琴键排（明确前出阶梯差 + 白键分缝线 + 2-3-2-3 标准八度乌木黑键）
  const blackKeyPattern = [1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0];
  for (let manual = 0; manual < 3; manual++) {
    const ky = 1.04 + manual * 0.155;
    const kz = 1.54 - manual * 0.165;
    // 键床胡桃木底托 + 金边压条
    const keySlip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.055, 0.26)), darkWoodMat);
    keySlip.position.set(0, ky - 0.032, kz - 0.01);
    const keySlipGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.90, 0.016, 0.025)), goldMat);
    keySlipGold.position.set(0, ky - 0.042, kz + 0.125);
    const whiteBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 0.056, 0.23)), ivoryMat);
    whiteBed.position.set(0, ky, kz);
    g.add(keySlip, keySlipGold, whiteBed);

    // 白键清晰分键刻槽（15 枚大白键清晰可读）
    for (let w = -7; w <= 7; w++) {
      const div = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.008, 0.060, 0.235)), keySlotMat);
      div.position.set(w * 0.118, ky + 0.002, kz);
      g.add(div);
    }
    // 标准 2-3 组黑键排（明显高于白键便于远景识别）
    for (let k = 0; k < blackKeyPattern.length; k++) {
      if (!blackKeyPattern[k]) continue;
      const bx = -0.77 + k * 0.118;
      const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.054, 0.052, 0.135)), ebonyMat);
      bk.position.set(bx, ky + 0.044, kz - 0.042);
      g.add(bk);
    }
  }

  // 左右斜置音栓排（Angled Stop Jambs：双列×4 行带象牙圆面与铜杆音栓）
  const stopStemGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.09, 8));
  stopStemGeo.rotateX(Math.PI * 0.5);
  const stopFaceGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.030, 0.024, 12));
  stopFaceGeo.rotateX(Math.PI * 0.5);
  [-1, 1].forEach((side) => {
    const jamb = new THREE.Group();
    jamb.position.set(side * 1.07, 1.34, 1.36);
    jamb.rotation.y = side * -0.34;
    const board = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.62, 0.065)), darkWoodMat);
    const boardTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.64, 0.035)), goldMat);
    boardTrim.position.z = -0.02;
    jamb.add(board, boardTrim);
    for (let col = 0; col < 2; col++) {
      for (let row = 0; row < 4; row++) {
        const kx = (col - 0.5) * 0.125;
        const ky = -0.19 + row * 0.125;
        const stem = new THREE.Mesh(stopStemGeo, goldMat);
        stem.position.set(kx, ky, 0.055);
        const face = new THREE.Mesh(stopFaceGeo, ivoryCapMat);
        face.position.set(kx, ky, 0.102);
        jamb.add(stem, face);
      }
    }
    g.add(jamb);
  });

  // 哥特雕花谱架（镂空金框胡桃木谱架 + 烫金乐谱 + 双侧小型铜谱灯）
  const musicDeskG = new THREE.Group();
  musicDeskG.position.set(0, 1.88, 1.02);
  musicDeskG.rotation.x = -0.24;
  const deskFrameBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.66, 0.038)), woodMat);
  const deskGoldBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.70, 0.024)), goldMat);
  deskGoldBorder.position.z = -0.012;
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.048, 0.10)), goldMat);
  deskLip.position.set(0, -0.32, 0.045);
  const deskCrestArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 6, 16, Math.PI)), goldMat);
  deskCrestArch.position.set(0, 0.34, 0.01);
  const scoreBrightMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: scoreMat.map || null,
    color: 0xffffff,
    emissiveMap: scoreMat.map || null,
    emissive: new THREE.Color(0xfff4d6),
    emissiveIntensity: 0.18,
    roughness: 0.64,
  }));
  const rack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.56, 0.022)), scoreBrightMat);
  rack.position.z = 0.028;
  musicDeskG.add(deskFrameBack, deskGoldBorder, deskLip, deskCrestArch, rack);
  g.add(musicDeskG);

  // 车削雕花四腿红绒长琴凳（LatheGeometry 车削巴洛克胡桃木腿 + 鎏金束环 + H 形横撑 + 丝绒软座）
  const benchGroup = new THREE.Group();
  benchGroup.position.set(0, 0, 2.02);
  const benchFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 0.085, 0.48)), woodMat);
  benchFrame.position.y = 0.60;
  benchFrame.castShadow = true;
  const benchGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.71, 0.024, 0.50)), goldMat);
  benchGoldTrim.position.y = 0.57;
  const benchSeat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.085, 0.42)), velvetMat);
  benchSeat.position.y = 0.675;
  benchGroup.add(benchFrame, benchGoldTrim, benchSeat);

  const benchLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.046, 0.00),
    new THREE.Vector2(0.056, 0.036),
    new THREE.Vector2(0.034, 0.095),
    new THREE.Vector2(0.052, 0.165),
    new THREE.Vector2(0.036, 0.245),
    new THREE.Vector2(0.058, 0.365),
    new THREE.Vector2(0.044, 0.465),
    new THREE.Vector2(0.054, 0.560),
  ], 14));
  const benchCollarGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.008, 6, 14));
  benchCollarGeo.rotateX(Math.PI * 0.5);
  [[-0.72, -0.17], [0.72, -0.17], [-0.72, 0.17], [0.72, 0.17]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(benchLegGeo, woodMat);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const col = new THREE.Mesh(benchCollarGeo, goldMat);
    col.position.set(lx, 0.165, lz);
    benchGroup.add(leg, col);
  });
  // 车削琴凳底部 H 形横撑
  const benchLongBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 1.44, 10)), darkWoodMat);
  benchLongBar.rotation.z = Math.PI * 0.5;
  benchLongBar.position.y = 0.165;
  [-0.72, 0.72].forEach((sx) => {
    const sideBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8)), darkWoodMat);
    sideBar.rotation.x = Math.PI * 0.5;
    sideBar.position.set(sx, 0.165, 0);
    benchGroup.add(sideBar);
  });
  benchGroup.add(benchLongBar);
  g.add(benchGroup);

  // 低音脚踏键阵（原木自然键 + 乌木半音键）
  for (let p = -7; p <= 7; p++) {
    const pedal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.036, 0.62)), woodMat);
    pedal.position.set(p * 0.105, 0.04, 1.56);
    g.add(pedal);
    if (p < 7 && Math.abs(p % 3) !== 1) {
      const sharp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.044, 0.18)), ebonyMat);
      sharp.position.set(p * 0.105 + 0.052, 0.072, 1.32);
      g.add(sharp);
    }
  }

  // 5. 25 根独立可点亮律动的闪耀黄铜音管 + 立体镀金音管唇口（Labium）+ 调音冠环（压低高度彻底避免与拱肋穿模）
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
    const twinWing = Math.pow(absU, 1.35) * 2.70;
    const centerCrown = Math.exp(-u * u * 7.5) * 2.25;
    const pipeH = 2.95 + twinWing + centerCrown;
    const pipeR = 0.056 + (pipeH - 2.9) * 0.011;
    const px = u * 2.34;
    const pz = 0.34 - Math.cos(absU * Math.PI * 1.5) * 0.16;

    const pipeMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c46c,
      emissive: new THREE.Color(0x6c4d18),
      emissiveIntensity: 0.18,
      roughness: 0.22,
      metalness: 0.84,
      envMapIntensity: 1.45,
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

  // 共享高精度 PBR 材质库（背景墙使用极细浅缝圣礼拜堂石灰石；簇柱与拱肋统一绑定纯净雪瓷大理石，绝不贴 ashlar 砖缝！）
  const stoneTex = worldTex.stoneWall('porcelain').clone();
  stoneTex.wrapS = THREE.RepeatWrapping;
  stoneTex.wrapT = THREE.RepeatWrapping;
  stoneTex.repeat.set(6, 3);
  stoneTex.needsUpdate = true;
  tracker.tex(stoneTex);

  const wallNorm6x3 = cloneRepeatPbr(THREE, tracker, stoneTex?.userData?.normalMap || worldTex?.normals?.marble, 6, 3);
  const wallRough6x3 = cloneRepeatPbr(THREE, tracker, stoneTex?.userData?.roughnessMap || worldTex?.roughness?.marble, 6, 3);

  const stoneWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6f8fc,
    map: stoneTex,
    normalMap: wallNorm6x3,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: wallRough6x3,
    roughness: 0.66,
    metalness: 0.04,
  }));

  // 簇柱与拱肋专用纯净雪瓷大理石（优先 worldTex.carvedMarble?.() / worldTex.normals?.marble，零砖缝斑马纹！）
  const rawCarvedMarble = typeof worldTex?.carvedMarble === 'function' ? worldTex.carvedMarble() : null;
  const carvedMarbleMap = rawCarvedMarble?.isTexture
    ? rawCarvedMarble
    : (rawCarvedMarble?.map || texLib?.marble?.map || null);
  const carvedMarbleNorm =
    rawCarvedMarble?.userData?.normalMap ||
    rawCarvedMarble?.normalMap ||
    worldTex?.normals?.marble ||
    texLib?.marble?.normalMap ||
    null;
  const carvedMarbleRough =
    rawCarvedMarble?.userData?.roughnessMap ||
    rawCarvedMarble?.roughnessMap ||
    worldTex?.roughness?.marble ||
    texLib?.marble?.roughnessMap ||
    null;

  const hasVertAO = typeof H?.applyVerticalCavityAO === 'function';
  const bakeCavityAO = (geo, opts) => {
    if (hasVertAO) H.applyVerticalCavityAO(geo, opts);
    return geo;
  };

  const pierStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce4f0,
    map: carvedMarbleMap,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: carvedMarbleRough,
    roughness: 0.56,
    metalness: 0.04,
    envMapIntensity: 0.58,
  }));

  const pierAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0e8f4,
    map: carvedMarbleMap,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap: carvedMarbleRough,
    roughness: 0.54,
    metalness: 0.04,
    envMapIntensity: 0.58,
  }));

  // 专用于烘焙柱基/柱头/圣坛接缝顶点 AO 的雪瓷大理石材质（控反照与粗糙度，杜绝中左柱白曝、清晰显露柱身棱槽与接缝 AO！）
  const pierStoneAoMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9e2ef,
    map: carvedMarbleMap,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.30, 0.30),
    roughnessMap: carvedMarbleRough,
    roughness: 0.58,
    metalness: 0.04,
    envMapIntensity: 0.56,
    vertexColors: hasVertAO,
  }));

  const pierAccentAoMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce4f0,
    map: carvedMarbleMap,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: carvedMarbleRough,
    roughness: 0.56,
    metalness: 0.04,
    envMapIntensity: 0.58,
    vertexColors: hasVertAO,
  }));

  // 彩窗锐利 #1E2538 深青铅条与内嵌花窗棂材质（逆光轮廓刀刻般清晰，严对标 Obs-RefBenchmarks-1 铅线规范）
  const traceryStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    normalMap: worldTex?.normals?.marble || null,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: worldTex?.roughness?.marble || null,
    roughness: 0.56,
    metalness: 0.32,
    envMapIntensity: 0.42,
  }));

  // 圣礼拜堂经典皇家群青星空蓝穹顶材质（含适度环境受光 + 微自发光 0.26，彻底消灭 #050408 死黑天花板！）
  const starVaultTex = createStarVaultTextures(THREE, tracker);
  const darkVaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: starVaultTex,
    emissiveMap: starVaultTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.26,
    normalMap: cloneRepeatPbr(THREE, tracker, starVaultTex?.userData?.normalMap || worldTex?.normals?.marble, 7, 3),
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughness: 0.68,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));

  // 反塑料古董锻金 / 锻铜 PBR 材质（挂接锻铁法线与微粗糙肌理 + 温和防背光死暗自发光金属高光）
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfb868,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.34, 0.34),
    roughnessMap: worldTex?.roughness?.iron || null,
    emissive: new THREE.Color(0x5c4215),
    emissiveIntensity: 0.19,
    roughness: 0.34,
    metalness: 0.84,
    envMapIntensity: 1.42,
  }));

  const antiqueGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29648,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.40, 0.40),
    roughnessMap: worldTex?.roughness?.iron || null,
    emissive: new THREE.Color(0x5c4215),
    emissiveIntensity: 0.17,
    roughness: 0.38,
    metalness: 0.82,
    envMapIntensity: 1.36,
  }));

  const darkWoodTex = worldTex.woodPlanks('dark').map;
  const walnutNorm = darkWoodTex?.userData?.normalMap || worldTex?.normals?.walnut || null;
  const walnutRough = darkWoodTex?.userData?.roughnessMap || worldTex?.roughness?.walnut || null;

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e5d38,
    map: darkWoodTex,
    normalMap: walnutNorm,
    normalScale: new THREE.Vector2(0.60, 0.60),
    roughnessMap: walnutRough,
    roughness: 0.46,
    metalness: 0.05,
  }));
  const darkWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x674024,
    map: darkWoodTex,
    normalMap: walnutNorm,
    normalScale: new THREE.Vector2(0.56, 0.56),
    roughnessMap: walnutRough,
    roughness: 0.50,
    metalness: 0.07,
  }));

  // 哥特雕刻亚麻褶饰橡木材质（长椅靠背与管风琴木匣，手擦哑光实木去亮漆塑料反光！）
  const oakLinenTex = createGothicOakPewTextures(THREE, tracker);
  const oakLinenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakLinenTex.map,
    normalMap: oakLinenTex.map?.userData?.normalMap || oakLinenTex.normalMap || worldTex?.normals?.walnut || null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: oakLinenTex.map?.userData?.roughnessMap || oakLinenTex.roughnessMap || worldTex?.roughness?.walnut || null,
    roughness: 0.64,
    metalness: 0.03,
  }));

  // 祈祷长椅专用顶点接缝 AO 雕刻橡木/胡桃木材质（oakLinenAoMat 粗糙度升至 0.66 去亮漆塑料反光）
  const walnutAoMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e5d38,
    map: darkWoodTex,
    normalMap: walnutNorm,
    normalScale: new THREE.Vector2(0.60, 0.60),
    roughnessMap: walnutRough,
    roughness: 0.58,
    metalness: 0.03,
    vertexColors: hasVertAO,
  }));
  const darkWalnutAoMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x674024,
    map: darkWoodTex,
    normalMap: walnutNorm,
    normalScale: new THREE.Vector2(0.56, 0.56),
    roughnessMap: walnutRough,
    roughness: 0.62,
    metalness: 0.04,
    vertexColors: hasVertAO,
  }));
  const oakLinenAoMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakLinenTex.map,
    normalMap: oakLinenTex.map?.userData?.normalMap || oakLinenTex.normalMap || worldTex?.normals?.walnut || null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: oakLinenTex.map?.userData?.roughnessMap || oakLinenTex.roughnessMap || worldTex?.roughness?.walnut || null,
    roughness: 0.66,
    metalness: 0.03,
    vertexColors: hasVertAO,
  }));

  const velvetCrimsonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x861e34,
    normalMap: worldTex?.normals?.tapestry || null,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: worldTex?.roughness?.tapestry || null,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const chapelBannerTex =
    worldTex?.heraldryTexture?.('banner_vesteria_chapel') ||
    worldTex?.artTexture?.('banner_vesteria_chapel') ||
    texLib?.bannerFabric?.map ||
    null;
  const royalBannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chapelBannerTex,
    normalMap: chapelBannerTex?.userData?.normalMap || texLib?.bannerFabric?.normalMap || worldTex?.normals?.tapestry || null,
    normalScale: new THREE.Vector2(0.60, 0.60),
    roughnessMap: chapelBannerTex?.userData?.roughnessMap || worldTex?.roughness?.tapestry || null,
    roughness: 0.80,
    metalness: 0.08,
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
    color: 0xf6f9ff,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.04,
    normalMap: worldTex?.normals?.tapestry || null,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.74,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));

  const hymnScoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createHymnScoreTex(THREE, tracker, H),
    roughness: 0.72,
  }));

  const glowTex = worldTex.glowDisc();

  /* ==========================================================================
   * 阶段 1 · 精制：雪瓷大理石拼花地面、绯红金边长毯、哥特簇柱与贝塞尔四分肋拱穹顶
   * ========================================================================== */

  // 1.1 礼拜堂细腻微磨雪瓷石板拼花地面（1024px 单砖随机明暗 Anti-Tiling + 深陷砖缝 AO + 高对比颗粒粗糙度与法线，零塑料反光）
  const marbleFloorTex = createChapelMarbleTextures(THREE, tracker);
  const floorRoughMap = marbleFloorTex.map?.userData?.roughnessMap || marbleFloorTex.roughnessMap || worldTex?.roughness?.marble || null;
  const floorNormMap = marbleFloorTex.map?.userData?.normalMap || marbleFloorTex.normalMap || worldTex?.normals?.marble || texLib?.marble?.normalMap || null;
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    map: marbleFloorTex.map,
    roughnessMap: floorRoughMap,
    normalMap: floorNormMap,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughness: floorRoughMap ? 1.0 : 0.48,
    metalness: 0.04,
    envMapIntensity: 0.60,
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
  const mainCarpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.6, 0.0020, 2.35)), carpetMat);
  mainCarpet.position.set(0, 0.0010, 0.4);
  mainCarpet.receiveShadow = true;
  root.add(mainCarpet);

  // 紧贴红毯边沿 <= 2.4mm 扁平镶金边条（顶面严守 y <= 0.0024，零金棍横穿双脚且严居彩光 0.003 与双靴影 0.016 之下！）
  const frontFlatTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.64, 0.0022, 0.06)), goldMat);
  frontFlatTrim.position.set(0, 0.0013, 1.56);
  const backTrimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.20, 0.0022, 0.06)), goldMat);
  backTrimL.position.set(-8.72, 0.0013, -0.76);
  const backTrimR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.20, 0.0022, 0.06)), goldMat);
  backTrimR.position.set(8.72, 0.0013, -0.76);
  root.add(frontFlatTrim, backTrimL, backTrimR);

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
  const altarRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.0022, 2.72)), altarCarpetMat);
  altarRunner.position.set(0, 0.0011, -1.78);
  altarRunner.receiveShadow = true;
  root.add(altarRunner);
  // 圣坛红毯左右 <= 2.4mm 扁平镶金边条（优雅止于圣坛首阶前，绝不穿阶）
  [-1.58, 1.58].forEach((tx) => {
    const rTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.0022, 1.62)), goldMat);
    rTrim.position.set(tx, 0.0013, -1.56);
    root.add(rTrim);
  });

  // 1.3 后墙、两侧端墙与护墙板（后墙收顶于 y = 11.05m，完整包覆彩窗尖顶 9.93m / 玫瑰窗外框 10.09m / 上柱头 10.18m，上方经高墙星穹檐口线脚衔接群青星空穹顶）
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38, 11.05, 0.8)), stoneWallMat);
  backWall.position.set(0, 5.525, -6.75);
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
  // 已移除横穿彩窗拱顶的高墙悬挑横带 midStringcourse，由高层雪瓷檐口与拱肋承托，彻底杜绝浮空横条
  root.add(wainscot, dadoRail);

  // 高墙星穹阶梯雪瓷石檐口与细鎏金压条（Clerestory Cornice Molding：沿后墙顶 y = 11.05m, z = -6.28 退藏于后排簇柱后方，零 Z-fighting 衔接后墙与群青星空穹顶）
  {
    const clerestoryCornice = new THREE.Group();
    clerestoryCornice.name = 'chapel_clerestory_cornice_molding';

    const lowerBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.8, 0.13, 0.20)), pierStoneMat);
    lowerBed.position.set(0, 10.975, -6.28);
    lowerBed.receiveShadow = true;

    const lowerGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.8, 0.032, 0.24)), goldMat);
    lowerGoldFillet.position.set(0, 11.045, -6.27);

    const mainCorona = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.8, 0.14, 0.28)), pierAccentMat);
    mainCorona.position.set(0, 11.125, -6.26);
    mainCorona.receiveShadow = true;

    const upperGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.8, 0.028, 0.30)), goldMat);
    upperGoldTrim.position.set(0, 11.198, -6.25);

    const upperCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.8, 0.075, 0.22)), pierStoneMat);
    upperCap.position.set(0, 11.242, -6.28);

    clerestoryCornice.add(lowerBed, lowerGoldFillet, mainCorona, upperGoldTrim, upperCap);
    root.add(clerestoryCornice);
  }

  // 已彻底删除玫瑰窗外圈横腰戳进左右柱腰的多余白色尖拱细管（sanctuaryOrders），完整释放深凹四阶雪瓷玫瑰窗石框与 ±3.25 纯净簇柱！

  // 中央圣坛玫瑰窗下方背墙：五联哥特浅浮雕盲拱列柱（Blind Arcading Reredos）+ 上下鎏金腰线 + 拱肩四叶花结（顶线 3.795 < 玫瑰窗底缘 3.81，彻底零穿模！）
  {
    const blindArcading = new THREE.Group();
    blindArcading.name = 'chapel_sanctuary_blind_arcading';
    const wallZ = -6.28;
    const baseY = 1.38;
    const springY = 2.98;
    const apexY = 3.56;
    const bayCount = 5;
    const totalW = 5.60;
    const bayW = totalW / bayCount;
    const nicheBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdceafc,
      normalMap: carvedMarbleNorm,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughness: 0.42,
      metalness: 0.06,
    }));

    // 下腰线（承接护墙板金线）+ 上腰线（紧托玫瑰彩窗底石框下方 y = 3.70..3.79，零碰触 3.81 窗框！）
    const lowerBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.10, 0.12, 0.22)), pierAccentMat);
    lowerBelt.position.set(0, baseY, wallZ + 0.04);
    const lowerGoldBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.14, 0.042, 0.25)), goldMat);
    lowerGoldBelt.position.set(0, baseY + 0.08, wallZ + 0.05);
    const upperBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.14, 0.14, 0.24)), pierAccentMat);
    upperBelt.position.set(0, 3.70, wallZ + 0.05);
    const upperGoldBeltA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.18, 0.036, 0.27)), goldMat);
    upperGoldBeltA.position.set(0, 3.62, wallZ + 0.06);
    const upperGoldBeltB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.18, 0.032, 0.27)), goldMat);
    upperGoldBeltB.position.set(0, 3.78, wallZ + 0.06);
    blindArcading.add(lowerBelt, lowerGoldBelt, upperBelt, upperGoldBeltA, upperGoldBeltB);

    // 6 根精致雪瓷盲拱附柱 + 5 跨哥特尖拱浅浮雕壁龛 + 三叶花结与拱肩四叶雕饰
    const colGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.064, springY - baseY, 12));
    const capGeo = tracker.geo(new THREE.CylinderGeometry(0.105, 0.062, 0.14, 8));
    const baseGeo = tracker.geo(new THREE.CylinderGeometry(0.074, 0.102, 0.14, 8));
    const trefoilGeo = tracker.geo(new THREE.TorusGeometry(0.105, 0.017, 6, 16));
    const spandrelBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));
    const spandrelRingGeo = tracker.geo(new THREE.TorusGeometry(0.064, 0.012, 6, 12));

    for (let i = 0; i <= bayCount; i++) {
      const cx = -totalW * 0.5 + i * bayW;
      const col = new THREE.Mesh(colGeo, pierAccentMat);
      col.position.set(cx, (baseY + springY) * 0.5, wallZ + 0.07);
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.set(cx, springY - 0.04, wallZ + 0.07);
      const bs = new THREE.Mesh(baseGeo, pierStoneMat);
      bs.position.set(cx, baseY + 0.10, wallZ + 0.07);
      blindArcading.add(col, cap, bs);

      if (i > 0 && i < bayCount) {
        const spRing = new THREE.Mesh(spandrelRingGeo, goldMat);
        spRing.position.set(cx, apexY - 0.12, wallZ + 0.085);
        blindArcading.add(spRing);
      }

      if (i < bayCount) {
        const bx = cx + bayW * 0.5;
        const hw = bayW * 0.44;
        const localApex = i === 2 ? apexY + 0.04 : apexY; // 中央主龛略高，烘托星晶圣物箱
        const rH = localApex - springY;
        const nicheShape = new THREE.Shape();
        nicheShape.moveTo(-hw, baseY + 0.08);
        nicheShape.lineTo(-hw, springY);
        nicheShape.quadraticCurveTo(-hw, springY + rH * 0.62, 0, localApex);
        nicheShape.quadraticCurveTo(hw, springY + rH * 0.62, hw, springY);
        nicheShape.lineTo(hw, baseY + 0.08);
        nicheShape.closePath();
        const nichePane = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(nicheShape, 14)), nicheBlueMat);
        nichePane.position.set(bx, 0, wallZ + 0.018);
        blindArcading.add(nichePane);

        [-1, 1].forEach((s) => {
          const arcCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(bx + s * hw, springY, wallZ + 0.08),
            new THREE.Vector3(bx + s * hw, springY + rH * 0.62, wallZ + 0.08),
            new THREE.Vector3(bx, localApex, wallZ + 0.08)
          );
          const goldArc = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(bx + s * (hw - 0.04), springY, wallZ + 0.095),
            new THREE.Vector3(bx + s * (hw - 0.04), springY + rH * 0.60, wallZ + 0.095),
            new THREE.Vector3(bx, localApex - 0.045, wallZ + 0.095)
          );
          blindArcading.add(
            new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(arcCurve, 12, 0.044, 8, false)), pierAccentMat),
            new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldArc, 12, 0.015, 6, false)), goldMat)
          );
        });
        const trefoil = new THREE.Mesh(trefoilGeo, goldMat);
        trefoil.position.set(bx, springY + rH * 0.44, wallZ + 0.075);
        const boss = new THREE.Mesh(spandrelBossGeo, goldMat);
        boss.position.set(bx, springY + rH * 0.44, wallZ + 0.088);
        blindArcading.add(trefoil, boss);
      }
    }
    root.add(blindArcading);
  }

  // 1.4 10 根正统哥特簇柱（6 根后排中景 + 4 根前排外拓 ±9.85 / ±14.6，优雅框边并完整释放右侧巨型管风琴！）
  // 统一 scale = 1.0 确保全部柱头八角冠板严格齐平于 y = 6.86m，零三角形穿模块 + 柱基/柱头顶点接缝 AO！
  const pierAssets = createClusteredPierAssets(THREE, tracker, H);
  const backPierXs = [-14.6, -8.65, -3.25, 3.25, 8.65, 14.6];
  const frontPierXs = [-14.6, -9.85, 9.85, 14.6];
  const pierH = 10.2;
  const lowerCapY = 6.42;

  backPierXs.forEach((px) => {
    const pier = createClusteredPier(THREE, tracker, pierAssets, {
      height: pierH,
      lowerCapY,
      withWaistCapital: false,
      scale: 1.0,
      stoneMat: pierStoneAoMat,
      accentMat: pierAccentAoMat,
      goldMat,
      H,
    });
    pier.position.set(px, 0, -5.55);
    root.add(pier);
  });

  frontPierXs.forEach((px) => {
    const pier = createClusteredPier(THREE, tracker, pierAssets, {
      height: pierH,
      lowerCapY,
      withWaistCapital: true,
      scale: 1.0,
      stoneMat: pierStoneAoMat,
      accentMat: pierAccentAoMat,
      goldMat,
      H,
    });
    pier.position.set(px, 0, 4.55);
    root.add(pier);
  });

  // 1.5 规范化高层哥特四分肋拱与扇形副肋（全部拱肋严格汇聚于各柱上柱头顶板 y = 10.18，100% 高于三扇彩窗尖顶 9.93 与玫瑰窗 10.09，绝不乱切彩窗星芒、绝不干涉吊灯与管风琴！）
  const vaultGroup = new THREE.Group();
  vaultGroup.name = 'chapel_gothic_ribbed_vaults';
  root.add(vaultGroup);

  const upperRibTopY = 13.42;
  const upperSideApexY = 12.18;
  const upperSpringY = 10.18;

  // A. 后墙上层贴墙连拱（Formeret Arches：精准连结全部 6 根实体后柱上柱头，优雅拱跨于三扇尖拱彩窗与中央玫瑰窗之上！）
  for (let i = 0; i < backPierXs.length - 1; i++) {
    const pBL = new THREE.Vector3(backPierXs[i], upperSpringY, -5.55);
    const pBR = new THREE.Vector3(backPierXs[i + 1], upperSpringY, -5.55);
    const isCenter = backPierXs[i] === -3.25 && backPierXs[i + 1] === 3.25;
    vaultGroup.add(createGothicBezierRib(THREE, tracker, pBL, pBR, isCenter ? 12.38 : upperSideApexY, 0.155, pierStoneMat, {
      goldFilletMat: goldMat,
      verticalPull: 0.70,
      segments: 18,
    }));
  }

  // B. 中央圣坛星穹扇形副肋（自 ±3.25 / ±8.65 后上柱头与 ±9.85 前上柱头优雅汇聚于中央鎏金拱心结）
  {
    const pBL = new THREE.Vector3(-3.25, upperSpringY, -5.55);
    const pBR = new THREE.Vector3(3.25, upperSpringY, -5.55);
    const pOL = new THREE.Vector3(-8.65, upperSpringY, -5.55);
    const pOR = new THREE.Vector3(8.65, upperSpringY, -5.55);
    const pFL = new THREE.Vector3(-9.85, upperSpringY, 4.55);
    const pFR = new THREE.Vector3(9.85, upperSpringY, 4.55);

    const sanctuaryBossPos = new THREE.Vector3(0, 12.78, -2.95);
    const naveCenterBossPos = new THREE.Vector3(0, upperRibTopY, -0.50);
    const frontCenterBossPos = new THREE.Vector3(0, 12.65, 2.55);

    [pBL, pBR, pOL, pOR].forEach((p) => {
      vaultGroup.add(createSingleBezierRib(THREE, tracker, p, sanctuaryBossPos, 0.135, pierAccentMat, { verticalPull: 0.68, segments: 16 }));
    });
    [pBL, pBR, pFL, pFR].forEach((p) => {
      vaultGroup.add(createSingleBezierRib(THREE, tracker, p, naveCenterBossPos, 0.155, pierStoneMat, { verticalPull: 0.70, segments: 18 }));
    });
    vaultGroup.add(
      createSingleBezierRib(THREE, tracker, pFL, frontCenterBossPos, 0.135, pierAccentMat, { verticalPull: 0.68, segments: 16 }),
      createSingleBezierRib(THREE, tracker, pFR, frontCenterBossPos, 0.135, pierAccentMat, { verticalPull: 0.68, segments: 16 })
    );

    const centralSpine = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 12.38, -5.55),
      sanctuaryBossPos,
      naveCenterBossPos,
      frontCenterBossPos,
    ]);
    vaultGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(centralSpine, 18, 0.082, 8, false)), goldMat));

    [
      { pos: sanctuaryBossPos, sc: 1.02 },
      { pos: naveCenterBossPos, sc: 1.16 },
      { pos: frontCenterBossPos, sc: 0.96 },
    ].forEach((bd) => {
      const b = createVaultBoss(THREE, tracker, { scale: bd.sc, stoneMat: pierStoneMat, goldMat, accentMat: pierAccentMat });
      b.position.copy(bd.pos);
      vaultGroup.add(b);
    });
  }

  // C. 主殿三跨横向主肋 + 四分交叉肋（100% 精准锚定于真实存在的上柱头 y = 10.18）
  const upperPierPairs = [
    [-14.6, -14.6],
    [-8.65, -9.85],
    [8.65, 9.85],
    [14.6, 14.6],
  ];
  upperPierPairs.forEach(([bx, fx]) => {
    const pBack = new THREE.Vector3(bx, upperSpringY, -5.55);
    const pFront = new THREE.Vector3(fx, upperSpringY, 4.55);
    vaultGroup.add(createGothicBezierRib(THREE, tracker, pBack, pFront, upperRibTopY, 0.18, pierStoneMat, {
      goldFilletMat: goldMat,
      segments: 18,
    }));
  });

  for (let i = 0; i < upperPierPairs.length - 1; i++) {
    const [bx0, fx0] = upperPierPairs[i];
    const [bx1, fx1] = upperPierPairs[i + 1];
    const pBL = new THREE.Vector3(bx0, upperSpringY, -5.55);
    const pBR = new THREE.Vector3(bx1, upperSpringY, -5.55);
    const pFL = new THREE.Vector3(fx0, upperSpringY, 4.55);
    const pFR = new THREE.Vector3(fx1, upperSpringY, 4.55);

    vaultGroup.add(
      createGothicBezierRib(THREE, tracker, pFL, pFR, upperSideApexY, 0.145, pierStoneMat, { segments: 16 }),
      createGothicBezierRib(THREE, tracker, pBL, pFR, upperRibTopY, 0.135, pierAccentMat, { segments: 16 }),
      createGothicBezierRib(THREE, tracker, pBR, pFL, upperRibTopY, 0.135, pierAccentMat, { segments: 16 })
    );

    if (i !== 1) {
      const hiBoss = createVaultBoss(THREE, tracker, { scale: 1.02, stoneMat: pierStoneMat, goldMat, accentMat: pierAccentMat });
      hiBoss.position.set((bx0 + bx1 + fx0 + fx1) * 0.25, upperRibTopY - 0.04, -0.5);
      vaultGroup.add(hiBoss);
    }
  }

  // 穹顶纵贯中央镀金脊肋（Ridge Rib）
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 34, 10)), goldMat);
  ridgeBeam.rotation.z = Math.PI * 0.5;
  ridgeBeam.position.set(0, upperRibTopY + 0.04, -0.5);
  vaultGroup.add(ridgeBeam);

  // 圣礼拜堂密封连续尖拱群青星空穹顶天棚（起于后墙檐口后方 (-6.35, 11.00) -> (-6.28, 12.78) -> 中殿顶 (-0.50, 14.08) -> 前柱平面 (4.55, 12.66) -> 前厅续跨 13.50，全 Z 严格净空所有贴墙/横向/扇形哥特肋拱！）
  {
    const zProfile = [];
    const pushBezierSpan = (curve, steps, skipFirst) => {
      for (let s = skipFirst ? 1 : 0; s <= steps; s++) {
        const pt = curve.getPoint(s / steps);
        zProfile.push({ z: pt.x, y: pt.y });
      }
    };
    // 1) 后高墙群青星空天带：起于后墙顶与檐口之后 (-6.35, 11.00)，在贴墙连拱 z = -5.55 后方顺滑攀升至 (-6.28, 12.78)
    pushBezierSpan(new THREE.CubicBezierCurve(
      new THREE.Vector2(-6.35, 11.00),
      new THREE.Vector2(-6.35, 12.10),
      new THREE.Vector2(-6.32, 12.56),
      new THREE.Vector2(-6.28, 12.78)
    ), 10, false);
    // 2) 主殿星空尖拱升弧（C1 切线连续衔接至中殿拱顶 -0.50, 14.08，全段高于 12.535m/12.335m 贴墙连拱与全部扇形副肋）
    pushBezierSpan(new THREE.CubicBezierCurve(
      new THREE.Vector2(-6.28, 12.78),
      new THREE.Vector2(-6.14, 13.55),
      new THREE.Vector2(-3.20, 14.06),
      new THREE.Vector2(-0.50, 14.08)
    ), 16, true);
    // 3) 主殿星空尖拱降弧（保持 z = 4.55 处 y = 12.66m >= 12.60m，完整净空 12.325m 前横向拱与前排扇形副肋）
    pushBezierSpan(new THREE.CubicBezierCurve(
      new THREE.Vector2(-0.50, 14.08),
      new THREE.Vector2(1.80, 14.06),
      new THREE.Vector2(3.80, 13.42),
      new THREE.Vector2(4.55, 12.66)
    ), 14, true);
    // 4) 前厅续跨（z = 4.55..13.50，全段保持 12.66m..14.08m 密封星空顶棚）
    pushBezierSpan(new THREE.CubicBezierCurve(
      new THREE.Vector2(4.55, 12.66),
      new THREE.Vector2(5.45, 13.55),
      new THREE.Vector2(7.05, 14.08),
      new THREE.Vector2(9.00, 14.08)
    ), 10, true);
    pushBezierSpan(new THREE.CubicBezierCurve(
      new THREE.Vector2(9.00, 14.08),
      new THREE.Vector2(10.95, 14.08),
      new THREE.Vector2(12.60, 13.55),
      new THREE.Vector2(13.50, 12.66)
    ), 10, true);

    const xMin = -19.5;
    const xMax = 19.5;
    const xSegs = 28;
    const zCount = zProfile.length;
    const positions = [];
    const uvs = [];
    const indices = [];

    // 计算沿弧长累计 V 坐标确保星空纹均匀无拉伸
    const arcLen = [0];
    for (let j = 1; j < zCount; j++) {
      arcLen.push(arcLen[j - 1] + Math.hypot(zProfile[j].z - zProfile[j - 1].z, zProfile[j].y - zProfile[j - 1].y));
    }
    const totalArc = arcLen[zCount - 1] || 1;

    for (let j = 0; j < zCount; j++) {
      const v = arcLen[j] / totalArc;
      for (let i = 0; i <= xSegs; i++) {
        const u = i / xSegs;
        const x = THREE.MathUtils.lerp(xMin, xMax, u);
        positions.push(x, zProfile[j].y, zProfile[j].z);
        uvs.push(u, v);
      }
    }
    const stride = xSegs + 1;
    for (let j = 0; j < zCount - 1; j++) {
      for (let i = 0; i < xSegs; i++) {
        const a = j * stride + i;
        const b = a + 1;
        const c = (j + 1) * stride + i;
        const d = c + 1;
        // 向下/向室内朝向的绕序
        indices.push(a, b, d, a, d, c);
      }
    }
    const vaultGeo = tracker.geo(new THREE.BufferGeometry());
    vaultGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    vaultGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    vaultGeo.setIndex(indices);
    vaultGeo.computeVertexNormals();
    const vaultCeiling = new THREE.Mesh(vaultGeo, darkVaultMat);
    vaultCeiling.name = 'chapel_ultramarine_star_vault';
    root.add(vaultCeiling);
  }

  // 1.6 严格通过 H.buildPortalsFromMeta 生成出口（无字无门匾，保持纯净哥特拱门与仪仗垂旗）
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

  const lancetFamilyTex =
    worldTex?.artTexture?.('stained_lancet_family_chapel') ||
    worldTex.stainedGlass('family_chapel');
  const rightDoorArch = createGothicPortalArch(THREE, tracker, {
    side: 'right',
    stoneMat: pierStoneMat,
    darkWoodMat: darkWalnutMat,
    goldMat,
    bannerMat: royalBannerMat,
    glassTex: lancetFamilyTex,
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

  // 2.1 背面 3 扇 100% 密封维斯特利亚家族礼拜堂专属尖拱彩窗（GPT 霜雪银百合 + 冰晶剑星冠，清晰区隔公共大教堂！第 4 扇 x=+11.5 已封实为管风琴背龛）
  const lancetSpecs = [
    { x: -11.5, theme: 'cobalt', variant: 'family_chapel', tex: lancetFamilyTex, shaftAngleZ: 0.18, poolColor: 0x7a9cff, edgeDim: 0.96 },
    { x: -5.8, theme: 'frost', variant: 'family_chapel', tex: lancetFamilyTex, shaftAngleZ: 0.18, poolColor: 0x86c0ff, edgeDim: 1.0 },
    { x: 5.8, theme: 'frost', variant: 'family_chapel', tex: lancetFamilyTex, shaftAngleZ: 0.18, poolColor: 0x86c0ff, edgeDim: 1.0 },
  ];

  const lancetPoolTex = createStainedFloorPoolTex(THREE, tracker, 'lancet');
  const rosePoolTex = createStainedFloorPoolTex(THREE, tracker, 'rose');

  const gothicWindows = [];
  const floorLightPools = [];

  lancetSpecs.forEach((spec) => {
    const win = createSainteChapelleLancetWindow(THREE, tracker, H, {
      width: 2.88,
      yBotOffset: -3.72,
      ySpringOffset: 2.63,
      yApexOffset: 4.88,
      theme: spec.theme,
      artVariant: spec.variant,
      lancetTex: spec.tex,
      traceryStoneMat,
      outerStoneMat: pierStoneMat,
      goldMat,
      shaftAngleX: -0.58,
      shaftAngleZ: spec.shaftAngleZ,
    });
    win.group.position.set(spec.x, 5.05, -6.16);
    root.add(win.group);

    // 窗顶精致鎏金小尖顶帽饰（优雅低矮，绝不碰触上方贴墙连拱）
    const finial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 0.42, 6)), goldMat);
    finial.position.set(spec.x, 10.08, -6.02);
    root.add(finial);

    // 极克制柔底漫光烘托层（严控低不透明度防冲淡大理石砖缝，由下方调制焦散主导彩窗投影）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: lancetPoolTex,
      color: spec.poolColor,
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const pool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 3.8)), poolMat);
    pool.name = `chapel_lancet_floor_pool_${spec.x < 0 ? 'L' : 'R'}_${Math.abs(Math.round(spec.x))}`;
    pool.rotation.x = -Math.PI * 0.5;
    pool.rotation.z = -spec.shaftAngleZ * 0.65;
    pool.position.set(spec.x + Math.sin(spec.shaftAngleZ) * 2.1, 0.003, 0.45);
    pool.renderOrder = 2;
    root.add(pool);

    gothicWindows.push({ win, spec, poolMat });
    floorLightPools.push({ mat: poolMat, baseColor: new THREE.Color(spec.poolColor), isRose: false });
  });

  // 管风琴正后方（x = +11.5）封闭式深胡桃木/雪瓷哥特镶板壁龛（彻底取代原被挡 80% 的半残第 4 彩窗，杜绝碎彩玻从音管缝漏出！）
  {
    const nicheG = new THREE.Group();
    nicheG.name = 'chapel_organ_walnut_niche';
    nicheG.position.set(11.5, 0, -6.22);

    const hw = 1.48;
    const yBot = 1.38;
    const ySpring = 7.62;
    const yApex = 9.72;
    const rise = yApex - ySpring;

    const backShape = new THREE.Shape();
    backShape.moveTo(-hw, yBot);
    backShape.lineTo(-hw, ySpring);
    backShape.quadraticCurveTo(-hw, ySpring + rise * 0.62, 0, yApex);
    backShape.quadraticCurveTo(hw, ySpring + rise * 0.62, hw, ySpring);
    backShape.lineTo(hw, yBot);
    backShape.closePath();

    // 深胡桃木亚麻褶镶板底背（与管风琴木匣浑然一体，烘托黄铜音管金辉）
    const walnutBack = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(backShape, 24)), oakLinenMat);
    walnutBack.position.z = 0.02;
    nicheG.add(walnutBack);

    // 雪瓷大理石盲龛围框与香槟金哥特盲窗线脚
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, ySpring - yBot, 0.24));
    [-hw - 0.06, hw + 0.06].forEach((jx) => {
      const j = new THREE.Mesh(jambGeo, pierStoneMat);
      j.position.set(jx, (yBot + ySpring) * 0.5, 0.09);
      nicheG.add(j);
    });
    [-1, 1].forEach((s) => {
      const outerArc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(s * (hw + 0.04), ySpring, 0.11),
        new THREE.Vector3(s * (hw + 0.04), ySpring + rise * 0.62, 0.11),
        new THREE.Vector3(0, yApex + 0.06, 0.11)
      );
      const goldArc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(s * (hw - 0.10), ySpring, 0.08),
        new THREE.Vector3(s * (hw - 0.10), ySpring + rise * 0.60, 0.08),
        new THREE.Vector3(0, yApex - 0.10, 0.08)
      );
      nicheG.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerArc, 20, 0.115, 8, false)), pierStoneMat),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldArc, 20, 0.022, 6, false)), antiqueGoldMat)
      );
    });
    // 镶板内竖向胡桃木雕框线与顶部鎏金玫瑰花结
    [-0.52, 0.52].forEach((mx) => {
      const stile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, ySpring - yBot - 0.2, 0.08)), darkWalnutMat);
      stile.position.set(mx, (yBot + ySpring) * 0.5, 0.06);
      nicheG.add(stile);
    });
    const topMedallion = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.028, 8, 20)), antiqueGoldMat);
    topMedallion.position.set(0, ySpring + rise * 0.36, 0.08);
    const sillBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.38, 0.14, 0.34)), pierStoneMat);
    sillBar.position.set(0, yBot - 0.04, 0.10);
    nicheG.add(topMedallion, sillBar);
    root.add(nicheG);
  }

  // 2.2 中央圣坛正上方单一完整蓝紫雪瓷玫瑰彩窗（1:1 映射 stained_rose_cathedral_violet + 3D 12 辐花窗棂 + 多层阶梯石框）
  const roseTex =
    worldTex?.artTexture?.('stained_rose_cathedral_violet') ||
    worldTex.roseWindow('cathedral_violet');
  const roseWindow = createSainteChapelleRoseWindow(THREE, tracker, {
    radius: 2.74,
    roseTex,
    traceryStoneMat,
    outerStoneMat: pierStoneMat,
    accentStoneMat: pierAccentMat,
    goldMat,
  });
  roseWindow.group.position.set(0, 6.95, -6.18);
  root.add(roseWindow.group);

  // 镶嵌于深凹大理石外框脊线上的 12 枚精致鎏金星珠（与 12 瓣严格同相）
  const roseJewelGeo = tracker.geo(new THREE.OctahedronGeometry(0.056, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const j = new THREE.Mesh(roseJewelGeo, goldMat);
    j.position.set(Math.cos(a) * 2.86, 6.95 + Math.sin(a) * 2.86, -5.88);
    root.add(j);
  }

  // 玫瑰圣光梦幻淡紫冰蓝+柔金双层交织 35° 斜射丁达尔光束（opacity 0.12–0.16，羽化无硬筒边，白石柱/显供台/烛台清透立体）
  const roseOrganShaft = softenShaftBottomFade(H.createVolumetricShaft(tracker, {
    topR: 1.32,
    botR: 3.55,
    height: 10.6,
    color: 0xaab4ff,
    opacity: 0.14,
    readabilityBoost: 0.72,
    streakIntensity: 0.74,
    tintWeight: 0.28,
  }));
  roseOrganShaft.mesh.position.set(1.05, 3.85, -2.90);
  roseOrganShaft.mesh.rotation.set(-0.58, 0, 0.20);
  root.add(roseOrganShaft.mesh);

  const roseGoldShaft = softenShaftBottomFade(H.createVolumetricShaft(tracker, {
    topR: 0.76,
    botR: 2.25,
    height: 10.2,
    color: 0xf6e2b4,
    opacity: 0.056,
    readabilityBoost: 0.66,
    streakIntensity: 0.72,
    tintWeight: 0.24,
  }));
  roseGoldShaft.mesh.position.set(1.18, 3.80, -3.00);
  roseGoldShaft.mesh.rotation.set(-0.58, 0, 0.22);
  root.add(roseGoldShaft.mesh);

  // 玫瑰彩窗地板极克制柔底漫光层（压回贴紧主地板 y = floorY + 0.003，严控低不透明度绝不冲淡大理石砖缝）
  const rosePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: rosePoolTex,
    color: 0x9aa6ff,
    transparent: true,
    opacity: 0.09,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const rosePool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.8, 4.2)), rosePoolMat);
  rosePool.name = 'chapel_rose_floor_pool';
  rosePool.rotation.x = -Math.PI * 0.5;
  rosePool.position.set(0, 0.003, 0.40);
  rosePool.renderOrder = 2;
  root.add(rosePool);
  floorLightPools.push({ mat: rosePoolMat, baseColor: new THREE.Color(0x9aa6ff), isRose: true });

  // 叠投于三级圣坛雪瓷石阶真实踏面内的克制柔底彩窗光晕（严守各自石阶前缘与护栏后缘 z=-2.42 之外，保持石阶砖缝清晰）
  [
    { y: 0.223, z: -2.66, w: 4.2, d: 0.38, col: 0x94bcff },
    { y: 0.443, z: -3.11, w: 3.6, d: 0.44, col: 0xc2b2ff },
    { y: 0.663, z: -3.54, w: 3.0, d: 0.30, col: 0x8eb2ff },
  ].forEach((sc, si) => {
    const stepPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: rosePoolTex,
      color: sc.col,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const sp = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sc.w, sc.d)), stepPoolMat);
    sp.name = `chapel_step_pool_${si + 1}`;
    sp.rotation.x = -Math.PI * 0.5;
    sp.position.set(0, sc.y, sc.z);
    sp.renderOrder = 2;
    root.add(sp);
    floorLightPools.push({ mat: stepPoolMat, baseColor: new THREE.Color(sc.col), isRose: true });
  });

  // 2.2b 大理石走道与三级圣坛石阶清雅半透调制焦散投地光斑（DstColor × Src + Dst 调制叠加：完整保留大理石砖缝明暗对比与镶嵌纹理！）
  // 严格压回 y = floorY + 0.003（台阶顶面 + 0.003）、renderOrder = 2、depthWrite = false、depthTest = true，
  // 且所有 X/Z 边界严格收束，绝对不越界伸入/横切白色矮护栏（z∈[-2.42, -2.16]）、长椅、圣水盆或花瓶底座！
  const stainedCaustics = [];
  if (typeof H.createStainedGlassCaustics === 'function') {
    const tuneVividJewelCaustics = (handle, name) => {
      if (handle && name) handle.name = name;
      const u = handle && handle.material && handle.material.uniforms;
      if (u) {
        if (u.uColA && u.uColA.value) u.uColA.value.setHex(0x1e66ff); // 皇家宝石钴蓝
        if (u.uColB && u.uColB.value) u.uColB.value.setHex(0x42dcff); // 清澈冰青
        if (u.uColC && u.uColC.value) u.uColC.value.setHex(0x945eff); // 紫晶罗兰
        if (u.uColD && u.uColD.value) u.uColD.value.setHex(0xf5d684); // 淡金点睛
      }
      if (handle && handle.material) {
        // 使用 DstColor * Src + Dst（即 Dst * (1 + caustic)）物理调制混合：深色石板砖缝仍保持等比暗度绝不发白糊缝
        handle.material.blending = THREE.CustomBlending;
        handle.material.blendEquation = THREE.AddEquation;
        handle.material.blendSrc = THREE.DstColorFactor;
        handle.material.blendDst = THREE.OneFactor;
        handle.material.blendEquationAlpha = THREE.AddEquation;
        handle.material.blendSrcAlpha = THREE.ZeroFactor;
        handle.material.blendDstAlpha = THREE.OneFactor;
        handle.material.depthWrite = false;
        handle.material.depthTest = true;
        handle.material.polygonOffset = true;
        handle.material.polygonOffsetFactor = -1;
        handle.material.polygonOffsetUnits = -1;
      }
      if (handle && handle.mesh) {
        handle.mesh.renderOrder = 2;
      }
      return handle;
    };

    // 主走道彩窗焦散：世界 y = 0.003，x∈[-4.60, +4.60]，z∈[-1.75, +2.85]（距白色矮护栏前缘 z=-2.16 净空 +0.41m！）
    const mainNaveCaustics = tuneVividJewelCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'family_chapel',
      width: 9.2,
      length: 4.6,
      skewX: 0.24,
      opacity: 0.52,
      windowCount: 3,
      hasRoseCenter: true,
      elevation: 0.003,
    }), 'chapel_caustics_main_nave');
    mainNaveCaustics.position.set(0, 0, 0.55);
    root.add(mainNaveCaustics);
    stainedCaustics.push({ handle: mainNaveCaustics, baseOpacity: 0.52 });

    // 西通道彩窗焦散：世界 y = 0.003，x∈[-12.90, -7.90]，z∈[-1.60, +2.80]（彻底避开西圣水盆 z=-2.55 与前景栏杆 z=4.35）
    const westAisleCaustics = tuneVividJewelCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'family_chapel',
      width: 5.0,
      length: 4.4,
      skewX: 0.24,
      opacity: 0.44,
      windowCount: 1,
      hasRoseCenter: false,
      elevation: 0.003,
    }), 'chapel_caustics_west_aisle');
    westAisleCaustics.position.set(-10.4, 0, 0.60);
    root.add(westAisleCaustics);
    stainedCaustics.push({ handle: westAisleCaustics, baseOpacity: 0.44 });

    // 东通道彩窗焦散：世界 y = 0.003，x∈[+5.30, +9.10]，z∈[-1.45, +2.75]（彻底避开右侧大瓷花瓶 x=4.92 与东入口圣水钵 x=9.55, z=3.25）
    const eastWalkwayCaustics = tuneVividJewelCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'family_chapel',
      width: 3.8,
      length: 4.2,
      skewX: 0.22,
      opacity: 0.42,
      windowCount: 1,
      hasRoseCenter: false,
      elevation: 0.003,
    }), 'chapel_caustics_east_walkway');
    eastWalkwayCaustics.position.set(7.2, 0, 0.65);
    root.add(eastWalkwayCaustics);
    stainedCaustics.push({ handle: eastWalkwayCaustics, baseOpacity: 0.42 });

    // 三级圣坛石阶彩光：前端严守于护栏后缘（z <= -2.46 < -2.42）及各阶前缘之内，后段安全隐于高一阶实石之下（depthTest: true），杜绝横切护栏柱脚！
    const altarStep1Caustics = tuneVividJewelCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'family_chapel',
      width: 5.2,
      length: 0.60,
      skewX: 0.24,
      opacity: 0.46,
      windowCount: 3,
      hasRoseCenter: true,
      elevation: 0.003,
    }), 'chapel_caustics_altar_step1');
    altarStep1Caustics.position.set(0, 0.22, -2.76);
    root.add(altarStep1Caustics);
    stainedCaustics.push({ handle: altarStep1Caustics, baseOpacity: 0.46 });

    const altarStep2Caustics = tuneVividJewelCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'family_chapel',
      width: 4.4,
      length: 0.60,
      skewX: 0.24,
      opacity: 0.42,
      windowCount: 3,
      hasRoseCenter: true,
      elevation: 0.003,
    }), 'chapel_caustics_altar_step2');
    altarStep2Caustics.position.set(0, 0.44, -3.18);
    root.add(altarStep2Caustics);
    stainedCaustics.push({ handle: altarStep2Caustics, baseOpacity: 0.42 });

    const altarStep3Caustics = tuneVividJewelCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'family_chapel',
      width: 3.4,
      length: 0.60,
      skewX: 0.24,
      opacity: 0.38,
      windowCount: 3,
      hasRoseCenter: true,
      elevation: 0.003,
    }), 'chapel_caustics_altar_step3');
    altarStep3Caustics.position.set(0, 0.66, -3.68);
    root.add(altarStep3Caustics);
    stainedCaustics.push({ handle: altarStep3Caustics, baseOpacity: 0.38 });
  }

  // 2.3 三盏 3A 古董锻金 Fresnel 冰蓝棱镜水晶吊灯（H.createCrystalChandelier）：
  //     - 中央主吊灯上移 +0.25m 至 (0, 9.40, 2.60) 留出与玫瑰窗 12 点钟外框的干净空隙！
  //     - 左右副吊灯保持 y = 8.40 彻底脱离高层拱肋干涉；
  const chandeliers = [];
  const createChandelierFn = H.createCrystalChandelier || H.createChandelier;
  const extLinkGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.011, 6, 12));
  extLinkGeo.scale(0.68, 1.28, 1.0);
  const ceilingBossGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.06),
    new THREE.Vector2(0.075, -0.04),
    new THREE.Vector2(0.145, 0.02),
    new THREE.Vector2(0.245, 0.08),
    new THREE.Vector2(0.275, 0.12),
    new THREE.Vector2(0.002, 0.12),
  ], 16));

  [
    { x: -5.60, y: 8.40, z: 2.20, radius: 1.05, candles: 10, vaultTopLocalY: 5.36, lightBoostScale: 0.65, lightDistance: 13.5 },
    { x: 0.0, y: 9.40, z: 2.60, radius: 1.16, candles: 12, vaultTopLocalY: 4.29, lightBoostScale: 1.0, lightDistance: 18.0 },
    { x: 6.35, y: 8.40, z: 1.65, radius: 1.05, candles: 10, vaultTopLocalY: 5.56, lightBoostScale: 1.0, lightDistance: 18.0 },
  ].forEach((cc) => {
    const ch = createChandelierFn(tracker, { radius: cc.radius, candles: cc.candles, withLight: true });
    ch.group.position.set(cc.x, cc.y, cc.z);
    ch._boostScale = cc.lightBoostScale || 1.0;
    if (cc.lightDistance) {
      ch.group.traverse((obj) => {
        if (obj && obj.isPointLight) obj.distance = cc.lightDistance;
      });
    }

    // 内置古董锻金环链延伸至 y=4.22 雕花中节，上方无缝续接锻金椭圆链环直抵群青星空穹顶锚座（零粗实心杆穿链）
    const extStartY = 4.22;
    const linkStep = 0.072;
    const extCount = Math.max(4, Math.ceil((cc.vaultTopLocalY - extStartY) / linkStep));
    const extChainInst = new THREE.InstancedMesh(extLinkGeo, antiqueGoldMat, extCount);
    const linkDummy = new THREE.Object3D();
    for (let lk = 0; lk < extCount; lk++) {
      linkDummy.position.set(0, extStartY + lk * linkStep, 0);
      linkDummy.rotation.set(0, (lk % 2) * Math.PI * 0.5, 0);
      linkDummy.scale.set(1, 1, 1);
      linkDummy.updateMatrix();
      extChainInst.setMatrixAt(lk, linkDummy.matrix);
    }
    extChainInst.instanceMatrix.needsUpdate = true;
    ch.group.add(extChainInst);

    const anchorBoss = new THREE.Mesh(ceilingBossGeo, antiqueGoldMat);
    anchorBoss.position.y = cc.vaultTopLocalY;
    ch.group.add(anchorBoss);

    root.add(ch.group);
    chandeliers.push(ch);
  });

  // 2.4 铺刺绣蓝金桌布与精细大理石柱列栏杆的烛火圣坛（居中 x = 0, z = -4.25）
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0, -4.25);
  root.add(altarGroup);

  // 三层雪瓷白大理石广阶 + 接缝顶点 AO + 金边镶条（第 2 阶拓宽至 6.20m、第 3 阶收至 4.60m，让 ±2.68 大烛台八角底座 100% 稳坐第 2 阶零骑阶！）
  const stepSpecs = [
    { w: 7.0, d: 3.1, h: 0.22, y: 0.11, z: 0.35 },
    { w: 6.2, d: 2.55, h: 0.22, y: 0.33, z: 0.12 },
    { w: 4.6, d: 2.0, h: 0.22, y: 0.55, z: -0.10 },
  ];
  stepSpecs.forEach((st) => {
    const stepGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(st.w, st.h, st.d, 4, 2, 2)), {
      shadowColor: 0x526890,
      bottomBand: 0.40,
      bottomStrength: 0.26,
      topBand: 0.10,
      topStrength: 0.06,
      downwardStrength: 0.20,
      maxDarken: 0.32,
    });
    const stepMesh = new THREE.Mesh(stepGeo, pierStoneAoMat);
    stepMesh.position.set(0, st.y, st.z);
    stepMesh.receiveShadow = true;
    const edgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(st.w + 0.04, 0.036, 0.05)), goldMat);
    edgeGold.position.set(0, st.y + st.h * 0.5 - 0.01, st.z + st.d * 0.5 + 0.01);
    altarGroup.add(stepMesh, edgeGold);
  });

  // 雕花大理石圣坛主台（按 1.65m 主角黄金人机比例将台面校准至 y=1.728m，高出第 3 阶 1.068m；保留多层线脚、哥特三叶浅浮雕与立体垂布！）
  const altarBaseGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(3.45, 0.88, 1.32, 4, 4, 2)), {
    shadowColor: 0x506690,
    bottomBand: 0.24,
    bottomStrength: 0.26,
    topBand: 0.20,
    topStrength: 0.22,
    downwardStrength: 0.20,
    maxDarken: 0.34,
  });
  const altarBase = new THREE.Mesh(altarBaseGeo, pierStoneAoMat);
  altarBase.position.set(0, 1.10, -0.22);
  altarBase.castShadow = true;
  altarBase.receiveShadow = true;
  const altarPlinthMouldA = new THREE.Mesh(bakeCavityAO(tracker.geo(new THREE.BoxGeometry(3.72, 0.09, 1.54)), {
    shadowColor: 0x4f648d,
    bottomBand: 0.45,
    bottomStrength: 0.28,
    topBand: 0.16,
    topStrength: 0.10,
    maxDarken: 0.34,
  }), pierStoneAoMat);
  altarPlinthMouldA.position.set(0, 0.705, -0.22);
  const altarPlinthMould = new THREE.Mesh(bakeCavityAO(tracker.geo(new THREE.BoxGeometry(3.58, 0.10, 1.44)), {
    shadowColor: 0x526890,
    bottomBand: 0.40,
    bottomStrength: 0.24,
    topBand: 0.16,
    topStrength: 0.12,
    maxDarken: 0.32,
  }), pierAccentAoMat);
  altarPlinthMould.position.set(0, 0.785, -0.22);
  const altarPlinthGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.62, 0.030, 1.48)), goldMat);
  altarPlinthGold.position.set(0, 0.845, -0.22);
  const altarSubCornice = new THREE.Mesh(bakeCavityAO(tracker.geo(new THREE.BoxGeometry(3.66, 0.08, 1.48)), {
    shadowColor: 0x506690,
    bottomBand: 0.42,
    bottomStrength: 0.24,
    downwardStrength: 0.28,
    maxDarken: 0.34,
  }), pierStoneAoMat);
  altarSubCornice.position.set(0, 1.49, -0.22);
  const altarMensae = new THREE.Mesh(bakeCavityAO(tracker.geo(new THREE.BoxGeometry(3.86, 0.14, 1.62)), {
    shadowColor: 0x526890,
    bottomBand: 0.38,
    bottomStrength: 0.22,
    topBand: 0.08,
    topStrength: 0.06,
    downwardStrength: 0.28,
    maxDarken: 0.32,
  }), pierAccentAoMat);
  altarMensae.position.set(0, 1.63, -0.22);
  const altarGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.90, 0.046, 1.66)), goldMat);
  altarGoldTrim.position.set(0, 1.55, -0.22);
  altarGroup.add(altarBase, altarPlinthMouldA, altarPlinthMould, altarPlinthGold, altarSubCornice, altarMensae, altarGoldTrim);

  // 圣坛正面左右两侧精雕哥特三叶尖拱浅浮雕（Trefoil Pointed Blind Arcades）与小附柱
  const miniColGeo = bakeCavityAO(tracker.geo(new THREE.CylinderGeometry(0.046, 0.054, 0.56, 12, 4)), {
    shadowColor: 0x526890,
    bottomBand: 0.20,
    bottomStrength: 0.22,
    topBand: 0.20,
    topStrength: 0.20,
    maxDarken: 0.30,
  });
  const miniBaseGeo = bakeCavityAO(tracker.geo(new THREE.CylinderGeometry(0.060, 0.080, 0.075, 8)), {
    shadowColor: 0x4f648d,
    bottomBand: 0.45,
    bottomStrength: 0.26,
    maxDarken: 0.32,
  });
  [-1.60, -1.26, -0.92, 0.92, 1.26, 1.60].forEach((mx) => {
    const mc = new THREE.Mesh(miniColGeo, pierAccentAoMat);
    mc.position.set(mx, 1.15, 0.455);
    const mCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.050, 0.075, 8)), goldMat);
    mCap.position.set(mx, 1.44, 0.455);
    const mBase = new THREE.Mesh(miniBaseGeo, pierStoneAoMat);
    mBase.position.set(mx, 0.88, 0.455);
    altarGroup.add(mc, mCap, mBase);
  });
  // 圣坛正面 4 个尖拱石龛悬吊宝石：通透冰晶青反光宝石 + 香槟金悬吊细连杆/链环上下严密咬合顶环与宝石顶冠（彻底零浮空！）
  const nicheGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xb8eeff,
    emissive: new THREE.Color(0x4ebcf6),
    emissiveIntensity: 0.36,
    flatShading: true,
    roughness: 0.12,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.45,
  }));
  const nicheTopAnchorGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.105, 8));
  const nicheRodGeo = tracker.geo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.135, 8));
  const nicheClaspGeo = tracker.geo(new THREE.SphereGeometry(0.013, 8, 6));
  const nicheChainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.010, 0.0034, 6, 10));
  const nicheGemCapGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.020, 0.024, 6));
  const nicheGemBezelGeo = tracker.geo(new THREE.TorusGeometry(0.054, 0.0065, 6, 12));

  [-1.43, -1.09, 1.09, 1.43].forEach((ax, ni) => {
    [-1, 1].forEach((s) => {
      const trefCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ax + s * 0.155, 1.24, 0.468),
        new THREE.Vector3(ax + s * 0.145, 1.38, 0.472),
        new THREE.Vector3(ax, 1.46, 0.474)
      );
      altarGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(trefCurve, 10, 0.018, 6, false)), goldMat));
    });
    const topAnchor = new THREE.Mesh(nicheTopAnchorGeo, goldMat);
    topAnchor.position.set(ax, 1.41, 0.472);
    const cuspL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.060, 0.011, 6, 12)), goldMat);
    cuspL.name = `chapel_altar_niche_ring_${ni}`;
    cuspL.position.set(ax, 1.32, 0.470);
    const suspRod = new THREE.Mesh(nicheRodGeo, goldMat);
    suspRod.name = `chapel_altar_niche_rod_${ni}`;
    suspRod.position.set(ax, 1.20, 0.470);
    const topClasp = new THREE.Mesh(nicheClaspGeo, goldMat);
    topClasp.position.set(ax, 1.258, 0.470);
    const gemCap = new THREE.Mesh(nicheGemCapGeo, goldMat);
    gemCap.position.set(ax, 1.142, 0.470);
    const med = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 0)), nicheGemMat);
    med.name = `chapel_altar_niche_gem_${ni}`;
    med.scale.set(0.85, 1.18, 0.35);
    med.position.set(ax, 1.072, 0.470);
    const gemBezel = new THREE.Mesh(nicheGemBezelGeo, goldMat);
    gemBezel.scale.set(0.92, 1.24, 0.42);
    gemBezel.position.set(ax, 1.072, 0.472);
    altarGroup.add(topAnchor, cuspL, suspRod, topClasp, gemCap, med, gemBezel);
    [1.230, 1.198, 1.168].forEach((ly, li) => {
      const link = new THREE.Mesh(nicheChainLinkGeo, antiqueGoldMat);
      link.position.set(ax, ly, 0.470);
      link.rotation.y = li % 2 === 0 ? 0 : Math.PI * 0.5;
      altarGroup.add(link);
    });
  });

  // 垂坠立体褶皱刺绣蓝金圣坛桌布（随台面同步至 y=1.728，流苏底缘精准停于第 3 阶 y=0.66 之上零穿阶！）
  const clothGeo = tracker.geo(new THREE.PlaneGeometry(1.86, 0.96, 24, 8));
  const cPos = clothGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    const py = cPos.getY(i);
    const dropFactor = THREE.MathUtils.clamp((0.48 - py) / 0.96, 0, 1);
    const pleatZ = (Math.sin(px * 11.0) * 0.036 + Math.sin(px * 22.0 + 0.6) * 0.012) * dropFactor + dropFactor * 0.030;
    cPos.setZ(i, pleatZ);
  }
  clothGeo.computeVertexNormals();
  const altarClothFront = new THREE.Mesh(clothGeo, altarClothMat);
  altarClothFront.position.set(0, 1.22, 0.575);

  const altarClothTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.032, 1.64)), altarClothMat);
  altarClothTop.position.set(0, 1.712, -0.22);

  // 两侧悬垂洁白刺绣祭坛礼仪布（随台面同步至 y=1.672，优雅垂褶且与 ±2.68 大烛台保持 >=0.16m 净距！）
  const evalSideDropPoint = (u, t) => {
    const px = u * 1.56;
    if (t <= 0.16) {
      const arcT = t / 0.16;
      const theta = arcT * Math.PI * 0.5;
      const py = 1.672 + Math.cos(theta) * 0.036;
      const pz = -0.025 + Math.sin(theta) * 0.060;
      return { x: px, y: py, z: pz };
    }
    const dropT = (t - 0.16) / 0.84;
    const foldEnv = dropT * dropT * (3.0 - 2.0 * dropT);
    const cosEdge = Math.cos(u * Math.PI);
    const hemExtra = 0.022 * cosEdge;
    const py = 1.672 - dropT * (0.44 + hemExtra);
    const edgeDamp = 0.35 + 0.65 * cosEdge;
    const pleatWave =
      (0.5 + 0.5 * Math.cos(u * Math.PI * 2.0 * 3.5)) * 0.022 +
      (0.5 + 0.5 * Math.cos(u * Math.PI * 2.0 * 7.0 + 0.4)) * 0.004;
    const pz = 0.035 + dropT * 0.016 + pleatWave * foldEnv * edgeDamp;
    return { x: px, y: py, z: pz };
  };

  const sideDropGeo = tracker.geo(new THREE.PlaneGeometry(1.56, 1.0, 48, 20));
  const sdPos = sideDropGeo.attributes.position;
  for (let i = 0; i < sdPos.count; i++) {
    const u = THREE.MathUtils.clamp(sdPos.getX(i) / 1.56, -0.5, 0.5);
    const t = THREE.MathUtils.clamp(0.5 - sdPos.getY(i), 0, 1);
    const pt = evalSideDropPoint(u, t);
    sdPos.setXYZ(i, pt.x, pt.y, pt.z);
  }
  sdPos.needsUpdate = true;
  sideDropGeo.computeVertexNormals();

  const buildSideDropTrimGeo = (tPos, radius) => {
    const pts = [];
    const samples = 48;
    for (let s = 0; s <= samples; s++) {
      const u = (s / samples) - 0.5;
      const pt = evalSideDropPoint(u, tPos);
      pts.push(new THREE.Vector3(pt.x, pt.y, pt.z + 0.004));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return tracker.geo(new THREE.TubeGeometry(curve, 48, radius, 8, false));
  };
  const sideDropGoldHemGeo = buildSideDropTrimGeo(0.985, 0.010);
  const sideDropGoldFilletGeo = buildSideDropTrimGeo(0.905, 0.0055);

  [-1, 1].forEach((side) => {
    const sideDropG = new THREE.Group();
    sideDropG.name = side < 0 ? 'chapel_altar_side_drape_L' : 'chapel_altar_side_drape_R';
    sideDropG.position.set(side * 1.93, 0, -0.22);
    sideDropG.rotation.y = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

    const sd = new THREE.Mesh(sideDropGeo, altarLinenMat);
    sd.castShadow = true;
    sd.receiveShadow = true;
    const goldHem = new THREE.Mesh(sideDropGoldHemGeo, goldMat);
    const goldFillet = new THREE.Mesh(sideDropGoldFilletGeo, antiqueGoldMat);
    sideDropG.add(sd, goldHem, goldFillet);
    altarGroup.add(sideDropG);
  });

  // 桌布底边立体鎏金穗球流苏排（悬于第 3 阶 y=0.66 上方 0.01m 零穿阶！）
  const clothTassel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.042, 0.042)), goldMat);
  clothTassel.position.set(0, 0.735, 0.60);
  const tasselDropGeo = tracker.geo(new THREE.ConeGeometry(0.020, 0.062, 6));
  for (let t = -8; t <= 8; t++) {
    const td = new THREE.Mesh(tasselDropGeo, antiqueGoldMat);
    td.position.set(t * 0.108, 0.695, 0.605);
    altarGroup.add(td);
  }
  altarGroup.add(altarClothFront, altarClothTop, clothTassel);

  // 精细大理石柱列圣坛围栏：删除四角廉价塑料蓝八面体，全面升级为鎏金托盘底座 + 高低错落暖焰圣烛组 + 栏柱接缝顶点 AO！
  const balusterGeo = bakeCavityAO(tracker.geo(new THREE.LatheGeometry([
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
  ], 14)), {
    shadowColor: 0x526890,
    bottomBand: 0.24,
    bottomStrength: 0.24,
    topBand: 0.20,
    topStrength: 0.20,
    downwardStrength: 0.22,
    maxDarken: 0.32,
  });
  const railSpandrelGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.014, 6, 12, Math.PI));
  const railNewelGeo = bakeCavityAO(tracker.geo(new THREE.CylinderGeometry(0.105, 0.125, 0.78, 8, 4)), {
    shadowColor: 0x506690,
    bottomBand: 0.26,
    bottomStrength: 0.26,
    topBand: 0.16,
    topStrength: 0.14,
    maxDarken: 0.32,
  });
  const railSaucerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.10, 0.025),
    new THREE.Vector2(0.155, 0.062),
    new THREE.Vector2(0.148, 0.078),
    new THREE.Vector2(0.08, 0.048),
    new THREE.Vector2(0.002, 0.045),
  ], 16));
  const softFlameDropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.026, 0.028),
    new THREE.Vector2(0.030, 0.058),
    new THREE.Vector2(0.019, 0.102),
    new THREE.Vector2(0.007, 0.140),
    new THREE.Vector2(0.001, 0.165),
  ], 10));
  const railCandleWaxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef6e0, roughness: 0.52 }));
  const railFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf82 }));
  const railCandleFlames = [];
  const railContactAoTex = createRailContactAoTex(THREE, tracker);
  const railContactAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x1e2436,
    map: railContactAoTex,
    transparent: true,
    opacity: 0.30,
    blending: THREE.NormalBlending,
    depthWrite: false,
    depthTest: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const railContactAoGeo = tracker.geo(new THREE.PlaneGeometry(2.52, 0.68));
  railContactAoGeo.rotateX(-Math.PI * 0.5);

  [-1, 1].forEach((side) => {
    const wingLen = 1.96; // |x| = 1.15 .. 3.11
    const midX = side * 2.13;
    const rz = 1.96;

    // 左右白色矮护栏底座底边与端头望柱贴地柔和 Contact AO（冷紫灰 #1e2436，opacity 0.30，y = floorY + 0.004，稳稳“钉”在地板上）
    const railAo = new THREE.Mesh(railContactAoGeo, railContactAoMat);
    railAo.name = side < 0 ? 'chapel_altar_rail_ao_L' : 'chapel_altar_rail_ao_R';
    railAo.position.set(midX, 0.004, rz);
    railAo.renderOrder = 3;
    altarGroup.add(railAo);

    const rBase = new THREE.Mesh(bakeCavityAO(tracker.geo(new THREE.BoxGeometry(wingLen + 0.12, 0.14, 0.26)), {
      shadowColor: 0x4f648d,
      bottomBand: 0.42,
      bottomStrength: 0.26,
      topBand: 0.14,
      topStrength: 0.10,
      maxDarken: 0.32,
    }), pierStoneAoMat);
    rBase.position.set(midX, 0.07, rz);
    const rBaseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wingLen + 0.14, 0.026, 0.28)), goldMat);
    rBaseGold.position.set(midX, 0.145, rz);
    const rHandrail = new THREE.Mesh(bakeCavityAO(tracker.geo(new THREE.BoxGeometry(wingLen + 0.16, 0.10, 0.28)), {
      shadowColor: 0x526890,
      bottomBand: 0.36,
      bottomStrength: 0.22,
      downwardStrength: 0.24,
      maxDarken: 0.30,
    }), pierAccentAoMat);
    rHandrail.position.set(midX, 0.76, rz);
    rHandrail.castShadow = true;
    const rVelvetTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wingLen - 0.16, 0.042, 0.18)), velvetCrimsonMat);
    rVelvetTop.position.set(midX, 0.825, rz);
    const rGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wingLen + 0.14, 0.025, 0.30)), goldMat);
    rGoldLine.position.set(midX, 0.71, rz);
    altarGroup.add(rBase, rBaseGold, rHandrail, rVelvetTop, rGoldLine);

    const bCount = 6;
    for (let b = 0; b < bCount; b++) {
      const bx = side * (1.36 + b * 0.305);
      const bal = new THREE.Mesh(balusterGeo, pierAccentAoMat);
      bal.position.set(bx, 0.14, rz);
      bal.castShadow = true;
      altarGroup.add(bal);
      if (b < bCount - 1) {
        const sp = new THREE.Mesh(railSpandrelGeo, goldMat);
        sp.position.set(bx + side * 0.1525, 0.54, rz);
        altarGroup.add(sp);
      }
    }

    // 围栏四角望柱：彻底删除塑料蓝八面体 -> 升级为车制鎏金烛盘托座 + 3 支高低错落圆顶蜜蜡暖焰圣烛！
    [1.15, 3.11].forEach((nx, ni) => {
      const newel = new THREE.Mesh(railNewelGeo, pierStoneAoMat);
      newel.position.set(side * nx, 0.39, rz);
      const nCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.115, 0.08, 8)), goldMat);
      nCap.position.set(side * nx, 0.82, rz);
      const saucer = new THREE.Mesh(railSaucerGeo, goldMat);
      saucer.position.set(side * nx, 0.855, rz);
      altarGroup.add(newel, nCap, saucer);

      const trio = [
        { dx: 0.0, dz: -0.015, h: 0.28, r: 0.032 },
        { dx: -0.056, dz: 0.038, h: 0.21, r: 0.027 },
        { dx: 0.056, dz: 0.038, h: 0.17, r: 0.026 },
      ];
      trio.forEach((tc, ti) => {
        const cx = side * nx + tc.dx;
        const cz = rz + tc.dz;
        const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tc.r * 0.92, tc.r, tc.h, 10)), railCandleWaxMat);
        wax.position.set(cx, 0.90 + tc.h * 0.5, cz);
        const waxTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(tc.r * 0.92, 8, 6)), railCandleWaxMat);
        waxTop.scale.y = 0.42;
        waxTop.position.set(cx, 0.90 + tc.h, cz);
        // 滴蜡微雕：沿蜡柱外壁滑落的两道半凝固蜜蜡滴泪
        const dripA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tc.r * 0.24, tc.r * 0.14, tc.h * 0.32, 6)), railCandleWaxMat);
        dripA.position.set(cx + tc.r * 0.86, 0.90 + tc.h * 0.80, cz + tc.r * 0.28);
        const dripBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(tc.r * 0.24, 6, 5)), railCandleWaxMat);
        dripBead.position.set(cx + tc.r * 0.86, 0.90 + tc.h * 0.64, cz + tc.r * 0.28);
        const fl = new THREE.Mesh(softFlameDropGeo, railFlameMat);
        fl.scale.setScalar(ti === 0 ? 0.78 : 0.64);
        fl.position.set(cx, 0.90 + tc.h + 0.008, cz);
        const halo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffd27a,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })));
        halo.position.set(cx, 0.90 + tc.h + 0.075, cz);
        halo.scale.set(0.38, 0.38, 1);
        altarGroup.add(wax, waxTop, dripA, dripBead, fl, halo);
        railCandleFlames.push({ fl, phase: (side + 2) * 1.3 + ni * 2.1 + ti * 0.9 });
      });
    });
  });

  // 中央「高精切面冰晶圣物箱 + 鎏金镂空光轮」圣坛主圣器（Gothic Starfrost Reliquary Monstrance）
  // 静止实心金属基座组 crestBaseGroup 稳固贴死祭坛台布顶面（y_bot = 2.625 - 0.90 = 1.725 紧扣台面 1.728），彻底分离上方浮动圣徽 crestGroup！
  const crestBaseGroup = new THREE.Group();
  crestBaseGroup.position.set(0, 2.625, -0.26);
  altarGroup.add(crestBaseGroup);

  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 2.71, -0.26);
  altarGroup.add(crestGroup);

  // 阶梯八角哥特鎏金圣物箱基座 + 4 道微型飞扶壁卷耳（归属静止 crestBaseGroup，绝不随圣徽抬离悬空/埋穿祭坛！）
  const relBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.90),
    new THREE.Vector2(0.36, -0.90),
    new THREE.Vector2(0.32, -0.82),
    new THREE.Vector2(0.20, -0.72),
    new THREE.Vector2(0.11, -0.58),
    new THREE.Vector2(0.15, -0.50),
    new THREE.Vector2(0.095, -0.40),
    new THREE.Vector2(0.24, -0.30),
    new THREE.Vector2(0.28, -0.26),
    new THREE.Vector2(0.002, -0.26),
  ], 16));
  const crestPedestal = new THREE.Mesh(relBaseGeo, goldMat);
  crestBaseGroup.add(crestPedestal);
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const buttCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.28, -0.82, Math.sin(a) * 0.28),
      new THREE.Vector3(Math.cos(a) * 0.24, -0.58, Math.sin(a) * 0.24),
      new THREE.Vector3(Math.cos(a) * 0.14, -0.36, Math.sin(a) * 0.14),
    ]);
    crestBaseGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(buttCurve, 8, 0.018, 6, false)), antiqueGoldMat));
  }
  const crestBaseRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.22, 0.012, 8, 24)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.35,
    }))
  );
  crestBaseRing.rotation.x = Math.PI * 0.5;
  crestBaseRing.position.y = -0.252;
  crestBaseGroup.add(crestBaseRing);

  // 清透精切冰晶棱钻圣晶罩（零 wireframe 线框！flatShading + opacity:0.22 + clearcoat:1.0 无 transmission + 柔和蓝宝石 Fresnel 边缘 + 高对比度内徽！）
  const crestCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x93d5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.14,
    flatShading: true,
    roughness: 0.04,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 1.55,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.FrontSide,
  }));
  const warmGoldCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffc83d,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.65,
    roughness: 0.20,
    metalness: 0.88,
  }));
  const silverLilyCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.46,
  }));
  const haloGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x60a5fa,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.48,
    roughness: 0.08,
    metalness: 0.22,
    clearcoat: 1.0,
  }));

  // 精雕鎏金圣体光环框（纤细托环 + 倒角展翼哥特帕蒂十字尖顶与金珠花蕾饰）
  const bezelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.024, 10, 32)), goldMat);
  bezelRing.position.y = 0.08;
  const bezelInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.012, 8, 28)), antiqueGoldMat);
  bezelInnerRing.position.y = 0.08;
  const relCrownCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.085, 0.22, 6)), goldMat);
  relCrownCap.position.y = 0.46;

  // 雕塑倒角哥特展翼帕蒂十字架（Cross Pattee + 中心蓝宝珠 + 三端三叶金珠花蕾）
  const relCrossGroup = new THREE.Group();
  relCrossGroup.position.y = 0.70;
  const cpShape = new THREE.Shape();
  const wN = 0.017;
  const wF = 0.044;
  const armTop = 0.145;
  const armBot = -0.140;
  const armSide = 0.118;
  cpShape.moveTo(-wF, armTop);
  cpShape.lineTo(wF, armTop);
  cpShape.quadraticCurveTo(wN * 1.15, wN * 2.2, wN, wN);
  cpShape.quadraticCurveTo(wN * 2.2, wN * 1.15, armSide, wF * 0.92);
  cpShape.lineTo(armSide, -wF * 0.92);
  cpShape.quadraticCurveTo(wN * 2.2, -wN * 1.15, wN, -wN);
  cpShape.quadraticCurveTo(wN * 1.15, -wN * 2.2, wF * 0.88, armBot);
  cpShape.lineTo(-wF * 0.88, armBot);
  cpShape.quadraticCurveTo(-wN * 1.15, -wN * 2.2, -wN, -wN);
  cpShape.quadraticCurveTo(-wN * 2.2, -wN * 1.15, -armSide, -wF * 0.92);
  cpShape.lineTo(-armSide, wF * 0.92);
  cpShape.quadraticCurveTo(-wN * 2.2, wN * 1.15, -wN, wN);
  cpShape.quadraticCurveTo(-wN * 1.15, wN * 2.2, -wF, armTop);
  cpShape.closePath();
  const relCrossGeo = tracker.geo(new THREE.ExtrudeGeometry(cpShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.007,
    bevelSegments: 3,
    curveSegments: 10,
  }));
  relCrossGeo.translate(0, 0, -0.011);
  relCrossGroup.add(new THREE.Mesh(relCrossGeo, goldMat));

  const relCrossCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 14)), antiqueGoldMat);
  relCrossCollar.rotation.x = Math.PI * 0.5;
  relCrossCollar.position.y = armBot - 0.004;
  relCrossGroup.add(relCrossCollar);

  const budMainGeo = tracker.geo(new THREE.SphereGeometry(0.017, 10, 8));
  const budSideGeo = tracker.geo(new THREE.SphereGeometry(0.011, 8, 6));
  [
    { x: 0, y: armTop + 0.016, dx: 0.022, dy: -0.006 },
    { x: -armSide - 0.015, y: 0, dx: 0.005, dy: 0.021 },
    { x: armSide + 0.015, y: 0, dx: -0.005, dy: 0.021 },
  ].forEach((bd, bi) => {
    const mainBud = new THREE.Mesh(budMainGeo, goldMat);
    mainBud.position.set(bd.x, bd.y, 0);
    relCrossGroup.add(mainBud);
    [-1, 1].forEach((sgn) => {
      const sideBud = new THREE.Mesh(budSideGeo, antiqueGoldMat);
      if (bi === 0) {
        sideBud.position.set(bd.x + sgn * bd.dx, bd.y + bd.dy, 0);
      } else {
        sideBud.position.set(bd.x + bd.dx, bd.y + sgn * bd.dy, 0);
      }
      relCrossGroup.add(sideBud);
    });
  });

  const crossCenterGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 1));
  const crossCenterRingGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.005, 6, 16));
  [-1, 1].forEach((zs) => {
    const gem = new THREE.Mesh(crossCenterGemGeo, haloGemMat);
    gem.scale.set(1.0, 1.0, 0.48);
    gem.position.z = zs * 0.017;
    const ring = new THREE.Mesh(crossCenterRingGeo, antiqueGoldMat);
    ring.position.z = zs * 0.015;
    relCrossGroup.add(gem, ring);
  });

  crestGroup.add(bezelRing, bezelInnerRing, relCrownCap, relCrossGroup);

  // 单一纯净 8 面精切宝石冰晶棱钻圣晶罩（零 wireframe 线框 + 柔和蓝宝石 Fresnel 边缘壳）
  const crystalPrismGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.24),
    new THREE.Vector2(0.118, -0.155),
    new THREE.Vector2(0.190, -0.045),
    new THREE.Vector2(0.190, 0.055),
    new THREE.Vector2(0.118, 0.160),
    new THREE.Vector2(0.001, 0.245),
  ], 8));
  const crystalShell = new THREE.Mesh(crystalPrismGeo, crestCrystalMat);
  crystalShell.scale.set(1.04, 1.05, 0.78);
  crystalShell.position.y = 0.08;
  crystalShell.renderOrder = 4;

  const crystalRimShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uRimColorA: { value: new THREE.Color(0x38bdf8) },
      uRimColorB: { value: new THREE.Color(0xbae6fd) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNorm;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNorm = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRimColorA;
      uniform vec3 uRimColorB;
      varying vec3 vNorm;
      varying vec3 vViewDir;
      void main() {
        float ndv = clamp(abs(dot(normalize(vNorm), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.8);
        vec3 col = mix(uRimColorA, uRimColorB, fresnel);
        gl_FragColor = vec4(col, fresnel * 0.32);
      }
    `,
  }));
  const crystalRimShell = new THREE.Mesh(crystalPrismGeo, crystalRimShaderMat);
  crystalRimShell.scale.set(1.00, 1.01, 0.75);
  crystalRimShell.position.y = 0.08;
  crystalRimShell.renderOrder = 5;
  crestGroup.add(crystalShell, crystalRimShell);

  // 圣晶内部清晰高亮核心：浓郁锻金八芒圣星 + 冰晶蓝百合四瓣圣徽 + 深蓝宝石星钻心（与清透 0.22 冰晶罩形成通透图底对比！）
  const starCoreGroup = new THREE.Group();
  starCoreGroup.position.y = 0.08;
  const starRayGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));
  for (let sr = 0; sr < 4; sr++) {
    const isMajor = sr % 2 === 0;
    const spike = new THREE.Mesh(starRayGeo, warmGoldCoreMat);
    spike.scale.set(isMajor ? 0.36 : 0.28, isMajor ? 3.85 : 2.65, 0.28);
    spike.rotation.z = (sr / 4) * Math.PI;
    spike.renderOrder = 3;
    starCoreGroup.add(spike);
  }
  const lilyPetalGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  for (let lp = 0; lp < 4; lp++) {
    const ang = (lp / 4) * Math.PI * 2 + Math.PI * 0.25;
    const pet = new THREE.Mesh(lilyPetalGeo, silverLilyCoreMat);
    pet.scale.set(0.56, 1.78, 0.30);
    pet.position.set(Math.cos(ang) * 0.072, Math.sin(ang) * 0.072, 0.012);
    pet.rotation.z = ang - Math.PI * 0.5;
    pet.renderOrder = 3;
    starCoreGroup.add(pet);
  }
  const coreHeart = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.056, 0)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      emissive: new THREE.Color(0x1e40af),
      emissiveIntensity: 0.48,
      flatShading: true,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }))
  );
  coreHeart.scale.set(1.0, 1.15, 0.72);
  coreHeart.renderOrder = 3;
  starCoreGroup.add(coreHeart);
  crestGroup.add(starCoreGroup);

  // 鎏金镂空日轮光环（Openwork Gilded Sunburst Halo：双层花丝金环 + 12 道错落长短光芒 + 12 枚冰蓝切面宝珠）
  const starHalo = new THREE.Group();
  starHalo.position.set(0, 0.08, -0.09);
  const outerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.026, 8, 36)), goldMat);
  const midRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.50, 0.020, 8, 32)), antiqueGoldMat);
  starHalo.add(outerRing, midRing);
  const longRayGeo = tracker.geo(new THREE.ConeGeometry(0.026, 0.42, 4));
  const shortRayGeo = tracker.geo(new THREE.ConeGeometry(0.020, 0.24, 4));
  const haloPearlGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const rg = new THREE.Group();
    rg.rotation.z = a;
    const isMajor = k % 2 === 0;
    const ray = new THREE.Mesh(isMajor ? longRayGeo : shortRayGeo, isMajor ? goldMat : antiqueGoldMat);
    ray.position.y = isMajor ? 0.68 : 0.60;
    const pearl = new THREE.Mesh(haloPearlGeo, haloGemMat);
    pearl.position.y = 0.50;
    rg.add(ray, pearl);
    starHalo.add(rg);
  }

  const starInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.016, 6, 8)), goldMat);
  starInner.position.set(0, 0.08, -0.05);

  const crestGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xcbeeff,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestGlow = new THREE.Sprite(crestGlowMat);
  crestGlow.position.set(0, 0.08, -0.04);
  crestGlow.scale.set(1.05, 1.05, 1);
  crestGroup.add(starHalo, starInner, crestGlow);

  // 圣坛台面雕塑倒角翻开烫金彩绘圣典（与台面 y=1.728 精准贴合！）与鎏金圣杯（保留原位兼容 props.js 精修替换）
  const altarLedgerGroup = new THREE.Group();
  altarLedgerGroup.name = 'chapel_altar_illuminated_ledger';
  altarLedgerGroup.position.set(-0.74, 1.728, 0.07);
  altarLedgerGroup.rotation.y = 0.20;

  // 微斜胡桃木绯绒圣书托座 + 鎏金托书挡边
  const standWedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.045, 0.32)), darkWalnutMat);
  standWedge.position.set(0, 0.022, 0);
  const standCushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.022, 0.30)), velvetCrimsonMat);
  standCushion.position.set(0, 0.052, 0);
  standCushion.rotation.x = 0.14;
  const standLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.47, 0.018, 0.016)), goldMat);
  standLip.position.set(0, 0.046, 0.155);
  altarLedgerGroup.add(standWedge, standCushion, standLip);
  if (typeof H.createContactShadowDecal === 'function') {
    const ledgerAo = H.createContactShadowDecal(tracker, { w: 0.56, d: 0.42, opacity: 0.34, y: 0.003, shape: 'rect', color: 0x1a2236 });
    ledgerAo.renderOrder = 3;
    altarLedgerGroup.add(ledgerAo);
  }

  // 翻开的皇家蓝金边雕角硬封圣典（倒角封面 + 烫金书口 + 双弧翻页羊皮彩绘经页 + 绯红丝带书签）
  const openBookG = new THREE.Group();
  openBookG.position.set(0, 0.064, -0.005);
  openBookG.rotation.x = 0.14;

  const leatherCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x16326b,
    normalMap: worldTex?.normals?.tapestry || null,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.56,
    metalness: 0.08,
  }));
  const coverBoardShape = new THREE.Shape();
  const cbW = 0.235;
  const cbD = 0.305;
  coverBoardShape.moveTo(-cbW * 0.5, -cbD * 0.5);
  coverBoardShape.lineTo(cbW * 0.5, -cbD * 0.5);
  coverBoardShape.lineTo(cbW * 0.5, cbD * 0.5);
  coverBoardShape.lineTo(-cbW * 0.5, cbD * 0.5);
  coverBoardShape.closePath();
  const coverBoardGeo = tracker.geo(new THREE.ExtrudeGeometry(coverBoardShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  }));
  coverBoardGeo.rotateX(Math.PI * 0.5);

  const giltBlockGeo = tracker.geo(new THREE.BoxGeometry(0.214, 0.024, 0.284));
  const cornerBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.012, 0));
  for (const s of [-1, 1]) {
    const board = new THREE.Mesh(coverBoardGeo, leatherCoverMat);
    board.position.set(s * 0.122, 0.010, 0);
    board.rotation.z = -s * 0.065;
    openBookG.add(board);

    const giltEdge = new THREE.Mesh(giltBlockGeo, goldMat);
    giltEdge.position.set(s * 0.114, 0.022, 0);
    giltEdge.rotation.z = -s * 0.055;
    openBookG.add(giltEdge);

    [-1, 1].forEach((cz) => {
      const boss = new THREE.Mesh(cornerBossGeo, goldMat);
      boss.scale.set(1.0, 0.42, 1.0);
      boss.position.set(s * 0.225, 0.016, cz * 0.138);
      openBookG.add(boss);
    });
  }

  // 圆润中脊与双弧拱起彩绘经页
  const spineMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.308, 10)), leatherCoverMat);
  spineMesh.rotation.x = Math.PI * 0.5;
  spineMesh.position.set(0, 0.008, 0);
  openBookG.add(spineMesh);

  const spreadGeo = tracker.geo(new THREE.PlaneGeometry(0.428, 0.278, 24, 6));
  spreadGeo.rotateX(-Math.PI * 0.5);
  const spPos = spreadGeo.attributes.position;
  for (let vi = 0; vi < spPos.count; vi++) {
    const px = spPos.getX(vi);
    const halfT = Math.abs(px) / 0.214;
    const archY = Math.sin(halfT * Math.PI) * 0.026 + halfT * 0.006;
    spPos.setY(vi, 0.032 + archY);
  }
  spPos.needsUpdate = true;
  spreadGeo.computeVertexNormals();
  const illuminatedPageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfdf8ec,
    map: hymnScoreMat.map || null,
    emissiveMap: hymnScoreMat.map || null,
    emissive: new THREE.Color(0xfff4d6),
    emissiveIntensity: 0.10,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  openBookG.add(new THREE.Mesh(spreadGeo, illuminatedPageMat));

  // 垂落书脊中缝的绯红鎏金丝带书签
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.004, 0.035, -0.06),
    new THREE.Vector3(0.010, 0.038, 0.06),
    new THREE.Vector3(0.018, 0.034, 0.145),
    new THREE.Vector3(0.026, -0.010, 0.175),
  ]);
  const ribbonMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribbonCurve, 12, 0.0055, 6, false)), velvetCrimsonMat);
  const ribbonBead = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.009, 0)), goldMat);
  ribbonBead.position.set(0.026, -0.014, 0.176);
  openBookG.add(ribbonMesh, ribbonBead);

  altarLedgerGroup.add(openBookG);

  const chaliceCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.06, 0.22, 12)), goldMat);
  chaliceCup.position.set(0.76, 1.94, 0.06);
  const chaliceStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.10, 0.20, 10)), goldMat);
  chaliceStem.position.set(0.76, 1.78, 0.06);
  altarGroup.add(altarLedgerGroup, chaliceCup, chaliceStem);

  // 左右两座立体雕花车制黄铜多叉落地圣烛台（Lathe 雕花柱身 + S 卷曲线枝臂 + 雕花蜡盘 + 滴蜡微雕）
  const candelabraFlames = [];
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.56 }));
  const candFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf80 }));

  const candStemGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.25, 0.0),
    new THREE.Vector2(0.23, 0.07),
    new THREE.Vector2(0.16, 0.16),
    new THREE.Vector2(0.10, 0.32),
    new THREE.Vector2(0.138, 0.44),
    new THREE.Vector2(0.072, 0.56),
    new THREE.Vector2(0.062, 1.12),
    new THREE.Vector2(0.122, 1.24),
    new THREE.Vector2(0.062, 1.36),
    new THREE.Vector2(0.052, 1.84),
    new THREE.Vector2(0.105, 1.94),
    new THREE.Vector2(0.078, 2.10),
  ], 16));
  const dripPanGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.012),
    new THREE.Vector2(0.092, 0.050),
    new THREE.Vector2(0.085, 0.066),
    new THREE.Vector2(0.040, 0.040),
  ], 12));
  const candFlankPedGeo = bakeCavityAO(tracker.geo(new THREE.CylinderGeometry(0.31, 0.34, 0.22, 8, 2)), {
    shadowColor: 0x526890,
    bottomBand: 0.42,
    bottomStrength: 0.26,
    topBand: 0.12,
    topStrength: 0.06,
    downwardStrength: 0.20,
    maxDarken: 0.32,
  });
  const candFlankGoldTopGeo = tracker.geo(new THREE.CylinderGeometry(0.322, 0.322, 0.024, 8));
  const candFlankGoldBotGeo = tracker.geo(new THREE.CylinderGeometry(0.350, 0.350, 0.022, 8));
  const candDripStemGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.005, 0.11, 6));
  const candDripDropGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 5));
  const candKnopRingGeo = tracker.geo(new THREE.TorusGeometry(0.125, 0.014, 8, 18));
  candKnopRingGeo.rotateX(Math.PI * 0.5);

  // 左右落地黄金大烛台外移至 ±2.68、z = -0.34（世界 z = -4.59），八角石台 X∈[±2.34, ±3.02] 100% 稳坐于第 2 阶（±3.10）且完全错开第 3 阶（±2.30）与祭坛侧垂布（±2.02），彻底消灭骑阶与垂布穿模！
  [-2.68, 2.68].forEach((cx) => {
    const flankPed = new THREE.Mesh(candFlankPedGeo, pierStoneAoMat);
    flankPed.position.set(cx, 0.55, -0.34);
    flankPed.receiveShadow = true;
    const flankTopGold = new THREE.Mesh(candFlankGoldTopGeo, goldMat);
    flankTopGold.position.set(cx, 0.652, -0.34);
    const flankBotGold = new THREE.Mesh(candFlankGoldBotGeo, antiqueGoldMat);
    flankBotGold.position.set(cx, 0.451, -0.34);
    altarGroup.add(flankPed, flankTopGold, flankBotGold);

    const cg = new THREE.Group();
    cg.name = cx < 0 ? 'chapel_floor_candelabra_L' : 'chapel_floor_candelabra_R';
    cg.position.set(cx, 0.66, -0.34);

    const stem = new THREE.Mesh(candStemGeo, goldMat);
    stem.castShadow = true;
    const knopRing = new THREE.Mesh(candKnopRingGeo, antiqueGoldMat);
    knopRing.position.y = 1.24;
    cg.add(stem, knopRing);

    // 三足对称卷草铜脚（稳坐八角石台内圈）
    for (let f = 0; f < 3; f++) {
      const a = (f / 3) * Math.PI * 2 + Math.PI / 6;
      const footCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.135, 0.24, Math.sin(a) * 0.135),
        new THREE.Vector3(Math.cos(a) * 0.225, 0.14, Math.sin(a) * 0.225),
        new THREE.Vector3(Math.cos(a) * 0.275, 0.02, Math.sin(a) * 0.275),
      ]);
      cg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 8, 0.026, 6, false)), antiqueGoldMat));
    }

    // 两层对称巴洛克 S 卷枝臂（展幅收敛至 ±0.41，与祭坛侧垂布留出 >=0.16m 清晰空气净距！）
    [
      { span: 0.41, yTop: 1.90, yJoin: 1.54 },
      { span: 0.205, yTop: 2.00, yJoin: 1.70 },
    ].forEach((arm) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-arm.span, arm.yTop, 0),
        new THREE.Vector3(-arm.span * 0.72, arm.yJoin - 0.08, 0),
        new THREE.Vector3(0, arm.yJoin + 0.04, 0),
        new THREE.Vector3(arm.span * 0.72, arm.yJoin - 0.08, 0),
        new THREE.Vector3(arm.span, arm.yTop, 0),
      ]);
      cg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 18, 0.023, 8, false)), goldMat));
    });

    [-0.41, -0.205, 0, 0.205, 0.41].forEach((bx, bi) => {
      const by = 1.90 + (bi === 2 ? 0.20 : Math.abs(bi - 2) === 1 ? 0.10 : 0);
      const pan = new THREE.Mesh(dripPanGeo, antiqueGoldMat);
      pan.position.set(bx, by - 0.03, 0);
      const cw = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.033, 0.038, 0.28, 10)), waxMat);
      cw.position.set(bx, by + 0.14, 0);
      // 烛台蜜蜡微雕滴泪（双侧错落滴蜡）
      const dSide = bi % 2 === 0 ? 1 : -1;
      const drip = new THREE.Mesh(candDripStemGeo, waxMat);
      drip.position.set(bx + dSide * 0.032, by + 0.21, 0.012);
      const drop = new THREE.Mesh(candDripDropGeo, waxMat);
      drop.position.set(bx + dSide * 0.032, by + 0.155, 0.012);
      // 保持 ConeGeometry(0.042, 0.15, 6) 与世界坐标兼容 props.js 柔焰替换
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.15, 6)), candFlameMat);
      fl.position.set(bx, by + 0.34, 0);
      cg.add(pan, cw, drip, drop, fl);
      candelabraFlames.push(fl);
    });
    altarGroup.add(cg);
  });

  // 圣坛前 18 支可分批次炽燃的祈愿蜡烛阵列（双阶雕花锻铜哥特祈愿烛架：收薄进深至 0.33m 稳居第 2 阶踏面正中 z=1.15 -> 世界 -3.10，前后净距均 >= 0.08m！）
  const votiveCandles = [];
  const votiveHolderMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb08a42,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.28, 0.28),
    emissive: new THREE.Color(0x5c4215),
    emissiveIntensity: 0.17,
    roughness: 0.34,
    metalness: 0.80,
    envMapIntensity: 1.32,
  }));

  const votiveRacks = {};
  const rackFootPadGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 0.024, 10));
  const rackFrontLegGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.030, 0.30, 8));
  const rackBackLegGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.030, 0.36, 8));
  const rackArchGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.014, 6, 16, Math.PI));

  [-1, 1].forEach((side) => {
    const rackGroup = new THREE.Group();
    rackGroup.name = side < 0 ? 'chapel_votive_rack_L' : 'chapel_votive_rack_R';
    rackGroup.position.set(side * 1.10, 0.44, 1.15);
    rackGroup.rotation.y = 0;

    const frontTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.056, 0.16)), votiveHolderMat);
    frontTray.position.set(0, 0.30, 0.08);
    const backTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.056, 0.16)), votiveHolderMat);
    backTray.position.set(0, 0.38, -0.08);
    const frontRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.40, 0.024, 0.024)), goldMat);
    frontRim.position.set(0, 0.335, 0.165);
    const backRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.40, 0.024, 0.024)), goldMat);
    backRim.position.set(0, 0.415, -0.165);
    rackGroup.add(frontTray, backTray, frontRim, backRim);

    // 4 根落地四角锻铁腿（x = ±0.58, z = ±0.08）+ 黄铜脚垫 + 下横撑
    [-0.58, 0.58].forEach((lx) => {
      const fLeg = new THREE.Mesh(rackFrontLegGeo, votiveHolderMat);
      fLeg.position.set(lx, 0.15, 0.08);
      const bLeg = new THREE.Mesh(rackBackLegGeo, votiveHolderMat);
      bLeg.position.set(lx, 0.18, -0.08);
      const fPad = new THREE.Mesh(rackFootPadGeo, goldMat);
      fPad.position.set(lx, 0.012, 0.08);
      const bPad = new THREE.Mesh(rackFootPadGeo, goldMat);
      bPad.position.set(lx, 0.012, -0.08);
      const sideTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.022, 0.16)), votiveHolderMat);
      sideTie.position.set(lx, 0.04, 0);
      rackGroup.add(fLeg, bLeg, fPad, bPad, sideTie);
    });
    const frontStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.022, 0.024)), votiveHolderMat);
    frontStretcher.position.set(0, 0.04, 0.08);
    rackGroup.add(frontStretcher);

    // 托底雕花哥特小连拱
    [-0.36, 0.0, 0.36].forEach((ax) => {
      const arch = new THREE.Mesh(rackArchGeo, goldMat);
      arch.position.set(ax, 0.04, 0.08);
      rackGroup.add(arch);
    });

    altarGroup.add(rackGroup);
    votiveRacks[side] = rackGroup;
  });

  const votiveCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.066, 0.026),
    new THREE.Vector2(0.062, 0.038),
    new THREE.Vector2(0.038, 0.022),
  ], 12));
  const votiveDripGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.004, 0.075, 5));
  for (let i = 0; i < 18; i++) {
    const side = i < 9 ? -1 : 1;
    const localIdx = i < 9 ? i : i - 9;
    const row = localIdx % 2;
    const distFromCenter = Math.abs(localIdx - 4) + (row === 1 ? 0.3 : 0);
    const parentRack = votiveRacks[side];
    const lx = -side * (0.56 - (localIdx / 8) * 1.12);
    const lz = row === 0 ? 0.08 : -0.08;
    const ly = row === 0 ? 0.33 : 0.41;
    const candleH = 0.20 + ((i * 7) % 5) * 0.052;

    const cup = new THREE.Mesh(votiveCupGeo, goldMat);
    cup.position.set(lx, ly, lz);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.031, 0.036, candleH, 10)), waxMat);
    wax.position.set(lx, ly + 0.02 + candleH * 0.5, lz);
    const waxCrown = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.031, 8, 6)), waxMat);
    waxCrown.scale.y = 0.45;
    waxCrown.position.set(lx, ly + 0.02 + candleH, lz);
    const vDrip = new THREE.Mesh(votiveDripGeo, waxMat);
    vDrip.position.set(lx + (i % 2 === 0 ? 0.028 : -0.028), ly + 0.02 + candleH - 0.045, lz + 0.012);
    parentRack.add(cup, wax, waxCrown, vDrip);

    const fMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0.95,
    }));
    const flame = new THREE.Mesh(softFlameDropGeo, fMat);
    flame.position.set(lx, ly + 0.025 + candleH, lz);
    parentRack.add(flame);

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc864,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.set(lx, ly + candleH + 0.12, lz);
    halo.scale.set(0.52, 0.52, 1);
    parentRack.add(halo);

    const initiallyLit = localIdx <= 2;
    votiveCandles.push({
      flame,
      fMat,
      halo,
      hMat,
      initiallyLit,
      orderRank: localIdx,
      phase: i * 1.17 + distFromCenter,
      litAmount: initiallyLit ? 0.72 : 0.34,
    });
  }

  // 圣坛暖金核心补光灯（柔和控光，防中左雪瓷柱过曝）
  const altarLight = new THREE.PointLight(0xffcf7a, 1.20, 13.5, 1.65);
  altarLight.position.set(0, 2.5, -2.55);
  root.add(altarLight);

  // 2.5 圣坛两翼巴洛克镀金多层雕框 + GPT 博物馆级圣画（冰晶百合与银月星湖 / 七芒冰星银蓝纹章）
  const sacredMoonArtTex =
    worldTex?.artTexture?.('painting_chapel_sacred_1') ||
    createSacredPaintingTex(THREE, tracker, 'celestial_moon');
  const sacredCrestArtTex =
    worldTex?.artTexture?.('painting_chapel_sacred_2') ||
    createSacredPaintingTex(THREE, tracker, 'porcelain_crest');
  const canvasNormal = worldTex?.normals?.tapestry || null;

  // 2.5 圣坛两翼实墙柱旁（-8.35 / +8.15, -3.68）双圣画架：精修 1.14×1.56m 美术馆黄金比例，三足严格贴地 y=0.000，彻底避让后排柱脚、祈祷长椅、西侧花瓮与右侧管风琴！
  [
    { x: -8.35, z: -3.68, rotY: 0.24, scale: 1.0, tex: sacredMoonArtTex, enhanceContrast: true },
    { x: 8.15, z: -3.68, rotY: -0.22, scale: 1.0, tex: sacredCrestArtTex, enhanceContrast: false },
  ].forEach((ep) => {
    const easel = createBaroqueSacredEaselPainting(THREE, tracker, {
      width: 1.14,
      height: 1.56,
      artTex: ep.tex,
      goldMat,
      antiqueGoldMat,
      woodMat: walnutMat,
      darkWoodMat: darkWalnutMat,
      canvasNormalMap: canvasNormal,
      glowTex,
      enhanceContrast: ep.enhanceContrast,
    });
    easel.name = ep.x < 0 ? 'chapel_easel_L' : 'chapel_easel_R';
    easel.position.set(ep.x, 0, ep.z);
    easel.rotation.y = ep.rotY;
    if (ep.scale !== 1.0) easel.scale.setScalar(ep.scale);
    root.add(easel);
  });

  // 2.6 哥特雕刻橡木祈祷长椅阵列（左右对称收窄，完整露出两侧实墙柱旁圣画落地画架腿与右侧管风琴！）
  const pewPositions = [
    { x: -5.55, z: -3.55, len: 3.6 },
    { x: -5.55, z: -2.42, len: 3.6 },
    { x: 5.45, z: -3.55, len: 3.4 },
    { x: 5.45, z: -2.42, len: 3.4 },
  ];
  pewPositions.forEach((p) => {
    const pew = createPrayerPew(THREE, tracker, {
      length: p.len,
      oakLinenMat: oakLinenAoMat,
      woodMat: walnutAoMat,
      darkWoodMat: darkWalnutAoMat,
      velvetMat: velvetCrimsonMat,
      goldMat,
      scoreMat: hymnScoreMat,
      H,
    });
    pew.position.set(p.x, 0, p.z);
    root.add(pew);
  });

  // 2.7 右侧核心卖点 · 巨型黄铜管风琴（稳居 x = 11.36, z = -3.14 / rotY = -0.22 / scale = 0.76,0.74,0.78，100% 脱离左右后排簇柱 ±8.65/+14.6 与右圣画架零穿模！）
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
  pipeOrgan.group.name = 'chapel_grand_pipe_organ';
  pipeOrgan.group.position.set(11.36, 0, -3.14);
  pipeOrgan.group.rotation.y = -0.22;
  pipeOrgan.group.scale.set(0.76, 0.74, 0.78);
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

  // 2.8 石柱垂旗（降位至柱头下方并前移出柱头外缘，由 near.js 无损升级为立体褶皱旗与鎏金支架）、圣水盆与前景石栏
  //     已彻底清除 ±3.85 处旧版圆柱花瓶与纸板水晶刺（由 props.js 3D 白色圣百合雪瓷花瓮统一呈现）
  const wallBanners = [];
  [-8.65, 8.65].forEach((bx, idx) => {
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.92, 2.15, 4, 8)), royalBannerMat);
    cloth.position.set(bx, 4.45, -4.86);
    root.add(cloth);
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

  // 前景左右翼低矮车制大理石柱列栏杆（精准跨接 ±9.85..±14.6，z = 4.35，高度 0.72 绝不遮挡视角 + 接缝顶点 AO）
  const fgRailTopGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(4.2, 0.10, 0.24)), {
    shadowColor: 0x526890,
    bottomBand: 0.36,
    bottomStrength: 0.22,
    downwardStrength: 0.24,
    maxDarken: 0.30,
  });
  const fgRailBotGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(4.2, 0.14, 0.32)), {
    shadowColor: 0x4f648d,
    bottomBand: 0.44,
    bottomStrength: 0.26,
    maxDarken: 0.32,
  });
  [-12.225, 12.225].forEach((fx) => {
    const railTop = new THREE.Mesh(fgRailTopGeo, pierAccentAoMat);
    railTop.position.set(fx, 0.68, 4.35);
    const railBot = new THREE.Mesh(fgRailBotGeo, pierStoneAoMat);
    railBot.position.set(fx, 0.07, 4.35);
    root.add(railTop, railBot);
    for (let b = -1.5; b <= 1.5; b += 1.0) {
      const bal = new THREE.Mesh(balusterGeo, pierAccentAoMat);
      bal.scale.set(1.0, 0.96, 1.0);
      bal.position.set(fx + b * 1.12, 0.12, 4.35);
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

  // 左侧霜蓝彩窗光柱落地处的「霜蓝祝福魔法纹环」（压紧地面 y = 0.0035，renderOrder = 2，严守在双靴影 0.016 下方）
  const frostSpot = { x: -5.8, z: -0.7 };
  const frostCircleGroup = new THREE.Group();
  frostCircleGroup.position.set(frostSpot.x, 0.0035, frostSpot.z);
  root.add(frostCircleGroup);

  const frostDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: texLib.arcaneFloorDecal,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
  }));
  const frostDecalMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 4.2)), frostDecalMat);
  frostDecalMesh.rotation.x = -Math.PI * 0.5;
  frostDecalMesh.renderOrder = 2;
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
  frostRingMesh.position.y = 0.0004;
  frostRingMesh.renderOrder = 2;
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

  // 主角希尔维亚双靴柔和接触阴影（R9 彻底重构：单一 256×256 高斯径向渐变贴图 + 冷紫灰 #1c2233 + opacity 0.35 + y=0.016 高于地板 0.000 与彩光 0.003 达 +0.013m，renderOrder=8 + polygonOffset -2/-2 彻底根绝 Z-fighting 毛刺与远景黑横杠！）
  const bootShadowTex = createBootContactShadowTex(THREE, tracker);
  const playerBootShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x1c2233,
    map: bootShadowTex,
    transparent: true,
    opacity: 0.35,
    blending: THREE.NormalBlending,
    depthWrite: false,
    depthTest: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const playerBootShadow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.92, 0.56)), playerBootShadowMat);
  playerBootShadow.name = 'chapel_player_boot_shadow';
  playerBootShadow.rotation.x = -Math.PI * 0.5;
  playerBootShadow.position.set(0, 0.016, 0.49);
  playerBootShadow.renderOrder = 8;
  root.add(playerBootShadow);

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
      x: 10.25,
      z: -0.75,
      radius: 2.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.organTimer = state.organDuration;
        state.organEncoreFired = false;
        const msg = organSongs[state.organSongIdx % organSongs.length];
        state.organSongIdx++;
        playSfx('organ');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 5.2, x: 10.75, y: 5.0, z: -2.9 });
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

  addInteractMarker(10.25, -0.75, 0xfbbf24);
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

  const roseIceVioletSilver = new THREE.Color(0xd2ccff);
  const roseWarmSilver = new THREE.Color(0xe0d2f6);
  const lancetFamilyJewel = new THREE.Color(0xd4e2ff);
  const lancetFamilyDusk = new THREE.Color(0xdcd6f8);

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
        p.mat.emissive.setHex(0x6c4d18);
        p.mat.emissiveIntensity = 0.18 + dusk * 0.04;
        p.lipRingMat.opacity = 0.08;
        p.topGlowMat.opacity = 0.0;
        p.group.position.y = p.baseY;
        p.group.scale.set(1, 1, 1);
      }
    }
    pipeOrgan.organLight.color.copy(organIntensity > 0.01 ? organCurrentCol : goldCol);
    pipeOrgan.organLight.intensity = 1.15 + dusk * 0.48 + organIntensity * 3.4;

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

    // 3. 家族礼拜堂专属彩窗群 & 中央蓝紫玫瑰彩窗精准标定（emissiveIntensity 严格 0.76–0.92、35° 淡紫冰蓝光柱 opacity 0.12–0.16、#1E2538 铅线锐利）
    const beatPulse = organIntensity > 0.01 ? (0.90 + 0.14 * Math.sin(elapsed * 9.0)) : 1.0;
    const prayerEnergy = state.prayerTimer > 0 ? Math.min(1, state.prayerTimer / 1.5) : 0;

    const lancetEmissive = THREE.MathUtils.clamp(
      0.78 + sun * 0.06 + dusk * 0.05 + night * 0.02 + lightning * 0.06 + organIntensity * 0.05 * beatPulse,
      0.76,
      0.92
    );

    for (let i = 0; i < gothicWindows.length; i++) {
      const item = gothicWindows[i];
      if (typeof item.win.syncUv === 'function') item.win.syncUv();
      item.win.glassMat.emissiveIntensity = THREE.MathUtils.clamp(
        lancetEmissive * (item.spec.edgeDim || 1.0),
        0.76,
        0.92
      );
      if (organIntensity > 0.01) {
        item.win.glassMat.emissive.copy(lancetFamilyJewel).lerp(organCurrentCol, organIntensity * 0.36);
        const beatOp = THREE.MathUtils.clamp((0.128 + 0.028 * organIntensity) * beatPulse, 0.12, 0.16);
        item.win.shaft.setState(organCurrentCol.getHex(), beatOp, elapsed);
        if (item.win.goldRibbon) item.win.goldRibbon.setState(0xf8e2b2, beatOp * 0.40, elapsed);
      } else {
        item.win.glassMat.emissive.copy(lancetFamilyJewel).lerp(lancetFamilyDusk, dusk * 0.35);
        const baseShOp = THREE.MathUtils.clamp(
          0.128 + sun * 0.014 + dusk * 0.014 - night * 0.008 + lightning * 0.018,
          0.12,
          0.16
        );
        const shCol = dusk > 0.45
          ? (item.spec.theme === 'frost' ? 0xb4ccff : 0xb2a8ff)
          : night > 0.5
            ? 0x86b2ff
            : 0x9cc8ff;
        item.win.shaft.setState(shCol, baseShOp, elapsed);
        if (item.win.goldRibbon) item.win.goldRibbon.setState(0xf8e2b2, baseShOp * 0.40, elapsed);
      }
    }

    // 中央蓝紫玫瑰彩窗精准宝石自发光（标定 0.76–0.92 区间，饱满蓝紫冰青零过曝）
    const roseEmissive = THREE.MathUtils.clamp(
      0.77 + sun * 0.06 + dusk * 0.05 + night * 0.02 + lightning * 0.06 + organIntensity * 0.05 * beatPulse + prayerEnergy * 0.03,
      0.76,
      0.92
    );
    roseWindow.glassMat.emissiveIntensity = roseEmissive;
    if (organIntensity > 0.01) {
      roseWindow.glassMat.emissive.copy(roseIceVioletSilver).lerp(organCurrentCol, organIntensity * 0.34);
    } else {
      roseWindow.glassMat.emissive.copy(roseIceVioletSilver).lerp(roseWarmSilver, dusk * 0.38);
    }

    const roseShaftCol = organIntensity > 0.01
      ? organCurrentCol.getHex()
      : prayerEnergy > 0.05
        ? 0xfcd88a
        : dusk > 0.4
          ? 0xb8b2ff
          : night > 0.5
            ? 0x8cb8ff
            : 0xa4c2ff;
    const roseShaftOp = THREE.MathUtils.clamp(
      0.132 + dusk * 0.014 + sun * 0.012 - night * 0.008 + lightning * 0.018 + organIntensity * 0.018 * beatPulse + prayerEnergy * 0.014,
      0.12,
      0.16
    );
    roseOrganShaft.setState(roseShaftCol, roseShaftOp, elapsed);
    roseGoldShaft.setState(0xf6e2b4, roseShaftOp * 0.42, elapsed);

    const envBeamMult = 0.78 + sun * 0.24 + dusk * 0.28 + night * 0.16 + lightning * 0.42;
    for (let i = 0; i < floorLightPools.length; i++) {
      const fp = floorLightPools[i];
      if (organIntensity > 0.01) {
        fp.mat.color.copy(fp.baseColor).lerp(organCurrentCol, organIntensity * 0.65);
        fp.mat.opacity = Math.min(0.16, (0.08 + organIntensity * 0.06) * beatPulse);
      } else {
        fp.mat.color.copy(fp.baseColor);
        if (dusk > 0.45 && fp.isRose) fp.mat.color.lerp(goldCol, 0.24);
        fp.mat.opacity = Math.min(0.14, (fp.isRose ? 0.085 : 0.07) * envBeamMult + prayerEnergy * 0.03);
      }
    }

    // 实时驱动大理石走道与三级圣坛石阶半透调制焦散投地光斑（上限 0.66，蓝紫冰青瑰丽且完整保留大理石砖缝清晰度！）
    const causticBoost = 1.0 + organIntensity * 0.16 * beatPulse + prayerEnergy * 0.12;
    for (let i = 0; i < stainedCaustics.length; i++) {
      const sc = stainedCaustics[i];
      if (typeof sc.handle.setOpacity === 'function') {
        sc.handle.setOpacity(Math.min(0.66, sc.baseOpacity * causticBoost));
      }
      sc.handle.update(elapsed, env);
    }

    // 4. 圣坛百烛祈愿阵 + 三盏吊灯 + 栏杆圣烛组 + 冰晶圣物箱动态呼吸
    if (state.prayerTimer > 0) {
      state.prayerTimer = Math.max(0, state.prayerTimer - clampDt);
    }
    if (state.pewEchoTimer > 0) {
      state.pewEchoTimer = Math.max(0, state.pewEchoTimer - clampDt);
    }

    const targetBoost = state.prayerTimer > 0
      ? 1.18
      : state.pewEchoTimer > 0
        ? 0.68 + 0.05 * Math.sin(elapsed * 3.2)
        : (0.48 + dusk * 0.06 + night * 0.16);
    state.chandelierBoost += (targetBoost - state.chandelierBoost) * (1 - Math.exp(-clampDt * 3.6));
    for (let i = 0; i < chandeliers.length; i++) {
      chandeliers[i].setBoost(state.chandelierBoost * (chandeliers[i]._boostScale || 1.0));
      chandeliers[i].update(elapsed);
    }

    for (let i = 0; i < candelabraFlames.length; i++) {
      candelabraFlames[i].scale.y = (0.88 + 0.22 * Math.sin(elapsed * 10.2 + i * 1.5)) * (1 + prayerEnergy * 0.42);
    }
    for (let i = 0; i < railCandleFlames.length; i++) {
      const rf = railCandleFlames[i];
      const baseSc = i % 3 === 0 ? 0.78 : 0.64;
      rf.fl.scale.y = baseSc * (0.90 + 0.18 * Math.sin(elapsed * 9.8 + rf.phase)) * (1 + prayerEnergy * 0.28);
    }

    const prayerElapsed = state.prayerDuration - state.prayerTimer;
    for (let i = 0; i < votiveCandles.length; i++) {
      const vc = votiveCandles[i];
      // 全阵默认保留温柔微光低燃态（0.34），告别干枯小木棍；祈愿触发时逐支炽燃至 1.28！
      let targetLit = vc.initiallyLit ? 0.72 : (state.allCandlesLit ? 0.76 : 0.34);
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
        const wSc = Math.min(1.22, 0.48 + vc.litAmount * 0.42);
        vc.flame.scale.set(wSc, vc.litAmount * flk, wSc);
        vc.hMat.opacity = Math.min(0.76, vc.litAmount * 0.42 * flk);
        const hs = 0.26 + vc.litAmount * 0.34 * flk;
        vc.halo.scale.set(hs, hs, 1);
      }
    }

    // 圣坛中央清透高光冰晶棱钻 + 内部鎏金八芒圣星/霜雪银百合圣徽动态律动（仅上方圣徽优雅悬浮，金属基座稳固贴死祭坛 y=1.728）
    const crestBoost = 1 + prayerEnergy * 0.58 + organIntensity * 0.24;
    crestGroup.position.y = 2.71 + Math.sin(elapsed * 2.1) * 0.05 + prayerEnergy * 0.12;
    starInner.rotation.z = elapsed * (0.45 + prayerEnergy * 2.0);
    starHalo.rotation.z = -elapsed * (0.22 + prayerEnergy * 1.0);
    starCoreGroup.rotation.y = elapsed * (0.48 + prayerEnergy * 1.5);
    starCoreGroup.rotation.z = Math.sin(elapsed * 0.65) * 0.16;
    crestCrystalMat.emissiveIntensity = Math.min(0.28, (0.12 + 0.04 * Math.sin(elapsed * 2.8)) * crestBoost);
    warmGoldCoreMat.emissiveIntensity = Math.min(0.95, (0.62 + 0.08 * Math.sin(elapsed * 3.4)) * crestBoost);
    crestGlowMat.opacity = Math.min(0.32, 0.14 + prayerEnergy * 0.14 + organIntensity * 0.06);
    const cgScale = 1.02 + prayerEnergy * 0.45 + Math.sin(elapsed * 2.6) * 0.06;
    crestGlow.scale.set(cgScale, cgScale, 1);
    altarLight.intensity = 0.90 + dusk * 0.30 + night * 0.50 + prayerEnergy * 1.75;

    // 实时同步希尔维亚双靴柔和接触阴影至主角鞋底正下方（y = 0.016，高出彩窗地板光影 0.003 达 +0.013m，renderOrder = 8 杜绝 Z-fighting！）
    const pFootX = typeof env.playerX === 'number' ? env.playerX : 0;
    const pFootZ = typeof env.playerZ === 'number' ? env.playerZ : 0.5;
    playerBootShadow.position.set(pFootX, 0.016, pFootZ - 0.01);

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

// 与 chapel.js 完全对齐的 3 扇完整钴蓝/冰晶尖拱彩窗（第 4 扇 x=+11.5 已封实为管风琴背龛，杜绝残窗透缝）与中央巨型玫瑰彩窗坐标
const LANCET_WINDOWS = [
  { x: -11.5, y: 5.05, w: 2.8, h: 7.4, theme: 'cobalt', az: 0.16 },
  { x: -5.8, y: 5.05, w: 2.8, h: 7.4, theme: 'frost', az: 0.14 },
  { x: 5.8, y: 5.05, w: 2.8, h: 7.4, theme: 'frost', az: 0.12 },
];

const ROSE_WINDOW = {
  x: 0.0,
  y: 6.95,
  radius: 2.74,
  holeRadius: 2.64,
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
        Math.abs((params.height || 0) - 11.05) < 0.2 &&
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

  // 深石窗洞内衬共享纯净雪瓷大理石 PBR 材质（仅由 tracker 托管，绝不触碰 built 材质，杜绝砖缝感）
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    bumpMap: marbleBump,
    bumpScale: 0.014,
    roughnessMap: marbleRough,
    roughness: 0.44,
    metalness: 0.06,
    side: THREE.DoubleSide,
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
    const wallHeight = 11.05;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    wallShape.lineTo(wallMinX, wallMinY + wallHeight);
    wallShape.closePath();

    const revealDepth = 0.82;
    const revealCenterZ = BACK_WALL_Z;
    const revealThick = 0.09;

    // 4 扇哥特尖拱彩窗开孔（与 chapel.js 尖拱 ShapeGeometry 精确同形，内缩藏于石窗框内沿零漏缝）
    for (let i = 0; i < LANCET_WINDOWS.length; i++) {
      const lw = LANCET_WINDOWS[i];
      const hw = lw.w * 0.5 - 0.08; // 1.32 (glass pane is 2.88 wide -> +0.12m embedded each side)
      const yBot = 1.42;
      const ySpring = 7.68;
      const yApex = 9.82;
      const rise = yApex - ySpring;

      const hole = new THREE.Path();
      hole.moveTo(lw.x - hw, yBot);
      hole.lineTo(lw.x - hw, ySpring);
      hole.quadraticCurveTo(lw.x - hw, ySpring + rise * 0.62, lw.x, yApex);
      hole.quadraticCurveTo(lw.x + hw, ySpring + rise * 0.62, lw.x + hw, ySpring);
      hole.lineTo(lw.x + hw, yBot);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚墙左右窗洞内壁、窗台内衬与顶部哥特尖拱内衬壳（无中央遮挡横杆，完整衬托 GPT 彩璃）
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

      // 顶部尖拱石洞内衬（沿 Z 轴拉伸双曲线尖拱壳体，贴合墙厚）
      const soffitShape = new THREE.Shape();
      const pad = 0.09;
      soffitShape.moveTo(-hw - pad, ySpring);
      soffitShape.quadraticCurveTo(-hw - pad, ySpring + (rise + pad) * 0.62, 0, yApex + pad * 1.08);
      soffitShape.quadraticCurveTo(hw + pad, ySpring + (rise + pad) * 0.62, hw + pad, ySpring);
      soffitShape.lineTo(hw, ySpring);
      soffitShape.quadraticCurveTo(hw, ySpring + rise * 0.62, 0, yApex);
      soffitShape.quadraticCurveTo(-hw, ySpring + rise * 0.62, -hw, ySpring);
      soffitShape.closePath();
      const soffitGeo = tracker.geo(new THREE.ExtrudeGeometry(soffitShape, {
        depth: revealDepth,
        bevelEnabled: false,
        curveSegments: 20,
      }));
      soffitGeo.translate(0, 0, -revealDepth * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(lw.x, 0, revealCenterZ);

      group.add(leftRev, rightRev, sillRev, soffit);
    }

    // 中央巨型玫瑰彩窗圆形开孔（内缩藏于深凹大理石外框后，无后置粗辐条遮挡 GPT 彩璃）
    const roseHole = new THREE.Path();
    roseHole.absarc(ROSE_WINDOW.x, ROSE_WINDOW.y, ROSE_WINDOW.holeRadius, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    const roseDrumGeo = tracker.geo(
      new THREE.CylinderGeometry(ROSE_WINDOW.holeRadius + 0.02, ROSE_WINDOW.holeRadius + 0.02, revealDepth, 40, 1, true)
    );
    roseDrumGeo.rotateX(Math.PI * 0.5);
    const roseDrum = new THREE.Mesh(roseDrumGeo, revealStoneMat);
    roseDrum.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, revealCenterZ);
    group.add(roseDrum);

    // 替换后墙正面网格（严格复用原材质，不放入 tracker.mat 避免误释放）
    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 24));
    remapWallUv(wallGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    const wallMesh = new THREE.Mesh(wallGeo, found.backWall.material);
    wallMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    wallMesh.receiveShadow = true;
    group.add(wallMesh);
  }

  // 1b. 彻底隐藏高墙水平石带 midStringcourse（消除左柱与左一彩窗拱顶间悬空白色碎块/短条，由高层拱肋承托檐口线）
  if (found.midStringcourse) {
    hideTemporarily(found.midStringcourse);
  }

  // 1c. 保持 chapel.js 彩绘玻璃与中央玫瑰窗 100% 饱满不透明，绝不覆写为半透以免背景弧幕错位玫瑰窗透底重影
  const translucentLancets = [];
  const roseGlassMat = null;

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
    createCelestialMistLayer({ zPos: -11.6, width: 48, height: 18, baseOpacity: 0.128, speed: 0.055, freqX: 4.5 }),
    createCelestialMistLayer({ zPos: -8.9, width: 42, height: 15, baseOpacity: 0.104, speed: -0.075, freqX: 6.2 }),
  ];

  // 高空圣洁冰蓝光晕精灵（位于玫瑰窗与 3 扇高窗外侧 z = -8.25，玫瑰正心径向光雾微降约 21%，令蓝紫宝石层次与左翼皇家蓝挂旗更饱满通透）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const celestialHalos = [];
  const haloSpecs = [
    { x: 0.0, y: 7.05, z: -8.25, sx: 11.5, sy: 10.2, op: 0.30, col: 0xc4c0ff, isRose: true },
    { x: -11.5, y: 5.5, z: -8.25, sx: 5.6, sy: 9.2, op: 0.145, col: 0xa5b4fc, isRose: false },
    { x: -5.8, y: 5.5, z: -8.25, sx: 6.4, sy: 9.8, op: 0.21, col: 0xb6d8ff, isRose: false },
    { x: 5.8, y: 5.5, z: -8.25, sx: 6.4, sy: 9.8, op: 0.21, col: 0xb6d8ff, isRose: false },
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
  // 4. R7 体积光尘：玫瑰窗与三扇家族礼拜堂高窗斜泻的蓝紫/冰银/柔金丁达尔圣尘柱 + 窗外远景星光微尘
  // ---------------------------------------------------------------------------
  const moteDensityScale = isSoftware ? 0.62 : 1.0;
  const moteGroups = [];

  // 4a. 蓝紫玫瑰彩窗斜泻入圣坛与中殿的圣洁蓝紫银金丁达尔光尘柱（R9 协同主光束收敛，保持白石柱与显供台清透立体）
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(92 * moteDensityScale),
    width: 4.8,
    height: 9.0,
    depth: 4.0,
    colors: [0xc4b5fd, 0xb6dcff, 0xffe8b0, 0xa5b4fc, 0xf8f6ff],
    size: 26,
    opacity: 0.50,
    speed: 0.25,
    seed: 107,
  });
  roseMotes.group.position.set(0.95, 3.85, -2.90);
  roseMotes.group.rotation.set(-0.58, 0, 0.20);
  group.add(roseMotes.group);
  moteGroups.push({ handle: roseMotes, baseOp: 0.50, kind: 'interior' });

  // 4b. 三扇维斯特利亚家族礼拜堂尖拱彩窗 35° 斜泻入堂的蓝紫/冰银/淡金体积光尘柱（R9 协同微收防泛白）
  for (let i = 0; i < LANCET_WINDOWS.length; i++) {
    const lw = LANCET_WINDOWS[i];
    const colors = lw.theme === 'frost'
      ? [0xbae6fd, 0xc7d2fe, 0xe8f4ff, 0xffedb8]
      : [0xa5b4fc, 0x93c5fd, 0xffebb0, 0xede9fe];
    const bm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(52 * moteDensityScale),
      width: 2.75,
      height: 7.8,
      depth: 3.1,
      colors,
      size: 22,
      opacity: 0.46,
      speed: 0.23,
      seed: 211 + i * 37,
    });
    bm.group.position.set(lw.x + 1.05, 3.65, -3.05);
    bm.group.rotation.set(-0.58, 0, 0.18);
    group.add(bm.group);
    moteGroups.push({ handle: bm, baseOp: 0.46, kind: 'interior' });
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

  const colHaloIce = new THREE.Color(0xb8d4ff);
  const colHaloDusk = new THREE.Color(0xdfd0ff);
  const colHaloNight = new THREE.Color(0x88b4ff);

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
  const normals = (worldTex && worldTex.normals) || {};
  const roughs = (worldTex && worldTex.roughness) || {};
  const rawCarvedMarble = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble() : null;
  const carvedMarbleMap = rawCarvedMarble && rawCarvedMarble.isTexture
    ? rawCarvedMarble
    : (rawCarvedMarble && rawCarvedMarble.map) || null;
  const marbleNorm =
    (rawCarvedMarble && rawCarvedMarble.userData && rawCarvedMarble.userData.normalMap) ||
    (rawCarvedMarble && rawCarvedMarble.normalMap) ||
    normals.marble ||
    null;
  const marbleRough =
    (rawCarvedMarble && rawCarvedMarble.userData && rawCarvedMarble.userData.roughnessMap) ||
    (rawCarvedMarble && rawCarvedMarble.roughnessMap) ||
    roughs.marble ||
    null;

  // =========================================================================
  // 共享 PBR 微浮雕材质库（建筑构件全面采用纯净雪瓷大理石微颗粒，严禁 ashlar 砖缝！）
  // =========================================================================
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde5f1,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.24, 0.24),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.54,
      metalness: 0.04,
      envMapIntensity: 0.60,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e1ee,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.22, 0.22),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.58,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe3f0,
      map: cloneRepeatMap(carvedMarbleMap, 8, 1),
      normalMap: cloneRepeatMap(marbleNorm, 8, 1),
      normalScale: new THREE.Vector2(0.22, 0.22),
      bumpMap: marbleNorm ? null : cloneRepeatMap(bumps.marble, 8, 1),
      bumpScale: 0.012,
      roughnessMap: cloneRepeatMap(marbleRough, 8, 1),
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.58,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe7f3,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.20, 0.20),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.010,
      roughnessMap: marbleRough,
      roughness: 0.52,
      metalness: 0.04,
      envMapIntensity: 0.60,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd7e1ef,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.24, 0.24),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.54,
      metalness: 0.04,
      envMapIntensity: 0.58,
    })),
    marbleRiserAo: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf4fc,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.18, 0.18),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.010,
      roughnessMap: marbleRough,
      roughness: 0.46,
      metalness: 0.05,
      vertexColors: typeof H.applyVerticalCavityAO === 'function',
    })),
    walnutRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6f462b,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.026,
      roughnessMap: roughs.walnut || null,
      roughness: 0.50,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52331e,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.022,
      roughnessMap: roughs.walnut || null,
      roughness: 0.54,
      metalness: 0.07,
    })),
    royalCeramic: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      roughness: 0.22,
      metalness: 0.14,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2c47a,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.30, 0.30),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.18,
      roughness: 0.34,
      metalness: 0.84,
      envMapIntensity: 1.40,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0a652,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.34, 0.34),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.18,
      roughness: 0.36,
      metalness: 0.82,
      envMapIntensity: 1.38,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9c763e,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.16,
      roughness: 0.42,
      metalness: 0.80,
      envMapIntensity: 1.32,
    })),
    iceSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0eeff,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x22324a),
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.84,
      envMapIntensity: 1.38,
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

  function addContactShadow(x, z, w, d, opacity = 0.34, { shape = 'oval', y = 0.004, rotY = 0, color = 0x1e2436, name = '' } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    if (name) decal.name = name;
    decal.position.set(x, y, z);
    decal.renderOrder = 3;
    if (decal.material) {
      decal.material.depthWrite = false;
      decal.material.depthTest = true;
    }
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

  // 将 H.createExtrudedGothicArch 内部石料无缝换装为纯净雪瓷大理石（消除默认 ashlar 砖缝）
  function applyPureMarbleToArch(archGroup, stoneMat) {
    if (!archGroup) return archGroup;
    archGroup.traverse((obj) => {
      if (obj && obj.isMesh && obj.material && (obj.material.metalness || 0) < 0.5) {
        obj.material = stoneMat;
      }
    });
    return archGroup;
  }

  // 构建前景纯上部哥特尖拱拱券（严格从 y = 6.55 簇柱冠板起拱，绝不向下伸出冗余方柱与 chapel.js 簇柱互穿！）
  function createUpperGothicArchSpan(spanWidth, {
    springY = 6.55,
    topY = 10.02,
    innerApexY = 9.55,
    jambPad = 0.44,
    depth = 0.46,
  } = {}) {
    const ag = new THREE.Group();
    const outerHW = spanWidth * 0.5;
    const innerHW = Math.max(0.55, outerHW - jambPad);
    const rise = Math.max(0.5, innerApexY - springY);

    const sh = new THREE.Shape();
    sh.moveTo(-outerHW, topY);
    sh.lineTo(outerHW, topY);
    sh.lineTo(outerHW, springY);
    sh.lineTo(innerHW, springY);
    sh.quadraticCurveTo(innerHW, springY + rise * 0.62, 0, innerApexY);
    sh.quadraticCurveTo(-innerHW, springY + rise * 0.62, -innerHW, springY);
    sh.lineTo(-outerHW, springY);
    sh.closePath();

    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.042,
      bevelSize: 0.036,
      bevelSegments: 5,
      curveSegments: 64,
    }));
    geo.translate(0, 0, -depth * 0.5);
    const archMesh = new THREE.Mesh(geo, mats.marbleRelief);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    ag.add(archMesh);

    // 尖拱内缘香槟金细压线（64 段平滑曲线）与拱心冰银拱顶石
    [-1, 1].forEach((sign) => {
      const trimCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sign * innerHW, springY, depth * 0.5 + 0.02),
        new THREE.Vector3(sign * innerHW, springY + rise * 0.62, depth * 0.5 + 0.02),
        new THREE.Vector3(0, innerApexY, depth * 0.5 + 0.02)
      );
      const backTrimCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sign * innerHW, springY, -depth * 0.5 - 0.02),
        new THREE.Vector3(sign * innerHW, springY + rise * 0.62, -depth * 0.5 - 0.02),
        new THREE.Vector3(0, innerApexY, -depth * 0.5 - 0.02)
      );
      ag.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(trimCurve, 64, 0.026, 12, false)), mats.champagneGold),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(backTrimCurve, 64, 0.026, 12, false)), mats.champagneGold)
      );
    });

    const keystone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), mats.champagneGold);
    keystone.scale.set(0.85, 1.35, 0.65);
    keystone.position.set(0, innerApexY + 0.14, depth * 0.5 + 0.03);
    ag.add(keystone);
    return ag;
  }

  // 三跨前景纯上部哥特尖拱廊：严格从 y = 6.86 簇柱八角冠板顶面起拱，精准跨接 4 根前排实心簇柱（-14.6, -9.85, +9.85, +14.6）
  // 零悬空垂帘、零刺穿柱头、宽阔中央大跨完整释放右侧巨型黄铜管风琴与全殿视野！
  const frontUpperSpans = [
    { x: -12.225, spanWidth: 4.75, innerApexY: 9.55, jambPad: 0.40, depth: 0.44 },
    { x: 0.0, spanWidth: 19.70, innerApexY: 10.25, jambPad: 0.56, depth: 0.48 },
    { x: 12.225, spanWidth: 4.75, innerApexY: 9.55, jambPad: 0.40, depth: 0.44 },
  ];

  for (let i = 0; i < frontUpperSpans.length; i++) {
    const sp = frontUpperSpans[i];
    const archSpan = createUpperGothicArchSpan(sp.spanWidth, {
      springY: 6.86,
      topY: 10.48,
      innerApexY: sp.innerApexY,
      jambPad: sp.jambPad,
      depth: sp.depth,
    });
    archSpan.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(archSpan);
  }

  // 前景连续拱肩檐口横梁（y = 10.42..11.02，严丝合缝衔入拱顶肋拱下方，绝不穿出穹顶天棚或柱头）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(30.8, 0.46, 0.62)), mats.ashlarFrieze);
  fgFrieze.position.set(0, 10.68, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.0, 0.075, 0.68)), mats.champagneGold);
  fgGoldLine.position.set(0, 10.44, frontArchZ);
  const fgTopCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.2, 0.16, 0.76)), mats.ashlarTrim);
  fgTopCornice.position.set(0, 10.96, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgTopCornice);

  // 已彻底清除旧版悬空横杆垂帘、高位悬空旗与悬空棱镜挂坠（零反重力、零视野遮挡）
  const fgPendants = [];

  // =========================================================================
  // 2. R3 中景礼拜堂立面解积木化（斜角哥特拱框 + PBR 浮雕束柱/阶梯/护墙/管风琴阁）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'chapel_near_midground_facade';
  group.add(midGroup);

  // 2a. 三扇后墙完整哥特尖拱彩窗增设纯净大理石外尖拱框（第 4 扇 x=+11.5 已封实为管风琴胡桃木雪瓷壁龛，不再套窗框！）
  [-11.5, -5.8, 5.8].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.66,
      height: 8.78,
      frameWidth: 0.24,
      depth: 0.26,
      springRatio: 0.72,
      color: 0xf2f7fe,
      accentColor: 0xe6c776,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    applyPureMarbleToArch(winArch, mats.marbleRelief);
    winArch.position.set(wx, 1.38, -5.94);
    midGroup.add(winArch);

    // 雕花雪瓷窗台滴水线与鎏金托条（进深拓宽至 0.74m、前移至 z=-5.74 -> Z[-6.11,-5.37]，稳稳承托前移后的窗台矮白瓷金边百合花盆且彻底避开窗框！）
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.48, 0.14, 0.74)), mats.marblePlinth);
    sill.name = `chapel_window_sill_${wx < 0 ? 'L' : 'R'}_${Math.abs(Math.round(wx))}`;
    sill.position.set(wx, 1.32, -5.74);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.56, 0.042, 0.78)), mats.champagneGold);
    sillGold.position.set(wx, 1.24, -5.72);
    midGroup.add(sill, sillGold);
  });

  // 2b. 中央圣坛由 chapel.js 深凹玫瑰窗外石框与雪瓷盲拱完整呈现

  // 2c. 后墙东西两端盲拱间改建为深冷灰蓝浮雕壁龛 + 深胡桃木哥特镶板（基底色 <= 0x465874，彻底消除惨白盲窗空洞！）
  const blindArchStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x445672,
    map: carvedMarbleMap,
    normalMap: marbleNorm,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.64,
    metalness: 0.06,
  }));
  const blindRecessMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2e3d56,
    bumpMap: bumps.walnut || null,
    bumpScale: 0.022,
    roughnessMap: roughs.walnut || null,
    roughness: 0.72,
    metalness: 0.06,
  }));
  const blindNicheWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3e2618,
    bumpMap: bumps.walnut || null,
    bumpScale: 0.024,
    roughnessMap: roughs.walnut || null,
    roughness: 0.66,
    metalness: 0.06,
  }));
  const blindRecessShape = new THREE.Shape();
  const brHW = 0.80;
  const brH = 6.65;
  const brSpring = brH * 0.68;
  blindRecessShape.moveTo(-brHW, 0);
  blindRecessShape.lineTo(-brHW, brSpring);
  blindRecessShape.quadraticCurveTo(-brHW, brSpring + (brH - brSpring) * 0.62, 0, brH);
  blindRecessShape.quadraticCurveTo(brHW, brSpring + (brH - brSpring) * 0.62, brHW, brSpring);
  blindRecessShape.lineTo(brHW, 0);
  blindRecessShape.closePath();
  const blindRecessGeo = tracker.geo(new THREE.ShapeGeometry(blindRecessShape, 18));
  const blindStileGeo = tracker.geo(new THREE.BoxGeometry(0.075, 4.35, 0.065));
  const blindRailGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.075, 0.065));
  const blindMedallionGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.024, 8, 20));
  [-16.05, 16.05].forEach((bx) => {
    const blindArch = H.createExtrudedGothicArch(tracker, {
      width: 1.66,
      height: 6.75,
      frameWidth: 0.18,
      depth: 0.14,
      springRatio: 0.68,
      color: 0x445672,
      accentColor: 0x9b7a3c,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    applyPureMarbleToArch(blindArch, blindArchStoneMat);
    blindArch.position.set(bx, 1.38, -6.22);
    const recessPane = new THREE.Mesh(blindRecessGeo, blindRecessMat);
    recessPane.position.set(bx, 1.38, -6.30);
    // 镶板内深胡桃木哥特竖梃、横档与古铜玫瑰花结浮雕
    [-0.38, 0.38].forEach((sx) => {
      const stile = new THREE.Mesh(blindStileGeo, blindNicheWalnutMat);
      stile.position.set(bx + sx, 3.62, -6.265);
      midGroup.add(stile);
    });
    const midRail = new THREE.Mesh(blindRailGeo, blindNicheWalnutMat);
    midRail.position.set(bx, 3.62, -6.26);
    const topRail = new THREE.Mesh(blindRailGeo, blindNicheWalnutMat);
    topRail.position.set(bx, 5.78, -6.26);
    const medallion = new THREE.Mesh(blindMedallionGeo, mats.antiqueBronze);
    medallion.position.set(bx, 6.72, -6.25);
    midGroup.add(blindArch, recessPane, midRail, topRail, medallion);
  });

  // 2d. 已 100% 清除左上/高墙悬空白色狗牙小方块齿饰（dentilInst），彻底消除左柱与左一彩窗拱顶间悬浮碎块！

  // 2e. 全部 10 根哥特实心簇柱（6 后 + 4 前，精确同步接触阴影坐标）
  const allPierCoords = [
    [-14.6, -5.55], [-8.65, -5.55], [-3.25, -5.55], [3.25, -5.55], [8.65, -5.55], [14.6, -5.55],
    [-14.6, 4.55], [-9.85, 4.55], [9.85, 4.55], [14.6, 4.55],
  ];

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

  // 2g. 三级雪瓷祭坛石阶 PBR 大理石镶边、皇家蓝陶瓷嵌带与香槟金转角压条（精确同步 chapel.js 阶宽 7.0 / 6.2 / 4.6）
  const altarStepGroup = new THREE.Group();
  altarStepGroup.position.set(0, 0, -4.25);
  const tierDefs = [
    { w: 7.0, d: 3.1, yTop: 0.22, z: 0.35 },
    { w: 6.2, d: 2.55, yTop: 0.44, z: 0.12 },
    { w: 4.6, d: 2.0, yTop: 0.66, z: -0.10 },
  ];
  for (let i = 0; i < tierDefs.length; i++) {
    const td = tierDefs[i];
    const frontZ = td.z + td.d * 0.5 + 0.014;
    // 抛光雪瓷斜角踏沿（含石阶踢面接缝顶点 AO）与皇家蓝饰带
    const riserGeo = tracker.geo(new THREE.BoxGeometry(td.w + 0.06, 0.17, 0.032, 4, 2, 1));
    if (typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(riserGeo, {
        shadowColor: 0x506690,
        bottomBand: 0.42,
        bottomStrength: 0.26,
        topBand: 0.18,
        topStrength: 0.12,
        downwardStrength: 0.20,
        maxDarken: 0.32,
      });
    }
    const riserMarble = new THREE.Mesh(riserGeo, mats.marbleRiserAo);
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

  // 2h. 黄铜管风琴胡桃木阁哥特完整金框浮雕与花结（精确同步 chapel.js 管风琴位姿 11.36, 0, -3.14 / rotY -0.22 / scale 0.76, 0.74, 0.78！）
  const organReliefGroup = new THREE.Group();
  organReliefGroup.position.set(11.36, 0, -3.14);
  organReliefGroup.rotation.y = -0.22;
  organReliefGroup.scale.set(0.76, 0.74, 0.78);
  const organPanelGeo = tracker.geo(new THREE.BoxGeometry(0.92, 1.88, 0.052));
  const organRosetteGeo = tracker.geo(new THREE.TorusGeometry(0.15, 0.022, 8, 20));
  const organPanelTrimVGeo = tracker.geo(new THREE.BoxGeometry(0.032, 1.38, 0.030));
  const organPanelTrimBGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.032, 0.030));
  [-1.88, 1.88].forEach((ox) => {
    const pan = new THREE.Mesh(organPanelGeo, mats.walnutRelief);
    pan.position.set(ox, 1.68, 0.842);
    // 完整闭合无断裂哥特尖拱金线框（精准落在 ox = ±1.88，完全错开 ±1.25 / ±2.48 雕花木牛腿！）
    const leftTrim = new THREE.Mesh(organPanelTrimVGeo, mats.champagneGold);
    leftTrim.position.set(ox - 0.36, 1.54, 0.875);
    const rightTrim = new THREE.Mesh(organPanelTrimVGeo, mats.champagneGold);
    rightTrim.position.set(ox + 0.36, 1.54, 0.875);
    const botTrim = new THREE.Mesh(organPanelTrimBGeo, mats.champagneGold);
    botTrim.position.set(ox, 0.86, 0.875);
    [-1, 1].forEach((s) => {
      const archCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ox + s * 0.36, 2.22, 0.875),
        new THREE.Vector3(ox + s * 0.35, 2.46, 0.875),
        new THREE.Vector3(ox, 2.56, 0.875)
      );
      organReliefGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 16, 0.018, 8, false)), mats.champagneGold));
    });
    const ros = new THREE.Mesh(organRosetteGeo, mats.gildedBrass);
    ros.position.set(ox, 1.72, 0.882);
    const rosCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), mats.champagneGold);
    rosCore.scale.set(1, 1, 0.45);
    rosCore.position.set(ox, 1.72, 0.888);
    organReliefGroup.add(pan, leftTrim, rightTrim, botTrim, ros, rosCore);
  });
  midGroup.add(organReliefGroup);

  // 2i. 可逆升级原场景高挂石柱垂旗（严格排除两幅圣画画布 chapel_easel_painting_canvas 并要求 y > 4.2 && z < -4.5 仅命中高柱旗！）
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpP = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      if (obj.userData?.isSacredEaselCanvas || obj.name === 'chapel_easel_painting_canvas') return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpP);
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 1.05) < 0.35 &&
        Math.abs((p.height || 0) - 2.30) < 0.80 &&
        tmpP.y > 4.2 &&
        tmpP.z < -4.5 &&
        tmpP.z > -5.2
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // 支架挑臂延展至 0.26m、旗面移至 z=-4.77，距下方 y=4.205 簇柱环箍金珠（z=-4.923）保持 >=0.12m 充裕空气净距，任何摆幅绝不穿旗！
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.28, 0.045));
  const bracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 8));
  bracketArmGeo.rotateX(Math.PI * 0.5);
  const bracketBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.15, 0.01),
    new THREE.Vector3(0, -0.075, 0.14),
    new THREE.Vector3(0, 0.01, 0.262),
  ]);
  const bracketBraceGeo = tracker.geo(new THREE.TubeGeometry(bracketBraceCurve, 12, 0.012, 6, false));
  const bannerWidth = 0.88;
  const compactRodLen = bannerWidth + 0.14;
  const compactRodGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, compactRodLen, 12));
  compactRodGeo.rotateZ(Math.PI * 0.5);
  const compactFinialGeo = tracker.geo(new THREE.SphereGeometry(0.030, 10, 8));
  const compactRingGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 12));
  compactRingGeo.rotateY(Math.PI * 0.5);

  [-8.65, 8.65].forEach((bx, idx) => {
    const mount = new THREE.Group();
    mount.position.set(bx, 5.66, -5.04);
    const plate = new THREE.Mesh(bracketPlateGeo, mats.antiqueBronze);
    plate.position.set(0, -0.08, 0);
    const arm = new THREE.Mesh(bracketArmGeo, mats.gildedBrass);
    arm.position.set(0, 0.01, 0.13);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.champagneGold);
    mount.add(plate, arm, brace);

    // 紧凑锻金横杆（位于 mount z=+0.26 -> 世界 z=-4.78，完全脱离柱环金珠与底座！）
    const rod = new THREE.Mesh(compactRodGeo, mats.champagneGold);
    rod.position.set(0, 0.018, 0.26);
    mount.add(rod);
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(compactFinialGeo, mats.champagneGold);
      fin.scale.set(1.15, 0.88, 0.88);
      fin.position.set(side * (compactRodLen * 0.5 + 0.015), 0.018, 0.26);
      mount.add(fin);
    });
    for (let r = 0; r < 5; r++) {
      const rx = ((r + 0.5) / 5 - 0.5) * bannerWidth * 0.90;
      const ring = new THREE.Mesh(compactRingGeo, mats.gildedBrass);
      ring.position.set(rx, 0.010, 0.26);
      mount.add(ring);
    }
    midGroup.add(mount);

    const banner = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: 'banner_vesteria_chapel',
          width: bannerWidth,
          height: 1.92,
          hemStyle: 'straight',
          pleats: 4,
          foldDepth: 0.020,
          withRod: false,
          withFringe: false,
          withBrackets: false,
          goldColor: 0xdcb866,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bannerWidth,
          height: 1.92,
          primaryColor: '#1658eb',
          accentColor: '#e2f0ff',
          emblem: 'crystal',
          pleats: 4,
          foldDepth: 0.022,
          swallowtail: false,
          tieBack: false,
          fringe: false,
          withRod: false,
          anchor: 'top',
        });
    if (banner && banner.clothMat && banner.artTex) {
      banner.clothMat.emissiveMap = banner.artTex;
      banner.clothMat.emissive = new THREE.Color(0xdbeafe);
      banner.clothMat.emissiveIntensity = 0.26;
      banner.clothMat.needsUpdate = true;
    }
    banner.name = idx === 0 ? 'chapel_outer_banner_L' : 'chapel_outer_banner_R';
    banner.position.set(bx, 5.65, -4.77);
    midGroup.add(banner);
    registerFabric(banner, idx * 1.35 + 0.4, 0.16);
  });

  // =========================================================================
  // 3. R4 大理石中殿镜面微光反射、圣道毯压毯金铜五金与全场景接触阴影扎根
  // =========================================================================
  const mirrorHandles = [];
  // 3a. 克制高雅的雪瓷镜面微光倒影（西圣水盆畔微澜 + 东花园门廊露水微光；中央干燥猩红地毯已移除水渍，保留 rosePool 彩窗焦散与靴底接触阴影）
  const mirrorSpecs = [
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
      y: 0.0032,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    mirrorHandles.push(m);
  }

  // 3b. 已彻底清除旧版穿模横竖圆柱红毯铜棍（由 chapel.js 紧贴红毯扁平镶金边条负责收边，严禁金棍横穿双脚与家具）

  // 3c. 全场景接触阴影扎根（R9 统一压至 y = 0.004~0.0045，严格居彩光 0.003 之上、双靴影 0.016 之下，冷紫灰 #1e2436 柔滑羽化！）
  // 全部 10 根前后实心哥特簇柱接触阴影
  for (let i = 0; i < allPierCoords.length; i++) {
    const [px, pz] = allPierCoords[i];
    addContactShadow(px, pz, 2.08, 2.08, 0.36, { shape: 'oval', y: 0.004 });
  }
  // 前景左右两段白色低矮雕花石栏（精确跨接 ±9.85..±14.6，冷紫灰 #1e2436，opacity 0.30，y = 0.004）
  [-12.225, 12.225].forEach((fx, fi) => {
    addContactShadow(fx, 4.35, 4.65, 0.78, 0.30, {
      shape: 'rect',
      y: 0.004,
      color: 0x1e2436,
      name: fi === 0 ? 'chapel_fg_rail_ao_L' : 'chapel_fg_rail_ao_R',
    });
  });

  // 4 排核桃木祈祷长椅主体落影 + 两端三叶端板底脚与跪垫支脚贴地 Contact AO
  [
    { x: -5.55, z: -3.55, len: 3.6 },
    { x: -5.55, z: -2.42, len: 3.6 },
    { x: 5.45, z: -3.55, len: 3.4 },
    { x: 5.45, z: -2.42, len: 3.4 },
  ].forEach((pew) => {
    addContactShadow(pew.x, pew.z - 0.06, pew.len + 0.55, 1.32, 0.34, { shape: 'rect', y: 0.004 });
    const endOff = pew.len * 0.5 - 0.04;
    addContactShadow(pew.x - endOff, pew.z + 0.02, 0.42, 0.90, 0.32, { shape: 'rect', y: 0.0044 });
    addContactShadow(pew.x + endOff, pew.z + 0.02, 0.42, 0.90, 0.32, { shape: 'rect', y: 0.0044 });
    [-pew.len * 0.36, 0, pew.len * 0.36].forEach((kx) => {
      addContactShadow(pew.x + kx, pew.z - 0.36, 0.28, 0.32, 0.28, { shape: 'oval', y: 0.0044 });
    });
  });

  // 圣坛两翼实墙柱旁双圣画架落地三脚接触阴影（精确同步 -8.35 / +8.15, -3.68 精修比例）
  [-8.35, 8.15].forEach((ex) => {
    addContactShadow(ex, -3.86, 1.24, 0.96, 0.34, { shape: 'oval', y: 0.0042 });
  });

  // 水晶祭坛三级基座、祭坛主台、左右多叉烛台（±2.68, -4.59）与百烛祈愿架（±1.10, -3.10）
  addContactShadow(0, -3.90, 7.65, 3.65, 0.36, { shape: 'rect', y: 0.004 });
  addContactShadow(0, -4.47, 3.92, 1.72, 0.34, { shape: 'rect', y: 0.664 });
  [-2.68, 2.68].forEach((cx) => {
    addContactShadow(cx, -4.59, 0.60, 0.60, 0.30, { shape: 'oval', y: 0.664 });
    addContactShadow(cx, -4.59, 0.74, 0.74, 0.30, { shape: 'oval', y: 0.444 });
  });
  [-1.10, 1.10].forEach((vx) => {
    addContactShadow(vx, -3.10, 1.46, 0.38, 0.30, { shape: 'rect', y: 0.444, rotY: 0 });
  });

  // 巨型黄铜管风琴底座与车削腿琴凳（精确同步 11.36, -3.14 / rotY -0.22 / scale 0.76, 0.74, 0.78）
  addContactShadow(11.36, -3.14, 4.76, 2.38, 0.38, { shape: 'rect', y: 0.004, rotY: -0.22 });
  addContactShadow(10.99, -1.60, 1.48, 0.70, 0.36, { shape: 'rect', y: 0.004, rotY: -0.22 });

  // 东西双侧哥特门廊柱脚（西门圣水盆底座 Contact AO 由 props.js westFont 统一提供 y=0.004 / #1e2436 / 0.30，避免重复叠脏）
  [-16.95, 16.95].forEach((dx) => {
    [-1.15, 1.95].forEach((dz) => {
      addContactShadow(dx, dz, 1.28, 0.96, 0.34, { shape: 'rect', y: 0.004 });
    });
  });

  // 主长毯两侧与后墙护墙板踢脚线柔和咬地影带
  for (let i = 0; i < 6; i++) {
    const sx = -13.0 + i * 5.2;
    addContactShadow(sx, -0.84, 5.6, 0.36, 0.24, { shape: 'rect', y: 0.0038 });
    addContactShadow(sx, 1.64, 5.6, 0.36, 0.24, { shape: 'rect', y: 0.0038 });
    addContactShadow(sx, -6.12, 5.8, 0.42, 0.26, { shape: 'rect', y: 0.0038 });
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
  const normals = (worldTex && worldTex.normals) || {};
  const roughs = (worldTex && worldTex.roughness) || {};

  // =========================================================================
  // 纯净青花雪瓷冰纹贴图（洁白瓷釉 + 极细皇家蓝几何纹带 + 香槟金丝细线，彻底杜绝糊斑鬼脸！）
  // =========================================================================
  function makeSacredPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0.0, '#ffffff');
    bg.addColorStop(0.45, '#f6faff');
    bg.addColorStop(0.85, '#ebf3fd');
    bg.addColorStop(1.0, '#e1ecfb');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 512);

    // 极细冰瓷暗纹（极淡雅冰裂/竖向瓷棱，绝不产生任何深色糊团）
    g.strokeStyle = 'rgba(147, 197, 253, 0.22)';
    g.lineWidth = 1.4;
    for (let x = 16; x < 512; x += 32) {
      g.beginPath();
      g.moveTo(x, 64);
      g.lineTo(x, 448);
      g.stroke();
    }

    // 顶部与底部精细皇家蓝青花边带 + 香槟金双细线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 26, 512, 10);
    g.fillRect(0, 466, 512, 10);
    g.fillStyle = '#2563eb';
    g.fillRect(0, 42, 512, 3);
    g.fillRect(0, 456, 512, 3);
    g.fillStyle = '#e5c16b';
    g.fillRect(0, 18, 512, 4);
    g.fillRect(0, 480, 512, 4);

    // 优雅青花莲瓣细描边（清透镂空线描，无任何实心黑蓝圆斑）
    g.strokeStyle = 'rgba(22, 88, 235, 0.62)';
    g.lineWidth = 2.0;
    const petals = 16;
    const pw = 512 / petals;
    for (let i = 0; i < petals; i++) {
      const cx = (i + 0.5) * pw;
      // 底部莲瓣细描拱
      g.beginPath();
      g.moveTo(cx - pw * 0.45, 450);
      g.quadraticCurveTo(cx - pw * 0.42, 392, cx, 368);
      g.quadraticCurveTo(cx + pw * 0.42, 392, cx + pw * 0.45, 450);
      g.stroke();
      // 顶部垂缨细描拱
      g.beginPath();
      g.moveTo(cx - pw * 0.44, 48);
      g.quadraticCurveTo(cx, 88, cx + pw * 0.44, 48);
      g.stroke();
      // 细金菱点点缀
      g.fillStyle = '#e5c16b';
      g.beginPath();
      g.moveTo(cx, 102);
      g.lineTo(cx + 4, 110);
      g.lineTo(cx, 118);
      g.lineTo(cx - 4, 110);
      g.closePath();
      g.fill();
    }

    // 腰部极细冰蓝金丝双环纹
    g.strokeStyle = 'rgba(22, 88, 235, 0.36)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(0, 244);
    g.lineTo(512, 244);
    g.moveTo(0, 268);
    g.lineTo(512, 268);
    g.stroke();
    g.strokeStyle = 'rgba(229, 193, 107, 0.78)';
    g.lineWidth = 2.0;
    g.beginPath();
    g.moveTo(0, 256);
    g.lineTo(512, 256);
    g.stroke();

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
      color: 0xe6effa,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x25354c),
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.86,
      envMapIntensity: 1.38,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4c06c,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.30, 0.30),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.20,
      roughness: 0.32,
      metalness: 0.84,
      envMapIntensity: 1.42,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc69a4a,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.17,
      roughness: 0.38,
      metalness: 0.82,
      envMapIntensity: 1.36,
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
      color: 0x7c4f30,
      map: darkWoodMap || null,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.020,
      roughnessMap: roughs.walnut || null,
      roughness: 0.44,
      metalness: 0.05,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3820,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.018,
      roughness: 0.46,
      metalness: 0.06,
    })),
    velvetRoyalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      bumpMap: bumps.tapestry || null,
      bumpScale: 0.014,
      roughnessMap: roughs.tapestry || null,
      roughness: 0.78,
      metalness: 0.05,
    })),
    royalEnamel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 1.0,
    })),
    beeswax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdf5e0,
      roughness: 0.54,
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
    whiteLily: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xf0f7ff),
      emissiveIntensity: 0.16,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.35,
      side: THREE.DoubleSide,
    })),
    iceLotus: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.20,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.85,
      side: THREE.DoubleSide,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5d8b78,
      emissive: new THREE.Color(0x16382c),
      emissiveIntensity: 0.08,
      roughness: 0.42,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })),
    stemGreen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b7762,
      roughness: 0.56,
      metalness: 0.04,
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

  // 车制纯净雪瓷冰纹花瓮 + 多层立体 3D 白色圣百合花束（彻底删除锯齿纸片假花与纸板水晶刺！）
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
  ], 26));

  // 3D 弯曲圣百合花瓣几何体（微弧向外舒卷，带中脉立体曲率）
  function buildCurvedPetalGeo(len, halfW, curlOut, cupDepth) {
    const segU = 4, segV = 8;
    const geo = new THREE.PlaneGeometry(1, 1, segU, segV);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) * 2.0; // -1..1 across width
      const v = pos.getY(i) + 0.5; // 0 (base) .. 1 (tip)
      const widthEnv = Math.sin(Math.pow(v, 0.72) * Math.PI);
      const x = u * halfW * widthEnv;
      const y = v * len;
      const recurveZ = Math.pow(v, 1.85) * curlOut - (1.0 - u * u) * cupDepth * widthEnv;
      pos.setXYZ(i, x, y, recurveZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const lilyPetalOuterGeo = buildCurvedPetalGeo(0.165, 0.046, 0.092, 0.016);
  const lilyPetalInnerGeo = buildCurvedPetalGeo(0.152, 0.040, 0.070, 0.014);
  const lilyBudGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.020, 0.03),
    new THREE.Vector2(0.032, 0.075),
    new THREE.Vector2(0.022, 0.125),
    new THREE.Vector2(0.002, 0.16),
  ], 10));
  const lanceLeafGeo = buildCurvedPetalGeo(0.32, 0.044, 0.13, 0.012);
  const stamenFilamentGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.004, 0.105, 5));
  const stamenAntherGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 6, 6));
  const lotusPetalGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));

  function createWhiteMadonnaLily(scale = 1.0) {
    const fl = new THREE.Group();
    // 外层 3 片 + 内层 3 片舒卷洁白圣百合 3D 立体花瓣
    for (let i = 0; i < 6; i++) {
      const isOuter = i < 3;
      const a = ((i % 3) / 3) * Math.PI * 2 + (isOuter ? 0 : Math.PI / 3);
      const pHolder = new THREE.Group();
      pHolder.rotation.y = a;
      const petal = new THREE.Mesh(isOuter ? lilyPetalOuterGeo : lilyPetalInnerGeo, isOuter ? mats.whiteLily : mats.iceLotus);
      petal.rotation.x = isOuter ? 0.56 : 0.42;
      pHolder.add(petal);
      fl.add(pHolder);
    }
    // 6 枚鎏金花药雄蕊
    for (let s = 0; s < 6; s++) {
      const sa = (s / 6) * Math.PI * 2 + 0.25;
      const sg = new THREE.Group();
      sg.rotation.y = sa;
      sg.rotation.x = 0.22;
      const fil = new THREE.Mesh(stamenFilamentGeo, mats.stemGreen);
      fil.position.y = 0.052;
      const ant = new THREE.Mesh(stamenAntherGeo, mats.gold);
      ant.scale.set(0.75, 1.5, 0.75);
      ant.position.y = 0.108;
      sg.add(fil, ant);
      fl.add(sg);
    }
    if (scale !== 1.0) fl.scale.setScalar(scale);
    return fl;
  }

  function createSacredLilyUrn({ scale = 1.0, seed = 13, withShadow = true } = {}) {
    const ug = new THREE.Group();
    const body = new THREE.Mesh(urnGeo, mats.porcelain);
    body.castShadow = true;
    body.receiveShadow = true;
    ug.add(body);

    const lip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.012, 8, 24)), mats.gold);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.y = 0.828;
    const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.010, 8, 22)), mats.royalEnamel);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = 0.748;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.176, 0.012, 8, 24)), mats.gold);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.028;
    ug.add(lip, neckRing, footRing);

    // 多层纯 3D 雕塑白色圣百合花束（弯曲花茎 + 舒展 3D 剑叶 + 8 朵 6 瓣舒卷圣百合 + 3 枚花苞）
    const crown = new THREE.Group();
    crown.position.y = 0.78;

    // 10 片舒展垂弧 3D 翠银百合长叶
    for (let f = 0; f < 10; f++) {
      const a = (f / 10) * Math.PI * 2 + seed * 0.17;
      const tier = f % 2;
      const holder = new THREE.Group();
      holder.rotation.y = a;
      const leaf = new THREE.Mesh(lanceLeafGeo, mats.silverLeaf);
      leaf.position.set(0, 0.02 + tier * 0.06, 0.07);
      leaf.rotation.x = 0.72 + tier * 0.24;
      leaf.scale.setScalar(0.95 + tier * 0.18);
      holder.add(leaf);
      crown.add(holder);
    }

    // 8 朵高低错落的纯 3D 盛放圣百合（含弯曲立体花茎）
    const lilySpots = [
      { x: 0.0, y: 0.52, z: 0.0, rx: 0.08, rz: 0.0, s: 1.08 },
      { x: -0.17, y: 0.39, z: 0.13, rx: 0.54, rz: 0.42, s: 0.96 },
      { x: 0.18, y: 0.41, z: 0.12, rx: 0.50, rz: -0.46, s: 0.98 },
      { x: -0.16, y: 0.35, z: -0.16, rx: -0.52, rz: 0.38, s: 0.92 },
      { x: 0.16, y: 0.36, z: -0.15, rx: -0.48, rz: -0.40, s: 0.94 },
      { x: 0.0, y: 0.28, z: 0.23, rx: 0.72, rz: 0.0, s: 0.90 },
      { x: -0.24, y: 0.26, z: -0.02, rx: 0.15, rz: 0.72, s: 0.88 },
      { x: 0.24, y: 0.27, z: -0.02, rx: 0.15, rz: -0.70, s: 0.88 },
    ];
    for (let i = 0; i < lilySpots.length; i++) {
      const sp = lilySpots[i];
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sp.x * 0.18, -0.04, sp.z * 0.18),
        new THREE.Vector3(sp.x * 0.62, sp.y * 0.55, sp.z * 0.62),
        new THREE.Vector3(sp.x, sp.y, sp.z),
      ]);
      crown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0085, 5, false)), mats.stemGreen));
      const bloom = createWhiteMadonnaLily(sp.s);
      bloom.position.set(sp.x, sp.y, sp.z);
      bloom.rotation.set(sp.rx, i * 0.7, sp.rz);
      crown.add(bloom);
    }

    // 顶冠 3 枚挺拔含苞待放的圣百合花蕾
    [
      [-0.08, 0.58, -0.06, -0.18, 0.22],
      [0.09, 0.56, -0.05, -0.15, -0.24],
      [0.01, 0.62, 0.08, 0.20, 0.04],
    ].forEach(([bx, by, bz, rx, rz]) => {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(bx * 0.6, by * 0.55, bz * 0.6),
        new THREE.Vector3(bx, by, bz),
      ]);
      crown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bCurve, 6, 0.007, 5, false)), mats.stemGreen));
      const bud = new THREE.Mesh(lilyBudGeo, mats.whiteLily);
      bud.position.set(bx, by, bz);
      bud.rotation.set(rx, 0, rz);
      crown.add(bud);
    });

    ug.add(crown);

    if (withShadow) {
      const urnAo = H.createContactShadowDecal(tracker, {
        w: 0.86,
        d: 0.86,
        opacity: 0.30,
        y: 0.004 / Math.max(0.5, scale),
        shape: 'oval',
        color: 0x1e2436,
      });
      urnAo.name = 'chapel_lily_urn_ao';
      urnAo.renderOrder = 3;
      if (urnAo.material) {
        urnAo.material.depthWrite = false;
        urnAo.material.depthTest = true;
      }
      ug.add(urnAo);
    }
    if (scale !== 1.0) ug.scale.setScalar(scale);

    updaters.push((dt, elapsed) => {
      crown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.012;
      crown.rotation.x = Math.cos(elapsed * 0.92 + seed) * 0.008;
    });
    return ug;
  }

  // 小巧矮白瓷金边窗台百合花盆（专配米白雪瓷石窗台平面 y=1.390：稳固宽底、清晰可见白瓷花盆与金边、零失支撑感！）
  const sillPlanterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.158, 0.0),
    new THREE.Vector2(0.152, 0.032),
    new THREE.Vector2(0.128, 0.068),
    new THREE.Vector2(0.205, 0.145),
    new THREE.Vector2(0.228, 0.215),
    new THREE.Vector2(0.206, 0.252),
    new THREE.Vector2(0.244, 0.278),
    new THREE.Vector2(0.232, 0.286),
    new THREE.Vector2(0.186, 0.246),
    new THREE.Vector2(0.002, 0.235),
  ], 24));

  function createSillLilyPlanter({ scale = 1.0, seed = 35 } = {}) {
    const pg = new THREE.Group();
    const pot = new THREE.Mesh(sillPlanterGeo, mats.porcelain);
    pot.castShadow = true;
    pot.receiveShadow = true;
    pg.add(pot);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.238, 0.012, 8, 24)), mats.gold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.280;
    const collarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.009, 8, 22)), mats.royalEnamel);
    collarRing.rotation.x = Math.PI * 0.5;
    collarRing.position.y = 0.246;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.156, 0.011, 8, 24)), mats.gold);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.022;
    pg.add(lipRing, collarRing, footRing);

    const crown = new THREE.Group();
    crown.position.y = 0.245;

    // 8 片垂弧 3D 翠银百合长叶（靠窗一侧挺拔前倾，100% 远离后方彩绘玻璃窗框与玻璃面！）
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2 + seed * 0.19;
      const tier = f % 2;
      const isBackSide = Math.cos(a) < -0.10;
      const holder = new THREE.Group();
      holder.rotation.y = a;
      const leaf = new THREE.Mesh(lanceLeafGeo, mats.silverLeaf);
      leaf.position.set(0, 0.02 + tier * 0.04, isBackSide ? 0.022 : 0.058);
      leaf.rotation.x = isBackSide ? (0.18 + tier * 0.06) : (0.58 + tier * 0.16);
      leaf.scale.setScalar((isBackSide ? 0.56 : 0.74) + tier * 0.08);
      holder.add(leaf);
      crown.add(holder);
    }

    // 6 朵高低错落盛放 3D 白色圣百合（整体微倾面向中殿，绝不向后触碰窗框）
    const sillLilies = [
      { x: 0.0, y: 0.44, z: 0.04, rx: 0.20, rz: 0.0, s: 1.00 },
      { x: -0.15, y: 0.34, z: 0.12, rx: 0.56, rz: 0.38, s: 0.92 },
      { x: 0.15, y: 0.35, z: 0.12, rx: 0.54, rz: -0.40, s: 0.92 },
      { x: -0.13, y: 0.34, z: -0.04, rx: -0.16, rz: 0.32, s: 0.84 },
      { x: 0.13, y: 0.34, z: -0.04, rx: -0.16, rz: -0.32, s: 0.84 },
      { x: 0.0, y: 0.25, z: 0.18, rx: 0.72, rz: 0.0, s: 0.88 },
    ];
    for (let i = 0; i < sillLilies.length; i++) {
      const sp = sillLilies[i];
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sp.x * 0.16, -0.03, sp.z * 0.16),
        new THREE.Vector3(sp.x * 0.60, sp.y * 0.55, sp.z * 0.60),
        new THREE.Vector3(sp.x, sp.y, sp.z),
      ]);
      crown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.008, 5, false)), mats.stemGreen));
      const bloom = createWhiteMadonnaLily(sp.s);
      bloom.position.set(sp.x, sp.y, sp.z);
      bloom.rotation.set(sp.rx, i * 0.65, sp.rz);
      crown.add(bloom);
    }

    [
      [-0.07, 0.49, -0.03, -0.14, 0.18],
      [0.07, 0.48, -0.02, -0.12, -0.18],
    ].forEach(([bx, by, bz, rx, rz]) => {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(bx * 0.6, by * 0.55, bz * 0.6),
        new THREE.Vector3(bx, by, bz),
      ]);
      crown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bCurve, 6, 0.0068, 5, false)), mats.stemGreen));
      const bud = new THREE.Mesh(lilyBudGeo, mats.whiteLily);
      bud.position.set(bx, by, bz);
      bud.rotation.set(rx, 0, rz);
      crown.add(bud);
    });

    pg.add(crown);
    pg.add(H.createContactShadowDecal(tracker, { w: 0.44, d: 0.44, opacity: 0.50, y: 0.004 }));
    if (scale !== 1.0) pg.scale.setScalar(scale);

    updaters.push((dt, elapsed) => {
      crown.rotation.z = Math.sin(elapsed * 1.12 + seed) * 0.011;
      crown.rotation.x = Math.cos(elapsed * 0.90 + seed) * 0.007;
    });
    return pg;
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

    const menorahDripGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.003, 0.065, 5));
    const menorahDropGeo = tracker.geo(new THREE.SphereGeometry(0.0052, 5, 5));
    for (let i = 0; i < branchSpecs.length; i++) {
      const bs = branchSpecs[i];
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(bs.x, bs.y, 0);
      const wax = new THREE.Mesh(altarWaxGeo, mats.beeswax);
      wax.scale.y = bs.h / 0.24;
      wax.position.set(bs.x, bs.y + 0.02 + bs.h * 0.5, 0);
      const dSide = i % 2 === 0 ? 1 : -1;
      const drip = new THREE.Mesh(menorahDripGeo, mats.beeswax);
      drip.position.set(bs.x + dSide * 0.017, bs.y + 0.02 + bs.h - 0.036, 0.006);
      const drop = new THREE.Mesh(menorahDropGeo, mats.beeswax);
      drop.position.set(bs.x + dSide * 0.017, bs.y + 0.02 + bs.h - 0.068, 0.006);
      cg.add(cup, wax, drip, drop);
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

    // 清澈半透明波纹冰水 GLSL 镜面（纯净同心涟漪 + 透显底部雪瓷内壁，彻底消除 4 瓣深色鬼脸斑！）
    const basinFloor = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.38, 24)), mats.snowPorcelainPure);
    basinFloor.rotation.x = -Math.PI * 0.5;
    basinFloor.position.y = 0.955;
    fg.add(basinFloor);

    const waterMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uRippleTime: { value: -10.0 },
        uPulse: { value: 0.0 },
        uDeepCol: { value: new THREE.Color(0x60a5fa) },
        uGlowCol: { value: new THREE.Color(0xe0f5ff) },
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
          // 纯净同心柔波与水下焦散高光（零对称暗斑）
          float ring1 = 0.5 + 0.5 * sin(r * 22.0 - uTime * 2.1);
          float ring2 = 0.5 + 0.5 * sin(r * 34.0 - uTime * 2.9 + 1.4);
          float caustic = smoothstep(0.62, 0.98, ring1 * 0.6 + ring2 * 0.4) * (1.0 - r * 0.55);
          float age = uTime - uRippleTime;
          float wave = 0.0;
          if (age > 0.0 && age < 2.8) {
            float rad1 = age * 0.42;
            float rad2 = max(0.0, age - 0.35) * 0.40;
            float fade = 1.0 - age / 2.8;
            wave += smoothstep(0.08, 0.0, abs(r - rad1)) * fade;
            wave += smoothstep(0.07, 0.0, abs(r - rad2)) * fade * 0.7;
          }
          vec3 col = mix(uDeepCol, uGlowCol, 0.52 + (1.0 - r) * 0.24 + caustic * 0.26);
          col += vec3(0.95, 0.99, 1.0) * (caustic * 0.28 + wave * 0.80 + uPulse * 0.35);
          float rimSpec = smoothstep(0.78, 0.98, r) * 0.20;
          float alpha = clamp(0.56 + r * 0.16 + caustic * 0.14 + wave * 0.24 + rimSpec, 0.0, 0.92);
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

    const fontAo = H.createContactShadowDecal(tracker, {
      w: 1.18,
      d: 1.18,
      opacity: 0.30,
      y: 0.004 / Math.max(0.5, scale),
      shape: 'oval',
      color: 0x1e2436,
    });
    fontAo.name = interactive ? 'chapel_hero_font_ao' : 'chapel_west_font_ao';
    fontAo.renderOrder = 3;
    if (fontAo.material) {
      fontAo.material.depthWrite = false;
      fontAo.material.depthTest = true;
    }
    fg.add(fontAo);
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

      // 1e. 可逆替换祭坛台面简陋圆柱圣杯（0.76, 1.78..1.94, -4.19）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs(tmpW.x - 0.76) < 0.15 &&
        Math.abs(tmpW.z - (-4.19)) < 0.20 &&
        tmpW.y > 1.65 &&
        tmpW.y < 2.20
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // 右侧花园门廊补建细腻垂藤与雪白冰莲花环（高挂门拱上方 y=5.10 / height=1.65，底沿 3.45 彻底避开 y=3.1 门廊火炬与东端墙画作！）
  const gardenVines = [];
  [-1.32, 1.32].forEach((oz, vi) => {
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vi === 0 ? 'ivy' : 'frostBloom',
      width: 0.54,
      height: 1.65,
      depth: 0.30,
      layers: 5,
      color: vi === 0 ? 0xdbeee8 : 0xeaf6ff,
      swayAmp: 0.020,
      withShadow: false,
      seed: 61 + vi * 17,
    });
    vine.position.set(16.72, 5.10, 0.4 + oz);
    vine.rotation.y = -Math.PI * 0.5;
    group.add(vine);
    gardenVines.push(vine);
  });

  // 西门精雕雪瓷圣水盆（原位 -12.2, 0, -2.55 升级）
  const westFont = createPorcelainHolyWaterFont({ interactive: false, scale: 1.08 });
  westFont.group.position.set(-12.2, 0, -2.55);
  group.add(westFont.group);

  // =========================================================================
  // 2. R5 ① 水晶祭坛圣烛与圣器礼仪组（同步校准后祭坛台面 y=1.728，圣杯与圣盘/香炉彻底零互插！）
  // =========================================================================
  const altarSurfaceY = 1.728;

  // 双侧车制银金七枝圣烛台（坐落于祭坛台面 ±1.44, 1.728, -4.56）
  [-1.44, 1.44].forEach((cx, ci) => {
    const menorah = createSevenBranchCandelabra(ci * 3.1 + 0.5);
    menorah.position.set(cx, altarSurfaceY, -4.56);
    menorah.rotation.y = ci === 0 ? 0.16 : -0.16;
    group.add(menorah);
  });

  // 原位升级车制银金水晶圣杯与圣盘（0.74, 1.728, -4.19；圣盘移至圣杯内侧 x=-0.20，与 1.24 处鎏金香炉留出 >=0.24m 清爽净距！）
  const chaliceProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.082, 0.0),
    new THREE.Vector2(0.074, 0.016),
    new THREE.Vector2(0.030, 0.044),
    new THREE.Vector2(0.020, 0.106),
    new THREE.Vector2(0.038, 0.132),
    new THREE.Vector2(0.020, 0.154),
    new THREE.Vector2(0.066, 0.200),
    new THREE.Vector2(0.090, 0.282),
    new THREE.Vector2(0.098, 0.310),
    new THREE.Vector2(0.088, 0.310),
    new THREE.Vector2(0.062, 0.212),
    new THREE.Vector2(0.002, 0.190),
  ];
  const chaliceGeo = tracker.geo(new THREE.LatheGeometry(chaliceProfile, 22));

  const sacredChalice = new THREE.Group();
  sacredChalice.position.set(0.74, altarSurfaceY, -4.19);
  sacredChalice.add(new THREE.Mesh(chaliceGeo, mats.gold));
  const chaliceGemBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.0075, 6, 20)), mats.crystal);
  chaliceGemBand.rotation.x = Math.PI * 0.5;
  chaliceGemBand.position.y = 0.270;
  const patenDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.102, 0.012, 20)), mats.silver);
  patenDisc.position.set(-0.21, 0.006, 0.06);
  sacredChalice.add(chaliceGemBand, patenDisc, H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.34, y: 0.004 }));
  group.add(sacredChalice);

  // 左侧水晶圣杯与银边圣油瓶（-1.18, 1.728, -4.08）
  const crystalChalice = new THREE.Group();
  crystalChalice.position.set(-1.18, altarSurfaceY, -4.08);
  const cCup = new THREE.Mesh(chaliceGeo, mats.crystal);
  cCup.scale.setScalar(0.86);
  const cRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.006, 6, 18)), mats.silver);
  cRim.rotation.x = Math.PI * 0.5;
  cRim.position.y = 0.266;
  crystalChalice.add(cCup, cRim, H.createContactShadowDecal(tracker, { w: 0.22, d: 0.22, opacity: 0.32, y: 0.004 }));
  group.add(crystalChalice);

  // 右侧鎏金雕花三足香炉 + 袅袅升腾银雾（+1.24, 1.728, -4.08，与圣杯圣盘零穿模！）
  const censerGroup = new THREE.Group();
  censerGroup.position.set(1.24, altarSurfaceY, -4.08);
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

  // 入口英雄级雪瓷圣水钵（前移至 9.45, 0, 2.95，距右前簇柱 9.85,4.55 柱脚留出 >=0.22m 清爽呼吸净距，彻底零穿柱！）
  const heroFont = createPorcelainHolyWaterFont({ interactive: true, scale: 1.0 });
  heroFont.group.position.set(9.45, 0, 2.95);
  group.add(heroFont.group);

  // =========================================================================
  // 3. R5 ② 礼拜长椅细节精修、胡桃木赞美诗诵经谱架与圣器侧供桌
  // =========================================================================

  // 3a. 英雄级胡桃木雕花赞美诗诵经谱架（配四足哥特飞扶壁爪脚与雕花镂空铜书栏，归位 3.68, 0, -1.32）
  const lecternGroup = new THREE.Group();
  lecternGroup.name = 'chapel_wood_lectern';
  lecternGroup.position.set(3.68, 0, -1.32);
  lecternGroup.rotation.y = -0.32;

  const lecternPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.055),
    new THREE.Vector2(0.145, 0.11),
    new THREE.Vector2(0.082, 0.22),
    new THREE.Vector2(0.066, 0.56),
    new THREE.Vector2(0.095, 0.62),
    new THREE.Vector2(0.060, 0.68),
    new THREE.Vector2(0.056, 0.96),
    new THREE.Vector2(0.11, 1.02),
    new THREE.Vector2(0.002, 1.05),
  ], 16));
  const lecternPed = new THREE.Mesh(lecternPedGeo, mats.walnut);
  lecternPed.castShadow = true;
  const lecternOctPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.30, 0.055, 8)), mats.walnutDark);
  lecternOctPlinth.position.y = 0.0275;
  lecternGroup.add(lecternPed, lecternOctPlinth);

  // 四足哥特胡桃木卷爪扶壁 + 黄铜脚垫
  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * Math.PI * 2 + Math.PI * 0.25;
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.09, 0.34, Math.sin(a) * 0.09),
      new THREE.Vector3(Math.cos(a) * 0.21, 0.18, Math.sin(a) * 0.21),
      new THREE.Vector3(Math.cos(a) * 0.28, 0.035, Math.sin(a) * 0.28),
    ]);
    const claw = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 10, 0.022, 6, false)), mats.walnutDark);
    const clawPad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.034, 0.022, 8)), mats.gold);
    clawPad.position.set(Math.cos(a) * 0.28, 0.011, Math.sin(a) * 0.28);
    lecternGroup.add(claw, clawPad);
  }

  const lecternCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.012, 8, 18)), mats.gold);
  lecternCollar.rotation.x = Math.PI * 0.5;
  lecternCollar.position.y = 0.62;
  lecternGroup.add(lecternCollar);

  // 倾斜雕花诵经台板 + 皇家蓝金边垂布 + 鎏金托书挡条与顶沿哥特尖拱花丝眉饰
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.08, 0.02);
  deskGroup.rotation.x = 0.26;
  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.52)), mats.walnutDark);
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.048, 0.035)), mats.gold);
  deskLip.position.set(0, 0.032, 0.25);
  const deskCrestRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.020, 0.022)), mats.gold);
  deskCrestRail.position.set(0, 0.048, -0.25);
  [-0.24, 0, 0.24].forEach((gx) => {
    const gArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.008, 6, 12, Math.PI)), mats.gold);
    gArch.position.set(gx, 0.048, -0.25);
    deskGroup.add(gArch);
  });
  const deskCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.052, 0.54)), mats.velvetRoyalBlue);
  deskCloth.position.set(0, 0.002, 0);
  const deskDrop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.36, 0.022)), mats.velvetRoyalBlue);
  deskDrop.position.set(0, -0.18, -0.265);
  const deskDropGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.032, 0.028)), mats.gold);
  deskDropGold.position.set(0, -0.35, -0.265);
  deskGroup.add(deskBoard, deskLip, deskCrestRail, deskCloth, deskDrop, deskDropGold);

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

  const lecternAo = H.createContactShadowDecal(tracker, { w: 0.88, d: 0.88, opacity: 0.32, y: 0.004, color: 0x1e2436 });
  lecternAo.renderOrder = 3;
  lecternGroup.add(lecternAo);
  group.add(lecternGroup);
  updaters.push((dt, elapsed) => { prayerBookStack.update(elapsed); });

  // 3b. 4 排礼拜长椅细节精修：皇家蓝丝绒祈祷软垫（稳坐于原深红底座 y=0.550 之上）、赞美诗集（稳放于软垫顶面 y=0.595 零下陷）与外挑过道卷草壁挂铜烛架（彻底避开端板三叶尖顶零穿模！）
  const pewCoords = [
    { x: -5.55, z: -3.55, len: 3.6, aisleSign: 1, aisleWallX: -3.69, seed: 12 },
    { x: -5.55, z: -2.42, len: 3.6, aisleSign: 1, aisleWallX: -3.69, seed: 24 },
    { x: 5.45, z: -3.55, len: 3.4, aisleSign: -1, aisleWallX: 3.69, seed: 36 },
    { x: 5.45, z: -2.42, len: 3.4, aisleSign: -1, aisleWallX: 3.69, seed: 48 },
  ];
  const cushionGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.044, 0.34));
  const tasselDotGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));
  const pewBracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.16, 0.068));
  const pewWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.021, 0.19, 8));
  const pewDripGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.003, 0.055, 5));

  for (let i = 0; i < pewCoords.length; i++) {
    const pw = pewCoords[i];
    // 椅面整齐摆放 3 枚皇家蓝丝绒祈祷软垫（Y∈[0.550, 0.594]，与底座严密叠合零穿模）+ 香槟金四角软穗
    [-pw.len * 0.30, 0.0, pw.len * 0.30].forEach((ox) => {
      const pad = new THREE.Mesh(cushionGeo, mats.velvetRoyalBlue);
      pad.position.set(pw.x + ox, 0.572, pw.z - 0.01);
      group.add(pad);
      [[-0.34, -0.15], [0.34, -0.15], [-0.34, 0.15], [0.34, 0.15]].forEach(([tx, tz]) => {
        const ts = new THREE.Mesh(tasselDotGeo, mats.gold);
        ts.position.set(pw.x + ox + tx, 0.576, pw.z - 0.01 + tz);
        group.add(ts);
      });
    });

    // 长椅坐席侧端陈列烫银《圣霜颂歌集》书叠（稳坐软垫顶面 y = 0.596，彻底告别陷垫！）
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
    const hx = pw.x + (pw.x < 0 ? pw.len * 0.30 : -pw.len * 0.30);
    hymnal.position.set(hx, 0.596, pw.z - 0.01);
    hymnal.rotation.y = pw.x < 0 ? 0.24 : -0.24;
    group.add(hymnal);
    updaters.push((dt, elapsed) => { hymnal.update(elapsed); });

    // 长椅靠过道外端板锚固 S 形鎏金卷草壁挂小烛架（烛杆内移至 |x|=3.61、y 起自 1.15，100% 避开三叶尖顶端板与祭坛第 1 阶 ±3.50！）
    const sconceG = new THREE.Group();
    const cz = pw.z + 0.04;
    const plate = new THREE.Mesh(pewBracketPlateGeo, mats.antiqueGold);
    plate.position.set(pw.aisleWallX, 1.06, cz);
    const dir = pw.aisleSign;
    const candX = pw.aisleWallX + dir * 0.085;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pw.aisleWallX, 1.02, cz),
      new THREE.Vector3(pw.aisleWallX + dir * 0.050, 1.05, cz),
      new THREE.Vector3(candX, 1.15, cz),
      new THREE.Vector3(candX, 1.36, cz),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.011, 6, false)), mats.gold);
    const cup = new THREE.Mesh(candCupGeo, mats.gold);
    cup.position.set(candX, 1.36, cz);
    const wax = new THREE.Mesh(pewWaxGeo, mats.beeswax);
    wax.position.set(candX, 1.475, cz);
    const drip = new THREE.Mesh(pewDripGeo, mats.beeswax);
    drip.position.set(candX + dir * 0.018, 1.525, cz + 0.008);
    sconceG.add(plate, arm, cup, wax, drip);
    group.add(sconceG);
    createSoftCandleFlame(group, candX, 1.57, cz, {
      scale: 0.62,
      haloScale: 0.42,
      haloColor: 0xffd888,
      phase: i * 1.7 + 0.3,
    });
  }

  // 3c. 西侧廊贵族圣器供桌（-10.8, 0, -3.85）：0.94m 优雅侧供桌（台布顶面 y=0.950、茶具与经书稳落 y=0.954 零浮空零沉陷！）
  const credenceGroup = new THREE.Group();
  credenceGroup.position.set(-10.8, 0, -3.85);
  credenceGroup.rotation.y = 0.22;

  const credTopShape = new THREE.Shape();
  const cHw = 0.76, cHd = 0.36, cRad = 0.16;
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
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 16,
  }));
  credTopGeo.rotateX(Math.PI * 0.5);
  const credTop = new THREE.Mesh(credTopGeo, mats.walnut);
  credTop.position.y = 0.915;
  credTop.castShadow = true;
  credTop.receiveShadow = true;

  // 雕花胡桃木裙板围框 + 香槟金细边线 + 下层搁板与 H 形雕花横撑（总台面高 0.94m）
  const credApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.11, 0.56)), mats.walnutDark);
  credApron.position.y = 0.820;
  const credApronGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.29, 0.020, 0.59)), mats.gold);
  credApronGold.position.y = 0.768;
  const credMarble = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.018, 0.58)), mats.snowPorcelainPure);
  credMarble.position.y = 0.932;
  const credShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.036, 0.46)), mats.walnutDark);
  credShelf.position.y = 0.25;
  const credShelfGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.015, 0.48)), mats.antiqueGold);
  credShelfGold.position.y = 0.27;
  const credCenterStretcher = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.12, 10)), mats.walnut);
  credCenterStretcher.rotation.z = Math.PI * 0.5;
  credCenterStretcher.position.y = 0.22;
  credenceGroup.add(credTop, credApron, credApronGold, credMarble, credShelf, credShelfGold, credCenterStretcher);

  // 垂褶皇家蓝金大马士革织锦桌布（512x512 高精程序化刺绣织锦纹 + 多谐波柔和丝绒垂褶，彻底移除硬八面体黄块与粗齿锥！）
  let credBrocadeTex = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const bc = document.createElement('canvas');
    bc.width = 512;
    bc.height = 512;
    const bctx = bc.getContext('2d');
    if (bctx) {
      const grad = bctx.createLinearGradient(0, 0, 512, 0);
      grad.addColorStop(0.0, '#0f2b70');
      grad.addColorStop(0.22, '#1646b4');
      grad.addColorStop(0.50, '#1e58da');
      grad.addColorStop(0.78, '#1646b4');
      grad.addColorStop(1.0, '#0f2b70');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, 512, 512);
      // 柔和冰蓝斜格大马士革织锦暗纹 + 菱心小十字点饰
      bctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
      bctx.lineWidth = 1.6;
      for (let k = -512; k < 1024; k += 40) {
        bctx.beginPath();
        bctx.moveTo(k, 0);
        bctx.lineTo(k + 512, 512);
        bctx.stroke();
        bctx.beginPath();
        bctx.moveTo(k + 512, 0);
        bctx.lineTo(k, 512);
        bctx.stroke();
      }
      bctx.fillStyle = 'rgba(224, 242, 254, 0.11)';
      for (let gy = 20; gy < 460; gy += 40) {
        for (let gx = 20; gx < 500; gx += 40) {
          bctx.beginPath();
          bctx.moveTo(gx, gy - 5);
          bctx.lineTo(gx + 5, gy);
          bctx.lineTo(gx, gy + 5);
          bctx.lineTo(gx - 5, gy);
          bctx.closePath();
          bctx.fill();
        }
      }
      // 双层精雅金丝绣框 + 四角金丝回纹小花结
      bctx.strokeStyle = '#dfba62';
      bctx.lineWidth = 10;
      bctx.strokeRect(20, 16, 472, 444);
      bctx.strokeStyle = 'rgba(248, 228, 166, 0.78)';
      bctx.lineWidth = 3;
      bctx.strokeRect(36, 32, 440, 412);
      bctx.fillStyle = '#f3d88b';
      [[48, 44], [464, 44], [48, 432], [464, 432]].forEach(([fx, fy]) => {
        bctx.beginPath();
        bctx.arc(fx, fy, 7, 0, Math.PI * 2);
        bctx.fill();
      });
      // 织入布面的精雅霜星金绣纹章（512 高精双环珠链 + 8 芒金银交替星瓣 + 蓝宝核心）
      bctx.save();
      bctx.translate(256, 236);
      bctx.strokeStyle = 'rgba(232, 198, 112, 0.78)';
      bctx.lineWidth = 3.6;
      bctx.beginPath();
      bctx.arc(0, 0, 78, 0, Math.PI * 2);
      bctx.stroke();
      bctx.strokeStyle = 'rgba(186, 230, 253, 0.56)';
      bctx.lineWidth = 1.8;
      bctx.beginPath();
      bctx.arc(0, 0, 68, 0, Math.PI * 2);
      bctx.stroke();
      for (let d = 0; d < 16; d++) {
        const da = (d / 16) * Math.PI * 2;
        bctx.fillStyle = d % 2 === 0 ? '#f3d88b' : '#dbeafe';
        bctx.beginPath();
        bctx.arc(Math.cos(da) * 73, Math.sin(da) * 73, 2.4, 0, Math.PI * 2);
        bctx.fill();
      }
      for (let r = 0; r < 8; r++) {
        bctx.save();
        bctx.rotate((r / 8) * Math.PI * 2);
        bctx.fillStyle = r % 2 === 0 ? '#f2d482' : '#d5ecff';
        bctx.beginPath();
        bctx.moveTo(0, r % 2 === 0 ? -62 : -40);
        bctx.lineTo(9.5, -11);
        bctx.lineTo(0, 0);
        bctx.lineTo(-9.5, -11);
        bctx.closePath();
        bctx.fill();
        bctx.restore();
      }
      bctx.fillStyle = '#1d4ed8';
      bctx.beginPath();
      bctx.arc(0, 0, 11, 0, Math.PI * 2);
      bctx.fill();
      bctx.strokeStyle = '#f6df98';
      bctx.lineWidth = 2.4;
      bctx.stroke();
      bctx.restore();
      // 底沿细密金丝编织流苏穗边
      bctx.fillStyle = '#c89e47';
      bctx.fillRect(16, 464, 480, 6);
      for (let fx = 16; fx < 496; fx += 8) {
        bctx.fillStyle = (fx % 16 === 0) ? '#e5c168' : '#b78d3c';
        bctx.fillRect(fx, 470, 4.5, 42);
      }
      credBrocadeTex = new THREE.CanvasTexture(bc);
      if ('SRGBColorSpace' in THREE) credBrocadeTex.colorSpace = THREE.SRGBColorSpace;
      if (typeof credBrocadeTex.anisotropy === 'number') credBrocadeTex.anisotropy = 8;
      credBrocadeTex.needsUpdate = true;
      tracker.tex(credBrocadeTex);
    }
  }
  const credBrocadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: credBrocadeTex ? 0xffffff : 0x1649bd,
    map: credBrocadeTex || null,
    emissiveMap: credBrocadeTex || null,
    emissive: new THREE.Color(0xcbdfff),
    emissiveIntensity: credBrocadeTex ? 0.14 : 0.0,
    bumpMap: bumps.tapestry || null,
    bumpScale: 0.012,
    roughnessMap: roughs.tapestry || null,
    roughness: 0.78,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));

  const credClothTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.022, 0.76)), mats.velvetRoyalBlue);
  credClothTop.position.y = 0.942;
  const credClothTopTrimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.025, 0.77)), mats.gold);
  credClothTopTrimL.position.set(-0.548, 0.944, 0);
  const credClothTopTrimR = credClothTopTrimL.clone();
  credClothTopTrimR.position.x = 0.548;
  credenceGroup.add(credClothTop, credClothTopTrimL, credClothTopTrimR);

  // 前后垂褶织锦布幅（高度 0.44m 自 y=0.94 自然垂至 y=0.50，柔美多层垂褶！）
  const credDropGeo = tracker.geo(new THREE.PlaneGeometry(1.12, 0.44, 22, 8));
  const cdPos = credDropGeo.attributes.position;
  for (let i = 0; i < cdPos.count; i++) {
    const px = cdPos.getX(i);
    const py = cdPos.getY(i);
    const df = Math.max(0, Math.min(1, (0.22 - py) / 0.44));
    const wave = (Math.sin(px * 13.0) * 0.024 + Math.sin(px * 26.0 + 0.7) * 0.008) * df;
    cdPos.setZ(i, wave + df * 0.018);
  }
  credDropGeo.computeVertexNormals();
  [-1, 1].forEach((side) => {
    const drop = new THREE.Mesh(credDropGeo, credBrocadeMat);
    drop.position.set(0, 0.72, side * 0.382);
    if (side < 0) drop.rotation.y = Math.PI;
    credenceGroup.add(drop);
  });

  // 两侧柔和短垂锦帘（包裹桌沿形成自然贵族台布垂感）
  const credSideDropGeo = tracker.geo(new THREE.PlaneGeometry(0.76, 0.22, 12, 4));
  const csdPos = credSideDropGeo.attributes.position;
  for (let i = 0; i < csdPos.count; i++) {
    const px = csdPos.getX(i);
    const py = csdPos.getY(i);
    const df = Math.max(0, Math.min(1, (0.11 - py) / 0.22));
    csdPos.setZ(i, Math.sin(px * 14.0) * 0.014 * df + df * 0.010);
  }
  credSideDropGeo.computeVertexNormals();
  [-1, 1].forEach((sx) => {
    const sDrop = new THREE.Mesh(credSideDropGeo, mats.velvetRoyalBlue);
    sDrop.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sDrop.position.set(sx * 0.562, 0.83, 0);
    credenceGroup.add(sDrop);
  });

  // 4 根古典车削巴洛克胡桃木雕花腿（高 0.865m 承托 0.94m 优雅供桌 + 鎏金束环 + 雕花腿腋拱托）
  const credLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.054, 0.00),
    new THREE.Vector2(0.062, 0.044),
    new THREE.Vector2(0.050, 0.095),
    new THREE.Vector2(0.034, 0.158),
    new THREE.Vector2(0.050, 0.220),
    new THREE.Vector2(0.052, 0.278),
    new THREE.Vector2(0.036, 0.370),
    new THREE.Vector2(0.058, 0.510),
    new THREE.Vector2(0.052, 0.630),
    new THREE.Vector2(0.037, 0.725),
    new THREE.Vector2(0.050, 0.790),
    new THREE.Vector2(0.056, 0.865),
  ], 16));
  const credCapBlockGeo = tracker.geo(new THREE.BoxGeometry(0.110, 0.11, 0.110));
  const credFootCollarGeo = tracker.geo(new THREE.TorusGeometry(0.054, 0.008, 8, 16));
  credFootCollarGeo.rotateX(Math.PI * 0.5);
  const credSideStretcherGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.44, 8));
  credSideStretcherGeo.rotateX(Math.PI * 0.5);
  const credKneeGeo = tracker.geo(new THREE.TorusGeometry(0.078, 0.014, 6, 10, Math.PI * 0.5));

  [-0.55, 0.55].forEach((sx) => {
    const sBar = new THREE.Mesh(credSideStretcherGeo, mats.walnutDark);
    sBar.position.set(sx, 0.22, 0);
    credenceGroup.add(sBar);
  });

  [[-0.55, -0.22], [0.55, -0.22], [-0.55, 0.22], [0.55, 0.22]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(credLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const capBlock = new THREE.Mesh(credCapBlockGeo, mats.walnutDark);
    capBlock.position.set(lx, 0.830, lz);
    const collarLow = new THREE.Mesh(credFootCollarGeo, mats.gold);
    collarLow.position.set(lx, 0.105, lz);
    const collarHigh = new THREE.Mesh(credFootCollarGeo, mats.gold);
    collarHigh.position.set(lx, 0.745, lz);
    const knee = new THREE.Mesh(credKneeGeo, mats.gold);
    knee.position.set(lx + (lx < 0 ? 0.06 : -0.06), 0.70, lz);
    knee.rotation.z = lx < 0 ? Math.PI * 0.5 : 0;
    const footShadow = H.createContactShadowDecal(tracker, {
      w: 0.28,
      d: 0.28,
      opacity: 0.34,
      y: 0.0045,
      color: 0x1e2436,
      shape: 'oval',
    });
    footShadow.position.set(lx, 0.0045, lz);
    footShadow.renderOrder = 3;
    credenceGroup.add(leg, capBlock, collarLow, collarHigh, knee, footShadow);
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
  quietTea.position.set(-0.24, 0.954, 0.02);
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
  psalterStack.position.set(0.36, 0.954, 0.0);
  psalterStack.rotation.y = -0.28;
  credenceGroup.add(psalterStack);

  const credMainShadow = H.createContactShadowDecal(tracker, { w: 1.78, d: 1.02, opacity: 0.30, y: 0.004, color: 0x1e2436 });
  credMainShadow.renderOrder = 3;
  credenceGroup.add(credMainShadow);
  group.add(credenceGroup);
  updaters.push((dt, elapsed) => {
    quietTea.update(elapsed);
    psalterStack.update(elapsed);
  });

  // =========================================================================
  // 4. R5 ③ 端墙圣画与哥特鎏金雪瓷立烛柱（彻底删除黑色维多利亚户外街灯与重复画架！）
  // =========================================================================
  const paintings = [];

  // 4a. 东西两侧端墙 4 幅大幅描金圣画（显式绑定 sacred 题材，withPointLight: false 省光预算）
  [
    { x: -17.30, y: 3.65, z: -2.65, rotY: Math.PI * 0.5, subject: 'chapel_sacred', seed: 11 },
    { x: -17.30, y: 3.65, z: 3.35, rotY: Math.PI * 0.5, subject: 'chapel_sacred', seed: 12 },
    { x: 17.30, y: 3.65, z: -2.65, rotY: -Math.PI * 0.5, subject: 'chapel_sacred', seed: 12 },
    { x: 17.30, y: 3.65, z: 3.35, rotY: -Math.PI * 0.5, subject: 'chapel_sacred', seed: 11 },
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

  // 4b. 圣坛两翼圣画由 chapel.js 巴洛克多层镀金圣画架统一呈现（彻底删除 props.js 重复画架）

  // 4c. 4 座 3A 重铸哥特凹槽雪瓷鎏金大立烛柱（阶梯八角大理石雕花座 + 4 鎏金卷爪 + 6 道竖向鎏金凹槽棱肋 + 哥特尖拱冠廊 + 雕花蜡盘与蜜蜡滴泪！）
  // 预算铁律：全三层新增 PointLight <= 2（仅内殿双柱在 !isSoftware 下启用，isSoftware 下为 0）
  const pillarBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.07),
    new THREE.Vector2(0.16, 0.16),
    new THREE.Vector2(0.105, 0.34),
    new THREE.Vector2(0.142, 0.42),
    new THREE.Vector2(0.092, 0.52),
    new THREE.Vector2(0.084, 1.38),
    new THREE.Vector2(0.132, 1.48),
    new THREE.Vector2(0.080, 1.58),
    new THREE.Vector2(0.074, 2.00),
    new THREE.Vector2(0.170, 2.12),
    new THREE.Vector2(0.235, 2.21),
    new THREE.Vector2(0.195, 2.25),
    new THREE.Vector2(0.002, 2.23),
  ], 24));
  const pillarOctPlinthA = tracker.geo(new THREE.CylinderGeometry(0.27, 0.31, 0.09, 8));
  const pillarOctPlinthB = tracker.geo(new THREE.CylinderGeometry(0.21, 0.25, 0.10, 8));
  const pillarFluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.012, 0.84, 6));
  const pillarCrownArchGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.009, 6, 12, Math.PI));
  const pillarWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.027, 0.031, 0.32, 10));
  const pillarDripGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.004, 0.09, 5));
  const pillarDropGeo = tracker.geo(new THREE.SphereGeometry(0.007, 5, 5));
  const lanternPosts = [];

  function createGothicPorcelainCandlePillar({ x, z, scale = 1.0, lightColor = 0xffd98a, withLight = false, lightScale = 1.0, phase = 0 }) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);

    const plinthA = new THREE.Mesh(pillarOctPlinthA, mats.porcelain);
    plinthA.position.y = 0.045;
    plinthA.receiveShadow = true;
    const plinthB = new THREE.Mesh(pillarOctPlinthB, mats.snowPorcelainPure);
    plinthB.position.y = 0.135;
    const shaft = new THREE.Mesh(pillarBaseGeo, mats.snowPorcelainPure);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pg.add(plinthA, plinthB, shaft);

    // 皇家蓝瓷釉束环 + 6 道竖向香槟金凹槽棱肋 + 鎏金哥特冠廊小尖拱 + 四足鎏金卷爪
    [0.095, 0.42, 1.48, 2.12, 2.22].forEach((ry, ri) => {
      const r = ri === 0 ? 0.265 : ri === 4 ? 0.232 : ri === 3 ? 0.172 : 0.140;
      const gRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, ri === 4 ? 0.013 : 0.015, 8, 22)), mats.gold);
      gRing.rotation.x = Math.PI * 0.5;
      gRing.position.y = ry;
      pg.add(gRing);
    });
    const enamelBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.092, 0.26, 16)), mats.royalEnamel);
    enamelBand.position.y = 0.96;
    pg.add(enamelBand);

    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const fluteRib = new THREE.Mesh(pillarFluteRibGeo, mats.gold);
      fluteRib.position.set(Math.cos(a) * 0.088, 0.96, Math.sin(a) * 0.088);
      pg.add(fluteRib);
      const crownArch = new THREE.Mesh(pillarCrownArchGeo, mats.gold);
      crownArch.position.set(Math.cos(a) * 0.205, 2.13, Math.sin(a) * 0.205);
      crownArch.rotation.y = -a + Math.PI * 0.5;
      pg.add(crownArch);
    }

    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2 + Math.PI * 0.25;
      const footCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.12, 0.28, Math.sin(a) * 0.12),
        new THREE.Vector3(Math.cos(a) * 0.24, 0.15, Math.sin(a) * 0.24),
        new THREE.Vector3(Math.cos(a) * 0.30, 0.025, Math.sin(a) * 0.30),
      ]);
      pg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 10, 0.020, 6, false)), mats.antiqueGold));
    }

    // 顶盘三支高低错落暖金蜜蜡圣烛 + 滴蜡微雕 + 泪滴柔焰
    const candleOffsets = [
      { ox: 0.0, oz: 0.0, h: 0.38 },
      { ox: -0.095, oz: 0.055, h: 0.28 },
      { ox: 0.095, oz: 0.055, h: 0.31 },
    ];
    candleOffsets.forEach((co, ci) => {
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(co.ox, 2.24, co.oz);
      const wax = new THREE.Mesh(pillarWaxGeo, mats.beeswax);
      wax.scale.y = co.h / 0.32;
      wax.position.set(co.ox, 2.25 + co.h * 0.5, co.oz);
      const dSide = ci === 1 ? -1 : 1;
      const drip = new THREE.Mesh(pillarDripGeo, mats.beeswax);
      drip.position.set(co.ox + dSide * 0.026, 2.25 + co.h - 0.05, co.oz + 0.010);
      const drop = new THREE.Mesh(pillarDropGeo, mats.beeswax);
      drop.position.set(co.ox + dSide * 0.026, 2.25 + co.h - 0.095, co.oz + 0.010);
      pg.add(cup, wax, drip, drop);
      createSoftCandleFlame(pg, co.ox, 2.25 + co.h, co.oz, {
        scale: ci === 0 ? 0.92 : 0.76,
        haloScale: ci === 0 ? 0.62 : 0.46,
        haloColor: lightColor,
        phase: phase + ci * 1.1,
      });
    });

    let pLight = null;
    if (withLight) {
      pLight = new THREE.PointLight(lightColor, 0.74 * lightScale, 7.8, 1.85);
      pLight.position.set(0, 2.65, 0.18);
      pg.add(pLight);
    }

    const pillarAo = H.createContactShadowDecal(tracker, {
      w: 0.82,
      d: 0.82,
      opacity: 0.30,
      y: 0.004 / Math.max(0.5, scale),
      color: 0x1e2436,
    });
    pillarAo.renderOrder = 3;
    pg.add(pillarAo);
    if (scale !== 1.0) pg.scale.setScalar(scale);
    group.add(pg);

    return {
      update(elapsed, env) {
        if (!pLight) return;
        const flk = 0.92 + 0.08 * Math.sin(elapsed * 7.6 + phase);
        pLight.intensity = (0.56 + (env?.duskFactor || 0) * 0.22 + (env?.nightFactor || 0) * 0.42) * lightScale * flk;
      },
    };
  }

  // 4 座哥特鎏金雪瓷立烛柱精准错开全部柱旗（±3.25 / ±8.65 / ±14.6）与两幅圣画（-8.35 / +8.20），微压左侧补光防中左雪瓷柱过曝！
  [
    { x: -4.08, z: -4.45, scale: 0.92, lightColor: 0xffde9a, withLight: !isSoftware, lightScale: 0.72, phase: 0.4 },
    { x: 4.08, z: -4.45, scale: 0.92, lightColor: 0xffde9a, withLight: !isSoftware, lightScale: 0.92, phase: 1.8 },
    { x: -15.45, z: -1.95, scale: 0.92, lightColor: 0xffd584, withLight: false, phase: 3.1 },
    { x: 15.45, z: -1.95, scale: 0.92, lightColor: 0xffd584, withLight: false, phase: 4.5 },
  ].forEach((ls) => {
    lanternPosts.push(createGothicPorcelainCandlePillar(ls));
  });

  // =========================================================================
  // 5. R6 次级微细节：3D 白色圣百合雪瓷花瓮、圣坛主柱外挑垂旗与洁白礼仪花瓣微屑
  // =========================================================================
  // 前廊翼侧 4 座 3D 白色圣百合雪瓷花瓮（西花瓮归位 -13.35, -4.35，彻底远离西侧圣器供桌、左圣画架、西圣水盆与西侧簇柱！）
  [
    { x: -4.92, z: -1.42, s: 0.94, seed: 15, name: 'chapel_lily_urn_front_L' },
    { x: 4.92, z: -1.42, s: 0.94, seed: 25, name: 'chapel_lily_urn_front_R' },
    { x: -13.35, z: -4.35, s: 0.88, seed: 55, name: 'chapel_lily_urn_west' },
    { x: 14.55, z: -3.45, s: 0.88, seed: 65, name: 'chapel_lily_urn_east' },
  ].forEach((us) => {
    const urn = createSacredLilyUrn({ scale: us.s, seed: us.seed, withShadow: true });
    urn.name = us.name;
    urn.position.set(us.x, 0, us.z);
    group.add(urn);
  });

  // 左右靠窗矮白瓷金边百合花盆前移至 z = -5.54（scale 0.86，100% 稳坐于拓宽后的雪瓷石窗台 Z[-6.11,-5.37] 且彻底远离后方 -5.78 尖拱窗框与玻璃！）
  [
    { x: -5.80, y: 1.390, z: -5.54, s: 0.86, seed: 35, name: 'chapel_sill_lily_planter_L' },
    { x: 5.80, y: 1.390, z: -5.54, s: 0.86, seed: 45, name: 'chapel_sill_lily_planter_R' },
  ].forEach((sp) => {
    const planter = createSillLilyPlanter({ scale: sp.s, seed: sp.seed });
    planter.name = sp.name;
    planter.position.set(sp.x, sp.y, sp.z);
    group.add(planter);
  });

  // 圣坛两侧核心束柱（±3.25）紧贴柱面鎏金支架垂旗（同步 near.js 挑臂延展至 0.26m、旗面移至 z=-4.77，距柱环金珠 z=-4.923 留出 >=0.12m 净距，根绝穿旗！）
  const sanctuaryBanners = [];
  const sbPlateGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.28, 0.045));
  const sbArmGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 8));
  sbArmGeo.rotateX(Math.PI * 0.5);
  const sbBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.15, 0.01),
    new THREE.Vector3(0, -0.075, 0.14),
    new THREE.Vector3(0, 0.01, 0.262),
  ]);
  const sbBraceGeo = tracker.geo(new THREE.TubeGeometry(sbBraceCurve, 12, 0.012, 6, false));
  const sbWidth = 0.92;
  const sbRodLen = sbWidth + 0.14;
  const sbRodGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, sbRodLen, 12));
  sbRodGeo.rotateZ(Math.PI * 0.5);
  const sbFinialGeo = tracker.geo(new THREE.SphereGeometry(0.030, 10, 8));
  const sbRingGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 12));
  sbRingGeo.rotateY(Math.PI * 0.5);

  [-3.25, 3.25].forEach((bx, bi) => {
    const bracket = new THREE.Group();
    bracket.position.set(bx, 5.66, -5.04);
    const plate = new THREE.Mesh(sbPlateGeo, mats.antiqueGold);
    plate.position.set(0, -0.08, 0);
    const arm = new THREE.Mesh(sbArmGeo, mats.gold);
    arm.position.set(0, 0.01, 0.13);
    const brace = new THREE.Mesh(sbBraceGeo, mats.gold);
    const rod = new THREE.Mesh(sbRodGeo, mats.gold);
    rod.position.set(0, 0.018, 0.26);
    bracket.add(plate, arm, brace, rod);
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(sbFinialGeo, mats.gold);
      fin.scale.set(1.15, 0.88, 0.88);
      fin.position.set(side * (sbRodLen * 0.5 + 0.015), 0.018, 0.26);
      bracket.add(fin);
    });
    for (let r = 0; r < 5; r++) {
      const rx = ((r + 0.5) / 5 - 0.5) * sbWidth * 0.90;
      const ring = new THREE.Mesh(sbRingGeo, mats.gold);
      ring.position.set(rx, 0.010, 0.26);
      bracket.add(ring);
    }
    group.add(bracket);

    // 圣坛核心束柱专属维斯特利亚家族礼拜堂 GPT 守护双翼挂毯（悬于 z=-4.77，零穿柱环！）
    const sb = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: 'banner_vesteria_chapel',
          width: sbWidth,
          height: 1.92,
          hemStyle: 'straight',
          pleats: 4,
          foldDepth: 0.020,
          withRod: false,
          withFringe: false,
          withBrackets: false,
          goldColor: 0xdcb866,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: sbWidth,
          height: 1.92,
          primaryColor: '#1658eb',
          accentColor: '#e2f0ff',
          emblem: 'crystal',
          pleats: 4,
          foldDepth: 0.022,
          swallowtail: false,
          tieBack: false,
          fringe: false,
          withRod: false,
          anchor: 'top',
        });
    if (sb && sb.clothMat && sb.artTex) {
      sb.clothMat.emissiveMap = sb.artTex;
      sb.clothMat.emissive = new THREE.Color(0xdbeafe);
      sb.clothMat.emissiveIntensity = 0.26;
      sb.clothMat.needsUpdate = true;
    }
    sb.name = bi === 0 ? 'chapel_sanctuary_banner_L' : 'chapel_sanctuary_banner_R';
    sb.position.set(bx, 5.65, -4.77);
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
      y: 0.0055,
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
    { x: 0.0, y: 2.25, z: -3.55, w: 3.8, h: 3.2, d: 2.6, count: 44, seed: 311 },
    { x: 9.45, y: 1.45, z: 2.95, w: 1.8, h: 2.0, d: 1.8, count: 24, seed: 353 },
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
      x: 4.05,
      z: -1.00,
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
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.6, x: 3.68, y: 1.55, z: -1.32 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
    {
      id: 'chapel_holy_water_font',
      label: '轻触东入口柱畔的雪瓷圣水钵',
      prompt: '按 [E] 轻触东入口柱畔的雪瓷圣水钵',
      x: 9.45,
      z: 2.05,
      radius: 1.65,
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
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.8, x: 9.45, y: 1.35, z: 2.95 });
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
    draftEnv.windStrength = 0.08 + indoorEnv.windStrength * 0.20;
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
