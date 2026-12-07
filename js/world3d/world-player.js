/**
 * world-player.js
 * HD-2D 2.5D Sprite Character & NPC Controller for 《转生千金》.
 * Directly decodes window.PIXEL_SPRITE_BANK RLE frames (sylvia_silver, sylvia_young,
 * sylvia_disguise, beatrice, alice, aino, noelle, etc.) onto crisp nearest-neighbor
 * WebGL textures with walk/run/idle animations, directional-light soft contact shadow,
 * zero-GC footstep particle pool (rain splashes/rings & snow/petal dust), and wet reflection.
 */

const BANK_CHARS =
  '.abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&()_+-=<>?[]{}|~';
const BANK_LUT = new Int8Array(128).fill(-1);
for (let i = 0; i < BANK_CHARS.length; i++) {
  const c = BANK_CHARS.charCodeAt(i);
  if (c < 128) BANK_LUT[c] = i;
}

export const BASE_FOOT_Y = 0.004;

export function measureSpriteFootRow(spriteDef, frameIdx = 0) {
  const w = spriteDef?.w || 142;
  const h = spriteDef?.h || 124;
  const rows = spriteDef?.frames?.[frameIdx] || spriteDef?.frames?.[0];
  const pal = spriteDef?.palette || [];
  let lowestPixelRow = -1;
  if (rows) {
    for (let y = 0; y < Math.min(h, rows.length); y++) {
      const row = rows[y];
      let x = 0;
      let i = 0;
      const len = row.length;
      while (i < len && x < w) {
        const ch = row[i++];
        let count = 1;
        if (i < len && row[i] === '*') {
          i++;
          let num = 0;
          while (i < len) {
            const d = row.charCodeAt(i) - 48;
            if (d >= 0 && d <= 9) { num = num * 10 + d; i++; }
            else break;
          }
          count = num || 1;
        }
        const code = ch.charCodeAt(0);
        const pi = code < 128 ? BANK_LUT[code] : -1;
        if (pi > 0 && pal[pi] && count > 0) {
          lowestPixelRow = y;
          break;
        }
        x += count;
      }
    }
  }
  const anchorFootY = Array.isArray(spriteDef?.anchors?.feet) ? spriteDef.anchors.feet[1] : undefined;
  const hasAnchor = typeof anchorFootY === 'number' && Number.isFinite(anchorFootY) && anchorFootY >= 0 && anchorFootY < h;
  if (lowestPixelRow >= 0) {
    // Cross-checked with def.anchors?.feet?.[1]: honor real lowest opaque boot row
    // so boot soles sit strictly flush on canvas bottom y = h - 1 without clipping.
    return lowestPixelRow;
  }
  return hasAnchor ? Math.round(anchorFootY) : (h - 1);
}

export function decodeRLEFrameToCanvas(spriteDef, frameIdx, footShiftPx) {
  const w = spriteDef.w || 142;
  const h = spriteDef.h || 124;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const rows = spriteDef.frames?.[frameIdx] || spriteDef.frames?.[0];
  if (!rows) return c;
  const pal = spriteDef.palette || [];
  const shiftY = footShiftPx === undefined
    ? Math.max(0, h - 1 - measureSpriteFootRow(spriteDef, 0))
    : Math.max(0, Math.round(footShiftPx || 0));

  for (let y = 0; y < Math.min(h, rows.length); y++) {
    const destY = y + shiftY;
    if (destY < 0 || destY >= h) continue;
    const row = rows[y];
    let x = 0;
    let i = 0;
    const len = row.length;
    while (i < len && x < w) {
      const ch = row[i++];
      let count = 1;
      if (i < len && row[i] === '*') {
        i++;
        let num = 0;
        while (i < len) {
          const d = row.charCodeAt(i) - 48;
          if (d >= 0 && d <= 9) { num = num * 10 + d; i++; }
          else break;
        }
        count = num || 1;
      }
      const code = ch.charCodeAt(0);
      const pi = code < 128 ? BANK_LUT[code] : -1;
      if (pi > 0 && pal[pi]) {
        ctx.fillStyle = pal[pi];
        ctx.fillRect(x, destY, count, 1);
      }
      x += count;
    }
  }
  return c;
}

/** Crisp procedural pixel-art fallback if PIXEL_SPRITE_BANK isn't loaded */
function createFallbackSylviaCanvas(frame = 0, silver = true) {
  const w = 64, h = 84;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const bob = frame === 1 ? -2 : frame === 2 ? 1 : 0;
  const step = frame === 1 ? 3 : frame === 2 ? -3 : 0;
  // +4px downward alignment so boot soles sit strictly flush on bottom row y = h - 1 (83)
  const fy = 4;
  // Hair cloak
  ctx.fillStyle = silver ? '#d8ecff' : '#1e293b';
  ctx.beginPath(); ctx.ellipse(32, 34 + fy + bob, 15, 22, 0, 0, Math.PI * 2); ctx.fill();
  // Dress
  ctx.fillStyle = silver ? '#1d4ed8' : '#263656';
  ctx.beginPath(); ctx.moveTo(22, 42 + fy + bob); ctx.lineTo(42, 42 + fy + bob); ctx.lineTo(48, 70 + fy + bob); ctx.lineTo(16, 70 + fy + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(28, 44 + fy + bob, 8, 22);
  // Boots (y = 74..83, flush with canvas bottom row)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(24 + step, 70 + fy, 6, 10);
  ctx.fillRect(34 - step, 70 + fy, 6, 10);
  // Face
  ctx.fillStyle = '#fde2cc';
  ctx.beginPath(); ctx.arc(32, 24 + fy + bob, 9, 0, Math.PI * 2); ctx.fill();
  // Eyes
  ctx.fillStyle = '#1658eb';
  ctx.fillRect(28, 23 + fy + bob, 2, 3);
  ctx.fillRect(34, 23 + fy + bob, 2, 3);
  // Silver ribbon & ice crest
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(24, 14 + fy + bob, 16, 3);
  return c;
}

const FOOTSTEP_POOL_SIZE = 24;
const WALK_SPEED_THRESHOLD = 1.6;
const TELEPORT_RESET_DIST = 4.5;

const KIND_NONE = 0;
const KIND_DROP = 1;
const KIND_RING = 2;
const KIND_DUST = 3;
const KIND_PETAL = 4;

// Default sun positions matching TIME_PRESETS in world-atmosphere.js
const DEFAULT_SUN_PRESETS = Object.freeze({
  dawn: [-18, 20, 14],
  day: [-12, 24, 15],
  dusk: [22, 8.5, 11],
  sunset: [22, 8.5, 11],
  night: [11, 21, -15],
});

/** Soft white-alpha radial mask texture (128x128 with 4px zero-alpha border, tinted via material.color) */
function createRadialMaskCanvas(stops) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
  for (let i = 0; i < stops.length; i++) {
    g.addColorStop(stops[i][0], `rgba(255,255,255,${stops[i][1]})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

/**
 * 128x128 2x2 procedural footstep sprite atlas (zero external assets):
 *   (0,0) top-left     -> ice-blue water droplet bead  (atlasU=0.0, atlasV=0.5)
 *   (1,0) top-right    -> expanding ground water ring  (atlasU=0.5, atlasV=0.5)
 *   (0,1) bottom-left  -> luminous micro snow-dust     (atlasU=0.0, atlasV=0.0)
 *   (1,1) bottom-right -> delicate white flower petal  (atlasU=0.5, atlasV=0.0)
 */
function createFootstepAtlasCanvas() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  // 1. Top-left (0..64, 0..64): translucent ice-blue splash droplet bead
  const dg = ctx.createRadialGradient(32, 33, 2, 32, 33, 22);
  dg.addColorStop(0, 'rgba(235,249,255,0.72)');
  dg.addColorStop(0.45, 'rgba(170,224,255,0.42)');
  dg.addColorStop(1, 'rgba(130,204,255,0)');
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.arc(32, 33, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(32, 14);
  ctx.bezierCurveTo(43, 25, 45, 42, 32, 46);
  ctx.bezierCurveTo(19, 42, 21, 25, 32, 14);
  ctx.closePath();
  const bodyG = ctx.createLinearGradient(24, 15, 39, 46);
  bodyG.addColorStop(0, 'rgba(255,255,255,0.96)');
  bodyG.addColorStop(0.5, 'rgba(214,242,255,0.90)');
  bodyG.addColorStop(1, 'rgba(156,216,255,0.82)');
  ctx.fillStyle = bodyG;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.beginPath();
  ctx.ellipse(28, 29, 3.4, 5.0, -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Top-right (64..128, 0..64): expanding concentric ground water ripple ring
  ctx.save();
  ctx.strokeStyle = 'rgba(158,222,255,0.34)';
  ctx.lineWidth = 5.0;
  ctx.beginPath();
  ctx.arc(96, 32, 22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(244,252,255,0.94)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(96, 32, 22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(216,244,255,0.44)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(96, 32, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3. Bottom-left (0..64, 64..128): luminous fine snow-dust / crystal mote
  const mg = ctx.createRadialGradient(32, 96, 1, 32, 96, 23);
  mg.addColorStop(0, 'rgba(255,255,255,0.95)');
  mg.addColorStop(0.32, 'rgba(236,248,255,0.58)');
  mg.addColorStop(0.68, 'rgba(202,232,255,0.16)');
  mg.addColorStop(1, 'rgba(190,226,255,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(4, 68, 56, 56);

  ctx.save();
  ctx.translate(32, 96);
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.beginPath();
  ctx.moveTo(0, -12); ctx.lineTo(2.4, -2.4);
  ctx.lineTo(12, 0); ctx.lineTo(2.4, 2.4);
  ctx.lineTo(0, 12); ctx.lineTo(-2.4, 2.4);
  ctx.lineTo(-12, 0); ctx.lineTo(-2.4, -2.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 4. Bottom-right (64..128, 64..128): delicate white snow-porcelain flower petal
  ctx.save();
  ctx.translate(96, 96);
  ctx.rotate(-0.36);
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.bezierCurveTo(12, -11, 13, 6, 2, 16);
  ctx.quadraticCurveTo(0, 18, -2, 16);
  ctx.bezierCurveTo(-13, 6, -12, -11, 0, -17);
  ctx.closePath();
  const pg = ctx.createLinearGradient(-8, -16, 10, 16);
  pg.addColorStop(0, 'rgba(255,255,255,0.96)');
  pg.addColorStop(0.58, 'rgba(242,249,255,0.90)');
  pg.addColorStop(1, 'rgba(216,236,255,0.74)');
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();

  return c;
}

/**
 * Build a smooth symmetric run cycle sequence from raw run frame indices:
 * - Legacy 3-frame [StrideA, Passing, StrideB] -> 4-beat ping-pong [0, 1, 2, 1]
 *   (eliminates consecutive StrideB -> StrideA double-lunge jump)
 * - Standard 4-frame or 6-frame [ContactL, PassingL, PushL, ContactR, PassingR, PushR] -> straight loop
 */
export function buildRunCycleSequence(runIndices) {
  if (!Array.isArray(runIndices) || runIndices.length === 0) return [];
  if (runIndices.length === 3) {
    return [runIndices[0], runIndices[1], runIndices[2], runIndices[1]];
  }
  return runIndices.slice();
}

/** Smooth walk/sprint gait FPS matched to cycle length (6-frame: 9.6/13.8, 4-beat: 7.2/10.5) */
export function getRunCycleFps(seqLen, sprinting = false) {
  if (seqLen >= 6) return sprinting ? 13.8 : 9.6;
  if (seqLen === 5) return sprinting ? 12.2 : 8.4;
  if (seqLen >= 4) return sprinting ? 10.5 : 7.2;
  return sprinting ? 7.6 : 5.4;
}

/**
 * Phase-locked vertical hop tied strictly to gait half-cycles (2 steps per full cycle):
 * - normCycle in [0, 1): ContactL (0.0) and ContactR (0.5) are strictly 0 (planted feet)
 * - Passing/Push mid-stride lifts gently: walk 0.028, sprint 0.055
 */
export function computeRunPhaseHop(normCycle, sprinting = false) {
  const wrapped = ((normCycle % 1) + 1) % 1;
  const halfPhase = (wrapped * 2) % 1;
  const rawSine = Math.abs(Math.sin(halfPhase * Math.PI));
  const strideSine = rawSine < 1e-12 ? 0 : rawSine;
  return strideSine * (sprinting ? 0.055 : 0.028);
}

export function createSpriteActor(THREE, { spriteId = 'sylvia_silver', height = 2.45, name = '希尔维亚' } = {}) {
  const group = new THREE.Group();
  const textures = [];
  const geos = [];
  const mats = [];

  let currentSpriteId = spriteId;
  let frameTexes = [];
  let runIndices = [0, 1];
  let defaultFacing = 'right';
  let aspect = 1.1;
  let facing = 1; // 1 = right, -1 = left
  let idleBreath = 0;

  function applyBodyScale() {
    if (!bodyMesh) return;
    const flip = defaultFacing === 'left' ? -facing : facing;
    const baseW = Math.abs(height * aspect);
    bodyMesh.scale.set(
      baseW * flip * (1 - idleBreath * 0.28),
      height * (1 + idleBreath),
      1
    );
    reflMesh.scale.set(baseW * flip, -height * 0.72, 1);
  }

  function loadSpriteBank(id) {
    for (const t of frameTexes) { try { t.dispose(); } catch (_) {} }
    frameTexes = [];
    currentSpriteId = id;
    const bank = (typeof window !== 'undefined' && window.PIXEL_SPRITE_BANK) ? window.PIXEL_SPRITE_BANK : null;
    const def = bank && (bank[id] || bank.sylvia_silver || bank.sylvia_young);
    if (def && Array.isArray(def.frames) && def.frames.length) {
      const h = def.h || 124;
      aspect = (def.w || 142) / h;
      defaultFacing = def.facing || 'right';
      const baseFootRow = measureSpriteFootRow(def, 0);
      const footShiftPx = Math.max(0, h - 1 - baseFootRow);
      const needed = new Set([0, 1, 2]);
      const rawRun = Array.isArray(def.animMap?.run)
        ? def.animMap.run
        : (def.animMap?.run && Array.isArray(def.animMap.run.frames) ? def.animMap.run.frames : null);
      const rm = (rawRun && rawRun.length) ? rawRun : [0, 1];
      rm.forEach((idx) => needed.add(idx));
      const idxMap = new Map();
      for (const fi of needed) {
        const clamped = Math.min(fi, def.frames.length - 1);
        const cv = decodeRLEFrameToCanvas(def, clamped, footShiftPx);
        const tex = new THREE.CanvasTexture(cv);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        idxMap.set(fi, frameTexes.length);
        frameTexes.push(tex);
      }
      runIndices = buildRunCycleSequence(rm.map((fi) => idxMap.get(fi) ?? 0));
    } else {
      aspect = 64 / 84;
      defaultFacing = 'right';
      for (let f = 0; f < 3; f++) {
        const cv = createFallbackSylviaCanvas(f, id !== 'sylvia_disguise');
        const tex = new THREE.CanvasTexture(cv);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
        frameTexes.push(tex);
      }
      runIndices = buildRunCycleSequence([1, 0, 2, 0]);
    }
    lastFootHalfStep = -1;
    if (bodyMesh) {
      applyBodyScale();
      bodyMesh.position.y = BASE_FOOT_Y;
      bodyMat.map = frameTexes[0];
      bodyMat.needsUpdate = true;
      syncRimTexel(frameTexes[0]);
      reflMesh.position.y = BASE_FOOT_Y;
      reflMat.map = frameTexes[0];
      reflMat.needsUpdate = true;
    }
  }

  // Main billboard quad — foot-pivot geometry so local y = 0 strictly aligns with texture bottom v = 0 (boot soles)
  const quadGeo = new THREE.PlaneGeometry(1, 1);
  quadGeo.translate(0, 0.5, 0);
  geos.push(quadGeo);
  const bodyMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
  });
  mats.push(bodyMat);

  // Pixel rim light: an opaque texel whose neighbours toward the light are transparent sits on the lit
  // silhouette edge and receives the light's colour (1-2 texels wide, crisp under NearestFilter).
  const rimUniforms = {
    uRimColor: { value: new THREE.Color(0, 0, 0) },
    uRimStrength: { value: 0 },
    uRimDir: { value: new THREE.Vector2(0, 1) },
    uRimTexel: { value: new THREE.Vector2(1 / 142, 1 / 124) },
  };
  bodyMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, rimUniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uRimColor;
uniform float uRimStrength;
uniform vec2 uRimDir;
uniform vec2 uRimTexel;`)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
#ifdef USE_MAP
  if (uRimStrength > 0.001) {
    vec2 rimStep = uRimDir * uRimTexel;
    float rimA1 = texture2D(map, vMapUv + rimStep).a;
    float rimA2 = texture2D(map, vMapUv + rimStep * 2.0).a;
    float rimEdge = max(1.0 - rimA1, (1.0 - rimA2) * 0.5);
    diffuseColor.rgb += uRimColor * (uRimStrength * rimEdge);
  }
#endif`);
  };
  bodyMat.customProgramCacheKey = () => 'w3d-sprite-rim-v1';
  function syncRimTexel(tex) {
    const img = tex && tex.image;
    if (img && img.width > 0 && img.height > 0) {
      rimUniforms.uRimTexel.value.set(1 / img.width, 1 / img.height);
    }
  }
  // Engine-driven local light rig (tint from nearby lights + rim); falls back to the time-of-day tint
  let rigActive = false;
  let rigSnap = true;
  const rigTint = new THREE.Color(1, 1, 1);
  const rigRim = new THREE.Color(0, 0, 0);
  let rigRimStrength = 0;

  const bodyMesh = new THREE.Mesh(quadGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.userData.isSpriteBillboard = true;
  bodyMesh.position.y = BASE_FOOT_Y;
  group.add(bodyMesh);

  // Subtle wet puddle reflection sharing the same foot-pivot quad (zero gap between real & reflected boot soles)
  const reflMat = new THREE.MeshBasicMaterial({
    color: 0xb8d4f8,
    transparent: true,
    opacity: 0.0,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  mats.push(reflMat);
  const reflMesh = new THREE.Mesh(quadGeo, reflMat);
  reflMesh.userData.isSpriteBillboard = true;
  reflMesh.position.y = BASE_FOOT_Y;
  group.add(reflMesh);

  // Two-layer directional-light-coupled ground contact shadow (strictly grounded beneath boot soles)
  const hScale = height / 2.45;

  // Layer A: Soft directional cast penumbra oval (0.74 * height x 0.32 * height, stretches in sun/dusk, fades in rain/fog)
  const castTex = new THREE.CanvasTexture(createRadialMaskCanvas([
    [0.0, 0.68],
    [0.16, 0.60],
    [0.34, 0.44],
    [0.56, 0.21],
    [0.74, 0.08],
    [0.86, 0.025],
    [0.94, 0.006],
    [1.0, 0.0],
  ]));
  castTex.generateMipmaps = false;
  castTex.minFilter = THREE.LinearFilter;
  castTex.magFilter = THREE.LinearFilter;
  textures.push(castTex);
  const castGeo = new THREE.PlaneGeometry(0.74 * height, 0.32 * height);
  castGeo.rotateX(-Math.PI * 0.5);
  geos.push(castGeo);
  const castMat = new THREE.MeshBasicMaterial({
    color: 0x152954,
    map: castTex,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mats.push(castMat);
  const castShadowMesh = new THREE.Mesh(castGeo, castMat);
  castShadowMesh.position.y = 0.010;
  castShadowMesh.renderOrder = 1;
  group.add(castShadowMesh);

  // Layer B: Core underfoot contact AO oval (0.56 * height x 0.21 * height, ~2.65:1 ratio, locked flush under boots at idle)
  // Dense tight core (0.0..0.28: 0.98->0.78), rapid soft mid decay (0.28..0.68: 0.78->0.24), ultra-soft long-tail feather (0.68..1.0: 0.24->0.05->0.0)
  const shTex = new THREE.CanvasTexture(createRadialMaskCanvas([
    [0.0, 0.98],
    [0.14, 0.93],
    [0.28, 0.78],
    [0.48, 0.48],
    [0.68, 0.24],
    [0.78, 0.13],
    [0.87, 0.05],
    [0.94, 0.012],
    [1.0, 0.0],
  ]));
  shTex.generateMipmaps = false;
  shTex.minFilter = THREE.LinearFilter;
  shTex.magFilter = THREE.LinearFilter;
  textures.push(shTex);
  const shGeo = new THREE.PlaneGeometry(0.56 * height, 0.21 * height);
  shGeo.rotateX(-Math.PI * 0.5);
  geos.push(shGeo);
  const shMat = new THREE.MeshBasicMaterial({
    color: 0x0d1832,
    map: shTex,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mats.push(shMat);
  const shadowMesh = new THREE.Mesh(shGeo, shMat);
  shadowMesh.position.y = 0.014;
  shadowMesh.renderOrder = 2;
  group.add(shadowMesh);

  // Zero-GC 24-slot footstep particle pool (single InstancedMesh draw call, zero idle cost)
  const footAtlasTex = new THREE.CanvasTexture(createFootstepAtlasCanvas());
  footAtlasTex.generateMipmaps = false;
  footAtlasTex.minFilter = THREE.LinearFilter;
  footAtlasTex.magFilter = THREE.LinearFilter;
  if ('SRGBColorSpace' in THREE) footAtlasTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(footAtlasTex);

  const particleGeo = new THREE.PlaneGeometry(1, 1);
  const paramsArr = new Float32Array(FOOTSTEP_POOL_SIZE * 3); // (atlasU, atlasV, alpha)
  const colorArr = new Float32Array(FOOTSTEP_POOL_SIZE * 3);  // (r, g, b)
  const paramsAttr = new THREE.InstancedBufferAttribute(paramsArr, 3);
  const colorAttr = new THREE.InstancedBufferAttribute(colorArr, 3);
  if ('DynamicDrawUsage' in THREE) {
    paramsAttr.setUsage(THREE.DynamicDrawUsage);
    colorAttr.setUsage(THREE.DynamicDrawUsage);
  }
  particleGeo.setAttribute('aParams', paramsAttr);
  particleGeo.setAttribute('aColor', colorAttr);
  geos.push(particleGeo);

  const particleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    uniforms: {
      uMap: { value: footAtlasTex },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aParams;
      attribute vec3 aColor;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vUv = uv * 0.46 + vec2(aParams.x + 0.02, aParams.y + 0.02);
        vColor = aColor;
        vAlpha = aParams.z;
        vec4 localPos = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          localPos = instanceMatrix * localPos;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * localPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float a = tex.a * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(tex.rgb * vColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mats.push(particleMat);

  const particleInst = new THREE.InstancedMesh(particleGeo, particleMat, FOOTSTEP_POOL_SIZE);
  if ('DynamicDrawUsage' in THREE && particleInst.instanceMatrix) {
    particleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  particleInst.count = 0;
  particleInst.visible = false;
  particleInst.frustumCulled = false;
  particleInst.renderOrder = 4;
  group.add(particleInst);

  // Pre-allocated Structure-of-Arrays particle state (zero per-frame object allocation)
  const pKind = new Uint8Array(FOOTSTEP_POOL_SIZE);
  const pAge = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pLife = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pX = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pY = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pZ = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pVx = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pVy = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pVz = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pSize0 = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pSize1 = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pRot = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pRotVel = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pPhase = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pAlphaMax = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pR = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pG = new Float32Array(FOOTSTEP_POOL_SIZE);
  const pB = new Float32Array(FOOTSTEP_POOL_SIZE);

  const pDummy = new THREE.Object3D();
  let activeParticles = 0;
  let poolCursor = 0;
  let footSide = 1;
  let stepDistAccum = 0;
  let lastFootHalfStep = -1;
  let wasMovingFast = false;
  let hasPrevPos = false;
  let prevX = 0;
  let prevY = 0;
  let prevZ = 0;

  let animTimer = 0;
  let idleTimer = 0;

  loadSpriteBank(spriteId);
  const tintCol = new THREE.Color(0xffffff);
  const dawnTint = new THREE.Color(0xfffdf8);
  const duskTint = new THREE.Color(0xffe6cc);
  const nightTint = new THREE.Color(0xcce0ff);

  // Pre-allocated directional shadow colors & smooth sun state (chromatic indigo/violet, never dead black)
  const aoCol = new THREE.Color(0x0d1832);
  const castCol = new THREE.Color(0x152954);
  const shDawnAo = new THREE.Color(0x0d1832);
  const shDayAo = new THREE.Color(0x0d1832);
  const shDuskAo = new THREE.Color(0x221233);
  const shNightAo = new THREE.Color(0x080f24);
  const shDawnCast = new THREE.Color(0x152954);
  const shDayCast = new THREE.Color(0x152954);
  const shDuskCast = new THREE.Color(0x341a4c);
  const shNightCast = new THREE.Color(0x0c1736);
  let curSunX = -18;
  let curSunY = 20;
  let curSunZ = 14;
  let shadowInited = false;

  // Pre-allocated scratch particle tint
  const pTint = new THREE.Color(0xffffff);
  const pDuskWarm = new THREE.Color(0xffe9dc);
  const pDuskCool = new THREE.Color(0xc6d8fa);
  const pNightIce = new THREE.Color(0xbce0ff);

  function clearParticles() {
    if (activeParticles === 0 && !particleInst.visible) return;
    pKind.fill(KIND_NONE);
    activeParticles = 0;
    particleInst.count = 0;
    particleInst.visible = false;
  }

  function allocSlot() {
    for (let k = 0; k < FOOTSTEP_POOL_SIZE; k++) {
      const idx = (poolCursor + k) % FOOTSTEP_POOL_SIZE;
      if (pKind[idx] === KIND_NONE) {
        poolCursor = (idx + 1) % FOOTSTEP_POOL_SIZE;
        activeParticles++;
        return idx;
      }
    }
    const idx = poolCursor;
    poolCursor = (idx + 1) % FOOTSTEP_POOL_SIZE;
    return idx;
  }

  function spawnFootstepBurst(gx, gy, gz, dirX, dirZ, sprinting, isRainy, isInterior, env, df, nf) {
    footSide = -footSide;
    const perpX = -dirZ;
    const perpZ = dirX;
    const footX = gx - dirX * 0.12 + perpX * footSide * 0.16;
    const footZ = gz - dirZ * 0.12 + perpZ * footSide * 0.14;
    const spdBoost = sprinting ? 1.32 : 0.88;
    const windX = (env.windStrength || 0) * 0.45;

    if (isRainy) {
      // 1. Expanding translucent ice-blue water ripple ring on wet ground
      const ri = allocSlot();
      pKind[ri] = KIND_RING;
      pAge[ri] = 0;
      pLife[ri] = (sprinting ? 0.52 : 0.46) + Math.random() * 0.10;
      pX[ri] = footX;
      pY[ri] = gy + 0.038;
      pZ[ri] = footZ;
      pVx[ri] = 0;
      pVy[ri] = 0;
      pVz[ri] = 0;
      pSize0[ri] = (sprinting ? 0.28 : 0.22) * hScale;
      pSize1[ri] = (sprinting ? 1.12 : 0.84) * hScale;
      pRot[ri] = Math.random() * Math.PI * 2;
      pRotVel[ri] = 0;
      pPhase[ri] = 0;
      pAlphaMax[ri] = sprinting ? 0.72 : 0.56;
      pTint.setRGB(0.76, 0.92, 1.0);
      if (df > 0.01) pTint.lerp(pDuskCool, df * 0.35);
      if (nf > 0.01) pTint.lerp(pNightIce, nf * 0.40);
      pR[ri] = pTint.r; pG[ri] = pTint.g; pB[ri] = pTint.b;

      // 2. Crisp translucent ice-blue water splash beads arcing behind boots
      const dropCount = sprinting ? (Math.random() < 0.5 ? 4 : 3) : 2;
      for (let d = 0; d < dropCount; d++) {
        const idx = allocSlot();
        const r1 = Math.random();
        const r2 = Math.random();
        const r3 = Math.random();
        const r4 = Math.random();
        pKind[idx] = KIND_DROP;
        pAge[idx] = 0;
        pLife[idx] = (sprinting ? 0.36 : 0.31) + r1 * 0.14;
        pX[idx] = footX + (r2 - 0.5) * 0.16;
        pY[idx] = gy + 0.06 + r3 * 0.04;
        pZ[idx] = footZ + (r4 - 0.5) * 0.14;
        pVx[idx] = -dirX * (0.95 + r1 * 1.35) * spdBoost + (r2 - 0.5) * 1.15 - windX * 0.4;
        pVy[idx] = (1.65 + r3 * 1.20) * (sprinting ? 1.24 : 0.90);
        pVz[idx] = -dirZ * (0.95 + r1 * 1.35) * spdBoost + (r4 - 0.5) * 0.92;
        const sz = (0.10 + r2 * 0.065) * (sprinting ? 1.16 : 0.94) * hScale;
        pSize0[idx] = sz;
        pSize1[idx] = sz * 0.52;
        pRot[idx] = 0;
        pRotVel[idx] = 0;
        pPhase[idx] = r4 * 6.283;
        pAlphaMax[idx] = sprinting ? 0.88 : 0.72;
        const bright = 0.84 + r1 * 0.16;
        pTint.setRGB(0.72 * bright, 0.91 * bright, 1.0);
        if (df > 0.01) pTint.lerp(pDuskCool, df * 0.30);
        if (nf > 0.01) pTint.lerp(pNightIce, nf * 0.36);
        pR[idx] = pTint.r; pG[idx] = pTint.g; pB[idx] = pTint.b;
      }
      return;
    }

    // Dry / Clear / Snow Courtyard / Flower Path: soft luminous snow-dust & white petals
    const leafHint = env.leafType || '';
    const petalBias = isInterior
      ? 0.0
      : (leafHint === 'snow' || leafHint === 'crystal')
        ? 0.18
        : (leafHint === 'petal' || leafHint === 'maple')
          ? 0.62
          : 0.44;
    const count = isInterior
      ? (sprinting ? 2 : 1)
      : (sprinting ? 3 : (Math.random() < 0.55 ? 2 : 1));

    for (let m = 0; m < count; m++) {
      const idx = allocSlot();
      const r1 = Math.random();
      const r2 = Math.random();
      const r3 = Math.random();
      const r4 = Math.random();
      const isPetal = r4 < petalBias;
      pKind[idx] = isPetal ? KIND_PETAL : KIND_DUST;
      pAge[idx] = 0;
      pLife[idx] = (isPetal ? 0.72 : 0.60) + r1 * (sprinting ? 0.28 : 0.22);
      pX[idx] = footX + (r2 - 0.5) * 0.24;
      pY[idx] = gy + 0.06 + r3 * 0.10;
      pZ[idx] = footZ + (r4 - 0.5) * 0.18;
      pVx[idx] = -dirX * (0.58 + r1 * 0.96) * spdBoost + (r2 - 0.5) * 0.72 - windX;
      pVy[idx] = (isPetal ? 0.76 : 0.54) * (sprinting ? 1.24 : 0.88) + r3 * 0.62;
      pVz[idx] = -dirZ * (0.58 + r1 * 0.96) * spdBoost + (r4 - 0.5) * 0.56;
      if (isPetal) {
        const sz = (0.12 + r2 * 0.065) * (sprinting ? 1.12 : 0.94) * hScale;
        pSize0[idx] = sz;
        pSize1[idx] = sz * 0.86;
        pRot[idx] = r1 * 6.283;
        pRotVel[idx] = (r2 - 0.5) * 5.2;
        pAlphaMax[idx] = sprinting ? 0.74 : 0.56;
        pTint.setRGB(0.97, 0.985, 1.0);
      } else {
        const sz = (0.095 + r2 * 0.065) * (sprinting ? 1.15 : 0.92) * hScale;
        pSize0[idx] = sz;
        pSize1[idx] = sz * 1.52;
        pRot[idx] = r1 * 6.283;
        pRotVel[idx] = (r2 - 0.5) * 1.6;
        pAlphaMax[idx] = (isInterior ? 0.34 : (sprinting ? 0.60 : 0.44));
        pTint.setRGB(0.88, 0.95, 1.0);
      }
      if (df > 0.01) pTint.lerp(pDuskWarm, df * 0.45);
      if (nf > 0.01) pTint.lerp(pNightIce, nf * 0.48);
      pPhase[idx] = r3 * 6.283;
      pR[idx] = pTint.r; pG[idx] = pTint.g; pB[idx] = pTint.b;
    }
  }

  function updateDirectionalShadow(safeDt, hop, moving, env, df, nf, isInterior) {
    let tx, ty, tz;
    const sp = env.sunPos;
    const sd = env.sunDir;
    if (Array.isArray(sp) && sp.length >= 3) {
      tx = sp[0]; ty = sp[1]; tz = sp[2];
    } else if (sp && typeof sp.x === 'number') {
      tx = sp.x; ty = sp.y; tz = sp.z;
    } else if (Array.isArray(sd) && sd.length >= 3) {
      tx = sd[0] * 24; ty = sd[1] * 24; tz = sd[2] * 24;
    } else if (sd && typeof sd.x === 'number') {
      tx = sd.x * 24; ty = sd.y * 24; tz = sd.z * 24;
    } else {
      const tk = env.timeOfDay;
      const preset = (tk && DEFAULT_SUN_PRESETS[tk])
        || (nf > 0.65 ? DEFAULT_SUN_PRESETS.night : df > 0.45 ? DEFAULT_SUN_PRESETS.dusk : DEFAULT_SUN_PRESETS.dawn);
      tx = preset[0]; ty = preset[1]; tz = preset[2];
    }

    if (!shadowInited) {
      curSunX = tx; curSunY = ty; curSunZ = tz;
      shadowInited = true;
    } else if (safeDt > 0) {
      const k = 1 - Math.exp(-safeDt * 4.5);
      curSunX += (tx - curSunX) * k;
      curSunY += (ty - curSunY) * k;
      curSunZ += (tz - curSunZ) * k;
    }

    const horiz = Math.hypot(curSunX, curSunZ);
    const dirX = horiz > 1e-3 ? -curSunX / horiz : 0.72;
    const dirZ = horiz > 1e-3 ? -curSunZ / horiz : -0.69;

    const rawElong = Math.min(1.0, Math.max(0.0, (horiz / Math.max(curSunY, 6.5) - 0.55) / 1.95));
    const fogD = env.fogDensity || 0;
    const rainD = isInterior ? 0 : (env.rainIntensity || 0);
    const diffuse = Math.min(0.85, fogD * 0.55 + rainD * 0.32 + (isInterior ? 0.52 : 0));
    const nightTighten = 1 - nf * 0.82;
    const elong = rawElong * nightTighten * (1 - diffuse * 0.65);

    const hopTighten = moving ? (1 - hop * 0.45) : 1;

    // Layer A: Soft directional cast oval (0.74*h x 0.32*h, stretches in clear/dusk, fades softly in rain/fog)
    const lenScale = (0.90 + (1 - nf * 0.28) * 0.18 + elong * 0.56) * hopTighten;
    const widScale = (0.96 - elong * 0.08 - nf * 0.08) * hopTighten;
    const castDist = (0.10 + elong * 0.42) * nightTighten * (1 - diffuse * 0.58) * hScale;

    castShadowMesh.position.set(dirX * castDist, 0.010, dirZ * castDist);
    castShadowMesh.rotation.y = Math.atan2(-dirZ, dirX);
    castShadowMesh.scale.set(lenScale, 1, widScale);

    // Layer B: Core underfoot contact AO — strictly centered under boots, locked at idle (zero drift/gap)
    shadowMesh.position.set(0, 0.014, 0);
    const aoScale = (moving && hop > 0) ? (1 - hop * 0.45) : 1;
    shadowMesh.scale.set(aoScale, 1, aoScale);

    // Chromatic atmospheric shadow tint (cool blue-indigo #0d1832 -> dusk violet #221233 -> night indigo #080f24)
    const isDay = env.timeOfDay === 'day';
    const nightBlend = nf * (1 - df * 0.5);
    aoCol.copy(isDay ? shDayAo : shDawnAo).lerp(shDuskAo, df).lerp(shNightAo, nightBlend);
    castCol.copy(isDay ? shDayCast : shDawnCast).lerp(shDuskCast, df).lerp(shNightCast, nightBlend);
    shMat.color.copy(aoCol);
    castMat.color.copy(castCol);

    const flashBoost = (env.lightningFlash || 0) * 0.06;
    const weatherSoften = Math.min(1, rainD * 0.65 + fogD * 0.55);
    const baseAoOpacity = 0.89 - nf * 0.12 - df * 0.02 - (isInterior ? 0.04 : 0) - weatherSoften * 0.16 + flashBoost;
    const aoMin = weatherSoften > 0.05 ? 0.60 : 0.72;
    shMat.opacity = Math.min(0.92, Math.max(aoMin, baseAoOpacity));

    const clearCastOpacity = Math.min(0.44, Math.max(0.30, 0.34 + elong * 0.10 - nf * 0.04));
    const diffuseFade = Math.max(0.18, 1 - diffuse * 0.85);
    castMat.opacity = Math.min(0.44, Math.max(0.06, clearCastOpacity * diffuseFade + flashBoost));
  }

  return {
    name,
    group,
    getSpriteId: () => currentSpriteId,
    setSpriteId: (id) => { if (id && id !== currentSpriteId) loadSpriteBank(id); },
    /**
     * Local light rig from the engine: { tint: Color, rimColor: Color, rimStrength, rimDirX, rimDirY }
     * (rimDir is the screen-space direction toward the light). Pass null to return to the preset tint.
     */
    setLightRig(rig, dt = 0.016) {
      if (!rig) {
        rigActive = false;
        rigSnap = true;
        rimUniforms.uRimStrength.value = 0;
        return;
      }
      const k = rigSnap ? 1 : 1 - Math.exp(-Math.max(0, dt) * 6.0);
      rigSnap = false;
      rigActive = true;
      rigTint.lerp(rig.tint, k);
      rigRim.lerp(rig.rimColor, k);
      rigRimStrength += ((Number(rig.rimStrength) || 0) - rigRimStrength) * k;
      bodyMat.color.copy(rigTint);
      rimUniforms.uRimColor.value.copy(rigRim);
      rimUniforms.uRimStrength.value = rigRimStrength;
      const flipSign = bodyMesh.scale.x < 0 ? -1 : 1;
      rimUniforms.uRimDir.value.set((Number(rig.rimDirX) || 0) * flipSign, Number(rig.rimDirY) || 0);
    },
    setFacing(dir) {
      if (dir === 'left') facing = -1;
      else if (dir === 'right') facing = 1;
      else if (typeof dir === 'number' && dir !== 0) facing = dir > 0 ? 1 : -1;
      applyBodyScale();
    },
    update(dt, elapsed, { moving = false, sprinting = false, env = {} } = {}) {
      const rawDt = Math.min(Math.max(dt || 0, 0), 0.3);
      const safeDt = Math.min(rawDt, 0.1);
      let tex = frameTexes[0];
      let hop = 0;
      const seqLen = runIndices.length;
      if (moving && seqLen) {
        const runFps = getRunCycleFps(seqLen, sprinting);
        animTimer += safeDt * runFps;
        const ri = runIndices[Math.floor(animTimer) % seqLen];
        tex = frameTexes[ri] || frameTexes[0];
        const normCycle = (animTimer % seqLen) / seqLen;
        hop = computeRunPhaseHop(normCycle, sprinting);
        idleBreath = 0;
        applyBodyScale();
        bodyMesh.position.y = BASE_FOOT_Y + hop;
      } else {
        animTimer = 0;
        lastFootHalfStep = -1;
        idleTimer += safeDt * 2.1;
        // Gentle idle breathing + occasional blink (foot-pivot scale keeps boot soles 100% pinned at BASE_FOOT_Y)
        const blink = (elapsed % 4.6) > 4.44 && frameTexes[2];
        tex = blink ? frameTexes[2] : frameTexes[Math.floor(idleTimer) % Math.min(2, frameTexes.length)];
        idleBreath = (Math.sin(elapsed * 2.35) * 0.5 + 0.5) * 0.011;
        applyBodyScale();
        bodyMesh.position.y = BASE_FOOT_Y;
      }
      reflMesh.position.y = BASE_FOOT_Y;
      if (bodyMat.map !== tex) {
        bodyMat.map = tex;
        reflMat.map = tex;
        syncRimTexel(tex);
      }

      // Adaptive HD-2D luminance-safe tint: luminous in dawn, warm golden in dusk, crisp moonlit silver-blue at night (>=80% readability!)
      const df = env.duskFactor || 0;
      const nf = env.nightFactor || 0;
      const isInterior = env.envKey === 'interior' || !!env.isInterior;
      if (!rigActive) {
        tintCol.copy(dawnTint).lerp(duskTint, df * 0.72).lerp(nightTint, nf * 0.78);
        if (env.lightningFlash > 0.05) tintCol.lerp(dawnTint, Math.min(1, env.lightningFlash));
        bodyMat.color.copy(tintCol);
      }
      reflMat.opacity = (isInterior ? 0 : (env.rainIntensity || 0)) * 0.28;

      // 1. Directional-light-coupled soft contact shadow
      updateDirectionalShadow(safeDt, hop, moving, env, df, nf, isInterior);

      // 2. Zero-GC 24-slot footstep particle pool (zero update cost when idle & empty)
      const gx = group.position.x;
      const gy = group.position.y;
      const gz = group.position.z;

      let moveDx = 0;
      let moveDz = 0;
      let moveDist = 0;
      if (!hasPrevPos) {
        prevX = gx; prevY = gy; prevZ = gz;
        hasPrevPos = true;
      } else {
        moveDx = gx - prevX;
        moveDz = gz - prevZ;
        moveDist = Math.hypot(moveDx, moveDz);
        prevX = gx; prevY = gy; prevZ = gz;
        if (moveDist > TELEPORT_RESET_DIST) {
          clearParticles();
          stepDistAccum = 0;
          lastFootHalfStep = -1;
          wasMovingFast = false;
          moveDist = 0;
        }
      }

      const speed = rawDt > 1e-4 ? moveDist / rawDt : 0;
      const aboveThreshold = speed > WALK_SPEED_THRESHOLD;
      if (aboveThreshold) {
        const fast = sprinting || speed >= 7.2;
        let shouldEmitStep = false;
        if (moving && seqLen) {
          // Sync footstep splash/dust precisely to ContactL (0.0) & ContactR (0.5) gait beats
          const halfStep = Math.floor((animTimer * 2) / seqLen);
          if (!wasMovingFast || halfStep !== lastFootHalfStep) {
            shouldEmitStep = true;
            lastFootHalfStep = halfStep;
            // spawnFootstepBurst flips footSide first -> +1 on ContactL (even), -1 on ContactR (odd)
            footSide = (halfStep & 1) === 0 ? -1 : 1;
            wasMovingFast = true;
          }
        } else {
          const stepStride = fast ? 1.82 : 2.12;
          if (!wasMovingFast) {
            // Prime stride so first footstep emits immediately on takeoff
            stepDistAccum = stepStride * 0.74;
            wasMovingFast = true;
          }
          stepDistAccum += moveDist;
          if (stepDistAccum >= stepStride) {
            stepDistAccum %= stepStride;
            shouldEmitStep = true;
          }
        }
        if (shouldEmitStep) {
          const invLen = 1 / (moveDist || 1);
          const dirX = moveDx * invLen;
          const dirZ = moveDz * invLen;
          const wk = env.weather || '';
          const isRainy = !isInterior && (
            (env.rainIntensity || 0) > 0.22 ||
            wk === 'rain' ||
            wk === 'drizzle' ||
            wk === 'rain_leaves' ||
            wk === 'storm' ||
            wk === 'storm_leaves'
          );
          spawnFootstepBurst(gx, gy, gz, dirX, dirZ, fast, isRainy, isInterior, env, df, nf);
        }
      } else {
        wasMovingFast = false;
        stepDistAccum = 0;
        lastFootHalfStep = -1;
      }

      // Stationary fast-path: literally zero loop / buffer upload / draw call when empty
      if (activeParticles === 0) {
        if (particleInst.visible) {
          particleInst.count = 0;
          particleInst.visible = false;
        }
        return;
      }

      let writeIdx = 0;
      const dropDrag = Math.max(0, 1 - safeDt * 1.2);
      const dustDrag = Math.exp(-safeDt * 2.1);
      const petalDrag = Math.exp(-safeDt * 1.85);
      const dustLiftDrag = Math.exp(-safeDt * 1.45);

      for (let i = 0; i < FOOTSTEP_POOL_SIZE; i++) {
        const kind = pKind[i];
        if (kind === KIND_NONE) continue;

        pAge[i] += safeDt;
        const life = pLife[i];
        if (pAge[i] >= life) {
          pKind[i] = KIND_NONE;
          activeParticles--;
          continue;
        }

        const u = pAge[i] / life;
        let atlasU = 0.0;
        let atlasV = 0.0;
        let alpha = 0.0;
        let sx = 0.1;
        let sy = 0.1;

        if (kind === KIND_RING) {
          atlasU = 0.5;
          atlasV = 0.5;
          const ease = 1 - (1 - u) * (1 - u);
          sx = pSize0[i] + (pSize1[i] - pSize0[i]) * ease;
          sy = sx;
          const envA = u < 0.12 ? (u / 0.12) : (1 - u) * (1 - u);
          alpha = envA * pAlphaMax[i];
          pDummy.position.set(pX[i] - gx, pY[i] - gy, pZ[i] - gz);
          pDummy.rotation.set(-Math.PI * 0.5, pRot[i], 0);
        } else if (kind === KIND_DROP) {
          atlasU = 0.0;
          atlasV = 0.5;
          pVy[i] -= 9.4 * safeDt;
          pVx[i] *= dropDrag;
          pVz[i] *= dropDrag;
          pX[i] += pVx[i] * safeDt;
          pY[i] += pVy[i] * safeDt;
          pZ[i] += pVz[i] * safeDt;
          if (pY[i] < gy + 0.03) {
            pY[i] = gy + 0.03;
            pVy[i] = 0;
            pAge[i] += safeDt * 1.4;
          }
          sx = pSize0[i] + (pSize1[i] - pSize0[i]) * u;
          sy = sx * 1.22;
          const envA = u < 0.14 ? (u / 0.14) : Math.pow(1 - u, 1.25);
          alpha = envA * pAlphaMax[i];
          const vMag = Math.hypot(pVx[i], pVy[i]);
          const tiltZ = vMag > 0.08 ? Math.atan2(pVy[i], pVx[i]) + Math.PI * 0.5 : 0;
          pDummy.position.set(pX[i] - gx, pY[i] - gy, pZ[i] - gz);
          pDummy.rotation.set(-0.22, 0, tiltZ);
        } else if (kind === KIND_DUST) {
          atlasU = 0.0;
          atlasV = 0.0;
          pVx[i] *= dustDrag;
          pVz[i] *= dustDrag;
          pVy[i] = pVy[i] * dustLiftDrag + Math.sin(elapsed * 4.5 + pPhase[i]) * 0.08 * safeDt;
          pX[i] += (pVx[i] + Math.sin(elapsed * 3.2 + pPhase[i]) * 0.14) * safeDt;
          pY[i] += pVy[i] * safeDt;
          pZ[i] += pVz[i] * safeDt;
          pRot[i] += pRotVel[i] * safeDt;
          sx = pSize0[i] + (pSize1[i] - pSize0[i]) * u;
          sy = sx;
          const envA = u < 0.18 ? (u / 0.18) : Math.pow(1 - (u - 0.18) / 0.82, 1.35);
          alpha = envA * pAlphaMax[i];
          pDummy.position.set(pX[i] - gx, pY[i] - gy, pZ[i] - gz);
          pDummy.rotation.set(-0.22, 0, pRot[i]);
        } else {
          // KIND_PETAL: delicate fluttering white petal
          atlasU = 0.5;
          atlasV = 0.0;
          pVx[i] *= petalDrag;
          pVz[i] *= petalDrag;
          pVy[i] -= 1.05 * safeDt;
          pX[i] += (pVx[i] + Math.cos(elapsed * 4.2 + pPhase[i]) * 0.24) * safeDt;
          pY[i] += pVy[i] * safeDt;
          pZ[i] += (pVz[i] + Math.sin(elapsed * 3.6 + pPhase[i]) * 0.10) * safeDt;
          if (pY[i] < gy + 0.04) pY[i] = gy + 0.04;
          pRot[i] += pRotVel[i] * safeDt;
          sx = pSize0[i] + (pSize1[i] - pSize0[i]) * u;
          sy = sx;
          const envA = u < 0.15 ? (u / 0.15) : Math.pow(1 - (u - 0.15) / 0.85, 1.25);
          alpha = envA * pAlphaMax[i];
          pDummy.position.set(pX[i] - gx, pY[i] - gy, pZ[i] - gz);
          pDummy.rotation.set(
            -0.22 + Math.sin(elapsed * 5.0 + pPhase[i]) * 0.42,
            Math.cos(elapsed * 3.8 + pPhase[i]) * 0.34,
            pRot[i]
          );
        }

        pDummy.scale.set(sx, sy, 1);
        pDummy.updateMatrix();
        particleInst.setMatrixAt(writeIdx, pDummy.matrix);

        const o3 = writeIdx * 3;
        paramsArr[o3] = atlasU;
        paramsArr[o3 + 1] = atlasV;
        paramsArr[o3 + 2] = alpha;
        colorArr[o3] = pR[i];
        colorArr[o3 + 1] = pG[i];
        colorArr[o3 + 2] = pB[i];
        writeIdx++;
      }

      particleInst.count = writeIdx;
      if (writeIdx > 0) {
        particleInst.visible = true;
        particleInst.instanceMatrix.needsUpdate = true;
        paramsAttr.needsUpdate = true;
        colorAttr.needsUpdate = true;
      } else {
        particleInst.visible = false;
      }
    },
    dispose() {
      clearParticles();
      try { if (typeof particleInst.dispose === 'function') particleInst.dispose(); } catch (_) {}
      for (const t of frameTexes) { try { t.dispose(); } catch (_) {} }
      frameTexes = [];
      for (const t of textures) { try { t.dispose(); } catch (_) {} }
      for (const g of geos) { try { g.dispose(); } catch (_) {} }
      for (const m of mats) { try { m.dispose(); } catch (_) {} }
    },
  };
}
