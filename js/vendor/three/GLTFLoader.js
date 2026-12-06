/**
 * Offline Pure-JS glTF 2.0 Binary (.glb) Loader for Three.js r170
 * Zero external CDN, zero WASM, works across HTTP, Tauri desktop, file:// data-URI, and headless Node.
 *
 * Supported glTF 2.0 features:
 * - GLB v2 header + JSON chunk (0x4E4F534A) + BIN chunk (0x004E4942)
 * - Data-URI embedded glTF JSON buffers (for offline/bundled fallbacks)
 * - Scenes, node hierarchy, TRS and 4x4 matrix transforms, cameras, basic TRS animations
 * - Meshes & primitives (TRIANGLES, TRIANGLE_STRIP, TRIANGLE_FAN, LINES, POINTS), indexed & non-indexed
 * - Attributes: POSITION, NORMAL, TEXCOORD_0..3, COLOR_0, TANGENT
 * - Interleaved byteStride, normalized integer attributes, and sparse accessors
 * - Embedded images (bufferView PNG/JPEG/WebP via Blob + createImageBitmap / Image, headless Node placeholder)
 * - Proper SRGBColorSpace (baseColor/emissive) & NoColorSpace (normal/metallicRoughness/occlusion)
 * - pbrMetallicRoughness, normalTexture, occlusionTexture, emissiveTexture/emissiveFactor,
 *   alphaMode (OPAQUE / MASK / BLEND), doubleSided,
 *   KHR_materials_emissive_strength, KHR_materials_unlit, KHR_texture_transform
 * - Strict zero-transmission policy (KHR_materials_transmission approximated safely without transmission)
 * - Deterministic resource tracking & full dispose() of geometries, materials, textures, and ImageBitmaps
 */

import * as THREE from './three.module.min.js';

const GLB_MAGIC = 0x46546c67; // 'glTF'
const GLB_VERSION = 2;
const CHUNK_TYPE_JSON = 0x4e4f534a; // 'JSON'
const CHUNK_TYPE_BIN = 0x004e4942; // 'BIN\0'

const COMPONENT_TYPED_ARRAY = Object.freeze({
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
});

const TYPE_SIZES = Object.freeze({
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT2: 4,
  MAT3: 9,
  MAT4: 16,
});

const WEBGL_WRAPPINGS = Object.freeze({
  33071: THREE.ClampToEdgeWrapping,
  33648: THREE.MirroredRepeatWrapping,
  10497: THREE.RepeatWrapping,
});

const WEBGL_FILTERS = Object.freeze({
  9728: THREE.NearestFilter,
  9729: THREE.LinearFilter,
  9984: THREE.NearestMipmapNearestFilter,
  9985: THREE.LinearMipmapNearestFilter,
  9986: THREE.NearestMipmapLinearFilter,
  9987: THREE.LinearMipmapLinearFilter,
});

const ATTRIBUTE_MAP = Object.freeze({
  POSITION: 'position',
  NORMAL: 'normal',
  TANGENT: 'tangent',
  TEXCOORD_0: 'uv',
  TEXCOORD_1: 'uv1',
  TEXCOORD_2: 'uv2',
  TEXCOORD_3: 'uv3',
  COLOR_0: 'color',
});

const UNSUPPORTED_WASM_EXTENSIONS = new Set([
  'KHR_draco_mesh_compression',
  'EXT_meshopt_compression',
]);

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BASE64_LOOKUP = (() => {
  const table = new Uint8Array(256);
  table.fill(255);
  for (let i = 0; i < BASE64_CHARS.length; i++) {
    table[BASE64_CHARS.charCodeAt(i)] = i;
  }
  return table;
})();

function decodeUTF8(bytes) {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8').decode(bytes);
  }
  let out = '';
  let i = 0;
  const len = bytes.length;
  while (i < len) {
    const c = bytes[i++];
    if (c < 0x80) {
      out += String.fromCharCode(c);
    } else if (c >= 0xc0 && c < 0xe0) {
      const c2 = bytes[i++];
      out += String.fromCharCode(((c & 0x1f) << 6) | (c2 & 0x3f));
    } else if (c >= 0xe0 && c < 0xf0) {
      const c2 = bytes[i++];
      const c3 = bytes[i++];
      out += String.fromCharCode(((c & 0x0f) << 12) | ((c2 & 0x3f) << 6) | (c3 & 0x3f));
    } else {
      const c2 = bytes[i++];
      const c3 = bytes[i++];
      const c4 = bytes[i++];
      const cp = (((c & 0x07) << 18) | ((c2 & 0x3f) << 12) | ((c3 & 0x3f) << 6) | (c4 & 0x3f)) - 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return out;
}

export function decodeBase64ToUint8Array(base64) {
  const clean = String(base64 || '').replace(/[^A-Za-z0-9+/=]/g, '');
  if (!clean.length) return new Uint8Array(0);
  if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
    const buf = Buffer.from(clean, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength).slice();
  }
  if (typeof atob === 'function') {
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  let pad = 0;
  if (clean.endsWith('==')) pad = 2;
  else if (clean.endsWith('=')) pad = 1;
  const outLen = ((clean.length * 3) >> 2) - pad;
  const out = new Uint8Array(outLen);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = BASE64_LOOKUP[clean.charCodeAt(i)] & 63;
    const b = BASE64_LOOKUP[clean.charCodeAt(i + 1)] & 63;
    const c = BASE64_LOOKUP[clean.charCodeAt(i + 2)] & 63;
    const d = BASE64_LOOKUP[clean.charCodeAt(i + 3)] & 63;
    if (p < outLen) out[p++] = (a << 2) | (b >> 4);
    if (p < outLen) out[p++] = ((b & 15) << 4) | (c >> 2);
    if (p < outLen) out[p++] = ((c & 3) << 6) | d;
  }
  return out;
}

function encodeUint8ArrayToBase64(bytes) {
  if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  if (typeof btoa === 'function') {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += BASE64_CHARS[b0 >> 2];
    out += BASE64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? BASE64_CHARS[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? BASE64_CHARS[b2 & 63] : '=';
  }
  return out;
}

function parseDataURI(uri) {
  const comma = uri.indexOf(',');
  if (comma === -1) return null;
  const header = uri.slice(5, comma);
  const payload = uri.slice(comma + 1);
  const isBase64 = /;base64/i.test(header);
  const mimeType = (header.split(';')[0] || 'application/octet-stream').trim();
  if (isBase64) {
    return { mimeType, bytes: decodeBase64ToUint8Array(payload) };
  }
  const decoded = decodeURIComponent(payload);
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i) & 0xff;
  return { mimeType, bytes };
}

function sniffImageMime(bytes, declared) {
  if (declared && typeof declared === 'string' && declared.trim()) return declared.trim();
  if (bytes && bytes.length >= 12) {
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) {
      return 'image/webp';
    }
  }
  return 'image/png';
}

function toUint8View(input) {
  if (input instanceof Uint8Array) return input;
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  return null;
}

function readDataViewComponent(dv, offset, componentType) {
  switch (componentType) {
    case 5120: return dv.getInt8(offset);
    case 5121: return dv.getUint8(offset);
    case 5122: return dv.getInt16(offset, true);
    case 5123: return dv.getUint16(offset, true);
    case 5125: return dv.getUint32(offset, true);
    case 5126: return dv.getFloat32(offset, true);
    default:
      throw new Error(`GLTFLoader: Unsupported accessor componentType ${componentType}`);
  }
}

function readBufferSliceAsTypedArray(bufBytes, byteOffset, count, itemSize, componentType, byteStride) {
  const Ctor = COMPONENT_TYPED_ARRAY[componentType];
  if (!Ctor) {
    throw new Error(`GLTFLoader: Unsupported componentType ${componentType}`);
  }
  const bpe = Ctor.BYTES_PER_ELEMENT;
  const elemBytes = itemSize * bpe;
  const stride = byteStride && byteStride > 0 ? byteStride : elemBytes;

  if (count === 0) return new Ctor(0);

  const requiredEnd = byteOffset + (count - 1) * stride + elemBytes;
  if (byteOffset < 0 || requiredEnd > bufBytes.byteLength) {
    throw new Error(
      `GLTFLoader: Accessor slice out of bounds (offset=${byteOffset}, requiredEnd=${requiredEnd}, bufferLen=${bufBytes.byteLength})`
    );
  }

  // Tightly packed fast path: slice guarantees alignment and immutability of source BIN chunk
  if (stride === elemBytes) {
    const copied = bufBytes.slice(byteOffset, byteOffset + count * elemBytes);
    return new Ctor(copied.buffer, 0, count * itemSize);
  }

  // Interleaved / strided path: DataView handles arbitrary byte offsets and strides safely
  const out = new Ctor(count * itemSize);
  const dv = new DataView(bufBytes.buffer, bufBytes.byteOffset, bufBytes.byteLength);
  let writeIdx = 0;
  for (let i = 0; i < count; i++) {
    const base = byteOffset + i * stride;
    for (let c = 0; c < itemSize; c++) {
      out[writeIdx++] = readDataViewComponent(dv, base + c * bpe, componentType);
    }
  }
  return out;
}

function convertStripOrFanIndices(srcIndices, vertexCount, mode) {
  const count = srcIndices ? srcIndices.length : vertexCount;
  if (count < 3) return new Uint16Array(0);
  const indexAt = srcIndices ? (i) => srcIndices[i] : (i) => i;
  const triCount = count - 2;
  const IndexCtor = vertexCount > 65535 ? Uint32Array : Uint16Array;
  const out = new IndexCtor(triCount * 3);
  let w = 0;
  if (mode === 5) {
    // TRIANGLE_STRIP
    for (let i = 0; i < triCount; i++) {
      const a = indexAt(i);
      const b = indexAt(i + 1);
      const c = indexAt(i + 2);
      if ((i & 1) === 0) {
        out[w++] = a; out[w++] = b; out[w++] = c;
      } else {
        out[w++] = b; out[w++] = a; out[w++] = c;
      }
    }
  } else {
    // TRIANGLE_FAN
    const v0 = indexAt(0);
    for (let i = 1; i < count - 1; i++) {
      out[w++] = v0;
      out[w++] = indexAt(i);
      out[w++] = indexAt(i + 1);
    }
  }
  return out;
}

function decodeImageBytes(bytes, mimeType, bitmapsSet) {
  const safeMime = sniffImageMime(bytes, mimeType);

  // Headless Node environment: return a lightweight 1x1 white placeholder descriptor
  if (typeof createImageBitmap !== 'function' && typeof Image === 'undefined') {
    return Promise.resolve({
      data: new Uint8Array([255, 255, 255, 255]),
      width: 1,
      height: 1,
      _isHeadlessPlaceholder: true,
      _mimeType: safeMime,
    });
  }

  const copyBytes = bytes.slice();

  // Preferred browser/Tauri path: Blob -> createImageBitmap (zero base64 overhead, async off-main-thread decode)
  if (typeof Blob !== 'undefined' && typeof createImageBitmap === 'function') {
    const blob = new Blob([copyBytes], { type: safeMime });
    const tryBitmap = () => {
      try {
        return createImageBitmap(blob, {
          premultiplyAlpha: 'none',
          colorSpaceConversion: 'none',
        }).catch(() => createImageBitmap(blob));
      } catch (_) {
        return createImageBitmap(blob);
      }
    };
    return tryBitmap().then(
      (bitmap) => {
        if (bitmapsSet && bitmap) bitmapsSet.add(bitmap);
        return bitmap;
      },
      () => decodeImageViaElement(copyBytes, safeMime)
    );
  }

  return decodeImageViaElement(copyBytes, safeMime);
}

function decodeImageViaElement(bytes, mimeType) {
  if (typeof Image === 'undefined') {
    return Promise.resolve({
      data: new Uint8Array([255, 255, 255, 255]),
      width: 1,
      height: 1,
      _isHeadlessPlaceholder: true,
      _mimeType: mimeType,
    });
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    let objectUrl = null;
    const cleanup = () => {
      if (objectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try { URL.revokeObjectURL(objectUrl); } catch (_) {}
        objectUrl = null;
      }
    };
    img.onload = () => {
      cleanup();
      resolve(img);
    };
    img.onerror = (err) => {
      cleanup();
      reject(new Error(`GLTFLoader: Failed to decode embedded image (${mimeType}): ${err && err.message ? err.message : 'decode error'}`));
    };

    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      try {
        objectUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
        img.src = objectUrl;
        return;
      } catch (_) {
        cleanup();
      }
    }

    img.src = `data:${mimeType};base64,${encodeUint8ArrayToBase64(bytes)}`;
  });
}

function loadExternalImageElement(url, crossOrigin) {
  if (typeof Image === 'undefined') {
    return Promise.resolve({
      data: new Uint8Array([255, 255, 255, 255]),
      width: 1,
      height: 1,
      _isHeadlessPlaceholder: true,
    });
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`GLTFLoader: Failed to load image URI "${url}"`));
    img.src = url;
  });
}

function applyTextureTransform(texture, transform) {
  if (!transform || typeof transform !== 'object') return;
  const ox = Array.isArray(transform.offset) ? Number(transform.offset[0]) || 0 : 0;
  const oy = Array.isArray(transform.offset) ? Number(transform.offset[1]) || 0 : 0;
  const sx = Array.isArray(transform.scale) ? Number(transform.scale[0]) : 1;
  const sy = Array.isArray(transform.scale) ? Number(transform.scale[1]) : 1;
  const rot = typeof transform.rotation === 'number' && Number.isFinite(transform.rotation) ? transform.rotation : 0;

  if (typeof transform.texCoord === 'number') {
    texture.channel = transform.texCoord;
  }

  texture.offset.set(ox, oy);
  texture.repeat.set(Number.isFinite(sx) ? sx : 1, Number.isFinite(sy) ? sy : 1);
  texture.rotation = rot;

  // glTF KHR_texture_transform defines exact order T * R * S; when rotation != 0 and sx != sy,
  // Three.js setUvTransform computes T * S * R, so build exact T * R * S into texture.matrix.
  if (rot !== 0 && Math.abs(texture.repeat.x - texture.repeat.y) > 1e-6) {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const rX = texture.repeat.x;
    const rY = texture.repeat.y;
    texture.matrixAutoUpdate = false;
    texture.matrix.set(
      c * rX, s * rY, ox,
      -s * rX, c * rY, oy,
      0, 0, 1
    );
  }
}

function parseGLBContainer(input) {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.startsWith('data:')) {
      const parsed = parseDataURI(trimmed);
      if (!parsed) throw new Error('GLTFLoader: Malformed data URI');
      return parseGLBContainer(parsed.bytes);
    }
    if (trimmed.startsWith('{')) {
      return { json: JSON.parse(trimmed), binChunk: null };
    }
    // Raw base64 fallback
    return parseGLBContainer(decodeBase64ToUint8Array(trimmed));
  }

  if (input && typeof input === 'object' && !ArrayBuffer.isView(input) && !(input instanceof ArrayBuffer)) {
    if (input.asset && typeof input.asset === 'object') {
      return { json: input, binChunk: null };
    }
  }

  const bytes = toUint8View(input);
  if (!bytes || bytes.byteLength < 12) {
    throw new Error('GLTFLoader: Invalid or truncated GLB buffer (< 12 bytes)');
  }

  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = dv.getUint32(0, true);

  // Allow UTF-8 glTF JSON passed as ArrayBuffer
  if (magic !== GLB_MAGIC) {
    const firstNonWs = bytes.find((b) => b !== 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d);
    if (firstNonWs === 0x7b /* '{' */) {
      return { json: JSON.parse(decodeUTF8(bytes)), binChunk: null };
    }
    throw new Error(`GLTFLoader: Invalid GLB magic 0x${magic.toString(16)} (expected 0x46546c67)`);
  }

  const version = dv.getUint32(4, true);
  if (version !== GLB_VERSION) {
    throw new Error(`GLTFLoader: Unsupported glTF binary version ${version} (expected 2)`);
  }

  const declaredLength = dv.getUint32(8, true);
  if (declaredLength > bytes.byteLength || declaredLength < 12) {
    throw new Error(`GLTFLoader: GLB length mismatch (header=${declaredLength}, actual=${bytes.byteLength})`);
  }

  let json = null;
  let binChunk = null;
  let offset = 12;

  while (offset + 8 <= declaredLength) {
    const chunkLength = dv.getUint32(offset, true);
    const chunkType = dv.getUint32(offset + 4, true);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkLength;
    if (chunkEnd > declaredLength) {
      throw new Error(`GLTFLoader: GLB chunk exceeds declared length (end=${chunkEnd}, total=${declaredLength})`);
    }
    const slice = bytes.subarray(chunkStart, chunkEnd);
    if (chunkType === CHUNK_TYPE_JSON) {
      json = JSON.parse(decodeUTF8(slice));
    } else if (chunkType === CHUNK_TYPE_BIN) {
      binChunk = slice;
    }
    offset = chunkEnd;
  }

  if (!json || typeof json !== 'object') {
    throw new Error('GLTFLoader: Missing JSON chunk in GLB container');
  }

  return { json, binChunk };
}

class GLBParserContext {
  constructor(json, binChunk, options = {}) {
    this.json = json;
    this.binChunk = binChunk;
    this.path = options.path || '';
    this.resourcePath = options.resourcePath || this.path || '';
    this.crossOrigin = options.crossOrigin || 'anonymous';

    this.buffers = [];
    this.accessorCache = new Map();
    this.imagePromiseCache = new Map();
    this.materialCache = new Map();
    this.materialVariantCache = new Map();

    this.resources = {
      geometries: new Set(),
      materials: new Set(),
      textures: new Set(),
      bitmaps: new Set(),
    };
  }

  validateExtensions() {
    const req = this.json.extensionsRequired;
    if (!Array.isArray(req)) return;
    for (const ext of req) {
      if (UNSUPPORTED_WASM_EXTENSIONS.has(ext)) {
        throw new Error(
          `GLTFLoader: Extension "${ext}" requires WASM and is disabled in offline pure-JS mode. Export uncompressed .glb.`
        );
      }
    }
  }

  resolveBuffers() {
    const defs = Array.isArray(this.json.buffers) ? this.json.buffers : [];
    for (let i = 0; i < defs.length; i++) {
      const def = defs[i] || {};
      if (!def.uri) {
        if (i === 0 && this.binChunk) {
          this.buffers[i] = this.binChunk;
        } else {
          throw new Error(`GLTFLoader: Buffer ${i} has no URI and no BIN chunk available`);
        }
      } else if (def.uri.startsWith('data:')) {
        const parsed = parseDataURI(def.uri);
        if (!parsed) throw new Error(`GLTFLoader: Failed to decode data URI for buffer ${i}`);
        this.buffers[i] = parsed.bytes;
      } else {
        throw new Error(`GLTFLoader: External non-embedded buffer "${def.uri}" is unsupported; embed binary data in .glb`);
      }
    }
  }

  getBufferViewBytes(bvIndex) {
    const defs = this.json.bufferViews || [];
    const bv = defs[bvIndex];
    if (!bv) throw new Error(`GLTFLoader: Invalid bufferView index ${bvIndex}`);
    const buf = this.buffers[bv.buffer];
    if (!buf) throw new Error(`GLTFLoader: Invalid buffer index ${bv.buffer} in bufferView ${bvIndex}`);
    const offset = bv.byteOffset || 0;
    const length = bv.byteLength;
    if (offset < 0 || offset + length > buf.byteLength) {
      throw new Error(`GLTFLoader: bufferView ${bvIndex} out of bounds`);
    }
    return {
      bytes: buf.subarray(offset, offset + length),
      byteStride: bv.byteStride || 0,
    };
  }

  getAccessorData(accessorIndex) {
    if (this.accessorCache.has(accessorIndex)) {
      return this.accessorCache.get(accessorIndex);
    }
    const defs = this.json.accessors || [];
    const acc = defs[accessorIndex];
    if (!acc) throw new Error(`GLTFLoader: Invalid accessor index ${accessorIndex}`);

    const Ctor = COMPONENT_TYPED_ARRAY[acc.componentType];
    if (!Ctor) throw new Error(`GLTFLoader: Unsupported accessor componentType ${acc.componentType}`);
    const itemSize = TYPE_SIZES[acc.type];
    if (!itemSize) throw new Error(`GLTFLoader: Unsupported accessor type "${acc.type}"`);
    const count = acc.count || 0;

    let array;
    if (acc.bufferView !== undefined) {
      const bv = this.getBufferViewBytes(acc.bufferView);
      const accOffset = acc.byteOffset || 0;
      array = readBufferSliceAsTypedArray(bv.bytes, accOffset, count, itemSize, acc.componentType, bv.byteStride);
    } else {
      array = new Ctor(count * itemSize);
    }

    // Apply sparse accessor patches if present (glTF 2.0 Section 5.1)
    if (acc.sparse && acc.sparse.count > 0) {
      const sp = acc.sparse;
      const spCount = sp.count;
      const idxBv = this.getBufferViewBytes(sp.indices.bufferView);
      const idxArr = readBufferSliceAsTypedArray(
        idxBv.bytes,
        sp.indices.byteOffset || 0,
        spCount,
        1,
        sp.indices.componentType,
        0
      );
      const valBv = this.getBufferViewBytes(sp.values.bufferView);
      const valArr = readBufferSliceAsTypedArray(
        valBv.bytes,
        sp.values.byteOffset || 0,
        spCount,
        itemSize,
        acc.componentType,
        0
      );
      for (let i = 0; i < spCount; i++) {
        const targetElem = idxArr[i];
        if (targetElem >= count) continue;
        const dstBase = targetElem * itemSize;
        const srcBase = i * itemSize;
        for (let c = 0; c < itemSize; c++) {
          array[dstBase + c] = valArr[srcBase + c];
        }
      }
    }

    const entry = {
      array,
      itemSize,
      count,
      componentType: acc.componentType,
      normalized: Boolean(acc.normalized),
    };
    this.accessorCache.set(accessorIndex, entry);
    return entry;
  }

  loadImage(imageIndex) {
    if (this.imagePromiseCache.has(imageIndex)) {
      return this.imagePromiseCache.get(imageIndex);
    }
    const defs = this.json.images || [];
    const imgDef = defs[imageIndex];
    if (!imgDef) {
      return Promise.reject(new Error(`GLTFLoader: Invalid image index ${imageIndex}`));
    }

    let p;
    if (imgDef.bufferView !== undefined) {
      const bv = this.getBufferViewBytes(imgDef.bufferView);
      p = decodeImageBytes(bv.bytes, imgDef.mimeType, this.resources.bitmaps);
    } else if (typeof imgDef.uri === 'string') {
      if (imgDef.uri.startsWith('data:')) {
        const parsed = parseDataURI(imgDef.uri);
        if (!parsed) {
          p = Promise.reject(new Error(`GLTFLoader: Malformed image data URI at index ${imageIndex}`));
        } else {
          p = decodeImageBytes(parsed.bytes, imgDef.mimeType || parsed.mimeType, this.resources.bitmaps);
        }
      } else {
        const resolved = this.resourcePath ? `${this.resourcePath}${imgDef.uri}` : imgDef.uri;
        p = loadExternalImageElement(resolved, this.crossOrigin);
      }
    } else {
      p = Promise.reject(new Error(`GLTFLoader: Image ${imageIndex} has neither bufferView nor uri`));
    }

    this.imagePromiseCache.set(imageIndex, p);
    return p;
  }

  async loadTextureFromInfo(texInfo, colorSpace) {
    if (!texInfo || typeof texInfo.index !== 'number') return null;
    const texDefs = this.json.textures || [];
    const texDef = texDefs[texInfo.index];
    if (!texDef || typeof texDef.source !== 'number') return null;

    const image = await this.loadImage(texDef.source);
    let texture;
    if (image && image._isHeadlessPlaceholder) {
      texture = new THREE.DataTexture(image.data, image.width, image.height, THREE.RGBAFormat);
      texture.userData.headlessPlaceholder = true;
    } else {
      texture = new THREE.Texture(image);
    }

    texture.flipY = false;
    texture.colorSpace = colorSpace;
    texture.name = texDef.name || `gltf_tex_${texInfo.index}`;

    const samplers = this.json.samplers || [];
    const sampler = typeof texDef.sampler === 'number' ? samplers[texDef.sampler] : null;
    texture.wrapS = (sampler && WEBGL_WRAPPINGS[sampler.wrapS]) || THREE.RepeatWrapping;
    texture.wrapT = (sampler && WEBGL_WRAPPINGS[sampler.wrapT]) || THREE.RepeatWrapping;
    texture.magFilter = (sampler && WEBGL_FILTERS[sampler.magFilter]) || THREE.LinearFilter;
    texture.minFilter = (sampler && WEBGL_FILTERS[sampler.minFilter]) || THREE.LinearMipmapLinearFilter;

    if (typeof texInfo.texCoord === 'number') {
      texture.channel = texInfo.texCoord;
    }

    const transform = texInfo.extensions && texInfo.extensions.KHR_texture_transform;
    if (transform) {
      applyTextureTransform(texture, transform);
    }

    texture.needsUpdate = true;
    this.resources.textures.add(texture);
    return texture;
  }

  async loadMaterial(materialIndex) {
    const cacheKey = materialIndex === undefined || materialIndex === null ? '__default__' : materialIndex;
    if (this.materialCache.has(cacheKey)) {
      return this.materialCache.get(cacheKey);
    }

    const defs = this.json.materials || [];
    const def = typeof materialIndex === 'number' ? defs[materialIndex] : null;

    if (!def) {
      const defMat = new THREE.MeshStandardMaterial({
        name: 'glTF_DefaultMaterial',
        color: 0xffffff,
        metalness: 1.0,
        roughness: 1.0,
      });
      this.resources.materials.add(defMat);
      this.materialCache.set(cacheKey, defMat);
      return defMat;
    }

    const pbr = def.pbrMetallicRoughness || {};
    const exts = def.extensions || {};
    const isUnlit = Boolean(exts.KHR_materials_unlit);

    const mat = isUnlit
      ? new THREE.MeshBasicMaterial()
      : new THREE.MeshStandardMaterial();

    mat.name = def.name || `gltf_mat_${materialIndex}`;
    if (def.extras !== undefined) mat.userData = { ...def.extras };

    // Base color factor (glTF linear RGBA)
    const baseColor = Array.isArray(pbr.baseColorFactor) ? pbr.baseColorFactor : [1, 1, 1, 1];
    mat.color.setRGB(
      Number(baseColor[0] ?? 1),
      Number(baseColor[1] ?? 1),
      Number(baseColor[2] ?? 1),
      THREE.LinearSRGBColorSpace
    );
    const baseAlpha = Number(baseColor[3] ?? 1);

    const pendingTex = [];

    if (pbr.baseColorTexture) {
      pendingTex.push(
        this.loadTextureFromInfo(pbr.baseColorTexture, THREE.SRGBColorSpace).then((t) => {
          if (t) mat.map = t;
        })
      );
    }

    if (!isUnlit) {
      mat.metalness = typeof pbr.metallicFactor === 'number' ? pbr.metallicFactor : 1.0;
      mat.roughness = typeof pbr.roughnessFactor === 'number' ? pbr.roughnessFactor : 1.0;

      if (pbr.metallicRoughnessTexture) {
        pendingTex.push(
          this.loadTextureFromInfo(pbr.metallicRoughnessTexture, THREE.NoColorSpace).then((t) => {
            if (t) {
              mat.metalnessMap = t;
              mat.roughnessMap = t;
            }
          })
        );
      }

      if (def.normalTexture) {
        const nScale = typeof def.normalTexture.scale === 'number' ? def.normalTexture.scale : 1.0;
        mat.normalScale = new THREE.Vector2(nScale, nScale);
        pendingTex.push(
          this.loadTextureFromInfo(def.normalTexture, THREE.NoColorSpace).then((t) => {
            if (t) mat.normalMap = t;
          })
        );
      }

      if (def.occlusionTexture) {
        mat.aoMapIntensity = typeof def.occlusionTexture.strength === 'number' ? def.occlusionTexture.strength : 1.0;
        pendingTex.push(
          this.loadTextureFromInfo(def.occlusionTexture, THREE.NoColorSpace).then((t) => {
            if (t) mat.aoMap = t;
          })
        );
      }

      const emis = Array.isArray(def.emissiveFactor) ? def.emissiveFactor : [0, 0, 0];
      mat.emissive.setRGB(
        Number(emis[0] ?? 0),
        Number(emis[1] ?? 0),
        Number(emis[2] ?? 0),
        THREE.LinearSRGBColorSpace
      );

      if (def.emissiveTexture) {
        pendingTex.push(
          this.loadTextureFromInfo(def.emissiveTexture, THREE.SRGBColorSpace).then((t) => {
            if (t) mat.emissiveMap = t;
          })
        );
      }

      const emisExt = exts.KHR_materials_emissive_strength;
      if (emisExt && typeof emisExt.emissiveStrength === 'number' && Number.isFinite(emisExt.emissiveStrength)) {
        mat.emissiveIntensity = Math.max(0, emisExt.emissiveStrength);
      }
    }

    // Alpha handling (OPAQUE / MASK / BLEND)
    const alphaMode = def.alphaMode || 'OPAQUE';
    if (alphaMode === 'BLEND') {
      mat.transparent = true;
      mat.depthWrite = false;
      mat.opacity = Math.max(0, Math.min(1, baseAlpha));
    } else if (alphaMode === 'MASK') {
      mat.transparent = false;
      mat.depthWrite = true;
      mat.alphaTest = typeof def.alphaCutoff === 'number' ? def.alphaCutoff : 0.5;
      mat.opacity = Math.max(0, Math.min(1, baseAlpha));
    } else {
      mat.transparent = false;
      mat.depthWrite = true;
      mat.opacity = 1.0;
    }

    // Strictly zero transmission: if a source GLB declares KHR_materials_transmission, approximate safely
    if (exts.KHR_materials_transmission && !mat.transparent) {
      const tf = Number(exts.KHR_materials_transmission.transmissionFactor || 0);
      if (tf > 0.05) {
        mat.transparent = true;
        mat.depthWrite = false;
        mat.opacity = Math.max(0.28, Math.min(0.92, 1.0 - tf * 0.55));
      }
    }

    mat.side = def.doubleSided ? THREE.DoubleSide : THREE.FrontSide;

    if (pendingTex.length > 0) {
      await Promise.all(pendingTex);
    }

    mat.needsUpdate = true;
    this.resources.materials.add(mat);
    this.materialCache.set(cacheKey, mat);
    return mat;
  }

  getMaterialVariant(baseMaterial, needsVertexColors) {
    if (!needsVertexColors) return baseMaterial;
    const key = `${baseMaterial.uuid}::vc`;
    if (this.materialVariantCache.has(key)) {
      return this.materialVariantCache.get(key);
    }
    const clone = baseMaterial.clone();
    clone.vertexColors = true;
    clone.needsUpdate = true;
    this.resources.materials.add(clone);
    this.materialVariantCache.set(key, clone);
    return clone;
  }

  buildPrimitiveGeometry(primitive) {
    const geometry = new THREE.BufferGeometry();
    const attrs = primitive.attributes || {};
    let vertexCount = 0;

    for (const [gltfAttr, accIndex] of Object.entries(attrs)) {
      const threeAttr = ATTRIBUTE_MAP[gltfAttr];
      if (!threeAttr) continue;
      const acc = this.getAccessorData(accIndex);
      const bufAttr = new THREE.BufferAttribute(acc.array, acc.itemSize, acc.normalized);
      geometry.setAttribute(threeAttr, bufAttr);
      if (threeAttr === 'position') vertexCount = acc.count;
    }

    const mode = primitive.mode !== undefined ? primitive.mode : 4;

    if (primitive.indices !== undefined) {
      const idxAcc = this.getAccessorData(primitive.indices);
      let idxArray = idxAcc.array;
      if (idxArray instanceof Uint8Array) {
        idxArray = new Uint16Array(idxArray);
      }
      if (mode === 5 || mode === 6) {
        idxArray = convertStripOrFanIndices(idxArray, vertexCount, mode);
      }
      geometry.setIndex(new THREE.BufferAttribute(idxArray, 1));
    } else if (mode === 5 || mode === 6) {
      const triIndices = convertStripOrFanIndices(null, vertexCount, mode);
      geometry.setIndex(new THREE.BufferAttribute(triIndices, 1));
    }

    // Ensure valid normals exist for triangle meshes
    if ((mode === 4 || mode === 5 || mode === 6) && geometry.attributes.position && !geometry.attributes.normal) {
      geometry.computeVertexNormals();
    }

    if (geometry.attributes.position && geometry.attributes.position.count > 0) {
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    }

    this.resources.geometries.add(geometry);
    return { geometry, mode, hasVertexColors: Boolean(attrs.COLOR_0 !== undefined) };
  }

  async buildMesh(meshIndex, nodeName) {
    const meshDefs = this.json.meshes || [];
    const meshDef = meshDefs[meshIndex];
    if (!meshDef) throw new Error(`GLTFLoader: Invalid mesh index ${meshIndex}`);

    const primitives = Array.isArray(meshDef.primitives) ? meshDef.primitives : [];
    const built = [];

    for (let i = 0; i < primitives.length; i++) {
      const prim = primitives[i];
      const { geometry, mode, hasVertexColors } = this.buildPrimitiveGeometry(prim);
      let obj;

      if (mode === 0) {
        const baseMat = await this.loadMaterial(prim.material);
        const ptMat = new THREE.PointsMaterial({
          color: baseMat.color ? baseMat.color.clone() : new THREE.Color(0xffffff),
          size: 0.05,
          vertexColors: hasVertexColors,
        });
        this.resources.materials.add(ptMat);
        obj = new THREE.Points(geometry, ptMat);
      } else if (mode === 1 || mode === 2 || mode === 3) {
        const baseMat = await this.loadMaterial(prim.material);
        const lineMat = new THREE.LineBasicMaterial({
          color: baseMat.color ? baseMat.color.clone() : new THREE.Color(0xffffff),
          vertexColors: hasVertexColors,
        });
        this.resources.materials.add(lineMat);
        if (mode === 1) obj = new THREE.LineSegments(geometry, lineMat);
        else if (mode === 2) obj = new THREE.LineLoop(geometry, lineMat);
        else obj = new THREE.Line(geometry, lineMat);
      } else {
        const baseMat = await this.loadMaterial(prim.material);
        const mat = this.getMaterialVariant(baseMat, hasVertexColors);
        obj = new THREE.Mesh(geometry, mat);
      }

      obj.name = primitives.length === 1
        ? (nodeName || meshDef.name || `mesh_${meshIndex}`)
        : `${nodeName || meshDef.name || `mesh_${meshIndex}`}_prim_${i}`;

      if (prim.extras !== undefined) obj.userData = { ...prim.extras };
      built.push(obj);
    }

    if (built.length === 1) {
      if (meshDef.extras !== undefined) {
        built[0].userData = { ...meshDef.extras, ...built[0].userData };
      }
      return built[0];
    }

    const group = new THREE.Group();
    group.name = nodeName || meshDef.name || `mesh_${meshIndex}`;
    if (meshDef.extras !== undefined) group.userData = { ...meshDef.extras };
    for (const child of built) group.add(child);
    return group;
  }

  buildCamera(cameraIndex) {
    const defs = this.json.cameras || [];
    const def = defs[cameraIndex];
    if (!def) return null;
    let cam = null;
    if (def.type === 'perspective' && def.perspective) {
      const p = def.perspective;
      cam = new THREE.PerspectiveCamera(
        THREE.MathUtils.radToDeg(p.yfov || Math.PI / 3),
        p.aspectRatio || 1,
        p.znear || 0.01,
        p.zfar || 2000
      );
    } else if (def.type === 'orthographic' && def.orthographic) {
      const o = def.orthographic;
      cam = new THREE.OrthographicCamera(
        -o.xmag, o.xmag, o.ymag, -o.ymag, o.znear || 0.01, o.zfar || 2000
      );
    }
    if (cam && def.name) cam.name = def.name;
    return cam;
  }

  buildAnimations(nodesByIndex) {
    const animDefs = this.json.animations;
    if (!Array.isArray(animDefs) || animDefs.length === 0) return [];
    const clips = [];

    for (let a = 0; a < animDefs.length; a++) {
      const anim = animDefs[a];
      const tracks = [];
      const channels = Array.isArray(anim.channels) ? anim.channels : [];
      const samplers = Array.isArray(anim.samplers) ? anim.samplers : [];

      for (const ch of channels) {
        const target = ch && ch.target;
        const sampler = samplers[ch.sampler];
        if (!target || typeof target.node !== 'number' || !sampler) continue;
        const targetObj = nodesByIndex[target.node];
        if (!targetObj) continue;

        const propMap = {
          translation: { name: 'position', TrackCtor: THREE.VectorKeyframeTrack },
          rotation: { name: 'quaternion', TrackCtor: THREE.QuaternionKeyframeTrack },
          scale: { name: 'scale', TrackCtor: THREE.VectorKeyframeTrack },
        };
        const mapping = propMap[target.path];
        if (!mapping) continue;

        const inputAcc = this.getAccessorData(sampler.input);
        const outputAcc = this.getAccessorData(sampler.output);
        if (!inputAcc || !outputAcc) continue;

        let interpolation = THREE.InterpolateLinear;
        if (sampler.interpolation === 'STEP') interpolation = THREE.InterpolateDiscrete;

        const trackName = `${targetObj.uuid}.${mapping.name}`;
        const values = outputAcc.array instanceof Float32Array
          ? outputAcc.array
          : new Float32Array(outputAcc.array);
        const times = inputAcc.array instanceof Float32Array
          ? inputAcc.array
          : new Float32Array(inputAcc.array);

        // Skip CUBICSPLINE tangent triples gracefully by sampling middle values
        let finalValues = values;
        if (sampler.interpolation === 'CUBICSPLINE') {
          const stride = outputAcc.itemSize;
          const kfCount = times.length;
          finalValues = new Float32Array(kfCount * stride);
          for (let k = 0; k < kfCount; k++) {
            const srcOff = (k * 3 + 1) * stride;
            const dstOff = k * stride;
            for (let s = 0; s < stride; s++) finalValues[dstOff + s] = values[srcOff + s];
          }
        }

        tracks.push(new mapping.TrackCtor(trackName, times, finalValues, interpolation));
      }

      if (tracks.length > 0) {
        clips.push(new THREE.AnimationClip(anim.name || `animation_${a}`, -1, tracks));
      }
    }

    return clips;
  }

  async parseAll() {
    this.validateExtensions();
    this.resolveBuffers();

    const nodeDefs = Array.isArray(this.json.nodes) ? this.json.nodes : [];
    const nodesByIndex = new Array(nodeDefs.length);
    const cameras = [];

    // 1. Instantiate all nodes
    for (let i = 0; i < nodeDefs.length; i++) {
      const def = nodeDefs[i] || {};
      let obj;
      if (typeof def.mesh === 'number') {
        obj = await this.buildMesh(def.mesh, def.name);
      } else if (typeof def.camera === 'number') {
        const cam = this.buildCamera(def.camera);
        if (cam) {
          cameras.push(cam);
          obj = cam;
        } else {
          obj = new THREE.Group();
        }
      } else {
        obj = new THREE.Group();
      }

      if (def.name && !obj.name) obj.name = def.name;
      else if (def.name) obj.name = def.name;

      // Apply TRS or 4x4 column-major matrix
      if (Array.isArray(def.matrix) && def.matrix.length === 16) {
        const m = new THREE.Matrix4().fromArray(def.matrix);
        m.decompose(obj.position, obj.quaternion, obj.scale);
      } else {
        if (Array.isArray(def.translation) && def.translation.length === 3) {
          obj.position.fromArray(def.translation);
        }
        if (Array.isArray(def.rotation) && def.rotation.length === 4) {
          obj.quaternion.fromArray(def.rotation);
        }
        if (Array.isArray(def.scale) && def.scale.length === 3) {
          obj.scale.fromArray(def.scale);
        }
      }

      if (def.extras !== undefined) {
        obj.userData = { ...obj.userData, ...def.extras };
      }

      nodesByIndex[i] = obj;
    }

    // 2. Wire parent-child hierarchy
    const hasParent = new Uint8Array(nodeDefs.length);
    for (let i = 0; i < nodeDefs.length; i++) {
      const def = nodeDefs[i];
      if (!def || !Array.isArray(def.children)) continue;
      const parentObj = nodesByIndex[i];
      for (const childIdx of def.children) {
        const childObj = nodesByIndex[childIdx];
        if (childObj && childObj !== parentObj) {
          parentObj.add(childObj);
          hasParent[childIdx] = 1;
        }
      }
    }

    // 3. Assemble scenes
    const sceneDefs = Array.isArray(this.json.scenes) ? this.json.scenes : [];
    const scenes = [];
    if (sceneDefs.length > 0) {
      for (let s = 0; s < sceneDefs.length; s++) {
        const sDef = sceneDefs[s] || {};
        const sceneGroup = new THREE.Group();
        sceneGroup.name = sDef.name || `Scene_${s}`;
        if (sDef.extras !== undefined) sceneGroup.userData = { ...sDef.extras };
        if (Array.isArray(sDef.nodes)) {
          for (const rootIdx of sDef.nodes) {
            if (nodesByIndex[rootIdx]) sceneGroup.add(nodesByIndex[rootIdx]);
          }
        }
        sceneGroup.updateMatrixWorld(true);
        scenes.push(sceneGroup);
      }
    } else {
      const fallbackScene = new THREE.Group();
      fallbackScene.name = 'Scene';
      for (let i = 0; i < nodesByIndex.length; i++) {
        if (!hasParent[i] && nodesByIndex[i]) fallbackScene.add(nodesByIndex[i]);
      }
      fallbackScene.updateMatrixWorld(true);
      scenes.push(fallbackScene);
    }

    const defaultIdx = typeof this.json.scene === 'number' ? this.json.scene : 0;
    const primaryScene = scenes[defaultIdx] || scenes[0] || new THREE.Group();
    const animations = this.buildAnimations(nodesByIndex);
    const resources = this.resources;

    let isDisposed = false;
    const dispose = () => {
      if (isDisposed) return;
      isDisposed = true;
      for (const g of resources.geometries) {
        try { g.dispose(); } catch (_) {}
      }
      for (const m of resources.materials) {
        try { m.dispose(); } catch (_) {}
      }
      for (const t of resources.textures) {
        try { t.dispose(); } catch (_) {}
      }
      for (const bm of resources.bitmaps) {
        try { if (bm && typeof bm.close === 'function') bm.close(); } catch (_) {}
      }
      resources.geometries.clear();
      resources.materials.clear();
      resources.textures.clear();
      resources.bitmaps.clear();
    };

    return {
      scene: primaryScene,
      scenes,
      cameras,
      animations,
      asset: this.json.asset || { version: '2.0' },
      parser: {
        json: this.json,
        nodeCount: nodeDefs.length,
        geometryCount: resources.geometries.size,
        materialCount: resources.materials.size,
        textureCount: resources.textures.size,
      },
      userData: this.json.extras ? { ...this.json.extras } : {},
      resources,
      dispose,
    };
  }
}

export class GLTFLoader {
  constructor(manager) {
    this.manager = manager || THREE.DefaultLoadingManager;
    this.crossOrigin = 'anonymous';
    this.withCredentials = false;
    this.path = '';
    this.resourcePath = '';
  }

  setCrossOrigin(value) {
    this.crossOrigin = value;
    return this;
  }

  setWithCredentials(value) {
    this.withCredentials = Boolean(value);
    return this;
  }

  setPath(path) {
    this.path = path || '';
    return this;
  }

  setResourcePath(resourcePath) {
    this.resourcePath = resourcePath || '';
    return this;
  }

  parse(data, path, onLoad, onError) {
    const resourcePath = this.resourcePath || path || '';
    try {
      const { json, binChunk } = parseGLBContainer(data);
      const ctx = new GLBParserContext(json, binChunk, {
        path: path || '',
        resourcePath,
        crossOrigin: this.crossOrigin,
      });
      ctx.parseAll().then(
        (result) => {
          if (typeof onLoad === 'function') onLoad(result);
        },
        (err) => {
          if (typeof onError === 'function') onError(err);
          else console.error(err);
        }
      );
    } catch (err) {
      if (typeof onError === 'function') onError(err);
      else console.error(err);
    }
  }

  parseAsync(data, path = '') {
    return new Promise((resolve, reject) => {
      this.parse(data, path, resolve, reject);
    });
  }

  load(url, onLoad, onProgress, onError) {
    const resolvedUrl = this.path && !/^([a-z]+:|\/)/i.test(url) ? `${this.path}${url}` : url;
    const basePath = resolvedUrl.includes('/') ? resolvedUrl.slice(0, resolvedUrl.lastIndexOf('/') + 1) : '';

    // Fast offline path: data URI requires zero fetch()
    if (typeof resolvedUrl === 'string' && resolvedUrl.startsWith('data:')) {
      this.parse(resolvedUrl, '', onLoad, onError);
      return;
    }

    if (typeof fetch !== 'function') {
      const err = new Error(`GLTFLoader: fetch() is unavailable for "${resolvedUrl}"`);
      if (typeof onError === 'function') onError(err);
      return;
    }

    const fetchOpts = this.withCredentials ? { credentials: 'include' } : undefined;
    fetch(resolvedUrl, fetchOpts)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`GLTFLoader: HTTP ${res.status} loading "${resolvedUrl}"`);
        }
        return res.arrayBuffer();
      })
      .then((buffer) => {
        if (typeof onProgress === 'function') {
          try { onProgress({ loaded: buffer.byteLength, total: buffer.byteLength, lengthComputable: true }); } catch (_) {}
        }
        this.parse(buffer, basePath, onLoad, onError);
      })
      .catch((err) => {
        if (typeof onError === 'function') onError(err);
      });
  }

  loadAsync(url, onProgress) {
    return new Promise((resolve, reject) => {
      this.load(url, resolve, onProgress, reject);
    });
  }
}

export default GLTFLoader;
