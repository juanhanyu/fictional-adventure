/**
 * world-player.js
 * HD-2D 2.5D Sprite Character & NPC Controller for 《转生千金》.
 * Directly decodes window.PIXEL_SPRITE_BANK RLE frames (sylvia_silver, sylvia_young,
 * sylvia_disguise, beatrice, alice, aino, noelle, etc.) onto crisp nearest-neighbor
 * WebGL textures with walk/run/idle animations, contact shadow, and wet reflection.
 */

const BANK_CHARS =
  '.abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&()_+-=<>?[]{}|~';
const BANK_LUT = new Int8Array(128).fill(-1);
for (let i = 0; i < BANK_CHARS.length; i++) {
  const c = BANK_CHARS.charCodeAt(i);
  if (c < 128) BANK_LUT[c] = i;
}

function decodeRLEFrameToCanvas(spriteDef, frameIdx) {
  const w = spriteDef.w || 142;
  const h = spriteDef.h || 124;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const rows = spriteDef.frames?.[frameIdx] || spriteDef.frames?.[0];
  if (!rows) return c;
  const pal = spriteDef.palette || [];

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
      if (pi > 0 && pal[pi]) {
        ctx.fillStyle = pal[pi];
        ctx.fillRect(x, y, count, 1);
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
  // Hair cloak
  ctx.fillStyle = silver ? '#d8ecff' : '#1e293b';
  ctx.beginPath(); ctx.ellipse(32, 34 + bob, 15, 22, 0, 0, Math.PI * 2); ctx.fill();
  // Dress
  ctx.fillStyle = silver ? '#1d4ed8' : '#263656';
  ctx.beginPath(); ctx.moveTo(22, 42 + bob); ctx.lineTo(42, 42 + bob); ctx.lineTo(48, 70 + bob); ctx.lineTo(16, 70 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(28, 44 + bob, 8, 22);
  // Boots
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(24 + step, 70, 6, 10);
  ctx.fillRect(34 - step, 70, 6, 10);
  // Face
  ctx.fillStyle = '#fde2cc';
  ctx.beginPath(); ctx.arc(32, 24 + bob, 9, 0, Math.PI * 2); ctx.fill();
  // Eyes
  ctx.fillStyle = '#1658eb';
  ctx.fillRect(28, 23 + bob, 2, 3);
  ctx.fillRect(34, 23 + bob, 2, 3);
  // Silver ribbon & ice crest
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(24, 14 + bob, 16, 3);
  return c;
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

  function loadSpriteBank(id) {
    for (const t of frameTexes) { try { t.dispose(); } catch (_) {} }
    frameTexes = [];
    currentSpriteId = id;
    const bank = (typeof window !== 'undefined' && window.PIXEL_SPRITE_BANK) ? window.PIXEL_SPRITE_BANK : null;
    const def = bank && (bank[id] || bank.sylvia_silver || bank.sylvia_young);
    if (def && Array.isArray(def.frames) && def.frames.length) {
      aspect = (def.w || 142) / (def.h || 124);
      defaultFacing = def.facing || 'right';
      const needed = new Set([0, 1, 2]);
      const rm = def.animMap?.run || [0, 1];
      rm.forEach((idx) => needed.add(idx));
      const idxMap = new Map();
      for (const fi of needed) {
        const clamped = Math.min(fi, def.frames.length - 1);
        const cv = decodeRLEFrameToCanvas(def, clamped);
        const tex = new THREE.CanvasTexture(cv);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        idxMap.set(fi, frameTexes.length);
        frameTexes.push(tex);
        textures.push(tex);
      }
      runIndices = rm.map((fi) => idxMap.get(fi) ?? 0);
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
        textures.push(tex);
      }
      runIndices = [1, 0, 2, 0];
    }
    if (bodyMesh) {
      bodyMesh.scale.set(height * aspect, height, 1);
      bodyMesh.position.y = height * 0.5;
      bodyMat.map = frameTexes[0];
      bodyMat.needsUpdate = true;
      reflMesh.scale.set(height * aspect, -height * 0.72, 1);
      reflMesh.position.y = -height * 0.32;
      reflMat.map = frameTexes[0];
      reflMat.needsUpdate = true;
    }
  }

  // Main billboard quad — crisp unlit-hybrid tint so pixel characters NEVER crush to black at night!
  const quadGeo = new THREE.PlaneGeometry(1, 1);
  geos.push(quadGeo);
  const bodyMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
  });
  mats.push(bodyMat);
  const bodyMesh = new THREE.Mesh(quadGeo, bodyMat);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // Subtle wet puddle reflection beneath feet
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
  group.add(reflMesh);

  // Ground contact shadow ellipse (crisp AO grounding on bright & dark floors alike!)
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 64; shCanvas.height = 64;
  const sctx = shCanvas.getContext('2d');
  const sg = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  sg.addColorStop(0, 'rgba(6,10,22,0.72)');
  sg.addColorStop(0.55, 'rgba(6,10,22,0.38)');
  sg.addColorStop(1, 'rgba(6,10,22,0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 64, 64);
  const shTex = new THREE.CanvasTexture(shCanvas);
  textures.push(shTex);
  const shGeo = new THREE.PlaneGeometry(1.65, 0.78);
  shGeo.rotateX(-Math.PI * 0.5);
  geos.push(shGeo);
  const shMat = new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false });
  mats.push(shMat);
  const shadowMesh = new THREE.Mesh(shGeo, shMat);
  shadowMesh.position.y = 0.035;
  group.add(shadowMesh);

  loadSpriteBank(spriteId);

  let facing = 1; // 1 = right, -1 = left
  let animTimer = 0;
  const tintCol = new THREE.Color(0xffffff);
  const dawnTint = new THREE.Color(0xfffdf8);
  const duskTint = new THREE.Color(0xffe6cc);
  const nightTint = new THREE.Color(0xcce0ff);

  return {
    name,
    group,
    getSpriteId: () => currentSpriteId,
    setSpriteId: (id) => { if (id && id !== currentSpriteId) loadSpriteBank(id); },
    setFacing(dir) {
      if (dir !== 0) facing = dir > 0 ? 1 : -1;
      const flip = defaultFacing === 'left' ? -facing : facing;
      bodyMesh.scale.x = Math.abs(height * aspect) * flip;
      reflMesh.scale.x = Math.abs(height * aspect) * flip;
    },
    update(dt, elapsed, { moving = false, sprinting = false, env = {} } = {}) {
      animTimer += dt * (sprinting ? 11.5 : moving ? 7.8 : 2.1);
      let tex = frameTexes[0];
      if (moving && runIndices.length) {
        const ri = runIndices[Math.floor(animTimer) % runIndices.length];
        tex = frameTexes[ri] || frameTexes[0];
        bodyMesh.position.y = height * 0.5 + Math.abs(Math.sin(animTimer * 1.4)) * (sprinting ? 0.12 : 0.07);
      } else {
        // Gentle idle breathing + occasional blink
        const blink = (elapsed % 4.6) > 4.44 && frameTexes[2];
        tex = blink ? frameTexes[2] : frameTexes[Math.floor(animTimer) % Math.min(2, frameTexes.length)];
        bodyMesh.position.y = height * 0.5 + Math.sin(elapsed * 2.2) * 0.025;
      }
      if (bodyMat.map !== tex) {
        bodyMat.map = tex;
        reflMat.map = tex;
      }
      // Adaptive HD-2D luminance-safe tint: luminous in dawn, warm golden in dusk, crisp moonlit silver-blue at night (>=80% readability!)
      const df = env.duskFactor || 0;
      const nf = env.nightFactor || 0;
      tintCol.copy(dawnTint).lerp(duskTint, df * 0.72).lerp(nightTint, nf * 0.78);
      if (env.lightningFlash > 0.05) tintCol.lerp(dawnTint, Math.min(1, env.lightningFlash));
      bodyMat.color.copy(tintCol);
      reflMat.opacity = (env.rainIntensity || 0) * 0.28;
    },
    dispose() {
      for (const t of textures) { try { t.dispose(); } catch (_) {} }
      for (const g of geos) { try { g.dispose(); } catch (_) {} }
      for (const m of mats) { try { m.dispose(); } catch (_) {} }
    },
  };
}
