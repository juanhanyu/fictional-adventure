/**
 * world-models.js
 * Unified offline glTF 2.0 Binary (.glb) asset catalog, caching loader,
 * and zero-flicker async swap helper for the 45-scene HD-2D World Engine.
 *
 * Compatible with:
 * 1. HTTP dev server (cached fetch + GLB magic validation)
 * 2. file:// standalone & bundled builds (optional embedded base64/data-URI registry + silent fallback)
 * 3. Tauri v2 .exe desktop app (desktop/scripts/prepare-dist.mjs bundles js/ & assets/)
 * 4. Headless Node dry-runs (graceful fallback without DOM/fetch crashes; parses explicit/embedded buffers)
 */

import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader, decodeBase64ToUint8Array } from '../vendor/three/GLTFLoader.js';

const GLB_MAGIC = 0x46546c67; // 'glTF'
const MODELS_BASE_DIR = 'assets/world3d/models/';
const DEFAULT_ROUGHNESS_FLOOR = 0.12;
const GLASS_ROUGHNESS_FLOOR = 0.06;
const DEFAULT_ENV_MAP_INTENSITY = 0.92;
const GLASS_NAME_RE = /glass|crystal|gem|lens|water|ice|prism/i;

function defineModel(key, opts) {
  return Object.freeze({
    key,
    url: `${MODELS_BASE_DIR}${key}.glb`,
    pivot: opts.pivot || 'bottom',
    targetHeight: opts.targetHeight,
    envMapIntensity: opts.envMapIntensity ?? DEFAULT_ENV_MAP_INTENSITY,
    roughnessFloor: Math.max(DEFAULT_ROUGHNESS_FLOOR, opts.roughnessFloor ?? DEFAULT_ROUGHNESS_FLOOR),
    castShadow: opts.castShadow !== undefined ? Boolean(opts.castShadow) : true,
    receiveShadow: opts.receiveShadow !== undefined ? Boolean(opts.receiveShadow) : true,
    category: opts.category || 'prop',
  });
}

/**
 * Canonical 14-prop 3A Hero .glb Asset Registry.
 * Drop uncompressed binary glTF 2.0 files matching these exact filenames into `assets/world3d/models/`.
 */
export const MODEL_CATALOG = Object.freeze({
  orrery_brass_celestial: defineModel('orrery_brass_celestial', {
    pivot: 'bottom',
    targetHeight: 1.55,
    envMapIntensity: 1.15,
    roughnessFloor: 0.14,
    category: 'study',
  }),
  crib_rococo_royal: defineModel('crib_rococo_royal', {
    pivot: 'bottom',
    targetHeight: 1.45,
    envMapIntensity: 0.85,
    roughnessFloor: 0.22,
    category: 'nursery',
  }),
  hydrangea_urn_porcelain: defineModel('hydrangea_urn_porcelain', {
    pivot: 'bottom',
    targetHeight: 1.35,
    envMapIntensity: 0.90,
    roughnessFloor: 0.16,
    category: 'botanical',
  }),
  rose_bush_moonwhite: defineModel('rose_bush_moonwhite', {
    pivot: 'bottom',
    targetHeight: 1.25,
    envMapIntensity: 0.65,
    roughnessFloor: 0.42,
    category: 'botanical',
  }),
  tree_fantasy_sakura: defineModel('tree_fantasy_sakura', {
    pivot: 'bottom',
    targetHeight: 6.20,
    envMapIntensity: 0.60,
    roughnessFloor: 0.48,
    category: 'tree',
  }),
  tree_fantasy_oak_lush: defineModel('tree_fantasy_oak_lush', {
    pivot: 'bottom',
    targetHeight: 6.80,
    envMapIntensity: 0.60,
    roughnessFloor: 0.50,
    category: 'tree',
  }),
  knight_armor_vesteria: defineModel('knight_armor_vesteria', {
    pivot: 'bottom',
    targetHeight: 2.15,
    envMapIntensity: 1.20,
    roughnessFloor: 0.14,
    category: 'decor',
  }),
  chandelier_crystal_baroque: defineModel('chandelier_crystal_baroque', {
    pivot: 'top',
    targetHeight: 2.10,
    envMapIntensity: 1.25,
    roughnessFloor: 0.12,
    castShadow: false,
    receiveShadow: false,
    category: 'lighting',
  }),
  fountain_porcelain_tier3: defineModel('fountain_porcelain_tier3', {
    pivot: 'bottom',
    targetHeight: 2.85,
    envMapIntensity: 0.95,
    roughnessFloor: 0.15,
    category: 'landmark',
  }),
  canopy_bed_princess: defineModel('canopy_bed_princess', {
    pivot: 'bottom',
    targetHeight: 2.75,
    envMapIntensity: 0.78,
    roughnessFloor: 0.28,
    category: 'bedroom',
  }),
  chair_gothic_ceremonial: defineModel('chair_gothic_ceremonial', {
    pivot: 'bottom',
    targetHeight: 1.55,
    envMapIntensity: 0.82,
    roughnessFloor: 0.26,
    category: 'furniture',
  }),
  telescope_brass_tripod: defineModel('telescope_brass_tripod', {
    pivot: 'bottom',
    targetHeight: 1.65,
    envMapIntensity: 1.15,
    roughnessFloor: 0.14,
    category: 'observatory',
  }),
  streetlamp_gothic_royal: defineModel('streetlamp_gothic_royal', {
    pivot: 'bottom',
    targetHeight: 3.90,
    envMapIntensity: 1.00,
    roughnessFloor: 0.18,
    category: 'lighting',
  }),
  plush_snow_fox: defineModel('plush_snow_fox', {
    pivot: 'bottom',
    targetHeight: 0.48,
    envMapIntensity: 0.55,
    roughnessFloor: 0.58,
    category: 'plush',
  }),
});

// ---------------------------------------------------------------------------
// Module-level caches & runtime state
// ---------------------------------------------------------------------------

const sharedLoader = new GLTFLoader();
const templateCache = new Map();     // cacheKey -> gltf result
const inflightLoads = new Map();     // cacheKey -> Promise<gltf | null>
const missingCache = new Set();      // cacheKey known absent/unreadable
const embeddedRegistry = new Map();  // key or url -> ArrayBuffer | Uint8Array | data URI / base64
const pendingMounts = new Set();     // active async mount Promises
const trackerStates = new WeakMap(); // tracker -> { disposed: boolean, cleanups: Set<Function> }

function isNodeHeadless() {
  return typeof window === 'undefined' || typeof document === 'undefined';
}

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

function resolveCatalogEntry(keyOrUrl) {
  if (typeof keyOrUrl !== 'string' || !keyOrUrl.trim()) {
    return { key: '', url: '', catalog: null };
  }
  const trimmed = keyOrUrl.trim();
  if (Object.prototype.hasOwnProperty.call(MODEL_CATALOG, trimmed)) {
    const entry = MODEL_CATALOG[trimmed];
    return { key: entry.key, url: entry.url, catalog: entry };
  }
  if (trimmed.startsWith('data:') || trimmed.includes('/') || /\.glb(\?.*)?$/i.test(trimmed)) {
    const matched = Object.values(MODEL_CATALOG).find((c) => c.url === trimmed);
    return { key: matched ? matched.key : trimmed, url: trimmed, catalog: matched || null };
  }
  return {
    key: trimmed,
    url: `${MODELS_BASE_DIR}${trimmed}.glb`,
    catalog: null,
  };
}

function getEmbeddedGLBData(key, url) {
  if (key && embeddedRegistry.has(key)) return embeddedRegistry.get(key);
  if (url && embeddedRegistry.has(url)) return embeddedRegistry.get(url);

  const g = typeof globalThis !== 'undefined' ? globalThis : null;
  const globalMap = g && g.__WORLD3D_GLB_DATA__;
  if (globalMap && typeof globalMap === 'object') {
    if (key && globalMap[key] !== undefined) return globalMap[key];
    if (url && globalMap[url] !== undefined) return globalMap[url];
  }
  return null;
}

function looksLikeValidGLB(buffer) {
  if (!buffer) return false;
  let bytes;
  if (buffer instanceof Uint8Array) bytes = buffer;
  else if (ArrayBuffer.isView(buffer)) bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  else if (buffer instanceof ArrayBuffer) bytes = new Uint8Array(buffer);
  else return false;
  if (bytes.byteLength < 12) return false;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, 12);
  return dv.getUint32(0, true) === GLB_MAGIC && dv.getUint32(4, true) === 2;
}

function normalizeBinaryInput(data) {
  if (!data) return null;
  if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) return data;
  if (typeof data === 'string') {
    const trimmed = data.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('data:')) {
      const comma = trimmed.indexOf(',');
      if (comma === -1) return null;
      return decodeBase64ToUint8Array(trimmed.slice(comma + 1));
    }
    return decodeBase64ToUint8Array(trimmed);
  }
  return null;
}

function resolveFetchUrl(url) {
  if (!url) return '';
  if (/^(https?:|tauri:|asset:|app:|blob:|data:|\/)/i.test(url)) return url;
  try {
    if (typeof document !== 'undefined' && document.baseURI) {
      return new URL(url, document.baseURI).href;
    }
  } catch (_) {}
  return url;
}

// ---------------------------------------------------------------------------
// Public embedded registry & cache controls
// ---------------------------------------------------------------------------

/**
 * Register an offline embedded .glb (ArrayBuffer, Uint8Array, base64, or data: URI)
 * for file:// standalone HTML bundles, Tauri inline packs, or Node verification.
 */
export function registerEmbeddedGLB(keyOrUrl, data) {
  if (!keyOrUrl || !data) return false;
  const { key, url } = resolveCatalogEntry(keyOrUrl);
  if (key) {
    embeddedRegistry.set(key, data);
    missingCache.delete(key);
  }
  if (url) {
    embeddedRegistry.set(url, data);
    missingCache.delete(url);
  }
  return true;
}

export function hasEmbeddedGLB(keyOrUrl) {
  const { key, url } = resolveCatalogEntry(keyOrUrl);
  return getEmbeddedGLBData(key, url) !== null;
}

/**
 * Load & cache a glTF 2.0 binary (.glb) asset by catalog key or URL.
 * Resolves to the cached GLTF result object, or `null` if unavailable/missing/offline.
 * Never throws unhandled rejections or retries known-missing URLs.
 */
export function loadGLB(urlOrKey, opts = {}) {
  const { key, url } = resolveCatalogEntry(urlOrKey);
  const cacheKey = url || key;
  if (!cacheKey) return Promise.resolve(null);

  // Explicit one-off binary override (not stored in global cache unless requested)
  if (opts && opts.glbData) {
    const bin = normalizeBinaryInput(opts.glbData);
    if (!bin || !looksLikeValidGLB(bin)) return Promise.resolve(null);
    return sharedLoader.parseAsync(bin, '').catch(() => null);
  }

  if (!opts.forceReload) {
    if (templateCache.has(cacheKey)) {
      return Promise.resolve(templateCache.get(cacheKey));
    }
    if (missingCache.has(cacheKey)) {
      return Promise.resolve(null);
    }
    if (inflightLoads.has(cacheKey)) {
      return inflightLoads.get(cacheKey);
    }
  }

  // 1. Offline embedded registry / data URI path (works on HTTP, file://, Tauri, and Node!)
  const embedded = getEmbeddedGLBData(key, url) || (url.startsWith('data:') ? url : null);
  if (embedded !== null) {
    const bin = normalizeBinaryInput(embedded);
    if (!bin || !looksLikeValidGLB(bin)) {
      missingCache.add(cacheKey);
      return Promise.resolve(null);
    }
    const p = sharedLoader
      .parseAsync(bin, '')
      .then((gltf) => {
        if (gltf && gltf.scene) {
          templateCache.set(cacheKey, gltf);
          return gltf;
        }
        missingCache.add(cacheKey);
        return null;
      })
      .catch(() => {
        missingCache.add(cacheKey);
        return null;
      })
      .finally(() => {
        inflightLoads.delete(cacheKey);
      });
    inflightLoads.set(cacheKey, p);
    return p;
  }

  // 2. Guard non-fetchable environments cleanly:
  //    - Headless Node (unless caller explicitly supplied an http(s) URL + fetch)
  //    - file:// protocol without embedded data (avoids browser CORS error spam)
  if (opts.disableFetch === true) {
    return Promise.resolve(null);
  }
  if (isFileProtocol()) {
    missingCache.add(cacheKey);
    return Promise.resolve(null);
  }
  if (isNodeHeadless() && !/^https?:/i.test(url)) {
    return Promise.resolve(null);
  }
  if (typeof fetch !== 'function') {
    missingCache.add(cacheKey);
    return Promise.resolve(null);
  }

  // 3. HTTP / Tauri local static asset fetch with GLB magic verification
  const resolvedUrl = resolveFetchUrl(url);
  const p = fetch(resolvedUrl)
    .then((res) => {
      if (!res || !res.ok) return null;
      const contentType = (res.headers && res.headers.get('content-type')) || '';
      if (/text\/html|text\/plain/i.test(contentType)) return null;
      return res.arrayBuffer();
    })
    .then((buf) => {
      if (!buf || !looksLikeValidGLB(buf)) {
        missingCache.add(cacheKey);
        return null;
      }
      const basePath = resolvedUrl.includes('/') ? resolvedUrl.slice(0, resolvedUrl.lastIndexOf('/') + 1) : '';
      return sharedLoader.parseAsync(buf, basePath).then((gltf) => {
        if (gltf && gltf.scene) {
          templateCache.set(cacheKey, gltf);
          return gltf;
        }
        missingCache.add(cacheKey);
        return null;
      });
    })
    .catch(() => {
      missingCache.add(cacheKey);
      return null;
    })
    .finally(() => {
      inflightLoads.delete(cacheKey);
    });

  inflightLoads.set(cacheKey, p);
  return p;
}

/**
 * Preload a list of model keys (or all MODEL_CATALOG keys if omitted).
 */
export function preloadModels(keys) {
  const list = Array.isArray(keys) && keys.length > 0 ? keys : Object.keys(MODEL_CATALOG);
  return Promise.all(list.map((k) => loadGLB(k)));
}

export function getPendingModelCount() {
  return inflightLoads.size + pendingMounts.size;
}

export function whenAllModelsLoaded(timeoutMs = 8000) {
  const snapshot = [...inflightLoads.values(), ...pendingMounts.values()];
  if (snapshot.length === 0) {
    return Promise.resolve({ pending: 0, timedOut: false });
  }
  const ms = Math.max(0, Number.isFinite(Number(timeoutMs)) ? Number(timeoutMs) : 8000);
  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const finish = (timedOut) => {
      if (settled) return;
      settled = true;
      if (timer !== null) clearTimeout(timer);
      resolve({ pending: getPendingModelCount(), timedOut });
    };
    if (ms > 0) timer = setTimeout(() => finish(true), ms);
    Promise.allSettled(snapshot).then(() => finish(false));
  });
}

export function getModelCacheStats() {
  return {
    cached: templateCache.size,
    inflight: inflightLoads.size,
    missing: missingCache.size,
    embedded: embeddedRegistry.size,
    pendingMounts: pendingMounts.size,
  };
}

/**
 * Dispose all cached GLTF template GPU resources (geometries, materials, textures, bitmaps)
 * and reset lookup caches. Safe to call on full engine teardown or tests.
 */
export function clearModelCache({ keepEmbedded = true } = {}) {
  for (const gltf of templateCache.values()) {
    try {
      if (gltf && typeof gltf.dispose === 'function') gltf.dispose();
    } catch (_) {}
  }
  templateCache.clear();
  inflightLoads.clear();
  missingCache.clear();
  if (!keepEmbedded) embeddedRegistry.clear();
}

// ---------------------------------------------------------------------------
// Tracker lifecycle hooking & safe fallback sub-tracker
// ---------------------------------------------------------------------------

function ensureTrackerState(tracker) {
  if (!tracker || typeof tracker !== 'object') {
    return { disposed: false, cleanups: new Set() };
  }
  let st = trackerStates.get(tracker);
  if (st) return st;

  st = { disposed: false, cleanups: new Set() };
  trackerStates.set(tracker, st);

  if (typeof tracker.dispose === 'function') {
    const origDispose = tracker.dispose.bind(tracker);
    tracker.dispose = function wrappedWorldModelsDispose() {
      st.disposed = true;
      for (const fn of Array.from(st.cleanups)) {
        try { fn(); } catch (_) {}
      }
      st.cleanups.clear();
      return origDispose();
    };
  }
  return st;
}

function createSubTracker() {
  const geos = [];
  const mats = [];
  const texs = [];
  let disposed = false;
  return {
    get count() {
      return geos.length + mats.length + texs.length;
    },
    geo(g) { if (g) geos.push(g); return g; },
    mat(m) { if (m) mats.push(m); return m; },
    tex(t) { if (t) texs.push(t); return t; },
    mesh(g, m) {
      if (g) geos.push(g);
      if (m) mats.push(m);
      return new THREE.Mesh(g, m);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const g of geos) { try { g.dispose(); } catch (_) {} }
      for (const m of mats) { try { m.dispose(); } catch (_) {} }
      for (const t of texs) { try { t.dispose(); } catch (_) {} }
      geos.length = 0;
      mats.length = 0;
      texs.length = 0;
    },
  };
}

function disposeFallbackObject(root, fbTracker, opts = {}) {
  if (fbTracker && fbTracker.count > 0) {
    fbTracker.dispose();
    return;
  }
  if (!root || opts.disposeFallback === false) return;

  const seenGeos = new Set();
  const seenMats = new Set();
  root.traverse((obj) => {
    if (!obj) return;
    if (obj.geometry && (!obj.geometry.userData || obj.geometry.userData.shared !== true)) {
      seenGeos.add(obj.geometry);
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && (!m.userData || m.userData.shared !== true)) {
          seenMats.add(m);
        }
      }
    }
  });
  for (const g of seenGeos) {
    try { g.dispose(); } catch (_) {}
  }
  // Never dispose textures on fallback materials — they may be shared cached worldTex/texLib instances.
  for (const m of seenMats) {
    try { m.dispose(); } catch (_) {}
  }
}

// ---------------------------------------------------------------------------
// Scene cloning, scale/pivot normalization, shadow & PBR calibration
// ---------------------------------------------------------------------------

function calibrateAndCloneMaterials(root, tracker, catalog, opts, ownedMaterials) {
  const matCloneMap = new Map();
  const castShadow = opts.castShadow !== undefined
    ? Boolean(opts.castShadow)
    : (catalog ? catalog.castShadow : true);
  const receiveShadow = opts.receiveShadow !== undefined
    ? Boolean(opts.receiveShadow)
    : (catalog ? catalog.receiveShadow : true);
  const envMapIntensity = Math.max(
    0.1,
    Math.min(
      2.5,
      Number(opts.envMapIntensity ?? (catalog ? catalog.envMapIntensity : DEFAULT_ENV_MAP_INTENSITY)) || DEFAULT_ENV_MAP_INTENSITY
    )
  );
  const nonGlassRoughnessFloor = Math.max(
    DEFAULT_ROUGHNESS_FLOOR,
    Number(opts.roughnessFloor ?? (catalog ? catalog.roughnessFloor : DEFAULT_ROUGHNESS_FLOOR)) || DEFAULT_ROUGHNESS_FLOOR
  );

  const calibrateSingle = (srcMat, mesh) => {
    if (!srcMat) return srcMat;
    let mat = matCloneMap.get(srcMat);
    if (!mat) {
      mat = typeof srcMat.clone === 'function' ? srcMat.clone() : srcMat;
      matCloneMap.set(srcMat, mat);
      ownedMaterials.push(mat);
      if (tracker && typeof tracker.mat === 'function') {
        tracker.mat(mat);
      }

      // Hard rule: strictly zero transmission
      if ('transmission' in mat) {
        mat.transmission = 0;
      }

      const label = `${mat.name || ''} ${(mesh && mesh.name) || ''}`;
      const isGlassLike = Boolean(mat.transparent && mat.opacity < 0.92) || GLASS_NAME_RE.test(label);

      if (typeof mat.roughness === 'number' && Number.isFinite(mat.roughness)) {
        const floor = isGlassLike ? GLASS_ROUGHNESS_FLOOR : nonGlassRoughnessFloor;
        mat.roughness = Math.max(floor, Math.min(1.0, mat.roughness));
      }

      if ('envMapIntensity' in mat) {
        mat.envMapIntensity = envMapIntensity;
      }

      if (opts.emissiveIntensity !== undefined && 'emissiveIntensity' in mat) {
        mat.emissiveIntensity = Number(opts.emissiveIntensity);
      }

      // Boost texture anisotropy safely on PBR maps
      const texSlots = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'];
      for (const slot of texSlots) {
        const t = mat[slot];
        if (t && typeof t === 'object' && 'anisotropy' in t) {
          t.anisotropy = Math.max(Number(t.anisotropy) || 1, 4);
        }
      }

      if (typeof opts.onMaterial === 'function') {
        try { opts.onMaterial(mat, mesh); } catch (_) {}
      }

      mat.needsUpdate = true;
    }
    return mat;
  };

  root.traverse((obj) => {
    if (!obj || !obj.isMesh) return;
    obj.castShadow = castShadow;
    obj.receiveShadow = receiveShadow;
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map((m) => calibrateSingle(m, obj));
    } else if (obj.material) {
      obj.material = calibrateSingle(obj.material, obj);
    }
  });
}

function buildNormalizedHeroGroup(gltf, tracker, catalog, opts, ownedMaterials) {
  const clonedScene = gltf.scene.clone(true);
  calibrateAndCloneMaterials(clonedScene, tracker, catalog, opts, ownedMaterials);

  // If this GLTF came from one-off opts.glbData (not in global templateCache),
  // register its geometries/textures on tracker so tracker.dispose() cleans everything.
  if (opts && opts.glbData && gltf.resources) {
    if (tracker && typeof tracker.geo === 'function') {
      for (const g of gltf.resources.geometries) tracker.geo(g);
    }
    if (tracker && typeof tracker.tex === 'function') {
      for (const t of gltf.resources.textures) tracker.tex(t);
    }
  }

  const alignGroup = new THREE.Group();
  alignGroup.name = 'glb_aligned_root';
  alignGroup.add(clonedScene);
  alignGroup.updateMatrixWorld(true);

  const rawBox = new THREE.Box3().setFromObject(alignGroup);
  const rawSize = new THREE.Vector3();
  if (!rawBox.isEmpty()) {
    rawBox.getSize(rawSize);
  }

  let scaleFactor = 1.0;
  const hasValidBox = !rawBox.isEmpty() &&
    Number.isFinite(rawSize.x) && Number.isFinite(rawSize.y) && Number.isFinite(rawSize.z);

  if (opts.modelScale !== undefined && Number(opts.modelScale) > 0) {
    scaleFactor = Number(opts.modelScale);
  } else if (hasValidBox) {
    const targetH = opts.targetHeight !== undefined
      ? Number(opts.targetHeight)
      : (opts.targetWidth === undefined && opts.targetDepth === undefined && opts.maxDimension === undefined && catalog
        ? catalog.targetHeight
        : undefined);
    const targetW = opts.targetWidth !== undefined ? Number(opts.targetWidth) : undefined;
    const targetD = opts.targetDepth !== undefined ? Number(opts.targetDepth) : undefined;
    const maxDim = opts.maxDimension !== undefined ? Number(opts.maxDimension) : undefined;

    if (targetH > 0 && rawSize.y > 1e-5) {
      scaleFactor = targetH / rawSize.y;
    } else if (targetW > 0) {
      const refW = rawSize.x > 1e-5 ? rawSize.x : Math.max(rawSize.x, rawSize.z);
      if (refW > 1e-5) scaleFactor = targetW / refW;
    } else if (targetD > 0 && rawSize.z > 1e-5) {
      scaleFactor = targetD / rawSize.z;
    } else if (maxDim > 0) {
      const m = Math.max(rawSize.x, rawSize.y, rawSize.z);
      if (m > 1e-5) scaleFactor = maxDim / m;
    }
  }

  if (Number.isFinite(scaleFactor) && scaleFactor > 0) {
    alignGroup.scale.setScalar(scaleFactor);
  }
  alignGroup.updateMatrixWorld(true);

  // Align pivot cleanly in local space
  const pivotMode = String(opts.pivot || (catalog ? catalog.pivot : 'bottom')).toLowerCase();
  if (hasValidBox && pivotMode !== 'none' && pivotMode !== 'raw') {
    const scaledBox = new THREE.Box3().setFromObject(alignGroup);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    if (pivotMode === 'top') {
      alignGroup.position.set(-center.x, -scaledBox.max.y, -center.z);
    } else if (pivotMode === 'center') {
      alignGroup.position.set(-center.x, -center.y, -center.z);
    } else {
      // Default 'bottom': minY = 0, centered in X/Z
      alignGroup.position.set(-center.x, -scaledBox.min.y, -center.z);
    }
  }

  const heroWrapper = new THREE.Group();
  heroWrapper.name = `glb_hero_${(catalog && catalog.key) || 'custom'}`;
  heroWrapper.add(alignGroup);

  if (typeof opts.rotationY === 'number' && Number.isFinite(opts.rotationY)) {
    heroWrapper.rotation.y = opts.rotationY;
  }
  if (opts.offset) {
    if (Array.isArray(opts.offset)) {
      heroWrapper.position.set(
        Number(opts.offset[0]) || 0,
        Number(opts.offset[1]) || 0,
        Number(opts.offset[2]) || 0
      );
    } else if (typeof opts.offset === 'object') {
      heroWrapper.position.set(
        Number(opts.offset.x) || 0,
        Number(opts.offset.y) || 0,
        Number(opts.offset.z) || 0
      );
    }
  }

  heroWrapper.updateMatrixWorld(true);
  return heroWrapper;
}

function requestEngineRedraw() {
  try {
    if (
      typeof window !== 'undefined' &&
      window.WorldStage3D &&
      typeof window.WorldStage3D._requestImmediateRender === 'function'
    ) {
      window.WorldStage3D._requestImmediateRender();
    }
  } catch (_) {}
}

/**
 * Mount a procedural fallback immediately on frame 0 inside a container THREE.Group,
 * then asynchronously load `assets/world3d/models/<modelKey>.glb` (cached).
 * Once loaded, normalizes scale/pivot, calibrates shadows & PBR materials (zero transmission),
 * cleanly swaps out & disposes the fallback, and mounts the 3A hero mesh inside the same container
 * (preserving world transform, interactables, and reversible tracker.dispose()).
 *
 * @param {object} tracker Scene resource tracker (from helpers.createTracker())
 * @param {string} modelKey Canonical MODEL_CATALOG key or .glb URL
 * @param {Function|THREE.Object3D} fallbackBuilder Procedural builder `(fbTracker) => THREE.Object3D`
 * @param {object} [opts]
 * @returns {THREE.Group} Stable container group mounted synchronously on frame 0
 */
export function mountGLBOrFallback(tracker, modelKey, fallbackBuilder, opts = {}) {
  const { key, url, catalog } = resolveCatalogEntry(modelKey);
  const trackerState = ensureTrackerState(tracker);
  const fbTracker = createSubTracker();
  const ownedMaterials = [];

  const container = new THREE.Group();
  container.name = opts.name || `glb_slot_${key || 'prop'}`;

  if (opts.position) {
    if (Array.isArray(opts.position)) {
      container.position.set(Number(opts.position[0]) || 0, Number(opts.position[1]) || 0, Number(opts.position[2]) || 0);
    } else if (typeof opts.position === 'object') {
      container.position.set(Number(opts.position.x) || 0, Number(opts.position.y) || 0, Number(opts.position.z) || 0);
    }
  }
  if (opts.rotation) {
    if (Array.isArray(opts.rotation)) {
      container.rotation.set(Number(opts.rotation[0]) || 0, Number(opts.rotation[1]) || 0, Number(opts.rotation[2]) || 0);
    } else if (typeof opts.rotation === 'object') {
      container.rotation.set(Number(opts.rotation.x) || 0, Number(opts.rotation.y) || 0, Number(opts.rotation.z) || 0);
    }
  }

  // 1. Build & mount procedural fallback synchronously (zero flicker, 100% Node dry-run safe)
  let fallbackObj = null;
  try {
    if (typeof fallbackBuilder === 'function') {
      fallbackObj = fallbackBuilder(fbTracker);
    } else if (fallbackBuilder && fallbackBuilder.isObject3D) {
      fallbackObj = fallbackBuilder;
    }
  } catch (_) {
    fallbackObj = null;
  }
  if (!fallbackObj || !fallbackObj.isObject3D) {
    fallbackObj = new THREE.Group();
    fallbackObj.name = `glb_placeholder_${key || 'prop'}`;
  }
  container.add(fallbackObj);

  let swapped = false;
  let heroWrapper = null;

  // Register cleanup on tracker.dispose()
  const cleanup = () => {
    if (!swapped) {
      fbTracker.dispose();
    }
    for (const m of ownedMaterials) {
      try { m.dispose(); } catch (_) {}
    }
    ownedMaterials.length = 0;
  };
  trackerState.cleanups.add(cleanup);

  container.userData.modelKey = key || modelKey;
  container.userData.modelUrl = url;
  container.userData.glbState = 'fallback';
  container.userData.isFallback = true;
  container.userData.fallbackRoot = fallbackObj;
  container.userData.heroRoot = null;
  container.userData.animations = [];

  // 2. Kick off async cached .glb load & seamless hot-swap
  const mountPromise = loadGLB(url || modelKey, opts).then((gltf) => {
    if (trackerState.disposed) {
      if (opts && opts.glbData && gltf && typeof gltf.dispose === 'function') {
        gltf.dispose();
      }
      return { loaded: false, disposed: true, container, heroRoot: null, animations: [] };
    }

    if (!gltf || !gltf.scene) {
      container.userData.glbState = 'fallback-only';
      return { loaded: false, disposed: false, container, heroRoot: null, animations: [] };
    }

    heroWrapper = buildNormalizedHeroGroup(gltf, tracker, catalog, opts, ownedMaterials);

    // Preserve interactable metadata if the fallback carried any
    if (fallbackObj && fallbackObj.userData && fallbackObj.userData.interactable !== undefined) {
      heroWrapper.userData.interactable = fallbackObj.userData.interactable;
    }

    // Atomic child swap inside the stable container group
    if (fallbackObj && fallbackObj.parent === container) {
      container.remove(fallbackObj);
    }
    disposeFallbackObject(fallbackObj, fbTracker, opts);
    fallbackObj = null;

    container.add(heroWrapper);
    swapped = true;

    container.userData.glbState = 'loaded';
    container.userData.isFallback = false;
    container.userData.fallbackRoot = null;
    container.userData.heroRoot = heroWrapper;
    container.userData.animations = Array.isArray(gltf.animations) ? gltf.animations : [];

    if (typeof opts.onLoaded === 'function') {
      try { opts.onLoaded(heroWrapper, gltf, container); } catch (_) {}
    }

    requestEngineRedraw();
    return {
      loaded: true,
      disposed: false,
      container,
      heroRoot: heroWrapper,
      animations: container.userData.animations,
    };
  });

  pendingMounts.add(mountPromise);
  mountPromise.finally(() => {
    pendingMounts.delete(mountPromise);
  });

  container.userData.ready = mountPromise;
  return container;
}

export default {
  MODEL_CATALOG,
  loadGLB,
  mountGLBOrFallback,
  registerEmbeddedGLB,
  hasEmbeddedGLB,
  preloadModels,
  getPendingModelCount,
  whenAllModelsLoaded,
  clearModelCache,
  getModelCacheStats,
};
