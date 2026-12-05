/**
 * world-textures.js
 * High-precision procedural PBR, Sobel normal, roughness & emissive texture suite
 * for the 45-scene HD-2D World Engine (ArtStation Gothic + Octopath II + Ghibli craft).
 * Lazy-cached, deterministic, 1:1 diffuse-to-normal grid aligned, zero external assets.
 */

// ---------------------------------------------------------------------------
// Deterministic Math, Color & Seamless Periodic Noise Utilities
// ---------------------------------------------------------------------------

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function fract(x) {
  return x - Math.floor(x);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2i(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function parseHexColor(hex, fallback = [128, 128, 128]) {
  if (typeof hex === 'number' && Number.isFinite(hex)) {
    return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  }
  if (typeof hex !== 'string') return fallback.slice();
  const s = hex.trim();
  if (s.startsWith('#')) {
    const body = s.slice(1);
    if (body.length === 3) {
      return [
        parseInt(body[0] + body[0], 16) || fallback[0],
        parseInt(body[1] + body[1], 16) || fallback[1],
        parseInt(body[2] + body[2], 16) || fallback[2],
      ];
    }
    if (body.length >= 6) {
      const n = parseInt(body.slice(0, 6), 16);
      if (Number.isFinite(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
  }
  const m = s.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (m) return [Number(m[1]) || 0, Number(m[2]) || 0, Number(m[3]) || 0];
  return fallback.slice();
}

function rgbStr(r, g, b) {
  return `rgb(${clamp(Math.round(r), 0, 255)},${clamp(Math.round(g), 0, 255)},${clamp(Math.round(b), 0, 255)})`;
}

function rgbaStr(r, g, b, a) {
  return `rgba(${clamp(Math.round(r), 0, 255)},${clamp(Math.round(g), 0, 255)},${clamp(Math.round(b), 0, 255)},${clamp01(a).toFixed(3)})`;
}

function mixRGB(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/**
 * Precomputed padded seamless periodic 2D value-noise lattice (quintic Hermite smooth).
 */
function createPeriodicNoiseGrid(px, py, seed) {
  const stride = px + 1;
  const table = new Float32Array(stride * (py + 1));
  for (let y = 0; y < py; y++) {
    const rowOff = y * stride;
    for (let x = 0; x < px; x++) {
      table[rowOff + x] = hash2i(x, y, seed);
    }
    table[rowOff + px] = table[rowOff];
  }
  const lastRow = py * stride;
  for (let x = 0; x <= px; x++) {
    table[lastRow + x] = table[x];
  }

  const isPow2X = (px & (px - 1)) === 0;
  const isPow2Y = (py & (py - 1)) === 0;
  const mx = px - 1;
  const my = py - 1;

  function sample(u, v) {
    const x = u * px;
    const y = v * py;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const ix0 = isPow2X ? (x0 & mx) : ((x0 % px) + px) % px;
    const iy0 = isPow2Y ? (y0 & my) : ((y0 % py) + py) % py;
    const idx = iy0 * stride + ix0;
    const n00 = table[idx];
    const n01 = table[idx + stride];
    const nx0 = n00 + (table[idx + 1] - n00) * sx;
    const nx1 = n01 + (table[idx + stride + 1] - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  return { px, py, mx, my, stride, table, isPow2X, isPow2Y, sample };
}

function createPeriodicFBM(basePx, basePy, octaves, gain, seed, ridged = false) {
  const grids = new Array(octaves);
  const weights = new Float32Array(octaves);
  let amp = 0.5;
  let norm = 0;
  let px = basePx;
  let py = basePy;
  const seedStep = ridged ? 131 : 97;

  for (let o = 0; o < octaves; o++) {
    grids[o] = createPeriodicNoiseGrid(px, py, seed + o * seedStep);
    weights[o] = amp;
    norm += amp;
    amp *= gain;
    px <<= 1;
    py <<= 1;
  }
  const invNorm = 1 / norm;
  for (let o = 0; o < octaves; o++) weights[o] *= invNorm;

  const allPow2 = grids.every((g) => g.isPow2X && g.isPow2Y);
  if (allPow2 && !ridged) {
    return function sampleFBM(u, v) {
      let sum = 0;
      for (let o = 0; o < octaves; o++) {
        const g = grids[o];
        const x = u * g.px;
        const y = v * g.py;
        const x0 = Math.floor(x);
        const y0 = Math.floor(y);
        const fx = x - x0;
        const fy = y - y0;
        const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
        const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
        const idx = (y0 & g.my) * g.stride + (x0 & g.mx);
        const t = g.table;
        const n00 = t[idx];
        const n01 = t[idx + g.stride];
        const nx0 = n00 + (t[idx + 1] - n00) * sx;
        const nx1 = n01 + (t[idx + g.stride + 1] - n01) * sx;
        sum += weights[o] * (nx0 + (nx1 - nx0) * sy);
      }
      return sum;
    };
  }
  if (allPow2 && ridged) {
    return function sampleRidged(u, v) {
      let sum = 0;
      for (let o = 0; o < octaves; o++) {
        const g = grids[o];
        const x = u * g.px;
        const y = v * g.py;
        const x0 = Math.floor(x);
        const y0 = Math.floor(y);
        const fx = x - x0;
        const fy = y - y0;
        const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
        const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
        const idx = (y0 & g.my) * g.stride + (x0 & g.mx);
        const t = g.table;
        const n00 = t[idx];
        const n01 = t[idx + g.stride];
        const nx0 = n00 + (t[idx + 1] - n00) * sx;
        const nx1 = n01 + (t[idx + g.stride + 1] - n01) * sx;
        const n = nx0 + (nx1 - nx0) * sy;
        const r = 1 - Math.abs(n * 2 - 1);
        sum += weights[o] * r * r;
      }
      return sum;
    };
  }
  return function sampleGeneric(u, v) {
    let sum = 0;
    for (let o = 0; o < octaves; o++) {
      let n = grids[o].sample(u, v);
      if (ridged) {
        const r = 1 - Math.abs(n * 2 - 1);
        n = r * r;
      }
      sum += weights[o] * n;
    }
    return sum;
  };
}

/**
 * Convert a scalar heightfield (Float32Array in [0, 1]) into an OpenGL / Three.js
 * tangent-space normal map canvas via a 3x3 Sobel kernel.
 */
function heightFieldToNormalCanvas(heightField, w, h, strength = 2.8, wrap = true) {
  const out = makeCanvas(w, h);
  const octx = out.getContext('2d');
  const outImg = octx.createImageData(w, h);
  const dst = outImg.data;
  const scale = (Number.isFinite(strength) ? clamp(strength, 0.1, 14.0) : 2.8) * 0.25;

  for (let y = 0; y < h; y++) {
    const ym = wrap ? (y === 0 ? h - 1 : y - 1) : (y === 0 ? 0 : y - 1);
    const yp = wrap ? (y === h - 1 ? 0 : y + 1) : (y === h - 1 ? h - 1 : y + 1);
    const rowM = ym * w;
    const rowC = y * w;
    const rowP = yp * w;

    for (let x = 0; x < w; x++) {
      const xm = wrap ? (x === 0 ? w - 1 : x - 1) : (x === 0 ? 0 : x - 1);
      const xp = wrap ? (x === w - 1 ? 0 : x + 1) : (x === w - 1 ? w - 1 : x + 1);

      const tl = heightField[rowM + xm];
      const tm = heightField[rowM + x];
      const tr = heightField[rowM + xp];
      const ml = heightField[rowC + xm];
      const mr = heightField[rowC + xp];
      const bl = heightField[rowP + xm];
      const bm = heightField[rowP + x];
      const br = heightField[rowP + xp];

      const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const gy = (bl + 2 * bm + br) - (tl + 2 * tm + tr);

      let nx = -gx * scale;
      let ny = gy * scale;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const p = (rowC + x) << 2;
      dst[p] = (nx * 127.5 + 127.5 + 0.5) | 0;
      dst[p + 1] = (ny * 127.5 + 127.5 + 0.5) | 0;
      dst[p + 2] = (nz * 127.5 + 127.5 + 0.5) | 0;
      dst[p + 3] = 255;
    }
  }
  octx.putImageData(outImg, 0, 0);
  return out;
}

function heightFieldToBumpCanvas(heightField, w, h, contrast = 1.0) {
  const out = makeCanvas(w, h);
  const octx = out.getContext('2d');
  const outImg = octx.createImageData(w, h);
  const dst = outImg.data;
  const n = w * h;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += heightField[i];
  const mean = n > 0 ? sum / n : 0.5;
  const gain = Number.isFinite(contrast) ? clamp(contrast, 0.1, 6.0) : 1.0;

  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const v = (clamp01(0.5 + (heightField[i] - mean) * gain) * 255 + 0.5) | 0;
    dst[p] = v;
    dst[p + 1] = v;
    dst[p + 2] = v;
    dst[p + 3] = 255;
  }
  octx.putImageData(outImg, 0, 0);
  return out;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function createWorldTextureLibrary(THREE, maxAniso = 8) {
  const created = [];
  const cache = Object.create(null);
  const pbrEntryCache = Object.create(null);
  let disposed = false;
  const defaultAniso = Math.min(8, Math.max(1, Number(maxAniso) || 8));

  function toTex(
    canvas,
    { repeat = true, srgb = true, rx = 1, ry = 1, linearFilter = false, anisotropy = defaultAniso } = {}
  ) {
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
    } else if (!srgb && 'NoColorSpace' in THREE) {
      tex.colorSpace = THREE.NoColorSpace;
    }
    if (linearFilter) {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
    }
    tex.anisotropy = Math.min(8, Math.max(1, Number(anisotropy) || defaultAniso));
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  }

  /**
   * Safely attach paired PBR channel textures onto `tex.userData` while preserving
   * `JSON.stringify` safety inside Three.js `Texture.copy()` and propagating live
   * texture references across `.clone()` calls.
   */
  function attachPbrUserData(tex, channels = {}) {
    if (!tex) return tex;
    const ud = {};
    if (channels.normalMap) ud.normalMap = channels.normalMap;
    if (channels.roughnessMap) ud.roughnessMap = channels.roughnessMap;
    if (channels.bumpMap) ud.bumpMap = channels.bumpMap;
    if (channels.emissiveMap) ud.emissiveMap = channels.emissiveMap;
    if (channels.pbrKey) ud.pbrKey = channels.pbrKey;
    if (Number.isFinite(channels.normalScale)) ud.normalScale = channels.normalScale;
    Object.defineProperty(ud, 'toJSON', {
      value() {
        return ud.pbrKey ? { pbrKey: ud.pbrKey } : {};
      },
      enumerable: false,
      configurable: true,
    });
    tex.userData = ud;
    const baseClone = THREE.CanvasTexture && THREE.CanvasTexture.prototype && THREE.CanvasTexture.prototype.clone;
    if (typeof baseClone === 'function') {
      tex.clone = function cloneWithPbr() {
        const cloned = baseClone.call(this);
        attachPbrUserData(cloned, ud);
        return cloned;
      };
    }
    return tex;
  }

  function cached(key, builder) {
    if (!(key in cache)) cache[key] = builder();
    return cache[key];
  }

  function canvasToHeightField(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    const sctx = canvas.getContext('2d', { willReadFrequently: true });
    const data = sctx.getImageData(0, 0, w, h).data;
    const n = w * h;
    const field = new Float32Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      field[i] = (data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114) / 255;
    }
    return field;
  }

  // =========================================================================
  // 1. Wet Gothic Cobblestone / Courtyard Paving (12x8 aligned w/ PBR cobble)
  // =========================================================================
  function buildCobbleSuite() {
    const sz = 512;
    const invSz = 1 / sz;
    const mapC = makeCanvas(sz, sz);
    const mapCtx = mapC.getContext('2d');
    const mapImg = mapCtx.createImageData(sz, sz);
    const mapDst = mapImg.data;

    const roughC = makeCanvas(sz, sz);
    const roughCtx = roughC.getContext('2d');
    const roughImg = roughCtx.createImageData(sz, sz);
    const roughDst = roughImg.data;

    const height = new Float32Array(sz * sz);

    const rows = 12;
    const cols = 8;
    const totalBlocks = rows * cols;
    const blockTone = new Float32Array(totalBlocks);
    const blockWarm = new Float32Array(totalBlocks);
    const blockElev = new Float32Array(totalBlocks);
    const blockWet = new Float32Array(totalBlocks);
    const blockRound = new Float32Array(totalBlocks);
    for (let i = 0; i < totalBlocks; i++) {
      blockTone[i] = (hash2i(i, 3, 104729) - 0.5) * 44;
      blockWarm[i] = (hash2i(i, 11, 104729) - 0.35) * 20;
      blockElev[i] = (hash2i(i, 19, 104729) - 0.5) * 0.12;
      blockWet[i] = hash2i(i, 29, 104729);
      blockRound[i] = 0.20 + hash2i(i, 37, 104729) * 0.12;
    }

    const warpX = createPeriodicNoiseGrid(16, 16, 10111).sample;
    const warpY = createPeriodicNoiseGrid(16, 16, 10223).sample;
    const grainFBM = createPeriodicFBM(16, 16, 3, 0.54, 10331);
    const mossFBM = createPeriodicFBM(8, 8, 3, 0.56, 10453);
    const puddleFBM = createPeriodicFBM(4, 4, 3, 0.52, 10567);

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const wx = (warpX(u, v) - 0.5) * 0.011;
        const wy = (warpY(u, v) - 0.5) * 0.011;
        const uw = fract(u + wx);
        const vw = fract(v + wy);

        const rFloat = vw * rows;
        const row = Math.floor(rFloat) % rows;
        const lv = rFloat - Math.floor(rFloat);

        const rowShift = (row & 1) * 0.5;
        const cFloat = fract(uw + rowShift / cols) * cols;
        const col = Math.floor(cFloat) % cols;
        const lu = cFloat - Math.floor(cFloat);

        const bid = row * cols + col;

        // Signed distance to rounded cobblestone rectangle in cell-local [0,1]^2
        const halfX = 0.445;
        const halfY = 0.425;
        const rad = blockRound[bid];
        const dx = Math.abs(lu - 0.5) - (halfX - rad);
        const dy = Math.abs(lv - 0.5) - (halfY - rad);
        const qx = dx > 0 ? dx : 0;
        const qy = dy > 0 ? dy : 0;
        const sdf = Math.sqrt(qx * qx + qy * qy) + Math.min(Math.max(dx, dy), 0) - rad;

        // Smooth pillowed stone dome from edge (sdf=0) inward
        const cobbleMask = 1.0 - smoothstep(-0.065, 0.028, sdf);
        const innerDist = clamp01(-sdf / 0.36);
        const dome = Math.sqrt(clamp01(1.0 - (1.0 - innerDist) * (1.0 - innerDist)));

        const grain = grainFBM(u, v);
        const speck = hash2i(x, y, 10709);
        const mossN = mossFBM(u, v);
        const puddleN = puddleFBM(u, v);

        // Crevice moss tucked into sheltered mortar corners
        const crevice = 1.0 - cobbleMask;
        const mossMask = smoothstep(0.46, 0.74, crevice * (0.65 + mossN * 0.72)) * (1.0 - smoothstep(0.60, 0.76, puddleN));

        // Rain puddles accumulating in low mortar channels and broad damp pools
        const puddlePool = smoothstep(0.54, 0.72, puddleN + crevice * 0.16);
        const seamWater = crevice * smoothstep(0.38, 0.62, puddleN + 0.14);
        const wetFactor = clamp01(puddlePool * 0.92 + seamWater * 0.65 + blockWet[bid] * 0.22 * cobbleMask);

        // Heightfield: deep recessed mortar vs pillowed arched cobblestone crowns
        const mortarH = 0.12 + grain * 0.08 + mossMask * 0.09;
        const stoneCrown = 0.54 + dome * 0.34 + blockElev[bid] + (grain - 0.5) * 0.075 + (speck - 0.5) * 0.024;
        let hVal = lerp(mortarH, stoneCrown, cobbleMask);
        // Standing water flattens recessed pools into mirror plane
        hVal = lerp(hVal, Math.max(hVal, 0.26), puddlePool * crevice * 0.85);
        height[rowBase + x] = clamp01(hVal);

        // Directional 45-deg top-left bevel catchlight + bottom-right curved dome shadow
        const domeSlopeLight = clamp((0.46 - lu) * 0.55 + (0.44 - lv) * 0.65, -0.5, 0.55);
        const perimAO = smoothstep(-0.04, 0.14, -sdf);

        // Base wet Gothic granite/porphyry cobblestone albedo
        const baseV = 128 + blockTone[bid] + (grain - 0.5) * 26 + (speck - 0.5) * 14;
        let sr = baseV - 6 + blockWarm[bid] * 0.55;
        let sg = baseV + 1 + blockWarm[bid] * 0.22;
        let sb = baseV + 16 - blockWarm[bid] * 0.28;

        // Apply convex shading + perimeter contact AO + damp specular edge lift
        const shade = (0.74 + perimAO * 0.26) * (0.94 + domeSlopeLight * 0.24);
        sr *= shade;
        sg *= shade;
        sb *= shade;

        // Wet stone darkening (realistic physical wet albedo absorption)
        const wetDark = 1.0 - wetFactor * 0.22;
        sr *= wetDark;
        sg *= wetDark;
        sb *= lerp(wetDark, wetDark + 0.05, wetFactor);

        // Subtle cool sky specular kiss on upper dome ridge of wet stones
        const wetGlint = smoothstep(0.18, 0.52, domeSlopeLight) * cobbleMask * (0.12 + wetFactor * 0.26);
        sr = lerp(sr, 226, wetGlint);
        sg = lerp(sg, 238, wetGlint);
        sb = lerp(sb, 255, wetGlint);

        // Deep shadowed damp mortar & dark earth crevices
        let mr = 48 + grain * 22;
        let mg = 54 + grain * 22;
        let mb = 66 + grain * 24;
        if (seamWater > 0.05) {
          mr = lerp(mr, 36, seamWater * 0.6);
          mg = lerp(mg, 50, seamWater * 0.6);
          mb = lerp(mb, 72, seamWater * 0.6);
        }

        let r = lerp(mr, sr, cobbleMask);
        let g = lerp(mg, sg, cobbleMask);
        let b = lerp(mb, sb, cobbleMask);

        // Lush dark emerald-olive moss nestled into deep seams
        if (mossMask > 0.01) {
          r = lerp(r, 52 + grain * 22, mossMask * 0.82);
          g = lerp(g, 88 + grain * 30, mossMask * 0.82);
          b = lerp(b, 46 + grain * 18, mossMask * 0.82);
        }

        // Physical roughness: puddles 0.08..0.16, damp cobbles 0.28..0.52, dry seams/moss 0.86..0.94
        let rough = lerp(0.90, 0.56 - blockWet[bid] * 0.18 + (grain - 0.5) * 0.14, cobbleMask);
        rough = lerp(rough, 0.09 + grain * 0.06, clamp01(puddlePool * 0.92 + seamWater * 0.72));
        rough = lerp(rough, 0.92, mossMask * 0.85);
        const roughByte = (clamp01(rough) * 255 + 0.5) | 0;

        const p = (rowBase + x) << 2;
        mapDst[p] = clamp(r, 0, 255) | 0;
        mapDst[p + 1] = clamp(g, 0, 255) | 0;
        mapDst[p + 2] = clamp(b, 0, 255) | 0;
        mapDst[p + 3] = 255;

        roughDst[p] = roughByte;
        roughDst[p + 1] = roughByte;
        roughDst[p + 2] = roughByte;
        roughDst[p + 3] = 255;
      }
    }

    mapCtx.putImageData(mapImg, 0, 0);
    roughCtx.putImageData(roughImg, 0, 0);

    const normalCanvas = heightFieldToNormalCanvas(height, sz, sz, 4.4, true);
    const bumpCanvas = heightFieldToBumpCanvas(height, sz, sz, 1.15);

    const mapTex = toTex(mapC, { repeat: true, srgb: true });
    const roughnessTex = toTex(roughC, { repeat: true, srgb: false });
    const normalTex = toTex(normalCanvas, { repeat: true, srgb: false });
    const bumpTex = toTex(bumpCanvas, { repeat: true, srgb: false });

    attachPbrUserData(mapTex, {
      normalMap: normalTex,
      roughnessMap: roughnessTex,
      bumpMap: bumpTex,
      pbrKey: 'cobble',
      normalScale: 0.95,
    });

    pbrEntryCache.cobble = {
      bump: bumpTex,
      roughness: roughnessTex,
      normal: normalTex,
      _heightCanvas: null,
      _normalStrength: 4.4,
    };

    return {
      map: mapTex,
      roughnessMap: roughnessTex,
      normalMap: normalTex,
      bumpMap: bumpTex,
    };
  }

  function wetCobble() {
    return cached('wetCobble', buildCobbleSuite);
  }

  // =========================================================================
  // 2. Warm / Dark / Pale Hardwood Planks (10 planks, 1:1 aligned w/ walnut)
  // =========================================================================
  function getSharedPlankLayout() {
    return cached('_plankLayout10', () => {
      const planks = 10;
      const rng = mulberry32(63031);
      const joints = new Float32Array(planks);
      const grainFreq = new Float32Array(planks);
      const grainPhase = new Float32Array(planks);
      const toneShift = new Float32Array(planks);
      const knotU = new Float32Array(planks);
      const knotV = new Float32Array(planks);
      const hasKnot = new Uint8Array(planks);
      for (let i = 0; i < planks; i++) {
        joints[i] = 0.14 + ((i * 0.37 + rng() * 0.22) % 0.74);
        grainFreq[i] = 1.0 + Math.floor(rng() * 2); // integer period for seamless horizontal wrap!
        grainPhase[i] = rng() * Math.PI * 2;
        toneShift[i] = (rng() - 0.5) * 28;
        hasKnot[i] = rng() > 0.62 ? 1 : 0;
        knotU[i] = (joints[i] + 0.34 + rng() * 0.26) % 1.0;
        knotV[i] = 0.28 + rng() * 0.44;
      }
      return { planks, joints, grainFreq, grainPhase, toneShift, knotU, knotV, hasKnot };
    });
  }

  function buildWoodPlanksSuite(tone = 'warm', populatePbrOnly = false) {
    const sz = 512;
    const invSz = 1 / sz;
    const layout = getSharedPlankLayout();
    const { planks, joints, grainFreq, grainPhase, toneShift, knotU, knotV, hasKnot } = layout;

    const needPbr = !pbrEntryCache.walnut;
    const mapC = populatePbrOnly ? null : makeCanvas(sz, sz);
    const mapCtx = mapC ? mapC.getContext('2d') : null;
    const mapImg = mapCtx ? mapCtx.createImageData(sz, sz) : null;
    const mapDst = mapImg ? mapImg.data : null;

    const roughC = needPbr ? makeCanvas(sz, sz) : null;
    const roughCtx = roughC ? roughC.getContext('2d') : null;
    const roughImg = roughCtx ? roughCtx.createImageData(sz, sz) : null;
    const roughDst = roughImg ? roughImg.data : null;
    const height = needPbr ? new Float32Array(sz * sz) : null;

    const base =
      tone === 'dark'
        ? [72, 49, 35]
        : tone === 'pale'
          ? [188, 156, 118]
          : [136, 94, 62];

    const fiberFBM = createPeriodicFBM(4, 32, 3, 0.55, 7121);
    const finePore = createPeriodicNoiseGrid(16, 128, 7229).sample;
    const blotchFBM = createPeriodicFBM(4, 8, 2, 0.52, 7331);

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      const pFloat = v * planks;
      const pIdx = Math.floor(pFloat) % planks;
      const lv = pFloat - Math.floor(pFloat); // [0..1) inside plank

      const jU = joints[pIdx];
      const freq = grainFreq[pIdx];
      const phase = grainPhase[pIdx];
      const dTone = toneShift[pIdx];
      const kOn = hasKnot[pIdx];
      const kU = knotU[pIdx];
      const kV = knotV[pIdx];

      // Horizontal V-groove bevel seam between planks
      const edgeY = Math.min(lv, 1.0 - lv);
      const seamY = smoothstep(0.022, 0.088, edgeY);
      const topBevelHi = smoothstep(0.024, 0.055, lv) * (1.0 - smoothstep(0.055, 0.125, lv));
      const botBevelLo = smoothstep(0.024, 0.055, 1.0 - lv) * (1.0 - smoothstep(0.055, 0.135, 1.0 - lv));

      for (let x = 0; x < sz; x++) {
        const u = x * invSz;

        // Seamless distance to vertical butt-joint
        let djU = Math.abs(u - jU);
        if (djU > 0.5) djU = 1.0 - djU;
        const seamX = smoothstep(0.0028, 0.0095, djU);
        const plankMask = seamY * seamX;
        const jointAO = smoothstep(0.002, 0.024, djU);

        // Two paired hammered dark-bronze floor nails flanking each butt-joint
        let nailMask = 0;
        let nailRim = 0;
        let nailGlint = 0;
        if (djU > 0.012 && djU < 0.036) {
          for (const side of [-1, 1]) {
            let nu = fract(jU + side * 0.022);
            let ndx = u - nu;
            if (ndx > 0.5) ndx -= 1.0;
            if (ndx < -0.5) ndx += 1.0;
            for (const nv of [0.24, 0.76]) {
              const ndy = (lv - nv) / planks;
              const nr = Math.sqrt(ndx * ndx + ndy * ndy);
              if (nr < 0.0085) {
                const head = 1.0 - smoothstep(0.0036, 0.0054, nr);
                const halo = (1.0 - smoothstep(0.0042, 0.0082, nr)) * (1.0 - head);
                nailMask = Math.max(nailMask, head);
                nailRim = Math.max(nailRim, halo);
                if (head > 0.1) {
                  nailGlint = Math.max(nailGlint, clamp01(0.55 - (ndx * 90 + ndy * 110)) * head);
                }
              }
            }
          }
        }

        // Cathedral wood grain rings + subtle organic knot deflection
        let knotWarp = 0;
        let knotDark = 0;
        if (kOn) {
          let kuDx = u - kU;
          if (kuDx > 0.5) kuDx -= 1.0;
          if (kuDx < -0.5) kuDx += 1.0;
          const kuDy = (lv - kV) * 0.24;
          const kd = Math.sqrt(kuDx * kuDx + kuDy * kuDy);
          knotWarp = Math.exp(-kd * kd * 140.0) * 0.85;
          knotDark = Math.exp(-kd * kd * 360.0);
        }

        const fNoise = fiberFBM(u, v + pIdx * 0.13);
        const pore = finePore(u, v);
        const blotch = blotchFBM(u + pIdx * 0.17, v);

        const cathedralWave = Math.sin((u * freq * Math.PI * 2.0) + phase) * 0.42;
        const ringVal = Math.sin((lv * 18.0 + cathedralWave * 3.4 + (fNoise - 0.5) * 4.8 + knotWarp * 6.5));
        const ringBand = smoothstep(-0.35, 0.72, ringVal);
        const fineStreak = smoothstep(0.32, 0.76, pore);
        const darkPore = pore < 0.18 ? (0.18 - pore) * 3.8 : 0;

        if (needPbr) {
          let hVal =
            0.70 +
            (ringBand - 0.5) * 0.075 +
            (fineStreak - 0.5) * 0.045 -
            darkPore * 0.045 -
            knotDark * 0.06;
          hVal = lerp(0.16, hVal, plankMask);
          hVal = lerp(hVal, 0.52, nailRim * 0.65);
          hVal = lerp(hVal, 0.88, nailMask * 0.85);
          height[rowBase + x] = clamp01(hVal);

          let rough = 0.41 + (1.0 - ringBand) * 0.12 + darkPore * 0.18 + (blotch - 0.5) * 0.08;
          rough = lerp(0.91, rough, plankMask);
          rough = lerp(rough, 0.24, nailMask * 0.9);
          const rb = (clamp01(rough) * 255 + 0.5) | 0;
          const p = (rowBase + x) << 2;
          roughDst[p] = rb;
          roughDst[p + 1] = rb;
          roughDst[p + 2] = rb;
          roughDst[p + 3] = 255;
        }

        if (mapDst) {
          const grainMod = (ringBand - 0.5) * 24 + (fineStreak - 0.5) * 10 - darkPore * 26 + (blotch - 0.5) * 14;
          let r = base[0] + dTone + grainMod * 1.05;
          let g = base[1] + dTone * 0.78 + grainMod * 0.82;
          let b = base[2] + dTone * 0.58 + grainMod * 0.60;

          // Knot heartwood darkening
          r = lerp(r, base[0] * 0.42, knotDark * 0.8);
          g = lerp(g, base[1] * 0.36, knotDark * 0.8);
          b = lerp(b, base[2] * 0.32, knotDark * 0.8);

          // Chamfered plank edge catchlight + bottom bevel shadow + butt-joint AO
          r += topBevelHi * 24 - botBevelLo * 22;
          g += topBevelHi * 19 - botBevelLo * 18;
          b += topBevelHi * 13 - botBevelLo * 14;

          const aoShade = (0.76 + jointAO * 0.24) * (0.78 + seamY * 0.22);
          r *= aoShade;
          g *= aoShade;
          b *= aoShade;

          // Deep recessed dark plank seams
          r = lerp(base[0] * 0.22, r, plankMask);
          g = lerp(base[1] * 0.19, g, plankMask);
          b = lerp(base[2] * 0.16, b, plankMask);

          // Countersunk halo & antique dark bronze nail head
          if (nailRim > 0.01) {
            r *= 1.0 - nailRim * 0.45;
            g *= 1.0 - nailRim * 0.45;
            b *= 1.0 - nailRim * 0.45;
          }
          if (nailMask > 0.01) {
            const nr = 62 + nailGlint * 105;
            const ng = 48 + nailGlint * 76;
            const nb = 34 + nailGlint * 44;
            r = lerp(r, nr, nailMask);
            g = lerp(g, ng, nailMask);
            b = lerp(b, nb, nailMask);
          }

          const p = (rowBase + x) << 2;
          mapDst[p] = clamp(r, 0, 255) | 0;
          mapDst[p + 1] = clamp(g, 0, 255) | 0;
          mapDst[p + 2] = clamp(b, 0, 255) | 0;
          mapDst[p + 3] = 255;
        }
      }
    }

    if (needPbr) {
      roughCtx.putImageData(roughImg, 0, 0);
      const normalCanvas = heightFieldToNormalCanvas(height, sz, sz, 3.4, true);
      const bumpCanvas = heightFieldToBumpCanvas(height, sz, sz, 1.1);
      pbrEntryCache.walnut = {
        bump: toTex(bumpCanvas, { repeat: true, srgb: false }),
        roughness: toTex(roughC, { repeat: true, srgb: false }),
        normal: toTex(normalCanvas, { repeat: true, srgb: false }),
        _heightCanvas: null,
        _normalStrength: 3.4,
      };
    }

    if (populatePbrOnly) return pbrEntryCache.walnut;

    mapCtx.putImageData(mapImg, 0, 0);
    const mapTex = toTex(mapC, { repeat: true, srgb: true });
    const entry = pbrEntryCache.walnut;
    attachPbrUserData(mapTex, {
      normalMap: entry.normal,
      roughnessMap: entry.roughness,
      bumpMap: entry.bump,
      pbrKey: 'walnut',
      normalScale: 0.78,
    });
    return {
      map: mapTex,
      normalMap: entry.normal,
      roughnessMap: entry.roughness,
      bumpMap: entry.bump,
    };
  }

  function woodPlanks(tone = 'warm') {
    return cached('woodPlanks_' + tone, () => buildWoodPlanksSuite(tone, false));
  }

  // =========================================================================
  // 3. Sainte-Chapelle Jewel-Grade Gothic Stained Glass Lancet (512x1024)
  // =========================================================================
  function getGlassMottleCanvas() {
    return cached('_glassMottleTile', () => {
      const sz = 128;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(sz, sz);
      const dst = img.data;
      const fbm = createPeriodicFBM(6, 6, 3, 0.54, 8821);
      const bubbleFBM = createPeriodicFBM(16, 16, 2, 0.5, 8923, true);
      for (let y = 0; y < sz; y++) {
        const v = y / sz;
        for (let x = 0; x < sz; x++) {
          const u = x / sz;
          const m = fbm(u, v);
          const bub = smoothstep(0.76, 0.94, bubbleFBM(u, v)) * 0.26;
          const val = clamp(128 + (m - 0.5) * 145 + bub * 75, 42, 224) | 0;
          const p = (y * sz + x) << 2;
          dst[p] = val;
          dst[p + 1] = val;
          dst[p + 2] = val;
          dst[p + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return c;
    });
  }

  function stainedGlass(theme = 'cobalt') {
    return cached('stainedGlass_' + theme, () => {
      const w = 512;
      const h = 1024;
      const mapC = makeCanvas(w, h);
      const emisC = makeCanvas(w, h);
      const heightC = makeCanvas(w, h);
      const roughC = makeCanvas(w, h);
      const mottle = getGlassMottleCanvas();

      // [deepEdge, midGem, brightCore, accentCyanOrGold, goldCore, rubyOrVioletAccent]
      const palettes = {
        cobalt: [
          ['#0b216b', '#1b58e8', '#78c6ff'],
          ['#132a7a', '#2b6ef6', '#a8e4ff'],
          ['#0b4c7a', '#1ca8eb', '#c8f6ff'],
          ['#281e78', '#5b4ee6', '#b8b8ff'],
          ['#8a4508', '#e89a1c', '#fff3b8'],
          ['#6e0f2b', '#c82048', '#ff9ab0'],
        ],
        crimson: [
          ['#5e0a16', '#c81d2c', '#ff9488'],
          ['#7a180a', '#e8481e', '#ffc27a'],
          ['#8c4a08', '#f2a418', '#fff4b5'],
          ['#3a146b', '#6d3be0', '#cbb8ff'],
          ['#0e2e7c', '#2668e8', '#98d4ff'],
          ['#6c0c34', '#d4266a', '#ffadc8'],
        ],
        frost: [
          ['#07356e', '#1484d8', '#b8f0ff'],
          ['#0c4f8a', '#30b8f4', '#e4fbff'],
          ['#192f7c', '#3c78f2', '#c2dcff'],
          ['#2c247c', '#6c64e8', '#dcd8ff'],
          ['#0c6882', '#3ce0eb', '#f0ffff'],
          ['#7d5a16', '#e8bc54', '#fff7d4'],
        ],
        emerald: [
          ['#063b2a', '#0f8c5c', '#88f4c4'],
          ['#094c48', '#14a88e', '#a8fce8'],
          ['#0d3578', '#2474e6', '#a8d8ff'],
          ['#7a4c08', '#e6a624', '#fff2b0'],
          ['#165424', '#38b852', '#c8ffbe'],
          ['#1a2b6e', '#4c66d8', '#c6d6ff'],
        ],
        starry: [
          ['#0b0e3c', '#203298', '#82a8ff'],
          ['#181252', '#4238c8', '#b8b4ff'],
          ['#0a2868', '#1e72e6', '#9ee6ff'],
          ['#7d4a08', '#f0ad22', '#fff6c2'],
          ['#301668', '#7448e0', '#dfccff'],
          ['#0e4a78', '#30b0eb', '#ccf5ff'],
        ],
      };
      const pal = palettes[theme] || palettes.cobalt;

      function tracePointedLancet(ctx, x0, x1, topY, springY, botY) {
        const midX = (x0 + x1) * 0.5;
        const hw = (x1 - x0) * 0.5;
        const rise = Math.max(8, springY - topY);
        const R = (hw * hw + rise * rise) / (2 * hw);
        const rCx = x1 - R;
        const lCx = x0 + R;
        const aL = Math.atan2(topY - springY, midX - lCx);
        const aR = Math.atan2(topY - springY, midX - rCx);
        ctx.beginPath();
        ctx.moveTo(x0, botY);
        ctx.lineTo(x0, springY);
        ctx.arc(lCx, springY, R, Math.PI, aL, false);
        ctx.arc(rCx, springY, R, aR, 0, false);
        ctx.lineTo(x1, botY);
        ctx.closePath();
      }

      function fillJewel(ctx, cx, cy, rad, trio, isEmis) {
        const g = ctx.createRadialGradient(cx, cy, Math.max(1, rad * 0.08), cx, cy, Math.max(2, rad));
        if (isEmis) {
          g.addColorStop(0.0, trio[2]);
          g.addColorStop(0.55, trio[1]);
          g.addColorStop(1.0, trio[0]);
        } else {
          g.addColorStop(0.0, trio[2]);
          g.addColorStop(0.45, trio[1]);
          g.addColorStop(0.88, trio[0]);
          g.addColorStop(1.0, '#070c18');
        }
        ctx.fillStyle = g;
        ctx.fill();
      }

      function renderPass(canvas, mode) {
        // mode: 'map' | 'emis' | 'height' | 'rough'
        const ctx = canvas.getContext('2d');
        const rng = mulberry32(theme.split('').reduce((a, ch) => a * 37 + ch.charCodeAt(0), 503));
        const isMap = mode === 'map';
        const isEmis = mode === 'emis';
        const isHeight = mode === 'height';
        const isRough = mode === 'rough';

        const leadCol = isEmis ? '#000000' : isHeight ? '#ebebe8' : isRough ? '#a6a6a6' : '#070a12';
        const heavyLeadCol = isEmis ? '#000000' : isHeight ? '#ffffff' : isRough ? '#bcbbbb' : '#0b101c';
        const stoneCol = isEmis ? '#000000' : isHeight ? '#f4f4f4' : isRough ? '#d8d8d8' : '#182032';

        // Outer frame spandrel backing
        ctx.fillStyle = stoneCol;
        ctx.fillRect(0, 0, w, h);

        // Helper for glass pane fill depending on pass
        function paintPane(cx, cy, rad, trio) {
          if (isHeight) {
            const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, Math.max(2, rad));
            g.addColorStop(0, '#7c7c7c');
            g.addColorStop(1, '#585858');
            ctx.fillStyle = g;
            ctx.fill();
          } else if (isRough) {
            ctx.fillStyle = '#242424';
            ctx.fill();
          } else {
            fillJewel(ctx, cx, cy, rad, trio, isEmis);
          }
        }

        // Clip inside main outer Gothic pointed arch
        ctx.save();
        tracePointedLancet(ctx, 18, w - 18, 16, 326, h - 18);
        ctx.clip();

        // Rich deep cobalt/theme background glass fill
        paintPane(w * 0.5, h * 0.36, h * 0.56, pal[0]);

        // --- A. Upper Gothic Tracery Head & Apex Rosette (y = 16..340) ---
        const rCx = w * 0.5;
        const rCy = 192;
        const roseR = 114;

        // Flanking upper spandrel trefoil/leaf lancet cusps
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(rCx + side * 66, 86);
          ctx.quadraticCurveTo(rCx + side * 144, 128, rCx + side * 168, 226);
          ctx.quadraticCurveTo(rCx + side * 134, 294, rCx + side * 112, 316);
          ctx.quadraticCurveTo(rCx + side * 96, 228, rCx + side * 52, 134);
          ctx.closePath();
          paintPane(rCx + side * 118, 198, 96, pal[2]);
          ctx.strokeStyle = leadCol;
          ctx.lineWidth = 5;
          ctx.stroke();

          // Small glowing quatrefoil oculus tucked above each sub-lancet
          const ox = rCx + side * 138;
          const oy = 308;
          ctx.beginPath();
          ctx.arc(ox, oy, 30, 0, Math.PI * 2);
          paintPane(ox, oy, 30, pal[4]);
          ctx.strokeStyle = heavyLeadCol;
          ctx.lineWidth = 6;
          ctx.stroke();

          // Inner quatrefoil petals
          for (let q = 0; q < 4; q++) {
            const qa = (q / 4) * Math.PI * 2 + Math.PI * 0.25;
            const qx = ox + Math.cos(qa) * 12;
            const qy = oy + Math.sin(qa) * 12;
            ctx.beginPath();
            ctx.arc(qx, qy, 9, 0, Math.PI * 2);
            paintPane(qx, qy, 10, pal[1]);
            ctx.strokeStyle = leadCol;
            ctx.lineWidth = 2.4;
            ctx.stroke();
          }
        }

        // Apex pointed crown diamond above rose
        ctx.beginPath();
        ctx.moveTo(rCx, 24);
        ctx.lineTo(rCx + 42, 68);
        ctx.lineTo(rCx, 94);
        ctx.lineTo(rCx - 42, 68);
        ctx.closePath();
        paintPane(rCx, 62, 42, pal[4]);
        ctx.strokeStyle = heavyLeadCol;
        ctx.lineWidth = 5;
        ctx.stroke();

        // Grand 12-petal Sainte-Chapelle Apex Rosette
        ctx.beginPath();
        ctx.arc(rCx, rCy, roseR, 0, Math.PI * 2);
        paintPane(rCx, rCy, roseR, pal[0]);

        for (let i = 0; i < 12; i++) {
          const a0 = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
          const a1 = ((i + 1) / 12) * Math.PI * 2 - Math.PI * 0.5;
          const aMid = (a0 + a1) * 0.5;
          // Outer scalloped ring
          ctx.beginPath();
          ctx.arc(rCx, rCy, roseR - 4, a0, a1, false);
          ctx.arc(rCx, rCy, 56, a1, a0, true);
          ctx.closePath();
          const gx = rCx + Math.cos(aMid) * 84;
          const gy = rCy + Math.sin(aMid) * 84;
          paintPane(gx, gy, 44, pal[(i % 3 === 0) ? 4 : (i % 2 === 0 ? 2 : 1)]);
          ctx.strokeStyle = leadCol;
          ctx.lineWidth = 4.0;
          ctx.stroke();

          // Pointed Gothic trefoil cusp inside each petal
          const tipX = rCx + Math.cos(aMid) * (roseR - 10);
          const tipY = rCy + Math.sin(aMid) * (roseR - 10);
          const lX = rCx + Math.cos(a0 + 0.06) * 68;
          const lY = rCy + Math.sin(a0 + 0.06) * 68;
          const pX = rCx + Math.cos(a1 - 0.06) * 68;
          const pY = rCy + Math.sin(a1 - 0.06) * 68;
          ctx.beginPath();
          ctx.moveTo(lX, lY);
          ctx.quadraticCurveTo(rCx + Math.cos(aMid - 0.08) * 90, rCy + Math.sin(aMid - 0.08) * 90, tipX, tipY);
          ctx.quadraticCurveTo(rCx + Math.cos(aMid + 0.08) * 90, rCy + Math.sin(aMid + 0.08) * 90, pX, pY);
          ctx.strokeStyle = leadCol;
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }

        // Inner 8-pointed star crystal core
        ctx.beginPath();
        ctx.arc(rCx, rCy, 56, 0, Math.PI * 2);
        paintPane(rCx, rCy, 56, pal[3]);
        ctx.strokeStyle = heavyLeadCol;
        ctx.lineWidth = 4.5;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
          const rr = (i & 1) === 0 ? 52 : 22;
          const sx = rCx + Math.cos(a) * rr;
          const sy = rCy + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        paintPane(rCx, rCy, 48, pal[4]);
        ctx.strokeStyle = leadCol;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(rCx, rCy, 18, 0, Math.PI * 2);
        paintPane(rCx, rCy, 18, ['#8cd8ff', '#dcf8ff', '#ffffff']);
        ctx.strokeStyle = leadCol;
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Heavy rosette ring frame
        ctx.beginPath();
        ctx.arc(rCx, rCy, roseR, 0, Math.PI * 2);
        ctx.strokeStyle = heavyLeadCol;
        ctx.lineWidth = 9;
        ctx.stroke();

        // --- B. Twin Lower Pointed Sub-Lancets (y = 336..996) ---
        const lancets = [
          { x0: 30, x1: 244 },
          { x0: 268, x1: 482 },
        ];
        const stepX = 34;
        const stepY = 42;

        for (const lan of lancets) {
          const lMid = (lan.x0 + lan.x1) * 0.5;
          ctx.save();
          tracePointedLancet(ctx, lan.x0, lan.x1, 338, 434, h - 28);
          ctx.clip();

          // Jewel diamond-quarry mosaic background
          for (let row = 0; row < 18; row++) {
            const cy = 338 + row * stepY;
            const offX = (row & 1) ? stepX * 0.5 : 0;
            for (let cx = lan.x0 - stepX; cx <= lan.x1 + stepX; cx += stepX) {
              const px = cx + offX;
              const isEdgeBand = px < lan.x0 + 26 || px > lan.x1 - 26;
              const rPick = rng();
              let trio;
              if (isEdgeBand) {
                trio = (row & 1) ? pal[4] : pal[5];
              } else if (Math.abs(px - lMid) < 22 && row % 3 === 0) {
                trio = pal[2];
              } else {
                trio = pal[rPick > 0.65 ? 1 : rPick > 0.3 ? 0 : 3];
              }
              ctx.beginPath();
              ctx.moveTo(px, cy - stepY * 0.54);
              ctx.lineTo(px + stepX * 0.54, cy);
              ctx.lineTo(px, cy + stepY * 0.54);
              ctx.lineTo(px - stepX * 0.54, cy);
              ctx.closePath();
              paintPane(px, cy, stepY * 0.68, trio);
              ctx.strokeStyle = leadCol;
              ctx.lineWidth = 2.6;
              ctx.stroke();
            }
          }

          // Three stacked Sainte-Chapelle quatrefoil / lozenge story medallions per lancet
          for (let m = 0; m < 3; m++) {
            const my = 500 + m * 184;
            // Outer scalloped quatrefoil halo
            ctx.beginPath();
            for (let q = 0; q < 4; q++) {
              const qa = (q / 4) * Math.PI * 2;
              const qx = lMid + Math.cos(qa) * 34;
              const qy = my + Math.sin(qa) * 34;
              ctx.moveTo(qx + 30, qy);
              ctx.arc(qx, qy, 30, 0, Math.PI * 2);
            }
            paintPane(lMid, my, 66, m === 1 ? pal[4] : pal[5]);
            ctx.strokeStyle = heavyLeadCol;
            ctx.lineWidth = 4.2;
            ctx.stroke();

            // Inner glowing diamond jewel core
            ctx.beginPath();
            ctx.moveTo(lMid, my - 46);
            ctx.lineTo(lMid + 36, my);
            ctx.lineTo(lMid, my + 46);
            ctx.lineTo(lMid - 36, my);
            ctx.closePath();
            paintPane(lMid, my, 46, m === 1 ? pal[2] : pal[4]);
            ctx.strokeStyle = leadCol;
            ctx.lineWidth = 3.4;
            ctx.stroke();

            // Inner star crystal cross
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const ka = (k / 8) * Math.PI * 2;
              const kr = (k & 1) === 0 ? 24 : 9;
              const kx = lMid + Math.cos(ka) * kr;
              const ky = my + Math.sin(ka) * kr;
              if (k === 0) ctx.moveTo(kx, ky); else ctx.lineTo(kx, ky);
            }
            ctx.closePath();
            paintPane(lMid, my, 24, ['#a8ecff', '#e4fbff', '#ffffff']);
            ctx.strokeStyle = leadCol;
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }

          // Cusped trefoil head inside top of each lancet
          ctx.strokeStyle = heavyLeadCol;
          ctx.lineWidth = 4.4;
          ctx.beginPath();
          ctx.arc(lMid - 42, 412, 42, Math.PI * 0.95, Math.PI * 1.85);
          ctx.arc(lMid, 376, 36, Math.PI * 1.15, Math.PI * 1.85);
          ctx.arc(lMid + 42, 412, 42, Math.PI * 1.15, Math.PI * 2.05);
          ctx.stroke();

          ctx.restore();

          // Heavy Gothic sub-lancet mullion border
          tracePointedLancet(ctx, lan.x0, lan.x1, 338, 434, h - 28);
          ctx.strokeStyle = heavyLeadCol;
          ctx.lineWidth = 9;
          ctx.stroke();
        }

        // Antique mouth-blown glass mottling ONLY on glass (drawn BEFORE final black lead pass!)
        if (isMap || isEmis) {
          ctx.save();
          ctx.globalCompositeOperation = 'overlay';
          ctx.globalAlpha = isEmis ? 0.24 : 0.30;
          for (let ty = 0; ty < h; ty += 128) {
            for (let tx = 0; tx < w; tx += 128) {
              ctx.drawImage(mottle, tx, ty);
            }
          }
          ctx.restore();
        }

        // Crisp final iron saddle bars & central mullion (guarantees pure #000000 on emissive!)
        ctx.strokeStyle = heavyLeadCol;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, 312);
        ctx.lineTo(w * 0.5, h);
        ctx.stroke();

        ctx.lineWidth = 7;
        for (const barY of [432, 592, 776, 956]) {
          ctx.beginPath();
          ctx.moveTo(16, barY);
          ctx.lineTo(w - 16, barY);
          ctx.stroke();
        }

        // Re-stroke lancet borders & rosette ring so mottle never lightens lead above pure black
        for (const lan of lancets) {
          tracePointedLancet(ctx, lan.x0, lan.x1, 338, 434, h - 28);
          ctx.strokeStyle = heavyLeadCol;
          ctx.lineWidth = 8.5;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(rCx, rCy, roseR, 0, Math.PI * 2);
        ctx.strokeStyle = heavyLeadCol;
        ctx.lineWidth = 9.5;
        ctx.stroke();

        ctx.restore();

        // Outer heavy pointed arch molding (pure black on emissive, carved dark stone on map)
        tracePointedLancet(ctx, 18, w - 18, 16, 326, h - 18);
        ctx.strokeStyle = heavyLeadCol;
        ctx.lineWidth = 16;
        ctx.stroke();

        if (isMap) {
          tracePointedLancet(ctx, 10, w - 10, 9, 326, h - 10);
          ctx.strokeStyle = 'rgba(236, 200, 118, 0.52)';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }

      renderPass(mapC, 'map');
      renderPass(emisC, 'emis');
      renderPass(heightC, 'height');
      renderPass(roughC, 'rough');

      const hField = canvasToHeightField(heightC);
      const normalC = heightFieldToNormalCanvas(hField, w, h, 3.6, false);
      const bumpC = heightFieldToBumpCanvas(hField, w, h, 1.0);

      const mapTex = toTex(mapC, { repeat: false, srgb: true });
      const emisTex = toTex(emisC, { repeat: false, srgb: true });
      const normalTex = toTex(normalC, { repeat: false, srgb: false });
      const roughTex = toTex(roughC, { repeat: false, srgb: false });
      const bumpTex = toTex(bumpC, { repeat: false, srgb: false });

      return attachPbrUserData(mapTex, {
        emissiveMap: emisTex,
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.72,
      });
    });
  }

  // =========================================================================
  // 4. Sainte-Chapelle Grand Gothic Rose Window (1024x1024)
  // =========================================================================
  function roseWindow(theme = 'cobalt') {
    return cached('roseWindow_' + theme, () => {
      const sz = 1024;
      const cx = sz * 0.5;
      const cy = sz * 0.5;
      const mapC = makeCanvas(sz, sz);
      const emisC = makeCanvas(sz, sz);
      const heightC = makeCanvas(sz, sz);
      const roughC = makeCanvas(sz, sz);
      const mottle = getGlassMottleCanvas();

      const palettes = {
        cobalt: [
          ['#0b226e', '#1a58eb', '#84d0ff'],
          ['#0b4d7c', '#24b2f2', '#d2f7ff'],
          ['#2c1d7c', '#6252e8', '#c6c0ff'],
          ['#8a4708', '#f0a620', '#fff5ba'],
          ['#700f2e', '#d62252', '#ff9db8'],
        ],
        gold: [
          ['#6e3206', '#d87a12', '#ffe99c'],
          ['#8a4c08', '#f4b024', '#fff7cc'],
          ['#5e0f1c', '#c82436', '#ff9c92'],
          ['#0d327c', '#2a74f0', '#a8dcff'],
          ['#785210', '#e6bd4e', '#fffbe0'],
        ],
        frost: [
          ['#083268', '#1888e0', '#c4f2ff'],
          ['#0e5288', '#38c4f8', '#ecfdff'],
          ['#1c2e7c', '#4c7ef4', '#cce0ff'],
          ['#32247a', '#786cf0', '#e4e0ff'],
          ['#865c14', '#ecc056', '#fff8d6'],
        ],
        crimson: [
          ['#5e0a16', '#cf1e2e', '#ff988a'],
          ['#823c08', '#f09c1e', '#fff2b2'],
          ['#3c1268', '#783ee2', '#d4beff'],
          ['#0e2e7c', '#286ce8', '#9ed6ff'],
          ['#6e0e38', '#dc2a72', '#ffb0cc'],
        ],
      };
      const pal = palettes[theme] || palettes.cobalt;

      function renderPass(canvas, mode) {
        const ctx = canvas.getContext('2d');
        const isMap = mode === 'map';
        const isEmis = mode === 'emis';
        const isHeight = mode === 'height';
        const isRough = mode === 'rough';

        if (isEmis) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, sz, sz);
        } else if (isHeight) {
          ctx.fillStyle = '#808080';
          ctx.fillRect(0, 0, sz, sz);
        } else if (isRough) {
          ctx.fillStyle = '#d0d0d0';
          ctx.fillRect(0, 0, sz, sz);
        } else {
          ctx.clearRect(0, 0, sz, sz);
        }

        const leadCol = isEmis ? '#000000' : isHeight ? '#e4e4e4' : isRough ? '#a0a0a0' : '#080c16';
        const stoneCol = isEmis ? '#000000' : isHeight ? '#ffffff' : isRough ? '#d2d2d2' : '#182236';

        function fillPane(px, py, rad, trio) {
          if (isHeight) {
            const g = ctx.createRadialGradient(px, py, 2, px, py, Math.max(4, rad));
            g.addColorStop(0, '#787878');
            g.addColorStop(1, '#525252');
            ctx.fillStyle = g;
            ctx.fill();
          } else if (isRough) {
            ctx.fillStyle = '#202020';
            ctx.fill();
          } else {
            const g = ctx.createRadialGradient(px, py, Math.max(2, rad * 0.08), px, py, Math.max(4, rad));
            g.addColorStop(0, trio[2]);
            g.addColorStop(0.52, trio[1]);
            g.addColorStop(1, trio[0]);
            ctx.fillStyle = g;
            ctx.fill();
          }
        }

        // Outer carved Gothic circular stone ring
        ctx.beginPath();
        ctx.arc(cx, cy, 496, 0, Math.PI * 2);
        ctx.fillStyle = stoneCol;
        ctx.fill();

        // Clip inside rose aperture
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, 462, 0, Math.PI * 2);
        ctx.clip();

        // Deep glowing sapphire backing
        ctx.beginPath();
        ctx.arc(cx, cy, 462, 0, Math.PI * 2);
        fillPane(cx, cy, 462, pal[0]);

        // Tier 4 (Outer 24-lobe trefoil tracery ring: r = 362..458)
        for (let i = 0; i < 24; i++) {
          const a0 = (i / 24) * Math.PI * 2 - Math.PI * 0.5;
          const a1 = ((i + 1) / 24) * Math.PI * 2 - Math.PI * 0.5;
          const aMid = (a0 + a1) * 0.5;
          const rIn = 362;
          const rOut = 456;
          ctx.beginPath();
          ctx.arc(cx, cy, rOut, a0, a1, false);
          ctx.arc(cx, cy, rIn, a1, a0, true);
          ctx.closePath();
          const gx = cx + Math.cos(aMid) * 408;
          const gy = cy + Math.sin(aMid) * 408;
          fillPane(gx, gy, 54, pal[(i % 4 === 0) ? 3 : (i % 4 === 2 ? 4 : (i % 2 === 1 ? 1 : 0))]);
          ctx.strokeStyle = leadCol;
          ctx.lineWidth = 6;
          ctx.stroke();

          // Miniature circular rose oculus inside each outer lobe
          const ox = cx + Math.cos(aMid) * 412;
          const oy = cy + Math.sin(aMid) * 412;
          ctx.beginPath();
          ctx.arc(ox, oy, 24, 0, Math.PI * 2);
          fillPane(ox, oy, 24, pal[(i % 2 === 0) ? 3 : 1]);
          ctx.strokeStyle = leadCol;
          ctx.lineWidth = 4.5;
          ctx.stroke();
        }

        // Tier 3 (Grand 12-petal Gothic cathedral spoke lancets: r = 212..362)
        for (let i = 0; i < 12; i++) {
          const a0 = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
          const a1 = ((i + 1) / 12) * Math.PI * 2 - Math.PI * 0.5;
          const aMid = (a0 + a1) * 0.5;

          ctx.beginPath();
          ctx.arc(cx, cy, 362, a0, a1, false);
          ctx.arc(cx, cy, 212, a1, a0, true);
          ctx.closePath();
          const gx = cx + Math.cos(aMid) * 288;
          const gy = cy + Math.sin(aMid) * 288;
          fillPane(gx, gy, 88, pal[(i % 3 === 0) ? 3 : (i % 3 === 1 ? 1 : 2)]);
          ctx.strokeStyle = stoneCol;
          ctx.lineWidth = 10;
          ctx.stroke();

          // Pointed trefoil lancet cusp & inner diamond medallion per spoke
          const tipX = cx + Math.cos(aMid) * 350;
          const tipY = cy + Math.sin(aMid) * 350;
          const b1X = cx + Math.cos(a0 + 0.06) * 224;
          const b1Y = cy + Math.sin(a0 + 0.06) * 224;
          const b2X = cx + Math.cos(a1 - 0.06) * 224;
          const b2Y = cy + Math.sin(a1 - 0.06) * 224;

          ctx.beginPath();
          ctx.moveTo(b1X, b1Y);
          ctx.quadraticCurveTo(cx + Math.cos(aMid - 0.12) * 308, cy + Math.sin(aMid - 0.12) * 308, tipX, tipY);
          ctx.quadraticCurveTo(cx + Math.cos(aMid + 0.12) * 308, cy + Math.sin(aMid + 0.12) * 308, b2X, b2Y);
          ctx.closePath();
          fillPane(gx, gy, 72, pal[(i % 2 === 0) ? 1 : 4]);
          ctx.strokeStyle = leadCol;
          ctx.lineWidth = 5.5;
          ctx.stroke();

          // Spandrel rosette jewel at spoke boundary
          const spX = cx + Math.cos(a0) * 336;
          const spY = cy + Math.sin(a0) * 336;
          ctx.beginPath();
          ctx.arc(spX, spY, 17, 0, Math.PI * 2);
          fillPane(spX, spY, 17, pal[3]);
          ctx.strokeStyle = leadCol;
          ctx.lineWidth = 4;
          ctx.stroke();
        }

        // Tier 2 (Inner 12-petal radiant rose arcade: r = 92..212)
        for (let i = 0; i < 12; i++) {
          const a0 = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
          const a1 = ((i + 1) / 12) * Math.PI * 2 - Math.PI * 0.5;
          const aMid = (a0 + a1) * 0.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 212, a0, a1, false);
          ctx.arc(cx, cy, 92, a1, a0, true);
          ctx.closePath();
          const gx = cx + Math.cos(aMid) * 152;
          const gy = cy + Math.sin(aMid) * 152;
          fillPane(gx, gy, 66, pal[(i % 2 === 0) ? 0 : 1]);
          ctx.strokeStyle = stoneCol;
          ctx.lineWidth = 8.5;
          ctx.stroke();

          // Glowing jewel teardrop inside inner petal
          const px = cx + Math.cos(aMid) * 156;
          const py = cy + Math.sin(aMid) * 156;
          ctx.beginPath();
          ctx.arc(px, py, 20, 0, Math.PI * 2);
          fillPane(px, py, 20, pal[3]);
          ctx.strokeStyle = leadCol;
          ctx.lineWidth = 3.6;
          ctx.stroke();
        }

        // Tier 1 (Central 12-Ray Cathedral Sun-Star Medallion: r = 0..92)
        ctx.beginPath();
        ctx.arc(cx, cy, 92, 0, Math.PI * 2);
        fillPane(cx, cy, 92, pal[2]);
        ctx.strokeStyle = stoneCol;
        ctx.lineWidth = 10;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 - Math.PI * 0.5;
          const rr = (i & 1) === 0 ? 86 : 38;
          const sx = cx + Math.cos(a) * rr;
          const sy = cy + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        fillPane(cx, cy, 82, pal[3]);
        ctx.strokeStyle = leadCol;
        ctx.lineWidth = 4.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        fillPane(cx, cy, 34, ['#9ce6ff', '#e4fbff', '#ffffff']);
        ctx.strokeStyle = leadCol;
        ctx.lineWidth = 5;
        ctx.stroke();

        // Antique hand-blown glass mottle over glass panes
        if (isMap || isEmis) {
          ctx.save();
          ctx.globalCompositeOperation = 'overlay';
          ctx.globalAlpha = isEmis ? 0.22 : 0.28;
          for (let ty = 0; ty < sz; ty += 128) {
            for (let tx = 0; tx < sz; tx += 128) {
              ctx.drawImage(mottle, tx, ty);
            }
          }
          ctx.restore();
        }

        // Final crisp concentric Gothic tracery rings & 12 major radial ribs (guarantees pure #000000 on emissive!)
        ctx.strokeStyle = stoneCol;
        for (const [rr, lw] of [[462, 18], [362, 14], [212, 12], [92, 10]]) {
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.arc(cx, cy, rr, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.lineWidth = 9;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 92, cy + Math.sin(a) * 92);
          ctx.lineTo(cx + Math.cos(a) * 462, cy + Math.sin(a) * 462);
          ctx.stroke();
        }
        ctx.restore();

        // Carved outer stone rim highlight bevel on diffuse map
        if (isMap) {
          ctx.strokeStyle = 'rgba(232, 240, 255, 0.28)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, 488, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(240, 201, 117, 0.45)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, 466, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      renderPass(mapC, 'map');
      renderPass(emisC, 'emis');
      renderPass(heightC, 'height');
      renderPass(roughC, 'rough');

      const hField = canvasToHeightField(heightC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 4.0, false);
      const bumpC = heightFieldToBumpCanvas(hField, sz, sz, 1.0);

      const mapTex = toTex(mapC, { repeat: false, srgb: true });
      const emisTex = toTex(emisC, { repeat: false, srgb: true });
      const normalTex = toTex(normalC, { repeat: false, srgb: false });
      const roughTex = toTex(roughC, { repeat: false, srgb: false });
      const bumpTex = toTex(bumpC, { repeat: false, srgb: false });

      return attachPbrUserData(mapTex, {
        emissiveMap: emisTex,
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.78,
      });
    });
  }

  // =========================================================================
  // 5. Half-Timbered Medieval European Facade (512x512 + 3D AO + Wood Pegs)
  // =========================================================================
  function halfTimberWall(plasterHex = '#e6decb', timberHex = '#3c2b21') {
    return cached('halfTimber_' + plasterHex + '_' + timberHex, () => {
      const sz = 512;
      const mapC = makeCanvas(sz, sz);
      const ctx = mapC.getContext('2d');
      const hC = makeCanvas(sz, sz);
      const hctx = hC.getContext('2d');
      const rC = makeCanvas(sz, sz);
      const rctx = rC.getContext('2d');

      const pRGB = parseHexColor(plasterHex, [230, 222, 203]);
      const tRGB = parseHexColor(timberHex, [60, 43, 33]);
      const rng = mulberry32(31415 + pRGB[0] * 17 + tRGB[0] * 31);

      // Step 1: Thick hand-troweled lime stucco plaster pixel pass (seamless)
      const pImg = ctx.createImageData(sz, sz);
      const pDst = pImg.data;
      const hImg = hctx.createImageData(sz, sz);
      const hDst = hImg.data;
      const rImg = rctx.createImageData(sz, sz);
      const rDst = rImg.data;

      const stuccoFBM = createPeriodicFBM(6, 6, 3, 0.54, 3141);
      const gritNoise = createPeriodicNoiseGrid(64, 64, 3251).sample;
      const dampFBM = createPeriodicFBM(4, 4, 2, 0.52, 3361);

      for (let y = 0; y < sz; y++) {
        const v = y / sz;
        for (let x = 0; x < sz; x++) {
          const u = x / sz;
          const st = stuccoFBM(u, v);
          const grit = gritNoise(u, v);
          const damp = dampFBM(u, v);
          const mod = (st - 0.5) * 24 + (grit - 0.5) * 12 - smoothstep(0.62, 0.88, damp) * 10;
          const p = (y * sz + x) << 2;
          pDst[p] = clamp(pRGB[0] + mod, 0, 255) | 0;
          pDst[p + 1] = clamp(pRGB[1] + mod * 0.96, 0, 255) | 0;
          pDst[p + 2] = clamp(pRGB[2] + mod * 0.90, 0, 255) | 0;
          pDst[p + 3] = 255;

          const hv = clamp(104 + (st - 0.5) * 34 + (grit - 0.5) * 18, 60, 145) | 0;
          hDst[p] = hv; hDst[p + 1] = hv; hDst[p + 2] = hv; hDst[p + 3] = 255;

          const rv = clamp(226 + (grit - 0.5) * 20 - (st - 0.5) * 14, 198, 246) | 0;
          rDst[p] = rv; rDst[p + 1] = rv; rDst[p + 2] = rv; rDst[p + 3] = 255;
        }
      }
      ctx.putImageData(pImg, 0, 0);
      hctx.putImageData(hImg, 0, 0);
      rctx.putImageData(rImg, 0, 0);

      // Sweeping hand-trowel plaster relief arcs (wrapped seamlessly)
      for (let i = 0; i < 42; i++) {
        const ax = rng() * sz;
        const ay = rng() * sz;
        const ar = 28 + rng() * 56;
        const a0 = rng() * Math.PI * 2;
        const a1 = a0 + 0.7 + rng() * 1.2;
        const bright = rng() > 0.5;
        ctx.strokeStyle = bright ? 'rgba(255,252,244,0.08)' : 'rgba(62,48,34,0.06)';
        ctx.lineWidth = 8 + rng() * 12;
        ctx.lineCap = 'round';
        hctx.strokeStyle = bright ? 'rgba(148,148,148,0.22)' : 'rgba(72,72,72,0.20)';
        hctx.lineWidth = ctx.lineWidth;
        hctx.lineCap = 'round';
        for (const ox of [-sz, 0, sz]) {
          for (const oy of [-sz, 0, sz]) {
            if (ax + ox < -ar || ax + ox > sz + ar || ay + oy < -ar || ay + oy > sz + ar) continue;
            ctx.beginPath(); ctx.arc(ax + ox, ay + oy, ar, a0, a1); ctx.stroke();
            hctx.beginPath(); hctx.arc(ax + ox, ay + oy, ar, a0, a1); hctx.stroke();
          }
        }
      }

      // Helper to paint a sculpted oak beam with dual-sided 3D cast-shadow AO & wood grain
      function drawOakBeam(x0, y0, x1, y1, thickness) {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        if (len < 1) return;
        const ang = Math.atan2(dy, dx);
        const half = thickness * 0.5;

        // Pass A: Dual-sided 3D cast-shadow AO on plaster (deeper on lower/right side + soft AO on upper/left)
        ctx.save();
        ctx.translate(x0, y0);
        ctx.rotate(ang);
        const aoBot = ctx.createLinearGradient(0, half, 0, half + 18);
        aoBot.addColorStop(0, 'rgba(24,16,10,0.48)');
        aoBot.addColorStop(0.45, 'rgba(32,22,14,0.20)');
        aoBot.addColorStop(1, 'rgba(32,22,14,0)');
        ctx.fillStyle = aoBot;
        ctx.fillRect(-4, half, len + 8, 18);

        const aoTop = ctx.createLinearGradient(0, -half - 11, 0, -half);
        aoTop.addColorStop(0, 'rgba(28,18,12,0)');
        aoTop.addColorStop(1, 'rgba(24,16,10,0.34)');
        ctx.fillStyle = aoTop;
        ctx.fillRect(-4, -half - 11, len + 8, 11);

        // Soft crevice shadow in roughness & height around beam perimeter
        rctx.save();
        rctx.translate(x0, y0);
        rctx.rotate(ang);
        rctx.fillStyle = 'rgba(244,244,244,0.65)';
        rctx.fillRect(0, -half - 4, len, thickness + 8);
        rctx.restore();

        // Pass B: Oak timber body with directional wood grain & chamfered bevel
        const bodyGrad = ctx.createLinearGradient(0, -half, 0, half);
        bodyGrad.addColorStop(0.0, rgbStr(tRGB[0] + 24, tRGB[1] + 20, tRGB[2] + 15));
        bodyGrad.addColorStop(0.16, rgbStr(tRGB[0] + 6, tRGB[1] + 5, tRGB[2] + 3));
        bodyGrad.addColorStop(0.84, rgbStr(tRGB[0] - 8, tRGB[1] - 7, tRGB[2] - 6));
        bodyGrad.addColorStop(1.0, rgbStr(tRGB[0] - 24, tRGB[1] - 20, tRGB[2] - 16));
        ctx.fillStyle = bodyGrad;
        ctx.fillRect(0, -half, len, thickness);

        // Wood grain fiber lines & aged oak checks along beam axis
        for (let g = 0; g < 16; g++) {
          const gy = -half + 2 + (g / 16) * (thickness - 4);
          ctx.strokeStyle = g % 3 === 0 ? 'rgba(14,8,4,0.28)' : 'rgba(220,185,140,0.09)';
          ctx.lineWidth = g % 4 === 0 ? 1.5 : 1.0;
          ctx.beginPath();
          for (let sx = 0; sx <= len; sx += 18) {
            const wy = gy + Math.sin(sx * 0.045 + g * 1.1) * 1.3;
            if (sx === 0) ctx.moveTo(sx, wy); else ctx.lineTo(sx, wy);
          }
          ctx.stroke();
        }
        // Subtle beveled top edge catchlight & crisp dark edge
        ctx.fillStyle = 'rgba(255,232,196,0.16)';
        ctx.fillRect(0, -half + 1, len, 2.2);
        ctx.fillStyle = 'rgba(10,6,3,0.48)';
        ctx.fillRect(0, half - 2.2, len, 2.2);
        ctx.restore();

        // Pass C: Height & Roughness for timber beam
        hctx.save();
        hctx.translate(x0, y0);
        hctx.rotate(ang);
        const hGrad = hctx.createLinearGradient(0, -half, 0, half);
        hGrad.addColorStop(0.0, '#aaaaaa');
        hGrad.addColorStop(0.14, '#dcdcdc');
        hGrad.addColorStop(0.86, '#d4d4d4');
        hGrad.addColorStop(1.0, '#969696');
        hctx.fillStyle = hGrad;
        hctx.fillRect(0, -half, len, thickness);
        for (let g = 0; g < 12; g++) {
          const gy = -half + 3 + (g / 12) * (thickness - 6);
          hctx.fillStyle = g % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(40,40,40,0.22)';
          hctx.fillRect(0, gy, len, 1.3);
        }
        hctx.restore();

        rctx.save();
        rctx.translate(x0, y0);
        rctx.rotate(ang);
        rctx.fillStyle = '#a4a4a4';
        rctx.fillRect(0, -half, len, thickness);
        for (let g = 0; g < 10; g++) {
          const gy = -half + 3 + (g / 10) * (thickness - 6);
          rctx.fillStyle = g % 2 === 0 ? 'rgba(135,135,135,0.35)' : 'rgba(195,195,195,0.32)';
          rctx.fillRect(0, gy, len, 1.5);
        }
        rctx.restore();
      }

      // Draw diagonal oak knee-braces first (so main posts & rails lap cleanly over tenon ends!)
      const bw = 24;
      const col1 = Math.round(sz / 3);
      const col2 = Math.round((sz * 2) / 3);
      drawOakBeam(10, sz * 0.5, col1 + 10, 12, 16);
      drawOakBeam(col2 + 10, 12, sz - 10, sz * 0.5, 16);
      drawOakBeam(10, sz - 12, col1 + 10, sz * 0.5, 16);
      drawOakBeam(col2 + 10, sz * 0.5, sz - 10, sz - 12, 16);

      // Vertical posts
      for (const vx of [0, col1, col2, sz]) {
        drawOakBeam(vx, 0, vx, sz, bw);
      }
      // Horizontal beams (top, mid-rail, bottom sill — wrapping cleanly across vertical tile seam!)
      drawOakBeam(0, 0, sz, 0, bw);
      drawOakBeam(0, sz * 0.5, sz, sz * 0.5, bw);
      drawOakBeam(0, sz, sz, sz, bw);

      // Hand-pegged oak mortise-and-tenon wooden dowels (trunnels) at timber intersections
      function drawWoodPeg(px, py, rad = 4.2) {
        for (const ox of [-sz, 0, sz]) {
          for (const oy of [-sz, 0, sz]) {
            const cx = px + ox;
            const cy = py + oy;
            if (cx < -10 || cx > sz + 10 || cy < -10 || cy > sz + 10) continue;
            // Countersunk ring shadow
            ctx.fillStyle = 'rgba(10,6,3,0.62)';
            ctx.beginPath(); ctx.arc(cx + 0.8, cy + 1.0, rad + 1.1, 0, Math.PI * 2); ctx.fill();
            // Peg head dome
            const pg = ctx.createRadialGradient(cx - 1.2, cy - 1.2, 0.5, cx, cy, rad);
            pg.addColorStop(0, rgbStr(tRGB[0] + 44, tRGB[1] + 34, tRGB[2] + 24));
            pg.addColorStop(0.7, rgbStr(tRGB[0] + 10, tRGB[1] + 8, tRGB[2] + 6));
            pg.addColorStop(1, rgbStr(tRGB[0] - 20, tRGB[1] - 16, tRGB[2] - 12));
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();

            hctx.fillStyle = '#fcfcfc';
            hctx.beginPath(); hctx.arc(cx, cy, rad, 0, Math.PI * 2); hctx.fill();
            rctx.fillStyle = '#8e8e8e';
            rctx.beginPath(); rctx.arc(cx, cy, rad, 0, Math.PI * 2); rctx.fill();
          }
        }
      }

      const pegCoords = [
        [col1, 14], [col2, 14],
        [col1, sz * 0.5 - 5], [col1, sz * 0.5 + 5],
        [col2, sz * 0.5 - 5], [col2, sz * 0.5 + 5],
        [col1, sz - 14], [col2, sz - 14],
        [34, sz * 0.5 - 24], [col1 - 24, 34],
        [col2 + 24, 34], [sz - 34, sz * 0.5 - 24],
        [34, sz - 34], [col1 - 24, sz * 0.5 + 24],
        [col2 + 24, sz * 0.5 + 24], [sz - 34, sz - 34],
      ];
      for (const [px, py] of pegCoords) drawWoodPeg(px, py, 3.8);

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 4.2, true);
      const bumpC = heightFieldToBumpCanvas(hField, sz, sz, 1.15);

      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      const normalTex = toTex(normalC, { repeat: true, srgb: false });
      const roughTex = toTex(rC, { repeat: true, srgb: false });
      const bumpTex = toTex(bumpC, { repeat: true, srgb: false });

      return attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.88,
      });
    });
  }

  // =========================================================================
  // 6. Antique Library Bookshelf Facade (512x512 + Top AO + Curved Gold Spines)
  // =========================================================================
  function bookshelfFacade() {
    return cached('bookshelfFacade', () => {
      const sz = 512;
      const mapC = makeCanvas(sz, sz);
      const ctx = mapC.getContext('2d');
      const hC = makeCanvas(sz, sz);
      const hctx = hC.getContext('2d');
      const rC = makeCanvas(sz, sz);
      const rctx = rC.getContext('2d');
      const rng = mulberry32(9901);

      // Deep dark recessed mahogany back panel
      ctx.fillStyle = '#140c07';
      ctx.fillRect(0, 0, sz, sz);
      hctx.fillStyle = '#141414';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#f0f0f0';
      rctx.fillRect(0, 0, sz, sz);

      const bookPalette = [
        [118, 26, 28],   // Oxblood morocco
        [28, 52, 118],   // Royal sapphire leather
        [24, 78, 48],    // Forest emerald calfskin
        [116, 62, 24],   // Chestnut amber
        [72, 32, 108],   // Imperial plum
        [44, 58, 78],    // Slate navy
        [142, 48, 22],   // Burnt sienna
        [214, 198, 166], // Antique cream vellum
        [92, 28, 56],    // Burgundy velvet
        [56, 40, 28],    // Aged umber folio
      ];

      function drawSingleBook(cx, baseY, bw, bh, rgb, tiltRad, depthH) {
        const isVellum = rgb[0] > 180;
        const foilCol = isVellum ? '#b88a34' : '#ebd07e';
        const darkEdge = rgbStr(rgb[0] * 0.42, rgb[1] * 0.42, rgb[2] * 0.42);
        const hiMid = rgbStr(rgb[0] * 1.24 + 14, rgb[1] * 1.22 + 12, rgb[2] * 1.18 + 10);
        const midCol = rgbStr(rgb[0], rgb[1], rgb[2]);

        ctx.save();
        ctx.translate(cx, baseY);
        ctx.rotate(tiltRad);

        // Cylindrical 3D curved spine lighting gradient
        const g = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
        g.addColorStop(0.0, darkEdge);
        g.addColorStop(0.22, midCol);
        g.addColorStop(0.42, hiMid);
        g.addColorStop(0.76, midCol);
        g.addColorStop(1.0, darkEdge);
        ctx.fillStyle = g;
        ctx.fillRect(-bw * 0.5, -bh, bw, bh);

        // Subtle worn leather grain speckle
        ctx.fillStyle = 'rgba(255,245,220,0.06)';
        ctx.fillRect(-bw * 0.2, -bh + 2, bw * 0.22, bh - 4);

        // Raised horizontal binding cord ribs (nerfs) + gold-leaf tooling bands
        const ribCount = bh > 68 ? 4 : 3;
        for (let r = 0; r < ribCount; r++) {
          const ry = -bh * (0.14 + (r / ribCount) * 0.72);
          ctx.fillStyle = 'rgba(0,0,0,0.36)';
          ctx.fillRect(-bw * 0.5, ry + 2.2, bw, 1.8);
          ctx.fillStyle = 'rgba(255,240,205,0.16)';
          ctx.fillRect(-bw * 0.5, ry - 1.2, bw, 1.2);
          ctx.fillStyle = foilCol;
          ctx.fillRect(-bw * 0.44, ry, bw * 0.88, 1.6);
        }

        // Embossed gold title label cartouche in upper bay
        if (bw >= 13) {
          const ly = -bh * 0.74;
          const lh = Math.min(18, bh * 0.22);
          ctx.fillStyle = isVellum ? '#6d1d24' : 'rgba(18,12,8,0.52)';
          ctx.fillRect(-bw * 0.36, ly, bw * 0.72, lh);
          ctx.strokeStyle = foilCol;
          ctx.lineWidth = 1.0;
          ctx.strokeRect(-bw * 0.36, ly, bw * 0.72, lh);
          // Miniature gilded title lines
          ctx.fillStyle = foilCol;
          ctx.fillRect(-bw * 0.24, ly + lh * 0.32, bw * 0.48, 1.3);
          ctx.fillRect(-bw * 0.18, ly + lh * 0.62, bw * 0.36, 1.1);
        }

        // Tiny gold diamond crest near lower spine
        if (bw >= 14 && bh > 62) {
          const cy = -bh * 0.26;
          ctx.fillStyle = foilCol;
          ctx.beginPath();
          ctx.moveTo(0, cy - 3.5); ctx.lineTo(3, cy); ctx.lineTo(0, cy + 3.5); ctx.lineTo(-3, cy);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Paired cylindrical heightfield spine + raised binding ribs
        hctx.save();
        hctx.translate(cx, baseY);
        hctx.rotate(tiltRad);
        const hEdge = Math.round(depthH * 0.56);
        const hPeak = Math.round(depthH);
        const hg = hctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
        hg.addColorStop(0.0, rgbStr(hEdge, hEdge, hEdge));
        hg.addColorStop(0.38, rgbStr(hPeak, hPeak, hPeak));
        hg.addColorStop(0.62, rgbStr(hPeak, hPeak, hPeak));
        hg.addColorStop(1.0, rgbStr(hEdge, hEdge, hEdge));
        hctx.fillStyle = hg;
        hctx.fillRect(-bw * 0.5, -bh, bw, bh);
        hctx.fillStyle = rgbStr(Math.min(242, hPeak + 24), Math.min(242, hPeak + 24), Math.min(242, hPeak + 24));
        for (let r = 0; r < ribCount; r++) {
          const ry = -bh * (0.14 + (r / ribCount) * 0.72);
          hctx.fillRect(-bw * 0.48, ry, bw * 0.96, 2.2);
        }
        hctx.restore();

        // Paired roughness: satin leather vs glossy gold foil bands
        rctx.save();
        rctx.translate(cx, baseY);
        rctx.rotate(tiltRad);
        const baseR = isVellum ? 162 : 122;
        rctx.fillStyle = rgbStr(baseR, baseR, baseR);
        rctx.fillRect(-bw * 0.5, -bh, bw, bh);
        rctx.fillStyle = '#383838'; // glossy gold foil bands
        for (let r = 0; r < ribCount; r++) {
          const ry = -bh * (0.14 + (r / ribCount) * 0.72);
          rctx.fillRect(-bw * 0.44, ry, bw * 0.88, 1.8);
        }
        rctx.restore();
      }

      const shelves = 5;
      const sh = sz / shelves;
      const plankH = 12;

      for (let s = 0; s < shelves; s++) {
        const sy = s * sh;
        const baseY = sy + sh - plankH;

        // Subtle vertical wood paneling inside back cavity
        ctx.fillStyle = '#1b110b';
        ctx.fillRect(0, sy, sz, sh - plankH);
        for (let bx = 32; bx < sz; bx += 64) {
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(bx, sy, 2, sh - plankH);
        }

        // Fill shelf with varied upright books + occasional empty alcove & leaning tome!
        let x = 6;
        while (x < sz - 18) {
          if (rng() > 0.86 && x < sz - 52) {
            // Small dark shadow gap + 1 gracefully leaning volume
            const bw = 11 + Math.floor(rng() * 7);
            const bh = (sh - plankH) * (0.64 + rng() * 0.18);
            const col = bookPalette[Math.floor(rng() * bookPalette.length)];
            const lean = -0.18 - rng() * 0.10;
            drawSingleBook(x + bw * 0.7 + 4, baseY, bw, bh, col, lean, 165 + rng() * 40);
            x += bw + 18 + Math.floor(rng() * 10);
            continue;
          }
          const bw = 10 + Math.floor(rng() * 14);
          const bh = (sh - plankH) * (0.62 + rng() * 0.27);
          const col = bookPalette[Math.floor(rng() * bookPalette.length)];
          const microTilt = (rng() - 0.5) * 0.03;
          drawSingleBook(x + bw * 0.5, baseY, bw - 1.2, bh, col, microTilt, 156 + rng() * 54);
          x += bw;
        }

        // REALISTIC TOP-OF-BAY OVERHANG CAST SHADOW AO falling from upper shelf onto books!
        const topAO = ctx.createLinearGradient(0, sy, 0, sy + (sh - plankH) * 0.44);
        topAO.addColorStop(0.0, 'rgba(6,3,1,0.78)');
        topAO.addColorStop(0.32, 'rgba(10,6,3,0.42)');
        topAO.addColorStop(1.0, 'rgba(10,6,3,0)');
        ctx.fillStyle = topAO;
        ctx.fillRect(0, sy, sz, (sh - plankH) * 0.44);

        // Subtle bottom contact AO where books rest on shelf
        const botAO = ctx.createLinearGradient(0, baseY - 7, 0, baseY);
        botAO.addColorStop(0, 'rgba(6,3,1,0)');
        botAO.addColorStop(1, 'rgba(6,3,1,0.45)');
        ctx.fillStyle = botAO;
        ctx.fillRect(0, baseY - 7, sz, 7);

        // Sculpted beveled oak shelf board
        const sg = ctx.createLinearGradient(0, baseY, 0, sy + sh);
        sg.addColorStop(0.0, '#7c5334');
        sg.addColorStop(0.22, '#5a3a22');
        sg.addColorStop(0.78, '#412716');
        sg.addColorStop(1.0, '#231309');
        ctx.fillStyle = sg;
        ctx.fillRect(0, baseY, sz, plankH);
        ctx.fillStyle = 'rgba(255,226,180,0.26)';
        ctx.fillRect(0, baseY, sz, 2);

        // Shelf relief in height & roughness
        hctx.fillStyle = '#f2f2f2';
        hctx.fillRect(0, baseY, sz, plankH);
        hctx.fillStyle = '#b8b8b8';
        hctx.fillRect(0, baseY + plankH - 2, sz, 2);
        rctx.fillStyle = '#7c7c7c';
        rctx.fillRect(0, baseY, sz, plankH);
      }

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 4.4, true);
      const bumpC = heightFieldToBumpCanvas(hField, sz, sz, 1.15);

      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      const normalTex = toTex(normalC, { repeat: true, srgb: false });
      const roughTex = toTex(rC, { repeat: true, srgb: false });
      const bumpTex = toTex(bumpC, { repeat: true, srgb: false });

      return attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.92,
      });
    });
  }

  // =========================================================================
  // 7. Ornate Royal Carpet / Velvet Rug (512x512 + Woven Pile & Gold Relief)
  // =========================================================================
  function royalCarpet(primary = '#7f1d28', accent = '#e8c776') {
    return cached('carpet_' + primary + '_' + accent, () => {
      const sz = 512;
      const mapC = makeCanvas(sz, sz);
      const ctx = mapC.getContext('2d');
      const hC = makeCanvas(sz, sz);
      const hctx = hC.getContext('2d');
      const rC = makeCanvas(sz, sz);
      const rctx = rC.getContext('2d');

      const pRGB = parseHexColor(primary, [127, 29, 40]);
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, sz, sz);
      hctx.fillStyle = '#707070';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#d8d8d8';
      rctx.fillRect(0, 0, sz, sz);

      // Subtle plush woven pile grain
      for (let y = 0; y < sz; y += 3) {
        const bright = (y % 6 === 0);
        ctx.fillStyle = bright ? 'rgba(255,245,230,0.04)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, sz, 1.5);
        hctx.fillStyle = bright ? 'rgba(180,180,180,0.16)' : 'rgba(55,55,55,0.16)';
        hctx.fillRect(0, y, sz, 1.5);
      }

      // Rich darker inner border band
      ctx.strokeStyle = rgbStr(pRGB[0] * 0.65, pRGB[1] * 0.65, pRGB[2] * 0.65);
      ctx.lineWidth = 26;
      ctx.strokeRect(29, 29, sz - 58, sz - 58);

      // Outer & inner embroidered champagne-gold borders
      for (const [c2d, col, lw] of [
        [ctx, accent, 10],
        [hctx, '#dcdcdc', 10],
        [rctx, '#585858', 10],
      ]) {
        c2d.strokeStyle = col;
        c2d.lineWidth = lw;
        c2d.strokeRect(20, 20, sz - 40, sz - 40);
        c2d.lineWidth = lw * 0.42;
        c2d.strokeRect(38, 38, sz - 76, sz - 76);
      }

      // Repeating baroque woven damask medallions
      for (let y = 80; y < sz - 60; y += 64) {
        for (let x = 80; x < sz - 60; x += 64) {
          for (const [c2d, col, lw] of [
            [ctx, 'rgba(255,230,170,0.34)', 2.4],
            [hctx, 'rgba(218,218,218,0.52)', 2.8],
            [rctx, 'rgba(110,110,110,0.52)', 2.8],
          ]) {
            c2d.strokeStyle = col;
            c2d.lineWidth = lw;
            c2d.beginPath();
            c2d.moveTo(x, y - 22);
            c2d.quadraticCurveTo(x + 9, y - 9, x + 22, y);
            c2d.quadraticCurveTo(x + 9, y + 9, x, y + 22);
            c2d.quadraticCurveTo(x - 9, y + 9, x - 22, y);
            c2d.quadraticCurveTo(x - 9, y - 9, x, y - 22);
            c2d.closePath();
            c2d.stroke();
          }
        }
      }

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 2.4, true);
      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      const normalTex = toTex(normalC, { repeat: true, srgb: false });
      const roughTex = toTex(rC, { repeat: true, srgb: false });

      return attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        normalScale: 0.62,
      });
    });
  }

  // =========================================================================
  // 8. Aristocratic Snow-Porcelain Silk Damask Wallpaper (512x512, aligned w/ tapestry)
  // =========================================================================
  function drawDamaskMotif(c2d, cx, cy, scale = 1.0) {
    // Baroque ogee diamond lattice + fleur-de-lis center
    const r = 46 * scale;
    c2d.beginPath();
    c2d.moveTo(cx, cy - r);
    c2d.quadraticCurveTo(cx + r * 0.42, cy - r * 0.42, cx + r, cy);
    c2d.quadraticCurveTo(cx + r * 0.42, cy + r * 0.42, cx, cy + r);
    c2d.quadraticCurveTo(cx - r * 0.42, cy + r * 0.42, cx - r, cy);
    c2d.quadraticCurveTo(cx - r * 0.42, cy - r * 0.42, cx, cy - r);
    c2d.closePath();
    c2d.stroke();

    // Inner fleur-de-lis three petals
    c2d.beginPath();
    c2d.moveTo(cx, cy - 22 * scale);
    c2d.quadraticCurveTo(cx + 8 * scale, cy - 6 * scale, cx, cy + 16 * scale);
    c2d.quadraticCurveTo(cx - 8 * scale, cy - 6 * scale, cx, cy - 22 * scale);
    c2d.fill();

    for (const side of [-1, 1]) {
      c2d.beginPath();
      c2d.moveTo(cx, cy + 8 * scale);
      c2d.quadraticCurveTo(cx + side * 20 * scale, cy - 14 * scale, cx + side * 16 * scale, cy + 6 * scale);
      c2d.quadraticCurveTo(cx + side * 12 * scale, cy + 16 * scale, cx, cy + 12 * scale);
      c2d.fill();
    }
    // Collar tie bar
    c2d.fillRect(cx - 12 * scale, cy + 6 * scale, 24 * scale, 3.2 * scale);
  }

  function damaskWallpaper(baseHex = '#e6eef8', motifHex = '#c5d6ee') {
    return cached('damask_' + baseHex + '_' + motifHex, () => {
      const sz = 512;
      const mapC = makeCanvas(sz, sz);
      const ctx = mapC.getContext('2d');
      const bRGB = parseHexColor(baseHex, [230, 238, 248]);
      const mRGB = parseHexColor(motifHex, [197, 214, 238]);

      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, sz, sz);

      // Subtle alternating satin/matte silk moire vertical stripes
      for (let x = 0; x < sz; x += 64) {
        const sg = ctx.createLinearGradient(x, 0, x + 28, 0);
        sg.addColorStop(0, 'rgba(255,255,255,0.0)');
        sg.addColorStop(0.5, 'rgba(255,255,255,0.22)');
        sg.addColorStop(1, 'rgba(255,255,255,0.0)');
        ctx.fillStyle = sg;
        ctx.fillRect(x, 0, 28, sz);

        ctx.fillStyle = rgbaStr(mRGB[0] * 0.85, mRGB[1] * 0.85, mRGB[2] * 0.9, 0.14);
        ctx.fillRect(x + 30, 0, 2, sz);
      }

      // Ultra-fine silk warp & weft micro-weave
      for (let y = 0; y < sz; y += 4) {
        ctx.fillStyle = (y % 8 === 0) ? 'rgba(255,255,255,0.06)' : 'rgba(60,80,120,0.035)';
        ctx.fillRect(0, y, sz, 1.5);
      }

      // 4x4 = 128px repeating baroque damask medallions (1:1 aligned with tapestry PBR!)
      const step = 128;
      for (let gy = 0; gy <= sz; gy += step) {
        for (let gx = 0; gx <= sz; gx += step) {
          const pts = [[gx, gy], [gx + step * 0.5, gy + step * 0.5]];
          for (const [mx, my] of pts) {
            // Subtle bottom-right shadow offset for embossed silk depth
            ctx.save();
            ctx.translate(1.5, 1.5);
            ctx.strokeStyle = rgbaStr(mRGB[0] * 0.72, mRGB[1] * 0.74, mRGB[2] * 0.80, 0.35);
            ctx.fillStyle = rgbaStr(mRGB[0] * 0.74, mRGB[1] * 0.76, mRGB[2] * 0.82, 0.30);
            ctx.lineWidth = 3.6;
            drawDamaskMotif(ctx, mx, my, 1.0);
            ctx.restore();

            // Main satin motif
            ctx.strokeStyle = motifHex;
            ctx.fillStyle = rgbaStr(mRGB[0], mRGB[1], mRGB[2], 0.86);
            ctx.lineWidth = 3.2;
            drawDamaskMotif(ctx, mx, my, 1.0);

            // Pearl catchlight edge on upper-left of embossed silk
            ctx.save();
            ctx.translate(-1.0, -1.0);
            ctx.strokeStyle = rgbaStr(Math.min(255, bRGB[0] + 24), Math.min(255, bRGB[1] + 24), Math.min(255, bRGB[2] + 20), 0.45);
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1.4;
            drawDamaskMotif(ctx, mx, my, 0.98);
            ctx.restore();
          }
        }
      }

      const tapPbr = ensurePbrEntry('tapestry');
      const tapNorm = ensurePbrNormal('tapestry');
      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      return attachPbrUserData(mapTex, {
        normalMap: tapNorm,
        roughnessMap: tapPbr.roughness,
        bumpMap: tapPbr.bump,
        pbrKey: 'tapestry',
        normalScale: 0.58,
      });
    });
  }

  // =========================================================================
  // 9. Gothic Ashlar Stone Wall (1024x1024, 10x5 Staggered, 1:1 Aligned PBR)
  // =========================================================================
  function getAshlarBlockTable() {
    return cached('_ashlarBlockTable10x5', () => {
      const rows = 10;
      const cols = 5;
      const count = rows * cols;
      const tone = new Float32Array(count);
      const warm = new Float32Array(count);
      const elev = new Float32Array(count);
      const roughVar = new Float32Array(count);
      const hasCrack = new Uint8Array(count);
      const crackU = new Float32Array(count);
      const crackAngle = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        tone[i] = (hash2i(i, 5, 52029) - 0.5) * 32;
        warm[i] = (hash2i(i, 13, 52029) - 0.5) * 14;
        elev[i] = (hash2i(i, 23, 52029) - 0.5) * 0.085;
        roughVar[i] = (hash2i(i, 31, 52029) - 0.5) * 0.10;
        hasCrack[i] = hash2i(i, 41, 52029) > 0.72 ? 1 : 0;
        crackU[i] = 0.22 + hash2i(i, 53, 52029) * 0.56;
        crackAngle[i] = (hash2i(i, 61, 52029) - 0.5) * 0.9;
      }
      return { rows, cols, tone, warm, elev, roughVar, hasCrack, crackU, crackAngle };
    });
  }

  function buildAshlarSuite(tint = 'porcelain', populatePbrOnly = false) {
    const sz = 1024;
    const invSz = 1 / sz;
    const tbl = getAshlarBlockTable();
    const { rows, cols, tone, warm, elev, roughVar, hasCrack, crackU, crackAngle } = tbl;

    const needPbr = !pbrEntryCache.ashlar;
    const mapC = populatePbrOnly ? null : makeCanvas(sz, sz);
    const mapCtx = mapC ? mapC.getContext('2d') : null;
    const mapImg = mapCtx ? mapCtx.createImageData(sz, sz) : null;
    const mapDst = mapImg ? mapImg.data : null;

    const roughC = needPbr ? makeCanvas(sz, sz) : null;
    const roughCtx = roughC ? roughC.getContext('2d') : null;
    const roughImg = roughCtx ? roughCtx.createImageData(sz, sz) : null;
    const roughDst = roughImg ? roughImg.data : null;
    const height = needPbr ? new Float32Array(sz * sz) : null;

    let base;
    if (tint === 'dark') base = [74, 81, 96];
    else if (tint === 'warm') base = [194, 178, 152];
    else if (tint === 'porcelain') base = [212, 222, 236];
    else if (typeof tint === 'string' && tint.startsWith('#')) base = parseHexColor(tint, [212, 222, 236]);
    else base = [212, 222, 236];

    const mortarRGB = [
      Math.max(16, base[0] * 0.54 - 10),
      Math.max(18, base[1] * 0.54 - 8),
      Math.max(22, base[2] * 0.56 - 4),
    ];

    const warpX = createPeriodicNoiseGrid(16, 16, 52103).sample;
    const warpY = createPeriodicNoiseGrid(16, 16, 52207).sample;
    const macroFBM = createPeriodicFBM(8, 8, 3, 0.54, 52313);
    const grainFBM = createPeriodicFBM(32, 32, 2, 0.52, 52433);
    const chiselNoise = createPeriodicNoiseGrid(16, 128, 52541).sample;
    const crackFBM = createPeriodicFBM(16, 16, 2, 0.5, 52673);

    const mortarHalf = 0.0038;
    const bevelW = 0.0115;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      for (let x = 0; x < sz; x++) {
        const u = x * invSz;

        // Subtle hand-dressed chisel wobble along mortar joints
        const wx = (warpX(u, v) - 0.5) * 0.0036;
        const wy = (warpY(u, v) - 0.5) * 0.0036;
        const uw = fract(u + wx);
        const vw = fract(v + wy);

        const rFloat = vw * rows;
        const row = Math.floor(rFloat) % rows;
        const lv = rFloat - Math.floor(rFloat);

        const offCols = (row & 1) * 0.5;
        const cFloat = fract(uw + offCols / cols) * cols;
        const col = Math.floor(cFloat) % cols;
        const lu = cFloat - Math.floor(cFloat);

        const bid = row * cols + col;

        // Normalized distance to block edges in UV space
        const distLeft = lu / cols;
        const distRight = (1.0 - lu) / cols;
        const distTop = lv / rows;
        const distBot = (1.0 - lv) / rows;
        const distX = distLeft < distRight ? distLeft : distRight;
        const distY = distTop < distBot ? distTop : distBot;

        const ex = smoothstep(mortarHalf, mortarHalf + bevelW, distX);
        const ey = smoothstep(mortarHalf, mortarHalf + bevelW, distY);
        const slabMask = ex * ey;

        // Dual-sided soft ambient occlusion feathering inward from mortar channels
        const aoX = smoothstep(mortarHalf, mortarHalf + 0.025, distX);
        const aoY = smoothstep(mortarHalf, mortarHalf + 0.024, distY);
        const seamAO = 0.72 + 0.28 * (aoX * aoY);

        // 45-degree chamfer bevel catchlight (top & left bright, bottom & right dark shadow)
        const topBev = (1.0 - smoothstep(mortarHalf, mortarHalf + bevelW * 1.25, distTop)) * ex;
        const leftBev = (1.0 - smoothstep(mortarHalf, mortarHalf + bevelW * 1.25, distLeft)) * ey;
        const botBev = (1.0 - smoothstep(mortarHalf, mortarHalf + bevelW * 1.25, distBot)) * ex;
        const rightBev = (1.0 - smoothstep(mortarHalf, mortarHalf + bevelW * 1.25, distRight)) * ey;
        const bevelHighlight = clamp01((topBev + leftBev) * 0.75) * slabMask;
        const bevelShadow = clamp01((botBev + rightBev) * 0.78) * slabMask;

        // Stone weathering, mineral pores, and subtle horizontal dressing chisel marks
        const macro = macroFBM(u, v);
        const grain = grainFBM(u, v);
        const chisel = (chiselNoise(u, v) - 0.5) * 0.045;
        const speck = hash2i(x, y, 52817);
        const darkPit = grain < 0.20 ? (0.20 - grain) * 3.2 : 0;

        // Fine hairline weathering crack on selected dressed blocks
        let crackMask = 0;
        if (hasCrack[bid] && slabMask > 0.15) {
          const cWarp = (crackFBM(u, v) - 0.5) * 0.16;
          const cDist = Math.abs((lu - crackU[bid]) + (lv - 0.5) * crackAngle[bid] + cWarp);
          crackMask = (1.0 - smoothstep(0.003, 0.014, cDist)) * smoothstep(0.15, 0.45, lv) * (1.0 - smoothstep(0.65, 0.92, lv));
        }

        if (needPbr) {
          const faceH =
            0.76 +
            elev[bid] +
            (macro - 0.5) * 0.075 +
            (grain - 0.5) * 0.048 +
            chisel -
            darkPit * 0.055 -
            crackMask * 0.18;
          const mortarH = 0.14 + grain * 0.09;
          height[rowBase + x] = clamp01(lerp(mortarH, faceH, slabMask));

          // Stone face roughness 0.62..0.78, pits/cracks 0.84, mortar joint 0.94
          let rough = 0.70 + roughVar[bid] + (grain - 0.5) * 0.12 + darkPit * 0.12 + crackMask * 0.16;
          rough = clamp(rough, 0.60, 0.86);
          rough = lerp(0.94, rough, slabMask);
          const rb = (clamp01(rough) * 255 + 0.5) | 0;
          const p = (rowBase + x) << 2;
          roughDst[p] = rb;
          roughDst[p + 1] = rb;
          roughDst[p + 2] = rb;
          roughDst[p + 3] = 255;
        }

        if (mapDst) {
          const texVar = (macro - 0.5) * 20 + (grain - 0.5) * 14 + chisel * 120 - darkPit * 36 + (speck - 0.5) * 10;
          let sr = base[0] + tone[bid] + warm[bid] * 0.6 + texVar;
          let sg = base[1] + tone[bid] + warm[bid] * 0.25 + texVar;
          let sb = base[2] + tone[bid] - warm[bid] * 0.35 + texVar;

          // Subtle lower-course damp weathering near block base
          const dampBot = (1.0 - smoothstep(0.0, 0.22, 1.0 - lv)) * smoothstep(0.45, 0.78, macro);
          sr *= 1.0 - dampBot * 0.09;
          sg *= 1.0 - dampBot * 0.08;
          sb *= 1.0 - dampBot * 0.06;

          // Apply 45-degree chamfer bevel highlights & shadows + crack recess + dual-sided AO
          sr += bevelHighlight * 30 - bevelShadow * 28 - crackMask * 38;
          sg += bevelHighlight * 31 - bevelShadow * 28 - crackMask * 38;
          sb += bevelHighlight * 34 - bevelShadow * 26 - crackMask * 36;

          sr *= seamAO;
          sg *= seamAO;
          sb *= seamAO;

          const mr = mortarRGB[0] + (grain - 0.5) * 18;
          const mg = mortarRGB[1] + (grain - 0.5) * 18;
          const mb = mortarRGB[2] + (grain - 0.5) * 20;

          const r = lerp(mr, sr, slabMask);
          const g = lerp(mg, sg, slabMask);
          const b = lerp(mb, sb, slabMask);

          const p = (rowBase + x) << 2;
          mapDst[p] = clamp(r, 0, 255) | 0;
          mapDst[p + 1] = clamp(g, 0, 255) | 0;
          mapDst[p + 2] = clamp(b, 0, 255) | 0;
          mapDst[p + 3] = 255;
        }
      }
    }

    if (needPbr) {
      roughCtx.putImageData(roughImg, 0, 0);
      const normalC = heightFieldToNormalCanvas(height, sz, sz, 5.4, true);
      const bumpC = heightFieldToBumpCanvas(height, sz, sz, 1.2);
      pbrEntryCache.ashlar = {
        bump: toTex(bumpC, { repeat: true, srgb: false }),
        roughness: toTex(roughC, { repeat: true, srgb: false }),
        normal: toTex(normalC, { repeat: true, srgb: false }),
        _heightCanvas: null,
        _normalStrength: 5.4,
      };
    }

    if (populatePbrOnly) return pbrEntryCache.ashlar;

    mapCtx.putImageData(mapImg, 0, 0);
    const mapTex = toTex(mapC, { repeat: true, srgb: true });
    const entry = pbrEntryCache.ashlar;
    return attachPbrUserData(mapTex, {
      normalMap: entry.normal,
      roughnessMap: entry.roughness,
      bumpMap: entry.bump,
      pbrKey: 'ashlar',
      normalScale: 0.90,
    });
  }

  function stoneWall(tint = 'porcelain') {
    return cached('stoneWall_' + tint, () => buildAshlarSuite(tint, false));
  }

  // =========================================================================
  // 10. Clock Tower Brass & Ivory Dial (512x512 + Engraved Relief PBR)
  // =========================================================================
  function clockFace() {
    return cached('clockFace', () => {
      const sz = 512;
      const cx = 256;
      const cy = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const hC = makeCanvas(sz, sz);
      const hctx = hC.getContext('2d');
      const rC = makeCanvas(sz, sz);
      const rctx = rC.getContext('2d');

      const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, 244);
      g.addColorStop(0, '#fffdf4');
      g.addColorStop(0.72, '#f5e8c4');
      g.addColorStop(0.92, '#d9b76a');
      g.addColorStop(1, '#9f7b30');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, 246, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#163880';
      ctx.lineWidth = 14;
      ctx.stroke();

      // Minute track ticks
      for (let m = 0; m < 60; m++) {
        const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
        const major = m % 5 === 0;
        ctx.strokeStyle = major ? '#1e293b' : 'rgba(30,41,59,0.52)';
        ctx.lineWidth = major ? 3.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (major ? 216 : 222), cy + Math.sin(a) * (major ? 216 : 222));
        ctx.lineTo(cx + Math.cos(a) * 232, cy + Math.sin(a) * 232);
        ctx.stroke();
      }

      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      ctx.fillStyle = '#142038';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillText(romans[i], cx + Math.cos(a) * 182, cy + Math.sin(a) * 182);
      }

      // Inner ornate brass guilloche ring & compass star
      ctx.strokeStyle = '#c89226';
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(cx, cy, 134, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(22,88,235,0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 124, 0, Math.PI * 2); ctx.stroke();

      // Height & roughness for brass bezel & recessed porcelain face
      hctx.fillStyle = '#808080';
      hctx.fillRect(0, 0, sz, sz);
      hctx.strokeStyle = '#ececec';
      hctx.lineWidth = 18;
      hctx.beginPath(); hctx.arc(cx, cy, 244, 0, Math.PI * 2); hctx.stroke();
      hctx.lineWidth = 6;
      hctx.beginPath(); hctx.arc(cx, cy, 134, 0, Math.PI * 2); hctx.stroke();

      rctx.fillStyle = '#585858';
      rctx.fillRect(0, 0, sz, sz);
      rctx.strokeStyle = '#363636';
      rctx.lineWidth = 20;
      rctx.beginPath(); rctx.arc(cx, cy, 244, 0, Math.PI * 2); rctx.stroke();

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 2.6, false);
      const mapTex = toTex(c, { repeat: false, srgb: true });
      return attachPbrUserData(mapTex, {
        normalMap: toTex(normalC, { repeat: false, srgb: false }),
        roughnessMap: toTex(rC, { repeat: false, srgb: false }),
        normalScale: 0.65,
      });
    });
  }

  // =========================================================================
  // 11. Maple Leaf / Sakura Petal / Snowflake Particle Sprites (128x128)
  // =========================================================================
  function leafSprite(type = 'maple') {
    return cached('leafSprite_' + type, () => {
      const sz = 128;
      const cx = 64;
      const cy = 64;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, sz, sz);
      if (type === 'snow' || type === 'crystal') {
        ctx.strokeStyle = type === 'crystal' ? '#bae6fd' : '#ffffff';
        ctx.lineWidth = 4;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
          ctx.stroke();
        }
        const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 52);
        rg.addColorStop(0, 'rgba(255,255,255,0.95)');
        rg.addColorStop(0.5, 'rgba(186,230,253,0.45)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fill();
      } else if (type === 'petal') {
        const pg = ctx.createRadialGradient(cx, cy - 8, 4, cx, cy, 46);
        pg.addColorStop(0, '#fff1f2');
        pg.addColorStop(0.65, '#fda4af');
        pg.addColorStop(1, '#fb7185');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 40);
        ctx.bezierCurveTo(cx - 42, cy + 8, cx - 32, cy - 42, cx, cy - 30);
        ctx.bezierCurveTo(cx + 32, cy - 42, cx + 42, cy + 8, cx, cy + 40);
        ctx.fill();
      } else if (type === 'firefly' || type === 'ember') {
        const fg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 54);
        if (type === 'ember') {
          fg.addColorStop(0, 'rgba(255,250,210,1)');
          fg.addColorStop(0.35, 'rgba(255,140,40,0.85)');
          fg.addColorStop(1, 'rgba(255,60,10,0)');
        } else {
          fg.addColorStop(0, 'rgba(240,255,200,1)');
          fg.addColorStop(0.35, 'rgba(134,239,172,0.85)');
          fg.addColorStop(1, 'rgba(74,222,128,0)');
        }
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(cx, cy, 54, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.18);
        const mg = ctx.createLinearGradient(0, -48, 0, 48);
        mg.addColorStop(0, '#dc4c3e');
        mg.addColorStop(0.5, '#b82924');
        mg.addColorStop(1, '#6b1c1c');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.quadraticCurveTo(9, -24, 15, -18);
        ctx.quadraticCurveTo(32, -26, 40, -16);
        ctx.quadraticCurveTo(28, -2, 22, 4);
        ctx.quadraticCurveTo(34, 16, 30, 24);
        ctx.quadraticCurveTo(14, 20, 6, 18);
        ctx.lineTo(2, 46);
        ctx.lineTo(-2, 46);
        ctx.lineTo(-6, 18);
        ctx.quadraticCurveTo(-14, 20, -30, 24);
        ctx.quadraticCurveTo(-34, 16, -22, 4);
        ctx.quadraticCurveTo(-28, -2, -40, -16);
        ctx.quadraticCurveTo(-32, -26, -15, -18);
        ctx.quadraticCurveTo(-9, -24, 0, -44);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,210,160,0.38)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -38); ctx.lineTo(0, 42);
        ctx.moveTo(0, -6); ctx.lineTo(30, -14);
        ctx.moveTo(0, -6); ctx.lineTo(-30, -14);
        ctx.moveTo(0, 8); ctx.lineTo(22, 18);
        ctx.moveTo(0, 8); ctx.lineTo(-22, 18);
        ctx.stroke();
        ctx.restore();
      }
      return toTex(c, { repeat: false, srgb: true });
    });
  }

  // =========================================================================
  // 11b. Studio Ghibli Hand-Painted Serrated Botanical Leaf Cluster (512x512)
  //      Crisp serrated maple / oak / birch / sakura / conifer needles for alphaTest 0.42
  // =========================================================================
  function resolveLeafStyle(style) {
    const s = String(style || 'mapleRed').trim();
    const aliases = {
      maple: 'mapleRed',
      autumn: 'mapleRed',
      crimson: 'mapleRed',
      frost: 'mapleBlue',
      ice: 'mapleBlue',
      gold: 'birch',
      golden: 'birch',
      willow: 'birch',
      sakura: 'cherry',
      blossom: 'cherry',
      emerald: 'oak',
      forest: 'oak',
      pine: 'snowPine',
      cedar: 'snowPine',
      spruce: 'snowPine',
    };
    return aliases[s] || s;
  }

  function traceSerratedMapleLeaf(ctx, len) {
    // Authentic 5-lobed palmate maple silhouette with crisp serrated margin teeth
    const s = len / 78;
    ctx.beginPath();
    ctx.moveTo(0, 32 * s); // petiole base
    ctx.lineTo(2.4 * s, 16 * s);
    // Lower-right lobe
    ctx.lineTo(18 * s, 21 * s);
    ctx.lineTo(26 * s, 14 * s);
    ctx.lineTo(38 * s, 18 * s);
    ctx.lineTo(33 * s, 8 * s);
    ctx.lineTo(44 * s, 5 * s);
    ctx.lineTo(28 * s, -2 * s);
    // Mid-right major lobe (serrated teeth)
    ctx.lineTo(42 * s, -12 * s);
    ctx.lineTo(50 * s, -10 * s);
    ctx.lineTo(62 * s, -24 * s);
    ctx.lineTo(48 * s, -28 * s);
    ctx.lineTo(54 * s, -38 * s);
    ctx.lineTo(34 * s, -34 * s);
    ctx.lineTo(24 * s, -22 * s);
    // Central tall lobe (double-serrated crown)
    ctx.lineTo(26 * s, -44 * s);
    ctx.lineTo(18 * s, -48 * s);
    ctx.lineTo(21 * s, -62 * s);
    ctx.lineTo(10 * s, -60 * s);
    ctx.lineTo(0, -78 * s); // sharp apex
    ctx.lineTo(-10 * s, -60 * s);
    ctx.lineTo(-21 * s, -62 * s);
    ctx.lineTo(-18 * s, -48 * s);
    ctx.lineTo(-26 * s, -44 * s);
    // Mid-left major lobe
    ctx.lineTo(-24 * s, -22 * s);
    ctx.lineTo(-34 * s, -34 * s);
    ctx.lineTo(-54 * s, -38 * s);
    ctx.lineTo(-48 * s, -28 * s);
    ctx.lineTo(-62 * s, -24 * s);
    ctx.lineTo(-50 * s, -10 * s);
    ctx.lineTo(-42 * s, -12 * s);
    // Lower-left lobe
    ctx.lineTo(-28 * s, -2 * s);
    ctx.lineTo(-44 * s, 5 * s);
    ctx.lineTo(-33 * s, 8 * s);
    ctx.lineTo(-38 * s, 18 * s);
    ctx.lineTo(-26 * s, 14 * s);
    ctx.lineTo(-18 * s, 21 * s);
    ctx.lineTo(-2.4 * s, 16 * s);
    ctx.closePath();
  }

  function traceOakLeaf(ctx, len) {
    // Deeply sinuate 7-lobed scalloped European oak leaf
    const s = len / 78;
    ctx.beginPath();
    ctx.moveTo(0, 34 * s);
    ctx.lineTo(2.5 * s, 20 * s);
    ctx.bezierCurveTo(18 * s, 18 * s, 24 * s, 8 * s, 14 * s, 3 * s);
    ctx.bezierCurveTo(32 * s, -2 * s, 38 * s, -16 * s, 20 * s, -18 * s);
    ctx.bezierCurveTo(40 * s, -26 * s, 42 * s, -44 * s, 18 * s, -44 * s);
    ctx.bezierCurveTo(28 * s, -54 * s, 22 * s, -68 * s, 8 * s, -64 * s);
    ctx.bezierCurveTo(6 * s, -76 * s, -6 * s, -76 * s, -8 * s, -64 * s);
    ctx.bezierCurveTo(-22 * s, -68 * s, -28 * s, -54 * s, -18 * s, -44 * s);
    ctx.bezierCurveTo(-42 * s, -44 * s, -40 * s, -26 * s, -20 * s, -18 * s);
    ctx.bezierCurveTo(-38 * s, -16 * s, -32 * s, -2 * s, -14 * s, 3 * s);
    ctx.bezierCurveTo(-24 * s, 8 * s, -18 * s, 18 * s, -2.5 * s, 20 * s);
    ctx.closePath();
  }

  function traceSerratedBirchLeaf(ctx, len) {
    // Pointed ovate doubly-serrated birch leaf with crisp saw-tooth margins
    const s = len / 76;
    const teeth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 28 * s);
    ctx.lineTo(2.2 * s, 16 * s);
    for (let i = 0; i < teeth; i++) {
      const t0 = i / teeth;
      const t1 = (i + 0.55) / teeth;
      const t2 = (i + 1.0) / teeth;
      const w0 = Math.sin(t0 * Math.PI) * 34 * s;
      const wPeak = Math.sin(t1 * Math.PI) * 40 * s + 3.5 * s;
      const wIn = Math.sin(t2 * Math.PI) * 31 * s;
      const y0 = lerp(16, -68, t0) * s;
      const yPeak = lerp(16, -68, t1) * s - 2.2 * s;
      const yIn = lerp(16, -68, t2) * s;
      if (i === 0) ctx.lineTo(w0, y0);
      ctx.lineTo(wPeak, yPeak);
      ctx.lineTo(wIn, yIn);
    }
    ctx.lineTo(0, -78 * s);
    for (let i = teeth - 1; i >= 0; i--) {
      const t1 = (i + 0.55) / teeth;
      const t0 = i / teeth;
      const wPeak = Math.sin(t1 * Math.PI) * 40 * s + 3.5 * s;
      const wIn = Math.sin(t0 * Math.PI) * 31 * s;
      const yPeak = lerp(16, -68, t1) * s - 2.2 * s;
      const yIn = lerp(16, -68, t0) * s;
      ctx.lineTo(-wPeak, yPeak);
      ctx.lineTo(-wIn, yIn);
    }
    ctx.lineTo(-2.2 * s, 16 * s);
    ctx.closePath();
  }

  function drawSakuraBlossom(ctx, hctx, len, baseCol, tipCol, throatCol) {
    const r = len * 0.48;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 - Math.PI * 0.5;
      ctx.save();
      ctx.rotate(a);
      const pg = ctx.createLinearGradient(0, 0, 0, -r * 1.15);
      pg.addColorStop(0, throatCol);
      pg.addColorStop(0.42, baseCol);
      pg.addColorStop(1, tipCol);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.bezierCurveTo(-r * 0.55, -r * 0.36, -r * 0.62, -r * 0.96, -r * 0.14, -r * 1.08);
      ctx.lineTo(0, -r * 0.88); // authentic sakura apical petal notch!
      ctx.lineTo(r * 0.14, -r * 1.08);
      ctx.bezierCurveTo(r * 0.62, -r * 0.96, r * 0.55, -r * 0.36, 0, -3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(130,38,76,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (hctx) {
        hctx.save();
        hctx.rotate(a);
        hctx.fillStyle = '#cfcfcf';
        hctx.beginPath();
        hctx.moveTo(0, -3);
        hctx.bezierCurveTo(-r * 0.55, -r * 0.36, -r * 0.62, -r * 0.96, -r * 0.14, -r * 1.08);
        hctx.lineTo(0, -r * 0.88);
        hctx.lineTo(r * 0.14, -r * 1.08);
        hctx.bezierCurveTo(r * 0.62, -r * 0.96, r * 0.55, -r * 0.36, 0, -3);
        hctx.closePath();
        hctx.fill();
        hctx.restore();
      }
      ctx.restore();
    }
    // Delicate rose-gold center stamens
    ctx.strokeStyle = 'rgba(220,120,145,0.85)';
    ctx.lineWidth = 1.4;
    for (let s = 0; s < 10; s++) {
      const sa = (s / 10) * Math.PI * 2;
      const sr = r * (0.28 + (s % 2) * 0.12);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
      ctx.stroke();
      ctx.fillStyle = '#fde078';
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawConiferNeedleSpray(ctx, hctx, len, darkCol, midCol, tipCol, snowCap, rng) {
    // Woody shoot spine + dense crisp radiating pine/cedar needles
    ctx.strokeStyle = '#332219';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, len * 0.35);
    ctx.lineTo(0, -len * 0.82);
    ctx.stroke();

    const needles = 30;
    for (let i = 0; i < needles; i++) {
      const t = i / (needles - 1);
      const ny = lerp(len * 0.30, -len * 0.78, t);
      const nLen = len * (0.46 - t * 0.24) * (0.86 + rng() * 0.28);
      for (const side of [-1, 1]) {
        const ang = side * (0.58 + (1 - t) * 0.32 + (rng() - 0.5) * 0.16);
        const tx = Math.sin(ang) * nLen;
        const ty = ny - Math.cos(ang) * nLen;
        const ng = ctx.createLinearGradient(0, ny, tx, ty);
        ng.addColorStop(0, darkCol);
        ng.addColorStop(0.55, midCol);
        ng.addColorStop(1, tipCol);
        ctx.strokeStyle = ng;
        ctx.lineWidth = 3.6 - t * 1.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, ny);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        if (hctx) {
          hctx.strokeStyle = t > 0.5 ? '#dedede' : '#b2b2b2';
          hctx.lineWidth = 3.2;
          hctx.lineCap = 'round';
          hctx.beginPath();
          hctx.moveTo(0, ny);
          hctx.lineTo(tx, ty);
          hctx.stroke();
        }
      }
    }
    // Sculpted crisp snow-frost cap resting along sunlit upper pine needles
    if (snowCap) {
      const sg = ctx.createLinearGradient(0, -len * 0.9, 0, -len * 0.2);
      sg.addColorStop(0, '#f4fbff');
      sg.addColorStop(0.6, '#d6ebfc');
      sg.addColorStop(1, '#9cc4e8');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(-len * 0.28, -len * 0.34);
      ctx.quadraticCurveTo(-len * 0.14, -len * 0.76, 0, -len * 0.88);
      ctx.quadraticCurveTo(len * 0.16, -len * 0.74, len * 0.26, -len * 0.38);
      ctx.quadraticCurveTo(len * 0.08, -len * 0.44, 0, -len * 0.36);
      ctx.quadraticCurveTo(-len * 0.10, -len * 0.44, -len * 0.28, -len * 0.34);
      ctx.closePath();
      ctx.fill();
    }
  }

  function serratedLeafCluster(style = 'mapleRed') {
    const resolved = resolveLeafStyle(style);
    return cached('serratedLeafCluster_' + resolved, () => {
      const sz = 512;
      const cx = sz * 0.5;
      const cy = sz * 0.5;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const hC = makeCanvas(sz, sz);
      const hctx = hC.getContext('2d');
      const rC = makeCanvas(sz, sz);
      const rctx = rC.getContext('2d');

      const rng = mulberry32(resolved.split('').reduce((a, ch) => a * 41 + ch.charCodeAt(0), 211));
      ctx.clearRect(0, 0, sz, sz);
      hctx.fillStyle = '#404040';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#9e9e9e';
      rctx.fillRect(0, 0, sz, sz);

      // [shadowDark, shadowMid, midBase, midBright, hiMain, hiRim, veinCol]
      const palettes = {
        mapleRed: ['#460c12', '#70151b', '#a82220', '#d84534', '#f2744a', '#ffc478', 'rgba(255,212,158,0.44)'],
        mapleBlue: ['#161e4a', '#24357c', '#3c62bc', '#669ae8', '#9ecbf8', '#e4f4ff', 'rgba(220,244,255,0.48)'],
        birch: ['#233e15', '#3b6420', '#638f2c', '#98bc3e', '#d2dc58', '#f8f69e', 'rgba(250,248,184,0.46)'],
        cherry: ['#7a254c', '#ae4472', '#df76a2', '#f7aecb', '#fde0ec', '#ffffff', 'rgba(190,62,108,0.36)'],
        oak: ['#112b18', '#1b4728', '#2a683a', '#468d4e', '#74b464', '#b4dc88', 'rgba(208,242,168,0.40)'],
        snowPine: ['#0e2124', '#18373b', '#265052', '#3d706c', '#9ec4dc', '#eef8ff', 'rgba(218,240,255,0.42)'],
      };
      const pal = palettes[resolved] || palettes.mapleRed;

      // Subtle dark branching woody twigs connecting the cluster core
      ctx.strokeStyle = resolved === 'snowPine' ? '#2c221d' : '#3a271c';
      ctx.lineCap = 'round';
      for (let t = 0; t < 6; t++) {
        const a = (t / 6) * Math.PI * 2 + (rng() - 0.5) * 0.45;
        const rEnd = 90 + rng() * 68;
        ctx.lineWidth = 4.5 - t * 0.3;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 16);
        ctx.quadraticCurveTo(cx + Math.cos(a + 0.25) * rEnd * 0.5, cy + Math.sin(a + 0.25) * rEnd * 0.5, cx + Math.cos(a) * rEnd, cy + Math.sin(a) * rEnd);
        ctx.stroke();
      }

      // Build 24 organically distributed leaves across 3 Ghibli depth-light tiers
      const leaves = [];
      // Tier 0: Inner backlit shadow depth (8 leaves)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + (rng() - 0.5) * 0.36;
        const rad = 36 + rng() * 88;
        leaves.push({
          tier: 0,
          x: cx + Math.cos(a) * rad * 1.06,
          y: cy + 14 + Math.sin(a) * rad * 0.90,
          rot: a + Math.PI * 0.5 + (rng() - 0.5) * 0.6,
          len: 92 + rng() * 34,
        });
      }
      // Tier 1: Mid lush canopy body (9 leaves)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.28 + (rng() - 0.5) * 0.32;
        const rad = 64 + rng() * 98;
        leaves.push({
          tier: 1,
          x: cx + Math.cos(a) * rad * 1.08,
          y: cy + Math.sin(a) * rad * 0.92,
          rot: a + Math.PI * 0.5 + (rng() - 0.5) * 0.55,
          len: 96 + rng() * 34,
        });
      }
      // Tier 2: Sun-kissed outer rim highlight leaves (7 leaves, biased slightly upper-left)
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * 0.92 + (i / 6.5) * Math.PI * 1.78 + (rng() - 0.5) * 0.24;
        const rad = 52 + rng() * 112;
        leaves.push({
          tier: 2,
          x: cx + Math.cos(a) * rad * 1.04,
          y: cy - 18 + Math.sin(a) * rad * 0.86,
          rot: a + Math.PI * 0.5 + (rng() - 0.5) * 0.5,
          len: 86 + rng() * 32,
        });
      }

      for (let idx = 0; idx < leaves.length; idx++) {
        const lf = leaves[idx];
        const baseCol = lf.tier === 0 ? pal[0] : lf.tier === 1 ? pal[2] : pal[4];
        const tipCol = lf.tier === 0 ? pal[1] : lf.tier === 1 ? pal[3] : pal[5];
        const hCol = lf.tier === 0 ? '#787878' : lf.tier === 1 ? '#b8b8b8' : '#ebebeb';
        const rCol = lf.tier === 2 ? '#787878' : '#969696';

        ctx.save();
        ctx.translate(lf.x, lf.y);
        ctx.rotate(lf.rot);
        hctx.save();
        hctx.translate(lf.x, lf.y);
        hctx.rotate(lf.rot);
        rctx.save();
        rctx.translate(lf.x, lf.y);
        rctx.rotate(lf.rot);

        if (resolved === 'cherry') {
          if (idx % 4 === 0 && lf.tier < 2) {
            // Mix subtle fresh serrated spring cherry leaves behind blossoms
            traceSerratedBirchLeaf(ctx, lf.len * 0.82);
            const lg = ctx.createLinearGradient(0, 18, 0, -lf.len * 0.8);
            lg.addColorStop(0, '#36582a');
            lg.addColorStop(1, '#7eb056');
            ctx.fillStyle = lg;
            ctx.fill();
            ctx.strokeStyle = 'rgba(218,246,184,0.45)';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -lf.len * 0.68); ctx.stroke();
          } else {
            drawSakuraBlossom(ctx, hctx, lf.len * 0.96, baseCol, tipCol, pal[0]);
          }
        } else if (resolved === 'snowPine') {
          drawConiferNeedleSpray(
            ctx,
            hctx,
            lf.len * 0.95,
            pal[0],
            lf.tier === 0 ? pal[1] : pal[2],
            lf.tier === 2 ? pal[3] : pal[2],
            lf.tier === 2 || (lf.tier === 1 && idx % 2 === 0),
            rng
          );
        } else {
          // Maple / Oak / Birch serrated crisp leaf
          const traceFn = resolved === 'oak' ? traceOakLeaf : resolved === 'birch' ? traceSerratedBirchLeaf : traceSerratedMapleLeaf;

          // Subtle soft drop shadow onto underlying leaves
          ctx.save();
          ctx.translate(3, 5);
          traceFn(ctx, lf.len);
          ctx.fillStyle = 'rgba(10,8,12,0.22)';
          ctx.fill();
          ctx.restore();

          // Opaque painterly gradient leaf body
          traceFn(ctx, lf.len);
          const lg = ctx.createLinearGradient(0, lf.len * 0.25, 0, -lf.len * 0.95);
          lg.addColorStop(0.0, baseCol);
          lg.addColorStop(0.62, tipCol);
          lg.addColorStop(1.0, lf.tier === 2 ? pal[5] : tipCol);
          ctx.fillStyle = lg;
          ctx.fill();

          // Subtle dark crisp margin outline (prevents soft halo & defines serrated teeth!)
          ctx.strokeStyle = pal[0];
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Crisp Ghibli botanical veins (midrib + lateral radiating veins)
          ctx.strokeStyle = pal[6];
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, lf.len * 0.24);
          ctx.lineTo(0, -lf.len * 0.84);
          if (resolved === 'mapleRed' || resolved === 'mapleBlue') {
            ctx.moveTo(0, 0); ctx.lineTo(lf.len * 0.62, -lf.len * 0.28);
            ctx.moveTo(0, 0); ctx.lineTo(-lf.len * 0.62, -lf.len * 0.28);
            ctx.moveTo(0, lf.len * 0.08); ctx.lineTo(lf.len * 0.42, lf.len * 0.14);
            ctx.moveTo(0, lf.len * 0.08); ctx.lineTo(-lf.len * 0.42, lf.len * 0.14);
            ctx.moveTo(0, -lf.len * 0.34); ctx.lineTo(lf.len * 0.22, -lf.len * 0.56);
            ctx.moveTo(0, -lf.len * 0.34); ctx.lineTo(-lf.len * 0.22, -lf.len * 0.56);
          } else {
            for (let v = 0; v < 4; v++) {
              const vy = lerp(lf.len * 0.04, -lf.len * 0.58, v / 3);
              const vw = lf.len * (0.32 - v * 0.05);
              ctx.moveTo(0, vy); ctx.lineTo(vw, vy - vw * 0.55);
              ctx.moveTo(0, vy); ctx.lineTo(-vw, vy - vw * 0.55);
            }
          }
          ctx.stroke();

          // Height & roughness silhouette
          traceFn(hctx, lf.len);
          hctx.fillStyle = hCol;
          hctx.fill();
          hctx.strokeStyle = '#ffffff';
          hctx.lineWidth = 1.6;
          hctx.beginPath(); hctx.moveTo(0, lf.len * 0.2); hctx.lineTo(0, -lf.len * 0.8); hctx.stroke();

          traceFn(rctx, lf.len);
          rctx.fillStyle = rCol;
          rctx.fill();
        }

        ctx.restore();
        hctx.restore();
        rctx.restore();
      }

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 2.2, false);
      const mapTex = toTex(c, { repeat: false, srgb: true });
      return attachPbrUserData(mapTex, {
        normalMap: toTex(normalC, { repeat: false, srgb: false }),
        roughnessMap: toTex(rC, { repeat: false, srgb: false }),
        normalScale: 0.45,
      });
    });
  }

  function foliageCluster(style = 'mapleRed') {
    return serratedLeafCluster(style);
  }

  // =========================================================================
  // 11c. Painterly Wildflower & Soft Curved Grass Tuft Alpha Card (128x128)
  // =========================================================================
  function wildflowerTuft(accentHex = '#fef08a', grassHex = '#3d6e38') {
    return cached('wfTuft_' + accentHex + '_' + grassHex, () => {
      const sz = 128;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rng = mulberry32(accentHex.charCodeAt(1) * 733 + grassHex.charCodeAt(2) * 97);
      ctx.clearRect(0, 0, sz, sz);

      for (let i = 0; i < 11; i++) {
        const bx = 26 + (i / 10) * 76 + (rng() - 0.5) * 6;
        const tipX = bx + (bx - 64) * 0.45 + (rng() - 0.5) * 18;
        const tipY = 26 + rng() * 44;
        const g = ctx.createLinearGradient(bx, 126, tipX, tipY);
        g.addColorStop(0, '#1e3820');
        g.addColorStop(0.55, grassHex);
        g.addColorStop(1, '#79a864');
        ctx.strokeStyle = g;
        ctx.lineWidth = 3.2 + rng() * 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, 126);
        ctx.quadraticCurveTo((bx + tipX) * 0.5, (126 + tipY) * 0.45, tipX, tipY);
        ctx.stroke();
      }

      const blossoms = 4 + Math.floor(rng() * 3);
      for (let f = 0; f < blossoms; f++) {
        const fx = 28 + rng() * 72;
        const fy = 30 + rng() * 44;
        const pr = 5.5 + rng() * 3.8;
        ctx.fillStyle = accentHex;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(fx + Math.cos(a) * pr * 0.65, fy + Math.sin(a) * pr * 0.65, pr * 0.55, pr * 0.36, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath(); ctx.arc(fx, fy, pr * 0.34, 0, Math.PI * 2); ctx.fill();
      }
      return toTex(c, { repeat: false, srgb: true });
    });
  }

  // =========================================================================
  // 12. Warm / Cool Mullioned Window Panes (512x512 + Pure-Black-Frame Emissive)
  // =========================================================================
  function windowPanes(warm = true) {
    return cached('windowPanes_' + (warm ? 'w' : 'c'), () => {
      const sz = 512;
      const mapC = makeCanvas(sz, sz);
      const emisC = makeCanvas(sz, sz);
      const hC = makeCanvas(sz, sz);
      const rC = makeCanvas(sz, sz);

      const panes = [
        [26, 26, 218, 146], [268, 26, 218, 146],
        [26, 188, 218, 142], [268, 188, 218, 142],
        [26, 346, 218, 140], [268, 346, 218, 140],
      ];

      function renderWindowPass(canvas, mode) {
        const ctx = canvas.getContext('2d');
        const isMap = mode === 'map';
        const isEmis = mode === 'emis';
        const isHeight = mode === 'height';
        const isRough = mode === 'rough';

        // Outer timber frame backing (pure black on emissive!)
        ctx.fillStyle = isEmis ? '#000000' : isHeight ? '#e8e8e8' : isRough ? '#c2c2c2' : '#261a14';
        ctx.fillRect(0, 0, sz, sz);

        for (let pi = 0; pi < panes.length; pi++) {
          const [px, py, pw, ph] = panes[pi];
          ctx.save();
          ctx.beginPath();
          ctx.rect(px, py, pw, ph);
          ctx.clip();

          if (isHeight) {
            ctx.fillStyle = '#565656';
            ctx.fillRect(px, py, pw, ph);
          } else if (isRough) {
            ctx.fillStyle = '#1e1e1e'; // glossy glass panes
            ctx.fillRect(px, py, pw, ph);
          } else {
            // Individual luminous glass pane gradient with subtle interior hearth/twilight depth
            const gcx = px + pw * (warm ? 0.5 : 0.45);
            const gcy = py + ph * (warm ? 0.58 : 0.35);
            const rg = ctx.createRadialGradient(gcx, gcy, 12, gcx, gcy, Math.max(pw, ph) * 0.92);
            if (warm) {
              rg.addColorStop(0.0, isEmis ? '#fff8c8' : '#fff7cc');
              rg.addColorStop(0.45, isEmis ? '#f8b428' : '#f5a824');
              rg.addColorStop(0.85, isEmis ? '#b8560c' : '#b45309');
              rg.addColorStop(1.0, isEmis ? '#6e2c06' : '#5e2708');
            } else {
              rg.addColorStop(0.0, isEmis ? '#d8f4ff' : '#e6f6ff');
              rg.addColorStop(0.50, isEmis ? '#62bdf8' : '#7dd3fc');
              rg.addColorStop(0.88, isEmis ? '#1d56cc' : '#1d4ed8');
              rg.addColorStop(1.0, isEmis ? '#0e2872' : '#122b6e');
            }
            ctx.fillStyle = rg;
            ctx.fillRect(px, py, pw, ph);

            // Soft diagonal specular reflection sheen on diffuse glass
            if (isMap) {
              const refG = ctx.createLinearGradient(px, py, px + pw, py + ph);
              refG.addColorStop(0.0, 'rgba(255,255,255,0)');
              refG.addColorStop(0.38, 'rgba(255,255,255,0.22)');
              refG.addColorStop(0.46, 'rgba(255,255,255,0)');
              refG.addColorStop(0.68, 'rgba(255,255,255,0.12)');
              refG.addColorStop(0.75, 'rgba(255,255,255,0)');
              ctx.fillStyle = refG;
              ctx.fillRect(px, py, pw, ph);
            }

            // Subtle recessed perimeter sash shadow inside each pane
            ctx.strokeStyle = isEmis ? 'rgba(0,0,0,0.45)' : 'rgba(18,12,8,0.42)';
            ctx.lineWidth = 8;
            ctx.strokeRect(px, py, pw, ph);
          }

          // Delicate diamond leaded glass muntin grid inside pane (pure black on emissive!)
          ctx.strokeStyle = isEmis ? '#000000' : isHeight ? '#9c9c9c' : isRough ? '#989898' : 'rgba(26,18,14,0.68)';
          ctx.lineWidth = 2.6;
          const diagStep = 48;
          ctx.beginPath();
          for (let d = -ph; d < pw + ph; d += diagStep) {
            ctx.moveTo(px + d, py);
            ctx.lineTo(px + d - ph, py + ph);
            ctx.moveTo(px + d, py);
            ctx.lineTo(px + d + ph, py + ph);
          }
          ctx.stroke();

          ctx.restore();
        }

        // Chamfered wooden frame highlights on diffuse map (kept zero on emissive!)
        if (isMap) {
          ctx.strokeStyle = 'rgba(255,235,205,0.15)';
          ctx.lineWidth = 2;
          for (const [px, py, pw, ph] of panes) {
            ctx.strokeRect(px - 2, py - 2, pw + 4, ph + 4);
          }
          ctx.strokeStyle = '#120b07';
          ctx.lineWidth = 4;
          ctx.strokeRect(2, 2, sz - 4, sz - 4);
        } else if (isEmis) {
          // Reinforce pure black frames & mullions
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 24;
          ctx.strokeRect(12, 12, sz - 24, sz - 24);
          ctx.lineWidth = 22;
          ctx.beginPath();
          ctx.moveTo(sz * 0.5, 0); ctx.lineTo(sz * 0.5, sz);
          ctx.moveTo(0, 180); ctx.lineTo(sz, 180);
          ctx.moveTo(0, 338); ctx.lineTo(sz, 338);
          ctx.stroke();
        }
      }

      renderWindowPass(mapC, 'map');
      renderWindowPass(emisC, 'emis');
      renderWindowPass(hC, 'height');
      renderWindowPass(rC, 'rough');

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 3.6, false);
      const mapTex = toTex(mapC, { repeat: false, srgb: true });
      return attachPbrUserData(mapTex, {
        emissiveMap: toTex(emisC, { repeat: false, srgb: true }),
        normalMap: toTex(normalC, { repeat: false, srgb: false }),
        roughnessMap: toTex(rC, { repeat: false, srgb: false }),
        normalScale: 0.72,
      });
    });
  }

  // =========================================================================
  // 13. Baroque Classical Aristocratic Oil Painting Portraits (512x640!)
  //     Replaces stick-figure oval portraits with layered Old Master portraiture:
  //     Chiaroscuro velvet drapery, sculpted anatomy, detailed eyes/nose/lips,
  //     silk lace, royal-blue sash & heraldic crest, linen canvas weave & impasto.
  // =========================================================================
  function portraitCanvas(seed = 1) {
    const idx = ((Math.floor(Number(seed) || 0) % 6) + 6) % 6;
    return cached('portrait_v2_' + idx, () => {
      const w = 512;
      const h = 640;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      const rng = mulberry32(78901 + idx * 1307);

      const profiles = [
        // 0: Patriarch / Duke (silver hair, midnight royal velvet, blue Order sash, sculpted beard)
        {
          isLady: false,
          bgDark: '#0e1626', bgMid: '#1f3154', bgGlow: '#3c537e',
          curtainDark: '#260b14', curtainHi: '#5a1b2a',
          garbDark: '#0d1b44', garbMid: '#1a3578', garbHi: '#3458a8',
          sashCol: '#1658eb',
          hairDark: '#7a879a', hairMid: '#bfcadd', hairHi: '#eef4fc',
          eyeCol: '#2458b8', skinLit: '#f6d8be', skinMid: '#dcac88', skinShad: '#8f5f46',
          hasBeard: true, hasArmor: false, hasDiadem: false,
        },
        // 1: Duchess / Matriarch (champagne-gold Baroque curls, crimson brocade, Venetian lace, tiara)
        {
          isLady: true,
          bgDark: '#1b1018', bgMid: '#3a2030', bgGlow: '#6b3e4c',
          curtainDark: '#101d38', curtainHi: '#243e72',
          garbDark: '#4a0d19', garbMid: '#86192c', garbHi: '#be3648',
          sashCol: '#1658eb',
          hairDark: '#785224', hairMid: '#c69346', hairHi: '#f4d996',
          eyeCol: '#2e68c8', skinLit: '#fbe2cd', skinMid: '#e4b896', skinShad: '#9c6c54',
          hasBeard: false, hasArmor: false, hasDiadem: true,
        },
        // 2: Grand Chancellor (chestnut waves, deep emerald velvet doublet, pleated lace cravat)
        {
          isLady: false,
          bgDark: '#0e1a18', bgMid: '#1e3832', bgGlow: '#3c6155',
          curtainDark: '#2b190d', curtainHi: '#603b22',
          garbDark: '#0c2c1d', garbMid: '#184e35', garbHi: '#2d7652',
          sashCol: '#c69436',
          hairDark: '#2c1810', hairMid: '#5e3622', hairHi: '#9a6240',
          eyeCol: '#2b6b4c', skinLit: '#f4d5ba', skinMid: '#d6a480', skinShad: '#8a5940',
          hasBeard: true, hasArmor: false, hasDiadem: false,
        },
        // 3: Snow-Porcelain Noble Lady (platinum-silver updo, royal sapphire gown, ivory lace, tiara)
        {
          isLady: true,
          bgDark: '#0f1428', bgMid: '#242e58', bgGlow: '#465896',
          curtainDark: '#24182e', curtainHi: '#4e3562',
          garbDark: '#0d225e', garbMid: '#1646b4', garbHi: '#3c76e8',
          sashCol: '#e4c26c',
          hairDark: '#8294ae', hairMid: '#cad8ec', hairHi: '#f5f9ff',
          eyeCol: '#1c62d8', skinLit: '#fde8d8', skinMid: '#e6c0a4', skinShad: '#9c7260',
          hasBeard: false, hasArmor: false, hasDiadem: true,
        },
        // 4: Knight Commander / Margrave (dark obsidian hair, gilded gorget armor, crimson mantle)
        {
          isLady: false,
          bgDark: '#14151c', bgMid: '#2a2d3d', bgGlow: '#52556b',
          curtainDark: '#360c14', curtainHi: '#6b1a26',
          garbDark: '#1b202e', garbMid: '#363f54', garbHi: '#687694',
          sashCol: '#1658eb',
          hairDark: '#14161e', hairMid: '#2c303e', hairHi: '#5a627a',
          eyeCol: '#4c5f82', skinLit: '#f0cdb2', skinMid: '#d09b78', skinShad: '#82523c',
          hasBeard: false, hasArmor: true, hasDiadem: false,
        },
        // 5: Young Countess (warm auburn waves, plum-rose velvet bodice, pearl choker, sapphire drop)
        {
          isLady: true,
          bgDark: '#1a121c', bgMid: '#39263e', bgGlow: '#66456c',
          curtainDark: '#16243e', curtainHi: '#304c7a',
          garbDark: '#3e122c', garbMid: '#722250', garbHi: '#a63e78',
          sashCol: '#1658eb',
          hairDark: '#4a1e14', hairMid: '#8c3e26', hairHi: '#d47c4e',
          eyeCol: '#3864a8', skinLit: '#fce4d0', skinMid: '#e3b592', skinShad: '#98664e',
          hasBeard: false, hasArmor: false, hasDiadem: true,
        },
      ];
      const P = profiles[idx];

      // ---- LAYER 1: Chiaroscuro Venetian Museum Backdrop & Velvet Drapery ----
      const bgGrad = ctx.createRadialGradient(w * 0.56, h * 0.34, 24, w * 0.50, h * 0.44, h * 0.68);
      bgGrad.addColorStop(0.0, P.bgGlow);
      bgGrad.addColorStop(0.42, P.bgMid);
      bgGrad.addColorStop(1.0, P.bgDark);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle classical architectural column shadow in background right
      const colG = ctx.createLinearGradient(w * 0.72, 0, w * 0.96, 0);
      colG.addColorStop(0, 'rgba(0,0,0,0)');
      colG.addColorStop(0.35, 'rgba(255,236,204,0.06)');
      colG.addColorStop(0.75, 'rgba(0,0,0,0.22)');
      colG.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = colG;
      ctx.fillRect(w * 0.72, 0, w * 0.28, h);

      // Draped Baroque velvet curtain sweeping down left side with rich cylindrical folds
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.44, 0);
      ctx.bezierCurveTo(w * 0.34, h * 0.16, w * 0.18, h * 0.34, w * 0.14, h * 0.58);
      ctx.bezierCurveTo(w * 0.11, h * 0.72, w * 0.08, h * 0.88, 0, h);
      ctx.closePath();
      const curtG = ctx.createLinearGradient(0, 0, w * 0.38, h * 0.22);
      curtG.addColorStop(0.0, P.curtainDark);
      curtG.addColorStop(0.35, P.curtainHi);
      curtG.addColorStop(0.62, P.curtainDark);
      curtG.addColorStop(0.84, P.curtainHi);
      curtG.addColorStop(1.0, P.curtainDark);
      ctx.fillStyle = curtG;
      ctx.fill();
      // Subtle gilded tassel border along draped curtain edge
      ctx.strokeStyle = 'rgba(226,188,104,0.52)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.43, 0);
      ctx.bezierCurveTo(w * 0.33, h * 0.16, w * 0.18, h * 0.34, w * 0.14, h * 0.58);
      ctx.stroke();
      ctx.restore();

      // ---- LAYER 2: Back Hair Mass (for cascading Baroque ladies / long-haired lords) ----
      const faceCx = w * 0.51;
      const faceCy = h * 0.345;
      if (P.isLady) {
        ctx.save();
        const bhG = ctx.createRadialGradient(faceCx - 16, faceCy - 18, 22, faceCx, faceCy + 28, 128);
        bhG.addColorStop(0, P.hairMid);
        bhG.addColorStop(0.65, P.hairDark);
        bhG.addColorStop(1, '#120c0a');
        ctx.fillStyle = bhG;
        ctx.beginPath();
        ctx.moveTo(faceCx - 66, faceCy - 46);
        ctx.bezierCurveTo(faceCx - 104, faceCy + 18, faceCx - 96, faceCy + 114, faceCx - 62, faceCy + 158);
        ctx.bezierCurveTo(faceCx - 20, faceCy + 178, faceCx + 30, faceCy + 176, faceCx + 68, faceCy + 148);
        ctx.bezierCurveTo(faceCx + 102, faceCy + 104, faceCx + 104, faceCy + 14, faceCx + 66, faceCy - 48);
        ctx.closePath();
        ctx.fill();
        // Soft cascading shoulder ringlets
        for (const side of [-1, 1]) {
          for (let k = 0; k < 4; k++) {
            ctx.strokeStyle = k % 2 === 0 ? P.hairHi : P.hairMid;
            ctx.lineWidth = 7 - k;
            ctx.globalAlpha = 0.32;
            ctx.beginPath();
            ctx.moveTo(faceCx + side * (58 + k * 6), faceCy + 24);
            ctx.bezierCurveTo(
              faceCx + side * (86 + k * 5), faceCy + 68,
              faceCx + side * (50 + k * 8), faceCy + 108,
              faceCx + side * (72 + k * 5), faceCy + 152
            );
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1.0;
        ctx.restore();
      } else {
        // Aristocratic shoulder-brushing back locks
        ctx.fillStyle = P.hairDark;
        ctx.beginPath();
        ctx.ellipse(faceCx, faceCy + 16, 74, 86, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // ---- LAYER 3: Sculpted Aristocratic Shoulders, Velvet Gown / Mantle & Regalia ----
      const shY = h * 0.585;
      ctx.save();
      ctx.beginPath();
      if (P.isLady) {
        ctx.moveTo(w * 0.08, h);
        ctx.bezierCurveTo(w * 0.11, h * 0.72, w * 0.18, shY + 12, w * 0.32, shY - 6);
        ctx.quadraticCurveTo(w * 0.50, shY - 14, w * 0.70, shY - 4);
        ctx.bezierCurveTo(w * 0.84, shY + 14, w * 0.90, h * 0.72, w * 0.93, h);
      } else {
        ctx.moveTo(w * 0.04, h);
        ctx.bezierCurveTo(w * 0.08, h * 0.70, w * 0.14, shY - 6, w * 0.32, shY - 22);
        ctx.quadraticCurveTo(w * 0.50, shY - 30, w * 0.70, shY - 20);
        ctx.bezierCurveTo(w * 0.88, shY - 4, w * 0.93, h * 0.70, w * 0.96, h);
      }
      ctx.closePath();

      const garbG = ctx.createLinearGradient(w * 0.16, shY, w * 0.88, h * 0.92);
      garbG.addColorStop(0.0, P.garbHi);
      garbG.addColorStop(0.36, P.garbMid);
      garbG.addColorStop(0.74, P.garbDark);
      garbG.addColorStop(1.0, '#090a12');
      ctx.fillStyle = garbG;
      ctx.fill();

      // Rich painterly velvet drapery folds across mantle & sleeves
      ctx.clip();
      for (let f = 0; f < 7; f++) {
        const fx = w * (0.14 + f * 0.12);
        const foldG = ctx.createLinearGradient(fx - 26, shY, fx + 26, h);
        foldG.addColorStop(0, 'rgba(0,0,0,0)');
        foldG.addColorStop(0.35, f < 3 ? 'rgba(255,240,220,0.12)' : 'rgba(255,240,220,0.05)');
        foldG.addColorStop(0.68, 'rgba(0,0,0,0.34)');
        foldG.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = foldG;
        ctx.beginPath();
        ctx.moveTo(fx - 18, shY - 20);
        ctx.quadraticCurveTo(fx + (f - 3) * 14, h * 0.78, fx - 32 + f * 12, h + 10);
        ctx.lineTo(fx + 28 + f * 12, h + 10);
        ctx.quadraticCurveTo(fx + 22 + (f - 3) * 14, h * 0.78, fx + 26, shY - 20);
        ctx.closePath();
        ctx.fill();
      }

      // Ceremonial steel-and-gold gorget pauldron for Knight Commander
      if (P.hasArmor) {
        const armG = ctx.createLinearGradient(w * 0.24, shY - 24, w * 0.76, shY + 88);
        armG.addColorStop(0.0, '#dce6f4');
        armG.addColorStop(0.32, '#8fa0ba');
        armG.addColorStop(0.65, '#465268');
        armG.addColorStop(1.0, '#1e2432');
        ctx.fillStyle = armG;
        ctx.beginPath();
        ctx.moveTo(w * 0.24, shY - 12);
        ctx.quadraticCurveTo(w * 0.50, shY + 110, w * 0.76, shY - 12);
        ctx.lineTo(w * 0.70, shY - 28);
        ctx.quadraticCurveTo(w * 0.50, shY + 26, w * 0.30, shY - 28);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e8c468';
        ctx.lineWidth = 4.5;
        ctx.stroke();
      }

      // Royal-Blue / Gold Diagonal Silk Order Sash with moire sheen & braided gold trim
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(w * 0.24, shY - 22);
      ctx.lineTo(w * 0.35, shY - 28);
      ctx.lineTo(w * 0.82, h);
      ctx.lineTo(w * 0.67, h);
      ctx.closePath();
      const sRGB = parseHexColor(P.sashCol, [22, 88, 235]);
      const sashG = ctx.createLinearGradient(w * 0.26, shY, w * 0.78, h);
      sashG.addColorStop(0.0, rgbStr(sRGB[0] + 45, sRGB[1] + 55, sRGB[2] + 35));
      sashG.addColorStop(0.45, rgbStr(sRGB[0], sRGB[1], sRGB[2]));
      sashG.addColorStop(1.0, rgbStr(sRGB[0] * 0.45, sRGB[1] * 0.45, sRGB[2] * 0.55));
      ctx.fillStyle = sashG;
      ctx.fill();
      ctx.strokeStyle = '#f0cc74';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();

      // Gold embroidered lapels / stomacher filigree
      ctx.strokeStyle = 'rgba(238,200,112,0.72)';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 4; i++) {
        const ey = shY + 72 + i * 32;
        ctx.beginPath();
        ctx.moveTo(w * 0.44 - i * 4, ey);
        ctx.quadraticCurveTo(w * 0.51, ey + 14, w * 0.58 + i * 4, ey);
        ctx.stroke();
      }
      ctx.restore();

      // ---- LAYER 4: Graceful Sculpted Neck, Collarbone & Chiaroscuro Bust ----
      ctx.save();
      const neckG = ctx.createLinearGradient(faceCx - 38, faceCy + 82, faceCx + 42, faceCy + 168);
      neckG.addColorStop(0.0, P.skinLit);
      neckG.addColorStop(0.54, P.skinMid);
      neckG.addColorStop(1.0, P.skinShad);
      ctx.fillStyle = neckG;
      if (P.isLady) {
        // Elegant Baroque decolletage & tapered swan neck
        ctx.beginPath();
        ctx.moveTo(faceCx - 24, faceCy + 70);
        ctx.bezierCurveTo(faceCx - 24, faceCy + 118, faceCx - 48, shY - 18, faceCx - 92, shY + 6);
        ctx.quadraticCurveTo(faceCx, shY + 56, faceCx + 88, shY + 4);
        ctx.bezierCurveTo(faceCx + 44, shY - 18, faceCx + 24, faceCy + 118, faceCx + 24, faceCy + 70);
        ctx.closePath();
        ctx.fill();
        // Delicate collarbone highlight & hollow shadow
        ctx.strokeStyle = 'rgba(255,244,230,0.42)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(faceCx - 66, shY + 4); ctx.quadraticCurveTo(faceCx - 26, shY + 14, faceCx - 8, shY + 12);
        ctx.moveTo(faceCx + 62, shY + 4); ctx.quadraticCurveTo(faceCx + 26, shY + 14, faceCx + 8, shY + 12);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(faceCx - 32, faceCy + 68);
        ctx.quadraticCurveTo(faceCx - 34, faceCy + 128, faceCx - 46, shY - 4);
        ctx.quadraticCurveTo(faceCx, shY + 26, faceCx + 46, shY - 4);
        ctx.quadraticCurveTo(faceCx + 34, faceCy + 128, faceCx + 32, faceCy + 68);
        ctx.closePath();
        ctx.fill();
      }
      // Deep warm-umber cast shadow directly beneath the jawline & chin
      const chinSh = ctx.createRadialGradient(faceCx + 6, faceCy + 84, 8, faceCx + 6, faceCy + 100, 52);
      chinSh.addColorStop(0, 'rgba(66,34,22,0.68)');
      chinSh.addColorStop(0.65, 'rgba(84,46,30,0.34)');
      chinSh.addColorStop(1, 'rgba(84,46,30,0)');
      ctx.fillStyle = chinSh;
      ctx.fillRect(faceCx - 54, faceCy + 68, 108, 72);
      ctx.restore();

      // Delicate Venetian Lace Collar / Pleated Aristocratic Cravat & Royal Jewel Crest
      if (P.isLady) {
        // Scalloped translucent Venetian ivory lace Bertha neckline
        ctx.save();
        const scallops = 11;
        for (let s = 0; s < scallops; s++) {
          const t = s / (scallops - 1);
          const lx = lerp(faceCx - 98, faceCx + 96, t);
          const ly = shY + 6 + Math.sin(t * Math.PI) * 44;
          ctx.fillStyle = 'rgba(248,244,236,0.72)';
          ctx.beginPath();
          ctx.arc(lx, ly, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(218,205,186,0.65)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        // Individual shaded pearl strand necklace
        for (let p = 0; p < 15; p++) {
          const t = p / 14;
          const px = lerp(faceCx - 52, faceCx + 50, t);
          const py = shY - 22 + Math.sin(t * Math.PI) * 34;
          const pg = ctx.createRadialGradient(px - 1.5, py - 1.5, 0.5, px, py, 4.4);
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(0.6, '#e8e2d8');
          pg.addColorStop(1, '#988c7e');
          ctx.fillStyle = pg;
          ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else {
        // Sculpted pleated white silk jabot / aristocratic lace cravat
        ctx.save();
        for (let tier = 0; tier < 3; tier++) {
          const ty = shY - 24 + tier * 24;
          const tw = 38 - tier * 5;
          const crG = ctx.createLinearGradient(faceCx - tw, ty, faceCx + tw, ty + 28);
          crG.addColorStop(0.0, '#fbf8f2');
          crG.addColorStop(0.55, '#e8e0d2');
          crG.addColorStop(1.0, '#a89c8c');
          ctx.fillStyle = crG;
          ctx.beginPath();
          ctx.moveTo(faceCx - tw * 0.72, ty);
          ctx.quadraticCurveTo(faceCx - tw, ty + 20, faceCx - tw * 0.35, ty + 30);
          ctx.quadraticCurveTo(faceCx, ty + 36, faceCx + tw * 0.35, ty + 30);
          ctx.quadraticCurveTo(faceCx + tw, ty + 20, faceCx + tw * 0.72, ty);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(130,118,104,0.45)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Jeweled Gold & Sapphire Ducal House Crest Brooch / Star Order Medal
      const bx = faceCx;
      const by = P.isLady ? shY + 54 : shY + 56;
      const bgHalo = ctx.createRadialGradient(bx, by, 4, bx, by, 26);
      bgHalo.addColorStop(0, 'rgba(248,218,136,0.42)');
      bgHalo.addColorStop(1, 'rgba(248,218,136,0)');
      ctx.fillStyle = bgHalo;
      ctx.beginPath(); ctx.arc(bx, by, 26, 0, Math.PI * 2); ctx.fill();

      // 8-point gilded filigree bezel
      ctx.fillStyle = '#e5be62';
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rr = (i & 1) === 0 ? 19 : 11;
        const px = bx + Math.cos(a) * rr;
        const py = by + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#785216';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Cut royal sapphire cabochon center
      const gemG = ctx.createRadialGradient(bx - 3, by - 3, 1, bx, by, 10);
      gemG.addColorStop(0, '#c8f2ff');
      gemG.addColorStop(0.4, '#2474f0');
      gemG.addColorStop(1, '#0c2468');
      ctx.fillStyle = gemG;
      ctx.beginPath(); ctx.arc(bx, by, 9.5, 0, Math.PI * 2); ctx.fill();

      // ---- LAYER 5: Anatomically Proportioned Classical Face (Chiaroscuro 3/4 Light) ----
      const headW = P.isLady ? 62 : 66;
      const headH = P.isLady ? 86 : 90;

      // Subtle ear glimpsed on lit left temple
      ctx.fillStyle = P.skinMid;
      ctx.beginPath();
      ctx.ellipse(faceCx - headW + 2, faceCy + 8, 9, 18, -0.14, 0, Math.PI * 2);
      ctx.fill();
      if (P.isLady) {
        // Delicate sapphire pearl ear-drop
        ctx.fillStyle = '#e8c468';
        ctx.beginPath(); ctx.arc(faceCx - headW + 2, faceCy + 28, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath(); ctx.ellipse(faceCx - headW + 2, faceCy + 36, 4.2, 6.2, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Sculpted classical face contour (cheekbones + tapered aristocratic jaw + chin)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(faceCx, faceCy - headH);
      ctx.bezierCurveTo(faceCx + headW * 0.96, faceCy - headH * 0.94, faceCx + headW * 1.04, faceCy - headH * 0.10, faceCx + headW * 0.88, faceCy + headH * 0.34);
      ctx.bezierCurveTo(faceCx + headW * 0.72, faceCy + headH * 0.76, faceCx + headW * 0.28, faceCy + headH * 0.98, faceCx, faceCy + headH * 1.0);
      ctx.bezierCurveTo(faceCx - headW * 0.30, faceCy + headH * 0.98, faceCx - headW * 0.74, faceCy + headH * 0.76, faceCx - headW * 0.90, faceCy + headH * 0.34);
      ctx.bezierCurveTo(faceCx - headW * 1.04, faceCy - headH * 0.10, faceCx - headW * 0.96, faceCy - headH * 0.94, faceCx, faceCy - headH);
      ctx.closePath();

      // Primary Chiaroscuro flesh gradient (warm upper-left key light -> cool umber right shadow)
      const faceG = ctx.createRadialGradient(faceCx - 24, faceCy - 24, 14, faceCx + 8, faceCy + 6, headH * 1.38);
      faceG.addColorStop(0.0, P.skinLit);
      faceG.addColorStop(0.52, P.skinMid);
      faceG.addColorStop(0.88, P.skinShad);
      faceG.addColorStop(1.0, '#623c2c');
      ctx.fillStyle = faceG;
      ctx.fill();
      ctx.clip();

      // Rembrandt soft terminator shadow along right temple, cheek hollow & jaw
      const termG = ctx.createLinearGradient(faceCx - 8, faceCy, faceCx + headW, faceCy + 20);
      termG.addColorStop(0.0, 'rgba(90,48,34,0)');
      termG.addColorStop(0.55, 'rgba(84,46,34,0.22)');
      termG.addColorStop(0.88, 'rgba(66,34,24,0.52)');
      termG.addColorStop(1.0, 'rgba(130,96,78,0.26)'); // subtle warm reflected bounce on shadow rim!
      ctx.fillStyle = termG;
      ctx.fillRect(faceCx - headW, faceCy - headH, headW * 2, headH * 2);

      // Luminous forehead & lit left cheekbone plane
      const cheekHi = ctx.createRadialGradient(faceCx - 28, faceCy + 14, 3, faceCx - 24, faceCy + 14, 34);
      cheekHi.addColorStop(0, 'rgba(255,244,230,0.44)');
      cheekHi.addColorStop(1, 'rgba(255,244,230,0)');
      ctx.fillStyle = cheekHi;
      ctx.fillRect(faceCx - 64, faceCy - 24, 72, 74);

      // Soft painter's vermilion cheek blush glaze
      for (const [bxC, byC, ba] of [[faceCx - 30, faceCy + 24, 0.22], [faceCx + 30, faceCy + 24, 0.14]]) {
        const blG = ctx.createRadialGradient(bxC, byC, 2, bxC, byC, 24);
        blG.addColorStop(0, `rgba(212,96,86,${ba})`);
        blG.addColorStop(1, 'rgba(212,96,86,0)');
        ctx.fillStyle = blG;
        ctx.beginPath(); ctx.arc(bxC, byC, 24, 0, Math.PI * 2); ctx.fill();
      }

      // Soft shadowed orbital eye sockets (essential for classical oil-painting depth!)
      const eyeY = faceCy - 2;
      const eyeL = faceCx - 25;
      const eyeR = faceCx + 24;
      for (const [ex, str] of [[eyeL, 0.24], [eyeR, 0.34]]) {
        const sockG = ctx.createRadialGradient(ex, eyeY - 2, 3, ex, eyeY, 22);
        sockG.addColorStop(0, `rgba(92,54,42,${str})`);
        sockG.addColorStop(1, 'rgba(92,54,42,0)');
        ctx.fillStyle = sockG;
        ctx.beginPath(); ctx.ellipse(ex, eyeY - 2, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
      }

      // ---- Classical Almond Eyes (Shaded Sclera + Layered Iris + Catchlight — ZERO dot eyes!) ----
      function drawClassicalEye(ex, ey, isRightSide) {
        const ew = 14.5;
        const eh = P.isLady ? 6.6 : 5.8;

        // Upper eyelid crease fold
        ctx.strokeStyle = 'rgba(96,56,42,0.58)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ex - ew * 0.95, ey - eh * 0.5);
        ctx.quadraticCurveTo(ex, ey - eh * 1.95, ex + ew * 0.95, ey - eh * 0.45);
        ctx.stroke();

        // Almond sclera aperture (warm shaded ivory-grey, NOT flat harsh white!)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ex - ew, ey + 0.5);
        ctx.quadraticCurveTo(ex, ey - eh * 1.45, ex + ew, ey + 0.5);
        ctx.quadraticCurveTo(ex, ey + eh * 1.15, ex - ew, ey + 0.5);
        ctx.closePath();

        const scG = ctx.createLinearGradient(ex, ey - eh, ex, ey + eh);
        scG.addColorStop(0.0, '#b5a8a0'); // cast shadow from upper lashes
        scG.addColorStop(0.42, isRightSide ? '#dcd4cc' : '#ede6de');
        scG.addColorStop(1.0, '#cfc4bc');
        ctx.fillStyle = scG;
        ctx.fill();
        ctx.clip();

        // Multi-ring layered iris
        const irX = ex - 1.2; // subtle dignified gaze slightly toward viewer-left
        const irY = ey - 0.3;
        const irR = 5.4;
        const irG = ctx.createRadialGradient(irX - 1, irY + 1, 1, irX, irY, irR);
        irG.addColorStop(0.0, '#0e1424');
        irG.addColorStop(0.36, P.eyeCol);
        irG.addColorStop(0.78, '#1a2846');
        irG.addColorStop(1.0, '#0c101a');
        ctx.fillStyle = irG;
        ctx.beginPath(); ctx.arc(irX, irY, irR, 0, Math.PI * 2); ctx.fill();

        // Pupil
        ctx.fillStyle = '#07090f';
        ctx.beginPath(); ctx.arc(irX, irY, 2.3, 0, Math.PI * 2); ctx.fill();

        // Single crisp upper-left Rembrandt oil specular catchlight
        ctx.fillStyle = 'rgba(255,252,244,0.92)';
        ctx.beginPath(); ctx.arc(irX - 1.8, irY - 1.6, 1.35, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Upper dark lash line (tapered aristocratic elegance)
        ctx.strokeStyle = '#241510';
        ctx.lineWidth = P.isLady ? 2.5 : 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - ew - 1, ey + 0.6);
        ctx.quadraticCurveTo(ex, ey - eh * 1.48, ex + ew + 1.5, ey + 0.3);
        ctx.stroke();

        // Soft lower eyelid rim & warm lower-lid catchlight
        ctx.strokeStyle = 'rgba(116,74,58,0.46)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ex - ew * 0.85, ey + 1.2);
        ctx.quadraticCurveTo(ex, ey + eh * 1.15, ex + ew * 0.85, ey + 1.0);
        ctx.stroke();
      }
      drawClassicalEye(eyeL, eyeY, false);
      drawClassicalEye(eyeR, eyeY, true);

      // Refined Arched Eyebrows (soft shaded hair strokes)
      const browCol = P.isLady ? P.hairDark : P.hairDark;
      ctx.strokeStyle = browCol;
      ctx.lineCap = 'round';
      ctx.lineWidth = P.isLady ? 2.8 : 4.2;
      ctx.beginPath();
      ctx.moveTo(eyeL - 16, eyeY - 11);
      ctx.quadraticCurveTo(eyeL - 2, eyeY - 18, eyeL + 14, eyeY - 13);
      ctx.moveTo(eyeR - 14, eyeY - 13);
      ctx.quadraticCurveTo(eyeR + 2, eyeY - 18, eyeR + 16, eyeY - 11);
      ctx.stroke();

      // ---- Sculpted Volumetric Nose (Light & Shadow Planes — ZERO stick line!) ----
      const noseTopY = eyeY - 8;
      const noseTipY = faceCy + 28;
      // Shadow side of nose (right plane)
      const noseShG = ctx.createLinearGradient(faceCx, noseTopY, faceCx + 16, noseTipY);
      noseShG.addColorStop(0, 'rgba(110,64,46,0.34)');
      noseShG.addColorStop(1, 'rgba(92,50,36,0.44)');
      ctx.fillStyle = noseShG;
      ctx.beginPath();
      ctx.moveTo(faceCx + 2, noseTopY + 4);
      ctx.lineTo(faceCx + 11, noseTipY - 2);
      ctx.quadraticCurveTo(faceCx + 4, noseTipY + 6, faceCx - 4, noseTipY + 4);
      ctx.closePath();
      ctx.fill();

      // Luminous sunlit nose bridge highlight & soft tip ball
      ctx.strokeStyle = 'rgba(255,244,230,0.62)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(faceCx - 2, noseTopY + 8);
      ctx.lineTo(faceCx - 3, noseTipY - 4);
      ctx.stroke();

      const tipG = ctx.createRadialGradient(faceCx - 3, noseTipY - 3, 1, faceCx - 1, noseTipY - 1, 7.5);
      tipG.addColorStop(0, 'rgba(255,246,236,0.72)');
      tipG.addColorStop(1, 'rgba(255,246,236,0)');
      ctx.fillStyle = tipG;
      ctx.beginPath(); ctx.arc(faceCx - 1, noseTipY - 1, 7.5, 0, Math.PI * 2); ctx.fill();

      // Subtle tucked nostrils & soft shadow beneath nasal septum
      ctx.fillStyle = 'rgba(74,38,28,0.62)';
      ctx.beginPath();
      ctx.ellipse(faceCx - 7.5, noseTipY + 2.5, 3.2, 1.7, 0.25, 0, Math.PI * 2);
      ctx.ellipse(faceCx + 6.5, noseTipY + 2.5, 3.2, 1.7, -0.25, 0, Math.PI * 2);
      ctx.fill();

      // ---- Classical Sculpted Cupid's-Bow Lips ----
      const lipY = faceCy + 49;
      const lipW = P.isLady ? 19 : 21;
      // Upper lip (deeper rose-terracotta, facing slightly downward away from key light)
      ctx.fillStyle = P.isLady ? '#a84c4e' : '#94524c';
      ctx.beginPath();
      ctx.moveTo(faceCx - lipW, lipY + 1);
      ctx.quadraticCurveTo(faceCx - lipW * 0.42, lipY - 6.5, faceCx, lipY - 3.2);
      ctx.quadraticCurveTo(faceCx + lipW * 0.42, lipY - 6.5, faceCx + lipW, lipY + 1);
      ctx.quadraticCurveTo(faceCx, lipY + 3.2, faceCx - lipW, lipY + 1);
      ctx.closePath();
      ctx.fill();

      // Fuller lower lip (warmer lit vermilion + soft center gloss highlight)
      const lowLipG = ctx.createLinearGradient(faceCx - lipW, lipY, faceCx + lipW, lipY + 10);
      lowLipG.addColorStop(0.0, P.isLady ? '#d87672' : '#be746a');
      lowLipG.addColorStop(0.45, P.isLady ? '#cf6a68' : '#b46a60');
      lowLipG.addColorStop(1.0, '#7e3c38');
      ctx.fillStyle = lowLipG;
      ctx.beginPath();
      ctx.moveTo(faceCx - lipW * 0.92, lipY + 1.5);
      ctx.quadraticCurveTo(faceCx, lipY + 11.5, faceCx + lipW * 0.92, lipY + 1.5);
      ctx.quadraticCurveTo(faceCx, lipY + 3.0, faceCx - lipW * 0.92, lipY + 1.5);
      ctx.closePath();
      ctx.fill();

      // Crisp mouth parting line & subtle chin-dimple shadow below lower lip
      ctx.strokeStyle = 'rgba(72,28,24,0.68)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(faceCx - lipW, lipY + 1.2);
      ctx.quadraticCurveTo(faceCx, lipY + 3.0, faceCx + lipW, lipY + 1.0);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,236,228,0.42)';
      ctx.beginPath(); ctx.ellipse(faceCx - 3, lipY + 5.2, 6, 1.8, 0, 0, Math.PI * 2); ctx.fill();

      const underLip = ctx.createRadialGradient(faceCx, lipY + 13, 1, faceCx, lipY + 14, 12);
      underLip.addColorStop(0, 'rgba(92,50,38,0.42)');
      underLip.addColorStop(1, 'rgba(92,50,38,0)');
      ctx.fillStyle = underLip;
      ctx.beginPath(); ctx.ellipse(faceCx, lipY + 14, 14, 6, 0, 0, Math.PI * 2); ctx.fill();

      // Distinguished painted Van Dyck mustache & sculpted beard for Patriarch / Chancellor
      if (P.hasBeard) {
        ctx.save();
        // Softly layered painted mustache hairs
        ctx.strokeStyle = P.hairDark;
        ctx.lineCap = 'round';
        for (let m = 0; m < 16; m++) {
          const side = m < 8 ? -1 : 1;
          const k = m % 8;
          ctx.strokeStyle = k % 3 === 0 ? P.hairHi : P.hairMid;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(faceCx + side * (2 + k * 2.4), lipY - 4);
          ctx.quadraticCurveTo(faceCx + side * (10 + k * 3.2), lipY - 2 + k * 0.4, faceCx + side * (14 + k * 3.0), lipY + 5 + k * 0.5);
          ctx.stroke();
        }
        // Sculpted noble chin beard blending softly along jawline
        const bdG = ctx.createRadialGradient(faceCx - 6, faceCy + 74, 4, faceCx, faceCy + 78, 38);
        bdG.addColorStop(0, P.hairMid);
        bdG.addColorStop(0.7, P.hairDark);
        bdG.addColorStop(1, 'rgba(30,22,18,0)');
        ctx.fillStyle = bdG;
        ctx.beginPath();
        ctx.ellipse(faceCx, faceCy + 79, 32, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore(); // end face clip

      // ---- LAYER 6: Baroque Sculpted Crown Coiffure, Flowing Waves & Tiara ----
      ctx.save();
      const crownG = ctx.createRadialGradient(faceCx - 28, faceCy - 86, 12, faceCx, faceCy - 44, 118);
      crownG.addColorStop(0.0, P.hairHi);
      crownG.addColorStop(0.45, P.hairMid);
      crownG.addColorStop(1.0, P.hairDark);
      ctx.fillStyle = crownG;
      ctx.beginPath();
      if (P.isLady) {
        // High sweeping Baroque aristocratic upswept coiffure with temple puffs
        ctx.moveTo(faceCx - 66, faceCy + 6);
        ctx.bezierCurveTo(faceCx - 86, faceCy - 36, faceCx - 76, faceCy - 104, faceCx - 22, faceCy - 116);
        ctx.bezierCurveTo(faceCx - 4, faceCy - 128, faceCx + 24, faceCy - 126, faceCx + 42, faceCy - 110);
        ctx.bezierCurveTo(faceCx + 82, faceCy - 92, faceCx + 86, faceCy - 32, faceCx + 66, faceCy + 6);
        ctx.bezierCurveTo(faceCx + 64, faceCy - 34, faceCx + 50, faceCy - 64, faceCx + 12, faceCy - 72);
        ctx.quadraticCurveTo(faceCx - 16, faceCy - 68, faceCx - 46, faceCy - 52);
        ctx.bezierCurveTo(faceCx - 62, faceCy - 34, faceCx - 64, faceCy - 12, faceCx - 66, faceCy + 6);
      } else {
        // Swept distinguished aristocratic side-parted hair
        ctx.moveTo(faceCx - 66, faceCy + 4);
        ctx.bezierCurveTo(faceCx - 78, faceCy - 38, faceCx - 68, faceCy - 98, faceCx - 14, faceCy - 104);
        ctx.bezierCurveTo(faceCx + 36, faceCy - 112, faceCx + 76, faceCy - 82, faceCx + 70, faceCy + 2);
        ctx.bezierCurveTo(faceCx + 64, faceCy - 38, faceCx + 52, faceCy - 68, faceCx + 8, faceCy - 72);
        ctx.quadraticCurveTo(faceCx - 24, faceCy - 72, faceCx - 50, faceCy - 54);
        ctx.bezierCurveTo(faceCx - 62, faceCy - 36, faceCx - 64, faceCy - 14, faceCx - 66, faceCy + 4);
      }
      ctx.closePath();
      ctx.fill();

      // Flowing individual silk-sheen hair wave strokes catching key light
      ctx.lineCap = 'round';
      for (let s = 0; s < 18; s++) {
        const t = s / 17;
        const sx = lerp(faceCx - 60, faceCx + 58, t);
        const sy = faceCy - 76 - Math.sin(t * Math.PI) * 32;
        ctx.strokeStyle = t < 0.55 ? P.hairHi : P.hairDark;
        ctx.globalAlpha = t < 0.55 ? 0.34 : 0.28;
        ctx.lineWidth = 2.4 + (s % 3) * 1.1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + (t < 0.5 ? -14 : 14), sy + 28, sx + (t < 0.5 ? -22 : 20), sy + 64);
        ctx.stroke();
      }
      ctx.globalAlpha = 1.0;

      // Delicate Baroque Gold & Sapphire Pearl Diadem / Tiara for Ladies
      if (P.hasDiadem) {
        const ty = faceCy - 86;
        ctx.strokeStyle = '#f4d47c';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(faceCx - 48, ty + 14);
        ctx.quadraticCurveTo(faceCx, ty - 18, faceCx + 48, ty + 14);
        ctx.stroke();
        // Ornate filigree crown arches & central diamond crystal peak
        ctx.fillStyle = '#f8df96';
        ctx.beginPath();
        ctx.moveTo(faceCx, ty - 24);
        ctx.lineTo(faceCx + 10, ty - 4);
        ctx.lineTo(faceCx, ty + 4);
        ctx.lineTo(faceCx - 10, ty - 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#9ce6ff';
        ctx.beginPath(); ctx.arc(faceCx, ty - 6, 4.2, 0, Math.PI * 2); ctx.fill();
        for (const ox of [-26, -14, 14, 26]) {
          ctx.fillStyle = '#fff9ec';
          ctx.beginPath(); ctx.arc(faceCx + ox, ty + Math.abs(ox) * 0.28 - 4, 2.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      // ---- LAYER 7: Authentic Oil-on-Canvas Linen Weave, Impasto Strokes & Vignette ----
      // Subtle painterly diagonal impasto brush strokes in background & cloak
      ctx.save();
      for (let i = 0; i < 240; i++) {
        const bx = rng() * w;
        const by = rng() * h;
        // Avoid smudging delicate eyes/nose/mouth center
        if (Math.hypot(bx - faceCx, by - (faceCy + 12)) < 76) continue;
        ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,244,220,0.035)' : 'rgba(12,8,6,0.045)';
        ctx.lineWidth = 2.5 + rng() * 5.5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + (rng() - 0.3) * 26, by + (rng() - 0.5) * 22);
        ctx.stroke();
      }
      // Fine woven linen canvas cross-hatch texture
      ctx.fillStyle = 'rgba(255,245,225,0.032)';
      for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
      ctx.fillStyle = 'rgba(18,12,8,0.032)';
      for (let x = 0; x < w; x += 3) ctx.fillRect(x, 0, 1, h);

      // Warm antique Old Master amber varnish glaze + soft gallery edge vignette
      ctx.fillStyle = 'rgba(165,112,48,0.065)';
      ctx.fillRect(0, 0, w, h);

      const vig = ctx.createRadialGradient(w * 0.5, h * 0.44, w * 0.28, w * 0.5, h * 0.5, h * 0.66);
      vig.addColorStop(0.0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.75, 'rgba(10,6,4,0.22)');
      vig.addColorStop(1.0, 'rgba(6,3,2,0.68)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      // ---- LAYER 8: Sculpted Multi-Beveled Gilded Baroque Museum Frame ----
      const frameW = 22;
      // Deep shadow rabbet recess around painting edge
      ctx.strokeStyle = 'rgba(8,4,2,0.78)';
      ctx.lineWidth = 8;
      ctx.strokeRect(frameW + 2, frameW + 2, w - (frameW + 2) * 2, h - (frameW + 2) * 2);

      // Outer gilded baroque frame molding with warm directional metallic sheen
      const fGrad = ctx.createLinearGradient(0, 0, w, h);
      fGrad.addColorStop(0.0, '#f4d98c');
      fGrad.addColorStop(0.28, '#c89b3c');
      fGrad.addColorStop(0.55, '#8a621c');
      fGrad.addColorStop(0.80, '#d8b054');
      fGrad.addColorStop(1.0, '#6c4912');
      ctx.strokeStyle = fGrad;
      ctx.lineWidth = frameW;
      ctx.strokeRect(frameW * 0.5, frameW * 0.5, w - frameW, h - frameW);

      // Crisp bevel ridge highlights & carved inner fillet
      ctx.strokeStyle = 'rgba(255,244,205,0.62)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.strokeStyle = '#52340b';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(frameW - 1, frameW - 1, w - (frameW - 1) * 2, h - (frameW - 1) * 2);
      ctx.strokeStyle = '#e8c468';
      ctx.lineWidth = 2.0;
      ctx.strokeRect(frameW - 6, frameW - 6, w - (frameW - 6) * 2, h - (frameW - 6) * 2);

      // Paired subtle canvas-weave + raised museum frame normal & roughness maps
      const hC = makeCanvas(w, h);
      const hctx = hC.getContext('2d');
      hctx.fillStyle = '#686868';
      hctx.fillRect(0, 0, w, h);
      hctx.fillStyle = 'rgba(155,155,155,0.22)';
      for (let y = 0; y < h; y += 3) hctx.fillRect(0, y, w, 1);
      for (let x = 0; x < w; x += 3) hctx.fillRect(x, 0, 1, h);
      hctx.strokeStyle = '#f0f0f0';
      hctx.lineWidth = frameW;
      hctx.strokeRect(frameW * 0.5, frameW * 0.5, w - frameW, h - frameW);

      const rC = makeCanvas(w, h);
      const rctx = rC.getContext('2d');
      rctx.fillStyle = '#686868'; // satin antique oil varnish (~0.41)
      rctx.fillRect(0, 0, w, h);
      rctx.strokeStyle = '#3d3d3d'; // gleaming gilded frame (~0.24)
      rctx.lineWidth = frameW;
      rctx.strokeRect(frameW * 0.5, frameW * 0.5, w - frameW, h - frameW);

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, w, h, 2.2, false);
      const mapTex = toTex(c, { repeat: false, srgb: true });
      return attachPbrUserData(mapTex, {
        normalMap: toTex(normalC, { repeat: false, srgb: false }),
        roughnessMap: toTex(rC, { repeat: false, srgb: false }),
        normalScale: 0.48,
      });
    });
  }

  // =========================================================================
  // 14. Soft Radial Glow Halo (128x128)
  // =========================================================================
  function glowDisc() {
    return cached('glowDisc', () => {
      const sz = 128;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.28, 'rgba(255,245,220,0.68)');
      g.addColorStop(0.65, 'rgba(255,220,160,0.18)');
      g.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sz, sz);
      return toTex(c, { repeat: false, srgb: true });
    });
  }

  // =========================================================================
  // 15. Slate Roof Shingles (512x512, 12x10 Overlapping Beveled Fish-Scale/Cut Slate)
  // =========================================================================
  function slateRoof(hex = '#243b67') {
    return cached('slateRoof_' + hex, () => {
      const sz = 512;
      const baseRGB = parseHexColor(hex, [36, 59, 103]);
      const mapC = makeCanvas(sz, sz);
      const ctx = mapC.getContext('2d');
      const hC = makeCanvas(sz, sz);
      const hctx = hC.getContext('2d');
      const rC = makeCanvas(sz, sz);
      const rctx = rC.getContext('2d');

      const seed = baseRGB[0] * 73 + baseRGB[1] * 131 + baseRGB[2] * 257;
      const rows = 12;
      const cols = 10;
      const rh = sz / rows;
      const cw = sz / cols;

      ctx.fillStyle = rgbStr(baseRGB[0] * 0.45, baseRGB[1] * 0.45, baseRGB[2] * 0.48);
      ctx.fillRect(0, 0, sz, sz);
      hctx.fillStyle = '#202020';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#dcdcdc';
      rctx.fillRect(0, 0, sz, sz);

      // Pre-compute deterministic per-tile hue/tone/frost variation (wrapping rows & cols cleanly!)
      function tileHash(r, c, salt) {
        const rr = ((r % rows) + rows) % rows;
        const cc = ((c % cols) + cols) % cols;
        return hash2i(cc, rr, seed + salt);
      }

      // Draw from top row (-1) to bottom row (rows) so upper courses overlap cleanly onto lower courses!
      // Wait: on a roof, UPPER shingles overlap OVER LOWER shingles, so draw bottom-to-top?
      // Actually on real roofs: upper row's bottom edge sits ON TOP of the row below it!
      // So drawing from bottom (r = rows) upward to top (r = -1) puts each upper tile's bottom lip & cast shadow OVER the lower row!
      function traceSlateShingle(c2d, x, y, w, h) {
        // Chamfered Gothic hexagonal-scallop cut slate tile
        const ch = w * 0.24;
        c2d.beginPath();
        c2d.moveTo(x + 1, y);
        c2d.lineTo(x + w - 1, y);
        c2d.lineTo(x + w - 1, y + h - ch * 0.85);
        c2d.quadraticCurveTo(x + w - 1, y + h - ch * 0.2, x + w - ch, y + h);
        c2d.lineTo(x + ch, y + h);
        c2d.quadraticCurveTo(x + 1, y + h - ch * 0.2, x + 1, y + h - ch * 0.85);
        c2d.closePath();
      }

      const tileH = rh * 1.24; // 24% overlap over lower shingle course!
      for (let r = rows; r >= -1; r--) {
        const off = (((r % 2) + 2) % 2) * cw * 0.5;
        const ty = r * rh;
        for (let k = -1; k <= cols; k++) {
          const tx = k * cw + off;
          const h1 = tileHash(r, k, 11);
          const h2 = tileHash(r, k, 37);
          const h3 = tileHash(r, k, 71);
          const h4 = tileHash(r, k, 109);

          const dr = (h1 - 0.5) * 26 + (h2 - 0.5) * 10;
          const dg = (h1 - 0.5) * 24 + (h2 - 0.5) * 8;
          const db = (h1 - 0.45) * 32 - (h2 - 0.5) * 6;
          const tr = clamp(baseRGB[0] + dr, 14, 240);
          const tg = clamp(baseRGB[1] + dg, 18, 242);
          const tb = clamp(baseRGB[2] + db, 26, 250);

          // 1. Deep overlapping cast-shadow AO directly below this shingle onto the course underneath!
          ctx.save();
          ctx.translate(1.2, 5.5);
          traceSlateShingle(ctx, tx, ty, cw, tileH);
          ctx.fillStyle = 'rgba(4,8,18,0.58)';
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.translate(0.6, 2.8);
          traceSlateShingle(ctx, tx, ty, cw, tileH);
          ctx.fillStyle = 'rgba(4,8,18,0.44)';
          ctx.fill();
          ctx.restore();

          // 2. Shingle body with subtle top-to-bottom natural slate tilt shading
          ctx.save();
          traceSlateShingle(ctx, tx, ty, cw, tileH);
          const sg = ctx.createLinearGradient(tx, ty, tx, ty + tileH);
          sg.addColorStop(0.0, rgbStr(tr * 0.72, tg * 0.74, tb * 0.78));
          sg.addColorStop(0.32, rgbStr(tr, tg, tb));
          sg.addColorStop(0.84, rgbStr(tr * 1.12 + 8, tg * 1.12 + 8, tb * 1.14 + 10));
          sg.addColorStop(1.0, rgbStr(tr * 1.24 + 16, tg * 1.24 + 16, tb * 1.26 + 20));
          ctx.fillStyle = sg;
          ctx.fill();
          ctx.clip();

          // Fine vertical slate cleavage striations
          for (let st = 0; st < 7; st++) {
            const sx = tx + 4 + ((st + h3) / 7) * (cw - 8);
            ctx.fillStyle = st % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(4,8,18,0.12)';
            ctx.fillRect(sx, ty, 1.4, tileH);
          }

          // Delicate frost-crystal or lichen weathering along occasional shingle edges
          if (h4 > 0.78) {
            const isCoolRoof = baseRGB[2] >= baseRGB[0] + 10;
            ctx.fillStyle = isCoolRoof ? 'rgba(218,240,255,0.16)' : 'rgba(98,128,84,0.16)';
            ctx.beginPath();
            ctx.ellipse(tx + cw * (0.25 + h2 * 0.5), ty + tileH * 0.78, cw * 0.24, rh * 0.18, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Crisp oblique cleaved-edge bevel catchlight & dark inter-tile gap stroke
          traceSlateShingle(ctx, tx, ty, cw, tileH);
          ctx.strokeStyle = 'rgba(6,10,20,0.68)';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Sunlit bottom & left cleaved edge lip highlight
          ctx.strokeStyle = 'rgba(220,238,255,0.28)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tx + 2.5, ty + tileH * 0.22);
          ctx.lineTo(tx + 2.5, ty + tileH - cw * 0.2);
          ctx.lineTo(tx + cw * 0.24, ty + tileH - 1.2);
          ctx.lineTo(tx + cw - cw * 0.24, ty + tileH - 1.2);
          ctx.stroke();

          // 3. Exact 1:1 imbricated shingle heightfield (tilts outward toward protruding bottom lip!)
          traceSlateShingle(hctx, tx, ty, cw, tileH);
          const hg = hctx.createLinearGradient(tx, ty, tx, ty + tileH);
          const baseElev = Math.round((h3 - 0.5) * 18);
          hg.addColorStop(0.0, rgbStr(72 + baseElev, 72 + baseElev, 72 + baseElev));
          hg.addColorStop(0.88, rgbStr(216 + baseElev, 216 + baseElev, 216 + baseElev));
          hg.addColorStop(1.0, rgbStr(182 + baseElev, 182 + baseElev, 182 + baseElev));
          hctx.fillStyle = hg;
          hctx.fill();
          hctx.strokeStyle = '#141414';
          hctx.lineWidth = 2.0;
          hctx.stroke();

          // 4. Exact 1:1 physical roughness (wet/satin oblique slate sheen 0.34..0.54, crevices 0.88)
          traceSlateShingle(rctx, tx, ty, cw, tileH);
          const tileRough = Math.round((0.36 + h2 * 0.18) * 255);
          const rg = rctx.createLinearGradient(tx, ty, tx, ty + tileH);
          rg.addColorStop(0.0, rgbStr(Math.min(235, tileRough + 48), Math.min(235, tileRough + 48), Math.min(235, tileRough + 48)));
          rg.addColorStop(0.65, rgbStr(tileRough, tileRough, tileRough));
          rg.addColorStop(1.0, rgbStr(Math.max(66, tileRough - 26), Math.max(66, tileRough - 26), Math.max(66, tileRough - 26)));
          rctx.fillStyle = rg;
          rctx.fill();
          rctx.strokeStyle = '#e0e0e0';
          rctx.lineWidth = 2.0;
          rctx.stroke();
        }
      }

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 4.4, true);
      const bumpC = heightFieldToBumpCanvas(hField, sz, sz, 1.15);

      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      const normalTex = toTex(normalC, { repeat: true, srgb: false });
      const roughTex = toTex(rC, { repeat: true, srgb: false });
      const bumpTex = toTex(bumpC, { repeat: true, srgb: false });

      return attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.92,
      });
    });
  }

  // =========================================================================
  // 15b. NEW: Deeply Furrowed Organic Tree Bark (512x512 + Sobel Normal & Roughness)
  // =========================================================================
  function bark(tone = 'oak') {
    const key = String(tone || 'oak').toLowerCase();
    return cached('bark_' + key, () => {
      const sz = 512;
      const invSz = 1 / sz;
      const mapC = makeCanvas(sz, sz);
      const mapCtx = mapC.getContext('2d');
      const mapImg = mapCtx.createImageData(sz, sz);
      const mapDst = mapImg.data;

      const roughC = makeCanvas(sz, sz);
      const roughCtx = roughC.getContext('2d');
      const roughImg = roughCtx.createImageData(sz, sz);
      const roughDst = roughImg.data;

      const height = new Float32Array(sz * sz);

      const seed = key.split('').reduce((a, ch) => a * 43 + ch.charCodeAt(0), 6113);
      const warpU = createPeriodicFBM(6, 2, 2, 0.55, seed + 11);
      const furrowFBM = createPeriodicFBM(16, 4, 4, 0.55, seed + 29);
      const creviceFBM = createPeriodicFBM(16, 2, 3, 0.52, seed + 53, true);
      const lenticelN = createPeriodicNoiseGrid(4, 32, seed + 89).sample;
      const fiberN = createPeriodicNoiseGrid(128, 32, seed + 113).sample;
      const mossFBM = createPeriodicFBM(6, 6, 3, 0.56, seed + 157);

      const isBirch = key === 'birch' || key === 'silver';
      const isFrost = key === 'frost' || key === 'snow';
      const isPine = key === 'pine' || key === 'cedar';
      const isDark = key === 'dark';

      const darkCol = isBirch ? [46, 42, 40] : isPine ? [44, 26, 20] : isDark ? [28, 22, 19] : [36, 26, 19];
      const ridgeCol = isBirch ? [226, 224, 218] : isPine ? [124, 78, 56] : isDark ? [74, 60, 50] : [102, 78, 58];

      for (let y = 0; y < sz; y++) {
        const v = y * invSz;
        const rowBase = y * sz;
        for (let x = 0; x < sz; x++) {
          const u = x * invSz;
          const uw = u + (warpU(u, v) - 0.5) * 0.068;

          const fur = furrowFBM(uw, v);
          const crev = creviceFBM(uw, v);
          const fissRaw = clamp01((crev - 0.54) * 2.45);
          const fissure = fissRaw * fissRaw;
          const lent = smoothstep(isBirch ? 0.68 : 0.78, 0.90, lenticelN(u, v));
          const fib = fiberN(uw, v);
          const mossN = mossFBM(u, v);

          const hVal = clamp01(
            (isBirch ? 0.68 + fur * 0.22 - lent * 0.34 : fur * 0.70 + fib * 0.18 + 0.14 - fissure * 0.56 - lent * 0.14)
          );
          height[rowBase + x] = hVal;

          const ridgeT = smoothstep(0.18, 0.80, hVal);
          let r = lerp(darkCol[0], ridgeCol[0], ridgeT) + (fib - 0.5) * 14;
          let g = lerp(darkCol[1], ridgeCol[1], ridgeT) + (fib - 0.5) * 12;
          let b = lerp(darkCol[2], ridgeCol[2], ridgeT) + (fib - 0.5) * 10;

          if (isBirch) {
            // Signature horizontal dark papery lenticel scars on silver birch
            r = lerp(r, 42, lent * 0.88);
            g = lerp(g, 36, lent * 0.88);
            b = lerp(b, 34, lent * 0.88);
          }

          // Deep shadow AO inside bark fissures
          const fissAO = 1.0 - fissure * (isBirch ? 0.38 : 0.62);
          r *= fissAO;
          g *= fissAO;
          b *= fissAO;

          // Subtle woodland moss nestled inside damp fissures OR snow-frost rime on ridges
          let rough = lerp(0.96, isBirch ? 0.74 : 0.83, ridgeT);
          if (isFrost) {
            const frostMask = smoothstep(0.46, 0.74, mossN * 0.7 + ridgeT * 0.5);
            r = lerp(r, 224, frostMask * 0.84);
            g = lerp(g, 238, frostMask * 0.86);
            b = lerp(b, 252, frostMask * 0.90);
            rough = lerp(rough, 0.52, frostMask * 0.82);
          } else {
            const mossMask = smoothstep(0.56, 0.80, mossN * (0.65 + fissure * 0.75)) * (1.0 - ridgeT * 0.55);
            r = lerp(r, 52 + fib * 18, mossMask * 0.76);
            g = lerp(g, 88 + fib * 26, mossMask * 0.76);
            b = lerp(b, 42 + fib * 14, mossMask * 0.76);
            rough = lerp(rough, 0.93, mossMask * 0.8);
          }

          const p = (rowBase + x) << 2;
          mapDst[p] = clamp(r, 0, 255) | 0;
          mapDst[p + 1] = clamp(g, 0, 255) | 0;
          mapDst[p + 2] = clamp(b, 0, 255) | 0;
          mapDst[p + 3] = 255;

          const rb = (clamp01(rough) * 255 + 0.5) | 0;
          roughDst[p] = rb;
          roughDst[p + 1] = rb;
          roughDst[p + 2] = rb;
          roughDst[p + 3] = 255;
        }
      }

      mapCtx.putImageData(mapImg, 0, 0);
      roughCtx.putImageData(roughImg, 0, 0);

      const normalC = heightFieldToNormalCanvas(height, sz, sz, isBirch ? 3.8 : 5.8, true);
      const bumpC = heightFieldToBumpCanvas(height, sz, sz, 1.25);

      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      const normalTex = toTex(normalC, { repeat: true, srgb: false });
      const roughTex = toTex(roughC, { repeat: true, srgb: false });
      const bumpTex = toTex(bumpC, { repeat: true, srgb: false });

      return attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.95,
      });
    });
  }

  // =========================================================================
  // 15c. NEW: Classical European Raised-Panel Boiserie Wainscoting (512x512)
  // =========================================================================
  function wainscot(tint = 'walnut') {
    const key = String(tint || 'walnut').toLowerCase();
    return cached('wainscot_' + key, () => {
      const sz = 512;
      const mapC = makeCanvas(sz, sz);
      const ctx = mapC.getContext('2d');
      const hC = makeCanvas(sz, sz);
      const hctx = hC.getContext('2d');
      const rC = makeCanvas(sz, sz);
      const rctx = rC.getContext('2d');

      const presets = {
        walnut: { base: [86, 56, 38], dark: [46, 28, 18], hi: [128, 88, 60], goldTrim: true, roughBase: 112 },
        oak: { base: [138, 96, 62], dark: [84, 54, 34], hi: [182, 134, 90], goldTrim: false, roughBase: 120 },
        dark: { base: [48, 34, 28], dark: [24, 16, 14], hi: [78, 56, 46], goldTrim: true, roughBase: 104 },
        porcelain: { base: [228, 235, 246], dark: [164, 178, 200], hi: [248, 251, 255], goldTrim: true, roughBase: 92 },
        ivory: { base: [236, 228, 212], dark: [176, 164, 146], hi: [252, 248, 238], goldTrim: true, roughBase: 96 },
      };
      const cfg = presets[key] || presets.walnut;
      const isPainted = key === 'porcelain' || key === 'ivory';

      ctx.fillStyle = rgbStr(cfg.base[0], cfg.base[1], cfg.base[2]);
      ctx.fillRect(0, 0, sz, sz);
      hctx.fillStyle = '#909090';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = rgbStr(cfg.roughBase, cfg.roughBase, cfg.roughBase);
      rctx.fillRect(0, 0, sz, sz);

      // Subtle vertical hardwood grain (or fine painted eggshell lacquer grain)
      const rng = mulberry32(44101 + key.charCodeAt(0) * 97);
      for (let x = 0; x < sz; x += 2) {
        const a = isPainted ? 0.015 : (0.03 + rng() * 0.055);
        ctx.fillStyle = rng() > 0.5 ? `rgba(255,245,230,${a})` : `rgba(18,10,6,${a})`;
        ctx.fillRect(x, 0, 1.5, sz);
        hctx.fillStyle = rng() > 0.5 ? 'rgba(200,200,200,0.08)' : 'rgba(60,60,60,0.08)';
        hctx.fillRect(x, 0, 1.5, sz);
      }

      // 1. Top Molded Chair-Rail Cornice (y = 0..56)
      const railG = ctx.createLinearGradient(0, 0, 0, 56);
      railG.addColorStop(0.0, rgbStr(cfg.hi[0], cfg.hi[1], cfg.hi[2]));
      railG.addColorStop(0.24, rgbStr(cfg.base[0] + 12, cfg.base[1] + 10, cfg.base[2] + 8));
      railG.addColorStop(0.58, rgbStr(cfg.dark[0], cfg.dark[1], cfg.dark[2]));
      railG.addColorStop(0.76, rgbStr(cfg.hi[0] * 0.92, cfg.hi[1] * 0.92, cfg.hi[2] * 0.92));
      railG.addColorStop(1.0, rgbStr(cfg.dark[0] * 0.72, cfg.dark[1] * 0.72, cfg.dark[2] * 0.72));
      ctx.fillStyle = railG;
      ctx.fillRect(0, 0, sz, 56);

      // Cast shadow below chair-rail cornice
      const railAO = ctx.createLinearGradient(0, 56, 0, 74);
      railAO.addColorStop(0, 'rgba(10,6,4,0.42)');
      railAO.addColorStop(1, 'rgba(10,6,4,0)');
      ctx.fillStyle = railAO;
      ctx.fillRect(0, 56, sz, 18);

      // Cornice height profile
      const hRailG = hctx.createLinearGradient(0, 0, 0, 56);
      hRailG.addColorStop(0.0, '#c8c8c8');
      hRailG.addColorStop(0.32, '#f8f8f8');
      hRailG.addColorStop(0.60, '#a8a8a8');
      hRailG.addColorStop(0.82, '#e4e4e4');
      hRailG.addColorStop(1.0, '#626262');
      hctx.fillStyle = hRailG;
      hctx.fillRect(0, 0, sz, 56);

      // 2. Two Side-by-Side Sculpted Raised Boiserie Panels (y = 88..424)
      const panelRects = [
        [28, 90, 200, 326],
        [284, 90, 200, 326],
      ];

      for (const [px, py, pw, ph] of panelRects) {
        // Outer recessed bolection shadow trough
        ctx.fillStyle = rgbStr(cfg.dark[0] * 0.78, cfg.dark[1] * 0.78, cfg.dark[2] * 0.80);
        ctx.fillRect(px, py, pw, ph);

        // Recessed trough 45-deg inner walls (bottom & right catch top-left light; top & left fall into shadow!)
        ctx.fillStyle = 'rgba(8,5,4,0.48)';
        ctx.fillRect(px, py, pw, 12);
        ctx.fillRect(px, py, 12, ph);
        ctx.fillStyle = rgbaStr(cfg.hi[0], cfg.hi[1], cfg.hi[2], 0.55);
        ctx.fillRect(px + 2, py + ph - 10, pw - 2, 10);
        ctx.fillRect(px + pw - 10, py + 2, 10, ph - 2);

        // Raised inner mitered bevel frame (ix, iy, iw, ih)
        const inset = 18;
        const ix = px + inset;
        const iy = py + inset;
        const iw = pw - inset * 2;
        const ih = ph - inset * 2;
        const bev = 16;

        // Top miter bevel (bright catchlight)
        ctx.fillStyle = rgbStr(cfg.hi[0] + 10, cfg.hi[1] + 9, cfg.hi[2] + 8);
        ctx.beginPath();
        ctx.moveTo(ix, iy); ctx.lineTo(ix + iw, iy); ctx.lineTo(ix + iw - bev, iy + bev); ctx.lineTo(ix + bev, iy + bev);
        ctx.closePath(); ctx.fill();

        // Left miter bevel (soft lit)
        ctx.fillStyle = rgbStr(cfg.hi[0] * 0.94, cfg.hi[1] * 0.94, cfg.hi[2] * 0.94);
        ctx.beginPath();
        ctx.moveTo(ix, iy); ctx.lineTo(ix + bev, iy + bev); ctx.lineTo(ix + bev, iy + ih - bev); ctx.lineTo(ix, iy + ih);
        ctx.closePath(); ctx.fill();

        // Right miter bevel (shaded)
        ctx.fillStyle = rgbStr(cfg.dark[0] * 1.05, cfg.dark[1] * 1.05, cfg.dark[2] * 1.05);
        ctx.beginPath();
        ctx.moveTo(ix + iw, iy); ctx.lineTo(ix + iw, iy + ih); ctx.lineTo(ix + iw - bev, iy + ih - bev); ctx.lineTo(ix + iw - bev, iy + bev);
        ctx.closePath(); ctx.fill();

        // Bottom miter bevel (deepest bevel shadow)
        ctx.fillStyle = rgbStr(cfg.dark[0] * 0.85, cfg.dark[1] * 0.85, cfg.dark[2] * 0.85);
        ctx.beginPath();
        ctx.moveTo(ix, iy + ih); ctx.lineTo(ix + bev, iy + ih - bev); ctx.lineTo(ix + iw - bev, iy + ih - bev); ctx.lineTo(ix + iw, iy + ih);
        ctx.closePath(); ctx.fill();

        // Flat raised center field panel with subtle vertical tone gradient
        const fieldG = ctx.createLinearGradient(ix + bev, iy + bev, ix + iw - bev, iy + ih - bev);
        fieldG.addColorStop(0, rgbStr(cfg.base[0] + 10, cfg.base[1] + 9, cfg.base[2] + 8));
        fieldG.addColorStop(1, rgbStr(cfg.base[0] - 8, cfg.base[1] - 7, cfg.base[2] - 6));
        ctx.fillStyle = fieldG;
        ctx.fillRect(ix + bev, iy + bev, iw - bev * 2, ih - bev * 2);

        // Optional delicate gilded aristocratic boiserie beading inside molding groove
        if (cfg.goldTrim) {
          ctx.strokeStyle = 'rgba(228,192,108,0.72)';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(px + 9, py + 9, pw - 18, ph - 18);
          rctx.strokeStyle = '#3c3c3c';
          rctx.lineWidth = 3.0;
          rctx.strokeRect(px + 9, py + 9, pw - 18, ph - 18);
        }

        // Heightfield for recessed trough + beveled pyramid-frustum raised panel
        hctx.fillStyle = '#323232';
        hctx.fillRect(px, py, pw, ph);
        // Smooth chamfer ramp from ix..ix+bev
        for (let step = 0; step < bev; step++) {
          const t = step / bev;
          const hv = Math.round(lerp(56, 224, t));
          hctx.strokeStyle = rgbStr(hv, hv, hv);
          hctx.lineWidth = 2;
          hctx.strokeRect(ix + step, iy + step, iw - step * 2, ih - step * 2);
        }
        hctx.fillStyle = '#e0e0e0';
        hctx.fillRect(ix + bev, iy + bev, iw - bev * 2, ih - bev * 2);

        // Roughness inside recessed crevices (slightly more matte) vs raised field (satin)
        rctx.strokeStyle = '#c8c8c8';
        rctx.lineWidth = 10;
        rctx.strokeRect(px + 5, py + 5, pw - 10, ph - 10);
      }

      // Vertical stile joint seam at x = 256 & outer edges (x = 0)
      ctx.fillStyle = 'rgba(10,6,4,0.28)';
      ctx.fillRect(255, 56, 2, 396);
      hctx.fillStyle = '#484848';
      hctx.fillRect(255, 56, 2, 396);

      // 3. Bottom Stepped Baseboard Plinth (y = 450..512) + Floor Contact AO
      const baseG = ctx.createLinearGradient(0, 450, 0, sz);
      baseG.addColorStop(0.0, rgbStr(cfg.hi[0], cfg.hi[1], cfg.hi[2]));
      baseG.addColorStop(0.18, rgbStr(cfg.base[0], cfg.base[1], cfg.base[2]));
      baseG.addColorStop(0.75, rgbStr(cfg.dark[0] * 0.92, cfg.dark[1] * 0.92, cfg.dark[2] * 0.92));
      baseG.addColorStop(1.0, rgbStr(cfg.dark[0] * 0.52, cfg.dark[1] * 0.52, cfg.dark[2] * 0.52));
      ctx.fillStyle = baseG;
      ctx.fillRect(0, 450, sz, sz - 450);

      hctx.fillStyle = '#e8e8e8';
      hctx.fillRect(0, 450, sz, sz - 450);
      hctx.fillStyle = '#c2c2c2';
      hctx.fillRect(0, 450, sz, 6);

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 3.8, true);
      const bumpC = heightFieldToBumpCanvas(hField, sz, sz, 1.15);

      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      const normalTex = toTex(normalC, { repeat: true, srgb: false });
      const roughTex = toTex(rC, { repeat: true, srgb: false });
      const bumpTex = toTex(bumpC, { repeat: true, srgb: false });

      return attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.85,
      });
    });
  }

  // =========================================================================
  // 16. Paired PBR Relief Texture Suite: Bump / Sobel Normal / Roughness Maps
  //     All 7 core surface keys strictly 1:1 grid-aligned with diffuse textures!
  // =========================================================================
  function resolveSourceCanvas(source) {
    if (!source) return null;
    const raw = source.isTexture && source.image ? source.image : source;
    const w = raw.width || raw.naturalWidth || 0;
    const h = raw.height || raw.naturalHeight || 0;
    if (!w || !h) return null;
    if (typeof raw.getContext === 'function') return raw;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.drawImage(raw, 0, 0, w, h);
    return c;
  }

  /**
   * Generate a seamless grayscale bump-map CanvasTexture from any source Canvas or Texture.
   */
  function createBumpFromCanvas(canvas, strength = 1.0, { repeat = true, rx = 1, ry = 1 } = {}) {
    const src = resolveSourceCanvas(canvas);
    if (!src) return null;
    const w = src.width;
    const h = src.height;
    const sctx = src.getContext('2d', { willReadFrequently: true });
    const srcData = sctx.getImageData(0, 0, w, h).data;

    const out = makeCanvas(w, h);
    const octx = out.getContext('2d');
    const outImg = octx.createImageData(w, h);
    const dst = outImg.data;

    const n = w * h;
    const lum = new Float32Array(n);
    let sum = 0;
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const l = srcData[p] * 0.299 + srcData[p + 1] * 0.587 + srcData[p + 2] * 0.114;
      lum[i] = l;
      sum += l;
    }
    const mean = n > 0 ? sum / n : 128;
    const gain = Number.isFinite(strength) ? Math.max(0.05, Math.min(8.0, strength)) : 1.0;

    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const v = Math.max(0, Math.min(255, Math.round(128 + (lum[i] - mean) * gain)));
      dst[p] = v;
      dst[p + 1] = v;
      dst[p + 2] = v;
      dst[p + 3] = 255;
    }
    octx.putImageData(outImg, 0, 0);
    return toTex(out, { repeat, srgb: false, rx, ry });
  }

  /**
   * Generate a seamless periodic 3x3 Sobel tangent-space NormalMap from any source Canvas or Texture.
   */
  function createNormalFromCanvas(canvas, strength = 2.0, { repeat = true, rx = 1, ry = 1 } = {}) {
    const src = resolveSourceCanvas(canvas);
    if (!src) return null;
    const w = src.width;
    const h = src.height;
    const hField = canvasToHeightField(src);
    const out = heightFieldToNormalCanvas(hField, w, h, strength * 2.0, repeat);
    return toTex(out, { repeat, srgb: false, rx, ry });
  }

  const PBR_SURFACE_KEYS = ['cobble', 'ashlar', 'walnut', 'marble', 'plaster', 'tapestry', 'iron'];

  function buildPbrSurfaceCanvases(kind) {
    const sz = 512;
    const hc = makeCanvas(sz, sz);
    const hctx = hc.getContext('2d');
    const rc = makeCanvas(sz, sz);
    const rctx = rc.getContext('2d');

    if (kind === 'marble') {
      // Seamless periodic honed snow-porcelain marble slabs (2x2 hairline slab joints + crystalline veins)
      const hImg = hctx.createImageData(sz, sz);
      const hDst = hImg.data;
      const rImg = rctx.createImageData(sz, sz);
      const rDst = rImg.data;
      const warpX = createPeriodicFBM(4, 4, 3, 0.55, 74101);
      const warpY = createPeriodicFBM(4, 4, 3, 0.55, 74203);
      const ridgeFBM = createPeriodicFBM(8, 8, 3, 0.52, 74311, true);
      const polishFBM = createPeriodicFBM(8, 8, 2, 0.50, 74419);

      for (let y = 0; y < sz; y++) {
        const v = y / sz;
        const seamV = Math.min(fract(v * 2.0), 1.0 - fract(v * 2.0)) * 0.5;
        const jointV = 1.0 - smoothstep(0.0016, 0.0052, seamV);
        for (let x = 0; x < sz; x++) {
          const u = x / sz;
          const seamU = Math.min(fract(u * 2.0), 1.0 - fract(u * 2.0)) * 0.5;
          const jointU = 1.0 - smoothstep(0.0016, 0.0052, seamU);
          const joint = Math.max(jointU, jointV);

          const wx = warpX(u, v);
          const wy = warpY(u, v);
          const phase = (u * 2.0 + v) * Math.PI * 2.0 + (wx * 2.5 + wy * 1.8) * Math.PI;
          const pRaw = 1.0 - Math.abs(Math.sin(phase));
          const pVein = Math.pow(pRaw, 8);
          const secVein = Math.pow(clamp01((ridgeFBM(u + (wx - 0.5) * 0.22, v + (wy - 0.5) * 0.22) - 0.55) * 2.3), 2);
          const cloud = polishFBM(u, v);

          const hv = clamp((0.80 + (cloud - 0.5) * 0.04 - pVein * 0.07 - secVein * 0.05 - joint * 0.34) * 255, 24, 250) | 0;
          const rv = clamp((lerp(0.18 + (cloud - 0.5) * 0.06 + pVein * 0.16 + secVein * 0.12, 0.72, joint)) * 255, 22, 240) | 0;
          const p = (y * sz + x) << 2;
          hDst[p] = hv; hDst[p + 1] = hv; hDst[p + 2] = hv; hDst[p + 3] = 255;
          rDst[p] = rv; rDst[p + 1] = rv; rDst[p + 2] = rv; rDst[p + 3] = 255;
        }
      }
      hctx.putImageData(hImg, 0, 0);
      rctx.putImageData(rImg, 0, 0);
      return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 0.95, normalStrength: 1.8 };
    }

    if (kind === 'plaster') {
      const rng = mulberry32(85051);
      const hImg = hctx.createImageData(sz, sz);
      const hDst = hImg.data;
      const rImg = rctx.createImageData(sz, sz);
      const rDst = rImg.data;
      const stFBM = createPeriodicFBM(6, 6, 3, 0.54, 85109);
      const gritN = createPeriodicNoiseGrid(64, 64, 85213).sample;
      for (let y = 0; y < sz; y++) {
        const v = y / sz;
        for (let x = 0; x < sz; x++) {
          const u = x / sz;
          const st = stFBM(u, v);
          const grit = gritN(u, v);
          const hv = clamp(128 + (st - 0.5) * 58 + (grit - 0.5) * 26, 40, 225) | 0;
          const rv = clamp(212 + (grit - 0.5) * 26 - (st - 0.5) * 18, 170, 246) | 0;
          const p = (y * sz + x) << 2;
          hDst[p] = hv; hDst[p + 1] = hv; hDst[p + 2] = hv; hDst[p + 3] = 255;
          rDst[p] = rv; rDst[p + 1] = rv; rDst[p + 2] = rv; rDst[p + 3] = 255;
        }
      }
      hctx.putImageData(hImg, 0, 0);
      rctx.putImageData(rImg, 0, 0);

      for (let i = 0; i < 64; i++) {
        const cx = rng() * sz;
        const cy = rng() * sz;
        const rad = 36 + rng() * 68;
        const a0 = rng() * Math.PI * 2;
        const a1 = a0 + 0.8 + rng() * 1.4;
        const bright = rng() > 0.5;
        hctx.strokeStyle = bright ? 'rgba(235,235,235,0.20)' : 'rgba(38,38,38,0.18)';
        hctx.lineWidth = 10 + rng() * 16;
        hctx.lineCap = 'round';
        rctx.strokeStyle = bright ? 'rgba(165,165,165,0.22)' : 'rgba(228,228,228,0.22)';
        rctx.lineWidth = hctx.lineWidth;
        rctx.lineCap = 'round';
        for (const ox of [-sz, 0, sz]) {
          for (const oy of [-sz, 0, sz]) {
            if (cx + ox < -rad || cx + ox > sz + rad || cy + oy < -rad || cy + oy > sz + rad) continue;
            hctx.beginPath(); hctx.arc(cx + ox, cy + oy, rad, a0, a1); hctx.stroke();
            rctx.beginPath(); rctx.arc(cx + ox, cy + oy, rad, a0, a1); rctx.stroke();
          }
        }
      }
      return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 1.05, normalStrength: 2.0 };
    }

    if (kind === 'tapestry') {
      // Strictly 1:1 aligned with 512x512 damaskWallpaper (128px repeating baroque fleur-de-lis medallions!)
      const rng = mulberry32(96061);
      hctx.fillStyle = '#686868';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#c8c8c8';
      rctx.fillRect(0, 0, sz, sz);

      for (let y = 0; y < sz; y += 4) {
        hctx.fillStyle = (y % 8 === 0) ? 'rgba(215,215,215,0.18)' : 'rgba(30,30,30,0.16)';
        hctx.fillRect(0, y, sz, 2);
      }
      for (let x = 0; x < sz; x += 4) {
        hctx.fillStyle = (x % 8 === 0) ? 'rgba(215,215,215,0.16)' : 'rgba(30,30,30,0.14)';
        hctx.fillRect(x, 0, 2, sz);
      }

      const step = 128;
      for (let gy = 0; gy <= sz; gy += step) {
        for (let gx = 0; gx <= sz; gx += step) {
          const pts = [[gx, gy], [gx + step * 0.5, gy + step * 0.5]];
          for (const [cx, cy] of pts) {
            hctx.strokeStyle = 'rgba(240,240,240,0.72)';
            hctx.fillStyle = 'rgba(246,246,246,0.74)';
            hctx.lineWidth = 3.8;
            drawDamaskMotif(hctx, cx, cy, 1.0);

            rctx.strokeStyle = 'rgba(96,96,96,0.78)';
            rctx.fillStyle = 'rgba(92,92,92,0.80)';
            rctx.lineWidth = 4.2;
            drawDamaskMotif(rctx, cx, cy, 1.0);
          }
        }
      }
      for (let i = 0; i < 800; i++) {
        hctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        hctx.fillRect(rng() * sz, rng() * sz, 6, 1.5);
      }
      return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 1.25, normalStrength: 2.3 };
    }

    // Default / 'iron': Brushed & Hand-Forged Wrought Iron (512x512)
    const rng = mulberry32(107071);
    hctx.fillStyle = '#929292';
    hctx.fillRect(0, 0, sz, sz);
    rctx.fillStyle = '#686868';
    rctx.fillRect(0, 0, sz, sz);

    for (let y = 0; y < sz; y += 2) {
      const bright = rng() > 0.48;
      hctx.fillStyle = bright ? `rgba(238,238,238,${0.06 + rng() * 0.14})` : `rgba(24,24,24,${0.06 + rng() * 0.14})`;
      hctx.fillRect(0, y, sz, 1.4);
      rctx.fillStyle = bright ? `rgba(66,66,66,${0.12 + rng() * 0.2})` : `rgba(178,178,178,${0.1 + rng() * 0.18})`;
      rctx.fillRect(0, y, sz, 1.6);
    }
    for (let i = 0; i < 105; i++) {
      const dx = rng() * sz;
      const dy = rng() * sz;
      const dr = 10 + rng() * 22;
      for (const ox of [-sz, 0, sz]) {
        for (const oy of [-sz, 0, sz]) {
          if (dx + ox < -dr || dx + ox > sz + dr || dy + oy < -dr || dy + oy > sz + dr) continue;
          const dg = hctx.createRadialGradient(dx + ox, dy + oy, 1, dx + ox, dy + oy, dr);
          dg.addColorStop(0, 'rgba(36,36,36,0.44)');
          dg.addColorStop(0.75, 'rgba(130,130,130,0.12)');
          dg.addColorStop(1, 'rgba(215,215,215,0)');
          hctx.fillStyle = dg;
          hctx.beginPath(); hctx.arc(dx + ox, dy + oy, dr, 0, Math.PI * 2); hctx.fill();

          const rg = rctx.createRadialGradient(dx + ox, dy + oy, 1, dx + ox, dy + oy, dr);
          rg.addColorStop(0, 'rgba(202,202,202,0.48)');
          rg.addColorStop(1, 'rgba(100,100,100,0)');
          rctx.fillStyle = rg;
          rctx.beginPath(); rctx.arc(dx + ox, dy + oy, dr, 0, Math.PI * 2); rctx.fill();
        }
      }
    }
    return { heightCanvas: hc, roughCanvas: rc, bumpStrength: 1.18, normalStrength: 2.2 };
  }

  function resolvePbrKey(kind) {
    if (kind === 'wood') return 'walnut';
    if (PBR_SURFACE_KEYS.includes(kind)) return kind;
    return 'ashlar';
  }

  function ensurePbrEntry(kind) {
    const key = resolvePbrKey(kind);
    if (!pbrEntryCache[key]) {
      if (key === 'ashlar') {
        buildAshlarSuite('porcelain', true);
      } else if (key === 'cobble') {
        wetCobble();
      } else if (key === 'walnut') {
        buildWoodPlanksSuite('warm', true);
      } else {
        const { heightCanvas, roughCanvas, bumpStrength, normalStrength } = buildPbrSurfaceCanvases(key);
        pbrEntryCache[key] = {
          bump: createBumpFromCanvas(heightCanvas, bumpStrength),
          roughness: toTex(roughCanvas, { repeat: true, srgb: false }),
          normal: null,
          _heightCanvas: heightCanvas,
          _normalStrength: normalStrength,
        };
      }
    }
    return pbrEntryCache[key];
  }

  function ensurePbrNormal(kind) {
    const entry = ensurePbrEntry(kind);
    if (!entry.normal && entry._heightCanvas) {
      entry.normal = createNormalFromCanvas(entry._heightCanvas, entry._normalStrength);
      entry._heightCanvas = null;
    }
    return entry.normal;
  }

  // Lazy enumerable property caches mounted directly as worldTex.bumps / .roughness / .normals
  const bumps = {};
  const roughness = {};
  const normals = {};
  for (const key of PBR_SURFACE_KEYS) {
    Object.defineProperty(bumps, key, {
      enumerable: true,
      configurable: true,
      get() { return ensurePbrEntry(key).bump; },
    });
    Object.defineProperty(roughness, key, {
      enumerable: true,
      configurable: true,
      get() { return ensurePbrEntry(key).roughness; },
    });
    Object.defineProperty(normals, key, {
      enumerable: true,
      configurable: true,
      get() { return ensurePbrNormal(key); },
    });
  }
  // Support ubiquitous `'wood'` alias cleanly alongside `'walnut'`
  Object.defineProperty(bumps, 'wood', { enumerable: false, configurable: true, get() { return ensurePbrEntry('walnut').bump; } });
  Object.defineProperty(roughness, 'wood', { enumerable: false, configurable: true, get() { return ensurePbrEntry('walnut').roughness; } });
  Object.defineProperty(normals, 'wood', { enumerable: false, configurable: true, get() { return ensurePbrNormal('walnut'); } });

  function pbrMaps(kind = 'ashlar') {
    if (kind === 'bark') {
      const bTex = bark('oak');
      return {
        bumpMap: bTex.userData.bumpMap,
        normalMap: bTex.userData.normalMap,
        roughnessMap: bTex.userData.roughnessMap,
      };
    }
    if (kind === 'wainscot') {
      const wTex = wainscot('walnut');
      return {
        bumpMap: wTex.userData.bumpMap,
        normalMap: wTex.userData.normalMap,
        roughnessMap: wTex.userData.roughnessMap,
      };
    }
    if (kind === 'slate') {
      const sTex = slateRoof('#243b67');
      return {
        bumpMap: sTex.userData.bumpMap,
        normalMap: sTex.userData.normalMap,
        roughnessMap: sTex.userData.roughnessMap,
      };
    }
    const entry = ensurePbrEntry(kind);
    return {
      bumpMap: entry.bump,
      normalMap: ensurePbrNormal(kind),
      roughnessMap: entry.roughness,
    };
  }

  /**
   * Match UV repeat/offset/wrap of a paired PBR channel texture to a reference diffuse map.
   * Reuses the shared texture directly when repeat=(1,1) and offset=(0,0) for zero overhead.
   */
  function syncChannelTransform(channelTex, refTex) {
    if (!channelTex || !refTex || !refTex.isTexture) return channelTex;
    const rx = refTex.repeat ? refTex.repeat.x : 1;
    const ry = refTex.repeat ? refTex.repeat.y : 1;
    const ox = refTex.offset ? refTex.offset.x : 0;
    const oy = refTex.offset ? refTex.offset.y : 0;
    const needsSync =
      Math.abs(rx - (channelTex.repeat ? channelTex.repeat.x : 1)) > 1e-4 ||
      Math.abs(ry - (channelTex.repeat ? channelTex.repeat.y : 1)) > 1e-4 ||
      Math.abs(ox - (channelTex.offset ? channelTex.offset.x : 0)) > 1e-4 ||
      Math.abs(oy - (channelTex.offset ? channelTex.offset.y : 0)) > 1e-4 ||
      refTex.wrapS !== channelTex.wrapS ||
      refTex.wrapT !== channelTex.wrapT;
    if (!needsSync) return channelTex;
    const cloned = channelTex.clone();
    cloned.wrapS = refTex.wrapS;
    cloned.wrapT = refTex.wrapT;
    if (cloned.repeat && refTex.repeat) cloned.repeat.copy(refTex.repeat);
    if (cloned.offset && refTex.offset) cloned.offset.copy(refTex.offset);
    cloned.anisotropy = Math.min(8, Math.max(1, channelTex.anisotropy || defaultAniso));
    cloned.needsUpdate = true;
    created.push(cloned);
    return cloned;
  }

  /**
   * Convenient zero-risk PBR material binder for world-helpers.js & all 45 scenes.
   * Accepts a CanvasTexture (reads `tex.userData`), a texture bundle (`{ map, normalMap, ... }`),
   * or a PBR surface key string (`'ashlar' | 'cobble' | 'walnut' | 'wood' | 'marble' | 'plaster' | 'tapestry' | 'iron' | 'bark' | 'wainscot' | 'slate'`).
   */
  function applyPBR(mat, texOrKey, opts = {}) {
    if (!mat || typeof mat !== 'object') return mat;
    let src = null;
    let refTex = mat.map || null;

    if (typeof texOrKey === 'string') {
      src = pbrMaps(texOrKey);
    } else if (texOrKey && texOrKey.isTexture) {
      refTex = texOrKey;
      const ud = texOrKey.userData || {};
      if (ud.normalMap || ud.roughnessMap || ud.bumpMap || ud.emissiveMap) {
        src = ud;
      } else if (ud.pbrKey) {
        src = pbrMaps(ud.pbrKey);
      }
      if (!mat.map && opts.setMap !== false) {
        mat.map = texOrKey;
      }
    } else if (texOrKey && typeof texOrKey === 'object') {
      src = texOrKey;
      if (texOrKey.map && texOrKey.map.isTexture) {
        refTex = texOrKey.map;
        if (!mat.map && opts.setMap !== false) {
          mat.map = texOrKey.map;
        }
      }
    }

    if (!src) return mat;

    const useBumpOnly = Boolean(opts.bumpOnly);
    if (!useBumpOnly && src.normalMap && opts.normal !== false) {
      mat.normalMap = syncChannelTransform(src.normalMap, refTex);
      const ns = Number.isFinite(opts.normalScale)
        ? opts.normalScale
        : (Number.isFinite(src.normalScale) ? src.normalScale : 0.85);
      if (mat.normalScale && typeof mat.normalScale.set === 'function') {
        mat.normalScale.set(ns, ns);
      } else if (THREE.Vector2) {
        mat.normalScale = new THREE.Vector2(ns, ns);
      }
    } else if (src.bumpMap && opts.bump !== false) {
      mat.bumpMap = syncChannelTransform(src.bumpMap, refTex);
      if (Number.isFinite(opts.bumpScale)) mat.bumpScale = opts.bumpScale;
    }

    if (src.roughnessMap && opts.roughness !== false) {
      mat.roughnessMap = syncChannelTransform(src.roughnessMap, refTex);
      if (Number.isFinite(opts.roughnessValue)) {
        mat.roughness = opts.roughnessValue;
      } else if (!Number.isFinite(mat.roughness) || mat.roughness < 0.85) {
        // When roughnessMap carries exact physical roughness, keep multiplier near 1.0 unless overridden
        if (opts.preserveRoughness !== true) mat.roughness = 1.0;
      }
    }

    if (src.emissiveMap && opts.emissive !== false) {
      mat.emissiveMap = syncChannelTransform(src.emissiveMap, refTex);
      if (Number.isFinite(opts.emissiveIntensity)) {
        mat.emissiveIntensity = opts.emissiveIntensity;
      }
      if (opts.emissiveColor && mat.emissive && typeof mat.emissive.set === 'function') {
        mat.emissive.set(opts.emissiveColor);
      }
    }

    mat.needsUpdate = true;
    return mat;
  }

  // =========================================================================
  // 17. Safe Panoramic Backdrop Loader with Painterly Procedural Fallback
  // =========================================================================
  const backdropCache = Object.create(null);

  function inferBackdropFallbackType(url, fallbackType) {
    if (fallbackType) return String(fallbackType).toLowerCase();
    const u = String(url || '').toLowerCase();
    if (/snow|north|hulan|frost|glacier|ice|winter|alpine|peak|mountain/.test(u)) return 'alpine';
    if (/beach|ocean|sea|coast|harbor|port|bay/.test(u)) return 'ocean';
    if (/forest|wood|grove|meadow|hunt|hill|path|trail/.test(u)) return 'forest';
    if (/night|grave|ruin|star|moon|cellar|crypt|storm/.test(u)) return 'night';
    if (/dusk|sunset|autumn|balcony|terrace|corridor/.test(u)) return 'dusk';
    if (/academy|capital|bell|clock|cathedral|chapel|town|plaza|city|guild/.test(u)) return 'academy';
    if (/manor|garden|courtyard|estate|parlor|salon/.test(u)) return 'manor';
    return 'alpine';
  }

  function buildProceduralBackdropCanvas(type = 'alpine') {
    const w = 1024;
    const h = 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const t = String(type || 'alpine').toLowerCase();
    const seed = t.split('').reduce((acc, ch) => acc * 37 + ch.charCodeAt(0), 193);
    const rng = mulberry32(seed);

    const presets = {
      alpine: {
        sky: ['#4b79b8', '#8db8e6', '#d8ecfc', '#f4f9ff'],
        cloud: 'rgba(255,255,255,0.45)',
        layers: ['#7e9ec9', '#577aa8', '#33527c'],
        snowCap: 'rgba(244,250,255,0.68)',
        mist: 'rgba(222,238,255,0.72)',
        spires: false,
        water: false,
        stars: false,
      },
      academy: {
        sky: ['#3760a8', '#73a1de', '#cfe2fa', '#f3e9d8'],
        cloud: 'rgba(255,248,236,0.42)',
        layers: ['#6c86b5', '#4c6291', '#2d3f66'],
        snowCap: null,
        mist: 'rgba(224,234,250,0.68)',
        spires: true,
        water: false,
        stars: false,
      },
      manor: {
        sky: ['#4d7ec2', '#95bde8', '#dcecfb', '#f9edd6'],
        cloud: 'rgba(255,250,242,0.48)',
        layers: ['#7c96b8', '#56757a', '#35544d'],
        snowCap: null,
        mist: 'rgba(236,244,252,0.68)',
        spires: true,
        water: false,
        stars: false,
      },
      forest: {
        sky: ['#4b7bb4', '#8fbce0', '#d4ebd8', '#eff8ee'],
        cloud: 'rgba(255,255,248,0.42)',
        layers: ['#6a8f9a', '#466e64', '#294c3d'],
        snowCap: null,
        mist: 'rgba(218,238,228,0.72)',
        spires: false,
        water: false,
        stars: false,
      },
      ocean: {
        sky: ['#2f68b8', '#72b0e6', '#c8e7fb', '#eef6ff'],
        cloud: 'rgba(255,255,255,0.52)',
        layers: ['#6d95c4', '#4d76a8', '#2a568f'],
        snowCap: null,
        mist: 'rgba(214,238,255,0.6)',
        spires: false,
        water: true,
        stars: false,
      },
      night: {
        sky: ['#091229', '#14244d', '#243c73', '#3b588e'],
        cloud: 'rgba(164,196,240,0.16)',
        layers: ['#263a68', '#1a2a50', '#101b36'],
        snowCap: 'rgba(186,216,255,0.22)',
        mist: 'rgba(62,92,148,0.55)',
        spires: true,
        water: false,
        stars: true,
      },
      dusk: {
        sky: ['#2e3a78', '#7b5b96', '#e0967e', '#fde0a6'],
        cloud: 'rgba(255,214,172,0.42)',
        layers: ['#6b567e', '#4c3c61', '#2f2544'],
        snowCap: null,
        mist: 'rgba(248,200,164,0.58)',
        spires: true,
        water: false,
        stars: false,
      },
    };
    const pal = presets[t] || presets.alpine;

    // 1. Atmospheric multi-stop sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0.0, pal.sky[0]);
    skyGrad.addColorStop(0.38, pal.sky[1]);
    skyGrad.addColorStop(0.72, pal.sky[2]);
    skyGrad.addColorStop(1.0, pal.sky[3]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Optional starfield for twilight / night vistas
    if (pal.stars) {
      for (let i = 0; i < 140; i++) {
        const sx = rng() * w;
        const sy = rng() * h * 0.56;
        const sr = 0.6 + rng() * 1.5;
        ctx.fillStyle = `rgba(235,245,255,${0.25 + rng() * 0.7})`;
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 2. Soft painterly drifting cloud banks
    for (let i = 0; i < 16; i++) {
      const cx = rng() * w;
      const cy = 55 + rng() * (h * 0.42);
      const rx = 70 + rng() * 140;
      const ry = 18 + rng() * 34;
      const cg = ctx.createRadialGradient(cx, cy - ry * 0.2, 6, cx, cy, rx);
      cg.addColorStop(0, pal.cloud);
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 3. Three aerial-perspective ridge / horizon silhouette bands
    pal.layers.forEach((col, li) => {
      const baseH = h * (0.56 + li * 0.11);
      const amp = (48 - li * 10) * (pal.water && li === 2 ? 0.18 : 1.0);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, h);
      const pts = [];
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const px = (i / steps) * w;
        const n1 = Math.sin(i * 0.42 + li * 2.1 + seed * 0.1) * amp;
        const n2 = Math.cos(i * 1.05 + li * 3.4) * (amp * 0.42);
        const n3 = Math.sin(i * 2.3 + li) * (amp * 0.16);
        const py = baseH - Math.abs(n1 + n2) * 0.78 + n3;
        pts.push([px, py]);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Snow-rimmed alpine ridges
      if (pal.snowCap && li < 2) {
        ctx.strokeStyle = pal.snowCap;
        ctx.lineWidth = 4 - li;
        ctx.beginPath();
        pts.forEach(([px, py], idx) => {
          if (idx === 0) ctx.moveTo(px, py + 2);
          else ctx.lineTo(px, py + 2);
        });
        ctx.stroke();
      }

      // Distant Gothic cathedral spires / chateau silhouettes on mid ridge
      if (pal.spires && li === 1) {
        ctx.fillStyle = col;
        for (let s = 0; s < 7; s++) {
          const sx = w * (0.12 + s * 0.125) + (rng() - 0.5) * 32;
          const sy = baseH - 18 - rng() * 24;
          const tw = 10 + rng() * 14;
          const th = 36 + rng() * 54;
          ctx.fillRect(sx - tw * 0.5, sy - th * 0.45, tw, th);
          ctx.beginPath();
          ctx.moveTo(sx - tw * 0.62, sy - th * 0.45);
          ctx.lineTo(sx, sy - th * 0.92);
          ctx.lineTo(sx + tw * 0.62, sy - th * 0.45);
          ctx.closePath();
          ctx.fill();
        }
      }
    });

    // Optional glistening ocean horizon band
    if (pal.water) {
      const wg = ctx.createLinearGradient(0, h * 0.74, 0, h);
      wg.addColorStop(0, '#3e77b8');
      wg.addColorStop(0.5, '#255592');
      wg.addColorStop(1, '#163868');
      ctx.fillStyle = wg;
      ctx.fillRect(0, h * 0.74, w, h * 0.26);
      for (let i = 0; i < 90; i++) {
        const sx = rng() * w;
        const sy = h * 0.75 + rng() * (h * 0.22);
        ctx.fillStyle = `rgba(230,246,255,${0.12 + rng() * 0.28})`;
        ctx.fillRect(sx, sy, 14 + rng() * 38, 1.8);
      }
    }

    // 4. Lower atmospheric horizon mist veil for seamless blending into scene fog
    const mg = ctx.createLinearGradient(0, h * 0.68, 0, h);
    mg.addColorStop(0, 'rgba(255,255,255,0)');
    mg.addColorStop(1, pal.mist);
    ctx.fillStyle = mg;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    return c;
  }

  /**
   * Safely load a panoramic backdrop WebP (e.g. `assets/world3d/backdrops/<id>_far.webp`)
   * with SRGBColorSpace, linear filtering, and duplicate-load cache.
   * Immediately returns a procedural painted horizon texture and upgrades seamlessly on load;
   * silently retains the procedural fallback if missing/offline (never throws).
   */
  function loadBackdropTexture(url, fallbackType) {
    let resolvedUrl = '';
    if (typeof url === 'string' && url.trim().length > 0) {
      const trimmed = url.trim();
      if (!trimmed.includes('/') && !trimmed.includes('.')) {
        resolvedUrl = `assets/world3d/backdrops/${trimmed}_far.webp`;
      } else {
        resolvedUrl = trimmed;
      }
    }
    const resolvedType = inferBackdropFallbackType(resolvedUrl, fallbackType);
    const cacheKey = resolvedUrl ? `url::${resolvedUrl}` : `fallback::${resolvedType}`;
    if (cacheKey in backdropCache) {
      return backdropCache[cacheKey];
    }

    const fallbackCanvas = buildProceduralBackdropCanvas(resolvedType);
    const tex = toTex(fallbackCanvas, {
      repeat: false,
      srgb: true,
      linearFilter: true,
    });
    tex.userData = {
      url: resolvedUrl,
      fallbackType: resolvedType,
      isFallback: true,
      loaded: false,
    };
    backdropCache[cacheKey] = tex;

    if (resolvedUrl && typeof Image !== 'undefined') {
      try {
        const img = new Image();
        if (/^https?:\/\//i.test(resolvedUrl)) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => {
          if (disposed) return;
          if ((img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
            tex.image = img;
            tex.userData.isFallback = false;
            tex.userData.loaded = true;
            tex.needsUpdate = true;
          }
        };
        img.onerror = () => {
          // Silent graceful fallback to procedural horizon canvas
          tex.userData.isFallback = true;
          tex.userData.loaded = false;
        };
        img.src = resolvedUrl;
      } catch (_) {
        // Never throw in restricted/offline contexts
      }
    }

    return tex;
  }

  return {
    wetCobble,
    woodPlanks,
    stainedGlass,
    roseWindow,
    halfTimberWall,
    bookshelfFacade,
    royalCarpet,
    damaskWallpaper,
    stoneWall,
    clockFace,
    leafSprite,
    foliageCluster,
    serratedLeafCluster,
    wildflowerTuft,
    windowPanes,
    portraitCanvas,
    glowDisc,
    slateRoof,
    bark,
    wainscot,
    applyPBR,
    createBumpFromCanvas,
    createNormalFromCanvas,
    pbrMaps,
    bumps,
    roughness,
    normals,
    loadBackdropTexture,
    dispose() {
      disposed = true;
      for (const t of created) {
        try { t.dispose(); } catch (_) {}
      }
      created.length = 0;
      for (const k of Object.keys(cache)) delete cache[k];
      for (const k of Object.keys(pbrEntryCache)) delete pbrEntryCache[k];
      for (const k of Object.keys(backdropCache)) delete backdropCache[k];
    },
  };
}
