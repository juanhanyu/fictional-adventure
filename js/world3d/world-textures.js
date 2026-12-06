/**
 * world-textures.js
 * High-precision AAA WebP PBR, Sobel normal, roughness, emissive & museum art texture suite
 * for the 45-scene HD-2D World Engine (ArtStation Gothic + Octopath II + Ghibli craft).
 * Uses static whitelisted manifests (zero 404 blind probes) with deterministic procedural
 * fallbacks for instant frame-0 rendering and safe `file://` WebGL execution.
 */

// ---------------------------------------------------------------------------
// Explicit Static Whitelist Manifests (Zero 404 Blind Probes!)
// ---------------------------------------------------------------------------

export const EXTERNAL_PBR_MANIFEST = Object.freeze({
  ashlar_limestone: Object.freeze({
    map: 'assets/world3d/textures/ashlar_limestone.webp',
    normal: 'assets/world3d/textures/ashlar_limestone_n.webp',
    roughness: 'assets/world3d/textures/ashlar_limestone_r.webp',
  }),
  carrara_marble: Object.freeze({
    map: 'assets/world3d/textures/carrara_marble.webp',
    normal: 'assets/world3d/textures/carrara_marble_n.webp',
    roughness: 'assets/world3d/textures/carrara_marble_r.webp',
  }),
  slate_roof: Object.freeze({
    map: 'assets/world3d/textures/slate_roof.webp',
    normal: 'assets/world3d/textures/slate_roof_n.webp',
    roughness: 'assets/world3d/textures/slate_roof_r.webp',
  }),
  wet_cobble: Object.freeze({
    map: 'assets/world3d/textures/wet_cobble.webp',
    normal: 'assets/world3d/textures/wet_cobble_n.webp',
    roughness: 'assets/world3d/textures/wet_cobble_r.webp',
  }),
  oak_planks: Object.freeze({
    map: 'assets/world3d/textures/oak_planks.webp',
    normal: 'assets/world3d/textures/oak_planks_n.webp',
    roughness: 'assets/world3d/textures/oak_planks_r.webp',
  }),
  half_timber: Object.freeze({
    map: 'assets/world3d/textures/half_timber.webp',
    normal: 'assets/world3d/textures/half_timber_n.webp',
    roughness: 'assets/world3d/textures/half_timber_r.webp',
  }),
  ancient_bark: Object.freeze({
    map: 'assets/world3d/textures/ancient_bark.webp',
    normal: 'assets/world3d/textures/ancient_bark_n.webp',
    roughness: 'assets/world3d/textures/ancient_bark_r.webp',
  }),
  birch_bark: Object.freeze({
    map: 'assets/world3d/textures/birch_bark.webp',
    normal: 'assets/world3d/textures/birch_bark_n.webp',
    roughness: 'assets/world3d/textures/birch_bark_r.webp',
  }),
  bark_fluted_cedar: Object.freeze({
    map: 'assets/world3d/textures/bark_fluted_cedar.webp',
  }),
  foliage: Object.freeze({
    foliage_emerald: 'assets/world3d/textures/foliage_emerald.webp',
    foliage_maple_red: 'assets/world3d/textures/foliage_maple_red.webp',
    foliage_frost_blue: 'assets/world3d/textures/foliage_frost_blue.webp',
    foliage_sakura: 'assets/world3d/textures/foliage_sakura.webp',
    foliage_pine: 'assets/world3d/textures/foliage_pine.webp',
    foliage_atlas_broadleaf_a: 'assets/world3d/textures/foliage_atlas_broadleaf_a.webp',
    foliage_atlas_sakura_a: 'assets/world3d/textures/foliage_atlas_sakura_a.webp',
    foliage_atlas_shrub_a: 'assets/world3d/textures/foliage_atlas_shrub_a.webp',
    foliage_atlas_pine_a: 'assets/world3d/textures/foliage_atlas_pine_a.webp',
    foliage_atlas_willow_a: 'assets/world3d/textures/foliage_atlas_willow_a.webp',
  }),
});

export const EXTERNAL_ART_MANIFEST = Object.freeze({
  stainedGlass: Object.freeze({
    // Legacy keys redirected to the tiered GPT Cathedral Violet stained-glass suite
    stained_rose_sapphire: Object.freeze({
      map: 'assets/world3d/art/stained_rose_cathedral_violet.webp',
      emissive: 'assets/world3d/art/stained_rose_cathedral_violet_e.webp',
      normal: 'assets/world3d/art/stained_rose_cathedral_violet_n.webp',
    }),
    stained_rose_amber: Object.freeze({
      map: 'assets/world3d/art/stained_rose_cathedral_violet.webp',
      emissive: 'assets/world3d/art/stained_rose_cathedral_violet_e.webp',
      normal: 'assets/world3d/art/stained_rose_cathedral_violet_n.webp',
    }),
    stained_lancet_sapphire: Object.freeze({
      map: 'assets/world3d/art/stained_lancet_cathedral_violet.webp',
      emissive: 'assets/world3d/art/stained_lancet_cathedral_violet_e.webp',
      normal: 'assets/world3d/art/stained_lancet_cathedral_violet_n.webp',
    }),
    stained_lancet_royal: Object.freeze({
      map: 'assets/world3d/art/stained_lancet_cathedral_violet.webp',
      emissive: 'assets/world3d/art/stained_lancet_cathedral_violet_e.webp',
      normal: 'assets/world3d/art/stained_lancet_cathedral_violet_n.webp',
    }),
    stained_lancet_cathedral_violet: Object.freeze({
      map: 'assets/world3d/art/stained_lancet_cathedral_violet.webp',
      emissive: 'assets/world3d/art/stained_lancet_cathedral_violet_e.webp',
      normal: 'assets/world3d/art/stained_lancet_cathedral_violet_n.webp',
    }),
    stained_rose_cathedral_violet: Object.freeze({
      map: 'assets/world3d/art/stained_rose_cathedral_violet.webp',
      emissive: 'assets/world3d/art/stained_rose_cathedral_violet_e.webp',
      normal: 'assets/world3d/art/stained_rose_cathedral_violet_n.webp',
    }),
    stained_lancet_family_chapel: Object.freeze({
      map: 'assets/world3d/art/stained_lancet_family_chapel.webp',
      emissive: 'assets/world3d/art/stained_lancet_family_chapel_e.webp',
      normal: 'assets/world3d/art/stained_lancet_family_chapel_n.webp',
    }),
    stained_lancet_manor_minimal: Object.freeze({
      map: 'assets/world3d/art/stained_lancet_manor_minimal.webp',
      emissive: 'assets/world3d/art/stained_lancet_manor_minimal_e.webp',
      normal: 'assets/world3d/art/stained_lancet_manor_minimal_n.webp',
    }),
  }),
  paintings: Object.freeze({
    portrait_duke_1: Object.freeze({
      map: 'assets/world3d/art/portrait_duke_1.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    portrait_duke_2: Object.freeze({
      map: 'assets/world3d/art/portrait_duke_2.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    portrait_duke_3: Object.freeze({
      map: 'assets/world3d/art/portrait_duke_3.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    portrait_duke_4: Object.freeze({
      map: 'assets/world3d/art/portrait_duke_4.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    portrait_duke_5: Object.freeze({
      map: 'assets/world3d/art/portrait_duke_5.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    portrait_duke_6: Object.freeze({
      map: 'assets/world3d/art/portrait_duke_6.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_chapel_sacred_1: Object.freeze({
      map: 'assets/world3d/art/painting_chapel_sacred_1.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_chapel_sacred_2: Object.freeze({
      map: 'assets/world3d/art/painting_chapel_sacred_2.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    mural_septem_montes: Object.freeze({
      map: 'assets/world3d/art/mural_septem_montes.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    easel_garden_watercolor: Object.freeze({
      map: 'assets/world3d/art/easel_garden_watercolor.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_nursery_lullaby: Object.freeze({
      map: 'assets/world3d/art/painting_nursery_lullaby.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_family_infancy: Object.freeze({
      map: 'assets/world3d/art/painting_family_infancy.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_sisters_childhood: Object.freeze({
      map: 'assets/world3d/art/painting_sisters_childhood.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_sisters_trio: Object.freeze({
      map: 'assets/world3d/art/painting_sisters_trio.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_gallery_alpine: Object.freeze({
      map: 'assets/world3d/art/painting_gallery_alpine.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_gallery_seascape: Object.freeze({
      map: 'assets/world3d/art/painting_gallery_seascape.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_gallery_stilllife: Object.freeze({
      map: 'assets/world3d/art/painting_gallery_stilllife.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_gallery_starchart: Object.freeze({
      map: 'assets/world3d/art/painting_gallery_starchart.webp',
      normal: 'assets/world3d/art/oil_canvas_n.webp',
    }),
    painting_gallery_tapestry: Object.freeze({
      map: 'assets/world3d/art/painting_gallery_tapestry.webp',
      normal: 'assets/world3d/art/painting_gallery_tapestry_n.webp',
    }),
  }),
  heraldry: Object.freeze({
    // Vesteria Ducal Family
    crest_vesteria_master: Object.freeze({ map: 'assets/world3d/heraldry/crest_vesteria_master.webp', kind: 'crest' }),
    banner_vesteria_hallway: Object.freeze({ map: 'assets/world3d/heraldry/banner_vesteria_hallway.webp', kind: 'banner' }),
    banner_vesteria_chapel: Object.freeze({ map: 'assets/world3d/heraldry/banner_vesteria_chapel.webp', kind: 'banner' }),
    crest_vesteria_study: Object.freeze({ map: 'assets/world3d/heraldry/crest_vesteria_study.webp', kind: 'crest' }),
    // St. Asra Royal Magic Academy
    banner_asra_grand: Object.freeze({ map: 'assets/world3d/heraldry/banner_asra_grand.webp', kind: 'banner' }),
    banner_asra_water: Object.freeze({ map: 'assets/world3d/heraldry/banner_asra_water.webp', kind: 'banner' }),
    banner_asra_ice: Object.freeze({ map: 'assets/world3d/heraldry/banner_asra_ice.webp', kind: 'banner' }),
    banner_asra_combat: Object.freeze({ map: 'assets/world3d/heraldry/banner_asra_combat.webp', kind: 'banner' }),
    banner_asra_dorm: Object.freeze({ map: 'assets/world3d/heraldry/banner_asra_dorm.webp', kind: 'banner' }),
    // Pure symbolic heraldry only (banners & crests — zero plaques or text signs)
    // Territory / Guild / Factions
    crest_adventurer_guild: Object.freeze({ map: 'assets/world3d/heraldry/crest_adventurer_guild.webp', kind: 'crest' }),
    banner_chenglan_town: Object.freeze({ map: 'assets/world3d/heraldry/banner_chenglan_town.webp', kind: 'banner' }),
    banner_royal_capital: Object.freeze({ map: 'assets/world3d/heraldry/banner_royal_capital.webp', kind: 'banner' }),
    banner_wind_altar: Object.freeze({ map: 'assets/world3d/heraldry/banner_wind_altar.webp', kind: 'banner' }),
    crest_jikan_teahouse: Object.freeze({ map: 'assets/world3d/heraldry/crest_jikan_teahouse.webp', kind: 'crest' }),
    crest_royal_capital: Object.freeze({ map: 'assets/world3d/heraldry/crest_royal_capital.webp', kind: 'crest' }),
  }),
  normals: Object.freeze({
    oil_canvas_n: 'assets/world3d/art/oil_canvas_n.webp',
    painting_gallery_tapestry_n: 'assets/world3d/art/painting_gallery_tapestry_n.webp',
  }),
});

export const ART_TEXTURE_MANIFEST = EXTERNAL_ART_MANIFEST;

export function getAgePortraitKey(age, context = 'manor') {
  const hasExplicitAge = age !== null && age !== undefined && age !== '' && Number.isFinite(Number(age));
  const hasWindowAge =
    typeof window !== 'undefined'
    && window.G
    && window.G.age !== null
    && window.G.age !== undefined
    && window.G.age !== ''
    && Number.isFinite(Number(window.G.age));
  const a = hasExplicitAge ? Number(age) : (hasWindowAge ? Number(window.G.age) : 5);
  const ctxKey = typeof context === 'string' ? context.trim().toLowerCase() : 'manor';

  if (ctxKey === 'dorm') {
    return 'painting_sisters_trio';
  }
  if (ctxKey === 'nursery') {
    if (a < 3) return 'painting_nursery_lullaby';
    if (a < 11) return 'painting_sisters_childhood';
    return 'painting_sisters_trio';
  }
  if (a < 2) return 'painting_family_infancy';
  if (a < 11) return 'painting_sisters_childhood';
  return 'painting_sisters_trio';
}

function collectManifestUrls(obj, out = new Set()) {
  if (!obj || typeof obj !== 'object') return out;
  for (const val of Object.values(obj)) {
    if (typeof val === 'string') out.add(val);
    else if (val && typeof val === 'object') collectManifestUrls(val, out);
  }
  return out;
}

const ALLOWED_EXTERNAL_WEBP_URLS = collectManifestUrls(
  EXTERNAL_ART_MANIFEST,
  collectManifestUrls(EXTERNAL_PBR_MANIFEST)
);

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
 * Precomputed padded seamless periodic 2D Worley/Voronoi cellular field for stone micro-pitting.
 */
function createPeriodicWorley(px, py, seed, jitter = 0.80) {
  const baseCount = px * py;
  const bJx = new Float32Array(baseCount);
  const bJy = new Float32Array(baseCount);
  const pad = (1 - jitter) * 0.5;
  for (let cy = 0; cy < py; cy++) {
    for (let cx = 0; cx < px; cx++) {
      const idx = cy * px + cx;
      bJx[idx] = pad + hash2i(cx, cy, seed + 11) * jitter;
      bJy[idx] = pad + hash2i(cx, cy, seed + 29) * jitter;
    }
  }
  const stride = px + 2;
  const total = stride * (py + 2);
  const jx = new Float32Array(total);
  const jy = new Float32Array(total);
  for (let gy = 0; gy < py + 2; gy++) {
    const cy = (gy - 1 + py) % py;
    const dstRow = gy * stride;
    const srcRow = cy * px;
    for (let gx = 0; gx < px + 2; gx++) {
      const cx = (gx - 1 + px) % px;
      jx[dstRow + gx] = bJx[srcRow + cx];
      jy[dstRow + gx] = bJy[srcRow + cx];
    }
  }
  const isPow2X = (px & (px - 1)) === 0;
  const isPow2Y = (py & (py - 1)) === 0;
  const mx = px - 1;
  const my = py - 1;

  function sampleF1(u, v) {
    const x = u * px;
    const y = v * py;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const cx = isPow2X ? (ix & mx) : ((ix % px) + px) % px;
    const cy = isPow2Y ? (iy & my) : ((iy % py) + py) % py;
    const cIdx = (cy + 1) * stride + (cx + 1);
    let d1 = 1e9;
    for (let oy = -1; oy <= 1; oy++) {
      const rowIdx = cIdx + oy * stride;
      const fyO = fy - oy;
      for (let ox = -1; ox <= 1; ox++) {
        const idx = rowIdx + ox;
        const dx = fx - ox - jx[idx];
        const dy = fyO - jy[idx];
        const dSq = dx * dx + dy * dy;
        if (dSq < d1) d1 = dSq;
      }
    }
    return Math.sqrt(d1);
  }

  return { sampleF1 };
}

/**
 * Convert a scalar heightfield (Float32Array in [0, 1]) into packed RGBA8 tangent-space
 * normal bytes via a 3x3 Sobel kernel (works identically in browser & headless Node).
 */
function heightFieldToNormalRgba(heightField, w, h, strength = 2.8, wrap = true, dst = null) {
  const out = dst || new Uint8Array(w * h * 4);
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
      out[p] = (nx * 127.5 + 127.5 + 0.5) | 0;
      out[p + 1] = (ny * 127.5 + 127.5 + 0.5) | 0;
      out[p + 2] = (nz * 127.5 + 127.5 + 0.5) | 0;
      out[p + 3] = 255;
    }
  }
  return out;
}

/**
 * Convert a scalar heightfield (Float32Array in [0, 1]) into an OpenGL / Three.js
 * tangent-space normal map canvas via a 3x3 Sobel kernel.
 */
function heightFieldToNormalCanvas(heightField, w, h, strength = 2.8, wrap = true) {
  const out = makeCanvas(w, h);
  const octx = out.getContext('2d');
  const outImg = octx.createImageData(w, h);
  heightFieldToNormalRgba(heightField, w, h, strength, wrap, outImg.data);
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

/**
 * Pure, allocation-light pixel reconstruction of the top inscription band on
 * `mural_septem_montes.webp` (kept at module scope for fast V8 JIT/OSR).
 */
function paintSeptemMontesCleanStrip(ctx, w, h) {
  const bandH = Math.min(h, Math.ceil(h * 0.165));
  const maskEndY = Math.min(bandH, Math.ceil(h * 0.106));
  const sampleY0 = Math.min(bandH - 1, Math.floor(h * 0.084));
  const sampleY1 = Math.min(bandH, Math.ceil(h * 0.160));
  if (sampleY1 <= sampleY0) return;

  const strip = ctx.getImageData(0, 0, w, bandH);
  const data = strip.data;
  const src = new Uint8ClampedArray(data);

  // 1. Subsampled (2x2) pure cool night-sky column profile below the lettering (rejects gold arcs)
  const halfW = (w + 1) >> 1;
  let colR = new Float32Array(halfW);
  let colG = new Float32Array(halfW);
  let colB = new Float32Array(halfW);
  for (let hx = 0; hx < halfW; hx++) {
    const x = hx << 1;
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sw = 0;
    for (let y = sampleY0; y < sampleY1; y += 2) {
      const p = (y * w + x) << 2;
      const r = src[p];
      const g = src[p + 1];
      const b = src[p + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const warmth = r - b;
      if (lum < 122.0 && warmth < 14.0) {
        const tL = lum <= 72.0 ? 0.0 : (lum - 72.0) * 0.02;
        const tW = warmth <= -8.0 ? 0.0 : (warmth + 8.0) * 0.0454545;
        const wt = (1.0 - tL * tL * (3.0 - 2.0 * tL)) * (1.0 - tW * tW * (3.0 - 2.0 * tW));
        if (wt > 0.01) {
          sr += r * wt;
          sg += g * wt;
          sb += b * wt;
          sw += wt;
        }
      }
    }
    if (sw > 0.2) {
      colR[hx] = sr / sw;
      colG[hx] = sg / sw;
      colB[hx] = sb / sw;
    } else {
      colR[hx] = 15.0;
      colG[hx] = 26.0;
      colB[hx] = 56.0;
    }
  }

  const blurRad = Math.max(4, Math.round(halfW * 0.022));
  const invSpan = 1.0 / (blurRad * 2 + 1);
  const tmp = new Float32Array(halfW);
  const blurPass = (arr) => {
    let sum = 0;
    for (let i = -blurRad; i <= blurRad; i++) {
      sum += arr[i < 0 ? 0 : i >= halfW ? halfW - 1 : i];
    }
    for (let i = 0; i < halfW; i++) {
      tmp[i] = sum * invSpan;
      const a = i + blurRad + 1;
      const s = i - blurRad;
      sum += arr[a >= halfW ? halfW - 1 : a] - arr[s < 0 ? 0 : s];
    }
    arr.set(tmp);
  };
  for (let pass = 0; pass < 2; pass++) {
    blurPass(colR);
    blurPass(colG);
    blurPass(colB);
  }

  // Compact 64x16 periodic noise lattice (1024 entries)
  const nStride = 65;
  const nTab = new Float32Array(nStride * 17);
  for (let ny = 0; ny < 16; ny++) {
    const row = ny * nStride;
    for (let nx = 0; nx < 64; nx++) nTab[row + nx] = hash2i(nx, ny, 77113);
    nTab[row + 64] = nTab[row];
  }
  for (let nx = 0; nx <= 64; nx++) nTab[16 * nStride + nx] = nTab[nx];

  // Precompute per-column horizontal feather mask & organic wavy lower edge once
  const invW = 1.0 / w;
  const invH = 1.0 / h;
  const xStart = Math.max(0, Math.floor(w * 0.092));
  const xEnd = Math.min(w, Math.ceil(w * 0.920));
  const hMaskArr = new Float32Array(w);
  const vEdge0Arr = new Float32Array(w);
  const vInvSpanArr = new Float32Array(w);
  for (let x = xStart; x < xEnd; x++) {
    const u = x * invW;
    const tL = u <= 0.094 ? 0.0 : u >= 0.118 ? 1.0 : (u - 0.094) * (1.0 / 0.024);
    const tR = u <= 0.896 ? 0.0 : u >= 0.918 ? 1.0 : (u - 0.896) * (1.0 / 0.022);
    hMaskArr[x] = (tL * tL * (3.0 - 2.0 * tL)) * (1.0 - tR * tR * (3.0 - 2.0 * tR));
    const wx = u * 14.0;
    const wix = wx | 0;
    const wfx = wx - wix;
    const wsx = wfx * wfx * (3.0 - 2.0 * wfx);
    const wn = nTab[wix & 63] + (nTab[(wix + 1) & 63] - nTab[wix & 63]) * wsx;
    const wave = (wn - 0.5) * 0.008;
    const e0 = 0.077 + (wave > 0 ? wave * 0.35 : 0);
    const e1 = 0.096 + wave;
    vEdge0Arr[x] = e0;
    vInvSpanArr[x] = 1.0 / Math.max(0.001, e1 - e0);
  }

  // 2. Reconstruct starry night sky & cool mirrored cosmic dust over the title band
  const textBotY = Math.round(h * 0.080);
  const minSampleX = Math.floor(w * 0.12);
  const maxSampleX = Math.min(w - 1, Math.ceil(w * 0.88));
  const sampleSpanX = Math.max(1, maxSampleX - minSampleX);
  const mirrorShiftX = Math.round(w * 0.055);
  const maxSampleY = sampleY1 - 1;

  for (let y = 0; y < maskEndY; y++) {
    const v = y * invH;
    const rowOff = y * w;
    const tvS = v >= 0.090 ? 1.0 : v * (1.0 / 0.090);
    const vertShade = 0.80 + 0.23 * (tvS * tvS * (3.0 - 2.0 * tvS));
    const tmS = v >= 0.085 ? 1.0 : v * (1.0 / 0.085);
    const mirrorVert = 0.87 + 0.13 * (tmS * tmS * (3.0 - 2.0 * tmS));

    const ny1 = v * 28.0 + 1.7;
    const iy1 = ny1 | 0;
    const fy1 = ny1 - iy1;
    const sy1 = fy1 * fy1 * (3.0 - 2.0 * fy1);
    const r1a = (iy1 & 15) * nStride;
    const r1b = r1a + nStride;

    const ny2 = v * 64.0 + 5.2;
    const r2a = ((ny2 | 0) & 15) * nStride;
    const baseMirrorY = textBotY + 5 + (textBotY - y) * 0.80;

    for (let x = xStart; x < xEnd; x++) {
      const hMask = hMaskArr[x];
      if (hMask <= 0.001) continue;

      const tv = (v - vEdge0Arr[x]) * vInvSpanArr[x];
      if (tv >= 1.0) continue;
      const vMask = tv <= 0.0 ? 1.0 : 1.0 - tv * tv * (3.0 - 2.0 * tv);
      const alpha = vMask * hMask;

      const u = x * invW;
      const nx1 = u * 18.0 + 3.1;
      const ix1 = nx1 | 0;
      const fx1 = nx1 - ix1;
      const sx1 = fx1 * fx1 * (3.0 - 2.0 * fx1);
      const c1x = ix1 & 63;
      const t1a = nTab[r1a + c1x];
      const t1b = nTab[r1b + c1x];
      const top1 = t1a + (nTab[r1a + c1x + 1] - t1a) * sx1;
      const bot1 = t1b + (nTab[r1b + c1x + 1] - t1b) * sx1;
      const f1 = top1 + (bot1 - top1) * sy1;

      const f2 = nTab[r2a + (((u * 44.0 + 7.4) | 0) & 63)];
      const cloud = f1 * 0.68 + f2 * 0.32;
      const dustT = f2 <= 0.56 ? 0.0 : f2 >= 0.92 ? 1.0 : (f2 - 0.56) * 2.777778;
      const fineDust = dustT * dustT * (3.0 - 2.0 * dustT);

      const hx = x >> 1;
      const baseR = colR[hx] * vertShade + (cloud - 0.46) * 24.0 + fineDust * 15.0;
      const baseG = colG[hx] * vertShade + (cloud - 0.45) * 32.0 + fineDust * 23.0;
      const baseB = colB[hx] * vertShade + (cloud - 0.42) * 52.0 + fineDust * 40.0;

      // Horizontally shifted mirror sample from lower pure-indigo sky (rejects golden rings & galaxy)
      let mx = x + mirrorShiftX + (((f1 - 0.5) * 22.0) | 0);
      if (mx > maxSampleX) mx = minSampleX + ((mx - minSampleX) % sampleSpanX);
      else if (mx < minSampleX) mx = minSampleX;
      let my = (baseMirrorY + (f2 - 0.5) * 8.0 + 0.5) | 0;
      if (my < sampleY0) my = sampleY0;
      else if (my > maxSampleY) my = maxSampleY;

      const mp = (my * w + mx) << 2;
      const mr = src[mp];
      const mg = src[mp + 1];
      const mb = src[mp + 2];
      const mWarm = mr - mb;
      const mLum = 0.299 * mr + 0.587 * mg + 0.114 * mb;
      let mixReal = 0.0;
      if (mWarm < 4.0 && mLum < 118.0) {
        const tw = mWarm <= -10.0 ? 0.0 : (mWarm + 10.0) * 0.0714286;
        const tl = mLum <= 76.0 ? 0.0 : (mLum - 76.0) * 0.0238095;
        mixReal = (1.0 - tw * tw * (3.0 - 2.0 * tw)) * (1.0 - tl * tl * (3.0 - 2.0 * tl)) * 0.58;
      }

      const invMix = 1.0 - mixReal;
      let sr = baseR * invMix + mr * mirrorVert * mixReal;
      let sg = baseG * invMix + mg * mirrorVert * mixReal;
      let sb = baseB * invMix + mb * mirrorVert * mixReal;

      // Subtle micro-star dust matching oil canvas grain
      let h32 = (Math.imul(x * 3 + 17, 374761393) ^ Math.imul(y * 5 + 31, 668265263)) | 0;
      h32 = Math.imul(h32 ^ (h32 >>> 13), 1274126177);
      const stVal = ((h32 ^ (h32 >>> 16)) >>> 0);
      if (stVal > 4260607557) {
        const st = (stVal - 4260607557) * 2.910383e-8;
        const boost = st * st;
        sr += boost * 155.0;
        sg += boost * 175.0;
        sb += boost * 215.0;
      }

      const p = (rowOff + x) << 2;
      const or0 = src[p];
      const og0 = src[p + 1];
      const ob0 = src[p + 2];
      const nr = (or0 + (sr - or0) * alpha + 0.5) | 0;
      const ng = (og0 + (sg - og0) * alpha + 0.5) | 0;
      const nb = (ob0 + (sb - ob0) * alpha + 0.5) | 0;
      data[p] = nr < 0 ? 0 : nr > 255 ? 255 : nr;
      data[p + 1] = ng < 0 ? 0 : ng > 255 ? 255 : ng;
      data[p + 2] = nb < 0 ? 0 : nb > 255 ? 255 : nb;
    }
  }

  ctx.putImageData(strip, 0, 0);

  // 3. Soft anti-aliased radial starlight glints blended gently across the reconstructed upper sky
  const rng = mulberry32(77319);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const sx = (0.120 + rng() * 0.770) * w;
    const sy = (0.008 + rng() * 0.068) * h;
    const rad = (2.0 + rng() * 4.4) * (w / 1280);
    const coreAlpha = 0.28 + rng() * 0.44;
    const isWarm = rng() > 0.78;
    const cr = isWarm ? 255 : 206;
    const cg = isWarm ? 236 : 228;
    const cb = isWarm ? 198 : 255;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
    g.addColorStop(0, rgbaStr(cr, cg, cb, coreAlpha));
    g.addColorStop(0.35, rgbaStr(cr, cg, cb, coreAlpha * 0.42));
    g.addColorStop(1, rgbaStr(cr, cg, cb, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function createWorldTextureLibrary(THREE, maxAniso = 8, opts = {}) {
  const libOpts = opts && typeof opts === 'object' ? opts : {};
  const created = [];
  const cache = Object.create(null);
  const pbrEntryCache = Object.create(null);
  const pendingLoads = new Set();
  const externalImagePromises = Object.create(null);
  const loadedExternalImages = Object.create(null);
  const processedImageCache = Object.create(null);
  const failedExternalUrls = new Set();
  const waiterCancelers = new Set();
  const cloneRootMap = new WeakMap();
  const cloneChildrenMap = new WeakMap();
  const hasWeakRef = typeof WeakRef === 'function';
  let disposed = false;
  const defaultAniso = Math.min(8, Math.max(4, Number(maxAniso) || 4));

  function isFileProtocol() {
    try {
      return (
        typeof window !== 'undefined' &&
        Boolean(window.location) &&
        window.location.protocol === 'file:'
      );
    } catch (_) {
      return false;
    }
  }

  function canLoadExternalWebP() {
    if (disposed) return false;
    if (libOpts.disableExternal === true) return false;
    if (isFileProtocol()) return false;
    if (typeof Image === 'undefined') return false;
    return true;
  }

  const baseTexClone =
    (THREE && THREE.Texture && THREE.Texture.prototype && THREE.Texture.prototype.clone) ||
    (THREE && THREE.CanvasTexture && THREE.CanvasTexture.prototype && THREE.CanvasTexture.prototype.clone);

  function registerTextureClone(parentTex, childTex) {
    if (!parentTex || !childTex) return;
    const root = cloneRootMap.get(parentTex) || parentTex;
    cloneRootMap.set(childTex, root);
    let children = cloneChildrenMap.get(root);
    if (!children) {
      children = new Set();
      cloneChildrenMap.set(root, children);
    }
    children.add(hasWeakRef ? new WeakRef(childTex) : childTex);
    if (typeof baseTexClone === 'function' && childTex.clone === baseTexClone) {
      childTex.clone = function cloneTrackedChild() {
        const next = baseTexClone.call(this);
        registerTextureClone(this, next);
        return next;
      };
    }
  }

  function collectLinkedTextures(tex) {
    const out = new Set();
    if (!tex) return out;
    const root = cloneRootMap.get(tex) || tex;
    out.add(root);
    out.add(tex);
    const children = cloneChildrenMap.get(root);
    if (children && children.size > 0) {
      for (const ref of Array.from(children)) {
        const child = hasWeakRef ? ref.deref() : ref;
        if (!child) {
          children.delete(ref);
          continue;
        }
        out.add(child);
      }
    }
    return out;
  }

  function buildCroppedImageCanvas(img, cropRect, fillBg, targetW, targetH) {
    const imgW = img.naturalWidth || img.width || 0;
    const imgH = img.naturalHeight || img.height || 0;
    if (imgW <= 0 || imgH <= 0 || !cropRect) return img;
    const sx = Math.max(0, Math.min(imgW - 1, Math.round((cropRect.sx || 0) * imgW)));
    const sy = Math.max(0, Math.min(imgH - 1, Math.round((cropRect.sy || 0) * imgH)));
    const sw = Math.max(1, Math.min(imgW - sx, Math.round((cropRect.sw || 1) * imgW)));
    const sh = Math.max(1, Math.min(imgH - sy, Math.round((cropRect.sh || 1) * imgH)));
    const outW = Math.max(1, Number(targetW) || sw);
    const outH = Math.max(1, Number(targetH) || sh);
    const c = makeCanvas(outW, outH);
    const ctx = c.getContext('2d');
    if (!ctx) return img;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    if (typeof fillBg === 'string' && fillBg.length > 0) {
      ctx.fillStyle = fillBg;
      ctx.fillRect(0, 0, outW, outH);
    } else {
      ctx.clearRect(0, 0, outW, outH);
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    ctx.restore();
    return c;
  }

  function toTex(
    canvas,
    { repeat = true, srgb = true, rx = 1, ry = 1, linearFilter = false, anisotropy = defaultAniso } = {}
  ) {
    const TexCtor = (THREE && typeof THREE.Texture === 'function') ? THREE.Texture : THREE.CanvasTexture;
    const tex = new TexCtor(canvas);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(1, 1);
      tex.offset.set(0, 0);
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
    } else {
      tex.generateMipmaps = true;
    }
    tex.anisotropy = Math.min(8, Math.max(4, Number(anisotropy) || defaultAniso));
    tex.needsUpdate = true;
    if (typeof baseTexClone === 'function') {
      tex.clone = function cloneTracked() {
        const cloned = baseTexClone.call(this);
        registerTextureClone(this, cloned);
        return cloned;
      };
    }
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
    const prev = tex.userData && typeof tex.userData === 'object' ? tex.userData : null;
    const ud = {};
    if (channels.normalMap) ud.normalMap = channels.normalMap;
    if (channels.roughnessMap) ud.roughnessMap = channels.roughnessMap;
    if (channels.bumpMap) ud.bumpMap = channels.bumpMap;
    if (channels.emissiveMap) ud.emissiveMap = channels.emissiveMap;
    if (channels.pbrKey) ud.pbrKey = channels.pbrKey;
    if (Number.isFinite(channels.normalScale)) ud.normalScale = channels.normalScale;
    if (typeof channels.artKey === 'string') ud.artKey = channels.artKey;
    else if (prev && typeof prev.artKey === 'string') ud.artKey = prev.artKey;
    if (typeof channels.url === 'string') ud.url = channels.url;
    else if (prev && typeof prev.url === 'string') ud.url = prev.url;
    if (typeof channels.loaded === 'boolean') ud.loaded = channels.loaded;
    else if (prev && typeof prev.loaded === 'boolean') ud.loaded = prev.loaded;
    if (typeof channels.isFallback === 'boolean') ud.isFallback = channels.isFallback;
    else if (prev && typeof prev.isFallback === 'boolean') ud.isFallback = prev.isFallback;
    Object.defineProperty(ud, 'toJSON', {
      value() {
        const out = {};
        if (ud.pbrKey) out.pbrKey = ud.pbrKey;
        if (ud.artKey) out.artKey = ud.artKey;
        if (ud.url) out.url = ud.url;
        if (typeof ud.loaded === 'boolean') out.loaded = ud.loaded;
        if (typeof ud.isFallback === 'boolean') out.isFallback = ud.isFallback;
        return out;
      },
      enumerable: false,
      configurable: true,
    });
    tex.userData = ud;
    if (typeof baseTexClone === 'function') {
      tex.clone = function cloneWithPbr() {
        const cloned = baseTexClone.call(this);
        attachPbrUserData(cloned, this.userData || ud);
        registerTextureClone(this, cloned);
        return cloned;
      };
    }
    return tex;
  }

  /**
   * Upgrade a texture and all live clones to a loaded full-resolution WebP asset cleanly
   * under WebGL2 immutable texture storage (`texStorage2D`):
   * 1. Dispose every linked texture handle while it still references the old fallback Source
   *    so Three.js releases the old immutable GPU allocation (`__webglTexture` / `__webglInit`).
   * 2. Bind ONE shared fresh `new THREE.Source(finalImg)` at native WebP dimensions (or
   *    precision-cropped canvas when `cropRect` is supplied) and bump `needsUpdate = true`.
   * Result: zero `GL_INVALID_VALUE` / `GL_INVALID_OPERATION` errors, zero 1/4-quadrant
   * partial `texSubImage2D` artifacts, and 100% full-resolution art/PBR/foliage/backdrops.
   */
  function applyLoadedImageToTex(tex, img, url, applyOpts = {}) {
    if (!tex || !img || disposed) return false;
    const rawW = img.naturalWidth || img.width || 0;
    const rawH = img.naturalHeight || img.height || 0;
    if (rawW <= 0 || rawH <= 0) {
      return false;
    }

    let finalImg = applyOpts && applyOpts.cropRect
      ? buildCroppedImageCanvas(
          img,
          applyOpts.cropRect,
          applyOpts.fillBg,
          applyOpts.targetW,
          applyOpts.targetH
        )
      : img;
    if (applyOpts && typeof applyOpts.postProcess === 'function') {
      try {
        const processed = applyOpts.postProcess(finalImg, url, applyOpts.companionImg || null);
        if (processed) finalImg = processed;
      } catch (_) {}
    }
    const finalW = finalImg.naturalWidth || finalImg.width || rawW;
    const finalH = finalImg.naturalHeight || finalImg.height || rawH;

    const targets = collectLinkedTextures(tex);
    // Phase 1: release old immutable WebGL2 texStorage2D GPU allocations cleanly
    for (const t of targets) {
      try {
        if (typeof t.dispose === 'function') t.dispose();
      } catch (_) {}
    }

    // Phase 2: bind one shared fresh full-resolution Source across root + all live clones
    const newSource = typeof THREE.Source === 'function' ? new THREE.Source(finalImg) : null;
    for (const t of targets) {
      if (newSource) {
        t.source = newSource;
      } else {
        t.image = finalImg;
      }
      if (Array.isArray(t.mipmaps) && t.mipmaps.length > 0) {
        t.mipmaps = [];
      }
      if (!t.userData || typeof t.userData !== 'object') t.userData = {};
      t.userData.loaded = true;
      t.userData.isFallback = false;
      t.userData.naturalWidth = finalW;
      t.userData.naturalHeight = finalH;
      t.needsUpdate = true;
    }

    try {
      if (typeof libOpts.onTextureUpdated === 'function') {
        libOpts.onTextureUpdated(tex, url);
      }
    } catch (_) {}
    return true;
  }

  function fetchExternalImage(url) {
    if (loadedExternalImages[url]) return Promise.resolve(loadedExternalImages[url]);
    if (failedExternalUrls.has(url)) return Promise.resolve(null);
    if (externalImagePromises[url]) return externalImagePromises[url];

    const imgPromise = new Promise((resolve) => {
      let settled = false;
      const done = (img) => {
        if (settled) return;
        settled = true;
        if (img) {
          loadedExternalImages[url] = img;
        } else {
          failedExternalUrls.add(url);
        }
        resolve(img);
      };
      try {
        const img = new Image();
        img.decoding = 'async';
        if (/^https?:\/\//i.test(url)) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => {
          const finish = () => {
            if ((img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
              done(img);
            } else {
              done(null);
            }
          };
          if (typeof img.decode === 'function') {
            img.decode().catch(() => {}).then(finish);
          } else {
            finish();
          }
        };
        img.onerror = () => {
          done(null);
        };
        img.src = url;
      } catch (_) {
        done(null);
      }
    });

    externalImagePromises[url] = imgPromise;
    return imgPromise;
  }

  /**
   * Seamlessly upgrade a procedural fallback texture in-place from a whitelisted `.webp` asset.
   * Strictly refuses any non-whitelisted URL (zero 404 blind probes) and safely skips external
   * loads under `file://` to prevent WebGL SecurityError texture tainting.
   */
  function upgradeTexFromWebP(
    tex,
    url,
    {
      srgb,
      repeat,
      linearFilter = false,
      anisotropy = defaultAniso,
      allowBackdrop = false,
      cropRect = null,
      fillBg = null,
      targetW = 0,
      targetH = 0,
      postProcess = null,
      companionUrl = null,
    } = {}
  ) {
    if (!tex || typeof url !== 'string' || url.length === 0) return tex;
    if (!allowBackdrop && !ALLOWED_EXTERNAL_WEBP_URLS.has(url)) return tex;

    const validCompanionUrl =
      typeof companionUrl === 'string' &&
      companionUrl.length > 0 &&
      ALLOWED_EXTERNAL_WEBP_URLS.has(companionUrl)
        ? companionUrl
        : null;

    if (typeof repeat === 'boolean') {
      tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      if (!repeat) {
        if (tex.repeat && typeof tex.repeat.set === 'function') tex.repeat.set(1, 1);
        if (tex.offset && typeof tex.offset.set === 'function') tex.offset.set(0, 0);
      }
    }
    if (typeof srgb === 'boolean') {
      if (srgb && 'SRGBColorSpace' in THREE) {
        tex.colorSpace = THREE.SRGBColorSpace;
      } else if (!srgb && 'NoColorSpace' in THREE) {
        tex.colorSpace = THREE.NoColorSpace;
      }
    }
    if (linearFilter) {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
    } else {
      tex.generateMipmaps = true;
    }
    tex.anisotropy = Math.min(8, Math.max(4, Number(anisotropy) || defaultAniso));

    if (!tex.userData || typeof tex.userData !== 'object') tex.userData = {};
    tex.userData.url = url;
    if (typeof tex.userData.loaded !== 'boolean') tex.userData.loaded = false;
    if (typeof tex.userData.isFallback !== 'boolean') tex.userData.isFallback = true;

    const buildApplyOpts = (companionImg) =>
      cropRect || typeof postProcess === 'function'
        ? { cropRect, fillBg, targetW, targetH, postProcess, companionImg: companionImg || null }
        : null;

    if (!canLoadExternalWebP()) return tex;

    if (
      loadedExternalImages[url] &&
      (!validCompanionUrl || loadedExternalImages[validCompanionUrl] || failedExternalUrls.has(validCompanionUrl))
    ) {
      const compImg = validCompanionUrl ? (loadedExternalImages[validCompanionUrl] || null) : null;
      applyLoadedImageToTex(tex, loadedExternalImages[url], url, buildApplyOpts(compImg));
      return tex;
    }
    if (failedExternalUrls.has(url)) {
      tex.userData.loaded = false;
      tex.userData.isFallback = true;
      return tex;
    }

    let resolvePending;
    const loadPromise = new Promise((resolve) => {
      resolvePending = resolve;
    });
    pendingLoads.add(loadPromise);
    loadPromise.finally(() => {
      pendingLoads.delete(loadPromise);
    });

    const mainPromise = fetchExternalImage(url);
    const companionPromise = validCompanionUrl ? fetchExternalImage(validCompanionUrl) : Promise.resolve(null);

    Promise.all([mainPromise, companionPromise])
      .then(([img, companionImg]) => {
        let applied = false;
        try {
          if (!disposed && img) {
            applied = Boolean(applyLoadedImageToTex(tex, img, url, buildApplyOpts(companionImg)));
          }
          if (!applied && tex.userData && typeof tex.userData === 'object' && !tex.userData.loaded) {
            tex.userData.isFallback = true;
            tex.userData.loaded = false;
          }
        } catch (_) {
          applied = false;
          if (tex.userData && typeof tex.userData === 'object' && !tex.userData.loaded) {
            tex.userData.isFallback = true;
            tex.userData.loaded = false;
          }
        } finally {
          resolvePending(applied);
        }
      })
      .catch(() => {
        try {
          if (tex.userData && typeof tex.userData === 'object' && !tex.userData.loaded) {
            tex.userData.isFallback = true;
            tex.userData.loaded = false;
          }
        } finally {
          resolvePending(false);
        }
      });

    return tex;
  }

  // Shared UV-space multi-scale Silver Birch horizontal lenticel evaluator
  // (resolution-independent & pixel-aligned across procedural birch and birch_bark.{webp,_n,_r})
  function createBirchLenticelEvaluator() {
    const bucketCount = 128;
    const buckets = new Array(bucketCount);
    for (let b = 0; b < bucketCount; b++) buckets[b] = [];

    const rng = mulberry32(67511);
    const tiers = [
      // Tier 1: Macro bold horizontal charcoal-black lenticel bands (unmistakable at 1080p mid-ground)
      { count: 36, minU: 0.082, spanU: 0.090, minV: 0.0054, spanV: 0.0042, minStr: 0.92, spanStr: 0.08 },
      // Tier 2: Classic medium rhythmic horizontal lenticel streaks
      { count: 112, minU: 0.036, spanU: 0.046, minV: 0.0028, spanV: 0.0027, minStr: 0.80, spanStr: 0.20 },
      // Tier 3: Fine hairline close-up lenticel striations
      { count: 130, minU: 0.015, spanU: 0.022, minV: 0.0015, spanV: 0.0014, minStr: 0.66, spanStr: 0.26 },
    ];

    for (let t = 0; t < tiers.length; t++) {
      const spec = tiers[t];
      for (let i = 0; i < spec.count; i++) {
        const cu = rng();
        const cv = rng();
        const halfU = spec.minU + rng() * spec.spanU;
        const halfV = spec.minV + rng() * spec.spanV;
        const bend = (rng() - 0.5) * 0.0046;
        const strength = spec.minStr + rng() * spec.spanStr;
        const phase = rng() * Math.PI * 2;
        const item = { cu, cv, halfU, halfV, bend, strength, phase };
        const reachV = halfV * 2.5 + Math.abs(bend) + 0.009;
        const bMin = Math.floor((cv - reachV) * bucketCount);
        const bMax = Math.floor((cv + reachV) * bucketCount);
        for (let bi = bMin; bi <= bMax; bi++) {
          const wb = ((bi % bucketCount) + bucketCount) % bucketCount;
          buckets[wb].push(item);
        }
      }
    }

    const out = { core: 0, collar: 0, lip: 0 };

    return function evalBirchLenticels(u, v) {
      const bIdx = Math.floor(fract(v) * bucketCount) & 127;
      const list = buckets[bIdx];
      const len = list.length;
      let lentCore = 0;
      let lentCollar = 0;
      let lentLip = 0;

      for (let i = 0; i < len; i++) {
        const lt = list[i];
        let du = u - lt.cu;
        if (du > 0.5) du -= 1.0;
        else if (du < -0.5) du += 1.0;
        const au = du < 0 ? -du : du;
        if (au > lt.halfU + 0.005) continue;

        let dv0 = v - lt.cv;
        if (dv0 > 0.5) dv0 -= 1.0;
        else if (dv0 < -0.5) dv0 += 1.0;
        if ((dv0 < 0 ? -dv0 : dv0) > lt.halfV * 2.5 + 0.012) continue;

        const nu = au / lt.halfU;
        const taper = nu < 1.0 ? Math.sqrt(Math.max(0, 1.0 - nu * nu)) : 0;
        const waveV = Math.sin(du * 44.0 + lt.phase) * 0.0012 + (du / lt.halfU) * lt.bend;
        let dv = dv0 - waveV;
        if (dv > 0.5) dv -= 1.0;
        else if (dv < -0.5) dv += 1.0;
        const av = dv < 0 ? -dv : dv;

        const effV = Math.max(0.0010, lt.halfV * (0.32 + 0.68 * taper));
        if (av < effV * 2.5 + 0.002) {
          const core = (1.0 - smoothstep(effV * 0.52, effV * 1.18, av)) * smoothstep(1.03, 0.80, nu) * lt.strength;
          const collar = (1.0 - smoothstep(effV * 0.95, effV * 2.15, av)) * smoothstep(1.07, 0.72, nu) * lt.strength;
          const lip = smoothstep(effV * 0.90, effV * 1.50, av) * (1.0 - smoothstep(effV * 1.50, effV * 2.55, av)) * taper * lt.strength;
          if (core > lentCore) lentCore = core;
          if (collar > lentCollar) lentCollar = collar;
          if (lip > lentLip) lentLip = lip;
        }
      }

      out.core = lentCore;
      out.collar = lentCollar;
      out.lip = lentLip;
      return out;
    };
  }

  // Shared 1:1 evaluator aligned to ashlar_limestone.webp's 6-course x 2-block running-bond grid
  function createAshlarWebpGridEvaluator() {
    const rows = 6;
    const cols = 2;
    const count = rows * cols;
    const lumMul = new Float32Array(count);
    const tintR = new Float32Array(count);
    const tintG = new Float32Array(count);
    const tintB = new Float32Array(count);
    const roughShift = new Float32Array(count);
    const tiltX = new Float32Array(count);
    const tiltY = new Float32Array(count);
    const chipBias = new Float32Array(count);

    // Deterministic per-block +/-9% ~ +/-12.5% warm-ivory / cool silver-blue / porcelain-grey offsets
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = r * cols + c;
        const h1 = hash2i(c * 11 + 3, r * 17 + 7, 53101);
        const h2 = hash2i(c * 19 + 5, r * 23 + 11, 53203);
        const h3 = hash2i(c * 29 + 13, r * 31 + 17, 53309);
        const h4 = hash2i(c * 37 + 19, r * 41 + 23, 53407);
        const sign = ((r + c) & 1) === 0 ? 1 : -1;
        lumMul[id] = 1.0 + sign * (0.062 + h1 * 0.056);
        const temp = (h2 - 0.5) * 2.0; // -1 = cool silver-blue, +1 = warm pale ivory
        tintR[id] = temp * 8.5 + (h3 > 0.65 ? 4.5 : -2.0);
        tintG[id] = temp * 2.2 + (h3 > 0.65 ? 3.0 : 0.0);
        tintB[id] = -temp * 10.5 + (h3 <= 0.65 ? 7.5 : 0.5);
        roughShift[id] = (h3 - 0.5) * 0.075;
        tiltX[id] = (h4 - 0.5) * 0.14;
        tiltY[id] = (hash2i(id, 47, 53507) - 0.5) * 0.14;
        chipBias[id] = 0.70 + hash2i(id, 61, 53609) * 0.65;
      }
    }

    const chipNoise = createPeriodicNoiseGrid(64, 64, 53717).sample;
    const spallNoise = createPeriodicNoiseGrid(32, 32, 53813).sample;
    const out = {
      id: 0,
      slabMask: 1,
      creviceAO: 1,
      cornerWear: 0,
      topLeftRim: 0,
      botRightRim: 0,
      bevelNx: 0,
      bevelNy: 0,
      lumMul: 1,
      tintR: 0,
      tintG: 0,
      tintB: 0,
      roughShift: 0,
      tiltX: 0,
      tiltY: 0,
    };

    return function evalAshlarWebp(u, v) {
      const vScaled = fract(v) * rows;
      const row = Math.floor(vScaled) % rows;
      const lv = vScaled - Math.floor(vScaled);
      const offU = (row & 1) ? 0.247 : 0.0;
      const uScaled = fract(u - offU) * cols;
      const col = Math.floor(uScaled) % cols;
      const lu = uScaled - Math.floor(uScaled);
      const id = row * cols + col;

      const distTop = lv / rows;
      const distBot = (1.0 - lv) / rows;
      const distLeft = lu / cols;
      const distRight = (1.0 - lu) / cols;
      const distX = distLeft < distRight ? distLeft : distRight;
      const distY = distTop < distBot ? distTop : distBot;

      const cornerR = 0.0085;
      const cx = cornerR - distX;
      const cy = cornerR - distY;
      const edgeDist =
        cx > 0 && cy > 0
          ? cornerR - Math.sqrt(cx * cx + cy * cy)
          : (distX < distY ? distX : distY);

      const cornerProx =
        (1.0 - smoothstep(0.0, 0.022, distX)) *
        (1.0 - smoothstep(0.0, 0.022, distY));
      const spall = spallNoise(u, v);
      const chip = (chipNoise(u, v) - 0.5) * 0.0022 + cornerProx * smoothstep(0.46, 0.86, spall) * 0.0042 * chipBias[id];

      const groutHalf = 0.0030 + chip;
      const bevelW = 0.0095;
      const slabMask = smoothstep(groutHalf, groutHalf + bevelW, edgeDist);
      const creviceAO = smoothstep(groutHalf * 0.45, groutHalf + bevelW * 2.5, edgeDist);

      const topLeftRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.25, Math.min(distTop, distLeft))) * slabMask;
      const botRightRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.25, Math.min(distBot, distRight))) * slabMask;

      // Analytical outward bevel normal slopes along the 6x2 mortar edges
      const bevelBandX = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.35, distX)) * smoothstep(groutHalf * 0.3, groutHalf + bevelW * 0.35, distX);
      const bevelBandY = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.35, distY)) * smoothstep(groutHalf * 0.3, groutHalf + bevelW * 0.35, distY);
      const bevelNx = bevelBandX * (distLeft < distRight ? -0.44 : 0.44);
      const bevelNy = bevelBandY * (distTop < distBot ? 0.44 : -0.44);

      out.id = id;
      out.slabMask = slabMask;
      out.creviceAO = creviceAO;
      out.cornerWear = cornerProx * smoothstep(0.42, 0.85, spall) * slabMask;
      out.topLeftRim = topLeftRim;
      out.botRightRim = botRightRim;
      out.bevelNx = bevelNx;
      out.bevelNy = bevelNy;
      out.lumMul = lumMul[id];
      out.tintR = tintR[id];
      out.tintG = tintG[id];
      out.tintB = tintB[id];
      out.roughShift = roughShift[id];
      out.tiltX = tiltX[id];
      out.tiltY = tiltY[id];
      return out;
    };
  }

  // Shared pixel-aligned Silver Birch knot-eye & coarse lower-trunk fissure evaluator
  // (used identically by procedural birch bark and birch_bark.{webp,_n,_r} calibration)
  const BIRCH_KNOT_SPECS = [
    { u: 0.21, v: 0.28, rx: 0.068, ry: 0.042, arch: 0.022 },
    { u: 0.72, v: 0.44, rx: 0.082, ry: 0.048, arch: 0.026 },
    { u: 0.44, v: 0.74, rx: 0.092, ry: 0.056, arch: 0.028 },
    { u: 0.88, v: 0.82, rx: 0.074, ry: 0.046, arch: 0.024 },
  ];

  function createBirchScarEvaluator() {
    const crackFBM = createPeriodicFBM(16, 8, 3, 0.56, 67811, true);
    const roughFBM = createPeriodicFBM(8, 8, 3, 0.54, 67927);
    const basalFBM = createPeriodicFBM(12, 4, 3, 0.55, 68053);
    const out = { darkPatch: 0, knotHalo: 0, roughCrack: 0, crackN: 0 };

    return function evalBirchScar(u, v) {
      // Fast bounding-box reject skips ~75% of bark pixels with zero FBM work
      const inLower = v > 0.655 && v < 0.998;
      let nearKnot = false;
      for (let i = 0; i < BIRCH_KNOT_SPECS.length; i++) {
        const k = BIRCH_KNOT_SPECS[i];
        let dy = v - k.v;
        if (dy > 0.5) dy -= 1.0;
        else if (dy < -0.5) dy += 1.0;
        if (Math.abs(dy) > k.ry * 2.1 + k.arch) continue;
        let dx = u - k.u;
        if (dx > 0.5) dx -= 1.0;
        else if (dx < -0.5) dx += 1.0;
        if (Math.abs(dx) <= k.rx * 1.95) {
          nearKnot = true;
          break;
        }
      }
      if (!inLower && !nearKnot) {
        out.darkPatch = 0;
        out.knotHalo = 0;
        out.roughCrack = 0;
        out.crackN = 0;
        return out;
      }

      const crackN = crackFBM(u, v);
      const roughN = nearKnot ? roughFBM(u, v) : 0.5;
      const basalN = inLower ? basalFBM(u, v) : 0;

      // Sculpted birch branch-scar knots (dark eye/chevron core + cracked collar)
      let knotCore = 0;
      let knotHalo = 0;
      if (nearKnot) {
        for (let i = 0; i < BIRCH_KNOT_SPECS.length; i++) {
          const k = BIRCH_KNOT_SPECS[i];
          let dy = v - k.v;
          if (dy > 0.5) dy -= 1.0;
          else if (dy < -0.5) dy += 1.0;
          if (Math.abs(dy) > k.ry * 2.1 + k.arch) continue;
          let dx = u - k.u;
          if (dx > 0.5) dx -= 1.0;
          else if (dx < -0.5) dx += 1.0;
          if (Math.abs(dx) > k.rx * 1.95) continue;

          // Characteristic downward-drooping chevron arch of real birch branch knots
          const nx = dx / k.rx;
          const archY = dy - Math.abs(nx) * k.arch;
          const ny = archY / k.ry;
          const dist = Math.sqrt(nx * nx + ny * ny) + (roughN - 0.5) * 0.34;
          const core = 1.0 - smoothstep(0.32, 0.92, dist);
          const halo = (1.0 - smoothstep(0.75, 1.48, dist)) * (1.0 - core * 0.65);
          if (core > knotCore) knotCore = core;
          if (halo > knotHalo) knotHalo = halo;
        }
      }

      // Coarse dark-charcoal lower-trunk fissured bark patches (tapers cleanly to 0 at v=0/1 wrap)
      let basalFissure = 0;
      if (inLower) {
        const lowerBand = smoothstep(0.66, 0.86, v) * (1.0 - smoothstep(0.955, 0.998, v));
        basalFissure = lowerBand * smoothstep(0.42, 0.74, basalN * 0.62 + crackN * 0.52);
      }

      const darkPatch = clamp01(knotCore * 0.96 + basalFissure * 0.88);
      out.darkPatch = darkPatch;
      out.knotHalo = knotHalo;
      out.roughCrack = clamp01(crackN * darkPatch);
      out.crackN = crackN;
      return out;
    };
  }

  function processImagePixels(img, cacheKey, maxDim, pixelFn) {
    if (!img || !has2DCanvasSupport()) return img;
    if (cacheKey && processedImageCache[cacheKey]) return processedImageCache[cacheKey];
    const srcW = img.naturalWidth || img.width || 0;
    const srcH = img.naturalHeight || img.height || 0;
    if (srcW <= 0 || srcH <= 0) return img;
    const cap = Math.max(64, Number(maxDim) || 1024);
    const w = Math.min(srcW, cap);
    const h = Math.min(srcH, cap);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return img;
    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    pixelFn(imgData.data, w, h);
    ctx.putImageData(imgData, 0, 0);
    if (cacheKey) processedImageCache[cacheKey] = c;
    return c;
  }

  function enhanceNormalImage(img, cacheKey, xyGain = 1.25) {
    return processImagePixels(img, cacheKey, 512, (data, w, h) => {
      const total = w * h * 4;
      for (let p = 0; p < total; p += 4) {
        let nx = (data[p] / 127.5 - 1.0) * xyGain;
        let ny = (data[p + 1] / 127.5 - 1.0) * xyGain;
        let nz = Math.max(0.18, data[p + 2] / 127.5 - 1.0);
        const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;
        data[p] = clamp((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
        data[p + 1] = clamp((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
        data[p + 2] = clamp((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      }
    });
  }

  function calibrateCobbleDiffuseImage(img, _url, roughImg = null) {
    const cacheKey = roughImg ? 'cal_wet_cobble_map_paired_v2' : 'cal_wet_cobble_map_v2';
    return processImagePixels(img, cacheKey, 1024, (data, w, h) => {
      const invW = 1 / w;
      const invH = 1 / h;
      const macroVar = createPeriodicFBM(6, 6, 3, 0.54, 19301);
      const microGrain = createPeriodicNoiseGrid(128, 128, 19333).sample;

      // Sample paired wet_cobble_r.webp into a matching pixel buffer for exact mortar crevice AO masking
      let roughData = null;
      if (roughImg && has2DCanvasSupport()) {
        try {
          const rc = makeCanvas(w, h);
          const rctx = rc.getContext('2d', { willReadFrequently: true });
          if (rctx) {
            rctx.drawImage(roughImg, 0, 0, w, h);
            roughData = rctx.getImageData(0, 0, w, h).data;
          }
        } catch (_) {
          roughData = null;
        }
      }

      // Staggered 12x7 per-cobble color/luminance diversity table aligned with wet_cobble.webp's 12 courses
      const cRows = 12;
      const cCols = 7;
      const cellCount = cRows * cCols;
      const cellLum = new Float32Array(cellCount);
      const cellTR = new Float32Array(cellCount);
      const cellTG = new Float32Array(cellCount);
      const cellTB = new Float32Array(cellCount);
      for (let cr = 0; cr < cRows; cr++) {
        for (let cc = 0; cc < cCols; cc++) {
          const cid = cr * cCols + cc;
          const h1 = hash2i(cc * 11 + 3, cr * 13 + 7, 19501);
          const h2 = hash2i(cc * 19 + 5, cr * 23 + 11, 19577);
          const h3 = hash2i(cc * 29 + 7, cr * 31 + 17, 19661);
          const sign = ((cr * 3 + cc * 5 + (h1 >= 0.5 ? 1 : 0)) & 1) ? 1 : -1;
          cellLum[cid] = 1.0 + sign * (0.048 + h3 * 0.068);
          const temp = (h2 - 0.5) * 18.0; // warm pale-ivory vs cool porcelain blue-grey
          cellTR[cid] = temp * 0.85;
          cellTG[cid] = temp * 0.20;
          cellTB[cid] = -temp * 0.88;
        }
      }

      for (let y = 0; y < h; y++) {
        const v = y * invH;
        const row = y * w;
        const cr = Math.floor(v * cRows) % cRows;
        const rowOff = (cr & 1) * 0.5;
        for (let x = 0; x < w; x++) {
          const u = x * invW;
          const p = (row + x) << 2;
          let r = data[p];
          let g = data[p + 1];
          let b = data[p + 2];
          const lum = r * 0.299 + g * 0.587 + b * 0.114;

          // Exact mortar mask from paired roughness map (fallback: luminance crevice heuristic)
          const mortarT = roughData
            ? smoothstep(0.50, 0.74, roughData[p] / 255)
            : (1.0 - smoothstep(82, 128, lum));

          // Neutralize muddy ochre cast toward luminous snow-porcelain fantasy limestone greys
          const warmExcess = Math.max(0, (r - b) / 255);
          const desat = clamp(0.36 + warmExcess * 0.44, 0.34, 0.62);
          r = lerp(r, lum, desat);
          g = lerp(g, lum, desat);
          b = lerp(b, lum + 7.5, desat);

          // Per-stone +/-9% ~ +/-12% micro-tone & warm/cool/ivory shift + fine mineral grain
          const cc = Math.floor(fract(u + rowOff / cCols) * cCols) % cCols;
          const cid = cr * cCols + cc;
          const mTone = 0.96 + macroVar(u, v) * 0.08;
          const speck = (microGrain(u, v) - 0.5) * 14.0 + (hash2i(x, y, 19709) - 0.5) * 6.0;

          // Bright snow-porcelain stone face (~185..225 lum, crisp & never dirty/black)
          const stoneMul = cellLum[cid] * mTone;
          const sr = clamp((r * 1.12 + 30.0) * stoneMul + cellTR[cid] + speck, 152, 240);
          const sg = clamp((g * 1.13 + 32.0) * stoneMul + cellTG[cid] + speck, 155, 241);
          const sb = clamp((b * 1.16 + 36.0) * stoneMul + cellTB[cid] + speck * 1.04, 160, 244);

          // Deep cool-slate recessed mortar crevice AO (~32%-36% darker than stone face)
          const edgeShadow = 1.0 - smoothstep(0.18, 0.52, mortarT) * 0.12;
          const mr = clamp(r * 0.78 + 46.0 + speck * 0.65, 102, 148);
          const mg = clamp(g * 0.80 + 49.0 + speck * 0.65, 106, 152);
          const mb = clamp(b * 0.85 + 56.0 + speck * 0.68, 114, 162);

          data[p] = clamp(lerp(sr * edgeShadow, mr, mortarT), 0, 255) | 0;
          data[p + 1] = clamp(lerp(sg * edgeShadow, mg, mortarT), 0, 255) | 0;
          data[p + 2] = clamp(lerp(sb * edgeShadow, mb, mortarT), 0, 255) | 0;
        }
      }
    });
  }

  function calibrateCobbleNormalImage(img) {
    return processImagePixels(img, 'cal_wet_cobble_normal_v2', 512, (data, w, h) => {
      const invW = 1 / w;
      const invH = 1 / h;
      const microN = createPeriodicNoiseGrid(128, 128, 19813).sample;
      const eps = 1 / 512;
      for (let y = 0; y < h; y++) {
        const v = y * invH;
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const u = x * invW;
          const p = (row + x) << 2;
          const mC = microN(u, v);
          const dmx = (microN(fract(u + eps), v) - mC) * 0.36;
          const dmy = (microN(u, fract(v + eps)) - mC) * 0.36;
          let nx = (data[p] / 127.5 - 1.0) * 1.50 - dmx;
          let ny = (data[p + 1] / 127.5 - 1.0) * 1.50 + dmy;
          let nz = Math.max(0.18, data[p + 2] / 127.5 - 1.0);
          const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
          nx *= invLen;
          ny *= invLen;
          nz *= invLen;
          data[p] = clamp((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
          data[p + 1] = clamp((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
          data[p + 2] = clamp((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
        }
      }
    });
  }

  function calibrateCobbleRoughnessImage(img) {
    return processImagePixels(img, 'cal_wet_cobble_rough_v2', 512, (data, w, h) => {
      const invW = 1 / w;
      const invH = 1 / h;
      const gritFBM = createPeriodicFBM(24, 24, 3, 0.55, 19417);
      const fineSpeck = createPeriodicNoiseGrid(128, 128, 19439).sample;
      for (let y = 0; y < h; y++) {
        const v = y * invH;
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const u = x * invW;
          const p = (row + x) << 2;
          const vin = data[p] / 255;
          const grit =
            (gritFBM(u, v) - 0.5) * 0.068 +
            (fineSpeck(u, v) - 0.5) * 0.056 +
            (hash2i(x, y, 19457) - 0.5) * 0.036;

          // Remap wet glossy WebP cobble roughness to dry matte granular limestone (zero plastic sheen!):
          //   dry cobble face: 0.78..0.92 | recessed mortar grooves: 0.95 (0.938..0.968)
          let rout;
          if (vin < 0.62) {
            const t = clamp01((vin - 0.24) / 0.38);
            rout = clamp(lerp(0.805, 0.905, t) + grit, 0.78, 0.92);
          } else {
            const t = clamp01((vin - 0.62) / 0.32);
            rout = clamp(lerp(0.938, 0.965, t) + grit * 0.25, 0.938, 0.968);
          }
          const rb = (clamp(rout, 0.78, 0.968) * 255 + 0.5) | 0;
          data[p] = rb;
          data[p + 1] = rb;
          data[p + 2] = rb;
        }
      }
    });
  }

  function calibrateAshlarDiffuseImage(img) {
    return processImagePixels(img, 'cal_ashlar_map_v2', 1024, (data, w, h) => {
      const invW = 1 / w;
      const invH = 1 / h;
      const evalGrid = createAshlarWebpGridEvaluator();
      const weatherFBM = createPeriodicFBM(6, 6, 3, 0.54, 52901);
      const grainFBM = createPeriodicFBM(24, 24, 2, 0.54, 52937);
      const fineSpeck = createPeriodicNoiseGrid(128, 128, 52951).sample;
      for (let y = 0; y < h; y++) {
        const v = y * invH;
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const u = x * invW;
          const p = (row + x) << 2;
          const g = evalGrid(u, v);

          // Gently cool overly warm pale-cream WebP toward bright snow-porcelain limestone
          const r0 = data[p];
          const g0 = data[p + 1];
          const b0 = data[p + 2];
          const lum0 = r0 * 0.299 + g0 * 0.587 + b0 * 0.114;
          let r = lerp(r0, lum0 - 2.0, 0.34);
          let gr = lerp(g0, lum0 + 1.0, 0.34);
          let b = lerp(b0, lum0 + 7.5, 0.34);

          const mod = 0.96 + weatherFBM(u, v) * 0.08;
          const grit =
            (grainFBM(u, v) - 0.5) * 14.0 +
            (fineSpeck(u, v) - 0.5) * 12.0 +
            (hash2i(x, y, 52981) - 0.5) * 5.0;

          // Per-block +/-9% ~ +/-12.5% warm-ivory / cool-blue-grey / porcelain diversity + edge wear
          const mul = g.lumMul * mod;
          const edgeCatch = g.topLeftRim * 11.0 - g.botRightRim * 10.5 - g.cornerWear * 15.0;
          const aoShade = 0.84 + g.creviceAO * 0.16;
          let sr = (r * mul + g.tintR + grit + edgeCatch) * aoShade;
          let sg = (gr * mul + g.tintG + grit + edgeCatch) * aoShade;
          let sb = (b * mul + g.tintB + grit + edgeCatch * 1.04) * aoShade;

          // Crisp recessed mortar seam AO (32%-36% darker than bright porcelain stone face)
          const mortarR = 136 + grit * 0.65;
          const mortarG = 141 + grit * 0.65;
          const mortarB = 152 + grit * 0.68;

          // Also catch any native image micro-seam darkness
          const nativeSeam = lum0 < 204 ? lerp(0.84, 1.0, smoothstep(168, 204, lum0)) : 1.0;

          data[p] = clamp(lerp(mortarR, sr * nativeSeam, g.slabMask), 0, 245) | 0;
          data[p + 1] = clamp(lerp(mortarG, sg * nativeSeam, g.slabMask), 0, 246) | 0;
          data[p + 2] = clamp(lerp(mortarB, sb * nativeSeam, g.slabMask), 0, 249) | 0;
        }
      }
    });
  }

  function calibrateAshlarNormalImage(img) {
    return processImagePixels(img, 'cal_ashlar_normal_v2', 512, (data, w, h) => {
      const invW = 1 / w;
      const invH = 1 / h;
      const evalGrid = createAshlarWebpGridEvaluator();
      const microN = createPeriodicNoiseGrid(128, 128, 53017).sample;
      const eps = 1 / 512;
      for (let y = 0; y < h; y++) {
        const v = y * invH;
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const u = x * invW;
          const p = (row + x) << 2;
          const g = evalGrid(u, v);
          const mC = microN(u, v);
          const dmx = (microN(fract(u + eps), v) - mC) * 0.34;
          const dmy = (microN(u, fract(v + eps)) - mC) * 0.34;
          let nx = (data[p] / 127.5 - 1.0) * 1.45 + g.bevelNx + g.tiltX * 0.35 - dmx;
          let ny = (data[p + 1] / 127.5 - 1.0) * 1.45 + g.bevelNy + g.tiltY * 0.35 + dmy;
          let nz = Math.max(0.18, data[p + 2] / 127.5 - 1.0);
          const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
          nx *= invLen;
          ny *= invLen;
          nz *= invLen;
          data[p] = clamp((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
          data[p + 1] = clamp((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
          data[p + 2] = clamp((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
        }
      }
    });
  }

  function calibrateAshlarRoughnessImage(img) {
    return processImagePixels(img, 'cal_ashlar_rough_v2', 512, (data, w, h) => {
      const invW = 1 / w;
      const invH = 1 / h;
      const evalGrid = createAshlarWebpGridEvaluator();
      const grainFBM = createPeriodicFBM(24, 24, 3, 0.55, 52963);
      const fineSpeck = createPeriodicNoiseGrid(128, 128, 52979).sample;
      for (let y = 0; y < h; y++) {
        const v = y * invH;
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const u = x * invW;
          const p = (row + x) << 2;
          const g = evalGrid(u, v);
          const vin = data[p] / 255;
          const grain =
            (grainFBM(u, v) - 0.5) * 0.068 +
            (fineSpeck(u, v) - 0.5) * 0.056 +
            (hash2i(x, y, 52999) - 0.5) * 0.036;
          // High-frequency dry matte limestone roughness (0.78..0.92 on stone face, 0.95 in recessed seams)
          let stoneRough =
            0.848 +
            (vin - 0.62) * 0.72 +
            g.roughShift +
            grain +
            g.cornerWear * 0.055 +
            (1.0 - g.creviceAO) * 0.048;
          stoneRough = clamp(stoneRough, 0.78, 0.92);
          const seamRough = clamp(0.95 + (fineSpeck(u, v) - 0.5) * 0.024, 0.938, 0.968);
          const rout = lerp(seamRough, stoneRough, g.slabMask);
          const rb = (clamp(rout, 0.78, 0.968) * 255 + 0.5) | 0;
          data[p] = rb;
          data[p + 1] = rb;
          data[p + 2] = rb;
        }
      }
    });
  }

  function calibrateBirchDiffuseImage(img) {
    return processImagePixels(img, 'cal_birch_bark_map_v2', 1024, (data, w, h) => {
      const invW = 1 / w;
      const invH = 1 / h;
      const evalScar = createBirchScarEvaluator();
      const evalLenticels = createBirchLenticelEvaluator();
      const peelFBM = createPeriodicFBM(3, 18, 3, 0.52, 67217);
      const microN = createPeriodicNoiseGrid(64, 64, 67489).sample;

      for (let y = 0; y < h; y++) {
        const v = y * invH;
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const u = x * invW;
          const p = (row + x) << 2;
          let r = data[p];
          let g = data[p + 1];
          let b = data[p + 2];
          const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
          const peel = peelFBM(u, v);
          const micro = microN(u, v);
          const peelEdge = smoothstep(0.58, 0.66, peel) * (1.0 - smoothstep(0.66, 0.74, peel));
          const peelShadow = smoothstep(0.49, 0.58, peel) * (1.0 - smoothstep(0.58, 0.65, peel));

          if (lum > 0.62) {
            // Bright cool silver-white periderm calibration: #E6EAEF (230,234,239) ~ #F1F4F7 (241,244,247)
            const hiT = clamp01((lum - 0.62) / 0.36);
            const targetR = lerp(228, 241, hiT);
            const targetG = lerp(232, 244, hiT);
            const targetB = lerp(237, 247, hiT);
            const coolMix = 0.78;
            r = lerp(r, targetR, coolMix) + peelEdge * 5 - peelShadow * 30;
            g = lerp(g, targetG, coolMix) + peelEdge * 5 - peelShadow * 28;
            b = lerp(b, targetB, coolMix) + peelEdge * 4 - peelShadow * 25;
          } else {
            // Sharpen native WebP horizontal lenticels toward deep charcoal-black (#20252C)
            const darkT = 1.0 - smoothstep(0.24, 0.62, lum);
            r = lerp(r * 0.86, 32, darkT * 0.88);
            g = lerp(g * 0.88, 37, darkT * 0.88);
            b = lerp(b * 0.92, 44, darkT * 0.88);
          }

          // Composite pixel-aligned multi-scale horizontal charcoal-black lenticels (#20252C)
          // for instant silver-birch recognition at 1080p mid-ground distance
          const lt = evalLenticels(u, v);
          if (lt.collar > 0.01) {
            r = lerp(r, 134, lt.collar * 0.52);
            g = lerp(g, 140, lt.collar * 0.52);
            b = lerp(b, 148, lt.collar * 0.50);
          }
          if (lt.core > 0.01) {
            const cg = (micro - 0.5) * 10;
            r = lerp(r, 32 + cg, lt.core * 0.95);
            g = lerp(g, 37 + cg, lt.core * 0.95);
            b = lerp(b, 44 + cg, lt.core * 0.95);
          }

          // Overlay pixel-aligned sculpted dark birch knot scars & basal coarse bark fissures
          const scar = evalScar(u, v);
          if (scar.knotHalo > 0.01) {
            r = lerp(r, 168, scar.knotHalo * 0.44);
            g = lerp(g, 173, scar.knotHalo * 0.44);
            b = lerp(b, 180, scar.knotHalo * 0.42);
          }
          if (scar.darkPatch > 0.01) {
            const crR = lerp(30, 62, scar.crackN * 0.62);
            const crG = lerp(35, 68, scar.crackN * 0.62);
            const crB = lerp(42, 76, scar.crackN * 0.62);
            r = lerp(r, crR, scar.darkPatch * 0.94);
            g = lerp(g, crG, scar.darkPatch * 0.94);
            b = lerp(b, crB, scar.darkPatch * 0.94);
          }

          data[p] = clamp(r, 24, 245) | 0;
          data[p + 1] = clamp(g, 28, 247) | 0;
          data[p + 2] = clamp(b, 34, 249) | 0;
        }
      }
    });
  }

  function calibrateBirchRoughnessImage(img) {
    return processImagePixels(img, 'cal_birch_bark_rough_v2', 512, (data, w, h) => {
      const invW = 1 / w;
      const invH = 1 / h;
      const evalScar = createBirchScarEvaluator();
      const evalLenticels = createBirchLenticelEvaluator();
      const peelFBM = createPeriodicFBM(3, 18, 3, 0.52, 67217);
      const microN = createPeriodicNoiseGrid(64, 64, 67489).sample;
      for (let y = 0; y < h; y++) {
        const v = y * invH;
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const u = x * invW;
          const p = (row + x) << 2;
          const vin = data[p] / 255;
          const scar = evalScar(u, v);
          const lt = evalLenticels(u, v);
          const peel = peelFBM(u, v);
          const micro = microN(u, v);
          const peelMask =
            smoothstep(0.49, 0.66, peel) * (1.0 - smoothstep(0.66, 0.74, peel));

          // High-matte physical silver birch roughness strictly in 0.82 ~ 0.92:
          //   silver-white papery periderm: 0.82..0.86
          //   peeling shadows & curls: 0.86..0.89
          //   charcoal horizontal lenticels & fissured knots: 0.90..0.92
          const nativeLentT = smoothstep(0.76, 0.90, vin);
          let rout = lerp(0.834 + (micro - 0.5) * 0.032, 0.912, nativeLentT);
          rout = lerp(rout, 0.878, peelMask * 0.75);
          if (lt.core > 0.01 || lt.collar > 0.01) {
            rout = lerp(rout, 0.914, clamp01(lt.core * 0.96 + lt.collar * 0.52));
          }
          if (scar.darkPatch > 0.01 || scar.knotHalo > 0.01) {
            rout = lerp(rout, 0.918, clamp01(scar.darkPatch * 0.96 + scar.knotHalo * 0.45));
          }
          const rb = (clamp(rout, 0.82, 0.92) * 255 + 0.5) | 0;
          data[p] = rb;
          data[p + 1] = rb;
          data[p + 2] = rb;
        }
      }
    });
  }

  function calibrateBirchNormalImage(img) {
    return processImagePixels(img, 'cal_birch_bark_normal_v2', 512, (data, w, h) => {
      const invW = 1 / w;
      const invH = 1 / h;
      const evalScar = createBirchScarEvaluator();
      const evalLenticels = createBirchLenticelEvaluator();
      const peelFBM = createPeriodicFBM(3, 18, 3, 0.52, 67217);
      const eps = 1 / 512;

      const sampleOverlayHeight = (uu, vv) => {
        const lt = evalLenticels(uu, vv);
        const sc = evalScar(uu, vv);
        const pl = peelFBM(uu, vv);
        const peelEdge = smoothstep(0.58, 0.66, pl) * (1.0 - smoothstep(0.66, 0.74, pl));
        const peelShadow = smoothstep(0.49, 0.58, pl) * (1.0 - smoothstep(0.58, 0.65, pl));
        return (
          peelEdge * 0.085 -
          peelShadow * 0.105 +
          lt.lip * 0.065 -
          lt.core * 0.46 -
          sc.darkPatch * (0.48 - sc.crackN * 0.24)
        );
      };

      for (let y = 0; y < h; y++) {
        const v = y * invH;
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const u = x * invW;
          const p = (row + x) << 2;
          let nx = (data[p] / 127.5 - 1.0) * 1.38;
          let ny = (data[p + 1] / 127.5 - 1.0) * 1.48;
          let nz = Math.max(0.18, data[p + 2] / 127.5 - 1.0);

          // Inject crisp relief normals for multi-scale horizontal lenticels, peel lips & knot scars
          const hC = sampleOverlayHeight(u, v);
          const hR = sampleOverlayHeight(fract(u + eps), v);
          const hD = sampleOverlayHeight(u, fract(v + eps));
          nx -= (hR - hC) * 4.6;
          ny += (hD - hC) * 4.8;

          const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
          nx *= invLen;
          ny *= invLen;
          nz *= invLen;
          data[p] = clamp((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
          data[p + 1] = clamp((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
          data[p + 2] = clamp((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
        }
      }
    });
  }

  /**
   * Seamlessly mask out the embedded top Latin title strip on `mural_septem_montes.webp`
   * by sampling the pure starry night-sky palette directly below the lettering, blending
   * cool stardust texture & cosmic nebula clouds with organic feathered edges, and painting
   * soft radial starlight — preserving all flanking astrolabes, central starburst & 7 peaks.
   * Cached in `processedImageCache`; executes once in < 10ms.
   */
  function maskSeptemMontesMural(img) {
    const cacheKey = 'art_mural_septem_montes_clean_v1';
    if (processedImageCache[cacheKey]) return processedImageCache[cacheKey];
    if (!img || !has2DCanvasSupport()) return img;

    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;
    if (w < 64 || h < 64) return img;

    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return img;

    ctx.drawImage(img, 0, 0, w, h);
    paintSeptemMontesCleanStrip(ctx, w, h);
    processedImageCache[cacheKey] = c;
    return c;
  }

  function getPendingLoadCount() {
    return pendingLoads.size;
  }

  function whenAllLoaded(timeoutMs = 8000) {
    if (pendingLoads.size === 0 || disposed) {
      return Promise.resolve({ pending: pendingLoads.size, timedOut: false });
    }
    const ms = Math.max(0, Number.isFinite(Number(timeoutMs)) ? Number(timeoutMs) : 8000);
    return new Promise((resolve) => {
      let finished = false;
      let timer = null;
      const done = (timedOut) => {
        if (finished) return;
        finished = true;
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
        waiterCancelers.delete(cancel);
        resolve({ pending: pendingLoads.size, timedOut });
      };
      const cancel = () => done(false);
      waiterCancelers.add(cancel);
      if (ms > 0) {
        timer = setTimeout(() => done(true), ms);
      }
      const drain = () => {
        if (finished) return;
        if (pendingLoads.size === 0 || disposed) {
          done(false);
          return;
        }
        const snapshot = Array.from(pendingLoads);
        Promise.allSettled(snapshot).then(() => {
          if (finished) return;
          if (pendingLoads.size === 0 || disposed) {
            done(false);
          } else {
            drain();
          }
        });
      };
      drain();
    });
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
  // 1. True Tactile Gothic Cobblestone / Courtyard Paving (10x6 Anti-Tiling PBR)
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

    // 10 staggered courses x 6 irregular varied-width stones = 60 unique pavers per tile
    const rows = 10;
    const cols = 6;
    const rowSplits = [
      [0.02, 0.19, 0.35, 0.53, 0.71, 0.86],
      [0.09, 0.27, 0.44, 0.61, 0.79, 0.94],
      [0.04, 0.22, 0.38, 0.56, 0.73, 0.89],
      [0.12, 0.29, 0.47, 0.64, 0.82, 0.96],
      [0.01, 0.17, 0.36, 0.52, 0.69, 0.85],
      [0.08, 0.25, 0.42, 0.60, 0.77, 0.93],
      [0.03, 0.20, 0.39, 0.55, 0.74, 0.88],
      [0.11, 0.28, 0.46, 0.63, 0.80, 0.95],
      [0.05, 0.23, 0.40, 0.58, 0.75, 0.90],
      [0.13, 0.31, 0.48, 0.66, 0.83, 0.97],
    ];

    // Four bright snow-porcelain fantasy limestone anchors (zero muddy dark cast):
    //   #E6E2DA pale ivory · #D8D3CE warm porcelain-grey
    //   #C1CAD8 cool silver-blue slate · #CED4E0 light porcelain-grey
    const stoneAnchors = [
      [230, 226, 218],
      [216, 211, 206],
      [193, 202, 216],
      [206, 212, 224],
    ];

    const totalBlocks = rows * cols;
    const blockR = new Float32Array(totalBlocks);
    const blockG = new Float32Array(totalBlocks);
    const blockB = new Float32Array(totalBlocks);
    const blockElev = new Float32Array(totalBlocks);
    const blockTiltX = new Float32Array(totalBlocks);
    const blockTiltY = new Float32Array(totalBlocks);
    const blockWear = new Float32Array(totalBlocks);
    const blockCornerR = new Float32Array(totalBlocks);
    const blockChipBias = new Float32Array(totalBlocks);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const h1 = hash2i(c * 7 + 3, r * 11 + 5, 104729);
        const h2 = hash2i(c * 13 + 7, r * 17 + 11, 104801);
        const h3 = hash2i(c * 19 + 11, r * 23 + 13, 104917);
        const h4 = hash2i(c * 29 + 17, r * 31 + 19, 105019);
        const h5 = hash2i(c * 37 + 23, r * 41 + 29, 105137);
        const h6 = hash2i(c * 43 + 31, r * 47 + 37, 105229);
        const h7 = hash2i(c * 53 + 41, r * 59 + 43, 105319);

        const idxA = (r * 3 + c * 5 + Math.floor(h1 * 4)) & 3;
        const idxB = (idxA + 1 + Math.floor(h2 * 3)) & 3;
        const mixT = h2 * 0.48;
        const baseR = lerp(stoneAnchors[idxA][0], stoneAnchors[idxB][0], mixT);
        const baseG = lerp(stoneAnchors[idxA][1], stoneAnchors[idxB][1], mixT);
        const baseB = lerp(stoneAnchors[idxA][2], stoneAnchors[idxB][2], mixT);

        // Pronounced +/-9% ~ +/-13% deterministic per-brick luminance + warm/cool/ivory shift
        const lumSign = ((r * 5 + c * 3 + (h1 >= 0.5 ? 1 : 0)) & 1) ? 1 : -1;
        const lumMul = 1.0 + lumSign * (0.055 + h7 * 0.072);
        const tempShift = (h4 - 0.5) * 19.0;
        const ivoryLift = h2 > 0.72 ? (h2 - 0.72) * 26.0 : 0;
        blockR[i] = clamp(baseR * lumMul + tempShift * 0.88 + ivoryLift * 0.85, 166, 242);
        blockG[i] = clamp(baseG * lumMul + tempShift * 0.24 + ivoryLift * 0.72, 168, 242);
        blockB[i] = clamp(baseB * lumMul - tempShift * 0.86 + ivoryLift * 0.30, 172, 244);

        blockElev[i] = (h3 - 0.5) * 0.11;
        blockTiltX[i] = (h5 - 0.5) * 0.17;
        blockTiltY[i] = (h6 - 0.5) * 0.17;
        blockWear[i] = hash2i(i, 53, 105341);
        blockCornerR[i] = 0.0080 + hash2i(i, 67, 105467) * 0.0054;
        blockChipBias[i] = 0.65 + hash2i(i, 83, 105557) * 0.75;
      }
    }

    const warpX = createPeriodicNoiseGrid(14, 14, 10111).sample;
    const warpY = createPeriodicNoiseGrid(14, 14, 10223).sample;
    const chipNoise = createPeriodicNoiseGrid(64, 64, 10271).sample;
    const cornerSpallN = createPeriodicNoiseGrid(32, 32, 10289).sample;
    const edgeWearN = createPeriodicNoiseGrid(32, 32, 10303).sample;
    const macroFBM = createPeriodicFBM(4, 4, 3, 0.55, 10313);
    const grainFBM = createPeriodicFBM(16, 16, 3, 0.54, 10331);
    const pitZoneFBM = createPeriodicFBM(8, 8, 3, 0.55, 10399);
    const fineSpeckN = createPeriodicNoiseGrid(128, 128, 10427).sample;
    const microPitN = createPeriodicNoiseGrid(64, 64, 10657).sample;
    const mossFBM = createPeriodicFBM(8, 8, 3, 0.56, 10453);
    const pitWorley = createPeriodicWorley(28, 28, 10589, 0.84);

    // Brick height = 1/10 = 0.10; crisp recessed grout channel ~6.0% of brick height
    const mortarHalf = 0.0031;
    const baseBevelW = 0.0108;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const wx = (warpX(u, v) - 0.5) * 0.0066;
        const wy = (warpY(u, v) - 0.5) * 0.0066;
        const uw = fract(u + wx);
        const vw = fract(v + wy);

        const rFloat = vw * rows;
        const row = Math.floor(rFloat) % rows;
        const lv = rFloat - Math.floor(rFloat);
        const distTop = lv * 0.1;
        const distBot = (1.0 - lv) * 0.1;
        const distY = distTop < distBot ? distTop : distBot;

        const splits = rowSplits[row];
        let col, left, right;
        if (uw < splits[0]) {
          col = 5;
          left = splits[5] - 1.0;
          right = splits[0];
        } else if (uw < splits[1]) {
          col = 0;
          left = splits[0];
          right = splits[1];
        } else if (uw < splits[2]) {
          col = 1;
          left = splits[1];
          right = splits[2];
        } else if (uw < splits[3]) {
          col = 2;
          left = splits[2];
          right = splits[3];
        } else if (uw < splits[4]) {
          col = 3;
          left = splits[3];
          right = splits[4];
        } else if (uw < splits[5]) {
          col = 4;
          left = splits[4];
          right = splits[5];
        } else {
          col = 5;
          left = splits[5];
          right = splits[0] + 1.0;
        }

        const spanW = Math.max(0.05, right - left);
        const lu = clamp01((uw - left) / spanW);
        const distLeft = uw - left;
        const distRight = right - uw;
        const distX = distLeft < distRight ? distLeft : distRight;
        const bid = row * cols + col;

        // Exact rounded-corner paver SDF + weathered corner spall chipping
        const cornerR = blockCornerR[bid];
        const cx = cornerR - distX;
        const cy = cornerR - distY;
        const edgeDist =
          cx > 0 && cy > 0
            ? cornerR - Math.sqrt(cx * cx + cy * cy)
            : (distX < distY ? distX : distY);

        const cornerProx =
          (1.0 - smoothstep(0.0, cornerR * 2.4, distX)) *
          (1.0 - smoothstep(0.0, cornerR * 2.4, distY));
        const spall = cornerSpallN(u, v);
        const cornerChip = cornerProx * smoothstep(0.46, 0.86, spall) * 0.0044 * blockChipBias[bid];

        const chip = (chipNoise(u, v) - 0.5) * 0.0032 + (edgeWearN(u, v) - 0.5) * 0.0016 + cornerChip;
        const groutEdge = mortarHalf + chip;
        const bevelW = baseBevelW + (edgeWearN(u, v) - 0.5) * 0.0036 + cornerChip * 0.50;

        const cobbleMask = smoothstep(groutEdge, groutEdge + bevelW, edgeDist);
        const bevelDome = Math.pow(clamp01(cobbleMask), 0.58);
        const creviceAO = smoothstep(groutEdge * 0.42, groutEdge + bevelW * 2.35, edgeDist);

        // Multi-scale stone weathering, mineral pores & Worley micro-pitting
        const macro = macroFBM(u, v);
        const grain = grainFBM(u, v);
        const fineSpeck = fineSpeckN(u, v);
        const speck = hash2i(x, y, 10709);
        const mossN = mossFBM(u, v);
        const pitZone = smoothstep(0.34, 0.72, pitZoneFBM(u, v) + (1.0 - blockWear[bid]) * 0.18);

        const pitMacro =
          pitZone > 0.04 && cobbleMask > 0.05
            ? (1.0 - smoothstep(0.06, 0.28, pitWorley.sampleF1(u, v))) * pitZone
            : 0;
        const mPitV = microPitN(u, v);
        const pitFine = mPitV < 0.25 ? ((0.25 - mPitV) / 0.25) * (0.45 + pitZone * 0.55) : 0;
        const pitDepth = clamp01(pitMacro * 0.78 + pitFine * 0.50);

        const darkFleck = fineSpeck < 0.22 ? (0.22 - fineSpeck) * 3.6 : 0;
        const quartzSpark = speck > 0.90 ? (speck - 0.90) * 3.6 : 0;
        const cornerWearMask = cornerProx * smoothstep(0.42, 0.85, spall) * cobbleMask;

        // Ultra-subtle moss tucked strictly inside deepest shaded mortar corners
        const crevice = 1.0 - cobbleMask;
        const mossMask = smoothstep(0.66, 0.88, crevice * (0.52 + mossN * 0.68));

        // Per-brick subtle planar tilt + slightly domed crown
        const tiltOffset = (lu - 0.5) * blockTiltX[bid] + (lv - 0.5) * blockTiltY[bid];
        const innerDome = smoothstep(0.0, 0.036, Math.max(0, edgeDist - groutEdge)) * 0.082;

        // Heightfield: deep recessed mortar grooves vs tilted, micro-pitted stone crowns
        const mortarH = 0.09 + grain * 0.07 + fineSpeck * 0.03 + mossMask * 0.04;
        const stoneCrown =
          0.72 +
          innerDome +
          blockElev[bid] +
          tiltOffset +
          (macro - 0.5) * 0.072 +
          (grain - 0.5) * 0.064 +
          (fineSpeck - 0.5) * 0.038 +
          (speck - 0.5) * 0.018 -
          pitDepth * 0.155 -
          darkFleck * 0.038 -
          cornerWearMask * 0.082;
        const hVal = lerp(mortarH, stoneCrown, bevelDome);
        height[rowBase + x] = clamp01(hVal);

        // Luminous snow-porcelain Gothic cobble albedo with per-brick diversity & mineral micro-grain
        const surfVar =
          (macro - 0.5) * 18 +
          (grain - 0.5) * 17 +
          (fineSpeck - 0.5) * 12 +
          (speck - 0.5) * 6;
        let sr = blockR[bid] + surfVar - pitDepth * 22 - darkFleck * 36 + quartzSpark * 14 - cornerWearMask * 14;
        let sg = blockG[bid] + surfVar * 0.98 - pitDepth * 21 - darkFleck * 34 + quartzSpark * 14 - cornerWearMask * 13;
        let sb = blockB[bid] + surfVar * 0.96 - pitDepth * 19 - darkFleck * 30 + quartzSpark * 16 - cornerWearMask * 11;

        // Crisp worn bevel catchlight + bottom-right shade + deep perimeter contact AO
        const topLeftRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.2, Math.min(distTop, distLeft))) * cobbleMask;
        const botRightRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.2, Math.min(distBot, distRight))) * cobbleMask;
        const edgeLight = topLeftRim * 13.0 - botRightRim * 12.0;
        const aoShade = 0.80 + creviceAO * 0.20;
        sr = (sr + edgeLight) * aoShade;
        sg = (sg + edgeLight) * aoShade;
        sb = (sb + edgeLight * 1.04) * aoShade;

        // Deep cool-slate recessed mortar-silt AO (31%-38% darker than snow-porcelain brick face)
        const mortarGrit = (grain - 0.5) * 18 + (fineSpeck - 0.5) * 12;
        const mr = 130 + mortarGrit;
        const mg = 135 + mortarGrit;
        const mb = 146 + mortarGrit * 1.05;

        let r = lerp(mr, sr, cobbleMask);
        let g = lerp(mg, sg, cobbleMask);
        let b = lerp(mb, sb, cobbleMask);

        if (mossMask > 0.01) {
          r = lerp(r, 72 + grain * 18, mossMask * 0.45);
          g = lerp(g, 98 + grain * 22, mossMask * 0.45);
          b = lerp(b, 66 + grain * 14, mossMask * 0.45);
        }

        // High-frequency dry matte granular roughnessMap (zero plastic sheen!):
        //   dry cobble stone face: 0.78..0.92
        //   recessed mortar grooves: 0.95 (0.938..0.968)
        const centerWear = smoothstep(0.010, 0.038, edgeDist) * (0.40 + blockWear[bid] * 0.60);
        let stoneRough =
          0.848 -
          centerWear * 0.056 +
          (1.0 - macro) * 0.036 +
          (grain - 0.5) * 0.072 +
          (fineSpeck - 0.5) * 0.058 +
          (speck - 0.5) * 0.036 +
          pitDepth * 0.075 +
          darkFleck * 0.038 +
          cornerWearMask * 0.052 -
          quartzSpark * 0.024 +
          (1.0 - creviceAO) * 0.055;
        stoneRough = clamp(stoneRough, 0.78, 0.92);
        const groutRough = clamp(0.95 + (fineSpeck - 0.5) * 0.024 + (1.0 - grain) * 0.012, 0.938, 0.968);
        let rough = lerp(groutRough, stoneRough, cobbleMask);
        rough = lerp(rough, 0.955, mossMask * 0.75);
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

    const normalCanvas = heightFieldToNormalCanvas(height, sz, sz, 4.5, true);
    const bumpCanvas = heightFieldToBumpCanvas(height, sz, sz, 1.3);

    const mapTex = toTex(mapC, { repeat: true, srgb: true });
    const roughnessTex = toTex(roughC, { repeat: true, srgb: false });
    const normalTex = toTex(normalCanvas, { repeat: true, srgb: false });
    const bumpTex = toTex(bumpCanvas, { repeat: true, srgb: false });

    attachPbrUserData(mapTex, {
      normalMap: normalTex,
      roughnessMap: roughnessTex,
      bumpMap: bumpTex,
      pbrKey: 'cobble',
      normalScale: 1.04,
    });

    upgradeTexFromWebP(mapTex, EXTERNAL_PBR_MANIFEST.wet_cobble.map, {
      repeat: true,
      srgb: true,
      companionUrl: EXTERNAL_PBR_MANIFEST.wet_cobble.roughness,
      postProcess: calibrateCobbleDiffuseImage,
    });
    upgradeTexFromWebP(normalTex, EXTERNAL_PBR_MANIFEST.wet_cobble.normal, {
      repeat: true,
      srgb: false,
      postProcess: calibrateCobbleNormalImage,
    });
    upgradeTexFromWebP(roughnessTex, EXTERNAL_PBR_MANIFEST.wet_cobble.roughness, {
      repeat: true,
      srgb: false,
      postProcess: calibrateCobbleRoughnessImage,
    });

    pbrEntryCache.cobble = {
      bump: bumpTex,
      roughness: roughnessTex,
      normal: normalTex,
      _heightCanvas: null,
      _normalStrength: 4.5,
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
      const walnutNormal = toTex(normalCanvas, { repeat: true, srgb: false });
      const walnutRough = toTex(roughC, { repeat: true, srgb: false });
      upgradeTexFromWebP(walnutNormal, EXTERNAL_PBR_MANIFEST.oak_planks.normal, { repeat: true, srgb: false });
      upgradeTexFromWebP(walnutRough, EXTERNAL_PBR_MANIFEST.oak_planks.roughness, { repeat: true, srgb: false });
      pbrEntryCache.walnut = {
        bump: toTex(bumpCanvas, { repeat: true, srgb: false }),
        roughness: walnutRough,
        normal: walnutNormal,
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
    upgradeTexFromWebP(mapTex, EXTERNAL_PBR_MANIFEST.oak_planks.map, { repeat: true, srgb: true });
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
    const tLow = String(theme || 'cobalt').trim().toLowerCase();
    const isFamilyChapel =
      tLow === 'family_chapel'
      || tLow === 'stained_lancet_family_chapel'
      || tLow === 'chapel'
      || tLow === 'vesteria';
    const isManorMinimal =
      tLow === 'manor_minimal'
      || tLow === 'stained_lancet_manor_minimal'
      || tLow === 'manor'
      || tLow === 'minimal'
      || tLow === 'hallway';
    // Route contextually to tiered GPT stained glass; default themes ('cobalt', 'royal', 'sapphire', 'frost', etc.)
    // upgrade uniformly to 'stained_lancet_cathedral_violet' instead of legacy Baroque assets.
    const glassKey = isFamilyChapel
      ? 'stained_lancet_family_chapel'
      : isManorMinimal
        ? 'stained_lancet_manor_minimal'
        : 'stained_lancet_cathedral_violet';
    return cached('stainedGlass_' + glassKey, () => {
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
        cathedral_violet: [
          ['#1c186e', '#5844e8', '#c6b4ff'],
          ['#3b1a7c', '#9856f4', '#ecc8ff'],
          ['#0e3e8a', '#2688f6', '#a8ecff'],
          ['#0c5a88', '#38ccf8', '#e6fcff'],
          ['#7c4c10', '#f0b844', '#fff5c4'],
          ['#541e7e', '#bc68f2', '#f8d4ff'],
        ],
        family_chapel: [
          ['#0e2874', '#1d62eb', '#96d6ff'],
          ['#124e88', '#36b8f2', '#dcf9ff'],
          ['#283084', '#5c72e8', '#d2dcff'],
          ['#1a5c7e', '#62d6f4', '#f2fdff'],
          ['#866018', '#e8c05c', '#fff7d4'],
          ['#224486', '#4c88ec', '#cce6ff'],
        ],
        manor_minimal: [
          ['#7c98be', '#c6ddf6', '#f6fbff'],
          ['#88a4c4', '#d8eaf8', '#ffffff'],
          ['#76a6c8', '#bee2f8', '#f2fbff'],
          ['#9c9cc4', '#d6daf4', '#f6f8ff'],
          ['#b89e68', '#efe0b4', '#fffcf0'],
          ['#8ca8c8', '#d2e6f8', '#f8fcff'],
        ],
      };
      const pal = isFamilyChapel
        ? palettes.family_chapel
        : isManorMinimal
          ? palettes.manor_minimal
          : palettes.cathedral_violet;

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
        const rng = mulberry32(glassKey.split('').reduce((a, ch) => a * 37 + ch.charCodeAt(0), 503));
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

      const artEntry = EXTERNAL_ART_MANIFEST.stainedGlass[glassKey];
      attachPbrUserData(mapTex, {
        emissiveMap: emisTex,
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        artKey: glassKey,
        normalScale: 0.72,
      });
      // All tiered GPT lancet WebP assets (768x1536) map 1:1 edge-to-edge with zero legacy side-padding crop
      upgradeTexFromWebP(mapTex, artEntry.map, {
        repeat: false,
        srgb: true,
        linearFilter: false,
      });
      upgradeTexFromWebP(emisTex, artEntry.emissive, {
        repeat: false,
        srgb: true,
        linearFilter: false,
      });
      upgradeTexFromWebP(normalTex, artEntry.normal, {
        repeat: false,
        srgb: false,
        linearFilter: false,
      });
      return mapTex;
    });
  }

  // =========================================================================
  // 4. Sainte-Chapelle Grand Gothic Rose Window (1024x1024)
  // =========================================================================
  function roseWindow(theme = 'cobalt') {
    // Route all rose-window themes ('cobalt', 'sapphire', 'royal', 'frost', 'gold', 'amber', 'cathedral_violet', etc.)
    // uniformly to the tiered GPT Cathedral Violet rose window.
    const roseKey = 'stained_rose_cathedral_violet';
    return cached('roseWindow_' + roseKey, () => {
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
        cathedral_violet: [
          ['#1a1a76', '#4658f0', '#b4d4ff'],
          ['#0b4d88', '#34c4fa', '#e4fcff'],
          ['#3c1c82', '#9a58f4', '#ecc8ff'],
          ['#825614', '#f0be4a', '#fff6c6'],
          ['#521c7c', '#c26cf2', '#f8d8ff'],
        ],
      };
      const pal = palettes.cathedral_violet;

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

      const artEntry = EXTERNAL_ART_MANIFEST.stainedGlass[roseKey];
      attachPbrUserData(mapTex, {
        emissiveMap: emisTex,
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        artKey: roseKey,
        normalScale: 0.78,
      });
      upgradeTexFromWebP(mapTex, artEntry.map, { repeat: false, srgb: true, linearFilter: false });
      upgradeTexFromWebP(emisTex, artEntry.emissive, { repeat: false, srgb: true, linearFilter: false });
      upgradeTexFromWebP(normalTex, artEntry.normal, { repeat: false, srgb: false, linearFilter: false });
      return mapTex;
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

      attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.88,
      });
      upgradeTexFromWebP(mapTex, EXTERNAL_PBR_MANIFEST.half_timber.map, { repeat: true, srgb: true });
      upgradeTexFromWebP(normalTex, EXTERNAL_PBR_MANIFEST.half_timber.normal, { repeat: true, srgb: false });
      upgradeTexFromWebP(roughTex, EXTERNAL_PBR_MANIFEST.half_timber.roughness, { repeat: true, srgb: false });
      return mapTex;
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
  // 9. Gothic Ashlar Stone Wall & Terrace Flagstone (1024x1024, 10x5 Tactile PBR)
  // =========================================================================
  function getAshlarBlockTable() {
    return cached('_ashlarBlockTable10x5_v2', () => {
      const rows = 10;
      const cols = 5;
      const count = rows * cols;
      const tone = new Float32Array(count);
      const warm = new Float32Array(count);
      const ivory = new Float32Array(count);
      const elev = new Float32Array(count);
      const tiltX = new Float32Array(count);
      const tiltY = new Float32Array(count);
      const roughVar = new Float32Array(count);
      const chipBias = new Float32Array(count);
      const hasCrack = new Uint8Array(count);
      const crackU = new Float32Array(count);
      const crackAngle = new Float32Array(count);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const h1 = hash2i(i, 5, 52029);
          const h2 = hash2i(i, 13, 52029);
          const h3 = hash2i(i, 17, 52029);
          // Stratified +/-9% ~ +/-13% per-block brightness + warm-grey / cool-blue / pale-ivory shift
          const sign = ((r * 3 + c * 5 + (h1 >= 0.5 ? 1 : 0)) & 1) ? 1 : -1;
          tone[i] = sign * (13.0 + h3 * 14.5);
          warm[i] = (h2 - 0.5) * 24.0;
          ivory[i] = h3 > 0.70 ? (h3 - 0.70) * 28.0 : 0;
          elev[i] = (hash2i(i, 23, 52029) - 0.5) * 0.105;
          tiltX[i] = (hash2i(i, 27, 52029) - 0.5) * 0.13;
          tiltY[i] = (hash2i(i, 29, 52029) - 0.5) * 0.13;
          roughVar[i] = (hash2i(i, 31, 52029) - 0.5) * 0.085;
          chipBias[i] = 0.65 + hash2i(i, 37, 52029) * 0.75;
          hasCrack[i] = hash2i(i, 41, 52029) > 0.70 ? 1 : 0;
          crackU[i] = 0.22 + hash2i(i, 53, 52029) * 0.56;
          crackAngle[i] = (hash2i(i, 61, 52029) - 0.5) * 0.9;
        }
      }
      return { rows, cols, tone, warm, ivory, elev, tiltX, tiltY, roughVar, chipBias, hasCrack, crackU, crackAngle };
    });
  }

  function buildAshlarSuite(tint = 'porcelain', populatePbrOnly = false) {
    const sz = 1024;
    const invSz = 1 / sz;
    const tbl = getAshlarBlockTable();
    const { rows, cols, tone, warm, ivory, elev, tiltX, tiltY, roughVar, chipBias, hasCrack, crackU, crackAngle } = tbl;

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
    if (tint === 'dark') base = [92, 100, 116];
    else if (tint === 'warm') base = [212, 204, 194];
    else if (tint === 'porcelain') base = [216, 222, 232];
    else if (typeof tint === 'string' && tint.startsWith('#')) base = parseHexColor(tint, [216, 222, 232]);
    else base = [216, 222, 232];

    // Deep recessed mortar-silt AO (30%-38% darker than block face, crisp cool-slate never muddy black)
    const isDarkStone = tint === 'dark';
    const isPorcelain = tint === 'porcelain';
    const mortarRGB = isDarkStone
      ? [
          clamp(base[0] * 0.62 + 4, 48, 136),
          clamp(base[1] * 0.62 + 4, 52, 140),
          clamp(base[2] * 0.64 + 6, 58, 148),
        ]
      : isPorcelain
        ? [
            clamp(base[0] * 0.64 + 2, 126, 166),
            clamp(base[1] * 0.65 + 3, 132, 172),
            clamp(base[2] * 0.67 + 4, 140, 180),
          ]
        : [
            clamp(base[0] * 0.64 + 2, 114, 164),
            clamp(base[1] * 0.64 + 2, 112, 162),
            clamp(base[2] * 0.65 + 4, 114, 166),
          ];

    const warpX = createPeriodicNoiseGrid(16, 16, 52103).sample;
    const warpY = createPeriodicNoiseGrid(16, 16, 52207).sample;
    const chipN = createPeriodicNoiseGrid(64, 64, 52259).sample;
    const spallN = createPeriodicNoiseGrid(32, 32, 52289).sample;
    const macroFBM = createPeriodicFBM(8, 8, 3, 0.54, 52313);
    const grainFBM = createPeriodicFBM(32, 32, 2, 0.52, 52433);
    const fineSpeckN = createPeriodicNoiseGrid(128, 128, 52489).sample;
    const chiselNoise = createPeriodicNoiseGrid(16, 128, 52541).sample;
    const crackFBM = createPeriodicFBM(16, 16, 2, 0.5, 52673);
    const pitGridA = createPeriodicNoiseGrid(64, 64, 52747).sample;
    const pitGridB = createPeriodicNoiseGrid(128, 128, 52769).sample;

    // Crisp recessed grout channel (~5.0% of block height on masonry/flagstones, ~4.4% on porcelain)
    const mortarHalf = isPorcelain ? 0.0022 : 0.0026;
    const bevelW = isPorcelain ? 0.0064 : 0.0076;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      for (let x = 0; x < sz; x++) {
        const u = x * invSz;

        // Subtle hand-dressed chisel wobble along mortar joints
        const wx = (warpX(u, v) - 0.5) * 0.0032;
        const wy = (warpY(u, v) - 0.5) * 0.0032;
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

        // Normalized distance to block edges in UV space + weathered corner spall wear
        const distLeft = lu / cols;
        const distRight = (1.0 - lu) / cols;
        const distTop = lv / rows;
        const distBot = (1.0 - lv) / rows;
        const distX = distLeft < distRight ? distLeft : distRight;
        const distY = distTop < distBot ? distTop : distBot;

        const cornerR = 0.0062;
        const cx = cornerR - distX;
        const cy = cornerR - distY;
        const edgeDist =
          cx > 0 && cy > 0
            ? cornerR - Math.sqrt(cx * cx + cy * cy)
            : (distX < distY ? distX : distY);

        const cornerProx =
          (1.0 - smoothstep(0.0, cornerR * 2.4, distX)) *
          (1.0 - smoothstep(0.0, cornerR * 2.4, distY));
        const spall = spallN(u, v);
        const cornerChip = cornerProx * smoothstep(0.46, 0.86, spall) * 0.0036 * chipBias[bid];

        const chip = (chipN(u, v) - 0.5) * 0.0022 + cornerChip;
        const groutEdge = mortarHalf + chip;
        const ex = smoothstep(groutEdge, groutEdge + bevelW, distX);
        const ey = smoothstep(groutEdge, groutEdge + bevelW, distY);
        const slabMask = smoothstep(groutEdge, groutEdge + bevelW, edgeDist);
        const bevelCurve = Math.pow(clamp01(slabMask), 0.58);
        const cornerWearMask = cornerProx * smoothstep(0.42, 0.85, spall) * slabMask;

        // Tactile mortar-lip contact AO
        const aoEdge = smoothstep(groutEdge * 0.55, groutEdge + 0.017, edgeDist);
        const seamAO = (isPorcelain ? 0.84 : 0.80) + (isPorcelain ? 0.16 : 0.20) * aoEdge;

        // Crisp chamfer bevel catchlight (top & left soft light, bottom & right shade)
        const topBev = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.25, distTop)) * ex;
        const leftBev = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.25, distLeft)) * ey;
        const botBev = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.25, distBot)) * ex;
        const rightBev = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.25, distRight)) * ey;
        const bevelHighlight = clamp01((topBev + leftBev) * 0.72) * slabMask;
        const bevelShadow = clamp01((botBev + rightBev) * 0.72) * slabMask;

        // Stone weathering, Worley-like micro-pitting, mineral pores & hand-dressed chisel strokes
        const macro = macroFBM(u, v);
        const grain = grainFBM(u, v);
        const fineSpeck = fineSpeckN(u, v);
        const chisel = (chiselNoise(u, v) - 0.5) * 0.038;
        const speck = hash2i(x, y, 52817);
        const darkPit = grain < 0.21 ? (0.21 - grain) * 2.1 : 0;
        const pitA = pitGridA(u, v);
        const pitB = pitGridB(u, v);
        const rawPit = (pitA < 0.22 ? (0.22 - pitA) / 0.22 : 0) * 0.7 + (pitB < 0.18 ? (0.18 - pitB) / 0.18 : 0) * 0.45;
        const microPit = clamp01(rawPit) * smoothstep(0.32, 0.72, macro + 0.14);

        // Fine hairline weathering crack on selected dressed blocks
        let crackMask = 0;
        if (hasCrack[bid] && slabMask > 0.25) {
          const cWarp = (crackFBM(u, v) - 0.5) * 0.14;
          const cDist = Math.abs((lu - crackU[bid]) + (lv - 0.5) * crackAngle[bid] + cWarp);
          crackMask = (1.0 - smoothstep(0.002, 0.009, cDist)) * smoothstep(0.18, 0.45, lv) * (1.0 - smoothstep(0.65, 0.90, lv));
        }

        const tiltOffset = (lu - 0.5) * tiltX[bid] + (lv - 0.5) * tiltY[bid];

        if (needPbr) {
          const faceH =
            0.78 +
            elev[bid] * 0.62 +
            tiltOffset +
            (macro - 0.5) * 0.068 +
            (grain - 0.5) * 0.052 +
            (fineSpeck - 0.5) * 0.034 +
            chisel -
            microPit * 0.125 -
            darkPit * 0.044 -
            cornerWearMask * 0.075 -
            crackMask * 0.095;
          const mortarH = 0.18 + grain * 0.065 + fineSpeck * 0.025;
          height[rowBase + x] = clamp01(lerp(mortarH, faceH, bevelCurve));

          // High-frequency dry matte limestone roughness (zero plastic sheen!):
          //   dry stone blocks: 0.78..0.92 | recessed mortar joints: 0.95 (0.938..0.968)
          const centerWear = smoothstep(0.008, 0.032, edgeDist);
          let rough =
            0.848 -
            centerWear * 0.048 +
            roughVar[bid] +
            (1.0 - macro) * 0.034 +
            (grain - 0.5) * 0.068 +
            (fineSpeck - 0.5) * 0.056 +
            (speck - 0.5) * 0.034 +
            microPit * 0.072 +
            darkPit * 0.038 +
            cornerWearMask * 0.052 +
            crackMask * 0.065 +
            (1.0 - aoEdge) * 0.048;
          rough = clamp(rough, 0.78, 0.92);
          const groutRough = clamp(0.95 + (fineSpeck - 0.5) * 0.024 + (speck - 0.5) * 0.014, 0.938, 0.968);
          rough = lerp(groutRough, rough, slabMask);
          const rb = (clamp01(rough) * 255 + 0.5) | 0;
          const p = (rowBase + x) << 2;
          roughDst[p] = rb;
          roughDst[p + 1] = rb;
          roughDst[p + 2] = rb;
          roughDst[p + 3] = 255;
        }

        if (mapDst) {
          const texVar =
            (macro - 0.5) * 16 +
            (grain - 0.5) * 14 +
            (fineSpeck - 0.5) * 11 +
            chisel * 92 -
            microPit * 20 -
            darkPit * 20 +
            (speck - 0.5) * 7;
          let sr = base[0] + tone[bid] * 0.85 + warm[bid] * 0.62 + ivory[bid] * 0.80 + texVar;
          let sg = base[1] + tone[bid] * 0.85 + warm[bid] * 0.22 + ivory[bid] * 0.68 + texVar;
          let sb = base[2] + tone[bid] * 0.85 - warm[bid] * 0.42 + ivory[bid] * 0.28 + texVar;

          // Subtle lower-course mineral weathering near block base
          const dampBot = (1.0 - smoothstep(0.0, 0.18, 1.0 - lv)) * smoothstep(0.48, 0.78, macro);
          sr *= 1.0 - dampBot * 0.045;
          sg *= 1.0 - dampBot * 0.045;
          sb *= 1.0 - dampBot * 0.038;

          // Bevel rim highlights, corner spall chips & recessed contact AO
          sr += bevelHighlight * 13 - bevelShadow * 12 - cornerWearMask * 14 - crackMask * 16;
          sg += bevelHighlight * 13 - bevelShadow * 12 - cornerWearMask * 13 - crackMask * 16;
          sb += bevelHighlight * 14 - bevelShadow * 11 - cornerWearMask * 11 - crackMask * 15;

          sr *= seamAO;
          sg *= seamAO;
          sb *= seamAO;

          const mr = mortarRGB[0] + (grain - 0.5) * 14 + (fineSpeck - 0.5) * 10 + (speck - 0.5) * 6;
          const mg = mortarRGB[1] + (grain - 0.5) * 14 + (fineSpeck - 0.5) * 10 + (speck - 0.5) * 6;
          const mb = mortarRGB[2] + (grain - 0.5) * 14 + (fineSpeck - 0.5) * 10 + (speck - 0.5) * 6;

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
      const normalC = heightFieldToNormalCanvas(height, sz, sz, 4.2, true);
      const bumpC = heightFieldToBumpCanvas(height, sz, sz, 1.15);
      const ashlarNormal = toTex(normalC, { repeat: true, srgb: false });
      const ashlarRough = toTex(roughC, { repeat: true, srgb: false });
      upgradeTexFromWebP(ashlarNormal, EXTERNAL_PBR_MANIFEST.ashlar_limestone.normal, {
        repeat: true,
        srgb: false,
        postProcess: calibrateAshlarNormalImage,
      });
      upgradeTexFromWebP(ashlarRough, EXTERNAL_PBR_MANIFEST.ashlar_limestone.roughness, {
        repeat: true,
        srgb: false,
        postProcess: calibrateAshlarRoughnessImage,
      });
      pbrEntryCache.ashlar = {
        bump: toTex(bumpC, { repeat: true, srgb: false }),
        roughness: ashlarRough,
        normal: ashlarNormal,
        _heightCanvas: null,
        _normalStrength: 4.2,
      };
    }

    if (populatePbrOnly) return pbrEntryCache.ashlar;

    mapCtx.putImageData(mapImg, 0, 0);
    const mapTex = toTex(mapC, { repeat: true, srgb: true });
    const entry = pbrEntryCache.ashlar;
    attachPbrUserData(mapTex, {
      normalMap: entry.normal,
      roughnessMap: entry.roughness,
      bumpMap: entry.bump,
      pbrKey: 'ashlar',
      normalScale: 0.92,
    });
    upgradeTexFromWebP(mapTex, EXTERNAL_PBR_MANIFEST.ashlar_limestone.map, {
      repeat: true,
      srgb: true,
      postProcess: calibrateAshlarDiffuseImage,
    });
    return mapTex;
  }

  function stoneWall(tint = 'porcelain') {
    return cached('stoneWall_' + tint, () => buildAshlarSuite(tint, false));
  }

  // =========================================================================
  // 9b. Pure Carrara Snow-Porcelain Marble & Carved Limestone (Pillars/Arches/Statues)
  //     Zero dark blotches, zero zebra stripes — upgrades to carrara_marble.{webp,_n,_r}
  // =========================================================================
  function buildCarraraMarbleFallback(tint = 'porcelain') {
    const sz = 512;
    const invSz = 1 / sz;
    const c = makeCanvas(sz, sz);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(sz, sz);
    const dst = img.data;

    let base = [242, 245, 250];
    if (tint === 'warm' || tint === 'ivory' || tint === 'cream') base = [244, 240, 232];
    else if (tint === 'ice' || tint === 'frost') base = [234, 243, 252];
    else if (typeof tint === 'string' && tint.startsWith('#')) base = parseHexColor(tint, [242, 245, 250]);

    const warpX = createPeriodicFBM(4, 4, 3, 0.54, 74501);
    const warpY = createPeriodicFBM(4, 4, 3, 0.54, 74603);
    const cloudFBM = createPeriodicFBM(6, 6, 3, 0.52, 74713);
    const ridgeFBM = createPeriodicFBM(8, 8, 2, 0.50, 74821, true);

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowOff = y * sz;
      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const wx = warpX(u, v);
        const wy = warpY(u, v);
        const cloud = cloudFBM(u, v);
        const phase = (u * 1.5 + v * 0.8) * Math.PI * 2.0 + (wx * 2.1 + wy * 1.6) * Math.PI;
        const vein1 = Math.pow(1.0 - Math.abs(Math.sin(phase)), 12);
        const vein2 = Math.pow(clamp01((ridgeFBM(u + (wx - 0.5) * 0.18, v + (wy - 0.5) * 0.18) - 0.62) * 2.4), 2);
        const veinMix = clamp01(vein1 * 0.42 + vein2 * 0.24);
        const cMod = (cloud - 0.5) * 9;

        const r = lerp(base[0] + cMod, base[0] - 24, veinMix);
        const g = lerp(base[1] + cMod, base[1] - 21, veinMix);
        const b = lerp(base[2] + cMod * 0.9, base[2] - 14, veinMix);

        const p = (rowOff + x) << 2;
        dst[p] = clamp(r, 0, 255) | 0;
        dst[p + 1] = clamp(g, 0, 255) | 0;
        dst[p + 2] = clamp(b, 0, 255) | 0;
        dst[p + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function buildCarraraMarbleTex(cachePrefix, tint = 'porcelain') {
    const tKey = String(tint || 'porcelain');
    return cached(cachePrefix + '_' + tKey, () => {
      const marbleEntry = ensurePbrEntry('marble');
      const marbleNormal = ensurePbrNormal('marble');
      const mapC = buildCarraraMarbleFallback(tint);
      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      attachPbrUserData(mapTex, {
        normalMap: marbleNormal,
        roughnessMap: marbleEntry.roughness,
        bumpMap: marbleEntry.bump,
        pbrKey: 'marble',
        normalScale: 0.55,
      });
      upgradeTexFromWebP(mapTex, EXTERNAL_PBR_MANIFEST.carrara_marble.map, { repeat: true, srgb: true });
      return mapTex;
    });
  }

  function carvedMarble(tint = 'porcelain') {
    return buildCarraraMarbleTex('carvedMarble', tint);
  }

  function carvedLimestone(tint = 'warm') {
    return buildCarraraMarbleTex('carvedLimestone', tint);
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

      // Pure gilded geometric hour indices (4 cardinal diamonds + 8 baton markers, zero numerals/text)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const hx = cx + Math.cos(a) * 182;
        const hy = cy + Math.sin(a) * 182;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(a + Math.PI / 2);
        if (i % 3 === 0) {
          ctx.fillStyle = '#c89226';
          ctx.beginPath();
          ctx.moveTo(0, -16);
          ctx.lineTo(10, 0);
          ctx.lineTo(0, 16);
          ctx.lineTo(-10, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#142038';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#142038';
          ctx.fillRect(-4, -13, 8, 26);
          ctx.fillStyle = '#d4aa52';
          ctx.fillRect(-2, -10, 4, 20);
        }
        ctx.restore();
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
    const s = String(style || 'emerald').trim();
    const low = s.toLowerCase();
    const aliases = {
      maplered: 'mapleRed',
      maple: 'mapleRed',
      autumn: 'mapleRed',
      crimson: 'mapleRed',
      mapleblue: 'mapleBlue',
      frost: 'mapleBlue',
      ice: 'mapleBlue',
      birch: 'birch',
      gold: 'birch',
      golden: 'birch',
      willow: 'birch',
      sakura: 'cherry',
      cherry: 'cherry',
      blossom: 'cherry',
      oak: 'oak',
      emerald: 'oak',
      forest: 'oak',
      pine: 'snowPine',
      snowpine: 'snowPine',
      cedar: 'snowPine',
      cypress: 'snowPine',
      spruce: 'snowPine',
    };
    return aliases[low] || 'oak';
  }

  function resolveFoliageAssetKey(style) {
    const low = String(style || 'emerald').trim().toLowerCase();
    if (low === 'maplered' || low === 'maple' || low === 'autumn' || low === 'crimson' || low === 'red') {
      return 'foliage_maple_red';
    }
    if (low === 'mapleblue' || low === 'frost' || low === 'ice' || low === 'frostblue' || low === 'frostbloom' || low === 'blue' || low === 'winter') {
      return 'foliage_frost_blue';
    }
    if (low === 'sakura' || low === 'cherry' || low === 'blossom' || low === 'pink') {
      return 'foliage_sakura';
    }
    if (low === 'pine' || low === 'snowpine' || low === 'cedar' || low === 'cypress' || low === 'spruce' || low === 'conifer' || low === 'evergreen') {
      return 'foliage_pine';
    }
    return 'foliage_emerald';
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

  function serratedLeafCluster(style = 'emerald') {
    const resolved = resolveLeafStyle(style);
    const foliageKey = resolveFoliageAssetKey(style);
    return cached('serratedLeafCluster_' + resolved + '_' + foliageKey, () => {
      const sz = 512;
      const cx = sz * 0.5;
      const cy = sz * 0.5;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const hC = makeCanvas(sz, sz);
      const hctx = hC.getContext('2d');
      const rC = makeCanvas(sz, sz);
      const rctx = rC.getContext('2d');

      const rng = mulberry32(foliageKey.split('').reduce((a, ch) => a * 41 + ch.charCodeAt(0), 211));
      ctx.clearRect(0, 0, sz, sz);
      hctx.fillStyle = '#505050';
      hctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = '#9c9c9c';
      rctx.fillRect(0, 0, sz, sz);

      // Luminous Ghibli micro-leaf palettes (zero black center holes, zero dark ink borders!)
      // [shadedBody, softMid, lushMid, brightMid, sunlitLeaf, rimHighlight]
      const palettes = {
        foliage_maple_red: ['#942b28', '#b83c2e', '#d95738', '#ee7a44', '#f8a45c', '#ffd288'],
        foliage_frost_blue: ['#345c9c', '#487ec4', '#65a2e2', '#8cc4f4', '#bce0fc', '#eaf6ff'],
        foliage_sakura: ['#c4628c', '#de7fa8', '#f0a2c4', '#fac4dc', '#fde0ee', '#fff8fb'],
        foliage_pine: ['#285240', '#356a4e', '#48845c', '#639f6c', '#98c49e', '#dceef8'],
        foliage_emerald: ['#346c38', '#468642', '#62a44c', '#82be58', '#a8d868', '#d4ec8e'],
      };
      const pal = palettes[foliageKey] || palettes.foliage_emerald;

      // Delicate airy sunlit olive-brown branchlet twigs (thin, never creating a dark central hub)
      ctx.strokeStyle = foliageKey === 'foliage_frost_blue' ? 'rgba(92,118,156,0.52)' : 'rgba(116,90,64,0.52)';
      ctx.lineCap = 'round';
      for (let t = 0; t < 5; t++) {
        const a = (t / 5) * Math.PI * 2 + (rng() - 0.5) * 0.55;
        const rStart = 18 + rng() * 24;
        const rEnd = 105 + rng() * 72;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rStart, cy + Math.sin(a) * rStart);
        ctx.quadraticCurveTo(
          cx + Math.cos(a + 0.22) * rEnd * 0.54,
          cy + Math.sin(a + 0.22) * rEnd * 0.54,
          cx + Math.cos(a) * rEnd,
          cy + Math.sin(a) * rEnd
        );
        ctx.stroke();
      }

      // 112 soft painterly Ghibli micro-leaves clustered across 6 organic sub-sprigs (zero dark center!)
      const sprigs = [];
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * Math.PI * 2 + (rng() - 0.5) * 0.48;
        const dist = s === 0 ? 18 : 68 + rng() * 68;
        sprigs.push({
          x: cx + Math.cos(a) * dist,
          y: cy + Math.sin(a) * dist * 0.88,
          r: 62 + rng() * 34,
        });
      }

      const leafCount = foliageKey === 'foliage_pine' ? 124 : 112;
      for (let i = 0; i < leafCount; i++) {
        const sp = sprigs[i % sprigs.length];
        const ang = rng() * Math.PI * 2;
        const rad = Math.pow(rng(), 0.68) * sp.r;
        const lx = clamp(sp.x + Math.cos(ang) * rad, 34, sz - 34);
        const ly = clamp(sp.y + Math.sin(ang) * rad * 0.92, 34, sz - 34);
        const lightBias = clamp01((1.0 - ly / sz) * 0.56 + (1.0 - lx / sz) * 0.16 + rng() * 0.34);
        const ci = Math.min(pal.length - 1, Math.max(0, Math.floor(lightBias * pal.length)));
        const tipCol = pal[Math.min(pal.length - 1, ci + 1)];
        const baseCol = pal[ci];
        const rot = ang + (rng() - 0.5) * 0.9;

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        hctx.save();
        hctx.translate(lx, ly);
        hctx.rotate(rot);
        rctx.save();
        rctx.translate(lx, ly);
        rctx.rotate(rot);

        if (foliageKey === 'foliage_sakura' && i % 3 !== 0) {
          // Soft 5-petal watercolor sakura blossom cluster
          const pr = 11 + rng() * 9;
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2;
            const px = Math.cos(pa) * pr * 0.56;
            const py = Math.sin(pa) * pr * 0.56;
            ctx.fillStyle = p % 2 === 0 ? tipCol : baseCol;
            ctx.beginPath();
            ctx.ellipse(px, py, pr * 0.52, pr * 0.38, pa, 0, Math.PI * 2);
            ctx.fill();
            hctx.fillStyle = '#cfcfcf';
            hctx.beginPath();
            hctx.ellipse(px, py, pr * 0.52, pr * 0.38, pa, 0, Math.PI * 2);
            hctx.fill();
          }
          ctx.fillStyle = '#fff5cc';
          ctx.beginPath();
          ctx.arc(0, 0, pr * 0.24, 0, Math.PI * 2);
          ctx.fill();
        } else if (foliageKey === 'foliage_pine') {
          // Soft radiating micro-needle pine tufts
          const fLen = 18 + rng() * 14;
          ctx.strokeStyle = baseCol;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          for (let n = -3; n <= 3; n++) {
            const na = n * 0.24;
            ctx.beginPath();
            ctx.moveTo(0, 4);
            ctx.lineTo(Math.sin(na) * fLen, -Math.cos(na) * fLen);
            ctx.stroke();
          }
          hctx.fillStyle = '#bcbcbc';
          hctx.beginPath();
          hctx.ellipse(0, -fLen * 0.4, fLen * 0.55, fLen * 0.55, 0, 0, Math.PI * 2);
          hctx.fill();
        } else {
          // Soft organic Ghibli teardrop/oval micro-leaf (zero jagged teeth, zero black outline!)
          const rw = 10 + rng() * 11;
          const rh = 16 + rng() * 14;
          const lg = ctx.createLinearGradient(0, rh, 0, -rh);
          lg.addColorStop(0.0, baseCol);
          lg.addColorStop(1.0, tipCol);
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.moveTo(0, rh * 0.78);
          ctx.bezierCurveTo(rw * 0.96, rh * 0.32, rw * 0.92, -rh * 0.48, 0, -rh);
          ctx.bezierCurveTo(-rw * 0.92, -rh * 0.48, -rw * 0.96, rh * 0.32, 0, rh * 0.78);
          ctx.closePath();
          ctx.fill();

          hctx.fillStyle = lightBias > 0.6 ? '#dedede' : '#a6a6a6';
          hctx.beginPath();
          hctx.ellipse(0, 0, rw * 0.85, rh * 0.85, 0, 0, Math.PI * 2);
          hctx.fill();
        }

        rctx.fillStyle = lightBias > 0.6 ? '#808080' : '#9c9c9c';
        rctx.beginPath();
        rctx.ellipse(0, 0, 14, 14, 0, 0, Math.PI * 2);
        rctx.fill();

        ctx.restore();
        hctx.restore();
        rctx.restore();
      }

      const hField = canvasToHeightField(hC);
      const normalC = heightFieldToNormalCanvas(hField, sz, sz, 1.8, false);
      const mapTex = toTex(c, { repeat: false, srgb: true, linearFilter: false });
      attachPbrUserData(mapTex, {
        normalMap: toTex(normalC, { repeat: false, srgb: false, linearFilter: false }),
        roughnessMap: toTex(rC, { repeat: false, srgb: false, linearFilter: false }),
        normalScale: 0.42,
      });
      upgradeTexFromWebP(mapTex, EXTERNAL_PBR_MANIFEST.foliage[foliageKey], {
        repeat: false,
        srgb: true,
        linearFilter: false,
      });
      return mapTex;
    });
  }

  function foliageCluster(style = 'emerald') {
    return serratedLeafCluster(style);
  }

  // =========================================================================
  // 11b-2. GPT 2x2 Fluffy Branchless Foliage Cluster Atlas (512x512 fallback)
  // =========================================================================
  function resolveFoliageAtlasKey(kind = 'broadleaf') {
    const low = String(kind || 'broadleaf').trim().toLowerCase();
    if (
      low === 'sakura' ||
      low === 'cherry' ||
      low === 'blossom' ||
      low === 'pink' ||
      low === 'foliage_atlas_sakura_a'
    ) {
      return 'foliage_atlas_sakura_a';
    }
    if (
      low === 'shrub' ||
      low === 'bush' ||
      low === 'hedge' ||
      low === 'foliage_atlas_shrub_a'
    ) {
      return 'foliage_atlas_shrub_a';
    }
    if (
      low === 'pine' ||
      low === 'conifer' ||
      low === 'cedar' ||
      low === 'cypress' ||
      low === 'spruce' ||
      low === 'snowpine' ||
      low === 'needle' ||
      low === 'foliage_atlas_pine_a'
    ) {
      return 'foliage_atlas_pine_a';
    }
    if (
      low === 'willow' ||
      low === 'weeping' ||
      low === 'weepingwillow' ||
      low === 'frond' ||
      low === 'foliage_atlas_willow_a'
    ) {
      return 'foliage_atlas_willow_a';
    }
    return 'foliage_atlas_broadleaf_a';
  }

  function has2DCanvasSupport() {
    try {
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false;
      const probe = document.createElement('canvas');
      if (!probe || typeof probe.getContext !== 'function') return false;
      const ctx = probe.getContext('2d');
      return Boolean(ctx && typeof ctx.createImageData === 'function' && typeof ctx.putImageData === 'function');
    } catch (_) {
      return false;
    }
  }

  function makeLinearDataTex(data, w, h, { repeat = true, anisotropy = defaultAniso, srgb = false } = {}) {
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (srgb && 'SRGBColorSpace' in THREE) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if (!srgb && 'NoColorSpace' in THREE) {
      tex.colorSpace = THREE.NoColorSpace;
    }
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.flipY = false;
    tex.anisotropy = Math.min(8, Math.max(1, Number(anisotropy) || defaultAniso));
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  }

  function foliageAtlas(kind = 'broadleaf') {
    const assetKey = resolveFoliageAtlasKey(kind);
    return cached('foliageAtlas_' + assetKey, () => {
      const url = EXTERNAL_PBR_MANIFEST.foliage[assetKey];
      if (!has2DCanvasSupport()) {
        // Headless Node dry-run safe DataTexture fallback
        const pxMap = {
          foliage_atlas_sakura_a: [252, 214, 232, 255],
          foliage_atlas_shrub_a: [156, 204, 134, 255],
          foliage_atlas_pine_a: [128, 178, 146, 255],
          foliage_atlas_willow_a: [178, 224, 150, 255],
          foliage_atlas_broadleaf_a: [188, 224, 152, 255],
        };
        const px = new Uint8Array(pxMap[assetKey] || pxMap.foliage_atlas_broadleaf_a);
        const fallbackTex = makeLinearDataTex(px, 1, 1, { repeat: false, anisotropy: defaultAniso, srgb: true });
        fallbackTex.userData = {
          atlasGrid: [2, 2],
          atlasKey: assetKey,
          url,
          loaded: false,
          isFallback: true,
        };
        upgradeTexFromWebP(fallbackTex, url, {
          repeat: false,
          srgb: true,
          linearFilter: false,
        });
        return fallbackTex;
      }

      const sz = 512;
      const cell = sz * 0.5; // 2x2 quadrants (256x256 each)
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, sz, sz);

      const seed = assetKey.split('').reduce((acc, ch) => acc * 47 + ch.charCodeAt(0), 509);
      const rng = mulberry32(seed);

      // Luminous branchless Ghibli palettes designed for clean tint multiplication & file:// frame-0 readiness
      const palettes = {
        foliage_atlas_broadleaf_a: ['#6ea858', '#82be64', '#9cd474', '#b8e48c', '#d8f2ae', '#eefad2'],
        foliage_atlas_sakura_a: ['#d882a6', '#ea9ec0', '#f6bed8', '#fcd6e8', '#feeaf4', '#fff9fc'],
        foliage_atlas_shrub_a: ['#4b864a', '#5ea054', '#78ba64', '#98d078', '#b8e294', '#dcf2be'],
        foliage_atlas_pine_a: ['#467862', '#5b9276', '#74ac8c', '#93c8a0', '#b6dfa9', '#dbf2c6'],
        foliage_atlas_willow_a: ['#629e56', '#7bb864', '#98d074', '#b6e488', '#d4f2a6', '#eefbc8'],
      };
      const pal = palettes[assetKey] || palettes.foliage_atlas_broadleaf_a;

      const drawNeedleRosette = (cx, cy, needleCount, lenMin, lenMax, halfW, baseCol, tipCol, baseAngle) => {
        for (let n = 0; n < needleCount; n++) {
          const na = baseAngle + (n / needleCount) * Math.PI * 2 + (rng() - 0.5) * 0.34;
          const nLen = lerp(lenMin, lenMax, rng());
          const nw = halfW * (0.82 + rng() * 0.36);
          const bend = (rng() - 0.5) * nw * 2.1;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(na);
          const ng = ctx.createLinearGradient(0, 0, 0, -nLen);
          ng.addColorStop(0.0, baseCol);
          ng.addColorStop(0.68, tipCol);
          ng.addColorStop(1.0, tipCol);
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.moveTo(-nw * 0.72, 1.5);
          ctx.bezierCurveTo(-nw * 0.92 + bend * 0.4, -nLen * 0.38, -nw * 0.35 + bend, -nLen * 0.76, bend * 0.85, -nLen);
          ctx.bezierCurveTo(nw * 0.35 + bend, -nLen * 0.76, nw * 0.92 + bend * 0.4, -nLen * 0.38, nw * 0.72, 1.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      };

      const drawWillowLeaf = (lx, ly, rot, len, halfW, baseCol, tipCol) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        const lg = ctx.createLinearGradient(0, 0, 0, len);
        lg.addColorStop(0.0, baseCol);
        lg.addColorStop(0.62, tipCol);
        lg.addColorStop(1.0, tipCol);
        ctx.fillStyle = lg;
        const curve = (rng() - 0.5) * halfW * 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(halfW * 1.12, len * 0.24, halfW * 0.86 + curve * 0.5, len * 0.68, curve, len);
        ctx.bezierCurveTo(-halfW * 0.86 + curve * 0.5, len * 0.68, -halfW * 1.12, len * 0.24, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      for (let qy = 0; qy < 2; qy++) {
        for (let qx = 0; qx < 2; qx++) {
          const ox = qx * cell;
          const oy = qy * cell;
          const qcx = ox + cell * 0.5;
          const qcy = oy + cell * 0.5;
          const minX = ox + 16;
          const maxX = ox + cell - 16;
          const minY = oy + 16;
          const maxY = oy + cell - 16;

          ctx.save();
          ctx.beginPath();
          ctx.rect(ox + 2, oy + 2, cell - 4, cell - 4);
          ctx.clip();

          if (assetKey === 'foliage_atlas_pine_a') {
            // 2x2 Fluffy branchless pine/cedar needle puff clusters (layered bottom-to-top rosettes)
            const lobeCount = 6;
            const lobes = [];
            for (let l = 0; l < lobeCount; l++) {
              const ang = (l / lobeCount) * Math.PI * 2 + (qx * 0.55 + qy * 0.92) + (rng() - 0.5) * 0.42;
              const dist = l === 0 ? 8 : 30 + rng() * 34;
              lobes.push({
                x: qcx + Math.cos(ang) * dist * 1.12,
                y: qcy + Math.sin(ang) * dist * 0.78 + (l === 0 ? -4 : 2),
                rx: 42 + rng() * 18,
                ry: 28 + rng() * 14,
              });
            }

            // Pass 1: Soft pine-core shadow volume rosettes (zero dark holes, zero twigs)
            for (let i = 0; i < 22; i++) {
              const lb = lobes[i % lobes.length];
              const a = rng() * Math.PI * 2;
              const r = Math.pow(rng(), 0.72);
              const px = clamp(lb.x + Math.cos(a) * lb.rx * r * 0.85, minX + 12, maxX - 12);
              const py = clamp(lb.y + Math.sin(a) * lb.ry * r * 0.85 + 6, minY + 12, maxY - 12);
              const ci = Math.min(2, Math.floor(rng() * 2.2));
              drawNeedleRosette(px, py, 8, 15, 24, 2.5, pal[ci], pal[ci + 1], rng() * Math.PI * 2);
            }

            // Pass 2: Layered radiating conifer needle clusters sorted bottom-to-top for painterly depth
            const clusters = [];
            for (let i = 0; i < 40; i++) {
              const lb = lobes[i % lobes.length];
              const a = rng() * Math.PI * 2;
              const r = Math.pow(rng(), 0.62);
              const px = clamp(lb.x + Math.cos(a) * lb.rx * r, minX + 10, maxX - 10);
              const py = clamp(lb.y + Math.sin(a) * lb.ry * r, minY + 10, maxY - 10);
              clusters.push({ x: px, y: py });
            }
            clusters.sort((a, b) => b.y - a.y);

            for (let i = 0; i < clusters.length; i++) {
              const cl = clusters[i];
              const relY = (cl.y - oy) / cell;
              const relX = (cl.x - ox) / cell;
              const lightBias = clamp01((1.0 - relY) * 0.64 + (1.0 - relX) * 0.14 + rng() * 0.24);
              const ci = Math.min(pal.length - 2, Math.max(0, Math.floor(lightBias * (pal.length - 1))));
              drawNeedleRosette(
                cl.x,
                cl.y,
                7 + (i % 3),
                14,
                25,
                2.05,
                pal[ci],
                pal[Math.min(pal.length - 1, ci + 1)],
                rng() * Math.PI * 2
              );
            }

            // Pass 3: Sunlit frost-mint crown needle tips along upper puff silhouette
            for (let i = 0; i < 12; i++) {
              const lb = lobes[i % lobes.length];
              const px = clamp(lb.x + (rng() - 0.5) * 64, minX + 14, maxX - 14);
              const py = clamp(qcy - 12 - rng() * 48, minY + 12, qcy + 8);
              drawNeedleRosette(px, py, 6, 11, 19, 1.75, pal[3], pal[5], -Math.PI * 0.18 + (rng() - 0.5) * 0.65);
            }
          } else if (assetKey === 'foliage_atlas_willow_a') {
            // 2x2 Weeping willow hanging frond curtains (delicate leaf tendrils, strictly branchless)
            const strandCount = 8;
            const swaySign = qx === 0 ? 1 : -1;
            const windAmt = (12 + qy * 7) * swaySign;

            // Pass 1: Soft upper crown willow foliage cushion anchoring the curtain top
            for (let i = 0; i < 18; i++) {
              const tx = clamp(qcx + (rng() - 0.5) * 116, minX + 12, maxX - 12);
              const ty = clamp(oy + 24 + rng() * 52, minY + 6, oy + 86);
              const ci = Math.min(pal.length - 2, 1 + Math.floor(rng() * 3));
              drawWillowLeaf(tx, ty, (rng() - 0.5) * 0.62, 18 + rng() * 11, 3.6 + rng() * 1.1, pal[ci], pal[ci + 1]);
            }

            // Pass 2: 8 cascading weeping willow tendrils with paired lanceolate leaves
            for (let s = 0; s < strandCount; s++) {
              const sf = strandCount > 1 ? s / (strandCount - 1) : 0.5;
              const archBias = 1.0 - Math.abs(sf * 2 - 1);
              const x0 = ox + 36 + sf * (cell - 72) + (rng() - 0.5) * 8;
              const y0 = oy + 18 + (1.0 - archBias) * 18 + rng() * 10;
              const x2 = clamp(x0 + windAmt * (0.7 + rng() * 0.65) + (sf - 0.5) * 26, minX + 8, maxX - 8);
              const y2 = clamp(oy + cell - 22 - (1.0 - archBias) * 24 - rng() * 18, oy + 148, maxY - 6);
              const x1 = (x0 + x2) * 0.5 + windAmt * 0.35 + (rng() - 0.5) * 10;
              const y1 = (y0 + y2) * 0.46;

              // Delicate translucent tender-green rachis (tapered ribbon polygon, zero dark woody stems)
              ctx.fillStyle = 'rgba(136,192,102,0.72)';
              ctx.beginPath();
              ctx.moveTo(x0 - 1.4, y0);
              ctx.bezierCurveTo(x1 - 1.0, y1, x2 - 0.5, (y1 + y2) * 0.5, x2 - 0.35, y2);
              ctx.lineTo(x2 + 0.35, y2);
              ctx.bezierCurveTo(x2 + 0.5, (y1 + y2) * 0.5, x1 + 1.0, y1, x0 + 1.4, y0);
              ctx.closePath();
              ctx.fill();

              const leafPairs = 14 + (s % 3);
              for (let k = 0; k < leafPairs; k++) {
                const t = 0.05 + (k / (leafPairs - 1)) * 0.90;
                const mt = 1.0 - t;
                const px = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
                const py = mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
                const tx = 2 * mt * (x1 - x0) + 2 * t * (x2 - x1);
                const ty = 2 * mt * (y1 - y0) + 2 * t * (y2 - y1);
                const tangentAng = Math.atan2(ty, tx) - Math.PI * 0.5;

                const side = (k + s) % 2 === 0 ? 1 : -1;
                const splay = side * (0.26 + rng() * 0.34);
                const relY = (py - oy) / cell;
                const lightBias = clamp01((1.0 - relY) * 0.48 + (1.0 - Math.abs(sf - 0.42)) * 0.20 + rng() * 0.32);
                const ci = Math.min(pal.length - 2, Math.max(0, Math.floor(lightBias * (pal.length - 1))));
                const lLen = lerp(24, 15, t * 0.65) + rng() * 6;
                const lHalfW = lerp(3.8, 2.4, t * 0.65) + rng() * 0.8;

                drawWillowLeaf(
                  clamp(px, minX + 4, maxX - 4),
                  clamp(py, minY + 2, maxY - 12),
                  tangentAng + splay,
                  lLen,
                  lHalfW,
                  pal[ci],
                  pal[Math.min(pal.length - 1, ci + 1)]
                );

                // Secondary subtle opposite flutter leaf for full lush willow curtain silhouette
                if (k % 2 === 0) {
                  drawWillowLeaf(
                    clamp(px, minX + 4, maxX - 4),
                    clamp(py + 2, minY + 2, maxY - 12),
                    tangentAng - splay * 0.85,
                    lLen * 0.84,
                    lHalfW * 0.86,
                    pal[Math.max(0, ci - 1)],
                    pal[ci]
                  );
                }
              }
            }
          } else {
            // 5-6 overlapping fluffy cloud sub-lobes per quadrant (strictly branchless!)
            const lobeCount = assetKey === 'foliage_atlas_shrub_a' ? 6 : 5;
            const lobes = [];
            for (let l = 0; l < lobeCount; l++) {
              const ang = (l / lobeCount) * Math.PI * 2 + (qx * 0.7 + qy * 1.1) + (rng() - 0.5) * 0.55;
              const dist = l === 0 ? 10 : 34 + rng() * 34;
              lobes.push({
                x: qcx + Math.cos(ang) * dist,
                y: qcy + Math.sin(ang) * dist * 0.90,
                r: 36 + rng() * 20,
              });
            }

            const leafCount = assetKey === 'foliage_atlas_shrub_a' ? 68 : 58;
            for (let i = 0; i < leafCount; i++) {
              const lb = lobes[i % lobes.length];
              const ang = rng() * Math.PI * 2;
              const rad = Math.pow(rng(), 0.65) * lb.r;
              const lx = clamp(lb.x + Math.cos(ang) * rad, minX, maxX);
              const ly = clamp(lb.y + Math.sin(ang) * rad * 0.94, minY, maxY);
              const relY = (ly - oy) / cell;
              const relX = (lx - ox) / cell;
              const lightBias = clamp01((1.0 - relY) * 0.58 + (1.0 - relX) * 0.16 + rng() * 0.30);
              const ci = Math.min(pal.length - 1, Math.max(0, Math.floor(lightBias * pal.length)));
              const baseCol = pal[ci];
              const tipCol = pal[Math.min(pal.length - 1, ci + 1)];
              const rot = ang + (rng() - 0.5) * 1.05;

              ctx.save();
              ctx.translate(lx, ly);
              ctx.rotate(rot);

              if (assetKey === 'foliage_atlas_sakura_a') {
                // Fluffy 5-petal sakura blossom puff (zero twigs)
                const pr = 9 + rng() * 8;
                for (let p = 0; p < 5; p++) {
                  const pa = (p / 5) * Math.PI * 2;
                  const px = Math.cos(pa) * pr * 0.54;
                  const py = Math.sin(pa) * pr * 0.54;
                  ctx.fillStyle = p % 2 === 0 ? tipCol : baseCol;
                  ctx.beginPath();
                  ctx.ellipse(px, py, pr * 0.52, pr * 0.37, pa, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.fillStyle = '#fff5cc';
                ctx.beginPath();
                ctx.arc(0, 0, pr * 0.22, 0, Math.PI * 2);
                ctx.fill();
              } else {
                // Soft rounded painterly micro-leaf puff (zero stems/branches)
                const rw = (assetKey === 'foliage_atlas_shrub_a' ? 8 : 10) + rng() * 8;
                const rh = (assetKey === 'foliage_atlas_shrub_a' ? 11 : 14) + rng() * 10;
                const lg = ctx.createLinearGradient(0, rh, 0, -rh);
                lg.addColorStop(0.0, baseCol);
                lg.addColorStop(1.0, tipCol);
                ctx.fillStyle = lg;
                ctx.beginPath();
                ctx.moveTo(0, rh * 0.72);
                ctx.bezierCurveTo(rw * 0.98, rh * 0.34, rw * 0.95, -rh * 0.44, 0, -rh);
                ctx.bezierCurveTo(-rw * 0.95, -rh * 0.44, -rw * 0.98, rh * 0.34, 0, rh * 0.72);
                ctx.closePath();
                ctx.fill();
              }
              ctx.restore();
            }

            // Subtle porcelain-cream wildflower buds on shrub quadrant crown
            if (assetKey === 'foliage_atlas_shrub_a') {
              for (let f = 0; f < 5; f++) {
                const fx = clamp(qcx + (rng() - 0.5) * 116, minX + 12, maxX - 12);
                const fy = clamp(qcy + (rng() - 0.5) * 102, minY + 12, maxY - 12);
                ctx.fillStyle = f % 2 === 0 ? '#fffaf0' : '#fde8f2';
                ctx.beginPath();
                ctx.arc(fx, fy, 4.2 + rng() * 2.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
          ctx.restore();
        }
      }

      const mapTex = toTex(c, { repeat: false, srgb: true, linearFilter: false });
      mapTex.userData = Object.assign({}, mapTex.userData, {
        atlasGrid: [2, 2],
        atlasKey: assetKey,
      });
      upgradeTexFromWebP(mapTex, url, {
        repeat: false,
        srgb: true,
        linearFilter: false,
      });
      return mapTex;
    });
  }

  // =========================================================================
  // 11b-3. Fully Offline AAA Real-Time Water Maps Singleton (Zero Network!)
  //   - normalA     (512x512 Linear Repeat aniso=8): Mid-freq wind swell + cross gravity waves
  //   - normalB     (512x512 Linear Repeat aniso=8): 4-6 octave high-freq capillary ripples
  //   - causticFoam (512x512 Linear Repeat aniso=4):
  //       R = seamless periodic Voronoi caustic web A
  //       G = seamless 37-deg rotated (Pythagorean 3-4-5 lattice) phase-shifted caustic web B
  //       B = multi-freq periodic FBM + cellular pore erosion organic shore foam lace
  //       A = high-freq micro-facet gold sparkle glint mask for GGX specular jitter
  // =========================================================================
  function waterMaps() {
    return cached('waterMaps_singleton', () => {
      const sz = 512;
      const invSz = 1 / sz;
      const twoPi = Math.PI * 2;
      const total = sz * sz;
      const useCanvas = has2DCanvasSupport();

      // 1. normalA heightfield: mid-frequency wind waves + intersecting gravity swells
      const hA = new Float32Array(total);
      const warpAX = createPeriodicNoiseGrid(8, 8, 71011).sample;
      const warpAY = createPeriodicNoiseGrid(8, 8, 71147).sample;
      const fbmA = createPeriodicFBM(8, 8, 4, 0.52, 71209, false);
      const ridgedA = createPeriodicFBM(16, 16, 3, 0.50, 71341, true);

      // 2. normalB heightfield: 4-6 octave high-frequency capillary micro-ripples
      const hB = new Float32Array(total);
      const fbmB = createPeriodicFBM(16, 16, 5, 0.54, 72019, false);
      const ridgedB = createPeriodicFBM(32, 32, 4, 0.50, 72137, true);
      const microB = createPeriodicNoiseGrid(128, 128, 72251).sample;

      for (let y = 0; y < sz; y++) {
        const v = y * invSz;
        const row = y * sz;
        for (let x = 0; x < sz; x++) {
          const u = x * invSz;

          // Domain-warped seamless integer-harmonic gravity waves (strictly periodic on [0,1)^2)
          const wx = (warpAX(u, v) - 0.5) * 1.15;
          const wy = (warpAY(u, v) - 0.5) * 1.15;
          const sw1 = Math.sin(twoPi * (3 * u + 1 * v) + wx) * 0.20;
          const sw2 = Math.cos(twoPi * (-2 * u + 4 * v) + wy) * 0.17;
          const sw3 = Math.sin(twoPi * (5 * u - 3 * v) + wx * 0.7) * 0.12;
          const sw4 = Math.cos(twoPi * (1 * u + 6 * v) - wy * 0.65) * 0.09;
          const fA = fbmA(u, v);
          const rA = ridgedA(u, v);
          hA[row + x] = clamp01(0.5 + (sw1 + sw2 + sw3 + sw4) * 0.42 + (fA - 0.5) * 0.44 + (rA - 0.5) * 0.24);

          // High-frequency multi-octave capillary ripple field
          const cap1 = Math.sin(twoPi * (9 * u + 7 * v) + wy * 0.85) * 0.13;
          const cap2 = Math.cos(twoPi * (-11 * u + 8 * v) - wx * 0.85) * 0.11;
          const cap3 = Math.sin(twoPi * (15 * u - 13 * v)) * 0.08;
          const fB = fbmB(u, v);
          const rB = ridgedB(u, v);
          const mB = microB(u, v);
          hB[row + x] = clamp01(0.5 + (cap1 + cap2 + cap3) * 0.40 + (fB - 0.5) * 0.46 + (rB - 0.5) * 0.22 + (mB - 0.5) * 0.04);
        }
      }

      let normalA;
      let normalB;
      if (useCanvas) {
        const cA = heightFieldToNormalCanvas(hA, sz, sz, 4.2, true);
        const cB = heightFieldToNormalCanvas(hB, sz, sz, 4.8, true);
        normalA = toTex(cA, { repeat: true, srgb: false, anisotropy: 8 });
        normalB = toTex(cB, { repeat: true, srgb: false, anisotropy: 8 });
      } else {
        const bytesA = heightFieldToNormalRgba(hA, sz, sz, 4.2, true);
        const bytesB = heightFieldToNormalRgba(hB, sz, sz, 4.8, true);
        normalA = makeLinearDataTex(bytesA, sz, sz, { repeat: true, anisotropy: 8, srgb: false });
        normalB = makeLinearDataTex(bytesB, sz, sz, { repeat: true, anisotropy: 8, srgb: false });
      }

      // 3. causticFoam (512x512 RGBA Linear DataTexture: preserves exact unpremultiplied R/G/B/A)
      const cfBytes = new Uint8Array(total * 4);

      // Channel R: Seamless 9x9 periodic 3x3 Voronoi caustic web A
      const nA = 9;
      const jxA = new Float32Array(nA * nA);
      const jyA = new Float32Array(nA * nA);
      for (let cy = 0; cy < nA; cy++) {
        for (let cx = 0; cx < nA; cx++) {
          const idx = cy * nA + cx;
          jxA[idx] = 0.14 + hash2i(cx, cy, 73013) * 0.72;
          jyA[idx] = 0.14 + hash2i(cx, cy, 73097) * 0.72;
        }
      }

      // Channel G: Exact seamless 36.87-deg (~37 deg) Pythagorean 3-4-5 rotated periodic Voronoi B
      // Lattice map: (sx, sy) = (8u - 6v, 6u + 8v); torus invariant hash: (4*gx + 3*gy) mod 50, (-3*gx + 4*gy) mod 50
      const modB = 50;
      const jxB = new Float32Array(modB * modB);
      const jyB = new Float32Array(modB * modB);
      for (let q = 0; q < modB; q++) {
        for (let p = 0; p < modB; p++) {
          const idx = q * modB + p;
          jxB[idx] = 0.14 + hash2i(p, q, 73309) * 0.72;
          jyB[idx] = 0.14 + hash2i(p, q, 73421) * 0.72;
        }
      }

      // Channel B: Organic shore foam lace (multi-freq periodic FBM + 12x12 cellular pore erosion)
      const foamFbm = createPeriodicFBM(8, 8, 4, 0.56, 73607, false);
      const foamFine = createPeriodicFBM(24, 24, 3, 0.54, 73751, false);
      const nFoam = 12;
      const jxF = new Float32Array(nFoam * nFoam);
      const jyF = new Float32Array(nFoam * nFoam);
      for (let cy = 0; cy < nFoam; cy++) {
        for (let cx = 0; cx < nFoam; cx++) {
          const idx = cy * nFoam + cx;
          jxF[idx] = 0.12 + hash2i(cx, cy, 73849) * 0.76;
          jyF[idx] = 0.12 + hash2i(cx, cy, 73939) * 0.76;
        }
      }

      // Channel A: High-frequency micro-facet gold sparkle glint mask
      const spGridA = createPeriodicNoiseGrid(64, 64, 74017).sample;
      const spGridB = createPeriodicNoiseGrid(128, 128, 74159).sample;

      for (let y = 0; y < sz; y++) {
        const v = y * invSz;
        const row = y * sz;
        for (let x = 0; x < sz; x++) {
          const u = x * invSz;

          // R: Voronoi caustic web A
          const ax = u * nA;
          const ay = v * nA;
          const aix = Math.floor(ax);
          const aiy = Math.floor(ay);
          const afx = ax - aix;
          const afy = ay - aiy;
          let d1A = 1e9;
          let d2A = 1e9;
          for (let oy = -1; oy <= 1; oy++) {
            const gy = ((aiy + oy) % nA + nA) % nA;
            const rowOff = gy * nA;
            for (let ox = -1; ox <= 1; ox++) {
              const gx = ((aix + ox) % nA + nA) % nA;
              const idx = rowOff + gx;
              const dx = ox + jxA[idx] - afx;
              const dy = oy + jyA[idx] - afy;
              const dSq = dx * dx + dy * dy;
              if (dSq < d1A) {
                d2A = d1A;
                d1A = dSq;
              } else if (dSq < d2A) {
                d2A = dSq;
              }
            }
          }
          const edgeA = clamp01(1.0 - (Math.sqrt(d2A) - Math.sqrt(d1A)) * 2.4);
          const causticA = Math.pow(edgeA, 3.2);

          // G: 37-deg rotated phase-shifted Voronoi caustic web B (strictly periodic!)
          const bx = 8.0 * u - 6.0 * v + 0.37;
          const by = 6.0 * u + 8.0 * v + 0.61;
          const bix = Math.floor(bx);
          const biy = Math.floor(by);
          const bfx = bx - bix;
          const bfy = by - biy;
          let d1B = 1e9;
          let d2B = 1e9;
          for (let oy = -1; oy <= 1; oy++) {
            const gy = biy + oy;
            for (let ox = -1; ox <= 1; ox++) {
              const gx = bix + ox;
              const pKey = ((4 * gx + 3 * gy) % modB + modB) % modB;
              const qKey = ((-3 * gx + 4 * gy) % modB + modB) % modB;
              const idx = qKey * modB + pKey;
              const dx = ox + jxB[idx] - bfx;
              const dy = oy + jyB[idx] - bfy;
              const dSq = dx * dx + dy * dy;
              if (dSq < d1B) {
                d2B = d1B;
                d1B = dSq;
              } else if (dSq < d2B) {
                d2B = dSq;
              }
            }
          }
          const edgeB = clamp01(1.0 - (Math.sqrt(d2B) - Math.sqrt(d1B)) * 2.4);
          const causticB = Math.pow(edgeB, 3.2);

          // B: Multi-freq FBM + cellular pore erosion shore foam lace
          const fxCoord = u * nFoam;
          const fyCoord = v * nFoam;
          const fix = Math.floor(fxCoord);
          const fiy = Math.floor(fyCoord);
          const ffx = fxCoord - fix;
          const ffy = fyCoord - fiy;
          let d1F = 1e9;
          for (let oy = -1; oy <= 1; oy++) {
            const gy = ((fiy + oy) % nFoam + nFoam) % nFoam;
            const rowOff = gy * nFoam;
            for (let ox = -1; ox <= 1; ox++) {
              const gx = ((fix + ox) % nFoam + nFoam) % nFoam;
              const idx = rowOff + gx;
              const dx = ox + jxF[idx] - ffx;
              const dy = oy + jyF[idx] - ffy;
              const dSq = dx * dx + dy * dy;
              if (dSq < d1F) d1F = dSq;
            }
          }
          const cellF1 = Math.sqrt(d1F);
          const poreWeb = smoothstep(0.16, 0.58, cellF1);
          const fbmVal = foamFbm(u, v);
          const fineVal = foamFine(u, v);
          const foamLace = clamp01(fbmVal * 0.48 + poreWeb * 0.46 + (fineVal - 0.5) * 0.34);

          // A: High-frequency micro-facet sparkle glint mask
          const rawSp = spGridA(u, v) * 0.38 + spGridB(u, v) * 0.38 + hash2i(x, y, 74293) * 0.24;
          const sparkle = clamp01(0.10 + 0.90 * Math.pow(clamp01((rawSp - 0.26) / 0.74), 2.15));

          const p = (row + x) << 2;
          cfBytes[p] = (causticA * 255 + 0.5) | 0;
          cfBytes[p + 1] = (causticB * 255 + 0.5) | 0;
          cfBytes[p + 2] = (foamLace * 255 + 0.5) | 0;
          cfBytes[p + 3] = (sparkle * 255 + 0.5) | 0;
        }
      }

      const causticFoam = makeLinearDataTex(cfBytes, sz, sz, {
        repeat: true,
        anisotropy: Math.min(4, defaultAniso),
        srgb: false,
      });

      return {
        normalA,
        normalB,
        causticFoam,
      };
    });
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
    const parsedSeed = seed === null || seed === undefined || seed === '' ? 1 : Number(seed);
    const intSeed = Number.isFinite(parsedSeed) ? Math.floor(parsedSeed) : 1;
    const dukeNum = ((((intSeed - 1) % 6) + 6) % 6) + 1;
    const idx = dukeNum - 1;
    const artKey = 'portrait_duke_' + dukeNum;
    return cached('portrait_v2_' + dukeNum, () => {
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

      // Paired satin oil-varnish roughness + shared museum canvas-weave normal (upgrades to oil_canvas_n.webp)
      const rC = makeCanvas(256, 320);
      const rctx = rC.getContext('2d');
      rctx.fillStyle = '#686868'; // satin antique oil varnish (~0.41)
      rctx.fillRect(0, 0, 256, 320);
      rctx.strokeStyle = '#3d3d3d'; // gleaming gilded frame (~0.24)
      rctx.lineWidth = 11;
      rctx.strokeRect(5.5, 5.5, 245, 309);

      const mapTex = toTex(c, { repeat: false, srgb: true, linearFilter: false });
      const normalTex = getOilCanvasNormalTex();
      const roughTex = toTex(rC, { repeat: false, srgb: false, linearFilter: false });
      const portraitAsset = EXTERNAL_ART_MANIFEST.paintings[artKey];
      attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        artKey,
        normalScale: 0.48,
      });
      upgradeTexFromWebP(mapTex, portraitAsset.map, { repeat: false, srgb: true, linearFilter: false });
      return mapTex;
    });
  }

  // =========================================================================
  // 13b. Safe Whitelisted Museum Oil Painting / Mural / Tapestry Art Loader
  //      Strictly whitelisted (zero 404 probes) with painterly fallback canvas
  // =========================================================================
  function buildProceduralOilNormalCanvas() {
    const sz = 256;
    const hC = makeCanvas(sz, sz);
    const hctx = hC.getContext('2d');
    hctx.fillStyle = '#7c7c7c';
    hctx.fillRect(0, 0, sz, sz);
    hctx.fillStyle = 'rgba(170,170,170,0.28)';
    for (let y = 0; y < sz; y += 3) hctx.fillRect(0, y, sz, 1);
    for (let x = 0; x < sz; x += 3) hctx.fillRect(x, 0, 1, sz);
    return heightFieldToNormalCanvas(canvasToHeightField(hC), sz, sz, 1.8, false);
  }

  function getProceduralOilNormalTex() {
    return cached('_artNormal_oil_canvas_procedural', () => {
      return toTex(buildProceduralOilNormalCanvas(), { repeat: false, srgb: false, linearFilter: false });
    });
  }

  function getOilCanvasNormalTex() {
    return cached('_artNormal_oil_canvas', () => {
      const tex = toTex(buildProceduralOilNormalCanvas(), { repeat: false, srgb: false, linearFilter: false });
      return upgradeTexFromWebP(tex, EXTERNAL_ART_MANIFEST.normals.oil_canvas_n, {
        repeat: false,
        srgb: false,
        linearFilter: false,
      });
    });
  }

  function getTapestryArtNormalTex() {
    return cached('_artNormal_tapestry_art', () => {
      const { heightCanvas, normalStrength } = buildPbrSurfaceCanvases('tapestry');
      const normalC = heightFieldToNormalCanvas(canvasToHeightField(heightCanvas), heightCanvas.width, heightCanvas.height, normalStrength, false);
      const tex = toTex(normalC, { repeat: false, srgb: false, linearFilter: false });
      return upgradeTexFromWebP(tex, EXTERNAL_ART_MANIFEST.normals.painting_gallery_tapestry_n, {
        repeat: false,
        srgb: false,
        linearFilter: false,
      });
    });
  }

  function buildArtFallbackCanvas(key) {
    const w = 512;
    const h = 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const k = String(key || 'fallback').toLowerCase();
    const seed = k.split('').reduce((acc, ch) => acc * 37 + ch.charCodeAt(0), 617);
    const rng = mulberry32(seed);

    const palettes = {
      painting_chapel_sacred_1: ['#182850', '#315498', '#d4b468', '#f8ecc4'],
      painting_chapel_sacred_2: ['#1e2646', '#4260a4', '#dfbf72', '#fff4d4'],
      mural_septem_montes: ['#2c4d84', '#74a2d4', '#dcecf8', '#f6f9ff'],
      easel_garden_watercolor: ['#8ec4e8', '#c6e2c0', '#f6e4b8', '#e69db2'],
      painting_nursery_lullaby: ['#162858', '#3c62a8', '#c8dff6', '#f7e6bc'],
      painting_family_infancy: ['#243a68', '#6884b4', '#e8d8be', '#f7e6c4'],
      painting_sisters_childhood: ['#263e6c', '#5a7ec0', '#e2ebf8', '#f5dfa8'],
      painting_sisters_trio: ['#203664', '#4e74b8', '#dbe8f8', '#f2d9a2'],
      painting_gallery_alpine: ['#2e5894', '#7ca8d8', '#dcecf8', '#f6fbff'],
      painting_gallery_seascape: ['#1e4e88', '#4688c6', '#a8dcf4', '#eef8ff'],
      painting_gallery_stilllife: ['#241c18', '#523b2c', '#c88c48', '#f2d8a4'],
      painting_gallery_starchart: ['#0d1a38', '#1a3572', '#6ea4ec', '#f0d286'],
      painting_gallery_tapestry: ['#182e5c', '#2a4a8a', '#cfa958', '#f2e0ac'],
    };
    const pal = palettes[k] || ['#1c3464', '#4b78b8', '#d4e4f6', '#f2d48c'];

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, pal[0]);
    bg.addColorStop(0.52, pal[1]);
    bg.addColorStop(0.84, pal[2]);
    bg.addColorStop(1, pal[3]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Painterly light wash & focal motif
    const halo = ctx.createRadialGradient(w * 0.5, h * 0.38, 12, w * 0.5, h * 0.42, w * 0.44);
    halo.addColorStop(0, 'rgba(255,248,228,0.44)');
    halo.addColorStop(1, 'rgba(255,248,228,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    if (k === 'mural_septem_montes' || k === 'painting_gallery_alpine') {
      ctx.fillStyle = 'rgba(28,48,84,0.55)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i <= 7; i++) {
        const px = (i / 7) * w;
        const py = h * (i % 2 === 1 ? 0.34 + (rng() - 0.5) * 0.08 : 0.62);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    } else if (k === 'painting_chapel_sacred_1' || k === 'painting_chapel_sacred_2') {
      // Sacred silver-gold Gothic arch halo & starlily crest fallback
      ctx.strokeStyle = 'rgba(244,218,142,0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.42, w * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,248,220,0.85)';
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
        const rr = i % 2 === 0 ? w * 0.20 : w * 0.07;
        const sx = w * 0.5 + Math.cos(a) * rr;
        const sy = h * 0.42 + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    } else if (k === 'easel_garden_watercolor') {
      // Soft painterly garden chateau & rose meadow watercolor fallback
      ctx.fillStyle = '#5c8c58';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.quadraticCurveTo(w * 0.35, h * 0.54, w, h * 0.62);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8f6f0';
      ctx.fillRect(w * 0.34, h * 0.34, w * 0.32, h * 0.26);
      ctx.fillStyle = '#254a8a';
      ctx.beginPath();
      ctx.moveTo(w * 0.30, h * 0.35);
      ctx.lineTo(w * 0.50, h * 0.18);
      ctx.lineTo(w * 0.70, h * 0.35);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f4a4be' : '#ffe8a8';
        ctx.beginPath();
        ctx.arc(rng() * w, h * (0.64 + rng() * 0.3), 7 + rng() * 10, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (k === 'painting_gallery_starchart') {
      ctx.strokeStyle = 'rgba(240,210,134,0.68)';
      ctx.lineWidth = 2;
      const minD = Math.min(w, h);
      for (const frac of [0.15, 0.26, 0.37]) {
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, minD * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 64; i++) {
        ctx.fillStyle = 'rgba(255,248,215,0.8)';
        ctx.beginPath();
        ctx.arc(rng() * w, rng() * h, 1 + rng() * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (k === 'painting_gallery_tapestry') {
      ctx.strokeStyle = 'rgba(232,196,112,0.55)';
      ctx.fillStyle = 'rgba(232,196,112,0.22)';
      ctx.lineWidth = 2.5;
      drawDamaskMotif(ctx, w * 0.5, h * 0.5, 1.9);
    }

    // Subtle woven linen canvas sheen + gilded museum inner trim
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    ctx.strokeStyle = 'rgba(232,196,104,0.58)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    return c;
  }

  function buildHeraldryFallbackCanvas(key) {
    const k = String(key || 'crest_vesteria_master').trim().toLowerCase();
    const isBanner = k.startsWith('banner_');
    const w = 512;
    const h = isBanner ? 1024 : 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    // Pure symbolic heraldry only: 10 banners + 5 crests (1:1 aligned with EXTERNAL_ART_MANIFEST.heraldry)
    const paletteMap = {
      // Vesteria Family
      crest_vesteria_master: ['#11255c', '#1c4498', '#e8c776', '#a8dcff', 'starfrost'],
      banner_vesteria_hallway: ['#12265e', '#1c4294', '#e8c776', '#9cd4ff', 'starfrost'],
      banner_vesteria_chapel: ['#162866', '#2650aa', '#ecd084', '#c4ecff', 'chapel_star'],
      crest_vesteria_study: ['#1a2954', '#2c4484', '#e4c272', '#b6dcff', 'tome'],
      // St. Asra Academy
      banner_asra_grand: ['#0e1f52', '#193782', '#ecc974', '#b8e2ff', 'asra_crown'],
      banner_asra_water: ['#0d2e68', '#1b64b8', '#e6c878', '#8ce6ff', 'water'],
      banner_asra_ice: ['#102c62', '#2672c6', '#eae0b8', '#c6f4ff', 'ice'],
      banner_asra_combat: ['#2b183a', '#642442', '#ebb962', '#ffd898', 'swords'],
      banner_asra_dorm: ['#172852', '#2d4c8a', '#e4c67c', '#c8e4ff', 'moon'],
      // Territory / Guild / Factions
      crest_adventurer_guild: ['#1b2a46', '#2e4a72', '#e8be64', '#98d8ff', 'compass'],
      banner_chenglan_town: ['#133a6e', '#2466ae', '#ead086', '#b8ecff', 'town_bridge'],
      banner_royal_capital: ['#15245c', '#24429a', '#f2cf72', '#d4ecff', 'asra_crown'],
      banner_wind_altar: ['#12385e', '#266ca8', '#ecd488', '#baf0ff', 'compass'],
      crest_jikan_teahouse: ['#283648', '#425b6e', '#e8c882', '#f6dce4', 'teacup'],
      crest_royal_capital: ['#15245c', '#24429a', '#f2cf72', '#d4ecff', 'asra_crown'],
    };
    const [bgDark, bgMid, gold, iceAccent, motif] = paletteMap[k] || ['#12265e', '#1c4294', '#e8c776', '#a8dcff', 'starfrost'];

    // Background rich gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, bgDark);
    bgGrad.addColorStop(0.48, bgMid);
    bgGrad.addColorStop(1, bgDark);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle fabric vignette & center radiance
    const cx = w * 0.5;
    const cy = isBanner ? h * 0.42 : h * 0.5;
    const rad = Math.min(w, h) * 0.42;
    const vig = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, Math.max(w, h) * 0.65);
    vig.addColorStop(0, 'rgba(255,244,210,0.14)');
    vig.addColorStop(0.7, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,8,20,0.44)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Subtle damask linen surface weave
    if (isBanner) {
      ctx.strokeStyle = 'rgba(240,214,144,0.12)';
      ctx.lineWidth = 1.6;
      for (let gy = 48; gy < h - 48; gy += 64) {
        for (let gx = 48; gx < w - 32; gx += 64) {
          ctx.beginPath();
          ctx.moveTo(gx, gy - 18); ctx.lineTo(gx + 18, gy); ctx.lineTo(gx, gy + 18); ctx.lineTo(gx - 18, gy);
          ctx.closePath(); ctx.stroke();
        }
      }
    }

    // Double gilded perimeter frame border
    const pad = 20;
    ctx.strokeStyle = gold;
    ctx.lineWidth = 10;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(pad + 12, pad + 12, w - (pad + 12) * 2, h - (pad + 12) * 2);

    // Corner filigree accents
    const corners = [
      [pad + 20, pad + 20],
      [w - pad - 20, pad + 20],
      [pad + 20, h - pad - 20],
      [w - pad - 20, h - pad - 20],
    ];
    ctx.fillStyle = gold;
    for (const [x0, y0] of corners) {
      ctx.beginPath();
      ctx.arc(x0, y0, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Heraldic central crest shield emblem
    const drawStar = (sx, sy, outerR, innerR, pts = 8, fillCol = gold) => {
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      for (let i = 0; i < pts * 2; i++) {
        const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI * 0.5;
        const rr = i % 2 === 0 ? outerR : innerR;
        const px = sx + Math.cos(a) * rr;
        const py = sy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    const emX = cx;
    const emY = cy;
    const emR = rad * 0.72;

    // Noble heraldic shield outline & laurel halo for banners & crests
    ctx.strokeStyle = gold;
    ctx.lineWidth = isBanner ? 7 : 6;
    ctx.beginPath();
    ctx.moveTo(emX - emR * 0.72, emY - emR * 0.74);
    ctx.lineTo(emX + emR * 0.72, emY - emR * 0.74);
    ctx.lineTo(emX + emR * 0.72, emY + emR * 0.08);
    ctx.quadraticCurveTo(emX + emR * 0.62, emY + emR * 0.72, emX, emY + emR * 0.96);
    ctx.quadraticCurveTo(emX - emR * 0.62, emY + emR * 0.72, emX - emR * 0.72, emY + emR * 0.08);
    ctx.closePath();
    ctx.fillStyle = 'rgba(8,18,46,0.45)';
    ctx.fill();
    ctx.stroke();

    // Subtle laurel wreath arcs flanking shield
    ctx.strokeStyle = 'rgba(236,201,116,0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(emX, emY, emR * 1.06, Math.PI * 0.65, Math.PI * 1.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(emX, emY, emR * 1.06, -Math.PI * 0.28, Math.PI * 0.35);
    ctx.stroke();

    // Specific worldview iconography per motif
    ctx.save();
    ctx.strokeStyle = gold;
    ctx.fillStyle = gold;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (motif === 'starfrost' || motif === 'ice' || motif === 'chapel_star') {
      drawStar(emX, emY, emR * 0.66, emR * 0.22, 8, gold);
      drawStar(emX, emY, emR * 0.42, emR * 0.14, 6, iceAccent);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(emX, emY);
        ctx.lineTo(emX + Math.cos(a) * emR * 0.52, emY + Math.sin(a) * emR * 0.52);
        ctx.stroke();
      }
    } else if (motif === 'asra_crown') {
      drawStar(emX, emY + emR * 0.08, emR * 0.56, emR * 0.18, 8, gold);
      drawStar(emX, emY + emR * 0.08, emR * 0.28, emR * 0.10, 8, iceAccent);
      // Royal academy crown atop shield
      const crownY = emY - emR * 0.86;
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.moveTo(emX - emR * 0.44, crownY + emR * 0.12);
      ctx.lineTo(emX - emR * 0.52, crownY - emR * 0.22);
      ctx.lineTo(emX - emR * 0.20, crownY - emR * 0.04);
      ctx.lineTo(emX, crownY - emR * 0.34);
      ctx.lineTo(emX + emR * 0.20, crownY - emR * 0.04);
      ctx.lineTo(emX + emR * 0.52, crownY - emR * 0.22);
      ctx.lineTo(emX + emR * 0.44, crownY + emR * 0.12);
      ctx.closePath();
      ctx.fill();
    } else if (motif === 'water') {
      // Aqua droplet + triple flowing wave
      ctx.fillStyle = iceAccent;
      ctx.beginPath();
      ctx.moveTo(emX, emY - emR * 0.56);
      ctx.bezierCurveTo(emX + emR * 0.44, emY - emR * 0.05, emX + emR * 0.40, emY + emR * 0.44, emX, emY + emR * 0.46);
      ctx.bezierCurveTo(emX - emR * 0.40, emY + emR * 0.44, emX - emR * 0.44, emY - emR * 0.05, emX, emY - emR * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 4;
      ctx.stroke();
      for (let wv = 0; wv < 2; wv++) {
        const wy = emY + emR * (0.48 + wv * 0.18);
        ctx.beginPath();
        ctx.moveTo(emX - emR * 0.52, wy);
        ctx.quadraticCurveTo(emX - emR * 0.25, wy - emR * 0.12, emX, wy);
        ctx.quadraticCurveTo(emX + emR * 0.25, wy + emR * 0.12, emX + emR * 0.52, wy);
        ctx.stroke();
      }
    } else if (motif === 'swords') {
      ctx.strokeStyle = '#eef5ff';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(emX - emR * 0.48, emY + emR * 0.46);
      ctx.lineTo(emX + emR * 0.48, emY - emR * 0.48);
      ctx.moveTo(emX + emR * 0.48, emY + emR * 0.46);
      ctx.lineTo(emX - emR * 0.48, emY - emR * 0.48);
      ctx.stroke();
      drawStar(emX, emY, emR * 0.26, emR * 0.10, 4, gold);
    } else if (motif === 'tome' || motif === 'scroll') {
      ctx.fillStyle = '#faf3de';
      ctx.strokeStyle = gold;
      ctx.lineWidth = 4;
      ctx.fillRect(emX - emR * 0.52, emY - emR * 0.34, emR * 1.04, emR * 0.68);
      ctx.strokeRect(emX - emR * 0.52, emY - emR * 0.34, emR * 1.04, emR * 0.68);
      ctx.beginPath();
      ctx.moveTo(emX, emY - emR * 0.34);
      ctx.lineTo(emX, emY + emR * 0.34);
      ctx.stroke();
      drawStar(emX, emY - emR * 0.52, emR * 0.22, emR * 0.08, 4, iceAccent);
    } else if (motif === 'teacup') {
      ctx.fillStyle = '#f6fbff';
      ctx.strokeStyle = gold;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(emX, emY + emR * 0.04, emR * 0.42, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(emX - emR * 0.54, emY + emR * 0.48);
      ctx.lineTo(emX + emR * 0.54, emY + emR * 0.48);
      ctx.stroke();
    } else {
      // Crisp anti-aliased Compass Rose / Star Emblem fallback motif
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(emX, emY, emR * 0.64, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = iceAccent;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(emX, emY, emR * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      for (let ti = 0; ti < 16; ti++) {
        const ta = (ti / 16) * Math.PI * 2 - Math.PI * 0.5;
        const r0 = (ti & 3) === 0 ? emR * 0.52 : emR * 0.57;
        ctx.strokeStyle = (ti & 3) === 0 ? gold : iceAccent;
        ctx.lineWidth = (ti & 3) === 0 ? 2.6 : 1.4;
        ctx.beginPath();
        ctx.moveTo(emX + Math.cos(ta) * r0, emY + Math.sin(ta) * r0);
        ctx.lineTo(emX + Math.cos(ta) * emR * 0.64, emY + Math.sin(ta) * emR * 0.64);
        ctx.stroke();
      }
      drawStar(emX, emY, emR * 0.44, emR * 0.14, 8, iceAccent);
      drawStar(emX, emY, emR * 0.60, emR * 0.16, 4, gold);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(emX, emY, emR * 0.16, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    if (isBanner) {
      // Ornamental horizontal chevron & scroll bar near lower third of banner
      const barY = h * 0.78;
      ctx.strokeStyle = gold;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.18, barY);
      ctx.lineTo(w * 0.50, barY + 46);
      ctx.lineTo(w * 0.82, barY);
      ctx.stroke();
      drawStar(w * 0.50, barY + 46, 22, 9, 4, gold);
    }

    return c;
  }

  function heraldryTexture(key) {
    const raw = typeof key === 'string' ? key.trim() : '';
    const normalized = raw.endsWith('.webp') ? raw.slice(0, -5) : raw;

    if (Object.prototype.hasOwnProperty.call(EXTERNAL_ART_MANIFEST.heraldry, normalized)) {
      const entry = EXTERNAL_ART_MANIFEST.heraldry[normalized];
      return cached('heraldryTexture_' + normalized, () => {
        const mapC = buildHeraldryFallbackCanvas(normalized);
        const mapTex = toTex(mapC, { repeat: false, srgb: true, linearFilter: false });
        const kind = entry.kind || (normalized.startsWith('banner_') ? 'banner' : 'crest');
        const pairKey = kind === 'banner' ? 'tapestry' : 'walnut';
        const pairNormal = kind === 'banner'
          ? ensurePbrNormal('tapestry')
          : getOilCanvasNormalTex();
        const pairRough = ensurePbrEntry(pairKey).roughness;
        attachPbrUserData(mapTex, {
          normalMap: pairNormal,
          roughnessMap: pairRough,
          artKey: normalized,
          heraldryKind: kind,
          normalScale: kind === 'banner' ? 0.58 : 0.42,
        });
        upgradeTexFromWebP(mapTex, entry.map, { repeat: false, srgb: true, linearFilter: false });
        return mapTex;
      });
    }

    // Graceful delegation if a stained-glass or painting key is passed to heraldryTexture()
    if (
      Object.prototype.hasOwnProperty.call(EXTERNAL_ART_MANIFEST.stainedGlass, normalized)
      || Object.prototype.hasOwnProperty.call(EXTERNAL_ART_MANIFEST.paintings, normalized)
    ) {
      return artTexture(normalized);
    }

    const fallbackKey = normalized || 'crest_vesteria_master';
    return cached('heraldryTexture_fallback_' + fallbackKey, () => {
      const mapC = buildHeraldryFallbackCanvas(fallbackKey);
      const mapTex = toTex(mapC, { repeat: false, srgb: true, linearFilter: false });
      return attachPbrUserData(mapTex, {
        normalMap: ensurePbrNormal('tapestry'),
        roughnessMap: ensurePbrEntry('tapestry').roughness,
        artKey: fallbackKey,
        isFallback: true,
        loaded: false,
        normalScale: 0.50,
      });
    });
  }

  function artTexture(key) {
    const raw = typeof key === 'string' ? key.trim() : '';
    const normalized = raw.endsWith('.webp') ? raw.slice(0, -5) : raw;

    // 1. Portrait keys delegate cleanly to portraitCanvas(1..6)
    const portraitMatch = normalized.match(/^portrait_duke_([1-6])$/);
    if (portraitMatch) {
      return portraitCanvas(Number(portraitMatch[1]));
    }

    // 2. Stained glass art keys delegate cleanly to stainedGlass / roseWindow
    if (normalized === 'stained_lancet_sapphire') return stainedGlass('cathedral_violet');
    if (normalized === 'stained_lancet_royal') return stainedGlass('cathedral_violet');
    if (normalized === 'stained_lancet_cathedral_violet') return stainedGlass('cathedral_violet');
    if (normalized === 'stained_lancet_family_chapel') return stainedGlass('family_chapel');
    if (normalized === 'stained_lancet_manor_minimal') return stainedGlass('manor_minimal');
    if (normalized === 'stained_rose_sapphire') return roseWindow('cathedral_violet');
    if (normalized === 'stained_rose_amber') return roseWindow('cathedral_violet');
    if (normalized === 'stained_rose_cathedral_violet') return roseWindow('cathedral_violet');

    // 3. Whitelisted worldview heraldry banners / crests / relief plaques / shop signs
    if (Object.prototype.hasOwnProperty.call(EXTERNAL_ART_MANIFEST.heraldry, normalized)) {
      return heraldryTexture(normalized);
    }

    // 4. Whitelisted museum oil paintings / murals / tapestries
    if (Object.prototype.hasOwnProperty.call(EXTERNAL_ART_MANIFEST.paintings, normalized)) {
      const artEntry = EXTERNAL_ART_MANIFEST.paintings[normalized];
      return cached('artTexture_' + normalized, () => {
        const isTapestry = normalized === 'painting_gallery_tapestry';
        const mapC = buildArtFallbackCanvas(normalized);
        const mapTex = toTex(mapC, { repeat: false, srgb: true, linearFilter: false });
        const normalTex = isTapestry ? getTapestryArtNormalTex() : getOilCanvasNormalTex();
        attachPbrUserData(mapTex, {
          normalMap: normalTex,
          artKey: normalized,
          normalScale: isTapestry ? 0.65 : 0.48,
        });
        const artUpgradeOpts = { repeat: false, srgb: true, linearFilter: false };
        if (normalized === 'mural_septem_montes') {
          artUpgradeOpts.postProcess = maskSeptemMontesMural;
        }
        upgradeTexFromWebP(mapTex, artEntry.map, artUpgradeOpts);
        return mapTex;
      });
    }

    // 5. Non-whitelisted key: NEVER trigger external fetch (zero 404s!), return graceful fallback
    const fallbackKey = normalized || 'fallback';
    return cached('artTexture_fallback_' + fallbackKey, () => {
      const mapC = buildArtFallbackCanvas(fallbackKey);
      const mapTex = toTex(mapC, { repeat: false, srgb: true, linearFilter: false });
      return attachPbrUserData(mapTex, {
        normalMap: getProceduralOilNormalTex(),
        artKey: fallbackKey,
        isFallback: true,
        loaded: false,
        normalScale: 0.45,
      });
    });
  }

  function agePortraitTexture(age, context) {
    return artTexture(getAgePortraitKey(age, context));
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

      attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        pbrKey: 'slate',
        normalScale: 0.92,
      });
      upgradeTexFromWebP(mapTex, EXTERNAL_PBR_MANIFEST.slate_roof.map, { repeat: true, srgb: true });
      upgradeTexFromWebP(normalTex, EXTERNAL_PBR_MANIFEST.slate_roof.normal, { repeat: true, srgb: false });
      upgradeTexFromWebP(roughTex, EXTERNAL_PBR_MANIFEST.slate_roof.roughness, { repeat: true, srgb: false });
      return mapTex;
    });
  }

  // =========================================================================
  // 15b. High-Recognition Silver Birch & Deeply Furrowed Oak / Maple Tree Bark
  // =========================================================================
  function buildBirchBarkProcedural(sz = 512) {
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

    const bandFBM = createPeriodicFBM(2, 24, 3, 0.54, 67103);
    const peelFBM = createPeriodicFBM(3, 18, 3, 0.52, 67217);
    const fineHorizN = createPeriodicNoiseGrid(16, 128, 67343).sample;
    const microGrainN = createPeriodicNoiseGrid(64, 64, 67489).sample;
    const evalScar = createBirchScarEvaluator();
    const evalLenticels = createBirchLenticelEvaluator();

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;

      for (let x = 0; x < sz; x++) {
        const u = x * invSz;

        const band = bandFBM(u, v);
        const peel = peelFBM(u, v);
        const hFiber = fineHorizN(u, v);
        const micro = microGrainN(u, v);

        // Papery horizontal birch bark peeling curls (crisp curl highlight + pale cool-grey undercut shadow)
        const peelEdge = smoothstep(0.58, 0.66, peel) * (1.0 - smoothstep(0.66, 0.74, peel));
        const peelShadow = smoothstep(0.49, 0.58, peel) * (1.0 - smoothstep(0.58, 0.65, peel));
        const strataShade = smoothstep(0.28, 0.54, band) * (1.0 - smoothstep(0.54, 0.76, band));

        // Bright cool silver-white periderm base: #E6EAEF (230,234,239) ~ #F1F4F7 (241,244,247)
        const silverT = clamp01(band * 0.62 + hFiber * 0.24 + (micro - 0.5) * 0.16);
        let r = lerp(230, 241, silverT) + peelEdge * 6 - peelShadow * 34 - strataShade * 10;
        let g = lerp(234, 244, silverT) + peelEdge * 6 - peelShadow * 32 - strataShade * 9;
        let b = lerp(239, 247, silverT) + peelEdge * 5 - peelShadow * 28 - strataShade * 7;

        // Multi-scale crisp horizontal charcoal-black lenticel streaks (#20252C)
        const lt = evalLenticels(u, v);
        if (lt.collar > 0.01) {
          r = lerp(r, 128, lt.collar * 0.56);
          g = lerp(g, 134, lt.collar * 0.56);
          b = lerp(b, 143, lt.collar * 0.54);
        }
        if (lt.core > 0.01) {
          const coreGrain = (micro - 0.5) * 10;
          r = lerp(r, 32 + coreGrain, lt.core * 0.96);
          g = lerp(g, 37 + coreGrain, lt.core * 0.96);
          b = lerp(b, 44 + coreGrain, lt.core * 0.96);
        }

        // Sculpted dark charcoal birch branch-scar knots & coarse basal fissures
        const scar = evalScar(u, v);
        if (scar.knotHalo > 0.01) {
          r = lerp(r, 168, scar.knotHalo * 0.45);
          g = lerp(g, 173, scar.knotHalo * 0.45);
          b = lerp(b, 181, scar.knotHalo * 0.44);
        }
        if (scar.darkPatch > 0.01) {
          const fissR = lerp(30, 62, scar.crackN * 0.62) + (micro - 0.5) * 10;
          const fissG = lerp(35, 68, scar.crackN * 0.62) + (micro - 0.5) * 10;
          const fissB = lerp(42, 76, scar.crackN * 0.62) + (micro - 0.5) * 10;
          r = lerp(r, fissR, scar.darkPatch * 0.95);
          g = lerp(g, fissG, scar.darkPatch * 0.95);
          b = lerp(b, fissB, scar.darkPatch * 0.95);
        }

        // Heightfield: smooth papery bark plates + raised curl lips + deep horizontal lenticel trenches
        const hVal = clamp01(
          0.76 +
          (band - 0.5) * 0.08 +
          (hFiber - 0.5) * 0.06 +
          peelEdge * 0.085 -
          peelShadow * 0.105 +
          lt.lip * 0.065 -
          lt.core * 0.46 -
          scar.darkPatch * (0.48 - scar.crackN * 0.24)
        );
        height[rowBase + x] = hVal;

        // High-matte physical silver birch roughness strictly in 0.82 ~ 0.92:
        //   silver-white papery periderm: 0.82..0.86
        //   papery curl edges & peel shadows: 0.86..0.89
        //   charcoal horizontal lenticels & coarse knot fissures: 0.90..0.92
        let rough = 0.836 + (0.5 - silverT) * 0.028 + (micro - 0.5) * 0.028;
        rough = lerp(rough, 0.878, clamp01(peelEdge * 0.85 + peelShadow * 0.78 + strataShade * 0.45));
        rough = lerp(rough, 0.912, clamp01(lt.core * 0.96 + lt.collar * 0.55));
        rough = lerp(rough, 0.918, clamp01(scar.darkPatch * 0.96 + scar.knotHalo * 0.45));

        const p = (rowBase + x) << 2;
        mapDst[p] = clamp(r, 24, 245) | 0;
        mapDst[p + 1] = clamp(g, 28, 247) | 0;
        mapDst[p + 2] = clamp(b, 34, 249) | 0;
        mapDst[p + 3] = 255;

        const rb = (clamp(rough, 0.82, 0.92) * 255 + 0.5) | 0;
        roughDst[p] = rb;
        roughDst[p + 1] = rb;
        roughDst[p + 2] = rb;
        roughDst[p + 3] = 255;
      }
    }

    mapCtx.putImageData(mapImg, 0, 0);
    roughCtx.putImageData(roughImg, 0, 0);
    const normalC = heightFieldToNormalCanvas(height, sz, sz, 4.8, true);
    const bumpC = heightFieldToBumpCanvas(height, sz, sz, 1.3);
    return { mapC, roughC, normalC, bumpC };
  }

  function bark(tone = 'oak') {
    const key = String(tone || 'oak').toLowerCase();
    return cached('bark_' + key, () => {
      const sz = 512;
      const isBirch = key === 'birch' || key === 'silver' || key === 'silverbirch';

      if (isBirch) {
        const { mapC, roughC, normalC, bumpC } = buildBirchBarkProcedural(sz);
        const mapTex = toTex(mapC, { repeat: true, srgb: true });
        const normalTex = toTex(normalC, { repeat: true, srgb: false });
        const roughTex = toTex(roughC, { repeat: true, srgb: false });
        const bumpTex = toTex(bumpC, { repeat: true, srgb: false });

        const birchAsset = EXTERNAL_PBR_MANIFEST.birch_bark;
        attachPbrUserData(mapTex, {
          normalMap: normalTex,
          roughnessMap: roughTex,
          bumpMap: bumpTex,
          pbrKey: 'birch',
          normalScale: 1.02,
        });
        upgradeTexFromWebP(mapTex, birchAsset.map, {
          repeat: true,
          srgb: true,
          postProcess: calibrateBirchDiffuseImage,
        });
        upgradeTexFromWebP(normalTex, birchAsset.normal, {
          repeat: true,
          srgb: false,
          postProcess: calibrateBirchNormalImage,
        });
        upgradeTexFromWebP(roughTex, birchAsset.roughness, {
          repeat: true,
          srgb: false,
          postProcess: calibrateBirchRoughnessImage,
        });
        return mapTex;
      }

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
      const fissureBuf = new Float32Array(sz * sz);
      const fiberBuf = new Float32Array(sz * sz);

      const seed = key.split('').reduce((a, ch) => a * 43 + ch.charCodeAt(0), 6113);
      const warpU = createPeriodicFBM(6, 2, 3, 0.54, seed + 11);
      const plateFBM = createPeriodicFBM(8, 2, 3, 0.54, seed + 19);
      const furrowFBM = createPeriodicFBM(16, 4, 4, 0.55, seed + 29);
      const creviceFBM = createPeriodicFBM(16, 2, 3, 0.52, seed + 53, true);
      const subCreviceFBM = createPeriodicFBM(32, 4, 2, 0.50, seed + 71, true);
      const crossScaleN = createPeriodicNoiseGrid(8, 32, seed + 89).sample;
      const fiberN = createPeriodicNoiseGrid(128, 32, seed + 113).sample;
      const mossFBM = createPeriodicFBM(6, 6, 3, 0.56, seed + 157);

      const isFrost = key === 'frost' || key === 'snow';
      const isPine = key === 'pine' || key === 'cedar';
      const isMaple = key === 'maple' || key === 'redmaple' || key === 'autumn';
      const isDark = key === 'dark';

      // Deeply contrasted warm walnut/chestnut/maple/pine palettes vs silver-white birch
      const darkCol = isPine
        ? [42, 24, 18]
        : isMaple
          ? [30, 21, 17]
          : isDark
            ? [25, 19, 16]
            : [34, 24, 17];
      const ridgeCol = isPine
        ? [132, 84, 58]
        : isMaple
          ? [108, 78, 60]
          : isDark
            ? [80, 64, 52]
            : [118, 90, 66];

      // Pass 1: Sculpt deep vertical bark plates, secondary fissures & flaky horizontal checks
      for (let y = 0; y < sz; y++) {
        const v = y * invSz;
        const rowBase = y * sz;
        for (let x = 0; x < sz; x++) {
          const u = x * invSz;
          const uw = u + (warpU(u, v) - 0.5) * 0.074;

          const plate = plateFBM(uw, v);
          const fur = furrowFBM(uw, v);
          const crev = creviceFBM(uw, v);
          const subCrev = subCreviceFBM(uw, v);
          const fissRaw = clamp01((crev - 0.52) * 2.55);
          const subRaw = clamp01((subCrev - 0.62) * 2.35);
          const fissure = clamp01(fissRaw * fissRaw + subRaw * subRaw * 0.42);
          const crossCrack = smoothstep(0.75, 0.90, crossScaleN(uw, v)) * 0.16;
          const fib = fiberN(uw, v);

          const hVal = clamp01(
            plate * 0.34 + fur * 0.44 + fib * 0.16 + 0.16 - fissure * 0.60 - crossCrack
          );
          const idx = rowBase + x;
          height[idx] = hVal;
          fissureBuf[idx] = fissure;
          fiberBuf[idx] = fib;
        }
      }

      // Pass 2: Directional bark plate catchlights + deep trench AO + warm-olive woodland moss
      for (let y = 0; y < sz; y++) {
        const v = y * invSz;
        const rowBase = y * sz;
        const rowUp = (y === 0 ? sz - 1 : y - 1) * sz;
        for (let x = 0; x < sz; x++) {
          const u = x * invSz;
          const xm = x === 0 ? sz - 1 : x - 1;
          const idx = rowBase + x;
          const hVal = height[idx];
          const fissure = fissureBuf[idx];
          const fib = fiberBuf[idx];
          const mossN = mossFBM(u, v);

          const slopeX = hVal - height[rowBase + xm];
          const slopeY = hVal - height[rowUp + x];
          const ridgeCatch = clamp(slopeX * 4.5 + slopeY * 3.0, -0.35, 0.55);

          const ridgeT = smoothstep(0.16, 0.82, hVal);
          let r = lerp(darkCol[0], ridgeCol[0], ridgeT) + (fib - 0.5) * 16 + ridgeCatch * 15;
          let g = lerp(darkCol[1], ridgeCol[1], ridgeT) + (fib - 0.5) * 13 + ridgeCatch * 12;
          let b = lerp(darkCol[2], ridgeCol[2], ridgeT) + (fib - 0.5) * 10 + ridgeCatch * 9;

          // Deep shadow AO occlusion inside primary vertical trenches
          const fissAO = 1.0 - fissure * 0.58;
          r *= fissAO;
          g *= fissAO;
          b *= fissAO;

          // Woodland moss patches inside damp crevices OR frost rime on winter ridges
          let rough = lerp(0.96, 0.79 + (fib - 0.5) * 0.08, ridgeT);
          if (isFrost) {
            const frostMask = smoothstep(0.46, 0.74, mossN * 0.7 + ridgeT * 0.5);
            r = lerp(r, 224, frostMask * 0.84);
            g = lerp(g, 238, frostMask * 0.86);
            b = lerp(b, 252, frostMask * 0.90);
            rough = lerp(rough, 0.52, frostMask * 0.82);
          } else {
            const mossMask = smoothstep(0.50, 0.78, mossN * (0.68 + fissure * 0.78)) * (1.0 - ridgeT * 0.48);
            r = lerp(r, 58 + fib * 18, mossMask * 0.80);
            g = lerp(g, 96 + fib * 28, mossMask * 0.80);
            b = lerp(b, 44 + fib * 14, mossMask * 0.80);
            rough = lerp(rough, 0.95, mossMask * 0.86);
          }

          const p = idx << 2;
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

      const normalC = heightFieldToNormalCanvas(height, sz, sz, 6.0, true);
      const bumpC = heightFieldToBumpCanvas(height, sz, sz, 1.25);

      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      const normalTex = toTex(normalC, { repeat: true, srgb: false });
      const roughTex = toTex(roughC, { repeat: true, srgb: false });
      const bumpTex = toTex(bumpC, { repeat: true, srgb: false });

      const barkAsset = EXTERNAL_PBR_MANIFEST.ancient_bark;
      attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.95,
      });
      upgradeTexFromWebP(mapTex, barkAsset.map, { repeat: true, srgb: true });
      upgradeTexFromWebP(normalTex, barkAsset.normal, {
        repeat: true,
        srgb: false,
        postProcess: (img) => enhanceNormalImage(img, 'cal_ancient_bark_normal', 1.2),
      });
      upgradeTexFromWebP(roughTex, barkAsset.roughness, { repeat: true, srgb: false });
      return mapTex;
    });
  }

  // =========================================================================
  // 15b-2. Warm Chestnut Fluted Cedar Bark (512x512 + Sobel Normal & Roughness)
  //   Loads external `assets/world3d/textures/bark_fluted_cedar.webp` with
  //   warm chestnut (#7b5b40-#9a7756, strictly non-charcoal) vertical fluted
  //   bark fallback and full paired normal/roughness/bump PBR userData.
  // =========================================================================
  function barkFlutedCedar() {
    return cached('bark_fluted_cedar', () => {
      const url = EXTERNAL_PBR_MANIFEST.bark_fluted_cedar.map;
      if (!has2DCanvasSupport()) {
        // Headless Node dry-run safe DataTexture fallback (warm chestnut #8c6a4c + paired PBR channels)
        const mapTex = makeLinearDataTex(new Uint8Array([140, 106, 76, 255]), 1, 1, {
          repeat: true,
          anisotropy: defaultAniso,
          srgb: true,
        });
        const normalTex = makeLinearDataTex(new Uint8Array([128, 128, 255, 255]), 1, 1, {
          repeat: true,
          anisotropy: defaultAniso,
          srgb: false,
        });
        const roughTex = makeLinearDataTex(new Uint8Array([214, 214, 214, 255]), 1, 1, {
          repeat: true,
          anisotropy: defaultAniso,
          srgb: false,
        });
        const bumpTex = makeLinearDataTex(new Uint8Array([128, 128, 128, 255]), 1, 1, {
          repeat: true,
          anisotropy: defaultAniso,
          srgb: false,
        });
        attachPbrUserData(mapTex, {
          normalMap: normalTex,
          roughnessMap: roughTex,
          bumpMap: bumpTex,
          normalScale: 0.88,
        });
        upgradeTexFromWebP(mapTex, url, { repeat: true, srgb: true });
        return mapTex;
      }

      const sz = 512;
      const invSz = 1 / sz;
      const twoPi = Math.PI * 2;
      const mapC = makeCanvas(sz, sz);
      const mapCtx = mapC.getContext('2d');
      const mapImg = mapCtx.createImageData(sz, sz);
      const mapDst = mapImg.data;

      const roughC = makeCanvas(sz, sz);
      const roughCtx = roughC.getContext('2d');
      const roughImg = roughCtx.createImageData(sz, sz);
      const roughDst = roughImg.data;

      const height = new Float32Array(sz * sz);

      // Seamless periodic vertically fluted cedar noise generators
      const warpU = createPeriodicFBM(6, 2, 2, 0.54, 83009);
      const furrowFBM = createPeriodicFBM(24, 4, 4, 0.54, 83047);
      const creviceFBM = createPeriodicFBM(20, 2, 3, 0.50, 83177, true);
      const fiberN = createPeriodicNoiseGrid(128, 16, 83299).sample;
      const stripFBM = createPeriodicFBM(8, 2, 3, 0.55, 83417);
      const mossFBM = createPeriodicFBM(6, 6, 3, 0.56, 83537);

      // Warm chestnut cedar palette anchored in #7b5b40 (123,91,64) - #9a7756 (154,119,86), zero charcoal!
      const troughCol = [98, 72, 50];  // #624832 deep chestnut flute trough
      const midCol = [134, 101, 72];   // #866548 warm chestnut core
      const ridgeCol = [164, 126, 92]; // #a47e5c sunlit cedar ridge

      for (let y = 0; y < sz; y++) {
        const v = y * invSz;
        const rowBase = y * sz;
        for (let x = 0; x < sz; x++) {
          const u = x * invSz;
          const warp = (warpU(u, v) - 0.5) * 0.026;
          const uw = u + warp;

          // Long upright fluted cedar ridges (strictly integer harmonic periodic)
          const fluteWave =
            0.5 +
            0.30 * Math.sin(twoPi * 14 * uw + warp * 12.0) +
            0.20 * Math.sin(twoPi * 26 * uw - warp * 8.0);
          const fur = furrowFBM(uw, v);
          const crev = creviceFBM(uw, v);
          const fib = fiberN(uw, v);
          const strip = stripFBM(uw, v);
          const mossN = mossFBM(u, v);

          const crevRaw = clamp01((crev - 0.54) * 2.25);
          const fissure = crevRaw * crevRaw;
          const hVal = clamp01(fluteWave * 0.36 + fur * 0.42 + fib * 0.14 + 0.10 - fissure * 0.40);
          height[rowBase + x] = hVal;

          const ridgeT = smoothstep(0.14, 0.86, hVal);
          let r;
          let g;
          let b;
          if (ridgeT < 0.5) {
            const t = ridgeT * 2.0;
            r = lerp(troughCol[0], midCol[0], t);
            g = lerp(troughCol[1], midCol[1], t);
            b = lerp(troughCol[2], midCol[2], t);
          } else {
            const t = (ridgeT - 0.5) * 2.0;
            r = lerp(midCol[0], ridgeCol[0], t);
            g = lerp(midCol[1], ridgeCol[1], t);
            b = lerp(midCol[2], ridgeCol[2], t);
          }

          // Stringy vertical cedar fiber & subtle honey-chestnut strip variation
          const grain = (fib - 0.5) * 15 + (strip - 0.5) * 13;
          r += grain * 1.05;
          g += grain * 0.82;
          b += grain * 0.62;

          // Subtle organic woodland olive-moss flecks nestled in deep vertical grooves
          const mossMask = smoothstep(0.56, 0.82, mossN * (0.60 + fissure * 0.82)) * (1.0 - ridgeT * 0.58);
          if (mossMask > 0.01) {
            r = lerp(r, 76 + fib * 18, mossMask * 0.62);
            g = lerp(g, 108 + fib * 24, mossMask * 0.62);
            b = lerp(b, 58 + fib * 14, mossMask * 0.62);
          }

          // Deep warm groove shading (bounded so grooves stay rich warm chestnut, never black)
          const fissAO = 1.0 - fissure * 0.22;
          r = clamp(r * fissAO, 74, 180);
          g = clamp(g * fissAO, 56, 142);
          b = clamp(b * fissAO, 40, 106);

          const p = (rowBase + x) << 2;
          mapDst[p] = r | 0;
          mapDst[p + 1] = g | 0;
          mapDst[p + 2] = b | 0;
          mapDst[p + 3] = 255;

          const rough = clamp01(lerp(0.93, 0.77, ridgeT) + (fib - 0.5) * 0.06 + mossMask * 0.06);
          const rb = (rough * 255 + 0.5) | 0;
          roughDst[p] = rb;
          roughDst[p + 1] = rb;
          roughDst[p + 2] = rb;
          roughDst[p + 3] = 255;
        }
      }

      mapCtx.putImageData(mapImg, 0, 0);
      roughCtx.putImageData(roughImg, 0, 0);

      const normalC = heightFieldToNormalCanvas(height, sz, sz, 4.8, true);
      const bumpC = heightFieldToBumpCanvas(height, sz, sz, 1.2);

      const mapTex = toTex(mapC, { repeat: true, srgb: true });
      const normalTex = toTex(normalC, { repeat: true, srgb: false });
      const roughTex = toTex(roughC, { repeat: true, srgb: false });
      const bumpTex = toTex(bumpC, { repeat: true, srgb: false });

      attachPbrUserData(mapTex, {
        normalMap: normalTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        normalScale: 0.90,
      });
      upgradeTexFromWebP(mapTex, url, { repeat: true, srgb: true });
      return mapTex;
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
        const roughTex = toTex(roughCanvas, { repeat: true, srgb: false });
        if (key === 'marble') {
          upgradeTexFromWebP(roughTex, EXTERNAL_PBR_MANIFEST.carrara_marble.roughness, { repeat: true, srgb: false });
        }
        pbrEntryCache[key] = {
          bump: createBumpFromCanvas(heightCanvas, bumpStrength),
          roughness: roughTex,
          normal: null,
          _heightCanvas: heightCanvas,
          _normalStrength: normalStrength,
        };
      }
    }
    return pbrEntryCache[key];
  }

  function ensurePbrNormal(kind) {
    const key = resolvePbrKey(kind);
    const entry = ensurePbrEntry(key);
    if (!entry.normal && entry._heightCanvas) {
      entry.normal = createNormalFromCanvas(entry._heightCanvas, entry._normalStrength);
      entry._heightCanvas = null;
      if (key === 'marble') {
        upgradeTexFromWebP(entry.normal, EXTERNAL_PBR_MANIFEST.carrara_marble.normal, { repeat: true, srgb: false });
      } else if (key === 'tapestry') {
        upgradeTexFromWebP(entry.normal, EXTERNAL_ART_MANIFEST.normals.painting_gallery_tapestry_n, {
          repeat: true,
          srgb: false,
        });
      }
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
    if (kind === 'bark_fluted_cedar' || kind === 'fluted_cedar') {
      const cTex = barkFlutedCedar();
      return {
        bumpMap: cTex.userData.bumpMap,
        normalMap: cTex.userData.normalMap,
        roughnessMap: cTex.userData.roughnessMap,
      };
    }
    if (kind === 'birch' || kind === 'birch_bark' || kind === 'bark_birch') {
      const bTex = bark('birch');
      return {
        bumpMap: bTex.userData.bumpMap,
        normalMap: bTex.userData.normalMap,
        roughnessMap: bTex.userData.roughnessMap,
      };
    }
    if (kind === 'bark' || kind === 'oak' || kind === 'maple' || kind === 'bark_oak' || kind === 'bark_maple') {
      const tone = kind === 'maple' || kind === 'bark_maple' ? 'maple' : 'oak';
      const bTex = bark(tone);
      return {
        bumpMap: bTex.userData.bumpMap,
        normalMap: bTex.userData.normalMap,
        roughnessMap: bTex.userData.roughnessMap,
      };
    }
    if (kind === 'flagstone' || kind === 'courtyard' || kind === 'stoneTile' || kind === 'stone_tile') {
      const entry = ensurePbrEntry('cobble');
      return {
        bumpMap: entry.bump,
        normalMap: ensurePbrNormal('cobble'),
        roughnessMap: entry.roughness,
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

    // 3. Soft painterly aerial-perspective rolling hills & misty valley ridges (zero sharp origami peaks!)
    const mistRGB = parseHexColor(pal.sky[2], [220, 236, 250]);
    pal.layers.forEach((col, li) => {
      const baseH = h * (0.55 + li * 0.115);
      const amp = (36 - li * 7) * (pal.water && li === 2 ? 0.18 : 1.0);
      const colRGB = parseHexColor(col, [90, 120, 145]);
      const ridgeGrad = ctx.createLinearGradient(0, baseH - amp * 1.4, 0, h);
      ridgeGrad.addColorStop(0.0, rgbStr(colRGB[0], colRGB[1], colRGB[2]));
      ridgeGrad.addColorStop(0.58, rgbStr(
        lerp(colRGB[0], mistRGB[0], 0.28 + (2 - li) * 0.12),
        lerp(colRGB[1], mistRGB[1], 0.28 + (2 - li) * 0.12),
        lerp(colRGB[2], mistRGB[2], 0.28 + (2 - li) * 0.12)
      ));
      ridgeGrad.addColorStop(1.0, rgbStr(
        lerp(colRGB[0], mistRGB[0], 0.58),
        lerp(colRGB[1], mistRGB[1], 0.58),
        lerp(colRGB[2], mistRGB[2], 0.58)
      ));

      const pts = [];
      const steps = 96;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = u * w;
        const w1 = Math.sin(u * Math.PI * (2.6 + li * 0.7) + li * 1.9 + seed * 0.17) * amp * 0.62;
        const w2 = Math.cos(u * Math.PI * (5.4 + li * 1.1) + li * 3.1) * amp * 0.28;
        const w3 = Math.sin(u * Math.PI * (10.2 + li * 1.6) + seed * 0.43) * amp * 0.10;
        const py = baseH - (w1 + w2 + w3);
        pts.push([px, py]);
      }

      ctx.fillStyle = ridgeGrad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(pts[0][0], pts[0][1]);
      for (let i = 0; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
        const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      ctx.lineTo(w, pts[pts.length - 1][1]);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Soft sunlit/snow-rimmed atmospheric ridge crest highlight
      if (pal.snowCap && li < 2) {
        ctx.strokeStyle = pal.snowCap;
        ctx.lineWidth = 3.5 - li;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1] + 2);
        for (let i = 0; i < pts.length - 1; i++) {
          const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
          const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
          ctx.quadraticCurveTo(pts[i][0], pts[i][1] + 2, mx, my + 2);
        }
        ctx.stroke();
      }

      // Soft undulating woodland canopy silhouettes on nearest forest/manor ridge
      if (!pal.water && li === 2) {
        ctx.fillStyle = rgbaStr(colRGB[0], colRGB[1], colRGB[2], 0.72);
        for (let k = 0; k < 44; k++) {
          const idx = Math.floor((k / 43) * (pts.length - 1));
          const [tx, ty] = pts[idx];
          const tr = 12 + rng() * 18;
          ctx.beginPath();
          ctx.arc(tx + (rng() - 0.5) * 14, ty + 4, tr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Distant atmospheric cathedral spires / chateau silhouettes on mid ridge
      if (pal.spires && li === 1) {
        ctx.fillStyle = rgbaStr(colRGB[0], colRGB[1], colRGB[2], 0.65);
        for (let s = 0; s < 6; s++) {
          const sx = w * (0.14 + s * 0.14) + (rng() - 0.5) * 28;
          const sy = baseH - 12 - rng() * 18;
          const tw = 9 + rng() * 12;
          const th = 28 + rng() * 44;
          ctx.fillRect(sx - tw * 0.5, sy - th * 0.42, tw, th);
          ctx.beginPath();
          ctx.moveTo(sx - tw * 0.58, sy - th * 0.42);
          ctx.lineTo(sx, sy - th * 0.86);
          ctx.lineTo(sx + tw * 0.58, sy - th * 0.42);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Inter-layer soft horizontal mist veil for genuine aerial perspective depth
      const hazeH = h * 0.14;
      const hazeG = ctx.createLinearGradient(0, baseH - hazeH * 0.35, 0, baseH + hazeH);
      hazeG.addColorStop(0, 'rgba(255,255,255,0)');
      hazeG.addColorStop(0.55, rgbaStr(mistRGB[0], mistRGB[1], mistRGB[2], 0.26 - li * 0.05));
      hazeG.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hazeG;
      ctx.fillRect(0, baseH - hazeH * 0.35, w, hazeH * 1.35);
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
    const mg = ctx.createLinearGradient(0, h * 0.66, 0, h);
    mg.addColorStop(0, 'rgba(255,255,255,0)');
    mg.addColorStop(1, pal.mist);
    ctx.fillStyle = mg;
    ctx.fillRect(0, h * 0.66, w, h * 0.34);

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

    if (resolvedUrl) {
      upgradeTexFromWebP(tex, resolvedUrl, {
        repeat: false,
        srgb: true,
        linearFilter: true,
        allowBackdrop: true,
      });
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
    carvedMarble,
    carvedLimestone,
    clockFace,
    leafSprite,
    foliageCluster,
    serratedLeafCluster,
    foliageAtlas,
    waterMaps,
    wildflowerTuft,
    windowPanes,
    portraitCanvas,
    artTexture,
    getAgePortraitKey,
    agePortraitTexture,
    heraldryTexture,
    glowDisc,
    slateRoof,
    bark,
    barkFlutedCedar,
    wainscot,
    applyPBR,
    createBumpFromCanvas,
    createNormalFromCanvas,
    pbrMaps,
    bumps,
    roughness,
    normals,
    loadBackdropTexture,
    getPendingLoadCount,
    whenAllLoaded,
    EXTERNAL_PBR_MANIFEST,
    EXTERNAL_ART_MANIFEST,
    ART_TEXTURE_MANIFEST,
    dispose() {
      disposed = true;
      pendingLoads.clear();
      for (const cancel of Array.from(waiterCancelers)) {
        try { cancel(); } catch (_) {}
      }
      waiterCancelers.clear();
      for (const t of created) {
        try { t.dispose(); } catch (_) {}
      }
      created.length = 0;
      for (const k of Object.keys(cache)) delete cache[k];
      for (const k of Object.keys(pbrEntryCache)) delete pbrEntryCache[k];
      for (const k of Object.keys(backdropCache)) delete backdropCache[k];
      for (const k of Object.keys(externalImagePromises)) delete externalImagePromises[k];
      for (const k of Object.keys(loadedExternalImages)) delete loadedExternalImages[k];
      for (const k of Object.keys(processedImageCache)) delete processedImageCache[k];
      failedExternalUrls.clear();
    },
  };
}
